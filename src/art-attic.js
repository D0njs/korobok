// Чердак: половицы, круглый плетёный коврик и всё, что жалко выбросить.
import { circ, ell, rect, poly, seg, arc, smooth, star, blob, spiral, rng, TAU } from './art-kit.js';
import { hatch, leaf } from './art-kitchen.js';

const C = Math.cos, S = Math.sin;
const halo = (P, s, w = 3) => P.cutLine('*', s, w).cut('*', s);

function floor(P, v) {
  const w = 44, r = rng(41);
  for (let i = Math.floor((v.x0 - 180) / w) - 1; 180 + i * w < v.x1; i++) {
    const x = 180 + i * w + 22, L = 300, off = ((i * 7919) % 5 + 5) % 5 * 61;
    for (let y = v.y0 - L + ((off - v.y0) % L + L) % L - L; y < v.y1; y += L) {
      const s = rect(x + 0.6, y + 0.6, w - 1.2, L - 1.2), k = 0.30 + r() * 0.42; P.fill('a', s, 0.30 + k * 0.55); if (r() < 0.45) P.tint('b', s, 0.12 + r() * 0.16, 2.8, 'dot');
      P.clip(s, Q => {
        const kx = x + 8 + r() * 28, ky = y + 30 + r() * 240, knot = r() < 0.75;
        for (let g = -1; g < 9; g++) { const gx = x + g * 5.6 + r() * 3, q = []; for (let t = 0; t <= 12; t++) { const yy = y + t * 25, d = yy - ky, push = knot ? 11 * Math.exp(-d * d / 420) * (gx < kx ? -1 : 1) : 0; q.push([gx + push + S(t * 0.9 + g) * 1.3, yy]); } Q.line(g % 3 ? 'b' : 'k', smooth(q, false), 0.5 + r() * 0.5, g % 3 ? 0.9 : 0.55); }
        if (knot) Q.fill('b', ell(kx, ky, 4.4, 6.6)).fill('k', ell(kx, ky, 2, 3.4)).line('k', ell(kx, ky, 6.4, 9.6), 0.8);
      });
      P.line('k', s, 1.5); for (const [dx, dy] of [[9, 7], [w - 9, 7], [9, L - 7], [w - 9, L - 7]]) P.fill('k', circ(x + dx, y + dy, 1.9)).cut('*', circ(x + dx - 0.6, y + dy - 0.6, 0.6));
    }
  }
}
function rug(P) {                                    // коврик, сплетённый из лоскутов
  halo(P, circ(0, 0, 107), 4); const col = ['b', 'c', 'a', 'b', '', 'c', 'a'];
  for (let i = 0; i < 7; i++) {
    const r = 49.5 + i * 9, n = Math.round(r * 0.92), ink = col[i]; if (ink) P.line(ink, circ(0, 0, r), 8.4);
    for (let j = 0; j < n; j++) { const a = j / n * TAU, b = a + 0.055 * (i % 2 ? 1 : -1) * 60 / r * 1.6; const l = seg(C(a) * (r - 4), S(a) * (r - 4), C(b) * (r + 4), S(b) * (r + 4)); if (ink) P.cutLine(ink, l, 1.1); else P.line('k', l, 0.9); }
    P.line('k', circ(0, 0, r + 4.5), 1);
  }
  P.line('k', circ(0, 0, 45), 1.4); for (let j = 0; j < 90; j++) { const a = j / 90 * TAU; P.line('k', seg(C(a) * 108, S(a) * 108, C(a + 0.02) * 113.5, S(a + 0.02) * 113.5), 1); }
}
function dish(P) {                                   // латунная тарелка с чеканкой
  halo(P, circ(0, 0, 45.6), 1); P.fill('a', circ(0, 0, 45)).line('k', circ(0, 0, 45), 2.4).cutLine('a', circ(0, 0, 41.5), 1.6).line('k', circ(0, 0, 32.5), 1).cutLine('a', arc(0, 0, 30, 2.6, 4.6), 3);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; P.cut('a', circ(C(a) * 37, S(a) * 37, 2.2)).line('k', arc(C(a) * 37, S(a) * 37, 2.4, a - 0.6, a + 2), 0.8); }
  P.clip(circ(0, 0, 32), Q => hatch(Q, new Path2D('M32 -10A33 33 0 0 1 -14 30A38 38 0 0 0 32 -10Z'), 0.42, 2.2)); P.line('b', circ(0, 0, 24), 0.7);
}
function record(P) {                                 // пластинка, выехавшая из конверта
  P.at(-14, 10, 1, -0.12, Q => { const s = rect(-52, -52, 104, 104, 1.5); halo(Q, s).fill('c', s).line('k', s, 1.4); for (let i = 0; i < 9; i++) Q.cutLine('c', arc(-52, 52, 14 + i * 12, -1.57, 0), 2.2); Q.cut('*', star(24, -28, 8, 14, 6)).fill('b', star(24, -28, 8, 12, 5)); });
  P.at(16, -10, 1, 0, Q => { halo(Q, circ(0, 0, 49)).fill('k', circ(0, 0, 49)); for (let r = 46; r > 20; r -= 2.6) Q.cutLine('k', circ(0, 0, r), r % 3 < 1 ? 0.9 : 0.4); for (const a of [-2.5, 0.64]) for (let i = -2; i < 3; i++) Q.cutLine('k', seg(C(a + i * 0.05) * 20, S(a + i * 0.05) * 20, C(a + i * 0.05) * 46, S(a + i * 0.05) * 46), 0.8);
    Q.put('b', circ(0, 0, 17)).cutLine('b', circ(0, 0, 14.2), 0.9).cut('*', rect(-11, -8.4, 22, 5)).line('k', seg(-8, -5.9, 8, -5.9), 1).cutLine('b', seg(-9, 6, 9, 6), 1).cutLine('b', seg(-6, 9, 6, 9), 1).put('', circ(0, 0, 2.4)).line('k', circ(0, 0, 2.4), 0.8); });
}
function photo(P) {                                  // овальная карточка: дама в шляпе
  halo(P, ell(0, 0, 39, 50)).fill('a', ell(0, 0, 39, 50)).line('k', ell(0, 0, 39, 50), 1.6).cut('*', ell(0, 0, 31, 42)).line('k', ell(0, 0, 31, 42), 1.2); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; P.cut('a', circ(C(a) * 35, S(a) * 46, 1.7)); }
  P.clip(ell(0, 0, 30.4, 41.4), Q => {
    Q.tint('b', rect(-40, -50, 80, 100), 0.24, 2.4).fill('k', smooth([[-30, 50], [-27, 24], [-9, 15], [9, 15], [27, 24], [30, 50]])).cut('*', smooth([[-7, 18], [-6, 2], [6, 2], [7, 18], [0, 25]])).cut('*', ell(0, -5, 10.5, 13.5)); Q.tint('b', smooth([[4, -16], [11, -5], [6, 8], [7, 18], [3, 20], [3, -2]]), 0.34, 1.9);
    Q.fill('k', smooth([[-11, -4], [-13, -14], [0, -21], [13, -14], [12, 0], [8, -10], [-6, -12]])).fill('b', smooth([[-28, -13], [-14, -21], [-8, -33], [10, -34], [15, -21], [28, -14], [12, -14], [-12, -13]])).line('k', smooth([[-28, -13], [-12, -13], [12, -14], [28, -14]], false), 1.4);
    Q.line('k', arc(-4.2, -5, 2.4, 3.5, 5.9), 1).line('k', arc(4.2, -5, 2.4, 3.5, 5.9), 1).fill('k', circ(-4.2, -4.6, 1)).fill('k', circ(4.2, -4.6, 1)).line('k', smooth([[0.4, -3], [1.4, 0.6], [-0.4, 1.2]], false), 0.7).fill('b', ell(0, 4.4, 2.7, 1.2)); for (let i = -3; i < 4; i++) Q.cut('*', circ(i * 3, 20.5 - Math.abs(i) * 1.2, 1.4)).line('k', circ(i * 3, 20.5 - Math.abs(i) * 1.2, 1.4), 0.5);
    Q.cut('*', leaf(8, -30, 20, 4, -0.5)).line('k', leaf(8, -30, 20, 4, -0.5), 0.7);
  });
}
function card(P, art) {
  const s = rect(-42, -28, 84, 56, 1); halo(P, s).line('k', s, 1.1);
  if (art) P.clip(rect(-38, -24, 76, 48), Q => { Q.fill('c', rect(-40, 2, 80, 30)).tint('a', rect(-40, -26, 80, 28), 0.5, 2.4).fill('b', circ(-20, -4, 9)); for (let y = 6; y < 24; y += 4) Q.cutLine('c', smooth([[-40, y], [-28, y - 2], [-14, y + 1], [2, y - 2], [18, y + 1], [40, y - 1]], false), 0.9); Q.put('', poly([14, 8, 17, -20, 25, -20, 28, 8])).fill('b', rect(15, -12, 12, 6)).fill('b', rect(14, 0, 14, 6)).fill('k', rect(16, -24, 10, 5)).line('k', poly([14, 8, 17, -20, 25, -20, 28, 8]), 1).fill('k', poly([4, 14, 14, 5, 30, 5, 38, 14])); }).line('k', rect(-38, -24, 76, 48), 0.8);
  else { P.line('k', seg(4, -22, 4, 22), 0.8).line('b', rect(24, -23, 13, 16), 1).tint('b', rect(25, -22, 11, 14), 0.5, 1.8).line('k', circ(20, -14, 8), 0.8).line('k', circ(20, -14, 5.6), 0.5); const r = rng(6); for (let y = -18; y < 22; y += 5) { const q = []; for (let x = -38; x < 0; x += 2.3) q.push([x, y + (r() - 0.5) * 3.4]); P.line('c', smooth(q, false), 0.7); } for (let y = 2; y < 20; y += 6) P.line('c', seg(9, y, 37, y), 0.7); }
}
function key(P) {
  P.cutLine('*', seg(0, 0, 62, 0), 9).cutLine('*', circ(-11, 0, 11), 9).line('k', seg(0, 0, 62, 0), 5).line('a', seg(0, 0, 62, 0), 2.6).line('k', circ(-11, 0, 10), 6.4).line('a', circ(-11, 0, 10), 3.8).put('k', rect(46, 0, 5, 14)).put('k', rect(55, 0, 6, 17)).cut('k', rect(47, 5, 3, 3)).cut('k', rect(56.5, 6, 3, 4)); for (const x of [4, 9]) P.line('k', seg(x, -5, x, 5), 2.6);
  P.line('b', smooth([[-20, 3], [-34, 14], [-26, 26], [-40, 38]], false), 2.2).line('b', smooth([[-20, 0], [-40, 6], [-44, 22], [-56, 26]], false), 2.2);
}
function watch(P) {                                  // карманные часы на цепочке
  const q = []; for (let i = 0; i < 24; i++) { const u = i / 23; q.push([8 + 62 * u, -34 - 30 * S(u * 3.4) + u * 40]); }
  for (let i = 0; i < 23; i++) { const [x, y] = q[i], [X, Y] = q[i + 1], a = Math.atan2(Y - y, X - x); P.cutLine('*', ell((x + X) / 2, (y + Y) / 2, 2.6, 1.5, a), 2.8).line('k', ell((x + X) / 2, (y + Y) / 2, 2.6, 1.5, a), 1.1); }
  P.put('a', rect(-4, -34, 8, 8, 2)).line('k', rect(-4, -34, 8, 8, 2), 1.1).line('k', circ(0, -36, 5), 2); halo(P, circ(0, 0, 28)).fill('a', circ(0, 0, 28)).line('k', circ(0, 0, 28), 1.6).cut('*', circ(0, 0, 22.5)).line('k', circ(0, 0, 22.5), 1.1);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 ? 2.2 : 4.6; P.line('k', seg(C(a) * (20 - l), S(a) * (20 - l), C(a) * 20, S(a) * 20), i % 3 ? 1 : 2.1); } P.line('b', circ(0, 9, 4.4), 0.8).line('k', seg(0, 0, -7.5, -9), 2.2).line('k', seg(0, 0, 11, -10), 1.4).fill('b', circ(0, 0, 2)).cutLine('a', arc(0, 0, 25.4, 3.2, 4.6), 1.7);
}
function violin(P) {
  const b = smooth([[0, -46], [15, -45], [24, -34], [22, -20], [13, -10], [15, 2], [27, 14], [29, 32], [18, 46], [0, 49], [-18, 46], [-29, 32], [-27, 14], [-15, 2], [-13, -10], [-22, -20], [-24, -34], [-15, -45]]);
  halo(P, b, 4).fill('b', b).fill('a', b, 0.8).line('k', b, 2).clip(b, Q => { hatch(Q, smooth([[16, -46], [30, -34], [26, -16], [17, -6], [19, 4], [33, 14], [34, 36], [16, 52], [24, 30], [20, 14], [9, 0], [10, -12], [18, -24]]), 0.4, 2.3); Q.cutLine('ab', smooth([[-15, -39], [-19, -30], [-16, -20], [-9, -10]], false), 2.2).cutLine('ab', smooth([[-23, 20], [-24, 32], [-15, 41]], false), 2.2).line('k', smooth([[0, -42], [13, -41], [20, -33], [18, -21], [9, -10], [11, 3], [23, 15], [25, 31], [16, 42], [0, 45], [-16, 42], [-25, 31], [-23, 15], [-11, 3], [-9, -10], [-18, -21], [-20, -33], [-13, -41]]), 0.6); });
  for (const s of [-1, 1]) P.line('k', smooth([[s * 9, -4], [s * 13, -1], [s * 10, 6], [s * 13, 13], [s * 9, 16]], false), 1.8).fill('k', circ(s * 9, -4, 1.7)).fill('k', circ(s * 10, 16, 1.9));
  P.put('k', poly([-4.5, -96, 4.5, -96, 6.5, 2, -6.5, 2])).put('k', poly([-6, 24, 6, 24, 3, 46, -3, 46])).fill('a', rect(-9, 9, 18, 3)).line('k', rect(-9, 9, 18, 3), 1).put('b', smooth([[-5, -96], [-6, -112], [-3, -120], [4, -120], [6, -112], [5, -96]])).line('k', smooth([[-5, -96], [-6, -112], [-3, -120], [4, -120], [6, -112], [5, -96]]), 1.3).line('k', spiral(0, -121, 0.5, 5, 1.4), 1.3); for (const [x, y] of [[-10, -101], [10, -105], [-10, -110], [10, -114]]) P.put('k', ell(x, y, 4.4, 2)); for (let i = -1.5; i < 2; i++) P.cutLine('*', seg(i * 2.2, -96, i * 2.6, 26), 0.8);
}
function train(P, track) {                           // игрушечная дорога
  const at = (r, a) => [C(a) * r, S(a) * r]; for (let a = track[0]; a < track[1]; a += 0.055) P.cutLine('*', seg(...at(113, a), ...at(139, a)), 5.4).line('k', seg(...at(113, a), ...at(139, a)), 3.6).line('b', seg(...at(114, a), ...at(138, a)), 2);
  for (const r of [119, 133]) P.cutLine('*', arc(0, 0, r, ...track), 4.6).line('k', arc(0, 0, r, ...track), 3).cutLine('k', arc(0, 0, r, ...track), 0.9);
}
function loco(P) {
  const b = rect(-13, -36, 26, 70, 3); halo(P, b, 4).fill('b', b).line('k', b, 1.6).put('k', rect(-16, 26, 32, 7, 2)); P.put('c', rect(-15, 4, 30, 25, 2)).line('k', rect(-15, 4, 30, 25, 2), 1.4).cutLine('c', rect(-10, 9, 20, 15), 1.4); P.put('a', rect(-9, -33, 18, 37, 8)).line('k', rect(-9, -33, 18, 37, 8), 1.4).cutLine('a', seg(-4.6, -28, -4.6, 0), 2.1); for (const y of [-24, -12, 0]) P.line('k', seg(-9, y, 9, y), 1.2);
  P.put('k', circ(0, -25, 6.4)).cutLine('k', circ(0, -25, 3.6), 1.4).put('a', circ(0, -8, 4)).line('k', circ(0, -8, 4), 1.2).put('k', poly([-14, -36, 14, -36, 6, -46, -6, -46])).cutLine('k', seg(-5, -44, -9, -37), 1).cutLine('k', seg(0, -45, 0, -37), 1).cutLine('k', seg(5, -44, 9, -37), 1); for (const s of [-1, 1]) for (const y of [-26, -8, 14]) P.put('k', rect(s * 15 - 2.4, y - 6, 4.8, 12, 1.5));
}
function web(P) {
  const n = 7, q = i => { const a = 1.5 + i / (n - 1) * 1.8; return [C(a), S(a)]; }; for (let i = 0; i < n; i++) { const [c, s] = q(i); P.cutLine('*', seg(0, 0, c * 150, s * 150), 1.1); }
  for (let r = 16; r < 148; r += 13) for (let i = 0; i < n - 1; i++) { const [a, b] = q(i), [c, d] = q(i + 1), p = new Path2D(); p.moveTo(a * r, b * r); p.quadraticCurveTo((a + c) / 2 * r * 0.84, (b + d) / 2 * r * 0.84, c * r, d * r); P.cutLine('*', p, 0.9); }
}
function book(P) {                                   // раскрытая книга с бабочками
  for (const s of [-1, 1]) { const p = new Path2D(`M0 -40Q${s * 28} -52 ${s * 60} -42L${s * 60} 40Q${s * 28} 30 0 42Z`); P.cutLine('*', p, 5).cut('*', p).line('k', p, 1.3); for (let i = 1; i < 4; i++) P.line('k', new Path2D(`M${s * (60 + i * 1.6)} ${-41 + i}L${s * (60 + i * 1.6)} ${40 + i}Q${s * 28} ${31 + i} 0 ${43 + i}`), 0.6); }
  const r = rng(9); for (let y = -33; y < 30; y += 4.2) { let x = -54; while (x < -8) { const w = Math.min(3 + r() * 9, -7 - x), d = -6 * (1 - ((x + 30) / 30) ** 2) + 1; P.line('k', seg(x, y + d, x + w - 1.6, y + d), 0.9); x += w; } }
  for (const [x, y, k] of [[30, -20, 1], [30, 14, 0.8]]) P.at(x, y, k, 0.1, Q => { for (const s of [-1, 1]) Q.fill('b', smooth([[s * 1, -3], [s * 9, -13], [s * 20, -10], [s * 17, 0], [s * 3, 3]])).fill('a', smooth([[s * 1, 1], [s * 12, 3], [s * 13, 12], [s * 5, 13]])).cut('*', circ(s * 13, -7, 2.6)).fill('k', circ(s * 13, -7, 1.4)).line('k', smooth([[s * 1, -3], [s * 9, -13], [s * 20, -10], [s * 17, 0], [s * 3, 3]]), 0.8).line('k', smooth([[s * 1, 1], [s * 12, 3], [s * 13, 12], [s * 5, 13]]), 0.8).line('k', smooth([[0, -7], [s * 3, -14], [s * 7, -17]], false), 0.7); Q.fill('k', ell(0, 0, 1.6, 8)); });
  P.line('b', new Path2D('M2 -42Q6 0 2 42L6 58L1 53L-4 58Z'), 1.4);
}
function spool(P, ink = 'b') { const b = rect(-9, -8, 18, 16); P.cutLine('*', rect(-9, -14, 18, 28, 2), 3).cut('*', rect(-9, -14, 18, 28)).fill(ink, b); for (let y = -7; y < 8; y += 2) P.cutLine(ink, seg(-9, y, 9, y + 0.8), 0.6); for (const y of [-14, 8]) P.put('a', rect(-11, y, 22, 6, 1.5)).line('k', rect(-11, y, 22, 6, 1.5), 1.1); P.line('k', b, 1).line(ink, smooth([[9, 4], [22, 10], [18, 24], [34, 26], [44, 16]], false), 0.9); }
const button = (ink, r = 7, n = 4) => P => { halo(P, circ(0, 0, r), 2.4).fill(ink, circ(0, 0, r)).line('k', circ(0, 0, r), 1.1).cutLine(ink, circ(0, 0, r * 0.68), 0.8); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.78; P.cut(ink, circ(C(a) * r * 0.3, S(a) * r * 0.3, r * 0.15)).fill('k', circ(C(a) * r * 0.3, S(a) * r * 0.3, r * 0.13)); } };
function feather(P) { const s = smooth([[0, 0], [10, -9], [40, -14], [70, -6], [80, 0], [66, 6], [36, 10], [10, 6]]); halo(P, s).fill('c', s, 0.9); for (let x = 8; x < 74; x += 4) P.cutLine('c', seg(x, 0, x + 8, -14), 0.8).cutLine('c', seg(x, 0, x + 8, 12), 0.8); P.line('k', s, 0.8).cutLine('*', seg(-16, 1, 76, 0), 2.6).line('k', seg(-16, 1, 76, 0), 1.2); P.cut('*', poly([44, -16, 50, -16, 46, -3])).cut('*', poly([28, 12, 34, 12, 29, 2])); }
function suitcase(P) { const s = rect(-80, -52, 160, 104, 10); halo(P, s, 4).fill('b', s).tint('k', s, 0.2, 2.6).line('k', s, 2.2).line('k', rect(-72, -44, 144, 88, 6), 1); for (const x of [-46, 38]) P.put('a', rect(x, -52, 9, 104)).line('k', rect(x, -52, 9, 104), 1.2); for (const [x, y] of [[-80, -52], [62, -52], [-80, 34], [62, 34]]) P.put('a', rect(x, y, 18, 18, 6)).line('k', rect(x, y, 18, 18, 6), 1.2); P.line('k', arc(0, -52, 16, 3.14, 6.28), 6).line('a', arc(0, -52, 16, 3.14, 6.28), 3); P.at(0, 4, 0.7, 0.2, Q => card(Q, true)); }

export const attic = {
  boss: 'queen', paper: '#ecdcb8', inks: { a: '#d0912f', b: '#a8441f', c: '#2f4175', k: '#211a1c' }, night: [0.013, 0.012, 0.020], tile: 1 / 88, bump: 0.8, gain: 0.14,
  paint(P, v) {
    floor(P, v); P.at(372, -92, 1, 0, web); P.at(-40, 560, 1, 0, Q => train(Q, [-1.25, 0.9])); P.at(180, 300, 1, 0, rug); P.at(180, 300, 1, 0, dish);
    P.at(66, 110, 1, 0, record); P.at(300, 96, 1, 0.16, photo); P.at(318, 330, 0.92, 0.36, violin); P.at(306, 540, 1, 0.24, Q => card(Q, false)); P.at(282, 500, 1, -0.2, Q => card(Q, true));
    P.at(48, 482, 1, 0.52, loco); P.at(176, 566, 1, -0.5, key); P.at(40, 322, 1, -0.35, watch); P.at(186, 72, 1, 0.5, feather); P.at(168, -38, 0.94, -0.16, book); P.at(140, 656, 0.94, 0.12, book);
    P.at(238, 160, 1, 0.5, Q => spool(Q, 'c')); P.at(112, 428, 1, -0.4, spool); for (const [x, y, i, r, n] of [[148, 160, 'b', 7, 4], [164, 172, 'c', 5.6, 2], [246, 446, 'a', 7.6, 4], [262, 434, 'c', 6, 4], [22, 226, 'b', 6.4, 2], [336, 208, 'c', 7, 4], [216, 634, 'b', 7, 4], [330, 612, 'a', 8, 4]]) P.at(x, y, 1, x, button(i, r, n));
    P.at(-120, 210, 1, 0.2, suitcase); P.at(480, 180, 1, -0.3, suitcase); P.at(470, 430, 1, 1.2, violin); P.at(-130, 400, 1, 0.3, photo); P.at(600, 330, 1, 0, record); P.at(-270, 330, 1, 0.8, record); P.at(-240, 120, 1, 0.3, book); P.at(620, 520, 1, -0.3, book); P.at(600, 60, 1, 1.4, feather); P.at(-300, 540, 1, 0.1, suitcase);
  },
  relief(g, r) {                                     // волокна дерева
    for (let i = 0; i < 190; i++) { const x = r() * 256, w = 0.6 + r() * 2.2, v = 60 + r() * 140 | 0; g.strokeStyle = `rgba(${v},${v},${v},.7)`; g.lineWidth = w; for (const o of [-256, 0, 256]) { g.beginPath(); for (let y = -8; y <= 264; y += 8) g.lineTo(x + o + S(y / 256 * TAU + i) * 5, y); g.stroke(); } }
  },
};
