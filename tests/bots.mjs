// Боты: гоняют партии без экрана и показывают, какая манера игры выигрывает.
import { Run, W, H, CX, CY, rng, LOOP } from '../src/sim.js';

export const BOTS = {
  still: () => [CX, CY - 60],
  orbit: run => { const a = run.t / 60 * 3.4 + run.n; return [CX + Math.cos(a) * 66, CY + Math.sin(a) * 66]; },
  hunter: run => {               // бежит к самой опасной тени, до которой дотянется
    const f = run.live; let best = null, bs = 1e9;
    for (const e of run.foes) {
      if (e.def.armor) continue;
      const covered = run.flames.some(g => g !== f && g.on && Math.hypot(g.x - e.x, g.y - e.y) < 45);
      const s = Math.hypot(e.x - f.x, e.y - f.y) + (1 - e.p) * 190 + (covered ? 120 : 0) - (e.debt ? 70 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    let [x, y] = best ? [best.x, best.y] : [CX, CY - 90];
    for (const h of run.hazards) {
      if (h.kind === 'draft') { if (Math.abs(f.y - h.y) < 55) y = f.y + (f.y < h.y ? -40 : 40); continue; }
      const dx = f.x - h.x, dy = f.y - h.y, d = Math.hypot(dx, dy);
      if (d < 60) { x = f.x + (dx / (d || 1)) * 60; y = f.y + (dy / (d || 1)) * 20; }
    }
    return [x, y];
  },
};

export function play(bot, opt) {
  const run = new Run(opt), r = rng(opt.seed + 5);
  let guard = 0;
  while (run.phase !== 'won' && run.phase !== 'lost' && guard++ < LOOP * 60) {
    if (run.phase === 'choose') run.strike(run.offer[Math.floor(r() * run.offer.length)]);
    const [x, y] = run.live && run.live.on ? BOTS[bot](run) : [0, 0];
    run.step(x, y); run.events.length = 0;
  }
  return run;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const N = +process.argv[2] || 60;
  for (const bot of Object.keys(BOTS)) {
    let win = 0, loops = 0, score = 0, fl = 0, t0 = performance.now(), ticks = 0;
    for (let s = 1; s <= N; s++) { const r = play(bot, { box: process.argv[3] || 'kitchen', heat: +process.argv[4] || 0, seed: s * 7919 }); win += r.phase === 'won'; loops += r.n + 1; score += r.score; fl += r.stats.flashes; ticks += (r.n + 1) * LOOP; }
    console.log(bot.padEnd(8), 'побед', (win / N * 100).toFixed(0) + '%', 'петель', (loops / N).toFixed(1), 'очки', Math.round(score / N), 'вспышек', (fl / N).toFixed(0), ((performance.now() - t0) / ticks * 1000).toFixed(1) + 'мкс/тик');
  }
}
