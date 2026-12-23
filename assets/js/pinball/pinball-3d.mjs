/* Phase 3–4: independent Three.js presentation for the original 600 × 900 table.
   x/y board pixels map exactly to world x/z; y is strictly decorative height.
   No simulation is run here. The editor and physics remain the only authorities. */
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { createPinballSurfaceMaps, installPinballEnvironment } from './pinball-materials.mjs';
import { W, H, BALL_R, FRAME, GRID, PLUNGER, PART_TYPES, FLIPPER_REST, flipperGeom } from './pinball-core.mjs';

export const boardToWorld = (x, y, elevation = 0) => ({ x: x - W / 2, y: elevation, z: y - H / 2 });
export const worldToBoard = (x, z) => ({ x: x + W / 2, y: z + H / 2 });
const TAU = Math.PI * 2;
const material = (color, metalness = 0, roughness = .52, additional = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...additional });
const coated = (color, roughness, clearcoat, additional = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: .18, ...additional });

// Camera fit uses the actual cabinet bounds, not a hard-coded viewport ratio.
// The same function is tested headlessly at phone and desktop aspect ratios.
export function fitPinballCamera(camera, aspect, view = 'perspective') {
  const safeAspect = Math.max(.1, aspect);
  const target = new THREE.Vector3(0, 0, 0);
  if (camera.isOrthographicCamera) {
    const height = Math.max(1000, 710 / safeAspect);
    camera.left = -height * safeAspect / 2; camera.right = -camera.left;
    camera.top = height / 2; camera.bottom = -camera.top;
    camera.position.set(0, 1350, 0); camera.up.set(0, 0, -1);
    camera.zoom = 1; camera.lookAt(target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    return camera;
  }
  target.set(8, -5, 55);
  camera.userData.pinballTarget = target.toArray();
  camera.aspect = safeAspect; camera.up.set(0, 1, 0); camera.zoom = 1; camera.updateProjectionMatrix();
  // Natural player-side view: mild off-axis perspective exposes the cabinet
  // walls without hiding the launch lane or the far-end targets.
  const direction = new THREE.Vector3(view === 'overhead' ? 0 : -.18, .84, .63).normalize();
  const corners = [];
  for (const x of [-330, 330]) for (const y of [-65, 48]) for (const z of [-475, 475]) corners.push(new THREE.Vector3(x, y, z));
  function fits(distance) {
    camera.position.copy(direction).multiplyScalar(distance).add(target); camera.lookAt(target); camera.updateMatrixWorld();
    return corners.every(v => { const p = v.clone().project(camera); return p.z > -1 && p.z < 1 && Math.abs(p.x) <= .91 && Math.abs(p.y) <= .91; });
  }
  let lo = 450, hi = 2600;
  while (!fits(hi) && hi < 12000) hi *= 1.35;
  for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  fits(hi); return camera;
}

export function createPinballWorld(scene = new THREE.Scene()) {
  const geometry = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 28),
    hex: new THREE.CylinderGeometry(1, 1, 1, 6),
    sphere: new THREE.SphereGeometry(1, 32, 24),
    plane: new THREE.PlaneGeometry(1, 1),
  };
  const maps = createPinballSurfaceMaps();
  const mat = {
    floor: coated('#203844', .55, .30, { clearcoatRoughness: .33, envMapIntensity: .74, roughnessMap: maps.lacquer, bumpMap: maps.lacquer, bumpScale: .08 }),
    wood: coated('#8c6040', .53, .32, { map: maps.grain, bumpMap: maps.grain, bumpScale: .20 }),
    woodDark: material('#4b3023', .0, .68, { map: maps.grain, bumpMap: maps.grain, bumpScale: .2 }),
    steel: material('#bbc8cb', .94, .22, { envMapIntensity: 1.14 }),
    brushed: material('#97a6aa', .87, .39, { roughnessMap: maps.brushed, bumpMap: maps.brushed, bumpScale: .055 }),
    bright: material('#e7edeb', .96, .14, { envMapIntensity: 1.24 }),
    rubber: material('#20252a', .0, .87), red: material('#a73a34', .0, .68),
    nylon: coated('#eedbb1', .34, .36),
    teal: coated('#69b5a9', .38, .32),
    tealOn: coated('#b8ffdb', .32, .45, { emissive: '#56e7ad', emissiveIntensity: 1.08 }),
    orange: coated('#c56929', .27, .73, { emissive: '#9d3411', emissiveIntensity: .07 }),
    orangeOn: coated('#ffc66b', .23, .73, { emissive: '#ff8526', emissiveIntensity: 1.65 }),
    gold: coated('#d5ac4e', .36, .40),
    goldOn: coated('#fff0a5', .30, .50, { emissive: '#ffc03a', emissiveIntensity: 1.15 }),
    cyan: coated('#368c9c', .27, .60, { emissive: '#217985', emissiveIntensity: .18 }),
    cyanOn: coated('#bfffea', .24, .68, { emissive: '#76ffe3', emissiveIntensity: 1.55 }),
    drain: material('#070c10', .0, .95), ball: material('#e9eff4', 1.0, .12, { envMapIntensity: 1.40 }),
    brass: material('#c3a476', .87, .32),
  };
  const contactMat = new THREE.MeshBasicMaterial({ color: '#030609', map: maps.contact, transparent: true, opacity: .72, depthWrite: false, toneMapped: false });
  const glowMats = Object.fromEntries(Object.entries({ bumper:'#ff8c32', target:'#ffe17c', rollover:'#5effdc', sling:'#69efb9' }).map(([type,color]) =>
    [type, new THREE.MeshBasicMaterial({ color, map: maps.glow, transparent: true, opacity: type === 'rollover' ? .48 : .40, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })]));
  const cabinet = new THREE.Group(), partsRoot = new THREE.Group(), effectsRoot = new THREE.Group();
  cabinet.name = 'Pinball cabinet'; partsRoot.name = 'Editable mechanisms'; effectsRoot.name = 'Playfield contact and insert light'; scene.add(cabinet, partsRoot, effectsRoot);
  function decal(parent, m, x, z, width, depth, elevation = .27) {
    const obj = new THREE.Mesh(geometry.plane, m);
    obj.rotation.x = -Math.PI / 2; obj.position.set(x, elevation, z); obj.scale.set(width, depth, 1);
    obj.renderOrder = m.blending === THREE.AdditiveBlending ? 2 : 1;
    obj.raycast = () => {}; parent.add(obj); return obj;
  }
  function mesh(parent, geo, m, x, y, z, sx = 1, sy = 1, sz = 1, cast = true) {
    const obj = new THREE.Mesh(geo, m); obj.position.set(x, y, z); obj.scale.set(sx, sy, sz);
    obj.castShadow = cast; obj.receiveShadow = true; parent.add(obj); return obj;
  }
  const box = (parent, m, x, y, z, w, h, d, cast = true) => mesh(parent, geometry.box, m, x, y, z, w, h, d, cast);
  const cyl = (parent, m, x, y, z, r, h, g = geometry.cylinder) => mesh(parent, g, m, x, y, z, r, h, r);
  const screw = (parent, x, y, z, r) => {
    cyl(parent, mat.brushed, x, y, z, r, Math.max(.6, r * .3), geometry.hex);
    cyl(parent, mat.bright, x, y + r * .16, z, r * .64, Math.max(.45, r * .15));
  };
  box(cabinet, mat.woodDark, 0, -37, 0, W + 36, 44, H + 32);
  box(cabinet, mat.wood, 0, -13, 0, W + 28, 18, H + 24);
  box(cabinet, mat.floor, 0, -3, 0, W, 6, H, false);
  // Trim is outside the playable rectangle; physical collision walls below
  // are generated directly from FRAME, including the arch and launch channel.
  for (const x of [-W / 2 - 9, W / 2 + 9]) {
    box(cabinet, mat.wood, x, 5, 0, 18, 25, H + 24);
    box(cabinet, mat.brushed, x, 18, 0, 9, 4, H + 24);
    for (let z = -400; z <= 400; z += 112) screw(cabinet, x, 20.2, z, 3.2);
  }
  box(cabinet, mat.woodDark, 0, 5, -H / 2 - 9, W + 18, 25, 18);
  box(cabinet, mat.brushed, 0, 18, -H / 2 - 9, W + 18, 4, 12);
  box(cabinet, mat.wood, 0, -6, H / 2 + 10, W + 28, 33, 20);
  box(cabinet, mat.steel, 0, 10, H / 2 + 10, W + 28, 4, 22);
  // Launch lane and drain artwork are flat, never new colliders.
  box(cabinet, mat.brushed, 254, .12, 166, 26, .18, 540, false);
  box(cabinet, mat.drain, -15, .14, 429, 176, .18, 40, false);
  function rail(parent, length, radius, height = 19, m = mat.steel) {
    box(parent, m, length / 2, height / 2, 0, Math.max(.01, length), height, radius * 2);
    cyl(parent, m, 0, height / 2, 0, radius, height);
    cyl(parent, m, length, height / 2, 0, radius, height);
    box(parent, mat.bright, length / 2, height + .35, 0, Math.max(.01, length), .7, radius * 1.4);
  }
  function setSegment(group, x, y, x2, y2) {
    const p = boardToWorld(x, y); group.position.set(p.x, p.y, p.z);
    group.rotation.y = -Math.atan2(y2 - y, x2 - x);
  }
  for (const [x, y, x2, y2] of FRAME) {
    const g = new THREE.Group(); cabinet.add(g); setSegment(g, x, y, x2, y2);
    rail(g, Math.hypot(x2 - x, y2 - y), 3, 23);
  }
  // A shallow sparse grid helps in overhead inspection, not during play.
  const dots = [];
  for (let x = GRID * 3; x < W; x += GRID * 3) for (let y = GRID * 3; y < H; y += GRID * 3) {
    const p = boardToWorld(x, y, .45); dots.push(p.x, p.y, p.z);
  }
  const dotGeo = new THREE.BufferGeometry(); dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
  const grid = new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: '#a4c6cc', size: 1.4, transparent: true, opacity: .35 })); scene.add(grid);
  // Mechanical launch assembly: short axial steel shaft and a real helix mesh.
  const pl = new THREE.Group(); cabinet.add(pl); const p0 = boardToWorld(PLUNGER.x, PLUNGER.y + BALL_R); pl.position.set(p0.x, 0, p0.z);
  const shaft = cyl(pl, mat.steel, 0, 5, 7, 3, 13); shaft.rotation.x = Math.PI / 2;
  const head = box(pl, mat.bright, 0, 7, 0, 16, 10, 4);
  box(pl, mat.brass, 0, 5, 14, 19, 10, 3);
  const coilPoints = [];
  for (let i = 0; i <= 64; i++) { const t = i / 64; coilPoints.push(new THREE.Vector3(Math.cos(t * TAU * 4) * 5, Math.sin(t * TAU * 4) * 5, 12 * t)); }
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPoints), 64, .7, 6, false);
  const coil = mesh(pl, coilGeo, mat.bright, 0, 5, 0);
  const ball = mesh(scene, geometry.sphere, mat.ball, 0, BALL_R, 0, BALL_R, BALL_R, BALL_R); ball.visible = false;
  const ballShadow = decal(effectsRoot, contactMat, 0, 0, BALL_R * 3.8, BALL_R * 3.8, .31); ballShadow.visible = false;

  function makeFlipperSolid(len, factor, h) {
    const s = new THREE.Shape(), r0 = 11 * factor, r1 = 6 * factor;
    s.moveTo(0, r0); s.absarc(0, 0, r0, Math.PI / 2, Math.PI * 1.5, false);
    s.lineTo(len, -r1); s.absarc(len, 0, r1, Math.PI * 1.5, Math.PI * 2.5, false); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10, steps: 1 });
    geo.rotateX(-Math.PI / 2); return geo;
  }
  const entries = new Map();
  function makeEntry(p) {
    const group = new THREE.Group(); group.userData.partId = p.id; group.name = `${p.type} ${p.id}`; partsRoot.add(group);
    const r = p.r || 0, len = p.type === 'flipper' ? p.len : Math.hypot((p.x2 ?? p.x) - p.x, (p.y2 ?? p.y) - p.y);
    const unique = [], active = []; let restingMaterial = null, litMaterial = null;
    const effect = new THREE.Group(); effectsRoot.add(effect);
    // Floor decals live outside the selectable geometry (no oversized selection bounds).
    const circle = PART_TYPES[p.type].kind === 'circle';
    const width = circle ? r * 2.9 : len + (p.type === 'flipper' ? 36 : 20);
    const depth = circle ? r * 2.9 : p.type === 'flipper' ? 37 : 21;
    const center = circle ? 0 : len / 2;
    if (p.type !== 'rollover') decal(effect, contactMat, center, 0, width, depth);
    let glow = null;
    if (glowMats[p.type]) { glow = decal(effect, glowMats[p.type], center, 0, width * 1.52, depth * 1.72, .39); glow.visible = false; }
    const dynamic = (obj, off, on) => { active.push(obj); restingMaterial = off; litMaterial = on; };
    if (p.type === 'wall') {
      rail(group, len, 3, 20);
      if (len > 15) { screw(group, len * .05, 21, 0, 2); screw(group, len * .95, 21, 0, 2); }
    } else if (p.type === 'sling') {
      box(group, mat.rubber, len / 2, 9, 0, Math.max(.01, len), 18, 10);
      const band = box(group, mat.teal, len / 2, 13, 0, Math.max(.01, len), 5, 9.6); dynamic(band, mat.teal, mat.tealOn);
      cyl(group, mat.rubber, 0, 9, 0, 5, 18); cyl(group, mat.rubber, len, 9, 0, 5, 18);
      screw(group, 0, 19, 0, 4); screw(group, len, 19, 0, 4);
      if (len > 20) box(group, mat.steel, len * .5, 16, 0, len * .26, 2.5, 3.4);
    } else if (p.type === 'target') {
      box(group, mat.brushed, len / 2, 4, 0, Math.max(.01, len), 8, 8);
      const face = box(group, mat.gold, len / 2, 15, 0, Math.max(.01, len), 20, 8); dynamic(face, mat.gold, mat.goldOn);
      cyl(group, mat.gold, 0, 15, 0, 4, 20); cyl(group, mat.gold, len, 15, 0, 4, 20);
      if (len > 15) { screw(group, len * .09, 25.4, 0, 2.1); screw(group, len * .91, 25.4, 0, 2.1); }
    } else if (p.type === 'bumper') {
      const h = Math.max(6, Math.min(34, r * 1.06));
      cyl(group, mat.rubber, 0, h * .15, 0, r, h * .30);
      cyl(group, mat.brushed, 0, h * .42, 0, r * .86, h * .31);
      cyl(group, mat.steel, 0, h * .59, 0, r * .90, h * .15);
      cyl(group, mat.rubber, 0, h * .72, 0, r * .70, h * .17);
      const cap = cyl(group, mat.orange, 0, h * .91, 0, r * .66, h * .21); dynamic(cap, mat.orange, mat.orangeOn);
      cyl(group, mat.brass, 0, h * 1.025, 0, r * .25, h * .035);
      // A tiny domed jewel catches the environment, distinct from the rubber skirt.
      const jewel = mesh(group, geometry.sphere, mat.orange, 0, h * 1.01, 0, r * .32, h * .085, r * .32); jewel.castShadow = false;
      active.push(jewel);
      for (const sign of [-1, 1]) screw(group, sign * r * .77, h * .69, 0, r * .075);
    } else if (p.type === 'rollover') {
      cyl(group, mat.brushed, 0, .55, 0, r, 1.1);
      const lens = cyl(group, mat.cyan, 0, 1.0, 0, r * .83, 1.05); dynamic(lens, mat.cyan, mat.cyanOn);
      box(group, mat.steel, 0, 2.1, 0, r * .14, 1.5, r * 1.13);
    } else if (p.type === 'post') {
      const h = Math.max(5, Math.min(22, r * 1.5 + 3));
      cyl(group, mat.rubber, 0, h / 2, 0, r, h);
      cyl(group, mat.steel, 0, h + 1, 0, r * .72, 2);
      screw(group, 0, h + 2.2, 0, r * .53);
    } else if (p.type === 'flipper') {
      const outer = makeFlipperSolid(len, 1, 11), inner = makeFlipperSolid(len, .75, 12.5); unique.push(outer, inner);
      mesh(group, outer, mat.red, 0, 3, 0); mesh(group, inner, mat.nylon, 0, 3, 0);
      screw(group, 0, 16, 0, 4.4);
    }
    return { group, effect, glow, active, restingMaterial, litMaterial, unique, signature: shapeKey(p) };
  }
  function shapeKey(p) {
    return p.type === 'flipper' ? `${p.type}:${p.len}` : PART_TYPES[p.type].kind === 'circle' ? `${p.type}:${p.r}` : `${p.type}:${Math.hypot(p.x2 - p.x, p.y2 - p.y).toFixed(4)}`;
  }
  function removeEntry(id) {
    const e = entries.get(id); if (!e) return;
    partsRoot.remove(e.group); effectsRoot.remove(e.effect); e.unique.forEach(g => g.dispose()); entries.delete(id);
  }
  const selection = new THREE.BoxHelper(new THREE.Group(), '#ffd58b'); selection.visible = false; scene.add(selection);
  function sync(parts, game, selected, build) {
    const seen = new Set(); const angles = new Map(game?.flippers?.map(f => [f.id, f.a]) || []);
    for (const p of parts) {
      seen.add(p.id); let e = entries.get(p.id); const signature = shapeKey(p);
      if (!e || e.signature !== signature) { removeEntry(p.id); e = makeEntry(p); entries.set(p.id, e); }
      if (p.type === 'flipper') { const g = flipperGeom(p, angles.get(p.id) ?? FLIPPER_REST); setSegment(e.group, g.x1, g.y1, g.x2, g.y2); }
      else if (PART_TYPES[p.type].kind === 'segment') setSegment(e.group, p.x, p.y, p.x2, p.y2);
      else { const pos = boardToWorld(p.x, p.y); e.group.position.set(pos.x, pos.y, pos.z); }
      e.effect.position.copy(e.group.position); e.effect.quaternion.copy(e.group.quaternion);
      const lit = !!(game && (game.flash[p.id] > 0 || game.lit[p.id]));
      for (const obj of e.active) obj.material = lit ? e.litMaterial : e.restingMaterial;
      if (e.glow) e.glow.visible = lit;
    }
    for (const id of entries.keys()) if (!seen.has(id)) removeEntry(id);
    const chosen = build && selected ? entries.get(selected) : null;
    selection.visible = !!chosen; if (chosen) selection.setFromObject(chosen.group);
    grid.visible = build;
    ball.visible = !!game?.ball;
    ballShadow.visible = ball.visible;
    if (game?.ball) { const b = boardToWorld(game.ball.x, game.ball.y, BALL_R); ball.position.set(b.x, b.y, b.z); ballShadow.position.x = b.x; ballShadow.position.z = b.z; }
    const charge = Math.min(1, Math.max(0, game?.plunger?.charge || 0));
    head.position.z = charge * 6; coil.position.z = charge * 6; coil.scale.z = 1 - charge * .5;
  }
  function setAccent(accent) {
    const c = new THREE.Color(/^#[\da-f]{3,8}$/i.test(accent) ? accent : '#4ca5b8');
    mat.floor.color.set('#203844').lerp(c, .055);
  }
  function useDirectLighting() {
    // Older GPUs without a usable PMREM still get visible metal and highlights.
    for (const m of Object.values(mat)) if (m.metalness > .5) { m.metalness *= .52; }
  }
  function dispose() {
    for (const id of entries.keys()) removeEntry(id);
    Object.values(geometry).forEach(g => g.dispose()); Object.values(mat).forEach(m => m.dispose());
    coilGeo.dispose(); dotGeo.dispose(); grid.material.dispose(); selection.geometry.dispose(); selection.material.dispose();
    contactMat.dispose(); Object.values(glowMats).forEach(m => m.dispose()); maps.dispose();
    scene.remove(cabinet, partsRoot, effectsRoot, grid, ball, selection);
  }
  return { scene, entries, cabinet, partsRoot, effectsRoot, ball, ballShadow, head, coil, selection, sync, setAccent, useDirectLighting, dispose };
}

// WebGL-specific wrapper; the world above is also usable in headless tests.
export function createPinball3D(canvas, { onContextLost } = {}) {
  const kit = createScene(canvas, { THREE, fov: 40, near: 2, far: 12000, clearColor: 0x18262e, maxDpr: 1.5, maxPixels: 1200000 });
  const { renderer, scene, camera, syncSize } = kit;
  const world = createPinballWorld(scene);
  // Match the bright softbox reflections with a warm, directional key and
  // a much weaker cool fill. Ambient is kept restrained to retain form.
  let environment = null;
  try { environment = installPinballEnvironment(renderer, scene); }
  catch (error) { world.useDirectLighting(); console.warn('Pinball reflections unavailable; using direct lighting.', error); }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight('#e0eafa', '#8a654b', environment ? .68 : 1.55));
  const key = new THREE.DirectionalLight('#ffeed7', 2.25); key.position.set(-520, 950, -350); key.castShadow = true;
  key.shadow.camera.left = -670; key.shadow.camera.right = 670; key.shadow.camera.top = 710; key.shadow.camera.bottom = -710;
  key.shadow.camera.near = 10; key.shadow.camera.far = 2400; const shadowSize = kit.constrained ? 1024 : 1536;
  key.shadow.mapSize.set(shadowSize, shadowSize); key.shadow.normalBias = .65; key.shadow.bias = -.00012; key.shadow.radius = 2;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#b3d9ff', .66); fill.position.set(440, 420, 540); scene.add(fill);
  const rim = new THREE.DirectionalLight('#f5e7d8', .55); rim.position.set(240, 550, -720); scene.add(rim);
  const ortho = new THREE.OrthographicCamera(-350, 350, 500, -500, 2, 12000);
  const controls = new OrbitControls(camera, canvas); controls.enablePan = false; controls.enableDamping = false; controls.enableZoom = true;
  controls.minPolarAngle = .23; controls.maxPolarAngle = 1.02; controls.minAzimuthAngle = -.72; controls.maxAzimuthAngle = .72;
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPoint = new THREE.Vector3();
  let view = 'perspective', build = true, needsFit = true, lost = false;
  function activeCamera() { return view === 'overhead' ? ortho : camera; }
  function fit() {
    const aspect = Math.max(.1, canvas.clientWidth / Math.max(1, canvas.clientHeight));
    fitPinballCamera(camera, aspect, 'perspective'); fitPinballCamera(ortho, aspect, 'overhead');
    controls.target.fromArray(camera.userData.pinballTarget); const d = camera.position.distanceTo(controls.target); controls.minDistance = d * .69; controls.maxDistance = d * 1.5; controls.update(); needsFit = false;
  }
  function setView(next, isBuild) { view = next; build = isBuild; controls.enabled = isBuild && view === 'perspective'; needsFit = true; }
  function draw(parts, game, selected, isBuild) {
    if (lost || !canvas.clientWidth || !canvas.clientHeight) return;
    if (syncSize() || needsFit) fit();
    controls.enabled = isBuild && view === 'perspective';
    world.sync(parts, game, selected, isBuild);
    renderer.render(scene, activeCamera());
  }
  function prepareRay(clientX, clientY) {
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return false;
    mouse.set((clientX - r.left) / r.width * 2 - 1, 1 - (clientY - r.top) / r.height * 2);
    ray.setFromCamera(mouse, activeCamera()); return true;
  }
  function pick(clientX, clientY) {
    if (!prepareRay(clientX, clientY)) return null;
    const intersections = ray.intersectObjects(world.partsRoot.children, true);
    for (const i of intersections) { let o = i.object; while (o && !o.userData.partId) o = o.parent; if (o?.userData.partId) return o.userData.partId; }
    return null;
  }
  function projectToBoard(clientX, clientY) {
    if (!prepareRay(clientX, clientY) || !ray.ray.intersectPlane(plane, hitPoint)) return null;
    return worldToBoard(hitPoint.x, hitPoint.z);
  }
  const contextLost = e => { e.preventDefault(); lost = true; onContextLost?.(); };
  canvas.addEventListener('webglcontextlost', contextLost);
  return { setView, draw, pick, projectToBoard, setAccent: world.setAccent, fit: () => { needsFit = true; },
    dispose() { controls.dispose(); canvas.removeEventListener('webglcontextlost', contextLost); world.dispose(); environment?.dispose(); key.shadow.dispose(); kit.dispose(); } };
}
