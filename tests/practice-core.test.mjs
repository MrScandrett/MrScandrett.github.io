import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const P = require('../assets/js/lessons/practice-core.js');

test('10,000 hours at an hour a day, every day, takes about 27.5 years', () => {
  const r = P.hoursToTarget(60, 7);
  assert.equal(r.hoursPerYear, 364);
  assert.ok(Math.abs(r.years - 27.47) < 0.01);
  assert.equal(P.hoursToTarget(0, 7).years, Infinity);
});

test('forgetting curve: cramming wins the test, spacing wins the month after', () => {
  const at = (k, d) => P.retentionCurve(P.SCHEDULES[k].days, { horizon: 90 }).at(d);
  assert.ok(at('none', 30) < 0.01, 'one study session fades');
  assert.ok(at('cram', 30) > at('spaced', 30), 'cramming looks great on test day');
  assert.ok(at('spaced', 60) > 1.5 * at('cram', 60), 'spaced reviews last');
  assert.ok(at('expanding', 60) > at('spaced', 60));
  const c = P.retentionCurve([1, 3], { horizon: 10 });
  assert.equal(c.reviews.length, 2);
  assert.ok(c.reviews[1].stability > c.reviews[0].stability);
  for (const p of c.points) assert.ok(p.recall >= 0 && p.recall <= 1);
});

test('an effortful review strengthens memory more than an easy one', () => {
  const early = P.retentionCurve([0.1], { horizon: 2 }).stability;
  const late = P.retentionCurve([2], { horizon: 3 }).stability;
  assert.ok(late > early);
});

test('relative-age model: a cutoff skews the team, coaching keeps the skew', () => {
  const r = P.relativeAgeSim({});
  assert.equal(r.all.reduce((a, b) => a + b, 0), 6000);
  assert.ok(r.share.picked > 0.4, 'first quarter is over-represented at the tryout');
  assert.ok(r.picked[0] > 3 * r.picked[11]);
  const noBoost = P.relativeAgeSim({ boost: 0 });
  assert.ok(r.share.elite > noBoost.share.elite, 'extra coaching carries the early edge to 16');
  const fair = P.relativeAgeSim({ maturity: 0 });
  assert.ok(Math.abs(fair.share.picked - 0.25) < 0.05, 'no maturity gap, no skew');
  assert.deepEqual(P.relativeAgeSim({ seed: 7 }), P.relativeAgeSim({ seed: 7 }));
});

test('practice sessions follow 10-80-10 and link to real lessons', () => {
  for (const id of Object.keys(P.SKILLS)) {
    for (const mins of [10, 25, 45, 90]) {
      const s = P.buildSession(id, mins);
      assert.equal(s.blocks.reduce((a, b) => a + b.minutes, 0), s.total);
      assert.ok(s.blocks.every((b) => b.minutes > 0));
    }
    for (const [path] of P.SKILLS[id].lessons) {
      assert.ok(fs.existsSync(new URL('../lessons/' + path, import.meta.url)), path);
    }
  }
});
