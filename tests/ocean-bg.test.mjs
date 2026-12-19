import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const O = createRequire(import.meta.url)('../assets/js/canvas-bg-ocean.js').ClassroomOSOcean;

test('every animal is a sound mesh of about the expected size', () => {
  assert.deepEqual(Object.keys(O.build).sort(), Object.keys(O.SPECIES).sort());
  for (const [kind, make] of Object.entries(O.build)) {
    const { v, i } = make();
    const count = v.length / O.STRIDE;
    assert.ok(Number.isInteger(count) && count < 65536, `${kind}: ${count} corners must fit 16-bit indices`);
    assert.ok(v.every(Number.isFinite), `${kind} has a bad number`);
    assert.ok(i.length % 3 === 0 && i.every(n => n >= 0 && n < count), `${kind} indices`);
    for (let k = 0; k < count; k++) {
      const n = Math.hypot(v[k * O.STRIDE + 3], v[k * O.STRIDE + 4], v[k * O.STRIDE + 5]);
      assert.ok(Math.abs(n - 1) < 1e-6, `${kind} normal ${k} is ${n}`);
    }
    const xs = Array.from({ length: count }, (_, k) => v[k * O.STRIDE]);
    if (['shark', 'dolphin', 'minnow', 'reeffish', 'turtle', 'angler'].includes(kind)) {
      assert.ok(Math.max(...xs) <= 0.7 && Math.max(...xs) - Math.min(...xs) < 1.3, `${kind} should be about one unit long`);
    }
  }
});

test('day is the reef and night is the abyss, with a smaller cast for phones', () => {
  const day = O.createCast(true, 1.6), night = O.createCast(false, 1.6), phone = O.createCast(true, 0.46, true);
  for (const k of ['turtle', 'shark', 'dolphin', 'minnow', 'reeffish', 'manta']) assert.ok(day[k].length, k);
  for (const k of ['jelly', 'angler', 'squid', 'comb']) { assert.ok(night[k].length, k); assert.ok(!day[k], k); }
  for (const k of Object.keys({ ...day, ...night })) assert.ok(O.SPECIES[k], `${k} cannot be drawn`);
  assert.ok(phone.minnow[0].fish.length < day.minnow[0].fish.length);
});

test('ten minutes of swimming stays in the water, finite and in view', () => {
  for (const day of [true, false]) {
    const cast = O.createCast(day, 1.6);
    let seen = 0, samples = 0;
    for (let f = 0; f < 600 * 15; f++) {
      O.stepCast(cast, 1 / 15, 1.6);
      if (f % 15) continue;
      samples++;
      let visible = 0;
      for (const [kind, list] of Object.entries(cast)) for (const one of list) {
        const n = one.fish ? one.fish.length : 1, row = new Float32Array(12 * n);
        one.write(row, 0);
        assert.ok(row.every(Number.isFinite), `${kind} went bad at ${f}`);
        for (let k = 0; k < n; k++) {
          const [x, y, z] = row.slice(k * 12);
          assert.ok(z < -3.9, `${kind} swam into the camera (${z})`);
          if (day) assert.ok(y >= O.FLOOR && y <= O.SURFACE, `${kind} left the water (${y})`);
          if (!one.fish && Math.abs(x) < -z / 2.1445 * 1.6 && Math.abs(y) < -z / 2.1445) visible++;
        }
      }
      if (visible >= 2) seen++;
    }
    assert.ok(seen / samples > 0.95, `at least two big animals on screen ${(100 * seen / samples).toFixed(0)}% of the time`);
  }
});

test('a shoal scatters from a shark', () => {
  const shoal = new O.Shoal({ count: 40 }, O.random(4), 1.6);
  for (let i = 0; i < 120; i++) shoal.step(1 / 30, 1.6, []);
  const mid = () => [0, 1, 2].map(n => shoal.fish.reduce((s, f) => s + f.p[n], 0) / shoal.fish.length);
  const shark = { pos: mid(), scale: 5 };
  const near = () => shoal.fish.filter(f => Math.hypot(...f.p.map((v, n) => v - shark.pos[n])) < 2).length;
  const before = near();
  for (let i = 0; i < 45; i++) shoal.step(1 / 30, 1.6, [shark]);
  assert.ok(before > 10 && near() < before * 0.3, `${before} fish nearby, then ${near()}`);
});

test('a jellyfish only climbs by squeezing its bell', () => {
  const still = new O.Drifter({ kick: 0 }, O.random(2), 1.6), alive = new O.Drifter({}, O.random(2), 1.6);
  const y = [still.y, alive.y];
  for (let i = 0; i < 150; i++) { still.step(1 / 30, 1.6); alive.step(1 / 30, 1.6); }
  assert.ok(still.y < y[0], 'no pulse: it sinks');
  assert.ok(alive.y > y[1], 'pulsing: it rises');
  assert.equal(O.squeeze(0), 0);
  assert.equal(O.squeeze(0.28), 1);
});
