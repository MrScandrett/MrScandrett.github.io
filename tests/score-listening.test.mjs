// Guided listening: the phrases and recurring ideas found in a score, checked against pieces whose answers are known.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { findMotifs, phrasesOf, noteName, homeNote } from '../src/score-engine/listening.mjs';
const require = createRequire(import.meta.url);
require('../assets/js/music-notation.js');
require('../assets/js/score-engine.js');
const E = globalThis.ScoreEngine, scores = require('../data/score-library.json').scores;
const load = id => { const m = E.prepare({ ...scores[id], id }); E.analyse(m); return m; };
const small = (notes, more = {}) => { const m = E.prepare({ id: 'listen', key: 0, keyName: 'C major', time: '4/4', staves: [{ clef: 'treble', notes }], ...more }); E.analyse(m); return m; };
const tune = m => m.places[0].notes.map(n => noteName(n.p)).join(' ');

test("Beethoven's Fifth: the idea found is the four notes, not a chain of them", () => {
  const [a] = findMotifs(load('beethoven-symphony-5-1'));
  assert.equal(tune(a), 'G G G E♭');
  assert.ok(a.places.length > 100);
});

test('Bach: the subject of Invention 1 is found with its mirror image, and the fugue subject in every register', () => {
  const [a] = findMotifs(load('bach-invention-1'));
  assert.equal(tune(a), 'C D E F D E C');
  assert.ok(a.places.some(p => /upside down/.test(p.change)));
  assert.ok(findMotifs(load('bach-fugue-c-major')).some(m => m.places.length >= 18));
});

test("Pachelbel: the ground bass comes back 28 times", () => {
  const ground = findMotifs(load('pachelbel-canon')).find(m => m.places[0].staff === 3);
  assert.match(tune(ground), /^D A B F♯ G D G A/);
  assert.equal(ground.places.length, 28);
});

test('a scale or a rocking accompaniment alone is not called an idea, and three plain hearings are needed', () => {
  assert.deepEqual(findMotifs(small('C4/4 E4/4 A4/4 D5/4 | B4/2 F4/2')), []);
  const twice = small('C4/4. E4/8 D4/4 G4/4 | r/1 | C4/4. E4/8 D4/4 G4/4 | r/1');
  assert.deepEqual(findMotifs(twice), []);
});

test('how a hearing differs is measured: higher, upside down, twice as slow', () => {
  const m = small('C4/8. D4/16 E4/8 C4/8 r/2 | F4/8. G4/16 A4/8 F4/8 r/2 | C4/8. D4/16 E4/8 C4/8 r/2 | C5/8. B4/16 A4/8 C5/8 r/2 | C4/4. D4/8 E4/4 C4/4 | r/1');
  const changes = findMotifs(m)[0].places.map(p => p.change);
  assert.equal(changes[0], 'first'); assert.equal(changes[1], 'higher'); assert.equal(changes[2], 'the same notes');
  assert.match(changes[3], /upside down/); assert.match(changes[4], /twice as slow/);
});

test('Minuet in G: eight phrases of four bars, returns recognised, question and answer endings', () => {
  const p = phrasesOf(load('bach-minuet-g'));
  assert.deepEqual(p.map(f => f.label), ['Bars 1–4', 'Bars 5–8', 'Bars 9–12', 'Bars 13–16', 'Bars 17–20', 'Bars 21–24', 'Bars 25–28', 'Bars 29–32']);
  assert.equal(p[2].like, 1); assert.equal(p[3].like, 2);
  assert.match(p[1].says.join(' '), /away from home/); assert.match(p[3].says.join(' '), /comes home to G/);
});

test('a phrase with no match is left unlabelled, never called new', () => {
  const p = phrasesOf(load('chopin-nocturne-9-2'));   // bars 9-12 decorate bars 1-4 too richly to match by rule
  assert.ok(p.length >= 9);
  p.forEach(f => assert.doesNotMatch(f.says.join(' '), /new|different/i));
});

test('the home note is read only from a plain key name', () => {
  assert.equal(homeNote({ score: { keyName: 'E-flat major' } }).name, 'E♭');
  assert.equal(homeNote({ score: { keyName: 'C♯ minor' } }).midi, 1);
  assert.equal(homeNote({ score: { keyName: 'whole tone' } }), null);
});

test('every score: phrases tile the piece, ideas point at real notes, and the words are clean', () => {
  for (const id in scores) {
    const m = load(id), p = phrasesOf(m), events = new Set(m.staves.flatMap(s => s.bars.flatMap(b => b.events.map(e => e))));
    p.forEach((f, i) => {
      assert.ok(f.to > f.from && (!i || Math.abs(f.from - p[i - 1].to) < 0.03), id + ' ' + f.label);
      if (f.like) assert.ok(f.like < f.n, id);
      assert.doesNotMatch(f.label + f.says.join(' '), /undefined|NaN|null/, id);
    });
    findMotifs(m).forEach(x => {
      assert.ok(x.places.length >= 3, id);
      x.places.forEach(q => { assert.ok(q.end > q.t && q.notes.every(n => n.events.every(e => events.has(e))), id); assert.doesNotMatch(q.change, /undefined|NaN/); });
    });
  }
});

test('an idea is always described from the first time it is heard', () => {
  Object.keys(scores).forEach(id => findMotifs(load(id)).forEach(x => assert.equal(x.places[0].change, 'first', id + ' ' + x.name)));
});
