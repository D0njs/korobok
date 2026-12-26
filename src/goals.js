// Достижения, заказы фабрики, искры, звёзды, коробок дня. Чистые функции: ничего не хранят и не меняют.
//
// Порядок после партии: s = summary(run); s.stars = starsOf(run); s.daily = дата или null;
// искры = sparksOf(s); totals = addTotals(totals, s); новые = newGoals(totals, s, have); заказ += orderGain(order, s).
import { MATCHES } from './matches.js';
import { BOXES } from './boxes.js';

const rng = seed => () => { let t = seed = seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SUM = ['kills', 'lit', 'windows', 'flashes', 'gold', 'saved', 'tables'];
const TOP = ['score', 'bestCount', 'bestGain', 'maxLvl', 'thrift', 'labels'];
const MAPS = ['byFoe', 'byMatch'];
const size = o => Object.keys(o).length;

// Всё важное о партии одним плоским объектом.
export function summary(run) {
  const q = run.stats, won = run.phase === 'won', kinds = [...new Set(run.own.map(m => m.type))].filter(id => id !== 'plain');
  return { box: run.box.id, heat: run.heat, endless: !!run.endless, won, score: run.score, stars: 0, daily: null,
    kills: q.dead, lit: q.lit, windows: q.windows, flashes: q.flashes, gold: q.gold, saved: q.saved, tables: run.n + (won ? 1 : 0),
    bestCount: q.bestCount, bestGain: q.bestGain, maxLvl: Math.max(1, ...kinds.map(id => run.level(id))), thrift: q.saved, labels: run.labels.length, kinds: kinds.length,
    byFoe: { ...q.byFoe }, byMatch: { ...q.byMatch } };
}

// Сводная статистика за всё время.
export function emptyTotals() {
  const t = { runs: 0, wins: 0, dailies: 0, triple: 0, few: 0, heat: 0, night: 0, wonBox: {}, starBox: {} };
  for (const k of [...SUM, ...TOP]) t[k] = 0;
  for (const k of MAPS) t[k] = {};
  return t;
}
export function addTotals(t, s) {
  const o = { ...t, wonBox: { ...t.wonBox }, starBox: { ...t.starBox } };
  o.runs++;
  if (s.daily) o.dailies++;
  for (const k of SUM) o[k] += s[k];
  for (const k of TOP) o[k] = Math.max(o[k], s[k]);
  for (const k of MAPS) { o[k] = { ...t[k] }; for (const id in s[k]) o[k][id] = (o[k][id] || 0) + s[k][id]; }
  if (s.endless) o.night = Math.max(o.night, s.tables);
  if (!s.won) return o;
  o.wins++;
  o.wonBox[s.box] = (o.wonBox[s.box] || 0) + 1;
  o.starBox[s.box] = Math.max(o.starBox[s.box] || 0, s.stars);
  o.heat = Math.max(o.heat, s.heat);
  if (s.stars > 2) o.triple++;
  if (s.kinds <= 3) o.few++;
  return o;
}

// Звёзды за победу и сбережённые чирки.
export const STARS = [4, 9];
export const starsOf = run => (run.phase === 'won' ? 1 + STARS.filter(n => run.stats.saved >= n).length : 0);

// Искры за партию: за каждый стол, за красоту огня и за победу; каждая ступень жара прибавляет 8%.
export function sparksOf(s) {
  const base = s.tables * 4 + s.lit * 0.1 + s.windows * 0.5 + s.flashes * 0.4 + s.kills * 0.2 + s.gold * 0.3 + s.saved * 0.6 + s.stars * 8;
  return Math.max(3, Math.round(base * (1 + s.heat * 0.08)));
}

// Достижения. value(totals): сколько уже набрано, готово при value >= need. Сводка уже включает последнюю партию.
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
  G('count25', 25, 20, t => t.bestCount),
  G('count50', 50, 50, t => t.bestCount),
  G('count100', 100, 120, t => t.bestCount),
  G('gain1000', 1000, 20, t => t.bestGain),
  G('gain10000', 10000, 50, t => t.bestGain),
  G('gain50000', 50000, 120, t => t.bestGain),
  G('windows50', 50, 30, t => t.windows),
  G('windows500', 500, 80, t => t.windows),
  G('flash100', 100, 40, t => t.flashes),
  G('flash1000', 1000, 100, t => t.flashes),
  G('kills100', 100, 30, t => t.kills),
  G('kills1000', 1000, 80, t => t.kills),
  G('kills5000', 5000, 200, t => t.kills),
  G('lit1000', 1000, 40, t => t.lit),
  G('lit10000', 10000, 150, t => t.lit),
  G('oneStrike', 8, 60, t => t.thrift),
  G('thrift12', 12, 100, t => t.thrift),
  G('five', 5, 50, t => t.maxLvl),
  G('few', 1, 60, t => t.few),
  G('labels4', 4, 40, t => t.labels),
  G('kinds12', 12, 50, t => size(t.byMatch)),
  G('kinds24', 24, 150, t => size(t.byMatch)),
  G('gold300', 300, 70, t => t.gold),
  G('beetles50', 50, 50, t => t.byFoe.beetle || 0),
  G('heat5', 5, 100, t => t.heat),
  G('heat10', 10, 300, t => t.heat),
  G('night20', 20, 100, t => t.night),
  G('daily7', 7, 70, t => t.dailies),
];
// Какие достижения открылись только что.
export const newGoals = (t, s, have) => GOALS.filter(g => !have.includes(g.id) && g.value(t, s) >= g.need).map(g => g.id);

// Заказы фабрики: [вид, сколько на первом круге, вес, есть ли уточнение]. Сколько партия добавила: orderGain.
const ORDERS = [
  ['kills', 25, 3], ['foe', 12, 4, 'foes'], ['match', 12, 4, 'matches'], ['windows', 9, 3], ['flashes', 9, 3], ['boss', 1, 2, 'boxes'], ['tables', 9, 2], ['saved', 8, 2], ['count', 16, 2],
];
export const ORDER_KINDS = ORDERS.map(o => o[0]);
const foesOf = boxes => [...new Set(BOXES.filter(b => boxes.includes(b.id)).flatMap(b => b.foes))];
const RARE = { mote: 1, moth: 0.6, soot: 0.5, ball: 0.5 };

// Заказ номер i. open (необязательно): { matches: [id], boxes: [id] }, что у игрока уже открыто; без него заказ выполним с нуля.
export function makeOrder(i, open) {
  const r = rng(Math.imul(i + 1, 2654435761) ^ 0x0DE5), boxes = open?.boxes?.length ? open.boxes : ['kitchen'];
  const have = { boxes, foes: foesOf(boxes), matches: open?.matches?.length ? open.matches : MATCHES.filter(m => !m.cost).map(m => m.id) };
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
    case 'count': return s.bestCount >= o.need ? o.need : 0;      // за один чирк, накопить нельзя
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
