/**
 * PCB Maker Studio: the outer shell (pure: no DOM, no Three.js, testable in Node).
 *
 * A shell part is a 3D model from another tool (STL, OBJ, 3MF) placed around the board: a base, a lid, a knob. The project keeps
 * only where each part sits (`project.shells`) and the id of its model. The models themselves are Workbench assets (welded
 * corners and triangles, id = hash of the shape), kept beside the project and written into a saved file as `models`.
 *
 * Board space, in millimeters: X right and Y down as on the drawing, Z up, with 0 at the underside of the board.
 */
import { readMesh, UNIT_MM } from '../mesh-import.mjs';
import { decodeAssets, encodeAssets, makeAsset } from '../workbench/assets.mjs';
import { FOOTPRINTS, getComponentBounds, parseProject, serializeProject } from './pcb-maker-engine.js';

export const MAX_SHELL_PARTS = 4;
export const MAX_SHELL_FILE_MB = 60;
export const BOARD_THICKNESS = 1.6;
export const SHELL_UNITS = ['mm', 'cm', 'in', 'm'];

/** How far each part stands off the board, in mm. Rounded up from typical datasheets, so a clear result has a little to spare. */
export const PART_HEIGHTS = {
  r_0603: .6, c_0603: 1, led_0603: 1.1, r_1206: .8, c_1206: 1.8, led_1206: 1.6, c_disc: 9,
  hdr_1x2: 8.5, hdr_1x3: 8.5, hdr_1x5: 8.5, hdr_1x6: 8.5, hdr_1x8: 8.5,
  esp32_wroom: 3.3, mcu_pico: 6.4, dip8: 3.8, soic8: 1.75, usbc: 3.3, ams1117: 1.8, jst_ph2: 6, screw_2p: 10, r_0805: 0.7,
  r_axial: 2.8, c_0805: 1.3, c_elec: 8.5, led_0805: 1.2, led_5mm: 8.7, sw_tact: 5.2, hdr_1x4: 8.5, piezo: 8.5, pot_9mm: 15, mount_m3: 0,
};

/** Tallest part above the board, for sizing a case. */
export function tallestPart(project) {
  return Math.max(0, ...(project.components || []).filter((c) => c.side !== 'B').map((c) => PART_HEIGHTS[c.type] || 0));
}

/* ── Import ── */

/**
 * One STL often holds a base and a lid laid side by side for the printer. Pieces that share no corner and don't overlap from above
 * are separate parts; anything inside another piece's outline (a peg, raised lettering) stays with it.
 */
export function splitBodies(asset) {
  const { vertices: v, triangles: t } = asset;
  const root = Int32Array.from({ length: v.length / 3 }, (_, i) => i);
  const find = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
  for (let i = 0; i < t.length; i += 3) {
    root[find(t[i + 1])] = find(t[i]);
    root[find(t[i + 2])] = find(t[i]);
  }
  const bodies = new Map();
  for (let i = 0; i < v.length / 3; i++) {
    const r = find(i);
    const b = bodies.get(r) || { roots: [r], x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    b.x0 = Math.min(b.x0, v[i * 3]); b.x1 = Math.max(b.x1, v[i * 3]);
    b.y0 = Math.min(b.y0, v[i * 3 + 1]); b.y1 = Math.max(b.y1, v[i * 3 + 1]);
    bodies.set(r, b);
  }
  if (bodies.size > 2000) return null; // a scan in crumbs, not a case
  let groups = [...bodies.values()];
  for (let merged = true; merged;) {
    merged = false;
    const next = [];
    for (const g of groups) {
      const hit = next.find((o) => g.x0 <= o.x1 && o.x0 <= g.x1 && g.y0 <= o.y1 && o.y0 <= g.y1);
      if (!hit) { next.push(g); continue; }
      hit.roots.push(...g.roots);
      hit.x0 = Math.min(hit.x0, g.x0); hit.x1 = Math.max(hit.x1, g.x1);
      hit.y0 = Math.min(hit.y0, g.y0); hit.y1 = Math.max(hit.y1, g.y1);
      merged = true;
    }
    groups = next;
  }
  if (groups.length < 2 || groups.length > MAX_SHELL_PARTS) return null;
  const owner = new Map();
  groups.forEach((g, k) => g.roots.forEach((r) => owner.set(r, k)));
  const soups = groups.map(() => []);
  for (let i = 0; i < t.length; i += 3) {
    const soup = soups[owner.get(find(t[i]))];
    for (let k = 0; k < 3; k++) soup.push(v[t[i + k] * 3], v[t[i + k] * 3 + 1], v[t[i + k] * 3 + 2]);
  }
  return soups.map((s) => Float32Array.from(s));
}

/** A dropped or chosen file → { models: [asset], unit, certain, note }. Throws a sentence a student can act on. */
export async function importShell(bytes, filename = 'shell.stl') {
  if ((bytes.byteLength ?? bytes.length) > MAX_SHELL_FILE_MB * 1e6) throw new Error(`That file is over ${MAX_SHELL_FILE_MB} MB. Simplify the model first.`);
  const mesh = await readMesh(bytes, filename);
  const base = String(filename).replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '') || 'Shell';
  const whole = makeAsset(mesh.positions, { name: base, source: filename, simplify: true });
  const bodies = splitBodies(whole);
  const models = bodies
    ? bodies.map((soup, i) => makeAsset(soup, { name: `${base} ${i + 1}`, source: filename, simplify: true }))
    : [whole];
  const unit = SHELL_UNITS.includes(mesh.units.unit) ? mesh.units.unit : 'mm';
  return { models, unit, certain: mesh.units.certain, note: mesh.units.reason || '', simplified: Boolean(whole.simplifiedFrom) };
}

/* ── Placement ── */

const turn = (deg) => (((Math.round((Number(deg) || 0) / 90) * 90) % 360) + 360) % 360;

/** The model's corners in mm after its turns, centered left to right and front to back, with its lowest point at 0. */
function standing(asset, part) {
  const k = UNIT_MM[part.unit] ?? 1;
  const v = asset.vertices;
  const out = new Float32Array(v.length);
  const steps = [[1, 2, turn(part.rx)], [2, 0, turn(part.ry)], [0, 1, turn(part.rz)]].filter((s) => s[2]);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const p = [0, 0, 0];
  for (let i = 0; i < v.length; i += 3) {
    p[0] = v[i] * k; p[1] = v[i + 1] * k; p[2] = v[i + 2] * k;
    for (const [a, b, deg] of steps) {
      const pa = p[a], pb = p[b];
      if (deg === 90) { p[a] = -pb; p[b] = pa; } else if (deg === 180) { p[a] = -pa; p[b] = -pb; } else { p[a] = pb; p[b] = -pa; }
    }
    for (let a = 0; a < 3; a++) { out[i + a] = p[a]; if (p[a] < lo[a]) lo[a] = p[a]; if (p[a] > hi[a]) hi[a] = p[a]; }
  }
  const cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2;
  for (let i = 0; i < out.length; i += 3) { out[i] -= cx; out[i + 1] -= cy; out[i + 2] -= lo[2]; }
  return { vertices: out, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}

/** Where a part's corners are in board space, and the box around them. */
export function placeShell(asset, part, board) {
  const { vertices, size } = standing(asset, part);
  const x = board.width / 2 + part.x, y = board.height / 2 + part.y;
  for (let i = 0; i < vertices.length; i += 3) {
    vertices[i] += x;
    vertices[i + 1] = y - vertices[i + 1]; // models have Y up the page, the drawing has it down
    vertices[i + 2] += part.z;
  }
  return {
    vertices, size,
    min: [x - size[0] / 2, y - size[1] / 2, part.z],
    max: [x + size[0] / 2, y + size[1] / 2, part.z + size[2]],
  };
}

/** Adds imported models to the project. The first sits 4 mm below the board, the next on top of what is already there. */
export function addShells(project, imported, models) {
  project.shells = project.shells || [];
  const room = MAX_SHELL_PARTS - project.shells.length;
  if (imported.models.length > room) {
    throw new Error(`A board can have ${MAX_SHELL_PARTS} shell parts. Remove one to add another.`);
  }
  const added = [];
  for (const asset of imported.models) {
    const tops = project.shells.filter((s) => models.has(s.asset)).map((s) => placeShell(models.get(s.asset), s, project.board).max[2]);
    let i = 1;
    while (project.shells.some((s) => s.id === `e${i}`)) i++;
    const part = {
      id: `e${i}`, asset: asset.id, name: asset.name, unit: imported.unit,
      x: 0, y: 0, z: Math.round((tops.length ? Math.max(...tops) : -4) * 100) / 100, rx: 0, ry: 0, rz: 0, solid: 35, hidden: false,
    };
    models.set(asset.id, asset);
    project.shells.push(part);
    added.push(part);
  }
  return added;
}

/* ── Fit check ── */

/** Does a triangle touch a box? (Separating axes: 3 box faces, the triangle's face, 9 edge pairs.) */
export function triangleHitsBox(a, b, c, min, max) {
  const mid = [0, 1, 2].map((i) => (min[i] + max[i]) / 2);
  const half = [0, 1, 2].map((i) => (max[i] - min[i]) / 2);
  const p = [a, b, c].map((q) => [q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]]);
  for (let i = 0; i < 3; i++) {
    if (Math.min(p[0][i], p[1][i], p[2][i]) > half[i] || Math.max(p[0][i], p[1][i], p[2][i]) < -half[i]) return false;
  }
  const e = [0, 1, 2].map((i) => { const q = p[(i + 1) % 3]; return [q[0] - p[i][0], q[1] - p[i][1], q[2] - p[i][2]]; });
  const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const axes = [cross(e[0], e[1])];
  for (const edge of e) axes.push([0, -edge[2], edge[1]], [edge[2], 0, -edge[0]], [-edge[1], edge[0], 0]);
  for (const n of axes) {
    const d = p.map((q) => q[0] * n[0] + q[1] * n[1] + q[2] * n[2]);
    const r = half[0] * Math.abs(n[0]) + half[1] * Math.abs(n[1]) + half[2] * Math.abs(n[2]);
    if (Math.min(...d) > r || Math.max(...d) < -r) return false;
  }
  return true;
}

/** Is a point buried in the model's material? Counts the surfaces straight above it. */
function buried(point, v, t) {
  const x = point[0] + 0.0137, y = point[1] + 0.0071; // off any grid line, so the ray misses edges
  let above = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const d = (v[b + 1] - v[c + 1]) * (v[a] - v[c]) + (v[c] - v[b]) * (v[a + 1] - v[c + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((v[b + 1] - v[c + 1]) * (x - v[c]) + (v[c] - v[b]) * (y - v[c + 1])) / d;
    const w = ((v[c + 1] - v[a + 1]) * (x - v[c]) + (v[a] - v[c]) * (y - v[c + 1])) / d;
    if (u < 0 || w < 0 || u + w > 1) continue;
    if (u * v[a + 2] + w * v[b + 2] + (1 - u - w) * v[c + 2] > point[2]) above++;
  }
  return above % 2 === 1;
}

/**
 * What the shell runs into. The board and each part on it are treated as plain boxes, so this is a first check, not a promise.
 * Returns { hits: [{ shell, what, board }], outside, size, missing }.
 */
export function checkFit(project, models) {
  const { width, height } = project.board;
  const skin = 0.05; // resting against something is not running into it
  const things = [{ what: 'the board', board: true, min: [skin, skin, skin], max: [width - skin, height - skin, BOARD_THICKNESS - skin] }];
  for (const c of project.components || []) {
    const tall = PART_HEIGHTS[c.type] ?? 2;
    if (!tall || !FOOTPRINTS[c.type]) continue;
    const b = getComponentBounds(c);
    const z = c.side === 'B' ? [-tall, 0] : [BOARD_THICKNESS, BOARD_THICKNESS + tall];
    things.push({ what: c.ref, board: false, min: [b.minX + skin, b.minY + skin, z[0] + skin], max: [b.maxX - skin, b.maxY - skin, z[1] - skin] });
  }
  const hits = [];
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let missing = 0, shown = 0;
  for (const part of project.shells || []) {
    if (part.hidden) continue;
    const asset = models.get(part.asset);
    if (!asset) { missing++; continue; }
    shown++;
    const placed = placeShell(asset, part, project.board);
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], placed.min[i]); max[i] = Math.max(max[i], placed.max[i]); }
    const v = placed.vertices, t = asset.triangles;
    const near = things.filter((o) => [0, 1, 2].every((i) => o.min[i] < placed.max[i] && o.max[i] > placed.min[i]));
    const found = new Set();
    for (let i = 0; i < t.length && found.size < near.length; i += 3) {
      const q = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3].map((k) => [v[k], v[k + 1], v[k + 2]]);
      for (const o of near) if (!found.has(o) && triangleHitsBox(q[0], q[1], q[2], o.min, o.max)) found.add(o);
    }
    for (const o of near) {
      if (found.has(o) || buried([0, 1, 2].map((i) => (o.min[i] + o.max[i]) / 2), v, t)) hits.push({ shell: part.name, what: o.what, board: o.board });
    }
  }
  const outside = shown > 0 && (min[0] > 0 || min[1] > 0 || max[0] < width || max[1] < height);
  return { hits, outside, missing, size: shown ? [0, 1, 2].map((i) => Math.round((max[i] - min[i]) * 10) / 10) : null };
}

/* ── Saved files ── */

const encoded = new Map(); // a model never changes under its id, and turning one into text is the slow part

/** The project as a file: the drawing, plus every model it uses. */
export function projectFile(project, models) {
  const ids = [...new Set((project.shells || []).map((s) => s.asset))].filter((id) => models.has(id));
  if (!ids.length) return serializeProject(project);
  for (const id of ids) if (!encoded.has(id)) encoded.set(id, encodeAssets(models, [id])[id]);
  return JSON.stringify({ ...project, models: Object.fromEntries(ids.map((id) => [id, encoded.get(id)])) }, null, 2);
}

/** Reads what projectFile() wrote. Adds the file's models to `models`. */
export function openProjectFile(json, models) {
  const project = parseProject(json);
  for (const [id, asset] of decodeAssets(JSON.parse(json).models)) {
    if (asset.kind !== 'outline') models.set(id, asset);
  }
  return project;
}
