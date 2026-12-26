// Значки спичек и теней: плоские вырезанные фигуры с бумажной каймой. Поле рисунка 100×100, спичка стоит, головка в (50, 27).
import { canvas, hex, circ, ell, rect, poly, seg, arc, smooth, star, lobes, spiral, merge, TAU } from './art-kit.js';
import { drawFoe, SPAN } from './art-foes.js';

const INK = '#1a110d', PAPER = '#f6e8c8', WOOD = '#e0b67e', BARK = '#b17f48', RED = '#d9412a', STEEL = '#c9ccd6', DARK = '#3a2a24';
const C = Math.cos, S = Math.sin, mix = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round((v + (q[i] - v) * k) * 255))})`; };
const tint = c => ({ main: c, deep: mix(c, '#5a1408', 0.42), lite: mix(c, '#fff8e2', 0.62) });

// Копит части, потом печатает: общая кайма, общая чернота, краски, блики.
class Cut {
  constructor(c) { this.parts = []; this.marks = []; this.k = tint(c); }
  add(path, fill = this.k.main, o = {}) { this.parts.push({ path, fill, ...o }); return this; }        // shade: тень справа; w: это линия толщиной w
  mark(path, w = 1.6, color = INK, clip) { this.marks.push({ path, w, color, clip }); return this; }     // w = 0: заливка
  stick(top = 38, w = 9, end = 98) { return this.add(rect(50 - w / 2, top, w, end - top, 1), WOOD, { shade: BARK, sx: 50 + w * 0.08 }).mark(seg(50 - w * 0.2, top + 22, 50 - w * 0.16, end - 14), 0.9, '#b17f48aa').mark(seg(50 + w * 0.02, top + 34, 50, end - 5), 0.8, '#b17f48aa'); }
  draw(g) {
    g.lineCap = g.lineJoin = 'round';
    const edge = (w, c) => { g.strokeStyle = c; for (const p of this.parts) { g.lineWidth = (p.w || 0) + w; g.stroke(p.path); } };
    edge(8.4, INK); edge(6.4, PAPER); edge(3.4, INK);
    for (const p of this.parts) {
      if (p.line) { g.strokeStyle = INK; g.lineWidth = (p.w || 0) + 2.6; g.stroke(p.path); }
      if (p.w) { g.strokeStyle = p.fill; g.lineWidth = p.w; g.stroke(p.path); continue; }
      g.fillStyle = p.fill; g.fill(p.path);
      if (p.shade) { g.save(); g.clip(p.path); g.fillStyle = p.shade; if (p.sp) g.fill(p.sp); else g.fillRect(p.sx ?? 54, 0, 60, 100); g.restore(); }
    }
    for (const m of this.marks) { if (m.clip) { g.save(); g.clip(m.clip); } if (m.w) { g.strokeStyle = m.color; g.lineWidth = m.w; g.stroke(m.path); } else { g.fillStyle = m.color; g.fill(m.path); } if (m.clip) g.restore(); }
  }
}
const gloss = (P, x, y, a = 2.4, b = 5, r = 0.5) => P.mark(ell(x, y, a, b, r), 0, P.k.lite);
const dome = (x, y, a, b) => smooth([[x, y - b * 1.12], [x + a * 0.9, y - b * 0.62], [x + a, y + b * 0.35], [x + a * 0.45, y + b], [x - a * 0.45, y + b], [x - a, y + b * 0.35], [x - a * 0.9, y - b * 0.62]]);
const crescent = (x, y, r, d) => { const p = new Path2D(); p.arc(x, y, r, 0.9, TAU - 0.9); p.arc(x + d, y, r * 0.80, TAU - 1.13, 1.13, true); p.closePath(); return p; };

const DRAW = {
  plain(P) { P.stick(36); const h = dome(50, 27, 12, 17); P.add(h, P.k.main, { shade: P.k.deep, sp: smooth([[54, 8], [70, 14], [66, 48], [46, 46], [56, 34]]) }); gloss(P, 45, 21); },
  long(P) { P.stick(16, 6.4); const h = dome(50, 13, 8, 10.5); P.add(h, P.k.main, { shade: P.k.deep, sx: 53 }); gloss(P, 47, 10, 1.6, 3.4); for (const y of [40, 54, 68]) P.mark(seg(46.8, y, 50, y), 1.6); P.add(rect(45.4, 80, 9.2, 11, 1), P.k.main, { shade: P.k.deep, sx: 51 }); P.mark(seg(45.4, 85.5, 54.6, 85.5), 1.4, PAPER); },
  fat(P) { P.stick(44, 21); const h = dome(50, 29, 24, 21); P.add(h, P.k.main, { shade: P.k.deep, sp: smooth([[60, 4], [86, 10], [84, 60], [40, 58], [64, 44], [68, 26]]) }); gloss(P, 38, 21, 4, 8); gloss(P, 34, 34, 2, 3); },
  spark(P) {
    P.add(rect(48, 40, 4, 58, 1), STEEL, { shade: '#7d808c', sx: 50.6 }); const r = smooth([[45, 8], [55, 8], [56, 30], [54, 52], [46, 52], [44, 30]]); P.add(r, '#6d6672', { shade: '#494450', sx: 51 });
    for (const [x, y] of [[47, 16], [52, 22], [47, 30], [52, 36], [48, 43], [51, 48]]) P.mark(circ(x, y, 1.2), 0, '#a7a0ad'); const s = star(50, 19, 8, 18, 7); P.add(s, P.k.main); P.mark(star(50, 19, 8, 10.5, 4.4), 0, '#ffffff');
    for (const [x, y, q] of [[24, 34, 6], [77, 38, 7], [30, 54, 4], [73, 58, 4.4]]) P.add(star(x, y, 4, q, q * 0.32), P.k.main);
  },
  storm(P) {
    P.stick(60); const h = smooth([[50, 6], [60, 14], [62, 34], [60, 62], [50, 70], [40, 62], [38, 34], [40, 14]]); P.add(h, P.k.main, { shade: P.k.deep, sx: 54 }); for (let i = 0; i < 4; i++) P.mark(seg(30, 34 + i * 13, 70, 22 + i * 13), 4.2, INK, h).mark(seg(30, 34 + i * 13, 70, 22 + i * 13), 2, PAPER, h); gloss(P, 45, 17, 2, 4.4);
    for (const s of [-1, 1]) P.add(smooth([[50 + s * 16, 50], [50 + s * 34, 46], [50 + s * 42, 34], [50 + s * 32, 26], [50 + s * 26, 34], [50 + s * 32, 38]], false), P.k.lite, { w: 3 });
  },
  banger(P) {
    P.stick(62, 7); const b = rect(37, 24, 26, 46, 3); P.add(smooth([[50, 24], [50, 14], [58, 8], [66, 13]], false), '#cbb48c', { w: 3 }); P.add(b, P.k.main, { shade: P.k.deep, sx: 54 }); P.mark(rect(37, 30, 26, 6), 0, PAPER, b).mark(rect(37, 58, 26, 6), 0, PAPER, b).mark(seg(37, 30, 63, 30), 1.2).mark(seg(37, 36, 63, 36), 1.2).mark(seg(37, 58, 63, 58), 1.2).mark(seg(37, 64, 63, 64), 1.2).mark(star(50, 47, 5, 8, 3.4), 0, PAPER);
    P.add(star(70, 14, 7, 12, 5), '#ffd23f'); P.mark(star(70, 14, 7, 6, 2.6), 0, '#ffffff');
  },
  lasso(P) {
    P.stick(52, 8); const o = ell(50, 27, 25, 18); P.add(o, P.k.main, { w: 6.4, line: 1 }); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = 50 + C(a) * 25, y = 27 + S(a) * 18; P.mark(seg(x - C(a + 0.7) * 3, y - S(a + 0.7) * 3, x + C(a + 0.7) * 3, y + S(a + 0.7) * 3), 1.3, P.k.deep); }
    P.add(smooth([[50, 45], [56, 52], [46, 58], [55, 64], [48, 72]], false), P.k.main, { w: 5, line: 1 }); P.add(ell(50, 46, 7, 5), P.k.deep); P.mark(seg(45, 45, 55, 47), 1.4, P.k.lite);
  },
  mirror(P) { P.stick(54, 8); P.add(rect(45, 50, 10, 10, 2), '#e9b43c'); const o = ell(50, 28, 23, 24); P.add(o, '#e9b43c', { shade: '#a9741d', sp: smooth([[60, 4], [80, 10], [78, 58], [40, 56], [66, 46]]) }); const m = ell(50, 28, 16.5, 17.5); P.add(m, P.k.main, { line: 1, shade: mix(P.k.main, '#2a5a8a', 0.35), sp: smooth([[60, 12], [70, 30], [58, 50], [36, 46], [54, 40]]) }); P.mark(seg(41, 32, 53, 17), 4.4, '#ffffff', m).mark(seg(47, 37, 59, 22), 1.8, '#ffffff', m); for (let i = 0; i < 12; i++) P.mark(circ(50 + C(i * TAU / 12) * 20, 28 + S(i * TAU / 12) * 21, 1.3), 0, INK); },
  lantern(P) {
    P.stick(56, 8); P.add(arc(50, 11, 7, Math.PI, TAU), DARK, { w: 3 }); P.add(poly([32, 21, 40, 11, 60, 11, 68, 21]), RED, { shade: '#8f2413', sx: 54 }); const b = poly([34, 22, 66, 22, 62, 52, 38, 52]); P.add(b, P.k.main, { shade: mix(P.k.main, '#e07a12', 0.5), sp: poly([54, 22, 66, 22, 62, 52, 52, 52]) }); P.mark(smooth([[50, 27], [56, 38], [54, 47], [46, 47], [44, 38]]), 0, '#ffffff').mark(smooth([[50, 33], [53, 41], [50, 47], [47, 41]]), 0, '#ff8a2a');
    for (const x of [42, 58]) P.mark(seg(x, 22, 50 + (x - 50) * 0.8, 52), 2.2); P.mark(seg(34, 36, 65, 36), 1.8); P.add(rect(34, 51, 32, 7, 2), RED, { shade: '#8f2413', sx: 54 });
  },
  sulfur(P) { P.stick(46); for (const [q, s] of [[[34, 50, 24, 34, 30, 18, 42, 22, 46, 50], [35, 50, 33, 30, 30, 18, 42, 22, 46, 50]], [[54, 50, 58, 20, 70, 16, 77, 32, 66, 50], [66, 50, 66, 28, 70, 16, 77, 32, 66, 50]], [[38, 52, 38, 18, 50, 3, 62, 18, 62, 52], [51, 52, 51, 20, 50, 3, 62, 18, 62, 52]]]) { P.add(poly(q), P.k.main, { line: 1, shade: P.k.deep, sp: poly(s) }); P.mark(poly(q), 1.2, INK); } P.mark(poly([42, 22, 48, 13, 47, 40, 42, 44]), 0, P.k.lite); for (const [x, y, r] of [[28, 60, 3.4], [72, 58, 2.6], [36, 66, 2]]) P.add(circ(x, y, r), P.k.main); },
  bolt(P) { P.stick(56); const b = poly([56, 2, 30, 34, 46, 34, 34, 62, 72, 24, 54, 24, 66, 2]); P.add(b, P.k.main, { shade: P.k.deep, sp: poly([66, 2, 54, 24, 72, 24, 34, 62, 52, 32, 47, 28]) }); P.mark(seg(56, 7, 40, 28), 2.4, '#ffffff'); for (const [x, y, x2, y2] of [[22, 18, 14, 14], [22, 30, 12, 32], [78, 40, 88, 44], [74, 52, 82, 60]]) P.add(seg(x, y, x2, y2), P.k.lite, { w: 2.6 }); },
  cold(P) { P.stick(46); for (const [x, l] of [[31, 18], [40, 26], [60, 28], [69, 16]]) P.add(poly([x - 5.4, 34, x + 5.4, 34, x, 38 + l]), mix(P.k.main, '#ffffff', 0.35), { shade: mix(P.k.main, '#2a66a8', 0.4), sx: x + 0.6 }); const h = smooth([[50, 6], [66, 12], [75, 28], [68, 40], [50, 43], [32, 40], [25, 28], [34, 12]]); P.add(h, P.k.main, { shade: mix(P.k.main, '#2a66a8', 0.4), sp: smooth([[60, 6], [84, 14], [80, 48], [40, 48], [66, 36], [70, 22]]) }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.52, x = 50 + C(a) * 13, y = 25 + S(a) * 13; P.mark(seg(50, 25, x, y), 2.4, '#ffffff'); for (const s of [-0.6, 0.6]) P.mark(seg(50 + C(a) * 8, 25 + S(a) * 8, 50 + C(a) * 8 + C(a + s) * 5, 25 + S(a) * 8 + S(a + s) * 5), 1.8, '#ffffff'); } },
  magnet(P) { P.stick(44); const m = new Path2D('M26 8V26A24 24 0 0 0 74 26V8H60V26A10 10 0 0 1 40 26V8Z'); P.add(m, P.k.main, { shade: P.k.deep, sp: poly([50, 60, 50, 0, 90, 0, 90, 60]) }); for (const x of [26, 60]) { P.mark(rect(x, 6, 14, 10), 0, PAPER, m); P.mark(seg(x, 16, x + 14, 16), 1.8); } P.mark(seg(31, 22, 32, 30), 2.4, P.k.lite); for (const [x, s] of [[18, -1], [82, 1]]) for (let i = 0; i < 2; i++) P.add(arc(x + s * -8, 14, 9 + i * 7, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6), P.k.lite, { w: 2.2 }); },
  comet(P) { P.stick(54); for (const [q, c] of [[[[52, 30], [28, 44], [12, 68], [32, 56], [58, 38]], P.k.deep], [[[54, 34], [40, 54], [30, 80], [50, 58], [62, 38]], P.k.main], [[[48, 26], [26, 32], [8, 48], [30, 42], [54, 34]], P.k.lite]]) P.add(smooth(q), c, { line: 1 }); const s = star(60, 22, 5, 21, 9.4, -Math.PI / 2 + 0.3); P.add(s, P.k.main, { line: 1, shade: P.k.deep, sp: poly([60, 22, 78, 0, 96, 40, 60, 50]) }); P.mark(star(58, 20, 5, 9, 4, -Math.PI / 2 + 0.3), 0, '#ffffff'); },
  gold(P) { P.stick(46); const h = dome(50, 38, 14, 13); P.add(h, P.k.main, { shade: '#b36a08', sx: 53 }); const c = poly([28, 32, 22, 8, 36, 19, 50, 2, 64, 19, 78, 8, 72, 32]); P.add(c, P.k.main, { line: 1, shade: '#c98208', sp: poly([50, 2, 64, 19, 78, 8, 72, 34, 50, 34]) }); P.mark(seg(29, 27, 71, 27), 1.6).mark(seg(33, 23, 28, 14), 2, P.k.lite); for (const [x, y, q] of [[22, 7, RED], [50, 2.5, RED], [78, 7, RED]]) P.add(circ(x, y, 3.6), q, { line: 1 }); for (const x of [38, 50, 62]) P.mark(circ(x, 27, 0.1), 5.2).mark(circ(x, 27, 0.1), 3, x === 50 ? RED : PAPER); P.add(star(84, 34, 4, 8, 2.4), P.k.lite); },
  twin(P) { const f = new Path2D('M45.500 98V66L26 38L33 33L50 57L67 33L74 38L54.500 66V98Z'); P.add(f, WOOD, { shade: BARK, sp: poly([51, 98, 51, 64, 70, 34, 80, 40, 60, 98]) }); for (const s of [-1, 1]) { const x = 50 + s * 23; P.add(dome(x, 24, 11, 15), P.k.main, { shade: P.k.deep, sx: x + 3 }); P.mark(ell(x - 4, 18, 2.2, 4.6, 0.5), 0, P.k.lite); } P.add(star(50, 22, 4, 9, 2.8), PAPER); },
  stub(P) { P.add(poly([41, 44, 59, 44, 59, 74, 55, 80, 52, 74, 48, 83, 45, 76, 41, 79]), WOOD, { shade: BARK, sx: 51 }); P.mark(poly([41, 66, 46, 62, 50, 67, 55, 61, 59, 65, 59, 90, 41, 90]), 0, '#2a1a14', poly([41, 44, 59, 44, 59, 74, 55, 80, 52, 74, 48, 83, 45, 76, 41, 79])); for (const [x, y] of [[45, 72], [54, 71], [49, 77]]) P.mark(circ(x, y, 1.4), 0, '#ff7a2a'); const h = dome(50, 30, 20, 20); P.add(h, P.k.main, { shade: P.k.deep, sp: smooth([[58, 6], [80, 14], [76, 58], [40, 56], [62, 42]]) }); gloss(P, 41, 22, 3.4, 7); P.add(smooth([[36, 92], [44, 88], [56, 90], [66, 92], [52, 96]]), '#6f625c'); },
  phoenix(P) { P.stick(56); for (const s of [-1, 1]) { const w = smooth([[50 + s * 6, 38], [50 + s * 20, 20], [50 + s * 42, 6], [50 + s * 40, 20], [50 + s * 46, 24], [50 + s * 36, 32], [50 + s * 40, 38], [50 + s * 28, 42], [50 + s * 28, 48], [50 + s * 8, 50]]); P.add(w, s > 0 ? P.k.deep : P.k.main, { line: 1 }); for (const [a, b] of [[34, 14], [36, 25], [30, 36]]) P.mark(seg(50 + s * 10, 42, 50 + s * a, b + 1), 1.8, '#ffb02e'); } const b = smooth([[50, 4], [58, 14], [58, 28], [62, 42], [50, 60], [38, 42], [42, 28], [42, 14]]); P.add(b, '#ffb02e', { line: 1, shade: P.k.main, sx: 51 }); P.mark(circ(50, 18, 2.2), 0, INK).mark(poly([50, 20, 57, 23, 50, 26]), 0, INK); P.add(smooth([[48, 9], [44, 2], [50, 4], [54, -1], [54, 9]]), P.k.main); },
  ember(P) { P.stick(46); const h = poly([30, 38, 25, 24, 34, 10, 50, 5, 67, 10, 76, 24, 70, 40, 54, 50, 40, 48]); P.add(h, '#4a322b', { shade: '#2c1c18', sp: poly([56, 0, 90, 0, 90, 60, 44, 60, 62, 34]) }); const cr = [seg(34, 10, 42, 22, 36, 32, 44, 48), seg(42, 22, 56, 20, 67, 10), seg(56, 20, 60, 32, 54, 50), seg(60, 32, 76, 26)]; for (const c of cr) P.mark(c, 5, P.k.deep, h); for (const c of cr) P.mark(c, 2.6, '#ffc04a', h); for (const [x, y, r] of [[24, 6, 2.4], [80, 10, 3], [84, 44, 2], [18, 42, 2.6]]) P.add(circ(x, y, r), P.k.main); },
  beacon(P) { for (const s of [-1, 1]) P.add(poly([50 + s * 12, 15, 50 + s * 46, 4, 50 + s * 46, 30, 50 + s * 12, 21]), P.k.lite); P.stick(62); const t = poly([41, 26, 59, 26, 64, 68, 36, 68]); P.add(t, PAPER, { shade: '#cfc0a0', sx: 53 }); for (const y of [33, 51]) P.mark(rect(30, y, 40, 9), 0, RED, t); P.mark(t, 1.4); P.add(rect(41, 11, 18, 15, 1), P.k.main, { line: 1, shade: P.k.deep, sx: 54 }); P.mark(seg(47, 11, 47, 26), 1.6).mark(seg(53, 11, 53, 26), 1.6); P.add(poly([38, 11, 50, 1, 62, 11]), RED, { line: 1 }); P.add(rect(37, 24, 26, 4, 1), INK); },
  needle(P) { const n = smooth([[50, 2], [54.500, 20], [54.500, 88], [50, 99], [45.500, 88], [45.500, 20]]); P.add(smooth([[50, 74], [70, 66], [76, 48], [60, 42], [64, 28], [82, 22]], false), RED, { w: 3 }); P.add(n, P.k.main, { shade: '#8286a8', sx: 50.6 }); P.mark(ell(50, 78, 1.7, 7), 0, INK).mark(seg(48, 14, 48, 62), 1.2, '#ffffff'); P.add(smooth([[50, 74], [34, 84], [22, 74], [30, 62]], false), RED, { w: 3 }); P.add(star(50, 11, 4, 12, 3), '#ffffff'); },
  wax(P) { P.stick(52); const h = smooth([[36, 12], [64, 12], [68, 20], [67, 42], [63, 56], [59, 42], [54, 40], [52, 62], [47, 62], [45, 44], [40, 42], [37, 52], [33, 40], [32, 20]]); P.add(h, P.k.main, { shade: mix(P.k.main, '#c78a3c', 0.42), sp: smooth([[56, 6], [80, 12], [76, 66], [52, 66], [58, 40]]) }); P.mark(ell(50, 13, 15, 4.6), 0, '#ffffff').mark(ell(50, 13, 15, 4.6), 1.4).mark(seg(50, 13, 50.500, 5), 2.6); P.add(smooth([[50, -2], [55, 5], [50, 10], [45, 5]]), '#ff9a2e'); P.mark(seg(38, 22, 38, 34), 3, '#ffffff'); P.add(smooth([[27, 60], [30, 66], [27, 70], [24, 66]]), P.k.main); },
  moon(P) { P.stick(52); const m = crescent(48, 27, 24, 11); P.add(m, P.k.main, { shade: mix(P.k.main, '#5a68b0', 0.5), sp: smooth([[20, 34], [40, 56], [72, 52], [60, 40], [36, 42]]) }); for (const [x, y, r] of [[30, 20, 3], [34, 33, 2.2], [40, 10, 2]]) P.mark(circ(x, y, r), 1.3, mix(P.k.main, '#5a68b0', 0.6)); P.add(star(68, 25, 5, 9, 3.8), '#ffe08a'); P.add(star(82, 8, 4, 5, 1.7), P.k.lite); P.add(star(16, 54, 4, 5, 1.7), P.k.lite); },
  slow(P) { P.stick(58); const b = smooth([[16, 52], [30, 56], [62, 56], [76, 50], [80, 34], [88, 34], [90, 44], [84, 58], [64, 65], [22, 62]]); P.add(b, mix(P.k.main, '#f6e0b0', 0.55), { shade: P.k.main, sp: rect(0, 58, 100, 20) }); for (const [x, y] of [[82, 22], [93, 24]]) { P.add(seg(86, 38, x, y), mix(P.k.main, '#f6e0b0', 0.55), { w: 2.6 }); P.add(circ(x, y, 2.6), INK); } const h = circ(46, 32, 24); P.add(h, P.k.main, { line: 1, shade: P.k.deep, sp: smooth([[60, 6], [84, 20], [70, 62], [30, 60], [58, 46]]) }); P.mark(spiral(46, 33, 2, 21, 2.6, 0.4), 4.6, INK, h).mark(spiral(46, 33, 2, 21, 2.6, 0.4), 2, '#ffd9a0', h); },
  other(P) { P.stick(44); const h = poly([50, 4, 72, 27, 50, 50, 28, 27]); P.add(h, P.k.main, { shade: P.k.deep, sx: 50 }); P.mark(poly([50, 12, 58, 26, 50, 27, 42, 26]), 0, P.k.lite); },
};

export function matchIcon(id, color, size = 96) {
  const c = canvas(size, size), g = c.getContext('2d'), P = new Cut(color || '#ffb347');
  g.scale(size / 108, size / 108); g.translate(4, 6); (DRAW[id] || DRAW.other)(P); P.draw(g);
  return c;
}
// Тень: те же рисунки, что в атласе, только краски сразу настоящие. Рисунок подгоняется под клетку по своим краям.
const fit = new Map();
export function foeIcon(kind, size = 96) {
  const c = canvas(size, size), g = c.getContext('2d', { willReadFrequently: true }), draw = (s, x, y, q) => { q.save(); q.scale(s, s); q.translate(-x, -y); drawFoe(q, kind, 0); q.restore(); };
  let f = fit.get(kind);
  if (!f) {
    const n = 64, t = canvas(n, n).getContext('2d', { willReadFrequently: true }); let x0 = n, x1 = 0, y0 = n, y1 = 0; draw(n / 2 / SPAN, -SPAN, -SPAN, t);
    const d = t.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 30) { const x = i % n, y = i / n | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const u = SPAN * 2 / n; f = { x: (x0 + x1 + 1) / 2 * u - SPAN, y: (y0 + y1 + 1) / 2 * u - SPAN, s: 0.96 / (Math.max(x1 - x0, y1 - y0) + 2) / u }; fit.set(kind, f);
  }
  const s = Math.min(f.s, 0.34) * size; draw(s, f.x - size / 2 / s, f.y - size / 2 / s, g);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, e = d[i + 1] / 255, b = d[i + 2] / 255; d[i] = 255 * Math.min(1, 0.10 + r * 0.36 + e * 0.92 + b); d[i + 1] = 255 * Math.min(1, 0.07 + r * 0.28 + e * 0.84 + b * 0.80); d[i + 2] = 255 * Math.min(1, 0.10 + r * 0.46 + e * 0.66 + b * 0.26); }
  g.putImageData(im, 0, 0); return c;
}
