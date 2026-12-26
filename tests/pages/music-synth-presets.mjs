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
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.MusicSynthPresets && window.MusicSynthEngines && window.MusicDawProject));

  const exported = await page.evaluate(() => {
    const Presets = window.MusicSynthPresets;
    localStorage.removeItem(Presets.STORAGE_KEY);
    const saved = Presets.save({
      name: 'Classroom Buchla Bell',
      engine: 'semi-modular',
      category: 'Bell',
      params: {
        vco1Wave: 'sine',
        vco2Wave: 'triangle',
        vco2Ratio: 3,
        fold: 0.65,
        ringMod: 0.45,
        cutoff: 4200,
        routes: [
          { from: 'modEnv', to: 'fold', amount: 0.75 },
          { from: 'lfo', to: 'cutoff', amount: 0.25 },
        ],
      },
    });
    const patchJson = Presets.serializePatch(saved);
    return { savedId: saved.id, patchJson };
  });

  // Reload page and confirm persistence from localStorage + OfflineAudioContext render
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.MusicSynthPresets && window.MusicSynth));

  const verified = await page.evaluate(async ({ savedId, patchJson }) => {
    const Presets = window.MusicSynthPresets;
    const Synth = window.MusicSynth;
    const Project = window.MusicDawProject;

    const reloaded = Presets.get(savedId);
    const parsed = Presets.parsePatch(patchJson);
    const state = {};
    Presets.applyToState(state, parsed);

    const project = Project.create();
    project.tracks[0].tools = ['synthlab'];
    project.tracks[0].experienceState = { synthlab: state };
    const roundTripped = Project.parse(Project.stringify(project));
    const finalSettings = roundTripped.tracks[0].experienceState.synthlab;

    const sr = 44100;
    const oc = new OfflineAudioContext(2, sr * 0.5, sr);
    const v = Synth.startVoice(oc, oc.destination, 'synth', 64, 0.85, 0.02, null, finalSettings);
    v.release(0.35);
    const buf = await oc.startRendering();
    const ch = buf.getChannelData(0);
    let sq = 0;
    for (let i = 0; i < ch.length; i++) sq += ch[i] * ch[i];

    // Clean up test preset from storage
    Presets.remove(savedId);

    return {
      reloadedName: reloaded?.name,
      reloadedRoutes: reloaded?.params?.routes?.length,
      parsedEngine: parsed.engine,
      roundTripEngine: finalSettings.engine,
      rms: Math.sqrt(sq / ch.length),
    };
  }, exported);

  assert.deepEqual(errors, []);
  assert.equal(verified.reloadedName, 'Classroom Buchla Bell');
  assert.equal(verified.reloadedRoutes, 2);
  assert.equal(verified.parsedEngine, 'semi-modular');
  assert.equal(verified.roundTripEngine, 'semi-modular');
  assert.ok(verified.rms > 0.005, `Rendered preset RMS too low (${verified.rms})`);
  console.log(`Browser preset persistence, .mlsynth.json round-trip, project migration, and OfflineAudioContext render passed (rms=${verified.rms.toFixed(4)}).`);
} finally {
  await browser.close();
}
