/* pottery.mjs: a tea bowl, how it breaks and where the gold goes (pure). The same formulas run in the bowl's shader
 * (stations/kintsugi.mjs), so a crack found here is the crack you see. Units: the bowl is about 1 wide. */
const TAU = Math.PI * 2;
/* Half the bowl cut down the middle, from the centre of the foot up to the rim: [radius, height] at v from 0 to 1. */
const PROFILE = [[0, 0.05], [0.16, 0.05], [0.22, 0.06], [0.33, 0.12], [0.42, 0.22], [0.47, 0.34], [0.485, 0.46], [0.49, 0.58]];
export function profile(v) {
  const x = Math.min(1, Math.max(0, v)) * (PROFILE.length - 1), i = Math.min(PROFILE.length - 2, Math.floor(x)), t = x - i, at = (k) => PROFILE[Math.min(PROFILE.length - 1, Math.max(0, k))];
  return [0, 1].map((k) => { const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]]; return Math.max(0, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); });
}
export const onBowl = (u, v) => { const [r, y] = profile(v); return [Math.cos(u * TAU) * r, y, Math.sin(u * TAU) * r]; };

export const PIECES = 7;
/* Where the cracks start from. Six pieces round the wall and one under the middle, each nudged so no two breaks match. */
export function shatter(seed = Math.random()) {
  let s = Math.floor(seed * 2147483646) + 1; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const at = r(), wall = Array.from({ length: PIECES - 1 }, (_, i) => onBowl(at + (i + (r() - 0.5) * 0.62) / (PIECES - 1), (i % 2 ? 0.78 : 0.56) + (r() - 0.5) * 0.28));
  return [onBowl(r(), 0.12 + r() * 0.1), ...wall];
}
/* Real cracks wander, so places are bent a little before the nearest start is found. */
export const warp = ([x, y, z]) => [x + 0.022 * Math.sin(y * 17 + z * 9) + 0.01 * Math.sin(y * 41 + 2), y + 0.022 * Math.sin(z * 15 + x * 11) + 0.01 * Math.sin(x * 37 + 1), z + 0.022 * Math.sin(x * 16 + y * 8) + 0.01 * Math.sin(y * 43 + 4)];
/* The piece a place belongs to, and how far it is from the nearest crack. */
export function pieceAt(p, starts) {
  const w = warp(p); let near = 9, next = 9, piece = 0;
  starts.forEach((c, i) => { const d = Math.hypot(w[0] - c[0], w[1] - c[1], w[2] - c[2]); if (d < near) { next = near; near = d; piece = i; } else if (d < next) next = d; });
  return { piece, crack: next - near };
}
export const SEAM = 0.016;
/* Dots along every crack, as [u, v], for working out how much of the gold is on. */
export function seams(starts) {
  const out = [];
  for (let j = 2; j <= 44; j++) { const v = j / 44, n = Math.max(6, Math.round(profile(v)[0] * 260)); for (let i = 0; i < n; i++) if (pieceAt(onBowl(i / n, v), starts).crack < SEAM) out.push([i / n, v]); }
  return out;
}
