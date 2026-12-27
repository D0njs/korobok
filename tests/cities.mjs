// Открытки всех городов на одном листе: node tests/cities.mjs [город,город]
import { open } from './play.mjs';
const g = await open(390, 844, 8201), { page } = g, only = process.argv[2] || '';
const url = await page.evaluate(async only => {
  const { city, CITIES } = await import('/src/cities.js'), ids = only ? only.split(',') : Object.keys(CITIES), n = only ? Math.min(2, ids.length) : 4, W = 390, H = 270, k = only ? 2 : 1.25, c = document.createElement('canvas'); c.width = W * n * k; c.height = Math.ceil(ids.length / n) * H * k; const x = c.getContext('2d'); x.scale(k, k);
  ids.forEach((id, i) => { const t = city(id), X = i % n * W, Y = (i / n | 0) * H; x.save(); x.beginPath(); x.rect(X + 2, Y + 2, W - 4, H - 4); x.clip(); const s = x.createLinearGradient(0, Y - 200, 0, Y + H); [[0, t.c0], [.5, t.c1], [.8, t.c2], [1, t.c3]].forEach(q => s.addColorStop(...q)); x.fillStyle = s; x.fillRect(X, Y, W, H); x.drawImage(t.pic, 390, 640 - H * 2, 780, H * 2, X, Y, W, H);
    const l = document.createElement('canvas'); l.width = 1560; l.height = 640; const q = l.getContext('2d'); q.drawImage(t.win, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffc860'; q.fillRect(0, 0, 1560, 640); x.drawImage(l, 390, 640 - H * 2, 780, H * 2, X, Y, W, H); x.fillStyle = '#fff'; x.font = '700 16px sans-serif'; x.fillText(t.name[0], X + 12, Y + 24); x.restore(); });
  return c.toDataURL('image/png');
}, only).catch(e => { console.log(String(e).slice(0, 900)); return null; });
if (url) (await import('node:fs')).writeFileSync('shots/cities.png', Buffer.from(url.split(',')[1], 'base64')); console.log(g.errors); await g.close();
