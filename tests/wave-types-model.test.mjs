import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const W = require('../assets/js/lessons/wave-types-model.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: expected ${b}, got ${a}`);
const opts = { A: 0.3, lambda: 2, f: 0.5 };

test('transverse moves only across, longitudinal only along', () => {
  for (let x = 0; x < 4; x += 0.37) {
    for (let t = 0; t < 2; t += 0.29) {
      assert.equal(W.displace('transverse', x, 0, t, opts).dx, 0);
      assert.equal(W.displace('longitudinal', x, 0, t, opts).dy, 0);
    }
  }
  near(W.displace('transverse', 0, 0, 0, opts).dy, 0.3, 1e-12, 'crest at x = 0, t = 0');
});

test('the pattern travels at v = f λ', () => {
  const v = opts.f * opts.lambda;
  for (const kind of ['transverse', 'longitudinal', 'water', 'rayleigh']) {
    const a = W.displace(kind, 0.4, 0.1, 0.3, opts);
    const b = W.displace(kind, 0.4 + v * 1.7, 0.1, 0.3 + 1.7, opts);
    near(b.dx, a.dx, 1e-9, `${kind} dx`);
    near(b.dy, a.dy, 1e-9, `${kind} dy`);
  }
});

test('water particles circle forward at the crest and shrink with depth', () => {
  assert.equal(W.orbitSense('water', 0, opts), 'prograde');
  const top = W.displace('water', 0, 0, 0, opts).dy;
  const deep = W.displace('water', 0, opts.lambda / 2, 0, opts).dy;
  near(top, opts.A, 1e-12, 'surface radius = amplitude');
  near(deep / top, Math.exp(-Math.PI), 1e-9, 'half a wavelength down: e^-π ≈ 4%');
  // circles: radius constant over a period
  for (let t = 0; t < 2; t += 0.13) {
    const d = W.displace('water', 0, 0, t, opts);
    near(Math.hypot(d.dx, d.dy), opts.A, 1e-12, 'circular orbit');
  }
});

test('Rayleigh ground roll is retrograde at the surface, prograde below ~0.19 λ', () => {
  assert.equal(W.orbitSense('rayleigh', 0, opts), 'retrograde');
  assert.equal(W.orbitSense('rayleigh', 0.4 * opts.lambda, opts), 'prograde');
  const s = W.rayleighShape(0);
  near(s.w, 1, 1e-12, 'surface vertical amplitude normalised');
  near(s.u / s.w, 0.681, 0.005, 'surface ellipse: horizontal ≈ 0.68 × vertical');
  // the horizontal motion vanishes near kz ≈ 1.21 (0.19 λ)
  near(W.rayleighShape(1.21).u, 0, 0.003, 'node of horizontal motion');
});

test('a pulse envelope scales the displacement', () => {
  const full = W.displace('transverse', 0, 0, 0, opts).dy;
  near(W.displace('transverse', 0, 0, 0, { ...opts, env: 0.5 }).dy, full / 2, 1e-12, 'half envelope');
  assert.equal(W.displace('water', 0, 0, 0, { ...opts, env: 0 }).dy, 0);
});

test('seismic arrivals come in order and the S − P rule matches the speeds', () => {
  const a = W.arrivals(840);
  assert.ok(a.p < a.s && a.s < a.love && a.love < a.rayleigh, 'P, S, Love, Rayleigh');
  near(W.KM_PER_LAG_SECOND, 8.4, 0.01, 'about 8.4 km per second of gap');
  for (const km of [50, 252, 1200]) {
    const g = W.arrivals(km);
    near(W.distanceFromLag(g.s - g.p), km, 1e-9, `round trip at ${km} km`);
  }
});

test('EM bands are contiguous and the lookup and formatting read correctly', () => {
  for (let i = 1; i < W.EM_BANDS.length; i++) {
    assert.equal(W.EM_BANDS[i].min, W.EM_BANDS[i - 1].max, `${W.EM_BANDS[i].id} starts where the last ends`);
  }
  assert.equal(W.emBand(5e-7).id, 'visible');
  assert.equal(W.emBand(3).id, 'radio');
  assert.equal(W.emBand(0.12).id, 'microwave');
  assert.equal(W.emBand(1e-10).id, 'xray');
  assert.equal(W.emBand(1e-13).id, 'gamma');
  assert.equal(W.formatFrequency(3e8 / 3), '100 MHz');
  assert.equal(W.formatLength(5e-7), '500 nm');
  assert.equal(W.formatLength(1000), '1 km');
  assert.ok(W.visibleColor(5.5e-7));
  assert.equal(W.visibleColor(9e-7), null);
});

test('every sorting item has a valid answer and an explanation', () => {
  const ids = new Set();
  for (const it of W.SORT_ITEMS) {
    assert.ok(!ids.has(it.id), `duplicate ${it.id}`); ids.add(it.id);
    assert.ok(['mechanical', 'electromagnetic'].includes(it.medium), it.id);
    assert.ok(['transverse', 'longitudinal', 'surface'].includes(it.motion), it.id);
    if (it.medium === 'electromagnetic') assert.equal(it.motion, 'transverse', `${it.id}: EM waves are transverse`);
    assert.ok(it.why.length > 20, it.id);
  }
  const r = W.checkSort('sound', 'mechanical', 'transverse');
  assert.deepEqual([r.medium, r.motion], [true, false]);
  for (const it of W.SORT_ITEMS) {
    assert.ok(it.hintMedium && it.hintMedium.length > 10, `${it.id} hintMedium`);
    assert.ok(it.hintMotion && it.hintMotion.length > 10, `${it.id} hintMotion`);
  }
});

test('Love wave shears horizontally (dz) and decays with depth', () => {
  assert.equal(W.orbitSense('love', 0, opts), 'line');
  const top = W.displace('love', 0, 0, 0, opts);
  assert.equal(top.dx, 0);
  assert.equal(top.dy, 0);
  near(top.dz, opts.A, 1e-12, 'Love surface shear amplitude');
  const deeper = W.displace('love', 0, opts.lambda, 0, opts);
  assert.ok(Math.abs(deeper.dz) < Math.abs(top.dz), 'Love shear decays with depth');
  const v = opts.f * opts.lambda;
  const shifted = W.displace('love', v * 1.1, 0.2, 1.1, opts);
  const base = W.displace('love', 0, 0.2, 0, opts);
  near(shifted.dz, base.dz, 1e-9, 'Love travels at v = f λ');
});

test('EM field has in-phase E and B propagating at v = f λ', () => {
  const e0 = W.emField(0, 0, opts);
  near(e0.E, opts.A, 1e-12, 'E crest at x=0, t=0');
  near(e0.B, opts.A, 1e-12, 'B in phase with E');
  const v = opts.f * opts.lambda;
  const later = W.emField(v * 0.75, 0.75, opts);
  near(later.E, e0.E, 1e-9, 'E travels at v = f λ');
  near(later.B, e0.B, 1e-9, 'B travels at v = f λ');
});

test('EM photon energy, hazard classification, and landmarks align', () => {
  near(W.photonEnergyEv(6.2e-7), 2.0, 0.05, 'red-orange photon ≈ 2 eV');
  assert.equal(W.ionizingClass(3), 'non-ionizing');
  assert.equal(W.ionizingClass(3e-7), 'uv-hazard');
  assert.equal(W.ionizingClass(1e-10), 'ionizing');
  assert.ok(W.formatEnergy(2.48).includes('eV'));
  assert.ok(W.formatEnergy(12400).includes('keV'));
  assert.ok(W.formatEnergy(0.002).includes('meV'));
  assert.equal(W.EM_LANDMARKS.length, 7);
  for (const lm of W.EM_LANDMARKS) {
    assert.ok(W.emBand(lm.lambda), lm.id);
  }
  assert.equal(W.emBand(W.EM_LANDMARKS[0].lambda).id, 'radio');
  assert.equal(W.emBand(W.EM_LANDMARKS[3].lambda).id, 'visible');
  assert.equal(W.emBand(W.EM_LANDMARKS[5].lambda).id, 'xray');
});

test('Earth seismic shadow zone classifies direct, shadow, and P-only angles', () => {
  const direct = W.shadowZoneAt(30);
  assert.equal(direct.zone, 'direct');
  assert.deepEqual([direct.p, direct.s], [true, true]);

  const shadow = W.shadowZoneAt(120);
  assert.equal(shadow.zone, 'shadow');
  assert.deepEqual([shadow.p, shadow.s], [false, false]);

  const pOnly = W.shadowZoneAt(160);
  assert.equal(pOnly.zone, 'p-only');
  assert.deepEqual([pOnly.p, pOnly.s], [true, false]);

  // symmetric angle normalization
  assert.equal(W.shadowZoneAt(-120).zone, 'shadow');
  assert.equal(W.shadowZoneAt(200).zone, 'p-only');
});
