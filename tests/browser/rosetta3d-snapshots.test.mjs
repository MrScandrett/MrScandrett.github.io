import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

test('same-name snapshots survive reload and can be removed independently', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:8080/game-studio.html');
    await page.evaluate(async () => {
      const { saveSnapshot } = await import('/assets/js/rosetta3d/snapshots.mjs');
      await saveSnapshot('Castle', new Blob(['first']));
      await saveSnapshot('Castle', new Blob(['second']));
    });
    await page.reload();
    const result = await page.evaluate(async () => {
      const { listSnapshots, readSnapshot, removeSnapshot } = await import('/assets/js/rosetta3d/snapshots.mjs');
      const keys = await listSnapshots();
      const first = keys.find(key => key[3] === 5);
      await removeSnapshot(first);
      const remaining = await listSnapshots();
      return [keys.length, remaining.length, await (await readSnapshot(remaining[0])).text()];
    });
    assert.deepEqual(result, [2, 1, 'second']);
  } finally { await browser.close(); }
});
