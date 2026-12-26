// Коробки (миры) и сборка слоёв. Слой n добавляется в петле n и остаётся до конца партии.
import { rng, BEAT, W, H } from './sim.js';

export const BOXES = [
  { id: 'kitchen', boss: 'snuffer', foes: [['mote', 10, 0], ['moth', 6, 1], ['soot', 3, 3]], hazards: [['drop', 1]] },
];

const COST = { mote: 1, moth: 1.2, soot: 3, spider: 1.8, beetle: 3, ball: 2.6 };

export function buildLayer(run, n) {
  const r = rng(run.seed ^ Math.imul(n + 7, 0x85EBCA6B)), out = [];
  const kinds = run.box.foes.filter(k => k[2] <= n);
  let budget = 3 + n * 0.55 + run.heat * 0.5, i = 0;
  const base = r() * Math.PI * 2;
  while (budget > 0.6) {
    const total = kinds.reduce((s, k) => s + k[1], 0);
    let k = r() * total, j = 0;
    while (j < kinds.length - 1 && (k -= kinds[j][1]) > 0) j++;
    const kind = kinds[j][0];
    const a = base + (r() - 0.5) * 1.6 + (r() < 0.25 ? Math.PI : 0);
    out.push({ id: n * 100 + i++, layer: n, kind, a, side: r() < 0.5 ? -1 : 1, t: 15 + Math.floor(r() * 11) * BEAT });
    budget -= COST[kind];
  }
  for (const [kind, from] of run.box.hazards) if (n >= from && r() < 0.7) {
    const t = (4 + Math.floor(r() * 16)) * BEAT;
    out.push(kind === 'draft'
      ? { id: n * 100 + i++, layer: n, kind, y: 60 + r() * (H - 120), dir: r() < 0.5 ? -1 : 1, t }
      : { id: n * 100 + i++, layer: n, kind, x: 30 + r() * (W - 60), t });
  }
  return out;
}
