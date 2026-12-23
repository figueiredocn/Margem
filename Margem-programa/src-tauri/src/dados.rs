//! Dados da Margem em disco: registros em SQLite, PDFs como arquivos e cópias diárias em Documentos.
use rusqlite::{params, Connection, OptionalExtension};
use std::{fs, io::Write, path::{Path, PathBuf}, sync::Mutex, time::{SystemTime, UNIX_EPOCH}};

pub type Res<T> = Result<T, String>;
fn e<E: std::fmt::Display>(x: E) -> String { x.to_string() }
const LOJAS: [&str; 9] = ["docs", "textos", "marcas", "refs", "notas", "pastas", "versoes", "termos", "mortos"];

pub struct Dados { con: Mutex<Option<Connection>>, banco: PathBuf, pub docs: PathBuf }

#[derive(serde::Serialize)]
pub struct Copia { pub nome: String, pub em: u64, pub bytes: u64 }

fn abrir_banco(p: &Path) -> Res<Connection> {
    let c = Connection::open(p).map_err(e)?;
    c.execute_batch("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=4000;
        CREATE TABLE IF NOT EXISTS itens(loja TEXT NOT NULL, id TEXT NOT NULL, doc TEXT NOT NULL DEFAULT '', json TEXT NOT NULL, PRIMARY KEY(loja,id)) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS itens_doc ON itens(loja,doc);").map_err(e)?;
    Ok(c)
}
fn loja(l: &str) -> Res<&str> { if LOJAS.contains(&l) { Ok(l) } else { Err("Tipo de dado desconhecido".into()) } }
fn id_ok(i: &str) -> Res<&str> { if !i.is_empty() && i.len() < 80 && i.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') { Ok(i) } else { Err("Identificador inválido".into()) } }
fn agora() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0) }

impl Dados {
    pub fn abrir(app: &Path, docs: &Path) -> Res<Self> {
        fs::create_dir_all(app).map_err(e)?;
        for p in ["PDFs", "Cópias automáticas", "Livros originais", "Gravações"] { fs::create_dir_all(docs.join(p)).map_err(e)?; }
        let banco = app.join("margem.db");
        let c = abrir_banco(&banco)?;
        Ok(Self { con: Mutex::new(Some(c)), banco, docs: docs.into() })
    }
    fn com<T>(&self, f: impl FnOnce(&Connection) -> rusqlite::Result<T>) -> Res<T> {
        let g = self.con.lock().map_err(e)?;
        f(g.as_ref().ok_or("O banco está fechado")?).map_err(e)
    }
    fn lista(&self, sql: &str, a: &[&dyn rusqlite::ToSql]) -> Res<String> {
        self.com(|c| {
            let mut q = c.prepare_cached(sql)?;
            let mut r = q.query(a)?; let mut s = String::from("[");
            while let Some(l) = r.next()? { if s.len() > 1 { s.push(','); } s.push_str(l.get_ref(0)?.as_str()?); }
            s.push(']'); Ok(s)
        })
    }
    pub fn todos(&self, l: &str) -> Res<String> { self.lista("SELECT json FROM itens WHERE loja=?1", &[&loja(l)?]) }
    pub fn marcas_de(&self, doc: &str) -> Res<String> { self.lista("SELECT json FROM itens WHERE loja='marcas' AND doc=?1", &[&doc]) }
    pub fn ler(&self, l: &str, id: &str) -> Res<Option<String>> { let l = loja(l)?; self.com(|c| c.query_row("SELECT json FROM itens WHERE loja=?1 AND id=?2", params![l, id], |r| r.get(0)).optional()) }
    pub fn por(&self, l: &str, id: &str, doc: &str, json: &str) -> Res<()> {
        let l = loja(l)?; id_ok(if l == "mortos" { id.split_once(':').ok_or("Identificador inválido")?.1 } else { id })?;
        serde_json::from_str::<serde::de::IgnoredAny>(json).map_err(e)?;
        self.com(|c| c.execute("INSERT INTO itens(loja,id,doc,json) VALUES(?1,?2,?3,?4) ON CONFLICT(loja,id) DO UPDATE SET doc=excluded.doc,json=excluded.json", params![l, id, doc, json]).map(|_| ()))
    }
    pub fn tirar(&self, l: &str, id: &str) -> Res<()> {
        if l == "arquivos" || l == "audios" { let p = self.arquivo(l, id)?; return if p.exists() { fs::remove_file(p).map_err(e) } else { Ok(()) }; }
        let l = loja(l)?; self.com(|c| c.execute("DELETE FROM itens WHERE loja=?1 AND id=?2", params![l, id]).map(|_| ()))
    }
    /// PDFs, originais de livros e gravações ficam como arquivos comuns, em pastas que a pessoa pode abrir.
    fn arquivo(&self, l: &str, id: &str) -> Res<PathBuf> {
        let id = id_ok(id)?;
        Ok(match l { "audios" => self.docs.join("Gravações").join(format!("{id}.webm")), "arquivos" => match id.strip_suffix("-original") { Some(i) => self.docs.join("Livros originais").join(format!("{i}.livro")), None => self.docs.join("PDFs").join(format!("{id}.pdf")) }, _ => return Err("Tipo de arquivo desconhecido".into()) })
    }
    pub fn por_arquivo(&self, l: &str, id: &str, b: &[u8]) -> Res<()> { gravar(&self.arquivo(l, id)?, b) }
    pub fn ler_arquivo(&self, l: &str, id: &str) -> Res<Vec<u8>> { let p = self.arquivo(l, id)?; if p.exists() { fs::read(p).map_err(e) } else { Ok(vec![]) } }

    /* sincronização: uma pasta escolhida pela pessoa. Só nomes da própria Margem são lidos ou gravados nela. */
    pub fn sinc_pasta(&self) -> Option<PathBuf> { fs::read_to_string(self.banco.with_file_name("sincronizacao.txt")).ok().map(PathBuf::from).filter(|p| !p.as_os_str().is_empty()) }
    pub fn sinc_usar(&self, p: Option<&Path>) -> Res<()> {
        let f = self.banco.with_file_name("sincronizacao.txt");
        match p { None => if f.exists() { fs::remove_file(f).map_err(e) } else { Ok(()) }, Some(p) => { let d = if p.file_name().is_some_and(|n| n == "Margem sincronizada") { p.to_path_buf() } else { p.join("Margem sincronizada") }; fs::create_dir_all(&d).map_err(e)?; gravar(&f, d.to_str().ok_or("Caminho não aceito")?.as_bytes()) } }
    }
    fn sinc_arq(&self, n: &str) -> Res<PathBuf> {
        let (b, x) = n.rsplit_once('.').ok_or("Nome inválido")?; id_ok(b)?; if !["json", "pdf", "som"].contains(&x) || (x == "json") != b.starts_with("margem-") { return Err("Nome inválido".into()); }
        let d = self.sinc_pasta().ok_or("Nenhuma pasta escolhida")?; if !d.is_dir() { return Err("A pasta de sincronização não está acessível".into()); } Ok(d.join(n))
    }
    pub fn sinc_lista(&self) -> Res<Vec<String>> { let d = self.sinc_pasta().ok_or("Nenhuma pasta escolhida")?; Ok(fs::read_dir(d).map_err(|_| "A pasta de sincronização não está acessível")?.flatten().filter_map(|x| x.file_name().into_string().ok()).filter(|n| self.sinc_arq(n).is_ok()).collect()) }
    pub fn sinc_ler(&self, n: &str) -> Res<Vec<u8>> { fs::read(self.sinc_arq(n)?).map_err(e) }
    pub fn sinc_gravar(&self, n: &str, b: &[u8]) -> Res<()> { gravar(&self.sinc_arq(n)?, b) }

    pub fn copias(&self) -> Res<Vec<Copia>> {
        let mut v: Vec<Copia> = fs::read_dir(self.docs.join("Cópias automáticas")).map_err(e)?.flatten().filter_map(|f| {
            let nome = f.file_name().into_string().ok()?; let em = nome.strip_prefix("margem-")?.strip_suffix(".db")?.parse::<u64>().ok()?;
            Some(Copia { bytes: f.metadata().ok()?.len(), nome, em: em * 1000 })
        }).collect();
        v.sort_by(|a, b| b.em.cmp(&a.em)); Ok(v)
    }
    /// Uma cópia consistente do banco. Sem `ja`, só se a última tiver mais de 20 horas.
    pub fn copiar(&self, ja: bool) -> Res<()> {
        let v = self.copias()?; let t = agora();
        if !ja && v.first().is_some_and(|c| t.saturating_sub(c.em / 1000) < 20 * 3600) { return Ok(()); }
        if self.com(|c| c.query_row("SELECT count(*) FROM itens", [], |r| r.get::<_, i64>(0)))? == 0 { return Ok(()); }
        let dir = self.docs.join("Cópias automáticas"); let mut t = t; while dir.join(format!("margem-{t}.db")).exists() { t += 1; }
        let tmp = dir.join("em-andamento.tmp"); let _ = fs::remove_file(&tmp);
        self.com(|c| c.execute("VACUUM INTO ?1", [tmp.to_string_lossy()]).map(|_| ()))?;
        fs::rename(&tmp, dir.join(format!("margem-{t}.db"))).map_err(e)?;
        for c in self.copias()?.into_iter().skip(14) { let _ = fs::remove_file(dir.join(c.nome)); }
        Ok(())
    }
    pub fn restaurar(&self, nome: &str) -> Res<()> {
        if !self.copias()?.iter().any(|c| c.nome == nome) { return Err("Cópia não encontrada".into()); }
        let de = self.docs.join("Cópias automáticas").join(nome); let novo = self.banco.with_extension("novo");
        fs::copy(&de, &novo).map_err(e)?;
        { let c = Connection::open(&novo).map_err(e)?; let s: String = c.query_row("PRAGMA integrity_check", [], |r| r.get(0)).map_err(e)?; if s != "ok" { return Err("Esta cópia está danificada".into()); } c.query_row("SELECT count(*) FROM itens", [], |r| r.get::<_, i64>(0)).map_err(e)?; }
        self.copiar(true)?;
        let mut g = self.con.lock().map_err(e)?;
        if let Some(c) = g.take() { let _ = c.close(); }
        for x in ["db-wal", "db-shm"] { let _ = fs::remove_file(self.banco.with_extension(x)); }
        let r = fs::rename(&novo, &self.banco).map_err(e);
        *g = Some(abrir_banco(&self.banco)?); r
    }
}
/// Grava em arquivo temporário e troca no fim: uma queda de energia não deixa arquivo pela metade.
pub fn gravar(p: &Path, b: &[u8]) -> Res<()> {
    let mut n = p.file_name().unwrap_or_default().to_os_string(); n.push(".parte"); let t = p.with_file_name(n);
    let mut f = fs::File::create(&t).map_err(e)?; f.write_all(b).map_err(e)?; f.sync_all().map_err(e)?; drop(f);
    fs::rename(&t, p).map_err(e)
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn ciclo() {
        let b = std::env::temp_dir().join(format!("margem-teste-{}", std::process::id())); let _ = fs::remove_dir_all(&b);
        let d = Dados::abrir(&b.join("app"), &b.join("Documentos ção")).unwrap();
        d.por("notas", "n1", "", r#"{"id":"n1","t":"ação"}"#).unwrap(); d.por("marcas", "m1", "d1", r#"{"id":"m1"}"#).unwrap(); d.por("marcas", "m2", "d2", r#"{"id":"m2"}"#).unwrap();
        assert_eq!(d.marcas_de("d1").unwrap(), r#"[{"id":"m1"}]"#); assert!(d.por("notas", "../x", "", "{}").is_err()); assert!(d.por("outra", "x", "", "{}").is_err()); assert!(d.por("notas", "x", "", "{ruim").is_err());
        for (l, i) in [("arquivos", "p1"), ("arquivos", "p1-original"), ("audios", "s1")] { d.por_arquivo(l, i, i.as_bytes()).unwrap(); assert_eq!(d.ler_arquivo(l, i).unwrap(), i.as_bytes()); }
        assert!(d.ler_arquivo("arquivos", "nada").unwrap().is_empty()); assert!(d.ler_arquivo("arquivos", "..").is_err()); assert!(d.ler_arquivo("docs", "p1").is_err()); d.tirar("audios", "s1").unwrap(); assert!(d.ler_arquivo("audios", "s1").unwrap().is_empty());
        d.por("mortos", "notas:n9", "", r#"{"id":"notas:n9","em":1}"#).unwrap(); assert!(d.por("mortos", "notas:../x", "", "{}").is_err()); d.por("termos", "t1", "", "{}").unwrap();
        assert!(d.sinc_lista().is_err()); let ps = b.join("Nuvem ção"); fs::create_dir_all(&ps).unwrap(); d.sinc_usar(Some(&ps)).unwrap(); d.sinc_gravar("margem-a1.json", b"{}").unwrap(); d.sinc_gravar("p1.pdf", b"x").unwrap(); fs::write(d.sinc_pasta().unwrap().join("outro.exe"), b"x").unwrap();
        let mut v = d.sinc_lista().unwrap(); v.sort(); assert_eq!(v, ["margem-a1.json", "p1.pdf"]); assert_eq!(d.sinc_ler("margem-a1.json").unwrap(), b"{}"); for n in ["../x.pdf", "x.exe", "x.json", "a:b.pdf"] { assert!(d.sinc_gravar(n, b"").is_err()); } d.sinc_usar(None).unwrap(); assert!(d.sinc_pasta().is_none());
        d.copiar(false).unwrap(); d.copiar(false).unwrap(); let c = d.copias().unwrap(); assert_eq!(c.len(), 1);
        d.por("notas", "n1", "", r#"{"id":"n1","t":"estragada"}"#).unwrap(); d.restaurar(&c[0].nome).unwrap();
        assert!(d.ler("notas", "n1").unwrap().unwrap().contains("ação")); assert_eq!(d.copias().unwrap().len(), 2); assert!(d.restaurar("../../x.db").is_err());
        d.tirar("notas", "n1").unwrap(); assert_eq!(d.todos("notas").unwrap(), "[]"); d.tirar("arquivos", "p1").unwrap(); assert!(d.ler_arquivo("arquivos", "p1").unwrap().is_empty());
        for _ in 0..18 { d.copiar(true).unwrap(); } assert_eq!(d.copias().unwrap().len(), 14);
        drop(d); let d = Dados::abrir(&b.join("app"), &b.join("Documentos ção")).unwrap(); assert!(d.todos("marcas").unwrap().contains("m2")); drop(d); fs::remove_dir_all(&b).unwrap();
    }
}
