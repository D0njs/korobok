// Коробки (миры): сколько света нужно столам, кто сидит в темноте, правило мира и босс. Ступени жара.
import { NODES, EDGES, CELLS, L } from './table.js';

export const BOXES = [
  { id: 'kitchen', boss: 'snuffer', rule: 'burner', foes: ['mote', 'mote', 'moth', 'soot', 'ball'] },
  { id: 'attic', boss: 'queen', rule: 'dust', foes: ['mote', 'moth', 'spider', 'spider', 'soot'] },
  { id: 'forest', boss: 'owl', rule: 'wind', foes: ['mote', 'bat', 'bat', 'burr', 'beetle'] },
  { id: 'sea', boss: 'angler', rule: 'tide', foes: ['mote', 'jelly', 'jelly', 'spider', 'ball'] },
  { id: 'theatre', boss: 'puppet', rule: 'spot', foes: ['mote', 'mask', 'moth', 'soot', 'mask'] },
  { id: 'blizzard', boss: 'winter', rule: 'ice', foes: ['mote', 'wolf', 'flake', 'soot', 'wolf'] },
].map((b, i) => ({ ...b, no: i, bossNight: run => run.setBoss() }));
const GOAL = [260, 480, 850, 1500, 2300, 3700, 6000, 10500];

export const HEATS = ['calm', 'drafty', 'hungry', 'thrifty', 'grudge', 'thin', 'vanguard', 'damp', 'fury', 'swarm', 'short'].map(id => ({ id }));

// Тени сидят в клетках. hp: сколько соседних спичек должно сгореть; armor: берёт только закрытая клетка, взрыв, молния, игла; damp: рядом с ней спички дают вдвое меньше.
// onNight: что делает уцелевшая после чирка.
const eat = (run, f) => { const e = CELLS[f.cell].edges.find(i => { const s = run.at(i); return s && s.state === 'lay'; }); if (e === undefined) return; const s = run.at(e); run.sticks.splice(run.sticks.indexOf(s), 1); run.emit('eat', s.x, s.y, { uid: s.uid, by: f.uid }); };
const hop = (run, f) => { const to = CELLS[f.cell].near.filter(c => !run.shadows.some(q => q.cell === c)); if (!to.length) return; f.cell = to[run.int(to.length)]; run.emit('move', CELLS[f.cell].x, CELLS[f.cell].y, { uid: f.uid, cell: f.cell }); };
export const FOES = {
  mote: { hp: 1, pts: 20 },
  moth: { hp: 1, pts: 30, onNight: hop },
  soot: { hp: 3, pts: 70 },
  spider: { hp: 2, pts: 40, onNight: eat },
  beetle: { hp: 1, pts: 80, armor: true },
  ball: { hp: 2, pts: 30, onDead(run, f) { for (const c of CELLS[f.cell].near) if (!run.shadows.some(q => q.cell === c && !q.dead)) run.spawn('crumb', c); } },
  crumb: { hp: 1, pts: 15 },
  bat: { hp: 1, pts: 35, onNight(run, f) { hop(run, f); hop(run, f); } },
  burr: { hp: 2, pts: 50, damp: true },
  jelly: { hp: 2, pts: 45, onNight(run, f) { f.hp = f.max; } },
  mask: { hp: 2, pts: 50, armor: true },
  flake: { hp: 1, pts: 25 },
  wolf: { hp: 2, pts: 50, onNight(run, f) { hop(run, f); eat(run, f); } },
};

// Правила миров. touch(run, prop) огонь дошёл до вещи, mult(run, s) множитель жара, dead(run, f), warm(run, node), night(run) после чирка.
export const RULES = {
  // Конфорка: доведи огонь, и она полыхнёт: к счёту +6, тени вокруг сгорят.
  burner: { set(run) { run.props = [{ kind: 'burner', node: run.spot(n => n.out.length === 6), on: false }]; }, touch(run, p) { const n = NODES[p.node]; p.on = true; run.emit('burner', n.x, n.y, { node: p.node }); run.plus(6, n.x, n.y, 'burner'); run.boom(n.x, n.y, L * 0.8); } },
  dust: { set() {}, dead(run, f) { for (const c of CELLS[f.cell].near) run.after(8, () => run.hit(c, 1)); } },
  // Ветер переносит огонь через пустое ребро по своему направлению. После каждого чирка он меняется.
  wind: {
    set(run) { run.wind = run.int(6) + 1; }, night(run) { run.wind = run.int(6) + 1; run.emit('wind', 0, 0, { dir: run.wind }); },
    warm(run, node) { const a = (run.wind - 1) * Math.PI / 3, p = NODES[node], q = NODES.find(n => Math.hypot(n.x - p.x - Math.cos(a) * L, n.y - p.y - Math.sin(a) * L) < 4); if (!q || run.gusts.has(node)) return; run.gusts.add(node); if (q.out.some(e => { const s = run.at(e); return s && s.state === 'lay'; })) { run.emit('spark', p.x, p.y, { x2: q.x, y2: q.y, wait: 12 }); run.after(12, () => run.warm(q.id)); } },
  },
  tide: { set(run) { this.night(run); }, night(run) { const k = 2 + (run.n >> 1); run.wet = run.shuffle(NODES.map(n => n.id)).slice(0, k); run.emit('tide', 0, 0); } },
  spot: { set(run) { run.props = [{ kind: 'spot', cell: run.int(CELLS.length) }]; }, night(run) { run.props = [{ kind: 'spot', cell: run.int(CELLS.length) }]; run.emit('spot', 0, 0); }, mult(run, s) { const p = run.props[0], c = CELLS[p.cell]; return Math.hypot(c.x - s.x, c.y - s.y) < 62 ? 3 : 1; } },
  // Лёд: первое касание огня только топит его.
  ice: { set(run) { run.wet = run.shuffle(NODES.map(n => n.id)).slice(0, 4 + (run.n >> 1)); }, hiss(run, node) { if (!run.wet.includes(node)) return; run.after(20, () => { run.wet = run.wet.filter(n => n !== node); run.plus(2, NODES[node].x, NODES[node].y, 'ice'); run.warm(node); }); } },
};

export function layTable(run) {
  const n = run.n;
  run.goal = Math.round((n < 8 ? GOAL[n] : GOAL[7] * 1.7 ** (n - 7)) * (1 + 0.18 * run.heat) * (1 + 0.12 * run.box.no) / 10) * 10;
  RULES[run.box.rule].set(run);
  const kinds = run.box.foes.slice(0, 2 + Math.ceil(n * 0.6)), k = Math.min(9, 2 + Math.round(n * 0.7));
  const cells = run.shuffle(CELLS.filter(c => c.near.length > 1).map(c => c.id));
  for (let i = 0; i < k; i++) run.spawn(kinds[run.int(kinds.length)], cells[i]);
  if (n % 4 === 3) run.setBoss(true);
}
