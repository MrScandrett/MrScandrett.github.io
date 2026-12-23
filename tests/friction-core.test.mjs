import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const F = require('../assets/js/lessons/friction-core.js');

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('friction angle and μ are the same fact', () => {
  close(F.muFromAngle(45), 1);
  close(F.frictionAngle(1), 45);
  for (const mu of [0.05, 0.3, 0.7, 1.2]) close(F.muFromAngle(F.frictionAngle(mu)), mu);
  // the coin-on-a-book example in the lesson: slides at 22° → μ ≈ 0.40
  close(F.muFromAngle(22), 0.404, 1e-3);
});

test('a block holds exactly up to the friction angle, whatever its mass', () => {
  for (const mass of [1, 5, 10]) {
    for (const s of F.SURFACES) {
      const rho = F.frictionAngle(s.mu);
      assert.equal(F.forces({ angle: rho - 0.5, muS: s.mu, mass }).holds, true, `${s.id} below ρ`);
      assert.equal(F.forces({ angle: rho, muS: s.mu, mass }).holds, true, `${s.id} at ρ`);
      assert.equal(F.forces({ angle: rho + 0.5, muS: s.mu, mass }).holds, false, `${s.id} above ρ`);
    }
  }
});

test('pulling up the ramp: work in = work out + heat, and η matches the formula', () => {
  for (const angle of [5, 20, 35, 50]) {
    for (const muS of [0.1, 0.4, 1.0]) {
      const p = { angle, muS, mass: 3 };
      const st = F.startPull(F.createState(p));
      let guard = 0;
      while (!st.done && guard++ < 100000) F.step(st, p, 1 / 60);
      assert.ok(st.done, 'trip finishes');
      close(st.s, F.RAMP_LENGTH);
      close(st.workIn, st.workOut + st.heat, 1e-6);
      const trip = F.pullTrip(p);
      close(st.workIn, trip.workIn, 1e-6);
      close(st.workOut, 3 * F.G * F.RAMP_LENGTH * Math.sin(angle * F.DEG), 1e-6);
      close(st.workOut / st.workIn, F.rampEfficiency(angle, F.kineticMu(muS)));
      assert.ok(trip.efficiency < 1 && trip.efficiency > 0);
    }
  }
});

test('a ramp that holds its load is at most 50 % efficient going up', () => {
  // with μk = μs, η = 50 % exactly at the friction angle; steeper ramps that slide back do better
  for (const mu of [0.1, 0.4, 0.9]) {
    close(F.rampEfficiency(F.frictionAngle(mu), mu), 0.5);
    assert.ok(F.rampEfficiency(F.frictionAngle(mu) - 3, mu) < 0.5);
    assert.ok(F.rampEfficiency(F.frictionAngle(mu) + 3, mu) > 0.5);
  }
});

test('letting go: held blocks stay put; sliding blocks turn height energy into motion + heat', () => {
  const held = { angle: 15, muS: 0.4, mass: 2 };
  const a = F.letGo(F.createState(held));
  for (let i = 0; i < 600; i++) F.step(a, held, 1 / 60);
  close(a.s, F.RAMP_LENGTH * 0.8);
  assert.equal(a.slid, false);

  const steep = { angle: 40, muS: 0.4, mass: 2 };
  const b = F.letGo(F.createState(steep));
  const start = b.s;
  let guard = 0, vMax = 0;
  while (!b.done && guard++ < 100000) { F.step(b, steep, 1 / 240); vMax = Math.max(vMax, b.v); }
  assert.equal(b.s, 0);
  assert.equal(b.slid, true);
  const th = steep.angle * F.DEG;
  close(b.lost, steep.mass * F.G * start * Math.sin(th), 1e-6);
  close(b.heat, F.kineticMu(steep.muS) * steep.mass * F.G * Math.cos(th) * start, 1e-6);
  // kinetic energy at the bottom ≈ height energy lost − heat (Euler, small dt)
  const ke = 0.5 * steep.mass * b.vEnd * b.vEnd;
  assert.ok(Math.abs(ke - (b.lost - b.heat)) / b.lost < 0.02, `KE ${ke} vs ${b.lost - b.heat}`);
});

test('tilting a resting block past the friction angle starts it sliding on its own', () => {
  const p = { angle: 10, muS: 0.4, mass: 1 };
  const st = F.createState(p);
  F.step(st, p, 1 / 60);
  assert.equal(st.mode, 'rest');
  p.angle = 25; // tan 25° = 0.47 > 0.4
  F.step(st, p, 1 / 60);
  assert.equal(st.mode, 'slide');
});

test('block and tackle: ideal with perfect sheaves, worse with every extra strand', () => {
  const perfect = F.pulley({ strands: 4, sheave: 1, mass: 20 });
  close(perfect.efficiency, 1);
  close(perfect.effort, 20 * F.G / 4);
  close(F.pulley({ strands: 1, sheave: 0.9, mass: 10 }).efficiency, 0.9);
  let last = 1;
  for (let n = 1; n <= 6; n++) {
    const r = F.pulley({ strands: n, sheave: 0.92, mass: 10, lift: 1 });
    assert.ok(r.efficiency < last, `n=${n}`);
    close(r.workIn, r.workOut + r.heat);
    close(r.workOut / r.workIn, r.efficiency);
    last = r.efficiency;
  }
});

test('screw threads: the Mechanical Drives formula, and locking costs at least half the work', () => {
  close(F.screwEfficiency(45, 0), 1);
  for (const mu of [0.1, 0.15, 0.3]) {
    const rho = F.frictionAngle(mu);
    assert.ok(F.selfLocks(rho - 0.1, mu));
    assert.ok(!F.selfLocks(rho + 0.1, mu));
    assert.ok(F.screwEfficiency(rho, mu) < 0.5);
  }
});

test('the self-locking table in the lesson matches the model', () => {
  const html = readFileSync(new URL('../lessons/engineering/mechanical-and-civil-design/friction-and-efficiency.html', import.meta.url), 'utf8');
  const rows = [...html.matchAll(/<tr data-lead="([\d.]+)" data-mu="([\d.]+)">[\s\S]*?<td>(\d+) %<\/td><td>(Holds|Slips back)<\/td><\/tr>/g)];
  assert.ok(rows.length >= 4, 'table rows found');
  for (const [, lead, mu, pct, lock] of rows) {
    assert.equal(Math.round(F.screwEfficiency(+lead, +mu) * 100), +pct, `η at ${lead}°`);
    assert.equal(F.selfLocks(+lead, +mu) ? 'Holds' : 'Slips back', lock, `lock at ${lead}°`);
  }
});

test('a zero-length first frame does not stop a block that should slide', () => {
  const p = { angle: 20, muS: 0.1, mass: 2 };
  const st = F.createState(p);
  F.step(st, p, 0);
  F.step(st, p, 1 / 60);
  F.step(st, p, 1 / 60);
  assert.equal(st.mode, 'slide');
  assert.ok(st.v > 0);
});

test('after sliding to the bottom stop, the trip totals stay on show', () => {
  const p = { angle: 40, muS: 0.2, mass: 2 };
  const st = F.letGo(F.createState(p));
  let guard = 0;
  while (!st.done && guard++ < 100000) F.step(st, p, 1 / 120);
  const heat = st.heat;
  for (let i = 0; i < 10; i++) F.step(st, p, 1 / 60);
  assert.equal(st.s, 0);
  assert.equal(st.heat, heat);
  assert.ok(st.slid && heat > 0);
});
