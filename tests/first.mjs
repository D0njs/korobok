// Самый первый запуск глазами нового человека: node tests/first.mjs
import { open } from './play.mjs';
const g = await open(390, 844, 8900 + Math.floor(Math.random() * 90)), { page, touch, shot } = g;
await page.waitForTimeout(700); await shot('f0');
const b = await page.locator('.card').first().boundingBox(); let x = b.x + b.width / 2, y = b.y + b.height / 2;
await touch('touchStart', x, y); for (let i = 0; i < 14; i++) { y -= 26; await touch('touchMove', x, y); await page.waitForTimeout(12); }
await shot('f1');
for (const [i, sx] of [[2, -1], [3, 1], [4, -1]]) { await page.waitForTimeout(900); for (let k = 0; k < 16; k++) { x += sx * 16; y += Math.sin(k / 3) * 9; await touch('touchMove', x, y); await page.waitForTimeout(12); } await shot('f' + i); }
console.log(await page.evaluate(() => { const r = window.korobok.run; return { t: r.t, kills: r.stats.kills, slashed: r.stats.slashed, bestCut: r.stats.bestCut, fuel: +r.fuel.toFixed(2), candle: r.candle }; }), g.errors.length ? g.errors.slice(0, 4) : 'без ошибок');
await g.close();
