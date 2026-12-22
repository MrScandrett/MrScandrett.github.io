/**
 * Interactive Three.js analog machine visualizers for Cryptography & The Enigma.
 * Uses the repo's pinned assets/vendor/three-bundle.min.js and sim-kit-three.mjs.
 * Provides lazy, demand-driven WebGL scenes for all four studio machines:
 *   - createEnigma3D(canvas)  : Walnut & brass 3-rotor cutaway with UKW reflector & live signal arcs
 *   - createCaesar3D(canvas)  : Beveled Alberti-style brass & verdigris cipher disk on oiled walnut
 *   - createBombe3D(canvas)   : Bletchley Park 3x3 Turing-Welchman Bombe drum rack & relay lamp
 *   - createRsa3D(canvas)     : Meshing prime gears, modular clock padlock, telegraph rail & caliper
 */

import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ROTOR_NOTCH_IDX = { I: 16, II: 4, III: 21, IV: 9, V: 25 };

const prefersReducedMotion = () =>
  Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

export function hasWebGL() {
  try {
    const probe = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext
      && (probe.getContext('webgl2') || probe.getContext('webgl') || probe.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

/* --------------------------------------------------------------------------
 * Historical Procedural Equirectangular Skyboxes & PMREM Reflections
 * -------------------------------------------------------------------------- */

function makeHistoricalSkyboxTexture(kind) {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  if (kind === 'enigma') {
    // WWII Field Radio Bunker / Signal Room
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#181a14');
    wall.addColorStop(0.28, '#282c21');
    wall.addColorStop(0.62, '#303428');
    wall.addColorStop(0.7, '#221a12');
    wall.addColorStop(1, '#140f0a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Concrete / riveted steel bunker bulkhead panels
    for (let x = 0; x < w; x += 128) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 4, h * 0.68);
      ctx.fillStyle = 'rgba(220,210,175,0.05)';
      ctx.fillRect(x + 4, 0, 2, h * 0.68);
      // Rivet dots
      ctx.fillStyle = 'rgba(18,20,14,0.55)';
      for (let ry = 40; ry < h * 0.64; ry += 56) {
        ctx.beginPath();
        ctx.arc(x + 12, ry, 2.2, 0, Math.PI * 2);
        ctx.arc(x + 120, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Horizontal steel conduit pipes & dark wainscot rail
    ctx.fillStyle = 'rgba(20,22,18,0.65)';
    ctx.fillRect(0, h * 0.16, w, 10);
    ctx.fillStyle = 'rgba(170,162,130,0.12)';
    ctx.fillRect(0, h * 0.16, w, 2);
    ctx.fillStyle = '#3b2919';
    ctx.fillRect(0, h * 0.65, w, 12);

    // Framed tactical map board on rear wall
    ctx.fillStyle = '#5a432b';
    ctx.fillRect(w * 0.36, h * 0.25, 190, 120);
    ctx.fillStyle = '#cfc29f';
    ctx.fillRect(w * 0.36 + 7, h * 0.25 + 7, 176, 106);
    ctx.strokeStyle = 'rgba(72,62,48,0.35)';
    ctx.lineWidth = 1.5;
    for (let gx = 0; gx < 5; gx += 1) {
      ctx.beginPath();
      ctx.moveTo(w * 0.36 + 15 + gx * 36, h * 0.25 + 7);
      ctx.lineTo(w * 0.36 + 15 + gx * 36, h * 0.25 + 113);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,48,34,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.36 + 24, h * 0.25 + 88);
    ctx.quadraticCurveTo(w * 0.36 + 90, h * 0.25 + 32, w * 0.36 + 160, h * 0.25 + 62);
    ctx.stroke();

    // Subtle glowing green radio dial silhouette on side wall
    const radGlow = ctx.createRadialGradient(w * 0.68, h * 0.44, 4, w * 0.68, h * 0.44, 52);
    radGlow.addColorStop(0, 'rgba(74, 222, 128, 0.32)');
    radGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = radGlow;
    ctx.fillRect(w * 0.62, h * 0.34, 120, 110);
    ctx.fillStyle = '#181c19';
    ctx.fillRect(w * 0.655, h * 0.39, 54, 46);
    ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
    ctx.beginPath();
    ctx.arc(w * 0.682, h * 0.435, 9, 0, Math.PI * 2);
    ctx.fill();

    // Overhead warm enamel gooseneck lamp pool
    const lamp = ctx.createRadialGradient(w * 0.5, h * 0.14, 10, w * 0.5, h * 0.36, 360);
    lamp.addColorStop(0, 'rgba(255, 224, 150, 0.62)');
    lamp.addColorStop(0.28, 'rgba(245, 184, 65, 0.22)');
    lamp.addColorStop(1, 'rgba(20, 18, 12, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);

    // Subtle bulb specular dot directly overhead for brass reflection
    ctx.fillStyle = 'rgba(255, 248, 214, 0.9)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.12, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'caesar') {
    // Roman Commander's Field Tent (praetorium)
    const canvasGrad = ctx.createLinearGradient(0, 0, 0, h);
    canvasGrad.addColorStop(0, '#6e2d21'); // crimson tent roof
    canvasGrad.addColorStop(0.22, '#8b432b');
    canvasGrad.addColorStop(0.32, '#c8ab7b'); // sunlit parchment canvas wall
    canvasGrad.addColorStop(0.62, '#b08f5f');
    canvasGrad.addColorStop(0.69, '#3d2818'); // cedar table / floor
    canvasGrad.addColorStop(1, '#1d120a');
    ctx.fillStyle = canvasGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle canvas drapery pleats & vertical seams
    for (let x = 0; x < w; x += 64) {
      const shade = (x / 64) % 2 === 0 ? 'rgba(42,20,8,0.14)' : 'rgba(255,235,190,0.08)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, 0, 32, h * 0.68);
    }

    // Gold decorative border frieze under canopy
    ctx.fillStyle = '#5a2118';
    ctx.fillRect(0, h * 0.28, w, 24);
    ctx.fillStyle = 'rgba(232,188,88,0.52)';
    for (let x = 0; x < w; x += 36) {
      ctx.fillRect(x + 6, h * 0.28 + 6, 20, 4);
      ctx.fillRect(x + 6, h * 0.28 + 14, 10, 4);
    }

    // Warm Mediterranean dusk opening along rear flap (soft golden sky & distant hills)
    const flap = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.65);
    flap.addColorStop(0, '#506f96');
    flap.addColorStop(0.55, '#c9935f');
    flap.addColorStop(1, '#7c5334');
    ctx.fillStyle = flap;
    ctx.fillRect(w * 0.39, h * 0.33, 220, h * 0.33);
    // Distant hills silhouette
    ctx.fillStyle = '#4f3828';
    ctx.beginPath();
    ctx.moveTo(w * 0.39, h * 0.66);
    ctx.quadraticCurveTo(w * 0.45, h * 0.54, w * 0.52, h * 0.6);
    ctx.quadraticCurveTo(w * 0.56, h * 0.51, w * 0.39 + 220, h * 0.62);
    ctx.lineTo(w * 0.39 + 220, h * 0.66);
    ctx.closePath();
    ctx.fill();

    // Cedar tent poles flanking the opening
    ctx.fillStyle = '#432714';
    ctx.fillRect(w * 0.39 - 16, 0, 18, h * 0.72);
    ctx.fillRect(w * 0.39 + 218, 0, 18, h * 0.72);

    // Oil lamp warm golden sun-bounce overhead
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.22, 12, w * 0.5, h * 0.4, 340);
    glow.addColorStop(0, 'rgba(255, 232, 175, 0.58)');
    glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  } else if (kind === 'bombe') {
    // Bletchley Park Hut 6 Codebreaking Room
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a2e26'); // timber rafters
    grad.addColorStop(0.24, '#595f4f'); // wartime cream-olive wall
    grad.addColorStop(0.54, '#646958');
    grad.addColorStop(0.55, '#3b3c32'); // lower wainscoting
    grad.addColorStop(0.7, '#292117'); // wooden floorboards
    grad.addColorStop(1, '#18120c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Tongue-and-groove vertical timber planks on wainscoting
    for (let x = 0; x < w; x += 24) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, h * 0.54, 2, h * 0.16);
    }

    // Blacked-out mullion window panes with dim English slate-blue twilight edge
    [w * 0.14, w * 0.72].forEach((wx) => {
      ctx.fillStyle = '#252922';
      ctx.fillRect(wx - 8, h * 0.24 - 8, 136, 136);
      ctx.fillStyle = '#202b38';
      ctx.fillRect(wx, h * 0.24, 120, 120);
      // Soft twilight sliver along bottom glass
      ctx.fillStyle = 'rgba(130, 165, 205, 0.24)';
      ctx.fillRect(wx, h * 0.24 + 86, 120, 34);
      // Mullion crossbars
      ctx.fillStyle = '#31342b';
      ctx.fillRect(wx + 57, h * 0.24, 6, 120);
      ctx.fillRect(wx, h * 0.24 + 57, 120, 6);
    });

    // Overhead exposed steel ceiling beams
    ctx.fillStyle = '#242720';
    for (let bx = 0; bx < w; bx += 200) {
      ctx.fillRect(bx, 0, 16, h * 0.22);
    }

    // Subtle green-shaded enamel work lamps casting warm light cones
    [w * 0.36, w * 0.64].forEach((lx) => {
      const cone = ctx.createRadialGradient(lx, h * 0.17, 6, lx, h * 0.36, 220);
      cone.addColorStop(0, 'rgba(255, 232, 168, 0.62)');
      cone.addColorStop(0.35, 'rgba(235, 192, 102, 0.2)');
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.fillRect(lx - 220, 0, 440, h);

      ctx.fillStyle = '#1b4738';
      ctx.beginPath();
      ctx.arc(lx, h * 0.17, 22, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath();
      ctx.arc(lx, h * 0.18, 7, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // 1970s MIT Cryptography Lab & Chalkboard
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2e3336'); // acoustic ceiling
    grad.addColorStop(0.2, '#4a4e50'); // beige-grey cinderblock wall
    grad.addColorStop(0.68, '#3b3228'); // oak desk trim
    grad.addColorStop(1, '#181410');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Wide muted slate-green chalkboard directly behind the RSA vault
    const bx = w * 0.2;
    const by = h * 0.34;
    const bw = w * 0.6;
    const bh = h * 0.3;
    ctx.fillStyle = '#6c4f2d';
    ctx.fillRect(bx - 8, by - 8, bw + 16, bh + 16);
    const board = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    board.addColorStop(0, '#203831');
    board.addColorStop(0.5, '#25423a');
    board.addColorStop(1, '#1b302a');
    ctx.fillStyle = board;
    ctx.fillRect(bx, by, bw, bh);

    // Subtle chalk smudge dust
    for (let i = 0; i < 6; i += 1) {
      const smudge = ctx.createRadialGradient(
        bx + bw * (0.15 + i * 0.14), by + bh * (0.4 + (i % 2) * 0.2), 4,
        bx + bw * (0.15 + i * 0.14), by + bh * (0.4 + (i % 2) * 0.2), 90,
      );
      smudge.addColorStop(0, 'rgba(235, 244, 238, 0.08)');
      smudge.addColorStop(1, 'rgba(235, 244, 238, 0)');
      ctx.fillStyle = smudge;
      ctx.fillRect(bx, by, bw, bh);
    }

    // Crisp chalk equations visible above the gears/clock along the top chalkboard band
    ctx.fillStyle = 'rgba(238, 246, 240, 0.48)';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('N = p · q', bx + 26, by + 34);
    ctx.fillText('φ(N) = (p−1)(q−1)', bx + 26, by + 66);
    ctx.font = 'italic 25px Georgia, serif';
    ctx.fillText('C ≡ Mᵉ  (mod N)', bx + bw * 0.37, by + 36);
    ctx.fillText('M ≡ Cᵈ  (mod N)', bx + bw * 0.37, by + 68);
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('e · d ≡ 1  (mod φ(N))', bx + bw * 0.69, by + 48);

    // Warm fluorescent & oak desk lamp highlights overhead
    const light = ctx.createRadialGradient(w * 0.5, h * 0.14, 18, w * 0.5, h * 0.34, 380);
    light.addColorStop(0, 'rgba(244, 248, 255, 0.42)');
    light.addColorStop(0.4, 'rgba(245, 212, 148, 0.14)');
    light.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(248, 252, 255, 0.72)';
    ctx.fillRect(w * 0.35, h * 0.08, w * 0.3, 14);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function applyHistoricalEnvironment(scene, _renderer, kind, fogColor, fogNear, fogFar) {
  const skyTex = makeHistoricalSkyboxTexture(kind);
  // Inverted sky dome renders instantaneously across WebGL/SwiftShader with zero cubemap conversion.
  skyTex.mapping = THREE.UVMapping;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(18, 28, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -10;
  // Rotate dome so the hero room feature (map/flap/chalkboard/windows) faces the default camera.
  dome.rotation.y = Math.PI * 0.5;
  scene.add(dome);
  scene.background = new THREE.Color(fogColor ?? 0x181410);
  if (fogColor !== undefined) {
    scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  }
  return skyTex;
}

/** Smooth cubic ease-in-out camera tween controller shared across all 4 3D machines. */
function makeCameraAnimator(camera, controls) {
  let anim = null;
  controls.addEventListener('start', () => {
    // Immediately yield to user dragging so camera never fights them.
    anim = null;
  });
  return {
    go(pos, target, durationSec = 1.1) {
      const toPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
      const toTarget = new THREE.Vector3(target[0], target[1], target[2]);
      if (prefersReducedMotion() || durationSec <= 0.01) {
        camera.position.copy(toPos);
        controls.target.copy(toTarget);
        controls.update();
        anim = null;
        return;
      }
      anim = {
        fromPos: camera.position.clone(),
        toPos,
        fromTarget: controls.target.clone(),
        toTarget,
        t: 0,
        dur: Math.max(0.15, durationSec),
      };
    },
    cancel() {
      anim = null;
    },
    step(dt) {
      if (!anim) return false;
      anim.t = Math.min(1, anim.t + dt / anim.dur);
      const u = anim.t;
      const ease = u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
      camera.position.lerpVectors(anim.fromPos, anim.toPos, ease);
      controls.target.lerpVectors(anim.fromTarget, anim.toTarget, ease);
      if (anim.t >= 1) anim = null;
      return true;
    },
    isActive() {
      return Boolean(anim);
    },
  };
}

/* --------------------------------------------------------------------------
 * Procedural Analog Textures (zero external dependencies, crisp DPR)
 * -------------------------------------------------------------------------- */

function makeWoodTexture(width = 512, height = 256, dark = false) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = dark ? '#261810' : '#4a2e1b';
  ctx.fillRect(0, 0, width, height);

  // Layered wood grain bands
  for (let y = 0; y < height; y += 1) {
    const wave = Math.sin(y * 0.085) * 0.5 + Math.sin(y * 0.23 + 1.4) * 0.3 + Math.sin(y * 0.031) * 0.2;
    const tone = dark ? 24 + wave * 14 : 58 + wave * 26;
    const r = Math.max(12, Math.min(140, Math.round(tone * 1.28)));
    const g = Math.max(8, Math.min(100, Math.round(tone * 0.8)));
    const b = Math.max(6, Math.min(70, Math.round(tone * 0.46)));
    ctx.fillStyle = `rgba(${r},${g},${b},0.65)`;
    ctx.fillRect(0, y, width, 1);
  }
  // Fine horizontal pores
  for (let i = 0; i < 420; i += 1) {
    const x = (i * 97) % width;
    const y = (i * 53) % height;
    const len = 18 + (i % 45);
    ctx.fillStyle = dark ? 'rgba(10,5,2,0.38)' : 'rgba(28,15,8,0.28)';
    ctx.fillRect(x, y, len, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCrinkleBumpTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.floor(rand() * 90);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeKnurlBumpTexture(w = 512, h = 64) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ececec';
  ctx.lineWidth = 3;
  const step = 12;
  for (let x = -h; x < w + h; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h * 0.7, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + h * 0.7, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Generates a high-contrast wrapped alphabet band texture for Enigma rotors or Bombe drums.
 * Oriented so that UV u = 0 maps to 'A' and advancing index rotates consistently.
 */
function makeRotorBandTexture(notchIdx = 16, style = 'enigma') {
  const w = 2048;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Aged ivory enamel background
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (style === 'bombe') {
    grad.addColorStop(0, '#c2b08d');
    grad.addColorStop(0.5, '#f2ead4');
    grad.addColorStop(1, '#baa782');
  } else {
    grad.addColorStop(0, '#c8bfa9');
    grad.addColorStop(0.18, '#efe8d7');
    grad.addColorStop(0.5, '#faf6ec');
    grad.addColorStop(0.82, '#ece4d1');
    grad.addColorStop(1, '#bfb59e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle brass edge trim lines
  ctx.fillStyle = '#8b6928';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  const cellW = w / 26;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 26; i += 1) {
    const cx = i * cellW + cellW / 2;
    const isNotch = style === 'enigma' && i === notchIdx;

    if (isNotch) {
      ctx.fillStyle = 'rgba(195, 76, 38, 0.24)';
      ctx.fillRect(i * cellW + 2, 12, cellW - 4, h - 24);
      // Small red turnover marker triangle on edges
      ctx.fillStyle = '#b93822';
      ctx.beginPath();
      ctx.moveTo(cx, 26);
      ctx.lineTo(cx - 10, 10);
      ctx.lineTo(cx + 10, 10);
      ctx.closePath();
      ctx.fill();
    }

    // Divider line
    ctx.strokeStyle = 'rgba(72, 56, 32, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i * cellW, 12);
    ctx.lineTo(i * cellW, h - 12);
    ctx.stroke();

    // Engraved letter rotated +90 deg so after CylinderGeometry.rotateZ(PI/2)
    // the letter stands upright left-to-right facing the viewer.
    ctx.save();
    ctx.translate(cx, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.font = 'bold 84px "JetBrains Mono", Menlo, Consolas, monospace';
    ctx.fillStyle = isNotch ? '#7c1d12' : '#1b1610';
    ctx.fillText(ALPHABET[i], 0, 2);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeReflectorFaceTexture(label = 'UKW-B') {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  const rad = ctx.createRadialGradient(cx, cy, 20, cx, cy, s / 2);
  rad.addColorStop(0, '#4f3820');
  rad.addColorStop(0.55, '#9d7636');
  rad.addColorStop(0.85, '#c9a252');
  rad.addColorStop(1, '#6f5020');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, s, s);

  // Concentric lathe grooves
  for (let r = 36; r < 248; r += 8) {
    ctx.strokeStyle = r % 24 === 0 ? 'rgba(40,26,10,0.38)' : 'rgba(255,236,184,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Contact ring pins
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2;
    const px = cx + Math.cos(a) * 195;
    const py = cy + Math.sin(a) * 195;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d2a0d';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.font = 'bold 46px "JetBrains Mono", Menlo, monospace';
  ctx.fillStyle = '#1d1408';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy - 10);
  ctx.font = 'bold 22px "JetBrains Mono", Menlo, monospace';
  ctx.fillStyle = '#2d1e0a';
  ctx.fillText('REFLECTOR', cx, cy + 28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCaesarRingTexture({ inner = false }) {
  const s = 1024;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  ctx.clearRect(0, 0, s, s);

  // Ring base gradient
  const grad = ctx.createRadialGradient(cx, cy, inner ? 120 : 300, cx, cy, s / 2);
  if (inner) {
    grad.addColorStop(0, '#102f32');
    grad.addColorStop(0.55, '#19494d');
    grad.addColorStop(0.86, '#235e61');
    grad.addColorStop(1, '#123336');
  } else {
    grad.addColorStop(0, '#785a24');
    grad.addColorStop(0.5, '#c79f4d');
    grad.addColorStop(0.82, '#e2c170');
    grad.addColorStop(1, '#846328');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, s / 2, 0, Math.PI * 2);
  ctx.fill();

  // Brushed concentric rings
  const startR = inner ? 160 : 310;
  for (let r = startR; r < s / 2 - 4; r += 9) {
    ctx.strokeStyle = inner ? 'rgba(180,245,235,0.08)' : 'rgba(65,42,10,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Engraved decorative compass star on inner disk
  if (inner) {
    ctx.strokeStyle = 'rgba(234, 198, 114, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 290, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(234,198,114,0.28)' : 'rgba(140,225,215,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
      ctx.lineTo(cx + Math.cos(a) * 285, cy + Math.sin(a) * 285);
      ctx.stroke();
    }
  }

  // Outer engraved tick dividers + letters
  const letterR = inner ? 395 : 428;
  const tickInner = inner ? 315 : 350;
  const tickOuter = inner ? 488 : 500;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = inner
    ? 'bold 62px "JetBrains Mono", Menlo, monospace'
    : 'bold 66px "JetBrains Mono", Menlo, monospace';

  for (let i = 0; i < 26; i += 1) {
    // Tick divider between cells
    const ta = ((i - 0.5) / 26) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = inner ? 'rgba(220,248,242,0.34)' : 'rgba(55,36,8,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ta) * tickInner, cy + Math.sin(ta) * tickInner);
    ctx.lineTo(cx + Math.cos(ta) * tickOuter, cy + Math.sin(ta) * tickOuter);
    ctx.stroke();

    // Letter centered in wedge, rotated radially upright at top
    const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * letterR, cy + Math.sin(a) * letterR);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = inner
      ? (i === 0 ? '#fde68a' : '#d6faf4')
      : (i === 0 ? '#7c1d12' : '#201606');
    ctx.fillText(ALPHABET[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeClockDialTexture() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, s / 2);
  grad.addColorStop(0, '#f4ebd4');
  grad.addColorStop(0.84, '#e3d3ae');
  grad.addColorStop(1, '#aa8d56');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, s / 2, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = major ? 186 : 204;
    const r1 = 228;
    ctx.strokeStyle = major ? '#2a1d0b' : 'rgba(65,45,18,0.5)';
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.font = 'bold 26px "JetBrains Mono", Menlo, monospace';
  ctx.fillStyle = '#2a1d0b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MOD N', cx, cy + 56);
  ctx.font = 'bold 20px "JetBrains Mono", Menlo, monospace';
  ctx.fillStyle = '#7c2d12';
  ctx.fillText('0', cx, cy - 150);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeGearMesh(teeth, radius, thickness, material) {
  const shape = new THREE.Shape();
  const outer = radius + Math.min(0.11, radius * 0.16);
  const inner = radius - Math.min(0.06, radius * 0.09);
  const steps = teeth * 4;
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const phase = i % 4;
    const r = (phase === 1 || phase === 2) ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(0.12, radius * 0.34), 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function configureRenderer(renderer, constrained) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (constrained) renderer.shadowMap.autoUpdate = false;
}

function addWarmStudioLights(scene, constrained, opts = {}) {
  const hemi = new THREE.HemisphereLight(opts.skyColor ?? 0xfff3d6, opts.groundColor ?? 0x1e2526, opts.hemiIntensity ?? 0.65);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffebc2, opts.keyIntensity ?? 2.1);
  key.position.set(opts.keyX ?? 3.6, opts.keyY ?? 5.2, opts.keyZ ?? 4.8);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(constrained ? 512 : 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 18;
  const s = opts.shadowExtent ?? 4.2;
  key.shadow.camera.left = -s;
  key.shadow.camera.right = s;
  key.shadow.camera.top = s;
  key.shadow.camera.bottom = -s;
  key.shadow.bias = -0.0005;
  key.shadow.radius = 2.5;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x9bd7de, opts.fillIntensity ?? 0.72);
  fill.position.set(-4.2, 2.2, 3.0);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xf6c96c, opts.rimIntensity ?? 0.9);
  rim.position.set(-1.5, 3.5, -4.5);
  scene.add(rim);

  return { hemi, key, fill, rim };
}

/* --------------------------------------------------------------------------
 * 1. ENIGMA MACHINE 3D ROTOR BAY CUTAWAY
 * -------------------------------------------------------------------------- */

export function createEnigma3D(canvas) {
  if (!canvas || !hasWebGL()) return null;

  const { renderer, scene, camera, syncSize, constrained } = createScene(canvas, {
    THREE, fov: 32, near: 0.1, far: 40, alpha: false,
  });
  configureRenderer(renderer, constrained);
  applyHistoricalEnvironment(scene, renderer, 'enigma', 0x201e17, 7.5, 20);

  const homePos = new THREE.Vector3(0.28, 2.02, 4.42);
  const homeTarget = new THREE.Vector3(0.0, 0.14, 0.0);
  camera.position.copy(homePos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(homeTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false; // keep vertical page scrolling smooth
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.minAzimuthAngle = -Math.PI * 0.42;
  controls.maxAzimuthAngle = Math.PI * 0.42;
  controls.update();
  const camAnim = makeCameraAnimator(camera, controls);

  addWarmStudioLights(scene, constrained, { keyIntensity: 2.25, shadowExtent: 4.5 });
  const lampGlow = new THREE.PointLight(0xffb84d, 0.0, 5.0);
  lampGlow.position.set(0.3, 1.35, 1.5);
  scene.add(lampGlow);

  // Shared materials
  const walnutTex = makeWoodTexture(512, 256, false);
  const crinkleBump = makeCrinkleBumpTexture(256);
  const knurlBump = makeKnurlBumpTexture(512, 64);

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex, roughness: 0.56, metalness: 0.06,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x171c1f, bumpMap: crinkleBump, bumpScale: 0.035, roughness: 0.78, metalness: 0.35,
  });
  // Metals read warmly and brightly even without an expensive PMREM prefilter pass.
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b95c, emissive: 0x3b2608, emissiveIntensity: 0.22, roughness: 0.3, metalness: 0.76,
  });
  const knurlBrassMat = new THREE.MeshStandardMaterial({
    color: 0xd9ab4e, emissive: 0x2e1c06, emissiveIntensity: 0.18, bumpMap: knurlBump, bumpScale: 0.05, roughness: 0.36, metalness: 0.74,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xcf8048, emissive: 0x381b09, emissiveIntensity: 0.2, roughness: 0.32, metalness: 0.74,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2d6, emissive: 0x1e262b, emissiveIntensity: 0.18, roughness: 0.24, metalness: 0.8,
  });
  const bakeliteMat = new THREE.MeshStandardMaterial({
    color: 0x181513, roughness: 0.34, metalness: 0.14,
  });

  const machine = new THREE.Group();
  scene.add(machine);

  // Floor shadow catcher
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 6),
    new THREE.ShadowMaterial({ opacity: 0.32 }),
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -1.16;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  // Walnut wooden field case tray (cradling the rotor bay)
  const baseTray = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.22, 2.75), chassisMat);
  baseTray.position.y = -1.03;
  baseTray.receiveShadow = true;
  machine.add(baseTray);

  const woodLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 3.05), walnutMat);
  woodLeft.position.set(-3.14, -0.34, 0);
  woodLeft.castShadow = true;
  woodLeft.receiveShadow = true;
  machine.add(woodLeft);

  const woodRight = woodLeft.clone();
  woodRight.position.x = 3.14;
  machine.add(woodRight);

  const woodBack = new THREE.Mesh(new THREE.BoxGeometry(6.56, 1.5, 0.22), walnutMat);
  woodBack.position.set(0, -0.34, -1.42);
  woodBack.castShadow = true;
  woodBack.receiveShadow = true;
  machine.add(woodBack);

  const woodFrontLip = new THREE.Mesh(new THREE.BoxGeometry(6.56, 0.56, 0.18), walnutMat);
  woodFrontLip.position.set(0, -0.82, 1.43);
  woodFrontLip.castShadow = true;
  woodFrontLip.receiveShadow = true;
  machine.add(woodFrontLip);

  // Brass corner brackets + rivets
  const bracketGeo = new THREE.BoxGeometry(0.34, 0.28, 0.34);
  [[-3.16, 0.36, 1.42], [3.16, 0.36, 1.42], [-3.16, 0.36, -1.42], [3.16, 0.36, -1.42]].forEach(([x, y, z]) => {
    const b = new THREE.Mesh(bracketGeo, brassMat);
    b.position.set(x, y, z);
    b.castShadow = true;
    machine.add(b);
  });

  // Central machined steel axle shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 5.7, 24), steelMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0.05, 0.06, 0);
  shaft.castShadow = true;
  machine.add(shaft);

  // Axle end pillow blocks
  const pillowGeo = new THREE.BoxGeometry(0.24, 1.12, 0.62);
  [-2.62, 2.74].forEach((px) => {
    const p = new THREE.Mesh(pillowGeo, chassisMat);
    p.position.set(px, -0.4, 0);
    p.castShadow = true;
    machine.add(p);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.28, 20), brassMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(px, 0.06, 0);
    machine.add(cap);
  });

  // UKW Reflector drum on the left
  const ukwGroup = new THREE.Group();
  ukwGroup.position.set(-1.98, 0.06, 0);
  machine.add(ukwGroup);

  const ukwBody = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.56, 40), copperMat);
  ukwBody.rotation.z = Math.PI / 2;
  ukwBody.castShadow = true;
  ukwBody.receiveShadow = true;
  ukwGroup.add(ukwBody);

  const ukwFaceMat = new THREE.MeshStandardMaterial({
    map: makeReflectorFaceTexture('UKW-B'), roughness: 0.3, metalness: 0.82,
  });
  const ukwFace = new THREE.Mesh(new THREE.CircleGeometry(0.88, 36), ukwFaceMat);
  ukwFace.rotation.y = -Math.PI / 2;
  ukwFace.position.x = -0.285;
  ukwGroup.add(ukwFace);

  const ukwRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 12, 48), brassMat);
  ukwRim.rotation.y = Math.PI / 2;
  ukwRim.position.x = -0.26;
  ukwGroup.add(ukwRim);

  // Entry Stator (ETW) on the right
  const etwGroup = new THREE.Group();
  etwGroup.position.set(2.14, 0.06, 0);
  machine.add(etwGroup);
  const etwDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.32, 36), bakeliteMat);
  etwDisk.rotation.z = Math.PI / 2;
  etwDisk.castShadow = true;
  etwGroup.add(etwDisk);
  const etwRing = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.038, 12, 48), brassMat);
  etwRing.rotation.y = Math.PI / 2;
  etwGroup.add(etwRing);

  // 26 brass spring pins on ETW left face
  const pinGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8);
  pinGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2;
    const pin = new THREE.Mesh(pinGeo, brassMat);
    pin.position.set(-0.2, Math.sin(a) * 0.74, Math.cos(a) * 0.74);
    etwGroup.add(pin);
  }

  // Three Rotors (0: Left, 1: Middle, 2: Right)
  const rotorX = [-0.88, 0.18, 1.24];
  const rotorTextures = {};
  Object.keys(ROTOR_NOTCH_IDX).forEach((id) => {
    rotorTextures[id] = makeRotorBandTexture(ROTOR_NOTCH_IDX[id], 'enigma');
  });

  const rotorObjs = rotorX.map((rx, idx) => {
    const mount = new THREE.Group();
    mount.position.set(rx, 0.06, 0);
    machine.add(mount);

    const spin = new THREE.Group();
    mount.add(spin);

    // Bakelite rotor core drum
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.42, 40), bakeliteMat);
    core.rotation.z = Math.PI / 2;
    core.position.x = -0.18;
    core.castShadow = true;
    core.receiveShadow = true;
    spin.add(core);

    // Alphabet tire band (rotates with rotor position!)
    // CylinderGeometry side UV wraps around Y axis; rotating Z by PI/2 puts axis on X.
    // Let's orient letters so at angle=0, 'A' faces directly toward front-top camera viewport!
    const bandGeo = new THREE.CylinderGeometry(0.96, 0.96, 0.34, 52, 1, true);
    bandGeo.rotateZ(Math.PI / 2);
    const bandMat = new THREE.MeshStandardMaterial({
      map: rotorTextures[['I', 'II', 'III'][idx]],
      roughness: 0.46,
      metalness: 0.1,
    });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.x = -0.12;
    spin.add(band);

    // Side brass rim flanges
    const flangeGeo = new THREE.TorusGeometry(0.96, 0.032, 10, 48);
    flangeGeo.rotateY(Math.PI / 2);
    [-0.29, 0.05].forEach((fx) => {
      const fl = new THREE.Mesh(flangeGeo, brassMat);
      fl.position.x = fx;
      spin.add(fl);
    });

    // Knurled brass thumbwheel (adjacent right side of each rotor)
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.18, 48), knurlBrassMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.x = 0.24;
    wheel.castShadow = true;
    spin.add(wheel);

    // Subtle colored internal cross-wiring dots / rivets on right contact ring
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      const p = new THREE.Mesh(pinGeo, i % 5 === 0 ? copperMat : brassMat);
      p.position.set(0.35, Math.sin(a) * 0.72, Math.cos(a) * 0.72);
      spin.add(p);
    }

    // Turnover notch tab marker on flange edge
    const notchTab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.09), copperMat);
    notchTab.position.set(0.24, 1.08, 0);
    spin.add(notchTab);

    // Brass stepping pawl lever perched at rear-top of each rotor
    const pawlPivot = new THREE.Group();
    pawlPivot.position.set(rx + 0.24, 1.18, -0.78);
    machine.add(pawlPivot);
    const pawlArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.78), brassMat);
    pawlArm.position.set(0, 0, 0.34);
    pawlArm.castShadow = true;
    pawlPivot.add(pawlArm);
    const pawlTip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), steelMat);
    pawlTip.position.set(0, -0.05, 0.72);
    pawlPivot.add(pawlTip);

    // Fixed brass viewing frame bezel floating cleanly over front-top letter
    const bezel = new THREE.Group();
    bezel.position.set(rx - 0.12, 0.56, 0.91);
    bezel.rotation.x = -Math.PI * 0.32;
    machine.add(bezel);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.05), brassMat);
    topBar.position.y = 0.16;
    const botBar = topBar.clone();
    botBar.position.y = -0.16;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.05), brassMat);
    sideL.position.x = -0.19;
    const sideR = sideL.clone();
    sideR.position.x = 0.19;
    bezel.add(topBar, botBar, sideL, sideR);

    return {
      mount,
      spin,
      bandMat,
      pawlPivot,
      pawlArmMat: brassMat.clone(),
      rotorId: ['I', 'II', 'III'][idx],
      currentAngle: 0,
      targetAngle: 0,
      pawlKick: 0,
    };
  });

  // Assign independent material to each pawl arm so double-step flashes bright amber!
  rotorObjs.forEach((ro) => {
    ro.pawlPivot.children[0].material = ro.pawlArmMat;
  });

  // Rear brass crossbar supporting the pawls
  const pawlBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.4, 16), steelMat);
  pawlBar.rotation.z = Math.PI / 2;
  pawlBar.position.set(0, 1.24, -0.78);
  machine.add(pawlBar);

  // Live 3D Electrical Signal Path Tubes (Forward amber + Return teal)
  const signalGroup = new THREE.Group();
  machine.add(signalGroup);

  let fwdTubeMesh = null;
  let bwdTubeMesh = null;
  let fwdPulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe28a }),
  );
  let bwdPulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x7fffe8 }),
  );
  fwdPulse.visible = false;
  bwdPulse.visible = false;
  signalGroup.add(fwdPulse, bwdPulse);

  let fwdCurve = null;
  let bwdCurve = null;
  let signalProgress = 0; // 0..1 animation
  let signalActive = false;

  const fwdMat = new THREE.MeshStandardMaterial({
    color: 0xf5b841, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.25, metalness: 0.2,
    transparent: true, opacity: 0.92,
  });
  const bwdMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf, emissive: 0x14b8a6, emissiveIntensity: 1.5, roughness: 0.25, metalness: 0.2,
    transparent: true, opacity: 0.92,
  });

  function stageToArcPoint(x, letter, isReturn) {
    const idx = Math.max(0, ALPHABET.indexOf(letter));
    // Place arcs arching gracefully across the upper-front cutaway arc
    const spread = ((idx / 25) - 0.5) * 1.1;
    const baseAngle = isReturn ? -0.35 : 0.42;
    const a = baseAngle + spread * 0.45;
    const r = 1.17;
    return new THREE.Vector3(x, 0.06 + Math.sin(a) * r + (isReturn ? -0.05 : 0.12), Math.cos(a) * r + 0.04);
  }

  function rebuildSignalTubes(trace) {
    if (fwdTubeMesh) {
      signalGroup.remove(fwdTubeMesh);
      fwdTubeMesh.geometry.dispose();
      fwdTubeMesh = null;
    }
    if (bwdTubeMesh) {
      signalGroup.remove(bwdTubeMesh);
      bwdTubeMesh.geometry.dispose();
      bwdTubeMesh = null;
    }
    if (!trace || !trace.stages || trace.stages.length < 10) {
      fwdPulse.visible = false;
      bwdPulse.visible = false;
      signalActive = false;
      lampGlow.intensity = 0;
      return;
    }

    const st = trace.stages;
    // Forward: ETW -> R -> M -> L -> UKW
    const fwdPts = [
      stageToArcPoint(2.2, st[1], false),
      stageToArcPoint(1.24, st[2], false),
      stageToArcPoint(0.18, st[3], false),
      stageToArcPoint(-0.88, st[4], false),
      new THREE.Vector3(-1.98, 0.62, 1.05),
      new THREE.Vector3(-2.35, 0.06, 1.12),
    ];
    // Return: UKW -> L -> M -> R -> ETW
    const bwdPts = [
      new THREE.Vector3(-2.35, 0.06, 1.12),
      new THREE.Vector3(-1.98, -0.45, 1.06),
      stageToArcPoint(-0.88, st[6], true),
      stageToArcPoint(0.18, st[7], true),
      stageToArcPoint(1.24, st[8], true),
      stageToArcPoint(2.2, st[9], true),
    ];

    fwdCurve = new THREE.CatmullRomCurve3(fwdPts);
    bwdCurve = new THREE.CatmullRomCurve3(bwdPts);

    fwdTubeMesh = new THREE.Mesh(new THREE.TubeGeometry(fwdCurve, 44, 0.03, 10, false), fwdMat);
    bwdTubeMesh = new THREE.Mesh(new THREE.TubeGeometry(bwdCurve, 44, 0.03, 10, false), bwdMat);
    signalGroup.add(fwdTubeMesh, bwdTubeMesh);

    signalProgress = prefersReducedMotion() ? 1 : 0;
    signalActive = true;
    fwdPulse.visible = true;
    bwdPulse.visible = true;
    lampGlow.intensity = 2.6;
  }

  let currentReflector = 'B';
  let isActive = true;
  let rafId = null;
  let needsRender = true;
  let lastTime = performance.now();

  // Compute cylinder rotation so letter index sits dead-center inside the brass front bezel.
  // Bezel center relative to rotor axle is (dy = +0.50, dz = +0.91) -> beta = atan2(0.50, 0.91).
  const bezelAngle = Math.atan2(0.5, 0.91);
  function posToTargetAngle(posIdx) {
    const phi = ((posIdx + 0.5) / 26) * Math.PI * 2;
    return phi - bezelAngle;
  }

  function stepShortestAngle(cur, target, alpha) {
    let diff = target - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) < 0.0015 ? target : cur + diff * alpha;
  }

  function requestFrame() {
    if (!isActive || rafId !== null) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  }

  controls.addEventListener('change', () => {
    needsRender = true;
    requestFrame();
  });

  function renderLoop(now) {
    rafId = null;
    if (!isActive) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    syncSize();
    if (camAnim.step(dt)) needsRender = true;
    controls.update();

    let animating = needsRender || camAnim.isActive();
    needsRender = false;

    for (const ro of rotorObjs) {
      const next = stepShortestAngle(ro.currentAngle, ro.targetAngle, prefersReducedMotion() ? 1 : Math.min(1, dt * 11));
      if (next !== ro.currentAngle) {
        ro.currentAngle = next;
        ro.spin.rotation.x = ro.currentAngle;
        animating = true;
      }
      if (ro.pawlKick > 0.005) {
        ro.pawlKick = Math.max(0, ro.pawlKick - dt * 3.8);
        ro.pawlPivot.rotation.x = -Math.sin(ro.pawlKick * Math.PI) * 0.34;
        animating = true;
      } else {
        ro.pawlPivot.rotation.x = 0;
      }
      if (ro.pawlArmMat.emissiveIntensity > 0.01) {
        ro.pawlArmMat.emissiveIntensity = Math.max(0, ro.pawlArmMat.emissiveIntensity - dt * 1.4);
        animating = true;
      }
    }

    if (signalActive && fwdCurve && bwdCurve) {
      if (signalProgress < 1) {
        signalProgress = Math.min(1, signalProgress + dt * 1.65);
        animating = true;
      }
      const fwdT = Math.min(1, signalProgress * 1.45);
      const bwdT = Math.max(0, Math.min(1, (signalProgress - 0.32) * 1.48));
      fwdPulse.position.copy(fwdCurve.getPointAt(fwdT));
      bwdPulse.position.copy(bwdCurve.getPointAt(bwdT));
      fwdPulse.visible = signalProgress < 0.98;
      bwdPulse.visible = signalProgress > 0.32 && signalProgress < 0.99;
      lampGlow.intensity = Math.max(0.75, 2.8 * (1 - signalProgress * 0.65));
    }

    if (constrained && animating) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);

    if (animating) {
      rafId = requestAnimationFrame(renderLoop);
    }
  }

  function setState({ rotors, reflector, positions, trace, stepped, doubleStepped } = {}) {
    if (reflector && reflector !== currentReflector) {
      currentReflector = reflector;
      ukwFaceMat.map.dispose();
      ukwFaceMat.map = makeReflectorFaceTexture(`UKW-${reflector}`);
      ukwFaceMat.needsUpdate = true;
    }
    if (Array.isArray(rotors)) {
      rotors.forEach((id, i) => {
        if (rotorObjs[i] && rotorObjs[i].rotorId !== id && rotorTextures[id]) {
          rotorObjs[i].rotorId = id;
          rotorObjs[i].bandMat.map = rotorTextures[id];
          rotorObjs[i].bandMat.needsUpdate = true;
        }
      });
    }
    if (Array.isArray(positions)) {
      positions.forEach((pos, i) => {
        const ro = rotorObjs[i];
        if (!ro) return;
        ro.targetAngle = posToTargetAngle(pos);
        if (stepped && stepped[i]) ro.pawlKick = 1;
        if (doubleStepped && (i === 0 || i === 1)) {
          ro.pawlArmMat.emissive.setHex(0xf59e0b);
          ro.pawlArmMat.emissiveIntensity = 1.8;
          ro.pawlKick = 1;
        }
      });
    }
    if (trace !== undefined) {
      rebuildSignalTubes(trace);
    }
    needsRender = true;
    requestFrame();
  }

  // Initial snap & render
  setState({ rotors: ['I', 'II', 'III'], reflector: 'B', positions: [0, 0, 0], trace: null });
  rotorObjs.forEach((ro) => {
    ro.currentAngle = ro.targetAngle;
    ro.spin.rotation.x = ro.currentAngle;
  });
  renderer.shadowMap.needsUpdate = true;
  syncSize();
  renderer.render(scene, camera);

  return {
    setState,
    setActive(active) {
      isActive = Boolean(active);
      if (isActive) {
        needsRender = true;
        requestFrame();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resize() {
      if (syncSize() && isActive) {
        renderer.render(scene, camera);
      }
    },
    setCameraGoal(pos, target, durationSec = 1.1) {
      camAnim.go(pos, target, durationSec);
      needsRender = true;
      requestFrame();
    },
    resetView() {
      camAnim.go([homePos.x, homePos.y, homePos.z], [homeTarget.x, homeTarget.y, homeTarget.z], 0.7);
      needsRender = true;
      requestFrame();
    },
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
 * 2. CAESAR CIPHER 3D BRASS & VERDIGRIS DISK
 * -------------------------------------------------------------------------- */

export function createCaesar3D(canvas) {
  if (!canvas || !hasWebGL()) return null;

  const { renderer, scene, camera, syncSize, constrained } = createScene(canvas, {
    THREE, fov: 34, near: 0.1, far: 30, alpha: false,
  });
  configureRenderer(renderer, constrained);
  applyHistoricalEnvironment(scene, renderer, 'caesar', 0x61442a, 8.5, 22);

  const homePos = new THREE.Vector3(0, 5.15, 2.85);
  const homeTarget = new THREE.Vector3(0, 0.05, 0);
  camera.position.copy(homePos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(homeTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.08;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.update();
  const camAnim = makeCameraAnimator(camera, controls);

  addWarmStudioLights(scene, constrained, { keyIntensity: 2.3, shadowExtent: 3.5 });

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9af55, roughness: 0.28, metalness: 0.88 });
  const knurlMat = new THREE.MeshStandardMaterial({
    color: 0xc59a42, bumpMap: makeKnurlBumpTexture(512, 64), bumpScale: 0.05, roughness: 0.34, metalness: 0.85,
  });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x163129, roughness: 0.96, metalness: 0.0 });
  const woodTex = makeWoodTexture(512, 256, true);
  const deskMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.05 });

  // Oiled walnut desk pad + green baize coaster
  const desk = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 5.2), deskMat);
  desk.position.y = -0.22;
  desk.receiveShadow = true;
  scene.add(desk);

  const baize = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.18, 0.04, 64), feltMat);
  baize.position.y = -0.11;
  baize.receiveShadow = true;
  scene.add(baize);

  // Outer fixed brass ring body
  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 2.0, 0.2, 64), knurlMat);
  outerRim.position.y = 0.01;
  outerRim.castShadow = true;
  outerRim.receiveShadow = true;
  scene.add(outerRim);

  const outerTopMat = new THREE.MeshStandardMaterial({
    map: makeCaesarRingTexture({ inner: false }),
    roughness: 0.32,
    metalness: 0.72,
  });
  const outerFace = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.92, 64), outerTopMat);
  outerFace.rotation.x = -Math.PI / 2;
  outerFace.position.y = 0.116;
  scene.add(outerFace);

  // Inner rotating oxidized-bronze disk
  const innerGroup = new THREE.Group();
  scene.add(innerGroup);

  const innerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.33, 1.35, 0.24, 64),
    new THREE.MeshStandardMaterial({ color: 0x163d3f, roughness: 0.38, metalness: 0.62 }),
  );
  innerBody.position.y = 0.04;
  innerBody.castShadow = true;
  innerGroup.add(innerBody);

  const innerTopMat = new THREE.MeshStandardMaterial({
    map: makeCaesarRingTexture({ inner: true }),
    roughness: 0.36,
    metalness: 0.45,
  });
  const innerFace = new THREE.Mesh(new THREE.CircleGeometry(1.32, 64), innerTopMat);
  innerFace.rotation.x = -Math.PI / 2;
  innerFace.position.y = 0.166;
  innerGroup.add(innerFace);

  const innerBezel = new THREE.Mesh(new THREE.TorusGeometry(1.325, 0.028, 12, 64), brassMat);
  innerBezel.rotation.x = Math.PI / 2;
  innerBezel.position.y = 0.168;
  innerGroup.add(innerBezel);

  // Center knurled brass thumbscrew pivot
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.26, 36), knurlMat);
  knob.position.y = 0.26;
  knob.castShadow = true;
  innerGroup.add(knob);

  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 32), brassMat);
  knobCap.position.y = 0.4;
  innerGroup.add(knobCap);

  const screwSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.04, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x3b2a10, roughness: 0.7 }),
  );
  screwSlot.position.y = 0.425;
  innerGroup.add(screwSlot);

  // Ruby-amber reading index cursor frame pinned at 12 o'clock (-Z)
  const cursor = new THREE.Group();
  cursor.position.set(0, 0.22, -1.35);
  scene.add(cursor);

  const cursorBridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 1.18), brassMat);
  cursorBridge.castShadow = true;
  cursor.add(cursorBridge);

  const cursorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.06, 1.06),
    new THREE.MeshStandardMaterial({
      color: 0xf5b841, emissive: 0xd97706, emissiveIntensity: 0.45, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.1,
    }),
  );
  cursorGlass.position.y = 0.01;
  cursor.add(cursorGlass);

  // Brass anchor pin on outer ring at 12 o'clock
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 16), brassMat);
  pin.position.set(0, 0.24, -1.94);
  scene.add(pin);

  let currentAngle = (3 / 26) * Math.PI * 2;
  let targetAngle = currentAngle;
  let isActive = false;
  let rafId = null;
  let needsRender = true;
  let lastTime = performance.now();

  function requestFrame() {
    if (!isActive || rafId !== null) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  }

  controls.addEventListener('change', () => {
    needsRender = true;
    requestFrame();
  });

  function renderLoop(now) {
    rafId = null;
    if (!isActive) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    syncSize();
    if (camAnim.step(dt)) needsRender = true;
    controls.update();

    let animating = needsRender || camAnim.isActive();
    needsRender = false;
    const diff = targetAngle - currentAngle;
    if (Math.abs(diff) > 0.001) {
      currentAngle += diff * (prefersReducedMotion() ? 1 : Math.min(1, dt * 10));
      innerGroup.rotation.y = currentAngle;
      animating = true;
    } else if (currentAngle !== targetAngle) {
      currentAngle = targetAngle;
      innerGroup.rotation.y = currentAngle;
    }
    if (constrained && animating) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (animating) rafId = requestAnimationFrame(renderLoop);
  }

  innerGroup.rotation.y = currentAngle;

  return {
    setShift(shift) {
      const s = Number(shift) || 0;
      // Rotating counterclockwise (+Y) moves letter s under 12 o'clock (-Z)
      targetAngle = (s / 26) * Math.PI * 2;
      needsRender = true;
      requestFrame();
    },
    setActive(active) {
      isActive = Boolean(active);
      if (isActive) {
        needsRender = true;
        requestFrame();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resize() {
      if (syncSize() && isActive) {
        renderer.render(scene, camera);
      }
    },
    setCameraGoal(pos, target, durationSec = 1.1) {
      camAnim.go(pos, target, durationSec);
      needsRender = true;
      requestFrame();
    },
    resetView() {
      camAnim.go([homePos.x, homePos.y, homePos.z], [homeTarget.x, homeTarget.y, homeTarget.z], 0.7);
      needsRender = true;
      requestFrame();
    },
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
 * 3. BLETCHLEY BOMBE 3D DRUM BANK
 * -------------------------------------------------------------------------- */

export function createBombe3D(canvas) {
  if (!canvas || !hasWebGL()) return null;

  const { renderer, scene, camera, syncSize, constrained } = createScene(canvas, {
    THREE, fov: 35, near: 0.1, far: 30, alpha: false,
  });
  configureRenderer(renderer, constrained);
  applyHistoricalEnvironment(scene, renderer, 'bombe', 0x35392f, 7.5, 20);

  const homePos = new THREE.Vector3(0.38, 0.34, 4.68);
  const homeTarget = new THREE.Vector3(0, 0.08, -0.05);
  camera.position.copy(homePos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(homeTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.25;
  controls.maxPolarAngle = Math.PI * 0.65;
  controls.minAzimuthAngle = -Math.PI * 0.35;
  controls.maxAzimuthAngle = Math.PI * 0.35;
  controls.update();
  const camAnim = makeCameraAnimator(camera, controls);

  addWarmStudioLights(scene, constrained, { keyIntensity: 2.0, skyColor: 0xffefd0, shadowExtent: 4.0 });

  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x3b4439, bumpMap: makeCrinkleBumpTexture(256), bumpScale: 0.025, roughness: 0.66, metalness: 0.38,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.3, metalness: 0.85 });
  const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.35, metalness: 0.15 });
  const drumColors = [0x9f2c24, 0x2a666a, 0xc99636];
  const heroBandTex = makeRotorBandTexture(-1, 'bombe');

  // Vertical steel Bombe cabinet wall
  const backplate = new THREE.Mesh(new THREE.BoxGeometry(4.45, 3.05, 0.32), oliveMat);
  backplate.position.set(0, -0.05, -0.58);
  backplate.receiveShadow = true;
  scene.add(backplate);

  // Brass side trim rails & top header bar
  [-2.2, 2.2].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.12, 0.54), brassMat);
    rail.position.set(x, -0.05, -0.45);
    rail.castShadow = true;
    scene.add(rail);
  });
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.28, 0.56), oliveMat);
  headerBar.position.set(0, 1.48, -0.44);
  headerBar.castShadow = true;
  scene.add(headerBar);

  // STOP relay beacon lamp in upper header center
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.12, 24), brassMat);
  lampBase.rotation.x = Math.PI / 2;
  lampBase.position.set(0, 1.48, -0.14);
  scene.add(lampBase);

  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: 0x2c3638, emissive: 0x101819, emissiveIntensity: 0.2, roughness: 0.15, metalness: 0.1,
  });
  const lampDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), lampGlassMat);
  lampDome.position.set(0, 1.48, -0.08);
  scene.add(lampDome);

  const lampLight = new THREE.PointLight(0x22c55e, 0, 3.6);
  lampLight.position.set(0, 1.48, 0.35);
  scene.add(lampLight);

  // 3x3 bank of drums (top row = hero L/M/R letter drums!)
  const drums = [];
  const colX = [-1.25, 0, 1.25];
  const rowY = [0.68, -0.22, -1.04];

  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const g = new THREE.Group();
      g.position.set(colX[c], rowY[r], -0.22);
      scene.add(g);

      const radius = r === 0 ? 0.5 : 0.36;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: drumColors[(r + c) % drumColors.length], roughness: 0.42, metalness: 0.22,
      });
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.52, 36), bodyMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.castShadow = true;
      g.add(barrel);

      // Front knurled brass collar + bakelite face disk
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.036, 10, 40), brassMat);
      rim.position.z = 0.26;
      g.add(rim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.62, 20), bakeliteMat);
      hub.rotation.x = Math.PI / 2;
      g.add(hub);

      // Fixed top pointer needle on hero row
      if (r === 0) {
        // Vertical letter drum collar rotating around X? Better: face ring with 26 letters or drum face!
        // Use a cylinder band rotated horizontally so the active letter sits squarely front-facing
        const ringGeo = new THREE.CylinderGeometry(radius + 0.03, radius + 0.03, 0.24, 52, 1, true);
        ringGeo.rotateZ(Math.PI / 2);
        const letterRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshStandardMaterial({ map: heroBandTex, roughness: 0.42, metalness: 0.08 }),
        );
        letterRing.position.z = 0.06;
        g.add(letterRing);

        // Side brass pointer needle pointing cleanly at the upright active letter
        const needle = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 12), brassMat);
        needle.rotation.z = Math.PI / 2;
        needle.position.set(colX[c] + 0.18, rowY[r], 0.34);
        scene.add(needle);

        drums.push({ group: g, barrel, letterRing, isHero: true, col: c, angle: 0, targetAngle: 0 });
      } else {
        // Painted index stripe on secondary drums so rotation reads super clearly
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, radius * 1.45, 0.04), brassMat);
        stripe.position.z = 0.27;
        g.add(stripe);
        drums.push({ group: g, barrel, letterRing: null, isHero: false, col: c, angle: (c + r) * 0.7, targetAngle: 0 });
      }
    }
  }

  let running = false;
  let stopFound = false;
  let isActive = false;
  let rafId = null;
  let needsRender = true;
  let lastTime = performance.now();

  function requestFrame() {
    if (!isActive || rafId !== null) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  }

  controls.addEventListener('change', () => {
    needsRender = true;
    requestFrame();
  });

  function renderLoop(now) {
    rafId = null;
    if (!isActive) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    syncSize();
    if (camAnim.step(dt)) needsRender = true;
    controls.update();

    let animating = needsRender || camAnim.isActive();
    needsRender = false;

    for (const d of drums) {
      if (d.isHero) {
        if (running) {
          d.angle += dt * (d.col === 2 ? 12 : d.col === 1 ? 5.5 : 2.2);
          d.letterRing.rotation.x = d.angle;
          d.barrel.rotation.y = d.angle;
          animating = true;
        } else {
          const diff = d.targetAngle - d.angle;
          if (Math.abs(diff) > 0.002) {
            d.angle += diff * (prefersReducedMotion() ? 1 : Math.min(1, dt * 10));
            d.letterRing.rotation.x = d.angle;
            d.barrel.rotation.y = d.angle;
            animating = true;
          }
        }
      } else if (running) {
        d.angle += dt * (3.2 + (d.col * 1.4));
        d.group.rotation.z = -d.angle;
        animating = true;
      }
    }

    if (running) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.014);
      lampGlassMat.color.setHex(0xf5b841);
      lampGlassMat.emissive.setHex(0xd97706);
      lampGlassMat.emissiveIntensity = 0.7 + pulse * 0.8;
      lampLight.color.setHex(0xf5b841);
      lampLight.intensity = 1.1 + pulse * 0.6;
      animating = true;
    } else if (stopFound) {
      lampGlassMat.color.setHex(0x4ade80);
      lampGlassMat.emissive.setHex(0x16a34a);
      lampGlassMat.emissiveIntensity = 1.4;
      lampLight.color.setHex(0x4ade80);
      lampLight.intensity = 2.0;
    } else {
      lampGlassMat.color.setHex(0x2c3638);
      lampGlassMat.emissive.setHex(0x101819);
      lampGlassMat.emissiveIntensity = 0.15;
      lampLight.intensity = 0;
    }

    if (constrained && animating) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (animating) rafId = requestAnimationFrame(renderLoop);
  }

  function setHeroAngles(posStr) {
    const clean = (posStr || 'AAA').toUpperCase();
    for (const d of drums) {
      if (!d.isHero) continue;
      const idx = Math.max(0, ALPHABET.indexOf(clean[d.col] || 'A'));
      d.targetAngle = ((idx + 0.5) / 26) * Math.PI * 2;
    }
  }

  setHeroAngles('AAA');
  for (const d of drums) {
    if (d.isHero) {
      d.angle = d.targetAngle;
      d.letterRing.rotation.x = d.angle;
      d.barrel.rotation.y = d.angle;
    }
  }
  renderer.shadowMap.needsUpdate = true;

  return {
    setState({ posStr, running: isRunning, stopFound: isStop } = {}) {
      if (typeof isRunning === 'boolean') running = isRunning;
      if (typeof isStop === 'boolean') stopFound = isStop;
      if (posStr) setHeroAngles(posStr);
      needsRender = true;
      requestFrame();
    },
    setActive(active) {
      isActive = Boolean(active);
      if (isActive) {
        needsRender = true;
        requestFrame();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resize() {
      if (syncSize() && isActive) {
        renderer.render(scene, camera);
      }
    },
    setCameraGoal(pos, target, durationSec = 1.1) {
      camAnim.go(pos, target, durationSec);
      needsRender = true;
      requestFrame();
    },
    resetView() {
      camAnim.go([homePos.x, homePos.y, homePos.z], [homeTarget.x, homeTarget.y, homeTarget.z], 0.7);
      needsRender = true;
      requestFrame();
    },
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
 * 4. RSA PUBLIC-KEY VAULT: PRIME GEARS, MODULAR CLOCK & TELEGRAPH WIRE
 * -------------------------------------------------------------------------- */

export function createRsa3D(canvas) {
  if (!canvas || !hasWebGL()) return null;

  const { renderer, scene, camera, syncSize, constrained } = createScene(canvas, {
    THREE, fov: 30, near: 0.1, far: 30, alpha: false,
  });
  configureRenderer(renderer, constrained);
  applyHistoricalEnvironment(scene, renderer, 'rsa', 0x263532, 9.0, 22);

  const homePos = new THREE.Vector3(0, 1.02, 5.75);
  const homeTarget = new THREE.Vector3(0, 0.0, 0);
  camera.position.copy(homePos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(homeTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.25;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.minAzimuthAngle = -Math.PI * 0.28;
  controls.maxAzimuthAngle = Math.PI * 0.28;
  controls.update();
  const camAnim = makeCameraAnimator(camera, controls);

  addWarmStudioLights(scene, constrained, { keyIntensity: 2.15, shadowExtent: 5.5 });

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.26, metalness: 0.88 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb97442, roughness: 0.3, metalness: 0.86 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb7c2c7, roughness: 0.25, metalness: 0.9 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x0f766e, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.35 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.4 });
  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: 0x1a2024, bumpMap: makeCrinkleBumpTexture(256), bumpScale: 0.02, roughness: 0.72, metalness: 0.36,
  });

  // Ground rail plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 1.9), darkBaseMat);
  plinth.position.y = -0.88;
  plinth.receiveShadow = true;
  scene.add(plinth);

  // Brass telegraph rail spanning the whole bench
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 7.6, 16), copperMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, -0.18, 0.35);
  scene.add(rail);

  // ── STATION 1 (LEFT): Prime Gears p & q ──
  const gearP = makeGearMesh(11, 0.62, 0.16, brassMat);
  gearP.position.set(-3.12, 0.18, 0);
  scene.add(gearP);

  const gearQ = makeGearMesh(13, 0.52, 0.16, copperMat);
  gearQ.position.set(-2.06, -0.16, 0.08);
  scene.add(gearQ);

  // ── STATION 2 (CENTER): Modular Clock Dial & Public Padlock ──
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-0.22, 0.18, -0.05);
  scene.add(clockGroup);

  const clockCase = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.24, 48), brassMat);
  clockCase.rotation.x = Math.PI / 2;
  clockCase.castShadow = true;
  clockGroup.add(clockCase);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 48),
    new THREE.MeshStandardMaterial({ map: makeClockDialTexture(), roughness: 0.45, metalness: 0.05 }),
  );
  dialFace.position.z = 0.128;
  clockGroup.add(dialFace);

  const clockHandPivot = new THREE.Group();
  clockHandPivot.position.z = 0.16;
  clockGroup.add(clockHandPivot);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.58, 0.03), crimsonMat);
  hand.position.y = 0.24;
  clockHandPivot.add(hand);
  const handCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16), brassMat);
  handCap.rotation.x = Math.PI / 2;
  clockHandPivot.add(handCap);

  // Brass padlock beside clock
  const lockGroup = new THREE.Group();
  lockGroup.position.set(1.02, -0.05, 0.18);
  scene.add(lockGroup);
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.26), brassMat);
  lockBody.castShadow = true;
  lockGroup.add(lockBody);
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.29, 16), darkBaseMat);
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.y = 0.02;
  lockGroup.add(keyhole);

  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.048, 12, 24, Math.PI), steelMat);
  shackle.position.y = 0.26;
  lockGroup.add(shackle);

  // Sliding encrypted message capsule riding the telegraph rail
  const capsuleMat = new THREE.MeshStandardMaterial({
    color: 0xf5b841, emissive: 0xd97706, emissiveIntensity: 0.7, roughness: 0.22, metalness: 0.75,
  });
  const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 8, 16), capsuleMat);
  capsule.rotation.z = Math.PI / 2;
  capsule.position.set(1.02, -0.18, 0.35);
  capsule.visible = false;
  scene.add(capsule);

  // ── STATION 3 (RIGHT): Alice Private Key Cylinder & Eve Caliper ──
  const aliceGroup = new THREE.Group();
  aliceGroup.position.set(2.92, 0.06, 0);
  scene.add(aliceGroup);

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.36, 36), steelMat);
  cyl.rotation.x = Math.PI / 2;
  cyl.castShadow = true;
  aliceGroup.add(cyl);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.42, 24), tealMat);
  core.rotation.x = Math.PI / 2;
  aliceGroup.add(core);

  const keyBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.06), brassMat);
  keyBlade.position.set(0, 0, 0.24);
  core.add(keyBlade);

  // Eve's red factoring caliper arm hanging overhead on right-center
  const evePivot = new THREE.Group();
  evePivot.position.set(2.05, 0.85, 0.25);
  scene.add(evePivot);
  const eveArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), crimsonMat);
  eveArm.position.y = -0.45;
  evePivot.add(eveArm);
  const eveProbe = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 12), crimsonMat);
  eveProbe.position.y = -0.92;
  eveProbe.rotation.x = Math.PI;
  evePivot.add(eveProbe);

  let modeAnim = 'idle'; // 'idle' | 'encrypt' | 'decrypt' | 'eve'
  let animT = 0;
  let isActive = false;
  let rafId = null;
  let needsRender = true;
  let lastTime = performance.now();

  let state = { hasKeys: true, locked: false, unlocked: false, eveCracked: false };

  function requestFrame() {
    if (!isActive || rafId !== null) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  }

  controls.addEventListener('change', () => {
    needsRender = true;
    requestFrame();
  });

  function renderLoop(now) {
    rafId = null;
    if (!isActive) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    syncSize();
    if (camAnim.step(dt)) needsRender = true;
    controls.update();

    let animating = needsRender || camAnim.isActive();
    needsRender = false;

    // Gentle idle gear motion when keys exist
    if (state.hasKeys && !prefersReducedMotion()) {
      gearP.rotation.z += dt * 0.22;
      gearQ.rotation.z -= dt * 0.22 * (11 / 13);
      animating = true;
    }

    if (modeAnim !== 'idle') {
      animT = Math.min(1, animT + dt * 1.15);
      animating = true;
      if (modeAnim === 'encrypt') {
        clockHandPivot.rotation.z = -animT * Math.PI * 3.4;
        shackle.position.y = 0.26 + (1 - animT) * 0.16;
        capsule.visible = true;
        capsule.position.x = 1.02 + animT * 1.55;
        capsuleMat.color.setHex(0xf5b841);
        capsuleMat.emissive.setHex(0xd97706);
        if (animT >= 1) modeAnim = 'idle';
      } else if (modeAnim === 'decrypt') {
        core.rotation.z = -animT * Math.PI * 0.5;
        shackle.position.y = 0.26 + animT * 0.18;
        capsule.visible = true;
        capsule.position.x = 2.65;
        capsuleMat.color.setHex(0x2dd4bf);
        capsuleMat.emissive.setHex(0x0d9488);
        if (animT >= 1) modeAnim = 'idle';
      } else if (modeAnim === 'eve') {
        evePivot.rotation.z = Math.sin(animT * Math.PI * 6) * 0.42 * (1 - animT * 0.4);
        shackle.position.y = animT > 0.72 ? 0.46 : 0.26;
        capsule.visible = true;
        capsule.position.x = 1.98;
        capsuleMat.color.setHex(0xf87171);
        capsuleMat.emissive.setHex(0x991b1b);
        if (animT >= 1) modeAnim = 'idle';
      }
    } else {
      shackle.position.y = state.unlocked || state.eveCracked ? 0.44 : (state.locked ? 0.26 : 0.42);
      evePivot.rotation.z = state.eveCracked ? -0.18 : 0.35;
    }

    if (constrained && animating) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (animating) rafId = requestAnimationFrame(renderLoop);
  }

  renderer.shadowMap.needsUpdate = true;

  return {
    setState(next = {}) {
      state = { ...state, ...next };
      if (!state.locked) {
        capsule.visible = false;
        core.rotation.z = 0;
      }
      needsRender = true;
      requestFrame();
    },
    triggerEncrypt() {
      state.locked = true;
      state.unlocked = false;
      state.eveCracked = false;
      modeAnim = prefersReducedMotion() ? 'idle' : 'encrypt';
      animT = 0;
      capsule.visible = true;
      capsule.position.x = 2.57;
      needsRender = true;
      requestFrame();
    },
    triggerDecrypt() {
      state.unlocked = true;
      modeAnim = prefersReducedMotion() ? 'idle' : 'decrypt';
      animT = 0;
      needsRender = true;
      requestFrame();
    },
    triggerEve() {
      state.eveCracked = true;
      modeAnim = prefersReducedMotion() ? 'idle' : 'eve';
      animT = 0;
      needsRender = true;
      requestFrame();
    },
    setActive(active) {
      isActive = Boolean(active);
      if (isActive) {
        needsRender = true;
        requestFrame();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resize() {
      if (syncSize() && isActive) {
        renderer.render(scene, camera);
      }
    },
    setCameraGoal(pos, target, durationSec = 1.1) {
      camAnim.go(pos, target, durationSec);
      needsRender = true;
      requestFrame();
    },
    resetView() {
      camAnim.go([homePos.x, homePos.y, homePos.z], [homeTarget.x, homeTarget.y, homeTarget.z], 0.7);
      needsRender = true;
      requestFrame();
    },
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    },
  };
}
