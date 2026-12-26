// Съёмка стенда скрытым браузером: node tests/shot.mjs [что] [ключи]
//   что: имена сцен через запятую или all (список в SCENES), либо произвольный запрос ?box=attic&loop=4
//   --size=390x844,375x667  --dpr=2  --sw (программный WebGL)  --sheet=имя (склеить в один лист)
import { chromium } from 'playwright-core';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'shots'); mkdirSync(out, { recursive: true });
const args = process.argv.slice(2), opt = {};
for (const a of args.filter(a => a.startsWith('--'))) { const i = a.indexOf('='); opt[a.slice(2, i < 0 ? undefined : i)] = i < 0 || a.slice(i + 1); }
const what = args.filter(a => !a.startsWith('--'));

const boxes = ['kitchen', 'attic', 'forest', 'sea', 'theatre', 'blizzard'];
export const SCENES = {
  title: 'mode=title', choose: 'mode=choose&loop=4', burn1: 'loop=0&t=300', burn5: 'loop=5&t=420', burn10: 'loop=9&t=400',
  slash: 'loop=2&slash=2&seed=8', cut: 'loop=3&cut=2&least=3&seed=13&box=attic', flash: 'loop=6&flash=1', rewind: 'loop=7&mode=rewind&rewind=0.45', won: 'mode=won&loop=8', lost: 'mode=lost&loop=6',
  cast: 'view=cast', hazards: 'box=theatre&loop=2&t=200&zoo=1', labels: 'view=labels', snaps: 'view=snaps', icons: 'view=icons', world: 'view=world',
};
for (const b of boxes) {
  SCENES['burn-' + b] = `box=${b}&loop=5&t=430`; SCENES['world-' + b] = `view=world&box=${b}`;
  SCENES['boss-' + b] = `box=${b}&loop=8&t=330`; SCENES['title-' + b] = `mode=title&box=${b}`;
}
const list = what.length === 1 && what[0] === 'all' ? Object.keys(SCENES) : (what.join(',') || 'title').split(',');
const sizes = (opt.size || '390x844').split(',').map(s => s.split('x').map(Number));

const exe = join(process.env.LOCALAPPDATA, 'ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe');
if (!existsSync(exe)) throw new Error('нет браузера ' + exe);
const srv = await serve(+opt.port || 8131);
const gl = opt.sw ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const br = await chromium.launch({ executablePath: exe, args: [...gl, '--autoplay-policy=no-user-gesture-required'] });
let bad = 0; const files = [];
try {
  // Сцены снимаются по несколько сразу: каждая в своей странице, общий браузер и сервер.
  const jobs = sizes.flatMap(([w, h]) => list.map(name => ({ w, h, name }))), many = +opt.jobs || 4;
  const shoot = async ({ w, h, name }) => {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +opt.dpr || 2 }), page = await ctx.newPage(), say = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { bad++; say.push('  ' + m.type() + ' ' + m.text()); } else if (opt.log) say.push('  ' + m.text()); });
    page.on('pageerror', e => { bad++; say.push('  ОШИБКА ' + (e.stack || e.message)); });
    const q = SCENES[name] || name.replace(/^\?/, '');
    await page.goto(`http://127.0.0.1:${+opt.port || 8131}/tests/lab.html?shot=1&${q}${opt.add ? '&' + opt.add : ''}`);
    try { await page.waitForFunction(() => window.labReady || window.labFail, null, { timeout: (+opt.wait || 25) * 1000 }); } catch { bad++; say.push('  стенд не дождался готовности'); }
    const file = join(out, `${name.replace(/[^\w-]+/g, '_').slice(0, 60)}-${w}.png`), full = await page.evaluate(() => !!window.labFull), info = await page.evaluate(() => window.labInfo || '');
    await page.screenshot({ path: file, fullPage: full }); files.push(file);
    console.log([file.slice(root.length) + ' ' + info, ...say].join('\n'));
    await ctx.close();
  };
  await Promise.all(Array.from({ length: many }, async () => { while (jobs.length) await shoot(jobs.shift()); }));
} finally { await br.close(); srv.close(); }
if (opt.sheet) writeFileSync(join(out, opt.sheet + '.txt'), files.join('\n'));
console.log(bad ? `замечаний в консоли: ${bad}` : 'консоль чистая');
process.exit(bad ? 1 : 0);
