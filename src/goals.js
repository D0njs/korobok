// Достижения, заказы фабрики, искры, звёзды, коробок дня. Чистые функции: ничего не хранят и не меняют.
//
// Порядок после партии: s = summary(run); s.stars = starsOf(run); s.daily = дата или null;
// искры = sparksOf(s); totals = addTotals(totals, s); новые = newGoals(totals, s, have); заказ += orderGain(order, s).
import { rng } from './sim.js';
import { MATCHES } from './matches.js';
import { BOXES } from './boxes.js';

const SUM = ['kills', 'flashes', 'liveFlashes', 'leaks', 'perfect', 'outs', 'saves', 'lassos', 'gold', 'healed', 'rule', 'far', 'debts', 'bosses'];
const TOP = ['score', 'bestCombo', 'bestFlash', 'bestStreak', 'maxLvl'];
const MAPS = ['byFoe', 'byMatch', 'used'];
const size = o => Object.keys(o).length;

// Всё важное о партии одним плоским объектом.
export function summary(run) {
  const s = { box: run.box.id, boss: run.box.boss, heat: run.heat, endless: run.endless, won: run.phase === 'won', loops: run.n + 1, left: run.left || 0,
    candle: run.candle, score: run.score, bestCombo: run.bestCombo, sparksK: run.mods.sparks || 1, stars: 0, daily: null };
  for (const k of SUM) s[k] = run.stats[k] || 0;
  for (const k of TOP) s[k] ??= run.stats[k] || 0;
  for (const k of MAPS) s[k] = { ...run.stats[k] };
  return s;
}

// Сводная статистика за всё время.
export function emptyTotals() {
  const t = { runs: 0, wins: 0, loops: 0, dailies: 0, triple: 0, dry: 0, pure: 0, brink: 0, last: 0, few: 0, heat: 0, night: 0, wonBox: {}, starBox: {} };
  for (const k of [...SUM, ...TOP]) t[k] = 0;
  for (const k of MAPS) t[k] = {};
  return t;
}
export function addTotals(t, s) {
  const o = { ...t, wonBox: { ...t.wonBox }, starBox: { ...t.starBox } };
  o.runs++; o.loops += s.loops;
  if (s.daily) o.dailies++;
  for (const k of SUM) o[k] += s[k];
  for (const k of TOP) o[k] = Math.max(o[k], s[k]);
  for (const k of MAPS) { o[k] = { ...t[k] }; for (const id in s[k]) o[k][id] = (o[k][id] || 0) + s[k][id]; }
  if (s.endless) o.night = Math.max(o.night, s.loops);
  if (!s.won) return o;
  o.wins++;
  o.wonBox[s.box] = (o.wonBox[s.box] || 0) + 1;
  o.starBox[s.box] = Math.max(o.starBox[s.box] || 0, s.stars);
  o.heat = Math.max(o.heat, s.heat);
  if (s.stars > 2) o.triple++;
  if (!s.outs) o.dry++;
  if (!s.leaks) o.pure++;
  if (s.candle === 1) o.brink++;
  if (!s.left) o.last++;
  if (size(s.used) <= 3) o.few++;
  return o;
}

// Звёзды за непотраченные спички. В неполном коробке спичек меньше, поэтому и мерка мягче.
export const starsOf = run => (run.phase === 'won' ? Math.min(3, 1 + run.left + (run.loops < 12 ? 1 : 0)) : 0);

// Искры за партию: немного за каждую петлю, больше за чистоту, вспышки и победу; жар прибавляет по 8% за ступень.
export function sparksOf(s) {
  const base = s.loops * 2 + s.kills * 0.07 + s.liveFlashes * 0.4 + s.perfect * 1.5 + s.gold * 0.35 + s.bosses * 12 + s.stars * 8;
  return Math.max(1, Math.round(base * (1 + s.heat * 0.08) * s.sparksK));
}

// Достижения. value(totals, s): сколько уже набрано, готово при value >= need. Сводка уже включает последнюю партию.
const G = (id, need, reward, value) => ({ id, need, reward, value });
export const GOALS = [
  G('firstWin', 1, 40, t => t.wins),
  G('attic', 1, 40, t => t.wonBox.attic || 0),
  G('forest', 1, 50, t => t.wonBox.forest || 0),
  G('sea', 1, 60, t => t.wonBox.sea || 0),
  G('theatre', 1, 70, t => t.wonBox.theatre || 0),
  G('blizzard', 1, 80, t => t.wonBox.blizzard || 0),
  G('triple', 1, 40, t => t.triple),
  G('stars18', 18, 150, t => Object.values(t.starBox).reduce((a, b) => a + b, 0)),
  G('kills1000', 1000, 40, t => t.kills),
  G('kills5000', 5000, 70, t => t.kills),
  G('kills25000', 25000, 150, t => t.kills),
  G('flash100', 100, 30, t => t.liveFlashes),
  G('flash1000', 1000, 80, t => t.liveFlashes),
  G('flash5', 5, 30, t => t.bestFlash),
  G('flash10', 10, 80, t => t.bestFlash),
  G('combo25', 25, 30, t => t.bestCombo),
  G('combo60', 60, 60, t => t.bestCombo),
  G('combo150', 150, 120, t => t.bestCombo),
  G('clean3', 3, 30, t => t.bestStreak),
  G('clean6', 6, 70, t => t.bestStreak),
  G('pure', 1, 150, t => t.pure),
  G('dry', 3, 50, t => t.dry),
  G('brink', 1, 50, t => t.brink),
  G('last', 1, 40, t => t.last),
  G('five', 5, 50, t => t.maxLvl),
  G('few', 1, 60, t => t.few),
  G('kinds12', 12, 50, t => size(t.used)),
  G('kinds24', 24, 150, t => size(t.used)),
  G('far200', 200, 30, t => t.far),
  G('debts100', 100, 40, t => t.debts),
  G('gold300', 300, 70, t => t.gold),
  G('lassos50', 50, 50, t => t.lassos),
  G('saves25', 25, 50, t => t.saves),
  G('healed30', 30, 50, t => t.healed),
  G('beetles50', 50, 50, t => t.byFoe.beetle || 0),
  G('wolves100', 100, 60, t => t.byFoe.wolf || 0),
  G('heat5', 5, 100, t => t.heat),
  G('heat10', 10, 300, t => t.heat),
  G('night20', 20, 100, t => t.night),
  G('daily7', 7, 70, t => t.dailies),
];
// Какие достижения открылись только что.
export const newGoals = (t, s, have) => GOALS.filter(g => !have.includes(g.id) && g.value(t, s) >= g.need).map(g => g.id);

// Заказы фабрики: [вид, сколько на первом круге, вес, есть ли уточнение]. Сколько партия добавила: orderGain.
const ORDERS = [
  ['kills', 220, 3], ['foe', 60, 4, 'foes'], ['match', 45, 4, 'matches'], ['flashes', 12, 3], ['perfect', 4, 3], ['far', 40, 2], ['debts', 10, 1], ['boss', 1, 2, 'boxes'], ['loops', 18, 2],
];
const HOME = { matches: ['plain', 'long', 'fat', 'spark', 'storm', 'banger'], foes: ['mote', 'moth', 'soot', 'crumb'], boxes: ['kitchen'] };
const RARE = { soot: 0.35, ball: 0.4, crumb: 0.6, beetle: 0.35, burr: 0.4, jelly: 0.5, wolf: 0.6, mask: 0.6, twin: 0.8, spider: 0.6, bat: 0.8, flake: 1, moth: 0.7, mote: 1 };

// Заказ номер i. open (необязательно): { matches: [id], boxes: [id] }, что у игрока уже открыто; без него заказ выполним с нуля.
export function makeOrder(i, open) {
  const r = rng(Math.imul(i + 1, 2654435761) ^ 0x0DE5), have = { ...HOME };
  if (open && Array.isArray(open.matches) && open.matches.length) have.matches = open.matches;
  if (open && Array.isArray(open.boxes) && open.boxes.length) { have.boxes = open.boxes; have.foes = [...new Set(BOXES.filter(b => open.boxes.includes(b.id)).flatMap(b => b.foes.map(f => f[0])))]; }
  // Три соседних заказа всегда разные: вид берётся по кругу, а не наугад.
  const bag = ORDERS.slice(), lap = Math.floor(i / 3), q = rng(Math.imul(lap + 1, 40503) ^ 0x0DE5);
  let o = bag[0];
  for (let k = 0; k <= i % 3; k++) {
    let w = q() * bag.reduce((s, b) => s + b[2], 0), j = 0;
    while (j < bag.length - 1 && (w -= bag[j][2]) > 0) j++;
    o = bag.splice(j, 1)[0];
  }
  const [kind, base, , list] = o, size = 1 + Math.min(3, lap / 8) + r() * 0.5, arg = list ? have[list][Math.floor(r() * have[list].length)] : '';
  const raw = base * size * (kind === 'foe' ? RARE[arg] || 0.6 : 1), step = raw > 100 ? 10 : raw > 25 ? 5 : 1;
  return { id: i, kind, arg, need: Math.max(1, Math.round(raw / step) * step), got: 0, reward: Math.round((18 + 12 * size) / 2) * 2 };
}
export function orderGain(o, s) {
  switch (o.kind) {
    case 'foe': return s.byFoe[o.arg] || 0;
    case 'match': return s.byMatch[o.arg] || 0;
    case 'boss': return s.won && s.box === o.arg ? 1 : 0;
    case 'flashes': return s.liveFlashes;
    default: return s[o.kind] || 0;
  }
}

// Коробок дня: у всех одинаковый, со всеми видами спичек и без этикетки. К воскресенью он труднее. date: 'ГГГГ-ММ-ДД'.
export function daily(date) {
  let h = 2166136261;
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const r = rng(h), day = new Date(date + 'T12:00:00Z').getUTCDay();
  return { box: BOXES[Math.floor(r() * BOXES.length)].id, heat: [4, 0, 1, 1, 2, 2, 3][day] || 0, seed: h, label: 'swallow', pool: MATCHES.map(m => m.id) };
}
