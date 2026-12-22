/* 3D Optics Lab for lessons/design/seeing-light-lab.html.
 * Powered by the repository's pinned Three.js bundle (assets/vendor/three-bundle.min.js)
 * and shared scene helper (assets/js/sim-kit-three.mjs).
 *
 * Four interactive photorealistic 3D experiments on a precision optical bench:
 *   1. path  — Light Path (source -> bounce -> eye, dark closet, old eye-beam myth)
 *   2. eye   — Eye Optics (cutaway cornea/iris/lens/retina, inverted image, myopia/hyperopia + glasses)
 *   3. prism — Prism & Mirrors (Snell's law, Cauchy dispersion rainbow, TIR, mirror, lenses)
 *   4. color — Color & Rods/Cones (3D shelf, Purkinje shift HDR shader, photon noise, Sobel edge view)
 */
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const BEAM_Y = 1.45;
const TABLE_TOP = 0;

// Shared luminance levels (cd/m²) matching the lesson's pupil and scene sims.
  const LEVELS = [
  { name: 'Starlight', icon: '✨', L: 0.001, gain: 0.16, blur: 1.9, grain: 0.072 },
  { name: 'Full moon', icon: '🌕', L: 0.03, gain: 0.30, blur: 1.1, grain: 0.036 },
  { name: 'Candle-lit room', icon: '🕯️', L: 2, gain: 0.56, blur: 0.32, grain: 0.01 },
  { name: 'Classroom', icon: '🏫', L: 100, gain: 0.84, blur: 0, grain: 0 },
  { name: 'Cloudy day', icon: '☁️', L: 2000, gain: 0.98, blur: 0, grain: 0 },
  { name: 'Sunshine', icon: '☀️', L: 20000, gain: 1.16, blur: 0, grain: 0 }
];

const LIGHT_COLORS = {
  white: { label: 'White', hex: 0xfff8ee, css: '#fff8ee' },
  red:   { label: 'Red',   hex: 0xff3b30, css: '#ff3b30' },
  green: { label: 'Green', hex: 0x34c759, css: '#34c759' },
  blue:  { label: 'Blue',  hex: 0x2563eb, css: '#2563eb' }
};

// Moon & Spencer (1944): D = 4.9 - 3 * tanh(0.4 * log10(pi * L)) mm
function pupilMm(L) {
  return 4.9 - 3 * Math.tanh(0.4 * Math.log10(Math.PI * Math.max(L, 1e-4)));
}

// Smooth spectral wavelength (nm) -> RGB [0..1]
function wavelengthToRgb(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / (440 - 380); g = 0; b = 1; }
  else if (nm >= 440 && nm < 490) { r = 0; g = (nm - 440) / (490 - 440); b = 1; }
  else if (nm >= 490 && nm < 510) { r = 0; g = 1; b = -(nm - 510) / (510 - 490); }
  else if (nm >= 510 && nm < 580) { r = (nm - 510) / (580 - 510); g = 1; b = 0; }
  else if (nm >= 580 && nm < 645) { r = 1; g = -(nm - 645) / (645 - 580); b = 0; }
  else if (nm >= 645 && nm <= 780) { r = 1; g = 0; b = 0; }
  let factor = 1;
  if (nm >= 380 && nm < 420) factor = 0.35 + 0.65 * (nm - 380) / 40;
  else if (nm > 700 && nm <= 780) factor = 0.35 + 0.65 * (780 - nm) / 80;
  return [r * factor, g * factor, b * factor];
}

function wavelengthToHex(nm) {
  const [r, g, b] = wavelengthToRgb(nm);
  return ((Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255));
}

// Cauchy-style dispersion anchored at d-line 587.6 nm.
function dispersionIndex(nBase, nm) {
  const um = nm / 1000;
  const B = 0.032 * Math.max(0, nBase - 1);
  return Math.max(1.0, nBase + B * (1 / (um * um) - 1 / (0.5876 * 0.5876)));
}

/* ---------- 2D optical ray math in XZ plane (y = BEAM_Y) ---------- */
function v2Add(a, b) { return { x: a.x + b.x, z: a.z + b.z }; }
function v2Sub(a, b) { return { x: a.x - b.x, z: a.z - b.z }; }
function v2Dot(a, b) { return a.x * b.x + a.z * b.z; }
function v2Scale(a, s) { return { x: a.x * s, z: a.z * s }; }
function v2Norm(a) {
  const l = Math.hypot(a.x, a.z) || 1;
  return { x: a.x / l, z: a.z / l };
}

function intersectRaySeg(orig, dir, a, b) {
  const v = v2Sub(b, a);
  const denom = dir.x * v.z - dir.z * v.x;
  if (Math.abs(denom) < 1e-7) return null;
  const w = v2Sub(a, orig);
  const t = (w.x * v.z - w.z * v.x) / denom;
  const u = (w.x * dir.z - w.z * dir.x) / denom;
  if (t > 1e-3 && u >= 0 && u <= 1) {
    let n = v2Norm({ x: -v.z, z: v.x });
    if (v2Dot(n, dir) > 0) n = v2Scale(n, -1);
    return { t, point: v2Add(orig, v2Scale(dir, t)), normal: n };
  }
  return null;
}

function reflectDir(dir, normal) {
  const d = v2Dot(dir, normal);
  return v2Norm({ x: dir.x - 2 * d * normal.x, z: dir.z - 2 * d * normal.z });
}

function refractDir(dir, normal, n1, n2) {
  const eta = n1 / n2;
  const cosI = Math.min(1, Math.max(-1, -v2Dot(normal, dir)));
  const sinT2 = eta * eta * (1 - cosI * cosI);
  if (sinT2 > 1) return { dir: reflectDir(dir, normal), tir: true, cosI, cosT: 0 };
  const cosT = Math.sqrt(1 - sinT2);
  const d = v2Norm({
    x: eta * dir.x + (eta * cosI - cosT) * normal.x,
    z: eta * dir.z + (eta * cosI - cosT) * normal.z
  });
  return { dir: d, tir: false, cosI, cosT };
}

function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    if (((zi > p.z) !== (zj > p.z)) && (p.x < (xj - xi) * (p.z - zi) / (zj - zi + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

/* ---------- Deterministic PRNG & value noise ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, opts = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  if (opts.anisotropy) tex.anisotropy = opts.anisotropy;
  return tex;
}

/* ---------- Procedural Studio HDR Environment (PMREM) ---------- */
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x162033);

  // Soft enclosing studio dome with subtle warm-cool gradient
  const domeGeo = new THREE.SphereGeometry(28, 32, 20);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {},
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 floorCol = vec3(0.06, 0.08, 0.12);
        vec3 horizonCol = vec3(0.20, 0.27, 0.38);
        vec3 zenithCol = vec3(0.11, 0.16, 0.26);
        vec3 col = y >= 0.0
          ? mix(horizonCol, zenithCol, pow(y, 0.6))
          : mix(horizonCol, floorCol, pow(-y, 0.45));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addPanel = (pos, size, colorHex, intensity, lookAt = [0, 0, 0]) => {
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // Classic photography studio softbox rig for crisp metal, glass, cornea & ceramic reflections
  addPanel([8, 10, 9], [11, 7], 0xfff5e4, 4.4);       // Warm main key softbox
  addPanel([-11, 7, 5], [9, 6], 0xcfe8ff, 2.5);       // Cool fill softbox
  addPanel([0, 14, -1], [16, 5], 0xf8fbff, 3.6);      // Overhead laboratory strip fixture
  addPanel([-8, 6, -12], [12, 4.5], 0x7dd3fc, 3.8);   // Crisp cyan back rim strip
  addPanel([10, 4, -10], [8, 4], 0xffe4b5, 2.2);      // Subtle warm edge accent
  addPanel([0, 2.5, 13], [14, 2.8], 0xe2e8f0, 1.8);   // Front catchlight strip (cornea & prism glint)
  addPanel([0, -9, 0], [22, 22], 0x243044, 0.7);      // Neutral dark bench bounce card

  const envRT = pmrem.fromScene(envScene, 0.035);
  envScene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  pmrem.dispose();
  return envRT;
}

/* ---------- Studio Cyclorama Backdrop Sphere ---------- */
function createBackdropDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x0b1220) },
      uMid: { value: new THREE.Color(0x16243d) },
      uBot: { value: new THREE.Color(0x070b14) },
      uGlowColor: { value: new THREE.Color(0x38bdf8) },
      uGlowStrength: { value: 0.16 },
      uGlowDir: { value: new THREE.Vector3(-0.2, 0.25, -0.9).normalize() }
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      uniform vec3 uGlowColor;
      uniform float uGlowStrength;
      uniform vec3 uGlowDir;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col = h >= 0.0
          ? mix(uMid, uTop, smoothstep(0.0, 0.65, h))
          : mix(uMid, uBot, smoothstep(0.0, 0.55, -h));
        float g = max(0.0, dot(normalize(vDir), uGlowDir));
        col += uGlowColor * pow(g, 4.0) * uGlowStrength;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(56, 32, 20), mat);
  mesh.renderOrder = -10;
  return { mesh, uniforms: mat.uniforms };
}

/* ---------- Procedural PBR Texture Suite ---------- */
function makeBenchTextures(anisotropy) {
  const S = 512;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const roughC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const r = roughC.getContext('2d');
  const rand = mulberry32(101);

  // Matte black-slate anodized aluminum breadboard base
  c.fillStyle = '#202631';
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  r.fillStyle = '#8c8c8c'; // ~0.55 roughness
  r.fillRect(0, 0, S, S);

  // Fine horizontal brushed grain streaks
  for (let i = 0; i < 650; i++) {
    const y = rand() * S;
    const x = rand() * S;
    const len = 40 + rand() * 200;
    const tone = rand() > 0.5 ? 255 : 0;
    c.strokeStyle = `rgba(${tone},${tone},${tone},${(0.015 + rand() * 0.025).toFixed(3)})`;
    c.lineWidth = 0.8 + rand() * 0.9;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();

    b.strokeStyle = `rgba(${tone},${tone},${tone},0.06)`;
    b.beginPath(); b.moveTo(x, y); b.lineTo(x + len, y); b.stroke();

    const rv = rand() > 0.5 ? 160 : 110;
    r.strokeStyle = `rgba(${rv},${rv},${rv},0.22)`;
    r.beginPath(); r.moveTo(x, y); r.lineTo(x + len, y); r.stroke();
  }

  // Subtle etched optical grid lines
  c.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  c.lineWidth = 1;
  for (let i = 0; i <= S; i += 32) {
    c.beginPath(); c.moveTo(i, 0); c.lineTo(i, S); c.stroke();
    c.beginPath(); c.moveTo(0, i); c.lineTo(S, i); c.stroke();
  }

  // Countersunk stainless steel M6 threaded mounting holes
  for (let y = 16; y < S; y += 32) {
    for (let x = 16; x < S; x += 32) {
      // Chamfered steel rim highlight
      const gRim = c.createLinearGradient(x - 5, y - 5, x + 5, y + 5);
      gRim.addColorStop(0, '#94a3b8');
      gRim.addColorStop(0.5, '#475569');
      gRim.addColorStop(1, '#1e293b');
      c.fillStyle = gRim;
      c.beginPath(); c.arc(x, y, 4.4, 0, Math.PI * 2); c.fill();

      // Inner dark threaded hole
      c.fillStyle = '#070a10';
      c.beginPath(); c.arc(x, y, 3.0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(71, 85, 105, 0.35)';
      c.lineWidth = 0.7;
      c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.stroke();

      // Bump: raised bevel ring, deeply recessed hole
      b.fillStyle = '#a8a8a8';
      b.beginPath(); b.arc(x, y, 4.6, 0, Math.PI * 2); b.fill();
      b.fillStyle = '#181818';
      b.beginPath(); b.arc(x, y, 3.2, 0, Math.PI * 2); b.fill();

      // Roughness: shiny chamfer, matte deep hole
      r.fillStyle = '#404040';
      r.beginPath(); r.arc(x, y, 4.6, 0, Math.PI * 2); r.fill();
      r.fillStyle = '#e8e8e8';
      r.beginPath(); r.arc(x, y, 3.0, 0, Math.PI * 2); r.fill();
    }
  }

  return {
    map: finalizeTex(colC, { repeat: [4.2, 2.2], anisotropy }),
    bumpMap: finalizeTex(bumpC, { srgb: false, repeat: [4.2, 2.2], anisotropy }),
    roughnessMap: finalizeTex(roughC, { srgb: false, repeat: [4.2, 2.2], anisotropy })
  };
}

function makeBrushedMetalTextures(baseHex, anisotropy) {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(202);
  c.fillStyle = baseHex;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const y = rand() * S;
    const tone = rand() > 0.5 ? 255 : 0;
    c.strokeStyle = `rgba(${tone},${tone},${tone},${(0.03 + rand() * 0.05).toFixed(3)})`;
    c.lineWidth = 0.6 + rand() * 1.1;
    c.beginPath(); c.moveTo(0, y); c.lineTo(S, y + (rand() - 0.5) * 1.5); c.stroke();
    b.strokeStyle = `rgba(${tone},${tone},${tone},0.16)`;
    b.beginPath(); b.moveTo(0, y); b.lineTo(S, y); b.stroke();
  }
  return {
    map: finalizeTex(colC, { repeat: [1, 1], anisotropy }),
    bumpMap: finalizeTex(bumpC, { srgb: false, repeat: [1, 1], anisotropy })
  };
}

function makeAnodizedBump() {
  const S = 256;
  const bumpC = makeCanvas(S, S);
  const b = bumpC.getContext('2d');
  const rand = mulberry32(303);
  const img = b.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 112 + Math.floor(rand() * 34);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  b.putImageData(img, 0, 0);
  return finalizeTex(bumpC, { srgb: false, repeat: [2, 2] });
}

function makeProtractorTexture(anisotropy) {
  const S = 1024;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2, R = 480;

  // Satin laser-etched glass disc backing
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, R);
  bg.addColorStop(0, 'rgba(30, 41, 59, 0.30)');
  bg.addColorStop(0.75, 'rgba(15, 23, 42, 0.56)');
  bg.addColorStop(0.97, 'rgba(30, 41, 59, 0.72)');
  bg.addColorStop(1, 'rgba(148, 163, 184, 0.45)');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.58)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.48, 0, Math.PI * 2); ctx.stroke();

  // Crisp 1-degree, 5-degree, 10-degree and 30-degree ticks
  for (let deg = 0; deg < 360; deg++) {
    const a = (deg * Math.PI) / 180;
    const major = deg % 30 === 0;
    const mid = deg % 10 === 0;
    const five = deg % 5 === 0;
    const r0 = major ? R - 42 : mid ? R - 28 : five ? R - 20 : R - 11;
    ctx.strokeStyle = major
      ? 'rgba(241, 245, 249, 0.94)'
      : mid
        ? 'rgba(203, 213, 225, 0.68)'
        : five
          ? 'rgba(148, 163, 184, 0.45)'
          : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = major ? 3.5 : mid ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a));
    ctx.lineTo(cx + (R - 4) * Math.cos(a), cy + (R - 4) * Math.sin(a));
    ctx.stroke();

    if (major && deg % 90 !== 0) {
      const label = deg <= 180 ? (deg <= 90 ? deg : 180 - deg) : (deg <= 270 ? deg - 180 : 360 - deg);
      ctx.fillStyle = 'rgba(241, 245, 249, 0.90)';
      ctx.font = '700 30px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${label}°`, cx + (R - 74) * Math.cos(a), cy + (R - 74) * Math.sin(a));
    }
  }

  // Optical axis crosshairs
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - R + 16, cy); ctx.lineTo(cx + R - 16, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - R + 16); ctx.lineTo(cx, cy + R - 16); ctx.stroke();
  ctx.setLineDash([]);

  // 0° / 90° crisp tags
  ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('0°', cx + R - 68, cy - 22);
  ctx.fillText('90°', cx + 30, cy - R + 68);

  return finalizeTex(c, { anisotropy });
}

function makeWoodTextures(anisotropy) {
  const W = 1024, H = 512;
  const colC = makeCanvas(W, H);
  const bumpC = makeCanvas(W, H);
  const roughC = makeCanvas(W, H);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const r = roughC.getContext('2d');
  const rand = mulberry32(404);

  // Rich warm walnut base
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#8d5e39');
  bg.addColorStop(0.5, '#764c2c');
  bg.addColorStop(1, '#5f3b21');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);
  r.fillStyle = '#999999';
  r.fillRect(0, 0, W, H);

  // Multi-frequency flowing wood grain lines
  for (let i = 0; i < 180; i++) {
    const y0 = (i / 180) * H;
    const freq = 0.004 + rand() * 0.009;
    const amp = 3 + rand() * 14;
    const phase = rand() * Math.PI * 2;
    const dark = rand() > 0.35;
    c.strokeStyle = dark
      ? `rgba(42, 23, 10, ${(0.08 + rand() * 0.22).toFixed(3)})`
      : `rgba(176, 126, 80, ${(0.06 + rand() * 0.14).toFixed(3)})`;
    c.lineWidth = 1.0 + rand() * 3.2;
    b.strokeStyle = dark ? 'rgba(60, 60, 60, 0.28)' : 'rgba(170, 170, 170, 0.18)';
    b.lineWidth = c.lineWidth;
    r.strokeStyle = dark ? 'rgba(195, 195, 195, 0.25)' : 'rgba(120, 120, 120, 0.2)';
    r.lineWidth = c.lineWidth;

    c.beginPath(); b.beginPath(); r.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const yy = y0 + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 2.1 - phase) * (amp * 0.3);
      if (x === 0) { c.moveTo(x, yy); b.moveTo(x, yy); r.moveTo(x, yy); }
      else { c.lineTo(x, yy); b.lineTo(x, yy); r.lineTo(x, yy); }
    }
    c.stroke(); b.stroke(); r.stroke();
  }

  // Subtle wood knots
  for (let k = 0; k < 2; k++) {
    const kx = 180 + rand() * (W - 360);
    const ky = 90 + rand() * (H - 180);
    for (let rr = 6; rr < 44; rr += 6) {
      c.strokeStyle = `rgba(38, 20, 8, ${(0.22 - rr * 0.004).toFixed(3)})`;
      c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(kx, ky, rr * 1.9, rr * 0.65, (rand() - 0.5) * 0.15, 0, Math.PI * 2); c.stroke();
    }
  }

  // Fine horizontal pore flecks
  for (let i = 0; i < 900; i++) {
    const px = rand() * W, py = rand() * H, len = 6 + rand() * 18;
    c.fillStyle = 'rgba(35, 18, 8, 0.12)';
    c.fillRect(px, py, len, 1);
    b.fillStyle = 'rgba(40, 40, 40, 0.25)';
    b.fillRect(px, py, len, 1);
  }

  // Soft seamless wood grain (repeat: [1, 1] -> zero tile seam across the shelf!)
  return {
    map: finalizeTex(colC, { anisotropy }),
    bumpMap: finalizeTex(bumpC, { srgb: false, anisotropy }),
    roughnessMap: finalizeTex(roughC, { srgb: false, anisotropy })
  };
}

function makePlasterTextures(baseHex, seed = 505) {
  const S = 512;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(seed);
  c.fillStyle = baseHex;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  // Tile-seamless paint roller mottling (wrapped across 9 periodic offsets)
  for (let i = 0; i < 240; i++) {
    const x0 = rand() * S, y0 = rand() * S, rad = 22 + rand() * 56;
    const bright = rand() > 0.5;
    for (let ox = -S; ox <= S; ox += S) {
      for (let oy = -S; oy <= S; oy += S) {
        const x = x0 + ox, y = y0 + oy;
        if (x + rad < 0 || x - rad > S || y + rad < 0 || y - rad > S) continue;
        const g = c.createRadialGradient(x, y, 2, x, y, rad);
        g.addColorStop(0, bright ? 'rgba(255,250,240,0.024)' : 'rgba(28,24,20,0.026)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();

        const gb = b.createRadialGradient(x, y, 2, x, y, rad * 0.65);
        gb.addColorStop(0, bright ? 'rgba(182,182,182,0.09)' : 'rgba(78,78,78,0.09)');
        gb.addColorStop(1, 'rgba(128,128,128,0)');
        b.fillStyle = gb;
        b.beginPath(); b.arc(x, y, rad * 0.65, 0, Math.PI * 2); b.fill();
      }
    }
  }
  // Fine plaster stipple
  for (let i = 0; i < 2200; i++) {
    const x = rand() * S, y = rand() * S;
    b.fillStyle = rand() > 0.5 ? 'rgba(195,195,195,0.12)' : 'rgba(65,65,65,0.12)';
    b.fillRect(x, y, 2, 2);
  }
  return {
    map: finalizeTex(colC, { repeat: [2, 1] }),
    bumpMap: finalizeTex(bumpC, { srgb: false, repeat: [2, 1] })
  };
}

function makeMatteBallBump() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(606);
  c.fillStyle = '#cf2a2a';
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  // Subtle velvety painted rubber micro-grain
  for (let i = 0; i < 3200; i++) {
    const x = rand() * S, y = rand() * S, rr = 1 + rand() * 2.2;
    const tone = rand() > 0.5;
    c.fillStyle = tone ? 'rgba(255,170,160,0.03)' : 'rgba(110,12,12,0.04)';
    c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fill();
    b.fillStyle = tone ? 'rgba(165,165,165,0.2)' : 'rgba(95,95,95,0.2)';
    b.beginPath(); b.arc(x, y, rr, 0, Math.PI * 2); b.fill();
  }
  return {
    map: finalizeTex(colC, { repeat: [3, 2] }),
    bumpMap: finalizeTex(bumpC, { srgb: false, repeat: [3, 2] })
  };
}

function makeMoonTextures(anisotropy) {
  const W = 1024, H = 512;
  const colC = makeCanvas(W, H);
  const bumpC = makeCanvas(W, H);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(4242);

  c.fillStyle = '#9aa0a8';
  c.fillRect(0, 0, W, H);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);

  // Dark basaltic maria regions
  for (let i = 0; i < 34; i++) {
    const x = rand() * W, y = 70 + rand() * (H - 140), r = 36 + rand() * 120;
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(68, 72, 80, 0.55)');
    g.addColorStop(0.65, 'rgba(78, 82, 90, 0.28)');
    g.addColorStop(1, 'rgba(150, 154, 160, 0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }

  // Fine dusty highlands variation
  for (let i = 0; i < 520; i++) {
    const x = rand() * W, y = rand() * H, r = 6 + rand() * 26;
    const bright = rand() > 0.45;
    c.fillStyle = bright ? 'rgba(205, 210, 218, 0.08)' : 'rgba(64, 68, 76, 0.09)';
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    b.fillStyle = bright ? 'rgba(150, 150, 150, 0.12)' : 'rgba(95, 95, 95, 0.12)';
    b.beginPath(); b.arc(x, y, r, 0, Math.PI * 2); b.fill();
  }

  // Multi-scale impact craters with bright rims, dark floors & subtle ejecta rays
  for (let i = 0; i < 240; i++) {
    const x = rand() * W, y = 20 + rand() * (H - 40);
    const big = i < 18;
    const r = big ? 18 + rand() * 34 : 2 + rand() * 13;

    if (big && rand() > 0.55) {
      // Bright ejecta rays
      for (let ray = 0; ray < 10; ray++) {
        const a = rand() * Math.PI * 2;
        const len = r * (2.2 + rand() * 2.5);
        const rg = c.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
        rg.addColorStop(0, 'rgba(225, 228, 234, 0.16)');
        rg.addColorStop(1, 'rgba(225, 228, 234, 0)');
        c.strokeStyle = rg;
        c.lineWidth = 2 + rand() * 4;
        c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
      }
    }

  // Crater floor (softer natural lunar regolith shading)
    const gf = c.createRadialGradient(x, y, 0, x, y, r);
    gf.addColorStop(0, 'rgba(92, 96, 104, 0.28)');
    gf.addColorStop(0.76, 'rgba(76, 80, 88, 0.34)');
    gf.addColorStop(0.92, 'rgba(214, 218, 224, 0.32)');
    gf.addColorStop(1, 'rgba(154, 160, 168, 0)');
    c.fillStyle = gf;
    c.beginPath(); c.arc(x, y, r * 1.15, 0, Math.PI * 2); c.fill();

    // Raised rim + depressed bowl in bump map
    const gb = b.createRadialGradient(x, y, 0, x, y, r * 1.2);
    gb.addColorStop(0, 'rgba(42, 42, 42, 0.72)');
    gb.addColorStop(0.72, 'rgba(52, 52, 52, 0.65)');
    gb.addColorStop(0.88, 'rgba(232, 232, 232, 0.72)');
    gb.addColorStop(1, 'rgba(128, 128, 128, 0)');
    b.fillStyle = gb;
    b.beginPath(); b.arc(x, y, r * 1.2, 0, Math.PI * 2); b.fill();
  }

  return {
    map: finalizeTex(colC, { anisotropy }),
    bumpMap: finalizeTex(bumpC, { srgb: false, anisotropy })
  };
}

function makeIrisTextures() {
  const S = 512;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const cx = S / 2, cy = S / 2;
  const rand = mulberry32(707);

  // Base multi-stop radial hazel-blue gradient
  const g = c.createRadialGradient(cx, cy, 42, cx, cy, 250);
  g.addColorStop(0, '#4a351c');     // warm inner ring
  g.addColorStop(0.24, '#8b7a52');  // subtle golden collarette
  g.addColorStop(0.36, '#2b6cb0');  // rich steel blue stroma
  g.addColorStop(0.76, '#1e4273');  // deeper outer blue
  g.addColorStop(0.92, '#0f203b');  // dark limbal ring
  g.addColorStop(1, '#080e1a');
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);

  // Layered radial stromal fibers (collagen ridges)
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * Math.PI * 2 + (rand() - 0.5) * 0.015;
    const wave = (rand() - 0.5) * 0.06;
    const r0 = 56 + rand() * 34;
    const r1 = 195 + rand() * 48;
    const light = rand() > 0.38;
    c.strokeStyle = light
      ? `rgba(186, 224, 255, ${(0.08 + rand() * 0.24).toFixed(3)})`
      : `rgba(12, 24, 48, ${(0.12 + rand() * 0.28).toFixed(3)})`;
    c.lineWidth = 1.0 + rand() * 2.2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    c.quadraticCurveTo(
      cx + Math.cos(a + wave) * ((r0 + r1) * 0.5),
      cy + Math.sin(a + wave) * ((r0 + r1) * 0.5),
      cx + Math.cos(a + wave * 0.4) * r1,
      cy + Math.sin(a + wave * 0.4) * r1
    );
    c.stroke();

    b.strokeStyle = light ? 'rgba(220,220,220,0.28)' : 'rgba(40,40,40,0.3)';
    b.lineWidth = c.lineWidth;
    b.beginPath();
    b.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    b.lineTo(cx + Math.cos(a + wave * 0.4) * r1, cy + Math.sin(a + wave * 0.4) * r1);
    b.stroke();
  }

  // Amber inner collarette wisps
  for (let i = 0; i < 65; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 82 + rand() * 26;
    c.fillStyle = `rgba(217, 168, 86, ${(0.1 + rand() * 0.16).toFixed(3)})`;
    c.beginPath(); c.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 4 + rand() * 8, 0, Math.PI * 2); c.fill();
  }

  // Subtle dark iris crypts
  for (let i = 0; i < 28; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 120 + rand() * 68;
    c.fillStyle = 'rgba(10, 18, 36, 0.35)';
    c.beginPath(); c.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 9, 4, a, 0, Math.PI * 2); c.fill();
  }

  return {
    map: finalizeTex(colC),
    bumpMap: finalizeTex(bumpC, { srgb: false })
  };
}

function makeScleraTexture() {
  const W = 512, H = 256;
  const colC = makeCanvas(W, H);
  const c = colC.getContext('2d');
  const rand = mulberry32(808);

  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ebe3dc');
  g.addColorStop(0.5, '#f6f2ed');
  g.addColorStop(1, '#e7ded5');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  // Subtle warm tissue veins fading near cornea
  for (let i = 0; i < 26; i++) {
    let x = rand() * W;
    let y = 30 + rand() * (H - 60);
    c.strokeStyle = `rgba(180, 68, 72, ${(0.06 + rand() * 0.12).toFixed(3)})`;
    c.lineWidth = 0.6 + rand() * 1.1;
    c.beginPath();
    c.moveTo(x, y);
    for (let s = 0; s < 7; s++) {
      x += (rand() - 0.5) * 34;
      y += (rand() - 0.5) * 24;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  return finalizeTex(colC);
}

function makeAppleTexture() {
  const S = 512;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(909);

  // Vertical gradient: warm golden-yellow calyx base -> rich crimson -> deep ruby crown
  const bg = c.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, '#881014');
  bg.addColorStop(0.28, '#b8191d');
  bg.addColorStop(0.70, '#c82321');
  bg.addColorStop(0.92, '#b64a22');
  bg.addColorStop(1, '#845920');
  c.fillStyle = bg;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);

  // Organic vertical varietal stripes
  for (let i = 0; i < 120; i++) {
    const x = rand() * S;
    const w = 2 + rand() * 9;
    c.fillStyle = rand() > 0.4
      ? `rgba(220, 72, 42, ${(0.06 + rand() * 0.14).toFixed(3)})`
      : `rgba(92, 8, 12, ${(0.08 + rand() * 0.18).toFixed(3)})`;
    c.fillRect(x, 0, w, S);
  }

  // Subtle sunlit yellow-orange blush patch
  const blush = c.createRadialGradient(S * 0.62, S * 0.68, 12, S * 0.62, S * 0.68, 145);
  blush.addColorStop(0, 'rgba(244, 180, 62, 0.34)');
  blush.addColorStop(1, 'rgba(244, 180, 62, 0)');
  c.fillStyle = blush;
  c.fillRect(0, 0, S, S);

  // Subtle natural pale lenticel speckles
  for (let i = 0; i < 320; i++) {
    const x = rand() * S, y = 40 + rand() * (S - 80), rr = 0.45 + rand() * 0.75;
    c.fillStyle = `rgba(255, 228, 178, ${(0.09 + rand() * 0.14).toFixed(2)})`;
    c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fill();
    b.fillStyle = 'rgba(142, 142, 142, 0.18)';
    b.beginPath(); b.arc(x, y, rr, 0, Math.PI * 2); b.fill();
  }

  return {
    map: finalizeTex(colC),
    bumpMap: finalizeTex(bumpC, { srgb: false })
  };
}

function makeLeafTextures() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');

  const bg = c.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, '#449e32');
  bg.addColorStop(0.5, '#338324');
  bg.addColorStop(1, '#26681b');
  c.fillStyle = bg;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);

  // Central midrib vein
  c.strokeStyle = 'rgba(138, 204, 86, 0.65)';
  c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(0, S / 2); c.lineTo(S, S / 2); c.stroke();
  b.strokeStyle = 'rgba(220,220,220,0.85)';
  b.lineWidth = 5;
  b.beginPath(); b.moveTo(0, S / 2); b.lineTo(S, S / 2); b.stroke();

  // Curved lateral veins
  for (let i = 1; i < 9; i++) {
    const x = (i / 9) * S;
    [-1, 1].forEach((dir) => {
      c.strokeStyle = 'rgba(128, 194, 78, 0.38)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x, S / 2);
      c.quadraticCurveTo(x + 18, S / 2 + dir * 44, x + 36, S / 2 + dir * 108);
      c.stroke();

      b.strokeStyle = 'rgba(190,190,190,0.5)';
      b.lineWidth = 2;
      b.beginPath();
      b.moveTo(x, S / 2);
      b.quadraticCurveTo(x + 18, S / 2 + dir * 44, x + 36, S / 2 + dir * 108);
      b.stroke();
    });
  }

  return {
    map: finalizeTex(colC),
    bumpMap: finalizeTex(bumpC, { srgb: false })
  };
}

function makeCeramicTextures() {
  const S = 256;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(1111);

  const g = c.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#3570e4');
  g.addColorStop(0.12, '#2458c8');
  g.addColorStop(0.84, '#1b439e');
  g.addColorStop(1, '#143072');
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);

  // Faint potter's wheel horizontal throwing rings
  for (let y = 0; y < S; y += 6) {
    const shade = Math.sin(y * 0.22) * 0.5 + 0.5;
    b.strokeStyle = `rgba(${105 + Math.floor(shade * 46)},${105 + Math.floor(shade * 46)},${105 + Math.floor(shade * 46)},0.25)`;
    b.lineWidth = 2;
    b.beginPath(); b.moveTo(0, y); b.lineTo(S, y); b.stroke();
  }
  // Tiny organic stoneware glaze speckles
  for (let i = 0; i < 240; i++) {
    const x = rand() * S, y = rand() * S;
    c.fillStyle = rand() > 0.5 ? 'rgba(186, 214, 255, 0.10)' : 'rgba(10, 22, 60, 0.18)';
    c.beginPath(); c.arc(x, y, 0.7 + rand() * 1.4, 0, Math.PI * 2); c.fill();
  }
  return {
    map: finalizeTex(colC),
    bumpMap: finalizeTex(bumpC, { srgb: false })
  };
}

function makeOwlTextures() {
  // Luminance-matched to the warm-gray plaster wall (#9b9182) so camouflage stays scientifically accurate!
  const S = 256;
  const colC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const c = colC.getContext('2d');
  const b = bumpC.getContext('2d');
  const rand = mulberry32(1212);

  c.fillStyle = '#979186';
  c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);

  // Soft organic scalloped feather rows (tuned to blend gently with the wall for camouflage)
  for (let row = 0; row < 14; row++) {
    const y = (row / 14) * S;
    const offset = (row % 2) * 14;
    for (let x = -14; x < S + 28; x += 28) {
      const fx = x + offset;
      c.strokeStyle = `rgba(128, 121, 108, ${(0.16 + rand() * 0.10).toFixed(2)})`;
      c.lineWidth = 1.4;
      c.beginPath(); c.arc(fx, y, 14, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
      c.fillStyle = `rgba(160, 152, 138, ${(0.08 + rand() * 0.08).toFixed(2)})`;
      c.beginPath(); c.arc(fx, y, 12, 0.15 * Math.PI, 0.85 * Math.PI); c.fill();

      b.strokeStyle = 'rgba(100,100,100,0.28)';
      b.lineWidth = 1.6;
      b.beginPath(); b.arc(fx, y, 14, 0.1 * Math.PI, 0.9 * Math.PI); b.stroke();
      b.fillStyle = 'rgba(142,142,142,0.14)';
      b.beginPath(); b.arc(fx, y, 12, 0.15 * Math.PI, 0.85 * Math.PI); b.fill();
    }
  }
  return {
    map: finalizeTex(colC, { repeat: [1.5, 1.5] }),
    bumpMap: finalizeTex(bumpC, { srgb: false, repeat: [1.5, 1.5] })
  };
}

function makeContactShadowTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  g.addColorStop(0.42, 'rgba(0, 0, 0, 0.30)');
  g.addColorStop(0.75, 'rgba(0, 0, 0, 0.08)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return finalizeTex(c);
}

function makeGlowSpriteTexture() {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 255, 255, 0.72)');
  g.addColorStop(0.45, 'rgba(255, 255, 255, 0.20)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return finalizeTex(c);
}

function makeBenchRulerTexture(anisotropy) {
  const W = 1024, H = 64;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b222e';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.6)';
  for (let i = 0; i <= 100; i++) {
    const x = (i / 100) * W;
    const major = i % 10 === 0;
    const mid = i % 5 === 0;
    const h = major ? 28 : mid ? 18 : 10;
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    if (major && i > 0 && i < 100) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${i / 10}`, x, 48);
    }
  }
  return finalizeTex(c, { anisotropy });
}

/* ---------- Soft Fresnel Volumetric Light Cone Shader ---------- */
function createVolumetricConeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffdfa0) },
      uIntensity: { value: 0.22 },
      uTime: { value: 0 }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        // vUv.y: 1 near bulb tip, 0 at far cone opening
        float axial = smoothstep(0.0, 0.92, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float edge = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float fresnel = pow(edge, 1.85);
        float shimmer = 0.92 + 0.08 * sin(vUv.y * 12.0 - uTime * 0.8 + vUv.x * 6.283);
        float alpha = axial * fresnel * uIntensity * shimmer;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `
  });
}

/* ---------- Dual-layer Glowing Ray Pool + Caustic Flares + Photon Beads ---------- */
function createRayPool(parent, glowTex, maxRays = 64) {
  const group = new THREE.Group();
  parent.add(group);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  cylGeo.rotateX(Math.PI / 2); // align along +Z
  const beadGeo = new THREE.SphereGeometry(1, 10, 10);
  const UP_Z = new THREE.Vector3(0, 0, 1);
  const items = [];
  const tmpDir = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  function addFlare(pos, colorHex, size = 0.34, opacity = 0.55) {
    const sMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: colorHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(sMat);
    sp.position.copy(pos);
    sp.scale.set(size, size, 1);
    group.add(sp);
    items.push({ kind: 'sprite', mesh: sp });
    return sp;
  }

  function addSegment(a, b, colorHex, opts = {}) {
    const radius = opts.radius ?? 0.022;
    const opacity = opts.opacity ?? 0.94;
    const dashed = !!opts.dashed;
    const withBead = opts.bead !== false && !dashed;
    const speed = opts.speed ?? 1.2;
    const phase = opts.phase ?? Math.random();

    if (dashed) {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      const mat = new THREE.LineDashedMaterial({
        color: colorHex,
        dashSize: opts.dashSize ?? 0.14,
        gapSize: opts.gapSize ?? 0.12,
        transparent: true,
        opacity,
        depthWrite: false
      });
      const line = new THREE.Line(geo, mat);
      line.computeLineDistances();
      group.add(line);
      items.push({ kind: 'line', mesh: line });
      return line;
    }

    tmpDir.subVectors(b, a);
    const len = tmpDir.length();
    if (len < 1e-4) return null;
    tmpMid.addVectors(a, b).multiplyScalar(0.5);
    tmpQuat.setFromUnitVectors(UP_Z, tmpDir.clone().normalize());

    // Soft outer volumetric glow halo
    const haloMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity * 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Mesh(cylGeo, haloMat);
    halo.position.copy(tmpMid);
    halo.quaternion.copy(tmpQuat);
    halo.scale.set(radius * 2.55, radius * 2.55, len);
    group.add(halo);

    // Bright inner beam core (preserve vivid spectral hue when requested!)
    const coreMix = opts.coreMix ?? 0.30;
    const coreColor = new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), coreMix);
    const mat = new THREE.MeshBasicMaterial({
      color: coreColor,
      transparent: true,
      opacity: Math.min(1, opacity),
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(cylGeo, mat);
    mesh.position.copy(tmpMid);
    mesh.quaternion.copy(tmpQuat);
    mesh.scale.set(radius * 0.85, radius * 0.85, len);
    group.add(mesh);

    if (opts.arrow) {
      const coneGeo = new THREE.ConeGeometry(radius * 2.9, Math.min(0.24, len * 0.34), 12);
      coneGeo.rotateX(Math.PI / 2);
      const coneMat = new THREE.MeshBasicMaterial({
        color: coreColor,
        transparent: true,
        opacity: Math.min(1, opacity + 0.05),
        depthWrite: false
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      const arrowPos = new THREE.Vector3().lerpVectors(a, b, opts.arrowAt ?? 0.92);
      cone.position.copy(arrowPos);
      cone.quaternion.copy(tmpQuat);
      group.add(cone);
      items.push({ kind: 'mesh', mesh: cone, ownGeo: true });
    }

    let bead = null;
    if (withBead && items.length < maxRays * 5) {
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      bead = new THREE.Mesh(beadGeo, bMat);
      bead.scale.setScalar(Math.max(0.036, radius * 1.65));
      group.add(bead);
    }

    items.push({
      kind: 'ray',
      mesh,
      halo,
      bead,
      a: a.clone(),
      b: b.clone(),
      len,
      speed,
      phase
    });
    return mesh;
  }

  function clear() {
    while (group.children.length) {
      const ch = group.children[0];
      group.remove(ch);
      if (ch.material) ch.material.dispose();
      if (ch.geometry && ch.geometry !== cylGeo && ch.geometry !== beadGeo) ch.geometry.dispose();
    }
    items.length = 0;
  }

  function animate(t, enabled = true) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.bead) continue;
      it.bead.visible = enabled;
      if (!enabled) continue;
      const u = ((t * it.speed * 1.4 / Math.max(0.6, it.len)) + it.phase) % 1;
      it.bead.position.lerpVectors(it.a, it.b, u);
    }
  }

  return { group, addSegment, addFlare, clear, animate };
}

/* ---------- Post-processing HDR shader for Color / Rods & Cones mode ---------- */
const VISION_VERT = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Receives LINEAR scene radiance from offscreen WebGLRenderTarget (no double-linearize bug!)
// Applies Purkinje shift (Larson et al. 1997), mesopic rod/cone blend, ACES filmic tone map,
// proper sRGB OETF, subtle lens vignette, photon noise, and optional Sobel edge filter.
const VISION_FRAG = /* glsl */`
  uniform sampler2D tScene;
  uniform vec2 uTexel;
  uniform float uMesopic;   // 0 = rods only (scotopic), 1 = cones only (photopic)
  uniform float uGain;      // exposure multiplier
  uniform float uBlur;      // blur radius in texels
  uniform float uGrain;     // photon shot noise strength
  uniform float uEdgeMode;  // 0 = vision, 1 = Sobel edges
  uniform float uTime;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec3 acesFilm(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 lin) {
    vec3 lo = lin * 12.92;
    vec3 hi = 1.055 * pow(max(lin, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), lin));
  }

  vec3 sampleBlurred(vec2 uv) {
    if (uBlur <= 0.01) return texture2D(tScene, uv).rgb;
    vec2 o = uTexel * uBlur;
    vec3 sum = texture2D(tScene, uv).rgb * 0.25;
    sum += texture2D(tScene, uv + vec2(o.x, 0.0)).rgb * 0.125;
    sum += texture2D(tScene, uv - vec2(o.x, 0.0)).rgb * 0.125;
    sum += texture2D(tScene, uv + vec2(0.0, o.y)).rgb * 0.125;
    sum += texture2D(tScene, uv - vec2(0.0, o.y)).rgb * 0.125;
    sum += texture2D(tScene, uv + vec2(o.x, o.y)).rgb * 0.0625;
    sum += texture2D(tScene, uv + vec2(-o.x, o.y)).rgb * 0.0625;
    sum += texture2D(tScene, uv + vec2(o.x, -o.y)).rgb * 0.0625;
    sum += texture2D(tScene, uv + vec2(-o.x, -o.y)).rgb * 0.0625;
    return sum;
  }

  vec3 eyeResponse(vec2 uv, bool addNoise) {
    vec3 lin = max(vec3(0.0), sampleBlurred(uv));
    // RGB -> XYZ -> scotopic luminance (Larson et al. 1997 approximation)
    float X = 0.4124 * lin.r + 0.3576 * lin.g + 0.1805 * lin.b;
    float Y = 0.2126 * lin.r + 0.7152 * lin.g + 0.0722 * lin.b;
    float Z = 0.0193 * lin.r + 0.1192 * lin.g + 0.9505 * lin.b;
    float Ys = max(0.0, 0.36169 * Z + 1.18214 * Y - 0.80498 * X) / 0.8109;
    // Slight cool rod tint in deep scotopic light
    vec3 scotopic = vec3(Ys * 0.84, Ys * 0.96, Ys * 1.14);
    vec3 mixed = mix(scotopic, lin, uMesopic) * uGain;
    // Subtle natural optical vignette around frame edges
    vec2 centered = uv - 0.5;
    float vig = 1.0 - dot(centered, centered) * 0.34;
    vec3 mapped = acesFilm(mixed * vig);
    vec3 outCol = linearToSrgb(mapped);
    if (addNoise && uGrain > 0.001) {
      float n = (hash12(uv * 640.0 + fract(uTime * 0.35) * 97.0) +
                 hash12(uv * 410.0 + fract(uTime * 0.19) * 53.0) - 1.0) * uGrain;
      outCol = clamp(outCol + vec3(n), 0.0, 1.0);
    }
    return outCol;
  }

  float lumaAt(vec2 uv) {
    vec3 c = eyeResponse(uv, false);
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  void main() {
    if (uEdgeMode < 0.5) {
      gl_FragColor = vec4(eyeResponse(vUv, true), 1.0);
      return;
    }
    vec2 t = uTexel * 1.35;
    float tl = lumaAt(vUv + vec2(-t.x,  t.y));
    float tc = lumaAt(vUv + vec2( 0.0,  t.y));
    float tr = lumaAt(vUv + vec2( t.x,  t.y));
    float ml = lumaAt(vUv + vec2(-t.x,  0.0));
    float mr = lumaAt(vUv + vec2( t.x,  0.0));
    float bl = lumaAt(vUv + vec2(-t.x, -t.y));
    float bc = lumaAt(vUv + vec2( 0.0, -t.y));
    float br = lumaAt(vUv + vec2( t.x, -t.y));
    float gx = tr + 2.0 * mr + br - tl - 2.0 * ml - bl;
    float gy = bl + 2.0 * bc + br - tl - 2.0 * tc - tr;
    float mag = clamp(length(vec2(gx, gy)) * 3.2, 0.0, 1.0);
    float speck = uGrain > 0.001
      ? (hash12(vUv * 480.0 + fract(uTime * 0.25) * 61.0) - 0.5) * uGrain * 2.0
      : 0.0;
    vec3 edgeCol = mix(vec3(0.025, 0.045, 0.085), vec3(0.95, 0.99, 1.0), clamp(mag + speck, 0.0, 1.0));
    gl_FragColor = vec4(edgeCol, 1.0);
  }
`;

/* ---------- UI & Geometry Helpers ---------- */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const ch of children) {
    if (ch != null && ch !== false) node.append(ch);
  }
  return node;
}

function addContactShadow(parent, tex, x, y, z, rx, rz, opacity = 0.65) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(rx, rz),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.004, z);
  parent.add(mesh);
  return mesh;
}

function createOpticalPostStand(baseRadius, height, anodizedMat, stainlessMat) {
  const g = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(baseRadius, baseRadius * 1.06, 0.08, 36), anodizedMat);
  basePlate.position.y = 0.04;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  g.add(basePlate);

  // Machined chamfer ring on base
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.16, 28), anodizedMat);
  collar.position.y = 0.16;
  collar.castShadow = true;
  g.add(collar);

  // Knurled brass/steel thumbscrew
  const screw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: 0xd4a957, roughness: 0.34, metalness: 0.88 })
  );
  screw.rotation.x = Math.PI / 2;
  screw.position.set(0, 0.18, 0.175);
  g.add(screw);

  // Brushed stainless steel post rod
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, height, 20), stainlessMat);
  post.position.y = 0.08 + height / 2;
  post.castShadow = true;
  g.add(post);

  return g;
}

function buildEyeball(opts = {}, textures = {}) {
  const radius = opts.radius ?? 1.0;
  const cutaway = !!opts.cutaway;
  const group = new THREE.Group();

  // Outer vascularized sclera with wet clearcoat sheen
  const scleraGeo = cutaway
    ? new THREE.SphereGeometry(radius, 48, 32, Math.PI, Math.PI, 0.02, Math.PI - 0.04)
    : new THREE.SphereGeometry(radius, 40, 30);
  const scleraMat = new THREE.MeshPhysicalMaterial({
    map: textures.sclera || null,
    color: 0xf4efe9,
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    side: cutaway ? THREE.DoubleSide : THREE.FrontSide
  });
  const sclera = new THREE.Mesh(scleraGeo, scleraMat);
  sclera.castShadow = true;
  sclera.receiveShadow = true;
  group.add(sclera);

  if (cutaway) {
    // 3-layer anatomical cut rim: sclera (ivory) -> choroid (deep vascular crimson) -> retina (soft warm pink)
    const rimOuter = new THREE.Mesh(
      new THREE.TorusGeometry(radius, radius * 0.036, 14, 64),
      new THREE.MeshStandardMaterial({ color: 0xe7dfd6, roughness: 0.42 })
    );
    const rimChoroid = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.945, radius * 0.022, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0x6b222a, roughness: 0.55 })
    );
    const innerCup = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.92, 36, 26, Math.PI, Math.PI, 0.04, Math.PI - 0.08),
      new THREE.MeshStandardMaterial({ color: 0x451b26, roughness: 0.72, side: THREE.BackSide })
    );
    group.add(rimOuter, rimChoroid, innerCup);
  }

  // Detailed radial textured iris with bump relief facing -X
  const irisGroup = new THREE.Group();
  const irisOuter = radius * 0.47;
  const irisMat = new THREE.MeshStandardMaterial({
    map: textures.iris?.map || null,
    bumpMap: textures.iris?.bumpMap || null,
    bumpScale: 0.018,
    roughness: 0.34,
    metalness: 0.04,
    side: THREE.DoubleSide
  });
  const irisMesh = new THREE.Mesh(new THREE.RingGeometry(radius * 0.14, irisOuter, 48), irisMat);
  const pupilMesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.16, 36),
    new THREE.MeshBasicMaterial({ color: 0x02040a, side: THREE.DoubleSide })
  );
  pupilMesh.position.z = 0.004;
  irisGroup.add(irisMesh, pupilMesh);
  irisGroup.rotation.y = -Math.PI / 2;
  irisGroup.position.x = -radius * 0.87;
  group.add(irisGroup);

  // Subtle dark limbal border ring around iris
  const limbus = new THREE.Mesh(
    new THREE.TorusGeometry(irisOuter, radius * 0.024, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x0e1c33, roughness: 0.25 })
  );
  limbus.rotation.y = Math.PI / 2;
  limbus.position.x = -radius * 0.86;
  group.add(limbus);

  // Glossy wet corneal dome with high Fresnel clearcoat reflections
  const corneaGeo = new THREE.SphereGeometry(radius * 0.56, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.45);
  corneaGeo.rotateZ(Math.PI / 2);
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: cutaway ? 0.26 : 0.22,
    roughness: 0.025,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    ior: 1.376,
    envMapIntensity: 2.2,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const cornea = new THREE.Mesh(corneaGeo, corneaMat);
  cornea.position.x = -radius * 0.72;
  group.add(cornea);

  // Curved organic optic nerve exiting +X
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(radius * 0.92, 0, 0),
    new THREE.Vector3(radius * 1.24, -radius * 0.04, 0),
    new THREE.Vector3(radius * 1.54, -radius * 0.14, 0)
  ]);
  const nerve = new THREE.Mesh(
    new THREE.TubeGeometry(nerveCurve, 16, radius * 0.14, 16, false),
    new THREE.MeshPhysicalMaterial({ color: 0xe8c474, roughness: 0.48, clearcoat: 0.25 })
  );
  nerve.castShadow = true;
  group.add(nerve);

  function setPupilMm(mm) {
    const frac = Math.min(0.86, Math.max(0.24, (mm / 12) * 1.05));
    const innerR = irisOuter * frac;
    irisMesh.geometry.dispose();
    irisMesh.geometry = new THREE.RingGeometry(innerR, irisOuter, 48);
    pupilMesh.geometry.dispose();
    pupilMesh.geometry = new THREE.CircleGeometry(innerR + 0.004, 36);
    return innerR;
  }

  return { group, irisGroup, irisMesh, pupilMesh, cornea, setPupilMm, irisOuter };
}

/* ---------- Main Initializer ---------- */
function initOpticsLab() {
  const root = document.querySelector('#sl-optics-primary');
  const canvas = document.querySelector('#sl-optics-canvas');
  if (!root || !canvas) return;

  const fallbackEl = document.querySelector('#sl-optics-fallback');
  const labelsHost = document.querySelector('#sl-optics-labels');
  const controlsHost = document.querySelector('#sl-optics-controls');
  const readoutsHost = document.querySelector('#sl-optics-readouts');
  const captionEl = document.querySelector('#sl-optics-caption');
  const modeTabs = Array.from(root.querySelectorAll('[data-optics-mode]'));
  const viewButtons = Array.from(root.querySelectorAll('[data-optics-cam]'));
  const labelToggleBtn = document.querySelector('#sl-optics-toggle-labels');

  // Check WebGL support gracefully
  let ctxTest;
  try {
    ctxTest = canvas.getContext('webgl2') || canvas.getContext('webgl');
  } catch { ctxTest = null; }
  if (!ctxTest) {
    canvas.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
    return;
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const { renderer, scene, camera, syncSize } = createScene(canvas, {
    THREE,
    fov: 38,
    near: 0.1,
    far: 120,
    clearColor: 0x09101d,
    antialias: true
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const glCtx = renderer.getContext();
  const dbg = glCtx.getExtension?.('WEBGL_debug_renderer_info');
  const gpuStr = dbg ? String(glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftGL = /swiftshader|llvmpipe|software/i.test(gpuStr);
  const maxAniso = isSoftGL ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);

  // Studio HDR IBL for photorealistic metals, glass, cornea, apple, ceramic
  const envRT = createStudioEnvironment(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;

  // Studio cyclorama backdrop sphere
  const backdrop = createBackdropDome();
  scene.add(backdrop.mesh);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.6;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Shared procedural PBR texture suite
  const benchTex = makeBenchTextures(maxAniso);
  const brushedSteel = makeBrushedMetalTextures('#cbd5e1', maxAniso);
  const anodizedBump = makeAnodizedBump();
  const rulerTex = makeBenchRulerTexture(maxAniso);
  const contactShadowTex = makeContactShadowTexture();
  const glowSpriteTex = makeGlowSpriteTexture();
  const woodTex = makeWoodTextures(maxAniso);
  const wallTex = makePlasterTextures('#9d9384', 505);
  const lowerWallTex = makePlasterTextures('#6c6356', 509);
  const ballTex = makeMatteBallBump();
  const moonTex = makeMoonTextures(maxAniso);
  const irisTex = makeIrisTextures();
  const scleraTex = makeScleraTexture();
  const appleTex = makeAppleTexture();
  const leafTex = makeLeafTextures();
  const ceramicTex = makeCeramicTextures();
  const owlTex = makeOwlTextures();

  // Shared lab materials
  const stainlessMat = new THREE.MeshStandardMaterial({
    map: brushedSteel.map,
    bumpMap: brushedSteel.bumpMap,
    bumpScale: 0.01,
    roughness: 0.24,
    metalness: 0.92
  });
  const anodizedMat = new THREE.MeshStandardMaterial({
    color: 0x262f3d,
    bumpMap: anodizedBump,
    bumpScale: 0.008,
    roughness: 0.44,
    metalness: 0.65
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a652,
    bumpMap: brushedSteel.bumpMap,
    bumpScale: 0.006,
    roughness: 0.28,
    metalness: 0.90
  });

  // State shared across modes
  const state = {
    mode: 'path',
    showLabels: true,
    animatePhotons: !reducedMotion,
    // Mode 1: Light Path
    pathMode: 'on',          // 'on' | 'off' | 'beams'
    pathSurface: 'matte',    // 'matte' | 'mirror' | 'moon'
    pathLampAngle: -28,      // degrees overhead offset
    pathLightLevel: 3,       // index into LEVELS
    // Mode 2: Eye Optics
    eyeDist: 3.4,
    eyeLightLevel: 3,
    eyeAutoFocus: true,
    eyeManualPower: 0.66,
    eyeVision: 'normal',     // 'normal' | 'myopia' | 'hyperopia'
    eyeGlasses: false,
    eyeObject: 'tree',       // 'tree' | 'arrow' | 'star'
    // Mode 3: Prism & Mirrors
    prismEl: 'prism',        // 'prism' | 'mirror' | 'block' | 'convex' | 'concave'
    prismRotation: -12,
    prismBeamOffset: -0.05,
    prismN: 1.56,
    prismSpectrum: 'white',  // 'white' | 'mono'
    prismWavelength: 550,
    prismNormals: true,
    prismProtractor: true,
    // Mode 4: Color & Rods/Cones
    colorLevel: 3,
    colorLight: 'white',     // 'white' | 'red' | 'green' | 'blue'
    colorView: 'eye'         // 'eye' | 'edges'
  };

  /* ---------- Camera presets ---------- */
  const CAM_PRESETS = {
    path: {
      default: { pos: [0.3, 4.3, 10.6], target: [0.1, 1.35, 0] },
      top:     { pos: [0.1, 12.2, 0.6], target: [0.1, 1.0, 0] },
      side:    { pos: [0.1, 1.9, 10.8], target: [0.1, 1.4, 0] }
    },
    eye: {
      default: { pos: [-0.2, 2.3, 9.6], target: [-0.3, 1.45, 0] },
      top:     { pos: [-0.3, 11.2, 0.8], target: [-0.3, 1.45, 0] },
      side:    { pos: [0.0, 1.55, 8.9], target: [0.0, 1.45, 0] }
    },
    prism: {
      default: { pos: [0.0, 5.7, 9.2], target: [0.1, 1.25, 0.25] },
      top:     { pos: [0.25, 13.0, 0.85], target: [0.25, 1.45, 0.2] },
      side:    { pos: [0.2, 2.2, 10.0], target: [0.2, 1.35, 0] }
    },
    color: {
      default: { pos: [0.0, 2.1, 7.6], target: [0.0, 1.75, -0.4] },
      top:     { pos: [0.0, 7.4, 4.6], target: [0.0, 1.4, -0.3] },
      side:    { pos: [5.2, 2.1, 5.6], target: [0.0, 1.65, -0.3] }
    }
  };

  let camLerp = null;
  function moveCamera(presetName = 'default', instant = false) {
    const modePresets = CAM_PRESETS[state.mode];
    const p = modePresets[presetName] || modePresets.default;
    const toPos = new THREE.Vector3(...p.pos);
    const toTarget = new THREE.Vector3(...p.target);
    if (instant || reducedMotion) {
      camera.position.copy(toPos);
      controls.target.copy(toTarget);
      controls.update();
      camLerp = null;
      return;
    }
    camLerp = {
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos,
      toTarget,
      progress: 0
    };
  }
  controls.addEventListener('start', () => { camLerp = null; });

  /* ---------- Precision Optical Bench Base ---------- */
  const benchGroup = new THREE.Group();
  const tableMesh = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.34, 5.8),
    new THREE.MeshStandardMaterial({
      map: benchTex.map,
      bumpMap: benchTex.bumpMap,
      bumpScale: 0.035,
      roughnessMap: benchTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.58
    })
  );
  tableMesh.position.y = -0.17;
  tableMesh.receiveShadow = true;
  benchGroup.add(tableMesh);

  // Brushed stainless steel perimeter rails with corner bolts
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(11.74, 0.11, 0.09), stainlessMat);
  trimFront.position.set(0, -0.055, 2.93);
  trimFront.receiveShadow = true;
  benchGroup.add(trimFront);
  const trimBack = trimFront.clone();
  trimBack.position.z = -2.93;
  benchGroup.add(trimBack);
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 5.95), stainlessMat);
  trimLeft.position.set(-5.83, -0.055, 0);
  benchGroup.add(trimLeft);
  const trimRight = trimLeft.clone();
  trimRight.position.x = 5.83;
  benchGroup.add(trimRight);

  // Subtle engraved metric scale strip along front edge of bench
  const rulerStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 0.24),
    new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.42, metalness: 0.45 })
  );
  rulerStrip.rotation.x = -Math.PI / 2;
  rulerStrip.position.set(0, 0.002, 2.74);
  rulerStrip.receiveShadow = true;
  benchGroup.add(rulerStrip);

  // Rubber vibration-isolator feet + dark studio table surface beneath
  const footMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.85, metalness: 0.08 });
  [[-4.9, -2.1], [4.9, -2.1], [-4.9, 2.1], [4.9, 2.1]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.46, 20), footMat);
    foot.position.set(fx, -0.57, fz);
    benchGroup.add(foot);
    const footCap = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.07, 20), stainlessMat);
    footCap.position.set(fx, -0.37, fz);
    benchGroup.add(footCap);
  });

  // Infinite soft dark lab studio table underneath the breadboard
  const labFloor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 48),
    new THREE.MeshStandardMaterial({ color: 0x0e141f, roughness: 0.86, metalness: 0.12 })
  );
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.position.y = -0.80;
  labFloor.receiveShadow = true;
  benchGroup.add(labFloor);
  scene.add(benchGroup);

  // Shared lights (modulated per mode)
  const hemiLight = new THREE.HemisphereLight(0xdce8f8, 0x1e2636, 0.55);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.35);
  keyLight.position.set(4.5, 9.5, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -6.5;
  keyLight.shadow.camera.right = 6.5;
  keyLight.shadow.camera.top = 5.0;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  rimLight.position.set(-6.5, 5.2, -5.5);
  scene.add(rimLight);

  /* ---------- Mode 1: Light Path Scene ---------- */
  const pathGroup = new THREE.Group();
  scene.add(pathGroup);
  const pathRays = createRayPool(pathGroup, glowSpriteTex, 48);

  // Articulated Studio Lab Lamp
  const lampPivot = new THREE.Group();
  lampPivot.position.set(-3.3, TABLE_TOP, 0);
  pathGroup.add(lampPivot);
  addContactShadow(pathGroup, contactShadowTex, -3.3, 0, 0, 1.9, 1.9, 0.72);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.14, 36), anodizedMat);
  lampBase.position.y = 0.07;
  lampBase.castShadow = true;
  lampBase.receiveShadow = true;
  lampPivot.add(lampBase);
  const lampBaseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.59, 0.04, 36), stainlessMat);
  lampBaseRing.position.y = 0.15;
  lampPivot.add(lampBaseRing);

  // Tiny brass rocker switch on base
  const lampSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.09), brassMat);
  lampSwitch.position.set(0.35, 0.16, 0.25);
  lampPivot.add(lampSwitch);

  // Angled lower post + articulated elbow + upper arm
  const lampLowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 16), stainlessMat);
  lampLowerStem.position.set(-0.22, 0.80, 0);
  lampLowerStem.rotation.z = 0.18;
  lampLowerStem.castShadow = true;
  lampPivot.add(lampLowerStem);
  const lampElbow = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), anodizedMat);
  lampElbow.position.set(-0.34, 1.44, 0);
  lampPivot.add(lampElbow);
  const lampElbowBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 16), brassMat);
  lampElbowBolt.rotation.x = Math.PI / 2;
  lampElbowBolt.position.set(-0.34, 1.44, 0);
  lampPivot.add(lampElbowBolt);
  const lampUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 1.48, 14), stainlessMat);
  lampUpperArm.position.set(-0.14, 2.08, 0);
  lampUpperArm.rotation.z = -0.26;
  lampUpperArm.castShadow = true;
  lampPivot.add(lampUpperArm);

  // Lamp head with spun-metal parabolic reflector shade (LatheGeometry)
  const lampHead = new THREE.Group();
  lampHead.position.set(0.35, 2.65, 0);
  lampPivot.add(lampHead);

  const shadeProfile = [
    new THREE.Vector2(0.0, 0.56),
    new THREE.Vector2(0.16, 0.54),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.34, 0.22),
    new THREE.Vector2(0.49, 0.0),
    new THREE.Vector2(0.55, -0.14)
  ];
  const shadeOuterGeo = new THREE.LatheGeometry(shadeProfile, 36);
  const shadeInnerGeo = new THREE.LatheGeometry(
    shadeProfile.map((p) => new THREE.Vector2(Math.max(0, p.x - 0.025), p.y - 0.015)),
    36
  );
  const shadeHolder = new THREE.Group();
  const shadeOuter = new THREE.Mesh(
    shadeOuterGeo,
    new THREE.MeshStandardMaterial({ color: 0x262f3d, bumpMap: anodizedBump, bumpScale: 0.008, roughness: 0.36, metalness: 0.72, side: THREE.FrontSide })
  );
  shadeOuter.castShadow = true;
  const shadeInner = new THREE.Mesh(
    shadeInnerGeo,
    new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.16, metalness: 0.94, side: THREE.BackSide })
  );
  const shadeRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.018, 10, 36), brassMat);
  shadeRim.rotation.x = Math.PI / 2;
  shadeRim.position.y = -0.14;
  shadeHolder.add(shadeOuter, shadeInner, shadeRim);
  lampHead.add(shadeHolder);

  // Socket + glowing tungsten filament + clear glass bulb envelope
  const filamentMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff6c4,
    emissive: 0xffd56a,
    emissiveIntensity: 2.2,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 24, 18), lampBulbMat);
  lampBulb.position.set(0.18, -0.14, 0);
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 16), filamentMat);
  lampBulb.add(filament);
  const bulbGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: 0xffe49c,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  bulbGlow.scale.set(1.45, 1.45, 1);
  lampBulb.add(bulbGlow);
  lampHead.add(lampBulb);

  const pathSpot = new THREE.SpotLight(0xffeec4, 24, 15, Math.PI * 0.34, 0.52, 1.35);
  pathSpot.position.set(0.25, -0.15, 0);
  pathSpot.castShadow = true;
  pathSpot.shadow.mapSize.set(1024, 1024);
  pathSpot.shadow.bias = -0.0005;
  lampHead.add(pathSpot);
  const pathSpotTarget = new THREE.Object3D();
  pathSpotTarget.position.set(0, 1.05, 0);
  pathGroup.add(pathSpotTarget);
  pathSpot.target = pathSpotTarget;

  // Soft Fresnel volumetric light cone shader
  const coneMat = createVolumetricConeMaterial();
  const lampConeGeo = new THREE.ConeGeometry(1.72, 4.65, 36, 1, true);
  lampConeGeo.translate(0, -2.325, 0);
  const lampCone = new THREE.Mesh(lampConeGeo, coneMat);
  pathGroup.add(lampCone);

  // Faint floating dust motes illuminated inside light beam
  const dustCount = 90;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = mulberry32(9911);
  for (let i = 0; i < dustCount; i++) {
    const t = 0.1 + dustSeed() * 0.85;
    const rad = dustSeed() * t * 1.15;
    const ang = dustSeed() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(ang) * rad;
    dustPos[i * 3 + 1] = -t * 4.2;
    dustPos[i * 3 + 2] = Math.sin(ang) * rad;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffefc4,
    size: 0.045,
    map: glowSpriteTex,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  lampCone.add(dustPoints);

  // Target ball on precision optical post mount
  const ballStand = createOpticalPostStand(0.50, 0.42, anodizedMat, stainlessMat);
  pathGroup.add(ballStand);
  addContactShadow(pathGroup, contactShadowTex, 0, 0, 0, 1.55, 1.55, 0.72);

  const targetBallMat = new THREE.MeshStandardMaterial({
    map: ballTex.map,
    bumpMap: ballTex.bumpMap,
    bumpScale: 0.012,
    color: 0xd92c2c,
    roughness: 0.76,
    metalness: 0.02
  });
  const targetBall = new THREE.Mesh(new THREE.SphereGeometry(0.68, 48, 36), targetBallMat);
  targetBall.position.set(0, 1.06, 0);
  targetBall.castShadow = true;
  targetBall.receiveShadow = true;
  pathGroup.add(targetBall);

  // 3D Eye on optical post stand (facing -X toward ball)
  const pathEyeObj = buildEyeball({ radius: 0.78, cutaway: true }, { iris: irisTex, sclera: scleraTex });
  pathEyeObj.group.position.set(3.45, 1.55, 0);
  pathGroup.add(pathEyeObj.group);
  const eyeStand = createOpticalPostStand(0.56, 0.85, anodizedMat, stainlessMat);
  eyeStand.position.set(3.45, 0, 0);
  pathGroup.add(eyeStand);
  addContactShadow(pathGroup, contactShadowTex, 3.45, 0, 0, 1.65, 1.65, 0.72);

  function updatePathMode() {
    const lvl = LEVELS[state.pathLightLevel];
    const mm = pupilMm(lvl.L);
    pathEyeObj.setPupilMm(mm);

    const ang = (state.pathLampAngle * Math.PI) / 180;
    const bulbX = -2.95 + Math.sin(ang) * 0.65;
    const bulbY = 2.65 + Math.cos(ang) * 0.45 - 0.35;
    lampHead.position.set(bulbX + 3.3, bulbY, 0);
    const ballPos = targetBall.position;
    const bulbWorld = new THREE.Vector3(bulbX + 0.18, bulbY - 0.14, 0);
    const aimDir = new THREE.Vector3().subVectors(ballPos, bulbWorld).normalize();
    shadeHolder.position.set(0.18, -0.14, 0);
    shadeHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aimDir);

    // Connect upper arm cleanly from elbow to lampHead mount
    const elbowPos = lampElbow.position;
    const headLocal = lampHead.position;
    const armVec = new THREE.Vector3().subVectors(headLocal, elbowPos);
    lampUpperArm.position.copy(elbowPos).addScaledVector(armVec, 0.5);
    lampUpperArm.scale.set(1, armVec.length() / 1.48, 1);
    lampUpperArm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), armVec.clone().normalize());

    lampCone.position.copy(bulbWorld);
    lampCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), aimDir);

    // Surface properties
    if (state.pathSurface === 'matte') {
      targetBallMat.map = ballTex.map;
      targetBallMat.bumpMap = ballTex.bumpMap;
      targetBallMat.bumpScale = 0.014;
      targetBallMat.color.setHex(0xd92c2c);
      targetBallMat.roughness = 0.78;
      targetBallMat.metalness = 0.02;
      targetBallMat.envMapIntensity = 0.65;
    } else if (state.pathSurface === 'moon') {
      targetBallMat.map = moonTex.map;
      targetBallMat.bumpMap = moonTex.bumpMap;
      targetBallMat.bumpScale = 0.028;
      targetBallMat.color.setHex(0xc8ccd4);
      targetBallMat.roughness = 0.96;
      targetBallMat.metalness = 0.0;
      targetBallMat.envMapIntensity = 0.25;
    } else {
      targetBallMat.map = null;
      targetBallMat.bumpMap = brushedSteel.bumpMap;
      targetBallMat.bumpScale = 0.002;
      targetBallMat.color.setHex(0xf1f5f9);
      targetBallMat.roughness = 0.03;
      targetBallMat.metalness = 1.0;
      targetBallMat.envMapIntensity = 1.9;
    }
    targetBallMat.needsUpdate = true;

    const lit = state.pathMode === 'on';
    const beams = state.pathMode === 'beams';
    const intensityScale = 0.28 + (state.pathLightLevel / 5) * 1.18;

    lampBulbMat.emissiveIntensity = lit ? 2.6 * intensityScale : 0;
    lampBulbMat.color.setHex(lit ? 0xfff5c0 : 0x3b4454);
    lampBulbMat.opacity = lit ? 0.96 : 0.45;
    filament.visible = true;
    filamentMat.color.setHex(lit ? 0xffffff : 0x475569);
    bulbGlow.visible = lit;
    bulbGlow.material.opacity = Math.min(0.95, 0.35 + 0.5 * (state.pathLightLevel / 5));

    pathSpot.intensity = lit ? 34 * intensityScale : 0;
    lampCone.visible = lit;
    coneMat.uniforms.uIntensity.value = 0.16 + 0.22 * (state.pathLightLevel / 5);
    dustMat.opacity = 0.22 + 0.28 * (state.pathLightLevel / 5);

    if (lit) {
      hemiLight.intensity = 0.52 + 0.34 * (state.pathLightLevel / 5);
      keyLight.intensity = 0.72 + 0.78 * (state.pathLightLevel / 5);
      rimLight.intensity = 0.62;
      scene.environmentIntensity = 0.65 + 0.45 * (state.pathLightLevel / 5);
      backdrop.uniforms.uTop.value.setHex(0x09111f);
      backdrop.uniforms.uMid.value.setHex(0x16243d);
      backdrop.uniforms.uBot.value.setHex(0x070b14);
      backdrop.uniforms.uGlowStrength.value = 0.16;
      backdrop.uniforms.uGlowColor.value.setHex(0x38bdf8);
    } else {
      hemiLight.intensity = beams ? 0.14 : 0.07;
      keyLight.intensity = beams ? 0.16 : 0.07;
      rimLight.intensity = 0.22;
      scene.environmentIntensity = beams ? 0.18 : 0.09;
      backdrop.uniforms.uTop.value.setHex(0x02040a);
      backdrop.uniforms.uMid.value.setHex(0x040711);
      backdrop.uniforms.uBot.value.setHex(0x010206);
      backdrop.uniforms.uGlowStrength.value = beams ? 0.12 : 0.02;
      backdrop.uniforms.uGlowColor.value.setHex(0x9333ea);
    }

    // Rebuild 3D rays
    pathRays.clear();
    const pupilWorld = new THREE.Vector3(3.45 - 0.78 * 0.87, 1.55, 0);
    const retinaBack = new THREE.Vector3(3.45 + 0.70, 1.52, 0);

    if (lit) {
      const hitCenter = new THREE.Vector3(-0.34, 1.38, 0.05);
      const hitTop = new THREE.Vector3(-0.18, 1.66, -0.18);
      const hitSide = new THREE.Vector3(-0.42, 1.05, 0.42);
      const hitFront = new THREE.Vector3(0.18, 1.54, 0.12);

      pathRays.addSegment(bulbWorld, hitCenter, 0xfde047, { radius: 0.024, arrow: true, arrowAt: 0.65, speed: 1.5, phase: 0.0 });
      pathRays.addSegment(bulbWorld, hitTop, 0xfde047, { radius: 0.018, opacity: 0.78, arrow: true, arrowAt: 0.68, speed: 1.5, phase: 0.35 });
      pathRays.addSegment(bulbWorld, hitSide, 0xfde047, { radius: 0.018, opacity: 0.72, arrow: true, arrowAt: 0.62, speed: 1.5, phase: 0.65 });
      pathRays.addFlare(hitCenter, 0xfff3c4, 0.36, 0.42);

      const bounceColor = state.pathSurface === 'matte' ? 0xfca5a5 : state.pathSurface === 'moon' ? 0xcbd5e1 : 0xfef08a;
      const bounceOpacity = state.pathSurface === 'moon' ? 0.5 : 0.92;

      if (state.pathSurface === 'mirror') {
        const inDir = new THREE.Vector3().subVectors(hitFront, bulbWorld).normalize();
        const surfNorm = new THREE.Vector3().subVectors(hitFront, ballPos).normalize();
        const refDir = inDir.clone().reflect(surfNorm).normalize();
        const endPt = hitFront.clone().addScaledVector(refDir, 3.3);
        pathRays.addSegment(bulbWorld, hitFront, 0xfde047, { radius: 0.025, arrow: true, arrowAt: 0.7, speed: 1.6, phase: 0.2 });
        pathRays.addSegment(hitFront, endPt, 0xfef08a, { radius: 0.025, arrow: true, arrowAt: 0.75, speed: 1.6, phase: 0.6 });
        pathRays.addFlare(hitFront, 0xffffff, 0.46, 0.68);
        pathRays.addSegment(hitCenter, pupilWorld, 0xfef08a, { radius: 0.026, arrow: true, arrowAt: 0.75, speed: 1.6, phase: 0.1 });
        pathRays.addSegment(pupilWorld, retinaBack, 0xfef08a, { radius: 0.018, opacity: 0.85, bead: false });
        pathRays.addFlare(retinaBack, 0xfef08a, 0.28, 0.55);
      } else {
        const scatterDirs = [
          new THREE.Vector3(0.15, 0.95, 0.25),
          new THREE.Vector3(-0.35, 0.88, -0.35),
          new THREE.Vector3(0.55, 0.72, -0.45),
          new THREE.Vector3(0.25, 0.55, 0.82),
          new THREE.Vector3(-0.72, 0.42, 0.55)
        ];
        scatterDirs.forEach((d, idx) => {
          const end = hitTop.clone().addScaledVector(d.normalize(), state.pathSurface === 'moon' ? 1.55 : 2.15);
          pathRays.addSegment(hitTop, end, bounceColor, {
            radius: 0.014,
            opacity: bounceOpacity * 0.46,
            speed: 1.15,
            phase: idx * 0.2
          });
        });
        pathRays.addSegment(hitCenter, pupilWorld, bounceColor, {
          radius: 0.030,
          opacity: Math.max(0.58, bounceOpacity),
          arrow: true,
          arrowAt: 0.68,
          speed: 1.45,
          phase: 0.15
        });
        pathRays.addSegment(pupilWorld, retinaBack, bounceColor, { radius: 0.02, opacity: 0.92, bead: false });
        pathRays.addFlare(retinaBack, bounceColor, 0.28, 0.6);
      }
    } else if (beams) {
      const targets = [
        new THREE.Vector3(0.35, 1.38, 0.0),
        new THREE.Vector3(0.25, 1.62, -0.25),
        new THREE.Vector3(0.30, 0.92, 0.35)
      ];
      targets.forEach((pt, idx) => {
        pathRays.addSegment(pupilWorld, pt, 0xc084fc, {
          radius: 0.024,
          opacity: 0.88,
          arrow: true,
          arrowAt: 0.68,
          speed: 1.4,
          phase: idx * 0.28
        });
      });
    }

    if (state.mode === 'path') {
      const cap = state.pathMode === 'on'
        ? state.pathSurface === 'mirror'
          ? 'Mirror bounce: smooth metal bounces light at equal angles (specular reflection). You see the lamp inside the ball!'
          : state.pathSurface === 'moon'
            ? 'Moon rock (low albedo ~12%): gray rock makes NO light of its own and bounces only a small fraction of the lamp light.'
            : 'Lamp ON: light travels from the bulb, bounces off the ball in every direction, and a ray enters your pupil. You see the ball!'
        : state.pathMode === 'off'
          ? 'Dark closet test: lamp is OFF. No light lands on the ball, so nothing bounces into your eye—you cannot see it.'
          : 'Old idea (eye beams): Euclid pictured beams shooting out of the eye. If true, you could see in a dark closet—experiments proved light enters the eye instead!';
      captionEl.textContent = cap;
      updateReadouts([
        ['Light level', `${lvl.icon} ${lvl.name}`],
        ['Pupil width', `${mm.toFixed(1)} mm`],
        ['Bounce', state.pathSurface === 'mirror' ? 'Specular' : state.pathSurface === 'moon' ? 'Diffuse (12%)' : 'Diffuse'],
        ['Rays to retina', lit ? 'Entering eye' : beams ? 'Myth (none)' : '0 (dark)']
      ]);
    }
  }

  /* ---------- Mode 2: Eye Optics Cutaway Scene ---------- */
  const eyeGroup = new THREE.Group();
  scene.add(eyeGroup);
  const eyeRays = createRayPool(eyeGroup, glowSpriteTex, 64);

  // Precision aluminum optical rail along X with engraved metric ticks
  const railMesh = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 0.56), anodizedMat);
  railMesh.position.set(-0.6, 0.08, 0);
  railMesh.receiveShadow = true;
  railMesh.castShadow = true;
  eyeGroup.add(railMesh);
  const railTopL = new THREE.Mesh(new THREE.BoxGeometry(9.42, 0.03, 0.08), stainlessMat);
  railTopL.position.set(-0.6, 0.17, 0.22);
  const railTopR = railTopL.clone();
  railTopR.position.z = -0.22;
  eyeGroup.add(railTopL, railTopR);
  const railScale = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 0.16),
    new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.4, metalness: 0.45 })
  );
  railScale.rotation.x = -Math.PI / 2;
  railScale.position.set(-0.6, 0.163, 0.12);
  eyeGroup.add(railScale);
  addContactShadow(eyeGroup, contactShadowTex, -0.6, 0, 0, 10.6, 1.35, 0.62);

  // Cutaway eyeball geometry centered at (1.85, BEAM_Y, 0)
  const EYE_C = new THREE.Vector3(1.85, BEAM_Y, 0);
  const EYE_R = 1.62;
  const RETINA_R = 1.50;
  const LENS_X = EYE_C.x - 1.25;
  const GLASSES_X = EYE_C.x - 2.38;
  const D_RETINA = (EYE_C.x + RETINA_R) - LENS_X;

  const eyeModelGroup = new THREE.Group();
  eyeModelGroup.position.copy(EYE_C);
  eyeGroup.add(eyeModelGroup);

  // Subtle base cradle supporting eyeball on the bench
  const eyeCradlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.25, 20), stainlessMat);
  eyeCradlePost.position.set(EYE_C.x, 0.12, 0);
  eyeGroup.add(eyeCradlePost);

  // Outer sclera back hemisphere
  const shellGeo = new THREE.SphereGeometry(EYE_R, 52, 34, Math.PI, Math.PI, 0.04, Math.PI - 0.08);
  const shellMat = new THREE.MeshPhysicalMaterial({
    map: scleraTex,
    color: 0xf4efe9,
    roughness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    side: THREE.DoubleSide
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.castShadow = true;
  eyeModelGroup.add(shell);

  // Layered anatomical cut cross-section rims (ivory sclera -> deep crimson choroid -> soft inner wall)
  const cutRim = new THREE.Mesh(
    new THREE.TorusGeometry(EYE_R - 0.02, 0.046, 14, 72),
    new THREE.MeshStandardMaterial({ color: 0xe6ddd4, roughness: 0.42 })
  );
  const choroidRim = new THREE.Mesh(
    new THREE.TorusGeometry(EYE_R - 0.075, 0.028, 12, 72),
    new THREE.MeshStandardMaterial({ color: 0x6f1f2b, roughness: 0.52 })
  );
  const choroidInner = new THREE.Mesh(
    new THREE.SphereGeometry(RETINA_R + 0.03, 44, 30, Math.PI, Math.PI, 0.06, Math.PI - 0.12),
    new THREE.MeshStandardMaterial({ color: 0x2c111c, roughness: 0.78, side: THREE.BackSide })
  );
  eyeModelGroup.add(cutRim, choroidRim, choroidInner);

  // Real-time Retina CanvasTexture (512x512 fundus + inverted image!)
  const retinaCanvas = makeCanvas(512, 512);
  const retinaCtx = retinaCanvas.getContext('2d');
  const retinaTex = new THREE.CanvasTexture(retinaCanvas);
  retinaTex.colorSpace = THREE.SRGBColorSpace;

  const retinaPatchGeo = new THREE.SphereGeometry(RETINA_R, 40, 30, Math.PI * 0.92, Math.PI * 0.44, Math.PI * 0.16, Math.PI * 0.68);
  const retinaPatch = new THREE.Mesh(
    retinaPatchGeo,
    new THREE.MeshBasicMaterial({ map: retinaTex, side: THREE.BackSide, transparent: true, opacity: 0.97 })
  );
  eyeModelGroup.add(retinaPatch);

  // Pink retina tissue rim cue
  const retinaEdge = new THREE.Mesh(
    new THREE.TorusGeometry(RETINA_R, 0.026, 10, 48, Math.PI * 0.82),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x9d174d, emissiveIntensity: 0.4, roughness: 0.45 })
  );
  retinaEdge.rotation.z = -Math.PI * 0.41;
  eyeModelGroup.add(retinaEdge);

  // Curved optic nerve bundle exiting +X
  const optNerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(EYE_R * 0.96, -0.02, 0),
    new THREE.Vector3(EYE_R + 0.45, -0.08, 0),
    new THREE.Vector3(EYE_R + 0.96, -0.22, 0)
  ]);
  const optNerve = new THREE.Mesh(
    new THREE.TubeGeometry(optNerveCurve, 20, 0.21, 18, false),
    new THREE.MeshPhysicalMaterial({ color: 0xe6c16c, roughness: 0.48, clearcoat: 0.2 })
  );
  optNerve.castShadow = true;
  eyeModelGroup.add(optNerve);

  // Cornea front dome with glossy wet reflections
  const corneaCutGeo = new THREE.SphereGeometry(0.95, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.43);
  corneaCutGeo.rotateZ(Math.PI / 2);
  const corneaCut = new THREE.Mesh(
    corneaCutGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff, transparent: true, opacity: 0.28, roughness: 0.025, clearcoat: 1.0, clearcoatRoughness: 0.02, ior: 1.376, envMapIntensity: 2.3, side: THREE.DoubleSide, depthWrite: false
    })
  );
  corneaCut.position.x = -1.1;
  eyeModelGroup.add(corneaCut);

  // Ciliary muscle bodies + delicate zonule ligaments (tucked cleanly inside sclera rim)
  const ciliaryMat = new THREE.MeshStandardMaterial({ color: 0x9f3b49, roughness: 0.65 });
  const ciliaryTop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), ciliaryMat);
  ciliaryTop.scale.set(1.05, 0.62, 1.15);
  ciliaryTop.position.set(-1.16, 0.90, 0);
  const ciliaryBot = ciliaryTop.clone();
  ciliaryBot.position.y = -0.90;
  eyeModelGroup.add(ciliaryTop, ciliaryBot);

  const zonuleMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45 });
  const zonuleGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.12, 0.88, 0), new THREE.Vector3(-1.15, 0.56, 0),
    new THREE.Vector3(-1.05, 0.90, 0), new THREE.Vector3(-1.15, 0.52, 0),
    new THREE.Vector3(-1.12, -0.88, 0), new THREE.Vector3(-1.15, -0.56, 0),
    new THREE.Vector3(-1.05, -0.90, 0), new THREE.Vector3(-1.15, -0.52, 0)
  ]);
  eyeModelGroup.add(new THREE.LineSegments(zonuleGeo, zonuleMat));

  // Textured Iris diaphragm cross-section flaps
  const irisCutMat = new THREE.MeshStandardMaterial({
    map: irisTex.map,
    bumpMap: irisTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.36
  });
  const irisTop = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.55, 0.48), irisCutMat);
  const irisBot = irisTop.clone();
  irisTop.position.set(-1.38, 0.58, 0);
  irisBot.position.set(-1.38, -0.58, 0);
  eyeModelGroup.add(irisTop, irisBot);

  // Crystalline biconvex lens with wet specular clearcoat
  const eyeLensGeo = new THREE.SphereGeometry(0.56, 36, 28);
  const eyeLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff, transparent: true, opacity: 0.54, roughness: 0.03, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.02, envMapIntensity: 2.4, depthWrite: false
  });
  const eyeLens = new THREE.Mesh(eyeLensGeo, eyeLensMat);
  eyeLens.position.x = -1.15;
  eyeLens.scale.set(0.32, 1.0, 0.62);
  eyeModelGroup.add(eyeLens);

  // Optional corrective glasses lens in precision gold/brass frame
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(GLASSES_X, BEAM_Y, 0);
  eyeGroup.add(glassesGroup);
  const glassesFrame = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.042, 16, 48), brassMat);
  glassesFrame.rotation.y = Math.PI / 2;
  glassesGroup.add(glassesFrame);
  const glassesStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 12), stainlessMat);
  glassesStem.position.set(0, -1.08, 0);
  glassesGroup.add(glassesStem);
  const glassesLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.02, envMapIntensity: 2.3, side: THREE.DoubleSide, depthWrite: false
  });
  const glassesLens = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 24), glassesLensMat);
  glassesLens.scale.set(0.14, 1, 1);
  glassesGroup.add(glassesLens);

  // Subtle optical axis line
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-5.8, BEAM_Y, 0),
    new THREE.Vector3(EYE_C.x + EYE_R + 0.1, BEAM_Y, 0)
  ]);
  const axisLine = new THREE.Line(
    axisGeo,
    new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.18, gapSize: 0.14, transparent: true, opacity: 0.6 })
  );
  axisLine.computeLineDistances();
  eyeGroup.add(axisLine);

  // Precision sliding carriage + detailed 3D objects
  const objCarrier = new THREE.Group();
  eyeGroup.add(objCarrier);
  const carriageBlock = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.68), anodizedMat);
  carriageBlock.position.y = 0.20;
  carriageBlock.castShadow = true;
  const carriageScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 16), brassMat);
  carriageScrew.rotation.x = Math.PI / 2;
  carriageScrew.position.set(0, 0.20, 0.38);
  const objPost = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.56, 18), stainlessMat);
  objPost.position.y = 0.56;
  objCarrier.add(carriageBlock, carriageScrew, objPost);

  // Multi-tier sculpted pine tree
  const treeModel = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.12, 0.44, 16),
    new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.02, color: 0x8d5b34, roughness: 0.88 })
  );
  trunk.position.y = 0.96;
  trunk.castShadow = true;
  const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x1e6b38, roughness: 0.72 });
  const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x268244, roughness: 0.68 });
  const pineMat3 = new THREE.MeshStandardMaterial({ color: 0x339e54, roughness: 0.64 });
  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.54, 18), pineMat1);
  tier1.position.y = 1.32; tier1.castShadow = true;
  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.50, 18), pineMat2);
  tier2.position.y = 1.62; tier2.castShadow = true;
  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 18), pineMat3);
  tier3.position.y = 1.92; tier3.castShadow = true;
  treeModel.add(trunk, tier1, tier2, tier3);
  objCarrier.add(treeModel);

  // Machined glowing arrow
  const arrowModel = new THREE.Group();
  const arrShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 1.0, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35, roughness: 0.28, clearcoat: 0.6 })
  );
  arrShaft.position.y = 1.24; arrShaft.castShadow = true;
  const arrCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 20), brassMat);
  arrCollar.position.y = 1.74;
  const arrTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.46, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x4ade80, emissive: 0x166534, emissiveIntensity: 0.38, roughness: 0.24, clearcoat: 0.6 })
  );
  arrTip.position.y = 1.98; arrTip.castShadow = true;
  arrowModel.add(arrShaft, arrCollar, arrTip);
  objCarrier.add(arrowModel);

  // Beveled 3D star shape (shared with Mode 4 wall star)
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.25 : 0.62;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starObjGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 });
  starObjGeo.center();
  const starModel = new THREE.Mesh(
    starObjGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.38, roughness: 0.22, metalness: 0.25, clearcoat: 0.7 })
  );
  starModel.position.y = 1.48;
  starModel.rotation.y = Math.PI / 2;
  starModel.castShadow = true;
  objCarrier.add(starModel);

  // Focus point glowing marker
  const focusMarker = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowSpriteTex, color: 0xfef08a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  focusMarker.scale.set(0.32, 0.32, 1);
  eyeGroup.add(focusMarker);

  function drawRetinaTexture(blurPx, imgScale) {
    const ctx = retinaCtx;
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = '#1f0c18';
    ctx.fillRect(0, 0, 512, 512);

    // Rich fundus gradient with faint retinal blood vessels
    const rg = ctx.createRadialGradient(256, 256, 16, 256, 256, 250);
    rg.addColorStop(0, 'rgba(244, 114, 182, 0.26)');
    rg.addColorStop(0.55, 'rgba(136, 42, 68, 0.18)');
    rg.addColorStop(1, 'rgba(18, 8, 16, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle radiating capillary arcs from optic disc edge
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 72, 92, 0.20)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const yOff = (i - 2.5) * 58;
      ctx.beginPath();
      ctx.moveTo(460, 256);
      ctx.quadraticCurveTo(320, 256 + yOff * 0.9, 120, 256 + yOff * 1.45);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(256, 256);
    const s = Math.max(0.28, Math.min(1.05, imgScale)) * 2;
    ctx.scale(s, -s);
    if (blurPx > 0.2) ctx.filter = `blur(${Math.min(18, blurPx * 1.7).toFixed(1)}px)`;
    if (state.eyeObject === 'tree') {
      ctx.fillStyle = '#925224';
      ctx.fillRect(-10, -68, 20, 48);
      ctx.fillStyle = '#22a34c';
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(-48, -28); ctx.lineTo(48, -28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#34c759';
      ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(-36, 2); ctx.lineTo(36, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(-24, 30); ctx.lineTo(24, 30); ctx.closePath(); ctx.fill();
    } else if (state.eyeObject === 'arrow') {
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(-12, -70, 24, 96);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(-34, 22); ctx.lineTo(34, 22); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 26 : 64;
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    retinaTex.needsUpdate = true;
  }

  function updateEyeMode() {
    treeModel.visible = state.eyeObject === 'tree';
    arrowModel.visible = state.eyeObject === 'arrow';
    starModel.visible = state.eyeObject === 'star';

    const lvl = LEVELS[state.eyeLightLevel];
    const mm = pupilMm(lvl.L);
    const pupilHalf = 0.09 + ((mm - 2) / 6) * 0.25;
    const barH = 0.85 - pupilHalf;
    irisTop.scale.y = barH / 0.55;
    irisBot.scale.y = barH / 0.55;
    irisTop.position.y = pupilHalf + barH / 2;
    irisBot.position.y = -(pupilHalf + barH / 2);

    const xObj = LENS_X - state.eyeDist;
    objCarrier.position.set(xObj, 0, 0);

    const hTop = 0.72;
    const hBot = -0.68;

    const idealPower = (1 / state.eyeDist) + (1 / D_RETINA);
    const basePower = state.eyeAutoFocus ? idealPower : state.eyeManualPower;
    const visionErr = state.eyeVision === 'myopia' ? 0.16 : state.eyeVision === 'hyperopia' ? -0.16 : 0;
    const eyePower = basePower + visionErr;

    const dVertex = LENS_X - GLASSES_X;
    let glassesPower = 0;
    if (state.eyeGlasses && state.eyeVision !== 'normal') {
      glassesPower = -visionErr / (1 - dVertex * visionErr);
    }
    glassesGroup.visible = state.eyeGlasses && state.eyeVision !== 'normal';
    glassesLensMat.color.setHex(state.eyeVision === 'myopia' ? 0xbae6fd : 0xfde68a);
    glassesLens.scale.set(state.eyeVision === 'myopia' ? 0.08 : 0.22, 1, 1);

    eyeLens.scale.x = 0.18 + Math.min(0.45, Math.max(0.05, (basePower - 0.42) * 0.75));

    // Mode 2 studio lighting
    hemiLight.intensity = 0.65;
    keyLight.intensity = 1.35;
    rimLight.intensity = 0.62;
    scene.environmentIntensity = 0.92;
    backdrop.uniforms.uTop.value.setHex(0x0b1322);
    backdrop.uniforms.uMid.value.setHex(0x16243d);
    backdrop.uniforms.uBot.value.setHex(0x070b14);
    backdrop.uniforms.uGlowStrength.value = 0.16;
    backdrop.uniforms.uGlowColor.value.setHex(0x38bdf8);

    eyeRays.clear();
    const traceEyeRay = (yObj, yAp, colorHex, opts = {}) => {
      const p0 = new THREE.Vector3(xObj, BEAM_Y + yObj, 0);
      let slope = (yAp - yObj) / (LENS_X - xObj);
      let curX = xObj;
      let curY = yObj;

      if (glassesGroup.visible) {
        const yAtG = curY + slope * (GLASSES_X - curX);
        const pG = new THREE.Vector3(GLASSES_X, BEAM_Y + yAtG, 0);
        eyeRays.addSegment(p0, pG, colorHex, { ...opts, bead: false });
        slope -= yAtG * glassesPower;
        curX = GLASSES_X;
        curY = yAtG;
        const yAtL = curY + slope * (LENS_X - curX);
        const pL = new THREE.Vector3(LENS_X, BEAM_Y + yAtL, 0);
        eyeRays.addSegment(pG, pL, colorHex, { ...opts, bead: true });
        slope -= yAtL * eyePower;
        curX = LENS_X;
        curY = yAtL;
      } else {
        const pL = new THREE.Vector3(LENS_X, BEAM_Y + yAp, 0);
        eyeRays.addSegment(p0, pL, colorHex, { ...opts, bead: true });
        slope -= yAp * eyePower;
        curX = LENS_X;
        curY = yAp;
      }

      const dx = 1, dy = slope;
      const fx = curX - EYE_C.x, fy = curY;
      const a = dx * dx + dy * dy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - RETINA_R * RETINA_R;
      const disc = b * b - 4 * a * c;
      const s = disc >= 0 ? (-b + Math.sqrt(disc)) / (2 * a) : D_RETINA;
      const pEnd = new THREE.Vector3(curX + s * dx, BEAM_Y + curY + s * dy, 0);
      eyeRays.addSegment(new THREE.Vector3(curX, BEAM_Y + curY, 0), pEnd, colorHex, { ...opts, bead: true });
      return { yEnd: pEnd.y - BEAM_Y, slope, curX, curY };
    };

    const aps = [-pupilHalf * 0.78, 0, pupilHalf * 0.78];
    const topEndYs = [];
    aps.forEach((ap, i) => {
      const rT = traceEyeRay(hTop, ap, 0x4ade80, { radius: i === 1 ? 0.022 : 0.014, opacity: i === 1 ? 0.96 : 0.62, speed: 1.5, phase: i * 0.25 });
      traceEyeRay(hBot, ap, 0xfb923c, { radius: i === 1 ? 0.022 : 0.014, opacity: i === 1 ? 0.96 : 0.62, speed: 1.5, phase: i * 0.25 + 0.5 });
      topEndYs.push(rT.yEnd);
    });

    const spread = Math.abs(Math.max(...topEndYs) - Math.min(...topEndYs));
    const blurPx = spread * 28;
    const effPower = eyePower + (glassesGroup.visible ? glassesPower / (1 - dVertex * glassesPower) : 0);
    const invDi = effPower - (1 / state.eyeDist);
    const dImg = invDi > 0.05 ? 1 / invDi : 99;
    const imgFocusX = LENS_X + Math.min(4.2, dImg);
    focusMarker.position.set(imgFocusX, BEAM_Y, 0);
    focusMarker.material.color.setHex(blurPx < 1.2 ? 0x4ade80 : 0xfbbf24);

    const imgScale = (D_RETINA / state.eyeDist) * 0.95;
    drawRetinaTexture(blurPx, imgScale);

    if (state.mode === 'eye') {
      const status = blurPx < 1.0 ? 'Sharp focus on retina' : imgFocusX < EYE_C.x + RETINA_R ? 'Focuses in FRONT of retina' : 'Focuses BEHIND retina';
      captionEl.textContent = state.eyeGlasses && state.eyeVision !== 'normal'
        ? `Corrective ${state.eyeVision === 'myopia' ? 'concave (diverging)' : 'convex (converging)'} lens bends rays so the upside-down image lands sharply on the retina!`
        : `${status}: top of the ${state.eyeObject} lands at the bottom of the retina. Try moving the distance or changing pupil size!`;
      updateReadouts([
        ['Object distance', `${state.eyeDist.toFixed(1)} m`],
        ['Pupil opening', `${mm.toFixed(1)} mm`],
        ['Image focus', blurPx < 0.8 ? 'Sharp' : `Blur (${blurPx.toFixed(1)} px)`],
        ['Magnification', `${(D_RETINA / state.eyeDist).toFixed(2)}× (flipped)`]
      ]);
    }
  }

  /* ---------- Mode 3: Prism & Mirrors Scene ---------- */
  const prismGroup = new THREE.Group();
  scene.add(prismGroup);
  const prismRays = createRayPool(prismGroup, glowSpriteTex, 96);

  // Subtle spectrum caustic bounce light at prism exit face
  const causticLight = new THREE.PointLight(0xffffff, 0, 5.5, 1.5);
  causticLight.position.set(1.2, 0.9, 0.6);
  prismGroup.add(causticLight);

  // Laser-etched 1024px calibrated protractor mat on bench
  const protractorTex = makeProtractorTexture(maxAniso);
  const protractorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(3.25, 72),
    new THREE.MeshBasicMaterial({ map: protractorTex, transparent: true, depthWrite: false })
  );
  protractorMesh.rotation.x = -Math.PI / 2;
  protractorMesh.position.y = 0.015;
  prismGroup.add(protractorMesh);

  // Precision machined ray box / laser diode emitter
  const emitterGroup = new THREE.Group();
  prismGroup.add(emitterGroup);
  const emitterBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.54, 0.72), anodizedMat);
  emitterBody.position.set(0, BEAM_Y, 0);
  emitterBody.castShadow = true;
  emitterGroup.add(emitterBody);
  // Machined cooling fins on top
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.68), stainlessMat);
    fin.position.set(i * 0.16, BEAM_Y + 0.31, 0);
    emitterGroup.add(fin);
  }
  // Tiny emerald power LED
  const powerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  powerLed.position.set(-0.34, BEAM_Y + 0.14, 0.365);
  emitterGroup.add(powerLed);
  // Precision brass aperture barrel + glowing emission lens
  const emitterBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 24), brassMat);
  emitterBarrel.rotation.z = Math.PI / 2;
  emitterBarrel.position.set(0.62, BEAM_Y, 0);
  emitterGroup.add(emitterBarrel);
  const emitterNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.105, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 2.0 })
  );
  emitterNozzle.rotation.z = Math.PI / 2;
  emitterNozzle.position.set(0.71, BEAM_Y, 0);
  emitterGroup.add(emitterNozzle);
  const emitterStand = createOpticalPostStand(0.46, BEAM_Y - 0.34, anodizedMat, stainlessMat);
  emitterGroup.add(emitterStand);

  // Precision rotary turntable at origin
  const turntable = new THREE.Group();
  prismGroup.add(turntable);
  const discBase = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.50, 0.12, 56), anodizedMat);
  discBase.position.y = 0.06;
  discBase.receiveShadow = true;
  discBase.castShadow = true;
  turntable.add(discBase);
  const discBevel = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.025, 10, 56), stainlessMat);
  discBevel.rotation.x = Math.PI / 2;
  discBevel.position.y = 0.12;
  turntable.add(discBevel);
  const discTopPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.24, 0.02, 48),
    new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.72, metalness: 0.25 })
  );
  discTopPad.position.y = 0.13;
  turntable.add(discTopPad);

  // High-grade crystalline optical flint glass material
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2e6ff,
    transparent: true,
    opacity: 0.22,
    roughness: 0.02,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    reflectivity: 1.0,
    ior: 1.56,
    envMapIntensity: 2.5,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const glassEdgeMat = new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34 });

  // Beveled Equilateral Glass Prism
  const triR = 1.48;
  const triShape = new THREE.Shape();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = Math.cos(a) * triR;
    const y = Math.sin(a) * triR;
    if (i === 0) triShape.moveTo(x, y); else triShape.lineTo(x, y);
  }
  triShape.closePath();
  const prismGeo = new THREE.ExtrudeGeometry(triShape, { depth: 2.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 });
  prismGeo.rotateX(Math.PI / 2);
  prismGeo.translate(0, BEAM_Y + 1.02, 0);
  const prismMesh = new THREE.Mesh(prismGeo, glassMat);
  prismMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(prismGeo, 28), glassEdgeMat));
  // Subtle brass base clamp resting prism securely on turntable
  const prismTopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.05, 24), anodizedMat);
  prismTopCap.position.y = BEAM_Y + 1.08;
  turntable.add(prismMesh);

  // First-surface optical mirror in precision aluminum cradle
  const mirrorMesh = new THREE.Group();
  const mirrorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.98, 2.74),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.025, metalness: 1.0, envMapIntensity: 2.0 })
  );
  mirrorGlass.position.y = BEAM_Y;
  mirrorGlass.castShadow = true;
  const mirrorBack = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.10, 2.86), anodizedMat);
  mirrorBack.position.set(0.11, BEAM_Y, 0);
  mirrorBack.castShadow = true;
  const mirrorTrimTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 2.88), stainlessMat);
  mirrorTrimTop.position.set(0.05, BEAM_Y + 1.05, 0);
  const mirrorTrimBot = mirrorTrimTop.clone();
  mirrorTrimBot.position.y = BEAM_Y - 1.05;
  mirrorMesh.add(mirrorGlass, mirrorBack, mirrorTrimTop, mirrorTrimBot);
  turntable.add(mirrorMesh);

  // Beveled rectangular optical glass block
  const blockShape = new THREE.Shape();
  blockShape.moveTo(-0.775, -1.375);
  blockShape.lineTo(0.775, -1.375);
  blockShape.lineTo(0.775, 1.375);
  blockShape.lineTo(-0.775, 1.375);
  blockShape.closePath();
  const blockGeo = new THREE.ExtrudeGeometry(blockShape, { depth: 1.96, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 });
  blockGeo.rotateX(Math.PI / 2);
  blockGeo.translate(0, BEAM_Y + 0.98, 0);
  const blockMesh = new THREE.Mesh(blockGeo, glassMat);
  blockMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(blockGeo, 28), glassEdgeMat));
  turntable.add(blockMesh);

  // Biconvex lens in precision anodized collar
  const convexMesh = new THREE.Group();
  const convexGlass = new THREE.Mesh(new THREE.SphereGeometry(1.12, 40, 28), glassMat);
  convexGlass.scale.set(0.32, 1.05, 1.25);
  const convexRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 12, 48), anodizedMat);
  convexRing.rotation.y = Math.PI / 2;
  convexRing.scale.set(1.06, 0.95, 1.0);
  convexMesh.position.y = BEAM_Y;
  convexMesh.add(convexGlass, convexRing);
  turntable.add(convexMesh);

  // Beveled biconcave lens
  const concShape = new THREE.Shape();
  concShape.moveTo(-0.34, -1.25);
  concShape.quadraticCurveTo(-0.08, 0, -0.34, 1.25);
  concShape.lineTo(0.34, 1.25);
  concShape.quadraticCurveTo(0.08, 0, 0.34, -1.25);
  concShape.closePath();
  const concGeo = new THREE.ExtrudeGeometry(concShape, { depth: 1.98, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3 });
  concGeo.rotateX(Math.PI / 2);
  concGeo.translate(0, BEAM_Y + 0.99, 0);
  const concaveMesh = new THREE.Mesh(concGeo, glassMat);
  concaveMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(concGeo, 28), glassEdgeMat));
  turntable.add(concaveMesh);

  // Soft glowing focal point marker
  const focalDot = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowSpriteTex, color: 0xfef08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  focalDot.scale.set(0.46, 0.46, 1);
  prismGroup.add(focalDot);

  function getRotatedPoly(basePts, rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return basePts.map((p) => ({ x: p.x * c + p.z * s, z: -p.x * s + p.z * c }));
  }

  function tracePolyRay(orig, dir, poly, nGlass, colorHex, opts = {}) {
    let curO = { ...orig };
    let curD = v2Norm(dir);
    let inside = pointInPoly(curO, poly);
    let firstStats = null;
    let totalInternal = false;

    for (let bounce = 0; bounce < 5; bounce++) {
      let best = null;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const hit = intersectRaySeg(curO, curD, a, b);
        if (hit && (!best || hit.t < best.t)) best = hit;
      }
      if (!best) {
        const end = v2Add(curO, v2Scale(curD, 6.2));
        prismRays.addSegment(
          new THREE.Vector3(curO.x, BEAM_Y, curO.z),
          new THREE.Vector3(end.x, BEAM_Y, end.z),
          colorHex,
          { ...opts, arrow: bounce > 0, arrowAt: 0.78 }
        );
        break;
      }
      prismRays.addSegment(
        new THREE.Vector3(curO.x, BEAM_Y, curO.z),
        new THREE.Vector3(best.point.x, BEAM_Y, best.point.z),
        colorHex,
        { ...opts, bead: bounce === 0 || !inside }
      );
      prismRays.addFlare(new THREE.Vector3(best.point.x, BEAM_Y, best.point.z), colorHex, 0.24, 0.36);
      if (state.prismNormals && opts.drawNormal && bounce < 2) {
        const nA = v2Add(best.point, v2Scale(best.normal, -0.75));
        const nB = v2Add(best.point, v2Scale(best.normal, 0.75));
        prismRays.addSegment(
          new THREE.Vector3(nA.x, BEAM_Y, nA.z),
          new THREE.Vector3(nB.x, BEAM_Y, nB.z),
          0x38bdf8,
          { dashed: true, opacity: 0.7 }
        );
      }
      const n1 = inside ? nGlass : 1.0;
      const n2 = inside ? 1.0 : nGlass;
      const res = refractDir(curD, best.normal, n1, n2);
      if (bounce === 0) {
        firstStats = {
          thetaI: Math.acos(Math.min(1, res.cosI)) * (180 / Math.PI),
          thetaT: res.tir ? null : Math.acos(Math.min(1, res.cosT)) * (180 / Math.PI)
        };
      }
      if (res.tir) totalInternal = true;
      else inside = !inside;
      curO = v2Add(best.point, v2Scale(res.dir, 0.008));
      curD = res.dir;
    }
    return { firstStats, totalInternal };
  }

  function updatePrismMode() {
    prismMesh.visible = state.prismEl === 'prism';
    mirrorMesh.visible = state.prismEl === 'mirror';
    blockMesh.visible = state.prismEl === 'block';
    convexMesh.visible = state.prismEl === 'convex';
    concaveMesh.visible = state.prismEl === 'concave';
    protractorMesh.visible = state.prismProtractor;
    focalDot.visible = false;

    const isLens = state.prismEl === 'convex' || state.prismEl === 'concave';
    const rotRad = isLens ? 0 : (state.prismRotation * Math.PI) / 180;
    turntable.rotation.y = rotRad;
    emitterGroup.position.set(-4.35, 0, state.prismBeamOffset);

    const monoHex = wavelengthToHex(state.prismWavelength);
    emitterNozzle.material.color.setHex(state.prismSpectrum === 'white' ? 0xfef9c3 : monoHex);
    emitterNozzle.material.emissive.setHex(state.prismSpectrum === 'white' ? 0xfde047 : monoHex);
    causticLight.color.setHex(state.prismSpectrum === 'white' ? 0xffe8c2 : monoHex);
    causticLight.intensity = 1.8;

    // Dramatic darkroom-lab lighting so optical glass reflections and rainbow beams pop!
    hemiLight.intensity = 0.42;
    keyLight.intensity = 0.92;
    rimLight.intensity = 0.72;
    scene.environmentIntensity = 0.88;
    backdrop.uniforms.uTop.value.setHex(0x070d18);
    backdrop.uniforms.uMid.value.setHex(0x111c30);
    backdrop.uniforms.uBot.value.setHex(0x04070e);
    backdrop.uniforms.uGlowStrength.value = 0.14;
    backdrop.uniforms.uGlowColor.value.setHex(0x38bdf8);

    prismRays.clear();
    const startO = { x: -3.62, z: state.prismBeamOffset };
    const startD = { x: 1, z: 0 };

    const wavelengths = state.prismSpectrum === 'white'
      ? [680, 620, 580, 535, 495, 455, 415]
      : [state.prismWavelength];

    let readouts = [];
    const critDeg = Math.asin(Math.min(1, 1 / state.prismN)) * (180 / Math.PI);

    if (state.prismEl === 'prism' || state.prismEl === 'block') {
      const basePoly = state.prismEl === 'prism'
        ? Array.from({ length: 3 }, (_, i) => {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
            return { x: Math.cos(a) * triR, z: Math.sin(a) * triR };
          })
        : [
            { x: -0.775, z: -1.375 },
            { x:  0.775, z: -1.375 },
            { x:  0.775, z:  1.375 },
            { x: -0.775, z:  1.375 }
          ];
      const poly = getRotatedPoly(basePoly, rotRad);
      let midStats = null;
      let anyTir = false;

      if (state.prismSpectrum === 'white') {
        let best = null;
        for (let i = 0; i < poly.length; i++) {
          const hit = intersectRaySeg(startO, startD, poly[i], poly[(i + 1) % poly.length]);
          if (hit && (!best || hit.t < best.t)) best = hit;
        }
        if (best) {
          prismRays.addSegment(
            new THREE.Vector3(startO.x, BEAM_Y, startO.z),
            new THREE.Vector3(best.point.x, BEAM_Y, best.point.z),
            0xffffff,
            { radius: 0.036, speed: 1.5 }
          );
          prismRays.addFlare(new THREE.Vector3(best.point.x, BEAM_Y, best.point.z), 0xffffff, 0.44, 0.72);
          if (state.prismNormals) {
            const nA = v2Add(best.point, v2Scale(best.normal, -0.75));
            const nB = v2Add(best.point, v2Scale(best.normal, 0.75));
            prismRays.addSegment(new THREE.Vector3(nA.x, BEAM_Y, nA.z), new THREE.Vector3(nB.x, BEAM_Y, nB.z), 0x38bdf8, { dashed: true, opacity: 0.7 });
          }
          wavelengths.forEach((wl, idx) => {
            const nWl = dispersionIndex(state.prismN, wl);
            const res = refractDir(startD, best.normal, 1.0, nWl);
            if (idx === 3) {
              midStats = {
                thetaI: Math.acos(Math.min(1, res.cosI)) * (180 / Math.PI),
                thetaT: res.tir ? null : Math.acos(Math.min(1, res.cosT)) * (180 / Math.PI)
              };
            }
            const innerO = v2Add(best.point, v2Scale(res.dir, 0.008));
            const traced = tracePolyRay(innerO, res.dir, poly, nWl, wavelengthToHex(wl), { radius: 0.019, opacity: 0.92, coreMix: 0.08, speed: 1.4, phase: idx * 0.1 });
            if (traced.totalInternal) anyTir = true;
          });
        } else {
          prismRays.addSegment(new THREE.Vector3(startO.x, BEAM_Y, startO.z), new THREE.Vector3(4.5, BEAM_Y, startO.z), 0xffffff, { radius: 0.032 });
        }
      } else {
        const nWl = dispersionIndex(state.prismN, state.prismWavelength);
        const traced = tracePolyRay(startO, startD, poly, nWl, monoHex, { radius: 0.03, drawNormal: true, speed: 1.5 });
        midStats = traced.firstStats;
        anyTir = traced.totalInternal;
      }

      readouts = [
        ['Index n', state.prismN.toFixed(2)],
        ['Incident θᵢ', midStats ? `${midStats.thetaI.toFixed(1)}°` : 'Miss'],
        ['Refracted θₜ', midStats && midStats.thetaT != null ? `${midStats.thetaT.toFixed(1)}°` : '—'],
        ['Critical θc', `${critDeg.toFixed(1)}°${anyTir ? ' (TIR!)' : ''}`]
      ];
      if (state.mode === 'prism') {
        captionEl.textContent = anyTir
          ? `Total internal reflection! Inside the glass the ray hits steeper than the critical angle (${critDeg.toFixed(1)}°), so it bounces like a mirror—just like fiber optics.`
          : state.prismEl === 'prism' && state.prismSpectrum === 'white'
            ? 'Dispersion: violet bends more than red inside glass, so white light fans into a full rainbow spectrum!'
            : state.prismEl === 'block'
              ? 'Parallel glass slab: the beam bends toward the normal going in, then bends right back parallel going out (lateral shift).'
              : `Snell's law: n₁·sin(θᵢ) = n₂·sin(θₜ). Rotate the ${state.prismEl} or change index n to bend the beam!`;
      }
    } else if (state.prismEl === 'mirror') {
      const baseSeg = [{ x: 0, z: -1.38 }, { x: 0, z: 1.38 }];
      const seg = getRotatedPoly(baseSeg, rotRad);
      const hit = intersectRaySeg(startO, startD, seg[0], seg[1]);
      const beamCol = state.prismSpectrum === 'white' ? 0xfef08a : monoHex;
      if (hit) {
        prismRays.addSegment(new THREE.Vector3(startO.x, BEAM_Y, startO.z), new THREE.Vector3(hit.point.x, BEAM_Y, hit.point.z), beamCol, { radius: 0.032, arrow: true, arrowAt: 0.55 });
        const ref = reflectDir(startD, hit.normal);
        const end = v2Add(hit.point, v2Scale(ref, 5.2));
        prismRays.addSegment(new THREE.Vector3(hit.point.x, BEAM_Y, hit.point.z), new THREE.Vector3(end.x, BEAM_Y, end.z), beamCol, { radius: 0.032, arrow: true, arrowAt: 0.65 });
        prismRays.addFlare(new THREE.Vector3(hit.point.x, BEAM_Y, hit.point.z), beamCol, 0.45, 0.72);
        if (state.prismNormals) {
          const nEnd = v2Add(hit.point, v2Scale(hit.normal, 2.2));
          prismRays.addSegment(new THREE.Vector3(hit.point.x, BEAM_Y, hit.point.z), new THREE.Vector3(nEnd.x, BEAM_Y, nEnd.z), 0x38bdf8, { dashed: true, opacity: 0.85 });
        }
        const thetaI = Math.acos(Math.min(1, Math.max(-1, -v2Dot(startD, hit.normal)))) * (180 / Math.PI);
        readouts = [
          ['Law', 'θᵢ = θᵣ'],
          ['Incident θᵢ', `${thetaI.toFixed(1)}°`],
          ['Reflected θᵣ', `${thetaI.toFixed(1)}°`],
          ['Deviation', `${(180 - 2 * thetaI).toFixed(1)}°`]
        ];
        if (state.mode === 'prism') {
          captionEl.textContent = `Law of reflection: incoming angle (${thetaI.toFixed(1)}°) equals reflected angle (${thetaI.toFixed(1)}°), measured from the blue normal line.`;
        }
      } else {
        prismRays.addSegment(new THREE.Vector3(startO.x, BEAM_Y, startO.z), new THREE.Vector3(4.5, BEAM_Y, startO.z), beamCol, { radius: 0.03 });
        readouts = [['Law', 'θᵢ = θᵣ'], ['Hit', 'Miss'], ['Beam', 'Unblocked'], ['Action', 'Rotate mirror']];
      }
    } else {
      const isConvex = state.prismEl === 'convex';
      const fMag = Math.max(1.2, 2.0 / Math.max(0.25, state.prismN - 1.0));
      const f = isConvex ? fMag : -fMag;
      const beamCol = state.prismSpectrum === 'white' ? 0xfef08a : monoHex;
      const offsets = [-0.92, -0.46, 0, 0.46, 0.92];
      offsets.forEach((zOff, i) => {
        const z = zOff + state.prismBeamOffset * 0.35;
        if (Math.abs(z) > 1.2) return;
        const pIn = new THREE.Vector3(-3.62, BEAM_Y, z);
        const pLens = new THREE.Vector3(0, BEAM_Y, z);
        prismRays.addSegment(pIn, pLens, beamCol, { radius: 0.022, speed: 1.5, phase: i * 0.12 });
        const slope = -z / f;
        const dir = v2Norm({ x: 1, z: slope });
        const pOut = new THREE.Vector3(dir.x * 4.8, BEAM_Y, z + dir.z * 4.8);
        prismRays.addSegment(pLens, pOut, beamCol, { radius: 0.022, arrow: true, arrowAt: 0.72, speed: 1.5, phase: i * 0.12 + 0.4 });
        if (!isConvex) {
          const pVirt = new THREE.Vector3(f, BEAM_Y, 0);
          prismRays.addSegment(pLens, pVirt, 0x38bdf8, { dashed: true, opacity: 0.65 });
        }
      });
      focalDot.visible = true;
      focalDot.position.set(f, BEAM_Y, 0);
      focalDot.material.color.setHex(isConvex ? 0xfef08a : 0x38bdf8);

      readouts = [
        ['Lens type', isConvex ? 'Convex (+)' : 'Concave (−)'],
        ['Focal length', `${f.toFixed(2)} m`],
        ['Index n', state.prismN.toFixed(2)],
        ['Focus', isConvex ? 'Real (yellow)' : 'Virtual (blue)']
      ];
      if (state.mode === 'prism') {
        captionEl.textContent = isConvex
          ? `Convex lens bends parallel rays inward so they cross at the real focal point F = ${f.toFixed(2)} m—just like your eye's lens and a magnifying glass!`
          : `Concave lens spreads parallel rays outward as if they came from the virtual focus F = ${f.toFixed(2)} m—used to correct nearsightedness!`;
      }
    }

    if (state.mode === 'prism') updateReadouts(readouts);
  }

  /* ---------- Mode 4: Photorealistic Color & Rods/Cones 3D Shelf Scene ---------- */
  const colorGroup = new THREE.Group();
  scene.add(colorGroup);

  // Tactile matte plaster wall + wainscot molding + lower wall
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.94,
    metalness: 0
  });
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(16.0, 8.2, 0.3), wallMat);
  wallMesh.position.set(0, 2.3, -1.65);
  wallMesh.receiveShadow = true;
  colorGroup.add(wallMesh);

  const lowerWall = new THREE.Mesh(
    new THREE.BoxGeometry(16.0, 3.0, 0.32),
    new THREE.MeshStandardMaterial({
      map: lowerWallTex.map,
      bumpMap: lowerWallTex.bumpMap,
      bumpScale: 0.014,
      color: 0x766c5f,
      roughness: 0.95,
      metalness: 0
    })
  );
  lowerWall.position.set(0, -1.0, -1.62);
  lowerWall.receiveShadow = true;
  colorGroup.add(lowerWall);

  // Subtle wood chair-rail molding strip separating wall and wainscot
  const railTrim = new THREE.Mesh(
    new THREE.BoxGeometry(16.0, 0.14, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x52483c, roughness: 0.72, metalness: 0.02 })
  );
  railTrim.position.set(0, 0.42, -1.58);
  railTrim.receiveShadow = true;
  colorGroup.add(railTrim);

  // Thick walnut floating shelf + wrought-iron L-brackets underneath
  const shelfMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: woodTex.roughnessMap,
    roughness: 0.62,
    metalness: 0.04
  });
  const shelfMesh = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.34, 2.45), shelfMat);
  shelfMesh.position.set(0, 0.56, -0.48);
  shelfMesh.receiveShadow = true;
  shelfMesh.castShadow = true;
  colorGroup.add(shelfMesh);
  const SHELF_TOP = 0.73;

  // Two matte black forged L-brackets holding the shelf
  [-3.8, 3.8].forEach((bx) => {
    const vert = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.09), anodizedMat);
    vert.position.set(bx, -0.05, -1.44);
    const horiz = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 1.35), anodizedMat);
    horiz.position.set(bx, 0.34, -0.82);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 1.15), anodizedMat);
    brace.position.set(bx, 0.06, -0.96);
    brace.rotation.x = Math.PI * 0.22;
    colorGroup.add(vert, horiz, brace);
  });

  // Sculpted real Apple (LatheGeometry with stem cavity & calyx dimple + waxy clearcoat!)
  const appleGroup = new THREE.Group();
  appleGroup.position.set(-3.0, SHELF_TOP, -0.4);
  const applePts = [
    new THREE.Vector2(0.0, 0.06),
    new THREE.Vector2(0.12, 0.01),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.49, 0.14),
    new THREE.Vector2(0.56, 0.38),
    new THREE.Vector2(0.57, 0.64),
    new THREE.Vector2(0.49, 0.87),
    new THREE.Vector2(0.32, 0.99),
    new THREE.Vector2(0.14, 0.96),
    new THREE.Vector2(0.05, 0.85),
    new THREE.Vector2(0.0, 0.83)
  ];
  const appleMesh = new THREE.Mesh(
    new THREE.LatheGeometry(applePts, 40),
    new THREE.MeshPhysicalMaterial({
      map: appleTex.map,
      bumpMap: appleTex.bumpMap,
      bumpScale: 0.005,
      color: 0xffffff,
      roughness: 0.30,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16
    })
  );
  appleMesh.castShadow = true;
  appleMesh.receiveShadow = true;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.84, 0),
    new THREE.Vector3(0.02, 1.02, 0.01),
    new THREE.Vector3(0.11, 1.18, -0.02)
  ]);
  const stemMesh = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 12, 0.028, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x523117, roughness: 0.9 })
  );
  stemMesh.castShadow = true;
  appleGroup.add(appleMesh, stemMesh);
  addContactShadow(colorGroup, contactShadowTex, -3.0, SHELF_TOP, -0.4, 1.35, 1.25, 0.68);
  colorGroup.add(appleGroup);

  // Curved organic botanical leaf resting naturally on shelf
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-0.70, 0);
  leafShape.quadraticCurveTo(-0.18, 0.44, 0.70, 0);
  leafShape.quadraticCurveTo(-0.18, -0.44, -0.70, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 16);
  // Gently bend the leaf along X and cup across Z for organic 3D curvature
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i);
    const y = lp.getY(i);
    const archZ = 0.08 * Math.cos(x * 2.1) - 0.14 * (y * y);
    lp.setZ(i, archZ);
  }
  leafGeo.computeVertexNormals();
  leafGeo.rotateX(-Math.PI * 0.43);
  const leafMesh = new THREE.Mesh(
    leafGeo,
    new THREE.MeshStandardMaterial({
      map: leafTex.map,
      bumpMap: leafTex.bumpMap,
      bumpScale: 0.022,
      roughness: 0.44,
      metalness: 0.02,
      side: THREE.DoubleSide
    })
  );
  leafMesh.position.set(-1.35, SHELF_TOP + 0.06, -0.22);
  leafMesh.rotation.set(0.06, 0.10, 0.08);
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  // Tiny leaf petiole stem
  const petiole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.022, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b6e24, roughness: 0.75 })
  );
  petiole.rotation.z = Math.PI / 2;
  petiole.position.set(-0.78, -0.02, 0.0);
  leafMesh.add(petiole);
  addContactShadow(colorGroup, contactShadowTex, -1.35, SHELF_TOP, -0.22, 1.55, 0.85, 0.56);
  colorGroup.add(leafMesh);

  // Hollow kiln-glazed cobalt-blue ceramic mug (LatheGeometry + TubeGeometry handle)
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0.35, SHELF_TOP, -0.45);
  const cupPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.41, 0.05),
    new THREE.Vector2(0.45, 0.52),
    new THREE.Vector2(0.47, 0.99),
    new THREE.Vector2(0.46, 1.04),
    new THREE.Vector2(0.41, 1.04),
    new THREE.Vector2(0.39, 0.96),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.0, 0.12)
  ];
  const cupMat = new THREE.MeshPhysicalMaterial({
    map: ceramicTex.map,
    bumpMap: ceramicTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.10
  });
  const cupBody = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 44), cupMat);
  cupBody.castShadow = true;
  cupBody.receiveShadow = true;
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.84, 0),
    new THREE.Vector3(0.72, 0.80, 0),
    new THREE.Vector3(0.76, 0.54, 0),
    new THREE.Vector3(0.68, 0.28, 0),
    new THREE.Vector3(0.41, 0.22, 0)
  ]);
  const cupHandle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 24, 0.068, 14, false), cupMat);
  cupHandle.castShadow = true;
  cupGroup.add(cupBody, cupHandle);
  addContactShadow(colorGroup, contactShadowTex, 0.35, SHELF_TOP, -0.45, 1.28, 1.18, 0.7);
  colorGroup.add(cupGroup);

  // Beveled matte-painted wooden star on plaster wall
  const wallStarGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 });
  wallStarGeo.center();
  const wallStar = new THREE.Mesh(
    wallStarGeo,
    new THREE.MeshStandardMaterial({ color: 0xefc628, roughness: 0.38, metalness: 0.08 })
  );
  wallStar.position.set(1.65, 2.85, -1.4);
  wallStar.castShadow = true;
  colorGroup.add(wallStar);

  // Sculpted camouflaged owl figurine (carefully luminance-matched to the plaster wall!)
  const owlGroup = new THREE.Group();
  owlGroup.position.set(3.05, SHELF_TOP, -0.65);
  const owlMat = new THREE.MeshStandardMaterial({
    map: owlTex.map,
    bumpMap: owlTex.bumpMap,
    bumpScale: 0.012,
    color: 0xf4f0e8,
    roughness: 0.96,
    metalness: 0,
    envMapIntensity: 0.18
  });
  const owlBodyPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.46, 0.22),
    new THREE.Vector2(0.50, 0.56),
    new THREE.Vector2(0.45, 0.92),
    new THREE.Vector2(0.34, 1.12),
    new THREE.Vector2(0.37, 1.32),
    new THREE.Vector2(0.34, 1.56),
    new THREE.Vector2(0.18, 1.69),
    new THREE.Vector2(0.0, 1.71)
  ];
  const owlBody = new THREE.Mesh(new THREE.LatheGeometry(owlBodyPts, 36), owlMat);
  owlBody.scale.set(1.0, 1.0, 0.84);
  owlBody.castShadow = true;
  owlBody.receiveShadow = true;

  // Folded side wings
  const wingGeo = new THREE.SphereGeometry(0.36, 20, 16);
  const wingL = new THREE.Mesh(wingGeo, owlMat);
  wingL.scale.set(0.38, 1.18, 0.68);
  wingL.position.set(-0.42, 0.68, 0.04);
  wingL.rotation.z = 0.14;
  wingL.castShadow = true;
  const wingR = wingL.clone();
  wingR.position.x = 0.42;
  wingR.rotation.z = -0.14;

  // Ear tufts
  const earGeo = new THREE.ConeGeometry(0.12, 0.28, 10);
  const earL = new THREE.Mesh(earGeo, owlMat);
  earL.position.set(-0.22, 1.72, 0.02); earL.rotation.z = 0.22;
  const earR = earL.clone();
  earR.position.x = 0.22; earR.rotation.z = -0.22;

  // Facial discs, beak & muted camouflaged eyes
  const owlAccentMat = new THREE.MeshStandardMaterial({ color: 0x8a847a, roughness: 0.9 });
  const owlEyeMat = new THREE.MeshStandardMaterial({ color: 0x7e796f, roughness: 0.65 });
  const discL = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 10, 20), owlAccentMat);
  discL.position.set(-0.14, 1.40, 0.28);
  const discR = discL.clone();
  discR.position.x = 0.14;
  const oEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), owlEyeMat);
  oEyeL.position.set(-0.14, 1.40, 0.27);
  const oEyeR = oEyeL.clone();
  oEyeR.position.x = 0.14;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 10), owlAccentMat);
  beak.rotation.x = Math.PI * 0.56;
  beak.position.set(0, 1.29, 0.36);

  owlGroup.add(owlBody, wingL, wingR, earL, earR, discL, discR, oEyeL, oEyeR, beak);
  addContactShadow(colorGroup, contactShadowTex, 3.05, SHELF_TOP, -0.65, 1.25, 1.15, 0.62);
  colorGroup.add(owlGroup);

  // Photography three-point shelf lighting
  const shelfSpot = new THREE.SpotLight(0xfff8ee, 38, 22, Math.PI * 0.48, 0.55, 1.1);
  shelfSpot.position.set(-1.6, 5.4, 5.6);
  shelfSpot.castShadow = true;
  shelfSpot.shadow.mapSize.set(1024, 1024);
  shelfSpot.shadow.bias = -0.0005;
  colorGroup.add(shelfSpot);

  const shelfFill = new THREE.DirectionalLight(0xd9e8ff, 0.52);
  shelfFill.position.set(5.5, 2.8, 4.2);
  colorGroup.add(shelfFill);

  // Offscreen linear HDR render target + fullscreen shader quad for Purkinje shift & Sobel edges
  const rtOptions = isWebGL2
    ? { type: THREE.HalfFloatType, samples: 0 }
    : { type: THREE.UnsignedByteType };
  const rt = new THREE.WebGLRenderTarget(1024, 600, rtOptions);
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postUniforms = {
    tScene: { value: rt.texture },
    uTexel: { value: new THREE.Vector2(1 / 1024, 1 / 600) },
    uMesopic: { value: 1.0 },
    uGain: { value: 0.96 },
    uBlur: { value: 0.0 },
    uGrain: { value: 0.0 },
    uEdgeMode: { value: 0.0 },
    uTime: { value: 0.0 }
  };
  const postQuad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: VISION_VERT, fragmentShader: VISION_FRAG, uniforms: postUniforms })
  );
  postScene.add(postQuad);

  function updateColorMode() {
    const lvl = LEVELS[state.colorLevel];
    const lightSpec = LIGHT_COLORS[state.colorLight];
    const m = Math.min(1, Math.max(0, (Math.log10(lvl.L) + 2) / 2.7)) ** 2;
    postUniforms.uMesopic.value = m;
    postUniforms.uGain.value = lvl.gain;
    postUniforms.uBlur.value = lvl.blur;
    postUniforms.uGrain.value = lvl.grain;
    postUniforms.uEdgeMode.value = state.colorView === 'edges' ? 1.0 : 0.0;

    const isWhite = state.colorLight === 'white';
    shelfSpot.color.setHex(lightSpec.hex);
    shelfSpot.intensity = isWhite ? 25 : 36;
    shelfFill.color.setHex(isWhite ? 0xd9e8ff : lightSpec.hex);
    shelfFill.intensity = isWhite ? 0.28 : 0.12;
    hemiLight.color.setHex(lightSpec.hex);
    hemiLight.intensity = isWhite ? 0.28 : 0.08;
    keyLight.intensity = 0.0;
    rimLight.intensity = isWhite ? 0.18 : 0.04;
    scene.environmentIntensity = isWhite ? 0.38 : 0.10;
    renderer.setClearColor(0x09101d, 1);

    if (state.mode === 'color') {
      const cap = state.colorView === 'edges'
        ? `Edge view (${lvl.name}): Sobel highlights where brightness changes sharply. Notice the gray owl blends into the wall!`
        : state.colorLight !== 'white'
          ? `${lightSpec.label} light only! Objects that don't reflect ${lightSpec.label.toLowerCase()} light look dark—a red apple looks nearly black under blue light.`
          : state.colorLevel <= 1
            ? `${lvl.name}: rods take over (Purkinje shift). The red apple turns dark first while blues and greens stay lighter, and grain appears!`
            : `${lvl.name}: cones see crisp colors. Try dragging brightness down to Starlight or toggling Edge View!`;
      captionEl.textContent = cap;
      updateReadouts([
        ['Brightness', `${lvl.icon} ${lvl.name}`],
        ['Vision cells', m < 0.1 ? 'Rods only' : m > 0.85 ? 'Cones' : 'Rods + Cones'],
        ['Light color', lightSpec.label],
        ['View', state.colorView === 'edges' ? 'Sobel edges' : 'Normal eye']
      ]);
    }
  }

  /* ---------- Projected 3D Labels ---------- */
  const LABELS = {
    path: [
      { pos: () => lampHead.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.58, 0)), text: 'Light source' },
      { pos: () => new THREE.Vector3(0.45, 2.22, 0), text: 'Ball' },
      { pos: () => new THREE.Vector3(3.45, 2.55, 0), text: 'Your eye' }
    ],
    eye: [
      { pos: () => new THREE.Vector3(LENS_X - state.eyeDist, 2.55, 0), text: 'Object' },
      { pos: () => new THREE.Vector3(0.18, 2.55, 0), text: 'Cornea' },
      { pos: () => new THREE.Vector3(0.7, 0.45, 0), text: 'Lens' },
      { pos: () => new THREE.Vector3(EYE_C.x + RETINA_R + 0.15, 2.65, 0), text: 'Retina (flipped)' }
    ],
    prism: [
      { pos: () => new THREE.Vector3(-4.2, 2.15, state.prismBeamOffset), text: 'Ray box' },
      { pos: () => new THREE.Vector3(0, 2.8, 0), text: () => state.prismEl.charAt(0).toUpperCase() + state.prismEl.slice(1) }
    ],
    color: [
      { pos: () => new THREE.Vector3(-3.0, 2.15, -0.4), text: 'Apple' },
      { pos: () => new THREE.Vector3(0.35, 2.15, -0.45), text: 'Blue cup' },
      { pos: () => new THREE.Vector3(1.65, 3.65, -1.4), text: 'Star' },
      { pos: () => new THREE.Vector3(3.05, 2.85, -0.65), text: 'Owl (camouflage)' }
    ]
  };

  let labelNodes = [];
  function rebuildLabels() {
    labelsHost.replaceChildren();
    labelNodes = [];
    if (!state.showLabels) return;
    const defs = LABELS[state.mode] || [];
    defs.forEach((def) => {
      const span = el('span', { class: 'sl-3d-label', text: typeof def.text === 'function' ? def.text() : def.text });
      labelsHost.append(span);
      labelNodes.push({ def, span });
    });
  }

  const tmpProj = new THREE.Vector3();
  function updateLabels() {
    if (!state.showLabels) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    labelNodes.forEach(({ def, span }) => {
      const text = typeof def.text === 'function' ? def.text() : def.text;
      if (span.textContent !== text) span.textContent = text;
      tmpProj.copy(def.pos()).project(camera);
      const visible = tmpProj.z > -1 && tmpProj.z < 1;
      span.style.opacity = visible ? '1' : '0';
      if (visible) {
        span.style.transform = `translate(-50%, -100%) translate(${(tmpProj.x * 0.5 + 0.5) * w}px, ${(-tmpProj.y * 0.5 + 0.5) * h}px)`;
      }
    });
  }

  /* ---------- Controls & Readouts Builders ---------- */
  function updateReadouts(pairs) {
    readoutsHost.replaceChildren(...pairs.map(([k, v]) =>
      el('div', { class: 'sl-optics-ro' },
        el('dt', { text: k }),
        el('dd', { text: v })
      )
    ));
  }

  function segRow(label, options, value, onSelect) {
    const btns = options.map(([val, text]) => {
      const b = el('button', {
        type: 'button',
        class: 'sl-optics-chip',
        'aria-pressed': String(val === value),
        text,
        onclick: () => {
          onSelect(val);
          btns.forEach((x, idx) => x.setAttribute('aria-pressed', String(options[idx][0] === val)));
        }
      });
      return b;
    });
    return el('div', { class: 'sl-optics-ctrl' },
      el('span', { class: 'sl-optics-ctrl-label', text: label }),
      el('div', { class: 'sl-optics-chips', role: 'group', 'aria-label': label }, ...btns)
    );
  }

  function sliderRow(label, min, max, step, value, format, onInput) {
    const valSpan = el('span', { class: 'sl-optics-val', text: format(value) });
    const input = el('input', {
      type: 'range',
      min,
      max,
      step,
      value,
      oninput: (e) => {
        const v = Number(e.target.value);
        valSpan.textContent = format(v);
        onInput(v);
      }
    });
    const labelId = `sl-opt-${Math.random().toString(36).slice(2, 7)}`;
    input.id = labelId;
    return el('div', { class: 'sl-optics-ctrl' },
      el('div', { class: 'sl-optics-ctrl-head' },
        el('label', { for: labelId, class: 'sl-optics-ctrl-label', text: label }),
        valSpan
      ),
      input
    );
  }

  function checkRow(label, checked, onChange) {
    const id = `sl-opt-ck-${Math.random().toString(36).slice(2, 7)}`;
    const input = el('input', {
      type: 'checkbox',
      id,
      checked: checked ? true : false,
      onchange: (e) => onChange(e.target.checked)
    });
    return el('label', { for: id, class: 'sl-optics-check' }, input, el('span', { text: label }));
  }

  function buildControlsForMode() {
    controlsHost.replaceChildren();
    const items = [];
    if (state.mode === 'path') {
      items.push(
        segRow('Experiment', [['on', 'Lamp on'], ['off', 'Dark closet'], ['beams', 'Eye beams']], state.pathMode, (v) => { state.pathMode = v; updatePathMode(); }),
        segRow('Object surface', [['matte', 'Red ball'], ['moon', 'Moon rock'], ['mirror', 'Mirror']], state.pathSurface, (v) => { state.pathSurface = v; updatePathMode(); }),
        sliderRow('Lamp brightness', 0, 5, 1, state.pathLightLevel, (v) => LEVELS[v].name, (v) => { state.pathLightLevel = v; updatePathMode(); }),
        sliderRow('Lamp angle', -50, 35, 1, state.pathLampAngle, (v) => `${v}°`, (v) => { state.pathLampAngle = v; updatePathMode(); })
      );
    } else if (state.mode === 'eye') {
      items.push(
        segRow('Object', [['tree', 'Tree'], ['arrow', 'Arrow'], ['star', 'Star']], state.eyeObject, (v) => { state.eyeObject = v; updateEyeMode(); }),
        sliderRow('Object distance', 1.7, 5.4, 0.1, state.eyeDist, (v) => `${v.toFixed(1)} m`, (v) => { state.eyeDist = v; updateEyeMode(); }),
        sliderRow('Room light (pupil)', 0, 5, 1, state.eyeLightLevel, (v) => `${pupilMm(LEVELS[v].L).toFixed(1)} mm`, (v) => { state.eyeLightLevel = v; updateEyeMode(); }),
        segRow('Eye shape', [['normal', 'Normal'], ['myopia', 'Nearsighted'], ['hyperopia', 'Farsighted']], state.eyeVision, (v) => {
          state.eyeVision = v;
          if (v === 'normal') state.eyeGlasses = false;
          buildControlsForMode();
          updateEyeMode();
        }),
        state.eyeVision !== 'normal'
          ? checkRow(state.eyeVision === 'myopia' ? 'Add concave glasses' : 'Add convex glasses', state.eyeGlasses, (v) => { state.eyeGlasses = v; updateEyeMode(); })
          : null,
        checkRow('Auto-focus eye lens', state.eyeAutoFocus, (v) => {
          state.eyeAutoFocus = v;
          buildControlsForMode();
          updateEyeMode();
        }),
        !state.eyeAutoFocus
          ? sliderRow('Manual lens power', 0.40, 1.15, 0.01, state.eyeManualPower, (v) => `${v.toFixed(2)} D`, (v) => { state.eyeManualPower = v; updateEyeMode(); })
          : null
      );
    } else if (state.mode === 'prism') {
      const isLens = state.prismEl === 'convex' || state.prismEl === 'concave';
      items.push(
        segRow('Optical piece', [['prism', 'Prism'], ['mirror', 'Mirror'], ['block', 'Block'], ['convex', 'Convex'], ['concave', 'Concave']], state.prismEl, (v) => {
          state.prismEl = v;
          buildControlsForMode();
          updatePrismMode();
        }),
        segRow('Light beam', [['white', 'White (rainbow)'], ['mono', 'Single color']], state.prismSpectrum, (v) => {
          state.prismSpectrum = v;
          buildControlsForMode();
          updatePrismMode();
        }),
        state.prismSpectrum === 'mono'
          ? sliderRow('Wavelength', 410, 690, 5, state.prismWavelength, (v) => `${v} nm`, (v) => { state.prismWavelength = v; updatePrismMode(); })
          : null,
        !isLens
          ? sliderRow('Piece rotation', -65, 65, 1, state.prismRotation, (v) => `${v}°`, (v) => { state.prismRotation = v; updatePrismMode(); })
          : null,
        sliderRow('Beam height/offset', -0.9, 0.9, 0.05, state.prismBeamOffset, (v) => `${v.toFixed(2)}`, (v) => { state.prismBeamOffset = v; updatePrismMode(); }),
        state.prismEl !== 'mirror'
          ? sliderRow('Material index (n)', 1.2, 2.42, 0.02, state.prismN, (v) => v >= 2.3 ? `${v.toFixed(2)} (diamond)` : v >= 1.48 && v <= 1.60 ? `${v.toFixed(2)} (glass)` : v >= 1.30 && v <= 1.36 ? `${v.toFixed(2)} (water)` : v.toFixed(2), (v) => { state.prismN = v; updatePrismMode(); })
          : null,
        el('div', { class: 'sl-optics-checks' },
          checkRow('Show normals', state.prismNormals, (v) => { state.prismNormals = v; updatePrismMode(); }),
          checkRow('Protractor', state.prismProtractor, (v) => { state.prismProtractor = v; updatePrismMode(); })
        )
      );
    } else if (state.mode === 'color') {
      items.push(
        sliderRow('Brightness (Purkinje)', 0, 5, 1, state.colorLevel, (v) => `${LEVELS[v].icon} ${LEVELS[v].name}`, (v) => { state.colorLevel = v; updateColorMode(); }),
        segRow('Light color', [['white', 'White'], ['red', 'Red'], ['green', 'Green'], ['blue', 'Blue']], state.colorLight, (v) => { state.colorLight = v; updateColorMode(); }),
        segRow('Brain view', [['eye', 'What you see'], ['edges', 'Edge view (Sobel)']], state.colorView, (v) => { state.colorView = v; updateColorMode(); })
      );
    }
    controlsHost.append(...items.filter(Boolean));
  }

  function setMode(mode, instantCam = false) {
    state.mode = mode;
    modeTabs.forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.opticsMode === mode)));
    pathGroup.visible = mode === 'path';
    eyeGroup.visible = mode === 'eye';
    prismGroup.visible = mode === 'prism';
    colorGroup.visible = mode === 'color';
    benchGroup.visible = mode !== 'color';
    backdrop.mesh.visible = mode !== 'color';

    if (mode === 'path') updatePathMode();
    else if (mode === 'eye') updateEyeMode();
    else if (mode === 'prism') updatePrismMode();
    else if (mode === 'color') updateColorMode();

    buildControlsForMode();
    rebuildLabels();
    moveCamera('default', instantCam);
  }

  modeTabs.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.opticsMode)));
  viewButtons.forEach((btn) => btn.addEventListener('click', () => moveCamera(btn.dataset.opticsCam)));
  if (labelToggleBtn) {
    labelToggleBtn.addEventListener('click', () => {
      state.showLabels = !state.showLabels;
      labelToggleBtn.setAttribute('aria-pressed', String(state.showLabels));
      rebuildLabels();
    });
  }

  setMode('path', true);

  function syncRenderTarget() {
    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);
    if (rt.width !== w || rt.height !== h) {
      rt.setSize(w, h);
      postUniforms.uTexel.value.set(1 / w, 1 / h);
    }
  }

  let elapsed = 0;
  let simLoop = null;
  function renderFrame(dt) {
    syncSize();
    elapsed += Math.min(dt, 0.05);

    if (camLerp) {
      camLerp.progress = Math.min(1, camLerp.progress + Math.min(dt, 0.05) * 3.2);
      const ease = 1 - (1 - camLerp.progress) ** 3;
      camera.position.lerpVectors(camLerp.fromPos, camLerp.toPos, ease);
      controls.target.lerpVectors(camLerp.fromTarget, camLerp.toTarget, ease);
      if (camLerp.progress >= 1) camLerp = null;
    }

    controls.update();

    if (state.mode === 'path') {
      coneMat.uniforms.uTime.value = elapsed;
      dustPoints.rotation.y = elapsed * 0.08;
      pathRays.animate(elapsed, state.animatePhotons);
    } else if (state.mode === 'eye') {
      eyeRays.animate(elapsed, state.animatePhotons);
    } else if (state.mode === 'prism') {
      prismRays.animate(elapsed, state.animatePhotons);
    }

    if (state.mode === 'color') {
      syncRenderTarget();
      postUniforms.uTime.value = elapsed;
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
    updateLabels();
  }

  if (window.SimKit && window.SimKit.loop) {
    simLoop = window.SimKit.loop(renderFrame, { el: canvas, maxDt: 0.05 });
  } else {
    let last = performance.now();
    const tick = (now) => {
      renderFrame((now - last) / 1000);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  document.addEventListener('creation-app-resize', () => { syncSize(); });
  window.addEventListener('beforeunload', () => {
    simLoop?.stop();
    rt.dispose();
    envRT.dispose();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initOpticsLab);
else initOpticsLab();
