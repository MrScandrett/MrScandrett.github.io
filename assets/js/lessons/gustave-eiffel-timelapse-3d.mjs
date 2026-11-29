import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  CAMERA_PRESETS,
  PAINT_FINISHES,
  PLATFORM_HEIGHTS_M,
  getConstructionState,
  getInnerHalfWidth,
  getOuterHalfWidth,
} from './gustave-eiffel-timelapse-data.mjs';

const S = 0.1; // 1 Three.js world unit = 10 metres

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t) {
  const k = 1 - clamp01(t);
  return 1 - k * k * k;
}

/**
 * Interactive 3D Eiffel Tower Construction Timelapse engine (1887–1889).
 * Returns null if WebGL fails so the caller can render the 2D SVG fallback.
 */
export function createEiffelTimelapse3D(canvas, callbacks = {}) {
  if (!canvas) return null;

  try {
    const { renderer, scene, camera, syncSize, dispose } = createScene(canvas, {
      THREE,
      fov: 40,
      near: 0.25,
      far: 260,
      clearColor: 0xdbeafe,
      maxDpr: 2,
      antialias: true,
    });

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const fog = new THREE.FogExp2(0xdbeafe, 0.0042);
    scene.fog = fog;

    camera.position.set(...CAMERA_PRESETS.hero.pos);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 6;
    controls.maxDistance = 88;
    controls.maxPolarAngle = Math.PI * 0.492;
    controls.update();

    let camAnim = null;
    let followMode = false;

    controls.addEventListener('start', () => {
      camAnim = null;
      if (followMode) {
        followMode = false;
        callbacks.onUserOrbit?.();
      }
    });

    // Studio & Daylight / Twilight lighting
    const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x6b5c49, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.75);
    keyLight.position.set(28, 42, 24);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    Object.assign(keyLight.shadow.camera, {
      left: -24,
      right: 24,
      top: 36,
      bottom: -6,
      near: 2,
      far: 105,
    });
    keyLight.shadow.normalBias = 0.04;
    keyLight.shadow.bias = -0.00025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 1.05);
    fillLight.position.set(-24, 18, -20);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfde68a, 0.85);
    rimLight.position.set(-14, 14, 28);
    scene.add(rimLight);

    // Subtle warm upward floodlight for Night theme
    const nightFloodLight = new THREE.PointLight(0xffb86b, 0, 52, 1.4);
    nightFloodLight.position.set(0, 6.8, 0);
    scene.add(nightFloodLight);

    // Procedural PMREM reflections for wrought iron
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x64748b);
    for (const [x, y, z, w, h, intensity] of [
      [12, 24, 14, 16, 10, 4.2],
      [-16, 14, -12, 14, 10, 2.4],
      [0, 10, 20, 14, 7, 2.0],
    ]) {
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color().setScalar(intensity),
          side: THREE.DoubleSide,
        }),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(studio, 0.08);
    scene.environment = envTex.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();
    studio.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });

    // ── Champ-de-Mars Ground, Seine, Staging Yard & 1889 Fair Esplanade ──
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xd9d1c2,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(72, 72), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle radial survey grid
    const grid = new THREE.GridHelper(48, 24, 0x94a3b8, 0xcbd5e1);
    grid.position.y = -0.008;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    scene.add(grid);

    // Seine River ribbon along the North-West (-Z) edge for geographic context
    const seineMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.25,
      metalness: 0.35,
    });
    const seine = new THREE.Mesh(new THREE.PlaneGeometry(120, 12), seineMat);
    seine.rotation.x = -Math.PI / 2;
    seine.position.set(0, -0.012, -31);
    scene.add(seine);

    // Construction Staging Yard (rail tracks, iron beam stacks, workshop huts)
    const stagingGroup = new THREE.Group();
    scene.add(stagingGroup);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 });
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.9 });
    for (const zOff of [-0.35, 0.35]) {
      const track = new THREE.Mesh(new THREE.BoxGeometry(24, 0.04, 0.07), railMat);
      track.position.set(0, 0.02, zOff);
      stagingGroup.add(track);
    }
    for (let x = -11; x <= 11; x += 0.9) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 1.05), tieMat);
      tie.position.set(x, 0.005, 0);
      stagingGroup.add(tie);
    }

    const yardIronMat = new THREE.MeshStandardMaterial({ color: 0x525b66, roughness: 0.45, metalness: 0.68 });
    const hutMat = new THREE.MeshStandardMaterial({ color: 0xa68967, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 });
    for (const [hx, hz, rot] of [
      [-9.5, 2.2, 0.15],
      [9.2, -2.5, -0.2],
      [-2.8, 9.6, 0],
    ]) {
      const hut = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 1.1), hutMat);
      body.position.y = 0.35;
      body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.3), roofMat);
      roof.position.y = 0.74;
      hut.add(body, roof);
      hut.position.set(hx, 0, hz);
      hut.rotation.y = rot;
      stagingGroup.add(hut);
    }
    // Stacked prefabricated iron girders waiting to be hoisted
    for (const [sx, sz, rot] of [
      [-2.2, -2.2, 0.25],
      [2.4, 2.0, -0.35],
      [-8.6, -2.8, 0.1],
      [8.6, 2.6, -0.15],
    ]) {
      for (let tier = 0; tier < 3; tier++) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.28), yardIronMat);
        beam.position.set(sx, 0.08 + tier * 0.13, sz);
        beam.rotation.y = rot + (tier % 2) * 0.08;
        beam.castShadow = true;
        stagingGroup.add(beam);
      }
    }

    // 1889 World's Fair Esplanade & Gardens (fades in around Phase 8)
    const gardenGroup = new THREE.Group();
    scene.add(gardenGroup);

    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x4d7c46, roughness: 0.92 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.9 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.18, metalness: 0.45 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.88 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9 });

    const centralPathNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 34), pathMat);
    centralPathNS.position.y = 0.005;
    centralPathNS.receiveShadow = true;
    const centralPathEW = new THREE.Mesh(new THREE.BoxGeometry(34, 0.02, 3.2), pathMat);
    centralPathEW.position.y = 0.006;
    centralPathEW.receiveShadow = true;
    gardenGroup.add(centralPathNS, centralPathEW);

    for (const [lx, lz] of [
      [-10.5, -10.5],
      [10.5, -10.5],
      [10.5, 10.5],
      [-10.5, 10.5],
    ]) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.03, 7.2), lawnMat);
      lawn.position.set(lx, 0.01, lz);
      lawn.receiveShadow = true;
      gardenGroup.add(lawn);
    }

    // Central reflecting pool & stone curb directly underneath the tower
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.14, 32), pathMat);
    curb.position.set(0, 0.07, 0);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.16, 32), waterMat);
    pool.position.set(0, 0.075, 0);
    gardenGroup.add(curb, pool);

    // Stylized boulevard trees
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + 0.2;
      const dist = 11.2 + (i % 2) * 3.8;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.55, 8), trunkMat);
      trunk.position.y = 0.275;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), foliageMat);
      crown.position.y = 0.78;
      crown.castShadow = true;
      tree.add(trunk, crown);
      tree.position.set(tx, 0, tz);
      gardenGroup.add(tree);
    }

    // ── Phase 1: Foundations, Pits, Compressed-Air Caissons & Hydraulic Jacks ──
    const foundationGroup = new THREE.Group();
    scene.add(foundationGroup);

    const pitMat = new THREE.MeshStandardMaterial({ color: 0x6b5643, roughness: 0.96 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.85, metalness: 0.05 });
    const caissonMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.35,
      metalness: 0.4,
      transparent: true,
      opacity: 0.42,
      wireframe: true,
    });
    const jackMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.85 });

    const pierPits = [];
    const pierMasonry = [];
    const pierCaissons = [];
    const pierJacks = [];

    const QUAD_SIGNS = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];

    const footCenter = ((getOuterHalfWidth(0) + getInnerHalfWidth(0)) * 0.5) * S; // ~4.98

    QUAD_SIGNS.forEach(([sx, sz], idx) => {
      // Excavation pit rim
      const pit = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 3.1), pitMat);
      pit.position.set(sx * footCenter, 0.02, sz * footCenter);
      pit.receiveShadow = true;
      foundationGroup.add(pit);
      pierPits.push(pit);

      // Stone masonry massif pedestal angled along the 54° leg axis
      const massifGroup = new THREE.Group();
      massifGroup.position.set(sx * footCenter, 0, sz * footCenter);
      // Orient toward center (0, 0, 0)
      massifGroup.lookAt(0, 0, 0);

      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.46, 2.75), stoneMat);
      baseBlock.position.set(0, 0.22, 0);
      baseBlock.castShadow = true;
      baseBlock.receiveShadow = true;
      massifGroup.add(baseBlock);

      const slopedCap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 2.3), stoneMat);
      slopedCap.position.set(0, 0.45, 0.16);
      slopedCap.rotation.x = 0.56;
      slopedCap.castShadow = true;
      massifGroup.add(slopedCap);

      foundationGroup.add(massifGroup);
      pierMasonry.push(massifGroup);

      // Compressed-air caissons on Seine-facing North/West piers (indices 0 and 1)
      if (idx === 0 || idx === 1) {
        const caisson = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 2.6), caissonMat);
        caisson.position.set(sx * footCenter, 0.35, sz * footCenter);
        foundationGroup.add(caisson);
        pierCaissons.push(caisson);
      }

      // 4 × 800-tonne hydraulic jack shoes at the corners of each pier
      for (const jx of [-0.95, 0.95]) {
        for (const jz of [-0.95, 0.95]) {
          const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.36, 12), jackMat);
          jack.position.set(
            sx * (footCenter + jx * 0.68),
            0.52,
            sz * (footCenter + jz * 0.68),
          );
          jack.castShadow = true;
          foundationGroup.add(jack);
          pierJacks.push(jack);
        }
      }
    });

    // ── Procedural Instanced Wrought-Iron Lattice Tower ──
    const struts = [];

    function pushStrut(p0, p1, thick, startPct, endPct) {
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.005) return;
      struts.push({ p0, p1, thick, len, startPct, endPct });
    }

    function legCornersAt(sx, sz, hM, useShaftCore = false) {
      const outW = getOuterHalfWidth(hM) * S;
      const inW = useShaftCore ? 0.16 : getInnerHalfWidth(hM) * S;
      const y = hM * S;
      return [
        [sx * outW, y, sz * outW], // 0: outer corner
        [sx * inW, y, sz * outW],  // 1: inner-X, outer-Z
        [sx * inW, y, sz * inW],   // 2: inner corner
        [sx * outW, y, sz * inW],  // 3: outer-X, inner-Z
      ];
    }

    function addLegBays(hStartM, hEndM, numBays, pStart, pEnd, chordThick, braceThick, taperToCore = false) {
      const step = (hEndM - hStartM) / numBays;
      const pSpan = pEnd - pStart;
      for (let b = 0; b < numBays; b++) {
        const h0 = hStartM + b * step;
        const h1 = hStartM + (b + 1) * step;
        const s0 = pStart + (b / numBays) * pSpan;
        const s1 = pStart + ((b + 0.85) / numBays) * pSpan;
        const core0 = taperToCore && h0 >= 135;
        const core1 = taperToCore && h1 >= 135;

        for (const [sx, sz] of QUAD_SIGNS) {
          const c0 = legCornersAt(sx, sz, h0, core0);
          const c1 = legCornersAt(sx, sz, h1, core1);

          // 4 main box-girder chords
          for (let k = 0; k < 4; k++) {
            pushStrut(c0[k], c1[k], chordThick, s0, s1);
          }
          // 4 horizontal perimeter ties at bay top
          for (let k = 0; k < 4; k++) {
            pushStrut(c1[k], c1[(k + 1) % 4], braceThick * 1.15, s0 + (s1 - s0) * 0.4, s1);
          }
          // 8 diagonal X-braces across all 4 faces
          for (let k = 0; k < 4; k++) {
            const kn = (k + 1) % 4;
            pushStrut(c0[k], c1[kn], braceThick, s0, s1);
            pushStrut(c0[kn], c1[k], braceThick, s0, s1);
          }
        }
      }
    }

    // 1. Lower 4 legs (0 -> 57.6 m, 9 bays)
    addLegBays(3.0, PLATFORM_HEIGHTS_M.first, 9, 0.12, 0.43, 0.165, 0.072, false);

    // 2. Four Decorative Arches + Spandrels under 1st Platform (0 -> 54.5 m, mapped 0.43..0.52)
    function addArchSide(faceAxis, faceSign) {
      const segs = 16;
      const lowerPts = [];
      const upperPts = [];

      const mapPoint = (uVal, hM, depthInset) => {
        const zLean = getOuterHalfWidth(hM) * S * (1 - depthInset) + getInnerHalfWidth(hM) * S * depthInset;
        return faceAxis === 'z'
          ? [uVal * S, hM * S, faceSign * zLean]
          : [faceSign * zLean, hM * S, uVal * S];
      };

      for (let i = 0; i <= segs; i++) {
        const u = -1 + (2 * i) / segs;
        const theta = (i / segs) * Math.PI;
        const sinT = Math.sin(theta);
        const cosT = -Math.cos(theta);
        const hLow = 4.2 + 34.8 * sinT;
        const hUp = 10.2 + 33.8 * sinT;
        const xLow = cosT * getInnerHalfWidth(hLow);
        const xUp = cosT * getInnerHalfWidth(hUp);
        lowerPts.push(mapPoint(xLow, hLow, 0.14));
        upperPts.push(mapPoint(xUp, hUp, 0.14));
      }

      for (let i = 0; i < segs; i++) {
        const midFrac = 1 - Math.abs((i + 0.5) / segs - 0.5) * 2;
        const s0 = 0.43 + midFrac * 0.05;
        const s1 = s0 + 0.04;
        pushStrut(lowerPts[i], lowerPts[i + 1], 0.12, s0, s1);
        pushStrut(upperPts[i], upperPts[i + 1], 0.11, s0, s1);
        pushStrut(lowerPts[i], upperPts[i], 0.065, s0, s1);
        pushStrut(lowerPts[i], upperPts[i + 1], 0.055, s0, s1);
      }

      // Vertical spandrel bars connecting upper arch ring up to 1st platform underside (54.5 m)
      for (let i = 2; i <= segs - 2; i += 2) {
        const theta = (i / segs) * Math.PI;
        const cosT = -Math.cos(theta);
        const hUp = 10.2 + 33.8 * Math.sin(theta);
        const xUp = cosT * getInnerHalfWidth(hUp);
        const topPt = mapPoint(xUp, 54.5, 0.14);
        pushStrut(upperPts[i], topPt, 0.06, 0.45, 0.52);
      }
    }

    addArchSide('z', 1);
    addArchSide('z', -1);
    addArchSide('x', 1);
    addArchSide('x', -1);

    // 3. Middle 4 legs (57.6 -> 115.7 m, 8 bays)
    addLegBays(PLATFORM_HEIGHTS_M.first, PLATFORM_HEIGHTS_M.second, 8, 0.52, 0.66, 0.145, 0.066, false);

    // 4. Transition bays where the 4 legs converge into the unified shaft (115.7 -> 136 m, 2 bays)
    addLegBays(PLATFORM_HEIGHTS_M.second, 136, 2, 0.67, 0.71, 0.135, 0.06, true);

    // 5. Unified Upper Lattice Shaft (136 -> 276.1 m, 16 bays)
    const upperBays = 16;
    const upperStep = (PLATFORM_HEIGHTS_M.third - 136) / upperBays;
    for (let b = 0; b < upperBays; b++) {
      const h0 = 136 + b * upperStep;
      const h1 = 136 + (b + 1) * upperStep;
      const s0 = 0.70 + (b / upperBays) * 0.165;
      const s1 = 0.70 + ((b + 0.85) / upperBays) * 0.165;

      const w0 = getOuterHalfWidth(h0) * S;
      const w1 = getOuterHalfWidth(h1) * S;
      const y0 = h0 * S;
      const y1 = h1 * S;
      const chordT = 0.135 - (b / upperBays) * 0.045;
      const braceT = 0.058 - (b / upperBays) * 0.018;

      const ring0 = [
        [-w0, y0, -w0],
        [w0, y0, -w0],
        [w0, y0, w0],
        [-w0, y0, w0],
      ];
      const ring1 = [
        [-w1, y1, -w1],
        [w1, y1, -w1],
        [w1, y1, w1],
        [-w1, y1, w1],
      ];

      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        pushStrut(ring0[k], ring1[k], chordT, s0, s1);
        pushStrut(ring1[k], ring1[kn], braceT * 1.15, s0 + (s1 - s0) * 0.35, s1);
        pushStrut(ring0[k], ring1[kn], braceT, s0, s1);
        pushStrut(ring0[kn], ring1[k], braceT, s0, s1);
      }

      // Central vertical elevator shaft lattice core inside the spire
      const cw = 0.16;
      const core0 = [
        [-cw, y0, -cw],
        [cw, y0, -cw],
        [cw, y0, cw],
        [-cw, y0, cw],
      ];
      const core1 = [
        [-cw, y1, -cw],
        [cw, y1, -cw],
        [cw, y1, cw],
        [-cw, y1, cw],
      ];
      for (let k = 0; k < 4; k++) {
        pushStrut(core0[k], core1[k], 0.042, s0, s1);
      }
    }

    // Build single InstancedMesh for all wrought-iron lattice members
    const baseFinish = PAINT_FINISHES.venetian1889;
    let activeFinish = baseFinish;
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: baseFinish.roughness,
      metalness: baseFinish.metalness,
    });
    const strutGeom = new THREE.BoxGeometry(1, 1, 1);
    const towerMesh = new THREE.InstancedMesh(strutGeom, ironMat, struts.length);
    towerMesh.castShadow = true;
    towerMesh.receiveShadow = true;
    towerMesh.frustumCulled = false;
    scene.add(towerMesh);

    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const hotRivetColor = new THREE.Color(0xf97316);
    const finishColor = new THREE.Color(baseFinish.hex);
    const tmpColor = new THREE.Color();

    // Precompute resting transforms and initialize instance colors before first render
    const strutRest = struts.map((st, idx) => {
      dirVec.set(st.p1[0] - st.p0[0], st.p1[1] - st.p0[1], st.p1[2] - st.p0[2]);
      const length = dirVec.length();
      dirVec.normalize();
      quat.setFromUnitVectors(upVec, dirVec);
      midVec.set(
        (st.p0[0] + st.p1[0]) * 0.5,
        (st.p0[1] + st.p1[1]) * 0.5,
        (st.p0[2] + st.p1[2]) * 0.5,
      );
      towerMesh.setColorAt(idx, finishColor);
      return {
        pos: midVec.clone(),
        quat: quat.clone(),
        thick: st.thick,
        length,
        startPct: st.startPct,
        endPct: st.endPct,
      };
    });
    if (towerMesh.instanceColor) towerMesh.instanceColor.needsUpdate = true;

    // ── Structural Platforms, Pavilions, Summit Campanile & Flag ──
    const platformMat = new THREE.MeshStandardMaterial({
      color: baseFinish.hex,
      roughness: baseFinish.roughness,
      metalness: baseFinish.metalness,
    });
    const deckFloorMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.78, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.72,
    });

    function buildHollowDeck(outerHalf, innerHalf, thickness, yCenter, withPavilion = false) {
      const group = new THREE.Group();
      group.position.y = yCenter;
      const stripW = outerHalf - innerHalf;
      const mid = (outerHalf + innerHalf) * 0.5;
      const fullSpan = outerHalf * 2;

      // 4 perimeter girder strips leaving center court open
      const specs = [
        [fullSpan, thickness, stripW, 0, 0, mid],
        [fullSpan, thickness, stripW, 0, 0, -mid],
        [stripW, thickness, innerHalf * 2, mid, 0, 0],
        [stripW, thickness, innerHalf * 2, -mid, 0, 0],
      ];
      for (const [w, h, d, x, y, z] of specs) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), platformMat);
        box.position.set(x, y, z);
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
      }
      // Upper promenade cap
      const rimH = 0.08;
      for (const [w, h, d, x, y, z] of specs) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, rimH, d + 0.08), deckFloorMat);
        cap.position.set(x, thickness * 0.5 + rimH * 0.5, z);
        cap.receiveShadow = true;
        group.add(cap);
      }

      if (withPavilion) {
        for (const [sx, sz] of QUAD_SIGNS) {
          const pav = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.95), glassMat);
          pav.position.set(sx * (mid - 0.15), thickness * 0.5 + 0.22, sz * (mid - 0.15));
          group.add(pav);
        }
      }
      scene.add(group);
      return group;
    }

    const deck1Group = buildHollowDeck(3.62, 1.82, 0.68, 5.76, true);
    const deck2Group = buildHollowDeck(2.12, 0.72, 0.44, 11.57, false);

    // Intermediate transfer deck (195.8 m)
    const interDeckGroup = new THREE.Group();
    interDeckGroup.position.y = 19.58;
    const interBelt = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.28, 2.08), platformMat);
    interBelt.castShadow = true;
    interDeckGroup.add(interBelt);
    scene.add(interDeckGroup);

    // 3rd Platform (276.1 m)
    const deck3Group = new THREE.Group();
    deck3Group.position.y = 27.61;
    const d3Base = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.32, 1.88), platformMat);
    d3Base.castShadow = true;
    const d3Lab = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.58, 1.36), glassMat);
    d3Lab.position.y = 0.44;
    const d3Roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.56), platformMat);
    d3Roof.position.y = 0.78;
    deck3Group.add(d3Base, d3Lab, d3Roof);
    scene.add(deck3Group);

    // Summit Campanile Cupola (284 -> 300 m)
    const cupolaGroup = new THREE.Group();
    cupolaGroup.position.y = 28.4;
    const cupLower = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.9, 8), platformMat);
    cupLower.position.y = 0.45;
    cupLower.castShadow = true;
    const cupUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 0.75, 8), platformMat);
    cupUpper.position.y = 1.24;
    cupUpper.castShadow = true;
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.26, 8), glassMat);
    lantern.position.y = 1.65;
    cupolaGroup.add(cupLower, cupUpper, lantern);
    scene.add(cupolaGroup);

    // Flagpole & Waving French Tricolor Flag (300 -> 312 m)
    const flagGroup = new THREE.Group();
    flagGroup.position.y = 30.0;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.85 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 1.25, 10), poleMat);
    pole.position.y = 0.625;
    flagGroup.add(pole);

    // Subdivided tricolor banner for vertex wave animation
    const flagCols = 9;
    const flagGeom = new THREE.PlaneGeometry(0.96, 0.52, flagCols, 2);
    flagGeom.translate(0.48, 0, 0);
    const flagPosAttr = flagGeom.attributes.position;
    const flagColors = new Float32Array(flagPosAttr.count * 3);
    const blueC = new THREE.Color(0x1d4ed8);
    const whiteC = new THREE.Color(0xf8fafc);
    const redC = new THREE.Color(0xdc2626);
    for (let i = 0; i < flagPosAttr.count; i++) {
      const u = flagPosAttr.getX(i) / 0.96;
      const c = u < 0.333 ? blueC : u < 0.666 ? whiteC : redC;
      flagColors[i * 3] = c.r;
      flagColors[i * 3 + 1] = c.g;
      flagColors[i * 3 + 2] = c.b;
    }
    flagGeom.setAttribute('color', new THREE.BufferAttribute(flagColors, 3));
    const flagBaseZ = new Float32Array(flagPosAttr.count);
    for (let i = 0; i < flagPosAttr.count; i++) flagBaseZ[i] = flagPosAttr.getZ(i);

    const flagMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const flagMesh = new THREE.Mesh(flagGeom, flagMat);
    flagMesh.position.set(0.02, 0.96, 0);
    flagGroup.add(flagMesh);
    scene.add(flagGroup);

    // ── Phase 3: Twelve Timber Pyramidal Scaffolds & Sand Boxes ──
    const scaffoldGroup = new THREE.Group();
    scene.add(scaffoldGroup);

    const timberMat = new THREE.MeshStandardMaterial({ color: 0xb67d43, roughness: 0.88, metalness: 0.04 });
    const sandboxMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.65 });

    function buildTimberTower(x, z, topH, baseSpread, topSpread, tiltTowardCenter = false) {
      const tower = new THREE.Group();
      tower.position.set(x, 0, z);
      if (tiltTowardCenter) tower.lookAt(0, 0, 0);

      const postGeom = new THREE.BoxGeometry(0.11, 1, 0.11);
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      for (const [cx, cz] of corners) {
        const bx = cx * baseSpread;
        const bz = cz * baseSpread;
        const tx = cx * topSpread;
        const tz = cz * topSpread + (tiltTowardCenter ? 0.55 : 0);
        const p0 = new THREE.Vector3(bx, 0, bz);
        const p1 = new THREE.Vector3(tx, topH, tz);
        const d = p1.clone().sub(p0);
        const post = new THREE.Mesh(postGeom, timberMat);
        post.scale.y = d.length();
        post.position.copy(p0).addScaledVector(d, 0.5);
        post.quaternion.setFromUnitVectors(upVec, d.normalize());
        post.castShadow = true;
        tower.add(post);
      }

      // Horizontal timber bracing tiers
      const tiers = Math.max(3, Math.round(topH / 0.8));
      for (let t = 1; t <= tiers; t++) {
        const frac = t / tiers;
        const y = frac * topH;
        const w = (baseSpread + (topSpread - baseSpread) * frac) * 2;
        const zOff = tiltTowardCenter ? frac * 0.55 : 0;
        const collar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, w), timberMat);
        collar.position.set(0, y, zOff);
        tower.add(collar);
      }

      // Sand-box cylinder at crown
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10), sandboxMat);
      box.position.set(0, topH + 0.12, tiltTowardCenter ? 0.55 : 0);
      tower.add(box);
      return tower;
    }

    // 4 primary inclined timber towers under each leg
    for (const [sx, sz] of QUAD_SIGNS) {
      scaffoldGroup.add(buildTimberTower(sx * 3.15, sz * 3.15, 4.35, 0.65, 0.34, true));
    }
    // 8 inner pyramidal towers supporting the 1st platform belt span
    for (const [tx, tz] of [
      [-1.7, -2.8],
      [1.7, -2.8],
      [2.8, -1.7],
      [2.8, 1.7],
      [1.7, 2.8],
      [-1.7, 2.8],
      [-2.8, 1.7],
      [-2.8, -1.7],
    ]) {
      scaffoldGroup.add(buildTimberTower(tx, tz, 5.25, 0.52, 0.24, false));
    }

    // Lighter 2nd-platform temporary assembly trusses (Phase 5)
    const midScaffoldGroup = new THREE.Group();
    scene.add(midScaffoldGroup);
    for (const [sx, sz] of QUAD_SIGNS) {
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), timberMat);
      prop.position.set(sx * 1.4, 10.4, sz * 1.4);
      midScaffoldGroup.add(prop);
    }

    // ── Animated Steam Creeper Cranes ──
    const craneGroup = new THREE.Group();
    scene.add(craneGroup);

    const craneRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.5 });
    const craneCableMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.8 });

    function createCreeperCrane() {
      const root = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), craneRedMat);
      mast.position.y = 0.675;
      mast.castShadow = true;
      root.add(mast);

      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.42), craneRedMat);
      cab.position.y = 1.15;
      root.add(cab);

      const jibPivot = new THREE.Group();
      jibPivot.position.y = 1.32;
      const boom = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.14), craneRedMat);
      boom.position.set(0.55, 0.24, 0);
      boom.rotation.z = 0.26;
      boom.castShadow = true;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.3), yardIronMat);
      counter.position.set(-0.48, 0.02, 0);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), craneCableMat);
      cable.position.set(1.22, 0.06, 0);
      const loadBeam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.14), yardIronMat);
      loadBeam.position.set(1.22, -0.32, 0);
      jibPivot.add(boom, counter, cable, loadBeam);
      root.add(jibPivot);

      return { root, jibPivot, cable, loadBeam };
    }

    const legCranes = QUAD_SIGNS.map(() => {
      const c = createCreeperCrane();
      craneGroup.add(c.root);
      return c;
    });
    const shaftCranes = [0, 1].map(() => {
      const c = createCreeperCrane();
      craneGroup.add(c.root);
      return c;
    });

    // ── Toggleable 3D Wind & Force-Flow Overlay ──
    const windOverlayGroup = new THREE.Group();
    windOverlayGroup.visible = false;
    scene.add(windOverlayGroup);

    const windArrows = [];
    const windMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.82 });
    const shaftGeom = new THREE.CylinderGeometry(0.04, 0.04, 1, 8);
    shaftGeom.rotateZ(-Math.PI / 2);
    const coneGeom = new THREE.ConeGeometry(0.15, 0.38, 10);
    coneGeom.rotateZ(-Math.PI / 2);

    for (let i = 0; i < 18; i++) {
      const hFrac = (i + 0.5) / 18;
      const y = 1.6 + hFrac * 27.2;
      const z = ((i % 3) - 1) * 1.6;
      const len = 1.6 + hFrac * 2.2;
      const arrow = new THREE.Group();
      const body = new THREE.Mesh(shaftGeom, windMat);
      body.scale.x = len;
      const tip = new THREE.Mesh(coneGeom, windMat);
      tip.position.x = len * 0.5 + 0.16;
      arrow.add(body, tip);
      arrow.position.set(-12 + (i % 5) * 3.5, y, z);
      windOverlayGroup.add(arrow);
      windArrows.push({ mesh: arrow, baseX: -12 + (i % 5) * 4.5, speed: 3.5 + hFrac * 5.0, phase: i * 0.45 });
    }

    // 4 curved load-path tubes routing overturning moments down the legs into the foundation
    const loadMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 });
    for (const [sx, sz] of QUAD_SIGNS) {
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const hM = 2 + (k / 12) * 130;
        const midW = ((getOuterHalfWidth(hM) + getInnerHalfWidth(hM)) * 0.5) * S;
        pts.push(new THREE.Vector3(sx * midW, hM * S, sz * midW));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.09, 8, false), loadMat);
      windOverlayGroup.add(tube);
    }

    // ── Toggleable 1889 Scale Reference Silhouettes ──
    const scaleOverlayGroup = new THREE.Group();
    scaleOverlayGroup.visible = false;
    scene.add(scaleOverlayGroup);

    const scaleMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.65,
      metalness: 0.15,
      transparent: true,
      opacity: 0.34,
    });
    const scaleEdgeMat = new THREE.LineBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.72 });

    function addScaleMesh(geom, x, y, z, rotY = 0) {
      const mesh = new THREE.Mesh(geom, scaleMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), scaleEdgeMat);
      mesh.add(edges);
      scaleOverlayGroup.add(mesh);
    }

    // Notre-Dame de Paris (69 m twin towers = 6.9 units)
    addScaleMesh(new THREE.BoxGeometry(1.1, 6.9, 1.1), 11.4, 3.45, -1.1);
    addScaleMesh(new THREE.BoxGeometry(1.1, 6.9, 1.1), 11.4, 3.45, 1.1);
    addScaleMesh(new THREE.BoxGeometry(4.2, 4.2, 2.2), 13.0, 2.1, 0);

    // Washington Monument (169 m = 16.9 units)
    addScaleMesh(new THREE.CylinderGeometry(0.32, 0.72, 15.2, 4), 16.2, 7.6, 4.2, Math.PI / 4);
    addScaleMesh(new THREE.ConeGeometry(0.45, 1.7, 4), 16.2, 16.05, 4.2, Math.PI / 4);

    // Great Pyramid of Giza (146 m = 14.6 units, 230 m base = 23 units)
    addScaleMesh(new THREE.ConeGeometry(11.5 * Math.SQRT2, 14.6, 4), 21.8, 7.3, -11.5, Math.PI / 4);

    // ── State & Synchronizer ──
    let currentProgress = 0;
    let isPlaying = false;
    let showWind = false;
    let showScale = false;
    let showAids = true;
    let isDarkTheme = false;
    let activePreset = 'hero';
    let lastSimState = getConstructionState(0);
    let animClock = 0;

    function updateMaterialsForFinish(finishId) {
      const spec = PAINT_FINISHES[finishId] || PAINT_FINISHES.venetian1889;
      activeFinish = spec;
      finishColor.setHex(spec.hex);
      ironMat.roughness = spec.roughness;
      ironMat.metalness = spec.metalness;
      platformMat.color.setHex(spec.hex);
      platformMat.roughness = spec.roughness;
      platformMat.metalness = spec.metalness;
    }

    function applyConstructionState(progress01) {
      currentProgress = clamp01(progress01);
      const st = getConstructionState(currentProgress);
      lastSimState = st;

      // Ground staging vs. 1889 gardens
      stagingGroup.visible = st.gardenProgress < 0.99;
      stagingGroup.position.y = -st.gardenProgress * 0.45;
      gardenGroup.visible = st.gardenProgress > 0.02;
      gardenGroup.scale.y = Math.max(0.001, st.gardenProgress);

      // Foundations, pits, caissons, hydraulic jacks
      const fScale = Math.max(0.001, st.foundationProgress);
      for (const pit of pierPits) {
        pit.scale.setScalar(fScale);
        pit.visible = st.excavationFill < 0.98;
      }
      for (const m of pierMasonry) {
        m.scale.set(1, fScale, 1);
        m.visible = st.foundationProgress > 0.01;
      }
      for (const c of pierCaissons) {
        c.visible = currentProgress < 0.25 && st.foundationProgress > 0.05;
        c.position.y = 0.65 - st.foundationProgress * 0.45;
      }
      for (const j of pierJacks) {
        j.visible = st.foundationProgress > 0.45;
        j.scale.y = Math.max(0.01, easeOutCubic((st.foundationProgress - 0.45) / 0.55));
      }

      // Instanced lattice tower struts
      let anyHot = false;
      for (let i = 0; i < strutRest.length; i++) {
        const sr = strutRest[i];
        if (currentProgress < sr.startPct) {
          towerMesh.setMatrixAt(i, zeroMat);
          continue;
        }
        if (currentProgress >= sr.endPct) {
          scaleVec.set(sr.thick, sr.length, sr.thick);
          mat4.compose(sr.pos, sr.quat, scaleVec);
          towerMesh.setMatrixAt(i, mat4);
          towerMesh.setColorAt(i, finishColor);
        } else {
          anyHot = true;
          const u = easeOutCubic((currentProgress - sr.startPct) / (sr.endPct - sr.startPct));
          midVec.copy(sr.pos);
          midVec.y += (1 - u) * 0.42;
          scaleVec.set(sr.thick * (0.4 + 0.6 * u), sr.length * u, sr.thick * (0.4 + 0.6 * u));
          mat4.compose(midVec, sr.quat, scaleVec);
          towerMesh.setMatrixAt(i, mat4);
          tmpColor.copy(hotRivetColor).lerp(finishColor, u);
          towerMesh.setColorAt(i, tmpColor);
        }
      }
      towerMesh.instanceMatrix.needsUpdate = true;
      if (towerMesh.instanceColor) towerMesh.instanceColor.needsUpdate = true;
      void anyHot;

      // Platforms & cupola
      function setPlatformVisual(grp, frac, baseY) {
        grp.visible = frac > 0.01;
        if (!grp.visible) return;
        const e = easeOutCubic(frac);
        grp.scale.set(0.85 + 0.15 * e, Math.max(0.05, e), 0.85 + 0.15 * e);
        grp.position.y = baseY + (1 - e) * 0.35;
      }
      setPlatformVisual(deck1Group, st.deck1Progress, 5.76);
      setPlatformVisual(deck2Group, st.deck2Progress, 11.57);
      setPlatformVisual(interDeckGroup, st.intermediateDeckProgress, 19.58);
      setPlatformVisual(deck3Group, st.deck3Progress, 27.61);

      cupolaGroup.visible = st.cupolaProgress > 0.01;
      if (cupolaGroup.visible) {
        const e = easeOutCubic(st.cupolaProgress);
        cupolaGroup.scale.set(e, Math.max(0.02, e), e);
      }

      flagGroup.visible = st.flagProgress > 0.01;
      if (flagGroup.visible) {
        const e = easeOutCubic(st.flagProgress);
        flagGroup.scale.set(1, e, 1);
        flagMesh.visible = st.flagProgress > 0.45;
      }

      // Timber scaffolds & aids
      scaffoldGroup.visible = showAids && st.scaffoldProgress > 0.01;
      if (scaffoldGroup.visible) {
        scaffoldGroup.scale.set(1, Math.max(0.01, st.scaffoldProgress), 1);
      }
      midScaffoldGroup.visible = showAids && st.midScaffoldProgress > 0.01;
      if (midScaffoldGroup.visible) {
        midScaffoldGroup.scale.set(1, Math.max(0.01, st.midScaffoldProgress), 1);
      }

      // Climbing Creeper Cranes
      craneGroup.visible = showAids && st.craneMode !== 'none';
      if (craneGroup.visible) {
        const hM = st.craneHeightM;
        if (st.craneMode === 'leg') {
          const midW = ((getOuterHalfWidth(hM) + getInnerHalfWidth(hM)) * 0.5) * S;
          const tilt = hM < PLATFORM_HEIGHTS_M.first ? 0.56 : 0.32;
          legCranes.forEach((c, idx) => {
            const [sx, sz] = QUAD_SIGNS[idx];
            c.root.visible = true;
            c.root.position.set(sx * midW, hM * S, sz * midW);
            c.root.lookAt(0, hM * S, 0);
            c.root.rotateX(tilt);
          });
          shaftCranes.forEach((c) => {
            c.root.visible = false;
          });
        } else {
          legCranes.forEach((c) => {
            c.root.visible = false;
          });
          shaftCranes.forEach((c, idx) => {
            const hLocal = Math.max(116, hM - idx * 6.5);
            const w = getOuterHalfWidth(hLocal) * S;
            const sign = idx === 0 ? 1 : -1;
            c.root.visible = true;
            c.root.position.set(sign * (w * 0.85), hLocal * S, 0);
            c.root.rotation.set(0, idx === 0 ? 0 : Math.PI, 0);
          });
        }
      }
    }

    // ── Animation Loop ──
    let rafId = null;
    let lastTime = performance.now();
    let activeOnScreen = true;

    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!reducedMotion) animClock += dt;

      if (syncSize()) {
        renderer.render(scene, camera);
      }

      // Smooth camera transition
      if (camAnim) {
        camAnim.t = Math.min(1, camAnim.t + dt * 2.2);
        const e = easeOutCubic(camAnim.t);
        camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
        controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
        if (camAnim.t >= 1) camAnim = null;
      } else if (followMode && isPlaying) {
        const focusY = Math.max(1.2, Math.min(28.5, lastSimState.heightM * S * 0.82));
        const targetPos = new THREE.Vector3(
          21 - currentProgress * 4,
          Math.max(5.5, focusY + 4.8),
          22 - currentProgress * 4,
        );
        camera.position.lerp(targetPos, Math.min(1, dt * 2.4));
        controls.target.lerp(new THREE.Vector3(0, focusY, 0), Math.min(1, dt * 3.0));
      }

      // Animate creeper crane slewing & hoisting
      if (craneGroup.visible && !reducedMotion) {
        const swingSpeed = isPlaying ? 1.4 : 0.35;
        legCranes.forEach((c, idx) => {
          if (!c.root.visible) return;
          c.jibPivot.rotation.y = Math.sin(animClock * swingSpeed + idx * 1.57) * 0.75;
          const hoist = 0.5 + 0.5 * Math.sin(animClock * swingSpeed * 1.3 + idx);
          c.cable.scale.y = 0.45 + hoist * 0.75;
          c.loadBeam.position.y = -0.18 - hoist * 0.34;
        });
        shaftCranes.forEach((c, idx) => {
          if (!c.root.visible) return;
          c.jibPivot.rotation.y = Math.sin(animClock * swingSpeed * 1.15 + idx * Math.PI) * 0.85;
          const hoist = 0.5 + 0.5 * Math.cos(animClock * swingSpeed * 1.5 + idx);
          c.cable.scale.y = 0.45 + hoist * 0.75;
          c.loadBeam.position.y = -0.18 - hoist * 0.34;
        });
      }

      // Animate waving French Tricolor flag
      if (flagGroup.visible && flagMesh.visible && !reducedMotion) {
        const pos = flagGeom.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const u = x / 0.96;
          const wave = Math.sin(animClock * 5.2 - u * 5.5) * 0.08 * u;
          pos.setZ(i, flagBaseZ[i] + wave);
        }
        pos.needsUpdate = true;
        flagGeom.computeVertexNormals();
      }

      // Animate wind streamlines
      if (windOverlayGroup.visible && !reducedMotion) {
        for (const wa of windArrows) {
          const span = 22;
          const x = ((wa.baseX + animClock * wa.speed + 12) % span) - 11;
          wa.mesh.position.x = x;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId === null && activeOnScreen) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    const screenGate = window.SimKit?.onScreen
      ? window.SimKit.onScreen(canvas, (on) => {
          activeOnScreen = on;
          if (on) startLoop();
          else if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        })
      : null;

    if (!screenGate) startLoop();

    // Initialize default state
    applyConstructionState(0);

    return {
      setProgress: applyConstructionState,
      setPlaying(playing) {
        isPlaying = Boolean(playing);
      },
      setPaintFinish(finishId) {
        updateMaterialsForFinish(finishId);
        applyConstructionState(currentProgress);
      },
      setShowWind(enabled) {
        showWind = Boolean(enabled);
        windOverlayGroup.visible = showWind;
      },
      setShowScale(enabled) {
        showScale = Boolean(enabled);
        scaleOverlayGroup.visible = showScale;
      },
      setShowAids(enabled) {
        showAids = Boolean(enabled);
        applyConstructionState(currentProgress);
      },
      setCameraPreset(presetId) {
        activePreset = presetId || 'hero';
        followMode = activePreset === 'follow';
        if (followMode) {
          const focusY = Math.max(1.2, Math.min(28.5, lastSimState.heightM * S * 0.82));
          camAnim = {
            t: 0,
            fromPos: camera.position.clone(),
            fromTarget: controls.target.clone(),
            toPos: new THREE.Vector3(20, Math.max(5.5, focusY + 4.8), 21),
            toTarget: new THREE.Vector3(0, focusY, 0),
          };
          return;
        }
        const preset = CAMERA_PRESETS[activePreset] || CAMERA_PRESETS.hero;
        camAnim = {
          t: 0,
          fromPos: camera.position.clone(),
          fromTarget: controls.target.clone(),
          toPos: new THREE.Vector3(...preset.pos),
          toTarget: new THREE.Vector3(...preset.target),
        };
      },
      setTheme(isDark) {
        isDarkTheme = Boolean(isDark);
        const skyHex = isDarkTheme ? 0x0f172a : 0xdbeafe;
        renderer.setClearColor(skyHex, 1);
        fog.color.setHex(skyHex);
        groundMat.color.setHex(isDarkTheme ? 0x1e293b : 0xd9d1c2);
        seineMat.color.setHex(isDarkTheme ? 0x1e3a8a : 0x3b82f6);
        hemiLight.intensity = isDarkTheme ? 0.65 : 0.95;
        keyLight.intensity = isDarkTheme ? 1.85 : 2.75;
        nightFloodLight.intensity = isDarkTheme ? 42 : 0;
        scene.environmentIntensity = isDarkTheme ? 0.5 : 0.65;
      },
      resize: syncSize,
      dispose() {
        if (rafId !== null) cancelAnimationFrame(rafId);
        screenGate?.destroy?.();
        controls.dispose();
        envTex.dispose();
        dispose();
      },
    };
  } catch (err) {
    console.warn('Eiffel 3D WebGL unavailable, falling back to 2D SVG:', err);
    return null;
  }
}
