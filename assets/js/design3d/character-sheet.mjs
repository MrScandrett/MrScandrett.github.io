// OC identity system: compact share codes, multi-OC localStorage roster & 3-view turnaround sheet PNG.
import { DEFAULT_CHARACTER_PALETTE, freshState, validateState } from './workshops.mjs';

const ROSTER_KEY = 'classroomos:design3d:character:roster';
const MAX_ROSTER = 24;
const SHARE_PREFIX = 'OC1:';

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeShareCode(state) {
  const payload = {
    v: 2,
    p: state.params,
    c: state.color,
    s: state.secondary,
    bg: state.background,
    pal: state.palette,
    g: state.gear,
    m: state.materials,
    st: state.studio,
    pr: state.profile
  };
  return SHARE_PREFIX + toBase64Url(JSON.stringify(payload));
}

export function decodeShareCode(code) {
  const trimmed = String(code || '').trim();
  if (!trimmed.startsWith(SHARE_PREFIX)) throw Error('Share code must start with OC1:');
  let payload;
  try {
    payload = JSON.parse(fromBase64Url(trimmed.slice(SHARE_PREFIX.length)));
  } catch {
    throw Error('Could not read share code. Check that the entire code was copied.');
  }
  const base = freshState('character');
  return validateState({
    ...base,
    version: 2,
    params: payload.p,
    color: payload.c,
    secondary: payload.s,
    background: payload.bg,
    palette: payload.pal,
    gear: payload.g,
    materials: payload.m,
    studio: payload.st,
    profile: payload.pr
  });
}

function readRosterRaw(storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return [];
  try {
    const parsed = JSON.parse(store.getItem(ROSTER_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function listSavedOcs(storage) {
  return readRosterRaw(storage).map(entry => ({
    id: String(entry.id),
    name: String(entry.name || 'Untitled OC'),
    title: String(entry.title || ''),
    color: /^#[0-9a-f]{6}$/i.test(entry.color) ? entry.color : '#b77e5d',
    secondary: /^#[0-9a-f]{6}$/i.test(entry.secondary) ? entry.secondary : '#386479',
    updatedAt: Number(entry.updatedAt) || 0,
    code: String(entry.code || '')
  })).filter(e => e.code.startsWith(SHARE_PREFIX));
}

export function saveOcToRoster(state, storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) throw Error('Browser storage is unavailable. Use Share code or Save project.');
  const name = (state.profile?.name || '').trim() || 'Untitled OC';
  const list = listSavedOcs(store);
  const existingIdx = list.findIndex(item => item.name.toLowerCase() === name.toLowerCase());
  const id = existingIdx >= 0 ? list[existingIdx].id : `oc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id,
    name,
    title: (state.profile?.title || '').trim(),
    color: state.color,
    secondary: state.secondary,
    updatedAt: Date.now(),
    code: encodeShareCode(state)
  };
  if (existingIdx >= 0) list[existingIdx] = entry;
  else list.unshift(entry);
  const trimmed = list.slice(0, MAX_ROSTER);
  store.setItem(ROSTER_KEY, JSON.stringify(trimmed));
  return { entry, roster: trimmed };
}

export function deleteOcFromRoster(id, storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return [];
  const next = listSavedOcs(store).filter(item => item.id !== id);
  store.setItem(ROSTER_KEY, JSON.stringify(next));
  return next;
}

export function loadOcFromRoster(id, storage) {
  const item = listSavedOcs(storage).find(entry => entry.id === id);
  if (!item) throw Error('Saved OC was not found.');
  return decodeShareCode(item.code);
}

// Render a 1600x900 dark-studio 3-view character turnaround sheet (Front / 3-4 Side / Back) + palette + OC card.
export function renderTurnaroundSheet(THREE, sceneKit, group, state) {
  if (!sceneKit || !group) throw Error('Wait for the 3D scene to finish loading.');
  const W = 1600, H = 900;
  const sheet = document.createElement('canvas');
  sheet.width = W;
  sheet.height = H;
  const ctx = sheet.getContext('2d');

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#18212b');
  bg.addColorStop(1, '#222d3a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle card header line
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  const profile = state.profile || {};
  const name = (profile.name || '').trim() || 'Original Character';
  const title = (profile.title || '').trim();
  const pronouns = (profile.pronouns || '').trim();
  const tags = (profile.tags || '').trim();
  const bio = (profile.bio || '').trim();

  // Header
  ctx.fillStyle = '#f5ede0';
  ctx.font = '700 44px system-ui, -apple-system, sans-serif';
  ctx.fillText(name, 56, 86);
  const metaParts = [title, pronouns].filter(Boolean).join(' · ');
  if (metaParts) {
    ctx.fillStyle = '#9ccbea';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(metaParts, 56, 120);
  }
  if (tags) {
    ctx.fillStyle = '#c9a24a';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(tags.toUpperCase(), W - 56 - ctx.measureText(tags.toUpperCase()).width, 80);
  }

  // Render 3 turnaround panels from the live WebGL renderer, then restore state cleanly.
  const prevRotY = group.rotation.y;
  const prevCamPos = sceneKit.camera.position.clone();
  const prevCamQuat = sceneKit.camera.quaternion.clone();
  const prevAspect = sceneKit.camera.aspect;
  const prevSize = sceneKit.renderer.getSize(new THREE.Vector2());
  const prevPR = sceneKit.renderer.getPixelRatio();
  const panelW = 460, panelH = 540;
  const bounds = new THREE.Box3().setFromObject(group);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const fovRad = sceneKit.camera.fov * Math.PI / 180;
  const dist = Math.max(size.y / (2 * Math.tan(fovRad / 2)), size.x / (2 * Math.tan(fovRad / 2) * (panelW / panelH))) * 1.24;

  const views = [
    ['FRONT', [0, 0.06, 1]],
    ['SIDE / 3-4', [0.95, 0.08, 0.35]],
    ['BACK', [0, 0.08, -1]]
  ];

  try {
    sceneKit.renderer.setPixelRatio(1);
    sceneKit.renderer.setSize(panelW, panelH, false);
    sceneKit.camera.aspect = panelW / panelH;
    sceneKit.camera.updateProjectionMatrix();
    group.rotation.y = 0;

    views.forEach(([label, dir], i) => {
      const px = 56 + i * (panelW + 54);
      const py = 152;
      ctx.fillStyle = 'rgba(10,16,24,0.45)';
      ctx.fillRect(px, py, panelW, panelH);
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.strokeRect(px, py, panelW, panelH);

      sceneKit.camera.position.copy(center).add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist));
      sceneKit.camera.lookAt(center);
      sceneKit.renderer.render(sceneKit.scene, sceneKit.camera);
      ctx.drawImage(sceneKit.renderer.domElement, px, py, panelW, panelH);

      ctx.fillStyle = 'rgba(15,23,32,0.82)';
      ctx.fillRect(px + 12, py + panelH - 38, 128, 26);
      ctx.fillStyle = '#e7edf2';
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(label, px + 22, py + panelH - 20);
    });
  } finally {
    group.rotation.y = prevRotY;
    sceneKit.renderer.setPixelRatio(prevPR);
    sceneKit.renderer.setSize(prevSize.x, prevSize.y, false);
    sceneKit.camera.aspect = prevAspect;
    sceneKit.camera.position.copy(prevCamPos);
    sceneKit.camera.quaternion.copy(prevCamQuat);
    sceneKit.camera.updateProjectionMatrix();
    sceneKit.renderer.render(sceneKit.scene, sceneKit.camera);
  }

  // Color palette strip
  const pal = { ...DEFAULT_CHARACTER_PALETTE, ...(state.palette || {}) };
  const swatches = [
    ['Skin', state.color],
    ['Outfit', state.secondary],
    ['Hair', pal.hair],
    ['Iris', pal.iris],
    ['Trousers', pal.trousers],
    ['Leather', pal.leather],
    ['Metal', pal.metal],
    ['Accent', pal.accent]
  ];
  const sy = 720;
  ctx.fillStyle = '#9ccbea';
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('COLOR PALETTE', 56, sy);
  swatches.forEach(([label, hex], i) => {
    const x = 56 + i * 102;
    ctx.fillStyle = hex;
    ctx.fillRect(x, sy + 12, 88, 38);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.strokeRect(x, sy + 12, 88, 38);
    ctx.fillStyle = '#f2ede4';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, x, sy + 68);
    ctx.fillStyle = '#a8b7c4';
    ctx.font = '500 11px ui-monospace, monospace';
    ctx.fillText(hex.toUpperCase(), x, sy + 84);
  });

  // Bio & specs column on bottom right
  const bx = 910;
  const styleNames = ['Rounded humanoid', 'Blocky', '3D stick figure', 'Mascot', 'Sculpted hero'];
  const gearList = Object.entries(state.gear || {}).filter(([, v]) => v && v !== 'none' && v !== 'default').map(([, v]) => v);
  ctx.fillStyle = '#9ccbea';
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('PROFILE & BUILD', bx, sy);
  ctx.fillStyle = '#e7edf2';
  ctx.font = '500 14px system-ui, -apple-system, sans-serif';
  const spec = `${styleNames[Math.round(state.params.artStyle || 0)]} · Height ${state.params.height} · Eyes: ${state.materials?.eyeStyle || 'natural'}${gearList.length ? ' · Gear: ' + gearList.join(', ') : ''}`;
  ctx.fillText(spec.slice(0, 78), bx, sy + 26);

  if (bio) {
    ctx.fillStyle = '#cfd9e3';
    ctx.font = '400 14px system-ui, -apple-system, sans-serif';
    const words = bio.split(/\s+/);
    let line = '', ly = sy + 52;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > 625) {
        ctx.fillText(line, bx, ly);
        line = w;
        ly += 20;
        if (ly > sy + 112) break;
      } else line = test;
    }
    if (line && ly <= sy + 112) ctx.fillText(line, bx, ly);
  }

  ctx.fillStyle = 'rgba(231,237,242,0.45)';
  ctx.font = '500 12px system-ui, -apple-system, sans-serif';
  ctx.fillText("Mr. Scandrett's ClassroomOS · Character Creator Studio", 56, H - 40);

  return new Promise((resolve, reject) => {
    sheet.toBlob(blob => blob ? resolve(blob) : reject(Error('Could not encode PNG sheet.')), 'image/png');
  });
}
