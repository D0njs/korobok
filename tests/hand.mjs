// Играет касаниями, как человек: чиркает, целится в самую густую кучу, бросает. node tests/hand.mjs [песен] [ширина] [высота]
import { open } from './play.mjs';
const [songs = 1, w = 390, h = 844, port = 8152, name = 'hand'] = process.argv.slice(2), g = await open(+w, +h, +port), { page, touch, shot } = g; let n = 0;
const snap = async () => { if (n < 9) await shot(`${name}-${n++}`); };
const cards = [];
try {
  await page.waitForFunction(() => window.korobok?.sky, null, { timeout: 9000 }); await page.waitForTimeout(1900); await snap();
  for (let i = 0, done = 0; i < 40 && done < +songs; i++) {
    await page.waitForFunction(() => { const k = window.korobok, s = k.sky; return k.mode === 'won' || k.mode === 'lost' || (k.mode === 'play' || k.mode === 'title') && s.box > 0 && !s.busy && !s.lit.length && !s.flights.length; }, null, { timeout: 45000 });
    const mode = await page.evaluate(() => window.korobok.mode);
    if (mode === 'lost') { await page.waitForTimeout(500); await snap(); console.log('проиграл'); break; }
    if (mode === 'won') { await page.waitForTimeout(900); await snap(); done++; const c = page.locator('.card').nth(i % 3); if (done < +songs && await c.count()) { cards.push(await c.locator('b').textContent()); await c.tap(); await page.waitForTimeout(1500); } continue; }
    await page.waitForTimeout(500);
    const aim = await page.evaluate(() => { const k = window.korobok, s = k.sky; let best = null, m = 0; for (const o of s.lamps) { if (o.y > s.H - 10) continue; const n = s.lamps.filter(q => Math.hypot(q.x - o.x, q.y - o.y) < 85).length; if (n > m) { m = n; best = o; } } const H = s.H; return { side: (best.x - 195) / 2.3 * k.stage.k, up: ((H - 14 - best.y) * 165 / (H - 20) + 24) * k.stage.k, m }; });
    const x0 = w / 2, y0 = h - 60; await touch('touchStart', x0, y0); for (let j = 1; j <= 9; j++) { await touch('touchMove', x0 + aim.side * j / 9, y0 - aim.up * j / 9); await page.waitForTimeout(18); }
    if (i < 1) { await page.waitForTimeout(260); await snap(); } await touch('touchEnd', 0, 0); if (i < 1) { await page.waitForTimeout(250); await snap(); await page.waitForTimeout(1300); await snap(); } else await page.waitForTimeout(900);
  }
} catch (e) { console.log(String(e).slice(0, 500)); await shot(name + '-err'); }
console.log(await page.evaluate(() => { const k = window.korobok, s = k.sky; return { mode: k.mode, stop: k.run.stop, n: s.n, of: s.notes.length, box: s.box, best: s.best, thrown: s.thrown, herd: k.run.herd.slice(29) }; }), cards, 'кадров', n);
console.log('ошибки:', g.errors.length ? [...new Set(g.errors)].slice(0, 6).map(e => e.slice(0, 700)) : 'нет'); await g.close();
