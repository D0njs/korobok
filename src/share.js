// Открытка, которой можно похвастаться: кадр вечера, подпись и число. Уходит через обычное окно «Поделиться».
import { tr } from './i18n.js';

export async function share(stage, { top, label, big }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), s = stage.canvas, W = c.width = 1080, H = c.height = 1350, k = Math.max(W / s.width, H / s.height), url = location.href.split(/[?#]/)[0];
  g.drawImage(s, (W - s.width * k) / 2, Math.max(H - s.height * k, Math.min(0, 1080 - stage.shore / stage.vh * s.height * k)), s.width * k, s.height * k);
  const f = g.createLinearGradient(0, 0, 0, 760); f.addColorStop(0, '#120c30f0'); f.addColorStop(.6, '#120c30a0'); f.addColorStop(1, '#120c3000'); g.fillStyle = f; g.fillRect(0, 0, W, 760);
  g.textAlign = 'center'; g.shadowColor = '#000c'; g.shadowBlur = 20; const line = (text, y, size, col) => { g.font = `900 ${size}px Sofia, sans-serif`; g.fillStyle = col; g.fillText(text, W / 2, y, 980); };
  line(tr('title'), 140, 110, '#ffc46a'); line(top, 225, 54, '#fff1d2'); line(label, 325, 60, '#ffe08a'); line(String(big), 600, 330, '#ffffff'); line(url.replace(/^https?:\/\/|\/$/g, ''), 1318, 42, '#fff1d2');
  const text = `${tr('title')}. ${top}. ${label}: ${big}. ${url}`, file = new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .9))], 'korobok.jpg', { type: 'image/jpeg' });
  try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text }); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); return true; } } catch { /* передумал */ }
  return false;
}
