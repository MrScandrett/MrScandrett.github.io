import { assignmentDesk } from './writer-assignments.mjs';
import { tutor } from './tutor.mjs';
/* writer.mjs — OfficeOS Writer: a page you type on, saved in this browser,
 * opening and saving Word files. */

import { getFile, putFile, listFiles, newId } from './store.mjs';
import { $, el, safeName, download, zipBlob, unzip, loadPicture, autosave, showFiles, printWork } from './ui.mjs';
import { cleanHtml } from './sanitize.mjs';
import { blocksFromDom, docxParts, htmlFromDocx, xml } from './docx.mjs';
import { TEMPLATES } from './templates.mjs';

const LAST = 'classroomos:office:last-doc';
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const app = $('#writer');
const page = $('#page');
const title = $('#docTitle');
const status = $('#status');
let file = null;
let range = null;
let picture = null;

const saver = autosave(async () => {
  if (!file) return;
  file.title = title.value.trim();
  file.data = { ...file.data, html: page.innerHTML.replace(/ class="of-selected"/g, '') };
  file.updated = Date.now();
  await putFile(file);
  localStorage.setItem(LAST, file.id);
}, status);

/* ── Files ──────────────────────────────────────────────── */

function show(next) {
  file = next;
  assignmentPanel.load(file.data.assignment);
  title.value = file.title;
  page.innerHTML = cleanHtml(file.data.html) || '<p><br></p>';
  localStorage.setItem(LAST, file.id);
  picture = null;
  $('#pictureBar').hidden = true;
  refresh();
}

async function create(name, html, assignment) {
  const saved = await saver.flush();
  if (assignment && (saved === false || !file)) {
    throw new Error('Writer could not save this draft. Download a copy before starting another document.');
  }
  show({ id: newId(), kind: 'doc', title: name, updated: Date.now(), data: { html, assignment } });
  saver.touch();
  page.focus();
}

async function open(id) {
  await saver.flush();
  const found = await getFile(id);
  if (found?.kind === 'doc') show(found);
}

async function openLatest() {
  const [latest] = await listFiles('doc');
  if (latest) show(latest); else create('My first document', TEMPLATES[0].html);
}

async function importFile(upload) {
  const name = upload.name.replace(/(\.officeos)?\.[^.]+$/i, '');
  const ext = upload.name.split('.').pop().toLowerCase();
  if (upload.size > 25e6) throw new Error('That file is over 25 MB, too big to open here.');
  if (ext === 'docx') return create(name, cleanHtml(await htmlFromDocx(await unzip(upload))));
  if (ext === 'html' || ext === 'htm') return create(name, cleanHtml(await upload.text()));
  if (ext === 'json') {
    const saved = JSON.parse(await upload.text());
    if (saved.format !== 'officeos-doc') throw new Error('That is not an OfficeOS document.');
    return create(String(saved.title || name), cleanHtml(saved.html));
  }
  if (ext === 'txt' || ext === 'md') {
    return create(name, (await upload.text()).split(/\r?\n/).map((line) => `<p>${xml(line) || '<br>'}</p>`).join(''));
  }
  throw new Error('Writer opens .docx, .html, .txt and saved OfficeOS documents.');
}

async function exportAs(kind) {
  const name = title.value.trim() || 'Untitled';
  const html = cleanHtml(page.innerHTML);
  if (kind === 'docx') {
    /* Picture proportions come from the live page. */
    for (const img of page.querySelectorAll('img')) if (img.naturalWidth) img.setAttribute('data-ratio', img.naturalHeight / img.naturalWidth);
    download(await zipBlob(docxParts(blocksFromDom(page), { title: name }), DOCX), safeName(name, 'docx'));
  } else if (kind === 'html') {
    const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${xml(name)}</title><style>body{font:11pt/1.5 Calibri,system-ui,sans-serif;max-width:6.5in;margin:1in auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #888;padding:4px 6px}img{max-width:100%;height:auto}.of-title{font-size:26pt;font-weight:700}.of-subtitle{font-size:14pt;color:#555}hr[data-page-break]{border:0;break-after:page}</style></head><body>${html}</body></html>`;
    download(new Blob([doc], { type: 'text/html' }), safeName(name, 'html'));
  } else if (kind === 'txt') {
    download(new Blob([page.innerText], { type: 'text/plain' }), safeName(name, 'txt'));
  } else {
    download(new Blob([JSON.stringify({ format: 'officeos-doc', title: name, html })], { type: 'application/json' }), safeName(name, 'officeos.json'));
  }
}

function print() {
  const doc = el('div', { className: 'of-print-doc' });
  doc.innerHTML = cleanHtml(page.innerHTML);
  printWork([doc], '@media print { @page { size: letter; margin: 1in; } }');
}

/* ── Editing ────────────────────────────────────────────── */

document.addEventListener('selectionchange', () => {
  const selection = getSelection();
  if (selection.rangeCount && page.contains(selection.getRangeAt(0).commonAncestorContainer)) {
    range = selection.getRangeAt(0).cloneRange();
    reflect();
  }
});

/* Toolbar menus take the focus, so put the cursor back before changing text. */
function restore() {
  page.focus({ preventScroll: true });
  if (!range) return;
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function command(name, value = null) {
  restore();
  document.execCommand('styleWithCSS', false, true);
  document.execCommand(name, false, value);
  changed();
}

const node = () => {
  const at = range?.startContainer;
  return at && page.contains(at) ? (at.nodeType === 1 ? at : at.parentElement) : null;
};

function setStyle(value) {
  restore();
  const [tag, cls] = value.split('.');
  document.execCommand('formatBlock', false, `<${tag}>`);
  const selection = getSelection();
  const block = selection.anchorNode && (selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement)?.closest('p,h1,h2,h3,blockquote');
  if (block && page.contains(block)) {
    block.classList.remove('of-title', 'of-subtitle');
    if (cls) block.classList.add(cls);
    block.removeAttribute('style');
  }
  changed();
}

function setSize(pt) {
  restore();
  document.execCommand('styleWithCSS', false, false);
  document.execCommand('fontSize', false, '7');
  for (const font of page.querySelectorAll('font[size="7"]')) {
    const span = el('span');
    span.style.fontSize = `${pt}pt`;
    span.append(...font.childNodes);
    font.replaceWith(span);
  }
  changed();
}

function reflect() {
  const at = node();
  if (!at) return;
  for (const button of app.querySelectorAll('[data-state]')) {
    button.setAttribute('aria-pressed', String(document.queryCommandState(button.dataset.command)));
  }
  const block = at.closest('p,h1,h2,h3,blockquote');
  const cls = ['of-title', 'of-subtitle'].find((c) => block?.classList.contains(c));
  $('#style').value = block ? block.tagName.toLowerCase() + (cls ? `.${cls}` : '') : 'p';
  $('#tableBar').hidden = !at.closest('td,th');
}

let outlineTimer;
function refresh() {
  assignmentPanel.refresh();
  const words = page.innerText.trim().split(/\s+/).filter(Boolean).length;
  $('#words').textContent = `${words.toLocaleString()} word${words === 1 ? '' : 's'}`;
  $('#reading').textContent = `About ${Math.max(1, Math.round(words / 200))} min to read`;
  const headings = [...page.querySelectorAll('h1,h2,h3')].filter((h) => h.textContent.trim());
  $('#outline').replaceChildren(...headings.map((heading) => {
    const button = el('button', { type: 'button', textContent: heading.textContent });
    button.dataset.level = heading.tagName[1];
    button.onclick = () => {
      const desk = $('.of-desk', app);
      desk.scrollTop += heading.getBoundingClientRect().top - desk.getBoundingClientRect().top - 12;
    };
    return button;
  }));
  if (!headings.length) $('#outline').textContent = 'Use Heading styles and they are listed here.';
}

function changed() {
  saver.touch();
  clearTimeout(outlineTimer);
  outlineTimer = setTimeout(refresh, 250);
}

function insertHtml(html) {
  restore();
  document.execCommand('insertHTML', false, html);
  changed();
}

async function insertPicture(upload) {
  const { src, width } = await loadPicture(upload);
  const alt = (prompt('Describe the picture for someone who cannot see it:', '') || '').trim();
  insertHtml(`<p><img src="${src}" alt="${xml(alt)}" width="${Math.min(width, 480)}"></p><p><br></p>`);
}

function insertTable() {
  const answer = prompt('Table size, as columns x rows:', '3 x 3');
  const match = answer?.match(/^\s*(\d+)\s*[x×,]\s*(\d+)\s*$/i);
  if (!match) return;
  const columns = Math.min(8, Math.max(1, Number(match[1])));
  const rows = Math.min(40, Math.max(1, Number(match[2])));
  const row = (tag) => `<tr>${`<${tag}><br></${tag}>`.repeat(columns)}</tr>`;
  insertHtml(`<table><tbody>${row('th')}${row('td').repeat(rows - 1)}</tbody></table><p><br></p>`);
}

function caretIn(cell) {
  const next = document.createRange();
  next.selectNodeContents(cell);
  next.collapse(true);
  range = next;
  restore();
}

function addRow(row) {
  const added = el('tr', {}, ...[...row.children].map(() => el('td', {}, el('br'))));
  row.after(added);
  changed();
  return added;
}

function tableAction(action) {
  const cell = node()?.closest('td,th');
  if (!cell) return;
  const row = cell.parentElement;
  const table = cell.closest('table');
  const index = [...row.children].indexOf(cell);
  if (action === 'addRow') caretIn(addRow(row).children[index]);
  if (action === 'addColumn') for (const tr of table.rows) tr.children[Math.min(index, tr.children.length - 1)].after(el(tr.children[0].tagName.toLowerCase(), {}, el('br')));
  if (action === 'deleteRow') row.remove();
  if (action === 'deleteColumn') for (const tr of [...table.rows]) tr.children[index]?.remove();
  if (action === 'deleteTable' || !table.querySelector('td,th')) table.remove();
  changed();
}

function findNext() {
  const needle = $('#find').value.toLowerCase();
  if (!needle) return false;
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  /* Start after the last match, then wrap to the top. */
  const from = range ? texts.indexOf(range.endContainer) : -1;
  const order = from < 0 ? texts : [...texts.slice(from), ...texts.slice(0, from + 1)];
  for (let i = 0; i < order.length; i += 1) {
    const offset = i === 0 && from >= 0 ? range.endOffset : 0;
    const at = order[i].nodeValue.toLowerCase().indexOf(needle, offset);
    if (at < 0) continue;
    range = document.createRange();
    range.setStart(order[i], at);
    range.setEnd(order[i], at + needle.length);
    restore();
    order[i].parentElement.scrollIntoView({ block: 'nearest' });
    return true;
  }
  $('#findNote').textContent = 'Not found';
  return false;
}

function replaceOne() {
  if (range && range.toString().toLowerCase() === $('#find').value.toLowerCase() && range.toString()) command('insertText', $('#replace').value);
  findNext();
}

function replaceAll() {
  const needle = $('#find').value;
  if (!needle) return;
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  let count = 0;
  while (walker.nextNode()) {
    walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace(pattern, () => { count += 1; return $('#replace').value; });
  }
  $('#findNote').textContent = `${count} replaced`;
  changed();
}

function toggleFind(showing = $('#findBar').hidden) {
  $('#findBar').hidden = !showing;
  $('#findNote').textContent = '';
  if (showing) $('#find').focus(); else restore();
}

/* ── Wiring ─────────────────────────────────────────────── */

const guard = (work) => Promise.resolve().then(work).catch((error) => alert(error.message));

app.addEventListener('mousedown', (event) => {
  if (event.target.closest('.of-bar button')) event.preventDefault();
});
app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { command: name, table, export: kind, act } = button.dataset;
  if (name) command(name);
  if (table) tableAction(table);
  if (kind) { $('#exportDialog').close(); guard(() => exportAs(kind)); }
  if (act) actions[act]();
});

const actions = {
  new: () => $('#newDialog').showModal(),
  files: () => guard(async () => { await saver.flush(); await showFiles({ dialog: $('#filesDialog'), kind: 'doc', current: file.id, open, removed: async (id) => { if (id === file.id) { file = null; await openLatest(); } } }); }),
  export: () => $('#exportDialog').showModal(),
  print,
  find: () => toggleFind(),
  findNext,
  replaceOne,
  replaceAll,
  table: insertTable,
  link: () => {
    const url = prompt('Web address:', 'https://');
    if (!url || !/^(https?:\/\/|mailto:)\S+/i.test(url)) return;
    if (range?.collapsed) insertHtml(`<a href="${xml(url)}">${xml(url)}</a>`); else command('createLink', url);
  },
  pageBreak: () => insertHtml('<hr data-page-break><p><br></p>'),
  smaller: () => resizePicture(0.8),
  larger: () => resizePicture(1.25),
  alt: () => {
    const text = prompt('Describe the picture:', picture?.alt || '');
    if (picture && text !== null) { picture.alt = text; changed(); }
  },
  removePicture: () => { picture?.remove(); picture = null; $('#pictureBar').hidden = true; changed(); }
};

function resizePicture(factor) {
  if (!picture) return;
  picture.width = Math.round(Math.max(48, Math.min(624, picture.width * factor)));
  changed();
}

$('#newDialog [data-templates]').append(...TEMPLATES.map((template) => {
  const button = el('button', { type: 'button', textContent: template.name });
  button.onclick = () => { $('#newDialog').close(); guard(() => create(template.title, template.html)); };
  return button;
}));

$('#style').addEventListener('change', (event) => setStyle(event.target.value));
$('#font').addEventListener('change', (event) => { if (event.target.value) command('fontName', event.target.value); event.target.value = ''; });
$('#size').addEventListener('change', (event) => { if (event.target.value) setSize(event.target.value); event.target.value = ''; });
$('#color').addEventListener('input', (event) => command('foreColor', event.target.value));
$('#mark').addEventListener('input', (event) => command('hiliteColor', event.target.value));
$('#open').addEventListener('change', (event) => { const upload = event.target.files[0]; event.target.value = ''; if (upload) guard(() => importFile(upload)); });
$('#image').addEventListener('change', (event) => { const upload = event.target.files[0]; event.target.value = ''; if (upload) guard(() => insertPicture(upload)); });
$('#find').addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); findNext(); } });
$('#find').addEventListener('input', () => { $('#findNote').textContent = ''; });
title.addEventListener('input', () => saver.touch());
page.addEventListener('input', changed);

page.addEventListener('click', (event) => {
  picture?.classList.remove('of-selected');
  picture = event.target.tagName === 'IMG' ? event.target : null;
  picture?.classList.add('of-selected');
  $('#pictureBar').hidden = !picture;
  /* Links are for readers; while editing, a click places the cursor. */
  if (event.target.closest('a')) event.preventDefault();
});

page.addEventListener('paste', (event) => {
  const data = event.clipboardData;
  const image = [...data.files].find((f) => f.type.startsWith('image/'));
  event.preventDefault();
  if (image && !data.getData('text/html')) { guard(() => insertPicture(image)); return; }
  const html = data.getData('text/html');
  if (html) insertHtml(cleanHtml(html));
  else command('insertText', data.getData('text/plain'));
});
page.addEventListener('drop', (event) => {
  const upload = event.dataTransfer.files[0];
  if (!upload) return;
  event.preventDefault();
  if (upload.type.startsWith('image/')) guard(() => insertPicture(upload)); else guard(() => importFile(upload));
});

page.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const cell = node()?.closest('td,th');
  if (cell) {
    event.preventDefault();
    const cells = [...cell.closest('table').querySelectorAll('td,th')];
    let next = cells[cells.indexOf(cell) + (event.shiftKey ? -1 : 1)];
    if (!next && !event.shiftKey) next = addRow(cell.parentElement).firstElementChild;
    if (next) caretIn(next);
  } else if (node()?.closest('li')) {
    event.preventDefault();
    command(event.shiftKey ? 'outdent' : 'indent');
  }
});

app.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !$('#findBar').hidden) toggleFind(false);
  if (!(event.ctrlKey || event.metaKey)) return;
  const key = event.key.toLowerCase();
  if (key === 's') { event.preventDefault(); saver.touch(); saver.flush(); }
  if (key === 'p') { event.preventDefault(); print(); }
  if (key === 'f') { event.preventDefault(); toggleFind(true); }
});

document.execCommand('defaultParagraphSeparator', false, 'p');

const assignmentPanel = assignmentDesk(page,
  task => guard(() => create(task.name, task.html, task.id)),
  report => download(new Blob([title.value+'\n'+report], {type:'text/plain;charset=utf-8'}), safeName(title.value+' checklist','txt'))
);
const practice = new URLSearchParams(location.search).has('practice');
const wanted = new URLSearchParams(location.search).get('file') || localStorage.getItem(LAST);
guard(async () => {
  if (practice) {
    await create('Practice · Flight report', TEMPLATES[0].html);
    await saver.flush();
    window.history.replaceState(null, '', '?file=' + file.id);
    return;
  }
  const found = wanted ? await getFile(wanted) : null;
  if (found?.kind === 'doc') show(found); else await openLatest();
}).then(() => {
  if (!file) { page.innerHTML = '<p><br></p>'; status.textContent = 'Not saving: this browser blocks storage.'; }
  tutor(app, () => page, practice);
  if (new URLSearchParams(location.search).has('templates')) $('#newDialog').showModal();
});
