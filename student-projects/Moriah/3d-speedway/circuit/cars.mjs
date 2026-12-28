// The cars: a sports car shaped from cross-sections, with Moriah's red paint, tail lights and wing.
import { THREE, box, join, paint } from './three.mjs';

// Skin a row of rounded cross-sections [z, half width, bottom, top, squareness].
function hull(rows, around = 24) {
  const pos = [], idx = [];
  for (const [z, w, lo, hi, sq = 0.5] of rows) for (let i = 0; i < around; i++) {
    const a = i / around * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), bend = (v) => Math.sign(v) * Math.abs(v) ** sq;
    pos.push(bend(c) * w * (s > 0 ? 1 - 0.12 * s : 1), (lo + hi) / 2 + bend(s) * (hi - lo) / 2, z);
  }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < around; i++) { const a = r * around + i, b = r * around + (i + 1) % around, c = a + around, d = b + around; idx.push(a, b, c, b, d, c); }
  for (const [r, flip] of [[0, true], [rows.length - 1, false]]) { const m = pos.length / 3, [z, , lo, hi] = rows[r]; pos.push(0, (lo + hi) / 2, z); for (let i = 0; i < around; i++) { const a = r * around + i, b = r * around + (i + 1) % around; idx.push(...(flip ? [m, b, a] : [m, a, b])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

let kit = null;
function shapes() {
  if (kit) return kit;
  const wheel = [[new THREE.CylinderGeometry(0.36, 0.36, 0.3, 24), 0x101214, 0, 0, 0, 0, 0, Math.PI / 2], [new THREE.CylinderGeometry(0.25, 0.25, 0.31, 20), 0x33383d, 0, 0, 0, 0, 0, Math.PI / 2]];
  for (let i = 0; i < 5; i++) wheel.push([box(0.33, 0.46, 0.055), 0xc9d0d5, 0, 0, 0, i * Math.PI / 5]);
  kit = {
    body: hull([[-2.16, 0.78, 0.36, 0.74], [-2.08, 0.9, 0.27, 0.86], [-1.5, 0.97, 0.2, 0.95], [-0.7, 0.95, 0.17, 0.86], [0.3, 0.94, 0.17, 0.82], [1.1, 0.97, 0.18, 0.79], [1.7, 0.94, 0.2, 0.68], [2.08, 0.82, 0.22, 0.54], [2.22, 0.62, 0.26, 0.45]]),
    glass: hull([[-1.62, 0.5, 0.78, 0.92, 0.6], [-1.1, 0.66, 0.7, 1.1, 0.6], [-0.5, 0.7, 0.7, 1.22, 0.6], [0.05, 0.7, 0.7, 1.21, 0.6], [0.62, 0.68, 0.7, 0.98, 0.6], [1, 0.6, 0.7, 0.8, 0.6]]),
    roof: hull([[-1.15, 0.45, 1.06, 1.1, 0.6], [-0.75, 0.55, 1.13, 1.215, 0.6], [-0.3, 0.57, 1.17, 1.25, 0.6], [0.02, 0.55, 1.16, 1.235, 0.6], [0.1, 0.52, 1.16, 1.2, 0.6]]),
    dark: join([
      ...[[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.36], [0.86, -1.36]].map(([x, z]) => [new THREE.CylinderGeometry(0.41, 0.41, 0.27, 24), 0x07080a, x, 0.38, z, 0, 0, Math.PI / 2]),
      [box(1.86, 0.05, 0.4), 0x121417, 0, 0.17, 2.02], [box(1.6, 0.24, 0.1), 0x121417, 0, 0.32, -2.15], [box(0.09, 0.26, 0.2), 0x121417, -0.62, 1, -1.86], [box(0.09, 0.26, 0.2), 0x121417, 0.62, 1, -1.86],
      [box(0.06, 0.16, 2), 0x121417, -0.95, 0.22, 0], [box(0.06, 0.16, 2), 0x121417, 0.95, 0.22, 0], [box(1.1, 0.13, 0.08), 0x121417, 0, 0.33, 2.19],
      ...[-0.45, 0.45].map((x) => [new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), 0xb9c1c6, x, 0.3, -2.2, Math.PI / 2])]),
    trim: join([[box(1.86, 0.05, 0.36), 0xffffff, 0, 1.15, -1.9, -0.1], [box(0.05, 0.2, 0.42), 0xffffff, -0.94, 1.12, -1.9], [box(0.05, 0.2, 0.42), 0xffffff, 0.94, 1.12, -1.9], [box(0.2, 0.11, 0.16), 0xffffff, -0.95, 0.94, 0.42], [box(0.2, 0.11, 0.16), 0xffffff, 0.95, 0.94, 0.42]]),
    front: join([-0.62, 0.62].map((x) => [box(0.34, 0.09, 0.3), 0xffffff, x, 0.57, 1.93, 0.42, x > 0 ? 0.3 : -0.3])),
    tail: join([[box(1.4, 0.07, 0.05), 0xffffff, 0, 0.71, -2.14], [box(0.34, 0.13, 0.06), 0xffffff, -0.6, 0.68, -2.13], [box(0.34, 0.13, 0.06), 0xffffff, 0.6, 0.68, -2.13]]),
    wheel: join(wheel),
  };
  return kit;
}

export function createCarModel(color, { number = '1', plate = '', ghost = false } = {}) {
  const k = shapes(), car = new THREE.Group(), body = new THREE.Group(), clear = ghost ? { transparent: true, opacity: 0.32, depthWrite: false } : {};
  const paintwork = new THREE.MeshPhysicalMaterial({ color, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, ...clear });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0f1a22, metalness: 0.5, roughness: 0.08, ...clear }), plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2, ...clear });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, emissive: 0xfff2d8, emissiveIntensity: 0.4, roughness: 0.2, ...clear }), tail = new THREE.MeshStandardMaterial({ color: 0x9c1512, emissive: 0xff2010, emissiveIntensity: 0.7, ...clear });
  for (const [g, m] of [[k.body, paintwork], [k.roof, paintwork], [k.trim, paintwork], [k.glass, glass], [k.dark, plain], [k.front, lamp], [k.tail, tail]]) { const mesh = new THREE.Mesh(g, m); mesh.castShadow = !ghost && g !== k.front && g !== k.tail; body.add(mesh); }
  if (!ghost) {
    const disc = paint(128, 128, (g) => { g.fillStyle = '#fbf8ef'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = '#17191c'; g.font = '900 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(number, 64, 70); });
    const sticker = new THREE.MeshStandardMaterial({ map: disc, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.33, 28), sticker); top.position.set(0, 1.262, -0.32); top.rotation.set(-Math.PI / 2, 0, 0); body.add(top);
    if (plate) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.17), new THREE.MeshStandardMaterial({ map: paint(256, 70, (g) => { g.fillStyle = '#f7f4e8'; g.fillRect(0, 0, 256, 70); g.fillStyle = '#14233a'; g.font = '900 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(plate, 128, 38); }) })); m.position.set(0, 0.53, -2.175); m.rotation.y = Math.PI; body.add(m); }
  }
  const wheels = [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.36], [0.86, -1.36]].map(([x, z], i) => { const hub = new THREE.Group(), w = new THREE.Mesh(k.wheel, plain); hub.position.set(x, 0.36, z); w.castShadow = !ghost; hub.add(w); car.add(hub); return { hub, w, front: i < 2 }; });
  car.add(body); car.rotation.order = 'YXZ';
  return {
    group: car, body, dispose() { car.removeFromParent(); for (const m of [paintwork, glass, plain, lamp, tail]) m.dispose(); },
    /** steer in radians, lean and dip as small angles. */
    pose({ x, y, z, h, pitch = 0, steer = 0, roll = 0, lean = 0, dip = 0, braking = false, lights = 0 }, travelled = 0) {
      car.position.set(x, y, z); car.rotation.set(pitch, h, roll); body.rotation.set(dip, 0, lean);
      for (const { hub, w, front } of wheels) { hub.rotation.y = front ? steer : 0; w.rotation.x += travelled / 0.36; }
      tail.emissiveIntensity = braking ? 4.5 : 0.5 + lights * 1.2; lamp.emissiveIntensity = 0.35 + lights * 4;
    },
  };
}
