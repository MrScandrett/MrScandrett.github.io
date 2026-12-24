// The chord reference, polychords and 4ths used the way a student would. Run against node serve-local.js.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';

const url = new URL('lessons/music/theory/chords-and-extended-harmony.html', process.env.MUSIC_TEST_URL || `${SITE}/`).href;
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] });
const errors = [], shots = process.env.SHOTS;
try {
  for (const [name, viewport] of [['desk', { width: 1280, height: 900 }], ['phone', { width: 375, height: 812 }]]) {
    const page = await (await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: name === 'phone' })).newPage();
    page.on('pageerror', e => errors.push(name + ': ' + e.message));
    await page.goto(url + '#stacked', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.AudioKit && document.querySelector('#cr-panel h4') && document.querySelector('#pc-sum').textContent);
    assert.ok(await page.isVisible('#stacked'), 'a link into the section turns the level up');
    const title = () => page.textContent('#cr-panel h4'), chip = t => page.locator('.cr-chips button', { hasText: new RegExp('^' + t + '$') });

    await chip('C7♯9').click();
    assert.equal(await title(), 'C7♯9');
    // The card leaves a group above; the button being pressed must not move.
    const next = chip('Cm13♯11');
    await next.scrollIntoViewIfNeeded();
    const top = (await next.boundingBox()).y;
    await next.click();
    assert.equal(await title(), 'Cm13♯11');
    assert.ok(Math.abs((await next.boundingBox()).y - top) < 3, name + ': the pressed chord jumped');
    await page.waitForFunction(() => document.querySelector('#cr-status').textContent === 'Cm13♯11');
    await page.fill('#cr-find', 'Fm9');
    assert.equal(await title(), 'Fm9');
    await page.locator('.cr-near button', { hasText: 'Fmaj9' }).or(page.locator('.cr-near button').first()).first().click();
    await page.fill('#cr-find', 'zebra');
    assert.match(await page.textContent('#cr-status'), /No chord matches/);
    await page.fill('#cr-find', '');
    await page.selectOption('#cr-root', 'E♭');
    if (shots) await page.locator('#reference').screenshot({ path: shots + '/ref-' + name + '.png' });

    await page.locator('#pc-presets button').nth(1).click();
    assert.match(await page.textContent('#pc-sum'), /C7♯9/);
    await page.selectOption('#pc-kind', 'bass');
    assert.match(await page.textContent('#pc-sum'), /sounds like Cm7/);
    await page.locator('#pc-presets button').first().click();
    await page.locator('#q-kind button').last().click();
    assert.match(await page.textContent('#q-sum'), /C · F · B♭ · E♭ · G/);
    await page.click('#q-walk');
    await page.waitForFunction(() => /C major/.test(document.querySelector('#q-status').textContent));
    if (shots) await page.locator('#stacked').screenshot({ path: shots + '/stack-' + name + '.png' });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, name + ': sideways scroll ' + wide);
    await page.click('#pc-open');
    assert.equal(await page.textContent('#symbol'), 'C13♯11');
    assert.equal(await title(), 'C13♯11', 'the reference follows the builder');
    await page.fill('#type-in', 'D/C7'); await page.press('#type-in', 'Enter');
    assert.match(await page.textContent('#status'), /two chords at once/);
  }
  assert.deepEqual(errors, []);
  console.log('Chord reference and polychords: OK');
} finally { await browser.close(); }
