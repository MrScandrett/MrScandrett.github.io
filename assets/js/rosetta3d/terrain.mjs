/* rosetta3d/terrain.mjs: land you can sculpt (pure: no DOM or Three.js).
 *
 * In a scene file:
 *   terrain: { cells: 128, cell: 0.75, heights: '<base64>', paint: '<base64>' }
 *     A square grid centred on x = z = 0 with (cells + 1)² corners, row by row from -Z to +Z, each row from -X to +X.
 *     heights: signed 16-bit little-endian centimetres. paint: one byte per corner, an index into GROUNDS.
 *   water:  { level }                       metres; everything below it is under water
 *   plants: [{ kind: 'pine', at: [x, z, size, x, z, size, …] }]      they always stand on the ground
 *
 * Each square is two triangles split from its -X+Z corner to its +X-Z corner. The drawing, the collision and any engine
 * exporter must split it the same way, or feet sink into slopes.
 * Edits return new data and never change what they were given (undo keeps the old ones).
 */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (k) => k * k * (3 - 2 * k);
export const CELL = 0.75;
export const LOWEST = -8, HIGHEST = 30;
export const SIZES = [64, 96, 128];   // cells: 48, 72 and 96 m

export const GROUNDS = [
  { id: 'grass', label: 'Grass', color: '#6f9a58' }, { id: 'meadow', label: 'Dry grass', color: '#a9a35c' }, { id: 'dirt', label: 'Dirt path', color: '#8d6b4a' },
  { id: 'sand', label: 'Sand', color: '#d9c48f' }, { id: 'rock', label: 'Rock', color: '#83817d' }, { id: 'snow', label: 'Snow', color: '#eef2f5' },
];
const G = Object.fromEntries(GROUNDS.map((g, i) => [g.id, i]));

/* `trunk`: half-width and height, in metres at size 1, of the part that blocks the way. `gap`: how far apart they grow. */
export const PLANTS = {
  pine: { label: 'Pine', icon: '🌲', trunk: [0.18, 3], gap: 2.4 }, oak: { label: 'Oak', icon: '🌳', trunk: [0.24, 3], gap: 3.2 },
  bush: { label: 'Bush', icon: '🌿', gap: 1.3 }, boulder: { label: 'Boulder', icon: '🪨', trunk: [0.5, 0.75], gap: 1.8 },
  grass: { label: 'Tall grass', icon: '🌾', gap: 0.45 }, flower: { label: 'Flowers', icon: '🌼', gap: 0.55 },
};
export const MAX_SOLID_PLANTS = 600, MAX_SOFT_PLANTS = 4000;

/* ── Reading and writing ───────────────────────────────────────────── */
const toText = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const toBytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const known = new WeakMap();

export function packLand({ cells, heights, paint }) {
  const cm = Int16Array.from(heights, (h) => Math.round(clamp(h, LOWEST, HIGHEST) * 100));
  const terrain = { cells, cell: CELL, heights: toText(new Uint8Array(cm.buffer)), paint: toText(paint) };
  known.set(terrain, makeLand(cells, CELL, cm, paint));
  return terrain;
}
function makeLand(cells, cell, cm, paint) {
  const heights = Float32Array.from(cm, (v) => v / 100);
  let low = Infinity, high = -Infinity;
  for (const h of heights) { if (h < low) low = h; if (h > high) high = h; }
  return { cells, cell, row: cells + 1, half: cells * cell / 2, heights, paint, low, high };
}
export function readLand(terrain) {
  let land = known.get(terrain);
  if (!land) known.set(terrain, land = makeLand(terrain.cells, terrain.cell, new Int16Array(toBytes(terrain.heights).buffer), toBytes(terrain.paint)));
  return land;
}
/* Clean copies for scene.mjs, or an Error a student can act on. */
export function checkTerrain(t) {
  const bad = () => new Error('The land in this level is damaged.');
  if (!Number.isInteger(t?.cells) || t.cells < 8 || t.cells > 256 || !(t.cell >= 0.25 && t.cell <= 4) || typeof t.heights !== 'string' || typeof t.paint !== 'string') throw bad();
  const n = (t.cells + 1) ** 2;
  let heights, paint;
  try { heights = toBytes(t.heights); paint = toBytes(t.paint); } catch { throw bad(); }
  if (heights.length !== n * 2 || paint.length !== n || paint.some((p) => p >= GROUNDS.length)) throw bad();
  if (new Int16Array(heights.buffer).some((h) => h < LOWEST * 100 || h > HIGHEST * 100)) throw bad();
  return { cells: t.cells, cell: t.cell, heights: t.heights, paint: t.paint };
}
export function checkPlants(list) {
  if (!Array.isArray(list)) throw new Error('The plants in this level are damaged.');
  const out = [];
  let solid = 0, soft = 0;
  for (const p of list) {
    if (!Object.hasOwn(PLANTS, p?.kind) || out.some((o) => o.kind === p.kind)) continue;
    if (!Array.isArray(p.at) || p.at.length % 3 || !p.at.every(Number.isFinite)) throw new Error('The plants in this level are damaged.');
    if (PLANTS[p.kind].trunk) solid += p.at.length / 3; else soft += p.at.length / 3;
    if (p.at.length) out.push({ kind: p.kind, at: p.at.map((v, i) => (i % 3 === 2 ? clamp(v, 0.3, 3) : clamp(v, -500, 500))) });
  }
  if (solid > MAX_SOLID_PLANTS || soft > MAX_SOFT_PLANTS) throw new Error('This level has too many plants.');
  return out;
}

/* ── Measuring ─────────────────────────────────────────────────────── */
export function heightAt(land, x, z) {
  const { cells, cell, row, half, heights: h } = land;
  const u = clamp((x + half) / cell, 0, cells), v = clamp((z + half) / cell, 0, cells), i = Math.min(cells - 1, Math.floor(u)), j = Math.min(cells - 1, Math.floor(v));
  const fx = u - i, fz = v - j, k = j * row + i, a = h[k], b = h[k + 1], c = h[k + row], d = h[k + row + 1];
  return fx + fz <= 1 ? a + fx * (b - a) + fz * (c - a) : d + (1 - fx) * (c - d) + (1 - fz) * (b - d);
}
export function normalAt(land, x, z) {
  const { cells, cell, row, half, heights: h } = land;
  const u = clamp((x + half) / cell, 0, cells), v = clamp((z + half) / cell, 0, cells), i = Math.min(cells - 1, Math.floor(u)), j = Math.min(cells - 1, Math.floor(v));
  const k = j * row + i, near = u - i + v - j <= 1;
  const gx = (near ? h[k + 1] - h[k] : h[k + row + 1] - h[k + row]) / cell, gz = (near ? h[k + row] - h[k] : h[k + row + 1] - h[k + 1]) / cell, l = Math.hypot(gx, 1, gz);
  return [-gx / l, 1 / l, -gz / l];
}
const inside = (land, x, z) => Math.abs(x) <= land.half && Math.abs(z) <= land.half;

/* The first point where a ray meets the land from above: { t, normal } or null. */
export function rayLand(land, from, dir, maxT) {
  const [ox, oy, oz] = from, [dx, dy, dz] = dir;
  if (Math.abs(dx) < 1e-9 && Math.abs(dz) < 1e-9) {
    if (dy >= 0 || !inside(land, ox, oz)) return null;
    const t = (oy - heightAt(land, ox, oz)) / -dy;
    return t >= 0 && t <= maxT ? { t, normal: normalAt(land, ox, oz) } : null;
  }
  // Keep only the stretch that is over the land and no higher than its peak, then walk the squares under it.
  let t0 = 0, t1 = maxT;
  for (const [o, d, lo, hi] of [[ox, dx, -land.half, land.half], [oz, dz, -land.half, land.half], [oy, dy, land.low - 1e-3, land.high + 1e-3]]) {
    if (Math.abs(d) < 1e-12) { if (o < lo || o > hi) return null; continue; }
    const a = (lo - o) / d, b = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  if (t0 > t1) return null;
  const { cell, cells, half, row, heights: h } = land;
  const square = (v) => clamp(Math.floor((v + half) / cell), 0, cells - 1);
  let i = square(ox + dx * (t0 + 1e-7)), j = square(oz + dz * (t0 + 1e-7));
  const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
  for (let guard = 0; guard < cells * 2 + 4; guard++) {
    const k = j * row + i, x = i * cell - half, z = j * cell - half;
    let best = null;
    for (const near of [true, false]) {
      // Height as a plane: y = p + gx (X - x) + gz (Z - z).
      const gx = (near ? h[k + 1] - h[k] : h[k + row + 1] - h[k + row]) / cell, gz = (near ? h[k + row] - h[k] : h[k + row + 1] - h[k + 1]) / cell;
      const p = near ? h[k] : h[k + row + 1] - (gx + gz) * cell, fall = dy - gx * dx - gz * dz;
      if (fall >= -1e-12) continue;   // facing away: seen from below
      const t = (p + gx * (ox - x) + gz * (oz - z) - oy) / fall;
      if (t < -1e-6 || t > maxT || (best && t >= best.t)) continue;
      const fx = (ox + dx * t - x) / cell, fz = (oz + dz * t - z) / cell, e = 1e-5;
      if (fx < -e || fz < -e || fx > 1 + e || fz > 1 + e || (near ? fx + fz > 1 + e : fx + fz < 1 - e)) continue;
      const l = Math.hypot(gx, 1, gz); best = { t: Math.max(0, t), normal: [-gx / l, 1 / l, -gz / l] };
    }
    if (best) return best;
    const ti = Math.abs(dx) < 1e-12 ? Infinity : (x + (si > 0 ? cell : 0) - ox) / dx, tj = Math.abs(dz) < 1e-12 ? Infinity : (z + (sj > 0 ? cell : 0) - oz) / dz;
    if (Math.min(ti, tj) > t1) return null;
    if (ti < tj) i += si; else j += sj;
    if (i < 0 || j < 0 || i >= cells || j >= cells) return null;
  }
  return null;
}

/* The point of a triangle nearest to p (Ericson, Real-Time Collision Detection, 5.1.5). */
function nearest(p, a, b, c) {
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], at = (u, v, k) => [u[0] + v[0] * k, u[1] + v[1] * k, u[2] + v[2] * k];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return at(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6));
  const s = 1 / (va + vb + vc);
  return at(at(a, ab, vb * s), ac, vc * s);
}
/* How far a capsule (segment y0–y1 at x, z) is inside the land: { normal, depth } or null. */
export function touchLand(land, x, z, y0, y1, r) {
  if (!inside(land, x, z) || y0 - r > land.high) return null;
  const ground = heightAt(land, x, z);
  if (y0 <= ground) { const normal = normalAt(land, x, z); return { normal, depth: (ground - y0) * normal[1] + r }; }
  const { cell, cells, half, row, heights: h } = land, square = (v) => clamp(Math.floor((v + half) / cell), 0, cells - 1);
  let best = null;
  for (let j = square(z - r); j <= square(z + r); j++) for (let i = square(x - r); i <= square(x + r); i++) {
    const k = j * row + i;
    if (Math.max(h[k], h[k + 1], h[k + row], h[k + row + 1]) < y0 - r) continue;
    const at = (di, dj) => [(i + di) * cell - half, h[k + dj * row + di], (j + dj) * cell - half], b = at(1, 0), c = at(0, 1);
    for (const tip of [at(0, 0), at(1, 1)]) {
      let p = [x, y0, z], q = nearest(p, tip, b, c);
      for (let n = 0; n < 3; n++) { p = [x, clamp(q[1], y0, y1), z]; q = nearest(p, tip, b, c); }
      const off = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], d = Math.hypot(...off);
      if (d < r && d > 1e-6 && (!best || r - d > best.depth)) best = { normal: off.map((v) => v / d), depth: r - d };
    }
  }
  return best;
}

/* ── Sculpting ─────────────────────────────────────────────────────── */
/* Edited land has no `low` and `high` until packLand() and readLand() have been over it, so do not aim rays at it. */
/* One touch of a brush. `amount` is metres for raise, lower and rough, and 0–1 of the way there for smooth and flatten. */
export function sculpt(land, tool, { x, z, radius, amount, target = 0, noise = null }) {
  const { cells, cell, row, half } = land, heights = Float32Array.from(land.heights), from = land.heights;
  const lo = (v) => Math.max(0, Math.ceil((v - radius + half) / cell)), hi = (v) => Math.min(cells, Math.floor((v + radius + half) / cell));
  for (let j = lo(z); j <= hi(z); j++) for (let i = lo(x); i <= hi(x); i++) {
    const px = i * cell - half, pz = j * cell - half, d = Math.hypot(px - x, pz - z) / radius;
    if (d >= 1) continue;
    const k = j * row + i, w = smooth(1 - d);
    let next = from[k];
    if (tool === 'raise') next += amount * w; else if (tool === 'lower') next -= amount * w;
    else if (tool === 'flatten') next += (target - next) * Math.min(1, amount * Math.min(1, w * 2));
    else if (tool === 'rough') next += (noise(px * 0.9 + 31, pz * 0.9 + 17, 3) - 0.5) * 2 * amount * w;
    else if (tool === 'smooth') {
      let sum = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a <= cells && b <= cells) { sum += from[b * row + a]; n++; } }
      next += (sum / n - next) * Math.min(1, amount * w);
    }
    heights[k] = clamp(next, LOWEST, HIGHEST);
  }
  return { ...land, heights };
}
export function paintLand(land, ground, { x, z, radius }) {
  const { cells, cell, row, half } = land, paint = Uint8Array.from(land.paint), id = G[ground];
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) if (Math.hypot(i * cell - half - x, j * cell - half - z) < radius) paint[j * row + i] = id;
  return { ...land, paint };
}
const slopeAt = (land, i, j) => {
  const { cells, cell, row, heights: h } = land, at = (a, b) => h[clamp(b, 0, cells) * row + clamp(a, 0, cells)];
  return Math.atan(Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * cell)) * 180 / Math.PI;
};
/* What nature does: rock where it is too steep for soil, sand by the water, snow on the tops. Paths are left alone. */
export function autoPaint(land, water = null, noise = null) {
  const { cells, cell, row, half } = land, paint = Uint8Array.from(land.paint);
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
    const k = j * row + i, h = land.heights[k], wobble = noise ? noise((i * cell - half) * 0.12 + 9, (j * cell - half) * 0.12 + 4, 3) - 0.5 : 0;
    if (paint[k] === G.dirt) continue;
    paint[k] = water !== null && h < water + 0.5 + wobble * 0.6 ? G.sand : slopeAt(land, i, j) > 36 + wobble * 10 ? G.rock : h > 15 + wobble * 5 ? G.snow : wobble > 0.1 ? G.meadow : G.grass;
  }
  return { ...land, paint };
}

/* Whole landscapes. `noise(x, y, octaves)` returns 0–1; pass SimKit.noise.fbm. */
export const SHAPES = { flat: 'Flat', hills: 'Rolling hills', valley: 'River valley', island: 'Island', mountains: 'Mountains' };
export function makeShape(kind, { cells = 96, seed = 1, noise }) {
  const row = cells + 1, half = cells * CELL / 2, heights = new Float32Array(row * row), ox = seed * 17.3, oz = seed * 9.1;
  const shape = (x, z) => {
    const n = (s, o = 4) => noise(x * s + ox, z * s + oz, o), r = Math.hypot(x, z) / half;
    let h = 0;
    if (kind === 'hills') h = (n(0.045) - 0.45) * 9;
    else if (kind === 'valley') { const bend = Math.abs(x - Math.sin(z * 0.07 + seed) * half * 0.22) / half; h = smooth(clamp((bend - 0.07) / 0.55, 0, 1)) * 10 - 1.8 + (n(0.06) - 0.5) * 3 * clamp(bend * 3, 0, 1); }
    else if (kind === 'island') h = smooth(clamp((0.86 - r) / 0.6, 0, 1)) * 7 - 2.5 + (n(0.06) - 0.5) * 5 * clamp((1 - r) * 2, 0, 1);
    else if (kind === 'mountains') { const ridge = 1 - Math.abs(n(0.03, 5) * 2 - 1); h = ridge ** 3 * 24 * smooth(clamp((r - 0.1) / 0.7, 0, 1)) + (n(0.08) - 0.5) * 1.5; }
    return h;
  };
  // A level clearing around [0, 5], where new levels start.
  const start = clamp(shape(0, 5), 0.6, 6);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) {
    const x = i * CELL - half, z = j * CELL - half, calm = smooth(clamp((11 - Math.hypot(x, z - 5)) / 8, 0, 1));
    heights[j * row + i] = kind === 'flat' ? 0 : clamp(shape(x, z) * (1 - calm) + start * calm, LOWEST, HIGHEST);
  }
  return { cells, cell: CELL, row, half, heights, paint: new Uint8Array(row * row) };
}
export const SHAPE_WATER = { valley: -0.6, island: 0 };

/* ── Plants ────────────────────────────────────────────────────────── */
const countOf = (plants, solid) => plants.reduce((n, p) => n + (!!PLANTS[p.kind].trunk === solid ? p.at.length / 3 : 0), 0);
/* Scatters plants under the brush: never crowded, never in the water or on cliffs. `ok(x, z)` can rule out more places. */
export function growPlants(plants, kind, { x, z, radius, tries, land = null, water = null, limit = Infinity, random = Math.random, ok = null }) {
  const { gap, trunk } = PLANTS[kind], room = (trunk ? MAX_SOLID_PLANTS : MAX_SOFT_PLANTS) - countOf(plants, !!trunk), added = [];
  const near = plants.flatMap((p) => { const g = PLANTS[p.kind].trunk && trunk ? Math.max(gap, PLANTS[p.kind].gap) * 0.75 : p.kind === kind ? gap : 0, out = []; if (g) for (let i = 0; i < p.at.length; i += 3) if (Math.abs(p.at[i] - x) < radius + g && Math.abs(p.at[i + 1] - z) < radius + g) out.push([p.at[i], p.at[i + 1], g]); return out; });
  for (let t = 0; t < tries && added.length / 3 < room; t++) {
    const a = random() * Math.PI * 2, d = Math.sqrt(random()) * radius, px = Math.round((x + Math.cos(a) * d) * 100) / 100, pz = Math.round((z + Math.sin(a) * d) * 100) / 100, size = Math.round((0.75 + random() * 0.6) * 100) / 100;
    if (Math.abs(px) > limit || Math.abs(pz) > limit || near.some(([nx, nz, g]) => Math.hypot(nx - px, nz - pz) < g) || ok?.(px, pz) === false) continue;
    if (land && normalAt(land, px, pz)[1] < 0.78) continue;
    if (water !== null && (land ? heightAt(land, px, pz) : 0) < water + 0.1) continue;
    added.push(px, pz, size); near.push([px, pz, gap]);
  }
  if (!added.length) return plants;
  return plants.some((p) => p.kind === kind) ? plants.map((p) => (p.kind === kind ? { kind, at: [...p.at, ...added] } : p)) : [...plants, { kind, at: added }];
}
export function clearPlants(plants, { x, z, radius }) {
  let changed = false;
  const out = plants.map((p) => {
    const at = [];
    for (let i = 0; i < p.at.length; i += 3) if (Math.hypot(p.at[i] - x, p.at[i + 1] - z) >= radius) at.push(p.at[i], p.at[i + 1], p.at[i + 2]);
    if (at.length === p.at.length) return p;
    changed = true; return { kind: p.kind, at };
  }).filter((p) => p.at.length);
  return changed ? out : plants;
}
/* Trunks and boulders as upright boxes, for the collision world. */
export function trunks(plants, groundAt) {
  return plants.flatMap(({ kind, at }) => {
    const t = PLANTS[kind].trunk, out = [];
    if (t) for (let i = 0; i < at.length; i += 3) {
      const half = t[0] * at[i + 2], tall = t[1] * at[i + 2];
      out.push({ id: `${kind}-${i / 3}`, pos: [at[i], groundAt(at[i], at[i + 1]) + tall / 2 - 0.15, at[i + 1]], size: [half * 2, tall + 0.3, half * 2], rot: [0, 0, 0] });
    }
    return out;
  });
}
