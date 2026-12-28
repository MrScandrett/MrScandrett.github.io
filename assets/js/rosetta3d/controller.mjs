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
 *  - Loose objects (physics.mjs) are boxes and balls whose places change. Walking into one pushes it, with a person's strength;
 *    standing on one presses it down; a light one in reach can be picked up, carried and thrown.
 * Steps are cut up so nothing moves further than half a radius at once, so thin walls hold at full speed.
 */
import { motionAt, rotationAxes } from './scene.mjs';
import { createPhysics } from './physics.mjs';
import { slidersOf } from './rules.mjs';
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

const PUSH = 450;             // N: how hard a grown person can shove
export const LIFT = 40;       // kg: the most the character can pick up
const REACH = 1.3;            // m, at a height of 1.7 m
const LAND = { id: 'land' };

export function createWorld(scene) {
  const boxes = [], movers = [], parts = new Map();   // parts: every object by id, solid or not, for game rules
  let land = null, physics = null, slides = [];
  const api = { version: 0 };   // version: goes up whenever the way through the level may have changed (nav.mjs)
  /* Swap in another level, or an edited one. Everything holding this world keeps working; respawn the character after. */
  function load(next) {
    scene = next; slides = []; api.version++; land = scene.terrain ? readLand(scene.terrain) : null;
    const plants = scene.plants ? trunks(scene.plants, (x, z) => (land ? heightAt(land, x, z) : 0)) : [];
    const sliders = slidersOf(scene); parts.clear();
    for (const o of scene.objects) { const b = solid(o); b.mobile = !b.loose && (!!b.motion || sliders.has(o.id)); parts.set(o.id, b); }
    boxes.splice(0, boxes.length, ...scene.objects.filter((o) => o.solid).map((o) => parts.get(o.id)), ...plants.map(solid));
    movers.splice(0, movers.length, ...[...parts.values()].filter((b) => b.mobile));
    physics = boxes.some((b) => b.loose) ? createPhysics(scene, boxes, { land }) : null;
  }
  const solid = (o) => {
    const axes = rotationAxes(o.rot);
    const half = o.size.map((n) => n / 2);
    const reach = [0, 1, 2].map((i) => axes.reduce((sum, axis, k) => sum + Math.abs(axis[i]) * half[k], 0));
    return { id: o.id, base: o.pos, pos: [...o.pos], prev: [...o.pos], vel: [0, 0, 0], motion: o.motion, clock: 0, offset: [0, 0, 0], off: false, stopped: false, dark: false, loose: o.physics, isSolid: o.solid !== false, ball: o.type === 'ball' ? half[0] : 0, axes, half, reach, min: o.pos.map((c, i) => c - reach[i]), max: o.pos.map((c, i) => c + reach[i]) };
  };
  function step(dt) {
    let settled = false;
    const next = (s) => { const k = Math.min(1, (s.t + dt) / s.seconds), e = k * k * (3 - 2 * k); return s.from.map((f) => f.map((v, i) => v + (s.by[i] - v) * e)); };
    const going = new Map(); for (const s of slides) next(s).forEach((to, n) => going.set(s.parts[n], to.map((v, i) => v - s.parts[n].offset[i])));
    for (const s of [...slides]) {
      const k = Math.min(1, (s.t + dt) / s.seconds), to = next(s);
      if (api.guard && s.parts.some((p, n) => !p.off && p.isSolid && api.guard(p, to[n].map((v, i) => v - p.offset[i]), going))) continue;   // someone is in the way: wait
      s.t += dt; s.parts.forEach((p, n) => { p.offset = to[n]; });
      if (k === 1) { slides.splice(slides.indexOf(s), 1); settled = true; }
    }
    for (const b of movers) {
      if (!b.stopped) b.clock += dt;
      const s = b.motion ? motionAt(b.motion, b.clock) : 0;
      for (let i = 0; i < 3; i++) {
        b.prev[i] = b.pos[i]; b.pos[i] = b.base[i] + b.offset[i] + (b.motion ? b.motion.by[i] * s : 0);
        b.vel[i] = (b.pos[i] - b.prev[i]) / dt; b.min[i] = b.pos[i] - b.reach[i]; b.max[i] = b.pos[i] + b.reach[i];
      }
    }
    if (settled) api.version++;
    physics?.step(dt, api.gravity);
  }

  /* First surface a ray meets: { t, normal, id } or null. A ray that starts inside a box ignores that box.
     `fixed` leaves out loose objects: a camera that dodged every rolling ball would be unwatchable. */
  function raycast(from, dir, maxT, fixed = false) {
    let best = null;
    const lo = [0, 1, 2].map((k) => from[k] + Math.min(0, dir[k] * maxT)), hi = [0, 1, 2].map((k) => from[k] + Math.max(0, dir[k] * maxT));
    for (const box of boxes) {
      if (hi[0] < box.min[0] || lo[0] > box.max[0] || hi[2] < box.min[2] || lo[2] > box.max[2] || hi[1] < box.min[1] || lo[1] > box.max[1] || box.off || (box.body && (fixed || physics.held === box.body))) continue;
      const rel = [from[0] - box.pos[0], from[1] - box.pos[1], from[2] - box.pos[2]];
      if (box.ball) {
        const b = dot(rel, dir), c = dot(rel, rel) - box.ball ** 2, d = b * b - c, t = -b - Math.sqrt(Math.max(0, d));
        if (d >= 0 && t >= 0 && t <= maxT && (!best || t < best.t)) best = { t, normal: rel.map((v, i) => (v + dir[i] * t) / box.ball), id: box.id, box };
        continue;
      }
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
      if (x + r < box.min[0] || x - r > box.max[0] || z + r < box.min[2] || z - r > box.max[2] || y1 + r < box.min[1] || y0 - r > box.max[1] || box.off || (box.body && physics.held === box.body)) continue;
      if (box.ball) {
        const y = clamp(box.pos[1], y0, y1), off = [x - box.pos[0], y - box.pos[1], z - box.pos[2]], d = Math.hypot(...off);
        if (d < r + box.ball) hits.push({ normal: d > 1e-6 ? off.map((v) => v / d) : [0, 1, 0], depth: r + box.ball - d, box });
        continue;
      }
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
      hits.push({ normal: [0, 1, 2].map((i) => n[0] * box.axes[0][i] + n[1] * box.axes[1][i] + n[2] * box.axes[2][i]), depth, box });
    }
    const hit = land && touchLand(land, x, z, y0, y1, r);
    if (hit) hits.push(hit);
    return hits;
  }
  /* How far an upright line (x, z from y0 to y1) is from an object: 0 inside it. Infinity beyond `far`, which saves the work. */
  function gap(box, x, z, y0, y1, far = Infinity) {
    if (x < box.min[0] - far || x > box.max[0] + far || z < box.min[2] - far || z > box.max[2] + far || y1 < box.min[1] - far || y0 > box.max[1] + far) return Infinity;
    if (box.ball) return Math.max(0, Math.hypot(x - box.pos[0], clamp(box.pos[1], y0, y1) - box.pos[1], z - box.pos[2]) - box.ball);
    const at = (y) => Math.hypot(...box.axes.map((axis, k) => { const v = dot([x - box.pos[0], y - box.pos[1], z - box.pos[2]], axis); return v - clamp(v, -box.half[k], box.half[k]); }));
    let lo = y0, hi = y1; for (let i = 0; i < 20; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (at(a) <= at(b)) hi = b; else lo = a; }
    return at((lo + hi) / 2);
  }
  /* Would moving an object `by` press it into a body of radius r? Lifting someone who stands on it does not count. */
  function touching(box, by, x, z, y0, y1, r) {
    const now = gap(box, x, z, y0, y1, r), next = gap(box, x - by[0], z - by[2], y0 - by[1], y1 - by[1], r);
    return next < r && next < now - 1e-4 && !(by[1] > 0 && box.max[1] <= y0);
  }
  /* For game rules: take an object out of the level or put it back, and slide things `by` metres from where the level put them. */
  function setOff(id, off) {
    const p = parts.get(id); if (!p || p.off === off) return;
    p.off = off; physics?.toggled(p); if (p.isSolid && !p.loose) api.version++;
  }
  function slide(ids, by, seconds) {
    const some = ids.map((id) => parts.get(id)).filter((p) => p?.mobile); if (!some.length) return;
    slides = slides.map((s) => { const keep = s.parts.map((p, i) => i).filter((i) => !some.includes(s.parts[i])); return { ...s, parts: keep.map((i) => s.parts[i]), from: keep.map((i) => s.from[i]) }; }).filter((s) => s.parts.length);
    slides.push({ parts: some, from: some.map((p) => [...p.offset]), by, t: 0, seconds }); api.version++;
  }
  /* How fast the stuff of a box moves at a point: platforms slide, loose objects also spin. */
  const speedOf = (box, p) => { const { vel: v, spin: w } = box; if (!w) return v; const [x, y, z] = p.map((n, i) => n - box.pos[i]); return [v[0] + w[1] * z - w[2] * y, v[1] + w[2] * x - w[0] * z, v[2] + w[0] * y - w[1] * x]; };
  /* `near(who)`: the other people a character can bump into (people.mjs sets it). */
  Object.assign(api, { gravity: DEFAULTS.gravity, speedOf, reset: () => load(scene), load, boxes, movers, step, raycast, overlaps, gap, touching, setOff, slide, part: (id) => parts.get(id), parts, guard: null, near: null });
  Object.defineProperties(api, Object.getOwnPropertyDescriptors({ get physics() { return physics; }, get scene() { return scene; }, get land() { return land; }, get water() { return scene.water ? scene.water.level : -Infinity; } }));
  load(scene);
  return api;
}

/* `home()` says where it (re)starts: the level's start unless given. A character without `hands` never touches what the player carries. */
export function createCharacter(world, options = {}, { home = () => world.scene.spawn, hands: handy = true } = {}) {
  const cfg = { ...DEFAULTS, ...options };
  const spawn = home();
  const c = {
    pos: [...spawn.pos], vel: [0, 0, 0], yaw: spawn.yaw * Math.PI / 180,
    grounded: false, sliding: false, blocked: false, crouched: false, swimming: false, state: 'fall', landings: 0, respawns: 0, config: cfg,
    place: null,   // { pos, yaw }: a checkpoint, for falling out of the level (game.mjs sets it)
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
  const carried = () => world.speedOf(ride, c.pos);
  const mass = () => 70 * (cfg.height / 1.7) ** 3;
  function leave() {
    if (!ride) return;
    const v = carried(); drift = [v[0], v[2]];
    c.vel[0] += drift[0]; c.vel[2] += drift[1];
    ride = null;
  }
  function headroom() {
    const r = radius(), y0 = c.pos[1] + stepHeight() + r;
    return !world.overlaps(c.pos[0], c.pos[2], y0, Math.max(y0, c.pos[1] + cfg.height - r), r - 0.02).length;
  }

  /* Meeting a loose object: both change speed, as two bodies would, but no harder than PUSH on the object. Returns the
     speed along n that the character is left with. */
  function shove(box, n, dt, low, high) {
    const { physics } = world, body = box.body, y = Math.min(body.p[1], (Math.max(low, box.min[1]) + Math.min(high, box.max[1])) / 2);   // people push low, so a crate slides instead of tumbling
    const at = [c.pos[0] - n[0] * radius(), clamp(y, box.min[1], box.max[1]), c.pos[2] - n[2] * radius()];
    const mine = c.vel.map((v, i) => v + (ride && ride !== box ? carried()[i] : 0)), rel = dot(mine, n) - dot(physics.velocity(body, at), n);
    if (rel < 0) physics.push(body, n.map((v) => v * -Math.min(-rel / (1 / mass() + physics.ease(body, at, n)), PUSH * dt + 0.15 * mass() * Math.max(0, -rel - 1))), at);
    return dot(physics.velocity(body, at), n);
  }

  function pushOut(dt) {
    const r = radius(), lift = c.grounded ? stepHeight() : AIR_STEP;
    for (let pass = 0; pass < 4; pass++) {
      const y0 = c.pos[1] + lift + r;
      const hits = world.overlaps(c.pos[0], c.pos[2], y0, Math.max(y0, c.pos[1] + tall() - r), r);
      // Other people are upright posts: walk round them, and slide off a head you land on.
      if (world.near) for (const o of world.near(c)) {
        const dx = c.pos[0] - o.pos[0], dz = c.pos[2] - o.pos[2], d = Math.hypot(dx, dz), touch = r + o.radius;
        if (d < touch && c.pos[1] < o.pos[1] + o.tall && c.pos[1] + tall() > o.pos[1]) hits.push({ normal: d > 1e-4 ? [dx / d, 0, dz / d] : [1, 0, 0], depth: touch - d, box: null });
      }
      if (!hits.length) return;
      const { normal, depth, box } = hits.reduce((a, b) => (b.depth > a.depth ? b : a));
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
      const floorSpeed = box?.body ? Math.min(6, shove(box, n, dt, y0 - r, c.pos[1] + tall())) : 0;   // a wall stays put; a loose object gives way, or knocks you back
      const into = dot(c.vel, n) - floorSpeed;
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
      const lift = ride ? Math.max(0, carried()[1]) : 0;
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
    pushOut(dt);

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
        ride = box.mobile || box.body ? box : null;
        if (box.body) {   // the character's weight, and the thump of landing
          const fall = was ? 0 : Math.max(0, -falling + carried()[1]), give = 1 / mass() + world.physics.ease(box.body, c.pos, [0, 1, 0]);
          world.physics.push(box.body, [0, -(mass() * cfg.gravity * dt + fall / give), 0], c.pos);
        }
        if (was || swim) return;
        c.landings++; drift = [0, 0];
        if (ride) { const v = carried(); c.vel[0] -= v[0]; c.vel[2] -= v[2]; }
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

  let driver = null;
  const deck = () => handy && c.grounded && ride?.loose?.drive && !ride.off ? ride.body : null;
  function park() { if (driver) driver.controls = null; driver = null; }
  c.toggleDrive = () => {
    if (driver) park();
    else if (!c.carrying && !c.crouched) driver = deck();
    return !!driver;
  };
  Object.defineProperties(c, {
    rover: { get: deck },
    driving: { get: () => !!driver && driver === deck() }
  });
  c.step = (dt, input = {}) => {
    if (driver && (driver !== deck() || input.jump)) park();
    if (driver) {
      driver.controls = { throttle: clamp(input.throttle || 0,-1,1), steer: clamp(input.side || 0,-1,1), brake: !!input.crouch };
      c.yaw = Math.atan2(driver.axes[2][0],driver.axes[2][2]);
      input = {};
    }
    const wish = { x: input.x || 0, z: input.z || 0, run: !!input.run };
    if (input.jump) buffered = JUMP_BUFFER;
    c.blocked = false;
    const from = [...c.pos];
    world.gravity = cfg.gravity;
    if (c.grounded && ride) { const v = carried(); for (let i = 0; i < 3; i++) c.pos[i] += v[i] * dt; }
    if (input.crouch && !c.swimming) c.crouched = true; else if (c.crouched && headroom()) c.crouched = false;
    const cuts = Math.max(1, Math.ceil(Math.max(Math.hypot(...c.vel), cfg.runSpeed) * dt / (radius() * 0.5)));
    for (let i = 0; i < cuts; i++) substep(dt / cuts, wish);
    if (Math.hypot(wish.x, wish.z) > 0.05) {
      const turn = Math.atan2(wish.x, wish.z) - c.yaw;
      c.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
    }
    if (driver && driver !== deck()) park();
    carry();
    if (c.pos[1] < -15) { c.respawns++; c.respawn(c.place || home()); }
    // Wedged in a crack between two slopes: let a jump get you out.
    wedged = c.sliding && Math.hypot(...c.pos.map((v, i) => v - from[i])) < 0.004 ? wedged + dt : 0;
    if (wedged > 0.4) airborne = 0;
    const speed = Math.hypot(c.vel[0], c.vel[2]);
    c.speed = speed;
    c.state = c.swimming ? 'swim' : c.grounded ? (speed < 0.15 ? 'idle' : speed < (cfg.walkSpeed + cfg.runSpeed) / 2 ? 'walk' : 'run')
      : c.sliding ? 'slide' : airborne < 0.08 ? c.state : c.vel[1] > 0 ? 'jump' : 'fall';
    return c;
  };
  /* Hands. grab() picks up the nearest light object in front, or puts down what is held; throwIt() throws it. */
  const hands = () => { const b = world.physics.held, reach = radius() + 0.12 + Math.max(...b.half), y = c.pos[1] + Math.max(cfg.height * 0.5, b.half[1] + 0.1); return [c.pos[0] + Math.sin(c.yaw) * reach, y, c.pos[2] + Math.cos(c.yaw) * reach]; };
  const carry = () => {
    const { physics } = world; if (!handy || !physics?.held) return;
    const at = hands(), away = Math.hypot(...at.map((v, i) => v - physics.held.p[i]));
    if (away > 1.6 * Math.max(1, cfg.height / 1.7) + Math.max(...physics.held.half)) { physics.hold(null); return; }   // caught on something: let go
    physics.carry(at, c.yaw, [c.vel[0], 0, c.vel[2]]);
  };
  c.grab = () => {
    const { physics } = world; if (!physics) return { ok: false, why: 'none' };
    if (physics.held) { physics.hold(null); return { ok: true, held: null }; }
    let best = null, heavy = null;
    for (const b of physics.bodies) {
      if (b.box.off) continue;
      const d = b.p.map((v, i) => Math.max(0, Math.abs(v - c.pos[i] - (i === 1 ? cfg.height * 0.45 : 0)) - (b.box.max[i] - b.box.min[i]) / 2)), gap = Math.hypot(d[0], d[2]);
      const ahead = (b.p[0] - c.pos[0]) * Math.sin(c.yaw) + (b.p[2] - c.pos[2]) * Math.cos(c.yaw);
      if (gap > REACH * cfg.height / 1.7 || d[1] > cfg.height * 0.5 || ahead < 0 || ride?.body === b) continue;
      if (b.m > LIFT || physics.joints.some((j) => j.b === b || j.a === b)) { heavy = b; continue; }
      if (!best || gap < best.gap) best = { b, gap };
    }
    if (!best) return { ok: false, why: heavy ? 'heavy' : 'none' };
    physics.hold(best.b); carry(); return { ok: true, held: best.b.id };
  };
  c.throwIt = () => {
    const { physics } = world, b = physics?.held; if (!b) return false;
    physics.hold(null);
    const speed = Math.min(9, 60 / Math.sqrt(b.m)); b.v = [c.vel[0] + Math.sin(c.yaw) * speed, speed * 0.45, c.vel[2] + Math.cos(c.yaw) * speed];
    return true;
  };
  c.respawn = (spawn = home()) => {
    park();
    c.pos = [...spawn.pos]; c.vel = [0, 0, 0]; c.yaw = spawn.yaw * Math.PI / 180;
    c.grounded = c.crouched = c.swimming = false; wedged = 0; if (handy) world.physics?.hold(null); slope = ride = null; drift = [0, 0]; airborne = COYOTE + 1; buffered = 0;
  };
  /* For game rules: put the character somewhere else, or throw it up to a height. */
  c.moveTo = (pos, yaw) => {
    park();
    c.pos = [...pos]; c.vel = [0, 0, 0]; if (yaw !== undefined) c.yaw = yaw * Math.PI / 180;
    c.grounded = false; wedged = 0; slope = ride = null; drift = [0, 0]; airborne = COYOTE + 1; buffered = 0;
    const { physics } = world; if (handy && physics?.held) { const b = physics.held; physics.put(b, hands()); carry(); }   // what is carried comes too
  };
  c.launch = (height) => {
    park(); leave(); c.vel[1] = takeoffSpeed(cfg.gravity, height); c.grounded = false; airborne = COYOTE + 1; buffered = 0; slope = null; };
  Object.defineProperties(c, { radius: { get: radius }, tall: { get: tall }, riding: { get: () => (ride?.mobile && (Math.hypot(...ride.vel) > 1e-6 || (ride.motion && !ride.stopped)) ? ride.id : null) }, deck: { get: () => ride }, carrying: { get: () => handy && !!world.physics?.held } });
  c.speed = 0;
  c.respawn();
  return c;
}
