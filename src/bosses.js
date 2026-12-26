// Боссы. Единственные, кто помнит прошлые петли: раны остаются, а повадка каждую петлю та же,
// поэтому однажды удачно поставленная спичка ранит босса снова и снова.
//
// Общее правило: если босса жгут в миг, когда он тянется к свече, укус срывается (lunge).
// Поля: kind, x, y, r, hp, max, on (можно ли ранить), hot, dead, lift (0 на земле, 1 высоко),
// aim: куда ударит { x, y, r, wait, wait0, bite }, bite: целит в свечу; у броска филина ещё x2, y2.
// Свои поля: lx, ly приманка удильщика; ice тики без корки у Зимы; threads нитки кукловода [{ x, y0, y1, hp, max }].
// Крючок crack(run, b): рядом случилась вспышка или взрыв.
import { CX, CY, W, rng } from './sim.js';
import { heatAt } from './matches.js';

const TAU = Math.PI * 2, LAST = 690;                        // последний удар петли, на нём чаще всего кусают
const make = (kind, hp, seq) => run => ({
  kind, x: CX, y: -80, r: 32, on: false, hot: 0, dead: false, lift: 1, aim: null, seq: seq ? seq(rng(run.seed ^ 0xB055)) : null, ...run.bossHp(hp),
});
const slide = (b, x, y, k) => { b.x += (x - b.x) * k; b.y += (y - b.y) * k; };
const aim = (b, x, y, r, wait, bite = false) => { b.aim = { x, y, r, wait, wait0: wait, bite }; };
const mad = run => run.fury > 1;
// Укус свечи: предупреждён кругом у блюдца, срывается, если босс в этот миг горит.
function lunge(run, b, n) {
  b.aim = null;
  if (b.hot) { run.emit('balk', CX, CY, { kind: b.kind }); return; }
  run.bite(n, CX, CY);
}
// Точки ударов: по кругу, не ближе к свече, чем 100.
const spots = n => r => Array.from({ length: n }, (_, i) => { const a = i * TAU * 0.381 + r() * 1.2, d = 100 + r() * 45; return [CX + Math.cos(a) * d, CY + Math.sin(a) * d * 1.35]; });

export const BOSSES = {
  // Гасильник: поднимается, целится, падает колпаком. На полу его можно жечь. Последним ударом накрывает свечу.
  snuffer: {
    make: make('snuffer', 1750, spots(6)),
    tick(run, b, t) {
      const P = mad(run) ? 120 : 150, k = Math.floor((t + P - 90) / P), s = (t + P - 90) % P, last = 90 + P * k >= LAST, [x, y] = last ? [CX, CY] : b.seq[k % 6];
      if (s >= P - 75 && !b.aim) aim(b, x, y, 44, 75, last);
      if (b.aim) {
        b.aim.wait--; b.lift = Math.min(1, b.lift + 0.08); b.on = last && b.aim.wait < 60;
        slide(b, x, last ? y - 30 : y - 34, 0.08);
      } else { b.on = b.lift === 0; }
      if (s === 0 && b.aim) {
        const { x, y, bite } = b.aim;                    // бьёт ровно туда, куда целил
        b.lift = 0; b.on = true; b.x = x; b.y = y;
        run.emit('slam', x, y, { r: 44 }); run.douse(x, y, 44, 'snuffer', true);
        if (bite) lunge(run, b, 3); else b.aim = null;
      }
    },
  },
  // Царица моли: летает восьмёркой над свечой, сыплет молью и бьёт крыльями. Пролетая над свечой, срывает воск.
  queen: {
    make: make('queen', 2800),
    tick(run, b, t) {
      const a = t / 720 * TAU, over = (t + 180) % 360;        // над свечой на ударах 6 и 18
      b.on = t > 30; b.lift = 0.3;
      b.x = CX + Math.sin(a * 2) * 128; b.y = CY - Math.cos(a) * 205;
      if (over === 300) aim(b, CX, CY, 40, 60, true);
      if (b.aim) b.aim.wait--;
      if (over === 0 && b.aim) lunge(run, b, 1 + mad(run));
      if (t % (mad(run) ? 90 : 120) === 60) run.brood(b, 'moth', t % 240 < 120 ? 1 : -1);
      if (t % (mad(run) ? 180 : 360) === 90) run.hazard({ kind: 'draft', y: b.y, dir: b.y < CY ? 1 : -1 });       // ветер остаётся позади неё
    },
  },
  // Филин: сидит на ветке, моргает и бросается через поле. Каждый второй бросок через свечу. Жечь, пока сидит.
  owl: {
    make: make('owl', 1750, r => { const s = r() < 0.5 ? 1 : -1; return [[62, 96], [298, 504], [298, 150], [62, 450], [180, 70]].map(([x, y]) => [s > 0 ? x : W - x, y]); }),
    tick(run, b, t) {
      const P = 150, k = Math.floor(t / P) % 5, s = t % P, [x, y] = b.seq[k], [x2, y2] = b.seq[(k + 1) % 5], rest = P - 36, prey = k === 0 || k === 2;
      if (s < rest) { b.x = x; b.y = y; b.lift = 0; b.on = t > 20; }
      if (s === rest - 60) { aim(b, x, y, 32, 60, prey); b.aim.x2 = x2; b.aim.y2 = y2; }
      if (b.aim) b.aim.wait--;
      if (s === rest) { b.calm = !b.hot; run.emit('swoop', x, y, { x2, y2 }); }
      if (s >= rest) {
        const q = (s - rest + 1) / 36; b.aim = null; b.lift = 1; b.on = false;
        b.x = x + (x2 - x) * q; b.y = y + (y2 - y) * q; run.douse(b.x, b.y, 28, 'owl');
        if (s === rest + 18 && prey) { if (b.calm) run.bite(1 + mad(run), CX, CY); else run.emit('balk', CX, CY, { kind: 'owl' }); }
      }
    },
  },
  // Удильщик: приманка (lx, ly) тянет огонёк, пасть хлопает на каждый второй такт. Жечь, пока пасть открыта.
  angler: {
    make: make('angler', 1900),
    tick(run, b, t) {
      const bold = t >= LAST - 120, a = t / 720 * TAU * 0.8 + 0.6 + (run.seed % 6), s = t % 180, f = run.live, near = bold ? Math.max(0.55, 1 - (t - LAST + 120) / 180) : 1;
      b.lift = 0; b.x = CX + Math.cos(a) * 126 * near; b.y = CY + Math.sin(a) * 205 * near;
      b.lx = b.x - Math.cos(a) * 44; b.ly = b.y - Math.sin(a) * 52;
      b.on = s >= 70 && s < 178 && t > 40;
      if (!bold && s === 70) aim(b, b.x, b.y, 54, 50);
      if (t === LAST - 75) aim(b, CX, CY, 44, 75, true);
      if (b.aim && !b.aim.bite) { b.aim.x = b.x; b.aim.y = b.y; }
      if (b.aim && --b.aim.wait <= 0) {
        if (b.aim.bite) lunge(run, b, 3);
        else { b.aim = null; run.emit('snap', b.x, b.y, { r: 54 }); run.douse(b.x, b.y, 54, 'angler'); }
      }
      if (f && f.on && s < 120) { const dx = b.lx - f.x, dy = b.ly - f.y, d = Math.hypot(dx, dy), k = mad(run) ? 2 : 1.4; if (d < 125 && d > 4) run.drag(f, dx / d * k, dy / d * k); }
    },
  },
  // Кукловод: висит над сценой на трёх нитках. Пережги все три, и он рухнет. Водит софитами, в конце тянет руку к свече.
  puppet: {
    make: make('puppet', 1900),
    tick(run, b, t) {
      if (t === 0) { b.fall = 0; b.threads = [-1, 0, 1].map(() => ({ x: 0, y0: 0, y1: 0, hp: 26, max: 26 })); }
      const reach = t >= LAST - 90;
      if (b.fall > 0) {
        b.fall--; b.on = true; b.lift = 0; slide(b, b.x, 150, 0.1);
        if (b.fall === 0) for (const h of b.threads) h.hp = h.max;
      } else {
        b.on = reach; b.lift = 1;
        if (reach) { if (t === LAST - 90) aim(b, CX, CY, 44, 90, true); slide(b, CX, CY - 40, 0.05); }
        else slide(b, CX + Math.sin(t / 720 * TAU * 2) * 96, 70, 0.12);
      }
      let whole = 0;
      b.threads.forEach((h, i) => {
        h.x = b.x + (i - 1) * 52; h.y0 = b.y + 14; h.y1 = b.y + 118;
        if (h.hp <= 0 || b.fall > 0 || reach) return;
        for (let y = h.y0; y <= h.y1; y += 26) { const q = heatAt(run, h.x, y, 7); if (q.sum) { h.hp -= q.sum; break; } }
        if (h.hp <= 0) run.emit('thread', h.x, h.y0 + 40, { i }); else whole++;
      });
      if (!whole && !b.fall && !reach && t > 10) { b.fall = 170; run.emit('fall', b.x, b.y); }
      if (b.aim) { b.aim.wait--; if (b.aim.wait <= 0) { if (b.fall > 0) b.aim = null; else lunge(run, b, 3); } }
      if (t % (mad(run) ? 120 : 180) === 60 && !reach) { const s = Math.floor(t / 120) % 2 ? 1 : -1; run.hazard({ kind: 'spot', x: s > 0 ? 34 : W - 34, y: 190 + (t * 7 % 260), vx: s * 1.7, r: 42 }); }
    },
  },
  // Зима: обходит свечу под ледяной коркой. Вспышка или взрыв рядом раскалывают корку на пять ударов. Морозит круги.
  winter: {
    make: make('winter', 2100, spots(8)),
    tick(run, b, t) {
      const a = -t / 720 * TAU + run.seed % 7, reach = t >= LAST - 90, k = reach ? Math.max(0.45, 1 - (t - LAST + 90) / 110) : 1;
      if (t === 0) b.ice = 0;
      if (b.ice > 0) b.ice--;
      b.lift = 0; b.on = b.ice > 0; b.x = CX + Math.cos(a) * 118 * k; b.y = CY + Math.sin(a) * 180 * k;
      if (t === LAST - 90) aim(b, CX, CY, 44, 90, true);
      if (b.aim && --b.aim.wait <= 0) lunge(run, b, 3);
      const P = mad(run) ? 75 : 105;
      if (t % P === 30) { const [x, y] = b.seq[Math.floor(t / P) % 8]; run.hazard({ kind: 'frost', x, y, r: 48 }); }
    },
    crack(run, b) { if (!b.ice) run.emit('crack', b.x, b.y); b.ice = 150; },
  },
};
