// Оркестр. Нота мелодии звучит голосом того зверя, который взорвался; чем длиннее цепь, тем больше музыкантов.
import { NOISES, echo, synth } from './synth.js';

const HIGH = { lamp: 0, gold: 12, fish: 0, crane: 0, rabbit: 0, jelly: 0, star: 0, hedgehog: 0, bee: 0, cat: -12, doll: 0, whale: 0, dragon: -12 };
// Выровнено по слуху: tests/sound.mjs voices.
const LOUD = { lamp: .58, gold: .72, fish: .58, crane: .55, rabbit: .8, jelly: .56, star: .72, hedgehog: 1, bee: .5, cat: .46, doll: .66, whale: .46, dragon: .32 };

// На этих взрывах цепи вступают: контрабас, гитара, барабаны, скрипки, трубы, весь оркестр.
export const BAND = [3, 7, 12, 18, 25, 35];

export class Sound {
  constructor() { this.bufs = {}; this.off = null; this.music = 1; this.sfx = 1; this.level = 0; this.live = null; }
  // Звук на телефоне можно включить только из касания.
  wake() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* старый Safari */ }
      const c = this.ctx = new A({ latencyHint: 'interactive' }), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
      const out = c.createDynamicsCompressor(); out.threshold.value = -13; out.ratio.value = 5; out.attack.value = .003; out.release.value = .2;
      // Последний сторож: тихое не трогает, громкое мягко прижимает, хрипа не бывает.
      const end = g(.5), cap = c.createWaveShaper(); cap.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return a < .6 ? x : Math.sign(x) * (.6 + .36 * Math.tanh((a - .6) / .36)); }); out.connect(end); end.connect(cap); cap.connect(c.destination);
      this.dry = { music: g(.8 * this.music), sfx: g(.8 * this.sfx) }; this.wet = g(.34); const rev = c.createConvolver(), ir = echo(c.sampleRate), b = c.createBuffer(2, ir[0].length, c.sampleRate); ir.forEach((d, i) => b.copyToChannel(d, i)); rev.buffer = b;
      for (const k of ['music', 'sfx']) { this.dry[k].connect(out); this.dry[k].connect(this.wet); } this.wet.connect(rev); rev.connect(out);
    }
    if (this.ctx.state !== 'running') this.ctx.resume?.();
  }
  volume(music, sfx) { this.music = music; this.sfx = sfx; if (this.dry) { this.dry.music.gain.value = .8 * music; this.dry.sfx.gain.value = .8 * sfx; } }
  sleep(on) { if (this.ctx) on ? this.ctx.suspend?.() : this.ctx.resume?.(); }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  // Готовый звук. Если помощник ещё не успел, считаем сами.
  buffer(key) { return this.bufs[key] || this.keep(key, synth(key, this.ctx.sampleRate)); }
  keep(key, d) { const b = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate); b.copyToChannel(d, 0); if (key === 'waves') this.play(b, this.now, { gain: .05, bus: 'sfx' }).loop = true; return this.bufs[key] = b; }
  play(b, when, { rate = 1, gain = 1, pan = 0, bus = 'music', stop } = {}) {
    if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.dry[bus]); } else g.connect(this.dry[bus]);
    s.start(Math.max(when, c.currentTime)); if (stop) { g.gain.setValueAtTime(gain, stop); g.gain.exponentialRampToValueAtTime(.001, stop + .12); s.stop(stop + .14); }
    return s;
  }
  // Голос на нужной высоте: образцы сняты через каждые шесть полутонов, между ними скорость.
  voice(name, m, when, gain = 1, pan = 0, stop) { if (!this.ctx) return; const base = Math.round(m / 6) * 6; return this.play(this.buffer(name + ':' + base), when, { rate: 2 ** ((m - base) / 12), gain, pan, stop }); }
  // Звуки готовятся заранее, по одному и в отдельном потоке, чтобы в цепи ничего не дёрнулось.
  prep(kinds, notes) {
    const ms = notes.map(n => n.m), lo = Math.min(...ms), hi = Math.max(...ms), todo = new Set(Object.keys(NOISES)), put = (v, a, b) => { for (let m = Math.round(a / 6) * 6; m <= Math.round(b / 6) * 6; m += 6) todo.add(v + ':' + m); };
    for (const k of new Set(kinds)) put(k, Math.min(lo, 72) + (HIGH[k] || 0), Math.max(hi, 84) + (HIGH[k] || 0));
    put('bass', 36, 60); put('pluck', 60, 72); put('strings', Math.min(60, lo), hi); put('brass', lo - 12, hi - 12); put('star', 60, hi + 12); put('lamp', 60, 100); this.todo = [...todo];
    if (!this.busy) this.next();
  }
  next() {
    let k; do k = this.todo.shift(); while (k && this.bufs[k]); this.busy = !!k; if (!k) return;
    if (!this.ctx) { this.todo.unshift(k); setTimeout(() => this.next(), 250); return; }
    if (this.help === undefined) try {
      this.help = new Worker(new URL('helper.js', import.meta.url), { type: 'module' }); this.help.onmessage = ({ data }) => { this.job = null; this.keep(...data); this.next(); };
      this.help.onerror = () => { this.help = null; if (this.job) this.todo.unshift(this.job); this.next(); };   // старый браузер: считаем сами
    } catch { this.help = null; }
    if (this.help) this.help.postMessage([this.job = k, this.ctx.sampleRate]); else { this.buffer(k); setTimeout(() => this.next(), 12); }
  }
  fx(name, { when = this.now, gain = 1, rate = 1, pan = 0 } = {}) { if (this.ctx) this.play(this.buffer(name), when, { gain, rate, pan, bus: 'sfx' }); }

  // Часы неба и часы звука идут порознь. Сглаженная разница держит ритм ровным.
  time(at, skyT) { const raw = this.now - skyT; this.off = this.off === null || Math.abs(raw - this.off) > .05 ? raw : this.off + (raw - this.off) * .08; return at + this.off + .035; }

  pop(e, sky, pan) {
    if (!this.ctx) return; const when = this.time(e.at, sky.t), k = e.o.kind, n = e.note, e8 = sky.e8, c = e.chain;
    this.fx(k === 'whale' ? 'boom2' : 'boom' + (e.o.id % 2), { when, gain: (k === 'whale' ? .8 : .3) * (e.fill ? .7 : 1), rate: .85 + (e.o.id * 7 % 10) / 28, pan });
    if (e.fill) { const t = n.ch.tones; this.voice(k, 72 + t[e.o.id % t.length] % 12 + (e.o.id % 3 === 0 ? 12 : 0) + (HIGH[k] || 0), when, LOUD[k] * .42, pan); return; }
    this.voice(k, n.m + (HIGH[k] || 0), when, LOUD[k], pan * .6);
    this.level = BAND.filter(k => c >= k).length; this.band(n, when, e8, this.level, sky.bar || 8, .72);
  }
  // Сопровождение внутри одной ноты. Оборвалась цепь: оркестр замолкает сам.
  band(n, when, e8, lv, bar, vol = 1) {
    if (lv > 3) this.voice('strings', n.m, when, .3 * vol, -.3, when + n.len * e8); if (lv > 4) this.voice('brass', n.m - 12, when, .26 * vol, .3, when + Math.min(n.len, 3) * e8); if (lv > 5) this.voice('star', n.m + 12, when, .2 * vol, .1);
    const from = Math.ceil(n.at - 1e-6), to = n.at + n.d - 1e-6, r = n.ch.root, bass = (36 + r) + (r < 4 ? 12 : 0), tones = n.ch.tones.map(t => 60 + t % 12);
    for (let p = from; p < to; p++) {
      const t = when + (p - n.at) * e8, q = p % bar, half = bar === 8 ? 4 : bar;
      if (q % 2 === 0) {
        if (q % half === 0) { if (lv > 0) this.voice('bass', bass + (q ? 7 : 0), t, .52 * vol); if (lv > 2) this.fx('kick', { when: t, gain: .34 * vol }); if (lv > 5 && q === 0) this.fx('timp', { when: t, gain: .5 * vol }); if (lv > 3 && q === 0) for (const m of tones) this.voice('strings', m, t, .11 * vol, .2, t + bar * e8 * .9); }
        else { if (lv > 1) for (const m of tones) this.voice('pluck', m, t, .17 * vol, -.15); if (lv > 2) this.fx('clap', { when: t, gain: .16 * vol }); }
      } else if (lv > 2) this.fx('hat', { when: t, gain: .12 * vol });
    }
  }
  // Последний аккорд песни: взбег, тарелка, литавры, овация.
  finale(note, when = this.now + .05) {
    if (!this.ctx) return; const t = note.ch.tones.slice(0, 3); for (let i = 0; i < 13; i++) this.voice(i % 2 ? 'star' : 'lamp', 60 + t[i % 3] % 12 + 12 * (i / 3 | 0) - (i > 11 ? 12 : 0), when + i * .055, .3);
    for (const m of t) { this.voice('strings', 60 + m % 12, when, .3, -.2); this.voice('brass', 48 + m % 12, when, .3, .2); } this.voice('bass', 36 + note.ch.root, when, .7); this.fx('crash', { when, gain: .5 }); this.fx('timp', { when, gain: .8 }); this.fx('cheer', { when: when + .25, gain: .8 });
  }
  // Песня целиком, сама по себе: за экранами выбора и на заставке.
  tune(notes, bpm, { level = 2, vol = .5, voice = 'lamp', loop = true, bar = 8, delay = .2 } = {}) {
    this.hush(); if (!this.ctx || !notes) return; const e8 = 30 / bpm; let i = 0, t = this.now + delay;
    const run = () => { while (t < this.now + .35) { if (i === notes.length) { if (!loop) return this.hush(); i = 0; t += e8 * bar; } const n = notes[i++]; this.voice(voice, n.m, t, LOUD[voice] * vol); this.band(n, t, e8, level, bar, vol * .8); t += n.d * e8; } };
    this.live = setInterval(run, 90); run();
  }
  hush() { clearInterval(this.live); this.live = null; }
}
