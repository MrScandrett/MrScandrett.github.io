// Grimoire — the 3D asset library for Crawlspace.
//
// Every model here is generated from primitives at load time: there are no
// meshes to download, no pictures, no rigs. Even the grain of the stone is
// worked out by stone.js, and scenery.js grows the moss on it. Rogue drew this dungeon as
// characters on a terminal because a terminal was all it had; this kit builds
// the thing each character stood for and lights it with one carried flame.
//
// The unifying rule is the inverse of a vector game's: nothing glows on its
// own. Every model is a flat-shaded solid with dark carved seams, visible only
// because something nearby is burning. Stone is quarried by hand here, so
// every block gets a seeded wobble in scale and rotation — a perfectly square
// dungeon reads as a spreadsheet, not a ruin.
//
// Convention for every model: one unit is one map cell, +X is east, +Y is
// north (the map's row index runs the other way, so the caller negates it),
// and +Z is up with the floor surface at z = 0.
import { THREE } from "../../../assets/vendor/three-bundle.min.js";
import { createStone } from "./stone.js";

export const PALETTE = {
  dark: "#07060a",
  // Stone is deliberately kept grey and a little cold. Everything warm in the
  // picture should be coming from a flame, not from the rock's own colour.
  flagstone: "#7d7463",
  rubble: "#615343",
  masonry: "#5f594a", // kept under the floor's tone so the walls frame it
  mortar: "#231d18",
  memory: "#3d4c66", // the cold tint of a room you are only remembering
  torch: "#ffb457",
  flame: "#ffd9a0",
  lantern: "#ffcb7a",
  gold: "#e8b64c",
  elixir: "#6fe0b0",
  cloak: "#8c3f3a",
  // Dressed stone, cut brighter and cooler than the floor it interrupts, so
  // the one tile that matters most on a level is the one you cannot miss.
  stairs: "#9a958a",
};

const CELL = 1;

// --- Shared plumbing ------------------------------------------------------

// One radial-gradient sprite, shared by every flame, ember and mote.
let glowTexture = null;
export function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const size = 64;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

export function seededRandom(seed) {
  let t = seed + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stone, wood, hide: matte, unlit until a torch finds it. Metalness stays at
// zero for everything but coin and lantern brass.
function hewnMaterial(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: opts.roughness ?? 0.95,
    metalness: opts.metalness ?? 0,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });
}

// The workhorse: a box, positioned by the centre of its footprint and the
// height it rises to. Saves a translate() at every call site below.
function block(w, d, h, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), material);
  mesh.position.set(x, y, z + h / 2);
  return mesh;
}

function glowSprite(color, scale, opacity = 0.55) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sprite.scale.setScalar(scale);
  return sprite;
}

// --- Floors and walls -----------------------------------------------------
//
// Tiles are instanced: a level is a couple of thousand cells, and rebuilding
// them per frame would be the only expensive thing in the game. Each kind gets
// one geometry, one material, and a per-instance matrix and colour. The colour
// is what carries Rogue's seen-versus-visible distinction, so a whole level's
// worth of memory updates in one buffer write per turn.

// Slabs are cut a little smaller than their cell so the black underneath
// shows through as mortar. No extra geometry, and the grid still reads.
function flagstoneGeometry() {
  const geo = new THREE.BoxGeometry(CELL * 0.98, CELL * 0.98, 0.1);
  geo.translate(0, 0, -0.05);
  return geo;
}

function rubbleGeometry() {
  const geo = new THREE.BoxGeometry(CELL, CELL, 0.07);
  geo.translate(0, 0, -0.035);
  return geo;
}

// Walls are two courses — a block and a narrower cap — so the top edge catches
// torchlight and the coping line reads from the tilted camera. Kept low on
// purpose: at the camera's tilt a wall this tall hides four tenths of a cell
// behind it, which is enough to feel like an enclosure and not enough to hide
// anything the player needs to see.
function wallGeometry() {
  const geo = new THREE.BoxGeometry(CELL, CELL, 0.58);
  geo.translate(0, 0, 0.29);
  return geo;
}

function wallCapGeometry() {
  const geo = new THREE.BoxGeometry(CELL * 0.86, CELL * 0.86, 0.12);
  geo.translate(0, 0, 0.64);
  return geo;
}

const TILE_KINDS = {
  floor: { geometry: flagstoneGeometry, color: PALETTE.flagstone, jitter: 0.015 },
  // The cobbles and courses run on from one cell to the next, so these sit square.
  rubble: { geometry: rubbleGeometry, color: PALETTE.rubble, jitter: 0 },
  wall: { geometry: wallGeometry, color: PALETTE.masonry, jitter: 0 },
  wallCap: { geometry: wallCapGeometry, color: PALETTE.masonry, jitter: 0.04 },
};

// Builds one InstancedMesh for a kind of tile. `cells` is a list of
// {x, y, seed}; the returned mesh carries a setTint(index, color) helper so
// the caller can repaint memory without knowing about instance matrices.
export function createTileLayer(kind, cells, site) {
  const spec = TILE_KINDS[kind];
  const geometry = spec.geometry();
  // Which of the four slabs in the picture each cell is paved with. The top of a
  // wall only gets the sound ones: a crack up there means something.
  const pick = Float32Array.from({ length: Math.max(cells.length, 1) * 2 }, (_, i) =>
    kind === "wallCap" && i % 2 ? 0 : seededRandom((cells[i >> 1]?.seed ?? 0) * 2 + (i % 2) + 7)() < 0.5 ? 0 : 1);
  geometry.setAttribute("pick", new THREE.InstancedBufferAttribute(pick, 2));
  const material = createStone(kind, spec.color, site);
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(cells.length, 1));
  mesh.count = cells.length;
  // Three measures a layer once, the first time it is drawn, when only the
  // first room has been uncovered. Left to cull by that, it would drop the
  // whole floor as soon as the first room was off screen.
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.receiveShadow = true;
  mesh.castShadow = kind === "wall" || kind === "wallCap";

  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 0, 1);
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const shade = new THREE.Color();
  // Base shades are kept so visibility tinting can multiply into the stone's
  // own tone rather than erasing it.
  const shades = new Float32Array(cells.length);

  cells.forEach((cell, i) => {
    const rnd = seededRandom(cell.seed);
    // Hand-cut stone: a degree or two of rotation and a few percent of scale.
    quat.setFromAxisAngle(axis, (rnd() - 0.5) * spec.jitter * 6);
    const s = 1 + (rnd() - 0.5) * spec.jitter;
    scale.set(s, s, 1 + (rnd() - 0.5) * spec.jitter * 2);
    pos.set(cell.x, cell.y, (rnd() - 0.5) * (spec.jitter ? 0.03 : 0));
    matrix.compose(pos, quat, scale);
    mesh.setMatrixAt(i, matrix);
    shades[i] = 0.82 + rnd() * 0.36;
    mesh.setColorAt(i, shade.setScalar(shades[i]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.userData.shades = shades;
  mesh.userData.cells = cells;
  // A copy of the placements, so a tile the player has never seen can be
  // collapsed to a zero matrix and put back later. Tinting it black is not
  // enough: a black stone still catches a specular highlight and ghosts.
  mesh.userData.matrices = mesh.instanceMatrix.array.slice();
  return mesh;
}

// --- Stairs ---------------------------------------------------------------
// Rogue's '>' was a promise that the floor keeps going. Five courses of stone
// stepping down into a shaft that is simply not lit.
export function createStairs() {
  const group = new THREE.Group();
  const stone = hewnMaterial(PALETTE.stairs, { roughness: 0.85 });

  // The shaft is open toward the camera and steps down away from it, so the
  // treads stay visible instead of hiding behind their own near lip. The only
  // solid thing down there is the floor of the dark it leads into.
  const bottom = new THREE.Mesh(
    new THREE.PlaneGeometry(CELL * 0.9, CELL * 0.9),
    new THREE.MeshBasicMaterial({ color: "#000000" })
  );
  bottom.position.z = -0.78;
  group.add(bottom);

  // Four chunky treads rather than a fine flight: from almost overhead a stair
  // only reads as a stack of parallel bars, so the bars have to be big enough
  // to count at a glance.
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const width = CELL * (0.82 - i * 0.05);
    const step = block(width, CELL * 0.19, 0.14, stone, 0, -CELL * 0.32 + i * 0.2, -0.08 - i * 0.19);
    step.rotation.z = (i % 2 ? 1 : -1) * 0.012;
    group.add(step);
  }

  // Two cheek walls, so the treads read as cut into the floor rather than
  // floating over a hole.
  for (const side of [-1, 1]) {
    const cheek = block(0.08, CELL * 0.86, 0.62, stone, side * 0.44, 0.03, -0.66);
    group.add(cheek);
  }

  // A draught comes up the shaft: one faint, cold, slow-breathing glow.
  const draught = glowSprite("#5f7fa8", 1.5, 0.16);
  draught.position.z = 0.2;
  group.add(draught);
  group.userData.draught = draught;
  return group;
}

// --- Torches --------------------------------------------------------------
// Bracket, socket, flame. The flame is two sprites at different scales so the
// flicker has a core and a halo rather than pulsing as one flat disc.
export function createTorch() {
  const group = new THREE.Group();
  const iron = hewnMaterial("#3b332c", { roughness: 0.6, metalness: 0.35 });
  const wood = hewnMaterial("#54402c");

  group.add(block(0.08, 0.22, 0.06, iron, 0, -0.1, 0.52));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.34, 6), wood);
  shaft.rotation.x = Math.PI / 2.6;
  shaft.position.set(0, -0.2, 0.66);
  group.add(shaft);

  const core = glowSprite(PALETTE.flame, 0.4, 0.9);
  core.position.set(0, -0.26, 0.82);
  // Kept small and faint on purpose: the halo should suggest hot air above the
  // flame, not paint a disc over the wall the sconce is bolted to.
  const halo = glowSprite(PALETTE.torch, 1.1, 0.18);
  halo.position.copy(core.position);
  group.add(halo, core);

  group.userData.core = core;
  group.userData.halo = halo;
  return group;
}

// One flicker curve, shared by every flame in the level so they breathe
// together without ever landing on the same frame.
export function flicker(time, phase) {
  return (
    0.82 +
    Math.sin(time * 0.011 + phase) * 0.1 +
    Math.sin(time * 0.037 + phase * 2.3) * 0.06 +
    Math.sin(time * 0.083 + phase * 5.1) * 0.03
  );
}

// --- The adventurer -------------------------------------------------------
// Rogue's '@' is you, and the only thing you actually bring down here is the
// light. So the model is mostly a cloak: a hooded cone with a lantern held out
// to one side, and the game's key light hangs off that lantern.
export function createAdventurer() {
  const group = new THREE.Group();
  const cloak = hewnMaterial(PALETTE.cloak, { roughness: 0.9 });
  const skin = hewnMaterial("#2a2018");
  const brass = hewnMaterial("#b98b3c", { roughness: 0.35, metalness: 0.7 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.62, 7), cloak);
  body.rotation.x = Math.PI / 2;
  body.position.z = 0.31;
  group.add(body);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 5), cloak);
  shoulders.position.z = 0.6;
  shoulders.scale.set(1, 1, 0.7);
  group.add(shoulders);

  // The hood reads as a face only because it is darker than the cloak.
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 6), cloak);
  hood.rotation.x = Math.PI / 2;
  hood.position.set(0, -0.02, 0.76);
  group.add(hood);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), skin);
  face.position.set(0, -0.09, 0.72);
  group.add(face);

  // Lantern: brass cage, a burning core, and the pool of light it throws.
  const arm = new THREE.Group();
  arm.position.set(0.26, -0.04, 0.52);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 6), brass);
  cage.rotation.x = Math.PI / 2;
  arm.add(cage);
  const wick = glowSprite(PALETTE.lantern, 0.45, 0.9);
  arm.add(wick);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 4, 8), brass);
  bail.position.z = 0.12;
  arm.add(bail);
  group.add(arm);

  group.userData.cloak = cloak;
  group.userData.arm = arm;
  group.userData.wick = wick;
  group.userData.body = body;
  return group;
}

// --- Bestiary -------------------------------------------------------------
// One builder per letter Rogue would have printed. They are deliberately built
// from different primitives rather than one rescaled humanoid, because on a
// tilted top-down camera the silhouette is all the player gets to read: the
// rat is long and low, the snake is a coil, the troll breaks the wall line.

function creature(parts, opts = {}) {
  const group = new THREE.Group();
  for (const part of parts) group.add(part);
  group.userData.bobHeight = opts.bobHeight ?? 0.04;
  group.userData.bobSpeed = opts.bobSpeed ?? 0.006;
  return group;
}

function rat() {
  const fur = hewnMaterial("#8a7263");
  const dark = hewnMaterial("#3d3028");
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), fur);
  body.scale.set(1.35, 0.9, 0.72);
  body.position.z = 0.14;
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 5), fur);
  snout.rotation.x = -Math.PI / 2;
  snout.position.set(0, -0.24, 0.12);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.34, 4), dark);
  tail.rotation.x = Math.PI / 2.3;
  tail.position.set(0.02, 0.28, 0.1);
  const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 4), dark);
  ear.rotation.x = -Math.PI / 2;
  ear.position.set(-0.09, -0.08, 0.26);
  const ear2 = ear.clone();
  ear2.position.x = 0.09;
  return creature([body, snout, tail, ear, ear2], { bobHeight: 0.02, bobSpeed: 0.012 });
}

function snake() {
  const scale = hewnMaterial("#4b7c46", { roughness: 0.6 });
  const belly = hewnMaterial("#8fa356", { roughness: 0.6 });
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 5, 12), scale);
  coil.position.z = 0.08;
  const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.06, 5, 10), belly);
  coil2.position.z = 0.17;
  coil2.rotation.z = 0.6;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.26, 5), scale);
  neck.rotation.x = 0.35;
  neck.position.set(0, -0.06, 0.34);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 5), scale);
  head.rotation.x = -Math.PI / 2.1;
  head.position.set(0, -0.18, 0.44);
  return creature([coil, coil2, neck, head], { bobHeight: 0.03, bobSpeed: 0.005 });
}

function humanoid(opts) {
  const hide = hewnMaterial(opts.skin);
  const cloth = hewnMaterial(opts.cloth);
  const steel = hewnMaterial("#575d63", { roughness: 0.4, metalness: 0.6 });
  const s = opts.scale;
  const parts = [];

  const legs = block(0.2 * s, 0.16 * s, 0.22 * s, cloth, 0, 0, 0);
  const torso = block(0.3 * s, 0.2 * s, 0.3 * s, hide, 0, 0, 0.2 * s);
  torso.rotation.z = 0.08;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 * s, 0), hide);
  head.position.z = 0.6 * s;
  parts.push(legs, torso, head);

  if (opts.ears) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05 * s, 0.16 * s, 4), hide);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(-0.16 * s, 0, 0.62 * s);
    const ear2 = ear.clone();
    ear2.rotation.z = -Math.PI / 2;
    ear2.position.x = 0.16 * s;
    parts.push(ear, ear2);
  }
  if (opts.tusks) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.025 * s, 0.1 * s, 4), hewnMaterial("#d8cfae"));
    tusk.position.set(-0.06 * s, -0.09 * s, 0.6 * s);
    const tusk2 = tusk.clone();
    tusk2.position.x = 0.06 * s;
    parts.push(tusk, tusk2);
  }
  if (opts.weapon === "spear") {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.018 * s, 0.7 * s, 4), hewnMaterial("#5b4530"));
    shaft.rotation.x = 0.12;
    shaft.position.set(0.22 * s, 0.02 * s, 0.35 * s);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045 * s, 0.14 * s, 4), steel);
    tip.position.set(0.22 * s, 0.06 * s, 0.75 * s);
    parts.push(shaft, tip);
  }
  if (opts.weapon === "axe") {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * s, 0.028 * s, 0.6 * s, 5), hewnMaterial("#4a3524"));
    haft.rotation.x = 0.2;
    haft.position.set(0.26 * s, 0.04 * s, 0.3 * s);
    const head2 = block(0.05 * s, 0.22 * s, 0.18 * s, steel, 0.26 * s, 0.02 * s, 0.48 * s);
    parts.push(haft, head2);
  }
  if (opts.arms) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.05 * s, 0.5 * s, 5), hide);
    arm.rotation.x = 0.5;
    arm.position.set(-0.22 * s, 0.06 * s, 0.3 * s);
    const arm2 = arm.clone();
    arm2.position.x = 0.22 * s;
    parts.push(arm, arm2);
  }
  return creature(parts, opts);
}

// Sized so the ladder reads at a glance from the game's camera: a rat is a
// smudge underfoot, a troll stands taller than the wall it came around.
const BESTIARY = {
  r: rat,
  s: snake,
  g: () => humanoid({ scale: 0.85, skin: "#83a55b", cloth: "#544830", ears: true, weapon: "spear", bobSpeed: 0.009 }),
  o: () => humanoid({ scale: 1.1, skin: "#728a63", cloth: "#463a2f", tusks: true, weapon: "axe", bobSpeed: 0.006 }),
  T: () =>
    humanoid({
      scale: 1.6,
      skin: "#7b8268",
      cloth: "#443f33",
      arms: true,
      bobHeight: 0.07,
      bobSpeed: 0.004,
    }),
};

export function createMonster(ch) {
  const build = BESTIARY[ch] || rat;
  return build();
}

// --- Treasure -------------------------------------------------------------
// '$' and '!' are the only two things in Rogue worth bending down for, so they
// are the only two models allowed to emit their own light.
export function createGold(seed = 1) {
  const group = new THREE.Group();
  const metal = hewnMaterial(PALETTE.gold, {
    roughness: 0.3,
    metalness: 0.8,
    emissive: PALETTE.gold,
    emissiveIntensity: 0.12,
  });
  const rnd = seededRandom(seed);
  const coin = new THREE.CylinderGeometry(0.075, 0.075, 0.02, 8);
  coin.rotateX(Math.PI / 2);
  for (let i = 0; i < 7; i++) {
    const mesh = new THREE.Mesh(coin, metal);
    mesh.position.set((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, 0.012 + Math.floor(rnd() * 3) * 0.022);
    mesh.rotation.z = rnd() * Math.PI;
    mesh.rotation.x += (rnd() - 0.5) * 0.4;
    group.add(mesh);
  }
  // Faint and tight: the pile should catch the eye across a dark room without
  // turning into a floating ball of light.
  group.add(glowSprite(PALETTE.gold, 0.6, 0.16));
  return group;
}

export function createPotion() {
  const group = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: "#9fd8d0",
    flatShading: true,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.45,
  });
  const brew = hewnMaterial(PALETTE.elixir, {
    roughness: 0.2,
    emissive: PALETTE.elixir,
    emissiveIntensity: 0.9,
  });

  const flask = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 6), glass);
  flask.position.z = 0.17;
  const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 6), brew);
  liquid.position.z = 0.15;
  liquid.scale.z = 0.75;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.15, 6), glass);
  neck.rotation.x = Math.PI / 2;
  neck.position.z = 0.37;
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 6), hewnMaterial("#8a6b45"));
  cork.rotation.x = Math.PI / 2;
  cork.position.z = 0.46;

  group.add(flask, liquid, neck, cork, glowSprite(PALETTE.elixir, 0.55, 0.2));
  return group;
}

// --- Air ------------------------------------------------------------------
// Dust hanging in the lantern beam. The caller drifts the points and recycles
// them around the player, which is why the buffer is written every frame.
export function createDustField(capacity) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(capacity * 3), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(capacity * 3), 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.07,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  points.frustumCulled = false;
  return points;
}

// --- Light ----------------------------------------------------------------
// The whole aesthetic is here. Ambient is a cold, dim wash that keeps
// remembered stone legible without looking lit; everything warm in the scene
// is a real flame with a real falloff. A fixed set of torch lights is recycled
// to whichever sconces are nearest, so the shader's light count never grows
// with the size of the dungeon. Six covers every sconce one room can hold: a
// flame drawn with no light behind it is just a smudge on dark stone.
export const TORCH_LIGHT_COUNT = 6;

export function createLighting(scene) {
  // Just enough cold light to keep remembered stone legible. Nothing in the
  // dungeon casts this; it stands in for the fact that the player has been
  // here before and can still picture the shape of the room.
  scene.add(new THREE.AmbientLight(0x3c4f70, 0.9));
  scene.add(new THREE.HemisphereLight(0x24344f, 0x05060a, 0.4));
  // A breath of the same cold light from the camera's side, so the near faces
  // of walls and doors, which no flame in the room can reach, are not black.
  const fill = new THREE.DirectionalLight(0x7f8ea6, 0.5);
  fill.position.set(-0.35, -1, 0.7);
  scene.add(fill);

  // Inverse-square falloff on a ten-cell reach: bright at your boots, gone by
  // the far wall. That gradient is the whole reason to light a dungeon at all.
  const lantern = new THREE.PointLight(PALETTE.lantern, 3.6, 10, 2);
  // The one light that throws shadows, because it is the one that moves.
  lantern.castShadow = true;
  lantern.shadow.mapSize.set(512, 512);
  lantern.shadow.camera.near = 0.12;
  lantern.shadow.camera.far = 11;
  lantern.shadow.bias = -0.004;
  lantern.shadow.normalBias = 0.05;
  lantern.shadow.radius = 2.5;
  scene.add(lantern);

  const torchLights = [];
  for (let i = 0; i < TORCH_LIGHT_COUNT; i++) {
    const light = new THREE.PointLight(PALETTE.torch, 0, 8, 2);
    scene.add(light);
    torchLights.push(light);
  }
  return { lantern, torchLights };
}

// Frees everything a level built. Materials and geometries are per-level here
// (unlike the shared creature parts), so they have to go back explicitly.
export function disposeLevel(root) {
  root.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose(); // its own copy of where everything stands
    if (obj.geometry && !obj.userData.keepGeometry) obj.geometry.dispose();
    if (obj.material) {
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of materials) m.dispose();
    }
  });
}

// --- Expedition: doors, puzzles and secrets --------------------------------
// Doors are built spanning east to west; the renderer turns the ones that
// stand in a side wall. Each lock has its own shape and colour, because the
// shape has to survive being seen from above at the size of a thumbnail.
export function createDoor(lock) {
  const group = new THREE.Group();
  const height = 0.9;
  if (lock === "key") {
    const iron = hewnMaterial("#a3aec0", { roughness: 0.55, metalness: 0.1 });
    for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) group.add(block(0.09, 0.14, height, iron, x));
    for (const z of [0.2, 0.62]) group.add(block(0.98, 0.2, 0.09, iron, 0, 0, z));
    const brass = hewnMaterial(PALETTE.gold, { roughness: 0.3, metalness: 0.6, emissive: PALETTE.gold, emissiveIntensity: 0.25 });
    group.add(block(0.28, 0.28, 0.3, brass, 0, 0, 0.3), block(0.2, 0.2, 0.08, brass, 0, 0, height));
  } else if (lock === "braziers") {
    group.add(block(0.98, 0.34, height, hewnMaterial("#8a5a48")));
    const ember = new THREE.MeshBasicMaterial({ color: "#ff7a3c" });
    for (const x of [-0.28, 0, 0.28]) {
      group.add(block(0.13, 0.13, 0.05, ember, x, 0, height), block(0.13, 0.03, 0.18, ember, x, -0.17, 0.4));
    }
  } else if (lock === "plate") {
    const stone = hewnMaterial("#a9a598");
    group.add(block(0.98, 0.38, height, stone));
    group.add(block(0.34, 0.26, 0.06, hewnMaterial("#4d5a63"), 0, 0, height));
  } else {
    const wood = hewnMaterial("#8a6238");
    for (const x of [-0.37, -0.12, 0.13, 0.38]) group.add(block(0.22, 0.2, height - 0.08, wood, x));
    group.add(block(1, 0.34, 0.14, hewnMaterial("#b58d5a"), 0, 0, height - 0.12));
  }
  return group;
}

export function createKey() {
  const group = new THREE.Group();
  const iron = hewnMaterial("#d8c08a", { roughness: 0.3, metalness: 0.6, emissive: PALETTE.gold, emissiveIntensity: 0.3 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 5, 9), iron);
  bow.position.set(-0.17, 0, 0.12);
  group.add(bow, block(0.36, 0.07, 0.07, iron, 0.12, 0, 0.09));
  group.add(block(0.06, 0.14, 0.07, iron, 0.26, -0.08, 0.09), block(0.06, 0.11, 0.07, iron, 0.14, -0.07, 0.09));
  group.add(glowSprite(PALETTE.gold, 0.9, 0.28));
  return group;
}

// The notches sit on a raised step at the front. A wall hides the floor just
// behind it from this camera, and these have to be countable anywhere.
export function createBrazier(notches) {
  const group = new THREE.Group();
  const iron = hewnMaterial("#8c8073", { roughness: 0.6, metalness: 0.15 });
  group.add(block(0.8, 0.74, 0.1, iron), block(0.74, 0.18, 0.4, iron, 0, -0.28));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.3, 7), iron);
  stem.rotation.x = Math.PI / 2;
  stem.position.set(0, 0.12, 0.22);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.17, 0.18, 9), iron);
  bowl.rotation.x = Math.PI / 2;
  bowl.position.set(0, 0.12, 0.44);
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.23, 9), hewnMaterial("#2a211c"));
  coals.position.set(0, 0.12, 0.535);
  group.add(stem, bowl, coals);
  const mark = new THREE.MeshBasicMaterial({ color: "#f4e6c4" });
  for (let i = 0; i < notches; i++) group.add(block(0.1, 0.13, 0.03, mark, (i - (notches - 1) / 2) * 0.2, -0.28, 0.4));
  const core = glowSprite(PALETTE.flame, 0.5, 0.95);
  core.position.set(0, 0.12, 0.7);
  const halo = glowSprite(PALETTE.torch, 1.3, 0.22);
  halo.position.copy(core.position);
  group.add(halo, core);
  Object.assign(group.userData, { core, halo });
  return group;
}

export function createPushBlock() {
  // A tall pale cube, banded in iron, with the plate's square cut in its top.
  const group = new THREE.Group();
  const iron = hewnMaterial("#5d4a3a", { roughness: 0.6, metalness: 0.2 });
  group.add(block(0.76, 0.76, 0.62, hewnMaterial("#b5ae9c")));
  for (const side of [-1, 1]) group.add(block(0.12, 0.8, 0.66, iron, side * 0.27));
  group.add(block(0.3, 0.3, 0.03, hewnMaterial("#4d6f80"), 0, 0, 0.62));
  return group;
}

export function createPlate() {
  // A sunken square with a raised rim: a hole the shape of the block's foot.
  const group = new THREE.Group();
  const rim = hewnMaterial("#a08a5c", { roughness: 0.5, metalness: 0.35 });
  for (const side of [-1, 1]) group.add(block(0.92, 0.08, 0.07, rim, 0, side * 0.42), block(0.08, 0.92, 0.07, rim, side * 0.42));
  group.add(block(0.78, 0.78, 0.02, hewnMaterial("#1d272d")), block(0.34, 0.34, 0.03, hewnMaterial("#4d6f80"), 0, 0, 0.02));
  return group;
}

// A crack in a wall that is otherwise like any other: dark on the coping, with
// the faintest cold air coming out of it. `turn` points it into its room.
export function createCrack() {
  const group = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: "#050406" });
  const line = [[-0.05, -0.5], [0.08, -0.28], [-0.09, -0.06], [0.07, 0.14], [-0.04, 0.42]];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const piece = block(0.085, Math.hypot(bx - ax, by - ay) + 0.05, 0.02, dark, (ax + bx) / 2, (ay + by) / 2, 0.765);
    piece.rotation.z = -Math.atan2(bx - ax, by - ay);
    group.add(piece);
  }
  group.add(block(0.09, 0.03, 0.56, dark, -0.04, -0.505, 0.04));
  const draught = glowSprite("#7fa4cf", 0.9, 0.2);
  draught.position.set(0, -0.55, 0.5);
  group.add(draught);
  group.userData.draught = draught;
  return group;
}

// --- Expedition: the marks a fight leaves -----------------------------------
// A square something is about to hit. The shape says "danger" as well as the
// colour does: a hatched border, closing in from the corners.
export function createThreatMarks(most) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.strokeStyle = g.fillStyle = "#fff";
  g.globalAlpha = 0.2;
  g.fillRect(4, 4, size - 8, size - 8);
  g.globalAlpha = 1;
  g.lineWidth = 7;
  g.strokeRect(8, 8, size - 16, size - 16);
  for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    g.beginPath();
    g.moveTo(size * (0.1 + x * 0.8), size * (0.42 + y * 0.16));
    g.lineTo(size * (0.36 + x * 0.28), size * (0.36 + y * 0.28));
    g.lineTo(size * (0.42 + x * 0.16), size * (0.1 + y * 0.8));
    g.lineTo(size * (0.1 + x * 0.8), size * (0.1 + y * 0.8));
    g.fill();
  }
  const material = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(c), color: "#ff6a3d", transparent: true, depthWrite: false, toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.94, 0.94), material, most);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

export function createSpear() {
  const group = new THREE.Group();
  group.add(block(0.045, 0.72, 0.045, hewnMaterial("#a07a4c")));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), hewnMaterial("#c9d0d8", { roughness: 0.4 }));
  tip.position.set(0, 0.44, 0.02);
  group.add(tip);
  return group;
}

// Held out in front for the length of a guard.
export function createShield() {
  const bronze = hewnMaterial("#c79a4e", { roughness: 0.4, metalness: 0.3, emissive: "#6b4a1a", emissiveIntensity: 0.6 });
  const group = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), bronze);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), hewnMaterial("#efe0b8", { roughness: 0.4 }));
  boss.position.y = -0.05;
  group.add(face, boss);
  group.position.set(0, -0.36, 0.5);
  group.rotation.x = -0.35;
  group.visible = false;
  return group;
}

// Three sparks that circle whatever has lost its footing.
export function createDaze() {
  const group = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const spark = glowSprite("#fff0a8", 0.26, 0.95);
    spark.position.set(Math.cos(i * 2.09) * 0.3, Math.sin(i * 2.09) * 0.3, 0);
    group.add(spark);
  }
  return group;
}

// --- Expedition: things to wear and carry ------------------------------------
// Seen from nearly overhead, a sword stood on end is a dot. So everything is cut
// out flat, about one unit across, and laid where the lantern can find it: each
// piece is a colour and an outline, back to front.
const STEEL = "#c9d2dc", WOOD = "#8f6a40", BRASS = "#d0a552", LEATHER = "#7b4f33";
const CUTOUTS = {
  spear: [[WOOD, -0.03, -0.5, 0.03, -0.5, 0.03, 0.3, -0.03, 0.3], [STEEL, -0.09, 0.26, 0, 0.56, 0.09, 0.26, 0, 0.2]],
  maul: [[WOOD, -0.04, -0.5, 0.04, -0.5, 0.04, 0.3, -0.04, 0.3], ["#a39e94", -0.3, 0.12, 0.3, 0.12, 0.34, 0.27, 0.3, 0.44, -0.3, 0.44, -0.34, 0.27]],
  dagger: [[LEATHER, -0.045, -0.42, 0.045, -0.42, 0.045, -0.12, -0.045, -0.12], [BRASS, -0.19, -0.14, 0.19, -0.14, 0.19, -0.06, -0.19, -0.06], [STEEL, -0.08, -0.06, 0.08, -0.06, 0.06, 0.26, 0, 0.44, -0.06, 0.26]],
  axe: [[WOOD, -0.04, -0.5, 0.04, -0.5, 0.04, 0.46, -0.04, 0.46], [STEEL, 0.03, 0.12, 0.3, -0.02, 0.4, 0.2, 0.32, 0.46, 0.03, 0.38], [STEEL, -0.03, 0.16, -0.2, 0.2, -0.2, 0.32, -0.03, 0.36]],
  snakeskin: [["#5d8f4a", -0.24, -0.44, 0.24, -0.44, 0.22, 0.1, 0.44, 0.02, 0.48, 0.2, 0.2, 0.42, -0.2, 0.42, -0.48, 0.2, -0.44, 0.02, -0.22, 0.1], ["#b9cf7d", 0, -0.36, 0.1, -0.2, 0, -0.04, -0.1, -0.2], ["#b9cf7d", 0, 0.02, 0.1, 0.17, 0, 0.32, -0.1, 0.17]],
  cloak: [["#40365e", -0.42, -0.46, 0, -0.38, 0.42, -0.46, 0.2, 0.2, 0.14, 0.46, -0.14, 0.46, -0.2, 0.2], ["#16121f", -0.09, 0.14, 0.09, 0.14, 0.09, 0.36, 0, 0.42, -0.09, 0.36]],
  plate: [["#9aa5b3", -0.24, -0.4, 0.24, -0.4, 0.28, 0.08, 0.46, 0.14, 0.4, 0.4, 0.14, 0.34, -0.14, 0.34, -0.4, 0.4, -0.46, 0.14, -0.28, 0.08], ["#dfe6ee", -0.025, -0.38, 0.025, -0.38, 0.025, 0.3, -0.025, 0.3], ["#dfe6ee", -0.24, -0.12, 0.24, -0.12, 0.24, -0.06, -0.24, -0.06]],
  tower: [[BRASS, -0.34, 0.44, -0.34, -0.12, 0, -0.5, 0.34, -0.12, 0.34, 0.44], ["#7c2f2c", -0.27, 0.37, -0.27, -0.09, 0, -0.39, 0.27, -0.09, 0.27, 0.37], [BRASS, -0.08, 0.1, 0, 0.2, 0.08, 0.1, 0, 0]],
  ruby: [[BRASS, -0.3, 0.1, -0.16, 0.3, 0.16, 0.3, 0.3, 0.1, 0, -0.34], ["#e02d4b", -0.22, 0.09, -0.13, 0.23, 0.13, 0.23, 0.22, 0.09, 0, -0.24]],
  ember: [["#5b2418", -0.28, -0.1, -0.14, 0.24, 0.02, 0.34, 0.24, 0.16, 0.3, -0.12, 0.08, -0.32, -0.16, -0.28], ["#ff8a3a", -0.16, -0.08, -0.04, 0.2, 0.05, 0.06, 0.16, 0.08, 0.17, -0.12, 0, -0.22]],
  tooth: [[BRASS, -0.16, 0.2, 0.16, 0.2, 0.16, 0.34, -0.16, 0.34], ["#efe6cf", -0.15, 0.21, 0.15, 0.21, 0.14, -0.08, -0.08, -0.38, -0.04, -0.04]],
  hourglass: [["#e9d9a4", -0.18, 0.3, 0.18, 0.3, 0.02, 0, 0.18, -0.3, -0.18, -0.3, -0.02, 0], [BRASS, -0.24, 0.28, 0.24, 0.28, 0.24, 0.38, -0.24, 0.38], [BRASS, -0.24, -0.38, 0.24, -0.38, 0.24, -0.28, -0.24, -0.28]],
  dowser: [["#cfd8dc", -0.05, 0, 0.05, 0, 0.03, 0.42, -0.03, 0.42], ["#4fb6c9", 0, -0.36, 0.17, -0.12, 0, 0.12, -0.17, -0.12]],
  knife: [[LEATHER, -0.05, -0.34, 0.05, -0.34, 0.05, -0.08, -0.05, -0.08], [STEEL, -0.08, -0.08, 0.08, -0.08, 0, 0.36]],
  powder: [["#e8e2cf", -0.2, -0.3, 0.2, -0.3, 0.24, 0, 0.09, 0.2, -0.09, 0.2, -0.24, 0], ["#c9463a", -0.11, 0.16, 0.11, 0.16, 0.11, 0.24, -0.11, 0.24], ["#fff3b0", 0, -0.2, 0.09, -0.06, 0, 0.08, -0.09, -0.06]],
  chalk: [["#f3f0e6", -0.1, -0.3, 0.1, -0.3, 0.1, 0.3, -0.1, 0.3], ["#6fa8d8", -0.1, -0.12, 0.1, -0.12, 0.1, 0.02, -0.1, 0.02]],
};
const SHINES = new Set(["ruby", "ember", "dowser", "powder", "chalk"]);

export function createGear(id) {
  const group = new THREE.Group();
  CUTOUTS[id].forEach(([color, ...xy], i) => {
    const outline = new THREE.Shape();
    for (let n = 0; n < xy.length; n += 2) outline[n ? "lineTo" : "moveTo"](xy[n], xy[n + 1]);
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: 0.08, bevelEnabled: false });
    const lit = SHINES.has(id) ? 0.55 : 0.12; // enough to find it by
    const piece = new THREE.Mesh(geometry, hewnMaterial(color, { roughness: 0.5, emissive: color, emissiveIntensity: lit }));
    piece.position.z = i * 0.035;
    group.add(piece);
  });
  return group;
}

// Left on the floor, a little askew.
export function createThing(id) {
  const group = new THREE.Group();
  const gear = createGear(id);
  gear.scale.setScalar(0.72);
  gear.rotation.z = -0.6;
  gear.position.z = 0.06;
  group.add(gear, glowSprite("#d9c2ff", 0.9, 0.16));
  return group;
}

export function createPlinth(id) {
  const group = new THREE.Group();
  const stone = hewnMaterial("#8d8794");
  group.add(block(0.8, 0.8, 0.12, stone), block(0.58, 0.58, 0.3, stone, 0, 0, 0.1), block(0.74, 0.74, 0.1, hewnMaterial("#b3acbb"), 0, 0, 0.38));
  if (id) {
    const gear = createGear(id);
    gear.scale.setScalar(0.74);
    const halo = glowSprite("#d9c2ff", 1.5, 0.3);
    halo.position.z = 0.56;
    group.add(gear, halo);
    Object.assign(group.userData, { gear, halo });
  }
  return group;
}

// What the adventurer looks like with it on.
const COATS = { snakeskin: "#4c7a3c", cloak: "#2f2847", plate: "#8b97a6" };
export function dress(adventurer, { weapon, armour }) {
  const { cloak, held } = adventurer.userData;
  cloak.color.set(COATS[armour] ?? PALETTE.cloak);
  if (held) {
    adventurer.remove(held);
    disposeLevel(held);
  }
  adventurer.userData.held = null;
  if (!weapon) return;
  const made = createGear(weapon);
  made.traverse((part) => { if (part.isMesh) part.castShadow = true; });
  made.position.set(-0.32, -0.16, 0.5);
  made.rotation.set(0.35, 0, Math.PI + 0.25); // forward, and a little up
  made.scale.setScalar(weapon === "spear" ? 1.1 : 0.8);
  adventurer.add(made);
  adventurer.userData.held = made;
}
