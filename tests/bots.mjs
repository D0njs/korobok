// Боты играют песню: видно, решает ли умение. node tests/bots.mjs [игр] [нот] [спичек] [стайки через запятую]
import { Sky, W, RULES } from '../src/sky.js';
import { BEASTS } from '../src/beasts.js';
import { piece } from '../src/melody.js';
import { SONGS } from '../src/songs.js';
import * as Tour from '../src/tour.js';

// Проба других чисел: SET='{"gift":15}' BOX='{"start":5}' WANT='[20,30]' node tests/bots.mjs tour
Object.assign(RULES, JSON.parse(process.env.SET || '{}')); Object.assign(Tour.BOX, JSON.parse(process.env.BOX || '{}')); if (process.env.WANT) Tour.WANT.splice(0, 9, ...JSON.parse(process.env.WANT));
const near = (s, x, y, r = 78) => s.lamps.filter(o => !o.state && Math.hypot(o.x - x, o.y - y) < r).length;
// Размер связной кучи: кого достанет цепь, если всё замрёт.
export function heap(s, x, y, R = BEASTS.lamp.R) {
  const left = new Set(s.lamps.filter(o => !o.state && o.y < s.H)), go = [];
  for (const o of left) if (Math.hypot(o.x - x, o.y - y) < 38 + o.r * .7) { go.push(o); left.delete(o); }
  for (let i = 0; i < go.length; i++) for (const o of left) if (Math.hypot(o.x - go[i].x, o.y - go[i].y) < R + o.r * .7) { go.push(o); left.delete(o); }
  return go.length;
}
const quiet = s => !s.busy && !s.flights.length && !s.lit.length && !s.fires.length;
export const BOTS = {
  random: s => { if (!quiet(s)) return; if ((s.w = (s.w || 0) + 1) < 90) return; s.w = 0; const o = s.lamps[s.rnd() * s.lamps.length | 0]; if (o) s.throw(o.x, o.y); },
  eye: s => { if (!quiet(s)) return; if ((s.w = (s.w || 0) + 1) < 100) return; s.w = 0; const o = s.lamps.reduce((a, b) => near(s, b.x, b.y) > near(s, a.x, a.y) ? b : a, s.lamps[0]); if (o) s.throw(o.x, o.y); },
  timer: s => { if (!quiet(s)) return; s.w = (s.w || 0) + 1; if (s.w < 60 || s.w % 10) return;
    let best = null, k = 0; for (const o of s.lamps) { const n = heap(s, o.x, o.y); if (n > k) { k = n; best = o; } }
    if (best && k >= Math.max(4, 22 - (s.w - 60) / 24)) { s.w = 0; s.throw(best.x, best.y); } },
  oracle: s => { if (!quiet(s)) return; s.w = (s.w || 0) + 1; if (s.w < 60 || s.w % 30) return;
    let best = null, k = 0;
    for (const o of s.lamps.filter((_, i) => i % 3 === 0)) { const c = s.clone(); c.ev = []; c.box = 5; c.notes = Array(400).fill(c.notes[0]).map((n, i) => s.notes[(s.n + i) % s.notes.length]); c.n = 0; c.throw(o.x, o.y); let got = 0; for (let i = 0; i < 1500 && !got; i++) { c.step(); for (const e of c.ev) if (e.type === 'end' || e.type === 'miss') got = e.chain || 1; c.ev.length = 0; } if (got > k) { k = got; best = o; } }
    if (best && k >= Math.max(4, 40 - (s.w - 60) / 12)) { s.w = 0; s.throw(best.x, best.y); } },
};
// Ветер: выбирает взмах, после которого огонь достанет больше всего новых фонариков.
function herdIn(s) {
  if (!s.puffs || !s.chain || (s.pw = (s.pw || 0) + 1) < 45) return; const R = BEASTS.lamp.R * (s.mods.R || 1), hot = [...s.lit, ...s.fires.filter(f => !f.to)], cold = s.lamps.filter(o => !o.state && o.y < s.H - 5); if (!hot.length) return;
  const reachN = pos => { const got = new Set(), go = [...hot]; for (let i = 0; i < go.length; i++) for (const o of cold) if (!got.has(o)) { const [x, y] = pos(o); const g = go[i], p = got.has(g) ? pos(g) : [g.x, g.y]; if (Math.hypot(p[0] - x, p[1] - y) < R + o.r * .7) { got.add(o); go.push(o); } } return got.size; };
  const now = reachN(o => [o.x, o.y]); let best = null, k = now + 2;
  for (const o of cold) { const f = hot.reduce((a, b) => Math.hypot(a.x - o.x, a.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? a : b), d = Math.hypot(f.x - o.x, f.y - o.y); if (d < R || d > 190) continue; const ux = (f.x - o.x) / d, uy = (f.y - o.y) / d, x = o.x - ux * 45, y = o.y - uy * 45;
    const n = reachN(q => { const t = Math.max(0, Math.min(1, ((q.x - x) * ux + (q.y - y) * uy) / 90)), far = Math.hypot(q.x - x - ux * 90 * t, q.y - y - uy * 90 * t), v = far < 95 ? 230 * (1 - far / 130) / 2.6 : 0; return [q.x + ux * v, q.y + uy * v]; }); if (n > k) { k = n; best = [x, y, ux * 90, uy * 90]; } }
  if (best) { s.pw = 0; s.puff(...best); }
}
BOTS.wind = s => { BOTS.timer(s); herdIn(s); };
// Живой игрок: бросает в самую густую кучу, ветром гонит к огню ближайший фонарик, не считая, и слегка мажет.
BOTS.human = s => {
  BOTS.eye(s); if (!s.puffs || !s.chain || s.lit.length > 4 || (s.pw = (s.pw || 0) + 1) < 55) return;
  const hot = [...s.lit, ...s.fires.filter(f => !f.to)], cold = s.lamps.filter(o => !o.state && o.y < s.H - 5); if (!hot.length || !cold.length) return;
  let d = 1e9, a, b; for (const f of hot) for (const o of cold) { const q = Math.hypot(f.x - o.x, f.y - o.y); if (q > 50 && q < d) { d = q; a = o; b = f; } } if (d > 170) return;
  s.pw = 0; const w = Math.atan2(b.y - a.y, b.x - a.x) + (s.rnd() - .5) * .9, x = a.x + (s.rnd() - .5) * 50 - Math.cos(w) * 45, y = a.y + (s.rnd() - .5) * 50 - Math.sin(w) * 45; s.puff(x, y, Math.cos(w) * 90, Math.sin(w) * 90);
};
export function game(bot, opt) {
  const s = new Sky(opt), chains = []; let gifts = 0;
  for (let i = 0; i < 60 * 240 && s.phase === 'play'; i++) { BOTS[bot](s); s.step(); for (const e of s.ev) { if (e.type === 'end') chains.push(e.chain); if (e.type === 'gift') gifts++; } s.ev.length = 0; }
  if (s.phase === 'won') chains.push(s.chain);
  return { won: s.phase === 'won', used: s.thrown, chains, t: s.t, gifts, left: s.box, n: s.n };
}
// Песня дня: сколько фонариков зажигают боты. node tests/bots.mjs daily [дней] [бот]
if (process.argv[1]?.endsWith('bots.mjs') && process.argv[2] === 'daily') {
  const N = +process.argv[3] || 22, bot = process.argv[4] || 'eye', l = Array.from({ length: N }, (_, i) => { const run = Tour.daily(20800 + i), song = SONGS[run.songs[0]], g = game(bot, { notes: piece(song, 999), bpm: song.bpm, herd: Tour.herd(run), box: run.box, seed: run.seed, H: 560, gift: Infinity }); return [g.chains.reduce((a, b) => a + b, 0), g.t]; }), s = l.map(x => x[0]).sort((a, b) => a - b);
  console.log('песня дня', bot.padEnd(7), 'фонариков: худший', s[0], 'середина', s[N / 2 | 0], 'лучший', s.at(-1), 'секунд', (l.reduce((a, x) => a + x[1], 0) / N).toFixed(0));
}
if (process.argv[1]?.endsWith('bots.mjs') && !['tour', 'daily'].includes(process.argv[2])) {
  const [games = 60, want = 26, box = 5, herd = 'lamp,lamp,lamp,lamp,lamp,lamp,lamp'] = process.argv.slice(2), song = SONGS.jingle;
  for (const bot of ['random', 'eye', 'timer', 'oracle']) {
    const N = bot === 'oracle' ? Math.min(6, +games) : +games, r = Array.from({ length: N }, (_, i) => game(bot, { notes: piece(song, +want), bpm: song.bpm, herd: herd.split(','), box: +box, seed: i * 7919 + 13 }));
    const all = r.flatMap(x => x.chains).sort((a, b) => a - b), q = p => all[Math.floor(all.length * p)];
    console.log(bot.padEnd(7), 'побед', (r.filter(x => x.won).length / N * 100).toFixed(0).padStart(3) + '%', 'цепь ср', (all.reduce((a, b) => a + b, 0) / all.length).toFixed(1), 'половина', q(.5), '90%', q(.9), 'макс', all.at(-1), 'спичек', (r.reduce((a, x) => a + x.used, 0) / N).toFixed(1), 'подарков', (r.reduce((a, x) => a + x.gifts, 0) / N).toFixed(1), 'секунд', (r.reduce((a, x) => a + x.t, 0) / N).toFixed(0));
  }
}
// Целые гастроли без экрана: докуда доходит игрок. node tests/bots.mjs tour [партий] [бот]
export function tour(bot, seed, log) {
  const run = Tour.begin(seed, false, +process.env.HEAT || 0); if (process.env.LAMPS) run.herd.length = +process.env.LAMPS; const r = Tour.dice(seed + 99); let t = 0;
  for (;;) {
    const song = SONGS[run.songs[run.stop % run.songs.length]], g = game(bot, { notes: piece(song, Tour.want(run)), bpm: song.bpm, herd: Tour.herd(run), box: run.box, seed: run.seed + run.stop * 101, mods: run.mods, H: +process.env.H || 560, gift: Tour.gift(run) });
    t += g.t; log?.push({ stop: run.stop, won: g.won, used: g.used, left: g.left, best: Math.max(0, ...g.chains), t: g.t, box: run.box });
    if (!g.won) return { stop: run.stop, t }; if (run.stop + 1 >= (+process.env.STOPS || Tour.STOPS)) return { stop: run.stop + 1, t };
    Tour.next(run, g.left, { one: g.used === 1 }); run.last.offers = Tour.offers(run, +(process.env.NOTES ?? 1e9)); do Tour.take(run, run.last.offers[r() * run.last.offers.length | 0]); while (run.last);
  }
}
if (process.argv[1]?.endsWith('bots.mjs') && process.argv[2] === 'tour') {
  const N = +process.argv[3] || 40, bots = process.argv[4] ? [process.argv[4]] : ['random', 'eye', 'timer', 'wind'];
  for (const bot of bots) {
    const logs = [], ends = Array.from({ length: N }, (_, i) => tour(bot, i * 7919 + 13, logs)), at = k => logs.filter(x => x.stop === k), avg = (l, f) => l.length ? (l.reduce((a, x) => a + f(x), 0) / l.length).toFixed(1) : '-';
    console.log(bot.padEnd(7), 'прошли все', (ends.filter(e => e.stop === Tour.STOPS).length / N * 100).toFixed(0) + '%', 'в среднем песен', avg(ends, e => e.stop), 'минут', (ends.reduce((a, e) => a + e.t, 0) / N / 60).toFixed(1));
    for (let k = 0; k < (+process.env.STOPS || Tour.STOPS); k++) console.log('   песня', k + 1, 'дошло', at(k).length, 'спето', at(k).filter(x => x.won).length, 'коробок', avg(at(k), x => x.box), 'истрачено', avg(at(k), x => x.used), 'лучшая цепь', avg(at(k), x => x.best), 'секунд', avg(at(k), x => x.t));
  }
}
