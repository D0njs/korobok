// Экраны вокруг партии: коробки, спички, заказы, альбом, настройки.
import { h, icon, board, stars, crisp, toast } from './dom.js';
import { t, name, num, lang, LANGS, LANG_NAMES, setLang } from './i18n.js';
import { MATCHES, LABELS } from './matches.js';
import { BOXES, HEATS } from './boxes.js';
import { GOALS, daily } from './goals.js';
import { drawLabel } from './label.js';
import { matchIcon } from './icons.js';
import { store, wipe, unpackPath } from './save.js';

export const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const won = (save, box, heat) => !!((save.best[box] || {})[heat] || {}).stars;
export const boxOpen = (save, i) => i === 0 || Object.values(save.best[BOXES[i - 1].id] || {}).some(r => r.stars > 0);
const topHeat = (save, box) => { let k = 0; while (k < HEATS.length - 1 && won(save, box, k)) k++; return k; };

export function createUI(app) {
  const root = document.getElementById('screen'), { save } = app;
  let tab = 'boxes';

  const purse = () => h('div.purse', {}, icon('spark', 20), h('b', { text: num(save.sparks) }));
  const head = (title, extra) => h('header', {}, h('h2', { text: title }), extra || purse());

  function nav() {
    const items = [['boxes', 'box'], ['factory', 'match'], ['orders', 'list'], ['album', 'photo'], ['settings', 'sliders']];
    return h('nav', {}, items.map(([id, ic]) => h('button' + (id === tab ? '.on' : ''), { onclick: () => { app.audio.ui('tap'); show(id); } }, icon(ic, 24), h('span', { text: t(id) }))));
  }

  function show(id) {
    tab = id;
    root.className = 'on tab-' + id;
    root.replaceChildren(h('main', {}, PAGES[id]()), nav());
    if (id === 'boxes') centre();
    else root.querySelector('main').scrollTop = 0;
  }
  const hide = () => { root.className = ''; root.replaceChildren(); };

  // Коробки: этикетки миров листаются пальцем.
  let rail;
  function centre() {
    const i = Math.max(0, BOXES.findIndex(b => b.id === save.box)), c = rail.children[i];
    if (c) rail.scrollLeft = c.offsetLeft - (rail.clientWidth - c.clientWidth) / 2;
  }
  function boxes() {
    const W = Math.min(300, innerWidth * 0.7, (innerHeight - 424) / 1.3), H = W * 1.3, info = h('div.info');
    rail = h('div.rail', {}, BOXES.map((b, i) => {
      const open = boxOpen(save, i), rec = Object.values(save.best[b.id] || {});
      return h('div.slot', { 'data-i': i, onclick: () => { save.box = b.id; const c = rail.children[i]; rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.clientWidth) / 2, behavior: 'smooth' }); } },
        board(W, H, g => drawLabel(g, 0, 0, W, H, { box: b.id, title: name('boxes', b.id), n: i + 1, stars: Math.max(0, ...rec.map(r => r.stars || 0)), locked: !open }), 'label'));
    }));
    const fill = () => {
      const i = BOXES.findIndex(b => b.id === save.box), b = BOXES[i], open = boxOpen(save, i), top = topHeat(save, b.id);
      const heat = Math.min(save.heat[b.id] ?? top, top), rec = (save.best[b.id] || {})[heat];
      const kept = (e, k) => { const o = save.run && save.run.opt; return !!o && o.box === b.id && o.heat === k && !!o.endless === e; };   // отложенная партия
      const step = d => { save.heat[b.id] = heat + d; app.audio.ui('tap'); fill(); };
      for (const c of rail.children) c.classList.toggle('on', +c.dataset.i === i);
      info.replaceChildren(
        h('p', { text: open ? name('boxes', b.id, 1) : t('locked', { x: name('boxes', BOXES[i - 1].id) }) }),
        open && top > 0 ? h('div.grade', {},
          h('button', { disabled: heat <= 0, 'aria-label': '-', onclick: () => step(-1), text: '−' }),
          h('div', {}, h('b', { text: t('grade', { n: heat }) }), h('span', { text: name('heats', HEATS[heat].id, 1) || name('heats', HEATS[heat].id) })),
          h('button', { disabled: heat >= top, 'aria-label': '+', onclick: () => step(1), text: '+' })) : '',
        open ? h('div.rec', {}, stars(rec ? rec.stars : 0), h('span', { text: rec ? t('best', { n: rec.score }) : t('noBest') })) : '',
        h('button.striker', { disabled: !open, onclick: () => { store(save); kept(false, heat) ? app.resume() : app.start({ box: b.id, heat }); } }, h('span', { text: kept(false, heat) ? t('goOn', { n: save.run.d.n + 1 }) : t('strike') })),
        h('div.modes', {},
          h('button', { onclick: () => { const d = daily(today()); app.start({ ...d, daily: today() }); } },
            h('b', { text: t('daily') }), h('span', { text: save.daily.date === today() ? t('dailyDone', { n: save.daily.score }) : save.daily.streak ? t('streak', { n: save.daily.streak }) : name('boxes', daily(today()).box) })),
          h('button', { disabled: !open || !Object.keys(save.best[b.id] || {}).length, onclick: () => kept(true, 0) ? app.resume() : app.start({ box: b.id, heat: 0, endless: true }) },
            h('b', { text: t('endless') }), h('span', { text: save.endless[b.id] ? t('best', { n: save.endless[b.id] }) : name('boxes', b.id) }))));
    };
    let wait;
    rail.addEventListener('scroll', () => {
      clearTimeout(wait);
      wait = setTimeout(() => {
        const mid = rail.scrollLeft + rail.clientWidth / 2;
        let bi = 0, bd = 1e9;
        [...rail.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - mid); if (d < bd) { bd = d; bi = i; } });
        if (BOXES[bi].id !== save.box) { save.box = BOXES[bi].id; app.setBox(save.box); app.audio.ui('card'); store(save); }
        fill();
      }, 90);
    }, { passive: true });
    fill();
    return h('div.home', {}, h('div.word', {}, h('h1', { text: t('title'), 'data-t': t('title') }), purse()), h('p.motto', { text: t('tagline') }), rail, info);
  }

  function factory() {
    const list = MATCHES.map(m => {
      const own = save.matches.includes(m.id), can = save.sparks >= m.cost;
      return h('div.match' + (own ? '' : '.shut'), { style: { '--c': m.color } },
        crisp(k => matchIcon(m.id, m.color, k), 76),
        h('div', {}, h('b', { text: name('matches', m.id) }), h('p', { text: name('matches', m.id, 1) }), h('small', { text: name('matches', m.id, 2) })),
        own ? '' : h('button.buy' + (can ? '' : '.poor'), {
          'aria-label': t('buy', { n: m.cost }),
          onclick: () => {
            if (save.sparks < m.cost) { toast(t('poor', { n: m.cost - save.sparks })); return; }
            save.sparks -= m.cost; save.matches.push(m.id); store(save); app.audio.ui('buy');
            const y = root.querySelector('main').scrollTop; show('factory'); root.querySelector('main').scrollTop = y;
          },
        }, icon('spark', 16), num(m.cost)));
    });
    const labels = LABELS.map(l => {
      const open = !l.goal || save.goals.includes(l.goal), on = save.label === l.id;
      return h('button.tag' + (on ? '.on' : '') + (open ? '' : '.shut'), {
        'aria-pressed': String(on),
        onclick: () => { if (!open) { toast(name('goals', l.goal, 1)); return; } save.label = l.id; store(save); app.audio.ui('card'); const y = root.querySelector('main').scrollTop; show('factory'); root.querySelector('main').scrollTop = y; },
      }, open ? '' : icon('lock', 16), h('b', { text: name('labels', l.id) }), h('span', { text: open ? name('labels', l.id, 1) : name('goals', l.goal, 1) }));
    });
    return [head(t('factory')), h('h3.sub', { text: t('labels') }), h('p.note', { text: t('labelHint') }), h('div.tags', {}, labels),
      h('h3.sub', { text: `${t('factory')} ${save.matches.length}/${MATCHES.length}` }), h('div.list', {}, list)];
  }

  function orderText(o) {
    const kinds = ['foes', 'matches', 'boxes'], g = kinds.find(k => name(k, o.arg) !== o.arg);
    return name('orders', o.kind).replace('{n}', num(o.need)).replace('{x}', g ? name(g, o.arg) : o.arg || '');
  }
  const bar = k => h('div.bar', {}, h('i', { style: { transform: `scaleX(${Math.max(0, Math.min(1, k))})` } }));
  function orders() {
    return [head(t('orders')), h('p.note', { text: t('ordersHint') }),
      h('div.list', {}, save.orders.map(o => h('div.order', {}, h('b', { text: orderText(o) }), bar(o.got / o.need),
        h('span', { text: `${num(Math.min(o.got, o.need))} / ${num(o.need)}` }), h('em', {}, icon('spark', 16), num(o.reward))))),
      h('h3.sub', { text: `${t('goals')} ${save.goals.length}/${GOALS.length}` }),
      h('div.list', {}, GOALS.map(g => {
        const done = save.goals.includes(g.id), v = done ? g.need : Math.min(g.need, g.value(save.totals, null) || 0);
        return h('div.order' + (done ? '.done' : ''), {}, h('b', { text: name('goals', g.id) }), h('p', { text: name('goals', g.id, 1) }),
          done ? '' : bar(v / g.need), h('em', {}, icon(done ? 'star' : 'spark', 16), done ? '' : num(g.reward)));
      }))];
  }

  const photoOpts = a => ({ box: a.box, title: name('boxes', a.box), sub: a.date, score: a.score, stars: a.stars, paths: a.paths.map(p => { const path = unpackPath(p.p); return { color: p.c, path, len: path.length / 2 }; }) });
  function album() {
    const w = Math.min(190, (innerWidth - 56) / 2), hh = w * 1.3;
    return [head(t('album')), save.album.length ? '' : h('p.note', { text: t('noPhotos') }),
      h('div.photos', {}, save.album.length ? '' : [1, 2, 3, 4].map(() => h('span.empty', { text: '?', 'aria-hidden': 'true' })), save.album.map(a => h('button', { 'aria-label': name('boxes', a.box) + ' ' + num(a.score), onclick: () => photo(a) }, board(w, hh, g => drawLabel(g, 0, 0, w, hh, photoOpts(a)), 'label'))))];
  }
  function photo(a) {
    const w = Math.min(innerWidth - 48, (innerHeight - 220) / 1.3, 420), hh = w * 1.3;
    const over = h('div.over', { onclick: e => { if (e.target === over) over.remove(); } }, board(w, hh, g => drawLabel(g, 0, 0, w, hh, photoOpts(a)), 'label'),
      h('button.block', { onclick: () => app.share(photoOpts(a)) }, icon('share', 20), t('share')), h('button.plain', { text: t('close'), onclick: () => over.remove() }));
    root.append(over);
  }

  function settings() {
    const s = save.settings, keep = () => { store(save); app.apply(); };
    const slide = (key, min, max) => h('label.opt', {}, h('span', { text: t(key) }), h('input', { type: 'range', min, max, step: 0.05, value: s[key], oninput: e => { s[key] = +e.target.value; keep(); } }));
    const flip = key => h('label.opt', {}, h('span', { text: t(key) }), h('input', { type: 'checkbox', checked: s[key], onchange: e => { s[key] = e.target.checked; keep(); app.audio.ui('tap'); } }));
    let sure = 0;
    const alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return [head(t('settings')), slide('music', 0, 1), slide('sfx', 0, 1), slide('sens', 0.7, 2.2), navigator.vibrate ? flip('buzz') : '', flip('calm'),
      h('label.opt', {}, h('span', { text: t('lang') }), h('select', { onchange: e => { s.lang = e.target.value; setLang(s.lang); store(save); show('settings'); } },
        LANGS.map(l => h('option', { value: l, selected: l === lang(), text: LANG_NAMES[l] })))),
      alone ? '' : h('p.note', { text: t('install') }),
      h('button.plain.danger', { text: t('wipe'), onclick: e => { if (sure++) { wipe(); location.reload(); } else e.target.textContent = t('wipeSure'); } }),
      h('p.note.fine', { text: t('safety') })];
  }

  const PAGES = { boxes, factory, orders, album, settings };
  return { show, hide, root, orderText, bar };
}
