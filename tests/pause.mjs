import { open } from './play.mjs';
const g = await open(390, 844, 8800 + Math.floor(Math.random() * 90)), { page } = g;
await page.evaluate(() => { const r = window.korobok.run; for (const t of ['banger', 'moon', 'comet', 'comet', 'magnet', 'phoenix']) r.give(t, true); });
await page.locator('.top .round').tap(); await page.waitForTimeout(300); await g.shot('pause'); console.log(g.errors.length ? g.errors.slice(0, 3) : 'без ошибок'); await g.close();
