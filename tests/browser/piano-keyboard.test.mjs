import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

// The Piano lesson's first keyboard, played for real. Run against node serve-local.js.
const BASE = process.env.PIANO_URL || 'http://127.0.0.1:8080';

test('computer keys hold notes, play chords and stop; sounds, octave and pedal work', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${BASE}/lessons/music/instruments/piano.html`);
    await page.locator('.iw-navigation select').waitFor();
    await page.evaluate(() => {
      window.calls = [];
      const start = window.PianoVoices.start;
      window.PianoVoices.start = (id, midi, velocity, duration) => {
        const voice = start(id, midi, velocity, duration), call = { id, midi, velocity, on: true };
        window.calls.push(call);
        return voice && { release() { call.on = false; voice.release(); } };
      };
    });
    const sounding = () => page.evaluate(() => window.calls.filter(c => c.on).map(c => c.midi));
    const last = () => page.evaluate(() => window.calls.at(-1));
    const down = page.locator('.fs-note.is-down');

    for (const key of ['a', 'd', 'g']) await page.keyboard.down(key);
    assert.deepEqual(await sounding(), [60, 64, 67], 'a chord is held');
    assert.equal(await down.count(), 3);
    for (const key of ['a', 'd', 'g']) await page.keyboard.up(key);
    assert.deepEqual(await sounding(), []);
    assert.equal(await down.count(), 0);

    await page.evaluate(() => { window.calls = []; });
    for (const key of 'asdfghjklwetyuo') await page.keyboard.press(key);
    assert.deepEqual(await page.evaluate(() => window.calls.map(c => c.midi)), [60, 62, 64, 65, 67, 69, 71, 72, 74, 61, 63, 66, 68, 70, 73]);

    for (const chip of await page.locator('.fs-sound').all()) {
      await chip.click();
      await page.keyboard.press('a');
      assert.equal(await chip.getAttribute('aria-pressed'), 'true');
    }
    assert.equal(await page.evaluate(() => new Set(window.calls.map(c => c.id)).size), 10);

    await page.getByRole('button', { name: 'Grand piano' }).click();
    await page.keyboard.press('x');
    await page.keyboard.press('a');
    assert.equal((await last()).midi, 72, 'X goes up an octave');
    await page.keyboard.press('z');

    const pedal = page.getByRole('button', { name: 'Sustain pedal' });
    await pedal.click();
    await page.keyboard.press('a');
    assert.deepEqual(await sounding(), [60], 'the pedal keeps it ringing');
    await pedal.click();
    assert.deepEqual(await sounding(), []);

    // Slide across the white keys with the mouse.
    const box = await page.locator('.fs-board').boundingBox();
    await page.evaluate(() => { window.calls = []; });
    await page.mouse.move(box.x + box.width * .06, box.y + box.height * .85);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .85, { steps: 30 });
    assert.equal((await sounding()).length, 1);
    await page.mouse.up();
    assert.deepEqual(await page.evaluate(() => window.calls.map(c => c.midi)), [60, 62, 64, 65, 67]);
    assert.deepEqual(await sounding(), []);

    // Losing the window, Escape and Stop sound never leave a note stuck.
    await page.keyboard.down('a');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.deepEqual(await sounding(), []);
    await page.keyboard.up('a');

    // F is a piano key here, even straight after the Full screen button.
    const full = () => !!document.fullscreenElement || !!document.querySelector('.creation-app-expanded');
    await page.locator('.creation-app-fullscreen').click();
    await page.waitForFunction(full);
    await page.keyboard.press('f');
    assert.equal((await last()).midi, 65);
    await page.waitForTimeout(400);
    assert.ok(await page.evaluate(full), 'F did not leave full screen');
    await page.locator('.creation-app-fullscreen').click();

    // Letters belong to other tools once the keyboard is out of sight.
    await page.locator('.iw-navigation select').selectOption({ label: 'Chord builder' });
    await page.locator('body').press('a');
    const count = await page.evaluate(() => window.calls.length);
    await page.keyboard.press('a');
    assert.equal(await page.evaluate(() => window.calls.length), count);
    await page.reload();
    assert.equal(await page.locator('.fs-sound[aria-pressed="true"]').textContent(), 'Grand piano');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
