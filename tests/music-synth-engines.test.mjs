import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Engines = require('../assets/js/music-synth-engines.js');
globalThis.MusicSynthEngines = Engines;
const MusicSynth = require('../assets/js/music-synth.js');

function createMockAudioContext(sampleRate = 44100) {
  const nodes = [];
  const makeParam = (initial = 0) => {
    const p = {
      value: initial,
      events: [],
      setValueAtTime(v, t) { p.value = v; p.events.push(['setValueAtTime', v, t]); },
      linearRampToValueAtTime(v, t) { p.value = v; p.events.push(['linearRamp', v, t]); },
      exponentialRampToValueAtTime(v, t) { p.value = v; p.events.push(['expRamp', v, t]); },
      setTargetAtTime(v, t, tau) { p.value = v; p.events.push(['setTarget', v, t, tau]); },
      cancelScheduledValues(t) { p.events.push(['cancel', t]); },
    };
    return p;
  };
  const makeNode = (kind, extra = {}) => {
    const node = {
      kind,
      connectedTo: [],
      disconnected: false,
      started: false,
      stoppedAt: null,
      connect(target) { node.connectedTo.push(target); return target; },
      disconnect() { node.disconnected = true; },
      start() { node.started = true; },
      stop(at) { node.stoppedAt = at; },
      ...extra,
    };
    nodes.push(node);
    return node;
  };
  return {
    sampleRate,
    currentTime: 0,
    destination: makeNode('destination'),
    nodes,
    createGain: () => makeNode('gain', { gain: makeParam(1) }),
    createOscillator: () => makeNode('osc', {
      type: 'sine',
      frequency: makeParam(440),
      detune: makeParam(0),
      setPeriodicWave() {},
    }),
    createBiquadFilter: () => makeNode('biquad', {
      type: 'lowpass',
      frequency: makeParam(350),
      Q: makeParam(1),
      detune: makeParam(0),
    }),
    createWaveShaper: () => makeNode('waveshaper', { curve: null, oversample: 'none' }),
    createDelay: () => makeNode('delay', { delayTime: makeParam(0) }),
    createConstantSource: () => makeNode('constant', { offset: makeParam(0) }),
    createBufferSource: () => makeNode('bufferSource', {
      buffer: null,
      loop: false,
      playbackRate: makeParam(1),
    }),
    createBuffer: (channels, length, sr) => {
      const ch = Array.from({ length: channels }, () => new Float32Array(length));
      return { sampleRate: sr, length, numberOfChannels: channels, getChannelData: (i) => ch[i] };
    },
    createPeriodicWave: (real, imag) => ({ real, imag }),
  };
}

test('all 5 retro & modular synth engines expose valid schemas, defaults, and >=5 factory presets', () => {
  const list = Engines.list();
  assert.deepEqual(list.map(e => e.id), ['analog-mono', 'vintage-poly', 'retro-fm', 'chiptune', 'semi-modular']);
  for (const engine of list) {
    assert.ok(engine.name.length > 0);
    assert.ok(engine.controls.length >= 12);
    assert.ok(engine.presets.length >= 5, `${engine.id} should have at least 5 presets`);
    const defs = Engines.defaults(engine.id);
    for (const c of engine.controls) {
      assert.ok(Object.hasOwn(defs, c.key), `${engine.id} default missing ${c.key}`);
      if (c.type === 'range') {
        assert.ok(defs[c.key] >= c.min && defs[c.key] <= c.max);
      } else if (c.type === 'select') {
        assert.ok(c.options.some(([opt]) => opt === defs[c.key]));
      }
    }
    for (const preset of engine.presets) {
      assert.deepEqual(Engines.normalizeParams(engine.id, preset.params), preset.params);
    }
  }
});

test('all user-facing engine names, badges, descriptions, and presets are trademark-free', () => {
  const forbidden = /moog|roland|juno|prophet|yamaha|dx7|\bdx\b|korg|ms-20|buchla|eurorack|nes\b|game\s*boy|c64|\bsid\b|sega|genesis/i;
  for (const engine of Engines.list()) {
    for (const field of [engine.name, engine.shortName, engine.badge, engine.description]) {
      assert.equal(forbidden.test(field), false, `Trademarked term found in ${engine.id}: "${field}"`);
    }
    for (const preset of engine.presets) {
      assert.equal(forbidden.test(preset.name), false, `Trademarked term found in preset ${preset.id}: "${preset.name}"`);
    }
  }
});

test('normalizeParams clamps bounds, rejects invalid enums, and preserves patch toggles', () => {
  const mono = Engines.normalizeParams('analog-mono', {
    osc1Wave: 'invalid-wave',
    cutoff: 999999,
    resonance: -5,
    osc2Semi: 'not-a-number',
    oscToVca: false,
    vcaToChannel: true,
  });
  assert.equal(mono.osc1Wave, 'sawtooth');
  assert.equal(mono.cutoff, 16000);
  assert.equal(mono.resonance, 0.5);
  assert.equal(mono.osc2Semi, 0);
  assert.equal(mono.oscToVca, false);
  assert.equal(mono.vcaToChannel, true);
});

test('normalizeRoutes enforces valid endpoints, clamps amount, deduplicates, and caps at 8', () => {
  const routes = Engines.normalizeRoutes([
    { from: 'lfo', to: 'cutoff', amount: 2.5 },
    { from: 'lfo', to: 'cutoff', amount: -0.75 },
    { from: 'bogus', to: 'cutoff', amount: 0.5 },
    { from: 'lfo', to: 'bogus', amount: 0.5 },
    { from: 'modEnv', to: 'cutoff', amount: 0.4 },
    { from: 'sh', to: 'vco1Pitch', amount: 0.3 },
    { from: 'vco2', to: 'vco1Fm', amount: 0.5 },
    { from: 'velocity', to: 'fold', amount: 0.6 },
    { from: 'keyTrack', to: 'cutoff', amount: 0.2 },
    { from: 'lfo', to: 'amp', amount: 0.3 },
    { from: 'modEnv', to: 'fold', amount: 0.7 },
    { from: 'sh', to: 'amp', amount: 0.1 },
  ]);
  assert.equal(routes.length, 8);
  const lfoCut = routes.find(r => r.from === 'lfo' && r.to === 'cutoff');
  assert.equal(lfoCut.amount, -0.75);
  assert.ok(!routes.some(r => r.from === 'bogus' || r.to === 'bogus'));
});

test('every synth engine supports startVoice, update, glide, setControl, release, kill, and clean disconnect', () => {
  for (const engineId of Engines.ENGINES) {
    const ctx = createMockAudioContext();
    let endedCount = 0;
    const preset = Engines.factoryPresets(engineId)[0];
    const voice = Engines.startVoice(ctx, ctx.destination, engineId, 60, 0.85, 0, () => { endedCount++; }, preset.params);
    assert.ok(voice.sources.length > 0);
    assert.equal(voice.done, false);

    voice.update({ ...preset.params, cutoff: 3200, level: 0.5, routes: [{ from: 'sh', to: 'cutoff', amount: 0.5 }] }, 0.1);
    voice.glide(67, 0.2, 0.02);
    assert.equal(voice.pitch, 67);
    voice.setControl(74, 0.9, 0.25);
    voice.setControl(1, 0.6, 0.25);
    voice.release(0.3);
    assert.equal(voice.done, true);
    assert.ok(voice.sources.every(s => s.stoppedAt !== null));
    voice.sources[0].onended();
    assert.equal(endedCount, 1);
    assert.ok(ctx.nodes.filter(n => n !== ctx.destination).every(n => n.disconnected));

    // Also test kill() and oscToVca: false
    const ctx2 = createMockAudioContext();
    const silent = Engines.startVoice(ctx2, ctx2.destination, engineId, 48, 0.9, 0, null, { ...preset.params, oscToVca: false });
    assert.equal(silent.peak, 0);
    silent.kill(0.05);
    assert.equal(silent.done, true);
    silent.sources[0].onended();
    assert.ok(ctx2.nodes.filter(n => n !== ctx2.destination).every(n => n.disconnected));
  }
});

test('MusicSynth.startVoice delegates retro/modular engines cleanly and keeps legacy synth fallback', () => {
  const ctx = createMockAudioContext();
  let samplerCalls = 0;
  globalThis.MusicSampler = {
    startVoice() { samplerCalls++; return { sampler: true }; },
  };
  try {
    // 1. Instrument = 'synth' with settings.engine -> MusicSynthEngines (bypasses sampler)
    const v1 = MusicSynth.startVoice(ctx, ctx.destination, 'synth', 60, 0.8, 0, null, { engine: 'retro-fm', level: 0.9 });
    assert.equal(samplerCalls, 0);
    assert.equal(v1.engine, 'retro-fm');
    assert.ok(typeof v1.update === 'function');
    assert.equal(v1.sources.length, 3);
    v1.kill(0.05);

    // 2. Direct engine id as instrument -> MusicSynthEngines (bypasses sampler)
    const v2 = MusicSynth.startVoice(ctx, ctx.destination, 'semi-modular', 64, 0.8, 0, null, {});
    assert.equal(samplerCalls, 0);
    assert.equal(v2.engine, 'semi-modular');
    assert.ok(typeof v2.update === 'function');
    v2.kill(0.05);

    // 3. Legacy 'synth' without settings.engine uses legacy SYNTHS.synth when sampler is disabled
    const vLegacy = MusicSynth.startVoice(ctx, ctx.destination, 'synth', 60, 0.8, 0, null, { samples: false, wave: 'triangle' });
    assert.equal(vLegacy.engine, undefined);
    assert.equal(vLegacy.sources.length, 2);
    assert.ok(typeof vLegacy.update === 'function');
    vLegacy.update({ level: 0.4 }, 0.1);
    vLegacy.kill(0.05);
  } finally {
    delete globalThis.MusicSampler;
  }
});
