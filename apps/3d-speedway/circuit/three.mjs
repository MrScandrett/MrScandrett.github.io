// The site's shared copy of Three.js. It is found from the built copy in apps/3d-speedway/circuit/, three folders down.
const site = new URL('../../../', import.meta.url);
export const { THREE } = await import(new URL('assets/vendor/three-bundle.min.js', site).href);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The same run of random numbers every time, as in Moriah's original road. */
export function randomFor(seed) {
  let state = (seed * 1597334677) >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Join simple shapes into one coloured mesh. Each part: [geometry, colour, x, y, z, rx, ry, rz]. */
export function join(parts) {
  const position = [], normal = [], color = [], c = new THREE.Color(), move = new THREE.Object3D();
  for (const [geo, tint, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
    move.position.set(x, y, z); move.rotation.set(rx, ry, rz); move.updateMatrix();
    const flat = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(move.matrix);
    c.set(tint);
    for (const v of flat.attributes.position.array) position.push(v);
    for (const v of flat.attributes.normal.array) normal.push(v);
    for (let i = 0; i < flat.attributes.position.count; i++) color.push(c.r, c.g, c.b);
    flat.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return out;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

/** A texture painted on a canvas. */
export function paint(w, h, draw, repeat = false) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
