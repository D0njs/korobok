// Ядро: node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { play, imagine, ALL } from './bots.mjs';
import { Run, LOOP, BEAT, W, H, CX, CY, SAUCER, rng } from '../src/sim.js';
import { MATCHES, LABELS, LINKS, linkOf, linkWith, matchLevel } from '../src/matches.js';
import { FOES, HAZARDS, BOSSES } from '../src/foes.js';
import { BOXES, HEATS, buildLayer } from '../src/boxes.js';
import { GOALS, summary, emptyTotals, addTotals, newGoals, makeOrder, orderGain, starsOf, sparksOf, daily } from '../src/goals.js';
import { NAMES } from '../src/names.js';

const WORLDS = BOXES.map(b => b.id), RICH = { wax: 1e6 };
// Довести петлю до конца, ведя палец функцией lead(run).
function loop(run, id, lead, each) {
  assert.ok(run.strike(id), 'спичка не чиркнула');
  while (run.phase === 'burn' || run.phase === 'after') { const [x, y] = lead(run); run.step(x, y); if (each) each(run); run.events.length = 0; }
}
const swing = k => run => [CX + Math.sin(run.t / 20 + k) * 120, CY + Math.cos(run.t / 33 + k * 2) * 200];
// Все числа партии конечны.
function finite(run) {
  const bad = [];
  const look = (o, keys, who) => { for (const k of keys) if (o[k] !== undefined && !Number.isFinite(o[k])) bad.push(who + '.' + k + '=' + o[k]); };
  for (const f of run.flames) look(f, ['x', 'y', 'r', 'burn', 'trail', 'trailBurn', 'flash', 'grow', 'fire', 'fan', 'blaze', 'ripe', 'charge', 'fuse'], f.type);
  for (const f of run.foes) look(f, ['x', 'y', 'hp', 'p', 'r', 'lag', 'ox', 'oy', 'chill', 'slow'], f.kind);
  for (const h of run.hazards) look(h, ['x', 'y', 'r', 'dir', 'wait', 'wait0'], h.kind);
  for (const p of run.pools) look(p, ['x', 'y', 'r', 'life', 'dmg'], 'лужа');
  if (run.boss) look(run.boss, ['x', 'y', 'hp', 'lift', 'lx', 'ly', 'ice'], run.boss.kind);
  look(run, ['score', 'candle', 'combo', 'warm', 'beam', 'cheer'], 'run');
  assert.deepEqual(bad, [], `${run.box.id} петля ${run.n} тик ${run.t}`);
}

test('одинаковое зерно даёт одинаковую партию во всех мирах', () => {
  for (const box of WORLDS) for (const heat of [0, 10]) {
    const a = play('novice', { box, heat, seed: 42 }), b = play('novice', { box, heat, seed: 42 });
    assert.deepEqual([a.score, a.n, a.candle, a.phase, a.stats], [b.score, b.n, b.candle, b.phase, b.stats], box);
  }
});

test('повтор любой спички проходит ровно записанный путь, и погасшая кончается там, где погасла', () => {
  for (const id of ALL) {
    const run = new Run({ box: 'kitchen', seed: 1, mods: RICH }), seen = [];
    loop(run, id, swing(1), r => { const f = r.flames[0]; if (f.on) seen.push([f.x, f.y]); });
    let i = 0;
    loop(run, 'plain', swing(3), r => { const f = r.flames[0]; if (i < seen.length && f.on) assert.deepEqual([f.x, f.y], seen[i], id); i++; });
  }
  const run = new Run({ box: 'kitchen', seed: 1, mods: RICH });
  run.strike('plain');
  for (let i = 0; i < 100; i++) run.step(180, 100);
  run.putOut(run.live, 'drop');
  assert.equal(run.phase, 'after');
  while (run.phase === 'after') run.step(0, 0);
  run.strike('plain');
  for (let i = 0; i < 130; i++) run.step(180, 500);
  assert.equal(run.flames[0].on, false);
});

test('путь тени не зависит от игрока: холод и магнит лишь ненадолго её сдвигают', () => {
  for (const box of WORLDS) {
    const calm = new Map(), tough = r => { for (const f of r.foes) f.hp = f.max = 1e9; };
    const note = keep => r => { tough(r); for (const f of r.foes) if (f.sid >= 0 && f.kind !== 'crumb') keep(r.t + ':' + r.n + ':' + f.sid, f); };
    const a = new Run({ box, seed: 5, mods: RICH }), b = new Run({ box, seed: 5, mods: RICH });
    for (const r of [a, b]) r.bossAt = 99;
    for (let n = 0; n < 4; n++) loop(a, 'plain', () => [CX, CY], note((k, f) => calm.set(k, [f.x, f.y])));
    let far = 0, late = 0;
    for (let n = 0; n < 4; n++) loop(b, n % 2 ? 'cold' : 'magnet', swing(n), note((k, f) => {
      const p = calm.get(k);
      if (!p) { late = Math.max(late, f.lag); return; }
      const d = Math.hypot(f.x - p[0], f.y - p[1]);
      if (!f.lag && !f.ox && !f.oy) far = Math.max(far, d);
    }));
    assert.ok(far < 0.01, `${box}: нетронутая тень ушла с пути на ${far}`);
    assert.ok(late <= 26, `${box}: тень опоздала на ${late} тиков`);
  }
});

test('в любой петле есть безопасный путь: спичка доживает до конца', () => {
  // Доказательство постройкой: самая медленная спичка прячется в блюдце. Выйти надо, только когда колпак накрывает само блюдце,
  // и тогда среди 12 сторон и 4 мгновений обязана найтись такая, что по дороге её ничто не погасит.
  const go = (r, [a, w]) => (r.boss && r.boss.aim && r.boss.aim.wait < w ? [CX + Math.cos(a) * 66, CY + Math.sin(a) * 66] : [CX, CY]);
  let loops = 0, plan = null;
  const coward = r => {
    if (!r.boss || r.boss.kind !== 'snuffer' || !r.boss.aim || !r.boss.aim.bite) { if (!r.boss || !r.boss.aim) plan = null; return [CX, CY]; }
    for (let k = 0; !plan && k < 48; k++) {
      const way = [(k % 12) * Math.PI / 6, [70, 58, 46, 36][k >> 2 & 3]], c = imagine(r);
      while (c.phase === 'burn' && c.t < LOOP - 2) { const [x, y] = go(c, way); c.step(x, y); }
      if (c.phase === 'burn') plan = way;
    }
    return go(r, plan || [0, 0]);
  };
  for (const box of WORLDS) for (const heat of [0, 1, 8, 10]) for (let seed = 1; seed <= 4; seed++) {
    const run = new Run({ box, heat, seed: seed * 977, mods: { ...RICH, speed: 0.88 } });
    while (run.phase === 'choose' && run.n < 14) {
      loop(run, 'fat', coward);
      const f = run.flames[run.flames.length - 1];
      assert.equal(f.why, 'burnt', `${box} жар ${heat} зерно ${seed} петля ${run.n}: погасла от ${f.why} на тике ${f.len}`);
      loops++;
    }
  }
  assert.ok(loops > 900, 'сыграно петель ' + loops);
});

test('каждую беду видно заранее', () => {
  const seen = new Set();
  for (const box of WORLDS) for (const heat of [0, 10]) {
    const run = new Run({ box, heat, seed: 77, mods: RICH }), known = new Map();
    while (run.phase === 'choose') loop(run, 'storm', swing(run.n), r => {
      for (const h of r.hazards) {
        if (!known.has(h)) { known.set(h, 0); seen.add(h.kind); assert.ok(h.wait0 >= 36, h.kind + ' предупреждает лишь за ' + h.wait0); }
        for (const k of ['x', 'y', 'r', 'dir']) assert.ok(Number.isFinite(h[k]), h.kind + '.' + k);
        if (h.wait > 0) known.set(h, known.get(h) + 1); else assert.ok(known.get(h) >= 34, h.kind + ' ударила без предупреждения');
      }
      if (r.boss && r.boss.aim) assert.ok(r.boss.aim.wait0 >= 50, r.boss.kind);
    });
  }
  assert.deepEqual([...seen].sort(), Object.keys(HAZARDS).sort());
});

test('все спички, миры и ступени играются без ошибок и без NaN', () => {
  MATCHES.forEach((m, i) => {
    const run = new Run({ box: WORLDS[i % 6], heat: i % 11, seed: 100 + i, mods: RICH }), r = rng(i);
    while (run.phase === 'choose') { const w = swing(run.n), wild = run.n % 3 === 2; loop(run, run.n % 2 ? m.id : ALL[(i + run.n) % 24], q => (wild ? [r() * W, r() * H] : w(q)), finite); }
    assert.ok(run.stats.kills > 30, m.id + ' сожгла ' + run.stats.kills);
  });
});

test('бесконечная ночь: шестнадцать спичек в памяти, босс каждые шесть петель, жар растёт', () => {
  const run = new Run({ box: 'sea', seed: 9, endless: true, mods: RICH }), came = [];
  while (run.n < 34) { loop(run, ALL[run.n % 24], swing(run.n), r => { finite(r); for (const e of r.events) if (e.type === 'bossIn') came.push([r.n, e.kind]); if (r.boss && r.t > 700) r.hurtBoss(r.boss, 1e9); }); assert.ok(run.flames.length <= 16); }
  assert.deepEqual(came.map(c => c[0]), [8, 14, 20, 26, 32]);
  assert.equal(new Set(came.map(c => c[1])).size, 5);
  assert.equal(run.heats.size, HEATS.length - 1);
});

test('тени выходят и приходят на удар, рисунок слоя известен заранее', () => {
  for (const box of WORLDS) {
    const run = new Run({ box, seed: 3 });
    for (let n = 0; n < 12; n++) {
      const L = buildLayer(run, n);
      assert.ok(L.length >= 3 && NAMES.ru.patterns[L.pattern], box + ' слой ' + n + ': ' + L.length);
      for (const s of L) { assert.equal(s.t % BEAT, 0); if (FOES[s.kind]) { assert.ok(Number.isInteger(FOES[s.kind].beats)); assert.ok(s.t + FOES[s.kind].beats * BEAT < LOOP, s.kind + ' не успевает дойти за петлю'); } }
      run.layers.push(L);
    }
  }
});

test('первая кухня учит: почти пусто, потом повтор, потом сажа под вспышку', () => {
  const kinds = [0, 1, 2].map(n => buildLayer(new Run({ box: 'kitchen', seed: 8 }), n).filter(s => FOES[s.kind]).map(s => s.kind));
  assert.deepEqual(kinds[0], ['mote', 'mote', 'mote']);
  assert.equal(kinds[1].length, 4);
  assert.ok(kinds[2].includes('soot'));
});

test('укус срывается, если босс в этот миг горит', () => {
  for (const [kind, box] of BOXES.map(b => [b.boss, b.id])) {
    const bites = hot => {
      const run = new Run({ box, seed: 12, mods: RICH }); run.n = run.bossAt; run.loops = 99; let balk = 0;
      loop(run, 'storm', () => [CX, CY], r => { for (const f of r.foes) f.dead = true; if (hot) r.boss.hot = 6; for (const e of r.events) if (e.type === 'balk') balk++; });
      return [run.stats.bit, balk];
    };
    const [calm] = bites(false), [bit, balk] = bites(true);
    assert.ok(calm > 0, kind + ' не кусает'); assert.equal(bit, 0, kind); assert.ok(balk > 0, kind + ' не срывается');
  }
});

test('вспышка смешивает обе спички, связки сильнее и покрывают все виды', () => {
  assert.deepEqual([...new Set(LINKS.flatMap(l => l.split('+')))].sort(), [...ALL].sort());
  assert.equal(linkOf('banger', 'sulfur'), 'sulfur+banger'); assert.equal(linkOf('plain', 'moon'), '');
  assert.equal(linkWith([{ type: 'gold' }], 'bolt'), 'bolt+gold');
  const flash = (a, b) => {
    const run = new Run({ box: 'kitchen', seed: 4, mods: RICH });
    loop(run, a, () => [90, 150]); let hit = null;
    loop(run, b, r => (r.t < 120 ? [330, 60] : [90, 150]), r => { for (const e of r.events) if (e.type === 'flash' && e.live) hit ||= { ...e, r: r.booms.find(q => q.flash).r, pools: r.pools.length }; });
    return hit;
  };
  const link = flash('sulfur', 'banger'), odd = flash('sulfur', 'storm'), dull = flash('plain', 'storm');
  assert.equal(link.link, 'sulfur+banger'); assert.equal(odd.link, '');
  assert.ok(link.r > odd.r * 1.2, 'связка вспыхивает шире'); assert.equal(dull.pools, 0);
});

test('воображаемая копия не трогает настоящую партию', () => {
  const run = new Run({ box: 'theatre', seed: 21, mods: RICH });
  for (let n = 0; n < 9; n++) loop(run, ALL[n], swing(n));
  run.strike('mirror'); for (let i = 0; i < 300; i++) run.step(100, 100);
  const shot = () => JSON.stringify([run.t, run.score, run.foes.map(f => [f.x, f.hp]), run.flames.map(f => [f.x, f.y, f.fan]), run.boss && run.boss.hp, run.stats]), was = shot(), c = imagine(run);
  for (let i = 0; i < 200; i++) c.step(300, 500);
  assert.equal(shot(), was);
});

test('тик с шестнадцатью спичками и 120 тенями быстрее четверти миллисекунды', () => {
  const run = new Run({ box: 'attic', seed: 2, endless: true, mods: { ...RICH, guard: 1e9 } });
  run.bossAt = 999;
  const kinds = ['long', 'mirror', 'cold', 'magnet', 'sulfur', 'ember', 'lasso', 'beacon'];
  for (let n = 0; n < 16; n++) loop(run, kinds[n % 8], swing(n));
  run.strike('long');
  let foes = 0, ms = 0;
  for (let i = 0; i < 600; i++) {
    while (run.foes.length < 120) { const a = i + run.foes.length * 2.4; run.addFoe({ sid: -9, kind: 'mote', def: FOES.mote, a, x0: CX + Math.cos(a) * 240, y0: CY + Math.sin(a) * 340, p: 0, age: (i * 7 + run.foes.length * 13) % 300, dur: 330, hp: 1e9, max: 1e9, k: 1, r: 10, bite: 1, side: 1, fresh: false, debt: false, lead: false, pair: 0 }); }
    foes += run.foes.length;
    const t0 = performance.now(), [x, y] = swing(5)(run); run.step(x, y); ms += performance.now() - t0; run.events.length = 0;
  }
  assert.ok(run.flames.filter(f => f.on).length >= 15 && foes / 600 >= 120);
  assert.ok(ms / 600 < 0.25, `тик ${(ms / 600).toFixed(3)} мс`);
});

test('достижения, заказы, искры, звёзды и коробок дня', () => {
  assert.equal(GOALS.length, 40); assert.equal(new Set(GOALS.map(g => g.id)).size, 40);
  const run = play('hunter', { box: 'kitchen', seed: 42 }), s = summary(run);
  s.stars = starsOf(run); const t = addTotals(emptyTotals(), s), sparks = sparksOf(s);
  assert.ok(Number.isInteger(sparks) && sparks > 20 && sparks < 600, 'искр ' + sparks);
  assert.equal(starsOf({ phase: 'lost', left: 3, loops: 12 }), 0);
  assert.deepEqual([0, 1, 2, 4].map(left => starsOf({ phase: 'won', left, loops: 12 })), [1, 2, 3, 3]);
  for (const g of GOALS) { const v = g.value(emptyTotals(), summary(new Run({ box: 'kitchen', seed: 1 }))); assert.ok(Number.isFinite(v) && v < g.need, g.id); assert.ok(g.reward > 0); }
  assert.ok(newGoals(t, s, []).every(id => GOALS.some(g => g.id === id))); assert.ok(newGoals(t, s, GOALS.map(g => g.id)).length === 0);
  for (let i = 0; i < 300; i += 3) {
    const three = [i, i + 1, i + 2].map(k => makeOrder(k));
    assert.equal(new Set(three.map(o => o.kind)).size, 3, 'заказы повторяются'); assert.deepEqual(three, [i, i + 1, i + 2].map(k => makeOrder(k)));
    for (const o of three) { assert.ok(o.need >= 1 && o.reward > 0 && NAMES.ru.orders[o.kind]); assert.ok(orderGain(o, s) >= 0); }
  }
  assert.ok(makeOrder(4, { matches: ALL, boxes: WORLDS }).need > 0);
  const days = Array.from({ length: 60 }, (_, i) => daily(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
  assert.deepEqual(daily('2027-01-01'), days[0]); assert.ok(new Set(days.map(d => d.seed)).size === 60 && new Set(days.map(d => d.box)).size === 6);
});

test('у всего есть название и описание до 60 знаков на четырёх языках', () => {
  const want = { matches: ALL, flashes: ALL, links: LINKS, foes: Object.keys(FOES), hazards: Object.keys(HAZARDS), bosses: Object.keys(BOSSES), boxes: WORLDS, labels: LABELS.map(l => l.id), heats: HEATS.map(h => h.id), goals: GOALS.map(g => g.id) };
  assert.deepEqual(Object.keys(NAMES), ['ru', 'en', 'de', 'es']);
  for (const lang in NAMES) for (const g in want) for (const id of want[g]) {
    const row = NAMES[lang][g][id];
    assert.ok(row && row.length >= (g === 'flashes' ? 1 : 2) && row.every(x => x && x.length <= 60), `${lang}.${g}.${id}: ${row && row.map(x => x.length)}`);
  }
});

test('числа видов и миров на месте', () => {
  assert.equal(MATCHES.length, 24); assert.equal(MATCHES.filter(m => !m.cost).length, 6); assert.equal(LABELS.length, 12); assert.equal(HEATS.length, 11);
  assert.equal(new Set(MATCHES.map(m => m.color)).size, 24);
  const cost = MATCHES.slice(6).map(m => m.cost); assert.deepEqual(cost, [...cost].sort((a, b) => a - b)); assert.ok(cost[0] === 60 && cost.at(-1) === 1500);
  for (const l of LABELS.slice(1)) assert.ok(GOALS.some(g => g.id === l.goal), l.id);
  assert.equal(matchLevel(Array(9).fill({ type: 'plain' }), 'plain'), 5);
  assert.equal(SAUCER, 44);
});

test('любой модуль ядра можно загрузить первым, в ядре нет случайности, времени и страницы', () => {
  const dir = fileURLToPath(new URL('../src/', import.meta.url)), own = ['sim', 'matches', 'foes', 'bosses', 'hazards', 'boxes', 'names', 'goals'];
  for (const m of own) {
    execFileSync(process.execPath, ['--input-type=module', '-e', `await import('./${m}.js')`], { cwd: dir });
    const text = readFileSync(dir + m + '.js', 'utf8');
    if (m !== 'goals') assert.ok(!/Math\.random|Date\.now|performance\.|document\.|window\./.test(text.replace(/\/\/.*/g, '')), m);
    assert.ok(text.split('\n').length < 500, m + ' длиннее 500 строк');
  }
});
