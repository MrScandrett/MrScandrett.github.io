// Pure deterministic noise and PRNG helpers for the Volcano Simulator.
// Matches SimKit.noise (hash, value, fbm) bit-for-bit so Web Workers and Node
// tests produce identical terrain without needing `window`.

export function noiseHash(x, y) {
  const s = Math.sin((x + y * 57) * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function fade(t) {
  return t * t * (3 - 2 * t);
}

export function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const ux = fade(x - ix);
  const uy = fade(y - iy);
  const a = noiseHash(ix, iy);
  const b = noiseHash(ix + 1, iy);
  const c = noiseHash(ix, iy + 1);
  const d = noiseHash(ix + 1, iy + 1);
  const top = a + (b - a) * ux;
  const bottom = c + (d - c) * ux;
  return top + (bottom - top) * uy;
}

export function fbm(x, y, octaves) {
  let v = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    v += a * valueNoise(x * f, y * f);
    a *= 0.5;
    f *= 2;
  }
  return v;
}

/**
 * Deterministic Mulberry32 PRNG for reproducible vegetation and settlement placement.
 */
export function createSeededRandom(seed = 19790824) {
  let s = seed >>> 0;
  return function random() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
