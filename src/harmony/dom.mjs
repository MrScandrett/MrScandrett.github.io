/* Small page helpers shared by the harmony lesson's tools. */
import { CATALOG, suffixText } from './theory.mjs';

export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'data') Object.assign(node.dataset, value);
    else if (key.startsWith('aria-') || key === 'role') node.setAttribute(key, value);
    else node[key] = value;
  }
  node.append(...children.filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
// The chord-type menu for a level, in families. A typed chord the menu doesn't list gets an entry of its own.
export function fillQualities(select, level, q) {
  const list = CATALOG.filter(e => e.level <= level), families = [...new Set(list.map(e => e.family))];
  select.replaceChildren(...families.map(label => {
    const group = el('optgroup', { label });
    group.append(...list.filter(e => e.family === label).map(e => new Option(e.title + (e.suffix ? ' · ' + e.suffix : ''), e.q)));
    return group;
  }));
  pick(select, q, suffixText(q));
}
export function pick(select, value, label) {
  if (![...select.options].some(o => o.value === value)) select.add(new Option(label, value));
  select.value = value;
}
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs, parent, text) {
  const node = document.createElementNS(NS, tag);
  for (const key in attrs) node.setAttribute(key, attrs[key]);
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}
