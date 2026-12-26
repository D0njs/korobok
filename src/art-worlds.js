// Миры (заготовка)
import { rect, circ } from './art-kit.js';
const paint = (P, v) => {
  for (let y = Math.floor(v.y0 / 60) * 60; y < v.y1; y += 60) for (let x = Math.floor(v.x0 / 60) * 60; x < v.x1; x += 60) if (((x + y) / 60) % 2) P.fill('a', rect(x, y, 60, 60)); else P.fill('b', circ(x + 30, y + 30, 14));
  P.put('', circ(180, 300, 44)); P.line('k', circ(180, 300, 44), 2);
};
const relief = g => { g.fillStyle = '#a0a0a0'; for (let i = 0; i < 256; i += 8) g.fillRect(i, 0, 4, 256); };
export const WORLDS = {};
for (const [id, boss] of [['kitchen', 'snuffer'], ['attic', 'queen'], ['forest', 'owl'], ['sea', 'angler'], ['theatre', 'puppet'], ['blizzard', 'winter']])
  WORLDS[id] = { boss, paper: '#f3e6c4', inks: { a: '#d8412f', b: '#1f7a78', c: '#eab038', k: '#2a1e1a' }, night: [0.012, 0.014, 0.022], tile: 1 / 48, bump: 0.8, paint, relief };
