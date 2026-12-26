// Спички и этикетки. Уровень = сколько одинаковых в коробке (не больше пяти): чем больше, тем сильнее каждая из них.
//
// Поля спички (число или функция от уровня): r радиус огня, burn урон за тик, trail длина следа в тиках, trailBurn урон следа,
// speed скорость, flash множитель вспышки, full за сколько тиков разлуки вспышка набирает полную силу, len сколько тиков горит,
// pierce пробивает панцирь, keen какую долю силы тени у свечи не замечает, color цвет пламени, weight частота в коробке, cost цена (0: открыта сразу).
// Крючки: tick(run, f, t), onKill(run, f, foe), onEnd(run, f), onLoop(run, lvl) после чистой петли,
// onMeet(run, f, x, y) перед взрывом вспышки и onFlash(run, f, c, x, y, g, kills) после него: c сила 0..1, g вторая спичка. Нрав обеих складывается,
// onDouse(run, f, why) -> true, если беда не погасила, onMark(run, f) повтор того же на записи.
// tick меняет f.grow (размер) и f.fire (жар); их видно в графике.
import { CX, CY, W, H, SPEED, BEAT, SAUCER } from './sim.js';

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

// Огонь по точкам: раз в тик kindle раскладывает головы, следы и отражения, потом heatAt только сравнивает расстояния.
// Отдельные массивы вместо объектов: на каждую тень приходится до 17 огней, это самое горячее место игры.
const PTS = new Float32Array(16384), HIT = { sum: 0, by: null, pierce: false }, MAX = 48;
const N = 11, F = new Float32Array(MAX * N), OWNER = new Array(MAX).fill(null);
export function kindle(run, t) {
  const cheer = run.cheer > 0 ? 1.5 : 1;
  let n = 0, k = 0;
  for (const f of run.flames) {
    if (!f.on) continue;
    const R = f.r * f.grow, P = f.path, i0 = n, far = Math.min(f.trail, t);
    let x0 = f.x - R, x1 = f.x + R, y0 = f.y - R, y1 = f.y + R;
    let ux = f.x, uy = f.y;
    for (let j = 5; j <= far; j += 5) {
      const x = P[(t - j) * 2], y = P[(t - j) * 2 + 1], gap = Math.max(Math.abs(x - ux), Math.abs(y - uy));
      // След росчерка сплошной: между далёкими точками ставим промежуточные.
      for (let q = 22; q < gap; q += 22) { const mx = ux + (x - ux) * q / gap, my = uy + (y - uy) * q / gap; if ((mx - CX) ** 2 + (my - CY) ** 2 > SAUCER * SAUCER) { PTS[n++] = mx; PTS[n++] = my; } }
      ux = x; uy = y;
      if ((x - CX) * (x - CX) + (y - CY) * (y - CY) < SAUCER * SAUCER) continue;
      PTS[n++] = x; PTS[n++] = y;
      if (x - 6 < x0) x0 = x - 6; if (x + 6 > x1) x1 = x + 6; if (y - 6 < y0) y0 = y - 6; if (y + 6 > y1) y1 = y + 6;
    }
    const hot = f.home ? 0 : f.burn * f.fire * cheer, tail = f.trailBurn * (f.fan > 0 ? 1.5 : 1) * (f.blaze > 0 ? 3 : 1) * cheer;
    OWNER[k] = f; put(k++, x0, x1, y0, y1, f.x, f.y, f.home ? 0 : R, hot, tail, i0, n);
    if (!f.clone) continue;
    const m = n;                                  // у отражения и след отражённый
    for (let i = i0; i < m; i += 2) { PTS[n++] = W - PTS[i]; PTS[n++] = H - PTS[i + 1]; }
    OWNER[k] = f; put(k++, W - x1, W - x0, H - y1, H - y0, W - f.x, H - f.y, f.home ? 0 : R, hot, tail, m, n);
  }
  run.lit = k;
}
function put(k, x0, x1, y0, y1, x, y, R, hot, tail, a, b) {
  const i = k * N;
  F[i] = x0; F[i + 1] = x1; F[i + 2] = y0; F[i + 3] = y1; F[i + 4] = x; F[i + 5] = y; F[i + 6] = R; F[i + 7] = hot; F[i + 8] = tail; F[i + 9] = a; F[i + 10] = b;
}
// Сколько урона получает круг (x, y, r) за тик и от кого. hard: сила тени у свечи, у босса и ниток ноль.
// Ответ лежит в одном общем объекте.
export function heatAt(run, x, y, r, hard = 0) {
  let sum = 0, by = null, pierce = false;
  for (let k = 0, i = 0; k < run.lit; k++, i += N) {
    if (x + r < F[i] || x - r > F[i + 1] || y + r < F[i + 2] || y - r > F[i + 3]) continue;
    const dx = F[i + 4] - x, dy = F[i + 5] - y, R = F[i + 6] + r;
    let dmg = 0;
    if (F[i + 7] > 0 && dx * dx + dy * dy < R * R) dmg = F[i + 7];
    else {
      const q = (6 + r) * (6 + r), end = F[i + 10];
      for (let j = F[i + 9]; j < end; j += 2) { const u = PTS[j] - x, v = PTS[j + 1] - y; if (u * u + v * v < q) { dmg = F[i + 8]; break; } }
    }
    if (dmg > 0) { const f = OWNER[k]; sum += dmg / (1 + hard * (1 - f.keen)); if (!by || f === run.live) by = f; if (f.def.pierce) pierce = true; }
  }
  for (const p of run.pools) { const u = p.x - x, v = p.y - y, q = p.r + r; if (u * u + v * v < q * q) { sum += p.dmg * (p.flare > 0 ? 3 : 1) / (1 + hard); by ||= p.by; } }
  HIT.sum = sum; HIT.by = by; HIT.pierce = pierce;
  return HIT;
}

export const MATCHES = [
  // Простая: ходит сквозь себя прежнюю, вспышка с ней набирает силу почти сразу.
  { id: 'plain', color: '#ffb347', weight: 10, cost: 0, burn: l => 0.92 + 0.13 * l, flash: l => 1 + 0.05 * l, full: 80 },
  // Каминная: длинный след. Ставь им заборы поперёк дороги.
  {
    id: 'long', color: '#ff8a3c', weight: 8, cost: 0, burn: 0.9, trail: l => 68 + 12 * l, trailBurn: l => 0.45 + 0.05 * l,
    onFlash(run, f, c) { f.blaze = Math.round((40 + 10 * f.lvl) * (1 + c)); },          // след полыхает втрое
  },
  // Толстушка: большой медленный огонь.
  { id: 'fat', color: '#ff5a36', weight: 8, cost: 0, r: l => 23 + l, speed: 0.74, burn: l => 1.15 + 0.1 * l, flash: 1.15 },
  // Бенгальская: сама бьёт ближнюю тень, касаться не нужно.
  {
    id: 'spark', color: '#fff2b0', weight: 7, cost: 0, burn: 0.6,
    tick(run, f, t) {
      if (f.home || t % (32 - 3 * f.lvl)) return;
      const e = run.nearest(f.x, f.y, 90 + 8 * f.lvl);
      if (e) run.zap(f, f.x, f.y, e, 6 + 2 * f.lvl);
    },
    onFlash(run, f, c, x, y) { const hit = new Set(); for (let k = 0, e; k < 2 + f.lvl && (e = run.nearest(x, y, 150, hit)); k++) { hit.add(e); run.zap(f, x, y, e, (6 + 2 * f.lvl) * (0.5 + c)); } },
  },
  // Штормовая: беда не гасит её, а раздувает, и соседей заодно.
  {
    id: 'storm', color: '#ff7a59', weight: 6, cost: 0, burn: l => 1 + 0.08 * l,
    onDouse(run, f) { if (f.fan < 60) { run.mark(f); this.onMark(run, f); run.stats.saves++; } return true; },
    onMark(run, f) { run.fan(f, 130 + 30 * f.lvl); run.fanNear(f, 90, 90); },
    onFlash(run, f, c, x, y, g) { run.fan(f, 40 + 60 * c); run.fan(g, 40 + 60 * c); },
  },
  // Петарда: хлопает каждые шесть ударов. f.fuse: сколько тиков до хлопка.
  {
    id: 'banger', color: '#ff4f6d', weight: 6, cost: 0, burn: 0.8,
    tick(run, f, t) { f.fuse = 180 - t % 180; if (t && f.fuse === 180) this.onEnd(run, f); },
    onEnd(run, f) { run.boom(f.x, f.y, 72 + 8 * f.lvl, 28 + 8 * f.lvl, f); },
    onFlash(run, f, c, x, y) { run.boom(x, y, 60 + 40 * c, (8 + 4 * f.lvl) * (0.5 + c), f); },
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
    onFlash(run, f, c, x, y) { run.near(x, y, 70 + 50 * c, e => { e.slow = Math.max(e.slow, 40 + 10 * f.lvl); }); },      // вяжет теней
  },
  // Зеркальная: второй огонёк по другую сторону свечи (f.clone).
  { id: 'mirror', color: '#8fe3ff', weight: 6, cost: 90, burn: l => 0.62 + 0.12 * l, clone: true,
    onFlash(run, f, c, x, y, g) { const kills = run.boom(W - x, H - y, 38 + 32 * c, (5 + 21 * c) * (0.9 + 0.1 * f.lvl) * g.flash, f, true); run.emit('flash', W - x, H - y, { live: false, kills, power: c / 2, a: 'mirror', b: 'mirror' }); } },
  // Фонарик: стоит на месте и растёт.
  {
    id: 'lantern', color: '#ffe066', weight: 6, cost: 120, burn: l => 0.9 + 0.1 * l,
    tick(run, f, t) {
      const g = f.mem.g || 0;
      f.mem.g = moved(f, t) < 1.3 ? Math.min(1, g + 1 / 80) : Math.max(0, g - 1 / 25);
      f.grow = 0.9 + f.mem.g * (1.2 + 0.15 * f.lvl);
    },
    onFlash(run, f) { f.mem.g = 1; },
  },
  // Серная: на каждый удар роняет горящую лужу.
  {
    id: 'sulfur', color: '#d9e021', weight: 6, cost: 160, burn: 0.8,
    tick(run, f, t) { if (t && t % BEAT === 0 && !f.home) run.puddle(f, f.x, f.y, 17 + 2 * f.lvl, 130 + 20 * f.lvl, 0.35 + 0.05 * f.lvl); },
    onFlash(run, f, c, x, y) { run.puddle(f, x, y, 26 + 12 * c, 130 + 20 * f.lvl, 0.35 + 0.05 * f.lvl); },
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
        hit.add(e); run.zap(f, x, y, e, 9 + 3 * f.lvl);
        x = e.x; y = e.y; e = run.nearest(x, y, 95, hit);
      }
      // Золото проводит ток: рядом с золотой спичкой молния бьёт ещё раз.
      for (const g of run.flames) if (g.type === 'gold' && g.on && Math.hypot(g.x - f.x, g.y - f.y) < 170) for (let k = 0; k < 2; k++) if ((e = run.nearest(g.x, g.y, 95, hit))) { hit.add(e); run.zap(f, g.x, g.y, e, 9 + 3 * f.lvl); }
    },
    onFlash(run, f) { f.mem.q = 1; },
  },
  // Студёная: рядом с ней тени стынут, отстают и хуже терпят огонь.
  {
    id: 'cold', color: '#b8e8ff', weight: 5, cost: 250, burn: l => 0.45 + 0.12 * l,
    tick(run, f) { if (!f.home) run.near(f.x, f.y, 56 + 4 * f.lvl, e => { e.slow = 24; e.chill = 60 + 12 * f.lvl; }); },
    onFlash(run, f, c, x, y) { run.near(x, y, 80 + 50 * c, e => { e.slow = 40; e.chill = Math.max(e.chill, 120 + 20 * f.lvl); }); },
  },
  // Магнит: стягивает к себе теней.
  {
    id: 'magnet', color: '#c77dff', weight: 5, cost: 300, burn: l => 0.66 + 0.12 * l,
    tick(run, f) {
      if (f.home) return;
      run.near(f.x, f.y, 100 + 8 * f.lvl, e => {
        const dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, 2 + 0.25 * f.lvl) / d;
        e.ox += dx * k; e.oy += dy * k;
      });
    },
    onMeet(run, f, x, y) { run.near(x, y, 120 + 10 * f.lvl, e => { const dx = (x - e.x) * 0.6, dy = (y - e.y) * 0.6; e.x += dx; e.y += dy; e.ox += dx; e.oy += dy; }); },
  },
  // Комета: чем быстрее, тем жарче. На бегу раздувает лужи и угли.
  {
    id: 'comet', color: '#ff9ff3', weight: 5, cost: 360, speed: 1.3, burn: l => 1.7 + 0.15 * l,
    tick(run, f, t) { const v = Math.min(1, moved(f, t) / (SPEED * 1.25)); f.fire = 0.25 + v * v; if (v > 0.7) for (const p of run.pools) if (p.kind !== 'burner' && (p.x - f.x) ** 2 + (p.y - f.y) ** 2 < (p.r + 26) ** 2) p.flare = Math.max(p.flare, 60); },
    // Вспышка бросает вперёд три горячих осколка.
    onFlash(run, f, c, x, y) { const t = run.t, P = f.path, i = Math.max(0, t - 6) * 2, dx = f.x - P[i], dy = f.y - P[i + 1], d = Math.hypot(dx, dy); if (d > 6) for (let k = 1; k < 4; k++) run.puddle(f, x + dx / d * 34 * k, y + dy / d * 34 * k, 15, 80 + 20 * f.lvl, 0.6, 'ember'); },
  },
  // Золотая: очки и искры. Чем дальше от свечи, тем больше.
  {
    id: 'gold', color: '#ffc400', weight: 5, cost: 420, burn: l => 0.95 + 0.12 * l,
    onKill(run, f, e) { const k = far(e) > 150 ? 2 : 1; run.stats.gold += k; run.score += 10 * k * f.lvl; },
    onFlash(run, f, c, x, y, g, kills) { run.stats.gold += kills; run.score += 10 * kills * f.lvl; },
  },
  // Двойняшка: вспышка сильнее, после неё обе горят жарче.
  { id: 'twin', color: '#ff7eb6', weight: 5, cost: 490, burn: l => 0.85 + 0.06 * l, flash: l => 1.22 + 0.08 * l, onFlash(run, f, c, x, y, g) { run.fan(f, 50); run.fan(g, 50); } },
  // Огарок: вдвое короче, вдвое жарче. Догорая, отдаёт жар соседям.
  { id: 'stub', color: '#ff6b35', weight: 5, cost: 560, burn: l => 2.3 + 0.2 * l, r: 18, len: l => 400 + 35 * (l - 1), onEnd(run, f) { run.fanNear(f, 130, 220); }, onFlash(run, f, c, x, y, g) { run.fan(g, 120); } },
  // Феникс: погасла от беды, взорвалась и загорелась снова.
  {
    id: 'phoenix', color: '#ff3d00', weight: 5, cost: 640, burn: l => 0.93 + 0.1 * l,
    onDouse(run, f) {
      if (f.safe > 0) return true;
      if ((f.mem.lives ??= f.lvl > 2 ? 2 : 1) <= 0) return false;
      f.mem.lives--; run.mark(f); this.onMark(run, f); run.stats.saves++;
      return true;
    },
    onFlash(run, f) { f.mem.lives = f.lvl > 2 ? 2 : 1; },
    onMark(run, f) { f.safe = 45; run.fan(f, 120); run.emit('rebirth', f.x, f.y, { flame: f.id }); run.boom(f.x, f.y, 100 + 8 * f.lvl, 50 + 10 * f.lvl, f); },
  },
  // Уголёк: сожжённые тени оставляют угли.
  { id: 'ember', color: '#ff8552', weight: 5, cost: 730, burn: l => 0.87 + 0.08 * l, onKill(run, f, e) { run.puddle(f, e.x, e.y, 14 + f.lvl, 90 + 20 * f.lvl, 0.4 + 0.05 * f.lvl, 'ember'); },
    onFlash(run, f, c, x, y) { for (let k = 0; k < 3; k++) run.puddle(f, x + Math.cos(k * 2.09) * 30, y + Math.sin(k * 2.09) * 30, 14 + f.lvl, 90 + 20 * f.lvl, 0.4 + 0.05 * f.lvl, 'ember'); } },
  // Маяк: волна на каждый такт жжёт теней и раздувает соседние огни.
  {
    id: 'beacon', color: '#64dfdf', weight: 5, cost: 830, burn: 0.75,
    tick(run, f, t) { if (t && t % (BEAT * 3) === 0 && !f.home) this.onFlash(run, f, 0.5, f.x, f.y); },
    onFlash(run, f, c, x, y) {
      const r = 64 + 40 * c + 8 * f.lvl;
      run.emit('ring', x, y, { r, match: 'beacon' });
      run.near(x, y, r, e => run.hurt(e, 7 + 3 * f.lvl, f));
      run.fanNear(f, r, 45);
    },
  },
  // Игла: узкая и жаркая, пробивает панцирь и не замечает силы у свечи.
  { id: 'needle', color: '#e0e0ff', weight: 5, cost: 950, r: 11, burn: l => 1.7 + 0.15 * l, pierce: true, keen: 0.6 },
  // Восковая: чистая петля возвращает воск.
  { id: 'wax', color: '#fff1c1', weight: 4, cost: 1100, burn: l => 0.92 + 0.1 * l, onLoop(run, lvl) { run.heal(1 + (lvl > 2) + (lvl > 4)); },
    // Восемь ярких вспышек возвращают каплю воска.
    onFlash(run, f, c) { run.drip = (run.drip || 0) + c; if (run.drip >= 8) { run.drip -= 8; run.heal(1); } } },
  // Лунная: не замечает силы, которую тени набирают у свечи. Вдали тускла.
  {
    id: 'moon', color: '#cfd8ff', weight: 4, cost: 1280, r: 17, keen: 0.8, burn: l => 0.97 + 0.18 * l,
    tick(run, f) { f.fire = Math.max(0.45, Math.min(1, 1.7 - far(f) / 160)); },
  },
  // Тихоня: разгорается к концу.
  {
    id: 'slow', color: '#b5651d', weight: 4, cost: 1500, burn: l => 1.7 + 0.15 * l,
    tick(run, f, t) { const k = t / 720; f.fire = 0.25 + k; f.grow = 0.75 + 0.8 * k; f.flash = 0.7 + 0.7 * k; },
  },
];

// Связки: эти двое любят друг друга. Пока обе в коробке, каждая на уровень сильнее. Их общая вспышка на четверть больше,
// нрав обеих проявляется в ней в полтора раза сильнее, а выпадают они вместе чаще. Названия в names.js, группа links, ключ 'a+b'.
export const LINKS = ['sulfur+banger', 'magnet+cold', 'bolt+gold', 'sulfur+wax', 'ember+comet', 'long+storm', 'beacon+lantern', 'mirror+twin', 'needle+fat', 'stub+slow', 'phoenix+ember', 'moon+lantern', 'lasso+magnet', 'spark+plain'];
const PAIR = new Map(LINKS.flatMap(id => { const [a, b] = id.split('+'); return [[a + b, id], [b + a, id]]; }));
export const linkOf = (a, b) => PAIR.get(a + b) || '';
// С кем из уже взятых спичек дружит вид id: ключ связки или пустая строка.
export const linkWith = (flames, id) => flames.reduce((l, f) => l || linkOf(f.type, id), '');

// Этикетки. Одна клеится перед партией и меняет манеру игры. goal: достижение, которое её открывает.
// mods: wax запас свечи, speed, burn, trail, r, flashR, flashDmg, choices, guard (сколько бед за петлю простит),
// level (прибавка к уровню всех спичек), sparks (множитель искр), dawn (множитель огня в первые 4 секунды), heal (воск за чистую петлю).
export const LABELS = [
  { id: 'swallow', mods: { speed: 1.08 } },
  { id: 'bear', goal: 'firstWin', mods: { wax: 4, speed: 0.88 } },
  { id: 'rocket', goal: 'far200', mods: { speed: 1.35, burn: 0.92 } },
  { id: 'cat', goal: 'kinds12', mods: { choices: 4, wax: -2 } },
  { id: 'sun', goal: 'flash1000', mods: { flashR: 1.35, flashDmg: 1.3, burn: 0.9 } },
  { id: 'ship', goal: 'attic', mods: { guard: 1, wax: -2 } },
  { id: 'fox', goal: 'kills5000', mods: { trail: 1.8, burn: 0.92 } },
  { id: 'rooster', goal: 'combo60', mods: { dawn: 1.7, burn: 0.92 } },
  { id: 'whale', goal: 'clean6', mods: { heal: 1, wax: -2 } },
  { id: 'mushroom', goal: 'forest', mods: { r: 1.35, speed: 0.92, wax: -1 } },
  { id: 'doll', goal: 'five', mods: { level: 1, choices: -1, wax: -1 } },
  { id: 'horseshoe', goal: 'gold300', mods: { sparks: 1.5, wax: -3 } },
];
