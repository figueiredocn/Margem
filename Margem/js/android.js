/* Ponte com o app Android. No computador, nada aqui é usado. */
M.android = window.MargemAndroid ? {
  iniciar() { this.receber(); document.body.classList.add('android'); navigator.storage?.persist?.(); },
  async receber() { const fs = []; for (const a of JSON.parse(MargemAndroid.abertos())) { try { const r = await fetch('/_aberto/' + a.i); if (!r.ok) throw 0; fs.push(new File([await r.blob()], a.nome)); } catch { M.toast(`Não foi possível ler “${a.nome}”.`); } MargemAndroid.lido(a.i); } if (fs.length) M.bib.importar(fs); },
  /* o botão voltar fecha o que estiver por cima; na biblioteca, sai */
  voltar() { const d = $$('dialog[open]').at(-1); if (d) { d.dispatchEvent(new Event('cancel', { cancelable: true })); d.close(); return true; } const m = $('.menu,.aj'); if (m) { m.remove(); return true; } if ($('#gatos')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; } if (M.ficha.el) { M.ficha.fechar(); return true; } if ($('.pop')?.offsetWidth) { M.pop.fechar(); return true; } if (M.voz.ligada) { M.voz.fechar(); return true; } if (M.tinta.sel) { M.tinta.soltar(); return true; } if (innerWidth <= 900 && $('#painel').offsetWidth) { M.app.painel(false); return true; } if ($('#v-biblioteca').hidden) { M.app.ver('biblioteca'); return true; } return false; },
  pausa() { try { M.notas_.guardar(); M.leitor.guardar(); M.ficha.gravar?.agora(); } catch { } },
  caneta: () => MargemAndroid.caneta(),
  salvou(ok, erro) { const f = this._salvo; this._salvo = null; f?.(ok); if (ok) M.toast('Arquivo salvo.'); else if (erro) M.toast('Não foi possível salvar nesse lugar.'); }
} : null;
if (M.android) {
  M.salvarArquivo = async (dados, nome) => { const b = new Uint8Array(await new Blob([dados]).arrayBuffer()), n = nome.replace(/[\\/:*?"<>|]+/g, ' ').trim(), T = 3 * 262144; if (!MargemAndroid.salvarInicio(n)) { M.toast('Sem espaço para preparar o arquivo.'); return false; } for (let i = 0; i < b.length; i += T) { if (!MargemAndroid.salvarParte(M.cofre.b64(b.subarray(i, i + T)))) { M.toast('Sem espaço para preparar o arquivo.'); return false; } if (i % (T * 8) === 0) await new Promise(r => setTimeout(r)); } M.android._salvo?.(false); return new Promise(r => { M.android._salvo = r; if (!MargemAndroid.salvarFim()) r(false); }); };
  M.abrirLink = u => MargemAndroid.link(u);
  window.print = () => { document.body.dataset.imprimir ||= $('#v-indice').hidden ? 'nota' : 'indice'; MargemAndroid.imprimir(M.notas_.nota?.titulo || 'Margem'); };
}
