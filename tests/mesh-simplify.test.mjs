import test from 'node:test';
import assert from 'node:assert/strict';
import { simplifyMesh } from '../assets/js/mesh-simplify.mjs';

function makeUvSphere(latSteps = 100, lonSteps = 100, radius = 25) {
  const verts = [];
  const tris = [];
  for (let i = 0; i <= latSteps; i++) {
    const theta = (Math.PI * i) / latSteps;
    const sinT = Math.sin(theta), cosT = Math.cos(theta);
    for (let j = 0; j <= lonSteps; j++) {
      const phi = (2 * Math.PI * j) / lonSteps;
      verts.push(radius * sinT * Math.cos(phi), radius * sinT * Math.sin(phi), radius * cosT);
    }
  }
  const row = lonSteps + 1;
  for (let i = 0; i < latSteps; i++) {
    for (let j = 0; j < lonSteps; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      tris.push(a, b, d, b, c, d);
    }
  }
  return { vertices: Float32Array.from(verts), triangles: Uint32Array.from(tris) };
}

test('simplifyMesh reduces dense sphere below target while preserving valid geometry and bounds', () => {
  const { vertices, triangles } = makeUvSphere(100, 100, 25); // 20,000 triangles
  const res = simplifyMesh(vertices, triangles, 3000);

  assert.equal(res.simplified, true);
  assert.equal(res.originalTriangles, 20000);
  assert.ok(res.simplifiedTriangles <= 3000 && res.simplifiedTriangles > 400, `got ${res.simplifiedTriangles}`);

  const nv = res.vertices.length / 3;
  for (let i = 0; i < res.vertices.length; i++) assert.ok(Number.isFinite(res.vertices[i]));
  for (let t = 0; t < res.triangles.length; t += 3) {
    const a = res.triangles[t], b = res.triangles[t + 1], c = res.triangles[t + 2];
    assert.ok(a < nv && b < nv && c < nv);
    assert.ok(a !== b && b !== c && a !== c);
  }

  let maxR = 0;
  for (let i = 0; i < res.vertices.length; i += 3) {
    maxR = Math.max(maxR, Math.hypot(res.vertices[i], res.vertices[i + 1], res.vertices[i + 2]));
  }
  assert.ok(Math.abs(maxR - 25) < 2.5, `expected radius near 25, got ${maxR}`);
});

test('simplifyMesh leaves meshes under target untouched', () => {
  const { vertices, triangles } = makeUvSphere(10, 10, 10); // 200 triangles
  const res = simplifyMesh(vertices, triangles, 5000);
  assert.equal(res.simplified, false);
  assert.equal(res.simplifiedTriangles, 200);
  assert.equal(res.vertices, vertices);
});
