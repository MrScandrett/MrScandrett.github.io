/* alcove.mjs: the tokonoma, where the things you make are shown: a scroll, a bowl and folded paper. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';
import { HOUSE } from './level.mjs';
import { paint, rng } from './materials.mjs';

const BACK = HOUSE.z - HOUSE.d / 2, SHELF = HOUSE.floor + 0.18;
export const PLACES = { bowl: [-0.95, SHELF, BACK + 0.55], paper0: [0.34, SHELF, BACK + 0.66], paper1: [0.76, SHELF, BACK + 0.5], paper2: [1.2, SHELF, BACK + 0.64] };
/* One wet brush circle: ensō. It hangs there until you make a picture of your own. */
const enso = () => paint(400, 500, (g) => { const r = rng(6); g.fillStyle = '#f1e7d0'; g.fillRect(0, 0, 400, 500); g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const k = i / 70, wide = 122 + (k - 0.5) * 30; g.strokeStyle = `rgba(24,22,22,${0.25 + r() * 0.5})`; g.lineWidth = 0.8 + r() * 2.2; g.beginPath(); g.arc(200, 238, wide, 1.9 + r() * 0.1, 1.9 + Math.PI * (1.62 + r() * 0.27)); g.stroke(); } g.fillStyle = '#b53a22'; g.fillRect(300, 410, 26, 26); });
export function createAlcove(app) {
  const g = new THREE.Group(); app.scene.add(g); const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.72, 0.012), new THREE.MeshStandardMaterial({ color: '#4c5a4a', roughness: 0.95 })), art = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1), new THREE.MeshStandardMaterial({ map: enso(), roughness: 0.95, emissive: '#ffffff', emissiveIntensity: 0.1 })); art.material.emissiveMap = art.material.map;
  cloth.position.set(0, 1.55, BACK + 0.23); art.position.set(0, 1.58, BACK + 0.238); g.add(cloth, art); for (const y of [0.69, 2.41]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.06, 12), new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 0.5 })); rod.rotation.z = Math.PI / 2; rod.position.set(0, y, BACK + 0.235); g.add(rod); }
  const shown = new Map();
  return {
    hang(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; art.material.map.dispose(); art.material.map = art.material.emissiveMap = t; art.material.needsUpdate = true; },
    put(id, object, { turn = 0, tilt = 0 } = {}) { shown.get(id)?.removeFromParent(); shown.set(id, object); object.position.set(...PLACES[id]); object.rotation.set(tilt, turn, 0); g.add(object); },
    take(id) { shown.get(id)?.removeFromParent(); shown.delete(id); },
  };
}
