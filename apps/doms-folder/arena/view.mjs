// Draws the battle. The studio's level view, light view and camera do the ground work; this dresses the city and adds dust, beams and rings.
import { THREE, createLevelView, createLightView, join, paint, tint } from './engine.mjs';
import { createCreature } from './creatures.mjs';
import { HALF, PITCH, STOREY, randomFor } from './city.mjs';

const STYLES = { '#d9cbb2': ['#dccfb8', '#4c6478'], '#7fa9b8': ['#6f98a8', '#21475c'], '#b5705a': ['#b8715b', '#38424d'], '#6e7f93': ['#74859a', '#1f2f42'], '#c9a86a': ['#cdb07a', '#4b4234'] };
const LIT = ['#ffd98a', '#ffe9bd', '#bfe3ff', '#ffc46b'];

/** One block of a tower: three floors of windows on the bottom three quarters of the picture, the roof on top. */
function facade([wall, glass], seed, lights) {
  const random = randomFor(seed);
  return paint(512, 512, (g) => {
    g.fillStyle = lights ? '#000' : wall; g.fillRect(0, 0, 512, 512);
    if (!lights) { g.fillStyle = 'rgba(40,46,54,.45)'; g.fillRect(0, 0, 512, 124); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 6; g.strokeRect(24, 14, 464, 98); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${random() * 0.05})`; g.fillRect(random() * 512, random() * 512, 3 + random() * 14, 2); } }
    for (let f = 0; f < 3; f++) for (let c = 0; c < 6; c++) {
      const x = 20 + c * 80, y = 146 + f * 126, on = random() < 0.42, tone = LIT[Math.floor(random() * LIT.length)];
      if (lights) { if (on) { g.fillStyle = tone; g.fillRect(x, y, 60, 82); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 28, y, 4, 82); } continue; }
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 4, y - 5, 68, 92); const shine = g.createLinearGradient(x, y, x + 60, y + 82); shine.addColorStop(0, glass); shine.addColorStop(0.55, glass); shine.addColorStop(1, '#9ec3d6'); g.fillStyle = shine; g.fillRect(x, y, 60, 82);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 28, y, 4, 82); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x - 6, y + 84, 72, 6);
    }
    if (!lights) { g.fillStyle = 'rgba(0,0,0,.22)'; for (const y of [132, 258, 384, 505]) g.fillRect(0, y, 512, 5); }
  });
}
function blockShape([w, h, d]) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const roof = Math.floor(i / 4) === 2 || Math.floor(i / 4) === 3; uv.setXY(i, uv.getX(i), roof ? 0.77 + uv.getY(i) * 0.21 : uv.getY(i) * 0.75); }
  return g;
}
function streets() {   // the map painted on the ground: 2048 dots for 56 m
  const k = 2048 / (HALF * 2), at = (v) => (v + HALF) * k;
  return paint(2048, 2048, (g) => {
    g.fillStyle = '#454b53'; g.fillRect(0, 0, 2048, 2048); const random = randomFor(5);
    for (let i = 0; i < 9000; i++) { g.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(random() * 2048, random() * 2048, 3, 3); }
    g.strokeStyle = '#d8c777'; g.lineWidth = 4; g.setLineDash([26, 24]);
    for (let i = 0; i < 4; i++) { const v = at((i - 1.5) * PITCH); g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 2048); g.moveTo(0, v); g.lineTo(2048, v); g.stroke(); }
    g.setLineDash([]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = at((i - 1.5) * PITCH), y = at((j - 1.5) * PITCH), r = 2.25 * k; g.fillStyle = '#454b53'; g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = 'rgba(240,240,232,.75)'; for (let s = -4; s <= 4; s++) for (const o of [-1, 1]) { g.fillRect(x + s * 17 - 5, y + o * (r + 14) - 12, 10, 24); g.fillRect(x + o * (r + 14) - 12, y + s * 17 - 5, 24, 10); } }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const x = at((i - 2) * PITCH), y = at((j - 2) * PITCH), r = 3 * k, park = ['0,3', '3,0', '4,3'].includes(`${i},${j}`), plaza = i === 2 && j === 2;
      g.fillStyle = '#b9b5aa'; g.beginPath(); g.roundRect(x - r, y - r, r * 2, r * 2, 18); g.fill(); g.strokeStyle = '#8f8c84'; g.lineWidth = 5; g.stroke();
      g.fillStyle = park ? '#6f9a58' : plaza ? '#c9bfa8' : '#a3a199'; g.fillRect(x - r + 20, y - r + 20, r * 2 - 40, r * 2 - 40);
      if (plaza) { g.strokeStyle = '#8c7f68'; g.lineWidth = 6; for (const q of [26, 52, 80]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); } }
      if (!park && !plaza) { g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 2; for (let s = -80; s <= 80; s += 20) { g.beginPath(); g.moveTo(x + s, y - r); g.lineTo(x + s, y + r); g.moveTo(x - r, y + s); g.lineTo(x + r, y + s); g.stroke(); } }
    }
    g.strokeStyle = '#cfcabd'; g.lineWidth = 22; g.strokeRect(8, 8, 2032, 2032);
  });
}
function carShape(color) {
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), wheel = () => new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12), parts = [[tint(box(0.88, 0.28, 1.84), color), 0, -0.08, 0], [tint(box(0.74, 0.27, 0.95), '#20303f'), 0, 0.18, -0.1], [tint(box(0.76, 0.05, 0.86), color), 0, 0.33, -0.1], [tint(box(0.66, 0.08, 0.04), '#fff6cf'), 0, -0.04, 0.93], [tint(box(0.66, 0.08, 0.04), '#e5372b'), 0, -0.04, -0.93]];
  for (const x of [-0.42, 0.42]) for (const z of [-0.58, 0.58]) parts.push([tint(wheel(), '#15181c'), x, -0.19, z, 0, 0, Math.PI / 2]);
  return join(parts);
}

export function createView(canvas, { low, calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.2, 420);
  const levels = createLevelView(THREE, scene, { isDone: () => false }), lights = createLightView(THREE, { scene, renderer, constrained: true }, levels);
  scene.traverse((o) => { if (o.isDirectionalLight) { Object.assign(o.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 90 }); if (!low) o.shadow.mapSize.set(2048, 2048); o.shadow.normalBias = 0.05; o.shadow.camera.updateProjectionMatrix(); } });
  let ratio = Math.min(devicePixelRatio || 1, low ? 1.2 : 1.75), width = 1, height = 1;
  function resize() { width = innerWidth; height = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); camera.aspect = width / height; camera.fov = width < height ? 68 : 55; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---- dressing the city ----
  const looks = {}; Object.entries(STYLES).forEach(([color, s], i) => { const map = facade(s, i + 11, false), emissiveMap = facade(s, i + 11, true), full = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.8 }), worn = full.clone(), ghost = full.clone(); worn.color.set('#8d8078'); Object.assign(ghost, { transparent: true, opacity: 0.2, depthWrite: false }); looks[color] = { full, worn, ghost, wall: s[0] }; });
  const ground = new THREE.MeshStandardMaterial({ map: streets(), roughness: 0.95 }); ground.map.wrapS = ground.map.wrapT = THREE.RepeatWrapping; ground.map.repeat.set(1 / (HALF * 2), 1 / (HALF * 2));
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), shapes = new Map(); let level = null, dressed = [];
  function sync(match) {
    for (const d of dressed) d.mesh.material = d.own; dressed = [];
    level = match.level; levels.sync(level); lights.sync(level); lights.cut();
    for (const o of level.objects) {
      const mesh = levels.meshOf(o.id); if (!o.physics && o.id !== 'ground') continue;
      const entry = { mesh, own: mesh.material, id: o.id, look: null, body: match.world.physics.bodies.find((b) => b.id === o.id) }; dressed.push(entry);
      if (o.id === 'ground') { mesh.material = ground; continue; }
      const key = o.tag + (o.tag === 'car' ? o.color : o.size.join()); if (!shapes.has(key)) shapes.set(key, o.tag === 'block' ? blockShape(o.size) : o.tag === 'car' ? carShape(o.color) : join([[tint(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 14), '#c8553d', '#8f3a2c'), 0, 0, 0], [tint(new THREE.ConeGeometry(0.44, 0.2, 14), '#5d6570'), 0, 0.35, 0], [tint(new THREE.BoxGeometry(0.5, 0.12, 0.5), '#3d444d'), 0, -0.29, 0]]));
      if (mesh.geometry !== shapes.get(key)) { mesh.geometry.dispose(); mesh.geometry = shapes.get(key); }
      if (o.tag === 'block') { entry.look = looks[o.color]; mesh.material = entry.look.full; } else mesh.material = painted;
    }
  }
  const posts = new THREE.Group(); scene.add(posts); let postsFor = null; const postShape = join([[tint(new THREE.CylinderGeometry(0.05, 0.08, 2.3, 8), '#2f3a45'), 0, 1.15, 0], [tint(new THREE.CylinderGeometry(0.26, 0.05, 0.12, 8), '#2f3a45'), 0, 2.46, 0]]);
  function lampPosts(match) {
    if (postsFor !== match) { postsFor = match; posts.clear(); for (const o of match.level.objects) if (o.light) { const p = new THREE.Mesh(postShape, painted); p.position.set(o.pos[0], 0, o.pos[2]); p.castShadow = true; p.userData = { id: o.id, tip: 0, way: 0 }; posts.add(p); } }
  }
  function updateLamps(match, dt, night) {
    lampPosts(match);
    for (const p of posts.children) {
      const part = match.world.part(p.userData.id); part.dark = night < 0.15;
      if (!part.off) for (const f of match.fighters) if (!f.dead && Math.hypot(f.char.pos[0] - p.position.x, f.char.pos[2] - p.position.z) < f.wide * 0.9 && f.char.pos[1] < 2) { match.world.setOff(p.userData.id, true); p.userData.way = f.char.yaw; }
      if (part.off && p.userData.tip < 1) { p.userData.tip = Math.min(1, p.userData.tip + dt * 2.5); p.rotation.set(0, p.userData.way, 0); p.rotateX(p.userData.tip ** 2 * 1.52); }
    }
  }
  const far = []; { const random = randomFor(9); for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, r = 118 + random() * 26, h = 6 + random() * 12; far.push([tint(new THREE.ConeGeometry(17 + random() * 16, h, 9), '#7d93a6', '#5f7a72'), Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r, 0, random() * 6]); } }
  const hills = new THREE.Mesh(join(far), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); scene.add(hills);

  // ---- creatures ----
  const models = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  function clear() { for (const m of models.values()) m.dispose(); models.clear(); puffs.forEach((p) => { p.life = 0; }); bits.forEach((b) => { b.life = 0; }); for (const r of rings) r.life = 0; }
  function drawFighters(match, dt, time, a) {
    for (const [f, m] of models) if (!match.fighters.includes(f)) { m.dispose(); models.delete(f); }
    for (const f of match.fighters) {
      let m = models.get(f); if (!m) { m = createCreature(f.kind, { boss: f.boss }); scene.add(m.root); models.set(f, m); f.from = [...f.char.pos]; }
      const c = f.char; m.root.position.set(...c.pos.map((p, i) => f.from[i] + (p - f.from[i]) * a)); m.root.rotation.y = c.yaw;
      m.pose({ speed: c.speed, grounded: c.grounded, act: f.act, hurt: f.hurt, stun: f.stun, dead: f.dead, thermo: f.thermo, angry: f.angry, gliding: f.gliding, holding: f.player && c.carrying }, dt, time);
    }
  }

  // ---- dust, bits, rings and beams ----
  const N = low ? 260 : 620, pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 4), size = new Float32Array(N), puffs = Array.from({ length: N }, () => ({ life: 0 })); let next = 0;
  const cloudShape = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', pos, 3], ['color', col, 4], ['size', size, 1]]) cloudShape.setAttribute(name, new THREE.BufferAttribute(list, n));
  const cloud = new THREE.Points(cloudShape, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { scale: { value: 600 } }, vertexShader: 'attribute vec4 color; attribute float size; uniform float scale; varying vec4 c; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(size * scale / max(-p.z, 0.1), 320.0); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c.rgb, c.a * smoothstep(1.0, 0.15, d)); }' })); cloud.frustumCulled = false; cloud.renderOrder = 4; scene.add(cloud);
  function puff(p, { n = 1, spread = 0.4, rise = 0.8, out = 0.8, s = 0.6, grow = 1.4, life = 1, color = [0.72, 0.68, 0.62], alpha = 0.4 } = {}) {
    for (let k = 0; k < n; k++) { const i = next, r = () => Math.random() - 0.5; next = (next + 1) % N; Object.assign(puffs[i], { v: [r() * out * 2, rise * (0.5 + Math.random()), r() * out * 2], s, grow, life: life * (0.6 + Math.random() * 0.6), alpha }); puffs[i].full = puffs[i].life; pos.set([p[0] + r() * spread * 2, p[1] + r() * spread, p[2] + r() * spread * 2], i * 3); col.set([...color, alpha], i * 4); }
  }
  const M = low ? 120 : 300, chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), M), bits = Array.from({ length: M }, () => ({ life: 0 })), tone = new THREE.Color(), frame = new THREE.Matrix4(), turn = new THREE.Euler(); let nextBit = 0; chunks.frustumCulled = false; chunks.castShadow = !low; scene.add(chunks); for (let i = 0; i < M; i++) { chunks.setMatrixAt(i, frame.makeScale(0, 0, 0)); chunks.setColorAt(i, tone.set('#fff')); }
  function burst(p, [x, y, z], n, colors) { for (let k = 0; k < n; k++) { const i = nextBit, r = () => Math.random() - 0.5; nextBit = (nextBit + 1) % M; bits[i] = { life: 1.8 + Math.random() * 1.4, p: [p[0] + r() * x, p[1] + r() * y, p[2] + r() * z], v: [r() * 7, 1 + Math.random() * 4.5, r() * 7], w: [r() * 12, r() * 12], a: [Math.random() * 6, Math.random() * 6], s: 0.12 + Math.random() * 0.34 }; chunks.setColorAt(i, tone.set(colors[k % colors.length])); } chunks.instanceColor.needsUpdate = true; }
  const ringShape = new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), discShape = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), rings = Array.from({ length: 10 }, () => { const mesh = new THREE.Mesh(ringShape, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })), disc = new THREE.Mesh(discShape, mesh.material.clone()); disc.material.transparent = true; mesh.add(disc); mesh.visible = false; mesh.renderOrder = 2; scene.add(mesh); return { mesh, disc, life: 0 }; });
  function ring(at, r, { color = '#ffffff', time = 0.45, warn = false } = {}) { const g = rings.find((x) => x.life <= 0) || rings[0]; Object.assign(g, { life: time, full: time, r, warn }); g.mesh.position.set(at[0], Math.max(0.07, at[1] + 0.07), at[2]); g.mesh.material.color.set(color); g.disc.material.color.set(color); g.disc.visible = warn; }
  const rod = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0), glowing = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  const beams = Array.from({ length: 4 }, () => { const g = new THREE.Group(); g.outer = new THREE.Mesh(rod, glowing('#2f8dff', 0.5)); g.core = new THREE.Mesh(rod, glowing('#ffffff', 0.95)); g.add(g.outer, g.core); g.visible = false; scene.add(g); return g; });
  const gusts = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.09, 8, 24, 4.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); m.visible = false; scene.add(m); return m; }), shine = new THREE.PointLight('#5fb0ff', 0, 14, 1.6); scene.add(shine);
  const aura = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), glowing('#ff6a1f', 0.16)); aura.visible = false; scene.add(aura);

  function drawBeams(match, time) {
    let n = 0, glow = 0; for (const b of beams) b.visible = false;
    for (const f of match.fighters) {
      const a = f.act, r = a?.ray; if (!r || f.dead || n >= beams.length || a.t < a.wind) continue;
      const b = beams[n++], hot = a.name !== 'beam', from = models.get(f)?.mouth(w) || w.set(...r.from), end = v.set(...r.from.map((p, i) => p + r.dir[i] * r.far)), l = from.distanceTo(end), wide = r.wide * (1 + Math.sin(time * 38) * 0.07);
      b.visible = true; b.position.copy(from); b.quaternion.copy(q.setFromUnitVectors(up, end.clone().sub(from).normalize())); b.outer.scale.set(wide * 1.5, l, wide * 1.5); b.core.scale.set(wide * 0.6, l, wide * 0.6); b.outer.material.color.set(hot ? '#ff4a14' : '#2f8dff'); b.core.material.color.set(hot ? '#ffe9b8' : '#ffffff');
      puff(end.toArray(), { spread: 0.2, rise: 1.6, out: 2, s: 0.35 + r.wide, grow: 0.9, life: 0.45, color: hot ? [1, 0.55, 0.2] : [0.55, 0.8, 1], alpha: 0.6 }); shine.position.copy(end).lerp(from, 0.3); shine.color.set(hot ? '#ff7a2f' : '#5fb0ff'); glow = hot ? 90 : 45;
    }
    const p = match.player; aura.visible = p.thermo > 0; if (aura.visible) { aura.position.set(p.char.pos[0], p.char.pos[1] + 1.3, p.char.pos[2]); aura.scale.setScalar(2.1 + Math.sin(time * 5) * 0.12); shine.position.copy(aura.position); shine.color.set('#ff7a2f'); glow = Math.max(glow, 60); }
    shine.intensity += (glow - shine.intensity) * 0.3;
    gusts.forEach((g, i) => { const s = match.gusts[i]; g.visible = !!s; if (s) { g.position.set(...s.p); g.rotation.set(0, Math.atan2(s.dir[0], s.dir[2]), 0); g.rotateZ(time * 16); g.scale.setScalar(0.8 + (0.75 - s.life) * 1.2); g.material.opacity = Math.min(0.6, s.life * 2); } });
  }
  function drawEffects(dt) {
    for (let i = 0; i < N; i++) { const p = puffs[i]; if (p.life <= 0) { col[i * 4 + 3] = 0; continue; } p.life -= dt; for (let k = 0; k < 3; k++) pos[i * 3 + k] += p.v[k] * dt; const t = 1 - Math.max(0, p.life) / p.full; size[i] = p.s + p.grow * t; col[i * 4 + 3] = p.alpha * (1 - t); }
    for (const n of ['position', 'color', 'size']) cloudShape.attributes[n].needsUpdate = true; cloud.material.uniforms.scale.value = height * ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
    bits.forEach((b, i) => { if (b.life <= 0) { if (!b.gone) { b.gone = true; chunks.setMatrixAt(i, frame.makeScale(0, 0, 0)); } return; } b.life -= dt; b.v[1] -= 13 * dt; for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * dt; if (b.p[1] < b.s / 2) { b.p[1] = b.s / 2; b.v[1] *= -0.3; b.v[0] *= 0.6; b.v[2] *= 0.6; b.w = [b.w[0] * 0.5, b.w[1] * 0.5]; } b.a[0] += b.w[0] * dt; b.a[1] += b.w[1] * dt; const s = b.s * Math.min(1, Math.max(0, b.life * 2)); chunks.setMatrixAt(i, frame.compose(v.set(...b.p), q.setFromEuler(turn.set(b.a[0], b.a[1], 0)), w.set(s, s, s))); }); chunks.instanceMatrix.needsUpdate = true;
    for (const g of rings) { g.mesh.visible = g.life > 0; if (g.life <= 0) continue; g.life -= dt; const t = 1 - Math.max(0, g.life) / g.full; if (g.warn) { g.mesh.scale.setScalar(g.r); g.mesh.material.opacity = 0.9; g.disc.scale.setScalar(Math.max(0.01, t)); g.disc.material.opacity = 0.32; } else { g.mesh.scale.setScalar(Math.max(0.05, g.r * (1 - (1 - t) ** 3))); g.mesh.material.opacity = 0.8 * (1 - t); } }
  }
  /** Towers between the camera and a creature you need to see turn to glass. */
  function seeThrough(eye, targets) {
    for (const d of dressed) {
      if (!d.look || d.body.box.off) continue; const { min, max } = d.body; let hide = false;
      for (const t of targets) { let lo = 0, hi = 0.97; for (let k = 0; k < 3 && lo <= hi; k++) { const u = t[k] - eye[k], a = (min[k] - 0.25 - eye[k]) / (u || 1e-6), b = (max[k] + 0.25 - eye[k]) / (u || 1e-6); lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); } if (lo <= hi) { hide = true; break; } }
      const want = hide ? d.look.ghost : d.body.hp < 70 ? d.look.worn : d.look.full; if (d.mesh.material !== want) { d.mesh.material = want; d.mesh.castShadow = true; }
    }
  }
  let shake = 0, slowFor = 0;
  return {
    renderer, camera, scene, sync, clear, puff, burst, ring, models, get low() { return low; },
    wallOf: (id) => { const o = level.objects.find((x) => x.id === id); return o?.tag === 'block' ? [looks[o.color].wall, '#8b8a86', '#5f6a75'] : [o?.color || '#888', '#22282f']; },
    shake(n) { if (!calm) shake = Math.min(0.55, shake + n); },
    /** Things that move between steps remember where they were. */
    mark(match) { for (const f of match.fighters) f.from = [...f.char.pos]; },
    draw(match, dt, { a = 1, time, eye, look, see = [], night, focus }) {
      levels.showParts(match.world.parts); levels.moveLoose(match.world.physics, a); levels.animate(dt); updateLamps(match, dt, night);
      for (const l of Object.values(looks)) for (const m of [l.full, l.worn, l.ghost]) m.emissiveIntensity = night * 1.1;
      hills.material.emissive.set(0); drawFighters(match, dt, time, a); drawBeams(match, time); drawEffects(dt);
      shake = Math.max(0, shake - dt * 1.6); const s = shake * shake; camera.position.set(eye[0] + Math.sin(time * 71) * s, eye[1] + Math.sin(time * 83) * s, eye[2] + Math.sin(time * 67) * s); camera.lookAt(...look);
      seeThrough(eye, see); lights.update(dt, { focus, seconds: match.time }); renderer.render(scene, camera);
    },
    /** Draw fewer dots when the computer cannot keep up. */
    pace(dt) { slowFor = dt > 0.027 ? slowFor + dt : Math.max(0, slowFor - dt * 0.5); if (slowFor > 2.5 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.8); slowFor = 0; resize(); } },
    project(p) { v.set(...p).project(camera); return v.z < 1 && v.z > -1 ? [(v.x + 1) / 2 * width, (1 - v.y) / 2 * height] : null; },
  };
}
