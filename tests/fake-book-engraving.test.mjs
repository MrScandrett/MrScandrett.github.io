import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decompose, layoutBars } from '../src/fake-book/measures.mjs';
import { pulseOf, markBeams, beamLine, stemTip, textEm, springOf, setBar, setLine, breakLines, TIGHT } from '../src/fake-book/engrave.mjs';
import { parseTune } from '../src/fake-book/melody.mjs';

const tunes = JSON.parse(readFileSync(new URL('../data/fake-book.json', import.meta.url))).tunes;
const S = 10, near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, a + ' should be ' + b);
const values = (rel, len, rest, M, pulse) => decompose(rel, len, rest, M, pulse).map(x => x.d);

test('6/8 is written in dotted-quarter beats, 3/4 in quarters', () => {
  assert.equal(pulseOf([6, 8]), 1.5); assert.equal(pulseOf([12, 8]), 1.5); assert.equal(pulseOf([3, 4]), 1); assert.equal(pulseOf([7, 8]), 1); assert.equal(pulseOf(undefined), 1);
  assert.deepEqual(values(1.5, 1.5, false, 3, 1.5), [1.5], 'a dotted quarter on the second beat is one note, not two tied');
  assert.deepEqual(values(0, 3, false, 3, 1.5), [3]);
  assert.deepEqual(values(1, 1, false, 3, 1.5), [.5, .5], 'a note across the middle shows the second beat');
  assert.deepEqual(values(1.5, 1.5, true, 3, 1.5), [1.5]);
  assert.deepEqual(values(.5, 1, true, 3, 1.5), [.5, .5], 'a rest that starts off the beat is written in eighths');
  assert.deepEqual(values(1, 2, true, 3, 1), [1, 1], 'two beats of silence in 3/4 are two quarter rests');
  assert.deepEqual(values(1, 2, false, 3, 1), [2], 'but a half note stays a half note');
});

test('beams follow the beat', () => {
  const beams = (ds, M, pulse) => { let at = 0; const ps = ds.map(d => { const pc = { beat: at, d }; at += d; return pc; }); markBeams(ps, M, pulse); return ps.map(p => p.beam); };
  assert.deepEqual(beams(Array(6).fill(.5), 3, 1.5), [0, 0, 0, 1, 1, 1], '6/8: threes');
  assert.deepEqual(beams(Array(8).fill(.5), 4, 1), [0, 0, 0, 0, 2, 2, 2, 2], '4/4: never across the middle');
  assert.deepEqual(beams(Array(6).fill(.5), 3, 1), Array(6).fill(0), '3/4: the whole bar');
  assert.deepEqual(beams([.25, .25, .25, .25, .5, .5, 1, 1], 4, 1), [0, 0, 0, 0, 1, 1, 2, 3], 'sixteenths keep to their own beat');
});

test('every bar in the library adds up, and nothing in 6/8 hides the second beat', () => {
  for (const raw of tunes) {
    const t = parseTune(raw);
    for (const b of layoutBars(t.events, t)) {
      const sum = b.pieces.reduce((n, pc) => n + (pc.real || pc.d), 0);
      near(sum, b.len, 1e-4);
      if (b.pulse === 1.5 && b.len > 1.5) for (const pc of b.pieces) if (!pc.whole && !pc.trip && pc.beat % 1.5 > .01)
        assert.ok(Math.floor(pc.beat / 1.5 + .001) === Math.floor((pc.beat + pc.d) / 1.5 - .001), raw.id + ' bar ' + b.i);
    }
  }
});

test('beams lean gently with the notes and leave every stem long enough', () => {
  const xs = [0, 40, 80, 120], line = (ys, up) => beamLine({ xs, ys, up, S, mid: 20 });
  assert.equal(line([40, 40, 40, 40], true).y1, line([40, 40, 40, 40], true).y2);
  const rising = line([50, 45, 40, 35], true);
  assert.ok(rising.y2 < rising.y1 && rising.y1 - rising.y2 <= S, 'up with the notes, at most one space');
  const hump = line([50, 30, 30, 45], true); assert.equal(hump.y1, hump.y2, 'level over a hump');
  for (const ys of [[50, 45, 40, 35], [50, 20, 60, 30], [0, 5, 10, 15]]) for (const up of [true, false]) {
    const b = line(ys, up);
    ys.forEach((y, i) => { const long = up ? y - b.at(xs[i]) : b.at(xs[i]) - y; assert.ok(long >= 3.1 * S - .01, long); });
  }
  assert.equal(stemTip(70, true, S, 20), 20, 'a note on ledger lines reaches the middle line');
  assert.equal(stemTip(40, true, S, 20), 5, 'other stems are an octave long');
});

const plain = (n, extra = {}) => ({ lead: 19, tail: 11, floor: 90, room: 0, spans: [], cols: Array.from({ length: n }, () => ({ acc: 0, spring: springOf(1, S), least: 18 })), ...extra });
test('a long word or chord name opens its bar and stays over its note', () => {
  const base = setBar(plain(4), 1), wide = setBar(plain(4, { spans: [{ from: 1, to: 2, need: 80 }] }), 1);
  near(wide.w[1], 80); near(wide.w[0], base.w[0]); assert.ok(wide.total > base.total);
  const over = setBar(plain(4, { spans: [{ from: 0, to: 2, need: 100 }] }), 1); near(over.w[0] + over.w[1], 100);
  const end = setBar(plain(4, { spans: [{ from: 3, to: -1, need: 90 }] }), 1); near(end.w[3] + 11, 90);
});

test('a line is filled exactly, with one spacing for all its bars', () => {
  const bars = [plain(4), plain(2), plain(8)], set = setLine(bars, 900);
  near(set.bars.reduce((n, b) => n + b.total, 0), 900, .01);
  near(set.bars[0].w[0], set.bars[1].w[0], .01);
  assert.equal(setLine(bars, 100).squeeze < 1, true);
  assert.ok(setLine([plain(2)], 5000, 1.5).bars[0].total < 300, 'a short last line is not stretched across the page');
});

test('lines break where phrases do and leave no bar on its own', () => {
  const song = (n, more = {}) => Array.from({ length: n }, (_, k) => plain(4, { i: k + 1, ...(more[k + 1] || {}) }));
  const sizes = (bars, first, max = 4) => breakLines(bars, { first, rest: first, max }).map(([a, z]) => z - a);
  assert.deepEqual(sizes(song(16), 900), [4, 4, 4, 4]);
  assert.deepEqual(sizes(song(16), 600), [2, 2, 2, 2, 2, 2, 2, 2], 'room for three still goes two and two');
  assert.deepEqual(sizes(song(10, { 1: { section: 'A' }, 7: { section: 'B' } }), 900).reduce((out, n) => [...out, out.at(-1) + n], [0]).includes(6), true, 'a section starts a line');
  for (const n of [5, 9, 13, 17]) assert.ok(sizes(song(n), 900).at(-1) > 1, n + ' bars');
  const pickup = [plain(1, { i: 0, floor: 0 }), ...song(8)];
  assert.ok(sizes(pickup, 1000)[0] > 1, 'a pickup shares the first line');
  for (const [a, z] of breakLines(song(12), { first: 500, rest: 500, max: 4 })) assert.ok(z - a === 1 || setLine(song(12).slice(a, z), 500).stretch >= TIGHT);
});

test('word widths come from the real letters', () => {
  assert.ok(textEm('Will') < textEm('MOON')); near(textEm('ii'), .46); assert.ok(textEm('Intro', 'sans') > 1.5);
  assert.ok(textEm('語') > 0, 'an unknown letter still takes room');
});
