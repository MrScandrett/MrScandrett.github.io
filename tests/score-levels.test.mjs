// Grade levels: the beat to clap, the simple version, and listening questions that are always answerable and always right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../assets/js/music-notation.js';
import '../assets/js/score-engine.js';
import { LEVELS, pulseOf, clapAt, shapeOf, simpleOf, closeUp, followTune, questionsFor, bankFor, roundOf } from '../src/score-engine/levels.mjs';
import { phrasesOf, findMotifs } from '../src/score-engine/listening.mjs';
import { architectureOf, keysOf } from '../src/score-engine/architecture.mjs';
import { partsOf } from '../src/score-engine/parts.mjs';

const { ScoreEngine: E } = globalThis;
const { scores } = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url)));
const cache = new Map();
function load(id) {
  if (cache.has(id)) return cache.get(id);
  const m = E.prepare({ ...structuredClone(scores[id]), id }); E.analyse(m);
  const keys = keysOf(m), found = phrasesOf(m, undefined, keys && (b => keys.keys.find(k => k.to > b + 0.02) || null)), motifs = findMotifs(m), parts = partsOf(m, motifs);
  const tune = followTune(m, found, parts), out = { m, tune, parts, phrases: tune.phrases, motifs, map: architectureOf(m, found, keys) }; cache.set(id, out); return out;
}
const small = (time, bars, extra = {}) => { const m = E.prepare({ id: 'x', key: 0, keyName: 'C major', time, staves: [{ clef: 'treble', notes: bars }], ...extra }); E.analyse(m); return m; };
const ids = Object.keys(scores);

test('the beat to clap follows how the meter is felt', () => {
  const p = (num, den) => pulseOf({ num, den });
  assert.deepEqual(p(4, 4), { beat: 1, count: 4 }); assert.deepEqual(p(2, 2), { beat: 2, count: 2 }); assert.deepEqual(p(3, 8), { beat: 0.5, count: 3 });
  assert.deepEqual(p(6, 8), { beat: 1.5, count: 2 }); assert.deepEqual(p(12, 8), { beat: 1.5, count: 4 }); assert.deepEqual(p(6, 4), { beat: 3, count: 2 });
  for (const id of ids) load(id).m.barMeta.forEach(b => assert.ok(Number.isInteger(b.ts.num * 4 / b.ts.den / pulseOf(b.ts).beat), id));
});

test('a clap is measured from the nearest beat, and a pickup counts from the end of a bar', () => {
  const m = small('4/4', 'C5/4 D5/4 E5/4 F5/4 | G5/1');
  assert.deepEqual([clapAt(m, 2).n, clapAt(m, 4).bar, clapAt(m, 4).n], [2, 1, 0]);
  assert.ok(Math.abs(clapAt(m, 1.1).off - 0.1) < 1e-9); assert.ok(Math.abs(clapAt(m, 0.9).off + 0.1) < 1e-9);
  const { m: k } = load('chopin-prelude-7'); assert.ok(k.pickup); assert.equal(clapAt(k, 0).n, pulseOf(k.barMeta[0].ts).count - 1);
});

test('one bar up close names, counts and measures each note', () => {
  const m = small('4/4', 'C5/4 E5/8 F5/8 F4/2 | C5/1'), { line } = followTune(m, phrasesOf(m));
  assert.deepEqual(closeUp(m, line, 0).map(n => [n.name, n.value, n.count, n.step]), [['C', 'quarter note', '1', null], ['E', 'eighth note', '2', 'up a third'], ['F', 'eighth note', '2 &', 'up a second'], ['F', 'half note', '3', 'down an octave']]);
  const six = small('6/8', 'B4/8. C#5/16 B4/8 D5/4 D5/8 | A4/2.'), row = closeUp(six, followTune(six, phrasesOf(six)).line, 0);
  assert.deepEqual(row.map(n => n.count), ['1', '2 &', '3', '4', '6']);
});

test('the melody is followed where it is known, and called the top line where it is not', () => {
  const maria = load('schubert-ave-maria'); assert.equal(maria.phrases[0].word, 'top line'); assert.ok(maria.phrases[1].notes.every(n => n.staff === 0)); assert.equal(maria.phrases[1].word, 'melody');
  assert.ok(new Set(maria.phrases[0].notes.map(n => n.staff)).size === 1, 'the bass is not part of the tune when the right hand rests');
  assert.ok(load('bach-invention-8').phrases.every(f => f.word === 'top line'));
});

test('every simple version keeps real notes in real bars', () => {
  let made = 0;
  for (const id of ids) for (const f of load(id).phrases) {
    const { m } = load(id), s = simpleOf(m, f); if (!s) continue; made++;
    const x = E.prepare(s.score); E.analyse(x); const len = m.barMeta[s.first].ts.len;
    assert.equal(x.count, s.last - s.first + 1, id); x.staves[0].bars.forEach(b => assert.ok(Math.abs(b.length - len) < 0.01, id + ' phrase ' + f.n));
    s.notes.forEach(n => assert.ok(f.notes.some(o => o.midi === n.n.midi && o.t <= n.t + 0.03 && o.end > n.t), id));
    const sounding = x.staves[0].bars.flatMap(b => b.events).filter(e => e.kind === 'note'); assert.deepEqual(sounding.map(e => e.pitches[0].midi), s.notes.map(n => n.n.midi), id);
  }
  assert.ok(made > 1500, String(made));
});

test('the shape of a tune stays inside its frame', () => {
  for (const id of ids) for (const f of load(id).phrases) shapeOf(f).forEach(n => assert.ok(n.x >= -0.01 && n.x + n.w <= 1.01 && n.y >= 0 && n.y <= 1, id));
});

test('every question in the library has one right answer, distinct choices and playable clips', () => {
  for (const id of ids) {
    const d = load(id);
    for (const { id: level } of LEVELS) for (const q of bankFor(d.m, d, level)) {
      const at = id + ' ' + level + ': ' + q.ask; assert.equal(q.options.filter(o => o === q.right).length, 1, at); assert.equal(new Set(q.options).size, q.options.length, at); assert.ok(q.options.length >= 2, at);
      assert.doesNotMatch([q.ask, q.why, ...q.options].join(' '), /undefined|null|NaN/, at); assert.ok(q.bar >= 0 && q.bar < d.m.count, at);
      q.clips.forEach(c => { assert.ok(c.to > c.from && c.from > -0.03 && c.to <= d.m.total + 0.03, at); if (c.notes) assert.ok(c.notes.length, at); });
    }
  }
});

test('answers agree with the notes, worked out another way', () => {
  const NUM = { Second: 1, Third: 2, Fourth: 3, Fifth: 4, Sixth: 5, Seventh: 6, Octave: 7 }, VALUE = { 'Whole note': 4, 'Dotted half note': 3, 'Half note': 2, 'Dotted quarter note': 1.5, 'Quarter note': 1, 'Dotted eighth note': 0.75, 'Eighth note': 0.5, 'Sixteenth note': 0.25 };
  for (const id of ids) {
    const d = load(id);
    for (const { id: level } of LEVELS) for (const q of questionsFor(d.m, d, level)) {
      const n = q.clips[0]?.notes, at = id + ': ' + q.ask;
      if (q.kind === 'ends') assert.equal(q.right, n[n.length - 1].midi > n[0].midi ? 'Higher' : 'Lower', at);
      if (q.kind === 'highest') { const top = Math.max(...n.map(x => x.midi)); assert.ok(n.some(x => x.midi === top && 'CDEFGAB'[x.p.l] === q.right[0]), at); }
      if (q.kind === 'step') assert.equal(q.right, ['The same note', 'A step'][Math.abs(n[1].d - n[0].d)] || 'A skip', at);
      if (q.kind === 'interval') assert.equal(NUM[q.right], Math.abs(n[1].d - n[0].d), at);
      if (q.kind === 'value') assert.ok(VALUE[q.right], at);
      if (q.kind === 'idea' && level === 'g68') { const [a, b] = q.clips.map(c => c.notes); assert.equal(q.right, b[0].midi > a[0].midi ? 'It is higher' : 'It is lower', at); }
      if (q.kind === 'same' && q.right === 'The same') { const [a, b] = q.clips.map(c => c.notes); assert.deepEqual(b.map(x => x.midi), a.map(x => x.midi), at); }
    }
  }
});

test('known pieces give the answers a teacher would', () => {
  const ask = (id, level, kind) => { const d = load(id); return questionsFor(d.m, d, level).filter(q => q.kind === kind); };
  assert.equal(ask('vivaldi-spring-1', 'g68', 'key')[0].right, 'E major'); assert.equal(ask('beethoven-pathetique-2', 'g68', 'key')[0].right, 'A♭ major');
  assert.equal(ask('beethoven-pathetique-2', 'k2', 'count')[0].right, '1, 2'); assert.equal(ask('mozart-k331-theme', 'k2', 'count').length, 0);
  assert.ok(ask('vivaldi-spring-1', 'g912', 'key').some(q => q.right === 'C♯ minor')); assert.ok(ask('vivaldi-spring-1', 'g912', 'part').some(q => q.right === 'Solo violin'));
});

test('a round mixes kinds, repeats for the same seed and never repeats a question', () => {
  const d = load('vivaldi-spring-1');
  for (const { id: level } of LEVELS) {
    const all = bankFor(d.m, d, level), a = roundOf(all, 7), b = roundOf(all, 7);
    assert.equal(a.length, 5); assert.deepEqual(a.map(q => [q.ask, q.options]), b.map(q => [q.ask, q.options])); assert.ok(new Set(a.map(q => q.kind)).size >= 3);
    for (let s = 0; s < 30; s++) { const r = roundOf(all, s); assert.equal(new Set(r.map(q => q.ask + q.clips.map(c => c.from))).size, 5); r.forEach(q => { assert.ok(q.options.includes(q.right)); assert.ok(q.options.length <= 4); }); }
  }
});
