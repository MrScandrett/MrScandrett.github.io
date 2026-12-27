/* Daily puzzles, played: the chess board is the right way round and works from the keyboard, a Daily
 * Double answer is scored on its own tile, a page left open overnight moves on, and every grade fits.
 * Progress: marks, the day's count, the finish card, credit that survives a restart, and the solution check.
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

async function progress() {
  const page = await open('chess');
  const tab = page.locator('#dp-tab-chess');
  const has = (cls) => tab.evaluate((n, c) => n.classList.contains(c), cls);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const line = await page.evaluate(async () => {
    const { makeDailyChess, dayKey } = await import('/assets/js/daily-puzzles-core.mjs');
    const bank = await (await fetch('/data/daily-chess-bank.json')).json();
    const puzzle = makeDailyChess(dayKey(new Date()), bank.puzzles);
    return { first: puzzle.first, lines: puzzle.lines, mate: puzzle.mate };
  });
  const step = async (move) => { for (const s of [move.slice(0, 2), move.slice(2, 4)]) await page.locator(`[data-square="${s}"]`).click(); };
  const solve = async () => {
    await step(line.first);
    if (line.mate === 2) {
      const reply = await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('classroomos:puzzles:v1')).days; return Object.values(d).at(-1).chess.moves[1]; });
      await step(line.lines[reply][0]);
    }
  };

  await button('Show solution').click();
  await page.keyboard.press('Escape');
  check('solution: Escape keeps the puzzle', !(await has('is-started')) && await page.locator('.dp-finish').isHidden());
  await button('Show solution').click();
  await page.locator('.dp-ask').getByRole('button', { name: 'Show solution' }).click();
  await page.locator('.dp-finish').waitFor();
  check('solution shown: no ✓, no count', !(await has('is-done')) && await has('is-started') && await page.locator('.dp-count').isHidden());
  await button('↺ Try again').click();
  await solve();
  check('solved: ✓, count, streak and card', await has('is-done') && await page.locator('.dp-count').innerText() === '1 of 8 today'
    && await page.locator('.dp-streak').isVisible() && /Solved!/.test(await page.locator('.dp-finish').innerText()));
  await button('↺ Try again').click();
  check('restart: the card goes, the ✓ and streak stay', await has('is-done') && await page.locator('.dp-streak').isVisible() && await page.locator('.dp-finish').isHidden());
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('#home-puzzles').scrollIntoView());
  await tab.waitFor();
  check('restart: still solved after a reload', await has('is-done'));
  await tab.click();
  await solve();
  await page.locator('.dp-finish-next').click();
  check('next: opens Sokoban', await page.locator('#dp-tab-sokoban').getAttribute('aria-selected') === 'true' && await page.locator('.dp-finish').isHidden());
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
  await Promise.all([chess(), double(), progress(), overnight(),
    grades('iPhone 13 sideways, full screen', devices['iPhone 13 landscape'], true),
    grades('iPhone SE', devices['iPhone SE'], false)]);
} finally {
  await browser.close();
}
if (failures.length) { console.error(`\n${failures.length} problem(s):\n  ${failures.join('\n  ')}`); process.exit(1); }
