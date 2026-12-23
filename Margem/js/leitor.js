/* Leitor de PDF: páginas virtualizadas, texto selecionável, marcações e abas de referência. */
M.leitor = (() => {
  const L = { doc: null, pdf: null, zoom: 1, pags: [], marcas: new Map(), trilha: [] };
  const SVG = 'http://www.w3.org/2000/svg';
  let rol, col, obs, sel = null, apagadas = [];

  function motor() {
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([PDF_WORKER_SRC], { type: 'text/javascript' }));
    return pdfjsLib;
  }
  L.abrirPdf = dados => {
    const t = motor().getDocument({ data: dados, isEvalSupported: false, enableXfa: false });
    t.onPassword = async (volta, motivo) => { const r = await M.pergunta({ titulo: motivo === 2 ? 'Senha incorreta' : 'PDF protegido', texto: 'Digite a senha deste arquivo.', campos: [{ n: 's', r: 'Senha', tipo: 'password' }], ok: 'Abrir' }); r ? volta(r.s) : t.destroy(); };
    return t.promise;
  };

  L.iniciar = () => {
    rol = $('#pdf-rolagem'); col = $('#pdf-paginas');
    rol.addEventListener('scroll', aoRolar, { passive: true });
    rol.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); L.zoomPara(L.zoom * Math.exp(-e.deltaY / 400), e.clientY); } }, { passive: false });
    M.tinta.pinca(rol, { inicio: (x, y) => { const b = col.getBoundingClientRect(); col.style.transformOrigin = `${x - b.left}px ${y - b.top}px`; M.pop.fechar(); M.tinta.soltar(); }, muda: (f, x, y, c) => col.style.transform = `translate(${x - c[0]}px,${y - c[1]}px) scale(${f})`, fim: (f, x, y) => { col.style.transform = ''; if (Math.abs(f - 1) > .03) { const r = rol.getBoundingClientRect(), px = (rol.scrollLeft + x - r.left) / (rol.scrollWidth || 1), z0 = L.zoom; L.zoomPara(L.zoom * f, y); if (L.zoom !== z0) rol.scrollLeft = px * rol.scrollWidth - (x - r.left); } } });
    new ResizeObserver(M.debounce(() => { if (L.doc && L.ajustar) L.caber(); }, 80)).observe(rol);
    document.addEventListener('selectionchange', M.debounce(aoSelecionar, 200));
    col.addEventListener('pointerdown', e => { const tl = e.target.closest('.tl'); if (tl) tl.classList.add('selecionando'); M.pop.fechar(); });
    addEventListener('pointerup', () => { $$('.tl.selecionando').forEach(x => x.classList.remove('selecionando')); setTimeout(aoSelecionar, 10, true); });
    col.addEventListener('click', aoClicar);
    document.addEventListener('copy', e => { if (!sel || !noLeitor(getSelection())) return; e.preventDefault(); L.pacote(e.clipboardData, sel); });
    col.addEventListener('dragstart', e => { if (sel) L.pacote(e.dataTransfer, sel); });
  };
  /* o mesmo pacote serve para copiar/colar e para arrastar até a nota */
  L.pacote = (dt, s) => { dt.setData('text/plain', `“${s.texto}” (${L.doc.titulo}, p. ${s.partes[0].p})`); dt.setData('application/x-margem', JSON.stringify({ doc: L.doc.id, texto: s.texto, partes: s.partes })); };

  L.abrir = async (id, alvo) => {
    if (L.doc?.id === id) { if (alvo) L.irPara(alvo, true); return true; }
    await L.fechar();
    const doc = M.docs.get(id); if (!doc) { M.toast('Este PDF não está mais na biblioteca.'); return false; }
    const vez = L.vez = M.id();
    $('#pdf-vazio').hidden = true; col.innerHTML = '<p class="carregando">Abrindo…</p>';
    const arq = await M.db.ler('arquivos', id); if (!arq) { col.innerHTML = '<p class="carregando">O arquivo deste PDF não foi encontrado. Importe-o de novo.</p>'; return false; }
    let pdf; try { pdf = await L.abrirPdf(new Uint8Array(arq.dados.slice(0))); } catch (e) { col.innerHTML = '<p class="carregando">Não foi possível abrir este PDF. O arquivo pode estar protegido ou danificado.</p>'; return false; }
    const marcas = await M.db.marcasDe(id); const p1 = (await pdf.getPage(1)).getViewport({ scale: 1 });
    if (L.vez !== vez) { pdf.destroy(); return false; }
    L.doc = doc; L.pdf = pdf; L.marcas = new Map(marcas.map(m => [m.id, m])); L.trilha = []; M.hist.pdf = { u: [], r: [] };
    doc.aberto = Date.now(); if (doc.status === 'ler') doc.status = 'lendo'; M.db.por('docs', doc);
    col.innerHTML = ''; L.pags = [];
    obs = new IntersectionObserver(es => es.forEach(e => { const p = L.pags[e.target.dataset.p - 1]; if (!p) return; p.vis = e.isIntersecting; p.vis ? desenhar(p) : soltar(p); }), { root: rol, rootMargin: '900px 0px' });
    const fr = document.createDocumentFragment();
    for (let i = 1; i <= pdf.numPages; i++) {
      const [w, h] = doc.tamanhos?.[i - 1] || [p1.width, p1.height];
      const el = document.createElement('section'); el.className = 'pag'; el.dataset.p = i; el.setAttribute('aria-label', 'Página ' + i);
      el.innerHTML = `<div class="tela"></div><svg class="cm"></svg><div class="tl"></div><svg class="ct"></svg><div class="surf"></div><div class="caixas"></div><div class="abas"></div><span class="num">${i}</span>`;
      const p = { n: i, el, w, h }; L.pags.push(p); fr.append(el);
      M.tinta.ligar($('.surf', el), {
        svg: () => $('.ct', el), escala: () => L.zoom, rolar: () => rol, ferramenta: () => M.ferr.f, hist: 'pdf', dono: () => L.doc,
        lista: () => [...L.marcas.values()].filter(m => m.tipo === 'tinta' && m.p === i).map(m => m.t),
        aplicar: (tira, poe) => { tira.forEach(t => L.marcas.delete(t.id)); poe.forEach(t => L.marcas.set(t.id, { id: t.id, doc: doc.id, tipo: 'tinta', p: i, t })); if (p.pronta) M.tinta.domTrocar($('.ct', el), tira, poe); },
        gravar: (tira, poe) => { const v = new Set(poe.map(t => t.id)); tira.forEach(t => v.has(t.id) || M.db.tirar('marcas', t.id)); poe.forEach(t => M.db.por('marcas', { id: t.id, doc: doc.id, tipo: 'tinta', p: i, t })); },
        extra: (x, y) => { for (const m of L.marcas.values()) if (m.partes?.some(a => a.p === i && dentro(a.rs, x, y))) { L.marcas.delete(m.id); apagadas.push(m); pintarMarca(m); } },
        fimExtra: () => { const v = apagadas; apagadas = []; if (!v.length) return; v.forEach(m => M.db.tirar('marcas', m.id)); M.hist.fez('pdf', () => v.forEach(m => repor(m)), () => v.forEach(m => tirar(m))); },
        marcaTexto: (fase, e) => marcaTexto(p, fase, e),
        texto: (x, y) => { const m = { id: M.id(), doc: L.doc.id, tipo: 'texto', p: i, x, y, w: Math.min(220, p.w - x - 8), txt: '', c: M.ferr.corCaneta }; L.marcas.set(m.id, m); caixas(p); setTimeout(() => $(`[data-cx="${m.id}"] textarea`)?.focus(), 0); },
        recorte: (x, y, w, h, e) => recortar(p, [x, y, w, h], e)
      });
    }
    col.append(fr); medir();
    const larg = Math.max(...L.pags.map(p => p.w)); L.larg = larg;
    if (doc.pos?.zoom && !doc.pos.ajustar) { L.ajustar = false; aplicarZoom(doc.pos.zoom); } else { L.ajustar = true; L.caber(true); }
    if (alvo) L.irPara(alvo, false); else if (doc.pos) rol.scrollTop = (L.pags[doc.pos.p - 1]?.el.offsetTop || 0) + (doc.pos.y || 0) * L.zoom; else rol.scrollTop = 0;
    L.pags.forEach(p => obs.observe(p.el)); aoRolar(); M.painel.pintar(); M.app.titulos(); M.leitura.botao();
    M.indexar(doc.id);
    return true;
  };
  L.fechar = async () => {
    if (!L.doc) return; if (M.voz.origem === 'pdf') M.voz.fechar(); salvarPos.agora(); obs?.disconnect(); L.pags.forEach(soltar); const pdf = L.pdf; L.doc = L.pdf = null; L.pags = []; L.marcas.clear(); col.innerHTML = ''; sel = null; M.pop.fechar(); $('#pdf-vazio').hidden = false; try { await pdf.destroy(); } catch { }
  };
  const medir = () => L.pags.forEach(p => { p.el.style.width = p.w * L.zoom + 'px'; p.el.style.height = p.h * L.zoom + 'px'; $$('svg', p.el).forEach(s => s.setAttribute('viewBox', `0 0 ${p.w} ${p.h}`)); });
  function aplicarZoom(z) { L.zoom = Math.max(.3, Math.min(5, z)); col.style.setProperty('--scale-factor', L.zoom); medir(); $('#zoom').textContent = Math.round(L.zoom * 100) + '%'; }
  L.zoomPara = (z, cy) => {
    if (!L.doc) return; const r = rol.getBoundingClientRect(), dy = (cy ?? r.top + 80) - r.top, a = L.atual(), y = (rol.scrollTop + dy - a.el.offsetTop) / L.zoom;
    L.ajustar = false; aplicarZoom(z); rol.scrollTop = a.el.offsetTop + y * L.zoom - dy; redesenhar(); salvarPos(); M.pop.fechar(); M.tinta.reposicionar();
  };
  L.caber = inicio => { if (!L.larg) return; const a = !inicio && L.atual(), y = a ? (rol.scrollTop - a.el.offsetTop) / L.zoom : 0; L.ajustar = true; aplicarZoom(Math.min(2.2, (rol.clientWidth - 58) / L.larg, M.pref.get('modoPag') === 'pagina' ? (rol.clientHeight - 30) / Math.max(...L.pags.map(p => p.h)) : 9)); if (a) { rol.scrollTop = a.el.offsetTop + y * L.zoom; redesenhar(); } };
  const redesenhar = M.debounce(() => L.pags.forEach(p => p.vis && desenhar(p)), 160);
  L.atual = () => { const y = rol.scrollTop + rol.clientHeight * .35; let a = 0, b = L.pags.length - 1; while (a < b) { const m = (a + b + 1) >> 1; L.pags[m].el.offsetTop <= y ? a = m : b = m - 1; } return L.pags[a]; };
  const salvarPos = M.debounce(() => { const d = L.doc; if (!d) return; const a = L.atual(); d.pos = { p: a.n, y: (rol.scrollTop - a.el.offsetTop) / L.zoom, zoom: L.zoom, ajustar: L.ajustar }; M.db.por('docs', d); }, 500);
  function aoRolar() { if (!L.doc || !L.pags.length) return; const a = L.atual(); const c = $('#pag'); if (document.activeElement !== c) c.value = a.n; $('#pags').textContent = 'de ' + L.pags.length; salvarPos(); }
  L.guardar = () => salvarPos.agora();

  async function desenhar(p) {
    if (p.z === L.zoom && p.pronta) return; const vez = p.vez = {}; p.tarefa?.cancel(); p.pronta = false;
    const pdf = L.pdf; let pg; try { pg = p.pg ||= await pdf.getPage(p.n); } catch { return; }
    if (p.vez !== vez || !L.pdf) return;
    const v1 = pg.getViewport({ scale: 1 });
    if (Math.abs(v1.width - p.w) > .5 || Math.abs(v1.height - p.h) > .5) { const antes = p.el.offsetTop + p.el.offsetHeight < rol.scrollTop, h0 = p.el.offsetHeight; p.w = v1.width; p.h = v1.height; medir(); if (antes) rol.scrollTop += p.el.offsetHeight - h0; }
    const z = L.zoom; let dpr = Math.min(devicePixelRatio || 1, 3); const area = p.w * p.h * z * z; if (area * dpr * dpr > 14e6) dpr = Math.sqrt(14e6 / area);
    const cv = document.createElement('canvas'); cv.width = Math.round(p.w * z * dpr); cv.height = Math.round(p.h * z * dpr);
    p.tarefa = pg.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: pg.getViewport({ scale: z * dpr }) });
    try { await p.tarefa.promise; } catch { return; }
    if (p.vez !== vez) return; $('.tela', p.el).replaceChildren(cv); p.z = z; p.pronta = true;
    if (!p.txt) {
      const tl = $('.tl', p.el), tc = await pg.getTextContent(); if (p.vez !== vez) return; tl.innerHTML = ''; p.txt = true;
      p.el.classList.toggle('semtexto', !tc.items.some(i => i.str.trim()));
      try { await pdfjsLib.renderTextLayer({ textContentSource: tc, container: tl, viewport: v1.clone({ scale: L.zoom }), textDivs: [] }).promise; } catch { }
      const fim = document.createElement('div'); fim.className = 'fimtexto'; tl.append(fim);
    }
    pintar(p); p.espera?.splice(0).forEach(f => f());
  }
  function soltar(p) { p.vis = false; p.vez = null; p.tarefa?.cancel(); if (sel?.partes.some(a => a.p === p.n)) return; $('.tela', p.el).replaceChildren(); $('.tl', p.el).replaceChildren(); $('.cm', p.el).replaceChildren(); $('.ct', p.el).replaceChildren(); p.pronta = p.txt = false; p.pg?.cleanup?.(); }

  /* ---- marcações ---- */
  const dentro = (rs, x, y) => rs.some(r => x >= r[0] - 1 && x <= r[0] + r[2] + 1 && y >= r[1] - 1 && y <= r[1] + r[3] + 1);
  const ret = (r, cor, cls) => { const e = document.createElementNS(SVG, 'rect'); e.setAttribute('x', r[0]); e.setAttribute('width', r[2]); if (cls) { e.setAttribute('y', r[1] + r[3] - 1.2); e.setAttribute('height', 1.4); } else { e.setAttribute('y', r[1]); e.setAttribute('height', r[3]); } e.setAttribute('fill', M.HEX[cor] || cor); if (cls) e.setAttribute('class', cls); return e; };
  function pintar(p) {
    if (!p.pronta) { abas(p); caixas(p); return; }
    const a = $('.cm', p.el), b = $('.ct', p.el); a.replaceChildren(); b.replaceChildren();
    for (const m of L.marcas.values()) {
      if (m.tipo === 'tinta') { if (m.p === p.n) b.append(M.tinta.no(m.t)); }
      else if (m.partes) for (const x of m.partes) if (x.p === p.n) x.rs.forEach(r => a.append(ret(r, m.cor, m.tipo === 'sub' ? 'sub' : '')));
    }
    for (const r of M.refsDe(L.doc.id)) for (const x of r.partes) if (x.p === p.n) x.rs.forEach(q => a.append(r.img ? contorno(q, r.cor) : ret(q, r.cor, 'ref')));
    abas(p); caixas(p);
  }
  const contorno = (q, cor) => { const e = ret(q, cor); e.setAttribute('fill', 'none'); e.setAttribute('stroke', M.HEX[cor]); e.setAttribute('stroke-width', 1.5); return e; };
  function abas(p) {
    const c = $('.abas', p.el); c.replaceChildren(); let ult = -99; p.el.classList.toggle('marcada', !!M.leitura.marcado(p.n));
    for (const r of M.refsDe(L.doc.id)) if (r.partes[0].p === p.n) {
      const y = Math.max((r.partes[0].rs[0]?.[1] || 0) / p.h * 100, ult + 4.2); ult = y; const b = document.createElement('button'); b.className = 'aba'; b.style.cssText = `top:${y}%;--c:var(--${r.cor})`; b.title = r.titulo; b.setAttribute('aria-label', 'Referência: ' + r.titulo); b.innerHTML = `<span>${M.esc(r.titulo)}</span>`; b.onclick = e => { e.stopPropagation(); M.ficha.abrir(r.id, b.getBoundingClientRect()); }; c.append(b);
    }
  }
  function caixas(p) {
    const c = $('.caixas', p.el); if (c.contains(document.activeElement)) return; c.replaceChildren();
    for (const m of L.marcas.values()) if (m.tipo === 'texto' && m.p === p.n) {
      const d = document.createElement('div'); d.className = 'cx'; d.dataset.cx = m.id; d.style.cssText = `left:${m.x / p.w * 100}%;top:${m.y / p.h * 100}%;width:${m.w / p.w * 100}%;color:${m.c}`; d.innerHTML = `<i title="Arrastar"></i><textarea rows="1" spellcheck="true" aria-label="Texto na página"></textarea>`;
      const t = $('textarea', d); t.value = m.txt; const alt = () => { t.style.height = 0; t.style.height = t.scrollHeight + 'px'; }; t.oninput = () => { m.txt = t.value; alt(); }; let antes = m.txt;
      t.onfocus = () => antes = m.txt;
      t.onblur = () => { const novo = m.txt; if (!novo.trim()) { L.marcas.delete(m.id); d.remove(); if (antes) { M.db.tirar('marcas', m.id); const x = { ...m, txt: antes }; M.hist.fez('pdf', () => repor(x), () => tirar(x)); } return; } if (novo === antes) return; M.db.por('marcas', { ...m }); const era = antes; M.hist.fez('pdf', () => era ? repor({ ...m, txt: era }) : tirar(m), () => repor({ ...m, txt: novo })); antes = novo; };
      const g = $('i', d); g.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); g.setPointerCapture(e.pointerId); const x0 = e.clientX, y0 = e.clientY, a = m.x, b = m.y; g.onpointermove = v => { m.x = Math.max(0, Math.min(p.w - 30, a + (v.clientX - x0) / L.zoom)); m.y = Math.max(0, Math.min(p.h - 14, b + (v.clientY - y0) / L.zoom)); d.style.left = m.x / p.w * 100 + '%'; d.style.top = m.y / p.h * 100 + '%'; }; g.onpointerup = () => { g.onpointermove = null; if (m.txt.trim()) M.db.por('marcas', { ...m }); }; };
      c.append(d); requestAnimationFrame(alt);
    }
  }
  const pintarMarca = m => (m.partes ? m.partes.map(a => a.p) : [m.p]).forEach(n => L.pags[n - 1] && pintar(L.pags[n - 1]));
  L.pintarPags = ns => ns.forEach(n => L.pags[n - 1] && pintar(L.pags[n - 1]));
  L.pintarTudo = () => L.pags.forEach(p => pintar(p));
  const repor = m => { if (L.doc?.id === m.doc) { L.marcas.set(m.id, m); pintarMarca(m); } return M.db.por('marcas', m); };
  const tirar = m => { L.marcas.delete(m.id); if (L.doc?.id === m.doc) pintarMarca(m); return M.db.tirar('marcas', m.id); };
  L.addMarca = m => { repor(m); M.hist.fez('pdf', () => tirar(m), () => repor(m)); };

  /* marca-texto que gruda no texto, com caneta, dedo ou mouse */
  let ancora = null; const cursorTexto = (p, e) => { const s = $('.surf', p.el); s.style.pointerEvents = 'none'; let r = null; for (const dy of [0, -5, 5]) { const c = document.caretRangeFromPoint?.(e.clientX, e.clientY + dy); if (c?.startContainer.nodeType === 3 && c.startContainer.parentElement.closest('.tl') === $('.tl', p.el)) { const b = c.startContainer.parentElement.getBoundingClientRect(); if (e.clientY > b.top - 9 && e.clientY < b.bottom + 9 && e.clientX > b.left - 14 && e.clientX < b.right + 14) { r = [c.startContainer, c.startOffset]; break; } } } s.style.pointerEvents = ''; return r; };
  function marcaTexto(p, fase, e) { if (fase === 'inicio') { if (!p.txt || p.el.classList.contains('semtexto')) return false; ancora = cursorTexto(p, e); if (!ancora) return false; getSelection().removeAllRanges(); M.pop.fechar(); return true; } if (fase === 'move') { const c = cursorTexto(p, e); if (c) getSelection().setBaseAndExtent(...ancora, ...c); return; } ancora = null; const n = fase === 'fim' && lerSelecao(); if (n) { sel = n; L.marcarSel(M.ferr.corMarca); } else L.limparSel(); }

  /* ---- seleção de texto ---- */
  const noLeitor = s => s?.rangeCount && !s.isCollapsed && col.contains(s.anchorNode) && s.anchorNode.parentElement?.closest('.tl');
  function lerSelecao() {
    const s = getSelection(); if (!noLeitor(s)) return null; const g = s.getRangeAt(0), por = new Map(); let texto = '', yAnt = null, pAnt = 0;
    const raiz = g.commonAncestorContainer; const it = document.createTreeWalker(raiz.nodeType === 3 ? raiz.parentNode : raiz, 4);
    for (let n = it.nextNode(); n; n = it.nextNode()) {
      if (!g.intersectsNode(n)) continue; const tl = n.parentElement.closest('.tl'); if (!tl) continue;
      const a = n === g.startContainer ? g.startOffset : 0, b = n === g.endContainer ? g.endOffset : n.length; if (b <= a) continue;
      const pel = tl.parentElement, pn = +pel.dataset.p, base = pel.getBoundingClientRect(), r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); const str = n.data.slice(a, b);
      let y = null; for (const q of r.getClientRects()) { if (q.width < 1) continue; y ??= q.top + q.height / 2; if (!por.has(pn)) por.set(pn, []); por.get(pn).push([(q.left - base.left) / L.zoom, (q.top - base.top) / L.zoom, q.width / L.zoom, q.height / L.zoom]); }
      if (texto && y !== null && yAnt !== null && (pn !== pAnt || Math.abs(y - yAnt) > 3)) { if (/\p{L}-$/u.test(texto) && /^\p{Ll}/u.test(str)) texto = texto.slice(0, -1); else if (!/\s$/.test(texto)) texto += ' '; }
      texto += str; if (y !== null) { yAnt = y; pAnt = pn; }
    }
    texto = texto.replace(/\s+/g, ' ').trim(); if (!texto) return null;
    return { texto, partes: [...por].map(([p, rs]) => ({ p, rs: juntar(rs) })), caixa: g.getBoundingClientRect() };
  }
  function juntar(rs) {
    const out = []; for (const r of rs.sort((a, b) => Math.abs(a[1] - b[1]) > Math.min(a[3], b[3]) / 2 ? a[1] - b[1] : a[0] - b[0])) {
      const u = out[out.length - 1], sob = u && Math.min(u[1] + u[3], r[1] + r[3]) - Math.max(u[1], r[1]);
      if (u && sob > Math.min(u[3], r[3]) * .5 && r[0] - (u[0] + u[2]) < r[3] * 1.6) { const x = Math.min(u[0], r[0]), y = Math.min(u[1], r[1]); u[2] = Math.max(u[0] + u[2], r[0] + r[2]) - x; u[3] = Math.max(u[1] + u[3], r[1] + r[3]) - y; u[0] = x; u[1] = y; } else out.push([...r]);
    } return out.map(r => r.map(v => Math.round(v * 10) / 10));
  }
  function aoSelecionar(solto) {
    if (!L.doc) return; if ($('.tl.selecionando')) return; const s = getSelection();
    if (!noLeitor(s)) { if (sel && !document.activeElement?.closest?.('.pop,.ficha')) { sel = null; if (!M.pop.fixo) M.pop.fechar(); } return; }
    const n = lerSelecao(); if (!n) return; sel = n;
    if (M.ferr.f === 'marca') { if (solto !== true) return; L.marcarSel(M.ferr.corMarca); return; }
    M.pop.selecao(n);
  }
  L.selecao = () => sel;
  L.limparSel = () => { getSelection().removeAllRanges(); sel = null; M.pop.fechar(); };
  L.marcarSel = (cor, tipo = 'marca') => { if (!sel) return; L.addMarca({ id: M.id(), doc: L.doc.id, tipo, cor, partes: sel.partes, txt: sel.texto, em: Date.now() }); if (tipo === 'marca') { M.ferr.corMarca = cor; M.app.ferramentas(); } L.limparSel(); };
  function aoClicar(e) {
    if (M.ferr.f !== 'sel' || !getSelection().isCollapsed) return; const el = e.target.closest('.pag'); if (!el || e.target.closest('.aba,.cx')) return;
    const p = L.pags[el.dataset.p - 1], b = el.getBoundingClientRect(), x = (e.clientX - b.left) / L.zoom, y = (e.clientY - b.top) / L.zoom, r0 = { left: e.clientX, right: e.clientX, top: e.clientY - 8, bottom: e.clientY + 8 };
    const r = M.refsDe(L.doc.id).find(r => r.partes.some(a => a.p === p.n && dentro(a.rs, x, y))); if (r) return M.ficha.abrir(r.id, r0);
    const m = [...L.marcas.values()].reverse().find(m => m.partes?.some(a => a.p === p.n && dentro(a.rs, x, y))); if (m) M.pop.marca(m, r0);
  }
  L.trocarCor = (m, cor) => { const era = m.cor; const f = c => { m.cor = c; return repor(m); }; f(cor); M.hist.fez('pdf', () => f(era), () => f(cor)); };
  L.apagarMarca = m => { tirar(m); M.hist.fez('pdf', () => repor(m), () => tirar(m)); };
  async function recortar(p, q, e) {
    const pg = p.pg || await L.pdf.getPage(p.n), k = Math.min(3, 1100 / q[2]), cv = document.createElement('canvas'); cv.width = Math.round(q[2] * k); cv.height = Math.round(q[3] * k); const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: c, viewport: pg.getViewport({ scale: k, offsetX: -q[0] * k, offsetY: -q[1] * k }) }).promise;
    const s = { texto: '', img: cv.toDataURL('image/jpeg', .85), partes: [{ p: p.n, rs: [q.map(v => Math.round(v * 10) / 10)] }] }; sel = s; M.app.usar('sel'); sel = s; M.pop.selecao({ ...s, caixa: { left: e.clientX - 40, right: e.clientX + 40, top: e.clientY - 10, bottom: e.clientY } }, true);
  }

  /* ---- ir e voltar ---- */
  L.irPara = (alvo, lembrar) => {
    const p = L.pags[Math.max(1, Math.min(L.pags.length, alvo.p)) - 1]; if (!p) return;
    if (lembrar) { const a = L.atual(); L.trilha.push({ n: a.n, topo: (rol.scrollTop - a.el.offsetTop) / L.zoom }); if (L.trilha.length > 30) L.trilha.shift(); botaoVoltar(); }
    const y = alvo.y ?? alvo.rs?.[0]?.[1]; rol.scrollTop = p.el.offsetTop + (y == null ? -12 : y * L.zoom - rol.clientHeight * .28);
    if (alvo.rs) quandoPronta(p, () => piscar(p, alvo.rs)); if (alvo.termo) quandoPronta(p, () => acharNoTexto(p, alvo.termo)); aoRolar();
  };
  const quandoPronta = (p, f) => p.pronta && p.txt ? f() : (p.espera ||= []).push(f);
  const piscar = (p, rs) => { const a = $('.ct', p.el); rs.forEach(r => { const e = ret(r, '#2a3ad0'); e.setAttribute('class', 'pisca'); e.setAttribute('rx', 2); a.append(e); setTimeout(() => e.remove(), 1900); }); };
  function acharNoTexto(p, termo) {
    const tl = $('.tl', p.el); let s = ''; const mapa = []; for (const e of tl.childNodes) { if (e.nodeName === 'BR') s += ' '; else if (e.firstChild?.nodeType === 3) { mapa.push([s.length, e.firstChild]); s += e.firstChild.data; } }
    const n = M.norm(s), t = M.norm(termo), b = p.el.getBoundingClientRect(), rs = []; for (let i = n.indexOf(t), k = 0; i >= 0 && k < 40; i = n.indexOf(t, i + 1), k++) for (const [o, no] of mapa) { const a = Math.max(0, i - o), z = Math.min(no.length, i + t.length - o); if (z > a && a < no.length) { const r = document.createRange(); r.setStart(no, a); r.setEnd(no, z); for (const q of r.getClientRects()) rs.push([(q.left - b.left) / L.zoom, (q.top - b.top) / L.zoom, q.width / L.zoom, q.height / L.zoom]); } }
    if (rs.length) { rol.scrollTop = p.el.offsetTop + rs[0][1] * L.zoom - rol.clientHeight * .3; piscar(p, rs); }
  }
  /* texto da página com a posição de cada trecho, para a voz e para a busca */
  L.textoPagina = n => new Promise(ok => { const p = L.pags[n - 1]; const f = () => { const tl = $('.tl', p.el), b = p.el.getBoundingClientRect(); let s = ''; const m = []; for (const e of tl.childNodes) { if (e.nodeName === 'BR') { if (s && !/\s$/.test(s)) s = /\p{L}-$/u.test(s) ? s.slice(0, -1) : s + ' '; } else if (e.firstChild?.nodeType === 3) { const r = e.getBoundingClientRect(), y = (r.top - b.top) / b.height; if ((y < .06 || y > .93) && e.textContent.trim().length < 70) continue; m.push([s.length, e.firstChild]); s += e.firstChild.data; } } ok({ p, s, m }); }; const r = p.el.getBoundingClientRect(), v = rol.getBoundingClientRect(); if (r.bottom < v.top + 40 || r.top > v.bottom - 40) L.irPara({ p: n, y: 0 }); quandoPronta(p, () => setTimeout(f, 30)); });
  L.realcar = ({ p, m }, a, z) => { const b = p.el.getBoundingClientRect(), c = $('.ct', p.el); let y0; for (const [o, no] of m) { const i = Math.max(0, a - o), j = Math.min(no.length, z - o); if (j <= i || i >= no.length || !no.isConnected) continue; const r = document.createRange(); r.setStart(no, i); r.setEnd(no, j); for (const q of r.getClientRects()) { if (q.width < 1) continue; const e = ret([(q.left - b.left) / L.zoom, (q.top - b.top) / L.zoom, q.width / L.zoom, q.height / L.zoom], '#2a3ad0'); e.setAttribute('class', 'lendo'); c.append(e); y0 ??= q.top; } } const v = rol.getBoundingClientRect(); if (y0 != null && (y0 < v.top + 30 || y0 > v.bottom - 110)) rol.scrollBy({ top: y0 - v.top - v.height * .3, behavior: 'smooth' }); };
  L.recarregar = async () => { if (!L.doc) return; L.marcas = new Map((await M.db.marcasDe(L.doc.id)).map(m => [m.id, m])); L.pintarTudo(); M.painel.pintar(); };
  L.voltar = () => { const t = L.trilha.pop(); if (!t) return; rol.scrollTop = L.pags[t.n - 1].el.offsetTop + t.topo * L.zoom; botaoVoltar(); };
  function botaoVoltar() { const b = $('#voltar-p'), t = L.trilha.at(-1); b.hidden = !t; if (t) $('span', b).textContent = 'Voltar à página ' + t.n; }
  L.botaoVoltar = botaoVoltar;
  L.sumario = async () => {
    const o = await L.pdf?.getOutline(); const f = (v, n) => (v || []).flatMap(x => [{ t: x.title, d: x.dest, n }, ...f(x.items, n + 1)]); return f(o, 0);
  };
  L.irDestino = async d => { try { if (typeof d === 'string') d = await L.pdf.getDestination(d); if (!d) return; const i = typeof d[0] === 'object' ? await L.pdf.getPageIndex(d[0]) : d[0]; const pg = await L.pdf.getPage(i + 1), v = pg.getViewport({ scale: 1 }); const y = d[1]?.name === 'XYZ' && d[3] != null ? v.convertToViewportPoint(d[2] || 0, d[3])[1] : 0; L.irPara({ p: i + 1, y }, true); } catch { M.toast('Este item do sumário não aponta para uma página.'); } };
  return L;
})();

/* Importação e índice de texto */
M.importar = async (arquivos, pasta = '') => {
  const v = [...arquivos].filter(f => /\.pdf$/i.test(f.name) || f.type === 'application/pdf' || M.livros.TIPOS.test(f.name)); if (!v.length) { M.toast('Formato não aceito. Use PDF, EPUB, FB2, MOBI, AZW3, CBZ, imagens, Word, TXT ou Markdown.'); return []; }
  const ids = []; let i = 0;
  for (const f of v) {
    $('#ocupado').hidden = false; $('#ocupado').textContent = v.length > 1 ? `Importando ${++i} de ${v.length}…` : 'Importando…';
    try {
      let dados = await f.arrayBuffer(), conv, orig; const igual = [...M.docs.values()].find(d => (d.bytesOrig || d.bytes) === dados.byteLength && d.arquivo === f.name);
      if (igual) { if (igual.lixo) { igual.lixo = 0; await M.db.por('docs', igual); } ids.push(igual.id); M.toast(`“${igual.titulo}” já está na biblioteca.`); continue; }
      if (M.livros.TIPOS.test(f.name)) { orig = dados; const oc = $('#ocupado'); oc.textContent = `Preparando “${f.name}”…`; conv = await M.livros.converter(f.name, dados, M.pref.get('letraLivro', 'media'), p => oc.textContent = `Preparando “${f.name}”… ${Math.round(p * 100)}%`); dados = conv.pdf.buffer.slice(conv.pdf.byteOffset, conv.pdf.byteOffset + conv.pdf.byteLength); }
      const pdf = await M.leitor.abrirPdf(new Uint8Array(dados.slice(0))), meta = await pdf.getMetadata().catch(() => ({})), pg = await pdf.getPage(1), v1 = pg.getViewport({ scale: 1 }), cv = document.createElement('canvas'), k = 360 / v1.width; cv.width = 360; cv.height = Math.min(620, Math.round(v1.height * k));
      await pg.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: pg.getViewport({ scale: k }) }).promise;
      const t = (meta.info?.Title || '').trim(), nome = f.name.replace(/(\.fb2)?\.\w+$/i, '').replace(/_+/g, ' ');
      const d = { id: M.id(), arquivo: f.name, bytes: dados.byteLength, titulo: t.length > 3 && !/untitled|sem título|microsoft|\.\w{3,4}$/i.test(t) ? t : nome, autor: (meta.info?.Author || '').trim(), n: pdf.numPages, pasta, etiquetas: [], status: 'ler', capa: cv.toDataURL('image/jpeg', .8), criado: Date.now(), aberto: 0 }; if (conv) { d.bytesOrig = orig.byteLength; d.tipo = conv.tipo; if (conv.meta.titulo) d.titulo = conv.meta.titulo; if (conv.meta.autor) d.autor = conv.meta.autor; if (conv.meta.edicao) d.edicao = conv.meta.edicao; if (conv.tipo === 'livro') { d.livro = true; d.letra = M.pref.get('letraLivro', 'media'); await M.db.por('arquivos', { id: d.id + '-original', dados: orig }); } }
      await M.db.por('arquivos', { id: d.id, dados }); await M.db.por('docs', d); ids.push(d.id); pdf.destroy();
    } catch (e) { console.error(e); M.toast(M.livros.erro(e, f.name)); }
  }
  $('#ocupado').hidden = true; ids.forEach(M.indexar); return ids;
};
{
  const fila = []; let indo = false;
  M.indexar = async id => {
    if (M.docs.get(id)?.indexado || fila.includes(id)) return; fila.push(id); if (indo) return; indo = true;
    while (fila.length) {
      const d = M.docs.get(fila[0]); try {
        const a = d && await M.db.ler('arquivos', d.id); if (a) {
          const pdf = await M.leitor.abrirPdf(new Uint8Array(a.dados)), pags = [], tam = [];
          for (let i = 1; i <= pdf.numPages; i++) { const p = await pdf.getPage(i), v = p.getViewport({ scale: 1 }), t = await p.getTextContent(); tam.push([v.width, v.height]); pags.push(t.items.map(x => x.str + (x.hasEOL ? ' ' : '')).join('')); p.cleanup(); if (i % 5 === 0) await new Promise(r => setTimeout(r, 15)); if (!M.docs.has(d.id)) break; }
          pdf.destroy(); if (M.docs.has(d.id)) { await M.db.por('textos', { id: d.id, pags }); d.tamanhos = tam; d.indexado = true; d.semTexto = !pags.some(p => p.trim()); await M.db.por('docs', d); if (M.leitor.doc?.id === d.id) M.painel.pintar(); }
        }
      } catch (e) { console.warn('Índice de texto', e); } fila.shift();
    } indo = false;
  };
  const cache = new Map();
  M.esquecerTexto = id => cache.delete(id);
  M.buscarTexto = async (id, termo, max = 60) => {
    let c = cache.get(id); if (!c) { const t = await M.db.ler('textos', id); if (!t) return []; c = { p: t.pags, n: t.pags.map(M.norm) }; if (cache.size > 12) cache.delete(cache.keys().next().value); cache.set(id, c); }
    const q = M.norm(termo), out = []; for (let i = 0; i < c.n.length && out.length < max; i++) for (let j = c.n[i].indexOf(q); j >= 0 && out.length < max; j = c.n[i].indexOf(q, j + q.length)) out.push({ p: i + 1, a: (j > 45 ? '…' : '') + c.p[i].slice(Math.max(0, j - 45), j), m: c.p[i].slice(j, j + q.length), b: c.p[i].slice(j + q.length, j + q.length + 70) });
    return out;
  };
}
