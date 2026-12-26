// Чем занят игрок в каждой петле: сколько теней, пустых секунд, какая часть экрана освещена. node tests/measure.mjs [мир]
import { Run, LOOP } from '../src/sim.js';
import { pilot } from './pilot.js';
const box = process.argv[2] || 'kitchen', rows = [];
for (let seed = 1; seed <= 12; seed++) {
  const r = new Run({ box, seed: seed * 97 }); r.candle = r.candleMax = 999;
  while (r.phase === 'choose' && r.n < 9) {
    const n = r.n, row = rows[n] || (rows[n] = { foes: 0, live: 0, idle: 0, first: 0, flash: 0 }), k0 = r.stats.kills;
    r.strike(r.offer[0]); let foes = 0, first = 0, idle = 0, mine = 0, fl = 0;
    while (r.phase === 'burn' || r.phase === 'after') {
      r.step(...pilot(r)); for (const e of r.events) { if (e.type === 'spawn') foes++; if (e.type === 'kill') { first = first || r.t; if (e.live) mine++; } if (e.type === 'flash') fl++; } r.events.length = 0;
      if (!r.foes.some(f => f.x > 0 && f.x < 360 && f.y > 0 && f.y < 600)) idle++;
    }
    row.foes += foes / 12; row.live += mine / 12; row.idle += idle / 60 / 12; row.first += (first || LOOP) / 60 / 12; row.flash += fl / 12;
  }
}
console.table(rows.map((r, i) => ({ петля: i + 1, теней: r.foes.toFixed(1), 'сжёг сам': r.live.toFixed(1), 'пусто, с': r.idle.toFixed(1), 'первая тень, с': r.first.toFixed(1), вспышек: r.flash.toFixed(1) })));
