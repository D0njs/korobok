// Рисует кадр: небо, город, фонарики, салют, вода с отражением и коробок на мостках.
import * as S from './shaders.js';
import { start, program, texture, target, into, batch } from './gl.js';
import { atlas, noise, shapes, props, PROPS } from './paint.js';
import { BEASTS, W } from './beasts.js';

const hex = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 1.0);
const QUAD = [-1, -1, 1, -1, -1, 1, 1, 1];
const grid = (nx, ny) => { const m = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i / nx * 2 - 1, y = j / ny * 2 - 1, X = x + 2 / nx, Y = y + 2 / ny; m.push(x, y, X, y, x, Y, x, Y, X, y, X, Y); } return m; };
const tail = () => { const m = []; for (let j = 0; j < S.TAIL; j++) m.push(j, -1, j, 1); const e = S.TAIL - 1; m.push(e, 1, 100, -1, 100, -1, 101, -1, 100, 1, 101, 1); return m; };
const MODE = { fish: 1, whale: 1, crane: 2, bee: 2, jelly: 3, dragonHead: 0, dragonTail: 1 };
const PACE = { fish: 9, whale: 2, crane: 6, bee: 26, jelly: 3 };
export const SIZE = { lamp: 25, tall: 25, gold: 32, fish: 25, crane: 32, rabbit: 25, jelly: 27, star: 25, hedgehog: 24, bee: 13, cat: 29, doll: 29, whale: 56, dragonHead: 27, dragonBody: 19, dragonTail: 22 };

export class Stage {
  constructor(canvas, title) {
    const gl = this.gl = start(canvas); this.canvas = canvas; if (!gl) return;
    const P = (v, f) => program(gl, v, f);
    this.p = { sky: P(S.FULL, S.SKY), city: P(S.CITY.vs, S.CITY.fs), sprite: P(S.SPRITE.vs, S.SPRITE.fs), soft: P(S.SOFT.vs, S.SOFT.fs), line: P(S.LINE.vs, S.LINE.fs), boom: P(S.BOOM.vs, S.BOOM.fs),
      bright: P(S.FULL, S.BRIGHT), down: P(S.FULL, S.DOWN), up: P(S.FULL, S.UP), final: P(S.FULL, S.FINAL), flame: P(S.FLAME.vs, S.FLAME.fs), prop: P(S.PROP.vs, S.PROP.fs) };
    this.full = batch(gl, QUAD, [1], 1); this.sprites = batch(gl, grid(7, 5), [4, 4, 4], 140, 1, false); this.soft = batch(gl, QUAD, [4, 4, 2], 1600); this.lines = batch(gl, QUAD, [4, 4], 260);
    this.booms = batch(gl, tail(), [4, 4, 3, 3], 90, S.STARS); this.flames = batch(gl, QUAD, [4, 4], 24); this.prop = batch(gl, QUAD, [4, 4, 4], 40);
    this.noise = texture(gl, noise(), { mip: true, repeat: true });
    const a = atlas(); this.cells = a.cells; this.sheet = a.canvas; this.pic = texture(gl, a.canvas, { mip: true });
    const s = shapes(S.STARS); this.rows = s.rows; this.shape = texture(gl, s.data, { w: S.STARS, h: s.h, format: ['RGBA32F', 'RGBA', 'FLOAT'] });
    this.props = texture(gl, props(title), { mip: true });
    this.t = 0; this.fx = []; this.motes = []; this.shake = 0; this.on = 0; this.night = 0; this.dim = 1; this.dark = 0;
  }

  // Поле 390 точек шириной всегда видно целиком, остальное место занимает пейзаж.
  resize(w, h, dpr, top = 0, bottom = 0) {
    const gl = this.gl, k = Math.min(w / W, h / 640); this.k = k; this.vw = w / k; this.vh = h / k;
    this.low = bottom / k * .7; top /= k; this.H = Math.max(380, Math.min(560, this.vh - 226 - top - this.low)); this.x0 = (this.vw - W) / 2; this.y0 = Math.max(54 + top, this.vh - 172 - this.low - this.H - 4); this.shore = this.y0 + this.H + 4;
    const q = Math.min(dpr, 2, Math.sqrt(1.7e6 / (w * h))); this.pw = Math.round(w * q); this.ph = Math.round(h * q); this.dpp = 1 / (k * q);
    if (this.canvas.width !== this.pw || this.canvas.height !== this.ph) { this.canvas.width = this.pw; this.canvas.height = this.ph; }
    for (const t of this.targets || []) t.free();
    const sh = this.ph * this.shore / this.vh; this.scene = target(gl, this.pw, sh);
    this.mips = [2, 4, 8, 16, 32].map(d => target(gl, this.pw / d, sh / d)); this.ups = [2, 4, 8, 16].map(d => target(gl, this.pw / d, sh / d));
    this.targets = [this.scene, ...this.mips, ...this.ups];
  }
  city(c) {
    const gl = this.gl; if (this.town) for (const t of Object.values(this.town.tex)) gl.deleteTexture(t);
    this.town = { ...c, col: Object.fromEntries(['c0', 'c1', 'c2', 'c3', 'deep', 'tint'].map(k => [k, hex(c[k])])), tex: { pic: texture(gl, c.pic, { mip: true }), win: texture(gl, c.win, { mip: true }) } };
    this.motes = []; for (let i = 0; i < 60; i++) this.air(Math.random() * this.shore, 1);
  }
  // Снег или лепестки сакуры, если город их любит.
  air(y, chance) { const a = this.town.air, snow = a === 'snow'; if (a && Math.random() < chance) this.mote(Math.random() * this.vw, y, (Math.random() - .5) * 30, 26, snow ? 1.3 + Math.random() * 1.5 : 2 + Math.random(), 18, snow ? [.85, .92, 1] : [1, .6, .78], { g: 15, drag: .5, a: snow ? .7 : .85 }); }

  // Салют: o это фонарик, который взорвался.
  boom(x, y, R, look) { this.fx.push({ x, y, R, t0: this.t, seed: Math.random(), hold: 1, kind: 0, row: 0, a: [1, .6, .3], b: [1, .9, .6], ...look }); if (this.fx.length > 88) this.fx.shift(); }
  mote(x, y, vx, vy, size, life, col, more) { if (this.motes.length < 1300) this.motes.push({ x, y, vx, vy, size, life, max: life, col, g: 60, drag: 1.5, kind: 1, a: 1, ...more }); }
  spray(x, y, n, v, col, more) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = v * (.3 + .7 * Math.random()); this.mote(x, y, Math.cos(a) * q, Math.sin(a) * q, 1.4 + Math.random() * 1.6, .35 + Math.random() * .5, col, more); } }

  // view: { sky, links, aim, match, box, on } — всё, что нужно знать о мире в этот миг.
  frame(view, dt) {
    const gl = this.gl, { p, vw, shore, town } = this; if (gl.isContextLost() || !town) return;
    this.t += dt; this.dark += ((view.dark || 0) - this.dark) * (1 - Math.exp(-dt * 3.5)); const t = this.t, V = [vw, shore];
    gl.disable(gl.BLEND); into(gl, this.scene);
    p.sky({ ...town.col, sun: [...town.sun, 0], t, night: this.night, dark: this.dark, aura: town.aura || 0, u_view: V, noise: this.noise, glow: this.ups[3].tex }); this.quad();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const cw = Math.max(780, vw), ch = cw * 320 / 780;
    p.city({ u_view: V, box: [vw / 2 - cw / 2, shore - ch, cw, ch], pic: town.tex.pic, win: town.tex.win, on: this.on, t, dark: this.dark, warm: [1, .72, .34] }); this.quad();
    this.world(view, dt); this.air(-6, dt * 5);
    p.line({ u_view: V, t }); this.lines.draw();
    p.soft({ u_view: V, noise: this.noise }); this.soft.draw();
    p.sprite({ u_view: V, pic: this.pic }); this.sprites.draw();
    p.boom({ u_view: V, shape: this.shape, px: this.dpp }); this.salute(); this.booms.draw();
    this.fly(dt); p.soft({ u_view: V, noise: this.noise }); this.soft.draw();
    if (view.match && !view.match.hand) { this.stick(view.match, V); }
    gl.disable(gl.BLEND); this.bloom();
    into(gl, null, this.pw, this.ph); const U = [vw, this.vh];
    const sx = this.shake * (Math.random() - .5), sy = this.shake * (Math.random() - .5); this.shake *= Math.exp(-9 * dt);
    p.final({ u_view: U, scene: this.scene.tex, bloom: this.ups[0].tex, noise: this.noise, shore: this.shore + sy, t, k: .34, dim: this.dim, deep: town.col.deep, tint: town.col.tint, off: [sx, sy] }); this.quad();
    gl.enable(gl.BLEND); this.front(view, U);
  }
  quad() { this.full.add(0); this.full.draw(); }

  world({ sky, links = [] }, dt) {
    const t = this.t, { x0, y0 } = this;
    for (const l of links) { const c = l.hot ? [1.5, 1.05, .5] : [.95, .72, .45]; this.lines.add(x0 + l.a.x, y0 + l.a.y, x0 + l.b.x, y0 + l.b.y, ...c, l.k * (l.hot ? .95 : .42)); }
    if (!sky) return;
    for (const f of sky.fires) {   // пока видно марево, искры могут поджечь
      if (f.kind === 'hop' || f.R < 20 && f.kind !== 'match') { this.mote(x0 + f.x, y0 + f.y, (Math.random() - .5) * 20, (Math.random() - .5) * 20, 2.4, .35, [1.5, 1, .5]); this.soft.add(x0 + f.x, y0 + f.y, 16, 0, 1, .7, .3, .8, 0, 0); continue; }
      const c = f.look?.a || [1, .6, .3]; this.soft.add(x0 + f.x, y0 + f.y, f.r * 1.7, 0, c[0], c[1], c[2], .1, 0, 0);
      if (f.kind === 'crane') for (let i = 0; i < 3; i++) this.mote(x0 + f.x, y0 + f.y, -f.vx * .15 + (Math.random() - .5) * 60, (Math.random() - .5) * 60, 2.6, .7, i ? [1.5, .8, .3] : c);
      if (Math.random() < .25) this.mote(x0 + f.x + (Math.random() - .5) * f.r * 1.6, y0 + f.y + (Math.random() - .5) * f.r * 1.6, 0, 8, 1.4, .5, c, { g: 14 });
    }
    for (const o of sky.lamps) {
      const x = x0 + o.x, y = y0 + o.y, look = this.look(o), sz = SIZE[look.name] * o.size, lit = o.state ? 1 : 0, fl = 1 + .07 * Math.sin(t * 7 + o.id * 2.4) + .04 * Math.sin(t * 17 + o.id);
      const beat = o.state ? 1 + .1 * Math.sin((t * 30 + o.id)) : 1;
      this.soft.add(x, y, sz * (lit ? 3 : 2.7), 0, ...look.a, (lit ? .27 : .16) * fl, 0, 0);
      this.sprites.add(x, y, sz * beat, o.a, look.cell % 8, look.cell / 8 | 0, look.flip, MODE[look.name] || 0, t * (PACE[look.name] || 2) + o.id * 1.7, fl * (1 - .28 * this.dark * (1 - lit)), lit * (.6 + .4 * Math.sin(t * 40 + o.id)), 0);
      if (o.kind === 'gold') { this.soft.add(x, y, sz * (3.4 + .5 * Math.sin(t * 3)), 0, 1.2, .85, .3, .3, 0, 0); if (Math.random() < .22) { const a = Math.random() * 6.283; this.mote(x + Math.cos(a) * sz, y + Math.sin(a) * sz, Math.cos(a) * 12, Math.sin(a) * 12, 2, .8, [1.7, 1.35, .6], { g: 10 }); } }
      if (lit && Math.random() < .7) this.mote(x, y + sz * .3, (Math.random() - .5) * 90, -30 - Math.random() * 70, 1.8, .4, [1.6, 1.1, .5]);
    }
  }
  // Облик зверя: клетка атласа, цвета салюта, строка контура.
  look(o) {
    const name = o.kind === 'dragon' ? o.i === 0 ? 'dragonHead' : o.i === o.g.n - 1 ? 'dragonTail' : 'dragonBody' : o.kind === 'lamp' && o.id % 3 === 0 ? 'tall' : o.kind, v = o.v % 4, c = this.cells[name] || this.cells.lamp, col = c.colors[v];
    return { name, cell: c.at + v, a: col[0], b: col[1], flip: o.g.dir < 0 && BEASTS[o.kind].way !== 'float' && BEASTS[o.kind].way !== 'string' ? -1 : 1, row: this.rows[name] ?? -1 };
  }
  salute() {
    const { x0, y0, t } = this;
    this.fx = this.fx.filter(f => t - f.t0 < f.hold * 1.35 + .5);
    for (const f of this.fx) {
      const age = t - f.t0; this.booms.add(x0 + f.x, y0 + f.y, f.R, age, f.seed, f.kind, f.hold, f.row, ...f.a, ...f.b);
      if (age < .3) { const k = 1 - age / .3; this.soft.add(x0 + f.x, y0 + f.y, f.R * (.9 + age * 3), 0, .12 + f.a[0], .1 + f.a[1], .08 + f.a[2], k * k * .5, 0, 0); }
    }
  }
  fly(dt) {
    for (const m of this.motes) { const k = Math.exp(-m.drag * dt); m.vx *= k; m.vy = m.vy * k + m.g * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt; }
    this.motes = this.motes.filter(m => m.life > 0 && m.y < this.shore + 40);
    for (const m of this.motes) { const u = m.life / m.max; if (m.kind === 2) this.soft.add(m.x, m.y, m.size * (1.6 - .6 * u), m.rot || 0, ...m.col, m.a * Math.sin(Math.min(1, u * 1.15) * Math.PI * .86), 2, m.seed || 0); else { const v = Math.hypot(m.vx, m.vy); this.soft.add(m.x, m.y, m.size * 2.2 * (.4 + .6 * u), Math.atan2(m.vy, m.vx), ...m.col, m.a * Math.min(1, u * 2.2), 1, Math.min(3, v / 90)); } }
  }
  bloom() {
    const gl = this.gl, { p, mips, ups, scene } = this;
    into(gl, mips[0]); p.bright({ pic: scene.tex, px: [.5 / mips[0].w, .5 / mips[0].h] }); this.quad();
    for (let i = 1; i < mips.length; i++) { into(gl, mips[i]); p.down({ pic: mips[i - 1].tex, px: [.5 / mips[i].w, .5 / mips[i].h] }); this.quad(); }
    let last = mips.at(-1);
    for (let i = ups.length - 1; i >= 0; i--) { into(gl, ups[i]); p.up({ pic: last.tex, add: mips[i].tex, px: [.5 / last.w, .5 / last.h], k: .92 }); this.quad(); last = ups[i]; }
  }

  piece(name, x, y, w, a = 0, alpha = 1, px = .5, py = .5) { const r = PROPS[name]; this.prop.add(x, y, w, w * r[3] / r[2], a, px, py, alpha, r[0] / 1024, r[1] / 1024, r[2] / 1024, r[3] / 1024); }
  stick(m, V) {
    const gl = this.gl; gl.enable(gl.BLEND);
    this.piece('match', m.x, m.y, 9 * m.k, m.a, 1, .5, .04); this.p.prop({ u_view: V, pic: this.props }); this.prop.draw();
    if (m.lit) { this.soft.add(m.x, m.y, 60 * m.k + 16, 0, 1.4, .8, .35, .8, 0, 0); this.p.soft({ u_view: V, noise: this.noise }); this.soft.draw(); this.flames.add(m.x, m.y + 3 * m.k, 26 * m.k * m.lit, m.a * .3 + (m.lean || 0), m.seed || .3, 0, 0, 1); this.p.flame({ u_view: V, noise: this.noise, t: this.t }); this.flames.draw(); }
  }
  // Мостки, коробок и спичка в руке: рисуются поверх воды.
  front({ box, match, aim }, U) {
    const { vw, vh, p } = this, cx = vw / 2, by = vh - 12 - this.low;
    this.piece('deck', cx, vh + 2, Math.max(420, vw * 1.02), 0, 1, .5, 1);
    if (box) {
      const n = Math.min(12, box.n), top = by - 58;
      for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; this.piece('match', cx + k * 10.5, top - 17 - (box.lift === i ? 10 : 0) + Math.abs(k) * .7, 7.5, k * .035, 1, .5, .04); }
      this.piece('box', cx, by, 158 * (1 + .03 * (box.bump || 0)), 0, 1, .5, 1);
    }
    p.prop({ u_view: U, pic: this.props }); this.prop.draw();
    if (aim) {
      for (let i = 1; i < aim.dots.length; i++) { const d = aim.dots[i], k = i / aim.dots.length; this.soft.add(d[0], d[1], 5 - k * 1.5, 0, 1.3, 1, .6, .35 + .65 * k, 0, 0); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + this.t * .9; this.soft.add(aim.X + Math.cos(a) * 38, aim.Y + Math.sin(a) * 38, 5.5, 0, 1.4, 1, .5, .9, 0, 0); }
    }
    p.soft({ u_view: U, noise: this.noise }); this.soft.draw();
    if (match?.hand) this.stick(match, U);
  }
}
