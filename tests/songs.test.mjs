// Песни записаны без ошибок счёта: такты полные, ноты в пределах, концы фраз на месте. В конце правила партии.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS } from '../src/songs.js';
import { parse, piece } from '../src/melody.js';
import { Sky } from '../src/sky.js';
import * as Tour from '../src/tour.js';

for (const [id, s] of Object.entries(SONGS)) test(id, () => {
  const { notes, cuts, bars } = parse(s), near = (a, b, t) => assert.ok(Math.abs(a - b) < 1e-6, `${t}: ${a} вместо ${b}`);
  const pick = bars[0] < s.bar - 1e-6;
  bars.forEach((b, i) => { if (i === 0 && pick) return; if (i === bars.length - 1 && pick) assert.ok(Math.abs(b + bars[0] - s.bar) < 1e-6 || Math.abs(b - s.bar) < 1e-6, 'последний такт ' + b); else near(b, s.bar, 'такт ' + (i + 1)); });
  for (const n of notes) assert.ok(n.m >= 55 && n.m <= 91, 'нота вне пределов: ' + n.m);
  const e8 = 30 / s.bpm, rate = notes.length / (notes.reduce((a, n) => a + n.d, 0) * e8), long = Math.max(...notes.slice(0, -1).map(n => n.d)) * e8;
  assert.ok(rate > 2.1 && rate < 5.6, 'нот в секунду ' + rate.toFixed(1)); assert.ok(long <= 1.36, 'пауза ' + long.toFixed(2)); assert.equal(s.name.length, 4);
  for (const w of [...Tour.WANT, 156, 300]) { const p = piece(s, w).length; assert.ok(Math.abs(p - w) <= 13, `кусок на ${w} нот вышел ${p}`); }
  assert.ok(cuts[0] >= 5);
});

const sky = more => { const s = new Sky({ notes: piece(SONGS.jingle, 20), bpm: 200, herd: ['gold', ...Array(20).fill('lamp')], box: 3, H: 520, seed: 5, ...more }); for (let i = 0; i < 300; i++) s.step(); s.ev.length = 0; return s; };
test('пустой коробок сразу заканчивает песню, а не вешает её', () => { assert.equal(sky({ box: 0 }).phase, 'lost'); });
test('на бис коробок не бывает пустым', () => { const run = { ...Tour.begin(1), stop: 20 }; Tour.next(run, 0, null); assert.equal(run.box, 1); });
test('золотой фонарик возвращает спичку один раз', () => {
  const s = sky(), o = s.lamps.find(q => q.kind === 'gold'); s.throw(o.x, o.y); let gifts = 0;
  for (let i = 0; i < 2400 && s.phase === 'play'; i++) { s.step(); gifts += s.ev.filter(e => e.type === 'gift' && e.x === o.x).length; s.ev.length = 0; }
  assert.equal(gifts, 1); assert.ok(!s.lamps.some(q => q.kind === 'gold'));
});
test('длинная цепь возвращает порыв, но не больше трёх', () => { const s = sky({ gift: 99 }); s.puffs = 0; for (let i = 0; i < 40 && s.lamps.length; i++) { s.lit.push(s.lamps[0]); s.pop(0, true); assert.ok(s.puffs <= 3); if (i === 7) assert.equal(s.puffs, 1); } });
test('каждые следующие гастроли не легче прежних', () => { for (let heat = 1; heat < Tour.HEAT.length; heat++) for (const stop of [0, 3, 6, 9]) { const a = { stop, heat: heat - 1 }, b = { stop, heat }; assert.ok(Tour.want(b) >= Tour.want(a) && Tour.gift(b) >= Tour.gift(a)); assert.ok(Tour.begin(1, false, heat).box <= Tour.begin(1, false, heat - 1).box); } });
