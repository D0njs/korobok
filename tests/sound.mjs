// Звук в числах: громкость, перегруз, слышна ли мелодия поверх оркестра и взрывов, чистый ли строй.
// node tests/sound.mjs порт песня,песня | node tests/sound.mjs порт voices
import { open } from './play.mjs';
const g = await open(390, 844, +process.argv[2] || 8271), what = process.argv[3] || 'jingle,elise';
const out = await g.page.evaluate(async what => {
  const { Sound } = await import('/src/sound.js'), { SONGS } = await import('/src/songs.js'), { piece } = await import('/src/melody.js'), { VOICES, NOISES, hz } = await import('/src/synth.js');
  const SR = 44100, db = x => +(10 * Math.log10(Math.max(x, 1e-12))).toFixed(1), KINDS = ['lamp', 'fish', 'lamp', 'crane', 'lamp', 'rabbit', 'jelly', 'lamp', 'star', 'hedgehog', 'lamp', 'bee', 'cat', 'lamp', 'doll', 'whale', 'lamp', 'dragon'];
  // Взвешивание по слуху: низ убран, верх чуть поднят, как в правилах измерения громкости.
  const weigh = async b => { const c = new OfflineAudioContext(2, b.length, SR), s = c.createBufferSource(), a = c.createBiquadFilter(), h = c.createBiquadFilter(); s.buffer = b; a.type = 'highshelf'; a.frequency.value = 1500; a.gain.value = 4; h.type = 'highpass'; h.frequency.value = 38; s.connect(a); a.connect(h); h.connect(c.destination); s.start(); return c.startRendering(); };
  const power = (b, t0, t1) => { let p = 0; const a = Math.max(0, t0 * SR | 0), z = Math.min(b.length, t1 * SR | 0); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = a; i < z; i++) p += d[i] * d[i]; } return p / Math.max(1, z - a); };
  if (what === 'voices') {   // громкость и строй каждого голоса по отдельности
    const res = []; for (const name in VOICES) { const m = name === 'bass' ? 48 : 72, o = VOICES[name](SR, hz(m)), b = new AudioBuffer({ length: Math.max(o.length, SR), numberOfChannels: 1, sampleRate: SR }); b.copyToChannel(o, 0); const w = await weigh(b); let best = 0, at = 0, peak = 0; for (const x of o) peak = Math.max(peak, Math.abs(x));
      for (let c = -60; c <= 60; c += 2) { const f = hz(m) * 2 ** (c / 1200) / (name === 'whale' ? 2 : 1); let q = 0; for (const k of [1, 2]) { let re = 0, im = 0; for (let i = SR * .05 | 0; i < Math.min(o.length, SR * .45); i++) { re += o[i] * Math.cos(6.28318531 * f * k * i / SR); im += o[i] * Math.sin(6.28318531 * f * k * i / SR); } q += re * re + im * im; } if (q > best) { best = q; at = c; } }
      res.push(`${name.padEnd(9)} громкость ${db(power(w, 0, .3) * 2)} пик ${peak.toFixed(2)} строй ${at} центов`); }
    for (const name in NOISES) { const o = NOISES[name](SR), b = new AudioBuffer({ length: Math.max(o.length, SR), numberOfChannels: 1, sampleRate: SR }); b.copyToChannel(o, 0); let peak = 0; for (const x of o) peak = Math.max(peak, Math.abs(x)); res.push(`${name.padEnd(9)} громкость ${db(power(await weigh(b), 0, .3) * 2)} пик ${peak.toFixed(2)}`); }
    return res;
  }
  const res = [];
  for (const id of what.split(',')) {
    const song = SONGS[id], notes = piece(song, 60), e8 = 30 / song.bpm, secs = 16, stems = {}, marks = [];
    for (const stem of ['mix', 'melody', 'band', 'boom']) {
      const ctx = new OfflineAudioContext(2, SR * secs, SR), old = window.AudioContext; ctx.resume = () => Promise.resolve(); window.AudioContext = function () { return ctx; }; const s = new Sound(); s.wake(); window.AudioContext = old;
      let inside = false; const fx = s.fx.bind(s), voice = s.voice.bind(s), band = s.band.bind(s); s.band = (...a) => { inside = true; band(...a); inside = false; };
      s.fx = (n, o) => { if (stem === 'mix' || stem === 'boom' && n.startsWith('boom') || stem === 'band' && inside) fx(n, o); }; s.voice = (...a) => { if (stem === 'mix' || stem === 'melody' && !inside || stem === 'band' && inside) voice(...a); };
      let t = .1, chain = 0, k = 0; const sky = { t: 0, e8, bar: song.bar }, pop = (at, note, fill) => s.pop({ at, note, fill, chain: ++chain, o: { kind: KINDS[k % KINDS.length], id: k++ } }, sky, 0);
      for (const n of notes) { if (t > secs - 2.5) break; pop(t, n, false); if (stem === 'mix') marks.push({ t: t + .035, chain, d: n.d * e8 }); for (let q = 1; q < n.d; q++) if (q % 2 === 0) pop(t + q * e8, n, true); t += n.d * e8; }
      if (stem === 'mix') { const f = s.finale; f.call(s, notes[0], secs - 2.4); }
      const b = await ctx.startRendering(); if (stem === 'mix') { let peak = 0, over = 0; for (let c = 0; c < 2; c++) for (const x of b.getChannelData(c)) { const v = Math.abs(x); peak = Math.max(peak, v); if (v >= 1) over++; } stems.peak = peak; stems.over = over; } stems[stem] = await weigh(b);
    }
    const loud = []; for (let q = 0; q < secs - 3; q += .4) loud.push(power(stems.mix, q, q + .4)); const mean = loud.filter(p => p > 1e-7).reduce((p, q) => p + q, 0) / loud.length;
    const rel = other => { const r = marks.map(m => db(power(stems.melody, m.t, m.t + Math.min(.25, m.d))) - db(power(stems[other], m.t, m.t + Math.min(.25, m.d)))).sort((a, b) => a - b); return `${r[r.length * .1 | 0].toFixed(0)}/${r[r.length / 2 | 0].toFixed(0)}`; };
    const part = (a, b) => db(power(stems.mix, a, b));
    res.push(`${id.padEnd(9)} громкость ${(db(mean) - .7).toFixed(1)} начало ${part(0, 4)} конец ${part(10, 13)} финал ${part(secs - 2.4, secs - .4)} пик ${stems.peak.toFixed(2)} перегруз ${stems.over} | мелодия над оркестром (худшие 10%/середина) ${rel('band')} дБ, над взрывами ${rel('boom')} дБ`);
  }
  return res;
}, what);
console.log(out.join('\n')); if (g.errors.length) console.log('ошибки', g.errors); await g.close();
