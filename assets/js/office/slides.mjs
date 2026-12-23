import { tutor } from './tutor.mjs';
/* slides.mjs — OfficeOS Slides: build a deck, present it, and take it with you
 * as PowerPoint. */

import { getFile, putFile, listFiles, newId } from './store.mjs';
import { $, el, safeName, download, zipBlob, unzip, loadPicture, autosave, showFiles, printWork } from './ui.mjs';
import { W, H, THEMES, LAYOUTS, TEMPLATES, color, fontOf, element, newSlide, fromTemplate, cleanDeck, uid } from './deck.mjs';
import { pptxParts, deckFromPptx } from './pptx.mjs';

const LAST = 'classroomos:office:last-deck';
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

const app = $('#slides');
const stage = $('#stage');
const frame = $('#frame');
const desk = $('#desk');
const film = $('#film');
const title = $('#deckTitle');
const notes = $('#notes');
const show = $('#show');

let file = null;
let deck = null;
let at = 0;
let selected = null;
let editing = null;
let showing = 0;
let history = [];
let future = [];

const slide = () => deck.slides[at];
const theme = () => THEMES[deck.theme];
const picked = () => slide().elements.find((e) => e.id === selected);

const saver = autosave(async () => {
  if (!file) return;
  file.title = title.value.trim();
  file.data = deck;
  file.updated = Date.now();
  await putFile(file);
  localStorage.setItem(LAST, file.id);
}, $('#status'));

/* ── Drawing a slide (editor, thumbnails, show and print all use this) ── */

function drawElement(e, look, editable) {
  const box = el('div', { className: 'of-el' });
  box.dataset.id = e.id;
  Object.assign(box.style, { left: `${e.x}px`, top: `${e.y}px`, width: `${e.w}px`, height: `${e.h}px` });
  if (e.type === 'text') {
    const text = el('div', { className: 'of-text' });
    Object.assign(text.style, {
      fontSize: `${e.size}px`, color: color(e.color, look), textAlign: e.align,
      fontWeight: e.bold ? '700' : '400', fontStyle: e.italic ? 'italic' : 'normal', textDecoration: e.underline ? 'underline' : 'none',
      justifyContent: { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[e.valign]
    });
    /* The site's font rule reads this variable, on the box and its bullets. */
    text.style.setProperty('--font-sans', `${fontOf(e, look)}, sans-serif`);
    text.style.fontFamily = 'var(--font-sans)';
    if (e.bullets && e.text) text.append(el('ul', {}, ...e.text.split('\n').filter((line) => line.trim()).map((line) => el('li', { textContent: line }))));
    else text.textContent = e.text;
    if (editable && e.hint) text.dataset.placeholder = e.hint;
    box.append(text);
  } else if (e.type === 'image') {
    box.append(el('img', { src: e.src, alt: e.alt || '', draggable: false }));
  } else if (e.type === 'line' || e.type === 'arrow') {
    const paint = color(e.fill, look);
    const mid = e.h / 2;
    const head = e.type === 'arrow' ? `<path d="M${e.w} ${mid}l-22 -13v26z" fill="${paint}"/>` : '';
    box.innerHTML = `<svg viewBox="0 0 ${e.w} ${e.h}" aria-hidden="true"><path d="M0 ${mid}H${e.type === 'arrow' ? e.w - 18 : e.w}" stroke="${paint}" stroke-width="6"/>${head}</svg>`;
  } else {
    box.style.background = color(e.fill, look);
    if (e.type === 'ellipse') box.style.borderRadius = '50%';
  }
  return box;
}

function paint(target, source, look, editable = false) {
  target.style.background = color(source.bg || 'bg', look);
  target.style.color = look.text;
  target.replaceChildren(...source.elements
    /* Empty prompt boxes are for the author; the audience never sees them. */
    .map((e) => drawElement(e, look, editable)));
}

function slideNode(source, width) {
  const holder = el('div', { className: 'of-frame' });
  holder.style.width = `${width}px`;
  holder.style.height = `${width * H / W}px`;
  holder.style.overflow = 'hidden';
  const node = el('div', { className: 'of-slide' });
  node.style.transform = `scale(${width / W})`;
  paint(node, source, theme());
  holder.append(node);
  return holder;
}

const scale = () => frame.getBoundingClientRect().width / W;

function fit() {
  const css = getComputedStyle(desk);
  const availableWidth = desk.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const availableHeight = desk.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
  const width = Math.max(1, Math.min(availableWidth, availableHeight * W / H));
  // Compensate for the stage transform so the resize grip remains tappable.
  stage.style.setProperty('--handle-scale', Math.max(1, 32 * W / (22 * width)));
  frame.style.width = `${width}px`;
  frame.style.height = `${width * H / W}px`;
  stage.style.transform = `scale(${width / W})`;
}

function render() {
  editing = null;
  paint(stage, slide(), theme(), true);
  for (const box of stage.children) {
    const e = slide().elements.find((item) => item.id === box.dataset.id);
    box.tabIndex = 0;
    box.setAttribute('aria-label', e.type === 'text' ? `Text: ${e.text || e.hint || 'empty'}` : e.type === 'image' ? `Picture: ${e.alt || 'no description'}` : e.type);
  }
  select(picked() ? selected : null);
  renderFilm();
  notes.value = slide().notes;
  $('#theme').value = deck.theme;
  $('#transition').value = slide().transition;
  $('#background').value = color(slide().bg || 'bg', theme());
  $('#undo').disabled = !history.length;
  $('#redo').disabled = !future.length;
}

// The filmstrip switches axes on rotation. Resize previews without losing focus.
const thumbnailSizes = new ResizeObserver(entries => {
  for (const { target } of entries) {
    const holder = target.firstElementChild;
    const width = target.clientWidth;
    if (!holder || !width) continue;
    holder.style.width = width + 'px';
    holder.style.height = width * H / W + 'px';
    holder.firstElementChild.style.transform = 'scale(' + width / W + ')';
  }
});

function renderFilm() {
  thumbnailSizes.disconnect();
  film.replaceChildren(...deck.slides.map((source, i) => {
    const button = el('button', { type: 'button', className: 'of-thumb', draggable: true });
    button.setAttribute('aria-label', `Slide ${i + 1}: ${source.elements.find((e) => e.type === 'text' && e.text)?.text.split('\n')[0] || 'untitled'}`);
    if (i === at) button.setAttribute('aria-current', 'true');
    button.setAttribute('data-night-keep', '');
    button.onclick = () => { go(i); };
    button.ondragstart = (event) => event.dataTransfer.setData('text/of-slide', String(i));
    button.ondragover = (event) => event.preventDefault();
    button.ondrop = (event) => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData('text/of-slide') || NaN);
      if (Number.isInteger(from)) moveSlide(from, i);
    };
    return el('li', {}, el('span', { textContent: String(i + 1) }), button);
  }));
  /* Thumbnails are sized once their buttons have a width. */
  [...film.querySelectorAll('.of-thumb')].forEach((button, i) => {
    const mini = slideNode(deck.slides[i], button.clientWidth || 130);
    mini.style.boxShadow = 'none';
    mini.style.pointerEvents = 'none';
    button.append(mini);
    thumbnailSizes.observe(button);
  });
}

function select(id) {
  selected = id;
  for (const box of stage.children) {
    const on = box.dataset.id === id;
    box.classList.toggle('of-selected', on);
    box.querySelector('.of-handle')?.remove();
    if (on) box.append(el('span', { className: 'of-handle' }));
  }
  const e = picked();
  $('#elementBar').hidden = !e;
  if (!e) return;
  const kind = e.type === 'text' ? 'text' : e.type === 'image' ? 'picture' : 'shape';
  for (const group of app.querySelectorAll('[data-for]')) group.style.display = group.dataset.for === kind ? 'contents' : 'none';
  if (kind === 'text') {
    const size = $('#size');
    if (![...size.options].some((o) => Number(o.value) === e.size)) size.append(new Option(String(e.size)));
    size.value = String(e.size);
    $('#textColor').value = color(e.color, theme());
    for (const button of app.querySelectorAll('[data-toggle]')) button.setAttribute('aria-pressed', String(!!e[button.dataset.toggle]));
    for (const button of app.querySelectorAll('[data-align]')) button.setAttribute('aria-pressed', String(e.align === button.dataset.align));
  }
  if (kind === 'shape') $('#fill').value = color(e.fill, theme());
}

/* ── Changing the deck ──────────────────────────────────── */

const snapshot = () => JSON.stringify({ deck, at });

/* Every edit goes through here so it can be undone. */
function change(edit, { before = snapshot() } = {}) {
  edit();
  history.push(before);
  if (history.length > 60) history.shift();
  future = [];
  saver.touch();
  render();
}

function travel(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  ({ deck, at } = JSON.parse(from.pop()));
  selected = null;
  saver.touch();
  render();
}

function go(index) {
  commitText();
  at = Math.max(0, Math.min(deck.slides.length - 1, index));
  selected = null;
  render();
}

function moveSlide(from, to) {
  if (from === to || to < 0 || to >= deck.slides.length) return;
  change(() => {
    deck.slides.splice(to, 0, ...deck.slides.splice(from, 1));
    at = to;
  });
}

function add(item) {
  change(() => { slide().elements.push(item); selected = item.id; });
}

function copyElement(e) {
  return { ...e, id: uid(), x: e.x + 24, y: e.y + 24 };
}

function editText() {
  const e = picked();
  if (!e || e.type !== 'text') return;
  const text = stage.querySelector(`[data-id="${e.id}"] .of-text`);
  editing = { id: e.id, node: text, before: snapshot() };
  text.textContent = e.text;
  text.contentEditable = 'plaintext-only';
  if (text.contentEditable !== 'plaintext-only') text.contentEditable = 'true';
  text.setAttribute('role', 'textbox');
  text.setAttribute('aria-label', 'Slide text');
  text.focus();
  getSelection().selectAllChildren(text);
  getSelection().collapseToEnd();
  text.addEventListener('blur', commitText, { once: true });
}

function commitText() {
  if (!editing) return;
  const { id, node, before } = editing;
  editing = null;
  const e = slide().elements.find((item) => item.id === id);
  if (!e) return;
  const value = node.innerText.replace(/\n$/, '');
  if (value === e.text) { render(); return; }
  change(() => { e.text = value; }, { before });
}

/* ── Dragging and resizing ──────────────────────────────── */

stage.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || editing?.node.contains(event.target)) return;
  commitText();
  const box = event.target.closest('.of-el');
  if (!box) { select(null); return; }
  event.preventDefault();
  select(box.dataset.id);
  box.focus({ preventScroll: true });
  const e = picked();
  const resizing = event.target.classList.contains('of-handle');
  const start = { x: event.clientX, y: event.clientY, ex: e.x, ey: e.y, w: e.w, h: e.h };
  const before = snapshot();
  const k = scale();
  let moved = false;
  const snap = (v) => Math.round(v / 4) * 4;
  const move = (ev) => {
    if (ev.pointerId !== event.pointerId) return;
    const dx = (ev.clientX - start.x) / k;
    const dy = (ev.clientY - start.y) / k;
    if (!moved && Math.hypot(dx, dy) * k < (event.pointerType === 'touch' ? 6 : 2)) return;
    moved = true;
    if (resizing) {
      e.w = Math.max(24, snap(start.w + dx));
      /* Pictures keep their shape unless Shift is held. */
      e.h = e.type === 'image' && !ev.shiftKey ? Math.round(e.w * start.h / start.w) : Math.max(24, snap(start.h + dy));
    } else {
      e.x = snap(start.ex + dx);
      e.y = snap(start.ey + dy);
    }
    Object.assign(box.style, { left: `${e.x}px`, top: `${e.y}px`, width: `${e.w}px`, height: `${e.h}px` });
  };
  const end = (ev) => {
    if (ev.pointerId !== event.pointerId) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    if (moved) change(() => {}, { before });
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
});

/* A second click on the selected text starts typing (double-click or tap). */
stage.addEventListener('dblclick', (event) => {
  const box = event.target.closest('.of-el');
  if (box && !editing) { select(box.dataset.id); editText(); }
});
stage.addEventListener('focusin', (event) => {
  if (!editing && event.target.classList.contains('of-el') && event.target.dataset.id !== selected) select(event.target.dataset.id);
});

stage.addEventListener('keydown', (event) => {
  if (editing) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); commitText(); }
    return;
  }
  const e = picked();
  if (!e) return;
  const step = event.shiftKey ? 20 : 4;
  const nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
  if (nudge) {
    event.preventDefault();
    change(() => { e.x += nudge[0]; e.y += nudge[1]; });
    stage.querySelector(`[data-id="${e.id}"]`)?.focus({ preventScroll: true });
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    actions.remove();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    editText();
  } else if (event.key === 'Escape') select(null);
});

/* ── Presenting ─────────────────────────────────────────── */

function showSlide(index) {
  showing = Math.max(0, Math.min(deck.slides.length - 1, index));
  const source = deck.slides[showing];
  const holder = $('.of-frame', show);
  const width = Math.min(innerWidth, innerHeight * W / H);
  const node = slideNode(source, width);
  if (source.transition === 'fade') node.classList.add('of-fade');
  holder.replaceChildren(node);
  node.style.boxShadow = 'none';
  show.classList.remove('of-black');
  $('.of-show-count', show).textContent = `${showing + 1} / ${deck.slides.length}`;
}

function present() {
  commitText();
  show.hidden = false;
  if (show.showPopover) { show.setAttribute('popover', 'manual'); show.showPopover(); }
  show.focus();
  showSlide(at);
  show.requestFullscreen?.().catch(() => {});
}

function endShow() {
  if (show.hidden) return;
  if (show.matches('[popover]:popover-open')) show.hidePopover();
  show.removeAttribute('popover');
  show.hidden = true;
  if (document.fullscreenElement === show) document.exitFullscreen().catch(() => {});
  go(showing);
}

show.addEventListener('click', (event) => showSlide(showing + (event.clientX < innerWidth / 4 ? -1 : 1)));
show.addEventListener('keydown', (event) => {
  const key = event.key;
  event.preventDefault();
  event.stopPropagation();
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(key)) showSlide(showing + 1);
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(key)) showSlide(showing - 1);
  if (key === 'Home') showSlide(0);
  if (key === 'End') showSlide(deck.slides.length - 1);
  if (key.toLowerCase() === 'b' || key === '.') show.classList.toggle('of-black');
  if (key === 'Escape') endShow();
});
document.addEventListener('fullscreenchange', () => {
  if (!show.hidden && !document.fullscreenElement) endShow();
  else if (!show.hidden) setTimeout(() => showSlide(showing), 100);
});

/* ── Files ──────────────────────────────────────────────── */

function load(next) {
  file = next;
  deck = cleanDeck(file.data);
  title.value = file.title;
  at = 0;
  selected = null;
  history = [];
  future = [];
  localStorage.setItem(LAST, file.id);
  render();
  fit();
}

async function create(name, data) {
  await saver.flush();
  load({ id: newId(), kind: 'deck', title: name, updated: Date.now(), data });
  saver.touch();
}

async function open(id) {
  await saver.flush();
  const found = await getFile(id);
  if (found?.kind === 'deck') load(found);
}

async function openLatest() {
  const [latest] = await listFiles('deck');
  if (latest) load(latest); else await create('My first presentation', fromTemplate(TEMPLATES[0]));
}

async function importFile(upload) {
  const name = upload.name.replace(/(\.officeos)?\.[^.]+$/i, '');
  const ext = upload.name.split('.').pop().toLowerCase();
  if (upload.size > 60e6) throw new Error('That file is over 60 MB, too big to open here.');
  if (ext === 'pptx') return create(name, await deckFromPptx(await unzip(upload)));
  if (ext === 'json') {
    const saved = JSON.parse(await upload.text());
    if (saved.format !== 'officeos-deck') throw new Error('That is not an OfficeOS presentation.');
    return create(String(saved.title || name), saved.deck);
  }
  throw new Error('Slides opens .pptx files and saved OfficeOS presentations.');
}

async function exportAs(kind) {
  commitText();
  const name = title.value.trim() || 'Untitled';
  if (kind === 'pptx') download(await zipBlob(pptxParts(deck, { title: name }), PPTX), safeName(name, 'pptx'));
  else download(new Blob([JSON.stringify({ format: 'officeos-deck', title: name, deck })], { type: 'application/json' }), safeName(name, 'officeos.json'));
}

function print(kind) {
  commitText();
  const landscape = kind === 'slides';
  const pages = deck.slides.map((source, i) => {
    const page = el('div', { className: `of-print-page of-print-${kind}` });
    page.append(slideNode(source, landscape ? 940 : kind === 'notes' ? 620 : 420));
    if (kind === 'notes') page.append(el('p', { textContent: source.notes || ' ' }));
    if (kind === 'handout') page.append(el('p', { textContent: `Slide ${i + 1}` }));
    return page;
  });
  printWork(pages, `@media print {
    @page { size: letter ${landscape ? 'landscape' : 'portrait'}; margin: .4in; }
    .of-print-root .of-frame { box-shadow: none; margin: 0 auto; border: 1px solid #999; }
    .of-print-page { color: #111; font: 12pt/1.5 system-ui, sans-serif; text-align: center; }
    .of-print-page p { margin: .5em auto; }
    .of-print-slides, .of-print-notes { break-after: page; }
    .of-print-slides:last-child, .of-print-notes:last-child { break-after: auto; }
    .of-print-notes p { text-align: left; white-space: pre-wrap; max-width: 620px; }
    .of-print-handout { break-inside: avoid; padding-bottom: .2in; }
  }`);
}

/* ── Wiring ─────────────────────────────────────────────── */

const guard = (work) => Promise.resolve().then(work).catch((error) => alert(error.message));

const actions = {
  new: () => $('#newDialog').showModal(),
  files: () => guard(async () => { commitText(); await saver.flush(); await showFiles({ dialog: $('#filesDialog'), kind: 'deck', current: file.id, open, removed: async (id) => { if (id === file.id) { file = null; await openLatest(); } } }); }),
  export: () => $('#exportDialog').showModal(),
  printDialog: () => $('#printDialog').showModal(),
  present,
  undo: () => travel(history, future),
  redo: () => travel(future, history),
  duplicateSlide: () => change(() => {
    const copy = structuredClone(slide());
    copy.id = uid();
    for (const e of copy.elements) e.id = uid();
    deck.slides.splice(at + 1, 0, copy);
    at += 1;
  }),
  slideUp: () => moveSlide(at, at - 1),
  slideDown: () => moveSlide(at, at + 1),
  deleteSlide: () => change(() => {
    deck.slides.splice(at, 1);
    if (!deck.slides.length) deck.slides.push(newSlide('title'));
    at = Math.min(at, deck.slides.length - 1);
    selected = null;
  }),
  resetBackground: () => change(() => { slide().bg = null; }),
  editText,
  alt: () => {
    const e = picked();
    const text = prompt('Describe the picture for someone who cannot see it:', e?.alt || '');
    if (e && text !== null) change(() => { e.alt = text; });
  },
  front: () => change(() => { const list = slide().elements; list.push(...list.splice(list.indexOf(picked()), 1)); }),
  back: () => change(() => { const list = slide().elements; list.unshift(...list.splice(list.indexOf(picked()), 1)); }),
  duplicate: () => { if (picked()) add(copyElement(picked())); },
  remove: () => {
    if (!picked()) return;
    change(() => { slide().elements.splice(slide().elements.indexOf(picked()), 1); selected = null; });
    stage.focus({ preventScroll: true });
  }
};

app.addEventListener('mousedown', (event) => {
  /* Formatting buttons must not end text editing before they run. */
  if (editing && event.target.closest('#elementBar button')) event.preventDefault();
});

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { act, add: kind, toggle, align, export: format, print: layout } = button.dataset;
  if ((toggle || align) && editing) commitText();
  if (act) actions[act]();
  if (kind) {
    add(element(kind, kind === 'text' ? { text: '', hint: 'Double-click to type', y: 300, h: 100 } : {}));
    if (kind === 'text') editText();
  }
  if (toggle) change(() => { picked()[toggle] = !picked()[toggle]; });
  if (align) change(() => { picked().align = align; });
  if (format) { $('#exportDialog').close(); guard(() => exportAs(format)); }
  if (layout) { $('#printDialog').close(); print(layout); }
});

$('#theme').append(...Object.entries(THEMES).map(([value, look]) => new Option(look.name, value)));
$('#newSlide').append(new Option('+ New slide…', ''), ...Object.entries(LAYOUTS).map(([value, [name]]) => new Option(name, value)));
$('#newDialog [data-templates]').append(...TEMPLATES.map((template) => {
  const button = el('button', { type: 'button', textContent: template.name });
  button.onclick = () => { $('#newDialog').close(); guard(() => create(template.title, fromTemplate(template))); };
  return button;
}));

$('#newSlide').addEventListener('change', (event) => {
  const layout = event.target.value;
  event.target.value = '';
  if (layout) change(() => { deck.slides.splice(at + 1, 0, newSlide(layout)); at += 1; selected = null; });
});
$('#theme').addEventListener('change', (event) => change(() => { deck.theme = event.target.value; }));
$('#transition').addEventListener('change', (event) => change(() => { slide().transition = event.target.value; }));
$('#background').addEventListener('change', (event) => change(() => { slide().bg = event.target.value; }));
$('#size').addEventListener('change', (event) => change(() => { picked().size = Number(event.target.value); }));
$('#textColor').addEventListener('change', (event) => change(() => { picked().color = event.target.value; }));
$('#fill').addEventListener('change', (event) => change(() => { picked().fill = event.target.value; }));
$('#open').addEventListener('change', (event) => { const upload = event.target.files[0]; event.target.value = ''; if (upload) guard(() => importFile(upload)); });
$('#image').addEventListener('change', (event) => {
  const upload = event.target.files[0];
  event.target.value = '';
  if (!upload) return;
  guard(async () => {
    let { src, width, height } = await loadPicture(upload);
    /* PowerPoint cannot show WebP or SVG; loadPicture already made those PNG. */
    const k = Math.min(1, 640 / width, 480 / height);
    width = Math.round(width * k);
    height = Math.round(height * k);
    add(element('image', { src, alt: '', x: Math.round((W - width) / 2), y: Math.round((H - height) / 2), w: width, h: height }));
  });
});

let noteBefore = null;
notes.addEventListener('focus', () => { noteBefore = snapshot(); });
notes.addEventListener('input', () => { slide().notes = notes.value; saver.touch(); });
notes.addEventListener('change', () => { history.push(noteBefore); future = []; $('#undo').disabled = false; });
title.addEventListener('input', () => saver.touch());

app.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey)) return;
  if (event.target.matches('input, textarea, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'z') { event.preventDefault(); travel(event.shiftKey ? future : history, event.shiftKey ? history : future); }
  if (key === 'y') { event.preventDefault(); actions.redo(); }
  if (key === 'd') { event.preventDefault(); actions.duplicate(); }
  if (key === 's') { event.preventDefault(); saver.touch(); saver.flush(); }
  if (key === 'p') { event.preventDefault(); actions.printDialog(); }
});

new ResizeObserver(() => { if (deck) fit(); }).observe(desk);
addEventListener('resize', () => { if (!show.hidden) showSlide(showing); });

const practice = new URLSearchParams(location.search).has('practice');
const wanted = new URLSearchParams(location.search).get('file') || localStorage.getItem(LAST);
guard(async () => {
  if (practice) {
    await create('Practice · Flight presentation', fromTemplate(TEMPLATES[0]));
    await saver.flush();
    window.history.replaceState(null, '', '?file=' + file.id);
    return;
  }
  const found = wanted ? await getFile(wanted) : null;
  if (found?.kind === 'deck') load(found); else await openLatest();
}).then(() => {
  if (!deck) {
    deck = fromTemplate(TEMPLATES[0]);
    $('#status').textContent = 'Not saving: this browser blocks storage.';
    render();
    fit();
  }
  tutor(app, () => deck, practice);
  if (new URLSearchParams(location.search).has('templates')) $('#newDialog').showModal();
});
