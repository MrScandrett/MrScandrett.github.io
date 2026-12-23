/* Wheel & Axle: the 3D views of both labs in lessons/physics/mechanics/wheel-and-axle.html.
 *
 * No numbers live here. wheel-and-axle.js owns the sliders, the readouts and the winch state
 * (window.WheelAxle); this file only draws them:
 *
 *  - Lab 1, "Turning Wheel": a spoked wheel R and an axle drum r on one shaft, in a timber stand.
 *    An effort weight hangs from the rim, the load crate from the drum, and they balance
 *    (effort × R = load × r). Drag the wheel or press Turn: the effort drops R·θ, the crate rises
 *    r·θ, and the rope that left the rim and wound onto the drum is painted on as two arcs, so the
 *    distance trade is visible as arc length.
 *  - Lab 2, "Well Winch": a stone well with a windlass drum r and a crank wheel R. Drag the amber
 *    handle (or use ← →) to wind rope onto the drum and lift the bucket out of the water.
 *
 * Force arrows and radius dimensions are flat SVG projected onto each scene, like the Friction
 * Yard. Rendering is on demand (input, orbit, resize); only the Turn animation runs frames, and
 * it goes through SimKit.frame so it holds while the lab is off-screen.
 */
import { THREE as T, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const WA = window.WheelAxle;
const NS = 'http://www.w3.org/2000/svg';
const AMBER = '#fbbf24', TEAL = '#5eead4', INK = '#f4efff';
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ───────── shared materials (procedural, no downloads) ───────── */
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function texture(w, h, paint, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const grain = (base, line) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    const k = Math.sin(y * 0.23 + Math.sin(y * 0.04) * 3) * 0.5 + 0.5;
    g.fillStyle = `rgba(${line},${0.1 + k * 0.22})`; g.fillRect(0, y, w, 1);
  }
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = `rgba(${line},.35)`; const y = rnd() * h;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 8 - 4, w * .6, y + rnd() * 8 - 4, w, y + rnd() * 6 - 3); g.stroke();
  }
};
let TEX = null;
function textures() {
  if (TEX) return TEX;
  TEX = {
    oak: texture(512, 128, grain('#9a6a3c', '70,38,14')),
    ash: texture(512, 128, grain('#c99a62', '96,58,24')),
    flags: texture(512, 512, (g, w, h) => {
      g.fillStyle = '#6f6a62'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        const off = (y / 64) % 2 ? 48 : 0;
        for (let x = -off; x < w; x += 96 + ((x * 7) % 3) * 8) {
          const v = 96 + Math.floor(rnd() * 36);
          g.fillStyle = `rgb(${v + 8},${v + 2},${v - 6})`; g.fillRect(x + 2, y + 2, 92, 60);
          for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,36,32,${rnd() * .25})`; g.fillRect(x + rnd() * 92, y + rnd() * 60, 2, 2); }
        }
      }
    }, [8, 8]),
    stone: texture(512, 256, (g, w, h) => {
      g.fillStyle = '#4a443d'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 42) {
        const off = (y / 42) % 2 ? 34 : 0;
        for (let x = -off; x < w; x += 68) {
          const v = 110 + Math.floor(rnd() * 40);
          g.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
          g.beginPath(); g.roundRect(x + 3, y + 3, 62, 36, 8); g.fill();
          g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 8, y + 6, 40, 4);
        }
      }
    }, [6, 1]),
    rope: texture(64, 64, (g, w, h) => {
      g.fillStyle = '#c9a063'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8a6532'; g.lineWidth = 6;
      for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); }
    }, [1, 1]),
    iron: texture(128, 128, (g, w, h) => {
      g.fillStyle = '#3b3f45'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() > .5 ? 200 : 10},${rnd() > .5 ? 190 : 10},${rnd() > .5 ? 180 : 10},${rnd() * .12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    })
  };
  return TEX;
}
const std = (o) => new T.MeshStandardMaterial(o);
let MAT = null;
function materials() {
  if (MAT) return MAT;
  const X = textures();
  MAT = {
    oak: std({ map: X.oak, roughness: 0.78 }),
    ash: std({ map: X.ash, roughness: 0.7 }),
    floor: std({ map: X.flags, roughness: 0.95 }),
    stone: std({ map: X.stone, roughness: 0.95 }),
    shaft: std({ map: X.stone, color: 0x8a8278, roughness: 1, side: T.BackSide }),
    rope: std({ map: X.rope, roughness: 0.9 }),
    iron: std({ map: X.iron, roughness: 0.55, metalness: 0.6 }),
    steel: std({ color: 0xb8c0c8, roughness: 0.35, metalness: 0.85 }),
    brass: std({ color: 0xd9a441, roughness: 0.35, metalness: 0.8 }),
    rim: std({ color: 0xa8600e, roughness: 0.5, metalness: 0.45, emissive: 0x1a0c00 }),
    drum: std({ color: 0x2dd4bf, roughness: 0.5, metalness: 0.2, emissive: 0x00221d }),
    handle: std({ color: 0xffb020, roughness: 0.35, metalness: 0.3, emissive: 0x5a3000 }),
    water: std({ color: 0x1f6f99, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 }),
    sweptRim: new T.MeshBasicMaterial({ color: 0xffe066 }),
    sweptDrum: new T.MeshBasicMaterial({ color: 0xe6fffb })
  };
  return MAT;
}

const cube = new T.BoxGeometry(1, 1, 1);
function box(parent, x, y, z, w, h, d, m) {
  const b = new T.Mesh(cube, m); b.scale.set(w, h, d); b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true; parent.add(b); return b;
}
function cyl(parent, r, len, m, x, y, z, axis = 'y', seg = 32) {
  const c = new T.Mesh(new T.CylinderGeometry(r, r, len, seg), m);
  if (axis === 'z') c.rotation.x = Math.PI / 2; else if (axis === 'x') c.rotation.z = Math.PI / 2;
  c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; parent.add(c); return c;
}
function disposeGroup(g) {
  g.traverse((o) => { if (o.geometry && o.geometry !== cube) o.geometry.dispose(); });
  g.clear();
}

/* A lit room: renderer, lights, orbit, overlay and the render call every lab needs. */
function stage(root, { sky, fog, target, eye, eyeNarrow, minD, maxD }) {
  const canvas = root.querySelector('canvas');
  const { renderer, scene, camera, syncSize } = createScene(canvas, { THREE: T, far: 80, maxDpr: 1.5, fov: 38 });
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, fog[0], fog[1]);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene.add(new T.HemisphereLight(0xfff1dc, 0x4a4560, 1.7));
  const sun = new T.DirectionalLight(0xffe2b8, 2.6);
  sun.position.set(-4, 8, 6); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 24 });
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xb9c8ff, 0.7); fill.position.set(5, 3, -4); scene.add(fill);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false; controls.minDistance = minD; controls.maxDistance = maxD;
  controls.maxPolarAngle = Math.PI * 0.49;

  const overlay = document.createElementNS(NS, 'svg');
  overlay.classList.add('wa-yard-overlay'); overlay.setAttribute('aria-hidden', 'true');
  canvas.after(overlay);
  const tmp = new T.Vector3();
  const toScreen = (p) => { tmp.copy(p).project(camera); return [(tmp.x + 1) / 2 * canvas.clientWidth, (1 - tmp.y) / 2 * canvas.clientHeight]; };
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); overlay.appendChild(e); return e; };
  const draw = {
    text(x, y, s, color, anchor = 'middle') {
      const w = s.length * 3.8 + 6, W = canvas.clientWidth, H = canvas.clientHeight;
      if (anchor === 'middle') x = Math.min(W - w, Math.max(w, x));
      else if (anchor === 'start') x = Math.min(W - 2 * w, Math.max(4, x));
      else x = Math.min(W - 4, Math.max(2 * w, x));
      y = Math.min(H - 10, Math.max(12, y));
      el('text', { x, y, fill: color, 'text-anchor': anchor, 'dominant-baseline': 'middle' }).textContent = s;
    },
    // a force arrow from world point `at` along world direction `dir`, `len` metres long
    arrow(at, dir, len, color, label, side = 1) {
      const far = at.clone().addScaledVector(dir, len);
      const [ax, ay] = toScreen(at), [bx, by] = toScreen(far);
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, k = 9;
      el('line', { x1: ax, y1: ay, x2: bx - ux * k, y2: by - uy * k, stroke: color, 'stroke-width': 4.5, 'stroke-linecap': 'round', class: 'wa-arrow' });
      el('path', { d: `M${bx} ${by}L${bx - ux * k * 1.7 - uy * k} ${by - uy * k * 1.7 + ux * k}L${bx - ux * k * 1.7 + uy * k} ${by - uy * k * 1.7 - ux * k}Z`, fill: color, class: 'wa-arrow' });
      if (label) draw.text(bx + side * 12, by - 4, label, color, side > 0 ? 'start' : 'end');
    },
    // a dimension line between two world points, label above its middle
    dim(a, b, color, label, dy = -12) {
      const [ax, ay] = toScreen(a), [bx, by] = toScreen(b);
      el('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: color, 'stroke-width': 2.5, 'stroke-dasharray': '7 5', class: 'wa-arrow' });
      el('circle', { cx: ax, cy: ay, r: 3.5, fill: color }); el('circle', { cx: bx, cy: by, r: 3.5, fill: color });
      if (label) draw.text((ax + bx) / 2, (ay + by) / 2 + dy, label, color);
    },
    bracket(a, b, color, label, side = 1) {
      const [ax, ay] = toScreen(a), [bx, by] = toScreen(b);
      if (Math.hypot(bx - ax, by - ay) < 4) return;
      el('path', { d: `M${ax - 6} ${ay}L${ax + 6} ${ay}M${ax} ${ay}L${bx} ${by}M${bx - 6} ${by}L${bx + 6} ${by}`, stroke: color, 'stroke-width': 2, fill: 'none', class: 'wa-arrow' });
      draw.text(ax + side * 10, (ay + by) / 2, label, color, side > 0 ? 'start' : 'end');
    }
  };

  let overlayFn = () => {};
  function render() {
    syncSize();
    renderer.render(scene, camera);
    overlay.replaceChildren();
    const w = canvas.clientWidth, h = canvas.clientHeight;
    overlay.setAttribute('viewBox', `0 0 ${w} ${h}`);
    overlay.style.height = h + 'px';
    overlayFn(draw);
  }
  function frame() {
    const narrow = canvas.clientWidth < 520;
    controls.target.set(...target);
    camera.position.set(...(narrow ? eyeNarrow : eye));
    controls.update(); render();
  }
  controls.addEventListener('change', render);
  new ResizeObserver(() => render()).observe(canvas);
  root.querySelector('[data-wa-yard-view]')?.addEventListener('click', frame);

  const sim = root.closest('.wa-sim');
  root.querySelector('[data-wa-yard-flat]')?.addEventListener('click', (e) => {
    const flat = sim.classList.toggle('show-flat');
    e.currentTarget.setAttribute('aria-pressed', String(flat));
    if (!flat) render();
  });
  canvas.addEventListener('webglcontextlost', () => { root.hidden = true; sim.classList.remove('has-yard'); });

  const ray = new T.Raycaster(), ptr = new T.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ptr, camera);
    return ray;
  }
  /* Drag a part round its axle: onTurn(dθ) gets the change in the pointer's angle on `plane`
     about `centre`, measured by angleOf(hitPoint). Elsewhere the drag orbits. */
  function dragTurn(targets, plane, angleOf, onTurn) {
    const hit = new T.Vector3();
    let dragging = false, prev = 0;
    canvas.addEventListener('pointerdown', (e) => {
      pick(e);
      if (!ray.intersectObjects(targets(), true).length || !ray.ray.intersectPlane(plane, hit)) return;
      dragging = true; prev = angleOf(hit); controls.enabled = false;
      canvas.setPointerCapture(e.pointerId); root.classList.add('is-dragging');
    }, true);
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      pick(e);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const a = angleOf(hit);
      let d = a - prev;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      prev = a; onTurn(d);
    });
    canvas.addEventListener('lostpointercapture', () => { dragging = false; controls.enabled = true; root.classList.remove('is-dragging'); });
  }

  root.hidden = false;
  sim.classList.add('has-yard');
  return { canvas, scene, camera, render, frame, dragTurn, toScreen, setOverlay: (fn) => { overlayFn = fn; } };
}

/* ═════════════════ Lab 1: the turning wheel ═════════════════ */
function turningWheel(root) {
  const M = materials(), ma = WA.ma;
  const S = stage(root, {
    sky: 0x2a2440, fog: [10, 26], target: [-0.15, 1.3, 0.3],
    eye: [1.3, 1.9, 4.7], eyeNarrow: [2.0, 2.5, 8.4], minD: 2.5, maxD: 12
  });
  const { scene } = S;
  const HUB = 2.2, RIM_Z = 0, DRUM_Z0 = 0.1, DRUM_Z1 = 0.9, ROPE_Z = 0.6, FLOOR = 0;

  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // a timber wall behind, so the shadows have somewhere to land
  box(scene, 0, 2, -2.6, 30, 4, 0.12, M.oak);
  for (let i = -13; i <= 13; i++) box(scene, i * 1.1, 2, -2.52, 0.1, 4, 0.06, M.ash);
  box(scene, 0, 3.95, -2.45, 30, 0.14, 0.3, M.ash);

  // one A-frame behind the wheel carries the shaft, so nothing stands between you and the drum
  for (const z of [-0.32]) {
    for (const s of [-1, 1]) {
      const leg = box(scene, s * 0.55, HUB / 2 - 0.02, z, 0.12, HUB / Math.cos(0.45) + 0.1, 0.12, M.oak);
      leg.rotation.z = s * 0.45;
    }
    box(scene, 0, 0.7, z, 1.5, 0.1, 0.1, M.oak);
    box(scene, 0, HUB, z, 0.26, 0.22, 0.2, M.iron);
    box(scene, 0, 0.04, z, 2.6, 0.08, 0.22, M.oak);
    for (const s of [-1, 1]) { const strut = box(scene, s * 1.1, 0.5, z - 0.45, 0.1, 1.2, 0.1, M.oak); strut.rotation.x = 0.75; }
  }
  cyl(scene, 0.04, 1.36, M.steel, 0, HUB, 0.28, 'z');

  // the rotor: wheel and drum turn together; rebuilt when a radius changes
  const rotor = new T.Group(); rotor.position.set(0, HUB, 0); scene.add(rotor);
  const swept = new T.Group(); scene.add(swept);
  const effortG = new T.Group(); scene.add(effortG);
  const loadG = new T.Group(); scene.add(loadG);
  const effortRope = cyl(scene, 0.012, 1, M.rope, 0, 0, RIM_Z, 'y', 8);
  const loadRope = cyl(scene, 0.012, 1, M.rope, 0, 0, ROPE_Z, 'y', 8);

  let builtR = 0, builtr = 0, builtF = 0, builtLoad = 0, effortH = 0.3, crate = 0.4;
  function buildRotor(R, r) {
    disposeGroup(rotor);
    const rim = new T.Mesh(new T.TorusGeometry(R, 0.045, 12, 96), M.rim);
    rim.castShadow = true; rotor.add(rim);
    const groove = new T.Mesh(new T.TorusGeometry(R - 0.05, 0.02, 8, 96), M.oak); rotor.add(groove);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, len = R - r - 0.02;
      const s = box(rotor, Math.cos(a) * (r + len / 2), Math.sin(a) * (r + len / 2), RIM_Z, len, 0.06, 0.05, M.ash);
      s.rotation.z = a;
    }
    // a paint mark on the rim so the turning shows even when nothing else moves
    const mark = box(rotor, -R, 0, RIM_Z + 0.05, 0.05, 0.16, 0.02, M.handle); mark.castShadow = false;
    const hub = cyl(rotor, Math.max(0.1, r * 0.9), 0.16, M.iron, 0, 0, RIM_Z, 'z');
    hub.castShadow = true;
    // the axle drum: what the load rope winds onto
    const drum = cyl(rotor, r, DRUM_Z1 - DRUM_Z0, M.drum, 0, 0, (DRUM_Z0 + DRUM_Z1) / 2, 'z', 48);
    drum.castShadow = true;
    for (const z of [DRUM_Z0 + 0.02, DRUM_Z1 - 0.02]) cyl(rotor, r + 0.035, 0.04, M.iron, 0, 0, z, 'z', 48);
    const dmark = box(rotor, r, 0, ROPE_Z + 0.12, 0.02, 0.06, 0.1, M.handle); dmark.castShadow = false;
    builtR = R; builtr = r;
  }
  function buildEffort(F) {
    disposeGroup(effortG);
    // a stack of cast-iron weights: one 10 N disc per 10 N, on a hanger
    const n = Math.max(1, Math.round(F / 10)), t = 0.05, rad = 0.17;
    box(effortG, 0, -0.04, 0, 0.012, 0.08, 0.012, M.steel);
    for (let i = 0; i < n; i++) cyl(effortG, rad - (i % 2) * 0.008, t - 0.004, i % 2 ? M.iron : M.brass, 0, -0.1 - i * t, 0, 'y', 28);
    cyl(effortG, 0.018, n * t + 0.06, M.steel, 0, -0.08 - n * t / 2, 0, 'y', 8);
    effortH = 0.1 + n * t;
    builtF = F;
  }
  function buildLoad(load) {
    disposeGroup(loadG);
    crate = Math.min(0.7, Math.max(0.26, 0.2 * Math.cbrt(load / 10)));
    const c = crate;
    box(loadG, 0, -c / 2 - 0.08, 0, c, c, c, M.oak);
    for (const s of [-1, 1]) {
      box(loadG, 0, -0.08 - 0.06 * c, s * (c / 2 + 0.008), c + 0.01, 0.12 * c, 0.02, M.ash);
      box(loadG, 0, -0.08 - 0.94 * c, s * (c / 2 + 0.008), c + 0.01, 0.12 * c, 0.02, M.ash);
    }
    // the hook and a sling
    box(loadG, 0, -0.04, 0, 0.012, 0.08, 0.012, M.steel);
    for (const s of [-1, 1]) { const l = box(loadG, s * c / 4, -0.08 - 0.02, 0, 0.012, 0.08, 0.012, M.rope); l.rotation.z = s * 0.9; }
    builtLoad = load;
  }

  let theta = 0, playing = 0, playT = 0;
  const thetaMax = () => (1.75 - effortH - 0.06) / (ma.R / 100);
  const arcGeom = (rad, a) => new T.TorusGeometry(rad, 0.038, 6, Math.max(4, Math.ceil(48 * a / Math.PI)), Math.max(0.0001, a));
  const rimArc = new T.Mesh(arcGeom(1, 0.01), M.sweptRim); rimArc.rotation.z = Math.PI; scene.add(rimArc);
  const drumArc = new T.Mesh(arcGeom(1, 0.01), M.sweptDrum); scene.add(drumArc);

  function place() {
    const R = ma.R / 100, r = ma.r / 100;
    if (ma.R !== builtR || ma.r !== builtr) buildRotor(R, r);
    if (ma.F !== builtF) buildEffort(ma.F);
    if (Math.abs(ma.load - builtLoad) > 0.05) buildLoad(ma.load);
    theta = Math.min(theta, thetaMax());
    rotor.rotation.z = theta;
    // effort weight: rope leaves the rim at its left, pays out R·θ
    const eTop = 1.75 - R * theta;
    effortG.position.set(-R, eTop, RIM_Z);
    effortRope.position.set(-R, (HUB + eTop) / 2, RIM_Z); effortRope.scale.y = HUB - eTop;
    // load crate: rope leaves the drum at its right, winds on r·θ
    const lTop = FLOOR + crate + 0.08 + r * theta;
    loadG.position.set(r, lTop, ROPE_Z);
    loadRope.position.set(r, (HUB + lTop) / 2, ROPE_Z); loadRope.scale.y = HUB - lTop;
    // the rope that has left the rim / wound onto the drum, drawn as arcs in world space
    rimArc.geometry.dispose(); rimArc.geometry = arcGeom(R + 0.02, theta); rimArc.position.set(0, HUB, RIM_Z + 0.07);
    drumArc.geometry.dispose(); drumArc.geometry = arcGeom(r + 0.04, theta); drumArc.position.set(0, HUB, ROPE_Z);
    rimArc.visible = drumArc.visible = theta > 0.01;
    readout();
    S.render();
  }

  const readoutEl = root.querySelector('.wa-yard-readout');
  const cm = (m) => Math.round(m * 100);
  function readout() {
    const R = ma.R, r = ma.r, F = ma.F, L = ma.load;
    const tq = `Effort × R = ${F} × ${R} = ${Math.round(F * R)} N·cm · Load × r = ${L.toFixed(1).replace(/\.0$/, '')} × ${r} = ${Math.round(L * r)} N·cm: balanced.`;
    if (theta < 0.01) { readoutEl.innerHTML = `<strong>Balanced</strong><p>${tq} Drag the wheel or press ▶ Turn it.</p>`; return; }
    const deg = Math.round(theta * 180 / Math.PI), hand = cm(R / 100 * theta), lift = cm(r / 100 * theta);
    readoutEl.innerHTML = `<strong>Turned ${deg}°</strong><ul><li><i style="background:${AMBER}"></i>Effort rope: <b>${hand} cm down</b></li><li><i style="background:${TEAL}"></i>Load: <b>${lift} cm up</b></li><li>${hand} ÷ ${lift || 1} = <b>${(R / r).toFixed(2)}</b> = R ÷ r</li></ul><p>Same angle, different radius: the rim's arc is ${(R / r).toFixed(1)}× longer than the drum's, so the hand moves ${(R / r).toFixed(1)}× farther for ${(R / r).toFixed(1)}× the force.</p>`;
  }

  S.setOverlay((d) => {
    const R = ma.R / 100, r = ma.r / 100, MA = ma.MA, V = (x, y, z) => new T.Vector3(x, y, z);
    d.dim(V(0, HUB, RIM_Z + 0.08), V(-R, HUB, RIM_Z + 0.08), AMBER, `R = ${ma.R} cm`);
    d.dim(V(0, HUB, DRUM_Z1 + 0.04), V(r, HUB, DRUM_Z1 + 0.04), TEAL, `r = ${ma.r} cm`, 18);
    // each rope pulls down on the wheel where it leaves: small force far out, big force close in
    d.arrow(V(-R, HUB - 0.02, RIM_Z), V(0, -1, 0), Math.max(0.12, 0.85 / MA), AMBER, `Effort ${ma.F} N`, -1);
    d.arrow(V(r, HUB - 0.02, ROPE_Z), V(0, -1, 0), 0.85, TEAL, `Load ${ma.load.toFixed(1).replace(/\.0$/, '')} N`, 1);
    if (theta > 0.01) {
      const eTop = effortG.position.y;
      d.bracket(V(-R - 0.32, 1.75, RIM_Z), V(-R - 0.32, eTop, RIM_Z), AMBER, `${cm(R * theta)} cm`, -1);
      const lTop = loadG.position.y, l0 = lTop - r * theta;
      d.bracket(V(r + crate / 2 + 0.2, l0, ROPE_Z), V(r + crate / 2 + 0.2, lTop, ROPE_Z), TEAL, `${cm(r * theta)} cm`, 1);
    }
  });

  // drag the wheel round its shaft
  const plane = new T.Plane(new T.Vector3(0, 0, 1), 0);
  const turn = (d) => { if (playing) { playing = 0; playBtn.textContent = '▶ Turn it'; } theta = Math.max(0, Math.min(thetaMax(), theta + d)); place(); };
  S.dragTurn(() => [rotor], plane, (p) => Math.atan2(p.y - HUB, p.x), turn);
  S.canvas.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); turn(e.key === 'ArrowRight' ? 0.06 : -0.06);
  });

  // ▶ Turn it: wind to the stop, hold, unwind
  const playBtn = root.querySelector('[data-wa-yard-play]');
  let last = 0;
  function step(t) {
    if (!playing) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    playT += dt;
    const max = thetaMax(), up = 2.6, hold = 1.2;
    if (playT < up) theta = max * (1 - Math.cos(Math.PI * playT / up)) / 2;
    else if (playT < up + hold) theta = max;
    else if (playT < 2 * up + hold) theta = max * (1 + Math.cos(Math.PI * (playT - up - hold) / up)) / 2;
    else { theta = 0; playing = 0; }
    place();
    if (playing) SimKit.frame(S.canvas, step); else playBtn.textContent = '▶ Turn it';
  }
  playBtn.addEventListener('click', () => {
    if (playing) { playing = 0; playBtn.textContent = '▶ Turn it'; return; }
    if (still.matches) { theta = theta > 0 ? 0 : thetaMax(); place(); return; }
    playing = 1; playT = 0; theta = 0; last = 0; playBtn.textContent = '❚❚ Pause';
    SimKit.frame(S.canvas, step);
  });

  ma.onChange(place);
  S.frame();
  place();
}

/* ═════════════════ Lab 2: the well winch ═════════════════ */
function wellWinch(root) {
  const M = materials(), w = WA.winch;
  const S = stage(root, {
    sky: 0x2a2440, fog: [13, 32], target: [0.5, 0.2, 0],
    eye: [5.6, 2.5, 7.0], eyeNarrow: [7.4, 3.4, 10.6], minD: 3, maxD: 18
  });
  const { scene } = S;
  const DRUM_Y = 1.75, CRANK_X = 1.17, IN_R = 0.6, OUT_R = 0.86, WALL_H = 0.75, WATER_Y = -2.0, BUCKET_H = 0.32;
  const FLOOR_Y = -2.9, BLOCK = 5.5;                // the bottom of the shaft; half-width of the slice of ground
  const ROPE_TOP_MAX = 1.2;                         // bucket's top when fully wound (just under the drum)

  /* A cutaway: the ground is a slab cut along z = 0 through the middle of the well, so the shaft,
     the water and the bucket show in section. Only the back half (z < 0) of anything underground exists. */
  const soil = std({ map: texture(128, 512, (g, w, h) => {
    const layers = [[0, '#5b4630'], [0.06, '#6e5134'], [0.3, '#8a6a43'], [0.55, '#7a6a5a'], [0.78, '#5d5853'], [1, '#4a4642']];
    const gr = g.createLinearGradient(0, 0, 0, h); for (const [t, c] of layers) gr.addColorStop(t, c);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const y = rnd() * h; g.fillStyle = `rgba(${y > h * .55 ? '150,145,140' : '40,28,16'},${rnd() * .35})`; g.beginPath(); g.ellipse(rnd() * w, y, 1 + rnd() * (y > h * .55 ? 6 : 2), 1 + rnd() * 3, 0, 0, Math.PI * 2); g.fill(); }
  }), roughness: 1 });
  const depth = -FLOOR_Y + 0.3;
  for (const sx of [-1, 1]) box(scene, sx * (IN_R + (BLOCK - IN_R) / 2), -depth / 2 - 0.01, -BLOCK / 2, BLOCK - IN_R, depth, BLOCK, soil);
  box(scene, 0, FLOOR_Y - 0.15 - 0.01, -BLOCK / 2, 2 * IN_R, 0.3, BLOCK, soil);
  const top = new T.Shape();
  top.moveTo(-BLOCK, 0); top.lineTo(-OUT_R + 0.02, 0);
  top.absarc(0, 0, OUT_R - 0.02, Math.PI, 0, true);    // round the back of the well (shape y = world −z)
  top.lineTo(BLOCK, 0); top.lineTo(BLOCK, BLOCK); top.lineTo(-BLOCK, BLOCK); top.closePath();
  const groundTex = M.floor.map.clone(); groundTex.repeat.set(0.2, 0.2); groundTex.needsUpdate = true;
  const ground = new T.Mesh(new T.ShapeGeometry(top, 48), std({ map: groundTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);  // shape +y → world −z
  // the back half of the shaft lining, the water, and a light down there so you can see in
  const shaft = new T.Mesh(new T.CylinderGeometry(IN_R, IN_R, -FLOOR_Y, 40, 1, true, Math.PI / 2, Math.PI), M.shaft);
  shaft.position.y = FLOOR_Y / 2; shaft.receiveShadow = true; scene.add(shaft);
  const water = box(scene, 0, (WATER_Y + FLOOR_Y) / 2, -IN_R / 2, 2 * IN_R - 0.01, WATER_Y - FLOOR_Y, IN_R, M.water);
  water.castShadow = false;
  const deep = new T.PointLight(0xbfe4ff, 2.2, 4, 1.6); deep.position.set(0, -0.9, 0.8); scene.add(deep);
  // the parapet: three courses of dressed stone, staggered, cut in half like the ground
  const courses = 3, ch = WALL_H / courses, mid = (IN_R + OUT_R) / 2;
  for (let c = 0; c < courses; c++) {
    const n = 18, off = c % 2 ? Math.PI / n : 0;
    for (let i = 0; i < n; i++) {
      const a = off + i * 2 * Math.PI / n;
      if (Math.sin(a) > 0.02) continue;
      const st = box(scene, Math.cos(a) * mid, ch * (c + 0.5), Math.sin(a) * mid, OUT_R - IN_R, ch - 0.015, 2 * Math.PI * mid / n - 0.02, M.stone);
      st.rotation.y = -a;
    }
  }
  const capRing = new T.Mesh(new T.RingGeometry(IN_R - 0.02, OUT_R + 0.04, 48, 1, 0, Math.PI), M.stone);
  capRing.rotation.x = -Math.PI / 2; capRing.position.y = WALL_H + 0.002; capRing.receiveShadow = true; scene.add(capRing);
  // posts, roof and bearings sit behind the cut; they slide back with the drum so the rope always hangs at z = 0
  const frame = new T.Group(); scene.add(frame);
  for (const sx of [-1, 1]) {
    box(frame, sx * 0.97, 1.25, 0, 0.14, 2.5, 0.14, M.oak);
    box(frame, sx * 0.97, DRUM_Y, 0, 0.2, 0.16, 0.2, M.iron);
    const brace = box(frame, sx * 0.97, 0.45, -0.3, 0.08, 0.9, 0.08, M.oak); brace.rotation.x = 0.5;
  }
  box(frame, 0, 2.5, 0, 2.1, 0.1, 0.12, M.oak);
  for (const sx of [-1, 1]) { const b = box(frame, 0, 2.56, sx * 0.36, 2.2, 0.05, 0.82, M.ash); b.rotation.x = sx * 0.48; }

  // the windlass: drum r on a shaft, crank wheel R at the right end, turning together
  const spin = new T.Group(); spin.position.set(0, DRUM_Y, 0); scene.add(spin);
  const crank = new T.Group(); crank.position.x = CRANK_X; spin.add(crank);
  const coilTex = M.rope.map.clone(); coilTex.needsUpdate = true;
  const coil = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 40), std({ map: coilTex, roughness: 0.9 })); coil.rotation.z = Math.PI / 2; coil.castShadow = true; scene.add(coil);
  const rope = cyl(scene, 0.013, 1, M.rope, 0, 0, 0, 'y', 8);
  const bucket = new T.Group(); scene.add(bucket);
  {
    const body = new T.Mesh(new T.CylinderGeometry(0.17, 0.14, BUCKET_H, 24, 1, true), std({ map: textures().oak, roughness: 0.8, side: T.DoubleSide }));
    body.position.y = -BUCKET_H / 2 - 0.12; body.castShadow = true; bucket.add(body);
    const base = new T.Mesh(new T.CircleGeometry(0.14, 24), M.oak); base.rotation.x = -Math.PI / 2; base.position.y = -BUCKET_H - 0.115; bucket.add(base);
    for (const y of [0.05, 0.27]) { const band = new T.Mesh(new T.TorusGeometry(0.168 - y * 0.09, 0.008, 6, 32), M.iron); band.rotation.x = Math.PI / 2; band.position.y = -0.12 - y; bucket.add(band); }
    const fillW = new T.Mesh(new T.CircleGeometry(0.155, 24), M.water); fillW.rotation.x = -Math.PI / 2; fillW.position.y = -0.17; bucket.add(fillW);
    const bail = new T.Mesh(new T.TorusGeometry(0.17, 0.008, 6, 24, Math.PI), M.iron); bail.position.y = -0.12; bucket.add(bail);
  }
  let builtR = 0, builtr = 0;
  function buildSpin(R, r) {
    disposeGroup(crank);
    for (const c of spin.children.slice()) if (c !== crank) { c.geometry?.dispose(); spin.remove(c); }
    const drum = cyl(spin, r, 1.7, M.drum, 0, 0, 0, 'x', 48);
    drum.castShadow = true;
    for (const x of [-0.82, 0.82]) cyl(spin, r + 0.04, 0.05, M.iron, x, 0, 0, 'x', 48);
    cyl(spin, 0.035, CRANK_X + 1.05, M.steel, (CRANK_X - 1.05) / 2 + 0.05, 0, 0, 'x', 12);
    // crank wheel in the y–z plane
    const rim = new T.Mesh(new T.TorusGeometry(R, 0.035, 10, 96), M.rim); rim.rotation.y = Math.PI / 2; rim.castShadow = true; crank.add(rim);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, len = R - 0.06;
      const s = box(crank, 0, Math.sin(a) * (0.06 + len / 2), Math.cos(a) * (0.06 + len / 2), 0.05, 0.05, len, M.ash);
      s.rotation.x = -a;
    }
    cyl(crank, 0.09, 0.12, M.iron, 0, 0, 0, 'x', 20);
    // the handle at (y = 0, z = −R) in the crank's own frame; spin.rotation.x = −angle puts it up at angle −π/2
    cyl(crank, 0.03, 0.12, M.steel, 0.06, 0, -R, 'x', 10);
    cyl(crank, 0.045, 0.2, M.handle, 0.2, 0, -R, 'x', 16);
    builtR = R; builtr = r;
  }

  function place() {
    const R = w.R / 100, r = w.r / 100;
    if (w.R !== builtR || w.r !== builtr) buildSpin(R, r);
    spin.rotation.x = -w.angle;
    spin.position.z = frame.position.z = -r;          // the drum's front edge is right over the well's centre
    const frac = w.rope / w.maxRope, top = ROPE_TOP_MAX - (1 - frac) * (w.maxRope / 100);
    bucket.position.set(0, top, 0);
    rope.position.set(0, (DRUM_Y + top) / 2, 0); rope.scale.y = DRUM_Y - top;
    // wound rope: each turn lays a 2.4 cm coil side by side along the drum
    const turns = w.rope / (2 * Math.PI * w.r), len = turns * 0.026;
    coil.visible = len > 0.004;
    coil.position.set(0, DRUM_Y, -r); coil.scale.set(r + 0.013, Math.max(0.004, len), r + 0.013);
    coilTex.repeat.set(1, Math.max(1, turns));
    S.render();
  }

  S.setOverlay((d) => {
    const R = w.R / 100, r = w.r / 100, V = (x, y, z) => new T.Vector3(x, y, z);
    spin.updateMatrixWorld(true);
    const axis = V(CRANK_X + 0.3, DRUM_Y, -r), handle = crank.localToWorld(V(0.3, 0, -R));
    d.dim(axis, handle, AMBER, `R = ${w.R} cm`);
    d.dim(V(-0.55, DRUM_Y, -r), V(-0.55, DRUM_Y, 0), TEAL, `r = ${w.r} cm`, -16);
    // the push on the handle: along the direction the handle travels when winding
    const tang = crank.localToWorld(V(0.3, -1, -R)).sub(handle).normalize();
    d.arrow(handle, tang, Math.max(0.12, 0.9 / w.MA), AMBER, `Push ${w.crankForce.toFixed(1)} N`, 1);
    d.arrow(V(0, bucket.position.y - 0.12 - BUCKET_H / 2, 0.17), V(0, -1, 0), 0.8, TEAL, `Bucket ${w.W} N`, -1);
    if (w.rope > 1) d.bracket(V(-0.4, ROPE_TOP_MAX - w.maxRope / 100, 0.05), V(-0.4, bucket.position.y, 0.05), INK, `raised ${(w.rope / 100).toFixed(2)} m`, -1);
    if (w.rope < 3) { const [hx, hy] = S.toScreen(handle); d.text(hx, hy - 30, 'Drag the handle to crank', INK); }
  });

  const plane = new T.Plane(new T.Vector3(1, 0, 0), -(CRANK_X + 0.2));
  // handle angle a from its world (y, z): y = −R sin a, z = −R cos a
  S.dragTurn(() => [crank], plane, (p) => Math.atan2(-(p.y - DRUM_Y), -(p.z - spin.position.z)), (dθ) => w.turn(dθ));
  S.canvas.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); w.turn(e.key === 'ArrowRight' ? 0.18 : -0.18);
  });
  w.onChange(place);
  S.frame();
  place();
}

const LABS = { ma: turningWheel, winch: wellWinch };
if (WA) {
  for (const root of document.querySelectorAll('[data-wa-yard]')) {
    try { LABS[root.dataset.waYard](root); } catch (error) {
      root.hidden = true; root.closest('.wa-sim')?.classList.remove('has-yard');
      console.warn('Wheel & Axle 3D: using the flat diagram.', error);
    }
  }
}
