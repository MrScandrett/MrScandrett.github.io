/* gold-bowl.mjs: a bowl mended with gold, as a pot for a tree. The cracks are the same ones it broke along at the kintsugi table. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';
import { onBowl, pieceAt, profile, shatter } from './pottery.mjs';

const W = 640, H = 320, U = 72, V = 26, skins = new Map(); let shape = null;
function bowl() {   // outside and inside of the wall; 1 unit across
  if (shape) return shape; const pos = [], uv = [], index = [];
  for (const s of [0, 1]) { const start = pos.length / 3; for (let j = 0; j <= V; j++) { const [r, y] = profile(j / V), deep = s * 0.03; for (let i = 0; i <= U; i++) { const a = i / U * Math.PI * 2; pos.push(Math.cos(a) * Math.max(0, r - deep), y + deep * (1 - j / V), Math.sin(a) * Math.max(0, r - deep)); uv.push(i / U, j / V); } } for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = start + j * (U + 1) + i, b = a + U + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } }
  const rim = V * (U + 1), inner = (V + 1) * (U + 1) + rim; for (let i = 0; i < U; i++) index.push(rim + i, inner + i, rim + i + 1, rim + i + 1, inner + i, inner + i + 1);
  shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shape.setIndex(index); shape.computeVertexNormals(); return shape;
}
function skin(seed) {
  if (skins.has(seed)) return skins.get(seed); const starts = shatter(seed), sheets = ['color', 'shine'].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }), inks = sheets.map((c) => c.getContext('2d')), datas = inks.map((g) => g.createImageData(W, H));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 1 - y / H, { crack } = pieceAt(onBowl(x / W, v), starts), gold = Math.min(1, Math.max(0, (0.03 - crack) / 0.008)), mottle = 0.5 + 0.25 * Math.sin(x * 0.31 + y * 0.17) * Math.sin(y * 0.23 - x * 0.05) + 0.25 * Math.sin(x * 0.07 + y * 0.11), rim = v > 0.94 ? 0.5 : 0, i = (y * W + x) * 4;
    [[44 + 22 * mottle + 60 * rim, 232], [58 + 26 * mottle + 30 * rim, 176], [60 + 22 * mottle, 74]].forEach(([pot, gilt], k) => { datas[0].data[i + k] = pot + (gilt - pot) * gold; }); datas[0].data[i + 3] = 255; datas[1].data.set([0, 255 * (0.34 - 0.06 * gold), 255 * 0.55 * gold, 255], i);
  }
  const [map, shine] = sheets.map((c, k) => { inks[k].putImageData(datas[k], 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (!k) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const m = new THREE.MeshStandardMaterial({ map, roughnessMap: shine, metalnessMap: shine, roughness: 1, metalness: 1, side: THREE.DoubleSide }); skins.set(seed, m); return m;
}
/* `across` in metres. Its shape and skin are shared between uses: take the mesh out of the scene, but do not dispose of them. */
export function goldBowl(seed, across) { const m = new THREE.Mesh(bowl(), skin(seed)); m.scale.setScalar(across / 0.98); m.castShadow = m.receiveShadow = true; m.userData.shared = true; return { mesh: m, rim: 0.58 * across / 0.98 }; }
