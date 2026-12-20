// Studio presentation, live pose/expression preview, smart randomizer & preset blender.
// Pure helpers stay THREE-free so they can be unit-tested headless.
import { buildCharacterSkeleton, classifyCharacterMesh } from './character-export.mjs';
import { DEFAULT_CHARACTER_PALETTE } from './workshops.mjs';
import { applyQuadMorphExpression } from './quad-humanoid.mjs';

export const LIGHTING_PRESETS = {
  studio: { label: 'Studio', keyColor: '#fff0de', keyAngle: 45, keyIntensity: 3, fillColor: '#9bc7e8', fillIntensity: 0.7, rimColor: '#9ccbea', rimIntensity: 2.5, ambient: 0.65, backdrop: '#263440' },
  portrait: { label: 'Soft portrait', keyColor: '#fff6ec', keyAngle: 30, keyIntensity: 2.4, fillColor: '#cfe0ee', fillIntensity: 1.25, rimColor: '#f5dfc7', rimIntensity: 1.4, ambient: 0.9, backdrop: '#2f3a44' },
  dramatic: { label: 'Dramatic', keyColor: '#ffe1bf', keyAngle: 75, keyIntensity: 4.2, fillColor: '#4c6d91', fillIntensity: 0.3, rimColor: '#a8d5f2', rimIntensity: 3.6, ambient: 0.35, backdrop: '#182029' },
  golden: { label: 'Golden hour', keyColor: '#ffba73', keyAngle: 15, keyIntensity: 3.8, fillColor: '#7a8ec2', fillIntensity: 0.55, rimColor: '#ffd6a1', rimIntensity: 2.8, ambient: 0.55, backdrop: '#2c2734' },
  moonlight: { label: 'Moonlight', keyColor: '#b7d4ff', keyAngle: 115, keyIntensity: 2.7, fillColor: '#4b5a7d', fillIntensity: 0.45, rimColor: '#8cb8ff', rimIntensity: 3.2, ambient: 0.42, backdrop: '#141c2b' },
  cyber: { label: 'Cyber rim', keyColor: '#e8f3ff', keyAngle: 50, keyIntensity: 2.5, fillColor: '#ff5ea8', fillIntensity: 1.1, rimColor: '#3ef0e4', rimIntensity: 4, ambient: 0.45, backdrop: '#171929' }
};

export const EXPRESSION_PRESETS = {
  neutral: { label: 'Neutral', eyeScaleY: 1, eyeScaleX: 1, leftEyeY: 1, rightEyeY: 1, mouthScaleX: 1, mouthScaleY: 1, mouthTilt: 0, mouthY: 0, browTilt: 0, headPitch: 0 },
  happy: { label: 'Happy', eyeScaleY: 0.88, eyeScaleX: 1.04, leftEyeY: 1, rightEyeY: 1, mouthScaleX: 1.28, mouthScaleY: 1.15, mouthTilt: 0, mouthY: 0.015, browTilt: 0.08, headPitch: -0.04 },
  smirk: { label: 'Smirk', eyeScaleY: 0.86, eyeScaleX: 1, leftEyeY: 0.96, rightEyeY: 0.8, mouthScaleX: 1.08, mouthScaleY: 1, mouthTilt: 0.14, mouthY: 0.008, browTilt: -0.06, headPitch: -0.03 },
  determined: { label: 'Determined', eyeScaleY: 0.72, eyeScaleX: 1.06, leftEyeY: 1, rightEyeY: 1, mouthScaleX: 0.92, mouthScaleY: 0.9, mouthTilt: 0, mouthY: -0.006, browTilt: -0.22, headPitch: 0.05 },
  surprised: { label: 'Surprised', eyeScaleY: 1.28, eyeScaleX: 1.12, leftEyeY: 1, rightEyeY: 1, mouthScaleX: 0.72, mouthScaleY: 1.8, mouthTilt: 0, mouthY: -0.012, browTilt: 0.2, headPitch: -0.06 },
  wink: { label: 'Wink', eyeScaleY: 1, eyeScaleX: 1, leftEyeY: 1, rightEyeY: 0.14, mouthScaleX: 1.18, mouthScaleY: 1.05, mouthTilt: 0.1, mouthY: 0.01, browTilt: 0.05, headPitch: -0.02 },
  serious: { label: 'Serious', eyeScaleY: 0.84, eyeScaleX: 1, leftEyeY: 1, rightEyeY: 1, mouthScaleX: 0.88, mouthScaleY: 0.82, mouthTilt: 0, mouthY: -0.01, browTilt: -0.14, headPitch: 0.03 }
};

export const POSE_PRESETS = {
  apose: { label: 'A-Pose (rest)', bones: {} },
  heroic: {
    label: 'Heroic',
    bones: {
      Spine: [0.04, -0.08, 0],
      Chest: [-0.06, -0.1, 0],
      Head: [0.03, 0.16, -0.03],
      LeftUpperArm: [0.12, 0, -0.34],
      LeftForearm: [-0.28, 0, 0.65],
      RightUpperArm: [0.12, 0, 0.34],
      RightForearm: [-0.28, 0, -0.65],
      LeftThigh: [-0.06, 0.08, -0.08],
      RightThigh: [0.04, -0.08, 0.08]
    }
  },
  wave: {
    label: 'Wave',
    bones: {
      Spine: [0, 0.05, 0.02],
      Chest: [-0.03, 0.06, 0.03],
      Head: [-0.04, -0.1, -0.06],
      LeftUpperArm: [0, 0, -1.35],
      LeftForearm: [0.15, 0, -0.82],
      RightUpperArm: [0.08, 0, 0.06],
      RightForearm: [-0.18, 0, 0.08],
      LeftThigh: [0, 0, -0.04],
      RightThigh: [0, 0, 0.04]
    }
  },
  relaxed: {
    label: 'Relaxed',
    bones: {
      Hips: [0, 0.06, -0.02],
      Spine: [0.04, -0.04, 0.03],
      Chest: [0.02, -0.04, 0.02],
      Head: [0.02, 0.08, 0.04],
      LeftUpperArm: [0.08, 0, 0.06],
      LeftForearm: [-0.22, 0, -0.05],
      RightUpperArm: [-0.04, 0, 0.18],
      RightForearm: [-0.36, 0, -0.35],
      LeftThigh: [-0.08, 0, -0.03],
      LeftShin: [0.14, 0, 0],
      RightThigh: [0.03, 0, 0.04]
    }
  },
  action: {
    label: 'Action',
    bones: {
      Spine: [0.16, -0.22, 0.04],
      Chest: [0.08, -0.18, 0.02],
      Head: [-0.16, 0.34, -0.04],
      LeftUpperArm: [-0.55, 0.25, -0.25],
      LeftForearm: [-0.95, 0, 0.2],
      RightUpperArm: [0.65, -0.15, 0.28],
      RightForearm: [-0.65, 0, -0.15],
      LeftThigh: [-0.42, 0, -0.06],
      LeftShin: [0.46, 0, 0],
      RightThigh: [0.34, 0, 0.06],
      RightShin: [0.22, 0, 0]
    }
  },
  thinker: {
    label: 'Thinker',
    bones: {
      Spine: [0.08, 0.06, 0],
      Chest: [0.06, 0.06, 0],
      Head: [0.16, -0.14, 0.08],
      LeftUpperArm: [-0.48, 0.1, 0.28],
      LeftForearm: [-1.45, -0.2, 0.35],
      RightUpperArm: [-0.22, 0, 0.22],
      RightForearm: [-0.85, 0, -0.52]
    }
  }
};

export const STUDIO_DEFAULTS = {
  pose: 'apose',
  expression: 'neutral',
  lighting: 'studio',
  turntable: false,
  idle: true,
  keyAngle: 45,
  keyIntensity: 3,
  fillIntensity: 0.7,
  rimIntensity: 2.5
};

const clampNum = (v, min, max, fallback) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : fallback;

export function validateStudio(raw) {
  const s = { ...STUDIO_DEFAULTS };
  if (!raw || typeof raw !== 'object') return s;
  if (Object.hasOwn(POSE_PRESETS, raw.pose)) s.pose = raw.pose;
  if (Object.hasOwn(EXPRESSION_PRESETS, raw.expression)) s.expression = raw.expression;
  if (Object.hasOwn(LIGHTING_PRESETS, raw.lighting)) s.lighting = raw.lighting;
  s.turntable = raw.turntable === true;
  s.idle = raw.idle !== false;
  s.keyAngle = clampNum(raw.keyAngle, 0, 360, s.keyAngle);
  s.keyIntensity = clampNum(raw.keyIntensity, 0.2, 6, s.keyIntensity);
  s.fillIntensity = clampNum(raw.fillIntensity, 0, 3, s.fillIntensity);
  s.rimIntensity = clampNum(raw.rimIntensity, 0, 5, s.rimIntensity);
  return s;
}

export function applyCharacterLighting(sceneKit, studio, backgroundHex) {
  if (!sceneKit) return;
  const preset = LIGHTING_PRESETS[studio.lighting] || LIGHTING_PRESETS.studio;
  const rad = (studio.keyAngle ?? preset.keyAngle) * Math.PI / 180;
  sceneKit.light.position.set(Math.cos(rad) * 8, 8, Math.sin(rad) * 8);
  sceneKit.light.color.set(preset.keyColor);
  sceneKit.light.intensity = studio.keyIntensity ?? preset.keyIntensity;
  if (sceneKit.fill) {
    sceneKit.fill.color.set(preset.fillColor);
    sceneKit.fill.intensity = studio.fillIntensity ?? preset.fillIntensity;
  }
  if (sceneKit.rim) {
    sceneKit.rim.color.set(preset.rimColor);
    sceneKit.rim.intensity = studio.rimIntensity ?? preset.rimIntensity;
  }
  if (sceneKit.world) sceneKit.world.intensity = preset.ambient;
  const bg = backgroundHex || preset.backdrop;
  sceneKit.renderer.setClearColor(bg);
  if (sceneKit.scene.fog) sceneKit.scene.fog.color.set(bg);
}

// Convert hex strings cleanly for interpolation & randomization without THREE.
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
export function lerpHex(a, b, t) {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

const NUMERIC_BLEND_KEYS = ['ears', 'muzzle', 'tail', 'height', 'shoulders', 'torso', 'waist', 'leg', 'arm', 'head', 'jaw', 'eyes', 'brows', 'nose', 'mouth', 'hair'];

export function blendPresets(presetA, presetB, t, baseParams) {
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  const params = { ...baseParams };
  for (const key of NUMERIC_BLEND_KEYS) {
    const a = presetA.params[key] ?? baseParams[key];
    const b = presetB.params[key] ?? baseParams[key];
    if (Number.isFinite(a) && Number.isFinite(b)) {
      const decimals = ['head', 'shoulders', 'torso', 'waist', 'leg', 'arm', 'jaw', 'eyes', 'nose', 'mouth', 'hair', 'ears', 'muzzle'].includes(key) ? 2 : 1;
      const factor = Math.pow(10, decimals);
      params[key] = Math.round((a + (b - a) * k) * factor) / factor;
    }
  }
  const src = k < 0.5 ? presetA : presetB;
  params.artStyle = src.params.artStyle ?? 0;
  params.hairStyle = src.params.hairStyle ?? params.hairStyle;
  params.outfit = src.params.outfit ?? params.outfit;
  return {
    params,
    color: lerpHex(presetA.color, presetB.color, k),
    secondary: lerpHex(presetA.secondary, presetB.secondary, k)
  };
}

const SKIN_SWATCHES = ['#f2d2bc', '#e6bc9e', '#d6a17e', '#b9825f', '#9b6547', '#7b4b37', '#5d3929', '#462a1f'];
const HAIR_SWATCHES = ['#1e1816', '#2e231d', '#4a3222', '#7a4f2d', '#b88246', '#d8b774', '#8f2e24', '#404854', '#c9ced6', '#3d2c59', '#2b5e63'];
const IRIS_SWATCHES = ['#3a2a20', '#5b4228', '#2f6a4f', '#35668c', '#5b7ea6', '#7b5fa3', '#8c5332', '#268c8f'];
const OUTFIT_SWATCHES = ['#386479', '#8c4042', '#397b69', '#6e5795', '#d58a39', '#346c9c', '#455a64', '#9c4e6b', '#526b42', '#2d3b4d'];
const TROUSER_SWATCHES = ['#282c33', '#34383b', '#3b322a', '#2b3948', '#423836', '#2e3832'];
const LEATHER_SWATCHES = ['#32241d', '#49362d', '#5f3c26', '#25282e', '#6d4c33'];
const METAL_SWATCHES = ['#8d98a3', '#a6b1bc', '#66717a', '#7c6f65', '#4b5563', '#b89f6d'];
const ACCENT_SWATCHES = ['#c9a24a', '#d8b97b', '#a8b7c4', '#d97e4a', '#6bc4be', '#c96f8f'];

export function randomizeCharacter(state, locks = {}, fieldDefs = [], rng = Math.random) {
  const pick = arr => arr[Math.floor(rng() * arr.length) % arr.length];
  const range = (min, max, step = 0.05) => {
    const raw = min + rng() * (max - min);
    return Math.round(raw / step) * step;
  };
  const defMap = new Map(fieldDefs.map(f => [f.key, f]));
  const next = {
    params: { ...state.params },
    color: state.color,
    secondary: state.secondary,
    palette: { ...DEFAULT_CHARACTER_PALETTE, ...(state.palette || {}) }
  };
  const applyRange = (key, lo, hi) => {
    const f = defMap.get(key);
    const min = f ? Math.max(f.min, lo) : lo;
    const max = f ? Math.min(f.max, hi) : hi;
    const step = f?.step ?? 0.05;
    next.params[key] = Number(Math.min(max, Math.max(min, range(min, max, step))).toFixed(2));
  };

  if (!locks.style) {
    next.params.artStyle = pick([0, 0, 0, 4, 4, 1, 2, 3]);
    applyRange('ears', 0.25, 0.95);
    applyRange('muzzle', 0.15, 0.6);
    applyRange('tail', 0.4, 1.6);
  }
  if (!locks.body) {
    applyRange('height', 4.3, 6.4);
    applyRange('shoulders', 0.85, 1.55);
    applyRange('torso', 1.35, 2.1);
    applyRange('waist', 0.62, 1.12);
    applyRange('leg', 1.65, 2.85);
    applyRange('arm', 1.45, 2.4);
    applyRange('head', 0.72, 1.12);
  }
  if (!locks.face) {
    applyRange('jaw', 0.62, 1.06);
    applyRange('eyes', 0.72, 1.28);
    applyRange('brows', -14, 12);
    applyRange('nose', 0.58, 1.18);
    applyRange('mouth', 0.68, 1.22);
  }
  if (!locks.hair) {
    next.params.hairStyle = Math.floor(rng() * 5);
    applyRange('hair', 0.25, 1.2);
  }
  if (!locks.outfit) {
    next.params.outfit = Math.floor(rng() * 5);
  }
  if (!locks.color) {
    next.color = next.params.artStyle === 3 ? pick(['#db7938', '#9e7d62', '#615d5e', '#d9cbb8', '#b8613a', '#4f5a66']) : pick(SKIN_SWATCHES);
    next.secondary = pick(OUTFIT_SWATCHES);
    next.palette = {
      hair: pick(HAIR_SWATCHES),
      iris: pick(IRIS_SWATCHES),
      trousers: pick(TROUSER_SWATCHES),
      leather: pick(LEATHER_SWATCHES),
      metal: pick(METAL_SWATCHES),
      accent: pick(ACCENT_SWATCHES)
    };
  }
  if (!locks.gear) {
    const maybe = (chance, opts) => rng() < chance ? pick(opts) : 'none';
    next.gear = {
      headwear: maybe(0.45, ['glasses','visor','goggles','crown','halo','beanie']),
      ears: next.params.artStyle === 3 ? 'default' : (rng() < 0.4 ? pick(['elf','cat','fox','rabbit','horns','antlers']) : 'default'),
      back: maybe(0.5, ['cape','wings','angelWings','pack','quiver','jetpack','scabbard']),
      shoulders: maybe(0.35, ['pauldrons','mantle','epaulettes']),
      neck: maybe(0.4, ['scarf','pendant','choker']),
      facial: maybe(0.4, ['freckles','blush','scar','visorStripe','goatee']),
      prop: maybe(0.55, ['staff','sword','shield','lantern','book','wand'])
    };
  } else {
    next.gear = { ...(state.gear || {}) };
  }
  return next;
}

// Non-destructive expression overlay on eye/mouth/brow meshes; pivots around each mesh's geometry center.
export function applyExpression(group, expressionKey = 'neutral', blink = 0) {
  if (!group) return;
  const ex = EXPRESSION_PRESETS[expressionKey] || EXPRESSION_PRESETS.neutral;
  const eyeClose = Math.max(0, Math.min(1, blink));
  group.traverse(m => {
    if (!m.isMesh) return;
    if (!/^(Eye|Iris|Pupil|Catchlight|Mouth|Expressive brow)$/.test(m.name)) return;
    if (!m.userData.exprRest) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      const center = bb ? { x: (bb.min.x + bb.max.x) / 2, y: (bb.min.y + bb.max.y) / 2, z: (bb.min.z + bb.max.z) / 2 } : { x: 0, y: 0, z: 0 };
      m.userData.exprRest = {
        pos: m.position.clone(),
        scale: m.scale.clone(),
        rot: m.rotation.clone(),
        cx: center.x,
        cy: center.y,
        cz: center.z
      };
    }
    const r = m.userData.exprRest;
    const worldCx = r.pos.x + r.cx * r.scale.x;
    m.position.copy(r.pos);
    m.scale.copy(r.scale);
    m.rotation.copy(r.rot);
    if (m.name === 'Eye' || m.name === 'Iris' || m.name === 'Pupil' || m.name === 'Catchlight') {
      const sideKey = worldCx >= 0 ? ex.leftEyeY : ex.rightEyeY;
      const openFactor = Math.max(0.08, ex.eyeScaleY * sideKey * (1 - eyeClose * 0.92));
      m.scale.set(r.scale.x * ex.eyeScaleX, r.scale.y * openFactor, r.scale.z);
      if (m.name === 'Catchlight' && openFactor < 0.35) m.visible = false;
      else m.visible = true;
    } else if (m.name === 'Mouth') {
      const sx = ex.mouthScaleX, sy = ex.mouthScaleY;
      m.scale.set(r.scale.x * sx, r.scale.y * sy, r.scale.z);
      m.rotation.z = r.rot.z + ex.mouthTilt;
      // Keep geometry-baked mouth tubes centered at their lip midpoint instead of scaling toward world origin.
      m.position.x = r.pos.x + r.cx * r.scale.x * (1 - sx);
      m.position.y = r.pos.y + r.cy * r.scale.y * (1 - sy) + ex.mouthY;
    } else if (m.name === 'Expressive brow') {
      const s = worldCx >= 0 ? -1 : 1;
      m.rotation.z = r.rot.z + s * ex.browTilt;
    }
  });
  applyQuadMorphExpression(group, expressionKey);
}

// Rebind an assembled character group to the shared 16-bone skeleton for live pose preview.
// Rest pose ('apose') keeps the original group untouched for zero-overhead sculpting & export.
export function poseCharacterGroup(THREE, sourceGroup, state, poseKey = 'apose') {
  const pose = POSE_PRESETS[poseKey];
  if (!pose || poseKey === 'apose') return sourceGroup;
  const srcClone = sourceGroup;
  srcClone.updateMatrixWorld(true);
  const root = new THREE.Group();
  root.name = 'PosedCharacterPreview';
  const { bones, segments } = buildCharacterSkeleton(THREE, root, state, 1, 0);
  const boneIndex = new Map(bones.map((b, i) => [b.name, i]));
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const factor = state.params.height / 5.2;
  const scaleMat = new THREE.Matrix4().makeScale(1, 1, 1);

  srcClone.traverse(m => {
    if (!m.isMesh) return;
    const geometry = m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(scaleMat);
    const binding = classifyCharacterMesh(m);
    const rigidIdx = binding.mode === 'head' ? boneIndex.get('Head') : binding.mode === 'bone' ? boneIndex.get(binding.bone) : undefined;
    const pos = geometry.attributes.position;
    const indices = new Uint16Array(pos.count * 4);
    const weights = new Float32Array(pos.count * 4);
    const v = new THREE.Vector3(), closest = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      let ranked;
      if (rigidIdx !== undefined) {
        ranked = [[rigidIdx, 1]];
      } else {
        v.fromBufferAttribute(pos, i);
        ranked = segments.map((line, j) => {
          line.closestPointToPoint(v, true, closest);
          return [j, 1 / Math.pow(Math.max(0.06 * factor, v.distanceTo(closest)), 4)];
        }).sort((a, b) => b[1] - a[1]).slice(0, 4);
      }
      const sum = ranked.reduce((a, b) => a + b[1], 0) || 1;
      for (let j = 0; j < 4; j++) {
        indices[i * 4 + j] = ranked[j]?.[0] ?? 0;
        weights[i * 4 + j] = (ranked[j]?.[1] ?? 0) / sum;
      }
    }
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    const material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone();
    const skinned = new THREE.SkinnedMesh(geometry, material);
    skinned.name = m.name;
    skinned.castShadow = true;
    skinned.receiveShadow = true;
    skinned.userData.bind = binding;
    if (m.userData.exprRest) skinned.userData.exprRest = { pos: m.userData.exprRest.pos.clone(), scale: m.userData.exprRest.scale.clone(), rot: m.userData.exprRest.rot.clone() };
    if (m.morphTargetDictionary && m.morphTargetInfluences) {
      skinned.morphTargetDictionary = { ...m.morphTargetDictionary };
      skinned.morphTargetInfluences = [...m.morphTargetInfluences];
    }
    root.add(skinned);
    skinned.bind(skeleton);
  });

  for (const [boneName, [rx, ry, rz]] of Object.entries(pose.bones)) {
    const b = bones[boneIndex.get(boneName)];
    if (b) b.rotation.set(rx, ry, rz);
  }
  root.userData.characterHeight = srcClone.userData.characterHeight;
  root.userData.posedSkeleton = skeleton;
  root.userData.poseKey = poseKey;
  root.userData.hairSimulation = srcClone.userData.hairSimulation;
  return root;
}
