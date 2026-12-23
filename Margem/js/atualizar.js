/* Verificador de versões. Pergunta ao GitHub qual é a última versão publicada, no máximo uma vez por dia, e só baixa quando a pessoa manda.
   No Windows, o instalador só roda se a assinatura conferir. No Android, o sistema recusa um APK assinado por outra chave. */
M.atualizar = {
  REPO: 'figueiredocn/Margem',
  maior(a, b) { const p = v => v.replace(/^v/, '').split('.').map(n => parseInt(n) || 0), x = p(a), y = p(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; },
  async consultar() {
    const r = await fetch(`https://api.github.com/repos/${this.REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); const o = await r.json(), base = `https://github.com/${this.REPO}/releases/`, apk = (o.assets || []).find(a => /\.apk$/i.test(a.name));
    return { v: String(o.tag_name).replace(/^v/, ''), notas: String(o.body || ''), pagina: base + 'tag/' + encodeURIComponent(o.tag_name), apk: apk?.browser_download_url.startsWith(base + 'download/') ? { url: apk.browser_download_url, soma: /^sha256:[\da-f]{64}$/.test(apk.digest) ? apk.digest.slice(7) : '' } : null };
  },
  async ver(mudo) {
    if (mudo && (!M.pref.get('avisarVersao', true) || Date.now() - M.pref.get('versaoVista', 0) < 20 * 36e5)) return; let n; try { n = await this.consultar(); M.pref.set('versaoVista', Date.now()); } catch { if (!mudo) M.toast('Não foi possível consultar as versões. Verifique a internet.'); return; }
    if (!n || !this.maior(n.v, VERSAO)) { if (!mudo) M.toast(`Você já tem a versão mais nova, ${VERSAO}.`); return; } if (!mudo) return this.mostrar(n); if (M.pref.get('versaoPulada') !== n.v) M.toast(`A Margem ${n.v} está disponível.`, 'Ver', () => this.mostrar(n));
  },
  mostrar(n) {
    const d = document.createElement('dialog'), aqui = M.nativo || M.android && n.apk; d.className = 'dlg'; d.innerHTML = `<h2>Margem ${M.esc(n.v)}</h2><p>Você usa a ${VERSAO}. Seus arquivos e notas continuam no lugar.</p>${n.notas ? `<div class="novid">${M.esc(n.notas.replace(/^#+\s*/gm, '').replace(/\*\*|`/g, '').replace(/^[-*] /gm, '• '))}</div>` : ''}<progress max="1" value="0" hidden></progress><div class="acoes"><button class="b" data-p>Pular esta versão</button><span class="esp-flex"></span><button class="b" data-x>Depois</button><button class="b forte" data-i>${aqui ? 'Baixar e instalar' : 'Ver no GitHub'}</button></div>`;
    document.body.append(d); d.showModal(); d.onclose = () => { this.prog = null; d.remove(); }; const pr = $('progress', d); this.prog = v => { pr.hidden = false; v == null ? pr.removeAttribute('value') : pr.value = v; };
    d.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return d.close(); if ('p' in b.dataset) { M.pref.set('versaoPulada', n.v); return d.close(); } if (!aqui) { M.abrirLink(n.pagina); return d.close(); }
      $$('button', d).forEach(x => x.disabled = true); this.prog(null); try { M.notas_.guardar(); M.leitor.guardar(); M.ficha.gravar?.agora(); if (M.nativo) { await Promise.allSettled([...M.nativo.gravando]); await M.nativo.chama('versao_instalar'); } else { const r = await new Promise(ok => { this.fim = ok; MargemAndroid.atualizar(n.apk.url, n.apk.soma); }); if (r) throw r; } d.close(); } catch (x) { console.warn(x); d.close(); M.toast('A atualização não foi concluída. ' + x, 'Baixar no site', () => M.abrirLink(n.pagina)); }
    };
  },
  iniciar() { if (M.nativo) window.__TAURI__.event.listen('baixando', e => this.prog?.(e.payload)); setTimeout(() => this.ver(true), 6000); }
};
