// Показ поздних петель: node tests/tour.mjs мир петля [ступень] [ширина] [высота]. Бот доигрывает до петли, кадры ложатся в shots/.
import { open } from './play.mjs';
const [box = 'kitchen', loop = '6', heat = '0', w = '390', h = '844'] = process.argv.slice(2);
const g = await open(+w, +h, 8150 + Math.floor(Math.random() * 400), () => { localStorage.setItem('korobok1', JSON.stringify({ totals: { runs: 3 }, seen: { move: 2, far: 2, echo: 2, flash: 2, debt: 2, hazard: 2, out: 2, boss: 2 } })); });
const { page, touch, shot } = g, tag = `t-${box}-${loop}`;
await page.evaluate(async ([box, loop, heat]) => {
  const { pilot: bot } = await import('/tests/pilot.js'), k = window.korobok, pool = (await import('/src/matches.js')).MATCHES.map(m => m.id);
  k.app.start({ box, heat, seed: 77, pool });
  const r = k.run; r.candleMax = r.candle = 99;
  for (let i = 0; i < loop && r.phase === 'choose'; i++) { r.strike(r.offer[i % r.offer.length]); while (r.phase === 'burn' || r.phase === 'after') { r.step(...(r.live && r.live.on ? bot(r) : [0, 0])); r.events.length = 0; } }
  const step = r.step.bind(r); r.step = () => step(...(r.live && r.live.on ? bot(r) : [0, 0]));
  k.app.renderer.resize(); if (r.phase === 'choose') k.offer();
}, [box, +loop, +heat]);
await page.waitForTimeout(900); await shot(tag + '-0');
const c = await page.locator('.card').nth(1).boundingBox(); let x = c.x + c.width / 2, y = c.y + 60;
await touch('touchStart', x, y); for (let i = 0; i < 5; i++) { y -= 9; await touch('touchMove', x, y); }
for (const [i, t] of [[1, 170], [2, 330], [3, 560]]) { await page.waitForFunction(t => window.korobok.run.t >= t || window.korobok.mode !== 'burn', t, { timeout: 30000, polling: 30 }); await shot(`${tag}-${i}`); }
const fps = await page.evaluate(() => new Promise(ok => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 > 1000 ? ok(n) : requestAnimationFrame(f); }; f(); }));
await page.waitForFunction(() => window.korobok.mode !== 'burn', null, { timeout: 30000 }); await page.waitForTimeout(260); await shot(tag + '-4');
console.log(box, loop, 'кадров в секунду', fps, await page.evaluate(() => { const r = window.korobok.run; return { n: r.n, phase: r.phase, candle: r.candle, score: r.score, flames: r.flames.length }; }), g.errors.length ? [...new Set(g.errors)].slice(0, 5) : 'без ошибок');
await g.close();
