import { surfaceMap } from '../rosetta3d/surface-map.mjs';
import { readProgress, saveProgress, resumePlanet, anglesFor } from './scene-progress.mjs';
import { sceneHud } from './scene-hud.mjs';
import { selectionAudio } from './selection-audio.mjs';
// Solar System Walk (vr/solar-system.html): the Sun behind you, the eight planets in a
// line down a walkway. Distances are squashed and small planets swollen (the page says
// so); order, size ranking and every fact are real.
import { THREE } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { createRig, createPointer, mountVRButton, createPanel } from '../xr-kit.mjs';

import { createPlanet, cycle, satellites } from '../rosetta3d/planet-view.mjs';
import { orbitMap } from './orbit-map.mjs';

const EARTH_KM = 12742;
// km wide, AU from the Sun, day = solar day, year in Earth days, colours for the bands.
const PLANETS = [
  { name: 'Mercury', km: 4879, au: 0.39, day: '176 Earth days', year: 88, colors: ['#9c968f', '#7d776f', '#b5afa6'], note: 'Smallest planet. No air to hold heat: 430 °C by day, −180 °C at night.' },
  { name: 'Venus', km: 12104, au: 0.72, day: '117 Earth days', year: 225, colors: ['#e8cf96', '#d9b77a', '#f1dfb2'], note: 'Hottest planet (about 465 °C) because thick carbon dioxide traps the heat. Spins backwards.' },
  { name: 'Earth', km: 12742, au: 1.0, day: '24 hours', year: 365.25, colors: ['#2a64b8', '#3f8f4a', '#2a64b8', '#e9f2ff'], earth: true, note: 'The only planet known to have life, and liquid water on its surface. One Moon.' },
  { name: 'Mars', km: 6779, au: 1.52, day: '24 h 40 min', year: 687, colors: ['#b5532e', '#9a4325', '#cf7a4f'], note: 'Rusty iron dust makes it red. Home of Olympus Mons, the tallest volcano we know of. Two small moons.' },
  { name: 'Jupiter', km: 139820, au: 5.2, day: '9 h 56 min', year: 4333, colors: ['#d8b48a', '#a8784f', '#efdcc0', '#b98a5e'], note: 'Biggest planet: over 1,300 Earths would fit inside. The Great Red Spot is a storm wider than Earth.' },
  { name: 'Saturn', km: 116460, au: 9.54, day: '10 h 33 min', year: 10759, colors: ['#e6d3a3', '#cdb37c', '#f0e4c4'], rings: true, note: 'Its rings are billions of chunks of ice and rock, some as small as sand, some as big as a house.' },
  { name: 'Uranus', km: 50724, au: 19.2, day: '17 h 14 min', year: 30687, colors: ['#9fdbe3', '#8ccdd6', '#b5e6ec'], tilt: 98, note: 'Tipped on its side (98°), so each pole gets about 42 years of sunlight, then 42 years of dark.' },
  { name: 'Neptune', km: 49244, au: 30.1, day: '16 h 6 min', year: 60190, colors: ['#3b62d6', '#2f50b5', '#5a7ee6'], note: 'Fastest winds in the solar system, over 2,000 km/h. Found by maths before anyone saw it.' }
];

const LIGHT_SECONDS_PER_AU = 499;
// Flat marks laid a few mm above the floor z-fight with it at distance (the depth
// buffer can't separate them past ~20 m), which flickers badly in stereo. Pull them toward the camera.
const decal = color => new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const radiusOf = p => 0.22 * Math.pow(p.km / EARTH_KM, 0.55);
const distanceOf = p => 3.5 + 7 * Math.pow(p.au, 0.62);
const fmtKm = km => `${km.toLocaleString('en-US')} km`;
function fmtYear(days) {
  return days < 1000 ? `${days} days` : `${(days / 365.25).toFixed(days < 20000 ? 1 : 0)} years`;
}
function fmtLight(au) {
  const s = au * LIGHT_SECONDS_PER_AU;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${(s / 3600).toFixed(1)} hours`;
}
function facts(p) {
  return [
    `${fmtKm(p.km)} wide · ${p.au} AU from the Sun`,
    `Day: ${p.day} · Year: ${fmtYear(p.year)}`,
    `Sunlight takes ${fmtLight(p.au)} to get here.`,
    p.note
  ];
}

const prompts = [
  'Which impact craters can you trace? Compare this airless landscape with Venus.',
  'You are seeing clouds. Why can’t you see the rocky ground beneath them?',
  'Show a crescent. Where do city lights appear as daylight fades?',
  'Find the bright polar ice. Which of the two small moons moves faster?',
  'Track the four large moons. How does orbital speed change with distance?',
  'Look for the dark gap between the main rings. Why do the rings look elliptical?',
  'Look at the tilted globe. What happens to daylight at a pole during its summer?',
  'Watch Triton orbit in reverse. Compare Neptune’s year with Mercury’s on the map.'
];
const $ = id => document.getElementById(id);
const canvas = document.getElementById('vr-canvas');
const status = document.getElementById('vr-status');
let view;
try {
  view = createScene(canvas, { THREE, clearColor: 0x02040a, fov: 70, far: 400 });
} catch {
  status.textContent = '3D graphics are unavailable on this device. The planet table below has every fact.';
}

function buildTable(returnToWalk, planetMeshes, pointer, showInfo, map) {
  // Flat-page table, with Go buttons that move you to each planet.
  const rows = document.getElementById('planet-rows');
  PLANETS.forEach((p, i) => {
    const tr = document.createElement('tr');
    const cells = [p.name, fmtKm(p.km), `${p.au} AU`, p.day, fmtYear(p.year), fmtLight(p.au)];
    cells.forEach((text, c) => {
      const cell = document.createElement(c === 0 ? 'th' : 'td');
      if (c === 0) cell.scope = 'row';
      cell.textContent = text;
      tr.append(cell);
    });
    if (!view) { tr.append(document.createElement('td')); rows.append(tr); return; }
    const td = document.createElement('td');
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'vr-go';
    go.textContent = 'Go';
    go.setAttribute('aria-label', `Go to ${p.name}`);
    go.addEventListener('click', () => {
      returnToWalk();
      map.mesh.visible = false;
      const group = planetMeshes[i];
      pointer.teleportTo(new THREE.Vector3(0, 0, group.position.z + group.userData.reach + 1.6));
      pointer.face(group.position);
      showInfo(group);
      canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    td.append(go);
    tr.append(td);
    rows.append(tr);
  });

}

if (!view) {
  $('solar-tools').style.display = 'none';
  buildTable();
}
if (view) {
  const { renderer, scene, camera, syncSize } = view;
  const rig = createRig(THREE, scene, camera);
  const cue = selectionAudio(THREE, renderer, camera);
  rig.rotation.y = 0; // facing −z, down the walkway
  rig.position.set(0, 0, 0.5);

  const walk = new THREE.Group();
  scene.add(walk);
  scene.add(new THREE.AmbientLight(0xc2d3ff, .32));
  const sunLight = new THREE.DirectionalLight(0xfff5e8, 3.1);
  sunLight.position.set(-8, 4.5, 10);
  scene.add(sunLight);

  // Floor: a dark disc you can teleport anywhere on, with a lit walkway.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 64), new THREE.MeshStandardMaterial({ color: 0x0b1222, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.userData.teleport = true;
  walk.add(floor);
  const walkLength = distanceOf(PLANETS[7]) + 6;
  const deck = decal(0xffffff);
  deck.map = surfaceMap(THREE,'deck');
  deck.map.repeat.y = Math.round(walkLength / 1.2);
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(1.2, walkLength), deck);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(0, 0.002, -walkLength / 2 + 4);
  walkway.userData.teleport = true;
  walk.add(walkway);

  // Fixed sky on the inside of a sphere. The original clear colour is the fallback.
  new THREE.TextureLoader().load(new URL('../../textures/solar-system/milky-way-1k.webp',import.meta.url).href, map => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.repeat.x = -1;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(285,48,32),
      new THREE.MeshBasicMaterial({map,color:0x65708b,side:THREE.BackSide,depthWrite:false}));
    sky.rotation.set(.25,1.2,-.48);
    sky.renderOrder = -10;
    scene.add(sky);
  });
  // Stars.
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(2400 * 3);
  const starColors = [];
  const random = () => THREE.MathUtils.seededRandom();
  THREE.MathUtils.seededRandom(7541);
  const hues = [0xbad7ff,0xfff5e6,0xffd1a2,0xffffff];
  for (let i = 0; i < 2400; i++) {
    const v = new THREE.Vector3().setFromSphericalCoords(180+random()*60,
      Math.acos(2*random()-1),random()*Math.PI*2);
    const tint = new THREE.Color(hues[i%4]).multiplyScalar(.15+.85*random()**4);
    starColors.push(...tint.toArray());
    starPos.set([v.x, v.y, v.z], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ vertexColors:true, size: 0.66, sizeAttenuation: true }));
  scene.add(stars);

  // The Sun, behind the start point (turn around to see it).
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 48, 32), new THREE.MeshBasicMaterial({ color: 0xffc94a }));
  sun.position.set(0, 3, 6);
  sun.userData.info = {
    title: 'The Sun',
    lines: [
      '1,392,700 km wide: 109 Earths across.',
      'A star made mostly of hydrogen and helium. It holds 99.8% of all the mass in the solar system.',
      'Not to scale here either: at this walk’s size it would fill the room.'
    ]
  };
  // A soft corona behind the opaque solar disc, with no full-screen bloom pass.
  const halo = document.createElement('canvas');
  halo.width = halo.height = 256;
  const ctx = halo.getContext('2d');
  const radial = ctx.createRadialGradient(128,128,0,128,128,128);
  radial.addColorStop(0,'#fff6ba');
  radial.addColorStop(.46,'#ffbe59');
  radial.addColorStop(.55,'rgba(255,148,38,.44)');
  radial.addColorStop(.76,'rgba(255,112,20,.09)');
  radial.addColorStop(1,'rgba(255,94,12,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0,0,256,256);
  const corona = new THREE.CanvasTexture(halo);
  corona.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:corona,
    blending:THREE.AdditiveBlending, transparent:true, depthWrite:false}));
  glow.scale.set(10,10,1);
  sun.add(glow);
  walk.add(sun);

  const sunlight = sunLight.position.clone().normalize();
  const selectable = [sun];
  const planetMeshes = [];
  PLANETS.forEach((p, i) => {
    const r = radiusOf(p);
    const reach = p.rings ? r * 2.331 : r; // how far it sticks out, rings included
    const side = i % 2 === 0 ? -1 : 1;
    const group = new THREE.Group();
    group.position.set(side * (1.2 + reach), Math.max(1.35, r + 0.25), -distanceOf(p));
    const tilt = [0.03,177.4,23.44,25.2,3.1,26.7,98,28.3][i];
    const haze = [null,0xffcc83,0x529fff,0xe89563,0xeacdaf,0xf6d899,0x8beaff,0x408aff][i];
    const { axis, body } = createPlanet(THREE, p, r, tilt, haze, sunlight);
    group.add(axis);
    // A pad on the walkway beside each planet: the obvious place to teleport to.
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 40), decal(0x7cc4ff));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.004, group.position.z + 0.2);
    pad.userData.teleport = true;
    walk.add(pad);
    const label = createPanel(THREE, { width: 0.9, height: 0.22, title: p.name, lines: [] });
    label.position.set(0, r + 0.22, 0);
    group.add(label);
    group.userData = { info: { title: p.name, lines: facts(p) }, body, reach, axis, spin: cycle([180,210,60,62,35,38,48,46][i]), label };
    group.userData.inspect = () => {
      const copy = new THREE.Group();
      for (const child of group.children) {
        if (child === label) continue;
        const part = child.clone();
        part.scale.multiplyScalar(0.14 / reach);
        copy.add(part);
      }
      return copy;
    };
    walk.add(group);
    selectable.push(group);
    planetMeshes.push(group);
  });

  const map = orbitMap(THREE, PLANETS);
  walk.add(map.mesh);
  const cabin = new THREE.Group();
  cabin.visible = false;
  scene.add(cabin);
  // A fixed observation port keeps the horizon steady in stereo.
  const port = new THREE.Group();
  port.position.set(0, 1.91, -1.49);
  cabin.add(port);
  for (const [radius, tube, color] of [[1.27,.065,0x354461],[1.2,.009,0x78cdff],[1.35,.018,0x7593ab]]) {
    port.add(new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,96), new THREE.MeshBasicMaterial({color})));
  }
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.008,.039,.008), new THREE.MeshBasicMaterial({color:0xa9dbff}),60);
  for (let i=0; i<60; i++) {
    const a = i*Math.PI/30;
    ticks.setMatrixAt(i,new THREE.Matrix4().makeRotationZ(a).setPosition(-1.27*Math.sin(a),1.27*Math.cos(a),.067));
  }
  port.add(ticks);
  const controls = [];
  function control(parent, x, y, title, action) {
    const button = createPanel(THREE, { width: 1.12, height: .28, title });
    button.position.set(x, y, -2);
    button.userData.action = action;
    controls.push(button);
    parent.add(button);
    return button;
  }
  let stop = 0, days = 0, elapsed = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let globe, moons, nextDraw = 0;
  const guide = createPanel(THREE, { width: 1.75, height: .86 });
  guide.position.set(0, .73, -2.15);
  cabin.add(guide);
  const next = control(cabin, .59, .12, 'Next', () => stop === 7 ? returnToWalk() : observe(stop+1));
  control(cabin, -.59, .12, 'Walkway', returnToWalk);
  control(walk, 1.8, 1.95, 'Walkway', () => $('walk').click());
  control(walk, 1.8, 1.6, 'Expedition', resume);
  const pauseButtons = [control(walk, 1.8, 1.25, 'Pause', toggle), control(cabin, 1.5, .72, 'Pause', toggle)];
  function toggle() { paused = !paused; syncMotion(); }
  function syncMotion() {
    $('motion').textContent = paused ? 'Resume' : 'Pause';
    for (const button of pauseButtons) button.userData.setText($('motion').textContent);
  }
  syncMotion();
  const systems = []; // Build each moon system only on its first visit.
  function home() {
    pointer.teleportTo(new THREE.Vector3(0,0,.5));
    if (!renderer.xr.isPresenting) pointer.face(new THREE.Vector3(0,1.58,-2.1));
    info.visible = false;
  }
  // Record three distinct illumination angles on the same world, in any order.
  const saved = readProgress('solar-walk');
  const logs = PLANETS.map((_,i) => anglesFor(saved,i));
  let lastPlanet = saved.last;
  function resume() {
    const index = resumePlanet(logs,lastPlanet);
    angle = [0,1,2].find(a => !logs[index].has(a)) ?? 0;
    lightButton.textContent = lightNames[angle];
    lightPanel.userData.setText(lightNames[angle]);
    observe(index);
  }
  function tourTitle() {
    const count = logs.filter(row => row.size===3).length;
    return count===8 ? 'Revisit planets' : logs.some(row => row.size) ? 'Resume expedition' : 'Start expedition';
  }
  $('tour').textContent = tourTitle();
  const progressHud = sceneHud(canvas, 'Solar System Walk',
    'Start an expedition. See each planet in three different lights.', 'Expedition complete');
  function refreshProgress() {
    progressHud(logs.map((log,i) => ({name:PLANETS[i].name, started:log.size/3, done:log.size===3})), 'worlds logged');
  }
  refreshProgress();
  if (logs.some(row => row.size)) {
    $('field-log').hidden = false;
    $('field-log').textContent = logs.every(row => row.size===3) ? '★ Solar explorer · All 24 views logged' :
      'Continue at ' + PLANETS[resumePlanet(logs,lastPlanet)].name + ' · ' + logs.reduce((n,row)=>n+row.size,0) + '/24 views saved';
  }
  const findings = [
    'Craters cast longer shadows near the day-night boundary.',
    'The bright crescent is sunlight reflected by the cloud tops.',
    'Half of Earth faces the Sun even when you see a thin crescent.',
    'The edge of daylight crosses the surface as Mars turns.',
    'Jupiter’s bands are clouds, visible where sunlight reaches them.',
    'The rings can cast shadows across Saturn’s cloud tops.',
    'The tilted axis changes which pole faces the Sun.',
    'Even distant Neptune has a sunlit side and a night side.'
  ];
  function recordView() {
    const p = PLANETS[stop], log = logs[stop];
    log.add(angle);
    lastPlanet = stop;
    const stored = saveProgress('solar-walk',{views: logs.map(row => [...row]), last:stop});
    refreshProgress();
    const count = logs.filter(item => item.size === 3).length;
    const hint = log.size === 3 ? findings[stop] : 'Change the light. Does the planet itself change shape?';
    const progress = log.size + '/3 views · ' + count + '/8 worlds logged';
    guide.userData.setText(count === 8 ? 'Expedition complete · '+p.name : (stop+1)+' / 8   '+p.name, [progress, prompts[stop], hint]);
    $('field-log').hidden = false;
    $('field-log').textContent = (count === 8 ? 'Expedition complete! ' : '') + p.name + ' · ' + p.au + ' AU · ' + fmtKm(p.km) + ' wide · ' + progress + ' — ' + hint + (stored ? '' : ' · Session only');
  }
  let angle = 0;
  const angles = [[-8,4.5,10], [-10,0,0], [-6,1,-9]];
  const lightNames = ['Light from side', 'Show crescent', 'Restore light'];
  const lightButton = $('phase-light');
  const lightPanel = control(cabin, -1.5, .72, lightNames[0], cycleLight);
  function aimLight() {
    sunlight.set(...angles[angle]).normalize();
    sunLight.position.copy(sunlight).multiplyScalar(10).add(globe.position);
  }
  function cycleLight() {
    if (!cabin.visible) return;
    angle = (angle+1)%angles.length;
    aimLight();
    lightButton.textContent = lightNames[angle];
    lightPanel.userData.setText(lightNames[angle]);
    recordView();
    cue(lightPanel,480);
  }
  lightButton.onclick = cycleLight;
  function returnToWalk() {
    lightButton.hidden = true;
    const completed = logs.filter(log => log.size === 3).length;
    $('field-log').hidden = !logs.some(log => log.size);
    $('field-log').textContent = completed === 8 ? 'Expedition complete! All eight worlds show phases. The viewing angle changes how much of the lit half you see.' :
      completed + '/8 worlds logged. Visit ' + PLANETS[logs.findIndex(log => log.size < 3)].name + ' and try all three light angles.';
    cabin.visible = false;
    walk.visible = true;
    map.mesh.visible = true;
    $('visit').value = '';
    $('tour').textContent = tourTitle();
    sunLight.castShadow = false;
    sunLight.position.set(-8,4.5,10);
    sunlight.copy(sunLight.position).normalize();
    sunLight.target.position.set(0,0,0);
    home();
  }
  renderer.shadowMap.enabled = true;
  sunLight.shadow.mapSize.set(1024,1024);
  Object.assign(sunLight.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6,near:1,far:20});
  sunLight.shadow.camera.updateProjectionMatrix();
  sunLight.shadow.normalBias = .003;
  scene.add(sunLight.target);
  function observe(i) {
    stop = i;
    home();
    walk.visible = false;
    cabin.visible = true;
    if (globe) cabin.remove(globe);
    const p = PLANETS[i];
    const source = planetMeshes[i].userData;
    globe = new THREE.Group();
    globe.position.set(0,1.98,-2.45);
    globe.scale.setScalar((p.rings ? .46 : .73) / radiusOf(p));
    const axis = source.axis.clone();
    moons = systems[i] ??= satellites(THREE, i, radiusOf(p));
    axis.add(moons.system);
    globe.userData.surface = axis.children[0];
    globe.add(axis);
    cabin.add(globe);
    sunLight.target.position.copy(globe.position);
    lightButton.hidden = false;
    aimLight();
    cue(globe, 820 - i*55);
    sunLight.castShadow = true;
    recordView();
    next.userData.setText(i === 7 ? 'Finish' : 'Next');
    $('visit').value = String(i);
    $('tour').textContent = i === 7 ? 'Finish expedition' : 'Next planet';
  }
  function changeScale() {
    returnToWalk();
    $('scale').textContent = map.next();
    nextDraw = 0;
  }
  map.mesh.userData.action = changeScale;
  controls.push(map.mesh);
  PLANETS.forEach((p,i) => $('visit').add(new Option(p.name,i)));
  $('visit').onchange = e => e.target.value === '' ? returnToWalk() : observe(Number(e.target.value));
  $('tour').onclick = () => cabin.visible ? next.userData.action() : resume();
  $('home-orbit').onclick = returnToWalk;
  $('walk').onclick = () => {
    returnToWalk();
    pointer.teleportTo(new THREE.Vector3(0,0,-4));
    pointer.face(planetMeshes[0].position);
    map.mesh.visible = false;
  };
  $('scale').onclick = changeScale;
  $('motion').onclick = toggle;

  const info = createPanel(THREE, { width: 1.3, height: 0.95 });
  info.visible = false;
  walk.add(info);

  function showInfo(target) {
    cue(target);
    const { title, lines } = target.userData.info;
    info.userData.setText(title, lines);
    const at = target.getWorldPosition(new THREE.Vector3());
    const viewer = (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(new THREE.Vector3());
    // Float the card between you and the planet, a little to the side, facing you.
    const toViewer = viewer.clone().sub(at).setY(0).normalize();
    const side = new THREE.Vector3(-toViewer.z, 0, toViewer.x);
    const clearance = target === sun ? 3.4 : target.userData.reach + 0.45;
    info.position.copy(at).addScaledVector(toViewer, clearance).addScaledVector(side, 0.55);
    info.position.y = Math.max(1.3, Math.min(2.2, viewer.y - 0.05));
    info.lookAt(viewer.x, info.position.y, viewer.z);
    info.visible = true;
  }

  const targets = [...controls, ...selectable, ...walk.children.filter(o => o.userData.teleport)];
  const pointer = createPointer(THREE, renderer, {
    rig,
    camera,
    canvas,
    targets: () => targets,
    onSelect: hit => hit.object.userData.action ? hit.object.userData.action() : showInfo(hit.object),
    onHover: obj => {
      for (const group of planetMeshes) group.userData.body.material.emissive.setHex(group === obj ? 0x333333 : 0x000000);
    }
  });

  mountVRButton(renderer, { button: document.getElementById('vr-enter'), status, rig });

  buildTable(returnToWalk, planetMeshes, pointer, showInfo, map);
  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  const clock = new THREE.Clock();
  const viewer = new THREE.Vector3();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    if (!renderer.xr.isPresenting && (!visible || document.hidden)) return;
    if (!renderer.xr.isPresenting && syncSize()) {
      camera.fov = Math.max(70, THREE.MathUtils.radToDeg(2 * Math.atan(.5 / camera.aspect)));
      camera.updateProjectionMatrix();
    }
    if (!paused) {
      elapsed += dt;
      if (walk.visible) glow.material.opacity = .91 + .055*Math.sin(elapsed*.48);
      days += dt * Number($('speed').value);
    }
    if (walk.visible && rig.position.z > -1) map.mesh.visible = true;
    if (walk.visible && rig.position.z > -3 && elapsed >= nextDraw) {
      map.draw(days);
      nextDraw = elapsed + .065;
    }
    pointer.update();
    if (walk.visible) {
      (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(viewer);
      for (const group of planetMeshes) {
        const { body, spin } = group.userData;
        body.rotation.y = spin(elapsed);
        if (body.children.length) body.children[0].rotation.y = elapsed * .018;
        // Name tags turn to face you, so they read correctly from either side.
        const label = group.userData.label;
        const at = group.position;
        label.rotation.y = Math.atan2(viewer.x - at.x, viewer.z - at.z);
      }
    }
    if (cabin.visible) {
      const body = globe.userData.surface;
      body.rotation.y = planetMeshes[stop].userData.spin(elapsed);
      if (body.children.length) body.children[0].rotation.y = elapsed * .018;
      moons.update(elapsed * .02);
    }
    renderer.render(scene, camera);
  });
}
