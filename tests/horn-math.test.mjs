import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../assets/js/lessons/horn-math.mjs';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
// An independent check: midpoint rule in ln x, straight from the textbook integrals.
function integrate(f, b, n = 200000) {
  const h = Math.log(b) / n; let s = 0;
  for (let i = 0; i < n; i++) { const x = Math.exp((i + 0.5) * h); s += f(x) * x; }
  return s * h;
}
const wall = (p) => (x) => 2 * Math.PI * x ** -p * Math.sqrt(1 + (p * x ** (-p - 1)) ** 2);

test('volume matches the disc integral and never reaches π', () => {
  for (const b of [2, 10, 1000]) near(H.volume(b), integrate((x) => Math.PI / x ** 2, b));
  near(H.volume(4), 0.75 * Math.PI);
  assert.ok(H.volume(1e9) < Math.PI);
  assert.equal(H.volumeLimit(1), Math.PI);
});

test('wall area matches the surface integral, for the horn and for other powers', () => {
  for (const b of [1.5, 10, 1000]) near(H.area(b), integrate(wall(1), b));
  for (const p of [0.3, 0.75, 1.4]) near(H.area(500, p), integrate(wall(p), 500), 1e-5);
  near(H.area(200, 1 + 1e-9), H.area(200), 1e-5);
  assert.equal(H.area(1), 0);
});

test('area always beats 2π ln b, and ten times longer adds the same 14.47', () => {
  for (const b of [2, 50, 1e6]) assert.ok(H.area(b) > 2 * Math.PI * Math.log(b));
  near(H.area(1e8) - H.area(1e7), 2 * Math.PI * Math.LN10);
});

test('finite volume needs p > 1/2, finite area needs p > 1', () => {
  assert.equal(H.volumeLimit(0.5), Infinity);
  near(H.volume(100, 0.5), Math.PI * Math.log(100));
  near(H.volume(1e12, 0.8), H.volumeLimit(0.8), 1e-5);
  assert.deepEqual([0.9, 1, 1.05].map(H.areaIsFinite), [false, false, true]);
});

test('the page claims: a universe-long horn has less wall than a basketball court', () => {
  near(H.area(8.8e26), 390.5, 1e-3);
  near(H.COURT_M2, 436.6, 1e-3);
  assert.ok(H.area(8.8e26) < H.COURT_M2);
  near(H.log10LengthForArea(H.COURT_M2), 30.13, 1e-3);
  for (const b of [3, 100, 1e8]) near(10 ** H.log10LengthForArea(H.area(b)), b, 1e-4);
});

test('paint coats: inside stays finite, outside does not', () => {
  const t = 0.1, y = (x) => 1 / x;
  near(H.outsideCoat(t, 50), integrate((x) => Math.PI * ((y(x) + t) ** 2 - y(x) ** 2), 50));
  near(H.insideCoat(t, 50), integrate((x) => Math.PI * (y(x) ** 2 - Math.max(0, y(x) - t) ** 2), 50), 1e-5);
  near(H.insideCoat(t, 1e9), H.insideCoatLimit(t));
  near(H.insideCoatLimit(1), Math.PI);          // a coat as thick as the mouth fills it
  assert.ok(H.insideCoatLimit(0.01) < H.insideCoatLimit(0.1));
  assert.ok(H.outsideCoat(0.001, 1e9) > 1000);
});
