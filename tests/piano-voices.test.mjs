// The Piano lesson's first keyboard: its sounds are Music Lab voices, and A to L play it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const engines = require('../assets/js/music-synth-engines.js');
globalThis.MusicSynthEngines = engines;
const synth = require('../assets/js/music-synth.js');
require('../assets/js/lessons/instrument-voices.js');
const voices = require('../assets/js/lessons/piano-voices.js');
const source = fs.readFileSync(new URL('../assets/js/lessons/instrument-first-sound.js', import.meta.url), 'utf8');
const KITS = vm.runInNewContext(`(${source.slice(source.indexOf('var KITS = ') + 11, source.indexOf('var STORE = ')).trim().replace(/;$/, '')})`);

test('every preset is made of real Music Lab voices and in-range settings', () => {
  assert.equal(new Set(voices.PRESETS.map(p => p.id)).size, voices.PRESETS.length);
  for (const preset of voices.PRESETS) {
    assert.ok(preset.name && preset.about, preset.id);
    for (const layer of preset.layers) {
      if (layer.lab) assert.ok(engines.factoryPresets().some(p => p.id === layer.lab), `${layer.lab} is not a Music Lab preset`);
      else assert.ok(engines.has(layer.instrument) || synth.instruments.includes(layer.instrument), layer.instrument);
      if (engines.has(layer.instrument)) {
        const clean = engines.normalizeParams(layer.instrument, layer.settings);
        for (const [key, value] of Object.entries(layer.settings)) assert.equal(clean[key], value, `${preset.id}: ${key}`);
      }
    }
  }
});

test('touch changes a piano but not a harpsichord or an organ', () => {
  const level = (id, v) => voices.voicesFor(id, 60, v)[0].velocity;
  assert.ok(level('grand', .3) < level('grand', 1));
  for (const id of ['harpsichord', 'organ']) assert.equal(level(id, .3), level(id, 1));
  assert.equal(voices.get('missing').id, 'grand');
});

test('the computer keys A to L play C to D, with black keys on the row above', () => {
  const { notes } = KITS.piano;
  const row = black => notes.filter(n => !!n.black === black).map(n => n.key).join('');
  assert.equal(row(false), 'asdfghjkl');
  assert.equal(row(true), 'wetyuo');
  notes.forEach((n, i) => assert.equal(n.midi, 60 + i));
});
