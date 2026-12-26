import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../assets/js/lessons/pendulum-math.js', import.meta.url), 'utf8'), { window });
const { period } = window.PendulumMath;
const g = 9.81;
const energy = (deg, L = 1, m = 1) => m * g * L * (1 - Math.cos(deg * Math.PI / 180));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('a tiny swing gives 2 pi root L over g', () => {
  for (const L of [0.25, 1, 2.5]) near(period(L, g, 1, energy(0.1, L)), 2 * Math.PI * Math.sqrt(L / g), 1e-5);
});

// T / T0 from tables of the complete elliptic integral.
test('big swings take longer, by the known amounts', () => {
  const T0 = 2 * Math.PI * Math.sqrt(1 / g);
  for (const [deg, ratio] of [[10, 1.0019], [30, 1.0174], [45, 1.0400], [60, 1.0732], [90, 1.1803], [120, 1.3729], [150, 1.7622]]) {
    near(period(1, g, 1, energy(deg)) / T0, ratio, 0.0002);
  }
});

test('mass makes no difference', () => near(period(1, g, 0.2, energy(40, 1, 0.2)), period(1, g, 5, energy(40, 1, 5)), 1e-9));

test('extremes stay finite', () => {
  assert.ok(Number.isFinite(period(1, 0, 1, 1)));
  assert.ok(Number.isFinite(period(1, g, 1, 1e6)));
});
