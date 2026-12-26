// Первый запуск глазами нового человека: node tests/first.mjs [ширина] [высота]
import { open } from './play.mjs';
const g = await open(+process.argv[2] || 390, +process.argv[3] || 844, 8900 + Math.floor(Math.random() * 90)), { page, touch, shot } = g;
const at = e => page.evaluate(e => { const k = window.korobok, s = k.app.renderer.scale(), [x0, y0] = k.app.renderer.toWorld(0, 0), p = e.n === undefined ? k.EDGES[e.e] : k.NODES[e.n]; return [(p.x - x0) * s, (p.y - y0) * s + 52]; }, e);
const drag = async (x, y, X, Y, mid) => { await touch('touchStart', x, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x + (X - x) * i / 12, y + (Y - y) * i / 12); await page.waitForTimeout(12); } if (mid) await shot(mid); await touch('touchEnd', X, Y); await page.waitForTimeout(60); };
const centre = async q => { const b = await page.locator(q).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
await page.waitForTimeout(700); await shot('f0');
const put = async (edges, mid) => { for (const [i, e] of edges.entries()) { if (!await page.locator('.m').count()) break; await drag(...await centre('.m'), ...await at({ e }), i === 1 ? mid : null); } };
const cells = await page.evaluate(() => window.korobok.view.guide), knot = await page.evaluate(e => window.korobok.EDGES[e].a, cells[0]);
await put(cells.slice(0, 6), 'f1'); await shot('f2');
await drag(...await centre('.band'), ...await at({ n: knot }), 'f3');
for (let i = 0; i < 3; i++) { await page.waitForTimeout(500); await shot('f' + (4 + i)); }
await page.waitForFunction(() => window.korobok.mode === 'lay' || window.korobok.mode === 'pick', null, { timeout: 20000 }); await page.waitForTimeout(500); await shot('f7');
console.log(await page.evaluate(() => { const r = window.korobok.run; return { mode: window.korobok.mode, light: r.light, goal: r.goal, strikes: r.strikes, hand: r.hand.length, lit: r.stats.lit, best: r.stats.bestCount }; }), g.errors.length ? [...new Set(g.errors)].slice(0, 5) : 'без ошибок');
await g.close();
