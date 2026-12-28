import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findChromium } from '../../lib/find-chromium.mjs';

test('downloaded Game Studio file starts offline and B cannot open Build', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  const dir = await mkdtemp(join(tmpdir(), 'studio-export-'));
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:8080/game-studio.html?build');
    await page.locator('#gs-publish summary').click();
    await page.fill('#gs-title', 'My offline game');
    await page.selectOption('#gs-difficulty', 'easy');
    const pending = page.waitForEvent('download');
    await page.click('#gs-export');
    const download = await pending;
    const path = join(dir, 'game.html');
    await download.saveAs(path);
    const player = await browser.newPage();
    const errors = [];
    player.on('pageerror', error => errors.push(error.message));
    await player.context().setOffline(true);
    await player.goto(pathToFileURL(path).href);
    assert.equal(await player.title(), 'My offline game');
    await player.click('#begin');
    await player.waitForFunction(() => window.studioPlayer?.playing);
    await player.locator('#gs-hearts').waitFor();
    assert.equal(await player.locator('#gs-hearts span').count(), 5);
    await player.keyboard.press('b');
    assert.equal(await player.locator('.gs-panel-build').isVisible(), false);
    assert.equal(await player.locator('#gs-canvas').isVisible(), true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); await rm(dir, { recursive: true }); }
});

test('linking a goal in Build unlocks travel during play', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:8080/game-studio.html?build');
    await page.click('#gs-world summary');
    await page.click('#gs-add-exit');
    await page.selectOption('#gs-destination', 'village');
    await page.locator('#gs-routes button').filter({ hasText: '→ Village' }).waitFor();
    await page.click('#gs-play');
    await page.evaluate(() => {
      const { player, level } = window.GameStudio;
      const exit = level.zones.find(z => z.destination === 'village');
      player.pos.splice(0, 3, exit.pos[0], exit.pos[1] - exit.size[1] / 2, exit.pos[2]);
    });
    await page.locator('#gs-travel button').waitFor();
    await page.locator('#gs-canvas').press('n');
    await page.waitForFunction(() => window.GameStudio.levelId === 'village');
    assert.equal(await page.locator('#gs-travel').isVisible(), false);
  } finally { await browser.close(); }
});
