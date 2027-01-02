// The Bible reader's famous printings and its eye-comfort settings, in a real browser.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BIBLE = 'http://127.0.0.1:8080/bible.html';
let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium() }); });
after(() => browser?.close());

async function open(t, hash, { edition = 'king1611', tr = 'kjv', width = 1440, height = 900, settings = {}, ...options } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript((saved) => { if (!localStorage.getItem('seeded')) for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); },
    { seeded: '1', 'reader:mode': 'paper', 'bible:edition': edition, 'bible:progress:v1': JSON.stringify({ tr }), ...settings });
  await page.goto(`${BIBLE}#/read/${hash}`);
  await ready(page);
  return page;
}
const ready = (page) => page.waitForFunction(() => document.querySelector('.bb-vt') && (!document.documentElement.dataset.readerEdition || document.querySelector('#bbBook .rd-run').textContent));
const at = (page, ref) => page.waitForFunction((r) => document.querySelector('#bbRefLabel').textContent === r && document.querySelector('.bb-vt'), ref, { timeout: 8000 });
const state = (page) => page.evaluate(() => {
  const el = document.querySelector('#bbBook .bb-text');
  const box = el.getBoundingClientRect();
  const css = document.querySelector('#bbBook').style;
  return {
    seen: [...el.querySelectorAll('.bb-v')].filter((v) => [...v.getClientRects()].some((r) => r.width && r.left >= box.left - 1 && r.right <= box.right + 2)).map((v) => Number(v.dataset.v)),
    offset: el.scrollLeft % (parseInt(css.getPropertyValue('--bk-column')) + parseInt(css.getPropertyValue('--bk-gap'))),
    spread: document.querySelector('#bbBook').dataset.spread, cols: document.querySelector('#bbBook').dataset.cols,
  };
});

test('every verse of a chapter is reached by turning pages, then the next chapter opens and the last is marked read', async (t) => {
  const page = await open(t, 'john/3');
  const first = await state(page);
  assert.deepEqual([first.spread, first.cols, first.seen[0]], ['2', '2', 1]);
  const seen = new Set();
  let last;
  for (let i = 0; i < 12 && (await page.locator('#bbRefLabel').textContent()) === 'John 3'; i++) {
    last = await state(page);
    assert.equal(last.offset, 0);
    last.seen.forEach((v) => seen.add(v));
    await page.keyboard.press(i % 2 ? 'ArrowRight' : ' ');
    await page.waitForTimeout(80);
  }
  assert.equal(seen.size, 36);
  await at(page, 'John 4');
  assert.equal((await state(page)).seen[0], 1);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('bible:progress:v1')).read.john), [3]);
  await page.locator('#bbBook .rd-turn.is-back').click();
  await at(page, 'John 3');
  assert.deepEqual((await state(page)).seen, last.seen);
  assert.deepEqual(page.errors, []);
});

test('a linked verse opens on its page, and the place survives a resize, bigger text and a new printing', async (t) => {
  const page = await open(t, 'romans/8/28');
  assert.ok((await state(page)).seen.includes(28));
  const holds = async (what) => { await page.waitForTimeout(250); const now = await state(page); assert.equal(now.offset, 0, what); assert.ok(now.seen.includes(28), `${what}: 28 not in ${now.seen}`); };
  await page.setViewportSize({ width: 820, height: 1000 });
  await holds('resize');
  await page.click('#bbDisplayBtn');
  for (let i = 0; i < 5; i++) await page.click('#bbSizeInc');
  await holds('bigger text');
  await page.click('[data-edition="doves"]');
  await holds('doves');
  await page.click('[data-edition=""]');
  await page.waitForFunction(() => !document.querySelector('#bbBook') && document.querySelector('.bb-vt'));
  assert.equal(await page.evaluate(() => document.documentElement.dataset.readerEdition), undefined);
  assert.deepEqual(page.errors, []);
});

test('the words are untouched by the large capital, and verses can still be chosen', async (t) => {
  const page = await open(t, 'genesis/1', { edition: 'doves' });
  const printed = await page.locator('#v1 .bb-vt').textContent();
  const source = await page.evaluate(async () => (await (await fetch('assets/data/bible/kjv/genesis.json')).json()));
  assert.equal(printed, (Array.isArray(source) ? source : source.chapters)[0][0]);
  await page.locator('#v4 .bb-vn').click();
  assert.match(await page.locator('#bbSelRef').textContent(), /Genesis 1:4 \(KJV\)/);
});

test('a short psalm opens as one page shared by both columns', async (t) => {
  const page = await open(t, 'psalms/23', { edition: 'baskerville' });
  const now = await state(page);
  assert.deepEqual([now.spread, now.cols, now.seen], ['1', '2', [1, 2, 3, 4, 5, 6]]);
  const [a, b] = await page.evaluate(() => ['#v1', '#v6'].map((id) => document.querySelector(id).getClientRects()[0].left));
  assert.ok(b > a + 200);
});

test('the turning leaf is a true copy of both columns, and goes away', async (t) => {
  const page = await open(t, 'psalms/119', { edition: 'geneva', tr: 'gen', reducedMotion: 'no-preference' });
  const report = await page.evaluate(async () => {
    const lines = (el, origin) => { const box = el.getBoundingClientRect(); const out = []; const walk = document.createTreeWalker(el, 4); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 3 && q.left >= box.left - 2 && q.right <= box.right + 2) out.push(`${Math.round(q.left - origin)},${Math.round(q.top)}`); } return out; };
    const left = document.querySelector('#bbBook').getBoundingClientRect().left;
    const results = [];
    for (let i = 0; i < 4; i++) {
      const was = lines(document.querySelector('#bbBook > .bb-text'), left);
      document.querySelector('#bbBook .rd-turn.is-forward').click();
      const copied = lines(document.querySelector('.is-held .rd-copy'), left);
      results.push([copied.length, copied.filter((l) => !was.includes(l)).length]);
      await new Promise((r) => setTimeout(r, 750));
    }
    return { results, left: document.querySelectorAll('.rd-turning').length };
  });
  assert.equal(report.left, 0);
  for (const [copied, wrong] of report.results) { assert.ok(copied > 20, JSON.stringify(report)); assert.equal(wrong, 0, JSON.stringify(report)); }
});

test('a phone shows one column, turns on a swipe or an edge tap, and never scrolls sideways', async (t) => {
  const page = await open(t, 'john/3', { width: 390, height: 844, hasTouch: true, isMobile: true });
  const first = await state(page);
  assert.deepEqual([first.spread, first.cols], ['1', '1']);
  await page.evaluate(() => {
    const book = document.querySelector('#bbBook');
    const touch = (x) => new Touch({ identifier: 1, target: book, clientX: x, clientY: 400 });
    book.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(300)], changedTouches: [touch(300)], bubbles: true }));
    book.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [touch(100)], bubbles: true }));
  });
  assert.ok((await state(page)).seen[0] > 1);
  await page.touchscreen.tap(30, 420);
  assert.deepEqual((await state(page)).seen, first.seen);
  assert.equal(await page.locator('.bb-v.is-selected').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('text stays easy to read in every printing, page color and light', async (t) => {
  const page = await open(t, 'genesis/1');
  const low = await page.evaluate(async () => {
    const rgb = (c) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const bad = [];
    const check = (name) => {
      const light = document.querySelector('#rdLight');
      const tint = light.hidden ? [255, 255, 255] : rgb(light.style.backgroundColor);
      const seen = (c) => rgb(c).map((v, i) => (v * tint[i]) / 255);
      const book = document.querySelector('#bbBook');
      const paper = seen(getComputedStyle(book || document.querySelector('.bb-text')).backgroundColor);
      const words = ratio(seen(getComputedStyle(document.querySelector('#v2 .bb-vt')).color), paper);
      const number = ratio(seen(getComputedStyle(document.querySelector('#v2 .bb-vn')).color), paper);
      if (words < 7 || (book && number < 4.5)) bad.push(`${name}: words ${words.toFixed(1)}, number ${number.toFixed(1)}`);
    };
    document.querySelector('#bbDisplayBtn').click();
    for (const edition of ['', 'gutenberg', 'geneva', 'king1611', 'baskerville', 'doves', 'india']) {
      document.querySelector(`[data-edition="${edition}"]`).click();
      await new Promise((r) => setTimeout(r, 300));
      for (const light of ['day', 'evening', 'bedtime', 'sore']) { document.querySelector(`[data-light="${light}"]`).click(); await new Promise((r) => setTimeout(r, 260)); check(`${edition || 'screen'} ${light}`); }
      document.querySelector('[data-light="day"]').click();
      document.querySelector('[data-mode="night"]').click();
      await new Promise((r) => setTimeout(r, 260));
      check(`${edition || 'screen'} night`);
    }
    return bad;
  });
  assert.deepEqual(low, []);
});

test('changing the page color leaves no stale ink behind', async (t) => {
  const page = await open(t, 'john/3', { edition: '', reducedMotion: 'no-preference' });
  const ink = () => page.evaluate(() => getComputedStyle(document.querySelector('#v2 .bb-vt')).color);
  const day = await ink();
  await page.click('#bbDisplayBtn');
  for (const mode of ['ember', 'dusk', 'night', 'dusk', 'paper']) { await page.click(`[data-mode="${mode}"]`); await page.waitForTimeout(350); if (mode === 'dusk') assert.equal(await ink(), 'rgb(14, 10, 5)'); }
  assert.equal(await ink(), day);
});

const PICTURES = { 'bible:pictures': 'on' };

test('pictures stay whole, in proportion and inside a column in every printing, before and after they load', async (t) => {
  const page = await open(t, 'luke/2', { tr: 'bsb', settings: PICTURES });
  await page.click('#bbDisplayBtn');
  for (const edition of ['gutenberg', 'geneva', 'king1611', 'baskerville', 'doves', 'india']) {
    await page.click(`[data-edition="${edition}"]`);
    await page.waitForFunction((e) => document.documentElement.dataset.readerEdition === e && document.querySelectorAll('#bbBook .bb-pic').length === 7, edition);
    await page.waitForTimeout(250);
    const bad = await page.evaluate(() => {
      const box = document.querySelector('#bbBook .bb-text').getBoundingClientRect();
      const column = parseInt(document.querySelector('#bbBook').style.getPropertyValue('--bk-column'));
      return [...document.querySelectorAll('#bbBook .bb-pic')].filter((f) => {
        const r = f.getBoundingClientRect();
        const img = f.querySelector('img');
        const i = img.getBoundingClientRect();
        return f.getClientRects().length !== 1 || r.width > column + 2 || r.top < box.top - 2 || r.bottom > box.bottom + 2 || Math.abs(i.width / i.height - img.getAttribute('width') / img.getAttribute('height')) > 0.03;
      }).map((f) => f.dataset.pic);
    });
    assert.deepEqual(bad, [], edition);
  }
});

test('a picture on the first verse leaves the capital and the words alone', async (t) => {
  const page = await open(t, '1-kings/6', { settings: PICTURES });
  assert.ok(await page.locator('#bbBook .bb-pic').count());
  assert.equal(await page.locator('#bbBook > .bb-text .bb-init').count(), 1);
  assert.match(await page.locator('#v1 .bb-vt').textContent(), /^And it came to pass/);
  assert.ok((await state(page)).seen.includes(1));
});

test('the gallery opens over the book with the night light on it, leaves the page alone, and comes back', async (t) => {
  const page = await open(t, 'luke/2', { tr: 'bsb', settings: { ...PICTURES, 'reader:comfort': '{"warm":60,"dim":30}' } });
  await page.keyboard.press('ArrowRight');
  const before = await state(page);
  const pic = page.locator('[data-pic="luke-2-the-shepherds-worship-jesus"] button').last();
  await pic.click();
  await page.waitForSelector('.bb-gal[open]');
  const [light, over] = await page.evaluate(() => [getComputedStyle(document.querySelector('#rdLight')).backgroundColor, getComputedStyle(document.querySelector('.bb-gal'), '::after').backgroundColor]);
  assert.equal(over, light);
  assert.notEqual(light, 'rgb(255, 255, 255)');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.bb-gal-title').textContent === 'Jesus presented in the temple');
  await page.keyboard.press('Escape');
  assert.deepEqual(await state(page), before);
  await pic.click();
  await page.waitForSelector('.bb-gal[open]');
  await page.evaluate(() => { document.querySelector('.bb-gal-jump').value = 'john'; document.querySelector('.bb-gal-jump').dispatchEvent(new Event('change')); });
  const wanted = await page.locator('.bb-gal-read').textContent();
  await page.click('.bb-gal-read');
  await page.waitForFunction(() => document.querySelector('#bbRefLabel').textContent.startsWith('John') && document.querySelector('.bb-vt'));
  await page.waitForTimeout(200);
  assert.ok((await state(page)).seen.includes(Number(wanted.split(':')[1])), wanted);
  assert.deepEqual(page.errors, []);
});

test('turning pictures on and off keeps the place, and a phone tap on one opens it without turning', async (t) => {
  const page = await open(t, 'luke/2/28', { tr: 'bsb', width: 390, height: 844, hasTouch: true, isMobile: true });
  const button = page.locator('.bb-chap-foot button', { hasText: 'Pictures' });
  for (const on of [true, false, true]) {
    await button.click();
    await page.waitForFunction((n) => document.querySelectorAll('#bbBook .bb-pic').length === n, on ? 7 : 0);
    await page.waitForTimeout(200);
    assert.ok((await state(page)).seen.includes(28), String(on));
  }
  const before = await state(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  const shown = page.locator('[data-pic="luke-2-jesus-presented-in-the-temple"] button');
  if (!(await shown.evaluate((b) => b.getBoundingClientRect().left >= 0 && b.getBoundingClientRect().right <= innerWidth))) await page.click('#bbBook .rd-turn.is-back');
  const now = await state(page);
  const box = await shown.boundingBox();
  await page.touchscreen.tap(box.x + 8, box.y + box.height / 2);
  await page.waitForSelector('.bb-gal[open]');
  assert.deepEqual(await state(page), now);
  assert.ok(before.seen.length);
});

test('the turning leaf carries its pictures, already drawn', async (t) => {
  const page = await open(t, 'luke/2', { tr: 'bsb', reducedMotion: 'no-preference', settings: PICTURES });
  await page.waitForTimeout(600);
  const report = await page.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 3; i++) { // the fourth turn runs on into the next chapter
      const box = document.querySelector('#bbBook').getBoundingClientRect();
      const inside = (img) => { const r = img.getBoundingClientRect(); return r.left >= box.left && r.right <= box.right; };
      const was = [...document.querySelectorAll('#bbBook > .bb-text img')].filter(inside).map((m) => m.src);
      document.querySelector('#bbBook .rd-turn.is-forward').click();
      const copies = [...document.querySelectorAll('#bbBook .rd-copy img')]; // the held page and the leaf that lifts
      await new Promise((r) => setTimeout(r, 60));
      const copied = copies.filter((m) => m.isConnected);
      out.push({ missing: was.filter((s) => !copies.some((m) => m.src === s)).length, blank: copied.filter((m) => inside(m) && !m.complete).length, had: was.length });
      await new Promise((r) => setTimeout(r, 750));
    }
    return out;
  });
  assert.ok(report.some((r) => r.had), JSON.stringify(report));
  for (const r of report) assert.deepEqual([r.missing, r.blank], [0, 0], JSON.stringify(report));
});

test('scripture is set in the chosen typeface, and comfort settings are shared with the book reader', async (t) => {
  const page = await open(t, 'john/3', { edition: '', settings: { 'reader:comfort': '{"warm":40,"heavy":true}' } });
  const face = () => page.evaluate(() => getComputedStyle(document.querySelector('.bb-vt')).fontFamily);
  assert.match(await face(), /Literata/);
  assert.equal(await page.locator('#rdLight').isVisible(), true);
  await page.click('#bbDisplayBtn');
  await page.click('[data-face="lexend"]');
  assert.match(await face(), /Lexend/);
  await page.click('[data-edition="geneva"]');
  await page.click('#bbWords');
  await page.waitForFunction(() => document.querySelector('.bb-vt')?.textContent.includes('Pharises')); // the Geneva spelling
  assert.match(await face(), /Reader Fell/);
  assert.equal(await page.locator('#bbTr [aria-pressed="true"]').textContent(), 'GEN');
  await page.click('#bbLetters');
  assert.match(await face(), /Literata/);
});
