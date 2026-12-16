/* mesh-simplify.mjs — fast pure-JS quadric-error vertex clustering for 3D meshes.
 *
 * Keeps Workbench responsive under its 100k-triangle import budget without needing
 * external C++/WASM libraries. Pure math: zero DOM or Three.js dependencies.
 */

function solveCellQuadric(q, avgX, avgY, avgZ, cMinX, cMinY, cMinZ, cMaxX, cMaxY, cMaxZ) {
  // Symmetric 3x3 matrix A from 10-element packed plane quadric Q:
  // [a00 a01 a02]   [q0 q1 q2]
  // [a01 a11 a12] = [q1 q4 q5]   with RHS -b = -[q3, q6, q8]
  // [a02 a12 a22]   [q2 q5 q7]
  const a00 = q[0], a01 = q[1], a02 = q[2];
  const a11 = q[4], a12 = q[5], a22 = q[7];
  const b0 = -q[3], b1 = -q[6], b2 = -q[8];

  const c00 = a11 * a22 - a12 * a12;
  const c01 = a02 * a12 - a01 * a22;
  const c02 = a01 * a12 - a02 * a11;
  const det = a00 * c00 + a01 * c01 + a02 * c02;

  if (Math.abs(det) > 1e-8) {
    const c11 = a00 * a22 - a02 * a02;
    const c12 = a01 * a02 - a00 * a12;
    const c22 = a00 * a11 - a01 * a01;
    const x = (c00 * b0 + c01 * b1 + c02 * b2) / det;
    const y = (c01 * b0 + c11 * b1 + c12 * b2) / det;
    const z = (c02 * b0 + c12 * b1 + c22 * b2) / det;
    const padX = Math.max(1e-4, cMaxX - cMinX);
    const padY = Math.max(1e-4, cMaxY - cMinY);
    const padZ = Math.max(1e-4, cMaxZ - cMinZ);
    if (
      Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) &&
      x >= cMinX - padX && x <= cMaxX + padX &&
      y >= cMinY - padY && y <= cMaxY + padY &&
      z >= cMinZ - padZ && z <= cMaxZ + padZ
    ) {
      return [x, y, z];
    }
  }
  return [avgX, avgY, avgZ];
}

function clusterAtGrid(vertices, triangles, minX, minY, minZ, span, grid) {
  const nVerts = vertices.length / 3;
  const nTris = triangles.length / 3;
  const step = span / grid;
  const invStep = 1 / step;
  const stride = grid + 1;

  const cellMap = new Map();
  const vertCell = new Int32Array(nVerts);
  const sumsX = [];
  const sumsY = [];
  const sumsZ = [];
  const counts = [];
  const quadrics = [];

  for (let v = 0; v < nVerts; v++) {
    const vx = vertices[v * 3], vy = vertices[v * 3 + 1], vz = vertices[v * 3 + 2];
    const gx = Math.min(grid, Math.max(0, Math.floor((vx - minX) * invStep)));
    const gy = Math.min(grid, Math.max(0, Math.floor((vy - minY) * invStep)));
    const gz = Math.min(grid, Math.max(0, Math.floor((vz - minZ) * invStep)));
    const key = (gz * stride + gy) * stride + gx;
    let cid = cellMap.get(key);
    if (cid === undefined) {
      cid = counts.length;
      cellMap.set(key, cid);
      sumsX.push(0);
      sumsY.push(0);
      sumsZ.push(0);
      counts.push(0);
      quadrics.push(new Float64Array(10));
    }
    vertCell[v] = cid;
    sumsX[cid] += vx;
    sumsY[cid] += vy;
    sumsZ[cid] += vz;
    counts[cid] += 1;
  }

  for (let t = 0; t < nTris; t++) {
    const i0 = triangles[t * 3], i1 = triangles[t * 3 + 1], i2 = triangles[t * 3 + 2];
    const c0 = vertCell[i0], c1 = vertCell[i1], c2 = vertCell[i2];
    if (c0 === c1 && c1 === c2) continue;

    const ax = vertices[i0 * 3], ay = vertices[i0 * 3 + 1], az = vertices[i0 * 3 + 2];
    const ux = vertices[i1 * 3] - ax, uy = vertices[i1 * 3 + 1] - ay, uz = vertices[i1 * 3 + 2] - az;
    const vx = vertices[i2 * 3] - ax, vy = vertices[i2 * 3 + 1] - ay, vz = vertices[i2 * 3 + 2] - az;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    const len = Math.hypot(cx, cy, cz);
    if (!(len > 1e-12)) continue;
    const nx = cx / len, ny = cy / len, nz = cz / len;
    const d = -(nx * ax + ny * ay + nz * az);
    const areaWeight = len * 0.5;

    const qVals = [
      nx * nx * areaWeight, nx * ny * areaWeight, nx * nz * areaWeight, nx * d * areaWeight,
      ny * ny * areaWeight, ny * nz * areaWeight, ny * d * areaWeight,
      nz * nz * areaWeight, nz * d * areaWeight,
      d * d * areaWeight,
    ];
    for (const cid of [c0, c1, c2]) {
      const q = quadrics[cid];
      for (let k = 0; k < 10; k++) q[k] += qVals[k];
    }
  }

  const keptTris = [];
  const usedCells = new Int32Array(counts.length).fill(-1);
  let nextOutVert = 0;

  for (let t = 0; t < nTris; t++) {
    const a = vertCell[triangles[t * 3]];
    const b = vertCell[triangles[t * 3 + 1]];
    const c = vertCell[triangles[t * 3 + 2]];
    if (a === b || b === c || a === c) continue;
    if (usedCells[a] < 0) usedCells[a] = nextOutVert++;
    if (usedCells[b] < 0) usedCells[b] = nextOutVert++;
    if (usedCells[c] < 0) usedCells[c] = nextOutVert++;
    keptTris.push(usedCells[a], usedCells[b], usedCells[c]);
  }

  const outVerts = new Float32Array(nextOutVert * 3);
  for (const [key, cid] of cellMap.entries()) {
    const outIdx = usedCells[cid];
    if (outIdx < 0) continue;
    const n = counts[cid];
    const avgX = sumsX[cid] / n, avgY = sumsY[cid] / n, avgZ = sumsZ[cid] / n;
    const gx = key % stride;
    const gy = Math.floor(key / stride) % stride;
    const gz = Math.floor(key / (stride * stride));
    const x0 = minX + gx * step, y0 = minY + gy * step, z0 = minZ + gz * step;
    const [px, py, pz] = solveCellQuadric(quadrics[cid], avgX, avgY, avgZ, x0, y0, z0, x0 + step, y0 + step, z0 + step);
    outVerts[outIdx * 3] = px;
    outVerts[outIdx * 3 + 1] = py;
    outVerts[outIdx * 3 + 2] = pz;
  }

  return { vertices: outVerts, triangles: Uint32Array.from(keptTris) };
}

export function simplifyMesh(vertices, triangles, targetTriangles = 85000) {
  const originalTriangles = Math.floor(triangles.length / 3);
  if (originalTriangles <= targetTriangles || originalTriangles < 4) {
    return { vertices, triangles, originalTriangles, simplifiedTriangles: originalTriangles, simplified: false };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i], y = vertices[i + 1], z = vertices[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-6);

  let lo = 4;
  let hi = 512;
  let best = null;

  for (let iter = 0; iter < 8 && lo <= hi; iter++) {
    const mid = (lo + hi) >> 1;
    const candidate = clusterAtGrid(vertices, triangles, minX, minY, minZ, span, mid);
    const triCount = candidate.triangles.length / 3;
    if (triCount > 0 && triCount <= targetTriangles) {
      best = candidate;
      lo = mid + 1;
    } else if (triCount === 0) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (!best) best = clusterAtGrid(vertices, triangles, minX, minY, minZ, span, 4);
  return {
    vertices: best.vertices,
    triangles: best.triangles,
    originalTriangles,
    simplifiedTriangles: best.triangles.length / 3,
    simplified: true,
  };
}

export function simplifySoup(soup, targetTriangles = 85000) {
  const n = Math.floor(soup.length / 9);
  const vertices = new Float32Array(n * 9);
  const triangles = new Uint32Array(n * 3);
  vertices.set(soup.subarray(0, n * 9));
  for (let i = 0; i < triangles.length; i++) triangles[i] = i;
  const res = simplifyMesh(vertices, triangles, targetTriangles);
  const out = new Float32Array(res.triangles.length * 3);
  for (let i = 0; i < res.triangles.length; i++) {
    const vi = res.triangles[i] * 3;
    out[i * 3] = res.vertices[vi];
    out[i * 3 + 1] = res.vertices[vi + 1];
    out[i * 3 + 2] = res.vertices[vi + 2];
  }
  return out;
}
