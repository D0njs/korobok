// Спички и этикетки. Уровень l = сколько таких в коробке (не больше пяти): чем больше, тем сильнее каждая.
// Поля спички (число или функция от уровня): heat жар (умножается на счёт), slow во сколько раз дольше горит, color, weight как часто попадается, cost цена в мастерской (0: открыта сразу).
//   glow прибавка к множителю соседок, rush сколько добавляет к счёту каждой загоревшейся, пока горит сама, ring прибавка за закрытую клетку, pane клетке хватает двух сторон,
//   wait загорается последней, copy повторяет прошлую спичку.
// Крючки: onLight(run, s, l) загорелась, onEnd(run, s, l, far) догорела у узла far, onRest(run, s, l) чирок прошёл, а она цела.
import { NODES, EDGES, L } from './table.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const touch = (s, q) => { const a = EDGES[s.e], b = EDGES[q.e]; return a.a === b.a || a.a === b.b || a.b === b.a || a.b === b.b; };

export const MATCHES = [
  { id: 'plain', color: '#ffb347', weight: 10, cost: 0, heat: 10 },
  // Каминная: пока горит, каждая новая спичка прибавляет к счёту больше.
  { id: 'long', color: '#ff8a3c', weight: 8, cost: 0, heat: 12, slow: 4.5, rush: l => (l > 2 ? 2 : 1) },
  { id: 'fat', color: '#ff5a36', weight: 8, cost: 0, heat: l => 26 + 9 * l, slow: 1.3 },
  // Бенгальская: искры перелетают через пустоту.
  {
    id: 'spark', color: '#fff2b0', weight: 7, cost: 0, heat: 10,
    onLight(run, s, l) { run.sticks.filter(q => q.state === 'lay' && q !== s && !touch(s, q) && far(s, q) < L * 2.4).sort((a, b) => far(s, a) - far(s, b) || a.uid - b.uid).slice(0, 1 + (l >> 1)).forEach((q, i) => run.throwSpark(s.x, s.y, q, 16 + i * 5)); },
  },
  // Штормовая горит и в луже, и под колпаком: там втрое жарче.
  { id: 'storm', color: '#ff7a59', weight: 6, cost: 0, heat: l => 14 + 4 * l, onLight(run, s, l) { if (run.dry(EDGES[s.e].a) || run.dry(EDGES[s.e].b)) run.plus(3 + l, s.x, s.y, 'storm'); } },
  { id: 'banger', color: '#ff4f6d', weight: 6, cost: 0, heat: l => 10 + 3 * l, onEnd(run, s, l) { run.boom(s.x, s.y, L * (0.95 + 0.12 * l)); } },
  { id: 'lasso', color: '#ffd23f', weight: 6, cost: 60, heat: 10, ring: l => 2 + l },
  { id: 'mirror', color: '#8fe3ff', weight: 6, cost: 90, heat: 10, copy: true },
  { id: 'lantern', color: '#ffe066', weight: 6, cost: 120, heat: 6, glow: l => 0.6 + 0.2 * l },
  { id: 'sulfur', color: '#d9e021', weight: 6, cost: 160, heat: l => 8 + 2 * l, pane: true },
  // Молния бьёт по теням где угодно.
  {
    id: 'bolt', color: '#7ab8ff', weight: 6, cost: 200, heat: l => 10 + 2 * l,
    onLight(run, s, l) { run.shadows.filter(f => !f.dead).slice(0, l).forEach((f, i) => run.after(6 + i * 6, () => { const c = run.cellAt(f); run.emit('zap', s.x, s.y, { x2: c.x, y2: c.y }); run.hit(f.cell, 2, true); })); },
  },
  { id: 'cold', color: '#b8e8ff', weight: 5, cost: 250, heat: l => 20 + 10 * l, wait: true },
  // Магнит вытягивает из коробка ещё спичку и кладёт её дальше по пути огня.
  { id: 'magnet', color: '#c77dff', weight: 5, cost: 300, heat: 10, onEnd(run, s, l, node) { for (let i = 0; i < (l > 3 ? 2 : 1); i++) run.draw(node); } },
  // Комета летит дальше по прямой, через пустоту, до следующей спички.
  {
    id: 'comet', color: '#ff9ff3', weight: 5, cost: 360, heat: l => 10 + 5 * l, slow: 0.6,
    onEnd(run, s, l, node) {
      const a = NODES[s.from], b = NODES[node], dx = b.x - a.x, dy = b.y - a.y;
      for (let i = 1; i < 6; i++) { const n = NODES.find(q => Math.hypot(q.x - b.x - dx * i, q.y - b.y - dy * i) < 4); if (!n) return; if (n.out.some(e => { const q = run.at(e); return q && q.state === 'lay'; })) { run.emit('spark', b.x, b.y, { x2: n.x, y2: n.y, wait: 6 + i * 4 }); run.after(6 + i * 4, () => run.warm(n.id)); return; } }
    },
  },
  { id: 'gold', color: '#ffc400', weight: 5, cost: 420, heat: l => 8 + 4 * l, onLight(run, s, l) { run.stats.gold += 1 + (l >> 1); run.emit('gold', s.x, s.y, { n: 1 + (l >> 1) }); } },
  // Двойняшка сгорает дважды: туда и обратно.
  { id: 'twin', color: '#ff7eb6', weight: 5, cost: 480, heat: l => 9 + 3 * l, onEnd(run, s, l, node) { if (s.again) return; s.again = true; s.state = 'lay'; run.ignite(s, node); } },
  { id: 'stub', color: '#ff6b35', weight: 5, cost: 560, heat: 4, slow: 0.5, onLight(run, s, l) { run.plus(2 + l, s.x, s.y, 'stub'); } },
  { id: 'phoenix', color: '#ff3d00', weight: 5, cost: 640, heat: l => 10 + 4 * l, onEnd(run, s) { if (!run.hand.includes(s.uid)) { run.hand.push(s.uid); run.emit('back', s.x, s.y, { uid: s.uid }); } } },
  // Уголёк остаётся тлеть и сам вспыхивает при следующем чирке.
  { id: 'ember', color: '#ff8552', weight: 5, cost: 730, heat: l => 6 + 3 * l, onEnd(run, s) { s.state = 'ember'; } },
  // Маяк считает спички, лежащие в ту же сторону.
  { id: 'beacon', color: '#64dfdf', weight: 5, cost: 830, heat: 8, onLight(run, s, l) { const n = Math.min(3 + l, run.sticks.filter(q => q !== s && Math.abs(q.ang - s.ang) < 0.01).length); if (n) run.plus(n, s.x, s.y, 'beacon'); } },
  // Игла: соседние тени сгорают с одного касания, и каждая прибавляет к счёту.
  { id: 'needle', color: '#e0e0ff', weight: 5, cost: 960, heat: l => 10 + 2 * l, onLight(run, s, l) { for (const c of EDGES[s.e].cells) for (const f of run.shadows) if (f.cell === c && !f.dead) { run.plus(1 + l, s.x, s.y, 'needle'); run.hit(c, 9, true); } } },
  { id: 'wax', color: '#fff1c1', weight: 4, cost: 1100, heat: 12, onRest(run, s, l) { run.match(s.uid).grow += 12 + 6 * l; run.emit('grow', s.x, s.y, { uid: s.uid }); } },
  { id: 'moon', color: '#cfd8ff', weight: 4, cost: 1280, heat: 12, onLight(run, s, l) { run.plus(Math.round((3 + l) * (1 - run.day)), s.x, s.y, 'moon'); } },
  // Тихоня крепнет навсегда: каждый раз, как сгорит.
  { id: 'slow', color: '#b5651d', weight: 4, cost: 1500, heat: 8, slow: 1.6, onEnd(run, s, l) { run.match(s.uid).grow += 3 + l; run.emit('grow', s.x, s.y, { uid: s.uid }); } },
];

// Этикетки: одна наклеена на коробок сразу, остальные находишь по пути. Крючки: onTable, onStrike(run, node), onHeat(run, s, E { heat, k }), onLight(run, s), onWindow(run, cell), onFlash(run, s), onDead(run, f).
export const LABELS = [
  { id: 'swallow', onStrike(run) { run.count += 3; } },
  { id: 'bear', goal: 'firstWin', onTable(run) { run.strikes++; } },
  { id: 'rocket', goal: 'count25', onHeat(run, s, E) { if (run.lit.size % 5 === 0) E.k *= 3; } },
  { id: 'cat', goal: 'kinds12', onTable(run) { run.handMax = 9; } },
  { id: 'sun', goal: 'windows50', onWindow(run, c) { run.plus(3, 0, 0, 'label'); } },
  { id: 'ship', goal: 'attic', onHeat(run, s, E) { if (run.strikes === 3) E.k *= 1.6; } },
  { id: 'fox', goal: 'flash100', onFlash(run, s) { run.plus(4, s.x, s.y, 'label'); } },
  { id: 'rooster', goal: 'count50', onHeat(run, s, E) { if (run.strikes === 1) E.k *= 2.5; } },
  { id: 'whale', goal: 'lit1000', onHeat(run, s, E) { if (Math.abs(EDGES[s.e].ang) < 0.01) E.heat += 14; } },
  { id: 'mushroom', goal: 'forest', onDead(run) { run.plus(3, 0, 0, 'label'); } },
  { id: 'doll', goal: 'five', onLight(run, s) { if (run.sticks.filter(q => q.type === s.type && run.lit.has(q.e)).length === 1) run.plus(1, s.x, s.y, 'label'); } },
  { id: 'horseshoe', goal: 'gold300', onHeat(run, s, E) { if (s.type === 'plain') E.heat += 16; } },
];
