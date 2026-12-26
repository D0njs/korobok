// Простой бот для браузера: бежит к самой опасной тени и обходит беды.
export function pilot(run) {
  const f = run.live; let best = null, bs = 1e9;
  if (!f || !f.on) return [0, 0];
  for (const e of run.foes) {
    if (e.def.armor) continue;
    const covered = run.flames.some(g => g !== f && g.on && Math.hypot(g.x - e.x, g.y - e.y) < 45);
    const s = Math.hypot(e.x - f.x, e.y - f.y) + (1 - e.p) * 190 + (covered ? 120 : 0) - (e.debt ? 70 : 0);
    if (s < bs) { bs = s; best = e; }
  }
  let [x, y] = best ? [best.x, best.y] : run.boss && run.boss.on ? [run.boss.x, run.boss.y] : [180, 210];
  for (const h of run.hazards) {
    if (h.kind === 'draft' || h.kind === 'wave') { if (Math.abs(f.y - h.y) < 60) y = f.y + (f.y < h.y ? -40 : 40); continue; }
    const dx = f.x - h.x, dy = f.y - h.y, d = Math.hypot(dx, dy);
    if (d < 52 + h.r) { x = f.x + (dx / (d || 1)) * 60; y = f.y + (dy / (d || 1)) * 30; }
  }
  return [x, y];
}
