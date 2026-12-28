// Circuit mode for Moriah's 3D Speedway: the road, the tyres and the race rules, without any drawing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const from = new URL('../student-projects/Moriah/3d-speedway/', import.meta.url);
const { createTrack, speedPlan, turn, ROAD, WALL } = await import(new URL('circuit/track.mjs', from));
const { GRIP, createCar, drive, stopping } = await import(new URL('circuit/car.mjs', from));
const { LEVELS, createRace } = await import(new URL('circuit/race.mjs', from));
const track = createTrack(), dt = 1 / 120;

function stop(v, grip) { const car = createCar(); car.v = v; for (let i = 0; i < 5000 && car.v > 0; i++) drive(car, { gas: 0, brake: 1, steer: 0 }, { grip }, dt); return Math.hypot(car.x, car.z); }
// Drives like a careful person: look ahead, steer toward the line, slow for the bends.
function robot(race, plan) {
  const { s, car } = race.you, far = s + 6 + car.v * 0.35, i = Math.round(far / track.gap) % track.n, p = track.at(far, track.line[i]);
  const v = plan[Math.round(s / track.gap) % track.n], off = turn(Math.atan2(p.x - car.x, p.z - car.z) - car.h);
  return { gas: car.v < v ? 1 : 0, brake: car.v > v + 1 ? 1 : 0, steer: Math.max(-1, Math.min(1, -off * 6)) };
}

test('the circuit is a closed loop with room between its stretches', () => {
  assert.ok(track.length > 2000 && track.length < 2600);
  track.pts.forEach((p, i) => { const q = track.pts[(i + 1) % track.n]; assert.ok(Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - track.gap) < 0.1); assert.ok(1 / Math.abs(p.bend) > WALL + 10); assert.ok(Math.abs(track.line[i]) < ROAD - 1); });
  for (let i = 0; i < track.n; i += 3) for (let j = i + 50; j < track.n; j += 3) if (track.n - (j - i) > 50) assert.ok(Math.hypot(track.pts[i].x - track.pts[j].x, track.pts[i].z - track.pts[j].z) > 2 * WALL + 10);
});
test('finding a point on the road undoes placing one', () => {
  for (let s = 3; s < track.length; s += 97) for (const off of [-9, 0, 5]) { const p = track.at(s, off), q = track.find(p.x, p.z); assert.ok(Math.abs(track.ahead(s, q.s)) < 0.5 && Math.abs(q.off - off) < 0.2, `${s} ${off}`); }
});
test('stopping distance follows the formula: twice the speed, four times as far, and farther in the rain', () => {
  for (const g of [GRIP.dry, GRIP.wet]) for (const v of [13.4, 26.8, 40.2]) { const d = stop(v, g); assert.ok(d < stopping(v, g) * 1.01 && d > stopping(v, g) * 0.85, `${v} m/s: ${d} m`); }
  const ratio = stop(26.8, GRIP.dry) / stop(13.4, GRIP.dry); assert.ok(ratio > 3.7 && ratio < 4.1, String(ratio));
  assert.ok(stop(26.8, GRIP.wet) > 1.5 * stop(26.8, GRIP.dry));
});
test('right is right, and going faster makes a wider corner', () => {
  const wide = (v) => { const car = createCar(); let h = 0; for (let i = 0; i < 120; i++) { car.v = v; const a = car.h; drive(car, { gas: 0, brake: 0, steer: 1 }, { grip: GRIP.dry }, dt); h += turn(car.h - a); } assert.ok(h < 0 && car.x < 0, 'turned right'); return v / -h; };
  assert.ok(wide(40) > 2.5 * wide(20));
});
for (const [weather, level] of [['dry', 'easy'], ['dry', 'hard'], ['wet', 'medium']]) test(`a careful driver can finish a ${level} race in the ${weather}`, () => {
  const race = createRace(track, { level, grip: GRIP[weather] }), plan = speedPlan(track, GRIP[weather], 0.7); let hits = 0;
  while (race.you.done === null && race.clock < 500) { race.step(robot(race, plan), dt); if (race.wall > 3) hits++; assert.ok(Math.abs(race.you.off) <= WALL); }
  assert.equal(race.you.laps.length, 3); assert.ok(Math.abs(race.you.laps.reduce((a, b) => a + b) - race.you.done) < 1e-6); assert.equal(hits, 0);
  for (let i = 0; i < 12000; i++) race.step({ gas: 0, brake: 0, steer: 0 }, 1 / 60);
  assert.ok(race.rivals.every((r) => r.done > 60)); assert.equal(new Set(race.order).size, 6);
  if (level === 'easy') assert.equal(race.order[0], race.you, 'a careful driver wins on Relaxed');
});
test('harder rivals are quicker', () => {
  const time = (level) => { const race = createRace(track, { level }); race.you.done = 0; while (race.rivals[0].done === null) race.step({ gas: 0, brake: 0, steer: 0 }, 1 / 60); return race.rivals[0].done; };
  const [a, b, c] = Object.keys(LEVELS).map(time); assert.ok(a > b + 5 && b > c + 5, `${a} ${b} ${c}`);
});
test('Relaxed holds the road with nothing but the gas pressed', () => {
  const race = createRace(track, { level: 'easy' }); let grass = 0; for (let i = 0; i < 90 * 120; i++) { race.step({ gas: 1, brake: 0, steer: 0 }, dt); if (race.you.edge) grass++; }
  assert.ok(race.you.dist > track.length, `${race.you.dist} m`); assert.ok(grass < 600, `${grass / 120} s on the grass`);
});
test('driving backwards over the line does not count as a lap', () => {
  const race = createRace(track, { solo: true }); race.you.car.h = turn(race.you.car.h + Math.PI); for (let i = 0; i < 1200; i++) race.step({ gas: 1, brake: 0, steer: 0 }, dt);
  assert.equal(race.you.laps.length, 0); assert.ok(race.you.dist < 0);
});
test("Moriah's original stays the front page, credited, with Circuit mode beside it", async () => {
  const page = await readFile(new URL('index.html', from), 'utf8'), circuit = await readFile(new URL('circuit.html', from), 'utf8');
  assert.match(page, /MORIAH’S/); assert.match(page, /src="script\.js"/); assert.match(page, /href="circuit\.html"/);
  assert.match(circuit, /Moriah made the original 3D Speedway/); assert.match(circuit, /href="index\.html"/);
});
