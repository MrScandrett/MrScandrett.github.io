// Drives the real Music Lab: add Kaleido 8, use its programs and engines, hear it, export it, survive a reload.
// Needs `node serve-local.js` on :8080 (npm run test:pages starts it).
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const base = process.env.SITE_URL || 'http://127.0.0.1:8080', out = process.env.KALEIDO_SHOTS;
if (out) await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport }), page = await context.newPage(), errors = [];
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/music-lab.html`);
    const tools = page.locator('[data-ref="tools"]'), fx = page.locator('[data-ref="effects"]');
    await tools.locator('[data-fx-pick]').selectOption('browser-kaleido');
    await tools.locator('[data-ch-fx-add-picked]').click();
    const program = host => host.locator('[data-ka-program]').evaluate(s => s.selectedOptions[0].textContent);
    assert.equal(await program(tools), 'Wide Double');
    await tools.locator('[data-ka-step="1"]').click();
    assert.equal(await program(tools), 'Thirds and Fifths');
    await tools.locator('[data-ka-key="a3"]').selectOption({ label: '6th up' });
    assert.equal(await program(tools), 'Your own settings');
    await tools.locator('[data-ka-key="aType"]').selectOption({ label: 'Spiral Shift' });
    await tools.locator('[data-ka-route="1"]').click();
    assert.equal(await tools.locator('[data-ka-route="1"]').getAttribute('aria-pressed'), 'true');
    const shift = tools.locator('[data-ctl][data-key="a1"]');
    assert.equal(await shift.getAttribute('aria-valuemax'), '1000', 'a knob has its algorithm’s limits');
    await shift.focus(); await page.keyboard.press('End');
    await page.waitForTimeout(400);
    if (out) await tools.locator('.ka').screenshot({ path: `${out}/console-${viewport.width}.png` });
    await page.locator('[data-ch-open-fx]').click();
    assert.equal(await fx.locator('[data-ctl][data-key="a1"]').getAttribute('aria-valuenow'), '1000');
    if (out) await fx.locator('.ka').screenshot({ path: `${out}/rack-${viewport.width}.png` });
    // Export's own path: an offline render has to have the unit ready before it starts.
    const peak = await page.evaluate(async () => {
      const c = new OfflineAudioContext(2, 48000, 48000); await MusicLabKaleido.prepare(c);
      const unit = AudioEffects.registry['browser-kaleido'].create(c, { ...KaleidoDSP.normalize({ aType: 8, a1: 200, a3: 1, a4: 0, a5: 20000, a6: 0, aMix: 100, bType: 0 }) });
      const o = c.createOscillator(); o.frequency.value = 500; o.connect(unit.input); unit.output.connect(c.destination); o.start();
      const x = (await c.startRendering()).getChannelData(0); let turns = 0;
      for (let i = 24001; i < 48000; i++) if (x[i - 1] <= 0 && x[i] > 0) turns++;
      return turns * 2;
    });
    assert.ok(Math.abs(peak - 700) < 6, `500 Hz shifted by 200 is ${peak}`);
    if (viewport.width > 700) {
      await page.locator('[data-act="play-instrument"]').click();
      await page.locator('[data-tab="fx"]').click();
      const reads = words => page.waitForFunction(w => new RegExp(w).test(document.querySelector('[data-ref="effects"] [data-ka-read]')?.textContent), words);
      await reads('Listening|In ');
      await fx.locator('[data-fx-action="bypass"]').click();
      await reads('Bypassed');
      await fx.locator('[data-fx-action="bypass"]').click();
      await page.waitForTimeout(1500);       // autosave waits for a quiet moment
      await page.reload();
      await page.locator('[data-tab="tools"]').click();
      await page.locator('[data-channel]').selectOption({ label: 'Keys' });
      assert.equal(await tools.locator('[data-ctl][data-key="a1"]').getAttribute('aria-valuenow'), '1000', 'settings survive a reload');
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll');
    assert.deepEqual(errors, [], errors.join('; '));
    await context.close();
  }
  console.log('Kaleido 8 page check passed');
} finally { await browser.close(); }
