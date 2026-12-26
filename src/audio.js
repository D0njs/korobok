// Звук: оркестр из слоёв, привязанный к петле, шумы игры, зал и ограничитель.
// Отсчёты готовит music.js в рабочем потоке, здесь только сведение. Контекст появляется после первого касания.
import { SR, LOOP_S, BAR, LAYERS, BOSS, PAN, HALL, GLASS, SFX, ladder, root, render } from './music.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const BACK = 3;                                     // секунд музыки в запасе для перемотки
const WIND = new Float32Array([0.9, 2.2, 3.5, 4.2, 4.1, 3.2, 1.9, 1.0]);   // как меняется скорость ленты при перемотке
const FIRST = ['strike', 'tap', 'card', 'puff', 'swish', 'slice', 'stab', 'flash', 'leak', 'out', 'ratchet'];

// given: чужой контекст для проверки (OfflineAudioContext). В игре его нет.
export function createAudio(given) {
  let ctx = null, G = null, stuck = 0, mode = 'title', box = 'kitchen', music = 0.7, sfx = 0.8;
  let deck = null, err = 0, pinch = 0, pass = 0, passed = 0, full = false, px = 0, py = 0, burst = 0, burstAt = 0, last = null;
  const layers = new Array(LAYERS + 1).fill(null), shots = {}, glass = [], halls = [], ends = new Float64Array(40), cool = {};
  const quiet = new Int16Array(32).fill(99), stroke = new Int32Array(32).fill(-1), said = new Int16Array(32); let weary = false;   // взмахи: сколько тиков тихо, какой взмах уже прозвучал и когда
  let back = null, backN = 0, cur = null, tape = null;   // tape: лента, которая едет назад прямо сейчас

  // ---------- заготовка звуков ----------
  // Очередь с важностью: чирк и шкатулка нужны сразу, прочее подождёт.
  const queue = []; let worker = null, idle = [];
  const buf = o => { const b = new AudioBuffer({ length: o.length, numberOfChannels: 1, sampleRate: SR }); b.copyToChannel(o, 0); return b; };
  function done(job, o) {
    if (job.sfx) shots[job.sfx] = buf(o); else if (job.glass) glass[GLASS.indexOf(job.glass)] = buf(o);
    else if (job.hall) { halls[job.hall - 1] = o; if (G && halls[0] && halls[1]) G.conv.buffer = room(); }
    else if (job.box === box) { layers[job.layer] = buf(o); if (deck) join(job.layer, 0.4); }
  }
  function next() {
    if (cur) return; cur = queue.shift(); if (!cur) { for (const f of idle) f(); idle = []; return; }
    const end = o => { const job = cur; cur = null; done(job, o); next(); };
    if (worker) { worker.onmessage = e => end(e.data); worker.postMessage(cur); } else setTimeout(() => end(render(cur)), 0);
  }
  const want = (...jobs) => { queue.push(...jobs); queue.sort((a, b) => a.pr - b.pr); next(); };
  function orchestra(all) {                         // какие слои ещё нужны этому миру
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].box) queue.splice(i, 1);
    want(...(all ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, BOSS] : [0, 1, 3]).filter(i => !layers[i] && !(cur && cur.box === box && cur.layer === i)).map(i => ({ box, layer: i, pr: i ? 4 + i * 0.1 : 1 })));
  }
  function begin() {
    try { worker = new Worker(new URL('./music.js', import.meta.url), { type: 'module' }); worker.onerror = () => { worker = null; if (cur) { queue.unshift(cur); cur = null; next(); } }; } catch { worker = null; }
    want({ box, layer: 0, pr: 1 }, { hall: 1, pr: 5 }, { hall: 2, pr: 5 }, ...GLASS.map(m => ({ glass: m, pr: 3 })), ...Object.keys(SFX).map(s => ({ sfx: s, pr: s === 'strike' ? 0 : FIRST.includes(s) ? 2 : 6 })));
  }
  function room() {                                 // отклик зала обязан быть в частоте контекста, а она у телефонов разная
    const r = ctx.sampleRate, k = SR / r, b = new AudioBuffer({ length: Math.floor(halls[0].length / k), numberOfChannels: 2, sampleRate: r });
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), o = halls[c]; for (let i = 0; i < d.length; i++) d[i] = o[Math.floor(i * k)]; }
    return b;
  }

  // ---------- пульт ----------
  function build() {
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, comp = (th, knee, ratio, a, r) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = a; c.release.value = r; return c; };
    G = { dry: g(1), wet: g(1), mv: g(0), mw: g(0), duck: g(1), lp: ctx.createBiquadFilter(), sv: g(0), ss: g(0.30), conv: ctx.createConvolver(), ret: g(0.85), hiss: g(0), chan: [] };
    G.lp.type = 'lowpass'; G.lp.frequency.value = 900; G.lp.Q.value = 0.4;
    const hp = ctx.createBiquadFilter(), glue = comp(-15, 14, 2.6, 0.008, 0.22), lim = comp(-4, 2, 20, 0.002, 0.09), clip = ctx.createWaveShaper(), out = g(0.86), c = new Float32Array(2049);
    hp.type = 'highpass'; hp.frequency.value = 55; hp.Q.value = 0.6;
    for (let i = 0; i < c.length; i++) { const x = (i / 1024 - 1) * 1.0, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); } clip.curve = c;   // мягкий потолок 0,97
    G.dry.connect(G.lp).connect(G.mv).connect(G.duck).connect(hp); G.wet.connect(G.mw).connect(G.conv); G.sv.connect(hp); G.sv.connect(G.ss).connect(G.conv); G.conv.connect(G.ret).connect(hp);
    hp.connect(glue).connect(lim).connect(out).connect(clip).connect(ctx.destination);
    for (let i = 0; i <= LAYERS; i++) { const p = ctx.createStereoPanner(), s = g(HALL[i]); p.pan.value = PAN[i]; p.connect(G.dry); p.connect(s).connect(G.wet); G.chan[i] = p; }
    G.hiss.connect(G.sv); if (halls[0] && halls[1]) G.conv.buffer = room();
    deck = null; last = null; volume(0.01);
  }
  const to = (p, v, tc = 0.05, at = 0) => p.setTargetAtTime(v, ctx.currentTime + at, tc);
  // Сцена: громкость и глухота музыки в каждом месте игры.
  const SCENE = { title: [0.95, 9000], choose: [0.62, 1050], burn: [1, 19000], rewind: [1, 7000], end: [0.95, 14000], pause: [0.35, 420] };
  function volume(tc = 0.08) {
    if (!G) return; const [v, f] = SCENE[mode] || SCENE.burn, k = deck ? deck.k : 1, m = music * music * v * 1.75 / Math.sqrt(1 + k * 0.17) * (deck && deck.base > 1 ? 0.5 : 1);
    to(G.mv.gain, m, tc); to(G.mw.gain, m * (mode === 'choose' ? 1.6 : 1), tc); to(G.lp.frequency, deck && deck.base > 1 ? 2400 : f, tc); to(G.sv.gain, sfx * sfx * 1.15, tc);
  }
  function duck(v, hold) { to(G.duck.gain, v, 0.012); to(G.duck.gain, 1, 0.16, hold); }

  // ---------- дека: набор слоёв, играющих вместе ----------
  const where = () => deck.p0 + (ctx.currentTime - deck.t0) * deck.rate;
  const heard = i => (i === BOSS ? deck.boss : i < deck.k && !(deck.skip && deck.skip.includes(i)));
  function join(i, fade) {
    if (!layers[i] || deck.src[i] || !heard(i)) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.004, p = (where() + 0.004 * deck.rate) % LOOP_S;
    s.buffer = layers[i]; s.loop = true; s.playbackRate.value = deck.rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); s.connect(g).connect(G.chan[i]); s.start(t, p < 0 ? p + LOOP_S : p); deck.src[i] = s; deck.g[i] = g;
  }
  function leave(i, fade) { const s = deck.src[i]; if (!s) return; to(deck.g[i].gain, 0, fade / 3); s.stop(ctx.currentTime + fade * 2 + 0.02); deck.src[i] = null; }
  function drop(fade = 0.05) { if (deck) for (let i = 0; i <= LAYERS; i++) leave(i, fade); deck = null; }
  function cue(kind, k, p, { boss = false, fade = 0.05, rate = 1, skip = null } = {}) {
    drop(fade); deck = { kind, k, boss, rate, base: rate, skip, p0: p, t0: ctx.currentTime, src: [], g: [] }; err = 0;
    for (let i = 0; i <= LAYERS; i++) join(i, fade); volume();
  }
  function speed(r, tc = 0) { deck.p0 = where(); deck.t0 = ctx.currentTime; deck.rate = r; for (const s of deck.src) if (s) tc ? to(s.playbackRate, r, tc) : s.playbackRate.setValueAtTime(r, ctx.currentTime); }
  function reel() {                                  // лента едет назад
    drop(0.03); if (!backN) return; tape = ctx.createGain(); tape.connect(G.dry); tape.connect(G.wet);
    const b = buf(back), s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.005; backN = 0;
    s.buffer = b; s.playbackRate.setValueCurveAtTime(WIND, t, 0.70); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.03); g.gain.setValueAtTime(0.9, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 0.72);
    s.connect(g).connect(tape); s.start(t); s.stop(t + 0.74);
  }

  // ---------- шумы ----------
  function shot(b, g, rate, pan, at) {
    if (!b || g <= 0.004) return; const t = ctx.currentTime + at; let k = -1; for (let i = 0; i < ends.length; i++) if (ends[i] <= t) { k = i; break; } if (k < 0) return;
    const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); ends[k] = t + b.duration / rate;
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(G.sv); } else v.connect(G.sv);
    s.start(t);
  }
  const play = (name, g = 1, rate = 1, pan = 0, at = 0) => shot(shots[name], g, rate, pan, at);
  function note(m, g, pan = 0, at = 0) { const i = clamp(Math.round((m - GLASS[0]) / 5), 0, GLASS.length - 1); shot(glass[i], g, 2 ** ((m - GLASS[i]) / 12), pan, at); }
  const bar = () => (last ? Math.floor((last.t % 720) / BAR) : 0), scale = () => ladder(box, bar());
  function strum(from, count, gap, g, step = 1, pan = 0, at = 0) { const q = scale(); for (let i = 0; i < count; i++) note(q[clamp(from + i * step, 0, q.length - 1)], g, pan, at + i * gap); }
  const rare = (k, gap) => { const t = ctx.currentTime; if (t < (cool[k] || 0)) return false; cool[k] = t + gap; return true; };
  const ARRIVE = { snuffer: ['slam', 0.35, 0.7], queen: ['wings', 0.7, 1], owl: ['hoot', 0.6, 1], angler: ['surf', 0.7, 0.7], puppet: ['fall', 0.6, 0.8], winter: ['wind', 1, 0.8] };
  const SAY = {
    strike(e) { play('strike', 0.9); },
    kill(e, p) {
      const t = ctx.currentTime; if (t - burstAt > 0.03) { burst = 0; burstAt = t; } if (burst > (e.slash ? 7 : 4)) return;
      const q = scale(), n = q.length * 2 - 2, c = (Math.max(1, e.combo) - 1) % n, i = c < q.length ? c : n - c, g = (e.live ? 0.42 : 0.24) * (e.slash ? 1.12 : 1), at = burst++ * 0.032;
      note(q[i] - (e.debt ? 12 : 0), g, p, at); if (e.combo > 9 && e.live) note(q[i] + 12, g * 0.3, -p, at + 0.05);
      if (e.slash) play('slice', e.live ? 0.55 : 0.16, 0.92 + (e.combo % 5) * 0.07, p, at); else play('puff', g * 0.9, 0.9 + (e.combo % 5) * 0.06, p, at);
      if (e.slash && e.live) pinch ||= t + 0.1;
    },
    // Росчерк срубил ряд: удар оркестра в басу текущего аккорда и бег вверх, тем длиннее, чем длиннее ряд.
    cut(e, p) {
      const k = Math.min(1, (e.n - 2) / 6); if (!e.live) { if (rare('cut', 0.15)) strum(2, 3, 0.03, 0.09 + 0.05 * k, 1, p); return; }
      play('stab', 0.36 + 0.28 * k, 2 ** ((root(box, bar()) - 57) / 12), p * 0.3); strum(3, 4 + Math.round(3 * k), 0.03, 0.22 + 0.10 * k, 1, p, 0.03); if (e.n > 6) play('flash', 0.22, 1.3, p); duck(0.62, 0.12); pinch = ctx.currentTime + 0.13;
    },
    hit(e, p) { if (rare(e.live ? 'hit' : 'hits', 0.07)) { play('clunk', e.live ? 0.42 : 0.13, 1.35 + Math.random() * 0.25, p); if (e.live) play('slice', 0.25, 1.3, p); } },
    flash(e, p) {                                    // своя вспышка громкая, чужие звенят
      const w = 0.35 + 0.65 * (e.power || 0);
      if (e.live) { play('flash', 0.75 * w, 1.12 - w * 0.2, p * 0.6); strum(2, 6, 0.026, 0.30 * w, 1, p); duck(0.45, 0.16); pinch = ctx.currentTime + 0.12; }
      else if (rare('flash', 0.1)) { play('boom', 0.16 * w, 1.3 + Math.random() * 0.4, p); strum(1 + (Math.random() * 4 | 0), 3, 0.03, 0.17 * w, 1, p); }
    },
    leak(e, p) { play('leak', 0.85, clamp(1.06 - (e.bite || 1) * 0.06, 0.75, 1), p * 0.5); duck(0.4, 0.3); },
    out(e, p) { if (!e.live) { play('out', 0.12, 1.25, p); return; } play('out', 0.7, 1, p); if (e.why === 'drop' || e.why === 'wave') play('steam', 0.4, 1, p); const q = scale(); note(q[4], 0.22, p, 0.06); note(q[2], 0.20, p, 0.20); note(q[0], 0.18, p, 0.36); },
    loop(e) { if (e.clean) strum(3, 4, 0.05, 0.26, 1); else play('heart', 0.6); },
    comboEnd(e) { if (e.combo > 4) strum(1, 4, 0.045, 0.14, 2); },
    boom(e, p) { if (rare('boom', 0.07)) play('boom', 0.55, 1, p); }, steam(e, p) { play('steam', 0.4, 1, p); }, zap(e, p) { if (rare('zap', 0.05)) play('zap', 0.38, 0.95 + Math.random() * 0.2, p); },
    lasso(e, p) { play('whip', 0.5, 1, p); }, ring(e, p) { if (rare('ring', 0.2)) { play('whoosh', 0.3, 1.2, p); strum(6, 3, 0.05, 0.13, 1, p); } }, fan(e, p) { if (rare('fan', 0.5)) play('whoosh', 0.22, 1.25, p); },
    rebirth(e, p) { play('gas', 0.5, 1.2, p); strum(1, 7, 0.055, 0.24, 1, p); }, heal() { const q = scale(); note(q[3], 0.24); note(q[5], 0.24, 0, 0.12); }, guard(e, p) { play('clunk', 0.4, 1.3, p); },
    burner(e, p) { play('gas', 0.8, 1, p); }, wind(e) { play('wind', 0.7, 1); }, cheer() { play('clap', 0.95); strum(2, 6, 0.06, 0.18); }, ghost(e, p) { play('ghost', 0.10, 1, p); }, revive(e, p) { play('ghost', 0.13, 1.5, p); },
    bossIn(e) { play('gong', 0.95); const a = ARRIVE[e.kind]; if (a) play(a[0], a[1], a[2], 0, 0.55); duck(0.35, 0.9); },
    slam(e, p) { play('slam', 0.95, 1, p * 0.5); duck(0.5, 0.2); }, swoop(e, p) { play('swoop', 0.9, 1, p); }, snap(e, p) { play('snap', 0.9, 1, p); }, crack(e, p) { play('crack', 0.9, 1, p); play('frost', 0.4, 0.8, p); }, thread(e, p) { play('twang', 0.7, 1 - (e.i || 0) * 0.09, p); }, fall(e, p) { play('fall', 0.9, 1, p); play('slam', 0.35, 0.8, p, 0.18); },
    balk(e) { play('whoosh', 0.6, 0.9); strum(2, 5, 0.05, 0.28); }, heat() { play('gong', 0.3, 1.5); },
    bossDead(e) { play('gongs', 1); strum(0, 9, 0.07, 0.30); play('clap', 0.5, 1, 0, 0.4); duck(0.3, 0.7); },
    won() { if (deck) { speed(0.45, 0.35); drop(0.8); } play('chord', 1); play('clap', 0.6, 1, 0, 0.3); const q = ladder(box, 0); for (let i = 0; i < 9; i++) note(q[i], 0.32, 0, i * 0.085); },
    lost() { if (deck) { speed(0.1, 0.4); drop(1.2); } play('leak', 1, 0.7); play('out', 0.9, 0.7, 0, 0.1); },
  };
  // Взмахи: свой рассекает воздух, прошлые шуршат вдали. Запас кончился: огонь выдохся; вернулся: тихий звон.
  function swing(run) {
    for (let i = 0; i < run.flames.length; i++) {
      const f = run.flames[i], k = i & 31, v = f.on ? f.slash || 0 : 0, mine = f === run.live; if (v < 0.25) { if (quiet[k] < 99) quiet[k]++; continue; }
      if ((quiet[k] > 4 || f.stroke !== stroke[k]) && Math.abs(run.t - said[k]) > 6) { stroke[k] = f.stroke; said[k] = run.t; if (mine || rare('swish', 0.09)) play('swish', mine ? 0.42 + 0.26 * v : 0.06, 0.92 + 0.34 * v + Math.random() * 0.12, clamp((f.x - 180) / 230, -0.75, 0.75)); }
      quiet[k] = 0;
    }
    const f = run.live, tired = !!(f && f.on && run.tired); if (tired !== weary) { weary = tired; if (tired) play('out', 0.26, 1.75); else if (f && f.on) { const q = scale(); note(q[5], 0.12); note(q[7], 0.12, 0, 0.07); } }
  }
  const WARN = { drop: ['drop', 0.20, 1.35], draft: ['wind', 0.55, 1.5], frost: ['frost', 0.5, 1], wave: ['surf', 0.7, 1.15], spot: ['clunk', 0.45, 0.9] };

  // Последние секунды петли заранее складываются задом наперёд, по слою за тик, чтобы перемотка началась без заминки.
  function wind(run) {
    if (run.t < 600 || !deck) return; if (run.t === 600 || !back) { back ||= new Float32Array(SR * BACK); back.fill(0); backN = 0; }
    if (backN < deck.k && layers[backN]) { const d = layers[backN++].getChannelData(0), n = d.length - 1; for (let j = 0; j < back.length; j++) back[j] += d[n - j]; }
  }
  function sync(run) {
    const base = run.phase === 'after' ? 3 : 1, want = run.t / 60 + clamp(ctx.outputLatency || 0, 0, 0.25), k = Math.min(LAYERS, 1 + Math.round(run.n * (LAYERS - 1) / Math.max(1, (run.loops || 10) - 1))), boss = !!(run.boss && !run.boss.dead);
    if (!deck || deck.kind !== 'burn') { cue('burn', k, want, { boss, fade: 0.06, rate: base }); return; }
    if (boss !== deck.boss) { deck.boss = boss; if (boss) join(BOSS, 1.2); else leave(BOSS, 0.6); }
    if (base !== deck.base) { deck.base = base; speed(base); err = 0; volume(); return; }
    const off = where() - want; err += (off - err) * 0.08;
    if (pinch && ctx.currentTime > pinch) { pinch = 0; if (Math.abs(off) > 0.045) { cue('burn', k, want, { boss, rate: base }); return; } }   // время на вспышке вязло, музыка догоняет под грохот
    if (Math.abs(err) > 0.11) cue('burn', k, want, { boss, rate: base });
    else if (run.t % 30 === 0) { const r = base * (1 - clamp(err * 0.3, -0.012, 0.012)); if (Math.abs(r - deck.rate) > 0.0015) speed(r); }
  }

  function open() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C && !given) return false;
    ctx = given || new C({ latencyHint: 'interactive' }); build(); A.mode(mode, true); return true;
  }

  const A = {
    unlock() {
      if (!ctx) { if (!open()) return; }
      if (given || ctx.state === 'running') { stuck = 0; return; }
      const now = performance.now();
      if (stuck && now - stuck > 2500) { stuck = 0; ctx.close().catch(() => {}); open(); }    // после звонка iOS не всегда отдаёт старый контекст
      stuck ||= now; ctx.resume().catch(() => {});
    },
    // Мир: своя тема. Зовётся рядом с renderer.setBox, но и сама узнаёт мир по партии.
    setBox(id) {
      if (id === box) return; box = id; layers.fill(null); backN = 0; full = mode !== 'title'; orchestra(full);
      if (ctx && deck) { const kind = deck.kind; drop(0.5); if (kind !== 'burn') cue(kind, 1, 0, { fade: 0.5 }); }
    },
    event(e) { if (!ctx) return; const f = SAY[e.type]; if (f) f(e, clamp(((e.x || 180) - 180) / 230, -0.75, 0.75)); },
    tick(run) {
      last = run; if (run.box && run.box.id !== box) A.setBox(run.box.id); if (!full) { full = true; orchestra(true); }
      if (!ctx || mode !== 'burn') return;
      sync(run); wind(run); swing(run);
      for (const h of run.hazards) if (h.wait === h.wait0 - 2) { const w = WARN[h.kind]; if (w && rare(w[0], 0.12)) play(w[0], h.r < 30 && h.kind === 'frost' ? 0.2 : w[1], w[2], clamp((h.x - 180) / 230, -0.7, 0.7)); }
      if (run.candle <= 3 && run.t % 60 === 0) play('heart', run.candle <= 1 ? 0.6 : 0.32);
      if (run.t % 5 === 0) { const f = run.live, on = f && f.on, v = on ? Math.hypot(f.x - px, f.y - py) / 5 : 0; if (on) { px = f.x; py = f.y; } fire(on ? 0.035 + Math.min(5, v) * 0.018 + (f.home ? 0 : 0.012) : 0.005); }
    },
    mode(name, again) {
      if (name === mode && !again) return; const was = mode; mode = name; if (name !== 'title' && !full) { full = true; orchestra(true); } if (!ctx) return;
      if (name !== 'burn') fire(0); if (was === 'rewind' && tape) { to(tape.gain, 0, name === 'burn' ? 0.02 : 0.06); tape = null; }   // чиркнули раньше: лента обрывается
      if (name === 'title') { pass = 0; passed = 0; cue('title', 1, 0, { fade: 0.4 }); }
      else if (name === 'choose') cue('choose', 1, 0, { fade: was === 'rewind' ? 0.12 : 0.3 });
      else if (name === 'rewind') { reel(); play('ratchet', 0.55, 1.2); play('whoosh', 0.35, 0.9); }
      else if (name === 'pause') drop(0.15);
      volume();
    },
    setMusic(v) { music = clamp(v, 0, 1); volume(); }, setSfx(v) { sfx = clamp(v, 0, 1); volume(); },
    ui(name) {
      if (!ctx) return;
      if (name === 'win') { cue('end', LAYERS, 0, { fade: 0.25 }); play('clap', 0.5); } else if (name === 'lose') cue('end', 1, 0, { fade: 0.8, rate: 1 });
      else if (name === 'buy') { play('rattle', 0.8); [72, 76, 79, 84].forEach((m, i) => note(m, 0.28, 0, 0.12 + i * 0.07)); } else play(name, name === 'strike' ? 0.9 : 0.6, 0.96 + Math.random() * 0.08);
    },
    get lag() { return deck && deck.kind === 'burn' ? err : 0; },      // на сколько секунд музыка разошлась с игрой (для стенда)
    ready: () => new Promise(ok => { idle.push(ok); next(); }),
  };
  let hissing = null;
  function fire(g) { if (!hissing || hissing.context !== ctx) { if (!shots.hiss) return; hissing = ctx.createBufferSource(); hissing.buffer = shots.hiss; hissing.loop = true; hissing.connect(G.hiss); hissing.start(); } to(G.hiss.gain, g, 0.09); }
  // На заставке шкатулку по очереди подхватывают щипок и гармоника.
  setInterval(() => {
    if (!ctx || !deck || deck.kind !== 'title') return;
    const n = Math.floor(where() / LOOP_S); if (n === passed) return; passed = n; pass = n % 4; const want = [1, 2, 4, 2][pass]; deck.skip = [2];
    deck.k = want; for (let i = 0; i < 4; i++) if (heard(i)) join(i, 0.8); else leave(i, 0.8); volume(0.4);
  }, 250);
  // Телефон разрешает звук, только когда палец поднят, а не когда опущен; без этих слушателей первая петля была бы немой.
  if (!given) { for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, A.unlock, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden && ctx) ctx.suspend(); }); }
  begin();
  return A;
}
