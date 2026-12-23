/* sanitize.mjs — rebuilds HTML from an allow list. Everything that reaches the
 * Writer page from outside (paste, an opened .html or .docx, a saved copy from
 * another computer) goes through here first. */

const TAGS = new Set(['P', 'DIV', 'BR', 'H1', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE', 'SUB', 'SUP',
  'SPAN', 'FONT', 'A', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'IMG', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'HR']);
/* Removed with everything inside them; any other unknown tag keeps its text. */
const DROP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH',
  'HEAD', 'TITLE', 'META', 'LINK', 'FORM', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'VIDEO', 'AUDIO']);
const STYLES = ['text-align', 'color', 'background-color', 'font-family', 'font-size', 'font-weight',
  'font-style', 'text-decoration', 'margin-left'];
const CLASSES = new Set(['of-title', 'of-subtitle']);
const IMAGE = /^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i;
const LINK = /^(https?:\/\/|mailto:)/i;

export function cleanHtml(html, win = globalThis) {
  const source = new win.DOMParser().parseFromString(String(html || ''), 'text/html');
  const out = source.implementation.createHTMLDocument('');

  const copy = (node, parent) => {
    if (node.nodeType === 3) { parent.append(out.createTextNode(node.nodeValue)); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toUpperCase();
    if (DROP.has(tag)) return;
    const src = tag === 'IMG' ? node.getAttribute('src') || '' : '';
    if (tag === 'IMG' && !IMAGE.test(src)) return;
    let target = parent;
    if (TAGS.has(tag)) {
      target = out.createElement(tag.toLowerCase());
      if (tag === 'IMG') {
        target.setAttribute('src', src);
        target.setAttribute('alt', node.getAttribute('alt') || '');
        const width = parseInt(node.getAttribute('width'), 10);
        if (width > 0) target.setAttribute('width', String(Math.min(width, 624)));
      }
      if (tag === 'A' && LINK.test(node.getAttribute('href') || '')) target.setAttribute('href', node.getAttribute('href'));
      if (tag === 'HR' && node.hasAttribute('data-page-break')) target.setAttribute('data-page-break', '');
      if (tag === 'TD' || tag === 'TH') {
        for (const name of ['colspan', 'rowspan']) {
          const span = parseInt(node.getAttribute(name), 10);
          if (span > 1 && span < 50) target.setAttribute(name, String(span));
        }
      }
      if (tag === 'FONT') {
        for (const name of ['color', 'face', 'size']) {
          const value = node.getAttribute(name);
          if (value && /^[#\w\s,'"-]+$/.test(value)) target.setAttribute(name, value);
        }
      }
      for (const name of (node.getAttribute('class') || '').split(/\s+/)) if (CLASSES.has(name)) target.classList.add(name);
      for (const prop of STYLES) {
        const value = node.style?.getPropertyValue(prop);
        if (value && !/url\(|expression|var\(/i.test(value)) target.style.setProperty(prop, value);
      }
      parent.append(target);
    }
    for (const child of node.childNodes) copy(child, target);
  };

  for (const child of source.body.childNodes) copy(child, out.body);
  return out.body.innerHTML;
}
