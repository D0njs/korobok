// Картинки, которые один раз рисуются при запуске: атлас фонариков, шум, контуры для салюта, коробок со спичками.
import { PAPER } from './paper2.js';
import { STARS } from './shaders.js';

const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// Цвета салюта: [основной, второй] на каждый из четырёх вариантов.
const C = { coral: [1, .34, .2], gold: [1, .72, .24], rose: [1, .32, .58], mint: [.25, 1, .72], sky: [.3, .66, 1], violet: [.68, .4, 1], white: [1, .93, .8], lime: [.72, 1, .3], cream: [1, .86, .56] };
const BASE = [[C.coral, C.cream], [C.gold, C.white], [C.rose, C.gold], [C.mint, C.white]];
export const COLORS = {
  lamp: BASE, tall: [[C.sky, C.white], [C.gold, C.coral], [C.violet, C.rose], [C.lime, C.gold]], gold: Array(4).fill([C.gold, C.white]), fish: [[C.coral, C.gold], [C.gold, C.white], [C.rose, C.cream], [C.mint, C.lime]], crane: [[C.white, C.sky], [C.cream, C.coral], [C.rose, C.white], [C.sky, C.white]], rabbit: [[C.white, C.rose], [C.cream, C.gold], [C.rose, C.white], [C.mint, C.white]],
  jelly: [[C.violet, C.rose], [C.sky, C.violet], [C.rose, C.gold], [C.mint, C.sky]], star: [[C.gold, C.coral], [C.white, C.gold], [C.rose, C.gold], [C.sky, C.white]], hedgehog: [[C.lime, C.gold], [C.gold, C.coral], [C.mint, C.lime], [C.violet, C.rose]], bee: [[C.gold, C.white], [C.gold, C.lime], [C.cream, C.gold], [C.lime, C.white]],
  cat: [[C.rose, C.white], [C.gold, C.cream], [C.violet, C.rose], [C.sky, C.white]], doll: [[C.coral, C.lime], [C.gold, C.coral], [C.rose, C.mint], [C.sky, C.gold]], whale: [[C.sky, C.mint], [C.violet, C.sky], [C.mint, C.white], [C.rose, C.violet]],
  dragonHead: [[C.lime, C.gold], [C.coral, C.gold], [C.gold, C.rose], [C.mint, C.white]], dragonBody: [[C.lime, C.gold], [C.coral, C.gold], [C.gold, C.rose], [C.mint, C.white]], dragonTail: [[C.lime, C.gold], [C.coral, C.gold], [C.gold, C.rose], [C.mint, C.white]],
};

export function atlas() {
  const [canvas, g] = make(2048, 2048), cells = {}; let at = 0;
  for (const name in COLORS) {
    if (!PAPER[name] && name !== 'lamp') continue;
    cells[name] = { at, colors: COLORS[name] };
    for (let v = 0; v < 4; v++, at++) {
      g.save(); g.beginPath(); g.rect(at % 8 * 256, (at / 8 | 0) * 256, 256, 256); g.clip(); g.translate(at % 8 * 256, (at / 8 | 0) * 256); g.scale(1.28, 1.28);
      if (PAPER[name]) PAPER[name].draw(g, v); else plain(g, COLORS.lamp[v][0]); g.restore();
    }
  }
  return { canvas, cells };
}
function plain(g, c) {   // запасной фонарик, пока нет нарисованного
  const col = c.map(x => Math.round(x * 255)).join(), f = g.createRadialGradient(100, 116, 4, 100, 100, 84); f.addColorStop(0, '#fffbe6'); f.addColorStop(.45, '#ffe2a0'); f.addColorStop(1, `rgb(${col})`);
  g.fillStyle = f; g.beginPath(); g.ellipse(100, 100, 78, 70, 0, 0, 7); g.fill(); g.strokeStyle = '#7a2a1a66'; g.lineWidth = 2.5; for (const k of [.25, .6, 1]) { g.beginPath(); g.ellipse(100, 100, 78 * k, 70, 0, 0, 7); g.stroke(); }
}

// Мягкий шум, который повторяется без швов: облака, рябь, дым, пламя.
export function noise(n = 256) {
  const [c, g] = make(n, n), img = g.createImageData(n, n), lay = [];
  for (let ch = 0; ch < 2; ch++) for (let o = 0; o < 5; o++) { const s = 4 << o; lay.push({ ch, s, a: .5 ** o, v: Array.from({ length: s * s }, rnd) }); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const sum = [0, 0];
    for (const { ch, s, a, v } of lay) { const fx = x / n * s, fy = y / n * s, i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w), q = (X, Y) => v[Y % s * s + X % s]; sum[ch] += a * ((q(i, j) * (1 - su) + q(i + 1, j) * su) * (1 - sw) + (q(i, j + 1) * (1 - su) + q(i + 1, j + 1) * su) * sw); }
    const k = (y * n + x) * 4; img.data[k] = sum[0] / 1.94 * 255; img.data[k + 1] = sum[1] / 1.94 * 255; img.data[k + 2] = 0; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}

// Контуры зверей: STARS - 14 точек по силуэту. Рыбка взрывается рыбкой.
export function shapes() {
  const names = Object.keys(PAPER).filter(k => PAPER[k].line && k !== 'lamp'), h = Math.max(1, names.length), data = new Float32Array(STARS * h * 4), rows = {}, n = STARS - 14;
  names.forEach((name, row) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', PAPER[name].line); const L = p.getTotalLength(); rows[name] = row;
    for (let i = 0; i < n; i++) { const q = p.getPointAtLength(i / n * L); data.set([(q.x - 100) / 92, (q.y - 100) / 92, 0, 0], (row * STARS + i) * 4); }
  });
  return { data, h, rows };
}

export const PROPS = { match: [4, 4, 64, 660], box: [90, 4, 640, 244], deck: [0, 800, 1024, 210] };
export function props(title = 'КОРОБОК') {
  const [c, g] = make(1024, 1024), round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // спичка: осиновая палочка и головка
  g.save(); g.translate(4, 4);
  let f = g.createLinearGradient(20, 0, 44, 0); f.addColorStop(0, '#b98a52'); f.addColorStop(.3, '#f6dcae'); f.addColorStop(.7, '#e6bf86'); f.addColorStop(1, '#a87642'); g.fillStyle = f; round(21, 30, 22, 626, 3); g.fill();
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,70,30,${.06 + rnd() * .12})`; g.lineWidth = 1; const x = 23 + rnd() * 18, y = 40 + rnd() * 420; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 2 - 1, y + 60 + rnd() * 140); g.stroke(); }
  f = g.createRadialGradient(24, 18, 2, 32, 34, 36); f.addColorStop(0, '#ff8d6b'); f.addColorStop(.35, '#d8372a'); f.addColorStop(1, '#7c1420'); g.fillStyle = f; g.beginPath(); g.moveTo(32, 3); g.bezierCurveTo(58, 4, 56, 44, 44, 62); g.quadraticCurveTo(32, 70, 20, 62); g.bezierCurveTo(8, 44, 6, 4, 32, 3); g.fill();
  g.fillStyle = '#fff4'; g.beginPath(); g.ellipse(24, 20, 6, 11, .3, 0, 7); g.fill(); g.restore();
  // коробок: этикетка сверху, тёрка снизу
  g.save(); g.translate(90, 4);
  g.fillStyle = '#3a1712'; round(2, 2, 636, 240, 9); g.fill();
  f = g.createLinearGradient(0, 0, 0, 160); f.addColorStop(0, '#ffe9b8'); f.addColorStop(1, '#f7cf86'); g.fillStyle = f; round(8, 8, 624, 152, 5); g.fill();
  g.strokeStyle = '#c23a2a'; g.lineWidth = 5; round(20, 20, 600, 128, 3); g.stroke(); g.lineWidth = 1.6; round(28, 28, 584, 112, 2); g.stroke();
  g.fillStyle = '#c23a2a'; g.font = '900 92px Sofia, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 320, 90, 430);
  for (const s of [-1, 1]) { g.save(); g.translate(320 + s * 256, 84); g.fillStyle = '#e8892c'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, -8); g.lineTo(5, -26); g.lineTo(0, -38); g.lineTo(-5, -26); g.fill(); } g.fillStyle = '#c23a2a'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore(); }
  f = g.createLinearGradient(0, 164, 0, 238); f.addColorStop(0, '#5d2d22'); f.addColorStop(1, '#40190f'); g.fillStyle = f; round(8, 164, 624, 72, 4); g.fill();
  for (let i = 0; i < 1500; i++) { g.fillStyle = rnd() < .5 ? `rgba(255,170,120,${rnd() * .16})` : `rgba(20,5,0,${rnd() * .35})`; g.fillRect(10 + rnd() * 618, 166 + rnd() * 68, 2.4, 2.4); }
  for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(255,205,160,${.08 + rnd() * .16})`; g.lineWidth = 2 + rnd() * 5; const x = 250 + rnd() * 140; g.beginPath(); g.moveTo(x, 234); g.lineTo(x + rnd() * 24 - 12, 166); g.stroke(); }
  g.fillStyle = '#ffffff30'; g.fillRect(8, 8, 624, 5); g.restore();
  // доски мостков
  g.save(); g.translate(0, 800); f = g.createLinearGradient(0, 0, 0, 210); f.addColorStop(0, '#c98a62'); f.addColorStop(.12, '#9c5f49'); f.addColorStop(.5, '#6d3d3a'); f.addColorStop(1, '#42232c'); g.fillStyle = f; g.fillRect(0, 26, 1024, 184);
  for (let i = 0; i < 90; i++) { const y = 30 + rnd() * 176, x = rnd() * 1024, l = 60 + rnd() * 300; g.strokeStyle = rnd() < .6 ? `rgba(40,14,20,${.08 + rnd() * .2})` : `rgba(255,190,140,${.05 + rnd() * .12})`; g.lineWidth = .8 + rnd() * 1.8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + rnd() * 5 - 2, x + l * .6, y + rnd() * 5 - 2, x + l, y); g.stroke(); }
  for (const y of [78, 146]) { g.fillStyle = '#2a1018cc'; g.fillRect(0, y, 1024, 4); g.fillStyle = '#ffc79a33'; g.fillRect(0, y + 4, 1024, 2); }
  g.fillStyle = '#ffd9a8'; g.globalAlpha = .55; g.fillRect(0, 26, 1024, 2.5); g.restore();
  return c;
}
