// Инструменты: каждый звук один раз высчитывается в массив чисел, дальше телефон только проигрывает готовое.
const TAU = Math.PI * 2;
export const hz = m => 440 * 2 ** ((m - 69) / 12);
const noise = (() => { let s = 1; return () => (s = s * 16807 % 2147483647) / 1073741824 - 1; })();

// Затухающие синусоиды: [кратность, громкость, затухание в секунду]. Два умножения на отсчёт.
function ring(out, sr, f, parts, gain = 1) {
  for (const [k, a, d] of parts) {
    if (f * k > sr * .45) continue;
    const w = TAU * f * k / sr, r = Math.exp(-d / sr), c = 2 * r * Math.cos(w), q = r * r; let y1 = 0, y2 = -Math.sin(w) / r * 1, i = 0;
    y1 = 0; y2 = -Math.sin(w) * a * gain;
    for (; i < out.length; i++) { const y = c * y1 - q * y2; y2 = y1; y1 = y; out[i] += y; }
  }
  return out;
}
const buf = (sr, s) => new Float32Array(Math.round(sr * s));
const soft = (o, sr, a, r = .02) => { const n = a * sr | 0, m = r * sr | 0; for (let i = 0; i < n; i++) o[i] *= i / n; for (let i = 0; i < m; i++) o[o.length - 1 - i] *= i / m; return o; };
const click = (o, sr, a, ms = 4) => { const n = ms * sr / 1000 | 0; for (let i = 0; i < n; i++) o[i] += noise() * a * (1 - i / n) ** 2; return o; };
// Гармоники с меняющейся громкостью: флейта, медь, струнные, кошка.
function wave(sr, s, f, amp, { vib = 0, det = [0], bend = () => 0 } = {}) {
  const o = buf(sr, s);
  for (const d of det) for (let h = 1; h < 26 && f * h < sr * .42; h++) {
    let x = Math.cos(h * d * 1.7), y = Math.sin(h * d * 1.7);
    for (let i = 0; i < o.length; i += 32) {   // внутри 32 отсчётов тон и громкость постоянны
      const t = i / sr, a = amp(h, t, f * h), w = TAU * f * h / sr * (1 + d + bend(t) + (vib ? vib * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 4) : 0)), c = Math.cos(w), q = Math.sin(w), end = Math.min(o.length, i + 32);
      for (let j = i; j < end; j++) { const nx = x * c - y * q; y = x * q + y * c; x = nx; o[j] += y * a; }
    }
  }
  return o;
}
const env = (t, a, h, r) => t < a ? t / a : t < h ? 1 : Math.exp(-(t - h) / r);

export const VOICES = {
  lamp: (sr, f) => click(ring(buf(sr, 1.7), sr, f, [[1, .5, 2.6], [1.003, .3, 3], [2, .22, 4], [3.01, .16, 7], [5.42, .1, 14], [8.2, .05, 30]]), sr, .05),
  fish: (sr, f) => soft(ring(buf(sr, 1.5), sr, f, Array.from({ length: 10 }, (_, i) => [i + 1, .62 / (i + 1) ** 1.35, 2.4 + i * 1.5])), sr, .002),
  crane: (sr, f) => soft(wave(sr, .95, f, (h, t) => [0, .5, .17, .1, .03][h] * env(t, .05, .42, .15) || 0, { vib: .006 }), sr, .01),
  rabbit: (sr, f) => click(ring(buf(sr, .8), sr, f, [[1, .7, 7], [3.93, .22, 16], [9.2, .08, 40]]), sr, .1, 6),
  jelly: (sr, f) => { const o = ring(buf(sr, 2.6), sr, f, [[1, .55, 1.3], [1.002, .25, 1.4], [4, .12, 3.4], [10, .03, 9]]); for (let i = 0; i < o.length; i++) o[i] *= .8 + .2 * Math.sin(TAU * 5.5 * i / sr); return soft(o, sr, .012); },
  star: (sr, f) => click(ring(buf(sr, 1.6), sr, f, [[1, .45, 2.8], [2.76, .24, 5], [5.4, .13, 9], [8.93, .06, 16]]), sr, .06),
  hedgehog: (sr, f) => click(ring(buf(sr, .5), sr, f, [[1, .7, 13], [3, .3, 20], [6.1, .12, 34]]), sr, .2, 5),
  bee: (sr, f) => soft(wave(sr, .32, f, (h, t) => .3 / h * env(t, .01, .14, .06), { vib: .012, det: [-.003, .003] }), sr, .004),
  cat: (sr, f) => soft(wave(sr, .72, f, (h, t, q) => { const k = Math.min(1, t / .42), a = 380 + 620 * Math.sin(k * Math.PI * .8), b = 2300 - 1300 * k; return .55 * env(t, .06, .42, .11) * (Math.exp(-(((q - a) / 260) ** 2)) + .55 * Math.exp(-(((q - b) / 420) ** 2)) + .05 / h); }, { vib: .008, bend: t => -.05 * Math.exp(-t * 14) - .05 * Math.max(0, t - .45) }), sr, .02),
  doll: (sr, f) => { const o = buf(sr, 1.1), one = ring(buf(sr, .5), sr, f, Array.from({ length: 9 }, (_, i) => [i + 1, .5 / (i + 1) ** .95, 5 + i * 2])); [0, .085, .17, .255].forEach((t, k) => { const at = t * sr | 0; for (let i = 0; i < one.length && at + i < o.length; i++) o[at + i] += one[i] * (1 - k * .17); }); return soft(o, sr, .001); },
  whale: (sr, f) => soft(wave(sr, 1.5, f / 2, (h, t) => .55 / h ** 1.5 * env(t, .09, .7, .28) * (h < 2 + 9 * Math.min(1, t * 5) ? 1 : 0), { vib: .004, det: [0, .003] }), sr, .03),
  dragon: (sr, f) => soft(wave(sr, .62, f, (h, t) => .42 / h ** .9 * env(t, .025, .3, .1) * (h < 3 + 13 * Math.min(1, t * 14) ? 1 : 0), { vib: .003, det: [-.002, .002] }), sr, .008),
  bass: (sr, f) => soft(ring(buf(sr, .9), sr, f, [[1, .85, 3.4], [2, .32, 6], [3, .12, 9], [4, .05, 14]]), sr, .004),
  pluck: (sr, f) => soft(ring(buf(sr, .6), sr, f, Array.from({ length: 7 }, (_, i) => [i + 1, .5 / (i + 1) ** 1.6, 6 + i * 2.5])), sr, .003),
  strings: (sr, f) => soft(wave(sr, 1.7, f, (h, t, q) => .2 / h * env(t, .14, 1, .3) * Math.exp(-q / 2600), { vib: .004, det: [-.004, 0, .005] }), sr, .02),
  brass: (sr, f) => soft(wave(sr, .8, f, (h, t) => .34 / h ** .8 * env(t, .03, .4, .13) * (h < 2 + 12 * Math.min(1, t * 9) ? 1 : 0), { det: [0, .005] }), sr, .01),
};

VOICES.gold = VOICES.star;

const pass = (o, sr, f, high) => { let y = 0; const k = 1 - Math.exp(-TAU * f / sr); for (let i = 0; i < o.length; i++) { y += k * (o[i] - y); o[i] = high ? o[i] - y : y; } return o; };
const hiss = (sr, s, e) => { const o = buf(sr, s); for (let i = 0; i < o.length; i++) o[i] = noise() * e(i / sr); return o; };
const mix = (a, b, k = 1) => { for (let i = 0; i < Math.min(a.length, b.length); i++) a[i] += b[i] * k; return a; };
const thump = (sr, s, f0, f1, d, a) => { const o = buf(sr, s); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; ph += TAU * (f1 + (f0 - f1) * Math.exp(-t * 26)) / sr; o[i] = Math.sin(ph) * a * Math.exp(-t * d); } return o; };
const crackle = (sr, s, n, a, late = .15) => { const o = buf(sr, s); for (let k = 0; k < n; k++) { const at = (late + (s - late - .02) * Math.abs(noise())) * sr | 0, g = a * (.3 + .7 * Math.abs(noise())) * (1 - at / o.length), len = 30 + 60 * Math.abs(noise()); for (let i = 0; i < len && at + i < o.length; i++) o[at + i] += noise() * g * (1 - i / len) ** 2; } return pass(o, sr, 1800, true); };

export const NOISES = {
  boom0: sr => mix(mix(pass(hiss(sr, 1.3, t => Math.exp(-t * 9)), sr, 620), thump(sr, .5, 120, 46, 9, .8)), crackle(sr, 1.3, 46, .5), .5),
  boom1: sr => mix(mix(pass(hiss(sr, 1.2, t => Math.exp(-t * 12)), sr, 900), thump(sr, .4, 150, 55, 11, .7)), crackle(sr, 1.2, 70, .4, .1), .5),
  boom2: sr => mix(mix(pass(hiss(sr, 1.8, t => Math.exp(-t * 6)), sr, 380), thump(sr, .8, 90, 38, 6, 1)), crackle(sr, 1.8, 40, .5, .25), .5),
  strike: sr => mix(pass(pass(hiss(sr, .75, t => (t < .16 ? .5 + .5 * Math.abs(Math.sin(t * 330)) : 1.15 * Math.exp(-(t - .16) * 7)) * Math.min(1, t * 60)), sr, 1500, true), sr, 7500), crackle(sr, .75, 24, .5, .16), .6),
  whoosh: sr => pass(pass(hiss(sr, .5, t => Math.sin(Math.min(1, t / .5) * Math.PI) ** 2 * .8), sr, 700, true), sr, 2600),
  wind: sr => pass(pass(hiss(sr, .9, t => Math.sin(Math.min(1, t / .9) * Math.PI) ** 1.5 * .9), sr, 300, true), sr, 1200),
  kick: sr => thump(sr, .35, 150, 48, 13, 1), hat: sr => pass(hiss(sr, .09, t => Math.exp(-t * 55) * .6), sr, 6500, true),
  clap: sr => pass(pass(hiss(sr, .22, t => (Math.exp(-t * 26) + (t < .03 ? .5 : 0)) * .7), sr, 900, true), sr, 5200),
  crash: sr => pass(hiss(sr, 2.4, t => Math.exp(-t * 1.9) * .5 * Math.min(1, t * 200)), sr, 3600, true),
  timp: sr => mix(ring(buf(sr, 1.2), sr, 78, [[1, .9, 4], [1.5, .4, 6], [1.99, .3, 8]]), pass(hiss(sr, .1, t => Math.exp(-t * 60)), sr, 700), .8),
  tap: sr => ring(buf(sr, .12), sr, 900, [[1, .5, 60], [2.7, .25, 90]]),
  fuse: sr => pass(hiss(sr, .35, t => Math.exp(-t * 9) * .3), sr, 5200, true),
  // Тихие волны: восемь секунд по кругу, конец плавно переходит в начало.
  waves: sr => { const n = 8 * sr, o = pass(pass(hiss(sr, 9, () => 1), sr, 260, true), sr, 900); for (let i = 0; i < sr; i++) { const k = i / sr; o[i] = o[i] * Math.sqrt(k) + o[i + n] * Math.sqrt(1 - k); } for (let i = 0; i < n; i++) { const t = i / n * TAU; o[i] *= (.55 + .45 * Math.sin(2 * t)) * (.7 + .3 * Math.sin(3 * t + 1)); } return o.slice(0, n); },
  // Хлопки толпы на том берегу
  cheer: sr => { const o = buf(sr, 3.4); for (let k = 0; k < 520; k++) { const u = Math.abs(noise()), at = u * 3.1 * sr | 0, g = 1.1 * Math.min(1, u * 5) * (1 - u) ** .7 * (.4 + Math.abs(noise())); for (let i = 0; i < 420 && at + i < o.length; i++) o[at + i] += noise() * g * Math.exp(-i / 70); } return pass(pass(o, sr, 700, true), sr, 3400); },
};
// Звук по имени: 'lamp:72' это голос на ноте 72, 'boom0' это шум.
export const synth = (key, sr) => { const [v, m] = key.split(':'); return m ? VOICES[v](sr, hz(+m)) : NOISES[v](sr); };
export function echo(sr, s = 2.1) { return [0, 1].map(() => { const o = hiss(sr, s, t => Math.exp(-t * 3.1) * Math.min(1, t * 90)); return pass(o, sr, 3600); }); }
