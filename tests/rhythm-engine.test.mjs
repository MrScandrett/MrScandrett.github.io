import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const E = createRequire(import.meta.url)('../assets/js/rhythm-engine.js');
const beat = (n, tracks, more = {}) => ({ meter: '2/4', splits: { hands: [n, n], feet: [n, n] }, tracks, ...more });
const close = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why || ''} ${a} should be ${b}`);

test('every split of every beat is a whole number of ticks and fills the beat', () => {
  for (const [meter, sizes] of Object.entries(E.METERS)) {
    const [top, bottom] = meter.split('/').map(Number);
    const L = E.layout({ meter, tracks: {} });
    assert.equal(L.ticks, top * E.PPQ * 4 / bottom, `${meter} is as long as it says`);
    sizes.forEach(size => E.SPLITS[size].forEach(n => {
      assert.ok(Number.isInteger(size * E.PPQ / 4 / n), `${n} in ${size}`);
      assert.ok(E.SPLIT_NAMES[size][n]);
    }));
  }
  assert.deepEqual(E.layout({ meter: '7/8', tracks: {} }).beats.map(b => b.t / 2520), [0, 2, 4], '7/8 is 2 + 2 + 3 eighths');
});

test('a pattern with no splits is sixteenths, exactly as before', () => {
  const L = E.layout({ tracks: { hat: 'x-x-x-x-x-x-x-x-', kick: 'x' } });
  assert.deepEqual([L.bars, L.cols.length, L.tracks.kick.length], [1, 16, 16]);
  assert.deepEqual(L.cols.map(c => c.t), Array.from({ length: 16 }, (_, k) => k * 1260));
  assert.equal(E.layout({ beats: 3, tracks: { hat: 'x'.repeat(24) } }).bars, 2);
});

test('three against two meets on the beat and nowhere else', () => {
  const p = { meter: '2/4', splits: { hands: [3, 3] }, tracks: { snare: 'xxxxxx', kick: 'x-x-x-x-' } };
  const at = lane => E.events(p).filter(e => e.lane === lane).map(e => e.at);
  at('snare').forEach((t, i) => close(t, i / 3));
  assert.deepEqual(at('kick'), [0, 0.5, 1, 1.5]);
  assert.equal(new Set([...at('snare'), ...at('kick')]).size, 8, 'ten notes, two shared');
  assert.equal(E.events(p).find(e => e.lane === 'kick').limb, 'F');
});

test('swing is exact, moves only straight notes, and never moves the beat', () => {
  const heard = (amount, unit, n = 4) => E.events(beat(n, { snare: 'x'.repeat(n) }, { swing: true, swingStrength: amount, swingUnit: unit })).map(e => e.at);
  heard(100, 'eighth').forEach((t, i) => close(t, [0, 1 / 3, 2 / 3, 5 / 6][i], '2:1'));
  heard(150, 'eighth').forEach((t, i) => close(t, [0, 0.375, 0.75, 0.875][i], '3:1'));
  heard(100, 'sixteenth').forEach((t, i) => close(t, [0, 1 / 3, 1 / 2, 5 / 6][i], 'sixteenths'));
  heard(0, 'eighth').forEach((t, i) => close(t, i / 4));
  for (const n of [3, 5, 6, 7]) heard(150, 'eighth', n).forEach((t, i) => close(t, i / n, 'tuplets stay put'));
  // A swung "&" is the third note of a triplet, so a shuffled kick lands with a triplet hand.
  const p = { meter: '2/4', splits: { hands: [3, 3] }, swing: true, tracks: { snare: '--x', kick: '--x' } };
  close(E.events(p)[0].at, E.events(p)[1].at);
  assert.equal(E.swingOf({ meter: '6/8', swing: true }), null, 'compound meters already have their lilt');
});

test('the playhead undoes the swing', () => {
  const p = { swing: true, swingStrength: 70, tracks: { hat: 'xxxxxxxxxxxxxxxx' } }, L = E.layout(p), s = E.swingOf(p);
  for (const c of L.cols) close(E.writtenTick(L, s, E.heardTick(L, s, 'hands', c.t)), c.t);
});

test('looping never drops or doubles a note, however the clock is sliced', () => {
  const p = { meter: '7/8', splits: { hands: [3, 4, 6] }, tracks: { snare: 'xxxxxxxxxxxxx', kick: 'x' } };
  const L = E.layout(p), ev = E.events(p, L), length = L.ticks / L.pulse;
  let from = -length, got = [];
  for (let i = 1; from < 5 * length; i++) { const to = Math.min(5 * length, from + 0.037 * (i % 7 + 0.3)); got.push(...E.between(ev, length, from, to)); from = to; }
  assert.equal(got.length, 6 * 14);
  got.forEach((g, i) => { if (i) assert.ok(g.at >= got[i - 1].at); });
  assert.deepEqual(E.clicks(L).map(c => c.at), [0, 1, 2]);
  assert.equal(length, 3.5);
});

test('feel is a few milliseconds, repeatable, and leaves the written time alone', () => {
  const ev = E.events({ tracks: { snare: 'x---x', kick: 'x' } }), before = JSON.stringify(ev);
  for (const feel of Object.keys(E.FEELS)) for (const e of ev) for (let loop = 0; loop < 40; loop++) {
    const n = E.nudge(feel, e, loop);
    assert.ok(Math.abs(n.ms) <= 15 && n.gain > 0.9 && n.gain < 1.1);
    assert.deepEqual(n, E.nudge(feel, e, loop));
  }
  assert.equal(JSON.stringify(ev), before);
  const human = Array.from({ length: 200 }, (_, i) => E.nudge('human', ev[0], i).ms);
  assert.ok(Math.abs(human.reduce((a, b) => a + b) / 200) < 1.2, 'no drift');
  assert.ok(new Set(human).size > 150);
});

test('notation uses the simplest correct spelling', () => {
  const s = (size, split, hits) => { const w = E.spell(size, split, hits); return [w.tuplet, w.pieces.map(p => (p.rest ? 'r' : 'n') + p.beams + (p.dot ? '.' : '')).join(' ')]; };
  assert.deepEqual(s(4, 4, [0, 3]), [0, 'n1. n2']);
  assert.deepEqual(s(4, 4, [3]), [0, 'r1 r2 n2']);
  assert.deepEqual(s(4, 3, [0, 1, 2]), [3, 'n1 n1 n1']);
  assert.deepEqual(s(4, 3, [0, 2]), [3, 'n0 n1'], 'a shuffle is a quarter and an eighth under a 3');
  assert.deepEqual(s(4, 3, [2]), [3, 'r0 n1']);
  assert.deepEqual(s(4, 3, [0]), [0, 'n0'], 'one note on the beat needs no bracket');
  assert.deepEqual(s(4, 6, [0, 2, 4]), [3, 'n1 n1 n1']);
  assert.deepEqual(s(4, 6, [0, 3]), [0, 'n1 n1']);
  assert.deepEqual(s(4, 7, [0, 5]), [7, 'n0 r2 n1']);
  assert.deepEqual(s(4, 8, [0, 1]), [0, 'n3 n1. r3']);
  assert.deepEqual(s(6, 6, [0, 2, 4]), [0, 'n1 n1 n1']);
  assert.deepEqual(s(6, 6, [0, 4]), [0, 'n0 n1']);
  assert.deepEqual(s(6, 6, [0]), [0, 'n0.']);
  assert.deepEqual(s(6, 2, [0, 1]), [2, 'n1 n1']);
  assert.deepEqual(s(6, 4, [0, 2]), [2, 'n1 n1']);
});

test('every spelling fills its beat and keeps every hit', () => {
  for (const size of [4, 6]) for (const split of E.SPLITS[size]) for (let mask = 1; mask < 1 << split; mask++) {
    const hits = [...Array(split).keys()].filter(k => mask >> k & 1), w = E.spell(size, split, hits);
    assert.equal(w.pieces.reduce((n, p) => n + p.cells, 0), w.split, `${size}/${split} ${hits}`);
    let at = 0;
    for (const p of w.pieces) { assert.equal(p.at, at); at += p.cells; assert.ok(p.beams >= 0); }
    assert.deepEqual(w.pieces.filter(p => !p.rest).map(p => p.at / w.split), hits.map(k => k / split));
  }
});

test('cutting a beat differently keeps the rhythm as close as it can', () => {
  const rock = { meter: '4/4', tracks: { hat: 'x-x-x-x-x-x-x-x-', snare: '----X-------x---', kick: 'x-------x-------' } };
  const all = E.setSplit(rock, ['hands', 'feet'], null, 3);
  assert.deepEqual(all.tracks, { hat: 'x-xx-xx-xx-x', snare: '---X-----x--', kick: 'x-----x-----' }, 'eighths become a shuffle');
  const one = E.setSplit(rock, ['hands'], 1, 3);
  assert.deepEqual(one.splits, { hands: [4, 3, 4, 4] });
  assert.equal(one.tracks.hat, 'x-x-x-xx-x-x-x-');
  assert.equal(one.tracks.kick, rock.tracks.kick);
  assert.deepEqual(E.setSplit(one, ['hands'], 1, 4).splits, {}, 'back to sixteenths stores nothing');
  assert.equal(E.setSplit({ meter: '2/4', tracks: { snare: 'g-gX----' } }, ['hands'], 0, 3).tracks.snare, 'g-X----', 'the louder of two hits wins');
  assert.deepEqual(E.setSplit({ meter: '7/8', tracks: {} }, ['hands'], null, 3).splits, { hands: [3, 3, 6] }, 'a dotted beat has no triplets');
});

test('changing the meter keeps the notes that still fit', () => {
  const p = { meter: '4/4', splits: { hands: [4, 3, 4, 4] }, tracks: { snare: 'x---xxxx---x---', kick: 'x-----------x---' } };
  const three = E.setMeter(p, '3/4');
  assert.deepEqual([three.tracks, three.splits], [{ snare: 'x---xxxx---', kick: 'x-----------' }, { hands: [4, 3, 4] }]);
  assert.deepEqual(E.setMeter({ meter: '4/4', tracks: { hat: 'x-x-x-x-x-x-x-x-' } }, '6/8').tracks, { hat: 'x-x-x-x-x-x-' });
});

test('hits are set by cell, and an empty lane is dropped', () => {
  const p = { meter: '2/4', splits: { hands: [3, 4] }, tracks: {} }, a = E.setHit(p, 'snare', 2, 'X');
  assert.equal(a.tracks.snare, '--X----');
  assert.deepEqual(E.setHit(a, 'snare', 2, '-').tracks, {});
  assert.deepEqual(p.tracks, {});
});

test('a sequencer gets quarter-note times with the swing in them', () => {
  const notes = E.toNotes({ meter: '6/8', tracks: { snare: '--x', kick: '------x' } });
  assert.deepEqual(notes.map(n => [n.lane, n.start, n.duration]), [['snare', 0.5, 0.25], ['kick', 1.5, 0.25]]);
  close(E.toNotes({ swing: true, tracks: { hat: '--x' } })[0].start, 2 / 3);
});

test('junk splits are ignored', () => {
  for (const raw of [null, 7, { hands: 'x' }, { hands: [9, 'a', null] }, { feet: {} }]) assert.deepEqual(E.cleanSplits(raw, '4/4'), {});
  assert.deepEqual(E.cleanSplits({ hands: [3], feet: [4, 4, 4, 4] }, '4/4'), { hands: [3, 4, 4, 4] });
});

test('dynamics change how loud a note is, never when it comes', () => {
  const p = { tracks: { snare: 'x---x---x---x---' } }, vel = d => E.events({ ...p, dynamics: d }).map(e => e.vel);
  assert.deepEqual(E.events({ ...p, dynamics: '0=p' }).map(e => e.at), E.events(p).map(e => e.at));
  const [soft, loud] = [vel('0=p')[0], vel('0=f')[0]];
  assert.ok(soft < E.VEL.x && loud > E.VEL.x);
  const grow = vel('0=p 0.5-3< 3=f');
  assert.ok(grow.every((v, i) => !i || v > grow[i - 1]), String(grow));
  assert.equal(grow[0], soft);
  assert.ok(Math.abs(grow[3] - loud) < 1e-9);
  assert.ok(vel('0=ff')[0] <= 1);
  assert.equal(E.dynamicsOf({ dynamics: 'loud 3-1< 2=q' }), null, 'nonsense is ignored');
});

test('three even notes over two beats are one quarter-note triplet', () => {
  const beats = E.layout({ splits: { hands: [3, 3, 3, 3] }, tracks: {} }).beats;
  assert.equal(E.wideTriplet(beats[0], beats[1], 'hands', [0, 2], [1]).pieces.length, 3);
  assert.equal(E.wideTriplet(beats[1], beats[2], 'hands', [0, 2], [1]), null, 'not across the middle of the bar');
  assert.equal(E.wideTriplet(beats[0], beats[1], 'hands', [0, 1, 2], [1]), null);
  assert.equal(E.wideTriplet(beats[3], undefined, 'hands', [0, 2], []), null);
  const at = E.events({ splits: { hands: [3, 3] }, meter: '2/4', tracks: { snare: 'x-x-x-' } }).map(e => e.at * 3);
  at.forEach((t, i) => assert.ok(Math.abs(t - i * 2) < 1e-9));
});

test('held notes only while they still match the notes played', () => {
  const p = { notes: '4. 8 r2', tracks: { snare: 'x-----x---------' } };
  assert.deepEqual(E.heldNotes(p).pieces.map(q => [q.at, q.cells, q.dot, q.rest]), [[0, 6, true, false], [6, 2, false, false], [8, 8, false, true]]);
  assert.equal(E.heldNotes({ ...p, tracks: { snare: 'x---x-x---------' } }), null, 'an edited bar');
  assert.equal(E.heldNotes({ ...p, tracks: { ...p.tracks, hat: 'x' } }), null, 'two parts for the hands');
  for (const bad of ['4. 8', '5 4', '16.', '']) assert.equal(E.heldNotes({ ...p, notes: bad }), null, bad);
});

test('the hi-hat foot belongs to the feet', () => {
  assert.equal(E.groupOf('pedal'), 'feet');
  assert.equal(E.layout({ splits: { feet: [3, 3, 3, 3] }, tracks: { pedal: 'x' } }).tracks.pedal.length, 12);
});
