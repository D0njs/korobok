// Снимает бумажных зверей: node tests/paper.mjs [запрос страницы] ... Кадры ложатся в shots/paper-*.png
// Например: node tests/paper.mjs who=fish "who=fish&one=600&v=1"  (без запроса снимает всех)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';
import { exe } from './play.mjs';

const port = 8131, server = await serve(port), browser = await chromium.launch({ executablePath: exe });
mkdirSync('shots', { recursive: true });
let bad = 0;
await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : ['']).map(async q => {
  const page = await browser.newPage({ viewport: { width: 980, height: 460 }, deviceScaleFactor: 2 }), say = m => { bad++; console.log(q, m); };
  page.on('pageerror', e => say(e.stack || e)); page.on('console', m => { if (['error', 'warning'].includes(m.type())) say(m.text()); });
  await page.goto(`http://localhost:${port}/tests/paper.html?${q}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 15000 }).catch(() => say('страница не дождалась зверей'));
  const file = `shots/paper-${q.replace(/[^\w]+/g, '_') || 'all'}.png`, one = /one=(\d+)/.exec(q);
  await page.screenshot({ path: file, fullPage: true, ...(one && { clip: { x: 6, y: 6, width: +one[1], height: +one[1] } }) });
  console.log(file, await page.evaluate(() => window.info)); await page.close();
}));
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
