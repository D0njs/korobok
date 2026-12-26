// Что партия меняет в сохранении. Без экрана, поэтому проверяется тестом.
import { GOALS, summary, addTotals, newGoals, makeOrder, orderGain, starsOf, sparksOf } from './goals.js';
import { MATCHES } from './matches.js';
import { BOXES } from './boxes.js';
import { packPath } from './save.js';

const ALBUM = 24;
const dayBefore = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 1); return [x.getFullYear(), String(x.getMonth() + 1).padStart(2, '0'), String(x.getDate()).padStart(2, '0')].join('-'); };

const won = (save, box) => Object.values(save.best[box] || {}).some(r => r.stars > 0);

export function finish(save, run, opt, date) {
  const s = summary(run);
  s.daily = opt.daily || null;
  s.stars = run.phase === 'won' ? starsOf(run) : 0;
  const out = { s, sparks: sparksOf(s), record: false, goals: [], orders: [], opened: [], bonus: 0 };
  const before = Math.min(...MATCHES.filter(m => !save.matches.includes(m.id)).map(m => m.cost), Infinity);
  const afford = save.sparks >= before;

  if (opt.daily) {
    const d = save.daily;
    if (d.last !== opt.daily) { d.streak = d.last === dayBefore(opt.daily) ? d.streak + 1 : 1; d.last = opt.daily; out.bonus = Math.min(100, 20 + d.streak * 10); }
    if (d.date !== opt.daily) { d.date = opt.daily; d.score = 0; }
    if (s.score > d.score) { out.record = d.score > 0; d.score = s.score; }
  } else if (run.endless) {
    const b = save.endless[s.box] || 0;
    if (s.score > b) { out.record = b > 0; save.endless[s.box] = s.score; }
  } else if (s.stars > 0) {
    const box = save.best[s.box] || (save.best[s.box] = {}), rec = box[s.heat];
    out.first = !Object.keys(box).length;
    if (rec && s.score > rec.score) out.record = true;
    box[s.heat] = { stars: Math.max(s.stars, rec ? rec.stars : 0), score: Math.max(s.score, rec ? rec.score : 0) };
    if (!rec && save.heat[s.box] === s.heat) delete save.heat[s.box];   // новая ступень открыта: предложим её
  }

  save.totals = addTotals(save.totals, s);
  for (const id of newGoals(save.totals, s, save.goals)) {
    const g = GOALS.find(x => x.id === id);
    save.goals.push(id); out.goals.push(id); out.bonus += g.reward;
  }
  save.orders = save.orders.map(o => {
    o.got += orderGain(o, s);
    if (o.got < o.need) return o;
    out.orders.push(o); out.bonus += o.reward;
    return makeOrder(save.nextOrder++, { matches: save.matches, boxes: BOXES.filter((b, i) => i === 0 || won(save, BOXES[i - 1].id)).map(b => b.id) });
  });
  save.sparks += out.sparks + out.bonus;
  out.canBuy = !afford && save.sparks >= before;

  save.album.unshift({ box: s.box, heat: s.heat, score: s.score, stars: s.stars, date, paths: (run.photo || []).map(f => ({ c: MATCHES.find(m => m.id === f.type).color, p: packPath(f) })) });
  save.album.length = Math.min(save.album.length, ALBUM);
  return out;
}
