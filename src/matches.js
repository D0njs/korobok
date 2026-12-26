// Спички и этикетки. Уровень = сколько одинаковых в коробке (не больше пяти): чем больше, тем сильнее каждая из них.
//
// Поля спички (число или функция от уровня): r радиус огня, burn урон за тик, trail длина следа в тиках, trailBurn урон следа,
// speed скорость, flash множитель вспышки, full за сколько тиков разлуки вспышка набирает полную силу, len сколько тиков горит,
// pierce пробивает панцирь, color цвет пламени, weight частота в коробке, cost цена (0: открыта сразу).
// Крючки: tick(run, f, t), onKill(run, f, foe), onFlash(run, f), onEnd(run, f), onLoop(run, lvl) после чистой петли,
// onDouse(run, f, why) -> true, если беда не погасила, onMark(run, f) повтор того же на записи.
// tick меняет f.grow (размер) и f.fire (жар); их видно в графике.
import { CX, CY, SPEED, BEAT, SAUCER } from './sim.js';

export const matchLevel = (flames, type) => Math.min(5, flames.reduce((n, f) => n + (f.type === type), 0));

const moved = (f, t) => (t ? Math.hypot(f.path[t * 2] - f.path[t * 2 - 2], f.path[t * 2 + 1] - f.path[t * 2 - 1]) : 0);
const far = f => Math.hypot(f.x - CX, f.y - CY);

// Замкнутая петля пути: возвращает номер тика, где путь пересёк сам себя, или -1.
function closed(f, t, from) {
  const P = f.path, x = P[t * 2], y = P[t * 2 + 1];
  for (let i = t - 24; i >= from; i -= 2) {
    const dx = P[i * 2] - x, dy = P[i * 2 + 1] - y;
    if (dx * dx + dy * dy < 150) return i;
  }
  return -1;
}
// Лежит ли точка внутри куска пути от тика a до тика b.
export function inside(P, a, b, x, y) {
  let odd = false;
  for (let i = a, j = b; i <= b; j = i, i += 3) {
    const yi = P[i * 2 + 1], yj = P[j * 2 + 1];
    if ((yi > y) !== (yj > y) && x < (P[j * 2] - P[i * 2]) * (y - yi) / (yj - yi) + P[i * 2]) odd = !odd;
  }
  return odd;
}

export const MATCHES = [
  // Простая: ходит сквозь себя прежнюю, вспышка с ней набирает силу почти сразу.
  { id: 'plain', color: '#ffb347', weight: 10, cost: 0, burn: l => 1 + 0.1 * (l - 1), flash: l => 1 + 0.05 * (l - 1), full: 80 },
  // Каминная: длинный след. Ставь им заборы поперёк дороги.
  { id: 'long', color: '#ff8a3c', weight: 8, cost: 0, burn: 0.9, trail: l => 68 + 12 * l, trailBurn: l => 0.45 + 0.05 * l },
  // Толстушка: большой медленный огонь.
  { id: 'fat', color: '#ff5a36', weight: 8, cost: 0, r: l => 23 + l, speed: 0.74, burn: l => 1.15 + 0.1 * l },
  // Бенгальская: сама бьёт ближнюю тень, касаться не нужно.
  {
    id: 'spark', color: '#fff2b0', weight: 7, cost: 0, burn: 0.6,
    tick(run, f, t) {
      if (f.home || t % (32 - 3 * f.lvl)) return;
      const e = run.nearest(f.x, f.y, 90 + 8 * f.lvl);
      if (e) run.zap(f, f.x, f.y, e, 6 + 2 * f.lvl);
    },
  },
  // Штормовая: беда не гасит её, а раздувает.
  {
    id: 'storm', color: '#ff7a59', weight: 6, cost: 0, burn: l => 1 + 0.08 * l,
    onDouse(run, f) { if (f.fan < 60) { run.mark(f); this.onMark(run, f); run.stats.saves++; } return true; },
    onMark(run, f) { run.fan(f, 130 + 30 * f.lvl); },
  },
  // Петарда: хлопает каждые шесть ударов. f.fuse: сколько тиков до хлопка.
  {
    id: 'banger', color: '#ff4f6d', weight: 6, cost: 0, burn: 0.8,
    tick(run, f, t) { f.fuse = 180 - t % 180; if (t && f.fuse === 180) this.onEnd(run, f); },
    onEnd(run, f) { run.boom(f.x, f.y, 74 + 8 * f.lvl, 34 + 8 * f.lvl, f); },
  },
  // Аркан: замкни петлю, и всё внутри сгорит. Вокруг свечи не работает.
  {
    id: 'lasso', color: '#ffd23f', weight: 6, cost: 60, burn: 0.75, trail: 90, trailBurn: 0.2,
    tick(run, f, t) {
      const from = Math.max(f.mem.cut || 0, t - 170), i = closed(f, t, from);
      if (i < 0) return;
      let area = 0;
      for (let k = i, j = t; k <= t; j = k, k += 3) area += f.path[j * 2] * f.path[k * 2 + 1] - f.path[k * 2] * f.path[j * 2 + 1];
      if (Math.abs(area) < 4200) return;
      f.mem.cut = t;
      if (inside(f.path, i, t, CX, CY)) return;
      run.emit('lasso', f.x, f.y, { flame: f.id, from: i, to: t });
      run.stats.lassos++;
      for (const e of run.foes) if (!e.dead && inside(f.path, i, t, e.x, e.y)) run.hurt(e, 34 + 14 * f.lvl, f, true);
    },
  },
  // Зеркальная: второй огонёк по другую сторону свечи (f.clone).
  { id: 'mirror', color: '#8fe3ff', weight: 6, cost: 90, burn: l => 0.75 + 0.07 * l, clone: true },
  // Фонарик: стоит на месте и растёт.
  {
    id: 'lantern', color: '#ffe066', weight: 6, cost: 120, burn: l => 0.9 + 0.05 * l,
    tick(run, f, t) {
      const g = f.mem.g || 0;
      f.mem.g = moved(f, t) < 1.3 ? Math.min(1, g + 1 / 80) : Math.max(0, g - 1 / 25);
      f.grow = 0.9 + f.mem.g * (1.2 + 0.15 * f.lvl);
    },
  },
  // Серная: на каждый удар роняет горящую лужу.
  {
    id: 'sulfur', color: '#d9e021', weight: 6, cost: 160, burn: 0.8,
    tick(run, f, t) { if (t && t % BEAT === 0 && !f.home) run.puddle(f, f.x, f.y, 17 + 2 * f.lvl, 130 + 20 * f.lvl, 0.35 + 0.05 * f.lvl); },
  },
  // Молния: заряжается от бега (f.charge) и бьёт цепью при касании.
  {
    id: 'bolt', color: '#7ab8ff', weight: 6, cost: 200, burn: 0.8,
    tick(run, f, t) {
      f.charge = Math.min(1, (f.mem.q || 0) + moved(f, t) / 170); f.mem.q = f.charge;
      if (f.charge < 1 || f.home) return;
      let e = run.nearest(f.x, f.y, 26), x = f.x, y = f.y;
      if (!e) return;
      f.mem.q = 0;
      const hit = new Set();
      for (let k = 0; e && k < 3 + f.lvl; k++) {
        hit.add(e); run.zap(f, x, y, e, 11 + 3 * f.lvl);
        x = e.x; y = e.y; e = run.nearest(x, y, 95, hit);
      }
    },
  },
  // Студёная: рядом с ней тени стынут, отстают и хуже терпят огонь.
  {
    id: 'cold', color: '#b8e8ff', weight: 5, cost: 250, burn: 0.55,
    tick(run, f) { if (!f.home) run.near(f.x, f.y, 56 + 4 * f.lvl, e => { e.slow = 24; e.chill = 60 + 12 * f.lvl; }); },
  },
  // Магнит: стягивает к себе теней.
  {
    id: 'magnet', color: '#c77dff', weight: 5, cost: 300, burn: 0.9,
    tick(run, f) {
      if (f.home) return;
      run.near(f.x, f.y, 100 + 8 * f.lvl, e => {
        const dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, 2 + 0.25 * f.lvl) / d;
        e.ox += dx * k; e.oy += dy * k;
      });
    },
  },
  // Комета: чем быстрее, тем жарче.
  {
    id: 'comet', color: '#ff9ff3', weight: 5, cost: 360, speed: 1.3, burn: l => 1.7 + 0.15 * l,
    tick(run, f, t) { const v = Math.min(1, moved(f, t) / (SPEED * 1.25)); f.fire = 0.25 + v * v; },
  },
  // Золотая: очки и искры. Чем дальше от свечи, тем больше.
  {
    id: 'gold', color: '#ffc400', weight: 5, cost: 420, burn: l => 1 + 0.06 * l,
    onKill(run, f, e) { const k = far(e) > 150 ? 2 : 1; run.stats.gold += k; run.score += 10 * k * f.lvl; },
  },
  // Двойняшка: вспышка сильнее, после неё обе горят жарче.
  { id: 'twin', color: '#ff7eb6', weight: 5, cost: 490, burn: 0.9, flash: l => 1.25 + 0.07 * l, onFlash(run, f) { run.fan(f, 50); } },
  // Огарок: вдвое короче, вдвое жарче.
  { id: 'stub', color: '#ff6b35', weight: 5, cost: 560, burn: l => 1.9 + 0.15 * l, r: 17, len: l => 360 + 30 * (l - 1) },
  // Феникс: погасла от беды, взорвалась и загорелась снова.
  {
    id: 'phoenix', color: '#ff3d00', weight: 5, cost: 640, burn: 1.05,
    onDouse(run, f) {
      if (f.safe > 0) return true;
      if ((f.mem.lives ??= f.lvl > 2 ? 2 : 1) <= 0) return false;
      f.mem.lives--; run.mark(f); this.onMark(run, f); run.stats.saves++;
      return true;
    },
    onMark(run, f) { f.safe = 45; run.fan(f, 120); run.emit('rebirth', f.x, f.y, { flame: f.id }); run.boom(f.x, f.y, 100 + 8 * f.lvl, 50 + 10 * f.lvl, f); },
  },
  // Уголёк: сожжённые тени оставляют угли.
  { id: 'ember', color: '#ff8552', weight: 5, cost: 730, burn: 0.95, onKill(run, f, e) { run.puddle(f, e.x, e.y, 14 + f.lvl, 90 + 20 * f.lvl, 0.4 + 0.05 * f.lvl, 'ember'); } },
  // Маяк: волна на каждый такт жжёт теней и раздувает соседние огни.
  {
    id: 'beacon', color: '#64dfdf', weight: 5, cost: 830, burn: 0.75,
    tick(run, f, t) {
      if (!t || t % (BEAT * 3) || f.home) return;
      const r = 84 + 8 * f.lvl;
      run.emit('ring', f.x, f.y, { r, match: 'beacon' });
      run.near(f.x, f.y, r, e => run.hurt(e, 7 + 3 * f.lvl, f));
      for (const g of run.flames) if (g !== f && g.on && Math.hypot(g.x - f.x, g.y - f.y) < r) run.fan(g, 40);
    },
  },
  // Игла: узкая и жаркая, пробивает панцирь и не замечает силы у свечи.
  { id: 'needle', color: '#e0e0ff', weight: 5, cost: 950, r: 10, burn: l => 1.6 + 0.15 * l, pierce: true },
  // Восковая: чистая петля возвращает воск.
  { id: 'wax', color: '#fff1c1', weight: 4, cost: 1100, burn: 1, onLoop(run, lvl) { run.heal(1 + (lvl > 2) + (lvl > 4)); } },
  // Лунная: сильна у свечи, вдали тускла.
  {
    id: 'moon', color: '#cfd8ff', weight: 4, cost: 1280, r: 17,
    burn: l => 1.7 + 0.15 * l,
    tick(run, f) { f.fire = Math.max(0.35, Math.min(1.15, 1.75 - far(f) / 130)); },
  },
  // Тихоня: разгорается к концу.
  {
    id: 'slow', color: '#b5651d', weight: 4, cost: 1500, burn: l => 1.7 + 0.15 * l,
    tick(run, f, t) { const k = t / 720; f.fire = 0.25 + k; f.grow = 0.75 + 0.8 * k; },
  },
];

// Этикетки. Одна клеится перед партией и меняет манеру игры. goal: достижение, которое её открывает.
// mods: wax запас свечи, speed, burn, trail, r, flashR, flashDmg, choices, guard (сколько бед за петлю простит),
// level (прибавка к уровню всех спичек), sparks (множитель искр), dawn (множитель огня в первые 4 секунды), heal (воск за чистую петлю).
export const LABELS = [
  { id: 'swallow', mods: { speed: 1.08 } },
  { id: 'bear', goal: 'firstWin', mods: { wax: 4, speed: 0.88 } },
  { id: 'rocket', goal: 'far200', mods: { speed: 1.35, burn: 0.85 } },
  { id: 'cat', goal: 'kinds12', mods: { choices: 4, wax: -2 } },
  { id: 'sun', goal: 'flash1000', mods: { flashR: 1.35, flashDmg: 1.25, burn: 0.85 } },
  { id: 'ship', goal: 'attic', mods: { guard: 1, wax: -1 } },
  { id: 'fox', goal: 'kills5000', mods: { trail: 1.8, burn: 0.92 } },
  { id: 'rooster', goal: 'combo60', mods: { dawn: 1.7, burn: 0.92 } },
  { id: 'whale', goal: 'clean6', mods: { heal: 1, wax: -4 } },
  { id: 'mushroom', goal: 'forest', mods: { r: 1.35, speed: 0.9, wax: -2 } },
  { id: 'doll', goal: 'five', mods: { level: 1, choices: -1 } },
  { id: 'horseshoe', goal: 'gold300', mods: { sparks: 1.5, wax: -3 } },
];
