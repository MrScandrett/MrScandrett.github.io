import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  FINISHES,
  PAVILION_PALETTES,
  getStudyById,
} from './charles-ray-eames-data.mjs';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => {
  const k = 1 - clamp(t, 0, 1);
  return 1 - k * k * k;
};

/* ── Procedural CanvasTextures ─────────────────────────────────────── */

function makeWoodTexture(finish, crossGrain = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = finish.base;
  ctx.fillRect(0, 0, 512, 512);

  if (crossGrain) {
    ctx.translate(256, 256);
    ctx.rotate(Math.PI / 2);
    ctx.translate(-256, -256);
  }

  for (let i = 0; i < 84; i += 1) {
    const y = (i / 84) * 512;
    const isLight = i % 6 === 0;
    ctx.strokeStyle = isLight ? finish.highlight : finish.grain;
    ctx.globalAlpha = isLight ? 0.18 : 0.12 + ((i * 37) % 9) * 0.014;
    ctx.lineWidth = isLight ? 2.6 : 1.1 + ((i * 19) % 4) * 0.9;
    ctx.beginPath();
    for (let x = -40; x <= 552; x += 8) {
      const wave =
        Math.sin(x * 0.012 + i * 0.41) * (4.5 + (i % 7) * 1.1) +
        Math.sin(x * 0.029 - i * 0.19) * 1.8;
      const py = y + wave;
      if (x === -40) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 0.07;
  ctx.fillStyle = finish.grain;
  for (let p = 0; p < 320; p += 1) {
    const px = (p * 197) % 512;
    const py = (p * 89) % 512;
    ctx.fillRect(px, py, 10 + (p % 22), 1);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePlyEdgeTexture(plyCount, lightColor = '#e3c89e', darkColor = '#704525') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const h = c.height / plyCount;
  for (let i = 0; i < plyCount; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? lightColor : darkColor;
    ctx.fillRect(0, i * h, c.width, h);
    ctx.fillStyle = 'rgba(30, 18, 8, 0.42)';
    ctx.fillRect(0, i * h, c.width, Math.max(1, h * 0.11));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTravertineTexture(dark = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = dark ? '#24272c' : '#e4ddd0';
  ctx.fillRect(0, 0, 512, 512);

  // Delicate horizontal sedimentary veining
  for (let i = 0; i < 42; i += 1) {
    const y = (i / 42) * 512;
    ctx.strokeStyle = dark
      ? i % 3 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)'
      : i % 3 === 0 ? 'rgba(255,252,245,0.38)' : 'rgba(138,125,108,0.12)';
    ctx.lineWidth = 2 + (i % 5) * 1.4;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const py = y + Math.sin(x * 0.015 + i * 0.8) * 3.5;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  // Subtle mineral flecks
  for (let f = 0; f < 450; f += 1) {
    const fx = (f * 131 + 17) % 512;
    const fy = (f * 223 + 41) % 512;
    ctx.fillStyle = dark
      ? f % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.14)'
      : f % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(120,108,92,0.09)';
    ctx.fillRect(fx, fy, 1 + (f % 3), 1 + (f % 2));
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  g.addColorStop(0, 'rgba(30, 22, 14, 0.34)');
  g.addColorStop(0.5, 'rgba(30, 22, 14, 0.14)');
  g.addColorStop(1, 'rgba(30, 22, 14, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function curvatureColor(t, target) {
  const k = clamp(t, 0, 1);
  const stops = [
    [0.0, 0x2a5f8a],
    [0.44, 0x4e8c78],
    [0.74, 0xc8922f],
    [1.0, 0xa63d1b],
  ];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const [a, colA] = stops[i];
    const [b, colB] = stops[i + 1];
    if (k <= b) {
      const f = (k - a) / (b - a);
      target.setHex(colA).lerp(new THREE.Color(colB), f);
      return target;
    }
  }
  return target.setHex(0xa63d1b);
}

/* ── Rounded Parametric Solid Shell Builder ────────────────────────── */

// Smooth, monotonic squircle-to-rounded-pad mapping (blends square toward ellipse
// with zero corner folding or self-intersection).
function roundUV(u, v, roundness = 0.72) {
  const sx = u * 2 - 1;
  const sy = v * 2 - 1;
  const dx = sx * Math.sqrt(Math.max(0, 1 - 0.5 * sy * sy));
  const dy = sy * Math.sqrt(Math.max(0, 1 - 0.5 * sx * sx));
  return [lerp(sx, dx, roundness), lerp(sy, dy, roundness)];
}

function createThickShell(nu, nv, thickness, evalFn, options = {}) {
  const faceGeo = new THREE.BufferGeometry();
  const edgeGeo = new THREE.BufferGeometry();

  const cols = nu + 1;
  const rows = nv + 1;
  const halfVerts = cols * rows;

  const facePos = new Float32Array(halfVerts * 2 * 3);
  const faceUv = new Float32Array(halfVerts * 2 * 2);
  const faceCol = new Float32Array(halfVerts * 2 * 3);

  const faceIdx = [];
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      faceIdx.push(a, b, d, a, d, c);

      const ab = halfVerts + a;
      const bb = halfVerts + b;
      const cb = halfVerts + c;
      const db = halfVerts + d;
      faceIdx.push(ab, db, bb, ab, cb, db);
    }
  }
  faceGeo.setIndex(faceIdx);
  faceGeo.setAttribute('position', new THREE.BufferAttribute(facePos, 3));
  faceGeo.setAttribute('uv', new THREE.BufferAttribute(faceUv, 2));
  faceGeo.setAttribute('color', new THREE.BufferAttribute(faceCol, 3));

  const loop = [];
  for (let i = 0; i <= nu; i += 1) loop.push([i, 0]);
  for (let j = 1; j <= nv; j += 1) loop.push([nu, j]);
  for (let i = nu - 1; i >= 0; i -= 1) loop.push([i, nv]);
  for (let j = nv - 1; j >= 0; j -= 1) loop.push([0, j]);

  const edgeSegs = loop.length - 1;
  const edgePos = new Float32Array(edgeSegs * 4 * 3);
  const edgeUv = new Float32Array(edgeSegs * 4 * 2);
  const edgeIdx = [];
  for (let s = 0; s < edgeSegs; s += 1) {
    const base = s * 4;
    edgeIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  edgeGeo.setIndex(edgeIdx);
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute('uv', new THREE.BufferAttribute(edgeUv, 2));

  const p0 = new THREE.Vector3();
  const pu = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const pmu = new THREE.Vector3();
  const pmv = new THREE.Vector3();
  const tu = new THREE.Vector3();
  const tv = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  const uvScale = options.uvScale ?? 1;
  const edgeRepeat = options.edgeRepeat ?? 8;
  const edgeFlip = options.edgeFlip ? -1 : 1;

  function update(morph, currentThickness = thickness) {
    const halfT = currentThickness * 0.5;
    const du = 1 / nu;
    const dv = 1 / nv;
    const eps = 0.008;

    for (let j = 0; j <= nv; j += 1) {
      const v = j * dv;
      for (let i = 0; i <= nu; i += 1) {
        const u = i * du;
        const id = j * cols + i;
        evalFn(u, v, morph, p0);

        const u1 = Math.min(1, u + eps);
        const u0 = Math.max(0, u - eps);
        const v1 = Math.min(1, v + eps);
        const v0 = Math.max(0, v - eps);

        evalFn(u1, v, morph, pu);
        evalFn(u0, v, morph, pmu);
        evalFn(u, v1, morph, pv);
        evalFn(u, v0, morph, pmv);

        tu.subVectors(pu, pmu);
        tv.subVectors(pv, pmv);
        nrm.crossVectors(tu, tv);
        if (nrm.lengthSq() < 1e-10) nrm.set(0, 1, 0);
        else nrm.normalize();
        nrm.multiplyScalar(edgeFlip);

        const du2x = pu.x - 2 * p0.x + pmu.x;
        const du2y = pu.y - 2 * p0.y + pmu.y;
        const du2z = pu.z - 2 * p0.z + pmu.z;
        const dv2x = pv.x - 2 * p0.x + pmv.x;
        const dv2y = pv.y - 2 * p0.y + pmv.y;
        const dv2z = pv.z - 2 * p0.z + pmv.z;
        const ku = Math.hypot(du2x, du2y, du2z) / (eps * eps);
        const kv = Math.hypot(dv2x, dv2y, dv2z) / (eps * eps);
        const curveMetric = clamp(Math.sqrt(ku * kv) * 0.24 + (ku + kv) * 0.1, 0, 1);

        facePos[id * 3] = p0.x + nrm.x * halfT;
        facePos[id * 3 + 1] = p0.y + nrm.y * halfT;
        facePos[id * 3 + 2] = p0.z + nrm.z * halfT;

        const bid = halfVerts + id;
        facePos[bid * 3] = p0.x - nrm.x * halfT;
        facePos[bid * 3 + 1] = p0.y - nrm.y * halfT;
        facePos[bid * 3 + 2] = p0.z - nrm.z * halfT;

        faceUv[id * 2] = u * uvScale;
        faceUv[id * 2 + 1] = v * uvScale;
        faceUv[bid * 2] = u * uvScale;
        faceUv[bid * 2 + 1] = v * uvScale;

        curvatureColor(curveMetric, tmpCol);
        faceCol[id * 3] = tmpCol.r;
        faceCol[id * 3 + 1] = tmpCol.g;
        faceCol[id * 3 + 2] = tmpCol.b;
        faceCol[bid * 3] = tmpCol.r;
        faceCol[bid * 3 + 1] = tmpCol.g;
        faceCol[bid * 3 + 2] = tmpCol.b;
      }
    }

    for (let s = 0; s < edgeSegs; s += 1) {
      const [i0, j0] = loop[s];
      const [i1, j1] = loop[s + 1];
      const id0 = j0 * cols + i0;
      const id1 = j1 * cols + i1;
      const bid0 = halfVerts + id0;
      const bid1 = halfVerts + id1;
      const base = s * 4;

      edgePos[base * 3] = facePos[id0 * 3];
      edgePos[base * 3 + 1] = facePos[id0 * 3 + 1];
      edgePos[base * 3 + 2] = facePos[id0 * 3 + 2];

      edgePos[(base + 1) * 3] = facePos[id1 * 3];
      edgePos[(base + 1) * 3 + 1] = facePos[id1 * 3 + 1];
      edgePos[(base + 1) * 3 + 2] = facePos[id1 * 3 + 2];

      edgePos[(base + 2) * 3] = facePos[bid0 * 3];
      edgePos[(base + 2) * 3 + 1] = facePos[bid0 * 3 + 1];
      edgePos[(base + 2) * 3 + 2] = facePos[bid0 * 3 + 2];

      edgePos[(base + 3) * 3] = facePos[bid1 * 3];
      edgePos[(base + 3) * 3 + 1] = facePos[bid1 * 3 + 1];
      edgePos[(base + 3) * 3 + 2] = facePos[bid1 * 3 + 2];

      const uA = (s / edgeSegs) * edgeRepeat;
      const uB = ((s + 1) / edgeSegs) * edgeRepeat;
      edgeUv[base * 2] = uA;
      edgeUv[base * 2 + 1] = 1;
      edgeUv[(base + 1) * 2] = uB;
      edgeUv[(base + 1) * 2 + 1] = 1;
      edgeUv[(base + 2) * 2] = uA;
      edgeUv[(base + 2) * 2 + 1] = 0;
      edgeUv[(base + 3) * 2] = uB;
      edgeUv[(base + 3) * 2 + 1] = 0;
    }

    faceGeo.attributes.position.needsUpdate = true;
    faceGeo.attributes.uv.needsUpdate = true;
    faceGeo.attributes.color.needsUpdate = true;
    faceGeo.computeVertexNormals();
    faceGeo.computeBoundingSphere();

    edgeGeo.attributes.position.needsUpdate = true;
    edgeGeo.attributes.uv.needsUpdate = true;
    edgeGeo.computeVertexNormals();
    edgeGeo.computeBoundingSphere();
  }

  return { faceGeo, edgeGeo, update };
}

// Helper to build a smooth elliptical laminated bar along a spline WITHOUT post-hoc scaling
function createRibbonTube(points, tubularSegments, width, depth, radialSegments = 14) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Slight gentle taper toward the feet? Keep uniform clean laminated section
    for (let j = 0; j <= radialSegments; j += 1) {
      const a = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // Rounded-rectangle superellipse cross-section
      const rx = Math.sign(cos) * Math.pow(Math.abs(cos), 0.72) * (width * 0.5);
      const ry = Math.sign(sin) * Math.pow(Math.abs(sin), 0.72) * (depth * 0.5);
      const vx = p.x + N.x * ry + B.x * rx;
      const vy = p.y + N.y * ry + B.y * rx;
      const vz = p.z + N.z * ry + B.z * rx;
      positions.push(vx, vy, vz);
      uvs.push(t * 2, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeRoundedShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rr = Math.min(r, hw, hh);
  s.moveTo(-hw + rr, -hh);
  s.lineTo(hw - rr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr);
  s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr);
  s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return s;
}

function isNightMode() {
  const html = document.documentElement;
  const lighting = html.getAttribute('data-lighting');
  const theme = html.getAttribute('data-theme');
  return lighting === 'night' || theme === 'vaporwave' || theme === 'bark';
}

/* ── Main Studio Factory ───────────────────────────────────────────── */

export function createEamesStudio3D(canvas, callbacks = {}) {
  if (!canvas) return null;

  try {
    const { renderer, scene, camera, syncSize, dispose } = createScene(canvas, {
      THREE,
      fov: 32, // Telephoto architectural-magazine lens compression
      near: 0.1,
      far: 60,
      clearColor: isNightMode() ? 0x16191e : 0xefe9df,
      maxDpr: 2,
      antialias: true,
    });

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.25;
    controls.maxDistance = 13.0;
    controls.maxPolarAngle = Math.PI * 0.492;

    let camAnim = null;
    controls.addEventListener('start', () => {
      camAnim = null;
    });

    /* Editorial Milan showroom lighting */
    const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0x8b7e6d, 0.92);
    scene.add(hemiLight);

    // Tall warm gallery window key light — long soft architectural shadow
    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.55);
    keyLight.position.set(4.8, 6.2, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    Object.assign(keyLight.shadow.camera, {
      left: -4.4,
      right: 4.4,
      top: 4.4,
      bottom: -4.4,
      near: 0.5,
      far: 20,
    });
    keyLight.shadow.normalBias = 0.022;
    keyLight.shadow.bias = -0.00018;
    keyLight.shadow.radius = 3.2;
    scene.add(keyLight);

    // Cool northern skylight fill
    const fillLight = new THREE.DirectionalLight(0xd7e4f2, 0.85);
    fillLight.position.set(-5.2, 3.6, -2.5);
    scene.add(fillLight);

    // Warm crisp rim tracing bent veneer edge bands & brushed metal
    const rimLight = new THREE.DirectionalLight(0xffe5c8, 0.95);
    rimLight.position.set(-1.6, 3.4, -5.2);
    scene.add(rimLight);

    // Softbox studio reflections
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x5b5d61);
    for (const [x, y, z, w, h, s] of [
      [5, 6, 4, 8, 5, 4.0],
      [-5, 5, -2, 6, 4, 2.4],
      [0, 3, 6, 5, 3, 2.0],
    ]) {
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color().setScalar(s),
          side: THREE.DoubleSide,
        }),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      envScene.add(panel);
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(envScene);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    /* Seamless Cyclorama Floor + Honed Travertine Gallery Plinth */
    const dayTrav = makeTravertineTexture(false);
    const nightTrav = makeTravertineTexture(true);
    const shadowTex = makeContactShadowTexture();

    const floorMat = new THREE.MeshStandardMaterial({
      color: isNightMode() ? 0x16191e : 0xede7dc,
      roughness: 0.96,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    floor.receiveShadow = true;
    scene.add(floor);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: isNightMode() ? nightTrav : dayTrav,
      roughness: 0.84,
      metalness: 0.02,
    });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.58, 0.026, 72), plinthMat);
    plinth.position.y = -0.013;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    const stageFog = new THREE.Fog(isNightMode() ? 0x16191e : 0xefe9df, 9, 22);
    scene.fog = stageFog;

    /* Shared materials */
    let currentFinishId = 'walnut';
    let currentPlies = 5;
    let currentMorph = 1;
    let currentExplode = 0;
    let currentHeatmap = false;
    let currentWireframe = false;
    let currentAutoOrbit = false;
    let currentPaletteIdx = 0;
    let currentStudyId = 'plywood';

    const woodTexCache = new Map();
    const getWoodTex = (id, cross = false) => {
      const key = `${id}:${cross ? 'c' : 'n'}`;
      if (!woodTexCache.has(key)) {
        woodTexCache.set(key, makeWoodTexture(FINISHES[id] || FINISHES.walnut, cross));
      }
      return woodTexCache.get(key);
    };

    let plyEdgeTex = makePlyEdgeTexture(currentPlies);

    const primarySurfaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.03,
      map: getWoodTex('walnut', false),
      side: THREE.DoubleSide,
    });

    const crossSurfaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.46,
      metalness: 0.02,
      map: getWoodTex('walnut', true),
      side: THREE.DoubleSide,
    });

    const edgeBandMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plyEdgeTex,
      roughness: 0.6,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const heatmapMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x22252b,
      roughness: 0.8,
      metalness: 0.06,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc9a35a,
      roughness: 0.28,
      metalness: 0.88,
    });

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x363d47,
      roughness: 0.34,
      metalness: 0.74,
    });

    const brushedAlumMat = new THREE.MeshStandardMaterial({
      color: 0xd4dae0,
      roughness: 0.3,
      metalness: 0.86,
    });

    const frameWoodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getWoodTex('walnut', false),
      roughness: 0.44,
      metalness: 0.03,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfeef6,
      roughness: 0.08,
      metalness: 0.04,
      transmission: 0.66,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
    });

    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0xd8d1c5,
      roughness: 0.88,
      metalness: 0.02,
    });

    const strapMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d42,
      roughness: 0.9,
      metalness: 0.02,
    });

    const castAll = (obj) => {
      obj.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    };

    const getActivePrimaryMat = () => (currentHeatmap ? heatmapMat : primarySurfaceMat);

    const studyGroups = {};
    const updaters = {};
    const shellFaceMeshes = [];
    const wireTargets = [];

    /* ══════════════════════════════════════════════════════════════════
       PLATE 01: ORIGINAL LOUNGE STUDY IN BENT VENEER
       - Softly rounded organic seat & backrest contours (zero pointy edges)
       - Shock mounts positioned STRICTLY behind backrest / under seat
         so the front show-face veneer is pure and unbroken!
       - Precision spline-matched continuous U-arch side trestle legs
       ══════════════════════════════════════════════════════════════════ */
    {
      const group = new THREE.Group();
      const seatGroup = new THREE.Group();
      const backGroup = new THREE.Group();
      const mountsGroup = new THREE.Group();
      const spineGroup = new THREE.Group();
      const legsGroup = new THREE.Group();
      group.add(legsGroup, spineGroup, mountsGroup, seatGroup, backGroup);

      // Softly rounded compound-curved seat shell
      const seatShell = createThickShell(
        40,
        30,
        0.042,
        (u, v, m, out) => {
          const [rx, rz] = roundUV(u, v, 0.58);
          // Gentle organic trapezoid: slightly wider near knees (+z)
          const kneeFlare = lerp(1.06, 0.9, v);
          const x = rx * 0.54 * kneeFlare;
          const z = -rz * 0.43;
          const hipCup = Math.pow(Math.abs(rx), 2.1) * 0.088;
          const waterfall = Math.pow(Math.max(0, -rz - 0.3), 2.1) * -0.1;
          const pitch = lerp(0.082, -0.09, (1 - rz) * 0.5);
          const cradle = -0.032 * Math.cos(rz * Math.PI * 0.5);
          const y = 0.655 + m * (pitch + hipCup + waterfall + cradle);
          out.set(x, y, z);
        },
        { uvScale: 1.0, edgeRepeat: 10 },
      );

      const seatFace = new THREE.Mesh(seatShell.faceGeo, primarySurfaceMat);
      const seatEdge = new THREE.Mesh(seatShell.edgeGeo, edgeBandMat);
      seatGroup.add(seatFace, seatEdge);
      shellFaceMeshes.push(seatFace);
      wireTargets.push(seatFace);

      // Softly rounded compound-curved floating lumbar backrest
      // Show face faces +Z; shock mounts bond cleanly to the REAR (-Z) face!
      const backShell = createThickShell(
        38,
        28,
        0.04,
        (u, v, m, out) => {
          const [rx, ry] = roundUV(u, v, 0.68);
          const shoulderTaper = lerp(0.92, 1.06, v);
          const x = rx * 0.49 * shoulderTaper;
          const y = 1.09 + ry * 0.29;
          const wrapZ = Math.pow(Math.abs(rx), 2.0) * 0.13;
          const lumbar = 0.048 * Math.cos(ry * Math.PI * 0.5);
          const recline = lerp(0.06, -0.165, v);
          const z = -0.45 + m * (wrapZ + lumbar + recline);
          out.set(x, y, z);
        },
        { uvScale: 1.0, edgeRepeat: 9, edgeFlip: true },
      );

      const backFace = new THREE.Mesh(backShell.faceGeo, primarySurfaceMat);
      const backEdge = new THREE.Mesh(backShell.edgeGeo, edgeBandMat);
      backGroup.add(backFace, backEdge);
      shellFaceMeshes.push(backFace);
      wireTargets.push(backFace);

      // Twin continuous U-arch laminated side sled legs — built directly in world coords
      // so glides, cross-stretchers, and arches meet millimeter-tight.
      const legX = 0.455;
      for (const side of [-1, 1]) {
        const pts = [
          new THREE.Vector3(side * legX, 0.025, 0.48),
          new THREE.Vector3(side * (legX - 0.01), 0.28, 0.36),
          new THREE.Vector3(side * (legX - 0.02), 0.56, 0.15),
          new THREE.Vector3(side * (legX - 0.02), 0.54, -0.16),
          new THREE.Vector3(side * (legX - 0.01), 0.27, -0.41),
          new THREE.Vector3(side * legX, 0.025, -0.55),
        ];
        const legGeo = createRibbonTube(pts, 44, 0.044, 0.068, 16);
        legsGroup.add(new THREE.Mesh(legGeo, frameWoodMat));

        // Exact floor glides seated flush beneath curve tips
        for (const gz of [0.48, -0.55]) {
          const glide = new THREE.Mesh(
            new THREE.CylinderGeometry(0.028, 0.032, 0.024, 18),
            rubberMat,
          );
          glide.position.set(side * legX, 0.012, gz);
          legsGroup.add(glide);
        }
      }

      // Sculpted oval cross-stretchers uniting left & right sled arches
      for (const [sy, sz] of [
        [0.44, 0.26],
        [0.42, -0.29],
      ]) {
        const bar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, legX * 2 - 0.02, 18),
          frameWoodMat,
        );
        bar.rotation.z = Math.PI / 2;
        bar.position.set(0, sy, sz);
        legsGroup.add(bar);
      }

      // Swept laminated spine bridging underneath the seat cleanly to behind the backrest
      const spinePts = [
        new THREE.Vector3(0, 0.56, 0.18),
        new THREE.Vector3(0, 0.53, -0.18),
        new THREE.Vector3(0, 0.62, -0.44),
        new THREE.Vector3(0, 0.85, -0.57),
        new THREE.Vector3(0, 1.09, -0.585),
      ];
      const spineGeo = createRibbonTube(spinePts, 40, 0.105, 0.038, 14);
      spineGroup.add(new THREE.Mesh(spineGeo, frameWoodMat));

      // Concealed mounting bridges (behind backrest & beneath seat)
      const backBridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.056, 0.028),
        steelMat,
      );
      backBridge.position.set(0, 1.07, -0.575);
      backBridge.rotation.x = 0.2;
      spineGroup.add(backBridge);

      const seatBridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.028, 0.068),
        steelMat,
      );
      seatBridge.position.set(0, 0.555, 0.02);
      spineGroup.add(seatBridge);

      // Concealed elastomer shock-mount pucks + brass hex caps:
      // STRICTLY on the rear face of the backrest (z = -0.525, well behind back shell z ≈ -0.47)
      // and strictly underneath the seat shell (y = 0.585, well under seat shell y ≈ 0.635)!
      const underSeatMounts = [
        [-0.2, 0.585, 0.02],
        [0.2, 0.585, 0.02],
      ];
      for (const pos of underSeatMounts) {
        const puck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.048, 0.036, 22),
          rubberMat,
        );
        puck.position.set(...pos);
        mountsGroup.add(puck);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.044, 6),
          brassMat,
        );
        cap.position.set(pos[0], pos[1] - 0.01, pos[2]);
        mountsGroup.add(cap);
      }

      const rearBackMounts = [
        [-0.18, 1.07, -0.535],
        [0.18, 1.07, -0.535],
      ];
      for (const pos of rearBackMounts) {
        const puck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.048, 0.04, 22),
          rubberMat,
        );
        puck.position.set(...pos);
        puck.rotation.x = Math.PI / 2 - 0.24;
        mountsGroup.add(puck);

        // Brass fastener sits strictly on the rear (-Z) side facing behind the chair
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.026, 6),
          brassMat,
        );
        cap.position.set(pos[0], pos[1] + 0.004, pos[2] - 0.048);
        cap.rotation.x = Math.PI / 2 - 0.24;
        mountsGroup.add(cap);
      }

      castAll(group);
      scene.add(group);
      studyGroups.plywood = group;

      updaters.plywood = (morph, explode, plies) => {
        const thick = clamp(plies * 0.0075, 0.024, 0.068);
        seatShell.update(morph, thick);
        backShell.update(morph, thick * 0.94);

        seatGroup.position.set(0, explode * 0.42, explode * 0.1);
        backGroup.position.set(0, explode * 0.48, explode * 0.28);
        mountsGroup.position.set(0, explode * 0.2, -explode * 0.12);
        spineGroup.position.set(0, explode * 0.05, -explode * 0.28);
        legsGroup.position.set(0, -explode * 0.05, 0);
      };
    }

    /* ══════════════════════════════════════════════════════════════════
       PLATE 02: ORIGINAL CONTINUOUS SHELL & TRIPOD LOOP
       ══════════════════════════════════════════════════════════════════ */
    {
      const group = new THREE.Group();
      const shellGroup = new THREE.Group();
      const spiderGroup = new THREE.Group();
      const frameGroup = new THREE.Group();
      group.add(frameGroup, spiderGroup, shellGroup);

      const scoopShell = createThickShell(
        42,
        36,
        0.03,
        (u, v, m, out) => {
          const [rx, ry] = roundUV(u, v, 0.96);
          const b = (ry + 1) * 0.5;
          const widthTaper = lerp(0.94, 1.04, Math.sin(clamp(b, 0.05, 0.95) * Math.PI));
          const x = rx * 0.54 * widthTaper;
          const backRise = Math.pow(Math.max(0, b - 0.32) / 0.68, 1.52) * 0.86;
          const sideWrap = Math.pow(Math.abs(rx), 2.1) * (0.22 + 0.12 * b);
          const seatScoop = -0.09 * Math.sin(clamp(b / 0.58, 0, 1) * Math.PI);
          const frontRoll = -0.08 * Math.pow(Math.max(0, 0.24 - b) / 0.24, 2.0);
          const y = 0.63 + m * (seatScoop + sideWrap + frontRoll) + lerp(0.28, 1.0, m) * backRise;
          const z = lerp(-0.46, 0.42, b) * (b > 0.52 ? lerp(1.0, 0.76, (b - 0.52) * 2) : 1.0)
            + m * (-Math.pow(Math.abs(rx), 2.1) * 0.11);
          out.set(x, y, -z);
        },
        { uvScale: 1.0, edgeRepeat: 12 },
      );

      const shellFace = new THREE.Mesh(scoopShell.faceGeo, primarySurfaceMat);
      const shellEdge = new THREE.Mesh(scoopShell.edgeGeo, primarySurfaceMat);
      shellGroup.add(shellFace, shellEdge);
      shellFaceMeshes.push(shellFace, shellEdge);
      wireTargets.push(shellFace);

      // Brushed aluminum cruciform spider plate + isolation grommets
      const spiderHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.105, 0.04, 28),
        brushedAlumMat,
      );
      spiderHub.position.set(0, 0.53, 0.04);
      spiderGroup.add(spiderHub);

      for (const [gx, gz] of [
        [-0.2, 0.19],
        [0.2, 0.19],
        [-0.2, -0.12],
        [0.2, -0.12],
      ]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.016, 0.3), brushedAlumMat);
        arm.position.set(gx * 0.55, 0.545, (gz + 0.04) * 0.52);
        arm.lookAt(gx, 0.56, gz);
        spiderGroup.add(arm);

        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.024, 18),
          rubberMat,
        );
        pad.position.set(gx, 0.568, gz);
        spiderGroup.add(pad);
      }

      // Turned hardwood collar hub joining 3 radial steel tripod loops
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.115, 0.11, 28),
        frameWoodMat,
      );
      collar.position.set(0, 0.38, 0.04);
      frameGroup.add(collar);

      for (let i = 0; i < 3; i += 1) {
        const angle = (i / 3) * Math.PI * 2 + Math.PI / 6;
        const dx = Math.cos(angle);
        const dz = Math.sin(angle);
        const px = -dz;
        const pz = dx;
        const loopCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dx * 0.09 + px * 0.05, 0.52, 0.04 + dz * 0.09 + pz * 0.05),
          new THREE.Vector3(dx * 0.2 + px * 0.072, 0.32, 0.04 + dz * 0.2 + pz * 0.072),
          new THREE.Vector3(dx * 0.45 + px * 0.055, 0.028, 0.04 + dz * 0.45 + pz * 0.055),
          new THREE.Vector3(dx * 0.47, 0.02, 0.04 + dz * 0.47),
          new THREE.Vector3(dx * 0.45 - px * 0.055, 0.028, 0.04 + dz * 0.45 - pz * 0.055),
          new THREE.Vector3(dx * 0.2 - px * 0.072, 0.32, 0.04 + dz * 0.2 - pz * 0.072),
          new THREE.Vector3(dx * 0.09 - px * 0.05, 0.52, 0.04 + dz * 0.09 - pz * 0.05),
        ]);
        frameGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 38, 0.017, 12, false), steelMat),
        );

        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), rubberMat);
        foot.position.set(dx * 0.46, 0.022, 0.04 + dz * 0.46);
        frameGroup.add(foot);
      }

      castAll(group);
      group.visible = false;
      scene.add(group);
      studyGroups.shell = group;

      updaters.shell = (morph, explode) => {
        scoopShell.update(lerp(0.32, 1.0, morph), 0.032);
        shellGroup.position.set(0, explode * 0.56, 0);
        spiderGroup.position.set(0, explode * 0.24, 0);
        frameGroup.position.set(0, -explode * 0.02, 0);
      };
    }

    /* ══════════════════════════════════════════════════════════════════
       PLATE 03: ORIGINAL THREE-BAY STEEL GRID PAVILION
       ══════════════════════════════════════════════════════════════════ */
    {
      const group = new THREE.Group();
      const slabGroup = new THREE.Group();
      const frameGroup = new THREE.Group();
      const panelsGroup = new THREE.Group();
      const roofGroup = new THREE.Group();
      const decorGroup = new THREE.Group();
      group.add(slabGroup, frameGroup, panelsGroup, roofGroup, decorGroup);

      const bayW = 1.4;
      const depth = 1.82;
      const levelH = 1.02;
      const totalW = bayW * 3;
      const x0 = -totalW / 2;

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(totalW + 1.0, 0.12, depth + 1.1),
        concreteMat,
      );
      slab.position.set(0.16, 0.06, 0.14);
      slabGroup.add(slab);

      const step = new THREE.Mesh(
        new THREE.BoxGeometry(bayW * 1.35, 0.06, 0.52),
        concreteMat,
      );
      step.position.set(-bayW * 0.42, 0.03, depth / 2 + 0.82);
      slabGroup.add(step);

      for (let i = 0; i <= 3; i += 1) {
        for (const sz of [-depth / 2, depth / 2]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.068, levelH * 2, 0.068), steelMat);
          col.position.set(x0 + i * bayW, 0.12 + levelH, sz);
          frameGroup.add(col);
        }
      }

      for (const gy of [0.12 + levelH, 0.12 + levelH * 2]) {
        for (const gz of [-depth / 2, depth / 2]) {
          const beam = new THREE.Mesh(
            new THREE.BoxGeometry(totalW + 0.14, 0.078, 0.078),
            steelMat,
          );
          beam.position.set(0, gy, gz);
          frameGroup.add(beam);
        }
        for (let i = 0; i <= 3; i += 1) {
          const cross = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.065, depth), steelMat);
          cross.position.set(x0 + i * bayW, gy, 0);
          frameGroup.add(cross);
        }
      }

      for (const bx of [x0, x0 + totalW]) {
        for (const dir of [-1, 1]) {
          const len = Math.hypot(depth, levelH * 2);
          const rod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.01, 0.01, len, 8),
            brushedAlumMat,
          );
          rod.position.set(bx, 0.12 + levelH, 0);
          rod.rotation.x = dir * Math.atan2(depth, levelH * 2);
          frameGroup.add(rod);
        }
      }

      const panelMats = PAVILION_PALETTES[0].map(
        (hex) =>
          new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.44,
            metalness: 0.04,
          }),
      );

      const bayLayouts = [
        [0, 0, depth / 2, 'solid', 0],
        [1, 0, depth / 2, 'glass', -1],
        [2, 0, depth / 2, 'solid', 1],
        [0, 1, depth / 2, 'glass', -1],
        [1, 1, depth / 2, 'solid', 2],
        [2, 1, depth / 2, 'solid', 3],
        [0, 0, -depth / 2, 'solid', 4],
        [1, 0, -depth / 2, 'solid', 1],
        [2, 0, -depth / 2, 'glass', -1],
        [0, 1, -depth / 2, 'solid', 2],
        [1, 1, -depth / 2, 'glass', -1],
        [2, 1, -depth / 2, 'solid', 5],
      ];

      for (const [colIdx, level, sz, kind, mIdx] of bayLayouts) {
        const px = x0 + (colIdx + 0.5) * bayW;
        const py = 0.12 + (level + 0.5) * levelH;
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(bayW - 0.1, levelH - 0.1, kind === 'glass' ? 0.022 : 0.048),
          kind === 'glass' ? glassMat : panelMats[mIdx],
        );
        panel.position.set(px, py, sz);
        panelsGroup.add(panel);
        if (kind === 'solid') wireTargets.push(panel);

        if (kind === 'glass') {
          const mul = new THREE.Mesh(new THREE.BoxGeometry(0.024, levelH - 0.08, 0.042), steelMat);
          mul.position.set(px, py, sz);
          panelsGroup.add(mul);
        }
      }

      const roofDeck = new THREE.Mesh(
        new THREE.BoxGeometry(totalW + 0.68, 0.082, depth + 0.8),
        concreteMat,
      );
      roofDeck.position.set(0.16, 0.12 + levelH * 2 + 0.12, 0.08);
      roofGroup.add(roofDeck);
      wireTargets.push(roofDeck);

      for (let i = 0; i <= 6; i += 1) {
        const rx = x0 - 0.08 + (i / 6) * (totalW + 0.22);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, depth + 0.52), steelMat);
        rib.position.set(rx, 0.12 + levelH * 2 + 0.055, 0.04);
        roofGroup.add(rib);
      }

      // Courtyard timber bench + architectural planter
      const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.036, 0.26), frameWoodMat);
      benchTop.position.set(-bayW * 1.12, 0.34, depth / 2 + 0.42);
      decorGroup.add(benchTop);

      for (const lx of [-0.26, 0.26]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.22, 0.2), steelMat);
        leg.position.set(-bayW * 1.12 + lx, 0.23, depth / 2 + 0.42);
        decorGroup.add(leg);
      }

      const planter = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.36), concreteMat);
      planter.position.set(bayW * 1.62, 0.28, depth / 2 + 0.3);
      decorGroup.add(planter);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.68, 10), frameWoodMat);
      stem.position.set(bayW * 1.62, 0.72, depth / 2 + 0.3);
      decorGroup.add(stem);

      const foliageMat = new THREE.MeshStandardMaterial({
        color: 0x527360,
        roughness: 0.88,
        metalness: 0.01,
      });
      const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 2), foliageMat);
      canopy.position.set(bayW * 1.62, 1.15, depth / 2 + 0.3);
      decorGroup.add(canopy);
      const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 2), foliageMat);
      tuft.position.set(bayW * 1.62 + 0.14, 1.04, depth / 2 + 0.42);
      decorGroup.add(tuft);

      castAll(group);
      group.visible = false;
      scene.add(group);
      studyGroups.pavilion = group;

      updaters.pavilion = (morph, explode) => {
        const spread = morph * 0.52 + explode * 0.82;
        roofGroup.position.set(0, spread * 1.0, 0);
        panelsGroup.position.set(0, spread * 0.28, spread * 0.42);
        frameGroup.position.set(0, spread * 0.06, 0);
        slabGroup.position.set(0, -explode * 0.08, 0);
        decorGroup.position.set(0, 0, spread * 0.35);
      };

      updaters.pavilionPalette = (paletteIdx) => {
        const pal = PAVILION_PALETTES[paletteIdx % PAVILION_PALETTES.length];
        panelMats.forEach((mat, i) => mat.color.set(pal[i]));
      };
    }

    /* ══════════════════════════════════════════════════════════════════
       PLATE 04: ORIGINAL TAPERED LAMINATE SPLINT FORM
       ══════════════════════════════════════════════════════════════════ */
    {
      const group = new THREE.Group();
      const shellGroup = new THREE.Group();
      const pliesGroup = new THREE.Group();
      const strapsGroup = new THREE.Group();
      group.add(pliesGroup, shellGroup, strapsGroup);

      const splintShell = createThickShell(
        42,
        26,
        0.034,
        (u, v, m, out) => {
          const [rx, ry] = roundUV(u, v, 0.42);
          const un = (rx + 1) * 0.5;
          const x = rx * 1.22;
          const halfW = lerp(0.25, 0.44, Math.pow(un, 0.82));
          const s = ry;
          const troughAngle = m * Math.PI * 0.52 * (0.95 - 0.1 * un);
          const radius = halfW / Math.max(0.001, troughAngle);
          const curvedZ = m > 0.01 ? Math.sin(s * troughAngle) * radius : s * halfW;
          const curvedY = m > 0.01 ? (1 - Math.cos(s * troughAngle)) * radius : 0;
          const calfSwell = m * 0.075 * Math.sin(Math.pow(un, 0.9) * Math.PI);
          const ankleLift = m * 0.055 * Math.pow(1 - un, 2.2);
          out.set(x, 0.24 + curvedY + calfSwell + ankleLift, curvedZ);
        },
        { uvScale: 1.4, edgeRepeat: 12 },
      );

      const splintFace = new THREE.Mesh(splintShell.faceGeo, primarySurfaceMat);
      const splintEdge = new THREE.Mesh(splintShell.edgeGeo, edgeBandMat);
      shellGroup.add(splintFace, splintEdge);
      shellFaceMeshes.push(splintFace);
      wireTargets.push(splintFace);

      // Clean recessed vent/strap channels
      for (const sx of [-0.58, 0.04, 0.64]) {
        for (const side of [-1, 1]) {
          const slot = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.042, 0.044),
            rubberMat,
          );
          slot.position.set(sx, 0.42 + sx * 0.032, side * (0.24 + (sx + 1) * 0.052));
          slot.rotation.x = side * 0.85;
          shellGroup.add(slot);
        }
      }

      // Explodable thin alternating-grain veneer sheets
      const veneerLayers = [];
      for (let i = 0; i < 5; i += 1) {
        const layerShape = makeRoundedShape(2.35, 0.68, 0.16);
        const geo = new THREE.ExtrudeGeometry(layerShape, { depth: 0.009, bevelEnabled: false });
        geo.rotateX(Math.PI / 2);
        const mat = i % 2 === 0 ? primarySurfaceMat : crossSurfaceMat;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 0.2;
        pliesGroup.add(mesh);
        veneerLayers.push(mesh);
      }

      // Woven canvas webbing strap bands hugging the underside of the U-trough
      for (const sx of [-0.55, 0.58]) {
        const r = sx < 0 ? 0.305 : 0.405;
        const strap = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.018, 10, 32, Math.PI * 0.96),
          strapMat,
        );
        // Orient torus in Y-Z plane opening UP so the arc cradles the bottom of the trough
        strap.rotation.y = Math.PI / 2;
        strap.rotation.z = Math.PI + Math.PI * 0.02;
        strap.position.set(sx, sx < 0 ? 0.57 : 0.65, 0);
        strapsGroup.add(strap);
      }

      castAll(group);
      group.visible = false;
      scene.add(group);
      studyGroups.splint = group;

      updaters.splint = (morph, explode, plies) => {
        const thick = clamp(plies * 0.007, 0.022, 0.06);
        splintShell.update(morph, thick);
        shellGroup.position.set(0, explode * 0.44, 0);
        strapsGroup.position.set(0, explode * 0.86, 0);
        strapsGroup.visible = morph > 0.35 || explode > 0.15;

        pliesGroup.visible = explode > 0.04;
        veneerLayers.forEach((mesh, idx) => {
          mesh.position.y = 0.09 + (idx - 2) * (0.014 + explode * 0.1);
        });
      };
    }

    /* ── Stage & Theme Sync ────────────────────────────────────────── */

    function updateStageFootprint(studyId) {
      if (studyId === 'pavilion') {
        plinth.visible = false;
        contactShadow.scale.set(2.55, 1.8, 1);
      } else if (studyId === 'splint') {
        plinth.visible = true;
        plinth.scale.set(1.22, 1, 0.78);
        contactShadow.scale.set(1.25, 0.65, 1);
      } else {
        plinth.visible = true;
        plinth.scale.set(1, 1, 1);
        contactShadow.scale.set(0.95, 0.95, 1);
      }
    }

    function applyTheme() {
      const night = isNightMode();
      const bgHex = night ? 0x16191e : 0xefe9df;
      renderer.setClearColor(bgHex, 1);
      stageFog.color.setHex(bgHex);
      floorMat.color.setHex(night ? 0x16191e : 0xede7dc);
      plinthMat.map = night ? nightTrav : dayTrav;
      plinthMat.needsUpdate = true;
      hemiLight.intensity = night ? 0.6 : 0.92;
      keyLight.intensity = night ? 2.65 : 2.55;
      contactShadowMat.opacity = night ? 0.9 : 0.72;
    }

    function applyMaterialState() {
      const finish = FINISHES[currentFinishId] || FINISHES.walnut;
      if (finish.kind === 'wood') {
        primarySurfaceMat.map = getWoodTex(finish.id, false);
        primarySurfaceMat.color.setHex(0xffffff);
        crossSurfaceMat.map = getWoodTex(finish.id, true);
        frameWoodMat.map = getWoodTex(finish.id, false);
        frameWoodMat.color.setHex(0xffffff);
      } else if (finish.kind === 'mix') {
        primarySurfaceMat.map = null;
        primarySurfaceMat.color.set('#b84722');
        frameWoodMat.map = getWoodTex('walnut', false);
        frameWoodMat.color.setHex(0xffffff);
      } else {
        primarySurfaceMat.map = null;
        primarySurfaceMat.color.set(finish.base);
        frameWoodMat.map = getWoodTex('birch', false);
        frameWoodMat.color.setHex(0xffffff);
      }
      primarySurfaceMat.roughness = finish.roughness;
      primarySurfaceMat.metalness = finish.metalness;
      primarySurfaceMat.needsUpdate = true;
      frameWoodMat.needsUpdate = true;

      const mat = getActivePrimaryMat();
      shellFaceMeshes.forEach((m) => {
        m.material = mat;
      });
      wireTargets.forEach((m) => {
        if (m.material && 'wireframe' in m.material) {
          m.material.wireframe = currentWireframe;
        }
      });
      primarySurfaceMat.wireframe = currentWireframe;
      heatmapMat.wireframe = currentWireframe;
      edgeBandMat.wireframe = currentWireframe;
    }

    function syncGeometry() {
      if (currentStudyId === 'plywood') {
        updaters.plywood(currentMorph, currentExplode, currentPlies);
      } else if (currentStudyId === 'shell') {
        updaters.shell(currentMorph, currentExplode);
      } else if (currentStudyId === 'pavilion') {
        updaters.pavilion(currentMorph, currentExplode);
      } else if (currentStudyId === 'splint') {
        updaters.splint(currentMorph, currentExplode, currentPlies);
      }
    }

    function setCameraInstant(pos, target) {
      camera.position.set(...pos);
      controls.target.set(...target);
      controls.update();
    }

    function animateCamera(pos, target) {
      if (reducedMotion) {
        setCameraInstant(pos, target);
        return;
      }
      camAnim = {
        start: performance.now(),
        duration: 560,
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(...pos),
        fromTarget: controls.target.clone(),
        toTarget: new THREE.Vector3(...target),
      };
    }

    const initialStudy = getStudyById(currentStudyId);
    setCameraInstant(initialStudy.cameras.hero.pos, initialStudy.cameras.hero.target);
    updateStageFootprint(currentStudyId);
    applyMaterialState();
    syncGeometry();

    const themeObserver = new MutationObserver(() => applyTheme());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-lighting', 'data-theme', 'class'],
    });

    /* ── Public API ────────────────────────────────────────────────── */

    function setStudy(id) {
      const study = getStudyById(id);
      currentStudyId = study.id;
      Object.entries(studyGroups).forEach(([k, g]) => {
        g.visible = k === study.id;
      });
      updateStageFootprint(study.id);
      syncGeometry();
      animateCamera(study.cameras.hero.pos, study.cameras.hero.target);
      callbacks.onStudyChange?.(study.id);
    }

    function setMorph(value01) {
      currentMorph = clamp(value01, 0, 1);
      syncGeometry();
    }

    function setExplode(value01) {
      currentExplode = clamp(value01, 0, 1);
      syncGeometry();
    }

    function setPlies(count) {
      currentPlies = count;
      const old = plyEdgeTex;
      plyEdgeTex = makePlyEdgeTexture(count);
      edgeBandMat.map = plyEdgeTex;
      edgeBandMat.needsUpdate = true;
      old.dispose();
      syncGeometry();
    }

    function setFinish(finishId) {
      if (!FINISHES[finishId]) return;
      currentFinishId = finishId;
      applyMaterialState();
    }

    function setHeatmap(enabled) {
      currentHeatmap = Boolean(enabled);
      applyMaterialState();
    }

    function setWireframe(enabled) {
      currentWireframe = Boolean(enabled);
      applyMaterialState();
    }

    function setAutoOrbit(enabled) {
      currentAutoOrbit = Boolean(enabled);
    }

    function setCameraPreset(presetName) {
      const study = getStudyById(currentStudyId);
      const cam = study.cameras[presetName] || study.cameras.hero;
      animateCamera(cam.pos, cam.target);
    }

    function shufflePavilionPalette() {
      currentPaletteIdx = (currentPaletteIdx + 1) % PAVILION_PALETTES.length;
      updaters.pavilionPalette(currentPaletteIdx);
      return currentPaletteIdx;
    }

    /* ── Render Loop ───────────────────────────────────────────────── */

    let rafId = 0;
    let lastTime = performance.now();
    let disposed = false;

    const resizeObserver = new ResizeObserver(() => {
      syncSize();
    });
    resizeObserver.observe(canvas);
    syncSize();

    function frame(now) {
      if (disposed) return;
      rafId = requestAnimationFrame(frame);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (camAnim) {
        const t = easeOutCubic((now - camAnim.start) / camAnim.duration);
        camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, t);
        controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, t);
        if (t >= 1) camAnim = null;
      } else if (currentAutoOrbit && !reducedMotion) {
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.28);
        camera.position.copy(controls.target).add(offset);
      }

      controls.update();
      syncSize();
      renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(frame);

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!disposed && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return {
      setStudy,
      setMorph,
      setExplode,
      setPlies,
      setFinish,
      setHeatmap,
      setWireframe,
      setAutoOrbit,
      setCameraPreset,
      shufflePavilionPalette,
      getStudyId: () => currentStudyId,
      destroy() {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        document.removeEventListener('visibilitychange', handleVisibility);
        resizeObserver.disconnect();
        themeObserver.disconnect();
        controls.dispose();
        woodTexCache.forEach((tex) => tex.dispose());
        plyEdgeTex.dispose();
        dayTrav.dispose();
        nightTrav.dispose();
        shadowTex.dispose();
        envTarget.dispose();
        dispose();
      },
    };
  } catch (err) {
    console.warn('Eames 3D studio fell back to 2D:', err);
    return null;
  }
}
