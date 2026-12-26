// Сердце: время, палец, переходы между выкладкой, огнём, наградой и итогом.
import { Run, W, H, L, NODES, EDGES, CELLS, defOf } from './table.js';
import { createRenderer } from './draw.js';
import { createAudio } from './audio.js';
import { createHud } from './hud.js';
import { createUI, today } from './ui.js';
import { showEnd, share } from './end.js';
import { finish } from './progress.js';
import { load, store } from './save.js';
import { BOXES } from './boxes.js';
import { h, crisp } from './dom.js';
import { matchIcon } from './icons.js';
import { t, name, setLang } from './i18n.js';

const TICK = 1000 / 60, LIFT = 52, TORCH = 12000;    // LIFT: спичка видна над пальцем, а не под ним; TORCH: сколько живёт огонь в пальцах
const save = load();
setLang(save.settings.lang);
const stage = document.getElementById('stage'), hudRoot = document.getElementById('hud');
const view = { mode: 'title', calm: false, drag: null, torch: null, hover: new Set(), tip: null, guide: null };   // guide: рёбра, куда игра советует положить спичку
let run = null, opt = null, mode = 'title', paused = false, acc = 0, last = 0, clock = 0, slow = 0, fast = false, then = null, hold = null, lock = null;

let renderer;
try { renderer = createRenderer(stage); }
catch (e) { console.error(e); document.getElementById('screen').replaceChildren(h('p.fatal', { text: t('noGL') })); throw e; }
const audio = createAudio();
const fit = () => { const [a, b] = hud.insets(); renderer.resize(a, b); };
const setBox = id => { renderer.setBox(id); document.body.dataset.box = id; };   // экраны печатаются теми же красками
const app = { save, audio, renderer, setBox, start, home, share, apply, resume };
const hud = createHud(hudRoot, { onPause: () => pause(true), onGrab: grabHand, onStriker: grabStriker, onShake: shake, onPick: pick });
const ui = app.ui = createUI(app);

function apply() {
  const s = save.settings;
  audio.setMusic(s.music); audio.setSfx(s.sfx); view.calm = s.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
const buzz = p => { if (save.settings.buzz && navigator.vibrate) navigator.vibrate(p); };
const awake = async on => {
  try { if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch { lock = null; }
};
function setMode(m) { mode = m; view.mode = m; clock = 0; audio.mode({ lay: 'choose', pick: 'choose' }[m] || m); }

function home() {
  run = null; paused = false; then = null; drop(); awake(false); hud.hide(); setMode('title');
  setBox(save.box); ui.show('boxes');
}
function start(o) {
  opt = o; if (!o.daily) save.run = null;                // коробок дня не трогает отложенную партию
  run = new Run({ ...o, seed: o.seed ?? (Math.random() * 2 ** 32) >>> 0, pool: o.pool || save.matches, label: o.label || save.label });
  enter();
}
// Партия переживает закрытие игры: между чирками она целиком лежит в сохранении.
const keep = () => { if (!run || opt.daily) return; const d = { ...run }; for (const k of ['box', 'events', 'due', 'lit', 'panes', 'gusts']) delete d[k]; save.run = { opt, d }; store(save); };
function resume() {
  const r = save.run; save.run = null; store(save);   // не откроется — второй раз не попробуем
  try {
    opt = r.opt; run = Object.assign(new Run({ ...opt, seed: 1 }), r.d); run.events = [];
    if (!['lay', 'pick'].includes(run.phase)) throw run.phase;
    enter();
  } catch (e) { console.warn('партия не открылась', e); run = null; save.run = null; home(); }
}
function enter() {
  paused = false; then = null; fast = false;
  setBox(run.box.id); ui.hide(); hud.begin(run); fit(); awake(true); run.events = run.events.filter(e => e.type === 'deal');
  turn();
}

// Чей ход: рука, награда или конец.
function turn() {
  if (run.phase === 'pick') { setMode('pick'); hud.pick(run); } else { setMode('lay'); hud.hand(run); teach(); }
  keep();                                            // последним: битая партия не должна пережить перезапуск
}
function pick(i) {
  if (mode !== 'pick' || clock < 350) return;
  const n = run.n; audio.ui('buy'); buzz(15); run.pick(i); flush();
  if (run.n !== n) hud.begin(run);
  turn();
}
function shake() { if (mode === 'lay' && !hold && run.shake()) { audio.ui('card'); buzz([15, 20, 15]); flush(); hud.hand(run, true); keep(); } }

// Подсказки ведут за руку первые чирки, потом молчат.
function teach() {
  const k = save.seen.strike || 0, n = run.sticks.filter(q => q.state === 'lay').length;
  view.guide = null;
  if (k > 2) { hud.teach(null); return; }
  if (!k) {                                          // самый первый чирок: окружить тень у середины стола
    const f = run.shadows.map(q => CELLS[q.cell]).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2))[0], left = f ? f.edges.filter(e => run.free(e)) : [];
    if (left.length) { view.guide = left; hud.teach('lay'); return; }
  }
  hud.teach(n < 3 ? 'join' : 'strike');
}

function flush() {
  for (const e of run.events) {
    renderer.event(e); sound(e); hud.event(e, run);
    switch (e.type) {
      case 'light': buzz(5); break;
      case 'window': buzz(14); if (!view.calm) slow = Math.max(slow, 50); break;
      case 'flash': buzz(10); break;
      case 'boom': buzz(24); if (!view.calm) slow = 90; break;
      case 'bank': photo(e); break;
      case 'dawn': buzz([30, 50, 30, 50, 120]); break;
    }
  }
  run.events.length = 0;
}
// ponytail: пока звук не знает новой игры, говорим с ним прежними словами; уйдёт вместе со старым audio.js
const OLD = { light: e => ({ type: 'kill', kind: 'mote', combo: e.count, live: true, x: e.x, y: e.y }), window: e => ({ ...e, type: 'cheer' }), lay: e => ({ ...e, type: 'spawn', kind: 'mote' }) };
const sound = e => { try { audio.event(audio.table || !OLD[e.type] ? e : OLD[e.type](e)); } catch (x) { console.warn(x); } };

// Лучшая фигура партии остаётся на снимке.
function photo(e) {
  if (run.photo && e.gain < run.photoGain) return;
  run.photoGain = e.gain;
  run.photo = run.sticks.filter(s => s.state === 'ash' || s.state === 'ember').map(s => { const a = NODES[EDGES[s.e].a], b = NODES[EDGES[s.e].b]; return { type: s.type, len: 2, path: [a.x, a.y + 50, b.x, b.y + 50] }; });
}

function settle() {                                  // чирок окончен: дать полюбоваться и передать ход
  const over = run.phase;
  if (over === 'burn') return;
  setMode(over === 'lay' || over === 'pick' ? 'rest' : 'end');
  then = { at: over === 'lay' ? 700 : over === 'pick' ? 1700 : 2100, go: over === 'lay' || over === 'pick' ? turn : over_ };
}
function over_() {
  run.told = true; awake(false); hud.hide(); if (!opt.daily) save.run = null;
  const res = finish(save, run, opt, today());
  store(save); audio.ui(run.phase === 'won' ? 'win' : 'lose');
  showEnd(app, run, opt, res);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(50, now - last || 16); last = now;
  let k = 1;
  if (slow > 0) { slow -= dt; k = 0.25; }
  if (run && !paused) {
    clock += dt;
    if (mode === 'burn') {
      for (acc += dt * k * (fast ? 3 : 1); acc >= TICK && mode === 'burn'; acc -= TICK) { run.step(); flush(); if (run.phase !== 'burn') { settle(); break; } }
      hud.burn(run);
    }
    if (then && clock >= then.at) { const go = then.go; then = null; go(); }
    if (view.torch && (view.torch.age += dt / TORCH) >= 1) { drop(); audio.ui('tap'); hud.say(t('burntFinger')); }
  }
  renderer.frame(run, view, paused ? 0 : dt * k / 1000);
}

function pause(on) {
  if (!run || run.told || paused === on) return;
  paused = on; drop(); audio.mode(on ? 'pause' : mode === 'burn' ? 'burn' : 'choose');
  const root = ui.root;
  if (!on) { root.className = ''; root.replaceChildren(); return; }
  root.className = 'on tab-pause';
  root.replaceChildren(h('main.pause', {}, h('h2', { text: t('pause') }), h('p.note', { text: name('boxes', run.box.id) + '. ' + name('boxes', run.box.id, 1) }),
    h('div.inside', {}, [...new Set(run.own.map(m => m.type))].map(id => h('div', {}, crisp(k => matchIcon(id, defOf(id).color, k), 58), h('b', { text: '×' + run.own.filter(m => m.type === id).length }), h('span', { text: name('matches', id) })))),
    h('button.striker', { onclick: () => pause(false) }, h('span', { text: t('resume') })),
    h('button.plain', { text: t('restart'), onclick: () => start(opt) }),
    h('button.plain', { text: t('leave'), onclick: () => { ui.root.className = ''; home(); } })));
}

// ——— палец ———
const near = (x, y, was) => {                        // ближайшее свободное ребро; выбранное держится чуть цепче
  let best = null, bd = L * 0.56;
  for (const e of EDGES) { const d = Math.hypot(e.x - x, e.y - y) - (e.id === was ? 7 : 0); if (d < bd && run.free(e.id)) { bd = d; best = e.id; } }
  return best;
};
const knot = (x, y) => {                             // ближайший узел, от которого есть чему загореться
  let best = null, bd = 46;
  for (const n of NODES) { const d = Math.hypot(n.x - x, n.y - y); if (d < bd && !run.dry(n.id) && n.out.some(e => run.at(e))) { bd = d; best = n.id; } }
  return best;
};
function drop() { if (hold) hud.release(); hold = null; view.drag = view.torch = view.tip = null; view.hover = new Set(); }
function begin(e, o) { audio.unlock(); hold = { pid: e.pointerId, x: e.clientX, y: e.clientY, moved: false, ...o }; try { document.documentElement.setPointerCapture(e.pointerId); } catch { /* палец уже поднят */ } e.preventDefault(); }
function grabHand(uid, e) { if (mode === 'lay' && !hold && !paused) begin(e, { uid, type: run.match(uid).type }); }
function grabStriker(e) { if (mode === 'lay' && !hold && !paused) begin(e, { torch: true }); }
addEventListener('pointerdown', e => {
  audio.unlock();
  if (paused || !run || hold || e.target.closest('button,.m,.band,.card,#screen')) return;
  if (mode === 'burn') { fast = true; return; }
  if (mode !== 'lay') return;
  const [x, y] = renderer.toWorld(e.clientX, e.clientY);
  let s = null, bd = 24;
  for (const q of run.sticks) { if (q.state !== 'lay') continue; const u = Math.cos(q.ang), v = Math.sin(q.ang), k = Math.max(-34, Math.min(34, (x - q.x) * u + (y - q.y) * v)), d = Math.hypot(x - q.x - u * k, y - q.y - v * k); if (d < bd) { bd = d; s = q; } }
  if (s) { begin(e, { uid: s.uid, type: s.type, edge: s.e }); hud.tip(s.type, s.lvl); }
}, { passive: false });
addEventListener('pointermove', e => {
  if (!hold || e.pointerId !== hold.pid) return;
  if (!hold.moved) {
    if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < (hold.torch ? 22 : 7)) return;
    hold.moved = true;
    if (hold.torch) { if (!run.sticks.some(s => s.state === 'lay' || s.state === 'ember')) { drop(); hud.say(t('empty')); return; } view.torch = { x: 0, y: 0, node: null, age: 0 }; sound({ type: 'strike', x: W / 2, y: H }); buzz(20); hud.teach(null); }
    else { if (hold.edge !== undefined) { run.lift(hold.uid); flush(); hud.hand(run); } hud.take(hold.uid); }
  }
  const [x, y] = renderer.toWorld(e.clientX, e.clientY - LIFT);
  if (hold.torch) {
    const T = view.torch, was = T.node; T.x = x; T.y = y; T.node = knot(x, y);
    if (T.node !== was) { view.hover = T.node === null ? new Set() : run.reach(T.node); hud.aim(view.hover.size); if (T.node !== null) buzz(6); }
    return;
  }
  const edge = near(x, y, view.drag && view.drag.edge), l = run.level(hold.type);
  if (view.drag && edge !== null && edge !== view.drag.edge) buzz(4);
  view.drag = { type: hold.type, lvl: l, uid: hold.uid, x, y, edge, ang: edge === null ? -Math.PI / 2 : EDGES[edge].ang };
});
const lift = e => {
  fast = false;
  if (!hold || e.pointerId !== hold.pid) return;
  const q = hold, d = view.drag, T = view.torch; drop();
  if (!q.moved) { if (q.type) hud.tip(q.type, run.level(q.type)); return; }
  if (q.torch) {
    hud.aim(0);
    if (T && T.node !== null && e.type === 'pointerup' && run.strike(T.node)) { save.seen.strike = (save.seen.strike || 0) + 1; acc = 0; setMode('burn'); hud.struck(); flush(); }
    else teach();
    return;
  }
  if (d && d.edge !== null && run.lay(q.uid, d.edge)) { buzz(12); flush(); }
  hud.hand(run); teach();
};
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const ev of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(ev, e => e.preventDefault());
addEventListener('touchmove', e => { if (!e.target.closest('#screen')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'burn') pause(true); store(save); } else { audio.unlock(); if (run && !paused) awake(true); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && run) pause(!paused); });
addEventListener('resize', () => { fit(); if (mode === 'title' && !document.activeElement.closest('select,input')) ui.show('boxes'); });

apply(); fit();
if (save.run) resume(); else if (save.totals.runs) home(); else start({ box: BOXES[0].id, heat: 0 });
requestAnimationFrame(frame);
document.fonts.ready.then(() => { fit(); if (mode === 'title') ui.show('boxes'); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && mode === 'title') location.reload(); });
}
window.korobok = { get run() { return run; }, get mode() { return mode; }, save, app, view, NODES, EDGES, show: () => { hud.begin(run); turn(); }, burn: n => { if (run.strike(n)) { setMode('burn'); hud.struck(); flush(); } } };   // для проверок
