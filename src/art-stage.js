// Обстановка партии: беды, лужи огня, правила миров (конфорка, ветер, маяк, овация), прицел и выход босса.
import { CX, CY, W, H } from './sim.js';
import { BURNER } from './art.js';
import { poseBoss } from './art-boss.js';

const sin = Math.sin, cos = Math.cos, hyp = (x, y) => Math.sqrt(x * x + y * y), PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const IRON = { c1: [0.34, 0.33, 0.38], c2: [0.86, 0.80, 0.72], c3: [1, 0.4, 0.15] };
const LEAFS = [[0.95, 0.50, 0.16], [0.88, 0.30, 0.12], [0.90, 0.74, 0.26], [0.55, 0.66, 0.25]], PARTY = [[1, 0.80, 0.25], [1, 0.32, 0.26], [0.95, 0.92, 0.8], [0.45, 0.62, 1], [1, 0.55, 0.75]];

export class Stage {
  constructor(R, cast) { this.R = R; this.cast = cast; this.reset(); }
  reset() { this.lamps = 0; this.ax = this.bx = CX; this.ay = this.by = -80; this.who = null; this.warmth = 1; }

  windAt(run, y) { const h = run.hazards; for (let i = 0; i < h.length; i++) if (h[i].kind === 'draft' && Math.abs(h[i].y - y) < h[i].r * 1.2) return h[i].wait > 0 ? h[i].dir * 0.35 : h[i].dir * 1.6; return 0; }

  // Всё, что лежит на столе, под тенями.
  ground(run, a, dt, tick) {
    const R = this.R, t = R.time, fx = R.fx, vx = R.view[0], vw = R.view[2];
    const S = run.props; if (S) for (let i = 0; i < S.length; i++) if (S[i].kind === 'burner') this.burner(S[i], dt);
    const Q = run.pools;
    for (let i = 0; i < Q.length; i++) {
      const p = Q[i]; if (p.kind === 'burner') continue;
      const u = p.life / (p.life0 || p.life || 1), k = p.kind === 'ember' ? 1 : 0, f = p.flare > 0 ? 1.35 : 1, c = k ? COAL : SULF, r = p.r * 1.32 * f;
      R.shape(0, p.x, p.y, r, r, i * 1.7, 16, u, k, c[0], c[1], c[2], 1); R.light(p.x, p.y, r * 3.4, (k ? 0.30 : 0.42) * Math.min(1, u * 4) * f, c[0], c[1] * 0.9 + 0.1, c[2] + 0.1, 0.03);
      if (dt > 0) { R.splat(p.x + (fx.r() - 0.5) * r, p.y + (fx.r() - 0.5) * r * 0.8, k ? 3.5 : 6, 7 * dt * f, c[0], c[1] * 0.8, c[2] * 0.6, 0); if (fx.r() < dt * 5 * f) fx.ember(p.x, p.y, r, c[0], c[1], c[2], 0.8); }
    }
    const G = run.wind;                               // лес: листья летят по ветру
    if (G) {
      R.gustX = G.x * 70; R.gustY = G.y * 46;
      if (dt > 0 && fx.r() < dt * 15) { const c = LEAFS[fx.r() * 4 | 0], s = fx.r() - 0.5; fx.part(CX - G.x * 250 - G.y * s * 640, CY - G.y * 380 + G.x * s * 640, G.x * 150 + (fx.r() - 0.5) * 30, G.y * 150 + (fx.r() - 0.5) * 30, 4.2, 3.4 + fx.r() * 2.4, 2, c[0], c[1], c[2], 0, 0); }
      if (dt > 0 && fx.r() < dt * 5) { const x = vx + fx.r() * vw, y = R.view[1] + fx.r() * R.view[3]; fx.part(x, y, G.x * 330, G.y * 330, 0.55, 2.6, 1, 0.12, 0.15, 0.13, 0, 0); }
    }
    if (run.beam !== undefined) {                     // море: луч маяка
      const c = cos(run.beam), s = sin(run.beam), L = 215; R.beam = 1;
      R.shape(0, CX + c * L, CY + s * L, L, L * 0.623, run.beam, 17, 0, 0, 1.0, 0.93, 0.66, 0.36);
      for (let i = 0; i < 6; i++) { const d = 66 + i * 54; R.light(CX + c * d, CY + s * d, 24 + d * 0.40, 0.46 - i * 0.03, 1.0, 0.92, 0.66, 0); }
    }
    if (run.claps !== undefined) {                    // театр: лампочки вокруг свечи считают, сколько теней осталось до овации
      const on = run.cheer > 0 ? 36 : Math.min(36, Math.round((run.claps || 0) * 7.2)); this.lamps += (on - this.lamps) * Math.min(1, dt * 9);
      for (let i = 0; i < 36; i++) { const v = run.cheer > 0 ? ((i + Math.floor(t * 9)) % 3 ? 1 : 0.25) : clamp(this.lamps - i, 0, 1); if (v < 0.03) continue; const q = i / 36 * TAU - PI / 2, x = CX + cos(q) * 93, y = CY + sin(q) * 93; R.shape(0, x, y, 9, 9, 0, 0, 0, 0, 1, 0.78, 0.36, 0.9 * v); R.shape(0, x, y, 3.4, 3.4, 0, 99, 0, 0, 1, 0.96, 0.78, v); if (i % 4 === 0) R.light(x, y, 40, 0.3 * v, 1, 0.8, 0.45, 0); }
    }
    if (run.cheer > 0) {                              // театр: овация, прожекторы и конфетти
      const k = Math.min(1, run.cheer / 40); R.day = 0.13 * k;
      for (let i = 0; i < 2; i++) { const x = CX + sin(t * 1.4 + i * 3) * 110, y = CY + cos(t * 1.1 + i * 2.4) * 170; R.shape(0, x, y, 62, 62, 0, 11, 0, 0, 1, 0.80, 0.42, 0.34 * k); R.light(x, y, 92, 0.5 * k, 1, 0.82, 0.5, 0); }
      if (dt > 0) for (let i = 0; i < 2; i++) if (fx.r() < dt * 40) { const c = PARTY[fx.r() * 5 | 0]; fx.part(vx + fx.r() * vw, R.view[1] - 8, (fx.r() - 0.5) * 60, 90 + fx.r() * 70, 2.6, 2.4 + fx.r() * 1.6, 2, c[0] * 1.4, c[1] * 1.4, c[2] * 1.4, 0.3, 26); }
    }
    if (tick) { const B = run.booms; for (let i = 0; i < B.length; i++) if (B[i].type === 'dust' && B[i].age === 1) fx.dust(B[i].x, B[i].y, B[i].r); }
    const L = run.hazards; for (let i = 0; i < L.length; i++) this.hazard(L[i], a, 0);
  }
  // Всё, что пролетает над столом.
  air(run, a) {
    const L = run.hazards, R = this.R; for (let i = 0; i < L.length; i++) this.hazard(L[i], a, 1);
    if (run.warm !== undefined) {                     // метель: чем холоднее огоньку, тем гуще снег и иней по краям
      const fx = R.fx; this.warmth += (run.warm - this.warmth) * 0.06; R.frost = clamp(1.05 - this.warmth, 0, 1);
      const v = R.view, P = 2 * (v[2] + v[3]), n = Math.round(P / 62), g = R.frost;
      if (g > 0.03) for (let i = 0; i < n; i++) {        // узоры растут от краёв экрана, как на окне
        let d = (i + 0.5 + 0.35 * sin(i * 5.1)) / n * P, x = v[0], y = v[1]; if (d < v[2]) x += d; else if ((d -= v[2]) < v[3]) { x += v[2]; y += d; } else if ((d -= v[3]) < v[2]) { x += d; y += v[3]; } else y += d - v[2];
        const r = 44 + 34 * Math.abs(sin(i * 2.7)), k = clamp(g * 1.5 - 0.35 * Math.abs(sin(i * 3.3)), 0, 1); if (k > 0) R.shape(1, x, y, r * (0.5 + 0.7 * k), r * (0.5 + 0.7 * k), 0, 21, 1 - k, i * 1.3, 0.70, 0.90, 1, 0.75 * k);
      }
      if (fx.r() < 0.30 + 0.4 * R.frost) fx.part(R.view[0] + fx.r() * R.view[2], R.view[1] + fx.r() * R.view[3], -60 - fx.r() * 80, 46 + fx.r() * 50, 1.8, 0.9 + fx.r() * 1.1, 13, 1, 1, 1, 0, 0);
    }
  }

  burner(p, dt) {
    const R = this.R, t = R.time, on = p.on > 0 ? Math.min(1, p.on / 30) : 0;
    R.spr(p.x, p.y, p.r * 1.42, p.r * 1.42, 0, 1, 0, 0, BURNER, IRON, 0.10, 0.10 + on, 0.4, 1);
    if (!on) { R.shape(0, p.x, p.y, p.r * 1.5, p.r * 1.5, t * 0.15, 6, 0, 24, 0.45, 0.65, 1, 0.16 + 0.10 * sin(t * 3)); return; }
    for (let i = 0; i < 12; i++) { const q = i * PI / 6 + 0.26, k = 0.86 + 0.14 * sin(t * 17 + i * 2.4); R.flame(p.x + cos(q) * p.r * 0.60, p.y + sin(q) * p.r * 0.60, 9.5 * k * on, sin(q + PI / 2) * 0.5, 0.36, 0.62, 1, 0.95, i * 0.21, 1.1, 1.15, 0); }
    R.light(p.x, p.y, p.r * 4.2, 0.85 * on, 0.62, 0.80, 1, 0.04); R.shape(0, p.x, p.y, p.r * 1.5, p.r * 1.5, 0, 0, 0, 0, 0.25, 0.5, 1, 0.5 * on);
    if (dt > 0) { const q = R.fx.r() * 6.28; R.splat(p.x + cos(q) * p.r * 0.6, p.y + sin(q) * p.r * 0.6, 7, 9 * dt, 0.25, 0.5, 1, 0); }
  }

  // ---------- беды: холодные и светлые, форма говорит раньше цвета ----------
  hazard(h, a, air) {
    const R = this.R, t = R.time, w0 = h.wait0 || 60, warn = h.wait > 0 ? h.wait / w0 : 0, on = warn > 0 ? 0 : 1, grow = 1 - warn, pulse = 0.72 + 0.28 * sin(t * 14);
    const x = h.x + (on ? (h.vx || 0) * a : 0), y = h.y + (on ? (h.vy || 0) * a : 0), last = clamp((h.life || 60) / 14, 0, 1);
    if (h.kind === 'drop') {
      const vx = h.vx || 0, vy = h.vy || 1, L = hyp(vx, vy) || 1, ux = vx / L, uy = vy / L, far = R.view[1] + R.view[3] + 20 - y, rest = clamp(far / (uy || 1), 0, 900);
      if (!air) { R.shape(0, x + ux * rest / 2, y + uy * rest / 2, rest / 2, 1.4, Math.atan2(uy, ux), 7, t * 0.5, 0, 0.62, 0.88, 1, on ? 0.22 : 0.20 + 0.50 * grow * pulse); return; }
      const s = on ? 1 : 0.55 + 0.65 * grow, yy = on ? y : Math.max(y, 44);
      R.shape(1, x, yy, 9.5 * s, 18 * s, Math.atan2(uy, ux) - PI / 2, 14, 0, 0, 0.42, 0.78, 1, on ? 1 : 0.55 + 0.45 * grow); R.light(x, yy, 46, 0.30, 0.5, 0.8, 1, 0);
      if (!on) R.shape(1, x, yy, 15 + 16 * warn, 15 + 16 * warn, 0, 6, t * 0.2, 12, 0.7, 0.92, 1, 0.8);
    } else if (h.kind === 'draft') {
      if (!air) return;
      const cx = R.view[0] + R.view[2] / 2;
      R.shape(1, cx, y, R.view[2] / 2 + 10, h.r * 1.12, 0, 8, warn ? 0.35 + 0.65 * warn : 0, h.dir || 1, 0.80, 0.93, 1, on ? 0.95 * clamp((h.life || 45) / 12, 0, 1) : 0.40 + 0.4 * grow * pulse);
      if (on) R.light(cx, y, h.r * 2.6, 0.12, 0.6, 0.8, 1, 0);
    } else if (h.kind === 'frost') {
      if (air) return;
      R.shape(0, x, y, h.r * 1.03, h.r * 1.03, 0, 10, on ? 0 : 0.25 + 0.75 * warn, h.x * 0.7, 0.72, 0.92, 1, on ? last : 0.42 + 0.45 * grow * pulse); R.light(x, y, h.r * 1.7, 0.30 * (0.3 + 0.7 * grow), 0.45, 0.75, 1, 0);
    } else if (h.kind === 'wave') {
      const d = h.dir || 1, wx = h.x + (on ? d * (h.v || 2.4) * a : 0);
      if (!air) { if (!on) { const L = R.view[2] / 2; for (let s = -1; s < 2; s += 2) R.shape(0, R.view[0] + L, y + s * h.r, L, 1.3, d < 0 ? PI : 0, 7, t * 0.4, 0, 0.55, 0.85, 1, 0.18 + 0.45 * grow * pulse); } return; }
      R.shape(1, (on ? wx : clamp(wx, 14, W - 14)) - d * 18, y, 36, h.r + 7, 0, 9, warn, d, 0.36, 0.74, 0.95, on ? 1 : 0.45 + 0.45 * grow * pulse); R.light(wx, y, h.r * 1.5, 0.35 * (0.35 + 0.65 * on), 0.4, 0.75, 1, 0);
      if (on && R.fx.r() < 0.5) R.fx.drop(wx + d * 10, y + (R.fx.r() - 0.5) * h.r * 1.8, d * (60 + R.fx.r() * 90), -30 - R.fx.r() * 60, 1.6, 0.4, 0.75, 0.93, 1);
    } else if (h.kind === 'spot') {
      if (air) return;
      R.shape(0, x, y, h.r, h.r, 0, 11, on ? 0 : 1, 0, 0.86, 0.95, 1, on ? last : 0.50 + 0.5 * grow * pulse); if (on) R.light(x, y, h.r * 1.5, 0.75 * last, 0.80, 0.90, 1, 0);
      if (!on && h.vx) R.shape(0, x + Math.sign(h.vx) * (h.r + 22), y, 20, 1.4, h.vx < 0 ? PI : 0, 7, t * 0.6, 0, 0.86, 0.95, 1, 0.7 * grow);
    } else if (air) {                                  // незнакомая беда: кольцо с холодным светом
      const r = h.r || 20; R.shape(1, x ?? CX, y ?? CY, r, r, t, 6, 0, 16, 0.7, 0.92, 1, 0.8); R.shape(1, x ?? CX, y ?? CY, r, r, 0, 0, 0, 0, 0.5, 0.8, 1, on ? 0.5 : 0.2);
    }
  }
  // Маленький знак беды нового слоя, пока выбираешь спичку.
  omen(s, k, low) {
    const R = this.R, y = clamp(s.y ?? 96, 84, low), x = clamp(s.x ?? (s.dir > 0 ? 22 : W - 22), 20, W - 20), p = k * (0.68 + 0.2 * sin(R.time * 4)), side = s.dir > 0 ? 1 : 0;
    if (s.kind === 'drop') R.shape(1, x, 92, 8, 15, 0, 14, 0, 0, 0.45, 0.8, 1, p); else if (s.kind === 'frost') R.shape(1, x, y, 20, 20, 0, 10, 0.1, x, 0.72, 0.92, 1, p);
    else if (s.kind === 'spot') R.shape(1, x, y, 17, 17, 0, 11, 0, 0, 0.86, 0.95, 1, p); else if (s.kind === 'wave') R.shape(1, side ? 12 : W - 12, y, 22, 40, 0, 9, 0.2, s.dir || 1, 0.42, 0.8, 0.98, p); else if (s.kind === 'draft') R.shape(1, side ? 44 : W - 44, y, 50, 22, 0, 8, 0.45, s.dir || 1, 0.8, 0.93, 1, p);
  }

  // ---------- босс ----------
  boss(run, a, tick, dt, k) {
    const b = run.boss, R = this.R, t = R.time; if (!b || b.dead || k <= 0.02) return;
    if (this.who !== b || hyp(b.x - this.bx, b.y - this.by) > 40) { this.who = b; this.ax = this.bx = b.x; this.ay = this.by = b.y; }
    else if (tick) { this.ax = this.bx; this.ay = this.by; this.bx = b.x; this.by = b.y; }
    const x = this.ax + (b.x - this.ax) * a, y = this.ay + (b.y - this.ay) * a, m = b.aim;
    if (m) {                                           // куда ударит: круг сжимается, для броска ещё и дорога. Удар по свече красный и с крупным пунктиром
      const w = clamp(m.wait / (m.wait0 || 60), 0, 1), r = (m.r || 40) / 0.60, near = (0.55 + 0.45 * (1 - w)) * k, e = m.bite ? 1 : 0, c0 = e ? 1 : 0.80, c1 = e ? 0.36 : 0.94, c2 = e ? 0.22 : 1, n = e ? 8 : 16;
      if (m.x2 !== undefined) { const dx = m.x2 - m.x, dy = m.y2 - m.y, L = hyp(dx, dy); R.shape(0, (m.x + m.x2) / 2, (m.y + m.y2) / 2, L / 2, m.r || 30, Math.atan2(dy, dx), 8, 0.35 + 0.5 * w, 1, c0, c1, c2, 0.5 * near); R.shape(0, m.x2, m.y2, r, r, 0, 19, w, n, c0, c1, c2, near); if (e) R.shape(0, CX, CY, r, r, 0, 19, w, n, c0, c1, c2, near); }
      else R.shape(0, m.x, m.y, r, r, 0, 19, w, n, c0, c1, c2, near);
      if (e) R.light(CX, CY, 90, 0.35 * near, 1, 0.25, 0.12, 0);
    }
    poseBoss(R, b, run.t, x, y, 0.26 * (1 - b.hp / (b.max || 1)) + (b.hot > 0 ? 0.07 + 0.04 * sin(t * 40) : 0), k, dt);
  }
}
const SULF = [0.92, 0.88, 0.16], COAL = [1, 0.40, 0.12];
