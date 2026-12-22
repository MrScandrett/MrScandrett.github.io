/* rosetta3d/controller.mjs: a third-person character controller (pure, no DOM or Three.js).
 *
 *   const world = createWorld(scene);
 *   const player = createCharacter(world, { height: 1.7 });
 *   world.step(1 / 60);                                 // moves the platforms; call it first
 *   player.step(1 / 60, { x, z, run, jump, crouch });   // x/z: wanted direction in world space, length 0–1
 *   player.pos (feet), player.vel, player.yaw, player.grounded, player.state
 *
 * How it works, the way most game engines do it:
 *  - The body is a capsule: an upright segment with a radius, so it slides round corners.
 *  - The capsule floats a knee's height (`step`) above the floor and rays pointing down find the floor.
 *    That is what makes stairs smooth: a riser lower than the knee never touches the capsule.
 *  - A surface tilted more than `maxSlope` is not floor. The body is pushed off it sideways and slides down.
 *  - On a moving platform the body is carried first, then walks; `vel` is relative to the platform until it leaves.
 *  - Crouching makes the capsule shorter. It only grows back where there is headroom.
 *  - Land (terrain.mjs) answers the same two questions as a box: what does this ray hit, and how deep is this capsule in?
 *  - In water up to the chest the body floats and swims; shallower, it wades and slows down.
 * Steps are cut up so nothing moves further than half a radius at once, so thin walls hold at full speed.
 */
import { motionAt, rotationAxes } from './scene.mjs';
import { heightAt, rayLand, readLand, touchLand, trunks } from './terrain.mjs';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const DEFAULTS = Object.freeze({
  height: 1.7, walkSpeed: 1.8, runSpeed: 4.5, jumpHeight: 1.2, gravity: 9.81, maxSlope: 45, step: 0.35, airControl: 0.35,
});
const MAX_FALL = 30;          // m/s
const COYOTE = 0.1;           // s: a jump still counts just after walking off a ledge
const JUMP_BUFFER = 0.12;     // s: a jump pressed just before landing still counts
export const CROUCH = 0.6;   // crouched height ÷ standing height
const CROUCH_SPEED = 0.5;     // × walk speed
const SWIM = 0.7, FLOAT = 0.76;   // × height: water this deep lifts the feet off the bottom; floating settles here
const AIR_STEP = 0.12;        // m: how far a landing may lift the feet
const PROBES = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)])];

/* v² = 2gh, and the time up equals the time down. */
export const takeoffSpeed = (gravity, jumpHeight) => Math.sqrt(2 * gravity * jumpHeight);
export const airTime = (gravity, jumpHeight) => 2 * takeoffSpeed(gravity, jumpHeight) / gravity;

const LAND = { id: 'land' };

export function createWorld(scene) {
  const boxes = [], movers = [];
  let time = 0, land = null;
  /* Swap in another level, or an edited one. Everything holding this world keeps working; respawn the character after. */
  function load(next) {
    scene = next; time = 0; land = scene.terrain ? readLand(scene.terrain) : null;
    const plants = scene.plants ? trunks(scene.plants, (x, z) => (land ? heightAt(land, x, z) : 0)) : [];
    boxes.splice(0, boxes.length, ...[...scene.objects.filter((o) => o.solid), ...plants].map(solid));
    movers.splice(0, movers.length, ...boxes.filter((b) => b.motion));
  }
  const solid = (o) => {
    const axes = rotationAxes(o.rot);
    const half = o.size.map((n) => n / 2);
    const reach = [0, 1, 2].map((i) => axes.reduce((sum, axis, k) => sum + Math.abs(axis[i]) * half[k], 0));
    return { id: o.id, base: o.pos, pos: [...o.pos], prev: [...o.pos], vel: [0, 0, 0], motion: o.motion, axes, half, reach, min: o.pos.map((c, i) => c - reach[i]), max: o.pos.map((c, i) => c + reach[i]) };
  };
  load(scene);
  function step(dt) {
    time += dt;
    for (const b of movers) {
      const s = motionAt(b.motion, time);
      for (let i = 0; i < 3; i++) {
        b.prev[i] = b.pos[i]; b.pos[i] = b.base[i] + b.motion.by[i] * s;
        b.vel[i] = (b.pos[i] - b.prev[i]) / dt; b.min[i] = b.pos[i] - b.reach[i]; b.max[i] = b.pos[i] + b.reach[i];
      }
    }
  }

  /* First surface a ray meets: { t, normal, id } or null. A ray that starts inside a box ignores that box. */
  function raycast(from, dir, maxT) {
    let best = null;
    const lo = [0, 1, 2].map((k) => from[k] + Math.min(0, dir[k] * maxT)), hi = [0, 1, 2].map((k) => from[k] + Math.max(0, dir[k] * maxT));
    for (const box of boxes) {
      if (hi[0] < box.min[0] || lo[0] > box.max[0] || hi[2] < box.min[2] || lo[2] > box.max[2] || hi[1] < box.min[1] || lo[1] > box.max[1]) continue;
      const rel = [from[0] - box.pos[0], from[1] - box.pos[1], from[2] - box.pos[2]];
      let near = -Infinity, far = Infinity, face = 0, sign = 1, miss = false;
      for (let k = 0; k < 3; k++) {
        const o = dot(rel, box.axes[k]), d = dot(dir, box.axes[k]), h = box.half[k];
        if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) { miss = true; break; } continue; }
        const enter = (-Math.sign(d) * h - o) / d, leave = (Math.sign(d) * h - o) / d;
        if (enter > near) { near = enter; face = k; sign = -Math.sign(d); }
        far = Math.min(far, leave);
      }
      if (miss || near > far || near < 0 || near > maxT || (best && near >= best.t)) continue;
      best = { t: near, normal: box.axes[face].map((n) => n * sign), id: box.id, box };
    }
    const hit = land && rayLand(land, from, dir, best ? best.t : maxT);
    return hit ? { ...hit, id: LAND.id, box: LAND } : best;
  }

  /* How far a capsule (segment y0–y1 at x, z) is inside each box: [{ normal, depth }], normals pointing out. */
  function overlaps(x, z, y0, y1, r) {
    const hits = [];
    for (const box of boxes) {
      if (x + r < box.min[0] || x - r > box.max[0] || z + r < box.min[2] || z - r > box.max[2] || y1 + r < box.min[1] || y0 - r > box.max[1]) continue;
      const local = (y) => box.axes.map((axis) => dot([x - box.pos[0], y - box.pos[1], z - box.pos[2]], axis));
      const gap = (y) => Math.hypot(...local(y).map((v, k) => v - clamp(v, -box.half[k], box.half[k])));
      // Distance to a convex shape along a line has one lowest stretch, so a ternary search finds it.
      let lo = y0, hi = y1;
      for (let i = 0; i < 24; i++) {
        const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
        if (gap(a) <= gap(b)) hi = b; else lo = a;
      }
      const p = local((lo + hi) / 2);
      const out = p.map((v, k) => v - clamp(v, -box.half[k], box.half[k]));
      const d = Math.hypot(...out);
      if (d >= r) continue;
      let n, depth;
      if (d > 1e-6) { n = out.map((v) => v / d); depth = r - d; } else {
        // The segment itself is inside: leave by the nearest face.
        const room = p.map((v, k) => box.half[k] - Math.abs(v));
        const k = room.indexOf(Math.min(...room));
        n = [0, 0, 0]; n[k] = Math.sign(p[k]) || 1; depth = room[k] + r;
      }
      hits.push({ normal: [0, 1, 2].map((i) => n[0] * box.axes[0][i] + n[1] * box.axes[1][i] + n[2] * box.axes[2][i]), depth });
    }
    const hit = land && touchLand(land, x, z, y0, y1, r);
    if (hit) hits.push(hit);
    return hits;
  }
  return { get scene() { return scene; }, get land() { return land; }, get water() { return scene.water ? scene.water.level : -Infinity; }, load, boxes, movers, step, raycast, overlaps };
}

export function createCharacter(world, options = {}) {
  const cfg = { ...DEFAULTS, ...options };
  const { spawn } = world.scene;
  const c = {
    pos: [...spawn.pos], vel: [0, 0, 0], yaw: spawn.yaw * Math.PI / 180,
    grounded: false, sliding: false, blocked: false, crouched: false, swimming: false, state: 'fall', landings: 0, respawns: 0, config: cfg,
  };
  let wedged = 0, airborne = 0, buffered = 0, slope = null, ride = null, drift = [0, 0];

  const radius = () => clamp(cfg.height * 0.17, 0.1, 0.45);
  const tall = () => cfg.height * (c.crouched ? CROUCH : 1);
  const stepHeight = () => Math.min(cfg.step, cfg.height * (c.crouched ? 0.2 : 0.3));   // never so high the capsule has no room
  const snap = () => cfg.height * 0.2;   // how far down the feet follow stairs and slopes
  const walkable = (n) => n[1] >= Math.cos(cfg.maxSlope * Math.PI / 180) - 1e-6;

  /* The floor under the feet. The centre ray wins (so a ramp reads true); the ring only holds you on edges. */
  function floor(top, depth) {
    let ring = null;
    for (let i = 0; i < PROBES.length; i++) {
      const [px, pz] = PROBES[i], reach = radius() * 0.6;
      const hit = world.raycast([c.pos[0] + px * reach, top, c.pos[2] + pz * reach], [0, -1, 0], depth);
      if (!hit) continue;
      const found = { y: top - hit.t, normal: hit.normal, box: hit.box };
      if (i === 0) return found;
      if (walkable(found.normal) && (!ring || found.y > ring.y)) ring = found;
    }
    return ring;
  }

  /* Leaving a moving platform: its speed becomes the body's own, and the air does not take it away. */
  function leave() {
    if (!ride) return;
    drift = [ride.vel[0], ride.vel[2]];
    c.vel[0] += drift[0]; c.vel[2] += drift[1];
    ride = null;
  }
  function headroom() {
    const r = radius(), y0 = c.pos[1] + stepHeight() + r;
    return !world.overlaps(c.pos[0], c.pos[2], y0, Math.max(y0, c.pos[1] + cfg.height - r), r - 0.02).length;
  }

  function pushOut() {
    const r = radius(), lift = c.grounded ? stepHeight() : AIR_STEP;
    for (let pass = 0; pass < 4; pass++) {
      const y0 = c.pos[1] + lift + r;
      const hits = world.overlaps(c.pos[0], c.pos[2], y0, Math.max(y0, c.pos[1] + tall() - r), r);
      if (!hits.length) return;
      const { normal, depth } = hits.reduce((a, b) => (b.depth > a.depth ? b : a));
      const flat = Math.hypot(normal[0], normal[2]);
      // Walls, steep faces and (while standing) low ceilings push sideways only, so nothing can be climbed by leaning on it.
      if (walkable(normal)) {   // a gentle slope brushing the capsule only lifts it, so it never slows a climb
        c.pos[1] += Math.min(depth / normal[1], r) + 1e-5; c.vel[1] = Math.max(0, c.vel[1]);
        continue;
      }
      const sideways = flat > 0.05 && (normal[1] >= 0 || c.grounded);
      const n = sideways ? [normal[0] / flat, 0, normal[2] / flat] : normal;
      const push = (sideways ? depth / flat : depth) + 1e-5;
      for (let i = 0; i < 3; i++) c.pos[i] += n[i] * Math.min(push, r);
      const into = dot(c.vel, n);
      if (into < 0) for (let i = 0; i < 3; i++) c.vel[i] -= n[i] * into;
      if (sideways) c.blocked = true;
    }
  }

  function substep(dt, input) {
    // Speed up and slow down quickly on the ground, gently in the air.
    const wet = (world.water - c.pos[1]) / cfg.height, swim = c.swimming = wet > SWIM;
    if (swim) { if (c.grounded) leave(); c.grounded = false; }
    const len = Math.hypot(input.x, input.z), scale = len > 1 ? 1 / len : 1;
    const dry = c.crouched ? cfg.walkSpeed * CROUCH_SPEED : input.run ? cfg.runSpeed : cfg.walkSpeed;
    const speed = swim ? (input.run ? 1.1 : 0.75) * cfg.walkSpeed : dry * (1 - 0.5 * clamp((wet - 0.15) / 0.5, 0, 1));
    const want = [input.x * scale * speed, input.z * scale * speed];
    if (!c.grounded && !swim) { want[0] += drift[0]; want[1] += drift[1]; }
    if (slope) {  // on a face too steep to stand on, pushing uphill does nothing
      const into = want[0] * slope[0] + want[1] * slope[2], flat2 = slope[0] ** 2 + slope[2] ** 2;
      if (into < 0) { want[0] -= slope[0] * into / flat2; want[1] -= slope[2] * into / flat2; }
    }
    const change = Math.max(6, speed * 8) * (c.grounded || swim ? 1 : cfg.airControl) * dt;
    const dx = want[0] - c.vel[0], dz = want[1] - c.vel[2], gap = Math.hypot(dx, dz);
    if (gap > 1e-9 && !(slope && len < 0.01)) {
      c.vel[0] += dx * Math.min(1, change / gap); c.vel[2] += dz * Math.min(1, change / gap);
    }

    if (buffered > 0 && (airborne <= COYOTE || swim)) {
      const lift = ride ? Math.max(0, ride.vel[1]) : 0;
      leave();
      c.vel[1] = takeoffSpeed(cfg.gravity, cfg.jumpHeight) + lift;
      c.grounded = false; airborne = COYOTE + 1; buffered = 0; slope = null;
    }
    buffered -= dt;

    const before = c.pos[1], falling = c.vel[1], [oldX, , oldZ] = c.pos;
    // Floating: the water pushes up more the deeper you are, and slows any plunge or leap.
    if (swim) c.vel[1] += (clamp((wet - FLOAT) * cfg.height, -0.5, 0.5) * 16 - c.vel[1] * 5) * dt;
    else if (!c.grounded) c.vel[1] = Math.max(-MAX_FALL, c.vel[1] - cfg.gravity * dt);
    c.pos[0] += c.vel[0] * dt; c.pos[2] += c.vel[2] * dt;
    if (!c.grounded) c.pos[1] += (falling + c.vel[1]) / 2 * dt;   // exact for steady gravity
    for (const i of [0, 2]) c.pos[i] = clamp(c.pos[i], -world.scene.bounds, world.scene.bounds);
    pushOut();

    const was = c.grounded;
    c.grounded = c.sliding = false; slope = null;
    if (c.vel[1] <= 1e-6) {
      // A walkable slope may rise this much within one step, on top of the knee height.
      const climb = Math.hypot(c.vel[0], c.vel[2]) * dt * Math.tan(Math.min(80, cfg.maxSlope) * Math.PI / 180) + 0.005;
      const top = was ? before + stepHeight() + climb : Math.max(before, c.pos[1]) + AIR_STEP;
      const depth = top - (was ? before - snap() : c.pos[1] - 0.001);
      const hit = floor(top, depth);
      const land = ({ y, box }) => {
        c.pos[1] = y; c.vel[1] = 0; c.grounded = true;
        ride = box.motion ? box : null;
        if (was || swim) return;
        c.landings++; drift = [0, 0];
        if (ride) { c.vel[0] -= ride.vel[0]; c.vel[2] -= ride.vel[2]; }
      };
      if (hit && walkable(hit.normal)) land(hit);
      else if (hit && hit.y >= c.pos[1] - 0.02) {
        const [nx, ny, nz] = hit.normal, flat = Math.hypot(nx, nz);
        const back = Math.max(0, hit.y - c.pos[1]) * ny / flat;
        c.pos[0] += nx / flat * (back + 1e-4); c.pos[2] += nz / flat * (back + 1e-4);
        const into = dot(c.vel, hit.normal);
        if (into < 0) for (let i = 0; i < 3; i++) c.vel[i] -= hit.normal[i] * into;
        // Pushed back to the foot of the slope there may be real floor to stand (and jump) on.
        const base = floor(top, depth);
        if (base && walkable(base.normal)) { land(base); c.blocked = true; } else { slope = hit.normal; c.sliding = true; }
      }
    }
    // A narrow notch in rough land can swallow the feet: go back to where they last fitted.
    if (world.land && heightAt(world.land, c.pos[0], c.pos[2]) > c.pos[1] + 0.12 && Math.max(Math.abs(c.pos[0]), Math.abs(c.pos[2])) < world.land.half) {
      c.pos[0] = oldX; c.pos[2] = oldZ; c.vel[0] = c.vel[2] = 0;
      c.pos[1] = Math.max(c.pos[1], heightAt(world.land, oldX, oldZ)); c.vel[1] = Math.max(0, c.vel[1]); c.blocked = true;
    }
    if (was && !c.grounded) leave();
    airborne = c.grounded ? 0 : airborne + dt;
  }

  c.step = (dt, input = {}) => {
    const wish = { x: input.x || 0, z: input.z || 0, run: !!input.run };
    if (input.jump) buffered = JUMP_BUFFER;
    c.blocked = false;
    const from = [...c.pos];
    if (c.grounded && ride) for (let i = 0; i < 3; i++) c.pos[i] += ride.vel[i] * dt;
    if (input.crouch && !c.swimming) c.crouched = true; else if (c.crouched && headroom()) c.crouched = false;
    const cuts = Math.max(1, Math.ceil(Math.max(Math.hypot(...c.vel), cfg.runSpeed) * dt / (radius() * 0.5)));
    for (let i = 0; i < cuts; i++) substep(dt / cuts, wish);
    if (Math.hypot(wish.x, wish.z) > 0.05) {
      const turn = Math.atan2(wish.x, wish.z) - c.yaw;
      c.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
    }
    if (c.pos[1] < -15) { c.respawns++; c.respawn(); }
    // Wedged in a crack between two slopes: let a jump get you out.
    wedged = c.sliding && Math.hypot(...c.pos.map((v, i) => v - from[i])) < 0.004 ? wedged + dt : 0;
    if (wedged > 0.4) airborne = 0;
    const speed = Math.hypot(c.vel[0], c.vel[2]);
    c.speed = speed;
    c.state = c.swimming ? 'swim' : c.grounded ? (speed < 0.15 ? 'idle' : speed < (cfg.walkSpeed + cfg.runSpeed) / 2 ? 'walk' : 'run')
      : c.sliding ? 'slide' : airborne < 0.08 ? c.state : c.vel[1] > 0 ? 'jump' : 'fall';
    return c;
  };
  c.respawn = () => {
    const { spawn } = world.scene;
    c.pos = [...spawn.pos]; c.vel = [0, 0, 0]; c.yaw = spawn.yaw * Math.PI / 180;
    c.grounded = c.crouched = c.swimming = false; wedged = 0; slope = ride = null; drift = [0, 0]; airborne = COYOTE + 1; buffered = 0;
  };
  Object.defineProperties(c, { radius: { get: radius }, tall: { get: tall }, riding: { get: () => ride?.id ?? null } });
  c.speed = 0;
  c.respawn();
  return c;
}
