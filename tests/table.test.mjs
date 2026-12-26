// Ядро стола: сетка, цепочка, окно, вспышка, повторяемость. node --test tests/table.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, NODES, EDGES, CELLS, edgeOf } from '../src/table.js';
import { MATCHES } from '../src/matches.js';

export const burn = r => { let i = 0; while (r.phase === 'burn' && i++ < 5000) r.step(); assert.ok(i < 5000, 'огонь не гаснет'); return r; };
const clean = (o = {}) => { const r = new Run({ seed: 5, box: 'attic', ...o }); r.shadows = []; r.goal = 1e9; return r; };
const node = (r, c) => NODES.find(n => n.r === r && n.c === c).id;

test('сетка: 32 узла, 73 ребра, 42 клетки', () => { assert.deepEqual([NODES.length, EDGES.length, CELLS.length], [32, 73, 42]); assert.ok(EDGES.every(e => e.cells.length && e.cells.length < 3)); });
test('прямая из четырёх: 10 × (1+2+3+4)', () => {
  const r = clean(); for (let c = 0; c < 4; c++) r.lay(r.hand[0], edgeOf(node(2, c), node(2, c + 1)));
  r.strike(node(2, 0)); burn(r); assert.equal(r.gain, 100); assert.equal(r.count, 4); assert.equal(r.strikes, 2); assert.equal(r.hand.length, 7);
});
test('треугольник закрывает окно и даёт вспышку', () => {
  const r = clean(); for (const e of CELLS[0].edges) r.lay(r.hand[0], e);
  r.strike(CELLS[0].nodes[0]); burn(r); assert.equal(r.stats.windows, 1); assert.equal(r.stats.flashes, 1); assert.equal(r.count, 3 + 3 + 2);
});
test('каждая спичка горит без ошибок на всех столах, один расклад горит одинаково', () => {
  for (const box of ['kitchen', 'attic', 'forest', 'sea', 'theatre', 'blizzard']) for (const m of MATCHES) {
    const go = () => {
      const r = new Run({ seed: 77, box }); for (let i = 0; i < 6; i++) r.give(m.id);
      for (let k = 0; k < 3; k++) { r.n = 2; r.nextTable(); for (let s = 0; s < 3 && r.phase === 'lay'; s++) { const n = 12 + r.int(8); for (const e of [...NODES[n].out, ...NODES[NODES[n].out.length ? EDGES[NODES[n].out[0]].a : n].out]) if (r.hand.length) r.lay(r.hand[0], e); if (!r.strike(n)) break; burn(r); } if (r.phase === 'pick') while (r.phase === 'pick') r.pick(0); }
      return [r.score, r.stats.lit, r.rs];
    };
    assert.deepEqual(go(), go(), box + ' ' + m.id);
  }
});
