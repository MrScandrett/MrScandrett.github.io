/* skeleton.mjs: where the trunk, branches and leaf pads of a tree are (pure). One function grows the bonsai, the big garden trees and the
 * printable model. Units: a tree is about 1 high. y = 0 is the soil. */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const hash = (n) => { const s = Math.sin(n * 91.345 + 4.1) * 47453.5453; return s - Math.floor(s); };
/* The trunk of each style, as five places it passes through. */
const LINES = {
  chokkan: [[0, 0, 0], [0.01, 0.25, 0], [0, 0.5, 0], [-0.01, 0.75, 0], [0, 1, 0]],
  moyogi: [[0, 0, 0], [0.16, 0.22, 0.03], [-0.13, 0.48, -0.04], [0.1, 0.74, 0.02], [0, 0.95, 0]],
  shakan: [[0, 0, 0], [0.14, 0.2, 0], [0.3, 0.42, 0.03], [0.42, 0.63, 0], [0.56, 0.82, 0]],
  kengai: [[0, 0, 0], [0.2, 0.26, 0], [0.5, 0.24, 0.03], [0.72, -0.08, 0], [0.88, -0.46, 0.02]],
};
function curve(points, t) {
  const x = clamp(t, 0, 1) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(x)), f = x - i, at = (k) => points[clamp(k, 0, points.length - 1)], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3));
}
/* { trunk: [{ p, r }], branches: [[{ p, r }]], pads: [{ p, size: [x, y, z] }] } */
export function grow({ style = 'moyogi', from = style, bend = 1, girth = 1, pads = 9, seed = 1, spread = 1, flat = 0.42 } = {}) {
  const e = bend * bend * (3 - 2 * bend), line = LINES[style].map((p, i) => mix(LINES[from][i], p, e)), thick = 0.062 * girth, N = 22;
  const wide = (t) => thick * ((1 - t) ** 1.15 * 0.86 + 0.14) * (1 + 0.55 * Math.exp(-t * 16));
  const trunk = Array.from({ length: N + 1 }, (_, i) => ({ p: curve(line, i / N), r: wide(i / N) }));
  const branches = [], out = [], fall = (LINES[style][4][1] < 0 ? e : 0) + (LINES[from][4][1] < 0 ? 1 - e : 0);
  for (let i = 0; i < pads - 1; i++) {
    const t = 0.34 + 0.56 * (i / Math.max(1, pads - 2)), start = curve(line, t), side = i % 3 === 2 ? 2 : i % 2, k = hash(seed * 7 + i);
    // Left, right, then back: branches of a well-made bonsai climb like a spiral stair, longest at the bottom.
    const a = [Math.PI, 0, -Math.PI / 2][side] + (k - 0.5) * 0.9 + (i > 4 ? 0.5 : 0), reach = (0.46 - 0.3 * (t - 0.34) / 0.56) * (0.86 + 0.3 * hash(seed + i * 3)) * spread * (1 - 0.3 * fall);
    const end = [start[0] + Math.cos(a) * reach, start[1] - 0.05 - 0.05 * k + 0.05 * (t > 0.7), start[2] + Math.sin(a) * reach], r0 = wide(t) * 0.52;
    branches.push(Array.from({ length: 7 }, (_, n) => { const f = n / 6; return { p: [start[0] + (end[0] - start[0]) * f, start[1] + (end[1] - start[1]) * f + 0.045 * Math.sin(f * Math.PI) + 0.012 * Math.sin(f * 9 + k * 6), start[2] + (end[2] - start[2]) * f + 0.02 * Math.sin(f * 7 + k * 4)], r: r0 * (1 - 0.72 * f) }; }));
    const size = (0.2 - 0.07 * (t - 0.34) / 0.56) * (0.9 + 0.3 * k) * spread; out.push({ p: [end[0], end[1] + 0.03, end[2]], size: [size * 1.12, size * flat, size * 0.95] });
  }
  const top = curve(line, 1); out.push({ p: [top[0], top[1] + 0.02, top[2]], size: [0.17 * spread, 0.17 * Math.max(flat, 0.55), 0.16 * spread] });
  return { trunk, branches, pads: out };
}
/* Places for `count` leaves on a pad: an even spiral over a dome, denser on top. Each is { p, n } with n pointing out. */
export function leaves(pad, count, seed = 1) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - 1.45 * (i + 0.5) / count, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963 + seed, k = 0.78 + 0.27 * hash(i * 3.3 + seed * 17);
    return { p: [pad.p[0] + Math.cos(a) * r * pad.size[0] * k, pad.p[1] + y * pad.size[1] * k, pad.p[2] + Math.sin(a) * r * pad.size[2] * k], n: [Math.cos(a) * r, y + 0.35, Math.sin(a) * r], rand: hash(i * 1.7 + seed * 5.1) };
  });
}
