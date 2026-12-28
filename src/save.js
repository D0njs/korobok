// Память телефона. Битые или чужие данные не ломают игру: каждое поле проверяется.
const KEY = 'korobok3';   // 1 и 2 были другие игры
const fresh = () => ({ v: 1, seen: {}, beasts: ['lamp'], songs: {}, wins: 0, runs: 0, best: 0, far: 0, notes: 0, heat: 0, tour: 0, run: null,   // heat: сколько гастролей пройдено, tour: какие выбраны
    daily: { day: 0, score: 0, top: 0, streak: 0 }, set: { music: 1, sfx: 1, buzz: true, lang: '' } });
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
export function load() {
  const s = fresh(); let got = null;
  try { got = JSON.parse(localStorage.getItem(KEY)); } catch { /* новая игра */ }
  if (isObj(got)) for (const k of Object.keys(s)) {
    const a = s[k], b = got[k];
    if (k === 'run') { if (isObj(b) && Array.isArray(b.herd)) s.run = b; } else if (Array.isArray(a)) { if (Array.isArray(b)) s[k] = b.filter(x => typeof x === 'string'); }
    else if (isObj(a)) { if (isObj(b)) for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) if (!(q in a) || typeof a[q] === typeof b[q]) a[q] = b[q] ?? a[q]; }
    else if (typeof a === typeof b && (typeof a !== 'number' || Number.isFinite(b))) s[k] = b;
  }
  return s;
}
export const store = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* память закрыта: играем без записи */ } };
export const wipe = () => { try { localStorage.removeItem(KEY); } catch { /* нечего стирать */ } };
