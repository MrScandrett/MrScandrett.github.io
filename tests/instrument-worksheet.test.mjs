// Instrument stations + worksheet builder: the pure cores (instrument-worksheet-core.js,
// instrument-stations-core.js) and the wiring every instrument lesson needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
require('../assets/js/music-notation.js');
const MN = globalThis.MusicNotation;
const W = require('../assets/js/lessons/instrument-worksheet-core.js');
const C = require('../assets/js/lessons/instrument-stations-core.js');
const names = list => list.map(W.fullName).join(' ');

test('scales are spelled with one letter per degree', () => {
  assert.equal(names(W.spellScale('G', 'major', 1, W.PROFILES.piano)), 'G4 A4 B4 C5 D5 E5 F♯5 G5');
  assert.equal(names(W.spellScale('F♯', 'harmonic', 1, W.PROFILES.piano)), 'F♯4 G♯4 A4 B4 C♯5 D5 E♯5 F♯5');
  assert.equal(names(W.spellScale('E♭', 'blues', 1, W.PROFILES.piano)), 'E♭4 G♭4 A♭4 A4 B♭4 D♭5 E♭5');
  assert.equal(names(W.spellScale('C♯', 'major', 1, W.PROFILES.piano)), 'C♯4 D♯4 E♯4 F♯4 G♯4 A♯4 B♯4 C♯5');
  assert.equal(W.spellScale('D', 'major', 2, W.PROFILES.piano).length, 15);
  // Every tonic × scale either spells (letters step by one, semitones match) or says it can't.
  for (const t of W.TONICS) for (const s of W.SCALES) {
    const n = W.spellScale(t, s.id, 1, W.PROFILES.piano);
    if (!n) continue;
    assert.equal(n.length, s.semis.length + 1, `${t} ${s.id}`);
    n.forEach((p, i) => { if (i < s.semis.length) assert.equal(p.midi - n[0].midi, s.semis[i], `${t} ${s.id} degree ${i + 1}`); });
    assert.equal(n[n.length - 1].midi - n[0].midi, 12);
  }
});

test('scales start where a beginner plays them', () => {
  assert.equal(W.spellScale('C', 'major', 1, W.PROFILES.guitar)[0].midi, 48);
  assert.equal(W.spellScale('G', 'major', 1, W.PROFILES.violin)[0].midi, 55);
  const sax = W.spellScale('D', 'major', 1, W.PROFILES.saxophone);
  assert.ok(sax.every(p => p.midi >= 58 && p.midi <= 89));
});

test('one hand position on strings: every note lands on a playable string and fret', () => {
  for (const inst of ['guitar', 'ukulele', 'violin']) {
    const P = W.PROFILES[inst];
    for (const t of ['C', 'G', 'D', 'A', 'F']) {
      const notes = W.spellScale(t, 'major', 1, P);
      const pl = W.placeOnStrings(notes.map(p => p.midi), P);
      assert.ok(pl, `${inst} ${t}`);
      pl.forEach((m, i) => assert.equal(P.tuning[m.s] + m.f, notes[i].midi));
      const fretted = pl.map(m => m.f).filter(f => f > 0);
      if (fretted.length) assert.ok(Math.max(...fretted) - Math.min(...fretted) <= P.span + 1, `${inst} ${t} stretch`);
    }
  }
  // Violin first position: D major is open D, then fingers 1–3, then open A.
  const P = W.PROFILES.violin;
  const pl = W.placeOnStrings(W.spellScale('D', 'major', 1, P).map(p => p.midi), P);
  assert.deepEqual(pl.map(m => P.strings[m.s] + W.violinFinger(m.f)), ['D0', 'D1', 'D2', 'D3', 'A0', 'A1', 'A2', 'A3']);
});

test('triads, patterns and quizzes', () => {
  const tri = W.diatonicTriads('D', W.PROFILES.piano);
  assert.deepEqual(tri.map(t => t.name), ['D', 'Em', 'F♯m', 'G', 'A', 'Bm', 'C♯°']);
  const c = W.spellScale('C', 'major', 1, W.PROFILES.piano);
  assert.equal(W.scalePattern(c, 'thirds').map(W.nameOf).join(''), 'CEDFEGFAGBACC');
  assert.equal(W.scalePattern(c, 'threes').length, 18);
  // Seeded: the same seed prints the same sheet; answers are right.
  assert.deepEqual(names(W.noteQuiz(5, 'bass', 10)), names(W.noteQuiz(5, 'bass', 10)));
  W.noteQuiz(9, 'treble', 40).forEach(p => assert.ok(p.d >= 28 && p.d <= 40));
  W.intervalQuiz(3, 'treble', 30).forEach(q => assert.equal(W.intervalName(q.notes[0], q.notes[1]), q.answer));
  W.chordQuiz(4, 'treble', 8).forEach(q => {
    const [r, t, f] = q.notes.map(p => p.midi);
    assert.equal(f - r, 7, q.prompt);
    assert.equal(t - r, /minor/.test(q.prompt) ? 3 : 4, q.prompt);
  });
});

test('drawings are well-formed SVG', () => {
  const scale = W.spellScale('E♭', 'major', 1, W.PROFILES.piano);
  const svgs = [
    W.staffSvg(W.scaleColumns(scale), MN, { clef: 'treble' }).svg,
    W.staffSvg(W.diatonicTriads('G', W.PROFILES.piano).map(t => ({ notes: t.notes, over: t.numeral, text: t.name })), MN, { clef: 'bass' }).svg,
    W.staffSvg([], MN, { minWidth: 600 }).svg,
    W.keyboardSvg(scale.map((p, i) => ({ midi: p.midi, label: i + 1 }))),
    W.keyboardSvg([], { from: 48, to: 71 }),
    W.fretboardSvg(W.PROFILES.guitar, [{ s: 0, f: 3, label: 1, root: true }]),
    W.chordBoxSvg(W.PROFILES.ukulele, 'C', '0003'),
    W.kalimbaSvg([{ midi: 60, label: 1, root: true }]),
    W.saxSvg(scale, new Map()),
    W.grooveSvg(W.GROOVES[0].rows)
  ];
  for (const svg of svgs) {
    assert.match(svg, /^<svg [^>]*viewBox="[-\d. ]+"[^>]*role="img"[^>]*aria-label="[^"]+"/);
    assert.ok(svg.endsWith('</svg>'));
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
  // A blank-name staff shows boxes and no answers until answers are on.
  const cols = W.scaleColumns(scale, { names: 'blank' });
  assert.doesNotMatch(W.staffSvg(cols, MN, { names: 'blank' }).svg, /iws-answer/);
  assert.match(W.staffSvg(cols, MN, { names: 'blank', answers: true }).svg, /iws-answer/);
});

test('a worksheet survives its link and rejects anything else', () => {
  const sheet = { title: 'Week 3', answers: true, items: [
    { t: 'scale', key: 'B♭', scale: 'dorian', oct: 2, dir: 'updown', names: 'blank' },
    { t: 'station', id: 'reading' }, { t: 'hanon', n: 4, key: 'Fs' }, { t: 'groove', id: 'rock' }
  ] };
  assert.deepEqual(W.decodeSheet(W.encodeSheet(sheet)), sheet);
  const dirty = W.decodeSheet(W.encodeSheet({ title: 'x', items: [{ t: 'scale', key: 'H', scale: 'nope', evil: '<script>' }, { t: 'eval' }, { t: 'station', id: '"><img>' }] }));
  assert.deepEqual(dirty.items, [{ t: 'scale' }, { t: 'station' }]);
  assert.equal(W.decodeSheet('%%%'), null);
  assert.equal(W.decodeSheet('a'.repeat(13000)), null);
});

test('concepts tag stations and connect them', () => {
  const stations = [
    { id: 'a', heading: 'Major scales', text: 'A scale climbs in whole steps and half steps.' },
    { id: 'b', heading: 'Intervals', text: 'An interval is counted in half steps: a whole step is two half steps.' },
    { id: 'c', heading: 'Holding the bow', text: 'Relax your hand and keep your posture tall while you hold the bow.' },
    { id: 'd', heading: 'Triads', text: 'A triad stacks two thirds. Every chord here is a triad built from a scale.' }
  ];
  stations.forEach(s => { s.concepts = C.tag(s); });
  assert.ok(stations[0].concepts.includes('scales'));
  assert.ok(stations[2].concepts.includes('posture'));
  assert.deepEqual(C.related(stations, 'b').map(r => r.station.id).slice(0, 1), ['a']);
  assert.ok(!C.related(stations, 'c').some(r => r.station.id === 'a'));
  assert.ok(C.index(stations).every(row => row.ids.length));
  assert.equal(C.brief('Short. Then a second sentence that is long enough to keep.'), 'Short. Then a second sentence that is long enough to keep.');
  assert.ok(C.brief('x'.repeat(300), 50).length <= 50);
});

test('every instrument lesson loads stations and the worksheet builder', () => {
  const files = ['piano', 'guitar', 'drums', 'saxophone', 'violin-fingerboard', 'ukulele', 'kalimba'];
  for (const f of files) {
    const html = readFileSync(new URL(`lessons/music/instruments/${f}.html`, root), 'utf8');
    const order = ['music-notation.js', 'instrument-stations-core.js', 'instrument-stations.js', 'instrument-worksheet-core.js', 'instrument-worksheet.js'].map(s => html.indexOf(s));
    assert.ok(order.every(i => i > 0), `${f} loads every station script`);
    assert.deepEqual(order.slice(1), [...order.slice(1)].sort((a, b) => a - b), `${f} loads them in order`);
    assert.match(html, /instrument-stations\.css/, f);
    if (html.includes('instrument-workspace.js')) assert.ok(html.indexOf('instrument-workspace.js') < order[2], `${f}: workspace before stations`);
  }
});

test('preview edits travel with the sheet and are sanitised', () => {
  const sheet = { title: 'T', answers: false, hide: ['who', 'qr'], items: [
    { t: 'scale', key: 'C', scale: 'major', hide: ['0', '3'], text: { title: 'Warm-up', 2: 'Play it slowly' } }
  ] };
  assert.deepEqual(W.decodeSheet(W.encodeSheet(sheet)), sheet);
  const dirty = W.cleanSheet({ hide: ['who', 'body', 7], items: [{ t: 'log', hide: ['x<y', '1', '1'], text: { title: '  a\n b ', evil: 'no', 3: '', 4: 'z'.repeat(900) } }] });
  assert.deepEqual(dirty.hide, ['who']);
  assert.deepEqual(dirty.items[0].hide, ['1']);
  assert.equal(dirty.items[0].text.title, 'a b');
  assert.equal(dirty.items[0].text[4].length, 400);
  assert.ok(!('evil' in dirty.items[0].text) && !('3' in dirty.items[0].text));
  // No edits: nothing extra in the item.
  assert.deepEqual(W.cleanItem({ t: 'log' }), { t: 'log' });
});

test('note names and colours follow the shared setting, never on quizzes', () => {
  const scale = W.spellScale('D', 'major', 1, W.PROFILES.piano);
  MN.setPreferences({ pitchNames: false, noteColors: false });
  assert.equal(MN.preferredHead(scale[0], 10, 10, 1, 10), '');
  assert.doesNotMatch(W.staffSvg(W.scaleColumns(scale), MN, {}).svg, /mn-nhead|mn-chead/);
  MN.setPreferences({ noteColors: true });
  assert.match(MN.preferredHead(scale[1], 10, 10, 1, 10), /<ellipse class="mn-chead"[^>]*fill="#f2b81c"/);
  MN.setPreferences({ pitchNames: true });
  const named = W.staffSvg(W.scaleColumns(scale), MN, {}).svg;
  assert.equal((named.match(/<g class="mn-nhead[ "]/g) || []).length, scale.length);
  assert.match(named, />F</);
  assert.doesNotMatch(W.staffSvg(W.scaleColumns(scale), MN, { plain: true }).svg, /mn-nhead/);
  MN.setPreferences({ pitchNames: false, noteColors: false });
});

test('blank worksheets keep pitch and rhythm answers off the student copy', () => {
  const notes = W.spellScale('G', 'major', 1, W.PROFILES.piano);
  const cols = W.scaleColumns(notes, { names: 'blank' });
  const notation = { ...MN, preferredHead: () => '<g class="pitch-hint"/>' };
  assert.doesNotMatch(W.staffSvg(cols, notation, {}).svg, /pitch-hint|iws-answer/);
  assert.match(W.staffSvg(cols, notation, { answers: true }).svg, /iws-answer/);
  assert.doesNotMatch(W.saxSvg(notes, null, { hideNames: true }), /iws-sax-name/);
  assert.match(W.saxSvg(notes, null), /iws-sax-name/);
  const rows = { Bar: '●.●.●.●.' };
  const writeRow = W.COUNTS.map((count, i) => i % 2 ? '' : count);
  assert.doesNotMatch(W.grooveSvg(rows, { writeRow }), />1<|iws-answer/);
  assert.match(W.grooveSvg(rows, { writeRow, answers: true }), /iws-answer/);
  assert.match(W.grooveSvg(rows), />1</);
});

test('drums: the worksheet is the one place to make a printout', () => {
  const G = require('../assets/js/lessons/groove-sheet-core.js');
  const code = G.hashFor({ meter: '6/8', tempo: 90, swing: 0, tracks: { hat: 'x-x-x-x-x-x-', snare: '------x-----' } }).slice(1);
  const items = [{ t: 'drill', set: 'fills', n: 1 }, { t: 'beat', name: 'My beat', code }];
  assert.deepEqual(W.decodeSheet(W.encodeSheet({ items })).items, items, 'lesson patterns and built beats survive the link');
  assert.equal(G.parseHash('#' + items[1].code).meter, '6/8');
  assert.equal(W.cleanItem({ t: 'drill', set: 'constructor', n: 0 }), null);
  assert.equal(W.cleanItem({ t: 'beat', code: 'g1="><img src=x>' }), null);

  const page = readFileSync(new URL('lessons/music/instruments/drums.html', root), 'utf8');
  assert.doesNotMatch(page, /practice list|drPrintPractice/i);
  assert.equal((page.match(/practice-room\.html#teacher=drums/g) || []).length, 1, 'one link to the daily planner, which the worksheet takes in');
});
