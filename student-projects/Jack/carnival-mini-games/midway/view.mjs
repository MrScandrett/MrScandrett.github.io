// Draws the fair. The studio's level view and light view do the ground work; this dresses the level and adds bulbs, confetti and fireworks.
import { THREE, createLevelView, createLightView, join, paint, tint } from './engine.mjs';
import { CAN_X, CAN_COLORS, COUNTER, ELEPHANTS, FERRIS, RING_X, SHELF, SKIES, STRONG_X, TABLE, TARGETS, WHEEL_X } from './fair.mjs';
import { animal, awning, ball, ballLook, bottle, box, canLook, carousel, cone, elephant, ferrisWheel, gondola, mesh, painted, planks, ringShape, rod, sign, stripes, wheelFace } from './models.mjs';

const T = THREE, WHEEL = { y: 2.35, z: -1.35, r: 1.45 }, TOWER = { low: 0.75, high: 5.1 };
// Where the camera stands for each game: what it looks at, from which way, and how much of it has to fit on the screen.
const STOPS = {
  home: { look: [-1, 5.6, -10], from: [0.1, 0.12, 1], wide: 34, tall: 17 }, ring: { look: [RING_X, 1.3, -0.7], from: [0, 0.27, 1], wide: 3.2, tall: 2.5 }, sling: { look: [CAN_X, 1.6, -0.6], from: [0, 0.17, 1], wide: 3.2, tall: 2.7 },
  wheel: { look: [WHEEL_X, 2.25, -1.3], from: [0, 0.03, 1], wide: 3.8, tall: 4.3 }, strong: { look: [STRONG_X, 2.75, -1.3], from: [-0.06, 0.02, 1], wide: 3.6, tall: 6.3 },
  ferris: { look: [FERRIS.x, 9.2, FERRIS.z], from: [0.22, -0.02, 1], wide: 18.5, tall: 20 }, elephant: { look: [ELEPHANTS.x, 3.4, ELEPHANTS.z], from: [-0.1, 0.2, 1], wide: 16.5, tall: 11.5 },
};
const FOV = 46;

export function createView(canvas, games, { low, calm }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, 0.1, 400);
  const { level } = games, { physics } = games.world, levels = createLevelView(T, scene, { isDone: () => false }), lights = createLightView(T, { scene, renderer, constrained: true }, levels);
  scene.traverse((o) => { if (o.isDirectionalLight && !low) { o.shadow.mapSize.set(2048, 2048); } });
  let ratio = Math.min(devicePixelRatio || 1, low ? 1.25 : 2), width = 1, height = 1, inset = { top: 0, bottom: 0 }, sky = 'dusk';
  function resize() { width = innerWidth; height = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  levels.sync(level); lights.sync(level); lights.cut();

  // ---- dressing the level's plain blocks ----
  const wood = planks(), put = (o, x, y, z) => { o.position.set(x, y, z); scene.add(o); return o; }, meshOf = (id) => levels.meshOf(id), wear = (id, material, geometry) => { const m = meshOf(id); if (geometry) { m.geometry.dispose(); m.geometry = geometry; } m.material = material; return m; };
  const red = stripes('#c73529', '#fff3d6'), blue = stripes('#1e6abd', '#fff3d6'), woodLook = new T.MeshStandardMaterial({ map: wood, roughness: 0.8 }), curtain = (c, d) => { const t = paint(256, 64, (g) => { for (let i = 0; i < 16; i++) { const f = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); f.addColorStop(0, d); f.addColorStop(0.5, c); f.addColorStop(1, d); g.fillStyle = f; g.fillRect(i * 16, 0, 16, 64); } }); t.wrapS = T.RepeatWrapping; t.repeat.set(0.35, 1); return new T.MeshStandardMaterial({ map: t, roughness: 0.95 }); };
  const ground = new T.MeshStandardMaterial({ roughness: 1, map: paint(2048, 2048, (g) => {   // 110 m of field, with the paths trodden into it
    const k = 2048 / 110, at = (x, z) => [(x + 55) * k, (z + 63) * k]; g.fillStyle = '#6a9450'; g.fillRect(0, 0, 2048, 2048); for (let i = 0; i < 16000; i++) { g.fillStyle = ['rgba(40,80,30,.16)', 'rgba(190,210,120,.13)'][i % 2]; g.fillRect((i * 7919 % 20480) / 10, (i * 104729 % 20480) / 10, 4, 7); }
    g.strokeStyle = '#cfa56d'; g.lineCap = g.lineJoin = 'round'; const path = (w, ...p) => { g.lineWidth = w * k; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...at(...q))); g.stroke(); };
    path(6, [0, 0], [1, 22], [-1, 46]);
    for (const [grow, tone] of [[1.05, 'rgba(207,165,109,.35)'], [1.02, 'rgba(207,165,109,.5)'], [0.99, '#cfa56d']]) { g.fillStyle = tone; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, w = (1 + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 11 + 1)) * grow; g.lineTo(...at(-1 + Math.cos(a) * 24 * w, -12 + Math.sin(a) * 24 * w)); } g.fill(); }
    for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? 'rgba(120,80,40,.09)' : 'rgba(255,240,200,.07)'; g.fillRect((i * 6151 % 20480) / 10, (i * 88493 % 20480) / 10, 6, 4); }
  }) }); ground.map.wrapS = ground.map.wrapT = T.RepeatWrapping; ground.map.repeat.set(1 / 110, 1 / 110); wear('ground', ground);
  for (const [key, x, cloth, c, d] of [['ring', RING_X, red, '#2c5fa3', '#1b3f74'], ['can', CAN_X, blue, '#8c2f6b', '#5c1a45']]) {
    const drape = curtain(c, d); for (const id of ['back', 'side1', 'side-1']) wear(`${key}-${id}`, drape); const skirt = cloth.clone(); skirt.repeat.set(0.5, 1); wear(`${key}-counter`, new T.MeshStandardMaterial({ map: skirt, roughness: 0.85 }));
    put(mesh([[box(3.8, 0.05, 0.62, '#a16d3e'), 0, 0, 0], ...[-1.95, 1.95].map((px) => [rod(0.06, 0.06, 3.1, '#fff3d6'), px, 0.6, 0.35])]), x, COUNTER.y - 0.024, COUNTER.z); put(awning(4.5, 1.9, -3.7, 3.12, 4, cloth), x, 0, 0); put(sign(key === 'ring' ? 'RING TOSS' : 'BALL SLINGSHOT', 3.4, 0.62), x, 3.75, 1.75);
  }
  wear('ring-table', woodLook); wear('can-shelf', woodLook); wear('ferris-deck', woodLook); wear('wheel-stand', woodLook);
  const prizes = TARGETS.map((t) => { meshOf(`target-${t.id}`).visible = false; const m = t.kind === 'bottle' ? bottle(t.color) : animal(t.id, t.color); return { t, m: put(m, ...t.pos), hop: 0 }; });
  { const parts = []; for (let i = 0; i < 5; i++) for (const [y, dx] of [[2.05, 0]]) { const c = ['#ff8fb3', '#ffc33d', '#71c7ec', '#9b8fe8', '#65c889'][i], x = (i - 2) * 0.72 + dx; parts.push([ball(0.2, c, 1, 1.1, 0.9), x, y + 0.2, 0], [ball(0.16, c), x, y + 0.52, 0.02], [ball(0.05, '#fff3d6', 1, 0.7, 0.7), x, y + 0.48, 0.17]); for (const s of [-1, 1]) parts.push([ball(0.06, c), x + s * 0.12, y + 0.65, 0], [ball(0.02, '#172033'), x + s * 0.06, y + 0.56, 0.17]); } parts.push([box(3.6, 0.06, 0.45, '#a16d3e'), 0, 2.03, 0]); for (const x of [RING_X, CAN_X]) put(mesh(parts), x, 0.25, -3.2); }
  const ringLook = new T.MeshStandardMaterial({ color: '#ffe14d', roughness: 0.35, emissive: '#7a5200', emissiveIntensity: 0.5 }), looks = CAN_COLORS.map(canLook), tin = new T.CylinderGeometry(0.098, 0.098, 0.28, 24), sphere = ballLook();
  for (const x of games.ring.items) wear(x.b.id, ringLook, ringShape()); for (const x of games.sling.items) wear(x.b.id, sphere); for (const o of level.objects) if (o.tag === 'can') wear(o.id, looks[CAN_COLORS.indexOf(o.color)], tin);
  // The slingshot itself: a fork on the counter with two bands that stretch to the ball.
  put(mesh([[rod(0.035, 0.05, 0.3, '#7a4a24'), 0, 0.15, 0], [rod(0.028, 0.034, 0.32, '#7a4a24'), -0.1, 0.4, 0, 0, 0, 0.62], [rod(0.028, 0.034, 0.32, '#7a4a24'), 0.1, 0.4, 0, 0, 0, -0.62], [box(0.4, 0.05, 0.3, '#5e3517'), 0, 0.02, 0]]), CAN_X, COUNTER.y, COUNTER.z + 0.08);
  const bands = [-1, 1].map((s) => { const m = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), new T.MeshStandardMaterial({ color: '#d6352b' })); m.userData.tip = new T.Vector3(CAN_X + s * 0.19, COUNTER.y + 0.52, COUNTER.z + 0.08); scene.add(m); return m; });

  // ---- Prize Wheel ----
  const wheel = new T.Group(); { const face = new T.Mesh(new T.CircleGeometry(WHEEL.r, 64), wheelFace()); face.position.z = 0.06; const pegs = [[tint(new T.TorusGeometry(WHEEL.r, 0.07, 10, 64), '#ffc44d'), 0, 0, 0.03], [rod(WHEEL.r, WHEEL.r, 0.08, '#7a351f', 48), 0, 0, 0, Math.PI / 2], [rod(0.27, 0.3, 0.14, '#fff7e8', 32), 0, 0, 0.1, Math.PI / 2], [ball(0.13, '#d84032', 1, 1, 0.7), 0, 0, 0.18]]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; pegs.push([rod(0.028, 0.028, 0.18, '#fff3d6', 8), Math.sin(a) * (WHEEL.r - 0.07), Math.cos(a) * (WHEEL.r - 0.07), 0.13, Math.PI / 2]); } wheel.add(face, mesh(pegs)); put(wheel, WHEEL_X, WHEEL.y, WHEEL.z); }
  put(mesh([[box(0.34, 2.5, 0.2, '#7a351f'), 0, 1.45, 0], [box(2.2, 0.16, 0.24, '#ffc44d'), 0, 0.46, 0.1], ...[-1.9, 1.9].flatMap((x) => [[rod(0.06, 0.09, 4.5, '#fff3d6'), x, 2.25, 0], [ball(0.14, '#ffc44d'), x, 4.55, 0]])]), WHEEL_X, 0, WHEEL.z - 0.3); put(sign('PRIZE WHEEL', 3.7, 0.56, '#1b3f74'), WHEEL_X, 4.42, WHEEL.z - 0.25);
  for (const [x, y, back] of [[WHEEL_X - 1.3, 4.95, -1.6], [WHEEL_X + 1.3, 4.95, -1.6], [STRONG_X - 1, 6.5, -1.7], [STRONG_X + 1, 6.5, -1.7]]) put(mesh([[rod(0.025, 0.025, -0.3 - back, '#ffc44d', 8), 0, 0.06, (back - 0.3) / 2, Math.PI / 2], [cone(0.2, 0.16, '#7a1812', 16), 0, 0.12, -0.3], [rod(0.025, 0.025, 0.4, '#ffc44d', 8), 0, -0.13, back]]), x, y, 0);
  const flap = put(new T.Group(), WHEEL_X, WHEEL.y + WHEEL.r + 0.2, WHEEL.z + 0.18); { const m = mesh([[cone(0.11, 0.36, '#e23b2e', 4), 0, -0.14, 0, Math.PI, 0, 0], [ball(0.08, '#ffc44d'), 0, 0.03, 0.03]]); flap.add(m); }

  // ---- Strongman ----
  wear('strong-tower', new T.MeshStandardMaterial({ map: paint(256, 1536, (g) => { g.fillStyle = '#b32820'; g.fillRect(0, 0, 256, 1536); g.strokeStyle = '#ffc44d'; g.lineWidth = 12; g.strokeRect(8, 8, 240, 1520); g.fillStyle = '#2a1512'; g.fillRect(108, 60, 40, 1330); const y = (v) => 1536 * (1 - (TOWER.low + (TOWER.high - TOWER.low) * v) / 5.4); g.textAlign = 'center'; for (const [v, word, c] of [[0.2, 'WARM UP', '#c9c2ff'], [0.48, 'SOLID', '#9fd0ff'], [0.7, 'MIGHTY', '#a5f0b8'], [0.87, 'THUNDER', '#ffb09a']]) { g.fillStyle = c; g.fillRect(20, y(v), 80, 8); g.fillRect(156, y(v), 80, 8); g.font = '900 34px Arial'; g.fillText(word, 61, y(v) - 14, 86); g.fillText(Math.round(v * 100), 196, y(v) - 14); } }), roughness: 0.6 }), new T.BoxGeometry(0.9, 5.4, 0.3));
  wear('strong-pad', painted, join([[box(0.62, 0.24, 0.62, '#3b4258'), 0, -0.05, 0], [rod(0.24, 0.27, 0.1, '#e23b2e', 24), 0, 0.12, 0]]));
  const puck = put(mesh([[box(0.2, 0.16, 0.12, '#ffe45e', '#ff9a2e')]], new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ff9a2e', emissiveIntensity: 0.6 })), STRONG_X, TOWER.low, -1.55), bellLook = new T.MeshStandardMaterial({ color: '#ffc93d', metalness: 0.75, roughness: 0.25, emissive: '#ffb020', emissiveIntensity: 0.1 }), bell = put(new T.Mesh(new T.SphereGeometry(0.34, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), bellLook), STRONG_X, 5.36, -1.55); put(sign('STRONGMAN', 2.5, 0.5, '#1b3f74'), STRONG_X, 6.05, -1.7);
  const mallet = new T.Group(); mallet.add(mesh([[rod(0.03, 0.036, 1.25, '#b98046', 10), 0, 0, -0.62, Math.PI / 2], [rod(0.17, 0.17, 0.42, '#7a351f', 20), 0, 0, -1.2], [rod(0.185, 0.185, 0.06, '#ffc44d', 20), 0, 0.16, -1.2], [rod(0.185, 0.185, 0.06, '#ffc44d', 20), 0, -0.16, -1.2]])); mallet.rotation.order = 'YXZ'; mallet.rotation.y = 0.8; put(mallet, STRONG_X + 0.86, 0.95, 0.62);
  const gauge = put(new T.Group(), STRONG_X, 1.5, -1.42), zoneLook = new T.MeshBasicMaterial({ color: '#7dff6b' }), zone = new T.Mesh(new T.PlaneGeometry(0.34, 0.2), zoneLook), core = new T.Mesh(new T.PlaneGeometry(0.075, 0.2), new T.MeshBasicMaterial({ color: '#ffffff' })), needle = mesh([[cone(0.075, 0.16, '#ffe45e', 4), 0, 0.23, 0, Math.PI], [box(0.028, 0.3, 0.02, '#ffe45e'), 0, 0.02, 0]], new T.MeshBasicMaterial({ vertexColors: true }));
  gauge.add(mesh([[box(2.75, 0.52, 0.08, '#ffc44d'), 0, 0.03, -0.05], [box(2.66, 0.43, 0.09, '#1b2438'), 0, 0.03, -0.045]]), new T.Mesh(new T.PlaneGeometry(2.5, 0.2), new T.MeshBasicMaterial({ map: paint(512, 16, (g) => { const f = g.createLinearGradient(0, 0, 512, 0); for (const [at, c] of [[0, '#33426b'], [0.5, '#6b4a8c'], [1, '#33426b']]) f.addColorStop(at, c); g.fillStyle = f; g.fillRect(0, 0, 512, 16); }) })), zone, core, needle); gauge.children[1].position.z = 0.005; zone.position.z = 0.01; core.position.z = 0.014; needle.position.z = 0.03;

  // ---- the rides ----
  const big = put(ferrisWheel(), FERRIS.x, FERRIS.y, FERRIS.z), cars = Array.from({ length: FERRIS.cars }, (_, i) => put(gondola(i === 0), 0, 0, 0)); { const legs = []; for (const z of [-3.2, -1.85]) for (const s of [-1, 1]) legs.push([rod(0.16, 0.24, 11, '#5b65a6', 10), s * 2.25, FERRIS.y / 2, z, 0, 0, s * 0.42]); for (const s of [-1, 1]) legs.push([rod(0.07, 0.07, 1.9, '#ffc44d', 8), s * 5.6 - 0.9 * s, 0.95, 3.1]); put(mesh(legs), FERRIS.x, 0, FERRIS.z); } put(sign('STARLIGHT WHEEL', 9.6, 0.8, '#1d2355'), FERRIS.x, 1.35, FERRIS.z + 3.15);
  put(carousel(), ELEPHANTS.x, 0, ELEPHANTS.z); const herd = Array.from({ length: ELEPHANTS.count }, (_, i) => { const e = elephant(i); scene.add(e.group); e.arm = mesh([[rod(0.075, 0.075, 1, '#eee4c8', 8), 0, 0, 0]]); scene.add(e.arm); return e; }); put(sign('FLYING ELEPHANTS', 4.6, 0.72, '#6a397c'), ELEPHANTS.x, 4.75, ELEPHANTS.z + 2.9);

  // ---- the rest of the fair: hills, trees, tents and strings of lights ----
  const wild = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  { const far = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, r = 105 + wild(i) * 22; far.push([tint(new T.ConeGeometry(18 + wild(i + 40) * 14, 7 + wild(i + 80) * 11, 9), '#6f8aa0', '#567a62'), Math.cos(a) * r, 2, -8 + Math.sin(a) * r, 0, i]); } const hills = mesh(far, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); hills.castShadow = false; scene.add(hills);
    const field = new T.Mesh(new T.CircleGeometry(140, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#5f8a49', roughness: 1 })); field.position.set(0, -0.06, -8); scene.add(field); }
  { const tree = join([[rod(0.14, 0.2, 1.4, '#6b4a2e', 7), 0, 0.7, 0], [tint(new T.IcosahedronGeometry(1.25, 1), '#6fa552', '#3f7038'), 0, 2.3, 0], [tint(new T.IcosahedronGeometry(0.85, 1), '#7fb35c', '#4a7d3e'), 0.6, 2.9, 0.2]]), spots = []; for (let i = 0; i < 150; i++) { const a = wild(i) * 6.283, r = 33 + wild(i + 200) * 20, x = Math.cos(a) * r, z = -10 + Math.sin(a) * r; if (Math.abs(x) < 8 && z > 0) continue; spots.push([x, z, 0.9 + wild(i + 400) * 1.1, wild(i) * 6]); } const trees = new T.InstancedMesh(tree, painted, spots.length), o = new T.Object3D(); spots.forEach(([x, z, s, turn], i) => { o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = turn; o.updateMatrix(); trees.setMatrixAt(i, o.matrix); }); trees.castShadow = true; scene.add(trees); }
  for (const [x, z, r, h, cloth] of [[-24, -18, 4.2, 3, red], [22, -8, 3.4, 2.6, blue], [1.5, -38, 5, 3.4, red], [30, -31, 4, 3, red], [-27, -36, 4.4, 3, blue]]) { const t = cloth.clone(); t.repeat.set(3, 1); const look = new T.MeshStandardMaterial({ map: t, roughness: 0.9, side: T.DoubleSide }), wall = put(new T.Mesh(new T.CylinderGeometry(r, r, h, 24, 1, true), look), x, h / 2, z), roof = put(new T.Mesh(new T.ConeGeometry(r * 1.15, h * 0.8, 24, 1, true), look), x, h * 1.4, z); wall.castShadow = roof.castShadow = true; put(mesh([[rod(0.04, 0.04, 1, '#fff3d6', 6), 0, 0, 0], [box(0.6, 0.34, 0.02, '#ffc44d'), 0.3, 0.3, 0]]), x, h * 1.8 + 0.4, z); }
  // Bulbs are one batch. Each has a place, a colour and a turn in the slow chase; those on the big wheel move with it.
  const bulbs = [], POLES = [[-17.5, -5.2], [-9.75, -5.2], [-3.1, -5.2], [3.3, -5.2], [10.6, -5.2]], WARM = ['#ffd27a', '#ff7a6b', '#7fd8ff', '#ffe98a', '#a8f09a'], along = (n, at, color) => { for (let i = 0; i < n; i++) bulbs.push({ p: at(i / (n - 1), i), c: new T.Color(color || WARM[i % 5]), k: i }); };
  put(mesh(POLES.flatMap(([x, z]) => [[rod(0.05, 0.08, 4.8, '#4a3b4f'), x, 2.4, z], [ball(0.13, '#ffc44d'), x, 4.85, z]])), 0, 0, 0); for (let i = 0; i < 4; i++) { const [a, z] = POLES[i], [b] = POLES[i + 1]; along(15, (t) => [a + (b - a) * t, 4.7 - 0.7 * 4 * t * (1 - t), z]); }
  for (const x of [RING_X, CAN_X]) along(16, (t) => [x - 2.2 + 4.4 * t, 3.2, 1.96], '#ffd27a'); for (const [x, y, z, w, h] of [[WHEEL_X, 4.42, WHEEL.z - 0.18, 3.8, 0.66], [STRONG_X, 6.05, -1.64, 2.6, 0.6], [ELEPHANTS.x, 4.75, ELEPHANTS.z + 2.97, 4.7, 0.82], [FERRIS.x, 1.35, FERRIS.z + 3.22, 9.7, 0.9]]) for (const s of [-1, 1]) along(Math.round(w * 4), (t) => [x - w / 2 + w * t, y + s * h / 2, z], '#ffe08a');
  along(26, (_, i) => { const a = i / 26 * 6.283; return [WHEEL_X + Math.sin(a) * (WHEEL.r + 0.13), WHEEL.y + Math.cos(a) * (WHEEL.r + 0.13), WHEEL.z - 0.02]; }); along(36, (_, i) => { const a = i / 36 * 6.283; return [ELEPHANTS.x + Math.sin(a) * 3.1, 5.35, ELEPHANTS.z + Math.cos(a) * 3.1]; }); along(60, (_, i) => { const a = i / 60 * 6.283; return [ELEPHANTS.x + Math.sin(a) * 7.4, 0.24, ELEPHANTS.z + Math.cos(a) * 7.4]; });
  const wired = bulbs.length; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 48; i++) bulbs.push({ a: i / 48 * 6.283, r: ring ? FERRIS.r * 0.62 : FERRIS.r + 0.14, c: new T.Color(ring ? '#ff7fa0' : i % 2 ? '#6ff0ff' : '#ffe45e'), k: i });
  for (let i = 0; i < FERRIS.cars; i++) for (let j = 1; j < 7; j++) bulbs.push({ a: i / FERRIS.cars * 6.283, r: FERRIS.r * j / 7.4, c: new T.Color('#bfe2ff'), k: j * 2 });
  const strung = new T.InstancedMesh(new T.SphereGeometry(0.055, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), bulbs.length), spot = new T.Matrix4(), shade = new T.Color(); strung.frustumCulled = false; scene.add(strung); bulbs.forEach((b, i) => { if (b.p) strung.setMatrixAt(i, spot.makeTranslation(...b.p)); });
  function light(time) {
    const turn = games.ferris.angle; for (let i = wired; i < bulbs.length; i++) { const b = bulbs[i], a = b.a + turn, s = 1.9; strung.setMatrixAt(i, spot.makeScale(s, s, s).setPosition(FERRIS.x + Math.sin(a) * b.r, FERRIS.y - Math.cos(a) * b.r, FERRIS.z - 1.05)); } strung.instanceMatrix.needsUpdate = true;
    bulbs.forEach((b, i) => strung.setColorAt(i, shade.copy(b.c).multiplyScalar(calm ? 0.95 : 0.72 + 0.36 * Math.sin(time * 2.6 - b.k * 1.05)))); strung.instanceColor.needsUpdate = true;   // a gentle wave, well under three flashes a second
  }

  // ---- confetti, sparkles and fireworks ----
  const N = low ? 900 : 2200, dots = Array.from({ length: N }, () => ({ life: 0 })), place = new Float32Array(N * 3).fill(-999), tone = new Float32Array(N * 4), size = new Float32Array(N), cloudShape = new T.BufferGeometry(); let next = 0;
  for (const [name, list, n] of [['position', place, 3], ['color', tone, 4], ['size', size, 1]]) cloudShape.setAttribute(name, new T.BufferAttribute(list, n));
  const cloud = new T.Points(cloudShape, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { scale: { value: 600 } }, vertexShader: 'attribute vec4 color; attribute float size; uniform float scale; varying vec4 c; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = size * scale / max(0.1, -p.z); }', fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(c.rgb, c.a * smoothstep(0.5, 0.2, d)); }' })); cloud.frustumCulled = false; scene.add(cloud);
  function spray(at, { n = 30, speed = 2, colors = ['#ffc44d'], s = 0.05, life = 1.2, fall = 5, up = 1, drag = 1.2 } = {}) {
    if (low) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const d = dots[next], z = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - z * z), v = speed * (0.75 + Math.random() * 0.35); shade.set(colors[i % colors.length]).convertLinearToSRGB(); Object.assign(d, { life: life * (0.6 + Math.random() * 0.5), v: [Math.cos(a) * q * v, z * v + up, Math.sin(a) * q * v], fall, drag, s }); d.full = d.life; place.set(at, next * 3); tone.set([shade.r, shade.g, shade.b, 1], next * 4); next = (next + 1) % N; }
  }
  function drift(dt) {
    dots.forEach((d, i) => { if (d.life <= 0) { if (tone[i * 4 + 3]) { tone[i * 4 + 3] = 0; place[i * 3 + 1] = -999; } return; } d.life -= dt; const k = Math.exp(-d.drag * dt); d.v[1] -= d.fall * dt; for (let j = 0; j < 3; j++) { d.v[j] *= k; place[i * 3 + j] += d.v[j] * dt; } size[i] = d.s; tone[i * 4 + 3] = Math.max(0, Math.min(1, d.life / d.full * 1.8)); });
    for (const n of ['position', 'color', 'size']) cloudShape.attributes[n].needsUpdate = true; cloud.material.uniforms.scale.value = height * ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  // ---- the dotted aiming line ----
  const trail = new T.InstancedMesh(new T.SphereGeometry(0.02, 8, 6), new T.MeshBasicMaterial({ color: '#fff6c9', depthTest: false, transparent: true, opacity: 0.95 }), 60), halo = new T.Mesh(new T.TorusGeometry(0.17, 0.014, 8, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#8dff6b', depthTest: false, transparent: true })); trail.frustumCulled = false; trail.renderOrder = 5; halo.renderOrder = 6; scene.add(trail, halo);
  function aim(time) {
    const { points, hit } = games.path(); trail.count = Math.min(60, points.length); points.slice(0, 60).forEach((p, i) => trail.setMatrixAt(i, spot.makeScale(1 - i * 0.008, 1 - i * 0.008, 1 - i * 0.008).setPosition(...p))); trail.instanceMatrix.needsUpdate = true;
    halo.visible = !!hit; if (hit) { const can = !!hit.b; halo.rotation.x = can ? Math.PI / 2 : 0; halo.scale.setScalar((can ? 1.05 : 1) + 0.06 * Math.sin(time * 5)); if (can) halo.position.set(hit.b.p[0], hit.b.p[1], hit.b.p[2] + 0.15); else halo.position.set(hit.pos[0], hit.top + 0.04, hit.pos[2]); }
  }

  // ---- the camera ----
  const eye = new T.Vector3(), look = new T.Vector3(), goEye = new T.Vector3(), goLook = new T.Vector3(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0), from = new T.Vector3(); let jump = true, swing = 1, turned = { yaw: 0, pitch: 0 }, before = '', shake = 0;
  function stand(mode, time) {
    const s = STOPS[mode], thin = camera.aspect < 0.8, free = Math.max(0.35, 1 - (inset.top + inset.bottom) / height), half = Math.tan(FOV * Math.PI / 360), far = Math.max(s.tall / 2 / half / free, (thin && mode === 'home' ? 21 : s.wide) / 2 / half / camera.aspect);
    from.set(...s.from); if (thin && mode === 'ferris') from.y = 0.16; if (thin && mode === 'elephant') from.x = 0.32; /* over the top of the booths */ from.normalize(); if (mode === 'home' && !calm) from.applyAxisAngle(up, Math.sin(time * 0.12) * 0.16); goLook.set(...s.look); goLook.y += (inset.top - inset.bottom) / height * far * half; goEye.copy(goLook).addScaledVector(from, far); goEye.y = Math.max(0.6, goEye.y);
  }
  function ride(mode) {   // sitting in the gondola, or just behind your elephant's head
    let yaw, at; if (mode === 'ferris') { const p = games.carAt(0); at = v.set(p[0], p[1] - 0.55, p[2]); yaw = turned.yaw; goEye.set(at.x - Math.sin(yaw) * 0.55, at.y, at.z - Math.cos(yaw) * 0.55); } else { const e = games.elephantAt(games.elephant.chosen); yaw = e.yaw + turned.yaw; goEye.set(e.pos[0] - Math.sin(e.yaw) * 1.9, e.pos[1] + 2.25, e.pos[2] - Math.cos(e.yaw) * 1.9); }
    const pitch = (mode === 'ferris' ? -0.16 : -0.34) + turned.pitch - (mode === 'ferris' ? 0 : (inset.bottom - inset.top) / height * FOV * Math.PI / 360); goLook.set(goEye.x + Math.sin(yaw) * Math.cos(pitch), goEye.y + Math.sin(pitch), goEye.z + Math.cos(yaw) * Math.cos(pitch));
  }
  const between = (m, a, b, base = 1) => { v.subVectors(b, a); const l = v.length() || 1e-4; m.position.copy(a).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(up, v.divideScalar(l)); m.scale.set(1, l / base, 1); };
  let slowFor = 0, malletAt = 2; const p1 = new T.Vector3(), p2 = new T.Vector3();
  return {
    renderer, camera, scene, spray, wheelCentre: () => { v.set(WHEEL_X, WHEEL.y, WHEEL.z).project(camera); return [(v.x + 1) / 2 * width, (1 - v.y) / 2 * height]; },
    set inset(i) { inset = i; }, lookRound(x, y) { turned.yaw -= x; turned.pitch = Math.min(1.1, Math.max(-0.95, turned.pitch + y)); }, cut() { jump = true; }, shake(n) { if (!calm) shake = Math.min(0.06, shake + n); }, hop(id) { const p = prizes.find((x) => x.t.id === id); if (p) p.hop = 1; },
    set sky(name) { sky = name; lights.sync({ ...level, sky: SKIES[name] }); }, get sky() { return sky; },
    draw(dt, time, { a, onboard }) {
      const { mode } = games, parts = games.world.parts; levels.showParts(parts); for (const t of TARGETS) meshOf(`target-${t.id}`).visible = false; levels.moveLoose(physics, a);
      for (const [key, items] of [['ring', games.ring.items], ['sling', games.sling.items]]) for (const x of items) {   // what is in your hand, or round a bottle, is not the physics' business
        const m = meshOf(x.b.id); if (x.state === 'hand') { m.visible = mode === key; const h = games.hand(); if (m.visible) m.position.set(...h); m.rotation.set(key === 'ring' ? 0.12 : 0, 0, 0); m.userData.still = null; } else if (x.state === 'on') { m.visible = true; m.position.set(...x.pos); m.rotation.set(x.turn, 0, x.turn * 0.6); m.userData.still = null; }
      }
      const ready = mode === 'sling' && games.sling.hand ? games.hand() : [CAN_X, COUNTER.y + 0.46, COUNTER.z + 0.12]; for (const b of bands) { p2.set(...ready); p2.z += 0.08; between(b, b.userData.tip, p2); }
      for (const p of prizes) { p.hop = Math.max(0, p.hop - dt * 1.4); const h = p.hop; p.m.rotation.z = Math.sin(h * 22) * 0.12 * h; p.m.scale.setScalar(1 + 0.06 * h); }
      wheel.rotation.z = -games.wheel.angle; flap.rotation.z = (games.wheel.tick || 0) * -0.5 * (Math.sign(games.wheel.speed) || 1);
      const s = games.strong, w = s.swing, want = w ? (w.t < 0.2 ? 2.1 - 2.55 * (w.t / 0.2) ** 2 : Math.min(2.1, -0.45 + Math.max(0, w.t - 0.4) * 3.6)) : 2.1; malletAt = w ? want : malletAt + (want - malletAt) * (1 - Math.exp(-8 * dt)); mallet.rotation.x = malletAt; puck.position.y = TOWER.low + (TOWER.high - TOWER.low) * s.puck;
      needle.position.x = (s.meter - 0.5) * 2.5; zone.position.x = core.position.x = (s.sweet - 0.5) * 2.5; zoneLook.color.setHSL(0.31, 0.95, 0.55 + 0.1 * Math.sin(time * 4)); bell.rotation.z = Math.sin(time * 30) * 0.12 * Math.min(1, s.bell); bellLook.emissiveIntensity = 0.1 + Math.min(1, s.bell) * 0.7;
      big.rotation.z = games.ferris.angle; cars.forEach((c, i) => { c.position.set(...games.carAt(i)); c.rotation.z = Math.sin(time * 1.3 + i) * 0.03 * (games.ferris.speed / 0.3); });
      herd.forEach((e, i) => { const { pos, yaw } = games.elephantAt(i), mine = i === games.elephant.chosen, fast = games.elephant.speed / 0.55; e.group.position.set(...pos); e.group.rotation.set(0, yaw, -0.16 * fast, 'YXZ'); e.gold.visible = mine; e.red.visible = !mine; e.ears.forEach((ear, k) => { ear.rotation.y = (k ? 1 : -1) * (0.45 + 0.35 * Math.sin(time * (2 + 5 * fast) + i)); }); p1.set(ELEPHANTS.x, 1.5, ELEPHANTS.z); p2.set(pos[0], pos[1] - 0.45, pos[2]); between(e.arm, p1, p2); });
      light(time); aim(time); drift(dt);
      const riding = onboard && (mode === 'ferris' || mode === 'elephant'), key = mode + riding; if (key !== before) { swing = 0; turned = { yaw: 0, pitch: 0 }; before = key; if (calm) jump = true; } if (riding) ride(mode); else stand(mode, time); swing = Math.min(1, swing + dt / 1.6);
      const k = jump ? 1 : swing >= 1 ? (riding ? 1 : 1 - Math.exp(-6 * dt)) : 1 - Math.exp(-(2 + 12 * swing ** 3) * dt); if (riding && swing > 0.4 || jump) { const q = jump ? 1 : Math.min(1, k + (swing - 0.4) * 0.5); eye.lerp(goEye, q); look.lerp(goLook, q); } else { eye.lerp(goEye, k); look.lerp(goLook, k); } jump = false;
      shake = Math.max(0, shake - dt * 0.12); camera.position.copy(eye); camera.position.x += Math.sin(time * 61) * shake; camera.position.y += Math.sin(time * 73) * shake; camera.lookAt(look);
      const f = STOPS[mode].look; lights.update(dt, { focus: mode === 'home' ? [-3, 0, -4] : [f[0], 0, f[2]], seconds: time }); renderer.render(scene, camera);
    },
    /** Draw fewer dots when the computer cannot keep up. */
    pace(dt) { slowFor = dt > 0.027 ? slowFor + dt : Math.max(0, slowFor - dt * 0.5); if (slowFor > 2.5 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.8); slowFor = 0; resize(); } },
  };
}
