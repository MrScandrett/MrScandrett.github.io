// The piano lesson's chord maths (PianoTheory in piano-chords.js): spelling, fingering, staff wording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const sandbox = { console, setTimeout, clearTimeout, Event, document: { addEventListener() {} }, addEventListener() {} };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const path of ['assets/js/music-notation.js', 'assets/js/lessons/piano-chords.js']) {
  vm.runInContext(await read(path), sandbox, { filename: path });
}
const PT = sandbox.PianoTheory, MN = sandbox.MusicNotation;
const type = suffix => PT.CHORD_TYPES.find(t => t.suffix === suffix);
const spell = (pc, suffix, root, inversion = 0) => {
  const chord = PT.spellChord(pc, type(suffix), root);
  return PT.voiceChord(pc, type(suffix), inversion).slice().sort((a, b) => a - b).map(i => PT.spelledNote(i, chord)).join(' ');
};

test('chords are spelled in stacked letters, flats included', () => {
  assert.equal(spell(0, 'm'), 'C4 E♭4 G4');
  assert.equal(spell(0, '7'), 'C4 E4 G4 B♭4');
  assert.equal(spell(0, 'dim7'), 'C4 E♭4 G♭4 B𝄫4');
  assert.equal(spell(5, 'm'), 'F4 A♭4 C5');
  assert.equal(spell(10, ''), 'B♭4 D5 F5');
  assert.equal(spell(6, ''), 'F♯4 A♯4 C♯5');
  assert.equal(spell(0, 'm', undefined, 1), 'E♭4 G4 C5');
});

test('a black-key root takes its simpler name, or the one the key asks for', () => {
  const name = (pc, suffix, root) => PT.chordDisplayName(pc, type(suffix), root);
  assert.deepEqual([1, 3, 6, 8, 10].map(pc => name(pc, '')), ['D♭', 'E♭', 'F♯', 'A♭', 'B♭']);
  assert.equal(name(8, 'm'), 'G♯m');
  assert.equal(name(3, 'm', 'D♯'), 'D♯m');
  assert.equal(spell(3, 'm', 'D♯'), 'D♯4 F♯4 A♯4');
});

test('every chord uses the right keys, one letter per chord tone, and no key twice', () => {
  for (const chordType of PT.CHORD_TYPES) for (let pc = 0; pc < 12; pc++) {
    const { root, byPc } = PT.spellChord(pc, chordType);
    const tones = [...new Set(chordType.intervals.map(i => PT.mod12(pc + i)))];
    assert.equal(Object.keys(byPc).length, tones.length, root + chordType.suffix);
    for (const tone of tones) assert.equal(PT.mod12(MN.parsePitch(byPc[tone] + '4').midi), tone, root + chordType.suffix);
    assert.equal(new Set(Object.values(byPc).map(n => n[0])).size, tones.length, root + chordType.suffix + ': ' + Object.values(byPc));
    // The written octave must name the key that sounds (C♭5 is the key below C5).
    const chord = PT.spellChord(pc, chordType);
    for (const index of PT.voiceChord(pc, chordType, 0)) assert.equal(MN.parsePitch(PT.spelledNote(index, chord)).midi, 60 + index);
  }
});

test('triad fingering follows the inversion in both hands', () => {
  const fingers = (inversion, hand) => {
    const keys = PT.voiceChord(0, type(''), inversion).slice().sort((a, b) => a - b);
    return PT.typicalFingering(3, hand, keys).join('-');
  };
  assert.deepEqual([0, 1, 2].map(i => fingers(i, 'right')), ['1-3-5', '1-2-5', '1-3-5']);
  assert.deepEqual([0, 1, 2].map(i => fingers(i, 'left')), ['5-3-1', '5-3-1', '5-2-1']);
});

test('a chord wider than a hand gets no one-hand fingering', () => {
  assert.equal(PT.typicalFingering(3, 'right', [0, 7, 16]), null);
  for (const chordType of PT.CHORD_TYPES) for (let i = 0; i < chordType.intervals.length; i++) {
    const keys = PT.voiceChord(0, chordType, i).slice().sort((a, b) => a - b);
    assert.ok(PT.typicalFingering(keys.length, 'right', keys), chordType.name + ' inversion ' + i);
  }
});

test('notes off the staff are placed on a ledger line or in a space correctly', () => {
  const at = step => PT.staffPlace(step, 'treble');
  assert.equal(at(0), 'the bottom line');
  assert.equal(at(3), 'a space');
  assert.equal(at(8), 'the top line');
  assert.equal(at(-1), 'the space just below the treble staff');
  assert.equal(at(-2), 'the first ledger line below the treble staff'); // middle C
  assert.equal(at(9), 'the space just above the treble staff'); // G5
  assert.equal(at(10), 'the first ledger line above the treble staff'); // A5
  assert.equal(at(11), 'the space above the first ledger line above the treble staff'); // B5
  assert.equal(at(12), 'the second ledger line above the treble staff'); // C6
});

test('the diminished 7th counts as diminished, not as a major 6th', () => {
  assert.equal(PT.degreeQuality('♭♭7'), 'diminished');
  assert.equal(PT.degreeQuality('♭7'), 'minor');
  assert.equal(PT.degreeQuality('6'), 'major');
});

test('visuals wait for the piano samples, and Stop cancels a start that is still waiting', async () => {
  let loaded;
  sandbox.AudioKit = { context: () => ({ currentTime: 0 }), onStop() {} };
  sandbox.MusicSynth = { prepare: () => new Promise(resolve => { loaded = resolve; }) };
  const calls = [];
  sandbox.PianoAudio.ready(() => calls.push('stopped'));
  sandbox.PianoAudio.stop();
  sandbox.PianoAudio.ready(() => calls.push('played'));
  assert.deepEqual(calls, []);
  loaded();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(calls, ['played']);
  sandbox.PianoAudio.ready(() => calls.push('at once'));
  assert.deepEqual(calls, ['played', 'at once']);
});
