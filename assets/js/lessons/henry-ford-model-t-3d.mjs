import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  MODEL_T_MODULES,
  CAMERA_PRESETS,
  computeDrivetrainTelemetry,
} from './henry-ford-model-t-data.mjs';

const BODY_FINISHES = {
  black: { color: 0x16191f, roughness: 0.24, metalness: 0.35, clearcoat: 0.85 },
  green: { color: 0x143828, roughness: 0.26, metalness: 0.28, clearcoat: 0.8 },
};

const FRONT_X = 1.27;
const REAR_X = -1.27;
const TRACK_HALF = 0.71;
const WHEEL_R = 0.38;
const FRAME_Y = 0.51;

/**
 * Create the interactive 3D Ford Model T engineering workbench inside `canvas`.
 * Returns null if WebGL is unavailable so the host lesson can fall back to 2D SVG.
 */
export function createModelT3D(canvas, callbacks = {}) {
  if (!canvas) return null;

  try {
    const { renderer, scene, camera, syncSize, dispose } = createScene(canvas, {
      THREE,
      fov: 40,
      near: 0.1,
      far: 60,
      clearColor: 0xeef2f7,
      maxDpr: 2,
      antialias: true,
    });

    camera.position.set(...CAMERA_PRESETS.threeQuarter.pos);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.threeQuarter.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.65;
    controls.maxDistance = 11.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Studio lighting & procedural PMREM reflections
    const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x3b342b, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e4, 2.75);
    keyLight.position.set(4.5, 7.2, 4.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    Object.assign(keyLight.shadow.camera, {
      left: -3.5,
      right: 3.5,
      top: 3.2,
      bottom: -2.4,
      near: 0.5,
      far: 20,
    });
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc2dcff, 1.15);
    fillLight.position.set(-4.8, 3.6, -3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe8cc, 1.0);
    rimLight.position.set(-2.5, 2.5, 5.2);
    scene.add(rimLight);

    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x4b5563);
    for (const [x, y, z, w, h, intensity] of [
      [4, 7, 4, 6, 4, 4.5],
      [-5, 5, -3, 5, 4, 3.0],
      [0, 3, 6, 5, 2.5, 2.2],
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
    const envTex = pmrem.fromScene(studio, 0.06);
    scene.environment = envTex.texture;
    scene.environmentIntensity = 0.72;
    pmrem.dispose();
    studio.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });

    // Workshop floor & subtle Highland Park turntable pad
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xdce2ea,
      roughness: 0.92,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6.2, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.004;
    floor.receiveShadow = true;
    scene.add(floor);

    const padRingMat = new THREE.MeshStandardMaterial({
      color: 0x9aa5b5,
      roughness: 0.7,
      metalness: 0.2,
    });
    const padRing = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.22, 64), padRingMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.001;
    scene.add(padRing);

    const grid = new THREE.GridHelper(9.6, 24, 0x94a3b8, 0xcbd5e1);
    grid.position.y = 0.002;
    scene.add(grid);

    // Track lines suggesting Highland Park assembly rails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.5,
      metalness: 0.6,
    });
    for (const zSign of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.014, 0.045), railMat);
      rail.position.set(0, 0.005, zSign * TRACK_HALF);
      rail.receiveShadow = true;
      scene.add(rail);
    }

    // Material factory (clones stay cleanly isolated per module)
    function makeMat(opts) {
      return new THREE.MeshPhysicalMaterial(opts);
    }

    const carRoot = new THREE.Group();
    scene.add(carRoot);

    const moduleEntries = new Map();
    const animatedWheels = [];
    const animatedPistons = [];
    const animatedRods = [];
    const sparkTips = [];
    const coolantBeads = [];
    const fuelBeads = [];
    const xrayShellMaterials = [];
    const bodyPaintMaterials = [];

    let fanGroup = null;
    let crankPulley = null;
    let flywheelGroup = null;
    let driveshaftInner = null;
    let lowDrum = null;
    let revDrum = null;
    let brakeDrum = null;
    let pedalC = null;
    let pedalR = null;
    let pedalB = null;
    let handLever = null;
    const headlampBulbs = [];

    function registerModule(modDef, buildFn) {
      const anchor = new THREE.Group();
      const subGroup = new THREE.Group();
      anchor.add(subGroup);
      carRoot.add(anchor);

      buildFn(subGroup);

      // Tag every mesh for raycasting & clone materials so selection glow stays isolated
      const meshRecords = [];
      subGroup.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.userData.moduleId = modDef.id;
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          const cloned = mats.map((m) => {
            const c = m.clone();
            c.userData.baseEmissive = c.emissive ? c.emissive.clone() : new THREE.Color(0x000000);
            c.userData.baseEmissiveIntensity = c.emissiveIntensity ?? 0;
            c.userData.baseOpacity = c.opacity ?? 1;
            c.userData.baseTransparent = Boolean(c.transparent);
            if (m.userData.xrayShell) xrayShellMaterials.push(c);
            if (m.userData.bodyPaint) bodyPaintMaterials.push(c);
            return c;
          });
          obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
          meshRecords.push({ mesh: obj, materials: cloned });
        }
      });

      // Subtle dashed leader line when exploded
      const explodeVec = new THREE.Vector3(...modDef.explode);
      let leaderLine = null;
      if (explodeVec.lengthSq() > 0.001) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0.55, 0),
          new THREE.Vector3(explodeVec.x, 0.55 + explodeVec.y, explodeVec.z),
        ]);
        const lineMat = new THREE.LineDashedMaterial({
          color: modDef.accent,
          dashSize: 0.08,
          gapSize: 0.05,
          transparent: true,
          opacity: 0,
        });
        leaderLine = new THREE.Line(lineGeo, lineMat);
        leaderLine.computeLineDistances();
        carRoot.add(leaderLine);
      }

      moduleEntries.set(modDef.id, {
        def: modDef,
        anchor,
        group: subGroup,
        explodeVec,
        meshRecords,
        leaderLine,
        dropOffset: 0,
        visibleFlag: true,
        installedFlag: true,
      });
    }

    function addPart(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      parent.add(m);
      return m;
    }

    // Shared template materials (cloned per module during registerModule)
    const matDarkSteel = makeMat({ color: 0x262b33, roughness: 0.48, metalness: 0.78 });
    const matCastIron = makeMat({ color: 0x3b414a, roughness: 0.65, metalness: 0.72 });
    const matXrayIron = makeMat({ color: 0x4b5563, roughness: 0.52, metalness: 0.65 });
    matXrayIron.userData.xrayShell = true;

    const matAluminum = makeMat({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.88 });
    const matBrass = makeMat({ color: 0xd6a138, roughness: 0.2, metalness: 0.92, clearcoat: 0.4 });
    const matCopper = makeMat({ color: 0xb86535, roughness: 0.28, metalness: 0.88 });
    const matRubber = makeMat({ color: 0x1e2024, roughness: 0.88, metalness: 0.05 });
    const matWood = makeMat({ color: 0x6f3e1f, roughness: 0.58, metalness: 0.04 });
    const matLeather = makeMat({ color: 0x231d19, roughness: 0.72, metalness: 0.05 });
    const matGlass = makeMat({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
    });
    const matBodyShell = makeMat({ ...BODY_FINISHES.black });
    matBodyShell.userData.bodyPaint = true;
    const matBodyXray = makeMat({ ...BODY_FINISHES.black });
    matBodyXray.userData.bodyPaint = true;
    matBodyXray.userData.xrayShell = true;

    // 1. FRAME MODULE
    registerModule(MODEL_T_MODULES[0], (g) => {
      // Two C-channel side rails
      for (const z of [-0.31, 0.31]) {
        addPart(g, new THREE.BoxGeometry(2.86, 0.09, 0.045), matDarkSteel, [-0.04, FRAME_Y, z]);
        // Top & bottom C-channel flanges
        for (const dy of [-0.04, 0.04]) {
          addPart(g, new THREE.BoxGeometry(2.86, 0.015, 0.07), matDarkSteel, [-0.04, FRAME_Y + dy, z]);
        }
      }
      // Four riveted crossmembers
      for (const x of [-1.42, -0.58, 0.34, 1.32]) {
        addPart(g, new THREE.BoxGeometry(0.06, 0.08, 0.66), matDarkSteel, [x, FRAME_Y, 0]);
      }
      // Hand-crank starting handle at front crossmember
      addPart(g, new THREE.CylinderGeometry(0.014, 0.014, 0.2, 12), matAluminum, [1.44, FRAME_Y - 0.02, 0], [0, 0, Math.PI / 2]);
      addPart(g, new THREE.BoxGeometry(0.024, 0.14, 0.024), matDarkSteel, [1.52, FRAME_Y - 0.08, 0]);
      addPart(g, new THREE.CylinderGeometry(0.016, 0.016, 0.08, 12), matWood, [1.56, FRAME_Y - 0.14, 0], [0, 0, Math.PI / 2]);

      // Running boards + iron mounting brackets
      for (const zSign of [-1, 1]) {
        addPart(g, new THREE.BoxGeometry(1.16, 0.028, 0.24), matDarkSteel, [-0.1, 0.33, zSign * 0.66]);
        for (let r = -0.48; r <= 0.48; r += 0.12) {
          addPart(g, new THREE.BoxGeometry(0.025, 0.008, 0.21), matAluminum, [-0.1 + r, 0.348, zSign * 0.66]);
        }
        for (const bx of [-0.48, 0.26]) {
          addPart(g, new THREE.BoxGeometry(0.04, 0.026, 0.34), matDarkSteel, [bx, 0.39, zSign * 0.46], [zSign * 0.42, 0, 0]);
        }
      }
    });

    // 2. SUSPENSION & WHEELS MODULE
    registerModule(MODEL_T_MODULES[1], (g) => {
      // Front I-beam axle & wishbone radius rod
      addPart(g, new THREE.BoxGeometry(0.055, 0.055, 1.34), matCastIron, [FRONT_X, WHEEL_R, 0]);
      addPart(g, new THREE.CylinderGeometry(0.012, 0.012, 1.24, 10), matDarkSteel, [FRONT_X - 0.07, WHEEL_R - 0.01, 0], [Math.PI / 2, 0, 0]);
      for (const zSign of [-1, 1]) {
        addPart(g, new THREE.CylinderGeometry(0.013, 0.013, 0.78, 10), matDarkSteel, [FRONT_X - 0.34, WHEEL_R + 0.04, zSign * 0.17], [0, zSign * 0.38, Math.PI / 2]);
      }

      // Rear solid axle housing + central bevel differential pumpkin + radius rods
      addPart(g, new THREE.CylinderGeometry(0.034, 0.034, 1.34, 14), matCastIron, [REAR_X, WHEEL_R, 0], [Math.PI / 2, 0, 0]);
      addPart(g, new THREE.SphereGeometry(0.115, 18, 14), matCastIron, [REAR_X, WHEEL_R, 0]);
      for (const zSign of [-1, 1]) {
        addPart(g, new THREE.CylinderGeometry(0.012, 0.012, 0.94, 10), matDarkSteel, [REAR_X + 0.44, WHEEL_R + 0.03, zSign * 0.24], [0, -zSign * 0.46, Math.PI / 2]);
      }

      // Transverse semi-elliptic leaf springs (arched sideways across each axle)
      for (const axX of [FRONT_X, REAR_X]) {
        const layers = 5;
        for (let i = 0; i < layers; i++) {
          const span = 0.92 - i * 0.13;
          const pts = [];
          for (let s = -8; s <= 8; s++) {
            const t = s / 8;
            const z = t * (span * 0.5);
            const arch = (1 - t * t) * 0.095;
            pts.push(new THREE.Vector3(axX, WHEEL_R + 0.055 + arch + i * 0.011, z));
          }
          const curve = new THREE.CatmullRomCurve3(pts);
          const springGeo = new THREE.TubeGeometry(curve, 16, 0.011, 6, false);
          addPart(g, springGeo, matDarkSteel);
        }
        // Central U-bolt perch clamp
        addPart(g, new THREE.BoxGeometry(0.075, 0.07, 0.09), matBrass, [axX, WHEEL_R + 0.155, 0]);
      }

      // 4 x 30-inch 12-spoke hickory artillery wheels
      function buildArtilleryWheel(wx, wz, isFront) {
        const wGroup = new THREE.Group();
        wGroup.position.set(wx, WHEEL_R, wz);

        // Clincher rubber tire
        addPart(wGroup, new THREE.TorusGeometry(WHEEL_R - 0.048, 0.048, 14, 32), matRubber);
        // Steel felloe rim
        addPart(wGroup, new THREE.TorusGeometry(WHEEL_R - 0.095, 0.018, 10, 32), matDarkSteel);

        // 12 hickory spokes
        const spokeCount = 12;
        for (let i = 0; i < spokeCount; i++) {
          const ang = (i / spokeCount) * Math.PI * 2;
          const spoke = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.016, WHEEL_R - 0.12, 8),
            matWood,
          );
          const midR = (WHEEL_R - 0.11) * 0.5 + 0.04;
          spoke.position.set(Math.cos(ang) * midR, Math.sin(ang) * midR, 0);
          spoke.rotation.z = ang - Math.PI / 2;
          wGroup.add(spoke);
        }

        // Hub & gleaming brass Ford hubcap
        const sign = wz > 0 ? 1 : -1;
        addPart(wGroup, new THREE.CylinderGeometry(0.068, 0.068, 0.09, 16), matDarkSteel, [0, 0, 0], [Math.PI / 2, 0, 0]);
        addPart(wGroup, new THREE.CylinderGeometry(0.036, 0.042, 0.055, 16), matBrass, [0, 0, sign * 0.065], [Math.PI / 2, 0, 0]);
        if (!isFront) {
          // Rear brake drum backing plate
          addPart(wGroup, new THREE.CylinderGeometry(0.11, 0.11, 0.035, 20), matCastIron, [0, 0, -sign * 0.055], [Math.PI / 2, 0, 0]);
        }

        g.add(wGroup);
        animatedWheels.push(wGroup);
      }

      buildArtilleryWheel(FRONT_X, -TRACK_HALF, true);
      buildArtilleryWheel(FRONT_X, TRACK_HALF, true);
      buildArtilleryWheel(REAR_X, -TRACK_HALF, false);
      buildArtilleryWheel(REAR_X, TRACK_HALF, false);
    });

    // 3. 20 HP L-HEAD INLINE-4 ENGINE MODULE
    registerModule(MODEL_T_MODULES[2], (g) => {
      const engX = 0.78;
      const crankY = 0.54;

      // Cast-iron monobloc cylinder block (becomes translucent in X-Ray mode)
      addPart(g, new THREE.BoxGeometry(0.56, 0.25, 0.22), matXrayIron, [engX, crankY + 0.19, 0]);
      // Detachable top cylinder head + water outlet neck
      addPart(g, new THREE.BoxGeometry(0.56, 0.055, 0.21), matXrayIron, [engX, crankY + 0.345, 0]);
      addPart(g, new THREE.CylinderGeometry(0.028, 0.032, 0.06, 12), matCastIron, [engX + 0.2, crankY + 0.39, 0]);
      // Pressed-steel oil sump pan beneath
      addPart(g, new THREE.BoxGeometry(0.58, 0.12, 0.23), matXrayIron, [engX, crankY - 0.02, 0]);

      // 4 Cylinders: pistons, connecting rods, and brass/ceramic spark plugs
      const boreSpacing = 0.125;
      const boreStart = engX + 0.185;
      const phases = [0, Math.PI, Math.PI * 2, Math.PI * 3]; // 1-2-4-3 firing cycle across 720 deg

      for (let i = 0; i < 4; i++) {
        const cx = boreStart - i * boreSpacing;
        // Piston
        const piston = addPart(
          g,
          new THREE.CylinderGeometry(0.042, 0.042, 0.075, 16),
          matAluminum,
          [cx, crankY + 0.17, 0],
        );
        // Connecting rod
        const rod = addPart(
          g,
          new THREE.BoxGeometry(0.016, 0.16, 0.018),
          matDarkSteel,
          [cx, crankY + 0.08, 0],
        );
        // Spark plug on top of detachable head
        addPart(g, new THREE.CylinderGeometry(0.012, 0.014, 0.045, 10), matBrass, [cx, crankY + 0.388, 0.03]);
        const tipMat = makeMat({ color: 0xf8fafc, roughness: 0.2, emissive: 0xffb703, emissiveIntensity: 0 });
        const tip = addPart(g, new THREE.CylinderGeometry(0.008, 0.01, 0.03, 10), tipMat, [cx, crankY + 0.422, 0.03]);

        animatedPistons.push({ mesh: piston, baseX: cx, baseY: crankY + 0.18, phase: phases[i] });
        animatedRods.push({ mesh: rod, baseX: cx, baseY: crankY + 0.08, phase: phases[i] });
        sparkTips.push({ mesh: tip, phase: phases[i] });
      }

      // Intake & exhaust manifolds on passenger/right side (+Z)
      addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 0.48, 12), matCastIron, [engX, crankY + 0.21, 0.135], [0, 0, Math.PI / 2]);
      addPart(g, new THREE.CylinderGeometry(0.015, 0.015, 0.34, 10), matAluminum, [engX + 0.02, crankY + 0.16, 0.145], [0, 0, Math.PI / 2]);

      // Front crankshaft pulley
      crankPulley = addPart(
        g,
        new THREE.CylinderGeometry(0.055, 0.055, 0.035, 18),
        matDarkSteel,
        [engX + 0.31, crankY + 0.03, 0],
        [0, 0, Math.PI / 2],
      );
    });

    // 4. PLANETARY TRANSMISSION & FLYWHEEL MAGNETO MODULE
    registerModule(MODEL_T_MODULES[3], (g) => {
      const transX = 0.26;
      const shaftY = 0.54;

      // Translucent hogshead outer housing in X-Ray mode
      addPart(
        g,
        new THREE.CylinderGeometry(0.185, 0.155, 0.52, 20),
        matXrayIron,
        [transX + 0.04, shaftY, 0],
        [0, 0, Math.PI / 2],
      );

      // Flywheel + 16 V-shaped horseshoe magnets
      flywheelGroup = new THREE.Group();
      flywheelGroup.position.set(transX + 0.2, shaftY, 0);
      addPart(flywheelGroup, new THREE.CylinderGeometry(0.16, 0.16, 0.045, 24), matCastIron, [0, 0, 0], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const mag = addPart(
          flywheelGroup,
          new THREE.BoxGeometry(0.024, 0.032, 0.018),
          matAluminum,
          [-0.028, Math.cos(ang) * 0.115, Math.sin(ang) * 0.115],
        );
        mag.rotation.x = ang;
      }
      g.add(flywheelGroup);

      // 3 Planetary Gear Drums (Low, Reverse, Brake)
      lowDrum = addPart(g, new THREE.CylinderGeometry(0.095, 0.095, 0.06, 18), makeMat({ color: 0xb45309, roughness: 0.35, metalness: 0.78 }), [transX + 0.05, shaftY, 0], [0, 0, Math.PI / 2]);
      revDrum = addPart(g, new THREE.CylinderGeometry(0.092, 0.092, 0.06, 18), makeMat({ color: 0x7c3aed, roughness: 0.35, metalness: 0.78 }), [transX - 0.03, shaftY, 0], [0, 0, Math.PI / 2]);
      brakeDrum = addPart(g, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 18), makeMat({ color: 0x334155, roughness: 0.35, metalness: 0.78 }), [transX - 0.11, shaftY, 0], [0, 0, Math.PI / 2]);

      // Torque tube housing (X-Ray translucent) + spinning inner driveshaft
      addPart(
        g,
        new THREE.CylinderGeometry(0.042, 0.046, 1.3, 16),
        matXrayIron,
        [-0.58, 0.46, 0],
        [0, 0, Math.PI / 2 + 0.12],
      );
      driveshaftInner = new THREE.Group();
      driveshaftInner.position.set(-0.58, 0.46, 0);
      driveshaftInner.rotation.z = Math.PI / 2 + 0.12;
      addPart(driveshaftInner, new THREE.CylinderGeometry(0.018, 0.018, 1.32, 12), matBrass, [0, 0, 0]);
      // Spline collar marker so rotation is clearly visible
      addPart(driveshaftInner, new THREE.BoxGeometry(0.05, 0.18, 0.024), matCopper, [0, 0.1, 0]);
      g.add(driveshaftInner);
    });

    // 5. BRASS RADIATOR & THERMO-SIPHON COOLING MODULE
    registerModule(MODEL_T_MODULES[4], (g) => {
      const radX = 1.27;
      // Polished brass outer shell & arched top tank
      addPart(g, new THREE.BoxGeometry(0.09, 0.56, 0.48), matBrass, [radX, 0.82, 0]);
      addPart(g, new THREE.CylinderGeometry(0.24, 0.24, 0.09, 20, 1, false, 0, Math.PI), matBrass, [radX, 1.07, 0], [0, 0, Math.PI / 2]);
      // Dark honeycomb radiator core
      addPart(g, new THREE.BoxGeometry(0.1, 0.46, 0.4), matDarkSteel, [radX, 0.79, 0]);
      // Brass winged radiator filler cap
      addPart(g, new THREE.CylinderGeometry(0.028, 0.028, 0.036, 14), matBrass, [radX, 1.32, 0]);
      addPart(g, new THREE.BoxGeometry(0.02, 0.014, 0.095), matBrass, [radX, 1.335, 0]);

      // Belt-driven 4-blade cooling fan
      fanGroup = new THREE.Group();
      fanGroup.position.set(radX - 0.11, 0.82, 0);
      addPart(fanGroup, new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12), matDarkSteel, [0, 0, 0], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.14, 0.038), matAluminum);
        blade.position.set(0, Math.cos(ang) * 0.095, Math.sin(ang) * 0.095);
        blade.rotation.x = ang;
        blade.rotation.y = 0.35;
        fanGroup.add(blade);
      }
      g.add(fanGroup);

      // Fan drive belt down to crankshaft pulley
      addPart(g, new THREE.BoxGeometry(0.015, 0.27, 0.016), matRubber, [radX - 0.14, 0.7, 0.03], [0, 0, 0.36]);
      addPart(g, new THREE.BoxGeometry(0.015, 0.27, 0.016), matRubber, [radX - 0.14, 0.7, -0.03], [0, 0, 0.36]);

      // Upper (hot) and lower (cool) thermo-siphon hoses + animated convection beads
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.98, 0.94, 0),
        new THREE.Vector3(1.1, 1.0, 0),
        new THREE.Vector3(1.22, 1.01, 0),
      ]);
      addPart(g, new THREE.TubeGeometry(upperCurve, 12, 0.022, 10, false), matRubber);

      const lowerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.22, 0.61, -0.08),
        new THREE.Vector3(1.1, 0.62, -0.09),
        new THREE.Vector3(0.96, 0.68, -0.09),
      ]);
      addPart(g, new THREE.TubeGeometry(lowerCurve, 12, 0.022, 10, false), matRubber);

      const hotMat = makeMat({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7, roughness: 0.3 });
      const coldMat = makeMat({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.6, roughness: 0.3 });
      for (let b = 0; b < 3; b++) {
        const hb = addPart(g, new THREE.SphereGeometry(0.026, 10, 10), hotMat);
        coolantBeads.push({ mesh: hb, curve: upperCurve, offset: b / 3, speed: 0.55 });
        const cb = addPart(g, new THREE.SphereGeometry(0.026, 10, 10), coldMat);
        coolantBeads.push({ mesh: cb, curve: lowerCurve, offset: b / 3, speed: 0.55 });
      }
    });

    // 6. GRAVITY-FED UNDER-SEAT FUEL SYSTEM MODULE
    registerModule(MODEL_T_MODULES[5], (g) => {
      // 10-gallon cylindrical tank tucked under front seat bench
      addPart(g, new THREE.CylinderGeometry(0.14, 0.14, 0.86, 20), matAluminum, [-0.12, 0.73, 0], [Math.PI / 2, 0, 0]);
      // Brass filler cap on top of tank
      addPart(g, new THREE.CylinderGeometry(0.032, 0.032, 0.032, 14), matBrass, [-0.12, 0.875, 0.14]);
      // Mounting straps
      for (const sz of [-0.26, 0.26]) {
        addPart(g, new THREE.TorusGeometry(0.144, 0.008, 8, 24), matDarkSteel, [-0.12, 0.73, sz]);
      }

      // Gravity copper fuel line sloping downhill to updraft carburetor
      const fuelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.62, 0.08),
        new THREE.Vector3(0.32, 0.58, 0.14),
        new THREE.Vector3(0.74, 0.55, 0.16),
      ]);
      addPart(g, new THREE.TubeGeometry(fuelCurve, 14, 0.011, 8, false), matCopper);
      // Brass updraft carburetor & sediment bowl
      addPart(g, new THREE.CylinderGeometry(0.034, 0.034, 0.085, 14), matBrass, [0.76, 0.6, 0.16]);

      const fuelMat = makeMat({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.8, roughness: 0.25 });
      for (let b = 0; b < 2; b++) {
        const fb = addPart(g, new THREE.SphereGeometry(0.02, 10, 10), fuelMat);
        fuelBeads.push({ mesh: fb, curve: fuelCurve, offset: b * 0.5, speed: 0.42 });
      }
    });

    // 7. STEERING COLUMN, FIREWALL & 3-PEDAL FLOORBOARD MODULE
    registerModule(MODEL_T_MODULES[6], (g) => {
      // Cherrywood firewall & brass trim
      addPart(g, new THREE.BoxGeometry(0.04, 0.52, 0.76), matWood, [0.46, 0.85, 0]);
      addPart(g, new THREE.BoxGeometry(0.048, 0.025, 0.78), matBrass, [0.46, 1.11, 0]);
      // 4 wooden trembler coil boxes on firewall
      addPart(g, new THREE.BoxGeometry(0.09, 0.16, 0.28), matWood, [0.41, 0.87, -0.02]);

      // Slanted floorboard
      addPart(g, new THREE.BoxGeometry(0.42, 0.025, 0.72), matWood, [0.27, 0.64, 0], [0, 0, -0.45]);

      // 3 Pedals (C = Clutch/Low, R = Reverse, B = Brake)
      function buildPedal(zPos, labelColor) {
        const pivot = new THREE.Group();
        pivot.position.set(0.32, 0.57, zPos);
        addPart(pivot, new THREE.BoxGeometry(0.022, 0.2, 0.022), matDarkSteel, [0, 0.1, 0], [0, 0, 0.22]);
        addPart(
          pivot,
          new THREE.BoxGeometry(0.055, 0.018, 0.075),
          makeMat({ color: labelColor, roughness: 0.4, metalness: 0.5 }),
          [-0.03, 0.2, 0],
          [0, 0, 0.22],
        );
        g.add(pivot);
        return pivot;
      }
      pedalC = buildPedal(-0.22, 0x2563eb);
      pedalR = buildPedal(-0.12, 0x7c3aed);
      pedalB = buildPedal(-0.02, 0xdc2626);

      // Hand brake / High-gear lever on driver's left (-Z)
      handLever = new THREE.Group();
      handLever.position.set(0.05, 0.56, -0.35);
      addPart(handLever, new THREE.CylinderGeometry(0.011, 0.014, 0.54, 10), matDarkSteel, [0, 0.27, 0]);
      addPart(handLever, new THREE.CylinderGeometry(0.018, 0.018, 0.09, 10), matBrass, [0, 0.54, 0]);
      g.add(handLever);

      // Brass-sheathed steering column & 4-spoke wooden steering wheel (left-hand drive: -Z)
      const colGroup = new THREE.Group();
      colGroup.position.set(0.24, 0.92, -0.22);
      colGroup.rotation.z = 0.68;
      addPart(colGroup, new THREE.CylinderGeometry(0.02, 0.022, 0.72, 14), matBrass, [0, 0, 0]);
      // Steering wheel rim + 4 spokes
      addPart(colGroup, new THREE.TorusGeometry(0.18, 0.016, 10, 28), matWood, [0, 0.36, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        addPart(colGroup, new THREE.BoxGeometry(0.35, 0.01, 0.014), matBrass, [0, 0.355, 0], [0, ang, 0]);
      }
      // Hand throttle & spark advance quadrant levers under wheel
      addPart(colGroup, new THREE.BoxGeometry(0.11, 0.008, 0.01), matBrass, [0.05, 0.29, 0.04]);
      addPart(colGroup, new THREE.BoxGeometry(0.11, 0.008, 0.01), matBrass, [0.05, 0.29, -0.04]);
      g.add(colGroup);
    });

    // 8. MODULAR TOURING BODY, HOOD, FENDERS & LAMPS MODULE
    registerModule(MODEL_T_MODULES[7], (g) => {
      // Cowl & tapered louvered engine hood (made translucent in X-Ray mode so engine peeks through!)
      addPart(g, new THREE.BoxGeometry(0.68, 0.38, 0.52), matBodyXray, [0.88, 0.93, 0]);
      addPart(g, new THREE.CylinderGeometry(0.26, 0.28, 0.68, 16, 1, false, 0, Math.PI), matBodyXray, [0.88, 1.1, 0], [0, 0, Math.PI / 2]);
      // Brass center hood hinge strip
      addPart(g, new THREE.BoxGeometry(0.7, 0.015, 0.026), matBrass, [0.88, 1.375, 0]);

      // Cowl transition & open touring body tub
      addPart(g, new THREE.BoxGeometry(0.24, 0.44, 0.92), matBodyShell, [0.38, 0.84, 0]);
      // Lower floor tub
      addPart(g, new THREE.BoxGeometry(1.48, 0.06, 0.96), matBodyShell, [-0.46, 0.57, 0]);
      // Body side panels
      for (const zSign of [-1, 1]) {
        addPart(g, new THREE.BoxGeometry(1.48, 0.46, 0.055), matBodyShell, [-0.46, 0.82, zSign * 0.47]);
      }
      // Rear rounded seat tub back
      addPart(g, new THREE.BoxGeometry(0.1, 0.52, 0.98), matBodyShell, [-1.2, 0.86, 0]);

      // Tufted front & rear leather bench seats
      for (const sx of [-0.14, -0.92]) {
        addPart(g, new THREE.BoxGeometry(0.42, 0.14, 0.86), matLeather, [sx, 0.82, 0]);
        addPart(g, new THREE.BoxGeometry(0.12, 0.36, 0.86), matLeather, [sx - 0.18, 1.0, 0], [0, 0, 0.14]);
      }

      // Folded canvas top bows over rear deck
      addPart(g, new THREE.BoxGeometry(0.32, 0.14, 0.98), matLeather, [-1.32, 1.18, 0]);

      // Two-piece brass-framed windshield
      addPart(g, new THREE.BoxGeometry(0.025, 0.42, 0.86), matBrass, [0.46, 1.32, 0], [0, 0, 0.08]);
      addPart(g, new THREE.BoxGeometry(0.01, 0.37, 0.8), matGlass, [0.46, 1.32, 0], [0, 0, 0.08]);

      // Sweeping front and rear stamped-steel fenders arching cleanly over each 30-inch wheel
      function addFenderStrip(curvePts, zPos) {
        const curve = new THREE.CatmullRomCurve3(curvePts.map(([x, y]) => new THREE.Vector3(x, y, zPos)));
        const segs = 16;
        for (let i = 0; i < segs; i++) {
          const p0 = curve.getPointAt(i / segs);
          const p1 = curve.getPointAt((i + 1) / segs);
          const mid = p0.clone().add(p1).multiplyScalar(0.5);
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const segLen = Math.hypot(dx, dy) + 0.012;
          const ang = Math.atan2(dy, dx);
          addPart(g, new THREE.BoxGeometry(segLen, 0.022, 0.25), matDarkSteel, [mid.x, mid.y, zPos], [0, 0, ang]);
        }
      }

      for (const zSign of [-1, 1]) {
        const fz = zSign * 0.68;
        addFenderStrip(
          [
            [1.64, 0.72],
            [1.46, 0.85],
            [1.24, 0.88],
            [0.98, 0.76],
            [0.48, 0.34],
          ],
          fz,
        );
        addFenderStrip(
          [
            [-0.68, 0.34],
            [-0.96, 0.75],
            [-1.24, 0.88],
            [-1.48, 0.85],
            [-1.64, 0.72],
          ],
          fz,
        );
      }

      // Twin brass acetylene headlamps + glowing lenses
      for (const zSign of [-1, 1]) {
        addPart(g, new THREE.CylinderGeometry(0.095, 0.072, 0.14, 18), matBrass, [1.34, 0.94, zSign * 0.38], [0, 0, Math.PI / 2]);
        const bulbMat = makeMat({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.2,
          roughness: 0.15,
        });
        const bulb = addPart(g, new THREE.CylinderGeometry(0.082, 0.082, 0.02, 18), bulbMat, [1.41, 0.94, zSign * 0.38], [0, 0, Math.PI / 2]);
        headlampBulbs.push(bulb);
      }
    });

    // Runtime state
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let targetExplode = 0;
    let currentExplode = 0;
    let isXray = false;
    let selectedModuleId = 'engine';
    let currentGear = 'low';
    let currentRpm = 800;
    let isRunning = true;
    let crankAngle = 0;
    let flowPhase = 0;
    let camAnim = null;

    controls.addEventListener('start', () => {
      camAnim = null;
    });

    // Pointer click raycasting (ignores orbit drags >= 6px)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPos = null;

    function pickModuleAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const targets = [];
      for (const entry of moduleEntries.values()) {
        if (entry.anchor.visible) targets.push(entry.group);
      }
      const hits = raycaster.intersectObjects(targets, true);
      for (const hit of hits) {
        if (hit.object?.userData?.moduleId) {
          return hit.object.userData.moduleId;
        }
      }
      return null;
    }

    canvas.addEventListener('pointerdown', (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.buttons) {
        canvas.style.cursor = 'grabbing';
        return;
      }
      const hitId = pickModuleAt(e.clientX, e.clientY);
      canvas.style.cursor = hitId ? 'pointer' : 'grab';
    });

    canvas.addEventListener('pointerup', (e) => {
      canvas.style.cursor = 'grab';
      if (!downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist < 6) {
        const hitId = pickModuleAt(e.clientX, e.clientY);
        if (hitId && typeof callbacks.onSelectModule === 'function') {
          callbacks.onSelectModule(hitId);
        }
      }
    });

    function refreshHighlights() {
      for (const [id, entry] of moduleEntries.entries()) {
        const isSelected = id === selectedModuleId;
        for (const rec of entry.meshRecords) {
          for (const mat of rec.materials) {
            const isXrayTarget = isXray && xrayShellMaterials.includes(mat);
            const nextTransparent = isXrayTarget ? true : mat.userData.baseTransparent;
            if (mat.transparent !== nextTransparent) {
              mat.transparent = nextTransparent;
              mat.needsUpdate = true;
            }
            if (isXrayTarget) {
              mat.opacity = 0.18;
              mat.depthWrite = false;
            } else {
              mat.opacity = mat.userData.baseOpacity;
              mat.depthWrite = !mat.userData.baseTransparent;
            }

            if (isSelected) {
              mat.emissive.setHex(0x2563eb);
              mat.emissiveIntensity = isXrayTarget ? 0.1 : 0.24;
            } else {
              mat.emissive.copy(mat.userData.baseEmissive);
              mat.emissiveIntensity = mat.userData.baseEmissiveIntensity;
            }
          }
        }
      }
    }

    function applyDrivetrainKinematics(dt) {
      const telemetry = computeDrivetrainTelemetry(isRunning ? currentRpm : 0, currentGear);
      const engineRadPerSec = (telemetry.engineRpm / 60) * Math.PI * 2;
      const animScale = 0.22; // Keeps high-RPM rotation visually legible without aliasing

      if (isRunning && telemetry.engineRpm > 0) {
        crankAngle += engineRadPerSec * animScale * dt;
        flowPhase = (flowPhase + dt * (0.4 + telemetry.engineRpm / 1600)) % 1;
      }

      // Pistons & connecting rods (1-2-4-3 cycle)
      const strokeAmp = 0.042;
      for (const p of animatedPistons) {
        const a = crankAngle + p.phase;
        p.mesh.position.y = p.baseY + Math.sin(a) * strokeAmp;
      }
      for (const r of animatedRods) {
        const a = crankAngle + r.phase;
        r.mesh.position.y = r.baseY + Math.sin(a) * strokeAmp * 0.7;
        r.mesh.rotation.z = Math.cos(a) * 0.16;
      }
      for (const sp of sparkTips) {
        // Brief spark flash near TDC firing stroke
        const cyc = ((crankAngle + sp.phase) % (Math.PI * 4) + Math.PI * 4) % (Math.PI * 4);
        const flash = isRunning && cyc < 0.45 ? 1.8 : 0;
        sp.mesh.material.emissiveIntensity = flash;
      }

      if (crankPulley) crankPulley.rotation.x = crankAngle;
      if (fanGroup) fanGroup.rotation.x = crankAngle * 1.35;
      if (flywheelGroup) flywheelGroup.rotation.x = crankAngle;

      // Driveshaft & 4 artillery wheels spin according to gear ratio & direction
      const shaftRadPerSec = (telemetry.driveshaftRpm / 60) * Math.PI * 2 * telemetry.direction;
      const wheelRadPerSec = (telemetry.wheelRpm / 60) * Math.PI * 2 * telemetry.direction;
      if (isRunning && telemetry.direction !== 0) {
        if (driveshaftInner) driveshaftInner.rotation.y += shaftRadPerSec * animScale * dt;
        for (const w of animatedWheels) {
          w.rotation.z -= wheelRadPerSec * animScale * dt;
        }
      }

      // Highlight active planetary drum & depress matching floorboard pedal
      if (lowDrum) lowDrum.material.emissive.setHex(currentGear === 'low' ? 0xf59e0b : 0x000000);
      if (lowDrum) lowDrum.material.emissiveIntensity = currentGear === 'low' ? 0.55 : 0;
      if (revDrum) revDrum.material.emissive.setHex(currentGear === 'reverse' ? 0xa855f7 : 0x000000);
      if (revDrum) revDrum.material.emissiveIntensity = currentGear === 'reverse' ? 0.55 : 0;
      if (brakeDrum) brakeDrum.material.emissive.setHex(currentGear === 'neutral' ? 0xef4444 : 0x000000);
      if (brakeDrum) brakeDrum.material.emissiveIntensity = currentGear === 'neutral' ? 0.35 : 0;

      if (pedalC) pedalC.rotation.z = currentGear === 'low' ? -0.36 : currentGear === 'neutral' ? -0.18 : 0;
      if (pedalR) pedalR.rotation.z = currentGear === 'reverse' ? -0.36 : 0;
      if (pedalB) pedalB.rotation.z = !isRunning ? -0.26 : 0;
      if (handLever) handLever.rotation.z = currentGear === 'high' ? -0.34 : 0.05;

      // Thermo-siphon & gravity fuel flow beads
      for (const b of coolantBeads) {
        b.mesh.visible = isRunning;
        if (isRunning) {
          const u = (flowPhase * b.speed + b.offset) % 1;
          b.mesh.position.copy(b.curve.getPointAt(u));
        }
      }
      for (const fb of fuelBeads) {
        fb.mesh.visible = isRunning;
        if (isRunning) {
          const u = (flowPhase * fb.speed + fb.offset) % 1;
          fb.mesh.position.copy(fb.curve.getPointAt(u));
        }
      }

      // Warm headlamp glow when engine magneto is generating voltage
      const lampIntensity = isRunning ? 0.5 + (telemetry.engineRpm / 2000) * 1.1 : 0.05;
      for (const bulb of headlampBulbs) {
        bulb.material.emissiveIntensity = lampIntensity;
      }
    }

    // Visibility-gated animation loop
    let lastTime = performance.now();
    let rafId = null;
    let activeOnScreen = true;

    function tick(now) {
      rafId = null;
      if (!activeOnScreen) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      syncSize();

      // Smooth explode & assembly drop-in interpolation
      const lerpAlpha = reducedMotion ? 1 : 1 - Math.exp(-8 * dt);
      currentExplode += (targetExplode - currentExplode) * lerpAlpha;

      for (const entry of moduleEntries.values()) {
        const show = entry.visibleFlag && entry.installedFlag;
        entry.anchor.visible = show;
        if (entry.dropOffset > 0.001) {
          entry.dropOffset = reducedMotion ? 0 : Math.max(0, entry.dropOffset * (1 - Math.exp(-9 * dt)));
          if (entry.dropOffset < 0.002) entry.dropOffset = 0;
        }
        entry.anchor.position.set(
          entry.explodeVec.x * currentExplode,
          entry.explodeVec.y * currentExplode + entry.dropOffset,
          entry.explodeVec.z * currentExplode,
        );
        if (entry.leaderLine) {
          entry.leaderLine.visible = show && currentExplode > 0.04;
          entry.leaderLine.material.opacity = Math.min(0.55, currentExplode * 0.65);
        }
      }

      if (camAnim) {
        camAnim.t = Math.min(1, camAnim.t + (reducedMotion ? 1 : dt * 2.8));
        const ease = 1 - Math.pow(1 - camAnim.t, 3);
        camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
        controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
        if (camAnim.t >= 1) camAnim = null;
      }

      applyDrivetrainKinematics(dt);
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

    // Public controller API
    function setExplode(percent) {
      targetExplode = Math.max(0, Math.min(1, Number(percent) / 100));
    }

    function setXray(enabled) {
      isXray = Boolean(enabled);
      refreshHighlights();
    }

    function setBodyFinish(finishId) {
      const spec = BODY_FINISHES[finishId] || BODY_FINISHES.black;
      for (const mat of bodyPaintMaterials) {
        mat.color.setHex(spec.color);
        mat.roughness = spec.roughness;
        mat.metalness = spec.metalness;
      }
    }

    function setModuleVisible(id, visible) {
      const entry = moduleEntries.get(id);
      if (entry) entry.visibleFlag = Boolean(visible);
    }

    function setInstalledModules(installedSet) {
      const set = installedSet instanceof Set ? installedSet : new Set(installedSet || []);
      for (const [id, entry] of moduleEntries.entries()) {
        entry.installedFlag = set.has(id);
      }
    }

    function setSelectedModule(id) {
      selectedModuleId = id || null;
      refreshHighlights();
    }

    function setGear(gearId) {
      currentGear = gearId || 'neutral';
    }

    function setRpm(rpm) {
      currentRpm = Math.max(0, Math.min(2000, Number(rpm) || 0));
    }

    function setRunning(running) {
      isRunning = Boolean(running);
    }

    function setCameraPreset(presetId) {
      const preset = CAMERA_PRESETS[presetId] || CAMERA_PRESETS.threeQuarter;
      camAnim = {
        t: 0,
        fromPos: camera.position.clone(),
        fromTarget: controls.target.clone(),
        toPos: new THREE.Vector3(...preset.pos),
        toTarget: new THREE.Vector3(...preset.target),
      };
    }

    function triggerDropAnimation(id) {
      const entry = moduleEntries.get(id);
      if (entry && !reducedMotion) {
        entry.dropOffset = 1.45;
      }
    }

    function setTheme(isDark) {
      renderer.setClearColor(isDark ? 0x101824 : 0xeef2f7, 1);
      floorMat.color.setHex(isDark ? 0x162131 : 0xdce2ea);
      padRingMat.color.setHex(isDark ? 0x334155 : 0x9aa5b5);
    }

    refreshHighlights();

    return {
      setExplode,
      setXray,
      setBodyFinish,
      setModuleVisible,
      setInstalledModules,
      setSelectedModule,
      setGear,
      setRpm,
      setRunning,
      setCameraPreset,
      triggerDropAnimation,
      setTheme,
      resize: syncSize,
      dispose: () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        screenGate?.destroy?.();
        controls.dispose();
        envTex.dispose();
        dispose();
      },
    };
  } catch (err) {
    console.warn('Model T WebGL 3D unavailable, falling back to 2D SVG cutaway:', err);
    return null;
  }
}
