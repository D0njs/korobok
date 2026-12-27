// Иконки и картинка для ссылки рисуются самой игрой. node tests/icons.mjs
import { open } from './play.mjs';
import { writeFileSync } from 'node:fs';
const save = (f, url) => writeFileSync('assets/' + f, Buffer.from(url.split(',')[1], 'base64'));
const g = await open(1200, 860, 8190), { page } = g; await page.waitForFunction(() => window.korobok?.sky);
for (const size of [512, 192, 180]) save(`icon-${size}.png`, await page.evaluate(size => {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.scale(size / 512, size / 512);
  const sky = x.createLinearGradient(0, 0, 0, 512); [[0, '#1b2160'], [.4, '#5a3f96'], [.74, '#df5f7e'], [1, '#ffb066']].forEach(([a, b]) => sky.addColorStop(a, b)); x.fillStyle = sky; x.fillRect(0, 0, 512, 512);
  const cx = 256, cy = 196, glow = x.createRadialGradient(cx, cy, 10, cx, cy, 230); glow.addColorStop(0, '#fff0b8'); glow.addColorStop(.35, '#ffb45a99'); glow.addColorStop(1, '#ff8a4a00'); x.fillStyle = glow; x.fillRect(0, 0, 512, 512);
  // Спичка снизу, её огонь раскрывается салютом.
  x.lineCap = 'round'; const wood = x.createLinearGradient(236, 0, 276, 0); wood.addColorStop(0, '#ffe2a8'); wood.addColorStop(1, '#c98a48'); x.fillStyle = wood; x.beginPath(); x.roundRect(239, 210, 34, 330, 8); x.fill();
  const hues = ['#ffd84a', '#ff6f91', '#58e6cf']; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 178 : 132, col = hues[i % 3]; if (Math.abs(Math.sin(a) - 1) < .02) continue; const X = cx + Math.cos(a) * r, Y = cy + Math.sin(a) * r, t = x.createLinearGradient(cx, cy, X, Y); t.addColorStop(.2, col + '00'); t.addColorStop(1, col); x.strokeStyle = t; x.lineWidth = 13; x.beginPath(); x.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); x.lineTo(X, Y); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(X, Y, 15, 0, 7); x.fill(); x.fillStyle = '#fffbe8'; x.beginPath(); x.arc(X, Y, 7, 0, 7); x.fill(); }
  const f = (w, h, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - h); x.bezierCurveTo(cx + w * .4, cy - h * .3, cx + w, cy, cx + w, cy + 34); x.bezierCurveTo(cx + w, cy + 34 + w, cx - w, cy + 34 + w, cx - w, cy + 34); x.bezierCurveTo(cx - w, cy, cx - w * .4, cy - h * .3, cx, cy - h); x.fill(); }; f(58, 104, '#ff8a2a'); f(41, 70, '#ffd24a'); f(24, 36, '#fffbe0');
  x.fillStyle = '#d8322a'; x.beginPath(); x.ellipse(256, 232, 27, 37, 0, 0, 7); x.fill(); x.fillStyle = '#ff9c86'; x.beginPath(); x.ellipse(247, 220, 7, 14, .3, 0, 7); x.fill();
  return c.toDataURL('image/png');
}, size));
// Картинка для ссылки: живой кадр с салютом.
await page.waitForTimeout(1500);
await page.evaluate(() => { const k = korobok, s = k.sky; k.mode = 'play'; for (let i = 0; i < 240; i++) s.step(); s.ev.length = 0; document.getElementById('garland').style.display = document.getElementById('pause').style.display = document.getElementById('puffs').style.display = 'none'; k.hud.chain = () => {}; k.hud.hint = () => {}; k.hud.close(); document.getElementById('tip').style.display = document.getElementById('chain').style.display = 'none'; const e = document.createElement('div'); e.innerHTML = '<h1 style="font-size:170px">Коробок</h1><p style="font-size:40px;font-weight:700;margin-top:6px;text-shadow:0 2px 8px #000c">Одна спичка, и небо играет песню</p>'; e.style.cssText = 'position:fixed;left:0;right:0;top:34px;text-align:center;z-index:9'; document.body.append(e); const l = s.lamps.filter(o => !o.state).sort((a, b) => a.x - b.x); s.throw(l[l.length >> 1].x, l[l.length >> 1].y);
  let n = 0; const id = setInterval(() => { if (++n > 26) return clearInterval(id); const c = [[1.5, .9, .35], [1.4, .45, .75], [.4, 1.3, 1.2], [1.3, 1.1, .5]]; const left = n % 2, x = left ? -330 + Math.random() * 230 : 490 + Math.random() * 230; k.stage.boom(x, 120 + Math.random() * 200, 70 + Math.random() * 70, { a: c[n % 4], b: c[(n + 1) % 4], hold: 1.2 }); }, 130); });
await page.waitForTimeout(3100); await page.screenshot({ path: 'shots/og-big.png', clip: { x: 0, y: 0, width: 1200, height: 630 } }); await g.close();
