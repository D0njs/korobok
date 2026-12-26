// Итог партии: снимок на длинной выдержке, счёт, награды.
import { h, icon, board, stars, toast } from './dom.js';
import { t, name, num } from './i18n.js';
import { BOXES } from './boxes.js';
import { MATCHES } from './matches.js';
import { drawLabel } from './label.js';

export function showEnd(app, run, opt, res) {
  const { s } = res, root = app.ui.root, win = run.phase === 'won';
  const paths = run.flames.map(f => ({ color: MATCHES.find(m => m.id === f.type).color, path: f.path, len: f.len }));
  const pic = { box: s.box, title: name('boxes', s.box), sub: win ? t('leftN', { n: s.left }) : t('reached', { n: run.n + (win ? 1 : 0) || 1 }), score: s.score, stars: s.stars, paths };
  const W = Math.min(innerWidth * 0.62, (innerHeight - 440) / 1.3, 300), H = W * 1.3;
  const c = board(W, H, () => {}, 'label'), g = c.getContext('2d');
  const t0 = performance.now(), slow = app.save.settings.calm ? 1 : 1500;
  const draw = now => {                       // снимок проявляется: пути дописываются на глазах
    const k = Math.min(1, (now - t0) / slow), e = 1 - (1 - k) ** 3;
    g.clearRect(0, 0, W, H);
    drawLabel(g, 0, 0, W, H, { ...pic, paths: paths.map(p => ({ ...p, len: Math.max(2, Math.floor(p.len * e)) })) });
    if (k < 1 && c.isConnected) requestAnimationFrame(draw);
  };

  const total = res.sparks + res.bonus, gain = h('b', { text: '+0' });
  const news = [
    res.record && t('record'),
    ...res.orders.map(o => [app.ui.orderText(o), h('em', {}, icon('spark', 14), num(o.reward))]),
    ...res.goals.map(id => t('goalDone', { x: name('goals', id) })),
    res.canBuy && t('newMatch'),
  ].filter(Boolean);
  const i = BOXES.findIndex(b => b.id === s.box), nextBox = win && res.first && BOXES[i + 1];
  const go = o => () => { app.audio.ui('tap'); app.start(o); };
  root.className = 'on tab-end';
  root.replaceChildren(h('main.end', {},
    h('h2', { text: win ? t('won') : run.candle <= 0 ? t('lost') : t('lostBoss') }),
    c, stars(s.stars),
    h('div.nums', {},
      h('div', {}, h('span', { text: t('score') }), h('b', { text: num(s.score) })),
      h('div', {}, h('span', { text: t('shadows') }), h('b', { text: num(s.kills) })),
      h('div', {}, h('span', { text: t('flashes') }), h('b', { text: num(s.flashes) })),
      h('div', {}, h('span', { text: t('combo') }), h('b', { text: '×' + s.bestCombo }))),
    h('div.gain', {}, icon('spark', 22), gain),
    news.length ? h('ul.news', {}, news.slice(0, 4).map(x => h('li', {}, x))) : '',
    h('button.striker', { onclick: nextBox ? go({ box: nextBox.id, heat: 0 }) : go(opt) }, h('span', { text: nextBox ? t('next', { x: name('boxes', nextBox.id) }) : t('again') })),
    h('div.duo', {},
      h('button.plain', { onclick: () => app.share(pic) }, icon('share', 18), t('shareShort')),
      h('button.plain', { text: t('home'), onclick: () => { app.audio.ui('tap'); if (nextBox) app.save.box = nextBox.id; app.home(); } }))));
  requestAnimationFrame(draw);
  const count = now => { const k = Math.min(1, (now - t0) / 1100); gain.textContent = '+' + num(Math.round(total * k)); if (k < 1) requestAnimationFrame(count); };
  requestAnimationFrame(count);
}

// Плакат для друзей: этикетка 1080×1404 в файл PNG.
export async function share(pic) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1404;
  drawLabel(c.getContext('2d'), 0, 0, 1080, 1404, pic);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
  const file = new File([blob], 'korobok.png', { type: 'image/png' });
  const text = t('shareText', { box: pic.title, score: pic.score }), url = location.origin + location.pathname;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: text + ' ' + url }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(blob), download: 'korobok.png' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(t('saved'));
}
