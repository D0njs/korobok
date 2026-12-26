// Характер спичек в игре: цвет, форма пламени и то, что пляшет вокруг него.
import { MATCHES } from './matches.js';
import { hex } from './art-kit.js';

const sin = Math.sin, cos = Math.cos, cache = new Map();
const LOOK = {                                   // tall вытянутость, blue синее донышко, far дальность света
  long: { tall: 1.28 }, fat: { tall: 0.92, far: 1.12 }, needle: { tall: 1.5 }, cold: { blue: 0 }, moon: { blue: 0, far: 1.12 }, lantern: { far: 1.28 }, beacon: { far: 1.2 },
  ember: { noFlame: true, far: 0.92 }, stub: { tall: 0.8, far: 0.9 }, slow: { tall: 0.85 }, sulfur: { blue: 0 }, phoenix: { tall: 1.1, far: 1.1 },
};
export function matchInk(id) {
  let m = cache.get(id);
  if (!m) {
    const def = MATCHES.find(q => q.id === id) || { id, color: '#ffb347' }, rgb = hex(def.color), top = Math.max(...rgb, 0.01);
    const light = rgb.map(v => v / top * 0.60 + 0.40);
    m = { def, rgb, light, blue: 1, tall: 1, far: 1, ...LOOK[id], ink: { c1: [0.92, 0.70, 0.46], c2: rgb, c3: [1, 0.85, 0.6] } };
    cache.set(id, m);
  }
  return m;
}

// Приметы вида. s размер пламени, a прозрачность, left сколько осталось гореть (1..0).
export function tale(R, m, i, x, y, by, s, a, left, vx, vy, dt) {
  const t = R.time, c = m.rgb, fx = R.fx, go = dt > 0;
  switch (m.def.id) {
    case 'spark':
      R.shape(1, x, y, s * 1.9, s * 1.9, t * 5, 12, t * 2.2, 11, 1, 0.95, 0.72, 0.55 * a);
      if (go) for (let k = 0; k < 2; k++) { const q = fx.r() * 6.28, v = 90 + fx.r() * 90; fx.spark(x, y, cos(q) * v, sin(q) * v, 1.1, 0.26, 1, 0.93, 0.66); }
      break;
    case 'storm': R.shape(1, x, y, s * 1.55, s * 1.55, t * 3, 6, 0, 3, c[0], c[1], c[2], 0.75 * a); R.shape(1, x, y, s * 1.95, s * 1.95, -t * 2.2, 6, 0, 3, c[0], c[1], c[2], 0.4 * a); break;
    case 'banger': { const p = 0.5 + 0.5 * sin(t * (6 + 26 * (1 - left))); R.shape(1, x, y, s * (1.6 + 0.5 * p), s * (1.6 + 0.5 * p), 0, 4, 0.08, i, c[0], c[1], c[2], (0.3 + 0.6 * (1 - left)) * p * a); if (go && fx.r() < dt * 30) fx.spark(x, y, (fx.r() - 0.5) * 160, -60 - fx.r() * 90, 1.3, 0.3, 1, 0.8, 0.4); break; }
    case 'lasso': R.shape(1, x, y, s * 1.9, s * 1.9, t * 4, 6, 0, 26, c[0], c[1], c[2], 0.85 * a); break;
    case 'mirror': R.shape(1, x - s * 0.9, y - s * 0.8, s * 0.6, s * 0.6, t * 0.8, 5, 0, 4, 0.85, 0.95, 1, 0.8 * a * (0.5 + 0.5 * sin(t * 5))); R.shape(1, x + s * 0.9, y - s * 0.3, s * 0.45, s * 0.45, -t, 5, 0, 4, 0.85, 0.95, 1, 0.8 * a * (0.5 - 0.5 * sin(t * 5))); break;
    case 'lantern': R.shape(1, x, y, s * 3.4, s * 3.4, 0, 0, 0, 0, c[0], c[1], c[2], 0.22 * a); R.shape(1, x, y, s * 2.1, s * 2.1, t * 0.4, 6, 0, 8, c[0], c[1], c[2], 0.6 * a); break;
    case 'sulfur': if (go && fx.r() < dt * 22) fx.puff(x + (fx.r() - 0.5) * 8, y - 8, (fx.r() - 0.5) * 16, -30, 10, 1.0, 0.34, 0.95, 0.9, 0.25); break;
    case 'bolt': if (go && fx.r() < dt * 13) { const q = fx.r() * 6.28; fx.zap(x, y, x + cos(q) * s * 2.4, y + sin(q) * s * 2.4, 0.10, c); } break;
    case 'cold': R.shape(1, x, y, s * 1.8, s * 1.8, t * 0.7, 10, 0.2, 0, 0.75, 0.93, 1, 0.5 * a); if (go && fx.r() < dt * 16) fx.flake(x + (fx.r() - 0.5) * 16, y, 22, 0.8, 0.95, 1); break;
    case 'magnet': for (let k = 0; k < 2; k++) { const p = 1 - (t * 0.9 + k * 0.5) % 1; R.shape(1, x, y, s * (1.1 + 2.2 * p), s * (1.1 + 2.2 * p), 0, 4, 0.05, k, c[0], c[1], c[2], 0.5 * a * (1 - p)); } break;
    case 'comet': if (go) for (let k = 0; k < 2; k++) fx.spark(x + (fx.r() - 0.5) * 8, y + (fx.r() - 0.5) * 8, -vx * 26 + (fx.r() - 0.5) * 40, -vy * 26 + (fx.r() - 0.5) * 40, 1.3, 0.55, c[0], c[1], c[2]); break;
    case 'gold': if (go && fx.r() < dt * 10) fx.glint(x + (fx.r() - 0.5) * s * 3, y + (fx.r() - 0.5) * s * 3, 5 + fx.r() * 4, c); break;
    case 'twin': R.flame(x + s * 0.72, by - 1, s * 0.72, 0.42 + 0.12 * sin(t * 8), c[0], c[1], c[2], a, i * 0.17, 0.9, 1, 1); break;
    case 'phoenix': { const q = 0.95 + 0.30 * sin(t * 9); R.flame(x - 2, by - 1, s * 0.86, -q, c[0], c[1], c[2], a, 0.7, 1.15, 1, 0); R.flame(x + 2, by - 1, s * 0.86, q, c[0], c[1], c[2], a, 0.2, 1.15, 1, 0); break; }
    case 'ember': { const p = 0.75 + 0.25 * sin(t * 4 + i); R.shape(1, x, y, s * 1.05, s * 0.95, t * 0.2, 0, 0, 0, 1, 0.42, 0.10, 1.25 * p * a); R.shape(1, x, y, s * 0.5, s * 0.45, 0, 0, 0, 0, 1, 0.85, 0.5, 1.1 * p * a); if (go && fx.r() < dt * 14) fx.ember(x, y, 12, 1, 0.5, 0.15, 1); break; }
    case 'beacon': for (let k = 0; k < 2; k++) { const q = t * 2.1 + k * Math.PI; R.shape(1, x + cos(q) * 38, y + sin(q) * 38, 40, 9, q + Math.PI, 1, 0, 0, c[0], c[1], c[2], 0.42 * a); } break;
    case 'needle': R.shape(1, x, y - s * 0.4, 1.4, s * 2.2, 0, 0, 0, 0, 1, 1, 1, 0.9 * a); break;
    case 'wax': if (go && fx.r() < dt * 7) fx.drop(x + (fx.r() - 0.5) * 6, by + 3, 0, 14, 2.2, 0.7, 1, 0.9, 0.7); break;
    case 'moon': R.shape(1, x, y - 2, s * 1.9, s * 1.9, 0.9, 15, 0.30, 0, 0.92, 0.95, 1, 0.60 * a); break;
    case 'slow': { const p = (t * 0.45 + i * 0.3) % 1; R.shape(1, x, y, s * (0.8 + 2 * p), s * (0.8 + 2 * p), 0, 6, 0, 10, c[0], c[1], c[2], 0.55 * a * (1 - p)); break; }
  }
}
