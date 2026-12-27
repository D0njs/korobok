// Мелкие помощники для экранов.
// Касание кнопки. Телефон иногда не присылает click после взмахов, поэтому слушаем и сам палец.
export function tap(e, f) {
  e.addEventListener('click', f);
  e.addEventListener('touchend', ev => { ev.preventDefault(); const t = ev.changedTouches[0]; if (e.contains(document.elementFromPoint(t.clientX, t.clientY))) f(ev); });
}
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  if (props instanceof Node || Array.isArray(props) || typeof props === 'string') { kids.unshift(props); props = null; }   // свойства можно не писать
  for (const k in props || {}) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'onclick') tap(e, v);
    else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]);
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
