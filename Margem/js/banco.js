/* Banco local (IndexedDB) com espelho em memória dos registros leves. */
M.db = {
  lojas: ['docs', 'arquivos', 'textos', 'marcas', 'refs', 'notas', 'pastas', 'versoes', 'termos', 'audios', 'mortos'], SINC: new Set(['docs', 'marcas', 'refs', 'notas', 'pastas', 'termos']),
  async abrir() {
    if (!M.nativo) this.con = await new Promise((ok, no) => {
      const r = indexedDB.open('margem', 3);
      r.onupgradeneeded = () => { for (const l of this.lojas) if (!r.result.objectStoreNames.contains(l)) { const s = r.result.createObjectStore(l, { keyPath: 'id' }); if (l === 'marcas') s.createIndex('doc', 'doc'); } };
      r.onblocked = () => M.toast('Feche as outras abas da Margem para concluir a atualização.'); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); location.reload(); }; ok(r.result); }; r.onerror = () => no(r.error);
    });
    for (const l of ['docs', 'refs', 'notas', 'pastas', 'termos']) M[l] = new Map((await this.todos(l)).map(x => [x.id, x]));
    try { navigator.storage?.persist?.(); } catch { }
  },
  tx(l, modo, f) { return new Promise((ok, no) => { const t = this.con.transaction(l, modo); const r = f(t.objectStore(l)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('Falha ao gravar')); }); },
  todos(l) { if (M.nativo) return M.nativo.chama('todos', { loja: l }).then(JSON.parse); return this.tx(l, 'readonly', s => s.getAll()); },
  ler(l, id) { if (M.nativo) return l === 'arquivos' || l === 'audios' ? M.nativo.chama('ler_pdf', { id, tipo: l }).then(d => d.byteLength ? { id, dados: d } : undefined) : M.nativo.chama('ler', { loja: l, id }).then(s => s ? JSON.parse(s) : undefined); return this.tx(l, 'readonly', s => s.get(id)); },
  async por(l, o, cru) {
    if (!cru && this.SINC.has(l)) o.mod = Date.now();
    if (M[l] instanceof Map) M[l].set(o.id, o);
    try { const x = l === 'notas' && o.cofre ? await M.cofre.selar(o) : o.quadro ? JSON.parse(JSON.stringify(o, (k, v) => k[0] === '_' ? undefined : v)) : o; if (M.trava) return; if (M.nativo) return await M.nativo.espera(l === 'arquivos' || l === 'audios' ? M.nativo.bytes('por_pdf', x.dados, { id: x.id, tipo: l }) : M.nativo.chama('por', { loja: l, id: x.id, doc: x.doc || '', json: JSON.stringify(x) })); return await this.tx(l, 'readwrite', s => s.put(x)); }
    catch (e) { M.toast(e?.name === 'QuotaExceededError' ? 'Sem espaço para salvar. Libere espaço no disco ou esvazie a lixeira.' : 'Não foi possível salvar a última alteração.'); throw e; }
  },
  async tirar(l, id) { if (M[l] instanceof Map) M[l].delete(id); if (this.SINC.has(l)) this.por('mortos', { id: l + ':' + id, em: Date.now() }).catch(() => { }); if (M.nativo) return M.nativo.chama('tirar', { loja: l, id }); return this.tx(l, 'readwrite', s => s.delete(id)); },
  marcasDe(doc) { if (M.nativo) return M.nativo.chama('marcas_de', { doc }).then(JSON.parse); return this.tx('marcas', 'readonly', s => s.index('doc').getAll(doc)); },
  async apagarDoc(id) {
    for (const m of await this.marcasDe(id)) await this.tirar('marcas', m.id);
    for (const r of [...M.refs.values()]) if (r.doc === id) await this.tirar('refs', r.id);
    await this.tirar('arquivos', id); await this.tirar('arquivos', id + '-original'); for (const t of [...M.termos.values()]) if (t.doc === id) { t.doc = ''; await this.por('termos', t); } await this.tirar('textos', id); await this.tirar('docs', id);
  }
};
M.refsDe = doc => [...M.refs.values()].filter(r => r.doc === doc).sort((a, b) => a.partes[0].p - b.partes[0].p || (a.partes[0].rs[0]?.[1] || 0) - (b.partes[0].rs[0]?.[1] || 0));
M.temas = () => [...new Set([...M.refs.values()].map(r => r.tema).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
M.citadaEm = ref => [...M.notas.values()].filter(n => !n.lixo && n.html.includes(`data-ref="${ref}"`));
