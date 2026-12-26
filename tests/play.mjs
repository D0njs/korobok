// Играет в настоящую игру касаниями на экране телефона и снимает кадры в shots/.
// node tests/play.mjs [петель] [ширина] [высота] [мир]
import { chromium } from 'playwright-core';
import { readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';

const base = join(process.env.LOCALAPPDATA, 'ms-playwright'), dir = readdirSync(base).find(d => d.startsWith('chromium_headless_shell'));
const sub = readdirSync(join(base, dir)).find(d => d.startsWith('chrome'));
export const exe = join(base, dir, sub, 'chrome-headless-shell.exe');
export async function open(w = 390, h = 844, port = 8140, init) {
  const server = await serve(port), browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ru-RU' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.stack || e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(700);
  mkdirSync('shots', { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  return { page, errors, touch, shot: n => page.screenshot({ path: `shots/${n}.png` }), close: async () => { await browser.close(); server.close(); } };
}

if (process.argv[1].endsWith('play.mjs')) {
  const loops = +process.argv[2] || 3, g = await open(+process.argv[3] || 390, +process.argv[4] || 844), { page, touch, shot } = g;
  if (process.env.STUB) { await (await import('./tmp-lib.mjs')).stub(page); g.errors.length = 0; await page.reload(); await page.waitForTimeout(800); }
  for (let n = 0; n < loops; n++) {
    await page.waitForFunction(() => window.korobok.mode === 'choose' || window.korobok.run?.told, null, { timeout: 60000 });
    if (await page.evaluate(() => window.korobok.run.told)) break;
    await page.waitForTimeout(600); await shot(`p${n}-choose`);
    const box = await page.locator('.card').nth(n % await page.locator('.card').count()).boundingBox();
    let x = box.x + box.width / 2, y = box.y + box.height / 2;
    await touch('touchStart', x, y);
    for (let i = 0; i < 6; i++) { y -= 8; await touch('touchMove', x, y); await page.waitForTimeout(16); }
    let i = 0;
    while (await page.evaluate(() => window.korobok.mode === 'burn')) {
      const a = (i / 40 + n) * 2.2; x = 195 + Math.cos(a) * 90; y = 520 + Math.sin(a * 1.3) * 130;
      await touch('touchMove', x, y); await page.waitForTimeout(16);
      if (++i === 200) await shot(`p${n}-burn`);
    }
    await touch('touchEnd', x, y); await page.waitForTimeout(300); await shot(`p${n}-rewind`);
  }
  console.log(await page.evaluate(() => { const r = window.korobok.run; return { n: r.n, candle: r.candle, score: r.score, stats: r.stats, mode: window.korobok.mode }; }));
  console.log('ошибки:', g.errors.length ? [...new Set(g.errors)].slice(0, 8) : 'нет');
  await g.close();
}
