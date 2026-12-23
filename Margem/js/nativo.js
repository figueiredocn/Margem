/* Ponte com o programa instalado (Tauri). No navegador, nada aqui é usado. */
M.nativo = window.__TAURI__ ? {
  chama: (c, a) => window.__TAURI__.core.invoke(c, a),
  bytes: (c, dados, cab) => window.__TAURI__.core.invoke(c, dados instanceof Uint8Array ? dados : new Uint8Array(dados), { headers: Object.fromEntries(Object.entries(cab).map(([k, v]) => [k, encodeURIComponent(v)])) }),
  gravando: new Set(), espera(p) { this.gravando.add(p); return p.finally(() => this.gravando.delete(p)); },
  async iniciar() {
    /* antes de fechar, grava o que ainda estiver pendente (no máximo 4 s) */
    window.__TAURI__.window.getCurrentWindow().onCloseRequested(async () => { try { M.ficha.gravar?.agora(); document.activeElement?.blur?.(); M.notas_.guardar(); M.leitor.guardar(); await Promise.race([Promise.allSettled([...this.gravando]), new Promise(r => setTimeout(r, 4000))]); } catch { } });
    addEventListener('click', e => { const a = e.target.closest?.('a[href^="http"],a[href^="mailto:"]'); if (a && !a.closest('.ProseMirror')) { e.preventDefault(); M.abrirLink(a.href); } });
    addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,.ProseMirror,.tl')) e.preventDefault(); });
    const abre = async v => { const fs = []; for (const c of v || []) { try { fs.push(new File([await this.chama('ler_aberto', { caminho: c })], c.split(/[\\/]/).pop())); } catch (e) { M.toast(String(e)); } } if (fs.length) M.bib.importar(fs); };
    window.__TAURI__.event.listen('abrir', e => abre(e.payload)); abre(await this.chama('abertos_no_inicio'));
  },
  async copias() {
    const v = await this.chama('copias'), d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = `<h2>Cópias automáticas</h2><p>A Margem guarda uma por dia, das últimas 14, em Documentos, na pasta Margem. Voltar a uma delas troca notas, marcações e referências pelas daquele dia. O estado atual também é guardado antes.</p><div class="versoes-l">${v.map(c => `<button data-c="${M.esc(c.nome)}">${M.esc(new Date(c.em).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' }))}<small>${(c.bytes / 1048576).toFixed(1).replace('.', ',')} MB</small></button>`).join('') || '<p>A primeira cópia será feita ao fechar o programa.</p>'}</div><div class="acoes"><button class="b" data-p>Abrir a pasta</button><span class="esp-flex"></span><button class="b forte" data-x>Fechar</button></div>`;
    document.body.append(d); d.showModal(); d.onclose = () => d.remove(); d.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) d.close(); else if ('p' in b.dataset) this.chama('abrir_pasta'); else if (b.dataset.c) { d.close(); if (await M.pergunta({ titulo: 'Voltar a esta cópia?', texto: 'Seus dados de hoje serão guardados antes em uma cópia à parte.', ok: 'Voltar a esta cópia' })) { M.notas_.guardar(); M.leitor.guardar(); await new Promise(r => setTimeout(r, 300)); try { await this.chama('restaurar_copia', { nome: b.dataset.c }); M.trava = true; location.reload(); } catch (x) { M.toast(String(x)); } } } };
  }
} : null;
M.abrirLink = u => M.nativo ? M.nativo.chama('abrir_link', { url: u }).catch(e => M.toast(String(e))) : window.open(u, '_blank', 'noopener');
