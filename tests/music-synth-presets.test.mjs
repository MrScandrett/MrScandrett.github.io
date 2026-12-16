import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Engines = require('../assets/js/music-synth-engines.js');
const Presets = require('../assets/js/music-synth-presets.js');
const Project = require('../assets/js/music-daw-project.js');

function createMockStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    dump: () => Object.fromEntries(data),
  };
}

test('factory preset listing filters cleanly by engine, category, query, and source and returns immutable clones', () => {
  const store = Presets.createStore({ storage: createMockStorage(), engines: Engines });
  const all = store.list();
  assert.ok(all.length >= 25);
  assert.ok(all.every(p => p.source === 'factory'));

  const fm = store.list({ engine: 'retro-fm' });
  assert.ok(fm.length >= 5);
  assert.ok(fm.every(p => p.engine === 'retro-fm'));

  const bass = store.list({ category: 'bass' });
  assert.ok(bass.length >= 3);
  assert.ok(bass.every(p => p.category.toLowerCase() === 'bass'));

  const bell = store.list({ query: 'bell' });
  assert.ok(bell.some(p => p.id === 'fm-tubular-bell'));
  assert.ok(bell.some(p => p.id === 'mod-ring-bell'));

  // Mutation safety
  fm[0].name = 'Tampered';
  fm[0].params.index2 = 99;
  assert.notEqual(store.get(fm[0].id).name, 'Tampered');
});

test('user preset CRUD persists to storage, protects factory presets, and enforces capacity', () => {
  const storage = createMockStorage();
  const store = Presets.createStore({ storage, engines: Engines });
  const events = [];
  const off = store.onChange(snap => events.push(snap.length));

  const saved = store.save({
    name: '  Acid Worm  ',
    engine: 'analog-mono',
    category: 'Bass',
    params: { cutoff: 520, resonance: 12.5, oscToVca: false, vcaToChannel: false },
  });
  assert.ok(saved.id.startsWith('user-'));
  assert.equal(saved.source, 'user');
  assert.equal(saved.name, 'Acid Worm');
  assert.equal(saved.params.cutoff, 520);
  assert.equal('oscToVca' in saved.params, false, 'patch wires must be stripped from saved presets');
  assert.equal(events.length, 1);

  // Overwriting a user preset keeps its ID
  const updated = store.save({ id: saved.id, name: 'Acid Worm Mk2', engine: 'analog-mono', params: { cutoff: 740 } });
  assert.equal(updated.id, saved.id);
  assert.equal(store.list({ source: 'user' }).length, 1);

  // Saving with a factory ID mints a new user ID instead of mutating factory preset
  const factory = store.list({ source: 'factory' })[0];
  const forked = store.save({ id: factory.id, name: 'My Fork', engine: factory.engine, params: factory.params });
  assert.notEqual(forked.id, factory.id);
  assert.equal(forked.source, 'user');

  // Rename & duplicate
  const renamed = store.rename(forked.id, 'Renamed Fork');
  assert.equal(renamed.name, 'Renamed Fork');
  assert.equal(store.rename(factory.id, 'Hack'), null);

  const dup = store.duplicate(factory.id);
  assert.ok(dup.id.startsWith('user-'));
  assert.equal(dup.name, `${factory.name} Copy`);

  // Reload from storage into a fresh store instance
  const reloaded = Presets.createStore({ storage, engines: Engines });
  assert.equal(reloaded.list({ source: 'user' }).length, 3);
  assert.equal(reloaded.get(saved.id).name, 'Acid Worm Mk2');

  // Delete user vs factory
  assert.equal(reloaded.remove(factory.id), false);
  assert.equal(reloaded.remove(dup.id), true);
  assert.equal(reloaded.list({ source: 'user' }).length, 2);

  off();
  const prevEvents = events.length;
  store.remove(saved.id);
  assert.equal(events.length, prevEvents, 'unsubscribed listener should not fire');

  // Capacity check
  const capStore = Presets.createStore({ storage: createMockStorage(), engines: Engines });
  for (let i = 0; i < Presets.MAX_USER_PRESETS; i++) {
    capStore.save({ name: `Patch ${i}`, engine: 'chiptune', params: { arpMode: 'maj' } });
  }
  assert.throws(() => capStore.save({ name: 'Overflow', engine: 'chiptune', params: {} }), /full/);
});

test('corrupt storage recovers safely and QuotaExceededError does not throw', () => {
  const corrupt = createMockStorage({ [Presets.STORAGE_KEY]: '{not valid json' });
  const s1 = Presets.createStore({ storage: corrupt, engines: Engines });
  assert.deepEqual(s1.list({ source: 'user' }), []);

  const failingStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError'); },
  };
  const s2 = Presets.createStore({ storage: failingStorage, engines: Engines });
  const saved = s2.save({ name: 'In Memory', engine: 'retro-fm', params: { index2: 3 } });
  assert.equal(saved.name, 'In Memory');
  assert.match(s2.lastError, /QuotaExceededError/);
  assert.equal(s2.list({ source: 'user' }).length, 1);
});

test('randomize produces valid audible patches across all engines including semi-modular routes', () => {
  const store = Presets.createStore({ storage: createMockStorage(), engines: Engines });
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (const engineId of [...Engines.ENGINES, 'classic']) {
    const patch = store.randomize(engineId, rng);
    assert.equal(patch.engine, engineId);
    assert.ok(patch.params.level >= 0.72);
    const norm = store.normalizeEngineParams(engineId, patch.params);
    assert.deepEqual(patch.params, norm);
    if (engineId === 'semi-modular') {
      assert.ok(patch.params.routes.length >= 2);
    }
  }
});

test('.mlsynth.json and .mlsynthbank.json serialize/parse round-trips and validation', () => {
  const store = Presets.createStore({ storage: createMockStorage(), engines: Engines });
  for (const engineId of [...Engines.ENGINES, 'classic']) {
    const patch = store.randomize(engineId);
    const json = store.serializePatch({ name: `Test ${engineId}`, engine: engineId, category: 'Lead', params: patch.params });
    const parsed = store.parsePatch(json);
    assert.equal(parsed.engine, engineId);
    assert.equal(parsed.name, `Test ${engineId}`);
    assert.deepEqual(parsed.params, patch.params);
  }

  assert.throws(() => store.parsePatch('bad json'), /valid JSON/);
  assert.throws(() => store.parsePatch({ format: 'Other', version: 1, engine: 'retro-fm', params: {} }), /Music Lab synth patch/);
  assert.throws(() => store.parsePatch({ format: Presets.PATCH_FORMAT, version: 99, engine: 'retro-fm', params: {} }), /newer Music Lab/);
  assert.throws(() => store.parsePatch({ format: Presets.PATCH_FORMAT, version: 1, engine: 'unknown-synth', params: {} }), /Unsupported synth engine/);

  // Bank export / merge / replace
  const p1 = store.save({ name: 'Bank One', engine: 'vintage-poly', params: { chorus: 0.9 } });
  const bankJson = store.serializeBank();

  const targetStore = Presets.createStore({ storage: createMockStorage(), engines: Engines });
  targetStore.save({ name: 'Existing', engine: 'analog-mono', params: { cutoff: 900 } });
  const mergeRes = targetStore.importBank(bankJson, { merge: true });
  assert.equal(mergeRes.imported, 1);
  assert.equal(mergeRes.total, 2);

  const replaceRes = targetStore.importBank(bankJson, { merge: false });
  assert.equal(replaceRes.total, 1);
  assert.equal(targetStore.get(p1.id).params.chorus, 0.9);
});

test('applyToState and extractFromState cleanly swap engines while preserving patch wires', () => {
  const store = Presets.createStore({ storage: createMockStorage(), engines: Engines });
  const state = { wave: 'triangle', attack: 0.5, oscToVca: false, vcaToChannel: true };
  const fmPreset = store.get('fm-crystal-ep');
  store.applyToState(state, fmPreset);

  assert.equal(state.engine, 'retro-fm');
  assert.equal(state.presetId, 'fm-crystal-ep');
  assert.equal(state.oscToVca, false, 'wire toggle must persist across preset load');
  assert.equal('wave' in state, false, 'stale parameters from previous engine must be removed');

  const extracted = store.extractFromState(state);
  assert.equal(extracted.engine, 'retro-fm');
  assert.equal('oscToVca' in extracted.params, false);
});

test('MusicDawProject normalizes retro/modular synthlab snapshots and preserves legacy synthlab songs', () => {
  const project = Project.create();
  project.tracks[0].tools = ['synthlab'];
  project.tracks[0].experienceState = {
    synthlab: {
      engine: 'semi-modular',
      vco1Wave: 'sawtooth',
      cutoff: 1250,
      routes: [{ from: 'sh', to: 'cutoff', amount: 0.8 }, { from: 'bad', to: 'cutoff', amount: 0.5 }],
      presetId: 'mod-sh-scifi',
      presetName: 'S&H Sci-Fi',
      dirty: true,
      oscToVca: true,
      vcaToChannel: true,
    },
  };
  const restoredStandalone = Project.parse(Project.stringify(project));
  const sl = restoredStandalone.tracks[0].experienceState.synthlab;
  assert.equal(sl.engine, 'semi-modular');
  assert.equal(sl.routes.length, 1);
  assert.equal(sl.routes[0].from, 'sh');
  assert.equal(sl.presetName, 'S&H Sci-Fi');
  assert.equal(sl.dirty, true);

  // Legacy song without engine key stays legacy without injecting engine
  const legacyProject = Project.create();
  legacyProject.tracks[0].experienceState = {
    synthlab: { wave: 'triangle', attack: 0.2, decay: 0.3, sustain: 0.7, release: 0.16, level: 1, oscToVca: true, vcaToChannel: true },
  };
  const restoredLegacy = Project.parse(Project.stringify(legacyProject));
  assert.equal('engine' in restoredLegacy.tracks[0].experienceState.synthlab, false);
  assert.equal(restoredLegacy.tracks[0].experienceState.synthlab.wave, 'triangle');
  assert.equal(restoredLegacy.tracks[0].experienceState.synthlab.attack, 0.2);

  // Also test with MusicSynthEngines loaded globally
  globalThis.MusicSynthEngines = Engines;
  try {
    const restoredFull = Project.parse(Project.stringify(project));
    assert.equal(restoredFull.tracks[0].experienceState.synthlab.vco2Ratio, 2);
  } finally {
    delete globalThis.MusicSynthEngines;
  }
});
