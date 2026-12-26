// The chord builder, voicings and progression studio used the way a student would. Run against node serve-local.js.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';

const url = new URL('lessons/music/theory/chords-and-extended-harmony.html', process.env.MUSIC_TEST_URL || `${SITE}/`).href;
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] });
const errors = [], LEVEL = 'classroomos:harmony-level:v1';
async function open(options, level, hash = '') {
  const page = await (await browser.newContext({ reducedMotion: 'reduce', ...options })).newPage();
  page.on('pageerror', e => errors.push(e.message));
  if (level) await page.addInitScript(([k, v]) => localStorage.getItem(k) || localStorage.setItem(k, v), [LEVEL, level]);
  await page.goto(url + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.AudioKit && document.querySelector('#cp-loop li button'));
  return page;
}
const names = page => page.$$eval('#cp-loop li button > span', l => l.map(n => n.textContent).join(' '));
const type = async (page, id, text) => { await page.fill(id, text); await page.press(id, 'Enter'); };
try {
  const page = await open({ viewport: { width: 1280, height: 900 } }, '4');
  const is = async (want, what) => assert.equal(await names(page), want, what);
  const card = i => page.locator('#cp-loop li').nth(i);
  await is('C G Am F', 'opens with a loop');
  await type(page, '#cp-type-in', 'E7b9');
  await is('C G Am F E7♭9', 'a typed chord is added');
  await type(page, '#cp-type-in', 'H9');
  assert.match(await page.textContent('#cp-loop-status'), /A to G/);
  await is('C G Am F E7♭9', 'a name that is no chord is explained, not added');
  await page.selectOption('#cp-edit-beats', '2');
  await card(1).locator('button').click();
  await page.selectOption('#cp-edit-type', '13');
  await page.selectOption('#cp-edit-bass', 'B');
  await is('C G13/B Am F E7♭9', 'type and bass');

  const from = await card(0).boundingBox(), to = await card(2).boundingBox();
  await page.mouse.move(from.x + 40, from.y + 30);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 30, { steps: 10 });
  await page.mouse.up();
  await is('G13/B Am C F E7♭9', 'mouse drag');
  await card(0).locator('button').focus();
  await page.keyboard.press('Alt+ArrowRight');
  await is('Am G13/B C F E7♭9', 'the keys act on the card with the focus');
  await page.keyboard.press('Delete');
  await is('Am C F E7♭9', 'Delete');
  await page.keyboard.press('Control+z');
  await is('Am G13/B C F E7♭9', 'undo');
  await page.keyboard.press('Control+Shift+z');
  await is('Am C F E7♭9', 'redo, so the focus stayed in the studio');
  await page.selectOption('#cp-loop-key', 'Eb');
  await is('Cm E♭ A♭ G7♭9', 'new key');

  // Timing: chords start exactly as far apart as their lengths say.
  await page.fill('#cp-loop-tempo', '160');
  await page.selectOption('#cp-loop-style', 'root');
  await card(0).locator('button').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await page.evaluate(() => {
    window.starts = [];
    const note = AudioKit.note.bind(AudioKit);
    // Only what Play schedules: the preview of a chosen chord may still be loading on a slow computer.
    const on = () => document.getElementById('cp-loop-play').getAttribute('aria-pressed') === 'true';
    AudioKit.note = o => { if (on() && !starts.includes(o.at)) starts.push(o.at); return note(o); };
  });
  await page.click('#cp-loop-play');
  await page.waitForFunction(() => starts.length >= 5, null, { timeout: 30000 });
  const starts = await page.evaluate(() => window.starts);
  [1.5, 1.5, 1.5, .75].forEach((gap, i) => assert.ok(Math.abs(starts[i + 1] - starts[i] - gap) < 1e-6, 'chord ' + (i + 2) + ' came after ' + (starts[i + 1] - starts[i]) + ' s'));
  assert.equal(await page.locator('#cp-loop .cp-playing').count(), 1);
  await page.click('#block');
  assert.equal(await page.getAttribute('#cp-loop-play', 'aria-pressed'), 'false', 'the builder stops the studio');

  await type(page, '#type-in', 'C6/9');
  assert.equal(await page.textContent('#symbol'), 'C6/9');
  await type(page, '#type-in', 'C13b9');
  await page.click('#add-loop');
  await is('Cm E♭ A♭ G7♭9 C13♭9', 'from the builder to the studio');
  await page.click('[data-cv-chord="Cmaj9"]');
  assert.ok(await page.locator('#cv-cards article').count() >= 5);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#cp-loop li button'));
  await is('Cm E♭ A♭ G7♭9 C13♭9', 'saved in this browser');
  await page.context().close();

  // A finger drags by the grip; anywhere else on a card still scrolls the page.
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, '2');
  const grip = phone.locator('#cp-loop .cp-grip').first();
  await grip.scrollIntoViewIfNeeded();
  await phone.waitForTimeout(500);  // let the page stop scrolling before measuring
  const g = await grip.boundingBox(), third = await phone.locator('#cp-loop li').nth(2).boundingBox();
  const touch = await phone.context().newCDPSession(phone), x = g.x + g.width / 2, y = g.y + g.height / 2;
  const send = (kind, px, py) => touch.send('Input.dispatchTouchEvent', { type: kind, touchPoints: kind === 'touchEnd' ? [] : [{ x: px, y: py }] });
  await send('touchStart', x, y);
  for (let i = 1; i <= 8; i++) await send('touchMove', x + (third.x + third.width / 2 - x) * i / 8, y + (third.y + third.height / 2 - y) * i / 8);
  await send('touchEnd');
  await phone.waitForTimeout(200);
  assert.equal(await names(phone), 'G Am C F', 'touch drag');
  await phone.context().close();

  const link = await open({}, null, '#modulation');
  assert.equal(await link.getAttribute('#main-content', 'data-ch-level'), '3', 'a link into a hidden part turns the level up');
  await link.click('#ch-levels button:first-child');
  assert.equal(await link.locator('#modulation').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('PASS: typing, editing, dragging by mouse and finger, keys, undo, timing, voicings, saving and levels.');
} finally { await browser.close(); }
