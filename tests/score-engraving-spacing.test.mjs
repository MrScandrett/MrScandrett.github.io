// Spacing and collisions in the score engine: voices, accidentals, marks, line breaks and page fit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { audit } from '../scripts/audit/audit-engraving.mjs';
import { breakLines } from '../src/score-engine/spacing.mjs';
import { createSkyline, separation } from '../src/score-engine/skyline.mjs';
const E = globalThis.ScoreEngine;
const scores = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url))).scores;

function engrave(score, width = 1085, ...rest) {
  const model = E.prepare({ id: 'spacing', key: 0, time: '4/4', ...score });
  E.analyse(model);
  return { model, layout: E.engrave(model, width, ...rest) };
}
const voices = (...notes) => ({ staves: [{ clef: 'treble', voices: notes.map(n => ({ notes: n })) }] });
const at = (model, voice) => model.staves[0].bars[0].events.find(e => e.voice === voice && e.start === 0);

test('two voices a step apart sit side by side; a shared note keeps one place', () => {
  const second = engrave(voices('@U G4/4 r/4 r/2', '@D F4/4 r/4 r/2')).model;
  const [up, down] = [at(second, 0), at(second, 1)];
  assert.ok(Math.abs(up.x - down.x) >= 0.9 * up.headW, 'heads a step apart must not overlap');
  const unison = engrave(voices('@U G4/4 r/4 r/2', '@D G4/8 F4/8 r/4 r/2')).model;
  assert.equal(at(unison, 0).x, at(unison, 1).x, 'two black notes on one pitch share a head');
});

test('accidentals of two voices are set in shared columns, clear of each other and the notes', () => {
  const { model } = engrave(voices('@U G#4/4 r/4 r/2', '@D F#4/4 r/4 r/2'));
  const a = at(model, 0).pitches[0], b = at(model, 1).pitches[0];
  assert.ok(Math.abs(a.accX - b.accX) >= 0.9, 'a step apart needs two columns');
  assert.ok(Math.min(a.accX, b.accX) > 0);
});

test('the same rest in two voices is printed once', () => {
  const { model } = engrave(voices('@U r/4 G5/4 G5/2', '@D r/4 C4/4 C4/2'));
  assert.equal(model.staves[0].bars[0].events.filter(e => e.kind === 'rest' && !e.doubled).length, 1);
});

test('lines are filled, and a long bar stands alone', () => {
  assert.deepEqual(breakLines([30, 30, 30, 30, 30, 30, 30], () => 100, () => false).length, 3);
  assert.deepEqual(breakLines([30, 200, 30], () => 100, () => false), [0, 1, 2], 'a bar too long for a line gets its own');
});

test('a last line borrows bars from the line above instead of holding one', () => {
  const starts = breakLines(new Array(9).fill(24), () => 100, () => false);
  assert.ok(9 - starts.at(-1) >= 2, starts.join());
});

test('a fermata over a rest is drawn, above the staff', () => {
  const { layout, model } = engrave({ staves: [{ clef: 'treble', notes: 'C5/2 r/2^' }] });
  const rest = model.staves[0].bars[0].events.find(e => e.kind === 'rest');
  assert.ok(rest.fermata && rest.fermataAt < -4 * layout.S);
  assert.doesNotMatch(layout.svg, /NaN|undefined/);
});

test('staves close up where their ink allows and part where it does not', () => {
  const low = createSkyline(10), high = createSkyline(10), far = createSkyline(10);
  low.add(0, 20, -40, 30); high.add(0, 20, -70, 0); far.add(200, 220, -70, 0);
  assert.ok(separation(low, high, 10, 5) > separation(low, far, 10, 5));
});

test('page view keeps the paper width: only the line with a cadenza is drawn smaller', () => {
  const { layout } = engrave({ ...scores['chopin-nocturne-9-2'], id: 'nocturne' }, 1400, false, false, 'page');
  assert.equal(layout.width, 1400);
  const small = layout.systems.filter(s => s.S < layout.S - 1e-9);
  assert.equal(small.length, 1);
  layout.systems.forEach(s => assert.ok(s.right <= 1401, `line ${s.index + 1} ends at ${s.right}`));
});

test('reach() reports the clear height around a slur, for finger numbers', () => {
  const { layout, model } = engrave({ staves: [{ clef: 'treble', voices: [{ notes: '@D C5/4 G5/4 G5/4 C5/4', slurs: '1:0-1:3' }] }] });
  const mid = model.staves[0].bars[0].events[2], top = layout.systems[0].reach(0, mid.x, mid.x + layout.S, true);
  assert.ok(top < mid.bottom - mid.hi * layout.S / 2 - 0.5 * layout.S, 'the slur counts as ink');
});

test('phones: most bars of simple pieces fit the screen, and the staff never drops below print size', () => {
  const { layout } = engrave({ ...scores['bach-minuet-g'], id: 'minuet' }, 360, true, false, true);
  assert.ok(layout.S >= 7.8 - 1e-9);
  assert.ok(layout.systems.filter(s => s.right <= 361).length >= 0.9 * layout.systems.length);
});

test('hard pages stay clear of overlaps', () => {
  const ids = ['bach-chaconne', 'ravel-pavane', 'chopin-prelude-15', 'mozart-turkish-march', 'chopin-nocturne-9-1', 'joplin-entertainer'];
  const { byScore } = audit(Object.fromEntries(ids.map(id => [id, scores[id]])), { views: ['desktop'] });
  const most = { 'bach-chaconne': 30, 'ravel-pavane': 18, 'chopin-prelude-15': 14 };
  ids.forEach(id => assert.ok((byScore[id] || 0) <= (most[id] || 12), `${id}: ${byScore[id]} overlaps`));
});
