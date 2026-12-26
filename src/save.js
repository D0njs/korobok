// Сохранение на телефоне. Битые или чужие данные не ломают игру: каждое поле проверяется.
import { emptyTotals, makeOrder, ORDER_KINDS } from './goals.js';
import { MATCHES, LABELS } from './matches.js';

const KEY = 'korobok2';   // 1 была другая игра, со свечой
const fresh = () => ({
  v: 1, sparks: 0, matches: MATCHES.filter(m => !m.cost).map(m => m.id), label: LABELS[0].id,
  best: {},            // { box: { heat: { stars, score } } }
  endless: {},         // { box: score }
  daily: { date: '', score: 0, streak: 0, last: '' },
  run: null, goals: [], orders: [0, 1, 2].map(makeOrder), nextOrder: 3,
  totals: emptyTotals(), album: [], seen: {}, box: 'kitchen', heat: {},
  settings: { music: 0.7, sfx: 0.9, buzz: true, calm: false, sens: 1.25, lang: '' },
});

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(base, got) {
  for (const k of Object.keys(base)) {
    const a = base[k], b = got[k];
    if (k === 'run') { base.run = isObj(b) && b.d && b.opt ? b : null; continue; }
    if (b === undefined || b === null) continue;
    if (Array.isArray(a)) { if (Array.isArray(b)) base[k] = b; }
    else if (isObj(a)) { if (isObj(b)) base[k] = Object.keys(a).length ? { ...b, ...merge(a, b) } : b; }
    else if (typeof a === typeof b && (typeof a !== 'number' || Number.isFinite(b))) base[k] = b;
  }
  return base;
}

export function load() {
  const s = fresh();
  try { const raw = JSON.parse(localStorage.getItem(KEY)); if (isObj(raw)) merge(s, raw); } catch { /* новая игра */ }
  s.matches = [...new Set([...fresh().matches, ...s.matches])].filter(id => MATCHES.some(m => m.id === id));
  if (!LABELS.some(l => l.id === s.label)) s.label = LABELS[0].id;
  s.orders = s.orders.filter(o => isObj(o) && ORDER_KINDS.includes(o.kind));
  while (s.orders.length < 3) s.orders.push(makeOrder(s.nextOrder++));
  return s;
}

export function store(s) {
  for (;;) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); return true; }
    catch { if (!s.album.length) return false; s.album.pop(); }   // места нет: отпускаем самый старый снимок
  }
}

export const wipe = () => localStorage.removeItem(KEY);

// Пути для альбома: каждая восьмая точка, два байта на число.
const STEP = 8;
export function packPath(f) {
  const n = Math.max(2, Math.ceil(f.len / STEP)), a = new Int16Array(n * 2);
  for (let i = 0; i < n; i++) {
    const k = Math.min(i * STEP, f.len - 1) * 2;
    a[i * 2] = f.path[k] * 8; a[i * 2 + 1] = f.path[k + 1] * 8;
  }
  return btoa(String.fromCharCode(...new Uint8Array(a.buffer)));
}
export function unpackPath(s) {
  try {
    const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)), a = new Int16Array(b.buffer, 0, b.length >> 1);
    return Float32Array.from(a, v => v / 8);
  } catch { return new Float32Array(4); }
}
