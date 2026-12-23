import test from 'node:test';
import assert from 'node:assert/strict';
import MV from '../assets/js/lessons/fake-book-melody.js';
import { condense, pairStops } from '../src/fake-book/violin-condense.mjs';
import { violinGuide, fingerText } from '../src/fake-book/violin-guide.mjs';

const move = (p, midi) => ({ midi });
const tune = rows => { let start = 0; return rows.map(([midi, dur]) => { const e = { start, dur, src: 0, p: midi ? { midi } : null }; start += dur; return e; }); };
const low = rows => tune(rows).filter(e => e.p).map(e => ({ ...e, bar: Math.floor(e.start / 4) + 1 }));
function arrange(melody, bass, position = 'auto') {
  const plan = condense(melody, bass, MV, move, position);
  const guide = violinGuide(plan.events, MV, position, 'auto', {}, plan.events.map(e => e.under?.keys));
  pairStops(guide, plan.events, plan, MV);
  return { events: plan.events, guide };
}

test('bass notes fill the rests and pair with the tune on the next string down', () => {
  const { events, guide } = arrange(tune([[0, 1], [64, 1], [0, 1], [66, 1]]), low([[52, 1], [55, 1], [52, 1], [57, 1]]));
  assert.deepEqual(events.map(e => [e.start, e.dur, e.p.midi, e.voice]), [[0, 1, 64, 'bass'], [1, 1, 64, undefined], [2, 1, 64, 'bass'], [3, 1, 66, undefined]]);
  assert.deepEqual(guide.steps.map(s => fingerText(s.spot) + (s.lower ? '+' + fingerText(s.lower) : '')), ['D1', 'D1+G0', 'D1', 'D2+G1']);
  assert.deepEqual(guide.missing, []);
});
test('the melody is never moved or cut, and the bar still adds up', () => {
  const melody = tune([[0, 1.5], [74, 0.5], [76, 1], [0, 1]]);
  const { events } = arrange(melody, low([[43, 3], [45, 0.25], [47, 0.75]]));
  melody.filter(e => e.p).forEach(m => assert.ok(events.some(e => e.start === m.start && e.dur === m.dur && e.p?.midi === m.p.midi)));
  let t = 0;
  events.forEach(e => { assert.equal(e.start, t); t += e.dur; });
  assert.equal(t, 4);
  assert.ok(events.every(e => !e.p || e.p.midi >= 55), 'nothing below the open G');
});
test('notes a violin cannot add are named, not dropped quietly', () => {
  const held = arrange(tune([[74, 4]]), low([[50, 2], [52, 2]]));
  assert.deepEqual(held.guide.missing, [{ start: 2, bar: 1, why: 'held' }]);
  const reach = arrange(tune([[57, 4]]), low([[52, 4]]));                  // the tune is on the lowest string
  assert.deepEqual(reach.guide.missing.map(m => m.why), ['reach']);
});
test('every double stop is on neighbouring strings in one position, under the tune', () => {
  for (const position of ['auto', '1', '3']) for (let lead = 62; lead <= 84; lead++) for (let b = 36; b < 60; b++) {
    const { guide, events } = arrange(tune([[lead, 4]]), low([[b, 4]]), position), [step] = guide.steps;
    assert.equal(events[0].p.midi, lead);
    if (!step.lower) { assert.equal(guide.missing.length, (lead - b) % 12 ? 1 : 0); continue; }
    assert.equal(step.lower.s, step.spot.s - 1);
    assert.equal(step.lower.pos, step.spot.pos);
    assert.ok(step.lower.p.midi < lead && MV.V_OPEN[step.lower.s] + step.lower.off === step.lower.p.midi);
    assert.ok(!step.lower.finger || step.lower.finger !== step.spot.finger || step.lower.off === step.spot.off);
  }
});
