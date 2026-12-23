/* rosetta3d/land-view.mjs: draws sculpted land, water and plants (terrain.mjs) with Three.js. Used by level-view.mjs.
 * The land's triangles are split exactly as terrain.mjs splits them, so what you see is what the feet stand on. */
import { GROUNDS, LOWEST, PLANTS, heightAt, readLand } from './terrain.mjs';

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

/* Several simple shapes, each with a colour, as one flat-shaded mesh. */
function merge(THREE, parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [shape, color, at = [0, 0, 0], scale = [1, 1, 1], turn = [0, 0, 0]] of parts) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale)));
    g.computeVertexNormals(); c.set(color);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    g.dispose(); shape.dispose();
  }
  const out = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  return out;
}
function blade(THREE, w, h) { return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, 0, h, 0], 3)); }
function plantShape(THREE, kind) {
  const ball = (r) => new THREE.IcosahedronGeometry(r, 1), post = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 7), cone = (r, h) => new THREE.ConeGeometry(r, h, 8);
  if (kind === 'pine') return merge(THREE, [[post(0.12, 0.18, 1.4), '#6b4a30', [0, 0.6, 0]], [cone(1.15, 1.9), '#2f6b3f', [0, 1.9, 0]], [cone(0.9, 1.7), '#37784a', [0, 2.9, 0]], [cone(0.6, 1.5), '#428655', [0, 3.9, 0]]]);
  if (kind === 'oak') return merge(THREE, [[post(0.17, 0.26, 2.2), '#6e5136', [0, 1, 0]], [ball(1.25), '#558a3c', [0, 3, 0], [1, 0.85, 1]], [ball(0.85), '#639a45', [0.8, 2.6, 0.3], [1, 0.85, 1]], [ball(0.8), '#4b7d36', [-0.7, 2.7, -0.4], [1, 0.85, 1]]]);
  if (kind === 'bush') return merge(THREE, [[ball(0.5), '#5a8c41', [0, 0.32, 0], [1, 0.8, 1]], [ball(0.36), '#6a9c4c', [0.36, 0.24, 0.12]], [ball(0.34), '#4e7d39', [-0.32, 0.22, -0.14]]]);
  if (kind === 'boulder') return merge(THREE, [[new THREE.DodecahedronGeometry(0.62), '#8b8985', [0, 0.28, 0], [1.05, 0.8, 0.95], [0.3, 0.5, 0.2]]]);
  const parts = [];
  if (kind === 'grass') for (let i = 0; i < 7; i++) parts.push([blade(THREE, 0.035, 0.42 + (i % 3) * 0.12), i % 2 ? '#86a94e' : '#6f9443', [Math.cos(i * 2.4) * 0.12, -0.03, Math.sin(i * 2.4) * 0.12], [1, 1, 1], [0.22 * Math.sin(i), i * 0.9, 0.22 * Math.cos(i)]]);
  else for (let i = 0; i < 4; i++) { const x = Math.cos(i * 1.8) * 0.15, z = Math.sin(i * 1.8) * 0.15, h = 0.24 + (i % 3) * 0.06; parts.push([blade(THREE, 0.02, h), '#5f8f3f', [x, -0.02, z], [1, 1, 1], [0, i, 0]], [new THREE.OctahedronGeometry(0.06), ['#f4d35e', '#ffffff', '#e07a9b', '#b28ae0'][i], [x, h, z], [1, 0.6, 1]]); }
  return merge(THREE, parts);
}
/* Speckled ground for playing; building uses the metre grid. Repeats every 4 m. */
function speckle(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = hash(i, 3); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.7})` : `rgba(0,0,0,${v * 0.16})`; g.fillRect(hash(i, 1) * 256, hash(i, 2) * 256, 2 + v * 5, 2 + hash(i, 4) * 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/* Ripples as a normal map: sums of waves that fit the tile, so there is no seam. */
function ripples(THREE) {
  const N = 128, data = new Uint8Array(N * N * 4), waves = [[1, 2, 0.3], [3, -1, 1.1], [-2, 3, 2.2], [5, 2, 4], [-4, -5, 0.8], [7, -3, 3]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let dx = 0, dy = 0;
    for (const [a, b, p] of waves) { const s = Math.cos((a * i + b * j) / N * Math.PI * 2 + p) / Math.hypot(a, b); dx += a * s; dy += b * s; }
    const l = Math.hypot(dx * 0.12, dy * 0.12, 1), k = (j * N + i) * 4;
    data[k] = (-dx * 0.12 / l + 1) * 127.5; data[k + 1] = (-dy * 0.12 / l + 1) * 127.5; data[k + 2] = (1 / l + 1) * 127.5; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export function createLandView(THREE, stage, grid) {
  const colors = GROUNDS.map((g) => { const c = new THREE.Color(g.color); return [c.r, c.g, c.b]; });
  const still = matchMedia('(prefers-reduced-motion: reduce)'), plants = new Map();
  let land = null, water = null, brush = null, editing = false, plain = null, drawn = {};

  function buildLand(l) {
    const n = l.row * l.row, position = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = [];
    for (let j = 0; j < l.row; j++) for (let i = 0; i < l.row; i++) { const k = j * l.row + i; position[k * 3] = uv[k * 2] = i * l.cell - l.half; position[k * 3 + 2] = uv[k * 2 + 1] = j * l.cell - l.half; }
    for (let j = 0; j < l.cells; j++) for (let i = 0; i < l.cells; i++) { const a = j * l.row + i, b = a + 1, c = a + l.row, d = c + 1; index.push(a, c, b, b, c, d); }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geometry.setIndex(index);
    plain ||= speckle(THREE);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: editing ? grid : plain }));
    mesh.receiveShadow = true; mesh.frustumCulled = false;
    // The cut edge of the land, so it reads as a solid slab from outside.
    const rim = []; for (let i = 0; i < l.cells; i++) rim.push(i); for (let j = 0; j < l.cells; j++) rim.push(j * l.row + l.cells); for (let i = l.cells; i > 0; i--) rim.push(l.cells * l.row + i); for (let j = l.cells; j > 0; j--) rim.push(j * l.row);
    const side = new THREE.BufferGeometry(), faces = [];
    side.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rim.length * 6), 3));
    rim.forEach((_, i) => { const a = i * 2, b = ((i + 1) % rim.length) * 2; faces.push(a, b, a + 1, b, b + 1, a + 1); }); side.setIndex(faces);
    const skirt = new THREE.Mesh(side, new THREE.MeshStandardMaterial({ color: '#7a6047', roughness: 1, flatShading: true, side: THREE.DoubleSide })); skirt.frustumCulled = false;
    mesh.add(skirt); stage.add(mesh);
    return { mesh, skirt, rim, cells: l.cells, cell: l.cell };
  }
  function dropLand() { if (!land) return; for (const m of [land.mesh, land.skirt]) { m.geometry.dispose(); m.material.dispose(); } land.mesh.removeFromParent(); land = null; }

  function drawLand(l) {
    if (land && (land.cells !== l.cells || land.cell !== l.cell)) dropLand();
    land ||= buildLand(l);
    const { position, normal, color } = land.mesh.geometry.attributes, p = position.array, n = normal.array, c = color.array, { heights: h, row, cells, cell, paint } = l;
    for (let j = 0, k = 0; j < row; j++) for (let i = 0; i < row; i++, k++) {
      p[k * 3 + 1] = h[k];
      const w = i ? k - 1 : k, e = i < cells ? k + 1 : k, u = j ? k - row : k, d = j < cells ? k + row : k;
      const nx = (h[w] - h[e]) / ((e - w) * cell), nz = (h[u] - h[d]) / ((d - u) / row * cell), len = 1 / Math.hypot(nx, 1, nz);
      n[k * 3] = nx * len; n[k * 3 + 1] = len; n[k * 3 + 2] = nz * len;
      const [r, g, b] = colors[paint[k]], tint = 0.93 + 0.14 * hash(i, j);   // a little unevenness keeps big fields from looking flat
      c[k * 3] = r * tint; c[k * 3 + 1] = g * tint; c[k * 3 + 2] = b * tint;
    }
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
    const s = land.skirt.geometry.attributes.position, q = s.array;
    land.rim.forEach((k, i) => { for (const o of [0, 3]) { q[i * 6 + o] = p[k * 3]; q[i * 6 + o + 1] = o ? LOWEST - 1 : h[k]; q[i * 6 + o + 2] = p[k * 3 + 2]; } });
    s.needsUpdate = true;
  }

  function drawPlants(level, l) {
    const list = level.plants || [], live = new Set(list.map((p) => p.kind)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
    for (const [kind, mesh] of plants) if (!live.has(kind)) mesh.count = 0;
    for (const { kind, at } of list) {
      const count = at.length / 3; let mesh = plants.get(kind);
      if (!mesh || mesh.instanceMatrix.count < count) {
        const geometry = mesh ? mesh.geometry : plantShape(THREE, kind), material = mesh ? mesh.material : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: /grass|flower/.test(kind) ? THREE.DoubleSide : THREE.FrontSide });
        if (mesh) { mesh.removeFromParent(); mesh.dispose(); }
        mesh = new THREE.InstancedMesh(geometry, material, Math.ceil(count * 1.5) + 32); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = !!PLANTS[kind].trunk || kind === 'bush';
        stage.add(mesh); plants.set(kind, mesh);
      }
      mesh.count = count;
      for (let i = 0; i < count; i++) {
        const x = at[i * 3], z = at[i * 3 + 1], size = at[i * 3 + 2];
        mesh.setMatrixAt(i, m.compose(v.set(x, l ? heightAt(l, x, z) : 0, z), q.setFromAxisAngle(up, hash(x, z) * 6.283), s.setScalar(size)));
        mesh.setColorAt(i, tint.setScalar(0.85 + hash(z, x) * 0.25));
      }
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    }
  }

  return {
    sync(level) {
      const l = level.terrain ? readLand(level.terrain) : null, moved = level.terrain !== drawn.terrain;
      if (moved) { if (l) drawLand(l); else dropLand(); }
      if (moved || level.plants !== drawn.plants) drawPlants(level, l);
      if (level.water && !water) {
        water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f7fa8', transparent: true, opacity: 0.74, roughness: 0.18, normalMap: ripples(THREE), side: THREE.DoubleSide, depthWrite: false }));
        water.receiveShadow = true; water.renderOrder = 1; stage.add(water);
      }
      if (water) { water.visible = !!level.water; if (level.water) water.position.y = level.water.level; }
      drawn = { terrain: level.terrain, plants: level.plants };
    },
    setEditing(on) { editing = on; if (land) land.mesh.material.map = on ? grid : plain; if (!on && brush) brush.visible = false; },
    animate(dt) { if (water?.visible && !still.matches) { const { offset } = water.material.normalMap; offset.x = (offset.x + dt * 0.05) % 1; offset.y = (offset.y + dt * 0.03) % 1; } },
    /* A ring lying on the ground where the brush will work, or none (null). */
    showBrush(at) {
      if (!brush) {
        if (!at) return;
        brush = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3)), new THREE.LineBasicMaterial({ color: '#ffb000', depthTest: false, transparent: true }));
        brush.frustumCulled = false; brush.renderOrder = 7; stage.add(brush);
      }
      brush.visible = !!at;
      if (!at) return;
      const p = brush.geometry.attributes.position, l = drawn.terrain ? readLand(drawn.terrain) : null;
      for (let i = 0; i < 64; i++) { const x = at.x + Math.cos(i * Math.PI / 32) * at.radius, z = at.z + Math.sin(i * Math.PI / 32) * at.radius; p.setXYZ(i, x, (l ? heightAt(l, x, z) : 0) + 0.06, z); }
      p.needsUpdate = true;
    },
  };
}
