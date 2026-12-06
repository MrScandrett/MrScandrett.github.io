import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// music-modes.js is a browser IIFE; give it just enough of a DOM to load.
const sandbox = { document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } } };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../assets/js/lessons/music-modes.js', import.meta.url), 'utf8'), sandbox);
const { melakarta, melakartaNumber, MK_WEST, MODES } = sandbox.MusicModes;

test('the 72 Melakartas are 72 distinct scales with Sa and Pa fixed', () => {
  const seen = new Set();
  for (let n = 1; n <= 72; n++) {
    const m = melakarta(n);
    assert.equal(m.steps.length, 7);
    assert.equal(m.steps[0], 0, `${n} Sa`);
    assert.equal(m.steps[4], 7, `${n} Pa`);
    assert.equal(m.steps[3], n <= 36 ? 5 : 6, `${n} Ma`);
    for (let i = 1; i < 7; i++) assert.ok(m.steps[i] > m.steps[i - 1], `${n} rises`);
    assert.ok(m.steps[6] < 12);
    assert.equal(melakartaNumber(m.ma, m.rg, m.dn), n);
    assert.ok(m.name, `${n} has a name`);
    seen.add(m.steps.join(','));
  }
  assert.equal(seen.size, 72);
});

test('well-known Melakartas have the right swaras', () => {
  assert.equal(melakarta(1).swaras.join(' '), 'S R1 G1 M1 P D1 N1');
  assert.equal(melakarta(15).swaras.join(' '), 'S R1 G3 M1 P D1 N3');
  assert.equal(melakarta(15).name, 'Mayamalavagowla');
  assert.equal(melakarta(29).name, 'Dheerasankarabharanam');
  assert.equal(melakarta(72).swaras.join(' '), 'S R3 G3 M2 P D3 N3');
  assert.equal(melakarta(72).name, 'Rasikapriya');
});

test('Western twins match the lesson modes, and Locrian has none', () => {
  const byName = {};
  for (const [n, name] of MK_WEST) byName[name.split(" ")[0]] ??= n;
  for (const mode of ['Lydian', 'Ionian', 'Mixolydian', 'Dorian', 'Aeolian', 'Phrygian']) {
    assert.deepEqual([...melakarta(byName[mode]).steps], [...MODES[mode].steps], mode);
  }
  for (let n = 1; n <= 72; n++) assert.notDeepEqual([...melakarta(n).steps], [...MODES.Locrian.steps]);
  assert.deepEqual([...melakarta(21).steps], [0, 2, 3, 5, 7, 8, 11]); // harmonic minor
});
