// Plays the sandbox that opens each instrument lesson: keys, touch, strumming, slides, sounds and the loop.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BASE = process.env.JAM_URL || 'http://127.0.0.1:8080';
let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }); });
after(() => browser.close());

async function open(page) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(`${BASE}/lessons/music/instruments/${page}.html`);
  await p.waitForSelector('.jam .jam-cell', { state: 'attached' });
  await p.evaluate(() => {
    window.log = [];
    const note = AudioKit.note;
    AudioKit.note = o => {
      const v = note(o), entry = { midi: o.midi, instrument: o.instrument, at: o.at, duration: o.duration, glides: [], released: false };
      log.push(entry);
      if (!v) return v;
      const release = v.release, glide = v.glide;
      v.release = function (...a) { entry.released = true; return release.apply(v, a); };
      if (glide) v.glide = function (m, ...a) { entry.glides.push(m); return glide.call(v, m, ...a); };
      return v;
    };
    const drums = AudioKit.drums;
    AudioKit.drums = (...a) => { const d = drums(...a); return d && { hit: (n, w, vel, o) => { log.push({ drum: n, at: w }); return d.hit(n, w, vel, o); } }; };
  });
  return p;
}
const log = p => p.evaluate(() => window.log);

test('guitar: letters strum up and down, a swipe plucks each string it crosses', async () => {
  const p = await open('guitar');
  await p.keyboard.press('a');
  assert.deepEqual((await log(p)).map(n => n.midi), [43, 47, 50, 55, 59, 67], 'open G chord, low to high');
  await p.evaluate(() => { log.length = 0; });
  await p.keyboard.press('q');
  assert.deepEqual((await log(p)).map(n => n.midi), [67, 59, 55, 50, 47, 43], 'and back up');
  await p.evaluate(() => { log.length = 0; });
  const at = await p.locator('.jam-strings').boundingBox(), x = at.x + at.width * .75;
  await p.mouse.move(x, at.y + 4); await p.mouse.down();
  await p.mouse.move(x, at.y + at.height - 4); await p.mouse.up();   // one fast jump still sounds every string
  assert.deepEqual((await log(p)).map(n => n.midi), [43, 47, 50, 55, 59, 67]);
  await p.getByRole('button', { name: 'Single notes' }).click();
  assert.equal(await p.locator('.jam-finger[aria-keyshortcuts]').count(), 9);
  // Pushing a fretted string sideways raises the note and never lowers it.
  await p.evaluate(() => { log.length = 0; });
  const note = await p.locator('.jam-finger[aria-label="D on the B string"] strong').boundingBox(), cx = note.x + note.width / 2, cy = note.y + note.height / 2;
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy + 30, { steps: 5 }); await p.mouse.up();
  const [bent] = await log(p);
  assert.equal(bent.midi, 62);
  assert.ok(bent.glides.length > 1 && bent.glides.every(m => m >= 62 && m <= 64) && bent.glides.at(-1) > 62.3, String(bent.glides));
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('saxophone and violin: a held note sustains, slides and stops', async () => {
  for (const page of ['saxophone', 'violin-fingerboard']) {
    const p = await open(page);
    await p.keyboard.down('a');
    let [n] = await log(p);
    assert.equal(n.duration, null, page); assert.equal(n.released, false);
    await p.keyboard.up('a');
    [n] = await log(p);
    assert.equal(n.released, true, page);
    await p.evaluate(() => { log.length = 0; });
    const cells = p.locator(page === 'saxophone' ? '.jam-strip-note' : '.jam-finger[aria-label$="on the D string"]');
    await cells.nth(0).hover(); await p.mouse.down(); await cells.nth(1).hover(); await cells.nth(2).hover();
    const notes = await log(p);
    assert.equal(notes.length, 1, `${page}: sliding does not start a new note`);
    assert.ok(notes[0].glides.length >= 2, page);
    await p.mouse.up();
    assert.equal((await log(p))[0].released, true);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test('kalimba slides across tines; ukulele strums; drums answer keys and taps', async () => {
  let p = await open('kalimba');
  await p.locator('.jam-tine').nth(5).hover(); await p.mouse.down();
  for (const i of [6, 7, 8]) await p.locator('.jam-tine').nth(i).hover();
  await p.mouse.up();
  assert.deepEqual([...new Set((await log(p)).map(n => Math.floor(n.midi)).filter(m => m < 70))], [69, 65, 62, 60]);
  await p.close();
  p = await open('ukulele');
  await p.keyboard.press('a');
  assert.deepEqual((await log(p)).map(n => n.midi), [67, 60, 64, 72]);
  await p.close();
  p = await open('drums');
  await p.keyboard.press('a'); await p.keyboard.press('s');
  await p.locator('.jam-drum', { hasText: 'Ride' }).click();
  assert.deepEqual((await log(p)).map(n => n.drum), ['kick', 'snare', 'ride']);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('four bars record and loop, and the sound choice is remembered', async () => {
  const p = await open('drums');
  await p.locator('.jam input[type=range]').fill('160');
  await p.getByRole('button', { name: /Record 4 bars/ }).click();
  await p.waitForFunction(() => /bar 1/.test(document.querySelector('.jam-status').textContent));
  await p.keyboard.press('s');
  await p.waitForFunction(() => /^Looping/.test(document.querySelector('.jam-status').textContent), null, { timeout: 12000 });
  await p.waitForFunction(() => log.filter(n => n.drum === 'snare').length >= 2, null, { timeout: 8000 });
  await p.getByRole('button', { name: '■ Stop' }).click();
  const count = (await log(p)).length;
  await p.waitForTimeout(500);
  assert.equal((await log(p)).length, count, 'Stop stops the loop');
  await p.getByRole('button', { name: 'Undo layer' }).click();
  assert.ok(await p.getByRole('button', { name: '▶ Play' }).isDisabled());
  await p.getByRole('button', { name: 'Drum machine' }).click();
  await p.reload();
  assert.equal(await p.locator('.jam-sound[aria-pressed=true]').textContent(), 'Drum machine');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('violin: rocking the finger is vibrato, and the labels match the pitch on a cello', async () => {
  const p = await open('violin-fingerboard');
  const box = await p.locator('.jam-finger[aria-label="B on the A string"] strong').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await p.mouse.move(x, y); await p.mouse.down();
  for (const dx of [6, -6, 6, -6]) await p.mouse.move(x + dx, y);
  const [n] = await log(p);
  assert.equal(n.midi, 71); assert.equal(n.released, false);
  assert.ok(Math.max(...n.glides) > 71.03 && Math.min(...n.glides) < 70.97 && n.glides.every(m => Math.abs(m - 71) < .5), String(n.glides));
  await p.mouse.up();
  await p.getByRole('button', { name: 'Cello' }).click();
  await p.evaluate(() => { log.length = 0; });
  await p.locator('.jam-finger[aria-label="D on the C string"]').click();
  assert.equal((await log(p))[0].midi, 38, 'a real cello D, a tone above its lowest string');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('the pretend full screen leaves the header behind and puts the sandbox back', async () => {
  const p = await open('kalimba');
  await p.evaluate(() => { document.querySelector('.jam').requestFullscreen = null; });
  await p.getByRole('button', { name: 'Full screen', exact: true }).first().click();
  assert.ok(await p.evaluate(() => !!document.elementFromPoint(innerWidth / 2, 12).closest('.jam')), 'nothing sits on top of it');
  await p.keyboard.press('a');
  assert.ok((await log(p)).length);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => document.querySelector('main').firstElementChild.className.includes('jam')), true);
  await p.close();
});

test('typing in a field or using another tool never plays the sandbox', async () => {
  const p = await open('saxophone');
  await p.locator('.jam select').first().focus();
  await p.keyboard.press('a');
  assert.equal((await log(p)).length, 0);
  await p.close();
});
