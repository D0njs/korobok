// Действующие лица кадра: свеча, спички, тени, глаза в темноте, перемотка. Только расставляет фигуры в пачки R.
// Всё считается на месте, без новых массивов и строк: кадр не оставляет мусора.
import { CX, CY, W, H, LOOP } from './sim.js';
import { FOES } from './foes.js';
import { foeCell, CANDLE, PUDDLE, DEBT, LEAD, STICK, HEAD, SPAN } from './art.js';
import { TURN } from './art-foes.js';
import { matchInk, tale } from './art-match.js';
import { walked } from './art-kit.js';
import { Stage } from './art-stage.js';

const sin = Math.sin, cos = Math.cos, hyp = (x, y) => Math.sqrt(x * x + y * y), PI = Math.PI;   // Math.hypot медленный и сорит
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ink = (c1, c2, c3) => ({ c1, c2, c3 });
export const INKS = {                             // краски теней: тело, кромка, глаза
  old: ink([0.36, 0.31, 0.50], [0.74, 0.70, 0.92], [1.0, 0.80, 0.42]),
  fresh: ink([0.42, 0.36, 0.52], [1.0, 0.95, 0.80], [1.15, 1.10, 0.92]),
  debt: ink([0.50, 0.14, 0.16], [1.0, 0.24, 0.16], [1.35, 0.20, 0.10]),
  cold: ink([0.30, 0.45, 0.62], [0.62, 0.90, 1.0], [0.75, 0.95, 1.0]),
  shut: ink([0.70, 0.66, 0.74], [0.80, 0.78, 0.84], [0.2, 0.2, 0.2]),
  mark: ink([0.1, 0, 0], [1.25, 0.26, 0.14], [1, 0.3, 0.2]),
  lead: ink([0.72, 0.20, 0.10], [1.25, 0.86, 0.26], [1, 0.9, 0.6]),
};
const WAX = [1.0, 0.89, 0.68], WAX2 = [1.0, 0.97, 0.86], wax = ink([0, 0, 0], [0, 0, 0], [1.25, 0.50, 0.14]);
const PREV = 4096, MASK = PREV - 1, TITLE = ['plain', 'fat', 'spark'], PEEK = ['mote', 'moth', 'soot', 'spider', 'ball', 'beetle'];

export class Cast {
  constructor(R) {
    this.R = R; this.stage = new Stage(R, this);
    this.px = new Float32Array(PREV); this.py = new Float32Array(PREV); this.qx = new Float32Array(PREV); this.qy = new Float32Array(PREV); this.id = new Int32Array(PREV).fill(-1);
    this.vel = new Float32Array(64); this.lastT = -1; this.lastN = -1; this.run = null; this.mode = '';
    this.X = 0; this.Y = 0; this.VX = 0; this.VY = 0; this.tired = false;   // точка на пути и направление в ней (см. on и pace)
    this.wax = 1; this.halo = 168; this.duck = 0; this.surge = 0; this.dead = 0; this.dawn = 0; this.after = 0; this.open = 0; this.scare = 0; this.cool = new Float32Array(3);
    this.crowd = { run: null, n: 0, low: 0, len: 0, who: new Array(72).fill(null), p: new Float32Array(72 * 4) };   // кто ждёт за краем света: место, размер, должник ли
    this.ghost = { kind: '', def: null, a: 0, side: 1, x0: 0, y0: 0, p: 0, x: 0, y: 0, dur: 1, r: 10, age: 0 };
  }

  frame(run, view, dt) {
    const R = this.R, mode = run ? view.mode : 'title';
    if (run !== this.run) { this.run = run; this.id.fill(-1); this.dead = this.dawn = this.after = 0; this.wax = 1; this.lastT = -1; R.fx.reset(); this.stage.reset(); }
    const tick = run && (run.t !== this.lastT || run.n !== this.lastN);
    if (mode !== this.mode) {
      if (mode === 'choose' || mode === 'end') this.open = 0;
      if (mode === 'choose' && this.mode === 'rewind') { this.after = 1; this.surge = 1.3; }
      if (mode === 'burn') { this.after = this.mode === 'rewind' ? 0.8 : 0; this.scare = 1; R.fx.newLoop(); }   // чиркнули, не дождавшись конца перемотки: нити догорают на ходу
      this.mode = mode;
    }
    R.pull = mode === 'rewind' ? 1 : mode === 'burn' ? 0 : this.after * 0.9; R.gustX = R.gustY = 0; R.beam = 0;
    this.after = Math.max(0, this.after - dt * (mode === 'burn' ? 3 : 1.5)); this.open += dt; this.surge *= Math.exp(-dt * 2.4); this.duck *= Math.exp(-dt * 3.2);
    const alpha = clamp(view.alpha ?? 1, 0, 1);
    if (mode === 'burn') {
      this.stage.ground(run, alpha, dt, tick); if (this.after > 0.01) this.trails(run, LOOP * 0.22 * this.after, this.after * 0.7, false);
      if (this.scare > 0 && run.phase === 'burn') { this.scare -= dt * 4; this.eyes(run, Math.max(0, this.scare)); }   // толпа отпрянула от вспыхнувшей спички
      this.foes(run, alpha, tick, dt); this.stage.boss(run, alpha, tick, dt, 1);
      this.flames(run, alpha, dt); this.stage.air(run, alpha, dt);
    } else if (mode === 'rewind') this.rewind(run, clamp(view.rewind, 0, 1), dt);
    else if (mode === 'choose') { this.eyes(run, 1); if (this.after > 0.01) this.trails(run, LOOP * 0.22 * this.after, this.after, false); }
    else if (mode === 'title') this.title(dt);
    else if (mode === 'end') this.end(run, dt);
    this.candle(run, mode, dt);
    if (run) { this.lastT = run.t; this.lastN = run.n; }
  }

  // ---------- свеча ----------
  candle(run, mode, dt) {
    const R = this.R, t = R.time, k = run ? clamp(run.candle / run.candleMax, 0, 1) : 0.86;
    this.wax += (k - this.wax) * Math.min(1, dt * 5); this.halo += ((mode === 'choose' ? 215 : mode === 'title' ? 185 : 168) - this.halo) * Math.min(1, dt * 3);   // пока выбираешь спичку, свеча светит дальше
    if (run && run.phase === 'lost' && mode !== 'rewind') this.dead = Math.min(1, this.dead + dt * 3); else this.dead = 0;   // погасла и в танце за итогом не горит
    const h = 9 + 37 * this.wax, top = CY + 9 - h, live = 1 - this.dead, low = clamp((0.34 - k) / 0.3, 0, 1);   // чем меньше воска, тем тревожнее огонь
    const fl = 1 + 0.07 * sin(t * 11.3) + 0.05 * sin(t * 17.9) + low * 0.16 * sin(t * 23 + sin(t * 7) * 3);
    const I = live * fl * (1 - 0.72 * this.duck) * (0.72 + 0.28 * this.wax) + this.surge * 0.5, lit = R.fade * (0.10 + 0.16 * this.dead + 0.72 * Math.min(1.15, I));
    for (let i = 0; i < 3; i++) { wax.c1[i] = WAX[i] * lit; wax.c2[i] = WAX2[i] * lit; }
    R.occ(CX, CY + 14, 20, 0.0);
    R.spr(CX, CY + 11, 30, 15, 0, 1, 0, 0, PUDDLE, wax, 1, 0.10 * I, 0, 0);
    R.spr(CX, top - 5 + (h + 5) / 2, 15, (h + 5) / 2, 0, 1, 0, 0, CANDLE, wax, 1, 0.80 * I, 0.2, 0, 0, 0, 1, clamp((h + 5) / 60, 0.1, 1));
    if (I <= 0.02) { if (dt > 0 && R.fx.r() < dt * 26) R.fx.puff(CX, top - 8, 0, -26, 9, 1.6, 0.30); return; }
    const y = top - 8, s = (11 + 2.5 * this.wax) * (0.55 + 0.45 * I) * (1 + this.surge * 0.55), lean = 0.10 * sin(t * 2.3) + 0.06 * sin(t * 5.1) + this.duck * 0.9 * sin(t * 31) + R.gustX * 0.004;
    R.flame(CX + 0.6, y, s, lean, 1.0, 0.70, 0.26, Math.min(1, I + 0.2), 0.37, 1.12, 1.1, 1);
    R.light(CX, y - 6, this.halo + 40 * this.surge, 0.80 * I, 1.0, 0.76, 0.46, 0.055);
    R.light(CX, y - 4, 50, 0.32 * I, 1.0, 0.70, 0.36, 0);
    if (dt > 0) { R.splat(CX, y - 7, 5, 4 * dt * I, 1.0, 0.55, 0.16, dt); if (R.fx.r() < dt * 1.6) R.fx.ember(CX, y - 14, 8, 1, 0.7, 0.3, 0.7); }
  }

  // ---------- путь ----------
  // Точка пути P на дробном тике u: гладкая кривая, ведь за один тик росчерк пролетает 17 единиц. last: последний записанный тик.
  on(P, u, last) {
    u = clamp(u, 0, last); const i = Math.min(Math.floor(u), Math.max(0, last - 1)), t = u - i, a = Math.max(0, i - 1) * 2, b = i * 2, c = Math.min(last, i + 1) * 2, d = Math.min(last, i + 2) * 2, t2 = t * t, t3 = t2 * t;
    const h0 = 2 * t3 - 3 * t2 + 1, h1 = (t3 - 2 * t2 + t) / 2, h2 = 3 * t2 - 2 * t3, h3 = (t3 - t2) / 2;
    this.X = P[b] * h0 + (P[c] - P[a]) * h1 + P[c] * h2 + (P[d] - P[b]) * h3; this.Y = P[b + 1] * h0 + (P[c + 1] - P[a + 1]) * h1 + P[c + 1] * h2 + (P[d + 1] - P[b + 1]) * h3;
  }
  // Средняя скорость у тика u за пять тиков: палец шлёт точки рывками, а клинок обязан быть ровным. Направление в VX, VY.
  pace(P, u, last) {
    const a = Math.max(0, u - 2.5), b = Math.min(last, u + 2.5), i = Math.floor(a), j = Math.min(last - 1, Math.floor(b)), s = a - i, t = b - j; if (b - a < 0.5) { this.VX = this.VY = 0; return 0; }
    const x = P[j * 2] + (P[j * 2 + 2] - P[j * 2]) * t - P[i * 2] - (P[i * 2 + 2] - P[i * 2]) * s, y = P[j * 2 + 1] + (P[j * 2 + 3] - P[j * 2 + 1]) * t - P[i * 2 + 1] - (P[i * 2 + 3] - P[i * 2 + 1]) * s, L = hyp(x, y);
    this.VX = L ? x / L : 0; this.VY = L ? y / L : 0; return L / (b - a);
  }
  // Клинок вдоль пути от тика a до тика b: острый с концов, шире всего ближе к голове.
  slash(P, a, b, last, w, c, al) {
    const B = this.R.blade, n = clamp(Math.ceil((b - a) * 2), 6, 70);
    for (let i = 0; i <= n; i++) {
      const v = i / n, h = w * Math.pow(sin(PI * Math.pow(v, 1.5)), 0.75); this.on(P, a + (b - a) * v, last); this.pace(P, a + (b - a) * v, last);
      this.edge(B, this.X, this.Y, h, 24, c, al, !i);
    }
  }
  // Пара точек ленты поперёк среднего хода (см. pace: там, где огонёк замер, своего направления нет). first: новая лента, старую не продолжать.
  edge(B, x, y, w, soft, c, al, first) {
    const nx = -this.VY * w, ny = this.VX * w;
    if (first) B.cut(); B.vert(x + nx, y + ny, -1, soft, c[0], c[1], c[2], al); if (first) B.cut();
    B.vert(x - nx, y - ny, 1, soft, c[0], c[1], c[2], al);
  }

  // ---------- спички ----------
  flames(run, a, dt) {
    const t = run.t - 1, F = run.flames;
    if (t < 0) return;
    for (let i = 0; i < F.length; i++) {
      const f = F[i], P = f.path, j = Math.min(t, f.len - 1); if (!f.on || walked(P, j + 1) <= j) continue;      // в танце за итогом у недогоревшей спички конца пути нет
      const at = Math.max(0, j - 1 + a); this.on(P, at, j); const x = this.X, y = this.Y;
      const n = (i & 31) * 2, q = Math.min(1, dt * 14), b = Math.max(0, j - 3), V = this.vel;
      V[n] += ((P[j * 2] - P[b * 2]) / 3 - V[n]) * q; V[n + 1] += ((P[j * 2 + 1] - P[b * 2 + 1]) / 3 - V[n + 1]) * q;
      if (f.clone) this.match(run, f, i, W - x, H - y, -V[n], -V[n + 1], j, at, false, dt, W, H, -1);
      this.match(run, f, i, x, y, V[n], V[n + 1], j, at, f === run.live, dt, 0, 0, 1);
    }
  }
  // Один огонёк со следом и древком. (ox, oy, sg) отражает путь для зеркальной спички.
  match(run, f, i, x, y, vx, vy, j, at, live, dt, ox, oy, sg) {
    const R = this.R, m = matchInk(f.type), l = m.light, P = f.path, tm = R.time, id = m.def.id;
    let c = m.rgb; const warm = live && run.warm !== undefined ? clamp(run.warm, 0, 1) : 1;
    if (warm < 0.7) { const q = 1 - warm / 0.7; for (let k = 0; k < 3; k++) this.cool[k] = c[k] + (ICE[k] - c[k]) * q * 0.8; c = this.cool; }
    const fuel = live ? clamp(run.fuel ?? 1, 0, 1) : 1, tired = live && !!run.tired, rush = clamp((hyp(vx, vy) - 6.2) / 5, 0, 1);   // запас росчерка и сам росчерк
    const hot = clamp(f.fire ?? 1, 0.2, 2), fan = (f.fan > 0 ? 1.22 : 1) * (1 + 0.16 * rush), dim = (f.home ? 0.72 : 1) * (0.6 + 0.4 * warm) * (tired ? 0.72 : 0.88 + 0.12 * fuel);
    const size = Math.min(40, (f.r || 15) * (f.grow || 1)) * (live ? 1.02 : 0.84), left = 1 - j / f.len, a = live ? 1 : 0.70;
    const born = clamp(j / 14, 0, 1), flare = born < 1 ? 1 + 0.8 * sin(born * PI) : 1, die = left < 0.05 ? 0.4 + left * 12 : 1, s = size * flare * die * fan * dim * (0.84 + 0.16 * hot);
    // след: горячая лента, в ней ещё можно сжечь
    const n = Math.min(at, Math.round(f.trail || 26)), st = n > 40 ? 3 : 2;
    for (let k = 0, far = 0, seen = 0; ;) {              // шаг выборки по скорости: на росчерке точки чаще
      this.on(P, at - k, j); const u = 1 - k / (n + 1), v = this.pace(P, at - k, j), X = ox + sg * this.X, Y = oy + sg * this.Y;
      this.edge(R.glow, X, Y, 2.5 + 6 * u, 2.4, c, a * (0.12 + 0.50 * u) * (v < 0.1 && k ? 0.25 : 1), !k);
      if (far >= 28) { far -= 28; if (dt > 0 && R.fx.r() < 0.5) R.splat(X, Y, 4.5 + 3 * u, 8 * dt * u * a, c[0], c[1] * 0.8, c[2] * 0.7, 0); if (++seen % 3 === 0) R.light(X, Y, 54, 0.26 * a * u, l[0], l[1] * 0.85, l[2] * 0.7, 0); }
      if (k >= n) break; const q = Math.min(n - k, clamp(9 / (v + 0.01), 0.34, st)); k += q; far += q * Math.max(4, v);
    }
    // клинок: быстрые тики пути за последнюю пятую долю секунды
    for (let k = 0, m = Math.min(at, 13), on = false, z = (live ? 10.5 : 6.5) * Math.min(1.3, size / 15); k <= m; k += 0.34) {
      this.on(P, at - k, j); const q = clamp((this.pace(P, at - k, j) - 5) / 4, 0, 1); if (!q && !on) continue;
      this.edge(R.blade, ox + sg * this.X, oy + sg * this.Y, z * q * Math.pow(1 - k / 13.4, 0.8) * Math.min(1, 0.30 + k * 0.35), 24, c, live ? 1 : 0.62, !on); on = q > 0;
    }
    // древко: у живой спички видно целиком, оно и есть часы петли
    const len = 9 + 36 * left * (id === 'stub' ? 0.6 : id === 'long' ? 1.35 : 1), by = y + size * 0.30, th = id === 'fat' ? 7.5 : id === 'needle' ? 3 : 5;
    R.spr(x + 0.40 * len * 0.5, by + 0.917 * len * 0.5, th, len * 0.5, -0.411, live ? 1 : 0.42, 0, 0, STICK, m.ink, 0.10, 0, 0.5, 1, 0, 1 - clamp(len / 50, 0, 1), 1, 1);
    R.spr(x, by, th * 1.25, th * 1.25, 0, live ? 1 : 0.5, 0, 0, HEAD, m.ink, 0.35, 0.6, 0.3, 1);
    const fl = 1 + 0.06 * sin(tm * 13 + i * 2.1) + 0.05 * sin(tm * 19.7 + i), wind = this.stage.windAt(run, y) + R.gustX * 0.005;
    const lean = Math.atan2(-vx * 0.21 + wind, Math.max(0.35, 1 + vy * 0.12)), stretch = clamp(1.10 + 0.05 * vy + 0.04 * Math.abs(vx), 0.95, 1.5) * m.tall;
    if (live) R.shape(0, x, y, size * 2.1, size * 2.1, 0, 0, 0, 0, c[0], c[1], c[2], 0.26 * fl);
    R.flame(x, by - 1, s * fl, lean, c[0], c[1], c[2], a, 0.13 + i * 0.29, stretch, (live ? 1.10 : 0.94) * (0.8 + 0.2 * Math.min(hot, 1.4)), m.blue);
    tale(R, m, f, i, x, y, by, s, a, left, vx, vy, dt);
    const r = (live ? 150 : 108) * (0.86 + 0.14 * size / 12) * m.far * (0.75 + 0.25 * dim), I = (live ? 1.02 : 0.46) * fl * flare * die * dim * fan;
    R.light(x, y - 4, r, I, l[0], l[1], l[2], 0.06);
    if (dt > 0) {
      const step = hyp(vx, vy), z = clamp(Math.ceil(step / 6), 1, 4);        // на росчерке огонь льётся сплошной полосой, а не каплями
      for (let k = 0; k < z; k++) R.splat(x - vx * k / z, y - size * 0.2 - vy * k / z, size * 0.46, (live ? 12 : 7) * dt * die * fan / Math.sqrt(z), c[0], c[1] * 0.86, c[2] * 0.72, dt * (live ? 0.9 : 0.35) / z);
      if (R.fx.r() < dt * (live ? 11 : 3) * (fan > 1 ? 3 : 1)) R.fx.ember(x, y - 5, 16, c[0], c[1], c[2], live ? 1 : 0.7);
    }
    if (f.safe > 0) { R.shape(1, x, y, size + 13, size + 13, -tm, 6, 0, 8, 0.75, 0.93, 1, 0.8); R.shape(1, x, y, size + 13, size + 13, 0, 0, 0, 0, 0.5, 0.8, 1, 0.3); }
    if (!live) {                                          // чем дольше не виделись, тем ярче выйдет вспышка: вокруг повтора растут лучи
      const L = run.live, p = f.ripe || 0, full = p > 0.97, z = (size + 9) * (full ? 1.5 + 0.08 * sin(tm * 9) : 1.35), near = L && L.on ? clamp(1.7 - hyp(L.x - x, L.y - y) / 110, 0.10, 1) : 0;   // издали лучи еле видны, чтобы не рябило
      if (p > 0.12 && near) R.shape(1, x, y, z, z, 0, 20, p, full ? 16 : 12, 1, 0.92, 0.62, near * (full ? 0.95 : 0.22 + 0.40 * p));
      return;
    }
    // Кольцо вокруг своей спички: по нему её видно в любой толчее, и оно же запас росчерка. Пуст: кольцо краснеет и мигает. В метели снаружи ещё одно, тепло.
    const z = size + 13; if (tired && !this.tired && dt > 0) for (let k = 0; k < 6; k++) R.fx.puff(x, y - 6, (R.fx.r() - 0.5) * 60, -20 - R.fx.r() * 40, 9, 0.7, 0.5); this.tired = tired;
    if (tired) R.shape(1, x, y, z, z, 0, 18, Math.max(0.03, fuel), 0, 1, 0.30, 0.16, 0.65 + 0.35 * sin(tm * 16)); else R.shape(1, x, y, z, z, 0, 18, fuel, 0, 1, 0.94, 0.80, fuel > 0.99 ? 0.6 : 0.95);
    if (run.warm !== undefined && warm < 0.98) R.shape(1, x, y, z + 6, z + 6, 0, 18, warm, 0, 0.55 + 0.45 * warm, 0.85, 1.0 - 0.5 * warm, 0.95);
  }

  // ---------- тени ----------
  foes(run, a, tick, dt) {
    const L = run.foes;
    for (let i = 0; i < L.length; i++) {
      const f = L[i], k = f.uid & MASK;
      if (this.id[k] !== f.uid || f.age < 2) { this.id[k] = f.uid; this.px[k] = this.qx[k] = f.x; this.py[k] = this.qy[k] = f.y; }
      else if (tick) { this.px[k] = this.qx[k]; this.py[k] = this.qy[k]; this.qx[k] = f.x; this.qy[k] = f.y; }
      this.foe(f, this.px[k] + (f.x - this.px[k]) * a, this.py[k] + (f.y - this.py[k]) * a, f.x - this.px[k], f.y - this.py[k], clamp(f.p * 14 + 0.1, 0, 1), 0, dt);
    }
  }
  foe(f, x, y, vx, vy, al, burn, dt) {
    const R = this.R, t = R.time, seed = (f.uid * 0.618) % 1, sc = (0.94 + 0.36 * clamp(f.p, 0, 1)) * (0.7 + 0.3 * al), r = f.r * sc, cold = f.slow > 0 || f.chill > 0, ghost = f.ghost > 0, shut = !!f.shut;
    const set = f.debt ? INKS.debt : cold ? INKS.cold : shut ? INKS.shut : f.fresh ? INKS.fresh : INKS.old;
    const cell = foeCell(shut && f.kind === 'mask' ? 'shut' : f.kind, Math.floor(t * (cold ? 4 : 9) + seed * 4) & 3), turn = TURN[f.kind], fx = !turn && x > CX + 2 ? -1 : 1;
    const rot = turn ? (vx || vy ? Math.atan2(vy, vx) : Math.atan2(CY - y, CX - x)) + PI / 2 : 0.10 * sin(t * 5 + seed * 9);
    const hurt = 1 - f.hp / f.max, hot = f.hot > 0 && !shut ? 0.16 + 0.05 * sin(t * 40) : 0, blink = (t * 0.31 + seed * 3.7) % 1 < 0.035 ? 0 : 1, hop = turn ? 0 : -Math.abs(sin(t * 6 + seed * 7)) * 1.6;
    if (ghost) al *= 0.34 + 0.16 * sin(t * (6 + (90 - f.ghost) * 0.25));
    if (f.debt) { R.shape(0, x, y, r * 2.2, r * 2.2, 0, 12, t * 0.09, 9, 1, 0.22, 0.14, 0.60 * al); R.light(x, y, r * 3.6, 0.30 * al, 1, 0.14, 0.08, 0); }
    else if (f.fresh && !ghost) R.shape(0, x, y, r * 2.05, r * 2.05, 0, 12, -t * 0.05, 10, 1, 0.95, 0.80, 0.24 * al * (0.7 + 0.3 * sin(t * 5 + seed * 6)));
    if (f.def && f.def.aura) R.shape(0, x, y, f.def.aura, f.def.aura, t * 0.2, 6, 0, 34, 0.75, 0.80, 0.45, 0.32 * al);
    if (f.guarded > 0) R.shape(1, x, y, r * 1.55, r * 1.55, -t * 0.8, 6, 0, 9, 0.80, 0.86, 0.45, 0.65 * al);
    R.spr(x, y + hop, r * SPAN * fx, r * SPAN, rot * fx, al, ghost ? 0 : Math.max(burn, hurt * 0.42 + hot), r * 0.045, cell, set, ghost ? 0.9 : f.debt ? 0.62 : f.fresh ? 0.50 : 0.30, shut ? 0 : ghost ? 0.3 : blink * (f.fresh || f.debt ? 1.1 : 0.85), seed, 1);
    if (f.debt) R.spr(x, y + hop, r * SPAN * fx, r * SPAN, 0, al, burn, r * 0.03, DEBT, INKS.mark, 0.9, 1, seed, 0);
    if (f.lead) R.spr(x, y + hop, r * SPAN, r * SPAN, 0, al, burn, 0, LEAD, INKS.lead, 0.9, 1, seed, 0);
    if (!ghost) R.occ(x, y, r * 1.25, 0.95 * al);
    if (f.hot > 0 && dt > 0) {
      if (shut || (f.def && f.def.armor)) { if (R.fx.r() < dt * 22) R.fx.spark(x, y, (R.fx.r() - 0.5) * 240, (R.fx.r() - 0.7) * 200, 1.1, 0.22, 1, 0.96, 0.8); }
      else { if (R.fx.r() < dt * 34) R.fx.ember(x + (R.fx.r() - 0.5) * r, y - r * 0.4, 20, 1, 0.55, 0.2, 0.8); R.splat(x, y - r * 0.2, r * 0.7, 3.2 * dt, 1, 0.42, 0.10, dt * 1.4); }
    }
  }

  // ---------- выбор спички: в темноте один за другим открываются глаза нового слоя ----------
  // bold: 1 толпа смотрит, к нулю разбегается в темноту.
  eyes(run, bold) {
    const R = this.R, V = R.view, N = run.layers.length, C = this.crowd, low = V[1] + V[3] - 246 * R.px - 20;   // ниже лежит коробок со спичками
    if (C.run !== run || C.n !== N || C.low !== low) { C.run = run; C.n = N; C.low = low; this.gather(run, low); }
    const L = run.layers[N - 1], P = C.p;
    for (let i = 0; i < L.length; i++) if (!FOES[L[i].kind]) { const k = this.peek(L[i], 0.25) * bold; if (k > 0) this.stage.omen(L[i], k, low - 6); }
    for (let i = 0; i < C.len; i++) {
      const s = C.who[i], o = i * 4, debt = P[o + 3] > 0, k = this.peek(s, debt ? 0.55 : 0.25) * bold; if (k <= 0) continue;
      const dx = P[o] - CX, dy = P[o + 1] - CY, d = hyp(dx, dy) || 1, m = 1 + ((1 - k) * 22 + (1 - bold) * 30 + sin(R.time * 1.7 + i * 2.3) * 1.5) / d;   // выходит из темноты и переминается
      this.look(s.kind, s.id, P[o + 2], !debt, debt, !!s.lead, CX + dx * m, CY + dy * m, -dx / d, -dy / d, k);
    }
  }
  peek(s, from) { return clamp((this.open - from - (s.t || 0) / LOOP * 0.8) * 4, 0, 1); }
  // Толпа встаёт у своих краёв, но никто никого не закрывает: все расталкиваются, пока не станет просторно. Раз на каждый выбор.
  gather(run, low) {
    const C = this.crowd, P = C.p, N = run.layers.length; C.len = 0;
    for (let n = 0; n < N; n++) for (const s of run.layers[n]) {
      const debt = n < N - 1; if (C.len >= C.who.length || !FOES[s.kind] || (debt && !run.debt.has(s.id))) continue;
      const i = C.len++, o = i * 4, c = cos(s.a), q = sin(s.a), m = Math.min(160 / Math.max(0.01, Math.abs(c)), (q > 0 ? low - CY : 225) / Math.max(0.01, Math.abs(q))) + (s.t || 0) / LOOP * 16;
      C.who[i] = s; P[o] = CX + c * m + i % 5 - 2; P[o + 1] = CY + q * m + i % 3 - 1; P[o + 2] = FOES[s.kind].r * 1.25 + (s.lead ? 4 : 0); P[o + 3] = debt ? 1 : 0;
    }
    const fit = Math.min(1, Math.sqrt(24 / C.len)); for (let i = 0; i < C.len; i++) P[i * 4 + 2] *= fit;
    for (let z = 0; z < 90; z++) for (let i = 0; i < C.len; i++) {
      const o = i * 4, r = P[o + 2]; let x = P[o], y = P[o + 1];
      for (let u = 0; u < o; u += 4) { const dx = x - P[u], dy = y - P[u + 1], need = (r + P[u + 2]) * 1.2, d = hyp(dx, dy) || 1, w = (need - d) / d / 2; if (w > 0) { x += dx * w; y += dy * w; P[u] -= dx * w; P[u + 1] -= dy * w; } }
      const far = 72 + r, d = hyp(x - CX, y - CY + 6) || 1; if (d < far) { x = CX + (x - CX) / d * far; y = CY - 6 + (y - CY + 6) / d * far; }
      y = clamp(y, 62, low - r); const side = far * far - (y - CY + 6) ** 2; if (side > 0 && Math.abs(x - CX) < Math.sqrt(side) - 0.5) x = CX + (x < CX ? -1 : 1) * Math.sqrt(side);   // под самой свечой места нет: в обход
      P[o] = clamp(x, 4 + r, W - 4 - r); P[o + 1] = y;
    }
  }
  // Тень, которая просто смотрит на свечу.
  look(kind, uid, r, fresh, debt, lead, x, y, vx, vy, k) {
    const g = this.ghost; g.kind = kind; g.def = FOES[kind]; g.uid = uid; g.r = r * 1.05; g.p = 0.2; g.hp = g.max = 1; g.slow = g.chill = g.hot = g.ghost = g.guarded = 0; g.shut = false; g.fresh = fresh; g.debt = debt; g.lead = lead;
    const def = g.def; g.def = null; this.foe(g, x, y, vx, vy, k, 0, 0); g.def = def;
  }

  // ---------- перемотка: снимок на длинной выдержке втягивается в свечу ----------
  rewind(run, r, dt) {
    const e = r < 0.5 ? 2 * r * r : 1 - (2 - 2 * r) ** 2 / 2, now = Math.round((1 - e) * (LOOP - 1)), L = run.foes, g = this.ghost;
    for (let i = 0; i < L.length; i++) {                 // уцелевшие тени пятятся в темноту
      const f = L[i], p = f.p - e * LOOP / f.dur; if (p < 0 || !f.def) continue;
      Object.assign(g, f); g.p = p; g.hot = 0; f.def.move(g, run); this.foe(g, g.x, g.y, CX - g.x, CY - g.y, clamp(p * 6, 0, 1) * (1 - e * 0.4), 0, 0);
    }
    this.stage.boss(run, 1, false, dt, 1 - e);
    this.R.fx.replay(now, dt); this.trails(run, now, 1, true);
    this.surge = Math.max(this.surge, e * e * 0.9);
  }
  // Пути партии светящимися лентами от начала до тика now, яркость k; heads: в конце ленты бежит огонёк с хвостом кометы.
  trails(run, now, k, heads) {
    const R = this.R, F = run.flames, st = F.length > 8 ? 5 : 4, many = Math.min(1, 2.5 / Math.sqrt(F.length)); k *= many;   // чем больше путей, тем тоньше каждый, иначе всё сольётся в белое
    for (let i = 0; i < F.length; i++) {
      const f = F[i], P = f.path, last = walked(P, f.len) - 1, m = matchInk(f.type), c = m.rgb, l = m.light, end = Math.min(last, Math.round(now)); if (last < 2) continue;
      const X = P[end * 2], Y = P[end * 2 + 1], top = Math.min(last, end + (heads ? 80 : 0));
      for (let j = top, far = 0; ;) {
        this.on(P, j, last); const past = j > end, near = 1 - clamp(past ? (j - end) / 80 : (end - j) / 90, 0, 1), v = this.pace(P, j, last);
        this.edge(R.glow, this.X, this.Y, (past ? 2 : 7) + (past ? 10 : 5) * near - 2.4 * clamp((v - 6) / 8, 0, 1) * (1 - near), 7, c, k * ((past ? 0 : 0.34) + (past ? 1.09 : 0.75) * near * near) * (v < 0.1 ? 0.3 : 1), j === top);
        if (far >= 150) { far = 0; R.light(this.X, this.Y, 66, 0.20 * k * (past ? near : 1), l[0], l[1], l[2], 0); }
        if (j <= 0) break; const q = Math.min(j, clamp(14 / (v + 0.01), 0.5, st)); j -= q; far += q * v;
      }
      if (!heads) continue;
      const home = clamp(end / 50, 0.35, 1) * many;                       // у свечи огоньки сливаются с ней
      R.flame(X, Y + 4, 13 * clamp(end / 40, 0.5, 1), sin(R.time * 9 + i) * 0.4, c[0], c[1], c[2], clamp(end / 24, 0, 1), i * 0.29, 1.1, 1.2, 0); R.light(X, Y, 120, 0.6 * home, l[0], l[1], l[2], 0.03);
      R.shape(1, X, Y, 26, 26, 0, 0, 0, 0, c[0], c[1], c[2], 0.5 * home);
      if (R.fx.r() < 0.5) R.fx.spark(X, Y, (R.fx.r() - 0.5) * 120, (R.fx.r() - 0.5) * 120, 1.6, 0.4, c[0], c[1], c[2]);
    }
  }

  // ---------- заставка: три спички рисуют петли вокруг свечи, из темноты смотрят тени ----------
  title(dt) {
    const R = this.R, t = R.time * 0.55, ux = Math.min(R.view[2] / 2 - 26, 210), uy = Math.min(R.view[3] / 2 - 40, 330);
    for (let i = 0; i < 3; i++) {
      const m = matchInk(TITLE[i]), c = m.rgb, l = m.light, at = t + i * 2.17;
      let first = 1, X = 0, Y = 0;
      for (let k = 0; k < 40; k++) {
        const q = at - k * 0.021, g = q * (i === 1 ? -1.1 : 1 + i * 0.07), m = 0.72 + 0.28 * sin(q * 0.71 + i * 1.9), x = CX + ux * m * cos(g), y = CY + uy * 0.86 * m * sin(g), dx = X - x, dy = Y - y;
        if (!k) { X = x; Y = y; continue; }
        const L = hyp(dx, dy) || 1, u = 1 - k / 40, w = 2 + 6 * u, nx = -dy / L * w, ny = dx / L * w;
        if (first) { R.glow.cut(); R.glow.vert(X + nx, Y + ny, -1, 2.4, c[0], c[1], c[2], 0.6 * u); R.glow.cut(); first = 0; } else R.glow.vert(x + nx, y + ny, -1, 2.4, c[0], c[1], c[2], 0.6 * u);
        R.glow.vert(x - nx, y - ny, 1, 2.4, c[0], c[1], c[2], 0.6 * u);
        if (k === 1) {
          R.flame(X, Y + 5, 15, Math.atan2(-dx * 0.10, Math.max(0.3, 1 + dy * 0.1)), c[0], c[1], c[2], 1, i * 0.31, 1.15, 1.1, 1); R.light(X, Y, 160, 0.86, l[0], l[1], l[2], 0.05); R.shape(0, X, Y, 30, 30, 0, 0, 0, 0, c[0], c[1], c[2], 0.3);
          if (dt > 0) { R.splat(X, Y - 2, 7.5, 11 * dt, c[0], c[1] * 0.85, c[2] * 0.7, dt * 0.7); if (R.fx.r() < dt * 9) R.fx.ember(X, Y - 5, 16, c[0], c[1], c[2], 1); }
        }
        X = x; Y = y;
      }
    }
    for (let i = 0; i < 9; i++) {
      const w = R.time * 0.11 + i * 0.37, a = i * 2.399 + Math.floor(w) * 1.7, k = clamp(sin((w % 1) * PI) * 2.2, 0, 1), c = cos(a), s = sin(a), m = Math.min((R.view[2] / 2 - 10) / Math.abs(c || 1e-6), (R.view[3] / 2 - 14) / Math.abs(s || 1e-6));
      this.look(PEEK[i % PEEK.length], i * 7 + 3, 13, false, false, false, CX + c * (m + 18 - 26 * k), CY + s * (m + 18 - 26 * k), -c, -s, k);
    }
  }

  // ---------- развязка ----------
  end(run, dt) {
    const R = this.R;
    if (run.phase === 'won') {
      this.dawn = Math.min(1, this.dawn + dt * 1.6); this.surge = Math.max(this.surge, 0.8); R.day = this.dawn * 0.55;
      if (dt > 0 && R.fx.r() < dt * 9) R.fx.firework(30 + R.fx.r() * (W - 60), 40 + R.fx.r() * 400);
      this.trails(run, LOOP - 1, this.dawn * 0.85, false); return;
    }
    const L = run.foes; for (let i = 0; i < L.length; i++) this.foe(L[i], L[i].x, L[i].y, CX - L[i].x, CY - L[i].y, 1, 0, 0);
    this.stage.boss(run, 1, false, dt, 1);
    for (let i = 0; i < 18; i++) {                       // темнота сходится к свече
      const k = clamp((this.open - 0.6 - i * 0.05) * 3, 0, 1), a = i * 2.399, d = 86 + (i * 53) % 190; if (k <= 0) continue;
      this.look(PEEK[i % PEEK.length], i * 5 + 1, 11 + (i % 3) * 3, false, false, false, CX + cos(a) * Math.min(d, 165) * (1 - 0.1 * k), CY + sin(a) * d * 1.25 * (1 - 0.1 * k), -cos(a), -sin(a), k);
    }
  }
}
const ICE = [0.55, 0.80, 1.0];
