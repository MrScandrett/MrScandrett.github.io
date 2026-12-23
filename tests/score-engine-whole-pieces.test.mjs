import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../assets/js/music-notation.js');
require('../assets/js/score-engine.js');
const library = require('../data/score-library.json').scores;
const engine = globalThis.ScoreEngine;

function model(score) {
  const m = engine.prepare({ id: 'test', title: 'test', ...score });
  engine.analyse(m);
  return m;
}

test('repeats and first/second endings are played in performance order', () => {
  const m = model({ time: '2/4', staves: [{ notes: 'C5/2 |: D5/2 | @1 E5/2 :| @2 F5/2 | G5/2' }] });
  assert.deepEqual(m.order.map((bi) => engine.barNumber(m, bi)), [1, 2, 3, 2, 4, 5]);
  assert.deepEqual(engine.playList(m).map((n) => n.midi), [72, 74, 76, 74, 77, 79]);
});

test('an end-repeat without a start-repeat returns to the end of the previous repeated section', () => {
  const m = model({ time: '2/4', staves: [{ notes: 'C5/2 :| D5/2 | E5/2 :| F5/2' }] });
  assert.deepEqual(m.order, [0, 0, 1, 2, 1, 2, 3]);
});

test('D.C. al Fine takes the trio repeat, then goes back to the top without repeats, last ending only', () => {
  const m = model({ time: '2/4', staves: [{ notes: 'C5/2 |: D5/2 | @1 E5/2 :| @2 F5/2 @Fine | : G5/2 | A5/2 @DC :' }] });
  assert.deepEqual(m.order.map((bi) => engine.barNumber(m, bi)), [1, 2, 3, 2, 4, 5, 6, 5, 6, 1, 2, 4]);
  assert.ok(m.barMeta[3].fine && m.barMeta[5].dc);
});

test('key, clef and time changes apply from their bar', () => {
  const m = model({ time: '2/4', key: 0, staves: [
    { notes: 'C5/2 | @K:-1 @T:3/4 Bb4/2. | Bb4/2.' },
    { clef: 'bass', notes: 'C3/2 | @C:treble C4/2. | @C:bass C3/2.' }] });
  assert.equal(m.barMeta[1].key, -1);
  assert.equal(m.barMeta[1].ts.num, 3);
  assert.deepEqual(m.staves[1].clefAt, ['bass', 'treble', 'bass']);
  // B♭ comes from the new key signature: no accidental is printed.
  assert.equal(m.staves[0].bars[1].events[0].pitches[0].showAcc, null);
});

test('grace notes take no time; tuplets fit three notes in two', () => {
  const m = model({ time: '3/4', staves: [{ notes: 'E5/4 g:D5/16 C5/4 {3 C5/8 D5 E5 }' }] });
  const bar = m.staves[0].bars[0];
  assert.ok(Math.abs(bar.length - 3) < 1e-9);
  assert.equal(bar.events[1].graces.length, 1);
  assert.ok(Math.abs(bar.events[2].dur - 1 / 3) < 1e-9);
  const notes = engine.playList(m);
  const grace = notes.find((n) => n.grace), main = notes.find((n) => n.midi === 72 && !n.grace);
  assert.ok(grace.start < main.start && main.start === 1);
});

test('incomplete bars and printed bar numbers', () => {
  const m = model({ time: '3/8', pickup: 0.5, staves: [{ notes: 'E5/8 | A4/4. | @L:1/2 A4/8 | @N:3 B4/4.' }] });
  assert.deepEqual(m.barStart, [0, 0.5, 2, 2.5]);
  assert.deepEqual([0, 1, 2, 3].map((bi) => engine.barNumber(m, bi)), [0, 1, 2, 3]);
});

test('guide entries map printed bars to indexes and must stay inside the score', () => {
  const m = model({ time: '2/4', guide: [{ bars: '1-2', text: 'a' }, { bars: '2', text: 'b' }], staves: [{ notes: 'C5/2 | D5/2' }] });
  const guide = engine.buildGuide(m);
  assert.deepEqual(guide.map((g) => [g.from, g.to]), [[0, 1], [1, 1]]);
  assert.throws(() => engine.buildGuide(model({ time: '2/4', guide: [{ bars: '9', text: 'x' }], staves: [{ notes: 'C5/2' }] })), /outside the score/);
});

test('two voices striking the same pitch together sound it once', () => {
  const m = model({ time: '2/4', staves: [{ voices: [{ notes: 'G4/2' }, { notes: 'G4/4 r/4' }] }] });
  const notes = engine.playList(m);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].dur, 2);
});

test('staccato releases early while keeping written beats, chords and ties intact', () => {
  const m = model({ time: '4/4', staves: [{ notes: '(C5 E5)/4+. D5/4 E5/2~ | E5/4+. F5/2. | G5/2~+. G5/2' }] });
  const notes = engine.playList(m);
  assert.deepEqual(notes.map(({ start, dur, midi }) => [start, dur, midi]), [
    [0, 0.5, 72], [0, 0.5, 76], [1, 1, 74], [2, 2.5, 76], [5, 3, 77], [8, 4, 79]
  ]);
  assert.deepEqual(m.barStart, [0, 4, 8]);
  assert.equal(m.total, 12);
});

test('sustained notes follow ties across more than two performed bars', () => {
  const m = model({ time: '4/4', staves: [{ notes: 'Bb4/1~ | Bb4/1~ | Bb4/2. Ab4/4' }] });
  assert.deepEqual(engine.playList(m).map(({ start, dur, midi }) => [start, dur, midi]), [
    [0, 11, 70], [11, 1, 68]
  ]);
});

test('long ties stop when playback jumps away from the written continuation', () => {
  const m = model({ time: '4/4', staves: [{ notes: 'C5/1~ | C5/1~ | C5/1' }] });
  m.order = [0, 1, 0, 1, 2];
  m.perfStart = [0, 4, 8, 12, 16];
  assert.deepEqual(engine.playList(m).map(({ start, dur }) => [start, dur]), [[0, 8], [8, 12]]);
});

test('every complete composer score is long, sourced and guided', () => {
  const complete = Object.entries(library).filter(([, s]) => s.complete);
  assert.ok(complete.length >= 14);
  for (const [id, raw] of complete) {
    const m = model({ ...raw, id });
    assert.ok(raw.source.full, `${id} links the complete printed score`);
    const guide = engine.buildGuide(m);
    for (let bi = 0; bi < m.count; bi++) assert.ok(guide.some((g) => bi >= g.from && bi <= g.to), `${id} bar ${engine.barNumber(m, bi)} has a guide note`);
  }
});

test('the Turkish March plays each section twice, then the coda once', () => {
  const m = model(library['mozart-turkish-march']);
  const numbers = m.order.map((bi) => engine.barNumber(m, bi));
  assert.equal(numbers.filter((n) => n === 1).length, 2);
  assert.equal(numbers.filter((n) => n === 100).length, 1);
  assert.equal(numbers[numbers.length - 1], 128);
});

test('sixty-fourth-note runs retain their timing and four beams', () => {
  const m = model({ time: '1/4', staves: [{ notes: 'C5/64 D5/64 E5/32 F5/16 G5/8' }] });
  const notes = engine.playList(m);
  assert.deepEqual(notes.map(n => n.start), [0, 0.0625, 0.125, 0.25, 0.5]);
  assert.equal(notes[0].dur, 0.0625);
  for (const width of [320, 1100]) {
    const out = engine.engrave(m, width);
    assert.ok(!/NaN|undefined/.test(out.svg));
    assert.ok(m.staves[0].bars[0].beams.some(group => group.levels === 4));
    assert.equal((out.svg.match(/class="se-beam"/g) || []).length, 4);
  }
});

test('Bach collection includes all fifteen Inventions and every featured addition', () => {
  const ids = require('../data/composer-workspaces.json').bach.scores;
  assert.equal(ids.length, 33);
  for (const id of [
    ...Array.from({ length: 15 }, (_, i) => 'bach-invention-' + (i + 1)),
    'bach-fugue-c-major', 'bach-air', 'bach-goldberg-aria',
    'bach-toccata-fugue-d-minor', 'bach-crab-canon', 'bach-jesu',
    'bach-sheep-may-safely-graze', 'bach-minuet-g', 'bach-st-matthew-chorale',
    'bach-brandenburg-1-1', 'bach-brandenburg-1-2', 'bach-brandenburg-2-1',
    'bach-brandenburg-2-2', 'bach-brandenburg-2-3', 'bach-brandenburg-5-3', 'bach-chaconne'
  ]) {
    assert.ok(ids.includes(id), id + ' is selectable');
    assert.equal(library[id].complete, true);
    assert.ok(library[id].source.full);
  }
  assert.match(library['bach-jesu'].source.label, /choir and keyboard arrangement/);
});

test('Brandenburg Concertos sound at concert pitch', () => {
  // The No. 2 trumpet in F sounds a fourth above written: the finale opens on F5-C6 (see
  // scripts/score-import/sources/bach-brandenburg/README.md). The No. 1 violino piccolo doubles Violin I in bar 1.
  const firstBar = (id, label) => {
    const st = library[id].staves.find((s) => s.label === label);
    return (st.notes || st.voices[0].notes).split('|')[0].replace(/@\S+/g, '').trim();
  };
  assert.match(firstBar('bach-brandenburg-2-3', 'Trumpet in F'), /^F5\/8 C6\/8/);
  assert.equal(firstBar('bach-brandenburg-1-1', 'Violino piccolo'), firstBar('bach-brandenburg-1-1', 'Violin I'));
});

test('isolated sixty-fourth notes and short rests use their own glyphs', () => {
  const m = model({ time: '1/4', staves: [{ notes: 'C5/64 r/64 r/32 r/16 r/8' }] });
  const out = engine.engrave(m, 320);
  assert.ok(out.height > 0 && !/NaN|undefined/.test(out.svg));
  for (const name of ['rest32', 'rest64', 'flag64Up', 'flag64Down']) {
    assert.ok(globalThis.MusicNotation.glyph(name, 0, 0, 10).includes('<path'));
  }
  assert.equal(m.staves[0].bars[0].events[1].base, 0.0625);
});

test('triple-dotted notes and rests retain their written timing and dots', () => {
  const score = { time: '4/4', staves: [{ notes: 'C5/2... r/16 | r/2... C5/16' }] };
  const model = engine.prepare(score); engine.analyse(model);
  assert.deepEqual(engine.playList(model).map(({ start, dur }) => [start, dur]), [[0, 3.75], [7.75, 0.25]]);
  const rendered = engine.engrave(model, 700);
  assert.ok(rendered.svg.includes('<circle'));
  assert.equal(model.staves[0].bars[0].events[0].dots, 3);
  assert.equal(model.staves[0].bars[1].events[0].dots, 3);
});

test('Chopin cadenza stays in printed bar 32 and the closing arpeggio holds', () => {
  const ids = require('../data/composer-workspaces.json').chopin.scores;
  assert.equal(ids.length, 23);
  assert.equal(new Set(ids).size, 23);
  assert.ok(ids.every(id => library[id].complete));
  const nocturne = engine.prepare(library['chopin-nocturne-9-2']); engine.analyse(nocturne);
  assert.equal(nocturne.count, 35); // pickup, 34 printed bars
  assert.equal(nocturne.staves[0].bars[engine.barIndexOf(nocturne, 32)].length, 24);
  const prelude = engine.prepare(library['chopin-prelude-1']); engine.analyse(prelude);
  const ending = engine.playList(prelude).filter(n => n.staff === 1 && n.start >= 32 - 1e-6);
  assert.deepEqual(ending.map(n => n.midi).sort((a,b) => a-b), [36, 43, 48, 52, 55]);
  for (const note of ending) assert.ok(Math.abs(note.start + note.dur - 34) < 1e-6);
});

test('128th notes retain five beams, flags, rests and exact playback timing', () => {
  const sc = { time: '1/16', staves: [{ notes: 'C5/128 D5/128 E5/128 F5/128 G5/128 A5/128 B5/128 C6/128 | @U C5/128 r/128 r/32 r/64 | @D C5/128 r/128 r/32 r/64' }] };
  const m = model(sc);
  assert.equal(m.staves[0].bars[0].events[0].dur, 1 / 32);
  const svg = engine.engrave(m, 900).svg;
  for (const glyph of ['flag128Up','flag128Down','rest128']) assert.ok(svg.includes(globalThis.MusicNotation.glyph(glyph, 0, 0, 1).match(/d="([^"]+)/)[1]));
  assert.ok((svg.match(/class="se-beam"/g) || []).length >= 5);
  assert.ok(!/NaN|undefined/.test(svg));
});

test('Beethoven collection preserves complete movements, Bagatelles and free-time bars', () => {
  const ids = require('../data/composer-workspaces.json').beethoven.scores;
  assert.equal(ids.length, 30);
  assert.equal(new Set(ids).size, 30);
  assert.equal(ids.filter(id => library[id].complete).length, 22);
  for (const id of ['beethoven-pathetique-1','beethoven-pathetique-2','beethoven-pathetique-3','beethoven-bagatelle-119-10','beethoven-bagatelle-119-11']) assert.ok(ids.includes(id));
  const bagatelle = model(library['beethoven-bagatelle-119-11']);
  const notes = engine.playList(bagatelle);
  // With the opening four-bar repeat, bar 8's chord starts at beat 46.
  for (const [pitch, end] of [[76,49],[79,49],[82,49.25]]) {
    const held = notes.find(n => n.midi === pitch && n.staff === 0 && Math.abs(n.start - 46) < 1e-6);
    assert.ok(held);
    assert.ok(Math.abs(held.start + held.dur - end) < 1e-6);
  }
  const tempest = model(library['beethoven-tempest-1']);
  assert.equal(tempest.staves[0].bars[96].length, 6);
});

test('after-grace ornaments can end before a rest and still sound', () => {
  const m = model({time:'4/4',staves:[{notes:'C5/2 g:D5/16 g:E5/16 r/2'}]});
  const notes = engine.playList(m);
  assert.deepEqual(notes.map(n=>n.midi),[72,74,76]);
  assert.ok(notes.filter(n=>n.grace).every(n=>n.start<2 && n.dur>0));
  const svg=engine.engrave(m,700).svg;
  assert.ok(!/NaN|undefined/.test(svg));
});

test('Mozart collection contains 22 selections with scoped variations and minuet return', () => {
  const ids=require('../data/composer-workspaces.json').mozart.scores;
  assert.equal(ids.length,22);assert.equal(new Set(ids).size,22);
  for(let i=1;i<=6;i++) assert.match(library['mozart-k331-variation-'+i].excerpt.of,/first movement/);
  const minuet=model(library['mozart-k331-menuetto']);
  assert.equal(minuet.perfTotal,744);
  assert.equal(minuet.order.at(-1),47);
  assert.equal(minuet.order.filter(i=>i===100).length,1);
  const allegro=model(library['mozart-sonata-k457-1']);
  assert.equal(allegro.perfTotal,1408);
  assert.ok(allegro.barMeta[73].repEnd && allegro.barMeta[74].repStart && allegro.barMeta[166].repEnd);
  const adagio=model(library['mozart-sonata-k457-2']);
  assert.ok(engine.playList(adagio).some(n=>n.grace));
  assert.match(library['mozart-fantasia-k397'].subtitle,/probably by August Eberhard Müller/);
});

test('a rest never sits on a note another voice holds at the same time', () => {
  // Schubert D. 899 No. 2, bass: quarter rest over a dotted-half in the second voice.
  const m = model({ time: '4/4', staves: [{ clef: 'bass', voices: [
    { notes: '@U r/4 Bb3/2 r/4' },
    { notes: '@D Eb3/2. s/4' }] }] });
  engine.engrave(m, 800, false);
  const rest = m.staves[0].bars[0].events.find((e) => e.kind === 'rest' && !e.hidden);
  assert.ok(rest.restStep - 3 > 5 + 1, 'rest is clear above the E♭3 head (step 5)');
  // A rest with nothing under it keeps its usual height.
  const solo = model({ time: '4/4', staves: [{ voices: [{ notes: '@U r/4 C5/4 C5/2' }, { notes: '@D C4/1' }] }] });
  engine.engrave(solo, 800, false);
  const r2 = solo.staves[0].bars[0].events.find((e) => e.kind === 'rest');
  assert.equal(r2.restStep, 7);
});

test('no rest in the library overlaps a note held by another voice', () => {
  const clashes = [];
  Object.entries(library).forEach(([id, score]) => {
    const m = model({ ...score });
    engine.engrave(m, 800, false);
    m.staves.forEach((st, si) => st.bars.forEach((bar, bi) => bar.events.forEach((r) => {
      if (r.kind !== 'rest' || r.hidden || r.whole) return;
      const hh = r.base >= 2 ? 1.5 : r.base >= 1 ? 3 : r.base >= 0.5 ? 2 : 3;
      bar.events.forEach((n) => {
        if (n.kind !== 'note' || n.grace || n.voice === r.voice) return;
        if (n.start >= r.start + r.dur - 1e-6 || n.start + n.dur <= r.start + 1e-6) return;
        if (n.lo - 1 <= r.restStep + hh && n.hi + 1 >= r.restStep - hh) clashes.push(`${id} staff ${si + 1} bar ${bi + 1}`);
      });
    })));
  });
  assert.deepEqual(clashes.slice(0, 10), []);
});

test('rests clear the stems and beams of other voices when a gap is close by', () => {
  // Quarter rest in voice 1 at beat 1 beside a beamed eighth run in voice 2 (stems down, beam low).
  const m = model({ time: '4/4', staves: [{ voices: [
    { notes: '@U r/4 G5/4 G5/2' },
    { notes: '@D C5/8 D5/8 E5/8 F5/8 G5/2' }] }] });
  engine.engrave(m, 800, false);
  const rest = m.staves[0].bars[0].events.find((e) => e.kind === 'rest' && !e.hidden);
  const hh = rest.restHalf;
  rest.clearOf.forEach((o) => assert.ok(o[0] > rest.restStep + hh || o[1] < rest.restStep - hh, `rest at ${rest.restStep} overlaps ${o}`));
});
