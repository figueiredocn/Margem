/* Utilidades, ícones, diálogos. */
const M = {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
M.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
M.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* normaliza mantendo o comprimento, para que índices valham no texto original */
M.norm = s => Array.from({ length: s.length }, (_, i) => (s[i].normalize('NFD')[0] || ' ').toLowerCase()[0] || ' ').join('');
M.debounce = (f, ms) => { let t; const g = (...a) => { clearTimeout(t); t = setTimeout(() => { t = 0; f(...a); }, ms); }; g.agora = (...a) => { if (t) { clearTimeout(t); t = 0; f(...a); } }; return g; };
M.CORES = ['amarelo', 'rosa', 'verde', 'ceu', 'laranja'];
M.HEX = { amarelo: '#ffd12e', rosa: '#ff6f9c', verde: '#45c486', ceu: '#4fb4f0', laranja: '#ff9440' };
M.NOMES = { amarelo: 'Amarelo', rosa: 'Rosa', verde: 'Verde', ceu: 'Azul-claro', laranja: 'Laranja' };
M.quando = t => { if (!t) return ''; const d = (Date.now() - t) / 864e5; const h = new Date(t); if (h.toDateString() === new Date().toDateString()) return 'hoje, ' + h.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); if (d < 2) return 'ontem'; if (d < 7) return 'há ' + Math.floor(d) + ' dias'; return h.toLocaleDateString('pt-BR'); };
M.pref = { get(k, d) { try { const v = localStorage.getItem('margem.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('margem.' + k, JSON.stringify(v)); } catch { } } };

const P = {
  biblioteca: '<path d="M4 5v14M8.5 5v14M13 5.4l4.6 13.4"/><path d="M3 19.5h18"/>',
  indice: '<path d="M4 4h11a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 15 20H4z"/><path d="M16.5 7H21v3.5h-4.500M16.500 13H20v3.500h-3.500"/><path d="M7.500 8.500h5M7.500 12h5"/>',
  buscar: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>',
  nota: '<path d="M5 3.500h9.500L19 8v12.500H5z"/><path d="M8.500 3.500v17"/><path d="M11.500 11h4.500M11.500 14.500h4.500"/>',
  pdf: '<path d="M5 3.500h9.500L19 8v12.500H5z"/><path d="M14 3.500V8.500h5"/>',
  lixo: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500l1 13.500h10l1-13.500M10 10.500v6M14 10.500v6"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  estrela: '<path d="m12 4 2.400 5.200 5.600.700-4.100 3.900 1 5.700L12 16.700l-4.900 2.800 1-5.700L4 9.900l5.600-.700z"/>',
  pontos: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
  cursor: '<path d="m6 4 12 8.500-5.300 1L10 19z"/>',
  marca: '<path d="m9 14-3.500 3.500L4.500 20h5l1.500-2M9 14l7.500-9.500 4 3.500-9.500 10z"/>',
  caneta: '<path d="M4 20l1.200-4.700L16.500 4l3.500 3.500L8.700 18.800z"/><path d="m14 6.500 3.500 3.500"/>',
  borracha: '<path d="m4 14.500 9-9.500 6.500 6-8 8.500H8z"/><path d="m8.800 9.500 6.500 6M8 19.500h12"/>',
  texto: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  recorte: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8.500 12h7"/>',
  desfazer: '<path d="M8.500 5 4 9.500 8.500 14"/><path d="M4.500 9.500H14a5 5 0 0 1 0 10h-3"/>',
  refazer: '<path d="m15.500 5 4.500 4.500-4.500 4.500"/><path d="M19.500 9.500H10a5 5 0 0 0 0 10h3"/>',
  citar: '<path d="M4 5h9v14H4z"/><path d="M10 12h10M16.500 8.500 20 12l-3.500 3.500"/>',
  aba: '<path d="M4 4h10v16H4z"/><path d="M14 8h6.500v5H14z" fill="currentColor"/>',
  copiar: '<path d="M8 8h12v12H8z"/><path d="M16 8V4H4v12h4"/>',
  sublinhar: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
  sumario: '<path d="M4 6h16M8 12h12M8 18h12"/>',
  fechar: '<path d="m6 6 12 12M18 6 6 18"/>',
  voltar: '<path d="M11 5 4 12l7 7M4 12h16"/>',
  baixar: '<path d="M12 4v11M7 10.500l5 5 5-5M4 20h16"/>',
  subir: '<path d="M12 16V5M7 9.500l5-5 5 5M4 20h16"/>',
  lua: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',
  pasta: '<path d="M3 6h6l2 2.500h10V19H3z"/>',
  so_pdf: '<path d="M3.500 5h17v14h-17z"/><path d="M7 9h10M7 12h10M7 15h6"/>',
  dupla: '<path d="M3.500 5h17v14h-17zM12 5v14"/>',
  largura: '<path d="M4 5v14M20 5v14M7.500 12h9M10 9l-3 3 3 3M14 9l3 3-3 3"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r=".8"/><circle cx="4.500" cy="12" r=".8"/><circle cx="4.500" cy="18" r=".8"/>',
  tarefa: '<path d="M4 5h6v6H4z"/><path d="m5.500 16 2 2 3.500-4M14 8h6M14 16.500h6"/>',
  folha: '<path d="M5 3.500h14v17H5z"/><path d="M5 8h14M5 12h14M5 16h14"/>',
  imprimir: '<path d="M7 9V4h10v5M7 16H4V9h16v7h-3"/><path d="M7 13.500h10V20H7z"/>',
  painel: '<path d="M3.500 5h17v14h-17zM9 5v14"/>',
  laco: '<path d="M12 4.500c4.700 0 8.500 2.200 8.500 5s-3.800 5-8.500 5c-1.500 0-3-.2-4.200-.6M5.500 13C4.200 12 3.500 10.800 3.500 9.500c0-2.800 3.800-5 8.500-5" stroke-dasharray="3 2"/><circle cx="6.500" cy="14.500" r="1.700"/><path d="M6.500 16.200c0 2 1.500 3 3 4"/>',
  som: '<path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mic: '<path d="M9 5.500a3 3 0 0 1 6 0V11a3 3 0 0 1-6 0z"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M9 21h6"/>',
  tocar: '<path d="M7 5l12 7-12 7z"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
  parar: '<path d="M6 6h12v12H6z"/>',
  marcador: '<path d="M6.500 4h11v16.500L12 16l-5.500 4.500z"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  cadeado: '<path d="M5.500 11h13v9.500h-13zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  livro: '<path d="M12 6.500C10 5 7 4.500 3.500 4.500v14c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500zM12 6.500v14"/>',
  nuvem: '<path d="M7 18.500a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.700-1A4.500 4.500 0 0 1 17 18.500M12 21v-8M9 15.500l3-3 3 3"/>',
  carta: '<path d="M4 7h12v13H4z"/><path d="M8 7V4h12v13h-4"/>',
  tabela: '<path d="M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14"/>',
  imagem: '<path d="M4 5h16v14H4z"/><circle cx="9" cy="10" r="1.500"/><path d="m5 18 5-5 3 3 2.500-2.500L20 18"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  esquerda: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  centro: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  direita: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  justo: '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  numeros: '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.500-1v4M4 11h2.500L4 14.500h2.500M4 16.500h2.500v3.500H4"/>',
  recuomais: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9l3 3-3 3"/>',
  recuomenos: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7 9l-3 3 3 3"/>',
  entrelinha: '<path d="M11 6h9M11 12h9M11 18h9M5.500 5v14M3 7.500 5.500 5 8 7.500M3 16.500 5.500 19 8 16.500"/>',
  pincel: '<path d="M5 4h13v5H5zM18 6.500h2V12h-8v3"/><path d="M10.500 15h3v5.500h-3z"/>',
  limpar: '<path d="M6 5h12M12 5l-2 9M4 19h7M14 14l5 5M19 14l-5 5"/>',
  quebra: '<path d="M5 9V4h14v5M5 15v5h14v-5M3 12h3M10.500 12h3M18 12h3"/>',
  mapa: '<path d="M9 9.500h6v5H9zM3 4h4v3H3zM3 17h4v3H3zM17 4h4v3h-4zM17 17h4v3h-4z"/><path d="M7 5.500c2 0 1 4 3 4M7 18.500c2 0 1-4 3-4M17 5.500c-2 0-1 4-3 4M17 18.500c-2 0-1-4-3-4"/>',
  diagrama: '<path d="M8 3.500h8v5H8zM12 14l4.500 3.500L12 21l-4.500-3.500zM12 8.500V14"/><path d="M16.500 17.500H20V6h-4"/>',
  comentario: '<path d="M4 5h16v11h-9l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  historico: '<path d="M4.500 12a7.500 7.500 0 1 0 2.500-5.500L4.500 9"/><path d="M4.500 4.500V9H9M12 8v4.500l3 2"/>',
  foco: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.500"/>',
  rodape: '<path d="M4 5h16M4 9h12M4 15h6M4 19h14"/><path d="m18.500 8 1.500-1v5"/>',
  sobrescrito: '<path d="m4 8 8 10M12 8 4 18M16 9V8c0-2 4-2 4 0 0 1.500-4 2-4 4h4"/>',
  subscrito: '<path d="m4 5 8 10M12 5 4 15M16 16v-1c0-2 4-2 4 0 0 1.500-4 2-4 4h4"/>',
  riscado: '<path d="M4 12h16M16.500 7.500C15 4.500 8 4.500 8 8.500c0 1.500 1 2.500 3 3.500M7.500 16.500c1.500 3 9 3 9-1 0-1.200-.5-2.200-1.500-3"/>',
  pagina: '<path d="M6 3.500h12v17H6z"/><path d="M8.500 6.500h7v11h-7z" stroke-dasharray="1.500 2"/>',
  destaque: '<path d="M4 5h16v14H4zM8 5v14M11 10h6M11 14h4"/>',
  omega: '<path d="M4.500 19.500h5v-2.300C7 15.800 5.500 13.400 5.500 10.700a6.500 6.500 0 0 1 13 0c0 2.700-1.500 5.100-4 6.500v2.300h5"/>',
  simbolo: '<path d="M15 6.500C13.500 4 9 4.500 9 7.500c0 3.500 6.500 3.500 6.500 7 0 1.500-1 2.300-2 2.700M9 17.500c1.500 2.500 6 2 6-1C15 13 8.500 13 8.500 9.500c0-1.500 1-2.300 2-2.700"/>',
  organizar: '<path d="M9 4h6v4H9zM4 16h6v4H4zM14 16h6v4h-6zM12 8v4M7 16v-4h10v4"/>',
  filho: '<path d="M3 9h7v6H3zM15 12h6M18 9v6M10 12h3"/>',
  irmao: '<path d="M5 4h14v5H5zM12 14v6M9 17h6"/>',
  duplicar: '<path d="M8 8h12v12H8z"/><path d="M16 8V4H4v12h4M14 11v6M11 14h6"/>',
  seta: '<path d="M4 18 19 6M12 6h7v7"/>',
  alinhar: '<path d="M4 4v16M8 6h11v4H8zM8 14h7v4H8z"/>',
  certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>'
};
M.ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
M.ICONES = P;
M.simbolo = (tam = 32, fundo = true) => `<svg width="${tam}" height="${tam}" viewBox="0 0 64 64" aria-hidden="true">${fundo ? '<rect width="64" height="64" rx="14" fill="#2a3ad0"/>' : ''}<path d="M42 17h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H42z" fill="#ffd12e"/><path d="M42 30h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-8z" fill="#ff6f9c"/><rect x="12" y="10" width="32" height="44" rx="3" fill="#fff"/><path d="M21 10v44" stroke="#2a3ad0" stroke-width="3"/></svg>`;

M.toast = (msg, acao, fn) => {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (acao) { const b = document.createElement('button'); b.textContent = acao; b.onclick = () => { t.remove(); fn(); }; t.append(b); }
  let c = $('#toasts'); c.append(t); setTimeout(() => t.remove(), acao ? 7000 : 3500);
};
/* pergunta({titulo, texto, campos:[{n,r,v,tipo,ops}], ok, perigo}) → objeto com valores, ou null */
M.pergunta = o => new Promise(res => {
  const d = document.createElement('dialog'); d.className = 'dlg';
  d.innerHTML = `<form method="dialog"><h2>${M.esc(o.titulo)}</h2>${o.texto ? `<p>${M.esc(o.texto)}</p>` : ''}
  ${(o.campos || []).map(c => `<label>${M.esc(c.r)}${c.tipo === 'area' ? `<textarea name="${c.n}" rows="4">${M.esc(c.v || '')}</textarea>` : c.tipo === 'select' ? `<select name="${c.n}">${c.ops.map(x => `<option value="${M.esc(x[0])}" ${x[0] === c.v ? 'selected' : ''}>${M.esc(x[1])}</option>`).join('')}</select>` : c.tipo === 'cor' ? `<span class="cores">${M.CORES.map(x => `<input type="radio" name="${c.n}" value="${x}" aria-label="${M.NOMES[x]}" style="--c:var(--${x})" ${x === c.v ? 'checked' : ''}>`).join('')}</span>` : `<input name="${c.n}" type="${c.tipo || 'text'}" value="${M.esc(c.v || '')}" placeholder="${M.esc(c.dica || '')}" autocomplete="off">`}</label>`).join('')}
  <div class="acoes"><button value="" type="button" class="b" data-x>Cancelar</button><button value="ok" class="b ${o.perigo ? 'perigo' : 'forte'}">${M.esc(o.ok || 'Salvar')}</button></div></form>`;
  document.body.append(d); d.showModal();
  $('[data-x]', d).onclick = () => d.close('');
  d.onclose = () => { const f = Object.fromEntries(new FormData($('form', d))); const ok = d.returnValue === 'ok'; d.remove(); res(ok ? f : null); };
  const i = $('input:not([type=radio]),textarea', d); if (i) { i.focus(); i.select(); }
});
/* menu suspenso: itens [{t, ic, f, perigo}] ou '-' */
M.menu = (alvo, itens) => {
  $('.menu')?.remove();
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  for (const i of itens.filter(Boolean)) {
    if (i === '-') { m.append(document.createElement('hr')); continue; }
    const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); if (i.perigo) b.className = 'perigo';
    b.innerHTML = (i.cor ? `<i class="ponto" style="--c:var(--${i.cor})"></i>` : i.ic ? M.ic(i.ic) : '') + `<span>${M.esc(i.t)}</span>` + (i.on ? M.ic('certo') : '');
    b.onclick = () => { m.remove(); i.f(); }; m.append(b);
  }
  document.body.append(m); M.posicionar(m, alvo.getBoundingClientRect ? alvo.getBoundingClientRect() : alvo);
  $('button', m)?.focus({ preventScroll: true });
};
M.posicionar = (el, r, acima) => {
  const w = el.offsetWidth, h = el.offsetHeight, vw = innerWidth, vh = innerHeight;
  let x = acima ? (r.left + r.right) / 2 - w / 2 : r.left, y = acima ? r.top - h - 10 : r.bottom + 6;
  if (acima && y < 60) y = r.bottom + 10;
  if (!acima && y + h > vh - 8) y = Math.max(8, r.top - h - 6);
  el.style.left = Math.max(8, Math.min(x, vw - w - 8)) + 'px'; el.style.top = Math.max(8, Math.min(y, vh - h - 8)) + 'px';
};
addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) $('.menu')?.remove(); }, true);
/* devolve true quando o arquivo foi salvo (no programa instalado, abre a janela Salvar como) */
M.salvarArquivo = async (dados, nome, tipo) => { nome = nome.replace(/[\\/:*?"<>|]+/g, ' ').trim(); if (M.nativo) { try { const c = await M.nativo.bytes('salvar_como', await new Blob([dados]).arrayBuffer(), { nome }); if (c) M.toast('Salvo em ' + c.split(/[\\/]/).slice(-2).join(' › '), 'Mostrar', () => M.nativo.chama('mostrar_arquivo', { caminho: c })); return !!c; } catch (e) { M.toast('Não foi possível salvar o arquivo. ' + e); return false; } } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dados], { type: tipo })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true; };
/* limpa HTML de notas (vindo de backup) mantendo só o que o editor produz */
M.limpar = html => {
  const d = new DOMParser().parseFromString(html || '', 'text/html');
  const ok = new Set('P DIV BR B STRONG I EM U S H1 H2 H3 H4 UL OL LI BLOCKQUOTE FIGURE FIGCAPTION A IMG SPAN HR MARK SUB SUP TABLE TBODY THEAD TR TD TH CODE PRE'.split(' '));
  const at = /^(class|contenteditable|draggable|data-(ref|doc|page|cor|feito|nota|type|checked|estilo)|colspan|rowspan)$/;
  for (const e of [...d.body.querySelectorAll('*')]) {
    if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META|SVG|MATH|TEMPLATE)$/i.test(e.tagName)) { e.remove(); continue; }
    if (!ok.has(e.tagName)) { e.replaceWith(...e.childNodes); continue; }
    for (const a of [...e.attributes]) if (!(at.test(a.name) || (e.tagName === 'IMG' && (a.name === 'alt' || (a.name === 'src' && /^data:image\/(png|jpeg|webp|gif);/.test(a.value)))))) e.removeAttribute(a.name);
  }
  return d.body.innerHTML;
};
