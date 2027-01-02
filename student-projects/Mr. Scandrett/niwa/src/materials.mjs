/* materials.mjs: surfaces painted in code (no image files), and the weather that touches all of them: wind, snow, time. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';

export const shared = { uTime: { value: 0 }, uSnow: { value: 0 }, uWind: { value: 1 } };
const still = matchMedia('(prefers-reduced-motion: reduce)');
shared.uWind.value = still.matches ? 0 : 1;
still.addEventListener?.('change', () => { shared.uWind.value = still.matches ? 0 : 1; });

export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export function paint(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/* Tiling value noise, 0 to 1. */
export function noiseField(size, steps, seed) {
  const r = rng(seed), out = new Float32Array(size * size); let total = 0;
  for (const [cells, power] of steps) {
    const g = Float32Array.from({ length: cells * cells }, r), ease = (t) => t * t * (3 - 2 * t); total += power;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size * cells, v = y / size * cells, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j), at = (p, q) => g[((q + cells) % cells) * cells + (p + cells) % cells]; out[y * size + x] += power * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); }
  }
  return out.map((v) => v / total);
}
const grey = (field, size, lo = 0, hi = 255) => paint(size, size, (g) => { const d = g.createImageData(size, size); field.forEach((v, i) => { const k = lo + (hi - lo) * v; d.data.set([k, k, k, 255], i * 4); }); g.putImageData(d, 0, 0); }, { srgb: false, repeat: [1, 1] });

/* Snow settles on whatever faces the sky. */
function settle(shader, { snow = 1, sway = 0 }) {
  Object.assign(shader.uniforms, shared);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uTime, uWind;')
    .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      vec3 upN = objectNormal;
      #ifdef USE_INSTANCING
        upN = mat3( instanceMatrix ) * upN;
      #endif
      vUp = normalize( mat3( modelMatrix ) * upN ).y;`);
  if (sway) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        vec3 swayAt = instanceMatrix[3].xyz;
      #else
        vec3 swayAt = position;
      #endif
      transformed.x += uWind * ${sway.toFixed(4)} * ( sin( uTime * 1.3 + swayAt.x * 1.7 + swayAt.z ) + 0.5 * sin( uTime * 2.9 + swayAt.z * 3.1 ) ) * ( position.y + 0.3 );
      #include <project_vertex>`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uSnow;')
    .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9, 0.93, 0.97 ), uSnow * ${snow.toFixed(2)} * smoothstep( 0.35, 0.8, vUp ) );`);
}
export function outdoor(options, weather = {}) { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...options }); m.onBeforeCompile = (s) => settle(s, weather); m.customProgramCacheKey = () => `out${JSON.stringify(weather)}`; return m; }

const fine = noiseField(256, [[16, 0.5], [32, 0.3], [64, 0.2], [128, 0.25]], 3);
export const bumps = grey(fine, 256);
const woodGrain = (base, dark, seed) => paint(256, 256, (g, w, h) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.03 + r() * 0.1; g.strokeStyle = r() < 0.7 ? dark : '#fff4dc'; g.lineWidth = 0.5 + r() * 1.6; const y = r() * h, k = r() * 4; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + k, w * 0.6, y - k, w, y); g.stroke(); }
  g.globalAlpha = 1;
}, { repeat: [1, 1] });
const plain = (o, w) => outdoor(o, w);

/* Every surface in the garden. Box-like parts are merged per material, with their own tint in the vertex colors. */
export const M = {
  wood: plain({ map: woodGrain('#e9d6bf', '#6b4526', 5), vertexColors: true, roughness: 0.72 }),
  pale: plain({ map: woodGrain('#f2dfc2', '#a87c48', 9), vertexColors: true, roughness: 0.6 }),
  lacquer: plain({ color: '#ffffff', vertexColors: true, roughness: 0.38 }),
  stone: plain({ color: '#ffffff', vertexColors: true, roughness: 0.95, bumpMap: bumps, bumpScale: 2.2 }),
  plaster: plain({ color: '#ffffff', vertexColors: true, roughness: 0.96, bumpMap: bumps, bumpScale: 0.5 }),
  tile: plain({ color: '#ffffff', vertexColors: true, roughness: 0.55 }),
  matte: plain({ color: '#ffffff', vertexColors: true, roughness: 0.9 }, { snow: 0.0001 }),
  gold: new THREE.MeshStandardMaterial({ color: '#c99a3a', roughness: 0.34, metalness: 0.75, emissive: '#3a2605' }),
  paper: new THREE.MeshStandardMaterial({ color: '#f7ecd2', roughness: 0.9, emissive: '#ffcf8a', emissiveIntensity: 0.12 }),
};
/* Tatami: pale rush in the weave, with a dark cloth edge. */
export const tatami = new THREE.MeshStandardMaterial({ roughness: 0.9, map: paint(256, 512, (g, w, h) => {
  g.fillStyle = '#b9b27c'; g.fillRect(0, 0, w, h); const r = rng(2);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${r() < 0.5 ? '90,92,48' : '235,228,170'},${0.05 + r() * 0.13})`; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(70,72,36,.13)'; g.fillRect(x, 0, 1, h); }
  g.fillStyle = '#24382d'; g.fillRect(0, 0, 13, h); g.fillRect(w - 13, 0, 13, h);
}) });

/* Collects many small shapes and turns them into one mesh per material, so the whole garden is a few draw calls. */
export function builder(parent) {
  const piles = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const api = {
    add(material, geometry, { at = [0, 0, 0], rot = [0, 0, 0], size = [1, 1, 1], color = '#ffffff', uv = 0 } = {}) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), n = g.attributes.position.count, tint = new Float32Array(n * 3);
      c.set(color); for (let i = 0; i < n; i++) c.toArray(tint, i * 3); g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
      if (uv) { const u = g.attributes.uv, off = Math.sin(at[0] * 12.9 + at[2] * 7.7) * 3; for (let i = 0; i < n; i++) u.setXY(i, u.getX(i) * uv + off, u.getY(i) * uv * 0.35 + off * 1.7); }
      g.applyMatrix4(m4.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(...rot)), new THREE.Vector3(...size)));
      if (!piles.has(material)) piles.set(material, []); piles.get(material).push(g); return api;
    },
    box: (material, at, size, color, rot, uv = 1) => api.add(material, UNIT.box, { at, size, color, rot, uv }),
    rod: (material, at, r, h, color, rot) => api.add(material, UNIT.rod, { at, size: [r, h, r], color, rot }),
    /* A round bar from one place to another. */
    bar(material, a, b, r, color) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); e.setFromQuaternion(q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return api.add(material, UNIT.rod, { at: a.map((v, i) => (v + b[i]) / 2), size: [r, l, r], color, rot: [e.x, e.y, e.z] }); },
    done({ cast = true, receive = true } = {}) {
      const out = [];
      for (const [material, list] of piles) {
        const total = list.reduce((n, g) => n + g.attributes.position.count, 0), made = new THREE.BufferGeometry();
        for (const [name, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(total * width); let o = 0; for (const g of list) { if (g.attributes[name]) a.set(g.attributes[name].array, o); o += g.attributes.position.count * width; } made.setAttribute(name, new THREE.BufferAttribute(a, width)); }
        const mesh = new THREE.Mesh(made, material); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); out.push(mesh); list.forEach((g) => g.dispose());
      }
      piles.clear(); return out;
    },
  };
  return api;
}
export const UNIT = { box: new THREE.BoxGeometry(1, 1, 1), rod: new THREE.CylinderGeometry(1, 1, 1, 14), six: new THREE.CylinderGeometry(1, 1, 1, 6), ball: new THREE.SphereGeometry(1, 20, 14) };
/* A weathered rock: a ball pushed in and out by smooth noise, with a flat-ish foot. */
export function rock(seed, rough = 0.28) {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3(), k = seed * 3.7;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.3 + k) * Math.cos(v.y * 2.9 + k * 1.3) * 0.6 + Math.sin(v.z * 3.7 - k + v.x * 1.9) * 0.35 + Math.sin(v.x * 7.3 + v.y * 6.1 + k) * 0.12; v.multiplyScalar(1 + rough * n); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
/* A tube through a list of { p, r }, for trunks, branches and arms. */
export function limb(nodes, sides = 8) {
  const pos = [], uv = [], index = [], up = new THREE.Vector3(0.31, 0.2, 0.93).normalize(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  nodes.forEach((n, i) => {
    const from = nodes[Math.max(0, i - 1)].p, to = nodes[Math.min(nodes.length - 1, i + 1)].p; t.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize(); a.crossVectors(up, t).normalize(); b.crossVectors(t, a);
    for (let s = 0; s <= sides; s++) { const h = s / sides * Math.PI * 2, c = Math.cos(h) * n.r, d = Math.sin(h) * n.r; pos.push(n.p[0] + a.x * c + b.x * d, n.p[1] + a.y * c + b.y * d, n.p[2] + a.z * c + b.z * d); uv.push(s / sides, i / nodes.length * 4); }
    if (i) for (let s = 0; s < sides; s++) { const k = (i - 1) * (sides + 1) + s, j = k + sides + 1; index.push(k, k + 1, j, k + 1, j + 1, j); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
