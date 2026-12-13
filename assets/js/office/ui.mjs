/* ui.mjs — the small things Writer and Slides share: downloads, pictures,
 * the My files dialog, autosave and printing the student's own work. */

import { listFiles, deleteFile } from './store.mjs';

export const $ = (selector, root = document) => root.querySelector(selector);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value; else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

export function safeName(title, ext) {
  const base = String(title || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) || 'Untitled';
  return `${base}.${ext}`;
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function zipBlob(parts, type) {
  if (!globalThis.JSZip) throw new Error('The file packer did not load. Reload the page and try again.');
  const zip = new globalThis.JSZip();
  for (const [path, content] of Object.entries(parts)) zip.file(path, content);
  return zip.generateAsync({ type: 'blob', mimeType: type, compression: 'DEFLATE' });
}

/* Unzips to { path: { text(), base64() } } for the importers. */
export async function unzip(file) {
  if (!globalThis.JSZip) throw new Error('The file reader did not load. Reload the page and try again.');
  const zip = await globalThis.JSZip.loadAsync(file);
  const parts = {};
  zip.forEach((path, entry) => {
    if (!entry.dir) parts[path] = { text: () => entry.async('string'), base64: () => entry.async('base64') };
  });
  return parts;
}

const readDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('That file could not be read.'));
  reader.readAsDataURL(file);
});

/* A photo straight from a phone is far too big to keep in a document, and
 * Office does not open every image type. Redraw to a JPEG or PNG ≤1600 px. */
export async function loadPicture(file, max = 1600) {
  if (!/^image\//.test(file.type)) throw new Error('Choose a picture file (PNG, JPG, GIF, WebP or SVG).');
  const src = await readDataUrl(file);
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => { throw new Error('That picture could not be opened.'); });
  const width = img.naturalWidth || 800;
  const height = img.naturalHeight || 600;
  if (file.type === 'image/gif' && file.size < 2e6) return { src, width, height };
  const scale = Math.min(1, max / Math.max(width, height));
  const canvas = el('canvas', { width: Math.round(width * scale), height: Math.round(height * scale) });
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  return { src: canvas.toDataURL(type, 0.85), width: canvas.width, height: canvas.height };
}

/* Save a moment after typing stops, and at once when the tab is left. */
export function autosave(save, status) {
  let timer = null;
  let chain = Promise.resolve();
  const flush = () => {
    if (timer === null) return chain;
    clearTimeout(timer);
    timer = null;
    chain = chain.then(save).then(
      () => { status.textContent = 'Saved in this browser'; },
      (error) => { status.textContent = `Not saved: ${error.message}`; return false; }
    );
    return chain;
  };
  const touch = () => {
    status.textContent = 'Saving…';
    clearTimeout(timer);
    timer = setTimeout(flush, 600);
  };
  document.addEventListener('office:leave', event => event.detail.wait(flush()));
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  return { touch, flush };
}

/* The My files dialog. `open` and `removed` are the app's own handlers. */
export async function showFiles({ dialog, kind, current, open, removed }) {
  const list = $('[data-files]', dialog);
  const files = await listFiles(kind);
  list.replaceChildren(...files.map((file) => {
    const pick = el('button', { type: 'button', className: 'of-file' },
      el('strong', { textContent: file.title || 'Untitled' }),
      el('small', { textContent: `Edited ${new Date(file.updated).toLocaleString()}${file.id === current ? ' · open now' : ''}` }));
    pick.onclick = () => { dialog.close(); open(file.id); };
    const drop = el('button', { type: 'button', textContent: 'Trash', ariaLabel: `Move to trash: ${file.title}` });
    drop.onclick = async () => {
      if (!confirm(`Move "${file.title || 'Untitled'}" to OfficeOS Trash?`)) return;
      await deleteFile(file.id);
      await removed(file.id);
      showFiles({ dialog, kind, current, open, removed });
    };
    return el('li', {}, pick, drop);
  }));
  if (!files.length) list.append(el('li', { textContent: 'No saved files yet.' }));
  list.append(el('li', {}, el('a', { href:'office-os.html#files' }, 'Manage all files and recover deleted work →')));
  if (!dialog.open) dialog.showModal();
}

/* Print only the student's work. The page's own Print pill still prints the
 * lesson; this puts a copy of the document at the end of <body> and hides the
 * rest for one print. */
export function printWork(nodes, pageCss) {
  const root = el('div', { className: 'of-print-root' });
  root.setAttribute('data-night-keep', '');
  root.append(...nodes);
  const style = el('style', { textContent: pageCss });
  document.body.append(root);
  document.head.append(style);
  document.documentElement.setAttribute('data-of-print', '');
  const done = () => {
    document.documentElement.removeAttribute('data-of-print');
    root.remove();
    style.remove();
    removeEventListener('afterprint', done);
  };
  addEventListener('afterprint', done);
  requestAnimationFrame(() => window.print());
}
