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

test('shiftByOctaves scales Perseus black hole sound wave +57 octaves to B-flat 4', () => {
  const perseus = M.COSMIC_SOURCES.perseus.baseFreqHz;
  const shifted = M.shiftByOctaves(perseus, 57);
  assert.ok(Math.abs(shifted - 466.16) < 1.0, `expected ~466.16 Hz, got ${shifted}`);
  const restored = M.shiftByOctaves(shifted, -57);
  assert.ok(Math.abs(restored - perseus) / perseus < 1e-12);
});

test('plasmaFrequencyHz matches electron plasma oscillation law', () => {
  assert.equal(M.plasmaFrequencyHz(0.09), 2694);
  assert.ok(Math.abs(M.plasmaFrequencyHz(0.08) - 2539.93) < 0.2);
  assert.equal(M.plasmaFrequencyHz(0), 0);
});

test('gwChirpParams scales inversely with binary black hole mass', () => {
  const gw150914 = M.gwChirpParams(65);
  assert.ok(Math.abs(gw150914.peakHz - 250) < 1e-6);
  assert.ok(Math.abs(gw150914.startHz - 35) < 0.1);
  assert.ok(Math.abs(gw150914.iscoHz - 67.646) < 0.05);

  const halfMass = M.gwChirpParams(32.5);
  assert.ok(Math.abs(halfMass.peakHz - 2 * gw150914.peakHz) < 1e-6);
});

test('orbitalFreqHz and TRAPPIST-1 sonification preserve orbital resonance ratios', () => {
  const periods = M.COSMIC_SOURCES.trappist.planets.map((p) => p.periodDays);
  const freqs = periods.map((d) => M.orbitalFreqHz(d));
  const chord = M.sonifyGroup(freqs, 170);
  assert.equal(chord.audibleHz.length, 7);

  const origBC = freqs[0] / freqs[1];
  const audioBC = chord.audibleHz[0] / chord.audibleHz[1];
  assert.ok(Math.abs(origBC - 1.6029) < 0.01);
  assert.ok(Math.abs(origBC - audioBC) < 1e-9);

  const origDE = freqs[2] / freqs[3];
  const audioDE = chord.audibleHz[2] / chord.audibleHz[3];
  assert.ok(Math.abs(origDE - 1.5068) < 0.01);
  assert.ok(Math.abs(origDE - audioDE) < 1e-9);
});

test('FREQUENCY_LADDER spans 16 strictly ascending rungs from Perseus to X-rays', () => {
  assert.equal(M.FREQUENCY_LADDER.length, 16);
  assert.ok(M.FREQUENCY_LADDER[0].freqHz < 1e-14);
  assert.ok(M.FREQUENCY_LADDER[15].freqHz > 1e18);
  for (let i = 1; i < M.FREQUENCY_LADDER.length; i++) {
    assert.ok(
      M.FREQUENCY_LADDER[i].freqHz > M.FREQUENCY_LADDER[i - 1].freqHz,
      `rung ${i} (${M.FREQUENCY_LADDER[i].id}) must exceed rung ${i - 1}`
    );
  }
});
