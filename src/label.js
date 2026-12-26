// Спичечные этикетки миров, снимок лучшей фигуры и значок приложения.
// Всё считается в клетке 100×130; готовые оттиски хранятся.
import { canvas, circ, rect, poly, star, Press, TAU } from './art-kit.js';
import { WORLDS } from './art-worlds.js';
import { EMBLEMS, fire } from './art-emblems.js';
import { NODES, EDGES, defOf } from './table.js';
import { matchIcon } from './icons.js';

const C = Math.cos, S = Math.sin, MUSTARD = '#ffc54a', PAPER = '#f6e8c8';
// Краска рамки и подписи у каждого мира своя.
const FRAME = { kitchen: 'b', attic: 'b', forest: 'b', sea: 'c', theatre: 'c', blizzard: 'c' };
const PALE = { a: '#cdb588', b: '#bda172', c: '#dccba2', k: '#8b7047' };   // закрытая коробка: пробный оттиск бледной краской

function printBase(box, W, H, locked) {
  const w = WORLDS[box], P = new Press(W, H, locked ? PALE : w.inks, { scale: W / 100, shift: locked ? 0.25 : 0.42, seed: 5 }), f = FRAME[box] || 'a';
  const win = rect(6, 6, 88, 93, 2.4);
  P.clip(win, Q => EMBLEMS[box](Q));
  // Рамка: толстая краска, тонкая чёрная, уголки.
  const out = rect(1.7, 1.7, 96.6, 126.6, 3.4), band = rect(6, 101.6, 88, 22.4, 2.4);
  P.cutLine('*', win, 1.6).line('k', win, 0.9);
  P.line(f, out, 2.3).line('k', rect(3.6, 3.6, 92.8, 122.8, 2.6), 0.45);
  P.put(f, band).line('k', band, 0.9).cutLine(f, rect(7.5, 103.1, 85, 19.4, 1.4), 0.5);
  for (const [x, y] of [[6.4, 6.4], [93.6, 6.4], [6.4, 100.3], [93.6, 100.3]]) { const c = circ(x, y, 4.7); P.cutLine('*', c, 0.8).cut('*', c).line('k', c, 0.8).fill(f, circ(x, y, 3.6)).cut(f, star(x, y, 4, 2.9, 1)); }
  const c = canvas(W, H), g = c.getContext('2d', { alpha: false });
  P.print(g, locked ? '#e4d5ae' : w.paper, { wear: 0.62 }); P.free();
  const e = g.createLinearGradient(0, 0, W, H); e.addColorStop(0, 'rgba(255,240,200,.10)'); e.addColorStop(0.5, 'rgba(120,70,20,0)'); e.addColorStop(1, 'rgba(90,45,15,.16)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
  return c;
}
const made = new Map();
function base(box, W, H, locked) {
  const key = `${box}|${W}|${H}|${locked ? 1 : 0}`; let c = made.get(key);
  if (c) made.delete(key); else c = printBase(box, W, H, locked);
  made.set(key, c); if (made.size > 8) made.delete(made.keys().next().value);
  return c;
}

// Подпись, которая всегда помещается: сначала мельче, потом уже.
function text(g, s, x, y, size, max, weight = 900, low = 0.72) {
  if (!s) return; g.font = `${weight} ${size}px Sofia, "Arial Narrow", sans-serif`; const w = g.measureText(s).width;
  if (w > max) { size *= Math.max(low, max / w); g.font = `${weight} ${size}px Sofia, "Arial Narrow", sans-serif`; }
  g.fillText(s, x, y, max);
}
function starRow(g, x, y, r, n, of, on, off, gap = 2.7) { for (let i = 0; i < of; i++) { const p = star(x + (i - (of - 1) / 2) * r * gap, y, 5, r, r * 0.44); if (i < n) { g.fillStyle = on; g.fill(p); } else { g.strokeStyle = off; g.lineWidth = r * 0.22; g.lineJoin = 'round'; g.stroke(p); } } }

export function drawLabel(ctx, x, y, w, h, o = {}) {
  const box = EMBLEMS[o.box] ? o.box : 'kitchen', m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1, W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)), I = WORLDS[box].inks, paper = WORLDS[box].paper;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.imageSmoothingQuality = 'high';
  if (!o.fig) ctx.drawImage(base(box, W, H, o.locked), x, y, w, h);
  ctx.translate(x, y); ctx.scale(w / 100, h / 130); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (o.fig) poster(ctx, o, box);
  else {
    const f = FRAME[box] || 'a', light = o.locked ? '#efe2bf' : paper, title = (o.title || '').toLocaleUpperCase(), stars = o.stars !== undefined && !o.locked && title;
    ctx.fillStyle = light; text(ctx, title, 50, stars ? 115.4 : 118, stars ? 12.8 : 14, 74);
    if (stars) starRow(ctx, 50, 119.6, 2.5, o.stars, 3, light, light);
    if (!title) starRow(ctx, 50, 112.8, 3.6, 5, 5, light, light, 3.6);
    if (o.n) badge(ctx, 50, 98.6, 5.7, String(o.n), o.locked ? PALE.k : I.k, paper, o.locked ? '#efe2bf' : f === 'a' ? I.a : I[f]);
    if (o.locked) lock(ctx, 50, 50);
  }
  ctx.restore();
}
function badge(g, x, y, r, s, ink, paper) {        // номер в коробке: монетка на стыке картинки и подписи
  g.fillStyle = paper; g.fill(circ(x, y, r + 1.1)); g.strokeStyle = ink; g.lineWidth = 0.8; g.stroke(circ(x, y, r + 1.1)); g.fillStyle = ink; g.fill(star(x, y, 18, r, r * 0.86)); g.fillStyle = paper; text(g, s, x, y + r * 0.42, r * 1.25, r * 1.4);
}
function lock(g, x, y) {                           // навесной замок сургучной краской
  const b = rect(x - 12, y - 2, 24, 19, 2.4), a = new Path2D(`M${x - 7.5} ${y - 1}V${y - 9}A7.500 7.500 0 0 1 ${x + 7.5} ${y - 9}V${y - 1}`);
  g.lineJoin = 'round'; g.strokeStyle = '#e4d5ae'; g.lineWidth = 8.4; g.stroke(a); g.lineWidth = 4; g.stroke(b); g.strokeStyle = '#5d4426'; g.lineWidth = 4.4; g.stroke(a); g.fillStyle = '#5d4426'; g.fill(b);
  g.strokeStyle = '#e4d5ae'; g.lineWidth = 0.7; g.stroke(rect(x - 10.4, y - 0.4, 20.8, 15.8, 1.4)); g.fillStyle = '#e4d5ae'; g.fill(circ(x, y + 5.6, 2.7)); g.fill(poly([x - 1.2, y + 6, x + 1.2, y + 6, x + 2, y + 12, x - 2, y + 12]));
}

// ---------- снимок: лучшая фигура партии, сложенная из настоящих спичек ----------
// o.fig: [[вид, ребро]], o.show 0..1 сколько уже выложено.
const icons = new Map(), pic = id => icons.get(id) || icons.set(id, matchIcon(id, defOf(id).color, 220)).get(id);
const rays = (g, x, y, n, r) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 0.5) / n * TAU; g.moveTo(x, y); g.lineTo(x + C(a) * r, y + S(a) * r); g.lineTo(x + C(b) * r, y + S(b) * r); } g.fill(); };
function drop(g, x, y, r) { for (const [c, k] of [['#1c0f0b', 1.22], ['#ff5a1f', 1], ['#ffb52e', 0.7], ['#fff3c4', 0.38]]) { const R = r * k; g.fillStyle = c; g.beginPath(); g.moveTo(x, y - R * 1.9); g.bezierCurveTo(x + R * 1.2, y - R * 0.5, x + R * 0.95, y + R * 0.8, x, y + R * 0.8); g.bezierCurveTo(x - R * 0.95, y + R * 0.8, x - R * 1.2, y - R * 0.5, x, y - R * 1.9); g.fill(); } }

function poster(g, o, box) {
  const { inks: I, paper } = WORLDS[box], ink = FRAME[box] === 'b' ? I.b : I.c, list = o.fig.filter(([id, e]) => EDGES[e]), CX = 50, CY = 51;
  g.fillStyle = paper; g.fillRect(0, 0, 100, 130); g.fillStyle = I.a; g.globalAlpha = 0.9; rays(g, CX, CY, 14, 120); g.globalAlpha = 1;
  const s = g.createRadialGradient(CX, CY, 4, CX, CY, 46); s.addColorStop(0, '#fff3c4'); s.addColorStop(0.55, '#ffd98acc'); s.addColorStop(1, '#ffd98a00'); g.fillStyle = s; g.fillRect(0, 0, 100, 104);
  const pts = list.flatMap(([, e]) => [NODES[EDGES[e].a], NODES[EDGES[e].b]]), lo = k => Math.min(...pts.map(p => p[k])), hi = k => Math.max(...pts.map(p => p[k]));
  if (pts.length) {
    const x0 = lo('x'), x1 = hi('x'), y0 = lo('y'), y1 = hi('y'), z = Math.min(0.46, 74 / (x1 - x0 + 26), 74 / (y1 - y0 + 26)), n = Math.ceil(list.length * (o.show ?? 1));
    g.save(); g.translate(CX, CY); g.scale(z, z); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    for (const [id, e] of list.slice(0, n)) { const E = EDGES[e]; g.save(); g.translate(E.x, E.y); g.rotate(E.ang + Math.PI / 2); g.drawImage(pic(id), -45, -43, 90, 90); g.restore(); }
    for (const [, e] of list.slice(0, n)) { const E = EDGES[e]; drop(g, E.x + C(E.ang) * 33, E.y + S(E.ang) * 33 - 6, 10); }
    g.restore();
  }
  g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(2, 2, 96, 126); g.strokeStyle = paper; g.lineWidth = 1.1; g.strokeRect(5.4, 5.4, 89.2, 119.2); g.strokeStyle = I.k; g.lineWidth = 0.8; g.strokeRect(6.4, 6.4, 87.2, 117.2);
  g.fillStyle = ink; g.fillRect(6.4, 99, 87.2, 24.6); g.strokeRect(6.4, 99, 87.2, 24.6);
  if (o.stars !== undefined) for (let i = 0; i < 3; i++) { const p = star(50 + (i - 1) * 13, i === 1 ? 97 : 98.4, 5, i === 1 ? 6.2 : 5, i === 1 ? 2.7 : 2.2); g.lineJoin = 'round'; g.strokeStyle = I.k; g.lineWidth = 2.2; g.stroke(p); g.fillStyle = i < o.stars ? MUSTARD : '#6b5a4c'; g.fill(p); }
  g.fillStyle = paper; text(g, (o.title || '').toLocaleUpperCase(), 50, 111.4, 7.6, 80);
  if (o.score !== undefined && o.score !== null) { g.fillStyle = MUSTARD; text(g, o.score.toLocaleString(document.documentElement.lang || undefined), 50, 119, 8.6, 80); }
  g.fillStyle = paper; text(g, o.sub, 50, 122.6, 3.4, 80, 700);
}

// ---------- значок приложения: огонь в кругу из двенадцати спичек ----------
export function drawIcon(ctx, size) {
  const P = new Press(size, size, { a: '#d8391f', b: '#8f1f12', c: '#ffb52e', k: '#1c0f0b' }, { scale: size / 100, shift: 0, seed: 2 });
  P.fill('a', rect(-1, -1, 102, 102)); for (let i = 0; i < 24; i += 2) { const a = (i - 0.5) / 24 * TAU, b = (i + 0.5) / 24 * TAU; P.fill('b', poly([50, 50, 50 + C(a) * 90, 50 + S(a) * 90, 50 + C(b) * 90, 50 + S(b) * 90]), 0.45); }
  for (let i = 0; i < 12; i++) P.at(50, 50, 1, i / 12 * TAU, Q => { const s = rect(-2, -40, 4, 14, 0.8), h = circ(0, -40, 4.1); Q.cutLine('*', s, 1).cut('*', s).cutLine('*', h, 1.3).put('k', h); });
  const d = circ(50, 50, 28.5); P.cut('*', d).fill('k', d).cutLine('*', circ(50, 50, 27.3), 2.2);
  fire(P, 50, 60.5, 17.5, 'a', 'c');
  P.print(ctx, '#fbeccb', { wear: 0 }); P.free();
}
