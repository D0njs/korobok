// Коробки (миры), их правила, ступени жара и рисунки слоёв.
// Слой n добавляется в петле n и остаётся до конца партии. Это не россыпь, а узнаваемый рисунок (PATTERNS).
import { rng, BEAT, W, H, CX, CY, SAUCER } from './sim.js';
import { FOES } from './foes.js';

const TAU = Math.PI * 2;

// foes: [вид, вес, с какой петли]; hazards: [беда, с какой петли, как часто]; base и grow: сколько мелочи в слое n, tough: насколько слой крепче предыдущего.
export const BOXES = [
  { id: 'kitchen', boss: 'snuffer', rule: 'burner', base: 17, grow: 1.6, tough: 0.06, foes: [['mote', 10, 0], ['moth', 6, 1], ['soot', 4, 3], ['ball', 3, 4]], hazards: [['drop', 1, 0.9]] },
  { id: 'attic', boss: 'queen', rule: 'dust', base: 17, grow: 1.6, tough: 0.06, foes: [['mote', 8, 0], ['moth', 6, 0], ['spider', 6, 1], ['soot', 4, 3]], hazards: [['draft', 1, 0.6]] },
  { id: 'forest', boss: 'owl', rule: 'wind', base: 17, grow: 1.6, tough: 0.06, foes: [['mote', 5, 0], ['moth', 3, 1], ['bat', 8, 0], ['burr', 4, 2], ['beetle', 3, 3], ['ball', 3, 4]], hazards: [['draft', 1, 0.4], ['drop', 3, 0.4]] },
  { id: 'sea', boss: 'angler', rule: 'beam', base: 17, grow: 1.6, tough: 0.06, foes: [['mote', 7, 0], ['spider', 5, 1], ['jelly', 6, 1], ['ball', 3, 4]], hazards: [['wave', 1, 0.6], ['drop', 3, 0.5]] },
  { id: 'theatre', boss: 'puppet', rule: 'cheer', base: 17, grow: 1.6, tough: 0.06, foes: [['mote', 5, 0], ['twin', 7, 0], ['mask', 6, 1], ['moth', 4, 1], ['soot', 3, 4]], hazards: [['spot', 1, 0.6]] },
  { id: 'blizzard', boss: 'winter', rule: 'warmth', base: 17, grow: 1.6, tough: 0.06, foes: [['flake', 9, 0], ['mote', 4, 0], ['wolf', 6, 1], ['soot', 4, 3], ['burr', 3, 4]], hazards: [['frost', 1, 0.6], ['draft', 3, 0.5]] },
];

// Ступени жара. Каждая добавляет своё условие к условиям всех ступеней ниже.
export const HEATS = [
  { id: 'calm', on() {} },
  { id: 'drafty', on(run) { run.hazardK = 0.2; } },                    // беды с первой петли и чаще
  { id: 'hungry', on(run) { run.hard = 4.2; } },                       // у свечи тени набирают силу быстрее
  { id: 'thrifty', on(run) { run.mods.choices = Math.max(1, run.mods.choices - 1); } },   // выбор из двух
  { id: 'grudge', on(run) { run.grudge = 1.6; } },                     // кто дошёл до свечи, вернётся крепче
  { id: 'thin', on(run) { run.trim(2); } },                            // воска меньше на два
  { id: 'vanguard', on(run) { run.vanguard = true; } },                // в каждом слое есть вожак
  { id: 'damp', on(run) { run.damp = 150; } },                         // спичка разгорается две с половиной секунды
  { id: 'fury', on(run) { run.fury = 1.25; } },                        // босс крепче и бьёт чаще
  { id: 'swarm', on(run) { run.crowd = 1.2; } },                       // слои гуще
  { id: 'short', on(run) { if (!run.endless) { run.loops -= 2; run.bossAt--; } } },    // в коробке десять спичек, босс приходит на петлю раньше
];

const dist = (x, y, x2, y2) => Math.hypot(x - x2, y - y2);

// Правила миров. Крючки: start(run) в начале петли, tick(run, t), flash(run, x, y), kill(run, foe, by), mult(run, foe) множитель урона.
export const RULES = {
  // Кухня: вспышка у конфорки зажигает её на восемь ударов.
  burner: {
    start(run) {
      const r = rng(run.seed ^ 0xB0B), a = r() * TAU, d = 120 + r() * 30;
      run.props = run.n < 2 && !run.heat ? [] : [{ kind: 'burner', x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d * 1.3, r: 36, on: 0 }];
    },
    tick(run) { for (const p of run.props) if (p.on > 0) p.on--; },
    flash(run, x, y) {
      for (const p of run.props) if (!p.on && dist(x, y, p.x, p.y) < 86) { p.on = 240; run.puddle(null, p.x, p.y, p.r, 240, 0.8, 'burner'); run.emit('burner', p.x, p.y); run.stats.rule++; }
    },
  },
  // Чердак: сухая пыль. Сожжённая тень вспыхивает и поджигает соседок.
  dust: {
    start(run) { run.dust = []; },
    kill(run, f) { run.dust.push({ x: f.x, y: f.y, wait: 7, dmg: 2 + f.max * 0.45 }); },
    tick(run) { if (!run.dust.length) return; for (const d of run.dust) if (--d.wait === 0) run.puff(d.x, d.y, 38, d.dmg); run.dust = run.dust.filter(d => d.wait > 0); },
  },
  // Лес: ветер. По ветру спичка быстрее, против ветра медленнее. На середине петли он меняется.
  wind: {
    start(run) { const r = rng(run.seed ^ Math.imul(run.n + 3, 0x51ED27)), a = r() * TAU; run.wind = { x: Math.cos(a), y: Math.sin(a) }; },
    tick(run, t) { if (t === 360) { run.wind = { x: -run.wind.x, y: -run.wind.y }; run.emit('wind', CX, CY, run.wind); } },
  },
  // Море: луч маяка делает круг за двенадцать ударов. Вдали тени в луче горят вдвое быстрее, у свечи он тонет в её свете.
  beam: {
    start(run) { run.beam0 = rng(run.seed ^ 0xBEA)() * TAU; run.beam = run.beam0; },
    tick(run, t) { run.beam = run.beam0 + t / 360 * TAU; },
    mult(run, f) { const d = Math.atan2(f.y - CY, f.x - CX) - run.beam; return Math.cos(d) > 0.955 ? 2.2 - 1.2 * f.p : 1; },
  },
  // Театр: публика смотрит на живую спичку. Пять теней подряд (claps) поднимают овацию, и все огни горят жарче.
  cheer: {
    start(run) { run.cheer = 0; run.claps = 0; run.clapT = 0; },
    tick(run) { if (run.cheer > 0) run.cheer--; if (run.clapT > 0 && --run.clapT === 0) run.claps = 0; },
    kill(run, f, by) {
      if (by !== run.live || !by || run.cheer > 0) return;
      run.claps++; run.clapT = 100;
      if (run.claps >= 5) { run.cheer = 240; run.claps = 0; run.emit('cheer', CX, CY, { combo: run.combo }); run.stats.rule++; }
    },
  },
  // Метель: огонёк стынет (warm от 1 до 0) и гаснет. Греют свеча, лужи и твои прошлые спички.
  warmth: {
    start(run) { run.warm = 1; },
    tick(run) {
      const f = run.live;
      if (!f || !f.on) return;
      const hot = dist(f.x, f.y, CX, CY) < SAUCER + 26 || run.flames.some(g => g !== f && g.on && !g.home && dist(f.x, f.y, g.x, g.y) < 44) || run.pools.some(p => dist(f.x, f.y, p.x, p.y) < p.r + 14);
      run.warm = hot ? Math.min(1, run.warm + 1 / 50) : run.warm - 1 / 450;
      if (run.warm <= 0) { run.warm = 0; run.putOut(f, 'cold'); }
    },
  },
};

// Рисунки. Мелочь идёт РЯДАМИ: ряд нарочно лежит так, чтобы его срубить одним взмахом.
// L.row(сколько, сдвиг угла, сдвиг в ударах, как лежит) ставит ряд, L.put(роль или вид, угол, удар, прочее) одну тень, пока хватает L.left.
// Как лежит: 'arc' дугой поперёк дороги, 'slant' уступом, 'file' гуськом к свече.
const LIE = ['arc', 'slant', 'arc', 'file'];
const PATTERNS = {
  // Вереница: ряд за рядом с одной стороны.
  stream(L) { for (let i = 0; L.more(); i++) { L.row(4, (i % 2 ? 0.34 : -0.34) + Math.floor(i / 6), (i % 6) * 2, LIE[i % 4]); if (i % 3 === 2) L.put('mid', 0, i % 6 * 2 + 1); } },
  // Клин: вожак впереди, ряды уступами по бокам.
  wedge(L) { L.put('mid', 0, 0); for (let i = 0; L.more(); i++) { const s = i % 2 ? 1 : -1, j = Math.floor(i / 2); L.row(4, s * (0.42 + 0.2 * (j % 3)), 1 + (j % 4) * 2.5, 'slant', s); } },
  // Кольцо: со всех сторон в один удар.
  ring(L) { for (let i = 0; L.more(); i++) L.row(9, i * 0.35, i * 4, 'ring'); },
  // Клещи: ряды с двух сторон по очереди.
  pincer(L) { for (let i = 0; L.more(); i++) { L.row(4, (i % 2 ? Math.PI : 0) + (Math.floor(i / 2) % 3 - 1) * 0.45, (i % 7) * 1.5, 'arc'); if (i % 4 === 3) L.put('mid', i % 8 > 3 ? Math.PI : 0, i % 7 * 1.5 + 1); } },
  // Дуэт: две крупные тени, между ними ряды.
  duet(L) { for (const s of [-1, 1]) L.put('mid', s * 0.7, 1, { side: s }); for (let i = 0; L.more(); i++) L.row(5, (i % 3 - 1) * 0.3, (i % 6) * 2, LIE[i % 4]); },
  // Тяжёлый с охраной.
  guard(L) { L.put('heavy', 0, 0); for (let i = 0; L.more(); i++) L.row(4, (i % 2 ? 1 : -1) * (0.5 + 0.35 * (Math.floor(i / 2) % 3)), 1 + (i % 5) * 2, 'slant', i % 2 ? 1 : -1); },
  // Обман: мелочь шумит спереди, главные идут сзади.
  feint(L) { L.row(5, 0, 0, 'arc'); L.put('heavy', Math.PI, 2); for (let i = 0; L.more(); i++) L.row(4, i % 3 === 2 ? 0 : Math.PI + (i % 2 ? 0.4 : -0.4), 2 + (i % 5) * 2, LIE[i % 4]); },
  // Хоровод: каждый ряд чуть дальше по кругу.
  spiral(L) { const s = L.r() < 0.5 ? -1 : 1; for (let i = 0; L.more(); i++) { L.row(3, s * i * 0.75, (i * 1.25) % 11, 'slant', s); if (i % 5 === 4) L.put('mid', s * i * 0.75 + 0.4, i * 1.25 % 11, { side: s }); } },
};
const EASY = ['stream', 'pincer', 'ring', 'wedge'], ALL = Object.keys(PATTERNS);

// Первая кухня учит сама. Петля 1: ряд стоит прямо над спичкой, первый же взмах вверх его срубит, потом ряды с боков.
// Петля 2: те же ряды берёт повтор, новые идут снизу. Петля 3: сажа приходит туда, где ходит первая спичка, её проще взять вспышкой.
function lesson(L, n) {
  const U = -Math.PI / 2;
  L.k = 0; L.a = U;
  if (n === 0) { L.row(5, 0, 0, 'arc', 1, 0.34); L.row(4, 0.7, 1, 'arc', 1, 0.1); L.row(4, -0.8, 3, 'slant'); L.row(4, 1.2, 5, 'slant', -1); L.row(5, 0, 7, 'arc'); L.row(4, -1.3, 9, 'arc'); L.row(6, 0.2, 11, 'arc'); return 'stream'; }
  if (n === 1) { L.a = -U; for (let i = 0; i < 6; i++) L.row(4, [0, 0.8, -0.8, 0.3, -0.3, 0][i], i * 2, LIE[i % 4], i % 2 ? 1 : -1, i ? 0 : 0.15); return 'pincer'; }
  L.put('soot', 0.1, 0); L.put('soot', Math.PI, 3); for (let i = 0; i < 5; i++) L.row(4, i % 2 ? Math.PI + 0.5 : 0.6, 1 + i * 2, LIE[i % 4]);
  return 'guard';
}

export function buildLayer(run, n) {
  const r = rng(run.seed ^ Math.imul(n + 7, 0x85EBCA6B)), out = [], prev = run.layers && run.layers[n - 1];
  const kinds = run.box.foes.filter(k => k[2] <= n);
  const pick = role => {
    const own = kinds.filter(k => FOES[k[0]].role === role), bag = own.length ? own : kinds;
    let k = r() * bag.reduce((s, b) => s + b[1], 0), j = 0;
    while (j < bag.length - 1 && (k -= bag[j][1]) > 0) j++;
    return bag[j][0];
  };
  const L = {
    r, a: prev ? prev.a + 2.4 + (r() - 0.5) * 1.6 : r() * TAU,
    k: (n * 3 + run.seed) % 3,
    left: (run.box.base + n * run.box.grow) * run.crowd,
    more: () => L.left > 1.5 && out.length < 60,
    row(count, da, dk, lie, side = 1, p = 0) {
      const kind = pick('light'), step = lie === 'ring' ? TAU / count : lie === 'file' ? 0 : 0.17;
      for (let i = 0; i < count; i++) L.put(kind, da + (i - (count - 1) / 2) * step * side, dk + (lie === 'file' ? i * 0.6 : lie === 'slant' ? i * 0.4 : 0), p ? { p } : null);
    },
    put(what, da, dk, more) {
      const kind = FOES[what] ? what : pick(what), d = FOES[kind];
      const s = { id: n * 100 + out.length, layer: n, kind, a: L.a + da, side: r() < 0.5 ? -1 : 1, t: Math.round(Math.max(0.1, Math.min(L.k + dk, 23.4 - d.beats + (more && more.p ? more.p * d.beats : 0))) * BEAT), ...more };
      if (kind === 'twin') { s.pair = s.id + 1; out.push(s, { ...s, id: s.id + 1, a: s.a + 0.7, side: -s.side }); L.left -= d.cost * 2; return; }
      out.push(s); L.left -= d.cost;
    },
  };
  let pattern;
  if (run.box.id === 'kitchen' && !run.heat && !run.endless && n < 3) { pattern = lesson(L, n); }
  else { const set = n < 2 ? EASY : ALL; pattern = set[Math.floor(r() * set.length)]; PATTERNS[pattern](L); }
  if (run.vanguard) out[0].lead = true;
  for (const [kind, from, often] of run.box.hazards) if ((n >= from || run.hazardK) && r() < often + run.hazardK) out.push(trouble(run, r, n, n * 100 + out.length, kind));
  out.pattern = pattern; out.a = L.a;
  return out;
}

function trouble(run, r, n, id, kind) {
  const s = { id, layer: n, kind, t: (3 + Math.floor(r() * 16)) * BEAT, dir: r() < 0.5 ? -1 : 1 };
  if (kind === 'drop') s.x = 30 + r() * (W - 60);
  if (kind === 'draft') s.y = 50 + r() * (H - 100);
  if (kind === 'wave') s.y = r() < 0.5 ? 60 + r() * 130 : H - 60 - r() * 130;
  if (kind === 'frost') { const a = r() * TAU, d = 90 + r() * 80; s.x = CX + Math.cos(a) * d; s.y = CY + Math.sin(a) * d * 1.4; }
  if (kind === 'spot') { s.x = s.dir > 0 ? 30 : W - 30; s.y = 70 + r() * (H - 140); s.vx = s.dir * (1.2 + r() * 0.6); s.vy = (CY - s.y) / 220 * r(); }
  return s;
}
