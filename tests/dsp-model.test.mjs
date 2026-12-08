import test from 'node:test';
import assert from 'node:assert/strict';
import DSP from '../assets/js/lessons/dsp-model.js';

test('aliasing and Nyquist foldover calculations', () => {
  assert.equal(DSP.nyquistLimit(20), 10);
  assert.equal(DSP.aliasFreq(3, 20), 3);
  assert.equal(DSP.aliasFreq(10, 20), -10);
  assert.equal(DSP.aliasFreq(17, 20), -3);
  assert.equal(DSP.aliasFreq(19, 20), -1);
  assert.equal(DSP.aliasFreq(20, 20), 0);

  assert.equal(DSP.isAliased(9, 20), false);
  assert.equal(DSP.isAliased(10, 20), false);
  assert.equal(DSP.isAliased(11, 20), true);

  const cd = DSP.workedNyquistCase(44100, 12000, 27000);
  assert.equal(cd.nyquistHz, 22050);
  assert.equal(cd.musicSafe, true);
  assert.equal(cd.noiseAliased, true);
  assert.equal(cd.aliasHz, 17100);
  assert.equal(cd.requiredFsHz, 54000);
});

test('anti-aliasing analog LPF passes below Nyquist and attenuates above', () => {
  assert.ok(DSP.antiAliasGain(2, 20) > 0.99);
  assert.ok(DSP.antiAliasGain(18, 20) < 0.1);
});

test('quantization levels, SNR, headroom, and TPDF dither', () => {
  assert.equal(DSP.quantLevels(1), 2);
  assert.equal(DSP.quantLevels(3), 8);
  assert.equal(DSP.quantLevels(16), 65536);

  assert.ok(Math.abs(DSP.theoreticalSnrDb(16) - 98.08) < 0.05);
  assert.ok(Math.abs(DSP.stereoMinuteMB(16, 44100) - 10.584) < 0.01);

  const q1 = DSP.quantize(0.25, 1);
  assert.equal(q1, 0.5);
  const qNeg = DSP.quantize(-0.25, 1);
  assert.equal(qNeg, -0.5);

  const amps = [100, 0, 0, 0, 0, 0, 0, 0];
  const full = DSP.measuredSnrDb(amps, 4, 0, false);
  const quiet = DSP.measuredSnrDb(amps, 4, -18, false);
  const dithered = DSP.measuredSnrDb(amps, 4, 0, true);

  assert.ok(Number.isFinite(full.snrDb) && full.snrDb > 20);
  assert.ok(quiet.snrDb < full.snrDb - 10);
  assert.ok(quiet.enob < full.enob - 1.5);
  assert.ok(Number.isFinite(dithered.snrDb));
});

test('RBJ biquad responses match Butterworth cutoffs, peaking gain, and notch depth', () => {
  assert.ok(Math.abs(DSP.biquadDb('peaking', 1000, 1000, 1.4, 6, 48000) - 6) < 0.01);
  assert.ok(Math.abs(DSP.biquadDb('peaking', 100, 1000, 1.4, 6, 48000)) < 0.1);

  const lpAtFc = DSP.biquadDb('lowpass', 2000, 2000, DSP.BUTTER, 0, 48000);
  assert.ok(Math.abs(lpAtFc - (-3.01)) < 0.06);

  const hpAtFc = DSP.biquadDb('highpass', 250, 250, DSP.BUTTER, 0, 48000);
  assert.ok(Math.abs(hpAtFc - (-3.01)) < 0.06);

  const notchAt60 = DSP.biquadDb('notch', 60, 60, DSP.NOTCH_Q, 0, 48000);
  const notchAt392 = DSP.biquadDb('notch', 392, 60, DSP.NOTCH_Q, 0, 48000);
  assert.ok(notchAt60 < -30);
  assert.ok(Math.abs(notchAt392) < 0.05);

  const r12 = DSP.rescueResponseDb(2000, { hpHz: 0, lpHz: 2000, slope: 12, notchOn: false }, 48000);
  const r24 = DSP.rescueResponseDb(2000, { hpHz: 0, lpHz: 2000, slope: 24, notchOn: false }, 48000);
  assert.ok(Math.abs(r24 - 2 * r12) < 0.01);
});

test('all three rescue scenarios fail flat and pass with clean cutoffs', () => {
  const passingCfgs = {
    studio:  { hpHz: 270, lpHz: 2200, slope: 12, notchOn: false },
    outdoor: { hpHz: 190, lpHz: 2300, slope: 24, notchOn: true },
    vinyl:   { hpHz: 210, lpHz: 2000, slope: 24, notchOn: false }
  };

  for (const sc of DSP.RESCUE_SCENARIOS) {
    const flat = DSP.evaluateRescue(sc, { hpHz: 0, lpHz: 0, slope: 12, notchOn: false }, 48000);
    assert.equal(flat.passed, false, `${sc.id} should fail with filters off`);

    const solved = DSP.evaluateRescue(sc, passingCfgs[sc.id], 48000);
    assert.equal(solved.passed, true, `${sc.id} should pass with target cutoffs (hum=${solved.humDb.toFixed(1)}, hiss=${solved.hissDb.toFixed(1)}, mel=${solved.melodyLossDb.toFixed(1)})`);
  }
});

test('musical pitch naming helper maps concert pitches accurately', () => {
  assert.equal(DSP.noteFromHz(220), 'A3');
  assert.equal(DSP.noteFromHz(440), 'A4');
  assert.equal(DSP.noteFromHz(392), 'G4');
});
