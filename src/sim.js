// Ядро «Коробка». Чистая детерминированная симуляция: без DOM, без Math.random, без времени.
//
// Петля длится LOOP тиков (12 с). В начале каждой петли всё начинается заново: те же тени выходят
// в те же мгновения, прошлые спички (echo) повторяют записанный путь, а игрок ведёт новую.
// С каждой петлёй добавляется ещё один слой теней. Свеча и босс прошлое помнят.
//
// Внешний мир читает поля run и events (очищать после чтения), а управляет через strike(id) и step(tx, ty).
//
// ПОЛЯ run, кроме очевидных flames, foes, hazards, booms, pools, boss, candle, candleMax, t, n, phase, offer:
//   deck        виды спичек этой партии (из них делается offer)
//   heats       Set условий жара (HEATS), next рисунок нового слоя { pattern, a, foes } для показа перед петлёй
//   props       предметы мира: кухня [{ kind: 'burner', x, y, r, on }], on > 0 горит
//   wind        лес: { x, y } единичный вектор. beam: море, угол луча маяка. cheer: театр, тиков овации, claps 0..5 до неё
//   fuel        0..1 запас росчерка: тратится на быстрый взмах, возвращается на спокойном ходу и за срубленных теней; tired пока он пуст
//   warm        метель: тепло живой спички от 1 до 0, на нуле она гаснет
// СПИЧКА: slash 0..1 сила росчерка в этот тик (и у повторов), r, burn, trail, trailBurn сейчас (уровень и этикетка учтены), grow размер, fire жар, fan тики раздува,
//   lvl, home, ripe 0..1 насколько яркой выйдет вспышка с живой спичкой, clone { x, y } отражение зеркальной, fuse тики до хлопка петарды, charge 0..1 заряд молнии, safe тики неуязвимости
// ТЕНЬ: chill и slow холод, ox oy сдвиг магнитом, shut маска закрыта, ghost двойник-призрак, guarded прикрыта репьём, lead вожак
// ЛУЖА: { x, y, r, life, life0, dmg, kind: 'sulfur' | 'ember' | 'burner', flare }
// БОСС: см. bosses.js (lift, aim, on, ice, lx, ly, threads)
//
// СОБЫТИЯ { type, x, y, ... }: spawn kill leak out flash boom steam zap strike loop won lost bossDead comboEnd, а также
//   flash { live, kills, power 0..1, a, b виды обеих спичек, link ключ связки или '' }, lasso { flame, from, to } петля захлопнулась: её контур это path спички flame от тика from до тика to
//   ring { r, match } волна маяка, fan { flame } огонь раздут, rebirth { flame } феникс, heal { n } воск вернулся,
//   cut { n, live } росчерк кончился и срубил n >= 3 теней; у kill от росчерка есть slash: true и vx, vy (единичное направление удара), hit { vx, vy } удар, который не убил
//   burner конфорка зажглась, cheer { combo }, wind { x, y } ветер сменился, ghost и revive двойник,
//   bossIn { kind }, slam { r }, swoop { x2, y2 }, snap { r }, crack лёд Зимы, thread { i } нитка лопнула, fall кукловод рухнул,
//   balk { kind } укус сорван, guard этикетка спасла спичку, heat { id } новая ступень бесконечной ночи
import { MATCHES, matchLevel, linkOf, linkWith, kindle, heatAt } from './matches.js';
import { FOES } from './foes.js';
import { HAZARDS } from './hazards.js';
import { BOSSES } from './bosses.js';
import { BOXES, HEATS, RULES, buildLayer } from './boxes.js';

export const W = 360, H = 600, CX = 180, CY = 300;
export const TPS = 60, LOOP = 720, BEAT = 30;   // 120 ударов в минуту, 24 удара = 8 тактов вальса
export const SAUCER = 44;                       // блюдце: ближе спичка сливается со свечой, не жжёт и укрыта от бед
export const SPEED = 5;                         // спокойный шаг спички за тик
export const RUSH = 17;                         // РОСЧЕРК: быстрый взмах, пока есть запас (fuel). Рубит всё на пути
export const LEASH = 130;                       // насколько палец может обогнать огонёк
const REACH = 480;                              // сколько точек пути рубит полный запас
const BIG = 1.35;                                // тени крупные: лицо видно с вытянутой руки
const SLASH = 15;                               // урон одного удара росчерком
const FULL = 210;                                // через столько тиков разлуки вспышка пары достигает полной силы
const FLARE = 105;                               // докуда достаёт огонь укушенной свечи
const LAG = 26;                                 // насколько тиков холод может задержать тень
const DECK = 10, MEMORY = 16;                   // видов спичек в партии; спичек в памяти бесконечной ночи

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Точка за краем поля в направлении a от свечи.
export function edge(a, pad = 26) {
  const c = Math.cos(a), s = Math.sin(a);
  const k = Math.min((W / 2 + pad) / Math.abs(c || 1e-9), (H / 2 + pad) / Math.abs(s || 1e-9));
  return [CX + c * k, CY + s * k];
}

const defOf = id => MATCHES.find(m => m.id === id) || MATCHES[0];
const at = (v, lvl, or) => (typeof v === 'function' ? v(lvl) : v ?? or);
const SIDE = 24;                                // больше спичек одновременно не бывает
// Оставить в списке только нужное, не создавая нового.
const keep = (list, ok) => { let n = 0; for (let i = 0; i < list.length; i++) if (ok(list[i])) list[n++] = list[i]; list.length = n; };
const aging = b => ++b.age < 24, alive = o => !o.dead, burning = p => { if (p.flare > 0) p.flare--; return --p.life > 0; };

export class Run {
  // opt: { box, heat, seed, pool: [id], mods: {}, endless, heats: [номера условий вместо всех до heat] }
  constructor(opt) {
    this.opt = opt;
    this.box = BOXES.find(b => b.id === opt.box) || BOXES[0];
    this.rule = RULES[this.box.rule];
    this.heat = Math.max(0, Math.min(HEATS.length - 1, opt.heat | 0));
    this.seed = opt.seed >>> 0;
    this.endless = !!opt.endless;
    this.mods = { wax: 0, flashR: 1, flashDmg: 1, trail: 1, choices: 3, speed: 1, burn: 1, r: 1, guard: 0, level: 0, sparks: 1, dawn: 1, heal: 0, ...opt.mods };
    this.loops = 10;
    this.bossAt = 6;                    // босс приходит в седьмой петле
    this.pool = opt.pool && opt.pool.length ? opt.pool : MATCHES.map(m => m.id);
    this.deck = this.makeDeck();
    this.candleMax = Math.max(1, 10 + this.mods.wax);
    this.candle = this.candleMax;
    this.n = 0;                         // номер текущей петли, с нуля
    this.t = 0;
    this.flames = []; this.fno = 0;
    this.live = null;
    this.boss = null; this.bosses = 0;
    this.score = 0; this.combo = 0; this.comboT = 0; this.bestCombo = 0;
    this.stats = {
      kills: 0, flashes: 0, leaks: 0, perfect: 0, byFoe: {}, outs: 0,
      byMatch: {}, leakBy: {}, used: {}, liveFlashes: 0, bright: 0, bestFlash: 0, streak: 0, bestStreak: 0, gold: 0, healed: 0, saves: 0, lassos: 0, rule: 0, far: 0, debts: 0, maxLvl: 0, bosses: 0, bit: 0, links: 0, cuts: 0, bestCut: 0, slashed: 0,
    };
    this.debt = new Set();              // кто дошёл до свечи в прошлой петле: он придёт снова
    this.events = [];
    // Условия жара. hard: насколько тени крепнут у свечи (вдали почти ничего, у блюдца вчетверо).
    this.hard = 3; this.hazardK = 0; this.grudge = 1; this.vanguard = false; this.damp = 0; this.fury = 1; this.crowd = 1;
    this.heats = new Set();
    for (const i of opt.heats || HEATS.keys()) if (i && (opt.heats || i <= this.heat)) this.addHeat(i);
    this.layers = [];
    this.layers.push(buildLayer(this, 0));
    this.reset();
    this.phase = 'choose';
    this.offer = this.makeOffer();
    this.foresee();
  }

  emit(type, x, y, data) { this.events.push({ type, x, y, ...data }); }
  addHeat(i) { const h = HEATS[i]; if (!h || this.heats.has(h.id)) return false; this.heats.add(h.id); h.on(this); return true; }
  trim(n) { this.candleMax = Math.max(1, this.candleMax - n); this.candle = Math.min(this.candle, this.candleMax); }
  foresee() { const L = this.layers[this.layers.length - 1]; this.next = { pattern: L.pattern, a: L.a, foes: L.filter(s => FOES[s.kind]) }; }

  reset() {
    this.t = 0;
    this.foes = []; this.hazards = []; this.booms = []; this.pools = []; this.props = [];
    this.pairs = new Int16Array(SIDE * SIDE * 3); // 0: пара ещё вместе; иначе тик, с которого копится яркость
    this.feed = this.flames.some(f => f.type === 'wax') ? 1.4 : 1;   // воск кормит лужи
    this.leaked = new Set();
    this.script = this.layers.flat().sort((a, b) => a.t - b.t || a.id - b.id);
    this.cursor = 0;
    this.fid = 0;
    this.combo = 0; this.comboT = 0; this.flareAt = 0;
    this.fuel = 1; this.tired = false;
    for (const f of this.flames) this.rewind(f);
    if (this.rule.start) this.rule.start(this);
  }

  // Спичка возвращается в начало пути. Уровень мог вырасти, силу считаем заново.
  rewind(f) {
    const d = f.def, m = this.mods, l = f.lvl = Math.min(5, matchLevel(this.flames, f.type) + m.level + (linkWith(this.flames, f.type) ? 1 : 0));
    f.on = true; f.x = f.path[0]; f.y = f.path[1]; f.mem = {}; f.grow = 1; f.fire = 1; f.fan = 0; f.blaze = 0; f.safe = 0; f.home = false; f.ripe = 0; f.slash = 0; f.sx = 0; f.sy = 0; f.cutN = 0; f.stroke = (f.stroke | 0) + 1;
    f.r = at(d.r, l, 15) * 1.25 * m.r; f.burn = at(d.burn, l, 1) * m.burn;
    f.trail = at(d.trail, l, 26) * m.trail; f.trailBurn = at(d.trailBurn, l, 0.35) * m.burn;
    f.keen = this.keenOf(f.type); f.flash = at(d.flash, l, 1); f.clone = d.clone ? { x: W - f.x, y: H - f.y } : null;
  }

  // Кто не слабеет у свечи, учит этому и того, с кем в связке.
  keenOf(id) { let k = 0; for (const g of this.flames) k = Math.max(k, g.type === id ? g.def.keen || 0 : linkOf(id, g.type) ? (g.def.keen || 0) * 0.7 : 0); return k; }

  // В партии участвуют не больше DECK видов. Последняя купленная всегда среди них.
  makeDeck() {
    const r = rng(this.seed ^ 0xDEC4), bag = [...new Set(this.pool)].filter(id => MATCHES.some(m => m.id === id));
    while (bag.length > DECK) bag.splice(Math.floor(r() * (bag.length - 1)), 1);
    return bag;
  }

  // Три разные спички. Те, что уже в коробке, и те, что с ними дружат, выпадают чаще.
  makeOffer() {
    const r = rng(this.seed ^ Math.imul(this.n + 1, 0x9E3779B1));
    const bag = this.deck.map(id => ({ id, w: defOf(id).weight * (1 + 0.6 * Math.min(3, matchLevel(this.flames, id))) * (linkWith(this.flames, id) ? 1.5 : 1) })), out = [];
    while (out.length < this.mods.choices && bag.length) {
      let k = r() * bag.reduce((s, m) => s + m.w, 0), i = 0;
      while (i < bag.length - 1 && (k -= bag[i].w) > 0) i++;
      out.push(bag.splice(i, 1)[0].id);
    }
    return out;
  }

  // Чиркнуть спичкой и начать петлю.
  strike(id) {
    if (this.phase !== 'choose') return false;
    const def = defOf(id);
    const f = { id: this.fno++, type: def.id, def, echo: false, on: true, len: LOOP, path: new Float32Array(LOOP * 2), x: CX, y: CY - SAUCER - 8, mem: {}, kills: 0, log: null };
    f.path[0] = f.x; f.path[1] = f.y;
    this.flames.push(f);
    this.live = f;
    this.reset();
    if (def.len) f.len = Math.min(LOOP, def.len(f.lvl));
    this.guard = this.mods.guard;
    this.stats.used[def.id] = (this.stats.used[def.id] || 0) + 1;
    this.stats.maxLvl = Math.max(this.stats.maxLvl, f.lvl);
    if (!this.boss && this.n >= this.bossAt && (!this.endless || (this.n - this.bossAt) % 6 === 0)) this.callBoss();
    this.phase = 'burn';
    this.emit('strike', f.x, f.y, { match: def.id });
    return true;
  }

  callBoss() {
    const all = BOXES.map(b => b.boss), kind = all[(all.indexOf(this.box.boss) + this.bosses) % all.length];
    this.boss = BOSSES[kind].make(this);
    this.emit('bossIn', this.boss.x, this.boss.y, { kind });
  }
  bossHp(hp) { const v = Math.round(hp * this.fury * (1 + this.bosses * 0.5)); return { hp: v, max: v }; }

  // Один тик. tx, ty: куда тянет палец.
  step(tx, ty) {
    if (this.phase !== 'burn' && this.phase !== 'after') return;
    const t = this.t;
    while (this.cursor < this.script.length && this.script[this.cursor].t <= t) this.spawn(this.script[this.cursor++]);
    if (this.rule.tick) this.rule.tick(this, t);
    for (const f of this.flames) if (f.on) { this.moveFlame(f, tx, ty, t); this.slice(f, t); }
    this.meet();
    keep(this.booms, aging);
    keep(this.pools, burning);
    for (const h of this.hazards) if (!h.dead) HAZARDS[h.kind].tick(this, h);
    keep(this.hazards, alive);
    if (this.boss && !this.boss.dead) { if (this.boss.hot) this.boss.hot--; BOSSES[this.boss.kind].tick(this, this.boss, t); }
    kindle(this, t);
    this.burnFoes();
    const b = this.boss;
    if (b && !b.dead && b.on) { const h = heatAt(this, b.x, b.y, b.r, 0); if (h.sum) this.hurtBoss(b, h.sum); }
    if (this.comboT > 0 && --this.comboT === 0) { this.emit('comboEnd', 0, 0, { combo: this.combo }); this.combo = 0; }

    if (this.candle <= 0) { this.phase = 'lost'; this.emit('lost', CX, CY); return; }
    if (b && b.dead && !b.done) {
      b.done = true;
      if (!this.endless) { this.win(); return; }
      this.boss = null; this.bosses++;
    }
    this.t++;
    if (this.t >= LOOP) this.endLoop();
  }

  moveFlame(f, tx, ty, t) {
    const P = f.path, i = t * 2;
    if (f === this.live) {
      const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
      const walk = SPEED * (f.def.speed || 1) * this.mods.speed, rush = !this.tired && t > 0;
      let v = rush ? RUSH * (0.7 + 0.3 * (f.def.speed || 1)) : walk;
      if (this.wind && d > 0) v *= 1 + 0.3 * (dx * this.wind.x + dy * this.wind.y) / d;
      const k = d > v ? v / d : 1;
      // Шаг в 1/8 точки: путь хранится без потерь, и повтор совпадает с живой спичкой до бита.
      f.x = Math.round(Math.max(4, Math.min(W - 4, f.x + dx * k)) * 8) / 8;
      f.y = Math.round(Math.max(4, Math.min(H - 4, f.y + dy * k)) * 8) / 8;
      P[i] = f.x; P[i + 1] = f.y;
      const extra = (t ? Math.hypot(f.x - P[i - 2], f.y - P[i - 1]) : 0) - walk * 1.15;
      if (extra > 0) { this.fuel -= extra / REACH; if (this.fuel <= 0) { this.fuel = 0; this.tired = true; } }
      else { this.fuel = Math.min(1, this.fuel + 1 / 80); if (this.fuel > 0.3) this.tired = false; }
    } else { f.x = P[i]; f.y = P[i + 1]; }
    if (f.clone) { f.clone.x = W - f.x; f.clone.y = H - f.y; }
    f.home = (f.x - CX) ** 2 + (f.y - CY) ** 2 < SAUCER * SAUCER;
    f.grow = 1; f.fire = 1;
    if (f.def.tick) f.def.tick(this, f, t);
    if (f.echo && f.log && f.log.includes(t)) f.def.onMark(this, f);
    if (f.fan > 0) { f.fan--; f.fire *= 1.5; }
    if (f.blaze > 0) f.blaze--;
    if (f.safe > 0) f.safe--;
    if (t < this.damp && f === this.live) f.fire *= t / this.damp;
    if (t < 240) f.fire *= this.mods.dawn;
    if (t >= f.len - 1) this.putOut(f, 'burnt');
  }
  // Росчерк: быстрый путь рубит каждую тень на отрезке один раз за взмах. Крутой поворот начинает новый взмах.
  slice(f, t) {
    if (!f.on || !t) return;
    const P = f.path, x0 = P[t * 2 - 2], y0 = P[t * 2 - 1], dx = f.x - x0, dy = f.y - y0, d = Math.hypot(dx, dy);
    f.slash = Math.max(0, Math.min(1, (d - 6.2) / 5));
    if (!f.slash) { if (f.cutN) this.endCut(f); return; }
    const vx = dx / d, vy = dy / d;
    if (vx * f.sx + vy * f.sy < 0.2) { if (f.cutN) this.endCut(f); f.stroke++; }
    f.sx = vx; f.sy = vy;
    if (f.home) return;
    const hit = (cx, cy, ux, uy) => {
      const R = f.r * f.grow * 0.9;
      for (const e of this.foes) {
        if (e.dead || e.ghost || (e.cutBy === f.id && e.cutAt === f.stroke)) continue;
        const k = Math.max(0, Math.min(d, (e.x - cx) * ux + (e.y - cy) * uy)), px = cx + ux * k - e.x, py = cy + uy * k - e.y;
        if (px * px + py * py > (R + e.r) * (R + e.r)) continue;
        e.cutBy = f.id; e.cutAt = f.stroke; e.vx = ux; e.vy = uy; e.slashed = this.t;
        this.hurt(e, SLASH * f.burn * f.fire * (0.6 + 0.4 * f.slash), f, !!f.def.pierce, f.keen);
        if (e.dead) f.cutN++; else this.emit('hit', e.x, e.y, { vx: ux, vy: uy, kind: e.kind, live: f === this.live });
      }
      const b = this.boss;
      if (b && !b.dead && b.on && !(b.cutBy === f.id && b.cutAt === f.stroke) && Math.hypot(f.x - b.x, f.y - b.y) < R + b.r) { b.cutBy = f.id; b.cutAt = f.stroke; this.hurtBoss(b, SLASH * 2 * f.burn * f.fire); this.emit('hit', f.x, f.y, { vx: ux, vy: uy, kind: b.kind, live: f === this.live }); }
    };
    hit(x0, y0, vx, vy);
    if (f.clone) hit(W - x0, H - y0, -vx, -vy);
  }
  endCut(f) {
    const n = f.cutN, live = f === this.live; f.cutN = 0;
    if (n < 3) return;
    if (live) { this.stats.cuts++; this.stats.bestCut = Math.max(this.stats.bestCut, n); }
    this.score += n * n * 4;
    this.emit('cut', f.x, f.y, { n, live });
  }
  // Запомнить миг, чтобы повтор сделал то же самое.
  mark(f) { (f.log ||= []).push(this.t); }

  win() {
    this.phase = 'won';
    this.left = this.loops - this.n - 1;            // сколько спичек осталось в коробке
    this.score += this.left * 500 + this.candle * 100;
    this.emit('won', CX, CY, { left: this.left });
  }

  endLoop() {
    const clean = this.leaked.size === 0, s = this.stats;
    s.streak = clean ? s.streak + 1 : 0; s.bestStreak = Math.max(s.bestStreak, s.streak);
    if (clean) {
      s.perfect++; this.score += 200;
      if (this.mods.heal) this.heal(this.mods.heal);
      for (const id of new Set(this.flames.map(f => f.type))) { const f = this.flames.find(g => g.type === id); if (f.def.onLoop) f.def.onLoop(this, f.lvl); }
    }
    this.debt = this.leaked;
    if (this.live) { this.live.echo = true; this.live = null; }
    this.emit('loop', CX, CY, { clean, n: this.n });
    this.n++;
    if (!this.endless && this.n >= this.loops) { this.phase = 'lost'; this.emit('lost', CX, CY, { boss: true }); return; }
    if (this.endless) {
      if (this.flames.length >= MEMORY) this.flames.shift();
      if (this.n % 3 === 0 && this.addHeat(this.n / 3)) this.emit('heat', CX, CY, { id: HEATS[this.n / 3].id });
    }
    this.layers.push(buildLayer(this, this.n));
    this.offer = this.makeOffer();
    this.foresee();
    this.phase = 'choose';
  }

  spawn(s) {
    if (HAZARDS[s.kind]) { this.hazards.push(HAZARDS[s.kind].make(this, s)); return; }
    const def = FOES[s.kind], [x0, y0] = edge(s.a), debt = this.debt.has(s.id);
    // Каждый новый слой крепче прежнего: слабым старым повторам его уже не взять.
    const hp = def.hp * (1 + this.box.tough * s.layer) * (s.lead ? 2.2 : 1) * (debt ? this.grudge : 1);
    this.addFoe({
      sid: s.id, kind: s.kind, def, a: s.a, x0, y0, p: s.p || 0, age: Math.round((s.p || 0) * (s.beats || def.beats) * BEAT),
      dur: (s.beats || def.beats) * BEAT, hp, max: hp, k: hp / def.hp, r: def.r * BIG + (s.lead ? 5 : 0), bite: def.bite + (s.lead ? 1 : 0), side: s.side || 1,
      fresh: s.layer === this.n, debt, lead: !!s.lead, pair: s.pair || 0,
    });
  }
  addFoe(o) {
    const f = { uid: this.fid++, x: o.x0, y: o.y0, R: Math.hypot(o.x0 - CX, o.y0 - CY), c: Math.cos(o.a), s: Math.sin(o.a), slow: 0, lag: 0, chill: 0, push: 0, ox: 0, oy: 0, hot: 0, shut: false, ghost: 0, guarded: 0, dead: false, ...o };
    f.def.move(f, this);
    this.foes.push(f);
    this.emit('spawn', f.x, f.y, { kind: f.kind });
    return f;
  }
  // Крошка клубка: выходит из середины чужого пути.
  child(from, kind, a, p) {
    const def = FOES[kind], [x0, y0] = edge(a), dur = def.beats * BEAT;
    this.addFoe({ sid: from.sid, kind, def, a, x0, y0, p, age: Math.round(p * dur), dur, hp: def.hp * (from.k || 1), max: def.hp * (from.k || 1), r: def.r * BIG, bite: def.bite, side: from.side, k: from.k || 1, fresh: from.fresh, debt: from.debt, lead: false, pair: 0 });
  }
  // Потомок босса выходит там, где босс сейчас.
  brood(b, kind, side) {
    const a = Math.atan2(b.y - CY, b.x - CX) + side * 0.25, [x0, y0] = edge(a), R = Math.hypot(x0 - CX, y0 - CY);
    this.child({ sid: -1 - this.fid, k: 1 + this.box.tough * this.n / 2, side, fresh: false, debt: false }, kind, a, Math.max(0, Math.min(0.5, 1 - (Math.hypot(b.x - CX, b.y - CY) - SAUCER) / (R - SAUCER))));
  }
  hazard(s) { this.hazards.push(HAZARDS[s.kind].make(this, s)); }

  // Погасить спичку. У игрока петля доигрывается без него.
  putOut(f, why) {
    if (!f.on) return;
    f.on = false;
    if (f.def.onEnd) f.def.onEnd(this, f);
    this.emit('out', f.x, f.y, { why, live: f === this.live, match: f.type });
    if (f === this.live) {
      f.len = this.t + 1; f.why = why;
      if (why !== 'burnt') this.stats.outs++;
      this.phase = 'after';
    }
  }

  // Беда коснулась поля в круге r. Прошлое не погасить, гаснет только живая спичка. Блюдце укрывает, если беда не бьёт по нему (deep).
  douse(x, y, r, why, deep = false) {
    const f = this.live;
    if (!f || !f.on || this.t < 20 || f.safe > 0 || (f.home && !deep)) return false;
    if (Math.hypot(f.x - x, f.y - y) > r + 5) return false;
    if (f.def.onDouse && f.def.onDouse(this, f, why)) return false;
    if (this.guard > 0) { this.guard--; f.safe = 60; this.stats.saves++; this.emit('guard', f.x, f.y); return false; }
    this.putOut(f, why);
    return true;
  }
  drag(f, dx, dy) { f.x = Math.round(Math.max(4, Math.min(W - 4, f.x + dx)) * 8) / 8; f.y = Math.round(Math.max(4, Math.min(H - 4, f.y + dy)) * 8) / 8; }

  // Встреча двух спичек даёт вспышку. Чем дольше пара не виделась, тем она ярче, поэтому встречу стоит приберечь.
  meet() {
    const L = this.flames, n = L.length, M = this.pairs, now = this.t + 1;
    for (let i = 0; i < n; i++) {
      const a = L[i];
      if (!a.on) continue;
      for (let j = i + 1; j < n; j++) {
        const b = L[j];
        if (!b.on) continue;
        const q = i * SIDE + j;
        this.touch(a, b, a.x, a.y, b.x, b.y, q, M, now);
        if (a.clone) this.touch(a, b, a.clone.x, a.clone.y, b.x, b.y, q + SIDE * SIDE, M, now);
        if (b.clone) this.touch(a, b, a.x, a.y, b.clone.x, b.clone.y, q + SIDE * SIDE * 2, M, now);
      }
    }
  }
  touch(a, b, ax, ay, bx, by, q, M, now) {
    const dx = ax - bx, dy = ay - by, d = dx * dx + dy * dy;
    if (!M[q]) { if (d > 3364) M[q] = now; return; }
    const live = b === this.live;
    if (!live && d >= 676) return;
    const c = Math.min(1, (now - M[q]) / Math.min(a.def.full || FULL, b.def.full || FULL));
    if (live && q < SIDE * SIDE) a.ripe = c;
    if (d >= 676 || c < 0.35 || a.home || b.home) return;
    M[q] = 0; if (live) a.ripe = 0;
    this.flash(a, b, (ax + bx) / 2, (ay + by) / 2, c, live);
  }
  flash(a, b, x, y, c, live) {
    const s = this.stats, A = a.def, B = b.def, link = linkOf(a.type, b.type), k = a.flash * b.flash * Math.min(1.5, Math.sqrt(a.grow * b.grow)) * (link ? 1.25 : 1);      // большие огни вспыхивают шире
    s.flashes++; if (live) { s.liveFlashes++; if (c > 0.9) s.bright++; if (link) s.links++; }
    // Вспышка смешивает нрав обеих спичек: onMeet до взрыва, onFlash после. Поэтому важно, с кем из прошлых встретиться.
    if (A.onMeet) A.onMeet(this, a, x, y); if (B.onMeet) B.onMeet(this, b, x, y);
    const kills = this.boom(x, y, (38 + 32 * c) * k * this.mods.flashR, (10 + 42 * c) * k * this.mods.flashDmg, b, true, Math.max(a.keen, b.keen));
    s.bestFlash = Math.max(s.bestFlash, kills);
    this.emit('flash', x, y, { live, kills, power: c, a: a.type, b: b.type, link });
    if (this.rule.flash) this.rule.flash(this, x, y);
    if (link) c *= 1.5;
    if (A.onFlash) A.onFlash(this, a, c, x, y, b, kills); if (B.onFlash) B.onFlash(this, b, c, x, y, a, kills);
  }

  // Взрыв: жжёт теней, пробивает панцирь, испаряет воду, раздувает лужи. Возвращает, сколько теней сгорело.
  boom(x, y, r, dmg, by, flash = false, keen = 0) {
    this.booms.push({ x, y, r, age: 0, flash, type: by ? by.type : 'plain' });
    if (!flash) this.emit('boom', x, y, { r });
    const was = this.stats.kills;
    this.near(x, y, r, f => this.hurt(f, dmg * (f.chill > 0 ? 1.5 : 1), by, true, keen));
    for (const h of this.hazards) if (HAZARDS[h.kind].boil && Math.hypot(h.x - x, h.y - y) < r + h.r) { h.dead = true; this.emit('steam', h.x, h.y); }
    for (const p of this.pools) if (p.kind !== 'burner' && Math.hypot(p.x - x, p.y - y) < r + p.r) p.flare = 45;
    const b = this.boss;
    if (b && !b.dead && Math.hypot(b.x - x, b.y - y) < r + b.r) {
      if (BOSSES[b.kind].crack) BOSSES[b.kind].crack(this, b);
      if (b.on) this.hurtBoss(b, dmg * 0.6);
    }
    return this.stats.kills - was;
  }
  puff(x, y, r, dmg) { this.booms.push({ x, y, r, age: 0, flash: false, type: 'dust' }); this.near(x, y, r, f => this.hurt(f, dmg, null)); }

  // Помощники для спичек.
  near(x, y, r, fn) { for (const e of this.foes) if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) fn(e); }
  nearest(x, y, r, skip) {
    let best = null, bd = r;
    for (const e of this.foes) {
      if (e.dead || e.def.armor || e.shut || e.ghost || (skip && skip.has(e))) continue;
      const d = Math.sqrt((e.x - x) ** 2 + (e.y - y) ** 2) - e.r;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  zap(by, x, y, e, dmg) { this.emit('zap', x, y, { x2: e.x, y2: e.y, match: by.type }); this.hurt(e, dmg * this.mods.burn, by); }
  // У свечи лужи быстро сохнут, поэтому копить их стоит на дальних подступах.
  puddle(by, x, y, r, life, dmg, kind = 'sulfur') { life = Math.round(life * this.feed * Math.max(0.2, Math.min(1, (Math.hypot(x - CX, y - CY) - 30) / 100))); this.pools.push({ x, y, r, life, life0: life, dmg, by, kind, flare: 0 }); }
  fan(f, n) { if (f.fan < 10) this.emit('fan', f.x, f.y, { flame: f.id }); f.fan = Math.max(f.fan, n); }
  fanNear(f, r, n) { for (const g of this.flames) if (g !== f && g.on && (g.x - f.x) ** 2 + (g.y - f.y) ** 2 < r * r) this.fan(g, n); }
  heal(n) { const k = Math.min(n, this.candleMax - this.candle); if (k > 0) { this.candle += k; this.stats.healed += k; this.emit('heal', CX, CY, { n: k }); } }

  // Разовый удар: у свечи тени набирают силу, поэтому жечь их выгодно издалека.
  hurt(f, dmg, by, pierce = false, keen = 0) { this.burn(f, dmg / (1 + this.hard * f.p * f.p * (1 - keen)), by, pierce); }
  // Урон, в котором сила тени у свечи уже учтена.
  burn(f, dmg, by, pierce) {
    if (f.dead || f.ghost) return;
    if (f.shut || (f.def.armor && !pierce)) { f.hot = 6; return; }
    if (f.chill > 0) dmg *= 1.35;
    if (f.guarded > 0) dmg *= 0.5;
    if (this.rule.mult) dmg *= this.rule.mult(this, f);
    f.hp -= dmg;
    f.hot = 6;
    if (f.hp <= 0) this.kill(f, by);
  }

  kill(f, by) {
    if (f.def.onKill && f.def.onKill(this, f, by)) return;
    f.dead = true;
    this.combo++; this.comboT = 75;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const s = this.stats, away = Math.hypot(f.x - CX, f.y - CY);
    const pts = Math.round(f.def.pts * (f.lead ? 3 : 1) * (f.debt ? 2 : 1) * (1 + Math.min(this.combo, 100) / 20) * (1.4 - 0.4 * f.p));
    this.score += pts;
    s.kills++; s.byFoe[f.kind] = (s.byFoe[f.kind] || 0) + 1;
    if (f.debt) s.debts++;
    if (away > 170) s.far++;
    if (by) { by.kills++; s.byMatch[by.type] = (s.byMatch[by.type] || 0) + 1; if (by.def.onKill) by.def.onKill(this, by, f); }
    const slash = f.slashed === this.t;
    if (by && by === this.live) { this.fuel = Math.min(1, this.fuel + (slash ? 0.1 : 0.05)); if (this.fuel > 0.3) this.tired = false; }
    if (slash) s.slashed++;
    this.emit('kill', f.x, f.y, { kind: f.kind, combo: this.combo, pts, live: by === this.live, debt: f.debt, slash, vx: slash ? f.vx : 0, vy: slash ? f.vy : 0 });
    if (f.def.onDeath) f.def.onDeath(this, f);
    if (this.rule.kill) this.rule.kill(this, f, by);
  }

  burnFoes() {
    const all = this.foes;
    for (let i = 0; i < all.length; i++) {        // список может расти: клубок рождает крошек
      const f = all[i];
      if (f.dead) continue;
      f.age++;
      if (f.hot) f.hot--;
      if (f.chill > 0) f.chill--;
      if (f.guarded > 0) f.guarded--;
      // Холод задерживает тень, но она догоняет свой график: иначе старые повторы промахнутся.
      if (f.slow > 0) { f.slow--; f.lag = Math.min(LAG, f.lag + 0.5); } else if (f.lag > 0) f.lag = Math.max(0, f.lag - 0.35);
      f.p = Math.min(1, (f.age - f.lag) / f.dur);
      f.def.move(f, this);
      if (f.ox || f.oy) { f.ox *= 0.94; f.oy *= 0.94; if (Math.abs(f.ox) + Math.abs(f.oy) < 0.05) f.ox = f.oy = 0; const k = 1 - f.p * f.p; f.x += f.ox * k; f.y += f.oy * k; }
      if (f.def.tick) f.def.tick(this, f);
      const h = heatAt(this, f.x, f.y, f.r, this.hard * f.p * f.p);
      if (h.sum) this.burn(f, h.sum, h.by, h.pierce);
      if (!f.dead && f.p >= 1) {
        f.dead = true;
        if (f.ghost) continue;
        this.candle = Math.max(0, this.candle - f.bite);
        this.leaked.add(f.sid);
        this.stats.leaks++; this.stats.leakBy[f.kind] = (this.stats.leakBy[f.kind] || 0) + 1;
        this.combo = 0; this.comboT = 0;
        this.emit('leak', f.x, f.y, { kind: f.kind, bite: f.bite });
        this.flare();
      }
    }
    keep(all, alive);
  }

  // Укушенная свеча полыхает и сжигает мелочь у порога: одна ошибка стоит каплю-другую воска, а не весь слой сразу.
  flare() {
    if (this.t < this.flareAt) return;
    this.flareAt = this.t + 45;
    this.booms.push({ x: CX, y: CY, r: FLARE, age: 0, flash: false, type: 'candle' });
    this.emit('boom', CX, CY, { r: FLARE });
    this.near(CX, CY, FLARE, f => this.burn(f, 45, null, true));
  }

  hurtBoss(b, dmg) {
    if (b.dead) return;
    b.hp -= dmg; b.hot = 6;
    if (b.hp <= 0) { b.hp = 0; b.dead = true; this.score += 3000; this.stats.bosses++; this.emit('bossDead', b.x, b.y, { kind: b.kind }); }
  }

  // Укус свечи напрямую (боссы).
  bite(n, x, y) {
    this.candle = Math.max(0, this.candle - n); this.stats.bit += n;
    this.emit('leak', x, y, { kind: 'boss', bite: n });
  }
}
