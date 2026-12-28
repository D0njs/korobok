// Города гастролей: краски вечера и кисти, которыми нарисован тот берег. Сами рисунки в towns.js и towns2.js.
import { TOWNS } from './towns.js';
import { TOWNS2 } from './towns2.js';

const DRAW = { ...TOWNS, ...TOWNS2 };
// c0…c3: небо сверху вниз, deep и tint: вода, ink: самый тёмный тон силуэтов. Имя: ru, en, de, es.
export const CITIES = {
  newyork: { name: ['Нью-Йорк', 'New York', 'New York', 'Nueva York'], c0: '#1a2358', c1: '#53408f', c2: '#d9607c', c3: '#ffb066', deep: '#1c1c4a', tint: '#8f8fc4', ink: '#1d1236', sun: [.62, 1] },
  paris: { name: ['Париж', 'Paris', 'Paris', 'París'], c0: '#2a1a5e', c1: '#7a3a9a', c2: '#e8589a', c3: '#ff9a8a', deep: '#2a1650', tint: '#a886c8', ink: '#241040', sun: [.3, 1] },
  vienna: { name: ['Вена', 'Vienna', 'Wien', 'Viena'], c0: '#152a5e', c1: '#2f5f9a', c2: '#e07f78', c3: '#ffc27a', deep: '#14305a', tint: '#86a8cc', ink: '#14203c', sun: [.66, 1] },
  kyoto: { name: ['Киото', 'Kyoto', 'Kyoto', 'Kioto'], c0: '#2b2466', c1: '#7a50a8', c2: '#ea7ca8', c3: '#ffc4a8', deep: '#2a2058', tint: '#b89cd0', ink: '#281a44', sun: [.72, 1], air: 'petals' },
  bergen: { name: ['Берген', 'Bergen', 'Bergen', 'Bergen'], c0: '#071a34', c1: '#0e4258', c2: '#2c7a84', c3: '#93cdb4', deep: '#08283a', tint: '#7fb4b8', ink: '#0a1c2c', sun: [.4, 1], air: 'snow', aura: 1 },
  istanbul: { name: ['Стамбул', 'Istanbul', 'Istanbul', 'Estambul'], c0: '#1c1444', c1: '#5a2470', c2: '#c03a5a', c3: '#ff7a4a', deep: '#240f3a', tint: '#a0749c', ink: '#1e0c30', sun: [.5, 1] },
  moscow: { name: ['Москва', 'Moscow', 'Moskau', 'Moscú'], c0: '#0c1c4a', c1: '#26408c', c2: '#6a5ac0', c3: '#e8a0d0', deep: '#101a4e', tint: '#8a92d0', ink: '#121640', sun: [.35, 1], air: 'snow' },
  london: { name: ['Лондон', 'London', 'London', 'Londres'], c0: '#142449', c1: '#3c5088', c2: '#a8709a', c3: '#f5b088', deep: '#162444', tint: '#8c98b8', ink: '#141a34', sun: [.6, 1] },
  mexico: { name: ['Мексика', 'Mexico', 'Mexiko', 'México'], c0: '#2a1248', c1: '#8a2a68', c2: '#f0583e', c3: '#ffc04a', deep: '#2e1240', tint: '#b47a90', ink: '#2a0f34', sun: [.42, 1] },
  suzhou: { name: ['Сучжоу', 'Suzhou', 'Suzhou', 'Suzhou'], c0: '#0f2a4e', c1: '#1f6a7e', c2: '#5fa88a', c3: '#ffe08a', deep: '#0e3448', tint: '#82bcb4', ink: '#0d2636', sun: [.66, 1] },
  prague: { name: ['Прага', 'Prague', 'Prag', 'Praga'], c0: '#1a1a50', c1: '#4a3a90', c2: '#b05a98', c3: '#ffb88a', deep: '#1a1848', tint: '#9088c0', ink: '#1a1338', sun: [.7, 1] },
  salzburg: { name: ['Зальцбург', 'Salzburg', 'Salzburg', 'Salzburgo'], c0: '#0a1440', c1: '#263480', c2: '#6a5cae', c3: '#e2b4cc', deep: '#0e1642', tint: '#8c94cc', ink: '#10163a', sun: [.3, 1], air: 'snow' },
  kyiv: { name: ['Киев', 'Kyiv', 'Kyjiw', 'Kiev'], c0: '#16285e', c1: '#3d5aa0', c2: '#d88a8a', c3: '#ffd08a', deep: '#162a58', tint: '#90a4cc', ink: '#18203e', sun: [.55, 1] },
  edinburgh: { name: ['Эдинбург', 'Edinburgh', 'Edinburgh', 'Edimburgo'], c0: '#1a2046', c1: '#4a4c7e', c2: '#a8688a', c3: '#f0a684', deep: '#1a2040', tint: '#8c90b4', ink: '#181a34', sun: [.35, 1] },
  orleans: { name: ['Новый Орлеан', 'New Orleans', 'New Orleans', 'Nueva Orleans'], c0: '#14204e', c1: '#3e3a8a', c2: '#b0508a', c3: '#ff9a6a', deep: '#161a48', tint: '#8c86c0', ink: '#161238', sun: [.6, 1] },
};

const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
export const blend = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = g.lineJoin = 'round'; return [c, g]; };

// Кисти одного города. Поле 780×320, берег внизу; телефон видит середину, x от 195 до 585.
function kit(top, c, all) {
  let g = top, off = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const t = {
    rnd, tone: k => blend(blend(c.c2, c.c1, k), c.ink, k), mix: (col, k) => blend(col, c.ink, k),
    rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); },
    path(d, col) { g.fillStyle = col; g.fill(new Path2D(d)); },
    line(d, col, w) { g.strokeStyle = col; g.lineWidth = w; g.stroke(new Path2D(d)); },
    poly(col, ...p) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); },
    dot(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); },
    dome(x, y, r, h, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, h, 0, Math.PI, 0); g.fill(); },
    onion(x, y, w, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w * .32, y); g.bezierCurveTo(x - w * .72, y - h * .3, x - w * .5, y - h * .62, x, y - h); g.bezierCurveTo(x + w * .5, y - h * .62, x + w * .72, y - h * .3, x + w * .32, y); g.fill(); },
    spire(x, y, w, h, col) { t.poly(col, x - w / 2, y, x, y - h, x + w / 2, y); },
    // Окно: тёмное, пока песня до него не дошла. round: круглое.
    win(x, y, w = 4, h = 6, round = false) { all.push([x + off, y, w, h, round]); g.fillStyle = blend(c.ink, '#000000', .25); if (round) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); } else g.fillRect(x, y, w, h); },
    // Ряды окон внутри прямоугольника.
    wins(x, y, w, h, nx, ny, ww = 3.4, wh = 5) { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) t.win(x + (i + .5) * w / nx - ww / 2, y + (j + .5) * h / ny - wh / 2, ww, wh); },
    hill(y, a, col, s = 0) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 320); for (let x = 0; x <= 780; x += 6) g.lineTo(x, y - a * (Math.sin(x / 97 + y + s) + .6 * Math.sin(x / 41 + y * 2 + s) + .25 * Math.sin(x / 17))); g.lineTo(780, 320); g.fill(); },
    // Горы: вершины [x, высота], снег сверху.
    peaks(list, col, snow) { for (const [x, h, w = h * .95] of list) { t.poly(col, x - w, 320, x - w * .38, 320 - h * .6, x - w * .2, 320 - h * .74, x, 320 - h, x + w * .24, 320 - h * .7, x + w * .46, 320 - h * .52, x + w, 320); if (snow) t.poly(snow, x - w * .2, 320 - h * .74, x, 320 - h, x + w * .24, 320 - h * .7, x + w * .12, 320 - h * .74, x + w * .04, 320 - h * .64, x - w * .06, 320 - h * .73, x - w * .13, 320 - h * .66); } },
    house(x, w, h, col, { roof = col, k = .5, nx = Math.max(1, w / 12 | 0), ny = Math.max(1, h / 15 | 0) } = {}) { t.rect(x, 320 - h, w, h + 1, col); t.poly(roof, x - 2.5, 320 - h, x + w / 2, 320 - h - w * k, x + w + 2.5, 320 - h); if (nx) t.wins(x, 320 - h + 1, w, h - 3, nx, ny); },
    // Ряд домиков от x до x1.
    street(x, x1, col, { lo = 18, hi = 34, w = 22, ...o } = {}) { while (x < x1) { const ww = w * (.75 + rnd() * .5); t.house(x, ww, lo + rnd() * (hi - lo), Array.isArray(col) ? col[rnd() * col.length | 0] : col, o); x += ww + 1 + rnd() * 5; } },
    fir(x, h, col, snow) { for (let i = 0; i < 3; i++) { const y = 320 - h * i * .27, w = h * (.36 - i * .08); t.poly(col, x - w, y, x, y - h * .46, x + w, y); if (snow) t.poly(snow, x - w * .5, y - h * .23, x, y - h * .46, x + w * .5, y - h * .23, x + w * .12, y - h * .27, x - w * .1, y - h * .2); } },
    bush(x, r, col, n = 6) { for (let i = 0; i < n; i++) t.dot(x + (i / (n - 1) - .5) * r * 1.7, 320 - r * (.45 + .55 * rnd()), r * (.42 + .3 * rnd()), col); },
    shift(dx, draw) { g.save(); g.translate(off = dx, 0); draw(); off = 0; g.restore(); },
    // Рисунок на отдельном листе, чтобы вырезать в нём арки: cut стирает.
    layer(draw) { const [pic, own] = make(1560, 640), was = g; g = own; draw(d => { own.globalCompositeOperation = 'destination-out'; own.fill(new Path2D(d)); own.globalCompositeOperation = 'source-over'; }, (d, w) => { own.globalCompositeOperation = 'destination-out'; own.lineWidth = w; own.stroke(new Path2D(d)); own.globalCompositeOperation = 'source-over'; }); g = was; g.drawImage(pic, 0, 0, 780, 320); },
  };
  return t;
}

export function city(id) {
  const c = CITIES[id] || CITIES.newyork, [pic, g] = make(1560, 640), [win, w] = make(1560, 640), all = [], t = kit(g, c, all);
  (DRAW[id] || DRAW.newyork)(t); t.rect(0, 317.5, 780, 3, c.ink);
  // Окна зажигаются вперемешку, но середина раньше краёв.
  all.map(q => [Math.abs(q[0] - 390) / 390 * .55 + t.rnd() * .45, q]).sort((a, b) => a[0] - b[0]).forEach(([, [x, y, ww, h, round]], i, l) => { w.fillStyle = `rgb(255,${Math.round(i / l.length * 255)},0)`; if (round) { w.beginPath(); w.ellipse(x + ww / 2, y + h / 2, ww / 2, h / 2, 0, 0, 7); w.fill(); } else w.fillRect(x, y, ww, h); });
  return { ...c, pic, win };
}
