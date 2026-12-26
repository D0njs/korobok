// ЗАГОТОВКА значков: matchIcon(id, color, size) и foeIcon(kind, size) отдают canvas.
function make(size) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }
export function matchIcon(id, color, size = 96) {
  const c = make(size), g = c.getContext('2d');
  g.fillStyle = '#d9b987'; g.fillRect(size * 0.46, size * 0.3, size * 0.08, size * 0.62);
  g.fillStyle = color || '#ffb347'; g.beginPath(); g.arc(size / 2, size * 0.24, size * 0.13, 0, 7); g.fill();
  return c;
}
export function foeIcon(kind, size = 96) {
  const c = make(size), g = c.getContext('2d');
  g.fillStyle = '#17120f'; g.beginPath(); g.arc(size / 2, size / 2, size * 0.36, 0, 7); g.fill();
  g.fillStyle = '#ffe9a8'; for (const d of [-1, 1]) { g.beginPath(); g.arc(size * (0.5 + d * 0.13), size * 0.45, size * 0.06, 0, 7); g.fill(); }
  return c;
}
