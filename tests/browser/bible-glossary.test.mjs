// The Bible reader's glossary in a real browser: the toggle, the underlined words and their cards.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BIBLE = 'http://127.0.0.1:8080/bible.html';
const text = (tr, slug) => JSON.parse(readFileSync(new URL(`../../assets/data/bible/${tr}/${slug}.json`, import.meta.url), 'utf8'));
let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium() }); });
after(() => browser?.close());

async function open(t, hash, { edition = '', tr = 'bsb', glossary = 'on', width = 1280, height = 860, settings = {}, ...options } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript((saved) => { if (!localStorage.getItem('seeded')) for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); },
    { seeded: '1', 'bible:glossary': glossary, 'bible:edition': edition, 'bible:progress:v1': JSON.stringify({ tr }), ...settings });
  await page.goto(`${BIBLE}#/read/${hash}`);
  await page.waitForSelector(glossary === 'on' ? '.bb-term' : '.bb-vt');
  return page;
}
const verses = (page) => page.locator('.bb-vt').allTextContents();
const term = (page, word) => page.locator('.bb-term', { hasText: new RegExp(`^${word}$`) }).first();

test('the glossary is off until chosen, and the button turns it on and off again', async (t) => {
  const page = await open(t, 'genesis/12', { glossary: '' });
  assert.equal(await page.locator('.bb-term').count(), 0);
  const button = page.getByRole('button', { name: 'Glossary', exact: true });
  await button.click();
  await page.waitForSelector('.bb-term');
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  await page.reload();
  await page.waitForSelector('.bb-term');
  await page.locator('#bbDisplayBtn').click();
  await page.locator('[data-glossary="off"]').click();
  await page.waitForFunction(() => document.querySelector('.bb-vt') && !document.querySelector('.bb-term'));
  assert.deepEqual(page.errors, []);
});

test('the Oak of Moreh opens a card with a picture and a way on to Google AI Mode', async (t) => {
  const page = await open(t, 'genesis/12');
  await term(page, 'Oak of Moreh').click();
  const card = page.locator('.bb-gl');
  await card.locator('img').waitFor();
  assert.equal(await card.locator('h2').textContent(), 'Oak of Moreh');
  assert.match(await card.textContent(), /Tell Balata/);
  const ask = card.getByRole('link', { name: /Ask Google AI Mode/ });
  const url = new URL(await ask.getAttribute('href'));
  assert.deepEqual([url.host, url.searchParams.get('udm')], ['www.google.com', '50']);
  assert.match(url.searchParams.get('q'), /Oak of Moreh in Genesis 12:6/);
  assert.equal(await ask.getAttribute('target'), '_blank');
  assert.equal(await page.locator('.bb-v.is-selected').count(), 0, 'the verse itself is not selected');
  await page.keyboard.press('Escape');
  assert.equal(await card.isVisible(), false);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Oak of Moreh');
});

test('a family tree can be walked from card to card, and back', async (t) => {
  const page = await open(t, 'genesis/5');
  await term(page, 'Enoch').focus();
  await page.keyboard.press('Enter');
  const card = page.locator('.bb-gl'), title = card.locator('h2');
  assert.equal(await title.textContent(), 'Enoch');
  await card.getByRole('button', { name: 'Methuselah' }).click();
  await card.getByRole('button', { name: /Lamech/ }).click();
  await card.getByRole('button', { name: /^Noah/ }).click();
  assert.equal(await title.textContent(), 'Noah');
  for (const name of ['Lamech', 'Methuselah', 'Enoch']) { await card.getByRole('button', { name: /Back/ }).click(); assert.equal(await title.textContent(), name); }
  assert.equal(await card.getByRole('button', { name: /Back/ }).isVisible(), false);
  await page.mouse.click(5, 400);
  assert.equal(await card.isVisible(), false);
  assert.deepEqual(page.errors, []);
});

test('the words stay exactly the translation’s, on the screen and in every printing', async (t) => {
  for (const [edition, tr, hash] of [['', 'bsb', 'matthew/1'], ['king1611', 'kjv', 'romans/1'], ['gutenberg', 'kjv', 'genesis/1'], ['geneva', 'gen', 'genesis/10'], ['doves', 'asv', 'exodus/1'], ['baskerville', 'kjv', 'colossians/1']]) {
    const page = await open(t, hash, { edition, tr });
    const [slug, ch] = hash.split('/');
    assert.deepEqual(await verses(page), text(tr, slug)[ch - 1].filter(Boolean), `${edition} ${hash}`);
    assert.equal(await page.locator('.bb-init:empty, .bb-init-word:empty, .bb-term:empty').count(), 0, `${edition}: nothing left empty`);
    assert.deepEqual(page.errors, []);
  }
});

test('on a printed page a word opens its card without turning the page', async (t) => {
  const page = await open(t, 'genesis/12', { edition: 'king1611', tr: 'kjv' });
  const folio = () => page.locator('#bbRefLabel').textContent();
  const before = await folio();
  await term(page, 'Sichem').click();
  const card = page.locator('.bb-gl');
  assert.match(await card.locator('h2').textContent(), /Shechem/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  assert.equal(await folio(), before);
  assert.equal(await card.isVisible(), false);
});

test('the card stays on the screen and off its word, and is a sheet on a phone', async (t) => {
  const page = await open(t, 'genesis/12');
  for (const word of ['LORD', 'Bethel', 'Pharaoh']) {
    await term(page, word).click();
    await page.waitForTimeout(250);
    const [card, over] = await page.evaluate(() => {
      const c = document.querySelector('.bb-gl').getBoundingClientRect(), w = document.querySelector('.bb-term.is-open').getBoundingClientRect();
      return [[c.left, c.top, innerWidth - c.right, innerHeight - c.bottom], c.top < w.bottom && c.bottom > w.top && c.left < w.right && c.right > w.left];
    });
    assert.ok(card.every((n) => n >= 0), `${word}: ${card}`);
    assert.equal(over, false, `${word} is covered by its own card`);
    await page.keyboard.press('Escape');
  }
  const phone = await open(t, 'genesis/12', { width: 360, height: 700, hasTouch: true, isMobile: true });
  await term(phone, 'Shechem').tap();
  await phone.locator('.bb-gl img').waitFor();
  const r = await phone.evaluate(() => { const c = document.querySelector('.bb-gl').getBoundingClientRect(); return [c.left, c.right, c.bottom, document.documentElement.scrollWidth]; });
  assert.deepEqual(r.map(Math.round), [0, 360, 700, 360]);
});
