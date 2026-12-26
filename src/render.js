// Рисовальщик «Коробка» на WebGL2. Порядок кадра описан в shaders.js, расстановка фигур в art-cast.js и art-fx.js.
import { W, H } from './sim.js';
import { FOES } from './foes.js';
import * as S from './shaders.js';
import { programs, linked, Batch, Strip, texture, target, noiseTile } from './art-gl.js';
import { paintJob, UV, WORLDS, A } from './art.js';
import { Cast } from './art-cast.js';
import { Fx } from './art-fx.js';

const LEVELS = [                                  // от лёгкого к полному
  { dpr: 1.25, fire: 0.75, light: 0.34, steps: 7 },
  { dpr: 1.6, fire: 0.95, light: 0.42, steps: 9 },
  { dpr: 2, fire: 1.2, light: 0.5, steps: 11 },
  { dpr: 2.5, fire: 1.4, light: 0.55, steps: 13 },
];
const UNITS = { uNoise: 0, uLight: 1, uOcc: 2, uPrev: 3, uFire: 3, uBg: 4, uRelief: 5, uAtlas: 6 };
const MARGIN = 14, IDS = Object.keys(WORLDS);     // запас рисунка на тряску; миры в том порядке, в каком их листают

// sync: рисовать столы сразу, а не в отдельном потоке (нужно стенду для снимков).
export function createRenderer(canvas, sync = false) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 недоступен');
  let G = null, lost = false, box = 'kitchen', shown = '', level = 3, auto = true, slowT = 0, frames = 0, fade = 0, busy = false, stocked = false;
  let cssW = 1, cssH = 1, dpr = 1, s = 1, ox = 0, oy = 0, padT = 0, padB = 0;   // padT, padB: полосы сверху и снизу, занятые панелями
  const shelf = new Map(), need = { x: 0, y: 0, w: 0, h: 0, scale: 1 };   // готовые столы: id -> { tex, relief, rect, q }; какой размер нужен сейчас
  const wind = new Float32Array(16), push = new Float32Array(16);

  // Пачки и всё, чем пользуются cast и fx
  const R = {
    gl, time: 0, now: 0, px: 1, calm: false, day: 0, pull: 0, fade: 1, frost: 0, gustX: 0, gustY: 0, view: new Float32Array([0, 0, W, H]),
    light(x, y, r, i, a, b, c, sh) { if (i <= 0.004) return; const B = G.lights, o = B.next(); if (o < 0) return; const d = B.data; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = i; d[o + 4] = a; d[o + 5] = b; d[o + 6] = c; d[o + 7] = sh; },
    occ(x, y, r, k) { const B = G.occs, o = B.next(); if (o < 0) return; const d = B.data; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = k; },
    splat(x, y, r, i, a, b, c, smoke) { const B = G.splats, o = B.next(); if (o < 0) return; const d = B.data; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = i; d[o + 4] = a; d[o + 5] = b; d[o + 6] = c; d[o + 7] = smoke; },
    flame(x, y, size, lean, a, b, c, al, seed, stretch, heat, blue) { const B = G.flames, o = B.next(); if (o < 0) return; const d = B.data; d[o] = x; d[o + 1] = y; d[o + 2] = size; d[o + 3] = lean; d[o + 4] = a; d[o + 5] = b; d[o + 6] = c; d[o + 7] = al; d[o + 8] = seed; d[o + 9] = stretch; d[o + 10] = heat; d[o + 11] = blue; },
    shape(top, x, y, hw, hh, rot, type, p, q, a, b, c, al) { if (al <= 0.003) return; const B = top ? G.high : G.low, o = B.next(); if (o < 0) return; const d = B.data; d[o] = x; d[o + 1] = y; d[o + 2] = hw; d[o + 3] = hh; d[o + 4] = rot; d[o + 5] = type; d[o + 6] = p; d[o + 7] = q; d[o + 8] = a; d[o + 9] = b; d[o + 10] = c; d[o + 11] = al; },
    // cu0..cv1: часть клетки (0..1); свеча и древко укорачиваются обрезкой
    spr(x, y, hw, hh, rot, al, burn, wob, cell, ink, rim, glow, seed, lit, cu0 = 0, cv0 = 0, cu1 = 1, cv1 = 1) {
      const B = G.sprites, o = B.next(); if (o < 0 || al <= 0) return;
      const d = B.data, u = cell * 4, U = UV[u], V = UV[u + 1], DU = UV[u + 2] - U, DV = UV[u + 3] - V, p = ink.c1, q = ink.c2, e = ink.c3;
      d[o] = x; d[o + 1] = y; d[o + 2] = hw; d[o + 3] = hh; d[o + 4] = rot; d[o + 5] = al; d[o + 6] = burn; d[o + 7] = wob;
      d[o + 8] = U + DU * cu0; d[o + 9] = V + DV * cv0; d[o + 10] = U + DU * cu1; d[o + 11] = V + DV * cv1;
      d[o + 12] = p[0]; d[o + 13] = p[1]; d[o + 14] = p[2]; d[o + 15] = lit; d[o + 16] = q[0]; d[o + 17] = q[1]; d[o + 18] = q[2]; d[o + 19] = rim;
      d[o + 20] = e[0] * glow; d[o + 21] = e[1] * glow; d[o + 22] = e[2] * glow; d[o + 23] = seed;
    },
    foeR: k => (FOES[k] ? FOES[k].r : 11),
    get glow() { return G.glow; }, get blade() { return G.blade; },   // ленты под тенями и клинки над ними
  };
  R.fx = new Fx(R); R.cast = new Cast(R);

  function init() {
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const P = programs(gl, {
      occ: [S.DISC_V, S.OCC_F], light: [S.DISC_V, S.LIGHT_F], splat: [S.DISC_V, S.SPLAT_F], fire: [S.FULL_V, S.FIRE_F], bg: [S.FULL_V, S.BG_F],
      show: [S.FULL_V, S.SHOW_F], sprite: [S.SPRITE_V, S.SPRITE_F], flame: [S.FLAME_V, S.FLAME_F], ribbon: [S.RIBBON_V, S.RIBBON_F], shape: [S.SHAPE_V, S.SHAPE_F],
    });
    const n = noiseTile();
    G = {
      quad, half, P, on: false, empty: gl.createVertexArray(),
      occs: new Batch(gl, quad, 2, 160), lights: new Batch(gl, quad, 2, 700), splats: new Batch(gl, quad, 2, 900), flames: new Batch(gl, quad, 3, 200),
      low: new Batch(gl, quad, 3, 700), high: new Batch(gl, quad, 3, 2700), sprites: new Batch(gl, quad, 6, 420), glow: new Strip(gl, 14000), blade: new Strip(gl, 5000),
      noise: texture(gl, { w: n.size, h: n.size, data: n.data, wrap: gl.REPEAT, mip: true }),
      atlas: texture(gl, { w: A, h: A }), ready: false, boss: '', occT: null, lightT: null, fire: [], bg: null,
    };
    shelf.clear(); shown = ''; fade = 0; sizes();
  }

  function sizes() {                              // холст и вспомогательные буферы под текущий размер и качество
    const q = LEVELS[level], r = canvas.getBoundingClientRect(); cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    dpr = Math.min(q.dpr, globalThis.devicePixelRatio || 1); dpr = Math.min(dpr, Math.sqrt(4.2e6 / (cssW * cssH)));
    const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const room = Math.max(cssH * 0.5, cssH - padT - padB); s = Math.min(cssW / W, room / H); ox = (cssW - W * s) / 2; oy = Math.min(padT, cssH - room) + (room - H * s) / 2;
    R.view[0] = -ox / s; R.view[1] = -oy / s; R.view[2] = cssW / s; R.view[3] = cssH / s; R.px = 1 / s;
    if (!G) return;
    for (const t of [G.occT, G.lightT, ...G.fire]) if (t) t.free();
    const cap = (k, max) => { const a = R.view[2] * R.view[3] * k * k; return a > max ? k * Math.sqrt(max / a) : k; };
    const lk = cap(q.light, 260000), fk = cap(q.fire, 900000), T = k => [Math.max(8, Math.round(R.view[2] * k)), Math.max(8, Math.round(R.view[3] * k))];
    G.occT = target(gl, ...T(lk), false); G.lightT = target(gl, ...T(lk), G.half); G.fire = [target(gl, ...T(fk), G.half), target(gl, ...T(fk), G.half)];
    if (G.half && !G.fire[0].ok) { G.half = false; return sizes(); }
    need.x = R.view[0] - MARGIN; need.y = R.view[1] - MARGIN; need.w = R.view[2] + 2 * MARGIN; need.h = R.view[3] + 2 * MARGIN; need.scale = Math.min(s * Math.min(2.5, globalThis.devicePixelRatio || 1), Math.sqrt(3.4e6 / (need.w * need.h))); stocked = false;
  }

  // Столы, атлас и боссов рисует художник (art.js) в отдельном потоке: экран не замирает. Нет потока: рисуем на месте.
  let painter = null, gift = null;                // gift: готовый рисунок ждёт начала кадра
  if (!sync) try {
    painter = new Worker(new URL('./art.js', import.meta.url), { type: 'module' });
    painter.onmessage = e => { gift = e.data; };
    painter.onerror = e => { e.preventDefault(); painter = null; busy = false; };
  } catch { painter = null; }
  function order(q) { if (painter) { busy = true; painter.postMessage(q); } else take(q, paintJob(q)); return true; }
  const has = id => { const t = shelf.get(id); return !!t && Math.abs(t.q.scale / need.scale - 1) < 0.12 && Math.abs(t.q.w - need.w) < 1 && Math.abs(t.q.h - need.h) < 1 && Math.abs(t.q.x - need.x) < 9 && Math.abs(t.q.y - need.y) < 9; };
  const scrap = t => { gl.deleteTexture(t.tex); gl.deleteTexture(t.relief); }, drop = id => { const t = shelf.get(id); if (t && t !== G.bg) scrap(t); shelf.delete(id); };

  function take(q, [c, relief]) {                  // готовая картинка от художника
    if (q.id) {
      for (const id of shelf.keys()) if (id === q.id || (id !== shown && Math.abs(IDS.indexOf(id) - IDS.indexOf(box)) > 1)) drop(id);   // на полке только этот мир и соседние
      shelf.set(q.id, { q, tex: texture(gl, { src: c }), relief: texture(gl, { src: relief, wrap: gl.REPEAT, mip: true }), rect: new Float32Array([q.x, q.y, c.width / q.scale, c.height / q.scale]) });
    } else {
      gl.bindTexture(gl.TEXTURE_2D, G.atlas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, q.boss ? A / 2 : 0, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (q.boss) G.boss = q.boss; else G.ready = true;
    }
    if (c.close) { c.close(); if (relief) relief.close(); } else c.width = c.height = 0;
  }
  // Чего не хватает прямо сейчас: атлас, стол, босс, а на заставке ещё и соседние миры, чтобы листались без ожидания.
  function stock(run, title) {
    if (!G.ready) return order({});
    if (!has(box)) return order({ id: box, ...need });
    const boss = run && run.boss ? run.boss.kind : (WORLDS[box] || WORLDS.kitchen).boss; if (G.boss !== boss) return order({ boss });
    if (!title || !painter || stocked) return false;
    const i = IDS.indexOf(box); for (const id of [IDS[i + 1], IDS[i - 1]]) if (id && !has(id)) return order({ id, ...need });
    return !(stocked = true);
  }

  function use(p, sx, sy) { gl.useProgram(p.p); gl.uniform4fv(p.u.uView, R.view); if (p.u.uTime) gl.uniform1f(p.u.uTime, R.time % 3600); if (p.u.uShake) gl.uniform2f(p.u.uShake, sx, sy); if (p.u.uLs) gl.uniform2f(p.u.uLs, 1 / G.lightT.w, 1 / G.lightT.h); return p.u; }
  const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
  const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); };
  const full = () => { gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  function passes(dt, run) {
    const w = WORLDS[shown] || WORLDS.kitchen, q = LEVELS[level], P = G.P, f = R.fx;
    const amp = f.quake, sx = Math.sin(R.time * 61) * amp * 0.5, sy = Math.sin(R.time * 47 + 1) * amp * 0.5;
    for (let i = 0; i < 7; i++) bind(i, null);
    bind(0, G.noise);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    into(G.occT); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); use(P.occ, 0, 0); G.occs.draw();
    into(G.lightT);
    if (R.calm) {                                  // спокойный режим: прошлый свет не стирается, а тает, новый наплывает; мигать нечему
      const k = 1 - Math.exp(-dt * 5); G.occs.n = 0; R.occ(W / 2, H / 2, 4000, 1);
      gl.blendColor(0, 0, 0, 1 - k); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); use(P.occ, 0, 0); G.occs.draw(); gl.blendColor(0, 0, 0, k); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
    } else gl.clear(gl.COLOR_BUFFER_BIT);
    bind(2, G.occT.t); let u = use(P.light, 0, 0); gl.uniform1i(u.uSteps, q.steps); G.lights.draw(); gl.blendFunc(gl.ONE, gl.ONE);
    if (dt > 0) {
      const hz = run && run.hazards; wind.fill(0); let n = 0;
      if (hz && R.cast.mode === 'burn') for (let i = 0; i < hz.length && n < 4; i++) if (hz[i].kind === 'draft') { wind[n * 4] = hz[i].y; wind[n * 4 + 1] = hz[i].r; wind[n * 4 + 2] = (hz[i].dir || 1) * (hz[i].wait > 0 ? 60 : 560); n++; }
      for (let i = 0; i < 4; i++) { const o = i * 5, d = f.pushes.d; push[i * 4] = d[o]; push[i * 4 + 1] = d[o + 1]; push[i * 4 + 2] = d[o + 2]; push[i * 4 + 3] = d[o + 3] * d[o + 4] * d[o + 4]; }
      const [a, b] = G.fire; into(b); gl.disable(gl.BLEND); bind(3, a.t); u = use(P.fire, 0, 0);
      gl.uniform1f(u.uDt, Math.min(dt, 0.034)); gl.uniform1f(u.uCool, 2.1); gl.uniform1f(u.uPull, R.pull); gl.uniform2f(u.uGust, R.gustX, R.gustY); gl.uniform4fv(u.uWind, wind); gl.uniform4fv(u.uPush, push); full();
      gl.enable(gl.BLEND); use(P.splat, 0, 0); G.splats.draw(); G.fire[0] = b; G.fire[1] = a;
    }
    into(null); gl.disable(gl.BLEND); bind(1, G.lightT.t); bind(6, G.atlas); bind(3, G.fire[0].t); bind(2, null);
    if (G.bg) { bind(4, G.bg.tex); bind(5, G.bg.relief); u = use(P.bg, sx, sy); gl.uniform4fv(u.uBgRect, G.bg.rect); gl.uniform4f(u.uGrade, w.tile, w.bump, w.gain || 0, 0); gl.uniform3fv(u.uNight, w.night); gl.uniform1f(u.uDay, R.day); gl.uniform1f(u.uHaze, w.haze ?? 0.06); full(); } else gl.clear(gl.COLOR_BUFFER_BIT);   // стол ещё рисуется: в темноте горит один огонёк
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use(P.shape, sx, sy); G.low.draw();
    use(P.ribbon, sx, sy); G.glow.draw();
    use(P.sprite, sx, sy); G.sprites.draw();
    u = use(P.show, sx, sy); gl.uniform2f(u.uFs, 1 / G.fire[0].w, 1 / G.fire[0].h); gl.uniform1f(u.uFrost, R.frost); full();
    use(P.ribbon, sx, sy); G.blade.draw();
    use(P.flame, sx, sy); G.flames.draw();
    use(P.shape, sx, sy); G.high.draw();
    gl.bindVertexArray(null);
  }

  // Сам снижает качество, если кадры не успевают, и осторожно пробует вернуть его.
  function adapt(real) {
    if (!auto || real <= 0 || real > 0.2) return;
    frames++; slowT += (real - slowT) * 0.05;
    if (frames < 50) return;
    if (slowT > 0.0205 && level > 0) { level--; frames = 0; slowT = 0.0166; sizes(); }
  }

  let stamp = 0;
  const api = {
    get lost() { return lost; }, get level() { return level; },
    // top, low: сколько пикселей сверху и снизу заняты панелями, поле встаёт между ними
    resize(top = padT, low = padB) { padT = top; padB = low; if (!lost) sizes(); },
    setBox(id) { if (id !== box) { box = id; stocked = false; } },
    toWorld(x, y) { const r = canvas.getBoundingClientRect(); return [(x - r.left - ox) / s, (y - r.top - oy) / s]; },
    scale: () => s,
    event(e) { if (!lost) R.fx.event(e); },
    setQuality(q) { auto = q === 'auto'; level = q === 'low' ? 0 : 3; frames = 0; slowT = 0.016; if (G && !lost) sizes(); },
    frame(run, view, dt) {
      if (lost) return;
      const t = performance.now(), real = (t - stamp) / 1000; if (stamp) adapt(real); stamp = t;
      dt = dt > 0 ? Math.min(dt, 0.05) : 0; R.time += dt; R.calm = !!view.calm; R.now = run ? run.t : 0; R.day = 0; R.frost = 0;
      if (gift && G.on) { take(gift.q, gift.out); gift = null; busy = false; }
      while (!busy && stock(run, !run && view.mode === 'title'));
      if (!G.on) {                                 // видеокарта ещё собирает программы: пока темно
        if (!linked(gl, G.P, sync)) return;
        for (const k in G.P) { const { p, u } = G.P[k]; gl.useProgram(p); for (const i in u) if (i in UNITS) gl.uniform1i(u[i], UNITS[i]); }
        G.on = true;
      }
      // смена мира прячется в темноту: свет опадает, стол меняется, свет возвращается
      if (has(box) && G.bg !== shelf.get(box) && (fade <= 0 || shown === box)) { const old = G.bg, was = shown; G.bg = shelf.get(box); shown = box; if (old && shelf.get(was) !== old) scrap(old); }
      fade = shown === box ? Math.min(1, fade + Math.max(real, 0.016) * 3.2) : Math.max(0, fade - Math.max(real, 0.016) * 7); R.fade = fade * fade;
      G.occs.n = G.lights.n = G.splats.n = G.flames.n = G.low.n = G.high.n = G.sprites.n = G.glow.n = G.blade.n = 0;
      R.cast.frame(run, view, dt); R.fx.step(dt);
      if (fade < 1) { const d = G.lights.data; for (let i = 0; i < G.lights.n; i++) d[i * 8 + 3] *= fade * fade; }
      passes(dt, run);
    },
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; init(); });
  init();
  return api;
}
