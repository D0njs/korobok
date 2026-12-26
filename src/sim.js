// Ядро «Коробка». Чистая детерминированная симуляция: без DOM, без Math.random, без времени.
//
// Петля длится LOOP тиков (12 с). В начале каждой петли всё начинается заново: те же тени выходят
// в те же мгновения, прошлые спички (echo) повторяют записанный путь, а игрок ведёт новую.
// С каждой петлёй добавляется ещё один слой теней. Свеча и босс прошлое помнят.
//
// Внешний мир читает поля run (flames, foes, hazards, booms, boss, candle, t, n, phase) и events
// (очищать после чтения), а управляет через strike(id) и step(tx, ty).
import { MATCHES, matchLevel } from './matches.js';
import { FOES, BOSSES, HAZARDS } from './foes.js';
import { BOXES, buildLayer } from './boxes.js';

export const W = 360, H = 600, CX = 180, CY = 300;
export const TPS = 60, LOOP = 720, BEAT = 30;   // 120 ударов в минуту, 24 удара = 8 тактов вальса
export const SAUCER = 44;                       // блюдце: ближе спичка сливается со свечой и не жжёт
export const SPEED = 4.6;                       // предел скорости спички за тик
export const LEASH = 46;                        // насколько палец может обогнать огонёк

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

export class Run {
  // opt: { box, heat, seed, pool:[id], mods:{}, endless }
  constructor(opt) {
    this.opt = opt;
    this.box = BOXES.find(b => b.id === opt.box) || BOXES[0];
    this.heat = opt.heat || 0;
    this.seed = opt.seed >>> 0;
    this.endless = !!opt.endless;
    this.mods = Object.assign({ wax: 0, flashR: 1, flashDmg: 1, trail: 1, choices: 3, speed: 1, burn: 1 }, opt.mods);
    this.loops = 12;
    this.bossAt = 8;                    // босс приходит в девятой петле
    this.pool = opt.pool && opt.pool.length ? opt.pool : MATCHES.map(m => m.id);
    this.candleMax = 10 + this.mods.wax;
    this.candle = this.candleMax;
    this.n = 0;                         // номер текущей петли, с нуля
    this.t = 0;
    this.layers = [buildLayer(this, 0)];
    this.flames = [];
    this.live = null;
    this.boss = null;
    this.score = 0; this.combo = 0; this.comboT = 0; this.bestCombo = 0;
    this.stats = { kills: 0, flashes: 0, leaks: 0, perfect: 0, byFoe: {}, outs: 0 };
    this.debt = new Set();              // кто дошёл до свечи в прошлой петле: он придёт снова
    this.events = [];
    this.reset();
    this.phase = 'choose';
    this.offer = this.makeOffer();
  }

  emit(type, x, y, data) { this.events.push({ type, x, y, ...data }); }

  reset() {
    this.t = 0;
    this.foes = []; this.hazards = []; this.booms = []; this.pools = [];
    this.pairs = new Map();
    this.leaked = new Set();
    this.script = this.layers.flat().sort((a, b) => a.t - b.t || a.id - b.id);
    this.cursor = 0;
    this.fid = 0;
    this.combo = 0; this.comboT = 0;
    for (const f of this.flames) { f.on = true; f.x = f.path[0]; f.y = f.path[1]; f.mem = {}; }
  }

  makeOffer() {
    const r = rng(this.seed ^ Math.imul(this.n + 1, 0x9E3779B1));
    const bag = this.pool.map(id => MATCHES.find(m => m.id === id)).filter(Boolean);
    const out = [];
    while (out.length < this.mods.choices && bag.length) {
      const total = bag.reduce((s, m) => s + m.weight, 0);
      let k = r() * total, i = 0;
      while (i < bag.length - 1 && (k -= bag[i].weight) > 0) i++;
      out.push(bag.splice(i, 1)[0].id);
    }
    return out;
  }

  // Чиркнуть спичкой и начать петлю.
  strike(id) {
    if (this.phase !== 'choose') return false;
    this.reset();
    const f = {
      id: this.flames.length, type: id, echo: false, on: true, len: LOOP,
      path: new Float32Array(LOOP * 2), x: CX, y: CY - SAUCER - 8, mem: {}, kills: 0,
    };
    f.path[0] = f.x; f.path[1] = f.y;
    this.flames.push(f);
    this.live = f;
    for (const g of this.flames) g.lvl = matchLevel(this.flames, g.type);
    if (this.n >= this.bossAt && !this.boss && (!this.endless || (this.n - this.bossAt) % 6 === 0)) {
      this.boss = BOSSES[this.box.boss].make(this);
    }
    this.phase = 'burn';
    this.emit('strike', f.x, f.y, { match: id });
    return true;
  }

  // Один тик. tx, ty: куда тянет палец.
  step(tx, ty) {
    if (this.phase !== 'burn' && this.phase !== 'after') return;
    const t = this.t;
    while (this.cursor < this.script.length && this.script[this.cursor].t <= t) this.spawn(this.script[this.cursor++]);

    for (const f of this.flames) {
      if (!f.on) continue;
      const def = MATCHES.find(m => m.id === f.type);
      f.def = def;
      if (f === this.live) {
        const v = SPEED * (def.speed || 1) * this.mods.speed;
        const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
        const k = d > v ? v / d : 1;
        // Шаг в 1/8 точки: путь хранится без потерь, и повтор совпадает с живой спичкой до бита.
        f.x = Math.round(Math.max(4, Math.min(W - 4, f.x + dx * k)) * 8) / 8;
        f.y = Math.round(Math.max(4, Math.min(H - 4, f.y + dy * k)) * 8) / 8;
        f.path[t * 2] = f.x; f.path[t * 2 + 1] = f.y;
      } else {
        f.x = f.path[t * 2]; f.y = f.path[t * 2 + 1];
      }
      f.home = Math.hypot(f.x - CX, f.y - CY) < SAUCER;
      if (def.tick) def.tick(this, f, t);
      if (t >= f.len - 1) this.putOut(f, 'burnt');
    }
    this.meet();
    for (const b of this.booms) b.age++;
    this.booms = this.booms.filter(b => b.age < 24);
    for (const p of this.pools) p.life--;
    this.pools = this.pools.filter(p => p.life > 0);

    for (const h of this.hazards) HAZARDS[h.kind].tick(this, h);
    this.hazards = this.hazards.filter(h => !h.dead);
    if (this.boss && !this.boss.dead) BOSSES[this.box.boss].tick(this, this.boss, t);
    this.burnFoes();
    if (this.boss && !this.boss.dead) this.burnBoss(this.boss);
    if (this.comboT > 0 && --this.comboT === 0) { this.emit('comboEnd', 0, 0, { combo: this.combo }); this.combo = 0; }

    if (this.candle <= 0) { this.phase = 'lost'; this.emit('lost', CX, CY); return; }
    if (this.boss && this.boss.dead && !this.boss.done) {
      this.boss.done = true;
      if (!this.endless) { this.win(); return; }
      this.boss = null;
    }
    this.t++;
    if (this.t >= LOOP) this.endLoop();
  }

  win() {
    this.phase = 'won';
    this.left = this.loops - this.n - 1;            // сколько спичек осталось в коробке
    this.score += this.left * 500 + this.candle * 100;
    this.emit('won', CX, CY, { left: this.left });
  }

  endLoop() {
    const clean = this.leaked.size === 0;
    if (clean) { this.stats.perfect++; this.score += 200; }
    this.debt = this.leaked;
    if (this.live) { this.live.echo = true; this.live = null; }
    this.emit('loop', CX, CY, { clean, n: this.n });
    this.n++;
    if (!this.endless && this.n >= this.loops) { this.phase = 'lost'; this.emit('lost', CX, CY, { boss: true }); return; }
    if (this.endless && this.flames.length >= 16) this.flames.shift();
    this.layers.push(buildLayer(this, this.n));
    this.offer = this.makeOffer();
    this.phase = 'choose';
  }

  spawn(s) {
    if (HAZARDS[s.kind]) { this.hazards.push(HAZARDS[s.kind].make(this, s)); return; }
    const def = FOES[s.kind], [x0, y0] = edge(s.a);
    const f = {
      uid: this.fid++, sid: s.id, kind: s.kind, def, a: s.a, x0, y0, x: x0, y: y0, p: s.p || 0, age: 0,
      dur: (s.beats || def.beats) * BEAT, hp: def.hp, max: def.hp, r: def.r, slow: 0, push: 0, side: s.side || 1,
      hot: 0, fresh: s.layer === this.n, debt: this.debt.has(s.id), dead: false,
    };
    def.move(f, this);
    this.foes.push(f);
    this.emit('spawn', f.x, f.y, { kind: s.kind });
  }

  // Погасить спичку. У игрока петля доигрывается без него.
  putOut(f, why) {
    if (!f.on) return;
    f.on = false;
    if (f.def && f.def.onEnd) f.def.onEnd(this, f);
    this.emit('out', f.x, f.y, { why, live: f === this.live, match: f.type });
    if (f === this.live) {
      f.len = this.t + 1; f.why = why;
      if (why !== 'burnt') this.stats.outs++;
      this.phase = 'after';
    }
  }

  // Беда коснулась поля в круге r. Прошлое не погасить, гаснет только живая спичка.
  douse(x, y, r, why) {
    const f = this.live;
    if (!f || !f.on || this.t < 20) return false;
    if (Math.hypot(f.x - x, f.y - y) > r + 5) return false;
    if (f.def && f.def.onDouse && f.def.onDouse(this, f, why)) return false;
    this.putOut(f, why);
    return true;
  }

  // Встреча двух спичек даёт вспышку. Пара снова взводится, когда разойдётся.
  meet() {
    const L = this.flames.filter(f => f.on);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], key = a.id * 1000 + b.id;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const st = this.pairs.get(key) || 0;        // 0: пара ещё не взведена, 1: взведена
      if (!st) { if (d > 58) this.pairs.set(key, 1); continue; }
      if (d < 20 && !a.home && !b.home) {
        this.pairs.set(key, 0);
        const k = (a.def.flash || 1) * (b.def.flash || 1);
        this.stats.flashes++;
        this.emit('flash', (a.x + b.x) / 2, (a.y + b.y) / 2, { live: a === this.live || b === this.live });
        this.boom((a.x + b.x) / 2, (a.y + b.y) / 2, 62 * k * this.mods.flashR, 45 * k * this.mods.flashDmg, a, true);
        for (const f of [a, b]) if (f.def.onFlash) f.def.onFlash(this, f);
      }
    }
  }

  // Взрыв: жжёт теней, пробивает панцирь, испаряет воду.
  boom(x, y, r, dmg, by, flash = false) {
    this.booms.push({ x, y, r, age: 0, flash, type: by ? by.type : 'plain' });
    if (!flash) this.emit('boom', x, y, { r });
    for (const f of this.foes) if (!f.dead && Math.hypot(f.x - x, f.y - y) < r + f.r) this.hurt(f, dmg, by, true);
    for (const h of this.hazards) if (HAZARDS[h.kind].boil && Math.hypot(h.x - x, h.y - y) < r + h.r) { h.dead = true; this.emit('steam', h.x, h.y); }
    const b = this.boss;
    if (b && !b.dead && b.on && Math.hypot(b.x - x, b.y - y) < r + b.r) this.hurtBoss(b, dmg * 0.6);
  }

  hurt(f, dmg, by, pierce = false) {
    if (f.dead) return;
    if (f.def.armor && !pierce) { f.hot = 6; return; }
    f.hp -= dmg / (1 + 1.5 * f.p);                // у свечи тени набирают силу
    f.hot = 6;
    if (f.hp <= 0) this.kill(f, by);
  }

  kill(f, by) {
    f.dead = true;
    this.combo++; this.comboT = 75;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const pts = Math.round(f.def.pts * (1 + Math.min(this.combo, 100) / 20) * (1.4 - 0.4 * f.p));
    this.score += pts;
    this.stats.kills++; this.stats.byFoe[f.kind] = (this.stats.byFoe[f.kind] || 0) + 1;
    if (by) { by.kills++; if (by.def && by.def.onKill) by.def.onKill(this, by, f); }
    this.emit('kill', f.x, f.y, { kind: f.kind, combo: this.combo, pts, live: by === this.live, debt: f.debt });
    if (f.def.onDeath) f.def.onDeath(this, f);
  }

  // Сколько урона получает круг (x, y, r) от огня за тик и от кого.
  heatAt(x, y, r) {
    let sum = 0, by = null, pierce = false;
    for (const f of this.flames) {
      if (!f.on) continue;
      const d = f.def, R = (d.r || 15) * (f.grow || 1);
      let dmg = 0;
      if (!f.home && Math.hypot(f.x - x, f.y - y) < R + r) dmg = d.burn || 1;
      else {
        const n = (d.trail || 26) * this.mods.trail;
        for (let k = 5; k <= n; k += 5) {
          const i = (this.t - k) * 2;
          if (i < 0) break;
          if (Math.hypot(f.path[i] - x, f.path[i + 1] - y) < 6 + r && Math.hypot(f.path[i] - CX, f.path[i + 1] - CY) >= SAUCER) {
            dmg = d.trailBurn || 0.35; break;
          }
        }
      }
      if (dmg) { sum += dmg * this.mods.burn; if (!by || f === this.live) by = f; if (d.pierce) pierce = true; }
    }
    for (const p of this.pools) if (Math.hypot(p.x - x, p.y - y) < p.r + r) { sum += p.dmg; by = by || p.by; }
    return { sum, by, pierce };
  }

  burnFoes() {
    for (const f of this.foes) {
      if (f.dead) continue;
      f.age++; if (f.hot) f.hot--;
      f.p += (f.slow > 0 ? 0.45 : 1) / f.dur;
      if (f.slow > 0) f.slow--;
      f.def.move(f, this);
      const h = this.heatAt(f.x, f.y, f.r);
      if (h.sum) this.hurt(f, h.sum, h.by, h.pierce);
      if (!f.dead && f.p >= 1) {
        f.dead = true;
        this.candle = Math.max(0, this.candle - f.def.bite);
        this.leaked.add(f.sid);
        this.stats.leaks++;
        this.combo = 0; this.comboT = 0;
        this.emit('leak', f.x, f.y, { kind: f.kind, bite: f.def.bite });
      }
    }
    this.foes = this.foes.filter(f => !f.dead);
  }

  burnBoss(b) {
    if (!b.on) return;
    const h = this.heatAt(b.x, b.y, b.r);
    if (h.sum) this.hurtBoss(b, h.sum);
  }

  hurtBoss(b, dmg) {
    if (b.dead) return;
    b.hp -= dmg; b.hot = 6;
    if (b.hp <= 0) { b.hp = 0; b.dead = true; this.score += 3000; this.emit('bossDead', b.x, b.y, { kind: b.kind }); }
  }

  // Укус свечи напрямую (боссы).
  bite(n, x, y) {
    this.candle = Math.max(0, this.candle - n);
    this.emit('leak', x, y, { kind: 'boss', bite: n });
  }
}
