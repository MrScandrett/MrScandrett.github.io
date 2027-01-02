/* sand.mjs: a raked sand court as a grid of heights, in metres (pure). sand-view.mjs lights it.
 * The court's own axes: x from 0 to width, z from 0 to depth. A rake stroke is a list of [x, z] points. */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), TAU = Math.PI * 2;
export const RAKES = { fine: { name: 'Fine', width: 0.5, teeth: 9 }, wide: { name: 'Wide', width: 0.9, teeth: 9 }, broad: { name: 'Broad', width: 1.4, teeth: 11 } };

export function createSand(width, depth, cell = 0.02) {
  const cols = Math.round(width / cell), rows = Math.round(depth / cell), heights = new Float32Array(cols * rows);
  const sand = { width, depth, cell, cols, rows, heights, version: 0 };
  const noise = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s) - 0.5; };
  const grain = new Float32Array(cols * rows); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) grain[j * cols + i] = noise(i, j) * 0.0016;

  sand.smooth = () => { heights.set(grain); sand.version++; };
  /* One straight piece of a stroke. Each grain of sand the rake passes over takes the height of the tooth or gap that crossed it last. */
  sand.drag = (a, b, { width: w, teeth }) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz); if (length < 1e-5) return;
    const ux = dx / length, uz = dz / length, half = w / 2, edge = half + w / teeth * 0.7, gap = w / teeth, deep = Math.min(0.022, gap * 0.2);
    const reach = edge + cell, i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach) / cell)), i1 = Math.min(cols - 1, Math.ceil((Math.max(a[0], b[0]) + reach) / cell)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach) / cell)), j1 = Math.min(rows - 1, Math.ceil((Math.max(a[1], b[1]) + reach) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + 0.5) * cell - a[0], pz = (j + 0.5) * cell - a[1], along = px * ux + pz * uz; if (along < -cell || along > length + cell) continue;
      const side = px * -uz + pz * ux, off = Math.abs(side); if (off > edge) continue;
      const k = j * cols + i;
      if (off <= half) { const wave = Math.cos(side / gap * TAU + (teeth % 2 ? 0 : Math.PI)); heights[k] = -deep * (0.25 + 0.75 * wave) + grain[k]; }
      else { const berm = Math.sin((off - half) / (edge - half) * Math.PI); heights[k] = Math.max(heights[k] * 0.5, deep * 0.7 * berm) + grain[k]; }
    }
    sand.version++;
  };
  sand.stroke = (points, rake) => { for (let n = 1; n < points.length; n++) sand.drag(points[n - 1], points[n], rake); };
  /* A footprint: an oval heel and sole, with the sand pushed up round it. */
  sand.print = (x, z, yaw) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), R = 0.24;
    for (let j = Math.max(0, Math.floor((z - R) / cell)); j <= Math.min(rows - 1, Math.ceil((z + R) / cell)); j++) for (let i = Math.max(0, Math.floor((x - R) / cell)); i <= Math.min(cols - 1, Math.ceil((x + R) / cell)); i++) {
      const px = (i + 0.5) * cell - x, pz = (j + 0.5) * cell - z, u = (px * c - pz * s) / 0.055, v = (px * s + pz * c) / 0.14, d = Math.hypot(u, v); if (d > 1.5) continue;
      const k = j * cols + i; heights[k] = d < 1 ? -0.026 * (1 - d * d * 0.35) : Math.max(heights[k], 0.011 * Math.sin((1.5 - d) * TAU));
    }
    sand.version++;
  };
  sand.smooth();
  return sand;
}

/* ── Guides: where the rake really goes when the hand is at `p` ── */
/* Round the nearest stone, on rings one rake-width apart so neighbouring rings meet. */
export function ringAround(p, stones, width) {
  let best = null;
  for (const s of stones) { const d = Math.hypot(p[0] - s.x, p[1] - s.z); if (!best || d - s.r < best.gap) best = { s, d, gap: d - s.r }; }
  if (!best || best.d < 1e-3) return null;
  const n = Math.max(0, Math.round((best.gap - width / 2 - 0.06) / width)), r = best.s.r + 0.06 + width / 2 + n * width;
  return { x: best.s.x, z: best.s.z, r, angle: Math.atan2(p[1] - best.s.z, p[0] - best.s.x), stone: best.s };
}
export const onRing = (ring, angle) => [ring.x + Math.cos(angle) * ring.r, ring.z + Math.sin(angle) * ring.r];
/* Points along a ring from one angle to another, the short way round. */
export function arc(ring, from, to) {
  const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from)), n = Math.max(1, Math.ceil(Math.abs(turn) * ring.r / 0.05));
  return Array.from({ length: n + 1 }, (_, i) => onRing(ring, from + turn * i / n));
}
/* Fewer points, same line: drops any point closer than `slack` to the line between its neighbours. */
export function thin(points, slack = 0.012) {
  if (points.length < 3) return points.slice();
  const [a, b] = [points[0], points.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let far = 0, at = 0;
  for (let i = 1; i < points.length - 1; i++) { const p = points[i], d = l > 1e-6 ? Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; at = i; } }
  return far <= slack ? [a, b] : [...thin(points.slice(0, at + 1), slack), ...thin(points.slice(at), slack).slice(1)];
}
export const MAX_STROKES = 160;
/* Strokes as whole centimetres, for saving: [rake, x, z, x, z, …]. */
export const packStroke = (rake, points) => [rake, ...thin(points).flatMap((p) => p.map((v) => Math.round(v * 100)))];
export function readStrokes(list, sand) {
  if (!Array.isArray(list)) return [];
  return list.slice(-MAX_STROKES).filter((s) => Array.isArray(s) && RAKES[s[0]] && s.length >= 5 && s.length % 2 === 1 && s.length < 2000 && s.slice(1).every((v) => Number.isFinite(v) && v >= -300 && v <= Math.max(sand.width, sand.depth) * 100 + 300));
}
export const unpackStroke = (s) => { const out = []; for (let i = 1; i < s.length; i += 2) out.push([s[i] / 100, s[i + 1] / 100]); return out; };
/* How much of the court shows rake lines, 0 to 1. */
export function raked(sand) { let n = 0, all = 0; for (let j = 4; j < sand.rows; j += 9) for (let i = 4; i < sand.cols; i += 7) { all++; if (Math.abs(sand.heights[j * sand.cols + i]) > 0.0022) n++; } return n / all; }
/* How Hana leaves the court: straight lanes the whole way, then two rings round each stone. */
export function morning(stones, width, depth) {
  const out = [], w = RAKES.wide.width, n = Math.floor(depth / w), f = RAKES.fine.width;
  for (let i = 0; i <= n; i++) { const z = (i + 0.5) * w; out.push(packStroke('wide', i % 2 ? [[width + 0.5, z], [-0.5, z]] : [[-0.5, z], [width + 0.5, z]])); }
  for (const k of [1, 0]) for (const s of stones) { const r = s.r + 0.06 + f / 2 + k * f; out.push(packStroke('fine', Array.from({ length: 73 }, (_, i) => [s.x + Math.cos(i / 72 * TAU + 0.06) * r, s.z + Math.sin(i / 72 * TAU + 0.06) * r]))); }
  return out;
}
