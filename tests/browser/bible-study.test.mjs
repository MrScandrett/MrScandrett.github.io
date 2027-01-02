// The Bible reader's Study panel in a real browser: the button, the lessons, the map and its cards.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BIBLE = 'http://127.0.0.1:8080/bible.html';
let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium() }); });
after(() => browser?.close());

async function open(t, hash, { edition = '', tr = 'bsb', settings = {}, width = 1280, height = 860, ...options } = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.errors = [];
  page.fetched = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('request', (r) => page.fetched.push(new URL(r.url()).pathname));
  await page.addInitScript((saved) => { for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); }, { 'bible:edition': edition, 'bible:progress:v1': JSON.stringify({ tr }), ...settings });
  await page.goto(`${BIBLE}#/read/${hash}`);
  await page.waitForSelector('.bb-vt');
  return page;
}
const button = (page) => page.getByRole('button', { name: 'Study', exact: true });
async function study(page) { await button(page).click(); await page.waitForSelector('.bb-st[open]'); return page.locator('.bb-st'); }
const pin = (page, name) => page.locator(`.bb-pin[aria-label^="${name}"]`);

test('Study fetches nothing until pressed, then shows lessons and the map', async (t) => {
  const page = await open(t, 'genesis/12');
  const heavy = /bible-study\.mjs|map\.json|lessons\.json|names\.json/;
  assert.deepEqual(page.fetched.filter((p) => heavy.test(p)), []);
  const panel = await study(page);
  assert.equal(await panel.locator('h2').textContent(), 'Study Genesis 12');
  assert.ok(await panel.getByRole('link', { name: /Genesis: Creation/ }).isVisible());
  assert.ok(await pin(page, 'Haran').isVisible());
  assert.match(await panel.textContent(), /Natural Earth/);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.bb-st').open);
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Study');
  assert.deepEqual(page.errors, []);
});

test('a lesson opens, and Back returns to the chapter', async (t) => {
  const page = await open(t, '1-kings/18');
  await (await study(page)).getByRole('link', { name: /Elijah/ }).first().click();
  await page.waitForURL(/lessons\/bible-studies\/elijah\.html/);
  await page.goBack();
  await page.waitForSelector('.bb-vt');
  assert.match(page.url(), /1-kings\/18/);
});

test('a pin and a chip open the place card with the glossary off, and a verse link leaves the panel', async (t) => {
  const page = await open(t, 'genesis/12');
  const panel = await study(page), card = page.locator('.bb-gl');
  await pin(page, 'Haran').click();
  assert.equal(await card.locator('h2').textContent(), 'Haran');
  await page.keyboard.press('Escape');
  assert.ok(await panel.isVisible());
  await panel.getByRole('button', { name: /^Oak of Moreh/ }).last().click();
  assert.equal(await card.locator('h2').textContent(), 'Oak of Moreh');
  await page.keyboard.press('Escape');
  await panel.getByRole('button', { name: /^Haran v/ }).click();
  await card.getByRole('link', { name: 'Gen 11:31' }).click();
  await page.waitForFunction(() => location.hash.includes('genesis/11') && !document.querySelector('.bb-st').open && !document.querySelector('.bb-gl').open);
  assert.equal(await page.locator('.bb-term').count(), 0);
  assert.deepEqual(page.errors, []);
});

test('the map zooms, drags and comes back, and a joined pin opens up', async (t) => {
  const page = await open(t, 'genesis/12');
  await study(page);
  const at = async (name) => { const b = await pin(page, name).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const home = await at('Haran');
  const map = await page.locator('.bb-map').boundingBox(), [x, y] = [map.x + 150, map.y + 250];
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 30, y + 40, { steps: 4 }); await page.mouse.up(); await settle();
  const moved = await at('Haran');
  assert.ok(Math.abs(moved[0] - home[0] + 30) < 2 && Math.abs(moved[1] - home[1] - 40) < 2, `${home} to ${moved}`);
  await page.getByRole('button', { name: 'Show every place' }).click(); await settle();
  assert.ok(Math.abs((await at('Haran'))[0] - home[0]) < 1);
  await page.locator('.bb-pin', { hasText: /^Bethel \+1$/ }).click(); await settle();
  assert.deepEqual(await page.locator('.bb-pin:not(.is-guide)', { hasText: /^(Ai|Bethel)$/ }).allTextContents().then((l) => l.sort()), ['Ai', 'Bethel']);
  await page.getByRole('button', { name: 'Zoom out' }).click(); await settle();
  assert.equal(await page.locator('.bb-gl[open]').count(), 0);
  assert.deepEqual(page.errors, []);
});

test('a chapter with no places says so, and a list chapter shows the rest when asked', async (t) => {
  const page = await open(t, 'romans/8');
  assert.match(await (await study(page)).textContent(), /doesn’t name any places/);
  assert.equal(await page.locator('.bb-map').count(), 0);
  const long = await open(t, 'joshua/15');
  const panel = await study(long), more = panel.getByRole('button', { name: /^\d+ more$/ }).first();
  const before = await panel.locator('.bb-gl-chip').count();
  await more.click();
  assert.ok(await panel.locator('.bb-gl-chip').count() > before + 50);
});

test('in a printing with pages, Study opens over the page and leaves the reader where they were', async (t) => {
  const page = await open(t, 'exodus/19', { edition: 'gutenberg', tr: 'kjv', width: 1440, height: 900 });
  const where = () => page.evaluate(() => [scrollY, document.querySelector('.bb-vt').getBoundingClientRect().x]);
  await button(page).scrollIntoViewIfNeeded(); // it is below the book
  const before = await where();
  const panel = await study(page);
  assert.ok(await panel.getByRole('button', { name: /^Mount Sinai/ }).first().isVisible());
  await panel.getByRole('button', { name: 'Close' }).click();
  assert.deepEqual(await where(), before);
  assert.deepEqual(page.errors, []);
});

for (const width of [320, 390]) test(`on a ${width}px phone the panel fits and its buttons are big enough to press`, async (t) => {
  const page = await open(t, 'john/4', { width, height: 640, hasTouch: true, isMobile: true });
  await study(page);
  const { over, page: wide, small } = await page.evaluate(() => {
    const body = document.querySelector('.bb-st-body');
    return { over: body.scrollWidth - body.clientWidth, page: document.documentElement.scrollWidth - innerWidth,
      small: [...document.querySelectorAll('.bb-st :is(.bb-gl-chip, .bb-map-tools button, .bb-gl-btn, .bb-st-lesson)')].filter((e) => e.getBoundingClientRect().height < 43).map((e) => e.textContent) };
  });
  assert.ok(over <= 0 && wide <= 0, `${over} ${wide}`);
  assert.deepEqual(small, []);
  const chip = page.locator('.bb-st').getByRole('button', { name: /^Sychar v/ });
  await chip.tap();
  assert.equal(await page.locator('.bb-gl h2').textContent(), 'Sychar');
  assert.deepEqual(page.errors, []);
});

test('with the evening light on, the chapter still shows around a card, a panel and the book picker', async (t) => {
  const page = await open(t, 'isaiah/1', { settings: { 'reader:comfort': '{"warm":35,"dim":10}', 'reader:mode': 'sepia', 'bible:glossary': 'on' }, width: 1000, height: 640 });
  await page.waitForSelector('.bb-term');
  /** How many different colors a strip of the page shows: a blank sheet has one. */
  const colors = async (clip) => {
    const png = (await page.screenshot({ clip })).toString('base64');
    return page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const c = new OffscreenCanvas(image.width, image.height).getContext('2d'); c.drawImage(image, 0, 0);
      const d = c.getImageData(0, 0, image.width, image.height).data, seen = new Set();
      for (let i = 0; i < d.length; i += 4) seen.add(`${d[i] >> 3},${d[i + 1] >> 3},${d[i + 2] >> 3}`);
      return seen.size;
    }, png);
  };
  const top = { x: 0, y: 0, width: 1000, height: 50 }, edge = { x: 0, y: 0, width: 1000, height: 14 };
  await page.locator('.bb-term', { hasText: /^Isaiah$/ }).first().click();
  await page.waitForSelector('.bb-gl[open]');
  assert.ok(await colors(top) > 12, 'the page shows around the card');
  await page.mouse.click(990, 630);
  assert.equal(await page.locator('dialog[open]').count(), 0, 'a click outside goes back to the chapter');
  await study(page);
  assert.ok(await colors(edge) > 3, 'the page shows around the panel');
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.querySelector('#bbPicker').showModal());
  assert.ok(await colors(top) > 12, 'the page shows around the book picker');
});

test('one click outside closes a card and the panel under it, and a click on the panel closes only the card', async (t) => {
  const page = await open(t, 'genesis/12');
  const panel = await study(page), card = page.locator('.bb-gl[open]');
  await pin(page, 'Haran').click();
  await card.waitFor();
  const box = await panel.boundingBox();
  await page.mouse.click(box.x + 200, box.y + 30);
  assert.equal(await card.count(), 0);
  assert.ok(await panel.isVisible());
  await pin(page, 'Haran').click();
  await card.waitFor();
  await page.mouse.click(box.x - 20, 400);
  assert.equal(await page.locator('dialog[open]').count(), 0);
});
