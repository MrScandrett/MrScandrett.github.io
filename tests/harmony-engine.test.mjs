import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import * as T from '../src/harmony/theory.mjs';
import { voicings } from '../src/harmony/voicings.mjs';
import * as P from '../src/harmony/progression.mjs';

const require = createRequire(import.meta.url);
const names = list => list.map(t => t.name).join(' ');
const inKey = (chord, tonic, mode = 0) => T.analyse(T.parseChord(chord), T.makeKey(tonic, mode));

// Textbook formulas, written out here so they share no code with the engine.
const BOOK = {
  '': '1 3 5', m: '1 ♭3 5', dim: '1 ♭3 ♭5', aug: '1 3 ♯5', 5: '1 5', sus4: '1 4 5', sus2: '1 2 5', '7sus4': '1 4 5 ♭7',
  add9: '1 3 5 9', madd9: '1 ♭3 5 9', 6: '1 3 5 6', m6: '1 ♭3 5 6', '6add9': '1 3 5 6 9', m6add9: '1 ♭3 5 6 9',
  7: '1 3 5 ♭7', maj7: '1 3 5 7', m7: '1 ♭3 5 ♭7', m7b5: '1 ♭3 ♭5 ♭7', dim7: '1 ♭3 ♭5 𝄫7', mmaj7: '1 ♭3 5 7', 'maj7#5': '1 3 ♯5 7', maj7b5: '1 3 ♭5 7',
  9: '1 3 5 ♭7 9', maj9: '1 3 5 7 9', m9: '1 ♭3 5 ♭7 9', m9b5: '1 ♭3 ♭5 ♭7 9', mmaj9: '1 ♭3 5 7 9',
  11: '1 3 5 ♭7 9 11', m11: '1 ♭3 5 ♭7 9 11', 'maj7#11': '1 3 5 7 ♯11', 'maj9#11': '1 3 5 7 9 ♯11',
  13: '1 3 5 ♭7 9 11 13', maj13: '1 3 5 7 9 11 13', m13: '1 ♭3 5 ♭7 9 11 13', 'maj13#11': '1 3 5 7 9 ♯11 13',
  '7b9': '1 3 5 ♭7 ♭9', '7#9': '1 3 5 ♭7 ♯9', '7b5': '1 3 ♭5 ♭7', '7#5': '1 3 ♯5 ♭7', '7#11': '1 3 5 ♭7 ♯11', '7b13': '1 3 5 ♭7 ♭13'
};

test('the complete formula of every chord matches the textbook, spelled by letter', () => {
  for (const [q, formula] of Object.entries(BOOK)) assert.equal(T.tones(T.makeChord('C', q), { full: true }).map(t => t.token).join(' '), formula, q || 'major');
  assert.equal(names(T.tones(T.parseChord('Abdim7'))), 'A♭ C♭ E𝄫 G𝄫');
  assert.equal(names(T.tones(T.parseChord('F#maj9'))), 'F♯ A♯ C♯ E♯ G♯');
});

test('a complete formula and what players keep are two different things', () => {
  const c13 = T.parseChord('C13');
  assert.equal(names(T.tones(c13, { full: true })), 'C E G B♭ D F A');
  assert.equal(names(T.tones(c13)), 'C E G B♭ D A');
  assert.equal(names(T.tones(T.parseChord('C11'))), 'C G B♭ D F');
});

test('6/9 is a chord, and only a note name after a slash is a bass', () => {
  const read = s => { const c = T.parseChord(s); return [c.q, c.bass && T.noteText(c.bass)]; };
  assert.deepEqual(read('C6/9'), ['6add9', null]);
  assert.deepEqual(read('C6/9/E'), ['6add9', 'E']);
  assert.deepEqual(read('Cm6/9'), ['m6add9', null]);
  assert.deepEqual(read('c/bb'), ['', 'B♭']);
  assert.deepEqual(read('C/C'), ['', null]);
  assert.equal(T.symbolText(T.parseChord('bb13(#11)/D')), 'B♭13♯11/D');
  for (const bad of ['', 'H7', 'Cwow', 'C/H', 'C | G', 'C:4']) assert.throws(() => T.parseChord(bad), /chord|note/i, bad);
});

test('every library chord has a title, reads back from its own name, and every other spelling means the same chord', () => {
  assert.equal(new Set(T.CATALOG.map(e => e.q)).size, T.CATALOG.length);
  for (const e of T.CATALOG) {
    const c = T.makeChord('E♭', e.q, 'G');
    assert.ok(T.sameChord(T.parseChord(T.symbolText(c)), c), T.symbolText(c));
    assert.ok(T.sameChord(T.parseChord(T.plainSymbol(c)), c), T.plainSymbol(c));
    for (const also of e.also) assert.equal(T.parseChord('C' + also).q, e.q, 'C' + also);
    assert.ok(e.level >= 1 && e.level <= 4 && e.title.length > 3);
  }
});

test('the worksheets and the lesson agree about every chord they share', () => {
  const sheets = require('../assets/js/lessons/chord-worksheet-core.js');
  for (const q of Object.values(sheets.QUALITIES)) {
    const mine = T.tones(T.parseChord('C' + q.suffix));
    assert.deepEqual(mine.map(t => [t.d, t.semis]), q.tones, q.name);
  }
});

test('scales and scale chords match the circle of fifths and scale library pages', () => {
  const ctx = { window: {}, location: { search: '' }, URLSearchParams };
  vm.runInNewContext(fs.readFileSync('assets/js/lessons/harmony-map.js', 'utf8'), ctx);
  const H = ctx.window.HarmonyMap;
  assert.deepEqual([...H.keys], T.KEYS);
  for (const parent of T.KEYS) for (let mode = 0; mode < 7; mode++) {
    const k = T.keyFromParent(parent, mode);
    assert.deepEqual(T.scaleNotes(k).map(T.noteText), [...H.scale(parent, mode)]);
    assert.equal(T.noteText(T.parentOf(k)), parent);
    assert.equal(T.MODES[mode].name, H.modes[mode]);
    for (let i = 0; i < 7; i++) for (const size of [3, 4, 5]) {
      const c = T.scaleChord(k, i, size), a = T.analyse(c, k);
      assert.equal(names(T.tones(c)), [0, 2, 4, 6, 8].slice(0, size).map(n => H.scale(parent, mode)[(i + n) % 7]).join(' '), T.symbolText(c));
      assert.deepEqual([a.step, a.alter, a.outside.length, a.role], [i, 0, 0, T.JOBS[i]], T.symbolText(c) + ' in ' + T.modeText(k));
    }
  }
});

test('modal numerals count from the mode’s own home note', () => {
  const line = (tonic, mode) => T.scaleNotes(T.makeKey(tonic, mode)).map((_, i) => T.analyse(T.scaleChord(T.makeKey(tonic, mode), i, 4), T.makeKey(tonic, mode)));
  assert.equal(line('C', 0).map(a => a.roman).join(' '), 'Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7');
  assert.equal(line('D', 1).map(a => a.roman).join(' '), 'i7 ii7 IIImaj7 IV7 v7 viø7 VIImaj7');
  assert.equal(line('D', 1).map(a => a.nashville).join(' '), '1m7 2m7 ♭3maj7 47 5m7 6ø7 ♭7maj7');
  assert.equal(line('A', 5).map(a => a.roman).join(' '), 'i7 iiø7 IIImaj7 iv7 v7 VImaj7 VII7');
  assert.equal(line('D', 1)[0].role, 'Home');
  assert.deepEqual(T.colorNote(T.makeKey('D', 1)), { note: 'B', degree: 6, instead: 'B♭', like: 'minor' });
  assert.deepEqual(T.colorNote(T.makeKey('F', 3)), { note: 'B', degree: 4, instead: 'B♭', like: 'major' });
});

test('chromatic chords are named by letter, and never fall back to the tonic', () => {
  assert.equal(inKey('Ab7', 'A', 5).roman, '♭I7');
  assert.equal(inKey('G#dim7', 'A', 5).roman, '♯vii°7');
  assert.equal(inKey('C#dim7', 'C').roman, '♯i°7');
  assert.equal(inKey('Db7', 'C').roman, '♭II7');
  assert.equal(inKey('E7', 'A', 5).roman, 'V7');
  for (const mode of [0, 1, 2, 3, 4, 5, 6]) for (const root of ['Db', 'C#', 'Eb', 'F#', 'Gb', 'Ab', 'G#', 'Bb', 'A#', 'E#', 'Fb']) {
    const a = inKey(root + '7', 'C', mode);
    assert.match(a.roman, /^[♭♯]?[IViv]+7$/, root + ' ' + mode + ' ' + a.roman);
    assert.ok(a.step >= 0 && a.step < 7);
  }
});

test('applied dominants, borrowed chords and slash basses', () => {
  const applied = { A7: 'V7/ii', B7: 'V7/iii', C7: 'V7/IV', D7: 'V7/V', E7: 'V7/vi', D: 'V/V', 'F#dim': 'vii°/V', 'C#dim7': 'vii°7/ii', Db7: 'subV7', G7: '', Fm: '', 'F#7': '' };
  for (const [chord, want] of Object.entries(applied)) assert.equal(inKey(chord, 'C').applied, want, chord);
  assert.equal(inKey('D7', 'C').role, 'Pull');
  assert.equal(inKey('E7', 'A', 5).applied, '', 'V7 in a minor key is the dominant itself');
  assert.equal(inKey('Fm', 'C').borrowed, 'C minor');
  assert.equal(inKey('Bb', 'C').roman, '♭VII');
  assert.equal(inKey('C/E', 'C').roman, 'I/3');
  assert.equal(inKey('C/Bb', 'C').roman, 'I/♭7');
  assert.equal(inKey('C6/9', 'C').roman, 'I6/9');
});

test('an inversion puts the chosen note at the bottom and keeps every other note above it', () => {
  for (const e of T.CATALOG) for (const root of ['C', 'F♯', 'B♭']) for (const t of T.tones(T.makeChord(root, e.q), { full: true })) {
    const c = T.makeChord(root, e.q, { l: t.l, a: t.a }), s = T.stack(c);
    assert.equal(s[0].name, t.name, T.symbolText(c));
    assert.equal(s.length, T.tones(c, { full: true }).length);
    assert.ok(s.every((n, i) => !i || n.midi > s[i - 1].midi) && s[0].midi >= 36 && s.at(-1).midi <= 96, T.symbolText(c) + ' ' + s.map(n => n.midi));
    assert.ok(s.every(n => n.midi % 12 === n.pc));
  }
  assert.deepEqual(T.stack(T.parseChord('C/Bb')).map(n => n.name + ' ' + n.token), ['B♭ ♭7', 'C 1', 'E 3', 'G 5']);
  assert.deepEqual(['C/E', 'C/G', 'G7/F', 'C/D', 'C9/E'].map(s => T.inversion(T.parseChord(s)).name),
    ['1st inversion', '2nd inversion', '3rd inversion', 'D in the bass (not a chord tone)', 'E in the bass']);
  assert.deepEqual(['C/E', 'C/G', 'G7/B', 'G7/D', 'G7/F'].map(s => T.inversion(T.parseChord(s)).figure), ['6', '6/4', '6/5', '4/3', '4/2']);
});

test('the six ways to voice Cmaj9', () => {
  const got = Object.fromEntries(voicings(T.parseChord('Cmaj9')).map(v => [v.name, v.notes.map(n => n.label).join(' ')]));
  assert.deepEqual(got, {
    'Complete stack': 'C3 E3 G3 B3 D4', 'Rootless jazz': 'E3 G3 B3 D4', 'Open voicing': 'C3 G3 E4 B4 D5',
    'Shell + extension': 'C3 E3 B3 D4', 'Wide arrangement': 'C2 G3 E4 B4 D5', 'Close upper structure': 'C4 D4 E4 G4 B4'
  });
});

test('every voicing of every chord is made of the chord’s own notes and is honest about the rest', () => {
  for (const e of T.CATALOG) for (const root of T.KEYS) {
    const c = T.makeChord(root, e.q), all = T.tones(c, { full: true }), list = voicings(c);
    assert.ok(list.length >= 1, T.symbolText(c));
    for (const v of list) {
      const label = T.symbolText(c) + ' ' + v.name + ': ' + v.notes.map(n => n.label).join(' ');
      assert.ok(v.notes.every(n => all.some(t => t.name === n.name)), label);
      assert.ok(v.notes.every((n, i) => !i || n.midi > v.notes[i - 1].midi), label);
      assert.equal(new Set(v.notes.map(n => n.pc)).size + v.left.length, new Set(all.map(t => t.pc)).size, label);
      assert.ok(v.notes[0].midi >= 31 && v.notes.at(-1).midi <= 90, label);
      // The 3rd (or what stands in for it) is never left out without saying so, and only a band voicing drops the root.
      if (!v.band) assert.ok(v.notes.some(n => n.d === 1), label);
      if (v.id !== 'stack') assert.ok(!v.crowded, label + ' is muddy');
      if (v.id !== 'stack' && v.id !== 'wide') assert.ok(v.hands.count, label + ' cannot be played');
    }
  }
});

test('voicings of a slash chord keep the written bass at the bottom', () => {
  for (const s of ['C/E', 'Cmaj7/G', 'C/Bb', 'Dm9/G', 'F/G']) {
    const c = T.parseChord(s);
    for (const v of voicings(c).filter(v => !v.band)) assert.equal(v.notes[0].name, T.noteText(c.bass), s + ' ' + v.name);
  }
});

/* ---------------------------------------------------------------- progressions */
const chart = p => p.chords.map(x => T.symbolText(x.c)).join(' ');
const roman = p => p.chords.map(x => T.analyse(x.c, p.key).roman).join(' ');

test('a progression takes any chord, and edits never change the one before', () => {
  const start = P.create({ chords: ['Cmaj9', ['C6/9/E', 2], 'F#m7b5'] }), before = JSON.stringify(start);
  assert.equal(chart(P.move(start, 0, 2)), 'C6/9/E F♯ø7 Cmaj9');
  assert.equal(P.move(start, 0, 9).chords.length, 3);
  assert.equal(chart(P.duplicate(start, 1)), 'Cmaj9 C6/9/E C6/9/E F♯ø7');
  assert.equal(chart(P.remove(start, 0)), 'C6/9/E F♯ø7');
  assert.equal(chart(P.add(start, T.parseChord('G7b9'), { at: 1 })), 'Cmaj9 G7♭9 C6/9/E F♯ø7');
  assert.equal(P.totalBeats(P.change(start, 0, { beats: 8 })), 14);
  assert.equal(JSON.stringify(start), before);
  let full = P.create();
  for (let i = 0; i < 40; i++) full = P.add(full, T.parseChord('C'));
  assert.equal(full.chords.length, P.MAX);
});

test('changing key keeps every Roman numeral, in all thirteen keys and both modes', () => {
  for (const minor of [false, true]) {
    const p = P.create({ tonic: minor ? 'A' : 'C', minor, chords: minor ? ['Am9', 'Bm7b5', 'E7b9', 'Am/G', 'Fmaj7'] : ['Cmaj9', 'A7', 'Dm7/C', 'G13', 'Fm6', 'Db7'] });
    for (const tonic of P.tonicsFor(minor)) {
      const moved = P.setKey(p, tonic);
      assert.equal(roman(moved), roman(p), tonic + ': ' + chart(moved));
      assert.ok(moved.chords.every(x => Math.abs(x.c.root.a) < 2), chart(moved));
      assert.deepEqual(P.load(P.save(moved)).chords.map(x => T.plainSymbol(x.c)), moved.chords.map(x => T.plainSymbol(x.c)));
    }
  }
});

test('major to minor swaps the scale chords and keeps a V that pulls', () => {
  const p = P.create({ chords: ['C', 'F', 'G7', 'Am7', 'Db7', 'C/E'] });
  assert.equal(chart(P.setKey(p, 'C', true)), 'Cm Fm G7 A♭maj7 D♭7 C/E');
  assert.equal(chart(P.setKey(P.create({ tonic: 'A', minor: true, chords: ['Am', 'Dm', 'E', 'Am'] }), 'A', false)), 'A D E A');
});

test('the chords on offer', () => {
  const show = (tonic, mode, size, level) => P.palette(T.makeKey(tonic, mode), size, level).map(g => g.chords.map(T.symbolText).join(' '));
  assert.deepEqual(show('C', 0, 3, 1), ['C Dm Em F G Am B°']);
  assert.deepEqual(show('C', 0, 4, 4), ['Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bø7', 'A7 B7 C7 D7 E7', 'Dø7 E♭maj7 Fm7 A♭maj7 B♭7', 'D♭7']);
  assert.deepEqual(show('A', 5, 3, 3), ['Am B° C Dm Em F G', 'E G♯°', 'A7 B7 C7 D7']);
  for (const minor of [false, true]) for (const tonic of P.tonicsFor(minor)) for (const g of P.palette(T.makeKey(tonic, minor ? 5 : 0), 4, 4)) {
    assert.ok(g.chords.length && g.chords.every(c => Math.abs(c.root.a) <= 2), tonic + ' ' + g.name);
  }
});

test('every progression can be played in every style, and the bass follows a slash chord', () => {
  const p = P.create({ chords: [...T.CATALOG.slice(0, 20).map(e => T.plainSymbol(T.makeChord('E♭', e.q))), 'C/Bb'] });
  for (const { id } of P.STYLES) {
    const notes = P.voiced({ ...p, style: id });
    assert.equal(notes.length, p.chords.length);
    notes.forEach((n, i) => assert.ok(n.hand.length >= 2 && n.hand.every(Number.isFinite) && n.bass < Math.min(...n.hand), id + ' ' + T.symbolText(p.chords[i].c)));
    assert.equal(notes.at(-1).bass % 12, 10);
  }
});

test('bars for the Fake Book are always full', () => {
  assert.deepEqual(P.bars(P.create({ chords: ['C', ['Am', 2], ['F', 6], 'Bm7b5'] })), ['C', 'Am:2 F:2', 'F', 'Bm7b5']);
  assert.deepEqual(P.bars(P.create({ chords: [['C', 3], ['G7', 2]] })), ['C:3 G7:1', 'G7']);
});

test('saved progressions, old loops and damaged files', () => {
  assert.equal(chart(P.load({ loop: [0, 4, 5, 3], key: 'Bb' })), 'B♭ F Gm E♭');
  const p = P.load({ key: 'nope', chords: [['Cmaj7', 4], ['<b>', 4], null, ['G7', 99]], tempo: 9999, style: 'x', sound: {} });
  assert.deepEqual([chart(p), p.chords[1].beats, p.tempo, p.style, p.sound, T.noteText(p.key.tonic)], ['Cmaj7 G7', 4, 160, 'smooth', 'piano', 'C']);
  assert.equal(P.load('x'), null);
});

test('undo and redo', () => {
  const h = P.history(P.create({ chords: ['C'] }));
  h.push(P.add(h.now, T.parseChord('F'))); h.push(P.add(h.now, T.parseChord('G')));
  assert.equal(chart(h.undo()), 'C F');
  assert.equal(chart(h.undo()), 'C');
  assert.equal(chart(h.undo()), 'C');
  assert.equal(chart(h.redo()), 'C F');
  h.push(P.remove(h.now, 0));
  assert.equal(h.canRedo, false);
  assert.equal(chart(h.undo()), 'C F');
});

test('scale chords are spelled like the circle of fifths and the scale library, in every key and mode', () => {
  const window = {}, context = vm.createContext({ window, location: { search: '' }, URLSearchParams });
  vm.runInContext(fs.readFileSync('assets/js/lessons/harmony-map.js', 'utf8'), context);
  const H = window.HarmonyMap;
  for (const parent of H.keys) for (let mode = 0; mode < 7; mode++) {
    const scale = H.scale(parent, mode), key = T.keyFromParent(parent, mode);
    for (let i = 0; i < 7; i++) assert.equal(names(T.tones(T.scaleChord(key, i, 4))), [0, 2, 4, 6].map(d => scale[(i + d) % 7]).join(' '), parent + ' ' + mode + ' ' + i);
  }
});
