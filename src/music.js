// Ноты и тембры. Здесь только счёт отсчётов, без WebAudio: темы шести миров, двенадцать инструментов и все шумы игры.
// Петля 12 секунд = 24 удара = 8 тактов вальса. Хвосты нот заворачиваются в начало, поэтому слой крутится без шва.
export const SR = 48000, LOOP_S = 12, BAR = 90, LAYERS = 12, BOSS = 12;
// Свой генератор случайных чисел: этот файл живёт и в рабочем потоке, ядро игры там ни к чему.
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);

// ---------- темы ----------
// Запись: нота и октава, после двоеточия длина в восьмых. Аккорд на каждый такт, мелодия, подголосок кларнета.
const SONGS = {
  kitchen: ['Am Dm E7 Am F Dm E7 Am',                       // ля минор гармонический: ночное чаепитие
    'e5:2 a5:2 b5 c6 d6:3 c6 a5:2 b5:2 g#5:2 e5:2 a5:4 e5 a5 c6:2 a5:2 f5 a5 d6:2 f6:2 e6 d6 c6 b5 a5 g#5 b5:2 a5:4 -:2',
    'c5:6 a4:4 f4:2 g#4:6 a4:2 c5:2 b4 a4 a4:4 c5:2 d5:4 a4:2 b4:4 g#4:2 a4:6'],
  attic: ['Dm G Dm Am F C G Dm',                             // дорийский: пыль и старые вещи
    'd5 f5 a5:2 d6:2 b5:3 a5 g5:2 a5:2 f5 e5 d5:2 e5:4 c5 e5 f5:2 a5:2 c6:2 e6:2 d6 c6 g5:2 b5 c6 d6:2 b5:2 a5:2 d5:4',
    'f4:4 a4:2 g4:4 b4:2 a4:6 c5:4 a4:2 a4:4 f4:2 g4:4 e4:2 g4:2 f4:2 d4:2 f4:4 d4:2'],
  forest: ['Em F Em Dm Em F Dm Em',                          // фригийский: сказка с волками
    'b5:2 e5:2 f5 g5 a5:2 g5 f5 c5:2 e5:2 g5:2 b5:2 a5:3 g5 f5:2 b5:2 e6:2 d6 b5 c6:2 a5:2 f5:2 d5 f5 a5:2 g5 f5 e5:4 -:2',
    'g4:6 a4:4 f4:2 b4:4 g4:2 f4:4 a4:2 g4:4 b4:2 a4:4 c5:2 a4:2 f4:2 d4:2 e4:4 g4:2'],
  sea: ['G F C G G F Dm G',                                  // миксолидийский: матросский вальс
    'g5 b5 d6:2 b5:2 c6:2 a5:2 f5:2 e5 g5 c6:2 e6:2 d6:4 b5:2 d6:2 g6:2 f6 d6 c6:2 f6:2 e6 c6 a5:2 d6 c6 a5:2 b5 a5 g5:4',
    'd5:4 b4:2 a4:4 c5:2 c5:4 g4:2 b4:2 d5:2 c5 b4 b4:4 d5:2 a4:4 c5:2 f4:4 a4:2 g4:4 b4:2'],
  theatre: ['Cm G7 Cm C7 Fm Cm G7 Cm',                       // до минор: выход артистов
    'g5:2 eb6 d6 c6:2 b5:2 ab5 g5 f5:2 eb5 g5 c6:2 eb6:2 e6:3 d6 bb5:2 c6:2 ab5:2 f6:2 eb6:2 c6 b5 c6:2 d6 c6 b5 ab5 g5 f5 eb5:2 c5:2 c6:2',
    'c5:2 b4:2 bb4:2 g4:4 f4:2 g4:2 ab4:2 g4:2 bb4:4 g4:2 ab4:2 g4:2 ab4:2 g4:4 eb4:2 f4:4 d4:2 eb4:4 g4:2'],
  blizzard: ['Bm G D A Em G F# Bm',                          // си минор: высоко, пусто, звонко
    'f#6:3 d6 b5:2 d6:2 b5 c#6 d6:2 a5:2 d6:2 f#6:2 e6:4 c#6:2 g6:2 e6 f#6 g6:2 d6:2 g6:2 f#6 d6 c#6:2 a#5:2 f#5:2 b5:4 -:2',
    'd5:4 b4:2 b4:4 g4:2 a4:4 d5:2 c#5:4 a4:2 b4:4 g4:2 b4:4 d5:2 a#4:4 c#5:2 b4:4 d5:2'],
};
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] };
const pitch = (n, s) => STEP[n.toLowerCase()] + (s === '#' ? 1 : s === 'b' ? -1 : 0);
function notes(str) { let b = 0; const out = []; for (const w of str.split(' ')) { const [, n, s, o, l] = /^([a-g-])([#b]?)(\d?)(?::(\d))?$/.exec(w), d = (+l || 1) / 2; if (n !== '-') out.push([b, pitch(n, s) + 12 * (+o + 1), d]); b += d; } return out; }
function chord(str) {
  const [, n, s, k] = /^([A-G])([#b]?)(m|7|)$/.exec(str), pc = (pitch(n, s) + 12) % 12, set = KIND[k].map(v => (pc + v) % 12);
  return { root: lo => lo + ((pc - lo) % 12 + 12) % 12, up: (lo, n2) => { const q = []; for (let m = lo; q.length < n2; m++) if (set.includes(m % 12)) q.push(m); return q; } };
}
const songs = {};
export function song(id) { const s = SONGS[id] || SONGS.kitchen; return songs[id] ||= { ch: s[0].split(' ').map(chord), mel: notes(s[1]), alt: notes(s[2]) }; }
// Лесенка нот текущего аккорда для сгорающих теней: серия поднимается, наверху качается.
const ladders = new Map();
export function ladder(id, bar) { const k = id + bar; let q = ladders.get(k); if (!q) ladders.set(k, q = song(id).ch[bar & 7].up(60, 10)); return q; }
export const root = (id, bar) => song(id).ch[bar & 7].root(50);

// ---------- голоса ----------
// Сумма затухающих синусов [отношение, громкость, секунд до тишины]: колокольчики, струны, дерево, медь.
function ring(sr, f, parts, len, att = 0.0015) {
  const n = Math.ceil(len * sr), o = new Float32Array(n), na = Math.max(1, att * sr | 0), nr = Math.min(n >> 2, sr * 0.03 | 0);
  for (const [q, a, t60] of parts) {
    const w = f * q; if (w > sr * 0.42) continue;
    const k = Math.exp(-6.91 / (t60 * sr)), c = 2 * k * Math.cos(TAU * w / sr), kk = k * k; let y2 = 0, y1 = a * k * Math.sin(TAU * w / sr); const m = Math.min(n, t60 * 1.3 * sr | 0);
    for (let i = 1; i < m; i++) { o[i] += y1; const y = c * y1 - kk * y2; y2 = y1; y1 = y; }
  }
  for (let i = 0; i < na; i++) o[i] *= i / na; for (let i = 0; i < nr; i++) o[n - 1 - i] *= i / nr;
  return o;
}
const string = (p, slope, t, damp, K = 14, stiff = 0) => Array.from({ length: K }, (_, i) => { const k = i + 1; return [k * Math.sqrt(1 + stiff * k * k), Math.sin(k * Math.PI * p) / k ** slope, t / (1 + damp * i)]; });
// Таблица одного периода: гармоники режутся по частоте, чтобы не было звона.
const TN = 2048;
function table(amps, f, sr) {
  const K = Math.min(amps.length, Math.floor(sr * 0.42 / f)), all = amps.tabs ||= {}; if (all[K]) return all[K];
  const t = all[K] = new Float32Array(TN + 1); for (let k = 1; k <= K; k++) if (amps[k - 1]) for (let i = 0; i <= TN; i++) t[i] += amps[k - 1] * Math.sin(TAU * k * i / TN);
  return t;
}
// Тянущийся голос: таблица, расстройка в центах, вибрато, огибающая attack/release, волна громкости swell.
function hold(sr, f, dur, amps, { cents = [0], a = 0.03, r = 0.08, vib = 0, rate = 5.4, swell = 0, breath = 0, seed = 1 } = {}) {
  const n = Math.ceil((dur + r) * sr), o = new Float32Array(n), T = table(amps, f, sr), rnd = rng(seed), nh = dur * sr, na = a * sr, nr = r * sr, g = 1 / Math.sqrt(cents.length);
  for (const c of cents) {
    let p = rnd() * TN, ph = rnd() * TAU, d0 = f * 2 ** (c / 1200) * TN / sr, d = d0; const kv = vib * 0.000578 * d0, wv = TAU * (rate + rnd() * 0.5) / sr;
    for (let i = 0; i < n; i++) { if (!(i & 31)) d = d0 + kv * Math.sin(ph + i * wv) * Math.min(1, i / (sr * 0.25)); const k = p | 0, v = T[k]; o[i] += (v + (T[k + 1] - v) * (p - k)) * g; p += d; if (p >= TN) p -= TN; }
  }
  let b = 0; for (let i = 0; i < n; i++) { let e = i < na ? 0.5 - 0.5 * Math.cos(Math.PI * i / na) : 1; if (i > nh) { const u = 1 - (i - nh) / nr; e *= u * u * (3 - 2 * u); } if (swell) e *= 1 - swell + swell * Math.sin(Math.PI * Math.min(1, i / nh)); if (breath) { b += (rnd() * 2 - 1 - b) * 0.35; o[i] += b * breath; } o[i] *= e; }
  return o;
}
// Шум через двухполюсный фильтр, полоса едет от f0 к f1. type: l низы, b полоса, h верхи.
function noise(sr, d, f0, f1 = f0, { q = 0.8, type = 'b', a = 0.004, seed = 7, grit = 0, flat = 0 } = {}) {
  const n = Math.ceil(d * sr), o = new Float32Array(n), r = rng(seed), k = 1 / q, na = Math.max(1, a * sr); let i1 = 0, i2 = 0, a1 = 0, a2 = 0, a3 = 0, gr = 1, gt = 1;
  for (let i = 0; i < n; i++) {
    if (!(i & 31)) { const u = i / n, g = Math.tan(Math.PI * Math.min(0.45, f0 * (f1 / f0) ** u / sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    if (grit && r() < grit / sr) gt = r() < 0.5 ? 0.1 : 0.4 + r() * 0.9; gr += (gt - gr) * 0.02;
    const v0 = r() * 2 - 1, v3 = v0 - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
    const u = i / n, e = flat ? Math.min(1, (1 - u) * 6) : Math.exp(-5.2 * u) * Math.min(1, (1 - u) * 8);
    o[i] = (type === 'l' ? v2 : type === 'h' ? v0 - k * v1 - v2 : v1 * k) * e * Math.min(1, i / na) * (grit ? gr : 1);
  }
  return o;
}
// Тон, у которого едет частота.
function tone(sr, d, f0, f1 = f0, { a = 0.004, bend = 1, h2 = 0, vib = 0, rate = 6, flat = 0 } = {}) {
  const n = Math.ceil(d * sr), o = new Float32Array(n), na = Math.max(1, a * sr); let p = 0;
  for (let i = 0; i < n; i++) { const u = i / n, f = f0 * (f1 / f0) ** (u ** bend) * (1 + vib * Math.sin(TAU * rate * i / sr)); p += TAU * f / sr; const e = flat ? Math.min(1, (1 - u) * 5) : Math.exp(-5 * u) * Math.min(1, (1 - u) * 8); o[i] = (Math.sin(p) + h2 * Math.sin(2 * p)) * e * Math.min(1, i / na); }
  return o;
}
const mix = (o, s, sr, t = 0, g = 1) => { for (let i = 0, j = Math.round(t * sr); i < s.length && j < o.length; i++, j++) o[j] += s[i] * g; return o; };
const lay = (sr, d, ...q) => { const o = new Float32Array(Math.ceil(d * sr)); for (const [s, t, g] of q) mix(o, s, sr, t, g); return o; };

// ---------- оркестр ----------
const saw = (K, slope, soft) => Array.from({ length: K }, (_, i) => 1 / (i + 1) ** slope / (1 + ((i + 1) / soft) ** 2)), odd = q => q.map((v, i) => (i % 2 ? v * 0.09 : v));
const REED = saw(22, 0.85, 9), VIOLIN = saw(26, 1.0, 8), REEDY = odd(saw(15, 0.9, 7)), FLUTE = [1, 0.32, 0.10, 0.04, 0.015], BRASS = saw(18, 0.55, 4.4), LOW = saw(12, 0.75, 4);
const BELL = [[1, 1, 1], [1.0011, 0.45, 0.9], [2.001, 0.30, 0.55], [3.01, 0.13, 0.34], [4.18, 0.11, 0.20], [6.27, 0.30, 0.09], [9.4, 0.12, 0.05]];
const scaled = (q, k) => q.map(([a, b, c]) => [a, b, c * k]);
const INST = {
  box: (sr, m, d) => { const f = hz(m), t = 2.7 * (523 / f) ** 0.45, s = ring(sr, f, scaled(BELL, t), Math.min(3.2, t * 1.15)); return mix(s, noise(sr, 0.012, 3800, 2600, { seed: m }), sr, 0, 0.10); },
  pizz: (sr, m, d) => { const f = hz(m), s = ring(sr, f, string(0.21, 1.15, 0.75 * (330 / f) ** 0.35, 0.55), 0.8, 0.0025); return mix(mix(s, ring(sr, 1, [[212, 0.35, 0.10], [305, 0.22, 0.08], [540, 0.10, 0.05]], 0.12), sr), noise(sr, 0.02, 1500, 700, { seed: m }), sr, 0, 0.16); },
  bass: (sr, m, d) => { const s = ring(sr, hz(m), string(0.17, 0.62, 1.5, 0.26, 18).map(([a, b, c], i) => [a, i ? b : b * 0.55, c]), 1.6, 0.004); return mix(s, noise(sr, 0.03, 700, 300, { seed: m }), sr, 0, 0.30); },
  reed: (sr, m, d) => hold(sr, hz(m), d * 0.5, REED, { cents: [-9, 0, 8], a: 0.07, r: 0.10, swell: 0.45, seed: m }),
  celesta: (sr, m, d) => ring(sr, hz(m), [[1, 1, 1.3], [2, 0.10, 0.6], [4, 0.24, 0.32], [6.8, 0.05, 0.10], [10.1, 0.03, 0.05]], 1.4),
  brush: (sr, m, d) => lay(sr, 0.22, [noise(sr, 0.2, 5200, 3400, { q: 0.5, a: 0.012, seed: 40 + m }), 0, 0.8], [noise(sr, 0.06, 1900, 1500, { seed: 60 + m }), 0, 0.35]),
  snare: (sr, m, d) => lay(sr, 0.16, [noise(sr, 0.15, 3600, 2600, { q: 0.45, a: 0.002, seed: 80 + m }), 0, 0.8], [tone(sr, 0.09, 230, 178), 0, 0.5]),
  tap: (sr, m, d) => lay(sr, 0.2, [tone(sr, 0.18, 118, 62, { a: 0.003 }), 0, 0.9], [noise(sr, 0.03, 900, 500, { seed: 90 + m }), 0, 0.25]),
  clarinet: (sr, m, d) => hold(sr, hz(m), d * 0.5 * 0.96, REEDY, { a: 0.045, r: 0.09, vib: 7, swell: 0.22, breath: 0.02, seed: m }),
  violin: (sr, m, d) => hold(sr, hz(m), d * 0.5, VIOLIN, { cents: [-11, -4, 3, 10], a: 0.20, r: 0.32, vib: 13, rate: 5.6, swell: 0.35, seed: m }),
  glock: (sr, m, d) => ring(sr, hz(m), [[1, 1, 1.5], [2.76, 0.30, 0.5], [5.4, 0.12, 0.16], [8.9, 0.04, 0.06]], 1.6),
  triangle: sr => ring(sr, 1, [[4180, 0.5, 1.2], [5430, 0.35, 0.9], [6870, 0.3, 0.7], [9120, 0.2, 0.4], [1910, 0.10, 0.5]], 1.2),
  shaker: (sr, m, d) => noise(sr, 0.11, 6800, 8200, { q: 0.7, a: 0.010, seed: 20 + m }),
  tuba: (sr, m, d) => hold(sr, hz(m), d * 0.5 * 0.7, LOW, { a: 0.03, r: 0.12, seed: m }),
  timpani: (sr, m, d) => lay(sr, 1.1, [ring(sr, hz(m), [[1, 1, 1.0], [1.5, 0.55, 0.7], [1.99, 0.35, 0.5], [2.44, 0.2, 0.35], [0.84, 0.2, 0.16]], 1.1, 0.004), 0, 1], [noise(sr, 0.05, 500, 200, { type: 'l', seed: m }), 0, 0.6]),
  flute: (sr, m, d) => hold(sr, hz(m), d * 0.5 * 0.94, FLUTE, { a: 0.05, r: 0.08, vib: 14, rate: 5.1, breath: 0.05, swell: 0.18, seed: m }),
  horn: (sr, m, d) => hold(sr, hz(m), d * 0.5 * 0.94, BRASS, { cents: [-4, 4], a: 0.09, r: 0.16, vib: 4, swell: 0.5, seed: m }),
  toll: (sr, m, d) => ring(sr, hz(m), [[0.5, 0.30, 3.4], [1, 0.8, 2.6], [1.19, 0.35, 1.8], [1.5, 0.30, 1.5], [2, 0.45, 1.3], [2.74, 0.20, 0.8], [3.76, 0.12, 0.5]], 3.4, 0.003),
  cymbal: (sr, m, d) => m ? noise(sr, 1.5, 7000, 4200, { q: 0.4, a: 0.003, seed: 5 }) : (() => { const s = noise(sr, 1.0, 4200, 7600, { q: 0.4, flat: 1, seed: 6 }); for (let i = 0; i < s.length; i++) s[i] *= (i / s.length) ** 2.4; return s; })(),
  dread: (sr, m, d) => { const s = hold(sr, hz(m), d * 0.5, VIOLIN, { cents: [-8, 6], a: 0.25, r: 0.4, swell: 0.7, seed: m }); for (let i = 0; i < s.length; i++) s[i] *= 0.55 + 0.45 * Math.sin(TAU * 11 * i / sr); return s; },
  cello: (sr, m, d) => ring(sr, hz(m), string(0.12, 0.9, 0.34, 0.12, 18), 0.4, 0.006),
};
// Партии. Нота: [инструмент, удар, высота, длина в ударах, громкость].
const bars = (T, fn) => { const e = []; T.ch.forEach((c, i) => fn(c, i * 3, i, (...n) => e.push(n))); return e; };
const PARTS = [
  T => [...T.mel.map(([b, m, d]) => ['box', b, m, d, b % 3 ? 0.86 : 1]), ...bars(T, (c, b, i, p) => { const q = c.up(c.root(55), 3); p('box', b, q[0], 2, 0.42); p('box', b + 1, q[1], 1, 0.24); p('box', b + 2, q[2], 1, 0.26); })],
  T => bars(T, (c, b, i, p) => { p('pizz', b, c.root(43), 1, 0.85); for (const m of c.up(56, 3)) { p('pizz', b + 1, m, 1, 0.62); p('pizz', b + 2, m, 1, 0.5); } }),
  T => bars(T, (c, b, i, p) => { const r = c.root(33); p('bass', b, i % 2 ? c.up(r + 5, 1)[0] : r, 3, 1); if (i % 4 === 3) { p('bass', b + 1, c.up(r + 2, 1)[0], 1, 0.6); p('bass', b + 2, c.up(r + 5, 1)[0], 1, 0.7); } }),
  T => bars(T, (c, b, i, p) => { for (const m of c.up(57 + (i % 2) * 2, 3)) { p('reed', b, m, 1.7, 0.8); p('reed', b + 2, m, 0.7, 0.62); } }),
  T => bars(T, (c, b, i, p) => { const q = c.up(72, 4); [0, 1, 2, 3, 2, 1].forEach((k, j) => p('celesta', b + j / 2, q[k], 1, j ? 0.55 : 0.8)); }),
  T => bars(T, (c, b, i, p) => { p('tap', b, i % 2, 1, 0.8); p('brush', b + 1, i % 3, 1, 0.75); p('brush', b + 2, 3 + i % 3, 1, 0.6); if (i % 2) p('snare', b + 2.5, i, 1, 0.22); if (i % 4 === 3) for (let j = 0; j < 8; j++) p('snare', b + 2 + j / 8, j, 1, 0.10 + j * 0.03); }),
  T => T.alt.map(([b, m, d]) => ['clarinet', b, m, d, b % 3 ? 0.85 : 1]),
  T => bars(T, (c, b, i, p) => { const q = c.up(67 + (i % 2), 3); p('violin', b, q[0], 3, 0.8); p('violin', b, q[1], 3, 0.7); if (i > 3) p('violin', b, q[2], 3, 0.55); }),
  T => [...T.mel.filter(([b]) => b % 3 === 0 || b % 3 === 2).map(([b, m, d]) => ['glock', b, m > 84 ? m : m + 12, d, b % 3 ? 0.6 : 0.9]), ...bars(T, (c, b, i, p) => { if (i % 2) p('triangle', b + 1, 0, 1, 0.35); p('shaker', b + 1, i % 3, 1, 0.5); p('shaker', b + 1.5, 3, 1, 0.2); p('shaker', b + 2, 4 + i % 2, 1, 0.4); })],
  T => bars(T, (c, b, i, p) => { const r = c.root(36); p('tuba', b, r, 1.1, 1); if (i % 2 === 0) p('tuba', b + 2, c.up(r + 5, 1)[0], 0.8, 0.7); if (i % 2 === 0) p('timpani', b, c.root(41), 2, 0.8); if (i === 7) for (let j = 0; j < 12; j++) p('timpani', b + 1 + j / 6, c.root(41), 1, 0.14 + j * 0.045); }),
  T => T.mel.flatMap(([b, m, d]) => (d < 1.5 ? [['flute', b, m, d, 0.9]] : [['flute', b, m, d - 0.5, 1], ['flute', b + d - 0.5, m + 2 - (T.mel.some(q => q[1] % 12 === (m + 1) % 12) ? 1 : 0), 0.25, 0.7], ['flute', b + d - 0.25, m, 0.25, 0.7]])),
  T => bars(T, (c, b, i, p) => { const q = c.up(c.root(48), 3); p('horn', b, q[0], 1.9, 0.9); p('horn', b, q[2], 1.9, 0.7); p('horn', b + 2, q[1], 0.9, 0.7); if (i % 4 === 0) p('toll', b, c.root(60), 3, 0.55); if (!i) p('cymbal', b, 1, 3, 0.5); if (i === 7) p('cymbal', b + 1, 0, 2, 0.55); }),
  T => bars(T, (c, b, i, p) => { const r = T.ch[0].root(38); [0, 0, 1, 0, 0, 6].forEach((k, j) => p('cello', b + j / 2, r + 12 + (i % 4 === 3 ? k : k % 6), 0.5, j % 3 ? 0.5 : 0.8)); p('timpani', b, r, 1, 0.75); p('timpani', b + 0.5, r, 1, 0.45); if (i % 2 === 0) { p('dread', b, r + 12, 6, 0.6); p('dread', b, r + 13, 6, 0.45); p('dread', b, r + 18, 6, 0.3); } }),
];
// Место на сцене, доля зала, громкость слоя (средняя, в децибелах).
export const PAN = [0, -0.35, 0.05, 0.3, 0.42, -0.12, -0.3, 0.15, 0.5, 0.08, -0.2, 0.28, 0], HALL = [0.34, 0.22, 0.05, 0.16, 0.42, 0.16, 0.28, 0.42, 0.45, 0.10, 0.36, 0.32, 0.26];
export const DB = [-21, -28, -26.5, -28, -29, -34, -27.5, -28.5, -30, -28.5, -25.5, -28, -27];
// Считает слой в готовый массив длиной в петлю, уступая время после каждой ноты.
export function* layer(id, i, sr, out) {
  const n = out.length, r = rng(31 + i), ready = new Map();
  for (const [inst, beat, m, d, v] of PARTS[i](song(id))) {
    const key = inst + m + '|' + d; let s = ready.get(key); if (!s) { ready.set(key, s = INST[inst](sr, m, d)); yield; }
    const g = v * (0.93 + r() * 0.14); let j = Math.round((beat / 2 + (r() - 0.5) * 0.008) * sr); if (j < 0) j += n;
    for (let k = 0; k < s.length; k++) { out[j] += s[k] * g; if (++j === n) j = 0; }
    yield;
  }
}

// ---------- шумы ----------
const N = noise, B = ring, glass = (sr, m, t = 1) => ring(sr, hz(m), [[1, 1, 0.9 * t], [2.01, 0.30, 0.45 * t], [3.02, 0.10, 0.25 * t], [5.42, 0.12, 0.07]], 1.1 * t);
const wood = (sr, f, t = 0.07) => ring(sr, f, [[1, 1, t], [2.57, 0.45, t * 0.5], [4.2, 0.2, t * 0.3]], t * 1.2, 0.0008);
const many = (sr, d, count, seed, make) => { const o = new Float32Array(Math.ceil(d * sr)), r = rng(seed); for (let i = 0; i < count; i++) make(o, r, i); return o; };
const METAL = [[1, 1, 1.4], [1.47, 0.7, 1.1], [2.09, 0.6, 0.9], [2.76, 0.45, 0.6], [3.85, 0.35, 0.4], [5.12, 0.22, 0.25]], GONG = [[1, 1, 3.2], [1.51, 0.7, 2.6], [2.13, 0.5, 2.1], [2.37, 0.4, 1.7], [3.21, 0.3, 1.2], [4.4, 0.2, 0.8]];
export const SFX = {
  strike: sr => lay(sr, 1.2, [N(sr, 0.15, 2100, 4600, { q: 0.7, a: 0.03, grit: 420, flat: 1, seed: 3 }), 0, 0.9], [N(sr, 0.75, 4200, 700, { type: 'l', a: 0.02, seed: 4 }), 0.12, 0.75], [tone(sr, 0.22, 170, 70), 0.12, 0.6], [many(sr, 0.9, 9, 5, (o, r) => mix(o, N(sr, 0.012, 2600 + r() * 2600, 1800, { seed: r() * 1e4 | 0 }), sr, 0.1 + r() ** 1.6 * 0.7, 0.35)), 0.1, 1]),
  hiss: sr => { const n = sr * 3 | 0, o = new Float32Array(n), q = N(sr, 3.5, 1100, 1100, { q: 0.35, a: 0.001, flat: 1, seed: 11 }), k = sr * 0.3 | 0; for (let i = 0; i < n; i++) o[i] = q[i + k / 2 | 0] * (0.8 + 0.2 * Math.sin(TAU * i / n * 5)) * 0.5; for (let i = 0; i < k; i++) { const u = i / k; o[i] = o[i] * Math.sqrt(u) + q[(n + i + k / 2 | 0)] * 0.4 * Math.sqrt(1 - u); } const r = rng(12); for (let i = 0; i < 16; i++) { const s = N(sr, 0.008 + r() * 0.01, 1800 + r() * 3000, 1500, { seed: 100 + i }); let j = r() * n | 0; for (const v of s) { o[j] += v * (0.3 + r() * 0.001) * 0.9; if (++j === n) j = 0; } } return o; },
  puff: sr => lay(sr, 0.22, [N(sr, 0.2, 2600, 600, { q: 0.6, a: 0.006, seed: 21 }), 0, 0.8], [tone(sr, 0.08, 240, 120), 0, 0.35]),
  flash: sr => lay(sr, 1.6, [tone(sr, 0.6, 230, 52, { a: 0.006, h2: 0.4 }), 0, 0.55], [N(sr, 0.7, 2600, 320, { q: 0.45, a: 0.012, seed: 31 }), 0, 1.1], [N(sr, 1.5, 5200, 8800, { q: 0.5, a: 0.05, seed: 32 }), 0.02, 0.28]),
  boom: sr => lay(sr, 0.6, [tone(sr, 0.4, 190, 62, { h2: 0.4 }), 0, 0.5], [N(sr, 0.45, 1500, 300, { q: 0.5, a: 0.006, seed: 33 }), 0, 1]),
  drop: sr => lay(sr, 0.8, [tone(sr, 0.07, 620, 1500, { bend: 1.6 }), 0, 0.7], [tone(sr, 0.09, 480, 1150, { bend: 1.6 }), 0.06, 0.5], [N(sr, 0.65, 3600, 5200, { q: 0.6, a: 0.02, seed: 41 }), 0.05, 0.5]),
  steam: sr => N(sr, 0.6, 3000, 5600, { q: 0.5, a: 0.03, seed: 42 }),
  leak: sr => lay(sr, 1.3, [tone(sr, 0.42, 300, 92, { a: 0.012, h2: 0.4 }), 0, 0.6], [N(sr, 0.6, 900, 240, { type: 'l', a: 0.04, seed: 51 }), 0.02, 0.7], [B(sr, hz(52), [[1, 1, 1], [2, 0.2, 0.4]], 1.1, 0.01), 0.05, 0.34], [B(sr, hz(53), [[1, 1, 1], [2, 0.2, 0.4]], 1.1, 0.01), 0.05, 0.30]),
  out: sr => lay(sr, 1.1, [N(sr, 0.9, 2100, 280, { q: 0.6, a: 0.03, seed: 61 }), 0, 0.8], [tone(sr, 0.5, 300, 110, { a: 0.02 }), 0, 0.3]),
  zap: sr => { const s = N(sr, 0.2, 3400, 2200, { q: 1.2, a: 0.001, seed: 71 }); for (let i = 0; i < s.length; i++) s[i] *= 0.35 + 0.65 * ((i * 118 / sr) % 1 < 0.4); return lay(sr, 0.24, [s, 0, 0.8], [tone(sr, 0.14, 1900, 420), 0, 0.28]); },
  whip: sr => lay(sr, 0.45, [N(sr, 0.3, 700, 3000, { q: 1.4, a: 0.12, flat: 1, seed: 72 }), 0, 0.6], [B(sr, 392, string(0.2, 1, 0.3, 0.3), 0.3), 0.2, 0.4]),
  whoosh: sr => N(sr, 0.5, 420, 1900, { q: 0.9, a: 0.16, flat: 1, seed: 73 }),
  // Факел рассекает воздух: гул с трепетом, сверху шелест.
  swish: sr => { const s = lay(sr, 0.34, [N(sr, 0.32, 240, 820, { q: 0.7, a: 0.05, flat: 1, seed: 111 }), 0, 1.3], [N(sr, 0.28, 1300, 3800, { q: 0.8, a: 0.07, flat: 1, seed: 112 }), 0.01, 0.42]); for (let i = 0; i < s.length; i++) { const u = i / s.length; s[i] *= Math.sin(Math.PI * u ** 0.55) ** 1.4 * (0.78 + 0.22 * Math.sin(TAU * 41 * i / sr)); } return s; },
  // Разрез: короткий свист лезвия, под ним пых.
  slice: sr => lay(sr, 0.2, [N(sr, 0.07, 7200, 2600, { q: 0.8, a: 0.001, seed: 113 }), 0, 0.9], [N(sr, 0.16, 1500, 420, { q: 0.6, a: 0.004, seed: 114 }), 0.008, 0.8], [B(sr, 3150, [[1, 1, 0.11], [1.51, 0.6, 0.08]], 0.15), 0, 0.10]),
  // Удар оркестра на удачный росчерк: квинта меди, литавра и щипок. Без терции, поэтому годится к любому аккорду.
  stab: sr => { const h = (m, a, r, q) => hold(sr, hz(m), 0.13, q, { cents: [-5, 4], a, r, seed: m }); return lay(sr, 0.8, [h(57, 0.010, 0.22, BRASS), 0, 0.34], [h(64, 0.012, 0.20, BRASS), 0, 0.24], [h(69, 0.014, 0.18, BRASS), 0, 0.22], [h(45, 0.008, 0.20, LOW), 0, 0.40], [tone(sr, 0.5, 118, 55, { h2: 0.3 }), 0, 0.5], [B(sr, hz(69), string(0.2, 1.1, 0.5, 0.5), 0.5), 0, 0.3], [N(sr, 0.5, 6400, 3600, { q: 0.4, a: 0.002, seed: 115 }), 0, 0.16]); },
  swoop: sr => lay(sr, 0.8, [N(sr, 0.75, 2600, 380, { q: 1.1, a: 0.10, flat: 1, seed: 74 }), 0, 0.9], [tone(sr, 0.5, 520, 170, { a: 0.05 }), 0.05, 0.25]),
  gas: sr => lay(sr, 0.9, [tone(sr, 0.3, 170, 80, { h2: 0.4 }), 0.02, 0.4], [N(sr, 0.85, 700, 1500, { q: 0.5, a: 0.03, seed: 75 }), 0, 0.8]),
  clap: sr => many(sr, 2.2, 150, 81, (o, r) => { const t = r() * 1.9; mix(o, N(sr, 0.022 + r() * 0.02, 900 + r() * 1500, 700 + r() * 700, { q: 1.6, a: 0.0008, seed: r() * 1e5 | 0 }), sr, t, (0.2 + r() * 0.5) * Math.min(1, t * 5) * Math.min(1, (2 - t) * 1.2)); }),
  wind: sr => lay(sr, 1.9, [N(sr, 1.8, 380, 900, { q: 2.2, a: 0.6, flat: 1, seed: 82 }), 0, 0.8], [N(sr, 1.6, 1300, 700, { q: 3, a: 0.7, flat: 1, seed: 83 }), 0.1, 0.35]),
  surf: sr => lay(sr, 1.9, [N(sr, 1.8, 500, 2600, { type: 'l', a: 0.7, flat: 1, seed: 84 }), 0, 0.7], [N(sr, 1.0, 4200, 2400, { q: 0.4, a: 0.05, seed: 85 }), 0.85, 0.4]),
  frost: sr => many(sr, 0.9, 12, 86, (o, r, i) => mix(o, ring(sr, 2100 + r() * 3200, [[1, 1, 0.12], [2.7, 0.4, 0.05]], 0.14, 0.0008), sr, i * 0.045 + r() * 0.03, 0.3 - i * 0.015)),
  clunk: sr => lay(sr, 0.4, [wood(sr, 330, 0.09), 0, 0.6], [B(sr, 760, METAL.map(([a, b, c]) => [a, b, c * 0.16]), 0.3), 0.01, 0.35], [tone(sr, 0.12, 140, 80), 0, 0.5]),
  ghost: sr => tone(sr, 0.8, 640, 500, { a: 0.16, vib: 0.018, rate: 6.5, h2: 0.12, flat: 1 }),
  gong: sr => lay(sr, 3.4, [B(sr, 73, GONG, 3.3, 0.02), 0, 0.42], [B(sr, 147, GONG, 2.6, 0.03), 0, 0.34], [N(sr, 1.6, 900, 240, { type: 'l', a: 0.03, seed: 91 }), 0, 0.5]),
  slam: sr => lay(sr, 1.4, [B(sr, 228, METAL, 1.3, 0.001), 0, 0.30], [tone(sr, 0.35, 170, 55, { h2: 0.4 }), 0, 0.5], [N(sr, 0.12, 2400, 700, { seed: 92 }), 0, 0.6]),
  snap: sr => lay(sr, 0.4, [wood(sr, 620), 0, 0.8], [wood(sr, 480), 0.055, 0.9], [tone(sr, 0.2, 170, 70), 0.055, 0.8]),
  crack: sr => many(sr, 0.7, 10, 93, (o, r, i) => mix(o, N(sr, 0.02 + r() * 0.03, 5200 - i * 200, 1700, { q: 0.8, a: 0.0006, seed: i + 200 }), sr, r() ** 2 * 0.45, 0.9 - i * 0.06)),
  twang: sr => { const s = B(sr, 247, string(0.13, 0.85, 0.9, 0.18, 16, 0.0006), 0.9, 0.001); return lay(sr, 0.9, [s, 0, 0.6], [N(sr, 0.05, 3000, 1200, { seed: 94 }), 0, 0.5]); },
  fall: sr => many(sr, 0.9, 9, 95, (o, r, i) => mix(o, wood(sr, 260 + r() * 520, 0.06 + r() * 0.05), sr, i * 0.05 + r() * 0.03, 0.75 - i * 0.05)),
  gongs: sr => lay(sr, 2.4, [B(sr, 147, GONG, 2.2, 0.004), 0, 0.32], [tone(sr, 0.9, 210, 46, { h2: 0.4 }), 0, 0.5], [N(sr, 2.0, 6200, 3000, { q: 0.4, seed: 96 }), 0, 0.4]),
  hoot: sr => lay(sr, 1.3, [tone(sr, 0.22, 340, 330, { a: 0.05, h2: 0.10, flat: 1 }), 0, 0.6], [tone(sr, 0.75, 372, 322, { a: 0.08, h2: 0.10, vib: 0.012, rate: 9, flat: 1 }), 0.34, 0.8]),
  wings: sr => { const s = N(sr, 1.3, 1100, 500, { q: 0.6, a: 0.15, flat: 1, seed: 97 }); for (let i = 0; i < s.length; i++) s[i] *= 0.5 + 0.5 * Math.sin(TAU * 17 * i / sr); return s; },
  tap: sr => lay(sr, 0.12, [wood(sr, 720, 0.055), 0, 0.6], [N(sr, 0.012, 2600, 1800, { seed: 101 }), 0, 0.3]),
  card: sr => lay(sr, 0.16, [N(sr, 0.09, 2300, 4200, { q: 0.7, a: 0.03, flat: 1, seed: 102 }), 0, 0.5], [N(sr, 0.05, 3400, 2300, { q: 0.8, seed: 103 }), 0.08, 0.45]),
  rattle: sr => many(sr, 0.5, 14, 104, (o, r, i) => mix(o, wood(sr, 1100 + r() * 1300, 0.03), sr, i * 0.026 + r() * 0.02, 0.4 * (1 - i / 18))),
  ratchet: sr => many(sr, 0.9, 26, 105, (o, r, i) => { const u = i / 25; mix(o, wood(sr, 1500 + r() * 300, 0.022), sr, (u + 0.085 * Math.sin(TAU * u)) * 0.84, 0.20 + 0.25 * Math.sin(Math.PI * u)); }),
  heart: sr => lay(sr, 0.5, [tone(sr, 0.2, 150, 64, { a: 0.012, h2: 0.5 }), 0, 0.7], [tone(sr, 0.18, 128, 58, { a: 0.012, h2: 0.5 }), 0.19, 0.5]),
  chord: sr => lay(sr, 1.2, [N(sr, 1.0, 5200, 7400, { q: 0.5, a: 0.01, seed: 106 }), 0, 0.2]),
};
export const GLASS = [57, 62, 67, 72, 77, 82, 87, 92];      // опорные ноты для сгорающих теней, между ними меняется скорость
export const glassNote = (sr, m) => glass(sr, m, 1.1 * (523 / hz(m)) ** 0.25);

// Зал: стереохвост 1,9 с, чем дальше, тем темнее, с первыми отражениями.
export function hall(sr, ch) {
  const n = sr * 1.9 | 0, o = new Float32Array(n), r = rng(300 + ch); let y = 0, z = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, k = 0.62 * Math.exp(-t * 1.7) + 0.05; y += (r() * 2 - 1 - y) * k; z += (y - z) * 0.02; o[i] = (y - z) * Math.exp(-t * 3.7) * Math.min(1, t * 60) / Math.sqrt(k); }
  for (let i = 0; i < 7; i++) o[(0.011 + i * 0.0083 + r() * 0.006) * sr | 0] += (0.9 - i * 0.1) * (r() < 0.5 ? -1 : 1);
  return o;
}

// ---------- рабочий поток ----------
// Задание: { layer, box } | { sfx } | { glass } | { hall }. Ответ: отсчёты; слой уже приведён к своей громкости.
export function render(job) {
  let o;
  if (job.sfx) o = SFX[job.sfx](SR); else if (job.glass) o = glassNote(SR, job.glass); else if (job.hall) o = hall(SR, job.hall);
  else { o = new Float32Array(SR * LOOP_S); for (const _ of layer(job.box, job.layer, SR, o)); let e = 0; for (let i = 0; i < o.length; i++) e += o[i] * o[i]; const level = 10 ** (DB[job.layer] / 20) / Math.sqrt(e / o.length + 1e-9); for (let i = 0; i < o.length; i++) o[i] *= level; }
  return o;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const o = render(e.data); self.postMessage(o, [o.buffer]); };
