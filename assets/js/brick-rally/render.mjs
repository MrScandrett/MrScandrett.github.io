// Brick Rally renderer: the garage turntable/editor and the race scene, on one canvas,
// with the site's single pinned Three.js build.

import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { W, L, H, CELL, LAYER, WHEEL_R, PALETTE, buildCarMesh, wheelLayout, bounds, hexToRgb } from './car-model.mjs';
import { buildTrack, locate, pointAt } from './track.mjs';

const BODY_LIFT = WHEEL_R * 0.55;

const THEMES = {
  baseplate: { sky: 0x9ed4ff, fog: 0xbfe3ff, ground: '#3f9c4a', stud: '#4fb25a', apron: 0x5fb36a, curbA: '#c91a09', curbB: '#f4f4f4', dust: '#78c96c', props: ['tree', 'pile'] },
  desert: { sky: 0xf6d7a4, fog: 0xf3dcb4, ground: '#d9b46c', stud: '#e5c47e', apron: 0xc9a35d, curbA: '#c91a09', curbB: '#f4f4f4', dust: '#e7c680', props: ['cactus', 'pile'] },
  volcano: { sky: 0x3b2a3f, fog: 0x4a3040, ground: '#4b4346', stud: '#5a5154', apron: 0x5d5155, curbA: '#fe8a18', curbB: '#1b2a34', dust: '#7a6868', props: ['rock', 'lava'] },
  alpine: { sky: 0xb8dcff, fog: 0xd8ecff, ground: '#e4eef7', stud: '#f2f7fc', apron: 0xc2d8eb, curbA: '#0077cc', curbB: '#f4f4f4', dust: '#ffffff', props: ['pine', 'ice'] },
  neon: { sky: 0x0d1226, fog: 0x131936, ground: '#1f2538', stud: '#2b334d', apron: 0x2a314a, curbA: '#00e5ff', curbB: '#ff2e93', dust: '#57d4ff', props: ['tower', 'neon'], night: true },
};

function studTexture(base, stud, { noseArrow = false } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = noseArrow ? 256 : 64;
  const g = c.getContext('2d');
  if (noseArrow) {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const ox = x * 64, oy = y * 64;
      g.fillStyle = base; g.fillRect(ox, oy, 64, 64);
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.beginPath(); g.arc(ox + 34, oy + 34, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = stud;
      g.beginPath(); g.arc(ox + 32, oy + 32, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.beginPath(); g.arc(ox + 29, oy + 29, 6, 0, Math.PI * 2); g.fill();
    }
  } else {
    g.fillStyle = base; g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.beginPath(); g.arc(34, 34, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = stud;
    g.beginPath(); g.arc(32, 32, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)';
    g.beginPath(); g.arc(29, 29, 6, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roadTexture(night = false) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = night ? '#272c3c' : '#5b5f63'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.06)`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  g.fillStyle = night ? '#00e5ff' : '#f4f4f4'; g.fillRect(62, 0, 4, 64);
  g.fillStyle = night ? '#ff4fa8' : '#e8e8e8'; g.fillRect(2, 0, 3, 128); g.fillRect(123, 0, 3, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function checkerTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? '#111' : '#fafafa';
    g.fillRect(x * 16, y * 16, 16, 16);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function boostPadTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#092238';
  g.fillRect(0, 0, 64, 128);
  g.fillStyle = '#00e5ff';
  g.fillRect(0, 0, 5, 128);
  g.fillRect(59, 0, 5, 128);
  for (let i = 0; i < 3; i++) {
    const y = 18 + i * 38;
    g.fillStyle = i === 1 ? '#ffd400' : '#3bf2ff';
    g.beginPath();
    g.moveTo(12, y + 24);
    g.lineTo(32, y);
    g.lineTo(52, y + 24);
    g.lineTo(44, y + 24);
    g.lineTo(32, y + 10);
    g.lineTo(20, y + 24);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function chevronTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#181c24';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ffd400';
  g.beginPath();
  g.moveTo(14, 10); g.lineTo(36, 32); g.lineTo(14, 54);
  g.lineTo(28, 54); g.lineTo(50, 32); g.lineTo(28, 10);
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function labelSprite(text, color = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = '700 30px system-ui, sans-serif';
  const w = Math.min(244, g.measureText(text).width + 28);
  g.fillStyle = 'rgba(10,14,22,.72)';
  g.beginPath(); g.roundRect((256 - w) / 2, 8, w, 46, 23); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 32, 230);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(4, 1, 1);
  return s;
}

function bodyGeometry(cells, opts) {
  const m = buildCarMesh(cells, opts);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  const lin = new Float32Array(m.colors.length);
  const tmp = new THREE.Color();
  for (let i = 0; i < lin.length; i += 3) {
    tmp.setRGB(m.colors[i], m.colors[i + 1], m.colors[i + 2], THREE.SRGBColorSpace);
    lin[i] = tmp.r; lin[i + 1] = tmp.g; lin[i + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(lin, 3));
  geo.computeBoundingSphere();
  return geo;
}

function scanBodyGeometry(mesh, targetSize) {
  const b = mesh.bounds || { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5], size: [1, 1, 1] };
  const sx = Math.max(b.size[0], 1e-4);
  const sy = Math.max(b.size[1], 1e-4);
  const sz = Math.max(b.size[2], 1e-4);
  const fitW = Math.max(targetSize.w, 1.4);
  const fitH = Math.max(targetSize.h, 0.9);
  const fitL = Math.max(targetSize.l, 2.2);
  const s = Math.min(fitW / sx, fitH / sy, fitL / sz);
  const cx = (b.min[0] + b.max[0]) / 2;
  const cy = b.min[1];
  const cz = (b.min[2] + b.max[2]) / 2;

  const pos = new Float32Array(mesh.positions.length);
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (mesh.positions[i] - cx) * s;
    pos[i + 1] = (mesh.positions[i + 1] - cy) * s;
    pos[i + 2] = (mesh.positions[i + 2] - cz) * s;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(mesh.normals), 3));
  if (mesh.colors) {
    const lin = new Float32Array(mesh.colors.length);
    const tmp = new THREE.Color();
    for (let i = 0; i < lin.length; i += 3) {
      tmp.setRGB(mesh.colors[i], mesh.colors[i + 1], mesh.colors[i + 2], THREE.SRGBColorSpace);
      lin[i] = tmp.r; lin[i + 1] = tmp.g; lin[i + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(lin, 3));
  }
  if (mesh.indices) geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
  geo.computeBoundingSphere();
  return { geo, height: sy * s };
}

// Module-level shared WebGL resources — NEVER disposed by disposeScene().
const wheelGeo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.34, 18).rotateZ(Math.PI / 2);
const hubGeo = new THREE.CylinderGeometry(WHEEL_R * 0.5, WHEEL_R * 0.5, 0.36, 12).rotateZ(Math.PI / 2);
const treadGeo = new THREE.BoxGeometry(0.36, 0.08, 0.16);
const lightGeo = new THREE.BoxGeometry(0.18, 0.12, 0.06);
const boostGeo = new THREE.BoxGeometry(0.24, 0.16, 0.36);
const sparkGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);

const tyreMat = new THREE.MeshLambertMaterial({ color: 0x1b1d20 });
const hubMat = new THREE.MeshPhongMaterial({ color: 0xc9ccd1, shininess: 90, specular: new THREE.Color(0x666666) });
const bodyMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: new THREE.Color(0x3a3a3a) });
const glassMat = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.58, shininess: 150, specular: new THREE.Color(0xffffff) });
const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff6c7 });
const taillightMat = new THREE.MeshBasicMaterial({ color: 0x991212 });
const brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
const boostGlowMat = new THREE.MeshBasicMaterial({ color: 0x3bf2ff, transparent: true, opacity: 0.85 });
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

const SHARED = new Set([
  wheelGeo, hubGeo, treadGeo, lightGeo, boostGeo, sparkGeo,
  tyreMat, hubMat, bodyMat, glassMat, headlightMat, taillightMat,
  brakeMat, boostGlowMat, shadowMat, shadowTex,
]);

/** A drivable car object: glossy body + translucent glass + lights + four wheels + soft shadow. */
export function makeCarObject(cells, { fixedOrigin = false, label = null, customMesh = null } = {}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = BODY_LIFT;
  root.add(bodyGroup);

  const m = buildCarMesh(cells, { studs: false });
  const useFixed = fixedOrigin && !customMesh;
  let bodyGeo, glassGeo = null, bodyHeight = m.size.h;
  if (customMesh) {
    const built = scanBodyGeometry(customMesh, m.size);
    bodyGeo = built.geo;
    bodyHeight = built.height;
  } else {
    bodyGeo = bodyGeometry(cells, { fixedOrigin: useFixed, excludeGlass: true });
    const gGeo = bodyGeometry(cells, { fixedOrigin: useFixed, onlyGlass: true });
    if (gGeo.getAttribute('position').count > 0) glassGeo = gGeo;
    else gGeo.dispose();
  }
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  bodyGroup.add(body);
  let glassMesh = null;
  if (glassGeo) {
    glassMesh = new THREE.Mesh(glassGeo, glassMat);
    bodyGroup.add(glassMesh);
  }

  // Headlights, tail/brake lights, and boost flame mounted at the car bounds
  const b = bounds(cells) || { x0: 1, x1: 8, y0: 0, y1: 1, z0: 1, z1: 14 };
  const cx = useFixed ? ((b.x0 + b.x1 + 1) / 2 - W / 2) * CELL : 0;
  const cz = useFixed ? ((b.z0 + b.z1 + 1) / 2 - L / 2) * CELL : 0;
  const zFront = cz + m.size.l / 2 + 0.02;
  const zRear = cz - m.size.l / 2 - 0.02;
  const lightX = Math.max(0.22, m.size.w * 0.34);
  const lightY = Math.min(bodyHeight * 0.65, LAYER * 1.45);

  const tailLights = [];
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(lightGeo, headlightMat);
    hl.position.set(cx + sx * lightX, lightY, zFront);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(lightGeo, taillightMat);
    tl.position.set(cx + sx * lightX, lightY, zRear);
    bodyGroup.add(tl);
    tailLights.push(tl);
  }
  const boostGlow = new THREE.Mesh(boostGeo, boostGlowMat);
  boostGlow.position.set(cx, LAYER * 0.55, zRear - 0.16);
  boostGlow.visible = false;
  bodyGroup.add(boostGlow);

  const wheels = [];
  for (const w of wheelLayout(cells, { fixedOrigin: useFixed })) {
    const steer = new THREE.Group();
    steer.position.set(w.x, WHEEL_R, w.z);
    const spin = new THREE.Group();
    spin.add(new THREE.Mesh(wheelGeo, tyreMat), new THREE.Mesh(hubGeo, hubMat));
    for (let k = 0; k < 6; k++) {
      const t = new THREE.Mesh(treadGeo, tyreMat);
      t.position.set(0, Math.cos(k * Math.PI / 3) * WHEEL_R, Math.sin(k * Math.PI / 3) * WHEEL_R);
      t.rotation.x = -k * Math.PI / 3;
      spin.add(t);
    }
    steer.add(spin);
    root.add(steer);
    wheels.push({ steer, spin, front: w.front });
  }

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(m.size.w + 1.2, m.size.l + 1.2).rotateX(-Math.PI / 2), shadowMat);
  shadow.position.y = 0.03;
  root.add(shadow);
  if (label) { label.position.y = BODY_LIFT + bodyHeight + 1.3; root.add(label); }

  return {
    root, body: bodyGroup, wheels,
    pose(state) {
      root.position.set(state.x, 0, state.z);
      root.rotation.y = state.h;
      for (const w of wheels) {
        if (w.front) w.steer.rotation.y = -(state.steer || 0) * 0.45;
        w.spin.rotation.x = state.wheelSpin || 0;
      }
      const sp = Math.hypot(state.vx || 0, state.vz || 0);
      bodyGroup.rotation.z = (state.steer || 0) * Math.min(1, sp / 40) * 0.055;
      bodyGroup.rotation.x = state.pitch || 0;
      bodyGroup.position.y = BODY_LIFT + (state.bump || 0) * 0.14;
      const brkMat = state.braking ? brakeMat : taillightMat;
      for (const tl of tailLights) tl.material = brkMat;
      if ((state.boost || 0) > 0) {
        boostGlow.visible = true;
        const pulse = 0.9 + Math.sin(performance.now() * 0.04) * 0.2;
        boostGlow.scale.set(pulse, pulse, 1 + pulse * 0.7);
      } else {
        boostGlow.visible = false;
      }
    },
    dispose() {
      bodyGeo.dispose();
      glassGeo?.dispose();
      shadow.geometry.dispose();
      if (label) { label.material.map.dispose(); label.material.dispose(); }
    },
  };
}

// ---------------------------------------------------------------------------------------

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
    this.mode = null;
    this.cameraMode = 'chase';
    this.cameraShake = 0;
    this._boostTex = null;
    this._startLights = [];
    this._particles = null;
    this._pData = [];
    this._pDummy = new THREE.Object3D();
    this._pColor = new THREE.Color();
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (this._w === w && this._h === h) return;
    this._w = w; this._h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _lights(scene, sky = 0xddeeff, ground = 0x445533, keyIntensity = 1.6, rimIntensity = 0.7) {
    scene.add(new THREE.HemisphereLight(sky, ground, 1.45));
    const sun = new THREE.DirectionalLight(0xffffff, keyIntensity);
    sun.position.set(30, 60, 20);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x99ccff, rimIntensity);
    rim.position.set(-25, 22, -30);
    scene.add(rim);
  }

  // ---------------- garage ----------------

  showGarage() {
    this.disposeScene();
    this.mode = 'garage';
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1d2633);
    this._lights(scene, 0xffffff, 0x334455, 1.7, 0.9);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.25, 48), new THREE.MeshLambertMaterial({ color: 0x8a9099 }));
    plate.position.y = -0.13;
    scene.add(plate);
    const rimRing = new THREE.Mesh(
      new THREE.RingGeometry(4.15, 4.28, 64).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x385880, side: THREE.DoubleSide })
    );
    rimRing.position.y = 0.008;
    scene.add(rimRing);
    const tex = studTexture('#5b616b', '#6c727c');
    tex.repeat.set(16, 16);
    const top = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex }));
    top.position.y = 0.005;
    scene.add(top);

    // Subtle nose direction arrow on turntable (+z = front)
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0.55);
    arrowShape.lineTo(0.42, 0);
    arrowShape.lineTo(0.18, 0);
    arrowShape.lineTo(0.18, -0.35);
    arrowShape.lineTo(-0.18, -0.35);
    arrowShape.lineTo(-0.18, 0);
    arrowShape.lineTo(-0.42, 0);
    arrowShape.closePath();
    const noseArrow = new THREE.Mesh(
      new THREE.ShapeGeometry(arrowShape).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    noseArrow.position.set(0, 0.014, 3.05);
    scene.add(noseArrow);

    // build volume outline (only shown while building)
    const box = new THREE.Box3(new THREE.Vector3(-W / 2 * CELL, BODY_LIFT, -L / 2 * CELL), new THREE.Vector3(W / 2 * CELL, BODY_LIFT + H * LAYER, L / 2 * CELL));
    this.volume = new THREE.Box3Helper(box, 0x6fb7ff);
    this.volume.visible = false;
    scene.add(this.volume);

    const ghostGeo = new THREE.BoxGeometry(CELL, LAYER, CELL);
    this.ghost = new THREE.Mesh(ghostGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }));
    const ghostEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(ghostGeo),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
    );
    this.ghost.add(ghostEdge);
    this.ghost.visible = false;
    scene.add(this.ghost);

    this.turntable = new THREE.Group();
    scene.add(this.turntable);
    this.camera.fov = 45; this.camera.near = 0.05; this.camera.updateProjectionMatrix();
    this.camera.position.set(4.6, 3.2, 5.4);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.set(0, 0.9, 0);
    this.controls.enableDamping = true;
    this.controls.minDistance = 3; this.controls.maxDistance = 14;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.autoRotate = true; this.controls.autoRotateSpeed = 1.2;
    this.controls.enablePan = false;
  }

  setGarageCar(cells, customMesh = null) {
    if (this.garageCar) { this.turntable.remove(this.garageCar.root); this.garageCar.dispose(); }
    this.garageCar = makeCarObject(cells, { fixedOrigin: true, customMesh });
    this.garageCar.pose({ x: 0, z: 0, h: 0 });
    this.turntable.add(this.garageCar.root);
    this.pickMesh?.geometry.dispose();
    this.pickMesh = new THREE.Mesh(bodyGeometry(cells, { studs: false, fixedOrigin: true }), new THREE.MeshBasicMaterial({ visible: false }));
    this.pickMesh.position.y = BODY_LIFT;
    this.cells = cells;
  }

  setBuilding(on) {
    this.building = on;
    if (!this.controls) return;
    this.controls.autoRotate = !on;
    this.volume.visible = on;
    if (!on) this.ghost.visible = false;
  }

  /**
   * What a click at (clientX, clientY) touches in the editor: the brick hit (`hit`) and the
   * empty cell next to the face hit (`add`), both as {x, y, z} grid cells or null.
   */
  pick(clientX, clientY) {
    if (this.mode !== 'garage' || !this.pickMesh) return null;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    this.pickMesh.updateMatrixWorld();
    const toCell = (p) => ({ x: Math.floor(p.x / CELL + W / 2), y: Math.floor((p.y - BODY_LIFT) / LAYER), z: Math.floor(p.z / CELL + L / 2) });
    const inside = (c) => c.x >= 0 && c.y >= 0 && c.z >= 0 && c.x < W && c.y < H && c.z < L;
    const hits = ray.intersectObject(this.pickMesh);
    if (hits.length) {
      const h = hits[0], n = h.face.normal;
      const hit = toCell(h.point.clone().addScaledVector(n, -0.01));
      const add = toCell(h.point.clone().addScaledVector(n, 0.01));
      return { hit: inside(hit) ? hit : null, add: inside(add) ? add : null };
    }
    // empty spot on the floor of the build volume
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BODY_LIFT);
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, p)) {
      const c = toCell(p.setY(BODY_LIFT + 0.01));
      if (inside(c)) return { hit: null, add: c };
    }
    return null;
  }

  showGhost(cell, color) {
    if (!this.ghost) return;
    if (!cell) { this.ghost.visible = false; return; }
    this.ghost.visible = true;
    this.ghost.material.color.set(color || '#ffffff');
    this.ghost.position.set((cell.x + 0.5 - W / 2) * CELL, BODY_LIFT + (cell.y + 0.5) * LAYER, (cell.z + 0.5 - L / 2) * CELL);
  }

  // ---------------- race ----------------

  loadTrack(def) {
    this.disposeScene();
    this.mode = 'race';
    const T = this.track = buildTrack(def);
    const th = THEMES[def.theme] || THEMES.baseplate;
    this.theme = th;
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(th.sky);
    scene.fog = new THREE.Fog(th.fog, 125, 420);
    this._lights(scene, th.night ? 0x6688cc : 0xffffff, th.apron, th.night ? 1.15 : 1.6, th.night ? 0.9 : 0.65);
    this.camera.fov = 65; this.camera.near = 0.1; this.camera.updateProjectionMatrix();

    // ground: one huge baseplate
    const gt = studTexture(th.ground, th.stud);
    gt.repeat.set(220, 220);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(440, 440).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: gt }));
    scene.add(ground);

    // road + apron ribbons
    const ribbon = (half, y, uv) => {
      const pos = [], uvs = [], idx = [];
      for (let i = 0; i <= T.N; i++) {
        const k = i % T.N, rx = T.tz[k], rz = -T.tx[k];
        pos.push(T.xs[k] - rx * half, y, T.zs[k] - rz * half, T.xs[k] + rx * half, y, T.zs[k] + rz * half);
        const v = (i === T.N ? T.length : T.s[k]) / 8;
        uvs.push(0, v, 1, v);
        if (i < T.N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    scene.add(new THREE.Mesh(ribbon(T.wall, 0.02, false), new THREE.MeshLambertMaterial({ color: th.apron, side: THREE.DoubleSide })));
    scene.add(new THREE.Mesh(ribbon(T.half, 0.05, true), new THREE.MeshLambertMaterial({ map: roadTexture(th.night), side: THREE.DoubleSide })));

    // animated boost pads
    this._boostTex = boostPadTexture();
    const padGeo = new THREE.PlaneGeometry(3.2, 5.4).rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshBasicMaterial({ map: this._boostTex, transparent: true, opacity: 0.94 });
    for (const pad of T.boosts || []) {
      const pm = new THREE.Mesh(padGeo, padMat);
      pm.position.set(pad.x, 0.08, pad.z);
      pm.rotation.y = pad.h;
      scene.add(pm);
    }

    // start line + gantry + 3 signal lights
    const p0 = pointAt(T, 0), heading = Math.atan2(p0.tx, p0.tz);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(T.def.width, 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: checkerTexture() }));
    line.position.set(p0.x, 0.07, p0.z); line.rotation.y = heading;
    scene.add(line);
    const gantry = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(1, 7, 1);
    const red = new THREE.MeshLambertMaterial({ color: th.night ? 0x00a8cc : 0xc91a09 });
    for (const s of [-1, 1]) { const pl = new THREE.Mesh(pillarGeo, red); pl.position.set(s * (T.half + 1.2), 3.5, 0); gantry.add(pl); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(T.def.width + 3.4, 1.4, 1), new THREE.MeshLambertMaterial({ map: checkerTexture() }));
    beam.position.y = 7.4; gantry.add(beam);

    this._startLights = [];
    const lightPodGeo = new THREE.BoxGeometry(3.4, 1.0, 0.4);
    const lightPod = new THREE.Mesh(lightPodGeo, new THREE.MeshLambertMaterial({ color: 0x181c24 }));
    lightPod.position.set(0, 6.2, -0.55);
    gantry.add(lightPod);
    const bulbGeo = new THREE.SphereGeometry(0.32, 12, 10);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x333844 });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set((i - 1) * 1.05, 6.2, -0.78);
      gantry.add(bulb);
      this._startLights.push(mat);
    }
    gantry.position.set(p0.x, 0, p0.z); gantry.rotation.y = heading;
    scene.add(gantry);

    // curbs and brick walls (instanced)
    const curbGeo = new THREE.BoxGeometry(0.9, 0.18, 1.9);
    const wallGeo = new THREE.BoxGeometry(0.8, 0.96, 1.9);
    const curbN = Math.floor(T.length / 2) * 2, wallN = Math.floor(T.length / 2) * 2 * 2;
    const curbs = new THREE.InstancedMesh(curbGeo, new THREE.MeshLambertMaterial(), curbN);
    const walls = new THREE.InstancedMesh(wallGeo, new THREE.MeshLambertMaterial(), wallN);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const col = new THREE.Color();
    const wallColors = th.night ? [2, 9, 12, 13, 6].map(i => PALETTE[i].hex) : [1, 2, 3, 6, 7, 9].map(i => PALETTE[i].hex);
    let ci = 0, wi = 0, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < Math.floor(T.length / 2); k++) {
      const p = pointAt(T, k * 2 + 1);
      q.setFromAxisAngle(up, Math.atan2(p.tx, p.tz));
      for (const side of [-1, 1]) {
        v.set(p.x + p.tz * side * (T.half + 0.45), 0.09, p.z - p.tx * side * (T.half + 0.45));
        curbs.setMatrixAt(ci, m4.compose(v, q, one));
        curbs.setColorAt(ci++, col.set(k % 2 ? th.curbB : th.curbA));
        for (let row = 0; row < 2; row++) {
          const pp = pointAt(T, k * 2 + 1 + row);
          v.set(pp.x + pp.tz * side * (T.wall + 0.4), 0.48 + row * 0.96, pp.z - pp.tx * side * (T.wall + 0.4));
          q.setFromAxisAngle(up, Math.atan2(pp.tx, pp.tz));
          walls.setMatrixAt(wi, m4.compose(v, q, one));
          walls.setColorAt(wi++, col.set(wallColors[Math.floor(rnd() * wallColors.length)]));
        }
      }
    }
    curbs.count = ci; walls.count = wi;
    scene.add(curbs, walls);

    // corner warning chevrons on sharp bends
    const chevMat = new THREE.MeshBasicMaterial({ map: chevronTexture(), side: THREE.DoubleSide });
    const chevGeo = new THREE.PlaneGeometry(2.1, 1.4);
    const postGeo = new THREE.BoxGeometry(0.25, 2.2, 0.25);
    const postMat = new THREE.MeshLambertMaterial({ color: 0x22262e });
    let lastChevS = -20;
    for (let i = 0; i < T.N; i += 2) {
      if (T.curv[i] < 0.048 || T.s[i] - lastChevS < 11) continue;
      lastChevS = T.s[i];
      const a1 = Math.atan2(T.tx[(i - 2 + T.N) % T.N], T.tz[(i - 2 + T.N) % T.N]);
      const a2 = Math.atan2(T.tx[(i + 2) % T.N], T.tz[(i + 2) % T.N]);
      let dAng = a2 - a1;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      // Place on the outside of the turn
      const outSide = dAng > 0 ? 1 : -1;
      const sx = T.xs[i] + T.tz[i] * outSide * (T.wall + 1.4);
      const sz = T.zs[i] - T.tx[i] * outSide * (T.wall + 1.4);
      const sign = new THREE.Group();
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.y = 1.1;
      const board = new THREE.Mesh(chevGeo, chevMat);
      board.position.y = 2.0;
      // Point chevron in the turn direction
      if (dAng < 0) board.rotation.z = Math.PI;
      sign.add(post, board);
      sign.position.set(sx, 0, sz);
      sign.rotation.y = Math.atan2(T.tx[i], T.tz[i]) + Math.PI;
      scene.add(sign);
    }

    // neon light arches along track
    if (th.night) {
      const archMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
      const archSideGeo = new THREE.BoxGeometry(0.45, 7.5, 0.45);
      const archTopGeo = new THREE.BoxGeometry(T.def.width + 5, 0.45, 0.45);
      for (let s = 45; s < T.length - 30; s += 55) {
        const pa = pointAt(T, s);
        const ag = new THREE.Group();
        for (const side of [-1, 1]) {
          const st = new THREE.Mesh(archSideGeo, archMat);
          st.position.set(side * (T.half + 2.2), 3.75, 0);
          ag.add(st);
        }
        const topBar = new THREE.Mesh(archTopGeo, archMat);
        topBar.position.y = 7.5;
        ag.add(topBar);
        ag.position.set(pa.x, 0, pa.z);
        ag.rotation.y = Math.atan2(pa.tx, pa.tz);
        scene.add(ag);
      }
    }

    // scenery outside the walls (shared geometries & materials to keep draw calls low)
    const props = new THREE.Group();
    const tryPlace = (x, z, clear) => Math.abs(locate(T, x, z).lateral) > T.wall + clear;
    const matCache = new Map();
    const geoCache = new Map();
    const getMat = (c) => {
      const k = String(c);
      let mm = matCache.get(k);
      if (!mm) { mm = new THREE.MeshLambertMaterial({ color: c }); matCache.set(k, mm); }
      return mm;
    };
    const getGeo = (w, h, d) => {
      const k = `${w}|${h}|${d}`;
      let gg = geoCache.get(k);
      if (!gg) { gg = new THREE.BoxGeometry(w, h, d); geoCache.set(k, gg); }
      return gg;
    };
    const box = (w, h, d, color, x, y, z) => {
      const m = new THREE.Mesh(getGeo(w, h, d), getMat(color));
      m.position.set(x, y, z);
      props.add(m);
    };

    // Brick grandstand near the start/finish straight
    for (const side of [1, -1]) {
      const gs = pointAt(T, T.length - 12);
      const gx = gs.x + gs.tz * side * (T.wall + 8.5);
      const gz = gs.z - gs.tx * side * (T.wall + 8.5);
      if (tryPlace(gx, gz, 5)) {
        const stand = new THREE.Group();
        const seatColors = [1, 2, 3, 6, 7, 9, 12];
        for (let tier = 0; tier < 3; tier++) {
          const step = new THREE.Mesh(getGeo(16, 1.0, 2.0), getMat(0x5a606b));
          step.position.set(0, 0.5 + tier * 1.0, tier * 1.8 * side);
          stand.add(step);
          for (let sx = -6.5; sx <= 6.5; sx += 1.6) {
            if (rnd() < 0.25) continue;
            const head = new THREE.Mesh(getGeo(0.75, 0.85, 0.75), getMat(PALETTE[seatColors[Math.floor(rnd() * seatColors.length)]].hex));
            head.position.set(sx, 1.42 + tier * 1.0, tier * 1.8 * side);
            stand.add(head);
          }
        }
        stand.position.set(gx, 0, gz);
        stand.rotation.y = Math.atan2(gs.tx, gs.tz) + Math.PI / 2;
        props.add(stand);
        break;
      }
    }

    let placed = 0;
    for (let tries = 0; tries < 900 && placed < 90; tries++) {
      const x = (rnd() - 0.5) * 380, z = (rnd() - 0.5) * 380;
      if (!tryPlace(x, z, 6)) continue;
      placed++;
      const kind = th.props[Math.floor(rnd() * th.props.length)];
      if (kind === 'tree') { box(0.8, 2.4, 0.8, 0x6b4226, x, 1.2, z); box(3.2, 1.2, 3.2, 0x237841, x, 3, z); box(2.2, 1.2, 2.2, 0x2f8f4e, x, 4.2, z); box(1.2, 1.2, 1.2, 0x3aa35c, x, 5.4, z); }
      else if (kind === 'pine') { box(0.8, 2.0, 0.8, 0x5c3a21, x, 1.0, z); box(3.4, 1.4, 3.4, 0x1e5c45, x, 2.6, z); box(2.4, 1.4, 2.4, 0x2b7559, x, 4.0, z); box(1.4, 1.2, 1.4, 0xe8f3fc, x, 5.2, z); }
      else if (kind === 'ice') { box(2.6, 1.8, 2.2, 0x99d6ff, x, 0.9, z); box(1.4, 1.4, 1.4, 0xd8f2ff, x + 0.5, 2.4, z); }
      else if (kind === 'cactus') { box(1, 4, 1, 0x3c7d3a, x, 2, z); box(2.4, 0.8, 0.8, 0x3c7d3a, x, 2.2, z); box(0.8, 1.6, 0.8, 0x3c7d3a, x - 1, 3, z); }
      else if (kind === 'rock') { box(3, 1.6, 2.4, 0x3a3436, x, 0.8, z); box(1.6, 1, 1.4, 0x2d2829, x + 0.6, 2, z); }
      else if (kind === 'lava') { box(3, 0.2, 3, 0xff5a1f, x, 0.1, z); box(1.2, 0.3, 1.2, 0xffc13b, x, 0.2, z); }
      else if (kind === 'tower') {
        const h = 5 + Math.floor(rnd() * 8);
        box(3.2, h, 3.2, 0x1b2338, x, h / 2, z);
        box(3.3, 0.4, 3.3, rnd() < 0.5 ? 0x00e5ff : 0xff2e93, x, h - 0.6, z);
      } else if (kind === 'neon') {
        box(0.5, 3.2, 0.5, 0x2a334d, x, 1.6, z);
        box(1.8, 0.9, 0.6, rnd() < 0.5 ? 0xffd400 : 0x00e5ff, x, 3.3, z);
      } else {
        for (let b = 0; b < 4; b++) box(2, 0.96, 1, wallColors[Math.floor(rnd() * wallColors.length)], x + (b % 2) * 1.1, 0.48 + Math.floor(b / 2) * 0.96, z + (b % 2) * 0.4);
      }
    }
    if (def.theme === 'volcano') {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(6, 26, 30, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0x3a2f31 }));
      cone.position.set(0, 15, 0);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(6, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a1a }));
      glow.position.set(0, 29.5, 0);
      if (tryPlace(0, 0, 18)) props.add(cone, glow);
    }
    scene.add(props);

    // pooled instanced particles
    this._pData = [];
    this._particles = new THREE.InstancedMesh(sparkGeo, new THREE.MeshBasicMaterial(), 200);
    this._particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._particles.count = 0;
    this._particles.frustumCulled = false;
    scene.add(this._particles);

    this.cars = new Map();
    this.cam = null;
    this.cameraShake = 0;
  }

  setStartLights(stage) {
    // stage: 0=off, 1..3=red lights, 4=all green
    for (let i = 0; i < this._startLights.length; i++) {
      const mat = this._startLights[i];
      if (!mat) continue;
      if (stage === 4) mat.color.setHex(0x39d98a);
      else if (stage > i) mat.color.setHex(0xff3333);
      else mat.color.setHex(0x333844);
    }
  }

  // ---------------- particles ----------------

  emitParticle(x, y, z, vx, vy, vz, colorHex, life = 0.45, scale = 1) {
    if (!this._particles) return;
    if (this._pData.length >= 200) this._pData.shift();
    this._pData.push({ x, y, z, vx, vy, vz, color: colorHex, life, maxLife: life, scale });
  }

  emitDriftSparks(car) {
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    const rx = Math.cos(car.h), rz = -Math.sin(car.h);
    const color = car.driftCharge >= 1.35 ? 0xff9f1a : car.driftCharge >= 0.65 ? 0x3bf2ff : 0xdde6f2;
    for (const sx of [-0.95, 0.95]) {
      if (Math.random() > 0.6) continue;
      this.emitParticle(
        car.x - fx * 1.4 + rx * sx,
        0.25,
        car.z - fz * 1.4 + rz * sx,
        -fx * 4 + (Math.random() - 0.5) * 3,
        1.5 + Math.random() * 2.5,
        -fz * 4 + (Math.random() - 0.5) * 3,
        color,
        0.32,
        car.driftCharge >= 0.65 ? 0.95 : 0.7
      );
    }
  }

  emitBoostFlame(car) {
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    const col = Math.random() < 0.5 ? 0xffd400 : 0x00e5ff;
    this.emitParticle(
      car.x - fx * 1.85 + (Math.random() - 0.5) * 0.4,
      0.42,
      car.z - fz * 1.85 + (Math.random() - 0.5) * 0.4,
      -fx * 7 + (Math.random() - 0.5) * 2,
      0.8 + Math.random() * 1.4,
      -fz * 7 + (Math.random() - 0.5) * 2,
      col,
      0.26,
      1.15
    );
  }

  emitDust(car) {
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    const col = this.theme?.dust || '#ccb88a';
    this.emitParticle(
      car.x - fx * 1.5 + (Math.random() - 0.5) * 1.4,
      0.2,
      car.z - fz * 1.5 + (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 2.5,
      1.2 + Math.random() * 1.6,
      (Math.random() - 0.5) * 2.5,
      col,
      0.38,
      0.95
    );
  }

  emitBump(x, z) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 4 + Math.random() * 6;
      this.emitParticle(x, 0.7, z, Math.cos(a) * sp, 3 + Math.random() * 3, Math.sin(a) * sp, i % 2 ? 0xffd400 : 0xffffff, 0.42, 0.9);
    }
  }

  emitConfetti(x, z) {
    const cols = [0xffd400, 0x39d98a, 0x00e5ff, 0xff2e93, 0xfe8a18];
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 9;
      this.emitParticle(
        x + (Math.random() - 0.5) * 3,
        1.4 + Math.random() * 2,
        z + (Math.random() - 0.5) * 3,
        Math.cos(a) * sp,
        6 + Math.random() * 7,
        Math.sin(a) * sp,
        cols[i % cols.length],
        1.1 + Math.random() * 0.5,
        1.0
      );
    }
  }

  _stepParticles(dt) {
    if (!this._particles) return;
    let alive = 0;
    const d = this._pDummy;
    for (let i = 0; i < this._pData.length; i++) {
      const p = this._pData[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 9.5 * dt;
      if (p.y < 0.1) { p.y = 0.1; p.vy *= -0.3; }
      const s = p.scale * (p.life / p.maxLife);
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.life * 6, p.life * 4, 0);
      d.scale.setScalar(Math.max(0.01, s));
      d.updateMatrix();
      this._particles.setMatrixAt(alive, d.matrix);
      this._particles.setColorAt(alive, this._pColor.set(p.color));
      this._pData[alive++] = p;
    }
    this._pData.length = alive;
    this._particles.count = alive;
    this._particles.instanceMatrix.needsUpdate = true;
    if (this._particles.instanceColor) this._particles.instanceColor.needsUpdate = true;
  }

  addCar(id, cells, name, color, customMesh = null) {
    this.removeCar(id);
    const obj = makeCarObject(cells, { label: name ? labelSprite(name, color) : null, customMesh });
    this.scene.add(obj.root);
    this.cars.set(id, obj);
    return obj;
  }

  removeCar(id) {
    const o = this.cars?.get(id);
    if (!o) return;
    this.scene.remove(o.root); o.dispose();
    this.cars.delete(id);
  }

  poseCar(id, state) { this.cars?.get(id)?.pose(state); }

  cycleCamera() {
    const modes = ['chase', 'close', 'overhead'];
    this.cameraMode = modes[(modes.indexOf(this.cameraMode) + 1) % modes.length];
    return this.cameraMode;
  }

  /** Chase camera; `snap` jumps straight to position (race start, respawn). */
  follow(state, dt, snap = false) {
    const fx = Math.sin(state.h), fz = Math.cos(state.h);
    const speed = Math.hypot(state.vx || 0, state.vz || 0);
    let dist = 8.5, height = 4 + speed * 0.02, lookDist = 5, lookY = 1.2;
    if (this.cameraMode === 'close') { dist = 5.8; height = 2.6 + speed * 0.015; lookDist = 7; lookY = 1.0; }
    else if (this.cameraMode === 'overhead') { dist = 11.5; height = 13.5; lookDist = 3.5; lookY = 0.5; }

    const want = new THREE.Vector3(state.x - fx * dist, height, state.z - fz * dist);
    const look = new THREE.Vector3(state.x + fx * lookDist, lookY, state.z + fz * lookDist);
    if (!this.cam || snap) this.cam = { pos: want.clone(), look: look.clone() };
    const k = 1 - Math.exp(-dt * 7.5);
    this.cam.pos.lerp(want, k); this.cam.look.lerp(look, Math.min(1, k * 1.6));

    if ((state.bump || 0) > this.cameraShake) this.cameraShake = state.bump;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 3.2);

    this.camera.position.copy(this.cam.pos);
    if (this.cameraShake > 0.01) {
      const sh = this.cameraShake * 0.35;
      this.camera.position.x += (Math.random() - 0.5) * sh;
      this.camera.position.y += (Math.random() - 0.5) * sh * 0.7;
    }
    this.camera.lookAt(this.cam.look);
    const boostFov = (state.boost || 0) > 0 ? 8 : 0;
    const fov = (this.cameraMode === 'overhead' ? 58 : 63) + Math.min(12, speed * 0.25) + boostFov;
    if (Math.abs(this.camera.fov - fov) > 0.1) { this.camera.fov += (fov - this.camera.fov) * k; this.camera.updateProjectionMatrix(); }
  }

  /** Slow fly-around for the countdown or results. */
  orbit(t) {
    const T = this.track; if (!T) return;
    const p = pointAt(T, 0);
    this.camera.position.set(p.x + Math.cos(t * 0.3) * 30, 14, p.z + Math.sin(t * 0.3) * 30);
    this.camera.lookAt(p.x, 0, p.z);
  }

  render(dt = 1 / 60) {
    this.resize();
    if (this.controls) this.controls.update();
    if (this._boostTex) this._boostTex.offset.y -= dt * 1.4;
    if (this._particles) this._stepParticles(dt);
    if (this.scene) this.renderer.render(this.scene, this.camera);
  }

  disposeScene() {
    this.controls?.dispose(); this.controls = null;
    if (this.garageCar) { this.turntable?.remove(this.garageCar.root); this.garageCar.dispose(); this.garageCar = null; }
    if (this.cars) {
      this.cars.forEach(o => { this.scene?.remove(o.root); o.dispose(); });
      this.cars = null;
    }
    this.scene?.traverse(o => {
      if (o.isMesh || o.isInstancedMesh || o.isLineSegments) {
        if (o.geometry && !SHARED.has(o.geometry)) o.geometry.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : [m]).forEach(mm => {
          if (!mm || SHARED.has(mm)) return;
          if (mm.map && !SHARED.has(mm.map)) mm.map.dispose();
          mm.dispose();
        });
      }
    });
    this.scene = null; this.track = null; this.volume = null; this.ghost = null;
    this.turntable = null; this.pickMesh = null; this._boostTex = null;
    this._startLights = []; this._particles = null; this._pData = [];
  }
}

export { hexToRgb };
