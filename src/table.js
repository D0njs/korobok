// ЯДРО «Коробка». Стол, спички на рёбрах треугольной сетки и цепная реакция. Без экрана: один и тот же расклад горит всегда одинаково.
//
// Партия: tables столов. На столе темно (goal). Игрок кладёт спички из руки на рёбра и касается огнём одного узла: strike(node).
// Огонь бежит по спичкам от узла к узлу. Каждая загоревшаяся прибавляет единицу к счёту (count) и даёт жар × счёт света.
// Набрал goal за strikes чирков: стол твой, выбирай награду (offer). Не набрал: ночь победила.
//
// ПОЛЯ ДЛЯ ЭКРАНА
//   phase   lay (выкладываем) | burn (горит, зови step() 60 раз в секунду) | pick (награда) | won | lost
//   sticks  спички на столе { uid, type, e ребро, state: lay | wait (студёная ждёт) | burn | ash | ember (тлеет), k 0..1 сколько прошло пламя, from узел, откуда оно идёт,
//           two 0..1 встречное пламя с другого конца, dur, lvl, x, y, ang }. Середина и угол берутся из EDGES[e]; пламя сейчас в flameAt(s).
//   hand    спички в руке { uid, type, lvl }, pile сколько осталось в коробке, own все спички партии
//   shadows тени в клетках { uid, kind, cell, hp, max, dead }, props { kind, node | cell | edge ... }, boss { kind, node }
//   count счёт, gain свет за этот чирк, light свет за стол, goal цель, day = light / goal, strikes, shakes, n номер стола, tables
// СОБЫТИЯ (events, экран их читает и очищает): lay, lift, shake, deal { uids }, strike { node }, light { uid, type, count, pts, x, y } спичка загорелась,
//   end { uid, type } догорела, flash { x, y } два пламени встретились, window { cell, x, y } закрыта клетка, boom { x, y, r }, zap { x, y, x2, y2 }, spark { x, y, x2, y2 },
//   plus { x, y, n, why } прибавка к счёту, hit / dead { uid, kind, x, y, pts }, hiss { node } огонь погас в луже, draw { uid, e } спичка сама легла на стол,
//   back { uid } вернулась в руку, move { uid, cell }, eat { uid, by }, bank { gain, day } чирк окончен, dawn стол побеждён, table новый стол, won, lost.
import { MATCHES, LABELS } from './matches.js';
import { BOXES, FOES, layTable, RULES } from './boxes.js';

export const W = 360, H = 500, L = 84, TPS = 60;
const ROW = L * Math.sqrt(3) / 2, X0 = 12, Y0 = 32, ROWS = 7;

// ——— сетка: 32 узла, 73 ребра, 36+6 клеток ———
export const NODES = [], EDGES = [], CELLS = [];
const key = (r, c) => { let i = 0; for (let q = 0; q < r; q++) i += q % 2 ? 4 : 5; return i + c; };
for (let r = 0; r < ROWS; r++) for (let c = 0; c < (r % 2 ? 4 : 5); c++) NODES.push({ id: NODES.length, r, c, x: X0 + c * L + (r % 2 ? L / 2 : 0), y: Y0 + r * ROW, out: [] });
const byPair = new Map();
function edge(a, b) {
  const p = NODES[a], q = NODES[b], e = { id: EDGES.length, a, b, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, ang: Math.atan2(q.y - p.y, q.x - p.x), cells: [] };
  EDGES.push(e); p.out.push(e.id); q.out.push(e.id); byPair.set(a * 64 + b, e.id); byPair.set(b * 64 + a, e.id);
}
for (let r = 0; r < ROWS; r++) {
  const n = r % 2 ? 4 : 5;
  for (let c = 0; c + 1 < n; c++) edge(key(r, c), key(r, c + 1));
  if (r + 1 < ROWS) for (let c = 0; c < n; c++) for (const d of r % 2 ? [0, 1] : [-1, 0]) { const k = c + d; if (k >= 0 && k < (r % 2 ? 5 : 4)) edge(key(r, c), key(r + 1, k)); }
}
for (const e of EDGES) for (const o of NODES) {
  const f = byPair.get(e.a * 64 + o.id), g = byPair.get(e.b * 64 + o.id);
  if (f === undefined || g === undefined || e.id > f || e.id > g) continue;
  const c = { id: CELLS.length, edges: [e.id, f, g], nodes: [e.a, e.b, o.id], x: (NODES[e.a].x + NODES[e.b].x + o.x) / 3, y: (NODES[e.a].y + NODES[e.b].y + o.y) / 3, near: [] };
  c.up = c.nodes.filter(n => NODES[n].y < c.y).length === 1; CELLS.push(c); for (const i of c.edges) EDGES[i].cells.push(c.id);
}
for (const e of EDGES) if (e.cells.length === 2) { CELLS[e.cells[0]].near.push(e.cells[1]); CELLS[e.cells[1]].near.push(e.cells[0]); }
export const edgeOf = (a, b) => byPair.get(a * 64 + b);
export const other = (e, n) => (EDGES[e].a === n ? EDGES[e].b : EDGES[e].a);
export const defOf = id => MATCHES.find(m => m.id === id);
const val = (v, l) => (typeof v === 'function' ? v(l) : v);

// Где сейчас пламя спички.
export function flameAt(s, two = false) {
  const p = NODES[two ? other(s.e, s.from) : s.from], q = NODES[two ? s.from : other(s.e, s.from)], k = two ? s.two : s.k;
  return [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k];
}

export class Run {
  constructor(opt = {}) {
    this.seed = (opt.seed ?? 1) >>> 0; this.rs = this.seed || 1;
    this.box = BOXES.find(b => b.id === opt.box) || BOXES[0];
    this.heat = opt.heat || 0; this.endless = !!opt.endless; this.pool = opt.pool && opt.pool.length ? opt.pool : MATCHES.map(m => m.id);
    this.tables = 8; this.handMax = 7; this.uid = 1;
    this.labels = opt.label ? [opt.label] : [];
    this.own = []; for (let i = 0; i < 14; i++) this.give('plain', true);
    this.score = 0; this.n = -1; this.best = 0;
    this.stats = { lit: 0, windows: 0, flashes: 0, dead: 0, strikes: 0, bestCount: 0, bestGain: 0, gold: 0, byMatch: {}, byFoe: {}, saved: 0 };
    this.events = [];
    this.nextTable();
  }
  // Случайность хранится числом: партию можно закрыть и продолжить с того же места.
  rnd() { this.rs = (this.rs + 0x6D2B79F5) | 0; let t = Math.imul(this.rs ^ this.rs >>> 15, 1 | this.rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  int(n) { return Math.floor(this.rnd() * n); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  emit(type, x, y, d) { this.events.push({ type, x, y, ...d }); }
  has(id) { return this.labels.includes(id); }
  hook(name, ...a) { for (const id of this.labels) { const l = LABELS.find(q => q.id === id); if (l && l[name]) l[name](this, ...a); } }

  // Уровень вида: сколько таких в коробке, не больше пяти.
  level(type) { return Math.max(1, Math.min(5, this.own.reduce((n, m) => n + (m.type === type), 0))); }
  give(type, quiet) { const m = { uid: this.uid++, type, grow: 0 }; this.own.push(m); if (!quiet) this.emit('give', 0, 0, { uid: m.uid, match: type }); return m; }

  // ——— стол ———
  nextTable() {
    this.n++;
    this.sticks = []; this.shadows = []; this.props = []; this.boss = null; this.wet = []; this.wind = 0;
    this.light = 0; this.gain = 0; this.count = 0; this.strikes = 3; this.shakes = 2; this.picks = 0;
    this.pile = this.shuffle(this.own.map(m => m.uid)); this.hand = [];
    layTable(this);
    this.hook('onTable');
    this.deal();
    this.phase = 'lay';
    this.emit('table', 0, 0, { n: this.n });
  }
  get day() { return Math.min(1, this.light / this.goal); }
  match(uid) { return this.own.find(m => m.uid === uid); }
  deal() { const got = []; while (this.hand.length < this.handMax && this.pile.length) { const u = this.pile.pop(); this.hand.push(u); got.push(u); } if (got.length) this.emit('deal', 0, 0, { uids: got }); }
  shake() {
    if (this.phase !== 'lay' || !this.shakes || !this.pile.length) return false;
    this.shakes--; this.pile = this.shuffle([...this.hand, ...this.pile]); this.hand = []; this.emit('shake', 0, 0); this.deal(); return true;
  }

  at(e) { return this.sticks.find(s => s.e === e && s.state !== 'ash'); }
  free(e) { return !this.at(e) && !this.props.some(p => p.edge === e); }
  put(m, e) { const E = EDGES[e], s = { uid: m.uid, type: m.type, e, state: 'lay', k: 0, two: 0, from: E.a, dur: 24, lvl: this.level(m.type), x: E.x, y: E.y, ang: E.ang, wait: 0 }; this.sticks = this.sticks.filter(q => q.e !== e); this.sticks.push(s); return s; }
  // Положить спичку из руки на ребро. Лежащую можно переложить: lay(uid, e) работает и для неё.
  lay(uid, e) {
    if (this.phase !== 'lay' || !this.free(e)) return false;
    const i = this.hand.indexOf(uid), s = this.sticks.find(q => q.uid === uid && q.state === 'lay');
    if (i >= 0) { this.hand.splice(i, 1); this.put(this.match(uid), e); }
    else if (s) { this.sticks.splice(this.sticks.indexOf(s), 1); this.put(this.match(uid), e); }
    else return false;
    this.emit('lay', EDGES[e].x, EDGES[e].y, { uid, e, match: this.match(uid).type }); return true;
  }
  lift(uid) {
    const s = this.sticks.find(q => q.uid === uid && q.state === 'lay');
    if (this.phase !== 'lay' || !s) return false;
    this.sticks.splice(this.sticks.indexOf(s), 1); this.hand.push(uid); this.emit('lift', s.x, s.y, { uid }); return true;
  }
  // Что заденет огонь из узла по цепочке касаний (без прыжков искр). Для подсветки.
  reach(node) {
    const seen = new Set(), q = [node], got = new Set([node]);
    while (q.length) { const n = q.pop(); for (const e of NODES[n].out) { const s = this.at(e), m = other(e, n); if (!s) continue; seen.add(s.uid); if (!got.has(m) && !this.dry(m)) { got.add(m); q.push(m); } } }
    return seen;
  }

  // ——— огонь ———
  strike(node) {
    if (this.phase !== 'lay' || !NODES[node].out.some(e => this.at(e)) || this.dry(node)) return false;
    this.phase = 'burn'; this.t = 0; this.count = 0; this.gain = 0; this.idle = 0; this.due = []; this.lit = new Set(); this.panes = new Set(); this.last = null; this.tempo = 0; this.gusts = new Set();
    this.sticks = this.sticks.filter(s => s.state !== 'ash');
    this.stats.strikes++; this.start = node;
    this.emit('strike', NODES[node].x, NODES[node].y, { node });
    this.hook('onStrike', node);
    for (const s of this.sticks) if (s.state === 'ember') { s.state = 'lay'; this.after(8, () => this.ignite(s, EDGES[s.e].a)); }
    this.warm(node, true);
    return true;
  }
  spawn(kind, cell) { const F = FOES[kind]; this.shadows.push({ uid: this.uid++, kind, cell, hp: F.hp, max: F.hp, dead: false }); this.emit('spawn', CELLS[cell].x, CELLS[cell].y, { kind, cell }); }
  cellAt(f) { return CELLS[f.cell]; }
  spot(ok) { const a = NODES.filter(ok); return a[this.int(a.length)].id; }
  // Босс накрывает узел колпаком. Встаёт туда, где лежит больше всего спичек, иначе наугад.
  setBoss(first) {
    const busy = n => n.out.filter(e => this.at(e)).length, all = this.shuffle(NODES.filter(n => n.out.length === 6 && !(this.boss && this.boss.node === n.id) && !this.props.some(p => p.node === n.id))).sort((a, b) => busy(b) - busy(a));
    this.boss = { kind: this.box.boss, node: all[0].id }; this.emit(first ? 'bossIn' : 'bossMove', all[0].x, all[0].y, { node: all[0].id });
  }
  // Магнит: верхняя спичка из коробка ложится на свободное ребро у узла, лучше так, чтобы закрыть клетку.
  draw(node) {
    const free = NODES[node].out.filter(e => this.free(e)); if (!free.length || !this.pile.length) return;
    const worth = e => Math.max(...EDGES[e].cells.map(c => CELLS[c].edges.filter(i => this.lit.has(i) || this.at(i)).length)), e = free.sort((a, b) => worth(b) - worth(a) || a - b)[0], uid = this.pile.pop();
    this.put(this.match(uid), e); this.emit('draw', EDGES[e].x, EDGES[e].y, { uid, e });
  }
  // Мокрый узел или узел под колпаком огня не пропускает.
  dry(node) { return this.wet.includes(node) || (this.boss && this.boss.node === node); }
  after(t, fn) { this.due.push({ t: this.t + Math.round(t), fn }); }
  step() {
    if (this.phase !== 'burn') return;
    this.t++;
    const now = this.due.filter(d => d.t <= this.t); if (now.length) { this.due = this.due.filter(d => d.t > this.t); for (const d of now) d.fn(); }
    for (const s of [...this.sticks]) {
      if (s.state !== 'burn') continue;
      s.k += 1 / s.dur; if (s.two > 0) s.two += 1 / s.dur;
      if (s.two > 0 && s.k + s.two >= 1) { const [x, y] = flameAt(s); this.meet(s, x, y); }
      else if (s.k >= 1) this.finish(s);
    }
    if (this.sticks.some(s => s.state === 'burn') || this.due.length) { this.idle = 0; return; }
    // Всё погасло: очередь студёных, потом конец чирка.
    const w = this.sticks.find(s => s.state === 'wait');
    if (w) { w.state = 'lay'; w.woke = true; this.ignite(w, w.from); return; }
    if (++this.idle === 34) this.bank();
  }
  // Узел накалился: загорается всё, что его касается.
  warm(node, first) {
    const wet = this.dry(node);
    if (wet && !first) this.emit('hiss', NODES[node].x, NODES[node].y, { node });
    for (const e of NODES[node].out) {
      const s = this.at(e); if (!s) continue;
      if (s.state === 'lay') { if (!wet || s.type === 'storm') this.ignite(s, node); }
      else if (s.state === 'burn' && s.from !== node && !s.two && !wet) s.two = 0.001;
    }
    const R = RULES[this.box.rule];
    if (wet && !first) { R.hiss?.(this, node); return; }
    for (const p of this.props) if (p.node === node && !p.on) R.touch(this, p);
    R.warm?.(this, node);
  }
  ignite(s, from) {
    if (s.state !== 'lay' || !this.sticks.includes(s)) return;
    let d = defOf(s.type);
    if (d.copy && this.last) d = defOf(this.last);
    s.from = from; s.act = d.id;
    if (d.wait && !s.woke) { s.state = 'wait'; return; }
    s.state = 'burn'; s.k = 0; s.two = 0; s.lvl = this.level(s.type); const l = s.lvl, m = this.match(s.uid);
    this.tempo++;
    s.dur = Math.max(12, 38 * 0.965 ** this.tempo) * (d.slow || 1);
    this.lit.add(s.e); this.stats.lit++; this.stats.byMatch[s.type] = (this.stats.byMatch[s.type] || 0) + 1;
    let add = 1; for (const q of this.sticks) if (q !== s && q.state === 'burn' && defOf(q.act).rush) add += val(defOf(q.act).rush, q.lvl);
    this.count += add;
    if (d.onLight) d.onLight(this, s, l);
    // Жар: своя сила, накопленное, соседи-фонари, правило мира.
    let h = val(d.heat, l) + (m ? m.grow : 0), k = 1;
    for (const q of this.beside(s)) if (defOf(q.type).glow) k += val(defOf(q.type).glow, q.lvl);
    for (const c of EDGES[s.e].cells) for (const f of this.shadows) if (f.cell === c && !f.dead && FOES[f.kind].damp) k *= 0.5;
    if (RULES[this.box.rule].mult) k *= RULES[this.box.rule].mult(this, s);
    const E = { heat: h, k }; this.hook('onHeat', s, E);
    const pts = Math.round(E.heat * E.k * this.count);
    this.add(pts);
    this.emit('light', s.x, s.y, { uid: s.uid, match: s.type, count: this.count, pts, tempo: this.tempo });
    this.hook('onLight', s);
    if (!d.copy) this.last = s.type;
    for (const c of EDGES[s.e].cells) { this.hit(c, 1); this.pane(c); }
  }
  beside(s) { const E = EDGES[s.e], out = []; for (const n of [E.a, E.b]) for (const e of NODES[n].out) if (e !== s.e) { const q = this.at(e); if (q) out.push(q); } return out; }
  // Закрытая клетка: горели все три стороны (рядом с серной хватает двух).
  pane(c) {
    if (this.panes.has(c)) return;
    const C = CELLS[c], n = C.edges.filter(e => this.lit.has(e)).length, sulfur = C.edges.some(e => { const s = this.sticks.find(q => q.e === e && q.state !== 'lay'); return s && defOf(s.act || s.type).pane; });
    if (n < (sulfur ? 2 : 3)) return;
    this.panes.add(c); this.stats.windows++;
    let add = 3; for (const e of C.edges) { const s = this.sticks.find(q => q.e === e); if (s && defOf(s.type).ring) add += val(defOf(s.type).ring, s.lvl); }
    this.plus(add, C.x, C.y, 'window'); this.emit('window', C.x, C.y, { cell: c });
    this.hit(c, 9, true); this.hook('onWindow', c);
  }
  meet(s, x, y) { s.k = 1; this.stats.flashes++; this.emit('flash', x, y, { uid: s.uid }); this.plus(2, x, y, 'flash'); for (const c of EDGES[s.e].cells) this.hit(c, 1); this.hook('onFlash', s); this.finish(s); }
  finish(s) {
    const d = defOf(s.act), far = other(s.e, s.from);
    s.state = 'ash'; s.k = 1; this.emit('end', s.x, s.y, { uid: s.uid, match: s.type });
    if (d.onEnd) d.onEnd(this, s, s.lvl, far);
    this.warm(far);
  }
  add(pts) { this.gain += pts; this.light += pts; }
  plus(n, x, y, why) { this.count += n; this.emit('plus', x, y, { n, why }); }
  hit(cell, dmg, whole = false) {
    for (const f of this.shadows) {
      if (f.cell !== cell || f.dead) continue;
      const F = FOES[f.kind];
      if (F.armor && !whole) { this.emit('hit', CELLS[cell].x, CELLS[cell].y, { uid: f.uid, kind: f.kind }); continue; }
      f.hp -= dmg;
      if (f.hp > 0) { this.emit('hit', CELLS[cell].x, CELLS[cell].y, { uid: f.uid, kind: f.kind }); continue; }
      f.dead = true; this.stats.dead++; this.stats.byFoe[f.kind] = (this.stats.byFoe[f.kind] || 0) + 1;
      this.plus(1, CELLS[cell].x, CELLS[cell].y, 'shadow');
      const pts = Math.round(F.pts * this.count); this.add(pts);
      this.emit('dead', CELLS[cell].x, CELLS[cell].y, { uid: f.uid, kind: f.kind, pts });
      if (F.onDead) F.onDead(this, f);
      this.hook('onDead', f); RULES[this.box.rule].dead?.(this, f);
    }
  }
  // Взрыв: поджигает спички и бьёт теней в круге.
  boom(x, y, r) {
    this.emit('boom', x, y, { r });
    for (const s of this.sticks) if (s.state === 'lay') { const d = Math.hypot(s.x - x, s.y - y); if (d < r) this.after(3 + d / 12, () => this.ignite(s, this.closer(s, x, y))); }
    for (const c of CELLS) if (Math.hypot(c.x - x, c.y - y) < r) this.hit(c.id, 2, true);
  }
  closer(s, x, y) { const E = EDGES[s.e], a = NODES[E.a], b = NODES[E.b]; return Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? E.a : E.b; }
  throwSpark(x, y, s, wait = 16) { this.emit('spark', x, y, { x2: s.x, y2: s.y, wait }); this.after(wait, () => this.ignite(s, this.closer(s, x, y))); }

  // Конец чирка.
  bank() {
    this.score += this.gain; this.strikes--;
    this.stats.bestCount = Math.max(this.stats.bestCount, this.count); this.stats.bestGain = Math.max(this.stats.bestGain, this.gain);
    this.emit('bank', 0, 0, { gain: this.gain, day: this.day, count: this.count });
    this.shadows = this.shadows.filter(f => !f.dead);
    for (const s of this.sticks) { delete s.woke; delete s.again; delete s.act; }
    if (this.light >= this.goal) return this.dawn();
    for (const s of this.sticks) if (s.state === 'lay') defOf(s.type).onRest?.(this, s, s.lvl);
    for (const f of this.shadows) FOES[f.kind].onNight?.(this, f);
    RULES[this.box.rule].night?.(this); if (this.boss) this.box.bossNight(this);
    this.deal();
    if (!this.strikes || (!this.hand.length && !this.sticks.some(s => s.state === 'lay'))) { this.phase = 'lost'; this.emit('lost', 0, 0); return; }
    this.phase = 'lay';
  }
  dawn() {
    this.stats.saved += this.strikes; this.score += this.strikes * 100 * (this.n + 1);
    this.emit('dawn', 0, 0, { left: this.strikes });
    if (!this.endless && this.n + 1 >= this.tables) { this.phase = 'won'; this.emit('won', 0, 0); return; }
    this.picks = 1 + this.strikes; this.phase = 'pick'; this.wants = this.n % 2 ? 'label' : 'match'; this.makeOffer();
  }

  // ——— награда: три карточки, за каждый сбережённый чирк ещё один выбор ———
  makeOffer() {
    this.offer = [];
    if (this.wants === 'label') {
      const bag = this.shuffle(LABELS.filter(l => !this.has(l.id)).map(l => l.id));
      if (this.labels.length < 6 && bag.length) { this.offer = bag.slice(0, 3).map(id => ({ kind: 'label', id })); return; }
    }
    const bag = MATCHES.filter(m => this.pool.includes(m.id) && m.id !== 'plain').map(m => ({ id: m.id, w: m.weight * (this.own.some(o => o.type === m.id) ? 1.8 : 1) }));
    while (this.offer.length < 3 && bag.length) { let k = this.rnd() * bag.reduce((s, b) => s + b.w, 0), i = 0; while (i < bag.length - 1 && (k -= bag[i].w) > 0) i++; this.offer.push({ kind: 'match', id: bag.splice(i, 1)[0].id }); }
  }
  // Взять карточку i. Спичка приходит на место простой: коробок не распухает, а крепчает.
  pick(i) {
    if (this.phase !== 'pick') return false;
    const c = this.offer[i];
    if (c && c.kind === 'label') this.labels.push(c.id);
    else if (c) { const p = this.own.findIndex(m => m.type === 'plain'); if (p >= 0 && this.own.length > 12) this.own.splice(p, 1); this.give(c.id); this.give(c.id); }
    this.emit('pick', 0, 0, { card: c });
    this.wants = 'match';
    if (--this.picks > 0) this.makeOffer(); else this.nextTable();
    return true;
  }
}
