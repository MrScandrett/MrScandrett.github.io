// The place the race happens in: road, kerbs, barriers, hills, trees, stands and lights.
import { THREE, box, join, lerp, paint, randomFor, smooth } from './three.mjs';
import { ROAD, WALL } from './track.mjs';

const VERGE = 21;
const POND = { x: 205, z: 118, r: 40 };

function noise2(x, z) {
  const cell = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return lerp(lerp(cell(i, j), cell(i + 1, j), u), lerp(cell(i, j + 1), cell(i + 1, j + 1), u), v);
}

export function createWorld(scene, track, low) {
  const rng = randomFor(2026), { pts, n, gap } = track, day = [], glow = [];

  /** Distance to the road, and a height that blends every nearby stretch of it. */
  function near(x, z) {
    let d2 = Infinity, sum = 0, high = 0;
    for (let i = 0; i < n; i += 2) { const p = pts[i], d = (p.x - x) ** 2 + (p.z - z) ** 2, w = 1 / (d * d + 1); if (d < d2) d2 = d; sum += w; high += w * p.y; }
    return [Math.sqrt(d2), high / sum];
  }
  function ground(x, z) {
    const [d, y] = near(x, z);
    const hills = noise2(x / 95 + 9, z / 95 + 3) * 26 + noise2(x / 34, z / 34) * 6 - 9 + smooth(330, 620, Math.hypot(x, z - 215)) * 75 * noise2(x / 150 + 4, z / 150);
    let h = lerp(y - 0.7, hills, smooth(VERGE + 1, 95, d));
    const p = Math.hypot(x - POND.x, z - POND.z); h = lerp(-4.5, h, smooth(POND.r * 0.45, POND.r * 1.25, p));
    return [h, d];
  }

  // A strip that follows the road between two offsets.
  function strip(from, to, lift, uv, { s0 = 0, s1 = track.length, y2 = lift, tint = null } = {}) {
    const count = Math.max(1, Math.round((s1 - s0) / gap)), position = [], uvs = [], index = [], color = [], c = new THREE.Color();
    for (let i = 0; i <= count; i++) {
      const s = s0 + (s1 - s0) * i / count;
      for (const [k, off, y] of [[0, from, lift], [1, to, y2]]) {
        const p = track.at(s, off); position.push(p.x, p.y + y, p.z); uvs.push(...uv(k, s, p));
        if (tint) { c.copy(tint(p.x, p.z)); color.push(c.r, c.g, c.b); }
      }
      if (i < count) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    g.setIndex(index); g.computeVertexNormals(); return g;
  }
  const add = (geo, mat, { cast = false, receive = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; scene.add(m); return m; };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });

  // ---- ground ----
  const grassMap = paint(256, 256, (g) => {
    g.fillStyle = '#b9bd9c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7000; i++) { const x = rng() * 256, y = rng() * 256; g.strokeStyle = ['#8b9670', '#d6d8b4', '#a4ae82', '#e3dfbf'][i % 4]; g.globalAlpha = 0.25 + rng() * 0.35; g.lineWidth = 0.5 + rng(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng() * 4 - 2, y - 2 - rng() * 5); g.stroke(); }
  }, true);
  const greens = [new THREE.Color(0x587a35), new THREE.Color(0x86984a), new THREE.Color(0x8a8674)], tone = new THREE.Color();
  const grassTint = (x, z) => tone.copy(greens[0]).lerp(greens[1], noise2(x / 26, z / 26) * 0.85);
  const grass = std({ map: grassMap, vertexColors: true, roughness: 1 });
  {
    const X0 = -900, Z0 = -620, W = 1760, D = 1660, cell = low ? 14 : 10, nx = Math.round(W / cell), nz = Math.round(D / cell), pos = [], uv = [], col = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = X0 + i * cell, z = Z0 + j * cell, [h] = ground(x, z); pos.push(x, h, z); uv.push(x / 9, z / 9);
      const c = grassTint(x, z).lerp(greens[2], smooth(34, 62, h)); col.push(c.r, c.g, c.b);
      if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, grass);
  }
  const worldUv = (k, s, p) => [p.x / 9, p.z / 9];
  for (const side of [-1, 1]) {
    const [a, b] = side < 0 ? [-VERGE + 5, -ROAD] : [ROAD, VERGE - 5];
    add(strip(a, b, -0.03, worldUv, { tint: grassTint }), grass);
    const [c, d, y1, y2] = side < 0 ? [-VERGE - 5, -VERGE + 5, -1.6, -0.03] : [VERGE - 5, VERGE + 5, -0.03, -1.6];
    add(strip(c, d, y1, worldUv, { tint: grassTint, y2 }), grass);
  }
  const water = add(new THREE.CircleGeometry(POND.r * 1.2, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x24505e, roughness: 0.08, metalness: 0.35 })); water.position.set(POND.x, -1.5, POND.z);

  // ---- road ----
  const tar = paint(512, 512, (g) => {
    g.fillStyle = '#4a4d51'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) { const v = 45 + rng() * 75; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(rng() * 512, rng() * 512, 1 + rng() * 1.6, 1 + rng() * 1.6); }
    for (const x of [150, 210, 300, 360]) { const s = g.createLinearGradient(x - 34, 0, x + 34, 0); s.addColorStop(0, 'rgba(18,18,20,0)'); s.addColorStop(0.5, 'rgba(18,18,20,.36)'); s.addColorStop(1, 'rgba(18,18,20,0)'); g.fillStyle = s; g.fillRect(x - 34, 0, 68, 512); }
  }, true);
  const road = std({ map: tar, roughness: 0.93, envMapIntensity: 0.35 }), white = std({ color: 0xe9e8df, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1 });
  add(strip(-ROAD, ROAD, 0, (k, s) => [k, s / 14]), road);
  for (const x of [-ROAD + 0.35, ROAD - 0.55]) add(strip(x, x + 0.2, 0.012, (k, s) => [k, s]), white);
  const stripes = paint(64, 64, (g) => { g.fillStyle = '#e8e6df'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c62c2a'; g.fillRect(0, 0, 64, 32); }, true), kerb = std({ map: stripes, roughness: 0.7 });
  const bends = []; // stretches tight enough to need kerbs
  for (let i = 0, from = null; i <= n; i++) { const tight = i < n && Math.abs(pts[i].bend) > 1 / 150; if (tight && from === null) from = i; if (!tight && from !== null) { if (i - from > 5) bends.push({ s0: from * gap - 8, s1: i * gap + 8, left: pts[(from + i) >> 1].bend > 0 }); from = null; } }
  for (const b of bends) for (const side of [-1, 1]) { const [p, q, y1, y2] = side < 0 ? [-ROAD - 1.1, -ROAD, 0.09, 0.015] : [ROAD, ROAD + 1.1, 0.015, 0.09]; add(strip(p, q, y1, (k, s) => [k, s / 3], { ...b, y2 }), kerb); }

  // Start line and grid boxes
  const check = paint(256, 32, (g) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#16181b' : '#efeee8'; g.fillRect(i * 8, j * 8, 8, 8); } });
  add(strip(-ROAD, ROAD, 0.016, (k, s) => [k, (s - track.start) / 1.6], { s0: track.start, s1: track.start + 1.6 }), std({ map: check, polygonOffset: true, polygonOffsetFactor: -2 }));
  for (let row = 0; row < 6; row++) { const off = row % 2 ? 3 : -3, s = track.start - 6.4 - row * 8; add(strip(off - 1.3, off + 1.3, 0.014, (k, v) => [k, v], { s0: s, s1: s + 0.2 }), white); }

  // ---- barriers ----
  const railMap = paint(128, 64, (g) => { g.fillStyle = '#b8bfc4'; g.fillRect(0, 0, 128, 64); for (const y of [8, 38]) { const s = g.createLinearGradient(0, y, 0, y + 20); s.addColorStop(0, '#e4e9ec'); s.addColorStop(0.5, '#7e888f'); s.addColorStop(1, '#cfd6da'); g.fillStyle = s; g.fillRect(0, y, 128, 20); } }, true);
  const rail = std({ map: railMap, side: THREE.DoubleSide, metalness: 0.45, roughness: 0.5 });
  const spots = [];
  for (const side of [-1, 1]) {
    add(strip(side * WALL, side * (WALL + 0.01), 0.35, (k, s) => [s / 4, k], { y2: 1.0 }), rail, { cast: true });
    for (let s = 0; s < track.length; s += 4) spots.push(track.at(s, side * (WALL + 0.12)));
  }
  const place = new THREE.Object3D();
  function many(geo, mat, list, { cast = true, tint = null } = {}) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((p, i) => { place.position.set(p.x, p.y, p.z); place.rotation.set(0, p.h || 0, 0); const k = p.size || 1; place.scale.set(k, p.tall || k, k); place.updateMatrix(); m.setMatrixAt(i, place.matrix); if (tint) m.setColorAt(i, tint(p, i)); });
    m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  }
  many(box(0.12, 1.1, 0.12).translate(0, 0.45, 0), std({ color: 0x70797f }), spots, { cast: false });

  // ---- trees and grass ----
  const leaf = std({ vertexColors: true, roughness: 1 }), woods = [[], []], tufts = [];
  const pine = join([[new THREE.CylinderGeometry(0.18, 0.3, 2, 6), 0x6b5337, 0, 1, 0], [new THREE.ConeGeometry(1.7, 2.6, 8), 0x2f6238, 0, 2.7, 0], [new THREE.ConeGeometry(1.35, 2.3, 8), 0x3a7241, 0, 3.9, 0, 0, 0.4], [new THREE.ConeGeometry(0.9, 2.1, 8), 0x4b834a, 0, 5.1, 0]]);
  const lump = new THREE.IcosahedronGeometry(1, 2), lp = lump.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i), r = 1 + 0.1 * Math.sin(x * 11 + z * 7) * Math.cos(y * 9 - z * 5); lp.setXYZ(i, x * r, y * r, z * r); }
  lump.computeVertexNormals();
  const round = join([[new THREE.CylinderGeometry(0.2, 0.34, 2.6, 7), 0x7a6040, 0, 1.3, 0], [lump.clone().scale(2, 1.75, 1.9), 0x4c8040, 0, 3.9, 0], [lump.clone().scale(1.35, 1.2, 1.4), 0x6b9a4c, 1.1, 3.5, 0.5], [lump.clone().scale(1.2, 1.1, 1.2), 0x5b8d45, -1, 3.4, -0.6]]);
  for (let tries = 0; tries < 9000 && woods[0].length + woods[1].length < (low ? 650 : 1300); tries++) {
    const x = -560 + rng() * 1080, z = -230 + rng() * 860, grove = noise2(x / 60 + 40, z / 60);
    if (grove < 0.42) continue;
    const [y, d] = ground(x, z);
    if (d < 27 || Math.hypot(x - POND.x, z - POND.z) < POND.r * 1.3 || (Math.abs(z) < 62 && x > -110 && x < 130)) continue;
    woods[grove > 0.62 || y > 22 ? 0 : 1].push({ x, y: y - 0.2, z, h: rng() * 6, size: 1 + rng() * 1.1 });
  }
  const shade = new THREE.Color(), leafy = () => shade.setHSL(0.2 + rng() * 0.1, 0.25, 0.78 + rng() * 0.2);
  many(pine, leaf, woods[0], { tint: leafy }); many(round, leaf, woods[1], { tint: leafy });
  const blades = []; for (let b = 0; b < 6; b++) { const a = b * 1.05, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12, w = 0.035, t = 0.42 + (b % 3) * 0.13; blades.push(x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x * 2.6, t, z * 2.6); }
  const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(blades.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  for (let i = 0; i < (low ? 3000 : 9000); i++) { const side = rng() < 0.5 ? -1 : 1, p = track.at(rng() * track.length, side * (ROAD + 1.6 + rng() ** 0.8 * 9)); tufts.push({ ...p, y: p.y - 0.05, h: rng() * 6, size: 0.35 + rng() * 0.45 }); }
  many(tuft, std({ side: THREE.DoubleSide, roughness: 1 }), tufts, { cast: false, tint: (p) => grassTint(p.x, p.z) });

  // ---- stands, gantry, boards ----
  const metal = std({ vertexColors: true, roughness: 0.6, metalness: 0.15 }), crowd = [];
  for (const [s, off] of [[200, -25], [250, -25], [300, -25], [225, 25], [275, 25]]) {
    const parts = [], side = Math.sign(off), w = 44, p = track.at(s, off), stand = new THREE.Group();
    for (let k = 0; k < 7; k++) parts.push([box(w, 0.7 + k * 0.75, 1.3), k % 2 ? 0x9aa5ad : 0x87929b, 0, (0.7 + k * 0.75) / 2, k * 1.3]);
    parts.push([box(w + 1, 0.3, 11.5), 0xc8332f, 0, 9.6, 4.2, 0.09], [box(w + 1, 0.8, 0.3), 0xf2efe6, 0, 9.3, -1.5]);
    for (const x of [-21, -7, 7, 21]) parts.push([box(0.35, 9.4, 0.35), 0xe5e8ea, x, 4.7, 9.2]);
    const mesh = new THREE.Mesh(join(parts), metal); mesh.castShadow = mesh.receiveShadow = true; stand.add(mesh);
    stand.position.set(p.x, p.y - 0.3, p.z); stand.rotation.y = p.h + (side < 0 ? Math.PI / 2 : -Math.PI / 2); scene.add(stand); stand.updateMatrixWorld(true);
    for (let k = 0; k < 7; k++) for (let x = -21; x <= 21; x += 0.62) if (rng() < 0.8) { const v = new THREE.Vector3(x + rng() * 0.2, 0.7 + k * 0.75, k * 1.3 + 0.1).applyMatrix4(stand.matrixWorld); crowd.push({ x: v.x, y: v.y, z: v.z, h: stand.rotation.y, size: 0.85 + rng() * 0.3 }); }
  }
  const fan = join([[box(0.42, 0.62, 0.3), 0xffffff, 0, 0.32, 0], [new THREE.IcosahedronGeometry(0.17, 1), 0xd8a98a, 0, 0.8, 0]]), fanMat = std({ vertexColors: true });
  const shirts = [0xe5484d, 0x3e7bfa, 0xf5c542, 0x30a46c, 0xf4f4f4, 0x8e4ec6, 0xf76b15, 0x2b2f36], fans = [0, 1, 2].map((g) => many(fan, fanMat, crowd.filter((_, i) => i % 3 === g), { cast: false, tint: () => shade.set(shirts[Math.floor(rng() * shirts.length)]) }));

  const words = (text, bg, fg, w = 1024, h = 128) => paint(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = h * 0.72; g.font = `italic 900 ${size}px system-ui, sans-serif`; size *= Math.min(1, (w * 0.92) / g.measureText(text).width); g.font = `italic 900 ${size}px system-ui, sans-serif`; g.fillText(text, w / 2, h * 0.54); });
  const at = track.at(track.start), gantry = new THREE.Group(); gantry.position.set(at.x, at.y, at.z); gantry.rotation.y = at.h; scene.add(gantry);
  const frame = new THREE.Mesh(join([[box(0.6, 8, 0.6), 0x20262d, -9.5, 4, 0], [box(0.6, 8, 0.6), 0x20262d, 9.5, 4, 0], [box(20, 2.3, 0.7), 0x161b21, 0, 7.4, 0], [box(5.4, 1, 0.5), 0x0c0f13, 0, 5.6, 0]]), metal); frame.castShadow = true; gantry.add(frame);
  const title = new THREE.MeshStandardMaterial({ map: words("MORIAH'S SPEEDWAY", '#c4202b', '#fff8ea', 2048, 220), emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.6 }); title.emissiveMap = title.map; glow.push([title, 0.1, 0.75]);
  for (const f of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(19, 2), title); m.position.set(0, 7.4, f * 0.36); if (f < 0) m.rotation.y = Math.PI; gantry.add(m); }
  const lamps = [-2, -1, 0, 1, 2].map((i) => { const mat = new THREE.MeshBasicMaterial({ color: 0x2a1112 }); for (const f of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), mat); m.position.set(-i, 5.6, f * 0.27); if (f < 0) m.rotation.y = Math.PI; gantry.add(m); } return mat; });

  const board = (s, off, w, h, map, y = 1.1) => { const p = track.at(s, off), g = new THREE.Group(), mat = std({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.03 }); glow.push([mat, 0.03, 0.3]); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), back = new THREE.Mesh(join([[box(w + 0.1, h + 0.1, 0.08), 0x353b41, 0, 0, -0.06], [box(0.12, y, 0.12), 0x353b41, 0, -h / 2 - y / 2, -0.06]]), metal); m.receiveShadow = back.castShadow = true; g.add(m, back); g.position.set(p.x, p.y + y + h / 2 - 0.1, p.z); scene.add(g); return [g, p]; };
  for (const [i, text] of ["MORIAH'S SPEEDWAY", 'STEAM LAB', 'SLOW IN, FAST OUT', "MORIAH'S SPEEDWAY", 'GRIP IS SHARED', 'STEAM LAB'].entries()) {
    const s = 120 + i * 62, side = i % 2 ? 1 : -1, map = words(text, ['#12395e', '#f2b21b', '#c4202b'][i % 3], ['#ffffff', '#17191c', '#fff8ea'][i % 3]), [g, p] = board(s, side * (WALL + 0.5), 14, 1.5, map, 0.3); g.rotation.y = p.h + (side < 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  const arrows = (left) => paint(256, 128, (g) => { g.fillStyle = '#c62c2a'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#fff'; g.lineWidth = 22; for (const x of [50, 125, 200]) { const d = left ? -1 : 1; g.beginPath(); g.moveTo(x - 20 * d, 18); g.lineTo(x + 22 * d, 64); g.lineTo(x - 20 * d, 110); g.stroke(); } });
  const signs = { true: arrows(true), false: arrows(false) }, count = [150, 100, 50].map((m) => words(String(m), '#f4f2ea', '#17191c', 256, 192));
  for (const b of bends) {
    let tight = 0; for (let s = b.s0; s < b.s1; s += gap) tight = Math.max(tight, Math.abs(track.at(s).bend));
    if (tight < 1 / 85) continue;
    const outside = b.left ? 1 : -1;
    for (let s = b.s0 + 18; s < b.s1 - 4; s += 15) { const [g, p] = board(s, outside * (WALL + 1), 3, 1.5, signs[b.left], 0.9); g.rotation.y = p.h + Math.PI + outside * 0.5; }
    [150, 100, 50].forEach((m, k) => { const [g, p] = board(b.s0 + 8 - m, outside * (WALL + 0.6), 1.7, 1.25, count[k], 0.9); g.rotation.y = p.h + Math.PI; });
  }

  // ---- floodlights: a lamp, a halo, and a pool of light painted on the road ----
  const haloMap = paint(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const halo = new THREE.SpriteMaterial({ map: haloMap, color: 0xffe9c4, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false });
  const pool = new THREE.MeshBasicMaterial({ map: haloMap, color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 });
  const masts = [], pools = [];
  for (let s = 20, i = 0; s < track.length; s += 62, i++) {
    const side = i % 2 ? 1 : -1, p = track.at(s, side * (WALL + 1.4)); masts.push({ ...p, h: p.h + (side < 0 ? -Math.PI / 2 : Math.PI / 2) });
    const lamp = track.at(s, side * (WALL - 1.4)), sprite = new THREE.Sprite(halo); sprite.position.set(lamp.x, lamp.y + 11.2, lamp.z); sprite.scale.setScalar(7); scene.add(sprite);
    pools.push(track.at(s, side * 5));
  }
  const bulb = new THREE.MeshStandardMaterial({ color: 0xdedede, emissive: 0xffe2b0, emissiveIntensity: 0 }); glow.push([bulb, 0, 3]);
  many(join([[new THREE.CylinderGeometry(0.1, 0.18, 11.4, 8), 0x59626a, 0, 5.7, 0], [box(0.12, 0.12, 2.9), 0x59626a, 0, 11.3, 1.4]]), metal, masts); many(box(0.7, 0.14, 0.9).translate(0, 11.2, 2.8), bulb, masts, { cast: false });
  const poolMesh = many(new THREE.PlaneGeometry(30, 34).rotateX(-Math.PI / 2).translate(0, 0.05, 0), pool, pools, { cast: false }); poolMesh.receiveShadow = false;

  // ---- far away ----
  const peaks = []; for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = 800 + rng() * 60, high = 70 + rng() * 85, g = new THREE.ConeGeometry(110 + rng() * 80, high, 9, 5), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const f = 1 + (noise2(q.getX(k) / 22 + i * 7, q.getY(k) / 22 + q.getZ(k) / 30) - 0.5) * 0.5; q.setX(k, q.getX(k) * f); q.setZ(k, q.getZ(k) * f); } g.computeVertexNormals(); peaks.push([g, i % 3 ? 0x66808a : 0x7a919a, Math.sin(a) * r, high / 2 - 12, 215 + Math.cos(a) * r, 0, rng() * 6]); }
  add(join(peaks), std({ vertexColors: true, flatShading: true }), { receive: false });
  const balloons = [[-120, 95, 330, 0xe5484d], [250, 120, 380, 0xf2b21b], [30, 80, 110, 0x2f7de1]].map(([x, y, z, tint]) => { const m = new THREE.Mesh(join([[new THREE.SphereGeometry(9, 20, 14, 0, Math.PI * 2, 0, 2.1), tint], [new THREE.CylinderGeometry(7.8, 2, 8, 20, 1, true), 0xf6efe0, 0, -8.4, 0], [box(2.2, 1.8, 2.2), 0x7a5a38, 0, -15.5, 0]]), std({ vertexColors: true, side: THREE.DoubleSide })); m.position.set(x, y, z); m.userData.y = y; scene.add(m); return m; });

  // ---- the driving line: green to go, red to brake ----
  const REACH = 44, linePos = new Float32Array((REACH + 1) * 6), lineCol = new Float32Array((REACH + 1) * 8), lineGeo = new THREE.BufferGeometry(), lineIdx = [];
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3)); lineGeo.setAttribute('color', new THREE.BufferAttribute(lineCol, 4));
  for (let i = 0; i < REACH; i++) if (i % 3 !== 2) { const a = i * 2; lineIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  lineGeo.setIndex(lineIdx); const guide = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); guide.frustumCulled = false; scene.add(guide);

  // ---- marks for the stopping lab ----
  const marks = [0xffb224, 0xe5484d].map((color) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });

  return {
    ground, guide,
    light(night, rain) {
      halo.opacity = night * 0.9; pool.opacity = night * (rain ? 0.6 : 0.5); for (const [m, a, b] of glow) m.emissiveIntensity = lerp(a, b, Math.max(night, rain * 0.3));
      road.roughness = rain ? 0.26 : 0.93; road.envMapIntensity = rain ? 1 : 0.35; road.color.set(rain ? 0x8b9096 : 0xffffff); kerb.roughness = rain ? 0.3 : 0.7;
    },
    /** Light the first `count` lamps over the start line. */
    lamps(count, color = 0xff2a1f) { lamps.forEach((m, i) => m.color.set(i < count ? color : 0x2a1112)); },
    line(s, v, plan) {
      const first = Math.floor(s / gap) + 2;
      for (let i = 0; i <= REACH; i++) {
        const j = (first + i) % n, far = i * gap, ok = plan[j], brakingTo = Math.sqrt(ok * ok + 2 * 8 * far), hot = smooth(0.94, 1.12, v / brakingTo), fade = Math.min(1, i / 4) * (1 - i / REACH) * 0.85;
        for (const [k, w] of [[0, -0.45], [1, 0.45]]) { const p = track.at(j * gap, track.line[j] + w), a = i * 6 + k * 3, c = i * 8 + k * 4; linePos[a] = p.x; linePos[a + 1] = p.y + 0.03; linePos[a + 2] = p.z; lineCol[c] = lerp(0.12, 1, Math.min(1, hot * 2)); lineCol[c + 1] = lerp(0.85, 0.08, Math.max(0, hot * 2 - 1) || hot * 0.4); lineCol[c + 2] = 0.12; lineCol[c + 3] = fade; }
      }
      lineGeo.attributes.position.needsUpdate = lineGeo.attributes.color.needsUpdate = true;
    },
    mark(which, s0, s1, off) { const m = marks[which]; m.visible = s1 > s0 + 0.2; if (m.visible) { m.geometry.dispose(); m.geometry = strip(off - 1.1, off + 1.1, 0.025, (k, s) => [k, s], { s0, s1 }); } },
    clearMarks() { marks.forEach((m) => { m.visible = false; }); },
    update(time, cheer) { fans.forEach((f, i) => { f.position.y = Math.max(0, Math.sin(time * (6 + i) + i * 2)) * 0.28 * cheer; }); balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(time * 0.2 + i * 2) * 4; }); },
  };
}
