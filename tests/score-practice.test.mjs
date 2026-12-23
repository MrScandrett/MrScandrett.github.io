// The practice coach: count-ins that land on the beat, speed steps, hard passages found in the notes, and held passages that come due.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import '../assets/js/music-notation.js';
import '../assets/js/score-engine.js';
import { countInAt, pulsesOf } from '../src/score-engine/pulse.mjs';
import { hardSpots, startSpeed, createRun, hold, clean, statusOf, markedSpots, nameOf } from '../src/score-engine/practice.mjs';

const source = readFileSync(new URL('../assets/js/score-engine.js', import.meta.url), 'utf8');
const { scores } = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url))), E = globalThis.ScoreEngine;
const load = id => { const m = E.prepare({ ...structuredClone(scores[id]), id }); E.analyse(m); return m; };
const small = (time, notes, more = {}) => { const m = E.prepare({ id: 'x', key: 0, tempo: 60, time, staves: [{ notes }], ...more }); E.analyse(m); return m; };

function player(score) {
  const notes = [], ticks = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }); let context;
  class AudioContext {
    constructor() { this.currentTime = 0; context = this; }
    createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
    createDynamicsCompressor() { return { threshold: {}, ratio: {}, connect() {} }; }
    createOscillator() { const o = { frequency: {}, connect() {}, disconnect() {}, start(t) { ticks.push({ t: +t.toFixed(4), strong: o.frequency.value > 1500 }); }, stop(t) { if (t === undefined) o.cut = true; } }; return o; }
  }
  const box = vm.createContext({ MusicNotation: globalThis.MusicNotation, AudioContext, MusicSynth: { startVoice(c, out, i, midi, v, time) { const n = { midi, t: time, time, release() {}, kill() {} }; notes.push(n); return n; } }, setInterval: () => 1, clearInterval() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {} });
  vm.runInContext(source, box);
  const m = box.ScoreEngine.prepare({ id: 'test', tempo: 60, time: '4/4', ...score }); box.ScoreEngine.analyse(m);
  const p = new box.ScoreEngine.Player(null, m); p.ui = { light() {}, cursor() {}, update() {} };
  return { p, m, notes, ticks, run(to) { for (let t = context?.currentTime || 0; t <= to; t += 0.05) { context.currentTime = t; p.schedule(); } }, at: t => { context.currentTime = t; } };
}
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.002, (m || '') + ' ' + a + ' ≠ ' + b);

test('a count-in is a whole bar, two in short meters, and carries on into a pickup', () => {
  const n = (time, notes, at, spb = 1) => countInAt(small(time, notes), at, spb).map(x => x.n).join(' ');
  assert.equal(n('4/4', 'C4/1 | D4/1', 0), '1 2 3 4'); assert.equal(n('4/4', 'C4/1 | D4/1', 4), '1 2 3 4'); assert.equal(n('3/4', 'C4/2. | D4/2.', 0), '1 2 3'); assert.equal(n('2/4', 'C4/2 | D4/2', 0), '1 2 1 2');
  assert.equal(n('6/8', 'C4/2. | D4/2.', 0), '1 2 1 2'); assert.equal(n('4/4', 'C4/2 D4/2 | E4/1', 2), '1 2 3 4 1 2');
  const pickup = load('chopin-prelude-7'), late = countInAt(pickup, 0, 0.6); assert.equal(late.map(x => x.n).join(' '), '1 2 3 1 2'); near(late.at(-1).before, 1);
  assert.equal(n('3/8', 'C4/4. | D4/4.', 0, 0.3), '1 2 3 4', 'a bar too quick to count in eighths is counted a bar at a time');
});

test('every beat of every score is a beat of its bar', () => {
  for (const id of Object.keys(scores)) { const m = load(id), p = pulsesOf(m); assert.ok(p.length >= m.order.length, id); p.forEach((x, i) => { if (i) assert.ok(x.at > p[i - 1].at, id); }); assert.ok(p.at(-1).at < m.perfTotal, id); if (!m.pickup) assert.ok(p[0].at === 0 && p[0].strong, id); }
});

test('the first note falls exactly one beat after the last count', () => {
  const x = player({ staves: [{ notes: 'C4/4 D4/4 E4/4 F4/4' }] }); x.p.countIn = true; x.p.rate = 0.5; x.p.play(undefined, true); x.run(12);
  assert.deepEqual(x.ticks.map(t => t.strong), [true, false, false, false]); x.ticks.forEach((t, i) => near(t.t, 0.08 + i * 2)); near(x.notes[0].t, 8.08); near(x.notes[1].t, 10.08);
});

test('while counting, the cursor waits and the number is known; seeking does not count again', () => {
  const x = player({ staves: [{ notes: 'C4/4 D4/4 E4/4 F4/4 | G4/1' }] }); x.p.countIn = true; x.p.play(undefined, true); x.at(2.2);
  assert.equal(x.p.counting().n, 3); assert.equal(x.p.heardBeat(), 0); x.at(4.2); assert.equal(x.p.counting(), null); assert.ok(x.p.heardBeat() > 0);
  x.p.seek(4); assert.equal(x.p.counts, null);
});

test('the click follows the beat, repeats of a loop included', () => {
  const x = player({ staves: [{ notes: 'C4/1 | D4/1' }] }); x.p.click = true; x.p.loop = true; x.p.range = { from: 0, to: 4 }; x.p.play(); x.run(7.8);
  x.ticks.slice(0, 8).forEach((t, i) => { near(t.t, 0.08 + i); assert.equal(t.strong, i % 4 === 0); });
});

test('between passes there is a count, and the new speed starts with it', () => {
  const x = player({ staves: [{ notes: 'C4/4 D4/4 E4/4 F4/4 | G4/1' }] }); let seams = 0;
  x.p.loop = true; x.p.range = { from: 0, to: 4 }; x.p.breath = true; x.p.onSeam = () => { seams++; x.p.rate = 2; }; x.p.play(); x.run(10);
  assert.equal(seams, 2); const first = x.notes.filter(n => n.midi === 60).map(n => n.t); near(first[0], 0.08); near(first[1], 4.08 + 2, 'four counts at double speed'); near(first[2], first[1] + 2 + 2);
  assert.deepEqual(x.ticks.slice(0, 4).map(t => t.t), [4.08, 4.58, 5.08, 5.58]);
  const y = player({ staves: [{ notes: 'C4/4 D4/4 E4/4 F4/4 | G4/1' }] }); y.p.loop = true; y.p.range = { from: 0, to: 4 }; y.p.breath = true; y.p.play(); y.run(5); assert.equal(y.p.heardBeat(), 0, 'the cursor waits at the start, not in the next bar');
});

test('grace notes wait for the count too', () => {
  const x = player({ staves: [{ notes: 'g:B4 C5/4 D5/4 E5/4 F5/4 | G5/1' }] }); const lead = x.p.notes.find(n => n.grace); assert.ok(lead);
  x.p.loop = true; x.p.range = { from: 0, to: 4 }; x.p.breath = true; x.p.play(); x.run(9); const c = x.notes.filter(n => n.midi === 72).map(n => n.t), b = x.notes.filter(n => n.midi === 71).map(n => n.t); assert.equal(b.length, c.length); b.forEach((t, i) => assert.ok(c[i] - t < 0.5 && c[i] > t));
});

test('speed climbs on clean passes, drops after two misses, and stops at the goal', () => {
  const r = createRun({ start: 80, goal: 100 }); assert.equal(r.good(), 'same'); assert.equal(r.good(), 'up'); assert.equal(r.percent, 90); assert.equal(r.held, 80);
  r.good(); r.miss(); assert.equal(r.clean, 0); assert.equal(r.miss(), 'down'); assert.equal(r.percent, 80); r.good(); r.good(); r.good(); r.good(); assert.equal(r.percent, 100); r.good(); assert.equal(r.good(), 'done'); assert.equal(r.held, 100);
  const a = createRun({ start: 90, how: 'auto', need: 2 }); a.pass(); assert.equal(a.pass(), 'up'); a.pass(); a.pass(); a.pass(); a.pass(); assert.deepEqual([a.percent, a.held, a.done], [100, 0, false], 'speeding up alone never counts as holding it');
  const low = createRun({ start: 40 }); low.miss(); assert.equal(low.miss(), 'same'); assert.equal(low.percent, 40);
  assert.deepEqual([startSpeed(12), startSpeed(8), startSpeed(3), startSpeed(0)], [40, 50, 70, 60]);
});

test('a held passage comes due after longer and longer gaps, and bad storage is ignored', () => {
  let e = hold(undefined, 100, '2026-12-01'); assert.equal(statusOf(e, '2026-12-01').kind, 'done'); assert.equal(statusOf(e, '2026-12-02').kind, 'due');
  assert.equal(hold(e, 100, '2026-12-01').days, 1, 'twice in a day is one day'); e = hold(e, 90, '2026-12-02'); assert.deepEqual(e, { best: 100, days: 2, at: '2026-12-02' });
  assert.equal(statusOf(e, '2026-12-04').kind, 'done'); assert.equal(statusOf(e, '2026-12-05').kind, 'due'); assert.equal(statusOf({ best: 70, days: 1, at: '2026-12-01' }, '2027-01-01').kind, 'part');
  for (const bad of [null, {}, { best: 'x', days: 1, at: '2026-12-01' }, { best: 100, days: 1, at: '<b>' }]) assert.equal(clean(bad), null);
  assert.deepEqual(markedSpots({ 3: { highlight: true }, 4: { checkpoint: true }, 9: { note: 'x' }, 12: { highlight: true }, 99: { highlight: true } }, 20), [{ from: 3, to: 4 }, { from: 12, to: 12 }]);
});

test('passages found in the library are short, separate, and each has a measured reason', () => {
  let found = 0;
  for (const id of Object.keys(scores)) {
    const m = load(id), s = hardSpots(m, () => true); found += s.length; assert.ok(s.length <= 4);
    s.forEach((x, i) => { assert.ok(x.to - x.from < 4 && x.to < m.count && x.why.length, id); if (i) assert.ok(x.from > s[i - 1].to, id); assert.doesNotMatch(x.why.join() + nameOf(m, x.from, x.to), /undefined|NaN/, id); });
  }
  assert.ok(found > 400);
});

test('known passages: the fast run in the Nocturne, and only the chosen part is measured', () => {
  const m = load('chopin-nocturne-9-2'); assert.ok(hardSpots(m, () => true).some(s => nameOf(m, s.from, s.to) === 'Bar 24'));
  const left = hardSpots(m, ev => ev.staff === 1); assert.ok(left.every(s => !s.why.some(w => /12 a second/.test(w))));
  const quiet = small('4/4', Array(8).fill('C4/4 D4/4 E4/4 F4/4').join(' | ')); assert.deepEqual(hardSpots(quiet, () => true), [], 'nothing stands out in an even piece');
});
