// The guitar lesson's chord engine, drills and engraver: what it teaches must be playable and correct.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const read = file => fs.readFileSync(new URL(`../assets/js/${file}`, import.meta.url), 'utf8');

// guitar-chords.js opens with the DOM-free engine; everything after its first IIFE drives the page.
const source = read('lessons/guitar-chords.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source.slice(0, source.indexOf('\n})();') + 6), sandbox);
require('../assets/js/music-notation.js');
sandbox.window.MusicNotation = globalThis.MusicNotation;
vm.runInContext(read('lessons/guitar-score.js'), sandbox);
const GT = sandbox.window.GuitarTheory, GuitarScore = sandbox.window.GuitarScore;
const pieces = require('../assets/js/lessons/guitar-pieces.js');
const OPENS = [40, 45, 50, 55, 59, 64];
const plain = value => JSON.parse(JSON.stringify(value));

test('every suggested fingering can be held by a hand', () => {
  let checked = 0;
  for (let root = 0; root < 12; root++) for (const type of GT.CHORD_TYPES) for (const form of [null, 'C', 'A', 'G', 'E', 'D']) {
    const shape = GT.getChordShape(root, type, 0, form);
    const name = `${GT.PITCHES[root]}${type.suffix} ${form || ''} ${shape.frets} / ${shape.fingers}`;
    const placed = shape.frets.map((fret, i) => ({ fret, finger: shape.fingers[i] })).filter(n => n.fret > 0);
    for (const a of placed) {
      assert.ok(a.finger >= 1 && a.finger <= 4, `${name}: every fretted string needs a finger`);
      for (const b of placed) {
        if (a.finger === b.finger) assert.equal(a.fret, b.fret, `${name}: finger ${a.finger} is on two frets`);
        if (a.finger < b.finger) assert.ok(a.fret <= b.fret, `${name}: finger ${a.finger} is above finger ${b.finger}`);
      }
    }
    checked++;
  }
  assert.ok(checked > 1000);
});

test('fingers on the same fret run in order from the low strings', () => {
  for (const [root, suffix] of [[11, ''], [11, 'm'], [9, ''], [4, '']]) {
    const shape = GT.getChordShape(root, GT.CHORD_TYPES.find(t => t.suffix === suffix), 0, null);
    const byFret = new Map();
    shape.frets.forEach((fret, i) => { if (fret > 0 && shape.fingers[i] !== 1) byFret.set(fret, [...(byFret.get(fret) || []), shape.fingers[i]]); });
    for (const fingers of byFret.values()) assert.deepEqual(fingers, [...fingers].sort(), `${GT.PITCHES[root]}${suffix} ${shape.fingers}`);
  }
});

test('a scale drill holds every degree in every position, so its thirds are thirds', () => {
  for (const scale of GT.SCALE_TYPES) for (let root = 0; root < 12; root++) for (let base = 1; base <= 9; base++) {
    const name = `${GT.PITCHES[root]} ${scale.name} at fret ${base}`;
    const octave = plain(GT.positionOctave(root, scale, base));
    const tonic = octave[0].midi;
    assert.deepEqual(octave.map(n => n.midi - tonic), [...plain(scale.intervals), 12], name);
    for (const n of octave) {
      assert.equal(n.midi, OPENS[n.string] + n.fret, name);
      assert.ok(n.fret >= base - 1 && n.fret <= base + 4, `${name}: fret ${n.fret} is out of reach`);
      assert.equal(n.finger === 0, n.fret === 0, name);
    }
  }
  const cMajor = GT.positionOctave(0, GT.SCALE_TYPES[0], 5);
  for (let i = 0; i + 2 < cMajor.length; i++) assert.ok([3, 4].includes(cMajor[i + 2].midi - cMajor[i].midi));
});

test('notes are spelled one letter per degree, in the usual key', () => {
  const scale = (root, key) => {
    const type = GT.SCALE_TYPES.find(s => s.key === key);
    return type.intervals.map(iv => GT.noteName((root + iv) % 12, root, type)).join(' ');
  };
  assert.equal(scale(10, 'ionian'), 'B♭ C D E♭ F G A');
  assert.equal(scale(5, 'ionian'), 'F G A B♭ C D E');
  assert.equal(scale(6, 'ionian'), 'F♯ G♯ A♯ B C♯ D♯ E♯');
  assert.equal(scale(1, 'aeolian'), 'C♯ D♯ E F♯ G♯ A B');
  assert.equal(scale(7, 'aeolian'), 'G A B♭ C D E♭ F');
  const chord = (root, suffix) => GT.chordDisplayName(root, GT.CHORD_TYPES.find(t => t.suffix === suffix));
  assert.deepEqual([chord(10, ''), chord(3, 'maj7'), chord(6, 'm'), chord(8, ''), chord(8, 'm')], ['B♭', 'E♭maj7', 'F♯m', 'A♭', 'G♯m']);
  for (const type of GT.SCALE_TYPES.filter(s => s.intervals.length === 7)) for (let root = 0; root < 12; root++) {
    const letters = type.intervals.map(iv => GT.noteName((root + iv) % 12, root, type)[0]);
    assert.equal(new Set(letters).size, 7, `${GT.PITCHES[root]} ${type.name}: ${letters}`);
  }
  const bFlat = GT.SCALE_TYPES[0];
  const written = GuitarScore.pitchFor({ string: 1, fret: 1 }, { root: 10, scale: bFlat });
  assert.equal('CDEFGAB'[written.l] + written.a, 'B-1');
});

test('pieces fill their bars exactly, in the right meter', () => {
  const meters = Object.fromEntries(pieces.PIECES.map(p => [p.id, p.meter]));
  assert.deepEqual(meters, { 'ode-to-joy': 4, 'blues-riff': 4, 'amazing-grace': 3, greensleeves: 3, 'spanish-romance': 3 });
  for (const piece of pieces.PIECES) {
    const { bars, rest } = GuitarScore.layoutBars(piece.notes, piece);
    assert.ok(rest < 1e-6, `${piece.id} leaves ${rest} beats empty`);
    assert.equal(bars.flat().length, piece.notes.length);
    bars.forEach((bar, i) => bar.forEach(n => assert.ok(n.start + n.beats <= piece.meter + 1e-6, `${piece.id} bar ${i + 1}: a note crosses the barline`)));
    if (piece.pickup) assert.equal(bars[0][0].start, piece.meter - piece.pickup);
  }
});

test('exercises without note lengths keep their even 4/4 bars', () => {
  const eighths = plain(GuitarScore.layoutBars(Array(10).fill({}), { subdivision: 2 }));
  assert.deepEqual(eighths.bars.map(b => b.length), [8, 2]);
  assert.equal(eighths.bars[0][3].start, 1.5);
  assert.equal(eighths.rest, 3);
});

const path = require('../assets/js/lessons/guitar-path.js');

test('the path opens the right next step', () => {
  const next = (state, level) => path.nextStep(path.cleanState(state), level)?.id;
  assert.equal(next(null), 'first-sound');
  assert.equal(next(null, 'intermediate'), 'progressions', 'a student who has played before starts further along');
  assert.equal(next(null, 'advanced'), 'intervals');
  assert.equal(next({ done: {}, last: 'setup' }), 'setup', 'an unfinished step comes first');
  assert.equal(next({ done: { setup: true }, last: 'setup' }), 'reading');
  assert.equal(next({ done: { check: true }, last: 'check' }), 'first-sound', 'then any step that was skipped');
  const all = Object.fromEntries(path.STEPS.map(s => [s.id, true]));
  assert.equal(next({ done: all, last: 'check' }), undefined);
  assert.equal(path.countDone(path.cleanState({ done: all })), path.STEPS.length);
  assert.deepEqual(path.cleanState({ done: { nope: true, setup: 'yes' }, last: 'nope' }), { done: {}, last: null }, 'bad saved data is dropped');
});

test('every step of the path exists on the page', () => {
  const html = fs.readFileSync(new URL('../lessons/music/instruments/guitar.html', import.meta.url), 'utf8');
  const built = { 'first-sound': 'data-first-sound="guitar"', 'triad-assistance': 'data-triad-assistant' };
  for (const step of path.STEPS) assert.ok(html.includes(built[step.id] || `id="${step.id}"`), step.id);
  assert.equal(new Set(path.STEPS.map(s => s.id)).size, path.STEPS.length);
  assert.ok(html.indexOf('<h1>') < html.indexOf('id="guitarWorkspace"'), 'the title comes before the tools');
});

test('open chords use the fingers guitar teachers use', () => {
  const expected = { C: 'x32o1o', A: 'xo123o', G: '21ooo3', E: 'o231oo', D: 'xxo132', Am: 'xo231o', Em: 'o23ooo', Dm: 'xxo231',
    Asus2: 'xo12oo', Asus4: 'xo123o', Dsus2: 'xxo13o', Dsus4: 'xxo134', Em7: 'o2oooo' };
  const roots = { C: 0, D: 2, E: 4, G: 7, A: 9 };
  for (const [name, fingers] of Object.entries(expected)) {
    const type = GT.CHORD_TYPES.find(t => t.suffix === name.slice(1));
    assert.equal(GT.getChordShape(roots[name[0]], type, 0, null).fingers.join(''), fingers, name);
  }
});
