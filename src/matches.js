// Спички. Уровень = сколько одинаковых в коробке: чем больше, тем сильнее каждая из них.
// Поля: r радиус огня, burn урон за тик, trail длина следа в тиках, trailBurn, speed, flash множитель вспышки,
// pierce пробивает панцирь, color цвет пламени, weight частота, cost цена открытия (0: открыта сразу).
// Крючки: tick(run, f, t), onKill(run, f, foe), onFlash(run, f), onEnd(run, f), onDouse(run, f, why) -> true, если не погасла.
export const matchLevel = (flames, type) => flames.reduce((n, f) => n + (f.type === type), 0);

export const MATCHES = [
  { id: 'plain', color: '#ffb347', weight: 10, cost: 0 },
  { id: 'long', color: '#ff8a3c', weight: 8, cost: 0, trail: 80, trailBurn: 0.5 },
  { id: 'fat', color: '#ff5a36', weight: 8, cost: 0, r: 25, speed: 0.72, burn: 1.3 },
  {
    id: 'spark', color: '#fff2b0', weight: 7, cost: 0,
    tick(run, f, t) {
      if (t % Math.max(12, 34 - f.lvl * 6)) return;
      let best = null, bd = 95 + f.lvl * 10;
      for (const e of run.foes) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < bd && !e.def.armor) { bd = d; best = e; } }
      if (best) { run.emit('zap', f.x, f.y, { x2: best.x, y2: best.y, match: 'spark' }); run.hurt(best, 6 + f.lvl * 2, f); }
    },
  },
  { id: 'storm', color: '#ff7a59', weight: 6, cost: 0, onDouse: (run, f) => (f.mem.saved = (f.mem.saved || 0) + 1) <= f.lvl * 60 },
  { id: 'banger', color: '#ff4f6d', weight: 6, cost: 0, onEnd(run, f) { run.boom(f.x, f.y, 90 + f.lvl * 12, 60, f); } },
];
