// Силуэты городов, вторая половина. t это кисти из cities.js, берег y = 320, середина x = 390.
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };

export const TOWNS2 = {
  bergen(t) {
    const { rect, poly, path, line, win, wins, spire } = t, near = t.tone(.84), snow = t.mix('#e8f4f4', .22);
    t.peaks([[250, 150, 190], [560, 172, 210], [90, 120, 150], [720, 130, 150]], t.tone(.24), snow); t.peaks([[400, 118, 170], [170, 90, 130], [640, 96, 130]], t.tone(.44), snow); t.hill(296, 6, t.tone(.58));
    // Брюгген: купеческие домики у самой воды
    const cols = ['#c8473a', '#e8a83e', '#f0e6d0', '#a03040', '#e07a3a', '#f0c870', '#b8443a', '#e4dccc', '#d8583a', '#e8b050'];
    times(12, i => { const x = 208 + i * 26, h = 40 + (i * 37 % 11), c = t.mix(cols[i % 10], .34); rect(x, 320 - h, 25, h, c); poly(c, x - 1.500, 321 - h, x + 12.500, 298 - h, x + 26.500, 321 - h); line(`M${x - 1.500} ${320 - h}L${x + 12.500} ${297 - h}L${x + 26.500} ${320 - h}`, snow, 2); wins(x + 1, 322 - h, 23, h - 6, 3, 3, 4, 6.500); win(x + 10, 304 - h, 5, 6); line(`M${x + 12.500} ${300 - h}h5`, near, 1.200); });
    // Церковь и лес на склоне
    rect(545, 262, 20, 58, near); spire(555, 263, 24, 48, near); line('M555 216v-9', near, 1.300); win(551, 270, 8, 11); wins(546, 288, 18, 26, 2, 2, 4, 8);
    [[14, 40], [44, 52], [80, 46], [112, 58], [146, 44], [182, 54], [536, 34], [580, 50], [612, 60], [646, 44], [682, 56], [720, 48], [756, 58]].forEach(([x, h]) => t.fir(x, h, near, snow));
    // Парусник у причала
    path('M420 306Q470 316 524 304L516 320H432Z', near); for (const [x, h] of [[446, 74], [476, 88], [502, 66]]) { line(`M${x} 310V${310 - h}M${x - 13} ${310 - h * .74}H${x + 13}M${x - 16} ${310 - h * .44}H${x + 16}`, near, 1.600); } line('M420 304L476 222L526 302M446 236L476 222L502 244', near, .8); times(6, i => win(440 + i * 13, 310, 3, 3, true));
  },

  mexico(t) {
    const { rect, poly, path, line, win, wins, dome, onion } = t, mid = t.tone(.56), near = t.tone(.84);
    t.peaks([[560, 132, 210]], t.tone(.18), t.mix('#fff0e0', .2)); t.hill(284, 10, t.tone(.28), 2);
    // Пирамида Кукулькана
    times(9, i => { const w = 178 - i * 16.500, y = 320 - (i + 1) * 9.500; rect(396 - w / 2, y, w, 10, i % 2 ? mid : t.tone(.5)); times(Math.max(1, 5 - i / 2 | 0), k => { win(396 - w / 2 + 6 + k * 9, y + 3.500, 3, 3, true); win(396 + w / 2 - 9 - k * 9, y + 3.500, 3, 3, true); }); });
    poly(t.tone(.36), 378, 320, 414, 320, 407, 234, 385, 234); times(13, i => line(`M${379 + i * .5} ${316 - i * 6.300}H${413 - i * .5}`, mid, 1)); rect(376, 214, 40, 22, mid); rect(372, 210, 48, 5, mid); win(391, 219, 10, 16); win(380, 220, 5, 9); win(407, 220, 5, 9);
    // Церковь
    const w = t.mix('#ffb070', .46); rect(226, 268, 56, 52, w); for (const x of [222, 270]) { rect(x, 244, 16, 76, w); win(x + 4.500, 250, 7, 10); dome(x + 8, 244, 9, 11, w); line(`M${x + 8} 234v-8M${x + 5} 230h6`, w, 1.300); } path('M238 268Q254 250 270 268Z', w); win(249, 274, 10, 10, true); win(247, 296, 14, 24); win(230, 288, 6, 10); win(272, 288, 6, 10);
    // Кактусы и агавы
    const cactus = (x, s) => line(`M${x} 322V${320 - 52 * s}M${x} ${320 - 20 * s}h${-13 * s}v${-15 * s}M${x} ${320 - 27 * s}h${13 * s}v${-17 * s}`, near, 8 * s), agave = (x, s) => times(9, i => { const a = -Math.PI * (i + .5) / 9; poly(near, x - 3 * s, 321, x + Math.cos(a) * 25 * s, 320 + Math.sin(a) * 25 * s, x + 3 * s, 321); });
    cactus(516, 1.150); cactus(566, .8); cactus(206, .9); cactus(100, 1.200); cactus(690, 1.100); [[300, .7], [492, .9], [540, .7], [590, 1], [186, .8], [60, 1], [140, .8], [640, .9], [740, 1]].forEach(q => agave(...q));
    t.street(604, 780, near, { lo: 14, hi: 24, w: 20, k: .12 }); t.street(0, 90, near, { lo: 14, hi: 24, w: 20, k: .12 });
  },

  suzhou(t) {
    const { rect, path, line, win, dot } = t, wall = t.mix('#f4ead0', .5), mid = t.tone(.6), near = t.tone(.84);
    t.hill(252, 16, t.tone(.14), 1); t.hill(278, 11, t.tone(.28), 3); t.hill(298, 6, t.tone(.44));
    const eave = (x, y, w, b, c, h = 11) => path(`M${x - w - 3} ${y - 6}Q${x - w * .7} ${y - 1} ${x - b} ${y - h}H${x + b}Q${x + w * .7} ${y - 1} ${x + w + 3} ${y - 6}Q${x + w * .8} ${y + 3} ${x} ${y + 1}Q${x - w * .8} ${y + 3} ${x - w - 3} ${y - 6}Z`, c);
    // Башня Тигрового холма
    times(7, i => { const y = 320 - i * 23, b = 15 - i * 1.300, w = 24 - i * 1.900; rect(312 - b, y - 17, b * 2, 18, wall); times(3, k => win(312 - b + 2.500 + k * (b * 2 - 4) / 3, y - 13, Math.max(2.600, 5 - i * .3), 9)); eave(312, y - 16, w, b * .75, near, 10); }); line('M312 154V128', near, 2); dot(312, 146, 3.400, near); dot(312, 138, 2.600, near); line('M312 154L292 164M312 154L332 164', near, .8);
    // Горбатый мостик: вместе с отражением выходит полная луна
    t.layer(cut => { path('M388 321Q408 300 440 280Q470 262 500 280Q532 300 552 321Z', t.mix('#e8e0c8', .46)); cut('M442 322A28 32 0 0 1 498 322Z'); }); line('M388 312Q408 292 440 271Q470 253 500 271Q532 292 552 312', near, 2.200); times(11, i => { const k = i / 10, x = 396 + k * 148, y = 262 + 44 * Math.abs(k - .5) ** 1.500 * 2.600; line(`M${x} ${y}v12`, near, 1.500); if (i % 2) win(x - 2, y - 5, 4, 5, true); });
    // Павильоны с белыми стенами
    const hall = (x, w, h) => { rect(x - w / 2, 320 - h, w, h, wall); times(w / 14 | 0, k => win(x - w / 2 + 4 + k * 14, 326 - h, 7, 10)); eave(x, 321 - h, w * .62, w * .36, near, 15); rect(x - w * .38, 304 - h, w * .76, 3, near); };
    hall(236, 58, 26); hall(376, 40, 22); hall(580, 60, 28); hall(120, 70, 26); hall(690, 66, 24); hall(40, 50, 22);
    // Ивы
    const willow = (x, s) => { line(`M${x} 321Q${x + 4 * s} ${300 - 14 * s} ${x - 2 * s} ${286 - 16 * s}`, near, 4 * s); times(17, i => { const k = i / 16 - .5, X = x + k * 58 * s, Y = 286 - 24 * s + k * k * 40 * s; line(`M${x} ${288 - 18 * s}Q${x + k * 34 * s} ${276 - 28 * s} ${X} ${Y}Q${X + k * 12 * s} ${Y + 18 * s} ${X + k * 8 * s} ${Y + (24 + t.rnd() * 14) * s}`, t.mix('#6fb46a', .5), 1.700 * s); }); };
    willow(196, .9); willow(350, .7); willow(536, .8); willow(80, 1); willow(640, 1);
  },

  prague(t) {
    const { rect, poly, path, line, win, wins, spire, onion } = t, far = t.tone(.36), mid = t.tone(.6), near = t.tone(.84);
    t.hill(292, 6, t.tone(.18));
    // Град на холме
    path('M120 320V286Q220 236 320 232Q400 236 452 276L486 320Z', far); times(12, i => t.dot(180 + i * 25, 292 - 20 * Math.sin(i / 11 * 3.140) + t.rnd() * 14, 9 + t.rnd() * 6, t.tone(.44))); rect(236, 220, 168, 18, mid); poly(mid, 234, 221, 240, 213, 400, 213, 406, 221); wins(238, 222, 164, 15, 17, 1, 3.200, 7);
    rect(300, 192, 66, 26, mid); poly(mid, 304, 193, 312, 178, 366, 178, 370, 193); for (const x of [303, 317]) { rect(x - 5, 180, 10, 34, mid); spire(x, 181, 11, 42, mid); win(x - 1.800, 186, 3.600, 9); } rect(344, 166, 16, 52, mid); onion(352, 167, 17, 15, mid); spire(352, 156, 7, 26, mid); win(348.500, 172, 7, 11); times(5, i => win(318 + i * 5, 200, 3, 11));
    // Тынский храм
    for (const x of [432, 458]) { rect(x - 7, 254, 14, 66, mid); spire(x, 255, 15, 46, mid); for (const s of [-7, 7]) spire(x + s, 255, 4.500, 20, mid); for (const s of [-4, 4]) spire(x + s, 238, 3.500, 14, mid); t.dot(x, 210, 1.800, t.mix('#ffd060', .1)); win(x - 2.500, 262, 5, 12); } rect(436, 270, 20, 50, mid); poly(mid, 435, 271, 446, 254, 457, 271); win(441, 278, 9, 16);
    t.street(196, 410, t.tone(.7), { lo: 22, hi: 38, w: 21, k: .5, roof: t.mix('#c0503c', .52) }); t.street(470, 780, t.tone(.7), { lo: 22, hi: 38, w: 21, k: .5, roof: t.mix('#c0503c', .52) }); t.street(0, 196, t.tone(.7), { lo: 22, hi: 38, w: 21, k: .5, roof: t.mix('#c0503c', .52) });
    // Карлов мост со святыми
    t.layer(cut => { rect(120, 293, 560, 28, near); times(13, i => cut(`M${134 + i * 43} 322V312A14.500 13 0 0 1 ${163 + i * 43} 312V322Z`)); }); rect(120, 291, 560, 3, near); times(24, i => { const x = 134 + i * 21.500; path(`M${x - 3} 292L${x - 2} 283Q${x} 279 ${x + 2} 283L${x + 3} 292Z`, near); t.dot(x, 279.500, 1.900, near); if (i % 2) win(x + 9, 281, 3.400, 4, true); if (i % 2) line(`M${x + 10.700} 285V292`, near, 1.100); });
    rect(530, 226, 38, 94, near); poly(near, 527, 227, 538, 192, 560, 192, 571, 227); for (const x of [530, 568]) { rect(x - 3, 216, 6, 14, near); spire(x, 217, 8, 20, near); } line('M541 192v-9M557 192v-9', near, 1.200); win(541, 294, 16, 26); times(2, i => { win(537, 238 + i * 24, 6, 13); win(555, 238 + i * 24, 6, 13); });
  },

  salzburg(t) {
    const { rect, poly, path, line, win, wins, dome, onion, spire } = t, snow = t.mix('#eaf0ff', .14), mid = t.tone(.56), near = t.tone(.82), st = t.mix('#d8d0e0', .46), gr = t.mix('#6fb8a4', .4);
    t.peaks([[210, 170, 190], [470, 190, 220], [660, 150, 170], [60, 130, 150]], t.tone(.2), snow); t.peaks([[330, 120, 170], [580, 126, 170], [130, 96, 130]], t.tone(.36), snow);
    // Крепость на скале
    path('M306 320Q326 262 356 250H470Q498 262 524 320Z', mid); path('M322 296Q334 262 358 252H470Q486 256 496 270Q480 262 462 264L444 258L420 268L398 259L374 270L350 268Z', snow); rect(358, 220, 110, 34, st); for (let x = 358; x < 466; x += 9) rect(x, 215, 5, 6, st); const cap = (x, y, w, h) => { rect(x, y, w, h, st); poly(snow, x - 2, y + 1, x + w / 2, y - 11, x + w + 2, y + 1); }; cap(372, 200, 22, 24); cap(410, 192, 26, 32); cap(446, 206, 18, 18); wins(362, 226, 102, 22, 9, 2, 3.600, 6); wins(374, 203, 18, 14, 2, 1, 4, 7); wins(412, 196, 22, 20, 3, 1, 3.600, 8);
    // Собор: две башни и купол
    rect(236, 272, 78, 48, st); for (const x of [238, 268]) { rect(x, 236, 15, 84, st); onion(x + 7.500, 237, 16, 16, gr); line(`M${x + 7.500} 222v-9`, gr, 1.400); win(x + 5, 244, 5, 9); win(x + 5, 264, 5, 9); } rect(286, 250, 26, 24, st); dome(299, 251, 16, 21, gr); rect(297, 222, 4, 9, gr); spire(299, 223, 6, 9, gr); times(3, i => win(290 + i * 7, 256, 3.400, 9)); win(255, 288, 12, 14, true); times(4, i => win(276 + i * 9, 290, 4, 11));
    t.street(0, 232, near, { lo: 18, hi: 30, w: 23, k: .5, roof: snow }); t.street(316, 780, near, { lo: 16, hi: 28, w: 23, k: .5, roof: snow });
    [[204, 42], [226, 32], [346, 34], [512, 38], [536, 50], [572, 40], [620, 48], [30, 46], [96, 40], [150, 52], [690, 44], [744, 52]].forEach(([x, h]) => t.fir(x, h, t.tone(.9), snow)); path('M0 320V314Q100 309 200 314T400 313T600 314T780 312V320Z', snow);
  },

  kyiv(t) {
    const { rect, path, line, win, onion, dot, poly } = t, wh = t.mix('#fff4e2', .4), gold = t.mix('#ffc83c', .06), gr = t.mix('#4fae98', .3), near = t.tone(.84), cross = (x, y) => line(`M${x} ${y}v-8M${x - 2.400} ${y - 5}h4.800`, gold, 1.300);
    t.hill(286, 9, t.tone(.2)); path('M60 320Q200 264 330 262Q470 256 560 276Q660 290 740 320Z', t.tone(.4)); times(34, i => { const x = 90 + i * 18, y = 320 - 52 * Math.sin((x - 60) / 680 * Math.PI) ** .7; dot(x, y + 6, 9 + t.rnd() * 6, t.tone(.46 + t.rnd() * .1)); });
    const dome = (x, y, w, h, c = gold) => { rect(x - w * .3, y - 1, w * .6, 15, wh); win(x - 1.600, y + 3, 3.200, 8); onion(x, y, w, h, c); cross(x, y - h + 1); line(`M${x - w * .28} ${y - h * .2}Q${x - w * .34} ${y - h * .45} ${x - w * .1} ${y - h * .7}`, '#fff2b8', 1.300); };
    // Лаврская колокольня
    rect(290, 256, 34, 64, wh); rect(293, 228, 28, 30, wh); rect(296, 202, 22, 28, wh); rect(299, 184, 16, 20, wh); for (const [y, w] of [[255, 38], [227, 32], [201, 26]]) rect(307 - w / 2, y, w, 3, gr); for (const [y, h, w] of [[264, 16, 6], [235, 14, 5], [208, 13, 5], [188, 10, 4]]) times(3, i => win(307 - w / 2 + (i - 1) * w * 1.700, y, w * .8, h)); onion(307, 185, 21, 22, gold); cross(307, 164); line('M301 180Q299 172 305 168', '#fff2b8', 1.400);
    // Златоверхий собор
    rect(376, 268, 90, 52, t.mix('#8fc4f0', .36)); times(3, i => { path(`M${378 + i * 29} 269Q${392 + i * 29} 250 ${407 + i * 29} 269Z`, t.mix('#8fc4f0', .36)); win(388 + i * 29, 258, 8, 8, true); }); times(6, i => win(383 + i * 14, 282, 6, 16)); rect(410, 234, 22, 22, wh); times(3, i => win(412 + i * 7, 238, 4, 12)); onion(421, 236, 32, 36, gold); cross(421, 201); line('M411 228Q408 216 417 208', '#fff2b8', 1.800); dome(391, 246, 19, 23); dome(451, 246, 19, 23); dome(403, 252, 14, 18); dome(439, 252, 14, 18);
    // Андреевская церковь
    rect(518, 262, 40, 58, wh); rect(526, 240, 24, 24, wh); onion(538, 242, 32, 27, gr); rect(536, 208, 4, 9, gold); onion(538, 209, 8, 9, gold); cross(538, 201); for (const x of [518, 558]) { rect(x - 3.500, 246, 7, 74, wh); onion(x, 247, 10, 14, gr); onion(x, 234, 4.500, 6, gold); } times(3, i => win(529 + i * 7, 246, 4, 12)); times(3, i => win(524 + i * 12, 278, 6, 14));
    t.street(0, 290, near, { lo: 14, hi: 24, w: 22, k: .4 }); t.street(330, 780, near, { lo: 11, hi: 19, w: 22, k: .4 }); times(20, i => t.bush(i * 41 + 10, 7, t.tone(.88), 5));
  },

  edinburgh(t) {
    const { rect, poly, path, line, win, wins, spire } = t, far = t.tone(.2), mid = t.tone(.54), near = t.tone(.82);
    path('M420 320Q500 262 560 238Q590 230 612 246Q680 284 780 300V320Z', far); t.hill(300, 5, far);
    // Замок на вулканической скале
    path('M222 320L240 290L262 282L276 262L300 258L316 248H430L444 262L462 274L470 298L492 320Z', mid); line('M262 284L274 304M300 260L308 292M352 252L346 290M404 252L416 286M444 264L440 300', t.tone(.4), 1.600);
    const crown = (x, y, w, h) => { rect(x, y, w, h, near); for (let i = 0; i < w - 2; i += 6.500) rect(x + i, y - 4, 4, 5, near); }; crown(306, 222, 126, 28); crown(318, 200, 30, 26); crown(384, 194, 22, 32); rect(354, 206, 24, 20, near); poly(near, 351, 207, 357, 190, 375, 190, 381, 207); crown(414, 208, 22, 18); path('M296 250Q296 226 316 224V250Z', near); line('M395 192V170', near, 1.400); path('M395 171h17v10h-17Z', t.mix('#3f6fd0', .1)); line('M395 171l17 10M395 181l17 -10', '#e8f0ff', 1.600); wins(310, 228, 118, 18, 11, 1, 3.600, 7); wins(322, 205, 22, 14, 3, 1, 3.400, 6); wins(386, 200, 18, 20, 2, 2, 3.400, 6); times(3, i => win(358 + i * 6, 211, 3.600, 9));
    // Памятник Вальтеру Скотту: чёрное готическое кружево
    t.layer(cut => { poly(near, 516, 320, 519, 262, 545, 262, 548, 320); cut('M524 321V300Q532 280 540 300V321Z'); poly(near, 521, 263, 524, 222, 540, 222, 543, 263); cut('M528 258V242Q532 232 536 242V258Z'); }); poly(near, 524, 223, 532, 162, 540, 223); line('M532 164v-9', near, 1.400); for (const [x, y, h] of [[514, 292, 40], [550, 292, 40], [519, 264, 30], [545, 264, 30], [524, 224, 22], [540, 224, 22]]) { rect(x - 2.500, y - 2, 5, 28, near); spire(x, y, 6, h, near); } win(529, 226, 6, 9); win(530, 206, 4, 7); win(529, 304, 6, 10);
    // Каменные дома с трубами
    for (let x = 0; x < 780;) { const w = 22 + t.rnd() * 14, h = 20 + t.rnd() * 18; if (x < 504 || x > 552) { t.house(x, w, h, near, { k: .42 }); for (const s of [2, w - 6]) { rect(x + s, 308 - h, 4.500, 13, near); } } x += w + 1; }
  },

  orleans(t) {
    const { rect, poly, path, line, win, wins, spire, dot } = t, far = t.tone(.3), mid = t.tone(.6), near = t.tone(.84);
    t.hill(300, 5, t.tone(.18)); times(26, i => dot(i * 31, 296 + t.rnd() * 8, 13 + t.rnd() * 8, far));
    // Собор Святого Людовика
    const w = t.mix('#f4e6dc', .42), sl = t.mix('#5a6a8c', .3); rect(286, 262, 72, 58, w); poly(w, 304, 263, 322, 246, 340, 263); rect(312, 226, 20, 38, w); spire(322, 227, 23, 72, sl); line('M322 157v-10M319 151h6', sl, 1.400); for (const x of [292, 352]) { rect(x - 8, 246, 16, 74, w); spire(x, 247, 19, 46, sl); line(`M${x} 203v-7`, sl, 1.200); win(x - 3, 254, 6, 11); win(x - 3, 278, 6, 12); } win(317, 232, 10, 10, true); win(319, 246, 6, 12); win(315, 294, 14, 26); times(2, i => win(302 + i * 33, 280, 7, 13));
    // Французский квартал: балконы с коваными решётками
    const gal = (x, w2, col) => { const c = t.mix(col, .44); rect(x, 268, w2, 52, c); poly(near, x - 3, 269, x + 5, 257, x + w2 - 5, 257, x + w2 + 3, 269); wins(x + 2, 271, w2 - 4, 18, w2 / 13 | 0, 1, 5.500, 11); wins(x + 2, 296, w2 - 4, 20, w2 / 13 | 0, 1, 5.500, 13); for (const y of [284, 312]) { rect(x - 3, y, w2 + 6, 1.800, near); rect(x - 3, y - 7, w2 + 6, 1.200, near); for (let q = x - 2; q < x + w2 + 3; q += 3.200) line(`M${q} ${y}v-7`, near, .7); } for (const q of [x - 2, x + w2 / 2, x + w2 + 2]) line(`M${q} 269V320`, near, 1.500); };
    gal(214, 58, '#e8a060'); gal(374, 64, '#e0707a'); gal(144, 58, '#7ab0a0'); gal(70, 60, '#e0c070'); gal(600, 66, '#7a9ad0'); gal(684, 70, '#e8a060');
    // Колёсный пароход
    t.shift(-26, () => {
    path('M440 308H580L572 321H452Z', near); rect(452, 294, 118, 15, t.mix('#fff2e4', .3)); rect(458, 279, 104, 15, t.mix('#fff2e4', .36)); rect(468, 266, 84, 13, t.mix('#fff2e4', .42)); rect(490, 254, 18, 13, t.mix('#fff2e4', .36)); poly(near, 487, 255, 499, 247, 511, 255); for (const y of [293, 278, 265]) rect(448 + (293 - y) * .35, y, 126 - (293 - y) * .7, 2, near); times(11, i => win(456 + i * 10.300, 297, 5, 8)); times(9, i => win(463 + i * 11, 282, 5, 8)); times(7, i => win(473 + i * 11, 268.500, 5, 7)); win(494, 257, 10, 7);
    for (const x of [474, 484]) { rect(x - 2.500, 214, 5, 54, near); path(`M${x - 5} 214l2 -7l2 4l1 -5l1 5l2 -4l2 7Z`, near); } const r = t.mix('#e8382e', .16); line('M562 306a19 19 0 1 0 38 0a19 19 0 1 0 -38 0', r, 4); times(8, i => { const a = i / 8 * 6.283; line(`M581 306L${581 + Math.cos(a) * 19} ${306 + Math.sin(a) * 19}`, r, 2.200); });
    });
    // Дубы, с которых свисает мох
    for (const [x, s] of [[200, .8], [366, .6], [424, .5], [30, 1], [670, .8]]) { line(`M${x} 321V${300 - 8 * s}`, near, 5 * s); times(9, i => dot(x + (i - 4) * 7 * s, 294 - 10 * s - (4 - Math.abs(i - 4)) * 4 * s, 10 * s, near)); times(12, i => line(`M${x + (i - 5.500) * 6 * s} ${292 - 6 * s}v${(8 + t.rnd() * 14) * s}`, near, 1.200)); }
  },
};
