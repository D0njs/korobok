// Гастроли: одна партия. Песни идут подряд, после каждой в небо зовут нового зверя, спички переходят дальше.
import { SONGS } from './songs.js';
import { PAPER } from './paper2.js';

export const WANT = [20, 26, 33, 44, 60, 80, 104], STOPS = WANT.length, BOX = { start: 5, plus: 2, full: 9 };
// Семь песен это концерт. Кто спел все, играет на бис, пока хватает спичек.
export const want = stop => WANT[stop] ?? WANT.at(-1) + (stop - STOPS + 1) * 20;
// Цепь такой длины возвращает спичку. К концу концерта она всё длиннее.
export const gift = stop => 15 + 3 * Math.max(0, stop - 2);
const EXTRA = ['pack', 'tar', 'powder', 'breeze'];
const has = k => k === 'dragon' ? PAPER.dragonHead : PAPER[k];
export const beasts = () => ['fish', 'crane', 'rabbit', 'jelly', 'star', 'hedgehog', 'bee', 'cat', 'doll', 'whale', 'dragon'].filter(has);
export function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mix = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

export function begin(seed, first = false) {
  const r = dice(seed), all = mix(Object.keys(SONGS), r), songs = first ? ['jingle'] : [all[0]]; let rest = all.filter(k => k !== songs[0]);
  while (rest.length) { const k = rest.find(q => SONGS[q].city !== SONGS[songs.at(-1)].city) || rest[0]; songs.push(k); rest = rest.filter(q => q !== k); }   // соседние города разные
  return { seed, stop: 0, songs, herd: Array(29).fill('lamp'), mods: {}, box: BOX.start + (first ? 2 : 0), picks: [], best: 0 };
}
// Три карточки: два зверя и что-нибудь ещё.
export function offers(run) {
  const r = dice(run.seed * 31 + run.stop * 977 + 5), wild = mix(beasts(), r), rest = mix([...EXTRA, 'lamp'], r);
  return mix([wild[0], wild[1], r() < .55 ? rest[0] : wild[2]], r);
}
export function take(run, id) {
  run.picks.push(id); run.last = null; const m = run.mods;
  if (id === 'pack') run.box = Math.min(BOX.full + 5, run.box + 5); else if (id === 'tar') m.hold = (m.hold || 1) * 1.35; else if (id === 'powder') m.R = (m.R || 1) * 1.1; else if (id === 'breeze') m.puffs = (m.puffs || 0) + 2;
  else run.herd.push(...Array(id === 'lamp' ? 5 : 1).fill(id));
}
// last: чем кончилась песня. Пока он есть, игрок ещё не выбрал карточку.
export function next(run, left, last) { run.stop++; run.last = last; run.box = Math.max(left, Math.min(BOX.full, left + BOX.plus)); }
