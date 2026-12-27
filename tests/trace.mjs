// Обводит силуэты новых зверей и записывает контуры в src/paper2.js. node tests/trace.mjs
import { open } from './play.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const g = await open(390, 844, 8231);
const lines = await g.page.evaluate(async names => {
  const { PAPER } = await import('/src/paper2.js'), out = {};
  for (const name of names) {
    const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); PAPER[name].draw(x, 0); const a = x.getImageData(0, 0, 200, 200).data, on = (i, j) => i >= 0 && j >= 0 && i < 200 && j < 200 && a[(j * 200 + i) * 4 + 3] > 110;
    // Самое большое пятно: идём по его краю, держась стены правой рукой.
    const seen = new Uint8Array(40000); let best = [];
    for (let s = 0; s < 40000; s++) if (!seen[s] && on(s % 200, s / 200 | 0)) { const q = [s]; seen[s] = 1; for (let k = 0; k < q.length; k++) { const i = q[k] % 200, j = q[k] / 200 | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + v) * 200 + i + u; if (on(i + u, j + v) && !seen[n]) { seen[n] = 1; q.push(n); } } } if (q.length > best.length) best = q; }
    const mine = new Set(best), at = (i, j) => i >= 0 && i < 200 && mine.has(j * 200 + i), D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let [i, j] = [best[0] % 200, best[0] / 200 | 0], d = 0; const s0 = [i, j], pts = [];
    for (let k = 0; k < 6000; k++) { pts.push([i, j]); let m = 0; for (; m < 8; m++) { const q = (d + 6 + m) % 8; if (at(i + D[q][0], j + D[q][1])) { i += D[q][0]; j += D[q][1]; d = q; break; } } if (m === 8 || k > 10 && i === s0[0] && j === s0[1]) break; }
    const n = 110; out[name] = 'M' + Array.from({ length: n }, (_, k) => pts[k * pts.length / n | 0].join(' ')).join('L') + 'Z';
  }
  return out;
}, ['hedgehog', 'bee', 'cat', 'doll', 'whale', 'dragonHead']);
await g.close(); const f = 'src/paper2.js'; writeFileSync(f, readFileSync(f, 'utf8').replace(/const LINES = .*;/, `const LINES = ${JSON.stringify(lines).replaceAll('"', "'")};`)); console.log(Object.entries(lines).map(([k, v]) => k + ' ' + v.length).join(', '));
