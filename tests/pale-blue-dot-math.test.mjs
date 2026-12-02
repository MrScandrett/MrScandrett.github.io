import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox = { window: {}, Math, Date, Number, String, Array, Object };
sandbox.window = sandbox;
vm.runInNewContext(fs.readFileSync('assets/js/lessons/pale-blue-dot-math.js', 'utf8'), sandbox);
const M = sandbox.PbdMath;

test('sliderToMeters and metersToSlider round-trip cleanly across 0..100', () => {
  for (const s of [0, 12.5, 25, 50, 75, 100]) {
    const m = M.sliderToMeters(s);
    const back = M.metersToSlider(m);
    assert.ok(Math.abs(back - s) < 1e-9, `round-trip ${s} -> ${m} -> ${back}`);
  }
  assert.ok(Math.abs(M.sliderToMeters(0) - 1.5) < 1e-9);
  assert.ok(Math.abs(M.sliderToMeters(100) - 2.2e27) / 2.2e27 < 1e-9);
});

test('angularDiameterRad and voyagerPixelWidth match Pale Blue Dot geometry', () => {
  const dist405 = 40.5 * M.AU;
  const theta = M.angularDiameterRad(M.EARTH_D_KM * M.KM, dist405);
  const expected = (M.EARTH_D_KM * M.KM) / dist405; // ~2.103e-6 rad
  assert.ok(Math.abs(theta - expected) / expected < 1e-6);
  const px = M.voyagerPixelWidth(M.EARTH_D_KM * M.KM, dist405);
  assert.ok(px > 0.21 && px < 0.24, `expected ~0.23 px raw diameter, got ${px}`);
});

test('solarIrradianceWm2 and apparentSunMagnitude obey inverse-square law', () => {
  assert.equal(M.solarIrradianceWm2(1), 1361);
  const at405 = M.solarIrradianceWm2(40.5);
  assert.ok(Math.abs(at405 - 1361 / (40.5 * 40.5)) < 1e-9);
  const mag405 = M.apparentSunMagnitude(40.5);
  assert.ok(mag405 > -19 && mag405 < -18.4, `expected ~-18.7 mag, got ${mag405}`);
});

test('voyager.earthKm matches 1 light-day at MILESTONE', () => {
  const km = M.voyager.earthKm(new Date(M.voyager.MILESTONE));
  assert.ok(Math.abs(km - M.LD_KM) < 100, `expected ${M.LD_KM}, got ${km}`);
  const rel = M.voyager.earthRelSpeedKms(new Date(M.voyager.MILESTONE));
  assert.ok(rel > -15 && rel < 50, `expected realistic km/s relative speed, got ${rel}`);
});

test('helioXY places planets within their orbital perihelion-aphelion bounds', () => {
  const now = new Date(Date.UTC(2026, 11, 1));
  for (const p of M.PLANETS) {
    const [x, y] = M.helioXY(p, now);
    const rAu = Math.hypot(x, y) / M.AU;
    const minAu = p.a * (1 - p.e) - 0.005;
    const maxAu = p.a * (1 + p.e) + 0.005;
    assert.ok(rAu >= minAu && rAu <= maxAu, `${p.name} r=${rAu} AU outside [${minAu}, ${maxAu}]`);
  }
});

test('moonHelioAndPhase returns valid geocentric distance and illuminated fraction', () => {
  const d = new Date(Date.UTC(2026, 11, 1));
  const earth = M.helioXY(M.PLANETS[2], d);
  const moon = M.moonHelioAndPhase(earth, d);
  const distKm = moon.distM / M.KM;
  assert.ok(distKm > 350000 && distKm < 410000, `unexpected Moon distance ${distKm} km`);
  assert.ok(moon.illuminatedFrac >= 0 && moon.illuminatedFrac <= 1);
});

test('scaleModelRows scales Earth as peppercorn accurately', () => {
  const rows = M.scaleModelRows(2, 25.9e9);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].name, 'Earth');
  assert.equal(rows[0].distText, 'on your desk');
  const sun = rows.find((r) => r.name === 'Sun');
  assert.ok(sun.distMm > 23000 && sun.distMm < 24000, `expected ~23.5 m, got ${sun.distMm} mm`);
});
