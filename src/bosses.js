// Боссы. Единственные, кто помнит прошлые петли: раны остаются, повадка каждую петлю та же.
// Общие поля: kind, x, y, r, hp, max, on (можно ли ранить), hot, dead, lift (0 на земле, 1 высоко),
// aim: куда ударит { x, y, r, wait, wait0 }, у броска ещё x2, y2. Крючок flash(run, b) при попадании вспышкой.
import { CX, CY, W, H, BEAT, rng } from './sim.js';

const TAU = Math.PI * 2;
const make = (kind, hp, more) => run => ({
  kind, x: CX, y: -80, r: 32, hp: 0, max: 0, on: false, hot: 0, dead: false, lift: 1, aim: null, seq: more ? more(rng(run.seed ^ 0xB055)) : [], ...run.bossHp(hp),
});
const slide = (b, x, y, k) => { b.x += (x - b.x) * k; b.y += (y - b.y) * k; };
const aim = (x, y, r, wait) => ({ x, y, r, wait, wait0: wait });
// Точки ударов: по кругу, не ближе к свече, чем 95.
const spots = n => r => Array.from({ length: n }, (_, i) => { const a = r() * 0.9 + i * TAU * 0.381 + r() * TAU * 0.1, d = 100 + r() * 50; return [CX + Math.cos(a) * d, CY + Math.sin(a) * d * 1.25]; });

export const BOSSES = {
  // Гасильник: поднимается, целится, падает колпаком. На земле его можно жечь. В конце петли накрывает свечу.
  snuffer: {
    make: make('snuffer', 620, spots(4)),
    tick(run, b, t) {
      const k = Math.floor((t - 30) / 135), s = (t - 30) % 135;
      if (t < 30 || k > 4) return;
      const [x, y] = k < 4 ? b.seq[k] : [CX, CY];
      if (s === 0) b.aim = aim(x, y, 44, 75);
      if (s < 75) { b.on = false; b.lift = Math.min(1, b.lift + 0.05); slide(b, x, y - 26, 0.07); b.aim.wait--; }
      if (s === 75) {
        b.aim = null; b.lift = 0; b.on = true; b.x = x; b.y = y;
        run.emit('slam', x, y, { r: 44 }); run.douse(x, y, 44, 'snuffer', true);
        if (k === 4 && !b.balk) run.bite(3, CX, CY);
        b.balk = false;
      }
    },
    flash(run, b) { if (b.aim && b.aim.x === CX && b.aim.y === CY) b.balk = true; },
  },
  // Царица моли: кружит у свечи, сыплет молью и бьёт крыльями.
  queen: {
    make: make('queen', 700),
    tick(run, b, t) {
      const a = t / 720 * TAU;
      b.on = t > 40; b.lift = 0;
      b.x = CX + Math.sin(a * 2) * 128; b.y = CY - Math.cos(a) * 205;
      if (t % 120 === 60) for (const s of [-1, 1]) run.brood(b, 'moth', s);
      if (t % 180 === 150) run.hazard({ kind: 'draft', y: b.y + (b.y < CY ? 60 : -60), dir: t % 360 < 180 ? 1 : -1 });
    },
  },
  // Филин: сидит, моргает, бросается через поле. Ранить можно, пока сидит.
  owl: {
    make: make('owl', 640, r => { const s = r() < 0.5 ? -1 : 1; return [[60, 90], [300, 500], [300, 100], [60, 510], [180, 60]].map(([x, y]) => [s > 0 ? x : W - x, y]); }),
    tick(run, b, t) {
      const k = Math.floor(t / 150) % 5, s = t % 150, [x, y] = b.seq[k], [x2, y2] = b.seq[(k + 1) % 5];
      b.on = s < 110; b.lift = s < 110 ? 0 : 1;
      if (s < 110) { b.x = x; b.y = y; }
      if (s === 60) b.aim = { ...aim(x, y, 34, 50), x2, y2 };
      if (b.aim) b.aim.wait--;
      if (s === 110) { b.aim = null; run.emit('swoop', x, y, { x2, y2 }); }
      if (s >= 110) { const q = (s - 109) / 40; b.x = x + (x2 - x) * q; b.y = y + (y2 - y) * q; run.douse(b.x, b.y, 30, 'owl'); }
    },
  },
  // Удильщик: приманка тянет огонёк (lx, ly), пасть захлопывается. Ранить можно с открытой пастью.
  angler: {
    make: make('angler', 640),
    tick(run, b, t) {
      const a = t / 720 * TAU + 0.6, s = t % 180, f = run.live;
      b.lift = 0; b.x = CX + Math.cos(a) * 125; b.y = CY + Math.sin(a) * 200;
      b.lx = b.x - Math.cos(a) * 46; b.ly = b.y - Math.sin(a) * 46;
      b.on = s >= 60 && s < 175;
      if (s === 60) b.aim = aim(b.x, b.y, 56, 60);
      if (b.aim) { b.aim.x = b.x; b.aim.y = b.y; if (--b.aim.wait <= 0) { b.aim = null; run.emit('snap', b.x, b.y, { r: 56 }); run.douse(b.x, b.y, 56, 'angler'); } }
      if (f && f.on && s < 120) { const dx = b.lx - f.x, dy = b.ly - f.y, d = Math.hypot(dx, dy); if (d < 120 && d > 4) run.drag(f, dx / d * 1.3, dy / d * 1.3); }
    },
  },
  // Кукловод: ходит над сценой, водит софитами и куклами.
  puppet: {
    make: make('puppet', 700),
    tick(run, b, t) {
      b.on = t > 40; b.lift = 0.5;
      b.x = CX + Math.sin(t / 720 * TAU * 2) * 120; b.y = 84 + Math.sin(t / 720 * TAU * 4) * 20;
      if (t % 180 === 60) { const s = t % 360 < 180 ? 1 : -1; run.hazard({ kind: 'spot', x: s > 0 ? 40 : W - 40, y: 160 + (t % 720) / 720 * 280, vx: s * 1.5, r: 42 }); }
      if (t % 180 === 90) run.brood(b, 'mask', 1);
    },
  },
  // Зима: под ледяной коркой, её колет только вспышка или взрыв (ice). Морозит круги.
  winter: {
    make: make('winter', 520, spots(6)),
    tick(run, b, t) {
      const a = -t / 720 * TAU;
      b.lift = 0; b.x = CX + Math.cos(a) * 120; b.y = CY + Math.sin(a) * 185;
      if (t === 0) b.ice = 0;
      if (b.ice > 0) b.ice--;
      b.on = b.ice > 0;
      if (t % 110 === 40) { const [x, y] = b.seq[Math.floor(t / 110) % 6]; run.hazard({ kind: 'frost', x, y, r: 48 }); }
    },
    flash(run, b) { if (!b.ice) run.emit('crack', b.x, b.y); b.ice = 150; },
  },
};
