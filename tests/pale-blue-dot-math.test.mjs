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

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: got ${got}, want ${want} ± ${tol}`);
const planet = (name) => M.PLANETS.find((p) => p.name === name);
const lonDeg = ([x, y]) => (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
const angleBetween = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

test('formatDistance picks the unit a person would say', () => {
  assert.equal(M.formatDistance(2), '2.00 m');
  assert.equal(M.formatDistance(12742e3), '12,742 km');            // Earth's diameter
  assert.equal(M.formatDistance(3.844e8), '384,400 km');           // Earth–Moon
  assert.equal(M.formatDistance(M.AU), '1.00 AU');
  assert.equal(M.formatDistance(4.246 * M.LY), '4.25 light-years'); // Proxima Centauri
  assert.equal(M.formatDistance(26000 * M.LY), '26.0 thousand light-years');
  assert.equal(M.formatDistance(2.537e6 * M.LY), '2.54 million light-years'); // Andromeda
  assert.equal(M.formatDistance(46.5e9 * M.LY), '46.5 billion light-years');
});

test('formatLightTime: light takes 1.28 s from the Moon and 8.3 minutes from the Sun', () => {
  assert.equal(M.formatLightTime(3.844e8), '1.28 seconds');
  assert.equal(M.formatLightTime(M.AU), '8.32 minutes');
  assert.equal(M.formatLightTime(0.3), '1 nanoseconds');            // about a foot per nanosecond
  assert.equal(M.formatLightTime(M.LY), '365 days');                // under two years it still counts days
  assert.equal(M.formatLightTime(4.246 * M.LY), '4.25 years');      // Proxima Centauri
  assert.equal(M.formatLightTime(30 * M.AU), '4.16 hours');         // Neptune
  assert.equal(M.formatLightTime(2.537e6 * M.LY), '2.54 million years');
});

test('powerOfTen writes the nearest power with superscripts', () => {
  assert.equal(M.powerOfTen(1000), '10³ m');
  assert.equal(M.powerOfTen(1.5e11), '10¹¹ m');
  assert.equal(M.powerOfTen(0.01), '10⁻² m');
});

test('fade ramps 0 → 1 between two widths on a log scale, in either direction', () => {
  assert.equal(M.fade(1, 10, 1000), 0);
  assert.equal(M.fade(1e6, 10, 1000), 1);
  near(M.fade(100, 10, 1000), 0.5, 1e-12, 'log midpoint');
  near(M.fade(100, 1000, 10), 0.5, 1e-12, 'fading out');
  assert.equal(M.fade(1, 1000, 10), 1);
});

test("helioXY: Earth is nearest the Sun in early January and farthest in early July", () => {
  const earth = planet('Earth');
  const r = (y, m, d) => Math.hypot(...M.helioXY(earth, Date.UTC(y, m - 1, d))) / M.AU;
  near(r(2026, 1, 3), 0.9833, 0.0005, 'perihelion distance (AU)');
  near(r(2026, 7, 6), 1.0167, 0.0005, 'aphelion distance (AU)');
  for (const [m, d] of [[2, 15], [4, 1], [9, 1], [11, 20]]) {
    const dist = r(2026, m, d);
    assert.ok(dist > 0.9833 && dist < 1.0167, `between the extremes on ${m}/${d}: ${dist}`);
  }
});

test('helioXY: at the March equinox the Sun is at longitude 0°, so Earth is at 180°', () => {
  const lon = lonDeg(M.helioXY(planet('Earth'), Date.UTC(2026, 2, 20, 14, 46)));
  // J2000 elements, so precession since 2000 (0.4°) is part of the error budget
  assert.ok(angleBetween(lon, 180) < 0.6, `Earth's heliocentric longitude was ${lon}`);
});

test('helioXY: each planet comes back to the same place after its real year', () => {
  const start = Date.UTC(2026, 0, 1);
  const years = { Mercury: 87.969, Venus: 224.701, Earth: 365.256, Mars: 686.980, Jupiter: 4332.59, Saturn: 10759.22 };
  for (const [name, days] of Object.entries(years)) {
    const a = M.helioXY(planet(name), start), b = M.helioXY(planet(name), start + days * 864e5);
    const drift = Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(...a);
    assert.ok(drift < 0.004, `${name} drifted ${(drift * 100).toFixed(3)}% of its orbit radius after one period`);
  }
});

test('helioXY: Mars and Jupiter line up behind Earth at their real oppositions', () => {
  const at = (name, when) => lonDeg(M.helioXY(planet(name), when));
  const marsOpp = Date.UTC(2025, 0, 16), jupiterOpp = Date.UTC(2026, 0, 10);
  assert.ok(angleBetween(at('Earth', marsOpp), at('Mars', marsOpp)) < 1.5, 'Mars opposition, 16 Jan 2025');
  assert.ok(angleBetween(at('Earth', jupiterOpp), at('Jupiter', jupiterOpp)) < 1.5, 'Jupiter opposition, 10 Jan 2026');
  // and at Mars's next conjunction (9 Jan 2026) the Sun is between them
  const conj = Date.UTC(2026, 0, 9);
  assert.ok(angleBetween(at('Earth', conj), at('Mars', conj)) > 178, 'Mars conjunction, 9 Jan 2026');
});

test("skyXY projects a sky direction onto the plane of Earth's orbit", () => {
  const d = 10 * M.LY;
  // RA 0h, Dec 0° is the March equinox direction: the +x axis
  const [x0, y0] = M.skyXY(0, 0, d);
  near(x0 / d, 1, 1e-12, 'equinox x'); near(y0 / d, 0, 1e-12, 'equinox y');
  // the north ecliptic pole (RA 18h, Dec +66.56°) is straight up out of the plane
  const [xp, yp] = M.skyXY(270, 90 - 23.4392911, d);
  near(xp / d, 0, 1e-9, 'pole x'); near(yp / d, 0, 1e-9, 'pole y');
  // the June solstice point (RA 6h, Dec +23.44°) lies in the plane at longitude 90°
  const [xs, ys] = M.skyXY(90, 23.4392911, d);
  near(xs / d, 0, 1e-9, 'solstice x'); near(ys / d, 1, 1e-9, 'solstice y');
  // nothing can project to farther than its true distance
  for (const [ra, dec] of [[14.5, -60.8], [101.3, -16.7], [219.9, 38.8], [310, 45]]) assert.ok(Math.hypot(...M.skyXY(ra, dec, d)) <= d * (1 + 1e-12));
});

test('niceBar rounds a scale bar down to 1, 2 or 5 of the displayed unit', () => {
  near(M.niceBar(3.3 * M.AU), 2 * M.AU, 1, '3.3 AU');
  near(M.niceBar(7 * M.LY), 5 * M.LY, 1, '7 ly');
  near(M.niceBar(1234e3), 1000e3, 1e-6, '1,234 km');
  near(M.niceBar(42), 20, 1e-9, '42 m');
  for (const target of [0.7, 9, 5e4, 3e9, 8e12, 6e17, 4e20, 2e24, 9e26]) {
    const bar = M.niceBar(target);
    assert.ok(bar <= target * 1.001 && bar > target / 5.01, `bar ${bar} for target ${target}`);
  }
});
