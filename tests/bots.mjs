// Боты: гоняют партии без экрана и показывают, какая манера игры выигрывает.
// node tests/bots.mjs [партий] [мир] [жар] [бот,бот]   сводка побед; без мира все шесть.
//
// Ленивые: still стоит, orbit кружит у свечи, same повторяет один путь, shake мечется.
// novice бежит к ближней тени, видит с задержкой 250 мс, мажет и замечает не каждую беду.
// middle и master прикидывают несколько ходов в воображаемой копии партии (imagine) и берут лучший.
// Отличаются они глубиной, точностью и тем, насколько помнят, кого повторы не достанут.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Run, W, H, CX, CY, SAUCER, SPEED, LOOP, rng } from '../src/sim.js';
import { MATCHES, matchLevel } from '../src/matches.js';
import { BOXES } from '../src/boxes.js';

export const ALL = MATCHES.map(m => m.id);
const START = ALL.slice(0, 6), TAU = Math.PI * 2;

const SKILL = {
  novice: { delay: 15, think: 16, err: 24, blind: 0.3, know: 0, pick: 0 },
  middle: { delay: 11, think: 30, err: 11, blind: 0.1, know: 1, pick: 1, ahead: 64, tries: 3 },
  master: { delay: 7, think: 24, err: 4, blind: 0.02, know: 2, pick: 2, ahead: 96, tries: 6 },
  hunter: { delay: 0, think: 1, err: 0, blind: 0, know: 1, pick: 0 },
};
const LAZY = {
  still: () => [CX, CY - 60],
  orbit: run => { const a = run.t / 60 * 3.4 + run.n; return [CX + Math.cos(a) * 66, CY + Math.sin(a) * 66]; },
  wide: run => { const a = run.t / 60 * 2.4 + run.n * 0.7; return [CX + Math.cos(a) * 100, CY + Math.sin(a) * 110]; },
  same: run => { const a = run.t / LOOP * TAU * 2; return [CX + Math.cos(a) * 110, CY + Math.sin(a) * 150]; },
  shake: run => { const r = rng(run.seed + run.n * 997 + Math.floor(run.t / 24)); return [r() * W, r() * H]; },
};
export const BOTS = [...Object.keys(LAZY), 'novice', 'middle', 'master'];

// Воображаемая копия: можно шагать вперёд, настоящая партия не изменится.
const quiet = () => {}, blank = () => ({ kills: 0, bestFlash: 0, byFoe: {}, byMatch: {}, leakBy: {}, used: {} });
export function imagine(run, unseen) {
  const c = Object.assign(Object.create(Run.prototype), run), twin = new Map();
  c.emit = quiet; c.stats = blank();
  c.flames = run.flames.map(f => { const g = { ...f, mem: { ...f.mem }, clone: f.clone && { ...f.clone }, log: f.log && f.log.slice() }; twin.set(f, g); return g; });
  c.live = twin.get(run.live) || null;
  c.foes = run.foes.map(e => ({ ...e }));
  c.hazards = run.hazards.filter(h => !unseen || !unseen.get(h)).map(h => ({ ...h }));
  c.pools = run.pools.map(p => ({ ...p, by: twin.get(p.by) || null }));
  c.props = run.props.map(p => ({ ...p })); c.booms = [];
  if (run.dust) c.dust = run.dust.map(d => ({ ...d }));
  if (run.boss) c.boss = { ...run.boss, aim: run.boss.aim && { ...run.boss.aim }, threads: run.boss.threads && run.boss.threads.map(h => ({ ...h })) };
  c.pairs = run.pairs.slice(); c.leaked = new Set(run.leaked);
  return c;
}
// Кто дойдёт до свечи, если живую спичку не вести вовсе.
function forecast(run) {
  const c = imagine(run); c.flames = c.flames.filter(f => f !== c.live); c.live = null; c.phase = 'after'; c.candle = 1e6; c.boss = null;
  while (c.t < LOOP - 1) c.step(0, 0);
  return c.leaked;
}

// Где тень будет через dt тиков.
const G = { a: 0, c: 1, s: 0, side: 1, R: 0, p: 0, x: 0, y: 0 };
function peek(run, e, dt) { G.a = e.a; G.c = e.c; G.s = e.s; G.side = e.side; G.R = e.R; G.p = Math.min(1, e.p + dt / e.dur); e.def.move(G, run); return G; }
const pace = (run, f) => SPEED * (f.def.speed || 1) * run.mods.speed;
function lead(run, f, e) {
  let dt = Math.hypot(e.x - f.x, e.y - f.y) / pace(run, f), g = e;
  for (let i = 0; i < 2; i++) { g = peek(run, e, dt); dt = Math.hypot(g.x - f.x, g.y - f.y) / pace(run, f); }
  return [g.x, g.y, dt];
}

class Pilot {
  constructor(run, skill, seed) { this.run = run; this.s = skill; this.r = rng(seed); this.queue = []; this.plan = null; this.off = [0, 0]; this.unseen = new Map(); this.next = 0; this.n = -1; }
  gauss() { return (this.r() + this.r() + this.r() - 1.5) * 1.15; }
  need(e) {
    if (!this.s.know) return 1;
    if (this.s.know === 1) return e.fresh || e.debt ? 1 : 0.2;
    return this.leaks.has(e.sid) || e.sid < 0 ? 1 : 0.04;
  }
  // Цена цели: сколько воска спасёт, делённое на время. Тех, к кому уже не успеть, почти не считаем.
  rate(run, f, e) {
    if (e.shut || e.ghost) return 0.0001;
    const [, , dt] = lead(run, f, e), p = Math.min(1, e.p + dt / e.dur), burn = e.def.armor && !f.def.pierce ? 0.05 : f.burn;
    const kill = e.hp * (1 + run.hard * p * p * (1 - (f.def.keen || 0))) / burn, slack = e.dur * (1 - e.p) - dt - kill * 0.7;
    return this.need(e) * e.bite * (slack < 0 ? 0.25 : 1 + Math.max(0, 1 - slack / 240)) / (dt + kill + 25);
  }
  best(run, f, not) {
    let b = null, bv = 0;
    for (const e of run.foes) { if (e.dead || e.uid === not) continue; const v = this.rate(run, f, e); if (v > bv) { bv = v; b = e; } }
    return b;
  }
  // Планы: функция (партия, копилка) -> куда вести палец. Работают и в игре, и в воображении.
  chase(uid) {
    return (run, m) => {
      const f = run.live; let e = m.uid === undefined ? run.foes.find(x => x.uid === uid) : run.foes.find(x => x.uid === m.uid);
      if (!e || e.dead) { if (!m.at || run.t - m.at > 12) { m.at = run.t; e = this.best(run, f); m.uid = e ? e.uid : -1; } }
      if (!e) return [f.x, f.y];
      if (!m.to || run.t - m.seen > 5 || m.who !== e.uid) { m.to = lead(run, f, e); m.seen = run.t; m.who = e.uid; m.ex = e.x; m.ey = e.y; }
      return [m.to[0] + (e.x - m.ex) * 0.5, m.to[1] + (e.y - m.ey) * 0.5];
    };
  }
  point(x, y, then) { return (run, m) => { const f = run.live; if (m.done || Math.hypot(f.x - x, f.y - y) < 6) { m.done = true; return then ? then(run, m) : [x, y]; } return [x, y]; }; }
  meet(g, at) { return (run, m) => { if (run.t > at + 4) return this.chase(-1)(run, m); const i = Math.min(LOOP - 1, Math.max(at, run.t)) * 2; return [g.path[i], g.path[i + 1]]; }; }
  circle(uid, R) {
    return (run, m) => {
      const f = run.live, e = run.foes.find(x => x.uid === uid);
      if (e) { m.x = e.x; m.y = e.y; } if (m.x === undefined || (m.a0 !== undefined && m.a - m.a0 > TAU * 1.12)) return this.chase(-1)(run, m);
      if (m.a === undefined) { if (Math.hypot(f.x - m.x, f.y - m.y) > R + 14) return [m.x, m.y]; m.a = m.a0 = Math.atan2(f.y - m.y, f.x - m.x); }
      m.a += pace(run, f) / R * 0.92;
      return [m.x + Math.cos(m.a) * R, m.y + Math.sin(m.a) * R];
    };
  }
  sweep(uid) {
    return (run, m) => {
      const f = run.live, e = run.foes.find(x => x.uid === uid) || this.best(run, f);
      if (!e) return [f.x, f.y];
      if (m.far && Math.hypot(f.x - m.far[0], f.y - m.far[1]) > 8) return m.far;
      const [x, y] = lead(run, f, e), d = Math.hypot(x - f.x, y - f.y) || 1;
      m.far = d < 26 ? [Math.max(8, Math.min(W - 8, x + (x - f.x) / d * 58)), Math.max(8, Math.min(H - 8, y + (y - f.y) / d * 58))] : null;
      return m.far || [x, y];
    };
  }
  options() {
    const run = this.run, f = run.live, out = [], id = f.type;
    const top = run.foes.filter(e => !e.dead).map(e => [this.rate(run, f, e), e]).sort((a, b) => b[0] - a[0]).slice(0, this.s.tries);
    for (const [, e] of top) out.push(this.chase(e.uid));
    if (!top.length) out.push(this.chase(-1));
    out.push(this.point(f.x, f.y));
    const lead1 = top[0] && top[0][1], lead2 = top[1] && top[1][1];
    if (lead1) {
      if (id === 'lasso' || this.s.tries > 5) for (const R of id === 'lasso' ? [34, 52, 74] : [40]) out.push(this.circle(lead1.uid, R));
      if (id === 'comet' || id === 'long' || id === 'sulfur' || id === 'bolt') { out.push(this.sweep(lead1.uid)); if (lead2) out.push(this.sweep(lead2.uid)); }
      if (f.clone) for (const [, e] of top.slice(0, 3)) { const uid = e.uid; out.push((r, m) => { const g = r.foes.find(x => x.uid === uid); return g ? [W - g.x, H - g.y] : this.chase(-1)(r, m); }); }
      const [x, y] = lead(run, f, lead1); out.push(this.point((x + CX) / 2, (y + CY) / 2, this.chase(lead1.uid)));
    }
    // Встречи с прошлыми спичками там, где рядом будут нужные тени.
    const spots = [];
    for (const dt of [14, 28, 44, 62]) {
      const t = run.t + dt; if (t >= LOOP - 2) break;
      const at = run.foes.map(e => { const g = peek(run, e, dt); return [g.x, g.y, this.need(e) * e.bite * Math.min(1, 45 / (e.hp * (1 + run.hard * g.p * g.p)))]; });
      for (const g of run.flames) {
        if (g === f || t >= g.len) continue;
        const x = g.path[t * 2], y = g.path[t * 2 + 1];
        if (Math.hypot(x - f.x, y - f.y) > pace(run, f) * dt || Math.hypot(x - CX, y - CY) < SAUCER || (!g.ripe && dt < 40)) continue;
        let v = 0; for (const a of at) if (Math.hypot(a[0] - x, a[1] - y) < 66) v += a[2];
        const b = run.boss; if (b && !b.dead && Math.hypot(b.x - x, b.y - y) < 80) v += 1.5;
        for (const p of run.props) if (p.kind === 'burner' && !p.on && Math.hypot(p.x - x, p.y - y) < 80) v += 0.8;
        if (v > 0.3) spots.push([v * (0.4 + 0.6 * Math.min(1, g.ripe + dt / 210)) / (dt + 20), g, t]);
      }
    }
    spots.sort((a, b) => b[0] - a[0]);
    for (const [, g, t] of spots.slice(0, this.s.tries > 5 ? 3 : 2)) out.push(this.meet(g, t));
    const b = run.boss;
    if (b && !b.dead) out.push((r, m) => { const q = r.boss; if (q && !q.dead && q.threads && !q.on) { const h = q.threads.find(x => x.hp > 0); if (h) return [h.x, h.y0 + 50]; } return q && !q.dead ? (q.aim && !q.on && Math.hypot(r.live.x - q.aim.x, r.live.y - q.aim.y) < q.aim.r + 22 ? [q.aim.x + (r.live.x >= q.aim.x ? 1 : -1) * (q.aim.r + 26), q.aim.y] : [q.x, q.y]) : this.chase(-1)(r, m); });
    const close = h => (h.kind === 'draft' ? Math.abs(h.y - f.y) < h.r + 40 : h.kind === 'wave' ? Math.abs(h.y - f.y) < h.r + 30 && Math.abs(h.x - f.x) < 170 : Math.hypot(h.x - f.x, h.y - f.y) < h.r + 110);
    if (run.hazards.some(h => !this.unseen.get(h) && close(h)) || (b && b.aim && Math.hypot(b.aim.x - f.x, b.aim.y - f.y) < 140) || run.warm < 0.4) {
      out.push(this.point(CX, CY)); for (const [dx, dy] of [[70, 0], [-70, 0], [0, 80], [0, -80]]) out.push(this.point(Math.max(10, Math.min(W - 10, f.x + dx)), Math.max(10, Math.min(H - 10, f.y + dy)), this.chase(-1)));
    }
    if (id === 'storm' || id === 'phoenix') for (const h of run.hazards) if (h.kind !== 'draft' && Math.hypot(h.x - f.x, h.y - f.y) < 160) { out.push(this.point(h.x, h.y, this.chase(-1))); break; }
    return out;
  }
  worth(c, was) {
    let v = (c.candle - was.candle) * 10, near = 1e9;
    for (const e of c.foes) {
      const w = this.need(e) * e.bite;
      v -= w * (0.25 + 0.75 * Math.max(0, e.hp) / e.max) * (2 + 5 * e.p);
      if (w > 0.5) near = Math.min(near, Math.hypot(e.x - c.live.x, e.y - c.live.y));
    }
    if (near < 1e9) v -= near / SPEED / 60;
    if (!c.live.on && c.live.why !== 'burnt') v -= 6 + 16 * (LOOP - c.t) / LOOP;
    if (c.warm !== undefined && c.warm < 0.35) v -= (0.35 - c.warm) * 12;
    if (was.boss && !was.boss.dead) v += (was.boss.hp - (c.boss ? c.boss.hp : 0)) / was.boss.max * 34 + (c.phase === 'won' ? 60 : 0);
    if (c.phase === 'lost') v -= 100;
    return v;
  }
  think() {
    const run = this.run, H = Math.min(this.s.ahead, LOOP - 2 - run.t);
    let best = null, bv = -1e9;
    for (const plan of this.options()) {
      const c = imagine(run, this.unseen), m = {};
      for (let k = 0; k < H && (c.phase === 'burn' || c.phase === 'after'); k++) { const a = c.live.on ? plan(c, m) : [0, 0]; c.step(a[0], a[1]); }
      const v = this.worth(c, run) + this.r() * 0.02;
      if (v > bv) { bv = v; best = plan; }
    }
    return best;
  }
  // Новичок: к ближней тени, без упреждения, от бед шарахается, если заметил.
  naive() {
    const run = this.run, f = run.live;
    let b = null, bs = 1e9;
    for (const e of run.foes) { const s = Math.hypot(e.x - f.x, e.y - f.y) + (1 - e.p) * 150; if (s < bs) { bs = s; b = e; } }
    for (const h of run.hazards) {
      if (this.unseen.get(h)) continue;
      const band = h.kind === 'draft' || h.kind === 'wave', d = band ? Math.abs(f.y - h.y) : Math.hypot(f.x - h.x, f.y - h.y);
      if (d < h.r + 26 && (!band || h.kind === 'draft' || Math.abs(f.x - h.x) < 90)) { const s = f.y >= h.y ? 1 : -1; return () => (band ? [f.x, h.y + s * (h.r + 60)] : [f.x + (f.x - h.x || 1) / (d || 1) * 80, f.y + (f.y - h.y) / (d || 1) * 80]); }
    }
    const q = run.boss;
    if (q && !q.dead && q.on && this.r() < 0.5) return r => (r.boss ? [r.boss.x, r.boss.y] : [CX, CY - 90]);
    if (!b) return () => [CX, CY - 100];
    const uid = b.uid; return r => { const e = r.foes.find(x => x.uid === uid); return e ? [e.x, e.y] : [r.live.x, r.live.y]; };
  }
  aim() {
    const run = this.run, s = this.s;
    if (this.n !== run.n) { this.n = run.n; this.queue = []; this.plan = null; this.mem = {}; this.next = 0; this.unseen = new Map(); if (s.know === 2) this.leaks = forecast(run); }
    for (const h of run.hazards) if (!this.unseen.has(h)) { this.unseen.set(h, this.r() < s.blind); this.next = Math.min(this.next, run.t + 2); }
    if (run.t >= this.next) {
      this.next = run.t + s.think;
      this.queue.push({ t: run.t + s.delay, plan: s.ahead ? this.think() : this.naive(), off: [this.gauss() * s.err, this.gauss() * s.err] });
    }
    while (this.queue.length && this.queue[0].t <= run.t) { const q = this.queue.shift(); this.plan = q.plan; this.off = q.off; this.mem = {}; }
    if (!this.plan) return [run.live.x, run.live.y];
    const [x, y] = this.plan(run, this.mem);
    return [x + this.off[0], y + this.off[1]];
  }
}

// Какую спичку взять. Новичок наугад, середняк любит одинаковые, мастер ещё и связки.
export const LINKS = [['cold', 'fat'], ['magnet', 'banger'], ['twin', 'plain'], ['sulfur', 'banger'], ['mirror', 'twin'], ['lasso', 'magnet'], ['long', 'cold'], ['needle', 'cold'], ['beacon', 'lantern'], ['bolt', 'cold'], ['stub', 'slow'], ['ember', 'magnet']];
function pick(run, level, r) {
  let best = run.offer[0], bv = -1;
  for (const id of run.offer) {
    const same = matchLevel(run.flames, id), linked = LINKS.some(l => l.includes(id) && run.flames.some(f => f.type !== id && l.includes(f.type)));
    const v = r() * [1, 0.8, 0.4][level] + (level ? Math.min(4, same) * 0.25 : 0) + (level > 1 && linked ? 0.3 : 0);
    if (v > bv) { bv = v; best = id; }
  }
  return best;
}

// Пустышка: спичка без огня. С ней сравниваем вклад остальных.
const DUD = { id: 'dud', burn: 0, trail: 0, flash: 0 };
function strike(run, id) {
  if (id !== 'dud') return run.strike(id);
  run.strike('plain'); run.live.type = 'dud'; run.live.def = DUD;
  for (const f of run.flames) run.rewind(f);
}

// Сыграть партию. force: { номер петли: id спички }, tweak(run) правит партию до начала.
export function play(bot, opt, { force, tweak } = {}) {
  const run = new Run(opt), r = rng(opt.seed + 5), lazy = LAZY[bot], pilot = lazy ? null : new Pilot(run, SKILL[bot], opt.seed * 31 + 7);
  if (tweak) tweak(run);
  for (let guard = 0; run.phase !== 'won' && run.phase !== 'lost' && guard < LOOP * 60; guard++) {
    if (run.phase === 'choose') strike(run, (force && force[run.n]) || pick(run, lazy ? 0 : pilot.s.pick, r));
    const a = !run.live || !run.live.on ? [0, 0] : lazy ? lazy(run) : pilot.aim();
    run.step(a[0], a[1]); run.events.length = 0;
  }
  return run;
}

// Одна работа для потока: { bot, box, heat, seed, pool, mods, endless, force, noBoss, world, hp } -> числа.
export function job(o) {
  if (o.world) Object.assign(BOXES.find(b => b.id === o.box), o.world);      // проба других чисел мира
  const run = play(o.bot, { box: o.box, heat: o.heat || 0, seed: o.seed, pool: o.pool || ALL, mods: { speed: 1.08, ...o.mods }, endless: o.endless, heats: o.heats },
    { force: o.force, tweak(run) {
      if (o.hp) run.bossHp = () => ({ hp: o.hp, max: o.hp });
      if (o.noBoss) { run.bossAt = 99; run.candle = run.candleMax = 1e6; run.loops = o.loops || 12; }
    } });
  const s = run.stats;
  return { won: run.phase === 'won' ? 1 : 0, n: run.n + 1, left: run.left || 0, wax: run.candle, lostWax: run.candleMax - run.candle, score: run.score, flash: s.flashes, live: s.liveFlashes, bright: s.bright, outs: s.outs, kills: s.kills, leaks: s.leaks, clean: s.perfect, byFoe: s.byFoe, leakBy: s.leakBy, boss: run.boss ? run.boss.hp / run.boss.max : run.phase === 'won' ? 0 : 1, rule: s.rule, lvl: s.maxLvl, bit: s.bit, why: run.flames.map(f => f.why || '') };
}
export async function bench(jobs, threads = Math.max(2, Math.min(6, availableParallelism() >> 1))) {
  const out = new Array(jobs.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(threads, jobs.length) }, () => new Promise((ok, bad) => {
    const w = new Worker(new URL(import.meta.url)), give = () => { if (next < jobs.length) { const i = next++; w.postMessage([i, jobs[i]]); } else { w.terminate(); ok(); } };
    w.on('message', ([i, res]) => { out[i] = res; give(); }); w.on('error', bad); give();
  })));
  return out;
}
if (!isMainThread) parentPort.on('message', ([i, o]) => parentPort.postMessage([i, job(o)]));

export const mean = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0) / (a.length || 1);
if (isMainThread && process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const [, , n = '40', world = '', heat = '0', who = ''] = process.argv, N = +n, bots = who ? who.split(',') : BOTS;
  const boxes = world ? world.split(',') : ['kitchen', 'attic', 'forest', 'sea', 'theatre', 'blizzard'], jobs = [];
  for (const box of boxes) for (const bot of bots) for (let s = 1; s <= N; s++) jobs.push({ bot, box, heat: +heat, seed: s * 7919, pool: bot === 'novice' ? START : ALL });
  const t0 = performance.now(), res = await bench(jobs);
  for (const box of boxes) for (const bot of bots) {
    const a = res.filter((_, i) => jobs[i].box === box && jobs[i].bot === bot);
    console.log(box.padEnd(9), bot.padEnd(7), 'побед', (mean(a, x => x.won) * 100).toFixed(0).padStart(3) + '%', 'петель', mean(a, x => x.n).toFixed(1).padStart(4), 'осталось', mean(a.filter(x => x.won), x => x.left).toFixed(1),
      'воска', mean(a, x => x.wax).toFixed(1), 'гасла', mean(a, x => x.outs).toFixed(1), 'вспышек/петля', mean(a, x => x.live / x.n).toFixed(1), 'всего', mean(a, x => x.flash).toFixed(0), 'чистых', mean(a, x => x.clean).toFixed(1), 'босс', mean(a, x => x.boss).toFixed(2));
  }
  console.log(((performance.now() - t0) / 1000).toFixed(1) + ' с');
}
