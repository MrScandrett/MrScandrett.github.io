import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FORMAT, inZone, rotationAxes, validateScene } from '../assets/js/rosetta3d/scene.mjs';
import { airTime, createCharacter, createWorld, takeoffSpeed } from '../assets/js/rosetta3d/controller.mjs';
import { TESTING_GROUNDS } from '../assets/js/rosetta3d/testing-grounds.mjs';

const DT = 1 / 60;
const scene = (objects = [], spawn = { pos: [0, 0, 0], yaw: 0 }) => validateScene({ format: FORMAT, version: 1, bounds: 50, spawn, objects: [{ id: 'ground', type: 'box', pos: [0, -0.5, 0], size: [100, 1, 100] }, ...objects] });
const enter = (level, options) => { const world = createWorld(level), c = createCharacter(world, options); c.world = world; return c; };
const make = (objects, options, spawn) => enter(scene(objects, spawn), options);
const run = (c, seconds, input = {}, each) => { for (let i = 0; i < Math.round(seconds / DT); i++) { c.world.step(DT); c.step(DT, typeof input === 'function' ? input(i * DT) : input); each?.(c); } return c; };
const near = (a, b, tolerance, message) => assert.ok(Math.abs(a - b) <= tolerance, `${message || ''} expected ${b} ± ${tolerance}, got ${a}`);

// The page has SimKit from a script tag; the wilderness level is grown from its noise.
const simKit = {}; simKit.window = simKit;
(await import('node:vm')).runInNewContext((await import('node:fs')).readFileSync('assets/js/sim-kit.js', 'utf8'), simKit);
globalThis.SimKit = simKit.SimKit;

test('scene validation keeps good scenes and explains bad ones', () => {
  assert.deepEqual(validateScene(JSON.parse(JSON.stringify(TESTING_GROUNDS))), TESTING_GROUNDS);
  assert.throws(() => validateScene({}), /not a ClassroomOS 3D scene/);
  const bad = (patch) => () => scene([{ id: 'a', type: 'box', pos: [0, 0, 0], size: [1, 1, 1], ...patch }]);
  assert.throws(bad({ size: [1, 0, 1] }), /size/);
  assert.throws(bad({ pos: [0, NaN, 0] }), /pos/);
  assert.throws(bad({ id: 'ground' }), /own id/);
  assert.throws(bad({ type: 'script' }), /unknown type/);
  assert.throws(bad({ color: 'url(x)' }), /color/);
});

test('box rotation is the same as Three.js, so what you see is what you hit', () => {
  const rot = [25, -40, 70];
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot.map((d) => d * Math.PI / 180)));
  const columns = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(m, i).toArray());
  rotationAxes(rot).forEach((axis, i) => axis.forEach((v, k) => near(v, columns[i][k], 1e-9)));
});

test('walking and running reach their speeds, stop, and turn the body', () => {
  const c = run(make(), 2, { x: 1 });
  near(c.speed, 1.8, 0.01); assert.equal(c.state, 'walk'); near(c.yaw, Math.PI / 2, 0.01);
  run(c, 1, { x: 1, z: 1, run: true });
  near(c.speed, 4.5, 0.01, 'diagonal is no faster'); assert.equal(c.state, 'run');
  run(c, 1); assert.equal(c.state, 'idle'); near(c.pos[1], 0, 1e-6);
});

test('a jump reaches the height asked for and lasts as long as the formula says', () => {
  for (const gravity of [9.81, 1.62]) {
    const c = run(make([], { gravity, jumpHeight: 1.2 }), 0.2);
    let top = 0, time = 0;
    c.step(DT, { jump: true });
    while (!c.grounded && time < 10) { top = Math.max(top, c.pos[1]); c.step(DT); time += DT; }
    near(top, 1.2, 0.02); near(time, airTime(gravity, 1.2), 0.04);
  }
  near(takeoffSpeed(9.81, 1.2), 4.85, 0.01);
});

test('holding jump in the air does not jump again', () => {
  const c = run(make(), 0.2);
  c.step(DT, { jump: true });
  let top = 0;
  run(c, 0.7, (t) => ({ jump: t > 0.1 && t < 0.5 }), () => { top = Math.max(top, c.pos[1]); });
  assert.ok(top < 1.25);
});

test('walls stop the body at its radius, at any speed, and let it slide along', () => {
  const wall = { id: 'wall', type: 'box', pos: [0, 1.5, 3], size: [20, 3, 0.1] };
  for (const runSpeed of [4.5, 12]) {
    const c = run(make([wall], { runSpeed }), 2, { z: 1, run: true });
    near(c.pos[2], 2.95 - c.radius, 0.01); assert.ok(c.blocked);
  }
  const c = run(make([wall]), 3, { x: 1, z: 1 });
  assert.ok(c.pos[0] > 3, 'slides sideways'); assert.ok(c.pos[2] < 2.95);
});

test('low steps are climbed and tall ones are not', () => {
  const step = (h) => [{ id: 's', type: 'box', pos: [0, h / 2, 5], size: [6, h, 6] }];
  near(run(make(step(0.3)), 3, { z: 1 }).pos[1], 0.3, 1e-6);
  near(run(make(step(0.45)), 3, { z: 1 }).pos[1], 0, 1e-6);
});

test('slopes under the limit are floor; steeper ones cannot be climbed, even by jumping at them', () => {
  const slope = (deg) => [{ id: 's', type: 'box', pos: [0, 0, 8], size: [10, 1, 14], rot: [-deg, 0, 0] }];
  const up = run(make(slope(30)), 5, { z: 1 });
  assert.ok(up.grounded && up.pos[1] > 1, `climbed to ${up.pos[1]}`);
  const still = up.pos.slice(); run(up, 1); near(up.pos[2], still[2], 0.2, 'does not slide off a walkable slope');
  // 60° face starting near z = 4.4: each hop must be handed back by the slope.
  const c = make(slope(60)); let high = 0;
  run(c, 12, (t) => ({ z: 1, run: true, jump: t % 0.5 < DT }), () => { high = Math.max(high, c.pos[1]); });
  assert.ok(high < 2.2, `reached ${high}`);
  run(c, 3); assert.ok(c.grounded, 'ends back on the floor'); near(c.pos[1], 0, 0.01);
});

test('leaning on the foot of a steep slope still counts as standing, so you can jump away', () => {
  const c = enter(TESTING_GROUNDS);
  run(c, 0.2);
  for (let i = 0; i < 600; i++) c.step(DT, { x: -1 - c.pos[0], z: -9 - c.pos[2], run: true });
  run(c, 1, { z: -1 }, () => assert.ok(c.grounded && c.blocked, `state ${c.state}`));
  c.step(DT, { jump: true }); run(c, 0.2); assert.equal(c.state, 'jump');
});

test('a platform carries whoever stands on it, and a jump keeps its speed', () => {
  const raft = [{ id: 'raft', type: 'box', pos: [0, 0.25, 0], size: [4, 0.5, 4], motion: { by: [20, 0, 0], period: 20 } }];
  const c = run(make(raft, {}, { pos: [0, 0.5, 0], yaw: 0 }), 4), box = c.world.boxes.find((b) => b.id === 'raft');
  assert.equal(c.riding, 'raft'); near(c.pos[0], box.pos[0], 0.02); assert.equal(c.state, 'idle'); assert.ok(c.pos[0] > 5);
  c.world.step(DT); c.step(DT, { jump: true });
  run(c, 0.3); assert.equal(c.riding, null);
  run(c, 1.2); assert.equal(c.riding, 'raft'); near(c.pos[0], box.pos[0], 0.5, 'lands where it took off');
});

test('a lift carries up and down without bouncing', () => {
  const c = run(make([{ id: 'lift', type: 'box', pos: [0, -1, 0], size: [3, 2.02, 3], motion: { by: [0, 3, 0], period: 8 } }]), 0.2);
  let air = 0, high = 0;
  run(c, 8, {}, () => { if (!c.grounded) air++; high = Math.max(high, c.pos[1]); });
  assert.equal(air, 0); near(high, 3.01, 0.01);
});

test('crouching fits under low roofs and never stands up into them', () => {
  const c = run(make([{ id: 'roof', type: 'box', pos: [0, 1.7, 5], size: [6, 1, 6] }]), 4, { z: 1 });
  assert.ok(c.pos[2] < 2, 'standing is blocked');
  run(c, 3, { z: 1, crouch: true }); near(c.speed, 0.9, 0.01); assert.ok(c.pos[2] > 2.5); near(c.tall, 1.02, 1e-9);
  run(c, 0.5); assert.ok(c.crouched, 'no headroom, so still crouched');
  run(c, 9, { z: 1 }); assert.ok(!c.crouched && c.pos[2] > 8, 'stands once outside');
});

test('a low step limit does not slow a walkable slope', () => {
  const slope = [{ id: 's', type: 'box', pos: [0, 0, 8], size: [10, 1, 14], rot: [-30, 0, 0] }];
  const low = run(make(slope, { step: 0.05 }), 5, { z: 1 }), normal = run(make(slope), 5, { z: 1 });
  near(low.pos[2], normal.pos[2], 0.05); assert.ok(low.pos[1] > 1);
});

test('a ceiling ends a jump and falling fast never passes through a thin floor', () => {
  const c = run(make([{ id: 'roof', type: 'box', pos: [0, 2.05, 0], size: [4, 0.1, 4] }]), 0.2);
  let top = 0; c.step(DT, { jump: true }); run(c, 1.5, {}, () => { top = Math.max(top, c.pos[1]); });
  near(top, 0.3, 0.02); assert.ok(c.grounded);
  const drop = run(make([{ id: 'shelf', type: 'box', pos: [0, 5, 0], size: [4, 0.02, 4] }], {}, { pos: [0, 60, 0], yaw: 0 }), 6);
  near(drop.pos[1], 5.01, 1e-6);
});

test('falling out of the world puts the character back at the start', () => {
  const c = enter(validateScene({ format: FORMAT, version: 1, spawn: { pos: [0, 1, 0] }, objects: [] }));
  run(c, 3); assert.equal(c.respawns, 1); assert.ok(c.pos[1] <= 1 && c.pos[1] > -15);
});

/* Steer through waypoints [x, z, { run, jumpAt }] the way a student would: hold a direction, press jump. */
function play(waypoints, options, level = TESTING_GROUNDS) {
  const c = enter(level, options), seen = new Set();
  run(c, 0.2);
  const look = () => level.zones.forEach((zn) => { if (zn.by) { const b = c.world.physics.bodies.find((o) => o.id === zn.by); if (b !== c.world.physics.held && inZone(zn, b.p)) seen.add(zn.id); } else if (inZone(zn, [c.pos[0], c.pos[1] + 0.5, c.pos[2]])) seen.add(zn.id); });
  const mover = (id) => c.world.boxes.find((b) => b.id === id);
  for (const [x, z, opts = {}] of waypoints) {
    // Wait (up to 20 s) for a platform the way a student does: by watching where it is.
    for (let i = 0; opts.when && i < 1200 && !opts.when(mover, c); i++) { c.world.step(DT); c.step(DT, { crouch: opts.crouch }); }
    let jumped = false;
    for (let i = 0; i < 60 * 12 && Math.hypot(x - c.pos[0], z - c.pos[2]) > 0.12; i++) {
      const jump = !jumped && (opts.jumpAt !== undefined ? c.pos[2] <= opts.jumpAt : !!opts.jumpWhen?.(c.pos));
      if (jump) jumped = true;
      const d = Math.hypot(x - c.pos[0], z - c.pos[2]);
      const ease = Math.min(1, d / 0.5);
      c.world.step(DT);
      c.step(DT, { x: (x - c.pos[0]) / d * ease, z: (z - c.pos[2]) / d * ease, run: opts.run, crouch: opts.crouch, jump });
      look();
    }
    if (opts.grab) assert.ok(c.grab().ok, 'something to pick up');
  }
  return { c, seen };
}

test('every Testing Grounds station can be finished by a default character', () => {
  const routes = {
    stairs: [[-12, -2], [-12, -8.6]],
    ramp: [[-5.5, -2], [-5.5, -9]],
    steep: [[-1, -4], [-1, -7]],
    crates: [[5, -3], [5, -5, { jumpAt: -3.6 }], [5, -6.8, { jumpAt: -5.1 }], [5, -8.6, { jumpAt: -6.9 }]],
    gaps: [[12, 6.5], [12, 0.5], [12, -4, { jumpAt: -1.3 }], [12, -3.2], [12, -9, { run: true, jumpAt: -5.2 }], [12, -8], [12, -15, { run: true, jumpAt: -10.2 }]],
    doorway: [[-5, 7], [-5, 10.4]],
    ferry: [[18.5, 6.5], [18.5, -0.6], [18.5, -3.7, { jumpAt: -1.2, when: (m) => m('ferry-deck').pos[2] > -3.75 }], [18.5, -18, { run: true, jumpAt: -14.9, when: (m) => m('ferry-deck').pos[2] < -14.2 }]],
    lift: [[-18, -1.5], [-18, -4, { when: (m) => m('lift-block').pos[1] < -1.49 }], [-18, -6.9, { when: (m) => m('lift-block').pos[1] > 1.4 }]],
    tunnel: [[-14, 13], [-14, 5, { crouch: true }]],
    slalom: [[3.5, 8], [3.5, 17], [5, 17]],
  };
  assert.deepEqual(Object.keys(routes).sort(), TESTING_GROUNDS.zones.map((z) => z.id).sort());
  for (const [id, route] of Object.entries(routes)) {
    const { c, seen } = play(route);
    assert.ok(seen.has(id), `${id}: finished at ${c.pos.map((n) => n.toFixed(2))}, saw ${[...seen]}`);
  }
});

test('the stations really test something: size, running and slope each matter', () => {
  assert.ok(!play([[-5, 7], [-5, 10.4]], { height: 2.4 }).seen.has('doorway'), 'a 2.4 m giant hits the lintel');
  assert.ok(!play([[12, 6.5], [12, 0.5], [12, -4, { jumpAt: -1.3 }], [12, -9, { jumpAt: -5.2 }], [12, -15, { jumpAt: -10.2 }]]).seen.has('gaps'), 'walking does not clear 3 m');
  assert.ok(!play([[12, -19], [12, -15, { run: true, jumpAt: -99 }]]).seen.has('gaps'), 'the last platform cannot be jumped onto from the ground');
  assert.ok(!play([[-14, 13], [-14, 5]]).seen.has('tunnel'), 'standing does not fit the tunnel');
  assert.ok(play([[-1, -4], [-1, -9]], { maxSlope: 60 }).c.pos[1] > 2.5, 'raising the slope limit makes 55° climbable');
  assert.ok(play([[-12, -2], [-12, -8.6]], { step: 0.1 }).c.pos[1] < 0.1, 'with 10 cm steps the stairs are a wall');
  assert.ok(play([[-1, -4], [-1, -9]]).c.pos[1] < 0.5, 'the 55° slope is not climbed');
});

test('clips are found whatever the app called them', async () => {
  const { pickClips, inPlace, gaitClip, GAITS } = await import('../assets/js/rosetta3d/character.mjs');
  const clip = (name) => new THREE.AnimationClip(name, 1, []);
  const all = (list) => pickClips(list.map(clip)), names = (list) => { const p = all(list); return Object.fromEntries(['idle', 'walk', 'run', 'jump'].map((k) => [k, p[k]?.name])); };
  assert.deepEqual(names(['Human Armature|Idle', 'Human Armature|Walk', 'Human Armature|Run', 'Human Armature|Jump', 'Human Armature|Punch']),
    { idle: 'Human Armature|Idle', walk: 'Human Armature|Walk', run: 'Human Armature|Run', jump: 'Human Armature|Jump' });
  assert.deepEqual(names(['WaveTest', 'Idle', 'Walk', 'HeroPose']), { idle: 'Idle', walk: 'Walk', run: undefined, jump: undefined });
  assert.deepEqual(names(['walk_cycle_01', 'SlowRun', 'Trunk', 'Sidewalk']), { idle: undefined, walk: 'walk_cycle_01', run: 'SlowRun', jump: undefined });
  const pack = all(['Idle', 'Walk', 'Jump', 'Jump_Idle', 'Jump_Land', 'Crouch_Idle', 'Crouch_Walk', 'Punch']);
  assert.deepEqual(Object.fromEntries(Object.entries(pack).filter(([, c]) => c).map(([k, c]) => [k, c.name])),
    { idle: 'Idle', walk: 'Walk', jump: 'Jump', fall: 'Jump_Idle', land: 'Jump_Land', crouch: 'Crouch_Idle', crouchWalk: 'Crouch_Walk', action: 'Punch' });
  assert.equal(all(['Crouch_Walk']).walk, undefined, 'a crouched walk is not a walk');

  const moving = new THREE.AnimationClip('Walk', 1, [new THREE.VectorKeyframeTrack('Hips.position', [0, 0.5, 1], [0, 1, 0, 0, 1.1, 1, 0, 1, 2])]);
  const still = [...inPlace(moving).tracks[0].values];
  [0, 1, 0, 0, 1.1, 0, 0, 1, 0].forEach((v, i) => near(still[i], v, 1e-6));
  assert.equal(inPlace(moving, true).tracks.length, 0);

  for (const gait of Object.values(GAITS)) {
    const made = gaitClip(THREE, 'x', new Map([['LeftThigh', 'L'], ['RightThigh', 'R']]), gait);
    assert.ok(made.validate()); assert.equal(made.tracks.length, 2);
    for (const t of made.tracks) for (let k = 0; k < 4; k++) near(t.values[k], t.values[16 + k], 1e-6, 'loops without a jolt');
  }
});

test('a Character Studio design arrives as a GLB the studio can animate', async () => {
  const { freshState } = await import('../assets/js/design3d/workshops.mjs');
  const { buildCharacterExport } = await import('../assets/js/design3d/character-export.mjs');
  const { pickClips } = await import('../assets/js/rosetta3d/character.mjs');
  const { root, clips } = buildCharacterExport(THREE, freshState('character'), 1.7, true, { rigProfile: 'humanoid' });
  const picked = pickClips(clips);
  assert.ok(picked.idle && picked.walk);
  const canonical = []; root.traverse((o) => { if (o.isBone) canonical.push(o.userData.canonical); });
  for (const bone of ['LeftThigh', 'RightShin', 'LeftUpperArm', 'Spine']) assert.ok(canonical.includes(bone), bone);
});

test('every camera frames the character, and none ends up inside a wall', async () => {
  const { MODES, createCamera } = await import('../assets/js/rosetta3d/camera.mjs');
  const body = { height: 1.7, tall: 1.7 }, feet = [0, 0, 0];
  const open = createCamera(createWorld(scene())), dist = (v) => Math.hypot(...v.eye.map((e, i) => e - v.look[i]));
  for (const [name, m] of Object.entries(MODES)) {
    open.setMode(name);
    const v = open.view(feet, body, DT);
    near(dist(v), name === 'first' ? 1 : m.distance, 1e-6, name);
    assert.equal(v.hide, name === 'first');
    // "Forward" (the way yaw points) must be away from the camera.
    if (name !== 'first') assert.ok((v.look[0] - v.eye[0]) * Math.sin(open.yaw) + (v.look[2] - v.eye[2]) * Math.cos(open.yaw) > 0, name);
  }
  const wall = createCamera(createWorld(scene([{ id: 'w', type: 'box', pos: [0, 2, -2], size: [20, 4, 0.4] }])));
  for (const name of ['follow', 'shoulder']) { wall.setMode(name); assert.ok(wall.view(feet, body, DT).eye[2] > -1.75, name); }
  const beside = createCamera(createWorld(scene([{ id: 'w', type: 'box', pos: [-0.55, 2, 0], size: [0.4, 4, 20] }])));
  beside.setMode('shoulder'); assert.ok(beside.view(feet, body, DT).eye[0] > -0.35, 'the shoulder camera stays on this side of a wall');
});

test('camera controls respect locks, limits and the flip setting', async () => {
  const { createCamera } = await import('../assets/js/rosetta3d/camera.mjs');
  const cam = createCamera(createWorld(scene()));
  cam.turn(0, 99); near(cam.pitch, 1.35, 1e-9); cam.invert = true; cam.turn(0, 0.5); near(cam.pitch, 0.85, 1e-9);
  cam.zoom(100); assert.equal(cam.distance, 14); cam.cycle(); cam.cycle(); assert.equal(cam.mode, 'first');
  cam.setMode('side'); const yaw = cam.yaw; cam.turn(1, 1); assert.equal(cam.yaw, yaw);
  cam.setMode('follow'); assert.equal(cam.distance, 14, 'each camera remembers its distance');
  cam.setMode('nonsense'); assert.equal(cam.mode, 'follow');
});

/* ── Animation graph ─────────────────────────────────────────────── */
const CLIPS = { idle: { duration: 2 }, walk: { duration: 1, pace: 1, lead: 0.1 }, run: { duration: 0.7, pace: 2.5, lead: 0.6 }, jump: { duration: 0.6 } };
const actor = (more = {}) => ({ state: 'idle', speed: 0, vel: [0, 0, 0], grounded: true, crouched: false, landings: 1, config: { height: 1.7, walkSpeed: 1.8, runSpeed: 4.5, gravity: 9.81, jumpHeight: 1.2 }, ...more });
const graphWith = async (clips = CLIPS, settings = {}) => {
  const { createGraph, ANIM_DEFAULTS } = await import('../assets/js/rosetta3d/animation-graph.mjs');
  const g = createGraph(clips, { ...ANIM_DEFAULTS, ...settings });
  g.run = (seconds, player, each) => { for (let i = 0; i < Math.round(seconds / DT); i++) { g.step(DT, player); each?.(); } return g; };
  return g;
};
const total = (g) => Object.values(g.weights).reduce((a, b) => a + b, 0);

test('walk and run mix by speed on one stride clock, so feet do not skate', async () => {
  const g = await graphWith();
  g.run(1, actor()); near(g.weights.idle, 1, 1e-9);
  for (const [speed, weights] of [[0.9, { idle: 0.5, walk: 0.5 }], [1.8, { walk: 1 }], [3.15, { walk: 0.5, run: 0.5 }], [9, { run: 1 }]]) {
    g.run(1, actor({ state: speed > 2 ? 'run' : 'walk', speed }));
    for (const slot of ['idle', 'walk', 'run']) near(g.weights[slot], weights[slot] || 0, 1e-6, `${slot} at ${speed}`);
    const at = (slot) => g.times[slot] / CLIPS[slot].duration - CLIPS[slot].lead;
    near(Math.abs(((at('walk') - at('run')) % 1 + 1.5) % 1 - 0.5), 0, 1e-6, 'the same foot leads in both clips');
  }
  // Half way between: one cycle covers the average of the two strides.
  g.run(0.5, actor({ state: 'run', speed: 3.15 })); near(3.15 / g.cycles, (1.7 * 1 + 1.75 * 1.7) / 2, 1e-6);
  const plain = await graphWith(CLIPS, { blend: false });
  plain.run(1, actor({ state: 'run', speed: 3.15 })); near(plain.weights.run, 1, 1e-9);
});

test('weights always add up to one, however the state jumps about', async () => {
  const full = { ...CLIPS, fall: { duration: 1 }, land: { duration: 0.4 }, crouch: { duration: 1 }, crouchWalk: { duration: 1, pace: 0.5 }, action: { duration: 0.5 } };
  for (const clips of [CLIPS, full]) for (const fade of [0, 0.15, 0.6]) {
    const g = await graphWith(clips, { fade }), states = ['idle', 'walk', 'run', 'jump', 'fall', 'slide'];
    let seed = 7, landings = 0; const next = (n) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 400; i++) {
      const state = states[next(6)], air = next(2) === 0;
      if (next(9) === 0) g.show(Object.keys(clips)[next(Object.keys(clips).length)]);
      g.step(DT * (1 + next(4)), actor({ state, speed: next(50) / 10, vel: [0, next(12) - 6, 0], grounded: !air, crouched: next(3) === 0, landings: landings += next(2) }));
      near(total(g), 1, 1e-6, `step ${i}`);
      for (const [slot, t] of Object.entries(g.times)) assert.ok(t >= 0 && t <= clips[slot].duration, `${slot} at ${t}`);
      assert.ok(Object.values(g.weights).every((w) => w >= 0) && g.bend >= 0 && g.bend <= 1);
    }
  }
  assert.deepEqual((await graphWith({})).run(0.1, actor()).weights, {}, 'a model with no clips is fine');
});

test('a jump clip is stretched to the time in the air, and falling starts part-way', async () => {
  const g = await graphWith();
  const air = airTime(9.81, 1.2);
  g.run(air - DT, actor({ state: 'jump', grounded: false, vel: [0, 1, 0] })); near(g.times.jump, 0.6, 0.02);
  const natural = await graphWith(CLIPS, { fit: false });
  natural.run(0.3, actor({ state: 'jump', grounded: false, vel: [0, 1, 0] })); near(natural.times.jump, 0.3, 1e-6);
  const ledge = await graphWith();
  ledge.run(DT, actor({ state: 'fall', grounded: false, vel: [0, -1, 0] })); assert.ok(ledge.times.jump >= 0.3);
  const both = await graphWith({ ...CLIPS, fall: { duration: 1 } });
  both.run(0.5, actor({ state: 'jump', grounded: false, vel: [0, 2, 0] })); assert.equal(both.layer, 'jump');
  both.run(0.5, actor({ state: 'fall', grounded: false, vel: [0, -2, 0] })); near(both.weights.fall, 1, 1e-6);
});

test('a real jump: landing bends the knees, harder from higher, and a kerb does not', async () => {
  const deepest = async (jumpHeight, options) => {
    const g = await graphWith(CLIPS, options), c = run(make([], { jumpHeight }), 0.3);
    let most = 0; g.step(DT, c);
    c.world.step(DT); c.step(DT, { jump: true });
    run(c, 3, {}, () => { g.step(DT, c); most = Math.max(most, g.bend); });
    near(g.weights.idle, 1, 1e-6); assert.equal(g.bend, 0, 'it recovers');
    return most;
  };
  const low = await deepest(0.8), high = await deepest(3);
  assert.ok(low > 0.1 && high > low + 0.15, `${low} ${high}`);
  assert.equal(await deepest(0.2), 0); assert.equal(await deepest(3, { dip: false }), 0);
});

test('an action keeps to the upper body on the move, then lets go', async () => {
  const g = await graphWith({ ...CLIPS, action: { duration: 1 } });
  g.run(0.2, actor()); g.act(); g.run(0.5, actor()); near(g.action.upper, 1, 1e-6); near(g.action.lower, 1, 1e-6);
  g.run(0.2, actor({ state: 'walk', speed: 1.8 })); near(g.action.lower, 0, 1e-6); assert.ok(g.action.upper > 0.6);
  g.run(0.5, actor()); assert.equal(g.action.upper, 0);
  g.show('walk'); g.run(0.5, actor()); near(g.weights.walk, 1, 1e-6, 'preview');
  g.run(0.5, actor({ state: 'run', speed: 4.5 })); assert.equal(g.preview, null, 'moving ends a preview'); near(g.weights.run, 1, 1e-6);
});

test('a leg reaches its target without stretching, knee forward, foot angle kept', async () => {
  const { reach } = await import('../assets/js/rosetta3d/foot-ik.mjs');
  const leg = (bend) => {
    const root = new THREE.Object3D(), thigh = new THREE.Object3D(), shin = new THREE.Object3D(), foot = new THREE.Object3D();
    root.rotation.y = 0.7; root.add(thigh); thigh.add(shin); shin.add(foot);
    thigh.position.y = 1; shin.position.y = -0.45; foot.position.y = -0.42; thigh.rotation.x = -bend; shin.rotation.x = bend * 2; foot.rotation.set(0.2, 0.1, 0);
    root.updateMatrixWorld(true);
    return { root, thigh, shin, foot };
  };
  const at = (o) => o.getWorldPosition(new THREE.Vector3()), forward = new THREE.Vector3(Math.sin(0.7), 0, Math.cos(0.7));
  for (const bend of [0, 0.3, 0.8]) for (const [x, y, z] of [[0, 0.3, 0], [0.1, 0.45, 0.2], [-0.15, 0.25, -0.1]]) {
    const l = leg(bend), target = new THREE.Vector3(x, y, z), was = l.foot.getWorldQuaternion(new THREE.Quaternion());
    reach(THREE, l, target, forward);
    assert.ok(at(l.foot).distanceTo(target) < 1e-4, `${bend}: ${at(l.foot).toArray()}`);
    near(at(l.thigh).distanceTo(at(l.shin)), 0.45, 1e-6); near(at(l.shin).distanceTo(at(l.foot)), 0.42, 1e-6);
    assert.ok(was.angleTo(l.foot.getWorldQuaternion(new THREE.Quaternion())) < 1e-4);
    const mid = at(l.thigh).add(at(l.foot)).multiplyScalar(0.5);
    assert.ok(at(l.shin).sub(mid).dot(forward) > 0, 'the knee points forward');
  }
  const far = leg(0.2); reach(THREE, far, new THREE.Vector3(0, -3, 0), forward);
  assert.ok(at(far.foot).y > 0.12, 'out of reach: straight, not stretched'); assert.ok(at(far.foot).toArray().every(Number.isFinite));
});

test('stride speed comes from the foot on the ground, for a walk and for a run with both feet in the air', async () => {
  const { strideOf } = await import('../assets/js/rosetta3d/animation-graph.mjs');
  // A foot that is down for `share` of the cycle, moving back at 2 m/s, then swings forward again.
  const foot = (share, lift, duration = 0.8, N = 48) => Array.from({ length: N }, (_, i) => {
    const t = (i / N + 0.3) % 1, reach = 2 * share * duration;
    return t < share ? { along: reach / 2 - 2 * t * duration, up: 0.08 } : { along: -reach / 2 + reach * (t - share) / (1 - share), up: 0.08 + lift * Math.sin(Math.PI * (t - share) / (1 - share)) };
  });
  for (const share of [0.6, 0.5, 0.3]) near(strideOf(foot(share, 0.3), 0.8).speed, 2, 0.05, `down ${share}`);
  near(strideOf(foot(0.55, 0.02), 0.8).speed, 2, 0.1, 'a low swing does not fool it');
  near(strideOf(foot(0.5, 0.3), 0.8).lead, 0.7, 0.03);
  assert.equal(strideOf(Array(8).fill({ along: 0, up: 0 }), 1).speed, 0);
});

/* ── Scene editor ────────────────────────────────────────────────── */
const editing = () => import('../assets/js/rosetta3d/scene-edit.mjs');
const starters = async () => (await import('../assets/js/rosetta3d/starter-levels.mjs')).LEVELS;

test('every goal in the starter levels can be reached', async () => {
  const levels = await starters();
  const routes = {
    village: [[-3, 10], [-3, 4], [-9, 4], [-3, 4], [-3, -2.5], [4, -1], [8, -1], [8, -9.3]],
    dungeon: [[0, 10], [0, 2], [-6, 2], [-13, 2, { crouch: true }], [-6, 2, { crouch: true }], [6, 2], [8, 2], [10, 1, { when: (m) => m('lift-1').pos[1] < -1.49 }], [14.5, 1, { when: (m) => m('lift-1').pos[1] > 1.4 }]],
    sky: [[0, 4.2], [0, 0.6, { run: true, jumpAt: 3.75 }], [0, 0.2], [1.3, -3.8, { run: true, jumpAt: -0.7 }], [1, -4.2], [0, -8.8, { run: true, jumpAt: -5.2 }],
      [0, -11.6, { when: (m) => m('moving-block-1').pos[2] > -11.65 }], [0, -23, { when: (m) => m('moving-block-1').pos[2] < -19.55, jumpAt: -20.5 }], [0.6, -23.4], [4.8, -23.6, { run: true, jumpWhen: (p) => p[0] > 1.7 }], [11, -23.6]],
    physics: [[0, 15], [0, 8], [-8, 13.4], [-8, 10.6], [-8, 13], [0, 8], [-6, 3], [-8, 3], [-8, -4, { run: true }], [-8, 0], [0, 0], [2, 9], [8, 10.5], [8, 6.2], [8, 8.5], [8, 5.4, { jumpAt: 6.9 }], [8, 3.4, { jumpAt: 5.6 }], [5, 3.2], [5, -2], [9, -1.5], ...[1, 2, 3, 4].flatMap(() => [[9, -4.6, { run: true }], [9, -1.5]]), [5, -2.6], [0, -1.5], [0, -13.8]],
    lantern: [[0, 13.1, { grab: true }], [0, 6], [0, 2], [-3.4, 1.8], [-3.5, -3.2], [1.6, -3.4, { grab: true }], [1.2, -3.4], [-3.5, -3.2], [-3.4, 1.8], [0, 2], [0, 5.5], [-7.4, 7], [-8.8, 0], [-8, -8.8], [0, -8.8], [0, -14.2]],
    wilderness: [[2, 18], [10, 15], [22, 14], [26, 14], [22, 14], [10, 15], [2, 18], [6, 2, { run: true }], [14, -26, { run: true }], [6, 2, { run: true }], [2, 18, { run: true }], [-6, 10], [-12, 7, { run: true }], [-18, 4, { run: true }]],
  };
  assert.deepEqual(Object.keys(routes), Object.keys(levels).filter((k) => k !== 'testing-grounds'));
  for (const [id, route] of Object.entries(routes)) {
    const { scene: level } = levels[id], { c, seen } = play(route, {}, level);
    for (const z of level.zones) assert.ok(seen.has(z.id), `${id}: ${z.label}; finished at ${c.pos.map((n) => n.toFixed(2))}, respawns ${c.respawns}`);
  }
});

test('built-in levels pass their own level check', async () => {
  const { review, MAX_THINGS, toFile, fromFile } = await editing();
  for (const [id, { scene: level }] of Object.entries(await starters())) {
    assert.deepEqual(review(level).map((r) => r.text), [], id);
    assert.ok(level.objects.length + level.zones.length <= MAX_THINGS);
    assert.deepEqual(fromFile(toFile(level)), level, 'saving and opening changes nothing');
  }
});

test('the level check spots what would spoil a playtest', async () => {
  const E = await editing();
  const base = E.addPiece(E.emptyScene(), 'goal', [5, 0, 0]).scene, kinds = (s) => E.review(s).map((r) => `${r.kind}: ${r.text}`).join('\n');
  assert.equal(kinds(base), '');
  assert.match(kinds(E.emptyScene()), /tip: There is no goal/);
  assert.match(kinds(E.addPiece(base, 'block', [0, 0, 5]).scene), /problem: The start is inside/);
  assert.match(kinds(E.setFloor(base, 0)), /problem: There is nothing under the start/);
  assert.match(kinds(E.move(base, [E.START], [0, 5, 0])), /tip: The player starts 5.0 m/);
  const buried = E.addPiece(base, 'block', [5, 0, 0]);
  assert.match(kinds(E.resize(buried.scene, buried.ids[0], [6, 6, 6])), /problem: Nobody can reach/);
  assert.match(kinds(E.move(base, ['goal-1'], [60, 0, 0])), /Nobody can reach[^]*outside the level/);
  const mover = E.addPiece(base, 'ferry', [-6, 0, 4]).scene;
  assert.equal(kinds(mover), '');
  assert.match(kinds(E.addPiece(mover, 'wall', [-6, 0, -3]).scene), /“Moving block 1” moves into “Wall 1”/);
});

test('pieces go in whole, land on the floor and turn as one', async () => {
  const E = await editing();
  for (const piece of Object.keys(E.PIECES)) {
    const start = E.emptyScene(), { scene: s, ids } = E.addPiece(start, piece, [3, 0, -4]);
    validateScene(s);
    assert.deepEqual(E.expand(s, [ids[0]]).sort(), [...ids].sort(), `${piece} is one group`);
    if (!['lift', 'platform', 'ramp'].includes(piece)) near(E.boundsOf(s, ids).min[1], 0, 1e-6, piece);
    // Four quarter turns come home, shape and all.
    let t = s; for (let i = 0; i < 4; i++) t = E.turn(t, ids, 90, [3, 0, -4]);
    for (const id of ids) {
      const a = E.find(s, id), b = E.find(t, id);
      a.pos.forEach((v, i) => near(b.pos[i], v, 1e-3, piece));
      if (a.rot) rotationAxes(a.rot).flat().forEach((v, i) => near(rotationAxes(b.rot).flat()[i], v, 1e-4, piece));
    }
    // Turned pieces collide where they are drawn: rotating the box or rotating the ray agree.
    const twin = E.duplicate(s, ids);
    assert.equal(new Set([...twin.scene.objects, ...twin.scene.zones].map((x) => x.id)).size, s.objects.length + s.zones.length + ids.length);
    if (ids.length > 1) assert.notEqual(E.find(twin.scene, twin.ids[0]).group, E.find(s, ids[0]).group);
  }
  const { scene: ramped, ids } = E.addPiece(E.emptyScene(), 'ramp', [0, 0, 0]);
  const c = run(enter(E.turn({ ...ramped, spawn: { pos: [-4, 0, 0], yaw: 90 } }, ids, -90)), 3, { x: 1 });
  assert.ok(c.pos[0] > 0, 'a turned ramp is still a ramp');
});

test('sizes keep their base, drops rest on what is below, new things find room', async () => {
  const E = await editing();
  let { scene: s, ids: [wall] } = E.addPiece(E.emptyScene(), 'wall', [0, 0, 0]);
  s = E.resize(s, wall, [2, 5, 0.3]); assert.deepEqual(E.find(s, wall).pos, [0, 2.5, 0]);
  const crate = E.addPiece(s, 'crate', [0, 9, 0]);
  near(E.boundsOf(E.drop(crate.scene, crate.ids), crate.ids).min[1], 5, 1e-6, 'on the wall');
  near(E.boundsOf(E.drop(E.move(crate.scene, crate.ids, [6, 0, 0]), crate.ids), crate.ids).min[1], 0, 1e-6, 'on the floor');
  const lift = E.addPiece(s, 'lift', [8, 0, 8]); assert.equal(E.drop(lift.scene, lift.ids), lift.scene, 'a lift stays sunk in the floor');
  let crowd = E.emptyScene();
  for (let i = 0; i < 12; i++) crowd = E.addPiece(crowd, 'block', E.clearSpot(crowd, 'block', [0, 0, 0])).scene;
  const w = createWorld(crowd); for (const a of w.boxes) for (const b of w.boxes) if (a !== b && a.id !== 'ground' && b.id !== 'ground') assert.ok([0, 1, 2].some((i) => a.min[i] >= b.max[i] - 0.02 || b.min[i] >= a.max[i] - 0.02), `${a.id} ${b.id}`);
});

test('random edits always leave a valid level, and undo walks all the way back', async () => {
  const E = await editing(), first = E.addPiece(E.emptyScene(), 'house', [0, 0, -4]).scene, log = E.createHistory(first), frozen = JSON.stringify(first);
  let seed = 11; const r = (n) => (seed = (seed * 16807) % 2147483647) % n;
  const steps = [first];
  for (let i = 0; i < 250; i++) {
    const s = log.now, all = [...s.objects, ...s.zones].map((t) => t.id).concat(E.START), ids = E.expand(s, [all[r(all.length)], all[r(all.length)]]);
    const next = [
      () => E.addPiece(s, Object.keys(E.PIECES)[r(15)], [r(20) - 10, r(3), r(20) - 10], r(24) * 15).scene, () => E.move(s, ids, [r(9) - 4, r(3) - 1, r(9) - 4]), () => E.turn(s, ids, r(24) * 15),
      () => (E.find(s, ids[0])?.size ? E.resize(s, ids[0], [r(5), r(5) + 1, r(5) + 1]) : s), () => E.duplicate(s, ids, [1, 0, 0]).scene, () => (r(3) ? s : E.remove(s, ids)),
      () => E.group(s, ids), () => E.ungroup(s, ids), () => E.drop(s, ids), () => E.setFloor(s, r(2) * 30),
    ][r(10)]();
    if (next !== s) { log.commit(next); steps.push(next); }
    validateScene(next); E.review(next);
    if (next.objects.length > 300) log.commit(E.remove(next, all));
    if (next.objects.length > 300) steps.push(log.now);
  }
  const last = log.now;
  for (let i = steps.length - 2; i >= Math.max(0, steps.length - 201); i--) assert.equal(log.undo(), steps[i]);
  while (log.canRedo) log.redo();
  assert.equal(log.now, last); assert.equal(JSON.stringify(first), frozen, 'nothing was changed in place');
  const typing = E.createHistory(first); typing.commit(steps[1], 'x', 0); typing.commit(steps[2], 'x', 100); typing.commit(steps[3], 'x', 5000);
  assert.equal(typing.undo(), steps[2]); assert.equal(typing.undo(), first, 'quick changes to one thing undo together');
});

test('level files are checked, and swapping levels keeps the same world', async () => {
  const E = await editing();
  assert.throws(() => E.fromFile('{'), /damaged/); assert.throws(() => E.fromFile('{"format":"x"}'), /not a ClassroomOS/);
  const odd = JSON.parse(E.toFile(E.emptyScene())); odd.objects[0].evil = 1; odd.objects[0].size[0] = 1e9; assert.throws(() => E.fromFile(JSON.stringify(odd)), /too big/);
  odd.objects[0].size[0] = 10; assert.equal(E.fromFile(JSON.stringify(odd)).objects[0].evil, undefined);
  const c = run(enter(TESTING_GROUNDS), 0.5), next = E.addPiece(E.emptyScene(), 'block', [0, 0, 0]).scene;
  c.world.load({ ...next, spawn: { pos: [0, 1, 0], yaw: 90 } }); c.respawn(); run(c, 0.5);
  assert.deepEqual(c.pos.map((v) => +v.toFixed(3)), [0, 1, 0]); assert.equal(c.world.movers.length, 0); near(c.yaw, Math.PI / 2, 1e-9);
});

/* ── Land, water and plants ─────────────────────────────────────────── */
const T = await import('../assets/js/rosetta3d/terrain.mjs');
const { createWorld: landWorld, createCharacter: landWalker } = await import('../assets/js/rosetta3d/controller.mjs');
const { emptyScene: blank, setLand, groundAt, addPiece: put, find: seek, setFloor: refloor, drop: settle, START: FIRST } = await import('../assets/js/rosetta3d/scene-edit.mjs');
const { validateScene: check } = await import('../assets/js/rosetta3d/scene.mjs');
const noise = simKit.SimKit.noise.fbm;
const landFrom = (fn, cells = 64) => { const l = T.makeShape('flat', { cells, noise }); for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) l.heights[j * l.row + i] = fn(i * l.cell - l.half, j * l.cell - l.half); return T.readLand(T.packLand(l)); };
const walkOn = (scene, input, seconds, options) => { const w = landWorld(scene), c = landWalker(w, options), log = []; for (let i = 0; i < seconds * 60; i++) { w.step(1 / 60); c.step(1 / 60, typeof input === 'function' ? input(c, i / 60) : input); log.push([...c.pos, c.state]); } return { c, w, log }; };

test('land survives saving, and damaged land is refused', () => {
  const land = T.autoPaint(T.makeShape('mountains', { cells: 64, seed: 3, noise }), null, noise), scene = check(JSON.parse(JSON.stringify({ ...setLand(blank('Peaks'), land), water: { level: 1 }, plants: [{ kind: 'pine', at: [1, 2, 1] }] })));
  const back = T.readLand(scene.terrain);
  assert.ok(back.heights.every((h, i) => Math.abs(h - land.heights[i]) <= 0.0051));
  assert.deepEqual([...back.paint], [...land.paint]);
  assert.deepEqual([scene.water, scene.plants], [{ level: 1 }, [{ kind: 'pine', at: [1, 2, 1] }]]);
  assert.throws(() => check({ ...scene, terrain: { ...scene.terrain, heights: scene.terrain.heights.slice(8) } }), /damaged/);
  assert.throws(() => check({ ...scene, terrain: { ...scene.terrain, cells: 5000 } }), /damaged/);
  assert.throws(() => check({ ...scene, water: { level: 'x' } }), /water/);
});

test('rays and capsules agree with the height of the land', () => {
  const land = T.readLand(T.packLand(T.makeShape('mountains', { cells: 64, seed: 2, noise })));
  let hits = 0;
  for (let n = 0; n < 400; n++) {
    const a = n * 2.39996, r = (n / 400) * land.half * 0.9, from = [Math.cos(a) * r, 26, Math.sin(a) * r], to = [Math.cos(a * 1.7) * 15, -10, Math.sin(a * 1.3) * 15];
    const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), dir = d.map((v) => v / l), hit = T.rayLand(land, from, dir, 80);
    let t = 0; while (t < 80 && T.heightAt(land, from[0] + dir[0] * t, from[2] + dir[2] * t) < from[1] + dir[1] * t) t += 0.02;   // the slow, obvious way
    assert.ok(hit, `ray ${n} missed`); hits++;
    assert.ok(Math.abs(hit.t - t) < 0.1, `ray ${n}: ${hit.t} not ${t}`);
    const p = from.map((v, i) => v + dir[i] * hit.t);
    assert.ok(Math.abs(T.heightAt(land, p[0], p[2]) - p[1]) < 0.01);
    const down = T.rayLand(land, [p[0], 40, p[2]], [0, -1, 0], 80);
    assert.ok(Math.abs(40 - down.t - T.heightAt(land, p[0], p[2])) < 1e-6);
  }
  assert.equal(hits, 400);
  const slope = landFrom((x) => x * 0.5), clear = T.touchLand(slope, 0, 0, 1, 2, 0.3), deep = T.touchLand(slope, 0, 0, 0.2, 1, 0.3);
  assert.equal(clear, null);
  assert.ok(Math.abs(deep.depth - (0.3 - 0.2 * Math.cos(Math.atan(0.5)))) < 0.01, 'depth is measured square to the slope');
  assert.ok(T.touchLand(slope, 0, 0, -1, 0, 0.3).depth > 0.3, 'a capsule under the ground is pushed out');
});

test('a character walks over hills with its feet on the ground, and cannot walk up a cliff', () => {
  const hills = setLand(blank('Hills'), landFrom((x, z) => 1.2 * Math.sin(x * 0.35) * Math.cos(z * 0.3)));
  const { log, w } = walkOn(hills, (c, t) => ({ x: Math.sin(t * 0.4), z: -1, run: t > 3 }), 8);
  for (const [x, y, z, state] of log.slice(20)) { assert.ok(Math.abs(y - T.heightAt(w.land, x, z)) < 0.06, `feet off the ground at ${x},${z}`); assert.notEqual(state, 'fall'); }
  const cliff = walkOn(setLand(blank('Cliff'), landFrom((x, z) => Math.max(0, Math.min(8, (-z) * 2)))), { x: 0, z: -1, run: true }, 6);
  assert.ok(cliff.c.pos[1] < 1.2, `climbed a 63 degree cliff to ${cliff.c.pos[1]}`);
});

test('nobody gets stuck or falls through rough ground', () => {
  const rough = setLand(blank('Rough'), T.sculpt(T.makeShape('mountains', { cells: 64, seed: 5, noise }), 'rough', { x: 0, z: 0, radius: 24, amount: 3, noise }));
  for (let n = 0; n < 6; n++) {
    const { log, w, c } = walkOn(rough, (_, t) => ({ x: Math.sin(n + t * 0.7), z: Math.cos(n * 2 + t * 0.5), run: true, jump: t % 1.5 < 0.02 }), 12);
    for (const [x, y, z] of log) assert.ok(y > T.heightAt(w.land, x, z) - 0.25, `under the ground at ${x},${y},${z}`);
    assert.equal(c.respawns, 0);
  }
});

test('deep water makes the character swim, shallow water only slows it, and it can climb out', () => {
  const pool = { ...setLand(blank('Pool'), landFrom((x, z) => (z > 6 ? 0 : z > -6 ? Math.max(-3, (z - 6) * 0.5) : Math.min(0, -3 + (-6 - z) * 0.5)))), water: { level: -0.1 } };
  const { log, c } = walkOn(pool, { x: 0, z: -1, run: true }, 14);
  const states = new Set(log.map((l) => l[3]));
  assert.ok(states.has('swim'), [...states].join());
  const swimming = log.filter((l) => l[3] === 'swim').slice(60).map((l) => l[1]);
  assert.ok(Math.min(...swimming) > -2 && Math.max(...swimming) < -0.8, 'floats with its head out');
  assert.ok(c.pos[2] < -13 && c.grounded && c.pos[1] > -0.1, `climbed out: ${c.pos}`);
  const ford = (depth) => { const { log: l } = walkOn({ ...setLand(blank('Ford'), landFrom(() => 0)), water: { level: depth } }, { x: 0, z: -1 }, 2); return l[0][2] - l.at(-1)[2]; };
  assert.ok(ford(0.8) < ford(-1) * 0.85 && ford(0.8) > ford(-1) * 0.4);
});

test('trunks stop you, tall grass does not', () => {
  const [, , z] = blank('Wood').spawn.pos, tree = (kind) => ({ ...blank('Wood'), plants: [{ kind, at: [0, z - 3, 1] }] });
  assert.ok(walkOn(tree('oak'), { x: 0, z: -1 }, 4).c.pos[2] > z - 3);
  assert.ok(walkOn(tree('grass'), { x: 0, z: -1 }, 4).c.pos[2] < z - 4);
});

test('brushes change only what is under them and never the land they were given', () => {
  const flat = T.makeShape('flat', { cells: 64, noise }), before = Float32Array.from(flat.heights), brush = { x: 3, z: -4, radius: 4, noise };
  const up = T.sculpt(flat, 'raise', { ...brush, amount: 2 });
  assert.deepEqual(flat.heights, before);
  assert.ok(Math.abs(T.heightAt(up, 3, -4) - 2) < 0.1 && T.heightAt(up, 3, 1) === 0 && T.heightAt(up, 8, -4) === 0);
  assert.ok(T.heightAt(T.sculpt(up, 'lower', { ...brush, amount: 1 }), 3, -4) < 1.2);
  assert.ok(T.heightAt(T.sculpt(up, 'smooth', { ...brush, amount: 1 }), 3, -4) < T.heightAt(up, 3, -4));
  assert.ok(Math.abs(T.heightAt(T.sculpt(up, 'flatten', { ...brush, amount: 1, target: 1 }), 3, -4) - 1) < 0.05);
  const painted = T.paintLand(up, 'rock', brush);
  assert.deepEqual(new Set(painted.paint), new Set([0, 4]));
  assert.ok(T.readLand(T.packLand(T.sculpt(up, 'raise', { ...brush, amount: 999 }))).high <= T.HIGHEST);
});

test('things ride up and down with the ground they stand on', () => {
  let { scene, ids } = put(blank('Hill'), 'crate', [6, 0, 0]);
  const flying = put(scene, 'platform', [-6, 5, 0]); scene = flying.scene;
  const y = (s, id) => seek(s, id).pos[1], was = [y(scene, ids[0]), y(scene, flying.ids[0])], raised = setLand(scene, landFrom(() => 3));
  assert.ok(Math.abs(y(raised, ids[0]) - was[0] - 3) < 0.01);
  assert.equal(y(raised, flying.ids[0]), was[1], 'what floats stays where it was');
  assert.ok(Math.abs(raised.spawn.pos[1] - 3) < 0.01);
  const buried = { ...raised, objects: raised.objects.map((o) => (o.id === ids[0] ? { ...o, pos: [6, 1, 0] } : o)) };
  assert.ok(Math.abs(y(settle(buried, ids), ids[0]) - 3.5) < 0.01, 'Drop digs out what is buried');
  assert.equal(refloor(raised, 40).terrain, undefined);
  assert.equal(groundAt(refloor(raised, 40), 0, 0), 0);
  assert.ok(FIRST);
});

test('plants keep their distance and stay off cliffs, water and full levels', () => {
  let seed = 1; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const land = landFrom((x) => (x < 0 ? -2 : x < 2 ? -2 + x * 3 : 4)), brush = { x: 0, z: 0, radius: 15, tries: 900, land, water: 0, random };
  const grown = T.growPlants([], 'pine', brush), [{ at }] = grown;
  assert.ok(at.length / 3 > 20);
  for (let i = 0; i < at.length; i += 3) { assert.ok(at[i] >= 2 && at[i + 2] > 0.7); for (let j = 0; j < i; j += 3) assert.ok(Math.hypot(at[i] - at[j], at[i + 1] - at[j + 1]) >= T.PLANTS.pine.gap - 0.02); }
  assert.equal(T.clearPlants(grown, { x: 100, z: 0, radius: 2 }), grown, 'nothing cleared: nothing changed');
  assert.equal(T.clearPlants(grown, { x: 0, z: 0, radius: 60 }).length, 0);
  assert.throws(() => T.checkPlants([{ kind: 'pine', at: new Array(2000 * 3).fill(1) }]), /too many/);
});

test('every ready-made landscape has a dry, gentle place to start', () => {
  for (const kind of Object.keys(T.SHAPES)) for (const cells of T.SIZES) for (let seed = 1; seed <= 4; seed++) {
    const scene = setLand(blank(kind), T.makeShape(kind, { cells, seed, noise })), [x, y, z] = scene.spawn.pos, land = T.readLand(scene.terrain);
    assert.ok(y > (T.SHAPE_WATER[kind] ?? -99) + 0.2, `${kind} ${cells} ${seed} starts under water`);
    assert.ok(T.normalAt(land, x, z)[1] > 0.8, `${kind} ${cells} ${seed} starts on a cliff`);
  }
});

/* ── Physics ────────────────────────────────────────────────────────── */
const G9 = 9.81;
const thing = (id, pos, size, weight, more = {}) => { const { rot = [0, 0, 0], type = 'box', ...p } = more; return { id, type, pos, size: Array.isArray(size) ? size : [size, size, size], rot, color: '#888888', physics: weight ? { weight, bounce: 0, grip: 0.6, ...p } : undefined }; };
const lab = (objects, more = {}) => { const s = blank('Lab', 60); return check({ ...s, ...more, spawn: { pos: [25, 0, 25], yaw: 0 }, objects: [...s.objects, ...objects] }); };
const simulate = (scene, seconds, each) => { const w = landWorld(scene); for (let i = 0; i < seconds * 60; i++) { w.step(1 / 60); each?.(w, (i + 1) / 60); } return w; };
const body = (w, id) => w.physics.bodies.find((b) => b.id === id);
const close = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, expected ${b} ± ${by}`);

test('things fall as fast as they should, on Earth and on the Moon', () => {
  const s = lab([thing('a', [0, 20, 0], 1, 5), thing('b', [4, 20, 0], 1, 500, { type: 'ball' })]);
  for (const g of [G9, 1.62]) { const w = landWorld(s); w.gravity = g; for (let i = 0; i < 90; i++) w.step(1 / 60); for (const id of 'ab') close(20 - body(w, id).p[1], g * 1.5 ** 2 / 2, g * 0.03, `${id} at ${g}`); }
});

test('a stack of ten crates stands still and falls asleep', () => {
  const w = simulate(lab(Array.from({ length: 10 }, (_, i) => thing(`c${i}`, [0, 0.4 + i * 0.8, 0], 0.8, 20))), 6);
  for (let i = 0; i < 10; i++) { const b = body(w, `c${i}`); close(b.p[1], 0.4 + i * 0.8, 0.03, `crate ${i}`); close(Math.hypot(b.p[0], b.p[2]), 0, 0.02, `crate ${i} drift`); }
  assert.ok(w.physics.asleep);
});

test('friction holds a crate on a gentle ramp and lets it slide on a steep one', () => {
  const on = (angle, grip) => { const a = angle * Math.PI / 180, up = [0, Math.cos(a), Math.sin(a)]; const ramp = { ...thing('ramp', [0, 5, 0], [6, 1, 20], 0), rot: [angle, 0, 0] };
    const s = lab([ramp, thing('c', up.map((v, i) => v * 0.9 + (i === 1 ? 5 : 0)), 0.8, 20, { rot: [angle, 0, 0], grip })]), w = simulate(s, 1.5); return Math.hypot(...body(w, 'c').p.map((v, i) => v - s.objects.at(-1).pos[i])); };
  assert.ok(on(20, 0.6) < 0.03, 'tan 20° is less than the friction');
  const g = Math.sqrt(0.6 * 0.3), a = 30 * Math.PI / 180;   // two materials share the geometric mean
  close(on(30, 0.3), 0.5 * G9 * (Math.sin(a) - g * Math.cos(a)) * 1.5 ** 2, 0.12, 'slides at g(sin a − µ cos a)');
});

test('a ball rolls down a ramp at five sevenths of the sliding speed, then stops on the flat', () => {
  const a = 10 * Math.PI / 180, ramp = { ...thing('ramp', [0, 5, 0], [6, 1, 30], 0), rot: [10, 0, 0] }, s = lab([ramp, thing('b', [0, 5 + Math.cos(a), Math.sin(a)], 1, 10, { type: 'ball', grip: 1 })]);
  const w = simulate(s, 2), d = Math.hypot(...body(w, 'b').p.map((v, i) => v - s.objects.at(-1).pos[i]));
  close(d, 5 / 7 * G9 * Math.sin(a) * 2, 0.25, 'distance');
  const flat = landWorld(lab([thing('b', [0, 0.25, 0], 0.5, 5, { type: 'ball' })])); flat.physics.push(body(flat, 'b'), [10, 0, 0], [0, 0.25, 0]); for (let i = 0; i < 60 * 25; i++) flat.step(1 / 60);
  assert.ok(flat.physics.asleep && body(flat, 'b').p[0] > 4, `rolled ${body(flat, 'b').p[0]}`);
});

test('a bounce keeps the share of speed it is told to', () => {
  let top = 0, hit = false; simulate(lab([thing('b', [0, 3.25, 0], 0.5, 1, { type: 'ball', bounce: 0.8 })]), 1.8, (w) => { const b = body(w, 'b'); if (b.v[1] > 1) hit = true; if (hit) top = Math.max(top, b.p[1] - 0.25); });
  close(top, 3 * 0.64, 0.12, 'rebound height is e² of the drop');
});

test('a collision keeps the total momentum', () => {
  const w = landWorld(lab([thing('a', [-2, 10, 0], 0.5, 3, { type: 'ball', bounce: 1 }), thing('b', [0, 10, 0], 0.5, 1, { type: 'ball', bounce: 1 })])); w.gravity = 0; w.physics.push(body(w, 'a'), [12, 0, 0], [-2, 10, 0]);
  for (let i = 0; i < 90; i++) w.step(1 / 60);
  close(body(w, 'a').v[0], 2, 0.1, 'heavy ball'); close(body(w, 'b').v[0], 6, 0.15, 'light ball');
});

test('pendulums and springs keep the time physics gives them', () => {
  const beat = (scene, id, axis, seconds) => { const zero = []; let was = null; simulate(scene, seconds, (w, t) => { const v = body(w, id).v[axis]; if (was !== null && was < 0 && v >= 0) zero.push(t); was = v; }); return (zero.at(-1) - zero[0]) / (zero.length - 1); };
  const L = 4, swing = lab([thing('b', [L * Math.sin(0.15), 10 - L * Math.cos(0.15), 0], 0.4, 20, { type: 'ball' })], { joints: [{ id: 'r', type: 'rope', a: 'b', from: [L * Math.sin(0.15), 10 - L * Math.cos(0.15), 0], to: [0, 10, 0], length: L }] });
  close(beat(swing, 'b', 0, 16), 2 * Math.PI * Math.sqrt(L / G9), 0.12, 'pendulum period');
  const spring = lab([thing('b', [0, 8, 0], 0.5, 10)], { joints: [{ id: 's', type: 'spring', a: 'b', from: [0, 8, 0], to: [0, 10, 0], length: 2, strength: 200 }] });
  close(beat(spring, 'b', 1, 12), 2 * Math.PI * Math.sqrt(10 / 200), 0.05, 'spring period');
  close(body(simulate(spring, 60), 'b').p[1], 8 - 10 * G9 / 200, 0.03, 'stretch is weight ÷ strength');
});

test('joints hold together under load', () => {
  const planks = Array.from({ length: 8 }, (_, i) => thing(`p${i}`, [0, 5, i * 0.8 - 2.8], [2, 0.12, 0.76], 12)), joints = [];
  for (let i = 0; i <= 8; i++) joints.push({ id: `h${i}`, type: 'hinge', a: `p${Math.min(i, 7)}`, ...(i && i < 8 && { b: `p${i - 1}` }), at: [0, 5, i * 0.8 - 3.2], axis: [1, 0, 0] });
  const s = lab(planks, { joints }); let worst = 0;
  const w = landWorld(s), c = landWalker(w); c.pos = [0, 5.2, 0]; c.vel = [0, 0, 0];
  for (let i = 0; i < 360; i++) { w.step(1 / 60); c.step(1 / 60, {}); for (const j of w.physics.joints) { const [p, q] = w.physics.ends(j); worst = Math.max(worst, Math.hypot(...p.map((v, k) => v - q[k]))); } }
  assert.ok(worst < 0.06, `a hinge opened ${worst} m`);
  assert.ok(c.grounded && c.pos[1] > 3.5, `standing on the bridge at ${c.pos}`);
  const door = lab([thing('d', [0.5, 1.1, 0], [1, 2, 0.1], 15)], { joints: [{ id: 'h', type: 'hinge', a: 'd', at: [0, 1.1, 0], axis: [0, 1, 0], limit: 60, motor: 90 }] }), dw = simulate(door, 4), [x, , z] = body(dw, 'd').p;
  close(Math.abs(Math.atan2(z, x)) * 180 / Math.PI, 60, 3, 'a door stops at its limit'); assert.ok(z < 0, 'a motor turns anticlockwise seen from above');
  const weld = lab([thing('a', [0, 3, 0], 1, 10), thing('b', [1.5, 3, 0], 0.5, 10)], { joints: [{ id: 'w', type: 'weld', a: 'a', b: 'b', at: [0.75, 3, 0] }] }), ww = simulate(weld, 3);
  close(Math.hypot(...body(ww, 'a').p.map((v, i) => v - body(ww, 'b').p[i])), 1.5, 0.03, 'welded pair');
});

test('wood floats at the depth its density gives, and stone sinks', () => {
  const s = { ...setLand(blank('Pond'), landFrom(() => -4)), water: { level: 0 } }; s.objects = [thing('wood', [6, 1, 0], [2, 0.5, 2], 1000), thing('stone', [-6, 1, 0], 1, 2500)];
  const w = simulate(check(s), 14);
  close(body(w, 'wood').p[1], 0, 0.05, 'half the density: half under'); close(body(w, 'stone').p[1], -3.5, 0.05, 'on the bottom');
});

test('loose things rest on sculpted land and never fall through it', () => {
  const s = setLand(blank('Rough'), T.makeShape('mountains', { cells: 64, seed: 4, noise })), land = T.readLand(s.terrain); s.objects = [];
  for (let i = 0; i < 24; i++) { const x = (i % 6) * 6 - 15, z = Math.floor(i / 6) * 8 - 12; s.objects.push(thing(`t${i}`, [x, T.heightAt(land, x, z) + 2, z], 0.8, 20, { type: i % 2 ? 'ball' : 'box' })); }
  simulate(check(s), 10, (w) => { for (const b of w.physics.bodies) if (Math.abs(b.p[0]) < land.half && Math.abs(b.p[2]) < land.half) assert.ok(b.p[1] > T.heightAt(land, b.p[0], b.p[2]) - 0.05, `${b.id} under the ground`); });
});

test('the character pushes light things, not heavy ones, and can carry and throw', () => {
  const shove = (weight) => { const s = lab([thing('c', [0, 0.45, 0], 0.9, weight)]); s.spawn = { pos: [0, 0, 3], yaw: 180 }; const { w, c } = walkOn(s, { x: 0, z: -1 }, 5); return { moved: -body(w, 'c').p[2], c, w }; };
  const light = shove(20), heavy = shove(400);
  assert.ok(light.moved > 1.5, `pushed ${light.moved}`); assert.ok(Math.abs(heavy.moved) < 0.02 && heavy.c.pos[2] > 0.5, `heavy moved ${heavy.moved}`);
  const s = lab([thing('b', [0, 0.25, 0], 0.5, 6), thing('big', [5, 0.5, 0], 1, 200)]); s.spawn = { pos: [0, 0, 1.2], yaw: 180 };
  const w = landWorld(s), c = landWalker(w), go = (n, input) => { for (let i = 0; i < n; i++) { w.step(1 / 60); c.step(1 / 60, input); } }; go(10);
  assert.deepEqual(c.grab(), { ok: true, held: 'b' }); go(60, { x: 1, z: 0 }); assert.ok(body(w, 'b').p[1] > 0.6 && Math.hypot(body(w, 'b').p[0] - c.pos[0], body(w, 'b').p[2] - c.pos[2]) < 1.2, 'it comes along');
  const from = c.pos[0]; assert.ok(c.throwIt()); go(90); assert.ok(body(w, 'b').p[0] > from + 3, 'thrown the way the character faces');
  c.pos = [5, 0, 1.2]; c.yaw = Math.PI; assert.equal(c.grab().why, 'heavy');
});

test('a crate rides a moving platform, and a person can stand on loose things', () => {
  const s = lab([{ ...thing('m', [0, 0.5, 0], [4, 1, 4], 0), motion: { by: [8, 0, 0], period: 12 } }, thing('c', [0, 1.4, 0], 0.8, 20)]); let gap = 0;
  simulate(s, 12, (w) => { gap = Math.max(gap, Math.abs(body(w, 'c').p[0] - w.movers[0].pos[0])); }); assert.ok(gap < 0.1, `slid ${gap}`);
  const t = lab([thing('c', [0, 0.5, 0], 1, 30)]); t.spawn = { pos: [0, 1.5, 0], yaw: 0 }; const { c, w } = walkOn(t, {}, 3); close(c.pos[1], 1, 0.03, 'on top'); close(body(w, 'c').p[1], 0.5, 0.02, 'crate');
});

test('physics gives the same answer twice, and a full level is quick enough', () => {
  const pile = lab(Array.from({ length: 120 }, (_, i) => thing(`t${i}`, [(i % 5) * 0.9 - 2, 0.5 + Math.floor(i / 25) * 1.1, (Math.floor(i / 5) % 5) * 0.9 - 2], 0.7, 15, { type: i % 3 ? 'box' : 'ball', bounce: 0.2 }))), at = (w) => JSON.stringify(w.physics.bodies.map((b) => [b.id, b.p]).sort());
  const t0 = performance.now(), a = simulate(pile, 3), ms = (performance.now() - t0) / 180; assert.equal(at(a), at(simulate(pile, 3)));
  assert.ok(ms < 25, `${ms} ms a step`); console.log(`# 120 loose things: ${ms.toFixed(2)} ms a step`);
});

test('joints go where their objects go, and leave with them', () => {
  const E = { put, seek }, make = put(blank('Bridge'), 'bridge', [0, 0, 0]);
  return import('../assets/js/rosetta3d/scene-edit.mjs').then((X) => {
    const span = (s) => { const w = landWorld(s); return Math.max(...w.physics.joints.map((j) => Math.hypot(...w.physics.ends(j)[0].map((v, i) => v - w.physics.ends(j)[1][i])))); };
    for (const piece of Object.keys(X.PHYSICS_PIECES)) {
      const { scene, ids } = X.addPiece(blank(piece), piece, [3, 0, -2], 90), ropes = (s) => (s.joints || []).map((j) => [j.type, j.length]);
      assert.deepEqual(check(JSON.parse(JSON.stringify(scene))), scene, `${piece} survives saving`);
      const moved = X.turn(X.move(scene, ids, [4, 1, 2]), ids, 30), copy = X.duplicate(moved, ids, [9, 0, 0]);
      assert.deepEqual(ropes(moved), ropes(scene)); assert.equal(copy.scene.joints?.length || 0, 2 * (scene.joints?.length || 0));
      const w = landWorld(copy.scene); for (const j of w.physics.joints) { const [p, q] = w.physics.ends(j), d = Math.hypot(...p.map((v, i) => v - q[i])); if (j.length === undefined) assert.ok(d < 0.01, `${piece} hinge open by ${d}`); else assert.ok(Math.abs(d - Math.hypot(...scene.joints.find((k) => k.type === j.type).from.map((v, i) => v - scene.joints.find((k) => k.type === j.type).to[i]))) < 0.01, `${piece} rope`); }
      assert.equal(X.remove(scene, ids).joints, undefined); assert.equal(X.patch(scene, scene.objects.filter((o) => o.physics).map((o) => o.id), { physics: undefined }).joints, undefined);
      assert.deepEqual(X.review(scene).filter((r) => /overlap/.test(r.text)), [], piece);
    }
    assert.ok(span(make.scene) < 0.01);
    let s = X.addPiece(blank('J'), 'block', [0, 0, 0]); const a = s.ids[0]; s = X.addPiece(s.scene, 'loose', [1.5, 0, 0]); const b = s.ids[0];
    const hinge = X.join(s.scene, 'hinge', [a, b]).scene.joints[0]; assert.deepEqual([hinge.a, hinge.b, hinge.axis], [b, a, [0, 1, 0]]); assert.ok(Math.abs(hinge.at[0] - 1.05) < 0.02);
    assert.throws(() => X.join(s.scene, 'rope', [a]), /loose/); assert.throws(() => X.join(s.scene, 'weld', [b]), /two things/);
    assert.equal(X.join(s.scene, 'rope', [b]).scene.joints[0].length, 3);
    const goal = X.addPiece(s.scene, 'goal', [5, 0, 0]), aimed = X.patch(goal.scene, goal.ids, { by: b }); assert.equal(X.remove(aimed, [b]).zones[0].by, undefined);
    assert.match(X.review(X.addPiece(s.scene, 'loose', [1.5, 0.3, 0]).scene).map((r) => r.text).join(), /overlap/);
    assert.ok(E.put);
  });
});

test('every physics piece settles down or keeps moving as it should', async () => {
  const { PHYSICS_PIECES } = await import('../assets/js/rosetta3d/scene-edit.mjs');
  for (const piece of Object.keys(PHYSICS_PIECES)) {
    const { scene, ids } = put(blank(piece), piece, [0, 0, 0]), w = simulate(check(scene), 12); let worst = 0;
    for (const b of w.physics.bodies) { const from = scene.objects.find((o) => o.id === b.id).pos; worst = Math.max(worst, Math.hypot(...b.p.map((v, i) => v - from[i]))); }
    if (piece === 'spinner') assert.ok(Math.abs(body(w, ids[1]).w[1] - Math.PI / 3) < 0.05, 'turns at 60°/s'); else { assert.ok(worst < 0.45, `${piece} wandered ${worst} m`); assert.ok(w.physics.asleep, `${piece} never settled`); }
  }
});

/* ── Light ──────────────────────────────────────────────────────────── */
const lit = () => import('../assets/js/rosetta3d/lighting.mjs');

test('the sun rises in the east, stands high in the south at noon, and the moon takes over', async () => {
  const L = await lit(), way = (h) => L.sunAt(h).map((v) => Math.round(v * 1000) / 1000);
  assert.deepEqual(way(6), [1, 0, 0]); assert.deepEqual(way(18).map((v) => v + 0), [-1, 0, 0]);
  const noon = L.sunAt(12); close(Math.asin(noon[1]) * 180 / Math.PI, 90 - 35, 1e-9, 'noon height at 35° north'); assert.ok(noon[2] > 0 && Math.abs(noon[0]) < 1e-9);
  for (let h = 0; h < 24; h += 0.5) close(Math.hypot(...L.sunAt(h, 77)), 1, 1e-9, 'a direction');
  L.sunAt(6, 90).forEach((v, i) => close(v, [0, 0, -1][i], 1e-9, 'turned'));
  assert.ok(L.skyAt({ ...L.SKY, time: 0 }).key.dir[1] > 0.5, 'moonlight comes from above'); assert.equal(L.skyAt({ ...L.SKY, time: 12 }).stars, 0); assert.ok(L.skyAt({ ...L.SKY, time: 0 }).stars > 0.99);
  assert.deepEqual([0, 6.5, 12, 23.999].map(L.clock), ['12:00 am', '6:30 am', '12:00 pm', '12:00 am']);
});

test('a whole day passes without a jump, and it is never pitch black', async () => {
  const L = await lit(), sky = { ...L.SKY, time: 3, day: 1440 }; let was = null, biggest = 0, dark = 9;
  for (let t = 0; t <= 1440; t++) {   // one minute of the day at a time
    const s = L.skyAt(sky, t), now = [...s.overhead, ...s.horizon, ...s.fill.sky, ...s.fill.ground, s.fill.power / 3, s.key.power / 3, s.stars / 4, ...s.key.color.map((v) => v * s.key.power / 3)];
    assert.ok(now.every((v) => v >= 0 && Number.isFinite(v)));
    if (was) biggest = Math.max(biggest, ...now.map((v, i) => Math.abs(v - was[i]))); was = now; dark = Math.min(dark, s.fill.power);
  }
  assert.ok(biggest < 0.02, `jumped by ${biggest}`); assert.ok(dark >= 0.5); close(L.hourAt(sky, 720), 15, 1e-9, 'half a day on');
});

test('lamps take turns without popping, and flames never flash', async () => {
  const L = await lit(), set = L.createSlots(2), offer = (...s) => s.map(([id, score]) => ({ id, score })), gains = () => Object.fromEntries(set.slots.filter((s) => s.id).map((s) => [s.id, s.gain]));
  set.update(offer(['a', 9], ['b', 5], ['c', 1], ['d', 0]), 0, true); assert.deepEqual(gains(), { a: 1, b: 1 });
  let was = gains(); for (let i = 0; i < 90; i++) { set.update(offer(['a', 9], ['b', 2], ['c', 5]), 1 / 60); const now = gains(); for (const id of 'abc') assert.ok(Math.abs((now[id] || 0) - (was[id] || 0)) < 0.06); was = now; }
  assert.deepEqual(gains(), { a: 1, c: 1 });
  set.update(offer(['a', 9], ['b', 5.5], ['c', 5]), 1 / 60); assert.deepEqual(gains(), { a: 1, c: 1 }, 'a close call changes nothing');
  for (let i = 0; i < 60; i++) set.update([], 1 / 60); assert.deepEqual(gains(), {});
  let lo = 9, hi = 0, jump = 0; for (let i = 0; i < 6000; i++) { const v = L.flicker(i / 60, 3); lo = Math.min(lo, v); hi = Math.max(hi, v); jump = Math.max(jump, Math.abs(v - L.flicker((i + 1) / 60, 3))); }
  assert.ok(lo > 0.8 && hi < 1.2 && jump < 0.02);
});

test('skies and lamps are saved, checked and edited like the rest', async () => {
  const L = await lit(), E = await import('../assets/js/rosetta3d/scene-edit.mjs');
  for (const piece of Object.keys(E.LIGHT_PIECES)) { const { scene, ids } = put(blank(piece), piece, [2, 0, 2]); assert.deepEqual(check(JSON.parse(JSON.stringify(scene))), scene, piece); assert.ok(ids.some((id) => E.find(scene, id).light)); assert.deepEqual(E.review(scene).filter((r) => r.kind === 'problem'), []); }
  let s = E.setSky(blank('S'), { time: 24 }); assert.deepEqual(s.sky, { ...L.SKY, time: 0 }); s = E.setSky(s, { turn: -90, fog: 1, day: 4 }); assert.deepEqual(s.sky, { time: 0, turn: 270, fog: 8, fill: 1, day: 30 }); assert.equal(E.setSky(s, null).sky, undefined);
  assert.deepEqual(check(s).sky, s.sky); assert.equal(E.move(s, [E.START], [1, 0, 0]).sky, s.sky, 'other edits leave it alone');
  assert.throws(() => check({ ...s, objects: [{ ...thing('a', [0, 1, 0], 1), light: { kind: 'laser' } }] }), /glow or a spot/); assert.throws(() => check({ ...s, objects: [{ ...thing('a', [0, 1, 0], 1), light: { kind: 'glow', color: 'red' } }] }), /color/);
  assert.match(E.review(E.setSky(blank('Dark'), { time: 0, fill: 0.3 })).map((r) => r.text).join(), /very dark at the start/);
  let many = blank('Many'); for (let i = 0; i < 8; i++) many = put(many, 'crystal', [i * 0.8, 0, -3]).scene; assert.match(E.review(many).map((r) => r.text).join(), /8 lamps are close together/);
  assert.throws(() => { for (let i = 0; i < 60; i++) many = put(many, 'crystal', [0, 0, 0]).scene; }, /60 lamps/);
});
