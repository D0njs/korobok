// Мелкие помощники для экранов.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const k in props || {}) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]);
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}

const P = {
  spark: 'M12 1c1 5 3 7 8 9-5 2-7 5-8 13-1-8-3-11-8-13 5-2 7-4 8-9z',
  back: 'M15 4l-8 8 8 8',
  star: 'M12 1.500l3.200 7 7.600.9-5.600 5.200 1.500 7.600L12 18.400l-6.700 3.800 1.500-7.600L1.200 9.400l7.600-.9z',
  lock: 'M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0z',
  box: 'M2 7h20v11H2zM2 11h20',
  match: 'M8 22L17 9M17 9c-3-1-2-5 2-7 2 4 1 7-2 7z',
  list: 'M4 6h3M10 6h10M4 12h3M10 12h10M4 18h3M10 18h10',
  photo: 'M4 3h16v18H4zM4 16h16',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6',
  pause: 'M8 5v14M16 5v14',
  shake: 'M7 5h10v14H7zM3 8v8M21 8v8M7 10h10',
  share: 'M12 15V3M7 8l5-5 5 5M5 13v8h14v-8',
};
const FILL = new Set(['spark', 'star', 'lock']);
export function icon(id, size = 24) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', P[id]);
  if (FILL.has(id)) { p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); }
  else { p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.4'); p.setAttribute('stroke-linecap', 'square'); }
  s.append(p);
  return s;
}

// Холст нужного размера с учётом плотности экрана.
export function board(w, h2, draw, cls = '') {
  const k = Math.min(3, window.devicePixelRatio || 1), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h2 * k); c.className = cls;
  c.style.width = w + 'px'; c.style.height = h2 + 'px';
  const g = c.getContext('2d'); g.scale(k, k); draw(g);
  return c;
}

export const stars = (n, of = 3) => h('div.stars', { 'aria-label': n + '/' + of }, Array.from({ length: of }, (_, i) => { const s = icon('star', 18); if (i >= n) s.classList.add('off'); return s; }));

let tm;
export function toast(text) {
  const e = document.getElementById('toast');
  e.textContent = text; e.classList.add('on');
  clearTimeout(tm); tm = setTimeout(() => e.classList.remove('on'), 2600);
}

// Значок спички или тени нужного размера на экране, без размытия.
export function crisp(canvasOf, css) {
  const c = canvasOf(Math.round(css * Math.min(3, window.devicePixelRatio || 1)));
  c.style.width = c.style.height = css + 'px';
  return c;
}
