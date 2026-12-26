/* Daily puzzles, played: the chess board is the right way round and works from the keyboard, a Daily
 * Double answer is scored on its own tile, a page left open overnight moves on, and every grade fits.
 * Run with:  npm run test:pages -- puzzles-play */
import { chromium, devices } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';
const browser = await chromium.launch({ headless: true, executablePath: findChromium() });
const failures = [];
const check = (name, ok, detail = '') => { console.log(`${ok ? '✔' : '✖'} ${name}`); if (!ok) failures.push(`${name} ${detail}`); };

async function open(tab, options = {}, before = null) {
  const page = await (await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 }, ...options })).newPage();
  if (before) await before(page);
  await page.goto(`${SITE}/index.html`, { waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('#home-puzzles').scrollIntoView());
  if (before) await page.clock.runFor(5000);
  await page.waitForSelector(`#dp-tab-${tab}`, { timeout: 20000 });
  await page.evaluate((id) => document.querySelector(`#dp-tab-${id}`).click(), tab);
  return page;
}
const focused = (page) => page.evaluate(() => document.activeElement?.dataset?.square);

async function chess() {
  const page = await open('chess');
  const dark = (square) => page.evaluate((s) => document.querySelector(`[data-square="${s}"]`).classList.contains('is-dark'), square);
  check('chess: a1 is dark and h1 is light', await dark('a1') && !(await dark('h1')));
  check('chess: one square in the tab order', await page.locator('.dp-chess-square[tabindex="0"]').count() === 1);
  const start = page.locator('.dp-chess-square[tabindex="0"]');
  const square = await start.getAttribute('data-square');
  await start.focus();
  await page.keyboard.press('Enter');
  check('chess: selecting a piece keeps the focus', await focused(page) === square);
  await page.keyboard.press(square[1] === '8' ? 'ArrowDown' : 'ArrowUp');
  check('chess: arrow keys move', await focused(page) === `${square[0]}${square[1] === '8' ? 7 : Number(square[1]) + 1}`);
}

async function double() {
  const page = await open('daily-double');
  // Triple Double tiles ask for a wager first, so find a plain tile to answer.
  const cells = page.locator('.dp-dcell');
  let at = 0;
  for (; at < 24; at++) { await cells.nth(at).click(); if (await page.locator('.dp-m-opt').count()) break; }
  await page.locator('.dp-m-opt').first().click();
  await cells.nth(at + 1).click(); // inside the half-second "final answer" pause
  await page.waitForTimeout(800);
  const marked = await page.evaluate(() => [...document.querySelectorAll('.dp-dcell')].findIndex((n) => n.matches('.is-correct, .is-wrong')));
  check('daily double: the answer is scored on its own tile', marked === at, `answered ${at}, scored ${marked}`);
}

async function overnight() {
  const page = await open('chess', {}, (p) => p.clock.install({ time: new Date(2026, 11, 26, 23, 55) }));
  await page.clock.runFor(10 * 60 * 1000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const label = await page.locator('.dp-date').innerText();
  check('a page left open moves to the new day', /^Today.*27/.test(label), label);
}

async function grades(name, device, full) {
  const page = await open('daily-double', device);
  if (full) { await page.evaluate(() => document.querySelector('#home-puzzles .creation-app-fullscreen').click()); await page.waitForTimeout(400); }
  const over = await page.evaluate(() => {
    const bar = document.querySelector('.dp-dbands').getBoundingClientRect();
    return Math.max(...[...document.querySelectorAll('.dp-dband')].map((b) => b.getBoundingClientRect().right - Math.min(bar.right, innerWidth)));
  });
  check(`daily double: every grade fits (${name})`, over <= 1, `${Math.round(over)}px over`);
}

try {
  await Promise.all([chess(), double(), overnight(),
    grades('iPhone 13 sideways, full screen', devices['iPhone 13 landscape'], true),
    grades('iPhone SE', devices['iPhone SE'], false)]);
} finally {
  await browser.close();
}
if (failures.length) { console.error(`\n${failures.length} problem(s):\n  ${failures.join('\n  ')}`); process.exit(1); }
