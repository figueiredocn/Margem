#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod dados;
use dados::{Copia, Dados, Res};
use std::{path::{Path, PathBuf}, sync::Mutex};
use tauri::{ipc::{InvokeBody, Request, Response}, AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::UpdaterExt;

type D<'a> = State<'a, Dados>;
/// Só arquivos que o Windows entregou à Margem (abrir com, arrastar no ícone) podem ser lidos por caminho.
struct Abertos(Mutex<Vec<PathBuf>>);
struct Salvos(Mutex<Vec<PathBuf>>);

fn cab(r: &Request, n: &str) -> Res<String> { let v = r.headers().get(n).and_then(|v| v.to_str().ok()).ok_or("Pedido incompleto")?; percent_encoding::percent_decode_str(v).decode_utf8().map(|s| s.into_owned()).map_err(|e| e.to_string()) }
fn corpo<'a>(r: &'a Request) -> Res<&'a [u8]> { match r.body() { InvokeBody::Raw(b) => Ok(b), _ => Err("Pedido incompleto".into()) } }

#[tauri::command(async)] fn todos(d: D, loja: String) -> Res<String> { d.todos(&loja) }
#[tauri::command(async)] fn marcas_de(d: D, doc: String) -> Res<String> { d.marcas_de(&doc) }
#[tauri::command(async)] fn ler(d: D, loja: String, id: String) -> Res<Option<String>> { d.ler(&loja, &id) }
#[tauri::command] fn por(d: D, loja: String, id: String, doc: String, json: String) -> Res<()> { d.por(&loja, &id, &doc, &json) }
#[tauri::command] fn tirar(d: D, loja: String, id: String) -> Res<()> { d.tirar(&loja, &id) }
#[tauri::command(async)] fn ler_pdf(d: D, tipo: String, id: String) -> Res<Response> { d.ler_arquivo(&tipo, &id).map(Response::new) }
#[tauri::command(async)] fn por_pdf(d: D, request: Request) -> Res<()> { d.por_arquivo(&cab(&request, "tipo")?, &cab(&request, "id")?, corpo(&request)?) }
#[tauri::command(async)] fn sinc_pasta(d: D) -> Option<String> { d.sinc_pasta().map(|p| p.to_string_lossy().into_owned()) }
#[tauri::command(async)] fn sinc_lista(d: D) -> Res<Vec<String>> { d.sinc_lista() }
#[tauri::command(async)] fn sinc_ler(d: D, nome: String) -> Res<Response> { d.sinc_ler(&nome).map(Response::new) }
#[tauri::command(async)] fn sinc_gravar(d: D, request: Request) -> Res<()> { d.sinc_gravar(&cab(&request, "nome")?, corpo(&request)?) }
#[tauri::command(async)] fn sinc_parar(d: D) -> Res<()> { d.sinc_usar(None) }
#[tauri::command(async)] fn sinc_escolher(a: AppHandle, d: D) -> Res<bool> {
    let mut j = a.dialog().file().set_title("Pasta para sincronizar"); if let Some(w) = a.get_webview_window("main") { j = j.set_parent(&w); }
    let Some(p) = j.blocking_pick_folder() else { return Ok(false) }; d.sinc_usar(Some(&p.into_path().map_err(|e| e.to_string())?))?; Ok(true)
}
#[tauri::command(async)] fn copias(d: D) -> Res<Vec<Copia>> { d.copias() }
#[tauri::command(async)] fn restaurar_copia(d: D, nome: String) -> Res<()> { d.restaurar(&nome) }
#[tauri::command(async)] fn abrir_pasta(a: AppHandle, d: D) -> Res<()> { a.opener().open_path(d.docs.to_string_lossy(), None::<&str>).map_err(|e| e.to_string()) }

#[tauri::command(async)]
fn salvar_como(a: AppHandle, s: State<Salvos>, request: Request) -> Res<Option<String>> {
    let nome = cab(&request, "nome")?; let ext = Path::new(&nome).extension().map(|x| x.to_string_lossy().into_owned()).unwrap_or_default();
    let mut j = a.dialog().file().set_file_name(&nome);
    if !ext.is_empty() { j = j.add_filter(ext.to_uppercase(), &[&ext]); }
    if let Some(w) = a.get_webview_window("main") { j = j.set_parent(&w); }
    let Some(p) = j.blocking_save_file() else { return Ok(None) };
    let mut p = p.into_path().map_err(|e| e.to_string())?; if p.extension().is_none() && !ext.is_empty() { p.set_extension(&ext); }
    dados::gravar(&p, corpo(&request)?)?; s.0.lock().unwrap().push(p.clone());
    Ok(Some(p.to_string_lossy().into_owned()))
}
#[tauri::command(async)]
fn mostrar_arquivo(a: AppHandle, s: State<Salvos>, caminho: String) -> Res<()> {
    let p = PathBuf::from(caminho); if !s.0.lock().unwrap().contains(&p) { return Err("Arquivo desconhecido".into()); }
    a.opener().reveal_item_in_dir(p).map_err(|e| e.to_string())
}
#[tauri::command(async)]
fn abrir_link(a: AppHandle, url: String) -> Res<()> { if ["https://", "http://", "mailto:"].iter().any(|p| url.starts_with(p)) { a.opener().open_url(url, None::<&str>).map_err(|e| e.to_string()) } else { Err("Endereço não permitido".into()) } }
/// Baixa a versão nova do GitHub e abre o instalador. O plugin confere a assinatura antes; sem ela, nada é executado.
#[tauri::command]
async fn versao_instalar(a: AppHandle) -> Res<()> {
    let t = |e: tauri_plugin_updater::Error| e.to_string();
    let v = a.updater().map_err(t)?.check().await.map_err(t)?.ok_or("Esta já é a versão mais nova.")?;
    let (b, mut feito) = (a.clone(), 0usize);
    let _ = a.state::<Dados>().copiar(true);
    v.download_and_install(move |n, total| { feito += n; let _ = b.emit("baixando", total.map(|t| feito as f64 / t as f64)); }, || {}).await.map_err(t)?;
    a.restart()
}
#[tauri::command] fn abertos_no_inicio(s: State<Abertos>) -> Vec<String> { s.0.lock().unwrap().iter().map(|p| p.to_string_lossy().into_owned()).collect() }
#[tauri::command(async)]
fn ler_aberto(s: State<Abertos>, caminho: String) -> Res<Response> {
    let p = PathBuf::from(caminho); { let mut v = s.0.lock().unwrap(); let i = v.iter().position(|x| *x == p).ok_or("Arquivo não autorizado")?; v.remove(i); }
    std::fs::read(&p).map(Response::new).map_err(|e| format!("Não foi possível ler {}: {e}", p.display()))
}
fn dos_argumentos(v: impl Iterator<Item = String>, dir: &Path) -> Vec<PathBuf> {
    v.skip(1).map(|a| dir.join(a)).filter(|p| p.is_file() && p.extension().is_some_and(|x| ["pdf", "epub", "fb2", "mobi", "azw", "azw3", "prc", "cbz", "jpg", "jpeg", "png", "webp", "docx", "txt", "md", "html", "htm", "margem"].contains(&x.to_string_lossy().to_lowercase().as_str()))).collect()
}

fn main() {
    let r = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|a, args, dir| {
            let v = dos_argumentos(args.into_iter(), Path::new(&dir));
            if let Some(w) = a.get_webview_window("main") { let _ = w.unminimize(); let _ = w.set_focus(); }
            if !v.is_empty() { a.state::<Abertos>().0.lock().unwrap().extend(v.clone()); let _ = a.emit("abrir", v.iter().map(|p| p.to_string_lossy().into_owned()).collect::<Vec<_>>()); }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build()).plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init()).plugin(tauri_plugin_opener::init())
        .setup(|a| {
            let p = a.path(); let docs = p.document_dir().or_else(|_| p.app_data_dir())?;
            let d = Dados::abrir(&p.app_data_dir()?, &docs.join("Margem")).map_err(|e| format!("Não foi possível abrir os dados da Margem: {e}"))?;
            let _ = d.copiar(false); a.manage(d); a.manage(Salvos(Mutex::new(vec![])));
            a.manage(Abertos(Mutex::new(dos_argumentos(std::env::args(), &std::env::current_dir().unwrap_or_default()))));
            #[cfg(debug_assertions)]
            if let Ok(f) = std::env::var("MARGEM_TESTE") { let w = a.get_webview_window("main").unwrap(); let s = std::fs::read_to_string(f)?; std::thread::spawn(move || { std::thread::sleep(std::time::Duration::from_secs(4)); let _ = w.eval(&s); }); }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![todos, marcas_de, ler, por, tirar, ler_pdf, por_pdf, sinc_pasta, sinc_lista, sinc_ler, sinc_gravar, sinc_parar, sinc_escolher, copias, restaurar_copia, abrir_pasta, salvar_como, mostrar_arquivo, abrir_link, versao_instalar, abertos_no_inicio, ler_aberto])
        .build(tauri::generate_context!());
    match r {
        Ok(app) => app.run(|a, ev| if let tauri::RunEvent::Exit = ev { if let Some(d) = a.try_state::<Dados>() { let _ = d.copiar(false); } }),
        Err(e) => { eprintln!("{e}"); std::process::exit(1) }
    }
}
