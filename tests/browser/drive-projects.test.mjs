// My Work and syncing every project tool, on two "devices", against a stand-in Drive.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { FakeDrive } from '../helpers/fake-drive.mjs';

const SITE = 'http://127.0.0.1:8080';
let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium() }); });
after(() => browser?.close());

// Work of every shape: text, records with their own key, records beside a key, a large recording.
const seed = async (title) => {
  localStorage.setItem('fakebook:v1', JSON.stringify({ song: title }));
  localStorage.setItem('classroomos-theme', title);
  const make = (name, version, build, fill) => new Promise((ok, fail) => {
    const r = indexedDB.open(name, version);
    r.onupgradeneeded = () => build(r.result);
    r.onerror = () => fail(r.error);
    r.onsuccess = () => { const tx = r.result.transaction([...r.result.objectStoreNames], 'readwrite'); fill(tx); tx.oncomplete = () => { r.result.close(); ok(); }; };
  });
  await make('classroomos-music-lab-daw', 1, (d) => d.createObjectStore('kv'), (t) => { t.objectStore('kv').put({ title }, 'project'); t.objectStore('kv').put({ name: 'take', pcm: [new Int16Array(100000).fill(3)] }, 'audio:1'); });
  await make('classroomos-web-studio', 1, (d) => d.createObjectStore('projects', { keyPath: 'id' }), (t) => { t.objectStore('projects').put({ id: 'site-' + title, title }); });
};
const read = async () => {
  const all = (name, store) => new Promise((ok) => {
    const r = indexedDB.open(name);
    r.onupgradeneeded = () => r.transaction.abort();
    r.onerror = (e) => { e.preventDefault(); ok(null); };
    r.onsuccess = () => { const q = r.result.transaction(store).objectStore(store).getAll(); q.onsuccess = () => { r.result.close(); ok(q.result); }; };
  });
  const music = await all('classroomos-music-lab-daw', 'kv');
  return { song: JSON.parse(localStorage.getItem('fakebook:v1'))?.song ?? null, theme: localStorage.getItem('classroomos-theme'),
    music: music && { title: music.find((x) => x.title)?.title ?? null, take: music.find((x) => x.pcm)?.pcm[0]?.length ?? null, kind: music.find((x) => x.pcm)?.pcm[0]?.constructor.name ?? null },
    sites: (await all('classroomos-web-studio', 'projects'))?.map((p) => p.title).sort() ?? null };
};
const put = (page, song) => page.evaluate((s) => localStorage.setItem('fakebook:v1', JSON.stringify({ song: s })), song);

async function device(t, drive, { work, clientId, phone } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...(phone ? { viewport: { width: 390, height: 844 } } : {}) });
  t.after(() => context.close());
  await drive.attach(context, clientId);
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`${SITE}/about.html`);
  if (work) await page.evaluate(seed, work);
  await page.goto(`${SITE}/my-work.html`);
  return page;
}
const state = (page, s) => page.locator(`#mw-drive[data-state="${s}"]`).waitFor();
async function signIn(page, mine) {
  await page.getByRole('button', { name: 'Sync with Google Drive' }).click();
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  if (mine !== undefined) { await state(page, 'asking'); await page.getByRole('button', { name: mine ? 'Yes, copy it' : 'No, leave it out' }).click(); }
  await state(page, 'idle');
}
async function sync(page) { await page.getByRole('button', { name: 'Sync now' }).click(); await page.locator('#mw-drive[data-state="idle"]').waitFor(); await page.waitForTimeout(100); await state(page, 'idle'); }
const card = (page, id) => page.locator(`[data-tool="${id}"]`);

test('New Project fits small screens and returns focus to the workspace', async (t) => {
  const page = await device(t, new FakeDrive(), { clientId: '' });
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    const start = page.locator('#mw-new');
    await start.click();
    await page.locator('#mw-picker').waitFor();
    assert.equal(await page.locator('#mw-studios a').count(), 6);
    assert.ok(await page.locator('#mw-picker').evaluate(d => d.scrollWidth <= d.clientWidth));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.keyboard.press('Escape');
    await page.locator('#mw-picker').waitFor({ state: 'hidden' });
    assert.ok(await start.evaluate(b => b === document.activeElement));
    await start.click();
    await page.locator('#mw-browse').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'mw-search');
  }
  assert.deepEqual(page.errors, []);
});

test('without an account the hub lists saved work and everything on the site', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive, { work: 'A', clientId: '' });
  await card(page, 'music-lab').waitFor();
  assert.equal(await page.locator('#mw-drive').isVisible(), false);
  assert.match(await card(page, 'music-lab').innerText(), /2 saved items in this browser/);
  // One group shows at a time; a search looks through all of them and puts the best name first.
  const links = page.locator('.mw-links a'), kind = (name) => page.getByRole('button', { name, exact: true });
  await kind('Student projects').click();
  assert.ok(await links.count() > 60);
  assert.equal(await page.locator('.mw-kinds [aria-pressed="true"]').innerText(), 'Student projects');
  await page.reload();
  await page.locator('.mw-kinds [aria-pressed="true"]', { hasText: 'Student projects' }).waitFor();
  await page.locator('#mw-search').fill('forge');
  assert.ok(await links.count() < 10);
  assert.match(await links.first().innerText(), /Forge/);
  assert.equal(await page.locator('.mw-links a[href$="/forge.html"]').count(), 1);
  assert.equal(await page.locator('.mw-kinds [aria-pressed="true"]').count(), 0);
  await kind('Music').click();
  assert.equal(await page.locator('#mw-search').inputValue(), '');
  await page.locator('#mw-search').fill('forge');
  await page.locator('#mw-search').press('Enter');
  await page.waitForURL(/\/forge\.html/);
  await page.goBack();
  await page.locator('#mw-search').waitFor();
  assert.equal(drive.calls.length, 0);
  assert.deepEqual(page.errors, []);
});

test('a list that fails to load is tried again, then the page says part is missing', async (t) => {
  const page = await device(t, new FakeDrive(), { clientId: '' });
  let homeTries = 0;
  await page.route('**/index.html', (route) => (homeTries++ ? route.continue() : route.abort()));
  await page.route('**/apps/manifest.json', (route) => route.fulfill({ status: 503, body: '' }));
  await page.reload();
  await page.locator('#mw-missing').waitFor();
  await page.getByRole('button', { name: 'Music', exact: true }).waitFor(); // the homepage came on the second try
  assert.equal(await page.getByRole('button', { name: 'Student projects', exact: true }).count(), 0);
  assert.ok(await page.locator('.mw-links a').count() > 10);
  assert.deepEqual(page.errors, []);
});

test('projects of every kind reach a second device; settings stay behind', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive, { work: 'A' });
  await signIn(laptop, true);
  const phone = await device(t, drive, { phone: true });
  await signIn(phone, undefined);
  const got = await phone.evaluate(read);
  assert.deepEqual({ ...got, theme: 0 }, { song: 'A', theme: 0, music: { title: 'A', take: 100000, kind: 'Int16Array' }, sites: ['A'] });
  assert.notEqual(got.theme, 'A');
  assert.equal(drive.of('pack').length, 1);
  // Changes go back, a deletion follows, and an unchanged recording isn't sent twice.
  await put(phone, 'B');
  await phone.evaluate(() => new Promise((ok) => { const r = indexedDB.open('classroomos-web-studio'); r.onsuccess = () => { const tx = r.result.transaction('projects', 'readwrite'); tx.objectStore('projects').put({ id: 'site-2', title: 'Two' }); tx.objectStore('projects').delete('site-A'); tx.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await sync(phone);
  await sync(laptop);
  const back = await laptop.evaluate(read);
  assert.equal(back.song, 'B');
  assert.deepEqual(back.sites, ['Two']);
  assert.equal(drive.of('pack').length, 1);
  assert.deepEqual([...laptop.errors, ...phone.errors], []);
});

test('when both devices changed the same thing nothing is replaced until you choose, and the other copy can come back', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive, { work: 'A' });
  await signIn(laptop, true);
  const phone = await device(t, drive, { phone: true });
  await signIn(phone);
  await put(laptop, 'laptop'); await sync(laptop);
  await put(phone, 'phone'); await sync(phone);
  assert.equal((await phone.evaluate(read)).song, 'phone');
  assert.equal(await card(phone, 'fake-book').getAttribute('data-state'), 'clash');
  await card(phone, 'fake-book').getByRole('button', { name: 'Use my Drive’s' }).click();
  await card(phone, 'fake-book').locator('summary').waitFor();
  await state(phone, 'idle');
  assert.equal((await phone.evaluate(read)).song, 'laptop');
  await card(phone, 'fake-book').locator('summary').click();
  await card(phone, 'fake-book').getByRole('button', { name: /Bring back/ }).click();
  await phone.getByText('Fake Book was brought back.').waitFor();
  assert.equal((await phone.evaluate(read)).song, 'phone');
  await sync(laptop);
  assert.equal((await laptop.evaluate(read)).song, 'phone');
  assert.equal(await card(phone, 'fake-book').locator('details li').count(), 2);
});

test('a tool open in another tab is not changed underneath the student', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive, { work: 'A' });
  await signIn(laptop, true);
  const phone = await device(t, drive);
  await signIn(phone);
  await put(laptop, 'newer'); await sync(laptop);
  const tab = await phone.context().newPage();
  await tab.goto(`${SITE}/lessons/music/theory/fake-book.html`, { waitUntil: 'load' });
  const before = (await phone.evaluate(() => localStorage.getItem('fakebook:v1')));
  await sync(phone);
  const s = await card(phone, 'fake-book').getAttribute('data-state');
  assert.ok(['open', 'clash'].includes(s), s); // the page may save its own defaults, which is a change too
  assert.equal(await phone.evaluate(() => localStorage.getItem('fakebook:v1')), before);
});

test('work is copied up from a tool’s own page', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive, { work: 'A' });
  await signIn(page, true);
  await page.goto(`${SITE}/music-lab.html`);
  await page.waitForTimeout(1000);
  await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('classroomos-music-lab-daw'); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ title: 'New song' }, 'extra'); tx.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const saved = () => drive.of('tool').find((f) => f.appProperties.tool === 'music-lab').body.toString().includes('New song');
  for (let i = 0; i < 60 && !saved(); i++) await page.waitForTimeout(100);
  assert.ok(saved());
});

test('clearing the browser, or tidying a file out of Drive, never deletes the other copy', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive, { work: 'A' });
  await signIn(page, true);
  await page.evaluate(() => new Promise((ok) => { localStorage.removeItem('fakebook:v1'); const r = indexedDB.deleteDatabase('classroomos-music-lab-daw'); r.onsuccess = ok; }));
  await sync(page);
  const back = await page.evaluate(read);
  assert.equal(back.song, 'A');
  assert.equal(back.music.title, 'A');
  drive.of('tool').find((f) => f.appProperties.tool === 'fake-book').trashed = true;
  await sync(page);
  assert.equal((await page.evaluate(read)).song, 'A');
  assert.equal(drive.of('tool').filter((f) => f.appProperties.tool === 'fake-book').length, 1);
});

test('shared computer: “not mine” is never copied, and clearing removes only what is safe in Drive', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive, { work: 'first' });
  drive.account = 'student-2';
  await signIn(page, false);
  assert.equal(drive.of('tool').filter((f) => f.owner === 'student-2').length, 0);
  assert.equal((await page.evaluate(read)).song, 'first');
  await page.getByRole('button', { name: 'Turn off', exact: true }).click();

  drive.account = 'student-1';
  await signIn(page, true);
  assert.ok(drive.of('tool').some((f) => f.owner === 'student-1'));
  await page.getByRole('button', { name: 'Turn off and clear' }).click();
  await page.getByText('Your work was removed from this device.').waitFor();
  const left = await page.evaluate(read);
  assert.equal(left.song, null);
  assert.deepEqual(left.sites, []);
  await signIn(page);
  assert.equal((await page.evaluate(read)).music.title, 'first');
});

test('losing the connection part way loses nothing', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive, { work: 'A' });
  await signIn(page, true);
  await put(page, 'offline work');
  drive.down = true;
  await page.getByRole('button', { name: 'Sync now' }).click();
  await page.getByText('Couldn’t reach Google Drive').waitFor();
  drive.down = false;
  await sync(page);
  const file = JSON.parse(drive.of('tool').find((f) => f.appProperties.tool === 'fake-book').body);
  assert.match(file.items['ls|fakebook:v1'].j, /offline work/);
});
