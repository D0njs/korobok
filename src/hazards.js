// Беды. Каждая заранее предупреждает: пока wait > 0, она только показана. Гасят лишь живую спичку.
// Блюдце у свечи укрывает от всех бед, поэтому безопасный путь есть в любой петле.
// Поля: kind, x, y, r (радиус, у полос половина высоты), dir, wait, wait0, life.
import { W, H, CX, CY, SAUCER } from './sim.js';

const wait = (h, n) => { h.wait = h.wait0 = n; return h; };

export const HAZARDS = {
  // Капля падает сверху и шипит, если попала на блюдце.
  drop: {
    boil: true,
    make: (run, s) => wait({ kind: 'drop', x: s.x, y: s.y ?? -14, vx: s.vx || 0, vy: s.vy ?? 2.8, r: 9, dir: 1 }, 45),
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      h.x += h.vx; h.y += h.vy;
      if (Math.hypot(h.x - CX, h.y - CY) < SAUCER - 8) { h.dead = true; run.emit('steam', h.x, h.y); return; }
      if (h.y > H + 20 || h.x < -30 || h.x > W + 30 || h.y < -30) h.dead = true;
      run.douse(h.x, h.y, h.r, 'drop');
    },
  },
  // Сквозняк: полоса во всю ширину, высота 2r.
  draft: {
    make: (run, s) => wait({ kind: 'draft', x: W / 2, y: s.y, r: s.r || 28, dir: s.dir || 1, life: 45 }, 60),
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      if (--h.life <= 0) h.dead = true;
      const f = run.live;
      if (f && f.on && Math.abs(f.y - h.y) < h.r) run.douse(f.x, f.y, 1, 'draft');
    },
  },
  // Иней: круг на полу, который схватывается через секунду с четвертью.
  frost: {
    boil: true,
    make: (run, s) => wait({ kind: 'frost', x: s.x, y: s.y, r: s.r || 40, dir: 1, life: s.life || 90 }, s.wait || 75),
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      if (--h.life <= 0) h.dead = true;
      run.douse(h.x, h.y, h.r - 5, 'frost');
    },
  },
  // Волна: стена воды высотой 2r идёт поперёк поля. Обходи сверху или снизу.
  wave: {
    make: (run, s) => { const dir = s.dir || 1; return wait({ kind: 'wave', x: dir > 0 ? -16 : W + 16, y: s.y, r: s.r || 78, dir, v: s.v || 2.4 }, 60); },
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      h.x += h.dir * h.v;
      if (h.x < -40 || h.x > W + 40) h.dead = true;
      const f = run.live;
      if (f && f.on && Math.abs(f.y - h.y) < h.r && Math.abs(f.x - h.x) < 14) run.douse(f.x, f.y, 1, 'wave');
    },
  },
  // Софит: круг света ползёт по сцене, в нём огонёк гаснет.
  spot: {
    make: (run, s) => wait({ kind: 'spot', x: s.x, y: s.y, vx: s.vx || 0, vy: s.vy || 0, r: s.r || 40, dir: s.dir || 1, life: s.life || 180 }, 60),
    tick(run, h) {
      if (h.wait > 0) { h.wait--; return; }
      h.x += h.vx; h.y += h.vy;
      if (--h.life <= 0) h.dead = true;
      run.douse(h.x, h.y, h.r - 5, 'spot');
    },
  },
};
