// Спичечные этикетки миров, снимок партии на длинной выдержке и значок приложения.
// Всё считается в клетке 100×130; готовые оттиски хранятся, потому что снимок перерисовывается каждый кадр.
import { canvas, circ, rect, poly, seg, star, Press, TAU } from './art-kit.js';
import { WORLDS } from './art-worlds.js';
import { EMBLEMS, fire } from './art-emblems.js';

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
  ctx.drawImage(base(box, W, H, o.locked), x, y, w, h);
  ctx.translate(x, y); ctx.scale(w / 100, h / 130); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (o.paths) snapshot(ctx, o, W);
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

// ---------- снимок на длинной выдержке ----------
// Поле 360×600 ложится на всю этикетку через «объектив»: середина шире, края уже. Этикетка тонет в ночи, её освещают сами пути.
const LW = 50, LH = 65;
let lamp = null, soft = null, mist = null;
// st: шаг по точкам пути. Плакату каждая третья, маленькой этикетке хватает каждой шестой: снимок проявляется на глазах, и кадр должен успевать.
function lens(p, len, st) {                         // точки пути в клетке этикетки: x, y, скорость
  const n = Math.min(len, p.length >> 1), m = Math.floor((n - 1) / st) + 1, q = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) {
    const x = (p[i * st * 2] - 180) / 180, y = (p[i * st * 2 + 1] - 300) / 300, d = Math.hypot(x, y) || 1e-6, k = Math.pow(d, -0.24); q[i * 3] = 50 + x * k * 42; q[i * 3 + 1] = 52 + y * k * 50;
  }
  for (let k = 0; k < 36 / st / st; k++) for (let c = 0; c < 2; c++) for (let i = 1, was = q[c]; i < m - 1; i++) { const v = q[i * 3 + c]; q[i * 3 + c] = (was + v * 2 + q[i * 3 + 3 + c]) / 4; was = v; }   // дрожь руки уходит, росчерк остаётся
  for (let i = 1; i < m; i++) q[i * 3 + 2] = Math.hypot(q[i * 3] - q[i * 3 - 3], q[i * 3 + 1] - q[i * 3 - 2]) * 3 / st;
  return q;
}
function thread(q) { const p = new Path2D(), m = q.length / 3; p.moveTo(q[0], q[1]); for (let i = 1; i < m - 1; i++) p.quadraticCurveTo(q[i * 3], q[i * 3 + 1], (q[i * 3] + q[i * 3 + 3]) / 2, (q[i * 3 + 1] + q[i * 3 + 4]) / 2); return p; }
function ribbon(q, half, gain, f) {                 // лента (f: шаг против плаката): где спичка медлила, свет накопился и след толще
  const m = q.length / 3, L = new Float32Array(m * 4), p = new Path2D(); let nx = 0, ny = 1, hw = half * 0.3;
  for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 1) * 3, b = Math.min(m - 1, i + 1) * 3, dx = q[b] - q[a], dy = q[b + 1] - q[a + 1], d = Math.hypot(dx, dy); if (d > 0.02) { nx = nx * 0.3 - dy / d * 0.7; ny = ny * 0.3 + dx / d * 0.7; }
    hw += (half * (1 + gain * Math.exp(-q[i * 3 + 2] * 1.6)) * Math.min(1, 0.3 + i * f / 10, 0.1 + (m - i) * f / 12) - hw) * (1 - 0.7 ** f);
    L[i * 4] = q[i * 3] + nx * hw; L[i * 4 + 1] = q[i * 3 + 1] + ny * hw; L[i * 4 + 2] = q[i * 3] - nx * hw; L[i * 4 + 3] = q[i * 3 + 1] - ny * hw;
  }
  p.moveTo(L[0], L[1]); for (let i = 1; i < m; i++) p.quadraticCurveTo(L[i * 4 - 4], L[i * 4 - 3], (L[i * 4 - 4] + L[i * 4]) / 2, (L[i * 4 - 3] + L[i * 4 + 1]) / 2);
  p.lineTo(L[m * 4 - 2], L[m * 4 - 1]); for (let i = m - 1; i > 0; i--) p.quadraticCurveTo(L[i * 4 + 2], L[i * 4 + 3], (L[i * 4 + 2] + L[i * 4 - 2]) / 2, (L[i * 4 + 3] + L[i * 4 - 1]) / 2);
  p.closePath(); return p;
}
const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, c); s.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

function snapshot(g, o, W) {
  const st = W > 900 ? 3 : 6;
  if (!lamp) { lamp = canvas(LW, LH).getContext('2d'); soft = canvas(LW * 4, LH * 4).getContext('2d'); mist = canvas(100, 130).getContext('2d'); mist.lineCap = mist.lineJoin = 'round'; }
  const list = o.paths.filter(p => p.path && Math.min(p.len, p.path.length >> 1) > 6).map(p => { const q = lens(p.path, p.len, st); return { color: p.color, q, line: thread(q) }; }), k = 1 / Math.sqrt(Math.max(1, list.length / 3));
  // Карта света: грубая, поэтому мягкая.
  const l = lamp; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.fillStyle = '#282034'; l.fillRect(0, 0, LW, LH); l.setTransform(LW / 100, 0, 0, LH / 130, 0, 0); l.globalCompositeOperation = 'lighter'; l.lineCap = l.lineJoin = 'round';
  glow(l, 50, 52, 44, '#ffb060', 0.20);
  for (const p of list) { l.strokeStyle = p.color; for (const [w, a] of [[24, 0.055], [13, 0.07], [6, 0.08]]) { l.globalAlpha = a * k; l.lineWidth = w; l.stroke(p.line); } l.globalAlpha = 1; }
  soft.globalCompositeOperation = 'copy'; soft.imageSmoothingQuality = 'high'; soft.drawImage(l.canvas, 0, 0, LW * 4, LH * 4);
  g.globalCompositeOperation = 'multiply'; g.drawImage(soft.canvas, 0, 0, 100, 130); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.10; g.drawImage(soft.canvas, 0, 0, 100, 130);
  // Нити света: общий ореол, потом каждая своей краской с белой жилой. Давние тоньше и глуше, последняя ярче всех.
  g.lineCap = g.lineJoin = 'round';
  mist.globalCompositeOperation = 'source-over'; mist.fillStyle = '#000'; mist.fillRect(0, 0, 100, 130); mist.globalCompositeOperation = 'lighter';
  for (const p of list) { mist.strokeStyle = p.color; mist.globalAlpha = 0.16 * k; mist.lineWidth = 5; mist.stroke(p.line); mist.globalAlpha = 0.55 * k; mist.lineWidth = 1.3; mist.stroke(p.line); }
  mist.globalAlpha = 1; g.globalAlpha = 1; g.drawImage(mist.canvas, 0, 0, 100, 130);
  g.globalCompositeOperation = 'source-over';
  list.forEach((p, i) => { const u = (i + 1) / list.length, big = 0.72 + 0.4 * u + (u === 1 ? 0.3 : 0); g.strokeStyle = '#140a12'; g.globalAlpha = 0.26; g.lineWidth = 1.3 * big; g.stroke(p.line); g.globalAlpha = 0.6 + 0.4 * u; g.fillStyle = p.color; g.fill(ribbon(p.q, 0.32 * big, 1.1, st / 3)); g.fillStyle = '#fff8ea'; g.fill(ribbon(p.q, 0.14 * big, 1.2, st / 3)); g.globalAlpha = 1; });
  g.globalCompositeOperation = 'lighter';
  for (const p of list) { const m = p.q.length - 3, x = p.q[m], y = p.q[m + 1]; glow(g, x, y, 4.6, p.color, 0.75 * k); g.fillStyle = '#fff4dc'; g.fill(star(x, y, 4, 2.6, 0.4)); g.fill(circ(x, y, 0.7)); }   // конец спички: огонёк с лучами
  glow(g, 50, 51, 12, '#ffc87a', 0.8); g.globalCompositeOperation = 'source-over';                              // свеча в середине
  for (const [r, c] of [[1, '#1c0f0b'], [0.84, '#ff9d2e'], [0.58, '#ffe9ae'], [0.34, '#ffffff']]) { const y = 54.2 - (1 - r) * 0.6; g.fillStyle = c; g.fill(new Path2D(`M50 ${y - 7.6 * r}C${50 + 1 * r} ${y - 4.6 * r} ${50 + 3.3 * r} ${y - 3 * r} ${50 + 3.1 * r} ${y - 0.2 * r}C${50 + 2.9 * r} ${y + 2.5 * r} ${50 - 2.9 * r} ${y + 2.5 * r} ${50 - 3.1 * r} ${y - 0.2 * r}C${50 - 3.3 * r} ${y - 3 * r} ${50 - 0.6 * r} ${y - 4 * r} 50 ${y - 7.6 * r}Z`)); }
  // Подпись: низ темнее, чтобы буквы читались.
  const d = g.createLinearGradient(0, 86, 0, 130); d.addColorStop(0, 'rgba(14,8,12,0)'); d.addColorStop(0.36, 'rgba(14,8,12,.86)'); d.addColorStop(1, 'rgba(14,8,12,.94)'); g.fillStyle = d; g.fillRect(0, 86, 100, 44);
  g.strokeStyle = PAPER; g.lineWidth = 0.5; g.stroke(rect(3.6, 3.6, 92.8, 122.8, 2.4));
  if (o.stars !== undefined) for (let i = 0; i < 3; i++) { const p = star(50 + (i - 1) * 11, i === 1 ? 97.4 : 99, 5, i === 1 ? 4.6 : 3.7, i === 1 ? 2 : 1.6), on = i < o.stars; g.lineJoin = 'round'; g.strokeStyle = on ? '#1c0f0b' : PAPER; g.lineWidth = on ? 1.6 : 0.5; g.globalAlpha = on ? 1 : 0.55; g.stroke(p); if (on) { g.fillStyle = MUSTARD; g.fill(p); } g.globalAlpha = 1; }
  g.fillStyle = PAPER; text(g, (o.title || '').toLocaleUpperCase(), 50, 111.4, 10, 84);
  if (o.score !== undefined && o.score !== null) { g.fillStyle = MUSTARD; text(g, o.score.toLocaleString(document.documentElement.lang || undefined), 50, 119.6, 8.8, 80); }
  g.fillStyle = '#cbb48e'; text(g, o.sub, 50, 123.9, 3.9, 80, 700);
  list.forEach((p, i) => { const x = 50 + (i - (list.length - 1) / 2) * 4.4; g.fillStyle = '#0e080c'; g.fill(circ(x, 126.4, 2)); g.fillStyle = p.color; g.fill(circ(x, 126.4, 1.25)); });   // головки всех спичек партии на рамке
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
