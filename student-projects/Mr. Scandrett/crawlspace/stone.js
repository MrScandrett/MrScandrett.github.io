/* ------------------------------------------------------------------------
 * Crawlspace: the quarry. Stone, cut and dressed when the page loads.
 *
 * Nothing is downloaded. Each kind of stone starts as a height map: a grid of
 * numbers saying how far every point stands out of the wall. From that one map
 * come both pictures the graphics card needs:
 *   the colour, darker in the joints and a little different for each stone
 *   the normal map, which way each point faces, so torchlight picks out edges
 *     and cracks that are not really there
 *
 * Every stone also looks up the "site" map that scenery.js draws for the level,
 * to find out where it is shaded by a wall, mossy, or wet.
 * ---------------------------------------------------------------------- */
import { THREE } from "../../../assets/vendor/three-bundle.min.js";

/* --- Noise ---------------------------------------------------------------- */

// Smooth random bumps that repeat every 256 steps, worked out once and then
// only ever looked up, which is what makes cutting the stone quick.
const N = 256;
const noise = (() => {
  let s = 20261222;
  const random = () => (s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0, (s >>> 0) / 4294967296);
  const out = new Float32Array(N * N);
  let total = 0;
  for (const [cells, weight] of [[8, 0.5], [16, 0.27], [32, 0.14], [64, 0.09]]) {
    const lattice = Float32Array.from({ length: cells * cells }, random);
    const step = N / cells;
    total += weight;
    for (let y = 0; y < N; y++) {
      const gy = Math.floor(y / step), fy = smooth((y % step) / step);
      for (let x = 0; x < N; x++) {
        const gx = Math.floor(x / step), fx = smooth((x % step) / step);
        const at = (i, j) => lattice[((gy + j) % cells) * cells + ((gx + i) % cells)];
        const top = at(0, 0) + (at(1, 0) - at(0, 0)) * fx;
        const low = at(0, 1) + (at(1, 1) - at(0, 1)) * fx;
        out[y * N + x] += (top + (low - top) * fy) * weight;
      }
    }
  }
  return out.map((v) => v / total);
})();
function smooth(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}
// 0 to 1, and around a half on average.
export const bumps = (x, y) => noise[(Math.floor(y) & (N - 1)) * N + (Math.floor(x) & (N - 1))];

/* --- The three cuts of stone ---------------------------------------------- */

const SIZE = 512;
const hash = (a, b) => {
  const h = Math.imul(a * 374761393 + b * 668265263, 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

// Four flagstones, one in each quarter, so a floor is not the same slab over
// and over: plain, chipped, cracked across, and broken in three.
function slabs(x, y) {
  const half = SIZE / 2;
  const which = (x >= half ? 1 : 0) + (y >= half ? 2 : 0);
  const u = (x % half) / half, v = (y % half) / half;
  const wobble = (bumps(x * 0.9, y * 0.9) - 0.5) * 0.05;
  let edge = Math.min(u, v, 1 - u, 1 - v) + wobble;
  if (which === 1) edge = Math.min(edge, (Math.hypot(u - 0.02, v - 1) - 0.2) + wobble * 2);
  const crack = (a, b, c) => Math.abs(a * u + b * v - c + (bumps(x * 0.6 + 90, y * 0.6) - 0.5) * 0.22);
  let split = 1;
  if (which === 2) split = crack(0.8, 0.6, 0.66);
  if (which === 3) split = Math.min(crack(0.95, -0.3, 0.34), u > 0.4 ? crack(0.25, 0.97, 0.62) : 1);
  const bevel = smooth((edge - 0.015) / 0.055);
  const grain = bumps(x * 1.7, y * 1.7) * 0.22 + bumps(x * 0.35, y * 0.35) * 0.3;
  return { h: bevel * (0.55 + grain) * (0.35 + 0.65 * smooth(split / 0.022)), tone: 0.9 + hash(which, 7) * 0.12 };
}

// Courses of cut blocks in a running bond, no two quite the same length. The
// picture covers two cells and repeats, so a long wall reads as one wall.
const COURSES = 8, PER_COURSE = 4;
function blocks(x, y) {
  const row = Math.floor((y / SIZE) * COURSES);
  const along = (x / SIZE) * PER_COURSE + (row % 2) * 0.5;
  const joint = (i) => i + (hash(((i % PER_COURSE) + PER_COURSE) % PER_COURSE, row) - 0.5) * 0.34;
  let i = Math.floor(along);
  if (along < joint(i)) i--;
  else if (along >= joint(i + 1)) i++;
  const id = ((i % PER_COURSE) + PER_COURSE) % PER_COURSE;
  const fy = (y / SIZE) * COURSES - row;
  const wobble = (bumps(x * 1.1, y * 1.1) - 0.5) * 0.035;
  const edge = Math.min((along - joint(i)) * 0.5, (joint(i + 1) - along) * 0.5, fy * 0.25, (1 - fy) * 0.25) + wobble;
  const face = smooth((edge - 0.008) / 0.035);
  const grain = bumps(x * 2.1 + id * 40, y * 2.1 + row * 30) * 0.3 + bumps(x * 0.6, y * 0.6 + id * 50) * 0.25;
  return { h: face * (0.45 + grain + hash(id, row + 20) * 0.12), tone: 0.76 + hash(id + 3, row) * 0.34 };
}

// Rough stones trodden into the floor of a passage: each point belongs to the
// nearest of a scatter of centres, and the joints are where two are as near.
const STONES = 9;
function cobbles(x, y) {
  const u = (x / SIZE) * STONES, v = (y / SIZE) * STONES;
  const cu = Math.floor(u), cv = Math.floor(v);
  let first = 9, second = 9, id = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const a = (cu + i + STONES) % STONES, b = (cv + j + STONES) % STONES;
      const dx = cu + i + 0.15 + hash(a, b) * 0.7 - u, dy = cv + j + 0.15 + hash(b + 50, a) * 0.7 - v;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < first) { second = first; first = d; id = a * STONES + b; }
      else if (d < second) second = d;
    }
  }
  const gap = second - first + (bumps(x * 1.3, y * 1.3) - 0.5) * 0.14;
  return { h: smooth(gap / 0.32) * (0.5 + bumps(x * 2, y * 2) * 0.35 + hash(id, 1) * 0.15), tone: 0.72 + hash(id, 9) * 0.4 };
}

function cut(shape, relief) {
  const heights = new Float32Array(SIZE * SIZE);
  const colour = new Uint8Array(SIZE * SIZE * 4), normal = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const { h, tone } = shape(x, y);
      const i = y * SIZE + x;
      heights[i] = h;
      const light = (0.3 + 0.7 * Math.min(1, h * 1.25)) * tone * (0.86 + bumps(x * 0.5 + 60, y * 0.5) * 0.28);
      const warm = (bumps(x * 0.3, y * 0.3 + 120) - 0.5) * 0.16; // iron in some of it, slate in the rest
      colour[i * 4] = Math.min(255, 255 * light * (1 + warm));
      colour[i * 4 + 1] = Math.min(255, 255 * light);
      colour[i * 4 + 2] = Math.min(255, 255 * light * (1 - warm));
      colour[i * 4 + 3] = 255;
    }
  }
  const wrap = (v) => (v + SIZE) % SIZE;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = (heights[y * SIZE + wrap(x - 1)] - heights[y * SIZE + wrap(x + 1)]) * relief;
      const dy = (heights[wrap(y - 1) * SIZE + x] - heights[wrap(y + 1) * SIZE + x]) * relief;
      const length = Math.sqrt(dx * dx + dy * dy + 1), i = (y * SIZE + x) * 4;
      normal[i] = (dx / length * 0.5 + 0.5) * 255;
      normal[i + 1] = (dy / length * 0.5 + 0.5) * 255;
      normal[i + 2] = (1 / length * 0.5 + 0.5) * 255;
      normal[i + 3] = 255;
    }
  }
  const map = asTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap: asTexture(normal) };
}

function asTexture(data) {
  const texture = new THREE.DataTexture(data, SIZE, SIZE);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const cuts = {};
const CUTS = { slabs: [slabs, 3.4], blocks: [blocks, 3.6], cobbles: [cobbles, 3] };
const cutOf = (name) => (cuts[name] ??= cut(...CUTS[name]));

/* --- The material --------------------------------------------------------- */

// How each stone is laid. "cell": one slab a cell, chosen by the instance.
// "world": the picture runs on from cell to cell, over the top and down the
// front, so courses line up along a wall.
const LAID = {
  floor: { cut: "slabs", by: "cell" },
  rubble: { cut: "cobbles", by: "world" },
  wall: { cut: "blocks", by: "world" },
  wallCap: { cut: "slabs", by: "cell" },
  pillar: { cut: "blocks", by: "world" },
};

export function createStone(kind, color, site) {
  const laid = LAID[kind];
  const { map, normalMap } = cutOf(laid.cut);
  const material = new THREE.MeshStandardMaterial({ color, map, normalMap, roughness: 0.92, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, site.uniforms);
    const place = laid.by === "cell"
      ? "vec2 laid = (position.xy + 0.5) * 0.5 + pick * 0.5;"
      : "vec3 way = abs(normal); vec2 laid = (way.z > 0.5 ? spot.xy : way.y > 0.5 ? spot.xz : spot.yz) * 0.5;";
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpot;\n${laid.by === "cell" ? "attribute vec2 pick;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec3 spot = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vSpot = spot;
        ${place}
        vMapUv = laid;
        vNormalMapUv = laid;`);
    // The painted brightness of a place you only remember is here rather than in
    // a lamp, so no flame has to be burning for you to picture it.
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <emissivemap_fragment>", `
        float recalled = 1.0 - smoothstep(0.3, 0.8, texture2D(uKnown, vec2(vSpot.x, -vSpot.y) / uMapSize).r);
        totalEmissiveRadiance += vec3(0.020, 0.027, 0.043) * relief * recalled * ${kind === "floor" || kind === "rubble" ? "1.5" : "0.8"};`)
      .replace("#include <common>", `#include <common>
        varying vec3 vSpot;
        uniform sampler2D uSite, uKnown;
        uniform vec2 uMapSize;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec4 site = texture2D(uSite, vec2(vSpot.x, -vSpot.y) / uMapSize);
        float relief = dot(sampledDiffuseColor.rgb, vec3(0.333));
        // Shade gathers where the floor meets a wall, and at the foot of the wall.
        diffuseColor.rgb *= ${kind === "floor" || kind === "rubble"
          ? "mix(0.34, 1.0, site.r)" : "mix(0.5, 1.0, smoothstep(0.0, 0.42, vSpot.z))"};
        // Moss starts in the joints and only later covers the faces.
        float moss = smoothstep(0.5, 0.78, site.g + (0.5 - relief) * 0.55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.098, 0.118, 0.058) * (0.45 + relief * 1.5), moss * 0.85);
        // Wet stone is darker, and shines.
        diffuseColor.rgb *= 1.0 - 0.42 * site.b;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.3, site.b * (1.0 - moss));`);
  };
  material.customProgramCacheKey = () => `crawlspace-stone-${kind}`;
  return material;
}
