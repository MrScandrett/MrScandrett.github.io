import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  EAR_MODULES,
  CAMERA_PRESETS,
  COCHLEA_TURNS,
  computeRelayState,
} from './human-ear-data.mjs';

/**
 * Create a smooth sliced (cutaway) tube along a 3D curve with variable radius.
 * `thetaStart` and `thetaLength` allow leaving an anatomical viewing window open.
 */
function createVariableTubeGeometry(
  curve,
  tubularSegments,
  radiusFn,
  radialSegments = 18,
  thetaStart = 0,
  thetaLength = Math.PI * 2,
) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusFn(u);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = thetaStart + v * thetaLength;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;

      positions.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
      normals.push(nx, ny, nz);
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Sample a point along the 2.5-turn (900 deg) logarithmic-style cochlear helicospiral.
 * u = 0 is the stiff wide base (8 kHz) beside the oval/round windows;
 * u = 1 is the flexible narrow apex (200 Hz).
 */
function sampleCochleaPoint(u) {
  const angle = u * COCHLEA_TURNS * Math.PI * 2;
  const radius = 0.52 * Math.pow(1 - u * 0.72, 1.05);
  const baseX = 0.74;
  const apexX = 1.62;
  const x = baseX + u * (apexX - baseX);
  const y = -0.02 + Math.sin(angle) * radius;
  const z = 0.02 + Math.cos(angle) * radius;
  return {
    pos: new THREE.Vector3(x, y, z),
    radialOut: new THREE.Vector3(0.18, Math.sin(angle), Math.cos(angle)).normalize(),
    radius,
    angle,
  };
}

/**
 * Create the interactive 3D Human Ear anatomical workbench inside `canvas`.
 * Returns null if WebGL is unavailable so the host lesson can fall back to 2D SVG.
 */
export function createEar3D(canvas, callbacks = {}) {
  if (!canvas) return null;

  try {
    const { renderer, scene, camera, syncSize, dispose } = createScene(canvas, {
      THREE,
      fov: 38,
      near: 0.1,
      far: 60,
      clearColor: 0xeef4f7,
      maxDpr: 2,
      antialias: true,
    });

    camera.position.set(...CAMERA_PRESETS.overview.pos);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.update();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Studio lighting & procedural PMREM environment for moist tissue, bone, and fluid
    const hemiLight = new THREE.HemisphereLight(0xf6faff, 0x4b3f39, 0.98);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.6);
    keyLight.position.set(4.2, 6.8, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    Object.assign(keyLight.shadow.camera, {
      left: -4.2,
      right: 4.2,
      top: 3.2,
      bottom: -3.2,
      near: 0.5,
      far: 20,
    });
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc7e6ff, 1.15);
    fillLight.position.set(-4.8, 3.2, -3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffead2, 0.95);
    rimLight.position.set(0.5, -2.5, 4.8);
    scene.add(rimLight);

    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x52606d);
    for (const [x, y, z, w, h, intensity] of [
      [4, 7, 4, 6, 4, 4.2],
      [-5, 5, -3, 5, 4, 2.8],
      [0, 3, 6, 5, 2.5, 2.4],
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
    const envTex = pmrem.fromScene(studio, 0.04);
    scene.environment = envTex.texture;
    scene.environmentIntensity = 0.68;
    pmrem.dispose();
    studio.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });

    // Subtle anatomical atlas pedestal below the specimen (y = -1.65)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xdce6ec,
      roughness: 0.92,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6.8, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.66;
    floor.receiveShadow = true;
    scene.add(floor);

    const padRingMat = new THREE.MeshStandardMaterial({
      color: 0x8ea4b2,
      roughness: 0.65,
      metalness: 0.18,
    });
    const padRing = new THREE.Mesh(new THREE.RingGeometry(2.85, 2.93, 64), padRingMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = -1.652;
    scene.add(padRing);

    const grid = new THREE.GridHelper(10.5, 26, 0x94a3b8, 0xcbd5e1);
    grid.position.y = -1.65;
    scene.add(grid);

    function makeMat(opts) {
      return new THREE.MeshPhysicalMaterial(opts);
    }

    const earRoot = new THREE.Group();
    scene.add(earRoot);

    const moduleEntries = new Map();
    const xrayShellMaterials = [];

    // Animated anatomical handles
    const airWaveRings = [];
    const boneWaveRings = [];
    let tympanicGroup = null;
    let blockageGroup = null;
    let malleusIncusPivot = null;
    let stapesGroup = null;
    let roundWindowMesh = null;
    let basilarGeo = null;
    let basilarMeta = null;
    let cochlearPeakRing = null;
    const hairCellTufts = [];
    const nervePulses = [];

    function registerModule(modDef, buildFn) {
      const anchor = new THREE.Group();
      const subGroup = new THREE.Group();
      anchor.add(subGroup);
      earRoot.add(anchor);

      buildFn(subGroup);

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
            c.userData.noSelectGlow = Boolean(m.userData?.noSelectGlow);
            if (m.userData?.xrayShell) xrayShellMaterials.push(c);
            return c;
          });
          obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
          meshRecords.push({ mesh: obj, materials: cloned });
        }
      });

      const explodeVec = new THREE.Vector3(...modDef.explode);
      let leaderLine = null;
      if (explodeVec.lengthSq() > 0.001) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          explodeVec.clone(),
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
        earRoot.add(leaderLine);
      }

      moduleEntries.set(modDef.id, {
        def: modDef,
        anchor,
        group: subGroup,
        explodeVec,
        meshRecords,
        leaderLine,
        visibleFlag: true,
      });
    }

    function addPart(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      parent.add(m);
      return m;
    }

    // Shared anatomical materials
    const matSkinOuter = makeMat({
      color: 0xe3ad91,
      roughness: 0.56,
      metalness: 0.02,
      clearcoat: 0.14,
      clearcoatRoughness: 0.55,
    });
    const matSkinInner = makeMat({
      color: 0xd48e79,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.28,
      side: THREE.DoubleSide,
    });
    const matMucosa = makeMat({
      color: 0xc97476,
      roughness: 0.36,
      metalness: 0.03,
      clearcoat: 0.48,
      side: THREE.DoubleSide,
    });
    const matBoneCortical = makeMat({
      color: 0xe9dec8,
      roughness: 0.52,
      metalness: 0.04,
      clearcoat: 0.12,
    });
    const matBoneSpongy = makeMat({
      color: 0xc7ad8c,
      roughness: 0.72,
      metalness: 0.03,
    });
    const matBoneXrayCap = makeMat({
      color: 0xe6dac3,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    matBoneXrayCap.userData.xrayShell = true;

    const matOssicle = makeMat({
      color: 0xfbf6ea,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.35,
    });
    const matLabyrinthOuter = makeMat({
      color: 0xdbeafe,
      roughness: 0.18,
      metalness: 0.04,
      transparent: true,
      opacity: 0.44,
      clearcoat: 0.7,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const matEndolymph = makeMat({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      transparent: true,
      opacity: 0.78,
    });

    // -----------------------------------------------------------------------
    // 1. OUTER EAR: AURICLE (PINNA) & S-CURVED EXTERNAL AUDITORY CANAL
    // -----------------------------------------------------------------------
    const canalCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.38, -0.02, 0.02),
      new THREE.Vector3(-1.88, 0.06, -0.03),
      new THREE.Vector3(-1.35, 0.07, 0.02),
      new THREE.Vector3(-0.88, 0.04, 0.0),
    ]);

    registerModule(EAR_MODULES[0], (g) => {
      // Sculpted outer helix rim wrapping around ear & down into lobule
      const helixCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.45, 0.24, 0.18),
        new THREE.Vector3(-2.62, 0.66, 0.06),
        new THREE.Vector3(-2.82, 0.74, -0.18),
        new THREE.Vector3(-2.96, 0.32, -0.36),
        new THREE.Vector3(-2.92, -0.24, -0.34),
        new THREE.Vector3(-2.76, -0.66, -0.14),
        new THREE.Vector3(-2.54, -0.72, 0.04),
        new THREE.Vector3(-2.44, -0.44, 0.08),
      ]);
      addPart(
        g,
        createVariableTubeGeometry(helixCurve, 48, (u) => {
          return 0.082 - 0.02 * Math.sin(u * Math.PI) + 0.045 * Math.exp(-(((u - 0.82) / 0.11) ** 2));
        }),
        matSkinOuter,
      );

      // Inner antihelix ridge & superior crus
      const antihelixCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.62, 0.44, -0.04),
        new THREE.Vector3(-2.76, 0.16, -0.18),
        new THREE.Vector3(-2.74, -0.22, -0.18),
        new THREE.Vector3(-2.56, -0.38, -0.04),
      ]);
      addPart(g, new THREE.TubeGeometry(antihelixCurve, 28, 0.068, 12, false), matSkinOuter);

      const supCrusCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.66, 0.26, -0.1),
        new THREE.Vector3(-2.52, 0.48, 0.02),
      ]);
      addPart(g, new THREE.TubeGeometry(supCrusCurve, 14, 0.052, 10, false), matSkinOuter);

      // Loft a continuous skin surface from the open meatus to the irregular rim.
      const outline = new THREE.CatmullRomCurve3([
        ...helixCurve.points, new THREE.Vector3(-2.39, -0.14, 0.27),
      ], true);
      const shellVertices = [];
      const shellFaces = [];
      const around = 72;
      const bands = 14;
      for (let i = 0; i < around; i++) {
        const rim = outline.getPointAt(i / around);
        const angle = Math.atan2(rim.y + 0.02, rim.z - 0.02);
        const mouth = new THREE.Vector3(-2.38, -0.02 + 0.18 * Math.sin(angle), 0.02 + 0.15 * Math.cos(angle));
        for (let j = 0; j <= bands; j++) {
          const t = j / bands;
          const skin = mouth.clone().lerp(rim, t);
          skin.x += 0.085 * Math.sin(Math.PI * t);
          shellVertices.push(skin.x, skin.y, skin.z);
          if (j === bands) continue;
          const a = i * (bands + 1) + j;
          const b = ((i + 1) % around) * (bands + 1) + j;
          shellFaces.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const shell = new THREE.BufferGeometry();
      shell.setAttribute('position', new THREE.Float32BufferAttribute(shellVertices, 3));
      shell.setIndex(shellFaces);
      shell.computeVertexNormals();
      addPart(g, shell, matSkinInner);

      const lobule = addPart(g, new THREE.SphereGeometry(1, 24, 18), matSkinOuter, [-2.62, -0.65, -0.04]);
      lobule.scale.set(0.17, 0.20, 0.14);
      const antitragus = addPart(g, new THREE.SphereGeometry(1, 18, 14), matSkinOuter, [-2.54, -0.33, -0.04]);
      antitragus.scale.set(0.095, 0.12, 0.085);

      // Tragus (anterior cartilaginous flap) & antitragus
      const tragus = addPart(
        g,
        new THREE.SphereGeometry(0.11, 16, 12),
        matSkinOuter,
        [-2.36, -0.06, 0.22],
      );
      tragus.scale.set(0.65, 1.25, 0.7);

      // Cutaway External Auditory Canal (open toward +Z camera)
      const canalOuter = createVariableTubeGeometry(
        canalCurve,
        36,
        (u) => 0.24 - 0.03 * Math.sin(u * Math.PI),
        18,
        Math.PI * 0.35,
        Math.PI * 1.22,
      );
      addPart(g, canalOuter, matSkinOuter);

      const canalLining = createVariableTubeGeometry(
        canalCurve,
        36,
        (u) => 0.205 - 0.025 * Math.sin(u * Math.PI),
        18,
        Math.PI * 0.35,
        Math.PI * 1.22,
      );
      addPart(g, canalLining, matSkinInner);

      // Air-conduction traveling wavefront rings
      for (let i = 0; i < 6; i++) {
        const ringMat = makeMat({
          color: 0x2dd4bf,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.75,
          transparent: true,
          opacity: 0.78,
          roughness: 0.2,
        });
        ringMat.userData.noSelectGlow = true;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 10, 26), ringMat);
        ring.rotation.y = Math.PI / 2;
        g.add(ring);
        airWaveRings.push({ mesh: ring, offset: i / 6 });
      }
    });

    // -----------------------------------------------------------------------
    // 2. TEMPORAL BONE & MASTOID AIR CELLS
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[1], (g) => {
      // Posterior petrous bone wall behind middle & inner ear (z = -0.58)
      const petrousShape = new THREE.Shape();
      petrousShape.moveTo(-2.15, -0.95);
      petrousShape.lineTo(2.15, -0.78);
      petrousShape.quadraticCurveTo(2.38, -0.1, 2.08, 0.65);
      petrousShape.lineTo(0.85, 1.18);
      petrousShape.lineTo(-1.1, 1.15);
      petrousShape.quadraticCurveTo(-2.12, 0.95, -2.15, 0.32);
      petrousShape.closePath();

      const petrousGeo = new THREE.ExtrudeGeometry(petrousShape, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.06,
        bevelSegments: 3,
      });
      addPart(g, petrousGeo, matBoneCortical, [0, 0, -0.92]);

      // Superior tegmen tympani roof & squamous temporal plate
      const roof = addPart(
        g,
        new THREE.BoxGeometry(3.45, 0.24, 0.98),
        matBoneCortical,
        [-0.22, 1.04, -0.35],
        [0, 0, -0.05],
      );
      roof.scale.set(1, 1, 1);

      // Inferior petrous floor framing Eustachian exit
      addPart(
        g,
        new THREE.BoxGeometry(2.9, 0.24, 0.85),
        matBoneCortical,
        [0.45, -0.92, -0.38],
        [0, 0, 0.08],
      );

      // Spongy mastoid air cells (inferior-lateral honeycombed region)
      const mastoidMass = addPart(
        g,
        new THREE.SphereGeometry(0.56, 20, 16),
        matBoneSpongy,
        [-1.32, -0.56, -0.46],
      );
      mastoidMass.scale.set(1.25, 0.85, 0.68);

      for (const [cx, cy, cz, cr] of [
        [-1.62, -0.48, -0.18, 0.08],
        [-1.38, -0.62, -0.14, 0.095],
        [-1.15, -0.54, -0.16, 0.075],
        [-1.52, -0.74, -0.22, 0.07],
        [-1.24, -0.78, -0.2, 0.082],
      ]) {
        addPart(g, new THREE.SphereGeometry(cr, 12, 10), matBoneCortical, [cx, cy, cz]);
      }

      // X-Ray toggleable anterior cutaway cortical bone collar around labyrinth
      const collarCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.85, 0.45, 0.24),
        new THREE.Vector3(-0.9, 0.88, 0.34),
        new THREE.Vector3(0.65, 1.02, 0.34),
        new THREE.Vector3(1.88, 0.56, 0.24),
        new THREE.Vector3(1.92, -0.48, 0.22),
        new THREE.Vector3(0.65, -0.78, 0.28),
      ]);
      addPart(g, new THREE.TubeGeometry(collarCurve, 44, 0.14, 14, false), matBoneXrayCap);

      // Translucent anterior bone window cover (only prominent when X-ray is off/on)
      const anteriorShell = addPart(
        g,
        new THREE.BoxGeometry(3.2, 1.48, 0.08),
        matBoneXrayCap,
        [0.18, 0.08, 0.44],
      );
      anteriorShell.material.opacity = 0.08;
      anteriorShell.material.transparent = true;
      anteriorShell.material.depthWrite = false;
      anteriorShell.visible = false; // Kept clean so cutaway is crisp; collar responds to X-Ray

      // Bone-conduction vibration wavefronts propagating along temporal bone -> cochlea
      const bonePath = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.65, 0.72, -0.35),
        new THREE.Vector3(-0.75, 0.88, -0.28),
        new THREE.Vector3(0.18, 0.72, -0.22),
        new THREE.Vector3(0.88, 0.36, -0.08),
        new THREE.Vector3(1.22, 0.06, 0.04),
      ]);
      for (let i = 0; i < 6; i++) {
        const bMat = makeMat({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.85,
          roughness: 0.2,
        });
        bMat.userData.noSelectGlow = true;
        const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 24), bMat);
        g.add(bRing);
        boneWaveRings.push({ mesh: bRing, curve: bonePath, offset: i / 6 });
      }
    });

    // -----------------------------------------------------------------------
    // 3. TYMPANIC MEMBRANE (EARDRUM) + CONDUCTIVE EFFUSION INDICATOR
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[2], (g) => {
      tympanicGroup = new THREE.Group();
      tympanicGroup.position.set(-0.85, 0.04, 0.0);
      tympanicGroup.rotation.set(0.08, -0.78, 0.22);
      g.add(tympanicGroup);

      // Conical Lathe profile dipping medially to the umbo
      const drumDepth = t => 0.075 * (1 - t ** 1.35);
      const conePts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const r = t * 0.31;
        const y = drumDepth(t); // Cone apex points medially (+local Y -> rotated into +X)
        conePts.push(new THREE.Vector2(r, y));
      }
      const membraneGeo = new THREE.LatheGeometry(conePts, 36);
      membraneGeo.rotateZ(-Math.PI / 2);

      const matMembrane = makeMat({
        color: 0xd9eef5,
        roughness: 0.24,
        metalness: 0.05,
        transparent: true,
        opacity: 0.76,
        clearcoat: 0.65,
        side: THREE.DoubleSide,
      });
      addPart(tympanicGroup, membraneGeo, matMembrane);

      // Fibrocartilaginous annulus ring around perimeter
      const matAnnulus = makeMat({
        color: 0xe6b8a2,
        roughness: 0.45,
        clearcoat: 0.25,
      });
      addPart(
        tympanicGroup,
        new THREE.TorusGeometry(0.315, 0.026, 12, 36),
        matAnnulus,
        [0, 0, 0],
        [0, Math.PI / 2, 0],
      );

      // Draw the two fiber directions directly on the lateral face of the drum.
      // Stop short of the umbo so the handle attachment stays legible.
      const matFiber = makeMat({
        color: 0xe8ded4, roughness: 0.6, transparent: true, opacity: 0.48,
      });
      for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI / 12;
        const points = Array.from({ length: 8 }, (_, j) => {
          const t = 0.12 + 0.85 * j / 7;
          return new THREE.Vector3(drumDepth(t) - 0.002,
            0.31 * t * Math.sin(angle), 0.31 * t * Math.cos(angle));
        });
        addPart(tympanicGroup, new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(points), 8, 0.0016, 5, false), matFiber);
      }
      for (const t of [0.66, 0.77, 0.87, 0.95]) {
        addPart(tympanicGroup, new THREE.TorusGeometry(0.31 * t, 0.0015, 5, 64),
          matFiber, [drumDepth(t) - 0.002, 0, 0], [0, Math.PI / 2, 0]);
      }
      tympanicGroup.scale.set(1, 1.08, 0.96);

      // Middle-ear conductive blockage / effusion pocket (toggled by state.blockage)
      blockageGroup = new THREE.Group();
      blockageGroup.visible = false;
      g.add(blockageGroup);

      const matEffusion = makeMat({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        transparent: true,
        opacity: 0.48,
      });
      const effusionPocket = addPart(
        blockageGroup,
        new THREE.SphereGeometry(0.34, 24, 18),
        matEffusion,
        [-0.46, -0.14, 0.02],
      );
      effusionPocket.scale.set(1.25, 0.72, 0.75);

      const canalBlock = addPart(
        blockageGroup,
        new THREE.SphereGeometry(0.19, 18, 14),
        matEffusion,
        [-1.08, 0.04, 0.01],
      );
      canalBlock.scale.set(0.65, 0.95, 0.85);
    });

    // -----------------------------------------------------------------------
    // 4. AUDITORY OSSICLES: MALLEUS -> INCUS -> STAPES
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[3], (g) => {
      malleusIncusPivot = new THREE.Group();
      malleusIncusPivot.position.set(-0.56, 0.36, 0.0); // Anatomical rotational axis
      g.add(malleusIncusPivot);

      // MALLEUS (relative to pivot at [-0.56, 0.36, 0])
      // Manubrium (handle) descending to umbo at (-0.82, 0.03, 0) -> local (-0.26, -0.33, 0)
      const manubriumCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.25, -0.32, 0.0),
        new THREE.Vector3(-0.18, -0.17, 0.01),
        new THREE.Vector3(-0.08, -0.05, 0.01),
        new THREE.Vector3(-0.04, 0.06, 0.0),
      ]);
      addPart(malleusIncusPivot, createVariableTubeGeometry(manubriumCurve, 24, u => 0.013 + 0.022 * u, 14), matOssicle);
      // Lateral process touching superior eardrum
      addPart(malleusIncusPivot, new THREE.ConeGeometry(0.028, 0.08, 10), matOssicle, [-0.17, -0.12, 0.02], [0, 0, 0.9]);
      // Malleus head inside epitympanic recess
      const malleusHead = addPart(
        malleusIncusPivot,
        new THREE.SphereGeometry(0.085, 18, 16),
        matOssicle,
        [-0.03, 0.1, 0.0],
      );
      malleusHead.scale.set(1.0, 1.25, 0.95);

      // INCUS (saddle joint against malleus head)
      const incusBody = addPart(
        malleusIncusPivot,
        new THREE.SphereGeometry(0.082, 18, 16),
        matOssicle,
        [0.09, 0.08, -0.01],
      );
      incusBody.scale.set(1.15, 1.15, 0.95);
      // Short crus pointing posteriorly
      addPart(
        malleusIncusPivot,
        new THREE.ConeGeometry(0.035, 0.19, 10),
        matOssicle,
        [0.14, 0.08, -0.1],
        [-Math.PI / 2, 0, -0.3],
      );
      // Long crus descending medially to lenticular process -> local (0.28, -0.28, 0.0)
      const longCrusCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, 0.04, 0.0),
        new THREE.Vector3(0.2, -0.12, 0.01),
        new THREE.Vector3(0.24, -0.27, 0.01),
        new THREE.Vector3(0.29, -0.28, 0.0),
      ]);
      addPart(malleusIncusPivot, createVariableTubeGeometry(longCrusCurve, 24, u => 0.017 + 0.035 * (1 - u) ** 2, 14), matOssicle);
      addPart(malleusIncusPivot, new THREE.SphereGeometry(0.034, 12, 10), matOssicle, [0.3, -0.28, 0.0]);

      // STAPES (stirrup driving oval window at x = 0.08, y = 0.08, z = 0)
      stapesGroup = new THREE.Group();
      stapesGroup.position.set(-0.26, 0.08, 0.0);
      g.add(stapesGroup);

      // Stapes head & neck
      addPart(stapesGroup, new THREE.CylinderGeometry(0.032, 0.024, 0.06, 12), matOssicle, [0.03, 0, 0], [0, 0, Math.PI / 2]);
      // Anterior & posterior crura forming true stirrup arch
      const antCrus = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.05, 0, 0),
        new THREE.Vector3(0.18, 0.02, 0.09),
        new THREE.Vector3(0.32, 0, 0.075),
      ]);
      const postCrus = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.05, 0, 0),
        new THREE.Vector3(0.18, -0.02, -0.09),
        new THREE.Vector3(0.32, 0, -0.075),
      ]);
      addPart(stapesGroup, new THREE.TubeGeometry(antCrus, 14, 0.015, 8, false), matOssicle);
      addPart(stapesGroup, new THREE.TubeGeometry(postCrus, 14, 0.015, 8, false), matOssicle);

      // Oval stapes footplate seated on the oval window
      const footplate = addPart(
        stapesGroup,
        new THREE.CylinderGeometry(0.095, 0.095, 0.024, 18),
        matOssicle,
        [0.33, 0, 0],
        [0, 0, Math.PI / 2],
      );
      footplate.scale.set(0.75, 1, 1.15);
    });

    // -----------------------------------------------------------------------
    // 5. TYMPANIC CAVITY, ROUND WINDOW & EUSTACHIAN TUBE
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[4], (g) => {
      // Mucosal middle-ear chamber posterior cutaway shell (open cleanly toward +Z camera)
      const cavityShell = new THREE.SphereGeometry(0.54, 24, 18, Math.PI * 1.05, Math.PI * 0.9, 0.22, Math.PI * 0.72);
      const cavity = addPart(g, cavityShell, matMucosa, [-0.42, 0.04, -0.14], [0, 0, 0]);
      cavity.scale.set(1.02, 1.1, 0.62);

      // Descending cutaway Eustachian (auditory) tube toward nasopharynx
      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.32, -0.44, 0.02),
        new THREE.Vector3(0.05, -0.78, 0.14),
        new THREE.Vector3(0.45, -1.16, 0.36),
        new THREE.Vector3(0.78, -1.42, 0.52),
      ]);
      addPart(
        g,
        createVariableTubeGeometry(tubeCurve, 28, (u) => 0.11 + u * 0.055, 14, Math.PI * 0.3, Math.PI * 1.25),
        matMucosa,
      );

      // Oval window rim frame (landmark where stapes footplate seats)
      const ovalRim = addPart(
        g,
        new THREE.TorusGeometry(0.11, 0.018, 10, 24),
        matBoneCortical,
        [0.11, 0.08, 0.0],
        [0, Math.PI / 2, 0],
      );
      ovalRim.scale.set(1.15, 0.78, 1);

      // Round window membrane (below oval window — bulges outward in anti-phase!)
      const rwRim = addPart(
        g,
        new THREE.TorusGeometry(0.095, 0.018, 10, 24),
        matBoneCortical,
        [0.14, -0.22, 0.05],
        [0, Math.PI / 2, 0],
      );
      rwRim.scale.set(1, 1, 1);

      const matRoundWin = makeMat({
        color: 0x5eead4,
        emissive: 0x0d9488,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      roundWindowMesh = addPart(
        g,
        new THREE.SphereGeometry(0.088, 18, 14),
        matRoundWin,
        [0.13, -0.22, 0.05],
      );
      roundWindowMesh.scale.set(0.35, 1, 1);
    });

    // -----------------------------------------------------------------------
    // 6. VESTIBULE & THREE ORTHOGONAL SEMICIRCULAR CANALS
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[5], (g) => {
      // Central vestibule (utricle & saccule housing)
      const vestOuter = addPart(g, new THREE.SphereGeometry(0.32, 24, 18), matLabyrinthOuter, [0.38, 0.14, -0.05]);
      vestOuter.scale.set(1.0, 1.22, 0.9);
      const vestInner = addPart(g, new THREE.SphereGeometry(0.21, 20, 14), matEndolymph, [0.38, 0.14, -0.05]);
      vestInner.scale.set(0.95, 1.15, 0.85);

      const canals = [
        // Anterior (superior) semicircular canal
        {
          pts: [
            [0.34, 0.36, 0.04],
            [0.24, 0.88, 0.12],
            [0.52, 1.06, -0.08],
            [0.72, 0.72, -0.22],
            [0.54, 0.32, -0.14],
          ],
          ampullaAt: 0.09,
        },
        // Posterior semicircular canal
        {
          pts: [
            [0.44, 0.32, -0.18],
            [0.64, 0.72, -0.48],
            [0.54, 0.45, -0.78],
            [0.32, 0.02, -0.66],
            [0.32, -0.02, -0.24],
          ],
          ampullaAt: 0.90,
        },
        // Lateral (horizontal) semicircular canal
        {
          pts: [
            [0.24, 0.18, 0.14],
            [-0.08, 0.24, 0.22],
            [-0.14, 0.22, -0.24],
            [0.14, 0.18, -0.44],
            [0.38, 0.16, -0.24],
          ],
          ampullaAt: 0.09,
        },
      ];

      for (const canal of canals) {
        const curve = new THREE.CatmullRomCurve3(canal.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
        // Widen the duct itself at its vestibular end to form the ampulla.
        const swelling = u => Math.exp(-((u - canal.ampullaAt) ** 2) / 0.004);
        addPart(g, createVariableTubeGeometry(curve, 56,
          u => 0.058 + 0.047 * swelling(u), 16), matLabyrinthOuter);
        addPart(g, createVariableTubeGeometry(curve, 56,
          u => 0.025 + 0.026 * swelling(u), 12), matEndolymph);
      }
    });

    // -----------------------------------------------------------------------
    // 7. SPIRAL COCHLEA, BASILAR MEMBRANE & ORGAN OF CORTI (2.5 TURNS)
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[6], (g) => {
      const spiralSamples = 140;
      const centerPts = [];
      const outerNormals = [];

      for (let i = 0; i <= spiralSamples; i++) {
        const u = i / spiralSamples;
        const s = sampleCochleaPoint(u);
        centerPts.push(s.pos);
        outerNormals.push(s.radialOut);
      }

      const cochleaCurve = new THREE.CatmullRomCurve3(centerPts);

      // Cutaway translucent bony cochlear duct (open on outer/anterior face to reveal basilar membrane)
      const outerShellGeo = createVariableTubeGeometry(
        cochleaCurve,
        140,
        (u) => 0.165 * (1 - 0.54 * u),
        14,
        Math.PI * 0.4,
        Math.PI * 1.25,
      );
      addPart(g, outerShellGeo, matLabyrinthOuter);

      // Central bony modiolus core cone inside the spiral
      const modiolus = addPart(
        g,
        new THREE.ConeGeometry(0.24, 0.96, 20),
        matBoneCortical,
        [1.16, 0.02, 0.02],
        [0, 0, -Math.PI / 2],
      );
      modiolus.material = matBoneCortical;

      // Dynamic animated Basilar Membrane ribbon mesh along the 2.5 turns
      const segs = 120;
      const bmPos = new Float32Array((segs + 1) * 2 * 3);
      const bmCol = new Float32Array((segs + 1) * 2 * 3);
      const bmIndices = [];
      const bmSamples = [];

      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const s = sampleCochleaPoint(u);
        const tangent = cochleaCurve.getTangentAt(u);
        const sideVec = new THREE.Vector3().crossVectors(tangent, s.radialOut).normalize();
        const halfW = 0.048 + 0.042 * (1 - u * 0.45);
        bmSamples.push({ u, pos: s.pos, radialOut: s.radialOut, sideVec, halfW });
        if (i < segs) {
          const a = i * 2;
          const b = a + 1;
          const c = (i + 1) * 2;
          const d = c + 1;
          bmIndices.push(a, c, b);
          bmIndices.push(b, c, d);
        }
      }

      basilarGeo = new THREE.BufferGeometry();
      basilarGeo.setAttribute('position', new THREE.BufferAttribute(bmPos, 3));
      basilarGeo.setAttribute('color', new THREE.BufferAttribute(bmCol, 3));
      basilarGeo.setIndex(bmIndices);
      basilarMeta = { segs, samples: bmSamples };

      const matBasilar = new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
      });
      matBasilar.userData.noSelectGlow = true;
      const bmMesh = new THREE.Mesh(basilarGeo, matBasilar);
      g.add(bmMesh);

      // Organ of Corti sensory hair-cell stereocilia tufts along the spiral
      const hairCount = 28;
      for (let i = 0; i < hairCount; i++) {
        const u = (i + 0.5) / hairCount;
        const s = sampleCochleaPoint(u);
        const tuftMat = makeMat({
          color: 0xbae6fd,
          emissive: 0x0284c7,
          emissiveIntensity: 0.25,
          roughness: 0.3,
        });
        tuftMat.userData.noSelectGlow = true;
        const tuft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.075, 8), tuftMat);
        tuft.position.copy(s.pos);
        tuft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.radialOut);
        g.add(tuft);
        hairCellTufts.push({
          mesh: tuft,
          u,
          basePos: s.pos.clone(),
          normal: s.radialOut.clone(),
        });
      }

      // Luminous tonotopic peak indicator ring riding along the cochlea
      const peakMat = makeMat({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      });
      peakMat.userData.noSelectGlow = true;
      cochlearPeakRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 12, 24), peakMat);
      g.add(cochlearPeakRing);
    });

    // -----------------------------------------------------------------------
    // 8. VESTIBULOCOCHLEAR NERVE (CRANIAL NERVE VIII)
    // -----------------------------------------------------------------------
    registerModule(EAR_MODULES[7], (g) => {
      const matNerve = makeMat({
        color: 0xe9d5ff,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.14,
        roughness: 0.38,
        clearcoat: 0.2,
      });

      const branchCurves = [
        // Cochlear trunk from base & modiolus
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.18, -0.02, 0.02),
          new THREE.Vector3(1.75, 0.06, -0.06),
          new THREE.Vector3(2.35, 0.14, -0.14),
          new THREE.Vector3(2.98, 0.18, -0.22),
        ]),
        // Apical cochlear bundle
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.56, 0.14, 0.05),
          new THREE.Vector3(1.96, 0.16, -0.04),
          new THREE.Vector3(2.45, 0.18, -0.14),
          new THREE.Vector3(2.98, 0.18, -0.22),
        ]),
        // Vestibular nerve branch from vestibule & semicircular canals
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.55, 0.28, -0.14),
          new THREE.Vector3(1.22, 0.42, -0.26),
          new THREE.Vector3(1.95, 0.34, -0.24),
          new THREE.Vector3(2.98, 0.22, -0.22),
        ]),
      ];

      branchCurves.forEach((curve, idx) => {
        const radius = idx === 0 ? 0.095 : 0.068;
        addPart(g, new THREE.TubeGeometry(curve, 28, radius, 12, false), matNerve);
      });

      // Cut brainstem end cap of CN VIII
      addPart(
        g,
        new THREE.CylinderGeometry(0.145, 0.135, 0.18, 18),
        matNerve,
        [2.98, 0.19, -0.22],
        [0, 0, Math.PI / 2],
      );

      // Action potential pulses gliding toward the brainstem
      for (let i = 0; i < 10; i++) {
        const pMat = makeMat({
          color: 0xfef08a,
          emissive: 0xfacc15,
          emissiveIntensity: 1.4,
          roughness: 0.15,
        });
        pMat.userData.noSelectGlow = true;
        const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), pMat);
        g.add(pulse);
        nervePulses.push({
          mesh: pulse,
          curve: branchCurves[i % 2],
          offset: i / 10,
        });
      }
    });

    // -----------------------------------------------------------------------
    // RUNTIME STATE & INTERACTION
    // -----------------------------------------------------------------------
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let targetExplode = 0;
    let currentExplode = 0;
    let isXray = false;
    let selectedModuleId = 'cochlea';
    let isRunning = !reducedMotion;
    let relayState = computeRelayState({ mode: 'air', freqHz: 1000, loudnessDb: 60, blockage: false });
    let simPhase = 0.6;
    let camAnim = null;

    controls.addEventListener('start', () => {
      camAnim = null;
    });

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
              mat.opacity = 0.2;
              mat.depthWrite = false;
            } else {
              mat.opacity = mat.userData.baseOpacity;
              mat.depthWrite = !mat.userData.baseTransparent;
            }

            if (mat.emissive && !mat.userData.noSelectGlow) {
              if (isSelected) {
                mat.emissive.setHex(0x0284c7);
                mat.emissiveIntensity = isXrayTarget ? 0.12 : 0.24;
              } else {
                mat.emissive.copy(mat.userData.baseEmissive);
                mat.emissiveIntensity = mat.userData.baseEmissiveIntensity;
              }
            }
          }
        }
      }
    }

    function updateAcoustics(dt) {
      const freqNorm = Math.log(relayState.freqHz / 200) / Math.log(40);
      const omega = 5.2 + freqNorm * 9.5;
      if (isRunning) {
        simPhase += omega * dt;
      }

      // 1. Air-conduction wavefront rings down external auditory canal
      const showAir = relayState.outerAmp > 0.02;
      for (const ring of airWaveRings) {
        ring.mesh.visible = showAir;
        if (!showAir) continue;
        const u = ((simPhase * 0.12 + ring.offset) % 1 + 1) % 1;
        const pt = canalCurve.getPointAt(u);
        const tan = canalCurve.getTangentAt(u);
        ring.mesh.position.copy(pt);
        ring.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
        const s = 0.72 + relayState.outerAmp * 0.35;
        ring.mesh.scale.setScalar(s);
        ring.mesh.material.opacity = Math.sin(u * Math.PI) * (0.25 + relayState.outerAmp * 0.7);
      }

      // 2. Bone-conduction wavefront rings through temporal bone -> cochlea
      const showBone = relayState.boneAmp > 0.02;
      for (const bRing of boneWaveRings) {
        bRing.mesh.visible = showBone;
        if (!showBone) continue;
        const u = ((simPhase * 0.14 + bRing.offset) % 1 + 1) % 1;
        const pt = bRing.curve.getPointAt(u);
        const tan = bRing.curve.getTangentAt(u);
        bRing.mesh.position.copy(pt);
        bRing.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
        bRing.mesh.material.opacity = Math.sin(u * Math.PI) * (0.3 + relayState.boneAmp * 0.65);
      }

      // 3. Eardrum & conductive blockage pocket
      const drumDisp = Math.sin(simPhase) * 0.055 * relayState.eardrumAmp;
      if (tympanicGroup) {
        tympanicGroup.position.x = -0.85 + drumDisp;
      }
      if (blockageGroup) {
        blockageGroup.visible = Boolean(relayState.blockage);
      }

      // 4. Coupled Ossicle lever + Stapes piston + anti-phase Round Window
      const ossicleAmp = relayState.eardrumAmp * relayState.ossicleGain;
      const leverRot = Math.sin(simPhase - 0.25) * 0.14 * ossicleAmp;
      if (malleusIncusPivot) {
        malleusIncusPivot.rotation.z = -leverRot;
      }
      const stapesPush = Math.sin(simPhase - 0.35) * 0.048 * ossicleAmp;
      if (stapesGroup) {
        stapesGroup.position.x = -0.26 + stapesPush;
      }
      if (roundWindowMesh) {
        const rwDisp = -Math.sin(simPhase - 0.35) * 0.036 * relayState.cochleaAmp;
        roundWindowMesh.position.x = 0.13 + rwDisp;
        roundWindowMesh.scale.set(0.35 + Math.abs(rwDisp) * 8, 1, 1);
      }

      // 5. Basilar membrane traveling wave along 2.5 turns
      if (basilarGeo && basilarMeta) {
        const posAttr = basilarGeo.getAttribute('position');
        const colAttr = basilarGeo.getAttribute('color');
        const { segs, samples } = basilarMeta;

        for (let i = 0; i <= segs; i++) {
          const smp = samples[i];
          const dist = smp.u - relayState.place;
          const env = Math.exp(-(dist * dist) / 0.018);
          const wave = Math.sin(smp.u * 28 - simPhase) * (0.012 + 0.068 * relayState.cochleaAmp) * env;

          const p1x = smp.pos.x - smp.sideVec.x * smp.halfW + smp.radialOut.x * wave;
          const p1y = smp.pos.y - smp.sideVec.y * smp.halfW + smp.radialOut.y * wave;
          const p1z = smp.pos.z - smp.sideVec.z * smp.halfW + smp.radialOut.z * wave;

          const p2x = smp.pos.x + smp.sideVec.x * smp.halfW + smp.radialOut.x * wave;
          const p2y = smp.pos.y + smp.sideVec.y * smp.halfW + smp.radialOut.y * wave;
          const p2z = smp.pos.z + smp.sideVec.z * smp.halfW + smp.radialOut.z * wave;

          const vIdx = i * 2;
          posAttr.setXYZ(vIdx, p1x, p1y, p1z);
          posAttr.setXYZ(vIdx + 1, p2x, p2y, p2z);

          const hot = env * relayState.cochleaAmp;
          const r = 0.14 + hot * 0.86;
          const g = 0.72 + hot * 0.22;
          const b = 0.94 - hot * 0.62;
          colAttr.setXYZ(vIdx, r, g, b);
          colAttr.setXYZ(vIdx + 1, r, g, b);
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }

      // 6. Stereocilia hair-cell tufts deflecting at tonotopic peak
      for (const tuft of hairCellTufts) {
        const dist = tuft.u - relayState.place;
        const env = Math.exp(-(dist * dist) / 0.02);
        const bend = Math.sin(tuft.u * 28 - simPhase) * 0.45 * relayState.cochleaAmp * env;
        tuft.mesh.rotation.z += (bend - tuft.mesh.rotation.z) * 0.25;
        const active = env > 0.4 && relayState.cochleaAmp > 0.15;
        tuft.mesh.material.color.setHex(active ? 0xfde047 : 0xbae6fd);
        tuft.mesh.material.emissive.setHex(active ? 0xf59e0b : 0x0284c7);
        tuft.mesh.material.emissiveIntensity = active ? 0.9 : 0.2;
      }

      // 7. Tonotopic peak indicator ring along the spiral
      if (cochlearPeakRing) {
        const peakSample = sampleCochleaPoint(relayState.place);
        const nextSample = sampleCochleaPoint(Math.min(1, relayState.place + 0.01));
        const prevSample = sampleCochleaPoint(Math.max(0, relayState.place - 0.01));
        const tan = nextSample.pos.clone().sub(prevSample.pos).normalize();
        cochlearPeakRing.position.copy(peakSample.pos);
        cochlearPeakRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
        const s = 1 - 0.45 * relayState.place;
        cochlearPeakRing.scale.setScalar(s);
        cochlearPeakRing.material.emissiveIntensity = 0.4 + relayState.cochleaAmp * 1.15;
      }

      // 8. Auditory nerve action-potential impulses
      const activeCount = Math.max(1, Math.round(relayState.cochleaAmp * nervePulses.length));
      const pulseSpeed = 0.18 + relayState.cochleaAmp * 0.55;
      nervePulses.forEach((p, idx) => {
        const show = relayState.cochleaAmp > 0.05 && idx < activeCount;
        p.mesh.visible = show;
        if (!show) return;
        const u = ((simPhase * 0.08 * pulseSpeed + p.offset) % 1 + 1) % 1;
        p.mesh.position.copy(p.curve.getPointAt(u));
      });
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

      const lerpAlpha = reducedMotion ? 1 : 1 - Math.exp(-8 * dt);
      currentExplode += (targetExplode - currentExplode) * lerpAlpha;

      for (const entry of moduleEntries.values()) {
        const show = entry.visibleFlag;
        entry.anchor.visible = show;
        entry.anchor.position.set(
          entry.explodeVec.x * currentExplode,
          entry.explodeVec.y * currentExplode,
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

      updateAcoustics(dt);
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
    function setRelayState(nextState) {
      if (nextState) relayState = nextState;
    }

    function setExplode(percent) {
      targetExplode = Math.max(0, Math.min(1, Number(percent) / 100));
    }

    function setXray(enabled) {
      isXray = Boolean(enabled);
      refreshHighlights();
    }

    function setModuleVisible(id, visible) {
      const entry = moduleEntries.get(id);
      if (entry) entry.visibleFlag = Boolean(visible);
    }

    function setSelectedModule(id) {
      selectedModuleId = id || null;
      refreshHighlights();
    }

    function setRunning(running) {
      isRunning = Boolean(running);
    }

    function setCameraPreset(presetId) {
      const preset = CAMERA_PRESETS[presetId] || CAMERA_PRESETS.overview;
      camAnim = {
        t: 0,
        fromPos: camera.position.clone(),
        fromTarget: controls.target.clone(),
        toPos: new THREE.Vector3(...preset.pos),
        toTarget: new THREE.Vector3(...preset.target),
      };
    }

    function setTheme(isDark) {
      renderer.setClearColor(isDark ? 0x0b1622 : 0xeef4f7, 1);
      floorMat.color.setHex(isDark ? 0x112132 : 0xdce6ec);
      padRingMat.color.setHex(isDark ? 0x334155 : 0x8ea4b2);
    }

    refreshHighlights();

    return {
      setRelayState,
      setExplode,
      setXray,
      setModuleVisible,
      setSelectedModule,
      setRunning,
      setCameraPreset,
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
    console.warn('Human Ear WebGL 3D unavailable, falling back to 2D SVG cutaway:', err);
    return null;
  }
}
