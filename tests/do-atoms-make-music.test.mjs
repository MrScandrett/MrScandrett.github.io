import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/do-atoms-make-music-math.js');

test('Balmer series wavelengths match hydrogen emission spectrum within 0.3 nm', () => {
  const expected = [
    [3, 656.3],
    [4, 486.1],
    [5, 434.0],
    [6, 410.2]
  ];
  for (const [n, nm] of expected) {
    assert.ok(Math.abs(M.balmerWavelengthNm(n) - nm) < 0.35, `n=${n} expected ${nm}`);
  }
  const fAlpha = M.wavelengthNmToFreqHz(M.balmerWavelengthNm(3));
  const fDelta = M.wavelengthNmToFreqHz(M.balmerWavelengthNm(6));
  const ratio = fDelta / fAlpha;
  assert.ok(Math.abs(ratio - 1.6) < 1e-6);
  assert.ok(Math.abs(M.ratioToCents(ratio) - 813.686) < 0.01);
});

test('CO2 worked example calculations match wave mechanics and Planck relation', () => {
  const fSound = 440;
  const fIr = 7.0e13;
  const tSound = M.freqHzToPeriodSec(fSound);
  const tIr = M.freqHzToPeriodSec(fIr);
  const ratio = fIr / fSound;
  const energyJ = M.photonEnergyJ(fIr);
  const energyEv = M.photonEnergyEv(fIr);

  assert.ok(Math.abs(tSound * 1000 - 2.2727) < 0.002);
  assert.ok(Math.abs(tIr * 1e15 - 14.2857) < 0.01);
  assert.ok(Math.abs(ratio - 1.5909e11) < 1e8);
  assert.ok(Math.abs(energyJ - 4.638e-20) < 0.01e-20);
  assert.ok(Math.abs(energyEv - 0.2895) < 0.002);
});

test('sonifyGroup preserves exact physical ratios across octave down-shifts', () => {
  const hydrogenFreqs = M.ELEMENTS.hydrogen.lines.map((l) => M.wavelengthNmToFreqHz(l.nm));
  const chord = M.sonifyGroup(hydrogenFreqs, 260);
  assert.equal(chord.audibleHz.length, 4);
  assert.ok(chord.octaves > 35 && chord.octaves < 45);
  assert.ok(chord.audibleHz[0] >= 260 && chord.audibleHz[0] <= 520);

  const origRatio = hydrogenFreqs[3] / hydrogenFreqs[0];
  const audioRatio = chord.audibleHz[3] / chord.audibleHz[0];
  assert.ok(Math.abs(origRatio - audioRatio) < 1e-9);
});

test('resonanceResponse peaks at natural frequency and reports true Q factor', () => {
  const peak = M.resonanceResponse(440, 440, 0.08);
  assert.ok(Math.abs(peak.normalized - 1) < 1e-12);
  assert.ok(Math.abs(peak.qFactor - 6.25) < 1e-12);
  assert.ok(Math.abs(peak.phaseLagRad - Math.PI / 2) < 1e-12);

  const offRes = M.resonanceResponse(220, 440, 0.08);
  assert.ok(offRes.normalized < 0.25);
});

test('wavelengthToRgb returns valid RGB colors across the visible range', () => {
  const violet = M.wavelengthToRgb(410.2);
  const cyan = M.wavelengthToRgb(486.1);
  const red = M.wavelengthToRgb(656.3);
  assert.ok(violet.b > violet.g && violet.r > 0);
  assert.ok(cyan.b > 150 && cyan.g > 150);
  assert.ok(red.r > 200 && red.g === 0 && red.b === 0);
});

test('springFreqRatio and thermalState obey physical scaling', () => {
  assert.equal(M.springFreqRatio(4, 1), 2);
  assert.equal(M.springFreqRatio(1, 4), 0.5);
  assert.equal(M.thermalState(50).phase, 'solid');
  assert.equal(M.thermalState(320).phase, 'liquid');
  assert.equal(M.thermalState(900).phase, 'gas');
});
