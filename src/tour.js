// Гастроли: одна партия. Песни идут подряд, после каждой в небо зовут нового зверя, спички переходят дальше.
import { SONGS } from './songs.js';

export const WANT = [20, 26, 33, 44, 60, 80, 104], STOPS = WANT.length, BOX = { start: 5, plus: 2, full: 9 };
// Спел весь концерт: открылись следующие гастроли. Каждые добавляют одну трудность к прежним.
export const HEAT = [{}, { long: .15 }, { puffs: -1 }, { gift: 5 }, { box: -1 }, { long: .15 }, { calm: .4 }, { hold: -.13 }, { long: .2 }, { gold: -1 }];
const hard = (heat = 0, k) => HEAT.slice(0, heat + 1).reduce((a, r) => a + (r[k] || 0), 0);
// Семь песен это концерт. Кто спел все, играет на бис, пока хватает спичек.
export const want = ({ stop, heat }) => Math.round((WANT[stop] ?? WANT.at(-1) + (stop - STOPS + 1) * 20) * (1 + hard(heat, 'long')));
// Цепь такой длины возвращает спичку. К концу концерта она всё длиннее.
export const gift = ({ stop, heat }) => 15 + 3 * Math.max(0, stop - 2) + hard(heat, 'gift');
// Сколько нот за всё время открывает зверя.
export const OPEN = { fish: 0, crane: 0, rabbit: 0, jelly: 0, star: 80, hedgehog: 200, bee: 350, cat: 550, doll: 800, whale: 1100, dragon: 1500 };
export const opened = notes => Object.keys(OPEN).filter(k => OPEN[k] <= notes);
const EXTRA = ['pack', 'tar', 'powder', 'breeze'];
export function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mix = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

export function begin(seed, first = false, heat = 0) {
  const r = dice(seed), all = mix(Object.keys(SONGS), r), songs = first ? ['jingle'] : [all[0]]; let rest = all.filter(k => k !== songs[0]);
  while (rest.length) { const k = rest.find(q => SONGS[q].city !== SONGS[songs.at(-1)].city) || rest[0]; songs.push(k); rest = rest.filter(q => q !== k); }   // соседние города разные
  return { seed, stop: 0, songs, heat, herd: Array(29).fill('lamp'), mods: { puffs: hard(heat, 'puffs'), calm: hard(heat, 'calm'), hold: 1 + hard(heat, 'hold') }, box: BOX.start + (first ? 2 : 0) + hard(heat, 'box'), picks: [], best: 0 };
}
// С третьей песни в каждом небе есть золотой фонарик.
export const herd = run => run.day || run.stop > 1 && !hard(run.heat, 'gold') ? ['gold', ...run.herd] : run.herd;
// Песня дня: у всех в этот день одна песня, три спички и одна попытка. Дни считаются по местному времени.
export const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export function daily(day) { const all = mix(Object.keys(SONGS), dice(7)); return { day, seed: day * 7919, stop: 0, songs: [all[day % all.length]], herd: [...Array(27).fill('lamp'), ...mix(Object.keys(OPEN), dice(day)).slice(0, 5)], mods: {}, box: 3, picks: [], best: 0 }; }

// Зверь, который уже открыт, но в небе ещё не был.
const newcomer = (notes, seen) => opened(notes).filter(k => OPEN[k] && !seen.includes(k)).at(-1);
// Три карточки: два зверя и что-нибудь ещё. Новичка предлагают первым.
export function offers(run, notes = 1e9, seen = Object.keys(OPEN)) {
  const r = dice(run.seed * 31 + run.stop * 977 + 5), neu = newcomer(notes, seen), wild = mix(opened(notes), r), rest = mix([...EXTRA, 'lamp'], r); if (neu) wild.unshift(...wild.splice(wild.indexOf(neu), 1));
  return mix([wild[0], wild[1], r() < .55 ? rest[0] : wild[2]], r);
}
// Что показать в конце партии: кто пришёл или кто на подходе.
export function prize(notes, seen) {
  const neu = newcomer(notes, seen), all = Object.keys(OPEN), id = all.find(k => OPEN[k] > notes); if (neu) return { id: neu, here: true }; if (!id) return null;
  const from = OPEN[all[all.indexOf(id) - 1]]; return { id, left: OPEN[id] - notes, k: (notes - from) / (OPEN[id] - from) };
}
// Песню, спетую одной спичкой, награждают двумя карточками: после первой run.last остаётся.
export function take(run, id) {
  run.picks.push(id); const l = run.last, m = run.mods; run.last = l?.one && !l.second ? { ...l, second: true, offers: l.offers?.filter(k => k !== id) } : null;
  if (id === 'pack') run.box = Math.min(BOX.full + 5, run.box + 5); else if (id === 'tar') m.hold = (m.hold || 1) * 1.35; else if (id === 'powder') m.R = (m.R || 1) * 1.1; else if (id === 'breeze') m.puffs = (m.puffs || 0) + 2;
  else run.herd.push(...Array(id === 'lamp' ? 5 : 1).fill(id));
}
// last: чем кончилась песня. Пока он есть, игрок ещё не выбрал карточку.
// Пока нет золотого фонарика, дарят две спички, с ним одну, а на бис ни одной: дальше кормят только длинные цепи.
export function next(run, left, last) { run.stop++; run.last = last; const plus = run.stop < 3 ? BOX.plus : run.stop < STOPS + 3 ? 1 : 0; run.box = Math.max(1, left, Math.min(BOX.full, left + plus)); }
