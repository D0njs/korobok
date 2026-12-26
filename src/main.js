// Сердце: время, палец, переходы между мгновениями партии.
import { Run, CX, CY, SAUCER, LEASH, W, H, LOOP } from './sim.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createHud } from './hud.js';
import { createUI, today } from './ui.js';
import { showEnd, share } from './end.js';
import { finish } from './progress.js';
import { load, store } from './save.js';
import { LABELS } from './matches.js';
import { h, icon, toast } from './dom.js';
import { t, name, setLang } from './i18n.js';

const TICK = 1000 / 60, REWIND = 700;
const save = load();
setLang(save.settings.lang);
const stage = document.getElementById('stage'), hudRoot = document.getElementById('hud');
const view = { mode: 'title', rewind: 0, alpha: 0, calm: false };
let run = null, opt = null, mode = 'title', paused = false, acc = 0, last = 0, slow = 0, clock = 0;
let ctrl = null, aim = [CX, CY], lock = null, homeT = 0;

let renderer;
try { renderer = createRenderer(stage); }
catch (e) { console.error(e); document.getElementById('screen').replaceChildren(h('p.fatal', { text: t('noGL') })); throw e; }
const audio = createAudio();
const fit = () => renderer.resize(hudRoot.firstChild.offsetHeight || 72, 12);   // поле не прячется под верхней панелью
const setBox = id => { renderer.setBox(id); document.body.dataset.box = id; };   // экраны печатаются теми же красками
const app = { save, audio, renderer, setBox, start, home, share, apply };
const hud = createHud(hudRoot, { onPause: () => pause(true), onStrike: strike });
const ui = app.ui = createUI(app);

function apply() {
  const s = save.settings;
  audio.setMusic(s.music); audio.setSfx(s.sfx); view.calm = s.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
const buzz = p => { if (save.settings.buzz && navigator.vibrate) navigator.vibrate(p); };
const awake = async on => {
  try { if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch { lock = null; }
};

function setMode(m) { mode = m; view.mode = m; clock = 0; audio.mode(m === 'burn' ? 'burn' : m); }

function home() {
  run = null; paused = false; awake(false); hud.hide(); setMode('title');
  setBox(save.box); ui.show('boxes');
}

function start(o) {
  opt = o; paused = false;
  const label = LABELS.find(l => l.id === (o.label || save.label)) || LABELS[0];
  const first = !save.totals.runs;                  // самая первая партия: больше воска и одна простая спичка в начале
  run = new Run({
    ...o, seed: o.seed ?? (Math.random() * 2 ** 32) >>> 0, pool: o.pool || save.matches, mods: first ? { ...label.mods, wax: (label.mods.wax || 0) + 8 } : label.mods, first,
  });
  if (first) run.offer = ['plain'];
  setBox(run.box.id); ui.hide(); hud.begin(run); fit(); awake(true);
  offer();
}

// Коробок открывается сразу, ещё пока огни бегут назад: кто решил быстро, не ждёт ни мгновения.
function offer(back = false) {
  setMode('choose');
  if (back) { view.mode = 'rewind'; view.rewind = 0; audio.mode('rewind'); }
  hud.choose(run, save.totals.runs < 2 && run.n < 2); hud.dots(); hud.update();
  const loop = t('loopN', { n: run.n + 1 }), of = run.endless ? '' : t('ofN', { n: run.loops }), n = run.debt.size;
  if (back) hud.banner(n ? t('leaked', { n }) : t('clean'), loop + ' ' + of, n ? 'bad' : 'good');
  else hud.banner(loop, of);
  if (run.n === run.bossAt && !run.endless) hint('boss');
  else if (run.n > 0 && run.debt.size) hint('debt');
}

function strike(id, e) {
  if (mode !== 'choose' || !run.strike(id)) return;
  aim = [run.live.x, run.live.y]; homeT = 0; acc = 0;
  ctrl = e ? { pid: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' } : null;
  if (e) try { document.documentElement.setPointerCapture(e.pointerId); } catch { /* палец уже поднят */ }
  setMode('burn'); hud.struck(); buzz(18);
  flush();
  if (run.n === 0) hint(save.seen.slash === 2 ? 'move' : 'slash'); else if (run.n === 1) hint('echo'); else if (run.n >= 2 && !run.stats.flashes) hint('flash');
}

// Подсказка показывается не больше двух раз за всё время.
function hint(id) {
  const k = save.seen[id] || 0;
  if (k >= 2) return;
  save.seen[id] = k + 1;
  hud.hint(t('hint' + id[0].toUpperCase() + id.slice(1)));
}

function flush() {
  for (const e of run.events) {
    renderer.event(e); audio.event(e);
    switch (e.type) {
      case 'kill': hud.combo(e.combo); if (e.live && e.slash) { buzz(8); if (!view.calm) slow = Math.min(75, Math.max(slow, 0) + 26); } break;
      case 'cut': if (e.live) { buzz(22); save.seen.slash = 2; if (!view.calm) slow = 110; } break;
      case 'flash': if (e.live) { buzz(12); if (!view.calm) slow = Math.max(slow, 80); save.seen.flash = 2; } break;
      case 'leak': buzz([20, 30, 20]); break;
      case 'out': if (e.live && e.why !== 'burnt') { buzz(60); hint('out'); } break;
      case 'bossDead': buzz([40, 60, 120]); break;
    }
  }
  run.events.length = 0;
}

function tick() {
  if (ctrl && !ctrl.up && run.live) {                // палец не может убежать от огонька слишком далеко
    const f = run.live, dx = aim[0] - f.x, dy = aim[1] - f.y, d = Math.hypot(dx, dy);
    const rope = run.tired ? 46 : LEASH;             // запас пуст: огонёк не должен плестись за давним взмахом
    if (d > rope && !ctrl.mouse) { aim[0] = f.x + dx / d * rope; aim[1] = f.y + dy / d * rope; }
    aim[0] = Math.max(4, Math.min(W - 4, aim[0])); aim[1] = Math.max(4, Math.min(H - 4, aim[1]));   // за краем поля нет мёртвого хода
  }
  const was = run.n;
  run.step(aim[0], aim[1]);
  audio.tick(run);
  if (run.live && run.hazards.some(z => z.wait > 0)) hint2('hazard');
  if (run.live && run.live.home && run.foes.length && run.t > 60) { if (++homeT === 80) hint('far'); } else homeT = 0;
  flush(); hud.update();
  if (run.phase === 'won' || run.phase === 'lost') { setMode('end'); hud.noHint(); return; }
  if (run.n !== was) {
    ctrl = null; offer(true);
  }
}
let hazardShown = false;
const hint2 = id => { if (!hazardShown) { hazardShown = true; hint(id); } };

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(50, now - last || 16); last = now;
  let k = 1;
  if (slow > 0) { slow -= dt; k = 0.22; }
  if (run && !paused) {
    clock += dt;
    if (mode === 'burn') {
      acc += dt * k * (run.phase === 'after' ? 3 : 1);
      while (acc >= TICK && mode === 'burn') { acc -= TICK; tick(); }
      view.alpha = acc / TICK;
    } else if (mode === 'choose' && view.mode === 'rewind') {
      view.rewind = Math.min(1, clock / REWIND);
      if (clock >= REWIND) { view.mode = 'choose'; audio.mode('choose'); }
    } else if (mode === 'end') {
      k = 0.35;
      if (clock > 2100 && !run.told) {
        run.told = true; awake(false); hud.hide();
        const res = finish(save, run, opt, today());
        store(save); audio.ui(run.phase === 'won' ? 'win' : 'lose');
        showEnd(app, run, opt, res);
        run.foes = []; run.hazards = []; run.boss = null; run.t = 0; acc = 0;
      }
      if (run.told) { k = 1; dance(dt); }
    }
  }
  renderer.frame(run, view, paused ? 0 : dt * k / 1000);
}

// За итогом партии все её спички снова и снова танцуют свой общий танец.
function dance(dt) {
  for (acc += dt; acc >= TICK; acc -= TICK) run.t = (run.t + 1) % LOOP;
  view.alpha = acc / TICK; view.mode = 'burn';
  for (const f of run.flames) { f.on = run.t < f.len; if (f.on) { f.x = f.path[run.t * 2]; f.y = f.path[run.t * 2 + 1]; } }
}

function pause(on) {
  if (!run || run.told || paused === on) return;
  paused = on; audio.mode(on ? 'pause' : mode);
  const root = ui.root;
  if (!on) { root.className = ''; root.replaceChildren(); ctrl = null; return; }
  root.className = 'on tab-pause';
  root.replaceChildren(h('main.pause', {}, h('h2', { text: t('pause') }), h('p.note', { text: name('boxes', run.box.id) }),
    h('button.striker', { onclick: () => pause(false) }, h('span', { text: t('resume') })),
    h('button.plain', { text: t('restart'), onclick: () => start(opt) }),
    h('button.plain', { text: t('leave'), onclick: home })));
}

// Палец. Движение относительное: огонёк не прячется под пальцем, вести можно откуда угодно.
const grab = e => { ctrl = { pid: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }; if (run && run.live) aim = [run.live.x, run.live.y]; };
addEventListener('pointerdown', e => {
  audio.unlock();
  if (paused || !run || e.target.closest('button,.card,#screen')) return;
  if (mode === 'burn') { if (!ctrl || ctrl.up) { grab(e); e.preventDefault(); } }
  else if (mode === 'choose') { if (!hud.picked) hud.nudge(); else ctrl = { pid: e.pointerId, x: e.clientX, y: e.clientY, wait: true }; }
}, { passive: false });
addEventListener('pointermove', e => {
  if (mode === 'choose') {
    if (hud.drag(e)) return;
    if (ctrl && ctrl.wait && e.pointerId === ctrl.pid && Math.hypot(e.clientX - ctrl.x, e.clientY - ctrl.y) > 26) strike(hud.picked, e);
    return;
  }
  if (mode !== 'burn' || paused || !ctrl || e.pointerId !== ctrl.pid) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [], p = evs.length ? evs[evs.length - 1] : e;
  if (ctrl.mouse) { aim = renderer.toWorld(p.clientX, p.clientY); return; }
  const k = save.settings.sens / renderer.scale();
  aim[0] += (p.clientX - ctrl.x) * k; aim[1] += (p.clientY - ctrl.y) * k;
  ctrl.x = p.clientX; ctrl.y = p.clientY;
});
const lift = e => { hud.drop(); if (ctrl && e.pointerId === ctrl.pid) { if (ctrl.wait) ctrl = null; else if (!ctrl.mouse) ctrl.up = true; } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const ev of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(ev, e => e.preventDefault());
addEventListener('touchmove', e => { if (!e.target.closest('#screen')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode !== 'title' && mode !== 'end') pause(true); store(save); } else { audio.unlock(); if (run && !paused) awake(true); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && run) pause(!paused); });
addEventListener('resize', () => { fit(); if (mode === 'title' && !document.activeElement.closest('select,input')) ui.show('boxes'); });

apply();
fit();
if (save.totals.runs) home(); else { setBox('kitchen'); start({ box: 'kitchen', heat: 0 }); }
requestAnimationFrame(frame);
document.fonts.ready.then(() => { if (mode === 'title') ui.show('boxes'); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && mode === 'title') location.reload(); });
}
window.korobok = { offer, get run() { return run; }, get mode() { return mode; }, save, app };   // для проверок
