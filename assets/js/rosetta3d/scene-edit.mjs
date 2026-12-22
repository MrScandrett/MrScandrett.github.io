/* rosetta3d/scene-edit.mjs: every change the scene editor can make (pure: no DOM or Three.js).
 *
 *   let { scene, ids } = addPiece(level, 'stairs', [4, 0, -6]);
 *   scene = turn(scene, ids, 90);
 *
 * Each function returns a new scene and never alters the one it was given. Untouched objects stay the very same
 * JavaScript objects, so undo is a list of scenes, and the view can tell what changed with ===.
 * A "thing" is an object, a goal zone, or the start (START). The floor is the object called FLOOR; it is part of the
 * level's settings, so it cannot be selected, moved or deleted like the rest.
 */
import { createWorld } from './controller.mjs';
import { FORMAT, motionAt, rotationAxes, validateScene } from './scene.mjs';
import { heightAt, packLand, readLand } from './terrain.mjs';

export const START = '@start';
export const FLOOR = 'ground';
export const MAX_THINGS = 500;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const tidy = (n) => Math.round(n * 1e4) / 1e4 + 0;
const vec = (v) => v.map(tidy);
const plus = (a, b) => a.map((v, i) => v + b[i]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'thing';

/* ── Pieces: what the Add buttons make. Origin at floor level, facing +Z. ── */
const box = (pos, size, color, extra = {}) => ({ type: 'box', pos, size, rot: [0, 0, 0], color, solid: true, ...extra });
const wallWithDoor = (w, h, d, z, door, color) => {
  const side = (w - door) / 2;
  return [box([-(door + side) / 2, h / 2, z], [side, h, d], color), box([(door + side) / 2, h / 2, z], [side, h, d], color), box([0, (h + 2.1) / 2, z], [door, h - 2.1, d], color)];
};
const ramp = (rise, degrees, width, color) => {
  const a = degrees * Math.PI / 180, run = rise / Math.tan(a), thick = 0.4;
  return box([0, rise / 2 - Math.cos(a) * thick / 2, -Math.sin(a) * thick / 2], [width, thick, run / Math.cos(a)], color, { rot: [degrees, 0, 0] });
};
const goal = (pos = [0, 1, 0], size = [2, 2, 2]) => ({ pos, size, label: 'Reach this spot', hint: '' });

export const PIECES = {
  block: { label: 'Block', icon: '⬛', make: () => ({ objects: [box([0, 0.5, 0], [2, 1, 2], '#8d86b5')] }) },
  crate: { label: 'Crate', icon: '📦', make: () => ({ objects: [box([0, 0.5, 0], [1, 1, 1], '#a8794a')] }) },
  wall: { label: 'Wall', icon: '🧱', make: () => ({ objects: [box([0, 1.5, 0], [4, 3, 0.3], '#c7cdd4')] }) },
  pillar: { label: 'Pillar', icon: '🏛️', make: () => ({ objects: [box([0, 1.5, 0], [0.7, 3, 0.7], '#b5a78f')] }) },
  platform: { label: 'Platform', icon: '🟪', make: () => ({ objects: [box([0, 0.8, 0], [3, 0.4, 3], '#6fa3b8')] }) },
  ramp: { label: 'Ramp', icon: '📐', make: () => ({ objects: [ramp(1.5, 25, 3, '#6fa3b8')] }) },
  stairs: { label: 'Stairs', icon: '🪜', make: () => ({ objects: Array.from({ length: 8 }, (_, i) => box([0, 0.1 * (i + 1), 1.05 - i * 0.3], [2.4, 0.2 * (i + 1), 0.3], i % 2 ? '#c9a46a' : '#d8b67e')) }) },
  doorway: { label: 'Doorway', icon: '🚪', make: () => ({ objects: wallWithDoor(4, 3, 0.3, 0, 1.2, '#c7cdd4') }) },
  room: { label: 'Room', icon: '🏠', make: () => ({ objects: [...wallWithDoor(6, 3, 0.3, 2.85, 1.4, '#b9aa92'), box([0, 1.5, -2.85], [6, 3, 0.3], '#b9aa92'), box([-2.85, 1.5, 0], [0.3, 3, 5.4], '#a8997f'), box([2.85, 1.5, 0], [0.3, 3, 5.4], '#a8997f')] }) },
  house: { label: 'House', icon: '🏡', make: () => ({ objects: [...PIECES.room.make().objects,
    box([0, 3.85, 1.6], [6.8, 0.2, 3.9], '#a4543f', { rot: [30, 0, 0] }), box([0, 3.85, -1.6], [6.8, 0.2, 3.9], '#8f4735', { rot: [-30, 0, 0] })] }) },
  tree: { label: 'Tree', icon: '🌳', make: () => ({ objects: [box([0, 1, 0], [0.4, 2, 0.4], '#7a5a3a'), box([0, 2.8, 0], [2.2, 1.8, 2.2], '#4f7f4a', { rot: [0, 20, 0] }), box([0, 4.1, 0], [1.4, 1, 1.4], '#5d9156', { rot: [0, 50, 0] })] }) },
  tunnel: { label: 'Low tunnel', icon: '🕳️', make: () => ({ objects: [box([-0.85, 0.8, 0], [0.3, 1.6, 4], '#8fa0ad'), box([0.85, 0.8, 0], [0.3, 1.6, 4], '#8fa0ad'), box([0, 1.4, 0], [1.4, 0.4, 4], '#778896')] }) },
  ferry: { label: 'Moving block', icon: '↔️', make: () => ({ objects: [box([0, 0.5, 0], [2.4, 1, 2.4], '#e0b13c', { motion: { by: [0, 0, -8], period: 12 } })] }) },
  lift: { label: 'Lift', icon: '↕️', make: () => ({ objects: [box([0, -1.5, 0], [2.4, 3.1, 2.4], '#e0b13c', { motion: { by: [0, 2.95, 0], period: 10 } })] }) },
  goal: { label: 'Goal', icon: '⭐', make: () => ({ zones: [goal()] }) },
};

/* ── Looking things up ─────────────────────────────────────────────── */
export const isZone = (scene, id) => scene.zones.some((z) => z.id === id);
export const find = (scene, id) => (id === START ? { id: START, pos: scene.spawn.pos, yaw: scene.spawn.yaw, name: 'Start' }
  : scene.objects.find((o) => o.id === id) || scene.zones.find((z) => z.id === id) || null);
export const nameOf = (scene, id) => { const t = find(scene, id); return t ? t.name || t.label || t.id : id; };
/* Selecting one part of a group selects all of it. */
export function expand(scene, ids) {
  const out = new Set(ids.filter((id) => id !== FLOOR && find(scene, id)));
  const groups = new Set([...out].map((id) => find(scene, id).group).filter(Boolean));
  for (const t of [...scene.objects, ...scene.zones]) if (groups.has(t.group)) out.add(t.id);
  return [...out];
}
const reachOf = (t) => {
  if (!t.size) return [0.3, 0, 0.3];
  const half = t.size.map((n) => n / 2);
  if (!t.rot) return half;
  const axes = rotationAxes(t.rot);
  return [0, 1, 2].map((i) => axes.reduce((sum, axis, k) => sum + Math.abs(axis[i]) * half[k], 0));
};
export function boundsOf(scene, ids) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const id of ids) {
    const t = find(scene, id);
    if (!t) continue;
    const r = reachOf(t), top = id === START ? 1.7 : r[1];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], t.pos[i] - r[i]); max[i] = Math.max(max[i], t.pos[i] + (i === 1 ? top : r[i])); }
  }
  return { min, max, centre: min.map((v, i) => (v + max[i]) / 2) };
}
const change = (scene, ids, fn) => {
  const set = new Set(ids), each = (t) => (set.has(t.id) && t.id !== FLOOR ? fn(t) : t);
  const spawn = set.has(START) ? fn({ id: START, ...scene.spawn }) : scene.spawn;
  return { ...scene, spawn: { pos: spawn.pos, yaw: spawn.yaw }, objects: scene.objects.map(each), zones: scene.zones.map(each) };
};

/* ── Changing things ───────────────────────────────────────────────── */
export const move = (scene, ids, by) => change(scene, ids, (t) => ({ ...t, pos: vec(plus(t.pos, by)) }));

/* Turns things about an upright line through `about` (default: the middle of them all). */
export function turn(scene, ids, degrees, about = boundsOf(scene, ids).centre) {
  const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const spin = ([x, y, z]) => [x * c + z * s, y, -x * s + z * c];
  const quarter = Math.abs(((degrees % 180) + 180) % 180 - 90) < 0.01;
  return change(scene, ids, (t) => {
    const out = { ...t, pos: vec(plus(spin(t.pos.map((v, i) => v - about[i])), about)) };
    if (t.id === START) out.yaw = tidy(((t.yaw + degrees) % 360 + 360) % 360);
    if (t.rot) out.rot = anglesOf(rotationAxes(t.rot).map(spin));
    else if (t.size && quarter) out.size = [t.size[2], t.size[1], t.size[0]];   // zones stay upright and square to the grid
    if (t.motion) out.motion = { ...t.motion, by: vec(spin(t.motion.by)) };
    return out;
  });
}
/* The three angles that rebuild a set of axes: the reverse of rotationAxes(). */
export function anglesOf([x, y, z]) {
  const deg = 180 / Math.PI, lean = clamp(z[0], -1, 1), flat = Math.abs(lean) > 0.99999;
  return vec([flat ? Math.atan2(y[2], y[1]) : Math.atan2(-z[1], z[2]), Math.asin(lean), flat ? 0 : Math.atan2(-y[0], x[0])].map((v) => v * deg));
}
/* A new size. The bottom stays put, so a taller wall does not sink into the floor. */
export const resize = (scene, id, size) => change(scene, [id], (t) => {
  const next = vec(size.map((n) => clamp(n, 0.05, 200))), level = !t.rot || (Math.abs(t.rot[0]) < 0.01 && Math.abs(t.rot[2]) < 0.01);
  return { ...t, size: next, pos: level ? vec([t.pos[0], t.pos[1] + (next[1] - t.size[1]) / 2, t.pos[2]]) : t.pos };
});
export const patch = (scene, ids, fields) => change(scene, ids, (t) => {
  const out = { ...t, ...fields };
  for (const k of Object.keys(fields)) if (fields[k] === undefined) delete out[k];
  return out;
});
export function remove(scene, ids) {
  const set = new Set(ids.filter((id) => id !== FLOOR));
  return { ...scene, objects: scene.objects.filter((o) => !set.has(o.id)), zones: scene.zones.filter((z) => !set.has(z.id)) };
}

/* Adds copies of `things`, giving every one a fresh id and each group a fresh name. */
function insert(scene, { objects = [], zones = [] }, label) {
  if (scene.objects.length + scene.zones.length + objects.length + zones.length > MAX_THINGS) throw new Error(`A level holds ${MAX_THINGS} things. Delete some first.`);
  const used = new Set([START, ...scene.objects.map((o) => o.id), ...scene.zones.map((z) => z.id)]);
  const groupsUsed = new Set([...scene.objects, ...scene.zones].map((t) => t.group).filter(Boolean)), groups = new Map(), ids = [];
  const base = (name) => name.replace(/ \d+$/, '');
  const fresh = (stem, taken, make) => { let n = 1; while (taken.has(make(stem, n))) n++; const v = make(stem, n); taken.add(v); return v; };
  const add = (t, zone) => {
    const stem = base(t.name || label || (zone ? 'Goal' : 'Block')), id = fresh(slug(stem), used, (s, n) => `${s}-${n}`), out = { ...t, id };
    if (t.group) { if (!groups.has(t.group)) groups.set(t.group, fresh(base(t.group), groupsUsed, (s, n) => (n === 1 ? s : `${s} ${n}`))); out.group = groups.get(t.group); }
    if (!zone) out.name = `${stem} ${id.match(/\d+$/)[0]}`;
    ids.push(id); return out;
  };
  return { scene: { ...scene, objects: [...scene.objects, ...objects.map((o) => add(o, false))], zones: [...scene.zones, ...zones.map((z) => add(z, true))] }, ids };
}
export function addPiece(scene, piece, at, degrees = 0) {
  const kind = PIECES[piece], { objects = [], zones = [] } = kind.make(), group = objects.length > 1 ? kind.label : undefined;
  const put = (t) => ({ ...t, ...(group && { group }), pos: vec(plus(t.pos, at)) });
  const out = insert(scene, { objects: objects.map(put), zones: zones.map(put) }, kind.label);
  return degrees ? { scene: turn(out.scene, out.ids, degrees, at), ids: out.ids } : out;
}
export function duplicate(scene, ids, by = [0, 0, 0]) {
  const set = new Set(ids), copy = (list) => list.filter((t) => set.has(t.id) && t.id !== FLOOR).map((t) => ({ ...t, pos: vec(plus(t.pos, by)) }));
  return insert(scene, { objects: copy(scene.objects), zones: copy(scene.zones) });
}
export function group(scene, ids, name = 'Group') {
  const others = new Set([...scene.objects, ...scene.zones].filter((t) => !ids.includes(t.id)).map((t) => t.group));
  let label = name, n = 2; while (others.has(label)) label = `${name} ${n++}`;
  return patch(scene, ids.filter((id) => id !== START), { group: label });
}
export const ungroup = (scene, ids) => patch(scene, ids.filter((id) => id !== START), { group: undefined });

/* How high the ground is, not counting anything built on it. null: there is none. */
export const groundAt = (scene, x, z) => (scene.terrain ? heightAt(readLand(scene.terrain), x, z) : scene.objects.some((o) => o.id === FLOOR) ? 0 : null);

/* Swaps in new land. Whatever stood on the old ground rides up or down with it, so a hill never buries a house. */
export function setLand(scene, land) {
  const next = { ...scene, terrain: packLand(land), bounds: tidy(land.half - 0.6), objects: scene.objects.filter((o) => o.id !== FLOOR) };
  const units = new Map([[START, [START]]]);
  for (const t of [...next.objects, ...next.zones]) { const key = t.group || t.id; if (units.has(key)) units.get(key).push(t.id); else units.set(key, [t.id]); }
  let out = next;
  for (const ids of units.values()) {
    const { min, centre: [x, , z] } = boundsOf(next, ids), was = groundAt(scene, x, z), now = groundAt(next, x, z);
    if (was !== null && Math.abs(now - was) > 0.004 && min[1] <= was + 0.6) out = move(out, ids, [0, now - was, 0]);
  }
  return out;
}

/* Moves things sideways. On sculpted land, anything standing on the ground stays on it. */
export function slide(scene, ids, [x, , z]) {
  const { min, centre } = boundsOf(scene, ids), was = scene.terrain ? groundAt(scene, centre[0], centre[2]) : null;
  const up = was !== null && Math.abs(min[1] - was) < 0.6 ? groundAt(scene, centre[0] + x, centre[2] + z) - was : 0;
  return move(scene, ids, [x, up, z]);
}

/* Lowers things until they rest on whatever is under them. On sculpted land it also lifts things that are buried.
   A lift or other mover sunk in the floor stays put. */
export function drop(scene, ids) {
  const set = new Set(ids), { min, max, centre } = boundsOf(scene, ids);
  const land = scene.terrain ? groundAt(scene, centre[0], centre[2]) : -Infinity;
  if (min[1] < land - 0.01 && !ids.some((id) => find(scene, id)?.motion)) return move(scene, ids, [0, land - min[1], 0]);
  let floor = land <= min[1] ? land : -Infinity;
  for (const o of scene.objects) {
    if (set.has(o.id) || !o.solid) continue;
    const r = reachOf(o), top = o.pos[1] + r[1];
    const under = [0, 2].every((i) => o.pos[i] - r[i] < max[i] - 0.01 && o.pos[i] + r[i] > min[i] + 0.01);
    if (under && top <= min[1] + 0.01) floor = Math.max(floor, top);
  }
  return Number.isFinite(floor) && min[1] - floor > 1e-4 ? move(scene, ids, [0, floor - min[1], 0]) : scene;
}

/* The nearest clear place to put something new, looking outwards from `at`. */
export function clearSpot(scene, piece, at, grid = 0.5) {
  const { objects = [], zones = [] } = PIECES[piece].make(), ghost = { ...emptyScene('', 0), objects: objects.map((o, i) => ({ ...o, id: `${i}` })), zones: zones.map((z, i) => ({ ...z, id: `z${i}` })) };
  const b = boundsOf(ghost, [...ghost.objects, ...ghost.zones].map((t) => t.id)), others = [...scene.objects.filter((o) => o.id !== FLOOR), ...scene.zones, find(scene, START)].map((t) => ({ pos: t.pos, r: reachOf(t), tall: t.size ? 0 : 1.7 }));
  const free = ([x, y, z]) => others.every((o) => [x, y, z].some((c, i) => b.max[i] + c <= o.pos[i] - o.r[i] + 0.01 || b.min[i] + c >= o.pos[i] + (i === 1 && o.tall ? o.tall : o.r[i]) - 0.01));
  const snap = (v) => tidy(Math.round(v / grid) * grid), limit = Math.max(0, scene.bounds - 0.5), pace = Math.max(grid, 1);
  for (let ring = 0; ring < 24; ring++) for (let i = 0; i < Math.max(1, ring * 8); i++) {
    const a = i / Math.max(1, ring * 8) * Math.PI * 2, spot = [snap(clamp(at[0] + Math.sin(a) * ring * pace, -limit, limit)), tidy(at[1]), snap(clamp(at[2] + Math.cos(a) * ring * pace, -limit, limit))];
    if (free(spot)) return spot;
  }
  return [snap(at[0]), tidy(at[1]), snap(at[2])];
}

/* ── Whole levels ──────────────────────────────────────────────────── */
/* A square floor `size` metres wide, or none (0), so that missing a jump means falling. */
export function setFloor(scene, size, color = '#7f9b78') {
  const { terrain, ...bare } = scene, rest = scene.objects.filter((o) => o.id !== FLOOR);
  scene = bare;
  if (!size) { const { plants, ...bald } = scene; return { ...bald, bounds: 100, objects: rest }; }   // plants need ground
  return { ...scene, bounds: tidy(size / 2 - 0.4), objects: [{ id: FLOOR, name: 'Floor', ...box([0, -0.5, 0], [size, 1, size], color) }, ...rest] };
}
export const emptyScene = (name = 'My level', floor = 40) => setFloor({ format: FORMAT, version: 1, name, units: 'm', up: 'Y', bounds: 100, spawn: { pos: [0, 0, 5], yaw: 180 }, objects: [], zones: [] }, floor);

/* What a level designer would want to know before a playtest: [{ kind: 'problem'|'tip', text, ids }]. */
export function review(scene) {
  const out = [], world = createWorld(scene), [x, y, z] = scene.spawn.pos, say = (kind, text, ids = []) => out.push({ kind, text, ids });
  if (world.overlaps(x, z, y + 0.65, y + 1.4, 0.27).length) say('problem', 'The start is inside something, so the player begins stuck.', [START]);
  const ground = world.raycast([x, y + 0.5, z], [0, -1, 0], 60);
  if (!ground) say('problem', 'There is nothing under the start, so the player falls forever.', [START]);
  else if (scene.water && ground.t < 60 && scene.water.level - y > 1.2) say('tip', 'The player starts under water.', [START]);
  else if (ground.t > 2) say('tip', `The player starts ${(ground.t - 0.5).toFixed(1)} m in the air.`, [START]);
  if (!scene.zones.length) say('tip', 'There is no goal yet. Add one so players know what to do.');
  for (const zone of scene.zones) {
    const [w, h, d] = zone.size, room = [-0.35, 0, 0.35].some((a) => [-0.35, 0, 0.35].some((b) => {
      const px = zone.pos[0] + w * a, pz = zone.pos[2] + d * b, foot = zone.pos[1] - h / 2;
      return Math.abs(px) <= scene.bounds && Math.abs(pz) <= scene.bounds && !world.overlaps(px, pz, foot + 0.4, Math.max(foot + 0.41, zone.pos[1] + h / 2 - 0.3), 0.15).length;
    }));
    if (!room) say('problem', `Nobody can reach the goal “${zone.label}”: it is inside something or outside the level.`, [zone.id]);
  }
  const still = world.boxes.filter((b) => !b.motion);
  for (const m of world.movers) {
    const hits = (b, s) => [0, 1, 2].every((i) => m.base[i] + m.motion.by[i] * s - m.reach[i] < b.max[i] - 0.03 && m.base[i] + m.motion.by[i] * s + m.reach[i] > b.min[i] + 0.03);
    const wall = still.find((b) => !hits(b, 0) && Array.from({ length: 24 }, (_, k) => motionAt(m.motion, m.motion.period * k / 46)).some((s) => hits(b, s)));
    if (wall) say('problem', `“${nameOf(scene, m.id)}” moves into “${nameOf(scene, wall.id)}” and could trap the player.`, [m.id, wall.id]);
  }
  const lost = [...scene.objects, ...scene.zones].filter((t) => t.id !== FLOOR && [0, 2].some((i) => Math.abs(t.pos[i]) > scene.bounds + reachOf(t)[i] + 1)).map((t) => t.id);
  if (lost.length) say('tip', `${lost.length === 1 ? 'One thing is' : `${lost.length} things are`} outside the level, where players cannot go.`, lost);
  return out;
}

/* Undo and redo. Changes with the same `key` made quickly, such as typing a number, count as one. */
export function createHistory(scene, limit = 200) {
  let past = [], future = [], now = scene, key = null, at = 0;
  return {
    get now() { return now; }, get canUndo() { return past.length > 0; }, get canRedo() { return future.length > 0; },
    commit(next, tag = null, time = Date.now()) {
      if (next === now) return;
      if (!(tag && tag === key && time - at < 900)) { past.push(now); if (past.length > limit) past.shift(); }
      key = tag; at = time; now = next; future = [];
    },
    /* Renames the level at every step, so undo never brings an old name back. */
    rename(name) { const f = (s) => ({ ...s, name }); past = past.map(f); now = f(now); future = future.map(f); },
    undo() { if (past.length) { future.push(now); now = past.pop(); key = null; } return now; },
    redo() { if (future.length) { past.push(now); now = future.pop(); key = null; } return now; },
  };
}

/* The file students save and share. Opening one checks everything: it may come from anywhere. */
export const toFile = (scene) => JSON.stringify(validateScene(scene), null, 1);
export function fromFile(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file is damaged or is not a level.'); }
  const scene = validateScene(data);
  if (scene.objects.length + scene.zones.length > MAX_THINGS) throw new Error(`That level has more than ${MAX_THINGS} things in it.`);
  return scene;
}
