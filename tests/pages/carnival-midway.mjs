// Carnival Mini Games in 3D, played with a real mouse, finger and keyboard. SHOTS=<folder> also saves screenshots.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BASE = (process.env.SITE_URL || 'http://localhost:8080').replace('127.0.0.1', 'localhost'), PAGE = BASE + '/apps/carnival-mini-games/midway.html';
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }), errors = [];
async function open(size, hash = '', extra = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: size, ...extra }), page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE + hash); await page.waitForFunction(() => window.carnival); return page;
}
const state = (page) => page.evaluate(() => { const { games: g } = carnival; return { mode: g.mode, ring: g.ring.score, rings: g.ring.left, balls: g.sling.left, cans: g.standing(), spins: g.wheel.spins, prize: g.wheel.prize?.label, credits: g.wheel.credits, swings: g.strong.left, strong: g.strong.score, riding: g.ferris.riding, height: g.elephant.height }; });
const pull = async (page, x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.waitForTimeout(120); };

async function games() {
  const page = await open({ width: 1280, height: 800 });
  assert.equal(await page.locator('#title').textContent(), 'Carnival Mini Games'); await page.getByRole('button', { name: 'Step Right Up' }).click(); assert.equal((await state(page)).mode, 'ring');
  // Pull back until the dotted line leads to something, then let go.
  await page.mouse.move(640, 300); await page.mouse.down(); let found = false;
  for (let dy = 60; dy <= 290 && !found; dy += 6) { await page.mouse.move(640, 300 + dy); found = await page.evaluate(() => !!carnival.games.path().hit); } assert.ok(found, 'pulling straight back finds a target'); if (process.env.SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: `${process.env.SHOTS}/aim.png` }); }
  await page.mouse.up(); await page.waitForFunction(() => carnival.games.ring.score > 0, null, { timeout: 5000 }); let now = await state(page); assert.equal(now.rings, 5); await page.waitForFunction((n) => document.querySelector('#facts dd').textContent === String(n), now.ring, { timeout: 2000 }); assert.equal(await page.evaluate(() => Number(localStorage.getItem('jack-ring-toss-best'))), now.ring, 'the 2D game sees the same best score');
  await page.waitForFunction(() => carnival.games.canThrow()); await pull(page, 640, 300, 3, 4); await page.mouse.up(); assert.equal((await state(page)).rings, 5, 'a tap does not waste a ring');
  await page.keyboard.press('3'); await page.waitForTimeout(300); await pull(page, 640, 300, 0, 110); await page.mouse.up(); await page.waitForFunction(() => carnival.games.standing() < 15, null, { timeout: 5000 }); await page.waitForTimeout(500); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/cans.png` });
  now = await state(page); assert.equal(now.balls, 4);
  await page.keyboard.press('2'); await page.waitForTimeout(1900); const [cx, cy] = await page.evaluate(() => carnival.view.wheelCentre()); await page.mouse.move(cx, cy - 120); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(cx + 20 * i, cy - 120 + i * i * 2); await page.mouse.up(); assert.equal((await state(page)).spins, 1, 'flinging the wheel spins it'); await page.waitForFunction(() => carnival.games.wheel.prize, null, { timeout: 15000 });
  await page.keyboard.press('4'); await page.keyboard.press('Space'); await page.waitForFunction(() => carnival.games.strong.score > 0); assert.equal((await state(page)).swings, 4);
  assert.deepEqual(await page.locator('nav [aria-pressed="true"]').allTextContents(), ['Strongman']); await page.context().close();
}
async function rides() {
  const page = await open({ width: 1280, height: 800 }, '#ferris'); await page.getByRole('button', { name: 'Ride Ferris Wheel' }).click(); assert.ok((await state(page)).riding); await page.evaluate(() => { for (let i = 0; i < 480; i++) carnival.games.step(1 / 60); }); await page.waitForTimeout(1800); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/ferris.png` });
  await page.getByRole('button', { name: 'Stop Ride' }).click(); assert.ok((await state(page)).riding, 'it does not stop in the air'); await page.evaluate(() => { for (let i = 0; i < 1800; i++) carnival.games.step(1 / 60); }); assert.ok(!(await state(page)).riding);
  await page.getByRole('button', { name: 'Elephant Ride' }).click(); await page.getByRole('button', { name: 'Ride Elephants' }).click(); const before = (await state(page)).height, up = await page.locator('#up').boundingBox(); await page.mouse.move(up.x + 20, up.y + 20); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); assert.ok((await state(page)).height > before + 0.2);
  await page.getByText('More', { exact: true }).click(); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save the level' }).click()]); assert.equal(file.suggestedFilename(), 'carnival-mini-games.json'); await page.locator('#sky').click(); assert.match(await page.locator('#sky').textContent(), /Night/); await page.context().close();
}
async function sizes() {
  const page = await open({ width: 320, height: 640 }, '', { hasTouch: true, isMobile: true });
  for (const [width, height] of [[320, 640], [390, 844], [844, 390], [1366, 640], [2560, 1300]]) {
    await page.setViewportSize({ width, height });
    for (const mode of ['ring', 'ferris', 'elephant']) {
      await page.locator(`[data-game=${mode}]`).click(); await page.waitForTimeout(150);
      const bad = await page.evaluate(() => { const out = [], seen = [...document.querySelectorAll('button, summary, #facts > div, h1')].filter((e) => e.offsetParent && !e.closest('details > div')); for (const e of seen) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(e.textContent); if (e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON') out.push('clipped ' + e.textContent); } const top = document.querySelector('#top').getBoundingClientRect().bottom, low = document.querySelector('#bottom').getBoundingClientRect().top; if (low - top < innerHeight * 0.28) out.push(`only ${Math.round(low - top)}px left to play in`); return out; });
      assert.deepEqual(bad, [], `${mode} at ${width}×${height}`); if (process.env.SHOTS && width < 900) { await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS}/${width}-${mode}.png` }); }
    }
  }
  await page.goto(BASE + '/apps/carnival-mini-games/'); await page.getByRole('link', { name: /carnival in 3D/ }).click(); await page.waitForURL(/midway\.html/); await page.context().close();
}
try { await Promise.all([games(), rides(), sizes()]); assert.deepEqual(errors, []); console.log('carnival midway: ok'); } finally { await browser.close(); }
