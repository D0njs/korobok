// Печатный станок: каждая краска на своей форме, формы ложатся на бумагу умножением и чуть не совпадают,
// краска местами не пропечаталась. Так рисуются и столы миров, и этикетки.
import { rng } from './sim.js';
export { rng };
export const TAU = Math.PI * 2;

// Те же рисунки готовит и отдельный поток (art.js): там нет document, а рисовать лучше процессором, чтобы не занимать видеокарту.
export const SOFT = globalThis.document ? {} : { willReadFrequently: true };
export const canvas = (w, h) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); return globalThis.document ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h); };
// Сколько точек пути записано: если партия кончилась посреди петли, хвост пути ещё пуст (0, 0), а на поле таких точек не бывает.
export const walked = (P, len) => { let n = Math.min(len, P.length >> 1); while (n > 1 && !P[n * 2 - 2] && !P[n * 2 - 1]) n--; return n; };
export const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

// ---------- контуры (Path2D) ----------
export const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
export const ell = (x, y, a, b, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, rot, 0, TAU); return p; };
export const rect = (x, y, w, h, r = 0) => { const p = new Path2D(); r ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p; };
export const poly = (pts, close = true) => { const p = new Path2D(); for (let i = 0; i < pts.length; i += 2) i ? p.lineTo(pts[i], pts[i + 1]) : p.moveTo(pts[0], pts[1]); if (close) p.closePath(); return p; };
export const seg = (...pts) => poly(pts, false);
export const arc = (x, y, r, a, b) => { const p = new Path2D(); p.arc(x, y, r, a, b); return p; };
export const svg = d => new Path2D(d);
export const star = (x, y, n, R, r, rot = -Math.PI / 2) => { const a = []; for (let i = 0; i < n * 2; i++) { const t = rot + i * Math.PI / n, q = i % 2 ? r : R; a.push(x + Math.cos(t) * q, y + Math.sin(t) * q); } return poly(a); };
export const ngon = (x, y, n, R, rot = -Math.PI / 2) => { const a = []; for (let i = 0; i < n; i++) { const t = rot + i * TAU / n; a.push(x + Math.cos(t) * R, y + Math.sin(t) * R); } return poly(a); };
// Лепестковый круг: n округлых долей
export const lobes = (x, y, n, R, r, rot = 0) => {
  const p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const a = rot + i * TAU / n, m = a - Math.PI / n, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r;
    i ? p.quadraticCurveTo(x + Math.cos(m) * (2 * R - r), y + Math.sin(m) * (2 * R - r), X, Y) : p.moveTo(X, Y);
  }
  p.closePath(); return p;
};
// Гладкое пятно по точкам на окружности
export const blob = (r, x, y, R, jitter = 0.2, n = 9, sq = 1) => {
  const q = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = R * (1 - jitter + r() * jitter * 2); q.push([x + Math.cos(a) * k, y + Math.sin(a) * k * sq]); }
  return smooth(q);
};
export const smooth = (q, close = true) => {
  const p = new Path2D(), n = q.length;
  if (close) {
    p.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
    for (let i = 0; i < n; i++) { const b = q[(i + 1) % n]; p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + b[0]) / 2, (q[i][1] + b[1]) / 2); }
    p.closePath();
  } else {
    p.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
    p.lineTo(q[n - 1][0], q[n - 1][1]);
  }
  return p;
};
export const spiral = (x, y, r0, r1, turns, a0 = 0) => { const p = new Path2D(), n = Math.ceil(turns * 20); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * turns * TAU, r = r0 + (r1 - r0) * t; i ? p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : p.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } return p; };
export const merge = (...ps) => { const p = new Path2D(); for (const q of ps) p.addPath(q); return p; };

// ---------- станок ----------
let speck = null;
function specks() {                       // непропечатка: мелкие дырочки в краске
  if (speck) return speck;
  const N = 256, r = rng(77); speck = canvas(N, N);
  const g = speck.getContext('2d', SOFT), im = g.createImageData(N, N), v = new Float32Array(N * N);
  for (let i = 0; i < v.length; i++) v[i] = r();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const at = (i, j) => v[((y + j) & 255) * N + ((x + i) & 255)];
    const s = (at(0, 0) * 2 + at(1, 0) + at(0, 1) + at(1, 1)) / 5;
    im.data[(y * N + x) * 4 + 3] = s > 0.79 ? 255 : s > 0.72 ? 110 : 0;
  }
  g.putImageData(im, 0, 0); return speck;
}

export class Press {
  // inks: { a: '#...', b, c, k }. scale: точек холста на единицу рисунка, (x0, y0): угол рисунка.
  constructor(w, h, inks, { scale = 1, x0 = 0, y0 = 0, shift = 0.6, seed = 1 } = {}) {
    Object.assign(this, { w, h, inks, scale, x0, y0 });
    const r = rng(seed); this.g = {}; this.off = {}; this.pat = {};
    for (const i in inks) {
      const c = canvas(w, h), g = c.getContext('2d', SOFT);
      g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
      g.fillStyle = g.strokeStyle = inks[i]; g.lineCap = g.lineJoin = 'round';
      this.g[i] = g; this.off[i] = i === 'k' ? [0, 0] : [(r() - 0.5) * 2 * shift * scale, (r() - 0.5) * 2 * shift * scale];
    }
  }
  each(ids, fn) { for (const i of ids) if (this.g[i]) fn(this.g[i], i); return this; }
  at(x, y, s, rot, fn) {
    const [sx, sy] = Array.isArray(s) ? s : [s, s];
    for (const i in this.g) { const g = this.g[i]; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); }
    fn(this);
    for (const i in this.g) this.g[i].restore();
    return this;
  }
  clip(path, fn) { for (const i in this.g) { this.g[i].save(); this.g[i].clip(path); } fn(this); for (const i in this.g) this.g[i].restore(); return this; }
  fill(ids, path, al = 1) { return this.each(ids, g => { g.globalAlpha = al; g.fill(path); g.globalAlpha = 1; }); }
  line(ids, path, w = 1, al = 1) { return this.each(ids, g => { g.globalAlpha = al; g.lineWidth = w; g.stroke(path); g.globalAlpha = 1; }); }
  dash(ids, path, w, d) { return this.each(ids, g => { g.setLineDash(d); g.lineWidth = w; g.stroke(path); g.setLineDash([]); }); }
  // Вырезать из форм (останется бумага или другие краски)
  cut(ids, path) { return this.each(ids === '*' ? Object.keys(this.g) : ids, g => { g.globalCompositeOperation = 'destination-out'; g.fill(path); g.globalCompositeOperation = 'source-over'; }); }
  cutLine(ids, path, w) { return this.each(ids === '*' ? Object.keys(this.g) : ids, g => { g.globalCompositeOperation = 'destination-out'; g.lineWidth = w; g.stroke(path); g.globalCompositeOperation = 'source-over'; }); }
  // Фигура на чистом месте: сначала вырез, потом краски
  put(ids, path, al) { this.cut('*', path); return this.fill(ids, path, al); }
  // Растр: точки ('dot') или штрихи ('hatch') с шагом step и долей краски k
  tint(ids, path, k = 0.4, step = 3, kind = 'dot', ang = 0.5) {
    return this.each(ids, (g, i) => {
      const key = i + kind + k; let c = this.pat[key];
      if (!c) {
        c = this.pat[key] = canvas(48, 48); const q = c.getContext('2d', SOFT); q.fillStyle = q.strokeStyle = this.inks[i];
        if (kind === 'dot') { const r = 24 * Math.sqrt(k * 2 / Math.PI) * 1.0; for (const [x, y] of [[0, 0], [48, 0], [0, 48], [48, 48], [24, 24]]) { q.beginPath(); q.arc(x, y, r * 0.71, 0, TAU); q.fill(); } }
        else q.fillRect(0, 24 - 24 * k, 48, 48 * k);
      }
      const pt = g.createPattern(c, 'repeat'); pt.setTransform(new DOMMatrix().rotate(ang * 57.3).scale(step / 48));
      const old = g.fillStyle; g.fillStyle = pt; g.fill(path); g.fillStyle = old;
    });
  }
  // Оттиск на бумагу paper в контекст ctx (в точках холста).
  print(ctx, paper, { wear = 1 } = {}) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (paper) { ctx.fillStyle = paper; ctx.fillRect(0, 0, this.w, this.h); }
    for (const i in this.g) {
      const g = this.g[i];
      if (wear) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.55 * wear;
        const p = g.createPattern(specks(), 'repeat'), z = Math.max(0.6, this.scale * 0.42);
        p.setTransform(new DOMMatrix().translate(i.charCodeAt(0) * 31, 7).scale(z)); g.fillStyle = p; g.fillRect(0, 0, this.w, this.h);
      }
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(g.canvas, this.off[i][0], this.off[i][1]);
    }
    ctx.restore();
  }
  free() { for (const i in this.g) this.g[i].canvas.width = this.g[i].canvas.height = 0; }
}

// Рельеф: серая плитка 256×256 без швов из слоёв плавного шума [клеток по x, клеток по y, сила]. Вытянутые клетки дают волокна и заструги.
export function relief(g, r, layers) {
  const L = layers.map(([nx, ny, k]) => ({ nx, ny, k, v: Float32Array.from({ length: nx * ny }, r) })), im = g.createImageData(256, 256), d = im.data, e = u => u * u * (3 - 2 * u);
  for (let y = 0, o = 0; y < 256; y++) for (let x = 0; x < 256; x++, o += 4) {
    let h = 0;
    for (const { nx, ny, k, v } of L) { const X = x / 256 * nx, Y = y / 256 * ny, i = X | 0, j = Y | 0, a = e(X - i), b = e(Y - j), i1 = (i + 1) % nx, j0 = j * nx, j1 = (j + 1) % ny * nx; h += k * ((v[j0 + i] * (1 - a) + v[j0 + i1] * a) * (1 - b) + (v[j1 + i] * (1 - a) + v[j1 + i1] * a) * b); }
    d[o] = d[o + 1] = d[o + 2] = h * 255; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
