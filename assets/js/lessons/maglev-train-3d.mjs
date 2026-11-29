/**
 * Interactive 3D EMS Maglev Train & Guideway simulation.
 * Renders all 8 mechanical subsystems with live hover dynamics, traveling
 * 3-phase stator magnetic waves, force/flux overlays, exploded view with
 * dashed leader lines, X-Ray cutaway, and raycast selection.
 */
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  CAMERA_PRESETS,
  MAGLEV_MODULES,
} from './maglev-train-data.mjs';

const REDUCED_MOTION =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeCanvasTexture(w, h, drawFn, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function createProceduralTextures() {
  let seed = 42;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const concrete = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#566775';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i += 1) {
        const shade = Math.floor(72 + rnd() * 44);
        ctx.fillStyle = `rgba(${shade}, ${shade + 8}, ${shade + 14}, 0.25)`;
        ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 2, 2);
      }
      ctx.strokeStyle = 'rgba(22, 34, 46, 0.35)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    },
    [10, 1]
  );

  const copperCoil = makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#9b4a1e';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 6) {
        ctx.fillStyle = y % 12 === 0 ? '#d97736' : '#7a3512';
        ctx.fillRect(0, y, w, 4);
        ctx.fillStyle = 'rgba(255, 224, 178, 0.28)';
        ctx.fillRect(0, y + 1, w, 1);
      }
    },
    [2, 1]
  );

  const statorLamination = makeCanvasTexture(
    256,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#253847';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = '#3b5468';
        ctx.fillRect(x, 2, 10, h - 4);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x + 10, 8, 5, h - 16);
      }
    },
    [18, 1]
  );

  const brushedMetal = makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#9aa8b6';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        const v = Math.floor(142 + rnd() * 34);
        ctx.fillStyle = `rgb(${v}, ${v + 6}, ${v + 12})`;
        ctx.fillRect(0, y, w, 1);
      }
    },
    [2, 2]
  );

  return { concrete, copperCoil, statorLamination, brushedMetal };
}

/**
 * Create a smooth aerodynamic streamlined train fuselage with tapered bullet
 * nose (+X) and tail (-X) by shaping a rounded-trapezoid cross-section along X.
 */
function createStreamlinedBodyGeometry() {
  const segX = 40;
  const segP = 28;
  const halfLen = 4.05;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Cross-section profile points in (z, y) for one half-loop, mirrored cleanly
  function crossSectionPoint(tAngle, halfW, height, roofRound) {
    // tAngle in [0, 2*PI): 0 = bottom right, PI/2 = top center, PI = bottom left
    const sin = Math.sin(tAngle);
    const cos = Math.cos(tAngle);
    let z;
    let y;
    if (sin >= 0) {
      // Upper arched roof & sloped flanks
      const arch = Math.pow(sin, roofRound);
      const tumblehome = 1 - 0.16 * arch;
      z = cos * halfW * tumblehome;
      y = arch * height;
    } else {
      // Flat bottom belly with slight chamfered skirt
      z = cos * halfW;
      y = sin * 0.08;
    }
    return [z, y];
  }

  for (let ix = 0; ix <= segX; ix += 1) {
    const u = ix / segX; // 0 = tail (-X), 1 = nose (+X)
    const x = -halfLen + u * (halfLen * 2);

    // Profile envelope: flat mid-body, sleek bullet nose on u > 0.72, mild tail taper on u < 0.14
    let widthScale = 1.0;
    let heightScale = 1.0;
    let roofRound = 0.65;
    let yBase = 0.97;

    if (u > 0.72) {
      const nt = (u - 0.72) / 0.28; // 0..1 to nose tip
      widthScale = Math.max(0.03, Math.cos(nt * Math.PI * 0.495) ** 0.72);
      heightScale = Math.max(0.04, Math.pow(1 - nt, 0.78));
      roofRound = 0.65 + nt * 0.45;
      yBase = 0.97 + Math.sin(nt * Math.PI * 0.5) * 0.08;
    } else if (u < 0.14) {
      const tt = (0.14 - u) / 0.14; // 0..1 to tail
      widthScale = Math.max(0.76, 1 - tt * tt * 0.22);
      heightScale = Math.max(0.72, 1 - tt * tt * 0.26);
    }

    const halfW = 1.32 * widthScale;
    const height = 1.34 * heightScale;

    for (let ip = 0; ip <= segP; ip += 1) {
      const v = ip / segP;
      const angle = v * Math.PI * 2;
      const [z, yOff] = crossSectionPoint(angle, halfW, height, roofRound);
      positions.push(x, yBase + yOff, z);
      uvs.push(u, v);
    }
  }

  const ringStride = segP + 1;
  for (let ix = 0; ix < segX; ix += 1) {
    for (let ip = 0; ip < segP; ip += 1) {
      const a = ix * ringStride + ip;
      const b = (ix + 1) * ringStride + ip;
      const c = (ix + 1) * ringStride + (ip + 1);
      const d = ix * ringStride + (ip + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create the interactive 3D EMS Maglev Train workbench inside `canvas`.
 * Returns null if WebGL is unavailable so the host lesson can fall back to 2D SVG.
 */
export function createMaglev3D(canvas, callbacks = {}) {
  if (!canvas) return null;

  try {
    const { renderer, scene, camera, syncSize, dispose } = createScene(canvas, {
      THREE,
      fov: 40,
      near: 0.1,
      far: 120,
      clearColor: 0x0c1b29,
      maxDpr: 2,
      antialias: true,
    });

    camera.position.set(...CAMERA_PRESETS.threeQuarter.pos);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.threeQuarter.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.minPolarAngle = 0.12;
    controls.update();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Studio & twilight viaduct lighting
    const hemiLight = new THREE.HemisphereLight(0xd9f4ff, 0x1a2836, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.45);
    keyLight.position.set(6.5, 9.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    Object.assign(keyLight.shadow.camera, {
      left: -8,
      right: 8,
      top: 6,
      bottom: -5,
      near: 1,
      far: 30,
    });
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    const cyanFill = new THREE.DirectionalLight(0x67e8f9, 0.95);
    cyanFill.position.set(-6.0, 2.8, -5.5);
    scene.add(cyanFill);

    const warmRim = new THREE.DirectionalLight(0xffdca8, 0.85);
    warmRim.position.set(-4.5, 4.5, 6.2);
    scene.add(warmRim);

    const underBounce = new THREE.DirectionalLight(0x2ec4b6, 0.55);
    underBounce.position.set(1.5, -4.5, 3.0);
    scene.add(underBounce);

    // Subtle procedural PMREM studio reflections
    let envRT = null;
    if (typeof THREE.PMREMGenerator === 'function') {
      const studio = new THREE.Scene();
      studio.background = new THREE.Color(0x16293b);
      for (const [x, y, z, w, h, color, intensity] of [
        [5, 8, 5, 8, 4, 0xffffff, 3.8],
        [-6, 4, -4, 6, 4, 0x7dd3fc, 2.5],
        [0, -4, 4, 7, 3, 0x2ec4b6, 1.6],
      ]) {
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(color).multiplyScalar(intensity),
            side: THREE.DoubleSide,
          })
        );
        panel.position.set(x, y, z);
        panel.lookAt(0, 0, 0);
        studio.add(panel);
      }
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(studio, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    }

    const tex = createProceduralTextures();

    // Ground plane & subtle horizon grid
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({
        color: 0x0b1824,
        roughness: 0.92,
        metalness: 0.08,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -3.4;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(64, 32, 0x1e4e68, 0x132b3d);
    grid.position.y = -3.38;
    scene.add(grid);

    // Root containers
    const guidewayGroup = new THREE.Group();
    scene.add(guidewayGroup);

    const vehicleRoot = new THREE.Group();
    scene.add(vehicleRoot);

    const moduleGroups = {};
    const clickableMeshes = [];
    const outerShellEntries = [];
    const allTaggedMaterials = [];

    function registerModule(id) {
      const g = new THREE.Group();
      g.userData.moduleId = id;
      if (id === 'guideway') {
        guidewayGroup.add(g);
      } else {
        vehicleRoot.add(g);
      }
      moduleGroups[id] = g;
      return g;
    }

    function tagMesh(mesh, moduleId, { isOuterShell = false } = {}) {
      mesh.userData.moduleId = moduleId;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      clickableMeshes.push(mesh);

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!mat || mat.userData._maglevTracked) return;
        mat.userData._maglevTracked = true;
        mat.userData.baseEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000);
        mat.userData.baseEmissiveIntensity = mat.emissiveIntensity ?? 1;
        mat.userData.baseOpacity = mat.opacity ?? 1;
        mat.userData.baseTransparent = Boolean(mat.transparent);
        mat.userData.baseDepthWrite = mat.depthWrite !== false;
        allTaggedMaterials.push({ mat, moduleId });
      });

      if (isOuterShell) {
        mats.forEach((mat) => outerShellEntries.push({ mesh, mat }));
      }
      return mesh;
    }

    const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
    function addBox(parent, moduleId, x, y, z, w, h, d, mat, opts) {
      const m = new THREE.Mesh(cubeGeo, mat);
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      parent.add(m);
      return tagMesh(m, moduleId, opts);
    }

    // Shared materials
    const concreteMat = new THREE.MeshStandardMaterial({
      map: tex.concrete,
      color: 0x8ea2b2,
      roughness: 0.88,
      metalness: 0.08,
    });
    const darkConcreteMat = new THREE.MeshStandardMaterial({
      map: tex.concrete,
      color: 0x4b5c6b,
      roughness: 0.9,
      metalness: 0.1,
    });
    const statorMat = new THREE.MeshStandardMaterial({
      map: tex.statorLamination,
      roughness: 0.45,
      metalness: 0.72,
    });
    const guidanceRailMat = new THREE.MeshStandardMaterial({
      map: tex.brushedMetal,
      color: 0xb6c6d4,
      roughness: 0.32,
      metalness: 0.85,
    });
    const bogieMetalMat = new THREE.MeshStandardMaterial({
      color: 0x264354,
      roughness: 0.36,
      metalness: 0.68,
    });
    const skidMat = new THREE.MeshStandardMaterial({
      color: 0x1b2630,
      roughness: 0.65,
      metalness: 0.35,
    });
    const skidTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.2,
    });
    const copperCoilMat = new THREE.MeshStandardMaterial({
      map: tex.copperCoil,
      color: 0xe38849,
      roughness: 0.34,
      metalness: 0.78,
      emissive: new THREE.Color(0x0d9488),
      emissiveIntensity: 0.12,
    });
    const coreIronMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.8,
    });
    const guidanceCoilMat = new THREE.MeshStandardMaterial({
      map: tex.copperCoil,
      color: 0xf5a642,
      roughness: 0.36,
      metalness: 0.74,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.1,
    });
    const brakeShoeMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.48,
      metalness: 0.68,
    });
    const inverterMat = new THREE.MeshStandardMaterial({
      color: 0x14534a,
      roughness: 0.38,
      metalness: 0.62,
    });
    const hvCableMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.4,
      metalness: 0.15,
    });
    const sensorPodMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.32,
      metalness: 0.5,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.35,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x1e252d,
      roughness: 0.78,
      metalness: 0.08,
    });
    const brassFlangeMat = new THREE.MeshStandardMaterial({
      color: 0xd4a348,
      roughness: 0.32,
      metalness: 0.85,
    });
    const subfloorMat = new THREE.MeshStandardMaterial({
      map: tex.brushedMetal,
      color: 0xcbd5e1,
      roughness: 0.38,
      metalness: 0.72,
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 1. GUIDEWAY (Elevated T-Beam, Stator Packs, Traveling Wave, Piers)
    // ─────────────────────────────────────────────────────────────────────────
    const gGuideway = registerModule('guideway');
    const BEAM_LEN = 36;
    // T-Beam upper deck (top y = 0.36, bottom y = 0.04)
    addBox(gGuideway, 'guideway', 0, 0.20, 0, BEAM_LEN, 0.32, 2.20, concreteMat);
    // T-Beam vertical stem (y = -0.85 .. 0.04)
    addBox(gGuideway, 'guideway', 0, -0.405, 0, BEAM_LEN, 0.89, 0.90, darkConcreteMat);
    // Top center maintenance walkway & alignment strip
    addBox(gGuideway, 'guideway', 0, 0.365, 0, BEAM_LEN, 0.012, 0.38, darkConcreteMat);

    // Side lateral guidance steel rails on both outer flanks
    for (const side of [-1, 1]) {
      addBox(gGuideway, 'guideway', 0, 0.20, side * 1.13, BEAM_LEN, 0.18, 0.06, guidanceRailMat);
      // Underside laminated stator packs
      addBox(gGuideway, 'guideway', 0, -0.01, side * 0.84, BEAM_LEN, 0.10, 0.36, statorMat);
    }

    // Traveling 3-phase magnetic wave tiles along stator underside
    const STATOR_COUNT = 44;
    const STATOR_SPACING = 0.78;
    const statorTiles = [];
    const tileGeo = new THREE.BoxGeometry(0.46, 0.028, 0.28);
    for (let i = 0; i < STATOR_COUNT; i += 1) {
      const tx = -((STATOR_COUNT - 1) * STATOR_SPACING) / 2 + i * STATOR_SPACING;
      for (const side of [-1, 1]) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x164e63,
          emissive: new THREE.Color(0x2ec4b6),
          emissiveIntensity: 0.4,
          roughness: 0.35,
          metalness: 0.4,
        });
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(tx, -0.068, side * 0.84);
        gGuideway.add(tile);
        tagMesh(tile, 'guideway');
        statorTiles.push({ mesh: tile, mat, index: i, baseX: tx });
      }
    }

    // Scrolling concrete viaduct piers & trackside speed marker pylons
    const PIER_COUNT = 6;
    const PIER_SPAN = 6.0;
    const scrollingPiers = [];
    const scrollingPylons = [];
    for (let i = 0; i < PIER_COUNT; i += 1) {
      const px = -15 + i * PIER_SPAN;
      const pier = new THREE.Group();
      pier.position.set(px, 0, 0);
      addBox(pier, 'guideway', 0, -2.12, 0, 0.95, 2.55, 1.05, darkConcreteMat);
      addBox(pier, 'guideway', 0, -0.92, 0, 1.25, 0.28, 1.55, concreteMat);
      addBox(pier, 'guideway', 0, -3.28, 0, 1.5, 0.24, 1.65, darkConcreteMat);
      gGuideway.add(pier);
      scrollingPiers.push({ group: pier, baseX: px });

      for (const side of [-1, 1]) {
        const pylon = new THREE.Group();
        pylon.position.set(px + 2.5, -1.65, side * 2.45);
        addBox(pylon, 'guideway', 0, 0, 0, 0.12, 3.5, 0.12, darkConcreteMat);
        addBox(
          pylon,
          'guideway',
          0,
          1.45,
          0,
          0.16,
          0.35,
          0.16,
          new THREE.MeshStandardMaterial({
            color: 0x0a7884,
            emissive: new THREE.Color(0x2ec4b6),
            emissiveIntensity: 0.45,
          })
        );
        gGuideway.add(pylon);
        scrollingPylons.push({ group: pylon, baseX: px + 2.5 });
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. WRAP-AROUND LEVITATION BOGIE (C-Arm Chassis + Emergency Skids)
    // ─────────────────────────────────────────────────────────────────────────
    const gBogie = registerModule('bogie');
    const BOGIE_XS = [-1.65, 1.65];

    for (const bx of BOGIE_XS) {
      // Upper transverse bridge spanning above T-beam
      addBox(gBogie, 'bogie', bx, 0.54, 0, 1.42, 0.14, 2.94, bogieMetalMat);
      // Center bolster saddle
      addBox(gBogie, 'bogie', bx, 0.62, 0, 0.92, 0.12, 1.72, bogieMetalMat);

      for (const side of [-1, 1]) {
        // Vertical outer C-arm legs outside T-beam
        addBox(gBogie, 'bogie', bx, 0.12, side * 1.39, 1.38, 0.88, 0.16, bogieMetalMat);
        // Lower inward-hooked C-arm shelf underneath T-beam wings
        addBox(gBogie, 'bogie', bx, -0.32, side * 1.03, 1.36, 0.14, 0.86, bogieMetalMat);
        // Gusset ribs on C-arm corners
        addBox(gBogie, 'bogie', bx - 0.55, 0.44, side * 1.24, 0.12, 0.18, 0.22, bogieMetalMat);
        addBox(gBogie, 'bogie', bx + 0.55, 0.44, side * 1.24, 0.12, 0.18, 0.22, bogieMetalMat);

        // Emergency graphite landing skids (bottom face at y = 0.360 when hoverLift = 0)
        addBox(gBogie, 'bogie', bx, 0.395, side * 0.58, 1.05, 0.07, 0.22, skidMat);
        addBox(gBogie, 'bogie', bx, 0.435, side * 0.58, 0.88, 0.025, 0.23, skidTrimMat);
      }
    }
    // Longitudinal tie-beams linking front and rear bogies
    for (const side of [-1, 1]) {
      addBox(gBogie, 'bogie', 0, 0.49, side * 1.38, 4.65, 0.12, 0.12, bogieMetalMat);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. EMS SUPPORT ELECTROMAGNETS (Upward-facing Lift Coils)
    // ─────────────────────────────────────────────────────────────────────────
    const gLev = registerModule('levitation');
    const liftCoilMats = [];
    for (const bx of BOGIE_XS) {
      for (const subX of [-0.36, 0.36]) {
        for (const side of [-1, 1]) {
          // Laminated U-core base
          addBox(gLev, 'levitation', bx + subX, -0.235, side * 0.84, 0.56, 0.07, 0.34, coreIronMat);
          // Copper winding block facing upward toward stator packs
          const mat = copperCoilMat.clone();
          liftCoilMats.push(mat);
          addBox(gLev, 'levitation', bx + subX, -0.195, side * 0.84, 0.48, 0.07, 0.28, mat);
        }
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. LATERAL GUIDANCE MAGNETS & EDDY-CURRENT BRAKES
    // ─────────────────────────────────────────────────────────────────────────
    const gGuid = registerModule('guidance');
    const guidanceCoilMats = [];
    for (const bx of BOGIE_XS) {
      for (const side of [-1, 1]) {
        // Lateral guidance electromagnet poles facing T-beam outer rail (z = ±1.13)
        for (const subX of [-0.36, 0.36]) {
          addBox(gGuid, 'guidance', bx + subX, 0.20, side * 1.29, 0.46, 0.18, 0.05, coreIronMat);
          const gMat = guidanceCoilMat.clone();
          guidanceCoilMats.push(gMat);
          addBox(gGuid, 'guidance', bx + subX, 0.20, side * 1.24, 0.38, 0.14, 0.06, gMat);
        }
        // Center bronze eddy-current brake shoe
        addBox(gGuid, 'guidance', bx, 0.20, side * 1.25, 0.24, 0.16, 0.07, brakeShoeMat);
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 5. LINEAR SYNCHRONOUS MOTOR (LSM) & UNDERFLOOR INVERTER BAY
    // ─────────────────────────────────────────────────────────────────────────
    const gProp = registerModule('propulsion');
    // Central underfloor power inverter & chopper bays between bogies
    for (const side of [-1, 1]) {
      addBox(gProp, 'propulsion', 0, 0.67, side * 0.62, 1.38, 0.26, 0.56, inverterMat);
      // Cooling heatsink fins
      for (let fx = -0.55; fx <= 0.55; fx += 0.14) {
        addBox(gProp, 'propulsion', fx, 0.67, side * 0.92, 0.04, 0.22, 0.06, guidanceRailMat);
      }
      // High-voltage orange bus conduits running fore and aft
      addBox(gProp, 'propulsion', 0, 0.61, side * 0.98, 4.1, 0.05, 0.05, hvCableMat);
      // Linear-generator inductive power pickup coils mounted ahead of rear bogie
      addBox(gProp, 'propulsion', -0.95, -0.18, side * 0.84, 0.36, 0.06, 0.24, hvCableMat);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 6. AIR-GAP SENSORS & ACTIVE PID FEEDBACK CONTROLLER
    // ─────────────────────────────────────────────────────────────────────────
    const gSensors = registerModule('sensors');
    const sensorLedMats = [];
    for (const bx of [-2.22, 2.22]) {
      for (const side of [-1, 1]) {
        const pod = addBox(gSensors, 'sensors', bx, -0.185, side * 0.84, 0.14, 0.065, 0.16, sensorPodMat);
        // Armored teal telemetry conduit up to subfloor
        addBox(gSensors, 'sensors', bx, 0.12, side * 1.48, 0.04, 0.65, 0.04, sensorPodMat);
        // LED status indicator on pod
        const ledMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x2ec4b6),
          emissiveIntensity: 1.4,
        });
        sensorLedMats.push(ledMat);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), ledMat);
        led.position.set(bx, -0.185, side * 0.94);
        gSensors.add(led);
        tagMesh(led, 'sensors');
        void pod;
      }
    }
    // Dual-redundant PID flight-control rack in nose bay
    addBox(gSensors, 'sensors', 2.68, 0.82, 0, 0.56, 0.24, 0.88, coreIronMat);
    for (let i = -2; i <= 2; i += 1) {
      const statusMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: new THREE.Color(0x22d3ee),
        emissiveIntensity: 1.3,
      });
      sensorLedMats.push(statusMat);
      addBox(gSensors, 'sensors', 2.97, 0.84, i * 0.14, 0.02, 0.08, 0.06, statusMat);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 7. PNEUMATIC AIR-SPRINGS & CABIN SUBFLOOR
    // ─────────────────────────────────────────────────────────────────────────
    const gSusp = registerModule('suspension');
    const airSprings = [];
    const springGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.22, 18);
    const flangeGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.04, 18);

    for (const bx of BOGIE_XS) {
      for (const subX of [-0.42, 0.42]) {
        for (const side of [-1, 1]) {
          const sx = bx + subX;
          const sz = side * 0.78;
          const bellow = new THREE.Mesh(springGeo, rubberMat);
          bellow.position.set(sx, 0.74, sz);
          gSusp.add(bellow);
          tagMesh(bellow, 'suspension');
          airSprings.push(bellow);

          const topFlange = new THREE.Mesh(flangeGeo, brassFlangeMat);
          topFlange.position.set(sx, 0.85, sz);
          gSusp.add(topFlange);
          tagMesh(topFlange, 'suspension');

          const botFlange = new THREE.Mesh(flangeGeo, brassFlangeMat);
          botFlange.position.set(sx, 0.63, sz);
          gSusp.add(botFlange);
          tagMesh(botFlange, 'suspension');
        }
      }
      // Angled hydraulic yaw/lateral damper
      const damper = addBox(gSusp, 'suspension', bx, 0.74, 0, 0.08, 0.08, 1.35, brassFlangeMat);
      damper.rotation.x = 0.08;
    }
    // Honeycomb aluminum cabin subfloor deck
    addBox(gSusp, 'suspension', -0.15, 0.92, 0, 6.25, 0.09, 2.52, subfloorMat);

    // ─────────────────────────────────────────────────────────────────────────
    // 8. AERODYNAMIC COMPOSITE SHELL & PASSENGER CABIN INTERIOR
    // ─────────────────────────────────────────────────────────────────────────
    const gBody = registerModule('body');

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0xecf4f9,
      roughness: 0.2,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    });
    const tealStripeMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a7884,
      roughness: 0.25,
      metalness: 0.25,
      clearcoat: 0.8,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.3,
      metalness: 0.55,
      emissive: new THREE.Color(0xb45309),
      emissiveIntensity: 0.12,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b2538,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      opacity: 0.86,
      transparent: true,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xe0f2fe),
      emissiveIntensity: 2.2,
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xff5a5f,
      emissive: new THREE.Color(0xff5a5f),
      emissiveIntensity: 1.6,
    });

    const shellGeom = createStreamlinedBodyGeometry();
    const shellMesh = new THREE.Mesh(shellGeom, shellMat);
    gBody.add(shellMesh);
    tagMesh(shellMesh, 'body', { isOuterShell: true });

    // Side teal livery stripes, gold accent trims & flush panoramic windows
    for (const side of [-1, 1]) {
      addBox(gBody, 'body', -0.45, 1.32, side * 1.27, 4.95, 0.22, 0.04, tealStripeMat, {
        isOuterShell: true,
      });
      addBox(gBody, 'body', -0.45, 1.18, side * 1.28, 4.95, 0.055, 0.04, goldTrimMat, {
        isOuterShell: true,
      });
      // Panoramic side window strip (6 bays)
      for (let wx = -2.45; wx <= 1.55; wx += 0.78) {
        addBox(gBody, 'body', wx, 1.66, side * 1.21, 0.62, 0.34, 0.05, glassMat, {
          isOuterShell: true,
        });
      }
    }

    // Wraparound cockpit windshield & nose LED light bar
    const windshield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 1.08, 0.56, 20, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      glassMat
    );
    windshield.position.set(2.38, 1.62, 0);
    windshield.rotation.z = -0.58;
    windshield.rotation.y = Math.PI / 2;
    gBody.add(windshield);
    tagMesh(windshield, 'body', { isOuterShell: true });

    // Headlight & taillight strips
    for (const side of [-1, 1]) {
      addBox(gBody, 'body', 3.56, 1.14, side * 0.46, 0.24, 0.08, 0.28, headlightMat, {
        isOuterShell: true,
      });
      addBox(gBody, 'body', -3.96, 1.24, side * 0.55, 0.14, 0.1, 0.32, taillightMat, {
        isOuterShell: true,
      });
    }

    // Opaque interior cabin (visible in X-Ray Cutaway!)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.7 });
    const seatFrameMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });

    addBox(gBody, 'body', -0.35, 1.02, 0, 5.4, 0.04, 2.1, floorMat);
    // Center aisle runner
    addBox(gBody, 'body', -0.35, 1.045, 0, 5.2, 0.015, 0.46, goldTrimMat);

    // 6 rows of 2+2 passenger seats
    for (let sx = -2.45; sx <= 1.45; sx += 0.78) {
      for (const side of [-1, 1]) {
        for (const lane of [0.46, 0.82]) {
          addBox(gBody, 'body', sx, 1.18, side * lane, 0.34, 0.14, 0.3, seatMat);
          addBox(gBody, 'body', sx - 0.12, 1.42, side * lane, 0.09, 0.46, 0.28, seatMat);
          addBox(gBody, 'body', sx - 0.15, 1.66, side * lane, 0.06, 0.1, 0.22, seatFrameMat);
        }
      }
    }
    // Cockpit console & pilot seat
    addBox(gBody, 'body', 2.45, 1.26, 0, 0.42, 0.36, 1.15, floorMat);
    addBox(gBody, 'body', 2.52, 1.46, 0, 0.18, 0.16, 0.84, sensorPodMat);
    addBox(gBody, 'body', 2.02, 1.26, 0, 0.34, 0.38, 0.38, seatMat);

    // ─────────────────────────────────────────────────────────────────────────
    // MAGNETIC FIELD & AERODYNAMIC FLOW VISUALS
    // ─────────────────────────────────────────────────────────────────────────
    const fieldGroup = new THREE.Group();
    vehicleRoot.add(fieldGroup);

    const liftFluxMeshes = [];
    const guidanceFluxMeshes = [];
    const thrustArrows = [];
    const sensorBeams = [];
    const aeroStreams = [];

    const liftFluxGeo = new THREE.CylinderGeometry(0.032, 0.068, 0.14, 10);
    for (const bx of BOGIE_XS) {
      for (const subX of [-0.36, 0.36]) {
        for (const side of [-1, 1]) {
          const fluxMat = new THREE.MeshBasicMaterial({
            color: 0x2ec4b6,
            transparent: true,
            opacity: 0.78,
          });
          const flux = new THREE.Mesh(liftFluxGeo, fluxMat);
          flux.position.set(bx + subX, -0.14, side * 0.84);
          fieldGroup.add(flux);
          liftFluxMeshes.push({ mesh: flux, mat: fluxMat, phase: subX + side });
        }
      }

      // Lateral guidance flux bars
      for (const side of [-1, 1]) {
        const gFluxMat = new THREE.MeshBasicMaterial({
          color: 0xffd166,
          transparent: true,
          opacity: 0.75,
        });
        const gFlux = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.11), gFluxMat);
        gFlux.position.set(bx, 0.20, side * 1.18);
        fieldGroup.add(gFlux);
        guidanceFluxMeshes.push({ mesh: gFlux, mat: gFluxMat, side });
      }
    }

    // Air-gap laser sensor beams
    const beamGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8);
    for (const bx of [-2.22, 2.22]) {
      for (const side of [-1, 1]) {
        const bMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
        });
        const beam = new THREE.Mesh(beamGeo, bMat);
        beam.position.set(bx, -0.12, side * 0.84);
        fieldGroup.add(beam);
        sensorBeams.push(beam);
      }
    }

    // Forward linear motor thrust chevrons along the guideway gap
    const arrowGeo = new THREE.ConeGeometry(0.09, 0.28, 8);
    arrowGeo.rotateZ(-Math.PI / 2); // point +X
    for (let i = 0; i < 6; i += 1) {
      for (const side of [-1, 1]) {
        const aMat = new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.82,
        });
        const arrow = new THREE.Mesh(arrowGeo, aMat);
        arrow.position.set(-2.2 + i * 0.9, -0.12, side * 1.05);
        fieldGroup.add(arrow);
        thrustArrows.push({ mesh: arrow, mat: aMat, baseX: -2.2 + i * 0.9, index: i });
      }
    }

    // Aerodynamic slipstream ribbons arching over the nose at speed
    for (const [zOff, yPeak] of [
      [0, 2.48],
      [-0.78, 2.22],
      [0.78, 2.22],
    ]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(4.35, 1.06, zOff * 0.35),
        new THREE.Vector3(3.15, 1.75, zOff * 0.72),
        new THREE.Vector3(1.1, yPeak, zOff),
        new THREE.Vector3(-2.6, yPeak - 0.08, zOff),
      ]);
      const streamMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.24,
      });
      const stream = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.02, 6, false), streamMat);
      fieldGroup.add(stream);
      aeroStreams.push({ mesh: stream, mat: streamMat });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // EXPLODED VIEW DASHED LEADER LINES
    // ─────────────────────────────────────────────────────────────────────────
    const leaderPositions = new Float32Array(MAGLEV_MODULES.length * 6);
    const leaderGeo = new THREE.BufferGeometry();
    leaderGeo.setAttribute('position', new THREE.BufferAttribute(leaderPositions, 3));
    const leaderMat = new THREE.LineDashedMaterial({
      color: 0x5eead4,
      dashSize: 0.18,
      gapSize: 0.1,
      transparent: true,
      opacity: 0.75,
    });
    const leaderLines = new THREE.LineSegments(leaderGeo, leaderMat);
    leaderLines.visible = false;
    scene.add(leaderLines);

    // ─────────────────────────────────────────────────────────────────────────
    // LIVE SIMULATION & INTERACTION STATE
    // ─────────────────────────────────────────────────────────────────────────
    const state = {
      explode: 0,
      targetExplode: 0,
      xray: false,
      fieldsVisible: true,
      selectedId: null,
      hoverId: null,
      hiddenIds: new Set(),
      speedKmh: 300,
      levitating: true,
      targetGapCm: 10,
      currentPct: 74,
      stability: 92,
      playing: !REDUCED_MOTION,
      phase: 0,
      worldScroll: 0,
      hoverLift: 0.13,
      cameraGoal: null,
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = null;
    let disposed = false;

    const cancelCameraTransition = () => {
      state.cameraGoal = null;
    };
    controls.addEventListener('start', cancelCameraTransition);

    function applyXray() {
      outerShellEntries.forEach(({ mat }) => {
        if (state.xray) {
          mat.transparent = true;
          mat.opacity = 0.2;
          mat.depthWrite = false;
        } else {
          mat.transparent = mat.userData.baseTransparent;
          mat.opacity = mat.userData.baseOpacity;
          mat.depthWrite = mat.userData.baseDepthWrite;
        }
        mat.needsUpdate = true;
      });
    }

    function applyHighlights() {
      const activeId = state.selectedId || state.hoverId;
      allTaggedMaterials.forEach(({ mat, moduleId }) => {
        if (!mat.emissive) return;
        if (moduleId === state.selectedId) {
          mat.emissive.setHex(0x2ec4b6);
          mat.emissiveIntensity = Math.max(mat.userData.baseEmissiveIntensity, 0.45);
        } else if (moduleId === state.hoverId && moduleId !== activeId) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = Math.max(mat.userData.baseEmissiveIntensity, 0.24);
        } else if (moduleId === state.hoverId) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = Math.max(mat.userData.baseEmissiveIntensity, 0.28);
        } else {
          mat.emissive.copy(mat.userData.baseEmissive);
          mat.emissiveIntensity = mat.userData.baseEmissiveIntensity;
        }
      });
    }

    function applyVisibility() {
      for (const mod of MAGLEV_MODULES) {
        const g = moduleGroups[mod.id];
        if (g) g.visible = !state.hiddenIds.has(mod.id);
      }
    }

    function updateExplodeTransforms() {
      const k = state.explode;
      const showLeaders = k > 0.04;
      leaderLines.visible = showLeaders;
      const posArr = leaderGeo.attributes.position.array;

      MAGLEV_MODULES.forEach((mod, idx) => {
        const g = moduleGroups[mod.id];
        if (!g) return;
        const [ex, ey, ez] = mod.explode;
        g.position.set(ex * k, ey * k, ez * k);

        const baseOffset = mod.id === 'guideway' ? 0 : vehicleRoot.position.y;
        const baseIdx = idx * 6;
        posArr[baseIdx] = 0;
        posArr[baseIdx + 1] = baseOffset;
        posArr[baseIdx + 2] = 0;
        posArr[baseIdx + 3] = ex * k;
        posArr[baseIdx + 4] = baseOffset + ey * k;
        posArr[baseIdx + 5] = ez * k;
      });

      if (showLeaders) {
        leaderGeo.attributes.position.needsUpdate = true;
        leaderLines.computeLineDistances();
      }
    }

    function pickModule(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      for (const hit of hits) {
        const modId = hit.object.userData.moduleId;
        if (modId && !state.hiddenIds.has(modId)) return modId;
      }
      return null;
    }

    function onPointerDown(e) {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    }

    function onPointerMove(e) {
      const hitId = pickModule(e.clientX, e.clientY);
      if (hitId !== state.hoverId) {
        state.hoverId = hitId;
        canvas.style.cursor = hitId ? 'pointer' : 'grab';
        applyHighlights();
      }
    }

    function onPointerUp(e) {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 6) return;
      const hitId = pickModule(e.clientX, e.clientY);
      if (hitId && typeof callbacks.onSelectModule === 'function') {
        callbacks.onSelectModule(hitId);
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    let lastTime = performance.now();
    function tick(now = performance.now()) {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Smoothly interpolate exploded state
      state.explode += (state.targetExplode - state.explode) * Math.min(1, dt * 8);

      // Smoothly interpolate hover lift height
      const gapRatio = state.levitating ? Math.max(0.3, Math.min(1.8, state.targetGapCm / 10)) : 0;
      const stabilityAmp = state.levitating ? Math.max(0.002, (100 - state.stability) * 0.00055) : 0;
      if (state.playing) {
        state.phase += dt * (2.5 + state.speedKmh / 140);
        if (state.levitating && state.speedKmh > 0) {
          state.worldScroll += dt * (state.speedKmh / 24);
        }
      }
      const targetHover = state.levitating
        ? 0.12 * gapRatio + Math.sin(state.phase * 2.2) * stabilityAmp
        : 0;
      state.hoverLift += (targetHover - state.hoverLift) * Math.min(1, dt * 7);
      vehicleRoot.position.y = state.hoverLift;

      // Gentle pneumatic air-spring compression counter-motion
      const springScale = 1 + (targetHover - state.hoverLift) * 1.1;
      for (const s of airSprings) {
        s.scale.y = Math.max(0.75, Math.min(1.25, springScale));
      }

      // Scroll viaduct piers & trackside pylons seamlessly toward -X
      const totalSpan = PIER_COUNT * PIER_SPAN;
      for (const p of scrollingPiers) {
        let x = ((p.baseX - state.worldScroll + totalSpan * 0.5) % totalSpan);
        if (x < 0) x += totalSpan;
        p.group.position.x = x - totalSpan * 0.5;
      }
      for (const p of scrollingPylons) {
        let x = ((p.baseX - state.worldScroll + totalSpan * 0.5) % totalSpan);
        if (x < 0) x += totalSpan;
        p.group.position.x = x - totalSpan * 0.5;
      }

      // 3-phase traveling magnetic wave along underside stator packs
      const waveFreq = state.levitating ? 0.4 + state.speedKmh / 90 : 0;
      const wavePhase = state.phase * waveFreq;
      for (const tile of statorTiles) {
        if (!state.levitating) {
          tile.mat.emissiveIntensity = 0.05;
          tile.mat.emissive.setHex(0x1e293b);
          continue;
        }
        const phaseSlot = tile.index * 0.9 - wavePhase * 2.4;
        const pulse = 0.5 + 0.5 * Math.sin(phaseSlot);
        const phaseColor = tile.index % 3;
        if (phaseColor === 0) tile.mat.emissive.setHex(0x2ec4b6);
        else if (phaseColor === 1) tile.mat.emissive.setHex(0x38bdf8);
        else tile.mat.emissive.setHex(0xffd166);
        tile.mat.emissiveIntensity = 0.18 + pulse * (state.speedKmh > 10 ? 0.95 : 0.42);
      }

      // Update magnetic field & force visual overlays
      fieldGroup.visible = state.fieldsVisible && state.explode < 0.85;
      if (fieldGroup.visible) {
        const levStrength = state.levitating ? Math.max(0.25, state.currentPct / 100) : 0;
        for (const item of liftFluxMeshes) {
          item.mesh.visible = state.levitating;
          if (state.levitating) {
            const p = 0.5 + 0.5 * Math.sin(state.phase * 3 + item.phase);
            item.mat.opacity = 0.35 + p * 0.55 * levStrength;
            item.mesh.scale.y = 0.75 + levStrength * 0.45;
          }
        }
        for (const item of guidanceFluxMeshes) {
          item.mesh.visible = state.levitating;
          if (state.levitating) {
            item.mat.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.cos(state.phase * 2.4));
          }
        }
        for (const beam of sensorBeams) {
          beam.visible = state.levitating;
        }
        for (const arrow of thrustArrows) {
          const moving = state.levitating && state.speedKmh > 8;
          arrow.mesh.visible = moving;
          if (moving) {
            const slide = ((state.phase * (1 + state.speedKmh / 140) + arrow.index * 0.45) % 2.4);
            arrow.mesh.position.x = -2.2 + ((arrow.index * 0.9 + slide) % 5.0);
            arrow.mat.opacity = 0.45 + 0.45 * Math.sin(state.phase * 3 + arrow.index);
          }
        }
        for (const stream of aeroStreams) {
          const fast = state.levitating && state.speedKmh >= 60;
          stream.mesh.visible = fast;
          if (fast) {
            stream.mat.opacity = Math.min(0.48, ((state.speedKmh - 60) / 370) * 0.42);
          }
        }
      }

      // Live PID controller LED pulse
      sensorLedMats.forEach((m, i) => {
        if (!state.levitating) {
          m.emissive.setHex(0x64748b);
          m.emissiveIntensity = 0.35;
        } else if (state.stability < 65) {
          m.emissive.setHex(0xf59e0b);
          m.emissiveIntensity = 0.8 + 0.7 * Math.sin(state.phase * 8 + i);
        } else {
          m.emissive.setHex(0x2ec4b6);
          m.emissiveIntensity = 1.0 + 0.4 * Math.sin(state.phase * 4 + i);
        }
      });

      // Camera transition smoothing
      if (state.cameraGoal) {
        const lerpAlpha = Math.min(1, dt * 6);
        camera.position.lerp(state.cameraGoal.pos, lerpAlpha);
        controls.target.lerp(state.cameraGoal.target, lerpAlpha);
        if (
          camera.position.distanceTo(state.cameraGoal.pos) < 0.03 &&
          controls.target.distanceTo(state.cameraGoal.target) < 0.03
        ) {
          state.cameraGoal = null;
        }
      }

      updateExplodeTransforms();
      controls.update();
      syncSize();
      renderer.render(scene, camera);

      if (window.SimKit && typeof window.SimKit.frame === 'function') {
        window.SimKit.frame(canvas, tick);
      } else {
        requestAnimationFrame(tick);
      }
    }

    if (window.SimKit && typeof window.SimKit.frame === 'function') {
      window.SimKit.frame(canvas, tick);
    } else {
      requestAnimationFrame(tick);
    }

    return {
      setExplode(pct) {
        state.targetExplode = Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
      },
      setXray(on) {
        state.xray = Boolean(on);
        applyXray();
      },
      setFieldsVisible(on) {
        state.fieldsVisible = Boolean(on);
      },
      setSelected(id) {
        state.selectedId = id || null;
        applyHighlights();
      },
      setHiddenModules(ids) {
        state.hiddenIds = new Set(ids || []);
        applyVisibility();
      },
      setDriveState({ speedKmh, levitating, targetGapCm, currentPct, stability } = {}) {
        if (speedKmh !== undefined) state.speedKmh = Number(speedKmh);
        if (levitating !== undefined) state.levitating = Boolean(levitating);
        if (targetGapCm !== undefined) state.targetGapCm = Number(targetGapCm);
        if (currentPct !== undefined) state.currentPct = Number(currentPct);
        if (stability !== undefined) state.stability = Number(stability);
      },
      setPlaying(on) {
        state.playing = Boolean(on);
      },
      setCameraPreset(presetKey) {
        const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.threeQuarter;
        state.cameraGoal = {
          pos: new THREE.Vector3(...preset.pos),
          target: new THREE.Vector3(...preset.target),
        };
      },
      focusModule(id) {
        const mod = MAGLEV_MODULES.find((m) => m.id === id);
        if (!mod) return;
        const preset = CAMERA_PRESETS[mod.cameraPreset] || CAMERA_PRESETS.threeQuarter;
        const [ex, ey, ez] = mod.explode;
        const offset = new THREE.Vector3(ex * state.explode, ey * state.explode, ez * state.explode);
        state.cameraGoal = {
          pos: new THREE.Vector3(...preset.pos).addScaledVector(offset, 0.45),
          target: new THREE.Vector3(...preset.target).add(offset),
        };
      },
      dispose() {
        disposed = true;
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        controls.removeEventListener('start', cancelCameraTransition);
        controls.dispose();
        if (envRT) envRT.dispose();
        dispose();
      },
    };
  } catch (err) {
    console.warn('Maglev 3D fallback active:', err);
    return null;
  }
}
