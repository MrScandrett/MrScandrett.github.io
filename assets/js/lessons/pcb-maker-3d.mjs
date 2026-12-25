/**
 * PCB Maker Studio — Interactive 3D Board Preview (Three.js).
 * Dynamically imported when the user switches to the "3D Board" tab so the
 * 2D CAD drafting workspace stays instant on page load.
 */
import * as ThreeBundle from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  FOOTPRINTS,
  SOLDER_MASK_COLORS,
  SURFACE_FINISHES,
  getAllPads,
} from './pcb-maker-engine.js';
import { BOARD_THICKNESS, placeShell } from './pcb-maker-shell.mjs';

const { THREE, OrbitControls } = ThreeBundle;

function ledColorHex(val = '') {
  const s = String(val).toUpperCase();
  if (s.includes('BLUE')) return 0x2f8fff;
  if (s.includes('GREEN')) return 0x22e56b;
  if (s.includes('AMBER') || s.includes('YELLOW') || s.includes('ORANGE')) return 0xffb321;
  if (s.includes('WHITE')) return 0xf2f8ff;
  return 0xff3b30;
}

/** Paint crisp board face texture (solder mask + copper pour + traces + pads + silkscreen). */
function createBoardFaceTexture(project, face = 'F', powered = true) {
  const b = project.board;
  const scale = 16; // pixels per mm -> crisp silkscreen & pads
  const cw = Math.max(256, Math.min(2048, Math.round(b.width * scale)));
  const ch = Math.max(256, Math.min(2048, Math.round(b.height * scale)));
  const px = cw / b.width;
  const py = ch / b.height;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  const mask = SOLDER_MASK_COLORS.find((m) => m.id === b.solderMask) || SOLDER_MASK_COLORS[0];
  const finish = SURFACE_FINISHES.find((f) => f.id === b.finish) || SURFACE_FINISHES[0];
  const layer = face === 'F' ? 'F.Cu' : 'B.Cu';
  const silkColor = b.solderMask === 'white' ? '#1c242c' : '#f4f7f9';

  // Mirror X for bottom texture so it reads cleanly when flipped under the board
  ctx.save();
  if (face === 'B') {
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
  }

  // Base solder mask
  ctx.fillStyle = mask.hex;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle fiberglass weave noise
  ctx.strokeStyle = b.solderMask === 'white' ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < cw; i += 12) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, ch); ctx.stroke();
  }
  for (let j = 0; j < ch; j += 12) {
    ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(cw, j); ctx.stroke();
  }

  // Back GND copper pour subtle shading
  if (face === 'B' && b.groundPour) {
    ctx.fillStyle = b.solderMask === 'white' ? 'rgba(130,145,160,0.22)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(1.2 * px, 1.2 * py, (b.width - 2.4) * px, (b.height - 2.4) * py);
  }

  // Traces under solder mask
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const tr of project.traces || []) {
    if (tr.layer !== layer || !tr.points || tr.points.length < 2) continue;
    ctx.strokeStyle = mask.trace;
    ctx.lineWidth = Math.max(2, (Number(tr.width) || 0.3) * px);
    ctx.beginPath();
    ctx.moveTo(tr.points[0].x * px, tr.points[0].y * py);
    for (let i = 1; i < tr.points.length; i++) {
      ctx.lineTo(tr.points[i].x * px, tr.points[i].y * py);
    }
    ctx.stroke();
  }

  // Pads
  for (const p of getAllPads(project)) {
    if (p.shape === 'npth') {
      ctx.fillStyle = '#15181c';
      ctx.beginPath();
      ctx.arc(p.x * px, p.y * py, (p.drill / 2) * px, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = finish.padHex;
      ctx.lineWidth = Math.max(2, 0.28 * px);
      ctx.stroke();
      continue;
    }
    if (p.smd && (p.side === 'B' ? 'B.Cu' : 'F.Cu') !== layer) continue;

    ctx.save();
    ctx.translate(p.x * px, p.y * py);
    ctx.rotate(((p.rot || 0) * Math.PI) / 180);
    ctx.fillStyle = finish.padHex;
    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, (p.w / 2) * px, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'oval') {
      const rw = p.w * px;
      const rh = p.h * py;
      ctx.beginPath();
      ctx.roundRect(-rw / 2, -rh / 2, rw, rh, Math.min(rw, rh) / 2);
      ctx.fill();
    } else {
      ctx.fillRect((-p.w / 2) * px, (-p.h / 2) * py, p.w * px, p.h * py);
    }
    if (p.drill > 0) {
      ctx.fillStyle = '#14171a';
      ctx.beginPath();
      ctx.arc(0, 0, (p.drill / 2) * px, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Vias
  for (const v of project.vias || []) {
    ctx.fillStyle = finish.padHex;
    ctx.beginPath();
    ctx.arc(v.x * px, v.y * py, ((v.outer || 0.6) / 2) * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14171a';
    ctx.beginPath();
    ctx.arc(v.x * px, v.y * py, ((v.drill || 0.3) / 2) * px, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen outlines & refs on top face
  if (face === 'F') {
    ctx.strokeStyle = silkColor;
    ctx.fillStyle = silkColor;
    ctx.lineWidth = Math.max(1.2, 0.16 * px);
    for (const c of project.components || []) {
      const fp = FOOTPRINTS[c.type];
      if (!fp || c.type === 'mount_m3' || c.side === 'B') continue;
      ctx.save();
      ctx.translate(c.x * px, c.y * py);
      ctx.rotate(((c.rot || 0) * Math.PI) / 180);
      ctx.strokeRect((-fp.bodyW / 2) * px, (-fp.bodyH / 2) * py, fp.bodyW * px, fp.bodyH * py);
      ctx.font = `700 ${Math.max(10, Math.round(1.5 * py))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(c.ref, 0, (-fp.bodyH / 2 - 0.65) * py);
      ctx.restore();
    }
    for (const t of project.silkTexts || []) {
      if (t.layer === 'B.SilkS') continue;
      ctx.save();
      ctx.translate(t.x * px, t.y * py);
      ctx.rotate(((t.rot || 0) * Math.PI) / 180);
      ctx.font = `700 ${Math.max(12, Math.round((t.size || 2.2) * py))}px ui-monospace, monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
  } else {
    // Back silkscreen branding
    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.scale(-1, 1); // readable when looking directly at back
    ctx.fillStyle = silkColor;
    ctx.globalAlpha = 0.85;
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(2.4 * py)}px ui-monospace, monospace`;
    ctx.fillText(`${b.title || 'CUSTOM PCB'} · REV ${b.rev || '1.0'}`, 0, -4);
    ctx.font = `500 ${Math.round(1.4 * py)}px ui-monospace, monospace`;
    ctx.fillText(`${b.width}×${b.height}mm · ${b.copperOz || 1}oz Cu · ${finish.name}`, 0, Math.round(2.1 * py));
    if (powered) {
      ctx.fillText('CLASSROOMOS PCB MAKER', 0, Math.round(4.4 * py));
    }
    ctx.restore();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildRoundedRectShape(w, h, r) {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.max(0.1, Math.min(r || 0, hw - 0.5, hh - 0.5));
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function addComponentMesh(parent, comp, finishHex, powered) {
  const fp = FOOTPRINTS[comp.type];
  if (!fp || comp.type === 'mount_m3') return;
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, metalness: 0.85, roughness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: finishHex, metalness: 0.88, roughness: 0.24 });
  const darkBody = new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.1, roughness: 0.55 });
  const matteBlack = new THREE.MeshStandardMaterial({ color: 0x15181c, metalness: 0.05, roughness: 0.72 });

  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const cyl = (rTop, rBot, h, mat, x = 0, y = 0, z = 0, seg = 20) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };

  switch (comp.type) {
    case 'esp32_wroom': {
      box(18, 0.8, 25.5, matteBlack, 0, 0.4, 0);
      // Metal RF Shield
      box(16.6, 2.4, 17.5, metal, 0, 1.9, 3.2);
      // Gold PCB meander antenna stripes
      box(14, 0.15, 0.7, gold, 0, 0.88, -10.5);
      box(0.8, 0.15, 4.2, gold, -6.2, 0.88, -8.5);
      box(0.8, 0.15, 4.2, gold, -3.1, 0.88, -8.5);
      box(0.8, 0.15, 4.2, gold, 0, 0.88, -8.5);
      box(0.8, 0.15, 4.2, gold, 3.1, 0.88, -8.5);
      box(0.8, 0.15, 4.2, gold, 6.2, 0.88, -8.5);
      break;
    }
    case 'mcu_pico': {
      box(16, 1.2, 20, new THREE.MeshStandardMaterial({ color: 0x165b4c, roughness: 0.45 }), 0, 2.4, 0);
      box(7, 0.9, 7, darkBody, 0, 3.4, 1);
      box(7.5, 2.4, 5, metal, 0, 3.9, -7.8);
      for (const side of [-6.35, 6.35]) {
        for (let i = 0; i < 6; i++) {
          cyl(0.32, 0.32, 3.6, gold, side, 1.2, -6.35 + i * 2.54, 10);
        }
      }
      break;
    }
    case 'dip8': {
      box(6.4, 3.3, 9.8, darkBody, 0, 1.85, 0);
      cyl(0.6, 0.6, 0.3, matteBlack, 0, 3.55, -4.4, 12);
      for (const side of [-3.81, 3.81]) {
        for (let i = 0; i < 4; i++) {
          box(0.7, 2.4, 0.45, metal, side, 1.0, -3.81 + i * 2.54);
        }
      }
      break;
    }
    case 'soic8': {
      box(4.0, 1.5, 5.0, darkBody, 0, 0.8, 0);
      for (const side of [-2.4, 2.4]) {
        for (let i = 0; i < 4; i++) {
          box(1.1, 0.4, 0.45, metal, side, 0.25, -1.905 + i * 1.27);
        }
      }
      break;
    }
    case 'usbc': {
      box(9.0, 3.2, 7.4, metal, 0, 1.6, 0);
      box(7.6, 1.4, 2.0, matteBlack, 0, 1.6, -2.9);
      break;
    }
    case 'ams1117': {
      box(6.5, 1.6, 3.6, darkBody, 0, 0.8, 0);
      box(3.2, 0.35, 1.8, metal, 0, 0.18, -2.6);
      for (const px of [-2.3, 0, 2.3]) box(0.8, 0.35, 1.8, metal, px, 0.18, 2.6);
      break;
    }
    case 'jst_ph2': {
      const cream = new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.6 });
      box(6.0, 4.4, 4.5, cream, 0, 2.2, 0);
      box(4.2, 2.4, 2.8, darkBody, 0, 3.3, 0.2);
      cyl(0.28, 0.28, 3.0, metal, -1.0, 2.3, 0, 8);
      cyl(0.28, 0.28, 3.0, metal, 1.0, 2.3, 0, 8);
      break;
    }
    case 'screw_2p': {
      const blue = new THREE.MeshStandardMaterial({ color: 0x1e66b8, roughness: 0.48 });
      box(10.2, 8.2, 7.8, blue, 0, 4.1, 0);
      for (const sx of [-2.54, 2.54]) {
        cyl(1.6, 1.6, 0.9, new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.85, roughness: 0.3 }), sx, 8.1, 0, 16);
      }
      break;
    }
    case 'r_0805': {
      box(1.4, 0.6, 1.25, new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.5 }), 0, 0.32, 0);
      box(0.45, 0.65, 1.28, metal, -0.82, 0.32, 0);
      box(0.45, 0.65, 1.28, metal, 0.82, 0.32, 0);
      break;
    }
    case 'c_0805': {
      box(1.4, 0.75, 1.25, new THREE.MeshStandardMaterial({ color: 0xc79563, roughness: 0.4 }), 0, 0.38, 0);
      box(0.45, 0.8, 1.28, metal, -0.82, 0.38, 0);
      box(0.45, 0.8, 1.28, metal, 0.82, 0.38, 0);
      break;
    }
    case 'r_axial': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 6.0, 16),
        new THREE.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.5 }),
      );
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 1.45, 0);
      g.add(body);
      // Color bands
      const bands = [0x8b4513, 0x111111, 0xc0392b, 0xd4af37];
      bands.forEach((col, i) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(1.19, 1.19, 0.5, 16), new THREE.MeshStandardMaterial({ color: col }));
        b.rotation.z = Math.PI / 2;
        b.position.set(-1.6 + i * 1.05, 1.45, 0);
        g.add(b);
      });
      cyl(0.28, 0.28, 1.5, metal, -3.81, 0.75, 0, 8);
      cyl(0.28, 0.28, 1.5, metal, 3.81, 0.75, 0, 8);
      box(1.2, 0.3, 0.3, metal, -3.3, 1.45, 0);
      box(1.2, 0.3, 0.3, metal, 3.3, 1.45, 0);
      break;
    }
    case 'c_elec': {
      cyl(3.1, 3.1, 8.2, new THREE.MeshStandardMaterial({ color: 0x1a385c, metalness: 0.35, roughness: 0.35 }), 0, 4.1, 0, 24);
      cyl(2.8, 2.8, 0.25, metal, 0, 8.25, 0, 24);
      box(1.0, 7.6, 0.25, new THREE.MeshStandardMaterial({ color: 0xdce4ea, roughness: 0.5 }), 2.4, 4.0, 1.9);
      break;
    }
    case 'led_0805': {
      const col = ledColorHex(comp.value);
      const lens = new THREE.MeshStandardMaterial({
        color: col,
        emissive: powered ? col : 0x000000,
        emissiveIntensity: powered ? 1.8 : 0,
        roughness: 0.2,
      });
      box(1.3, 0.75, 1.25, lens, 0, 0.38, 0);
      box(0.45, 0.5, 1.28, metal, -0.82, 0.25, 0);
      box(0.45, 0.5, 1.28, metal, 0.82, 0.25, 0);
      if (powered) {
        const light = new THREE.PointLight(col, 4.5, 14);
        light.position.set(0, 1.8, 0);
        g.add(light);
      }
      break;
    }
    case 'led_5mm': {
      const col = ledColorHex(comp.value);
      const lens = new THREE.MeshStandardMaterial({
        color: col,
        emissive: powered ? col : 0x000000,
        emissiveIntensity: powered ? 1.6 : 0,
        transparent: true,
        opacity: 0.88,
        roughness: 0.15,
      });
      cyl(2.5, 2.5, 4.8, lens, 0, 3.2, 0, 20);
      cyl(2.8, 2.8, 0.9, lens, 0, 1.1, 0, 20);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), lens);
      dome.position.set(0, 5.6, 0);
      g.add(dome);
      cyl(0.25, 0.25, 1.4, metal, -1.27, 0.7, 0, 8);
      cyl(0.25, 0.25, 1.4, metal, 1.27, 0.7, 0, 8);
      if (powered) {
        const light = new THREE.PointLight(col, 6, 18);
        light.position.set(0, 7.2, 0);
        g.add(light);
      }
      break;
    }
    case 'sw_tact': {
      box(6.2, 3.0, 6.2, matteBlack, 0, 1.5, 0);
      box(6.3, 0.7, 6.3, metal, 0, 3.2, 0);
      cyl(1.85, 1.85, 1.8, new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.4 }), 0, 4.3, 0, 18);
      break;
    }
    case 'hdr_1x4': {
      box(10.6, 2.6, 2.6, matteBlack, 0, 1.3, 0);
      for (const px of [-3.81, -1.27, 1.27, 3.81]) {
        box(0.65, 8.2, 0.65, gold, px, 4.1, 0);
      }
      break;
    }
    case 'piezo': {
      cyl(6.0, 6.0, 8.0, matteBlack, 0, 4.0, 0, 28);
      cyl(1.5, 1.5, 0.5, new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.3 }), 0, 8.05, 0, 18);
      break;
    }
    case 'pot_9mm': {
      box(9.6, 6.0, 9.6, metal, 0, 3.0, 0);
      cyl(3.2, 3.4, 9.0, new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.45 }), 0, 10.2, 0, 20);
      box(0.6, 0.4, 2.8, new THREE.MeshStandardMaterial({ color: 0xf4f7f9 }), 0, 14.8, -1.2);
      break;
    }
    default:
      box(fp.bodyW, 2, fp.bodyH, darkBody, 0, 1, 0);
  }

  parent.add(g);
}

const SHELL_COLORS = [0x9cc3ea, 0xf2b27a, 0xa9dba6, 0xd3b3ea];

export function mountPCB3D(canvas, initialProject, models = new Map()) {
  let ctx3d;
  try {
    ctx3d = createScene(canvas, { THREE, fov: 38, near: 0.5, far: 1000, clearColor: 0x0e141b, alpha: false });
  } catch {
    return { supported: false, update() {}, setCamera() {}, setAutoRotate() {}, setPowered() {}, setCutaway() {}, resize() {}, dispose() {} };
  }

  const { renderer, scene, camera, syncSize, dispose: disposeScene } = ctx3d;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 24;
  controls.maxDistance = 260;

  // Studio lighting
  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x2a313a, 1.35));
  const key = new THREE.DirectionalLight(0xfff6e5, 1.8);
  key.position.set(55, 85, 65);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7ac7ff, 0.9);
  rim.position.set(-70, 30, -55);
  scene.add(rim);
  const bottom = new THREE.DirectionalLight(0xffffff, 0.65);
  bottom.position.set(0, -60, 20);
  scene.add(bottom);

  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  // The outer shell: see-through, so the board shows inside it. "Cut open" takes away the half nearest the front.
  const shellGroup = new THREE.Group();
  scene.add(shellGroup);
  const frontHalf = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  let cutaway = false;
  let shellKey = '';
  let reach = 0; // widest side of the board or its shell

  let currentProject = initialProject;
  let powered = true;
  let autoRotate = true;
  let rafId = 0;
  let disposed = false;

  function clearGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children.pop();
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        }
      });
    }
  }

  function rebuildBoard() {
    clearGroup(boardGroup);
    const b = currentProject.board;
    const thickness = 1.6;
    const finish = SURFACE_FINISHES.find((f) => f.id === b.finish) || SURFACE_FINISHES[0];
    const finishHex = parseInt(finish.padHex.slice(1), 16);

    // Rounded FR-4 core substrate
    const shape = buildRoundedRectShape(b.width, b.height, b.cornerRadius || 2);
    const coreGeo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 8 });
    coreGeo.rotateX(Math.PI / 2);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xb7aa79, roughness: 0.85, metalness: 0.0 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = thickness / 2;
    boardGroup.add(core);

    // Top & bottom textured faces (solder mask, copper, pads, silkscreen)
    const faceGeo = new THREE.PlaneGeometry(b.width, b.height);
    const topTex = createBoardFaceTexture(currentProject, 'F', powered);
    const botTex = createBoardFaceTexture(currentProject, 'B', powered);
    const topFace = new THREE.Mesh(
      faceGeo,
      new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.34, metalness: 0.14 }),
    );
    topFace.rotation.x = -Math.PI / 2;
    topFace.position.y = thickness / 2 + 0.06;
    boardGroup.add(topFace);

    const botFace = new THREE.Mesh(
      faceGeo.clone(),
      new THREE.MeshStandardMaterial({ map: botTex, roughness: 0.38, metalness: 0.14 }),
    );
    botFace.rotation.x = Math.PI / 2;
    botFace.position.y = -thickness / 2 - 0.06;
    boardGroup.add(botFace);

    // 3D Components
    for (const comp of currentProject.components || []) {
      const wrap = new THREE.Group();
      const lx = comp.x - b.width / 2;
      const lz = comp.y - b.height / 2;
      wrap.position.set(lx, comp.side === 'B' ? -thickness / 2 - 0.06 : thickness / 2 + 0.06, lz);
      wrap.rotation.y = -((comp.rot || 0) * Math.PI) / 180;
      if (comp.side === 'B') wrap.rotation.z = Math.PI;
      addComponentMesh(wrap, comp, finishHex, powered);
      boardGroup.add(wrap);
    }
  }

  function rebuildShell() {
    const { board, shells = [] } = currentProject;
    const key = JSON.stringify([board.width, board.height, cutaway, shells, shells.map((s) => models.has(s.asset))]);
    if (key === shellKey) return;
    shellKey = key;
    clearGroup(shellGroup);
    reach = 0;
    renderer.localClippingEnabled = cutaway;
    shells.forEach((part, i) => {
      const asset = models.get(part.asset);
      if (!asset || part.hidden) return;
      const { vertices, size } = placeShell(asset, part, board);
      const points = new Float32Array(vertices.length);
      for (let k = 0; k < points.length; k += 3) {
        points[k] = vertices[k] - board.width / 2;
        points[k + 1] = vertices[k + 2] - BOARD_THICKNESS / 2;
        points[k + 2] = vertices[k + 1] - board.height / 2;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
      geometry.setIndex(new THREE.BufferAttribute(asset.triangles.slice(), 1));
      const opacity = part.solid / 100;
      const clippingPlanes = cutaway ? [frontHalf] : null;
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        color: SHELL_COLORS[i % SHELL_COLORS.length], roughness: 0.6, metalness: 0.02, flatShading: true, side: THREE.DoubleSide,
        transparent: opacity < 1, opacity, depthWrite: opacity >= 1, clippingPlanes,
      }));
      mesh.renderOrder = 2;
      shellGroup.add(mesh);
      if (asset.triangles.length < 60000) {
        shellGroup.add(new THREE.LineSegments(
          new THREE.EdgesGeometry(geometry, 30),
          new THREE.LineBasicMaterial({ color: SHELL_COLORS[i % SHELL_COLORS.length], transparent: true, opacity: 0.75, clippingPlanes }),
        ));
      }
      reach = Math.max(reach, ...size);
    });
    const span = Math.max(board.width, board.height, reach);
    controls.maxDistance = Math.max(260, span * 4);
    camera.far = Math.max(1000, span * 10);
    camera.updateProjectionMatrix();
  }

  function setCamera(preset = 'iso') {
    const span = Math.max(currentProject.board.width, currentProject.board.height, 45, reach * 1.15);
    const dist = span * 1.45;
    controls.target.set(0, 0, 0);
    if (preset === 'top') camera.position.set(0, dist, 0.5);
    else if (preset === 'bottom') camera.position.set(0, -dist, 0.5);
    else if (preset === 'side') camera.position.set(0, span * 0.25, dist * 1.08);
    else camera.position.set(dist * 0.58, dist * 0.68, dist * 0.72);
    controls.update();
  }

  function tick() {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (!canvas.clientWidth) return; // the 2D view is showing
    syncSize(false);
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.2;
    controls.update();
    renderer.render(scene, camera);
  }

  rebuildBoard();
  rebuildShell();
  setCamera('iso');
  syncSize(false);
  tick();

  return {
    supported: true,
    update(nextProject) {
      currentProject = nextProject;
      rebuildBoard();
      rebuildShell();
    },
    setCamera,
    setAutoRotate(val) { autoRotate = Boolean(val); },
    setPowered(val) { powered = Boolean(val); rebuildBoard(); },
    setCutaway(val) { cutaway = Boolean(val); rebuildShell(); },
    resize() { syncSize(false); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearGroup(boardGroup);
      clearGroup(shellGroup);
      controls.dispose();
      disposeScene();
    },
  };
}
