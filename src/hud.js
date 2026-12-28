// Всё, что лежит поверх неба: гирлянда нот, счёт цепи, подсказки, карточки, экраны.
import { h, tap } from './dom.js';
import { tr, card, pick } from './i18n.js';

const $ = id => document.getElementById(id);
export class Hud {
  constructor(stage, on) { this.stage = stage; this.on = on; this.top = $('hud'); this.screen = $('screen'); this.g = $('garland'); this.num = $('chain'); this.tip = $('tip'); this.shift = 0; tap($('pause'), () => on.pause()); }
  resize() { const k = Math.min(3, devicePixelRatio || 1), w = this.g.clientWidth || 300, hh = 58; this.g.width = w * k; this.g.height = hh * k; this.gk = k; this.gw = w; }
  song(notes) { this.notes = notes; this.shift = 0; const ms = notes.map(n => n.m); this.lo = Math.min(...ms); this.hi = Math.max(...ms); this.glow = []; }
  // Гирлянда: одна лампочка на ноту, высота лампочки это высота ноты.
  garland(n, t, dt, alive) {
    const { g: c, notes, gw, gk } = this; if (!notes || !c.width) return; const x = c.getContext('2d'), step = 20, len = notes.length * step, view = gw - 24;
    const want = len <= view ? -(view - len) / 2 : Math.max(0, Math.min(len - view, n * step - view * .38)); this.shift += (want - this.shift) * Math.min(1, dt * 5);
    x.setTransform(gk, 0, 0, gk, 0, 0); x.clearRect(0, 0, gw, 58); const at = i => [12 + i * step + step / 2 - this.shift, 42 - (notes[i].m - this.lo) / Math.max(1, this.hi - this.lo) * 27];
    const a = Math.max(0, Math.floor(this.shift / step) - 1), b = Math.min(notes.length - 1, a + Math.ceil(gw / step) + 2);
    x.beginPath(); for (let i = a; i <= b; i++) { const [X, Y] = at(i); if (i === a) x.moveTo(X, Y - 6); else { const [px, py] = at(i - 1); x.quadraticCurveTo((px + X) / 2, Math.max(py, Y) + 1, X, Y - 6); } } x.strokeStyle = '#2a1838'; x.lineWidth = 2.4; x.stroke(); x.strokeStyle = '#8b6a8e'; x.lineWidth = 1; x.stroke();
    for (let i = a; i <= b; i++) {
      const [X, Y] = at(i), on = i < n, now = i === n, r = 5.4 + (now ? .9 + .9 * Math.sin(t * 6) : 0), hue = [14, 42, 330, 160, 200][i % 5];
      if (on) { const f = x.createRadialGradient(X, Y, 0, X, Y, 13); f.addColorStop(0, `hsla(${hue},100%,72%,.75)`); f.addColorStop(1, `hsla(${hue},100%,60%,0)`); x.fillStyle = f; x.fillRect(X - 13, Y - 13, 26, 26); }
      x.fillStyle = on ? `hsl(${hue},100%,74%)` : now && alive ? '#fff' : `hsla(${hue},45%,62%,.5)`; x.beginPath(); x.ellipse(X, Y, r * .86, r, 0, 0, 7); x.fill(); x.fillStyle = '#d9b26a'; x.fillRect(X - 1.6, Y - r - 2.4, 3.2, 3); if (on) { x.fillStyle = '#fffbe9'; x.beginPath(); x.arc(X - 1, Y - 1, 1.6, 0, 7); x.fill(); }
      if (now) { x.strokeStyle = '#fff8'; x.lineWidth = 1; x.beginPath(); x.arc(X, Y, r + 2.6, 0, 7); x.stroke(); }
    }
  }
  // n: длина цепи, k: сколько пройдено до спички в подарок.
  chain(n, k = 0) { const e = this.num; e.style.setProperty('--k', k); if (!n) { e.classList.add('gone'); return; } e.textContent = n; e.className = n >= 40 ? 'c4' : n >= 25 ? 'c3' : n >= 12 ? 'c2' : 'c1'; e.classList.remove('beat'); void e.offsetWidth; e.classList.add('beat'); }
  // В оркестр вступил новый музыкант.
  join(k) { const e = $('join'); e.textContent = tr('band' + k); e.style.setProperty('--y', 158 + (k >> 1) * 17 + 'px'); e.className = ''; void e.offsetWidth; e.className = 'show'; }
  hint(key) { if (this.key === key) return; this.key = key; this.tip.className = key || ''; this.tip.replaceChildren(...(key ? [h('i'), h('span', { text: tr(key) })] : [])); }
  float(text, x, y) { const e = h('b.float', { text, style: { left: x + 'px', top: y + 'px' } }); this.top.append(e); setTimeout(() => e.remove(), 1300); }
  puffs(n) { if (n === this.pn) return; const more = n > this.pn; this.pn = n; $('puffs').replaceChildren(...Array.from({ length: n }, (_, k) => h(more && k === n - 1 ? 'i.new' : 'i'))); }
  close() { this.screen.className = ''; this.screen.replaceChildren(); this.top.classList.remove('back'); }
  open(cls, ...kids) { this.screen.className = 'open ' + cls; this.screen.replaceChildren(...kids.filter(Boolean)); this.top.classList.toggle('back', cls !== 'title'); }

  stop(stop, stops) { return stop < stops ? tr('songN', { n: stop + 1, m: stops }) : tr('encoreN', { n: stop + 1 }); }
  title({ far, stop, stops, more, day, heat, tour }) { this.top.classList.toggle('known', heat > 0); this.open('title', h('h1', { text: tr('title') }), h('p', { text: tr('tagline') }), stop > 0 ? h('p.best', { text: this.stop(stop, stops) }) : far > 0 && h('p.best', { text: tr('far', { n: far }) }), heat > 0 && this.tour(tour, heat, stop), more && h('div.pills', h('button' + (day ? '.fresh' : ''), { text: tr('daily'), onclick: () => this.on.day() }), h('button', { text: tr('album'), onclick: () => this.on.album() }))); }
  // Какие гастроли играть: стрелки видны, пока партия не начата.
  tour(n, max, stop) {
    const go = (d, text) => stop ? null : h('button', { text, disabled: n + d < 0 || n + d > max, 'aria-label': tr('tourN', { n: n + d + 1 }), onclick: () => this.on.tour(n + d) });
    return h('div.tour', go(-1, '‹'), h('div', h('b', { text: tr('tourN', { n: n + 1 }) }), n > 0 && h('span', { text: tr('heat' + n) })), go(1, '›'));
  }
  links(...keys) { return h('div.links', keys.map(k => h('button.quiet', { text: tr(k === 'day' ? 'daily' : k), onclick: () => this.on[k]() }))); }
  brag(data, cls = 'button.quiet') { const b = h(cls, { text: tr('share'), onclick: async () => { if (await this.on.share(data)) b.textContent = tr('copied'); } }); return b; }
  // Зверь, который ждёт в небе, или тень того, до кого осталось немного нот.
  prize(p) { if (!p) return null; const c = this.pic(p.id); if (!p.here) c.className = 'dark'; return h('div.prize', c, h('div', h('b', { text: p.here ? card(p.id)[0] : tr('soon', { n: p.left }) }), p.here ? h('span', { text: tr('here') }) : h('i', { style: { '--k': p.k } }))); }
  pic(id) { const c = h('canvas', { width: 220, height: 220 }), x = c.getContext('2d'), s = this.stage, cell = s.cells[id === 'dragon' ? 'dragonHead' : id]; if (cell) x.drawImage(s.sheet, (cell.at + 1) % 8 * 256, ((cell.at + 1) / 8 | 0) * 256, 256, 256, 0, 0, 220, 220); else symbol(x, id); return c; }
  // Вывеска в начале песни: город и что в нём играют.
  place(city, name) { const e = $('place'); e.replaceChildren(h('b', { text: pick(city) }), h('span', { text: pick(name) })); e.className = ''; void e.offsetWidth; e.className = 'show'; }
  win({ name, place, one, second, used, chain, offers, fresh, stop, stops }) {
    this.open('win', h('div.banner', h('small', { text: this.stop(stop, stops) }), h('h2', { text: tr(one ? 'one' : 'sung') }), h('p', { text: '«' + pick(name) + '», ' + pick(place) }), h('p.dim', { text: tr('used', { n: used, c: chain }) })),
      h('div.pick', h('h3', { text: tr(second ? 'two2' : one ? 'two1' : 'choose') }), h('div.cards', offers.map((id, i) => h('button.card', { style: { '--i': i }, 'data-new': fresh(id) && tr('fresh'), onclick: () => this.on.take(id) }, this.pic(id), h('b', { text: card(id)[0] }), h('span', { text: card(id)[1] }))))));
  }
  gala({ chain, far, heat }) { this.open('win', h('div.banner', h('h2', { text: tr('gala') }), h('p', { text: tr('galaText') }), h('p.dim', { text: tr('record', { n: chain }) }), heat && h('div.news', h('b', { text: tr('opened', { n: heat + 1 }) }), h('span', { text: tr('heat' + heat) }))), h('div.pick', h('button.big', { text: tr('more'), onclick: () => this.on.more() }), this.brag({ top: tr('gala'), label: tr('sungN'), big: far }))); }
  lose({ left, name, far, top, prize }) { this.open('lose', h('div.panel', h('h2', { text: tr('lost') }), h('p', { text: tr('almost', { n: left }) }), h('p', { text: tr('far', { n: far }) }), h('p.dim', { text: tr('top', { n: top }) }), this.prize(prize), h('button.big', { text: tr('again'), onclick: () => this.on.restart() }), this.links('album', 'day'), far > 1 && this.brag({ top: '«' + pick(name) + '»', label: tr('sungN'), big: far }))); }
  day({ score, top, streak, name, place }) { this.open('lose', h('div.panel', h('h2', { text: tr('daily') }), h('p', { text: '«' + pick(name) + '», ' + pick(place) }), h('p', { text: tr('lamps') }), h('b.score', { text: score }), h('p', { text: tr('top', { n: top }) + '. ' + tr('streak', { n: streak }) }), h('p.dim', { text: tr('tomorrow') }), this.brag({ top: tr('daily') + ': «' + pick(name) + '»', label: tr('lamps'), big: score }, 'button.big'), this.links('home', 'album'))); }
  pause(set, lang) {
    const row = (k, get, put) => { const b = h('button.row', { onclick: () => { put(); this.pause(set, lang); } }, h('span', { text: tr(k) }), h('b', { text: tr(get() ? 'on' : 'off') })); return b; };
    this.open('lose', h('div.panel', h('h2', { text: tr('pause') }), row('music', () => set.music, () => this.on.set('music', set.music ? 0 : 1)), row('sfx', () => set.sfx, () => this.on.set('sfx', set.sfx ? 0 : 1)), row('buzz', () => set.buzz, () => this.on.set('buzz', !set.buzz)),
      h('div.langs', ['ru', 'en', 'de', 'es'].map(l => h('button' + (l === lang ? '.on' : ''), { text: l.toUpperCase(), onclick: () => this.on.lang(l) }))), h('button.big', { text: tr('resume'), onclick: () => this.on.resume() }), h('button.quiet', { text: tr('quit'), onclick: () => this.on.restart() })));
  }
}
// Значки карточек, у которых нет зверя.
function symbol(x, id) {
  x.translate(110, 110); x.lineCap = 'round'; x.lineJoin = 'round';
  const stick = (a, X, Y) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = '#e9c48a'; x.fillRect(-5, -20, 10, 96); x.fillStyle = '#d8372a'; x.beginPath(); x.ellipse(0, -28, 11, 17, 0, 0, 7); x.fill(); x.fillStyle = '#ff9a7a'; x.beginPath(); x.ellipse(-4, -33, 3, 6, .3, 0, 7); x.fill(); x.restore(); };
  if (id === 'pack') { for (let i = -2; i <= 2; i++) stick(i * .16, i * 24, Math.abs(i) * 6 - 22); x.fillStyle = '#c23a2a'; x.beginPath(); x.roundRect(-74, 18, 148, 62, 8); x.fill(); x.fillStyle = '#ffe0a0'; x.beginPath(); x.roundRect(-64, 27, 128, 28, 4); x.fill(); x.fillStyle = '#4a1d16'; x.fillRect(-64, 62, 128, 10); }
  else if (id === 'tar') { const f = x.createRadialGradient(-14, -6, 4, 0, 12, 76); f.addColorStop(0, '#fff2b0'); f.addColorStop(.5, '#f0a02c'); f.addColorStop(1, '#a8480c'); x.fillStyle = f; x.beginPath(); x.moveTo(0, -84); x.bezierCurveTo(24, -36, 62, -8, 62, 30); x.bezierCurveTo(62, 100, -62, 100, -62, 30); x.bezierCurveTo(-62, -8, -24, -36, 0, -84); x.fill(); x.fillStyle = '#fff9'; x.beginPath(); x.ellipse(-24, 18, 9, 20, .4, 0, 7); x.fill(); }
  else if (id === 'powder') { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? 84 : 50; x.strokeStyle = i % 2 ? '#ffb03a' : '#ff5a3c'; x.lineWidth = i % 2 ? 7 : 9; x.beginPath(); x.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); } x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.fill(); }
  else { x.strokeStyle = '#bfe6ff'; x.lineWidth = 11; for (const [y, l, r] of [[-34, 40, 20], [4, 64, 26], [44, 34, 16]]) { x.beginPath(); x.moveTo(-82, y); x.lineTo(l - 20, y); x.arc(l - 20, y - r, r, Math.PI / 2, -Math.PI * .75, true); x.stroke(); } }
}
