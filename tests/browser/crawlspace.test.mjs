// Crawlspace in a real browser: the picture has to still be there far from the start.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const D = createRequire(import.meta.url)(path.join(ROOT, 'assets/js/rogue-dungeon.js'));
const URL = `${process.env.BASE_URL || 'http://localhost:8080'}/apps/crawlspace/index.html`;
const KEYS = { '0,-1': 'k', '0,1': 'j', '-1,0': 'h', '1,0': 'l', '-1,-1': 'y', '1,-1': 'u', '-1,1': 'b', '1,1': 'n' };

test('the floor is still lit after walking far from the first room', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 } })).newPage();
    // The first room has to be drawn before the walk starts: tiles used to be
    // culled by where they were on that first frame.
    await page.goto(URL);
    await page.fill('#seedBox', 'lantern');
    await page.click('#startBtn');
    await page.waitForTimeout(300);
    const { start, rooms } = D.generate(D.CRAWLSPACE, 'lantern', 1);
    // Well inside another room, where there is plenty of floor to see.
    const arrived = ({ x, y }) => Math.abs(x - start.x) > 25 &&
      rooms.some((r) => x > r.x && x < r.x + r.w - 1 && y >= r.y && y < r.y + r.h);
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('crawlspace.run')));
    for (let i = 0; i < 200; i++) {
      const s = await read();
      if (!s || arrived(s.player)) break;
      const tiles = s.tiles.map((row) => row.split(''));
      const y = tiles.findIndex((row) => row.includes('>'));
      const dist = D.distanceMap(tiles, { x: tiles[y].indexOf('>'), y });
      const [step] = Object.keys(KEYS)
        .map((k) => [k, ...k.split(',').map(Number)])
        .filter(([, dx, dy]) => (dist[s.player.y + dy]?.[s.player.x + dx] ?? -1) >= 0)
        .sort((a, b) => dist[s.player.y + a[2]][s.player.x + a[1]] - dist[s.player.y + b[2]][s.player.x + b[1]]);
      await page.keyboard.press(KEYS[step[0]]);
    }
    const far = await read();
    assert.ok(far && arrived(far.player), 'never reached a far room');
    await page.waitForTimeout(1200);
    // Count lit pixels in the middle of the dungeon, around the lantern.
    const shot = (await page.locator('#game').screenshot()).toString('base64');
    const lit = await page.evaluate(async (data) => {
      const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
      const c = new OffscreenCanvas(img.width, img.height).getContext('2d');
      c.drawImage(img, 0, 0);
      const px = c.getImageData(0, 0, img.width, img.height).data;
      let n = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i] > 60) n++;
      return n / (px.length / 4);
    }, shot);
    assert.ok(lit > 0.03, `only ${(lit * 100).toFixed(2)}% of the dungeon is lit`);
  } finally {
    await browser.close();
  }
});

test('on an Expedition, guarding is a key and a button, and a raised axe is marked and explained', async () => {
  const { createGame } = await import('../../student-projects/Mr. Scandrett/crawlspace/engine.js');
  const game = createGame({ mode: 'expedition-fated', seed: 'ring' });
  const orc = D.CRAWLSPACE.monsters.types.find((m) => m.ch === 'o');
  const { player } = game;
  const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([x, y]) => game.isWalkable(player.x + x, player.y + y));
  game.monsters.length = 0;
  game.monsters.push({ ...orc, maxHp: orc.hp, x: player.x + dx, y: player.y + dy });
  const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await context.addInitScript((run) => localStorage.setItem('crawlspace.run', run), JSON.stringify(game.snapshot()));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL);
    await page.click('#resumeBtn');
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('crawlspace.run')));
    await page.tap('#guardBtn');
    await page.waitForFunction(() => /Axe raised/.test(document.getElementById('notes').textContent));
    assert.equal((await read()).monsters[0].intent.kind, 'chop');
    await page.keyboard.press('f');
    await page.waitForFunction(() => /staggered/.test(document.getElementById('notes').textContent));
    const after = await read();
    assert.equal(after.turnCount, 2);
    assert.equal(after.monsters[0].stagger, 1);
    assert.ok(await page.evaluate(() => {
      const m = document.getElementById('message');
      return m.scrollHeight <= m.clientHeight + 1;
    }), 'the message fits a phone');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
