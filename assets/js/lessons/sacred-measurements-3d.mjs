import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

(function initSacred3D() {
  const stage = document.getElementById('sm3dStage');
  const canvas = document.getElementById('sm3dCanvas');
  if (!stage || !canvas) return;

  const hudTitle = document.getElementById('sm3dHudTitle');
  const hudBody = document.getElementById('sm3dHudBody');
  const legendEl = document.getElementById('sm3dLegend');
  const cutawayBtn = document.getElementById('sm3dCutaway');
  const waterBtn = document.getElementById('sm3dWater');
  const layerBtn = document.getElementById('sm3dLayer');

  function showFallback(msg) {
    canvas.hidden = true;
    const div = document.createElement('div');
    div.className = 'sm-3d-fallback';
    div.textContent = msg;
    stage.appendChild(div);
  }

  let ctx;
  try {
    ctx = createScene(canvas, { THREE, fov: 38, near: 0.2, far: 1800, alpha: true });
  } catch (_err) {
    showFallback('3D preview requires WebGL, which is unavailable in this browser. Use the to-scale 2D plans above to explore every dimension.');
    return;
  }

  const { renderer, scene, camera, syncSize } = ctx;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 4;
  controls.maxDistance = 680;

  const ambLight = new THREE.AmbientLight(0xfff5e0, 0.72);
  const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x8b6f47, 0.65);
  const dirLight = new THREE.DirectionalLight(0xfff3d4, 1.05);
  dirLight.position.set(120, 180, 140);
  const fillLight = new THREE.DirectionalLight(0xc9dceb, 0.35);
  fillLight.position.set(-100, 60, -80);
  scene.add(ambLight, hemiLight, dirLight, fillLight);

  const world = new THREE.Group();
  scene.add(world);

  const state = {
    sceneId: 'ark',
    cutaway: true,
    showWater: true,
    showOuterLayer: false
  };

  function isNight() {
    return document.documentElement.getAttribute('data-lighting') === 'night';
  }

  let gridHelper = null;
  function makeGrid(size, divisions) {
    if (gridHelper) {
      world.remove(gridHelper);
      gridHelper.geometry.dispose();
    }
    const night = isNight();
    const c1 = night ? 0x7c6844 : 0x8a7042;
    const c2 = night ? 0x3b3123 : 0xd0c19d;
    gridHelper = new THREE.GridHelper(size, divisions, c1, c2);
    gridHelper.position.y = -0.04;
    world.add(gridHelper);
  }

  function clearWorld() {
    while (world.children.length) {
      const obj = world.children[0];
      world.remove(obj);
      obj.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material.dispose();
        }
      });
    }
    gridHelper = null;
  }

  function addEdges(mesh, color = 0x4a3418, opacity = 0.6) {
    const geo = new THREE.EdgesGeometry(mesh.geometry);
    const mat = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
    const lines = new THREE.LineSegments(geo, mat);
    mesh.add(lines);
    return lines;
  }

  function box(w, h, d, color, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.62,
      metalness: opts.metalness ?? 0.08,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: opts.depthWrite ?? !(opts.transparent && (opts.opacity ?? 1) < 0.7)
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(opts.x ?? 0, opts.y ?? h / 2, opts.z ?? 0);
    if (opts.edges !== false) addEdges(mesh, opts.edgeColor ?? (isNight() ? 0x261d12 : 0x4a3418), opts.edgeOpacity ?? 0.55);
    return mesh;
  }

  const META = {
    ark: {
      title: "Noah's Ark vs. Gilgamesh's Cube",
      hud: '1 unit = 1 cubit · Noah: 300 × 50 × 30 (6:1 hull, 3 decks) · Gilgamesh: 120 × 120 × 120 cube.',
      cam: [240, 145, 360],
      target: [0, 32, 0],
      supportsWater: true,
      supportsLayer: false,
      layerLabel: '',
      legend: [
        ['#9a6c3e', "Noah's Ark hull (300 × 50 × 30 cubits, Gen 6:15)"],
        ['#d7b878', 'Three interior decks (Gen 6:16) & 1-cubit window strip'],
        ['#4f95b0', '15-cubit waterline — half the Ark’s height (Gen 7:20)'],
        ['#8d969d', 'Babylonian cube boat (~120 × 120 × 120, Gilgamesh XI)']
      ]
    },
    chest: {
      title: 'Ark of the Covenant (2½ × 1½ × 1½)',
      hud: '1 unit = 1 cubit · Acacia chest overlaid in gold. Cherubim silhouettes are stylized (Ex 25 gives no height).',
      cam: [4.2, 2.9, 4.6],
      target: [0, 0.9, 0],
      supportsWater: false,
      supportsLayer: false,
      layerLabel: '',
      legend: [
        ['#d8a934', 'Gold-overlaid chest (2½ × 1½ × 1½ cubits, Ex 25:10)'],
        ['#e6be56', 'Mercy seat lid & stylized cherubim (Model, Ex 25:17–20)'],
        ['#9b6b36', 'Acacia carrying poles in four rings (Ex 25:12–15)']
      ]
    },
    tabernacle: {
      title: 'Tabernacle Tent (30 × 10 × 10)',
      hud: '1 unit = 1 cubit · 48 boards (20 N, 20 S, 6+2 W) split into a 10-cube Most Holy Place & 20×10 Holy Place.',
      cam: [28, 17, 30],
      target: [0, 5, 0],
      supportsWater: false,
      supportsLayer: true,
      layerLabel: 'Show 30-cubit goat hair',
      legend: [
        ['#b08547', '48 frames (10 cubits tall, 1½ wide, Ex 26:16–25)'],
        ['#f2d67d', 'Most Holy Place 10 × 10 × 10 & Ark (Ex 26:33)'],
        ['#e8ddc2', '28-cubit linen drape — stops 1 cubit short (Ex 26:1–2)'],
        ['#5d4e3d', '30-cubit goat-hair layer — reaches ground (Ex 26:7–13)']
      ]
    },
    temple: {
      title: "Solomon's Temple (60 × 20 × 30 + Porch)",
      hud: '1 unit = 1 cubit · Double the Tabernacle: 20-cube inner room spanned wall-to-wall by two 10-cubit cherubim (5+5+5+5).',
      cam: [62, 34, 62],
      target: [0, 12, 0],
      supportsWater: false,
      supportsLayer: false,
      layerLabel: '',
      legend: [
        ['#d7c5a1', 'Stone house 60 × 20 × 30 & porch 10 × 20 (1 Kgs 6:2–3)'],
        ['#f0be4a', 'Holy of Holies 20 × 20 × 20 gold cube (1 Kgs 6:20)'],
        ['#c88e2d', 'Two 10-cubit cherubim spanning 20 cubits (5+5+5+5)'],
        ['#b56b3a', 'Jachin & Boaz pillars · 18 cubits high + capitals (1 Kgs 7:15–16)']
      ]
    },
    cubes: {
      title: 'The Sacred Cubes: 10 → 20 → New Jerusalem',
      hud: 'Doubling every edge multiplies volume by 2³ = 8. Toggle below to preview the New Jerusalem wall-to-city scale.',
      cam: [40, 26, 46],
      target: [0, 9, 0],
      supportsWater: false,
      supportsLayer: true,
      layerLabel: 'Show New Jerusalem proportion',
      legend: [
        ['#d9b15f', 'Tabernacle Most Holy Place · 10³ = 1,000 cubits³'],
        ['#e6b437', "Solomon's Holy of Holies · 20³ = 8,000 cubits³ (8× volume)"],
        ['#7bb4c9', 'New Jerusalem schematic cube · 12,000 stadia per side (Rev 21:16)'],
        ['#a85d38', 'Wall thickness/height (144 cubits) — exaggerated for visibility']
      ]
    }
  };

  function buildArk() {
    makeGrid(420, 28);
    // Noah's Ark: 300 x 30 x 50 (centered slightly left-back)
    const arkGroup = new THREE.Group();
    arkGroup.position.set(0, 0, -52);
    const hullOpacity = state.cutaway ? 0.32 : 0.96;
    const hull = box(300, 30, 50, 0x9a6c3e, {
      transparent: state.cutaway,
      opacity: hullOpacity,
      y: 15,
      edgeColor: 0x3b2610,
      edgeOpacity: 0.85
    });
    arkGroup.add(hull);
    // 3 decks inside
    [0.3, 10, 20].forEach((dy) => {
      arkGroup.add(box(296, 0.9, 46, 0xd7b878, { y: dy, roughness: 0.8, edgeOpacity: 0.4 }));
    });
    // 1-cubit window band below roof
    arkGroup.add(box(298, 1.3, 50.4, 0xf7e49e, { y: 28.8, roughness: 0.35, edgeOpacity: 0.6 }));
    // Side door marker
    arkGroup.add(box(12, 16, 1.2, 0x5c3818, { x: -20, y: 12, z: 25.2 }));
    world.add(arkGroup);

    // Gilgamesh's cube: 120 x 120 x 120 (shifted right-front)
    const gilGroup = new THREE.Group();
    gilGroup.position.set(90, 0, 88);
    const gOp = state.cutaway ? 0.25 : 0.88;
    const gil = box(120, 120, 120, 0x8d969d, {
      transparent: state.cutaway,
      opacity: gOp,
      y: 60,
      edgeColor: 0x2e353b,
      edgeOpacity: 0.72
    });
    gilGroup.add(gil);
    if (state.cutaway) {
      for (let i = 1; i <= 6; i++) {
        gilGroup.add(box(116, 0.7, 116, 0xb8c0c7, { y: i * (120 / 7), transparent: true, opacity: 0.45, edges: false }));
      }
    }
    world.add(gilGroup);

    if (state.showWater) {
      const waterGeo = new THREE.PlaneGeometry(420, 320);
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x4f95b0,
        roughness: 0.22,
        metalness: 0.1,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = 15; // 15 cubits — half height of Noah's Ark
      world.add(water);
    }
  }

  function buildChest() {
    makeGrid(12, 12);
    // Chest 2.5 x 1.5 x 1.5 (minus lid)
    const chest = box(2.5, 1.38, 1.5, 0xd8a934, { metalness: 0.65, roughness: 0.32, y: 0.69 });
    world.add(chest);
    // Molding crown & mercy seat lid
    world.add(box(2.62, 0.14, 1.62, 0xe8c45e, { metalness: 0.72, roughness: 0.26, y: 1.44 }));
    // Rings & carrying poles
    const ringGeo = new THREE.TorusGeometry(0.11, 0.025, 10, 20);
    const poleGeo = new THREE.CylinderGeometry(0.055, 0.055, 5.4, 14);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6be56, metalness: 0.75, roughness: 0.25 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x9b6b36, roughness: 0.55, metalness: 0.2 });
    [-0.79, 0.79].forEach((z) => {
      [-0.95, 0.95].forEach((x) => {
        const ring = new THREE.Mesh(ringGeo, goldMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(x, 0.32, z);
        world.add(ring);
      });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 0.32, z);
      world.add(pole);
    });
    // Stylized kneeling cherubim (explicitly labeled as Model)
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xebcb6c, metalness: 0.7, roughness: 0.28, side: THREE.DoubleSide });
    [-0.86, 0.86].forEach((x) => {
      const sign = x < 0 ? 1 : -1;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.62, 12), wingMat);
      body.position.set(x, 1.82, 0);
      world.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), wingMat);
      head.position.set(x, 2.22, 0);
      world.add(head);
      const wing = box(0.95, 0.52, 0.08, 0xebcb6c, {
        metalness: 0.65,
        roughness: 0.3,
        x: x + sign * 0.42,
        y: 2.34,
        z: 0,
        edgeOpacity: 0.4
      });
      wing.rotation.z = sign * -0.35;
      world.add(wing);
    });
  }

  function buildTabernacle() {
    makeGrid(50, 25);
    const frameOp = state.cutaway ? 0.52 : 0.96;
    // 20 frames north (z=-5), 20 south (z=5), 6+2 west (x=-15)
    for (let i = 0; i < 20; i++) {
      const x = -14.25 + i * 1.5;
      world.add(box(1.42, 10, 0.28, 0xb08547, { x, y: 5, z: -5, metalness: 0.35, roughness: 0.45, transparent: state.cutaway && i > 13, opacity: state.cutaway && i > 13 ? 0.35 : frameOp }));
      world.add(box(1.42, 10, 0.28, 0xb08547, { x, y: 5, z: 5, metalness: 0.35, roughness: 0.45, transparent: state.cutaway, opacity: state.cutaway ? 0.16 : 0.94, edgeOpacity: state.cutaway ? 0.25 : 0.5 }));
    }
    // West end wall
    world.add(box(0.32, 10, 10, 0xb08547, { x: -15, y: 5, metalness: 0.35, roughness: 0.45 }));
    // Floor zones
    world.add(box(10, 0.12, 10, 0xf2d67d, { x: -10, y: 0.06, edgeOpacity: 0.6 }));
    world.add(box(20, 0.12, 10, 0xe7d6ac, { x: 5, y: 0.06, edgeOpacity: 0.6 }));
    // Veil separating 10-cube Most Holy Place from 20x10 Holy Place
    world.add(box(0.18, 10, 10, 0x5c4778, { x: -5, y: 5, transparent: true, opacity: state.cutaway ? 0.32 : 0.88 }));
    // Furniture
    world.add(box(2.5, 1.5, 1.5, 0xd8a934, { x: -10, y: 0.75, metalness: 0.68, roughness: 0.3 })); // Ark
    world.add(box(1, 2, 1, 0xd8a934, { x: -3.2, y: 1, metalness: 0.6, roughness: 0.35 })); // Incense altar
    world.add(box(2, 1.5, 1, 0x9b6b36, { x: 5, y: 0.75, z: -3.2 })); // Table of Presence
    // Menorah dashed placeholder (no printed height)
    world.add(box(1.2, 2.2, 1.2, 0xe6be56, { x: 5, y: 1.1, z: 3.1, transparent: true, opacity: 0.55, edgeColor: 0x7a5a1f }));

    // 28-cubit inner linen curtain: 10 across roof + 9 down each side (stops 1 cubit short!)
    const linenY = 5.5; // bottom at y = 1.0 cubit!
    const linenMat = state.cutaway ? 0.22 : 0.7;
    world.add(box(30.3, 0.15, 10.4, 0xe8ddc2, { y: 10.08, transparent: true, opacity: linenMat, edgeOpacity: 0.45 }));
    world.add(box(30.3, 9, 0.14, 0xe8ddc2, { y: linenY, z: -5.22, transparent: true, opacity: state.cutaway ? 0.25 : 0.78, edgeOpacity: 0.5 }));
    world.add(box(30.3, 9, 0.14, 0xe8ddc2, { y: linenY, z: 5.22, transparent: true, opacity: state.cutaway ? 0.2 : 0.78, edgeOpacity: 0.5 }));
    // Highlight the 1-cubit exposed gap along the north side
    world.add(box(30.3, 1, 0.08, 0xb8553f, { y: 0.5, z: -5.3, transparent: true, opacity: 0.45, edgeColor: 0x8a2c1b }));

    // Optional 30-cubit goat hair curtain: 10 across roof + 10 down each side (reaches ground!)
    if (state.showOuterLayer) {
      world.add(box(31.2, 0.16, 11.1, 0x5d4e3d, { y: 10.35, transparent: true, opacity: state.cutaway ? 0.26 : 0.85 }));
      world.add(box(31.2, 10, 0.18, 0x5d4e3d, { y: 5, z: -5.55, transparent: true, opacity: state.cutaway ? 0.28 : 0.88 }));
      world.add(box(31.2, 10, 0.18, 0x5d4e3d, { y: 5, z: 5.55, transparent: true, opacity: state.cutaway ? 0.2 : 0.88 }));
    }
  }

  function buildTemple() {
    makeGrid(100, 20);
    // Main house: 60 x 30 x 20 (x from -35 to 25)
    const wallOp = state.cutaway ? 0.2 : 0.94;
    world.add(box(60, 30, 20, 0xd7c5a1, { x: -5, y: 15, transparent: state.cutaway, opacity: wallOp, edgeOpacity: 0.65 }));
    // Porch: 10 x 20 (east side, x from 25 to 35)
    world.add(box(10, 30, 20, 0xcab58f, { x: 30, y: 15, transparent: true, opacity: state.cutaway ? 0.24 : 0.82 }));
    // Inner sanctuary (debir): 20 x 20 x 20 gold cube (x from -35 to -15)
    world.add(box(20, 20, 20, 0xf0be4a, { x: -25, y: 10, transparent: true, opacity: state.cutaway ? 0.28 : 0.68, metalness: 0.52, roughness: 0.34, edgeColor: 0x7a510c }));
    // Partition wall
    world.add(box(0.6, 20, 20, 0xc89a38, { x: -15, y: 10, transparent: true, opacity: state.cutaway ? 0.24 : 0.85 }));
    // Two 10-cubit cherubim, wings 5+5 = 10 each -> 20 cubits total width!
    [-5, 5].forEach((cz) => {
      world.add(box(2.2, 10, 2.2, 0xc88e2d, { x: -27, y: 5, z: cz, metalness: 0.55, roughness: 0.35 }));
      // Wings spanning 10 cubits along Z
      world.add(box(0.7, 1.8, 10, 0xe7bd4a, { x: -27, y: 9.2, z: cz, metalness: 0.62, roughness: 0.28 }));
    });
    // Ark of the Covenant inside for instant scale
    world.add(box(2.5, 1.5, 1.5, 0xffe07d, { x: -24, y: 0.75, z: 0, metalness: 0.7, roughness: 0.24, edgeColor: 0x5c3e08 }));
    // Twin pillars Jachin & Boaz (18 cubits high + 5-cubit capitals per 1 Kgs 7:15-16)
    const pMat = new THREE.MeshStandardMaterial({ color: 0xb56b3a, metalness: 0.55, roughness: 0.38 });
    [-6.5, 6.5].forEach((pz) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 18, 20), pMat);
      shaft.position.set(37.5, 9, pz);
      world.add(shaft);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.0, 5, 20), pMat);
      cap.position.set(37.5, 20.5, pz);
      world.add(cap);
    });
    // Floor slab
    world.add(box(74, 0.25, 22, 0xe8ddc2, { x: 2, y: 0.12, edges: false }));
  }

  function buildCubes() {
    if (!state.showOuterLayer) {
      makeGrid(64, 16);
      // 10-cubit cube vs 20-cubit cube (8x volume!)
      world.add(box(10, 10, 10, 0xd9b15f, { x: -16, y: 5, transparent: state.cutaway, opacity: state.cutaway ? 0.52 : 0.94, metalness: 0.35, roughness: 0.4 }));
      world.add(box(20, 20, 20, 0xe6b437, { x: 9, y: 10, transparent: state.cutaway, opacity: state.cutaway ? 0.42 : 0.9, metalness: 0.48, roughness: 0.34 }));
      // Ghost subdivision of 20-cube into 8 ten-cubes!
      if (state.cutaway) {
        for (const ox of [-5, 5]) {
          for (const oy of [5, 15]) {
            for (const oz of [-5, 5]) {
              world.add(box(9.8, 9.8, 9.8, 0xf7e19c, { x: 9 + ox, y: oy, z: oz, transparent: true, opacity: 0.24, edgeColor: 0x7a5612, edgeOpacity: 0.55 }));
            }
          }
        }
      }
      // Tiny Ark next to 10-cube for human scale
      world.add(box(2.5, 1.5, 1.5, 0x8a5a2b, { x: -24.5, y: 0.75 }));
    } else {
      makeGrid(80, 20);
      // New Jerusalem schematic cube: 40 units = ~2,220 km edge
      world.add(box(40, 40, 40, 0x7bb4c9, { y: 20, transparent: true, opacity: state.cutaway ? 0.28 : 0.72, metalness: 0.2, roughness: 0.25, edgeColor: 0x2c5a6e, edgeOpacity: 0.8 }));
      // Schematic 144-cubit wall band (true ratio is 0.00003 of edge — thinner than a pixel — so shown exaggerated as a thin rim!)
      world.add(box(40.6, 0.35, 40.6, 0xa85d38, { y: 0.2, edgeColor: 0x5c2c16 }));
      // Reference speck marker at center
      world.add(box(1.1, 1.1, 1.1, 0xe6b437, { y: 0.55, edgeColor: 0x5a3e0a }));
    }
  }

  function renderLegend(items) {
    legendEl.innerHTML = '';
    items.forEach(([color, text]) => {
      const li = document.createElement('li');
      const sw = document.createElement('i');
      sw.style.background = color;
      const span = document.createElement('span');
      span.textContent = text;
      li.appendChild(sw);
      li.appendChild(span);
      legendEl.appendChild(li);
    });
  }

  function applyScene(id, resetCam = true) {
    state.sceneId = id;
    const meta = META[id];
    clearWorld();
    if (id === 'ark') buildArk();
    else if (id === 'chest') buildChest();
    else if (id === 'tabernacle') buildTabernacle();
    else if (id === 'temple') buildTemple();
    else if (id === 'cubes') buildCubes();

    hudTitle.textContent = meta.title;
    hudBody.textContent = meta.hud + ' Drag to orbit · scroll to zoom.';
    renderLegend(meta.legend);

    if (waterBtn) {
      waterBtn.hidden = !meta.supportsWater;
      waterBtn.setAttribute('aria-pressed', String(state.showWater));
    }
    if (layerBtn) {
      layerBtn.hidden = !meta.supportsLayer;
      if (meta.supportsLayer) {
        layerBtn.textContent = meta.layerLabel;
        layerBtn.setAttribute('aria-pressed', String(state.showOuterLayer));
      }
    }
    if (cutawayBtn) cutawayBtn.setAttribute('aria-pressed', String(state.cutaway));

    if (resetCam) {
      const aspect = Math.max(0.5, (canvas.clientWidth || 800) / Math.max(1, canvas.clientHeight || 450));
      const zoomOut = aspect < 1.2 ? Math.min(2.1, 1.25 / aspect) : 1;
      const [tx, ty, tz] = meta.target;
      camera.position.set(
        tx + (meta.cam[0] - tx) * zoomOut,
        ty + (meta.cam[1] - ty) * zoomOut,
        tz + (meta.cam[2] - tz) * zoomOut
      );
      controls.target.set(tx, ty, tz);
      controls.update();
    }
    requestRender();
  }

  let rafPending = false;
  function renderFrame() {
    rafPending = false;
    syncSize();
    controls.update();
    renderer.render(scene, camera);
  }
  function requestRender() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(renderFrame);
    }
  }

  controls.addEventListener('change', requestRender);
  window.addEventListener('resize', requestRender);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(requestRender).observe(stage);
  }
  // React to night-mode toggle
  new MutationObserver(() => {
    applyScene(state.sceneId, false);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lighting'] });

  document.querySelectorAll('[data-3d-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-3d-scene');
      document.querySelectorAll('[data-3d-scene]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      state.showOuterLayer = false;
      applyScene(id, true);
    });
  });

  if (cutawayBtn) {
    cutawayBtn.addEventListener('click', () => {
      state.cutaway = !state.cutaway;
      applyScene(state.sceneId, false);
    });
  }
  if (waterBtn) {
    waterBtn.addEventListener('click', () => {
      state.showWater = !state.showWater;
      applyScene(state.sceneId, false);
    });
  }
  if (layerBtn) {
    layerBtn.addEventListener('click', () => {
      state.showOuterLayer = !state.showOuterLayer;
      applyScene(state.sceneId, state.sceneId === 'cubes');
    });
  }

  document.querySelectorAll('[data-3d-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-3d-cam');
      const meta = META[state.sceneId];
      const [tx, ty, tz] = meta.target;
      const dist = Math.hypot(meta.cam[0] - tx, meta.cam[1] - ty, meta.cam[2] - tz);
      if (mode === 'iso') camera.position.set(meta.cam[0], meta.cam[1], meta.cam[2]);
      else if (mode === 'top') camera.position.set(tx + 0.01, ty + dist * 1.15, tz + 0.01);
      else if (mode === 'side') camera.position.set(tx, ty + dist * 0.14, tz + dist * 1.05);
      controls.target.set(tx, ty, tz);
      controls.update();
      requestRender();
    });
  });

  syncSize();
  applyScene('ark', true);
})();
