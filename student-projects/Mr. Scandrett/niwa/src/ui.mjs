/* ui.mjs: small pieces every station uses. */
export const $ = (id) => document.getElementById(id);
export const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== '') n.textContent = text; return n; };
export function button(text, go, { pressed, title, jp, main, disabled, cls } = {}) {
  const b = el('button', [main ? 'main' : '', cls || ''].join(' ').trim(), text); b.type = 'button'; if (jp) { const s = el('span', 'jp', jp); s.lang = 'ja'; b.append(' ', s); } if (title) b.title = title; if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed)); if (disabled) b.disabled = true;
  b.addEventListener('click', go); return b;
}
export function meter(name, value, word, bad = false) {
  const row = el('div', `meter${bad ? ' bad' : ''}`), bar = el('i'); bar.style.setProperty('--v', Math.min(1, Math.max(0, value))); const track = el('span', 'track'); track.append(bar); track.setAttribute('aria-hidden', 'true'); row.append(el('span', '', name), track, el('b', '', word)); return row;
}
let group = 0;
/* A row of choices, one on at a time. options: [[value, text, title]] */
export function choice(legend, options, value, change) {
  const f = el('fieldset', 'seg'), name = `c${++group}`; f.append(el('legend', '', legend));
  for (const [v, text, title] of options) { const l = el('label'), i = el('input'); i.type = 'radio'; i.name = name; i.checked = v === value; i.addEventListener('change', () => i.checked && change(v)); if (title) l.title = title; l.append(i, el('span', '', text)); f.append(l); }
  return f;
}
export function slider(label, { min, max, step = 1, value, unit = '' }, change) {
  const l = el('label', 'slide'), i = el('input'), out = el('output', '', `${value}${unit}`); Object.assign(i, { type: 'range', min, max, step, value }); i.setAttribute('aria-label', label); i.addEventListener('input', () => { out.textContent = `${i.value}${unit}`; change(Number(i.value)); }); l.append(el('span', '', label), out, i); l.input = i; l.set = (v) => { i.value = v; out.textContent = `${Math.round(v)}${unit}`; }; return l;
}
export function saveFile(data, name, type) { const a = el('a'), url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
