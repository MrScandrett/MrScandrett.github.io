// The reader's Google Drive sync on two "devices", against a stand-in Drive (tests/helpers/fake-drive.mjs).
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { FakeDrive } from '../helpers/fake-drive.mjs';

const READER = 'http://127.0.0.1:8080/reader.html';
let browser, epub;

before(async () => {
  browser = await chromium.launch({ executablePath: findChromium() });
  const zip = new JSZip();
  const chapters = [0, 1, 2].map((n) => `c${n}`);
  zip.file('mimetype', 'application/epub+zip');
  zip.file('META-INF/container.xml', '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="p.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file('p.opf', `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="x"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="x">t</dc:identifier><dc:title>The Lighthouse Test</dc:title><dc:creator>A. Writer</dc:creator></metadata><manifest>${chapters.map((c) => `<item id="${c}" href="${c}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${chapters.map((c) => `<itemref idref="${c}"/>`).join('')}</spine></package>`);
  chapters.forEach((c, n) => zip.file(`${c}.xhtml`, `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${c}</title></head><body><h1>Chapter ${n + 1}</h1>${Array.from({ length: 40 }, (_, i) => `<p>Chapter ${n + 1} paragraph ${i}. ${'The lamp turned slowly over the water. '.repeat(8)}</p>`).join('')}</body></html>`));
  epub = await zip.generateAsync({ type: 'nodebuffer' });
});
after(() => browser?.close());

const BOOK = () => ({ name: 'lighthouse.epub', mimeType: 'application/epub+zip', buffer: epub });
async function device(t, drive, { signIn = true, phone = false, clientId } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...(phone ? { viewport: { width: 390, height: 844 } } : {}) });
  t.after(() => context.close());
  await drive.attach(context, clientId);
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(READER);
  if (signIn) {
    await page.getByRole('button', { name: 'Sync with Google Drive' }).click();
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    await synced(page);
  }
  return page;
}
const synced = (page) => page.locator('#rdDrive[data-state="idle"]').waitFor();
const opened = (page) => page.locator('#rdPage h1, #rdPage h2, #rdPage p').first().waitFor();
async function addBook(page) {
  await page.locator('#rdFileInput').setInputFiles(BOOK());
  await page.waitForURL(/file=/);
  await opened(page);
}
const until = async (check, what) => { for (let i = 0; i < 100; i++) { if (await check()) return; await new Promise((r) => setTimeout(r, 100)); } assert.fail(`timed out: ${what}`); };
async function shelf(page) { await page.goto(READER); await synced(page); }
const place = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('reader:pos:local:')))));
async function readTo(page, chapter) {
  await page.waitForTimeout(500);
  while ((await place(page))?.i !== chapter) { await page.locator('#rdNext').click(); await page.waitForTimeout(500); }
  await page.evaluate(() => scrollTo(0, 1500));
  await page.waitForTimeout(600);
}

test('without a client ID the reader never mentions Drive or contacts Google', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive, { signIn: false, clientId: '' });
  await page.locator('#rdShelf').waitFor();
  assert.equal(await page.locator('#rdDrive').isVisible(), false);
  await addBook(page);
  assert.equal(drive.calls.length, 0);
  assert.deepEqual(page.errors, []);
});

test('a book and its place, bookmark and later deletion go from laptop to phone and back', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive);
  await addBook(laptop);
  await until(() => drive.of('book').length === 1, 'the book is copied');
  assert.ok(drive.of('book')[0].body.equals(epub));
  await readTo(laptop, 1);
  await laptop.locator('#rdMarkBtn').click();
  const left = await place(laptop);
  await shelf(laptop);

  const phone = await device(t, drive, { phone: true });
  await phone.getByText('In your Drive, not downloaded').waitFor();
  await phone.locator('.rd-mine-go').click();
  await opened(phone);
  await phone.waitForTimeout(700);
  const arrived = await place(phone);
  assert.equal(arrived.i, 1);
  assert.ok(Math.abs(arrived.b - left.b) <= 1, `paragraph ${arrived.b}, expected ${left.b}`);
  assert.equal(await phone.locator('#rdMarkBtn').getAttribute('aria-pressed'), 'true');

  await phone.locator('#rdMarkBtn').click(); // take the bookmark off
  await readTo(phone, 2);
  await shelf(phone);

  await laptop.locator('.rd-mine-go').click(); // the newest place is fetched before the book opens
  await opened(laptop);
  await laptop.waitForTimeout(700);
  assert.equal((await place(laptop)).i, 2);
  assert.equal(await laptop.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('reader:marks:local:')))), '[]');
  assert.equal(drive.of('book').length, 1);
  assert.equal(drive.of('folder').length, 1);
  assert.deepEqual([...laptop.errors, ...phone.errors], []);
});

test('an open book offers the place reached on another device', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive);
  await addBook(laptop);
  await until(() => drive.of('book').length === 1, 'the book is copied');
  const phone = await device(t, drive, { phone: true });
  await phone.locator('.rd-mine-go').click();
  await opened(phone);
  await readTo(phone, 2);
  await shelf(phone);
  await laptop.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await laptop.getByRole('button', { name: 'Go there' }).click();
  await laptop.waitForTimeout(900);
  assert.equal((await place(laptop)).i, 2);
});

test('when sign-in runs out books still open, and an old place does not beat a newer one', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive);
  await addBook(laptop);
  await until(() => drive.of('book').length === 1, 'the book is copied');
  await shelf(laptop);
  const phone = await device(t, drive, { phone: true });
  await phone.locator('.rd-mine-go').click();
  await opened(phone);
  await readTo(phone, 2);
  await shelf(phone);

  drive.expireAll();
  await laptop.evaluate(() => sessionStorage.clear());
  await laptop.locator('.rd-mine-go').click();
  await opened(laptop);
  await laptop.waitForTimeout(700); // saves the old place, with a newer clock time
  await laptop.goto(READER);
  await laptop.getByRole('button', { name: 'Reconnect' }).click();
  await synced(laptop);
  assert.equal((await place(laptop)).i, 2);
});

test('on a shared computer, one student’s books do not go to the next student’s Drive', async (t) => {
  const drive = new FakeDrive();
  const page = await device(t, drive);
  await addBook(page);
  await until(() => drive.of('book').length === 1, 'the book is copied');
  await shelf(page);
  await page.getByRole('button', { name: 'Turn off' }).click();
  drive.account = 'student-2';
  await page.getByRole('button', { name: 'Sync with Google Drive' }).click();
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await synced(page);
  const theirs = () => drive.of('book').filter((f) => f.owner === 'student-2').length;
  assert.equal(theirs(), 0);
  assert.deepEqual(Object.keys(JSON.parse(drive.of('places').find((f) => f.owner === 'student-2').body).books), []);
  await page.getByRole('button', { name: /Copy 1 book already here/ }).click();
  await until(() => theirs() === 1, 'copied once asked');
});

test('removing: off the device keeps the Drive copy, off the Drive stays off', async (t) => {
  const drive = new FakeDrive();
  const laptop = await device(t, drive);
  await addBook(laptop);
  await laptop.waitForTimeout(500);
  await laptop.locator('#rdMarkBtn').click();
  await until(() => drive.of('book').length === 1, 'the book is copied');
  await shelf(laptop);
  const phone = await device(t, drive, { phone: true });
  await phone.locator('.rd-mine-go').click();
  await opened(phone);
  await laptop.locator('.rd-mine-del').click();
  await laptop.getByText('In your Drive, not downloaded').waitFor();
  assert.equal(drive.of('book').length, 1);
  assert.equal(Object.values(drive.places().books)[0].marks.length, 1);
  await addBook(laptop); // choosing the file again brings the bookmark back with it
  await laptop.waitForTimeout(500);
  await shelf(laptop);
  assert.equal(Object.values(drive.places().books)[0].marks.length, 1);
  await laptop.locator('.rd-mine-del').click();
  await laptop.getByText('In your Drive, not downloaded').waitFor();
  await laptop.locator('.rd-mine-del').click();
  await until(() => drive.of('book').length === 0, 'the Drive copy is trashed');
  await shelf(phone);
  assert.equal(drive.of('book').length, 0);
  assert.equal(await phone.locator('.rd-mine-go').count(), 1);
});

test('two devices starting at once settle on one folder and one list; trouble is explained', async (t) => {
  const drive = new FakeDrive();
  const [a, b] = await Promise.all([device(t, drive), device(t, drive, { phone: true })]);
  await shelf(a); await shelf(b);
  assert.equal(drive.of('places').length, 1);
  drive.full = true;
  await a.locator('#rdFileInput').setInputFiles(BOOK());
  await a.waitForURL(/file=/);
  await a.goto(READER);
  await a.getByText('Your Google Drive is full').waitFor();
  drive.full = false;
  drive.down = true;
  await a.getByRole('button', { name: 'Sync now' }).click();
  await a.getByText('Couldn’t reach Google Drive').waitFor();
  drive.down = false;
  await a.getByRole('button', { name: 'Sync now' }).click();
  await until(() => drive.of('book').length === 1, 'the book is copied once there is room');
  await synced(a);
  assert.equal(drive.of('book').length, 1);
});
