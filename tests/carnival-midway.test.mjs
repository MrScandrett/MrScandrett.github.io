// The 3D carnival built on the Purple Group's Carnival Mini Games: every game played through, without any drawing.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorld } from '../assets/js/rosetta3d/controller.mjs';
import { validateScene } from '../assets/js/rosetta3d/scene.mjs';
import { fromFile, toFile } from '../assets/js/rosetta3d/scene-edit.mjs';

const from = new URL('../student-projects/Jack/carnival-mini-games/midway/', import.meta.url);
const { SKIES, TARGETS, buildFair } = await import(new URL('fair.mjs', from));
const { PRIZES, createGames, swingPower } = await import(new URL('games.mjs', from));
const dt = 1 / 60;
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const open = (mode, options = {}) => { const heard = [], g = createGames({ createWorld, validateScene }, { random: seeded(5), on: (what, data) => heard.push([what, data]), ...options }); g.heard = heard; g.go(mode); return g; };
const run = (g, seconds) => { for (let i = 0; i < seconds * 60; i++) g.step(dt); };
/** Look along the dotted line for an aim that leads to something `wanted`, as a player would. */
function aimAt(g, wanted) {
  let best = null;
  for (let p = 0; p <= 1; p += 0.02) for (let t = -0.4; t <= 0.4; t += 0.02) { g.setAim(t, p); const { hit, end } = g.path(); if (hit && wanted(hit)) { const score = hit.b && end ? Math.hypot(end[0] - hit.b.p[0], end[1] - hit.b.p[1]) : Math.abs(t); if (!best || score < best.score) best = { t: g.aim.turn, p, score }; } }
  if (best) g.setAim(best.t, best.p); return best;
}

test('the fairground is a level Game Studio 3D can open', () => {
  for (const sky of Object.keys(SKIES)) assert.equal(fromFile(toFile(buildFair(sky))).name, 'Carnival Mini Games');
});
test('cans, rings and balls stay put until somebody plays', () => {
  const g = open('sling'); run(g, 5);
  for (const b of g.world.physics.bodies) if (!b.box.off) assert.ok(Math.hypot(...b.p.map((v, i) => v - b.home[i])) < 0.02, `${b.id} moved`);
  assert.equal(g.standing(), 15); assert.ok(g.world.physics.asleep); assert.equal(g.sling.score, 0);
});
for (const helper of [true, false]) test(`every ring target can be won, helper ${helper ? 'on' : 'off'}`, () => {
  for (const t of TARGETS) {
    const g = open('ring'); g.helper = helper; run(g, 0.3); assert.ok(aimAt(g, (h) => h === t), `no aim reaches ${t.name}`); g.throw(); run(g, 2);
    assert.equal(g.ring.score, t.points, t.name); assert.ok(g.ring.hit.has(t.id)); assert.ok(g.canThrow(), 'the next ring is ready');
  }
});
test('a full round: six rings, the best score, and a new round', () => {
  const g = open('ring'); run(g, 0.3);
  for (const id of ['kitty', 'bear', 'dino', 'gold', 'red', 'blue']) { assert.ok(aimAt(g, (h) => h.id === id), id); assert.ok(g.throw()); run(g, 2.2); }
  assert.equal(g.ring.score, 125); assert.equal(g.best.ring, 125); assert.ok(g.ring.over); assert.ok(!g.canThrow()); assert.ok(!g.throw()); assert.ok(g.heard.some(([w]) => w === 'cheer'));
  g.main(); run(g, 1); assert.deepEqual([g.ring.score, g.ring.left, g.ring.round, g.best.ring], [0, 6, 2, 125]); assert.ok(g.canThrow());
});
test('a ring thrown nowhere scores nothing and the round goes on', () => {
  const g = open('ring'); run(g, 0.2); for (let i = 0; i < 6; i++) { g.setAim(0.42, 1); assert.ok(g.throw(), `throw ${i}`); run(g, 4); } assert.equal(g.ring.score, 0); assert.ok(g.ring.over);
});
test('starting a new round while a ring is in the air is safe', () => {
  const g = open('ring'); run(g, 0.2); g.setAim(0, 0.5); g.throw(); run(g, 0.3); g.main(); run(g, 3); assert.deepEqual([g.ring.score, g.ring.left], [0, 6]); assert.equal(g.ring.items.filter((x) => x.state === 'hand').length, 1);
});
test('five good launches clear the pyramid for 200', () => {
  const g = open('sling'); run(g, 0.3);
  for (let i = 0; i < 5 && g.standing(); i++) { const low = Math.min(...g.sling.cans.filter((c) => !c.down).map((c) => c.b.p[1])); assert.ok(aimAt(g, (c) => c.b.p[1] < low + 0.3), 'can reach the lowest row'); assert.ok(g.throw()); run(g, 4); }
  if (process.env.SHOW) console.log('cans left', g.standing(), 'balls left', g.sling.left);
  assert.equal(g.standing(), 0); assert.equal(g.sling.score, 200); assert.equal(g.best.sling, 200); assert.ok(g.sling.over);
  g.main(); run(g, 2); assert.deepEqual([g.standing(), g.sling.score, g.sling.left, g.sling.round], [15, 0, 5, 2]);
});
test('a ball never slips through the cans: every shot the dots promise knocks something down', () => {
  let shots = 0;
  for (let power = 0; power <= 0.66; power += 0.06) for (const turn of [-0.08, 0, 0.05]) {
    const g = open('sling'); run(g, 0.2); g.setAim(turn, power); if (!g.path().hit) continue; shots++; g.throw(); run(g, 2); assert.ok(g.standing() < 15, `power ${power.toFixed(2)}, turn ${turn}`);
  }
  assert.ok(shots > 20, `${shots} shots`);
});
test('every can takes off from its place only when hit: one high shot leaves the bottom row', () => {
  const g = open('sling'); run(g, 0.3); const high = Math.max(...g.sling.cans.map((c) => c.b.p[1])); assert.ok(aimAt(g, (c) => c.b.p[1] > high - 0.05), 'the top can is in reach'); g.throw(); run(g, 4);
  assert.ok(g.standing() >= 9 && g.standing() < 15, `${g.standing()} standing`); assert.equal(g.sling.score, (15 - g.standing()) * 10);
});
test('the wheel is fair, and pays what the pointer shows', () => {
  const g = open('wheel'), seen = new Map(); let credits = 0; g.world.step = () => {};   // nothing loose touches the wheel, so 1600 spins need not move the cans
 
  for (let i = 0; i < 1600; i++) { g.main(); let n = 0; while (g.wheel.spinning) { g.step(1 / 20); assert.ok(n++ < 600); } const p = g.wheel.prize; assert.equal(p, g.prizeAt(g.wheel.angle)); credits += p.points; seen.set(p.label, (seen.get(p.label) || 0) + 1); }
  assert.equal(g.wheel.credits, credits); assert.equal(g.wheel.spins, 1600); for (const p of PRIZES) assert.ok(Math.abs(seen.get(p.label) - 200) < 60, `${p.label} came up ${seen.get(p.label)} times in 1600`);
});
test('the wheel can be flung either way', () => { for (const way of [-9, 9]) { const g = open('wheel'); assert.ok(g.grabWheel()); g.turnWheel(0.2); g.letGo(way); assert.equal(Math.sign(g.wheel.speed), Math.sign(way)); run(g, 20); assert.ok(g.wheel.prize); } });
test('the hammer uses the original sums, and only a 98 rings the bell', () => {
  assert.equal(swingPower(0.5, 0.5), 100); assert.equal(swingPower(0, 0.5), 13); for (const sweet of [0.26, 0.74]) assert.ok(swingPower(sweet, sweet) >= 98);
  const g = open('strong'); let total = 0;
  for (let i = 0; i < 5; i++) { while (Math.abs(g.strong.meter - g.strong.sweet) > 0.0085 || g.strong.swing) g.step(dt / 2); g.main(); run(g, 4); total += 150 + i * 10; assert.equal(g.strong.score, total, `swing ${i}: power ${g.strong.power}`); }
  assert.equal(g.heard.filter(([w]) => w === 'bell').length, 5); assert.equal(g.best.strong, total);
  g.main(); assert.deepEqual([g.strong.score, g.strong.left, g.strong.round], [0, 5, 2]);
  while (Math.abs(g.strong.meter - g.strong.sweet) < 0.2) g.step(dt); g.main(); let top = 0; for (let i = 0; i < 200; i++) { g.step(dt); top = Math.max(top, g.strong.puck); } assert.ok(top < 0.9 && top > 0.1); assert.equal(g.heard.filter(([w]) => w === 'bell').length, 5);
});
test('the Ferris wheel only lets you off at the platform', () => {
  const g = open('ferris'); g.main(); run(g, 13); assert.ok(g.carAt(0)[1] > 12, 'near the top'); g.main(); assert.ok(g.ferris.riding); let i = 0, fastest = 0, last = g.carAt(0); while (g.ferris.riding && i++ < 60 * 40) { g.step(dt); const now = g.carAt(0); fastest = Math.max(fastest, Math.hypot(...now.map((v, k) => v - last[k])) / dt); last = now; }
  assert.ok(!g.ferris.riding); assert.equal(g.ferris.angle, 0); assert.ok(fastest < 3); assert.ok(g.heard.some(([w]) => w === 'firework')); assert.equal(g.ferris.rides, 1);
});
test('elephants fly, answer the lever, and land', () => {
  const g = open('elephant'); g.main(); run(g, 5); g.elephant.lever = 1; run(g, 3); const high = g.elephantAt(0).pos[1]; g.elephant.lever = -1; run(g, 3); const low = g.elephantAt(0).pos[1]; assert.ok(high > low + 2.5);
  g.main(); run(g, 12); for (let i = 0; i < 6; i++) assert.ok(Math.abs(g.elephantAt(i).pos[1] - 1.15) < 0.01); assert.equal(g.elephant.speed, 0);
});
