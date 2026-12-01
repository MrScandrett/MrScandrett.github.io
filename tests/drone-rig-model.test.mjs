import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/drone-rig-model.js');

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const designs = [...M.allDesigns()];
const key = (d) => JSON.stringify(M.clampDesign(d));

test('physics matches the formulas the lesson prints', () => {
  // free fall from 5 m: v = √(2gh) ≈ 9.9 m/s, t = √(2h/g) ≈ 1.01 s
  close(M.freeFall(5).speed, Math.sqrt(2 * 9.81 * 5));
  close(M.freeFall(5).time, Math.sqrt(10 / 9.81));
  // terminal speed v = √(2mg / (ρ Cd A))
  close(M.terminalSpeed(810), Math.sqrt((2 * 0.81 * 9.81) / (1.225 * 1.5 * 0.35)));
  // hover power grows as weight^1.5: doubling the mass costs 2√2 the induced power
  const induced = (g) => M.hoverPower(g) - M.DRONE.avionics;
  close(induced(4000) / induced(2000), 2 * Math.SQRT2, 1e-9);
  // thrust-to-weight
  const ev = M.model(M.defaultDesign(), 1);
  close(ev.twr, (4 * M.DRONE.thrustEach) / ev.mass.loaded);
});

test('wall thickness: strength grows with t², mass with t', () => {
  const thin = M.evaluate({ material: 'petg', thickness: 1 }, 1, false);
  const thick = M.evaluate({ material: 'petg', thickness: 2 }, 1, false);
  close(thick.drop.capacity / thin.drop.capacity, 4);
  const truss = (ev) => ev.parts.find((p) => p.id === 'truss').mass;
  close(truss(thick) / truss(thin), 2);
});

test('the built prototype is heavier than the drawing, never lighter', () => {
  for (const d of designs.filter((_, i) => i % 97 === 0)) {
    const paper = M.model(d, 2);
    const built = M.test(d, 2);
    assert.ok(built.mass.rig > paper.mass.rig);
    assert.ok(built.twr < paper.twr);
    assert.ok(built.batteryLeft < paper.batteryLeft);
  }
});

test('a parachute only works with room to open, and drifts in wind', () => {
  const low = M.packFall(3, 600, true, 6);
  assert.equal(low.opened, false);
  const high = M.packFall(12, 600, true, 6);
  assert.equal(high.opened, true);
  assert.ok(high.speed < 6);
  assert.ok(high.drift > M.packFall(12, 600, false, 6).drift * 5);
});

test('every round can be solved, and the loop matters', () => {
  const passing = M.ROUNDS.map((r) => new Set(designs.filter((d) => M.test(d, r).pass).map(key)));
  passing.forEach((set, i) => assert.ok(set.size > 0, `round ${i + 1} has no passing design`));
  // each new field report breaks most designs that passed the round before
  for (let i = 1; i < passing.length; i++) {
    const carried = [...passing[i - 1]].filter((k) => passing[i].has(k)).length;
    assert.ok(carried < passing[i - 1].size / 2, `round ${i + 1} keeps ${carried} of ${passing[i - 1].size}`);
  }
  // and there is more than one way through the hardest round
  const combos = new Set([...passing[2]].map((k) => { const d = JSON.parse(k); return d.battery + d.material + d.release; }));
  assert.ok(combos.size >= 3, 'round 3 has only ' + combos.size + ' part combinations');
});

test('some designs pass on paper and fail on the test stand (margin matters)', () => {
  for (const r of M.ROUNDS) {
    const surprise = designs.find((d) => M.model(d, r).pass && !M.test(d, r).pass);
    assert.ok(surprise, `round ${r.id} has no paper-only pass`);
  }
});

test('the starting design fails, so students have to iterate', () => {
  assert.equal(M.test(M.defaultDesign(), 1).pass, false);
});

test('clampDesign repairs bad saved data', () => {
  const d = M.clampDesign({ battery: 'nope', thickness: 99, height: -4, release: 'manual', foam: 1 });
  assert.equal(d.battery, M.defaultDesign().battery);
  assert.equal(d.thickness, M.THICKNESS.max);
  assert.equal(d.height, M.HEIGHT.min);
  assert.equal(d.release, 'manual');
  assert.equal(d.foam, true);
  close(M.clampDesign({ thickness: 1.6 }).thickness, 1.5);
});

test('decision matrix ranks 1–5 within the set and weights the total', () => {
  const a = M.test({ battery: 'b6000', material: 'aluminium', thickness: 2, release: 'servo', foam: true, height: 8 }, 1);
  const b = M.test({ battery: 'b4000', material: 'carbon', thickness: 2.5, release: 'servo', foam: true, height: 8 }, 1);
  const rows = M.decisionMatrix([a, b], { cost: 1, mass: 0, reserve: 0, strength: 0, accuracy: 0 });
  // aluminium is cheaper, so it wins on cost alone
  assert.equal(rows[0].scores.cost, 5);
  assert.equal(rows[1].scores.cost, 1);
  close(rows[0].total, 5);
  const none = M.decisionMatrix([a, b], {});
  assert.equal(none[0].total, 0);
});
