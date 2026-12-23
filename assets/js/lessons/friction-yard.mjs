/* Friction Yard: the 3D view of the Ramp Lab in
 * lessons/engineering/mechanical-and-civil-design/friction-and-efficiency.html
 *
 * It runs no physics of its own. friction-and-efficiency.js steps the block (friction-core.js) and
 * calls every subscriber once a frame through window.FrictionRamp; this file only draws that state:
 * a hinged ramp on a sliding prop, a block and a ramp surface made of the chosen materials, the
 * friction-angle "ghost" ramp, a winch and rope, sparks and a heat streak where the block rubs, and
 * (Show forces) flat force arrows projected onto the scene, like the Simple Machines Lab yard.
 * Drag the ramp to tilt it (it sets the angle slider); drag the floor to orbit.
 */
import { THREE as T, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const root = document.querySelector('[data-fe-yard]');
const F = window.FrictionLab, R = window.FrictionRamp;

function openYard() {
  const canvas = root.querySelector('canvas');
  const $ = (id) => document.getElementById(id);
  const { renderer, scene, camera, syncSize } = createScene(canvas, { THREE: T, far: 80, maxDpr: 1.5, fov: 38 });
  const SKY = 0xd8d3c6;
  scene.background = new T.Color(SKY);
  scene.fog = new T.Fog(SKY, 9, 26);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene.add(new T.HemisphereLight(0xfff6e4, 0x6f7b86, 1.9));
  const sun = new T.DirectionalLight(0xffe7c2, 2.5);
  sun.position.set(-4, 7, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: 1, far: 20 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xbfd6ff, 0.6);
  fill.position.set(5, 3, -4);
  scene.add(fill);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 2.4;
  controls.maxDistance = 9;
  controls.maxPolarAngle = Math.PI * 0.49;

  /* ───────── procedural textures (no image downloads) ───────── */
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function texture(w, h, paint, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const speckle = (g, w, h, base, dots, n, size) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.25 + rnd() * 0.5; g.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd())); }
    g.globalAlpha = 1;
  };
  const TEX = {
    wood: texture(512, 128, (g, w, h) => {
      g.fillStyle = '#b57a42'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 1) {
        const k = Math.sin(y * 0.21 + Math.sin(y * 0.05) * 3) * 0.5 + 0.5;
        g.fillStyle = `rgba(${90 + k * 40},${50 + k * 25},${20 + k * 12},${0.18 + k * 0.22})`;
        g.fillRect(0, y, w, 1);
      }
      for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(80,42,14,.35)'; g.lineWidth = 1; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 8 - 4, w * .6, y + rnd() * 8 - 4, w, y + rnd() * 6 - 3); g.stroke(); }
      g.fillStyle = 'rgba(70,36,12,.5)'; g.beginPath(); g.ellipse(w * .68, h * .45, 14, 5, 0, 0, Math.PI * 2); g.fill();
    }),
    concrete: texture(256, 256, (g, w, h) => speckle(g, w, h, '#8f908c', ['#6f716d', '#b5b6b1', '#7d7f7a'], 2400, 2.2), [1, 1]),
    floor: texture(512, 512, (g, w, h) => {
      speckle(g, w, h, '#a7a59d', ['#8d8b84', '#bdbab2', '#97958e'], 9000, 2);
      g.strokeStyle = 'rgba(70,70,66,.5)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
    }, [6, 6]),
    ice: texture(256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d9f3ff'); gr.addColorStop(1, '#9fd4ef');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rnd() * 40 - 20; y += rnd() * 30 - 15; g.lineTo(x, y); } g.stroke(); }
    }),
    snow: texture(256, 128, (g, w, h) => speckle(g, w, h, '#f4f8fb', ['#dfe8f0', '#ffffff', '#cfdbe6'], 3000, 2.5)),
    steel: texture(512, 64, (g, w, h) => {
      g.fillStyle = '#9aa3ab'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y++) { g.fillStyle = `rgba(${rnd() > .5 ? 255 : 40},${rnd() > .5 ? 255 : 40},${rnd() > .5 ? 255 : 50},${rnd() * .12})`; g.fillRect(0, y, w, 1); }
    }),
    grease: texture(512, 64, (g, w, h) => {
      g.fillStyle = '#8d8a7a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(214,160,40,${.12 + rnd() * .2})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 50, 4 + rnd() * 8, 0, 0, Math.PI * 2); g.fill(); }
    }),
    rubber: texture(128, 128, (g, w, h) => {
      g.fillStyle = '#26282b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#17181a'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 7, h);
    }),
    pegboard: texture(256, 256, (g, w, h) => {
      g.fillStyle = '#c9a777'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5c4426'; for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) { g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill(); }
    }, [5, 2]),
    ruler: texture(64, 512, (g, w, h) => {
      g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1c2430'; g.font = 'bold 15px ui-monospace, Menlo, monospace'; g.textAlign = 'right';
      for (let i = 0; i <= 20; i++) {
        const y = h - (i / 20) * h, big = i % 5 === 0;
        g.fillRect(0, Math.min(h - 3, y - 1), big ? 30 : 16, 3);
        if (big && i) g.fillText((i / 10).toFixed(1), w - 4, y + 16);
      }
    })
  };

  const mat = (o) => new T.MeshStandardMaterial(o);
  const SURF = {
    ice: { board: mat({ map: TEX.ice, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.92 }), block: mat({ color: 0xcfeeff, roughness: 0.05, transparent: true, opacity: 0.78 }), name: 'ice block' },
    greased: { board: mat({ map: TEX.grease, roughness: 0.15, metalness: 0.75 }), block: mat({ map: TEX.steel, color: 0xd8dde2, roughness: 0.25, metalness: 0.85 }), name: 'steel block' },
    ski: { board: mat({ map: TEX.snow, roughness: 0.95 }), block: mat({ color: 0xd23b2e, roughness: 0.2, metalness: 0.1 }), name: 'waxed ski' },
    wood: { board: mat({ map: TEX.wood, roughness: 0.75 }), block: mat({ map: TEX.wood, color: 0xe0b98a, roughness: 0.7 }), name: 'wooden crate', crate: true },
    steel: { board: mat({ map: TEX.steel, roughness: 0.45, metalness: 0.85 }), block: mat({ map: TEX.steel, color: 0xb9c0c7, roughness: 0.45, metalness: 0.85 }), name: 'steel block' },
    rubber: { board: mat({ map: TEX.concrete, roughness: 1 }), block: mat({ map: TEX.rubber, roughness: 0.95 }), name: 'rubber block' }
  };
  const nearest = (mu) => F.SURFACES.reduce((a, b) => (Math.abs(b.mu - mu) < Math.abs(a.mu - mu) ? b : a)).id;

  /* ───────── the yard ───────── */
  const cube = new T.BoxGeometry(1, 1, 1);
  const flat = new Map();
  function box(parent, x, y, z, w, h, d, m) {
    if (typeof m === 'number') { if (!flat.has(m)) flat.set(m, mat({ color: m, roughness: 0.6 })); m = flat.get(m); }
    const b = new T.Mesh(cube, m); b.scale.set(w, h, d); b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true; parent.add(b); return b;
  }
  function cyl(parent, r, len, m, x, y, z, axis = 'z') {
    if (typeof m === 'number') { if (!flat.has(m)) flat.set(m, mat({ color: m, roughness: 0.4, metalness: 0.5 })); m = flat.get(m); }
    const c = new T.Mesh(new T.CylinderGeometry(r, r, len, 28), m);
    if (axis === 'z') c.rotation.x = Math.PI / 2; else if (axis === 'x') c.rotation.z = Math.PI / 2;
    c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; parent.add(c); return c;
  }
  const FRAME = 0x2f4e6a, YELLOW = 0xe7ac43, DARK = 0x33404a;

  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), mat({ map: TEX.floor, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // workshop wall: pegboard, a height ruler and a shelf of surface samples
  box(scene, 0, 1.6, -1.75, 9, 3.2, 0.08, mat({ map: TEX.pegboard, roughness: 0.85 }));
  box(scene, 0, 0.06, -1.68, 9, 0.12, 0.06, DARK);
  const ruler = box(scene, 1.75, 1.0, -1.69, 0.12, 2.0, 0.02, mat({ map: TEX.ruler, roughness: 0.6 }));
  ruler.castShadow = false;
  const shelf = new T.Group(); shelf.position.set(-2.55, 1.25, -1.5); scene.add(shelf);
  box(shelf, 0, 0, 0, 1.9, 0.04, 0.42, 0x8a6a45);
  for (const x of [-0.85, 0.85]) box(shelf, x, -0.14, -0.12, 0.04, 0.26, 0.14, DARK);
  const samples = {};
  F.SURFACES.forEach((s, i) => {
    const g = new T.Group(); g.position.set(-0.75 + i * 0.3, 0.02, 0); shelf.add(g);
    box(g, 0, 0.012, 0, 0.24, 0.024, 0.3, SURF[s.id].board);
    box(g, 0, 0.074, 0, 0.12, 0.1, 0.12, SURF[s.id].block);
    samples[s.id] = g;
  });
  // a work bench at the side, for scale
  const bench = new T.Group(); bench.position.set(2.9, 0, -0.6); scene.add(bench);
  box(bench, 0, 0.88, 0, 1.4, 0.06, 0.7, 0x9c7449);
  for (const x of [-0.62, 0.62]) for (const z of [-0.28, 0.28]) box(bench, x, 0.43, z, 0.06, 0.86, 0.06, DARK);
  box(bench, 0, 0.3, 0, 1.3, 0.03, 0.6, 0x7a5a38);

  /* the ramp: hinge at the bottom, prop posts on a floor rail at the top end */
  const HINGE = new T.Vector3(-1.2, 0.2, 0), LB = 2.6, BW = 0.72, BT = 0.06;
  box(scene, HINGE.x + 0.05, HINGE.y / 2, 0, 0.34, HINGE.y, BW + 0.16, FRAME);
  cyl(scene, 0.045, BW + 0.24, YELLOW, HINGE.x, HINGE.y, 0);
  box(scene, 0.15, 0.02, 0, 2.9, 0.04, 0.12, DARK);          // the rail the prop slides on
  for (const z of [-0.2, 0.2]) box(scene, 0.15, 0.045, z, 2.9, 0.012, 0.02, YELLOW);
  const tiltG = new T.Group(); tiltG.position.copy(HINGE); scene.add(tiltG);
  const body = box(tiltG, LB / 2, -BT / 2 - 0.008, 0, LB, BT, BW, FRAME);
  for (const z of [-1, 1]) box(tiltG, LB / 2, -0.006, z * (BW / 2 + 0.015), LB, 0.05, 0.03, 0x24405a);
  let surfaceMesh = box(tiltG, LB / 2, -0.004, 0, LB, 0.008, BW - 0.02, SURF.wood.board);
  box(tiltG, 0.03, 0.06, 0, 0.05, 0.12, BW - 0.06, 0x9fb3c8);             // the stop at the bottom
  // the winch at the top end
  const winchX = LB - 0.12;
  for (const z of [-1, 1]) box(tiltG, winchX, 0.12, z * 0.3, 0.1, 0.24, 0.03, DARK);
  const drum = new T.Group(); drum.position.set(winchX, 0.17, 0); tiltG.add(drum);
  cyl(drum, 0.07, 0.56, YELLOW, 0, 0, 0);
  for (const z of [-0.2, 0.2]) cyl(drum, 0.1, 0.02, DARK, 0, 0, z);
  box(drum, 0, 0.11, 0.33, 0.02, 0.16, 0.02, DARK);
  cyl(drum, 0.018, 0.12, 0xff9a3c, 0, 0.18, 0.37, 'x');
  const rope = box(tiltG, 1, 0.17, 0, 1, 0.022, 0.022, mat({ color: 0xff9a3c, roughness: 0.8 }));
  // prop posts
  const posts = [-1, 1].map((z) => {
    const g = new T.Group(); scene.add(g);
    const sleeve = box(g, 0, 0, z * 0.2, 0.09, 1, 0.09, FRAME);
    const inner = cyl(g, 0.026, 1, 0xc7d0d8, 0, 0, z * 0.2, 'y');
    box(g, 0, 0.035, z * 0.2, 0.18, 0.03, 0.14, DARK);
    return { g, sleeve, inner };
  });
  const cap = box(scene, 0, 0, 0, 0.08, 0.04, BW - 0.04, DARK);

  /* friction-angle ghost: the steepest ramp this pair of surfaces can hold on */
  const ghost = new T.Group(); ghost.position.copy(HINGE); scene.add(ghost);
  const ghostGeo = new T.BoxGeometry(LB, 0.004, BW);
  ghostGeo.translate(LB / 2, 0.01, 0);
  ghost.add(new T.Mesh(ghostGeo, new T.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide })));
  ghost.add(new T.LineSegments(new T.EdgesGeometry(ghostGeo), new T.LineBasicMaterial({ color: 0xff8a1c, transparent: true, opacity: 0.85 })));

  /* protractor arc for θ, on the front face */
  const arcMat = new T.MeshBasicMaterial({ color: 0x1c2430, side: T.DoubleSide });
  const arc = new T.Mesh(new T.BufferGeometry(), arcMat);
  arc.position.set(HINGE.x, HINGE.y, BW / 2 + 0.06); scene.add(arc);
  let arcDeg = -1;

  /* the block */
  const blockG = new T.Group(); tiltG.add(blockG);
  const blockMesh = box(blockG, 0, 0.5, 0, 1, 1, 1, SURF.wood.block);
  const battens = new T.Group(); blockG.add(battens);
  for (const z of [-0.505, 0.505]) {
    for (const y of [0.08, 0.92]) box(battens, 0, y, z, 1.01, 0.12, 0.03, 0x8c5a2c);
    box(battens, 0, 0.5, z, 1.12, 0.1, 0.03, 0x8c5a2c).rotation.z = 0.72;
  }
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 256; labelCanvas.height = 128;
  const labelTex = new T.CanvasTexture(labelCanvas); labelTex.colorSpace = T.SRGBColorSpace;
  const label = new T.Mesh(new T.PlaneGeometry(0.62, 0.31), new T.MeshBasicMaterial({ map: labelTex, transparent: true }));
  label.position.set(0, 0.5, 0.53); blockG.add(label);
  let labelMass = -1;
  function paintLabel(m) {
    const g = labelCanvas.getContext('2d');
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(16,24,34,.82)'; g.beginPath(); g.roundRect(18, 22, 220, 84, 18); g.fill();
    g.fillStyle = '#fff3dc'; g.font = 'bold 54px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(m + ' kg', 128, 66);
    labelTex.needsUpdate = true;
  }
  // heat: a glowing patch where the block rubs, and a streak along the path it rubbed
  const glowMat = new T.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
  const patch = new T.Mesh(new T.PlaneGeometry(1, 1), glowMat);
  patch.rotation.x = -Math.PI / 2; patch.position.y = 0.004; blockG.add(patch);
  const streakMat = glowMat.clone();
  const streak = new T.Mesh(new T.PlaneGeometry(1, 1), streakMat);
  streak.rotation.x = -Math.PI / 2; streak.position.y = 0.003; tiltG.add(streak);
  const heatLight = new T.PointLight(0xff6a2a, 0, 1.2, 2); blockG.add(heatLight);

  // sparks: a fixed pool of points, recycled
  const MAXS = 160;
  const sparkPos = new Float32Array(MAXS * 3).fill(-50), sparkVel = new Float32Array(MAXS * 3), sparkLife = new Float32Array(MAXS);
  const sparkGeo = new T.BufferGeometry(); sparkGeo.setAttribute('position', new T.BufferAttribute(sparkPos, 3));
  const sparks = new T.Points(sparkGeo, new T.PointsMaterial({ color: 0xffa040, size: 0.035, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending }));
  sparks.frustumCulled = false; scene.add(sparks);
  let nextSpark = 0, sparksAlive = 0;

  /* ───────── overlay: labels always, force arrows on request ───────── */
  const NS = 'http://www.w3.org/2000/svg';
  const overlay = document.createElementNS(NS, 'svg');
  overlay.classList.add('fe-yard-overlay'); overlay.setAttribute('aria-hidden', 'true');
  canvas.after(overlay);
  const readout = root.querySelector('.fe-yard-readout');
  const forcesBtn = root.querySelector('[data-fe-yard-forces]');
  let forcesOn = false;
  const COL = { weight: '#ff5a4f', normal: '#47c6ff', friction: '#ffd23f', pull: '#3ee08f', downhill: '#ff9fd0' };
  const tmp = new T.Vector3();
  const toScreen = (p) => { tmp.copy(p).project(camera); return [(tmp.x + 1) / 2 * canvas.clientWidth, (1 - tmp.y) / 2 * canvas.clientHeight]; };
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); overlay.appendChild(e); return e; };
  function text(x, y, s, color, anchor = 'middle') {
    const w = s.length * 3.7 + 6;
    x = Math.min(canvas.clientWidth - w, Math.max(w, x)); y = Math.min(canvas.clientHeight - 10, Math.max(12, y));
    el('text', { x, y, fill: color, 'text-anchor': anchor, 'dominant-baseline': 'middle' }).textContent = s;
  }
  function vector(at, dir, newtons, weight, color, s, { head = false, dashed = false } = {}) {
    if (newtons < 0.05) return;
    const len = Math.min(1.5, Math.max(0.12, 0.85 * newtons / weight));
    const far = at.clone().addScaledVector(dir, head ? -len : len);
    const [ax, ay] = toScreen(head ? far : at), [bx, by] = toScreen(head ? at : far);
    const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, k = dashed ? 7 : 10;
    el('line', { x1: ax, y1: ay, x2: bx - ux * k * 0.8, y2: by - uy * k * 0.8, stroke: color, 'stroke-width': dashed ? 2.5 : 4, 'stroke-linecap': 'round', ...(dashed ? { 'stroke-dasharray': '6 5' } : {}) });
    el('path', { d: `M${bx} ${by}L${bx - ux * k * 1.6 - uy * k} ${by - uy * k * 1.6 + ux * k}L${bx - ux * k * 1.6 + uy * k} ${by - uy * k * 1.6 - ux * k}Z`, fill: color });
    const [px, py] = head ? [ax, ay] : [bx, by], sx = head ? -ux : ux, sy = head ? -uy : uy;
    if (s) text(px + sx * (14 + Math.abs(sx) * s.length * 3.6), py + sy * 14, s, color);
  }
  const V = (x, y, z = 0) => new T.Vector3(x, y, z);
  const N = (f) => (f < 10 ? f.toFixed(1) : Math.round(f)) + ' N';
  const row = (c, name, v) => `<li><i style="background:${c}"></i>${name}: <b>${v}</b></li>`;

  /* ───────── per-frame update from the shared state ───────── */
  let last = null, surfaceId = '', hb = 0.15, blockH = 0.3;
  function update(p, f, dt) {
    const st = R.state, th = p.angle * F.DEG;
    tiltG.rotation.z = th;
    // materials follow the surface pair
    const sid = SURF[$('fe-surface').value] ? $('fe-surface').value : nearest(p.muS);
    if (sid !== surfaceId) {
      surfaceId = sid;
      surfaceMesh.material = SURF[sid].board;
      blockMesh.material = SURF[sid].block;
      battens.visible = !!SURF[sid].crate;
      for (const [id, g] of Object.entries(samples)) { g.position.y = id === sid ? 0.07 : 0.02; }
      root.dataset.surface = sid;
    }
    // block size grows with mass (same density), and its label
    const k = Math.cbrt(p.mass / 2);
    const bl = sid === 'ski' ? 0.56 * Math.min(1.3, k) : 0.36 * k, bh = sid === 'ski' ? 0.09 * k : 0.32 * k, bd = sid === 'ski' ? 0.2 * Math.min(1.3, k) : 0.36 * k;
    blockMesh.scale.set(bl, bh, bd); blockMesh.position.y = bh / 2;
    battens.scale.set(bl, bh, bd);
    hb = bl / 2; blockH = bh;
    if (labelMass !== p.mass) { labelMass = p.mass; paintLabel(p.mass); }
    label.position.set(0, bh / 2, bd / 2 + 0.006);
    label.scale.setScalar(Math.min(bl / 0.62, bh / 0.31 * 1.6, 0.9));
    patch.scale.set(bl, bd, 1);
    const travel = LB - 0.32 - 2 * hb - 0.06;
    const along = 0.06 + hb + (st.s / F.RAMP_LENGTH) * travel;
    blockG.position.set(along, 0, 0);
    // rope to the winch while pulling
    const ropeOn = R.ropeShown();
    rope.visible = ropeOn;
    if (ropeOn) { const a = along + hb, b = winchX - 0.07; rope.position.set((a + b) / 2, Math.min(0.17, bh * 0.55), 0); rope.scale.x = Math.max(0.01, b - a); }
    drum.rotation.z = -(st.s / 0.07);
    // prop posts under the top end, sliding along the rail
    const reach = 0.92 * LB;
    const px = HINGE.x + reach * Math.cos(th), py = HINGE.y + reach * Math.sin(th) - BT / Math.max(0.3, Math.cos(th)) - 0.02;
    for (const { g, sleeve, inner } of posts) {
      g.position.x = px;
      const sh = Math.min(0.34, py); sleeve.scale.y = sh; sleeve.position.y = sh / 2;
      inner.scale.y = Math.max(0.01, py); inner.position.y = py / 2;
    }
    cap.position.set(px, py + 0.02, 0); cap.rotation.z = th;
    // ghost ramp at ρ
    const rho = F.frictionAngle(p.muS);
    ghost.visible = rho < 75;
    ghost.rotation.z = rho * F.DEG;
    if (Math.abs(arcDeg - p.angle) > 0.01) {
      arcDeg = p.angle;
      arc.geometry.dispose();
      arc.geometry = new T.RingGeometry(0.5, 0.525, 48, 1, 0, Math.max(0.0001, th));
    }
    // heat
    const heat = st.heat || 0, moving = st.v > 0;
    const glow = 1 - Math.exp(-heat / 14);
    glowMat.opacity = Math.min(0.9, glow * 0.75 + (moving ? 0.25 : 0));
    heatLight.intensity = moving ? 0.5 + glow * 1.5 : glow * 0.6;
    heatLight.position.set(0, 0.05, 0);
    const from = 0.06 + hb + (Math.min(st.start, st.s) / F.RAMP_LENGTH) * travel, to = 0.06 + hb + (Math.max(st.start, st.s) / F.RAMP_LENGTH) * travel;
    streak.visible = heat > 0.05 && to - from > 0.01;
    streak.position.x = (from + to) / 2; streak.scale.set(to - from, bd * 0.9, 1);
    streakMat.opacity = Math.min(0.55, glow * 0.5);
    // sparks
    if (moving && f.kinetic > 0 && dt > 0) {
      const n = Math.min(8, Math.ceil(f.kinetic * st.v / 3));
      const dir = st.mode === 'pull' ? -1 : 1; // sparks trail behind the motion
      for (let i = 0; i < n; i++) {
        if (rnd() > 0.7) continue;
        const j = nextSpark; nextSpark = (nextSpark + 1) % MAXS;
        const w = blockG.localToWorld(V((rnd() - 0.5) * bl, 0.01, (rnd() > 0.5 ? 1 : -1) * bd / 2 * (0.6 + rnd() * 0.45)));
        sparkPos[j * 3] = w.x; sparkPos[j * 3 + 1] = w.y; sparkPos[j * 3 + 2] = w.z;
        sparkVel[j * 3] = Math.cos(th) * dir * (0.3 + rnd() * 0.6); sparkVel[j * 3 + 1] = 0.4 + rnd() * 0.9; sparkVel[j * 3 + 2] = (rnd() - 0.5) * 0.8;
        sparkLife[j] = 0.45 + rnd() * 0.3;
      }
    }
    sparksAlive = 0;
    if (dt > 0) {
      for (let j = 0; j < MAXS; j++) {
        if (sparkLife[j] <= 0) continue;
        sparkLife[j] -= dt;
        if (sparkLife[j] <= 0) { sparkPos[j * 3 + 1] = -50; continue; }
        sparksAlive++;
        sparkVel[j * 3 + 1] -= 3.5 * dt;
        sparkPos[j * 3] += sparkVel[j * 3] * dt; sparkPos[j * 3 + 1] += sparkVel[j * 3 + 1] * dt; sparkPos[j * 3 + 2] += sparkVel[j * 3 + 2] * dt;
      }
      sparkGeo.attributes.position.needsUpdate = true;
    }
    last = { p, f };
    render();
  }

  function drawOverlay() {
    overlay.replaceChildren();
    const w = canvas.clientWidth, h = canvas.clientHeight;
    overlay.setAttribute('viewBox', `0 0 ${w} ${h}`);
    overlay.style.height = h + 'px';
    if (!last) return;
    const { p, f } = last, st = R.state, th = p.angle * F.DEG;
    tiltG.updateMatrixWorld(true);
    // θ beside the arc, ρ at the ghost's far end, and the height the block has gained
    const [ax, ay] = toScreen(V(HINGE.x + 0.62 * Math.cos(th / 2), HINGE.y + 0.62 * Math.sin(th / 2), BW / 2 + 0.06));
    text(ax + 18, ay, `θ = ${p.angle.toFixed(1).replace(/\.0$/, '')}°`, '#1c2430', 'start');
    if (ghost.visible) {
      const r = F.frictionAngle(p.muS) * F.DEG;
      const [gx, gy] = toScreen(V(HINGE.x + LB * Math.cos(r), HINGE.y + LB * Math.sin(r) + 0.02, -BW / 2));
      text(gx, gy - 12, `ρ = ${F.frictionAngle(p.muS).toFixed(1)}°: slips if steeper`, '#b4560b');
    }
    const rise = st.s * Math.sin(th);
    if (rise > 0.02 && !forcesOn) {
      const base = blockG.localToWorld(V(hb, 0, BW / 2 + 0.02)).clone();
      const startY = HINGE.y + (0.06 + 2 * hb) * Math.sin(th);
      const [x1, y1] = toScreen(V(base.x + 0.12, startY, base.z)), [x2, y2] = toScreen(V(base.x + 0.12, base.y, base.z));
      el('path', { d: `M${x1} ${y1}L${x2} ${y2}M${x1 - 6} ${y1}L${x1 + 6} ${y1}M${x2 - 6} ${y2}L${x2 + 6} ${y2}`, stroke: '#1c2430', 'stroke-width': 1.8, fill: 'none' });
      text(x1 + 10, (y1 + y2) / 2, `raised ${rise.toFixed(2)} m`, '#1c2430', 'start');
    }
    if (!forcesOn) return;
    const up = V(Math.cos(th), Math.sin(th)), out = V(-Math.sin(th), Math.cos(th)), DOWN = V(0, -1);
    const centre = blockG.localToWorld(V(0, blockH / 2, 0)), contact = blockG.localToWorld(V(0, 0.005, 0));
    const W = f.weight;
    vector(centre, DOWN, W, W, COL.weight, 'Weight ' + N(W));
    vector(contact, out, f.normal, W, COL.normal, 'Ramp pushes back ' + N(f.normal), { head: false });
    if (p.angle > 0.4) vector(centre, up.clone().negate(), f.downhill, W, COL.downhill, '', { dashed: true });
    let fr, frName;
    if (st.mode === 'pull') { fr = -f.kinetic; frName = 'Sliding friction'; }
    else if (st.mode === 'slide' && st.v > 0) { fr = f.kinetic; frName = 'Sliding friction'; }
    else { fr = Math.min(f.downhill, f.maxStatic); frName = 'Grip'; }
    vector(blockG.localToWorld(V(fr > 0 ? -hb : hb, 0.01, 0)), fr > 0 ? up : up.clone().negate(), Math.abs(fr), W, COL.friction, `${frName} ${N(Math.abs(fr))}`);
    let pullRow = '';
    if (st.mode === 'pull') {
      const pf = F.pullForce(p);
      vector(blockG.localToWorld(V(hb, blockH * 0.55, 0)), up, pf, W, COL.pull, 'Rope ' + N(pf));
      pullRow = row(COL.pull, 'Rope pull', N(pf));
    }
    const sum = st.mode === 'pull'
      ? `Rope = gravity down the slope + sliding friction = ${N(f.downhill)} + ${N(f.kinetic)} = ${N(F.pullForce(p))}.`
      : f.holds
        ? `Grip has ${N(f.maxStatic)} to give and only needs ${N(f.downhill)}: it holds.`
        : `Gravity down the slope (${N(f.downhill)}) beats the grip (${N(f.maxStatic)}): it slides.`;
    readout.innerHTML = `<strong>Forces</strong><ul>${row(COL.weight, 'Weight', N(W))}${row(COL.normal, 'Normal force', N(f.normal))}${row(COL.downhill, 'Gravity down the slope', N(f.downhill))}${row(COL.friction, frName, N(Math.abs(fr)))}${pullRow}</ul><p>${sum}</p>`;
  }

  let moving = false, dragPointer = null;
  controls.addEventListener('start', () => { moving = true; });
  controls.addEventListener('end', () => { moving = false; render(); });
  function render() { syncSize(moving || dragPointer !== null); renderer.render(scene, camera); drawOverlay(); }

  function frame() {
    const narrow = canvas.clientWidth < 520;
    if (forcesOn) { controls.target.set(0.1, 0.62, 0); camera.position.set(0.1, 0.75, narrow ? 4.6 : 3.1); }
    else { controls.target.set(0.15, 0.55, 0); camera.position.set(narrow ? 2.3 : 1.55, narrow ? 1.6 : 1.3, narrow ? 4.1 : 2.75); }
    controls.update(); render();
  }
  forcesBtn.addEventListener('click', () => {
    forcesOn = !forcesOn;
    forcesBtn.setAttribute('aria-pressed', String(forcesOn));
    readout.hidden = !forcesOn;
    frame();
  });
  root.querySelector('[data-fe-yard-view]').addEventListener('click', frame);
  controls.addEventListener('change', render);

  // drag the ramp to tilt it: where the pointer ray crosses the ramp's own plane sets the angle
  const ray = new T.Raycaster(), ptr = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3();
  const tilt = $('fe-tilt');

  function pointerAngle(e) {
    const r = canvas.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ptr, camera);
    return ray;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (dragPointer !== null || e.isPrimary === false) return;
    pointerAngle(e);
    if (!ray.intersectObjects([tiltG, ...posts.map((q) => q.g), cap], true).length) return;
    dragPointer = e.pointerId; controls.enabled = false; canvas.setPointerCapture(e.pointerId);
    root.classList.add('is-dragging');
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (dragPointer !== e.pointerId) return;
    pointerAngle(e);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    const deg = Math.atan2(hit.y - HINGE.y, Math.max(0.05, hit.x - HINGE.x)) / F.DEG;
    const v = Math.round(Math.min(+tilt.max, Math.max(+tilt.min, deg)) * 2) / 2;
    if (+tilt.value !== v) { tilt.value = v; tilt.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  function finishTilt(e) {
    if (dragPointer !== e.pointerId) return;
    dragPointer = null;
    controls.enabled = true;
    root.classList.remove('is-dragging');
    render();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, finishTilt);

  root.hidden = false;
  root.closest('[data-fe-lab]')?.classList.add('has-yard');
  frame();
  R.subscribe(update);
  new ResizeObserver(() => render()).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => { root.hidden = true; root.closest('[data-fe-lab]')?.classList.remove('has-yard'); });
  return { sparksAlive: () => sparksAlive };
}

if (root && F && R) {
  try { openYard(); } catch (error) { root.hidden = true; console.warn('Friction Yard: using the diagram only.', error); }
}
