// Кухня: клеёнка в ромбах с ягодами, кружевная салфетка, ночное чаепитие.
import { circ, ell, rect, poly, seg, arc, smooth, star, lobes, blob, rng, TAU } from './art-kit.js';

const C = Math.cos, S = Math.sin;
export const leaf = (x, y, len, w, a) => { const p = new Path2D(), c = C(a), s = S(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; p.moveTo(x, y); p.quadraticCurveTo(...at(len * 0.45, -w), ...at(len, 0)); p.quadraticCurveTo(...at(len * 0.45, w), x, y); p.closePath(); return p; };
export const hatch = (P, path, k = 0.34, step = 2.6, ang = 0.8) => P.tint('k', path, k, step, 'hatch', ang);

// ---------- узор клеёнки ----------
const FRUIT = [
  P => {                                          // вишни
    P.line('b', smooth([[-8, 5], [-5, -7], [3, -16]], false), 1.7).line('b', smooth([[8, 8], [8, -4], [3, -16]], false), 1.7).fill('bc', leaf(3, -16, 16, 7, 0.35)).cutLine('*', seg(5, -15, 15, -11.5), 0.9);
    for (const [x, y] of [[-8, 8], [8, 11]]) P.fill('a', circ(x, y, 7.6)).cut('a', ell(x - 2.8, y - 2.8, 1.6, 2.7, 0.7)).clip(circ(x, y, 7.6), Q => hatch(Q, circ(x + 5, y + 5, 7.5), 0.4, 1.9));
  },
  P => {                                          // лимон и долька
    P.fill('c', smooth([[-17, -3], [-11, -12], [2, -13], [11, -5], [15, 1], [9, 6], [-2, 9], [-12, 6]])).fill('bc', leaf(-15, -4, 11, 5, -2.2)).tint('a', ell(1, 2, 12, 6, 0.3), 0.3, 2.2).cut('c', ell(-7, -7, 1.8, 3.4, 0.9));
    P.put('c', circ(8, 9, 9)).cutLine('c', circ(8, 9, 7), 1.1); for (let i = 0; i < 8; i++) P.cutLine('c', seg(8, 9, 8 + C(i * TAU / 8) * 7, 9 + S(i * TAU / 8) * 7), 0.9); P.line('k', circ(8, 9, 9), 0.7);
  },
  P => {                                          // клубника
    P.fill('a', smooth([[0, 17], [-8, 10], [-13, -1], [-9, -9], [0, -8], [9, -9], [13, -1], [8, 10]])); for (let y = -4; y < 13; y += 4.6) for (let x = -9; x < 10; x += 4.6) if (Math.abs(x) < 10 - y * 0.55) P.cut('a', ell(x + (y * 0.9 % 4), y, 0.8, 1.5));
    P.fill('bc', star(0, -8, 6, 10, 3.6, 0.3)).line('bc', seg(0, -9, 3, -17), 1.8); hatch(P, smooth([[3, 15], [11, 6], [14, -4], [8, 0], [6, 8]]), 0.4, 1.9);
  },
  P => {                                          // груша
    P.fill('c', smooth([[0, -14], [5, -9], [6, -2], [13, 6], [9, 15], [0, 17], [-9, 15], [-13, 6], [-6, -2], [-5, -9]])).tint('a', ell(5, 8, 7, 8), 0.45, 2.1).cut('c', ell(-6, 6, 1.8, 4.4, 0.5)).line('k', smooth([[0, -13], [1, -18], [4, -20]], false), 1.5).fill('bc', leaf(1, -16, 14, 6, 0.2));
  },
  P => {                                          // чайник
    P.fill('b', smooth([[-11, 11], [-14, 1], [-7, -8], [7, -8], [14, 1], [11, 11]])).fill('b', ell(0, -10, 7, 2.6)).fill('b', circ(0, -14, 2.2)).line('b', smooth([[12, -2], [19, 1], [18, 9], [11, 8]], false), 2).fill('b', poly([-12, 4, -22, -6, -19, -8, -9, -2]));
    for (let i = -1; i < 2; i++) P.cut('b', circ(i * 7, 2, 2.6)).fill('a', circ(i * 7, 2, 1.6)); P.cutLine('b', seg(-10, 8.5, 10, 8.5), 1.1);
  },
];
function daisy(P, r = 15) { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; P.cut('*', leaf(C(a) * r * 0.24, S(a) * r * 0.24, r * 0.9, r * 0.27, a)); } P.fill('c', circ(0, 0, r * 0.32)).line('k', circ(0, 0, r * 0.32), 0.8); for (let i = 0; i < 5; i++) P.fill('k', circ(C(i * 1.25) * r * 0.15, S(i * 1.25) * r * 0.15, 0.7)); }

function cloth(P, v) {
  const D = 45, i0 = Math.floor((v.x0 - 180) / D) - 1, i1 = Math.ceil((v.x1 - 180) / D) + 1, j0 = Math.floor((v.y0 - 300) / D) - 1, j1 = Math.ceil((v.y1 - 300) / D) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if ((i + j) & 1) continue; const x = 180 + i * D, y = 300 + j * D, red = (i & 1) === 0, dia = r => poly([x, y - r, x + r, y, x, y + r, x - r, y]);
    if (red) { P.fill('a', dia(D - 3.5)).cutLine('a', dia(D - 8), 1.3); P.at(x, y, 1, i * 0.4, daisy); }
    else { P.line('b', dia(D - 5), 1.2).tint('c', dia(D - 7), 0.10, 2.6); P.at(x, y, 1.04, ((i * 7 + j * 3) % 5) * 0.12, FRUIT[(((i >> 1) * 2 + (j >> 1) * 3) % 5 + 5) % 5]); }
  }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if ((i + j) & 1) { const x = 180 + i * D, y = 300 + j * D; P.put('b', poly([x, y - 8, x + 8, y, x, y + 8, x - 8, y])).cut('b', circ(x, y, 2.6)).fill('c', circ(x, y, 1.7)); }
}

// ---------- посуда и еда ----------
function doily(P) {
  const n = 24;
  P.cutLine('*', lobes(0, 0, n, 87, 80), 3).cut('*', lobes(0, 0, n, 87, 80)).line('k', lobes(0, 0, n, 87, 80), 1).line('b', lobes(0, 0, n, 82.5, 76), 0.8);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = a + TAU / n / 2, at = (r, q) => [C(q) * r, S(q) * r];
    P.fill('a', ell(...at(78, b), 1.9, 3.1, b + Math.PI / 2)).fill('b', ell(...at(69, a), 2.4, 4.6, a + Math.PI / 2)).line('b', arc(...at(64, b), 6.4, b - 1.7, b + 1.7), 1.1).fill('a', circ(...at(66, b), 1.5));
    P.fill('b', leaf(...at(50, a), 9, 2.3, a)); if (i % 2) P.fill('c', circ(...at(56, b), 1.5));
  }
  P.line('b', circ(0, 0, 60.5), 0.8);
}
export function saucer(P, rim = 'b', line = 'c') {
  P.cut('*', circ(0, 0, 46.5)).line('k', circ(0, 0, 45), 2.2).line(rim, circ(0, 0, 40.5), 6.5); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; P.cut('*', i % 2 ? circ(C(a) * 40.5, S(a) * 40.5, 1.5) : ell(C(a) * 40.5, S(a) * 40.5, 0.8, 2.3, a + Math.PI / 2)); }
  P.line(line, circ(0, 0, 35), 1.6).line('k', circ(0, 0, 26), 0.7); P.clip(circ(0, 0, 34), Q => hatch(Q, new Path2D('M34 -8A35 35 0 0 1 -14 32A40 40 0 0 0 34 -8Z'), 0.26, 2.4));
}
function tea(P) {                                   // стакан в подстаканнике, лимон, ложка
  P.cut('*', ell(44, 0, 15, 16)).line('c', ell(42, 0, 11, 12), 5).line('k', ell(42, 0, 13.4, 14.4), 1).line('k', ell(42, 0, 8.4, 9.4), 1);
  P.put('c', lobes(0, 0, 18, 37, 33.5)).line('k', lobes(0, 0, 18, 37, 33.5), 1.3); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.line('k', arc(C(a) * 31, S(a) * 31, 3, a - 1.4, a + 1.4), 0.8); }
  P.put('c', circ(0, 0, 27.5)).fill('a', circ(0, 0, 24.5), 0.62).line('k', circ(0, 0, 27.5), 1.2).cutLine('*', circ(0, 0, 25.6), 1.6).line('k', circ(0, 0, 24.4), 0.7);
  P.clip(circ(0, 0, 24), Q => { hatch(Q, circ(12, 12, 24), 0.3, 2.2); Q.cut('*', smooth([[-20, -8], [-13, -18], [-9, -17], [-16, -5]])); });
  P.at(-5, 5, 1, 0.3, Q => { Q.put('c', circ(0, 0, 13)).cutLine('c', circ(0, 0, 10.6), 1.4); for (let i = 0; i < 9; i++) Q.cutLine('c', seg(0, 0, C(i * TAU / 9) * 10, S(i * TAU / 9) * 10), 1.1); Q.line('k', circ(0, 0, 13), 0.9); });
  P.at(12, -6, 1, -0.75, Q => { const h = smooth([[-6, -3], [6, -3.4], [40, -1.7], [58, -4], [62, 0], [58, 4], [40, 1.7], [6, 3.4], [-6, 3]]); Q.cut('*', h).line('k', h, 1).line('k', seg(12, 0, 52, 0), 0.6); hatch(Q, ell(0, 1.5, 6, 2), 0.4, 1.7); });
}
function pan(P) {
  const h = rect(46, -8, 120, 16, 7); P.cutLine('*', h, 4).put('k', h).cutLine('k', seg(58, -3.5, 150, -3.5), 1.3).put('k', circ(0, 0, 54)).cutLine('k', circ(0, 0, 49.5), 1.4).cutLine('k', arc(0, 0, 45.5, 2.5, 4.4), 1.4);
  const r = rng(8); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 20 + r() * 24; P.cut('k', circ(C(a) * d, S(a) * d, 0.7 + r() * 1.1)); }
  for (const [x, y, s, q] of [[-15, -9, 1, 5], [16, 12, 0.94, 9], [13, -24, 0.62, 3]]) {
    const w = blob(rng(q), x, y, 22 * s, 0.17, 10); P.cut('*', w).line('a', w, 1).line('k', blob(rng(q), x + 0.4, y + 0.4, 20.5 * s, 0.17, 10), 0.5);
    P.fill('c', circ(x + 1, y, 9.4 * s)).tint('a', circ(x + 1, y, 9.4 * s), 0.42, 1.7).cut('ac', ell(x - 2, y - 3.4, 1.7, 3, 0.8)).line('k', circ(x + 1, y, 9.4 * s), 0.8);
  }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 9 + (i * 13 % 33), x = C(a) * d, y = S(a) * d; P.cutLine('*', seg(x, y, x + 3.4 * C(i), y + 3.4 * S(i)), 2.4).line('bc', seg(x, y, x + 3.4 * C(i), y + 3.4 * S(i)), 1.2); }
}
function herring(P) {
  P.cut('*', ell(0, 0, 70, 37)).line('k', ell(0, 0, 68.5, 35.5), 1.6).line('b', ell(0, 0, 63, 30.5), 3.4).line('k', ell(0, 0, 58, 26.5), 0.7);
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; P.cut('b', circ(C(a) * 63, S(a) * 30.5, 1.1)); }
  const f = smooth([[-46, 0], [-40, -8], [-22, -13], [8, -12], [30, -5], [40, -2], [54, -11], [50, 0], [54, 11], [40, 3], [30, 6], [8, 12], [-22, 12], [-40, 7]]); P.cut('*', f).clip(f, Q => { Q.fill('b', rect(-50, -14, 110, 13)).tint('b', rect(-50, -1, 110, 6), 0.4, 1.8); for (let x = -28; x < 34; x += 6) for (let y = -9; y < 0; y += 5) Q.cutLine('b', arc(x + (y % 2 ? 3 : 0), y, 3.2, -1.2, 1.2), 0.8); for (let y = 4; y < 12; y += 2.6) Q.line('k', seg(-24, y, 26, y * 0.6 + 1), 0.45); });
  P.line('k', f, 1.2).line('k', arc(-34, 0, 9, -1, 1), 1.1).put('c', circ(-38, -3, 2.9)).fill('k', circ(-38, -3, 1.3)).fill('b', poly([-6, -11.5, 6, -18, 10, -10])).fill('b', poly([-2, 11, 8, 16, 10, 10])).line('k', seg(-46, 1, -41, 2.5), 0.9);
  for (const [x, y, r] of [[-14, 15, 7], [2, 19, 8], [17, 14, 6], [-4, 12, 5]]) P.cutLine('*', circ(x, y, r), 3).line('a', circ(x, y, r), 1.1).line('a', circ(x, y, r - 2), 0.6);
  for (let i = 0; i < 9; i++) P.fill('bc', leaf(30 + i * 1.9, 14 - i * 0.6, 7, 2, -1.2 + i * 0.3));
}
function baranki(P) {
  P.line('k', smooth([[-34, 22], [-18, 4], [4, 0], [22, 12], [38, 30], [30, 46]], false), 1.3);
  for (const [x, y, r] of [[-20, 6, 14], [3, -2, 14.5], [24, 10, 14], [34, 33, 13.5]]) {
    P.cutLine('*', circ(x, y, r * 0.72), r * 0.86).line('c', circ(x, y, r * 0.72), r * 0.68).line('a', circ(x, y, r * 0.72), r * 0.42, 0.42).cutLine('a', arc(x, y, r * 0.8, 3.2, 4.5), 1.8).cutLine('c', arc(x, y, r * 0.8, 3.4, 4.3), 1.2).line('k', circ(x, y, r * 1.06), 1.1).line('k', circ(x, y, r * 0.38), 1.1);
    for (let i = 0; i < 12; i++) { const a = i * 2.1 + x; P.fill('k', circ(x + C(a) * r * (0.62 + 0.2 * (i % 3) / 2), y + S(a) * r * (0.62 + 0.2 * (i % 3) / 2), 0.65)); }
  }
}
export function match(P, burnt) { P.cutLine('*', seg(0, 0, 44, 0), 5.6).line('k', seg(0, 0, 43, 0), 4.2).cutLine('k', seg(0, 0, 43, 0), 2.6).line('c', seg(0, 0, 43, 0), 2.6, 0.6).cut('*', ell(45, 0, 5.4, 4)).fill(burnt ? 'k' : 'a', ell(45, 0, 4.8, 3.4)).line('k', ell(45, 0, 4.8, 3.4), 0.9).cut('*', circ(43.6, -1.1, 0.9)); if (burnt) P.fill('k', rect(28, -1.8, 14, 3.6)); }
function matchbox(P) {
  const d = rect(22, -18, 34, 36); P.cutLine('*', d, 3).cut('*', d).line('k', d, 1.3).line('k', rect(25, -15, 28, 30), 0.8); for (let i = 0; i < 6; i++) { P.line('c', seg(22, -12 + i * 4.8, 44, -12 + i * 4.8), 2.4, 0.7).fill('a', ell(46, -12 + i * 4.8, 3.2, 2)).line('k', seg(22, -10.8 + i * 4.8, 43, -10.8 + i * 4.8), 0.5); }
  const s = rect(-34, -21, 62, 42, 1.5); P.cutLine('*', s, 3).put('a', s).line('k', s, 1.4).fill('k', rect(-34, 15, 62, 6)); for (let x = -32; x < 28; x += 3) P.cut('k', circ(x, 18, 0.7));
  P.cut('*', rect(-30, -17, 54, 29)).clip(rect(-30, -17, 54, 29), Q => { for (let i = 0; i < 20; i += 2) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU; Q.fill('c', poly([-3, 6, -3 + C(a) * 60, 6 + S(a) * 60, -3 + C(b) * 60, 6 + S(b) * 60])); } }).line('k', rect(-30, -17, 54, 29), 0.8);
  P.cut('*', smooth([[-3, -14], [4, -4], [5, 4], [-3, 9], [-11, 4], [-9, -4], [-6, -7]])).fill('a', smooth([[-3, -13], [3, -4], [4, 3], [-3, 8], [-10, 3], [-8, -4], [-5, -6]])).put('c', smooth([[-3, -4], [1, 1], [-3, 6], [-7, 1]]));
}
function news(P) {                                  // газета: колонки и снимок точками
  const s = rect(-90, -66, 180, 132); P.cutLine('*', s, 3).cut('*', s).line('k', s, 0.9); P.clip(s, Q => {
    const r = rng(5); for (let x = -84; x < 78;) { const w = 5 + r() * 8; Q.fill('k', rect(x, -59, w, 13)); if (r() < 0.6) Q.cut('k', rect(x + w * 0.35, -55, w * 0.3, 5)); x += w + 2.4; }
    Q.line('k', seg(-86, -42, 86, -42), 1).line('k', seg(-86, -39.8, 86, -39.8), 0.5);
    for (let c = 0; c < 4; c++) for (let y = -34; y < 64; y += 3.3) if (!(c < 2 && y < 14)) for (let x = -84 + c * 43.5, e = x + 38; x < e;) { const w = Math.min(e - x, 2.5 + r() * 7); Q.line('k', seg(x, y, x + w - 1.3, y), 1.15); x += w; }
    Q.tint('k', rect(-84, -34, 81, 45), 0.42, 2.2).cut('k', circ(-28, -20, 9)).fill('k', poly([-84, 11, -84, -6, -66, -20, -48, -6, -34, -16, -14, 11])).tint('a', circ(-28, -20, 7), 0.5, 1.8).line('k', rect(-84, -34, 81, 45), 0.8);
  });
}
function fork(P) {
  const h = smooth([[-3.4, 10], [-2.2, 40], [-4.6, 78], [0, 84], [4.6, 78], [2.2, 40], [3.4, 10], [8.6, -8], [8, -36], [-8, -36], [-8.6, -8]]); P.cutLine('*', h, 3).cut('*', h).line('k', h, 1.1); for (const x of [-4, 0, 4]) P.put('k', rect(x - 0.9, -38, 1.8, 25, 0.9)); P.cut('*', rect(-10, -39, 20, 4));
  hatch(P, smooth([[1, 12], [1, 44], [2, 78], [4, 76], [2, 40], [3, 10], [8, -6], [6, -6]]), 0.45, 1.9).line('k', ell(0, 70, 2.4, 6), 0.7); for (let i = 0; i < 4; i++) P.fill('k', circ(0, 50 + i * 3.6, 0.7));
}
const sugar = P => { for (const [x, y, a] of [[-12, 0, 0.2], [4, -8, 1], [6, 9, -0.3], [-8, 16, 0.7], [20, 3, 0.5]]) P.at(x, y, 1, a, Q => { const s = rect(-6.4, -6.4, 12.8, 12.8, 1.4); Q.cutLine('*', s, 2.4).cut('*', s).line('k', s, 1.1); hatch(Q, rect(2.4, -6, 3.8, 12), 0.36, 1.8); Q.line('b', rect(-3.8, -3.8, 5, 7), 0.5); }); };
function bread(P) {
  for (const [x, y, a] of [[0, 0, 0], [15, 17, 0.4]]) P.at(x, y, 1, a, Q => { const s = smooth([[-23, 13], [-25, -7], [-17, -16], [0, -18], [17, -16], [25, -7], [23, 13], [10, 17], [-10, 17]]); Q.cutLine('*', s, 3).cut('*', s).fill('c', s).fill('a', s, 0.6).tint('k', s, 0.26, 2).line('k', s, 2.4); const r = rng(x + 3); for (let i = 0; i < 24; i++) Q.cut(i % 3 ? 'k' : 'ak', ell((r() - 0.5) * 36, (r() - 0.5) * 24, 0.8 + r() * 1.5, 0.7 + r())); });
}
const shaker = (ink, n) => P => { P.cutLine('*', circ(0, 0, 13), 3).put(ink, circ(0, 0, 13)).line('k', circ(0, 0, 13), 1.2).cut('*', circ(0, 0, 9)).line('k', circ(0, 0, 9), 0.9); for (let i = 0; i < n; i++) { const a = i / n * TAU; P.fill('k', circ(C(a) * 4.6, S(a) * 4.6, 1)); } P.fill('k', circ(0, 0, 1)); };
function kettle(P) {                                // эмалированный чайник сверху
  P.cutLine('*', circ(0, 0, 62), 4).cut('*', poly([-50, -14, -96, -7, -96, 7, -50, 14])).fill('b', poly([-50, -14, -96, -7, -96, 7, -50, 14])).line('k', poly([-50, -14, -96, -7, -96, 7, -50, 14]), 1.4).put('b', circ(0, 0, 62)).line('k', circ(0, 0, 62), 1.8);
  for (let i = 0; i < 14; i++) P.at(C(i / 14 * TAU) * 48, S(i / 14 * TAU) * 48, 1, i, Q => { Q.cut('*', circ(0, 0, 5.6)).fill(i % 2 ? 'a' : 'c', circ(0, 0, 4)); });
  P.cutLine('b', circ(0, 0, 36), 2).cutLine('b', circ(0, 0, 32), 1).cutLine('b', arc(0, 0, 56, 3.4, 4.6), 3); const h = rect(-52, -6, 104, 12, 6); P.cutLine('*', h, 3).put('k', h).cutLine('k', seg(-44, -2.4, 44, -2.4), 1.2).put('a', circ(0, 0, 9)).line('k', circ(0, 0, 9), 1.2);
}
function pie(P) {
  P.cutLine('*', circ(0, 0, 66), 4).cut('*', circ(0, 0, 66)).line('k', circ(0, 0, 65), 1.6).line('b', circ(0, 0, 60), 3); P.put('c', lobes(0, 0, 26, 54, 50)).tint('a', circ(0, 0, 52), 0.4, 2.4).line('k', lobes(0, 0, 26, 54, 50), 1.4); P.put('a', circ(0, 0, 42)).tint('k', circ(0, 0, 42), 0.3, 2.4);
  P.clip(circ(0, 0, 43), Q => { for (let i = -3; i < 4; i++) for (const a of [0.78, 2.36]) { const o = i * 15, l = seg(C(a) * -60 - S(a) * o, S(a) * -60 + C(a) * o, C(a) * 60 - S(a) * o, S(a) * 60 + C(a) * o); Q.cutLine('*', l, 7).line('c', l, 6).line('a', l, 6, 0.3).line('k', l, 0.6); } });
}
const ring = (x, y, r, i, al) => P => P.line(i, circ(x, y, r), 2.2, al).line(i, arc(x + 1, y + 0.6, r - 2.4, 0.6, 3.4), 0.9, al);

export const kitchen = {
  boss: 'snuffer', paper: '#f3e6c4', inks: { a: '#d8412f', b: '#1f7a78', c: '#eab038', k: '#2a1e1a' }, night: [0.012, 0.013, 0.022], tile: 1 / 40, bump: 0.85,
  paint(P, v) {
    cloth(P, v); ring(96, 214, 21, 'c', 0.75)(P); ring(284, 388, 24, 'c', 0.6)(P);
    P.at(20, 632, 1, -0.22, news); P.at(340, -44, 1, 2.9, news);
    P.at(180, 300, 1, 0, doily); P.at(180, 300, 1, 0, saucer);
    P.at(64, 108, 1, 0.5, tea); P.at(312, 506, 1, 0.55, pan); P.at(78, 500, 1, -0.38, herring); P.at(296, 88, 1, 0.1, baranki); P.at(150, 32, 1, 0.3, sugar);
    P.at(212, 588, 1, -0.3, matchbox); P.at(120, 566, 1, 0.5, match); P.at(262, 640, 1, -2.2, match); P.at(118, 415, 0.9, 2.4, Q => match(Q, true));
    P.at(22, 300, 1, 0.08, fork); P.at(332, 226, 1, 0.3, bread); P.at(334, 330, 1, 0, shaker('a', 6)); P.at(312, 354, 1, 0, shaker('b', 7));
    P.at(-120, 170, 1, 0.5, kettle); P.at(480, 330, 1, 0, pie); P.at(-130, 470, 1, 0.4, herring); P.at(560, 120, 1, 1, tea); P.at(-250, 330, 1, 0, pie); P.at(620, 500, 1, 2.5, kettle); P.at(470, 560, 1, 0.8, baranki); P.at(-260, 90, 1, 1, bread); P.at(-60, 330, 1, 0.1, fork); P.at(420, 200, 1, 3, matchbox);
  },
  relief(g) {                                       // тиснёная клеёнка: мелкое полотно
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = g.createRadialGradient(x * 16 + 8, y * 16 + 8, 1, x * 16 + 8, y * 16 + 8, 10), h = (x + y) & 1; q.addColorStop(0, h ? '#c4c4c4' : '#9a9a9a'); q.addColorStop(1, '#5c5c5c'); g.fillStyle = q; g.fillRect(x * 16, y * 16, 16, 16); }
  },
};
