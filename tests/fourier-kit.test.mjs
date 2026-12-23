import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// FourierKit is a classic browser script; it only touches window.matchMedia at load time.
const sandbox = { window: { matchMedia: () => ({ matches: false }) }, Math, Float32Array, Float64Array };
vm.runInNewContext(fs.readFileSync('assets/js/lessons/fourier-kit.js', 'utf8') + '\nthis.FourierKit = FourierKit;', sandbox);
const K = sandbox.FourierKit;

const series = (type, count, x, duty) => {
  const wave = K.WAVES[type];
  return K.sumAt(K.terms(type, count, duty), x, wave.dc(duty));
};

test('wrap puts angles in (−π, π]', () => {
  for (const a of [-10, -Math.PI / 2, 0, 1, 3 * Math.PI, 7.5]) {
    const w = K.wrap(a);
    assert.ok(w > -Math.PI - 1e-12 && w <= Math.PI + 1e-12, `wrap(${a}) = ${w}`);
    assert.ok(Math.abs(Math.sin(w) - Math.sin(a)) < 1e-12 && Math.abs(Math.cos(w) - Math.cos(a)) < 1e-12);
  }
});

test('square wave: odd harmonics only, amplitude 4/(nπ)', () => {
  assert.equal(K.WAVES.square.harmonic(2), null);
  assert.ok(Math.abs(K.WAVES.square.harmonic(3).amp - 4 / (3 * Math.PI)) < 1e-15);
  assert.deepEqual(Array.from(K.terms('square', 4), (h) => h.n), [1, 3, 5, 7]);
});

test('every wave converges to its own target away from the jumps', () => {
  // all at least 0.2 from any jump (square/saw at 0 and ±π, the 30% pulse at ±0.3π ≈ ±0.94)
  const xs = [0.4, 1.3, 1.9, 2.6, -0.6, -2.2];
  for (const type of Object.keys(K.WAVES)) {
    const wave = K.WAVES[type];
    for (const x of xs) {
      const got = series(type, 300, x, 0.3);
      const want = wave.target(x, 0.3);
      assert.ok(Math.abs(got - want) < 0.02, `${type} at x=${x}: series ${got.toFixed(4)} vs target ${want.toFixed(4)}`);
    }
  }
});

test('Gibbs: the square wave overshoots by ~8.95% of the jump, however many terms', () => {
  for (const N of [20, 80, 200]) {
    let peak = 0;
    for (let i = 1; i <= 400; i++) peak = Math.max(peak, series('square', N, (i / 400) * (Math.PI / N) * 2, 0));
    const overshoot = ((peak - 1) / 2) * 100;          // percent of the jump from −1 to 1
    assert.ok(Math.abs(overshoot - 8.95) < 0.15, `N=${N}: overshoot ${overshoot.toFixed(3)}%`);
  }
});

test('Parseval: square-wave energy in the harmonics adds up to the wave\'s power', () => {
  // mean of f² over a period is 1 for a ±1 square wave; Σ amp²/2 must approach it.
  // terms() stops at n = 400, so the missing tail is (8/π²)·Σ_{odd n>400} 1/n² ≈ 8/(π²·800).
  const energy = K.terms('square', 4000).reduce((sum, h) => sum + (h.amp * h.amp) / 2, 0);
  const tail = 8 / (Math.PI * Math.PI * 800);
  assert.ok(Math.abs(energy + tail - 1) < 1e-5, `Σ amp²/2 = ${energy}, tail ≈ ${tail}`);
});

test('2D complex DFT + evalEpicycles reconstructs every preset contour and preserves Parseval energy', () => {
  const M = 128;
  for (const name of Object.keys(K.PRESET_CONTOURS)) {
    const pts = K.resampleClosedPath(K.PRESET_CONTOURS[name](), M);
    const coeffs = K.sortEpicycles(K.complexDFT(pts), 'amp');
    assert.equal(coeffs.length, M);

    const spatialPower = pts.reduce((s, p) => s + p.x * p.x + p.y * p.y, 0) / M;
    const freqPower = coeffs.reduce((s, c) => s + c.amp * c.amp, 0);
    assert.ok(Math.abs(spatialPower - freqPower) < 1e-10, `${name}: Parseval mismatch ${spatialPower} vs ${freqPower}`);

    for (let m = 0; m < M; m += 11) {
      const t = (m / M) * K.TAU;
      const got = K.evalEpicycles(coeffs, t, M);
      assert.ok(Math.hypot(got.x - pts[m].x, got.y - pts[m].y) < 1e-9, `${name} sample ${m} mismatch`);
    }
  }
});

test('windingCenter peaks at embedded frequency and vanishes at orthogonal frequencies', () => {
  const N = 256;
  const samples = new Float64Array(N);
  for (let j = 0; j < N; j++) samples[j] = Math.cos(K.TAU * 3 * (j / N));
  const hit = K.windingCenter(samples, 3);
  const miss = K.windingCenter(samples, 2);
  assert.ok(Math.abs(hit.re - 0.5) < 1e-10 && Math.abs(hit.mag - 0.5) < 1e-10);
  assert.ok(miss.mag < 1e-10);
});

test('heat equation solver preserves DC average and obeys n² decay rate', () => {
  const N = 256;
  const samples = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const x = (i / N) * K.TAU;
    samples[i] = 0.4 + 0.8 * Math.sin(x) + 0.6 * Math.cos(3 * x);
  }
  const model = K.heatAnalyse(samples, 20);
  assert.ok(Math.abs(model.dc - 0.4) < 1e-10);
  const alpha = 0.1, t = 0.5;
  const a1 = K.heatModeAmp(model, 1, t, alpha);
  const a3 = K.heatModeAmp(model, 3, t, alpha);
  assert.ok(Math.abs(a1 - 0.8 * Math.exp(-alpha * 1 * t)) < 1e-10);
  assert.ok(Math.abs(a3 - 0.6 * Math.exp(-alpha * 9 * t)) < 1e-10);
  // Spatial average remains DC for any t > 0
  let avg = 0;
  for (let i = 0; i < N; i++) avg += K.evalHeat(model, (i / N) * K.TAU, t, alpha);
  avg /= N;
  assert.ok(Math.abs(avg - model.dc) < 1e-9);
});

test('gibbsFactor: Fejer eliminates square-wave overshoot and Lanczos shrinks it below 2%', () => {
  const N = 40;
  const maxHarm = 2 * N - 1;
  const rawTerms = K.terms('square', N);
  const evalWindowed = (mode, x) => {
    let s = 0;
    for (const h of rawTerms) {
      s += K.gibbsFactor(mode, h.n, maxHarm) * h.amp * Math.sin(h.n * x + h.phase);
    }
    return s;
  };
  let peakFejer = 0, peakLanczos = 0;
  for (let i = 1; i <= 600; i++) {
    const x = (i / 600) * Math.PI;
    peakFejer = Math.max(peakFejer, evalWindowed('fejer', x));
    peakLanczos = Math.max(peakLanczos, evalWindowed('lanczos', x));
  }
  assert.ok(peakFejer <= 1.0001, `Fejer peak was ${peakFejer}`);
  const lanczosOvershootPct = ((peakLanczos - 1) / 2) * 100;
  assert.ok(lanczosOvershootPct < 2.0, `Lanczos overshoot was ${lanczosOvershootPct}%`);
});
