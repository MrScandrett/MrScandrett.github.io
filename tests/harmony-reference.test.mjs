import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/harmony/theory.mjs';
import * as R from '../src/harmony/reference.mjs';
import * as S from '../src/harmony/stacked.mjs';

const pcs = list => new Set(list.map(t => t.pc));
const words = list => list.map(t => t.name).join(' ');
const C = T.readNote('C');

test('every library chord has a full note, and is in exactly one group', () => {
  assert.deepEqual(Object.keys(R.NOTES).sort(), T.CATALOG.map(e => e.q).sort());
  for (const [q, lines] of Object.entries(R.NOTES)) assert.ok(lines.length === 3 && lines.every(l => /[.”]$/.test(l) && l.length > 10), q);
  assert.deepEqual(R.GROUPS.flatMap(g => g.list.map(e => e.q)).sort(), T.CATALOG.map(e => e.q).sort());
});

// The contents page of a standard chord dictionary, with formulas typed out here.
test('the rarer chord types have their textbook formulas', () => {
  const BOOK = { b5: '1 3 ♭5', b6: '1 3 5 ♭6', mb6: '1 ♭3 5 ♭6', '7sus2': '1 2 5 ♭7', maj7sus2: '1 2 5 7', maj7sus4: '1 4 5 7', mmaj7b5: '1 ♭3 ♭5 7', 'mmaj7#5': '1 ♭3 ♯5 7',
    maj7b9: '1 3 5 7 ♭9', mmaj7b9: '1 ♭3 5 7 ♭9', 'maj7#9': '1 3 5 7 ♯9', 'm9#11': '1 ♭3 5 ♭7 9 ♯11', maj11: '1 3 5 7 9 11', mmaj11: '1 ♭3 5 7 9 11', 'mmaj9#11': '1 ♭3 5 7 9 ♯11',
    'm13#11': '1 ♭3 5 ♭7 9 ♯11 13', mmaj13: '1 ♭3 5 7 9 11 13', 'mmaj13#11': '1 ♭3 5 7 9 ♯11 13', '7b5b9': '1 3 ♭5 ♭7 ♭9', '7b5#9': '1 3 ♭5 ♭7 ♯9', '7#5b9': '1 3 ♯5 ♭7 ♭9', '7#5#9': '1 3 ♯5 ♭7 ♯9' };
  for (const [q, f] of Object.entries(BOOK)) {
    assert.ok(T.CATALOG.some(e => e.q === q), q);
    assert.equal(T.tones(T.makeChord('C', q), { full: true }).map(t => t.token).join(' '), f, q);
  }
});

test('a note that says “X over Y” or “same notes as X” is true', () => {
  let seen = 0;
  for (const e of T.CATALOG) {
    const what = R.NOTES[e.q][0], full = pcs(T.tones(T.makeChord('C', e.q), { full: true }));
    for (const [, x, y, bass] of what.matchAll(/\{([^}]+)\} (?:major )?over \{([^}]+)\}( in the bass)?/g)) {
      if (/By sound/.test(what)) continue;   // {A♭} over {C} plus a named extra note
      const low = T.tones(T.parseChord(y)), sum = pcs([...T.tones(T.parseChord(x)), ...(bass ? low.slice(0, 1) : low)]);
      assert.ok([...sum].every(p => full.has(p)), e.q + ': ' + x + ' over ' + y);
      seen++;
    }
    for (const [, x] of what.matchAll(/same notes as \{([^}]+)\}/g)) { assert.deepEqual([...pcs(T.tones(T.parseChord(x)))].sort(), [...full].sort(), e.q + ' = ' + x); seen++; }
  }
  assert.ok(seen >= 15, String(seen));
});

test('examples move with the root and never need a double flat name', () => {
  assert.equal(R.moveText('{D} over {C7}', T.readNote('E♭')), 'F over E♭7');
  assert.ok(Object.values(R.NOTES).every(l => !/\ban? \{/.test(l.join(' '))), 'no “a {C}”: it would read “a E♭”');
  assert.equal(R.moveText('{Cm(maj7)} to {A♭maj7}', T.readNote('D')), 'Dm(maj7) to B♭maj7');
  for (const k of T.KEYS) for (const e of T.CATALOG) assert.doesNotMatch(R.about(e.q, T.readNote(k)).join(' '), /[{}𝄫𝄪]|♭♭|♯♯|undefined/u, k + e.q);
});

test('neighbours differ by one note moved a half or whole step', () => {
  const show = q => R.neighbours(q).map(n => n.q + ' ' + n.from + '>' + n.to);
  assert.deepEqual(show(''), ['m 3>♭3', 'aug 5>♯5', 'b5 5>♭5', 'sus4 3>4', 'sus2 3>2']);
  assert.ok(show('7').includes('maj7 ♭7>7') && show('7').includes('m7 3>♭3') && !show('7').some(s => s.startsWith('add9')));
  for (const e of T.CATALOG) for (const n of R.neighbours(e.q)) assert.ok(R.neighbours(n.q).some(b => b.q === e.q), e.q + ' ' + n.q);
});

test('finding a chord', () => {
  assert.equal(R.find('').length, T.CATALOG.length);
  assert.deepEqual(R.find('Cm9'), ['m9']);
  assert.deepEqual(R.find('cmaj9'), ['maj9']);
  assert.deepEqual(R.find('F♯ø7'), ['m7b5']);
  assert.deepEqual(R.find('alt'), ['7alt']);
  assert.ok(R.find('b9').includes('13b9') && !R.find('b9').includes('9'));
  assert.ok(R.find('minor').length > 10 && R.find('minor').every(q => /minor/i.test(T.chordTitle(q))));
  assert.deepEqual(R.find('zebra'), []);
});

test('polychords every arranger knows', () => {
  const name = (...a) => { const p = S.polychord(...a); return p.name ? T.symbolText(p.name.chord) + (p.name.without ? ' no ' + p.name.without : '') : p.slash ? T.symbolText(p.slash) : ''; };
  const want = [['7', 'D', '', 'C13♯11'], ['7', 'E♭', '', 'C7♯9'], ['7', 'A', '', 'C13♭9'], ['7', 'D', 'm', 'C13'], ['maj7', 'G', '', 'Cmaj9'], ['maj7', 'D', '', 'Cmaj13♯11'], ['m7', 'B♭', '', 'Cm11'], ['7', 'G♭', '', ''],
    ['bass', 'E', 'm', 'Cmaj7'], ['bass', 'E♭', '', 'Cm7'], ['bass', 'G', 'm', 'C7sus2'], ['bass', 'D', '', 'D7/C'], ['bass', 'A♭', '', 'A♭/C'], ['bass', 'B♭', '', 'C9sus4 no 5th']];
  for (const [low, high, q, is] of want) assert.equal(name('C', low, high, q), is, high + q + ' over C' + low);
  const p = S.polychord('C', '7', 'G♭', '');
  assert.deepEqual(p.added.map(t => t.name + t.token), ['G♭♯11', 'D♭♭9']);
  assert.deepEqual(p.rubs, [{ high: 'D♭', low: 'C' }]);
});

test('in every key the top hand stays above the bottom one, and a single name holds only the notes played', () => {
  for (const k of T.KEYS) for (const [low] of S.LOWER) for (const q of ['', 'm']) for (const high of S.UPPER[q]) {
    const p = S.polychord(k, low, high, q), label = high + q + ' over ' + k + low, all = pcs([...p.lower, ...p.upper]);
    assert.ok(Math.min(...p.upper.map(n => n.midi)) > Math.max(...p.lower.map(n => n.midi)), label);
    assert.ok([...p.lower, ...p.upper].every(n => n.midi % 12 === n.pc && n.midi >= 36 && n.midi <= 96), label);
    const one = p.name?.chord || p.slash;
    if (one) assert.ok([...all].every(pc => pcs(T.tones(one, { full: true })).has(pc)), label + ' ' + T.symbolText(one));
  }
});

test('chords in 4ths', () => {
  assert.equal(words(S.fourths(C, 5)), 'C F B♭ E♭ A♭');
  assert.deepEqual(S.otherNames(S.fourths(C, 3)).map(T.symbolText), ['Fsus4/C', 'B♭sus2/C']);
  assert.equal(S.soWhat(T.readNote('E')).map(n => n.label).join(' '), 'E3 A3 D4 G4 B4');
  assert.equal(S.walk(C).map(words).join(' | '), 'C F B | D G C | E A D | F B E | G C F | A D G | B E A | C F B');
  for (const k of T.KEYS) for (const list of [3, 4, 5].map(n => S.fourths(T.readNote(k), n)).concat([S.soWhat(T.readNote(k))])) {
    assert.ok(S.otherNames(list).length, k + ' ' + words(list));
    assert.ok(list.every(n => n.midi % 12 === n.pc));
  }
});

test('typing two chords explains itself, and slash chords still work', () => {
  assert.throws(() => T.parseChord('D/C7'), /two chords at once/);
  for (const s of ['C/E', 'C6/9', 'C6/9/E', 'Cm/Bb', 'C/bb']) T.parseChord(s);
});
