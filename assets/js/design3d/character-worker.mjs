// Off-thread SDF evaluation + Surface Nets meshing for the humanoid character creator.
// THREE-free so it stays light, fast, and directly mirrors the synchronous path in geometry.mjs.
import { humanoidLayout, humanoidPrims, bodyField, headField, facialFeatures } from './humanoid.mjs';
import { meshField } from './body-field.mjs';

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function hexToLinearRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [
    srgbToLinear(((n >> 16) & 255) / 255),
    srgbToLinear(((n >> 8) & 255) / 255),
    srgbToLinear((n & 255) / 255)
  ];
}

function packMesh(m) {
  const positions = m.positions instanceof Float32Array ? m.positions.slice() : new Float32Array(m.positions);
  const normals = m.normals instanceof Float32Array ? m.normals.slice() : new Float32Array(m.normals);
  const colors = m.colors instanceof Float32Array ? m.colors.slice() : new Float32Array(m.colors);
  const indices = m.indices instanceof Uint32Array ? m.indices.slice() : new Uint32Array(m.indices);
  return { positions, normals, colors, indices };
}

let cachedBody = { key: null, mesh: null };
let cachedHead = { key: null, mesh: null, features: null };

self.addEventListener('message', (event) => {
  const { id, params, colors, bodyKey, headKey, bodyCell = 0.045, headCell = 0.02 } = event.data || {};
  try {
    const layout = humanoidLayout(params);
    const parts = humanoidPrims(params.hairPhysics ? { ...params, hair: 0 } : params, hexToLinearRgb, colors);
    const fullBodyKey = `${bodyCell}:${bodyKey}`;
    const fullHeadKey = `${headCell}:${headKey}`;
    const transfer = [];

    if (cachedBody.key !== fullBodyKey) {
      cachedBody = { key: fullBodyKey, mesh: meshField(bodyField(parts, layout, bodyCell)) };
    }
    if (cachedHead.key !== fullHeadKey) {
      const hf = headField(parts, layout, headCell);
      cachedHead = { key: fullHeadKey, mesh: meshField(hf), features: facialFeatures(hf, params, layout) };
    }

    const body = packMesh(cachedBody.mesh);
    const head = packMesh(cachedHead.mesh);
    for (const m of [body, head]) {
      transfer.push(m.positions.buffer, m.normals.buffer, m.colors.buffer, m.indices.buffer);
    }

    self.postMessage({
      id,
      bodyKey,
      headKey,
      bodyCell,
      headCell,
      body,
      head,
      features: cachedHead.features,
      layout
    }, transfer);
  } catch (error) {
    self.postMessage({ id, error: error?.message || String(error) });
  }
});
