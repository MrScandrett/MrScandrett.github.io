// CAD Camera Controls: the 3D bust for judging surfaces, and the matcap painter.
// Loaded by lessons/3d-design/cad-and-printing/cad-camera-controls.html
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

function hasWebGL() {
  try {
    const probe = document.createElement('canvas');
    return !!(window.WebGLRenderingContext &&
      (probe.getContext('webgl') || probe.getContext('experimental-webgl')));
  } catch (_) { return false; }
}

const suzCanvas  = document.getElementById('suzanneCanvas');
const noWebGLMsg = document.getElementById('noWebGLMsg');
const drawCanvas = document.getElementById('matcapDrawCanvas');
const drawCtx    = drawCanvas.getContext('2d');
const statusEl   = document.getElementById('suzanneStatus');
const polyCountEl = document.getElementById('suzannePolyCount');
const refDetails = document.querySelector('.d3-original-reference');

let controls = null, matcapTex = null, matcapInitialized = false;

function createInspectionBust(mat) {
  const bust = new THREE.Group();
  const addPart = (geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    bust.add(m);
  };
  // Sculpted cranium, jaw, brow ridge, nose bridge, ears, and lathe pedestal for curved + creased normals.
  addPart(new THREE.SphereGeometry(0.95, 48, 36), [0, 0.28, -0.04], [0, 0, 0], [0.92, 1.05, 1.02]);
  addPart(new THREE.SphereGeometry(0.68, 36, 28), [0, -0.26, 0.24], [0.22, 0, 0], [0.85, 0.72, 0.88]);
  addPart(new THREE.TorusGeometry(0.54, 0.14, 18, 36, Math.PI * 0.88), [0, 0.42, 0.62], [0.22, 0, -Math.PI * 0.44 + Math.PI / 2], [1, 0.6, 0.8]);
  addPart(new THREE.ConeGeometry(0.21, 0.56, 24), [0, 0.12, 0.96], [0.35, 0, 0], [0.75, 1, 1.15]);
  addPart(new THREE.TorusGeometry(0.32, 0.09, 16, 32), [-0.9, 0.12, -0.05], [0, -0.35, 0], [0.7, 1.1, 0.55]);
  addPart(new THREE.TorusGeometry(0.32, 0.09, 16, 32), [0.9, 0.12, -0.05], [0, 0.35, 0], [0.7, 1.1, 0.55]);
  addPart(new THREE.SphereGeometry(0.18, 24, 18), [-0.34, 0.28, 0.84], [0, 0, 0], [1.1, 0.95, 0.7]);
  addPart(new THREE.SphereGeometry(0.18, 24, 18), [0.34, 0.28, 0.84], [0, 0, 0], [1.1, 0.95, 0.7]);
  const pts = [
    new THREE.Vector2(0.01, -1.25), new THREE.Vector2(0.86, -1.25),
    new THREE.Vector2(0.86, -1.08), new THREE.Vector2(0.56, -0.96),
    new THREE.Vector2(0.42, -0.78), new THREE.Vector2(0.46, -0.35),
    new THREE.Vector2(0.01, -0.35)
  ];
  addPart(new THREE.LatheGeometry(pts, 40), [0, 0, -0.05]);
  let poly = 0;
  bust.traverse(c => {
    if (c.isMesh) {
      c.geometry.computeVertexNormals();
      poly += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3;
    }
  });
  return { bust, poly };
}

function initMatcap3D() {
  if (matcapInitialized) return;
  matcapInitialized = true;
  if (!hasWebGL()) {
    suzCanvas.hidden = true;
    noWebGLMsg.hidden = false;
    statusEl.textContent = 'WebGL unavailable';
    return;
  }
  const { renderer, scene, camera, syncSize } = createScene(suzCanvas, {
    THREE,
    fov: 42,
    near: 0.1,
    far: 100,
    clearColor: 0x1a1a2e
  });
  camera.position.set(0, 0.1, 3.8);
  controls = new OrbitControls(camera, suzCanvas);
  controls.enableDamping   = true;
  controls.dampingFactor   = 0.07;
  controls.minDistance     = 1.8;
  controls.maxDistance     = 9;
  controls.autoRotate      = true;
  controls.autoRotateSpeed = 0.9;

  matcapTex = new THREE.CanvasTexture(drawCanvas);
  const matcapMat = new THREE.MeshMatcapMaterial({ matcap: matcapTex });
  const { bust, poly } = createInspectionBust(matcapMat);
  scene.add(bust);
  statusEl.textContent    = 'Drag to orbit · Scroll to zoom';
  polyCountEl.textContent = `${Math.round(poly).toLocaleString()} triangles`;

  window.SimKit.loop(() => {
    if (refDetails && !refDetails.open) return;
    syncSize();
    controls.update();
    renderer.render(scene, camera);
  }, { el: suzCanvas, maxDt: 0.05 });
}

if (!refDetails || refDetails.open) initMatcap3D();
else refDetails.addEventListener('toggle', () => { if (refDetails.open) initMatcap3D(); });

/* ════════════════════════════════════════════════════════════
   MATCAP PAINT ENGINE
════════════════════════════════════════════════════════════ */

/* ── Preset definitions ─────────────────────────────────── */
const PRESETS = [
  {
    name: 'Chrome',
    draw(ctx, w, h) {
      const cx = w * 0.5, cy = h * 0.5, r = w * 0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0,   '#ffffff');
      g.addColorStop(0.28,'#c8dcf4');
      g.addColorStop(0.62,'#507898');
      g.addColorStop(1,   '#060c18');
      ctx.fillStyle = g; ctx.fill();
      hilight(ctx, cx - r*0.3, cy - r*0.35, r*0.28, 'rgba(255,255,255,0.96)', 'rgba(255,255,255,0)');
    }
  },
  {
    name: 'Matte Clay',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx - r*0.22, cy - r*0.25, 0, cx, cy, r);
      g.addColorStop(0,   '#f0d4b4');
      g.addColorStop(0.5, '#c49060');
      g.addColorStop(1,   '#2e1408');
      ctx.fillStyle = g; ctx.fill();
      hilight(ctx, cx - r*0.22, cy - r*0.3, r*0.22, 'rgba(255,240,220,0.55)', 'rgba(255,240,220,0)');
    }
  },
  {
    name: 'Toon Blue',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx, cy, r*0.3, cx, cy, r);
      g.addColorStop(0,   '#4488ee');
      g.addColorStop(0.78,'#0e2d99');
      g.addColorStop(1,   '#020814');
      ctx.fillStyle = g; ctx.fill();
      hilight(ctx, cx - r*0.28, cy - r*0.32, r*0.21, 'rgba(255,255,255,1)', 'rgba(160,210,255,0)');
    }
  },
  {
    name: 'Neon',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      ctx.fillStyle = '#06020e'; ctx.fill();
      circ(ctx, cx, cy, r);
      const g1 = ctx.createRadialGradient(cx - r*0.2, cy + r*0.2, 0, cx, cy, r*0.85);
      g1.addColorStop(0, 'rgba(40,255,180,0.9)');
      g1.addColorStop(0.5,'rgba(10,80,120,0.35)');
      g1.addColorStop(1,  'rgba(0,0,0,0)');
      ctx.fillStyle = g1; ctx.fill();
      circ(ctx, cx, cy, r);
      const g2 = ctx.createRadialGradient(cx + r*0.22, cy - r*0.3, 0, cx, cy, r*0.7);
      g2.addColorStop(0, 'rgba(200,50,255,0.75)');
      g2.addColorStop(1,  'rgba(100,0,200,0)');
      ctx.fillStyle = g2; ctx.fill();
    }
  },
  {
    name: 'Gold',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx - r*0.15, cy - r*0.2, 0, cx, cy, r);
      g.addColorStop(0,   '#ffffb8');
      g.addColorStop(0.22,'#f0c040');
      g.addColorStop(0.58,'#966808');
      g.addColorStop(1,   '#180b00');
      ctx.fillStyle = g; ctx.fill();
      hilight(ctx, cx - r*0.15, cy - r*0.25, r*0.19, 'rgba(255,255,220,0.92)', 'rgba(255,255,180,0)');
    }
  },
  {
    name: 'Pearl',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx - r*0.1, cy - r*0.15, 0, cx, cy, r);
      g.addColorStop(0,   '#f8f4ff');
      g.addColorStop(0.38,'#cec0e8');
      g.addColorStop(0.72,'#9080c0');
      g.addColorStop(1,   '#160e28');
      ctx.fillStyle = g; ctx.fill();
      circ(ctx, cx, cy, r);
      const g2 = ctx.createRadialGradient(cx + r*0.12, cy + r*0.18, 0, cx, cy, r*0.55);
      g2.addColorStop(0, 'rgba(160,240,220,0.42)');
      g2.addColorStop(1,  'rgba(80,180,200,0)');
      ctx.fillStyle = g2; ctx.fill();
    }
  },
  {
    name: 'Obsidian',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0,   '#3a3850');
      g.addColorStop(0.4, '#1a1828');
      g.addColorStop(1,   '#010108');
      ctx.fillStyle = g; ctx.fill();
      hilight(ctx, cx - r*0.32, cy - r*0.38, r*0.16, 'rgba(255,255,255,0.7)', 'rgba(255,255,255,0)');
    }
  },
  {
    name: 'Warm Wax',
    draw(ctx, w, h) {
      const cx = w*0.5, cy = h*0.5, r = w*0.5;
      circ(ctx, cx, cy, r);
      const g = ctx.createRadialGradient(cx - r*0.2, cy - r*0.22, 0, cx + r*0.1, cy + r*0.1, r);
      g.addColorStop(0,   '#ffe8cc');
      g.addColorStop(0.35,'#e8885a');
      g.addColorStop(0.7, '#7c2808');
      g.addColorStop(1,   '#100300');
      ctx.fillStyle = g; ctx.fill();
      hilight(ctx, cx - r*0.2, cy - r*0.28, r*0.18, 'rgba(255,240,220,0.62)', 'rgba(255,200,150,0)');
    }
  },
];

/* helper: draw circle path */
function circ(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
}
/* helper: radial highlight spot */
function hilight(ctx, x, y, r, c0, c1) {
  circ(ctx, x, y, r);   // reuse path for gradient
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.fill();
}

/* ── Render preset to any canvas ctx ───────────────────── */
function renderPreset(ctx, preset, w, h) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  preset.draw(ctx, w, h);
  ctx.restore();
}

/* ── Load a preset onto the draw canvas ─────────────────── */
let currentPresetIdx = 0;

function loadPreset(idx) {
  currentPresetIdx = idx;
  const p = PRESETS[idx];
  renderPreset(drawCtx, p, drawCanvas.width, drawCanvas.height);
  if (matcapTex) matcapTex.needsUpdate = true;
  document.getElementById('presetName').textContent = p.name;
  document.querySelectorAll('.matcap-preset-thumb').forEach((el, i) =>
    el.classList.toggle('is-active', i === idx)
  );
}

/* ── Build preset thumbnail row ─────────────────────────── */
function buildPresets() {
  const container = document.getElementById('matcapPresets');
  PRESETS.forEach((preset, idx) => {
    const thumb = document.createElement('canvas');
    thumb.width  = 52;
    thumb.height = 52;
    thumb.className = 'matcap-preset-thumb';
    thumb.title     = preset.name;
    renderPreset(thumb.getContext('2d'), preset, 52, 52);
    thumb.addEventListener('click', () => {
      loadPreset(idx);
      if (controls) controls.autoRotate = true;
    });
    container.appendChild(thumb);
  });
}

buildPresets();
loadPreset(0);

/* ── Painting ───────────────────────────────────────────── */
let painting = false;
let lastPt   = null;

function canvasXY(e) {
  const rect = drawCanvas.getBoundingClientRect();
  const sx   = drawCanvas.width  / rect.width;
  const sy   = drawCanvas.height / rect.height;
  const cx   = e.touches ? e.touches[0].clientX : e.clientX;
  const cy   = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: (cx - rect.left) * sx, y: (cy - rect.top) * sy };
}

function inCircle(x, y) {
  const cx = drawCanvas.width  / 2;
  const cy = drawCanvas.height / 2;
  const r  = drawCanvas.width  / 2;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function paintAt(x, y) {
  const color = document.getElementById('brushColor').value;
  const size  = parseInt(document.getElementById('brushSize').value, 10);
  drawCtx.save();
  /* Clip to circle boundary */
  drawCtx.beginPath();
  drawCtx.arc(drawCanvas.width / 2, drawCanvas.height / 2, drawCanvas.width / 2, 0, Math.PI * 2);
  drawCtx.clip();
  drawCtx.lineWidth   = size;
  drawCtx.strokeStyle = color;
  drawCtx.lineCap     = 'round';
  drawCtx.lineJoin    = 'round';
  drawCtx.beginPath();
  if (lastPt) { drawCtx.moveTo(lastPt.x, lastPt.y); }
  else        { drawCtx.moveTo(x, y); }
  drawCtx.lineTo(x, y);
  drawCtx.stroke();
  drawCtx.restore();
  lastPt = { x, y };
  if (matcapTex) matcapTex.needsUpdate = true;
}

drawCanvas.addEventListener('mousedown', e => {
  painting = true;
  lastPt   = null;
  if (controls) controls.autoRotate = false;
  const p = canvasXY(e);
  if (inCircle(p.x, p.y)) paintAt(p.x, p.y);
});
drawCanvas.addEventListener('mousemove', e => {
  if (!painting) return;
  const p = canvasXY(e);
  if (inCircle(p.x, p.y)) paintAt(p.x, p.y);
});
drawCanvas.addEventListener('mouseup',    () => { painting = false; lastPt = null; });
drawCanvas.addEventListener('mouseleave', () => { painting = false; lastPt = null; });

drawCanvas.addEventListener('touchstart', e => {
  e.preventDefault();
  painting = true; lastPt = null;
  if (controls) controls.autoRotate = false;
  const p = canvasXY(e);
  if (inCircle(p.x, p.y)) paintAt(p.x, p.y);
}, { passive: false });
drawCanvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!painting) return;
  const p = canvasXY(e);
  if (inCircle(p.x, p.y)) paintAt(p.x, p.y);
}, { passive: false });
drawCanvas.addEventListener('touchend', () => { painting = false; lastPt = null; });

/* ── Brush UI controls ──────────────────────────────────── */
const brushDot      = document.getElementById('brushDot');
const brushSizeLbl  = document.getElementById('brushSizeLabel');
const colorSwatch   = document.getElementById('colorSwatch');
const brushColorPkr = document.getElementById('brushColor');

brushColorPkr.addEventListener('input', e => {
  colorSwatch.style.background = e.target.value;
  brushDot.style.background    = e.target.value;
});

colorSwatch.addEventListener('click', () => brushColorPkr.click());

document.getElementById('brushSize').addEventListener('input', e => {
  const sz = parseInt(e.target.value, 10);
  brushSizeLbl.textContent = sz + ' px';
  const vis = Math.min(sz, 40);
  brushDot.style.width  = vis + 'px';
  brushDot.style.height = vis + 'px';
});

document.getElementById('clearMatcap').addEventListener('click', () => {
  loadPreset(currentPresetIdx);
});

document.getElementById('fillMatcap').addEventListener('click', () => {
  const color = document.getElementById('brushColor').value;
  drawCtx.save();
  drawCtx.beginPath();
  drawCtx.arc(drawCanvas.width / 2, drawCanvas.height / 2, drawCanvas.width / 2, 0, Math.PI * 2);
  drawCtx.clip();
  drawCtx.fillStyle = color;
  drawCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
  drawCtx.restore();
  if (matcapTex) matcapTex.needsUpdate = true;
});

document.getElementById('downloadMatcap').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = drawCanvas.toDataURL('image/png');
  a.download = `matcap-${document.getElementById('presetName').textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
});
