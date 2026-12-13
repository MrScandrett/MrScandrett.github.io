/* deck.mjs — what a presentation is (pure, no DOM).
 *
 * A slide is 1280 × 720. Elements are text, rect, ellipse, line, arrow or
 * image. A colour is either '#rrggbb' or a theme word ('text', 'accent',
 * 'muted', 'bg', 'soft'), so changing the theme restyles the whole deck. */

export const W = 1280;
export const H = 720;

export const THEMES = {
  clean: { name: 'Clean', bg: '#ffffff', text: '#1d2430', accent: '#1f5fbf', muted: '#5c6676', soft: '#e6edf8', heading: 'Calibri', body: 'Calibri' },
  chalk: { name: 'Chalkboard', bg: '#21352d', text: '#f4f1e6', accent: '#ffd166', muted: '#b9c9c0', soft: '#2f4a40', heading: 'Georgia', body: 'Verdana' },
  midnight: { name: 'Midnight', bg: '#101729', text: '#eef2ff', accent: '#67d4ff', muted: '#a3aecb', soft: '#1e2944', heading: 'Arial', body: 'Arial' },
  paper: { name: 'Paper', bg: '#f8f2e4', text: '#2f2a22', accent: '#a3432b', muted: '#6f6555', soft: '#eadfc6', heading: 'Georgia', body: 'Georgia' },
  bright: { name: 'Bright', bg: '#fff6fb', text: '#2b1745', accent: '#c2185b', muted: '#6b4d83', soft: '#ffe0ef', heading: 'Verdana', body: 'Verdana' }
};

const TYPES = new Set(['text', 'rect', 'ellipse', 'line', 'arrow', 'image']);
const IMAGE = /^data:image\/(png|jpeg|gif);base64,[a-z0-9+/=\s]+$/i;

let counter = 0;
export const uid = () => `${Date.now().toString(36)}${(counter += 1).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const color = (value, theme) => (value && value[0] === '#' ? value : theme[value] || theme.text);
export const fontOf = (element, theme) => (element.role === 'title' ? theme.heading : theme.body);

export function element(type, props = {}) {
  const base = { id: uid(), type, x: 440, y: 260, w: 400, h: 200 };
  if (type === 'text') Object.assign(base, { text: '', size: 28, color: 'text', align: 'left', valign: 'top', bold: false, italic: false, underline: false, bullets: false, role: 'body' });
  if (type === 'rect' || type === 'ellipse') Object.assign(base, { fill: 'accent' });
  if (type === 'line' || type === 'arrow') Object.assign(base, { h: 40, fill: 'accent' });
  return Object.assign(base, props);
}

const title = (props) => element('text', { role: 'title', size: 44, bold: true, x: 80, y: 48, w: 1120, h: 110, valign: 'bottom', hint: 'Title: say the point', ...props });
const body = (props) => element('text', { x: 80, y: 190, w: 1120, h: 470, size: 32, bullets: true, hint: 'Short points', ...props });
const rule = () => element('rect', { x: 92, y: 166, w: 160, h: 8 });

export const LAYOUTS = {
  title: ['Title slide', () => [
    title({ x: 100, y: 170, w: 1080, h: 200, size: 64, align: 'center', hint: 'Presentation title' }),
    element('rect', { x: 540, y: 396, w: 200, h: 8 }),
    element('text', { x: 100, y: 430, w: 1080, h: 90, size: 28, color: 'muted', align: 'center', hint: 'Your name · class · date' })
  ]],
  content: ['Title and points', () => [title(), rule(), body()]],
  two: ['Two columns', () => [title(), rule(), body({ w: 540 }), body({ x: 660, w: 540 })]],
  picture: ['Points and picture', () => [title(), rule(), body({ w: 540 }),
    element('rect', { x: 660, y: 200, w: 540, h: 400, fill: 'soft' }),
    element('text', { x: 660, y: 340, w: 540, h: 120, align: 'center', valign: 'middle', size: 24, color: 'muted', hint: 'Delete this box, then add a picture' })
  ]],
  section: ['Section break', () => [
    element('rect', { x: 80, y: 250, w: 14, h: 220 }),
    title({ x: 120, y: 250, w: 1060, h: 140, size: 56, hint: 'Next part' }),
    element('text', { x: 120, y: 400, w: 1060, h: 80, color: 'muted', hint: 'One line about it' })
  ]],
  blank: ['Blank', () => []]
};

export function newSlide(layout = 'content', text = [], notes = '') {
  const elements = (LAYOUTS[layout] || LAYOUTS.content)[1]();
  const boxes = elements.filter((e) => e.type === 'text');
  text.forEach((value, i) => { if (boxes[i]) boxes[i].text = value; });
  return { id: uid(), bg: null, transition: 'none', notes, elements };
}

export const TEMPLATES = [
  { name: 'Blank deck', title: 'Untitled presentation', theme: 'clean', slides: [['title']] },
  { name: 'Class report', title: 'Class report', theme: 'clean', slides: [
    ['title', ['My topic in one sentence', 'Your name · class · date'], 'Open with a question or a surprising fact.'],
    ['content', ['Why this matters', 'Who it affects\nWhat would change\nWhat you will show today']],
    ['picture', ['The big idea', 'Say it simply\nPoint at the picture']],
    ['two', ['Compare them', 'First thing', 'Second thing']],
    ['content', ['What to remember', 'One\nTwo\nThree'], 'End on the sentence you want them to repeat.'],
    ['content', ['Sources', 'Author, title, website, date']]
  ] },
  { name: 'Science fair', title: 'Science fair project', theme: 'midnight', slides: [
    ['title', ['The question I tested', 'Your name · class · date']],
    ['content', ['Hypothesis', 'If … then … because …']],
    ['two', ['How I tested it', 'Materials', 'Steps']],
    ['picture', ['What happened', 'Biggest result\nSurprise or problem']],
    ['content', ['Conclusion', 'Was the hypothesis supported?\nWhat I would change next time']]
  ] },
  { name: 'Project pitch', title: 'Project pitch', theme: 'bright', slides: [
    ['title', ['Project name', 'The one-line pitch']],
    ['content', ['The problem', 'Who has it\nWhat they do now']],
    ['picture', ['Our idea', 'How it works']],
    ['content', ['Plan', 'This week\nThis month\nDone looks like']],
    ['section', ['Questions?', 'What should we test first?']]
  ] },
  { name: 'Story in pictures', title: 'Story', theme: 'paper', slides: [
    ['title', ['Story title', 'By …']],
    ['picture', ['Beginning', 'Who, where, what they want']],
    ['picture', ['Middle', 'What gets in the way']],
    ['picture', ['End', 'What changed']]
  ] }
];

export function fromTemplate(template) {
  return { theme: template.theme, slides: template.slides.map(([layout, text, notes]) => newSlide(layout, text, notes)) };
}

/* Rebuilds a deck from untrusted data (an opened file) field by field. */
export function cleanDeck(data) {
  const number = (v, fallback, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);
  const paint = (v, fallback) => (/^(#[0-9a-f]{6}|text|accent|muted|bg|soft)$/i.test(v) ? v : fallback);
  const slides = (Array.isArray(data?.slides) ? data.slides : []).slice(0, 200).map((slide) => ({
    id: uid(),
    bg: paint(slide?.bg, null),
    transition: slide?.transition === 'fade' ? 'fade' : 'none',
    notes: String(slide?.notes || '').slice(0, 10000),
    elements: (Array.isArray(slide?.elements) ? slide.elements : []).slice(0, 100).flatMap((e) => {
      if (!TYPES.has(e?.type) || (e.type === 'image' && !IMAGE.test(e.src))) return [];
      const out = element(e.type, { x: number(e.x, 0, -W, 2 * W), y: number(e.y, 0, -H, 2 * H), w: number(e.w, 200, 10, 2 * W), h: number(e.h, 100, 10, 2 * H) });
      if (e.type === 'text') {
        Object.assign(out, {
          text: String(e.text || '').slice(0, 5000), size: number(e.size, 28, 8, 200), color: paint(e.color, 'text'),
          align: ['left', 'center', 'right'].includes(e.align) ? e.align : 'left',
          valign: ['top', 'middle', 'bottom'].includes(e.valign) ? e.valign : 'top',
          bold: !!e.bold, italic: !!e.italic, underline: !!e.underline, bullets: !!e.bullets,
          role: e.role === 'title' ? 'title' : 'body'
        });
        if (e.hint) out.hint = String(e.hint).slice(0, 80);
      } else if (e.type === 'image') Object.assign(out, { src: e.src, alt: String(e.alt || '').slice(0, 300) });
      else out.fill = paint(e.fill, 'accent');
      return [out];
    })
  }));
  return { theme: THEMES[data?.theme] ? data.theme : 'clean', slides: slides.length ? slides : [newSlide('title')] };
}
