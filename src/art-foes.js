// Тени. Рисунок в трёх красках: R тело, G светлая кромка, B глаза. Тело тени радиусом 1 стоит в нуле.
// ph от 0 до 1: кадр движения. Виды с turn смотрят вверх и поворачиваются по ходу, с flip глядят вправо.
import { TAU, rng, circ, ell, poly, seg, arc, smooth, spiral, star, merge } from './art-kit.js';

const RIM = '#00ff00', INK = '#000000', EYE = '#0000ff';
const T = v => `rgb(${v},0,0)`, C = Math.cos, S = Math.sin;
export const TURN = { spider: 1, beetle: 1, moth: 1 }, FLIP = { wolf: 1, mote: 1, soot: 1, crumb: 1, jelly: 1, mask: 1, bat: 1, ball: 1, twin: 1, burr: 1 };
export const KINDS = ['mote', 'moth', 'soot', 'spider', 'beetle', 'ball', 'crumb', 'bat', 'burr', 'jelly', 'mask', 'twin', 'flake', 'wolf', 'shut', 'unknown'];
export const FRAMES = 4, SPAN = 1.95;      // в клетке атласа помещается круг радиусом SPAN тел

// Силуэт с общей кромкой: сначала кромка всех частей, потом чернота всех частей.
function sil(g, fills, limbs = [], w = 0.17) {
  g.strokeStyle = RIM; g.lineCap = g.lineJoin = 'round';
  for (const [p, t] of limbs) { g.lineWidth = t + w; g.stroke(p); }
  g.lineWidth = w; for (const p of fills) g.stroke(p);
  g.strokeStyle = g.fillStyle = INK;
  for (const [p, t] of limbs) { g.lineWidth = t; g.stroke(p); }
  for (const p of fills) g.fill(p);
}
const ln = (g, p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); };
const fl = (g, p, c) => { g.fillStyle = c; g.fill(p); };
function eye(g, x, y, r, { look = 0.34, up = 0.1, lid = 0, tilt = 0, slit = false } = {}) {
  g.save(); g.beginPath(); g.arc(x, y, r * 1.2, 0, TAU); g.fillStyle = INK; g.fill();
  fl(g, circ(x, y, r), EYE);
  fl(g, slit ? ell(x + look * r, y, r * 0.2, r * 0.74) : circ(x + look * r, y + up * r, r * 0.46), INK);
  if (!slit) fl(g, circ(x + look * r + r * 0.17, y + up * r - r * 0.2, r * 0.15), EYE);
  if (lid) { g.translate(x, y); g.rotate(tilt); g.fillStyle = INK; g.fillRect(-r * 1.4, -r * 1.5, r * 2.8, r * (0.5 + lid)); }
  g.restore();
}
// Лохматый контур: n вихров, все завиты в одну сторону
function shag(r, n, r0, r1, swirl, ph, sq = 1) {
  const p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, b = a + TAU / n * 0.5, L = r1 * (0.86 + 0.28 * r()) + S(ph * TAU + i * 1.9) * 0.05;
    const x = C(a) * r0, y = S(a) * r0 * sq;
    if (!i) p.moveTo(x, y); else p.quadraticCurveTo(C(a - TAU / n * 0.25) * r0 * 1.02, S(a - TAU / n * 0.25) * r0 * 1.02 * sq, x, y);
    if (i < n) p.quadraticCurveTo(C(a + 0.05) * (r0 + L) / 2, S(a + 0.05) * (r0 + L) / 2 * sq, C(b + swirl) * L, S(b + swirl) * L * sq);
  }
  p.closePath(); return p;
}

const ART = {
  mote(g, ph) {                                   // пылинка: лохматый клубочек на тонких ножках
    const r = rng(5), k = S(ph * TAU), legs = [];
    for (const [x, d] of [[-0.42, k], [-0.05, -k], [0.36, k]]) legs.push([smooth([[x, 0.6], [x + 0.06, 1.05], [x + d * 0.16, 1.32], [x + d * 0.16 + 0.16, 1.36]], false), 0.1]);
    sil(g, [shag(r, 15, 0.8, 1.24, 0.24, ph)], legs);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.4; ln(g, arc(C(a) * 0.36, S(a) * 0.36, 0.5, a + 0.2, a + 1.0), 0.05, T(150)); }
    eye(g, -0.2, -0.12, 0.27); eye(g, 0.42, -0.12, 0.27);
  },
  moth(g, ph) {                                   // моль: сложенные крылья с глазками на них
    const f = 0.74 + 0.26 * C(ph * TAU);
    for (const pass of [0, 1]) for (const s of [-1, 1]) {
      g.save(); g.scale(s * f, 1);
      const fore = smooth([[0.06, -0.5], [0.7, -1.25], [1.72, -1.05], [1.62, -0.35], [0.95, 0.12], [0.1, 0.1]]);
      const hind = smooth([[0.08, 0.0], [0.9, 0.05], [1.32, 0.62], [0.92, 1.28], [0.4, 1.12], [0.06, 0.4]]);
      if (!pass) { g.strokeStyle = RIM; g.lineJoin = 'round'; g.lineWidth = 0.17; g.stroke(fore); g.stroke(hind); } else {
        fl(g, hind, T(34)); fl(g, fore, T(58));
        ln(g, smooth([[0.3, -0.42], [0.9, -0.86], [1.5, -0.86]], false), 0.06, T(170)); ln(g, smooth([[0.3, -0.2], [0.9, -0.3], [1.5, -0.42]], false), 0.05, T(140));
        ln(g, smooth([[0.3, 0.3], [0.7, 0.62], [0.72, 1.0]], false), 0.05, T(120));
        fl(g, circ(1.05, -0.62, 0.24), RIM); fl(g, circ(1.05, -0.62, 0.15), INK); fl(g, circ(1.05, -0.62, 0.075), '#0000b0');
        fl(g, circ(0.84, 0.66, 0.15), RIM); fl(g, circ(0.84, 0.66, 0.085), INK);
      }
      g.restore();
    }
    const ant = []; for (const s of [-1, 1]) ant.push([smooth([[s * 0.1, -0.8], [s * 0.3, -1.3], [s * 0.72, -1.62]], false), 0.07]);
    sil(g, [ell(0, 0.18, 0.24, 0.74), circ(0, -0.62, 0.33)], ant, 0.13);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ln(g, seg(s * (0.24 + i * 0.12), -1.12 - i * 0.13, s * (0.44 + i * 0.13), -1.02 - i * 0.13), 0.05, RIM);
    for (let i = 0; i < 4; i++) ln(g, arc(0, -0.1 + i * 0.22, 0.2, 0.5, 2.6), 0.05, T(170));
    eye(g, -0.17, -0.68, 0.15, { look: 0, up: -0.2 }); eye(g, 0.17, -0.68, 0.15, { look: 0, up: -0.2 });
  },
  soot(g, ph) {                                   // сажа: тяжёлая хмурая туча
    const r = rng(11), q = [];
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, k = 0.92 + 0.1 * S(ph * TAU + i * 2.1); q.push(circ(C(a) * 0.62 * k, S(a) * 0.52 * k + 0.05, 0.42 + r() * 0.16)); }
    q.push(circ(0, 0, 0.8)); for (const [x, y, s] of [[-1.42, -0.5, 0.1], [1.4, 0.2, 0.13], [1.1, -1.05, 0.08], [-1.2, 0.95, 0.09]]) q.push(circ(x + 0.05 * S(ph * TAU + x), y + 0.06 * C(ph * TAU + y), s));
    sil(g, q);
    for (let i = 0; i < 6; i++) { const a = 0.3 + i * 0.86; ln(g, spiral(C(a) * 0.62, S(a) * 0.52 + 0.1, 0.05, 0.25, 1.1, a), 0.055, T(120)); }
    eye(g, -0.24, -0.12, 0.25, { lid: 0.36, tilt: 0.32, up: 0.3 }); eye(g, 0.42, -0.12, 0.25, { lid: 0.36, tilt: -0.32, up: 0.3 });
    ln(g, smooth([[-0.2, 0.42], [0.1, 0.32], [0.38, 0.42]], false), 0.08, T(210));
  },
  spider(g, ph) {
    const L = [];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const w = S(ph * TAU + i * Math.PI + (s > 0 ? 1.6 : 0)) * 0.15, a = -1.02 + i * 0.62 + w;
      L.push([poly([s * 0.24, -0.1 + i * 0.09, s * C(a) * 1.02, S(a) * 1.02 - 0.32 + i * 0.1, s * C(a + 0.18) * 1.62, S(a + 0.18) * 1.5 + 0.12 + i * 0.05], false), 0.1]);
    }
    sil(g, [ell(0, 0.36, 0.62, 0.72), circ(0, -0.45, 0.4)], L, 0.15);
    fl(g, poly([0, -0.1, 0.17, 0.2, 0, 0.42, -0.17, 0.2]), T(230)); fl(g, poly([0, 0.42, 0.2, 0.72, 0, 0.92, -0.2, 0.72]), T(230));
    ln(g, seg(-0.44, 0.24, -0.26, 0.4, -0.46, 0.56), 0.06, T(150)); ln(g, seg(0.44, 0.24, 0.26, 0.4, 0.46, 0.56), 0.06, T(150));
    eye(g, -0.16, -0.54, 0.155, { look: 0, up: -0.25 }); eye(g, 0.16, -0.54, 0.155, { look: 0, up: -0.25 });
    for (const s of [-1, 1]) { fl(g, circ(s * 0.34, -0.36, 0.06), EYE); fl(g, circ(s * 0.1, -0.76, 0.05), EYE); }
  },
  beetle(g, ph) {                                 // жук: броня с бликом, рога
    const k = S(ph * TAU) * 0.12, L = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const d = (i % 2 ? k : -k) * s; L.push([poly([s * 0.6, -0.3 + i * 0.44, s * 1.16, -0.46 + i * 0.52 + d, s * 1.4, -0.1 + i * 0.52 + d], false), 0.13]); }
    for (const s of [-1, 1]) L.push([smooth([[s * 0.2, -1.0], [s * 0.62, -1.3], [s * 0.46, -1.72], [s * 0.14, -1.66]], false), 0.15]);
    sil(g, [ell(0, 0.22, 0.92, 1.06), ell(0, -0.78, 0.5, 0.36)], L, 0.2);
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1);
      fl(g, smooth([[0.08, -0.5], [0.5, -0.62], [0.82, -0.1], [0.78, 0.55], [0.4, 1.08], [0.08, 1.12]]), 'rgb(150,40,0)');
      fl(g, smooth([[0.52, -0.42], [0.68, -0.12], [0.66, 0.4], [0.56, 0.2], [0.44, -0.26]]), 'rgb(255,190,0)');
      ln(g, smooth([[0.26, -0.42], [0.36, 0.2], [0.24, 0.92]], false), 0.06, INK); ln(g, smooth([[0.6, 0.62], [0.44, 0.86]], false), 0.07, 'rgb(255,120,0)');
      g.restore();
    }
    ln(g, seg(0, -0.54, 0, 1.2), 0.09, INK); ln(g, arc(0, -0.2, 0.62, -2.5, -0.64), 0.09, INK);
    eye(g, -0.27, -0.86, 0.13, { look: 0, up: -0.2 }); eye(g, 0.27, -0.86, 0.13, { look: 0, up: -0.2 });
  },
  ball(g, ph) {                                   // клубок со спицами: сгорит и рассыплется на крошки
    const k = S(ph * TAU) * 0.05;
    sil(g, [circ(0, 0, 1), circ(-1.2, -1.24, 0.13), circ(1.26, -1.2, 0.13)], [[seg(-1.2, -1.24, 0.96 + k, 1.1), 0.12], [seg(1.26, -1.2, -0.9 - k, 1.12), 0.12], [smooth([[0.6, 0.8], [1.15, 1.05], [1.05, 1.5], [1.5, 1.36 + k], [1.72, 1.6]], false), 0.1]]);
    g.save(); g.clip(circ(0, 0, 0.93));
    for (let i = -3; i < 4; i++) {
      ln(g, arc(-1.5, i * 0.3, 1.75, -0.7, 0.7), 0.07, T(120)); ln(g, arc(1.2, 1.3 + i * 0.26, 1.7, 3.1, 4.6), 0.08, T(190));
    }
    ln(g, arc(0.3, -1.6, 1.4, 0.5, 2.7), 0.1, T(235)); ln(g, arc(0.3, -1.6, 1.62, 0.5, 2.7), 0.07, T(150));
    g.restore();
    fl(g, ell(0.12, -0.05, 0.68, 0.36), INK);
    eye(g, -0.16, -0.05, 0.23); eye(g, 0.42, -0.05, 0.23);
  },
  crumb(g, ph) {                                  // обрывок нитки с одним глазом
    const k = S(ph * TAU) * 0.18;
    sil(g, [circ(0, -0.1, 0.72)], [[smooth([[-0.4, 0.3], [-0.9, 0.75], [-0.5, 1.2 + k], [0.05, 0.98], [0.4, 1.32 - k], [0.95, 1.1]], false), 0.2]], 0.2);
    ln(g, arc(0, -0.1, 0.56, 1.0, 3.6), 0.09, T(200)); eye(g, 0.12, -0.16, 0.36);
  },
  bat(g, ph) {
    const u = C(ph * TAU), P = s => { const t = -0.5 * u; return smooth([[s * 0.2, -0.2], [s * 0.7, -0.5 + t * 0.5], [s * 1.3, -0.7 + t], [s * 1.85, -0.2 + t * 1.3], [s * 1.5, 0.05 + t], [s * 1.42, 0.42 + t * 0.7], [s * 1.02, 0.16 + t * 0.5], [s * 0.86, 0.62 + t * 0.3], [s * 0.5, 0.3], [s * 0.2, 0.52]]); };
    sil(g, [P(-1), P(1), ell(0, 0.08, 0.5, 0.64), poly([-0.42, -0.25, -0.44, -0.98, -0.06, -0.5]), poly([0.42, -0.25, 0.44, -0.98, 0.06, -0.5])]);
    for (const s of [-1, 1]) { const t = -0.5 * u; ln(g, smooth([[s * 0.4, -0.15], [s * 1.0, -0.4 + t * 0.7], [s * 1.7, -0.2 + t * 1.2]], false), 0.06, T(190)); ln(g, seg(s * 1.0, -0.38 + t * 0.7, s * 1.02, 0.1 + t * 0.5), 0.05, T(150)); ln(g, seg(s * 1.36, -0.36 + t, s * 1.42, 0.3 + t * 0.7), 0.05, T(150)); fl(g, poly([s * 0.36, -0.42, s * 0.38, -0.8, s * 0.18, -0.52]), T(170)); }
    eye(g, -0.19, -0.08, 0.18, { up: 0 }); eye(g, 0.23, -0.08, 0.18, { up: 0 });
    fl(g, poly([-0.12, 0.26, -0.02, 0.26, -0.07, 0.44]), RIM); fl(g, poly([0.1, 0.26, 0.2, 0.26, 0.15, 0.44]), RIM);
  },
  burr(g, ph) {                                   // репей: крючья во все стороны
    const L = [], a0 = ph * TAU / 13;
    for (let i = 0; i < 13; i++) { const a = a0 + i / 13 * TAU, b = a + 0.3; L.push([smooth([[C(a) * 0.6, S(a) * 0.6], [C(a) * 1.2, S(a) * 1.2], [C(b) * 1.62, S(b) * 1.62], [C(b + 0.16) * 1.4, S(b + 0.16) * 1.4]], false), 0.13]); }
    sil(g, [circ(0, 0, 0.86)], L, 0.15);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ln(g, seg(C(a) * 0.56, S(a) * 0.56, C(a + 0.16) * 0.76, S(a + 0.16) * 0.76), 0.08, T(220)); }
    eye(g, -0.22, -0.02, 0.24, { lid: 0.3, tilt: 0.42 }); eye(g, 0.32, -0.02, 0.24, { lid: 0.3, tilt: -0.42 });
  },
  jelly(g, ph) {
    const k = S(ph * TAU), w = 1 + k * 0.07, L = [];
    for (let i = 0; i < 5; i++) { const x = -0.62 + i * 0.31, q = []; for (let j = 0; j < 5; j++) q.push([x + S(ph * TAU + j * 1.35 + i * 0.8) * 0.13 * j * 0.55, 0.25 + j * (0.33 + 0.045 * (i % 2))]); L.push([smooth(q, false), i % 2 ? 0.12 : 0.17]); }
    const dome = smooth([[-1.06 * w, 0.34], [-1.12 * w, -0.35], [-0.55, -1.12 / w], [0.55, -1.12 / w], [1.12 * w, -0.35], [1.06 * w, 0.34], [0.72, 0.18], [0.36, 0.42], [0, 0.2], [-0.36, 0.42], [-0.72, 0.18]]);
    sil(g, [dome], L);
    g.save(); g.clip(dome); ln(g, ell(0, 0.1, 0.8 * w, 1.0), 0.07, T(140)); for (const x of [-0.42, 0, 0.42]) ln(g, ell(x, -0.7, 0.16, 0.12), 0.07, T(220)); g.restore();
    fl(g, ell(-0.66, -0.52, 0.1, 0.2, 0.6), RIM);
    eye(g, -0.26, -0.18, 0.22); eye(g, 0.36, -0.18, 0.22);
  },
  mask(g, ph) {                                   // маска: половина смеётся, половина плачет
    const k = S(ph * TAU) * 0.12;
    const face = smooth([[-0.95, -0.86], [0, -0.72], [0.95, -0.86], [1.02, 0.1], [0.52, 0.95], [0, 1.22], [-0.52, 0.95], [-1.02, 0.1]]);
    sil(g, [face], [[smooth([[-0.9, -0.4], [-1.35, -0.2 + k], [-1.4, 0.4 - k], [-1.72, 0.8 + k]], false), 0.15], [smooth([[0.9, -0.4], [1.35, -0.2 - k], [1.4, 0.4 + k], [1.72, 0.8 - k]], false), 0.15]]);
    g.save(); g.clip(face); g.fillStyle = 'rgb(190,46,0)'; g.fillRect(-1.2, -1.2, 1.2, 2.6); g.restore();
    for (const s of [-1, 1]) {
      const c = s < 0 ? INK : 'rgb(210,50,0)';
      ln(g, smooth(s < 0 ? [[-0.72, -0.5], [-0.44, -0.7], [-0.14, -0.5]] : [[0.14, -0.62], [0.44, -0.58], [0.74, -0.36]], false), 0.1, c);
      const e = s < 0 ? smooth([[-0.78, -0.06], [-0.44, -0.44], [-0.1, -0.06], [-0.44, -0.2]]) : smooth([[0.1, -0.3], [0.44, -0.22], [0.78, -0.02], [0.44, 0.12]]);
      ln(g, e, 0.12, INK); fl(g, e, EYE);
      ln(g, smooth(s < 0 ? [[-0.62, 0.32], [-0.36, 0.66], [0, 0.66]] : [[0, 0.62], [0.3, 0.52], [0.52, 0.78]], false), 0.17, c);
    }
    fl(g, poly([0.44, 0.16, 0.54, 0.36, 0.44, 0.44, 0.34, 0.36]), EYE); fl(g, poly([-0.6, -0.86, -0.5, -0.76, -0.6, -0.66, -0.7, -0.76]), INK);
  },
  twin(g, ph) {                                   // близнецы на одной нитке
    const k = S(ph * TAU) * 0.16, r = rng(3);
    const A = [-0.62, -0.18 - k], B = [0.62, 0.18 + k], q = [];
    for (const [x, y] of [A, B]) { const p = shag(r, 9, 0.56, 0.86, 0.2, ph); const t = new Path2D(); t.addPath(p, new DOMMatrix().translate(x, y)); q.push(t); }
    sil(g, q, [[smooth([[A[0], A[1] + 0.5], [-0.2, 0.95], [0.2, 0.95], [B[0], B[1] + 0.4]], false), 0.12]]);
    eye(g, A[0] + 0.06, A[1], 0.3); eye(g, B[0] + 0.06, B[1], 0.3);
    ln(g, arc(A[0], A[1], 0.47, 1, 2.4), 0.07, T(190)); ln(g, arc(B[0], B[1], 0.47, 0.7, 2.1), 0.07, T(190));
  },
  flake(g, ph) {                                  // снежинка: шесть острых лучей и один глаз
    const L = [], a0 = ph * TAU / 6;
    for (let i = 0; i < 6; i++) {
      const a = a0 + i * TAU / 6, c = C(a), s = S(a), at = (d, o) => [c * d - s * o, s * d + c * o];
      L.push([seg(0, 0, ...at(1.62, 0)), 0.17]);
      for (const [d, l] of [[0.86, 0.4], [1.2, 0.3]]) L.push([seg(...at(d + l * 0.7, -l), ...at(d, 0), ...at(d + l * 0.7, l)), 0.13]);
    }
    sil(g, [star(0, 0, 6, 0.98, 0.72, a0 + TAU / 12)], L, 0.17);
    ln(g, star(0, 0, 6, 0.74, 0.58, a0 + TAU / 12), 0.06, T(230)); eye(g, 0, 0, 0.4, { look: 0.24, up: 0 });
  },
  wolf(g, ph) {                                   // волк в беге
    const a = S(ph * TAU), b = C(ph * TAU), up = -0.06 * b, L = [];
    const leg = (x, y, f, k) => L.push([smooth([[x, y], [x + f * 0.25, y + 0.42], [x + f * 0.62 - 0.1, y + 0.62 + k], [x + f * 0.95, y + 0.86 + k * 1.4]], false), 0.17]);
    leg(-0.72, 0.1 + up, a, -0.1 * b); leg(-0.56, 0.16 + up, -a * 0.8, 0.08 * b); leg(0.44, 0.2 + up, -a, 0.08 * b); leg(0.6, 0.12 + up, a * 0.8, -0.1 * b);
    const body = smooth([[-1.0, -0.3], [-0.4, -0.46], [0.3, -0.6], [0.72, -0.72], [0.9, -0.2], [0.62, 0.32], [0.1, 0.22], [-0.5, 0.18], [-0.98, 0.34]]);
    const head = poly([0.5, -0.7, 0.66, -1.24, 0.86, -0.94, 1.02, -1.28, 1.12, -0.82, 1.78, -0.42, 1.74, -0.26, 1.34, -0.24, 1.66, -0.08, 1.56, 0.04, 1.02, 0.02, 0.62, -0.06]);
    const tail = smooth([[-0.86, -0.3], [-1.3, -0.62 + a * 0.12], [-1.82, -0.5 + a * 0.3], [-1.5, -0.2 + a * 0.16], [-0.96, 0.06]]);
    g.save(); g.translate(0, up); sil(g, [body, head, tail], L);
    for (let i = 0; i < 5; i++) ln(g, seg(-0.7 + i * 0.3, -0.28 - i * 0.04, -0.5 + i * 0.3, -0.08 - i * 0.02), 0.07, T(170));
    for (let i = 0; i < 3; i++) ln(g, seg(0.52 + i * 0.05, -0.5 + i * 0.2, 0.74, -0.34 + i * 0.2), 0.07, T(210));
    fl(g, poly([0.96, -0.76, 1.3, -0.56, 1.02, -0.52]), EYE); fl(g, circ(1.12, -0.6, 0.045), INK);
    for (const x of [1.4, 1.54]) fl(g, poly([x, -0.27, x + 0.09, -0.27, x + 0.04, -0.13]), RIM);
    g.restore();
  },
  shut(g) {                                       // закрытая маска: гладкий фарфор, глаза сомкнуты
    const face = smooth([[-0.95, -0.86], [0, -0.72], [0.95, -0.86], [1.02, 0.1], [0.52, 0.95], [0, 1.22], [-0.52, 0.95], [-1.02, 0.1]]);
    sil(g, [face], [], 0.24); fl(g, face, 'rgb(200,60,0)');
    g.save(); g.clip(face); fl(g, smooth([[-0.9, -0.7], [-0.55, -0.66], [-0.66, 0.1], [-0.4, 0.8], [-0.9, 0.4]]), 'rgb(255,190,0)'); g.restore();
    for (const s of [-1, 1]) { ln(g, smooth([[s * 0.16, -0.12], [s * 0.44, 0.06], [s * 0.74, -0.12]], false), 0.12, INK); for (let i = 0; i < 3; i++) ln(g, seg(s * (0.26 + i * 0.18), 0.0, s * (0.24 + i * 0.22), 0.16), 0.06, INK); }
    ln(g, seg(-0.3, 0.6, 0.3, 0.6), 0.14, INK);
    for (const [x, y] of [[-0.72, 0.36], [0.72, 0.36], [0, -0.5]]) fl(g, circ(x, y, 0.09), INK);
  },
  unknown(g, ph) {                                // запасная тень: капюшон с глазами
    const k = S(ph * TAU) * 0.07;
    sil(g, [smooth([[-0.95, 1.1 + k], [-1.0, 0], [-0.6, -0.95], [0, -1.3], [0.6, -0.95], [1.0, 0], [0.95, 1.1 - k], [0.55, 0.82 + k], [0.2, 1.16 - k], [-0.2, 0.84 + k], [-0.55, 1.16]])]);
    ln(g, smooth([[-0.7, 0.4], [-0.72, -0.2], [-0.4, -0.76]], false), 0.07, T(180)); eye(g, -0.24, -0.2, 0.24); eye(g, 0.34, -0.2, 0.24);
  },
};
export function drawFoe(g, kind, ph) { (ART[kind] || ART.unknown)(g, ph); }

// Метка должника: рога и оскал с воском на зубах. Рисуется поверх любой тени.
export function drawDebt(g) {
  g.lineJoin = 'round';
  for (const s of [-1, 1]) { const h = smooth([[s * 0.3, -0.86], [s * 0.62, -1.02], [s * 0.86, -1.5], [s * 0.78, -1.84], [s * 0.42, -1.36], [s * 0.16, -1.02]]); ln(g, h, 0.2, INK); fl(g, h, RIM); }
  const m = poly([-0.62, 0.3, 0.62, 0.3, 0.5, 0.74, -0.5, 0.74]); ln(g, m, 0.24, INK); fl(g, m, INK);
  for (let i = 0; i < 5; i++) { const x = -0.58 + i * 0.232; fl(g, poly([x, 0.3, x + 0.232, 0.3, x + 0.116, 0.56]), RIM); if (i < 4) fl(g, poly([x + 0.116, 0.74, x + 0.348, 0.74, x + 0.232, 0.5]), RIM); }
}

// Корона вожака.
export function drawLead(g) {
  const c = poly([-0.62, -0.74, -0.78, -1.52, -0.36, -1.14, 0, -1.74, 0.36, -1.14, 0.78, -1.52, 0.62, -0.74]);
  ln(g, c, 0.26, INK); fl(g, c, RIM); fl(g, poly([-0.6, -0.92, 0.6, -0.92, 0.62, -0.74, -0.62, -0.74]), T(255)); for (const x of [-0.3, 0, 0.3]) fl(g, circ(x, -1.02, 0.075), T(255));
}
