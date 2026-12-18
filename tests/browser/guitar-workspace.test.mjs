import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const url = `${process.env.GUITAR_TEST_ORIGIN || 'http://127.0.0.1:8080'}/lessons/music/instruments/guitar.html`;

test('guitar workspace preserves editing focus, reveals loaded grips, and stops competing playback', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.locator('.iw-navigation select').selectOption({ label: 'Chord builder' });
    const cell = page.locator('#gcBuilderBoard [data-string="E6"] button').nth(2);
    await cell.focus();
    await page.keyboard.press('Enter');
    assert.equal(await cell.evaluate(el => el === document.activeElement), true);
    assert.equal(await cell.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Enter');
    assert.equal(await cell.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('#gcScaleRootPicker .is-active').getAttribute('aria-pressed'), 'true');

    await page.locator('.iw-navigation select').selectOption({ label: 'Scales and modes' });
    assert.equal(await page.locator('#builder').isVisible(), false);
    // Find an actual library grip above the builder's original nine-fret limit.
    const highGrip = await page.evaluate(() => {
      document.querySelector('#encyclopedia').closest('details').open = true;
      for (const root of document.querySelector('#gcRootPicker').children) {
        root.click();
        for (const form of document.querySelector('#gcFormPicker').children) {
          form.click();
          const notes = document.querySelectorAll('#gcEncBoard .has-note');
          if ([...notes].some(n => /fret (1\d)/.test(n.getAttribute('aria-label')))) {
            document.querySelector('#gcSendToBuilder').click();
            return true;
          }
        }
      }
      return false;
    });
    assert.equal(highGrip, true, 'exercise a real high-position library chord');
    assert.equal(await page.locator('#builder').isVisible(), true);
    assert.equal(await page.locator('#gcBuilderBoard').evaluate(el => [...el.querySelectorAll('.has-note')].some(n => /fret (1\d)/.test(n.getAttribute('aria-label')))), true);
    assert.equal(await page.locator('#builder h2').first().evaluate(el => el === document.activeElement), true);

    await page.locator('#studioPlay').evaluate(el => el.click());
    assert.match(await page.locator('#studioPlay').textContent(), /Stop progression/);
    await page.locator('.iw-navigation select').selectOption({ label: 'Scales and modes' });
    await page.locator('#studioScaleRoute button').first().evaluate(el => el.click());
    assert.equal(await page.locator('#studioPlay').textContent(), 'Play progression');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('the guitar toolbar never covers the open tool, and scores show every system', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--mute-audio'] });
  try {
    for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(url);
      await page.locator('.iw-home').waitFor();
      const tools = ['home', 'first-sound', 'progressions', 'encyclopedia', 'builder', 'scales', 'guitarTechnique'];
      for (const label of tools) {
        if (label !== 'home') await page.evaluate(id => {
          const back = document.querySelector('.iw-back');
          if (!back.hidden) back.click();
          document.querySelector(`.iw-home a[href="#${id}"]`).click();
        }, label);
        const overlap = await page.evaluate(() => document.querySelector('.instrument-workspace > .creation-app-toolbar').getBoundingClientRect().bottom -
          document.querySelector('.iw-panel:not([hidden])').getBoundingClientRect().top);
        assert.ok(overlap <= 1, `${label} at ${width}px: the toolbar covers ${overlap}px`);
      }
      const hidden = await page.evaluate(() => {
        window.InstrumentStations.open('playapiece');
        return [...document.querySelectorAll('#gtPieceRow button')].map(button => {
          button.click();
          const score = document.getElementById('gtPieceScore');
          return [button.textContent, score.scrollHeight - score.clientHeight];
        }).filter(([, cut]) => cut > 1);
      });
      assert.deepEqual(hidden, [], `scores cut off at ${width}px`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('one path: start, finish steps, go Back one press at a time, and continue on return', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--mute-audio'] });
  try {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      const view = (name, hash) => page.waitForFunction(([v, h]) => document.querySelector('main').dataset.guitarView === v &&
        (h === undefined || location.hash === h), [name, hash], { timeout: 5000 });
      const start = page.locator('#guitarStart');
      await view('home');
      assert.equal(await start.textContent(), 'Start: Tune your strings');
      assert.equal(await page.locator('#stations').isVisible(), false, 'the old directory is not shown as well');
      // Every entry of the path, tools and reference list opens something.
      const broken = await page.evaluate(() => [...document.querySelectorAll('.iw-home a[href^="#"]')]
        .filter(a => a.hash !== '#worksheet' && !document.getElementById(a.hash.slice(1))).map(a => a.hash));
      assert.deepEqual(broken, []);
      // No lesson section was lost when the directory went away.
      const unlisted = await page.evaluate(() => window.InstrumentStations.stations.map(s => s.id)
        .filter(id => !document.querySelector(`.iw-home a[href="#${id}"]`)));
      assert.deepEqual(unlisted, []);

      await start.click();
      await view('tool', '#first-sound');
      assert.equal(await page.locator('.gtr-hero').isVisible(), false);
      for (const [name, id] of [['lesson', 'anatomy'], ['lesson', 'setup'], ['lesson', 'reading'], ['tool', 'progressions']]) {
        await page.locator('.gp-done').click();
        await view(name, '#' + id);
      }
      await page.locator('.iw-back').click();
      await view('home', '#stations');
      assert.equal(await page.locator('.gp-count').textContent(), '4 of 13 done');
      for (const [name, id] of [['tool', 'progressions'], ['lesson', 'reading'], ['lesson', 'setup']]) {
        await page.evaluate(() => history.back());
        await view(name, '#' + id);
      }
      await page.locator('.ist-home').click();
      await view('home', '#stations');
      await page.goto('about:blank');
      await page.goto(url);
      await view('home');
      // Going Back reopened "Hold the guitar", already done, so Continue offers the next unfinished step.
      assert.equal(await start.textContent(), 'Continue: Change between two chords');
      await page.locator('.gp-step').first().locator('.gp-tick').click();
      assert.equal(await page.locator('.gp-count').textContent(), '3 of 13 done');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.evaluate(() => localStorage.clear());
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
