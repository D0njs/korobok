// Остатки прежнего ядра: мера старого поля и случайность. Игра теперь живёт в table.js.
export const W = 360, H = 600, CX = 180, CY = 300, TPS = 60, LOOP = 720, BEAT = 30, SAUCER = 44, SPEED = 5, RUSH = 17, LEASH = 130;
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
