import { checkProp } from './props.mjs';
/* rosetta3d/scene.mjs: the engine-neutral scene format for Game Studio 3D (pure, no DOM or Three.js).
 *
 * A scene is plain JSON, so later phases can edit it, save it and translate it for Godot, Unity or Unreal:
 *
 *   { format: 'classroomos-scene3d', version: 1, name, units: 'm', up: 'Y', bounds, spawn: { pos, yaw },
 *     objects: [{ id, type: 'box', pos: [x,y,z], size: [w,h,d], rot: [x,y,z], color, solid, motion?, physics?, light?, name?, group?, tag? }],
 *     zones:   [{ id, label, pos, size, hint, group?, by?, after?, bonus?, count?, area? }],
 *     joints?: [{ id, type: 'hinge'|'weld'|'rope'|'spring', a, b?, … }],     see physics.mjs
 *     sky?: { time, turn, fog, fill, day },                       time of day and lamps: see lighting.mjs
 *     people?,                                                    characters with a mind of their own: see minds.mjs
 *     health?, items?,                                            hearts and the bag: see quest.mjs
 *     vars?, rules?,                                              game logic: see rules.mjs
 *     terrain?, water?: { level }, plants? }                      sculpted land: see terrain.mjs
 *
 * Conventions match glTF: metres, Y up, a character with yaw 0 faces +Z. `pos` is an object's centre,
 * `rot` is in degrees, applied X then Y then Z in the object's own axes (Three.js Euler order 'XYZ').
 * `motion: { by: [x,y,z], period }` slides an object from `pos` to `pos + by` and back every `period` seconds.
 * `type` is 'box' or 'ball' (its size is the same three times). `physics: { weight, bounce, grip }` lets an object fall and roll.
 * Things that share a `group` (its name) are selected and moved together in the editor; games may ignore it.
 * A zone is an upright box that notices the player, or the object whose id is in `by`, and stops nothing. It is a goal to
 * reach, unless `area: true`: then only rules look at it. `by: '@rule'` is a goal only a rule can finish. Goals in order, bonus
 * goals and counting goals are in quest.mjs.
 * `tag` is a word for what an object is ("coin"), so one rule can be about all of them.
 */

import { MAX_LAMPS, checkLight, checkSky } from './lighting.mjs';
import { checkPeople } from './minds.mjs';
import { checkGoal, checkHealth, checkItems } from './quest.mjs';
import { checkRules, checkSteps, checkVars, cleanTag, mendRules } from './rules.mjs';
import { checkPlants, checkTerrain } from './terrain.mjs';

export const FORMAT = 'classroomos-scene3d';
const MAX_OBJECTS = 2000;

const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
export const MAX_LOOSE = 150, MAX_JOINTS = 200;
export const JOINTS = ['hinge', 'weld', 'rope', 'spring'];
const COLOR = /^#[0-9a-f]{6}$/i;

/* Returns a clean copy, or throws an Error a student can act on. Unknown fields are dropped. */
export function validateScene(input) {
  if (!input || input.format !== FORMAT) throw new Error('This is not a ClassroomOS 3D scene file.');
  if (input.version !== 1) throw new Error(`This scene uses version ${input.version}; this page reads version 1.`);
  if (!Array.isArray(input.objects) || input.objects.length > MAX_OBJECTS) throw new Error(`A scene needs a list of at most ${MAX_OBJECTS} objects.`);
  const ids = new Set();
  const place = (item, kind) => {
    const id = String(item?.id ?? '');
    if (!id || ids.has(id)) throw new Error(`Every ${kind} needs its own id (problem: "${id}").`);
    ids.add(id);
    if (!isVec(item.pos)) throw new Error(`"${id}" needs a pos of three numbers.`);
    if (!isVec(item.size) || item.size.some((n) => n <= 0)) throw new Error(`"${id}" needs a size of three numbers above 0.`);
    if ([...item.pos, ...item.size].some((n) => Math.abs(n) > 10000)) throw new Error(`"${id}" is too big or too far away.`);
    const out = { id, pos: [...item.pos], size: [...item.size] };
    if (item.group) out.group = String(item.group).slice(0, 60);
    return out;
  };
  const props = {};
  let propFaces = 0;
  const objects = input.objects.map((o) => {
    const out = place(o, 'object');
    if (o.type !== 'box' && o.type !== 'ball') throw new Error(`"${out.id}" has the unknown type "${o.type}".`);
    if (o.rot !== undefined && !isVec(o.rot)) throw new Error(`"${out.id}" needs a rot of three angles.`);
    if (o.color !== undefined && !COLOR.test(o.color)) throw new Error(`"${out.id}" needs a color like #88aacc.`);
    if (o.prop !== undefined) {
      if (o.type !== 'box' || typeof o.prop !== 'string' || !/^prop-[0-9]+$/.test(o.prop))
        throw new Error('Invalid model reference.');
      props[o.prop] ??= checkProp(input.props?.[o.prop]);
      propFaces += props[o.prop].data.length / 36;
      if (propFaces > 150000) throw new Error('A level supports up to 150,000 model triangles.');
      out.prop = o.prop;
    }
    if (o.name) out.name = String(o.name).slice(0, 60);
    if (o.tag && cleanTag(o.tag)) out.tag = cleanTag(o.tag);
    const m = o.motion;
    if (m !== undefined && (!isVec(m?.by) || !(m.period >= 1 && m.period <= 600))) throw new Error(`"${out.id}" needs a motion with a "by" of three numbers and a period of 1 to 600 seconds.`);
    if (m) out.motion = { by: [...m.by], period: m.period };
    if (o.type === 'ball') out.size = [out.size[0], out.size[0], out.size[0]];
    const p = o.physics;
    if (p && !m) {
      if (!(p.weight >= 0.1 && p.weight <= 100000)) throw new Error(`"${out.id}" needs a weight from 0.1 to 100,000 kg.`);
      out.physics = { weight: p.weight, bounce: within(p.bounce, 0, 1, 0.1), grip: within(p.grip, 0, 2, 0.6) };
    }
    if (p?.drive && out.physics && o.type === 'box' && !out.prop) {
      out.physics.drive = {
        speed: within(p.drive.speed, 1, 20, 8),
        acceleration: within(p.drive.acceleration, 1, 12, 4),
        steering: within(p.drive.steering, 15, 180, 100)
      };
    }
    if (o.light) out.light = checkLight(o.light, out.id);
    return { ...out, type: o.type, rot: o.rot ? [...o.rot] : [0, 0, 0], color: o.color || '#9aa7b4', solid: o.solid !== false || !!out.physics };
  });
  const loose = new Set(objects.filter((o) => o.physics).map((o) => o.id)), solid = new Set(objects.filter((o) => o.solid).map((o) => o.id));
  if (loose.size > MAX_LOOSE) throw new Error(`A level holds ${MAX_LOOSE} loose objects.`);
  if (objects.filter((o) => o.light).length > MAX_LAMPS) throw new Error(`A level holds ${MAX_LAMPS} lamps.`);
  const joints = checkJoints(input.joints, loose, solid);
  const zones = (input.zones || []).map((z) => ({ ...place(z, 'zone'), label: String(z.label || z.id).slice(0, 80), hint: String(z.hint || '').slice(0, 200), ...(z.area ? { area: true } : { ...(z.by && (z.by === '@rule' || loose.has(z.by)) && { by: z.by }), ...checkGoal(z),
    ...(typeof z.destination === 'string' && /^[a-z0-9_-]{1,80}$/i.test(z.destination) && { destination: z.destination }) }) }));
  const people = checkPeople(input.people, ids, (part, list, who) => checkSteps(part, list, `“${who}”`));
  const items = checkItems(input.items), vars = checkVars(input.vars), rules = checkRules(input.rules);
  if (!isVec(input.spawn?.pos)) throw new Error('A scene needs a spawn position.');
  const bounds = Number(input.bounds);
  const land = {};
  if (input.sky) land.sky = checkSky(input.sky);
  if (input.terrain) land.terrain = checkTerrain(input.terrain);
  if (input.water) { const level = Number(input.water.level); if (!(Math.abs(level) <= 100)) throw new Error('The water needs a level in metres.'); land.water = { level }; }
  if (input.plants?.length) land.plants = checkPlants(input.plants);
  return mendRules({
    format: FORMAT, version: 1, name: String(input.name || 'Untitled scene').slice(0, 60), units: 'm', up: 'Y',
    bounds: bounds > 0 ? bounds : 100,
    spawn: { pos: [...input.spawn.pos], yaw: Number(input.spawn.yaw) || 0 },
    objects, zones, ...(Object.keys(props).length && { props }), ...(people.length && { people }), ...(joints.length && { joints }), ...(input.health && { health: checkHealth(input.health) }), ...(items.length && { items }), ...(vars.length && { vars }), ...(rules.length && { rules }), ...land,
  });
}

const within = (v, lo, hi, usual) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : usual);
/* A joint whose objects are gone, or no longer loose, is dropped; one with bad numbers is an error. */
function checkJoints(list, loose, solid) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > MAX_JOINTS) throw new Error(`A level holds ${MAX_JOINTS} joints.`);
  const ids = new Set();
  return list.map((j) => {
    const id = String(j?.id ?? '');
    if (!id || ids.has(id)) throw new Error(`Every joint needs its own id (problem: "${id}").`);
    ids.add(id);
    const bad = (what) => new Error(`The joint "${id}" needs ${what}.`), spot = (v) => { if (!isVec(v)) throw bad('a place of three numbers'); return [...v]; };
    if (!JOINTS.includes(j.type)) throw bad(`a type: ${JOINTS.join(', ')}`);
    if (!loose.has(j.a) || (j.b && (!solid.has(j.b) || j.b === j.a))) return null;
    const out = { id, type: j.type, a: j.a, ...(j.b && { b: j.b }) };
    if (j.type === 'rope' || j.type === 'spring') {
      Object.assign(out, { from: spot(j.from), to: spot(j.to), length: within(j.length, 0.05, 200, 1) });
      if (j.type === 'spring') out.strength = within(j.strength, 1, 1e6, 500);
      return out;
    }
    out.at = spot(j.at);
    if (j.type === 'hinge') {
      out.axis = spot(j.axis); if (Math.hypot(...out.axis) < 0.01) throw bad('an axis');
      if (Number.isFinite(j.limit)) out.limit = within(j.limit, 1, 175);
      if (Number.isFinite(j.motor) && j.motor) out.motor = within(j.motor, -720, 720);
    }
    return out;
  }).filter(Boolean);
}

/* Column vectors of the box's own axes: the same matrix as Three.js Euler 'XYZ'. */
export function rotationAxes([dx, dy, dz]) {
  const r = Math.PI / 180;
  const a = Math.cos(dx * r), b = Math.sin(dx * r), c = Math.cos(dy * r), d = Math.sin(dy * r), e = Math.cos(dz * r), f = Math.sin(dz * r);
  return [
    [c * e, a * f + b * e * d, b * f - a * e * d],
    [-c * f, a * e - b * f * d, b * e + a * f * d],
    [d, -b * c, a * c],
  ];
}

/* Where a moving object is, 0 (at pos) to 1 (at pos + by). It waits at each end for 15% of the period,
   long enough to step on, and eases between so riders are not jerked. */
export function motionAt(motion, time) {
  const phase = (time / motion.period) % 1, there = phase < 0.5 ? phase * 2 : 2 - phase * 2;
  const s = Math.min(1, Math.max(0, (there - 0.15) / 0.7));
  return s * s * (3 - 2 * s);
}

export const inZone = (zone, p) => zone.pos.every((c, i) => Math.abs(p[i] - c) <= zone.size[i] / 2);
