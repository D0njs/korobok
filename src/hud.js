// Поверх стола: сверху боковина коробка со светом и чирками, снизу выдвинутый ящик со спичками и тёрка.
import { h, icon, crisp } from './dom.js';
import { t, name, num } from './i18n.js';
import { defOf } from './table.js';
import { matchIcon } from './icons.js';

export function createHud(root, { onPause, onGrab, onStriker, onShake, onPick }) {
  const strikes = h('div.strikes'), fill = h('i'), goal = h('b'), pause = h('button.round', { 'aria-label': 'Pause', onclick: onPause }, icon('pause', 20));
  const row = h('div.row'), tags = h('div.stickers'), count = h('div.count'), gain = h('div.gained'), banner = h('div.banner'), tray = h('div.tray');
  root.append(h('div.top', {}, h('div.line', {}, strikes, h('div.goal', {}, fill, goal), pause), row), tags, h('div.tally', {}, count, gain), banner, tray);
  let run = null, shown = {}, tipT = 0, lesson = null, sum = 0;
  const set = (key, v, f) => { if (shown[key] !== v) { shown[key] = v; f(v); } };
  const tip = h('div.tip'), lamp = (big, small) => { tip.replaceChildren(h('b', { text: big }), small ? h('span', { text: small }) : ''); tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 4200); };
  const pulse = (e, s = 1.25) => { if (e.animate) e.animate([{ scale: s }, { scale: 1 }], { duration: 170, easing: 'ease-out' }); };

  const hud = {
    insets: () => [root.querySelector('.top').offsetHeight || 72, 212],
    begin(r) {
      run = r; shown = {}; root.hidden = false; hud.update(); hud.tally(false);
      row.replaceChildren(...Array.from({ length: run.endless ? run.n + 1 : run.tables }, (_, i) => h('i' + (i < run.n ? '.used' : i === run.n ? '.now' : '') + (i % 4 === 3 ? '.boss' : ''))));
      tags.replaceChildren(...run.labels.map(id => h('button', { text: name('labels', id), onclick: () => lamp(name('labels', id), name('labels', id, 1)) })));
      hud.banner(t('table', { n: run.n + 1 }), run.boss ? name('bosses', run.boss.kind) : t('needLight', { n: num(run.goal) }));
    },
    hide() { root.hidden = true; tray.classList.remove('on'); },
    update(gainNow = 0) {
      set('l', Math.min(1, run.light / run.goal), v => { fill.style.transform = `scaleX(${v})`; fill.parentNode.classList.toggle('full', v >= 1); });
      set('g', `${num(run.light)} / ${num(run.goal)}`, v => { goal.textContent = v; });
      set('s', run.strikes, v => strikes.replaceChildren(...Array.from({ length: Math.max(3, v) }, (_, i) => h('i' + (i < v ? '' : '.out')))));
    },
    tally(on) { count.parentNode.classList.toggle('on', on); },
    burn(r) {
      set('c', r.count, v => { count.textContent = '×' + v; count.style.setProperty('--s', Math.min(1.9, 1 + v / 45)); pulse(count); });
      set('p', r.gain, v => { gain.textContent = '+' + num(v); });
      hud.update();
    },
    struck() { shown.c = shown.p = null; hud.tally(true); tray.classList.remove('on'); hud.teach(null); tip.classList.remove('on'); },
    event(e, r) {
      if (e.type === 'dawn') hud.banner(t('dawn'), e.left ? t('savedN', { n: e.left }) : '', 'good');
      if (e.type === 'lost') hud.banner(t('dark'), '', 'bad');
      if (e.type === 'bank') { hud.update(); if (r.phase !== 'burn') setTimeout(() => hud.tally(false), 900); }
    },
    banner(big, small, cls = '') {
      banner.className = 'banner ' + cls; banner.replaceChildren(h('b', { text: big }), small ? h('span', { text: small }) : '');
      void banner.offsetWidth; banner.classList.add('on');
    },
    say(text) { lamp(text); },
    tip(type, lvl) { lamp(name('matches', type) + (lvl > 1 && type !== 'plain' ? ' ' + '●'.repeat(lvl) : ''), name('matches', type, 1)); },
    aim(n) { band.lastChild.textContent = n ? t('willBurn', { n }) : t('strike'); band.classList.toggle('hot', !!n); },
    take(uid) { const c = tray.querySelector(`[data-uid="${uid}"]`); if (c) c.classList.add('gone'); },
    release() { for (const c of tray.querySelectorAll('.gone')) c.classList.remove('gone'); },

    // Ящик: спички стоят рядком, под ними тёрка.
    hand(r, shaken) {
      run = r; hud.update();
      const box = h('div.hand', { style: { '--n': Math.max(7, r.hand.length) } }, r.hand.map(uid => {
        const m = r.match(uid), d = defOf(m.type), l = r.level(m.type);
        const c = h('div.m', { 'data-uid': uid, role: 'button', 'aria-label': name('matches', m.type) + '. ' + name('matches', m.type, 1), style: { '--c': d.color } }, crisp(k => matchIcon(m.type, d.color, k), 62), l > 1 && m.type !== 'plain' ? h('i', {}, Array.from({ length: l }, () => h('u'))) : '');
        c.addEventListener('pointerdown', e => onGrab(uid, e)); return c;
      }));
      if (!r.hand.length) box.append(h('p', { text: t('handEmpty') }));
      const lit = r.sticks.some(s => s.state === 'lay' || s.state === 'ember');
      band.classList.toggle('ready', lit); band.lastChild.textContent = t('strike');
      tray.className = 'tray on' + (shaken ? ' shake' : '');
      tray.replaceChildren(tip, finger, h('div.drawer', {}, box, h('div.strip', {}, h('button.shaker', { disabled: !r.shakes || !r.pile.length, 'aria-label': t('shake'), onclick: onShake }, icon('shake', 26), h('b', { text: r.shakes })), band)));
    },
    teach(step) {
      if (step === lesson) return; lesson = step;
      finger.className = 'finger' + (step ? ' ' + step : '');
      if (step) lamp(t('teach_' + step)); clearTimeout(tipT);
      if (!step) tip.classList.remove('on');
    },
    // Награда: три карточки в том же ящике.
    pick(r) {
      run = r; hud.tally(false); lesson = null;
      const cards = h('div.cards', {}, r.offer.map((o, i) => {
        const match = o.kind === 'match', d = match ? defOf(o.id) : null, have = match ? r.own.filter(m => m.type === o.id).length : 0;
        return h('div.card' + (match ? '' : '.sticker'), { role: 'button', tabindex: 0, style: { '--c': match ? d.color : '#e9c15a' }, onclick: () => onPick(i) },
          match ? crisp(k => matchIcon(o.id, d.color, k), 86) : h('em', { text: t('label') }), h('b', { text: name(match ? 'matches' : 'labels', o.id) }), h('p', { text: name(match ? 'matches' : 'labels', o.id, 1) }),
          match ? h('small', { text: have ? t('have', { n: have }) : t('pair') }) : '');
      }));
      tray.className = 'tray on'; tray.replaceChildren(h('div.choose', {}, h('b', { text: r.offer[0] && r.offer[0].kind === 'label' ? t('pickLabel') : t('pickMatch') }), r.picks > 1 ? h('span', { text: t('picksN', { n: r.picks }) }) : ''), h('div.drawer', {}, cards, h('div.striker')));
    },
  };
  const finger = h('span.finger'), band = h('div.band', { role: 'button', 'aria-label': t('strike') }, h('span', { text: t('strike') }));
  band.addEventListener('pointerdown', e => onStriker(e));
  return hud;
}
