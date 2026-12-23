// greccio-nativity.mjs — walk-through recreation of Francis of Assisi's Christmas
// at Greccio, 1223, for lessons/bible-studies/birth-of-jesus-nativity.html.
//
// Mounts on <figure data-greccio-sim>. The scene, stations and times of night are data in
// greccio-nativity-data.mjs; this file only builds and draws them. Built on the vendored
// Three.js bundle + sim-kit-three.mjs, with xr-kit.mjs for the flat controls (drag to look,
// arrows to walk, click the ground to jump) and an Enter VR button for headsets.
// The render loop stops while the figure is off-screen (SimKit.onScreen).

import { THREE } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { createRig, createPointer, mountVRButton, createPanel } from '../xr-kit.mjs';
import { STATIONS, TIMES, PATH, CAVE, BOUNDS, LAYERS, clampToBounds, insideCave, stationsFor } from './greccio-nativity-data.mjs';

import { createHumanRenderer } from '../lesson-humans.mjs';

const humans = createHumanRenderer(THREE);
const TAU = Math.PI * 2;
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ── Small helpers ──────────────────────────────────────────────── */

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const fbm = (x, y, o) => (window.SimKit?.noise?.fbm ? window.SimKit.noise.fbm(x, y, o) : 0.5);

const geoCache = new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
const matCache = new Map();
function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra }));
  return matCache.get(key);
}
// Share each texture and its bump detail across all copies of a surface.
const surfaces = new Map();
const textureLoader = new THREE.TextureLoader();
function surface(name, color, repeatX, repeatY, bumpScale, extra = {}) {
  const key = [name, color, repeatX, repeatY, bumpScale, JSON.stringify(extra)].join('|');
  if (surfaces.has(key)) return surfaces.get(key);
  const mapKey = [name, repeatX, repeatY].join('|');
  if (!surfaceMaps.has(mapKey)) {
    const url = new URL(`../../textures/plato-cave/${name}.jpg`, import.meta.url);
    const map = textureLoader.load(url.href);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    surfaceMaps.set(mapKey, map);
  }
  const map = surfaceMaps.get(mapKey);
  const material = new THREE.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale, roughness: 0.96, ...extra });
  surfaces.set(key, material);
  return material;
}
const surfaceMaps = new Map();

function mesh(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

/* ── Ground ─────────────────────────────────────────────────────── */

const TOWN = { x: 26, z: 36 };

function caveMask(x, z) {
  if (z > -6.6) return 0;
  return 1 - smooth(CAVE.radius - 0.7, CAVE.radius + 0.2, Math.hypot(x - CAVE.center[0], z - CAVE.center[2]));
}

/** Height of the ground (metres) at x, z. The clearing and the cave floor are near 0. */
export function groundHeight(x, z) {
  let h = 0;
  h -= smooth(9, 42, z) * 13;                                     // falls toward the valley
  h += smooth(-6.4, -16, z) * 12 * (1 - 0.35 * smooth(10, 30, Math.abs(x))); // the hill the rock is in
  h += smooth(10, 26, Math.abs(x)) * 4.5 * (1 - smooth(4, 30, z));          // wooded shoulders
  h += 11 * Math.exp(-((x - TOWN.x) ** 2 + (z - TOWN.z) ** 2) / 260);          // the town's hill
  const wild = smooth(7, 16, Math.hypot(x * 0.9, z + 2));
  h += (fbm(x * 0.07 + 3, z * 0.07 + 9, 4) - 0.5) * 4 * wild;
  h += (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 0.25;
  return h * (1 - caveMask(x, z));
}

function pathDistance(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

function buildTerrain(pathPts) {
  const size = 150, seg = 150;
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, 20);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color('#3c4a2c'), dry = new THREE.Color('#5d5a3a'), dirt = new THREE.Color('#6a5640'), rock = new THREE.Color('#6d665c');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = groundHeight(x, z);
    pos.setY(i, y);
    c.copy(grass).lerp(dry, fbm(x * 0.15, z * 0.15, 3));
    const slope = Math.abs(groundHeight(x + 0.5, z) - y) + Math.abs(groundHeight(x, z + 0.5) - y);
    if (slope > 0.55) c.lerp(rock, Math.min(1, (slope - 0.55) * 2));
    const trodden = 1 - smooth(4, 9, Math.hypot(x * 0.85, z + 1.5));
    const onPath = 1 - smooth(0.7, 1.6, pathDistance(x, z, pathPts));
    c.lerp(dirt, Math.max(trodden * 0.8, onPath * 0.9, caveMask(x, z)));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const m = mesh(g, surface('cave-floor', '#ffffff', 65, 65, 0.065, { vertexColors: true }));
  m.userData.teleport = true;
  m.name = 'ground';
  return m;
}

/* ── The rock shelter ───────────────────────────────────────────── */

function buildCave(rand) {
  const group = new THREE.Group();
  const R = CAVE.radius;
  const g = new THREE.SphereGeometry(R, 44, 18, Math.PI, Math.PI, 0, Math.PI / 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const rim = smooth(0, -0.9, v.z);                // keep the mouth's edge crisp
    const ground = smooth(0, 0.6, v.y);
    const n = (fbm(v.x * 0.9 + 4, v.y * 0.9 + v.z * 0.6, 3) - 0.5) * 1.1 * ground;
    v.multiplyScalar(1 + (n / R) * (0.4 + 0.6 * rim));
    v.y *= 0.82;                                      // a low, wide shelter rather than a dome
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const rockMat = surface('cave-rock', '#eadcc6', 6, 2, 0.14, { side: THREE.DoubleSide });
  const shell = mesh(g, rockMat, CAVE.center[0], 0, CAVE.center[2]);
  group.add(shell);

  // A cliff of boulders around and above the shelter, leaving the mouth open.
  const boulderGeo = geo('boulder', () => {
    const b = new THREE.IcosahedronGeometry(1, 1);
    const bp = b.attributes.position;
    const w = new THREE.Vector3();
    for (let i = 0; i < bp.count; i++) {
      w.fromBufferAttribute(bp, i);
      w.multiplyScalar(0.8 + (fbm(w.x * 2 + 7, w.y * 2 + w.z, 2)) * 0.5);
      bp.setXYZ(i, w.x, w.y, w.z);
    }
    b.computeVertexNormals();
    return b;
  });
  const spots = [
    [-5.2, 1.2, -7.6, 2.0], [5.3, 1.4, -7.8, 2.2], [-4.2, 3.6, -9.2, 2.3], [4.0, 3.8, -9.6, 2.4],
    [0, 4.6, -10.2, 3.0], [-2.2, 4.3, -8.4, 1.6], [2.4, 4.2, -8.6, 1.7], [-7, 2.6, -10, 2.6],
    [7.2, 2.8, -10.4, 2.8], [-6.4, 0.5, -5.9, 1.1], [6.3, 0.4, -6.0, 1.0], [0.4, 6.2, -12.5, 3.4],
    [-3.6, 6, -12.6, 3], [3.8, 6.2, -12.8, 3.1], [-9.5, 4.5, -12.5, 3.2], [9.8, 4.6, -13, 3.4]
  ];
  for (const [x, y, z, s] of spots) {
    const b = mesh(boulderGeo, surface('cave-rock', '#e3d6c0', 4, 2, 0.12), x, y, z);
    b.scale.set(s * (0.9 + rand() * 0.4), s * (0.7 + rand() * 0.3), s * (0.9 + rand() * 0.3));
    b.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
    group.add(b);
  }
  // Ivy and moss on the brow.
  const tuft = geo('tuft', () => new THREE.IcosahedronGeometry(0.5, 0));
  for (let i = 0; i < 26; i++) {
    const a = Math.PI + rand() * Math.PI;
    const r = R * (0.9 + rand() * 0.3);
    const t = mesh(tuft, mat(rand() < 0.5 ? '#2f3d24' : '#3a4a2a'), Math.cos(a) * r, 2.6 + rand() * 2.2, CAVE.center[2] + Math.sin(a) * r * 0.9 - 0.6);
    t.scale.setScalar(0.6 + rand() * 0.8);
    group.add(t);
  }
  return group;
}

/* ── Flames ─────────────────────────────────────────────────────── */

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,245,210,1)');
  g.addColorStop(0.25, 'rgba(255,190,90,0.75)');
  g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ── People ─────────────────────────────────────────────────────── */

function makePerson(opts, flames, glowMat) {
  const {
    robe = '#6b5a45', skin = '#c4946c', hair = '#3a2a1e', height = 1.7, pose = 'down', kneel = false,
    hood = false, tonsure = false, over = null, cloak = null, crown = null, hold = null, staff = false, veil = null, belt = null
  } = opts;
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(height / 1.7);
  g.add(body);
  const lift = kneel ? -0.42 : 0;

  const robeGeo = geo('robe', () => {
    const cloth = new THREE.CylinderGeometry(0.17, 0.3, 1.2, 48, 5, true);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const angle = Math.atan2(z, x);
      const fold = 1 + (0.08 - y * 0.1) * Math.cos(9 * angle + y * 1.2);
      p.setXYZ(i, x * fold, y, z * fold);
    }
    cloth.computeVertexNormals();
    return cloth;
  });
  const robeMesh = mesh(robeGeo, surface('tan-fabric', robe, 2, 2, 0.006), 0, 0.6 + lift / 2, 0);
  if (kneel) robeMesh.scale.y = 0.65;
  body.add(robeMesh);
  if (over) {
    const o = mesh(geo('over', () => new THREE.CylinderGeometry(0.2, 0.33, 0.8, 32)), surface('tan-fabric', over.color, 2, 2, .003), 0, 0.92 + lift, 0);
    body.add(o);
    if (over.stripe) {
      const s1 = mesh(geo('stripe', () => new THREE.BoxGeometry(0.035, 0.78, 0.02)), mat(over.stripe), -0.1, 0.92 + lift, 0.27);
      const s2 = s1.clone(); s2.position.x = 0.1;
      s1.rotation.x = s2.rotation.x = -0.15;
      body.add(s1, s2);
    }
  }
  if (cloak) {
    const c = mesh(geo('cloak', () => new THREE.CylinderGeometry(0.24, 0.36, 1.05, 32, 1, true, Math.PI * 0.15, Math.PI * 1.7)), mat(cloak, { side: THREE.DoubleSide }), 0, 0.82 + lift, 0);
    c.rotation.y = Math.PI;
    body.add(c);
  }
  if (belt) {
    const b = mesh(geo('belt', () => new THREE.TorusGeometry(0.2, 0.02, 5, 14)), mat(belt), 0, 1.0 + lift, 0);
    b.rotation.x = Math.PI / 2;
    body.add(b);
  }
  const torso = mesh(geo('torso', () => new THREE.SphereGeometry(0.2, 24, 16)), surface('tan-fabric', over ? over.color : cloak || robe, 2, 2, .003), 0, 1.24 + lift, 0);
  torso.scale.set(1.05, 0.85, 0.8);
  body.add(torso);
  const head = humans.createHead({ skin, hair, scalp: hood || veil ? 'covered' : tonsure ? 'tonsure' : 'crop',
    profile: opts.profile ?? (tonsure ? 1 : veil ? -1 : 0) });
  head.position.set(0, 1.5 + lift, 0.01);
  body.add(head);
  if (hood) {
    const h = mesh(geo('hood', () => new THREE.SphereGeometry(0.15, 10, 8, 0, TAU, 0, Math.PI * 0.62)), mat(robe, { side: THREE.DoubleSide }), 0, 1.51 + lift, -0.02);
    h.rotation.x = -0.9;
    body.add(h);
  } else if (veil) {
    const h = mesh(geo('veil', () => new THREE.SphereGeometry(0.145, 10, 8, 0, TAU, 0, Math.PI * 0.7)), mat(veil, { side: THREE.DoubleSide }), 0, 1.52 + lift, -0.025);
    h.rotation.x = -1.05;
    body.add(h);
  }
  if (crown) {
    const cr = mesh(geo('crown', () => new THREE.CylinderGeometry(0.11, 0.1, 0.09, 8, 1, true)), mat(crown, { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), 0, 1.64 + lift, 0);
    body.add(cr);
  }

  // Arms pivot at the shoulders; userData.arms lets the loop gesture with them.
  const armGeo = geo('sleeve', () => {
    // Sleeve follows the deltoid and elbow, then falls into folds at the cuff.
    const outline = [[.047, -.46], [.055, -.44], [.047, -.414], [.058, -.39],
      [.053, -.36], [.06, -.31], [.057, -.265], [.063, -.24], [.059, -.22],
      [.07, -.16], [.076, -.095], [.079, -.045], [.069, 0], [.045, .031], [.002, .044]];
    const sleeve = new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), 20);
    const vertices = sleeve.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i);
      const angle = Math.atan2(vertices.getZ(i), vertices.getX(i));
      const fold = 1 + .055 * Math.cos(6 * angle + 3 * y);
      vertices.setXYZ(i, vertices.getX(i) * fold, y, vertices.getZ(i) * fold + Math.max(0, -.22 - y) * .32);
    }
    sleeve.computeVertexNormals();
    return sleeve;
  });
  const arms = [-1, 1].map(side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 1.33 + lift, 0);
    const arm = mesh(armGeo, surface('tan-fabric', over ? over.color : cloak || robe, 2, 2, .003));
    const hand = humans.createHand(side, mat(skin, { flatShading: false }));
    hand.position.set(0, -.45, .075);
    pivot.add(arm, hand);
    pivot.userData.hand = hand;
    body.add(pivot);
    return pivot;
  });
  const [L, Rt] = arms;
  if (pose === 'pray') { L.rotation.set(-1.1, 0, -0.45); Rt.rotation.set(-1.1, 0, 0.45); }
  else if (pose === 'open') { L.rotation.set(-0.5, 0, -0.75); Rt.rotation.set(-0.5, 0, 0.75); }
  else if (pose === 'hold') { L.rotation.set(-0.15, 0, -0.12); Rt.rotation.set(-1.0, 0, 0.15); }
  else if (pose === 'offer') { L.rotation.set(-1.25, 0, -0.2); Rt.rotation.set(-1.25, 0, 0.2); }
  else { L.rotation.z = -0.12; Rt.rotation.z = 0.12; }

  if (hold === 'candle' || hold === 'torch') {
    const torch = hold === 'torch';
    const item = new THREE.Group();
    const stick = mesh(geo(hold, () => torch ? new THREE.CylinderGeometry(0.025, 0.03, 0.7, 6) : new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6)), mat(torch ? '#4a3523' : '#efe6cf'));
    stick.position.y = torch ? 0.2 : 0.06;
    item.add(stick);
    const flame = new THREE.Sprite(glowMat);
    const size = torch ? 0.55 : 0.2;
    flame.scale.setScalar(size);
    flame.position.y = torch ? 0.58 : 0.2;
    item.add(flame);
    flames.push({ sprite: flame, size, phase: Math.random() * 100 });
    item.position.set(0, -.51, .085);
    item.rotation.x = 1.0;              // stay upright against the raised forearm
    Rt.add(item);
  }
  if (staff) {
    const st = mesh(geo('staff', () => new THREE.CylinderGeometry(0.02, 0.025, 1.75, 6)), mat('#5b4128'), 0.34, 0.88 + lift, 0.1);
    st.rotation.z = -0.05;
    body.add(st);
  }
  g.userData.arms = arms;
  g.userData.body = body;
  return g;
}

/* ── Animals ────────────────────────────────────────────────────── */

function makeOx() {
  const g = new THREE.Group();
  const hide = mat('#8a6b4c'), pale = mat('#c9b294'), dark = mat('#3b2d22'), horn = mat('#e3d7bd');
  const body = mesh(geo('ox-body', () => new THREE.CapsuleGeometry(0.42, 1.0, 4, 10)), hide, 0, 1.05, 0);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1, 1, 0.95);
  g.add(body);
  const legGeo = geo('ox-leg', () => new THREE.CylinderGeometry(0.075, 0.06, 0.75, 6));
  for (const [x, z] of [[-0.22, 0.55], [0.22, 0.55], [-0.22, -0.55], [0.22, -0.55]]) g.add(mesh(legGeo, hide, x, 0.38, z));
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.25, 0.8);
  const head = mesh(geo('ox-head', () => new THREE.BoxGeometry(0.34, 0.36, 0.5)), hide, 0, -0.12, 0.25);
  head.rotation.x = 0.5;
  const muzzle = mesh(geo('ox-muzzle', () => new THREE.BoxGeometry(0.3, 0.2, 0.18)), pale, 0, -0.32, 0.47);
  const hornGeo = geo('ox-horn', () => new THREE.ConeGeometry(0.04, 0.28, 6));
  const h1 = mesh(hornGeo, horn, -0.22, 0.08, 0.12); h1.rotation.z = 1.1;
  const h2 = mesh(hornGeo, horn, 0.22, 0.08, 0.12); h2.rotation.z = -1.1;
  const earGeo = geo('ox-ear', () => new THREE.BoxGeometry(0.16, 0.05, 0.08));
  headPivot.add(head, muzzle, h1, h2, mesh(earGeo, hide, -0.24, -0.04, 0.05), mesh(earGeo, hide, 0.24, -0.04, 0.05));
  g.add(headPivot);
  const tail = new THREE.Group();
  tail.position.set(0, 1.25, -0.88);
  tail.add(mesh(geo('ox-tail', () => new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5).translate(0, -0.35, 0)), dark));
  g.add(tail);
  g.userData = { head: headPivot, tail };
  return g;
}

function makeDonkey() {
  const g = new THREE.Group();
  const coat = mat('#7d7770'), pale = mat('#d3cdc2'), dark = mat('#2f2b28');
  const body = mesh(geo('dk-body', () => new THREE.CapsuleGeometry(0.3, 0.75, 4, 10)), coat, 0, 0.88, 0);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const legGeo = geo('dk-leg', () => new THREE.CylinderGeometry(0.05, 0.04, 0.68, 6));
  for (const [x, z] of [[-0.15, 0.4], [0.15, 0.4], [-0.15, -0.4], [0.15, -0.4]]) g.add(mesh(legGeo, coat, x, 0.34, z));
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.12, 0.55);
  const neck = mesh(geo('dk-neck', () => new THREE.CylinderGeometry(0.11, 0.15, 0.5, 7)), coat, 0, 0.12, 0.1);
  neck.rotation.x = 0.7;
  const head = mesh(geo('dk-head', () => new THREE.BoxGeometry(0.2, 0.22, 0.48)), coat, 0, 0.28, 0.36);
  head.rotation.x = 0.55;
  const muzzle = mesh(geo('dk-muzzle', () => new THREE.BoxGeometry(0.19, 0.16, 0.14)), pale, 0, 0.14, 0.58);
  const earGeo = geo('dk-ear', () => new THREE.ConeGeometry(0.045, 0.32, 5));
  const e1 = mesh(earGeo, coat, -0.07, 0.55, 0.2); e1.rotation.set(-0.3, 0, 0.25);
  const e2 = mesh(earGeo, coat, 0.07, 0.55, 0.2); e2.rotation.set(-0.3, 0, -0.25);
  const mane = mesh(geo('dk-mane', () => new THREE.BoxGeometry(0.04, 0.08, 0.45)), dark, 0, 0.27, 0.05);
  mane.rotation.x = 0.75;
  headPivot.add(neck, head, muzzle, e1, e2, mane);
  g.add(headPivot);
  const tail = new THREE.Group();
  tail.position.set(0, 1.0, -0.65);
  tail.add(mesh(geo('dk-tail', () => new THREE.CylinderGeometry(0.015, 0.03, 0.55, 5).translate(0, -0.27, 0)), dark));
  g.add(tail);
  g.userData = { head: headPivot, tail };
  return g;
}

function makeSheep(rand) {
  const g = new THREE.Group();
  const wool = mat('#e2dccf'), face = mat('#3a332d');
  const body = mesh(geo('sheep-body', () => new THREE.IcosahedronGeometry(0.32, 1)), wool, 0, 0.45, 0);
  body.scale.set(0.85, 0.8, 1.2);
  const head = mesh(geo('sheep-head', () => new THREE.BoxGeometry(0.14, 0.16, 0.22)), face, 0, 0.55, 0.4);
  head.rotation.x = 0.4 + rand() * 0.6;
  g.add(body, head);
  const leg = geo('sheep-leg', () => new THREE.CylinderGeometry(0.03, 0.03, 0.3, 5));
  for (const [x, z] of [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.2], [0.12, -0.2]]) g.add(mesh(leg, face, x, 0.15, z));
  return g;
}

/* ── Manger, altar, torches ─────────────────────────────────────── */

function makeManger(rand) {
  const g = new THREE.Group();
  const wood = surface('walnut', '#efd4a9', 2, 1, 0.025), hay = mat('#c9a95a');
  const side = geo('mg-side', () => new THREE.BoxGeometry(1.25, 0.34, 0.05));
  const s1 = mesh(side, wood, 0, 0.62, 0.22); s1.rotation.x = -0.35;
  const s2 = mesh(side, wood, 0, 0.62, -0.22); s2.rotation.x = 0.35;
  const end = geo('mg-end', () => new THREE.BoxGeometry(0.05, 0.36, 0.55));
  g.add(s1, s2, mesh(end, wood, -0.62, 0.62, 0), mesh(end, wood, 0.62, 0.62, 0));
  g.add(mesh(geo('mg-bottom', () => new THREE.BoxGeometry(1.2, 0.05, 0.3)), wood, 0, 0.47, 0));
  const legGeo = geo('mg-leg', () => new THREE.BoxGeometry(0.06, 0.62, 0.06));
  for (const x of [-0.55, 0.55]) for (const r of [-0.35, 0.35]) {
    const l = mesh(legGeo, wood, x, 0.28, 0);
    l.rotation.x = r;
    g.add(l);
  }
  const heap = mesh(geo('hay', () => new THREE.IcosahedronGeometry(0.4, 1)), hay, 0, 0.72, 0);
  heap.scale.set(1.45, 0.28, 0.6);
  g.add(heap);
  const straw = geo('straw', () => new THREE.CylinderGeometry(0.006, 0.006, 0.28, 3));
  const stalks = new THREE.InstancedMesh(straw, hay, 150);
  const blade = new THREE.Object3D();
  const shade = new THREE.Color();
  for (let i = 0; i < stalks.count; i++) {
    blade.position.set((rand() - 0.5) * 1.18, 0.79 + rand() * 0.06, (rand() - 0.5) * 0.46);
    blade.rotation.set(Math.PI / 2 + (rand() - 0.5), rand() * TAU, (rand() - 0.5) * 1.2);
    blade.scale.set(0.65, 0.55 + rand(), 0.65);
    blade.updateMatrix();
    stalks.setMatrixAt(i, blade.matrix);
    stalks.setColorAt(i, shade.setScalar(0.5 + 0.5 * rand()));
  }
  g.add(stalks);
  // Loose hay on the floor around it.
  for (let i = 0; i < 6; i++) {
    const h = mesh(geo('hay-floor', () => new THREE.IcosahedronGeometry(0.25, 0)), mat('#8a7038'), (rand() - 0.5) * 2.4, 0.03, (rand() - 0.5) * 1.6);
    h.scale.set(1.3, 0.15, 1);
    g.add(h);
  }
  return g;
}

function makeAltar(flames, glowMat) {
  const g = new THREE.Group();
  const stone = surface('cave-rock', '#dfd7c8', 2, 1, 0.04), linen = surface('tan-fabric', '#fff6e8', 4, 2, 0.008), gold = mat('#c9a24a', { metalness: 0.8, roughness: 0.3 });
  g.add(mesh(geo('altar-base', () => new THREE.BoxGeometry(1.5, 0.95, 0.62)), stone, 0, 0.475, 0));
  g.add(mesh(geo('altar-top', () => new THREE.BoxGeometry(1.7, 0.08, 0.75)), stone, 0, 0.99, 0));
  g.add(mesh(geo('altar-cloth', () => new THREE.BoxGeometry(1.74, 0.02, 0.8)), linen, 0, 1.04, 0));
  g.add(mesh(geo('altar-front', () => new THREE.BoxGeometry(1.74, 0.4, 0.02)), linen, 0, 0.85, 0.41));
  const chalice = mesh(geo('chalice', () => new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.06, 0), new THREE.Vector2(0.015, 0.03), new THREE.Vector2(0.012, 0.1),
    new THREE.Vector2(0.05, 0.13), new THREE.Vector2(0.055, 0.19), new THREE.Vector2(0.05, 0.19)
  ], 14)), gold, 0, 1.05, 0.08);
  g.add(chalice);
  const book = mesh(geo('book', () => new THREE.BoxGeometry(0.3, 0.06, 0.22)), mat('#6b2a22'), 0.45, 1.08, 0.05);
  book.rotation.y = -0.3;
  g.add(book);
  for (const x of [-0.7, 0.7]) {
    g.add(mesh(geo('stick', () => new THREE.CylinderGeometry(0.03, 0.06, 0.25, 8)), gold, x, 1.17, -0.15));
    g.add(mesh(geo('candle-tall', () => new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8)), mat('#f2ead2'), x, 1.44, -0.15));
    const f = new THREE.Sprite(glowMat);
    f.scale.setScalar(0.22);
    f.position.set(x, 1.64, -0.15);
    g.add(f);
    flames.push({ sprite: f, size: 0.22, phase: Math.random() * 100 });
  }
  // A plain wooden cross behind the altar.
  g.add(mesh(geo('cross-v', () => new THREE.BoxGeometry(0.06, 0.6, 0.04)), mat('#5a4027'), 0, 1.35, -0.3));
  g.add(mesh(geo('cross-h', () => new THREE.BoxGeometry(0.34, 0.06, 0.04)), mat('#5a4027'), 0, 1.5, -0.3));
  return g;
}

function makeTorchStand(flames, glowMat) {
  const g = new THREE.Group();
  g.add(mesh(geo('torch-pole', () => new THREE.CylinderGeometry(0.04, 0.05, 2.0, 6)), mat('#4a3523'), 0, 1.0, 0));
  g.add(mesh(geo('torch-head', () => new THREE.CylinderGeometry(0.09, 0.05, 0.22, 7)), mat('#2c2018'), 0, 2.08, 0));
  const wick = mesh(geo('torch-fire', () => new THREE.SphereGeometry(1, 8, 8)),
    mat('#ffdaa1', { emissive: '#ffac46', emissiveIntensity: 2 }), 0, 2.28, 0);
  wick.scale.set(0.045, 0.14, 0.045);
  wick.rotation.z = -0.13;
  g.add(wick);
  const f = new THREE.Sprite(glowMat);
  f.scale.setScalar(0.85);
  f.position.y = 2.35;
  g.add(f);
  flames.push({ sprite: f, size: 0.85, phase: Math.random() * 100 });
  return g;
}

/* ── Trees and the town ─────────────────────────────────────────── */

function buildWoods(rand, pathPts) {
  const group = new THREE.Group();
  const N = 230;
  // Winter broadleaf trees: taper each fork and batch the entire hillside.
  const limbGeo = new THREE.CylinderGeometry(0.62, 1, 1, 5).translate(0, 0.5, 0);
  const limbs = new THREE.InstancedMesh(limbGeo, mat('#655244'), N * 31);
  const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let limbCount = 0;
  function fork(start, direction, length, radius, depth, angle) {
    rotation.setFromUnitVectors(up, direction);
    limbs.setMatrixAt(limbCount++, matrix.compose(start, rotation, scale.set(radius, length, radius)));
    if (!depth) return;
    const tip = start.clone().addScaledVector(direction, length);
    for (const side of [-1, 1]) {
      const bearing = angle + (side > 0 ? Math.PI : 0) + (rand() - 0.5);
      const spread = 0.45 + rand() * 0.65;
      const next = direction.clone().add(new THREE.Vector3(Math.cos(bearing) * spread, 0.15, Math.sin(bearing) * spread)).normalize();
      fork(tip, next, length * (0.60 + rand() * 0.19), radius * 0.64, depth - 1, bearing + 1.4);
    }
  }
  let n = 0;
  for (let tries = 0; n < N && tries < 5000; tries++) {
    const x = (rand() - 0.5) * 110;
    const z = -22 + rand() * 80;
    if (Math.hypot(x * 0.85, z + 1.5) < 10.5) continue;                     // the clearing
    if (pathDistance(x, z, pathPts) < 2.6) continue;                       // the path
    if (STATIONS.some(st => Math.hypot(x - st.view[0], z - st.view[1]) < 4.5)) continue; // keep the stops' views clear
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < 11) continue;                 // the town
    if (Math.abs(x) < 8 && z < -5 && z > -15) continue;                    // the rock face
    const y = groundHeight(x, z);
    const h = 2.2 + rand() * 2.6;
    const direction = new THREE.Vector3((rand() - 0.5) * 0.28, 1, (rand() - 0.5) * 0.28).normalize();
    fork(new THREE.Vector3(x, y - 0.15, z), direction, h * 0.78, h * 0.062, 4, rand() * TAU);
    n++;
  }
  limbs.count = limbCount;
  group.add(limbs);
  return group;
}

function buildTown(rand) {
  const group = new THREE.Group();
  const wall = mat('#a39279'), roof = mat('#7b4a33');
  const windowMat = new THREE.MeshBasicMaterial({ color: '#ffc874', fog: false });
  const winGeo = new THREE.PlaneGeometry(0.8, 1.0);
  const houses = [];
  for (let i = 0; i < 26; i++) {
    const a = rand() * TAU, r = rand() * 8;
    const x = TOWN.x + Math.cos(a) * r, z = TOWN.z + Math.sin(a) * r * 0.8;
    const w = 2.5 + rand() * 2, d = 2.5 + rand() * 2, h = 2.8 + rand() * 3;
    const y = groundHeight(x, z);
    const house = new THREE.Group();
    house.add(mesh(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, 0));
    const rf = mesh(geo('roof', () => new THREE.ConeGeometry(1, 1, 4)), roof, 0, h + 0.5, 0);
    rf.scale.set(w * 0.75, 1, d * 0.75);
    rf.rotation.y = Math.PI / 4;
    house.add(rf);
    // Windows on the two sides that face the cave, most of them lit.
    if (rand() < 0.8) {
      const win = mesh(winGeo, windowMat, (rand() - 0.5) * w * 0.5, h * 0.55, -d / 2 - 0.02);
      win.rotation.y = Math.PI;
      house.add(win);
    }
    if (rand() < 0.6) {
      const win = mesh(winGeo, windowMat, -w / 2 - 0.02, h * 0.5, (rand() - 0.5) * d * 0.5);
      win.rotation.y = -Math.PI / 2;
      house.add(win);
    }
    house.position.set(x, y - 0.2, z);
    house.rotation.y = rand() * 0.6 - 0.3;
    group.add(house);
    houses.push(house);
  }
  // A bell tower.
  const tower = new THREE.Group();
  tower.add(mesh(new THREE.BoxGeometry(2, 9, 2), wall, 0, 4.5, 0));
  tower.add(mesh(new THREE.BoxGeometry(2.3, 0.4, 2.3), roof, 0, 9.2, 0));
  const bell = mesh(new THREE.PlaneGeometry(0.8, 1.1), windowMat, 0, 7.6, -1.01);
  bell.rotation.y = Math.PI;
  tower.add(bell);
  tower.position.set(TOWN.x - 1, groundHeight(TOWN.x - 1, TOWN.z + 1) - 0.2, TOWN.z + 1);
  group.add(tower);
  return group;
}

/* ── Sky ────────────────────────────────────────────────────────── */

function buildSky() {
  const panorama = textureLoader.load(new URL('../../textures/solar-system/milky-way-1k.webp', import.meta.url).href);
  panorama.colorSpace = THREE.SRGBColorSpace;
  panorama.wrapS = THREE.RepeatWrapping;
  const uniforms = {
    top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() },
    haze: { value: new THREE.Color() }, night: { value: 1 }, galaxy: { value: panorama }
  };
  const sky = mesh(new THREE.SphereGeometry(240, 48, 32), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 top, bottom, haze;
      uniform float night;
      uniform sampler2D galaxy;
      varying vec3 direction;
      float ridge(float a) {
        return .025*sin(3.*a) + .016*cos(7.*a) + .012*sin(11.*a) + .005*cos(29.*a) + .002*sin(63.*a);
      }
      void main() {
        vec3 d = normalize(direction);
        vec3 skyColor = mix(bottom, top, smoothstep(-.03,.67,d.y));
        // Tilt the galactic equator across the dome.
        vec3 gal = vec3(d.x, .76*d.y-.65*d.z, .65*d.y+.76*d.z);
        vec2 uv = vec2(atan(gal.z,gal.x)/6.283185+.5, asin(clamp(gal.y,-1.,1.))/3.141593+.5);
        skyColor += texture2D(galaxy,uv).rgb * night * .65 * smoothstep(.02,.36,d.y);
        vec3 moonDir = normalize(vec3(-.76,.48,-.43));
        float arc = length(d-moonDir);
        skyColor += night * vec3(.47,.57,.78) * (.08*exp(-22.*arc) + 1.-smoothstep(.008,.01,arc));
        float a = atan(d.z,d.x);
        skyColor = mix(mix(bottom,haze,.62)*.77, skyColor, smoothstep(-.002,.002,d.y-.07-ridge(a)));
        skyColor = mix(haze*.68, skyColor, smoothstep(-.002,.002,d.y-.018-ridge(a+2.)));
        gl_FragColor = vec4(skyColor,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = -1;
  return { sky, uniforms };
}

/* ── Mount ──────────────────────────────────────────────────────── */

function mount(root) {
  const canvas = root.querySelector('canvas');
  const card = root.querySelector('[data-gn-card]');
  const cardTitle = card.querySelector('[data-gn-card-title]');
  const cardText = card.querySelector('[data-gn-card-text]');
  const cardSource = card.querySelector('[data-gn-card-source]');
  const status = root.querySelector('[data-gn-status]');
  const timeNote = root.querySelector('[data-gn-time-note]');
  const list = root.querySelector('[data-gn-stations]');
  const fade = root.querySelector('[data-gn-fade]');
  const rand = rng(1223);

  const view = createScene(canvas, { THREE, fov: 62, near: 0.05, far: 400 });
  const { renderer, scene, camera } = view;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene.fog = new THREE.FogExp2('#0a1020', 0.022);

  const rig = createRig(THREE, scene, camera);
  const flames = [];
  const glowMat = new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });

  /* Sky, light */
  const { sky, uniforms: skyU } = buildSky();
  scene.add(sky);
  const hemi = new THREE.HemisphereLight('#7f93c4', '#2b2418', 0.4);
  const moon = new THREE.DirectionalLight('#9fb3e6', 0.3);
  moon.position.set(-38, 24, -21.5);
  scene.add(hemi, moon);

  /* Ground, rock, woods, town */
  const pathPts = PATH;
  const ground = buildTerrain(pathPts);
  const shelter = buildCave(rand);
  shelter.traverse(part => { if (part.isMesh) part.receiveShadow = true; });
  scene.add(ground, shelter, buildWoods(rand, pathPts), buildTown(rand));

  /* Inside the shelter */
  const manger = makeManger(rand);
  manger.position.set(0, 0, -8.3);
  const altar = makeAltar(flames, glowMat);
  altar.position.set(0, 0, -9.75);
  const ox = makeOx();
  ox.position.set(-2.4, 0, -8.6);
  ox.rotation.y = Math.PI / 2 - 0.25;
  const donkey = makeDonkey();
  donkey.position.set(2.3, 0, -8.7);
  donkey.rotation.y = -Math.PI / 2 + 0.3;
  scene.add(manger, altar, ox, donkey);

  const people = [];
  const place = (person, x, z, faceX, faceZ) => {
    person.position.set(x, groundHeight(x, z), z);
    person.lookAt(faceX, person.position.y, faceZ);
    scene.add(person);
    people.push(person);
    return person;
  };
  const priest = place(makePerson({ robe: '#ece6d6', over: { color: '#f3eee2', stripe: '#b8892f' }, pose: 'offer', tonsure: true, hair: '#5a4632' }, flames, glowMat), -0.95, -9.0, -0.95, -12);
  const francis = place(makePerson({ robe: '#6a5d4c', over: { color: '#f1ece0', stripe: '#a3452f' }, belt: '#ddd3bd', pose: 'open', tonsure: true, hair: '#4a3626', height: 1.62 }, flames, glowMat), 1.4, -6.4, 0, 6);
  francis.userData.home = francis.position.clone();
  francis.userData.homeQuat = francis.quaternion.clone();
  const john = place(makePerson({ robe: '#3d5a3a', cloak: '#7a2f28', hair: '#2c2018', pose: 'hold', hold: 'candle' }, flames, glowMat), -2.6, -2.6, 0, -8);

  // Friars with candles, along the shelter's sides.
  const friar = { robe: '#6a5d4c', belt: '#ddd3bd', hood: true, pose: 'hold', hold: 'candle' };
  [[-4.4, -5.8], [-4.7, -4.5], [4.5, -5.6], [4.7, -4.4]].forEach(([x, z], i) => place(makePerson({ ...friar, kneel: i % 2 === 1, pose: i % 2 ? 'pray' : 'hold', hold: i % 2 ? null : 'candle' }, flames, glowMat), x, z, 0, -8));

  // Townspeople in the clearing, facing the manger.
  const robes = ['#7a2f28', '#3f4f72', '#8a7a5a', '#5b5f45', '#9c8e74', '#6d3f50', '#4a5a6a', '#a07848'];
  const veils = ['#ddd5c4', '#c9b99a', '#e7e0d0'];
  for (let i = 0; i < 22; i++) {
    const row = Math.floor(i / 6), k = i % 6;
    const x = (k - 2.5) * 1.05 + (rand() - 0.5) * 0.4 + (row % 2) * 0.5;
    const z = -3.0 + row * 1.25 + (rand() - 0.5) * 0.4;
    if (Math.abs(x + 2.6) < 0.7 && Math.abs(z + 2.6) < 0.7) continue;   // John stands here
    if (Math.abs(x) < 0.8) continue;                                     // an aisle to see the manger
    const woman = rand() < 0.5;
    const child = rand() < 0.18;
    const opts = {
      profile: i % 3 - 1,
      robe: robes[Math.floor(rand() * robes.length)],
      skin: ['#c4946c', '#b88660', '#d2a37f'][Math.floor(rand() * 3)],
      hair: ['#2c2018', '#4a3626', '#6b5440', '#1e1915'][Math.floor(rand() * 4)],
      veil: woman ? veils[Math.floor(rand() * veils.length)] : null,
      cloak: !woman && rand() < 0.4 ? '#5a4a3a' : null,
      height: child ? 1.15 : 1.55 + rand() * 0.25,
      kneel: !child && rand() < 0.2,
      pose: 'hold', hold: rand() < 0.75 ? 'candle' : null
    };
    if (!opts.hold) opts.pose = rand() < 0.5 ? 'pray' : 'down';
    place(makePerson(opts, flames, glowMat), x, z, 0, -8.3);
  }

  // Torches staked around the clearing and in the cave mouth.
  const torchSpots = [[-4.2, -3.2], [4.4, -3.4], [-5.2, 0.8], [5.0, 1.2], [-3.9, -7.2], [3.9, -7.3]];
  for (const [x, z] of torchSpots) {
    const t = makeTorchStand(flames, glowMat);
    t.position.set(x, groundHeight(x, z), z);
    scene.add(t);
  }

  // Real lights: a few, placed where the flames gather.
  const warm = '#ffb15c';
  // A single shadow map from the left torch gives the straw, rails and
  // animals depth in the shelter, without six cube faces per point light.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const caveLight = new THREE.SpotLight('#ffc184', 42, 13, 1.05, 0.85, 1.6);
  caveLight.position.set(-3.9, 2.35, -7.2);
  caveLight.target.position.set(0.2, 0.65, -8.7);
  caveLight.castShadow = true;
  caveLight.shadow.mapSize.set(512, 512);
  caveLight.shadow.normalBias = 0.016;
  scene.add(caveLight.target);
  ground.receiveShadow = true;
  for (const subject of [manger, altar, ox, donkey, priest, francis]) {
    subject.traverse(part => {
      if (part.isMesh) part.castShadow = part.receiveShadow = true;
    });
  }
  const altarLight = new THREE.PointLight('#ffcf8a', 4, 5, 1.8);
  altarLight.position.set(0, 1.9, -9.3);
  const clearingL = new THREE.PointLight(warm, 14, 16, 1.5);
  clearingL.position.set(-4.5, 2.6, -2);
  const clearingR = new THREE.PointLight(warm, 14, 16, 1.5);
  clearingR.position.set(4.6, 2.6, -1.4);
  const crowdLight = new THREE.PointLight(warm, 8, 10, 1.6);
  crowdLight.position.set(0, 2.0, 0);
  const lights = [caveLight, altarLight, clearingL, clearingR, crowdLight];
  lights.forEach(l => { l.userData.base = l.intensity; scene.add(l); });

  /* The procession on the path */
  const curve = new THREE.CatmullRomCurve3(pathPts.map(([x, z]) => new THREE.Vector3(x, groundHeight(x, z), z)));
  const walkers = [];
  for (let i = 0; i < 9; i++) {
    const w = makePerson({ robe: robes[i % robes.length], veil: i % 3 === 0 ? veils[i % 3] : null, pose: 'hold', hold: i % 3 === 1 ? 'torch' : 'candle', height: i === 4 ? 1.15 : 1.6 + (i % 3) * 0.08 }, flames, glowMat);
    w.userData.offset = i / 9;
    w.userData.side = ((i % 2) - 0.5) * 0.7;
    scene.add(w);
    walkers.push(w);
  }
  const procLight = new THREE.PointLight(warm, 10, 12, 1.6);
  procLight.userData.base = 10;
  scene.add(procLight);
  lights.push(procLight);

  /* Layers: Celano's vision, and what later crèches added */
  const visionGroup = new THREE.Group();
  const babyGeo = geo('baby', () => new THREE.CapsuleGeometry(0.1, 0.28, 4, 8));
  const glowChild = mesh(babyGeo, new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffd27a', emissiveIntensity: 1.4 }), 0, 0.9, -8.3);
  glowChild.rotation.z = Math.PI / 2;
  const infantHead = humans.createHead({ skin: '#d6a782', scalp: 'covered', profile: -1, infant: true, size: .16 });
  infantHead.rotation.set(-1.0, 0, -Math.PI / 2);
  infantHead.position.set(.26, .93, 0);
  const glowHead = infantHead.clone();
  glowHead.material = infantHead.material.clone();
  glowHead.material.emissive.set('#ffcb8a');
  glowHead.material.emissiveIntensity = .65;
  glowHead.position.z = -8.3;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMat.map, color: '#ffe4a0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  halo.scale.setScalar(1.8);
  halo.position.set(0, 1.0, -8.3);
  const visionLight = new THREE.PointLight('#ffe2a0', 6, 6, 1.5);
  visionLight.position.set(0, 1.4, -8.0);
  visionGroup.add(glowChild, glowHead, halo, visionLight);
  visionGroup.visible = false;
  scene.add(visionGroup);

  const laterGroup = new THREE.Group();
  const addLater = (obj, x, z, fx, fz) => {
    obj.position.set(x, groundHeight(x, z), z);
    if (fx !== undefined) obj.lookAt(fx, obj.position.y, fz);
    laterGroup.add(obj);
    return obj;
  };
  addLater(makePerson({ robe: '#2f4f8f', veil: '#3a5fa6', skin: '#cf9f7a', pose: 'pray', kneel: true }, flames, glowMat), -1.0, -7.7, 0, -8.3);
  addLater(makePerson({ robe: '#7a5a2e', cloak: '#a07a3e', hair: '#5a4a3a', staff: true, pose: 'down' }, flames, glowMat), 1.05, -7.6, 0, -8.3);
  const child = new THREE.Group();
  const swaddle = mesh(babyGeo, mat('#f1ead8', { flatShading: false }), 0, 0.9, 0);
  swaddle.rotation.z = Math.PI / 2;
  child.add(swaddle, infantHead);
  child.position.set(0, 0, -8.3);
  laterGroup.add(child);
  addLater(makePerson({ robe: '#8c7b5c', cloak: '#5e4e36', hair: '#3a2a1e', staff: true, pose: 'down' }, flames, glowMat), -3.1, -7.3, 0, -8.3);
  addLater(makePerson({ robe: '#6b6b4a', hood: true, pose: 'pray', kneel: true }, flames, glowMat), -2.0, -6.3, 0, -8.3);
  for (const [x, z] of [[-3.3, -5.6], [-2.5, -5.2], [-1.4, -5.6], [-3.8, -6.4]]) addLater(makeSheep(rand), x, z, 0, -8.3).rotateY((rand() - 0.5) * 1.5);
  const magiColors = [['#7a1f3d', '#c9a24a'], ['#2e5a4a', '#d8c27a'], ['#4a2e6a', '#e0b84a']];
  [[3.0, -7.4], [3.5, -6.3], [2.6, -5.5]].forEach(([x, z], i) => {
    const m = addLater(makePerson({ robe: magiColors[i][0], cloak: magiColors[i][0], crown: magiColors[i][1], skin: ['#c4946c', '#8a5a3c', '#d2a37f'][i], pose: 'offer', kneel: i === 0 }, flames, glowMat), x, z, 0, -8.3);
    const gift = mesh(geo('gift', () => new THREE.BoxGeometry(0.16, 0.12, 0.12)), mat('#c9a24a', { metalness: 0.7, roughness: 0.3 }), 0, -0.52, 0.06);
    m.userData.arms[1].add(gift);
  });
  const star = new THREE.Group();
  const starCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMat.map, color: '#fff6dc', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  starCore.scale.setScalar(5);
  const rays = mesh(new THREE.PlaneGeometry(0.4, 14), new THREE.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const rays2 = rays.clone(); rays2.rotation.z = Math.PI / 2;
  star.add(starCore, rays, rays2);
  star.position.set(0, 26, -16);
  laterGroup.add(star);
  laterGroup.visible = false;
  scene.add(laterGroup);

  /* Station markers */
  const markers = [];
  const markerGeo = new THREE.OctahedronGeometry(0.13, 0);
  const ringGeo = new THREE.TorusGeometry(0.22, 0.018, 6, 24);
  for (const st of STATIONS) {
    const m = new THREE.Group();
    const gem = mesh(markerGeo, new THREE.MeshBasicMaterial({ color: st.layer === 'later' ? '#9fd0ff' : st.layer === 'vision' ? '#ffe7a8' : '#ffd36b' }));
    const ring = mesh(ringGeo, gem.material);
    ring.rotation.x = Math.PI / 2;
    // A bigger invisible ball so it is easy to hit with a mouse or a laser.
    const hit = mesh(geo('hit', () => new THREE.SphereGeometry(0.35, 8, 6)), new THREE.MeshBasicMaterial({ visible: false }));
    m.add(gem, ring, hit);
    m.position.set(...st.target);
    m.userData.station = st;
    m.userData.base = st.target[1];
    markers.push(m);
    scene.add(m);
  }

  /* State */
  const layers = { vision: false, later: false };
  let currentTime = 'midnight';
  const tState = { ...TIMES.midnight, skyTop: new THREE.Color(), skyBottom: new THREE.Color(), fogC: new THREE.Color() };
  const tTarget = { skyTop: new THREE.Color(), skyBottom: new THREE.Color(), fogC: new THREE.Color() };
  function setTime(key, instant = false) {
    currentTime = key;
    const t = TIMES[key];
    tTarget.skyTop.set(t.sky[0]);
    tTarget.skyBottom.set(t.sky[1]);
    tTarget.fogC.set(t.fog);
    Object.assign(tTarget, { fogDensity: t.fogDensity, ambient: t.ambient, moon: t.moon, flames: t.flames, stars: t.stars });
    if (instant) {
      tState.skyTop.copy(tTarget.skyTop); tState.skyBottom.copy(tTarget.skyBottom); tState.fogC.copy(tTarget.fogC);
      Object.assign(tState, { fogDensity: t.fogDensity, ambient: t.ambient, moon: t.moon, flames: t.flames, stars: t.stars });
    }
    root.querySelectorAll('[data-gn-time]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.gnTime === key)));
    if (timeNote) timeNote.textContent = `${t.label}. ${t.note}`;
  }

  /* Info: HTML card on the flat page, a floating panel in VR */
  const vrPanel = createPanel(THREE, { width: 1.5, height: 0.95, accent: '#ffcf6b', background: 'rgba(20,14,8,0.92)' });
  vrPanel.visible = false;
  scene.add(vrPanel);
  let activeId = null;
  function showStation(st) {
    activeId = st.id;
    cardTitle.textContent = st.title;
    cardText.replaceChildren(...st.text.map(t => Object.assign(document.createElement('p'), { textContent: t })));
    cardSource.textContent = `${LAYERS[st.layer]} · ${st.source}`;
    card.dataset.layer = st.layer;
    card.hidden = false;
    list.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === st.id)));
    if (renderer.xr.isPresenting) {
      vrPanel.userData.setText(st.title, [...st.text, st.source]);
      const cam = renderer.xr.getCamera();
      const pos = cam.getWorldPosition(new THREE.Vector3());
      const dir = cam.getWorldDirection(new THREE.Vector3());
      dir.y = 0; dir.normalize();
      vrPanel.position.copy(pos).addScaledVector(dir, 1.3);
      vrPanel.position.y = pos.y - 0.15;
      vrPanel.lookAt(pos.x, vrPanel.position.y, pos.z);
      vrPanel.visible = true;
    }
  }
  card.querySelector('[data-gn-card-close]')?.addEventListener('click', () => { card.hidden = true; activeId = null; });

  /* Walking */
  let yOffset = 0;
  let hovered = null;
  const pointer = createPointer(THREE, renderer, {
    rig, camera, canvas,
    targets: () => [ground, ...markers.filter(m => m.visible)],
    onSelect: hit => { if (hit.object.userData.station) showStation(hit.object.userData.station); },
    onHover: obj => { hovered = obj; }
  });

  function goTo(st, animate = true) {
    const jump = () => {
      const [x, z] = clampToBounds(...st.view);
      pointer.teleportTo(new THREE.Vector3(x, 0, z));
      rig.position.y = groundHeight(rig.position.x, rig.position.z) + yOffset + (rig.userData.lift || 0);
      rig.updateMatrixWorld(true);
      if (!renderer.xr.isPresenting) pointer.face(new THREE.Vector3(...st.look));
      showStation(st);
    };
    if (!animate || reduceMotion() || !fade) { jump(); return; }
    fade.classList.add('is-on');
    setTimeout(() => { jump(); fade.classList.remove('is-on'); }, 260);
  }

  function step(dist) {
    const d = new THREE.Vector3();
    camera.getWorldDirection(d);
    d.y = 0;
    if (d.lengthSq() < 1e-6) return;
    rig.position.addScaledVector(d.normalize(), dist);
  }
  canvas.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'w') step(0.6);
    else if (k === 's') step(-0.6);
    else if (k === 'a') pointer.turn(0.15);
    else if (k === 'd') pointer.turn(-0.15);
    else return;
    e.preventDefault();
  });
  // On-screen pad: hold a button to keep moving.
  root.querySelectorAll('[data-gn-move]').forEach(btn => {
    let timer = null;
    const act = () => {
      const m = btn.dataset.gnMove;
      if (m === 'fwd') step(0.35); else if (m === 'back') step(-0.35);
      else if (m === 'left') pointer.turn(0.09); else if (m === 'right') pointer.turn(-0.09);
    };
    const stop = () => { clearInterval(timer); timer = null; };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); act(); stop(); timer = setInterval(act, 90); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });

  function keepInBounds() {
    const p = rig.position;
    [p.x, p.z] = clampToBounds(p.x, p.z);
    // The rock: inside the shelter is fine, the rock behind and beside it is not.
    const [cx, , cz] = CAVE.center;
    const rMax = CAVE.radius - 0.8;
    if (p.z < cz + 0.3 && !insideCave(p.x, p.z, { ...CAVE, radius: rMax })) {
      const dx = p.x - cx, dz = p.z - cz;
      if (Math.abs(dx) > rMax || dz > 0) p.z = cz + 0.3;               // beside the shelter: back out front
      else { const s = rMax / Math.hypot(dx, dz); p.x = cx + dx * s; p.z = cz + dz * s; }
    }
    const target = groundHeight(p.x, p.z) + yOffset + (rig.userData.lift || 0);
    p.y += (target - p.y) * 0.35;
  }

  /* Controls */
  root.querySelectorAll('[data-gn-time]').forEach(b => b.addEventListener('click', () => setTime(b.dataset.gnTime)));
  root.querySelectorAll('[data-gn-layer]').forEach(input => input.addEventListener('change', () => {
    layers[input.dataset.gnLayer] = input.checked;
    applyLayers();
  }));
  function applyLayers() {
    visionGroup.visible = layers.vision;
    laterGroup.visible = layers.later;
    for (const m of markers) m.visible = m.userData.station.layer === '1223' || layers[m.userData.station.layer];
    renderStations();
    if (activeId && !stationsFor(layers).some(s => s.id === activeId)) { card.hidden = true; activeId = null; }
  }
  function renderStations() {
    const shown = stationsFor(layers);
    list.replaceChildren(...shown.map((st, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = st.id;
      b.dataset.layer = st.layer;
      b.innerHTML = `<span class="gn-num">${i + 1}</span><span></span>`;
      b.lastChild.textContent = st.title;
      b.setAttribute('aria-current', String(st.id === activeId));
      b.addEventListener('click', () => goTo(st));
      li.append(b);
      return li;
    }));
  }
  const tourStep = dir => {
    const shown = stationsFor(layers);
    const i = shown.findIndex(s => s.id === activeId);
    const next = shown[(i + dir + shown.length) % shown.length] || shown[0];
    goTo(next);
  };
  root.querySelector('[data-gn-next]')?.addEventListener('click', () => tourStep(1));
  root.querySelector('[data-gn-prev]')?.addEventListener('click', () => tourStep(-1));

  const vrButton = root.querySelector('[data-gn-vr]');
  if (vrButton) {
    mountVRButton(renderer, {
      button: vrButton,
      status,
      rig,
      onStart: () => { yOffset = rig.position.y - groundHeight(rig.position.x, rig.position.z); setRunning(true); },
      onEnd: () => { yOffset = 0; vrPanel.visible = false; }
    });
  }

  /* Animate */
  const clock = new THREE.Clock();
  let elapsed = 0;
  const lerp = (a, b, k) => a + (b - a) * k;
  function tick() {
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;
    view.syncSize();
    pointer.update();
    keepInBounds();

    // Ease the time of night.
    const k = 1 - Math.exp(-dt * 2.2);
    tState.skyTop.lerp(tTarget.skyTop, k);
    tState.skyBottom.lerp(tTarget.skyBottom, k);
    tState.fogC.lerp(tTarget.fogC, k);
    for (const key of ['fogDensity', 'ambient', 'moon', 'flames', 'stars']) tState[key] = lerp(tState[key], tTarget[key], k);
    skyU.top.value.copy(tState.skyTop);
    skyU.bottom.value.copy(tState.skyBottom);
    scene.fog.color.copy(tState.fogC);
    scene.fog.density = tState.fogDensity;
    hemi.intensity = tState.ambient;
    moon.intensity = tState.moon;
    skyU.night.value = tState.stars;
    skyU.haze.value.copy(tState.fogC);
    sky.position.copy(rig.position);

    const still = reduceMotion();
    const flick = (phase, amt) => (still ? 1 : 1 + amt * (Math.sin(elapsed * 13 + phase) * 0.5 + Math.sin(elapsed * 23.7 + phase * 1.7) * 0.3));
    for (const f of flames) f.sprite.scale.setScalar(f.size * flick(f.phase, 0.12) * (0.55 + 0.45 * tState.flames));
    lights.forEach((l, i) => { l.intensity = l.userData.base * tState.flames * flick(i * 3.1, 0.08); });
    glowMat.opacity = Math.min(1, 0.35 + tState.flames);

    // Animals: slow head and tail.
    if (!still) {
      ox.userData.head.rotation.x = Math.sin(elapsed * 0.6) * 0.12 + 0.1;
      ox.userData.tail.rotation.z = Math.sin(elapsed * 1.7) * 0.25;
      donkey.userData.head.rotation.x = Math.sin(elapsed * 0.45 + 1) * 0.15 + 0.15;
      donkey.userData.tail.rotation.z = Math.sin(elapsed * 2.1 + 2) * 0.3;
      const [la, ra] = francis.userData.arms;
      if (!layers.vision) {
        la.rotation.x = -0.5 + Math.sin(elapsed * 1.3) * 0.18;
        ra.rotation.x = -0.5 + Math.sin(elapsed * 1.3 + 0.8) * 0.18;
      }
      priest.userData.arms.forEach((a, i) => { a.rotation.x = -1.25 + Math.sin(elapsed * 0.5 + i) * 0.05; });
    }

    // Celano's vision: Francis goes to the manger and bends over it.
    const fHome = francis.userData.home;
    const fGoal = layers.vision ? new THREE.Vector3(0.8, 0, -7.65) : fHome;
    francis.position.x = lerp(francis.position.x, fGoal.x, k * 0.8);
    francis.position.z = lerp(francis.position.z, fGoal.z, k * 0.8);
    if (layers.vision) {
      francis.lookAt(0, francis.position.y, -8.3);
      francis.userData.body.rotation.x = lerp(francis.userData.body.rotation.x, 0.35, k);
      francis.userData.arms.forEach(a => { a.rotation.x = lerp(a.rotation.x, -1.0, k); });
      halo.material.opacity = 0.6 + (still ? 0 : Math.sin(elapsed * 2) * 0.2);
    } else {
      francis.quaternion.slerp(francis.userData.homeQuat, k);
      francis.userData.body.rotation.x = lerp(francis.userData.body.rotation.x, 0, k);
    }
    if (laterGroup.visible && !still) star.rotation.z = Math.sin(elapsed * 0.3) * 0.05;

    // Procession: up the path at dusk, home again at dawn, gathered at midnight.
    const walking = currentTime !== 'midnight';
    let lead = null;
    walkers.forEach((w, i) => {
      w.visible = walking;
      if (!walking) return;
      let u = ((still ? 0 : elapsed * 0.018) + w.userData.offset) % 1;
      if (currentTime === 'dawn') u = 1 - u;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const side = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(w.userData.side);
      w.position.set(p.x + side.x, groundHeight(p.x + side.x, p.z + side.z), p.z + side.z);
      const ahead = currentTime === 'dawn' ? -1 : 1;
      w.lookAt(w.position.x + t.x * ahead, w.position.y, w.position.z + t.z * ahead);
      w.userData.body.position.y = still ? 0 : Math.abs(Math.sin(elapsed * 4 + i)) * 0.04;
      if (i === 4) lead = w.position;
    });
    procLight.visible = walking;
    if (lead) procLight.position.set(lead.x, lead.y + 2, lead.z);

    // Markers bob and the hovered one grows.
    for (const m of markers) {
      m.position.y = m.userData.base + (still ? 0 : Math.sin(elapsed * 2 + m.position.x) * 0.05);
      m.rotation.y += dt * 0.8;
      const s = m === hovered ? 1.5 : m.userData.station.id === activeId ? 1.25 : 1;
      m.scale.setScalar(lerp(m.scale.x, s, 0.2));
    }

    renderer.render(scene, camera);
  }

  let running = false;
  function setRunning(on) {
    const want = on || renderer.xr.isPresenting;
    if (want === running) return;
    running = want;
    if (running) clock.getDelta();
    renderer.setAnimationLoop(running ? tick : null);
  }

  // Start where the people came from: at the top of the path, looking at the rock.
  setTime('midnight', true);
  applyLayers();
  goTo(STATIONS.find(s => s.id === 'torches'), false);
  card.hidden = true;
  activeId = null;
  root.classList.add('is-ready');

  if (window.SimKit?.onScreen) window.SimKit.onScreen(root.querySelector('figure') || root, on => setRunning(on));
  else setRunning(true);

  window.addEventListener('resize', () => { if (!running) { view.syncSize(); renderer.render(scene, camera); } });
}

/** Every station as plain text: for print, screen readers, and browsers without WebGL. */
function renderTextVersion(root) {
  const host = root.querySelector('[data-gn-text]');
  if (!host) return;
  host.replaceChildren(...STATIONS.map(st => {
    const li = document.createElement('li');
    li.dataset.layer = st.layer;
    const h = document.createElement('strong');
    h.textContent = st.title;
    const tag = document.createElement('span');
    tag.className = 'gn-text-layer';
    tag.textContent = ` (${LAYERS[st.layer]})`;
    li.append(h, tag, ...st.text.map(t => Object.assign(document.createElement('p'), { textContent: t })));
    const src = document.createElement('p');
    src.className = 'gn-text-source';
    src.textContent = st.source;
    li.append(src);
    return li;
  }));
}

function boot() {
  document.querySelectorAll('[data-greccio-sim]').forEach(root => {
    renderTextVersion(root);
    try {
      mount(root);
    } catch (error) {
      console.error(error);
      root.classList.add('is-failed');
      const s = root.querySelector('[data-gn-status]');
      if (s) s.textContent = 'This browser could not start the 3D scene (WebGL is needed). The station list below still has every stop.';
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
