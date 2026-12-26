// Партия переживает уход домой, коробок дня и битое сохранение. node tests/keep.mjs
import assert from 'node:assert';
import { open } from './play.mjs';
const g = await open(390, 844, 8700 + Math.floor(Math.random() * 90)), { page } = g, st = () => page.evaluate(() => { const k = window.korobok; return { mode: k.mode, n: k.run?.n, saved: k.save.run?.d.n ?? null, own: k.run?.own.length }; });
await page.evaluate(() => { const k = window.korobok; k.save.totals.runs = 2; k.save.seen.strike = 9; k.app.start({ box: 'kitchen', heat: 0, seed: 5 }); const r = k.run; r.light = r.goal; r.dawn(); while (r.phase === 'pick') r.pick(0); r.events.length = 0; k.show(); });
const a = await st(); assert.equal(a.saved, 1);
await page.evaluate(() => window.korobok.app.home()); await page.waitForTimeout(400); await g.shot('home');
await page.evaluate(() => window.korobok.app.start({ box: 'sea', heat: 0, daily: '2026-12-27', seed: 1 })); assert.equal((await st()).saved, 1, 'коробок дня стёр партию');
await page.evaluate(() => window.korobok.app.home()); await page.waitForTimeout(300);
await page.locator('.info .striker').tap(); await page.waitForTimeout(300); const b = await st(); assert.deepEqual([b.n, b.own, b.mode], [1, a.own, 'lay']);
await page.reload(); await page.waitForTimeout(600); assert.equal((await st()).n, 1, 'перезагрузка');
await page.addInitScript(() => { if (sessionStorage.bad) return; sessionStorage.bad = 1; for (const k of Object.keys(localStorage)) { try { const o = JSON.parse(localStorage[k]); if (o.run) { o.run.d.sticks = 7; o.run.d.hand = null; localStorage[k] = JSON.stringify(o); sessionStorage.hurt = 1; } } catch {} } });
await page.reload(); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => sessionStorage.hurt), '1', 'сохранение не испорчено'); const c = await st(); console.log('после битой партии', c); assert.deepEqual([c.mode, c.saved], ['title', null]); await page.evaluate(() => window.korobok.app.start({ box: 'kitchen', heat: 0 })); assert.equal((await st()).mode, 'lay');
console.log(g.errors.length ? [...new Set(g.errors)].slice(0, 4) : 'без ошибок'); await g.close();
