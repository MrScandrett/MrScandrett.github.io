import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import assert from 'node:assert/strict';
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';

const URL = `${SITE}/music-lab.html`;
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--disable-dev-shm-usage'],
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.MusicSynthEngines && window.MusicSynth));

  const results = await page.evaluate(async () => {
    const Engines = window.MusicSynthEngines;
    const Synth = window.MusicSynth;
    const sr = 44100;

    async function renderVoice(engineId, settings, opts = {}) {
      const length = Math.round(sr * (opts.seconds || 0.7));
      const oc = new OfflineAudioContext(2, length, sr);
      const voice = Synth.startVoice(oc, oc.destination, 'synth', opts.pitch ?? 60, opts.vel ?? 0.85, 0.02, null, {
        engine: engineId,
        ...settings,
      });
      if (opts.updateAt && opts.updateSettings) {
        voice.update(opts.updateSettings, opts.updateAt);
      }
      if (opts.glideTo && opts.glideAt) {
        voice.glide(opts.glideTo, opts.glideAt, 0.02);
      }
      if (opts.cc74 !== undefined) {
        voice.setControl(74, opts.cc74, 0.15);
      }
      voice.release(opts.releaseAt || 0.45);
      const buf = await oc.startRendering();
      const l = buf.getChannelData(0);
      const r = buf.getChannelData(1);
      let sumSq = 0;
      let peak = 0;
      let bad = false;
      for (let i = 0; i < l.length; i++) {
        const a = l[i], b = r[i];
        if (!Number.isFinite(a) || !Number.isFinite(b)) { bad = true; break; }
        sumSq += 0.5 * (a * a + b * b);
        const m = Math.max(Math.abs(a), Math.abs(b));
        if (m > peak) peak = m;
      }
      return { rms: Math.sqrt(sumSq / l.length), peak, bad, sample: l };
    }

    function diffRms(a, b) {
      let sum = 0;
      const n = Math.min(a.length, b.length);
      for (let i = 0; i < n; i++) {
        const d = a[i] - b[i];
        sum += d * d;
      }
      return Math.sqrt(sum / n);
    }

    const engineSummary = [];
    for (const engine of Engines.list()) {
      for (const preset of engine.presets.slice(0, 2)) {
        const out = await renderVoice(engine.id, preset.params);
        engineSummary.push({ engine: engine.id, preset: preset.id, rms: out.rms, peak: out.peak, bad: out.bad });
      }
    }

    // Parameter & modulation sensitivity checks
    const monoLow = await renderVoice('analog-mono', { cutoff: 180, filterEnvAmt: 0, resonance: 1 });
    const monoHigh = await renderVoice('analog-mono', { cutoff: 8000, filterEnvAmt: 0, resonance: 1 });

    const chipPlain = await renderVoice('chiptune', { channel: 'pulse25', arpMode: 'off', crunch: 0.1 });
    const chipArp = await renderVoice('chiptune', { channel: 'pulse25', arpMode: 'maj', arpRate: 24, crunch: 0.1 });

    const modDry = await renderVoice('semi-modular', { fold: 0.2, routes: [] });
    const modRouted = await renderVoice('semi-modular', {
      fold: 0.2,
      routes: [{ from: 'sh', to: 'cutoff', amount: 0.85 }, { from: 'modEnv', to: 'fold', amount: 0.8 }],
    });

    const updated = await renderVoice('vintage-poly', { cutoff: 300, chorus: 0.5 }, {
      updateAt: 0.15,
      updateSettings: { cutoff: 6500, chorus: 0.8 },
      glideTo: 67,
      glideAt: 0.22,
      cc74: 0.8,
    });

    const muted = await renderVoice('retro-fm', { oscToVca: false });

    return {
      engineSummary,
      monoDiff: diffRms(monoLow.sample, monoHigh.sample),
      chipDiff: diffRms(chipPlain.sample, chipArp.sample),
      modDiff: diffRms(modDry.sample, modRouted.sample),
      updated,
      mutedRms: muted.rms,
    };
  });

  assert.deepEqual(errors, []);
  for (const row of results.engineSummary) {
    assert.equal(row.bad, false, `${row.engine}/${row.preset} produced NaN/Inf`);
    assert.ok(row.rms > 0.005, `${row.engine}/${row.preset} RMS too low (${row.rms})`);
    assert.ok(row.peak <= 1.6, `${row.engine}/${row.preset} clipped (${row.peak})`);
    console.log(`${row.engine} (${row.preset}): rms=${row.rms.toFixed(4)} peak=${row.peak.toFixed(4)}`);
  }
  assert.ok(results.monoDiff > 0.01, `cutoff change did not alter audio (${results.monoDiff})`);
  assert.ok(results.chipDiff > 0.01, `chiptune arp change did not alter audio (${results.chipDiff})`);
  assert.ok(results.modDiff > 0.01, `semi-modular patch routes did not alter audio (${results.modDiff})`);
  assert.equal(results.updated.bad, false);
  assert.ok(results.updated.rms > 0.005, `updated voice RMS too low (${results.updated.rms})`);
  assert.equal(results.mutedRms, 0, 'oscToVca:false must render silent');
  console.log('OfflineAudioContext parity, parameter modulation, live update, and mute checks passed.');
} finally {
  await browser.close();
}
