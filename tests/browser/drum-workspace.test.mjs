import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

// The drum workspace on the real page: rooms, settings, undo, presets, saving. Run against node serve-local.js.
const URL = 'http://127.0.0.1:8080/lessons/music/instruments/drums.html';
const ON = '.dr-cell[aria-pressed="true"]';

async function open(browser, options = {}, hash = '') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(URL + hash);
  await page.locator('.dw-room').first().waitFor();
  // The site header grows just after load and slides away on scroll, moving the lesson each time. Do what a
  // person does: scroll to the workspace, let the page come to rest, then press.
  await page.locator('.dw-rooms').scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(done => {
    let last = NaN, since = 0;
    requestAnimationFrame(function check(now) {
      const top = document.querySelector('.dw-rooms').getBoundingClientRect().top;
      if (top !== last) { last = top; since = now; }
      if (now - since > 800) done(); else requestAnimationFrame(check);
    });
  }));
  return { context, page, errors, lit: () => page.locator('#build ' + ON).count() };
}

test('undo, presets, resets and saved beats work and survive a reload', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const { page, errors, lit } = await open(browser);
    const start = await lit();
    assert.ok(start > 0, 'opens on a beat');
    const undo = page.locator('#build [data-dw-undo]'), redo = page.locator('#build [data-dw-redo]');
    assert.equal(await undo.getAttribute('aria-disabled'), 'true');
    await page.locator('#build .dr-cell[aria-pressed="false"]:visible').first().click();
    assert.equal(await lit(), start + 1);
    await undo.click();
    assert.equal(await lit(), start);
    await redo.click();
    assert.equal(await lit(), start + 1);
    await page.keyboard.press('Control+z');
    assert.equal(await lit(), start, 'Ctrl+Z undoes');
    await page.keyboard.press('Control+Shift+z');
    assert.equal(await lit(), start + 1, 'Ctrl+Shift+Z redoes');

    await page.locator('.dw-gear').click();
    const set = key => page.locator(`#drSettings [data-dw-set="${key}"]`);
    assert.ok(await set('meter').isVisible());
    await page.locator('[data-dw-preset="beginner"]').click();
    assert.equal(await set('countIn').isChecked(), true);
    assert.equal(await set('size').inputValue(), 'large');
    assert.equal(await lit(), start + 1, 'a preset leaves the beat alone');
    await undo.click();
    assert.equal(await set('countIn').isChecked(), false, 'a preset is one undo step');

    // Swing: one drag is one step.
    await set('swing').check();
    await set('swingAmount').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
    const swung = await set('swingAmount').inputValue();
    await undo.click();
    assert.notEqual(await set('swingAmount').inputValue(), swung);
    assert.equal(await set('swing').isChecked(), true);

    await page.locator('[data-dw-save] input').fill('My beat');
    await page.locator('[data-dw-save] button').click();
    assert.equal(await page.locator('.dw-beat').count(), 1);
    await page.locator('[data-dw-reset="beat"]').click();
    assert.equal(await lit(), 0);
    await page.locator('.dw-beat').click();
    assert.equal(await lit(), start + 1, 'opening a saved beat brings it back');
    await set('click').check();
    await page.locator('[data-dw-reset="settings"]').click();
    assert.equal(await set('click').isChecked(), false);
    assert.equal(await set('swing').isChecked(), true, 'swing belongs to the beat, so it stays');
    assert.equal(await lit(), start + 1, 'resetting settings keeps the beat');

    await page.waitForTimeout(500);
    await page.reload();
    await page.locator('.dw-room').first().waitFor();
    assert.equal(await lit(), start + 1, 'the beat is still there after a reload');
    assert.ok(await page.locator('#drSettings').isVisible(), 'settings stay open if they were open');
    await undo.click();
    assert.equal(await set('click').isChecked(), true, 'undo reaches back past the reload');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('changes are heard without stopping the beat', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const { page, errors } = await open(browser);
    const play = page.locator('#build .dr-play').first();
    await play.click();
    await page.waitForFunction(() => /stop|pause/i.test(document.querySelector('#build .dr-play').textContent));
    const playing = async why => { await page.waitForTimeout(250); assert.match(await play.textContent(), /stop|pause/i, why); };
    await page.locator('#build .dr-cell[aria-pressed="false"]:visible').first().click();
    await playing('after a new hit');
    await page.locator('#build input[type="range"]').first().fill('120');
    await playing('after a speed change');
    await page.locator('.dw-gear').click();
    await page.locator('[data-dw-preset="machine"]').click();
    await playing('after a preset');
    await page.locator('#build [data-dw-undo]').click();
    await playing('after undo');
    await page.locator('.creation-app-toolbar [aria-label="Stop sound"]').click();
    await page.waitForFunction(() => /play/i.test(document.querySelector('#build .dr-play').textContent));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('rooms open from the toolbar and links, and settings become a sheet on a phone', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    await Promise.all([320, 390, 820, 1440].map(async width => {
      const { page, errors } = await open(browser, { viewport: { width, height: 844 }, hasTouch: width < 900 });
      for (const [room, id] of [['learn', 'first-sound'], ['practice', 'exercise-lab'], ['studio', 'mics'], ['compose', 'build']]) {
        await page.locator(`.dw-room[data-dw-room="${room}"]`).click();
        assert.ok(await page.locator('#' + id).isVisible(), `${width}: ${room} shows #${id}`);
        assert.equal(await page.locator('.dw-room[aria-pressed="true"]').getAttribute('data-dw-room'), room);
        assert.equal(await page.locator('.dw-gear').isVisible(), room !== 'learn');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}: ${room} fits`);
      }
      await page.locator('.dw-gear').click();
      const sheet = await page.locator('dialog.dw-sheet').evaluate(d => d.open);
      assert.equal(sheet, width < 1000, `${width}: sheet or sidebar`);
      assert.ok(await page.locator('#drSettings').isVisible());
      if (sheet) {
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#drSettings').isVisible(), false);
        assert.ok(await page.locator('.dw-gear').evaluate(b => b === document.activeElement), 'focus returns to the button');
      }
      assert.deepEqual(errors, []);
    }));
    for (const id of ['mics', 'exercise-lab', 'build']) {
      const { page, context } = await open(browser, {}, '#' + id);
      assert.ok(await page.locator('#' + id).isVisible(), `#${id} opens its room`);
      await context.close();
    }
  } finally { await browser.close(); }
});

test('a homework link opens its beat and never loses the student’s own', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const { page, errors, lit } = await open(browser);
    const empty = page.locator('#build .dr-cell[aria-pressed="false"]:visible').first();
    await empty.click();
    const own = await lit();
    const hash = await page.evaluate(() => window.GrooveSheetCore.hashFor({ tracks: { kick: 'x-------x-------', snare: '----x-------x---' }, tempo: 77, meter: '4/4' }));
    await page.waitForTimeout(500);
    await page.goto('about:blank');
    await page.goto(URL + hash);
    await page.locator('.dw-room').first().waitFor();
    assert.equal(await lit(), 4, 'the link’s beat is on the grid');
    await empty.click();
    await page.waitForTimeout(500);
    await page.reload();
    await page.locator('.dw-room').first().waitFor();
    assert.equal(await lit(), 5, 'a reload keeps the student’s change to it');
    await page.locator('#build [data-dw-undo]').click();
    await page.locator('#build [data-dw-undo]').click();
    assert.equal(await lit(), own, 'undo goes back to the student’s own beat');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('beats can be cut into triplets one at a time, and changing back returns the rhythm', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    await Promise.all([390, 1440].map(async width => {
      const { page, errors } = await open(browser, { viewport: { width, height: 900 }, hasTouch: width < 900 });
      const get = () => page.evaluate(() => window.DrumLab.builder.get());
      const parts = page.locator('.dr-parts'), before = await get();
      await parts.selectOption('3');
      assert.deepEqual((await get()).splits, { hands: [3, 3, 3, 3], feet: [3, 3, 3, 3] });
      assert.equal(await page.locator('#build .dr-grid-row:has([data-at^="hat:"]) .dr-cell').count(), 12);
      await parts.selectOption('4');
      assert.deepEqual((await get()).tracks, before.tracks, 'sixteenths again gives the first rhythm back');
      await parts.selectOption('apart');
      const kick = page.locator('[data-at="split:feet:1"]');
      await kick.focus();
      await kick.selectOption('3');
      assert.deepEqual((await get()).splits, { feet: [4, 3, 4, 4] }, 'only what differs from sixteenths is kept');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.at), 'split:feet:1', 'focus stays on the menu');
      await page.locator('[data-at="kick:6720"]').click();
      assert.equal(await page.locator('[data-at="kick:6720"]').getAttribute('aria-label'), 'Kick, beat 2, part 2 of 3, on');
      await page.keyboard.press('ArrowUp');
      assert.match(await page.evaluate(() => document.activeElement.dataset.at), /^snare:/);
      for (let i = 0; i < 4; i++) await page.locator('#build [data-dw-undo]').click();
      assert.deepEqual((await get()).tracks, before.tracks);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ': the page does not scroll sideways');
      assert.deepEqual(errors, []);
    }));
  } finally { await browser.close(); }
});

test('triplets, swing and hands against foot are played at the right moments', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const { page, errors } = await open(browser);
    await page.evaluate(() => {
      window.starts = [];
      const start = AudioScheduledSourceNode.prototype.start, sample = AudioBufferSourceNode.prototype.start;
      AudioScheduledSourceNode.prototype.start = function (t) { window.starts.push(t || 0); return start.apply(this, arguments); };
      AudioBufferSourceNode.prototype.start = function (t) { window.starts.push(t || 0); return sample.apply(this, arguments); };
    });
    // Onsets within one bar, in beats, whatever the kit layers under each hit.
    const heard = async beat => {
      await page.evaluate(b => { window.DrumLab.builder.put(b); window.starts.length = 0; }, beat);
      await page.locator('#build .dr-play').first().click();
      await page.waitForTimeout(2600);
      await page.locator('#build .dr-play').first().click();
      const at = (await page.evaluate(() => window.starts)).filter(t => t > 0).sort((a, b) => a - b), beats = at.map(t => (t - at[0]) * 2);
      return beats.filter((t, i) => (!i || t - beats[i - 1] > 0.09) && t < 3.99).map(t => Math.round(t * 100) / 100);
    };
    const plain = { meter: '4/4', tempo: 120, click: false, countIn: false, swing: false, feel: 'exact', splits: {} };
    const close = (got, want, why) => { assert.equal(got.length, want.length, why + ': ' + got); got.forEach((t, i) => assert.ok(Math.abs(t - want[i]) < 0.02, `${why}: ${got}`)); };
    close(await heard({ ...plain, splits: { hands: [3, 3, 3, 3] }, tracks: { snare: 'xxxxxxxxxxxx' } }), Array.from({ length: 12 }, (_, i) => i / 3), 'triplets');
    close(await heard({ ...plain, swing: true, swingAmount: 100, swingUnit: 'eighth', tracks: { snare: 'x-x-x-x-x-x-x-x-' } }), [0, .667, 1, 1.667, 2, 2.667, 3, 3.667], 'swing');
    close(await heard({ ...plain, splits: { hands: [3, 3, 3, 3] }, tracks: { snare: 'xxxxxxxxxxxx', kick: 'x-x-x-x-x-x-x-x-' } }),
      [0, 1, 2, 3].flatMap(b => [b, b + .333, b + .5, b + .667]), 'three against two');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('every printable page opens, and the hi-hat foot is drawn, played and shared', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const { page, errors } = await open(browser, {}, '#groove-family-hat-foot');
    const box = page.locator('#groove-families');
    assert.ok(await box.isVisible());
    const pages = await box.locator('button[id^="groove-family-"]').evaluateAll(all => all.map(b => b.id));
    assert.equal(pages.length, 8 + 27 + 4);
    // Draw every bar of every page; a bad number would show up as NaN in the drawing.
    const bad = await page.evaluate(() => [...window.GrooveFamilies.FAMILIES, ...window.DrumDrills.PAGES, ...window.DrumRudiments.PAGES].flatMap(f => f.versions.filter(v => /NaN|undefined/.test(window.DrumLab.renderStaff(v, { crop: true }).svg.outerHTML)).map(v => v.name)));
    assert.deepEqual(bad, []);
    for (const id of pages) { await box.locator('#' + id).evaluate(b => b.click()); assert.equal(await box.locator('svg.dr-staff').count() > 0, true, id); }

    const hash = await page.evaluate(() => window.GrooveSheetCore.hashFor(window.DrumDrills.PAGES.find(p => p.id === 'hat-foot').versions[5]));
    assert.match(hash, /&foot=----x-------x---/);
    await page.goto('about:blank');
    await page.goto(URL + hash);
    await page.locator('.dw-room').first().waitFor();
    assert.equal(await page.evaluate(() => window.DrumLab.builder.get().tracks.pedal), '----x-------x---');
    assert.equal(await page.locator('#build [data-at^="pedal:"][aria-pressed="true"]').count(), 2, 'the foot has its own row in the builder');
    await page.locator('#build .dr-play').first().click();
    await page.waitForTimeout(1500);
    assert.match(await page.locator('#build .dr-play').first().textContent(), /stop|pause/i);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
