// Поверх партии: горящая спичка-таймер, коробок с тремя спичками, подсказки, пауза.
import { h, icon, crisp } from './dom.js';
import { t, name, num } from './i18n.js';
import { MATCHES, matchLevel } from './matches.js';
import { matchIcon } from './icons.js';
import { LOOP } from './sim.js';

const defOf = id => MATCHES.find(m => m.id === id);

export function createHud(root, { onPause, onStrike }) {
  const wax = h('i'), waxN = h('b'), score = h('span.score'), stick = h('i'), tip = h('u');
  const row = h('div.row'), bossBar = h('i'), bossName = h('span'), boss = h('div.boss', {}, bossName, h('div.bar', {}, bossBar));
  const combo = h('div.combo'), hint = h('div.hint'), banner = h('div.banner'), tray = h('div.tray');
  const pause = h('button.round', { 'aria-label': 'Pause', onclick: onPause }, icon('pause', 20));
  root.append(
    h('div.top', {},
      h('div.line', {}, h('div.candle', {}, h('span.wax', {}, wax), waxN), h('div.stick', {}, stick, tip), score, pause),
      row, boss),
    combo, hint, banner, tray);

  let shown = {}, comboT = 0, hintT = 0, picked = null, drag = null, run = null;
  const set = (key, v, f) => { if (shown[key] !== v) { shown[key] = v; f(v); } };

  function dots() {
    row.replaceChildren(...Array.from({ length: run.endless ? run.flames.length : run.loops }, (_, i) => {
      const f = run.flames[i], e = h('i');
      if (f) { e.className = f === run.live ? 'now' : 'used'; e.style.setProperty('--c', defOf(f.type).color); e.style.setProperty('--k', Math.max(0.18, f.len / LOOP)); }
      return e;
    }));
  }

  const hud = {
    begin(r) { run = r; shown = {}; root.hidden = false; boss.classList.remove('on'); hint.classList.remove('on'); combo.classList.remove('on'); dots(); hud.update(); },
    hide() { root.hidden = true; tray.classList.remove('on'); },
    dots,
    update() {
      set('t', Math.round((1 - run.t / LOOP) * 200) / 200, v => { stick.style.transform = `scaleX(${v})`; tip.style.left = v * 100 + '%'; });
      set('w', run.candle, v => { wax.style.transform = `scaleY(${v / run.candleMax})`; waxN.textContent = v; waxN.parentNode.classList.toggle('low', v <= run.candleMax * 0.3); });
      set('s', run.score, v => { score.textContent = num(v); });
      const b = run.boss && !run.boss.dead ? run.boss : null;
      set('b', !!b, v => { boss.classList.toggle('on', v); if (v) bossName.textContent = name('bosses', b.kind); });
      if (b) set('bh', Math.ceil(b.hp / b.max * 200), v => { bossBar.style.transform = `scaleX(${v / 200})`; });
      if (comboT && --comboT === 0) combo.classList.remove('on');
      if (hintT && --hintT === 0) hint.classList.remove('on');
    },
    combo(n) {
      if (n < 4) return;
      combo.textContent = '×' + n; combo.classList.add('on'); comboT = 80;
      combo.style.setProperty('--s', Math.min(1.7, 1 + n / 60));
      if (combo.animate) combo.animate([{ scale: 1.18 }, { scale: 1 }], { duration: 160, easing: 'ease-out' });
    },
    hint(text, ticks = 260) { hint.textContent = text; hint.classList.add('on'); hintT = ticks; },
    noHint() { hintT = 1; },
    banner(big, small, cls = '') {
      banner.className = 'banner ' + cls;
      banner.replaceChildren(h('b', { text: big }), small ? h('span', { text: small }) : '');
      void banner.offsetWidth; banner.classList.add('on');
    },

    // Коробок с тремя спичками. Чиркаешь движением от спички, касание только читает.
    choose(r) {
      run = r; picked = null; drag = null;
      const text = h('div.about'), cards = h('div.cards');
      const read = id => {
        picked = id;
        for (const c of cards.children) c.classList.toggle('on', c.dataset.id === id);
        const lvl = matchLevel(run.flames, id) + 1;
        text.replaceChildren(
          h('b', { text: name('matches', id), style: { color: defOf(id).color } }),
          lvl > 1 ? h('em', { text: t('level', { n: lvl }) }) : '',
          h('p', { text: name('matches', id, 1) }),
          lvl > 1 || run.n > 1 ? h('small', { text: name('matches', id, 2) }) : '');
      };
      for (const id of run.offer) {
        const d = defOf(id), lvl = matchLevel(run.flames, id) + 1;
        const c = h('div.card', { 'data-id': id, role: 'button', tabindex: 0, 'aria-label': name('matches', id), style: { '--c': d.color } },
          crisp(k => matchIcon(id, d.color, k), 112), h('span', { text: name('matches', id) }),
          lvl > 1 ? h('i.lvl', {}, Array.from({ length: Math.min(5, lvl) }, () => h('u'))) : '');
        c.addEventListener('pointerdown', e => { read(id); drag = { id, pid: e.pointerId, x: e.clientX, y: e.clientY, c }; });
        c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { if (picked === id) onStrike(id, null); else read(id); } });
        cards.append(c);
      }
      text.append(h('b', { text: t('pick') }), h('p', { text: t('pickHint') }));
      if (run.offer.length === 1) { read(run.offer[0]); text.replaceChildren(h('b', { text: t('pick') })); }
      tray.replaceChildren(text, h('div.drawer', {}, cards, h('div.striker')));
      tray.classList.add('on');
    },
    // Возвращает true, если палец занят спичкой.
    drag(e) {
      if (!drag || e.pointerId !== drag.pid) return false;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.c.style.setProperty('--dx', dx + 'px'); drag.c.style.setProperty('--dy', dy + 'px');
      if (Math.hypot(dx, dy) > 26) { const id = drag.id; drag = null; onStrike(id, e); }
      return true;
    },
    drop() { if (drag) { drag.c.style.removeProperty('--dx'); drag.c.style.removeProperty('--dy'); drag = null; } },
    get picked() { return picked; },
    nudge() { tray.classList.remove('shake'); void tray.offsetWidth; tray.classList.add('shake'); },
    struck() { tray.classList.remove('on'); hint.classList.remove('on'); hintT = 0; dots(); },
  };
  return hud;
}
