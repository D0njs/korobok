// Победа и всё, что после неё: node tests/end.mjs [мир] [ширина] [высота]
import { open } from './play.mjs';
const [box = 'kitchen', w = '390', h = '844'] = process.argv.slice(2);
const g = await open(+w, +h, 8160 + Math.floor(Math.random() * 400), () => { if (!localStorage.korobok1) localStorage.setItem('korobok1', JSON.stringify({ totals: { runs: 3 } })); });
const { page, touch, shot } = g;
await page.evaluate(async box => {
  const { pilot: bot } = await import('/tests/pilot.js'), k = window.korobok; k.app.start({ box, heat: 0, seed: 5 });
  const r = k.run; r.candleMax = r.candle = 60;
  while (r.n < r.bossAt + 1 && r.phase === 'choose') { r.strike(r.offer[r.n % 3]); if (r.boss) r.boss.hp = 9e9; while (r.phase === 'burn' || r.phase === 'after') { r.step(...(r.live && r.live.on ? bot(r) : [0, 0])); r.events.length = 0; } }
  r.candle = 7; const step = r.step.bind(r); r.step = () => { if (r.boss && r.t > 240) r.boss.hp = Math.min(r.boss.hp, 2); return step(...(r.live && r.live.on ? bot(r) : [0, 0])); };
  k.offer();
}, box);
await page.waitForTimeout(500);
const c = await page.locator('.card').first().boundingBox(); let x = c.x + 40, y = c.y + 60;
await touch('touchStart', x, y); for (let i = 0; i < 5; i++) { y -= 9; await touch('touchMove', x, y); }
await page.waitForFunction(() => window.korobok.run.t > 200 || window.korobok.mode === 'end', null, { timeout: 20000 }); await shot('e0');
await page.waitForFunction(() => window.korobok.mode === 'end', null, { timeout: 25000 }); await page.waitForTimeout(700); await shot('e1');
await page.waitForFunction(() => window.korobok.run.told, null, { timeout: 9000 }); await page.waitForTimeout(2300); await shot('e2');
await touch('touchEnd', x, y);
await page.locator('.duo button').nth(1).tap(); await page.waitForTimeout(700); await shot('e3');
await page.locator('nav button').nth(3).tap(); await page.waitForTimeout(400); await page.locator('.photos button').first().tap(); await page.waitForTimeout(500); await shot('e4');
console.log(await page.evaluate(() => { const s = window.korobok.save; return { sparks: s.sparks, best: s.best, goals: s.goals, orders: s.orders.map(o => [o.kind, o.got, o.need]), album: s.album.length, size: localStorage.korobok1.length }; }), g.errors.length ? [...new Set(g.errors)].slice(0, 5) : 'без ошибок');
await g.close();
