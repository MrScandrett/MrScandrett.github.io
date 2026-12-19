import test from 'node:test';
import assert from 'node:assert/strict';
import { opening, phrasePicture } from '../src/fake-book/setting-pictures.mjs';

const note = (start, dur, dia) => ({ start, dur, p: { dia } });

test('the picture starts at the first sounding note and trims to its window', () => {
  const events = [{ start: 0, dur: 1, p: null }, note(1, 1, 30), note(2, 5, 32), note(7, 1, 40)];
  assert.deepEqual(opening(events, 4), [{ x: 0, w: 1, y: 30 }, { x: 1, w: 3, y: 32 }]);
});

test('higher notes sit higher, longer notes are wider, and everything stays inside', () => {
  const rects = [...phrasePicture([note(0, 1, 20), note(1, 2, 45)], 4)
    .matchAll(/<rect x="([\d.]+)" y="([\d.-]+)" width="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
  assert.equal(rects.length, 2);
  assert.ok(rects[1][1] < rects[0][1]);
  assert.ok(rects[1][2] > rects[0][2]);
  for (const [x, y, w] of rects) assert.ok(x >= 0 && x + w <= 120 && y >= 0 && y + 4 <= 34);
});

test('a chart with no melody has no picture', () => {
  assert.equal(phrasePicture([{ start: 0, dur: 4, p: null }], 8), '');
});
