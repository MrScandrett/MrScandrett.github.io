/* The item a student shapes in lesson 4: the Forge preview and the runner both build it here, so what you make is what you collect. */
function makeTexture(THREE, kind, color) {
  if (kind === 'smooth') return null;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = canvas.height = 128;
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.globalAlpha = 0.28; g.strokeStyle = '#071e2c'; g.fillStyle = '#ffffff'; g.lineWidth = 7;
  const line = (ax, ay, bx, by) => { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
  if (kind === 'stripes') for (let x = -128; x < 256; x += 34) line(x, 128, x + 128, 0);
  if (kind === 'grid') { g.lineWidth = 3; for (let p = 0; p <= 128; p += 24) { line(p, 0, p, 128); line(0, p, 128, p); } }
  if (kind === 'stone') for (let i = 0; i < 90; i += 1) { g.beginPath(); g.arc((i * 47) % 128, (i * 83) % 128, 1 + (i % 5), 0, Math.PI * 2); g.fill(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

export const normalizeShape = (shape) => ({ diamond: 'crystal', coin: 'sphere', key: 'capsule' })[shape] || shape;

function geometryFor(THREE, shape) {
  const mapped = normalizeShape(shape);
  if (mapped === 'sphere') return new THREE.SphereGeometry(0.95, 32, 20);
  if (mapped === 'cube') return new THREE.BoxGeometry(1.58, 1.58, 1.58, 2, 2, 2);
  if (mapped === 'capsule') return new THREE.CapsuleGeometry(0.64, 0.96, 10, 24);
  if (mapped === 'ring') return new THREE.TorusGeometry(0.8, 0.27, 16, 42);
  return new THREE.OctahedronGeometry(1.12, 0);
}

/* style: { shape, detail, color, texture, roughness, glow }. Returns { group, halo, dispose() }; the caller sets the size and turn. */
export function buildCollectible(THREE, style) {
  const group = new THREE.Group(), map = makeTexture(THREE, style.texture, style.color);
  const paint = (color, detail) => new THREE.MeshStandardMaterial({
    color, map: detail ? null : map,
    roughness: detail ? 0.2 : style.roughness,
    metalness: detail ? 0.65 : Math.max(0.1, 0.52 - style.roughness * 0.35),
    emissive: style.glow ? new THREE.Color(color).multiplyScalar(detail ? 0.28 : 0.16) : new THREE.Color(0x000000),
    emissiveIntensity: style.glow ? 1.35 : 0,
  });
  const body = new THREE.Mesh(geometryFor(THREE, style.shape), paint(style.color, false));
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  let halo = null;
  if (style.detail === 'halo') {
    halo = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.08, 12, 48), paint('#ffd166', true));
    halo.rotation.x = Math.PI / 2.7;
    group.add(halo);
  }
  if (style.detail === 'core') group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), paint('#ffffff', true)));
  if (style.detail === 'fins') {
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 4), paint('#ffd166', true));
      fin.position.x = side * 1.05;
      fin.rotation.z = side * -Math.PI / 2;
      group.add(fin);
    });
  }
  return { group, halo, dispose() { group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); group.removeFromParent(); map?.dispose(); } };
}
