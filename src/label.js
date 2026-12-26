// ЗАГОТОВКА этикетки. o: { box, title, sub, n, paths:[{color, path, len}], score, stars, locked }
export function drawLabel(ctx, x, y, w, h, o = {}) {
  ctx.save();
  ctx.fillStyle = '#e9d9b0'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8c2f1b'; ctx.lineWidth = w * 0.03; ctx.strokeRect(x + w * 0.04, y + w * 0.04, w * 0.92, h - w * 0.08);
  ctx.fillStyle = '#8c2f1b'; ctx.textAlign = 'center'; ctx.font = `bold ${w * 0.1}px serif`;
  ctx.fillText(o.title || '', x + w / 2, y + h * 0.86, w * 0.84);
  for (const p of o.paths || []) {
    ctx.strokeStyle = p.color; ctx.lineWidth = w * 0.008; ctx.beginPath();
    for (let i = 0; i < p.len; i += 4) ctx.lineTo(x + p.path[i * 2] / 360 * w, y + p.path[i * 2 + 1] / 600 * h);
    ctx.stroke();
  }
  ctx.restore();
}
export function drawIcon(ctx, size) {
  ctx.fillStyle = '#8c2f1b'; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.25, 0, 7); ctx.fill();
}
