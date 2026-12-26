// Море: палуба баркаса сверху, вокруг чешуя волн. Свеча стоит на розе ветров.
import { circ, ell, rect, poly, seg, arc, smooth, star, spiral, blob, rng, TAU, relief } from './art-kit.js';
import { hatch, leaf, saucer } from './art-kitchen.js';

const C = Math.cos, S = Math.sin;
const halo = (P, s, w = 3) => P.cutLine('*', s, w).cut('*', s);
// Полуширина палубы на высоте y: острый нос сверху, широкая корма снизу
const half = y => { const u = (y + 84) / 760; return u <= 0 ? 0 : 142 * Math.pow(Math.min(1, u * 2.1), 0.56) * (1 - 0.26 * Math.max(0, (u - 0.55) / 0.45) ** 2); };
const hullPath = (k, y1 = 676) => { const q = []; for (let i = 0; i <= 44; i++) { const y = -84 + (y1 + 84) * (i / 44) ** 1.35; q.push([half(y) * k, y]); } const p = new Path2D(); p.moveTo(180, -84); for (const [x, y] of q) p.lineTo(180 + x, y); p.quadraticCurveTo(180, y1 + 26 * k, 180 - q[44][0], y1); for (const [x, y] of q.reverse()) p.lineTo(180 - x, y); p.closePath(); return p; };

function water(P, v) {
  const all = rect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0), R = 24; P.fill('b', all).fill('a', all, 0.30);
  for (let j = Math.floor(v.y0 / 12) - 1; j * 12 < v.y1 + 24; j++) for (let i = Math.floor(v.x0 / 48) - 1; i * 48 < v.x1 + 48; i++) {
    const x = i * 48 + (j & 1 ? 24 : 0), y = j * 12, d = Math.abs(x - 180); if (d < half(y) - 30) continue;
    const s = new Path2D(); s.arc(x, y + 12, R, Math.PI, TAU); s.closePath(); P.cut('*', s).fill('b', s).fill('a', s, (i * 5 + j * 3) % 7 < 2 ? 0.75 : 0.28); for (const [r, w] of [[22.6, 1.6], [17, 1.2], [11.5, 1.2], [6, 1.2]]) P.cutLine('*', arc(x, y + 12, r, Math.PI, TAU), w); P.line('a', arc(x, y + 12, R, Math.PI, TAU), 1.1);
  }
}
function hull(P) {
  P.cutLine('*', hullPath(1), 34); P.line('a', hullPath(1), 27).line('k', hullPath(1), 28.6, 0.2); const deck = hullPath(0.93); P.cut('*', deck).fill('c', deck, 0.10).tint('c', deck, 0.13, 2.6);
  P.clip(deck, Q => {
    for (let k = -7; k < 8; k++) { const q = []; for (let y = -84; y < 700; y += 16) q.push([180 + half(y) * 0.93 * k / 7.6 + k * 1.2, y]); Q.line('k', smooth(q, false), 1.3); for (let n = 0; n < 5; n++) { const y = -20 + ((k * 7 + 70) % 5) * 29 + n * 152, x = 180 + half(y) * 0.93 * (k + 0.5) / 7.6 + k * 1.2, w = half(y) * 0.93 / 7.6; Q.line('k', seg(x - w / 2, y, x + w / 2, y), 1.1); for (const s of [-5, 5]) Q.fill('k', circ(x - w * 0.24, y + s, 1.1)).fill('k', circ(x + w * 0.24, y + s, 1.1)); } }
    const r = rng(17); for (let i = 0; i < 150; i++) { const k = r() * 14 - 7, y = -60 + r() * 740, q = []; for (let j = 0; j < 5; j++) q.push([180 + half(y + j * 11) * 0.93 * k / 7.6 + S(j + i) * 0.8, y + j * 11]); Q.line(r() < 0.5 ? 'c' : 'a', smooth(q, false), 0.7, 0.6); }
  });
  P.line('k', hullPath(0.93), 1.6).line('k', hullPath(1.045), 1.8); P.each(['a'], g => { g.globalCompositeOperation = 'destination-out'; g.setLineDash([0.1, 15]); g.lineWidth = 5.4; g.stroke(hullPath(0.985)); g.setLineDash([]); g.globalCompositeOperation = 'source-over'; }); P.line('c', hullPath(1.018), 2.6);
}
function rose(P) {                                   // роза ветров
  halo(P, circ(0, 0, 97), 2).line('k', circ(0, 0, 96), 1.6).line('a', circ(0, 0, 90), 7).line('k', circ(0, 0, 85.4), 0.9); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; P.cutLine('*', seg(C(a) * 87.6, S(a) * 87.6, C(a) * (i % 6 ? 90 : 92.6), S(a) * (i % 6 ? 90 : 92.6)), i % 6 ? 1 : 2.2); }
  P.fill('b', circ(0, 0, 84), 0.42).line('b', circ(0, 0, 66), 1.2); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; P.line('a', seg(C(a) * 48, S(a) * 48, C(a) * 84, S(a) * 84), 0.5); }
  const ray = (a, R, r, w, i1, i2) => { const p = [C(a) * R, S(a) * R], l = [C(a - w) * r, S(a - w) * r], m = [C(a + w) * r, S(a + w) * r]; P.cut('*', poly([0, 0, ...l, ...p, ...m])).fill(i1, poly([0, 0, ...l, ...p])).fill(i2, poly([0, 0, ...p, ...m])).line('k', poly([0, 0, ...l, ...p, ...m]), 1); };
  for (let i = 0; i < 8; i++) ray((i + 0.5) / 8 * TAU, 74, 46, 0.18, 'b', ''); for (let i = 0; i < 4; i++) ray((i + 0.5) / 4 * TAU, 80, 46, 0.26, 'a', ''); for (let i = 0; i < 4; i++) ray(i / 4 * TAU - Math.PI / 2, 97, 46, 0.32, 'c', '');
  P.at(0, -104, 1, 0, Q => { const f = smooth([[0, -11], [4, -4], [3, 1], [9, -3], [9, 4], [3, 5], [3, 8], [-3, 8], [-3, 5], [-9, 4], [-9, -3], [-3, 1], [-4, -4]]); halo(Q, f, 3).fill('c', f).line('k', f, 1); });
}
function coil(P) { for (let r = 31; r > 6; r -= 6.2) { P.cutLine('*', circ(0, 0, r), 7.4).line('c', circ(0, 0, r), 5.4, 0.55).line('k', circ(0, 0, r + 2.8), 1).line('k', circ(0, 0, r - 2.8), 1); const n = Math.round(r * 1.1); for (let i = 0; i < n; i++) { const a = i / n * TAU; P.line('k', seg(C(a) * (r - 2.6), S(a) * (r - 2.6), C(a + 2.6 / r) * (r + 2.6), S(a + 2.6 / r) * (r + 2.6)), 0.8); } } const t = smooth([[28, 12], [40, 28], [30, 44], [44, 58]], false); P.cutLine('*', t, 8).line('k', t, 6.6).cutLine('k', t, 4.6).line('c', t, 4.6, 0.55); }
function buoy(P) { halo(P, circ(0, 0, 37), 4); P.cut('*', circ(0, 0, 37)); for (let i = 0; i < 4; i++) P.line('c', arc(0, 0, 27, i * TAU / 4 + 0.1, i * TAU / 4 + 1.0), 18); P.line('k', circ(0, 0, 36.5), 1.6).line('k', circ(0, 0, 17.5), 1.6).cutLine('c', arc(0, 0, 32, 3.3, 4.5), 2); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 1.33; P.line('k', seg(C(a) * 17, S(a) * 17, C(a) * 37, S(a) * 37), 3.4).cutLine('k', seg(C(a) * 17, S(a) * 17, C(a) * 37, S(a) * 37), 1.6); const b = a + TAU / 8; P.line('k', new Path2D(`M${C(a) * 38} ${S(a) * 38}Q${C(b) * 49} ${S(b) * 49} ${C(a + TAU / 4) * 38} ${S(a + TAU / 4) * 38}`), 1.6); } P.fill('b', circ(0, 0, 0.1)); }
function anchor(P) {
  const sh = (i, w) => P.line(i, seg(0, -34, 0, 34), w).line(i, seg(-15, -24, 15, -24), w).line(i, arc(0, 8, 28, 0.35, 2.8), w).line(i, circ(0, -41, 6), w * 0.72); P.each(Object.keys(P.g), g => { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 11; for (const p of [seg(0, -34, 0, 34), seg(-15, -24, 15, -24), arc(0, 8, 28, 0.35, 2.8), circ(0, -41, 6)]) g.stroke(p); g.globalCompositeOperation = 'source-over'; }); sh('k', 7.4); P.each(['k'], g => { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 4.8; for (const p of [seg(0, -34, 0, 34), seg(-15, -24, 15, -24), arc(0, 8, 28, 0.35, 2.8)]) g.stroke(p); g.lineWidth = 2.6; g.stroke(circ(0, -41, 6)); g.globalCompositeOperation = 'source-over'; }); sh('a', 4.8);
  for (const s of [-1, 1]) { const h = poly([s * 31, 4, s * 33, 24, s * 16, 18]); P.put('a', h).line('k', h, 1.4); } P.cutLine('a', seg(-1.4, -30, -1.4, 26), 1);
}
function grate(P) { const s = rect(-34, -30, 68, 60, 3); halo(P, s, 4).fill('a', s).line('k', s, 2); for (let y = -23; y < 25; y += 11.4) for (let x = -27; x < 26; x += 11) P.cut('a', rect(x, y, 7.6, 8, 1)).fill('k', rect(x, y, 7.6, 8, 1)); for (const [x, y] of [[-30.5, -26.5], [30.5, -26.5], [-30.5, 26.5], [30.5, 26.5]]) P.cut('a', circ(x, y, 1.5)); }
function chart(P) {                                  // карта с крестом и подзорная труба
  const s = smooth([[-54, -34], [-20, -38], [24, -33], [55, -37], [52, 0], [56, 33], [18, 37], [-22, 33], [-56, 37], [-52, 2]]); halo(P, s, 3).tint('b', s, 0.13, 2.4).line('k', s, 1.3); P.line('b', seg(-18, -36, -17, 34), 0.7).line('b', seg(19, -34, 19, 36), 0.7);
  const i1 = blob(rng(4), -28, -8, 14, 0.3, 11), i2 = blob(rng(7), 30, 12, 17, 0.32, 12); for (const i of [i1, i2]) P.cut('b', i).tint('c', i, 0.42, 2).line('k', i, 1.1); P.dash('c', smooth([[-16, 0], [-6, 16], [6, -14], [26, -8], [32, 8]], false), 1.6, [4, 3.4]).line('c', seg(28, 6, 37, 15), 2.6).line('c', seg(37, 6, 28, 15), 2.6); P.at(-34, 22, 0.13, 0, Q => { for (let i = 0; i < 8; i++) Q.fill('k', poly([0, 0, C(i * TAU / 8 - 0.2) * 20, S(i * TAU / 8 - 0.2) * 20, C(i * TAU / 8) * (i % 2 ? 46 : 74), S(i * TAU / 8) * (i % 2 ? 46 : 74), C(i * TAU / 8 + 0.2) * 20, S(i * TAU / 8 + 0.2) * 20])); });
  P.at(10, 44, 1, -0.24, Q => { for (const [x, w, h, i] of [[-48, 40, 7, 'b'], [-10, 34, 9.4, 'a'], [22, 30, 12, 'c']]) { const b = rect(x, -h / 2, w, h, 1.4); halo(Q, b, 3).fill(i, b).line('k', b, 1.2).cutLine(i, seg(x + 3, -h / 4, x + w - 3, -h / 4), 1.2); } Q.put('', ell(52, 0, 2.6, 6)).line('k', ell(52, 0, 2.6, 6), 1.2); });
}
function barrel(P) { halo(P, circ(0, 0, 30), 4).fill('c', circ(0, 0, 30), 0.62).line('k', circ(0, 0, 30), 1.6).line('a', circ(0, 0, 26.6), 4.6).cut('*', circ(0, 0, 23.4)).fill('c', circ(0, 0, 23.4), 0.4).line('k', circ(0, 0, 23.4), 1.2); P.clip(circ(0, 0, 23), Q => { for (let x = -16; x < 20; x += 8) Q.line('k', seg(x, -24, x, 24), 1.2); hatch(Q, circ(14, 14, 22), 0.28, 2.3); Q.put('k', circ(4, -3, 3.4)); }); }
const starfish = ink => P => { const q = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.57, r = i % 2 ? 6.4 : 18; if (i % 2) q.push([C(a) * r, S(a) * r]); else for (const d of [-0.13, 0.13]) q.push([C(a + d) * r, S(a + d) * r]); } const s = smooth(q); halo(P, s, 3).fill(ink, s).line('k', s, 1.1); for (let i = 0; i < 5; i++) for (let r = 0; r < 14; r += 3.4) { const a = i / 5 * TAU - 1.57; P.cut(ink, circ(C(a) * r, S(a) * r, 0.95)); } };
export const fish = (ink, belly) => P => { const s = smooth([[-24, 0], [-16, -8], [0, -11], [14, -6], [21, -1], [32, -10], [29, 0], [32, 10], [21, 2], [14, 7], [0, 10], [-16, 7]]); halo(P, s, 3).fill(ink, s).line('k', s, 1.2).clip(s, Q => { Q.cut(ink, ell(-4, 9, 20, 5)); if (belly) Q.tint(belly, ell(-4, 8, 20, 5), 0.4, 1.8); for (let x = -8; x < 18; x += 5) for (let y = -8; y < 6; y += 4) Q.cutLine(ink, arc(x + (y % 8 ? 2.5 : 0), y, 2.6, -1.2, 1.2), 0.8); }); P.line('k', arc(-16, 0, 7, -0.9, 0.9), 1).cut('*', circ(-18, -2, 2.3)).fill('k', circ(-18, -2, 1.2)).fill(ink, poly([-2, -10, 6, -17, 10, -8])); };
function net(P) { const s = smooth([[-58, -30], [0, -44], [50, -30], [62, 14], [34, 44], [-24, 40], [-60, 18]]); P.clip(s, Q => { for (let i = -9; i < 10; i++) for (const a of [0.7, 2.44]) Q.cutLine('*', smooth([[C(a) * -90 - S(a) * i * 12, S(a) * -90 + C(a) * i * 12], [-S(a) * i * 12.6, C(a) * i * 12.6 + 4], [C(a) * 90 - S(a) * i * 12, S(a) * 90 + C(a) * i * 12]], false), 2.6).line('k', smooth([[C(a) * -90 - S(a) * i * 12, S(a) * -90 + C(a) * i * 12], [-S(a) * i * 12.6, C(a) * i * 12.6 + 4], [C(a) * 90 - S(a) * i * 12, S(a) * 90 + C(a) * i * 12]], false), 1.1); }).line('k', s, 2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = C(a) * 60, y = S(a) * 41; halo(P, circ(x, y, 5), 2).fill('c', circ(x, y, 5)).line('k', circ(x, y, 5), 1); } P.at(-16, -6, 1, 0.3, fish('a', 'c')); P.at(20, 16, 0.86, 2.6, fish('b', 'a')); P.at(16, -20, 0.7, 0.4, starfish('c')); }
function tail(P) {                                   // хвост кита
  const s = smooth([[0, 54], [-12, 40], [-13, 12], [-20, -6], [-46, -12], [-66, -34], [-60, -42], [-34, -38], [-10, -28], [0, -16], [10, -28], [34, -38], [60, -42], [66, -34], [46, -12], [20, -6], [13, 12], [12, 40]]); halo(P, s, 5).fill('a', s).line('k', s, 1.8).clip(s, Q => { hatch(Q, rect(2, -60, 70, 120), 0.32, 2.6); Q.cutLine('a', smooth([[-52, -34], [-24, -24], [-8, -8]], false), 1.6); }); for (const [x, r] of [[-20, 12], [14, 15], [36, 9], [-40, 8]]) P.cutLine('*', arc(x, 54, r, 3.3, 6.1), 3);
}
function bottle(P) { const s = smooth([[-24, -8], [8, -9], [16, -4], [28, -3.6], [28, 3.6], [16, 4], [8, 9], [-24, 8]]); halo(P, s, 3).fill('b', s, 0.7).line('k', s, 1.3).put('', rect(-17, -5, 21, 10, 3)).line('k', rect(-17, -5, 21, 10, 3), 0.8).line('c', circ(4, 0, 4.4), 1.4).put('c', rect(27, -4, 7, 8, 1)).line('k', rect(27, -4, 7, 8, 1), 1); }

export const sea = {
  boss: 'angler', paper: '#f1e7cf', inks: { a: '#214a78', b: '#57aeb0', c: '#e2512d', k: '#14202e' }, night: [0.008, 0.014, 0.026], tile: 1 / 110, bump: 0.75, haze: 0.07,
  paint(P, v) {
    water(P, v); hull(P); P.at(180, 300, 1, 0, rose); P.at(180, 300, 1, 0, Q => saucer(Q, 'a', 'c'));
    P.at(104, 120, 1, -0.5, anchor); P.at(232, 74, 1, 0.12, grate); P.at(270, 176, 0.84, 0.24, chart); P.at(82, 446, 1, 0, coil); P.at(284, 462, 1, 0.3, buoy); P.at(140, 590, 1, -0.1, net); P.at(262, 594, 1, 0, barrel); P.at(240, 546, 0.8, 0, barrel);
    P.at(180, 16, 1, 0.3, starfish('c')); P.at(82, 214, 0.7, 1, starfish('b')); P.at(292, 386, 0.62, 0.4, starfish('c')); P.at(180, 474, 0.9, -0.3, fish('c', 'a'));
    P.at(26, 40, 1, 0.6, fish('a', 'c')); P.at(332, 24, 1, 2.4, fish('c', 'k')); P.at(18, 604, 0.8, -1.2, fish('c', 'k')); P.at(338, 640, 1, 0.6, bottle); P.at(60, -52, 1, -0.4, bottle); P.at(296, -50, 0.62, 0.2, tail);
    P.at(-110, 160, 1.3, -0.1, tail); P.at(490, 420, 1.4, 0.15, tail); P.at(-90, 470, 1.4, 0.3, fish('c', 'k')); P.at(470, 130, 1.4, 2.9, fish('a', 'c')); P.at(-240, 330, 1.6, 0, fish('a', 'c')); P.at(620, 260, 1.4, 0.4, bottle); P.at(620, 540, 1.5, 0.5, fish('c', 'k')); P.at(-230, 80, 1.3, 0.8, bottle);
  },
  relief(g, r) { relief(g, r, [[26, 3, 0.35], [64, 5, 0.40], [128, 9, 0.25]]); },   // волокна палубы
};
