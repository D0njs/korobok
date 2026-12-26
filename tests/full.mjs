// Целая партия через настоящий экран: чирки, награды касанием, перезагрузка посередине, итог, альбом. node tests/full.mjs [мир]
import { open } from './play.mjs';
const box = process.argv[2] || 'kitchen', g = await open(390, 844, 9950 + Math.floor(Math.random() * 40)), { page, shot } = g;
const prep = () => page.evaluate(async () => { window.P = await import('/tests/player.mjs'); });
await prep();
await page.evaluate(async box => { const k = window.korobok, { MATCHES } = await import('/src/matches.js'); k.save.seen.strike = 9; k.app.start({ box, heat: 0, seed: 21, pool: MATCHES.map(m => m.id) }); }, box);
let reloaded = false, picks = 0, strikes = 0;
const t0 = Date.now();
while (Date.now() - t0 < 50000) {
  const m = await page.evaluate(() => window.korobok.run?.told ? 'told' : window.korobok.mode);
  if (m === 'told') break;
  if (m === 'pick') { await page.waitForTimeout(400); await page.locator('.card').nth(picks++ % 3).tap(); if (!reloaded && picks > 2) { reloaded = true; const a = await page.evaluate(() => [window.korobok.run.n, window.korobok.run.own.length]); await page.waitForTimeout(200); await page.reload(); await page.waitForTimeout(700); await prep(); const b = await page.evaluate(() => [window.korobok.run?.n, window.korobok.run?.own.length]); console.log('перезагрузка', a, b); } }
  else if (m === 'lay') { strikes++; await page.evaluate(() => { const k = window.korobok, r = k.run; const n = P.PLAYERS.line(r, Math.random); k.burn(n); for (let i = 0; i < 6000 && r.phase === 'burn' && r.sticks.some(s => s.state === 'burn' || s.state === 'wait'); i++) r.step(); }); }
  await page.waitForTimeout(60);
}
await page.waitForTimeout(1900); await shot('e0');
const sum = await page.evaluate(() => { const k = window.korobok, r = k.run; return { n: r.n, phase: r.phase, told: r.told, score: r.score, best: r.stats.bestCount, sparks: k.save.sparks, album: k.save.album.length, saved: !!k.save.run, best0: JSON.stringify(k.save.best), goals: k.save.goals.length }; });
await page.locator('.duo button').nth(1).tap(); await page.waitForTimeout(500); await shot('e1');
await page.locator('nav button').nth(3).tap(); await page.waitForTimeout(400); await shot('e2'); await page.locator('.photos button').first().tap(); await page.waitForTimeout(500); await shot('e3');
console.log({ picks, strikes }, sum, g.errors.length ? [...new Set(g.errors)].slice(0, 5) : 'без ошибок');
await g.close();
