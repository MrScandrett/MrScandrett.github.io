import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/complex-numbers-math.js');

test('formatComplex handles standard, zero, negative, and unit imaginary terms', () => {
  assert.equal(M.formatComplex(3, 4), '3 + 4i');
  assert.equal(M.formatComplex(3, -4), '3 − 4i');
  assert.equal(M.formatComplex(3, 1), '3 + i');
  assert.equal(M.formatComplex(3, -1), '3 − i');
  assert.equal(M.formatComplex(0, 1), 'i');
  assert.equal(M.formatComplex(0, -1), '−i');
  assert.equal(M.formatComplex(0, 4), '4i');
  assert.equal(M.formatComplex(0, -2), '−2i');
  assert.equal(M.formatComplex(4, 0), '4');
  assert.equal(M.formatComplex(-3, 0), '−3');
  assert.equal(M.formatComplex(0, 0), '0');
  assert.equal(M.formatComplex(0.5, 14.1347, 2), '0.5 + 14.13i');
});

test('add, multiply, conjugate, modulus, angleDeg, and formatExactModulus', () => {
  assert.deepEqual(M.add({ a: 2, b: 3 }, { a: 4, b: -1 }), { a: 6, b: 2 });
  assert.deepEqual(M.multiply({ a: 1, b: 2 }, { a: 3, b: 1 }), { a: 1, b: 7 });
  assert.deepEqual(M.multiply({ a: 1, b: 1 }, { a: 1, b: 1 }), { a: 0, b: 2 });
  assert.deepEqual(M.multiply({ a: 3, b: 4 }, { a: 3, b: -4 }), { a: 25, b: 0 });
  assert.deepEqual(M.conjugate({ a: 5, b: -2 }), { a: 5, b: 2 });

  assert.equal(M.modulus({ a: 3, b: 4 }), 5);
  assert.equal(M.formatExactModulus(3, 4).exact, '5');
  assert.equal(M.formatExactModulus(1, 1).exact, '√2');
  assert.equal(M.formatExactModulus(2, 2).exact, '2√2');
  assert.equal(M.formatExactModulus(0, 0).exact, '0');

  assert.equal(Math.round(M.angleDeg({ a: 1, b: 1 })), 45);
  assert.equal(M.angleDeg({ a: 0, b: 3 }), 90);
  assert.equal(M.angleDeg({ a: -3, b: 0 }), 180);
  assert.equal(M.angleDeg({ a: 0, b: 0 }), 0);
});

test('powerOfI cycles mod 4 for positive, zero, and negative exponents', () => {
  assert.equal(M.powerOfI(0).label, '1');
  assert.equal(M.powerOfI(1).label, 'i');
  assert.equal(M.powerOfI(2).label, '−1');
  assert.equal(M.powerOfI(3).label, '−i');
  assert.equal(M.powerOfI(4).label, '1');
  assert.equal(M.powerOfI(14).label, '−1');
  assert.equal(M.powerOfI(23).label, '−i');
  assert.equal(M.powerOfI(-1).label, '−i');
  assert.equal(M.powerOfI(-2).label, '−1');
});

test('multiplyByIPower rotates 90 degrees per step and returns after 4 turns', () => {
  const z = { a: 3, b: 4 };
  assert.deepEqual(M.multiplyByIPower(z, 1), { a: -4, b: 3 });
  assert.deepEqual(M.multiplyByIPower(z, 2), { a: -3, b: -4 });
  assert.deepEqual(M.multiplyByIPower(z, 3), { a: 4, b: -3 });
  assert.deepEqual(M.multiplyByIPower(z, 4), { a: 3, b: 4 });
});

test('foilSteps generates 3 clear algebra lines', () => {
  const steps = M.foilSteps({ a: 1, b: 2 }, { a: 3, b: 1 });
  assert.equal(steps.length, 3);
  assert.ok(steps[2].includes('1 + 7i'));
});

test('parseComplex parses real numbers, fractions, pure imaginary, and a + bi strings', () => {
  assert.deepEqual(M.parseComplex('3 + 4i'), { a: 3, b: 4 });
  assert.deepEqual(M.parseComplex('3-4i'), { a: 3, b: -4 });
  assert.deepEqual(M.parseComplex('3 − i'), { a: 3, b: -1 });
  assert.deepEqual(M.parseComplex('i'), { a: 0, b: 1 });
  assert.deepEqual(M.parseComplex('−i'), { a: 0, b: -1 });
  assert.deepEqual(M.parseComplex('-i'), { a: 0, b: -1 });
  assert.deepEqual(M.parseComplex('5'), { a: 5, b: 0 });
  assert.deepEqual(M.parseComplex('1/2'), { a: 0.5, b: 0 });
  assert.deepEqual(M.parseComplex('1/2 + 14.13i'), { a: 0.5, b: 14.13 });
  assert.deepEqual(M.parseComplex('4i + 3'), { a: 3, b: 4 });
  assert.equal(M.parseComplex(''), null);
  assert.equal(M.parseComplex('abc'), null);
  assert.equal(M.parseComplex('3 + i2'), null);
  assert.equal(M.parseComplex('1/0'), null);

  assert.ok(M.complexEqual(M.parseComplex('0.5'), { a: 0.5, b: 0 }));
  assert.ok(M.complexEqual(M.parseComplex('6 + 2i'), { a: 6, b: 2 }));
});
