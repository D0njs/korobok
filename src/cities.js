// Города на том берегу. Поле 780×320, берег снизу. draw(g, win): рисунок; win(x, y, w, h) ставит окно, которое зажжётся по ходу песни.
const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.scale(2, 2); return [c, g]; };
let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

export const CITIES = {
  lake: { c0: '#1a2358', c1: '#53408f', c2: '#d9607c', c3: '#ffb066', deep: '#1c1c4a', tint: '#8f8fc4', sun: [.62, 1.0], draw(g, win) {
    const hill = (y, a, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 320); for (let x = 0; x <= 780; x += 6) g.lineTo(x, y - a * (Math.sin(x / 97 + y) + .6 * Math.sin(x / 41 + y * 2) + .25 * Math.sin(x / 17))); g.lineTo(780, 320); g.fill(); };
    hill(262, 15, '#7d4a86'); hill(282, 9, '#5c3672');
    const house = (x, w, h, col) => { g.fillStyle = col; g.fillRect(x, 320 - h, w, h); g.beginPath(); g.moveTo(x - 5, 320 - h); g.lineTo(x + w / 2, 320 - h - w * .5); g.lineTo(x + w + 5, 320 - h); g.fill(); const n = Math.max(1, w / 13 | 0); for (let i = 0; i < n; i++) win(x + (i + .5) * w / n - 2.6, 320 - h + 7, 5.2, 6.5); };
    for (let x = 8; x < 770; x += 30 + rnd() * 34) house(x, 18 + rnd() * 16, 15 + rnd() * 15, rnd() < .5 ? '#40264f' : '#4a2a55');
    const tower = (x, h, w) => { g.fillStyle = '#38204a'; g.fillRect(x - w / 2, 320 - h, w, h); g.beginPath(); g.moveTo(x - w * .62, 320 - h); g.bezierCurveTo(x - w * .8, 320 - h - w * .7, x - w * .1, 320 - h - w * .7, x, 320 - h - w * 1.5); g.bezierCurveTo(x + w * .1, 320 - h - w * .7, x + w * .8, 320 - h - w * .7, x + w * .62, 320 - h); g.fill(); win(x - 2.4, 320 - h + 8, 4.8, 9); win(x - 2.4, 320 - h + 25, 4.8, 9); };
    tower(330, 58, 18); tower(355, 80, 22); tower(381, 54, 17);
    for (let i = 0; i < 46; i++) { const x = rnd() * 780, h = 14 + rnd() * 26; g.fillStyle = rnd() < .5 ? '#2d1b43' : '#35204b'; g.beginPath(); g.moveTo(x, 320 - h); g.lineTo(x + 7, 320); g.lineTo(x - 7, 320); g.fill(); }
    g.fillStyle = '#261739'; g.fillRect(0, 316, 780, 4);
  } },
};

// Краски вечера: от заката к полуночи и к рассвету.
const EVENINGS = [{}, { c0: '#152a5e', c1: '#2f5f9a', c2: '#e07f78', c3: '#ffc27a', deep: '#14305a', tint: '#86a8cc' }, { c0: '#2a1a5e', c1: '#7a3a9a', c2: '#e8589a', c3: '#ff9a8a', deep: '#2a1650', tint: '#a886c8' }, { c0: '#0f2a4e', c1: '#1f6a7e', c2: '#6ab08a', c3: '#ffe08a', deep: '#0e3448', tint: '#82bcb4' }, { c0: '#1c1444', c1: '#5a2470', c2: '#c03a5a', c3: '#ff7a4a', deep: '#240f3a', tint: '#a0749c' }, { c0: '#0c1c4a', c1: '#26408c', c2: '#6a5ac0', c3: '#e8a0d0', deep: '#101a4e', tint: '#8a92d0' }, { c0: '#0a1238', c1: '#2a2470', c2: '#7a3a9c', c3: '#ff8ab0', deep: '#120e3c', tint: '#8c80c4' }];
export function city(id, evening = 0) {
  const c = { ...CITIES[id], ...EVENINGS[evening % EVENINGS.length] }, [pic, g] = make(1560, 640), [win, w] = make(1560, 640), all = [];
  seed = 3; c.draw(g, (x, y, ww, h) => { all.push([x, y, ww, h]); g.fillStyle = '#1b1030'; g.fillRect(x, y, ww, h); });
  // Окна зажигаются вперемешку, но середина раньше краёв.
  all.map(q => [Math.abs(q[0] - 390) / 390 * .55 + rnd() * .45, q]).sort((a, b) => a[0] - b[0]).forEach(([, q], i, l) => { w.fillStyle = `rgb(255,${Math.round(i / l.length * 255)},0)`; w.fillRect(...q); });
  return { ...c, pic, win };
}
