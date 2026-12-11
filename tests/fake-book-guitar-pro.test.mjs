import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { importer, exporter } from '../node_modules/@coderline/alphatab/dist/alphaTab.core.mjs';
const require = createRequire(import.meta.url);
const GP = require('../assets/js/lessons/fake-book-guitar-pro.js');
const MX = require('../assets/js/lessons/fake-book-musicxml.js');
require('../assets/js/lessons/fake-book-gtp.js');
const legacyFixture = require('./fixtures/scores/legacy-gtp-fixture.cjs');
const mapQuality = (() => {
  const src = fs.readFileSync(new URL('../assets/js/lessons/fake-book.js', import.meta.url), 'utf8');
  return new Function('function mod(n,m){return ((n%m)+m)%m;}\n' + src.slice(src.indexOf('  var Q ='), src.indexOf('  function chordTones')) + src.slice(src.indexOf('  function mapQuality'), src.indexOf('  function formatDisplayQuality')) + 'return mapQuality;')();
})();
const bytes = name => fs.readFileSync(new URL('./fixtures/scores/guitar-pro/' + name, import.meta.url));

for (const name of ['guitarpro3-notes.gp3', 'guitarpro4-notes.gp4', 'guitarpro5-notes.gp5', 'guitarpro6-notes.gpx', 'guitarpro7-notes.gp', 'guitarpro8-e.gp', 'guitarpro8-harmonics-lowercase.gp']) {
  test(name + ': preserves every pitched note, timing and physical fret position', async () => {
    const source = importer.ScoreLoader.loadScoreFromBytes(bytes(name));
    const song = await GP.parseFile(bytes(name), MX);
    const staff = source.tracks[0].staves[0];
    const expected = staff.bars[0].voices[0].beats.filter(b => !b.isEmpty && !b.graceType).flatMap(b => b.notes.filter(n => !n.isDead && !n.isPercussion).map(n => ({ midi: n.realValue, start: b.displayStart / 960, dur: b.displayDuration / 960 })));
    assert.equal(song.format, 'Guitar Pro');
    assert.deepEqual(song.score.notes.map(({ midi, start, dur }) => ({ midi, start, dur })), expected);
    const stringedNote = staff.bars[0].voices[0].beats.flatMap(b => b.notes).find(n => n.isStringed && !n.isDead);
    assert.ok(song.score.musicxml.includes('<string>' + (staff.tuning.length + 1 - stringedNote.string) + '</string>'));
    assert.ok(song.score.musicxml.includes('<fret>'));
    assert.ok(song.staves.tab || song.staves.gtr);
    assert.match(song.warnings.join(' '), /Bends, slides/);
  });
}
test('GP1/GP2 content is dispatched to the existing legacy reader', async () => {
  const song = await GP.parseFile(legacyFixture(), MX);
  assert.equal(song.bars, 6);
  assert.match(song.warnings[0], /legacy Guitar Pro/);
});
test('GP7 repeat count follows the source road map', async () => {
  const song = await GP.parseFile(bytes('guitarpro7-repeat-close.gp'), MX);
  assert.deepEqual(song.score.bars.map(b => b.number), ['1','2','1','2','3']);
});
test('GP5 alternate endings follow each repeat pass', async () => {
  const song = await GP.parseFile(bytes('guitarpro5-repeat-close-alternate-endings.gp5'), MX);
  assert.deepEqual(song.score.bars.map(b => b.number), ['1','2','4','1','3','4','1','2','4','1','2','4','5']);
});
test('multiple voices retain simultaneous onsets in separate playback lanes', async () => {
  const song = await GP.parseFile(bytes('layout-multi-voice.gp'), MX);
  assert.equal(song.score.parts.length, 2);
  const lanes = song.score.parts.map(p => song.score.notes.filter(n => n.part === p.id));
  assert.equal(lanes[0][0].start, 0);
  assert.equal(lanes[1][0].start, 0);
  assert.equal(lanes[0][0].dur, 2);
  assert.equal(lanes[1][0].dur, 1);
});
test('ties extend the held note without adding a retrigger', async () => {
  const song = await GP.parseFile(bytes('special-notes-tied-notes.gp'), MX);
  assert.equal(song.score.notes[0].midi, 43);
  assert.equal(song.score.notes[0].dur, 1.5);
  assert.equal(song.score.notes.filter(n => n.midi === 43 && n.start < 1.5).length, 1);
});
test('local GP7 export round trip preserves meter changes, capo and alternate tuning', async () => {
  const source = importer.ScoreLoader.loadAlphaTex('\\title "Local practice" \\tempo 96 . 0.6.4 2.6.4 3.6.4 0.1.4 | \\ts 3 4 0.6.4 2.6.4 3.6.4');
  const staff = source.tracks[0].staves[0];
  staff.stringTuning.tunings = [64,59,55,50,45,38];
  staff.capo = 2;
  const song = await GP.parseFile(new exporter.Gp7Exporter().export(source), MX);
  assert.deepEqual(song.score.bars.map(b => [b.start || 0, b.len, b.meter]), [[0,4,[4,4]], [4,3,[3,4]]]);
  assert.deepEqual(song.score.notes.map(n => n.midi), [40,42,43,66,40,42,43]);
  assert.equal(song.tempo, 96);
  assert.ok(song.score.musicxml.includes('<capo>2</capo>'));
});
test('malformed, empty, oversized and rest-only inputs fail without a partial score', async () => {
  await assert.rejects(GP.parseFile(new Uint8Array(), MX), /empty/);
  await assert.rejects(GP.parseFile(new Uint8Array(8 * 1024 * 1024 + 1), MX), /8 MB/);
  for (const name of ['guitarpro3-notes.gp3','guitarpro4-notes.gp4','guitarpro5-notes.gp5','guitarpro6-notes.gpx','guitarpro7-notes.gp']) {
    await assert.rejects(GP.parseFile(bytes(name).subarray(0,32), MX), /invalid|truncated|unsupported/);
  }
  await assert.rejects(GP.parseFile(bytes('guitarpro6-time-signatures.gpx'), MX), /No pitched notes/);
});

test('multi-track chord changes preserve melody from track 1 and chords from track 2', async () => {
  const source = importer.ScoreLoader.loadAlphaTex(`
\\title "Duet"
.
\\track "Melody" "guitar"
c4 d4 e4 f4 | g4 a4 b4 c5

\\track "Chords" "guitar"
0.1.4{ch "C"} 0.1.4 0.1.4{ch "G"} 0.1.4 | 0.1.4{ch "Am"} 0.1.4 0.1.4{ch "F"} 0.1.4
`);
  const song = await GP.parseFile(new exporter.Gp7Exporter().export(source), MX);
  assert.equal(song.hasChords, true);
  assert.equal(song.melody, 'C4q D4q E4q F4q | G4q A4q B4q C5q');
  assert.equal(song.chords, 'C:2 G:2 | Am:2 F:2');
  assert.equal(song.guitarPro.harmony, 'source');
  assert.equal(song.guitarPro.sourceChords, 4);
});

test('the vocal or lead track is the melody, even when piano is the first track', async () => {
  const source = importer.ScoreLoader.loadAlphaTex(`
\\title "Band"
.
\\track "Piano" "guitar"
c3 e3 g3 c4 | c3 e3 g3 c4
\\track "Vocals" "guitar"
e4 f4 g4 a4 | g4 f4 e4 d4
\\track "Bass" "guitar"
c2 c2 g2 g2 | c2 c2 g2 g2
`);
  const song = await GP.parseFile(new exporter.Gp7Exporter().export(source), MX);
  assert.equal(song.melody, 'E4q F4q G4q A4q | G4q F4q E4q D4q');
  assert.equal(song.score.parts.length, 3, 'every track still plays in the score');
});

test('chordXML keeps Guitar Pro chord qualities intact through MusicXML and playback', () => {
  const wrap = harmony => `<score-partwise version="4.0"><part-list><score-part id="P0"><part-name>P</part-name></score-part></part-list><part id="P0"><measure number="1"><attributes><divisions>960</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${harmony}<note><pitch><step>C</step><octave>4</octave></pitch><duration>3840</duration><voice>1</voice></note></measure></part></score-partwise>`;
  // [Guitar Pro label, chord the score reader gets back, quality the Fake Book plays]
  const cases = [
    ['Cmaj', 'C', ''],
    ['Csus', 'Csus4', 'sus4'],
    ['Csus4', 'Csus4', 'sus4'],
    ['Dsus2', 'Dsus2', 'sus2'],
    ['C7sus4', 'C7sus4', '7sus4'],
    ['G7sus', 'G7sus4', '7sus4'],
    ['C9sus4', 'C9sus4', '9sus4'],
    ['Cadd9', 'Cadd9', 'add9'],               // no flat seventh
    ['C2', 'Cadd9', 'add9'],
    ['Am(add9)', 'Amadd9', 'madd9'],
    ['Amadd9', 'Amadd9', 'madd9'],
    ['C(maj7)', 'Cmaj7', 'maj7'],
    ['CM7', 'Cmaj7', 'maj7'],
    ['CΔ', 'Cmaj7', 'maj7'],
    ['Cm(maj7)', 'Cm(maj7)', 'mmaj7'],
    ['CmM7', 'Cm(maj7)', 'mmaj7'],
    ['C/G', 'C/G', ''],
    ['Bbmaj7/D', 'Bbmaj7/D', 'maj7'],
    ['Am7', 'Am7', 'm7'],
    ['F#m7b5', 'F#m7b5', 'm7b5'],
    ['F#ø7', 'F#m7b5', 'm7b5'],
    ['Eø', 'Em7b5', 'm7b5'],
    ['C°7', 'Cdim7', 'dim7'],
    ['G7#9', 'G7#9', '7#9'],
    ['C7b9#11', 'C7b9#11', '7b9#11'],
    ['Cmaj7(#5)', 'Cmaj7#5', 'maj7#5'],
    ['C6/9', 'C6add9', '6add9'],
    ['Cm6/9', 'Cm6add9', 'm6add9'],
    ['Caug7', 'Caug7', 'aug7'],
    ['C+7', 'Caug7', 'aug7'],
    ['Fmaj13', 'Fmaj13', 'maj13'],
    ['Dm11', 'Dm11', 'm11'],
    // Guitar Pro's own naming: 7M = maj7, a sign after a degree alters it, a slash before a number is an extension.
    ['A7M', 'Amaj7', 'maj7'],
    ['D7M9', 'Dmaj9', 'maj9'],
    ['Am7M', 'Am(maj7)', 'mmaj7'],
    ['Gb7/5-', 'Gb7b5', '7b5'],
    ['Ab7/5+', 'Ab7#5', '7#5'],
    ['Am7/5-', 'Am7b5', 'm7b5'],
    ['A9-', 'A7b9', '7b9'],
    ['Am6-', 'Amb6', 'mb6'],
    ['Gm4', 'Gmadd4', 'madd4'],
    ['E/5+', 'Eaug', 'aug'],
    ['Bm7/11', 'Bm7add11', 'm7add11'],
    ['F7M9/5-', 'Fmaj9b5', 'maj9b5'],
    ['Amadd13-', 'Amaddb13', 'maddb13'],
    ['Amaj6/9', 'A6add9', '6add9'],
    ['Bb(add#4)/A', 'Bbadd#4/A', 'add#4'],
    ['F#7 (C7)', 'F#7', '7'],                  // the alternate name in parentheses is dropped
    ['C#\u00c2\u00b0', 'C#dim', 'dim'],        // "°" stored as UTF-8 and read as Latin-1
    ['D4', 'Dsus4', 'sus4']
  ];
  for (const [name, expectedChord, plays] of cases) {
    const xml = GP.chordXML(name, 0);
    assert.ok(xml, `chordXML(${name}) should not return null`);
    const parsed = MX.parse(wrap(xml)).chords;
    assert.equal(parsed, expectedChord, `${name} should parse to ${expectedChord}`);
    assert.equal(mapQuality(/^[A-G][#b]?([^/]*)/.exec(parsed)[1]), plays, `${name} should play as "${plays}"`);
  }
  // Labels with no faithful equivalent stay as source text.
  for (const name of ['C7alt', 'C(no3)', 'Cm7sus4']) assert.equal(GP.chordXML(name, 0), null, name);
});

test('chord qualities from iReal and typed charts map to the playable chord', () => {
  const cases = { 'sus': 'sus4', 'sus2': 'sus2', '7sus': '7sus4', '9sus': '9sus4', '13sus': '13sus4', '7b9sus': '7b9sus4',
    '-^7': 'mmaj7', '-^9': 'mmaj9', 'mM7': 'mmaj7', 'm(maj7)': 'mmaj7', 'mmaj7': 'mmaj7', '-add9': 'madd9', 'madd9': 'madd9',
    'maj7': 'maj7', '^7': 'maj7', 'm7': 'm7', '-7': 'm7', 'm7b5': 'm7b5', '7': '7', '': '',
    'm9': 'm9', '-11': 'm11', 'mb6': 'mb6', '-b6': 'mb6', 'm(#5)': 'm#5', 'M': '' };
  for (const [q, plays] of Object.entries(cases)) assert.equal(mapQuality(q), plays, q);
});

test('guitarpro6-notes.gpx infers playable chords, eighth-note changes, and valid fake-book tokens', async () => {
  const song = await GP.parseFile(bytes('guitarpro6-notes.gpx'), MX);
  assert.equal(song.format, 'Guitar Pro');
  assert.equal(song.hasChords, false);
  assert.equal(song.chordsWorkedOut, true);
  assert.equal(song.guitarPro.harmony, 'inferred');
  const CHORD_RE = /^([A-G])(##|bb|#|b)?([^\/: \t\r\n]*)(?:\/([A-G])(##|bb|#|b)?)?(?::([\d.]+))?$/;
  const tokens = song.chords.split('|').flatMap(b => b.trim().split(/\s+/)).filter(Boolean);
  assert.ok(tokens.length >= 10, 'inferred chord changes at eighth-note resolution');
  tokens.forEach(tok => assert.ok(CHORD_RE.test(tok), `valid chord token: ${tok}`));
});


test('French ensemble selects solo guitar and keeps rehearsal markers through repeats', async () => {
  const source = importer.ScoreLoader.loadAlphaTex(`
\\title "Ensemble study"
.
\\track "Guitare rythmique" "guitar"
c3 e3 g3 c4 | c3 e3 g3 c4
\\track "Guitare Solo" "guitar"
e4 f4 g4 a4 | g4 f4 e4 d4
\\track "Basse" "guitar"
c2 c2 g2 g2 | c2 c2 g2 g2
`);
  source.masterBars[0].section = { marker: 'A', text: 'Theme & variations' };
  source.masterBars[0].isRepeatStart = true;
  source.masterBars[1].repeatCount = 2;
  source.masterBars[1].section = { marker: '', text: 'Solo' };
  const song = await GP.parseFile(new exporter.Gp7Exporter().export(source), MX);
  assert.equal(song.melody.split(' | ')[0], 'E4q F4q G4q A4q');
  assert.equal(song.score.parts.length, 3);
  assert.deepEqual(song.sectionsByBar, { 1: 'A · Theme & variations', 2: 'Solo', 3: 'A · Theme & variations', 4: 'Solo' });
  assert.equal(song.score.bars[2].section, 'A · Theme & variations');
});

test('an accompaniment track is not preferred to an unlabelled guitar', async () => {
  const source = importer.ScoreLoader.loadAlphaTex(`
.
\\track "Accompagnement" "guitar"
c2 c2 g2 g2
\\track "Instrument 2" "guitar"
e4 f4 g4 a4
`);
  const song = await GP.parseFile(new exporter.Gp7Exporter().export(source), MX);
  assert.equal(song.melody, 'E4q F4q G4q A4q');
});

// A rhythm-guitar chart the way guitar books print it: strum marks, a 2/4 bar, a grace note, a rolled chord, dynamics.
test('strums, rolled chords, grace notes and dynamics reach the lead sheet, tab and playback', async () => {
  const Fsm = '(2.1 2.2 2.3 4.4 4.5 2.6)', A = '(0.1 2.2 2.3 2.4 0.5)';
  const source = importer.ScoreLoader.loadAlphaTex(`\\title "Strums" \\tempo 120 \\track "Rhythm Guitar" \\staff {score tabs} \\tuning e4 b3 g3 d3 a2 e2
    \\ks E \\section "Intro" r.1 | ${Fsm}.4 {ch "F#m" sd} ${Fsm}.8 {sd} ${Fsm}.8 {su} ${Fsm}.4 {sd} ${Fsm}.4 {su} |
    \\ts 2 4 \\section "Bridge" ${Fsm}.4 {sd} ${Fsm}.4 {su} |
    \\ts 4 4 4.3.16 {gr} 6.3.4 {dy mf} 4.3.8 2.3.8 {dy mp} ${A}.4 {ad} 2.2.8 2.2.8 |`);
  const song = await GP.parseFile(new exporter.Gp7Exporter().export(source), MX);
  const xml = song.score.musicxml;
  // Standard notation (treble 8vb) over tab; clef and meter only where they change; tempo as a metronome mark.
  assert.match(xml, /<staves>2<\/staves><clef number="1"><sign>G<\/sign>/);
  assert.equal((xml.match(/<clef number="1">/g) || []).length, 1);
  assert.equal((xml.match(/<time>/g) || []).length, 3);
  assert.match(xml, /<metronome><beat-unit>quarter<\/beat-unit><per-minute>120<\/per-minute>/);
  assert.deepEqual(song.score.bars.map(b => b.meter.join('/')), ['4/4', '4/4', '2/4', '4/4']);
  // Every note of a strummed beat carries its direction; the tab event keeps it for drawing.
  const first = song.score.notes.filter(n => n.start === 4);
  assert.equal(first.length, 6);
  assert.ok(first.every(n => n.stroke === 'down'));
  assert.equal(song.staves.tab.events.find(e => e.s === 5.5).st, 'u');
  // Guitar Pro's down arpeggio runs low string first: MusicXML direction "up".
  assert.equal(song.staves.tab.events.find(e => e.s === 12).ar, 'u');
  assert.deepEqual(song.score.graces.map(g => [g.start, g.midi, g.slash]), [[10, 59, true]]);
  assert.deepEqual(song.staves.tab.events.find(e => e.s === 10).g, [{ n: 'B3', f: [3, 4], sl: 1 }]);
  assert.deepEqual(song.score.dynamics.map(d => [d.start, d.mark]), [[10, 'mf'], [11.5, 'mp']]);
  assert.equal(song.score.notes.find(n => n.start === 10).vel, 0.85);
  assert.equal(song.score.notes.find(n => n.start === 11.5).vel, 0.72);
  // Notes come from the notation staff only: the tab copy is never played twice.
  assert.equal(song.score.notes.filter(n => n.start === 10).length, 1);
});

test('strummed and rolled chords spread in the stroke direction', () => {
  const src = fs.readFileSync(new URL('../assets/js/lessons/fake-book.js', import.meta.url), 'utf8');
  const scoreStrums = new Function(src.slice(src.indexOf('  var strumCache'), src.indexOf('  function appendScore')) + 'return scoreStrums;')();
  const chord = (start, extra) => [40, 47, 52].map(midi => ({ part: 'p', start, dur: 1, midi, ...extra }));
  const notes = [...chord(0, { stroke: 'down' }), ...chord(1, { stroke: 'up' }), ...chord(2, { roll: 'up' }), ...chord(3, {})];
  const off = scoreStrums({ notes });
  assert.deepEqual([off[0], off[1], off[2]], [undefined, 0.011, 0.022]);     // down stroke: low string first
  assert.deepEqual([off[3], off[4], off[5]], [0.022, 0.011, undefined]);     // up stroke: top string first
  assert.ok(off[7] > 0.011 && off[8] > off[7]);                              // a roll spreads wider
  assert.equal(off[10], undefined);                                          // unmarked chords strike together
});
