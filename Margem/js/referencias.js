/* Referências: balão de seleção, ficha, painel do documento e índice geral. */
M.novaRef = async (s, extra = {}) => {
  const r = { id: M.id(), doc: s.doc || M.leitor.doc.id, partes: s.partes, trecho: s.texto || '', img: s.img || '', titulo: extra.titulo || (s.texto ? s.texto.split(' ').slice(0, 7).join(' ').replace(/[,;:.]$/, '') : 'Recorte da p. ' + s.partes[0].p), tema: extra.tema ?? '', nota: '', cor: extra.cor || M.ferr.corMarca, criado: Date.now() };
  if (r.tema && !M.temas().includes(r.tema)) r.tema = '';
  await M.db.por('refs', r); M.refsMudaram(r); return r;
};
M.refsMudaram = r => { if (M.leitor.doc?.id === r.doc) { M.leitor.pintarPags([...new Set(r.partes.map(a => a.p))]); M.painel.pintar(); } M.notas_.atualizarCitacoes(); if (!$('#v-indice').hidden) M.indice.pintar(); };
M.irRef = async (id, dados = {}) => { const r = M.refs.get(id); const doc = r?.doc || dados.doc; if (!doc || !M.docs.has(doc)) { M.toast('O PDF desta citação não está mais na biblioteca.'); return; } M.ficha.fechar(); await M.app.abrirDoc(doc, r ? r.partes[0] : { p: +dados.page || 1 }); };

/* balão que aparece ao selecionar texto ou clicar numa marcação */
M.pop = {
  el: null, fixo: false,
  fechar() { this.el?.remove(); this.el = null; this.fixo = false; },
  base(r) { this.fechar(); const d = this.el = document.createElement('div'); d.className = 'pop'; d.addEventListener('pointerdown', e => e.preventDefault()); d.addEventListener('mousedown', e => e.preventDefault()); return d; },
  cores(d, f, at) { for (const c of M.CORES) { const b = document.createElement('button'); b.className = 'cor' + (c === at ? ' on' : ''); b.style.setProperty('--c', `var(--${c})`); b.title = b.ariaLabel = 'Marcar de ' + M.NOMES[c].toLowerCase(); b.onclick = () => f(c); d.append(b); } },
  bot(d, ic, t, f, forte, rot) { const b = document.createElement('button'); b.innerHTML = M.ic(ic) + (rot ? '' : `<span>${t}</span>`); b.title = b.ariaLabel = t; if (forte) b.className = typeof forte === 'string' ? forte : 'forte'; b.onclick = f; d.append(b); },
  selecao(s, fixo) {
    const d = this.base(); this.fixo = !!fixo;
    if (!s.img) { this.cores(d, c => M.leitor.marcarSel(c)); this.bot(d, 'sublinhar', 'Sublinhar', () => M.leitor.marcarSel(M.ferr.corMarca, 'sub'), 0, 1); if (s.texto.length <= 90) this.bot(d, 'livro', 'Guardar no glossário', () => { const t = s.texto, p = s.partes; M.leitor.limparSel(); M.estudo.novo({ termo: t.replace(/[,;:.]$/, ''), doc: M.leitor.doc.id, partes: p }); }, 0, 1); this.bot(d, 'copiar', 'Copiar com a fonte', () => { document.execCommand('copy'); M.toast('Copiado. Cole numa nota para virar citação.'); this.fechar(); }, 0, 1); d.append(document.createElement('hr')); }
    this.bot(d, 'aba', 'Referência', async () => { const cx = s.caixa, r = await M.novaRef(s, { tema: M.pref.get('ultimoTema', '') }); M.leitor.limparSel(); M.ficha.abrir(r.id, cx, true); });
    this.bot(d, 'citar', 'Citar na nota', async () => { M.leitor.limparSel(); await M.citar(s); }, true);
    document.body.append(d); M.posicionar(d, s.caixa, true);
  },
  marca(m, r) {
    const d = this.base(); this.cores(d, c => { M.leitor.trocarCor(m, c); this.fechar(); }, m.cor); d.append(document.createElement('hr'));
    const s = { texto: m.txt, partes: m.partes };
    this.bot(d, 'aba', 'Referência', async () => { this.fechar(); const n = await M.novaRef(s, { cor: m.cor, tema: M.pref.get('ultimoTema', '') }); M.ficha.abrir(n.id, r, true); });
    this.bot(d, 'citar', 'Citar na nota', () => { this.fechar(); M.citar(s, m.cor); }, true); this.bot(d, 'lixo', 'Apagar marcação', () => { M.leitor.apagarMarca(m); this.fechar(); }, 0, 1);
    document.body.append(d); M.posicionar(d, r, true);
  }
};
/* cria a referência (se preciso) e insere a citação na nota aberta, abrindo uma se não houver */
M.citar = async (s, cor) => {
  if (M.leitor.selecao()) M.leitor.limparSel(); const chave = JSON.stringify(s.partes), doc = s.doc || M.leitor.doc.id; const r = M.refs.get(s.ref) || M.refsDe(doc).find(x => JSON.stringify(x.partes) === chave) || await M.novaRef(s, cor ? { cor } : {});
  await M.app.garantirNota(doc); if (M.notas_.nota.quadro) M.quadro.addRef(r, s); else M.notas_.inserirCitacao(r); return r;
};

M.ficha = {
  el: null,
  fechar() { if (!this.el) return; this.gravar?.agora(); this.el.remove(); this.el = null; },
  abrir(id, pos, nova) {
    this.fechar(); M.pop.fechar(); const r = M.refs.get(id); if (!r) return; const d = this.el = document.createElement('div'); d.className = 'ficha'; d.style.setProperty('--c', `var(--${r.cor})`); d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Referência');
    const doc = M.docs.get(r.doc), cit = M.citadaEm(id);
    d.innerHTML = `<div class="topo"><small>${M.esc(doc?.titulo || 'PDF removido')}, p. ${r.partes[0].p}</small><button class="i" data-f title="Fechar" aria-label="Fechar">${M.ic('fechar')}</button></div>
    <input id="f-titulo" value="${M.esc(r.titulo)}" aria-label="Título da referência" placeholder="Título da referência">
    ${r.img ? `<img src="${r.img}" alt="Recorte da página">` : `<blockquote>${M.esc(r.trecho)}</blockquote>`}
    <label>Anotação<textarea id="f-nota" rows="3" placeholder="Por que este trecho importa?">${M.esc(r.nota)}</textarea></label>
    <label>Tema no índice<input id="f-tema" list="l-temas" value="${M.esc(r.tema)}" placeholder="Ex.: Atos administrativos"></label><datalist id="l-temas">${M.temas().map(t => `<option value="${M.esc(t)}">`).join('')}</datalist>
    <div class="cores">${M.CORES.map(c => `<button class="cor ${c === r.cor ? 'on' : ''}" data-c="${c}" style="--c:var(--${c})" title="${M.NOMES[c]}" aria-label="${M.NOMES[c]}"></button>`).join('')}</div>
    ${cit.length ? `<p class="usada">Citada em ${cit.map(n => `<button class="lk" data-n="${n.id}">${M.esc(n.titulo || 'Nota sem título')}</button>`).join(', ')}</p>` : ''}
    <div class="acoes"><button class="b" data-ir>${M.ic('pdf')}Ver no PDF</button><button class="b forte" data-ci>${M.ic('citar')}Citar na nota</button><button class="i" data-x title="Excluir referência" aria-label="Excluir referência">${M.ic('lixo')}</button></div>`;
    document.body.append(d); M.posicionar(d, pos || { left: innerWidth / 2 - 170, right: 0, top: 90, bottom: 90 });
    if (pos) { const b = d.getBoundingClientRect(); if (b.top < pos.bottom && b.bottom > pos.top && innerWidth > 800) { const esq = M.app.modo === 'pdf' && $('#lado-pdf').classList.contains('compainel') && !$('#v-trabalho').hidden; d.style.left = (esq ? 66 : innerWidth - b.width - 16) + 'px'; } }
    const g = this.gravar = M.debounce(() => { r.titulo = $('#f-titulo', d).value.trim() || 'Sem título'; r.nota = $('#f-nota', d).value; r.tema = $('#f-tema', d).value.trim(); M.pref.set('ultimoTema', r.tema); M.db.por('refs', r); M.refsMudaram(r); }, 350);
    d.addEventListener('input', () => g()); d.addEventListener('keydown', e => { if (e.key === 'Escape' || (e.key === 'Enter' && e.target.tagName === 'INPUT')) { e.preventDefault(); e.stopPropagation(); this.fechar(); } });
    d.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) { r.cor = b.dataset.c; $$('.cor', d).forEach(x => x.classList.toggle('on', x === b)); d.style.setProperty('--c', `var(--${r.cor})`); await M.db.por('refs', r); M.refsMudaram(r); }
      else if ('f' in b.dataset) this.fechar(); else if ('ir' in b.dataset) M.irRef(id); else if (b.dataset.n) { this.fechar(); M.app.abrirNota(b.dataset.n); }
      else if ('ci' in b.dataset) { this.fechar(); M.citar({ ref: id, doc: r.doc, partes: r.partes }); }
      else if ('x' in b.dataset) { this.fechar(); M.excluirRef(id); }
    });
    if (nova) { const t = $('#f-titulo', d); t.focus(); t.select(); }
  }
};
M.excluirRef = async id => { const r = M.refs.get(id); await M.db.tirar('refs', id); M.refsMudaram(r); M.toast('Referência excluída.', 'Desfazer', async () => { await M.db.por('refs', r); M.refsMudaram(r); }); };
addEventListener('pointerdown', e => { if (M.ficha.el && !e.target.closest('.ficha,.aba')) M.ficha.fechar(); }, true);

M.linhaRef = (r, comDoc) => { const n = M.citadaEm(r.id).length; return `<div class="lr" draggable="true" data-r="${r.id}" style="--c:var(--${r.cor})"><button class="lr-ir" data-ir="${r.id}"><b>${M.esc(r.titulo)}</b>${r.nota ? `<span>${M.esc(r.nota)}</span>` : r.trecho ? `<span class="tr">${M.esc(r.trecho.slice(0, 150))}</span>` : ''}<small>${comDoc ? M.esc(M.docs.get(r.doc)?.titulo || '') + ', ' : ''}p. ${r.partes[0].p}${n ? `, em ${n} nota${n > 1 ? 's' : ''}` : ''}</small></button><button class="i" data-ed="${r.id}" title="Editar referência" aria-label="Editar referência">${M.ic('caneta')}</button><button class="i" data-ci="${r.id}" title="Citar na nota" aria-label="Citar na nota">${M.ic('citar')}</button></div>`; };
M.porTema = refs => { const g = new Map(); for (const r of refs) { const k = r.tema || ''; if (!g.has(k)) g.set(k, []); g.get(k).push(r); } return [...g].sort((a, b) => !a[0] - !b[0] || a[0].localeCompare(b[0], 'pt')); };
M.cliqueRefs = el => {
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { ir, ed, ci } = b.dataset; if (ir) M.irRef(ir); else if (ed) M.ficha.abrir(ed, b.getBoundingClientRect()); else if (ci) { const r = M.refs.get(ci); M.citar({ ref: ci, doc: r.doc, partes: r.partes }); } });
  el.addEventListener('dragstart', e => { const l = e.target.closest?.('.lr'); if (!l) return; const r = M.refs.get(l.dataset.r); e.dataTransfer.setData('application/x-margem', JSON.stringify({ ref: r.id, doc: r.doc, partes: r.partes, texto: r.trecho })); e.dataTransfer.setData('text/plain', r.trecho || r.titulo); });
};

/* painel lateral do leitor */
M.painel = {
  aba: 'refs', termo: '',
  iniciar() { const c = $('#painel-c'); M.cliqueRefs(c); $$('#painel nav button').forEach(b => b.onclick = () => { this.aba = b.dataset.a; this.pintar(); }); c.addEventListener('click', e => { const b = e.target.closest('[data-res],[data-d]'); if (!b) return; if (b.dataset.res) M.leitor.irPara({ p: +b.dataset.res, termo: this.termo }, true); else M.leitor.irDestino(this.sum[b.dataset.d].d); }); },
  async pintar() {
    const c = $('#painel-c'), L = M.leitor; $$('#painel nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === this.aba)); if (!L.doc) { c.innerHTML = ''; return; } const id = L.doc.id;
    if (this.aba === 'refs') { const v = M.refsDe(id); c.innerHTML = v.length ? M.porTema(v).map(([t, rs]) => `<h3>${M.esc(t || 'Sem tema')}</h3>${rs.map(r => M.linhaRef(r)).join('')}`).join('') : `<p class="dica">Selecione um trecho do PDF e toque em <b>Referência</b>. Cada uma vira uma aba na borda da página e uma linha deste índice.</p>`; }
    else if (this.aba === 'sumario') { c.innerHTML = '<p class="dica">Lendo o sumário…</p>'; this.sum = await L.sumario(); if (this.aba !== 'sumario' || L.doc?.id !== id) return; c.innerHTML = this.sum.length ? this.sum.map((s, i) => `<button class="ls" data-d="${i}" style="padding-left:${12 + s.n * 14}px">${M.esc(s.t)}</button>`).join('') : '<p class="dica">Este PDF não traz sumário. Suas referências podem cumprir esse papel.</p>'; }
    else if (this.aba === 'paginas') M.leitura.miniaturas(c);
    else {
      if (!$('#busca-doc')) { c.innerHTML = `<input id="busca-doc" type="search" placeholder="Buscar neste PDF" aria-label="Buscar neste PDF"><div id="res-doc"></div>`; const i = $('#busca-doc'); i.value = this.termo; i.oninput = M.debounce(() => { this.termo = i.value.trim(); this.buscar(); }, 200); i.onkeydown = e => { if (e.key === 'Enter') $('[data-res]', c)?.click(); }; i.focus(); } this.buscar();
    }
  },
  async buscar() {
    const o = $('#res-doc'), d = M.leitor.doc, t = this.termo; if (!o) return; if (t.length < 2) { o.innerHTML = '<p class="dica">Digite ao menos duas letras. Acentos não fazem diferença.</p>'; return; }
    if (!d.indexado) { o.innerHTML = '<p class="dica">Preparando a busca deste PDF…</p>'; return; } if (d.semTexto) { o.innerHTML = '<p class="dica">Este PDF é digitalizado e não tem texto para buscar. Use o recorte para criar referências.</p>'; return; }
    const v = await M.buscarTexto(d.id, t, 200); if (this.termo !== t || !$('#res-doc')) return; o.innerHTML = `<p class="dica">${v.length ? (v.length >= 200 ? 'Mais de 200' : v.length) + ' ocorrência' + (v.length > 1 ? 's' : '') : 'Nada encontrado para “' + M.esc(t) + '”.'}</p>` + v.map(r => `<button class="ls res" data-res="${r.p}"><small>p. ${r.p}</small>${M.esc(r.a)}<mark>${M.esc(r.m)}</mark>${M.esc(r.b)}</button>`).join('');
  }
};

/* índice geral, com todas as referências de todos os PDFs */
M.indice = {
  modo: 'refs',
  iniciar() { $('#indice-modo').onclick = e => { const b = e.target.closest('button'); if (b) { this.modo = b.dataset.i; this.pintar(); } }; $('#indice-rev').onclick = () => M.estudo.revisar($('#indice-doc').value); $('#indice-novo').onclick = () => M.estudo.novo(); $('#indice-c').addEventListener('click', e => { const b = e.target.closest('[data-tv],[data-te],[data-tx]'); if (b) M.estudo.clique(b); }); M.cliqueRefs($('#indice-c')); $('#indice-q').oninput = M.debounce(() => this.pintar(), 150); $('#indice-doc').onchange = () => this.pintar(); $('#indice-md').onclick = () => { M.salvarArquivo(this.md(), 'Índice de referências.md', 'text/markdown'); }; $('#indice-pr').onclick = () => { document.body.dataset.imprimir = 'indice'; print(); }; },
  lista() { const q = M.norm($('#indice-q').value.trim()), d = $('#indice-doc').value; return [...M.refs.values()].filter(r => M.docs.has(r.doc) && !M.docs.get(r.doc).lixo && (!d || r.doc === d) && (!q || M.norm([r.titulo, r.tema, r.nota, r.trecho, M.docs.get(r.doc).titulo].join(' ')).includes(q))).sort((a, b) => M.docs.get(a.doc).titulo.localeCompare(M.docs.get(b.doc).titulo, 'pt') || a.partes[0].p - b.partes[0].p); },
  md() { return '# Índice de referências\n\n' + M.porTema(this.lista()).map(([t, rs]) => `## ${t || 'Sem tema'}\n\n` + rs.map(r => `- **${r.titulo}** (${M.docs.get(r.doc).titulo}, p. ${r.partes[0].p})${r.trecho ? `\n  > ${r.trecho}` : ''}${r.nota ? `\n\n  ${r.nota.replace(/\n/g, '\n  ')}` : ''}`).join('\n')).join('\n\n') + '\n'; },
  pintar() {
    const s = $('#indice-doc'), at = s.value, com = new Set([...M.refs.values(), ...M.termos.values()].map(r => r.doc)), gl = this.modo === 'termos'; $$('#indice-modo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.i === this.modo)); $('#indice-novo').hidden = !gl; $('#indice-md').hidden = $('#indice-pr').hidden = gl; $('#v-indice h1').textContent = gl ? 'Glossário' : 'Índice de referências'; s.innerHTML = '<option value="">Todos os PDFs</option>' + [...M.docs.values()].filter(d => com.has(d.id) && !d.lixo).map(d => `<option value="${d.id}">${M.esc(d.titulo)}</option>`).join(''); s.value = at; if (s.selectedIndex < 0) s.value = '';
    if (gl) { const v = M.estudo.lista(M.norm($('#indice-q').value.trim()), s.value); $('#indice-c').innerHTML = v.length ? `<div class="glos">${M.estudo.html(v)}</div>` : `<div class="vazio"><h2>${M.termos.size ? 'Nenhum termo com esse filtro' : 'Seu glossário está vazio'}</h2><p>Selecione uma palavra ou expressão num PDF e toque no ícone de livro. Os termos entram na revisão junto com as referências.</p></div>`; return; }
    const v = this.lista(); $('#indice-c').innerHTML = v.length ? M.porTema(v).map(([t, rs]) => `<section class="tema"><h2>${M.esc(t || 'Sem tema')}<small>${rs.length}</small></h2><div>${rs.map(r => M.linhaRef(r, true)).join('')}</div></section>`).join('') : `<div class="vazio"><h2>${M.refs.size ? 'Nenhuma referência com esse filtro' : 'Seu índice começa na primeira referência'}</h2><p>${M.refs.size ? 'Tente outra palavra ou escolha todos os PDFs.' : 'Abra um PDF, selecione um trecho e toque em Referência. Aqui elas aparecem reunidas por tema, vindas de todos os seus arquivos.'}</p></div>`;
  }
};
