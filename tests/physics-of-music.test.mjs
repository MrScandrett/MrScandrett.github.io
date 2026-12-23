import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/physics-of-music-math.js');

test('string physics matches classical guitar low E worked example', () => {
  // L = 0.65 m, f1 = 82.4 Hz => v = 2 * 0.65 * 82.4 = 107.12 m/s
  // With mu = 0.0063 kg/m, T = v^2 * mu = 72.2905 N
  const mu = 0.0063;
  const vTarget = 107.12;
  const T = vTarget * vTarget * mu;
  const v = M.stringWaveSpeed(T, mu);
  assert.ok(Math.abs(v - 107.12) < 1e-6);
  const f1 = M.stringFundamental(0.65, T, mu);
  const f2 = M.stringHarmonicFreq(2, 0.65, T, mu);
  const f3 = M.stringHarmonicFreq(3, 0.65, T, mu);
  assert.ok(Math.abs(f1 - 82.4) < 0.01);
  assert.ok(Math.abs(f2 - 164.8) < 0.01);
  assert.ok(Math.abs(f3 - 247.2) < 0.01);
});

test('freqToPitchInfo maps concert A4 and A3 accurately', () => {
  const a4 = M.freqToPitchInfo(440);
  assert.equal(a4.midi, 69);
  assert.equal(a4.noteName, 'A4');
  assert.equal(a4.cents, 0);

  const a3 = M.freqToPitchInfo(220);
  assert.equal(a3.midi, 57);
  assert.equal(a3.noteName, 'A3');
  assert.equal(a3.cents, 0);

  const e2 = M.freqToPitchInfo(82.41);
  assert.equal(e2.midi, 40);
  assert.equal(e2.noteName, 'E2');
  assert.equal(e2.cents, 0);
});

test('pluckModeWeight suppresses harmonics whose nodes sit at pluck position', () => {
  assert.equal(M.pluckModeWeight(2, 0.5), 0);
  assert.equal(M.pluckModeWeight(4, 0.5), 0);
  assert.equal(M.pluckModeWeight(3, 1 / 3), 0);
  assert.ok(Math.abs(M.pluckModeWeight(1, 0.5) - 1) < 1e-12);
});

test('ratioToCents calculates standard Just, Pythagorean, and comma values', () => {
  assert.ok(Math.abs(M.ratioToCents(3 / 2) - 701.955) < 0.002);
  assert.ok(Math.abs(M.ratioToCents(5 / 4) - 386.314) < 0.002);
  assert.ok(Math.abs(M.ratioToCents(81 / 64) - 407.820) < 0.002);
  assert.ok(Math.abs(M.ratioToCents(531441 / 524288) - 23.460) < 0.002);
});

test('getIntervalMetrics distinguishes Just purity from 12-TET beating', () => {
  const justThird = M.getIntervalMetrics('major-third', 'just', 220);
  const tetThird = M.getIntervalMetrics('major-third', 'tet', 220);
  const pythComma = M.getIntervalMetrics('pythagorean-comma', 'pythagorean', 220);
  assert.equal(justThird.beatHz, 0);
  assert.ok(tetThird.beatHz > 6);
  assert.ok(Math.abs(tetThird.deltaCents) < 1e-9);
  assert.ok(justThird.deltaCents < -13);
  assert.ok(pythComma.beatHz > 2.5);
});

test('oscillatorResponse and interferenceAmplitude match analytical theory', () => {
  const resPeak = M.oscillatorResponse(440, 440, 0.08);
  assert.ok(Math.abs(resPeak.normalized - 1) < 1e-12);
  assert.ok(Math.abs(resPeak.qFactor - 6.25) < 1e-12);
  assert.ok(Math.abs(resPeak.phaseLagRad - Math.PI / 2) < 1e-12);

  assert.equal(M.interferenceAmplitude(0), 1);
  assert.equal(M.interferenceAmplitude(Math.PI), 0);
});
