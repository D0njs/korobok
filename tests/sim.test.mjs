import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bots.mjs';
import { Run, LOOP } from '../src/sim.js';

test('одинаковое зерно даёт одинаковую партию', () => {
  const a = play('hunter', { box: 'kitchen', seed: 42 }), b = play('hunter', { box: 'kitchen', seed: 42 });
  assert.equal(a.score, b.score); assert.equal(a.n, b.n); assert.equal(a.stats.kills, b.stats.kills);
});

test('повтор проходит ровно записанный путь', () => {
  const run = new Run({ box: 'kitchen', seed: 1, mods: { wax: 999 } });
  run.strike(run.offer[0]);
  const seen = [];
  while (run.phase === 'burn') { run.step(180 + Math.sin(run.t / 20) * 120, 120); seen.push([run.flames[0].x, run.flames[0].y]); }
  while (run.phase === 'after') run.step(0, 0);
  run.strike(run.offer[0]);
  for (let i = 0; i < 300; i++) { run.step(180, 500); assert.deepEqual([run.flames[0].x, run.flames[0].y], seen[i]); }
});

test('погасшая спичка повторяется только до места, где погасла', () => {
  const run = new Run({ box: 'kitchen', seed: 1, mods: { wax: 999 } });
  run.strike(run.offer[0]);
  for (let i = 0; i < 100; i++) run.step(180, 100);
  run.putOut(run.live, 'drop');
  assert.equal(run.phase, 'after');
  while (run.phase === 'after') run.step(0, 0);
  assert.equal(run.phase, 'choose');
  run.strike(run.offer[0]);
  for (let i = 0; i < 130; i++) run.step(180, 500);
  assert.equal(run.flames[0].on, false);
});
