// Альбом: открытка за каждую спетую песню, звёзды и звери. Касание открытки играет её песню.
import { h } from './dom.js';
import { SONGS } from './songs.js';
import { CITIES, city } from './cities.js';
import { tr, pick, card } from './i18n.js';
import { OPEN } from './tour.js';

// Звёзды: песня спета, хватило трёх спичек, хватило одной.
export const stars = r => !r?.done ? 0 : r.one ? 3 : r.min <= 3 ? 2 : 1;
const row = (n, all = 3) => h('span.stars', Array.from({ length: all }, (_, k) => h(k < n ? 'i.on' : 'i')));
const views = {};
// Маленькая открытка города с горящими окнами.
function view(id) {
  if (views[id]) return views[id]; const c = city(id), o = h('canvas', { width: 320, height: 180 }), g = o.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 180), w = c.win.getContext('2d');
  [c.c0, c.c1, c.c2, c.c3].forEach((k, i) => f.addColorStop(i / 3, k)); g.fillStyle = f; g.fillRect(0, 0, 320, 180);
  w.globalCompositeOperation = 'source-in'; w.fillStyle = '#ffd27a'; w.fillRect(0, 0, 780, 320); for (const p of [c.pic, c.win]) { g.drawImage(p, 380, 190, 800, 450, 0, 0, 320, 180); p.width = 0; }
  return views[id] = o;
}
export function album(hud, save, { close, listen }) {
  const ids = Object.keys(SONGS), rank = Object.fromEntries(ids.map(id => [id, stars(save.songs[id])])), got = ids.filter(id => rank[id]), todo = [];
  const tile = id => {
    const n = rank[id], c = h('canvas', { width: 320, height: 180 }), b = h('button.tile' + (n ? '' : '.shut'), { onclick: () => { if (!n) return; hud.screen.querySelector('.tile.on')?.classList.remove('on'); b.classList.add('on'); listen(id); } },
      c, h('b', { text: pick(n ? SONGS[id].name : CITIES[SONGS[id].city].name) }), row(n)); todo.push([c, SONGS[id].city]); return b;
  };
  const beast = id => { const c = hud.pic(id), left = OPEN[id] - save.notes; if (left > 0) c.className = 'dark'; return h('div', c, h('span', { text: left > 0 ? tr('inNotes', { n: left }) : card(id)[0] })); };
  hud.open('album', h('button.close', { 'aria-label': tr('close'), onclick: close }), h('div.sheet', h('h2', { text: tr('album') }), h('p', { text: tr('songsGot', { n: got.length, m: ids.length }) }), h('p.legend', [1, 2, 3].map(n => h('span', row(n, n), tr('star' + n)))),
    h('div.grid', [...got, ...ids.filter(id => !rank[id])].map(tile)), h('h3', { text: tr('zoo') }), h('div.zoo', Object.keys(OPEN).map(beast))));
  // Города рисуются по одному, чтобы альбом открывался сразу.
  const next = () => { const t = todo.shift(); if (!t?.[0].isConnected) return; t[0].getContext('2d').drawImage(view(t[1]), 0, 0); setTimeout(next, 20); }; next();
}
