import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const W = require('../assets/js/lessons/fifths-worksheet-core.js');

test('keys are spelled from their signatures', () => {
  assert.deepEqual(W.scale(0), ['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  assert.deepEqual(W.scale(6), ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯']);
  assert.deepEqual(W.scale(-6), ['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F']);
  assert.deepEqual(W.accidentals(3), ['F♯', 'C♯', 'G♯']);
  assert.deepEqual(W.accidentals(-2), ['B♭', 'E♭']);
  for (let c = -7; c <= 7; c++) {
    const k = W.key(c), s = k.scale;
    assert.equal(new Set(s.map(n => n[0])).size, 7, 'one of each letter in ' + k.major);
    // The relative minor is the sixth note of the major scale.
    assert.equal(k.minor, s[5] + 'm', k.major);
    assert.equal(s.filter(n => /[♯♭]/.test(n)).length, Math.abs(c), k.major);
  }
});

test('I, IV, V and vi are the key, its two neighbours on the circle and its relative minor', () => {
  for (let c = -6; c <= 6; c++) {
    const ch = W.chords(c).map(x => x.name);
    assert.equal(ch[0], W.MAJOR[c]);
    assert.equal(ch[3], W.MAJOR[c - 1]);
    assert.equal(ch[4], W.MAJOR[c + 1]);
    assert.equal(ch[5], W.MINOR[c] + 'm');
    assert.match(ch[6], /°$/);
  }
  assert.deepEqual(W.chords(-2).slice(0, 6).map(x => x.name), ['B♭', 'Cm', 'Dm', 'E♭', 'F', 'Gm']);
});

test('the wheel runs clockwise by fifths with the enharmonic pair at the bottom', () => {
  const page = W.plan({ activities: ['wheel'], level: 'starter' }).pages[0];
  assert.deepEqual(page.items.map(i => i.major), ['C', 'G', 'D', 'A', 'E', 'B', 'F♯ / G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F']);
  assert.equal(page.items[6].minor, 'D♯m / E♭m');
  assert.deepEqual(page.items.filter(i => i.given).map(i => i.major), ['C', 'G', 'F']);
  assert.equal(W.plan({ activities: ['wheel'], level: 'full' }).pages[0].items.filter(i => i.given).length, 0);
});

test('sheets are reproducible from the seed and stay inside the level', () => {
  const settings = { activities: ['name', 'write', 'facts', 'chords'], level: 'starter', count: 12, seed: 4 };
  assert.deepEqual(W.plan(settings), W.plan(settings));
  assert.notDeepEqual(W.plan(settings).pages[0].items, W.plan({ ...settings, seed: 5 }).pages[0].items);
  for (const page of W.plan(settings).pages) {
    for (const item of page.items) assert.ok(Math.abs(item.count) <= 2, page.id + ' ' + item.count);
    for (let i = 1; i < page.items.length; i++) assert.notEqual(page.items[i].count, page.items[i - 1].count, page.id + ' repeats a key');
  }
  // Every key of the level shows up before any repeats.
  const named = W.plan({ activities: ['name'], level: 'starter', count: 5, seed: 9 }).pages[0].items.map(i => i.count);
  assert.deepEqual([...named].sort((a, b) => a - b), [-2, -1, 0, 1, 2]);
});

test('settings are cleaned up and each facts row gives one clue', () => {
  const s = W.normalize({ level: 'nope', activities: ['bogus'], clef: 'alto', count: 99, seed: -3 });
  assert.deepEqual([s.level, s.activities, s.clef, s.count, s.seed], ['core', W.DEFAULTS.activities, 'treble', 12, 1]);
  const both = W.plan({ activities: ['name'], clef: 'both', count: 4 }).pages[0].items.map(i => i.clef);
  assert.deepEqual(both, ['treble', 'bass', 'treble', 'bass']);
  const facts = W.plan({ activities: ['facts'], minor: false, seed: 3 }).pages[0];
  assert.equal(facts.columns.length, 3);
  for (const row of facts.items) {
    assert.equal(row.cells.length, 3);
    assert.equal(row.cells.filter(c => c.given).length, 1);
  }
});
