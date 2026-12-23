/*
 * materials — carves the interface's stone and hide out of noise.
 *
 * Each material is a small height field, lit from the top left, drawn once at
 * start-up and handed to the stylesheet as a CSS variable. The frames are
 * nine-slice images: a 96px corner, a 192px edge that repeats, and nothing in
 * the middle (a separate seamless tile fills that). The noise repeats every
 * 192px, so an edge can run to any length without a visible join.
 *
 * If a canvas isn't available the stylesheet's plain colours show instead.
 */

const PERIOD = 192;
const CORNER = 96;
const FRAME = PERIOD + CORNER * 2;

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Value noise that repeats every PERIOD pixels. `cells` must divide PERIOD. */
function noise(x, y, cells, seed) {
  const gx = (x / PERIOD) * cells;
  const gy = (y / PERIOD) * cells;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const wrap = (n) => ((n % cells) + cells) % cells;
  const fx = gx - x0;
  const fy = gy - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const at = (i, j) => hash(wrap(x0 + i), wrap(y0 + j), seed);
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
  const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * u;
  return top + (bottom - top) * v;
}

export function fractal(x, y, seed, cells = 6, octaves = 4) {
  let sum = 0;
  let weight = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += noise(x, y, cells * 2 ** i, seed + i) * weight;
    total += weight;
    weight *= 0.5;
  }
  return sum / total;
}

/** Distance in from the edge of a rounded square: 0 at the rim, larger inside. */
function depthInside(x, y, size, radius) {
  const half = size / 2;
  const dx = Math.abs(x - half) - (half - radius);
  const dy = Math.abs(y - half) - (half - radius);
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  return radius - outside - Math.min(Math.max(dx, dy), 0);
}

function paint(size, sample) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);

  const heights = new Float32Array((size + 1) * (size + 1));
  for (let y = 0; y <= size; y += 1) {
    for (let x = 0; x <= size; x += 1) heights[y * (size + 1) + x] = sample.height(x, y);
  }
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const here = heights[y * (size + 1) + x];
      const slope = here - heights[y * (size + 1) + x + 1] + here - heights[(y + 1) * (size + 1) + x];
      // Falling away to the bottom right is shade; rising from the top left is light.
      const light = clamp(1 - slope * sample.relief, 0.35, 1.75);
      const [r, g, b] = sample.colour(x, y, here);
      const i = (y * size + x) * 4;
      image.data[i] = r * light;
      image.data[i + 1] = g * light;
      image.data[i + 2] = b * light;
      image.data[i + 3] = 255 * (sample.alpha ? sample.alpha(x, y) : 1);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

// --- Stone ----------------------------------------------------------------

const BASALT = [66, 60, 52];
const SANDSTONE = [92, 82, 67];
const MOSS = [74, 92, 44];

const stoneGrain = (x, y) => fractal(x, y, 11, 6, 5) * 5 + noise(x, y, 96, 40) * 0.9;
const stoneColour = (x, y) => mix(BASALT, SANDSTONE, smooth(0.3, 0.72, fractal(x, y, 23, 3, 3)));

function stoneFrame() {
  const depth = (x, y) =>
    depthInside(x, y, FRAME, 26) - 3 - fractal(x, y, 5, 12, 2) * 12 - smooth(0.55, 0.9, noise(x, y, 8, 77)) * 7;
  return paint(FRAME, {
    relief: 0.17,
    height(x, y) {
      const d = depth(x, y);
      // A rounded shoulder, then a groove chiselled round the face.
      const shoulder = Math.sqrt(clamp(d / 26)) * 15;
      const groove = Math.exp(-(((depthInside(x, y, FRAME, 20) - 80) / 4) ** 2)) * 6;
      return shoulder - groove + stoneGrain(x, y);
    },
    colour(x, y) {
      const d = depth(x, y);
      const growth = smooth(0.5, 0.66, fractal(x, y, 61, 6, 4)) * (1 - smooth(14, 46, d));
      return mix(stoneColour(x, y), MOSS, growth * 0.85);
    },
    alpha: (x, y) => smooth(0, 2, depth(x, y)),
  });
}

const stoneTile = () => paint(PERIOD, { relief: 0.13, height: stoneGrain, colour: stoneColour });

// --- Hide -----------------------------------------------------------------

const TAN = [203, 166, 115];
const UMBER = [178, 137, 88];
const SCORCH = [84, 50, 26];
const SINEW = [240, 222, 184];

const hideGrain = (x, y) => fractal(x, y, 90, 24, 3) * 2.4;
const hideColour = (x, y) => mix(TAN, UMBER, smooth(0.35, 0.75, fractal(x, y, 101, 3, 4)));

function hideFrame() {
  const depth = (x, y) => depthInside(x, y, FRAME, 40) - 2 - fractal(x, y, 131, 4, 4) * 26;
  // Stitches: 24px apart, so eight fit each repeat of the edge exactly.
  const stitch = (x, y) => {
    const inset = depthInside(x, y, FRAME, 20);
    const half = FRAME / 2;
    const alongX = Math.abs(y - half) > Math.abs(x - half);
    const run = (((alongX ? x : y) - CORNER) % 24 + 24) % 24;
    return smooth(3.4, 1.8, Math.abs(inset - 52)) * smooth(7.6, 6, Math.abs(run - 12));
  };
  return paint(FRAME, {
    relief: 0.16,
    height: (x, y) => Math.sqrt(clamp(depth(x, y) / 12)) * 5 + hideGrain(x, y) + stitch(x, y) * 4,
    colour(x, y) {
      const burnt = mix(hideColour(x, y), SCORCH, 1 - smooth(1, 24, depth(x, y)));
      return mix(burnt, SINEW, stitch(x, y));
    },
    alpha: (x, y) => smooth(0, 2, depth(x, y)),
  });
}

const hideTile = () => paint(PERIOD, { relief: 0.14, height: hideGrain, colour: hideColour });

/** Draw every material and publish it to the stylesheet. */
export function carveMaterials(root = document.documentElement) {
  const materials = {
    '--stone-frame': stoneFrame,
    '--stone-tile': stoneTile,
    '--hide-frame': hideFrame,
    '--hide-tile': hideTile,
  };
  try {
    for (const [name, make] of Object.entries(materials)) {
      root.style.setProperty(name, `url("${make()}")`);
    }
    root.classList.add('has-materials');
  } catch {
    // Canvas reads can be blocked (some privacy modes); plain colours remain.
  }
}
