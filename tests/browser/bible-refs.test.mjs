// "Psalm 23" and "Jude" on the real page: the normal view, every printing, typed references and the lessons' pop-up.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { PRINTINGS } from '../../assets/js/bible-editions.mjs';

const SITE = 'http://127.0.0.1:8080/';
let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium() }); });
after(() => browser?.close());

async function open(t, path, { edition = '', width = 1280 } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 860 }, reducedMotion: 'reduce' });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript((e) => localStorage.setItem('bible:edition', e), edition);
  await page.goto(SITE + path);
  return page;
}
const WRONG = /Psalms,? (?:chapter |· )?(?:\d|chap|[IVXLC]+\b)|chap(?:ter|\.) ?(?:\d|[IVXLC]+\b)|\b(?:Jude|Obadiah|Philemon|[23] John) (?:1\b|I\b)/i;
/** Everything a reader sees or hears that names the place, without the verses themselves or the neighbors. */
const labels = (page) => page.evaluate(() => {
  const words = [document.title];
  for (const e of document.querySelectorAll('header *, main *, #bbPager *')) {
    if (e.closest('.bb-vt, .bb-steps, .bb-vn')) continue;
    for (const a of ['title', 'aria-label']) if (e.getAttribute(a)) words.push(e.getAttribute(a));
    if (e.matches('h1, .bb-crumbs, .rd-run, .bb-ed-head, .bb-pg-ref, #bbRefLabel, .bb-btn, .bb-mark')) words.push(e.textContent.replace(/\s+/g, ' ').trim());
  }
  return words.filter(Boolean);
});

for (const edition of ['', ...Object.keys(PRINTINGS)]) test(`psalms and one-chapter books are named properly: ${edition || 'normal view'}`, async (t) => {
  for (const width of [1280, 390]) for (const [at, name] of [['psalms/23', 'Psalm 23'], ['psalms/119', 'Psalm 119'], ['jude/1', 'Jude'], ['obadiah/1', 'Obadiah']]) {
    const page = await open(t, `bible.html#/read/${at}`, { edition, width });
    await page.waitForSelector('.bb-vt');
    if (edition) await page.waitForFunction(() => [...document.querySelectorAll('.rd-run')].some((e) => e.textContent));
    const all = await labels(page);
    assert.deepEqual(all.filter((w) => WRONG.test(w)), [], `${at} at ${width}`);
    assert.equal(await page.locator('h1').textContent(), name);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  }
});

test('"Jude 3" opens verse 3, and a copied reference reads the same way', async (t) => {
  const page = await open(t, 'bible.html#/go/Jude 3');
  await page.waitForSelector('#v3.is-target');
  assert.match(page.url(), /#\/read\/jude\/1\/3$/);
  assert.match(await page.locator('body').innerText(), /Jude 3 \(BSB\)/);
  await page.goto(`${SITE}bible.html#/go/Psalm 23:1`);
  await page.waitForFunction(() => /Psalm 23:1 \(BSB\)/.test(document.body.innerText));
});

test('the book pages and the book picker use the same words', async (t) => {
  const page = await open(t, 'bible.html#/book/jude');
  await page.waitForSelector('h1');
  const jude = await page.locator('main').innerText();
  assert.match(jude, /Start Jude\b(?! 1)/);
  assert.match(jude, /Jude 22/);
  assert.doesNotMatch(jude, WRONG);
  await page.goto(`${SITE}bible.html#/book/psalms`);
  await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Psalms');
  assert.match(await page.locator('main').innerText(), /150 psalms/);
  await page.locator('#bbPickBtn').click();
  await page.locator('#bbPickInput').fill('jude');
  await page.locator('.bb-pick-book', { hasText: 'Jude' }).click();
  await page.waitForSelector('.bb-vt');
  assert.match(page.url(), /#\/read\/jude\/1$/);
  assert.equal(await page.locator('dialog[open]').count(), 0);
});

test('the pop-up in a Bible lesson says Psalm and Jude too', async (t) => {
  const page = await open(t, 'lessons/bible-studies/psalms.html');
  const look = async (text) => { await page.locator('.bq-toggle, [aria-controls="bq-menu"]').first().click(); await page.locator('#bq-find').fill(text); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('#bq-peek-title')?.textContent); };
  await look('Psalm 23');
  assert.equal(await page.locator('#bq-peek-title').textContent(), 'Psalm 23');
  assert.match(await page.locator('[data-step="1"]').textContent(), /Next psalm/);
  await page.keyboard.press('Escape');
  await look('Jude 3');
  assert.equal(await page.locator('#bq-peek-title').textContent(), 'Jude 3');
  assert.ok(await page.locator('[data-step="1"]').isHidden());
  assert.deepEqual(page.errors, []);
});

test('the ornament stays inside its capital on a short psalm as well as a long chapter', async (t) => {
  for (const edition of ['geneva', 'king1611']) for (const at of ['psalms/23', 'psalms/1', 'genesis/12']) {
    const page = await open(t, `bible.html#/read/${at}`, { edition });
    await page.waitForSelector('.bb-init');
    await page.waitForFunction(() => [...document.querySelectorAll('.rd-run')].some((e) => e.textContent));
    await page.evaluate(() => document.fonts.ready);
    const box = await page.locator('.bb-init').boundingBox();
    const clip = { x: box.x - 4, y: box.y - 34, width: box.width + 8, height: 28 };
    const shot = async () => (await page.screenshot({ clip })).toString('base64');
    const before = await shot();
    await page.addStyleTag({ content: '.bb-init::before { background: none !important; }' });
    const changed = await page.evaluate(async (shots) => { // pixels that plainly differ; a shade or two is only rendering
      const [a, b] = await Promise.all(shots.map(async (data) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
        const c = new OffscreenCanvas(image.width, image.height).getContext('2d'); c.drawImage(image, 0, 0);
        return c.getImageData(0, 0, image.width, image.height).data;
      }));
      return a.filter((v, i) => Math.abs(v - b[i]) > 40).length;
    }, [before, await shot()]);
    assert.equal(changed, 0, `${edition} ${at}: part of the ornament is above the capital`);
    await page.context().close();
  }
});
