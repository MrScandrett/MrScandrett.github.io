import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freeCircleExact, circleRadialModes, freeSquareModes, polarRitz, squareBoltedModes, SQUARE_TRUST,
  hexBoltedModes, HEX_TRUST, freqToNote,
  buildPlate, modalForces, steadyAmplitude, relaxAmplitude, besselJ, faradayWavenumber, MATERIALS
} from '../assets/js/cymatics/plate-physics.mjs';
import { GrainBed, takeoff, flightTime, driftDistance, G } from '../assets/js/cymatics/granular.mjs';

const rel = (a, b) => Math.abs(a / b - 1);

test('Bessel J matches tabulated values', () => {
  assert.ok(Math.abs(besselJ(0, 1) - 0.7651976866) < 1e-9);
  assert.ok(Math.abs(besselJ(1, 1) - 0.4400505857) < 1e-9);
  assert.ok(Math.abs(besselJ(0, 2.404825558)) < 1e-8, 'first zero of J0');
});

test('free circular plate: Ritz matches the exact Bessel frequency equation', () => {
  for (let n = 0; n <= 5; n++) {
    const exact = freeCircleExact(n, 0.3, 3);
    const ritz = circleRadialModes(n, { nu: 0.3, clamp: false, degree: 30 }).slice(0, 3);
    exact.forEach((k, i) => assert.ok(rel(Math.sqrt(ritz[i].eig), k * k) < 1e-5, `n=${n} s=${i}: ${Math.sqrt(ritz[i].eig)} vs ${k * k}`));
  }
  // Leissa (1969): free circular plate, ν = 0.3, λ² = 5.358 for two nodal diameters
  assert.ok(rel(freeCircleExact(2, 0.3, 1)[0] ** 2, 5.358) < 1e-3);
});

test('free square plate matches Leissa’s values (ν = 0.3)', () => {
  // λ² = ωa²√(ρh/D) with a the full side; our eigenvalue uses the half side
  const lam2 = freeSquareModes({ nu: 0.3, degree: 24 }).slice(0, 5).map(m => 4 * Math.sqrt(m.eig));
  [13.468, 19.596, 24.270, 34.801, 34.801].forEach((v, i) => assert.ok(rel(lam2[i], v) < 1e-3, `mode ${i}: ${lam2[i]}`));
});

test('polar solver on a disk reproduces the clamped-annulus circle solver', () => {
  for (const n of [0, 3]) {
    const polar = polarRitz({ nu: 0.29, bolt: 0.05, rho: () => 1, rmax: 1, harmonics: [{ n, trig: 'c' }], degree: 20, sectors: [[0, Math.PI / 2, 4]] });
    const radial = circleRadialModes(n, { nu: 0.29, bolt: 0.05 });
    for (let i = 0; i < 3; i++) assert.ok(rel(polar[i].eig, radial[i].eig) < 1e-6, `n=${n} s=${i}`);
  }
});

test('bolted square plate is converged in the range the lesson trusts', () => {
  const a = squareBoltedModes({ nu: 0.29, bolt: 0.05, harmonics: 12, degree: 16 });
  const b = squareBoltedModes({ nu: 0.29, bolt: 0.05, harmonics: 14, degree: 19 });
  for (const [sym, last] of Object.entries(SQUARE_TRUST)) {
    const ca = a.filter(m => m.sym === sym), cb = b.filter(m => m.sym === sym);
    // frequency ∝ √eig, so 1e-3 here is 0.05% in hertz
    for (let i = 0; i <= last; i++) assert.ok(rel(ca[i].eig, cb[i].eig) < 1e-3, `${sym} #${i}: ${ca[i].eig} vs ${cb[i].eig}`);
  }
});

test('clamping the bolt can only raise each frequency (Rayleigh’s constraint theorem)', () => {
  for (const n of [0, 1, 2, 5]) {
    const rigid = n <= 1 ? [0] : [];
    const free = [...rigid, ...circleRadialModes(n, { nu: 0.3, clamp: false }).map(m => m.eig)];
    const bolted = circleRadialModes(n, { nu: 0.3, bolt: 0.05 }).map(m => m.eig);
    for (let i = 0; i < 5; i++) assert.ok(bolted[i] >= free[i] * (1 - 1e-5), `n=${n} #${i}`);
  }
});

test('frequencies scale like real plates: f ∝ h, f ∝ 1/L², f ∝ √(E/ρ(1−ν²))', () => {
  const base = buildPlate({ shape: 'circle', material: 'steel', size: 0.24, thickness: 0.0008 });
  const thick = buildPlate({ shape: 'circle', material: 'steel', size: 0.24, thickness: 0.0016 });
  assert.ok(rel(thick.modes[0].f, 2 * base.modes[0].f) < 1e-9);
  const big = buildPlate({ shape: 'circle', material: 'steel', size: 0.48, thickness: 0.0008, boltDiameter: 0.024 });
  assert.ok(rel(big.modes[0].f, base.modes[0].f / 4) < 1e-9);
  // steel and aluminium have nearly the same E/ρ, so nearly the same pitch
  const al = buildPlate({ shape: 'circle', material: 'aluminum', size: 0.24, thickness: 0.0008 });
  const ratio = Math.sqrt((MATERIALS.aluminum.E / MATERIALS.aluminum.rho / (1 - MATERIALS.aluminum.nu ** 2)) / (MATERIALS.steel.E / MATERIALS.steel.rho / (1 - MATERIALS.steel.nu ** 2)));
  assert.ok(Math.abs(al.modes[2].f / base.modes[2].f - ratio) < 0.02, 'only ν changes the mode shape');
});

test('a centred driver can only excite modes that move the centre of mass', () => {
  const sq = buildPlate({ shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008 });
  for (const m of sq.modes) {
    if (m.sym === 'A1') continue;
    assert.equal(m.participation, 0, `${m.sym} mode at ${m.f.toFixed(1)} Hz`);
  }
  assert.ok(sq.modes.some(m => m.sym === 'A1' && Math.abs(m.participation) > 0.1));
  const ci = buildPlate({ shape: 'circle', material: 'steel', size: 0.24, thickness: 0.0008 });
  for (const m of ci.modes) if (m.n > 0) assert.equal(m.participation, 0);
  // a bow at the edge reaches the others
  const F = modalForces(sq, 2 * Math.PI * sq.modes[0].f, { type: 'bow', amplitude: 1, x: 1, y: 0.4 });
  assert.ok(Math.abs(F[0]) > 0);
});

test('mass-normalised modes: ∫ρh φ² dA = 1 on the display grid', () => {
  const ci = buildPlate({ shape: 'circle', material: 'brass', size: 0.2, thickness: 0.001 });
  const m = ci.modes[4], N = ci.N, cell = (2 * ci.s / (N - 1)) ** 2;
  let sum = 0;
  for (let k = 0; k < N * N; k++) {
    const x = ci.coords[k % N], y = ci.coords[Math.floor(k / N)];
    if (x * x + y * y <= 1) sum += ci.rhoH * (m.grid[k] * m.scale) ** 2 * cell;
  }
  assert.ok(Math.abs(sum - 1) < 0.03, `${sum}`);
});

test('a driven mode rings up to F/(2ζω²) with time constant 1/(ζω)', () => {
  const w = 2 * Math.PI * 300, zeta = 1 / 600, F = 1;
  const [re, im] = steadyAmplitude(F, w, w, zeta);
  assert.ok(Math.abs(re) < 1e-12 && rel(Math.abs(im), F / (2 * zeta * w * w)) < 1e-12);
  let A = [0, 0];
  const tau = 1 / (zeta * w), dt = tau / 50;
  for (let i = 0; i < 50; i++) A = relaxAmplitude(A, F, w, w, zeta, dt);
  assert.ok(rel(Math.hypot(...A) / Math.abs(im), 1 - Math.exp(-1)) < 1e-3, 'one time constant reaches 63%');
  for (let i = 0; i < 2000; i++) A = relaxAmplitude(A, F, w, w * 1.01, zeta, dt);
  const ss = steadyAmplitude(F, w, w * 1.01, zeta);
  assert.ok(Math.hypot(A[0] - ss[0], A[1] - ss[1]) < 1e-6 * Math.hypot(...ss), 'settles to the detuned steady state');
});

test('a grain lifts off only when plate acceleration exceeds g', () => {
  const w = 2 * Math.PI * 200;
  assert.equal(takeoff(0.99 * G / (w * w), w), null);
  const t = takeoff(4 * G / (w * w), w);
  assert.ok(rel(t.gamma, 4) < 1e-12);
  assert.ok(rel(t.v0, w * 4 * G / (w * w) * Math.sqrt(1 - 1 / 16)) < 1e-12);
  assert.ok(rel(t.flight, 2 * t.v0 / G) < 1e-12);
});

test('air drag kills a light powder’s sideways hop but only trims sand’s', () => {
  const v0 = 0.5, vacuum = driftDistance(1, flightTime(v0, Infinity), Infinity);
  assert.ok(rel(vacuum, 2 * v0 / G) < 1e-12);
  const reach = vt => driftDistance(1, flightTime(v0, vt / G), vt / G) / vacuum;
  assert.ok(reach(2.0) > 0.7, `sand keeps ${reach(2.0)}`);
  assert.ok(reach(0.03) < 0.05, `powder keeps ${reach(0.03)}`);
});

function stripeField(A0, s = 0.12, N = 81) {
  // standing wave with nodes at x = ±0.5: |W| = A0|cos(πx)|
  const re = new Float32Array(N * N), im = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) re[j * N + i] = A0 * Math.cos(Math.PI * (-1 + 2 * i / (N - 1)));
  return { N, re, im, s };
}

function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

test('sand collects in the quiet bands around nodal lines; louder drive, thinner bands', () => {
  const omega = 2 * Math.PI * 400;
  const widths = [];
  for (const gammaMax of [150, 400]) {
    const field = stripeField(gammaMax * G / (omega * omega));
    const bed = new GrainBed({ count: 600, inside: (x, y) => Math.abs(x) <= 1 && Math.abs(y) <= 1, spawn: r => [r() * 2 - 1, r() * 2 - 1], rng: seeded(7) });
    for (let i = 0; i < 1200; i++) bed.step(1 / 60, { field, omega });
    const nearNode = bed.grains.filter(g => Math.abs(Math.abs(g.x) - 0.5) < 0.12).length / bed.grains.length;
    assert.ok(nearNode > 0.8, `Γmax=${gammaMax}: ${nearNode}`);
    widths.push(bed.grains.reduce((s, g) => s + Math.abs(Math.abs(g.x) - 0.5), 0) / bed.grains.length);
  }
  assert.ok(widths[1] < widths[0], `bands ${widths}`);
});

test('fine powder goes to the antinodes in air and to the nodes in a vacuum (Faraday 1831)', () => {
  const omega = 2 * Math.PI * 400, field = stripeField(250 * G / (omega * omega));
  const run = air => {
    const bed = new GrainBed({ count: 400, kind: 'powder', inside: (x, y) => Math.abs(x) <= 1 && Math.abs(y) <= 1, spawn: r => [r() * 2 - 1, r() * 2 - 1], rng: seeded(11) });
    for (let i = 0; i < 1200; i++) bed.step(1 / 60, { field, omega, air });
    const share = test => bed.grains.filter(g => test(Math.abs(g.x))).length / bed.grains.length;
    return { node: share(x => Math.abs(x - 0.5) < 0.15), antinode: share(x => x < 0.15 || x > 0.85) };
  };
  assert.ok(run(false).node > 0.9, 'vacuum: powder behaves like sand');
  assert.ok(run(true).antinode > 0.7, 'air: streaming carries it to the antinodes');
});

test('faradayWavenumber solves capillary-gravity dispersion at ω/2', () => {
  assert.equal(faradayWavenumber(0), 0);
  const h = 0.0015, sigRho = 0.0728 / 1000;
  let prevK = 0;
  for (const f of [50, 200, 1000]) {
    const omega = 2 * Math.PI * f;
    const k = faradayWavenumber(omega, h);
    assert.ok(k > prevK, `k increases with frequency (${f} Hz: ${k})`);
    const lhs = (omega * 0.5) ** 2;
    const rhs = (G * k + sigRho * k ** 3) * Math.tanh(k * h);
    assert.ok(rel(rhs, lhs) < 1e-10, `dispersion residual at ${f} Hz: ${rhs} vs ${lhs}`);
    prevK = k;
  }
});

test('materials define realistic intrinsic defaultQ (viscoelastic acrylic << metals)', () => {
  for (const [key, m] of Object.entries(MATERIALS)) {
    assert.ok(Number.isFinite(m.defaultQ) && m.defaultQ > 10, `${key} defaultQ=${m.defaultQ}`);
  }
  assert.ok(MATERIALS.acrylic.defaultQ < MATERIALS.steel.defaultQ / 5);
});

test('GrainBed.separate pushes overlapping resting grains apart while skipping airborne ones', () => {
  const inside = (x, y) => Math.abs(x) <= 1 && Math.abs(y) <= 1;
  const bed = new GrainBed({ count: 3, inside, spawn: () => [0, 0], rng: seeded(3) });
  bed.grains[0].x = 0.5; bed.grains[0].y = 0.1; bed.grains[0].airborne = false;
  bed.grains[1].x = 0.5; bed.grains[1].y = 0.1; bed.grains[1].airborne = false;
  bed.grains[2].x = 0.5; bed.grains[2].y = 0.1; bed.grains[2].airborne = true;
  const field = stripeField(1e-5);
  for (let i = 0; i < 6; i++) bed.separate(0.02, field);
  const d01 = Math.hypot(bed.grains[0].x - bed.grains[1].x, bed.grains[0].y - bed.grains[1].y);
  assert.ok(d01 > 0.015, `resting grains separated: d=${d01}`);
  assert.ok(inside(bed.grains[0].x, bed.grains[0].y) && inside(bed.grains[1].x, bed.grains[1].y));
  assert.equal(bed.grains[2].x, 0.5);
  assert.equal(bed.grains[2].y, 0.1);
});

test('bolted hexagon plate is converged in the range the lesson trusts', () => {
  const a = hexBoltedModes({ nu: 0.29, bolt: 0.05, harmonics: 10, degree: 15 });
  const b = hexBoltedModes({ nu: 0.29, bolt: 0.05, harmonics: 12, degree: 18 });
  for (const [sym, last] of Object.entries(HEX_TRUST)) {
    const ca = a.filter(m => m.sym === sym), cb = b.filter(m => m.sym === sym);
    for (let i = 0; i <= last; i++) assert.ok(rel(ca[i].eig, cb[i].eig) < 1e-3, `${sym} #${i}: ${ca[i].eig} vs ${cb[i].eig}`);
  }
});

test('hexagon E1 and E2 partner modes are mass-normalised, orthogonal, and match direct sin eigensolve', () => {
  const hex = buildPlate({ shape: 'hexagon', material: 'brass', size: 0.24, thickness: 0.0008 });
  const cell = (2 * hex.s / (hex.N - 1)) ** 2;
  for (const sym of ['E1', 'E2']) {
    const pair = hex.modes.filter(m => m.sym === sym).slice(0, 2);
    assert.equal(pair.length, 2);
    assert.ok(rel(pair[0].f, pair[1].f) < 1e-12, `${sym} pair degenerate`);
    let n0 = 0, n1 = 0, cross = 0;
    for (let k = 0; k < hex.N * hex.N; k++) {
      const x = hex.coords[k % hex.N], y = hex.coords[Math.floor(k / hex.N)];
      if (!hex.inside(x, y)) continue;
      const p0 = pair[0].grid[k] * pair[0].scale, p1 = pair[1].grid[k] * pair[1].scale;
      n0 += hex.rhoH * p0 * p0 * cell;
      n1 += hex.rhoH * p1 * p1 * cell;
      cross += hex.rhoH * p0 * p1 * cell;
    }
    assert.ok(Math.abs(n0 - 1) < 0.03, `${sym} cos norm ${n0}`);
    assert.ok(Math.abs(n1 - 1) < 0.03, `${sym} sin norm ${n1}`);
    assert.ok(Math.abs(cross) < 0.02, `${sym} orthogonality ${cross}`);
  }
  const hexRho = th => {
    const p3 = Math.PI / 3;
    const a = ((th % p3) + p3) % p3;
    const d = a > Math.PI / 6 ? a - p3 : a;
    return (Math.sqrt(3) / 2) / Math.cos(d);
  };
  const quarter = [[0, Math.PI / 6, 4], [Math.PI / 6, Math.PI / 2, 4]];
  const e1c = polarRitz({ nu: 0.29, bolt: 0.05, rho: hexRho, rmax: 1, harmonics: [1, 5, 7, 11].map(n => ({ n, trig: 'c' })), degree: 15, sectors: quarter });
  const e1s = polarRitz({ nu: 0.29, bolt: 0.05, rho: hexRho, rmax: 1, harmonics: [1, 5, 7, 11].map(n => ({ n, trig: 's' })), degree: 15, sectors: quarter });
  for (let i = 0; i < 6; i++) assert.ok(rel(e1c[i].eig, e1s[i].eig) < 1e-6, `E1 #${i}`);
});

test('hexagon centred driver selection rule and physical scaling laws', () => {
  const hex = buildPlate({ shape: 'hexagon', material: 'steel', size: 0.24, thickness: 0.0008 });
  for (const m of hex.modes) {
    if (m.sym === 'A1') continue;
    assert.equal(m.participation, 0, `${m.sym} mode at ${m.f.toFixed(1)} Hz`);
  }
  assert.ok(hex.modes.some(m => m.sym === 'A1' && Math.abs(m.participation) > 0.1));
  const nonA1 = hex.modes.find(m => m.sym !== 'A1');
  const F = modalForces(hex, 2 * Math.PI * nonA1.f, { type: 'bow', amplitude: 1, x: Math.sqrt(3) / 2, y: 0.15 });
  assert.ok(Math.abs(F[nonA1.index]) > 0, 'bow excites non-A1 mode');
  const thick = buildPlate({ shape: 'hexagon', material: 'steel', size: 0.24, thickness: 0.0016 });
  assert.ok(rel(thick.modes[0].f, 2 * hex.modes[0].f) < 1e-9);
  const big = buildPlate({ shape: 'hexagon', material: 'steel', size: 0.48, thickness: 0.0008, boltDiameter: 0.024 });
  assert.ok(rel(big.modes[0].f, hex.modes[0].f / 4) < 1e-9);
});

test('freqToNote maps frequencies to 12-TET pitch names and cent offsets', () => {
  const a4 = freqToNote(440);
  assert.equal(a4.label, 'A4');
  assert.equal(a4.cents, 0);
  const a432 = freqToNote(432);
  assert.equal(a432.label, 'A4');
  assert.equal(a432.cents, -32);
  const c4 = freqToNote(261.6256);
  assert.equal(c4.label, 'C4');
  assert.equal(c4.cents, 0);
  assert.equal(freqToNote(0), null);
});
