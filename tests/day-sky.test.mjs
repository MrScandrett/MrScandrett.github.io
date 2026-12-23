import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

const atlas = new URL('../assets/images/theme-patterns/day-sky.webp', import.meta.url).pathname.replaceAll('%20', ' ');

test('the Day atlas matches the cells canvas-bg.js cuts from it', async () => {
  const { width, height, hasAlpha } = await sharp(atlas).metadata();
  assert.deepEqual([width, height, hasAlpha], [2048, 1904, true]);
  // Day is the default theme, so every first visit downloads this.
  assert.ok(statSync(atlas).size < 260_000);
  // An interrupted GPU bake leaves blank or repeated cells. Each needs real cloud and real sky.
  for (let i = 0; i < 6; i++) {
    const alpha = (await sharp(atlas).extract({ left: i % 2 * 1024, top: 560 + (i >> 1) * 448, width: 1024, height: 448 })
      .extractChannel('alpha').stats()).channels[0];
    assert.ok(alpha.max > 60 && alpha.min < 8, `cell ${i} is blank or solid`);
  }
});

test('the Day background loads its atlas from the site root', () => {
  const source = readFileSync(new URL('../assets/js/canvas-bg.js', import.meta.url), 'utf8');
  assert.match(source, /scriptBase \+ 'assets\/images\/theme-patterns\/day-sky\.webp'/);
});
