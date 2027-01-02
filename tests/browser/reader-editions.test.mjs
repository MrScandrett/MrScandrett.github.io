// The Reader's 1970s paperback edition and its eye-comfort settings, in a real browser.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { sampleEpub } from '../helpers/sample-epub.mjs';

const READER = 'http://127.0.0.1:8080/reader.html';
let browser, epub;
before(async () => { [browser, epub] = await Promise.all([chromium.launch({ executablePath: findChromium() }), sampleEpub()]); });
after(() => browser?.close());

async function open(t, { edition = 'paperback70', width = 1280, height = 800, settings = {}, clock = false, ...options } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  if (clock) await page.clock.install({ time: new Date('2027-01-05T12:00:00') });
  await page.addInitScript((saved) => { if (!localStorage.getItem('seeded')) for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); }, { seeded: '1', 'reader:mode': 'paper', 'reader:edition': edition, ...settings });
  await page.goto(READER);
  await page.locator('#rdFileInput').setInputFiles({ name: 'station.epub', mimeType: 'application/epub+zip', buffer: epub });
  await page.waitForURL(/file=/);
  await ready(page);
  return page;
}
const ready = async (page) => { await page.locator('#rdPage p').first().waitFor(); await page.waitForFunction(() => !document.documentElement.dataset.readerEdition || document.querySelector('#rdFolioLeft').textContent); };
const state = (page) => page.evaluate(() => {
  const el = document.querySelector('#rdPage');
  const box = el.getBoundingClientRect();
  const seen = [...el.querySelectorAll('p, h2')].filter((p) => [...p.getClientRects()].some((r) => r.left >= box.left - 1 && r.right <= box.right + 1));
  const stride = (parseInt(document.querySelector('#rdBook').style.getPropertyValue('--bk-column')) + parseInt(document.querySelector('#rdBook').style.getPropertyValue('--bk-gap')));
  return { folio: Number(document.querySelector('#rdFolioLeft').textContent), chapter: document.querySelector('#rdChapterPos').textContent, seen: seen.map((p) => p.id || p.localName), offset: el.scrollLeft % stride, spread: document.querySelector('#rdBook').dataset.spread };
});
const until = (page, check, arg) => page.waitForFunction(check, arg, { timeout: 8000 });

test('pages turn by key and corner, run on into the next chapter and come back to its last page', async (t) => {
  const page = await open(t);
  const first = await state(page);
  assert.equal(first.spread, '2');
  assert.equal(first.folio, 2);
  await page.keyboard.press('ArrowRight');
  const second = await state(page);
  assert.equal(second.folio, 4);
  assert.notDeepEqual(second.seen, first.seen);
  await page.locator('#rdPageBack').click();
  assert.deepEqual(await state(page), first);
  let last;
  for (let i = 0; i < 40 && /^Chapter 1/.test((await state(page)).chapter); i++) { last = await state(page); assert.equal(last.offset, 0); await page.keyboard.press(' '); await page.waitForTimeout(60); }
  const next = await state(page);
  assert.match(next.chapter, /^Chapter 2/);
  assert.equal(next.folio, last.folio + 2);
  await page.keyboard.press('PageUp');
  await until(page, () => /^Chapter 1/.test(document.querySelector('#rdChapterPos').textContent));
  assert.deepEqual((await state(page)).seen, last.seen);
  assert.deepEqual(page.errors, []);
});

test('the open page survives a reload, and switching editions keeps the place', async (t) => {
  const page = await open(t);
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  const before = await state(page);
  await page.waitForTimeout(450);
  for (let i = 0; i < 2; i++) { await page.reload(); await ready(page); assert.deepEqual((await state(page)).seen, before.seen, `reload ${i + 1}`); }
  await page.locator('#rdSetBtn').click();
  await page.locator('[data-edition=""]').click();
  await until(page, () => scrollY > 200);
  const top = await page.evaluate(() => [...document.querySelectorAll('#rdPage p[id]')].find((p) => p.getBoundingClientRect().bottom > 80).id);
  assert.ok(before.seen.includes(top), `${top} in ${before.seen}`);
  assert.equal(await page.locator('#rdBook').getAttribute('data-spread'), null);
  await page.locator('[data-edition="paperback70"]').click();
  await until(page, () => document.querySelector('#rdBook').dataset.spread);
  await page.waitForTimeout(150);
  assert.ok((await state(page)).seen.includes(top));
});

test('search, links and larger text land on a whole page that shows them', async (t) => {
  const page = await open(t);
  await page.keyboard.press('/');
  await page.locator('#rdSearchInput').fill('phosphorescent marker of chapter 1');
  await page.keyboard.press('Enter');
  await page.locator('#rdSearchList button').first().click();
  await until(page, () => { const el = document.querySelector('#bk-mark0'); const box = document.querySelector('#rdPage').getBoundingClientRect(); const r = el.getClientRects()[0]; return r.left >= box.left - 1 && r.right <= box.right + 1; });
  await page.keyboard.press('Escape');
  await page.locator('#bk-mark0 a').click();
  await until(page, () => /^Chapter 3/.test(document.querySelector('#rdChapterPos').textContent));
  assert.ok((await state(page)).seen.includes('bk-p2'));
  await page.locator('#rdSetBtn').click();
  for (let i = 0; i < 4; i++) await page.locator('[data-size="1"]').click();
  await page.waitForTimeout(250);
  const big = await state(page);
  assert.equal(big.offset, 0);
  assert.ok(big.seen.length);
});

test('tabbing to a link on a later page opens that page squarely', async (t) => {
  const page = await open(t);
  await page.evaluate(() => document.querySelector('#bk-mark0 a').focus());
  await until(page, () => Number(document.querySelector('#rdFolioLeft').textContent) > 2);
  const now = await state(page);
  assert.equal(now.offset, 0);
  assert.ok(now.seen.includes('bk-mark0'));
});

test('a phone shows one page, turns on a swipe, and never scrolls sideways', async (t) => {
  const page = await open(t, { width: 390, height: 844, hasTouch: true, isMobile: true });
  const first = await state(page);
  assert.equal(first.spread, '1');
  const swipe = (from, to) => page.evaluate(([a, b]) => {
    const book = document.querySelector('#rdBook');
    const touch = (x) => new Touch({ identifier: 1, target: book, clientX: x, clientY: 400 });
    book.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(a)], changedTouches: [touch(a)], bubbles: true }));
    book.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [touch(b)], bubbles: true }));
  }, [from, to]);
  await swipe(300, 100);
  assert.equal((await state(page)).folio, first.folio + 1);
  await swipe(100, 300);
  assert.equal((await state(page)).folio, first.folio);
  await swipe(200, 220);
  assert.equal((await state(page)).folio, first.folio);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('the turning leaf is a true copy of the page, and goes away', async (t) => {
  const page = await open(t, { reducedMotion: 'no-preference' });
  const report = await page.evaluate(async () => {
    const lines = (el, origin) => { const box = el.getBoundingClientRect(); const out = []; const walk = document.createTreeWalker(el, 4); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 3 && q.left >= box.left - 2 && q.right <= box.right + 2) out.push(`${Math.round(q.left - origin)},${Math.round(q.top)}`); } return out; };
    const left = document.querySelector('#rdBook').getBoundingClientRect().left;
    const results = [];
    for (let i = 0; i < 6; i++) {
      const was = lines(document.querySelector('#rdPage'), left);
      document.querySelector('#rdPageForward').click();
      const held = document.querySelector('.is-held .rd-copy');
      const copied = lines(held, left);
      results.push([copied.length, copied.filter((l) => !was.includes(l)).length]);
    }
    return results;
  });
  for (const [copied, wrong] of report) { assert.ok(copied > 5, JSON.stringify(report)); assert.equal(wrong, 0); }
  await page.waitForFunction(() => !document.querySelector('.rd-turning'));
});

test('one tap sets the light, it is remembered, and text stays easy to read in all of them', async (t) => {
  const page = await open(t);
  for (const edition of ['paperback70', '']) {
    await page.locator('#rdSetBtn').click();
    await page.locator(`[data-edition="${edition}"]`).click();
    for (const light of ['day', 'evening', 'bedtime', 'sore']) {
      await page.locator(`[data-light="${light}"]`).click();
      assert.equal(await page.locator(`[data-light="${light}"]`).getAttribute('aria-pressed'), 'true');
      await page.waitForTimeout(400);
      const contrast = await page.evaluate(() => {
        const rgb = (s) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const sheet = document.querySelector('#rdLight');
        const light = sheet.hidden ? [255, 255, 255] : rgb(getComputedStyle(sheet).backgroundColor);
        const lum = (c) => c.map((v, i) => (v * light[i]) / 65025).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        const book = document.querySelector('#rdBook');
        const a = lum(rgb(getComputedStyle(document.querySelector('#rdPage p')).color));
        const b = lum(rgb(getComputedStyle(book.dataset.spread ? book : document.querySelector('#rdPage')).backgroundColor));
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      assert.ok(contrast >= 7, `${edition || 'screen'} ${light}: ${contrast.toFixed(1)}`);
    }
    await page.locator('#rdSettingsClose').click();
  }
  await page.reload();
  await ready(page);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.readerMode), 'dusk');
  assert.equal(await page.locator('#rdLight').isVisible(), true);
});

test('eye breaks come after twenty minutes of reading and leave by themselves', async (t) => {
  const page = await open(t, { clock: true, settings: { 'reader:comfort': '{"breaks":true,"evening":true}' } });
  assert.equal(await page.locator('#rdLight').isVisible(), false); // noon
  await page.clock.runFor('19:50');
  assert.equal(await page.locator('#rdBreak').isVisible(), false);
  await page.clock.runFor('00:15');
  assert.equal(await page.locator('#rdBreak').isVisible(), true);
  await page.clock.runFor('00:25');
  assert.equal(await page.locator('#rdBreak').isVisible(), false);
  await page.clock.setSystemTime(new Date('2027-01-05T20:00:00'));
  await page.clock.runFor('01:05');
  assert.equal(await page.locator('#rdLight').isVisible(), true); // evening
});
