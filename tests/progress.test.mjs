import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bots.mjs';
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
const { load, store, packPath, unpackPath } = await import('../src/save.js');
const { finish } = await import('../src/progress.js');

test('победа открывает следующий мир и даёт искры, сохранение переживает перезапуск', () => {
  const save = load(); let run, s = 1;
  do run = play('hunter', { box: 'kitchen', seed: s++ }); while (run.phase !== 'won' && s < 60);
  assert.equal(run.phase, 'won');
  const r = finish(save, run, { box: 'kitchen', heat: 0 }, '2026-12-26');
  assert.ok(r.sparks > 0 && r.s.stars >= 1 && r.first);
  store(save);
  const again = load();
  assert.deepEqual(again.best, save.best); assert.equal(again.sparks, save.sparks); assert.equal(again.album.length, 1);
  assert.equal(again.totals.runs, 1);
});

test('дни подряд считаются и обрываются', () => {
  const save = load(), run = play('still', { box: 'kitchen', seed: 3 });
  for (const [d, n] of [['2026-12-26', 1], ['2026-12-26', 1], ['2026-12-27', 2], ['2026-12-28', 3], ['2026-12-31', 1], ['2027-01-01', 2]]) {
    finish(save, run, { box: 'kitchen', heat: 0, daily: d }, d); assert.equal(save.daily.streak, n, d);
  }
});

test('битое сохранение не ломает игру', () => {
  for (const bad of ['{', 'null', '[]', '{"sparks":"x","matches":{},"orders":5,"settings":{"music":"loud"},"totals":3,"album":{}}']) {
    localStorage.d.korobok1 = bad; const s = load();
    assert.equal(s.sparks, 0); assert.ok(s.matches.includes('plain')); assert.equal(s.orders.length, 3); assert.equal(s.settings.music, 0.7);
  }
  delete localStorage.d.korobok1;
});

test('путь упаковывается и возвращается', () => {
  const run = play('hunter', { box: 'kitchen', seed: 9 }), f = run.flames[0], p = unpackPath(packPath(f));
  assert.equal(p[0], f.path[0]); assert.equal(p[3], f.path[17]);
});
