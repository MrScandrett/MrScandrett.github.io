import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sandbox = { document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } } };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('assets/js/lessons/music-modes.js'), sandbox);
const { spell, MODES } = sandbox.MusicModes;
const names = (tonic, mode, root) => Array.from(spell(tonic, MODES[mode].steps, root)).join(' ');

test('a black-key tonic takes the name with fewer accidentals', () => {
  assert.equal(names(61, 'Locrian'), 'C♯ D E F♯ G A B');
  assert.equal(names(61, 'Ionian'), 'D♭ E♭ F G♭ A♭ B♭ C');
  assert.equal(names(63, 'Dorian'), 'E♭ F G♭ A♭ B♭ C D♭');
  assert.equal(names(62, 'Phrygian'), 'D E♭ F G A B♭ C');
  assert.equal(names(61, 'Dorian', 'D♭')[0], 'D', 'a spelling chosen on the circle of fifths wins');
});

test('no mode on any tonic needs a double accidental', () => {
  for (let t = 60; t < 72; t++) for (const m of Object.keys(MODES)) assert.doesNotMatch(names(t, m), /𝄪|𝄫/, `${t} ${m}`);
});

test('every old address of the lesson forwards to scales-and-modes.html', () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(read('assets/js/lesson-moves.js'), ctx);
  for (const old of ['lessons/music/theory/', 'lessons/music/', 'lessons/technical-elements/']) {
    assert.equal(ctx.ClassroomOSLessonMoves.resolve(old + 'music-modes-evolution.html'), 'lessons/music/theory/scales-and-modes.html');
  }
  assert.match(read('assets/js/visitor-memory.js'), new RegExp('MOVES_VERSION = ' + ctx.ClassroomOSLessonMoves.version + ';'));
});

test('the lesson refers to stations by name: the station menu renumbers the sections', () => {
  assert.doesNotMatch(read('lessons/music/theory/scales-and-modes.html') + read('assets/js/lessons/music-modes.js'), /\bsections? \d\d/);
});
