// Простой художник на обычном холсте: тот же договор, что у render.js (createRenderer). Живёт на случай, если телефон не умеет WebGL2.
import { W, H, L, NODES, EDGES, CELLS, defOf, flameAt } from './table.js';
import { matchIcon, foeIcon } from './icons.js';

const TAU = Math.PI * 2, PAL = { kitchen: ['#d8412f', '#f3e6c4', '#1f7a78'], attic: ['#d0912f', '#ecdcb8', '#2f4175'], forest: ['#47723f', '#efe3bd', '#cf3f27'], sea: ['#214a78', '#f1e7cf', '#57aeb0'], theatre: ['#c62a30', '#f4e3c3', '#3d2d70'], blizzard: ['#2e5296', '#eef0e8', '#94c5d8'] };
export function createRenderer(canvas) {
  const g = canvas.getContext('2d', { alpha: false }), icons = new Map(); let s = 1, ox = 0, oy = 0, w = 0, hh = 0, dpr = 1, top = 0, bottom = 0, box = 'kitchen', cloth = null, time = 0, bits = [], day = 0, shakeT = 0, light = null, lg = null;
  const icon = (k, make) => { let c = icons.get(k); if (!c) icons.set(k, c = make()); return c; };
  const stick = (type, size = 252) => icon('m' + type, () => matchIcon(type, defOf(type).color, size)), foe = kind => icon('f' + kind, () => foeIcon(kind, 160));
  const glow = color => icon('g' + color, () => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, color); r.addColorStop(1, color.slice(0, 7) + '00'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return c; });
  const halo = (q, x, y, r, color, a = 1) => { q.globalAlpha = Math.min(1, a); q.drawImage(glow(color), x - r, y - r, r * 2, r * 2); q.globalAlpha = 1; };

  function weave() {                                 // скатерть мира: ромбы, цветы, растр
    const [a, b, c] = PAL[box]; cloth = document.createElement('canvas'); cloth.width = w * dpr; cloth.height = hh * dpr;
    const q = cloth.getContext('2d'); q.scale(dpr, dpr); q.fillStyle = b; q.fillRect(0, 0, w, hh); q.translate(ox, oy); q.scale(s, s);
    const R = 60; for (let i = -3; i < 10; i++) for (let j = -7; j < 26; j++) { const x = i * R + (j & 1 ? R / 2 : 0), y = j * R / 2; if ((j & 1) === 0) { q.fillStyle = a; q.beginPath(); q.moveTo(x, y - R / 2); q.lineTo(x + R / 2, y); q.lineTo(x, y + R / 2); q.lineTo(x - R / 2, y); q.fill(); } q.fillStyle = j & 1 ? c : b; q.globalAlpha = 0.75; for (let k = 0; k < 8; k++) { q.beginPath(); q.ellipse(x + Math.cos(k * TAU / 8) * 6, y + Math.sin(k * TAU / 8) * 6, 4, 1.7, k * TAU / 8, 0, TAU); q.fill(); } q.globalAlpha = 1; }
    q.strokeStyle = c; q.lineWidth = 1.2; for (let i = -16; i < 26; i++) { q.beginPath(); q.moveTo(i * R - 200, -200); q.lineTo(i * R + 700, 700); q.moveTo(i * R + 200, -200); q.lineTo(i * R - 700, 700); q.stroke(); }
    q.fillStyle = '#2a1e1a18'; for (let x = -60; x < 420; x += 4) for (let y = -130; y < 700; y += 4) q.fillRect(x + (y & 4 ? 2 : 0), y, 1.3, 1.3);
  }
  function flame(q, x, y, r, k) { const f = 1 + 0.16 * Math.sin(time * 19 + x) + 0.1 * Math.sin(time * 31 + y); for (const [c, m, d] of [['#ff5a1f', 1, 0], ['#ffa62b', 0.72, 1], ['#fff3b8', 0.42, 2]]) { const R = r * m * k; q.fillStyle = c; q.beginPath(); q.moveTo(x, y - R * 2.1 * f + d); q.bezierCurveTo(x + R * 1.25, y - R * 0.6, x + R * 0.9, y + R * 0.75, x, y + R * 0.75); q.bezierCurveTo(x - R * 0.9, y + R * 0.75, x - R * 1.25, y - R * 0.6, x, y - R * 2.1 * f + d); q.fill(); } }
  function match(q, type, lvl, x, y, ang, big = 1, a = 1) { q.save(); q.globalAlpha = a; q.translate(x, y); q.rotate(ang + Math.PI / 2); q.scale(big, big); q.save(); q.shadowColor = '#0009'; q.shadowBlur = 5 * dpr; q.shadowOffsetY = 3 * dpr; q.drawImage(stick(type), -43, -41, 86, 86); q.restore(); if (lvl > 1 && type !== 'plain') for (let i = 0; i < lvl; i++) { q.fillStyle = '#2a1e1a'; q.fillRect(-5, 32 - i * 5, 10, 2.6); } q.restore(); }
  function charred(q, s0, k0, k1) { const p = NODES[s0.from], o = NODES[EDGES[s0.e].a === s0.from ? EDGES[s0.e].b : EDGES[s0.e].a], m = 0.05; const f = k => [p.x + (o.x - p.x) * (m + k * (1 - 2 * m)), p.y + (o.y - p.y) * (m + k * (1 - 2 * m))]; const [x, y] = f(k0), [X, Y] = f(k1); q.lineCap = 'round'; q.strokeStyle = '#1d1512'; q.lineWidth = 8; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo((x + X) / 2 + (Y - y) * 0.06, (y + Y) / 2 - (X - x) * 0.06, X, Y); q.stroke(); q.strokeStyle = '#4b3a33'; q.lineWidth = 2; q.stroke(); }
  const add = o => { if (bits.length < 500) bits.push({ t: 0, vx: 0, vy: 0, life: 0.6, ...o }); };
  const text = (x, y, str, size, color) => add({ kind: 'text', x, y, str, size, color, life: 0.95, vy: -46 });

  return {
    resize(a = 0, b = 0) { top = a; bottom = b; const r = canvas.getBoundingClientRect(); w = r.width; hh = r.height; dpr = Math.min(2.5, devicePixelRatio || 1); canvas.width = w * dpr; canvas.height = hh * dpr; s = Math.min((w - 16) / W, (hh - top - bottom) / H); ox = (w - W * s) / 2; oy = top + (hh - top - bottom - H * s) / 2; light = document.createElement('canvas'); light.width = Math.ceil(w / 2); light.height = Math.ceil(hh / 2); lg = light.getContext('2d'); weave(); },
    setBox(id) { if (id !== box) { box = id; if (w) weave(); } },
    toWorld: (x, y) => [(x - ox) / s, (y - oy) / s], scale: () => s, setQuality() {},
    event(e) {
      const { x, y } = e;
      if (e.type === 'light') { text(x, y - 14, '+' + e.pts, Math.min(34, 17 + e.count * 0.45), e.count > 25 ? '#fff' : e.count > 10 ? '#ffe37a' : '#ffd04f'); for (let i = 0; i < 9; i++) add({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 200, life: 0.5 }); }
      if (e.type === 'window') add({ kind: 'pane', cell: e.cell, life: 1.1 });
      if (e.type === 'flash') add({ kind: 'star', x, y, r: 46, life: 0.4 });
      if (e.type === 'boom') { add({ kind: 'star', x, y, r: e.r, life: 0.55 }); shakeT = 0.25; }
      if (e.type === 'plus' && x) text(x, y + 12, '×+' + e.n, 22, '#8ff0d8');
      if (e.type === 'dead') { text(x, y - 18, '+' + e.pts, 22, '#ff9d7a'); for (let i = 0; i < 16; i++) add({ kind: 'ink', x, y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.7) * 240, life: 0.6 }); }
      if (e.type === 'zap' || e.type === 'spark') add({ ...e, kind: e.type, life: e.type === 'zap' ? 0.25 : Math.max(0.1, e.wait / 60) });
      if (e.type === 'hiss') for (let i = 0; i < 6; i++) add({ kind: 'smoke', x: NODES[e.node].x, y: NODES[e.node].y, vx: (Math.random() - 0.5) * 40, vy: -40, life: 0.9 });
      if (e.type === 'dawn') { shakeT = 0.4; for (let i = 0; i < 120; i++) add({ kind: 'spark', x: Math.random() * W, y: H * Math.random(), vx: (Math.random() - 0.5) * 200, vy: -120 - Math.random() * 260, life: 1.2 }); }
    },
    frame(run, view, dt) {
      time += dt; day += ((run ? Math.min(1, run.light / run.goal) : 0.75) - day) * Math.min(1, dt * 5); shakeT = Math.max(0, shakeT - dt);
      const q = g, j = view.calm ? 0 : shakeT * 16; q.setTransform(dpr, 0, 0, dpr, 0, 0); q.drawImage(cloth, 0, 0, w, hh);
      const place = c => { c.translate(ox + (Math.random() - 0.5) * j, oy + (Math.random() - 0.5) * j); c.scale(s, s); };
      lg.setTransform(0.5, 0, 0, 0.5, 0, 0); lg.globalCompositeOperation = 'source-over'; const m = (a, b) => Math.round(a + (b - a) * day); lg.fillStyle = `rgb(${m(104, 255)},${m(116, 246)},${m(168, 226)})`; lg.fillRect(0, 0, w, hh); lg.globalCompositeOperation = 'lighter'; lg.save(); place(lg);
      q.save(); place(q);
      if (run) {
        for (const n of NODES) { q.fillStyle = '#2a1e1a'; q.globalAlpha = 0.5; q.beginPath(); q.arc(n.x, n.y, 3.4, 0, TAU); q.fill(); q.fillStyle = '#fff6dc'; q.globalAlpha = 0.9; q.beginPath(); q.arc(n.x, n.y, 2.1, 0, TAU); q.fill(); } q.globalAlpha = 1;
        for (const p of run.props) { if (p.node !== undefined) { const n = NODES[p.node]; q.strokeStyle = '#241a18'; q.lineWidth = 7; q.beginPath(); q.arc(n.x, n.y, 24, 0, TAU); q.stroke(); q.lineWidth = 4; q.beginPath(); q.arc(n.x, n.y, 13, 0, TAU); q.stroke(); if (p.on) { halo(q, n.x, n.y, 60, '#ff8a2acc'); halo(lg, n.x, n.y, 130, '#ffb060ff'); } } else { const c = CELLS[p.cell]; q.globalAlpha = 0.45; q.fillStyle = '#fff2a8'; q.beginPath(); q.arc(c.x, c.y, 58, 0, TAU); q.fill(); q.globalAlpha = 1; } }
        for (const i of run.wet) { const n = NODES[i]; q.fillStyle = box === 'blizzard' ? '#dff4ffdd' : '#4aa3c9cc'; q.strokeStyle = '#1b3f5c'; q.lineWidth = 2; q.beginPath(); q.ellipse(n.x, n.y, 17, 12, 0.3, 0, TAU); q.fill(); q.stroke(); }
        if (run.wind) { const a = (run.wind - 1) * Math.PI / 3; q.strokeStyle = '#ffffff66'; q.lineWidth = 2; for (let i = 0; i < 9; i++) { const k = (time * 0.35 + i / 9) % 1, x = W / 2 + Math.cos(a) * (k - 0.5) * 460 + Math.sin(a) * (i * 97 % 400 - 200), y = H / 2 + Math.sin(a) * (k - 0.5) * 460 - Math.cos(a) * (i * 97 % 400 - 200); q.globalAlpha = Math.sin(k * Math.PI); q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); q.stroke(); } q.globalAlpha = 1; }
        for (const f of run.shadows) { if (f.dead) continue; const c = CELLS[f.cell], b = 1 + 0.04 * Math.sin(time * 3 + f.uid); q.globalAlpha = 1; q.drawImage(foe(f.kind), c.x - 25 * b, c.y - 25 / b, 50 * b, 50 / b); if (f.max > 1) for (let i = 0; i < f.hp; i++) { q.fillStyle = '#fff6dc'; q.strokeStyle = '#2a1e1a'; q.lineWidth = 1.5; q.beginPath(); q.arc(c.x - (f.hp - 1) * 4 + i * 8, c.y + 25, 3, 0, TAU); q.fill(); q.stroke(); } }
        const D = view.drag;
        if (D) for (const e of EDGES) if (run.free(e.id) && Math.hypot(e.x - D.x, e.y - D.y) < 120) { q.globalAlpha = 0.4 * (1 - Math.hypot(e.x - D.x, e.y - D.y) / 120); q.strokeStyle = '#fff6dc'; q.lineWidth = 6; q.lineCap = 'round'; q.beginPath(); q.moveTo(e.x - Math.cos(e.ang) * 30, e.y - Math.sin(e.ang) * 30); q.lineTo(e.x + Math.cos(e.ang) * 30, e.y + Math.sin(e.ang) * 30); q.stroke(); q.globalAlpha = 1; }
        for (const t of run.sticks) {
          if (t.state === 'ash') { charred(q, t, 0, 1); continue; }
          if (view.hover.has(t.uid)) halo(q, t.x, t.y, 52, '#ffd04fee');
          match(q, t.type, t.lvl, t.x, t.y, t.ang);
          if (t.state === 'wait') halo(q, t.x, t.y, 44, '#bfe9ffcc');
          if (t.state === 'ember') { charred(q, t, 0, 1); halo(q, t.x, t.y, 40, '#ff6a2acc', 0.6 + 0.3 * Math.sin(time * 5)); halo(lg, t.x, t.y, 70, '#ff8040ff', 0.6); }
          if (t.state === 'burn') { charred(q, t, 0, t.k); if (t.two) charred(q, t, 1 - t.two, 1); for (const two of t.two ? [false, true] : [false]) { const [x, y] = flameAt(t, two); halo(lg, x, y, 150, '#ffc070ff'); halo(q, x, y, 48, '#ff9a3caa'); flame(q, x, y, 13, 1); } }
        }
        if (view.torch) { const T = view.torch, n = T.node === null ? T : NODES[T.node]; match(q, 'plain', 1, T.x + 6, T.y + 40, Math.PI / 2, 1, 1); halo(lg, T.x, T.y, 170, '#ffc070ff'); if (T.node !== null) { q.strokeStyle = '#fff6dc'; q.lineWidth = 3; q.beginPath(); q.arc(n.x, n.y, 15 + 2 * Math.sin(time * 9), 0, TAU); q.stroke(); } flame(q, T.x, T.y, 14 * (1 - T.age * 0.4), 1); }
        if (run.boss) { const n = NODES[run.boss.node]; halo(q, n.x, n.y, 46, '#120c1fff'); q.drawImage(foe('soot'), n.x - 34, n.y - 38, 68, 68); }
        if (D) { if (D.edge !== null) { const e = EDGES[D.edge]; match(q, D.type, D.lvl, e.x, e.y, e.ang, 1, 0.55); } match(q, D.type, D.lvl, D.x, D.y, D.edge === null ? -Math.PI / 2 : D.ang, 1.12); }
      }
      q.restore(); lg.restore();
      q.globalCompositeOperation = 'multiply'; q.drawImage(light, 0, 0, w, hh); q.globalCompositeOperation = 'source-over';
      q.save(); place(q);
      if (run && view.guide) for (const i of view.guide) { const e = EDGES[i]; q.save(); q.translate(e.x, e.y); q.rotate(e.ang); q.globalAlpha = 0.65 + 0.35 * Math.sin(time * 5); q.fillStyle = '#ffd04f99'; q.strokeStyle = '#fff6dc'; q.lineWidth = 3; q.setLineDash([7, 5]); q.beginPath(); q.roundRect(-34, -9, 68, 18, 9); q.fill(); q.stroke(); q.restore(); }
      for (const b of bits) {
        b.t += dt; const k = b.t / b.life; if (k >= 1) continue; b.x += b.vx * dt; b.y += b.vy * dt; q.globalAlpha = Math.min(1, (1 - k) * 1.8);
        if (b.kind === 'text') { q.font = `900 ${b.size * (1 + 0.5 * Math.max(0, 1 - k * 7))}px Sofia, sans-serif`; q.textAlign = 'center'; q.lineWidth = 5; q.lineJoin = 'round'; q.strokeStyle = '#2a1e1a'; q.strokeText(b.str, b.x, b.y); q.fillStyle = b.color; q.fillText(b.str, b.x, b.y); }
        else if (b.kind === 'spark' && b.x2 === undefined) { b.vy += 420 * dt; q.fillStyle = k < 0.5 ? '#ffe9a0' : '#ff8a3c'; q.fillRect(b.x - 1.6, b.y - 1.6, 3.2, 3.2); }
        else if (b.kind === 'spark') { const x = b.x + (b.x2 - b.x) * k, y = b.y + (b.y2 - b.y) * k - Math.sin(k * Math.PI) * 30; halo(q, x, y, 16, '#ffe9a0ff'); }
        else if (b.kind === 'ink') { b.vy += 500 * dt; q.fillStyle = '#1a1216'; q.beginPath(); q.arc(b.x, b.y, 4 * (1 - k), 0, TAU); q.fill(); }
        else if (b.kind === 'smoke') halo(q, b.x, b.y, 14 + 20 * k, '#ffffffff', 0.5 * (1 - k));
        else if (b.kind === 'pane') { const C = CELLS[b.cell]; q.fillStyle = '#ffd85a'; q.beginPath(); C.nodes.forEach((n, i) => { const p = NODES[n], z = 0.82, x = C.x + (p.x - C.x) * z, y = C.y + (p.y - C.y) * z; i ? q.lineTo(x, y) : q.moveTo(x, y); }); q.fill(); }
        else if (b.kind === 'star') { const n = 14, R = b.r * (0.5 + 0.6 * k); q.fillStyle = '#fff3b8'; q.strokeStyle = '#2a1e1a'; q.lineWidth = 2; q.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i & 1 ? R * 0.55 : R, a = i * Math.PI / n; q.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } q.closePath(); q.fill(); q.stroke(); }
        else if (b.kind === 'zap') { q.strokeStyle = '#d8f0ff'; q.lineWidth = 4; q.beginPath(); q.moveTo(b.x, b.y); for (let i = 1; i < 6; i++) q.lineTo(b.x + (b.x2 - b.x) * i / 6 + (Math.random() - 0.5) * 22, b.y + (b.y2 - b.y) * i / 6 + (Math.random() - 0.5) * 22); q.lineTo(b.x2, b.y2); q.stroke(); }
      }
      q.globalAlpha = 1; bits = bits.filter(b => b.t < b.life); q.restore();
    },
  };
}
