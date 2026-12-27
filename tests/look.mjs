// Кадры настоящей игры: бросок и цепь по шагам. node tests/look.mjs [имя] [ширина] [высота]
import { open } from './play.mjs';
const [name = 'look', w = 390, h = 844, port = 8150] = process.argv.slice(2), g = await open(+w, +h, +port), { page } = g;
try {
  await page.waitForFunction(() => window.korobok?.stage?.town, null, { timeout: 8000 });
  await page.evaluate(() => { const k = window.korobok; k.auto = false; k.start('jingle', 26, Array(30).fill('lamp').concat(['fish', 'fish']), 8, 5); for (let i = 0; i < 300; i++) k.sky.step(); k.tick(.016); });
  await g.shot(name + '-0');
  await page.evaluate(() => { const k = window.korobok, s = k.sky; let best = s.lamps[0], m = 0; for (const o of s.lamps) { const n = s.lamps.filter(q => Math.hypot(q.x - o.x, q.y - o.y) < 80).length; if (n > m && o.y < s.H - 60) { m = n; best = o; } } s.throw(best.x, best.y); });
  for (const [i, sec] of [.75, .9, 1.4, 2].entries()) { await page.evaluate(s => { for (let i = 0; i < s * 60; i++) window.korobok.tick(1 / 60); }, sec); await g.shot(`${name}-${i + 1}`); }
  console.log(await page.evaluate(() => { const s = window.korobok.sky; return { chain: s.chain, best: s.best, n: s.n, lamps: s.lamps.length, box: s.box }; }));
} catch (e) { console.log(String(e).slice(0, 600)); }
console.log('ошибки:', g.errors.length ? [...new Set(g.errors)].slice(0, 6).map(e => e.slice(0, 900)) : 'нет'); await g.close();
