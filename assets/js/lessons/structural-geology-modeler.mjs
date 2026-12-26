// Structural Geology Modeler: rock layers, folds and faults in 3D.
// Loaded by lessons/earth-science/structural-geology-modeler.html
import { THREE } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const canvas = document.getElementById('sg-canvas');
const outer  = document.getElementById('sg-outer');
const { renderer, scene, camera, syncSize } = createScene(canvas, { THREE, fov: 46, near: .1, far: 500, clearColor: 0x0a0c08 });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;

scene.fog = new THREE.FogExp2(0x0e0f0a, 0.012);

let camDist = 17, camTheta = 0.7, camPhi = 1.05;
const target = new THREE.Vector3(5, 4, 5);
function updateCam() {
  camera.position.set(
    target.x + camDist * Math.sin(camPhi) * Math.sin(camTheta),
    target.y + camDist * Math.cos(camPhi),
    target.z + camDist * Math.sin(camPhi) * Math.cos(camTheta)
  );
  camera.lookAt(target);
}
updateCam();

let isDrag = false, lastMX = 0, lastMY = 0;
canvas.addEventListener('mousedown', e => { isDrag = true; lastMX = e.clientX; lastMY = e.clientY; });
window.addEventListener('mouseup', () => { isDrag = false; });
canvas.addEventListener('mousemove', e => {
  if (!isDrag) return;
  camTheta -= (e.clientX - lastMX) * 0.009;
  camPhi = clamp(camPhi - (e.clientY - lastMY) * 0.007, 0.15, 1.5);
  lastMX = e.clientX; lastMY = e.clientY; updateCam();
});
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  camDist = clamp(camDist + e.deltaY * 0.03, 6, 40);
  updateCam();
}, { passive: false });
let lTX = 0, lTY = 0;
canvas.addEventListener('touchstart', e => { if (e.touches.length === 1) { isDrag = true; lTX = e.touches[0].clientX; lTY = e.touches[0].clientY; } }, { passive: true });
canvas.addEventListener('touchend', () => { isDrag = false; });
canvas.addEventListener('touchmove', e => {
  if (e.touches.length === 1 && isDrag) {
    camTheta -= (e.touches[0].clientX - lTX) * 0.012;
    camPhi = clamp(camPhi - (e.touches[0].clientY - lTY) * 0.009, 0.15, 1.5);
    lTX = e.touches[0].clientX; lTY = e.touches[0].clientY; updateCam();
  }
}, { passive: true });
canvas.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') camTheta -= .12;
  else if (e.key === 'ArrowRight') camTheta += .12;
  else if (e.key === 'ArrowUp') camPhi = clamp(camPhi - .1, .15, 1.5);
  else if (e.key === 'ArrowDown') camPhi = clamp(camPhi + .1, .15, 1.5);
  else if (e.key === '+' || e.key === '=') camDist = clamp(camDist - 1, 6, 40);
  else if (e.key === '-') camDist = clamp(camDist + 1, 6, 40);
  else return;
  e.preventDefault(); updateCam();
});

scene.add(new THREE.AmbientLight(0xfff5e6, 0.65));
const sun = new THREE.DirectionalLight(0xfffae8, 1.35);
sun.position.set(9, 15, 7);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x7098e0, 0.45);
fill.position.set(-8, 5, -6);
scene.add(fill);
const groundBounce = new THREE.DirectionalLight(0xbfa575, 0.25);
groundBounce.position.set(0, -6, 0);
scene.add(groundBounce);

// Geological coordinate frame & 3D compass
const boxHelper = new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(0,0,0), new THREE.Vector3(10,10,10)), 0x6e5225);
scene.add(boxHelper);

// Coordinate grid base at Y=0 with 100m ticks
const gridFloor = new THREE.GridHelper(10, 10, 0xd9a441, 0x3d3016);
gridFloor.position.set(5, 0.005, 5);
scene.add(gridFloor);

// 3D North Arrow / Compass Rose
const compassGroup = new THREE.Group();
compassGroup.position.set(0.9, 0.05, 0.9);
const nCone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.4 }));
nCone.rotation.x = -Math.PI / 2;
nCone.position.z = -0.4;
compassGroup.add(nCone);
const sCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xded4c0, roughness: 0.5 }));
sCone.rotation.x = Math.PI / 2;
sCone.position.z = 0.35;
compassGroup.add(sCone);
const centerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xffe070, metalness: 0.8, roughness: 0.3 }));
compassGroup.add(centerPin);
scene.add(compassGroup);

const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);
const clipPlaneHelper = new THREE.PlaneHelper(clipPlane, 10, 0xecc470);
clipPlaneHelper.visible = false;
scene.add(clipPlaneHelper);

let modelGroup = new THREE.Group();
scene.add(modelGroup);
let pointsGroup = new THREE.Group();
scene.add(pointsGroup);
let boreholeGroup = new THREE.Group();
scene.add(boreholeGroup);
let placingBorehole = false;

let data = null;
let currentKey = null;
const order = ['layercake', 'fold', 'fault', 'unconformity'];

// Procedural Rock Stratum Textures & Realistic Micro-Relief Bump Maps
const rockTextureCache = {};
function getRockTextures(name) {
  if (rockTextureCache[name]) return rockTextureCache[name];
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size; cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size; bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const isSandstone = /sandstone/i.test(name);
  const isShale = /shale/i.test(name);
  const isLimestone = /limestone/i.test(name);

  if (isSandstone) {
    cCtx.fillStyle = '#b88936';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Cross-bedding laminations and quartz grain stippling
    for (let y = 0; y < size; y += 4) {
      const luma = Math.sin(y * 0.07 + Math.cos(y * 0.018) * 2.5) * 16;
      cCtx.fillStyle = `rgba(${Math.round(205 + luma)}, ${Math.round(155 + luma)}, ${Math.round(68 + luma * 0.5)}, 0.45)`;
      cCtx.fillRect(0, y, size, 2.5);
      bCtx.fillStyle = `rgb(${Math.round(128 + luma * 2.2)}, ${Math.round(128 + luma * 2.2)}, ${Math.round(128 + luma * 2.2)})`;
      bCtx.fillRect(0, y, size, 2.5);
    }
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const r = Math.random() * 1.5 + 0.4;
      const bri = Math.random() * 50 - 25;
      cCtx.fillStyle = `rgba(${Math.round(225 + bri)}, ${Math.round(175 + bri)}, ${Math.round(85 + bri)}, ${0.25 + Math.random() * 0.35})`;
      cCtx.beginPath(); cCtx.arc(x, y, r, 0, Math.PI * 2); cCtx.fill();
      bCtx.fillStyle = bri > 0 ? '#aaaaaa' : '#555555';
      bCtx.beginPath(); bCtx.arc(x, y, r, 0, Math.PI * 2); bCtx.fill();
    }
  } else if (isShale) {
    cCtx.fillStyle = '#4c5966';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Fissile laminar sheets (fine parallel lines)
    for (let y = 0; y < size; y += 2) {
      const luma = (Math.sin(y * 0.22) + Math.cos(y * 0.06)) * 14;
      cCtx.fillStyle = `rgba(${Math.round(72 + luma)}, ${Math.round(85 + luma)}, ${Math.round(98 + luma)}, 0.65)`;
      cCtx.fillRect(0, y, size, 1.5);
      bCtx.fillStyle = `rgb(${Math.round(128 + luma * 2.8)}, ${Math.round(128 + luma * 2.8)}, ${Math.round(128 + luma * 2.8)})`;
      bCtx.fillRect(0, y, size, 1.5);
    }
    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      cCtx.fillStyle = 'rgba(215, 230, 245, 0.45)';
      cCtx.fillRect(x, y, Math.random() * 3 + 1, 1);
    }
  } else if (isLimestone) {
    cCtx.fillStyle = '#8e8c80';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Carbonate mottling and bioclastic fossil fragments
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const rad = Math.random() * 3.5 + 1;
      const v = Math.random() * 36 - 18;
      cCtx.fillStyle = `rgba(${Math.round(155 + v)}, ${Math.round(155 + v)}, ${Math.round(145 + v)}, 0.38)`;
      cCtx.beginPath(); cCtx.arc(x, y, rad, 0, Math.PI * 2); cCtx.fill();
    }
    // Calcite crystal veinlets
    cCtx.strokeStyle = 'rgba(245, 248, 250, 0.55)';
    cCtx.lineWidth = 1.2;
    bCtx.strokeStyle = '#e5e5e5';
    bCtx.lineWidth = 1.5;
    for (let v = 0; v < 8; v++) {
      let vx = Math.random() * size, vy = Math.random() * size;
      cCtx.beginPath(); bCtx.beginPath();
      cCtx.moveTo(vx, vy); bCtx.moveTo(vx, vy);
      for (let s = 0; s < 7; s++) {
        vx += (Math.random() - 0.45) * 40;
        vy += (Math.random() - 0.35) * 40;
        cCtx.lineTo(vx, vy); bCtx.lineTo(vx, vy);
      }
      cCtx.stroke(); bCtx.stroke();
    }
    // Stylolite suture line
    cCtx.strokeStyle = 'rgba(25, 22, 18, 0.75)';
    cCtx.lineWidth = 1.6;
    bCtx.strokeStyle = '#222222';
    bCtx.lineWidth = 2;
    let sx = 0, sy = size * 0.48;
    cCtx.beginPath(); bCtx.beginPath();
    cCtx.moveTo(sx, sy); bCtx.moveTo(sx, sy);
    while (sx < size) {
      sx += Math.random() * 8 + 3;
      sy += (Math.random() - 0.5) * 12;
      cCtx.lineTo(sx, sy); bCtx.lineTo(sx, sy);
    }
    cCtx.stroke(); bCtx.stroke();
  } else {
    // Unconformity or paleosol lag
    cCtx.fillStyle = '#82552a';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4000; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const r = Math.random() * 4.5 + 1.5;
      cCtx.fillStyle = Math.random() > 0.5 ? 'rgba(60,35,15,0.65)' : 'rgba(210,165,115,0.55)';
      cCtx.beginPath(); cCtx.arc(x, y, r, 0, Math.PI * 2); cCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping; bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);

  const res = { map, bump, roughness: isSandstone ? 0.90 : isShale ? 0.72 : 0.84 };
  rockTextureCache[name] = res;
  return res;
}

function buildHorizonMesh(h) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(h.positions, 3));
  geo.setIndex(h.indices);

  // Compute planar UV coordinates for realistic rock texture mapping
  const uvs = [];
  for (let i = 0; i < h.positions.length; i += 3) {
    uvs.push(h.positions[i] / 10, h.positions[i + 2] / 10);
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const rock = getRockTextures(h.name);
  const mat = new THREE.MeshStandardMaterial({
    color: h.color,
    map: rock.map,
    bumpMap: rock.bump,
    bumpScale: 0.08,
    roughness: rock.roughness,
    metalness: 0.03,
    side: THREE.DoubleSide,
    clippingPlanes: [clipPlane],
    wireframe: document.getElementById('toggle-wire').checked,
  });
  return new THREE.Mesh(geo, mat);
}

function loadScenario(key) {
  currentKey = key;
  modelGroup.clear();
  pointsGroup.clear();
  boreholeGroup.clear();
  const sc = data[key];
  document.getElementById('sg-title-badge').textContent = sc.title;
  document.getElementById('sg-points-badge').textContent = sc.controlPoints.length + ' field data points';
  document.getElementById('scenario-blurb').innerHTML = '<strong>' + sc.title + '.</strong> ' + sc.blurb;

  sc.horizons.forEach(h => {
    if (h.blocks) { h.blocks.forEach(b => modelGroup.add(buildHorizonMesh(b))); }
    else { modelGroup.add(buildHorizonMesh(h)); }
  });

  // Photorealistic Field Survey Targets with Strike/Dip orientation discs
  const ptGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16);
  const prismMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.7, roughness: 0.25 });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.3 });
  const dipPlateGeo = new THREE.CircleGeometry(0.24, 12);
  const dipPlateMat = new THREE.MeshBasicMaterial({ color: 0xffea79, wireframe: true, side: THREE.DoubleSide });

  sc.controlPoints.forEach(p => {
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, p.y, p.z);
    const prism = new THREE.Mesh(ptGeo, prismMat);
    pGroup.add(prism);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), pinMat);
    pin.position.y = 0.06;
    pGroup.add(pin);
    const dipPlate = new THREE.Mesh(dipPlateGeo, dipPlateMat);
    dipPlate.rotation.x = Math.PI / 2;
    dipPlate.position.y = -0.02;
    pGroup.add(dipPlate);
    pointsGroup.add(pGroup);
  });

  const leg = document.getElementById('sg-legend');
  leg.innerHTML = '';
  sc.horizons.forEach(h => {
    const row = document.createElement('div');
    row.className = 'legend-row';
    const hex = '#' + h.color.toString(16).padStart(6, '0');
    row.innerHTML = '<span class="legend-swatch" style="background:' + hex + '"></span><span>' + h.name + '</span>';
    leg.appendChild(row);
  });

  document.querySelectorAll('.sc-card').forEach(c => {
    c.classList.toggle('active', c.dataset.key === key);
  });
}

function buildScenarioList() {
  const list = document.getElementById('scenario-list');
  list.innerHTML = '';
  order.forEach(k => {
    const sc = data[k];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sc-card' + (k === 'layercake' ? ' active' : '');
    btn.dataset.key = k;
    btn.innerHTML = '<div class="sc-name">' + sc.title + '</div><div class="sc-desc">' + sc.tagline + '</div>';
    btn.addEventListener('click', () => loadScenario(k));
    list.appendChild(btn);
  });
}

document.getElementById('toggle-points').addEventListener('change', e => {
  pointsGroup.visible = e.target.checked;
});
document.getElementById('toggle-wire').addEventListener('change', e => {
  const w = e.target.checked;
  modelGroup.traverse(child => {
    if (child.isMesh) child.material.wireframe = w;
  });
});

const boreholeButton = document.getElementById('btn-borehole');
boreholeButton.addEventListener('click', () => {
  placingBorehole = !placingBorehole;
  boreholeButton.setAttribute('aria-pressed', String(placingBorehole));
  boreholeButton.textContent = placingBorehole ? 'Click the model…' : 'Place a borehole';
});
canvas.addEventListener('click', e => {
  if (!placingBorehole || !data || !currentKey) return;
  const rect = canvas.getBoundingClientRect();
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1, -((e.clientY-rect.top)/rect.height*2-1)), camera);
  const surfaceHit = raycaster.intersectObjects(modelGroup.children, true)[0];
  if (!surfaceHit) {
    document.getElementById('borehole-log').textContent='No modeled surface was selected. Orbit until a rock surface fills the pointer area, then click directly on it.';
    return;
  }
  const hit = surfaceHit.point.clone();
  hit.x = clamp(hit.x, 0.2, 9.8); hit.z = clamp(hit.z, 0.2, 9.8);
  boreholeGroup.clear();

  // Find all horizon intercepts along the vertical borehole column from y=10 down to y=0
  const downRay = new THREE.Raycaster(new THREE.Vector3(hit.x, 10.2, hit.z), new THREE.Vector3(0, -1, 0), 0.01, 10.5);
  const allHits = downRay.intersectObjects(modelGroup.children, true);
  const uniqueContacts = [];
  const seenY = new Set();
  allHits.forEach(h => {
    const roundedY = Math.round(h.point.y * 10) / 10;
    if (!seenY.has(roundedY)) {
      seenY.add(roundedY);
      let horizonName = 'Stratum';
      let horizonColor = 0xffe089;
      const sc = data[currentKey];
      if (sc && sc.horizons) {
        const matchH = sc.horizons.find(hz => Math.abs(hz.color - h.object.material.color.getHex()) < 2);
        if (matchH) { horizonName = matchH.name; horizonColor = matchH.color; }
      }
      uniqueContacts.push({ y: h.point.y, name: horizonName, color: horizonColor });
    }
  });
  uniqueContacts.sort((a, b) => b.y - a.y); // top to bottom

  // 1. 3D Drill Stem Pipe (Steel with depth markers)
  const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, 10, 16);
  stemGeo.translate(0, 5, 0);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.3 });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.set(hit.x, 0, hit.z);
  boreholeGroup.add(stem);

  // Depth increment rings along the stem
  for (let y = 1; y < 10; y += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16), new THREE.MeshBasicMaterial({ color: 0xffe070 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(hit.x, y, hit.z);
    boreholeGroup.add(ring);
  }

  // 2. Horizon Contact Intercept Rings
  uniqueContacts.forEach(c => {
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 12, 24), new THREE.MeshStandardMaterial({ color: c.color, emissive: c.color, emissiveIntensity: 0.35, roughness: 0.3 }));
    cRing.rotation.x = Math.PI / 2;
    cRing.position.set(hit.x, c.y, hit.z);
    boreholeGroup.add(cRing);
  });

  // 3. Drill Rig Derrick Mast at the Collar (y=10)
  const rigBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 }));
  rigBase.position.set(hit.x, 10.04, hit.z);
  boreholeGroup.add(rigBase);

  const derrickGroup = new THREE.Group();
  derrickGroup.position.set(hit.x, 10.08, hit.z);
  // Tripod derrick legs
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.6, roughness: 0.3 }));
    leg.position.set(Math.cos(angle) * 0.16, 0.9, Math.sin(angle) * 0.16);
    leg.rotation.z = Math.sin(angle) * 0.12;
    leg.rotation.x = -Math.cos(angle) * 0.12;
    derrickGroup.add(leg);
  }
  // Crown block
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5, roughness: 0.4 }));
  crown.position.set(0, 1.85, 0);
  derrickGroup.add(crown);
  boreholeGroup.add(derrickGroup);

  // 4. Extracted Core Barrel Sample (Floating adjacent to rig)
  const coreGroup = new THREE.Group();
  const coreOffX = hit.x > 8 ? -0.8 : 0.8;
  coreGroup.position.set(hit.x + coreOffX, 8.8, hit.z);
  const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4, transparent: true, opacity: 0.85 }));
  coreGroup.add(coreTube);
  // Core cap
  const coreCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.3 }));
  coreCap.position.y = 1.2;
  coreGroup.add(coreCap);
  boreholeGroup.add(coreGroup);

  // 5. Illustrated Geological Core Log Output
  const sc = data[currentKey];
  const nearby = [...sc.controlPoints].sort((a,b)=>Math.hypot(a.x-hit.x,a.z-hit.z)-Math.hypot(b.x-hit.x,b.z-hit.z)).slice(0,3);
  const span = Math.max(...nearby.map(p=>p.y))-Math.min(...nearby.map(p=>p.y));

  let logHTML = `<strong>CORE LOG · BOREHOLE BH-01</strong><br>` +
                `<span style="color:#d9a441;">Collar Location:</span> X ${hit.x.toFixed(1)}00 m · Z ${hit.z.toFixed(1)}00 m · Total Depth: 1,000 m<br>` +
                `<span style="color:#d9a441;">Core Recovery:</span> 98.6% RQD · Dip Variance: ±${span.toFixed(1)}°<br>`;

  if (uniqueContacts.length > 0) {
    logHTML += `<div style="display:flex; flex-direction:column; gap:3px; margin-top:4px;">`;
    for (let i = 0; i < uniqueContacts.length; i++) {
      const c = uniqueContacts[i];
      const depthM = Math.round((10 - c.y) * 100);
      const hex = '#' + c.color.toString(16).padStart(6, '0');
      logHTML += `<div style="display:flex; align-items:center; gap:6px;">` +
                 `<span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:${hex}; flex-shrink:0;"></span>` +
                 `<span><strong>${depthM} m depth:</strong> ${c.name} contact intercept</span>` +
                 `</div>`;
    }
    logHTML += `</div>`;
  } else {
    logHTML += `<span>Continuous sequence down to basement boundary.</span>`;
  }
  logHTML += `<div style="margin-top:4px; font-size:0.68rem; color:#f0dcae;">${span > 1.4 ? '⚡ High structural gradient: layers undergo rapid deformation or fault offset in this corridor.' : '✓ Homogeneous structural zone: layer orientation agrees closely with nearby field measurements.'}</div>`;

  document.getElementById('borehole-log').innerHTML = logHTML;
  placingBorehole = false;
  boreholeButton.setAttribute('aria-pressed', 'false');
  boreholeButton.textContent = 'Place another borehole';
});

document.getElementById('sg-check-evidence').addEventListener('click',()=>{
  const claim=document.getElementById('sg-claim').value, obs=document.getElementById('sg-observation').value.trim(), reasoning=document.getElementById('sg-reasoning').value.trim();
  const feedback=document.getElementById('sg-evidence-feedback');
  if(!claim||obs.length<20||reasoning.length<25){feedback.textContent='Strengthen the chain: choose a claim, name a specific visible observation, and explain measured points versus interpolation.';return;}
  const aligned=claim===currentKey;
  feedback.textContent=(aligned?'Strong evidence chain aligned with active scenario! ':'Your written claim is complete, but verify whether it matches the scenario currently loaded. ')+'A defensible geological model links the claim to visible geometric features while explicitly recognizing where surfaces are inferred between boreholes.';
});
document.getElementById('slice-slider').addEventListener('input', e => {
  const v = Number(e.target.value);
  const label = document.getElementById('slice-val');
  if (v >= 100) {
    label.textContent = 'off';
    clipPlaneHelper.visible = false;
    clipPlane.constant = 10;
  } else {
    const xPos = (v / 100) * 10;
    label.textContent = xPos.toFixed(1);
    clipPlaneHelper.visible = true;
    clipPlane.constant = xPos;
  }
});

fetch(new URL('../../../data/geomodels.json', import.meta.url)).then(r => { if(!r.ok) throw new Error('Model data unavailable'); return r.json(); }).then(json => {
  data = json;
  buildScenarioList();
  loadScenario('layercake');
  startLoop();
}).catch(error => { document.getElementById('scenario-list').textContent=error.message+'. Reload the page or use the written field challenge below.'; });

function resize() {
  syncSize();
}
window.addEventListener('resize', resize);
resize();

// Use SimKit.loop to ensure the render loop pauses when tab is hidden and eliminates per-frame syncSize reflow
function startLoop() {
  if (window.SimKit && window.SimKit.loop) {
    window.SimKit.loop(() => {
      renderer.render(scene, camera);
    }, { el: renderer.domElement });
  } else {
    function fallbackAnimate() {
      requestAnimationFrame(fallbackAnimate);
      renderer.render(scene, camera);
    }
    fallbackAnimate();
  }
}
