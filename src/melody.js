// Мелодии записаны как ABC: буква это нота, число за ней длина в восьмых, "Am" в кавычках аккорд,
// ; конец фразы, на котором песню можно красиво закончить.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1, Bb: -2, Eb: -3, Ab: -4, Am: 0, Em: 1, Bm: 2, 'F#m': 3, 'C#m': 4, Dm: -1, Gm: -2, Cm: -3, Fm: -4 };
const CHORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus4: [0, 5, 7] };

export function chord(name) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name), kind = m && CHORD[m[3]];
  if (!kind) throw Error('неизвестный аккорд ' + name);
  const root = (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
  return { name, root, tones: kind.map(k => root + k) };
}

// → { notes: [{ m, d, len, at, ch }], cuts: [сколько нот до конца фразы] }. Длины в восьмых, at: место в такте.
export function parse({ abc, key = 'C', bar = 8 }) {
  const n = FIFTHS[key], sig = {}, notes = [], cuts = [], bars = [];
  if (n === undefined) throw Error('неизвестная тональность ' + key);
  for (let i = 0; i < Math.abs(n); i++) sig[n > 0 ? 'FCGDAEB'[i] : 'BEADGCF'[i]] = Math.sign(n);
  let acc = {}, ch = null, at = 0, tie = false, trip = 0, dot = false, first = 0;
  const re = /"([^"]+)"|(\|)|(;)|(\(3)|(-)|([_^=]?)([A-Ga-gz])([,']*)(\d*)(\/\d*)?|(\s+)|(>)|(.)/g;
  for (const t of abc.matchAll(re)) {
    if (t[1]) ch = chord(t[1]);
    else if (t[2]) { if (at) bars.push(at); if (bars.length === 1 && at < bar) for (const x of notes) x.at += bar - at; acc = {}; at = 0; }
    else if (t[3]) cuts.push(notes.length);
    else if (t[4]) trip = 3;
    else if (t[5]) tie = true;
    else if (t[7]) {
      let d = (+t[9] || 1) / (t[10] ? +t[10].slice(1) || 2 : 1);
      if (trip) { d *= 2 / 3; trip--; } if (dot) { d /= 2; dot = false; }
      if (t[7] === 'z') { if (notes.length) notes.at(-1).d += d; at += d; continue; }
      const L = t[7].toUpperCase(), id = L + t[8] + (t[7] === L);
      if (t[6]) acc[id] = t[6] === '^' ? 1 : t[6] === '_' ? -1 : 0;
      const m = 60 + SEMI[L] + (t[7] === L ? 0 : 12) + (acc[id] ?? sig[L] ?? 0) + 12 * ([...t[8]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0));
      if (tie && notes.at(-1)?.m === m) { notes.at(-1).d += d; notes.at(-1).len += d; } else notes.push({ m, d, len: d, at, ch });
      tie = false; at += d;
    } else if (t[12]) { const p = notes.at(-1); at += p.d / 2; p.d *= 1.5; p.len *= 1.5; dot = true; }   // a>b: пунктир
    else if (t[13]) throw Error('лишний знак в песне: ' + t[13]);
  }
  if (at) bars.push(at);
  first = notes.find(x => x.ch)?.ch || chord('C');
  for (const x of notes) x.ch = x.ch || first;
  if (cuts.at(-1) !== notes.length) cuts.push(notes.length);
  return { notes, cuts, bars };
}

// Кусок песни примерно на want нот: кончается на конце фразы, короткая песня идёт по кругу.
export function piece(song, want) {
  const { notes, cuts } = parse(song), N = notes.length, ends = [];
  for (let k = 0; k * N <= want; k++) ends.push(...cuts.map(c => c + N * k));
  const end = ends.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a);
  return Array.from({ length: end }, (_, i) => notes[i % N]);
}
