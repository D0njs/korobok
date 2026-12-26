import { open } from './play.mjs';
import { stub } from './tmp-lib.mjs';
const g = await open(390, 844, 8141, null); const { page } = g; await stub(page);
g.errors.length = 0; await page.reload(); await page.waitForTimeout(900); await g.shot('s-first');
await page.evaluate(() => { const k = window.korobok; k.save.totals.runs = 1; k.save.sparks = 340; k.app.home(); });
await page.waitForTimeout(500); await g.shot('s-home');
for (const i of [1, 2, 3, 4]) { await page.locator('nav button').nth(i).tap(); await page.waitForTimeout(250); await g.shot('s-tab' + i); }
console.log(g.errors.length ? [...new Set(g.errors)].slice(0, 6) : 'без ошибок');
await g.close();
