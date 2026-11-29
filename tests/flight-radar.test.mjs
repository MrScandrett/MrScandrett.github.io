import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const F = require('../assets/js/lessons/flight-radar-core.js');
const sample = JSON.parse(readFileSync(new URL('../assets/data/flights/ord-sample.json', import.meta.url), 'utf8'));
const near = (a, b, eps) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('dead reckoning: 480 kt due east for one minute is 8 nm', () => {
  const a = { lat: 42, lon: -88, alt: 10000, gs: 480, trk: 90, vs: 0 };
  const b = F.advance(a, 60);
  near(F.rangeBearing(a, b).nm, 8, 0.01);
  near(F.rangeBearing(a, b).bearing, 90, 0.1);
  near(b.lat, 42, 1e-6);
});

test('climbs stop at the ground and the ceiling; planes on the ground stay put', () => {
  assert.equal(F.advance({ lat: 0, lon: 0, alt: 1000, gs: 140, trk: 0, vs: -2000 }, 60).alt, 0);
  assert.equal(F.advance({ lat: 0, lon: 0, alt: 40000, gs: 450, trk: 0, vs: 3000 }, 60).alt, 41000);
  const g = { lat: 41.9, lon: -87.9, alt: 0, gs: 15, trk: 270, vs: 0 };
  assert.deepEqual(F.advance(g, 600), g);
});

test('one minute of latitude is one nautical mile', () => {
  near(F.rangeBearing({ lat: 41, lon: -88 }, { lat: 41 + 1 / 60, lon: -88 }).nm, 1, 0.01);
  const c = [41.9786, -87.9048], p = F.fromLocal(12, -7, c), q = F.toLocal(p.lat, p.lon, c);
  near(q.x, 12, 1e-9); near(q.y, -7, 1e-9);
});

test('separation needs both 3 nm sideways and 1,000 ft vertically to fail', () => {
  const at = (lat, alt) => ({ lat, lon: -88, alt, gs: 250, trk: 0, vs: 0 });
  const nm = 1 / 60;
  assert.equal(F.conflicts([at(42, 10000), at(42 + 2 * nm, 10500)]).length, 1);
  assert.equal(F.conflicts([at(42, 10000), at(42 + 2 * nm, 11000)]).length, 0, 'exactly 1,000 ft is enough');
  assert.equal(F.conflicts([at(42, 10000), at(42 + 4 * nm, 10000)]).length, 0, '4 nm is enough');
  assert.equal(F.conflicts([at(42, 2000), at(42 + nm, 2100)]).length, 0, 'below 4,000 ft other rules apply');
});

test('data blocks: altitude in hundreds of feet, climb arrow, speed', () => {
  assert.deepEqual(F.dataBlock({ cs: 'UAL490', alt: 22800, vs: 1500, gs: 371 }), ['UAL490', '228↑ 371']);
  assert.deepEqual(F.dataBlock({ cs: 'SKW5108', alt: 8500, vs: -900, gs: 210 }), ['SKW5108', '085↓ 210']);
  assert.deepEqual(F.dataBlock({ cs: '', alt: 0, vs: 0, gs: 12 }), ['GA', 'GND 012']);
  assert.equal(F.flightLevel(35000), 'FL350');
  assert.equal(F.airline('UAL490'), 'United');
});

test('feeds normalize to the same shape, and tail numbers are hidden', () => {
  const lol = F.normalize({ ac: [{ flight: 'N123AB  ', t: 'C172', lat: 42, lon: -88, alt_baro: 3500, gs: 100, track: 45, baro_rate: 0 },
    { flight: 'AAL12 ', lat: 42, lon: -88, alt_baro: 'ground', gs: 5, track: 0 }, { flight: 'NOPOS' }] });
  assert.equal(lol.length, 2);
  assert.equal(lol[0].cs, '');
  assert.equal(lol[1].alt, 0);
  const sky = F.normalize({ states: [['abc', 'DAL55   ', 'US', 0, 0, -88, 42, 3048, false, 128.6, 270, 5.08, null, null, '7700']] });
  assert.equal(sky[0].cs, 'DAL55');
  near(sky[0].alt, 10000, 1); near(sky[0].gs, 250, 1); near(sky[0].vs, 1000, 1);
  assert.equal(F.squawkMeaning(sky[0].sq), 'Emergency');
});

test('the recorded sample is credited, has no tail numbers, and replays with a few alerts', () => {
  assert.match(sample.license, /ODbL/);
  assert.ok(sample.aircraft.length > 30);
  for (const a of sample.aircraft) {
    assert.ok(a.cs === '' || /^[A-Z]{3}\d/.test(a.cs), 'tail number left in: ' + a.cs);
    assert.ok(!('r' in a) && !('hex' in a));
  }
  const list = F.normalize({ ac: sample.aircraft });
  let alerts = 0;
  for (let t = 0; t <= 600; t += 30) alerts += F.conflicts(list.map((a) => F.advance(a, t))).length;
  assert.ok(alerts > 0 && alerts < 40, 'alerts over the replay: ' + alerts);
});
