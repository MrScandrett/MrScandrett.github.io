// The feedback box on project pages (assets/js/feedback.js) shows only what the visitor left, never invented classmates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addFeedback, getFeedback } from '../assets/js/feedback.js';

const KEY = 'classroom_os_showcase_feedback';
const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)), removeItem: (k) => saved.delete(k) };

test('a project nobody has rated here shows nothing, and saves nothing', () => {
  assert.deepEqual(getFeedback('game'), { likes: 0, bugs: 0, history: [] });
  assert.equal(saved.size, 0);
});

test('made-up feedback saved by the old version is removed; the visitor’s own is kept', () => {
  const mine = { student: 'You (Guest)', type: 'like', comment: 'Very creative idea!', timestamp: '2026-01-01T00:00:00.000Z' };
  const fake = { student: 'Chloe', type: 'bug', comment: 'Audio didn\'t load.', timestamp: '2026-01-01T00:00:00.000Z' };
  saved.set(KEY, JSON.stringify({ game: { likes: 12, bugs: 2, history: [mine, fake] }, other: { likes: 9, bugs: 1, history: [fake] } }));
  assert.deepEqual(getFeedback('game'), { likes: 1, bugs: 0, history: [mine] });
  assert.deepEqual(JSON.parse(saved.get(KEY)), { game: { likes: 1, bugs: 0, history: [mine] } });
});

test('new feedback is counted and kept', () => {
  const now = addFeedback('game', 'bug', 'Needs clearer instructions.');
  assert.deepEqual([now.likes, now.bugs, now.history.length], [1, 1, 2]);
  assert.deepEqual(getFeedback('game'), now);
  saved.set(KEY, 'not json');
  assert.equal(getFeedback('game').likes, 0);
});
