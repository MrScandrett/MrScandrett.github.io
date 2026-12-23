import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const deck = document.querySelector('.deep-deck');
const canvas = document.querySelector('.deep-sky canvas');
const slider = document.querySelector('#flight');
const motionBtn = document.querySelector('#motion');
const output = document.querySelector('.deep-controls output');
const referenceFrame = document.querySelector('#reference-frame');
const probePathSelect = document.querySelector('#probe-path');
const cutawayBtn = document.querySelector('#cutaway');
const flowBtn = document.querySelector('#particles-toggle');
const presetButtons = [...document.querySelectorAll('[data-cam]')];
const labelsRoot = document.querySelector('.hp-labels');

const telRegion = document.querySelector('[data-tel="region"]');
const telSpeed = document.querySelector('[data-tel="speed"]');
const telDensity = document.querySelector('[data-tel="density"]');
const telGcr = document.querySelector('[data-tel="gcr"]');
const telBearing = document.querySelector('[data-tel="bearing"]');

if (!canvas || !slider || !output) {
  throw new Error('Heliopause 3D controls missing from page.');
}

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

// Sun's motion through the Local Interstellar Cloud (LISM inflow direction):
// ecliptic longitude λ = 255.4°, latitude β = +5.2°, speed ≈ 25.4 km/s (5.4 AU/yr).
const NOSE_LON = 255.4 * D2R;
const NOSE_LAT = 5.2 * D2R;
const COS_L = Math.cos(NOSE_LON);
const SIN_L = Math.sin(NOSE_LON);
const COS_B = Math.cos(NOSE_LAT);
const SIN_B = Math.sin(NOSE_LAT);
const LISM_AU_PER_YR = 5.36;

/**
 * Transform ecliptic Cartesian coordinates (xe, ye, ze) into scene coordinates:
 * +X points toward the heliosphere nose (λ=255.4°, β=+5.2°), +Y points generally
 * ecliptic-north tilted 5.2° toward +X, and +Z completes the right-handed frame.
 */
function eclCartesianToScene(xe, ye, ze, out = new THREE.Vector3()) {
  const u1 = xe * COS_L + ye * SIN_L;
  const u2 = -xe * SIN_L + ye * COS_L;
  const u3 = ze;
  const x = u1 * COS_B + u3 * SIN_B;
  const y = -u1 * SIN_B + u3 * COS_B;
  const z = -u2;
  return out.set(x, y, z);
}

function eclToScene(lonDeg, latDeg, r = 1, out = new THREE.Vector3()) {
  const lon = lonDeg * D2R;
  const lat = latDeg * D2R;
  const cl = Math.cos(lat);
  return eclCartesianToScene(cl * Math.cos(lon) * r, cl * Math.sin(lon) * r, Math.sin(lat) * r, out);
}

// Single-source analytical asymmetric heliosphere radii (in AU) for unit direction (dx, dy, dz).
// Includes nose compression from LISM ram pressure and southern-flank compression from the tilted ISMF.
function ismfPressure(dy, dz) {
  return Math.max(0, -0.78 * dy - 0.62 * dz);
}

function tsRadius(dx, dy, dz) {
  return 114 / (1 + 0.267 * dx) + 3.0 * dy - 15.0 * ismfPressure(dy, dz);
}

function hpRadius(dx, dy, dz) {
  return 158 / (1 + 0.3167 * dx) - 3.8 * Math.max(0, dy) - 15.8 * ismfPressure(dy, dz);
}

const PROBE_PATHS = {
  nose: {
    label: 'Model nose (ecliptic +5.2°)',
    shortLat: 'β +5.2°',
    dir: new THREE.Vector3(1, 0, 0),
    maxAu: 150,
  },
  v1: {
    label: 'Voyager 1 (λ 255°, β +34.9°)',
    shortLat: 'β +34.9° N',
    dir: eclToScene(255.0, 34.9, 1).normalize(),
    maxAu: 165,
  },
  v2: {
    label: 'Voyager 2 (λ 289°, β −32.2°)',
    shortLat: 'β −32.2° S',
    dir: eclToScene(289.0, -32.2, 1).normalize(),
    maxAu: 145,
  },
};

function getThresholds(pathKey) {
  const d = PROBE_PATHS[pathKey].dir;
  return {
    ts: Math.round(tsRadius(d.x, d.y, d.z)),
    hp: Math.round(hpRadius(d.x, d.y, d.z)),
  };
}

function telemetryFor(distanceAu, pathKey) {
  const { ts, hp } = getThresholds(pathKey);
  if (distanceAu < ts) {
    const t = Math.max(0, (distanceAu - 50) / Math.max(1, ts - 50));
    return {
      region: 'Solar wind',
      speed: `${Math.round(415 - 25 * t)} km/s (supersonic)`,
      density: `${(0.0010 * Math.pow(80 / Math.max(40, distanceAu), 2)).toFixed(4)} cm⁻³`,
      gcr: 'Low (magnetically shielded)',
      ts,
      hp,
    };
  }
  if (distanceAu < hp) {
    const t = (distanceAu - ts) / Math.max(1, hp - ts);
    return {
      region: 'Heliosheath',
      speed: `${Math.round(135 - 70 * t)} km/s (subsonic)`,
      density: `${(0.0020 + 0.0008 * t).toFixed(4)} cm⁻³`,
      gcr: `Rising (${Math.round(35 + 40 * t)}% unshielded)`,
      ts,
      hp,
    };
  }
  const beyond = Math.min(1, (distanceAu - hp) / 30);
  return {
    region: 'Interstellar plasma',
    speed: '0 km/s solar · ~25.4 km/s LISM',
    density: `${(0.055 + 0.055 * beyond).toFixed(2)} cm⁻³`,
    gcr: 'High (interstellar flux)',
    ts,
    hp,
  };
}

let kit;
try {
  kit = createScene(canvas, {
    THREE,
    fov: 40,
    near: 1,
    far: 3200,
    clearColor: 0x02040a,
    alpha: false,
    antialias: true,
  });
} catch (err) {
  const fallback = document.createElement('p');
  fallback.className = 'hp-webgl-fallback';
  fallback.textContent = '3D WebGL view is unavailable in this browser. Use the distance slider below to inspect Voyager telemetry across the termination shock (90 AU) and heliopause (120 AU).';
  deck?.appendChild(fallback);
  function updateNoWebGL() {
    const d = Number(slider.value);
    const key = probePathSelect?.value || 'nose';
    const info = telemetryFor(d, key);
    output.value = `${d} AU · ${info.region}`;
    slider.setAttribute('aria-valuetext', output.value);
    if (telRegion) telRegion.textContent = info.region;
    if (telSpeed) telSpeed.textContent = info.speed;
    if (telDensity) telDensity.textContent = info.density;
    if (telGcr) telGcr.textContent = info.gcr;
    if (telBearing) telBearing.textContent = `${PROBE_PATHS[key].shortLat} · TS ${info.ts} / HP ${info.hp} AU`;
  }
  slider.addEventListener('input', updateNoWebGL);
  probePathSelect?.addEventListener('change', updateNoWebGL);
  updateNoWebGL();
  throw err;
}

const { renderer, scene, camera, syncSize } = kit;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 18;
controls.maxDistance = 680;
controls.target.set(-22, 0, 0);

const CAM_PRESETS = {
  oblique: { pos: new THREE.Vector3(128, 132, 325), target: new THREE.Vector3(-42, 0, 0) },
  side: { pos: new THREE.Vector3(-42, 16, 375), target: new THREE.Vector3(-42, 0, 0) },
  top: { pos: new THREE.Vector3(-38, 390, 18), target: new THREE.Vector3(-38, 0, 0) },
  nose: { pos: new THREE.Vector3(315, 58, 125), target: new THREE.Vector3(25, 0, 0) },
};

let activePreset = 'oblique';
let camTween = null;
camera.position.copy(CAM_PRESETS.oblique.pos);
controls.update();

// ---------- True-orientation Galactic Milky Way Sky Sphere ----------
const EPS = 23.4392911 * D2R;
const COS_E = Math.cos(EPS);
const SIN_E = Math.sin(EPS);
// J2000 equatorial -> galactic rows (same matrix as solar-voyage-view.js)
const GAL_ROWS = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.4448296300, 0.7469822445],
  [-0.8676661490, -0.1980763734, 0.4559837762],
];

// Build 3x3 matrix transforming scene unit direction -> galactic unit direction
function buildSceneToGalMatrix() {
  const m = new THREE.Matrix3();
  const cols = [];
  for (let axis = 0; axis < 3; axis++) {
    const sx = axis === 0 ? 1 : 0;
    const sy = axis === 1 ? 1 : 0;
    const sz = axis === 2 ? 1 : 0;
    // Inverse of eclCartesianToScene:
    const u1 = sx * COS_B - sy * SIN_B;
    const u2 = -sz;
    const u3 = sx * SIN_B + sy * COS_B;
    const xe = u1 * COS_L - u2 * SIN_L;
    const ye = u1 * SIN_L + u2 * COS_L;
    const ze = u3;
    // Ecliptic -> Equatorial (J2000)
    const xq = xe;
    const yq = ye * COS_E - ze * SIN_E;
    const zq = ye * SIN_E + ze * COS_E;
    // Equatorial -> Galactic
    const gx = GAL_ROWS[0][0] * xq + GAL_ROWS[0][1] * yq + GAL_ROWS[0][2] * zq;
    const gy = GAL_ROWS[1][0] * xq + GAL_ROWS[1][1] * yq + GAL_ROWS[1][2] * zq;
    const gz = GAL_ROWS[2][0] * xq + GAL_ROWS[2][1] * yq + GAL_ROWS[2][2] * zq;
    cols.push([gx, gy, gz]);
  }
  m.set(
    cols[0][0], cols[1][0], cols[2][0],
    cols[0][1], cols[1][1], cols[2][1],
    cols[0][2], cols[1][2], cols[2][2]
  );
  return m;
}

const skyTexUrl = new URL('../../textures/solar-system/milky-way-1k.webp', import.meta.url).href;
const texLoader = new THREE.TextureLoader();
const mwTex = texLoader.load(skyTexUrl, () => render());
mwTex.flipY = false;
mwTex.wrapS = THREE.RepeatWrapping;
mwTex.wrapT = THREE.ClampToEdgeWrapping;
mwTex.colorSpace = THREE.SRGBColorSpace;

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uMW: { value: mwTex },
    uGalMat: { value: buildSceneToGalMatrix() },
  },
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vDir;
    uniform sampler2D uMW;
    uniform mat3 uGalMat;
    void main() {
      vec3 g = normalize(uGalMat * normalize(vDir));
      float u = 0.5 - atan(g.y, g.x) / 6.2831853;
      float v = 0.5 - asin(clamp(g.z, -1.0, 1.0)) / 3.1415927;
      vec3 tex = texture2D(uMW, vec2(u, v)).rgb;
      vec3 col = tex * tex * 0.62 + vec3(0.008, 0.015, 0.032);
      gl_FragColor = vec4(sqrt(1.0 - exp(-col * 1.45)), 1.0);
    }
  `,
});
const skySphere = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 32), skyMat);
scene.add(skySphere);

// Subtle background starfield for parallax depth cues
{
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let seed = 42197;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < starCount; i++) {
    const u = rnd() * 2 - 1;
    const phi = rnd() * TAU;
    const r = 1150 + rnd() * 450;
    const s = Math.sqrt(1 - u * u);
    starPos[i * 3] = r * s * Math.cos(phi);
    starPos[i * 3 + 1] = r * u;
    starPos[i * 3 + 2] = r * s * Math.sin(phi);
    const tint = rnd();
    const b = 0.45 + 0.55 * Math.pow(rnd(), 1.8);
    starCol[i * 3] = b * (tint < 0.3 ? 1.0 : 0.82);
    starCol[i * 3 + 1] = b * (tint < 0.3 ? 0.9 : 0.91);
    starCol[i * 3 + 2] = b * (tint < 0.3 ? 0.78 : 1.0);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  sg.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({
    size: 2.3,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: false,
    depthWrite: false,
  })));
}

// ---------- Parametric Asymmetric Heliosphere Shells ----------
function hpTailPosition(t, phi, out = new THREE.Vector3()) {
  // C1 continuation from theta = pi/2 (X = 0) into an elongated open heliotail out to X = -330 AU.
  const dy = Math.cos(phi);
  const dz = Math.sin(phi);
  const r0 = hpRadius(0, dy, dz);
  const slopeX = r0 * (Math.PI * 0.5);
  const x = -slopeX * t - (330 - slopeX) * t * t;
  const rYZ = r0 + 78.5 * t * (1 - 0.52 * t);
  return out.set(x, rYZ * dy, rYZ * dz);
}

function buildTerminationShockGeometry(uSegs = 56, vSegs = 64) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    const theta = u * Math.PI;
    const dx = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const phi = v * TAU;
      const dy = sinT * Math.cos(phi);
      const dz = sinT * Math.sin(phi);
      const r = tsRadius(dx, dy, dz);
      positions.push(r * dx, r * dy, r * dz);
      uvs.push(u, v);
    }
  }
  const stride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHeliopauseGeometry(noseSegs = 36, tailSegs = 34, vSegs = 64) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  const totalU = noseSegs + tailSegs;
  const tmp = new THREE.Vector3();

  for (let iu = 0; iu <= totalU; iu++) {
    const uFrac = iu / totalU;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const phi = v * TAU;
      if (iu <= noseSegs) {
        const theta = (iu / noseSegs) * (Math.PI * 0.5);
        const dx = Math.cos(theta);
        const sinT = Math.sin(theta);
        const dy = sinT * Math.cos(phi);
        const dz = sinT * Math.sin(phi);
        const r = hpRadius(dx, dy, dz);
        positions.push(r * dx, r * dy, r * dz);
      } else {
        const t = (iu - noseSegs) / tailSegs;
        hpTailPosition(t, phi, tmp);
        positions.push(tmp.x, tmp.y, tmp.z);
      }
      uvs.push(uFrac, v);
    }
  }
  const stride = vSegs + 1;
  for (let iu = 0; iu < totalU; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildBowWaveGeometry(uSegs = 28, vSegs = 56) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    const theta = u * 0.62 * Math.PI;
    const dx = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const phi = v * TAU;
      const dy = sinT * Math.cos(phi);
      const dz = sinT * Math.sin(phi);
      const r = hpRadius(dx, dy, dz) + 28 + 34 * (1 - dx);
      positions.push(r * dx, r * dy, r * dz);
      uvs.push(u, v);
    }
  }
  const stride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const sharedShellUniforms = {
  uTime: { value: 0 },
  uCutaway: { value: 0 },
};

function makeShellMaterial({ color, rimColor, opacity, power, tailFade, bowFade }) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: sharedShellUniforms.uTime,
      uCutaway: sharedShellUniforms.uCutaway,
      uColor: { value: new THREE.Color(color) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uOpacity: { value: opacity },
      uPower: { value: power },
      uTailFade: { value: tailFade ? 1 : 0 },
      uBowFade: { value: bowFade ? 1 : 0 },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform float uTime, uCutaway, uOpacity, uPower, uTailFade, uBowFade;
      uniform vec3 uColor, uRimColor;
      void main() {
        if (uCutaway > 0.5 && vWorldPos.z > 0.0) discard;
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 n = normalize(vNormalW);
        float ndotv = abs(dot(n, viewDir));
        float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), uPower);
        float ripple = 0.90 + 0.10 * sin(vWorldPos.x * 0.065 - uTime * 1.4 + vUv.y * 12.566);
        float alpha = (0.045 + fresnel * 0.72) * uOpacity * ripple;
        if (uTailFade > 0.5) {
          alpha *= 1.0 - smoothstep(-195.0, -330.0, vWorldPos.x);
        }
        if (uBowFade > 0.5) {
          alpha *= 1.0 - smoothstep(0.55, 1.0, vUv.x);
        }
        // Highlight cutaway rim where Z approaches 0
        float cutRim = uCutaway > 0.5 ? smoothstep(-10.0, 0.0, vWorldPos.z) * 0.25 : 0.0;
        vec3 col = mix(uColor, uRimColor, clamp(fresnel * 0.85 + cutRim, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(alpha + cutRim * uOpacity * 0.5, 0.0, 0.92));
      }
    `,
  });
}

const tsMesh = new THREE.Mesh(
  buildTerminationShockGeometry(),
  makeShellMaterial({
    color: 0x3b88d8,
    rimColor: 0x9ce2ff,
    opacity: 0.42,
    power: 2.1,
    tailFade: false,
    bowFade: false,
  })
);
tsMesh.renderOrder = 2;
scene.add(tsMesh);

const hpMesh = new THREE.Mesh(
  buildHeliopauseGeometry(),
  makeShellMaterial({
    color: 0x4ca9df,
    rimColor: 0xb7f2ff,
    opacity: 0.34,
    power: 2.35,
    tailFade: true,
    bowFade: false,
  })
);
hpMesh.renderOrder = 3;
scene.add(hpMesh);

const bowMesh = new THREE.Mesh(
  buildBowWaveGeometry(),
  makeShellMaterial({
    color: 0x6c6ad6,
    rimColor: 0xb8a9ff,
    opacity: 0.24,
    power: 2.0,
    tailFade: false,
    bowFade: true,
  })
);
bowMesh.renderOrder = 1;
scene.add(bowMesh);

// Structural 3D contour ribs (meridian at Z=0 + equatorial at Y=0 + flank rings)
function makeContourLine(points, color, opacity, cutawayClip = false) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const line = new THREE.Line(geo, mat);
  line.userData.cutawayClip = cutawayClip;
  scene.add(line);
  return line;
}

const cutawayHighlightLines = [];
function addShellContours() {
  const hpMeridian = [];
  const tsMeridian = [];
  const hpEquatorial = [];
  const tsEquatorial = [];
  const tmp = new THREE.Vector3();

  // Z = 0 cross-section (top & bottom curves: phi = 0 and phi = pi)
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    if (t <= 0.5) {
      const th = (t / 0.5) * (Math.PI * 0.5);
      const dx = Math.cos(th);
      const dy = Math.sin(th);
      const r = hpRadius(dx, dy, 0);
      hpMeridian.push(new THREE.Vector3(r * dx, r * dy, 0));
    } else {
      hpTailPosition((t - 0.5) / 0.5, 0, tmp);
      hpMeridian.push(tmp.clone());
    }
  }
  for (let i = 120; i >= 0; i--) {
    const t = i / 120;
    if (t <= 0.5) {
      const th = (t / 0.5) * (Math.PI * 0.5);
      const dx = Math.cos(th);
      const dy = -Math.sin(th);
      const r = hpRadius(dx, dy, 0);
      hpMeridian.push(new THREE.Vector3(r * dx, r * dy, 0));
    } else {
      hpTailPosition((t - 0.5) / 0.5, Math.PI, tmp);
      hpMeridian.push(tmp.clone());
    }
  }
  cutawayHighlightLines.push(makeContourLine(hpMeridian, 0x9fefff, 0.28, false));

  for (let i = 0; i <= 96; i++) {
    const th = (i / 96) * TAU;
    const dx = Math.cos(th);
    const dy = Math.sin(th);
    const r = tsRadius(dx, dy, 0);
    tsMeridian.push(new THREE.Vector3(r * dx, r * dy, 0));
  }
  cutawayHighlightLines.push(makeContourLine(tsMeridian, 0x80c8ff, 0.26, false));

  // Y = 0 equatorial cross-section (phi = pi/2 on z>0 half, -pi/2 on z<0 half)
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    if (t <= 0.5) {
      const th = (t / 0.5) * (Math.PI * 0.5);
      const dx = Math.cos(th);
      const dz = -Math.sin(th);
      const r = hpRadius(dx, 0, dz);
      hpEquatorial.push(new THREE.Vector3(r * dx, 0, r * dz));
    } else {
      hpTailPosition((t - 0.5) / 0.5, -Math.PI * 0.5, tmp);
      hpEquatorial.push(tmp.clone());
    }
  }
  makeContourLine(hpEquatorial, 0x7dd4f8, 0.2, false);

  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI;
    const dx = Math.cos(th);
    const dz = -Math.sin(th);
    const r = tsRadius(dx, 0, dz);
    tsEquatorial.push(new THREE.Vector3(r * dx, 0, r * dz));
  }
  makeContourLine(tsEquatorial, 0x6bb5ef, 0.2, false);

  // Flank ring at X = 0 (Z <= 0 half always visible, Z >= 0 hidden in cutaway)
  const flankBack = [];
  const flankFront = [];
  for (let i = 0; i <= 48; i++) {
    const phi = Math.PI + (i / 48) * Math.PI;
    const dy = Math.cos(phi);
    const dz = Math.sin(phi);
    const r = hpRadius(0, dy, dz);
    flankBack.push(new THREE.Vector3(0, r * dy, r * dz));
  }
  for (let i = 0; i <= 48; i++) {
    const phi = (i / 48) * Math.PI;
    const dy = Math.cos(phi);
    const dz = Math.sin(phi);
    const r = hpRadius(0, dy, dz);
    flankFront.push(new THREE.Vector3(0, r * dy, r * dz));
  }
  makeContourLine(flankBack, 0x74ccf2, 0.22, false);
  makeContourLine(flankFront, 0x74ccf2, 0.22, true);
}
addShellContours();

// Draped Interstellar Magnetic Field (ISMF) lines from IBEX (λ ≈ 227.3°, β ≈ +34.6°; ~39° to LISM inflow)
const ismfFrontLines = [];
function buildIsmfLines() {
  const bTilt = eclToScene(227.3, 34.6, 1).normalize();
  const noseVec = new THREE.Vector3(1, 0, 0);
  const ortho1 = noseVec.clone().addScaledVector(bTilt, -bTilt.x).normalize();
  const ortho2 = new THREE.Vector3().crossVectors(bTilt, ortho1).normalize();
  const offsets = [
    [-1.1, -0.5], [-0.55, -0.45], [0.0, -0.4], [0.55, -0.4], [1.1, -0.45],
    [-0.75, 0.45], [0.0, 0.45], [0.75, 0.45],
    [-0.4, 0.0], [0.4, 0.0],
  ];
  for (const [oB, oZ] of offsets) {
    const pts = [];
    for (let i = 0; i <= 44; i++) {
      const s = (i / 44 - 0.5) * 380;
      const base = new THREE.Vector3()
        .addScaledVector(bTilt, s)
        .addScaledVector(ortho1, oB * 90)
        .addScaledVector(ortho2, oZ * 95)
        .add(new THREE.Vector3(148, 0, 0));
      // Drape smoothly outside the heliopause on both nose and tail sides
      if (base.x >= 0) {
        const dLen = base.length() || 1;
        const dir = base.clone().divideScalar(dLen);
        const minR = hpRadius(dir.x, dir.y, dir.z) + 18;
        if (dLen < minR) base.copy(dir).multiplyScalar(minR);
      } else {
        const yz = Math.hypot(base.y, base.z) || 1;
        const minYZ = hpRadius(0, base.y / yz, base.z / yz) + Math.min(35, -base.x * 0.14) + 18;
        if (yz < minYZ) {
          const scale = minYZ / yz;
          base.y *= scale;
          base.z *= scale;
        }
      }
      pts.push(base);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0x8d82e8,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    ismfFrontLines.push(line);
  }
}
buildIsmfLines();

// ---------- Ecliptic Plane Reference Grid (true 5.2° tilt) & Kuiper Belt ----------
{
  const ringRadii = [30.1, 50, 90, 120];
  for (const r of ringRadii) {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const lon = (i / 128) * 360;
      pts.push(eclToScene(lon, 0, r));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const isOrbitEdge = r <= 50;
    const mat = new THREE.LineBasicMaterial({
      color: isOrbitEdge ? 0x6285a8 : 0x4b7ea8,
      transparent: true,
      opacity: isOrbitEdge ? 0.22 : 0.14,
      depthWrite: false,
    });
    scene.add(new THREE.Line(geo, mat));
  }
  // Ecliptic radial spokes every 45°
  for (let a = 0; a < 360; a += 45) {
    const pts = [eclToScene(a, 0, 10), eclToScene(a, 0, 120)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: 0x45698b,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    })));
  }

  // Kuiper Belt (30.5–50 AU, ±8° vertical scatter)
  const kbCount = 650;
  const kbPos = new Float32Array(kbCount * 3);
  let seed = 91823;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < kbCount; i++) {
    const r = 30.5 + Math.pow(rnd(), 0.85) * 19.5;
    const lon = rnd() * 360;
    const lat = (rnd() + rnd() - 1) * 8.0;
    eclToScene(lon, lat, r, tmp);
    kbPos[i * 3] = tmp.x;
    kbPos[i * 3 + 1] = tmp.y;
    kbPos[i * 3 + 2] = tmp.z;
  }
  const kbGeo = new THREE.BufferGeometry();
  kbGeo.setAttribute('position', new THREE.BufferAttribute(kbPos, 3));
  scene.add(new THREE.Points(kbGeo, new THREE.PointsMaterial({
    color: 0x9ec5e6,
    size: 1.2,
    transparent: true,
    opacity: 0.34,
    sizeAttenuation: false,
    depthWrite: false,
  })));
}

// ---------- Sun + Soft Corona ----------
function makeGlowTexture(inner, mid, outer) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.20, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0xfff5d4 })
);
scene.add(sunMesh);

const sunCorona = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeGlowTexture('rgba(255,248,220,1)', 'rgba(255,190,85,0.32)', 'rgba(255,130,20,0)'),
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
}));
sunCorona.scale.set(11, 11, 1);
scene.add(sunCorona);

// ---------- 8 Planets in True 3D Inclined Orbits (1:1 AU scale) + Helical / Sun-Centered Trails ----------
// [periodYr, meanAU, color, dotSize, incDeg, nodeDeg]
const PLANET_SPECS = [
  [0.2408, 0.387, '#bab5ad', 0.12, 7.005, 48.331],
  [0.6152, 0.723, '#edca91', 0.19, 3.395, 76.680],
  [1.0000, 1.000, '#87cdff', 0.21, 0.000, 0.000],
  [1.8808, 1.524, '#ee9978', 0.17, 1.850, 49.558],
  [11.862, 5.204, '#eac096', 1.35, 1.304, 100.474],
  [29.457, 9.582, '#efdbad', 1.15, 2.485, 113.665],
  [84.021, 19.218, '#8cdfe4', 0.95, 0.773, 74.006],
  [164.79, 30.110, '#84a9ff', 0.95, 1.770, 131.784],
];

const TRAIL_STEPS = 260;
const planetObjs = PLANET_SPECS.map((spec, index) => {
  const [period, radius, hex, size, incDeg, nodeDeg] = spec;
  const inc = incDeg * D2R;
  const node = nodeDeg * D2R;
  const cosN = Math.cos(node);
  const sinN = Math.sin(node);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(size, 16, 12),
    new THREE.MeshBasicMaterial({ color: hex })
  );
  scene.add(mesh);

  let ring = null;
  if (index === 5) {
    // Saturn ring plane oriented to IAU J2000 north pole (ecliptic λ = 79.53°, β = +61.95°)
    ring = new THREE.Mesh(
      new THREE.RingGeometry(size * 1.35, size * 2.3, 32),
      new THREE.MeshBasicMaterial({ color: 0xe6d3a7, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    const saturnPole = eclToScene(79.53, 61.95, 1).normalize();
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), saturnPole);
    mesh.add(ring);
  }

  const posArr = new Float32Array((TRAIL_STEPS + 1) * 3);
  const colArr = new Float32Array((TRAIL_STEPS + 1) * 3);
  const baseCol = new THREE.Color(hex);
  const bgTint = new THREE.Color(0x0c1a2e);
  for (let s = 0; s <= TRAIL_STEPS; s++) {
    const frac = s / TRAIL_STEPS;
    const c = bgTint.clone().lerp(baseCol, 0.16 + 0.84 * Math.pow(frac, 0.85));
    colArr[s * 3] = c.r;
    colArr[s * 3 + 1] = c.g;
    colArr[s * 3 + 2] = c.b;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const trailLine = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })
  );
  scene.add(trailLine);

  function eclPointAt(angle, out) {
    const xp = radius * Math.cos(angle);
    const yp = radius * Math.sin(angle);
    const xe = cosN * xp - sinN * cosI * yp;
    const ye = sinN * xp + cosN * cosI * yp;
    const ze = sinI * yp;
    return eclCartesianToScene(xe, ye, ze, out);
  }

  return { index, period, mesh, posArr, trailGeo, eclPointAt };
});

// 20-year Sun travel path in the LISM frame (visible when traveling)
const sunTrailGeo = new THREE.BufferGeometry();
sunTrailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
  -20 * LISM_AU_PER_YR, 0, 0,
  0, 0, 0,
]), 3));
sunTrailGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([
  0.05, 0.10, 0.18,
  1.0, 0.85, 0.59,
]), 3));
const sunTrailLine = new THREE.Line(
  sunTrailGeo,
  new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false })
);
scene.add(sunTrailLine);

function updatePlanetsAndTrails(years, traveling) {
  sunTrailLine.visible = traveling;
  const tmp = new THREE.Vector3();
  for (const p of planetObjs) {
    const phase = p.index * 2.4 + (years * TAU) / p.period;
    p.eclPointAt(phase, p.mesh.position);
    const history = traveling ? Math.min(20, p.period * 12) : p.period;
    for (let s = 0; s <= TRAIL_STEPS; s++) {
      const ago = history * (1 - s / TRAIL_STEPS);
      const ang = phase - (ago * TAU) / p.period;
      p.eclPointAt(ang, tmp);
      if (traveling) tmp.x -= ago * LISM_AU_PER_YR;
      p.posArr[s * 3] = tmp.x;
      p.posArr[s * 3 + 1] = tmp.y;
      p.posArr[s * 3 + 2] = tmp.z;
    }
    p.trailGeo.attributes.position.needsUpdate = true;
  }
}

// ---------- Voyager 1, Voyager 2 & Piloted Probe ----------
function buildVoyagerTrack(pathKey, colorHex) {
  const dir = PROBE_PATHS[pathKey].dir;
  const maxR = PROBE_PATHS[pathKey].maxAu;
  const ts = tsRadius(dir.x, dir.y, dir.z);
  const hp = hpRadius(dir.x, dir.y, dir.z);

  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    dir.clone().multiplyScalar(maxR),
  ]);
  scene.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  })));

  // Vertical drop-line from HP crossing down to the tilted ecliptic plane so 3D latitude is unmistakable
  const hpPt = dir.clone().multiplyScalar(hp);
  // Project hpPt onto ecliptic plane (remove component along ecliptic north)
  const eclNorth = eclCartesianToScene(0, 0, 1).normalize();
  const eclProj = hpPt.clone().addScaledVector(eclNorth, -hpPt.dot(eclNorth));
  const dropGeo = new THREE.BufferGeometry().setFromPoints([hpPt, eclProj]);
  scene.add(new THREE.Line(dropGeo, new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })));

  // Small crossing beacons at TS and HP
  for (const [r, beadSize] of [[ts, 1.35], [hp, 1.7]]) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(beadSize, 12, 10),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 })
    );
    bead.position.copy(dir).multiplyScalar(r);
    scene.add(bead);
  }
}
buildVoyagerTrack('v1', 0xffd27a);
buildVoyagerTrack('v2', 0xff8fa3);

// Active piloted probe + radial dashed trajectory + ecliptic drop-line
const probeLinePos = new Float32Array(6);
const probeLineGeo = new THREE.BufferGeometry();
probeLineGeo.setAttribute('position', new THREE.BufferAttribute(probeLinePos, 3));
const probeLine = new THREE.Line(probeLineGeo, new THREE.LineDashedMaterial({
  color: 0xfbd99a,
  dashSize: 4,
  gapSize: 3,
  transparent: true,
  opacity: 0.9,
}));
scene.add(probeLine);

const probeDropPos = new Float32Array(6);
const probeDropGeo = new THREE.BufferGeometry();
probeDropGeo.setAttribute('position', new THREE.BufferAttribute(probeDropPos, 3));
const probeDrop = new THREE.Line(probeDropGeo, new THREE.LineBasicMaterial({
  color: 0xfbd99a,
  transparent: true,
  opacity: 0.4,
}));
scene.add(probeDrop);

const probeGroup = new THREE.Group();
const probeDish = new THREE.Mesh(
  new THREE.ConeGeometry(2.4, 1.3, 16, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xf8f3df, side: THREE.DoubleSide })
);
// lookAt points +Z outward along dir; open dish face (-Y in ConeGeometry) points back toward Earth (-Z)
probeDish.rotation.x = Math.PI * 0.5;
probeGroup.add(probeDish);
const probeBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.9, 0.9, 2.2, 8),
  new THREE.MeshBasicMaterial({ color: 0xfbd99a })
);
probeBody.rotation.x = Math.PI * 0.5;
probeBody.position.z = 1.2;
probeGroup.add(probeBody);
const probeGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeGlowTexture('rgba(255,255,245,1)', 'rgba(255,224,140,0.65)', 'rgba(255,180,60,0)'),
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
}));
probeGlow.scale.set(16, 16, 1);
probeGroup.add(probeGlow);
scene.add(probeGroup);

const eclNorthUnit = eclCartesianToScene(0, 0, 1).normalize();
function updateProbe(distanceAu, pathKey) {
  const dir = PROBE_PATHS[pathKey].dir;
  const px = dir.x * distanceAu;
  const py = dir.y * distanceAu;
  const pz = dir.z * distanceAu;
  probeGroup.position.set(px, py, pz);
  probeGroup.lookAt(dir.x * 300, dir.y * 300, dir.z * 300);

  probeLinePos[3] = px;
  probeLinePos[4] = py;
  probeLinePos[5] = pz;
  probeLineGeo.attributes.position.needsUpdate = true;
  probeLine.computeLineDistances();

  const h = px * eclNorthUnit.x + py * eclNorthUnit.y + pz * eclNorthUnit.z;
  probeDropPos[0] = px;
  probeDropPos[1] = py;
  probeDropPos[2] = pz;
  probeDropPos[3] = px - eclNorthUnit.x * h;
  probeDropPos[4] = py - eclNorthUnit.y * h;
  probeDropPos[5] = pz - eclNorthUnit.z * h;
  probeDropGeo.attributes.position.needsUpdate = true;
}

// ---------- 3D Multi-Regime Plasma & Cosmic Ray Flow Streaks ----------
const SW_COUNT = 260;
const LISM_COUNT = 240;
const GCR_COUNT = 80;
const TOTAL_PARTICLES = SW_COUNT + LISM_COUNT + GCR_COUNT;

const pPositions = new Float32Array(TOTAL_PARTICLES * 3);
const pDir = new Float32Array(TOTAL_PARTICLES * 3);
const pAge = new Float32Array(TOTAL_PARTICLES);

const streakPos = new Float32Array(TOTAL_PARTICLES * 2 * 3);
const streakCol = new Float32Array(TOTAL_PARTICLES * 2 * 4);

let pSeed = 51729;
const pRnd = () => ((pSeed = (pSeed * 16807) % 2147483647) / 2147483647);

function randomUnitSphere() {
  const u = pRnd() * 2 - 1;
  const phi = pRnd() * TAU;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(phi), u, s * Math.sin(phi)];
}

function writeStreak(i, x, y, z, vx, vy, vz, tailSeconds, r, g, b, alpha) {
  const v0 = i * 6;
  streakPos[v0] = x - vx * tailSeconds;
  streakPos[v0 + 1] = y - vy * tailSeconds;
  streakPos[v0 + 2] = z - vz * tailSeconds;
  streakPos[v0 + 3] = x;
  streakPos[v0 + 4] = y;
  streakPos[v0 + 5] = z;

  const c0 = i * 8;
  streakCol[c0] = r;
  streakCol[c0 + 1] = g;
  streakCol[c0 + 2] = b;
  streakCol[c0 + 3] = 0.0;
  streakCol[c0 + 4] = r;
  streakCol[c0 + 5] = g;
  streakCol[c0 + 6] = b;
  streakCol[c0 + 7] = alpha;
}

function respawnSolarWind(i, randomStart = false) {
  const [dx, dy, dz] = randomUnitSphere();
  pDir[i * 3] = dx;
  pDir[i * 3 + 1] = dy;
  pDir[i * 3 + 2] = dz;
  const r = randomStart ? 8 + pRnd() * 145 : 6 + pRnd() * 6;
  const x = dx * r;
  const y = dy * r;
  const z = dz * r;
  pPositions[i * 3] = x;
  pPositions[i * 3 + 1] = y;
  pPositions[i * 3 + 2] = z;
  writeStreak(i, x, y, z, dx * 34, dy * 34, dz * 34, 0.32, 0.95, 0.78, 0.45, 0.56);
}

function respawnLism(i, randomStart = false) {
  const x = randomStart ? -260 + pRnd() * 510 : 210 + pRnd() * 45;
  const theta = pRnd() * TAU;
  const rad = Math.sqrt(pRnd()) * 215;
  const y = rad * Math.cos(theta);
  const z = rad * Math.sin(theta);
  pPositions[i * 3] = x;
  pPositions[i * 3 + 1] = y;
  pPositions[i * 3 + 2] = z;
  writeStreak(i, x, y, z, -24, 0, 0, 0.54, 0.42, 0.62, 0.98, 0.48);
}

function respawnGcr(i, randomStart = false) {
  const [vx, vy, vz] = randomUnitSphere();
  pDir[i * 3] = vx;
  pDir[i * 3 + 1] = vy;
  pDir[i * 3 + 2] = vz;
  const r = randomStart ? 130 + pRnd() * 140 : 210 + pRnd() * 60;
  const [sx, sy, sz] = randomUnitSphere();
  const x = sx * r;
  const y = sy * r;
  const z = sz * r;
  pPositions[i * 3] = x;
  pPositions[i * 3 + 1] = y;
  pPositions[i * 3 + 2] = z;
  pAge[i] = pRnd();
  writeStreak(i, x, y, z, vx * 48, vy * 48, vz * 48, 0.15, 0.76, 0.68, 1.0, 0.56);
}

for (let i = 0; i < SW_COUNT; i++) respawnSolarWind(i, true);
for (let i = SW_COUNT; i < SW_COUNT + LISM_COUNT; i++) respawnLism(i, true);
for (let i = SW_COUNT + LISM_COUNT; i < TOTAL_PARTICLES; i++) respawnGcr(i, true);

const flowGeo = new THREE.BufferGeometry();
flowGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
flowGeo.setAttribute('aColor', new THREE.BufferAttribute(streakCol, 4));

const flowMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uCutaway: sharedShellUniforms.uCutaway,
  },
  vertexShader: `
    attribute vec4 aColor;
    varying vec4 vColor;
    varying vec3 vWorldPos;
    void main() {
      vColor = aColor;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    varying vec4 vColor;
    varying vec3 vWorldPos;
    uniform float uCutaway;
    void main() {
      if (uCutaway > 0.5 && vWorldPos.z > 8.0) discard;
      gl_FragColor = vColor;
    }
  `,
});
const flowLines = new THREE.LineSegments(flowGeo, flowMat);
scene.add(flowLines);

function stepParticles(dt) {
  // 1) Solar wind + Heliosheath
  for (let i = 0; i < SW_COUNT; i++) {
    let x = pPositions[i * 3];
    let y = pPositions[i * 3 + 1];
    let z = pPositions[i * 3 + 2];
    const r = Math.hypot(x, y, z) || 1;
    const dx = x / r;
    const dy = y / r;
    const dz = z / r;
    const ts = tsRadius(dx, dy, dz);
    const hp = hpRadius(dx, dy, dz);

    if (r < ts) {
      // Fast supersonic radial outflow (~11 AU streaks)
      const vx = dx * 34;
      const vy = dy * 34;
      const vz = dz * 34;
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;
      writeStreak(i, x, y, z, vx, vy, vz, 0.32, 0.95, 0.78, 0.45, 0.56);
    } else if (x > -245 && (x < 0 ? Math.hypot(y, z) < 168 : r < hp * 0.98)) {
      // Subsonic heliosheath: slower, deflected tailward toward -X (~5.5 AU streaks)
      const speed = 10;
      const tailPush = 15;
      const yz = Math.hypot(y, z) || 1;
      const vx = dx * speed - tailPush;
      const vy = dy * speed + (y / yz) * 3.5;
      const vz = dz * speed + (z / yz) * 3.5;
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;
      writeStreak(i, x, y, z, vx, vy, vz, 0.28, 0.35, 0.80, 0.96, 0.52);
    } else {
      respawnSolarWind(i, false);
      continue;
    }
    pPositions[i * 3] = x;
    pPositions[i * 3 + 1] = y;
    pPositions[i * 3 + 2] = z;
  }

  // 2) Interstellar plasma (LISM) streaming from +X and deflecting around the heliopause
  for (let i = SW_COUNT; i < SW_COUNT + LISM_COUNT; i++) {
    let x = pPositions[i * 3];
    let y = pPositions[i * 3 + 1];
    let z = pPositions[i * 3 + 2];
    const r = Math.hypot(x, y, z) || 1;
    const dx = x / r;
    const dy = y / r;
    const dz = z / r;
    const yz = Math.hypot(y, z) || 1;
    const minShell = x >= 0 ? hpRadius(dx, dy, dz) : hpRadius(0, y / yz, z / yz) + Math.min(35, -x * 0.14);
    const distMetric = x >= 0 ? r : yz;

    if (distMetric < minShell + 4) {
      const push = (minShell + 6 - distMetric) * 0.35;
      if (x >= 0) {
        x += dx * push;
        y += dy * push;
        z += dz * push;
      } else {
        y += (y / yz) * push;
        z += (z / yz) * push;
      }
    }

    const prox = Math.exp(-Math.max(0, distMetric - minShell) / 45);
    const deflect = x > -60 ? prox * 17 : prox * 5;
    const vx = -(24 - prox * 7);
    const vy = (y / yz) * deflect;
    const vz = (z / yz) * deflect;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    if (x < -270) {
      respawnLism(i, false);
    } else {
      pPositions[i * 3] = x;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = z;
      writeStreak(i, x, y, z, vx, vy, vz, 0.54, 0.42, 0.62, 0.98, 0.48);
    }
  }

  // 3) Galactic cosmic rays (much denser outside the heliopause than inside)
  for (let i = SW_COUNT + LISM_COUNT; i < TOTAL_PARTICLES; i++) {
    const vx = pDir[i * 3] * 48;
    const vy = pDir[i * 3 + 1] * 48;
    const vz = pDir[i * 3 + 2] * 48;
    const x = pPositions[i * 3] + vx * dt;
    const y = pPositions[i * 3 + 1] + vy * dt;
    const z = pPositions[i * 3 + 2] + vz * dt;
    const r = Math.hypot(x, y, z) || 1;
    const hp = hpRadius(x / r, y / r, z / r);
    const inside = x > -200 ? r < hp * 0.94 : Math.hypot(y, z) < 155;
    if (r > 290 || (inside && pAge[i] > 0.16)) {
      respawnGcr(i, false);
    } else {
      pPositions[i * 3] = x;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = z;
      const alpha = inside ? 0.28 : 0.58;
      writeStreak(i, x, y, z, vx, vy, vz, 0.15, 0.76, 0.68, 1.0, alpha);
    }
  }
  flowGeo.attributes.position.needsUpdate = true;
  flowGeo.attributes.aColor.needsUpdate = true;
}

// ---------- Projected 3D Labels Overlay ----------
const labelSpecs = [
  { text: 'Ecliptic (5.2°)', pos: eclToScene(25, 0, 48), cls: 'hp-label--ecl' },
  { text: 'Termination shock', pos: new THREE.Vector3(56, 72, 0), cls: 'hp-label--ts' },
  { text: 'Heliopause', pos: new THREE.Vector3(62, 114, 0), cls: 'hp-label--hp' },
  { text: 'Voyager 1 (+34.9° N)', pos: PROBE_PATHS.v1.dir.clone().multiplyScalar(134), cls: 'hp-label--v1' },
  { text: 'Voyager 2 (−32.2° S)', pos: PROBE_PATHS.v2.dir.clone().multiplyScalar(126), cls: 'hp-label--v2' },
  { text: 'Bow wave · LISM inflow', pos: new THREE.Vector3(162, -26, 0), cls: 'hp-label--lism' },
  { text: 'Heliotail', pos: new THREE.Vector3(-165, 58, 0), cls: 'hp-label--hp' },
];

const labelEls = labelSpecs.map((spec) => {
  const el = document.createElement('span');
  el.className = `hp-label ${spec.cls}`;
  el.textContent = spec.text;
  labelsRoot?.appendChild(el);
  return { ...spec, el };
});

const hudHeaderEl = deck?.querySelector('header');
const hudTelEl = deck?.querySelector('.hp-telemetry');
const hudCtrlEl = deck?.querySelector('.deep-controls');

function rectsOverlap(a, b, pad = 6) {
  return !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
}

const projVec = new THREE.Vector3();
function updateLabels() {
  if (!labelsRoot) return;
  const labelsRect = labelsRoot.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  const w = canvasRect.width;
  const h = canvasRect.height;
  if (!w || !h) return;
  const ox = canvasRect.left - labelsRect.left;
  const oy = canvasRect.top - labelsRect.top;

  // Measure HUD panels relative to canvasRect so labels never collide with controls or telemetry
  const blocked = [];
  for (const el of [hudHeaderEl, hudTelEl, hudCtrlEl]) {
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      blocked.push({
        left: r.left - canvasRect.left,
        top: r.top - canvasRect.top,
        right: r.right - canvasRect.left,
        bottom: r.bottom - canvasRect.top,
      });
    }
  }

  for (const item of labelEls) {
    projVec.copy(item.pos).project(camera);
    const visible = projVec.z >= -1 && projVec.z <= 1;
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    const lw = item.el.offsetWidth || 110;
    const lh = item.el.offsetHeight || 22;
    const box = {
      left: sx - lw * 0.5,
      right: sx + lw * 0.5,
      top: sy - lh * 0.5,
      bottom: sy + lh * 0.5,
    };
    const inBounds = box.left >= 10 && box.right <= w - 10 && box.top >= 10 && box.bottom <= h - 10;
    const hitsBlocked = blocked.some((b) => rectsOverlap(box, b, 6));
    if (!visible || !inBounds || hitsBlocked) {
      item.el.style.opacity = '0';
    } else {
      item.el.style.opacity = '1';
      item.el.style.transform = `translate(${(sx + ox).toFixed(1)}px, ${(sy + oy).toFixed(1)}px) translate(-50%, -50%)`;
      blocked.push(box);
    }
  }
}

// ---------- Simulation Loop & Controls ----------
let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let cutaway = false;
let showFlow = true;
let simTime = 4.2;
let lastFrame = 0;

function syncCutawayVisuals() {
  sharedShellUniforms.uCutaway.value = cutaway ? 1.0 : 0.0;
  for (const line of scene.children) {
    if (line.userData?.cutawayClip) line.visible = !cutaway;
  }
  for (const line of cutawayHighlightLines) {
    line.material.opacity = cutaway ? 0.65 : 0.27;
  }
  for (const line of ismfFrontLines) {
    line.material.opacity = cutaway ? 0.14 : 0.24;
  }
  if (cutawayBtn) cutawayBtn.setAttribute('aria-pressed', String(cutaway));
}

function updateReadout() {
  const d = Number(slider.value);
  const pathKey = probePathSelect?.value || 'nose';
  const info = telemetryFor(d, pathKey);
  output.value = `${d} AU · ${info.region}`;
  slider.setAttribute('aria-valuetext', output.value);
  if (motionBtn) motionBtn.textContent = running ? 'Pause motion' : 'Resume motion';

  if (telRegion) {
    telRegion.textContent = info.region;
    telRegion.dataset.state = info.region === 'Solar wind' ? 'sw' : info.region === 'Heliosheath' ? 'hs' : 'lism';
  }
  if (telSpeed) telSpeed.textContent = info.speed;
  if (telDensity) telDensity.textContent = info.density;
  if (telGcr) telGcr.textContent = info.gcr;
  if (telBearing) telBearing.textContent = `${PROBE_PATHS[pathKey].shortLat} · TS ${info.ts} / HP ${info.hp} AU`;
}

function render() {
  syncSize();
  sharedShellUniforms.uTime.value = simTime;
  const traveling = !referenceFrame || referenceFrame.value === 'travel';
  updatePlanetsAndTrails(simTime * 1.1, traveling);
  updateProbe(Number(slider.value), probePathSelect?.value || 'nose');
  renderer.render(scene, camera);
  updateLabels();
}

function setPreset(name) {
  const preset = CAM_PRESETS[name];
  if (!preset) return;
  activePreset = name;
  for (const btn of presetButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.cam === name));
  }
  if (running) {
    camTween = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: preset.pos.clone(),
      endTarget: preset.target.clone(),
      t: 0,
    };
  } else {
    camTween = null;
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    controls.update();
    render();
  }
}

slider.addEventListener('input', () => {
  updateReadout();
  render();
});

probePathSelect?.addEventListener('change', () => {
  const max = PROBE_PATHS[probePathSelect.value]?.maxAu || 150;
  slider.max = String(max);
  if (Number(slider.value) > max) slider.value = String(max);
  updateReadout();
  render();
});

referenceFrame?.addEventListener('change', render);

motionBtn?.addEventListener('click', () => {
  running = !running;
  updateReadout();
  render();
});

cutawayBtn?.addEventListener('click', () => {
  cutaway = !cutaway;
  syncCutawayVisuals();
  render();
});

flowBtn?.addEventListener('click', () => {
  showFlow = !showFlow;
  flowLines.visible = showFlow;
  flowBtn.setAttribute('aria-pressed', String(showFlow));
  render();
});

for (const btn of presetButtons) {
  btn.addEventListener('click', () => setPreset(btn.dataset.cam));
}

controls.addEventListener('start', () => {
  camTween = null;
  deck?.classList.add('is-orbiting');
  for (const btn of presetButtons) btn.setAttribute('aria-pressed', 'false');
});
controls.addEventListener('end', () => {
  deck?.classList.remove('is-orbiting');
});
controls.addEventListener('change', () => {
  if (!running) render();
});

new ResizeObserver(render).observe(canvas.parentElement);

// Seed initial streak velocities and colors cleanly before the first static frame
stepParticles(0.016);
syncCutawayVisuals();
updateReadout();
setPreset(activePreset);
render();

const raf = window.SimKit ? window.SimKit.raf(canvas) : requestAnimationFrame.bind(window);
function frame(now) {
  const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
  lastFrame = now;
  let dirty = false;

  if (camTween) {
    camTween.t = Math.min(1, camTween.t + dt * 2.4);
    const e = 1 - Math.pow(1 - camTween.t, 3);
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, e);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, e);
    if (camTween.t >= 1) camTween = null;
    dirty = true;
  }

  if (controls.update()) dirty = true;

  if (running) {
    simTime += dt;
    stepParticles(dt);
    dirty = true;
  }

  if (dirty) render();
  raf(frame);
}
raf(frame);
