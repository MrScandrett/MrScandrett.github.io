// The 3D battle for Dom's Creature Battleground: the city, the moves and the waves, without any drawing.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCharacter, createWorld } from '../assets/js/rosetta3d/controller.mjs';
import { validateScene } from '../assets/js/rosetta3d/scene.mjs';
import { MAX_THINGS, fromFile, toFile } from '../assets/js/rosetta3d/scene-edit.mjs';
import { packLand } from '../assets/js/rosetta3d/terrain.mjs';

const from = new URL('../student-projects/Dominic/doms folder/arena/', import.meta.url);
const { buildCity, randomFor } = await import(new URL('city.mjs', from));
const { KINDS, WAVES, createMatch } = await import(new URL('match.mjs', from));
const studio = { createCharacter, createWorld, packLand, validateScene }, dt = 1 / 60;
const fight = (options = {}) => createMatch(studio, { random: randomFor(3), ...options });
const alone = (options) => { const m = fight(options); m.player.char.step(dt); m.player.char.step(dt); for (const f of m.fighters) if (!f.player) f.char.moveTo([20, 0, f.id.length * 3 + 10]); return m; };
const run = (m, seconds, input = {}) => { for (let i = 0; i < seconds * 60; i++) m.step(dt, input); };

// Plays like a careful child: walk up, use whatever is ready, step back when hurt.
export function robot(m) {
  const p = m.player, foes = m.fighters.filter((f) => !f.player && !f.dead); if (!foes.length || p.dead) return {};
  const t = foes.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b)), d = dist(t, p), to = Math.atan2(t.char.pos[0] - p.char.pos[0], t.char.pos[2] - p.char.pos[2]);
  if (m.charge >= 100 && d < 8) m.command('ultimate');
  const near = p.wide + t.wide + 0.9;
  if (d < near) m.command(['bite', 'tail', 'stomp', 'beam'].find((k) => !(p.rest[k] > 0)) || 'tail'); else if (d < 14) m.command('beam');
  const flee = t.act?.name === 'leap' || (t.boss && t.act && t.act.t < t.act.wind && d < 6), a = flee ? to + 2 : p.char.blocked ? to + 1.2 : to;
  return d > near * 0.8 || flee ? { x: Math.sin(a), z: Math.cos(a) } : {};
}
const dist = (a, b) => Math.hypot(a.char.pos[0] - b.char.pos[0], a.char.pos[2] - b.char.pos[2]);

test('the city is a level Game Studio 3D can open', () => {
  for (const sky of ['day', 'sunset', 'night']) { const level = fromFile(toFile(buildCity(packLand, sky))); assert.ok(level.objects.length < MAX_THINGS); assert.ok(level.objects.filter((o) => o.physics).length > 90); }
});
test('towers stand until something hits them', () => {
  const m = fight(); m.fighters.length = 1; const { bodies } = m.world.physics;
  for (let i = 0; i < 300; i++) m.world.step(dt);
  for (const b of bodies) assert.ok(Math.hypot(...b.p.map((v, i) => v - b.home[i])) < 0.1, `${b.id} moved`);
  assert.ok(m.world.physics.asleep);
});
test('take out the bottom block and the rest of the tower comes down', () => {
  const m = fight(); m.fighters.length = 1; const tower = m.world.physics.bodies.filter((b) => b.id.startsWith('t1-') && b.block).sort((a, b) => a.home[1] - b.home[1]);
  m.wreck(tower[0].p, 0.1, 200, 1, [1, 0, 0], m.player);
  assert.ok(tower[0].box.off); const y = tower[1].p[1]; for (let i = 0; i < 120; i++) m.world.step(dt);
  assert.ok(tower[1].p[1] < y - 1, 'the next block fell');
  m.player.char.moveTo([20, 0, 20]); m.rebuild(); for (const b of tower) assert.ok(!b.box.off && Math.hypot(...b.p.map((v, i) => v - b.home[i])) < 0.01);
});
test("Dom's moves do Dom's damage", () => {
  for (const [name, damage] of [['tail', 12], ['bite', 30], ['stomp', 20], ['beam', 50]]) {
    const m = alone(), t = m.fighters.find((f) => !f.player); run(m, 0.2); t.max = t.hp = 1000; m.fighters = [m.player, t]; t.think = 99;
    t.char.moveTo([0, 0, name === 'beam' ? -4 : -2]); m.player.char.yaw = Math.PI; const freeze = t.char.step; t.char.step = () => { t.char.speed = 0; return t.char; };
    assert.ok(m.command(name)); run(m, 1.5); t.char.step = freeze;
    assert.ok(Math.abs(1000 - t.hp - damage) <= damage * 0.12, `${name} did ${1000 - t.hp}`);
    assert.ok(m.charge > 0);
  }
});
test('both ultimates hurt the Titan, and Thermo Pulse only reaches so far', () => {
  for (const [ultimate, away, hits] of [['thermo', 5, true], ['thermo', 16, false], ['burning', 8, true]]) {
    const m = fight({ mode: 'boss', ultimate }), t = m.boss, step = t.char.step; run(m, 0.2); m.player.hp = m.player.max = 1e6; t.think = 99; t.act = null;
    m.player.char.moveTo([5.25, 0, 12]); t.char.moveTo([5.25, 0, 12 - away]); t.char.step = () => { t.char.speed = 0; return t.char; };
    m.charge = 100; const before = t.hp; assert.ok(m.command('ultimate')); run(m, 2.5); t.char.step = step;
    assert.equal(t.hp < before - 100, hits, `${ultimate} from ${away} m: ${before} to ${t.hp}`); assert.ok(t.hp > 0);
  }
});
test('a car can be picked up, thrown, and hurts what it hits', () => {
  const m = alone(), t = m.fighters.find((f) => !f.player), car = m.world.physics.bodies.find((b) => b.id === 'car0'); m.fighters = [m.player, t]; t.hp = t.max = 500; t.think = 99;
  m.player.char.moveTo([car.p[0] - 2.4, 0, car.p[2]]); t.char.moveTo([car.p[0] + 8, 0, car.p[2]]); run(m, 0.2);
  assert.ok(m.command('grab')); run(m, 0.5); assert.equal(m.world.physics.held, car); m.player.char.yaw = Math.PI / 2;
  assert.ok(m.command('grab')); run(m, 1.5); assert.ok(t.hp <= 455, `hp ${t.hp}`);
});
test('a building stops a beam', () => {
  const m = alone(), t = m.fighters.find((f) => !f.player), block = m.world.physics.bodies.find((b) => b.block && b.id.endsWith('-0')); m.fighters = [m.player, t]; t.think = 99;
  m.player.char.moveTo([block.p[0], 0, block.p[2] + 4]); t.char.moveTo([block.p[0], 0, block.p[2] - 4]); m.player.char.yaw = Math.PI;
  const step = t.char.step; t.char.step = () => t.char; assert.ok(m.command('beam')); run(m, 1); t.char.step = step; assert.ok(t.hp > 75, 'only what got through after the wall broke'); assert.ok(block.hp < 100);
});
test('every creature can win: ten beaten, then the boss, with Sparks as in the original', { timeout: 240000 }, () => {
  const results = [];
  for (const creature of Object.keys(KINDS)) {
    const m = fight({ creature }); m.player.hp = m.player.max = 1e6; let i = 0; for (; i < 60 * 600 && m.state === 'fight'; i++) m.step(dt, robot(m));
    assert.equal(m.state, 'won', `${creature} ${m.beaten} ${m.boss?.hp}`); assert.ok(m.beaten >= WAVES); assert.equal(m.sparks, m.beaten * 10 + 1500);
    results.push(`${creature} ${Math.round(m.time)}s took ${1e6 - Math.round(m.player.hp)}`);
    for (const f of m.fighters) assert.ok(f.char.pos.every(Number.isFinite) && Math.max(Math.abs(f.char.pos[0]), Math.abs(f.char.pos[2])) <= 28);
  }
  if (process.env.SHOW) console.log(results);
});
