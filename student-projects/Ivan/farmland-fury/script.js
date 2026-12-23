// Farmland Fury: Round-Up — a first-person farm game with no fighting.
// A storm spooked every animal on the farm. You carry a feed slingshot: toss food
// until each animal is full and falls asleep, then ring the dinner bell.
// Original game by Ivan (STEAM Lab); remodelled as a feeding FPS.
import { THREE } from "../../../assets/vendor/three-bundle.min.js";
import { DAYS, ANIMAL_CHARS, PICKUP_CHARS } from "./maps.js";

const TILE = 4;          // metres per map square
const EYE = 1.7;         // eye height
const PR = 0.45;         // player radius
const SAVE_KEY = 'farmland_fury_roundup_v1';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angleLerp = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

const save = (() => {
  try { return Object.assign({ best: 0, unlocked: 1 }, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }
  catch { return { best: 0, unlocked: 1 }; }
})();
const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } };

// ---------------------------------------------------------------- foods
const FOODS = [
  { id: 'corn',   name: 'Corn',    icon: '🌽', value: 1, speed: 32, lift: 0.05, grav: 7,  rate: 0.24, max: Infinity, color: 0xffd23f, size: 0.13 },
  { id: 'carrot', name: 'Carrots', icon: '🥕', value: 2, speed: 46, lift: 0.02, grav: 3,  rate: 0.17, max: 90,       color: 0xff8a1f, size: 0.16 },
  { id: 'apple',  name: 'Apples',  icon: '🍎', value: 4, speed: 25, lift: 0.16, grav: 13, rate: 0.42, max: 40,       color: 0xe0302b, size: 0.2 },
  { id: 'melon',  name: 'Melons',  icon: '🍉', value: 6, speed: 21, lift: 0.22, grav: 15, rate: 0.85, max: 12,       color: 0x2f9a3a, size: 0.34, splash: 5.5 }
];
const PICKUP_GIVES = { carrot: ['carrot', 20], apple: ['apple', 10], melon: ['melon', 3] };

// ---------------------------------------------------------------- animals
// need = how many food points until it is full and sleepy. bump = energy lost when it bumps you.
const ANIMALS = {
  chicken: { name: 'Chicken', need: 1,  speed: 3.4, r: 0.45, h: 0.9, bump: 3,  score: 50,   sight: 9,  behavior: 'skitter' },
  sheep:   { name: 'Sheep',   need: 3,  speed: 1.9, r: 0.9,  h: 1.5, bump: 6,  score: 120,  sight: 13, behavior: 'nuzzle' },
  goat:    { name: 'Goat',    need: 4,  speed: 2.2, r: 0.8,  h: 1.5, bump: 9,  score: 180,  sight: 16, behavior: 'charge', charge: 9 },
  pig:     { name: 'Pig',     need: 5,  speed: 3.1, r: 0.9,  h: 1.2, bump: 8,  score: 200,  sight: 17, behavior: 'chase' },
  cow:     { name: 'Cow',     need: 8,  speed: 1.5, r: 1.3,  h: 2.2, bump: 11, score: 300,  sight: 13, behavior: 'nuzzle' },
  bull:    { name: 'Thunderhoof', need: 36, speed: 2.0, r: 2.0, h: 3.2, bump: 13, score: 2000, sight: 32, behavior: 'charge', charge: 10.5, boss: true }
};

// ---------------------------------------------------------------- renderer
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4ff);
scene.fog = new THREE.Fog(0xcfe8ff, 40, 170);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xdff1ff, 0x5a7a3a, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
const M = {
  wood: mat(0x9c7146), woodDark: mat(0x6e4b2a), hedge: mat(0x3f8a3a), hedgeDark: mat(0x2f6f2e),
  barn: mat(0xb8432f), trim: mat(0xf4efe3), roof: mat(0x5a2a1e), trunk: mat(0x7b4a1f),
  leaf: mat(0x3e9a3c), leaf2: mat(0x58b24a), hay: mat(0xe5c45a), dirt: mat(0xb0895a), water: mat(0x4aa3df, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }),
  red: mat(0xd8392b), blue: mat(0x2f6fe0), gold: mat(0xffcf3f, { roughness: 0.35, metalness: 0.6, emissive: 0x332200 }),
  white: mat(0xffffff), black: mat(0x222222), pink: mat(0xf2a7b5), cream: mat(0xf3e2c4), brown: mat(0x8a5a35),
  grey: mat(0xbfbfbf), orange: mat(0xf28c28), stone: mat(0x9a948a), corn: mat(0xffd23f, { roughness: 0.55 }), band: mat(0x9a2f1c, { roughness: 0.6 })
};
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 12),
  plane: new THREE.PlaneGeometry(1, 1)
};
function part(geo, material, sx, sy, sz, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// Canvas textures for grass, melon stripes, hearts, Zzz.
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const grassTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#5f9e3c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const l = 30 + Math.random() * 22;
    g.fillStyle = `hsl(${95 + Math.random() * 25},${45 + Math.random() * 20}%,${l}%)`;
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3);
  }
}, 60);
const emojiTex = (ch, size = 64) => canvasTex(size, size, (g) => {
  g.font = `${size * 0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, size / 2, size / 2 + size * 0.04);
});
const heartTex = emojiTex('💛');
const zTex = canvasTex(64, 64, (g) => {
  g.font = 'bold 54px Verdana, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#1d3b66'; g.strokeText('z', 32, 34);
  g.fillStyle = '#e8f4ff'; g.fillText('z', 32, 34);
});
const starTex = emojiTex('💫');
const melonMat = new THREE.MeshStandardMaterial({
  roughness: 0.6,
  map: canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#2f9a3a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d6b26';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 7, h);
  })
});

// ---------------------------------------------------------------- audio
let actx = null, musicOn = true, musicGain = null;
function ensureAudio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    musicGain = actx.createGain();
    musicGain.gain.value = 0.5;
    musicGain.connect(actx.destination);
  }
  if (actx.state === 'suspended') actx.resume();
}
function tone(freq, dur, type = 'sine', vol = 0.05, slide = 1, when = 0, vibrato = 0, dest) {
  if (!actx) return;
  const t = actx.currentTime + when;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  if (vibrato) {
    const l = actx.createOscillator(), lg = actx.createGain();
    l.frequency.value = 7; lg.gain.value = vibrato;
    l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest || actx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
const sfx = {
  toss: () => tone(260, 0.12, 'triangle', 0.04, 2.4),
  munch: () => { tone(180, 0.06, 'square', 0.03, 0.7); tone(150, 0.06, 'square', 0.03, 0.7, 0.09); },
  thud: () => tone(140, 0.12, 'triangle', 0.035, 0.5),
  bonk: () => { tone(110, 0.22, 'sawtooth', 0.05, 0.6); tone(620, 0.15, 'sine', 0.03, 0.5, 0.05); },
  pickup: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.09, 'triangle', 0.035, 1, i * 0.06)),
  key: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.04, 1, i * 0.08)),
  gate: () => tone(200, 0.4, 'sawtooth', 0.025, 1.5),
  switch: () => tone(500, 0.05, 'square', 0.02, 1.2),
  bell: () => { [0, 0.5, 1].forEach((w) => { tone(880, 1.4, 'sine', 0.06, 0.995, w); tone(1320, 1.0, 'sine', 0.03, 0.995, w); }); },
  win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, 1, i * 0.14)),
  nap: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sine', 0.05, 1, i * 0.25)),
  voice(kind) {
    if (kind === 'chicken') { tone(760, 0.09, 'square', 0.03, 0.8); tone(900, 0.16, 'square', 0.03, 0.7, 0.1); }
    else if (kind === 'sheep') tone(330, 0.55, 'sawtooth', 0.03, 0.95, 0, 18);
    else if (kind === 'goat') tone(420, 0.5, 'sawtooth', 0.03, 0.9, 0, 30);
    else if (kind === 'pig') { tone(230, 0.12, 'square', 0.035, 0.6); tone(210, 0.12, 'square', 0.035, 0.6, 0.15); }
    else if (kind === 'cow') tone(150, 0.9, 'sawtooth', 0.04, 0.8, 0, 3);
    else tone(95, 1.1, 'sawtooth', 0.06, 0.75, 0, 4);
  }
};
// A gentle banjo-ish loop in G major pentatonic.
const music = {
  t: 0, step: 0,
  melody: [392, 440, 494, 587, 494, 440, 392, 330, 392, 494, 587, 659, 587, 494, 440, 392],
  bass: [196, 196, 147, 147, 165, 165, 147, 147],
  update(dt) {
    if (!actx || !musicOn || state.mode !== 'play') return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.26;
    const s = this.step++ % 16;
    if (s % 2 === 0 || Math.random() < 0.4) tone(this.melody[(s + (this.step >> 4) * 2) % 16], 0.2, 'triangle', 0.018, 1, 0, 0, musicGain);
    if (s % 2 === 0) tone(this.bass[(s >> 1) % 8], 0.3, 'sine', 0.025, 1, 0, 0, musicGain);
  }
};

// ---------------------------------------------------------------- world
const world = {
  root: null, W: 0, H: 0, map: [], buckets: new Map(), boxes: [],
  animals: [], pickups: [], gates: [], projectiles: [], bell: null, clouds: [], water: []
};
const state = {
  mode: 'title', day: 0, score: 0, dayScore: 0, thrown: 0, hits: 0, time: 0, ribbons: 0, ribbonsTotal: 0,
  calmed: 0, total: 0, allCalmed: false, banner: 0, msgCooldown: 0, totalScore: 0
};
const player = {
  pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: true, energy: 100,
  keys: { red: false, blue: false }, ammo: {}, food: 0, cooldown: 0, bob: 0, pull: 0, safe: 0
};

const tileX = (c) => c * TILE + TILE / 2;
const tileZ = (r) => r * TILE + TILE / 2;
const at = (r, c) => (r < 0 || c < 0 || r >= world.H || c >= world.W) ? '#' : world.map[r][c];

function addBox(r, c, minX, maxX, minZ, maxZ, h, opts = {}) {
  const b = { minX, maxX, minZ, maxZ, h, alive: true, ...opts };
  const key = r * world.W + c;
  if (!world.buckets.has(key)) world.buckets.set(key, []);
  world.buckets.get(key).push(b);
  world.boxes.push(b);
  return b;
}
function* boxesNear(x, z, r) {
  const c0 = Math.floor((x - r) / TILE) - 1, c1 = Math.floor((x + r) / TILE) + 1;
  const r0 = Math.floor((z - r) / TILE) - 1, r1 = Math.floor((z + r) / TILE) + 1;
  for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
    const list = world.buckets.get(rr * world.W + cc);
    if (list) for (const b of list) if (b.alive) yield b;
  }
}
/** Push a circle out of every box it overlaps. Returns true if it touched anything. */
function resolveCircle(pos, r) {
  let hit = false;
  for (const b of boxesNear(pos.x, pos.z, r)) {
    const cx = clamp(pos.x, b.minX, b.maxX), cz = clamp(pos.z, b.minZ, b.maxZ);
    let dx = pos.x - cx, dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      pos.x = cx + (dx / d) * r; pos.z = cz + (dz / d) * r;
    } else {
      // Centre is inside the box: leave by the nearest side.
      const opts = [[pos.x - b.minX, -1, 0], [b.maxX - pos.x, 1, 0], [pos.z - b.minZ, 0, -1], [b.maxZ - pos.z, 0, 1]].sort((a, b2) => a[0] - b2[0]);
      const [, ox, oz] = opts[0];
      if (ox) pos.x = ox < 0 ? b.minX - r : b.maxX + r;
      else pos.z = oz < 0 ? b.minZ - r : b.maxZ + r;
    }
  }
  return hit;
}
function pointInSolid(p) {
  for (const b of boxesNear(p.x, p.z, 0.1)) {
    if (p.y < b.h && p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ) return b;
  }
  return null;
}
/** Can an animal at a see the player at b? Only tall things (hedges, barns) block the view. */
function lineOfSight(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  const steps = Math.ceil(d / 1.2);
  const p = new THREE.Vector3();
  for (let i = 1; i < steps; i++) {
    p.set(a.x + (dx * i) / steps, 1.5, a.z + (dz * i) / steps);
    const s = pointInSolid(p);
    if (s && s.h > 2) return false;
  }
  return true;
}

// Instanced pieces (fence posts/rails, hedges, barn walls, path tiles) for speed.
function makeInstancer() {
  const lists = new Map();
  return {
    add(geo, material, x, y, z, sx, sy, sz, ry = 0) {
      const k = geo.uuid + material.uuid;
      if (!lists.has(k)) lists.set(k, { geo, material, items: [] });
      lists.get(k).items.push([x, y, z, sx, sy, sz, ry]);
    },
    build(parent, shadows = true) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (const { geo, material, items } of lists.values()) {
        const im = new THREE.InstancedMesh(geo, material, items.length);
        items.forEach(([x, y, z, sx, sy, sz, ry], i) => {
          q.setFromEuler(e.set(0, ry, 0));
          m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
          im.setMatrixAt(i, m4);
        });
        im.castShadow = shadows; im.receiveShadow = true;
        parent.add(im);
      }
    }
  };
}

const FENCE_LIKE = new Set(['#', 'G', 'Q']);
const WALL_LIKE = new Set(['#', 'G', 'Q', 'h', 'B']);

function buildDay(index) {
  if (world.root) {
    scene.remove(world.root);
    world.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  }
  const day = DAYS[index];
  const root = new THREE.Group();
  world.root = root;
  scene.add(root);
  Object.assign(world, { map: day.map, W: day.map[0].length, H: day.map.length, buckets: new Map(), boxes: [], animals: [], pickups: [], gates: [], projectiles: [], bell: null, water: [] });
  scene.background.setHex(day.sky);
  scene.fog.color.setHex(day.fog);
  hemi.color.setHex(index === 2 ? 0xffe2c8 : 0xdff1ff);
  sun.color.setHex(index === 2 ? 0xffc48a : 0xfff1d6);

  const W = world.W, H = world.H, cx = (W * TILE) / 2, cz = (H * TILE) / 2;
  sun.position.set(cx + 50, 90, cz + 30);
  sun.target.position.set(cx, 0, cz);
  sun.shadow.camera.left = -Math.max(cx, cz) - 8; sun.shadow.camera.right = -sun.shadow.camera.left;
  sun.shadow.camera.top = -sun.shadow.camera.left; sun.shadow.camera.bottom = sun.shadow.camera.left;
  sun.shadow.camera.updateProjectionMatrix();

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, cz);
  ground.receiveShadow = true;
  root.add(ground);

  // Rolling hills and clouds outside the fence.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, d = 150 + rand(0, 60);
    part(G.sphere, i % 2 ? M.hedge : M.leaf2, rand(40, 70), rand(12, 26), rand(40, 70), cx + Math.cos(a) * d, -4, cz + Math.sin(a) * d, root).castShadow = false;
  }
  world.clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 });
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) part(G.sphere, cloudMat, rand(4, 8), rand(2.5, 4), rand(4, 7), k * 5 - 8, rand(-1, 1), rand(-2, 2), g).castShadow = false;
    g.position.set(rand(-60, W * TILE + 60), rand(45, 70), rand(-60, H * TILE + 60));
    root.add(g);
    world.clouds.push(g);
  }

  const inst = makeInstancer();
  const flowerColors = [M.white, M.pink, M.gold, M.blue];
  state.total = 0; state.ribbonsTotal = 0;
  const barnTiles = [];

  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const ch = day.map[r][c];
    const x = tileX(c), z = tileZ(r);
    const x0 = c * TILE, z0 = r * TILE;
    if (ch === '#' ) {
      inst.add(G.box, M.woodDark, x, 0.7, z, 0.32, 1.4, 0.32);
      addBox(r, c, x - 0.25, x + 0.25, z - 0.25, z + 0.25, 1.4, { walk: true });
      const linkE = WALL_LIKE.has(at(r, c + 1)), linkW = WALL_LIKE.has(at(r, c - 1));
      const linkS = WALL_LIKE.has(at(r + 1, c)), linkN = WALL_LIKE.has(at(r - 1, c));
      const arm = (dx, dz) => {
        // A rail from the post to the tile edge (half a tile long).
        const mx = x + dx * TILE / 4, mz = z + dz * TILE / 4;
        const sx = dx ? TILE / 2 : 0.12, sz = dz ? TILE / 2 : 0.12;
        inst.add(G.box, M.wood, mx, 0.55, mz, sx, 0.16, sz);
        inst.add(G.box, M.wood, mx, 1.15, mz, sx, 0.16, sz);
        addBox(r, c, Math.min(x, x + dx * TILE / 2) - 0.2, Math.max(x, x + dx * TILE / 2) + 0.2,
          Math.min(z, z + dz * TILE / 2) - 0.2, Math.max(z, z + dz * TILE / 2) + 0.2, 1.3, { walk: true });
      };
      if (linkE) arm(1, 0); if (linkW) arm(-1, 0); if (linkS) arm(0, 1); if (linkN) arm(0, -1);
    } else if (ch === 'h') {
      inst.add(G.box, (r + c) % 2 ? M.hedge : M.hedgeDark, x, 1.4, z, TILE, 2.8, TILE);
      addBox(r, c, x0, x0 + TILE, z0, z0 + TILE, 2.8, { walk: true });
    } else if (ch === 'B') {
      inst.add(G.box, M.barn, x, 3, z, TILE, 6, TILE);
      addBox(r, c, x0, x0 + TILE, z0, z0 + TILE, 6, { walk: true });
      barnTiles.push([r, c]);
    } else if (ch === 'T') {
      const s = rand(0.85, 1.25);
      inst.add(G.cyl, M.trunk, x, 2.5 * s, z, 0.5, 5 * s, 0.5);
      inst.add(G.sphere, M.leaf, x, 5.6 * s, z, 2.4 * s, 2.1 * s, 2.4 * s);
      inst.add(G.sphere, M.leaf2, x + 0.8, 6.8 * s, z - 0.4, 1.6 * s, 1.5 * s, 1.6 * s);
      addBox(r, c, x - 0.6, x + 0.6, z - 0.6, z + 0.6, 8, { walk: true });
    } else if (ch === 'H') {
      const g = new THREE.Group();
      for (const off of [-0.95, 0.95]) {
        const bale = part(G.cyl, M.hay, 0.95, 2.6, 0.95, 0, 0.95, off, g);
        bale.rotation.z = Math.PI / 2;
      }
      g.position.set(x, 0, z);
      g.rotation.y = (r + c) % 2 ? 0 : Math.PI / 2;
      root.add(g);
      addBox(r, c, x - 1.6, x + 1.6, z - 1.6, z + 1.6, 1.9, { walk: true });
    } else if (ch === '~') {
      inst.add(G.box, M.water, x, 0.05, z, TILE, 0.1, TILE);
      addBox(r, c, x0, x0 + TILE, z0, z0 + TILE, 0, { walk: true });
    } else if (ch === ',') {
      inst.add(G.box, M.dirt, x, 0.02, z, TILE, 0.04, TILE);
    } else if (ch === 'f') {
      for (let k = 0; k < 9; k++) inst.add(G.sphere, flowerColors[k % 4], x + rand(-1.6, 1.6), 0.25, z + rand(-1.6, 1.6), 0.18, 0.12, 0.18);
    } else if (ch === 'G' || ch === 'Q') {
      buildGate(r, c, ch === 'G' ? 'red' : 'blue', root);
    } else if (ch === 'P') {
      player.pos.set(x, 0, z);
      // Face the most open direction.
      let best = 0, bestYaw = 0;
      for (const [yaw, dr, dc] of [[0, -1, 0], [Math.PI, 1, 0], [-Math.PI / 2, 0, 1], [Math.PI / 2, 0, -1]]) {
        let n = 0;
        for (let k = 1; k < 6 && at(r + dr * k, c + dc * k) !== '#'; k++) n++;
        if (n > best) { best = n; bestYaw = yaw; }
      }
      player.yaw = bestYaw; player.pitch = -0.05;
    } else if (ch === 'E') {
      buildBell(x, z, root);
    } else if (ANIMAL_CHARS[ch]) {
      spawnAnimal(ANIMAL_CHARS[ch], x + rand(-0.8, 0.8), z + rand(-0.8, 0.8), root);
    } else if (PICKUP_CHARS[ch]) {
      spawnPickup(PICKUP_CHARS[ch], x, z, root);
    }
    // A few grass tufts for texture.
    if (ch === '.' && Math.random() < 0.35) {
      for (let k = 0; k < 3; k++) inst.add(G.cone, M.hedge, x + rand(-1.7, 1.7), 0.1, z + rand(-1.7, 1.7), 0.06, 0.2, 0.06, 0);
    }
  }
  buildBarnRoofs(barnTiles, root);
  inst.build(root);
  state.total = world.animals.length;
  drawMinimapBase();
}

function buildBarnRoofs(tiles, root) {
  // Flood-fill barn tiles into buildings; each gets a roof, a white trim band and doors.
  const seen = new Set();
  for (const [r, c] of tiles) {
    const k0 = r * world.W + c;
    if (seen.has(k0)) continue;
    let minR = r, maxR = r, minC = c, maxC = c;
    const stack = [[r, c]]; seen.add(k0);
    while (stack.length) {
      const [rr, cc] = stack.pop();
      minR = Math.min(minR, rr); maxR = Math.max(maxR, rr); minC = Math.min(minC, cc); maxC = Math.max(maxC, cc);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = rr + dr, nc = cc + dc, k = nr * world.W + nc;
        if (at(nr, nc) === 'B' && !seen.has(k)) { seen.add(k); stack.push([nr, nc]); }
      }
    }
    const x0 = minC * TILE, x1 = (maxC + 1) * TILE, z0 = minR * TILE, z1 = (maxR + 1) * TILE;
    const w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const alongX = w >= d;
    const span = alongX ? d : w, len = alongX ? w : d;
    const roofGeo = new THREE.CylinderGeometry(1, 1, 1, 3);
    roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(-Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, M.roof);
    roof.scale.set(len + 0.8, (span * 0.4) / 1.5, (span + 1.2) / 1.732);
    roof.position.set(mx, 6 + roof.scale.y * 0.5, mz);
    if (!alongX) roof.rotation.y = Math.PI / 2;
    roof.castShadow = true;
    root.add(roof);
    part(G.box, M.trim, w + 0.1, 0.35, d + 0.1, mx, 5.9, mz, root);
    // Big doors on the long side facing +z (or +x).
    const door = part(G.box, M.trim, alongX ? 3.2 : 0.2, 4, alongX ? 0.2 : 3.2, alongX ? mx : x1 + 0.05, 2, alongX ? z1 + 0.05 : mz, root);
    const doorX = part(G.box, M.barn, alongX ? 2.6 : 0.22, 3.4, alongX ? 0.22 : 2.6, 0, 0, 0, root);
    doorX.position.copy(door.position); doorX.position.y = 1.75;
  }
}

function buildGate(r, c, color, root) {
  const x = tileX(c), z = tileZ(r);
  const acrossX = WALL_LIKE.has(at(r, c - 1)) || WALL_LIKE.has(at(r, c + 1));
  const g = new THREE.Group();
  const material = color === 'red' ? M.red : M.blue;
  for (let i = 0; i < 4; i++) part(G.box, material, 3.6, 0.18, 0.12, 0, 0.3 + i * 0.36, 0, g);
  part(G.box, M.trim, 0.14, 1.4, 0.14, -1.7, 0.75, 0, g);
  part(G.box, M.trim, 0.14, 1.4, 0.14, 1.7, 0.75, 0, g);
  const diag = part(G.box, M.trim, 3.9, 0.14, 0.13, 0, 0.8, 0, g); diag.rotation.z = 0.33;
  const lock = part(G.box, M.gold, 0.3, 0.36, 0.22, 0, 0.85, 0.12, g);
  g.position.set(x, 0, z);
  if (!acrossX) g.rotation.y = Math.PI / 2;
  root.add(g);
  const box = acrossX
    ? addBox(r, c, x - TILE / 2, x + TILE / 2, z - 0.25, z + 0.25, 1.6, { walk: true })
    : addBox(r, c, x - 0.25, x + 0.25, z - TILE / 2, z + TILE / 2, 1.6, { walk: true });
  world.gates.push({ color, g, box, lock, x, z, open: false, t: 0, baseY: g.rotation.y });
}

function buildBell(x, z, root) {
  const g = new THREE.Group();
  part(G.box, M.woodDark, 0.25, 3.6, 0.25, -1, 1.8, 0, g);
  part(G.box, M.woodDark, 0.25, 3.6, 0.25, 1, 1.8, 0, g);
  part(G.box, M.woodDark, 2.5, 0.25, 0.3, 0, 3.6, 0, g);
  const bell = new THREE.Group();
  part(G.cone, M.gold, 0.6, 0.9, 0.6, 0, -0.45, 0, bell);
  part(G.sphere, M.gold, 0.18, 0.18, 0.18, 0, -0.95, 0, bell);
  bell.position.y = 3.45;
  g.add(bell);
  const glow = new THREE.PointLight(0xffd36b, 0, 14);
  glow.position.y = 3;
  g.add(glow);
  g.position.set(x, 0, z);
  root.add(g);
  addBox(Math.floor(z / TILE), Math.floor(x / TILE), x - 1.15, x + 1.15, z - 0.2, z + 0.2, 3.7, { walk: true });
  world.bell = { g, bell, glow, x, z, swing: 0 };
}

// ---------------------------------------------------------------- animal models
function legs(parent, material, w, d, len, thick) {
  const list = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * w, len, sz * d);
    part(G.box, material, thick, len, thick, 0, -len / 2, 0, pivot);
    parent.add(pivot);
    list.push(pivot);
  }
  return list;
}
function eyes(head, y, z, spread, s = 0.07) {
  for (const sx of [-1, 1]) {
    part(G.sphere, M.white, s * 1.5, s * 1.5, s, sx * spread, y, z, head);
    part(G.sphere, M.black, s * 0.8, s * 0.8, s * 0.6, sx * spread, y, z + s * 0.6, head);
  }
}
function buildAnimalModel(kind) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const head = new THREE.Group();
  let legList = [], legLen = 0.5, tail = null;
  if (kind === 'chicken') {
    legLen = 0.3;
    part(G.sphere, M.white, 0.32, 0.3, 0.4, 0, 0.55, 0, body);
    part(G.sphere, M.white, 0.12, 0.2, 0.2, 0, 0.72, -0.35, body); // tail feathers
    head.position.set(0, 0.85, 0.3);
    part(G.sphere, M.white, 0.17, 0.18, 0.17, 0, 0, 0, head);
    part(G.cone, M.orange, 0.06, 0.14, 0.06, 0, -0.02, 0.2, head).rotation.x = Math.PI / 2;
    part(G.box, M.red, 0.04, 0.12, 0.14, 0, 0.18, 0.02, head);
    eyes(head, 0.04, 0.12, 0.09, 0.035);
    for (const sx of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(sx * 0.12, legLen, 0);
      part(G.box, M.orange, 0.05, legLen, 0.05, 0, -legLen / 2, 0, p);
      body.add(p); legList.push(p);
    }
  } else if (kind === 'sheep') {
    legLen = 0.6;
    const wool = mat(0xf6f3ea);
    for (let i = 0; i < 7; i++) part(G.sphere, wool, 0.5, 0.45, 0.5, Math.cos(i) * 0.3, 1.05 + Math.sin(i * 2) * 0.12, -0.55 + i * 0.18, body);
    head.position.set(0, 1.15, 0.85);
    part(G.box, M.black, 0.36, 0.38, 0.45, 0, 0, 0.05, head);
    part(G.sphere, wool, 0.25, 0.15, 0.22, 0, 0.22, -0.05, head);
    for (const sx of [-1, 1]) part(G.box, M.black, 0.22, 0.06, 0.12, sx * 0.26, 0.05, 0, head).rotation.z = sx * 0.4;
    eyes(head, 0.06, 0.28, 0.11, 0.05);
    legList = legs(body, M.black, 0.32, 0.45, legLen, 0.14);
  } else if (kind === 'goat') {
    legLen = 0.7;
    const coat = mat(0xd8cdb8);
    part(G.box, coat, 0.7, 0.6, 1.3, 0, 1.0, 0, body);
    head.position.set(0, 1.35, 0.75);
    part(G.box, coat, 0.34, 0.36, 0.52, 0, 0, 0.12, head);
    for (const sx of [-1, 1]) { const horn = part(G.cone, M.stone, 0.06, 0.4, 0.06, sx * 0.12, 0.32, -0.05, head); horn.rotation.x = -0.6; }
    part(G.box, M.cream, 0.08, 0.2, 0.08, 0, -0.26, 0.3, head); // beard
    eyes(head, 0.07, 0.3, 0.13, 0.045);
    tail = part(G.box, coat, 0.1, 0.25, 0.1, 0, 1.35, -0.66, body);
    legList = legs(body, coat, 0.25, 0.48, legLen, 0.13);
  } else if (kind === 'pig') {
    legLen = 0.4;
    part(G.sphere, M.pink, 0.6, 0.5, 0.85, 0, 0.82, 0, body);
    head.position.set(0, 0.95, 0.85);
    part(G.sphere, M.pink, 0.38, 0.36, 0.34, 0, 0, 0, head);
    part(G.cyl, mat(0xe48a9c), 0.16, 0.12, 0.16, 0, -0.05, 0.34, head).rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) part(G.cone, M.pink, 0.1, 0.2, 0.06, sx * 0.22, 0.32, 0.05, head);
    eyes(head, 0.1, 0.27, 0.15, 0.045);
    tail = part(G.sphere, M.pink, 0.08, 0.08, 0.12, 0, 0.95, -0.85, body);
    legList = legs(body, M.pink, 0.32, 0.5, legLen, 0.16);
  } else if (kind === 'cow') {
    legLen = 0.9;
    part(G.box, M.white, 1.1, 0.95, 2.0, 0, 1.45, 0, body);
    for (const [sx, sz, s] of [[0.56, 0.3, 0.4], [-0.56, -0.4, 0.5], [0.2, -0.7, 0.35]]) part(G.box, M.black, 0.04, s, s * 1.3, sx, 1.5, sz, body);
    part(G.box, M.black, 0.6, 0.04, 0.5, -0.1, 1.93, 0.3, body);
    part(G.sphere, M.pink, 0.22, 0.16, 0.22, 0, 0.96, -0.3, body); // udder
    head.position.set(0, 1.95, 1.1);
    part(G.box, M.white, 0.55, 0.55, 0.6, 0, 0, 0.05, head);
    part(G.box, M.pink, 0.5, 0.3, 0.2, 0, -0.18, 0.4, head);
    for (const sx of [-1, 1]) { part(G.cone, M.cream, 0.06, 0.28, 0.06, sx * 0.28, 0.38, -0.05, head).rotation.z = -sx * 0.5; part(G.box, M.white, 0.25, 0.1, 0.12, sx * 0.4, 0.15, -0.05, head); }
    eyes(head, 0.1, 0.35, 0.16, 0.055);
    tail = part(G.box, M.white, 0.06, 0.8, 0.06, 0, 1.4, -1.02, body);
    legList = legs(body, M.white, 0.4, 0.75, legLen, 0.2);
  } else { // bull
    legLen = 1.1;
    const hide = mat(0x5b3720);
    part(G.box, hide, 1.9, 1.6, 3.2, 0, 2.2, 0, body);
    part(G.box, hide, 2.1, 1.2, 1.2, 0, 2.6, 1.0, body); // shoulders
    head.position.set(0, 2.6, 1.95);
    part(G.box, hide, 1.0, 0.95, 1.0, 0, 0, 0.1, head);
    part(G.box, mat(0x3a2414), 0.9, 0.5, 0.3, 0, -0.25, 0.65, head);
    part(G.cyl, M.gold, 0.22, 0.05, 0.22, 0, -0.42, 0.8, head).rotation.x = Math.PI / 2; // nose ring
    for (const sx of [-1, 1]) { const horn = part(G.cone, M.cream, 0.14, 0.9, 0.14, sx * 0.7, 0.45, 0, head); horn.rotation.z = -sx * 1.1; }
    eyes(head, 0.15, 0.6, 0.28, 0.08);
    // Grumpy brows.
    for (const sx of [-1, 1]) part(G.box, M.black, 0.3, 0.07, 0.07, sx * 0.28, 0.3, 0.62, head).rotation.z = sx * 0.35;
    tail = part(G.box, hide, 0.1, 1.2, 0.1, 0, 2.0, -1.62, body);
    legList = legs(body, hide, 0.7, 1.2, legLen, 0.36);
  }
  body.add(head);
  return { g, body, head, legs: legList, legLen, tail };
}

function makeBar() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 20;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sprite.scale.set(1.6, 0.33, 1);
  sprite.renderOrder = 5;
  return { sprite, c, tex };
}
function drawBar(bar, frac) {
  const g = bar.c.getContext('2d');
  g.clearRect(0, 0, 96, 20);
  g.fillStyle = 'rgba(20,30,20,0.75)'; g.beginPath(); g.roundRect(0, 0, 96, 20, 9); g.fill();
  g.fillStyle = frac >= 1 ? '#9fd4ff' : '#ffcc3a'; g.beginPath(); g.roundRect(3, 3, Math.max(8, 90 * frac), 14, 6); g.fill();
  g.font = 'bold 13px Verdana'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1a00';
  g.fillText('🍽', 48, 11);
  bar.tex.needsUpdate = true;
}

function spawnAnimal(kind, x, z, root) {
  const def = ANIMALS[kind];
  const model = buildAnimalModel(kind);
  model.g.position.set(x, 0, z);
  root.add(model.g);
  const bar = makeBar();
  bar.sprite.position.y = def.h + 0.5;
  bar.sprite.visible = false;
  model.g.add(bar.sprite);
  const zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false }));
  zzz.visible = false; zzz.scale.setScalar(def.boss ? 1.4 : 0.7);
  model.g.add(zzz);
  const a = {
    kind, def, ...model, bar, zzz, pos: model.g.position, yaw: rand(0, Math.PI * 2),
    fed: 0, asleep: false, sleepT: 0, munch: 0, cool: 0, phase: rand(0, 10), heading: rand(0, Math.PI * 2),
    wanderT: rand(0, 2), state: 'roam', t: 0, chargeDir: new THREE.Vector3(), lastSeen: 0, voiceT: rand(3, 9), speedNow: 0
  };
  world.animals.push(a);
  return a;
}

// ---------------------------------------------------------------- pickups
const PICKUP_LOOK = {
  carrot: (g) => { for (let i = 0; i < 3; i++) { const c = part(G.cone, M.orange, 0.12, 0.6, 0.12, (i - 1) * 0.18, 0.5, 0, g); c.rotation.z = Math.PI + (i - 1) * 0.3; part(G.cone, M.leaf2, 0.1, 0.25, 0.1, (i - 1) * 0.24, 0.9, 0, g); } },
  apple: (g) => { part(G.cyl, M.woodDark, 0.45, 0.35, 0.45, 0, 0.2, 0, g); for (let i = 0; i < 5; i++) part(G.sphere, M.red, 0.16, 0.16, 0.16, Math.cos(i * 1.3) * 0.22, 0.45, Math.sin(i * 1.3) * 0.22, g); },
  melon: (g) => { part(G.box, M.wood, 0.9, 0.35, 0.7, 0, 0.18, 0, g); const m = new THREE.Mesh(G.sphere, melonMat); m.scale.set(0.38, 0.32, 0.32); m.position.y = 0.55; m.castShadow = true; g.add(m); },
  lunch: (g) => { part(G.box, M.red, 0.7, 0.45, 0.45, 0, 0.3, 0, g); part(G.box, M.white, 0.72, 0.08, 0.47, 0, 0.42, 0, g); part(G.box, M.woodDark, 0.35, 0.08, 0.08, 0, 0.6, 0, g); },
  redKey: (g) => keyLook(g, M.red),
  blueKey: (g) => keyLook(g, M.blue),
  ribbon: (g) => { part(G.cyl, M.blue, 0.3, 0.06, 0.3, 0, 0.6, 0, g).rotation.x = Math.PI / 2; part(G.cyl, M.gold, 0.16, 0.07, 0.16, 0, 0.6, 0.02, g).rotation.x = Math.PI / 2; part(G.box, M.blue, 0.12, 0.4, 0.04, -0.1, 0.3, 0, g).rotation.z = 0.2; part(G.box, M.blue, 0.12, 0.4, 0.04, 0.1, 0.3, 0, g).rotation.z = -0.2; }
};
function keyLook(g, material) {
  part(G.cyl, material, 0.22, 0.08, 0.22, 0, 0.9, 0, g).rotation.x = Math.PI / 2;
  part(G.box, material, 0.08, 0.6, 0.08, 0, 0.5, 0, g);
  part(G.box, material, 0.2, 0.08, 0.08, 0.1, 0.28, 0, g);
  part(G.box, material, 0.14, 0.08, 0.08, 0.07, 0.4, 0, g);
}
function spawnPickup(type, x, z, root) {
  const g = new THREE.Group();
  PICKUP_LOOK[type](g);
  g.position.set(x, 0.2, z);
  if (type === 'redKey' || type === 'blueKey' || type === 'ribbon') {
    const l = new THREE.PointLight(type === 'redKey' ? 0xff5040 : type === 'blueKey' ? 0x5090ff : 0x80b0ff, 6, 7);
    l.position.y = 1; g.add(l);
  }
  if (type === 'ribbon') state.ribbonsTotal++;
  root.add(g);
  world.pickups.push({ type, g, x, z, bob: rand(0, 6) });
}

// ---------------------------------------------------------------- particles & floaters
const particles = [];
const particleMats = new Map();
function burst(pos, count, color, speed = 4, size = 0.08) {
  if (!particleMats.has(color)) particleMats.set(color, new THREE.MeshBasicMaterial({ color }));
  for (let i = 0; i < count && particles.length < 400; i++) {
    const m = new THREE.Mesh(G.box, particleMats.get(color));
    m.scale.setScalar(size * rand(0.6, 1.4));
    m.position.copy(pos);
    m.userData.v = new THREE.Vector3(rand(-1, 1), rand(0.4, 1.6), rand(-1, 1)).normalize().multiplyScalar(rand(speed * 0.4, speed));
    m.userData.life = rand(0.4, 0.9);
    scene.add(m);
    particles.push(m);
  }
}
const floaters = [];
function floatSprite(tex, pos, scale = 0.6, life = 1.1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.position.copy(pos); s.scale.setScalar(scale);
  s.userData = { life, max: life, vx: rand(-0.4, 0.4), vz: rand(-0.4, 0.4) };
  scene.add(s);
  floaters.push(s);
}
function updateEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.userData.life -= dt;
    p.userData.v.y -= 9 * dt;
    p.position.addScaledVector(p.userData.v, dt);
    if (p.position.y < 0.03) { p.position.y = 0.03; p.userData.v.multiplyScalar(0.4); }
    if (p.userData.life <= 0) { scene.remove(p); particles.splice(i, 1); }
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const s = floaters[i];
    s.userData.life -= dt;
    s.position.y += dt * 1.2;
    s.position.x += s.userData.vx * dt; s.position.z += s.userData.vz * dt;
    s.material.opacity = clamp(s.userData.life / s.userData.max * 1.5, 0, 1);
    if (s.userData.life <= 0) { scene.remove(s); s.material.dispose(); floaters.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- slingshot (view model)
const sling = new THREE.Group();
camera.add(sling);
const SLING_X = 0.3, SLING_Y = -0.34;
sling.position.set(SLING_X, SLING_Y, -0.8);
sling.rotation.set(0.15, -0.12, 0);
part(G.cyl, M.woodDark, 0.03, 0.3, 0.03, 0, -0.15, 0, sling);
part(G.cyl, M.band, 0.034, 0.1, 0.034, 0, -0.2, 0, sling); // grip wrap
for (const sx of [-1, 1]) { const prong = part(G.cyl, M.woodDark, 0.024, 0.2, 0.024, sx * 0.065, 0.075, 0, sling); prong.rotation.z = -sx * 0.6; }
const bandMat = M.band;
const bands = [-1, 1].map((sx) => { const b = new THREE.Mesh(G.box, bandMat); b.userData.sx = sx; sling.add(b); return b; });
const pouch = new THREE.Group();
sling.add(pouch);
part(G.box, M.brown, 0.1, 0.03, 0.07, 0, -0.04, 0, pouch);
const pouchFood = FOODS.map((f) => {
  const m = foodMesh(f);
  m.scale.multiplyScalar(f.id === 'melon' ? 0.2 : 0.3);
  pouch.add(m);
  return m;
});
sling.traverse((o) => { o.castShadow = false; });
function updateSling(dt) {
  const pull = player.pull;
  pouch.position.set(0, 0.17, 0.05 + pull * 0.2);
  for (const b of bands) {
    // Stretch each band from its prong tip to the pouch.
    const tip = new THREE.Vector3(b.userData.sx * 0.13, 0.155, 0);
    const mid = tip.clone().add(pouch.position).multiplyScalar(0.5);
    const len = tip.distanceTo(pouch.position);
    b.position.copy(mid);
    b.scale.set(0.012, 0.012, len);
    b.lookAt(sling.localToWorld(pouch.position.clone()));
  }
  pouchFood.forEach((m, i) => { m.visible = i === player.food && player.cooldown <= 0.05 && (player.ammo[FOODS[i].id] ?? 0) > 0; });
  const moving = Math.hypot(player.vel.x, player.vel.z);
  player.bob += dt * moving * 1.4;
  sling.position.y = SLING_Y + Math.sin(player.bob) * 0.015 * Math.min(1, moving / 4) - player.pull * 0.03;
  sling.position.x = SLING_X + Math.cos(player.bob * 0.5) * 0.01;
  player.pull = Math.max(0, player.pull - dt * 4);
}

function foodMesh(f) {
  let m;
  if (f.id === 'carrot') {
    m = new THREE.Group();
    part(G.cone, M.orange, f.size * 0.6, f.size * 3, f.size * 0.6, 0, 0, 0, m).rotation.x = -Math.PI / 2;
    part(G.cone, M.leaf2, f.size * 0.5, f.size, f.size * 0.5, 0, 0, f.size * 1.8, m).rotation.x = -Math.PI / 2;
  } else if (f.id === 'apple') {
    m = new THREE.Group();
    part(G.sphere, M.red, f.size, f.size * 0.9, f.size, 0, 0, 0, m);
    part(G.box, M.woodDark, 0.02, f.size * 0.6, 0.02, 0, f.size, 0, m);
  } else if (f.id === 'melon') {
    m = new THREE.Mesh(G.sphere, melonMat); m.scale.set(f.size * 1.2, f.size, f.size);
  } else {
    m = new THREE.Group();
    part(G.sphere, M.corn, f.size, f.size * 1.6, f.size, 0, 0, 0, m);
    part(G.cone, M.leaf2, f.size * 0.8, f.size * 1.8, f.size * 0.8, 0, -f.size * 1.2, 0, m).rotation.x = Math.PI;
  }
  m.traverse?.((o) => { o.castShadow = true; });
  return m;
}

// ---------------------------------------------------------------- input
const keys = new Set();
let mouseHeld = false, locked = false;
const touch = { active: matchMedia('(pointer: coarse)').matches, move: { id: null, x0: 0, y0: 0, x: 0, y: 0 }, look: { id: null, x: 0, y: 0 }, fire: false };

addEventListener('keydown', (e) => {
  if (state.mode !== 'play') {
    const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (!onButton && (e.code === 'Enter' || e.code === 'Space')) { const btn = document.querySelector('.overlay.show [data-primary]'); if (btn) { e.preventDefault(); btn.click(); } }
    return;
  }
  keys.add(e.code);
  if (e.code.startsWith('Digit')) { const n = Number(e.code.slice(5)) - 1; if (FOODS[n]) selectFood(n); }
  if (e.code === 'KeyQ') cycleFood(-1);
  if (e.code === 'KeyE') cycleFood(1);
  if (e.code === 'KeyM') { musicOn = !musicOn; say(musicOn ? '🎵 Music on' : '🔇 Music off', 900); }
  if (e.code === 'KeyP') pause();
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouseHeld = false; });

canvas.addEventListener('mousedown', (e) => {
  if (state.mode !== 'play' || touch.active) return;
  if (!locked) requestLock();
  if (e.button === 0) mouseHeld = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) mouseHeld = false; });
addEventListener('mousemove', (e) => {
  if (state.mode !== 'play' || touch.active) return;
  // Locked: plain mouse look. Not locked (lock refused): drag to look.
  if (locked || (e.buttons & 2)) look(e.movementX, e.movementY, 0.0022);
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { if (state.mode === 'play') cycleFood(e.deltaY > 0 ? 1 : -1); }, { passive: true });

function look(dx, dy, s) {
  player.yaw -= dx * s;
  player.pitch = clamp(player.pitch - dy * s, -1.35, 1.35);
}
function requestLock() {
  if (touch.active || !canvas.requestPointerLock) return;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed */ }
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (!locked && state.mode === 'play' && !touch.active) pause();
});

// Touch: left half = move stick, right half = look, buttons for toss/food/jump.
function setupTouch() {
  document.body.classList.toggle('touch', touch.active);
  const zone = canvas;
  zone.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    touch.active = true; document.body.classList.add('touch');
    const left = e.clientX < innerWidth * 0.45;
    const t = left ? touch.move : touch.look;
    if (t.id !== null) return;
    t.id = e.pointerId; t.x0 = t.x = e.clientX; t.y0 = t.y = e.clientY;
    zone.setPointerCapture(e.pointerId);
    if (left) { const s = $('stick'); s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`; s.classList.add('on'); }
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId === touch.move.id) {
      touch.move.x = e.clientX; touch.move.y = e.clientY;
      const dx = clamp(e.clientX - touch.move.x0, -50, 50), dy = clamp(e.clientY - touch.move.y0, -50, 50);
      $('stickKnob').style.transform = `translate(${dx}px, ${dy}px)`;
    } else if (e.pointerId === touch.look.id) {
      look(e.clientX - touch.look.x, e.clientY - touch.look.y, 0.005);
      touch.look.x = e.clientX; touch.look.y = e.clientY;
    }
  });
  const end = (e) => {
    if (e.pointerId === touch.move.id) { touch.move.id = null; $('stick').classList.remove('on'); $('stickKnob').style.transform = ''; }
    if (e.pointerId === touch.look.id) touch.look.id = null;
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  const hold = (id, on, off) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); on(); });
    if (off) { el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); }
  };
  hold('tToss', () => { touch.fire = true; }, () => { touch.fire = false; });
  hold('tJump', () => keys.add('Space'), () => keys.delete('Space'));
  hold('tFood', () => cycleFood(1));
  hold('tPause', () => pause());
}

// ---------------------------------------------------------------- HUD
const hud = {
  energy: $('energyFill'), energyNum: $('energyNum'), calmed: $('calmed'), score: $('score'), day: $('dayName'),
  foods: $('foods'), keyRed: $('keyRed'), keyBlue: $('keyBlue'), ribbons: $('ribbons'), banner: $('banner'),
  msg: $('msg'), flash: $('flash'), timer: $('timer'), goal: $('goal')
};
FOODS.forEach((f, i) => {
  const el = document.createElement('div');
  el.className = 'food';
  el.innerHTML = `<span class="k">${i + 1}</span><span class="i" aria-hidden="true">${f.icon}</span><span class="n">${f.name}</span><b>∞</b>`;
  el.addEventListener('click', () => selectFood(i));
  hud.foods.appendChild(el);
});
function updateHud() {
  hud.energy.style.width = `${player.energy}%`;
  hud.energy.style.background = player.energy > 50 ? '#7be07b' : player.energy > 25 ? '#ffd24a' : '#ff8a5c';
  hud.energyNum.textContent = Math.ceil(player.energy);
  hud.calmed.textContent = `${state.calmed} / ${state.total}`;
  hud.score.textContent = (state.score + state.dayScore).toLocaleString();
  hud.keyRed.classList.toggle('have', player.keys.red);
  hud.keyBlue.classList.toggle('have', player.keys.blue);
  hud.ribbons.textContent = `${state.ribbons} / ${state.ribbonsTotal}`;
  const s = Math.floor(state.time);
  hud.timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  hud.goal.textContent = state.allCalmed ? '🔔 Everyone is asleep — ring the dinner bell!' : `Feed every animal until it falls asleep`;
  [...hud.foods.children].forEach((el, i) => {
    const n = player.ammo[FOODS[i].id] ?? 0;
    el.classList.toggle('sel', i === player.food);
    el.classList.toggle('empty', n <= 0);
    el.querySelector('b').textContent = n === Infinity ? '∞' : n;
  });
}
let bannerTimer = 0, msgTimer = 0;
function banner(text, ms = 2200) { hud.banner.textContent = text; hud.banner.classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => hud.banner.classList.remove('show'), ms); }
function say(text, ms = 1400) { hud.msg.textContent = text; hud.msg.classList.add('show'); clearTimeout(msgTimer); msgTimer = setTimeout(() => hud.msg.classList.remove('show'), ms); }
function flash(color) { hud.flash.style.background = color; hud.flash.classList.remove('go'); void hud.flash.offsetWidth; hud.flash.classList.add('go'); }

// Minimap: static farm drawn once per day (and when a gate opens), dots on top each frame.
const mini = $('minimap'), mctx = mini.getContext('2d');
const miniBase = document.createElement('canvas');
function drawMinimapBase() {
  const s = 6;
  miniBase.width = world.W * s; miniBase.height = world.H * s;
  const g = miniBase.getContext('2d');
  const colors = { '#': '#8a6a42', h: '#2f6f2e', B: '#b8432f', T: '#2e7a30', H: '#e5c45a', '~': '#4aa3df', ',': '#b0895a', G: '#d8392b', Q: '#2f6fe0' };
  g.fillStyle = '#5f9e3c'; g.fillRect(0, 0, miniBase.width, miniBase.height);
  for (let r = 0; r < world.H; r++) for (let c = 0; c < world.W; c++) {
    let ch = world.map[r][c];
    if ((ch === 'G' || ch === 'Q') && world.gates.find((gt) => gt.open && Math.floor(gt.x / TILE) === c && Math.floor(gt.z / TILE) === r)) ch = ',';
    if (colors[ch]) { g.fillStyle = colors[ch]; g.fillRect(c * s, r * s, s, s); }
  }
}
function drawMinimap(time) {
  const w = mini.width, h = mini.height;
  mctx.clearRect(0, 0, w, h);
  mctx.save();
  mctx.beginPath(); mctx.roundRect(0, 0, w, h, 14); mctx.clip();
  const sc = Math.min(w / miniBase.width, h / miniBase.height);
  const ox = (w - miniBase.width * sc) / 2, oy = (h - miniBase.height * sc) / 2;
  mctx.drawImage(miniBase, ox, oy, miniBase.width * sc, miniBase.height * sc);
  const k = (6 * sc) / TILE;
  for (const a of world.animals) {
    mctx.fillStyle = a.asleep ? '#bfe3ff' : '#ff5a4a';
    mctx.beginPath(); mctx.arc(ox + a.pos.x * k, oy + a.pos.z * k, a.def.boss ? 4.5 : 2.6, 0, Math.PI * 2); mctx.fill();
  }
  for (const p of world.pickups) {
    if (p.type === 'ribbon') continue; // secrets stay secret
    mctx.fillStyle = p.type === 'redKey' ? '#ff4040' : p.type === 'blueKey' ? '#4f8cff' : '#fff3a0';
    mctx.fillRect(ox + p.x * k - 1.5, oy + p.z * k - 1.5, 3, 3);
  }
  if (world.bell) {
    mctx.font = `${state.allCalmed && Math.sin(time * 6) > 0 ? 15 : 11}px sans-serif`;
    mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
    mctx.fillText('🔔', ox + world.bell.x * k, oy + world.bell.z * k);
  }
  // Player arrow.
  mctx.translate(ox + player.pos.x * k, oy + player.pos.z * k);
  mctx.rotate(-player.yaw);
  mctx.fillStyle = '#fff'; mctx.strokeStyle = '#000'; mctx.lineWidth = 1.5;
  mctx.beginPath(); mctx.moveTo(0, -6); mctx.lineTo(4.5, 5); mctx.lineTo(0, 2.5); mctx.lineTo(-4.5, 5); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
}

// ---------------------------------------------------------------- gameplay
function selectFood(i) {
  if ((player.ammo[FOODS[i].id] ?? 0) <= 0) { say(`No ${FOODS[i].name.toLowerCase()} yet — find some!`, 1000); return; }
  if (player.food !== i) { player.food = i; sfx.switch(); }
}
function cycleFood(dir) {
  for (let k = 1; k <= FOODS.length; k++) {
    const i = (player.food + dir * k + FOODS.length * 4) % FOODS.length;
    if ((player.ammo[FOODS[i].id] ?? 0) > 0) { selectFood(i); return; }
  }
}
const aimDir = new THREE.Vector3();
function toss() {
  const f = FOODS[player.food];
  if (player.cooldown > 0) return;
  if ((player.ammo[f.id] ?? 0) <= 0) { cycleFood(-1); return; }
  if (f.max !== Infinity) player.ammo[f.id]--;
  player.cooldown = f.rate;
  player.pull = 1;
  state.thrown++;
  camera.getWorldDirection(aimDir);
  const mesh = foodMesh(f);
  const start = camera.position.clone().addScaledVector(aimDir, 0.5).add(new THREE.Vector3(0, -0.15, 0));
  mesh.position.copy(start);
  scene.add(mesh);
  const vel = aimDir.clone().multiplyScalar(f.speed);
  vel.y += f.speed * f.lift;
  vel.x += player.vel.x * 0.3; vel.z += player.vel.z * 0.3;
  world.projectiles.push({ mesh, vel, f, life: 4, spin: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), hitSomeone: false });
  sfx.toss();
  if (player.ammo[f.id] === 0) setTimeout(() => cycleFood(-1), f.rate * 1000);
}

function feed(a, amount, from) {
  if (a.asleep) return;
  a.fed += amount;
  a.munch = a.def.boss ? 0.35 : 0.6;
  if (a.state === 'charge' || a.state === 'windup') { a.state = 'dazed'; a.t = 0.6; }
  state.dayScore += Math.round(10 * amount);
  sfx.munch();
  const top = a.pos.clone(); top.y += a.def.h + 0.2;
  floatSprite(heartTex, top, a.def.boss ? 1 : 0.5, 0.9);
  burst(from || top, 6, 0xffe08a, 2.5, 0.06);
  if (a.fed >= a.def.need) calm(a);
  else { drawBar(a.bar, a.fed / a.def.need); a.bar.sprite.visible = true; }
}
function calm(a) {
  a.asleep = true; a.fed = a.def.need;
  a.bar.sprite.visible = false;
  a.zzz.visible = true;
  state.calmed++;
  state.dayScore += a.def.score;
  sfx.voice(a.kind);
  const top = a.pos.clone(); top.y += a.def.h;
  for (let i = 0; i < (a.def.boss ? 10 : 4); i++) floatSprite(heartTex, top, a.def.boss ? 1.2 : 0.6, 1.4);
  say(`${a.def.boss ? '⭐ ' : ''}${a.def.name} is full and sleepy! +${a.def.score}`, 1500);
  if (state.calmed >= state.total && !state.allCalmed) {
    state.allCalmed = true;
    banner('🌙 Everyone is asleep! Ring the dinner bell 🔔', 3200);
    world.bell.glow.intensity = 30;
  }
}

function hurt(amount, from) {
  if (player.safe > 0) return false;
  player.safe = 1.1; // a moment to get clear before the next bump counts
  player.energy = Math.max(0, player.energy - amount);
  const push = new THREE.Vector3(player.pos.x - from.x, 0, player.pos.z - from.z).normalize().multiplyScalar(9 + amount * 0.4);
  player.vel.add(push); player.vel.y = 3.5; player.onGround = false;
  sfx.bonk();
  flash('rgba(255,190,120,0.45)');
  say(['Bonk! 😵', 'Oof! Too grumpy!', 'Whoa there!', 'Bumped! 💫'][Math.floor(Math.random() * 4)], 900);
  if (player.energy <= 0) needNap();
  return true;
}

function updatePlayer(dt) {
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const wish = new THREE.Vector3();
  if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(fwd);
  if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(fwd);
  if (keys.has('KeyD')) wish.add(right);
  if (keys.has('KeyA')) wish.sub(right);
  if (keys.has('ArrowLeft')) player.yaw += dt * 2.2;
  if (keys.has('ArrowRight')) player.yaw -= dt * 2.2;
  if (touch.move.id !== null) {
    const dx = clamp((touch.move.x - touch.move.x0) / 50, -1, 1), dy = clamp((touch.move.y - touch.move.y0) / 50, -1, 1);
    wish.addScaledVector(right, dx).addScaledVector(fwd, -dy);
  }
  if (wish.lengthSq() > 1) wish.normalize();
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = sprint ? 9 : 5.8;
  const k = player.onGround ? 10 : 2;
  player.vel.x = lerp(player.vel.x, wish.x * speed, Math.min(1, k * dt));
  player.vel.z = lerp(player.vel.z, wish.z * speed, Math.min(1, k * dt));
  if (keys.has('Space') && player.onGround) { player.vel.y = 6.2; player.onGround = false; }
  player.vel.y -= 18 * dt;
  player.pos.addScaledVector(player.vel, dt);
  if (player.pos.y <= 0) { player.pos.y = 0; player.vel.y = 0; player.onGround = true; }
  resolveCircle(player.pos, PR);
  // Animals are solid too (sleeping ones you can step around).
  for (const a of world.animals) {
    const dx = player.pos.x - a.pos.x, dz = player.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.def.r + PR;
    if (d < min && d > 1e-4) { player.pos.x = a.pos.x + (dx / d) * min; player.pos.z = a.pos.z + (dz / d) * min; }
  }
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.safe = Math.max(0, player.safe - dt);
  if (mouseHeld || touch.fire) toss();

  camera.position.set(player.pos.x, player.pos.y + EYE + Math.sin(player.bob * 2) * 0.04, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
}

function updateProjectiles(dt) {
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.vel.y -= p.f.grav * dt;
    const prev = p.mesh.position.clone();
    p.mesh.position.addScaledVector(p.vel, dt);
    p.life -= dt;
    if (p.f.id === 'carrot') p.mesh.lookAt(p.mesh.position.clone().add(p.vel));
    else { p.mesh.rotation.x += p.spin.x * dt; p.mesh.rotation.y += p.spin.y * dt; }
    const pos = p.mesh.position;
    let done = false, hitAnimal = null;
    // Swept test against animals (cheap: check a few points along the step).
    for (let s = 1; s <= 3 && !hitAnimal; s++) {
      const q = prev.clone().lerp(pos, s / 3);
      for (const a of world.animals) {
        if (a.asleep) continue;
        const cy = a.def.h * 0.55;
        const dx = q.x - a.pos.x, dy = (q.y - cy) / (a.def.h * 0.6 / a.def.r), dz = q.z - a.pos.z;
        if (dx * dx + dy * dy + dz * dz < (a.def.r + 0.25) ** 2) { hitAnimal = a; pos.copy(q); break; }
      }
    }
    if (hitAnimal) {
      state.hits++;
      if (p.f.splash) splash(pos, p.f);
      else feed(hitAnimal, p.f.value, pos.clone());
      done = true;
    } else if (pointInSolid(pos) || pos.y <= 0.05 || p.life <= 0) {
      if (pos.y <= 0.05) pos.y = 0.08;
      if (p.f.splash) { if (splash(pos, p.f)) state.hits++; }
      else { burst(pos, 5, p.f.color, 2.5, 0.06); sfx.thud(); }
      done = true;
    }
    if (done) { scene.remove(p.mesh); world.projectiles.splice(i, 1); }
  }
}
function splash(pos, f) {
  burst(pos, 26, 0xff5d6c, 6, 0.1);
  burst(pos, 10, 0x2f9a3a, 5, 0.12);
  sfx.thud();
  let any = false;
  for (const a of world.animals) {
    if (a.asleep) continue;
    const d = Math.max(0, Math.hypot(a.pos.x - pos.x, a.pos.z - pos.z) - a.def.r);
    if (d < f.splash) { feed(a, Math.max(2, Math.round(f.value * (1 - (d / f.splash) * 0.5))), pos.clone()); any = true; }
  }
  return any;
}

const tmp = new THREE.Vector3();
function updateAnimals(dt, time) {
  for (const a of world.animals) {
    const d = a.def;
    if (a.asleep) {
      a.sleepT = Math.min(1, a.sleepT + dt * 1.2);
      const s = a.sleepT;
      a.body.position.y = -a.legLen * 0.75 * s;
      a.legs.forEach((l) => { l.rotation.x = lerp(l.rotation.x, 0, 0.1); l.scale.y = 1 - 0.7 * s; });
      a.head.rotation.x = 0.45 * s;
      a.body.scale.y = 1 + Math.sin(time * 1.6 + a.phase) * 0.03 * s; // slow breathing
      a.zzz.position.set(0.3, d.h + 0.2 + ((time * 0.5 + a.phase) % 1) * 0.8, 0);
      a.zzz.material.opacity = 1 - ((time * 0.5 + a.phase) % 1);
      continue;
    }
    a.cool -= dt; a.munch -= dt; a.voiceT -= dt;
    const dx = player.pos.x - a.pos.x, dz = player.pos.z - a.pos.z;
    const dist = Math.hypot(dx, dz);
    const sees = dist < d.sight && lineOfSight(a.pos, player.pos);
    if (sees) a.lastSeen = time;
    const toP = Math.atan2(dx, dz);
    let speed = 0, heading = a.heading;

    a.wanderT -= dt;
    if (a.wanderT <= 0) { a.wanderT = rand(1.2, 3.5); a.heading = rand(0, Math.PI * 2); a.idle = Math.random() < 0.3; }
    const wander = () => { heading = a.heading; speed = a.idle ? 0 : d.speed * 0.45; };

    a.backoff = (a.backoff || 0) - dt;
    if (a.munch > 0) {
      speed = 0;
    } else if (a.backoff > 0) {
      heading = toP + Math.PI; speed = d.speed * 0.7; // trot away after a bump
    } else if (d.behavior === 'skitter') {
      if (dist < 4.5) { heading = toP + Math.PI + Math.sin(time * 5 + a.phase) * 0.8; speed = d.speed * 1.3; }
      else if (sees && dist < 8 && Math.sin(time * 0.7 + a.phase) > 0.2) { heading = toP + Math.sin(time * 9) * 0.5; speed = d.speed; }
      else wander();
    } else if (d.behavior === 'nuzzle' || d.behavior === 'chase') {
      if (sees) { heading = toP; speed = d.speed * (d.behavior === 'chase' ? 1 : 0.8); }
      else wander();
    } else if (d.behavior === 'charge') {
      a.t -= dt;
      if (a.state === 'roam') {
        if (sees && dist < d.sight && dist > 2.5 && a.cool <= 0) { a.state = 'windup'; a.t = d.boss ? 1.1 : 0.85; sfx.voice(a.kind); }
        else if (sees) { heading = toP; speed = d.speed * 0.5; }
        else wander();
      } else if (a.state === 'windup') {
        heading = toP; speed = 0;
        a.legs[0].rotation.x = Math.sin(time * 22) * 0.6; // paw the ground
        if (Math.random() < dt * 14) burst(tmp.set(a.pos.x, 0.1, a.pos.z), 1, 0xb59a70, 2, 0.12);
        if (a.t <= 0) { a.state = 'charge'; a.t = d.boss ? 2.0 : 1.4; a.chargeDir.set(Math.sin(toP), 0, Math.cos(toP)); }
      } else if (a.state === 'charge') {
        heading = Math.atan2(a.chargeDir.x, a.chargeDir.z); speed = d.charge;
        if (a.t <= 0) { a.state = 'dazed'; a.t = 0.8; }
      } else if (a.state === 'dazed') {
        speed = 0;
        if (a.t <= 0) { a.state = 'roam'; a.cool = 1.2; }
      }
    }

    // Move with steering + collisions.
    a.speedNow = lerp(a.speedNow, speed, Math.min(1, dt * (a.state === 'charge' ? 8 : 4)));
    a.yaw = angleLerp(a.yaw, heading, Math.min(1, dt * (a.state === 'charge' ? 10 : 5)));
    const before = tmp.copy(a.pos);
    const bx = before.x, bz = before.z;
    a.pos.x += Math.sin(a.yaw) * a.speedNow * dt;
    a.pos.z += Math.cos(a.yaw) * a.speedNow * dt;
    const bumped = resolveCircle(a.pos, d.r);
    if (bumped) {
      const moved = Math.hypot(a.pos.x - bx, a.pos.z - bz);
      if (a.state === 'charge' && moved < a.speedNow * dt * 0.4) {
        a.state = 'dazed'; a.t = 1.6;
        floatSprite(starTex, tmp.set(a.pos.x, d.h + 0.4, a.pos.z), d.boss ? 1.4 : 0.7, 1.4);
        sfx.thud();
      } else if (a.wanderT > 0.4 && speed > 0 && heading === a.heading) { a.wanderT = 0.3; }
    }
    a.g.rotation.y = a.yaw;
    // Walk cycle.
    a.phase += dt * a.speedNow * (d.r < 0.6 ? 6 : 3);
    const swing = Math.min(0.7, a.speedNow * 0.18);
    a.legs.forEach((l, i) => { if (!(a.state === 'windup' && i === 0)) l.rotation.x = Math.sin(a.phase + (i % 3 ? Math.PI : 0)) * swing; });
    a.head.rotation.x = a.munch > 0 ? 0.35 + Math.sin(time * 30) * 0.12 : Math.sin(a.phase * 0.5) * 0.05;
    if (a.tail) a.tail.rotation.x = Math.sin(time * 6 + a.phase) * 0.3;
    if (a.kind === 'chicken') a.body.position.y = Math.abs(Math.sin(a.phase)) * 0.06;

    // Bump the player.
    if (dist < d.r + PR + 0.25 && a.cool <= 0 && a.munch <= 0 && player.pos.y < 1.2) {
      const charging = a.state === 'charge';
      if (hurt(Math.round(d.bump * (charging ? 1.4 : 1)), a.pos)) {
        a.cool = charging ? 2.4 : 1.8;
        a.backoff = charging ? 0 : 1.1;
        if (charging) { a.state = 'dazed'; a.t = 1; }
      }
    }
    if (a.voiceT <= 0) { a.voiceT = rand(6, 14); if (dist < 22) sfx.voice(a.kind); }
  }
  // Keep animals from stacking on each other.
  const list = world.animals;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.def.r + b.def.r;
    if (d < min && d > 1e-4) {
      const push = (min - d) / 2, nx = dx / d, nz = dz / d;
      const wa = a.asleep ? 0 : b.asleep ? 2 : 1, wb = b.asleep ? 0 : a.asleep ? 2 : 1;
      a.pos.x -= nx * push * wa; a.pos.z -= nz * push * wa;
      b.pos.x += nx * push * wb; b.pos.z += nz * push * wb;
    }
  }
}

function updatePickups(dt, time) {
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const p = world.pickups[i];
    p.g.rotation.y += dt * 1.5;
    p.g.position.y = 0.25 + Math.sin(time * 2.5 + p.bob) * 0.15;
    if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) > 1.6) continue;
    let took = true;
    if (PICKUP_GIVES[p.type]) {
      const [id, n] = PICKUP_GIVES[p.type];
      const f = FOODS.find((x) => x.id === id);
      const had = player.ammo[id] || 0;
      if (had >= f.max) { took = false; }
      else {
        player.ammo[id] = Math.min(f.max, had + n);
        say(`${f.icon} +${n} ${f.name}  (press ${FOODS.indexOf(f) + 1})`, 1600);
        if (!had) selectFood(FOODS.indexOf(f));
        sfx.pickup();
      }
    } else if (p.type === 'lunch') {
      if (player.energy >= 100) took = false;
      else { player.energy = Math.min(100, player.energy + 30); say('🥪 Lunch break! +30 energy', 1400); sfx.pickup(); }
    } else if (p.type === 'redKey' || p.type === 'blueKey') {
      const c = p.type === 'redKey' ? 'red' : 'blue';
      player.keys[c] = true;
      banner(`🗝️ ${c === 'red' ? 'Red' : 'Blue'} key! ${c === 'red' ? 'Red' : 'Blue'} gates will open for you.`, 2600);
      sfx.key();
    } else if (p.type === 'ribbon') {
      state.ribbons++; state.dayScore += 500;
      banner('🎗️ Secret blue ribbon found! +500', 2200);
      sfx.key();
    }
    if (took) { world.root.remove(p.g); world.pickups.splice(i, 1); }
    else if (state.msgCooldown <= 0) { say('Your pockets are already full.', 900); state.msgCooldown = 2; }
  }
}

function updateGates(dt) {
  for (const gt of world.gates) {
    if (gt.open) {
      gt.t = Math.min(1, gt.t + dt * 1.2);
      gt.g.rotation.y = gt.baseY + gt.t * 1.5;
      continue;
    }
    const near = Math.hypot(player.pos.x - gt.x, player.pos.z - gt.z) < 3.2;
    if (!near) continue;
    if (player.keys[gt.color]) {
      gt.open = true; gt.box.alive = false; gt.lock.visible = false;
      // Swing around its hinge post: move the group so it pivots at one end.
      const hinge = new THREE.Vector3(-1.7, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), gt.baseY);
      gt.g.position.add(hinge);
      gt.g.children.forEach((ch) => { ch.position.x += 1.7; });
      sfx.gate();
      say(`The ${gt.color} gate swings open.`, 1300);
      drawMinimapBase();
    } else if (state.msgCooldown <= 0) {
      say(`🔒 Locked. Find the ${gt.color} key.`, 1300);
      state.msgCooldown = 2.5;
    }
  }
}

function updateBell(dt, time) {
  const b = world.bell;
  if (!b) return;
  b.swing *= Math.pow(0.4, dt);
  b.bell.rotation.z = Math.sin(time * 9) * b.swing;
  if (state.allCalmed) b.glow.intensity = 22 + Math.sin(time * 4) * 10;
  if (Math.hypot(player.pos.x - b.x, player.pos.z - b.z) < 2.6) {
    if (state.allCalmed) { b.swing = 0.6; sfx.bell(); finishDay(); }
    else if (state.msgCooldown <= 0) {
      say(`🔔 ${state.total - state.calmed} animal${state.total - state.calmed === 1 ? ' is' : 's are'} still awake.`, 1600);
      state.msgCooldown = 2.5;
    }
  }
}

// ---------------------------------------------------------------- flow
const overlays = { title: $('titleScreen'), pause: $('pauseScreen'), result: $('resultScreen'), nap: $('napScreen') };
function show(name) {
  for (const [k, el] of Object.entries(overlays)) el.classList.toggle('show', k === name);
  document.body.classList.toggle('playing', !name);
  const btn = name && overlays[name].querySelector('[data-primary]');
  if (btn) setTimeout(() => btn.focus(), 30);
}
function startDay(index, keepScore = true) {
  ensureAudio();
  if (!keepScore) state.score = 0;
  state.day = index;
  Object.assign(state, { dayScore: 0, thrown: 0, hits: 0, time: 0, ribbons: 0, calmed: 0, allCalmed: false, msgCooldown: 0 });
  player.vel.set(0, 0, 0); player.energy = 100; player.safe = 0; player.keys = { red: false, blue: false };
  player.ammo = { corn: Infinity, carrot: 0, apple: 0, melon: 0 }; player.food = 0; player.cooldown = 0;
  buildDay(index);
  hud.day.textContent = DAYS[index].name;
  updateHud();
  resume();
  banner(DAYS[index].name, 2600);
  setTimeout(() => { if (state.mode === 'play') say(DAYS[index].intro, 5200); }, 1400);
}
function resume() {
  state.mode = 'play';
  show(null);
  clock.getDelta();
  requestLock();
}
function pause() {
  if (state.mode !== 'play') return;
  state.mode = 'paused';
  keys.clear(); mouseHeld = false; touch.fire = false;
  if (document.pointerLockElement) document.exitPointerLock();
  show('pause');
}
function finishDay() {
  state.mode = 'result';
  if (document.pointerLockElement) document.exitPointerLock();
  sfx.win();
  const acc = state.thrown ? state.hits / state.thrown : 1;
  const accBonus = Math.round(acc * 1000);
  const timeBonus = Math.max(0, Math.round(1500 - state.time * 5));
  const energyBonus = Math.round(player.energy * 5);
  const dayTotal = state.dayScore + accBonus + timeBonus + energyBonus;
  state.score += dayTotal;
  const last = state.day === DAYS.length - 1;
  if (!last) save.unlocked = Math.max(save.unlocked, state.day + 2);
  const newBest = state.score > save.best;
  if (newBest) save.best = state.score;
  writeSave();
  const s = Math.floor(state.time);
  $('resultTitle').textContent = last ? '🌙 The whole farm is asleep!' : `${DAYS[state.day].name} — done!`;
  $('resultText').textContent = last
    ? 'Thunderhoof is snoring in his corral and every fence is fixed. Thank you, farmhand!'
    : 'Every animal is fed, full and snoozing. Tomorrow brings bigger appetites…';
  $('resultStats').innerHTML = `
    <li><span>Animals fed to sleep</span><b>${state.calmed} / ${state.total}</b></li>
    <li><span>Feeding points</span><b>${state.dayScore.toLocaleString()}</b></li>
    <li><span>Aim (${Math.round(acc * 100)}% of tosses landed)</span><b>+${accBonus}</b></li>
    <li><span>Time (${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')})</span><b>+${timeBonus}</b></li>
    <li><span>Energy left</span><b>+${energyBonus}</b></li>
    <li><span>Secret ribbons</span><b>${state.ribbons} / ${state.ribbonsTotal}</b></li>
    <li class="total"><span>Total score${newBest ? ' — new best!' : ''}</span><b>${state.score.toLocaleString()}</b></li>`;
  $('nextBtn').textContent = last ? 'Back to the farmhouse' : `Start ${DAYS[state.day + 1].name}`;
  show('result');
  renderDayButtons();
}
function needNap() {
  state.mode = 'nap';
  if (document.pointerLockElement) document.exitPointerLock();
  sfx.nap();
  show('nap');
}

function renderDayButtons() {
  const box = $('dayButtons');
  box.innerHTML = '';
  DAYS.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = i === 0 ? 'btn primary' : 'btn';
    b.textContent = i < save.unlocked ? d.name : `🔒 ${d.name}`;
    b.disabled = i >= save.unlocked;
    if (i === 0) b.dataset.primary = '';
    b.addEventListener('click', () => startDay(i, false));
    box.appendChild(b);
  });
  $('best').textContent = save.best ? `Best score: ${save.best.toLocaleString()}` : '';
}
$('resumeBtn').addEventListener('click', resume);
$('restartBtn').addEventListener('click', () => startDay(state.day));
$('quitBtn').addEventListener('click', toTitle);
$('napBtn').addEventListener('click', () => startDay(state.day));
$('napQuit').addEventListener('click', toTitle);
$('nextBtn').addEventListener('click', () => { if (state.day < DAYS.length - 1) startDay(state.day + 1); else toTitle(); });
function toTitle() { state.mode = 'title'; renderDayButtons(); show('title'); }

// ---------------------------------------------------------------- loop
const clock = { last: performance.now(), getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; return d; } };
let elapsed = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  sling.visible = state.mode === 'play';
  elapsed += dt;
  if (state.mode === 'play') {
    state.time += dt;
    state.msgCooldown -= dt;
    updatePlayer(dt);
    updateProjectiles(dt);
    updateAnimals(dt, elapsed);
    updatePickups(dt, elapsed);
    updateGates(dt);
    updateBell(dt, elapsed);
    music.update(dt);
    updateHud();
  } else if (state.mode === 'title') {
    // Slow fly-around behind the title screen.
    const cx = (world.W * TILE) / 2, cz = (world.H * TILE) / 2;
    camera.position.set(cx + Math.cos(elapsed * 0.08) * 50, 22, cz + Math.sin(elapsed * 0.08) * 50);
    camera.lookAt(cx, 0, cz);
    updateAnimals(dt, elapsed);
  } else {
    return; // paused / result screens: hold the last frame
  }
  updateEffects(dt);
  updateSling(dt);
  for (const c of world.clouds) { c.position.x += dt * 1.5; if (c.position.x > world.W * TILE + 80) c.position.x = -80; }
  drawMinimap(elapsed);
  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

setupTouch();
buildDay(0);
// Title backdrop: keep the animals wandering, the player out of their way.
player.pos.set(-100, 0, -100);
renderDayButtons();
show('title');
frame();
// ?debug in the URL exposes the game state for testing in the console.
if (new URLSearchParams(location.search).has('debug')) window.farmDebug = { state, player, world, startDay, feed };
