// Лучшая фигура попадает на снимок. node tests/photo.mjs
import assert from 'node:assert';
import { open } from './play.mjs';
const g = await open(390, 844, 8600 + Math.floor(Math.random() * 90)), { page } = g;
await page.evaluate(async () => { const k = window.korobok, P = await import('/tests/player.mjs'), r = k.run; k.save.seen.strike = 9; window.laid = 0; const n = P.PLAYERS.line(r, Math.random); window.laid = r.sticks.filter(s => s.state === 'lay').length; r.goal = 1; r.tables = 1; k.burn(n); });
await page.waitForFunction(() => window.korobok.run.told, null, { timeout: 20000 }); await page.waitForTimeout(2200); await g.shot('photo');
const d = await page.evaluate(() => ({ laid: window.laid, photo: (window.korobok.run.photo || []), album: window.korobok.save.album[0].fig.length })); console.log(JSON.stringify(d));
assert.ok(d.photo.length > 0 && d.album === d.photo.length); console.log(g.errors.length ? g.errors.slice(0, 3) : 'без ошибок'); await g.close();
