// Рука игрока: снизу чиркаем и бросаем спичку, взмах по небу это порыв ветра.
import { W, BEASTS } from './beasts.js';

const STRIKE = 24, BURN = 4.5;
export class Hand {
  constructor(el, stage, on) {
    this.stage = stage; this.on = on; this.m = null; this.w = null; this.fly = []; this.ash = [];
    const at = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / stage.k, (e.clientY - r.top) / stage.k]; };
    el.addEventListener('pointerdown', e => { if (this.id !== undefined || !on.ready()) return; const [x, y] = at(e); this.id = e.pointerId; el.setPointerCapture?.(e.pointerId); if (y > stage.shore - 30 || !on.wind()) this.m = { x0: x, y0: y, x, y, lit: 0, t: 0 }; else this.w = { x, y, x1: x, y1: y }; e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (e.pointerId !== this.id) return; const [x, y] = at(e); if (this.m) this.drag(x, y); if (this.w) { this.w.x1 = x; this.w.y1 = y; if (Math.hypot(x - this.w.x, y - this.w.y) > 78) this.gust(); } });
    const up = e => { if (e.pointerId !== this.id) return; this.id = undefined; if (this.m) this.release(e.type === 'pointercancel'); if (this.w) { if (Math.hypot(this.w.x1 - this.w.x, this.w.y1 - this.w.y) > 26) this.gust(); this.w = null; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  get rest() { return [this.stage.vw / 2, this.stage.vh - 104 - this.stage.low]; }
  drag(x, y) {
    const m = this.m; m.x = x; m.y = y;
    if (!m.lit && m.y0 - y > STRIKE) { if (!this.on.strike()) { this.m = null; return; } m.lit = .01; m.t = 0; }
  }
  // Куда полетит: чем длиннее взмах, тем выше. Палец остаётся внизу и ничего не закрывает.
  get aim() {
    const m = this.m; if (!m?.lit) return null; const H = this.stage.H, up = Math.max(0, m.y0 - m.y - STRIKE), side = m.x - m.x0;
    return [Math.max(10, Math.min(W - 10, W / 2 + side * 2.3)), Math.max(12, Math.min(H - 14, H - 14 - up * (H - 20) / 165))];
  }
  release(cancel) { const a = this.aim, m = this.m; this.m = null; if (!a || cancel) { if (m?.lit) this.on.drop(); return; } const [x, y] = this.pose(m); this.on.throw(a[0], a[1], x, y); }
  gust() { const w = this.w, s = this.stage; this.w = null; this.on.puff(w.x - s.x0, w.y - s.y0, w.x1 - w.x, w.y1 - w.y); }
  pose(m) { const [x, y] = this.rest; return [x + (m.x - m.x0) * .4, y - Math.min(70, Math.max(0, m.y0 - m.y) * .42)]; }

  step(dt) {
    const m = this.m, s = this.stage;
    if (m?.lit) { m.lit = Math.min(1, m.lit + dt * 6); m.t += dt; if (m.t > BURN) this.release(); }
    for (const f of this.fly) { f.t += dt; const k = Math.min(1, f.t / f.dur); f.k = k; f.x = f.x0 + (f.x1 - f.x0) * k; f.y = f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * 60 * (1 - k * .5); f.a += dt * 15 * f.spin; s.mote(f.x, f.y, (Math.random() - .5) * 40, (Math.random() - .5) * 40, 2.2, .4, [1.5, .85, .35]); if (k === 1) f.dead = true; }
    this.fly = this.fly.filter(f => !f.dead);
  }
  toss(x, y, x0, y0, dur) { const s = this.stage; this.fly.push({ x0, y0, x1: s.x0 + x, y1: s.y0 + y, t: 0, dur, a: 0, spin: x < W / 2 ? -1 : 1 }); }
  // Что нарисовать: спичка в руке, спичка в полёте, пунктир и кольцо прицела.
  get view() {
    const s = this.stage, m = this.m, a = this.aim, f = this.fly[0], out = { match: null, aim: null };
    if (m) { const [x, y] = this.pose(m), lean = a ? Math.atan2(s.x0 + a[0] - x, (y - s.y0 - a[1]) * 1.4) * .8 : 0; out.match = { hand: true, x, y, k: 1.12, a: lean, lit: m.lit * (1 - .35 * m.t / BURN), seed: .3, lean: -lean * .4 };
      if (a) { const X = s.x0 + a[0], Y = s.y0 + a[1], dots = []; for (let i = 0; i <= 15; i++) { const k = i / 15; dots.push([x + (X - x) * k, y - 8 + (Y - y + 8) * k - Math.sin(k * Math.PI) * 60 * (1 - k * .5)]); } out.aim = { x: a[0], y: a[1], X, Y, dots }; } }
    else if (f) out.match = { x: f.x, y: f.y, k: 1.12 - .72 * f.k, a: f.a, lit: 1, seed: .6 };
    return out;
  }
}

// Связная куча под прицелом: кого точно достанет цепь.
export function reach(sky, x, y, flare = 38) {
  const left = new Set(sky.lamps.filter(o => !o.state && o.y < sky.H)), got = [];
  for (const o of left) if (Math.hypot(o.x - x, o.y - y) < flare + o.r * .7) { got.push(o); left.delete(o); }
  const n = got.length; for (let i = 0; i < got.length; i++) for (const o of left) if (Math.hypot(o.x - got[i].x, o.y - got[i].y) < BEASTS[got[i].kind].R * got[i].size * (sky.mods.R || 1) + o.r * .7) { got.push(o); left.delete(o); }
  return { got: new Set(got), first: n };
}
