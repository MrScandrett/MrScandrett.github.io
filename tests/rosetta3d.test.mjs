import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FORMAT, inZone, rotationAxes, validateScene } from '../assets/js/rosetta3d/scene.mjs';
import { airTime, createCharacter, createWorld, takeoffSpeed } from '../assets/js/rosetta3d/controller.mjs';
import { createGame } from '../assets/js/rosetta3d/game.mjs';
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
  const c = enter(level, options), seen = new Set(), said = [], game = createGame(c.world, c, { goal: (z) => seen.add(z.id), say: (t) => said.push(t) });
  run(c, 0.2, {}, () => game.step(DT));
  const mover = (id) => c.world.boxes.find((b) => b.id === id);
  for (const [x, z, opts = {}] of waypoints) {
    // Wait (up to 20 s) for a platform the way a student does: by watching where it is.
    for (let i = 0; opts.when && i < 1200 && !opts.when(mover, c); i++) { c.world.step(DT); c.step(DT, { crouch: opts.crouch }); game.step(DT); }
    let jumped = false;
    for (let i = 0; i < 60 * 12 && Math.hypot(x - c.pos[0], z - c.pos[2]) > 0.12; i++) {
      const jump = !jumped && (opts.jumpAt !== undefined ? c.pos[2] <= opts.jumpAt : !!opts.jumpWhen?.(c.pos));
      if (jump) jumped = true;
      const d = Math.hypot(x - c.pos[0], z - c.pos[2]);
      const ease = Math.min(1, d / 0.5);
      c.world.step(DT);
      c.step(DT, { x: (x - c.pos[0]) / d * ease, z: (z - c.pos[2]) / d * ease, run: opts.run, crouch: opts.crouch, jump });
      game.step(DT);
    }
    if (opts.use) assert.ok(game.use(), `something to use at ${x}, ${z}`);
    if (opts.grab) assert.ok(c.grab().ok, 'something to pick up');
  }
  run(c, 0.5, {}, () => game.step(DT));
  return { c, seen, said, game };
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
    gatehouse: [[2, 16.2, { use: true }], [0, 17], [-5, 16], [-2, 12.5], [-7, 11], [3, 12], [6, 14], [7, 10.5], [0, 10.4], [0, 8.8, { when: (m) => m('wall-9').pos[1] > 3.4 }], [0, 6], [-5, 6.5], [-5, 5.1, { grab: true }], [-3, 1], [0, 1], [0, -0.3, { grab: true }], [1.7, -0.3], [1.7, -2.7], [0, -3.1], [0, -6], [7.5, -6], [7.5, -12.5, { run: true }], [4.6, -12], [0, -13], [0, -14.9, { use: true }], [0, -15, { when: (m) => m('locked-door-1').pos[0] > 1.2 }], [0, -19]],
    wilderness: [[2, 18], [10, 15], [22, 14], [26, 14], [22, 14], [10, 15], [2, 18], [6, 2, { run: true }], [14, -26, { run: true }], [6, 2, { run: true }], [2, 18, { run: true }], [-6, 10], [-12, 7, { run: true }], [-18, 4, { run: true }]],
  };
  assert.deepEqual(Object.keys(routes), Object.keys(levels).filter((k) => !['testing-grounds', 'rover', 'market', 'ember', 'river'].includes(k)));   // River has two ferry routes below. Rover has a driving route in rosetta3d-rover.test.mjs. Market and Ember test people separately.
  for (const [id, route] of Object.entries(routes)) {
    const { scene: level } = levels[id], { c, seen } = play(route, {}, level);
    for (const z of level.zones.filter((o) => !o.area)) assert.ok(seen.has(z.id), `${id}: ${z.label}; finished at ${c.pos.map((n) => n.toFixed(2))}, respawns ${c.respawns}`);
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

/* ── Rules ──────────────────────────────────────────────────────────── */
const Rules = await import('../assets/js/rosetta3d/rules.mjs');
/* A level with rules, played: `walk(x, z)` steers straight there. */
const playing = (level, options) => {
  const c = enter(validateScene(level), options), said = [], goals = []; let restarts = 0;
  const game = createGame(c.world, c, { say: (t) => said.push(t), goal: (z) => goals.push(z.id), restart: () => { restarts++; c.world.reset(); c.respawn(); game.reset(); } });
  const wait = (s, input = {}) => run(c, s, input, () => game.step(DT));
  const walk = (x, z, s = 8) => { for (let i = 0; i < s / DT && Math.hypot(x - c.pos[0], z - c.pos[2]) > 0.1; i++) { const d = Math.hypot(x - c.pos[0], z - c.pos[2]), e = Math.min(1, d * 2); wait(DT, { x: (x - c.pos[0]) / d * e, z: (z - c.pos[2]) / d * e }); } return c; };
  return { c, game, said, goals, wait, walk, part: (id) => c.world.part(id), get restarts() { return restarts; } };
};
const ruled = (E, rules, vars = [], more = (s) => s) => more({ ...E.emptyScene('t', 40), spawn: { pos: [0, 0, 5], yaw: 180 }, vars, rules });
const N = [{ id: 'n', name: 'N', start: 0, show: true }];

test('events happen once on arriving, tests choose between do and otherwise, and once means once', async () => {
  const E = await editing(), add = (by) => ({ type: 'add', var: 'n', by });
  const g = playing(ruled(E, [{ id: 'a', when: { type: 'touch', thing: 'post' }, do: [add(1)] }, { id: 'b', when: { type: 'becomes', var: 'n', op: 'is', value: 2 }, do: [{ type: 'say', text: 'two: {n}!' }] },
    { id: 'c', when: { type: 'touch', thing: 'post' }, if: [{ type: 'var', var: 'n', op: 'atLeast', value: 2 }], do: [{ type: 'say', text: 'yes' }], else: [{ type: 'say', text: 'no' }], once: true }], N,
  (s) => ({ ...s, objects: [...s.objects, { id: 'post', type: 'box', pos: [0, 1, 0], size: [1, 2, 1] }] })));
  g.walk(0, 0, 3); g.wait(2, { z: -1 }); assert.equal(g.game.value('n'), 1, 'leaning on it is one touch'); assert.deepEqual(g.said, ['no']);
  g.walk(0, 3); g.walk(0, 0, 3); assert.equal(g.game.value('n'), 2); assert.deepEqual(g.said, ['no', 'yes', 'two: 2!']);
  g.walk(0, 3); g.walk(0, 0, 3); assert.equal(g.said.filter((t) => t === 'yes').length, 1);
});

test('waiting holds up one rule, clocks keep time, and rules that feed each other never hang', async () => {
  const E = await editing(), add = (v, by) => ({ type: 'add', var: v, by });
  const vars = ['n', 'm', 'k'].map((id) => ({ id, name: id, start: 0, show: true }));
  const g = playing(ruled(E, [{ id: 'a', when: { type: 'start' }, do: [{ type: 'wait', seconds: 1 }, add('n', 1), { type: 'wait', seconds: 1 }, add('n', 1)] }, { id: 'b', when: { type: 'every', seconds: 0.5 }, do: [add('m', 1)] },
    { id: 'c', when: { type: 'becomes', var: 'k', op: 'is', value: 0 }, do: [{ type: 'set', var: 'k', value: 1 }] }, { id: 'd', when: { type: 'becomes', var: 'k', op: 'is', value: 1 }, do: [{ type: 'set', var: 'k', value: 0 }] }, { id: 'e', when: { type: 'start' }, do: [{ type: 'set', var: 'k', value: 1 }] }], vars));
  g.wait(0.9); assert.equal(g.game.value('n'), 0); g.wait(0.2); assert.equal(g.game.value('n'), 1); g.wait(1); assert.equal(g.game.value('n'), 2);
  g.wait(7.95); near(g.game.value('m'), 20, 1); assert.ok([0, 1].includes(g.game.value('k')));
});

test('a door slides, waits for whoever stands in it, and carries whoever stands on it', async () => {
  const E = await editing(), objects = [{ id: 'door', type: 'box', pos: [2, 1, 0], size: [2, 2, 0.2] }, { id: 'lift', type: 'box', pos: [-6, 0.1, 5], size: [2, 0.2, 2] }];
  const g = playing(ruled(E, [{ id: 'a', when: { type: 'start' }, do: [{ type: 'wait', seconds: 2 }, { type: 'slide', thing: 'door', by: [-2, 0, 0], seconds: 1 }] }, { id: 'b', when: { type: 'touch', thing: 'lift' }, do: [{ type: 'slide', thing: 'lift', by: [0, 2, 0], seconds: 2 }] }], [], (s) => ({ ...s, spawn: { pos: [0, 0, 0], yaw: 0 }, objects: [...s.objects, ...objects] })));
  g.wait(6); near(g.c.pos[0], 0, 0.05); assert.ok(g.part('door').pos[0] > 1 && g.part('door').pos[0] < 1.6, 'the door waits');
  g.walk(0, 3); g.wait(2); near(g.part('door').pos[0], 0, 1e-6);
  g.walk(-6, 5); g.wait(4); near(g.c.pos[1], 2.2, 0.02, 'carried up'); assert.ok(g.c.grounded);
});

test('things vanish and come back, for the player and for physics', async () => {
  const E = await editing(), crate = (id, y) => ({ id, type: 'box', pos: [0, y, 0], size: [0.8, 0.8, 0.8], physics: { weight: 20 } });
  const s = ruled(E, [{ id: 'a', when: { type: 'start' }, do: [{ type: 'wait', seconds: 2 }, { type: 'hide', thing: 'low' }, { type: 'wait', seconds: 2 }, { type: 'hide', thing: 'top' }, { type: 'show', thing: 'low' }, { type: 'wait', seconds: 1 }, { type: 'show', thing: 'top' }] }], [], (x) => ({ ...x, objects: [...x.objects, crate('low', 0.4), crate('top', 1.2)] }));
  const g = playing(s), body = (id) => g.c.world.physics.bodies.find((b) => b.id === id);
  g.wait(1.9); near(body('top').p[1], 1.2, 0.02); g.wait(1.5); near(body('top').p[1], 0.4, 0.02, 'it falls when its support is gone');
  assert.equal(g.c.world.raycast([5, 1, 0], [-1, 0, 0], 20), null); g.wait(3); near(body('low').p[1], 0.4, 0.02); near(body('top').p[1], 1.2, 0.03, 'back on top');
});

test('running, switching, sending, boosting and starting again', async () => {
  const E = await editing();
  const s = ruled(E, [{ id: 'a', when: { type: 'start' }, do: [{ type: 'run', thing: 'm', on: false }, { type: 'light', thing: 'm', on: false }, { type: 'wait', seconds: 3 }, { type: 'run', thing: 'm', on: true }, { type: 'send', zone: 'there' }, { type: 'wait', seconds: 1 }, { type: 'boost', up: 3 }, { type: 'wait', seconds: 3 }, { type: 'set', var: 'n', value: 9 }, { type: 'restart' }] }], N,
    (x) => ({ ...x, objects: [...x.objects, { id: 'm', type: 'box', pos: [8, 0.5, 0], size: [1, 1, 1], motion: { by: [0, 0, -4], period: 8 }, light: { kind: 'glow', color: '#ffffff', power: 5, reach: 5 } }], zones: [{ id: 'there', area: true, pos: [-8, 1, -8], size: [2, 2, 2] }] }));
  const g = playing(s); g.wait(2.9); assert.equal(g.part('m').pos[2], 0); assert.ok(g.part('m').dark);
  g.wait(1); near(g.c.pos[0], -8, 0.01); near(g.c.pos[2], -8, 0.01); let top = 0; run(g.c, 3, {}, () => { g.game.step(DT); top = Math.max(top, g.c.pos[1]); }); near(top, 3, 0.05); assert.ok(g.part('m').pos[2] < -0.5);
  g.wait(0.5); assert.equal(g.restarts, 1); assert.equal(g.game.value('n'), 0); near(g.c.pos[2], 5, 0.01);
});

test('every ready-made game piece works as it says, whichever way it faces', async () => {
  const E = await editing();
  for (const degrees of [0, 90, 180]) {
    const a = degrees * Math.PI / 180, spot = (x, z) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
    const start = (piece) => { const s = E.addPiece(E.emptyScene('t', 60), piece, [0, 0, 0], degrees).scene, [x, z] = spot(0, 6); return playing({ ...s, spawn: { pos: [x, 0, z], yaw: degrees + 180 } }); };
    const go = (g, x, z, s) => g.walk(...spot(x, z), s), val = (g, name) => g.game.value(g.c.world.scene.vars.find((v) => v.name === name).id);
    let g = start('coin'); go(g, 0, 0); assert.equal(val(g, 'Coins'), 1); assert.ok(g.part('coin-1').off);
    g = start('lockdoor'); go(g, 0, 0.5, 5); assert.equal(g.game.ready?.label, 'Unlock'); g.game.use(); assert.match(g.said.at(-1), /locked/); go(g, 0, -2, 2); assert.ok(spot(0, 1)[0] * g.c.pos[0] + spot(0, 1)[1] * g.c.pos[2] > 0, 'shut');
    go(g, 1.2, 2.6); assert.equal(g.game.bag.get('item-1'), 1); go(g, 0, 0.5); go(g, 0, 0.3, 1); g.game.use(); g.wait(1.5); go(g, 0, -3); near(Math.hypot(...[0, 2].map((i) => g.c.pos[i])), 3, 0.15, `door ${degrees}`); assert.equal(g.game.bag.size, 0);
    g = start('lever'); go(g, 2.4, 1.6); assert.equal(g.game.ready?.label, 'Pull'); g.game.use(); g.wait(2); near(g.part('gate-1').pos[1], 3.55, 1e-6); g.game.use(); g.wait(2); near(g.part('gate-1').pos[1], 1.25, 1e-6);
    g = start('plate'); go(g, 0, 2.6); g.wait(2); near(g.part('gate-1').pos[1], 3.55, 1e-6); go(g, 0, 5.5); g.wait(2); near(g.part('gate-1').pos[1], 1.25, 1e-6);
    g = start('jumppad'); go(g, 0, 0.9); let top = 0; run(g.c, 2, {}, () => { g.game.step(DT); top = Math.max(top, g.c.pos[1]); }); near(top, 4, 0.2);
    g = start('portal'); go(g, 0, 0, 3.4); g.wait(0.2); assert.ok(Math.hypot(g.c.pos[0], g.c.pos[2]) > 3); assert.equal(g.goals.length, 0);
    g = start('sign'); go(g, 0, 0.6); g.game.use(); assert.match(g.said[0], /Welcome/);
  }
});

test('rules follow what they are about: renamed, copied, turned, deleted and undone', async () => {
  const E = await editing(), lever = E.addPiece(E.emptyScene(), 'lever', [0, 0, 0]);
  const twice = E.duplicate(lever.scene, lever.ids, [8, 0, 0]).scene; assert.equal(twice.rules.length, 2); assert.equal(twice.vars.length, 2, 'each lever remembers for itself');
  assert.notEqual(twice.rules[0].when.thing, twice.rules[1].when.thing); assert.notEqual(twice.rules[0].do[1].thing, twice.rules[1].do[1].thing); assert.equal(twice.rules[1].do[0].var, twice.vars[1].id); assert.deepEqual(validateScene(twice), twice);
  const named = E.group(lever.scene, ['lever-1', 'lever-handle-1'], 'Crank'); assert.equal(named.rules[0].when.thing, '&Crank');
  const gone = E.remove(lever.scene, ['gate-1']); assert.equal(gone.rules[0].do[1].thing, ''); assert.match(E.review(gone).map((r) => r.text).join(), /“Pull the lever” has an empty slot/); assert.equal(lever.scene.rules[0].do[1].thing, 'gate-1');
  assert.equal(E.move(lever.scene, ['gate-1'], [1, 0, 0]).rules, lever.scene.rules, 'untouched rules stay the same');
  const coins = E.addPiece(E.addPiece(E.emptyScene(), 'coin', [0, 0, 0]).scene, 'coin', [2, 0, 0]).scene; assert.equal(coins.rules.length, 1); assert.equal(coins.vars.length, 1);
  assert.equal(E.duplicate(coins, ['coin-1'], [1, 0, 0]).scene.rules.length, 1, 'a tag needs one rule');
  const said = E.patchRule(coins, 'rule-1', { do: [{ type: 'say', text: 'You have {coins}' }] }), renamed = E.patchVar(said, coins.vars[0].id, { name: 'Gold' }); assert.equal(renamed.rules[0].do[0].text, 'You have {Gold}');
  assert.equal(E.removeVar(coins, coins.vars[0].id).rules[0].do[0].var, ''); assert.equal(E.removeRule(coins, 'rule-1').rules, undefined);
  const it = E.patchRule(coins, 'rule-1', { when: { type: 'start' } }); assert.equal(it.rules[0].do[1].thing, '', '“it” means nothing when nothing was touched');
  const made = E.addRule(E.addPiece(E.emptyScene(), 'area', [0, 0, 0]).scene, 'area-1'); assert.equal(made.scene.rules[0].when.type, 'enter');
});

test('rule files are checked, and every block has words and starts out valid', async () => {
  const E = await editing(), base = E.addPiece(E.emptyScene(), 'coin', [0, 0, 0]).scene, bad = (rules, vars) => () => validateScene({ ...base, rules, vars: vars || base.vars });
  assert.throws(bad([{ id: 'a', when: { type: 'constructor' }, do: [] }]), /does not know/); assert.throws(bad([{ when: { type: 'start' }, do: [] }]), /own id/); assert.throws(bad([{ id: 'a', when: { type: 'start' }, do: 5 }]), /20 steps/); assert.throws(bad([], [{ name: 'x' }]), /own id/);
  const odd = validateScene({ ...base, rules: [{ id: 'a', evil: 1, when: { type: 'every', seconds: -4 }, do: [{ type: 'slide', thing: 'nope', by: ['x'], seconds: 1e9 }] }] }).rules[0];
  assert.deepEqual(odd, { id: 'a', when: { type: 'every', seconds: 0.2 }, do: [{ type: 'slide', thing: '', by: [0, 2.2, 0], seconds: 600 }] });
  for (const [part, blocks] of [['when', Rules.WHEN], ['if', Rules.IF], ['do', Rules.DO]]) for (const type of Object.keys(blocks)) {
    const rule = { id: 'a', when: { type: 'start' }, do: [], ...(part === 'when' ? { when: Rules.makeStep(part, type) } : { [part]: [Rules.makeStep(part, type)] }) }, s = validateScene({ ...base, rules: [rule] });
    assert.deepEqual(s.rules[0], rule); assert.doesNotMatch(Rules.sentence(s, rule), /undefined|NaN/); playing(s).wait(0.5);
  }
});

/* ── People ────────────────────────────────────────────────────────── */
const { createNav } = await import('../assets/js/rosetta3d/nav.mjs');
const { createGame: startGame } = await import('../assets/js/rosetta3d/game.mjs');
const { ACTS, EXITS, PEOPLE_PIECES, PERSON } = await import('../assets/js/rosetta3d/minds.mjs');
const FLOOR = { id: 'floor', type: 'box', pos: [0, -0.5, 0], size: [60, 1, 60] };
const block = (id, pos, size, more) => ({ id, type: 'box', pos, size, ...more });
const someone = (states, more) => ({ ...PERSON, id: 'sam', name: 'Sam', pos: [0, 0, 0], yaw: 0, stops: [], states, ...more });
const mindOf = (act, exits = [], more = {}) => ({ id: act, name: act, do: act, exits, ...more });
/* A level with people in it, played with the player standing at `start`. */
function folk(objects, people, { start = [0, 0, 20], zones = [], ...more } = {}) {
  const level = validateScene({ format: 'classroomos-scene3d', version: 1, name: 'People', spawn: { pos: start, yaw: 0 }, objects: [FLOOR, ...objects], zones, people, ...more });
  const world = createWorld(level), c = createCharacter(world), heard = [], said = [], game = startGame(world, c, { says: (p, text) => heard.push(text), say: (text) => said.push(text) });
  const wait = (seconds, input = {}, each) => { for (let i = 0; i < Math.round(seconds / DT); i++) { world.step(DT); c.step(DT, input); game.step(DT); each?.(i * DT); } };
  return { level, world, c, game, heard, said, wait, who: (id = 'sam') => game.people.find(id), at: (id = 'sam') => game.people.find(id).body.pos };
}
const apart = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('a path goes round walls, up stairs and through gaps that are wide enough', () => {
  const wall = (gap) => [block('a', [-10 - gap / 2, 1.5, 0], [20, 3, 0.4]), block('b', [10 + gap / 2, 1.5, 0], [20, 3, 0.4])];
  const nav = (objects) => createNav(createWorld(validateScene({ format: 'classroomos-scene3d', version: 1, name: 'n', spawn: { pos: [0, 0, 9], yaw: 0 }, objects: [FLOOR, ...objects], zones: [] })), { height: 1.7 });
  const through = nav(wall(1.6)).find([5, 0, 4], [5, 0, -4]);
  assert.equal(through.reached, true);
  assert.ok(through.path.some((p) => Math.abs(p[0]) < 0.8 && Math.abs(p[2]) < 1.5), 'it uses the gap');
  const tight = nav(wall(0.4)).find([5, 0, 4], [5, 0, -4]);
  assert.ok(tight.path.every((p) => Math.abs(p[0]) > 1), 'nobody squeezes through 40 cm');
  const stairs = [1, 2, 3, 4, 5, 6].map((n) => block(`s${n}`, [0, n * 0.125, -n * 0.5], [2, n * 0.25, 0.5]));
  const up = nav([...stairs, block('top', [0, 0.75, -5.25], [4, 1.5, 4])]).find([0, 0, 3], [0, 1.5, -6]);
  assert.equal(up.reached, true); near(up.path.at(-1)[1], 1.5, 0.01, 'the top');
  assert.equal(nav([block('ledge', [0, 0.75, -5], [4, 1.5, 4])]).find([0, 0, 3], [0, 1.5, -5]).reached, false, 'walkers do not jump');
});

test('a search cut into slices finds the same path, and starts again when a door opens', () => {
  const objects = [block('a', [-15.5, 1.5, 0], [29, 3, 0.4]), block('b', [15.5, 1.5, 0], [29, 3, 0.4]), block('door', [0, 1.5, 0], [2, 3, 0.3])];
  const world = createWorld(validateScene({ format: 'classroomos-scene3d', version: 1, name: 'n', spawn: { pos: [0, 0, 9], yaw: 0 }, objects: [FLOOR, ...objects], zones: [], bounds: 30 }));
  const nav = createNav(world, { height: 1.7 }), shut = nav.find([0, 0, 4], [0, 0, -4]);
  assert.equal(shut.reached, false); assert.ok(shut.path.every((p) => p[2] > 0), 'it stops at the shut door');
  const early = nav.plan([0, 0, 4], [0, 0, -4]); early.run(3);
  world.setOff('door', true); early.run(3);
  assert.equal(early.stale, true, 'a search under way knows the level changed');
  const whole = nav.find([3, 0, 4], [3, 0, -4]), slow = nav.plan([3, 0, 4], [3, 0, -4]); let slices = 0;
  while (!slow.done) { slow.run(2); slices++; }
  assert.equal(whole.reached, true); assert.deepEqual(slow.path, whole.path); assert.ok(slices > 1);
});

test('a guard walks the stops in order and rests at each', () => {
  const stops = [[4, 0, 0], [4, 0, -4], [0, 0, -4]];
  const g = folk([block('post', [2, 1, 0], [0.6, 2, 0.6])], [someone([mindOf('patrol')], { stops, rest: 0.5 })]), seen = [];
  g.wait(17, {}, () => { const i = stops.findIndex((s) => apart(s, g.at()) < 0.3); if (i >= 0 && seen.at(-1) !== i) seen.push(i); });
  assert.deepEqual(seen.slice(0, 4), [0, 1, 2, 0]);
  const once = folk([], [someone([mindOf('patrol', [{ when: 'arrives', to: 'stand' }]), mindOf('stand')], { stops: [[0, 0, 3], [3, 0, 3]], tour: 'once', rest: 0 })]);
  once.wait(8); assert.equal(once.who().state.id, 'stand'); near(apart(once.at(), [3, 0, 3]), 0, 0.4, 'the last stop');
});

test('people see ahead of them, not behind, not through walls, and less when you crouch', () => {
  const sees = (start, objects = [], input = {}) => { const g = folk(objects, [someone([mindOf('stand')], { sight: 9, view: 120 })], { start }); g.wait(0.5, input); return g.who().seen; };
  assert.equal(sees([0, 0, 6]), true, 'in front');
  assert.equal(sees([0, 0, -6]), false, 'behind');
  assert.equal(sees([0, 0, 12]), false, 'too far');
  assert.equal(sees([5, 0, 1]), false, 'off to the side');
  assert.equal(sees([0, 0, 6], [block('w', [0, 1.5, 3], [6, 3, 0.3])]), false, 'behind a wall');
  assert.equal(sees([0, 0, 7]), true); assert.equal(sees([0, 0, 7], [], { crouch: true }), false, 'crouching');
});

test('a guard chases, catches, loses the trail, searches and goes back to the round', () => {
  const states = [mindOf('stand', [{ when: 'sees', to: 'chase' }]), mindOf('chase', [{ when: 'touches', to: 'home' }, { when: 'lost', value: 1, to: 'search' }], { fast: true, says: 'Stop!' }), mindOf('search', [{ when: 'after', value: 6, to: 'home' }]), mindOf('home', [{ when: 'arrives', to: 'stand' }])];
  const g = folk([], [someone(states)], { start: [0, 0, 6] });
  g.wait(3); assert.equal(g.who().state.id, 'home', 'caught someone standing still'); assert.deepEqual(g.heard, ['Stop!']);
  const h = folk([block('w', [0, 1.5, 5], [8, 3, 0.4])], [someone(states)], { start: [0, 0, 3] });
  h.wait(0.2); h.c.moveTo([0, 0, 25], 0); const been = new Set(); h.wait(16, {}, () => been.add(h.who().state.id));
  assert.ok(been.has('search')); assert.ok(been.has('home')); assert.equal(h.who().state.id, 'stand'); near(apart(h.at(), [0, 0, 0]), 0, 0.5, 'back at the post');
});

test('a follower keeps close without shoving, and a shy one keeps away', () => {
  const f = folk([block('w', [3, 1, 0], [0.4, 2, 8])], [someone([mindOf('follow', [], { fast: true })])], { start: [6, 0, 0] });
  f.wait(8); assert.ok(apart(f.at(), f.c.pos) < 2.4, 'came round the wall'); near(apart(f.c.pos, [6, 0, 0]), 0, 0.05, 'the player was not pushed');
  const s = folk([], [someone([mindOf('flee', [], { fast: true })])], { start: [0, 0, 2] });
  s.wait(3); assert.ok(apart(s.at(), s.c.pos) > 7, `ran ${apart(s.at(), s.c.pos)}`);
});

test('people are solid to the player, and two of them can pass in a doorway', () => {
  const g = folk([], [someone([mindOf('stand')])], { start: [0, 0, 3] });
  g.wait(3, { x: 0, z: -1 }); assert.ok(apart(g.at(), g.c.pos) >= g.c.radius + g.who().body.radius - 0.03, 'not inside each other');
  const door = [block('a', [-5.6, 1.5, 0], [10, 3, 0.4]), block('b', [5.6, 1.5, 0], [10, 3, 0.4])], walk = (id, from, to) => someone([mindOf('patrol')], { id, name: id, pos: from, stops: [to], tour: 'once' });
  const two = folk(door, [walk('ann', [0, 0, 4], [0, 0, -4]), walk('bo', [0, 0, -4], [0, 0, 4])]);
  two.wait(14); assert.ok(two.at('ann')[2] < -3.4, 'Ann is through'); assert.ok(two.at('bo')[2] > 3.4, 'Bo is through');
});

test('conversations branch, run steps, and remember with variables', () => {
  const talk = [
    { id: 'thanks', text: 'Thank you! That makes {Coins}.', if: [{ type: 'var', var: 'coins', op: 'atLeast', value: 3 }], choices: [] },
    { id: 'ask', text: 'Have a coin.', choices: [{ text: 'Thanks', to: 'more', do: [{ type: 'add', var: 'coins', by: 3 }] }, { text: 'No', to: '' }] },
    { id: 'more', text: 'Off you go.', choices: [] }];
  const g = folk([], [someone([mindOf('wander')], { talk })], { start: [0, 0, 1.2], vars: [{ id: 'coins', name: 'Coins', start: 0, show: true }] });
  g.c.moveTo([0, 0, 1.2], 180); g.wait(0.05);
  assert.equal(g.game.ready?.label, 'Talk to Sam'); assert.equal(g.game.use(), true);
  assert.equal(g.game.talk.text, 'Have a coin.'); assert.deepEqual(g.game.talk.choices.map((c) => c.text), ['Thanks', 'No']);
  const stood = [...g.at()]; g.wait(1); near(apart(stood, g.at()), 0, 0.1, 'stands still to talk');
  g.game.choose(0); assert.equal(g.game.talk.text, 'Off you go.'); g.game.choose(0); assert.equal(g.game.talk, null);
  assert.equal(g.game.values.get('coins'), 3);
  g.c.moveTo([g.at()[0], 0, g.at()[2] + 1.2], 180); g.wait(0.02); assert.equal(g.game.use(), true); assert.equal(g.game.talk.text, 'Thank you! That makes 3.');
  g.c.moveTo([20, 0, 20], 0); g.wait(0.05); assert.equal(g.game.talk, null, 'walking off ends it');
});

test('rules can notice what a person does and tell them what to do', () => {
  const zones = [{ id: 'spot', pos: [0, 1, 6], size: [2, 2, 2], label: 'Spot', area: true }];
  const g = folk([], [someone([mindOf('stand'), mindOf('go', [], { place: 'spot' })])], { zones, start: [9, 0, 9], rules: [
    { id: 'r1', when: { type: 'start' }, do: [{ type: 'wait', seconds: 1 }, { type: 'mind', mind: 'sam/go' }] },
    { id: 'r2', when: { type: 'mind', mind: 'sam/go' }, do: [{ type: 'say', text: 'Off Sam goes' }] },
    { id: 'r3', when: { type: 'enter', who: 'sam', zone: 'spot' }, do: [{ type: 'say', text: 'Sam arrived' }, { type: 'hide', thing: 'sam' }] }] });
  g.wait(0.5); assert.deepEqual(g.said, []);
  g.wait(8); assert.deepEqual(g.said, ['Off Sam goes', 'Sam arrived']); assert.equal(g.who().away, true);
  g.world.reset(); g.c.respawn(); g.game.reset(); assert.equal(g.who().away, false); near(apart(g.at(), [0, 0, 0]), 0, 0.01, 'restart puts everyone back');
});

test('people check, copy, rename, move and delete like everything else in a level', async () => {
  const E = await editing(), W = (s) => createWorld(s);
  assert.throws(() => folk([], [someone([{ id: 'x', do: 'dance' }])]), /does not know/);
  assert.throws(() => folk([], [someone([mindOf('stand')]), someone([mindOf('stand')])]), /own id/);
  for (const act of Object.keys(ACTS)) for (const when of Object.keys(EXITS)) folk([], [someone([mindOf(act, [{ when, to: act }])])]).wait(0.1);
  const blank = validateScene({ format: 'classroomos-scene3d', version: 1, name: 'n', spawn: { pos: [0, 0, 9], yaw: 0 }, objects: [FLOOR], zones: [] });
  for (const piece of Object.keys(PEOPLE_PIECES)) {
    let made = E.addPiece(blank, piece, [0, 0, 0], 0); made = E.addPiece(made.scene, piece, [10, 0, 0], 90);
    const [a, b] = made.scene.people, text = JSON.stringify(b);
    assert.notEqual(a.id, b.id); assert.ok(!text.includes(`"${a.id}/`), `${piece}: the second one's answers are about itself`);
    assert.deepEqual(validateScene(JSON.parse(JSON.stringify(made.scene))), made.scene, `${piece} survives saving`);
    assert.deepEqual(E.review(made.scene, W(made.scene)).filter((n) => n.kind === 'problem'), [], `${piece} has no problems`);
    const copy = E.duplicate(made.scene, [b.id]); assert.equal(copy.scene.people.length, 3);
    const gone = E.remove(copy.scene, copy.scene.people.map((p) => p.id)); assert.equal(gone.people, undefined);
    assert.ok(!(gone.rules || []).some((r) => /"mind":"[^"]/.test(JSON.stringify(r))), 'no rule points at someone deleted');
  }
  const guard = E.addPiece(blank, 'guard', [0, 0, 0], 0).scene, id = guard.people[0].id, moved = E.move(guard, [E.stopId(id, 1)], [0, 0, 2]);
  near(moved.people[0].stops[1][2], guard.people[0].stops[1][2] + 2, 1e-9, 'one stop moves'); assert.deepEqual(moved.people[0].stops[0], guard.people[0].stops[0]); assert.deepEqual(moved.people[0].pos, guard.people[0].pos);
  assert.equal(E.remove(guard, [E.stopId(id, 1)]).people[0].stops.length, 3);
});

test('Market Town can be played to the end, and the guard really guards', async () => {
  const { market: { scene: level } } = await starters();
  const begin = () => {
    const world = createWorld(level), c = createCharacter(world), goals = [], said = [], heard = [];
    const game = startGame(world, c, { goal: (z) => goals.push(z.label), say: (t) => said.push(t), says: (p, t) => heard.push(t) }), guard = game.people.list.find((p) => p.data.name === 'Guard'), pip = game.people.list.find((p) => p.data.name === 'Pip');
    const tick = (input = {}) => { world.step(DT); c.step(DT, input); game.step(DT); };
    const go = (x, z, { when, ...input } = {}, limit = 40) => { for (let i = 0; i < limit / DT; i++) { const d = Math.hypot(x - c.pos[0], z - c.pos[2]); if (d < 0.2) return true; const move = !when || when(guard.body.pos); if (move) when = null; tick(move ? { x: (x - c.pos[0]) / d, z: (z - c.pos[2]) / d, ...input } : input); } return false; };
    const talk = (...picks) => { assert.ok(game.ready?.person, `someone to talk to at ${c.pos}`); game.use(); for (const text of picks) { const i = game.talk.choices.findIndex((o) => o.text === text); assert.ok(i >= 0, `“${text}” is offered`); game.choose(i); } while (game.talk) game.choose(0); };
    return { world, c, game, goals, said, heard, guard, pip, tick, go, talk };
  };
  const g = begin();
  g.go(-5, 16); g.go(-5, 8.2); g.go(-5.4, 7.8); g.talk('Where did he go?', 'I will find him.');
  assert.deepEqual(g.goals, ['Ask the baker what is wrong']);
  const west = (p) => p[0] < -3 && p[2] < -12, away = (p) => p[0] < -5 && p[2] > -10;   // where the guard is when it is safe to cross
  g.go(-4, 4); g.go(11, 4, { run: true }); g.go(12.8, 1.5); g.go(12.4, -3); g.go(11.6, -9); g.go(12.6, -19.6, { when: west }); g.go(6, -19.6); g.go(1, -19.6, { when: away }); g.go(-6, -19, { crouch: true }); g.go(-10, -18.4, { crouch: true }); g.go(-16.4, -17.5); g.go(-17.8, -13);
  assert.deepEqual(g.heard.filter((t) => t === 'Stop right there!'), [], 'nobody noticed'); g.talk('Mira sent me. Follow me!');
  assert.ok(g.goals.includes('Find Pip in the garden'));
  g.go(-16.4, -17.5); g.go(-10, -18.4, { crouch: true }); g.go(-6, -19, { crouch: true }); g.go(1, -19.6, { when: away, crouch: true }); g.go(6, -19.6); g.go(12.6, -19.6); g.go(11.6, -9, { when: west }); g.go(12.4, -3); g.go(12.8, 1.5); g.go(11, 4); g.go(-3, 4); g.go(-5.2, 8.4);
  for (let i = 0; i < 8 / DT && g.goals.length < 3; i++) g.tick();
  assert.deepEqual(g.goals, ['Ask the baker what is wrong', 'Find Pip in the garden', 'Bring Pip home'], `Pip is at ${g.pip.body.pos}, ${g.pip.state.name}; said ${g.said}`);
  const b = begin(); b.go(12.8, 4); b.go(12.8, -2); b.go(12, -9); b.go(-1, -8, { run: true }, 12); for (let i = 0; i < 5 / DT && !b.said.length; i++) b.tick();
  assert.match(b.said[0], /Out you go/); near(apart(b.c.pos, level.spawn.pos), 0, 1, 'sent back to the start');
  const t = begin(); t.go(3.6, 10.2); t.talk('Please show me.'); for (let i = 0; i < 20 / DT; i++) { const [x, , z] = t.game.people.list.find((p) => p.data.name === 'Old Tom').body.pos, d = Math.hypot(x - t.c.pos[0], z - t.c.pos[2]); t.tick(d > 2 ? { x: (x - t.c.pos[0]) / d, z: (z - t.c.pos[2]) / d } : {}); }
  assert.ok(t.heard.includes('Here we are.'), 'Tom leads the way to the gate');
});

/* ── Health, the bag, checkpoints and goals in order ─────────────────── */
const Quest = await import('../assets/js/rosetta3d/quest.mjs');
const pad = (id, pos, more) => ({ id, area: true, pos, size: [2, 2, 2], label: id, hint: '', ...more });
const step = (type, more) => ({ type, ...more });

test('a hit costs hearts once, then the player is safe for a moment, and standing in danger hurts again', async () => {
  const E = await editing(), s = E.addPiece({ ...E.emptyScene('t', 40), spawn: { pos: [0, 0, 5], yaw: 180 } }, 'lava', [0, 0, 0]).scene;
  assert.deepEqual(s.health, Quest.HEALTH, 'a dangerous piece brings hearts with it');
  const g = playing(s); g.walk(0, 0.5, 4); assert.equal(g.game.hearts, 2); assert.equal(g.game.safe, true);
  g.wait(0.4); assert.equal(g.game.hearts, 2, 'still safe'); g.wait(1.5); assert.equal(g.game.hearts, 1, 'and then not'); assert.equal(g.game.lost, 2);
  g.walk(0, 5); g.wait(3); assert.equal(g.game.hearts, 1, 'away from it nothing happens');
});

test('out of hearts: back to the checkpoint with the bag, or the whole level again', async () => {
  const E = await editing(), items = [{ id: 'gem', name: 'Gem', icon: '💎' }], zones = [pad('camp', [6, 1, 5]), pad('trap', [-6, 1, 5])];
  const rules = [{ id: 'a', when: { type: 'enter', who: '@player', zone: 'camp' }, do: [step('checkpoint', { zone: 'camp' }), step('give', { item: 'gem', count: 3 })] }, { id: 'b', when: { type: 'enter', who: '@player', zone: 'trap' }, do: [step('hurt', { by: 5 })] }, { id: 'c', when: { type: 'faint' }, do: [step('say', { text: 'Ouch' })] }];
  const level = (lose) => ({ ...E.setHealth({ ...E.emptyScene('t', 40), spawn: { pos: [0, 0, 5], yaw: 180 } }, { lose }), items, zones, rules });
  const doom = (g) => { const n = g.said.length + g.restarts; for (let i = 0; i < 900 && g.said.length + g.restarts === n; i++) g.wait(DT, { x: -1 }); };
  let g = playing(level('checkpoint')); doom(g); near(g.c.pos[0], 0, 0.6, 'no checkpoint yet, so the start'); assert.equal(g.game.hearts, 3); assert.deepEqual(g.said, ['Ouch']);
  g.walk(6, 5); doom(g); near(g.c.pos[0], 6, 0.6, 'back at the checkpoint'); assert.equal(g.game.bag.get('gem'), 3); assert.equal(g.restarts, 0);
  g = playing(level('restart')); g.walk(6, 5); doom(g); assert.equal(g.restarts, 1); assert.equal(g.game.bag.size, 0); assert.equal(g.c.place, null); assert.deepEqual(g.said, []);
});

test('long falls hurt by the metre, short ones and water do not, and falling out of the level costs a heart', async () => {
  const E = await editing(), fall = (height, more = {}) => { const g = playing({ ...E.setHealth(E.emptyScene('t', 40), { hearts: 5, fall: 4 }), spawn: { pos: [0, height, 0], yaw: 0 }, ...more }); g.wait(4); return g.game.hearts; };
  assert.equal(fall(3.5), 5); assert.equal(fall(4.5), 4); assert.equal(fall(9), 3); assert.equal(fall(9, { health: { ...Quest.HEALTH, hearts: 5, fall: 0 } }), 5);
  const pool = { water: { level: 0 }, objects: [{ id: 'bed', type: 'box', pos: [0, -5, 0], size: [40, 1, 40] }] }; assert.equal(fall(9, pool), 5, 'water is soft');
  const g = playing({ ...E.setHealth(E.emptyScene('t', 6), {}), bounds: 50, spawn: { pos: [0, 0, 0], yaw: 0 }, zones: [pad('camp', [2, 1, 0], { size: [1, 2, 1] })], rules: [{ id: 'a', when: { type: 'enter', who: '@player', zone: 'camp' }, do: [step('checkpoint', { zone: 'camp' })] }] });
  g.walk(2, 0); for (let i = 0; i < 600 && g.game.hearts === 3; i++) g.wait(DT, { x: 1 }); assert.equal(g.game.hearts, 2); near(g.c.pos[0], 2, 0.3, 'at the checkpoint'); g.wait(1); assert.equal(g.game.hearts, 2, 'the way back is no fall');
});

test('things go in the bag, are used from it, and open what needs them', async () => {
  const E = await editing(), s = E.addPiece({ ...E.emptyScene('t', 40), spawn: { pos: [0, 0, 5], yaw: 180 } }, 'snack', [0, 0, 2]).scene, id = s.items[0].id;
  const g = playing(E.addPiece(s, 'spikes', [0, 0, -3]).scene); assert.equal(g.game.useItem(id), false, 'nothing to eat yet'); g.walk(0, 2); assert.equal(g.game.bag.get(id), 1); assert.ok(g.part('apple-1').off);
  assert.ok(g.game.canUse(id)); g.game.useItem(id); assert.match(g.said.at(-1), /not hurt/); assert.equal(g.game.bag.get(id), 1);
  g.walk(0, -2.2, 3); assert.equal(g.game.hearts, 2); g.game.useItem(id); assert.equal(g.game.hearts, 3); assert.equal(g.game.canUse(id), false);
  const rules = (n) => [{ id: 'a', when: { type: 'start' }, do: [step('give', { item: 'x', count: 2 }), step('take', { item: 'x', count: n })] }, { id: 'b', when: { type: 'every', seconds: 0.2 }, if: [step('has', { item: 'x', count: 1 })], do: [step('say', { text: 'yes' })], once: true }], items = [{ id: 'x', name: 'X', icon: 'evil' }];
  const some = playing({ ...E.emptyScene(), items, rules: rules(1) }); some.wait(0.5); assert.equal(some.game.bag.get('x'), 1); assert.deepEqual(some.said, ['yes']);
  const none = playing({ ...E.emptyScene(), items, rules: rules(9) }); none.wait(0.5); assert.equal(none.game.bag.size, 0); assert.deepEqual(none.said, []); assert.equal(none.c.world.scene.items[0].icon, '🎒');
});

test('goals wait their turn, count, and a bonus is not needed to finish', async () => {
  const E = await editing(), goal = (id, pos, more) => ({ id, pos, size: [2, 2, 2], label: id, hint: '', ...more });
  const level = { ...E.emptyScene('t', 40), spawn: { pos: [0, 0, 5], yaw: 180 }, vars: N, zones: [goal('one', [0, 1, 0]), goal('two', [4, 1, 5], { after: 'one' }), goal('three', [0, 1, -8], { by: '@count', count: { var: 'n', value: 2 }, after: 'two' }), goal('extra', [9, 1, 9], { bonus: true })], rules: [{ id: 'a', when: { type: 'goal', zone: 'two' }, do: [step('add', { var: 'n', by: 1 }), step('wait', { seconds: 1 }), step('add', { var: 'n', by: 1 })] }] };
  const world = createWorld(validateScene(level)), c = createCharacter(world), goals = [], ends = [], game = createGame(world, c, { goal: (z) => goals.push(z.id), won: (r) => ends.push(r) }), go = (x, z) => { for (let i = 0; i < 480 && Math.hypot(x - c.pos[0], z - c.pos[2]) > 0.1; i++) { const d = Math.hypot(x - c.pos[0], z - c.pos[2]); world.step(DT); c.step(DT, { x: (x - c.pos[0]) / d, z: (z - c.pos[2]) / d }); game.step(DT); } };
  go(4, 5); assert.deepEqual(goals, [], 'not its turn'); assert.equal(game.objectives()[1].open, false); go(0, 0); go(4, 5); assert.deepEqual(goals, ['one', 'two']);
  assert.deepEqual([game.objectives()[2].have, game.objectives()[2].need], [1, 2]); go(0, 0); assert.deepEqual(goals, ['one', 'two', 'three']); assert.equal(ends.length, 1); assert.equal(ends[0].bonus, 0); assert.equal(ends[0].extra, 1); const t = game.seconds; assert.ok(t > 5); go(9, 9); assert.equal(goals.length, 4); assert.equal(ends.length, 1); assert.equal(game.seconds, t, 'the clock stops at the end');
});

test('health, items and goal order are checked, edited, copied and mended like the rest', async () => {
  const E = await editing(), goal = (id, more) => ({ id, pos: [0, 1, 0], size: [1, 1, 1], label: id, hint: '', ...more }), base = { ...E.emptyScene(), zones: [goal('a', { after: 'b' }), goal('b', { after: 'a' }), goal('c', { after: 'gone', by: '@count', count: { var: 'n', value: 'x' } })] };
  const fixed = validateScene(base); assert.ok(!fixed.zones[0].after || !fixed.zones[1].after, 'no goal waits for itself'); assert.deepEqual(fixed.zones[2], { id: 'c', pos: [0, 1, 0], size: [1, 1, 1], label: 'c', hint: '', by: '@count', count: { var: '', value: 1 } });
  assert.deepEqual(validateScene(fixed), fixed); assert.deepEqual(validateScene({ ...base, health: { hearts: 99, fall: -3, safe: 0, lose: 'explode' } }).health, { hearts: 10, fall: 0, safe: 0.5, lose: 'checkpoint' });
  assert.throws(() => validateScene({ ...base, items: [{ name: 'x' }] }), /own id/); assert.throws(() => validateScene({ ...base, items: Array.from({ length: 13 }, (_, i) => ({ id: `${i}` })) }), /12 kinds/);
  let s = { ...E.emptyScene(), zones: [goal('a'), goal('b', { after: 'a' })] }; assert.equal(E.remove(s, ['a']).zones[0].after, undefined); assert.equal(E.patch(s, ['a'], { area: true }).zones[1].after, undefined);
  const twice = E.duplicate(s, ['a', 'b'], [3, 0, 0]).scene; assert.equal(twice.zones[3].after, twice.zones[2].id, 'copied goals wait for each other');
  s = E.addPiece(E.addPiece(E.emptyScene(), 'lockdoor', [0, 0, 0]).scene, 'lockdoor', [9, 0, 0]).scene; assert.equal(s.items.length, 1, 'every key is the same key'); assert.equal(s.rules.length, 3);
  assert.equal(E.removeItem(s, 'item-1').rules[1].if[0].item, ''); assert.equal(E.removeItem(s, 'item-1').items, undefined); assert.equal(E.patchItem(s, 'item-1', { name: '  ' }).items[0].name, 'Key'); assert.equal(E.addItem(s, 'Key').scene.items[1].name, 'Key 2');
  assert.match(E.review(E.setHealth(E.addPiece(E.emptyScene(), 'spikes', [0, 0, 0]).scene, null)).map((r) => r.text).join(), /has none. Turn on health/); assert.match(E.review(E.removeRule(s, s.rules[0].id)).map((r) => r.text).join(), /nothing gives it/);
  const camp = E.addPiece(E.emptyScene(), 'checkpoint', [0, 0, 0]).scene; assert.deepEqual(E.review(camp).filter((r) => r.kind === 'problem'), []); assert.match(E.review(E.addPiece(camp, 'crate', [0, 0, 0]).scene).map((r) => r.text).join(), /come back stuck/);
});

test('hearts, chests, checkpoints and monsters work out of the box', async () => {
  const E = await editing(), start = (...pieces) => { let s = { ...E.emptyScene('t', 40), spawn: { pos: [0, 0, 6], yaw: 180 } }; for (const [p, at] of pieces) s = E.addPiece(s, p, at).scene; assert.deepEqual(validateScene(validateScene(s)), validateScene(s)); assert.deepEqual(E.review(s).filter((r) => r.kind === 'problem'), []); return playing(s); };
  let g = start(['heart', [0, 0, 3]], ['spikes', [0, 0, -2]]); g.walk(0, 3); assert.ok(!g.part('heart-1').off, 'left alone while healthy'); g.walk(3, 2); g.walk(0, -1.2, 3); assert.equal(g.game.hearts, 2); g.walk(0, 3); assert.equal(g.game.hearts, 3); assert.ok(g.part('heart-1').off);
  g = start(['chest', [0, 0, 2]]); g.walk(0, 2.9, 3); assert.equal(g.game.ready?.label, 'Open'); g.game.use(); assert.equal(g.game.bag.size, 1); g.wait(1); assert.equal(g.game.ready, null, 'once');
  g = start(['checkpoint', [0, 0, 2]]); g.walk(0, 2); g.wait(1); near(g.part('flag-1').pos[1], 2.3, 1e-6, 'the flag goes up'); assert.ok(g.c.place);
  g = start(['monster', [0, 0, -2]]); for (let i = 0; i < 25 / DT && g.game.hearts === 3; i++) g.wait(DT); assert.equal(g.game.hearts, 2, 'it finds the player');
});

test('Ember Keep can be played to the end, with every goal in its turn', async () => {
  const { ember: { scene: level } } = await starters(), E = await editing(); assert.deepEqual(E.review(level).filter((r) => r.kind === 'problem'), []);
  const world = createWorld(level), c = createCharacter(world), goals = [], said = [], ends = [], game = startGame(world, c, { goal: (z) => goals.push(z.label), say: (t) => said.push(t), won: (r) => ends.push(r) });
  const tick = (input = {}) => { world.step(DT); c.step(DT, input); game.step(DT); }, to = (x, z) => [x - c.pos[0], z - c.pos[2], Math.hypot(x - c.pos[0], z - c.pos[2])];
  const go = (x, z, more = {}) => { for (let i = 0; i < 20 / DT; i++) { const [dx, dz, d] = to(x, z); if (d < 0.15) return; tick({ x: dx / d, z: dz / d, ...more }); } assert.fail(`stuck at ${c.pos} on the way to ${x}, ${z}`); };
  const hop = (x, z) => { const [dx, dz, d] = to(x, z); go(c.pos[0] + dx / d * 0.5, c.pos[2] + dz / d * 0.5); let jump = true; for (let i = 0; i < 3 / DT; i++) { const [a, b, e] = to(x, z), k = Math.min(1, e * 1.5); tick({ x: a / (e || 1) * k, z: b / (e || 1) * k, run: true, jump }); jump = false; if (e < 0.2 && c.grounded) return; } assert.fail(`no landing at ${x}, ${z}: ${c.pos}`); };
  go(-5, 14); assert.equal(game.bag.size, 1); go(7.8, 18.6); go(7.8, 11.5); assert.deepEqual(goals, ['Look out from the tower']);
  go(5.5, 11.5); for (let i = 0; i < 90; i++) tick(); assert.equal(game.hearts, 2, 'the long way down'); assert.ok(game.useItem(level.items.find((t) => t.name === 'Apple').id)); assert.equal(game.hearts, 3);
  go(0, 9.9); hop(0, 7.7); hop(-1.8, 5.5); hop(0.4, 3.3); hop(0.4, 1.2); assert.equal(game.hearts, 3); assert.ok(goals.includes('Cross the lava')); go(0, -1.6); assert.ok(c.place);
  go(-7.6, -8); game.use(); assert.match(said.at(-1), /will not move/);
  const run = { run: true };   // Cinder is quicker than a walk
  go(-8, -4, run); go(-8, -11, run); go(-6.6, -12.6, run); go(6.4, -12, run); go(8, -5.4, run); go(0, -3, run); go(-7, -5, run); go(-7.6, -8, run); assert.ok(goals.includes('Collect four rubies'), goals.join()); assert.equal(game.ready?.label, 'Open'); game.use();
  go(-7.6, -11, run); go(0, -14.8, run); assert.equal(game.ready?.label, 'Unlock', `${c.pos}`); game.use(); for (let i = 0; i < 80; i++) tick(); go(0, -19, run); for (let i = 0; i < 60; i++) tick({ z: -1 });
  assert.deepEqual(goals, ['Look out from the tower', 'Cross the lava', 'Collect four rubies', 'Open the chest', 'Take the crown']); assert.equal(ends.length, 1); assert.equal(ends[0].bonus, 1); assert.ok(game.bag.has('crown')); assert.ok(game.lost < 5, `hearts lost: ${game.lost}`);
});

test('River Crossing plays through both shortest routes, refuses unsafe departures and lets a passenger off again', async () => {
  const { river } = await starters();
  for (const middle of ['wolf', 'cabbage']) {
    const { c, game, walk, wait, said } = playing(river.scene), { world } = c;
    wait(.3);
    const near = (v, w, by, note) => assert.ok(Math.abs(v - w) <= by, `${note}: ${v}, not ${w}`);
    /* Walk up to a thing on its open side, face it and use it. */
    function use(id, dx, dz, label) {
      const p = world.part(id).pos; walk(p[0] + dx, p[2] + dz);
      c.yaw = Math.atan2(p[0] - c.pos[0], p[2] - c.pos[2]); wait(.1);
      assert.match(game.ready?.label || 'nothing', label, `${id} from ${c.pos.map((n) => n.toFixed(2))}`);
      game.use();
    }
    const side = () => (game.value('side') ? -1 : 1);
    const ring = () => { walk(-.2, side() * 14); use('bell', 0, .75, /Ring/); };
    const lead = (id) => { walk(0, side() * 14.9); use(id, id === 'wolf' ? 1.1 : -1.2, 0, /Lead|Carry/); wait(1.4); };
    ring(); wait(1);
    assert.equal(game.value('trips'), 0); assert.match(said.at(-1), /wolf/);
    lead('wolf'); assert.equal(game.value('load'), 1); ring(); wait(1);
    assert.equal(game.value('trips'), 0); assert.match(said.at(-1), /cabbages/);
    use('wolf', .9, 0, /Lead/); wait(1.4); assert.equal(game.value('load'), 0, 'the wolf goes ashore again');
    near(world.part('wolf').pos[0], river.scene.objects.find((o) => o.id === 'wolf').pos[0], .02, 'back where it began');
    let count = 0;
    for (const who of ['goat', null, middle, 'goat', middle === 'wolf' ? 'cabbage' : 'wolf', null, 'goat']) {
      if (who) { lead(who); assert.ok(game.value('load') > 0, `${who} is aboard`); }
      ring(); wait(7);
      assert.equal(game.value('trips'), ++count, JSON.stringify([who, c.pos, said.at(-1)]));
      assert.equal(game.value('side'), count % 2); assert.equal(game.value('busy'), 0);
      near(c.pos[2], count % 2 ? -10 : 10, 2.6, 'the player rides along'); near(c.pos[1], .4, .05, 'on the deck');
    }
    assert.equal(game.complete, true); assert.match(said.at(-1), /fewest/); assert.equal(world.part('feast-lamp1').dark, false);
  }
});

test('a rail or fellow passenger on the same ferry never stops it', async () => {
  const { river } = await starters(), { c, game, walk, wait } = playing(river.scene), { world } = c;
  wait(.3); walk(0, 14); walk(2.95, 11.2); wait(.1);   // pressed against the rail
  world.slide(river.scene.objects.filter((o) => o.group === 'Ferry').map((o) => o.id), [0, 0, -20], 4.8); wait(5);
  assert.ok(Math.abs(world.part('ferry-deck').offset[2] + 20) < .001); assert.ok(c.pos[2] < -7, `carried to ${c.pos[2]}`);
  assert.equal(game.value('busy'), 0);
});
