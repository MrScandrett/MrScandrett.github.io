// A real move between the two real addresses, both served from this computer over https.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createReadStream, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { buildOldAddress } from '../../scripts/build/build-old-address.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OLD = 'https://mrscandrett.github.io', NEW = 'https://mrscandrett.fun';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const tmp = mkdtempSync(path.join(os.tmpdir(), 'site-move-'));
let browser, oldRoot, moving;
const servers = [];

function serve(root, tls) {
  const server = https.createServer(tls, (req, res) => {
    const send = (file, status) => { res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); createReadStream(file).pipe(res); };
    const pathname = decodeURIComponent(new URL(req.url, 'https://x').pathname);
    let file = path.join(root(), path.normalize(pathname));
    if (pathname.endsWith('/')) file = path.join(file, 'index.html');
    try { if (statSync(file).isFile()) return send(file, 200); } catch { /* fall through */ }
    send(path.join(root(), '404.html'), 404);
  });
  servers.push(server);
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server.address().port)));
}

before(async () => {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=test', '-addext', 'subjectAltName=DNS:mrscandrett.fun,DNS:mrscandrett.github.io',
    '-keyout', path.join(tmp, 'k.pem'), '-out', path.join(tmp, 'c.pem')], { stdio: 'ignore' });
  const tls = { key: readFileSync(path.join(tmp, 'k.pem')), cert: readFileSync(path.join(tmp, 'c.pem')) };
  moving = await buildOldAddress(path.join(tmp, 'moving'));
  const [a, b] = [await serve(() => oldRoot, tls), await serve(() => ROOT, tls)];
  browser = await chromium.launch({ executablePath: findChromium(), args: ['--ignore-certificate-errors', `--host-resolver-rules=MAP mrscandrett.github.io:443 127.0.0.1:${a},MAP mrscandrett.fun:443 127.0.0.1:${b}`] });
});
after(async () => { await browser?.close(); servers.forEach((s) => s.close()); rmSync(tmp, { recursive: true, force: true }); });

// Work of every shape the site saves: text, keys kept inside and beside a record, an index, and a file.
const seed = async () => {
  localStorage.setItem('classroomos-theme', 'night');
  localStorage.setItem('fakebook:song', 'my edits');
  localStorage.setItem('classroomos:memory:v1', JSON.stringify({ v: 1, lessons: { 'lessons/a.html': { first: 1, last: 2, n: 3, deep: 1, t: 'A' } }, favs: {}, likes: {}, plays: {},
    sheets: { 'lessons/a.html': { t: 'A', at: 5, n: 1, f: { q1: 'my answer' } } } }));
  const make = (name, build, fill) => new Promise((ok, fail) => {
    const r = indexedDB.open(name, 2);
    r.onupgradeneeded = () => build(r.result);
    r.onerror = () => fail(r.error);
    r.onsuccess = () => { const tx = r.result.transaction([...r.result.objectStoreNames], 'readwrite'); fill(tx); tx.oncomplete = () => { r.result.close(); ok(); }; };
  });
  await make('classroomos-music-lab-daw', (d) => d.createObjectStore('kv'), (t) => { t.objectStore('kv').put({ title: 'Old song', wave: new Float32Array([0.5, 1]) }, 'current'); });
  await make('classroomos-creative-portfolio', (d) => { d.createObjectStore('entries', { keyPath: 'id' }).createIndex('project', 'project'); d.createObjectStore('files'); },
    (t) => { t.objectStore('entries').put({ id: 'e1', project: 'p' }); t.objectStore('files').put(new Blob(['picture'], { type: 'image/png' }), 'f1'); });
  await make('classroomos-handoff', (d) => d.createObjectStore('slot'), (t) => { t.objectStore('slot').put(1, 'file'); });
};
const read = async () => {
  const get = (name, store, key) => new Promise((ok) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => r.transaction.abort();
    r.onerror = (e) => { e.preventDefault(); ok(null); };
    r.onsuccess = () => { const d = r.result; const q = d.transaction(store).objectStore(store).get(key); q.onsuccess = () => { const extra = { version: d.version, indexes: [...d.transaction(store).objectStore(store).indexNames] }; d.close(); ok(q.result === undefined ? null : { value: q.result, ...extra }); }; };
  });
  const song = await get('classroomos-music-lab-daw', 'kv', 'current'), entry = await get('classroomos-creative-portfolio', 'entries', 'e1'), file = await get('classroomos-creative-portfolio', 'files', 'f1');
  return {
    text: localStorage.getItem('fakebook:song'), theme: localStorage.getItem('classroomos-theme'), moved: !!localStorage.getItem('classroomos:moved-to-new-site'),
    answer: JSON.parse(localStorage.getItem('classroomos:memory:v1') || '{}').sheets?.['lessons/a.html']?.f.q1 ?? null,
    song: song && { title: song.value.title, wave: song.value.wave && [...song.value.wave], version: song.version }, entry: entry && entry.indexes,
    file: file && { text: await file.value.text(), type: file.value.type }, dbs: (await indexedDB.databases()).map((d) => d.name).sort(),
  };
};

/** A browser with work at the old address, and optionally something at the new one. */
async function student({ newWork } = {}) {
  const context = await browser.newContext();
  const page = await context.newPage();
  oldRoot = ROOT;
  await page.goto(`${OLD}/students.html`).catch(() => {});
  await page.goto(`${OLD}/data/avatars.json`);
  await page.evaluate(seed);
  if (newWork) { await page.goto(`${NEW}/data/avatars.json`); await page.evaluate(newWork); }
  oldRoot = moving;
  return { context, page };
}
async function press(context, page, from = '/lessons/a.html?x=1#part') {
  await page.goto(OLD + from);
  const [arrival] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Move my work' }).click()]);
  return arrival;
}
const title = (page, name) => page.getByRole('heading', { name, level: 1 }).waitFor({ timeout: 15000 });

test('everything arrives, the originals stay, and old links forward afterwards', async () => {
  const { context, page } = await student();
  const arrival = await press(context, page);
  await title(arrival, 'Your work is here');
  const here = await arrival.evaluate(read);
  assert.equal(here.text, 'my edits');
  assert.equal(here.theme, 'night');
  assert.equal(here.answer, 'my answer');
  assert.deepEqual(here.song, { title: 'Old song', wave: [0.5, 1], version: 2 });
  assert.deepEqual(here.entry, ['project']);
  assert.deepEqual(here.file, { text: 'picture', type: 'image/png' });
  assert.ok(!here.dbs.includes('classroomos-handoff'));
  assert.equal(await arrival.getByRole('link', { name: 'Go to your page' }).getAttribute('href'), '/lessons/a.html?x=1#part');
  await title(page, 'Your work has moved');
  const there = await page.evaluate(read);
  assert.equal(there.text, 'my edits');
  assert.equal(there.song.title, 'Old song');
  await page.goto(`${OLD}/library.html?a=1`);
  await page.waitForURL(`${NEW}/library.html?a=1`);
  // Moving again finds nothing new and asks nothing.
  const again = await press(context, page, '/?move');
  await title(again, 'Everything was already here');
  await context.close();
});

const clash = async () => {
  localStorage.setItem('fakebook:song', 'new edits');
  localStorage.setItem('classroomos-theme', 'day');
  localStorage.setItem('classroomos:memory:v1', JSON.stringify({ v: 1, lessons: {}, favs: {}, likes: {}, plays: {}, sheets: { 'lessons/b.html': { t: 'B', at: 9, n: 1, f: { q1: 'new site' } } } }));
  await new Promise((ok) => { const r = indexedDB.open('classroomos-music-lab-daw', 2); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put({ title: 'New song' }, 'current'); t.oncomplete = () => { r.result.close(); ok(); }; }; });
};

test('a clash is asked about, My Stuff is merged, and undo puts it all back', async () => {
  const { context, page } = await student({ newWork: clash });
  const arrival = await press(context, page);
  await title(arrival, 'Which work do you want to keep?');
  assert.deepEqual(await arrival.locator('#move-list li').allTextContents(), ['Fake Book', 'Music Lab']);
  assert.equal((await arrival.evaluate(read)).song.title, 'New song');
  await arrival.getByRole('button', { name: 'Use my work from the old site' }).click();
  await title(arrival, 'Your work is here');
  const here = await arrival.evaluate(read);
  assert.equal(here.text, 'my edits');
  assert.equal(here.song.title, 'Old song');
  assert.equal(here.theme, 'day');
  assert.equal(here.answer, 'my answer');
  assert.match(await arrival.evaluate(() => localStorage.getItem('classroomos:memory:v1')), /new site/);
  await arrival.getByRole('button', { name: 'Undo the move' }).click();
  await title(arrival, 'The move was undone');
  const back = await arrival.evaluate(read);
  assert.deepEqual([back.text, back.song.title, back.answer, back.file, back.entry], ['new edits', 'New song', null, null, null]);
  await page.getByText('The move was undone.').waitFor();
  assert.equal((await page.evaluate(read)).moved, false);
  await context.close();
});

test('keeping what is here still brings the rest', async () => {
  const { context, page } = await student({ newWork: clash });
  const arrival = await press(context, page);
  await arrival.getByRole('button', { name: 'Keep what’s here' }).click();
  await title(arrival, 'Your work is here');
  const here = await arrival.evaluate(read);
  assert.deepEqual([here.text, here.song.title, here.file.text], ['new edits', 'New song', 'picture']);
  await context.close();
});

test('running out of space changes nothing', async () => {
  const { context, page } = await student();
  await context.addInitScript((site) => {
    if (location.origin !== site) return;
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'fakebook:song') throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
  }, NEW);
  const arrival = await press(context, page);
  await title(arrival, 'Your work didn’t move');
  await arrival.getByText('out of space').waitFor();
  const here = await arrival.evaluate(read);
  assert.deepEqual([here.text, here.song, here.file, here.answer], [null, null, null, null]);
  assert.equal((await page.evaluate(read)).moved, false);
  await context.close();
});

test('a new visitor goes straight to the same page on the new site', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  oldRoot = moving;
  await page.goto(`${OLD}/library.html?a=1`).catch(() => {});
  await page.waitForURL(`${NEW}/library.html?a=1`);
  await context.close();
});

test('a page from anywhere else is ignored', async () => {
  const { context, page } = await student();
  await page.goto(`${NEW}/data/avatars.json`);
  const [arrival] = await Promise.all([context.waitForEvent('page'), page.evaluate(() => { window.w = window.open('/move-in.html'); })]);
  await arrival.waitForLoadState();
  await page.evaluate(() => window.w.postMessage({ app: 'classroomos-move', type: 'manifest', local: { planted: 'x' }, dbs: [] }, '*'));
  await arrival.waitForTimeout(500);
  assert.equal(await arrival.evaluate(() => localStorage.getItem('planted')), null);
  await context.close();
});
