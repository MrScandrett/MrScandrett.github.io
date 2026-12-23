// The map of the piece: keys, chords, cadences and form, checked against music whose analysis is known and against
// the keys named in the library's own hand-written section names and guides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { architectureOf, compare, formOf, keysOf, stepsFrom, wholeOf } from '../src/score-engine/architecture.mjs';
import { phrasesOf } from '../src/score-engine/listening.mjs';
const require = createRequire(import.meta.url);
require('../assets/js/music-notation.js');
require('../assets/js/score-engine.js');
const E = globalThis.ScoreEngine, scores = require('../data/score-library.json').scores;
const load = id => { const m = E.prepare({ ...scores[id], id }); E.analyse(m); return m; };
const map = id => { const model = load(id); return { model, ...architectureOf(model, phrasesOf(model)) }; };
const no = (m, b) => E.barNumber(m, b);

test("Bach's Prelude in C: the harmony students are taught, bar by bar", () => {
  const { model, chords } = map('bach-prelude-c-major');
  const at = bar => chords.find(c => c.from <= model.barStart[bar - 1] + 0.05 && c.to > model.barStart[bar - 1] + 0.05).name;
  const known = 'C Dm7 G C Am D7 G Cmaj7 Am7 D G C♯°7 Dm B°7 C Fmaj7 Dm7 G C C7 F F♯°7 B°7 G7'.split(' ');
  assert.deepEqual(known.map((_, i) => at(i + 1)), known);
});

test('Minuet in G: home, the turn to D major, and home again, with full closes on G', () => {
  const { model, keys, cadences } = map('bach-minuet-g');
  assert.deepEqual(keys.map(k => k.name), ['G major', 'D major', 'G major']);
  assert.ok(no(model, keys[1].bar) >= 17 && no(model, keys[1].lastBar) <= 24);
  assert.equal(stepsFrom(keys[1], keys[0]), 1);
  const last = cadences.at(-1); assert.equal(last.kind, 'full'); assert.equal(no(model, last.bar), 32);
});

test('Roman numerals: a dominant of the dominant, and minor keys', () => {
  const m = E.prepare({ id: 'x', key: 0, keyName: 'C major', time: '4/4', staves: [{ clef: 'treble', notes: '(E4 G4 C5)/1 | (F4 A4 C5)/1 | (F♯4 A4 C5)/1 | (F4 G4 B4)/1 | (E4 G4 C5)/1'.replace('F♯', 'F#') }, { clef: 'bass', notes: 'C3/1 | F3/1 | D3/1 | G2/1 | C3/1' }] });
  E.analyse(m); assert.deepEqual(architectureOf(m).chords.map(c => c.roman), ['I', 'IV', 'V7/V', 'V7', 'I']);
  const minor = map('chopin-prelude-20').chords.slice(0, 4).map(c => c.name + ' ' + c.roman);
  assert.deepEqual(minor, ['Cm i', 'Fm7 iv7', 'G7 V7', 'Cm i']);
});

test('Beethoven: Für Elise is a rondo with its first episode in F; its refrains come back whole', () => {
  const { form, sections } = map('beethoven-fur-elise');
  assert.equal(form.name, 'Rondo'); assert.equal(sections[1].key.name, 'F major');
  assert.equal(sections[2].like.n, 0); assert.equal(sections[2].like.bars, sections[2].like.of);
  assert.equal(sections[0].hue, sections[2].hue); assert.notEqual(sections[0].hue, sections[1].hue);
});

test('Mozart K. 545: the first theme returns in F, the second in C instead of G', () => {
  const s = map('mozart-sonata-facile').sections;
  assert.deepEqual(s.map(x => x.key.short), ['C', 'G', 'Am', 'F', 'C']);
  assert.equal(s[3].like.n, 0); assert.equal(s[3].like.shift, 5); assert.equal(s[4].like.n, 1);
});

test('variations are measured against the theme, in one score or across two', () => {
  const caprice = map('paganini-caprice-24'), v = caprice.sections.filter(s => s.theme);
  assert.equal(v.length, 11); assert.ok(v.filter(s => s.theme.bars).length >= 8);
  const whole = id => { const m = load(id); return wholeOf(m, architectureOf(m)); }, theme = whole('mozart-k331-theme');
  const third = compare(theme, whole('mozart-k331-variation-3')).facts.join(' ');
  assert.match(third, /chords still fit/); assert.match(third, /major to minor/);
  assert.doesNotMatch(compare(theme, whole('chopin-prelude-20')).facts.join(' '), /chords still fit/, 'an unrelated piece must not match');
  Object.entries(scores).forEach(([id, s]) => { if (s.variationOf) assert.ok(scores[s.variationOf], id + ' names a theme that is not in the library'); });
});

test('a form is named only where the printed letters settle it', () => {
  const name = letters => formOf(letters.split(' ').map(l => ({ label: l, base: l })))?.name ?? null;
  assert.equal(name('A B A'), 'Three-part form (A B A)'); assert.equal(name('A B A C A'), 'Rondo');
  assert.equal(name('1 2 3'), null); assert.equal(name('A B C D'), null);
  assert.equal(formOf([{ label: 'A', base: 'A' }, { label: 'B', base: 'B' }, { label: 'A', base: 'A' }], false).name, null, 'an excerpt has no form of its own');
});

test('a bare line is left open rather than given chords', () => {
  const { model, chords } = map('pachelbel-canon');                                  // the bass alone for two bars
  assert.ok(chords.filter(c => c.to <= model.barStart[2] + 0.01).every(c => c.name === null));
});

test('every score: complete, well-formed, and in keeping with the keys its guide names', () => {
  const word = /\b([A-G])[\s-]?(♭|♯|flat|sharp)?[\s-]?(major|minor)\b(?! (?:chord|triad|scale|seventh|third|sixth))/g, pcs = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let named = 0, agreed = 0;
  Object.keys(scores).forEach(id => {
    const { model, keys, chords, sections } = map(id), end = model.barStart[model.count - 1] + model.staves[0].bars[model.count - 1].length;
    [keys, chords].forEach(list => {
      assert.equal(list[0].from, 0, id); assert.ok(Math.abs(list.at(-1).to - end) < 0.03, id);
      list.forEach((x, i) => { assert.ok(x.to > x.from, id); if (i) assert.ok(Math.abs(x.from - list[i - 1].to) < 0.03, id); assert.doesNotMatch(x.name + ' ' + (x.roman ?? ''), /undefined|NaN|♯♯♯|♭♭♭| ♯♯| ♭♭/, id); if (list === keys) assert.ok(Math.abs(x.signature) <= 7, id + ' ' + x.name); });
    });
    sections.forEach((s, i) => {
      const said = [...s.name.matchAll(word)].map(f => [(pcs[f[1]] + (/♭|flat/.test(f[2] || '') ? 11 : /♯|sharp/.test(f[2] || '') ? 1 : 0)) % 12, f[3] === 'minor']);
      said.forEach(([pc, minor]) => { named++; if (keys.some(k => k.pc === pc && k.minor === minor && k.to > s.from && k.from < s.to)) agreed++; });
    });
  });
  assert.ok(named >= 80); assert.ok(agreed / named >= 0.93, agreed + ' of ' + named + ' named keys found');
});

test('phrases that rest in a new key say so', () => {
  const model = load('mozart-sonata-facile'), { keys } = keysOf(model), said = phrasesOf(model, undefined, t => keys.find(k => k.to > t + 0.02)).map(f => f.says.join(' '));
  assert.ok(said.some(s => /comes to rest in a new key, (G|D|A) /.test(s)));
});
