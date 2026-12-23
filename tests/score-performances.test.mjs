// Real recordings beside the computer: finding the bars in a recording, moving between the two, and saying only what the timing shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../assets/js/music-notation.js';
import '../assets/js/score-engine.js';
import { barsOf, orderText, placesOf, ownPlaces, paceOf, stretchFor, summaryOf, compareTiming, minutes } from '../src/score-engine/performances.mjs';
import { barIndexOf } from '../src/score-engine/model.mjs';
import { align, orders, timeline, RATE } from '../scripts/score-import/align-core.mjs';

const { scores } = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url))), E = globalThis.ScoreEngine;
const load = id => { const m = E.prepare({ ...structuredClone(scores[id]), id }); E.analyse(m); return m; };
const make = (notes, more = {}) => { const m = E.prepare({ id: 'x', key: 0, tempo: 60, time: '4/4', staves: [{ notes }], ...more }); E.analyse(m); return m; };
const eight = () => make(Array(8).fill('C4/4 D4/4 E4/4 F4/4').join(' | '));
const measured = (m, places, stretch = 2) => { const pace = paceOf(m, places, stretch); return { places, pace, summary: summaryOf(m, places, pace) }; };

// A performance made from the notes, with a speed that wanders by a known amount.
function perform(model, order) {
  const line = timeline(model, order), truth = [1.3]; let seed = 7, r = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 1; i < line.bars.length; i++) { r = Math.min(1.35, Math.max(0.7, r * (1 + (rnd() - 0.5) * 0.3))); truth.push(truth[i - 1] + (line.bars[i] - line.bars[i - 1]) * r); }
  const map = t => { const i = Math.min(truth.length - 2, line.bars.findLastIndex(b => b <= t + 1e-6)); return truth[i] + (t - line.bars[i]) / (line.bars[i + 1] - line.bars[i]) * (truth[i + 1] - truth[i]); };
  const x = new Float32Array(Math.ceil((truth.at(-1) + 2.5) * RATE)).map(() => (rnd() - 0.5) * 0.02);
  for (const n of line.notes) { const a = Math.round(map(n.at) * RATE), b = Math.round(map(n.at + n.dur) * RATE), f = 440 * 2 ** ((n.midi - 68.7) / 12); for (let h = 1; h < 5 && f * h < 5000; h++) for (let i = a; i < b && i < x.length; i++) x[i] += 0.1 / h * Math.min(1, (i - a) / 60, (b - i) / 200) * Math.exp((a - i) / RATE * 1.5) * Math.sin(2 * Math.PI * f * h / RATE * (i - a)); }
  return { x, truth };
}

test('bar lines are found to within a few hundredths of a second, sharp tuning and silence included', () => {
  const m = load('chopin-nocturne-9-2'), { x, truth } = perform(m), got = align(m, x), off = got.bars.slice(0, -1).map((t, i) => Math.abs(t - truth[i])).sort((a, b) => a - b);
  assert.deepEqual(got.order, m.order); assert.ok(off[off.length >> 1] < 0.03, 'middle ' + off[off.length >> 1]); assert.ok(off[Math.floor(off.length * 0.9)] < 0.1);
});

test('it hears which repeats were left out', () => {
  const m = load('bach-air'), without = orders(m).find(o => o.length === 24 && o.filter(b => b === 0).length === 2), { x } = perform(m, without);
  assert.deepEqual(align(m, x).order, without); assert.equal(orders(m).length, 4);
});

test('it hears a recording that stops at the end of a section', () => {
  const m = load('chopin-waltz-64-1'), part = m.order.slice(0, m.order.indexOf(barIndexOf(m, 70))), { x } = perform(m, part), got = align(m, x);
  assert.deepEqual(got.order, part);
  assert.match(compareTiming(m, measured(m, ownPlaces(m), 8), measured(m, placesOf(m, { order: orderText(part), bars: got.bars }), 8), 'The recording', (a, b) => 'bar ' + (a + 1)).join(' '), /stops after bar \d+, before the end/);
});

test('an order of bars is saved short and read back', () => { for (const o of [[0, 1, 2, 0, 1, 3], [4], [0, 0, 1]]) assert.deepEqual(barsOf(orderText(o)), o); assert.equal(orderText([0, 1, 2, 0, 1, 3]), '0-2 0-1 3'); });

test('a place in the recording and a place in the score agree both ways, on the right time through', () => {
  const m = eight(), p = placesOf(m, { order: '0-3 0-7', bars: Array.from({ length: 13 }, (_, i) => 2 + i * 5) });
  assert.equal(p.beatAt(2), 0); assert.equal(p.beatAt(9.5), 6); assert.equal(p.timeAt(6, 0), 9.5); assert.equal(p.timeAt(6, 30), 29.5); assert.equal(p.beatAt(29.5), 6); assert.equal(p.timeAt(20, 0), 47);
  assert.equal(p.beatAt(0), 0, 'before the music'); assert.ok(p.beatAt(999) < 32);
  const cut = placesOf(m, { order: '0-2 5-7', bars: [0, 4, 8, 12, 16, 20, 24] }); assert.equal(cut.timeAt(14), 12, 'a bar left out goes on to the next one played');
});

test('pace is counted in beats a minute, and an unsure bar line is never used', () => {
  const m = eight(), even = placesOf(m, { order: '0-7', bars: [0, 4, 8, 12, 16, 18, 20, 22, 24] }); assert.deepEqual(paceOf(m, even, 2).map(p => Math.round(p.bpm)), [60, 60, 120, 120]);
  const odd = placesOf(m, { order: '0-7', bars: [0, 4, 11, 12, 16, 20, 24, 28, 32], unsure: [2] }); paceOf(m, odd, 3).forEach(p => assert.ok(Math.abs(p.bpm - 60) < 1, String(p.bpm)));
  assert.equal(minutes(185.2), '3:05');
});

test('what is said matches the timing', () => {
  const m = eight(), own = measured(m, ownPlaces(m, true)), say = bars => compareTiming(m, own, measured(m, placesOf(m, { order: '0-7', bars })), 'The recording', (a, b) => a + '-' + b).join(' ');
  assert.match(say(Array.from({ length: 9 }, (_, i) => i * 4)), /nearly the same speed.*steady/); assert.match(say(Array.from({ length: 9 }, (_, i) => i * 3)), /faster.*80 beats a minute against 60/);
  assert.match(say([0, 3, 6, 11, 16, 20, 24, 28, 32]), /fastest in 0-1 and slowest in 2-3/);
});

test('every saved recording fits its score, keeps its credit, and moves forward', () => {
  let n = 0;
  for (const id of Object.keys(scores)) for (const r of scores[id].recordings || []) {
    n++; const m = load(id), p = placesOf(m, r), own = ownPlaces(m), s = Math.max(stretchFor(m, p), stretchFor(m, own)), a = measured(m, own, s), b = measured(m, p, s); assert.ok(r.credit && /^https:\/\/commons\.wikimedia\.org\//.test(r.source) && r.by, id);
    assert.ok(b.pace.length > 2 && b.pace.every(x => x.bpm > a.summary.bpm / 3 && x.bpm < a.summary.bpm * 3), id); assert.doesNotMatch(compareTiming(m, a, b, 'It', (x, y) => x + '-' + y).join(), /NaN|undefined|Infinity/);
    for (let t = r.bars[0]; t < p.end; t += 1.7) assert.ok(Math.abs(p.timeAt(p.beatAt(t), t) - t) < 0.02, id + ' ' + t);
  }
  assert.ok(n >= 2);
});
