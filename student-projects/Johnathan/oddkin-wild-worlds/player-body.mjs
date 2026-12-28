// The player's body: Oddkin's land, trees and rocks inside the movement engine from Game Studio 3D.
// Only movement comes from the engine. Oddkin still draws everything and decides how fast to go.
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

/* ground(x, z): the land's height. obstacles: { x, z, r, top, tiers? }; tiers are [radius, top] steps to stand on. */
export function createPlayerBody({ ground, obstacles, radius, scale = 1 }) {
  const row = CELLS + 1, half = CELLS * CELL / 2, heights = new Float32Array(row * row);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) heights[j * row + i] = ground(i * CELL - half, j * CELL - half);
  const objects = obstacles.flatMap((o, n) => (o.tiers || [[o.r, o.top]])
    .flatMap(([r, top], t) => post(`${n}-${t}`, o.x, o.z, r, ground(o.x, o.z), top)));
  const world = createWorld({
    bounds: radius + 1, spawn: { pos: [0, ground(0, 0), 0], yaw: 0 }, objects,
    terrain: packLand({ cells: CELLS, heights, paint: new Uint8Array(row * row) })
  });
  const c = createCharacter(world, { height: TALL * scale, jumpHeight: JUMP, gravity: GRAVITY, maxSlope: MAX_SLOPE }, { hands: false });
  const v0 = takeoffSpeed(GRAVITY, JUMP);
  let wantsJump = false;

  const body = {
    x: 0, y: 0, z: 0, vx: 0, vz: 0,
    airborne: false,     // in a jump or a real fall, not a one-frame bump
    tookOff: false,      // true for the frame a jump starts
    flight: 0,           // 0 at takeoff, 0.5 at the top, 1 when falling at takeoff speed
    floor: 0,            // height of whatever is underneath: land or rock
    onLand: true,        // false above a rock
    edge: false,         // stopped by the edge of the world
    jump() { wantsJump = true; },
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
      world.step(dt);
      c.step(dt, { x: vx / top, z: vz / top, run: true, jump: wantsJump });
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
