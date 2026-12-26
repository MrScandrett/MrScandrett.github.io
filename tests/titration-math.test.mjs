import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../assets/js/lessons/titration-math.js', import.meta.url), 'utf8'), { window });
const { pH, equivalenceVolume } = window.TitrationMath;
const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

// 25.0 mL of 0.100 M HCl with 0.100 M NaOH: the standard textbook curve.
test('strong acid and strong base follow the textbook curve', () => {
  for (const [added, expected] of [[0, 1.00], [10, 1.37], [20, 1.95], [24, 2.69], [25, 7.00], [26, 11.29], [30, 11.96], [50, 12.52]]) {
    near(pH(25, 0.1, added, 0.1), expected, 0.006);
  }
});

test('pH only climbs as base goes in', () => {
  let last = -Infinity;
  for (let v = 0; v <= 50; v += 0.25) { const now = pH(25, 0.1, v, 0.1); assert.ok(now >= last); last = now; }
});

test('the equivalence volume is where the pH is 7, whatever the strengths', () => {
  near(equivalenceVolume(25, 0.1, 0.1), 25);
  near(equivalenceVolume(25, 0.2, 0.1), 50);
  for (const [v, a, b] of [[25, 0.1, 0.05], [10, 0.5, 0.2], [40, 0.05, 0.4]]) near(pH(v, a, equivalenceVolume(v, a, b), b), 7);
});

test('an empty flask reads neutral', () => assert.equal(pH(0, 0.1, 0, 0.1), 7));
