// Игроки для настройки сложности. node tests/player.mjs [мир] [жар] [партий]
//   random кладёт куда попало; line тянет цепочки; smart перебирает расклады и считает огонь вперёд, как думающий человек.
import { Run, NODES, EDGES, CELLS } from '../src/table.js';
import { MATCHES, LABELS } from '../src/matches.js';

export const clone = r => { const c = Object.create(Run.prototype); for (const k in r) if (k !== 'events') c[k] = r[k]; for (const k of ['sticks', 'shadows', 'props', 'own']) c[k] = r[k].map(o => ({ ...o })); c.hand = [...r.hand]; c.pile = [...r.pile]; c.wet = [...r.wet]; c.stats = structuredClone(r.stats); c.boss = r.boss && { ...r.boss }; c.events = []; return c; };
const burnt = r => { for (let i = 0; r.phase === 'burn' && i < 9000; i++) r.step(); return r; };
const gainOf = (r, node) => { const c = clone(r); c.bank = function () { this.phase = 'done'; }; if (!c.strike(node)) return 0; burnt(c); return c.gain; };
const nodesUsed = r => [...new Set(r.sticks.filter(s => s.state === 'lay' || s.state === 'ember').flatMap(s => [EDGES[s.e].a, EDGES[s.e].b]))];
const best = (r, list) => list.map(n => [gainOf(r, n), n]).sort((a, b) => b[0] - a[0])[0] || [0, 0];
const openEdges = r => { const u = nodesUsed(r); return (u.length ? [...new Set(u.flatMap(n => NODES[n].out))] : NODES[r.wide ? 16 : 13].out).filter(e => r.free(e)); };

export const PLAYERS = {
  random(r, rnd) { while (r.hand.length) { const f = EDGES.filter(e => r.free(e.id)); if (!f.length) break; r.lay(r.hand[0], f[Math.floor(rnd() * f.length)].id); } const u = nodesUsed(r).filter(n => !r.dry(n)); return u[Math.floor(rnd() * u.length)]; },
  // Новичок: связывает спички одну с другой, но не считает, и поджигает с края.
  line(r, rnd) { while (r.hand.length) { const o = openEdges(r); if (!o.length) break; const near = o.filter(e => EDGES[e].cells.some(c => r.shadows.some(f => f.cell === c))), bag = near.length && rnd() < 0.5 ? near : o; r.lay(r.hand[0], bag[Math.floor(rnd() * bag.length)]); } const u = nodesUsed(r).filter(n => !r.dry(n)); return u[Math.floor(rnd() * u.length)]; },
  // Думающий: пробует места для каждой спички и берёт лучшее по расчёту.
  smart(r, rnd) {
    const starts = [...r.hand];
    for (const uid of starts) {
      let top = [-1, null]; const o = openEdges(r), tries = o.sort(() => rnd() - 0.5).slice(0, 9);
      for (const e of tries) { const c = clone(r); c.lay(uid, e); const u = nodesUsed(c).filter(n => !c.dry(n)); if (!u.length) continue; const pick = [u[0], u[Math.floor(rnd() * u.length)], EDGES[e].a]; const g = best(c, pick)[0] + rnd(); if (g > top[0]) top = [g, e]; }
      if (top[1] !== null) r.lay(uid, top[1]);
    }
    return best(r, nodesUsed(r).filter(n => !r.dry(n)))[1];
  },
};
export function play(player, opt, seed) {
  let q = seed * 7919 + 1; const rnd = () => { q = Math.imul(q ^ q >>> 15, 0x2C1B3C6D) + 0x6D2B79F5 | 0; return (q >>> 0) / 4294967296; };
  const r = new Run({ seed, ...opt }), log = [];
  for (let g = 0; g < 400 && r.phase !== 'won' && r.phase !== 'lost'; g++) {
    if (r.phase === 'pick') { log.push([r.n, r.light / r.goal, r.strikes]); r.pick(Math.floor(rnd() * r.offer.length)); continue; }
    const node = PLAYERS[player](r, rnd); if (node === undefined || !r.strike(node)) { r.phase = 'lost'; break; } burnt(r);
  }
  r.log = log; return r;
}
if (globalThis.process?.argv[1]?.endsWith('player.mjs')) {
  const [, , box = 'kitchen', heat = 0, n = 40] = process.argv, rows = [];
  for (const p of ['random', 'line', 'smart']) {
    const N = p === 'smart' ? Math.min(12, n) : +n, runs = Array.from({ length: N }, (_, i) => play(p, { box, heat: +heat, label: 'swallow' }, i + 1));
    const reach = k => Math.round(runs.filter(r => r.n > k || r.phase === 'won').length / N * 100) + '%';
    rows.push({ игрок: p, победа: Math.round(runs.filter(r => r.phase === 'won').length / N * 100) + '%', ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(k => ['стол ' + (k + 1), reach(k)])), 'лучший счёт': Math.round(runs.reduce((s, r) => s + r.stats.bestCount, 0) / N), 'лучший чирк': Math.round(runs.reduce((s, r) => s + r.stats.bestGain, 0) / N) });
  }
  console.table(rows);
}
