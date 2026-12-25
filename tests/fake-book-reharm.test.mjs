import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseTune } from '../src/fake-book/melody.mjs';
import { chordName, chordTones, chordLabelEm, nashvilleParts, parseChordBar, Q, shiftChord } from '../src/fake-book/chords.mjs';
import { theoryChange, coveredBy } from '../src/fake-book/theory-guide.mjs';
import { parseKey, keyPc, NAT } from '../src/fake-book/pitches.mjs';
import { voiceChords, clearPianoSpacing, intervalVoice, wantsFlatNine } from '../src/fake-book/voicing.mjs';
import { harmonize, fits, beatUnit, HARMONY_FLAGS } from '../src/fake-book/reharm.mjs';

const { tunes } = JSON.parse(readFileSync(new URL('../data/fake-book.json', import.meta.url), 'utf8'));
const tree = parseTune(tunes.find(t => t.id === 'o-christmas-tree'));
const byBar = chords => {
  const bars = [];
  chords.forEach(c => (bars[c.bar - 1] ??= []).push(chordName(c) + ':' + c.dur));
  return bars.map(b => b.join(' '));
};

test('O Christmas Tree: simple chords change on the beat, with the melody', () => {
  assert.ok(tree.chords.every(c => Number.isInteger(c.start)));
  assert.equal(byBar(tree.chords)[3], 'C7:1 F:2');
});

test('O Christmas Tree starts from its simple chart and uses the shared rules', () => {
  assert.deepEqual(byBar(harmonize(tree, {})), byBar(tree.chords));
  assert.match(byBar(harmonize(tree, {theoryBorrow:true})).join(' '), /B♭m\/C/);
  assert.match(byBar(harmonize(tree, {theorySecondary:true})).join(' '), /D7/);
});

test('each new toggle changes the simple chords in its own way', () => {
  const on = flag => byBar(harmonize(tree, { [flag]: true })).join(' | ');
  assert.match(on('theoryWalk'), /^F:1 Gm7:2 \| Am7:3 \|/);
  assert.match(on('theoryColor'), /6\/9.*13.*m9/);
  assert.match(on('theoryFlatNine'), /C7♭9/);
  assert.match(on('theorySlide'), /D♭7♯5:1 \| C7/);
  const line = parseTune({ id: 'x', key: 'C', mode: 'major', meter: [4, 4], melody: 'G4w | A4w | G4w', chords: 'C | Dm | C' });
  assert.equal(byBar(harmonize(line, { theoryPassing: true })).join(' | '), 'C:3 C♯°7:1 | Dm:4 | C:4');
});

test('a new chord never sits a half step under a held melody note, even when the note is repeated', () => {
  const t = parseTune({ id: 'x', key: 'F', mode: 'major', meter: [3, 4], melody: 'A4q A4q A4e A4e | G4h.', chords: 'F | C7' });
  const slide = harmonize(t, { theorySlide: true })[1];
  assert.ok(!chordTones(slide).some(x => x.pc === 8), chordName(slide));
});

const twinkle = parseTune(tunes.find(t => t.id === 'twinkle'));
const everything = Object.fromEntries(HARMONY_FLAGS.map(f => [f, true]));
const pcOf = c => (NAT[c.root.l] + c.root.a + 12) % 12;

test('no toggle adds a melody clash the written chord did not have', () => {
  for (const raw of tunes) {
    const t = parseTune(raw);
    for (const settings of [...HARMONY_FLAGS.map(f => ({ [f]: true })), everything]) for (const c of harmonize(t, settings)) {
      const was = t.chords.findLast(x => x.start <= c.start + 1e-6);
      if (chordName(was) === chordName(c)) continue;
      assert.ok(fits(c, t.events, beatUnit(t)) || !fits({ ...was, start: c.start, dur: c.dur }, t.events, beatUnit(t)),
        raw.id + ' bar ' + c.bar + ' ' + chordName(c) + ' ' + Object.keys(settings));
    }
  }
});

test('a tune that opens on its home chord still does with every toggle on', () => {
  for (const raw of tunes) {
    const t = parseTune(raw);
    if (pcOf(t.chords[0]) === keyPc(t.key)) assert.equal(pcOf(harmonize(t, everything)[0]), keyPc(t.key), raw.id);
  }
});

test('the home chord takes a major seventh; its dominant form comes from Secondary dominants', () => {
  assert.equal(byBar(harmonize(twinkle, { theorySevenths: true }))[0], 'Cmaj7:4');
  assert.equal(byBar(harmonize(twinkle, { theorySecondary: true }))[0], 'C:3 C7:1');
});

test('a card says what covers it instead of claiming the tune has no match', () => {
  const view = { editedBars: new Set(), writtenKey: twinkle.key };
  const borrow = opts => ({ tune: twinkle, opts, view });
  const both = { theoryBorrow: true, theoryTritone: true };
  const line = parseTune({ id: 'x', key: 'C', mode: 'major', meter: [4, 4], melody: 'G4w | G4w', chords: 'G7 | C' });
  const at = opts => ({ tune: line, opts, view });
  assert.equal(theoryChange('theoryBorrow', at(both)), null);
  assert.equal(coveredBy('theoryBorrow', at(both)), 'theoryTritone');
  assert.equal(coveredBy('theoryPassing', borrow({ theorySevenths: true })), null);
});

const rubs = (c, p) => {
  const pcs = chordTones(c).map(x => x.pc);
  return !pcs.includes(p.midi % 12) && pcs.includes((p.midi + 11) % 12);
};
const under = (chords, e) => chords.filter(c => Math.min(c.start + c.dur, e.start + e.dur) - Math.max(c.start, e.start) > 1e-6);

test('the lower line moves to chord tones where Frère Jacques is reharmonized', () => {
  const t = parseTune(tunes.find(x => x.id === 'frere-jacques')), chords = harmonize(t, everything);
  for (const kind of ['thirds', 'sixths']) for (const e of intervalVoice(t.events, t.key, kind, chords))
    for (const c of under(chords, e)) {
      // A short offbeat note may pass through a chord of the key (B♭ over Fmaj9 between two A's).
      const passing = e.dur < 1 && e.start % 1 && chordTones(c).every(x => [5, 7, 9, 10, 0, 2, 4].includes(x.pc));
      assert.ok(passing || !rubs(c, e.p), kind + ' bar ' + c.bar + ' ' + chordName(c));
    }
});

test('the lower line stays under the melody, keeps its rhythm and is the same line in every key', () => {
  for (const raw of tunes) {
    const t = parseTune(raw);
    if (!t.events.some(e => e.p)) continue;
    const chords = harmonize(t, everything);
    for (const kind of ['thirds', 'sixths']) {
      const plain = intervalVoice(t.events, t.key, kind), line = intervalVoice(t.events, t.key, kind, chords);
      line.forEach((e, i) => {
        assert.equal(e.start, t.events[i].start); assert.equal(e.dur, t.events[i].dur);
        if (!e.p) return;
        assert.ok(e.p.midi < t.events[i].p.midi, raw.id);
        // A note that already fits is left alone.
        if (!under(chords, e).some(c => rubs(c, plain[i].p))) assert.equal(e.p.midi, plain[i].p.midi, raw.id);
      });
    }
  }
});

test('in a plain chart the lower line keeps its passing notes', () => {
  const t = parseTune({ id: 'x', key: 'F', mode: 'major', meter: [4, 4], melody: 'C5e D5e C5h.', chords: 'F' });
  assert.deepEqual(intervalVoice(t.events, t.key, 'thirds', t.chords).map(e => e.p.midi), [69, 70, 69]);
});

test('generated chord names print real flats', () => {
  for (const raw of tunes) for (const c of harmonize(parseTune(raw), { theoryNinths: true, theorySevenths: true }))
    assert.doesNotMatch(chordName(c).slice(1), /[b#]/, raw.id);
});

test('new toggles keep the timeline, melody and playable voicings across the library and in every key', () => {
  const only = HARMONY_FLAGS.map(f => ({ [f]: true }));
  const all = Object.fromEntries(HARMONY_FLAGS.map(f => [f, true]));
  const combos = [...only, all, { ...all, theoryApproach: false, theoryTritone: false }, { ...all, theoryWalk: false }];
  const check = (out, id) => {
    out.forEach((c, i) => {
      assert.ok(c.dur > 0 && Q[c.q], id);
      if (i) assert.ok(Math.abs(out[i - 1].start + out[i - 1].dur - c.start) < 1e-6, id);
      assert.ok(chordTones(c).every(x => Math.abs(x.a) <= 2), id + ' ' + chordName(c));
    });
    voiceChords(out, 'smooth').forEach((n, i) => assert.ok(clearPianoSpacing(n, out[i]), id));
  };
  for (const raw of tunes) {
    const t = parseTune(raw), before = JSON.stringify(t), total = t.chords.reduce((n, c) => n + c.dur, 0);
    for (const settings of combos) {
      const out = harmonize(t, settings);
      check(out, raw.id + ' ' + Object.keys(settings));
      assert.ok(Math.abs(out.reduce((n, c) => n + c.dur, 0) - total) < 1e-6, raw.id);
    }
    assert.equal(JSON.stringify(t), before, raw.id);
  }
  for (const k of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']) for (const s of combos) {
    check(harmonize(tree, s).map(c => shiftChord(c, tree.key, parseKey(k, false))), k);
  }
});

const auld = parseTune(tunes.find(t => t.id === 'auld-lang-syne'));

test('a ii–V resolves to the chord it was aimed at before the next ii–V starts', () => {
  const t = parseTune({ id: 'x', key: 'C', mode: 'major', meter: [4, 4], melody: 'G4w | E4w | C5w | C5w', chords: 'C | Am | F | C' });
  const out = byBar(harmonize(t, { theorySevenths: true, theoryApproach: true }));
  // Bar 2 is the Am that bar 1's Bø7–E7 leads to, so Am sounds before Gm7–C7 leads on to F.
  assert.equal(out[1].split(' ')[0], 'Am7:2');
  assert.match(byBar(harmonize(auld, everything))[4], /^F/);
});

test('an accented short melody note is heard too, but a passing note is not', () => {
  const g7 = { root: { l: 4, a: 0 }, q: '7b9', start: 0, dur: 1 };
  chordName({ ...harmonize(auld, everything)[1] });             // registers 7b9
  const at = melody => parseTune({ id: 'x', key: 'C', mode: 'major', meter: [4, 4], melody, chords: 'G7' }).events;
  assert.ok(!fits(g7, at('A4e G4e G4h.')));
  assert.ok(fits(g7, at('G4e A4e B4h.')));
  assert.ok(!fits(g7, at('D4e A4e A4h.')));
});

test('Auld Lang Syne: no accented clash and no lower note grating under a chord tone', () => {
  const chords = harmonize(auld, everything);
  chords.forEach(c => assert.ok(fits(c, auld.events), 'bar ' + c.bar + ' ' + chordName(c)));
  // A chart that once put G♭ under C5 across Aø7 (which has G♮) and A♭13; E♭ belongs to both.
  const t = parseTune({ id: 'x', key: 'F', mode: 'major', meter: [4, 4], melody: 'C5q. A4e A4h', chords: 'Am7b5:1 Ab13:1 Gm7:2' });
  assert.equal(intervalVoice(t.events, t.key, 'thirds', t.chords)[0].p.midi, 63);
});

test('chord labels are measured, so D7♭9 fits on beat 2 after F6/9', () => {
  assert.ok(Math.abs(chordLabelEm('F6/9') - 1.385) < .12);
  assert.ok(Math.abs(chordLabelEm('D7♭9') - 2.30) < .12);
  assert.ok(Math.abs(chordLabelEm('B♭13♭9') - 3.53) < .2);
});

test('Nashville numbers raise the extension so its digits never run into the number', () => {
  const key = { l: 3, a: 0, minor: true };                // F minor, counted from F major
  const show = symbol => {
    const [c] = parseChordBar(symbol, { M: 4 }, 1), p = nashvilleParts(c, key);
    return [p.base, p.sup, p.bass].join('|');
  };
  const expected = {
    Fm9: '1−|9|', C7b9: '5|7(♭9)|', Db13: '♭6|13|', 'B7#5': '♯4|7(♯5)|', A13: '3|13|', 'Db6/9': '♭6|6/9|',
    C5: '5|5|', Gm7b5: '2ø|7|', Abmaj7: '♭3|maj7|', Csus4: '5|sus4|', C: '5||', Fm: '1−||', Gdim7: '2°|7|',
    Caug: '5+||', Fmmaj7: '1−|maj7|', 'C/E': '5||/7', 'Fm7/Eb': '1−|7|/♭7', 'Abmaj7#11': '♭3|maj7(♯11)|'
  };
  for (const [symbol, want] of Object.entries(expected)) assert.equal(show(symbol), want, symbol);
});

test('sevenths and ninths stay in the key', () => {
  const song = (key, mode, chords, melody) => parseTune({ id: 'x', title: 'x', key, mode, meter: [4, 4], melody, chords });
  const sevenths = t => harmonize(t, { theorySevenths: true }).map(chordName).join(' ');
  assert.equal(sevenths(song('A', 'minor', 'Am | D | E | Am', 'A4w | A4w | B4w | A4w')).split(' ')[1], 'D7', 'major IV in minor');
  assert.equal(sevenths(song('F', 'major', 'F | G | C | F', 'C5w | D5w | G4w | F4w')).split(' ')[1], 'G7', 'II in major');
  const key = parseKey('C'), chord = name => parseChordBar(name, { M: 4 }, 1)[0];
  assert.equal(wantsFlatNine(chord('E7'), chord('Am'), key), true, 'home to a minor chord');
  assert.equal(wantsFlatNine(chord('G7'), chord('C'), key), false, 'home to a major chord');
  assert.equal(wantsFlatNine(chord('E7'), chord('E7'), key), true, 'held: the ninth the key has');
});
