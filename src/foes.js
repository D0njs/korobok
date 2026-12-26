// Тени, беды и боссы. Тень идёт от края (x0, y0) к блюдцу; p от 0 до 1 её путь, beats его длина в ударах.
// Путь тени не зависит от игрока, иначе повторы перестанут попадать.
import { CX, CY, W, H, SAUCER } from './sim.js';

const TAU = Math.PI * 2;
function radial(f, a, off = 0) {
  const R = Math.hypot(f.x0 - CX, f.y0 - CY), d = R + (SAUCER + 4 - R) * f.p;
  const x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d;
  f.x = x - Math.sin(a) * off; f.y = y + Math.cos(a) * off;
}

export const FOES = {
  mote: { hp: 7, r: 10, beats: 11, bite: 1, pts: 10, move: f => radial(f, f.a) },
  moth: { hp: 6, r: 9, beats: 9, bite: 1, pts: 15, move: f => radial(f, f.a, Math.sin(f.p * TAU * 2.5) * 40 * (1 - f.p) * f.side) },
  soot: { hp: 42, r: 17, beats: 17, bite: 2, pts: 40, move: f => radial(f, f.a) },
  spider: { hp: 11, r: 10, beats: 15, bite: 1, pts: 25, move: f => radial(f, f.a + f.side * f.p * 4.2) },
  beetle: { hp: 24, r: 13, beats: 16, bite: 2, pts: 60, armor: true, move: f => radial(f, f.a) },
  ball: {
    hp: 16, r: 14, beats: 13, bite: 2, pts: 20, move: f => radial(f, f.a),
    onDeath(run, f) {
      for (const k of [-1, 0, 1]) {
        run.foes.push({
          ...f, uid: run.fid++, kind: 'crumb', def: FOES.crumb, a: f.a + k * 0.5 / (1 + f.p), p: Math.max(0, f.p - 0.12),
          dur: FOES.crumb.beats * 30, hp: FOES.crumb.hp, max: FOES.crumb.hp, r: FOES.crumb.r, dead: false, age: 0,
        });
      }
    },
  },
  crumb: { hp: 4, r: 7, beats: 12, bite: 1, pts: 8, move: f => radial(f, f.a) },
};

// Беды гасят живую спичку. Каждая заранее предупреждает: wait > 0, пока она только показана.
export const HAZARDS = {
  drop: {
    boil: true,
    make: (run, s) => ({ kind: 'drop', x: s.x, y: s.y ?? -14, vx: s.vx || 0, vy: s.vy ?? 2.6, r: 8, wait: 45, wait0: 45 }),
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      h.x += h.vx; h.y += h.vy;
      if (h.y > H + 20 || h.x < -30 || h.x > W + 30 || h.y < -30) h.dead = true;
      run.douse(h.x, h.y, h.r, 'drop');
    },
  },
  draft: {
    make: (run, s) => ({ kind: 'draft', x: W / 2, y: s.y, r: 30, dir: s.dir || 1, wait: 60, wait0: 60, life: 45 }),
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      if (--h.life <= 0) h.dead = true;
      const f = run.live;
      if (f && f.on && Math.abs(f.y - h.y) < h.r) run.douse(f.x, f.y, 1, 'draft');
    },
  },
};

export const BOSSES = {
  // Гасильник: медный колпак на длинной ручке. Кружит сверху, а в конце петли накрывает свечу.
  snuffer: {
    make: run => ({ kind: 'snuffer', x: CX, y: -80, r: 34, hp: 620 + run.heat * 90, max: 620 + run.heat * 90, on: false, hot: 0, dead: false }),
    tick(run, b, t) {
      if (b.hot) b.hot--;
      b.on = t > 40;
      if (t < 600) {
        const k = Math.min(1, t / 120);
        b.x = CX + Math.sin(t / 720 * TAU * 3) * 110;
        b.y = -80 + k * 190 + Math.sin(t / 720 * TAU * 5) * 34;
      } else {
        const k = Math.min(1, (t - 600) / 80);
        b.x += (CX - b.x) * 0.12; b.y += (CY - 40 - b.y) * 0.02 + k * 1.2;
        if (t === 690) run.bite(3, CX, CY);
      }
    },
  },
};
