import { THREE, DRACOLoader, GLTFLoader, MeshoptDecoder } from '../../vendor/three-bundle.min.js';
import { bounds, cleanTriangles, edgeReport, orientOutward, placeOnBed, yUpToZUp } from '../fab-io.mjs';
import { potProfile, volumeMesh } from './clay-core.mjs';

export const MAX_TRIANGLES = 150000;

function radialFactor(pot, y, angle) {
  const { wobble = 0, pinches = [], bands = [], height } = pot;
  const local = pinches.reduce((sum, mark) => {
    const vertical = (y / height - mark.at) / mark.range;
    const angular = 1 - Math.cos(angle - mark.angle);
    return sum + mark.depth * Math.exp(-2.2 * vertical ** 2 - 5 * angular);
  }, 0);
  const cord = bands.reduce((sum, band) => {
    if (band.style !== 'cord') return sum;
    const t = y / height;
    const w = Math.exp(-((t - band.at) ** 2) / (2 * (0.028 / height) ** 2));
    return sum + Math.sin(angle * 36 + y * 58) * Math.abs(band.depth) * 0.55 * w;
  }, 0);
  const wFactor = wobble ? wobble * (0.52 * Math.cos(angle + y) + 0.26 * Math.sin(3 * angle + y * 2)) : 0;
  return 1 + wFactor + cord + Math.max(-0.26, Math.min(0.26, local));
}

function applyRadialDeformation(geometry, pot) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (x === 0 && z === 0) continue;
    const angle = Math.atan2(x, z);
    const factor = radialFactor(pot, y, angle);
    p.setXYZ(i, x * factor, y, z * factor);
  }
  geometry.computeVertexNormals();
}

function buildCapTriangles(profile, pot, side) {
  const phi = side > 0 ? Math.PI / 2 : 3 * Math.PI / 2;
  const contour = [];
  for (const [r, y] of profile) {
    const scaledR = r > 0 ? r * radialFactor(pot, y, phi) : 0;
    const prev = contour.at(-1);
    if (!prev || Math.hypot(scaledR - prev.x, y - prev.y) > 1e-4) {
      contour.push(new THREE.Vector2(scaledR, y));
    }
  }
  if (contour.length > 2 && Math.hypot(contour[0].x - contour.at(-1).x, contour[0].y - contour.at(-1).y) < 1e-4) {
    contour.pop();
  }
  if (contour.length < 3) return [];
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  const out = [];
  for (const [ia, ib, ic] of faces) {
    const a = contour[ia], b = contour[ib], c = contour[ic];
    const ax = side * a.x, ay = a.y;
    const bx = side * b.x, by = b.y;
    const cx = side * c.x, cy = c.y;
    const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(cross) < 1e-9) continue;
    if (cross > 0) out.push(ax, ay, 0, bx, by, 0, cx, cy, 0);
    else out.push(ax, ay, 0, cx, cy, 0, bx, by, 0);
  }
  return out;
}

export function potGeometry(pot, { cutaway = false } = {}) {
  const { profile, wobble } = potProfile(pot);
  const vectors = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const hasCord = Array.isArray(pot.bands) && pot.bands.some(b => b.style === 'cord');
  if (!cutaway) {
    const geometry = new THREE.LatheGeometry(vectors, 112);
    if (wobble || pot.pinches.length || hasCord) applyRadialDeformation(geometry, pot);
    return geometry;
  }
  const lathe = new THREE.LatheGeometry(vectors, 56, Math.PI / 2, Math.PI);
  applyRadialDeformation(lathe, pot);
  const back = lathe.index ? lathe.toNonIndexed() : lathe;
  if (back !== lathe) lathe.dispose();
  const backPos = back.attributes.position.array;
  const backNorm = back.attributes.normal.array;
  const capVerts = [...buildCapTriangles(profile, pot, 1), ...buildCapTriangles(profile, pot, -1)];
  const backCount = backPos.length / 3;
  const capCount = capVerts.length / 3;
  const totalVerts = backCount + capCount;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const cutMask = new Float32Array(totalVerts);
  positions.set(backPos, 0);
  normals.set(backNorm, 0);
  positions.set(capVerts, backPos.length);
  for (let i = 0; i < capCount; i++) {
    normals[(backCount + i) * 3 + 2] = 1;
    cutMask[backCount + i] = 1;
  }
  back.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('cutMask', new THREE.BufferAttribute(cutMask, 1));
  return geometry;
}

export function clayGeometry(field, precise = false) {
  const surface = volumeMesh(field, precise);
  if (!surface) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(surface.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(surface.normals, 3));
  geometry.setIndex(new THREE.BufferAttribute(surface.index, 1));
  return geometry;
}

function triangles(geometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const result = Float32Array.from(flat.attributes.position.array);
  if (flat !== geometry) flat.dispose();
  return result;
}


export async function readGlb(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error('Choose a self-contained GLB file.');
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
  if ([...(json.images || []), ...(json.buffers || [])].some(item => item.uri && !item.uri.startsWith('data:'))) {
    throw new Error('Choose a self-contained GLB with embedded geometry and images.');
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const draco = new DRACOLoader().setDecoderPath(new URL('../../vendor/draco/', import.meta.url).href);
  loader.setDRACOLoader(draco);
  let scene;
  try {
    ({ scene } = await loader.parseAsync(buffer, ''));
  } finally {
    draco.dispose();
  }
  scene.updateMatrixWorld(true);
  const soup = [];
  const point = new THREE.Vector3();
  try {
    scene.traverseVisible(object => {
      if (!object.isMesh) return;
      const { geometry, matrixWorld } = object;
      const attribute = geometry.attributes.position;
      const index = geometry.index;
      const count = index ? index.count : attribute.count;
      if (soup.length / 9 + count / 3 > MAX_TRIANGLES) throw new Error('Simplify the model to 150,000 triangles or fewer and try again.');
      if (object.isInstancedMesh) throw new Error('Apply the instances in your 3D editor before exporting the GLB.');
      for (let i = 0; i < count; i++) {
        point.fromBufferAttribute(attribute, index ? index.getX(i) : i).applyMatrix4(matrixWorld);
        soup.push(point.x, point.y, point.z);
      }
    });
    if (!soup.length) throw new Error('This GLB has no mesh surface.');
    return { positions: Float32Array.from(soup), up: 'y', mm: 1000 };
  } finally {
    scene.traverse(object => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
    });
  }
}

export function prepareClayImport(data) {
  if (data.positions.length / 9 > MAX_TRIANGLES) throw new Error('Simplify the model to 150,000 triangles or fewer and try again.');
  const span = Math.max(...bounds(data.positions).size);
  const positions = cleanTriangles(data.positions, span * span * 1e-12);
  const printMesh = data.up === 'y' ? yUpToZUp(positions) : positions;
  if (!printMesh.length || !edgeReport(printMesh, span * 1e-6).watertight) {
    throw new Error('The model needs a closed surface with consistent face direction. Repair it in your 3D editor and try again.');
  }
  return { positions, heightMm: bounds(printMesh).size[2] * data.mm };
}

export function printableClay(geometry, heightMm) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const factor = heightMm / (max.y - min.y);
  const pos = triangles(geometry);
  for (let i = 0; i < pos.length; i++) pos[i] *= factor;
  return placeOnBed(orientOutward(cleanTriangles(yUpToZUp(pos))));
}

export function prepareClayExport(geometry, heightMm, field) {
  const printable = printableClay(geometry, heightMm);
  const edges = edgeReport(printable);
  const refined = field && !edges.watertight ? clayGeometry(field, true) : null;
  if (!refined) return { printable, edges, refined };
  const surface = printableClay(refined, heightMm);
  return { printable: surface, edges: edgeReport(surface), refined };
}

export async function clayGlb(geometry, sourceMaterial, heightMm, name) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const factor = heightMm / ((max.y - min.y) * 1000);
  const copy = geometry.clone();
  const material = sourceMaterial.clone();
  try {
    copy.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
    copy.scale(factor, factor, factor);
    const mesh = new THREE.Mesh(copy, material);
    mesh.name = name;
    const { GLTFExporter } = await import('../../vendor/three-extras.min.js');
    return await new GLTFExporter().parseAsync(mesh, { binary: true });
  } finally {
    copy.dispose();
    material.dispose();
  }
}
