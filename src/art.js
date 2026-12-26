// Атлас спрайтов 2048×2048 (три краски в каналах R, G, B) и рисунок стола для каждого мира.
import { canvas, circ, ell, rect, smooth, seg, rng, Press, SOFT } from './art-kit.js';
import { drawFoe, drawDebt, drawLead, KINDS, FRAMES, SPAN } from './art-foes.js';
import { paintBoss, BOSS_CELLS, BOSS } from './art-boss.js';
import { WORLDS } from './art-worlds.js';

export const A = 2048, CELL = 128;
const kindAt = new Map(KINDS.map((k, i) => [k, i]));
// Места в атласе: u0, v0, u1, v1 подряд по номеру клетки.
export const UV = new Float32Array(256 * 4);
const put = (i, x, y, w, h, pad = 1) => { UV[i * 4] = (x + pad) / A; UV[i * 4 + 1] = (y + pad) / A; UV[i * 4 + 2] = (x + w - pad) / A; UV[i * 4 + 3] = (y + h - pad) / A; return i; };
for (let i = 0; i < 64; i++) put(i, (i % 16) * CELL, (i >> 4) * CELL, CELL, CELL);
export const CANDLE = put(64, 0, 512, 128, 256), PUDDLE = put(65, 128, 512, 256, 128), DEBT = put(66, 128, 640, 128, 128), STICK = put(67, 384, 512, 64, 256), HEAD = put(68, 448, 512, 64, 64), LEAD = put(69, 512, 512, 128, 128), BURNER = put(70, 640, 512, 256, 256);
for (let i = 0; i < BOSS_CELLS; i++) put(BOSS + i, (i % 4) * 512, 1024 + (i >> 2) * 512, 512, 512, 2);
export const foeCell = (kind, frame) => (kindAt.get(kind) ?? KINDS.length - 1) * FRAMES + frame;
export { SPAN };

function at(g, x, y, w, h, unit, draw) {           // клетка с началом координат в середине
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); g.scale(unit, unit); draw(g); g.restore();
}

function candle(g) {                               // 128×256: оплывшая свеча, верх в y = 26
  const T = 26;
  g.translate(0, -128);
  const body = smooth([[-40, T + 2], [-44, 60], [-41, 120], [-43, 200], [-44, 270], [44, 270], [43, 200], [42, 120], [44, 60], [40, T + 2]]);
  g.fillStyle = 'rgb(205,0,0)'; g.fill(body); g.fillRect(-42, T + 4, 84, 240);
  g.save(); g.clip(rect(-44, T, 88, 260));
  g.fillStyle = 'rgb(150,0,0)'; g.fillRect(18, T, 30, 260);                 // теневая сторона
  g.fillStyle = 'rgb(205,150,0)'; g.fill(smooth([[-34, 60], [-28, 44], [-22, 60], [-23, 150], [-28, 220], [-34, 150]]));
  const gl = g.createLinearGradient(0, T, 0, T + 92); gl.addColorStop(0, 'rgba(0,0,255,.95)'); gl.addColorStop(1, 'rgba(0,0,255,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.fillRect(-46, T, 92, 100); g.globalCompositeOperation = 'source-over';
  g.restore();
  for (const [x, y, w] of [[-37, 96, 9], [-16, 66, 8], [9, 128, 10], [33, 82, 9]]) {   // потёки
    g.fillStyle = 'rgb(235,70,40)'; g.beginPath(); g.moveTo(x - w, T + 6); g.lineTo(x - w * 0.8, y); g.arc(x, y, w, Math.PI, 0, true); g.lineTo(x + w, T + 6); g.fill();
    g.strokeStyle = 'rgb(90,0,0)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, w, 0.2, 2.6); g.stroke();
    g.fillStyle = 'rgb(160,255,0)'; g.fill(ell(x - w * 0.35, y - 2, 2.4, 6));
  }
  g.fillStyle = 'rgb(245,90,90)'; g.fill(ell(0, T + 3, 42, 13)); g.strokeStyle = 'rgb(120,20,0)'; g.lineWidth = 2; g.stroke(ell(0, T + 3, 42, 13));
  g.fillStyle = 'rgb(255,190,170)'; g.fill(ell(0, T + 4, 30, 8));
  g.strokeStyle = '#000'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke(smooth([[0, T + 5], [1, T - 8], [4, T - 18]], false));
}
function puddle(g) {                               // лужица воска у подножия
  const r = rng(4), q = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, k = 0.86 + r() * 0.24; q.push([Math.cos(a) * 112 * k, Math.sin(a) * 44 * k]); }
  g.fillStyle = 'rgb(70,0,0)'; g.save(); g.translate(0, 7); g.fill(smooth(q)); g.restore();
  g.fillStyle = 'rgb(205,20,20)'; g.fill(smooth(q)); g.fillStyle = 'rgb(240,90,60)'; g.fill(ell(-8, -6, 78, 24)); g.fillStyle = 'rgb(200,255,0)'; g.fill(ell(-62, -14, 14, 5, -0.4));
}
function stick(g) {                                // 64×256: древко, верх обгорел
  g.fillStyle = 'rgb(200,0,0)'; g.fill(rect(-9, -120, 18, 240, 3)); g.fillStyle = 'rgb(130,0,0)'; g.fillRect(3, -120, 6, 238);
  g.strokeStyle = 'rgb(90,0,0)'; g.lineWidth = 1.6; for (const [x, a, b] of [[-5, -60, 10], [-1, -20, 80], [-6, 40, 110], [1, -100, -50]]) g.stroke(seg(x, a, x + 1, b));
  g.fillStyle = 'rgb(20,220,0)'; g.fillRect(-9, 92, 18, 8); g.fillRect(-9, 104, 18, 14);
}
function head(g) { g.fillStyle = '#000'; g.fill(circ(0, 0, 15)); g.fillStyle = 'rgb(0,230,120)'; g.fill(circ(0, 1, 12)); g.fillStyle = 'rgb(255,255,255)'; g.fill(ell(-4, -4, 3, 4, 0.5)); }

function burner(g) {                               // 256×256: чугунная конфорка сверху
  const ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(circ(0, 0, r)); };
  g.fillStyle = 'rgb(46,0,0)'; g.fill(circ(0, 0, 118)); ring(116, 5, 'rgb(150,120,0)'); ring(104, 3, 'rgb(0,0,0)');
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + Math.PI / 4); g.fillStyle = 'rgb(0,0,0)'; g.fillRect(24, -12, 96, 24); g.fillStyle = 'rgb(120,20,0)'; g.fillRect(24, -8, 96, 16); g.fillStyle = 'rgb(255,190,0)'; g.fillRect(28, -6, 88, 4); g.restore(); }
  g.fillStyle = 'rgb(20,0,0)'; g.fill(circ(0, 0, 66)); g.fillStyle = 'rgb(110,10,0)'; g.fill(circ(0, 0, 58)); ring(58, 4, 'rgb(230,150,0)');
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.fillStyle = 'rgb(0,0,120)'; g.fill(circ(Math.cos(a) * 62, Math.sin(a) * 62, 4)); }
  g.fillStyle = 'rgb(70,0,0)'; g.fill(circ(0, 0, 36)); ring(36, 3, 'rgb(190,110,0)'); g.fillStyle = 'rgb(255,170,0)'; g.fill(ell(-14, -16, 9, 4, -0.7));
}

export function buildAtlas() {
  const c = canvas(A, A), g = c.getContext('2d', SOFT);
  KINDS.forEach((k, i) => { for (let f = 0; f < FRAMES; f++) { const n = i * FRAMES + f; at(g, (n % 16) * CELL, (n >> 4) * CELL, CELL, CELL, CELL / 2 / SPAN, q => drawFoe(q, k, f / FRAMES)); } });
  at(g, 0, 512, 128, 256, 1, candle); at(g, 128, 512, 256, 128, 1, puddle); at(g, 128, 640, 128, 128, 64 / SPAN, drawDebt);
  at(g, 384, 512, 64, 256, 1, stick); at(g, 448, 512, 64, 64, 1, head); at(g, 512, 512, 128, 128, 64 / SPAN, drawLead); at(g, 640, 512, 256, 256, 1, burner);
  return c;
}
// Нижняя половина атласа: части одного босса. Перерисовывается, когда приходит другой.
export function buildBoss(kind) {
  const c = canvas(A, A / 2), g = c.getContext('2d', SOFT);
  for (let i = 0; i < BOSS_CELLS; i++) at(g, (i % 4) * 512, (i >> 2) * 512, 512, 512, 256, q => paintBoss(q, kind, i));
  return c;
}

// Рисунок стола. rect: видимая часть мира с запасом. Возвращает холст.
export function paintWorld(id, x0, y0, w, h, scale) {
  const W = WORLDS[id] || WORLDS.kitchen, c = canvas(w * scale, h * scale), g = c.getContext('2d', { alpha: false, ...SOFT });
  const P = new Press(c.width, c.height, W.inks, { scale, x0, y0, shift: 0.75, seed: 3 });
  W.paint(P, { x0, y0, x1: x0 + w, y1: y0 + h });
  P.print(g, W.paper); P.free();
  return c;
}
// Рельеф: серая плитка 256×256, видна только под косым светом.
export function paintRelief(id) {
  const c = canvas(256, 256), g = c.getContext('2d', { alpha: false, ...SOFT });
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  (WORLDS[id] || WORLDS.kitchen).relief(g, rng(9));
  return c;
}
export { WORLDS };

// Заказ художнику: стол мира, части босса или атлас. В отдельном потоке этот же файл рисует и отдаёт готовые картинки.
export const paintJob = q => (q.boss ? [buildBoss(q.boss)] : q.id ? [paintWorld(q.id, q.x, q.y, q.w, q.h, q.scale), paintRelief(q.id)] : [buildAtlas()]);
if (!globalThis.document && globalThis.postMessage) globalThis.onmessage = ({ data: q }) => { const out = paintJob(q).map(c => c.transferToImageBitmap()); globalThis.postMessage({ q, out }, out); };
