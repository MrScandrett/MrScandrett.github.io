import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';

const URL = `${SITE}/music-lab.html`;
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--disable-dev-shm-usage'],
});

try {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 720 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    const studio = page.locator('#trackStudio');
    await studio.locator('[data-quick-sound]').waitFor();

    // Clear saved synth presets & song storage for clean deterministic check
    await page.evaluate(() => {
      if (window.MusicSynthPresets) localStorage.removeItem(window.MusicSynthPresets.STORAGE_KEY);
    });

    // 1. Select Cobalt-60 Poly from top Sound dropdown and click + Add & play
    await studio.locator('[data-quick-sound]').selectOption('vintage-poly');
    await studio.locator('[data-act="play-instrument"]').click();

    const playPanel = studio.locator('[data-ref="play"]');
    await playPanel.locator('[data-synth-face="cobalt"]').waitFor();
    assert.equal(await playPanel.locator('[data-synth-face="cobalt"] .hw-vslider-input').count() > 0, true, 'Cobalt-60 should render vertical faders');
    assert.equal(await playPanel.locator('[data-synth-chorus]').count(), 3, 'Cobalt-60 should render 3 Chorus buttons');
    assert.equal(await playPanel.locator('[data-wheel="pitch"]').count(), 1, 'Play synth should include Pitch wheel');
    assert.equal(await playPanel.locator('[data-wheel="mod"]').count(), 1, 'Play synth should include Mod wheel');
    assert.ok(await playPanel.locator('[data-keys] [data-pitch]').count() >= 12, 'Play synth should include playable keyboard');

    if (viewport.width === 1280) {
      const box = await playPanel.locator('.hw-synth').boundingBox();
      const keysBox = await playPanel.locator('[data-keys]').boundingBox();
      console.log(`cobalt fit: top=${Math.round(box.y)} bottom=${Math.round(box.y + box.height)} keysBottom=${Math.round(keysBox.y + keysBox.height)}`);
      assert.ok(box.y >= 0 && box.y + box.height <= 720, `Cobalt-60 bottom (${Math.round(box.y + box.height)}) exceeds 720px viewport`);
      await page.screenshot({ path: '/tmp/synth-fit-cobalt.png', animations: 'disabled' });
    }

    // 2. Switch through all 5 hardware faceplates on the Play tab
    const faces = [
      ['analog-mono', 'amber'],
      ['retro-fm', 'teal'],
      ['chiptune', 'pixel'],
      ['semi-modular', 'eurorack'],
    ];
    for (const [eng, face] of faces) {
      await playPanel.locator(`[data-synth-engine="${eng}"]`).click();
      await playPanel.locator(`[data-synth-face="${face}"]`).waitFor();
      if (viewport.width === 1280) {
        const box = await playPanel.locator('.hw-synth').boundingBox();
        const keysBox = await playPanel.locator('[data-keys]').boundingBox();
        console.log(`${face} fit: top=${Math.round(box.y)} bottom=${Math.round(box.y + box.height)} keysBottom=${Math.round(keysBox.y + keysBox.height)}`);
        if (face !== 'eurorack') {
          assert.ok(box.y + box.height <= 720, `${face} bottom (${Math.round(box.y + box.height)}) exceeds 720px viewport`);
          await page.screenshot({ path: `/tmp/synth-fit-${face}.png`, animations: 'disabled' });
        }
      }
    }

    // 3. On Patch-20 Modular (semi-modular), patch S&H -> Filter Cutoff via jacks
    const initialCables = await playPanel.locator('[data-cable-index]').count();
    await playPanel.locator('[data-jack-kind="out"][data-jack-id="sh"]').click();
    await playPanel.locator('[data-jack-kind="in"][data-jack-id="cutoff"]').click();
    assert.equal(await playPanel.locator('[data-cable-index]').count(), initialCables + 1);
    assert.ok(await playPanel.locator('.hw-patch-svg path').count() >= initialCables + 1);
    if (viewport.width === 1280) {
      const box = await playPanel.locator('.hw-synth').boundingBox();
      console.log(`eurorack (3 cables) fit: top=${Math.round(box.y)} bottom=${Math.round(box.y + box.height)}`);
      assert.ok(box.y + box.height <= 720, `Patch-20 bottom (${Math.round(box.y + box.height)}) exceeds 720px viewport`);
      await page.screenshot({ path: '/tmp/synth-fit-eurorack.png', animations: 'disabled' });
    }

    // 4. Save As -> persist user patch -> reload & verify in My Patches
    await playPanel.locator('[data-preset-act="saveas"]').click();
    await playPanel.locator('[data-save-name]').fill('My Modular Test');
    await playPanel.locator('[data-save-confirm]').click();
    const myGroupCount = await playPanel.locator('[data-synth-preset] optgroup[label="My Patches"] option', { hasText: 'My Modular Test' }).count();
    assert.equal(myGroupCount, 1);

    if (viewport.width === 1280) {
      // Export .mlsynth.json
      const dlPromise = page.waitForEvent('download');
      await playPanel.locator('[data-preset-act="export"]').click();
      const dl = await dlPromise;
      await dl.saveAs('/tmp/my-modular-test.mlsynth.json');
      const exported = JSON.parse(await readFile('/tmp/my-modular-test.mlsynth.json', 'utf8'));
      assert.equal(exported.format, 'MusicLabSynthPatch');
      assert.equal(exported.name, 'My Modular Test');
      assert.equal(exported.engine, 'semi-modular');
    }

    // Test A/B compare and Rand
    await playPanel.locator('[data-preset-act="ab"]').click();
    assert.equal(await playPanel.locator('[data-preset-act="ab"]').getAttribute('aria-pressed'), 'true');
    await playPanel.locator('[data-preset-act="random"]').click();

    // Play a note on the integrated synth keybed
    const firstKey = playPanel.locator('[data-keys] [data-pitch]').first();
    await firstKey.focus();
    await firstKey.press('Enter');

    // Reload and confirm saved user patch still appears under My Patches
    await page.reload({ waitUntil: 'domcontentloaded' });
    await studio.locator('[data-quick-sound]').waitFor();
    await studio.locator('[data-quick-sound]').selectOption('semi-modular');
    await studio.locator('[data-act="play-instrument"]').click();
    await playPanel.locator('[data-synth-face="eurorack"]').waitFor();
    assert.equal(
      await playPanel.locator('[data-synth-preset] optgroup[label="My Patches"] option', { hasText: 'My Modular Test' }).count(),
      1,
      'User preset should persist across page reload'
    );

    // Check no horizontal overflow
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Horizontal overflow at ${viewport.width}px`);

    // Clean up test preset
    await page.evaluate(() => {
      if (window.MusicSynthPresets) localStorage.removeItem(window.MusicSynthPresets.STORAGE_KEY);
    });
    assert.deepEqual(errors, []);
    console.log(`${viewport.width}×${viewport.height}: Hardware synth UI, Play tab transformation, Patch-20 CV cords, preset Save As/reload/export passed.`);
    await context.close();
  }
} finally {
  await browser.close();
}
