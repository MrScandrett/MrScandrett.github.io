/**
 * chroma-core.mjs: the maths of a green-screen key, with no DOM.
 *
 * Every image is { data: Uint8ClampedArray RGBA, w, h } (what ImageData holds) and every
 * matte is a Float32Array of alpha, 0 = background (keyed away) … 1 = subject.
 *
 * The pipeline a compositor runs, and the order the Green Screen Workshop runs it in:
 *   keyMatte()    pull a matte from the plate (chroma distance, or colour difference)
 *   refineMatte() garbage matte, clip black/white, choke, feather
 *   despill()     take the screen's colour cast back off the subject
 *   composite()   lay the subject over a new background, with light wrap
 *
 * makePlate() draws a studio shot of a presenter in front of a screen *and* the true alpha
 * it was drawn with, so scoreKey() can say exactly where a key went wrong (holes in the
 * subject, screen left behind, green fringe). The studio settings (distance from the
 * screen, how evenly it's lit, wrinkles, wardrobe, 4:2:0 video) cause the same faults
 * they cause on a real set.
 */

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (a, b, x) => {
  if (b <= a) return x < a ? 0 : 1;
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ── colour ─────────────────────────────────────────────────────────── */

/** BT.709 luma and chroma, in 0–255 units (Cb, Cr centred on 0, about ±128). */
export function toYCbCr(r, g, b) {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [y, (b - y) / 1.8556, (r - y) / 1.5748];
}

export function fromYCbCr(y, cb, cr) {
  const r = y + 1.5748 * cr;
  const b = y + 1.8556 * cb;
  const g = (y - 0.2126 * r - 0.0722 * b) / 0.7152;
  return [r, g, b];
}

/** Which channel the screen is: 'g' for green screens, 'b' for blue. */
export function screenChannel(key) {
  return key[2] > key[1] ? 'b' : 'g';
}

/* ── keying ─────────────────────────────────────────────────────────── */

export const KEY_DEFAULTS = Object.freeze({
  method: 'chroma',      // 'chroma' | 'difference'
  key: [40, 170, 70],
  similarity: 0.42,      // chroma: how far from the key colour still counts as screen (fraction of the key's own chroma)
  smoothness: 0.2,       // chroma: width of the soft edge above that
  gain: 1.15,            // difference: how hard the screen is pushed to transparent
  balance: 0.5,          // difference: 0 = compare with the darker other channel, 1 = the brighter one
});

/**
 * Pull a matte. 'chroma' measures each pixel's distance from the key colour in the CbCr
 * plane, so brightness (shadows, hot spots) matters less than hue. 'difference' is the
 * Vlahos colour-difference key: how much the screen channel exceeds the other two.
 */
export function keyMatte(img, opts = {}) {
  const o = { ...KEY_DEFAULTS, ...opts };
  const { data, w, h } = img;
  const n = w * h;
  const alpha = new Float32Array(n);
  const k = o.key;
  if (o.method === 'difference') {
    const ch = screenChannel(k) === 'b' ? 2 : 1;
    const o1 = 0, o2 = ch === 1 ? 2 : 1;
    const ref = (p0, p1, p2) => {
      const a = [p0, p1, p2][o1], b = [p0, p1, p2][o2];
      return Math.min(a, b) + o.balance * Math.abs(a - b);
    };
    const kd = Math.max(8, k[ch] - ref(k[0], k[1], k[2]));
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const c = ch === 1 ? g : b;
      const other = ch === 1 ? Math.min(r, b) + o.balance * Math.abs(r - b) : Math.min(r, g) + o.balance * Math.abs(r - g);
      alpha[i] = clamp(1 - (o.gain * Math.max(0, c - other)) / kd);
    }
    return alpha;
  }
  const [, kcb, kcr] = toYCbCr(k[0], k[1], k[2]);
  const kmag = Math.max(6, Math.hypot(kcb, kcr));
  const lo = o.similarity, hi = o.similarity + o.smoothness;
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const cb = (b - y) / 1.8556, cr = (r - y) / 1.5748;
    const d = Math.hypot(cb - kcb, cr - kcr) / kmag;
    alpha[i] = smoothstep(lo, hi, d);
  }
  return alpha;
}

/* ── matte refinement ───────────────────────────────────────────────── */

/** Separable box blur of a single-channel float buffer, `passes` times (2–3 ≈ Gaussian). */
export function blurChannel(src, w, h, radius, passes = 2) {
  const r = Math.max(0, Math.round(radius));
  if (!r) return Float32Array.from(src);
  let a = Float32Array.from(src);
  let b = new Float32Array(src.length);
  const win = 2 * r + 1;
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += a[row + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[row + x] = sum / win;
        sum += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum / win;
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

/** Min (erode) or max (dilate) filter over a square, done as two 1-D passes. */
export function morph(src, w, h, radius, erode) {
  const r = Math.max(0, Math.round(radius));
  if (!r) return Float32Array.from(src);
  const pick = erode ? Math.min : Math.max;
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let v = src[row + x];
      for (let d = 1; d <= r; d++) v = pick(v, src[row + Math.max(0, x - d)], src[row + Math.min(w - 1, x + d)]);
      tmp[row + x] = v;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let v = tmp[y * w + x];
      for (let d = 1; d <= r; d++) v = pick(v, tmp[Math.max(0, y - d) * w + x], tmp[Math.min(h - 1, y + d) * w + x]);
      out[y * w + x] = v;
    }
  }
  return out;
}

export const REFINE_DEFAULTS = Object.freeze({
  clipBlack: 0,     // alpha at or below this becomes 0 (cleans grey screen left behind)
  clipWhite: 1,     // alpha at or above this becomes 1 (fills see-through holes)
  choke: 0,         // px: + shrinks the matte edge inward, − grows it
  feather: 0,       // px: softens the edge
  garbage: null,    // { left, right, top, bottom } as fractions of the frame: outside is thrown away
});

export function refineMatte(alpha, w, h, opts = {}) {
  const o = { ...REFINE_DEFAULTS, ...opts };
  let a = Float32Array.from(alpha);
  const lo = clamp(o.clipBlack), hi = Math.max(lo + 1e-3, clamp(o.clipWhite));
  if (lo > 0 || hi < 1) for (let i = 0; i < a.length; i++) a[i] = clamp((a[i] - lo) / (hi - lo));
  if (o.choke) a = morph(a, w, h, Math.abs(o.choke), o.choke > 0);
  if (o.feather) a = blurChannel(a, w, h, o.feather, 2);
  const g = o.garbage;
  if (g) {
    const x0 = Math.round(clamp(g.left || 0) * w), x1 = Math.round((1 - clamp(g.right || 0)) * w);
    const y0 = Math.round(clamp(g.top || 0) * h), y1 = Math.round((1 - clamp(g.bottom || 0)) * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) if (x < x0 || x >= x1 || y < y0 || y >= y1) a[y * w + x] = 0;
    }
  }
  return a;
}

/* ── spill ──────────────────────────────────────────────────────────── */

/**
 * Spill suppression: wherever the screen channel is brighter than a limit made from the
 * other two, pull it down to the limit. 'average' is the usual choice; 'max' is gentle
 * (keeps yellows and cyans), 'min' is aggressive. Returns a new RGBA buffer.
 */
export function despill(img, { channel = 'g', amount = 1, mode = 'average' } = {}) {
  const { data } = img;
  const out = new Uint8ClampedArray(data);
  const ci = channel === 'b' ? 2 : 1;
  const ai = 0, bi = ci === 1 ? 2 : 1;
  const amt = clamp(amount);
  if (!amt) return out;
  for (let p = 0; p < data.length; p += 4) {
    const c = data[p + ci], x = data[p + ai], y = data[p + bi];
    const limit = mode === 'max' ? Math.max(x, y) : mode === 'min' ? Math.min(x, y) : (x + y) / 2;
    if (c > limit) out[p + ci] = c - amt * (c - limit);
  }
  return out;
}

/* ── grading the foreground ─────────────────────────────────────────── */

/** Brightness (stops, ±) and warmth (−1 cool … +1 warm), so the subject matches its new world. */
export function gradeInPlace(data, { exposure = 0, warmth = 0 } = {}) {
  if (!exposure && !warmth) return data;
  const m = 2 ** exposure;
  const rm = m * (1 + 0.12 * warmth), bm = m * (1 - 0.12 * warmth);
  for (let p = 0; p < data.length; p += 4) {
    data[p] = data[p] * rm;
    data[p + 1] = data[p + 1] * m;
    data[p + 2] = data[p + 2] * bm;
  }
  return data;
}

/* ── compositing ────────────────────────────────────────────────────── */

/**
 * Lay `layer` (RGBA, its alpha channel is the matte) over `bg` (RGBA, same size).
 * lightWrap (0–1) lets the blurred background bleed around the subject's edges, the way
 * real light from a real background would, so the cut-out doesn't look pasted on.
 */
export function composite(layer, bg, w, h, { lightWrap = 0, wrapRadius = 8 } = {}) {
  const n = w * h;
  const out = new Uint8ClampedArray(n * 4);
  const L = layer, B = bg;
  let wrap = null, bgBlur = null;
  if (lightWrap > 0) {
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = L[i * 4 + 3] / 255;
    const ab = blurChannel(a, w, h, wrapRadius, 2);
    wrap = new Float32Array(n);
    for (let i = 0; i < n; i++) wrap[i] = clamp(2 * lightWrap * (1 - ab[i]));
    bgBlur = [0, 1, 2].map(c => {
      const ch = new Float32Array(n);
      for (let i = 0; i < n; i++) ch[i] = B[i * 4 + c];
      return blurChannel(ch, w, h, wrapRadius, 2);
    });
  }
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const a = L[p + 3] / 255;
    for (let c = 0; c < 3; c++) {
      let f = L[p + c];
      if (wrap && a > 0) {
        const m = wrap[i];
        const glow = bgBlur[c][i];
        f = f * (1 - m) + (255 - (255 - f) * (255 - glow) / 255) * m; // screen-blend the glow
      }
      out[p + c] = f * a + B[p + c] * (1 - a);
    }
    out[p + 3] = 255;
  }
  return out;
}

/* ── helpers the workshop uses ──────────────────────────────────────── */

/** Average colour in a (2r+1)² square, for the eyedropper. */
export function sampleColor(img, x, y, r = 3) {
  const { data, w, h } = img;
  let R = 0, G = 0, B = 0, n = 0;
  for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) {
    for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) {
      const p = (yy * w + xx) * 4;
      R += data[p]; G += data[p + 1]; B += data[p + 2]; n++;
    }
  }
  return n ? [Math.round(R / n), Math.round(G / n), Math.round(B / n)] : [0, 0, 0];
}

/**
 * Guess the screen colour from the frame's border, where the screen almost always is:
 * keep strongly green or blue pixels and take the per-channel median.
 */
export function autoKeyColor(img) {
  const { data, w, h } = img;
  const band = Math.max(2, Math.round(Math.min(w, h) * 0.06));
  const g = [], b = [];
  const push = (x, y) => {
    const p = (y * w + x) * 4;
    const R = data[p], G = data[p + 1], Bc = data[p + 2];
    if (G > R + 25 && G > Bc + 10) g.push([R, G, Bc]);
    else if (Bc > R + 25 && Bc > G + 10) b.push([R, G, Bc]);
  };
  const step = Math.max(1, Math.round(Math.min(w, h) / 180));
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) if (x < band || x >= w - band || y < band) push(x, y);
  }
  const pool = g.length >= b.length ? g : b;
  if (pool.length < 8) return null;
  const med = c => {
    const v = pool.map(p => p[c]).sort((m, n) => m - n);
    return v[v.length >> 1];
  };
  return [med(0), med(1), med(2)];
}

/**
 * The "keyer's eye": every pixel plotted by its chroma (Cb across, Cr up), counted into a
 * size × size grid covering −128…128 on both axes. Screen pixels pile up in one corner,
 * skin in another; the key's similarity is a circle around the screen pile.
 */
export function chromaHistogram(img, size = 128, step = 2) {
  const { data, w, h } = img;
  const bins = new Uint32Array(size * size);
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const p = (y * w + x) * 4;
      const [, cb, cr] = toYCbCr(data[p], data[p + 1], data[p + 2]);
      const bx = clamp(Math.floor(((cb + 128) / 256) * size), 0, size - 1);
      const by = clamp(Math.floor(((128 - cr) / 256) * size), 0, size - 1);
      bins[by * size + bx]++;
    }
  }
  return bins;
}

/**
 * Grade a matte against the truth it should have found.
 *   holes      share of solid subject pixels that the key made see-through
 *   leftovers  share of pure screen pixels that the key failed to remove
 *   fringe     share of subject pixels (after despill) whose screen channel still stands out
 *              more than it does in the subject's own colour (`clean`, from makePlate): spill
 *   accuracy   1 − mean absolute alpha error over the frame
 */
export function scoreKey(alpha, truth, fg, { channel = 'g', tint = 14, clean = null } = {}) {
  const n = alpha.length;
  const ci = channel === 'b' ? 2 : 1;
  let solid = 0, holes = 0, screen = 0, left = 0, subj = 0, tinted = 0, err = 0;
  for (let i = 0; i < n; i++) {
    const t = truth[i], a = alpha[i];
    err += Math.abs(a - t);
    if (t > 0.98) { solid++; if (a < 0.9) holes++; }
    else if (t < 0.02) { screen++; if (a > 0.1) left++; }
    if (t > 0.5 && a > 0.5 && fg) {
      subj++;
      const p = i * 4;
      const oi = ci === 1 ? 2 : 1;
      let excess = fg[p + ci] - (fg[p] + fg[p + oi]) / 2;
      if (clean) { const q = i * 3; excess -= Math.max(0, clean[q + ci] - (clean[q] + clean[q + oi]) / 2); }
      if (excess > tint) tinted++;
    }
  }
  return {
    holes: solid ? holes / solid : 0,
    leftovers: screen ? left / screen : 0,
    fringe: subj ? tinted / subj : 0,
    accuracy: 1 - err / n,
  };
}

/** Thresholds a "clean key" has to beat; the workshop's meters and its challenge use them. */
export const CLEAN = Object.freeze({ holes: 0.01, leftovers: 0.005, fringe: 0.02 });
export const isClean = s => s.holes <= CLEAN.holes && s.leftovers <= CLEAN.leftovers && s.fringe <= CLEAN.fringe;

/* ── deterministic noise ────────────────────────────────────────────── */

export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function hash2(x, y, seed) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x, y, seed, oct = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += amp * valueNoise(x * f, y * f, seed + i * 17); f *= 2; amp *= 0.5; }
  return v / (1 - 0.5 ** oct);
}

/* ── the sample studio plate ────────────────────────────────────────── */

export const STUDIO_DEFAULTS = Object.freeze({
  screen: 'green',     // 'green' | 'blue'
  distance: 8,         // feet between presenter and screen: closer = more spill and a shadow on the screen
  evenness: 0.9,       // 1 = screen lit perfectly flat, 0 = one hot spot and dark corners
  wrinkles: 0,         // 0 = stretched tight, 1 = badly creased cloth
  backlight: 0,        // 0 = no rim light, 1 = bright rim light on hair and shoulders that counters spill
  wardrobe: 'navy',    // 'navy' | 'red' | 'white' | 'green' | 'blue'
  hair: 'dark',        // 'dark' | 'blond'
  motion: 0,           // 0 = still, 1 = waving arm shot on a slow shutter
  subsample: false,    // true = recorded 4:2:0, the colour stored at half resolution (phones, most cameras)
  noise: 3,            // sensor noise, ± code values
  seed: 7,
});

export const SCREENS = Object.freeze({ green: [38, 172, 72], blue: [28, 70, 196] });
export const WARDROBE = Object.freeze({
  navy: [36, 48, 92], red: [176, 40, 46], white: [226, 226, 220], green: [52, 150, 74], blue: [40, 82, 190],
});
const HAIR = { dark: [48, 34, 26], blond: [214, 184, 120] };
const SKIN = [214, 160, 128];

/** Spill and shadow from distance, so the lesson and the generator agree on the rule. */
export function studioEffects(distanceFt) {
  const d = Math.max(0.5, distanceFt);
  return {
    spill: clamp(1.7 / d - 0.12, 0, 0.9),
    shadow: clamp((6 - d) / 5, 0, 1),
  };
}

// Signed distances in the figure's own units (1 = frame height). Negative is inside.
const sdCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
const sdEllipse = (x, y, cx, cy, rx, ry) => {
  const k = Math.hypot((x - cx) / rx, (y - cy) / ry);
  return (k - 1) * Math.min(rx, ry);
};
function sdCapsule(x, y, ax, ay, bx, by, r) {
  const px = x - ax, py = y - ay, vx = bx - ax, vy = by - ay;
  const t = clamp((px * vx + py * vy) / (vx * vx + vy * vy));
  return Math.hypot(px - vx * t, py - vy * t) - r;
}
function sdRoundBox(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Build a pre-sampled RGBA subject layer + interior distance map from a transparent
 * RGBA photo cutout (`opts.subject`), applying wardrobe recolouring, optional blond hair
 * toning, and slow-shutter horizontal motion blur.
 */
function preparePhotoSubject(w, h, o) {
  const subj = o.subject;
  const sw = subj.w, sh = subj.h, sd = subj.data;
  const n = w * h;
  const rgb = new Float32Array(n * 3);
  const alpha = new Float32Array(n);

  const targetH = h * 0.91;
  const scale = targetH / sh;
  const drawW = sw * scale;
  const x0 = w * 0.57 - drawW * 0.5;
  const y0 = h * 0.05;

  const yMin = Math.max(0, Math.floor(y0));
  const yMax = Math.min(h - 1, Math.ceil(y0 + targetH));
  const xMin = Math.max(0, Math.floor(x0));
  const xMax = Math.min(w - 1, Math.ceil(x0 + drawW));

  for (let y = yMin; y <= yMax; y++) {
    const sy = (y - y0) / scale;
    if (sy < 0 || sy >= sh - 1) continue;
    const iy = sy | 0, fy = sy - iy;
    const ny = sy / sh;
    for (let x = xMin; x <= xMax; x++) {
      const sx = (x - x0) / scale;
      if (sx < 0 || sx >= sw - 1) continue;
      const ix = sx | 0, fx = sx - ix;
      const p00 = (iy * sw + ix) * 4;
      const p10 = p00 + 4;
      const p01 = p00 + sw * 4;
      const p11 = p01 + 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const a00 = sd[p00 + 3] / 255, a10 = sd[p10 + 3] / 255, a01 = sd[p01 + 3] / 255, a11 = sd[p11 + 3] / 255;
      const a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      if (a <= 0.002) continue;
      let r = (sd[p00] * a00 * w00 + sd[p10] * a10 * w10 + sd[p01] * a01 * w01 + sd[p11] * a11 * w11) / a;
      let g = (sd[p00 + 1] * a00 * w00 + sd[p10 + 1] * a10 * w10 + sd[p01 + 1] * a01 * w01 + sd[p11 + 1] * a11 * w11) / a;
      let b = (sd[p00 + 2] * a00 * w00 + sd[p10 + 2] * a10 * w10 + sd[p01 + 2] * a01 * w01 + sd[p11 + 2] * a11 * w11) / a;

      if (ny > 0.16 && ny < 0.94 && o.wardrobe !== 'blue') {
        const suitW = clamp((b - Math.max(r, g) - 3) / 10);
        if (suitW > 0) {
          const lum = clamp((0.2126 * r + 0.7152 * g + 0.0722 * b) / 88, 0.25, 1.65);
          let tr = r, tg = g, tb = b;
          if (o.wardrobe === 'navy') {
            tr = r * 0.55; tg = g * 0.54; tb = b * 0.66;
          } else if (o.wardrobe === 'red') {
            tr = clamp(186 * lum, 16, 248); tg = clamp(34 * lum, 6, 110); tb = clamp(40 * lum, 8, 120);
          } else if (o.wardrobe === 'white') {
            const wv = clamp(180 + 52 * (lum - 0.3), 120, 245);
            tr = wv; tg = wv + 1; tb = wv - 3;
          } else if (o.wardrobe === 'green') {
            tr = clamp(32 * lum + 6, 12, 110); tg = clamp(154 * lum + 22, 50, 235); tb = clamp(58 * lum + 10, 20, 125);
          }
          r += (tr - r) * suitW; g += (tg - g) * suitW; b += (tb - b) * suitW;
        }
      }

      if (o.hair === 'blond' && ny < 0.19) {
        const hairW = clamp((105 - r) / 35) * clamp((100 - g) / 35) * clamp((35 - (r - b)) / 20);
        if (hairW > 0) {
          const br = clamp(r * 1.9 + 64, 0, 238), bg = clamp(g * 1.7 + 48, 0, 212), bb = clamp(b * 1.15 + 16, 0, 145);
          r += (br - r) * hairW; g += (bg - g) * hairW; b += (bb - b) * hairW;
        }
      }

      const i = y * w + x;
      alpha[i] = clamp(a);
      rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b;
    }
  }

  if (o.motion > 0) {
    const spread = o.motion * (w * 0.026);
    const outA = new Float32Array(n);
    const outRGB = new Float32Array(n * 3);
    const taps = 7;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let sa = 0, sr = 0, sg = 0, sb = 0;
        for (let k = 0; k < taps; k++) {
          const sx = clamp(Math.round(x + (k / (taps - 1) - 0.5) * spread), 0, w - 1);
          const si = row + sx;
          const a = alpha[si];
          if (a > 0) {
            sa += a; sr += rgb[si * 3] * a; sg += rgb[si * 3 + 1] * a; sb += rgb[si * 3 + 2] * a;
          }
        }
        const di = row + x;
        const meanA = sa / taps;
        outA[di] = meanA;
        if (sa > 0) {
          outRGB[di * 3] = sr / sa; outRGB[di * 3 + 1] = sg / sa; outRGB[di * 3 + 2] = sb / sa;
        }
      }
    }
    alpha.set(outA);
    rgb.set(outRGB);
  }

  // Fast 2-pass Chamfer interior distance transform for edge-weighted spill & backlight rim
  const depthPx = new Float32Array(n);
  for (let i = 0; i < n; i++) depthPx[i] = alpha[i] >= 0.5 ? 1e6 : 0;
  for (let y = 1; y < h; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (depthPx[i] > 0) {
        depthPx[i] = Math.min(depthPx[i], depthPx[i - 1] + 1, depthPx[i - w] + 1, depthPx[i - w - 1] + 1.414, depthPx[i - w + 1] + 1.414);
      }
    }
  }
  for (let y = h - 2; y >= 0; y--) {
    for (let x = w - 2; x >= 1; x--) {
      const i = y * w + x;
      if (depthPx[i] > 0) {
        depthPx[i] = Math.min(depthPx[i], depthPx[i + 1] + 1, depthPx[i + w] + 1, depthPx[i + w + 1] + 1.414, depthPx[i + w - 1] + 1.414);
      }
    }
  }
  return { rgb, alpha, depthPx };
}

/**
 * Draw a presenter in front of a screen. Returns { data, truth, w, h, key } where `truth`
 * is the exact alpha the presenter was drawn with (hair wisps and a glass are partial).
 * When `opts.subject` is provided ({ data, w, h }), uses that real RGBA photo cutout.
 */
export function makePlate(w, h, opts = {}) {
  const o = { ...STUDIO_DEFAULTS, ...opts };
  const n = w * h;
  const data = new Uint8ClampedArray(n * 4);
  const truth = new Float32Array(n);
  const clean = new Uint8ClampedArray(n * 3);   // the presenter's own colour, before any spill
  const scr = SCREENS[o.screen] || SCREENS.green;
  const shirt = WARDROBE[o.wardrobe] || WARDROBE.navy;
  const hairC = HAIR[o.hair] || HAIR.dark;
  const { spill, shadow } = studioEffects(o.distance);
  const px = 1 / h;                       // one pixel in figure units
  const cx = (w / h) * 0.5 + 0.18;        // presenter stands right of centre
  const rand = rng(o.seed);
  // Hair wisps: a few thin curves off the crown, the classic hard case for any keyer.
  const wisps = Array.from({ length: 9 }, () => {
    const a0 = -2.6 + rand() * 1.6;
    const len = 0.03 + rand() * 0.05;
    return { a0, bend: (rand() - 0.5) * 1.2, len };
  });
  const armSamples = o.motion > 0 ? 7 : 1;
  const cover = sd => clamp(0.5 - sd / px);
  const photo = o.subject?.data ? preparePhotoSubject(w, h, o) : null;
  const shDx = Math.round((0.08 + 0.04 * shadow) * h);
  const shDy = Math.round(0.015 * h);

  const EMPTY = [0, 0, 0, 0, -1];
  function figure(x, y) {
    // returns [r, g, b, a, insideDepth]
    if (x < cx - 0.38 || x > cx + 0.28 || y < 0.1) return EMPTY;
    let R = 0, G = 0, B = 0, A = 0, depth = -1;
    const over = (c, a, sd) => {
      if (a <= 0) return;
      R = c[0] * a + R * (1 - a); G = c[1] * a + G * (1 - a); B = c[2] * a + B * (1 - a);
      A = a + A * (1 - a);
      if (sd !== undefined) depth = Math.max(depth, -sd);
    };
    // torso
    const tw = 0.15 + Math.max(0, y - 0.45) * 0.08;
    const sdT = sdRoundBox(x, y, cx, 0.78, tw, 0.36, 0.07);
    const shade = 0.82 + 0.25 * clamp(1 - Math.abs(x - cx + 0.04) / 0.2);
    over(shirt.map(c => c * shade), cover(sdT), sdT);
    // collar / neck
    const sdN = sdRoundBox(x, y, cx, 0.42, 0.035, 0.05, 0.02);
    over(SKIN.map(c => c * 0.88), cover(sdN), sdN);
    // waving arm (sleeve + hand), averaged over the shutter for motion blur
    let armA = 0, handA = 0, ar = 0, ag = 0, ab = 0, sdArmMin = 1;
    for (let s = 0; s < armSamples; s++) {
      const u = armSamples === 1 ? 0 : s / (armSamples - 1) - 0.5;
      const ang = -2.25 + u * o.motion * 0.9;
      const sx = cx - 0.13, sy = 0.5;
      const ex = sx + Math.cos(ang) * 0.13, ey = sy + Math.sin(ang) * 0.13;
      const hx = ex + Math.cos(ang + 0.5) * 0.11, hy = ey + Math.sin(ang + 0.5) * 0.11;
      const sdS = Math.min(sdCapsule(x, y, sx, sy, ex, ey, 0.038), sdCapsule(x, y, ex, ey, hx, hy, 0.032));
      const sdH = sdCircle(x, y, hx + Math.cos(ang + 0.5) * 0.03, hy + Math.sin(ang + 0.5) * 0.03, 0.033);
      const cs = cover(sdS), ch = cover(sdH);
      const a = ch + cs * (1 - ch);
      if (a > 0) { ar += (SKIN[0] * ch + shirt[0] * 0.92 * cs * (1 - ch)); ag += (SKIN[1] * ch + shirt[1] * 0.92 * cs * (1 - ch)); ab += (SKIN[2] * ch + shirt[2] * 0.92 * cs * (1 - ch)); }
      armA += a; handA += ch;
      sdArmMin = Math.min(sdArmMin, sdS, sdH);
    }
    armA /= armSamples;
    if (armA > 0) over([ar / armA / armSamples, ag / armA / armSamples, ab / armA / armSamples], armA, armSamples === 1 ? sdArmMin : undefined);
    // head
    const sdHd = sdEllipse(x, y, cx, 0.29, 0.068, 0.088);
    const faceShade = 0.85 + 0.2 * clamp(1 - Math.hypot(x - cx + 0.02, y - 0.27) / 0.09);
    over(SKIN.map(c => c * faceShade), cover(sdHd), sdHd);
    // hair cap
    const sdHair = Math.max(sdEllipse(x, y, cx + 0.004, 0.265, 0.076, 0.075), y - 0.27 - (x - cx) * 0.2);
    over(hairC, cover(sdHair), sdHair);
    // wisps: one pixel wide, so each covers about 60%
    if (Math.abs(x - cx) < 0.17 && y < 0.32) for (const wsp of wisps) {
      let best = 1;
      const bx = cx + Math.cos(wsp.a0) * 0.07, by = 0.265 + Math.sin(wsp.a0) * 0.072;
      let px0 = bx, py0 = by;
      for (let k = 1; k <= 4; k++) {
        const t = k / 4;
        const a = wsp.a0 + wsp.bend * t;
        const nx = bx + Math.cos(a) * wsp.len * t, ny = by + Math.sin(a) * wsp.len * t;
        best = Math.min(best, sdCapsule(x, y, px0, py0, nx, ny, px * 0.35));
        px0 = nx; py0 = ny;
      }
      over(hairC, 0.65 * cover(best));
    }
    // a glass of water held at the waist: see-through on purpose
    const sdGl = sdRoundBox(x, y, cx + 0.2, 0.74, 0.03, 0.055, 0.008);
    const glassA = cover(sdGl);
    if (glassA > 0) over([196, 214, 224], glassA * (Math.abs(sdGl) < 2.2 * px ? 0.75 : 0.32));
    // the other hand, holding the glass
    const sdH2 = sdCircle(x, y, cx + 0.165, 0.78, 0.032);
    over(SKIN, cover(sdH2), sdH2);
    return [R, G, B, A, depth];
  }

  const evenLoss = 1 - clamp(o.evenness);
  const sxH = (w / h) * 0.32, syH = 0.42;  // hot spot, up and left
  const bl = clamp(o.backlight || 0);
  for (let y = 0; y < h; y++) {
    const fy = y / h;
    for (let x = 0; x < w; x++) {
      const fx = x / h;
      const i = y * w + x, p = i * 4;
      // screen: light falloff + wrinkles + the presenter's shadow
      const dist = Math.hypot(fx - sxH, (fy - syH) * 1.3) / (w / h);
      let lit = 1.06 - evenLoss * (0.95 * dist * dist + 0.15);
      if (o.wrinkles > 0) {
        const fold = Math.sin(fx * 38 + fy * 9 + 1.7 * fbm(fx * 3, fy * 3, o.seed, 3) * 6);
        lit *= 1 - o.wrinkles * 0.34 * Math.max(0, fold) ** 6 + o.wrinkles * 0.05 * Math.max(0, -fold) ** 3;
      }
      if (shadow > 0) {
        let s = 0;
        if (photo) {
          const sx = x - shDx, sy = y - shDy;
          if (sx >= 0 && sx < w && sy >= 0 && sy < h) s = photo.alpha[sy * w + sx];
        } else {
          s = figure(fx - 0.09 - 0.05 * shadow, fy - 0.02)[3];
        }
        lit *= 1 - 0.55 * shadow * s;
      }
      let r = scr[0] * lit, g = scr[1] * lit, b = scr[2] * lit;
      let fr, fg, fb, fa, depth;
      if (photo) {
        fa = photo.alpha[i];
        fr = photo.rgb[i * 3]; fg = photo.rgb[i * 3 + 1]; fb = photo.rgb[i * 3 + 2];
        depth = photo.depthPx[i] / h;
      } else {
        [fr, fg, fb, fa, depth] = figure(fx, fy);
      }
      truth[i] = fa;
      if (fa > 0) {
        clean[i * 3] = fr; clean[i * 3 + 1] = fg; clean[i * 3 + 2] = fb;
        // spill: the screen's colour bouncing onto the subject, strongest at the edges;
        // a backlight adds a warm-neutral rim highlight that helps drown out edge spill.
        const rim = depth >= 0 ? Math.exp(-depth / 0.025) : 1;
        const s = spill * (0.35 + 0.65 * rim) * (1 - 0.68 * bl * rim);
        const rimLight = bl * rim * 46;
        const sr = fr + s * (scr[0] - fr * 0.3) * 0.35 + rimLight * 1.04;
        const sg = fg + s * (scr[1] - fg * 0.3) * 0.35 + rimLight;
        const sb = fb + s * (scr[2] - fb * 0.3) * 0.35 + rimLight * 0.94;
        r = sr * fa + r * (1 - fa); g = sg * fa + g * (1 - fa); b = sb * fa + b * (1 - fa);
      }
      data[p] = r; data[p + 1] = g; data[p + 2] = b; data[p + 3] = 255;
    }
  }
  if (o.subsample) subsample420(data, w, h);
  if (o.noise > 0) {
    const nr = rng(o.seed * 31 + 5);
    for (let p = 0; p < data.length; p += 4) {
      const v = (nr() + nr() - 1) * o.noise;
      data[p] += v; data[p + 1] += v + (nr() - 0.5) * o.noise; data[p + 2] += v;
    }
  }
  return { data, truth, clean, w, h, key: [...scr] };
}

/** Store colour at half resolution in both directions, the way 4:2:0 video does. In place. */
export function subsample420(data, w, h) {
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = [];
      for (let dy = 0; dy < 2 && y + dy < h; dy++) for (let dx = 0; dx < 2 && x + dx < w; dx++) idx.push(((y + dy) * w + x + dx) * 4);
      let cb = 0, cr = 0;
      const ys = idx.map(p => {
        const [Y, Cb, Cr] = toYCbCr(data[p], data[p + 1], data[p + 2]);
        cb += Cb; cr += Cr;
        return Y;
      });
      cb /= idx.length; cr /= idx.length;
      idx.forEach((p, k) => {
        const [r, g, b] = fromYCbCr(ys[k], cb, cr);
        data[p] = r; data[p + 1] = g; data[p + 2] = b;
      });
    }
  }
  return data;
}

/* ── backgrounds ────────────────────────────────────────────────────── */

export const BACKGROUNDS = Object.freeze([
  { id: 'mountains', label: 'Mountains' },
  { id: 'space', label: 'Space' },
  { id: 'weather', label: 'Weather map' },
  { id: 'city', label: 'City at night' },
  { id: 'newsroom', label: 'Newsroom' },
]);

const mix = (a, b, t) => a + (b - a) * t;
const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** A procedural backdrop, w × h RGBA. Deterministic for a given name and seed. */
export function makeBackground(name, w, h, seed = 3) {
  const data = new Uint8ClampedArray(w * h * 4);
  const rand = rng(seed);
  const put = (i, c) => { const p = i * 4; data[p] = c[0]; data[p + 1] = c[1]; data[p + 2] = c[2]; data[p + 3] = 255; };
  const ar = w / h;
  if (name === 'space') {
    const stars = new Map();
    for (let k = 0; k < (w * h) / 900; k++) stars.set(Math.floor(rand() * w * h), 120 + rand() * 135);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / h, fy = y / h, i = y * w + x;
      const neb = fbm(fx * 2.2, fy * 2.2, seed, 5);
      let c = [8 + neb * 40, 8 + neb * 14, 22 + neb * 70];
      const pd = Math.hypot(fx - ar * 0.26, fy - 0.62) - 0.26;
      if (pd < 0) {
        const lx = clamp(0.5 - (fx - ar * 0.26 + 0.12) * 2.2);
        const band = fbm(fx * 1.5, fy * 16, seed + 9, 3);
        c = mixC([30, 20, 18], mixC([190, 120, 70], [235, 196, 140], band), lx);
      } else if (pd < 0.015) c = mixC(c, [120, 150, 255], 0.5 * (1 - pd / 0.015));
      const s = stars.get(i);
      if (s) c = [s, s, s + 10];
      put(i, c);
    }
    return data;
  }
  if (name === 'weather') {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / h, fy = y / h, i = y * w + x;
      const land = fbm(fx * 2.4 + 3, fy * 2.4, seed + 4, 5) - 0.04 * Math.abs(fx - ar / 2);
      let c;
      if (land < 0.5) c = mixC([20, 60, 120], [40, 96, 160], land * 2);
      else {
        const temp = clamp(fy * 1.1 + 0.25 * (fbm(fx, fy, seed + 7, 2) - 0.5));
        c = temp < 0.33 ? mixC([70, 140, 210], [90, 190, 120], temp * 3)
          : temp < 0.66 ? mixC([90, 190, 120], [235, 200, 70], (temp - 0.33) * 3)
          : mixC([235, 200, 70], [220, 90, 50], (temp - 0.66) * 3);
        if (Math.abs(land - 0.5) < 0.006) c = [235, 235, 235];
      }
      // a cold front: a curved blue line with triangles
      const fyLine = 0.35 + 0.18 * Math.sin(fx * 2.4 + 0.6);
      const dl = fy - fyLine;
      if (Math.abs(dl) < 0.005) c = [30, 80, 220];
      else if (dl < 0 && dl > -0.03 && (fx * 30) % 1 < 0.5 - (-dl / 0.03) * 0.5) c = [30, 80, 220];
      put(i, c);
    }
    return data;
  }
  if (name === 'city') {
    const towers = [];
    let x0 = 0;
    while (x0 < ar) { const tw = 0.06 + rand() * 0.12; towers.push({ x0, x1: x0 + tw, top: 0.25 + rand() * 0.45, seed: Math.floor(rand() * 1e6) }); x0 += tw + 0.004; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / h, fy = y / h, i = y * w + x;
      let c = mixC([12, 14, 40], [90, 40, 90], clamp(fy * 1.1));
      const t = towers.find(tw => fx >= tw.x0 && fx < tw.x1);
      if (t && fy > t.top) {
        c = [18, 20, 34];
        const wx = Math.floor((fx - t.x0) / 0.014), wy = Math.floor((fy - t.top) / 0.022);
        const inW = ((fx - t.x0) / 0.014) % 1 < 0.55 && ((fy - t.top) / 0.022) % 1 < 0.5;
        if (inW && hash2(wx, wy, t.seed) > 0.45) c = mixC([255, 200, 110], [170, 210, 255], hash2(wx + 7, wy, t.seed));
      }
      put(i, c);
    }
    return data;
  }
  if (name === 'newsroom') {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / h, fy = y / h, i = y * w + x;
      let c = mixC([16, 34, 70], [8, 14, 30], fy);
      const panel = ((fx * 4) % 1);
      if (fy < 0.72 && panel > 0.06) c = mixC(c, [40, 90, 170], 0.25 + 0.2 * Math.sin(fx * 3));
      if (fy < 0.72 && Math.abs(panel - 0.5) < 0.008) c = [120, 180, 255];
      if (fy > 0.72) c = mixC([30, 36, 52], [12, 14, 22], (fy - 0.72) * 3);
      if (Math.abs(fy - 0.72) < 0.004) c = [150, 200, 255];
      const glow = Math.exp(-((fx - ar * 0.3) ** 2 + (fy - 0.3) ** 2) / 0.05);
      c = mixC(c, [255, 255, 255], 0.25 * glow);
      put(i, c);
    }
    return data;
  }
  // mountains (default)
  const ridges = [0.55, 0.64, 0.74];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / h, fy = y / h, i = y * w + x;
    let c = mixC([110, 170, 235], [230, 215, 200], clamp(fy * 1.4));
    const sun = Math.hypot(fx - ar * 0.22, fy - 0.3);
    if (sun < 0.05) c = [255, 244, 210];
    else c = mixC(c, [255, 230, 180], 0.4 * Math.exp(-sun * 9));
    ridges.forEach((base, k) => {
      const top = base - 0.22 * fbm(fx * (1.6 + k), k * 10, seed + k, 5) + 0.05;
      if (fy > top) {
        const haze = 1 - k / ridges.length;
        c = mixC([40 + 20 * k, 70 + 25 * k, 60 + 10 * k], [150, 175, 200], 0.55 * haze * (1 - (fy - top) * 2));
        if (k === 0 && fy - top < 0.02) c = mixC(c, [245, 245, 250], 0.8);
      }
    });
    put(i, c);
  }
  return data;
}
