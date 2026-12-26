// Тени. Тень идёт от края (x0, y0) к блюдцу; p от 0 до 1 её путь, beats его длина в ударах.
// Путь тени не зависит от игрока, иначе повторы перестанут попадать. Холод и магнит лишь ненадолго
// сдвигают её (lag, ox, oy), потом она возвращается на своё место в графике.
//
// Поля: hp, r, beats, bite сколько воска съест, pts очки, cost цена в слое, role роль в рисунке (light, mid, heavy).
// Крючки: move(f, run), tick(run, f), onKill(run, f, by) -> true, если тень не умерла, onDeath(run, f).
import { CX, CY, SAUCER, BEAT } from './sim.js';
export { HAZARDS } from './hazards.js';
export { BOSSES } from './bosses.js';

const TAU = Math.PI * 2;
const ease = k => k * k * (3 - 2 * k);
// Точка на пути: угол a, доля пути q, отступ вбок off. R: как далеко тень вышла.
function radial(f, a, off = 0, q = f.p) {
  const d = f.R + (SAUCER + 4 - f.R) * q, own = a === f.a, c = own ? f.c : Math.cos(a), s = own ? f.s : Math.sin(a);
  f.x = CX + c * d - s * off; f.y = CY + s * d + c * off;
}

export const FOES = {
  mote: { hp: 7, r: 10, beats: 11, bite: 1, pts: 10, cost: 1, role: 'light', move: f => radial(f, f.a) },
  moth: { hp: 6, r: 9, beats: 9, bite: 1, pts: 15, cost: 1.2, role: 'light', move: f => radial(f, f.a, Math.sin(f.p * TAU * 2.5) * 40 * (1 - f.p) * f.side) },
  soot: { hp: 42, r: 17, beats: 17, bite: 2, pts: 40, cost: 3, role: 'heavy', move: f => radial(f, f.a) },
  // Паук идёт по спирали.
  spider: { hp: 11, r: 10, beats: 15, bite: 1, pts: 25, cost: 1.8, role: 'mid', move: f => radial(f, f.a + f.side * f.p * 4.2) },
  // Жук в панцире: берёт вспышка, взрыв, игла.
  beetle: { hp: 17, r: 13, beats: 16, bite: 2, pts: 60, cost: 3, role: 'heavy', armor: true, move: f => radial(f, f.a) },
  // Клубок распадается на крошки.
  ball: {
    hp: 16, r: 14, beats: 13, bite: 2, pts: 20, cost: 2.6, role: 'heavy', move: f => radial(f, f.a),
    onDeath(run, f) { for (const k of [-1, 0, 1]) run.child(f, 'crumb', f.a + k * 0.5 / (1 + f.p), Math.max(0, f.p - 0.12)); },
  },
  crumb: { hp: 4, r: 7, beats: 12, bite: 1, pts: 8, cost: 0.7, role: 'light', move: f => radial(f, f.a) },
  // Нетопырь летит рывками в такт: удар висит, удар летит.
  bat: {
    hp: 9, r: 10, beats: 12, bite: 1, pts: 20, cost: 1.5, role: 'mid',
    move(f) {
      const n = 6, q = f.p * n, i = Math.min(n - 1, Math.floor(q)), k = ease(Math.min(1, Math.max(0, (q - i) * 2 - 0.8)));
      const z = j => (j % 2 ? 1 : -1) * 0.2 * f.side * (1 - j / n);
      radial(f, f.a + z(i) + (z(i + 1) - z(i)) * k, 0, (i + k) / n);
    },
  },
  // Репей: рядом с ним тени горят вдвое хуже.
  burr: {
    hp: 13, r: 11, beats: 14, bite: 1, pts: 30, cost: 2, role: 'mid', aura: 54, move: f => radial(f, f.a),
    tick(run, f) { run.near(f.x, f.y, 54, e => { if (e.def !== f.def) e.guarded = 2; }); },
  },
  // Медуза плывёт толчками и заживает, если её бросить.
  jelly: {
    hp: 20, r: 14, beats: 15, bite: 2, pts: 30, cost: 2.4, role: 'heavy',
    move(f) { const q = f.p * 8, i = Math.floor(q); radial(f, f.a, Math.sin(f.p * TAU) * 24 * f.side, (i + ease(q - i)) / 8); },
    tick(run, f) { if (!f.hot && f.hp < f.max) f.hp = Math.min(f.max, f.hp + f.max * 0.01); },
  },
  // Маска горит, только пока открыта: такт закрыта, такт открыта.
  mask: {
    hp: 11, r: 12, beats: 15, bite: 1, pts: 35, cost: 2, role: 'mid', move: f => radial(f, f.a, Math.sin(f.p * TAU) * 30 * f.side),
    tick(run, f) { f.shut = Math.floor(run.t / (BEAT * 3)) % 2 === (f.side > 0 ? 0 : 1); },
  },
  // Двойник оживает, если брат ещё жив. Сожги обоих за полторы секунды.
  twin: {
    hp: 8, r: 10, beats: 14, bite: 1, pts: 25, cost: 1.6, role: 'mid', move: f => radial(f, f.a, Math.sin(f.p * TAU * 1.5) * 26 * f.side),
    onKill(run, f) {
      const o = run.foes.find(e => !e.dead && !e.ghost && e !== f && e.pair && e.pair === f.pair);
      if (!o) { for (const e of run.foes) if (e.ghost && e.pair === f.pair) e.dead = true; return false; }
      f.ghost = 90; f.hp = f.max;
      run.emit('ghost', f.x, f.y, { kind: 'twin' });
      return true;
    },
    tick(run, f) { if (f.ghost && --f.ghost === 0) run.emit('revive', f.x, f.y, { kind: 'twin' }); },
  },
  // Снежинка на месте гибели оставляет иней: ударил и уходи.
  flake: {
    hp: 5, r: 9, beats: 13, bite: 1, pts: 15, cost: 1.2, role: 'light', move: f => radial(f, f.a + f.side * Math.sin(f.p * 5) * 0.35, Math.sin(f.p * TAU * 2) * 16),
    onDeath(run, f) { run.hazard({ kind: 'frost', x: f.x, y: f.y, r: 26, wait: 36, life: 50 }); },
  },
  // Волк кружит поодаль, потом бросается к свече.
  wolf: {
    hp: 15, r: 12, beats: 14, bite: 2, pts: 35, cost: 2.2, role: 'mid',
    move(f) {
      const p = f.p, q = p < 0.3 ? p / 0.3 * 0.42 : p < 0.72 ? 0.42 + (p - 0.3) * 0.12 : 0.47 + ease((p - 0.72) / 0.28) * 0.53;
      radial(f, f.a + f.side * 2.6 * ease(Math.max(0, Math.min(1, (p - 0.15) / 0.6))), 0, q);
    },
  },
};
