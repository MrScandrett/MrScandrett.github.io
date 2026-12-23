import test from 'node:test';
import assert from 'node:assert/strict';
import { arrangeOnsets, checkTab, cleanPlan, editSection, joinSection, placeBass, renameSection, splitSection, suggestPlan } from '../src/fake-book/tab-arrange.mjs';
import T from '../assets/js/lessons/fake-book-tab.js';

const fits = (a, b) => T.choices({ ms: [a, b] }, { maxFret: 22 }).some(c => c.notes === 2);
const line = midis => midis.map((midi, start) => ({ start, midi, bar: Math.floor(start / 4) + 1 })).filter(n => n.midi);
// The opening of the Dance of the Sugar Plum Fairy as a violin and cello duet: the violin answers off the beat, low enough that
// a cello line written at pitch for guitar lands above it.
const melody = line([0, 64, 0, 66, 0, 67, 0, 63]);
const bass = line([52, 55, 52, 57, 52, 58, 52, 57]);
const whole = cleanPlan([{ from: 1 }], 2);
const make = (sections, style = 'bass', parts = { melody, bass }) => {
  const onsets = arrangeOnsets({ ...parts, chords: [], sections, style, position: 'auto', meter: [4, 4], barStart: b => (b - 1) * 4, fits });
  const tab = T.plan(onsets, { maxFret: 22, near: onsets.map(o => o.near) }).events;
  return { onsets, tab, check: checkTab({ ...parts, tab, tuning: T.STANDARD, sections, style }) };
};

test('a bass line that crosses a low melody keeps every note, below the tune', () => {
  const { onsets, check } = make(whole);
  assert.deepEqual(check[0].missing, []);
  assert.equal(check[0].total, 12);
  onsets.filter(o => o.mel !== null).forEach(o => assert.equal(Math.max(...o.ms), o.mel));
});

test('the check reads the frets, so it notices a note the arranger lost', () => {
  const { tab } = make(whole);
  const cut = tab.map(e => e.start === 1 ? { ...e, f: e.f.filter(([s, f]) => T.STANDARD[s - 1] + f === 64) } : e);
  const [c] = checkTab({ melody, bass, tab: cut, tuning: T.STANDARD, sections: whole, style: 'bass' });
  assert.deepEqual(c.missing, [{ bar: 1, start: 1, midi: 55, voice: 'bass' }]);
  const flipped = checkTab({ melody, bass: [], tab: [{ start: 1, f: [[4, 2], [3, 0]] }], tuning: T.STANDARD, sections: whole, style: 'melody' })[0];
  assert.ok(flipped.missing.some(m => m.start === 1), 'a melody note buried under another is not the melody');
});

test('a bass note nothing can hold is reported as missing, not hidden', () => {
  const placed = placeBass([{ start: 0, midi: 41, bar: 1 }], () => 52, () => true);
  assert.deepEqual(placed, [{ start: 0, m: null }]);
});

test('a bar of bass moves as one, keeping its shape', () => {
  const [a, b, c] = placeBass([52, 55, 59].map((midi, start) => ({ start, midi, bar: 1 })), start => start === 1 ? 64 : null, () => true);
  assert.deepEqual([b.m - a.m, c.m - b.m], [3, 4]);
});

test('each section is played its own way', () => {
  const plan = editSection(editSection(cleanPlan([{ from: 1, name: 'A' }, { from: 2, name: 'B' }], 2), 0, { style: 'melody' }), 1, { style: 'lower', pos: 5 });
  const { onsets, check } = make(plan);
  assert.deepEqual(onsets.map(o => o.start), [1, 3, 4, 5, 6, 7]);
  assert.ok(onsets.filter(o => o.start >= 4).every(o => o.mel === null && o.near === 5));
  assert.deepEqual(check.map(c => [c.total, c.missing.length]), [[2, 0], [4, 0]]);
});

test('a chord held across a section break is cut there', () => {
  const plan = cleanPlan([{ from: 1, name: 'A', style: 'melody' }, { from: 2, name: 'B', style: 'travis' }], 2);
  const onsets = arrangeOnsets({ melody, bass: [], chords: [{ start: 0, dur: 8, rootPC: 4, bassPC: null, type: { intervals: [0, 3, 7] } }],
    sections: plan, style: 'melody', position: 'auto', meter: [4, 4], barStart: b => (b - 1) * 4, fits });
  assert.deepEqual(onsets.filter(o => o.start < 4).map(o => o.start), [1, 3]);
  assert.equal(onsets.find(o => o.style === 'travis').start, 4);
});

test('phrases that return, exactly or nearly, share a letter', () => {
  const bars = [[60, 62, 64, 65], [70, 71, 72, 73], [60, 62, 64, 67], [70, 60, 50, 40]];
  const notes = bars.flatMap((b, i) => b.concat([40, 41, 42, 43].map(n => n + (i % 2 ? 20 : 0))).map((midi, j) => ({ bar: i + 1, at: j % 4, midi })));
  assert.deepEqual(suggestPlan(notes, 4, 1).map(s => s.name), ['A', 'B', 'A', 'B'].map((n, i) => i === 3 ? 'C' : n));
  assert.deepEqual(suggestPlan([], 10, 4).map(s => [s.from, s.to]), [[1, 4], [5, 8], [9, 10]]);
});

test('sections with one name share settings until one is renamed, split or joined', () => {
  let plan = cleanPlan([{ from: 1, name: 'A' }, { from: 5, name: 'B' }, { from: 9, name: 'A' }], 12);
  plan = editSection(plan, 0, { style: 'melody', note: 'Slow first' });
  assert.equal(plan[2].note, 'Slow first');
  const own = editSection(renameSection(plan, 2, 'End'), 2, { style: 'bass' });
  assert.deepEqual(own.map(s => s.style), ['melody', '', 'bass']);
  assert.equal(renameSection(own, 2, 'A')[2].style, 'melody');
  const split = splitSection(plan, 0, 3);
  assert.deepEqual(split.map(s => [s.from, s.to, s.name]), [[1, 2, 'C'], [3, 4, 'D'], [5, 8, 'B'], [9, 12, 'A']]);
  assert.deepEqual(joinSection(split, 0).map(s => [s.from, s.to]), [[1, 4], [5, 8], [9, 12]]);
  assert.equal(splitSection(plan, 0, 1), plan);
  assert.equal(joinSection(plan, 2), plan);
});

test('a saved plan is rebuilt to cover every bar once, with only known settings', () => {
  const plan = cleanPlan([{ from: 9, name: 'B', style: 'evil', pos: 99 }, { from: 3, name: 'A', to: 100, mel: 'low' }, { from: 40 }, null, { from: 3 }], 12);
  assert.deepEqual(plan.map(s => [s.from, s.to, s.style, s.pos, s.mel]), [[1, 8, '', 'auto', 'low'], [9, 12, '', 'auto', 'auto']]);
  assert.deepEqual(cleanPlan('nope', 12), []);
});
