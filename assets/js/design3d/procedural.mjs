export const layouts = ['Line', 'Grid', 'Ring', 'Spiral'];
export const shapes = ['Box', 'Cylinder', 'Cone', 'Imported mesh', 'Capped post', 'Fluted column', 'Crown finial', 'Spiral spindle', 'Picket', 'Barbed wire', 'Chain-link', 'Bollard', 'Obelisk', 'Lily point', 'Battlement', 'Stair tread', 'Crystal', 'Rolling terrain', 'Pebble field', 'Stepping-stone path', 'River stream', 'Bubbles', 'Steam', 'Fire'];
export const fields = ['Wave', 'Uniform', 'Ramp', 'Seeded random'];
export const presets = {
  Nature: {count: 24, spacing: 1, height: 2, variation: .8, layout: 1, width: .6, shape: 17, field: 3},
  Effects: {count: 30, spacing: 1, height: 3, variation: .7, layout: 0, width: .55, shape: 21, field: 3},
  Fence: {count: 8, spacing: .8, height: 2, variation: 0, layout: 0, width: .42, shape: 4, field: 1},
  Plaza: {count: 16, spacing: 1.1, height: 1, variation: .6, layout: 1, width: .78, shape: 5, field: 2},
  Crown: {count: 12, spacing: .8, height: 2.5, variation: .6, layout: 2, width: .72, shape: 6, field: 0},
  Spiral: {count: 24, spacing: .8, height: 1.8, variation: .7, layout: 3, width: .52, shape: 7, field: 3},
};

export const variants = {
  Nature: shapes.slice(17,21).map((name,i)=>[name,17+i]),
  Effects: shapes.slice(21).map((name,i)=>[name,21+i]),
  Fence: [['Capped posts',4], ['Picket fence',8], ['Barbed wire',9], ['Chain-link fence',10]],
  Plaza: [['Fluted colonnade',5], ['Bollard court',11], ['Obelisk garden',12]],
  Crown: [['Faceted finials',6], ['Lily points',13], ['Castle battlements',14]],
  Spiral: [['Twisted spindles',7], ['Rising steps',15], ['Crystal spiral',16]]
};

// Cross sections run from foot to tip in normalized (radius, height) pairs.
const profiles = [
  [[.48,0],[.48,.08],[.39,.11],[.37,.72],[.44,.74],[.44,.78],[.38,.8],[.5,.83],[.5,.86],[0,1]],
  [[.5,0],[.5,.08],[.45,.1],[.45,.14],[.34,.18],[.29,.77],[.34,.8],[.35,.84],[.45,.88],[.5,.91],[.5,1]],
  [[.48,0],[.48,.1],[.35,.14],[.25,.26],[.33,.31],[.34,.36],[.22,.41],[.42,.56],[.29,.7],[0,1]],
  [[.48,0],[.48,.09],[.32,.14],[.27,.22],[.37,.36],[.4,.5],[.34,.65],[.24,.78],[.28,.81],[.28,.85],[.2,.9],[0,1]]
];

export function detailedSource(THREE, shape) {
  const extra = {
    8: [4, [[.48,0],[.48,.84],[0,1]]],
    9: [10, [[.16,0],[.16,.96],[.12,1]]],
    10: [10, [[.16,0],[.16,.97],[0,1]]],
    11: [24, [[.5,0],[.5,.1],[.35,.14],[.35,.72],[.43,.76],[.43,.84],[.35,.87],[.27,.96],[0,1]]],
    12: [4, [[.5,0],[.5,.1],[.39,.14],[.31,.84],[0,1]]],
    13: [6, [[.44,0],[.3,.18],[.13,.34],[.46,.61],[.32,.76],[0,1]]],
    14: [4, [[.48,0],[.35,.1],[.35,.69],[.5,.76],[.5,1]]],
    15: [4, [[.17,0],[.17,.83],[.48,.86],[.5,.96],[.47,1]]],
    16: [5, [[.26,0],[.44,.13],[.39,.74],[0,1]]]
  };
  const profile = extra[shape]?.[1] ?? profiles[shape - 4];
  const segments = extra[shape]?.[0] ?? [4, 64, 8, 48][shape - 4];
  const points = [[0,0], ...profile];
  if (profile.at(-1)[0]) points.push([0,1]);
  const geometry = new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(r,y)), segments);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = position.getY(i);
    const angle = Math.atan2(x,z);
    let radius = Math.hypot(x,z);
    let rotation = angle;
    if (segments === 4) rotation += Math.PI / 4;
    if (shape === 5 && y >= .18 && y <= .77) radius *= .89 + .11 * Math.cos(16 * angle);
    if (shape === 7 && y >= .22 && y <= .78) {
      radius *= .83 + .17 * Math.cos(6 * angle);
      rotation += y * 2;
    }
    const depth = shape === 8 ? .32 : shape === 15 ? .56 : 1;
    position.setXYZ(i, radius * Math.sin(rotation), y, depth * radius * Math.cos(rotation));
  }
  // Split faces at the moldings so narrow ledges catch a distinct highlight.
  const faceted = geometry.toNonIndexed();
  faceted.computeVertexNormals();
  geometry.dispose();
  return faceted;
}

export function makeInstances(p) {
  const count = Math.round(p.count);
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const ringRadius = p.spacing / (2 * Math.sin(Math.PI / count));
  let seed = p.seed >>> 0;
  return Array.from({length: count}, (_, i) => {
    let x = (i - (count - 1) / 2) * p.spacing;
    let z = 0;
    let angle = 0;
    if (p.layout === 1) {
      x = (i % columns - (columns - 1) / 2) * p.spacing;
      z = (Math.floor(i / columns) - (rows - 1) / 2) * p.spacing;
    }
    if (p.layout === 2 || p.layout === 3) {
      angle = i * (p.layout === 2 ? 2 * Math.PI / count : Math.PI / 3);
      const radius = p.layout === 2 ? ringRadius : i * p.spacing / 3;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
    }
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const signals = [Math.sin(i * 1.4), 0, 2 * i / (count - 1) - 1, 2 * seed / 4294967296 - 1];
    return {x, z, yaw: p.twist * i * Math.PI / 180 - angle,
      height: Math.max(.02, p.height * (1 + p.variation * signals[p.field]))};
  });
}

export function describePattern(p) {
  if (p.shape >= 17) return shapes[p.shape] + (p.shape >= 21 ? ` · ${p.count} particles · rise ${p.height} units` : ` · ${p.count} stones · ground span ${(7.2*p.spacing).toFixed(2)} units`) + ` · seed ${p.seed}`;
  const instances = makeInstances(p);
  const span = axis => {
    const values = instances.map(item => item[axis]);
    return (Math.max(...values) - Math.min(...values)).toFixed(2);
  };
  const heights = instances.map(item => item.height);
  return `${layouts[p.layout]} · ${instances.length} × ${shapes[p.shape]} · ${fields[p.field]} field · center span ${span('x')} × ${span('z')} · height setting ${Math.min(...heights).toFixed(2)}–${Math.max(...heights).toFixed(2)} units`;
}

// One mesh with baked object transforms. Fit it inside a unit box, centered
// horizontally and resting at Y=0 so every generated copy sits on the grid.
export function importPatternSource(THREE, root) {
  root.updateMatrixWorld(true);
  const parts = [];
  let vertices = 0;
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    const {position} = mesh.geometry.attributes;
    const index = mesh.geometry.index;
    const count = index?.count ?? position.count;
    vertices += count;
    if (vertices > 4500) throw Error('Use an OBJ with at most 1,500 triangles.');
    if (count) parts.push({mesh, position, index, count});
  });
  if (!vertices || vertices % 3) throw Error('The OBJ needs triangle faces.');
  const point = new THREE.Vector3();
  const bounds = new THREE.Box3();
  const positions = [];
  for (const {mesh, position, index, count} of parts) {
    for (let i = 0; i < count; i++) {
      point.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
      if (![point.x, point.y, point.z].every(Number.isFinite)) throw Error('The OBJ contains invalid coordinates.');
      positions.push(point.x, point.y, point.z);
      bounds.expandByPoint(point);
    }
  }
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const width = Math.max(size.x, size.z) || size.y;
  if (!(width > 0) || !Number.isFinite(width) || !Number.isFinite(size.y)) throw Error('The OBJ needs finite dimensions.');
  // A flat source remains flat, while a solid source follows the height field.
  const normalized = positions.map((value, i) => {
    if (i % 3 === 1) return size.y ? (value - bounds.min.y) / size.y : 0;
    return (value - (i % 3 === 0 ? center.x : center.z)) / width;
  });
  if (!normalized.every(value => Number.isFinite(value) && Math.abs(value) <= 2)) throw Error('The OBJ could not be normalized.');
  return {positions: normalized, uv: []};
}
