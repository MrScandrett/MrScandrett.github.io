// Static props use 3 unsigned 16-bit coordinates and 3 sRGB bytes per vertex.
// Keep one mesh per distinct asset in the level. Instances carry just the key.
export const MAX_FACES = 20000;
export function checkProp(asset) {
  const data = asset?.data;
  if (typeof data !== 'string' || !data.length || data.length > MAX_FACES * 36 ||
      data.length % 36 || /[^a-zA-Z0-9+/]/.test(data) ||
      !Array.isArray(asset.ratio) || asset.ratio.length !== 3 ||
      !asset.ratio.every(n => Number.isFinite(n) && n >= 0 && n <= 1) || Math.max(...asset.ratio) !== 1)
    throw new Error('Invalid prop geometry.');
  return { name: String(asset.name || 'Model').slice(0, 48), ratio: [...asset.ratio], data };
}

export function propGeometry(T, asset, size) {
  const raw = atob(asset.data), count = raw.length / 9;
  const points = new Float32Array(count * 3), colors = new Float32Array(count * 3);
  const color = new T.Color();
  for (let i = 0; i < count; i++) {
    const offset = i * 9;
    for (let j = 0; j < 3; j++) {
      const k = offset + 2 * j;
      points[3*i+j] = ((raw.charCodeAt(k) * 256 + raw.charCodeAt(k+1)) / 65535 - .5) * size[j];
    }
    color.setRGB(raw.charCodeAt(offset+6)/255, raw.charCodeAt(offset+7)/255, raw.charCodeAt(offset+8)/255, T.SRGBColorSpace);
    color.toArray(colors, 3*i);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(points, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function bakeProp(T, root, name) {
  const p = new T.Vector3(), bounds = new T.Box3(), color = new T.Color();
  const xyz = [], rgb = [];
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    if (mesh.isInstancedMesh || mesh.isSkinnedMesh) throw new Error('Export a static mesh without bones or instances.');
    const g = mesh.geometry, pos = g.attributes.position, tint = g.attributes.color;
    const count = g.index?.count ?? pos?.count;
    if (!count || count % 3 || xyz.length / 9 + count / 3 > MAX_FACES)
      throw new Error('Use a triangular mesh with at most 20,000 faces.');
    const flip = mesh.matrixWorld.determinant() < 0;
    for (let i = 0; i < count; i++) {
      const k = flip ? i + [0,1,-1][i%3] : i;
      const index = g.index ? g.index.getX(k) : k;
      p.fromBufferAttribute(pos, index).applyMatrix4(mesh.matrixWorld);
      if (!Number.isFinite(p.x + p.y + p.z)) throw new Error('Invalid vertex.');
      bounds.expandByPoint(p); xyz.push(p.x,p.y,p.z);
      const material = Array.isArray(mesh.material) ? mesh.material[g.groups.find(group => i >= group.start && i < group.start + group.count)?.materialIndex ?? 0] : mesh.material;
      if (tint) color.fromBufferAttribute(tint, index); else color.set(0xffffff);
      if (material?.color) color.multiply(material.color);
      color.convertLinearToSRGB();
      rgb.push(color.r,color.g,color.b);
    }
  });
  const span = bounds.getSize(p).toArray(), longest = Math.max(...span), min = bounds.min.toArray();
  if (!longest || !Number.isFinite(longest)) throw new Error('No usable surface found.');
  const bytes = new Uint8Array(xyz.length * 3);
  for (let i = 0; i < xyz.length; i++) {
    const axis = i % 3, at = Math.floor(i/3)*9;
    const n = span[axis] ? Math.round(65535 * (xyz[i] - min[axis]) / span[axis]) : 32768;
    bytes[at+2*axis] = n >> 8; bytes[at+2*axis+1] = n & 255;
    bytes[at+6+axis] = Math.round(255 * Math.max(0, Math.min(1, rgb[i])));
  }
  let data = '';
  for (let i=0; i<bytes.length; i+=24576) data += btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return checkProp({ name, ratio: span.map(n => n/longest), data });
}
