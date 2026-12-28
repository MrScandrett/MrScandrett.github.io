// The site's Game Studio 3D engine and Three.js. They are found from the built copy in apps/doms-folder/arena/, three folders down.
const site = new URL('../../../', import.meta.url), studio = (file) => import(new URL(`assets/js/rosetta3d/${file}.mjs`, site).href);
export const studioPage = new URL('game-studio.html?build', site).href;
export const { THREE } = await import(new URL('assets/vendor/three-bundle.min.js', site).href);
export const [{ createWorld, createCharacter }, { validateScene }, { packLand }, { toFile }, { createCamera }, { createLevelView }, { createLightView }] =
  await Promise.all(['controller', 'scene', 'terrain', 'scene-edit', 'camera', 'level-view', 'light-view'].map(studio));

/** Paint a shape from `low` at its bottom to `high` at its top, like the fades in Dom's creature art. */
export function tint(geometry, high, low = high) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, a = new THREE.Color(high), b = new THREE.Color(low), c = new THREE.Color(), out = new Float32Array(p.count * 3);
  g.computeBoundingBox(); const { min, max } = g.boundingBox;
  for (let i = 0; i < p.count; i++) c.lerpColors(b, a, (p.getY(i) - min.y) / (max.y - min.y || 1)).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
}
/** Join painted shapes into one. Each: [shape, x, y, z, rx, ry, rz]. */
export function join(list) {
  const pos = [], nor = [], col = [], o = new THREE.Object3D();
  for (const [g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of list) {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.updateMatrix(); const f = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(o.matrix);
    for (const v of f.attributes.position.array) pos.push(v); for (const v of f.attributes.normal.array) nor.push(v); for (const v of f.attributes.color.array) col.push(v); f.dispose();
  }
  const out = new THREE.BufferGeometry(); for (const [name, list2] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(name, new THREE.Float32BufferAttribute(list2, 3)); return out;
}
export function paint(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
