// Кто плавает по небу: как летает стайка и что делает её салют.
// n: сколько в стайке, r: размер, R: радиус вспышки, hold: сколько секунд висят искры.
export const W = 390;
export const BEASTS = {
  lamp:     { n: 1, r: 17, R: 46, hold: .9, way: 'string' },
  gold:     { n: 1, r: 18, R: 52, hold: 1.0, way: 'string' },   // один на песню, возвращает спичку
  fish:     { n: 6, r: 16, R: 56, hold: 1.0, way: 'school' },
  crane:    { n: 3, r: 18, R: 26, hold: 1.4, way: 'vee', burst: 'fly' },
  rabbit:   { n: 3, r: 17, R: 50, hold: .9, way: 'hop', burst: 'hop' },
  jelly:    { n: 2, r: 19, R: 58, hold: 3.6, way: 'float' },
  star:     { n: 2, r: 18, R: 44, hold: .8, way: 'float', burst: 'rays' },
  hedgehog: { n: 2, r: 17, R: 46, hold: .8, way: 'float', burst: 'needles' },
  bee:      { n: 8, r: 9, R: 38, hold: .7, way: 'swarm' },
  cat:      { n: 1, r: 21, R: 70, hold: 1.1, way: 'float', burst: 'pull' },
  doll:     { n: 1, r: 22, R: 56, hold: .9, way: 'float', burst: 'split' },
  whale:    { n: 1, r: 38, R: 128, hold: 1.5, way: 'cross' },
  dragon:   { n: 14, r: 15, R: 44, hold: .8, way: 'snake' },
};

export const SLOW = { v: 1, w: 1 };
const TAU = Math.PI * 2, wrap = { school: 45, vee: 78, hop: 50, cross: 15, snake: 58 };

// Новая стайка. Поперечные входят сбоку, остальные поднимаются с берега.
export function flock(s, kind) {
  const b = BEASTS[kind], dir = s.rnd() < .5 ? -1 : 1, g = { kind, t: 0, dir, n: b.n, ph: s.rnd() * TAU, v: s.rnd() * 4 | 0 };
  g.y = s.H * (.08 + s.rnd() * .78); g.x = 60 + s.rnd() * (W - 120);
  g.vx = dir * (5 + s.rnd() * 7) * SLOW.v; g.vy = (s.rnd() - .5) * 9 * SLOW.v;
  g.a = s.rnd() * TAU; g.w = (s.rnd() < .5 ? -1 : 1) * (.08 + s.rnd() * .12) * SLOW.w; g.bend = (s.rnd() - .5) * .9;
  if (b.way === 'vee') g.slope = (s.rnd() - .6) * .7;
  if (b.way === 'snake') { g.y = s.H * (.3 + s.rnd() * .35); g.amp = 50 + s.rnd() * 40; }
  if (b.way === 'hop') g.y = s.H * (.35 + s.rnd() * .5);
  return g;
}

// Место i-го зверя в стайке: [x, y, поворот].
export function place(g, i, s) {
  const b = BEASTS[g.kind], m = (g.n - 1) / 2, k = i - m, run = wrap[b.way], far = 40 + b.r;
  const at = run ? run * g.t - i * 0 : 0, from = g.dir > 0 ? -far : W + far;
  switch (b.way) {
    case 'string': { const u = k * 44, c = Math.cos(g.a), n = Math.sin(g.a), q = g.bend * (k * k - m * m / 2) * 14; return [g.x + u * c - q * n, g.y + u * n * .8 + q * c, Math.sin(g.t * .9 + i) * .08]; }
    case 'school': { const x = from + g.dir * (at - i * 25), y = g.y + 26 * Math.sin(x / 62 + g.ph) + (i % 2 ? 17 : -17); return [x, y, .42 * Math.cos(x / 62 + g.ph) * g.dir]; }
    case 'vee': { const j = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0, x = from + g.dir * (at - Math.abs(j) * 34); return [x, g.y + g.slope * at * .55 + j * 30, 0]; }
    case 'hop': { const p = g.t / 1.15 - i * .3, h = Math.abs(Math.sin(p * Math.PI)); return [from + g.dir * (at - i * 46), g.y - 52 * h, g.dir * Math.cos((p % 1) * Math.PI) * -.5]; }
    case 'float': return [g.x + k * 96 + 9 * Math.sin(g.t * .7 + i * 2), g.y + (i % 2 ? 34 : -20) + 8 * Math.sin(g.t * 1.1 + i), g.kind === 'star' ? g.a * .8 + g.t * .3 + i : Math.sin(g.t * .8 + i) * .1];
    case 'swarm': { const a = i / g.n * TAU + g.t * 1.5 * g.dir, q = 27 + 5 * Math.sin(g.t * 3 + i * 2); return [g.x + q * Math.cos(a), g.y + q * .8 * Math.sin(a), 0]; }
    case 'cross': return [from + g.dir * at, g.y + 12 * Math.sin(g.t * .5), 0];
    case 'snake': { const d = at - i * 21, x = from + g.dir * d; return [x, g.y + g.amp * Math.sin(d / 58 + g.ph), Math.atan(g.amp / 58 * Math.cos(d / 58 + g.ph)) * g.dir]; }
  }
}

// Поперечные стайки однажды уходят за край. Последний зверь должен успеть.
export const gone = g => { const w = BEASTS[g.kind].way; return !!wrap[w] && wrap[w] * g.t > W + 130 + g.n * 46; };
export const drifts = g => !wrap[BEASTS[g.kind].way];
