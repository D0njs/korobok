// Искры, пепел, пар, вспышки и всё, что случается по событиям ядра. Частицы лежат в плоских массивах.
import { CX, CY, W, H, LOOP } from './sim.js';
import { foeCell, SPAN } from './art.js';
import { FLIP, TURN } from './art-foes.js';
import { INKS } from './art-cast.js';
import { matchInk } from './art-match.js';
import { poseBoss } from './art-boss.js';

const N = 2000, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
const SPARK = 1, GLOW = 0, ASH = 2, SMOKE = 3, MOTE = 13, DROP = 14, GLINT = 5;
const F = 13;                                     // x y vx vy life max size type r g b drag grav
const C = 14, HALF = 0.62, WHOLE = 0.52;          // останки: x y r осталось длит зеркало зерно кадр угол разрез vx vy вращение запас
const pool = (n, k) => { const d = new Float32Array(n * k); return { d, n, k, i: 0, add() { const o = this.i * k; this.i = (this.i + 1) % n; return o; } }; };

export class Fx {
  constructor(R) {
    this.R = R; this.seed = 7;
    this.p = pool(N, F);
    this.pops = pool(32, 9);                      // свет: x y r сила rgb t длит
    this.rings = pool(48, 11); this.top = 1;      // x y r t длит вид a rgb слой (0: под тенями); вид 30: черта под углом a
    this.ghosts = pool(96, C); this.kinds = new Array(96).fill('mote'); this.sets = new Array(96).fill(INKS.old);
    this.zaps = pool(16, 9);                      // x y x2 y2 t длит rgb
    this.pushes = pool(4, 5); this.kills = new Float32Array(600 * 3); this.killN = 0; this.quake = 0; this.loopN = -1; this.late = pool(12, 4); this.loops = pool(6, 4); this.cuts = pool(8, 4); this.cutF = new Array(8).fill(null);   // cuts: росчерк целиком: от тика, до тика, осталось, сила
    this.bossDead = null;
  }
  r() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return (this.seed >>> 8) / 16777216; }
  reset() { this.p.d.fill(0); this.pops.d.fill(0); this.rings.d.fill(0); this.ghosts.d.fill(0); this.zaps.d.fill(0); this.pushes.d.fill(0); this.late.d.fill(0); this.loops.d.fill(0); this.cuts.d.fill(0); this.killN = 0; this.quake = 0; this.bossDead = null; }

  part(x, y, vx, vy, life, size, type, r, g, b, drag, grav) {
    const o = this.p.add(), d = this.p.d;
    d[o] = x; d[o + 1] = y; d[o + 2] = vx; d[o + 3] = vy; d[o + 4] = d[o + 5] = life; d[o + 6] = size; d[o + 7] = type; d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = drag; d[o + 12] = grav;
  }
  spark(x, y, vx, vy, size, life, r, g, b) { this.part(x, y, vx, vy, life * (0.7 + 0.6 * this.r()), size, SPARK, r, g, b, 2.6, 60); }
  ember(x, y, spread, r, g, b, k) { const q = this.r(); this.part(x + (this.r() - 0.5) * spread * 0.7, y, (this.r() - 0.5) * spread * 1.6, -26 - this.r() * 46, 0.5 + q * 0.9, (0.7 + this.r() * 0.9) * k, GLOW, r, g * 0.9, b * 0.75, 0.9, -16); }
  ash(x, y, v) { this.part(x, y, (this.r() - 0.5) * v, (this.r() - 0.7) * v, 0.9 + this.r() * 0.9, 1.6 + this.r() * 2.2, ASH, 0.55, 0.5, 0.52, 1.6, 22); }
  puff(x, y, vx, vy, size, life, al, r = 0.75, g = 0.72, b = 0.78) { this.part(x, y, vx, vy, life, size, SMOKE, r * al, g * al, b * al, 1.1, -10); }
  flake(x, y, v, r, g, b) { this.part(x, y, (this.r() - 0.5) * v, 8 + this.r() * v, 0.9, 1.5, GLOW, r * 0.8, g * 0.8, b * 0.8, 0.5, 12); }
  drop(x, y, vx, vy, size, life, r, g, b) { this.part(x, y, vx, vy, life, size, DROP, r, g, b, 0.2, 150); }
  glint(x, y, size, c) { this.part(x, y, 0, 0, 0.42, size, GLINT, c[0], c[1], c[2], 0, 0); }
  pop(x, y, r, i, c, dur) { const o = this.pops.add(), d = this.pops.d; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = i; d[o + 4] = c[0]; d[o + 5] = c[1]; d[o + 6] = c[2]; d[o + 7] = dur; d[o + 8] = dur; }
  ring(x, y, r, dur, type, a, c, k = 1) { if (this.R.calm) k *= 0.22; const o = this.rings.add(), d = this.rings.d; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = 0; d[o + 4] = dur; d[o + 5] = type; d[o + 6] = a; d[o + 7] = c[0] * k; d[o + 8] = c[1] * k; d[o + 9] = c[2] * k; d[o + 10] = this.top; }
  zap(x, y, x2, y2, dur, c) { const o = this.zaps.add(), d = this.zaps.d; d[o] = x; d[o + 1] = y; d[o + 2] = x2; d[o + 3] = y2; d[o + 4] = d[o + 5] = dur; d[o + 6] = c[0]; d[o + 7] = c[1]; d[o + 8] = c[2]; }
  push(x, y, r, v) { const o = this.pushes.add(), d = this.pushes.d; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = v; d[o + 4] = 1; }
  burst(x, y, n, v, size, life, c) { for (let i = 0; i < n; i++) { const a = this.r() * TAU, q = v * (0.35 + this.r() * 0.75); this.spark(x, y, cos(a) * q, sin(a) * q, size, life, c[0], c[1], c[2]); } }
  dust(x, y, r) { this.ring(x, y, r * 1.25, 0.32, 4, 0.16, DUST); this.pop(x, y, r * 2.4, 0.6, DUST, 0.28); this.burst(x, y, 9, r * 4, 1.2, 0.35, DUST); for (let k = 0; k < 4; k++) this.puff(x, y, (this.r() - 0.5) * 90, (this.r() - 0.5) * 90, 10, 0.7, 0.5, 0.9, 0.75, 0.5); }
  firework(x, y) { const c = GOLDS[this.r() * GOLDS.length | 0]; this.burst(x, y, 26, 150, 1.5, 0.7, c); this.ring(x, y, 34, 0.5, 5, 0, c); this.pop(x, y, 120, 0.7, c, 0.5); }

  // Останки тени. nx, ny: сторона разреза (0, 0: тень сгорает целиком), vx, vy и spin: куда летит половина.
  corpse(e, r, seed, frame, nx, ny, vx, vy, spin) {
    const o = this.ghosts.add(), d = this.ghosts.d, rot = TURN[e.kind] ? Math.atan2(CY - e.y, CX - e.x) + Math.PI / 2 : 0, flip = e.x > CX + 2 && FLIP[e.kind] ? -1 : 1, c = cos(rot), s = sin(rot);
    d[o] = e.x; d[o + 1] = e.y; d[o + 2] = r; d[o + 3] = d[o + 4] = nx || ny ? HALF : WHOLE; d[o + 5] = flip; d[o + 6] = seed; d[o + 7] = frame; d[o + 8] = rot;
    d[o + 9] = nx || ny ? Math.atan2(ny * c - nx * s, (nx * c + ny * s) * flip) - 2 * TAU : 0; d[o + 10] = vx; d[o + 11] = vy; d[o + 12] = spin;
    this.kinds[o / C] = e.kind; this.sets[o / C] = e.debt ? INKS.debt : INKS.old;
  }

  event(e) {
    const calm = this.R.calm, m = calm ? 0.35 : 1;
    switch (e.type) {
      case 'kill': {
        const p = Math.max(0, Math.min(1, 1 - (Math.hypot(e.x - CX, e.y - CY) - 48) / 230)), foe = this.R.foeR(e.kind) * 1.35 * (0.94 + 0.36 * p), seed = this.r(), frame = Math.floor(this.r() * 4), own = e.live ? 1 : 0.6;
        if (e.slash) {                             // разрублена: половины летят по ходу удара и расходятся, края раскалены
          const v = 70 + this.r() * 70, w = 46 + this.r() * 34, q = 0.8 + this.r() * 1.6;
          this.corpse(e, foe, seed, frame, -e.vy, e.vx, e.vx * v - e.vy * w, e.vy * v + e.vx * w, q); this.corpse(e, foe, seed, frame, e.vy, -e.vx, e.vx * v * 0.7 + e.vy * w, e.vy * v * 0.7 - e.vx * w, -q);
          this.ring(e.x, e.y, foe * (e.live ? 3.6 : 2.6), 0.18, 30, Math.atan2(e.vy, e.vx), PALE);
          for (let k = 0; k < 12 * own; k++) { const a = Math.atan2(e.vy, e.vx) + (this.r() - 0.5) * 1.1, z = 90 + this.r() * 260; this.spark(e.x, e.y, cos(a) * z, sin(a) * z, 1.5, 0.4, 1, 0.72, 0.30); }
        } else { this.corpse(e, foe, seed, frame, 0, 0, 0, -13, 0); this.burst(e.x, e.y, 6 + Math.min(8, e.combo || 0) * own, 130, 1.4, 0.42, FIRE); }
        for (let k = 0; k < 4 * own; k++) this.ash(e.x, e.y, 70);
        this.pop(e.x, e.y, 92, 0.85 * own, FIRE, 0.30); this.ring(e.x, e.y, foe * 1.9, 0.26, 4, 0.10, FIRE, own);
        const K = (this.killN % 600) * 3; this.kills[K] = this.R.now; this.kills[K + 1] = e.x; this.kills[K + 2] = e.y; this.killN++;
        break;
      }
      case 'hit': {                                // удар, который не убил: искры о броню
        const a0 = Math.atan2(e.vy, e.vx), n = e.live ? 14 : 5;
        for (let k = 0; k < n; k++) { const a = a0 + Math.PI + (this.r() - 0.5) * 2.4, z = 80 + this.r() * 220; this.spark(e.x - e.vx * 8, e.y - e.vy * 8, cos(a) * z, sin(a) * z, 1.4, 0.32, 1, 0.95, 0.8); }
        this.ring(e.x, e.y, e.live ? 24 : 15, 0.22, 5, 8, PALE); this.pop(e.x, e.y, 90, e.live ? 1 : 0.5, PALE, 0.2); if (e.live) this.quake = Math.max(this.quake, 2.5 * m); break;
      }
      case 'cut': {                                // росчерк удался: весь его след вспыхивает ещё раз
        const run = this.R.cast.run, last = run ? run.t - 1 : 0; let f = null; if (run && last > 0) for (let i = 0; i < run.flames.length; i++) { const g = run.flames[i]; if (g.x === e.x && g.y === e.y) f = g; } if (!f) break;
        const P = f.path, big = Math.min(1, e.n / 7), K = this.R.cast, end = Math.min(last, f.len - 1); let b = end, a, vx = 0, vy = 0;
        while (b > end - 6 && K.pace(P, b, end) < 5) b--;
        for (a = b; a > 0 && b - a < 44; a--) { if (K.pace(P, a, end) < 5 || K.VX * vx + K.VY * vy < 0) break; vx = K.VX; vy = K.VY; }
        if (b - a < 2) break;
        const o = this.cuts.add(), d = this.cuts.d; d[o] = a; d[o + 1] = b; d[o + 2] = 0.42; d[o + 3] = (e.live ? 1 + big * 0.5 : 0.55) * (calm ? 0.6 : 1); this.cutF[o / 4] = f;
        if (!e.live) break;
        this.quake = Math.max(this.quake, (3 + 4 * big) * m); this.ring(e.x, e.y, 30 + 26 * big, 0.36, 5, 9 + Math.min(8, e.n), GOLD); this.ring(e.x, e.y, 60 + 50 * big, 0.42, 4, 0.08, SUN); this.pop(e.x, e.y, 240, (0.9 + big) * (calm ? 0.45 : 1), SUN, 0.45); this.push(e.x, e.y, 90, 380);
        for (let i = a; i <= b; i++) for (let k = 0; k < 3; k++) { const q = (this.r() - 0.5) * 260; this.spark(P[i * 2], P[i * 2 + 1], -vy * q + (this.r() - 0.5) * 60, vx * q + (this.r() - 0.5) * 60, 1.3, 0.5, 1, 0.78, 0.36); }
        break;
      }
      case 'flash': {                              // своя встреча: печатная вспышка на пол-стола; чужие вспыхивают под тенями и тише
        const w = e.power ?? 1, z = 0.45 + 0.55 * w, r = 40 + 34 * w;
        if (e.live) {
          this.ring(e.x, e.y, r * 1.42, 0.40, 5, 13, RED); this.ring(e.x, e.y, r * 1.12, 0.50, 5, 17, GOLD); this.ring(e.x, e.y, r * 2.0, 0.5, 4, 0.07, SUN); this.ring(e.x, e.y, r * 1.75, 0.36, 12, 26, SUN);
          this.pop(e.x, e.y, 340 * z, 2.0 * z * (calm ? 0.42 : 1), PALE, 0.62); this.burst(e.x, e.y, 70 * z, 330 * z, 1.9, 0.6, SUN); this.push(e.x, e.y, 130, 820 * z); this.quake = Math.max(this.quake, 7 * m * z);
        } else {
          this.top = 0; this.ring(e.x, e.y, r * 0.78, 0.36, 5, 11, FLAME); this.ring(e.x, e.y, r * 1.15, 0.36, 4, 0.05, FIRE, 0.7); this.top = 1;
          this.pop(e.x, e.y, 170 * z, 0.95 * z * (calm ? 0.5 : 1), FIRE, 0.36); this.burst(e.x, e.y, 14 * z, 200 * z, 1.5, 0.45, SUN);
        }
        break;
      }
      case 'boom': {
        const r = e.r || 60, f = this.R.cast.run && this.R.cast.run.live, own = !!f && Math.hypot(f.x - e.x, f.y - e.y) < 6, k = own ? 1 : 0.55;
        this.top = own ? 1 : 0; this.ring(e.x, e.y, r * (own ? 1.12 : 0.8), 0.42, 5, 11, own ? EMBER : FLAME); this.ring(e.x, e.y, r * 1.12, 0.45, 4, own ? 0.09 : 0.05, FIRE, own ? 1 : 0.7); this.top = 1;
        this.pop(e.x, e.y, r * (own ? 3 : 2.2), 1.7 * k * (calm ? 0.45 : 1), FIRE, 0.5); this.burst(e.x, e.y, 46 * k, r * 4 * k, 1.8, 0.6, FIRE); this.push(e.x, e.y, r * 1.6, 700 * k); for (let i = 0; i < 8 * k; i++) this.puff(e.x, e.y, (this.r() - 0.5) * 110, (this.r() - 0.5) * 110, 16, 0.9, 0.5); if (own) this.quake = Math.max(this.quake, 6 * m); break;
      }
      case 'leak': {
        const n = Math.min(4, e.bite || 1), x = e.x, y = e.y; this.R.cast.duck = Math.min(1, 0.55 + n * 0.2); this.quake = Math.max(this.quake, (2.5 + n * 1.6) * m);
        this.ring(CX, CY, 96, 0.55, 4, 0.16, BLOOD); this.pop(CX, CY, 210, 0.9, BLOOD, 0.45);
        for (let k = 0; k < 14; k++) { const q = this.r(); this.part(x + (this.r() - 0.5) * 16, y + (this.r() - 0.5) * 16, (CX - x) * (1.6 + q * 2.4), (CY - 26 - y) * (1.6 + q * 2.4), 0.34, 5 + q * 4, SMOKE, 0.10, 0.05, 0.12, 0.4, 0); }
        for (let k = 0; k < 9; k++) this.drop(CX + (this.r() - 0.5) * 16, CY - 24, (this.r() - 0.5) * 130, -50 - this.r() * 70, 2 + this.r() * 1.5, 0.6, 1, 0.88, 0.66);
        break;
      }
      case 'out': {
        const wet = e.why !== 'burnt', big = e.live ? 1 : 0.6;
        for (let k = 0; k < (wet ? 16 : 7) * big; k++) this.puff(e.x + (this.r() - 0.5) * 12, e.y - 4, (this.r() - 0.5) * (wet ? 70 : 16), -22 - this.r() * 34, 10 + this.r() * 9, 0.8 + this.r() * 0.9, wet ? 0.75 : 0.45);
        if (wet && e.live) { this.ring(e.x, e.y, 46, 0.45, 4, 0.10, COLD); for (let k = 0; k < 12; k++) this.drop(e.x, e.y, (this.r() - 0.5) * 170, -40 - this.r() * 110, 2.2, 0.6, 0.6, 0.86, 1); this.pop(e.x, e.y, 130, 0.8, COLD, 0.35); }
        else this.burst(e.x, e.y, 9, 60, 1.1, 0.5, EMBER);
        break;
      }
      case 'strike': { const c = matchInk(e.match).rgb; for (let k = 0; k < 44; k++) { const a = -2.5 + this.r() * 1.9, v = 70 + this.r() * 260; this.spark(e.x - 6, e.y + 8, cos(a) * v, sin(a) * v, 1.7, 0.5, 1, 0.82, 0.5); } this.pop(e.x, e.y, 260, 1.7 * (calm ? 0.5 : 1), PALE, 0.42); this.ring(e.x, e.y, 34, 0.30, 5, 9, c); for (let k = 0; k < 6; k++) this.puff(e.x, e.y, (this.r() - 0.5) * 40, -30, 12, 1.0, 0.5); break; }
      case 'zap': this.zap(e.x, e.y, e.x2 ?? CX, e.y2 ?? CY, 0.20, matchInk(e.match || 'spark').rgb); this.pop(e.x2 ?? CX, e.y2 ?? CY, 74, 0.8, PALE, 0.22); this.burst(e.x2 ?? CX, e.y2 ?? CY, 6, 110, 1.2, 0.3, SUN); break;
      case 'steam': for (let k = 0; k < 11; k++) this.puff(e.x, e.y, (this.r() - 0.5) * 80, -10 - this.r() * 50, 11 + this.r() * 8, 0.9, 0.8, 0.8, 0.9, 1); this.pop(e.x, e.y, 80, 0.5, COLD, 0.3); break;
      case 'spawn': for (let k = 0; k < 3; k++) this.puff(e.x, e.y, (CX - e.x) * 0.12, (CY - e.y) * 0.12, 12, 0.8, 0.12, 0.4, 0.35, 0.6); break;
      case 'loop': this.ring(CX, CY - 20, 120, 0.8, 4, 0.05, e.clean ? SUN : FIRE); if (e.clean) { this.ring(CX, CY - 24, 58, 0.6, 5, 20, SUN); this.burst(CX, CY - 26, 40, 190, 1.6, 0.8, SUN); } this.pop(CX, CY - 24, 260, 0.9, PALE, 0.6); break;
      case 'won': for (let k = 0; k < 7; k++) this.delay(k * 0.16, 60 + this.r() * (W - 120), 60 + this.r() * 380); this.pop(CX, CY - 24, 480, 2 * (calm ? 0.5 : 1), PALE, 1.2); break;
      case 'lost': for (let k = 0; k < 26; k++) this.puff(CX + (this.r() - 0.5) * 14, CY - 30, (this.r() - 0.5) * 24, -20 - this.r() * 40, 12 + this.r() * 12, 1.6 + this.r(), 0.6); this.quake = 5 * m; this.ring(CX, CY - 24, 150, 0.9, 4, 0.10, BLOOD); break;
      case 'lasso': { const o = this.loops.add(), d = this.loops.d; d[o] = e.flame; d[o + 1] = e.from; d[o + 2] = e.to; d[o + 3] = 0.6; this.pop(e.x, e.y, 260, 1.3 * (calm ? 0.5 : 1), SUN, 0.45); this.quake = Math.max(this.quake, 3 * m); break; }
      case 'ring': { const c = matchInk(e.match || 'beacon').rgb; this.ring(e.x, e.y, (e.r || 90) * 1.12, 0.55, 4, 0.11, c, 1.2); this.pop(e.x, e.y, (e.r || 90) * 2, 0.7, c, 0.4); break; }
      case 'fan': this.burst(e.x, e.y, 12, 130, 1.4, 0.45, SUN); this.pop(e.x, e.y, 150, 0.8, FIRE, 0.4); this.ring(e.x, e.y, 34, 0.3, 4, 0.12, SUN); break;
      case 'rebirth': this.ring(e.x, e.y, 96, 0.7, 5, 13, EMBER); this.ring(e.x, e.y, 150, 0.8, 12, 30, SUN); this.pop(e.x, e.y, 360, 2 * (calm ? 0.45 : 1), FIRE, 0.8); this.burst(e.x, e.y, 80, 300, 2, 0.9, EMBER); break;
      case 'guard': this.ring(e.x, e.y, 44, 0.5, 4, 0.12, COLD); this.pop(e.x, e.y, 130, 0.9, COLD, 0.4); this.burst(e.x, e.y, 16, 150, 1.4, 0.4, COLD); break;
      case 'heal': this.R.cast.surge = 1; for (let k = 0; k < 16; k++) { const a = this.r() * TAU, q = 60 + this.r() * 50; this.part(CX + cos(a) * q, CY - 16 + sin(a) * q, -cos(a) * q * 1.6, -sin(a) * q * 1.6, 0.6, 2.2, GLOW, 1, 0.9, 0.62, 0, 0); } this.ring(CX, CY - 20, 60, 0.6, 12, 18, SUN); this.pop(CX, CY - 20, 190, 0.8, SUN, 0.6); break;
      case 'burner': this.ring(e.x, e.y, 70, 0.5, 4, 0.14, COLD, 1.2); this.pop(e.x, e.y, 260, 1.4 * (calm ? 0.5 : 1), COLD, 0.5); this.push(e.x, e.y, 80, 500); break;
      case 'cheer': this.ring(CX, CY - 20, 200, 0.8, 12, 40, SUN); this.pop(CX, CY - 20, 420, 0.9, SUN, 0.8); for (let k = 0; k < 4; k++) this.delay(0.1 + k * 0.14, 40 + this.r() * (W - 80), 60 + this.r() * 200); break;
      case 'wind': for (let k = 0; k < 26; k++) this.part(this.r() * W, this.r() * H, (e.x === CX ? 0.6 : e.x) * 420, (this.r() - 0.5) * 60, 0.5, 2.6, SPARK, 0.16, 0.2, 0.18, 0, 0); break;
      case 'ghost': for (let k = 0; k < 8; k++) this.puff(e.x, e.y, (this.r() - 0.5) * 50, (this.r() - 0.5) * 50, 9, 0.8, 0.4, 0.6, 0.6, 0.9); this.ring(e.x, e.y, 24, 0.4, 6, 9, LILAC); break;
      case 'revive': this.ring(e.x, e.y, 30, 0.4, 4, 0.14, LILAC); for (let k = 0; k < 10; k++) { const a = this.r() * TAU; this.part(e.x + cos(a) * 34, e.y + sin(a) * 34, -cos(a) * 110, -sin(a) * 110, 0.28, 4, SMOKE, 0.2, 0.18, 0.3, 0, 0); } break;
      case 'bossIn': this.quake = 8 * m; this.ring(CX, CY - 20, 300, 1.2, 4, 0.10, BLOOD); this.R.cast.duck = 0.9; for (let k = 0; k < 20; k++) this.puff(this.r() * W, 20 + this.r() * 80, (this.r() - 0.5) * 40, 30, 22, 1.6, 0.35, 0.4, 0.3, 0.5); break;
      case 'slam': { const r = e.r || 44; this.quake = Math.max(this.quake, 9 * m); this.ring(e.x, e.y, r * 1.7, 0.45, 4, 0.14, COLD); this.ring(e.x, e.y, r * 1.35, 0.30, 12, 18, WHITE); this.push(e.x, e.y, r * 2.4, 620); for (let k = 0; k < 14; k++) { const a = this.r() * TAU; this.puff(e.x + cos(a) * r * 0.8, e.y + sin(a) * r * 0.8, cos(a) * 90, sin(a) * 90, 12, 0.8, 0.5); } break; }
      case 'swoop': for (let k = 0; k < 16; k++) this.ash(e.x + (this.r() - 0.5) * 60, e.y + (this.r() - 0.5) * 60, 120); this.push(e.x, e.y, 110, 500); break;
      case 'snap': this.quake = Math.max(this.quake, 7 * m); this.ring(e.x, e.y, (e.r || 56) * 1.2, 0.35, 12, 20, WHITE); this.ring(e.x, e.y, (e.r || 56) * 1.4, 0.4, 4, 0.12, COLD); break;
      case 'crack': this.quake = Math.max(this.quake, 6 * m); this.ring(e.x, e.y, 84, 0.5, 5, 9, COLD); this.pop(e.x, e.y, 220, 1.2 * (calm ? 0.5 : 1), COLD, 0.5); for (let k = 0; k < 26; k++) { const a = this.r() * TAU, v = 60 + this.r() * 190; this.part(e.x, e.y, cos(a) * v, sin(a) * v, 0.9, 3 + this.r() * 4, ASH, 0.9, 1.3, 1.6, 1.4, 120); } break;
      case 'thread': this.ring(e.x, e.y, 40, 0.4, 5, 9, SUN); this.pop(e.x, e.y, 150, 1.1 * (calm ? 0.5 : 1), SUN, 0.4); for (let k = 0; k < 26; k++) this.spark(e.x, e.y + (this.r() - 0.5) * 100, (this.r() - 0.5) * 120, (this.r() - 0.5) * 120, 1.4, 0.5, 1, 0.8, 0.4); break;
      case 'fall': this.quake = Math.max(this.quake, 9 * m); this.ring(e.x, e.y + 70, 120, 0.6, 4, 0.14, WHITE); this.pop(e.x, e.y + 70, 240, 1.0 * (calm ? 0.5 : 1), PALE, 0.5); for (let k = 0; k < 16; k++) this.puff(e.x + (this.r() - 0.5) * 90, e.y + 80, (this.r() - 0.5) * 120, -20 - this.r() * 30, 14, 1.0, 0.5); break;
      case 'balk': this.R.cast.surge = 0.9; this.ring(CX, CY - 20, 64, 0.5, 5, 12, SUN); this.ring(CX, CY - 20, 92, 0.6, 4, 0.10, WHITE); this.pop(CX, CY - 20, 240, 1.2 * (calm ? 0.5 : 1), SUN, 0.5); this.burst(CX, CY - 24, 30, 230, 1.6, 0.6, SUN); break;
      case 'heat': this.ring(CX, CY - 20, 260, 1.0, 5, 24, EMBER); this.pop(CX, CY - 20, 420, 1.0, EMBER, 0.9); break;
      case 'bossDead': {
        const b = this.R.cast.run && this.R.cast.run.boss; this.bossDead = b && { b, x: this.R.cast.bx, y: this.R.cast.by, t: 0, T: this.R.now };
        for (let k = 0; k < 9; k++) this.delay(k * 0.13, e.x + (this.r() - 0.5) * 110, e.y + (this.r() - 0.5) * 110);
        this.ring(e.x, e.y, 170, 0.9, 5, 21, SUN); this.ring(e.x, e.y, 260, 1.0, 4, 0.08, WHITE); this.pop(e.x, e.y, 520, 2.6 * (calm ? 0.4 : 1), PALE, 1.1); this.burst(e.x, e.y, 120, 420, 2.1, 1.0, SUN); this.push(e.x, e.y, 200, 900); this.quake = 10 * m; break;
      }
    }
  }
  delay(t, x, y) { const o = this.late.add(), d = this.late.d; d[o] = t + 0.001; d[o + 1] = x; d[o + 2] = y; }
  newLoop() { this.killN = 0; }

  // Перемотка: сгоревшие тени собираются из искр обратно.
  replay(now, dt) {
    const L = Math.min(this.killN, 600);
    for (let i = L - 1; i >= 0 && this.kills[i * 3] >= now; i--) {
      const x = this.kills[i * 3 + 1], y = this.kills[i * 3 + 2]; this.killN = i;
      for (let k = 0; k < 7; k++) { const a = this.r() * TAU, d = 26 + this.r() * 22; this.part(x + cos(a) * d, y + sin(a) * d, -cos(a) * d * 4.2, -sin(a) * d * 4.2, 0.22, 1.3, SPARK, 1, 0.75, 0.4, 0, 0); }
      this.pop(x, y, 60, 0.6, FIRE, 0.22);
    }
  }

  step(dt) {
    const R = this.R, d = this.p.d;
    this.quake *= Math.exp(-dt * 6.5);
    for (let o = 0; o < d.length; o += F) {
      if (d[o + 4] <= 0) continue;
      d[o + 4] -= dt; if (d[o + 4] <= 0) continue;
      const q = Math.exp(-d[o + 11] * dt), type = d[o + 7]; d[o + 2] *= q; d[o + 3] = d[o + 3] * q + d[o + 12] * dt;
      if (type === GLOW || type === ASH) d[o + 2] += sin(R.time * 5 + o) * 26 * dt;
      const x = d[o] += d[o + 2] * dt, y = d[o + 1] += d[o + 3] * dt, u = d[o + 4] / d[o + 5], z = d[o + 6], r = d[o + 8], g = d[o + 9], b = d[o + 10];
      if (type === SPARK) { const v = Math.sqrt(d[o + 2] * d[o + 2] + d[o + 3] * d[o + 3]); R.shape(1, x, y, z * 1.4 + v * 0.028, z * 0.9, Math.atan2(d[o + 3], d[o + 2]), 1, 0, 0, r + 0.25, g + 0.1, b, 1.6 * Math.min(1, u * 2)); }
      else if (type === GLOW) R.shape(1, x, y, z * 1.9, z * 1.9, 0, 0, 0, 0, r + 0.2, g, b, 1.7 * Math.min(1, u * 1.8) * (0.7 + 0.3 * sin(R.time * 17 + o)));
      else if (type === ASH) R.shape(1, x, y, z * 1.5, z, R.time * 2 + o, 2, o * 0.013, 0, r, g, b, Math.min(1, u * 2));
      else if (type === SMOKE) R.shape(1, x, y, z * (1.7 - 0.9 * u), z * (1.7 - 0.9 * u), o, 3, (o % 97) * 0.031, 0, r * 1.3, g * 1.3, b * 1.3, 0.55 * u);
      else if (type === DROP) R.shape(1, x, y, z * 0.8, z * 1.5, Math.atan2(d[o + 3], d[o + 2]) - Math.PI / 2, 14, 0, 0, r, g, b, Math.min(1, u * 3));
      else if (type === GLINT) R.shape(1, x, y, z * sin(u * Math.PI), z * sin(u * Math.PI), u * 1.5, 5, 0, 4, r, g, b, 1);
    }
    for (let o = 0, q = this.pops.d; o < q.length; o += 9) if (q[o + 7] > 0) { q[o + 7] -= dt; const u = Math.max(0, q[o + 7] / q[o + 8]); if (u > 0) R.light(q[o], q[o + 1], q[o + 2] * (0.75 + 0.25 * u), q[o + 3] * u * u, q[o + 4], q[o + 5], q[o + 6], 0.03); }
    for (let o = 0, q = this.rings.d; o < q.length; o += 11) if (q[o + 4] > 0) {
      const u = (q[o + 3] += dt) / q[o + 4]; if (u >= 1) { q[o + 4] = 0; continue; }
      if (q[o + 5] === 30) { R.shape(1, q[o], q[o + 1], q[o + 2] * (0.7 + 0.3 * u), 4.6 * (1 - u), q[o + 6], 0, 0, 0, q[o + 7], q[o + 8], q[o + 9], 1.3 * (1 - u)); continue; }
      const e = 1 - (1 - u) ** 3, type = q[o + 5], r = q[o + 2] * (type === 5 ? 0.55 + 0.45 * Math.min(1, e * 1.4) : 0.2 + 0.8 * e);
      const up = q[o + 10]; if (type === 5) R.shape(up, q[o], q[o + 1], r * 1.5, r * 1.5, 0, 0, 0, 0, q[o + 7], q[o + 8], q[o + 9], 0.42 * (1 - u));
      R.shape(up, q[o], q[o + 1], r, r, type === 5 ? o * 0.7 : 0, type, type === 4 ? q[o + 6] * (1 - u) + 0.02 : type === 5 ? Math.max(0, u * 1.5 - 0.35) : o * 0.1, type === 4 ? o : q[o + 6] || 9, q[o + 7], q[o + 8], q[o + 9], type === 5 ? 1 : 1 - u);
    }
    for (let o = 0, q = this.ghosts.d; o < q.length; o += C) if (q[o + 3] > 0) {
      q[o + 3] -= dt; const u = 1 - q[o + 3] / q[o + 4], i = o / C, r = q[o + 2], half = q[o + 9] < 0, k = Math.exp(-dt * (half ? 2.4 : 0)); if (u >= 1) { q[o + 3] = 0; continue; }
      q[o] += q[o + 10] * dt; q[o + 1] += q[o + 11] * dt; q[o + 10] *= k; q[o + 11] *= k; q[o + 8] += q[o + 12] * dt * (1 - 0.5 * u);
      R.spr(q[o], q[o + 1], r * SPAN * q[o + 5], r * SPAN, q[o + 8], 1, half ? 0.04 + u * u * 1.5 : 0.22 + u * 0.80, half ? q[o + 9] : r * 0.05, foeCell(this.kinds[i], q[o + 7]), this.sets[i], half ? 0.7 : 0.5, 1 - u, q[o + 6], 1);
      if (dt > 0) { R.splat(q[o], q[o + 1], r * (half ? 0.5 : 0.9), (half ? 7 : 9) * dt * (1 - u), 1, 0.45, 0.10, dt * 2.4); if (this.r() < dt * (half ? 16 : 30)) this.ember(q[o], q[o + 1], r * 1.6, 1, 0.55, 0.2, 1); }
    }
    for (let o = 0, q = this.cuts.d; o < q.length; o += 4) if (q[o + 2] > 0) {
      const u = 1 - (q[o + 2] -= dt) / 0.42, f = this.cutF[o / 4], z = q[o + 3], a = q[o], b = q[o + 1]; if (u >= 1 || !f) { this.cutF[o / 4] = null; q[o + 2] = 0; continue; }
      R.cast.slash(f.path, a + (b - a) * u * u, b, b, 13 * z * (1 - u) * (1 - u), matchInk(f.type).rgb, 1);
      for (let j = b; j >= a; j -= 4) R.light(f.path[j * 2], f.path[j * 2 + 1], 110, 0.55 * z * (1 - u) * (1 - u), 1, 0.85, 0.55, 0);
    }
    for (let o = 0, q = this.zaps.d; o < q.length; o += 9) if (q[o + 4] > 0) {
      const u = Math.max(0, q[o + 4] / q[o + 5]); q[o + 4] -= dt; const dx = q[o + 2] - q[o], dy = q[o + 3] - q[o + 1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const n = Math.max(3, Math.min(14, L / 9 | 0)); let x = q[o], y = q[o + 1]; R.glow.cut();
      for (let k = 0; k <= n; k++) { const v = k / n, j = k && k < n ? (this.r() - 0.5) * 13 : 0, w = 5.5 * u; x = q[o] + dx * v + nx * j; y = q[o + 1] + dy * v + ny * j; R.glow.vert(x + nx * w, y + ny * w, -1, 7, q[o + 6], q[o + 7], q[o + 8], 1.5 * u); if (!k) R.glow.cut(); R.glow.vert(x - nx * w, y - ny * w, 1, 7, q[o + 6], q[o + 7], q[o + 8], 1.5 * u); }
    }
    const run = R.cast.run;
    for (let o = 0, q = this.loops.d; o < q.length; o += 4) if (q[o + 3] > 0) {
      const u = q[o + 3] / 0.6; q[o + 3] -= dt; let f = null; if (run) for (let i = 0; i < run.flames.length; i++) if (run.flames[i].id === q[o]) f = run.flames[i];
      if (!f) continue; const P = f.path; let mx = 0, my = 0, n = 0; for (let j = q[o + 1]; j <= q[o + 2]; j += 6) { mx += P[j * 2]; my += P[j * 2 + 1]; n++; } mx /= n || 1; my /= n || 1;
      R.glow.cut(); for (let j = q[o + 1], first = 1; j <= q[o + 2] + 2; j += 3) { const i = Math.min(j, q[o + 2]) * 2, X = P[i], Y = P[i + 1]; R.glow.vert(X, Y, 0, 1.2, 1, 0.78, 0.25, 0.9 * u); if (first) { R.glow.cut(); first = 0; } R.glow.vert(X + (mx - X) * (1.25 - u), Y + (my - Y) * (1.25 - u), 1, 1.2, 1, 0.78, 0.25, 0.9 * u); }
      for (let j = q[o + 1]; j <= q[o + 2]; j += 18) R.light(P[j * 2], P[j * 2 + 1], 70, 0.4 * u, 1, 0.85, 0.5, 0);
    }
    for (let o = 0, q = this.pushes.d; o < q.length; o += 5) if (q[o + 4] > 0) q[o + 4] = Math.max(0, q[o + 4] - dt * 3.2);
    for (let o = 0, q = this.late.d; o < q.length; o += 4) if (q[o] > 0 && (q[o] -= dt) <= 0) this.firework(q[o + 1], q[o + 2]);
    if (this.bossDead) { const g = this.bossDead; g.t += dt; if (g.t < 1.5) poseBoss(R, g.b, g.T, g.x, g.y - g.t * 10, 0.12 + g.t * 0.62, 1, dt); else this.bossDead = null; if (g.t < 1.2 && dt > 0) { R.splat(g.x + (this.r() - 0.5) * 80, g.y + (this.r() - 0.5) * 80, 16, 12 * dt, 1, 0.45, 0.1, dt * 3); this.ember(g.x + (this.r() - 0.5) * 90, g.y + (this.r() - 0.5) * 90, 40, 1, 0.6, 0.2, 1.6); } }
  }
}
const FIRE = [1, 0.55, 0.18], SUN = [1, 0.80, 0.34], WHITE = [1, 0.96, 0.86], PALE = [1, 0.90, 0.70], EMBER = [1, 0.34, 0.14], BLOOD = [1, 0.18, 0.12], COLD = [0.55, 0.82, 1];
const RED = [0.88, 0.25, 0.14], GOLD = [0.95, 0.70, 0.20], FLAME = [0.92, 0.46, 0.14];
const LILAC = [0.72, 0.66, 1], DUST = [1, 0.74, 0.40], TEAL = [0.40, 0.92, 0.92];
const GOLDS = [SUN, FIRE, [1, 0.42, 0.36], [0.62, 0.9, 1], [1, 0.95, 0.75]];
