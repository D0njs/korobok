// Песни записаны без ошибок счёта: такты полные, ноты в пределах, концы фраз на месте.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS } from '../src/songs.js';
import { parse, piece } from '../src/melody.js';
import { WANT } from '../src/tour.js';

for (const [id, s] of Object.entries(SONGS)) test(id, () => {
  const { notes, cuts, bars } = parse(s), near = (a, b, t) => assert.ok(Math.abs(a - b) < 1e-6, `${t}: ${a} вместо ${b}`);
  const pick = bars[0] < s.bar - 1e-6;
  bars.forEach((b, i) => { if (i === 0 && pick) return; if (i === bars.length - 1 && pick) assert.ok(Math.abs(b + bars[0] - s.bar) < 1e-6 || Math.abs(b - s.bar) < 1e-6, 'последний такт ' + b); else near(b, s.bar, 'такт ' + (i + 1)); });
  for (const n of notes) assert.ok(n.m >= 55 && n.m <= 91, 'нота вне пределов: ' + n.m);
  const e8 = 30 / s.bpm, rate = notes.length / (notes.reduce((a, n) => a + n.d, 0) * e8), long = Math.max(...notes.slice(0, -1).map(n => n.d)) * e8;
  assert.ok(rate > 2.1 && rate < 5.6, 'нот в секунду ' + rate.toFixed(1)); assert.ok(long <= 1.36, 'пауза ' + long.toFixed(2)); assert.equal(s.name.length, 4);
  for (const w of WANT) { const p = piece(s, w).length; assert.ok(Math.abs(p - w) <= 13, `кусок на ${w} нот вышел ${p}`); }
  assert.ok(cuts[0] >= 5);
});
