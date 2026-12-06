import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const C = require('../assets/js/lessons/conditional-bayes-core.js');
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('two-way table: P(A | B) and P(B | A) are different questions', () => {
  const t = C.twoWay(C.TABLES.clubs.counts);
  assert.equal(t.total, 100);
  assert.equal(t.a, 30);
  assert.equal(t.b, 40);
  assert.ok(near(t.pBgivenA, 12 / 30));
  assert.ok(near(t.pAgivenB, 12 / 40));
  assert.ok(near(t.pAB, 0.12));
  assert.ok(near(t.pAorB, 0.58));
  // multiplication rule both ways
  assert.ok(near(t.pA * t.pBgivenA, t.pAB));
  assert.ok(near(t.pB * t.pAgivenB, t.pAB));
});

test('independence is detected only when P(A | B) = P(A)', () => {
  assert.equal(C.twoWay(C.TABLES.coins.counts).independent, true);
  assert.equal(C.twoWay(C.TABLES.rain.counts).independent, false);
  assert.ok(C.twoWay(C.TABLES.rain.counts).gap > 0.15, 'cloudy mornings make rain much likelier');
  const empty = C.twoWay({ ab: 0, aOnly: 0, bOnly: 0, neither: 0 });
  assert.equal(empty.pAgivenB, 0);
  assert.equal(empty.independent, false);
});

test("Bayes' rule matches the hand-worked medical test", () => {
  // 1% sick, 90% sensitive, 9% false positives → 9 / 98 of positives are sick
  const s = C.screen({ population: 1000, prevalence: 0.01, sensitivity: 0.9, specificity: 0.91 });
  assert.equal(s.sick, 10);
  assert.equal(s.tp, 9);
  assert.equal(s.fn, 1);
  assert.equal(s.fp, 89);
  assert.equal(s.positives, 98);
  assert.equal(s.tp + s.fn + s.fp + s.tn, 1000);
  assert.ok(near(s.ppvCount, 9 / 98));
  assert.ok(near(s.ppv, 0.009 / (0.009 + 0.99 * 0.09)));
  assert.ok(Math.abs(s.ppv - s.ppvCount) < 0.01);
  assert.ok(s.npv > 0.99);
});

test('counts always add up and stay whole across the slider ranges', () => {
  for (const prev of C.PREVALENCE_STEPS) {
    for (const sens of [0.5, 0.8, 0.95, 0.99, 1]) {
      for (const spec of [0.5, 0.9, 0.99, 1]) {
        const s = C.screen({ population: 1000, prevalence: prev / 100, sensitivity: sens, specificity: spec });
        assert.equal(s.tp + s.fn + s.fp + s.tn, 1000);
        for (const k of ['tp', 'fn', 'fp', 'tn']) {
          assert.ok(Number.isInteger(s[k]) && s[k] >= 0, k + ' is a whole count');
        }
        assert.ok(s.ppv >= 0 && s.ppv <= 1);
      }
    }
  }
});

test('a rare disease makes most positives false even with a good test', () => {
  const s = C.screen({ population: 1000, prevalence: 0.001, sensitivity: 0.99, specificity: 0.95 });
  assert.ok(s.ppv < 0.05);
  // raising the prior raises the posterior
  let last = 0;
  for (const prev of C.PREVALENCE_STEPS) {
    const p = C.bayes(prev / 100, 0.9, 0.05);
    assert.ok(p > last);
    last = p;
  }
});

test('a second positive test uses the first result as the new prior', () => {
  const once = C.bayes(0.01, 0.9, 0.09);
  assert.ok(near(C.repeatPositive(0.01, 0.9, 0.91, 1), once));
  assert.ok(near(C.repeatPositive(0.01, 0.9, 0.91, 2), C.bayes(once, 0.9, 0.09)));
  assert.ok(C.repeatPositive(0.01, 0.9, 0.91, 2) > 0.5);
  assert.equal(C.repeatPositive(0.3, 0.9, 0.9, 0), 0.3);
  // odds form agrees: posterior odds = prior odds × LR
  const lr = C.likelihoodRatio(0.9, 0.91);
  assert.ok(near(C.fromOdds(C.toOdds(0.01) * lr), once));
});

test('mystery coin: heads favour loaded, tails favour fair', () => {
  const path = C.coinPath(0.5, 0.75, [1]);
  assert.ok(near(path[1], 0.6));
  assert.ok(C.coinPath(0.5, 0.75, [0])[1] < 0.5);
  // order does not matter, only the counts
  const a = C.coinPath(0.5, 0.75, [1, 1, 0, 1, 0]);
  const b = C.coinPath(0.5, 0.75, [0, 0, 1, 1, 1]);
  assert.ok(near(a[a.length - 1], b[b.length - 1]));
  assert.equal(a.length, 6);
  // many flips of a fair coin push the belief towards "fair"
  const r = C.rng(7);
  const flips = Array.from({ length: 400 }, () => (r() < 0.5 ? 1 : 0));
  const end = C.coinPath(0.5, 0.75, flips).at(-1);
  assert.ok(end < 0.01);
});

test('seeded generator is repeatable and in [0, 1)', () => {
  const a = C.rng(42);
  const b = C.rng(42);
  for (let i = 0; i < 50; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test('relative vs absolute risk', () => {
  const r = C.risk(2, 2, 10000);
  assert.equal(r.before, 2);
  assert.equal(r.after, 4);
  assert.ok(near(r.extraCases, 2));
  assert.ok(near(r.relativeChange, 1));
  assert.ok(near(r.nnh, 5000));
  assert.equal(C.risk(5, 1, 10000).nnh, Infinity);
  assert.ok(C.risk(5, 0.5, 10000).extraCases < 0);
});

test('icon arrays keep every icon and pick a sensible grid', () => {
  const order = C.iconOrder([3, 0, 2]);
  assert.deepEqual(order, [0, 0, 0, 2, 2]);
  const g = C.iconGrid(1000, 800, 320);
  assert.ok(g.cols * g.rows >= 1000);
  assert.ok(g.cols * g.size <= 800 + 1e-9 && g.rows * g.size <= 320 + 1e-9);
  assert.ok(g.size > 10);
  assert.equal(C.iconGrid(0, 100, 100).cols, 0);
});

test('missions detect each goal', () => {
  const rare = { prevalence: 0.005, sensitivity: 0.95, specificity: 0.95, tests: 1, afterTests: 0 };
  assert.equal(C.evaluateMissions(C.screen({ population: 1000, ...rare }), rare).mostlyFalse, true);
  const sharp = { prevalence: 0.02, sensitivity: 0.99, specificity: 0.999, tests: 1, afterTests: 0 };
  assert.equal(C.evaluateMissions(C.screen({ population: 1000, ...sharp }), sharp).trustworthy, true);
  const s = C.screen({ population: 1000, ...rare });
  const twice = { ...rare, tests: 2, afterTests: C.repeatPositive(0.005, 0.95, 0.95, 2) };
  assert.equal(C.evaluateMissions(s, twice).retest, true, 'two positives at 0.5% make sick more likely than not');
  const once = { ...rare, tests: 1, afterTests: C.repeatPositive(0.005, 0.95, 0.95, 1) };
  assert.equal(C.evaluateMissions(s, once).retest, false);
  assert.ok(C.repeatPositive(0.001, 0.95, 0.95, 2) < 0.5, 'at 0.1% two positives are still not enough');
});

test('formatting helpers', () => {
  assert.equal(C.pct(0.0918), '9.2%');
  assert.equal(C.pct(0.5), '50%');
  assert.equal(C.pct(0.004), '0.40%');
  assert.equal(C.pct(0.9989), '99.89%', 'never rounds a near-certainty up to 100%');
  assert.equal(C.oneIn(0.0002), '1 in 5,000');
  assert.equal(C.oneIn(0), 'never');
});

test('practice answers on the page agree with the maths', () => {
  const html = readFileSync(new URL('../lessons/mathematics/statistics-and-probability/conditional-probability-bayes.html', import.meta.url), 'utf8');
  const answers = [...html.matchAll(/data-answer="([^"]+)"/g)].map((m) => Number(m[1]));
  assert.ok(answers.length >= 8);
  const t = C.twoWay(C.TABLES.clubs.counts);
  assert.ok(answers.includes(t.pBgivenA), 'P(sport | band)');
  assert.ok(answers.includes(t.pAgivenB), 'P(band | sport)');
  const s = C.screen({ population: 1000, prevalence: 0.01, sensitivity: 0.9, specificity: 0.91 });
  assert.ok(answers.includes(s.positives), 'positive tests');
  assert.ok(answers.includes(Math.round(s.ppvCount * 100)), 'percent of positives who are sick');
  assert.ok(answers.includes(C.coinPath(0.5, 0.75, [1])[1]), 'coin after one head');
  assert.ok(answers.includes(C.risk(2, 2, 10000).nnh), 'number needed to harm');
});
