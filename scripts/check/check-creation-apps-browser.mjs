import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const base = process.env.CREATION_APPS_BASE_URL || 'http://127.0.0.1:8080/';
const lessons = JSON.parse(fs.readFileSync(path.join(root, 'data/creation-app-pages.json'), 'utf8'));
const standalone = ['workbench.html', 'forge.html', 'music-lab.html', 'OSeditor.html?teacher', 'remix.html', 'code-bridge.html', 'apps/simple-paint-studio/', 'index.html#sandbox'];
const browser = await chromium.launch({ executablePath: findChromium(['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH']) || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const failures = [];
const targets = [...lessons.map(page => page.file), ...standalone];
const match = process.env.CREATION_APPS_MATCH;
// CREATION_APPS_SHARD=1/3 runs a third of the pages, so three can run side by side.
const [shard, shards] = (process.env.CREATION_APPS_SHARD || '1/1').split('/').map(Number);
const selected = (match ? targets.filter(file => file.includes(match)) : targets).filter((_, i) => i % shards === shard - 1);
if (!selected.length) failures.push(`No creation workspaces matched ${match}.`);
try {
  for (const file of selected) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    try {
      await page.goto(new URL(file, base).href, { waitUntil: 'domcontentloaded' });
      const app = page.locator(file === 'index.html#sandbox' ? '#tabpanel-sandbox[data-creation-app]' : '[data-creation-app]');
      await app.waitFor({ state: 'visible' });
      if (!standalone.includes(file)) {
        const first = await app.evaluate(node => {
          // Instrument lessons open with a playable sandbox (.jam) above the workspace.
          // The guitar puts its short title between the two (scripts/check/check-creation-apps.mjs checks the title).
          const before = [...node.parentElement.children].slice(0, [...node.parentElement.children].indexOf(node));
          return node.parentElement.tagName === 'MAIN' && before.every((el, i) => i === 0 ? el.matches('.jam') : el.matches('.gtr-hero'));
        });
        if (!first) throw new Error('Application must precede the lesson.');
      }
      let button = app.locator('.creation-app-fullscreen[aria-keyshortcuts="F"]').first();
      if (await app.getAttribute('data-creation-fit') !== null) {
        // Where the page opens with a sandbox or the first keyboard, the instrument itself is what must fit.
        const primary = await page.locator('.jam-board').count() ? page.locator('.jam-board')
          : await app.locator('.fs-keys .fs-board').count() ? app.locator('.fs-keys .fs-board')
          : app.locator('[data-creation-primary]');
        await primary.waitFor({ state: 'visible' });
        await page.evaluate(async () => {
          await document.fonts.ready;
          window.scrollTo(0, 0);
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        // A composer's score is a full printed page that scrolls. Its playback controls and the
        // start of the music are what must fit.
        const reading = page.locator('.se-workspace.se-reading').first();
        const rect = await reading.count() ? await reading.evaluate(node => {
          const bar = node.querySelector('.se-toolbar').getBoundingClientRect();
          return { x: bar.x, y: bar.y, width: bar.width, height: node.querySelector('.se-paper').getBoundingClientRect().y + 200 - bar.y };
        }) : await primary.boundingBox();
        if (!rect || rect.y < -1 || rect.y + rect.height > 721 ||
            rect.x < -1 || rect.x + rect.width > 1281) {
          throw new Error('Primary workspace must fit the first 1280 × 720 view.');
        }
        await page.setViewportSize({ width: 390, height: 844 });
        if (await primary.evaluate(node => {
          const overflowX = getComputedStyle(node).overflowX;
          if (overflowX === 'auto' || overflowX === 'scroll') {
            const p = node.parentElement;
            return p ? p.scrollWidth > p.clientWidth + 1 : false;
          }
          return node.scrollWidth > node.clientWidth + 1;
        })) {
          throw new Error('Primary workspace overflows on a 390px phone.');
        }
        await page.setViewportSize({ width: 1280, height: 720 });
      }
      if (!(await button.isVisible())) {
        // Scores have their own button, and so does an instrument's opening sandbox.
        for (const own of [app.locator('.se-controls .se-full').first(), page.locator('.jam .jam-btn', { hasText: /full screen/i }).first()])
          if (await own.isVisible()) { button = own; break; }
      }
      // Trail Game Studio opens on its choice of journeys.
      const journeys = page.locator('dialog.trail-atlas[open]');
      if (await journeys.count()) {
        await journeys.locator('button[data-preset]').first().click();
        button = page.locator('#studio-fullscreen');
      }
      await button.click();
      await page.waitForFunction(() => document.fullscreenElement || document.querySelector('.creation-app-expanded'));
      if (!(await button.isVisible())) {
        const altFull = app.locator('.se-controls .se-full').first();
        if (await altFull.isVisible()) button = altFull;
      }
      await button.click();
      await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('.creation-app-expanded'));
      console.log(`PASS ${file}`);
    } catch (error) { failures.push(`${file}: ${error.message}`); }
    finally { await page.close(); }
  }
  if (selected.includes('index.html#sandbox')) {
    const board = await browser.newPage({ viewport: { width: 1920, height: 1080 }, hasTouch: true });
    await board.addInitScript(() => {
      Object.defineProperty(document, 'fullscreenEnabled', { get: () => false });
      HTMLElement.prototype.showPopover = undefined;
    });
    await board.goto(new URL('index.html?board=1#sandbox', base).href);
    const button = board.locator('#tabpanel-sandbox .creation-app-fullscreen[aria-keyshortcuts="F"]');
    await button.tap();
    await board.locator('#tabpanel-sandbox.creation-app-expanded').waitFor();
    await button.tap();
    if (await board.locator('#tabpanel-sandbox.creation-app-expanded').count()) {
      failures.push('Smartboard fullscreen fallback did not exit with its touch control.');
    }
    await board.close();
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { get: () => false }));
  await page.goto(new URL('lessons/2d-design/vector-drawing-studio.html', base).href);
  await page.locator('.creation-app-fullscreen').focus();
  await page.evaluate(() => window.scrollTo(0, 160));
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('f');
  await page.locator('.creation-app-expanded').waitFor();
  const mobileLayout = await page.locator('.creation-app-expanded').evaluate(app => {
    const rect = app.getBoundingClientRect();
    const button = app.querySelector('.creation-app-fullscreen');
    return rect.width <= innerWidth + 1 && rect.height <= innerHeight + 1 &&
      button.getBoundingClientRect().height >= 44 && document.activeElement === button;
  });
  if (!mobileLayout) failures.push('Mobile fullscreen must fit the viewport and focus a touch-sized exit button.');
  await page.keyboard.press('Shift+Tab');
  if (!await page.evaluate(() => document.querySelector('.creation-app-expanded').contains(document.activeElement))) failures.push('Keyboard focus escaped the mobile workspace.');
  await page.locator('.creation-app-fullscreen').click();
  if (await page.locator('.creation-app-expanded').count()) failures.push('Mobile fallback failed to exit with its button.');
  if (Math.abs(await page.evaluate(() => window.scrollY) - scrollBefore) > 1) failures.push('Fullscreen did not restore the lesson scroll position.');
  await page.evaluate(() => window.scrollTo(0, 160));
  await page.keyboard.press('f');
  await page.locator('.creation-app-expanded').waitFor();
  await page.keyboard.press('Escape');
  if (await page.locator('.creation-app-expanded').count()) failures.push('Mobile fallback failed to exit with Escape.');
  if (!await page.locator('.creation-app-fullscreen').evaluate(button => document.activeElement === button)) failures.push('Fullscreen did not restore keyboard focus.');
  if (Math.abs(await page.evaluate(() => window.scrollY) - scrollBefore) > 1) failures.push('Fullscreen did not restore the lesson scroll position after Escape.');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator('.creation-app-fullscreen').click();
  const landscape = await page.locator('.creation-app-expanded').boundingBox();
  if (landscape.height > 391 || landscape.width > 845) failures.push('Landscape fullscreen exceeds the viewport.');
  await page.keyboard.press('Escape');
  await page.close();
} finally { await browser.close(); }
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log(`Passed ${selected.length} creation workspaces and mobile fullscreen fallback.`);
