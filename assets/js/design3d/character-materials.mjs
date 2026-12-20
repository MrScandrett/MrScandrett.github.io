// Procedural Canvas2D PBR textures, surface finish presets & custom eye shader maps.
// Safe in headless Node (skips CanvasTexture creation when `document` is unavailable).
export const SKIN_FINISHES = {
  natural: { label: 'Natural skin', roughness: 0.56, metalness: 0, clearcoat: 0.04, envMapIntensity: 0.48 },
  dewy: { label: 'Dewy / fresh', roughness: 0.34, metalness: 0, clearcoat: 0.28, envMapIntensity: 0.72 },
  matte: { label: 'Matte / stylized', roughness: 0.84, metalness: 0, clearcoat: 0, envMapIntensity: 0.25 },
  porcelain: { label: 'Porcelain doll', roughness: 0.24, metalness: 0.02, clearcoat: 0.6, envMapIntensity: 0.85 },
  metallic: { label: 'Synth / chrome', roughness: 0.26, metalness: 0.78, clearcoat: 0.35, envMapIntensity: 1.0 }
};

export const OUTFIT_FABRICS = {
  matte: { label: 'Standard', roughness: 0.76, metalness: 0.04, bumpScale: 0, repeat: 1 },
  weave: { label: 'Woven cloth', roughness: 0.86, metalness: 0, bumpScale: 0.04, repeat: 4 },
  knit: { label: 'Knit sweater', roughness: 0.92, metalness: 0, bumpScale: 0.055, repeat: 4 },
  leather: { label: 'Grain leather', roughness: 0.48, metalness: 0.05, bumpScale: 0.045, repeat: 3 },
  silk: { label: 'Satin silk', roughness: 0.28, metalness: 0.14, bumpScale: 0.018, repeat: 3 },
  scales: { label: 'Dragon scales', roughness: 0.36, metalness: 0.24, bumpScale: 0.075, repeat: 4 },
  brushed: { label: 'Brushed alloy', roughness: 0.3, metalness: 0.82, bumpScale: 0.028, repeat: 2 }
};

export const EYE_STYLES = {
  natural: { label: 'Natural iris' },
  bright: { label: 'Anime bright' },
  slit: { label: 'Feline slit' },
  star: { label: 'Starlight' },
  ring: { label: 'Cyber ring' },
  glow: { label: 'Arcane glow' }
};

const surfaceCache = new Map();
const irisCache = new Map();

function seededNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexParts(hex) {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#3a2a20';
  const n = parseInt(clean.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shiftHex(hex, factor) {
  const [r, g, b] = hexParts(hex);
  const c = v => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

function makeTexture(THREE, canvas, repeat = 1, isColor = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getSurfaceBumpMap(THREE, fabricKey) {
  if (typeof document === 'undefined' || fabricKey === 'matte' || !OUTFIT_FABRICS[fabricKey]) return null;
  if (surfaceCache.has(fabricKey)) return surfaceCache.get(fabricKey);
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = seededNoise(fabricKey.length * 1337 + fabricKey.charCodeAt(0) * 97);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (fabricKey === 'weave') {
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const alt = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = alt ? '#b8b8b8' : '#585858';
        ctx.fillRect(x, y, 7, 3);
        ctx.fillStyle = alt ? '#5a5a5a' : '#b2b2b2';
        ctx.fillRect(x + 4, y + 4, 3, 7);
      }
    }
  } else if (fabricKey === 'knit') {
    ctx.strokeStyle = '#cfcfcf';
    ctx.lineWidth = 2.6;
    for (let y = 0; y < size + 16; y += 16) {
      for (let x = 0; x < size + 16; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 6);
        ctx.lineTo(x, y + 5);
        ctx.lineTo(x + 6, y - 6);
        ctx.stroke();
      }
    }
  } else if (fabricKey === 'leather') {
    for (let i = 0; i < 420; i++) {
      const x = rng() * size, y = rng() * size, r = 2 + rng() * 5;
      ctx.fillStyle = rng() > 0.45 ? 'rgba(205,205,205,0.28)' : 'rgba(40,40,40,0.34)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(25,25,25,0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      const x = rng() * size, y = rng() * size;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (rng() - 0.5) * 40, y + (rng() - 0.5) * 40, x + (rng() - 0.5) * 60, y + (rng() - 0.5) * 60);
      ctx.stroke();
    }
  } else if (fabricKey === 'scales') {
    for (let row = 0; row < 8; row++) {
      const y = row * 16;
      const offset = (row % 2) * 16;
      for (let col = -1; col < 5; col++) {
        const x = col * 32 + offset;
        const grad = ctx.createRadialGradient(x, y - 4, 2, x, y, 18);
        grad.addColorStop(0, '#eaeaea');
        grad.addColorStop(0.75, '#8a8a8a');
        grad.addColorStop(1, '#262626');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 17, 0, Math.PI);
        ctx.fill();
      }
    }
  } else if (fabricKey === 'brushed') {
    for (let y = 0; y < size; y++) {
      const tone = 100 + Math.round(rng() * 58);
      ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else if (fabricKey === 'silk') {
    for (let y = 0; y < size; y++) {
      const wave = 128 + Math.round(Math.sin(y / size * Math.PI * 8) * 18);
      ctx.fillStyle = `rgb(${wave},${wave},${wave})`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const tex = makeTexture(THREE, canvas, OUTFIT_FABRICS[fabricKey].repeat, false);
  surfaceCache.set(fabricKey, tex);
  return tex;
}

export function getIrisTexture(THREE, irisHex, eyeStyle = 'natural') {
  if (typeof document === 'undefined') return null;
  const key = `${irisHex}:${eyeStyle}`;
  if (irisCache.has(key)) return irisCache.get(key);
  const size = 256;
  const cx = size / 2, cy = size / 2, R = size * 0.46;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Outer sclera edge blending into a dark limbal ring
  ctx.fillStyle = '#0d1014';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, R * 0.12, cx, cy, R);
  if (eyeStyle === 'glow') {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, shiftHex(irisHex, 1.65));
    grad.addColorStop(0.85, irisHex);
    grad.addColorStop(1, shiftHex(irisHex, 0.35));
  } else if (eyeStyle === 'bright') {
    grad.addColorStop(0, shiftHex(irisHex, 1.55));
    grad.addColorStop(0.55, irisHex);
    grad.addColorStop(0.88, shiftHex(irisHex, 0.55));
    grad.addColorStop(1, '#101620');
  } else {
    grad.addColorStop(0, shiftHex(irisHex, 1.35));
    grad.addColorStop(0.35, irisHex);
    grad.addColorStop(0.82, shiftHex(irisHex, 0.62));
    grad.addColorStop(1, '#111318');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers
  const rng = seededNoise(hexParts(irisHex).reduce((a, b) => a + b * 31, 7));
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(255,255,255,${0.08 + rng() * 0.14})` : `rgba(0,0,0,${0.12 + rng() * 0.18})`;
    ctx.lineWidth = 1.5 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 0.28, Math.sin(a) * R * 0.28);
    ctx.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
    ctx.stroke();
  }

  // Cyber ring detail
  if (eyeStyle === 'ring') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = shiftHex(irisHex, 1.75);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Pupil shape
  ctx.fillStyle = eyeStyle === 'glow' ? '#e8fbff' : '#0b0907';
  if (eyeStyle === 'slit') {
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.16, R * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (eyeStyle === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? R * 0.56 : R * 0.18;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = '#fff5cc';
    ctx.fill();
  } else if (eyeStyle === 'glow') {
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, R * (eyeStyle === 'bright' ? 0.36 : 0.32), 0, Math.PI * 2);
    ctx.fill();
  }

  // Specular highlights baked into anime bright style
  if (eyeStyle === 'bright' || eyeStyle === 'star') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(-R * 0.32, -R * 0.32, R * 0.18, R * 0.13, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(R * 0.28, R * 0.34, R * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = makeTexture(THREE, canvas, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  irisCache.set(key, tex);
  return tex;
}

// Planar-map front-facing sphere vertices onto [0, 1] UVs so the iris texture faces +Z sharply.
function applyFrontPlanarUv(geometry) {
  if (!geometry?.attributes?.position) return;
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const cx = (bb.min.x + bb.max.x) / 2;
  const cy = (bb.min.y + bb.max.y) / 2;
  const rx = Math.max(1e-5, (bb.max.x - bb.min.x) / 2);
  const ry = Math.max(1e-5, (bb.max.y - bb.min.y) / 2);
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = Math.max(0, Math.min(1, 0.5 + (pos.getX(i) - cx) / (rx * 2)));
    uv[i * 2 + 1] = Math.max(0, Math.min(1, 0.5 + (pos.getY(i) - cy) / (ry * 2)));
  }
  const BufferAttr = geometry.attributes.position.constructor;
  geometry.setAttribute('uv', new BufferAttr(uv, 2));
}

export function applyCharacterMaterials(THREE, group, state, colors = {}) {
  if (!group) return;
  const matState = state.materials || {};
  const skin = SKIN_FINISHES[matState.skinFinish] || SKIN_FINISHES.natural;
  const fabricKey = OUTFIT_FABRICS[matState.outfitFabric] ? matState.outfitFabric : 'matte';
  const fabric = OUTFIT_FABRICS[fabricKey];
  const metalWear = Math.max(0, Math.min(1, Number(matState.metalWear ?? 0.25)));
  const eyeStyle = EYE_STYLES[matState.eyeStyle] ? matState.eyeStyle : 'natural';
  const emissiveBoost = Math.max(0, Math.min(1, Number(matState.emissiveAccent ?? 0.45)));
  const irisHex = colors.iris || '#3a2a20';
  const bumpMap = getSurfaceBumpMap(THREE, fabricKey);
  const irisMap = getIrisTexture(THREE, irisHex, eyeStyle);

  const clothRe = /jacket|cape|scarf|beanie|tunic|pocket|sleeve|thigh|shin|torso|mantle|epaulette|bedroll|pack flap|wing|shield face|spellbook cover|tailored/i;
  const metalRe = /armor|breastplate|shoulder guard|back collar|pauldron|bracer|knee|buckle|crown|blade|sword|tip|guard|boss|lantern cap|lantern base|jetpack|toe guard|fastener|joint|hinge|socket|frame|rim|inlay|chain|stud|clasp|cradle/i;
  const glowRe = /visor|halo|crystal|wand tip|lantern core|thruster glow|crown gem|pendant gem|module indicator/i;
  const bodyRe = /^(Humanoid template|Head|Continuous mascot body|Sculpted mascot head|Block head|Block torso|Mouth|Elf ear|Neck)$/;

  group.traverse(m => {
    if (!m.isMesh || !m.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (m.name === 'Iris') {
        if (irisMap) {
          applyFrontPlanarUv(m.geometry);
          mat.color.set('#ffffff');
          mat.map = irisMap;
        } else {
          mat.color.set(irisHex);
        }
        mat.roughness = 0.14;
        mat.metalness = 0;
        if (eyeStyle === 'glow' || eyeStyle === 'ring') {
          mat.emissive.set(irisHex);
          mat.emissiveIntensity = 0.35 + emissiveBoost * 1.15;
        } else {
          mat.emissive.set(0x000000);
          mat.emissiveIntensity = 0;
        }
        mat.needsUpdate = true;
      } else if (m.name === 'Pupil') {
        m.visible = !irisMap;
      } else if (m.name === 'Eye') {
        mat.roughness = 0.12;
        if ('clearcoat' in mat) mat.clearcoat = 1;
      } else if (glowRe.test(m.name)) {
        if (mat.emissive) {
          if (mat.emissive.getHex() === 0) mat.emissive.copy(mat.color);
          mat.emissiveIntensity = 0.25 + emissiveBoost * 1.4;
        }
      } else if (metalRe.test(m.name)) {
        mat.roughness = 0.16 + metalWear * 0.56;
        mat.metalness = 0.92 - metalWear * 0.28;
        if (bumpMap && m.geometry.attributes.uv && metalWear > 0.05) {
          mat.bumpMap = bumpMap;
          mat.bumpScale = 0.015 + metalWear * 0.03;
        } else {
          mat.bumpMap = null;
        }
        mat.needsUpdate = true;
      } else if (clothRe.test(m.name)) {
        mat.roughness = fabric.roughness;
        mat.metalness = fabric.metalness;
        if (bumpMap && m.geometry.attributes.uv) {
          mat.bumpMap = bumpMap;
          mat.bumpScale = fabric.bumpScale;
        } else {
          mat.bumpMap = null;
        }
        mat.needsUpdate = true;
      } else if (bodyRe.test(m.name)) {
        mat.roughness = skin.roughness;
        mat.metalness = skin.metalness;
        mat.envMapIntensity = skin.envMapIntensity;
        if ('clearcoat' in mat) mat.clearcoat = skin.clearcoat;
        mat.needsUpdate = true;
      }
      // Snapshot updated base color so Silhouette inspection toggles cleanly
      mat.userData.studioColor = mat.color.getHex();
      mat.userData.studioRoughness = mat.roughness;
      mat.userData.studioMetalness = mat.metalness;
    }
  });
}

export function disposeCharacterMaterialCache() {
  for (const t of surfaceCache.values()) t.dispose();
  surfaceCache.clear();
  for (const t of irisCache.values()) t.dispose();
  irisCache.clear();
}
