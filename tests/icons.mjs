// Значки приложения и картинка для ссылок, нарисованные самой игрой: node tests/icons.mjs
import { writeFileSync } from 'node:fs';
import { open } from './play.mjs';
const g = await open(390, 844, 8142);
const out = await g.page.evaluate(async () => {
  const { drawIcon, drawLabel } = await import('/src/label.js'), res = {};
  const png = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c.toDataURL('image/png').split(',')[1]; };
  for (const s of [180, 192, 512]) res['icon-' + s] = png(s, s, x => drawIcon(x, s));
  await document.fonts.load('900 120px Sofia', 'Коробок');
  res.og = png(1200, 630, x => {
    x.fillStyle = '#1f7a78'; x.fillRect(0, 0, 1200, 630); x.fillStyle = '#ffffff1c';
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; x.beginPath(); x.moveTo(860, 330); x.lineTo(860 + Math.cos(a) * 1500, 330 + Math.sin(a) * 1500); x.lineTo(860 + Math.cos(a + 0.175) * 1500, 330 + Math.sin(a + 0.175) * 1500); x.fill(); }
    const card = (X, Y, a, o) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = '#2a1e1a'; x.fillRect(-4, -4, 368, 476); drawLabel(x, 0, 0, 360, 468, o); x.restore(); };
    card(620, 110, -0.1, { box: 'forest', title: '', n: 3, stars: 0 });
    card(790, 74, 0.06, { box: 'kitchen', title: 'Кухня', score: 44884, stars: 3, fig: [['plain', 26], ['banger', 32], ['comet', 42], ['fat', 37], ['spark', 48], ['phoenix', 43], ['plain', 45]] });
    x.font = '900 158px Sofia'; x.fillStyle = '#2a1e1a'; x.fillText('Коробок', 70, 306); x.fillStyle = '#dd4327'; x.fillText('Коробок', 65, 301); x.fillStyle = '#fff1cf'; x.fillText('Коробок', 58, 294);
    x.font = '700 46px Sofia'; x.fillStyle = '#fff1cf'; x.fillText('Одна спичка. Один чирк.', 62, 380); x.fillText('И весь стол в огне.', 62, 432);
  });
  return res;
});
for (const k in out) writeFileSync(`assets/${k}.png`, Buffer.from(out[k], 'base64'));
console.log(Object.keys(out).join(', '), g.errors.length ? g.errors.slice(0, 3) : 'без ошибок');
await g.close();
