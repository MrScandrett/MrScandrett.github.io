import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/rhythm-values-model.js');

test('every builder preset sums exactly to its meter capacity', () => {
  for (const [name, preset] of Object.entries(M.BUILDER_PRESETS)) {
    const cap = M.capacityForMeter(preset.meter);
    const total = M.sumSpans(preset.items);
    assert.equal(total, cap, `Preset ${name} (${preset.meter}) sums to ${total}, expected ${cap}`);
  }
});

test('toggleItemRest preserves duration and dot on dotted notes', () => {
  const dottedQtr = { value: 4, span: 1.5, dot: true, rest: false, label: 'Dot Qtr' };
  const toggled = M.toggleItemRest(dottedQtr);
  assert.equal(toggled.rest, true);
  assert.equal(toggled.dot, true);
  assert.equal(toggled.span, 1.5);
  assert.equal(M.toggleItemRest(toggled).rest, false);
});

test('buildStaffNotesFromItems preserves total span and never beams across beat boundaries', () => {
  const items = [
    { value: 8, span: 0.5, rest: false, dot: false },
    { value: 8, span: 0.5, rest: false, dot: false },
    { value: 8, span: 0.5, rest: false, dot: false },
    { value: 8, span: 0.5, rest: false, dot: false },
    { value: 2, span: 2, rest: false, dot: false }
  ];
  const notes = M.buildStaffNotesFromItems(items, '4/4', 'numbers');
  assert.equal(notes.reduce((s, n) => s + n.span, 0), 4);
  assert.equal(notes[0].beam, 0);
  assert.equal(notes[1].beam, 0);
  assert.equal(notes[2].beam, 1);
  assert.equal(notes[3].beam, 1);
  assert.notEqual(notes[1].beam, notes[2].beam);
});

test('echoPatternToStaffNotes emits leading rest and preserves exact bar length', () => {
  const notes = M.echoPatternToStaffNotes([0.5, 1, 2, 3], 'numbers');
  assert.equal(notes[0].rest, true);
  assert.equal(notes[0].span, 0.5);
  assert.equal(notes.reduce((s, n) => s + n.span, 0), 4);

  const custom = M.BUILDER_PRESETS.syncopated.items;
  const fromCustom = M.echoPatternToStaffNotes([0, 1.5, 3], 'takadimi', custom);
  assert.equal(fromCustom.length, custom.length);
  assert.equal(fromCustom[2].rest, true);
  assert.equal(fromCustom[0].count, 'ta');
});

test('buildEqualEighthComparison plays 12 equal-duration eighths across 3/4 and 6/8', () => {
  const cmp = M.buildEqualEighthComparison('numbers');
  assert.equal(cmp.events.length, 12);
  assert.equal(cmp.totalBeats, 6);
  const bar34 = cmp.events.filter(e => e.bar === '3/4');
  const bar68 = cmp.events.filter(e => e.bar === '6/8');
  assert.deepEqual(bar34.map(e => e.accent), [true, false, true, false, true, false]);
  assert.deepEqual(bar68.map(e => e.accent), [true, false, false, true, false, false]);
});

test('all three counting systems return non-empty labels', () => {
  for (const sys of M.COUNT_SYSTEMS) {
    assert.ok(M.formatCountLabel(0, '4/4', sys.id).length > 0);
    assert.ok(M.formatCountLabel(0.25, '4/4', sys.id).length > 0);
    assert.ok(M.formatCountLabel(0.5, '6/8', sys.id).length > 0);
    assert.ok(M.formatCountLabel(1, '4/4', sys.id, { triplet: true, tripletIndex: 1 }).length > 0);
  }
});

test('buildGrooveLanes assigns beam groups to subdivided beats', () => {
  const rock = M.GROOVE_PRESETS.find(g => g.id === 'rock');
  const lanes = M.buildGrooveLanes({
    ...rock,
    hat: new Set(rock.hat),
    snare: new Set(rock.snare),
    kick: new Set(rock.kick)
  });
  const hatNotes = lanes[0].notes;
  assert.equal(hatNotes[0].beam, 0);
  assert.equal(hatNotes[1].beam, 0);
  assert.equal(hatNotes[2].beam, 1);
  assert.equal(hatNotes[3].beam, 1);
});

test('ear pattern bank items sum to 4 beats with at least 2 sounding notes', () => {
  for (const pat of M.EAR_PATTERN_BANK) {
    assert.equal(M.sumSpans(pat.items), 4, `Ear pattern ${pat.id} must sum to 4 beats`);
    assert.ok(pat.items.filter(i => !i.rest).length >= 2, `Ear pattern ${pat.id} needs >= 2 notes`);
  }
});

test('wild rhythms have valid events inside totalBeats', () => {
  assert.equal(M.WILD_RHYTHMS.length, 8);
  for (const w of M.WILD_RHYTHMS) {
    assert.ok(w.events.length >= 3, `${w.id} has events`);
    for (const ev of w.events) {
      assert.ok(ev.at >= 0 && ev.at < w.totalBeats, `${w.id} event at ${ev.at} within ${w.totalBeats}`);
    }
  }
});

test('quiz has 10 well-formed questions and gradeQuiz scores accurately', () => {
  assert.equal(M.QUIZ_QUESTIONS.length, 10);
  const perfect = {};
  for (const q of M.QUIZ_QUESTIONS) {
    assert.ok(q.choices.length >= 3 && q.correct >= 0 && q.correct < q.choices.length);
    assert.ok(q.explain.length > 10);
    perfect[q.id] = q.correct;
  }
  const result = M.gradeQuiz(perfect);
  assert.equal(result.score, 10);
  assert.equal(result.total, 10);
});

test('every fruit fills exactly one beat, with one syllable per note', () => {
  for (const fruit of M.FRUITS) {
    const total = fruit.notes.reduce((s, n) => s + n.span, 0);
    assert.ok(Math.abs(total - 1) < 1e-9, `${fruit.id} fills ${total} beats`);
    assert.equal(fruit.syllables.length, fruit.notes.length, `${fruit.id} syllables`);
  }
});

test('fruitBarToNotes lays fruits on their own beats and skips empty slots', () => {
  const notes = M.fruitBarToNotes(['apple', null, 'watermelon', 'shh']);
  assert.deepEqual(notes.map(n => n.count), ['Ap', 'ple', 'Wa', 'ter', 'mel', 'on', 'shh']);
  assert.equal(notes[2].at, 2);
  assert.equal(notes[6].rest, true);
  assert.equal(notes[6].beam, undefined);
  assert.equal(notes[0].beam, 0);
  assert.equal(notes[2].beam, 2);
  const full = M.fruitBarToNotes(['pear', 'blueberry', 'pineapple', 'apple']);
  assert.ok(Math.abs(full.reduce((s, n) => s + n.span, 0) - 4) < 1e-9);
  assert.equal(full.filter(n => n.triplet).length, 1);
});

test('Dots & Ties beat labels cover exactly the beats the bars above them show', () => {
  for (const pair of M.PAIR_DEFS) {
    const beats = pair.durations.reduce((sum, d) => sum + d, 0);
    const perBeat = pair.ticks.length / beats;
    assert.ok([1, 2, 4].includes(perBeat), `${pair.id}: ${pair.ticks.length} labels over ${beats} beats`);
    pair.ticks.forEach((t, i) => {
      if (i % perBeat === 0) assert.equal(t, String(i / perBeat + 1), `${pair.id}: label ${i}`);
    });
  }
});
