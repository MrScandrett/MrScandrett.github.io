// The guitar's techniques section, recorded and measured: a bend must really climb, and a mute must really be short.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

test('techniques: every card sounds, and each one does what its name says', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 850 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:8080/lessons/music/instruments/guitar.html#techniques');
    await page.locator('.gq-card').first().waitFor({ state: 'visible' });
    assert.equal(await page.locator('.gq-card').count(), 28);
    await page.waitForLoadState('load');
    await page.waitForTimeout(700);   // opening a section stops every sound once; let that pass
    await page.evaluate(async () => {
      const ctx = GuitarAudio.getContext();
      await ctx.resume();
      await MusicSynth.prepare(ctx, [{ instrument: 'pluck', pitches: [40, 45, 52, 57, 64, 69, 76, 82] }]);
      const tap = window.tap = ctx.createScriptProcessor(2048, 1, 1), rate = ctx.sampleRate;
      let tape = null;   // tap is on window because Chrome can collect a node nothing holds
      tap.onaudioprocess = e => { if (tape) tape.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
      AudioKit.output().connect(tap); tap.connect(ctx.destination);
      const midiAt = (x, from) => { // autocorrelation over 60 ms, for notes from E2 to G5
        const n = Math.floor(rate * .06), a = Math.floor(from), lags = [];
        for (let lag = Math.floor(rate / 800); lag < rate / 75; lag++) {
          let c = 0, p = 0, q = 0;
          for (let i = 0; i < n; i++) { const u = x[a + i] || 0, v = x[a + i + lag] || 0; c += u * v; p += u * u; q += v * v; }
          lags[lag] = c / Math.sqrt(p * q || 1);
        }
        const peaks = lags.map((v, i) => (v > lags[i - 1] && v >= lags[i + 1] ? v : 0)), best = Math.max(...peaks.filter(Boolean));
        let lag = peaks.findIndex(v => v > best * .93);
        const [l, m, r] = [lags[lag - 1] || 0, lags[lag], lags[lag + 1] || 0];
        lag += (l - r) / (2 * (l - 2 * m + r) || 1);
        return 69 + 12 * Math.log2(rate / lag / 440);
      };
      window.record = async (button, seconds) => {
        tape = []; button.click();
        await new Promise(done => setTimeout(done, seconds * 1000));
        const x = new Float32Array(tape.length * 2048); tape.forEach((b, i) => x.set(b, i * 2048)); tape = null;
        GuitarAudio.stop(); AudioKit.stopAll?.();
        const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), start = x.findIndex(v => Math.abs(v) > peak * .15);
        let last = x.length - 1; while (last > 0 && Math.abs(x[last]) < peak * .1) last--;
        return { peak, rings: (last - start) / rate, at: ts => ts.map(t => midiAt(x, start + t * rate)) };
      };
      window.hear = async (name, seconds, times = [], which = 0) => {
        const card = [...document.querySelectorAll('.gq-card')].find(c => c.querySelector('h3').textContent.startsWith(name));
        const r = await record(card.querySelectorAll('.gq-play button')[which], seconds);
        await new Promise(done => setTimeout(done, 120));
        return { peak: r.peak, rings: r.rings, midi: r.at(times) };
      };
    });
    const hear = (...args) => page.evaluate(a => hear(...a), args);
    const near = (got, want, label) => got.forEach((m, i) => assert.ok(Math.abs(m - want[i]) < .35, `${label}: heard ${got.map(v => v.toFixed(2))}, wanted ${want}`));

    near((await hear('Hammer-on', 1.3, [.2, .7])).midi, [60, 62], 'hammer-on');
    near((await hear('Pull-off', 1.3, [.2, .7])).midi, [62, 60], 'pull-off');
    near((await hear('Slide', 1.8, [.15, .65, 1.25])).midi, [60, 62, 60], 'slide');
    const bend = (await hear('Bend', 1.6, [.15, .5, 1])).midi;
    near([bend[0], bend[2]], [62, 64], 'bend');
    assert.ok(bend[1] > 62.3 && bend[1] < 63.9, `a bend climbs, it doesn't jump: ${bend[1]}`);
    near((await hear('Bend and release', 1.9, [.15, .75, 1.5])).midi, [62, 64, 62], 'bend and release');
    const wobble = (await hear('Vibrato', 1.7, Array.from({ length: 24 }, (_, i) => .6 + i * .03))).midi;
    assert.ok(Math.max(...wobble) - Math.min(...wobble) > .2 && Math.min(...wobble) > 61.7, `vibrato wobbles upward: ${wobble.map(v => v.toFixed(2))}`);
    near((await hear('Natural harmonic', 1.2, [.2])).midi, [67], 'harmonic');
    assert.ok((await hear('Muted note', .3)).rings < .2, 'a muted note is a click');

    // Every card makes a sound of a sensible size, and nothing clips.
    const peaks = await page.evaluate(async () => {
      const out = [];
      for (const card of document.querySelectorAll('.gq-card')) {
        const r = await record(card.querySelector('.gq-play button'), .55);
        out.push([card.querySelector('h3').firstChild.textContent.trim(), r.peak]);
        await new Promise(done => setTimeout(done, 80));
      }
      return out;
    });
    for (const [name, peak] of peaks) assert.ok(peak > .04 && peak < 1, `${name} peaks at ${peak.toFixed(3)}`);
    if (process.env.SHOW) console.log(peaks.map(([n, p]) => `${n} ${p.toFixed(2)}`).join(', '));

    // Filters, stop on second press, and one sound at a time.
    await page.locator('.gq-sets button', { hasText: 'Fretting hand' }).click();
    assert.equal(await page.locator('.gq-card:visible').count(), 8);
    const buttons = page.locator('.gq-card:visible .gq-play button');
    await buttons.nth(0).click(); await buttons.nth(1).click();
    assert.equal(await page.locator('#techniques .is-playing').count(), 1);
    await buttons.nth(1).click();
    assert.equal(await page.locator('#techniques .is-playing').count(), 0);
    await page.locator('#techniques a[href="#guide-techniques"]').click();
    await page.locator('#guide-techniques[aria-pressed="true"]').waitFor({ state: 'visible' });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
