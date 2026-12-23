// Game-ready, UV-mapped all-quad-derived humanoid base mesh with triple joint loops
// and real-time facial morph targets (blend shapes). Built in unscaled humanoid units
// matching humanoidLayout(p) so all presets, modular gear, PBR fabrics, expressions,
// live posing, and Mixamo/Humanoid exports work interchangeably with SDF mode.
import { humanoidLayout } from './humanoid.mjs';

function makeQuadLoft(THREE, rings, radialSegs = 20, capBottom = true, capTop = true) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringCount = rings.length;
  for (let r = 0; r < ringCount; r++) {
    const [y, rx, rz, cx = 0, cz = 0, vCoord = r / Math.max(1, ringCount - 1)] = rings[r];
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const a = u * Math.PI * 2;
      positions.push(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz);
      uvs.push(u, vCoord);
    }
  }
  const stride = radialSegs + 1;
  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + stride;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  if (capBottom) {
    const cIdx = positions.length / 3;
    const r0 = rings[0];
    positions.push(r0[3] || 0, r0[0], r0[4] || 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < radialSegs; s++) indices.push(cIdx, s + 1, s);
  }
  if (capTop) {
    const cIdx = positions.length / 3;
    const rl = rings[ringCount - 1];
    const base = (ringCount - 1) * stride;
    positions.push(rl[3] || 0, rl[0], rl[4] || 0);
    uvs.push(0.5, 1);
    for (let s = 0; s < radialSegs; s++) indices.push(cIdx, base + s, base + s + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Loft a cylindrical limb directly between two 3D points with dense bend loops at midpoint/ends.
function makeLimbGeo(THREE, a, b, radii, radialSegs = 14) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = Math.max(0.01, dir.length());
  const rings = radii.map(([t, rx, rz = rx * 0.92]) => [t * len, rx, rz, 0, 0, t]);
  const geo = makeQuadLoft(THREE, rings, radialSegs, true, true);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const m = new THREE.Matrix4().compose(va, q, new THREE.Vector3(1, 1, 1));
  geo.applyMatrix4(m);
  return geo;
}

// Sculpted UV-mapped quad head with real-time morph targets for face shaping & expressions.
function makeMorphHeadGeo(THREE, H, headY, p) {
  const geo = new THREE.SphereGeometry(0.42 * H, 28, 22);
  const pos = geo.attributes.position;
  const base = new Float32Array(pos.count * 3);
  const jawWidth = new Float32Array(pos.count * 3);
  const noseSize = new Float32Array(pos.count * 3);
  const browRidge = new Float32Array(pos.count * 3);
  const smile = new Float32Array(pos.count * 3);
  const mouthOpen = new Float32Array(pos.count * 3);
  const surprised = new Float32Array(pos.count * 3);

  const jf = (p.jaw - 0.82) * 0.55;
  const nz = (p.nose - 0.8) * 0.7;
  const bw = (p.brows || 0) / 40;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = x / (0.42 * H), ny = y / (0.42 * H), nz0 = z / (0.42 * H);

    // Base anatomical sculpting: tapered chin, slight cranium length, subtle cheek/brow plane
    y *= 1.12;
    z *= 1.06;
    if (ny < 0) {
      const chinT = Math.min(1, -ny);
      const jawScale = 0.86 + 0.14 * (1 - chinT * 0.75) + jf * 0.25 * (1 - chinT * 0.4);
      x *= Math.max(0.65, jawScale);
      if (nz0 > 0.2) z += 0.045 * H * chinT * (1 - Math.abs(nx));
    } else {
      x *= 0.96;
    }
    // Slight eye socket recess
    if (nz0 > 0.45 && ny > -0.08 && ny < 0.34 && Math.abs(nx) > 0.18 && Math.abs(nx) < 0.72) {
      const socket = Math.exp(-Math.pow((Math.abs(nx) - 0.42) / 0.18, 2) - Math.pow((ny - 0.12) / 0.15, 2));
      z -= socket * 0.042 * H;
    }
    // Subtle nose projection baked from slider
    const noseMask = nz0 > 0.55 ? Math.exp(-Math.pow(nx / 0.2, 2) - Math.pow((ny + 0.16) / 0.22, 2)) : 0;
    z += noseMask * (0.085 + nz * 0.05) * H;
    // Slight brow ridge
    const browMask = nz0 > 0.4 ? Math.exp(-Math.pow((ny - 0.36) / 0.12, 2)) * Math.max(0, 1 - Math.abs(nx) * 0.7) : 0;
    z += browMask * 0.025 * H;
    y += browMask * bw * 0.03 * H;

    base[i * 3] = x;
    base[i * 3 + 1] = y + headY;
    base[i * 3 + 2] = z;

    // Morph deltas (relative to base)
    const jawMask = ny < -0.15 && ny > -0.92 ? Math.sin(Math.min(1, (-ny - 0.15) / 0.77) * Math.PI) : 0;
    jawWidth[i * 3] = base[i * 3] + Math.sign(nx) * jawMask * 0.065 * H;
    jawWidth[i * 3 + 1] = base[i * 3 + 1];
    jawWidth[i * 3 + 2] = base[i * 3 + 2];

    noseSize[i * 3] = base[i * 3];
    noseSize[i * 3 + 1] = base[i * 3 + 1];
    noseSize[i * 3 + 2] = base[i * 3 + 2] + noseMask * 0.075 * H;

    browRidge[i * 3] = base[i * 3];
    browRidge[i * 3 + 1] = base[i * 3 + 1] + browMask * 0.045 * H;
    browRidge[i * 3 + 2] = base[i * 3 + 2] + browMask * 0.028 * H;

    // Expression morphs
    const mouthCorner = nz0 > 0.45 ? Math.exp(-Math.pow((Math.abs(nx) - 0.24) / 0.16, 2) - Math.pow((ny + 0.56) / 0.14, 2)) : 0;
    smile[i * 3] = base[i * 3] + Math.sign(nx) * mouthCorner * 0.024 * H;
    smile[i * 3 + 1] = base[i * 3 + 1] + mouthCorner * 0.036 * H;
    smile[i * 3 + 2] = base[i * 3 + 2] + mouthCorner * 0.012 * H;

    const lowerLip = nz0 > 0.45 && ny < -0.45 ? Math.exp(-Math.pow(nx / 0.34, 2) - Math.pow((ny + 0.72) / 0.22, 2)) : 0;
    mouthOpen[i * 3] = base[i * 3];
    mouthOpen[i * 3 + 1] = base[i * 3 + 1] - lowerLip * 0.055 * H;
    mouthOpen[i * 3 + 2] = base[i * 3 + 2] - lowerLip * 0.018 * H;

    surprised[i * 3] = base[i * 3];
    surprised[i * 3 + 1] = base[i * 3 + 1] + browMask * 0.05 * H - lowerLip * 0.042 * H;
    surprised[i * 3 + 2] = base[i * 3 + 2] + browMask * 0.01 * H;
  }

  pos.array.set(base);
  pos.needsUpdate = true;
  const named = (arr, name) => { const a = new THREE.Float32BufferAttribute(arr, 3); a.name = name; return a; };
  geo.morphAttributes.position = [
    named(jawWidth, 'jawWidth'),
    named(noseSize, 'noseSize'),
    named(browRidge, 'browRidge'),
    named(smile, 'smile'),
    named(mouthOpen, 'mouthOpen'),
    named(surprised, 'surprised')
  ];
  geo.morphTargetsRelative = false;
  geo.computeVertexNormals();
  return geo;
}

const MORPH_DICT = { jawWidth: 0, noseSize: 1, browRidge: 2, smile: 3, mouthOpen: 4, surprised: 5 };

export function buildQuadHumanoid(THREE, state, colors = {}) {
  const p = state.params;
  const L = humanoidLayout(p);
  const { H, hipY, neckY, shoulderY, headY, sH, hipHalf, depthB, waistHalf, ankleY, kneeY } = L;
  const T = p.torso;
  const outfit = Math.round(p.outfit || 0);
  const robe = outfit === 3;
  const longSleeve = outfit === 1 || robe;
  const skin = colors.skin || state.color || '#b77e5d';
  const cloth = colors.cloth || state.secondary || '#386479';
  const trousers = colors.trousers || '#34383b';
  const leather = colors.leather || '#49362d';
  const hair = colors.hair || '#2e231d';
  const gold = colors.gold || '#c9a24a';
  const metal = colors.metal || '#8d98a3';
  const irisColor = colors.iris || '#3a2a20';

  const group = new THREE.Group();
  const makeMat = (color, opts = {}) => new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.56,
    metalness: opts.metalness ?? 0,
    clearcoat: opts.clearcoat ?? 0.03,
    envMapIntensity: opts.envMapIntensity ?? 0.5,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
  const add = (geo, color, name, bind, opts = {}, pos = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, makeMat(color, opts));
    m.name = name;
    m.position.set(...pos);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.bind = bind;
    group.add(m);
    return m;
  };
  const skinBind = { mode: 'skin' };
  const headBind = { mode: 'head' };

  // --- Torso (jacket/tunic upper with clean cylindrical UVs for fabric bump maps) ---
  const torsoRings = [
    [hipY + 0.02, waistHalf * 1.04, depthB * 0.88, 0, 0, 0],
    [hipY + T * 0.22, waistHalf * 0.96, depthB * 0.84, 0, 0, 0.22],
    [hipY + T * 0.45, sH * 0.72, depthB * 0.95, 0, 0, 0.45],
    [hipY + T * 0.68, sH * 0.88, depthB * 1.08, 0, -0.01, 0.68],
    [shoulderY + 0.02, sH * 0.92, depthB * 0.94, 0, -0.02, 0.86],
    [neckY - 0.03, 0.22 * H + 0.06, 0.20 * H + 0.05, 0, -0.01, 1]
  ];
  add(makeQuadLoft(THREE, torsoRings, 24), cloth, 'Quad torso jacket', skinBind, { roughness: 0.8 });

  // --- Pelvis / skirt loft ---
  const pelvisRings = robe ? [
    [0.34, hipHalf * 1.48, depthB * 1.42, 0, 0, 0],
    [kneeY, hipHalf * 1.32, depthB * 1.24, 0, 0, 0.45],
    [hipY - 0.14, hipHalf * 1.12, depthB * 1.02, 0, 0, 0.8],
    [hipY + 0.06, waistHalf * 1.05, depthB * 0.9, 0, 0, 1]
  ] : [
    [hipY - 0.18, hipHalf * 1.08, depthB * 0.96, 0, 0, 0],
    [hipY - 0.04, hipHalf * 1.1, depthB * 0.98, 0, 0, 0.5],
    [hipY + 0.08, waistHalf * 1.04, depthB * 0.9, 0, 0, 1]
  ];
  add(makeQuadLoft(THREE, pelvisRings, 22), robe ? cloth : trousers, robe ? 'Quad robe skirt' : 'Quad pelvis trousers', skinBind, { roughness: 0.84 });

  // --- Neck ---
  add(makeLimbGeo(THREE, [0, neckY - 0.08, 0], [0, headY - 0.26 * H, 0], [[0, 0.2 * H + 0.025], [0.5, 0.19 * H + 0.015], [1, 0.195 * H]], 16), skin, 'Neck', skinBind);

  // --- Head with real-time morph targets ---
  const headGeo = makeMorphHeadGeo(THREE, H, headY, p);
  const headMesh = add(headGeo, skin, 'Head', headBind, { roughness: 0.54 });
  headMesh.morphTargetDictionary = { ...MORPH_DICT };
  headMesh.morphTargetInfluences = [0, 0, 0, 0, 0, 0];
  headMesh.updateMorphTargets();
  group.userData.quadHead = headMesh;

  // --- Ears ---
  for (const s of [-1, 1]) {
    const ear = add(new THREE.SphereGeometry(0.085 * H, 12, 10), skin, 'Sculpted ear', headBind, { roughness: 0.56 }, [s * 0.395 * H, headY - 0.01 * H, -0.02 * H]);
    ear.scale.set(0.42, 1.05, 0.72);
  }

  // --- Limbs (with triple joint edge loops at elbows & knees) ---
  const up = p.arm * 0.5, fo = p.arm * 0.46;
  for (const s of [-1, 1]) {
    const prefix = s > 0 ? 'Left' : 'Right';
    const shoulder = [s * sH * 0.95, shoulderY - 0.06, 0];
    const elbow = [shoulder[0] + s * Math.sin(0.35) * up, shoulder[1] - Math.cos(0.35) * up, 0.05];
    const wrist = [elbow[0] + s * Math.sin(0.18) * fo, elbow[1] - Math.cos(0.18) * fo, 0.14];

    // Deltoid / shoulder sleeve cap
    add(new THREE.SphereGeometry(0.24, 14, 10), cloth, 'Sleeve cap', { mode: 'bone', bone: prefix + 'UpperArm' }, { roughness: 0.8 }, shoulder);
    // Upper arm with triple elbow loop at top/end
    add(makeLimbGeo(THREE, shoulder, elbow, [[0, 0.2], [0.22, 0.21], [0.65, 0.175], [0.88, 0.155], [0.94, 0.15], [1, 0.148]], 14), cloth, 'Quad upper arm sleeve', skinBind, { roughness: 0.82 });
    // Forearm with triple elbow/wrist loops
    add(makeLimbGeo(THREE, elbow, wrist, [[0, 0.146], [0.08, 0.148], [0.3, 0.144], [0.7, 0.118], [0.9, 0.1], [1, 0.095]], 14), longSleeve ? cloth : skin, longSleeve ? 'Quad forearm sleeve' : 'Quad forearm skin', skinBind, { roughness: longSleeve ? 0.82 : 0.56 });

    // Hand + thumb
    const palm = add(new THREE.SphereGeometry(0.11, 12, 10), skin, 'Palm', { mode: 'bone', bone: prefix + 'Hand' }, {}, [wrist[0] + s * 0.012, wrist[1] - 0.15, wrist[2] + 0.025]);
    palm.scale.set(0.92, 1.45, 0.65);
    add(makeLimbGeo(THREE, [wrist[0] - s * 0.045, wrist[1] - 0.06, wrist[2] + 0.05], [wrist[0] - s * 0.085, wrist[1] - 0.19, wrist[2] + 0.085], [[0, 0.042], [1, 0.03]], 8), skin, 'Thumb', { mode: 'bone', bone: prefix + 'Hand' });

    // Legs (with triple knee loops)
    const hipJ = [s * hipHalf * 0.55, hipY + 0.02, 0];
    const knee = [s * (hipHalf * 0.55 + 0.02), kneeY, 0.03];
    const ankle = [s * (hipHalf * 0.55 + 0.015), ankleY, -0.01];
    add(makeLimbGeo(THREE, hipJ, knee, [[0, 0.25], [0.25, 0.245], [0.68, 0.2], [0.88, 0.175], [0.95, 0.17], [1, 0.168]], 16), robe ? cloth : trousers, 'Quad thigh trousers', skinBind, { roughness: 0.84 });
    add(makeLimbGeo(THREE, knee, ankle, [[0, 0.166], [0.08, 0.17], [0.34, 0.175], [0.68, 0.138], [0.9, 0.112], [1, 0.105]], 14), robe ? skin : trousers, 'Quad shin trousers', skinBind, { roughness: robe ? 0.56 : 0.84 });

    // Boot / foot
    const bootColor = robe ? skin : leather;
    if (!robe) {
      add(makeLimbGeo(THREE, [ankle[0], 0.64, 0], [ankle[0], 0.14, 0], [[0, 0.132], [0.5, 0.125], [1, 0.132]], 14), leather, 'Boot upper', { mode: 'bone', bone: prefix + 'Foot' }, { roughness: 0.48 });
      add(new THREE.TorusGeometry(0.134, 0.022, 8, 18), gold, 'Boot cuff', { mode: 'bone', bone: prefix + 'Foot' }, { roughness: 0.35, metalness: 0.72 }, [ankle[0], 0.64, 0]).rotation.x = Math.PI / 2;
    }
    const foot = add(new THREE.CapsuleGeometry(0.095, 0.34, 6, 12), bootColor, 'Boot sole', { mode: 'bone', bone: prefix + 'Foot' }, { roughness: robe ? 0.56 : 0.55 }, [ankle[0], 0.095, 0.16]);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.08, 1, 0.82);

    // Eyes & expressive brow
    const ex = s * 0.185 * H, ey = headY + 0.055 * H, ez = 0.32 * H, er = 0.064 * H * p.eyes;
    add(new THREE.SphereGeometry(er, 18, 14), '#f4efe6', 'Eye', headBind, { roughness: 0.12, clearcoat: 1 }, [ex, ey, ez]);
    const ix = ex - s * er * 0.08, iz = ez + er * 0.78;
    const iris = add(new THREE.SphereGeometry(er * 0.52, 16, 12), irisColor, 'Iris', headBind, { roughness: 0.16 }, [ix, ey, iz]);
    iris.scale.set(1, 1, 0.55);
    const pupil = add(new THREE.SphereGeometry(er * 0.26, 12, 10), '#0b0907', 'Pupil', headBind, { roughness: 0.1 }, [ix, ey, iz + er * 0.1]);
    pupil.scale.set(1, 1, 0.5);
    add(new THREE.SphereGeometry(er * 0.13, 8, 8), '#ffffff', 'Catchlight', headBind, { roughness: 0.08 }, [ix - er * 0.16, ey + er * 0.2, iz + er * 0.22]);

    const browGeo = makeLimbGeo(THREE, [s * 0.27 * H, headY + 0.175 * H, 0.345 * H], [s * 0.075 * H, headY + (0.188 + (p.brows || 0) / 150) * H, 0.425 * H], [[0, 0.013 * H], [1, 0.018 * H]], 8);
    add(browGeo, hair, 'Expressive brow', headBind, { roughness: 0.85 });
  }

  // --- Mouth ---
  const my = headY - 0.24 * H, mw = 0.1 * H * p.mouth;
  const mouthCurve = new THREE.CatmullRomCurve3([
    [-mw * 1.1, my + 0.01 * H, 0.38 * H],
    [0, my - 0.005 * H, 0.42 * H],
    [mw * 1.1, my + 0.01 * H, 0.38 * H]
  ].map(v => new THREE.Vector3(...v)));
  const mouthColor = '#' + new THREE.Color(skin).multiplyScalar(0.62).getHexString();
  add(new THREE.TubeGeometry(mouthCurve, 16, 0.009 * H, 8, false), mouthColor, 'Mouth', headBind, { roughness: 0.5 });

  // --- Outfit accessories ---
  const beltY = hipY + T * 0.16;
  const belt = add(new THREE.TorusGeometry(waistHalf * 1.02, 0.055, 8, 26), robe ? gold : leather, 'Waist belt', { mode: 'bone', bone: 'Hips' }, { roughness: robe ? 0.35 : 0.6, metalness: robe ? 0.72 : 0.05 }, [0, beltY, 0]);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.86, 1);
  if (outfit !== 0) {
    add(new THREE.BoxGeometry(0.18, 0.14, 0.06), gold, 'Belt buckle', { mode: 'bone', bone: 'Hips' }, { roughness: 0.28, metalness: 0.85 }, [0, beltY, depthB * 0.88 + 0.03]);
  }
  const collar = add(new THREE.TorusGeometry(0.22 * H + 0.04, 0.045, 8, 22), cloth, 'Collar', { mode: 'bone', bone: 'Chest' }, { roughness: 0.8 }, [0, neckY, 0]);
  collar.rotation.x = Math.PI / 2;
  if (outfit === 2) {
    add(new THREE.BoxGeometry(sH * 1.15, T * 0.48, depthB * 0.45), metal, 'Breastplate', { mode: 'bone', bone: 'Chest' }, { roughness: 0.3, metalness: 0.85 }, [0, hipY + T * 0.68, depthB * 0.82]);
  } else if (outfit === 4) {
    const strap = makeLimbGeo(THREE, [-sH * 0.65, shoulderY + 0.04, depthB * 0.55], [hipHalf * 0.85, hipY + 0.1, depthB * 0.85], [[0, 0.048], [1, 0.048]], 8);
    add(strap, leather, 'Harness strap', { mode: 'bone', bone: 'Chest' }, { roughness: 0.65 });
  }

  // --- Hair (5 UV-mapped styles matching SDF style IDs 0-4) ---
  const hs = Math.round(p.hairStyle || 0), hv = p.hair;
  if (hv > 0) {
    const g = 1 + 0.07 * hv;
    const cap = add(new THREE.SphereGeometry(0.465 * H * g, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 'Quad hair cap', headBind, { roughness: 0.85, doubleSide: true }, [0, headY + 0.1 * H, -0.05 * H]);
    cap.rotation.x = -0.32;
    if (hs === 1) {
      for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.11 * H, 0.42 * H, 6, 12), hair, 'Hair bob side', headBind, { roughness: 0.85 }, [s * 0.38 * H, headY - 0.14 * H, -0.05 * H]);
    } else if (hs === 2) {
      for (const s of [-1, 1]) add(makeLimbGeo(THREE, [s * 0.38 * H, headY + 0.08 * H, -0.06 * H], [s * 0.42 * H, headY - 0.78 * H, -0.04 * H], [[0, 0.11 * H], [0.5, 0.1 * H], [1, 0.065 * H]], 10), hair, 'Hair long lock', headBind, { roughness: 0.85 });
      add(makeLimbGeo(THREE, [0, headY + 0.08 * H, -0.38 * H], [0, headY - 0.92 * H, -0.32 * H], [[0, 0.28 * H, 0.14 * H], [0.6, 0.24 * H, 0.12 * H], [1, 0.14 * H, 0.08 * H]], 14), hair, 'Hair long back', headBind, { roughness: 0.85 });
    } else if (hs === 3) {
      for (let i = -2; i <= 2; i++) add(new THREE.SphereGeometry(0.18 * H * (1 + 0.1 * hv), 12, 10), hair, 'Hair twist', headBind, { roughness: 0.9 }, [i * 0.17 * H, headY + (0.48 - Math.abs(i) * 0.05) * H, -0.08 * H]);
    } else if (hs === 4) {
      add(new THREE.SphereGeometry(0.58 * H * (0.85 + 0.2 * hv), 20, 14), hair, 'Hair afro crown', headBind, { roughness: 0.95 }, [0, headY + 0.24 * H, -0.1 * H]);
    }
  }

  group.userData.meshMode = 'quad';
  group.userData.characterHeight = headY + H * (hs === 4 && hv > 0 ? 0.95 : 0.58);
  return group;
}

export function applyQuadMorphExpression(group, expressionKey = 'neutral') {
  const head = group?.userData?.quadHead;
  if (!head?.morphTargetDictionary || !head?.morphTargetInfluences) return;
  const inf = head.morphTargetInfluences;
  const d = head.morphTargetDictionary;
  inf[d.smile] = 0;
  inf[d.mouthOpen] = 0;
  inf[d.surprised] = 0;
  inf[d.browRidge] = 0;
  if (expressionKey === 'happy') inf[d.smile] = 0.95;
  else if (expressionKey === 'smirk') inf[d.smile] = 0.55;
  else if (expressionKey === 'wink') inf[d.smile] = 0.72;
  else if (expressionKey === 'surprised') { inf[d.surprised] = 0.95; inf[d.mouthOpen] = 0.75; }
  else if (expressionKey === 'determined' || expressionKey === 'serious') inf[d.browRidge] = 0.5;
}
