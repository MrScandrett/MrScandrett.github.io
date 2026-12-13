import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/impedance-model.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

test('a resistor is the same at every frequency, with no phase shift', () => {
  for (const f of [20, 1000, 20000]) {
    const z = M.deviceZ('resistor', { R: 8 }, f);
    near(M.abs(z), 8, 1e-12, `|Z| at ${f} Hz`);
    near(M.phaseDeg(z), 0, 1e-9, `phase at ${f} Hz`);
  }
});

test('X_L = 2πfL rises with frequency and leads by 90°; X_C = 1/(2πfC) falls and lags by 90°', () => {
  near(M.xL(0.001, 1000), 6.2832, 1e-3, '1 mH at 1 kHz');
  near(M.xC(10e-6, 1000), 15.915, 1e-3, '10 µF at 1 kHz');
  near(M.xL(0.001, 2000) / M.xL(0.001, 1000), 2, 1e-12, 'double f doubles X_L');
  near(M.xC(10e-6, 1000) / M.xC(10e-6, 2000), 2, 1e-12, 'double f halves X_C');
  near(M.phaseDeg(M.zL(0.001, 500)), 90, 1e-9, 'inductor phase');
  near(M.phaseDeg(M.zC(1e-6, 500)), -90, 1e-9, 'capacitor phase');
});

test('series R-L-C: |Z| = √(R² + (X_L − X_C)²), and at resonance Z = R exactly', () => {
  const p = { R: 6, L: 0.002, C: 20e-6 };
  const f = 300;
  const expect = Math.hypot(p.R, M.xL(p.L, f) - M.xC(p.C, f));
  near(M.abs(M.deviceZ('rlc', p, f)), expect, 1e-9, '|Z| formula');
  const f0 = M.resonance(p.L, p.C);
  near(f0, 1 / (2 * Math.PI * Math.sqrt(p.L * p.C)), 1e-9, 'f0');
  const z0 = M.deviceZ('rlc', p, f0);
  near(z0.re, 6, 1e-9, 'real part at f0');
  near(z0.im, 0, 1e-9, 'reactance cancels at f0');
  // anywhere else |Z| is larger
  assert.ok(M.abs(M.deviceZ('rlc', p, f0 * 1.3)) > 6 && M.abs(M.deviceZ('rlc', p, f0 / 1.3)) > 6);
});

test('series adds impedances, parallel adds admittances', () => {
  const a = M.zR(8), b = M.zR(8);
  near(M.series(a, b).re, 16, 1e-12, 'series');
  near(M.parallel(a, b).re, 4, 1e-12, 'parallel');
  near(M.parallel(M.zR(4), M.zR(4), M.zR(4), M.zR(4)).re, 1, 1e-12, 'four 4 Ω in parallel');
});

test('every loudspeaker peaks at its resonance(s) and never dips below 75% of its nominal rating', () => {
  for (const [key, sp] of Object.entries(M.SPEAKERS)) {
    const pts = M.sweep((f) => M.speakerZ(sp, f), 15, 20000, 800);
    const low = pts.filter((p) => p.f < 1000);
    if (sp.fb) {
      // Ported box: two peaks flanking a tuning valley near fb
      const valley = low.filter((p) => p.f > 25 && p.f < 90).reduce((m, p) => (p.mag < m.mag ? p : m));
      near(valley.f / sp.fb, 1, 0.1, `${key} valley sits near fb`);
      const lowerPeak = low.filter((p) => p.f < valley.f).reduce((m, p) => (p.mag > m.mag ? p : m));
      const upperPeak = low.filter((p) => p.f > valley.f).reduce((m, p) => (p.mag > m.mag ? p : m));
      assert.ok(lowerPeak.f < sp.fb && upperPeak.f > sp.fb, `${key} peaks flank fb (${lowerPeak.f.toFixed(1)}, ${upperPeak.f.toFixed(1)})`);
      assert.ok(lowerPeak.mag > 2.5 * sp.nominal && upperPeak.mag > 2.5 * sp.nominal, `${key} both peaks stand well above nominal`);
      assert.ok(valley.mag < lowerPeak.mag * 0.6 && valley.mag < upperPeak.mag * 0.6, `${key} saddle valley is clear`);
      const min = Math.min(...pts.filter((p) => p.f > upperPeak.f).map((p) => p.mag));
      assert.ok(min >= 0.75 * sp.nominal && min <= sp.nominal, `${key} minimum ${min} near nominal ${sp.nominal}`);
    } else {
      const peak = low.reduce((m, p) => (p.mag > m.mag ? p : m));
      near(peak.f / sp.fs, 1, 0.06, `${key} peak sits at fs`);
      const parts = M.speakerParts(sp);
      near(peak.mag, sp.Re + parts.Res, 0.05 * (sp.Re + parts.Res), `${key} peak height Re + Res`);
      assert.ok(peak.mag > 4 * sp.nominal, `${key} resonance peak is several times nominal`);
      const min = Math.min(...pts.filter((p) => p.f > peak.f).map((p) => p.mag));
      assert.ok(min >= 0.75 * sp.nominal && min <= sp.nominal, `${key} minimum ${min} near nominal ${sp.nominal}`);
    }
    // the voice coil's inductance makes it climb in the treble
    assert.ok(M.abs(M.speakerZ(sp, 10000)) > 2 * sp.nominal, `${key} rises in the treble`);
    // at DC it is just the coil's resistance
    near(M.abs(M.speakerZ(sp, 0.5)), sp.Re, 0.5, `${key} near DC`);
  }
});

test('speaker loads: parallel divides, series multiplies, series-parallel keeps one box', () => {
  assert.equal(M.loadZ(2, 8, 'parallel'), 4);
  assert.equal(M.loadZ(3, 8, 'parallel'), 8 / 3);
  assert.equal(M.loadZ(2, 8, 'series'), 16);
  assert.equal(M.loadZ(4, 8, 'sp'), 8);
  assert.ok(Number.isNaN(M.loadZ(3, 8, 'sp')));
  const z = M.speakerZ(M.SPEAKERS.woofer8, 1000);
  near(M.abs(M.loadZc(2, z, 'parallel')), M.abs(z) / 2, 1e-9, 'complex parallel');
});

test('an amplifier is a voltage source: halve the load, double the power and current', () => {
  const a8 = M.ampLoad({ n: 1, z: 8, wiring: 'parallel', ratedW8: 500, ampMin: 4 });
  const a4 = M.ampLoad({ n: 2, z: 8, wiring: 'parallel', ratedW8: 500, ampMin: 4 });
  near(a8.P, 500, 1e-9, 'rated power at 8 Ω');
  near(a4.P, 1000, 1e-9, 'twice the power at 4 Ω');
  near(a4.I / a8.I, 2, 1e-9, 'twice the current');
  near(a4.perBox, 500, 1e-9, 'each box still gets 500 W');
  assert.equal(a4.status, 'ok');
  const a3 = M.ampLoad({ n: 3, z: 8, wiring: 'parallel', ratedW8: 500, ampMin: 4 });
  assert.equal(a3.status, 'danger', 'three 8 Ω boxes (2.7 Ω) on a 4 Ω amp');
  assert.equal(M.ampLoad({ n: 2, z: 8, wiring: 'series', ratedW8: 500, ampMin: 4 }).status, 'quiet');
});

test('bridging: a mic into a preamp loses about 1 dB, and cable length barely matters', () => {
  const s3 = M.chainStats({ source: 'dynamic', input: 'mic', cableM: 3 });
  const s50 = M.chainStats({ source: 'dynamic', input: 'mic', cableM: 50 });
  near(s3.at1k, M.dividerDb(150, 2000), 0.05, 'resistive divider');
  assert.ok(s3.at1k > -1.5 && s3.bridged);
  assert.ok(Math.abs(s50.treble) < 0.3, 'low-Z source: 50 m of cable keeps the treble');
  near(M.rcCorner(150, 50 * M.CABLE_PF_PER_M * 1e-12), 212207, 1, 'RC corner far above hearing');
});

test('a guitar pickup into a mic input loses level and treble; a Hi-Z input or DI keeps it', () => {
  const mic = M.chainStats({ source: 'pickup', input: 'mic', cableM: 3 });
  const hiz = M.chainStats({ source: 'pickup', input: 'hiz', cableM: 3 });
  const di = M.chainStats({ source: 'pickup', input: 'di', cableM: 30 });
  assert.ok(mic.at1k < -15, `mic input level ${mic.at1k}`);
  assert.ok(mic.treble < -12, `mic input treble ${mic.treble}`);
  assert.ok(!mic.bridged);
  assert.ok(Math.abs(hiz.at1k) < 1, `hi-z level ${hiz.at1k}`);
  assert.ok(hiz.peakHz > 3000 && hiz.peakHz < 7000, `pickup resonance ${hiz.peakHz}`);
  assert.ok(hiz.peakDb > 3, 'resonant bump');
  // a DI on stage sends 30 m of cable as well as 3 m does straight into a Hi-Z input
  near(di.treble, hiz.treble, 0.3, 'DI keeps the 3 m tone over 30 m');
});

test('a longer guitar cable lowers the pickup resonance (more capacitance)', () => {
  const peaks = [1, 3, 6, 12, 20].map((m) => M.chainStats({ source: 'pickup', input: 'hiz', cableM: m }).peakHz);
  for (let i = 1; i < peaks.length; i++) assert.ok(peaks[i] < peaks[i - 1], `peaks fall: ${peaks}`);
  // ≈ 1/(2π√(L·C)) for the coil against pickup + cable capacitance
  const C = 120e-12 + 6 * M.CABLE_PF_PER_M * 1e-12;
  near(peaks[2] / M.resonance(2.6, C), 1, 0.12, '6 m peak near the LC resonance');
});

test('constant-resistance 2-way crossover holds |Z| flat at R while branches split lows and highs', () => {
  const fc = 2000;
  const p = M.crossoverPreset(8, fc);
  for (const f of [20, 200, 2000, 10000, 20000]) {
    const z = M.deviceZ('crossover', p, f);
    near(M.abs(z), 8, 1e-9, `|Z| at ${f} Hz`);
    near(M.phaseDeg(z), 0, 1e-9, `phase at ${f} Hz`);
  }
  const bAtFc = M.crossoverBranches(p, fc);
  near(M.abs(bAtFc.woofer), 8 * Math.SQRT2, 1e-9, 'woofer branch at fc');
  near(M.abs(bAtFc.tweeter), 8 * Math.SQRT2, 1e-9, 'tweeter branch at fc');
  assert.ok(M.abs(M.crossoverBranches(p, 200).tweeter) > M.abs(M.crossoverBranches(p, 200).woofer), 'tweeter blocks bass');
  assert.ok(M.abs(M.crossoverBranches(p, 10000).woofer) > M.abs(M.crossoverBranches(p, 10000).tweeter), 'woofer blocks treble');
});

test('cable capacitance types (low-cap, standard, coiled) shift pickup resonance and 5 kHz treble', () => {
  const low = M.chainStats({ source: 'pickup', input: 'hiz', cableM: 6, cablePfPerM: M.CABLE_TYPES.low.pfPerM });
  const std = M.chainStats({ source: 'pickup', input: 'hiz', cableM: 6, cablePfPerM: M.CABLE_TYPES.std.pfPerM });
  const coiled = M.chainStats({ source: 'pickup', input: 'hiz', cableM: 6, cablePfPerM: M.CABLE_TYPES.coiled.pfPerM });
  assert.ok(coiled.peakHz < std.peakHz && std.peakHz < low.peakHz, `peaks order: ${coiled.peakHz} < ${std.peakHz} < ${low.peakHz}`);
  assert.ok(typeof std.at5k === 'number' && typeof std.treble5k === 'number');
  near(std.treble5k, std.at5k - std.at1k, 1e-12, 'treble5k = at5k - at1k');
});

test('damping factor falls sharply when speaker cable resistance increases', () => {
  near(M.dampingFactor(8, 0.05, 0.05), 80, 1e-9, 'thick short speaker cable');
  near(M.dampingFactor(8, 0.05, 0.75), 10, 1e-9, 'thin long speaker cable');
});

test('speakerMotion: sealed peaks at fs with zero port; ported cone dips at fb while port peaks', () => {
  const sealed = M.SPEAKERS.woofer8;
  const mAtFs = M.speakerMotion(sealed, sealed.fs);
  const mHigh = M.speakerMotion(sealed, 400);
  assert.equal(mAtFs.port, 0);
  assert.ok(mAtFs.cone > mHigh.cone * 2, `sealed cone excursion peaks at fs (${mAtFs.cone} vs ${mHigh.cone})`);

  const ported = M.SPEAKERS.ported8;
  const mAtFb = M.speakerMotion(ported, ported.fb);
  const mLowPeak = M.speakerMotion(ported, 28);
  const mHighPeak = M.speakerMotion(ported, 75);
  assert.ok(mAtFb.port > 0.9, `ported air velocity peaks near fb (${mAtFb.port})`);
  assert.ok(mAtFb.cone < mLowPeak.cone * 0.7 && mAtFb.cone < mHighPeak.cone * 0.7,
    `ported cone freezes at fb (${mAtFb.cone} vs ${mLowPeak.cone}, ${mHighPeak.cone})`);
});

test('crossoverSplit divides power 50/50 at fc and routes bass to woofer / treble to tweeter', () => {
  const p = M.crossoverPreset(8, 2000);
  const atFc = M.crossoverSplit(p, 2000);
  near(atFc.wooferFrac, 0.5, 1e-9, '50% woofer at fc');
  near(atFc.tweeterFrac, 0.5, 1e-9, '50% tweeter at fc');
  near(atFc.wooferDb, -3.01, 0.05, '-3 dB woofer at fc');
  near(atFc.tweeterDb, -3.01, 0.05, '-3 dB tweeter at fc');
  const low = M.crossoverSplit(p, 200);
  const high = M.crossoverSplit(p, 10000);
  assert.ok(low.wooferFrac > 0.95, `woofer dominates at 200 Hz (${low.wooferFrac})`);
  assert.ok(high.tweeterFrac > 0.95, `tweeter dominates at 10 kHz (${high.tweeterFrac})`);
});

test('ampLoadCable and branchCurrents capture wire heat loss, damping collapse, and Kirchhoff split', () => {
  const thick = M.ampLoadCable({ n: 2, z: 8, wiring: 'parallel', ratedW8: 500, ampMin: 4, rCable: M.SPEAKER_CABLES.awg12.rCable });
  const thin = M.ampLoadCable({ n: 2, z: 8, wiring: 'parallel', ratedW8: 500, ampMin: 4, rCable: M.SPEAKER_CABLES.awg22.rCable });
  assert.ok(thin.Pcable > thick.Pcable * 10, `thin cable wastes much more power (${thin.Pcable} vs ${thick.Pcable})`);
  assert.ok(thin.damping < thick.damping * 0.2, `damping collapses on thin cable (${thin.damping} vs ${thick.damping})`);
  assert.ok(thin.cableWarn && !thick.cableWarn);

  const par = M.branchCurrents(4, 20, 'parallel');
  assert.equal(par.trunkI, 20);
  assert.equal(par.boxI, 5);
  const ser = M.branchCurrents(4, 20, 'series');
  assert.equal(ser.trunkI, 20);
  assert.equal(ser.boxI, 20);
  const sp = M.branchCurrents(4, 20, 'sp');
  assert.equal(sp.trunkI, 20);
  assert.equal(sp.boxI, 10);
});

test('humbucker pickup has a lower resonant peak than single-coil on the same cable', () => {
  const sc = M.chainStats({ source: 'pickup', input: 'hiz', cableM: 6, cablePfPerM: 100 });
  const hb = M.chainStats({ source: 'humbucker', input: 'hiz', cableM: 6, cablePfPerM: 100 });
  assert.ok(hb.peakHz && sc.peakHz && hb.peakHz < sc.peakHz, `humbucker peak ${hb.peakHz} < single-coil ${sc.peakHz}`);
});
