// Снимки настоящих столов: играет расчётливый игрок, спички кладёт через ядро. node tests/tour.mjs мир стол [ширина] [высота]
import { open } from './play.mjs';
import { readFileSync } from 'node:fs';
const [, , box = 'kitchen', table = 3, w = 390, h = 844] = process.argv, g = await open(+w, +h, 9000 + Math.floor(Math.random() * 900)), { page, shot } = g;
await page.evaluate(async ({ box, table }) => {
  const k = window.korobok, P = await import('/tests/player.mjs'), { MATCHES } = await import('/src/matches.js'); k.save.seen.strike = 9; k.save.totals.runs = 3; k.save.matches = MATCHES.map(m => m.id);
  k.app.start({ box, heat: 0, seed: 11 + +table, pool: MATCHES.map(m => m.id) }); const r = k.run; let q = 5; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  while (r.n < table) { r.phase = 'pick'; r.makeOffer(); r.pick(0); if (r.phase === 'pick') r.picks = 1; }
  const opt = r; window.node = P.PLAYERS.smart(r, rnd); r.events.length = 0; k.app.renderer.setBox(box); k.show();
}, { box, table: +table });
await page.waitForTimeout(1700); await shot(`t-${box}-0`);
await page.evaluate(() => window.korobok.burn(window.node));
for (let i = 1; i < 4; i++) { await page.waitForTimeout(i === 1 ? 900 : 1100); await shot(`t-${box}-${i}`); }
const fps = await page.evaluate(() => new Promise(ok => { let n = 0, t0 = performance.now(); const f = () => { n++; performance.now() - t0 > 1000 ? ok(n) : requestAnimationFrame(f); }; f(); }));
await page.waitForFunction(() => window.korobok.mode === 'lay' || window.korobok.mode === 'pick' || window.korobok.run?.told, null, { timeout: 25000 });
await page.evaluate(() => { const k = window.korobok; if (k.mode === 'lay') { k.run.light = k.run.goal; k.run.dawn(); k.show(); } }); await page.waitForTimeout(700); await shot(`t-${box}-4`);
console.log(box, 'кадров', fps, await page.evaluate(() => { const r = window.korobok.run; return { n: r.n, best: r.stats.bestCount, gain: r.stats.bestGain, goal: r.goal }; }), g.errors.length ? [...new Set(g.errors)].slice(0, 5) : 'без ошибок');
await g.close();
