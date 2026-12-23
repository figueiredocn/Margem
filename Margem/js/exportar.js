/* Saídas: PDF anotado, cópia de segurança e restauração. */
M.exportarPdf = async id => {
  const d = M.docs.get(id), oc = $('#ocupado'); oc.hidden = false; oc.textContent = 'Preparando o PDF…';
  try {
    const { PDFDocument, rgb, StandardFonts, BlendMode, pushGraphicsState, popGraphicsState, concatTransformationMatrix } = PDFLib; const arq = await M.db.ler('arquivos', id); let pdf; try { pdf = await PDFDocument.load(arq.dados); } catch { throw new Error('protegido'); }
    const js = await M.leitor.abrirPdf(new Uint8Array(arq.dados.slice(0))), fonte = await pdf.embedFont(StandardFonts.Helvetica), negr = await pdf.embedFont(StandardFonts.HelveticaBold), marcas = await M.db.marcasDe(id), refs = M.refsDe(id);
    const cor = h => { h = M.HEX[h] || h; return rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); }; const ok = new Set(fonte.getCharacterSet()); const lat = s => [...String(s)].map(c => c === '\n' || ok.has(c.codePointAt(0)) ? c : '?').join('');
    const quebra = (t, f, tam, larg) => lat(t).split('\n').flatMap(par => { const o = []; let l = ''; for (const w of par.split(' ')) { const n = l ? l + ' ' + w : w; if (l && f.widthOfTextAtSize(n, tam) > larg) { o.push(l); l = w; } else l = n; } o.push(l); return o; });
    const nums = new Set([...marcas.flatMap(m => m.partes ? m.partes.map(p => p.p) : [m.p]), ...refs.flatMap(r => r.partes.map(p => p.p))]);
    for (const n of nums) {
      const pg = pdf.getPage(n - 1), [a, b, c, e, f, g] = (await js.getPage(n)).getViewport({ scale: 1 }).transform, det = a * e - b * c; const I = [e / det, -b / det, -c / det, a / det, (c * g - e * f) / det, (b * f - a * g) / det];
      pg.pushOperators(pushGraphicsState(), concatTransformationMatrix(I[0], I[1], -I[2], -I[3], I[4], I[5])); const cx = (r, o) => pg.drawSvgPath(`M${r[0]} ${r[1]}h${r[2]}v${r[3]}h${-r[2]}Z`, { x: 0, y: 0, ...o });
      for (const m of marcas) {
        if (m.partes) { for (const x of m.partes) if (x.p === n) for (const r of x.rs) m.tipo === 'sub' ? cx([r[0], r[1] + r[3] - 1.2, r[2], 1.4], { color: cor(m.cor) }) : cx(r, { color: cor(m.cor), opacity: .5, blendMode: BlendMode.Multiply }); }
        else if (m.p === n && m.tipo === 'tinta') { const s = M.tinta.caminho(m.t); const op = M.tinta.opac(m.t), bl = m.t.k === 'marca' ? { blendMode: BlendMode.Multiply } : {}, h = M.tinta.cor(m.t); M.tinta.cheio(m.t) ? pg.drawSvgPath(s, { x: 0, y: 0, color: cor(h), opacity: op, ...bl }) : pg.drawSvgPath(s, { x: 0, y: 0, borderColor: cor(h), borderWidth: m.t.w, borderOpacity: op, borderLineCap: m.t.reta ? 0 : 1, ...bl }); }
        else if (m.p === n && m.tipo === 'texto') quebra(m.txt, fonte, 12, m.w - 6).forEach((l, i) => pg.drawText(l, { x: m.x + 3, y: -(m.y + 13 + i * 15.6), size: 12, font: fonte, color: cor(m.c) }));
      }
      for (const r of refs) for (const x of r.partes) if (x.p === n) for (const q of x.rs) r.img ? cx(q, { borderColor: cor(r.cor), borderWidth: 1.5 }) : cx([q[0], q[1] + q[3] - .6, q[2], 1.2], { color: cor(r.cor) }); pg.pushOperators(popGraphicsState());
    }
    if (refs.length) {
      let pg, y; const nova = t => { pg = pdf.addPage([595, 842]); y = 780; if (t) { pg.drawText(lat('Índice de referências'), { x: 56, y, size: 20, font: negr, color: rgb(.16, .23, .82) }); y -= 34; } }; const cabe = h => { if (y - h < 56) nova(); }; nova(true);
      for (const [t, rs] of M.porTema(refs)) { cabe(60); pg.drawText(quebra(t || 'Sem tema', negr, 13, 480)[0], { x: 56, y, size: 13, font: negr }); y -= 20; for (const r of rs) { cabe(36); pg.drawRectangle({ x: 56, y: y - 2, width: 7, height: 11, color: cor(r.cor) }); pg.drawText(quebra(r.titulo, negr, 10.5, 400)[0], { x: 70, y, size: 10.5, font: negr }); pg.drawText('p. ' + r.partes[0].p, { x: 505, y, size: 10.5, font: fonte }); y -= 14; for (const [s, o] of [[r.trecho, .35], [r.nota, 0]]) if (s) for (const l of quebra(s, fonte, 9.5, 420).slice(0, 12)) { cabe(14); pg.drawText(l, { x: 70, y, size: 9.5, font: fonte, color: rgb(o, o, o) }); y -= 12.5; } y -= 8; } y -= 8; }
    }
    js.destroy(); const s = await pdf.save(); oc.hidden = true; if (await M.salvarArquivo(s, d.titulo + ' (anotado).pdf', 'application/pdf') && !M.nativo) M.toast('PDF com anotações pronto.'); return s;
  } catch (e) { console.error(e); M.toast(e.message === 'protegido' ? 'Este PDF é protegido e não permite gerar uma cópia anotada.' : 'Não foi possível gerar o PDF.'); } finally { oc.hidden = true; }
};
M.copia = {
  async salvar() {
    M.notas_.guardar(); M.leitor.guardar(); const oc = $('#ocupado'); oc.hidden = false; oc.textContent = 'Preparando a cópia de segurança…'; try {
      const o = { versao: 1, em: Date.now() }; for (const l of ['docs', 'marcas', 'refs', 'notas', 'pastas', 'versoes', 'termos']) o[l] = await M.db.todos(l); const z = { 'dados.json': fflate.strToU8(JSON.stringify(o)) }; for (const d of o.docs) { const a = await M.db.ler('arquivos', d.id); if (a) z[`pdfs/${d.id}.pdf`] = [new Uint8Array(a.dados), { level: 0 }];  const g = d.livro && await M.db.ler('arquivos', d.id + '-original'); if (g) z[`pdfs/${d.id}-original.pdf`] = [new Uint8Array(g.dados), { level: 0 }]; } for (const n of o.notas) for (const x of n.audios || []) { const a = await M.db.ler('audios', x.id); if (a) z[`audios/${x.id}`] = [new Uint8Array(a.dados), { level: 0 }]; }
      const s = fflate.zipSync(z); M.salvarArquivo(s, `Margem ${new Date().toLocaleDateString('sv')}.margem`, 'application/zip').then(ok => ok && !M.nativo && M.toast('Cópia de segurança salva nos downloads.')); oc.hidden = true; return s;
    } catch (e) { console.error(e); M.toast('Não foi possível gerar a cópia de segurança.'); } finally { oc.hidden = true; }
  },
  async restaurar(f) {
    const oc = $('#ocupado'); oc.hidden = false; oc.textContent = 'Restaurando…'; try {
      const z = fflate.unzipSync(new Uint8Array(await f.arrayBuffer())), o = JSON.parse(fflate.strFromU8(z['dados.json'])); if (o.versao !== 1) throw 0; const idok = /^[\w-]+$/;
      const nomes = { pdf: 'pdfs/', audio: 'audios/' }; await M.sinc.juntar({ ...o, mortos: [] }, async (t, id) => z[`${nomes[t]}${id}${t === 'pdf' ? '.pdf' : ''}`]?.slice().buffer, true); for (const v of o.versoes || []) if (idok.test(v.id)) await M.db.por('versoes', v); M.toast('Cópia restaurada. O que estava mais novo aqui foi mantido.'); await M.leitor.fechar(); M.notas_.nota = null; M.notas_.fechar(); M.app.ver('biblioteca'); for (const d of M.docs.values()) M.indexar(d.id);
    } catch (e) { console.error(e); M.toast('Este arquivo não é uma cópia de segurança da Margem.'); } finally { oc.hidden = true; }
  }
};
