// Web Worker for off-main-thread volcanic detail textures, terrain grid updates,
// vertex normals, and vegetation/settlement placement.
import { fbm, createSeededRandom } from './volcano-noise.mjs';
import {
  createVolcanoTerrain,
  computeGridNormals,
  generateDetailMapBuffers,
  SLOPE_EPS,
} from './volcano-terrain.mjs';
import { computeEnvironmentPlacements } from './volcano-physics.mjs';

let terrain = null;
let terrainSize = 0;
let grid = null;
let xs = null;
let zs = null;
let out = null;
const heightmaps = new Map();

function ensureGrid(size, segs) {
  if (!terrain || terrainSize !== size) {
    terrainSize = size;
    terrain = createVolcanoTerrain({ size, fbm });
  }
  const row = segs + 1;
  const count = row * row;
  if (!grid || grid.count !== count) {
    xs = new Float64Array(count);
    zs = new Float64Array(count);
    const half = size / 2;
    const step = size / segs;
    for (let iy = 0, i = 0; iy < row; iy++) {
      const z = iy * step - half;
      for (let ix = 0; ix < row; ix++, i++) {
        xs[i] = Math.fround(ix * step - half);
        zs[i] = Math.fround(z);
      }
    }
    grid = terrain.createTerrainGrid(xs, zs);
    out = { heights: new Float32Array(count), colors: new Float32Array(count * 3) };
  }
}

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'detailMaps') {
    const res = generateDetailMapBuffers(msg.size || 512, fbm);
    self.postMessage(
      { id: msg.id, type: 'detailMaps', ...res },
      [res.detailRgba.buffer, res.normalRgba.buffer, res.roughRgba.buffer]
    );
    return;
  }

  if (msg.type === 'terrain') {
    const { id, size, segs, vtype, stage, hmap, hmapKey, eruption, hasColormap, force, includeEnvironments, seed } = msg;
    if (hmap && hmapKey) {
      heightmaps.set(hmapKey, hmap);
    }
    const activeHmap = hmap || (hmapKey ? heightmaps.get(hmapKey) : null) || null;
    ensureGrid(size, segs);

    const { maxH, changed } = grid.update(
      { vtype, stage, hmap: activeHmap, eruption, hasColormap, force },
      out
    );

    const transfer = [];
    let heightsCopy = null;
    let colorsCopy = null;
    let normals = null;

    if (changed) {
      heightsCopy = new Float32Array(out.heights);
      colorsCopy = new Float32Array(out.colors);
      normals = computeGridNormals(heightsCopy, segs, size);
      transfer.push(heightsCopy.buffer, colorsCopy.buffer, normals.buffer);
    }

    let env = null;
    if (includeEnvironments) {
      let craterX = 0;
      let craterZ = 0;
      const heightAt = (x, z) => terrain.height(x, z, vtype, stage, activeHmap, eruption);
      if (eruption === 'sthelenr1980' && stage >= 0.15) {
        const breachF = Math.min(1, (stage - 0.15) / 0.15);
        craterZ = -1.4 * breachF;
      }
      const slopeAt = (x, z) => {
        const hL = heightAt(x - SLOPE_EPS, z);
        const hR = heightAt(x + SLOPE_EPS, z);
        const hD = heightAt(x, z - SLOPE_EPS);
        const hU = heightAt(x, z + SLOPE_EPS);
        return Math.hypot((hR - hL) / (SLOPE_EPS * 2), (hU - hD) / (SLOPE_EPS * 2));
      };
      env = computeEnvironmentPlacements({
        size,
        vtype,
        stage,
        hmap: activeHmap,
        eruption,
        maxH,
        craterX,
        craterZ,
        heightAt,
        slopeAt,
        random: createSeededRandom(seed || 19790824),
      });
      transfer.push(env.trees.buffer, env.houses.buffer);
    }

    self.postMessage(
      {
        id,
        type: 'terrain',
        maxH,
        changed,
        heights: heightsCopy,
        colors: colorsCopy,
        normals,
        trees: env ? env.trees : null,
        treeCount: env ? env.treeCount : 0,
        houses: env ? env.houses : null,
        houseCount: env ? env.houseCount : 0,
      },
      transfer
    );
  }
});
