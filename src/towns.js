// Силуэты городов, первая половина. t это кисти из cities.js, берег y = 320, середина x = 390.
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };

export const TOWNS = {
  newyork(t) {
    const { rect, poly, dome, win, wins, line, dot, path } = t, far = t.tone(.38), mid = t.tone(.66), near = t.tone(.84);
    for (let x = 4; x < 780;) { const w = 15 + t.rnd() * 17, h = 46 + t.rnd() * 66; rect(x, 320 - h, w, h, far); if (t.rnd() < .4) rect(x + w / 2 - 1, 320 - h - 12, 2, 12, far); if (t.rnd() < .7) wins(x + 2, 322 - h, w - 4, h - 34, w / 8 | 0, h / 15 | 0, 2, 3); x += w + 1; }
    // Эмпайр-стейт
    rect(369, 236, 46, 84, mid); rect(374, 200, 36, 40, mid); rect(380, 170, 24, 32, mid); rect(385, 158, 14, 14, mid); poly(mid, 386, 158, 392, 140, 398, 158); line('M392 142V116', mid, 1.6);
    wins(371, 240, 42, 62, 6, 6, 2.6, 5); wins(376, 203, 32, 34, 4, 3, 2.6, 5); wins(382, 173, 20, 26, 3, 2, 2.6, 5); win(390, 145, 4, 10);
    // Крайслер
    rect(451, 224, 26, 96, mid); wins(453, 228, 22, 74, 3, 6, 2.6, 5); times(4, i => dome(464, 225 - i * 9, 13 - i * 2.9, 20 - i * 1.5, i % 2 ? t.tone(.56) : mid)); line('M464 188V146', mid, 1.8);
    times(4, i => { win(461.5, 211 - i * 8, 5 - i * .7, 4.5); if (i < 3) { win(455 + i * 2, 214 - i * 8, 3, 3.6); win(470 - i * 2, 214 - i * 8, 3, 3.6); } });
    // Бруклинский мост
    rect(536, 246, 26, 74, near); rect(533, 243, 32, 5, near); win(541, 256, 5, 22); win(552, 256, 5, 22);
    line('M549 246Q600 300 690 300', near, 1.6); line('M549 246Q512 296 440 304', near, 1.6); rect(430, 301, 350, 4, near); times(9, i => line(`M${466 + i * 9} ${301}V${300 - 46 * (i / 9) ** 2.2}`, near, .8)); times(12, i => line(`M${564 + i * 9} ${301}V${248 + 52 * (1 - (1 - i / 12) ** 2)}`, near, .8));
    for (let x = 300; x < 530;) { const w = 17 + t.rnd() * 14, h = 26 + t.rnd() * 34; rect(x, 320 - h, w, h, near); wins(x + 1, 322 - h, w - 2, h - 6, w / 8 | 0, h / 13 | 0, 2.6, 4); x += w + 2; }
    // Статуя Свободы
    poly(near, 246, 320, 252, 311, 296, 311, 302, 320); poly(near, 260, 312, 264, 282, 284, 282, 288, 312); rect(261, 280, 26, 4, near); win(271, 292, 6, 9);
    const s = t.mix('#5fb79a', .5); path('M265 281L269 246Q270 238 274 237Q279 238 280 246L285 281Z', s); path('M277 246L283 226L287 227L282 250Z', s); dot(274, 232, 4.6, s); times(7, i => { const a = -Math.PI * (i + .5) / 7; line(`M${274 + Math.cos(a) * 4} ${230 + Math.sin(a) * 4}L${274 + Math.cos(a) * 10} ${230 + Math.sin(a) * 10}`, s, 1.3); }); poly(s, 263, 250, 269, 247, 271, 259, 265, 261); rect(282, 222, 7, 4, s); win(282.500, 213, 6, 9, true);
  },

  paris(t) {
    const { rect, poly, path, line, win, wins, dome } = t, far = t.tone(.3), mid = t.tone(.58), near = t.tone(.82);
    path('M130 320Q212 262 262 258Q318 262 392 320Z', far); path('M392 320Q500 286 620 300L780 290V320Z', far);
    // Сакре-Кёр на Монмартре
    const s = t.mix('#fff0e4', .42); rect(243, 238, 44, 24, s); const egg = (x, y, w, h) => path(`M${x - w} ${y}C${x - w} ${y - h * .6} ${x - w * .4} ${y - h * .9} ${x} ${y - h}C${x + w * .4} ${y - h * .9} ${x + w} ${y - h * .6} ${x + w} ${y}Z`, s); egg(265, 238, 11, 36); egg(248, 240, 5.5, 20); egg(282, 240, 5.5, 20); rect(264, 196, 2, 7, s); times(3, i => win(250 + i * 12.5, 247, 5, 9)); times(3, i => win(258 + i * 6, 226, 2.600, 6));
    // Крыши Парижа
    const block = (x, w, h, c) => { rect(x, 320 - h, w, h, c); poly(c, x - 1, 321 - h, x + 4, 311 - h, x + w - 4, 311 - h, x + w + 1, 321 - h); rect(x + 5, 305 - h, 3, 8, c); wins(x + 1, 322 - h, w - 2, h - 4, w / 9 | 0, h / 13 | 0, 3.2, 6); };
    for (let x = 6; x < 770;) { const w = 24 + t.rnd() * 20; if (x < 330 || x > 470) block(x, w, 26 + t.rnd() * 16, mid); x += w + 1; }
    // Эйфелева башня: огоньки бегут по рёбрам
    const X = 402, wide = h => 47 * Math.exp(-h / 52) + 1.3; let d = ''; for (let h = 0; h <= 184; h += 4) d += `${h ? 'L' : 'M'}${X - wide(h)} ${320 - h}`; for (let h = 184; h >= 0; h -= 4) d += `L${X + wide(h)} ${320 - h}`;
    t.layer((cut, scratch) => {
      path(d + 'Z', near); cut(`M${X - 27} 321C${X - 27} 282 ${X + 27} 282 ${X + 27} 321Z`); cut(`M${X - 13} 272L${X + 13} 272L${X + 4} 247L${X - 4} 247Z`);
      for (let h = 4; h < 160; h += Math.max(6, 13 - h * .05)) { const a = wide(h), b = wide(h + 10); scratch(`M${X - a} ${320 - h}L${X - (h < 78 ? a * .35 : -b)} ${310 - h}M${X + a} ${320 - h}L${X + (h < 78 ? a * .35 : -b)} ${310 - h}`, .8); }
      rect(X - 25, 275, 50, 5, near); rect(X - 14, 241, 28, 4.500, near); rect(X - 4.500, 142, 9, 6, near); line(`M${X} 142V118`, near, 1.6);
    });
    for (let h = 6; h < 176; h += 10) { win(X - wide(h) - .6, 320 - h, 2.400, 2.400, true); win(X + wide(h) - 1.800, 320 - h, 2.400, 2.400, true); } times(8, i => win(X - 23 + i * 6.200, 276, 2.600, 2.600, true)); times(4, i => win(X - 11 + i * 6.500, 242, 2.600, 2.600, true)); win(X - 2.500, 134, 5, 5, true);
    // Мулен Руж
    const r = t.mix('#e0313c', .38); poly(r, 505, 320, 510, 272, 532, 272, 537, 320); dome(521, 272, 11, 12, r); win(517, 292, 8, 10); times(4, i => { const a = .42 + i * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), p = (u, v) => `${521 + c * u - n * v} ${264 + n * u + c * v}`; line(`M${p(0, 0)}L${p(42, 0)}`, r, 2); path(`M${p(10, 0)}L${p(42, 0)}L${p(42, 9)}L${p(10, 7)}Z`, r); times(3, k => win(521 + c * (17 + k * 10) - n * 3.500 - 1.300, 264 + n * (17 + k * 10) + c * 3.500 - 1.300, 2.600, 2.600, true)); });
    for (let x = 0; x < 780;) { const w = 26 + t.rnd() * 16; if (x < 335 || x > 452) if (x < 490 || x > 535) block(x, w, 13 + t.rnd() * 10, near); x += w + 1; }
    times(9, i => t.bush(346 + i * 14 + (i > 3 ? 8 : 0), 5, near, 4));
  },

  vienna(t) {
    const { rect, poly, dome, win, wins, line, spire, onion } = t, far = t.tone(.34), mid = t.tone(.62), near = t.tone(.84);
    t.hill(288, 7, t.tone(.2)); t.street(0, 780, far, { lo: 24, hi: 42, w: 26, k: .35 });
    // Карлскирхе
    const gr = t.mix('#6fc0a8', .42), wh = t.mix('#ffe9cc', .52); rect(224, 286, 52, 34, wh); poly(wh, 236, 286, 250, 276, 264, 286); rect(238, 262, 24, 20, wh); dome(250, 263, 14, 24, gr); rect(248, 232, 4, 9, gr); spire(250, 232, 5, 9, gr); for (const x of [217, 283]) { rect(x - 4, 256, 8, 64, wh); dome(x, 256, 5, 7, gr); } times(4, i => win(230 + i * 11, 296, 4, 9)); times(3, i => win(242 + i * 6.500, 268, 3, 8));
    // Собор Святого Стефана
    rect(334, 272, 82, 48, mid); t.path('M340 273L352 224H410L420 273Z', t.mix('#c9a03c', .5)); times(5, i => line(`M${346 + i * 14} 270l7 -14l7 14M${350 + i * 12} 250l6 -12l6 12`, t.mix('#3f8f8a', .3), 2)); times(5, i => win(342 + i * 15, 282, 5, 20));
    poly(mid, 320, 320, 323, 232, 345, 232, 348, 320); poly(mid, 324, 233, 334, 118, 344, 233); for (const [x, h] of [[322, 30], [346, 30], [328, 44], [340, 44]]) spire(x, 234, 6, h, mid); times(6, i => rect(334 - 9 + i * 1.200, 222 - i * 15, 18 - i * 2.400, 1.800, mid)); line('M334 120V108M331 112H337', mid, 1.4); times(3, i => win(331, 242 + i * 22, 6, 13)); win(332, 202, 4, 12); win(332.500, 178, 3, 9);
    rect(406, 250, 16, 70, mid); onion(414, 251, 15, 15, mid); win(411, 262, 6, 9);
    // Колесо в Пратере
    const X = 500, Y = 250, R = 50; line(`M${X} ${Y}L474 320M${X} ${Y}L526 320M482 298H518`, near, 3); for (const r of [R, R - 7]) line(`M${X - r} ${Y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`, near, 1.6); times(14, i => { const a = i / 14 * 6.2832 + .1, c = Math.cos(a), s = Math.sin(a); line(`M${X} ${Y}L${X + c * R} ${Y + s * R}`, near, .7); rect(X + c * (R + 1) - 5, Y + s * (R + 1) - 2, 10, 8, near); win(X + c * (R + 1) - 3, Y + s * (R + 1), 6, 3.600); }); t.dot(X, Y, 4, near);
    t.street(0, 470, near, { lo: 15, hi: 24, w: 24, k: .4 }); t.street(530, 780, near, { lo: 15, hi: 24, w: 24, k: .4 }); times(6, i => t.bush(476 + i * 10, 6, near, 4));
  },

  kyoto(t) {
    const { rect, path, line, win, wins, dot } = t, far = t.tone(.16), mid = t.tone(.6), near = t.tone(.82);
    // Фудзи
    path('M170 320C290 296 350 240 402 172Q418 166 436 172C484 240 560 298 690 320Z', t.mix('#a05a9c', .22)); path('M376 206L402 172Q418 166 436 172L462 208L450 202L441 214L428 201L417 215L404 203L392 213Z', '#ffeaf0');
    t.hill(300, 6, far);
    // Пагода: крыши с загнутыми краями
    const eave = (x, y, w, b, c, h = 13) => path(`M${x - w} ${y}Q${x - w * .55} ${y - 3} ${x - b} ${y - h}H${x + b}Q${x + w * .55} ${y - 3} ${x + w} ${y}Q${x + w * .5} ${y - 1} ${x} ${y - .5}Q${x - w * .5} ${y - 1} ${x - w} ${y}Z`, c), wall = t.mix('#c8483e', .55);
    times(5, i => { const y = 320 - i * 27, b = 15 - i * 1.500, w = 35 - i * 3; rect(302 - b, y - 16, b * 2, 17, wall); times(3, k => win(302 - b + 3 + k * (b * 2 - 6) / 3, y - 12, 4, 7)); eave(302, y - 14, w, b * .8, near, 14); }); line('M302 188V142', near, 1.8); times(5, i => line(`M${299 - (4 - i) * .4} ${178 - i * 6}h${6 + (4 - i) * .8}`, near, 1.600));
    // Храм
    rect(398, 290, 70, 30, wall); times(6, i => win(402 + i * 11, 297, 6, 11)); eave(433, 291, 52, 24, near, 24); rect(408, 264, 50, 5, near);
    // Ворота тории в воде
    const r = t.mix('#ef4238', .14); rect(503, 268, 5.500, 53, r); rect(539, 268, 5.500, 53, r); path('M488 258Q524 265 560 258L557 250Q524 257 491 250Z', r); rect(495, 274, 58, 4.500, r); rect(521, 262, 6, 13, r);
    // Сакура
    const tree = (x, s) => { line(`M${x} 320Q${x - 3 * s} ${320 - 16 * s} ${x + 2 * s} ${320 - 26 * s}M${x} ${320 - 13 * s}L${x + 11 * s} ${320 - 26 * s}`, near, 3 * s); times(15, i => dot(x + (t.rnd() - .5) * 44 * s, 320 - (24 + t.rnd() * 22) * s, (6 + t.rnd() * 5) * s, t.mix(['#ff9ec2', '#ffc4d8', '#f07aa8'][i % 3], .1 + t.rnd() * .16))); };
    [[60, 1], [130, .8], [214, 1.15], [256, .75], [360, .85], [486, .75], [590, 1.1], [660, .9], [730, 1]].forEach(q => tree(...q));
  },

  istanbul(t) {
    const { rect, poly, dome, win, wins, line, spire } = t, far = t.tone(.3), mid = t.tone(.62), near = t.tone(.84);
    t.hill(280, 10, t.tone(.18)); t.street(0, 780, far, { lo: 16, hi: 32, w: 17, k: .3 });
    const tip = (x, y) => { line(`M${x} ${y}v-8`, mid, 1.2); line(`M${x - 2} ${y - 12}a2.600 2.600 0 1 0 4 0`, t.mix('#ffd070', .1), 1.1); };
    // Голубая мечеть
    rect(332, 282, 126, 38, mid); rect(362, 254, 66, 30, mid); dome(395, 256, 34, 32, mid); tip(395, 224); for (const s of [-1, 1]) { dome(395 + s * 37, 284, 20, 17, mid); dome(395 + s * 55, 296, 12, 12, mid); tip(395 + s * 37, 267); dome(395 + s * 28, 258, 7, 8, mid); }
    times(9, i => win(368 + i * 6.400, 258, 2.800, 7)); times(5, i => win(373 + i * 10, 272, 4, 6)); times(10, i => win(338 + i * 12, 298, 5, 11));
    const minaret = (x, h, c) => { rect(x - 2.600, 320 - h, 5.200, h, c); times(2, i => { rect(x - 5, 320 - h * (.62 + i * .22), 10, 3.200, c); win(x - 3.500, 320 - h * (.62 + i * .22) - 3.500, 7, 2.600); }); spire(x, 320 - h, 7, 24, c); line(`M${x} ${296 - h}v-6`, c, 1); };
    [[314, 132], [344, 112], [446, 112], [476, 132]].forEach(([x, h]) => minaret(x, h, mid));
    // Галатская башня
    rect(222, 244, 30, 76, near); rect(218, 240, 38, 6, near); rect(222, 230, 30, 12, near); poly(near, 217, 231, 237, 192, 257, 231); times(4, i => win(225 + i * 6.700, 232.500, 3.600, 6)); times(2, i => { win(227, 254 + i * 22, 5, 10); win(241, 254 + i * 22, 5, 10); });
    // Малая мечеть справа и дома у воды
    dome(556, 292, 16, 15, near); rect(538, 291, 36, 29, near); minaret(580, 86, near); minaret(531, 74, near); times(3, i => win(544 + i * 10, 300, 4, 9));
    t.street(0, 214, near, { lo: 12, hi: 26, w: 18, k: .35 }); t.street(256, 526, near, { lo: 9, hi: 17, w: 17, k: .35 }); t.street(588, 780, near, { lo: 12, hi: 26, w: 18, k: .35 });
  },

  moscow(t) {
    const { rect, poly, win, wins, line, onion, dot, spire } = t, mid = t.tone(.52), near = t.tone(.84), snow = t.mix('#e6eeff', .16), brick = t.mix('#c03a44', .36), gold = t.mix('#ffcf5c', .12);
    t.hill(292, 7, t.tone(.26)); t.street(0, 780, t.tone(.4), { lo: 20, hi: 40, w: 25, k: .3, roof: t.mix('#dfe8ff', .4) });
    const cross = (x, y) => line(`M${x} ${y}v-9M${x - 2.600} ${y - 5.500}h5.200`, gold, 1.3);
    // Кремлёвская стена и Спасская башня
    rect(398, 286, 210, 34, brick); for (let x = 398; x < 606; x += 9) t.path(`M${x} 287V277l3 4l3 -4V287Z`, brick); for (let x = 412; x < 600; x += 22) win(x, 298, 4, 8);
    rect(466, 236, 36, 84, brick); rect(463, 232, 42, 6, brick); for (const x of [466, 477, 491, 502]) spire(x, 233, 5, 13, brick); rect(471, 206, 26, 28, brick); win(476.500, 210, 15, 15, true); poly(brick, 468, 207, 484, 152, 500, 207); times(3, i => win(481.500, 194 - i * 13, 5, 6)); win(477, 290, 14, 24); times(2, i => win(472 + i * 18, 256, 6, 12));
    const star = (x, y, r) => { let d = ''; times(10, i => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; d += `${i ? 'L' : 'M'}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`; }); t.path(d + 'Z', '#ff5148'); }; star(484, 146, 8);
    rect(576, 262, 22, 58, brick); poly(brick, 573, 263, 587, 222, 601, 263); star(587, 218, 5.500); win(584, 274, 6, 11);
    // Храм Василия Блаженного: у каждого купола своя раскраска
    const top = (x, y, w, h, a, b, how) => { rect(x - w * .27, y - 2, w * .54, 323 - y, brick); rect(x - w * .34, y - 1, w * .68, 3, snow); onion(x, y, w, h, a); t.layer(() => { if (how) times(5, i => line(`M${x - w * .5 + i * w * .25} ${y}Q${x + (i - 2) * w * .28} ${y - h * .5} ${x} ${y - h}`, b, 2)); else times(4, i => line(`M${x - w * .52} ${y - 3 - i * h * .2}l${w * .26} -4l${w * .26} 4l${w * .26} -4l${w * .26} 4`, b, 1.900)); }); cross(x, y - h); win(x - 1.800, y + 7, 3.600, 9); };
    const c = s => t.mix(s, .14); rect(270, 286, 118, 34, brick); times(8, i => win(277 + i * 14, 297, 5, 12)); top(296, 262, 22, 28, c('#3fae8c'), c('#f4d35c'), 1); top(364, 262, 22, 28, c('#3f7fd8'), c('#f2f2ff'), 1);
    rect(320, 230, 22, 60, brick); poly(brick, 317, 231, 331, 168, 345, 231); times(4, i => win(329, 218 - i * 12, 4, 6)); onion(331, 170, 12, 16, gold); cross(331, 154); top(278, 282, 20, 25, c('#e8483c'), c('#f7e9c8'), 0); top(382, 282, 20, 25, c('#e8a23c'), c('#4f9a5c'), 0); top(312, 276, 20, 25, c('#f0c84a'), c('#3f8f6a'), 0); top(349, 276, 20, 25, c('#d85a8c'), c('#fff0e0'), 1);
    [[30, 44], [70, 56], [112, 40], [170, 60], [206, 48], [240, 38], [424, 30], [446, 38], [536, 40], [616, 52], [660, 40], [706, 58], [750, 44]].forEach(([x, h]) => t.fir(x, h, near, snow)); t.path('M0 320V314Q100 308 200 314T400 313T600 314T780 312V320Z', snow);
  },

  london(t) {
    const { rect, poly, win, wins, line, spire, path } = t, mid = t.tone(.58), near = t.tone(.82);
    t.hill(300, 4, t.tone(.2)); t.street(0, 780, t.tone(.34), { lo: 26, hi: 50, w: 24, k: .22 });
    // Вестминстер
    rect(326, 284, 110, 36, mid); times(14, i => spire(330 + i * 8, 285, 4, i % 2 ? 9 : 15, mid)); times(12, i => { win(331 + i * 8.700, 290, 3.400, 9); win(331 + i * 8.700, 304, 3.400, 9); }); rect(416, 240, 26, 80, mid); for (const x of [416, 424, 433, 442]) spire(x, 241, 5, 17, mid); times(3, i => wins(418, 246 + i * 24, 22, 18, 3, 1, 3.600, 13)); line('M429 226V206', mid, 1.300); path('M429 207h13l-3 4l3 4h-13Z', t.mix('#e23b3b', .2));
    // Биг-Бен
    rect(300, 200, 24, 120, mid); rect(297, 192, 30, 30, mid); win(302, 197, 20, 20, true); poly(mid, 296, 193, 301, 180, 323, 180, 328, 193); rect(303, 168, 18, 13, mid); times(3, i => win(305 + i * 5.500, 170, 3.400, 9)); poly(mid, 300, 169, 312, 130, 324, 169); line('M312 132V120', mid, 1.400); for (const x of [298, 326]) spire(x, 193, 4, 13, mid); times(5, i => { win(304.500, 228 + i * 17, 4, 11); win(315.500, 228 + i * 17, 4, 11); });
    // Тауэрский мост
    const tw = x => { rect(x - 12, 232, 24, 88, near); for (const s of [-12, 12]) { rect(x + s - 2.500, 226, 5, 94, near); spire(x + s, 227, 6, 18, near); } poly(near, x - 11, 233, x, 200, x + 11, 233); line(`M${x} 202v-9`, near, 1.300); win(x - 4, 240, 8, 13); win(x - 7, 262, 5, 10); win(x + 2, 262, 5, 10); win(x - 2, 218, 4, 7); rect(x - 17, 306, 34, 14, near); };
    tw(488); tw(556); rect(488, 246, 68, 4, near); rect(488, 254, 68, 3, near); times(8, i => line(`M${492 + i * 8} 250l4 4l4 -4`, near, .9)); rect(420, 298, 220, 5, near); line('M476 250Q464 288 424 298M568 250Q580 288 624 298', near, 2.400); times(5, i => { line(`M${434 + i * 9} 298v${-1 - 26 * (i / 5) ** 1.700}`, near, .9); line(`M${610 - i * 9} 298v${-1 - 26 * (i / 5) ** 1.700}`, near, .9); }); times(7, i => win(497 + i * 8, 247, 3, 2.400, true));
    for (let x = 0; x < 780;) { const w = 18 + t.rnd() * 12; if (x < 280 || x > 640) { t.house(x, w, 18 + t.rnd() * 14, near, { k: .3 }); rect(x + 3, 290 - t.rnd() * 5, 4, 12, near); } x += w + 1; } times(8, i => t.bush(338 + i * 11, 6, near, 4));
  },
};
