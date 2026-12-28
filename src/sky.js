// Небо одной песни: чистая модель без графики и звука. Одинаково живёт в игре и в проверках.
import { W, BEASTS, flock, place, gone, drifts } from './beasts.js';

export { W };
const FUSE = .07, FLARE = 38, DT = 1 / 60, TAU = Math.PI * 2;
// Всё, что решает трудность: calm и refill это скорость неба и прилёт новых, пока горит цепь; gift это цепь за одну спичку, back за один порыв.
export const RULES = { calm: .4, refill: .03, gift: 15, full: 9, puffs: 3, back: 8 };
export class Sky {
  // notes: ноты песни, bpm: темп, herd: стайки по местам, box: спички в коробке.
  constructor({ notes, bpm, herd, box, H = 520, seed = 1, mods = {}, gift = RULES.gift }) {
    Object.assign(this, { notes, H, box, gift, seed: seed >>> 0 || 1, mods, t: 0, id: 0, n: 0, due: 0, left: 0, e8: 30 / bpm });
    Object.assign(this, { chain: 0, best: 0, total: 0, thrown: 0, puffs: 0, phase: 'play', lamps: [], lit: [], fires: [], flights: [], ev: [] });
    // На коротком экране небо меньше, и фонариков в нём меньше, иначе там было бы легче.
    let spare = Math.round(herd.filter(k => k === 'lamp').length * Math.max(0, 1 - H / 560)); herd = herd.filter(k => k !== 'lamp' || spare-- <= 0);
    this.puffs = this.wind; this.slots = herd.map((kind, i) => ({ kind, wait: i * .12, g: null }));
  }
  rnd() { let a = this.seed = this.seed + 0x6D2B79F5 | 0; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; }
  emit(type, data) { this.ev.push({ type, at: this.t, ...data }); }
  get wind() { return RULES.puffs + (this.mods.puffs || 0); }
  clone() { const { notes, ...rest } = this, c = Object.assign(Object.create(Sky.prototype), structuredClone(rest)); c.notes = notes; return c; }

  // Бросок спички в точку неба.
  throw(x, y) {
    if (this.phase !== 'play' || this.box < 1) return false;
    x = Math.max(8, Math.min(W - 8, x)); y = Math.max(8, Math.min(this.H, y));
    const x0 = W / 2, y0 = this.H + 130, dur = .24 + Math.hypot(x - x0, y - y0) / 1500;
    this.box--; this.thrown++; this.puffs = this.wind;
    this.flights.push({ x0, y0, x1: x, y1: y, t0: this.t, dur });
    this.emit('throw', { x, y, dur });
    return true;
  }
  // Порыв ветра: сдвигает фонарики возле взмаха.
  puff(x, y, dx, dy) {
    if (this.phase !== 'play' || this.puffs < 1) return false;
    const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len; this.puffs--;
    for (const o of this.lamps) {
      const k = Math.max(0, Math.min(1, ((o.x - x) * dx + (o.y - y) * dy) / (len * len))), far = Math.hypot(o.x - x - dx * k, o.y - y - dy * k);
      if (far < 95) { const f = 230 * (1 - far / 130); o.wx += ux * f; o.wy += uy * f; }
    }
    this.emit('puff', { x, y, dx, dy });
    return true;
  }

  fire(x, y, R, hold, more) { const f = { x, y, R, hold, t0: this.t, vx: 0, vy: 0, r: 0, ...more }; this.fires.push(f); return f; }
  light(o) { if (o.state) return; o.state = 1; o.at = this.t; this.lit.push(o); this.emit('lit', { o }); }

  step(dt = DT) {
    this.t += dt; const t = this.t;
    this.fill(dt); this.move(dt);
    for (const f of this.flights) if (!f.done && t >= f.t0 + f.dur) { f.done = true; this.fire(f.x1, f.y1, FLARE + (this.mods.flare || 0), 1.1, { match: true }); this.emit('flare', { x: f.x1, y: f.y1 }); }
    this.flights = this.flights.filter(f => !f.done);
    this.burn(dt); this.play();
    if (this.phase === 'play' && !this.lit.length && !this.fires.length && !this.flights.length) {
      if (this.busy) {
        this.busy = false;
        if (!this.chain) { this.box++; this.emit('miss'); }
        else { this.emit('end', { chain: this.chain }); this.chain = 0; }
      }
      if (!this.box) { this.phase = 'lost'; this.emit('lost'); }
    } else if (this.fires.length || this.flights.length) this.busy = true;
  }

  fill(dt) {
    for (const s of this.slots) {
      if (s.g && s.kind === 'gold') continue;
      if (s.g && this.lamps.filter(o => o.g === s.g).length > s.g.n / 4) continue;
      if (s.g) { s.g = null; s.wait = this.rnd() * .8 + .3; }
      if ((s.wait -= dt * (this.chain ? RULES.refill * (this.mods.refill || 1) : 1)) > 0 || this.lamps.length > 110 || this.phase !== 'play') continue;
      const g = s.g = flock(this, s.kind), b = BEASTS[s.kind];
      for (let i = 0; i < g.n; i++) this.lamps.push({ id: ++this.id, kind: s.kind, g, i, v: g.v, r: b.r, x: 0, y: this.H + 60, a: 0, ox: 0, oy: 0, wx: 0, wy: 0, state: 0, at: 0, size: 1 });
    }
  }
  move(dt) {
    if (this.chain) dt *= RULES.calm + (this.mods.calm || 0);   // пока горит цепь, остальное небо почти замирает
    const seen = new Set(), H = this.H, cats = this.lamps.filter(o => o.kind === 'cat' && !o.state);
    for (const o of this.lamps) {
      if (o.state) continue;   // зажжённый висит на месте и ждёт своей ноты
      const g = o.g;
      if (!seen.has(g)) {
        seen.add(g); g.t += dt;
        if (drifts(g)) {
          g.a += g.w * dt; g.x += g.vx * dt; g.y += g.vy * dt;
          if (g.x < 60 && g.vx < 0 || g.x > W - 60 && g.vx > 0) g.vx *= -1;
          if (g.y < 60 && g.vy < 0 || g.y > H - 60 && g.vy > 0) g.vy *= -1;
        }
      }
      for (const c of cats) { const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy); if (c !== o && d < 130 && d > 34) { o.ox += dx / d * 13 * dt; o.oy += dy / d * 13 * dt; } }
      o.ox += o.wx * dt; o.oy += o.wy * dt; const k = Math.exp(-2.6 * dt); o.wx *= k; o.wy *= k;
      const [x, y, a] = place(g, o.i, this), rise = drifts(g) ? (H + 70 - y) * Math.exp(-Math.max(0, g.t - o.i * .07) * 3.2) : 0;
      o.x = x + o.ox; o.y = y + o.oy + rise; o.a = a;
      if (drifts(g)) { o.x = Math.max(o.r, Math.min(W - o.r, o.x)); if (rise < 2) o.y = Math.max(o.r, Math.min(H - o.r * .5, o.y)); }
    }
    this.lamps = this.lamps.filter(o => o.state || !gone(o.g));
  }
  burn(dt) {
    const t = this.t;
    for (const f of this.fires) {
      f.x += f.vx * dt; f.y += f.vy * dt;
      const a = t - f.t0; f.r = f.R * Math.min(1, a / .16) * (a > f.hold ? Math.max(0, 1 - (a - f.hold) / .25) : 1);
      if (f.to) { const k = Math.min(1, a / f.hold); f.x = f.x0 + (f.to.x - f.x0) * k; f.y = f.y0 + (f.to.y - f.y0) * k - 60 * Math.sin(k * Math.PI); if (k === 1) { this.light(f.to); f.dead = true; } continue; }
      if (a > f.hold + .25) f.dead = true;
      else for (const o of this.lamps) if (!o.state && Math.hypot(o.x - f.x, o.y - f.y) < f.r + o.r * .7) this.light(o);
    }
    this.fires = this.fires.filter(f => !f.dead);
  }

  // Такт песни. Взрыв ждёт своей доли, поэтому салют всегда попадает в ритм.
  play() {
    if (this.phase === 'won') { if (this.lit.length && this.t >= this.due) { this.due = this.t + this.e8 * .5; this.pop(this.t, true); } return; }
    for (let guard = 0; guard < 8; guard++) {
      if (this.left > 1e-6) {
        if (this.t < this.due) return;
        const at = this.due, step = Math.min(1, this.left); this.left -= step; this.due += step * this.e8; this.sub++;
        const q = this.lit.length;
        if (this.left > 1e-6 && (this.sub % 2 === 0 ? q > 2 : q > 7)) this.pop(at, true);
      } else {
        const o = this.lit[0]; if (!o) return;
        const at = Math.max(this.due, o.at + FUSE); if (this.t < at) return;
        this.pop(at, false);
      }
    }
  }
  pop(at, fill) {
    const o = this.lit.shift(), b = BEASTS[o.kind], note = this.notes[this.n % this.notes.length];
    this.lamps.splice(this.lamps.indexOf(o), 1); this.chain++; this.total++; this.best = Math.max(this.best, this.chain);
    this.emit('pop', { at, o, note: fill ? this.notes[(this.n || 1) - 1] : note, n: fill ? -1 : this.n, chain: this.chain, fill });
    this.burst(o, b);
    if (this.phase === 'play' && (o.kind === 'gold' || this.chain % this.gift === 0 && this.box < RULES.full)) { this.box++; this.emit('gift', { x: o.x, y: o.y }); }
    if (this.chain % RULES.back === 0 && this.puffs < this.wind) this.puffs++;   // длинная цепь возвращает ветер
    if (fill) return;
    this.n++; this.sub = 0; const step = Math.min(1, note.d); this.left = note.d - step; this.due = at + step * this.e8;
    if (this.n === this.notes.length) { this.phase = 'won'; this.emit('won', { box: this.box, thrown: this.thrown }); }
  }
  burst(o, b) {
    const { x, y } = o, k = (this.mods.R || 1) * o.size, hold = b.hold * (this.mods.hold || 1), free = () => this.lamps.filter(q => !q.state);
    if (b.burst === 'fly') { const s = o.g.dir, vy = (o.g.slope || 0) * 160; this.fire(x, y, b.R * k, hold, { vx: s * 230, vy, kind: 'crane' }); return; }
    this.fire(x, y, b.R * k, hold, { kind: o.kind, vy: o.kind === 'jelly' ? 11 : 0 });
    if (b.burst === 'hop') free().map(q => [Math.hypot(q.x - x, q.y - y), q]).filter(q => q[0] < 190).sort((p, q) => p[0] - q[0]).slice(0, 2).forEach(([, q]) => this.fire(x, y, 0, .38, { to: q, x0: x, y0: y, kind: 'hop' }));
    if (b.burst === 'rays' || b.burst === 'needles') {
      const n = b.burst === 'rays' ? 5 : 8, v = b.burst === 'rays' ? 430 : 300;
      for (let i = 0; i < n; i++) { const a = o.a + i / n * TAU - TAU / 4; this.fire(x, y, 13 * k, .45, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, kind: b.burst }); }
    }
    if (b.burst === 'pull') for (const q of free()) { const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); if (d < 170 && d > 20) { q.wx += dx / d * 190; q.wy += dy / d * 190; } }
    if (b.burst === 'split' && o.size > .55) for (const s of [-1, 1]) this.lamps.push({ ...o, id: ++this.id, size: o.size * .74, r: o.r * .76, ox: o.ox + s * 14, wx: s * 120, wy: -40, state: 0 });
  }
}
