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
    x.fillStyle = '#0c0806'; x.fillRect(0, 0, 1200, 630);
    ['kitchen', 'forest', 'theatre'].forEach((b, i) => { x.save(); x.translate(720 + i * 130, 60 + i * 26); x.rotate((i - 1) * 0.07); drawLabel(x, 0, 0, 330, 429, { box: b, title: '', n: i + 1, stars: 0 }); x.restore(); });
    x.font = '900 170px Sofia'; x.fillStyle = '#dd4327'; x.fillText('Коробок', 66, 316); x.fillStyle = '#f0dfba'; x.fillText('Коробок', 60, 310);
    x.font = '700 44px Sofia'; x.fillStyle = '#b9a582'; x.fillText('Спичка горит двенадцать секунд.', 64, 390); x.fillText('Потом всё начинается снова.', 64, 440);
  });
  return res;
});
for (const k in out) writeFileSync(`assets/${k}.png`, Buffer.from(out[k], 'base64'));
console.log(Object.keys(out).join(', '), g.errors.length ? g.errors.slice(0, 3) : 'без ошибок');
await g.close();
