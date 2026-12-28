// The player's body, and the things it can push: Oddkin's land, trees and rocks inside the engine from Game Studio 3D.
// Only movement and physics come from the engine. Oddkin still draws everything and decides how fast to go.
import { createWorld, createCharacter, takeoffSpeed } from '../../../assets/js/rosetta3d/controller.mjs';
import { heightAt, packLand } from '../../../assets/js/rosetta3d/terrain.mjs';

const CELLS = 256, CELL = 0.75;     // 192 m of land, wider than the 168 m world
const JUMP = 1.5, GRAVITY = 24;     // metres up, and a pull that keeps a leap near 0.7 s
const TALL = 2.6;                   // body height at creature scale 1
const MAX_SLOPE = 58;               // steeper than any hill here, so no slope that could be walked before now slides

// A round post made of three turned boxes, from just under the ground up to `top`.
function post(id, x, z, r, ground, top) {
  const half = r * .78, base = ground - 1;
  return [0, 30, 60].map((turn, i) => ({
    id: `${id}-${i}`, type: 'box', solid: true,
    pos: [x, (base + top) / 2, z], size: [half * 2, top - base, half * 2], rot: [0, turn, 0]
  }));
}

// Loose things are balls. The engine has no cylinder, so a log is three balls stuck in a row, which rolls like one.
const LOOSE_TOP = 9, STEP = 1 / 40;
function loosen(list, ground) {
  const objects = [], joints = [], items = [];
  for (const o of list) {
    const { id, x, z, r, reach = 0, weight, bounce, grip } = o;
    let spots = [[0, 0]];
    if (reach) {   // lie along the slope, where both ends sit level
      const level = (a) => Math.abs(ground(x + Math.cos(a) * reach, z - Math.sin(a) * reach) - ground(x - Math.cos(a) * reach, z + Math.sin(a) * reach));
      let turn = 0;
      for (let i = 1; i < 24; i++) if (level(i * Math.PI / 24) < level(turn)) turn = i * Math.PI / 24;
      o.turn = turn;
      spots = [0, -1, 1].map((k) => [Math.cos(turn) * reach * k, -Math.sin(turn) * reach * k]);
    }
    const y = Math.max(...spots.map(([dx, dz]) => ground(x + dx, z + dz))) + r + .01;
    const ids = spots.map(([dx, dz], i) => {
      objects.push({ id: `${id}.${i}`, type: 'ball', solid: true, pos: [x + dx, y, z + dz], size: [r * 2, r * 2, r * 2],
        rot: [0, (o.turn || 0) * 180 / Math.PI, 0], physics: { weight: weight / spots.length, bounce, grip } });
      if (i) joints.push({ id: `${id}-${i}`, type: 'weld', a: `${id}.0`, b: `${id}.${i}`, at: [x + dx / 2, y, z + dz / 2] });
      return `${id}.${i}`;
    });
    items.push({ ...o, ids, away: false, hit: 0 });
  }
  return { objects, joints, items };
}

/* ground(x, z): the land's height. obstacles: { x, z, r, top, tiers? }; tiers are [radius, top] steps to stand on.
   loose: things to push, from pushables.mjs. */
export function createPlayerBody({ ground, obstacles, loose = [], radius, scale = 1 }) {
  const row = CELLS + 1, half = CELLS * CELL / 2, heights = new Float32Array(row * row);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) heights[j * row + i] = ground(i * CELL - half, j * CELL - half);
  const objects = obstacles.flatMap((o, n) => (o.tiers || [[o.r, o.top]])
    .flatMap(([r, top], t) => post(`${n}-${t}`, o.x, o.z, r, ground(o.x, o.z), top)));
  const { objects: balls, joints, items } = loosen(loose, ground);
  const world = createWorld({
    bounds: radius + 1, spawn: { pos: [0, ground(0, 0), 0], yaw: 0 }, objects: [...objects, ...balls], joints,
    terrain: packLand({ cells: CELLS, heights, paint: new Uint8Array(row * row) })
  });
  const c = createCharacter(world, { height: TALL * scale, jumpHeight: JUMP, gravity: GRAVITY, maxSlope: MAX_SLOPE }, { hands: false });
  const v0 = takeoffSpeed(GRAVITY, JUMP);
  let wantsJump = false;

  /* ── Loose things ── */
  const { physics } = world, bodyOf = new Map((physics?.bodies || []).map((b) => [b.id, b]));
  const rest = (item) => { for (const b of item.balls) { b.awake = false; b.rest = 1; } };   // still until something touches it
  for (const item of items) { item.balls = item.ids.map((id) => bodyOf.get(id)); rest(item); }
  world.gravity = GRAVITY;
  function tame(dt) {
    for (const item of items) {
      item.hit = 0;
      if (item.away) {   // back where it began, once nobody is there to see it
        if (Math.hypot(c.pos[0] - item.x, c.pos[2] - item.z) < 30) continue;
        for (const j of physics.joints) if (item.balls.includes(j.a)) { j.J = [0, 0, 0]; j.T = [0, 0, 0]; }
        for (const id of item.ids) world.setOff(id, false);
        rest(item); item.away = false;
        continue;
      }
      for (const b of item.balls) {
        if (!b.awake) { b.was = null; continue; }
        if (b.was) item.hit = Math.max(item.hit, Math.hypot(b.v[0] - b.was[0], b.v[1] - b.was[1], b.v[2] - b.was[2]) - GRAVITY * dt * 1.5);
        const speed = Math.hypot(...b.v), low = b.p[1] - b.r - ground(b.p[0], b.p[2]) < .12;
        let keep = speed > LOOSE_TOP ? LOOSE_TOP / speed : 1;
        if (low && speed > 0) keep *= Math.max(0, 1 - item.drag * dt / speed);
        for (let i = 0; i < 3; i++) { if (i !== 1 || speed > LOOSE_TOP) b.v[i] *= keep; b.w[i] *= keep; }
        const d = Math.hypot(b.p[0], b.p[2]), over = d - (radius - b.r);
        if (over > 0) {   // the world's edge
          const nx = b.p[0] / d, nz = b.p[2] / d, out = Math.max(0, b.v[0] * nx + b.v[2] * nz) * 1.4;
          b.p[0] -= nx * over; b.p[2] -= nz * over; b.v[0] -= nx * out; b.v[2] -= nz * out;
        }
        b.was = [...b.v];
      }
    }
  }

  const body = {
    items,
    x: 0, y: 0, z: 0, vx: 0, vz: 0,
    airborne: false,     // in a jump or a real fall, not a one-frame bump
    tookOff: false,      // true for the frame a jump starts
    flight: 0,           // 0 at takeoff, 0.5 at the top, 1 when falling at takeoff speed
    floor: 0,            // height of whatever is underneath: land or rock
    onLand: true,        // false above a rock
    edge: false,         // stopped by the edge of the world
    jump() { wantsJump = true; },
    /* A creature walking into things moves them aside. */
    nudge(x, z, r) {
      for (const item of items) {
        if (item.away || Math.abs(item.balls[0].p[0] - x) > 4 || Math.abs(item.balls[0].p[2] - z) > 4) continue;
        for (const b of item.balls) {
          const dx = b.p[0] - x, dz = b.p[2] - z, d = Math.hypot(dx, dz) || 1;
          if (d > r + b.r || Math.abs(b.p[1] - b.r - ground(x, z)) > 1.2) continue;
          const more = Math.min(3, 1.1 + 12 / item.weight) - (b.v[0] * dx + b.v[2] * dz) / d;
          if (more > 0) physics.push(b, [dx / d * more * b.m, 0, dz / d * more * b.m], b.p);
        }
      }
    },
    /* Take a thing out of the world until the player has gone. */
    remove(item) { item.away = true; for (const id of item.ids) world.setOff(id, true); },
    place(x, z) {
      c.pos = [x, ground(x, z), z];
      c.vel = [0, 0, 0];
      wantsJump = false;
      body.move(1 / 60, 0, 0, 1);
    },
    /* vx, vz: the speed the player wants. top: the fastest they could go now. */
    move(dt, vx, vz, top, size = scale) {
      if (!(dt > 0)) return body;
      c.config.height = TALL * size;
      c.config.runSpeed = c.config.walkSpeed = top;
      const rising = c.vel[1];
      // Long frames are cut up, so balls behave the same on a slow computer.
      for (let n = Math.ceil(dt / STEP - 1e-9), i = 0; i < n; i++) {
        world.step(dt / n);
        if (items.length) tame(dt / n);
        c.step(dt / n, { x: vx / top, z: vz / top, run: true, jump: wantsJump && !i });
      }
      body.tookOff = !c.grounded && rising <= .01 && c.vel[1] > v0 / 2;
      wantsJump = false;

      // The world is round; the engine's own bounds are square.
      const d = Math.hypot(c.pos[0], c.pos[2]);
      body.edge = d > radius;
      if (body.edge) {
        const nx = c.pos[0] / d, nz = c.pos[2] / d, out = Math.max(0, c.vel[0] * nx + c.vel[2] * nz);
        c.pos[0] = nx * radius; c.pos[2] = nz * radius;
        c.vel[0] -= nx * out; c.vel[2] -= nz * out;
        if (c.grounded) c.pos[1] = ground(c.pos[0], c.pos[2]);
      }
      if (![...c.pos, ...c.vel].every(Number.isFinite)) throw new Error('The player left the world.');

      const [x, y, z] = c.pos, land = heightAt(world.land, x, z), exact = ground(x, z) - land;
      const hit = world.raycast([x, y + .3, z], [0, -1, 0], 40);
      const floor = hit ? y + .3 - hit.t : land;
      // The engine's land is a grid: add back the few centimetres it differs from the real curve.
      Object.assign(body, {
        x, z, y: y + exact, vx: c.vel[0], vz: c.vel[2], floor: floor + exact, onLand: floor - land < .12,
        airborne: !c.grounded && (c.state === 'jump' || c.state === 'fall'),
        flight: Math.min(1, Math.max(0, (v0 - c.vel[1]) / (2 * v0)))
      });
      return body;
    }
  };
  body.place(0, 0);
  return body;
}
