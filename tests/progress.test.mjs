import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './player.mjs';
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
const { load, store, wipe } = await import('../src/save.js');
const { finish } = await import('../src/progress.js');
const { GOALS, makeOrder, orderGain, summary, ORDER_KINDS } = await import('../src/goals.js');
const { LABELS, MATCHES } = await import('../src/matches.js');
const { BOXES, FOES } = await import('../src/boxes.js');
const line = (o, want) => { let r, s = 1; do r = play('line', { box: 'kitchen', heat: 0, label: 'swallow', ...o }, s++); while (want && r.phase !== want && s < 80); return r; };

test('победа открывает следующий мир и даёт искры, сохранение переживает перезапуск', () => {
  wipe(); const save = load(), run = line({}, 'won');
  assert.equal(run.phase, 'won');
  const r = finish(save, run, { box: 'kitchen', heat: 0 }, '2026-12-26');
  assert.ok(r.sparks > 0 && r.s.stars >= 1 && r.first); assert.ok(r.goals.includes('firstWin')); assert.equal(r.s.tables, run.tables);
  store(save);
  const again = load();
  assert.deepEqual(again.best, save.best); assert.equal(again.sparks, save.sparks); assert.equal(again.album.length, 1); assert.equal(again.totals.runs, 1); assert.equal(again.totals.kills, run.stats.dead);
});

test('дни подряд считаются и обрываются', () => {
  wipe(); const save = load(), run = line({});
  for (const [d, n] of [['2026-12-26', 1], ['2026-12-26', 1], ['2026-12-27', 2], ['2026-12-28', 3], ['2026-12-31', 1], ['2027-01-01', 2]]) {
    finish(save, run, { box: 'kitchen', heat: 0, daily: d }, d); assert.equal(save.daily.streak, n, d);
  }
});

test('битое сохранение не ломает игру', () => {
  for (const bad of ['{', 'null', '[]', '{"sparks":"x","matches":{},"orders":[{"kind":"perfect","need":4,"got":1},7],"settings":{"music":"loud"},"totals":3,"album":{}}']) {
    localStorage.d.korobok2 = bad; const s = load();
    assert.equal(s.sparks, 0); assert.ok(s.matches.includes('plain')); assert.equal(s.orders.length, 3); assert.ok(s.orders.every(o => ORDER_KINDS.includes(o.kind))); assert.equal(s.settings.music, 0.7);
  }
  wipe();
});

test('заказы выполнимы, разные в тройке, этикетки ссылаются на настоящие достижения', () => {
  for (const l of LABELS) if (l.goal) assert.ok(GOALS.some(g => g.id === l.goal), l.id + ' ждёт ' + l.goal);
  for (let i = 0; i < 90; i += 3) assert.equal(new Set([0, 1, 2].map(k => makeOrder(i + k).kind)).size, 3);
  for (let i = 0; i < 200; i++) {
    const o = makeOrder(i, i % 2 ? { matches: MATCHES.map(m => m.id), boxes: BOXES.map(b => b.id) } : null);
    assert.ok(o.need >= 1 && o.reward > 0); if (o.kind === 'foe') assert.ok(FOES[o.arg]); if (o.kind === 'count') assert.ok(o.need <= 75, 'счёт ' + o.need);
  }
  const s = summary(line({}, 'won')); for (const kind of ORDER_KINDS) assert.ok(Number.isFinite(orderGain({ kind, arg: 'mote', need: 5 }, s)), kind);
  for (const g of GOALS) assert.ok(Number.isFinite(g.value({ ...load().totals }, s)), g.id);
});

test('у всего есть имя на четырёх языках, описания спичек короткие', async () => {
  const { NAMES } = await import('../src/names.js'), need = { matches: MATCHES.map(m => m.id), labels: LABELS.map(l => l.id), boxes: BOXES.map(b => b.id), bosses: BOXES.map(b => b.boss), foes: Object.keys(FOES), goals: GOALS.map(g => g.id), orders: ORDER_KINDS };
  for (const l in NAMES) for (const g in need) for (const id of need[g]) { const n = NAMES[l][g][id]; assert.ok(n && n[0], `${l} ${g} ${id}`); if (g === 'matches' || g === 'labels') assert.ok(n[1] && n[1].length <= 45, `${l} ${id} ${n[1]}`); }
});
