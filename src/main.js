// Коробок: одна спичка, и небо играет песню.
import { Sky, W, RULES } from './sky.js';
import { Stage } from './draw.js';
import { Hand, reach } from './hand.js';
import { Sound, BAND } from './sound.js';
import { Hud } from './hud.js';
import { city, CITIES } from './cities.js';
import { parse, piece } from './melody.js';
import { SONGS } from './songs.js';
import { BEASTS } from './beasts.js';
import { load, store } from './save.js';
import { album } from './album.js';
import { share } from './share.js';
import { speak, tr } from './i18n.js';
import * as Tour from './tour.js';

const $ = id => document.getElementById(id), save = load(); let lang = speak(save.set.lang);
document.title = tr('title');
await document.fonts?.load('900 40px Sofia', 'КОРОБОК ONE').catch(() => {});
const stage = new Stage($('stage'), tr('box')), sound = new Sound(); sound.volume(save.set.music, save.set.sfx);
if (!stage.gl) { $('screen').className = 'open lose'; $('screen').textContent = tr('nogl'); throw Error('нет WebGL2'); }

let run, sky, song, mode = 'title', clock = 0, bump = 0, gifts = [], ring = null, last = 0, fin = 0, hintAt = 0;
const buzz = n => { if (save.set.buzz) navigator.vibrate?.(n); };
const hud = new Hud(stage, { pause: () => pause(), resume: () => resume(), restart: () => run.day ? home() : fresh(), home: () => home(), tour: n => { save.tour = n; save.run = null; home(); }, day: () => day(), album: () => { mode = 'album'; album(hud, save, { close: () => home(), listen: id => { sound.wake(); const s = SONGS[id]; sound.tune(parse(s).notes, s.bpm, { level: 4, vol: .6, bar: s.bar }); } }); }, share: data => { tick(0); return share(stage, data); },
  take: id => { sound.wake(); sound.fx('strike', { gain: .5 }); Tour.take(run, id); if (!save.beasts.includes(id)) save.beasts.push(id); store(save); if (run.last) cards(); else go(); }, set: (k, v) => { save.set[k] = v; store(save); sound.volume(save.set.music, save.set.sfx); }, more: () => cards(), lang: l => { save.set.lang = l; store(save); location.reload(); } });
const hand = new Hand($('stage'), stage, {
  ready: () => (mode === 'title' || mode === 'play') && sky.phase === 'play' && (sky.box > 0 || sky.puffs > 0),
  wind: () => mode === 'play' && (run.stop > 0 || save.runs > 0),
  strike() { if (sky.box < 1) return false; sound.wake(); sound.fx('strike', { gain: .9, rate: .95 + Math.random() * .1 }); buzz(12); const [x, y] = hand.rest; stage.spray(x, y - 10, 26, 210, [1.6, 1, .45]); if (mode === 'title') { mode = 'play'; hud.close(); sound.hush(); } if (hud.key === 'swipe') hud.hint(null); return true; },
  drop() {}, 
  throw(x, y, x0, y0) { sound.wake(); if (!sky.throw(x, y)) return; hand.toss(x, y, x0, y0, sky.flights.at(-1).dur); sound.fx('whoosh', { gain: .5 }); },
  puff(x, y, dx, dy) { sound.wake(); if (!sky.puff(x, y, dx, dy)) return; sound.fx('wind', { gain: .7 }); if (hud.key === 'blow') hud.hint(null); save.seen.wind = 1; const l = Math.hypot(dx, dy); for (let i = 0; i < 26; i++) stage.mote(stage.x0 + x + (Math.random() - .3) * dx, stage.y0 + y + (Math.random() - .5) * 90, dx / l * (180 + Math.random() * 200), dy / l * (180 + Math.random() * 200), 1.7, .6, [.6, .75, .95], { g: 0, drag: 2.4 }); },
});

const inset = () => { const s = getComputedStyle(document.documentElement); return [parseFloat(s.getPropertyValue('--top')) || 0, parseFloat(s.getPropertyValue('--bottom')) || 0]; };
function fit() { const [a, b] = inset(); stage.resize(innerWidth, innerHeight, devicePixelRatio || 1, a, b); hud.resize(); document.documentElement.style.setProperty('--shore', stage.shore * stage.k + 'px'); }

// Новая песня: небо, город, гирлянда, звуки.
function play() {
  hud.close(); song = SONGS[name()]; const notes = piece(song, run.day ? 999 : Tour.want(run));
  if (!run.day) save.run = run; store(save); sound.hush(); sky = new Sky({ notes, bpm: song.bpm, herd: Tour.herd(run), box: run.box, H: stage.H, seed: run.seed + run.stop * 101, mods: run.mods, gift: run.day ? Infinity : Tour.gift(run) }); sky.bar = song.bar; $('hud').classList.toggle('day', !!run.day);
  if (stage.at !== song.city) stage.city(city(stage.at = song.city)); stage.on = 0; hud.song(notes); hud.chain(0); sound.prep(Tour.herd(run), parse(song).notes); hintAt = clock;
  if (run.stop === 1 && !save.seen.wind) hud.hint('blow');
  if (run.stop === 2 && !save.seen.gold) hud.hint('gold');
}
const name = () => run.songs[run.stop % run.songs.length];
function go() { play(); mode = 'play'; hud.place(CITIES[song.city].name, song.name); }
function cards() { const l = run.last; l.offers ||= Tour.offers(run, save.notes, save.beasts); store(save); hud.win({ ...l, name: SONGS[l.id].name, place: CITIES[SONGS[l.id].city].name, fresh: id => Tour.OPEN[id] > 0 && !save.beasts.includes(id), stop: run.stop - 1, stops: Tour.STOPS }); }
function begin() { save.runs++; save.tour = Math.max(0, Math.min(save.heat, Tour.HEAT.length - 1, save.tour)); run = Tour.begin(Date.now() % 1e9, save.runs === 1, save.tour); }
function fresh() { begin(); go(); }
// Заставка: незаконченные гастроли ждут там же, где их оставили.
function home() {
  run = save.run; if (!(run?.stop >= 0 && run.songs?.length && run.songs.every(k => SONGS[k]) && run.herd.every(k => BEASTS[k]))) begin();
  play(); if (run.last && SONGS[run.last.id]) { mode = 'won'; cards(); } else { mode = 'title'; hud.title({ far: save.far, stop: run.stop, stops: Tour.STOPS, more: Object.keys(save.songs).length > 0, day: save.daily.day !== Tour.today(), heat: Math.min(save.heat, Tour.HEAT.length - 1), tour: run.heat || 0 }); }
}
// Песня дня: одна попытка в день, потом до завтра виден её итог.
function day() { if (save.daily.day === Tour.today()) return dayEnd(); run = Tour.daily(Tour.today()); go(); hud.hint('day'); setTimeout(() => hud.key === 'day' && hud.hint(null), 4500); }
function dayEnd() { mode = 'lost'; const s = SONGS[Tour.daily(save.daily.day).songs[0]]; hud.day({ ...save.daily, name: s.name, place: CITIES[s.city].name }); }
function pause() { if (mode !== 'play' && mode !== 'title') return; mode = 'pause'; hud.pause(save.set, lang); }
function resume() { hud.close(); mode = 'play'; sound.wake(); }

function links(got) {
  const l = [], a = sky.lamps.filter(o => !o.state && o.y < sky.H && o.x > -20 && o.x < W + 20), k = sky.mods.R || 1;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j], dx = p.x - q.x, dy = p.y - q.y; if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue; const R = Math.max(BEASTS[p.kind].R * p.size * k + q.r * .7, BEASTS[q.kind].R * q.size * k + p.r * .7), d = Math.hypot(dx, dy); if (d < R + 12 && d > 20) l.push({ a: p, b: q, k: Math.min(1, (R + 12 - d) / 14), hot: got && got.has(p) && got.has(q) }); }
  return l;
}
function burst(o, big = 1) { const b = BEASTS[o.kind], look = stage.look(o), R = b.R * o.size * (sky.mods.R || 1), x = stage.x0 + o.x, y = stage.y0 + o.y; stage.boom(o.x, o.y, R * 1.5 * big, { a: look.a, b: look.b, kind: o.kind === 'jelly' ? 2 : o.kind === 'star' ? 3 : look.row >= 0 ? 1 : 0, row: Math.max(0, look.row), hold: b.hold }); stage.spray(x, y, 8, R * 4, look.b); stage.mote(x, y, 6, -6, R * .8, 2.6, [.42, .32, .45], { kind: 2, g: -3, drag: .5, a: .26, seed: Math.random(), rot: Math.random() * 6 }); }
const pan = x => Math.max(-.8, Math.min(.8, (x / W - .5) * 1.4));

function events() {
  for (const e of sky.ev) {
    if (e.type === 'pop') { burst(e.o); stage.shake = Math.min(5, stage.shake + 1.1); sound.pop(e, sky, pan(e.o.x)); if (e.o.id % 2) buzz(6); if (sky.phase !== 'won' || !e.fill) hud.chain(run.day ? sky.total : e.chain, sky.box < RULES.full ? (e.chain % sky.gift || sky.gift) / sky.gift : 0); if (BAND.includes(e.chain)) hud.join(BAND.indexOf(e.chain)); stage.on = Math.min(1, sky.n / (run.day ? 60 : sky.notes.length)); save.notes++; }
    else if (e.type === 'flare') { stage.spray(stage.x0 + e.x, stage.y0 + e.y, 24, 200, [1.6, 1, .45]); stage.shake = 3; sound.fx('boom1', { gain: .35, rate: 1.4, pan: pan(e.x) }); }
    else if (e.type === 'lit') sound.fx('fuse', { gain: .25, pan: pan(e.o.x) });
    else if (e.type === 'gift') { save.seen.gold ||= run.stop > 1; if (hud.key === 'gold') hud.hint(null); gifts.push({ x: stage.x0 + e.x, y: stage.y0 + e.y, t: 0 }); sound.voice('star', 84, sound.now + .05, .3); sound.voice('star', 91, sound.now + .13, .3); }
    else if (e.type === 'miss') { sound.fx('tap', { gain: .5 }); }
    else if (e.type === 'end') { save.best = Math.max(save.best, e.chain); run.best = Math.max(run.best, e.chain); if (e.chain >= 12) sound.fx('cheer', { gain: Math.min(.9, e.chain / 40) }); setTimeout(() => { if (!sky.chain) hud.chain(run.day ? sky.total : 0); }, 900); if (!save.seen.goal && sky.phase === 'play') { save.seen.goal = 1; hud.hint('goal'); setTimeout(() => hud.key === 'goal' && hud.hint(null), 5200); } }
    else if (e.type === 'won') { mode = 'finale'; fin = 0; hud.hint(null); sound.finale(sky.notes.at(-1), sound.time(e.at, sky.t)); stage.on = 1; }
    else if (e.type === 'lost') { mode = 'over'; fin = 0; }
  }
  sky.ev.length = 0;
}
// Победа: догорает всё, что осталось в небе, потом карточки. Поражение: короткая тишина.
function ending(dt) {
  const was = fin; fin += dt;
  if (mode === 'over') { if (was < 1.1 && fin >= 1.1) { mode = 'lost'; if (run.day) { const d = save.daily; d.streak = d.day === run.day - 1 ? d.streak + 1 : 1; d.day = run.day; d.score = sky.total; d.top = Math.max(d.top, d.score); store(save); return dayEnd(); } save.run = null; store(save); hud.lose({ left: sky.notes.length - sky.n, name: song.name, far: run.stop, top: save.far, prize: Tour.prize(save.notes, save.beasts) }); } return; }
  if (fin < 3.4 && (was / .11 | 0) !== (fin / .11 | 0)) { const o = sky.lamps.find(q => !q.state && q.y < sky.H); if (o) { sky.lamps.splice(sky.lamps.indexOf(o), 1); burst(o, 1.2); } else burst({ kind: 'lamp', size: 1.5 + Math.random(), v: Math.random() * 4 | 0, x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * sky.H * .7, g: { dir: 1 }, id: 1 }, 1.2); sound.fx('boom' + (Math.random() * 3 | 0), { gain: .28, rate: .8 + Math.random() * .5, pan: Math.random() - .5 }); stage.shake = 2.5; }
  if (was < 3.1 && fin >= 3.1) {
    mode = 'won'; const id = name(), rec = save.songs[id] || (save.songs[id] = { done: 0, one: 0 }), one = sky.thrown === 1; rec.done++; rec.min = Math.min(rec.min || 99, sky.thrown); if (one) rec.one++; run.best = Math.max(run.best, sky.best); save.best = Math.max(save.best, sky.best); hud.chain(0);
    Tour.next(run, sky.box, { id, one, used: sky.thrown, chain: sky.best }); save.far = Math.max(save.far, run.stop); const up = run.stop === Tour.STOPS && (run.heat || 0) >= save.heat && save.heat < Tour.HEAT.length - 1; if (run.stop === Tour.STOPS) save.wins++; if (up) save.tour = ++save.heat; store(save);
    if (run.stop === Tour.STOPS) hud.gala({ chain: run.best, far: run.stop, heat: up && save.heat }); else cards();
    sound.tune(parse(song).notes, song.bpm, { level: 4, vol: .42, bar: song.bar, delay: .9 });
  }
}

function tick(dt) {
  clock += dt;
  if (mode !== 'pause') {
    hand.step(dt); let left = dt; while (left > 1e-6) { const d = Math.min(1 / 60, left); sky.step(d); left -= d; }
    events(); if (mode === 'finale' || mode === 'over') ending(dt);
    if (mode === 'won' && Math.random() < dt * 1.6) burst({ kind: 'lamp', size: 1.2 + Math.random(), v: Math.random() * 4 | 0, x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * sky.H * .5, g: { dir: 1 }, id: 1 });
    for (const g of gifts) { g.t += dt * 1.5; const k = Math.min(1, g.t) ** 2, [x, y] = hand.rest; stage.mote(g.x + (x - g.x) * k, g.y + (y + 10 - g.y) * k - 80 * Math.sin(k * Math.PI), 0, 0, 3.4, .5, [1.5, 1.1, .5], { g: 0 }); if (g.t >= 1) { g.dead = true; bump = 1; sound.fx('tap', { gain: .6 }); hud.float('+1', x * stage.k, (y - 26) * stage.k); } }
    gifts = gifts.filter(g => !g.dead); bump *= Math.exp(-dt * 8);
  }
  const v = hand.view; ring = v.aim ? reach(sky, v.aim.x, v.aim.y) : null;
  const a = $('aim'); if (v.aim) { a.style.transform = `translate(${v.aim.X * stage.k}px,${v.aim.Y * stage.k}px)`; a.textContent = ring.got.size || ''; a.hidden = false; } else a.hidden = true;
  if ((mode === 'title' || mode === 'play' && !sky.thrown && clock - hintAt > 3.5 && run.stop === 0) && !v.match) hud.hint('swipe');
  const burning = sky.chain > 0 || sky.lit.length > 0;
  hud.garland(sky.n, clock, dt, burning); hud.puffs(hand.on.wind() && sky.phase === 'play' ? sky.puffs : 0);
  stage.frame({ sky, links: mode === 'finale' || mode === 'won' ? [] : links(ring?.got), box: mode === 'won' ? null : { n: sky.box - gifts.length - (v.match?.hand && v.match.lit ? 1 : 0), bump }, match: v.match, aim: v.aim, dark: burning || mode === 'finale' || mode === 'won' ? 1 : v.aim ? .35 : 0 }, dt);
}

fit(); home(); addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) { store(save); pause(); } });
for (const e of ['touchend', 'pointerup', 'click']) addEventListener(e, () => sound.wake(), { passive: true });
$('stage').addEventListener('webglcontextrestored', () => location.reload()); $('stage').addEventListener('webglcontextlost', e => e.preventDefault());
const app = window.korobok = { auto: true, stage, sound, hand, hud, save, tick, play, get sky() { return sky; }, get run() { return run; }, get mode() { return mode; }, set mode(m) { mode = m; } };
const loop = now => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (app.auto) tick(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
