// Underfoot — ant colony simulation core.
// Pure: no DOM, no timers, no Math.random. Everything random comes from the
// game's seeded generator, so the same seed and the same commands always play
// out the same way (the tests rely on that).
//
// Two places ants live:
//   surface  the back yard, in pixels (WORLD.w × WORLD.h), y down
//   nest     your colony's underground cross-section, a grid of cells
//            (NEST.cols × NEST.rows); ant positions there are in cell units
// Only your colony's nest is simulated cell by cell. Rival nests are a mound
// on the surface with a store of food, a queen and a nest-health bar.

export const WORLD = { w: 1800, h: 1200 };
export const NEST = { cols: 72, rows: 40, surfaceRows: 3, entranceCol: 36 };
export const SCENT_CELL = 15;
const SCOLS = Math.ceil(WORLD.w / SCENT_CELL);
const SROWS = Math.ceil(WORLD.h / SCENT_CELL);

export const DIRT = 0, OPEN = 1, ROCK = 2, SKY = 3;

export const ROOM_TYPES = {
  queen: { name: "Queen's chamber", w: 7, h: 3, desc: "Where the queen lays eggs." },
  granary: { name: "Granary", w: 6, h: 3, desc: "+100 food storage." },
  nursery: { name: "Nursery", w: 6, h: 3, desc: "Holds 8 brood. Brood grows twice as fast here." },
  barracks: { name: "Barracks", w: 6, h: 3, desc: "+8 soldier space, and soldiers bite 15% harder." },
};

export const DIFFICULTY = {
  easy: { rival: 0.7, events: 1.45, upkeep: 0.8, label: "Easy" },
  normal: { rival: 1, events: 1, upkeep: 1, label: "Normal" },
  hard: { rival: 1.35, events: 0.75, upkeep: 1.15, label: "Hard" },
};

export const DAY_LENGTH = 300; // seconds of game time per in-game day

const CASTE = {
  worker: { hp: 8, speed: 42, bite: 2, upkeep: 0.0065, life: [380, 520] },
  soldier: { hp: 22, speed: 45, bite: 7, upkeep: 0.013, life: [300, 400] },
};

const BROOD_STAGES = [["egg", 6], ["larva", 10], ["pupa", 6]];
const EGG_COST = 3;
const NURSERY_SLOTS = 8;
const QUEEN_EGG_LIMIT = 8;

// ---------------------------------------------------------------- helpers

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rnd() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const wrapAngle = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

function log(g, text, kind = "info") {
  g.log.push({ t: g.t, text, kind });
  if (g.log.length > 60) g.log.shift();
}

function fx(g, kind, x, y, life = 0.8, extra = {}) {
  g.fx.push({ kind, x, y, t: 0, life, ...extra });
}

// ---------------------------------------------------------------- creation

function createNest(rnd) {
  const { cols, rows, surfaceRows, entranceCol } = NEST;
  const cells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) cells[r * cols + c] = r < surfaceRows ? SKY : DIRT;
  }
  // Bedrock edges and scattered stones the colony has to dig around.
  for (let c = 0; c < cols; c++) cells[(rows - 1) * cols + c] = ROCK;
  for (let r = surfaceRows; r < rows; r++) { cells[r * cols] = ROCK; cells[r * cols + cols - 1] = ROCK; }
  const stones = 16 + Math.floor(rnd() * 6);
  for (let i = 0; i < stones; i++) {
    const sc = 2 + Math.floor(rnd() * (cols - 4));
    const sr = surfaceRows + 3 + Math.floor(rnd() * (rows - surfaceRows - 5));
    if (Math.abs(sc - entranceCol) < 13 && sr < 17) continue;
    const rad = 1 + rnd() * 1.8;
    for (let r = Math.floor(sr - rad); r <= sr + rad; r++) {
      for (let c = Math.floor(sc - rad * 1.4); c <= sc + rad * 1.4; c++) {
        if (r <= surfaceRows || r >= rows - 1 || c <= 0 || c >= cols - 1) continue;
        const dx = (c - sc) / 1.4, dy = r - sr;
        if (dx * dx + dy * dy <= rad * rad) cells[r * cols + c] = ROCK;
      }
    }
  }
  const nest = {
    cells,
    marks: new Uint8Array(cols * rows),
    markVersion: 0,
    claims: new Map(),
    rooms: [],
    version: 1,
    openList: [],
    openVersion: 0,
    nextRoomId: 1,
  };
  // Entrance shaft and the queen's chamber.
  for (let r = surfaceRows; r <= 9; r++) cells[r * cols + entranceCol] = OPEN;
  const queen = { id: 0, type: "queen", c: entranceCol - 3, r: 10, w: 7, h: 3, built: true };
  for (let r = queen.r; r < queen.r + queen.h; r++) {
    for (let c = queen.c; c < queen.c + queen.w; c++) cells[r * cols + c] = OPEN;
  }
  nest.rooms.push(queen);
  return nest;
}

function makeColony(id, name, color, x, y, isPlayer) {
  return {
    id, name, color, isPlayer,
    entrance: { x, y },
    alive: true,
    food: isPlayer ? 45 : 60,
    queenHp: 100,
    nestHp: 100,
    brood: [],
    pending: [],
    layT: 3,
    scent: new Float32Array(SCOLS * SROWS),
    raid: null,
    raidT: 0,
    aiT: 0,
    sieged: false,
    starving: false,
    gathered: 0,
  };
}

export function createGame({ seed = 1, difficulty = "normal" } = {}) {
  const rnd = mulberry32(seed);
  const diff = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  const g = {
    seed, difficulty, diff, rnd,
    t: 0,
    nextId: 1,
    ants: [],
    foods: [],
    clouds: [],
    fx: [],
    log: [],
    history: [],
    historyT: 0,
    colonies: [
      makeColony(0, "Your colony", "#262019", 520, 760, true),
      makeColony(1, "Rust colony", "#b3381f", 1420, 300, false),
      makeColony(2, "Amber colony", "#c98a16", 1500, 1000, false),
    ],
    nest: createNest(rnd),
    spider: null,
    spiderT: 150 * diff.events,
    hive: { x: 120, y: 130 },
    bees: [],
    human: null,
    humanT: 250 * diff.events,
    markers: { forage: null, rally: null },
    recall: false,
    alloc: { forage: 0.6, dig: 0.25, nurse: 0.15 },
    soldierShare: 0.25,
    powers: { squish: { cd: 0, max: 15 }, crumbs: { cd: 0, max: 40 } },
    stats: { gathered: 0, lost: 0, rivalsKilled: 0, spiders: 0, bees: 0, hatched: 0, dug: 0 },
    objectives: [
      { id: "pop30", text: "Grow your colony to 30 ants", done: false },
      { id: "rooms", text: "Dig a granary, a nursery and barracks", done: false },
      { id: "spider", text: "Defeat a hunting spider", done: false },
      { id: "rival1", text: "Conquer the Rust colony", done: false },
      { id: "rival2", text: "Conquer the Amber colony", done: false },
    ],
    over: null,
    foodT: 6,
    allocT: 0,
    grid: new Map(),
  };

  // Flowers by the beehive: rich nectar, guarded by bees.
  const flowerSpots = [[260, 200], [330, 300], [210, 330], [400, 190], [350, 410], [150, 300]];
  for (const [x, y] of flowerSpots) {
    g.foods.push({ id: g.nextId++, x, y, amount: 14, max: 14, kind: "nectar", flower: true, regen: 0 });
  }
  for (let i = 0; i < 3; i++) g.bees.push(makeBee(g, i));

  // A picnic blanket in the middle of the yard.
  const picnic = [["sandwich", 940, 590, 40], ["apple", 1020, 650, 30], ["cookie", 880, 670, 22], ["crumbs", 990, 560, 10]];
  for (const [kind, x, y, amount] of picnic) g.foods.push({ id: g.nextId++, x, y, amount, kind });
  for (let i = 0; i < 22; i++) spawnFood(g);

  // Starting ants.
  for (const col of g.colonies) {
    const workers = col.isPlayer ? 12 : 14;
    const soldiers = col.isPlayer ? 3 : 5;
    for (let i = 0; i < workers + soldiers; i++) {
      const caste = i < workers ? "worker" : "soldier";
      const a = makeAnt(g, col.id, caste);
      a.x = col.entrance.x + (rnd() - 0.5) * 40;
      a.y = col.entrance.y + (rnd() - 0.5) * 40;
      if (col.isPlayer) {
        if (caste === "worker") a.job = i < 8 ? "forage" : i < 11 ? "dig" : "nurse";
        if (a.job === "dig" || a.job === "nurse") placeInNest(a, NEST.entranceCol + 0.5, 11.5);
      } else {
        a.job = caste === "worker" ? "forage" : "guard";
      }
      g.ants.push(a);
    }
  }
  // A starter tunnel plan, so the diggers have something to do.
  for (let c = NEST.entranceCol + 4; c <= NEST.entranceCol + 9; c++) designate(g, c, 11, true);

  log(g, "Your queen has founded a colony beneath the lawn. Gather food and grow!", "good");
  return g;
}

function makeAnt(g, colId, caste) {
  const spec = CASTE[caste];
  const life = spec.life[0] + g.rnd() * (spec.life[1] - spec.life[0]);
  return {
    id: g.nextId++,
    col: colId,
    caste,
    job: caste === "soldier" ? "guard" : "idle",
    hp: spec.hp,
    maxHp: spec.hp,
    layer: "surface",
    x: 0, y: 0,
    cx: 0, cy: 0,
    heading: g.rnd() * Math.PI * 2,
    state: "search",
    carry: 0,
    memory: null,
    trail: 0,
    target: null,
    path: null,
    pathI: 0,
    digCell: -1,
    digT: 0,
    thinkT: 0,
    brood: null,
    age: 0,
    life,
    engaged: false,
    walk: g.rnd() * 10,
    dead: false,
    roamT: 0,
    roam: null,
  };
}

function placeInNest(a, cx, cy) {
  a.layer = "nest";
  a.cx = cx;
  a.cy = cy;
  a.path = null;
  a.state = "nest";
}

function makeBee(g, i) {
  return { id: g.nextId++, x: g.hive.x, y: g.hive.y, hp: 5, state: "patrol", phase: i * 2.1, target: null, t: 0, cool: 0, dead: false };
}

const FOOD_KINDS = [
  ["crumbs", 12, 0.34], ["seed", 7, 0.26], ["berry", 18, 0.18], ["sugar", 36, 0.1], ["beetle", 22, 0.12],
];

function spawnFood(g, kindOverride) {
  let roll = g.rnd(), kind = FOOD_KINDS[0];
  for (const k of FOOD_KINDS) { if (roll < k[2]) { kind = k; break; } roll -= k[2]; }
  if (kindOverride) kind = FOOD_KINDS.find((k) => k[0] === kindOverride) || kind;
  for (let tries = 0; tries < 20; tries++) {
    const x = 40 + g.rnd() * (WORLD.w - 80);
    const y = 40 + g.rnd() * (WORLD.h - 80);
    if (g.colonies.some((c) => dist2(x, y, c.entrance.x, c.entrance.y) < 90 * 90)) continue;
    if (dist2(x, y, g.hive.x, g.hive.y) < 70 * 70) continue;
    g.foods.push({ id: g.nextId++, x, y, amount: kind[1], kind: kind[0] });
    return;
  }
}

// ---------------------------------------------------------------- nest grid

export function nestIndex(c, r) { return r * NEST.cols + c; }
export function isOpen(nest, c, r) {
  return c >= 0 && r >= 0 && c < NEST.cols && r < NEST.rows && nest.cells[r * NEST.cols + c] === OPEN;
}

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const bfsPrev = new Int32Array(NEST.cols * NEST.rows);
const bfsQueue = new Int32Array(NEST.cols * NEST.rows);

// Breadth-first search over open cells from (c, r) to the first cell where
// goal(c, r) is true. Returns the list of cell indexes to walk, or null.
export function nestPath(nest, c, r, goal) {
  const { cols } = NEST;
  if (!isOpen(nest, c, r)) {
    // Ant is standing in a cell that's no longer open (shouldn't happen) —
    // snap it to the entrance shaft.
    c = NEST.entranceCol; r = NEST.surfaceRows;
  }
  bfsPrev.fill(-2);
  let head = 0, tail = 0;
  const start = r * cols + c;
  bfsQueue[tail++] = start;
  bfsPrev[start] = -1;
  while (head < tail) {
    const cur = bfsQueue[head++];
    const cc = cur % cols, cr = (cur - cc) / cols;
    if (goal(cc, cr, cur)) {
      const path = [];
      for (let p = cur; p !== -1; p = bfsPrev[p]) path.push(p);
      path.reverse();
      return path;
    }
    for (const [dx, dy] of N4) {
      const nc = cc + dx, nr = cr + dy;
      if (!isOpen(nest, nc, nr)) continue;
      const ni = nr * cols + nc;
      if (bfsPrev[ni] !== -2) continue;
      bfsPrev[ni] = cur;
      bfsQueue[tail++] = ni;
    }
  }
  return null;
}

function refreshOpenList(nest) {
  if (nest.openVersion === nest.version) return;
  nest.openList = [];
  for (let i = 0; i < nest.cells.length; i++) if (nest.cells[i] === OPEN) nest.openList.push(i);
  nest.openVersion = nest.version;
}

export function designate(g, c, r, on = true) {
  const nest = g.nest;
  if (c <= 0 || c >= NEST.cols - 1 || r <= NEST.surfaceRows || r >= NEST.rows - 1) return false;
  const i = nestIndex(c, r);
  if (nest.cells[i] !== DIRT) return false;
  if (!on && nest.rooms.some((room) => !room.built && inRoom(room, c, r))) return false;
  if (nest.marks[i] === (on ? 1 : 0)) return false;
  nest.marks[i] = on ? 1 : 0;
  nest.markVersion++;
  if (!on) nest.claims.delete(i);
  return true;
}

export function inRoom(room, c, r) {
  if (room.tiles) return c>=0 && c<NEST.cols && room.tiles.includes(nestIndex(c,r));
  return c >= room.c && c < room.c + room.w && r >= room.r && r < room.r + room.h;
}

export function roomAt(nest, c, r) {
  return nest.rooms.find((room) => inRoom(room, c, r)) || null;
}

// Why a room can't go at (c, r), or null if it can.
export function roomProblem(g, type, c, r) {
  const spec = ROOM_TYPES[type];
  if (!spec || type === "queen") return "Unknown room type.";
  if (c < 1 || r < NEST.surfaceRows + 1 || c + spec.w > NEST.cols - 1 || r + spec.h > NEST.rows - 1) return "Too close to the edge.";
  for (let rr = r; rr < r + spec.h; rr++) {
    for (let cc = c; cc < c + spec.w; cc++) {
      if (g.nest.cells[nestIndex(cc, rr)] === ROCK) return "There's a stone in the way.";
      if (roomAt(g.nest, cc, rr)) return "That overlaps another room.";
    }
  }
  return null;
}

export function placeRoom(g, type, c, r) {
  const problem = roomProblem(g, type, c, r);
  if (problem) return { ok: false, reason: problem };
  const spec = ROOM_TYPES[type];
  const tiles = Array.from({length:spec.w*spec.h}, (_,i) =>
    nestIndex(c+i%spec.w,r+Math.floor(i/spec.w)));
  return placeDrawnRoom(g,type,tiles);
}

export function isConnectedTiles(indices) {
  const pending = new Set(indices);
  if (!pending.size) return false;
  const first = pending.values().next().value;
  const stack = [first];
  pending.delete(first);
  while (stack.length) {
    const i = stack.pop();
    const col = i % NEST.cols;
    if (col > 0 && pending.delete(i - 1)) stack.push(i - 1);
    if (col < NEST.cols - 1 && pending.delete(i + 1)) stack.push(i + 1);
    if (pending.delete(i - NEST.cols)) stack.push(i - NEST.cols);
    if (pending.delete(i + NEST.cols)) stack.push(i + NEST.cols);
  }
  return pending.size === 0;
}

// A painted chamber costs at least as much excavation as its preset.
// Its bounding box is for presentation only. Holes and concavities stay intact.
export function placeDrawnRoom(g,type,indices) {
  const spec=ROOM_TYPES[type];
  if (!spec || type==="queen") return {ok:false, reason:"Choose a buildable room."};
  const tiles=[...new Set(indices)].sort((a,b)=>a-b);
  if (tiles.length<spec.w*spec.h) return {ok:false, reason:"Draw a larger room or tap to place a standard one."};
  let c=NEST.cols,r=NEST.rows,right=0,bottom=0;
  for (const i of tiles) {
    const col=i%NEST.cols,row=Math.floor(i/NEST.cols);
    if (!Number.isInteger(i) || col<1 || col>=NEST.cols-1 || row<=NEST.surfaceRows || row>=NEST.rows-1 ||
        g.nest.cells[i]===ROCK || roomAt(g.nest,col,row)) {
      return {ok:false,reason:"Keep the room clear of rocks, other rooms and the nest edge."};
    }
    c=Math.min(c,col); r=Math.min(r,row);
    right=Math.max(right,col); bottom=Math.max(bottom,row);
  }
  if(!isConnectedTiles(tiles)) return {ok:false,reason:"Draw one connected chamber."};
  const room={id:g.nest.nextRoomId++,type,c,r,w:right-c+1,h:bottom-r+1,tiles,built:false};
  g.nest.rooms.push(room);
  for(const i of tiles) if(g.nest.cells[i]===DIRT) g.nest.marks[i]=1;
  g.nest.markVersion++;
  checkRooms(g);
  const connected = roomConnected(g, room);
  return { ok: true, room, connected };
}

// A plan is "connected" if diggers can reach it: some cell of it, or a dig
// mark chain leading to it, touches open tunnel.
export function roomConnected(g, room) {
  const { cols } = NEST;
  const seen = new Uint8Array(g.nest.cells.length);
  const stack = [];
  for (let r = room.r; r < room.r + room.h; r++) for (let c = room.c; c < room.c + room.w; c++) if (inRoom(room,c,r)) stack.push(nestIndex(c, r));
  while (stack.length) {
    const i = stack.pop();
    if (seen[i]) continue;
    seen[i] = 1;
    if (g.nest.cells[i] === OPEN) return true;
    const c = i % cols, r = (i - c) / cols;
    for (const [dx, dy] of N4) {
      const ni = nestIndex(c + dx, r + dy);
      if (c + dx < 0 || c + dx >= cols || r + dy < 0 || r + dy >= NEST.rows) continue;
      if (g.nest.cells[ni] === OPEN) return true;
      if (g.nest.marks[ni] && !seen[ni]) stack.push(ni);
    }
  }
  return false;
}

// Dig marks that diggers can actually reach (joined to open tunnel through
// other marks). Returns a Uint8Array over the grid: 1 = reachable mark.
export function reachableMarks(g) {
  const { cols, rows } = NEST;
  const { cells, marks } = g.nest;
  const out = new Uint8Array(cells.length);
  const stack = [];
  for (let i = 0; i < cells.length; i++) {
    if (!marks[i] || cells[i] !== DIRT) continue;
    const c = i % cols, r = (i - c) / cols;
    for (const [dx, dy] of N4) {
      const nc = c + dx, nr = r + dy;
      if (nc >= 0 && nr >= 0 && nc < cols && nr < rows && cells[nr * cols + nc] === OPEN) { out[i] = 1; stack.push(i); break; }
    }
  }
  while (stack.length) {
    const i = stack.pop();
    const c = i % cols, r = (i - c) / cols;
    for (const [dx, dy] of N4) {
      const nc = c + dx, nr = r + dy;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const ni = nr * cols + nc;
      if (!out[ni] && marks[ni] && cells[ni] === DIRT) { out[ni] = 1; stack.push(ni); }
    }
  }
  return out;
}

export function cancelRoom(g, roomId) {
  const nest = g.nest;
  const k = nest.rooms.findIndex((room) => room.id === roomId && !room.built);
  if (k < 0) return false;
  const room = nest.rooms[k];
  nest.rooms.splice(k, 1);
  for (let r = room.r; r < room.r + room.h; r++) {
    for (let c = room.c; c < room.c + room.w; c++) {
      const i = nestIndex(c, r);
      if (!inRoom(room,c,r)) continue;
      nest.marks[i] = 0;
      nest.claims.delete(i);
    }
  }
  nest.markVersion++;
  return true;
}

function checkRooms(g) {
  for (const room of g.nest.rooms) {
    if (room.built) continue;
    let done = true;
    for (let r = room.r; r < room.r + room.h && done; r++) {
      for (let c = room.c; c < room.c + room.w; c++) {
        if (inRoom(room,c,r) && g.nest.cells[nestIndex(c, r)] !== OPEN) { done = false; break; }
      }
    }
    if (done) {
      room.built = true;
      log(g, `A new ${ROOM_TYPES[room.type].name.toLowerCase()} is finished. ${ROOM_TYPES[room.type].desc}`, "good");
    }
  }
}

export function roomCount(g, type) {
  let n = 0;
  for (const room of g.nest.rooms) if (room.built && room.type === type) n++;
  return n;
}

export function foodCap(g) { return 60 + 100 * roomCount(g, "granary"); }
export function broodCap(g) { return QUEEN_EGG_LIMIT + NURSERY_SLOTS * roomCount(g, "nursery"); }
export function soldierCap(g) { return 4 + 8 * roomCount(g, "barracks"); }
function soldierBonus(g) { return 1 + 0.15 * Math.min(3, roomCount(g, "barracks")); }

// ---------------------------------------------------------------- commands

export function setAlloc(g, alloc) {
  const f = Math.max(0, alloc.forage || 0), d = Math.max(0, alloc.dig || 0), n = Math.max(0, alloc.nurse || 0);
  const sum = f + d + n || 1;
  g.alloc = { forage: f / sum, dig: d / sum, nurse: n / sum };
}

export function setSoldierShare(g, share) { g.soldierShare = clamp(share, 0, 1); }

export function setMarker(g, kind, x, y) {
  if (!(kind in g.markers)) return;
  g.markers[kind] = x == null ? null : { x: clamp(x, 10, WORLD.w - 10), y: clamp(y, 10, WORLD.h - 10) };
}

export function setRecall(g, on) {
  g.recall = Boolean(on);
  log(g, g.recall ? "Recall! Every ant is heading back underground." : "All clear. Ants are going back to work.", g.recall ? "warn" : "info");
}

export function usePower(g, power, x, y) {
  const p = g.powers[power];
  if (!p || p.cd > 0 || g.over) return false;
  p.cd = p.max;
  if (power === "squish") {
    let squished = 0;
    for (const a of g.ants) {
      if (a.dead || a.layer !== "surface") continue;
      if (dist2(a.x, a.y, x, y) < 24 * 24) { killAnt(g, a, "squished"); squished++; }
    }
    if (g.spider && dist2(g.spider.x, g.spider.y, x, y) < 34 * 34) g.spider.hp -= 60;
    for (const b of g.bees) if (!b.dead && dist2(b.x, b.y, x, y) < 26 * 26) b.hp = 0;
    fx(g, "squish", x, y, 1.4, { n: squished });
  } else if (power === "crumbs") {
    g.foods.push({ id: g.nextId++, x: clamp(x, 20, WORLD.w - 20), y: clamp(y, 20, WORLD.h - 20), amount: 30, kind: "crumbs" });
    fx(g, "crumbs", x, y, 1);
  }
  return true;
}

// ---------------------------------------------------------------- queries

export function colonyCounts(g, colId) {
  const out = { workers: 0, soldiers: 0, forage: 0, dig: 0, nurse: 0, idle: 0, surface: 0, nest: 0, total: 0 };
  for (const a of g.ants) {
    if (a.dead || a.col !== colId) continue;
    out.total++;
    if (a.caste === "soldier") out.soldiers++; else { out.workers++; out[a.job] = (out[a.job] || 0) + 1; }
    if (a.layer === "surface") out.surface++; else out.nest++;
  }
  return out;
}

export function antAt(g, layer, x, y, radius = 12) {
  let best = null, bd = radius * radius;
  for (const a of g.ants) {
    if (a.dead || a.layer !== layer) continue;
    const d = layer === "surface" ? dist2(a.x, a.y, x, y) : dist2(a.cx, a.cy, x, y) * 256;
    if (d < bd) { bd = d; best = a; }
  }
  return best;
}

export function clock(g) {
  const day = Math.floor(g.t / DAY_LENGTH) + 1;
  const frac = (g.t % DAY_LENGTH) / DAY_LENGTH;
  const minutes = Math.floor((6 * 60 + frac * 24 * 60) % (24 * 60));
  return { day, hour: Math.floor(minutes / 60), minute: minutes % 60, daylight: daylight(frac) };
}

function daylight(frac) {
  // 0 = darkest night, 1 = noon. The day starts at 6:00.
  const hour = (6 + frac * 24) % 24;
  return clamp(0.5 - 0.5 * Math.cos(((hour - 1) / 24) * Math.PI * 2), 0, 1);
}

// ---------------------------------------------------------------- stepping

export function step(g, dt) {
  if (g.over) return;
  g.t += dt;
  for (const p of Object.values(g.powers)) p.cd = Math.max(0, p.cd - dt);

  g.foodT -= dt;
  if (g.foodT <= 0) {
    g.foodT = 5;
    if (g.foods.filter((f) => !f.flower).length < 38) spawnFood(g);
  }
  for (const f of g.foods) {
    if (!f.flower) continue;
    f.regen += dt;
    if (f.regen > 5) { f.regen = 0; f.amount = Math.min(f.max, f.amount + 1); }
  }

  buildGrid(g);
  for (const col of g.colonies) if (col.alive) updateColony(g, col, dt);

  g.allocT -= dt;
  if (g.allocT <= 0) { g.allocT = 1; allocate(g); }

  for (const a of g.ants) {
    if (a.dead) continue;
    a.age += dt;
    if (a.age > a.life) { killAnt(g, a, "old age"); continue; }
    if (a.layer === "surface") surfaceAnt(g, a, dt);
    else nestAnt(g, a, dt);
  }
  combat(g, dt);
  updateSpider(g, dt);
  updateBees(g, dt);
  updateHuman(g, dt);
  updateClouds(g, dt);
  sieges(g, dt);
  decayScent(g, dt);

  for (const e of g.fx) e.t += dt;
  g.fx = g.fx.filter((e) => e.t < e.life);
  if (g.ants.some((a) => a.dead)) g.ants = g.ants.filter((a) => !a.dead);
  g.foods = g.foods.filter((f) => f.flower || f.amount > 0);

  g.historyT -= dt;
  if (g.historyT <= 0) {
    g.historyT = 5;
    const player = g.colonies[0];
    g.history.push({ t: g.t, pops: g.colonies.map((c) => (c.alive ? colonyCounts(g, c.id).total : 0)), food: player.food, gathered: g.stats.gathered });
    if (g.history.length > 360) g.history.shift();
  }
  checkObjectives(g);
}

// ---------------------------------------------------------------- colonies

function updateColony(g, col, dt) {
  const counts = colonyCounts(g, col.id);
  const upkeep = (counts.workers * CASTE.worker.upkeep + counts.soldiers * CASTE.soldier.upkeep + 0.03) * (col.isPlayer ? g.diff.upkeep : 1);
  col.food -= upkeep * dt;
  col.starving = col.food <= 0;
  if (col.starving) {
    col.food = 0;
    col.queenHp -= (col.isPlayer ? 0.9 : 1.2) * dt;
    if (col.isPlayer && Math.floor(g.t) !== Math.floor(g.t - dt) && Math.floor(g.t) % 15 === 0) log(g, "The colony is starving! The queen is weakening. Send more foragers.", "bad");
  } else {
    col.queenHp = Math.min(100, col.queenHp + 0.25 * dt);
  }
  if (col.isPlayer) {
    col.food = Math.min(col.food, foodCap(g));
    updateBrood(g, col, counts, dt);
  } else {
    rivalAI(g, col, counts, dt);
  }
  if (col.queenHp <= 0) {
    if (col.isPlayer) gameOver(g, false, "Your queen has died. Without her, the colony cannot survive.");
    else destroyColony(g, col, "Its queen starved.");
  }
}

function updateBrood(g, col, counts, dt) {
  // Laying.
  col.layT -= dt;
  const queenEggs = col.brood.filter((b) => b.loc === 0).length;
  if (col.layT <= 0 && col.food >= EGG_COST + 8 && col.brood.length < broodCap(g) && queenEggs < QUEEN_EGG_LIMIT) {
    col.layT = 2.6;
    col.food -= EGG_COST;
    col.brood.push({ id: g.nextId++, stage: 0, t: 0, loc: 0, carrier: 0, slot: -1 });
  }
  // Growing. Nurses speed everyone up; a proper nursery doubles the rate.
  const n = col.brood.length;
  const care = n ? clamp(0.3 + (counts.nurse * 1.6) / n, 0.3, 1) : 1;
  const survivors = [];
  for (const b of col.brood) {
    const inNursery = b.loc !== 0 && !b.carrier;
    b.t += dt * care * (inNursery ? 1 : 0.55);
    const [, need] = BROOD_STAGES[b.stage];
    if (b.t >= need) {
      b.t = 0;
      b.stage++;
      if (b.stage >= BROOD_STAGES.length) {
        hatch(g, col, b);
        continue;
      }
    }
    survivors.push(b);
  }
  col.brood = survivors;
}

function broodCell(g, b) {
  const room = g.nest.rooms.find((r) => r.id === b.loc) || g.nest.rooms[0];
  const slot = b.slot >= 0 ? b.slot : 0;
  if (room.tiles) {
    const i=room.tiles[Math.floor(slot*room.tiles.length/NURSERY_SLOTS)%room.tiles.length];
    return {c:i%NEST.cols,r:Math.floor(i/NEST.cols)};
  }
  const c = room.c + 1 + ((slot * 2) % Math.max(1, room.w - 1));
  const r = room.r + (Math.floor((slot * 2) / Math.max(1, room.w - 1)) % room.h);
  return { c: Math.min(room.c + room.w - 1, c), r: Math.min(room.r + room.h - 1, r) };
}
export { broodCell };

function hatch(g, col, b) {
  if (b.carrier) {
    const nurse = g.ants.find((a) => a.id === b.carrier);
    if (nurse) nurse.brood = null;
  }
  const counts = colonyCounts(g, col.id);
  const soldier = counts.soldiers < soldierCap(g) && g.rnd() < g.soldierShare;
  const a = makeAnt(g, col.id, soldier ? "soldier" : "worker");
  const cell = broodCell(g, b);
  placeInNest(a, cell.c + 0.5, cell.r + 0.5);
  g.ants.push(a);
  g.stats.hatched++;
}

function allocate(g) {
  const workers = g.ants.filter((a) => !a.dead && a.col === 0 && a.caste === "worker");
  const N = workers.length;
  if (!N) return;
  const want = { forage: Math.round(N * g.alloc.forage), dig: Math.round(N * g.alloc.dig) };
  want.nurse = Math.max(0, N - want.forage - want.dig);
  const have = { forage: [], dig: [], nurse: [], idle: [] };
  for (const a of workers) (have[a.job] || have.idle).push(a);
  const spare = [...have.idle];
  for (const job of ["forage", "dig", "nurse"]) {
    while (have[job].length > want[job]) {
      // Release the ant least in the middle of something.
      have[job].sort((p, q) => busy(p) - busy(q));
      spare.push(have[job].shift());
    }
  }
  for (const job of ["forage", "dig", "nurse"]) {
    while (have[job].length < want[job] && spare.length) {
      const a = spare.pop();
      setJob(g, a, job);
      have[job].push(a);
    }
  }
  for (const a of spare) setJob(g, a, "idle");
}

function busy(a) { return (a.carry ? 2 : 0) + (a.brood ? 3 : 0) + (a.digCell >= 0 ? 1 : 0); }

function setJob(g, a, job) {
  if (a.job === job) return;
  if (a.digCell >= 0) { g.nest.claims.delete(a.digCell); a.digCell = -1; }
  if (a.brood) { a.brood.carrier = 0; a.brood = null; }
  if (a.state === "fetch") { a.state = "nest"; a.fetchId = 0; a.fetchDest = 0; }
  a.job = job;
  a.path = null;
  a.thinkT = 0;
  if (a.layer === "surface") a.state = a.carry ? "return" : "search";
}

// ---------------------------------------------------------------- rival AI

function rivalAI(g, col, counts, dt) {
  const popCap = Math.min(95, (16 + g.t / 14) * g.diff.rival);
  col.layT -= dt;
  if (col.layT <= 0) {
    col.layT = 5.2 / g.diff.rival;
    if (col.food >= EGG_COST + 3 && counts.total + col.pending.length < popCap) {
      col.food -= EGG_COST;
      col.pending.push({ t: 22, soldier: g.rnd() < 0.26 });
    }
  }
  col.food = Math.min(col.food, 400);
  for (const p of col.pending) p.t -= dt;
  while (col.pending.length && col.pending[0].t <= 0) {
    const p = col.pending.shift();
    const a = makeAnt(g, col.id, p.soldier ? "soldier" : "worker");
    a.job = p.soldier ? "guard" : "forage";
    a.x = col.entrance.x + (g.rnd() - 0.5) * 10;
    a.y = col.entrance.y + (g.rnd() - 0.5) * 10;
    g.ants.push(a);
  }

  col.aiT -= dt;
  if (col.aiT > 0) return;
  col.aiT = 3;
  if (col.sieged) { col.raid = null; return; }
  if (col.raid && (g.t > col.raid.until || raidBroken(g, col))) {
    if (col.raid.colId === 0 && g.t <= col.raid.until) log(g, `The ${col.name} war party is broken and retreats!`, "good");
    col.raid = null;
    col.raidT = (120 + g.rnd() * 90) / g.diff.rival;
  }
  col.raidT -= 3;
  if (!col.raid && col.raidT <= 0 && counts.soldiers >= 6 && g.t > 270 / g.diff.rival) {
    const targets = g.colonies.filter((c) => c.alive && c.id !== col.id);
    // Only one rival at a time marches on the player.
    const playerBusy = g.colonies.some((c) => c.raid && c.raid.colId === 0);
    const options = playerBusy ? targets.filter((c) => !c.isPlayer) : targets;
    const prey = options.find((c) => c.isPlayer && g.rnd() < 0.55) || options[Math.floor(g.rnd() * options.length)];
    if (prey) {
      // War parties grow as the game goes on, but never send the whole army.
      const size = Math.min(Math.floor(counts.soldiers * 0.5), Math.round((3 + g.t / 90) * g.diff.rival));
      col.raid = { x: prey.entrance.x, y: prey.entrance.y, colId: prey.id, until: g.t + 70, size };
      if (prey.isPlayer) log(g, `Scouts report a war party from the ${col.name} marching on your nest!`, "bad");
    }
  }
}

function destroyColony(g, col, why) {
  if (!col.alive) return;
  col.alive = false;
  for (const a of g.ants) if (!a.dead && a.col === col.id) killAnt(g, a, "colony fell");
  g.foods.push({ id: g.nextId++, x: col.entrance.x + 14, y: col.entrance.y + 10, amount: Math.round(Math.min(90, col.food + 30)), kind: "larder" });
  log(g, `The ${col.name} has fallen! ${why} Its larder spills onto the lawn.`, "good");
  fx(g, "fallen", col.entrance.x, col.entrance.y, 3);
  if (g.colonies.every((c) => c.isPlayer || !c.alive)) {
    gameOver(g, true, "Every rival colony has fallen. The whole yard belongs to your colony!");
  }
}

function gameOver(g, win, text) {
  if (g.over) return;
  g.over = { win, text, t: g.t };
  log(g, text, win ? "good" : "bad");
}

// ---------------------------------------------------------------- surface ants

function buildGrid(g) {
  g.grid.clear();
  for (const a of g.ants) {
    if (a.dead || a.layer !== "surface") continue;
    const k = ((a.x / 32) | 0) * 1000 + ((a.y / 32) | 0);
    let cell = g.grid.get(k);
    if (!cell) g.grid.set(k, (cell = []));
    cell.push(a);
  }
}

function nearbyAnts(g, x, y, radius, fn) {
  const c0 = ((x - radius) / 32) | 0, c1 = ((x + radius) / 32) | 0;
  const r0 = ((y - radius) / 32) | 0, r1 = ((y + radius) / 32) | 0;
  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      const cell = g.grid.get(c * 1000 + r);
      if (cell) for (const a of cell) if (!a.dead) fn(a);
    }
  }
}

function nearestEnemy(g, a, radius) {
  let best = null, bd = radius * radius;
  nearbyAnts(g, a.x, a.y, radius, (b) => {
    if (b.col === a.col) return;
    const d = dist2(a.x, a.y, b.x, b.y);
    if (d < bd) { bd = d; best = b; }
  });
  if (g.spider && !g.spider.leaving) {
    const d = dist2(a.x, a.y, g.spider.x, g.spider.y);
    if (d < bd) { bd = d; best = g.spider; }
  }
  return best;
}

function steerTo(a, tx, ty, dt, turnRate = 5) {
  const want = Math.atan2(ty - a.y, tx - a.x);
  const diff = wrapAngle(want - a.heading);
  a.heading += clamp(diff, -turnRate * dt, turnRate * dt);
}

function moveForward(g, a, dt, speedMul = 1) {
  const spec = CASTE[a.caste];
  // Ants smell the poison and veer around it (unless they're already inside).
  for (const c of g.clouds) {
    const d2 = dist2(a.x, a.y, c.x, c.y);
    const edge = c.r + 22;
    if (d2 > edge * edge || d2 < c.r * c.r * 0.5) continue;
    const away = Math.atan2(a.y - c.y, a.x - c.x);
    const diff = wrapAngle(away - a.heading);
    if (Math.abs(diff) > Math.PI / 2) a.heading += Math.sign(diff || 1) * 3 * dt;
  }
  const night = clock(g).daylight < 0.25 ? 0.8 : 1;
  const v = spec.speed * speedMul * night;
  a.x += Math.cos(a.heading) * v * dt;
  a.y += Math.sin(a.heading) * v * dt;
  a.walk += v * dt * 0.35;
  if (a.x < 8 || a.x > WORLD.w - 8) { a.heading = Math.PI - a.heading; a.x = clamp(a.x, 8, WORLD.w - 8); }
  if (a.y < 8 || a.y > WORLD.h - 8) { a.heading = -a.heading; a.y = clamp(a.y, 8, WORLD.h - 8); }
}

function scentAt(col, x, y) {
  const c = (x / SCENT_CELL) | 0, r = (y / SCENT_CELL) | 0;
  if (c < 0 || r < 0 || c >= SCOLS || r >= SROWS) return 0;
  return col.scent[r * SCOLS + c];
}

function depositScent(col, x, y, amount) {
  const c = (x / SCENT_CELL) | 0, r = (y / SCENT_CELL) | 0;
  if (c < 0 || r < 0 || c >= SCOLS || r >= SROWS) return;
  const i = r * SCOLS + c;
  col.scent[i] = Math.min(12, col.scent[i] + amount);
}

export function scentGrid(g, colId) {
  return { data: g.colonies[colId].scent, cols: SCOLS, rows: SROWS, cell: SCENT_CELL };
}

function decayScent(g, dt) {
  const k = Math.exp(-dt / 28);
  for (const col of g.colonies) {
    const s = col.scent;
    for (let i = 0; i < s.length; i++) if (s[i] > 0.001) s[i] *= k; else s[i] = 0;
  }
}

function wantsNest(g, a) {
  if (a.col !== 0) return false;
  const player = g.colonies[0];
  if (a.caste === "soldier") return g.recall && !player.sieged;
  return g.recall || a.job === "dig" || a.job === "nurse" || a.job === "idle";
}

function goHome(g, a, dt) {
  const home = g.colonies[a.col].entrance;
  steerTo(a, home.x, home.y, dt, 6);
  a.heading += (g.rnd() - 0.5) * 0.6 * dt * 6;
  moveForward(g, a, dt);
  return dist2(a.x, a.y, home.x, home.y) < 9 * 9;
}

function surfaceAnt(g, a, dt) {
  if (a.engaged) return; // locked in a fight this tick
  const col = g.colonies[a.col];
  if (wantsNest(g, a)) {
    if (a.carry) a.state = "return";
    if (goHome(g, a, dt)) {
      deposit(g, a, col);
      placeInNest(a, NEST.entranceCol + 0.5, NEST.surfaceRows + 0.5);
    }
    return;
  }
  if (a.caste === "soldier") soldierBrain(g, a, col, dt);
  else forageBrain(g, a, col, dt);
}

function deposit(g, a, col) {
  if (!a.carry) return;
  col.food += a.carry;
  col.gathered += a.carry;
  if (col.isPlayer) {
    g.stats.gathered += a.carry;
    col.food = Math.min(col.food, foodCap(g));
  }
  a.carry = 0;
}

function forageBrain(g, a, col, dt) {
  if (a.state === "return" || a.carry) {
    a.state = "return";
    depositScent(col, a.x, a.y, 1.6 * a.trail * dt * 8);
    a.trail = Math.max(0.15, a.trail * Math.exp(-dt / 40));
    if (goHome(g, a, dt)) {
      deposit(g, a, col);
      a.state = "search";
      a.heading += Math.PI + (g.rnd() - 0.5) * 0.8;
    }
    return;
  }
  if (a.state === "toFood") {
    const f = a.target;
    if (!f || f.amount <= 0) { a.state = "search"; a.target = null; return; }
    steerTo(a, f.x, f.y, dt, 8);
    moveForward(g, a, dt);
    if (dist2(a.x, a.y, f.x, f.y) < 7 * 7) {
      a.carry = Math.min(2, f.amount);
      f.amount -= a.carry;
      a.trail = 1;
      a.memory = f.amount > 0 ? { x: f.x, y: f.y } : null;
      a.target = null;
      a.state = "return";
    }
    return;
  }
  // Run from enemy soldiers.
  let threat = null;
  nearbyAnts(g, a.x, a.y, 40, (b) => { if (!threat && b.col !== a.col && b.caste === "soldier") threat = b; });
  if (threat) {
    const away = Math.atan2(a.y - threat.y, a.x - threat.x);
    a.heading += clamp(wrapAngle(away - a.heading), -8 * dt, 8 * dt);
    moveForward(g, a, dt, 1.15);
    return;
  }
  // Searching: smell for food, follow the colony's trail, wander.
  let best = null, bd = 70 * 70;
  for (const f of g.foods) {
    if (f.amount <= 0) continue;
    const d = dist2(a.x, a.y, f.x, f.y);
    if (d < bd) { bd = d; best = f; }
  }
  if (best) { a.state = "toFood"; a.target = best; return; }

  const marker = col.isPlayer ? g.markers.forage : null;
  if (a.memory) {
    steerTo(a, a.memory.x, a.memory.y, dt, 4);
    if (dist2(a.x, a.y, a.memory.x, a.memory.y) < 30 * 30) a.memory = null;
  } else if (marker && dist2(a.x, a.y, marker.x, marker.y) > 70 * 70 && !(a.id % 5 === 0)) {
    // Four out of five foragers head for the marker; the rest keep scouting.
    steerTo(a, marker.x, marker.y, dt, 3);
  } else {
    // Three antennae samples ahead: turn toward the strongest food trail,
    // away from home (a trail is only useful going outward).
    const home = col.entrance;
    const awayHome = Math.atan2(a.y - home.y, a.x - home.x);
    let bestTurn = 0, bestS = 0.06;
    for (const turn of [-0.6, 0, 0.6]) {
      const h = a.heading + turn;
      const sx = a.x + Math.cos(h) * 22, sy = a.y + Math.sin(h) * 22;
      const s = scentAt(col, sx, sy) * (Math.cos(wrapAngle(h - awayHome)) > -0.2 ? 1 : 0.2);
      if (s > bestS) { bestS = s; bestTurn = turn; }
    }
    a.heading += bestTurn * dt * 4;
  }
  a.heading += (g.rnd() - 0.5) * 2.4 * dt * 2;
  moveForward(g, a, dt);
}

function soldierBrain(g, a, col, dt) {
  const enemy = nearestEnemy(g, a, 95);
  if (enemy) {
    steerTo(a, enemy.x, enemy.y, dt, 9);
    moveForward(g, a, dt, 1.1);
    return;
  }
  let goal = null;
  if (col.isPlayer) {
    if (col.sieged) goal = col.entrance;
    else if (g.markers.rally) goal = g.markers.rally;
  } else if (col.raid && raider(g, a, col)) {
    goal = col.raid;
  }
  if (goal) {
    if (dist2(a.x, a.y, goal.x, goal.y) > 30 * 30) {
      steerTo(a, goal.x, goal.y, dt, 5);
      a.heading += (g.rnd() - 0.5) * dt * 2;
      moveForward(g, a, dt);
    } else {
      a.heading += (g.rnd() - 0.5) * dt * 8;
      moveForward(g, a, dt, 0.3);
    }
    return;
  }
  // Guard duty: patrol around the entrance.
  a.roamT -= dt;
  if (!a.roam || a.roamT <= 0 || dist2(a.x, a.y, a.roam.x, a.roam.y) < 8 * 8) {
    const ang = g.rnd() * Math.PI * 2, rad = 30 + g.rnd() * 60;
    a.roam = { x: col.entrance.x + Math.cos(ang) * rad, y: col.entrance.y + Math.sin(ang) * rad };
    a.roamT = 5 + g.rnd() * 5;
  }
  steerTo(a, a.roam.x, a.roam.y, dt, 4);
  moveForward(g, a, dt, 0.6);
}

function raidBroken(g, col) {
  if (!col.raid.members || col.raid.size < 2) return false;
  let alive = 0;
  for (const a of g.ants) if (!a.dead && col.raid.members.has(a.id)) alive++;
  return alive < col.raid.size * 0.3;
}

function raider(g, a, col) {
  // The oldest `size` soldiers march; the rest stay home.
  if (col.raid.members == null) {
    col.raid.members = new Set(g.ants.filter((b) => !b.dead && b.col === col.id && b.caste === "soldier").slice(0, col.raid.size).map((b) => b.id));
  }
  return col.raid.members.has(a.id);
}

function biteOf(g, a) {
  let bite = CASTE[a.caste].bite;
  if (a.col === 0 && a.caste === "soldier") bite *= soldierBonus(g);
  // Fighting at your own front door is easier.
  const home = g.colonies[a.col].entrance;
  if (dist2(a.x, a.y, home.x, home.y) < 90 * 90) bite *= 1.5;
  return bite;
}

function combat(g, dt) {
  for (const a of g.ants) a.engaged = false;
  for (const a of g.ants) {
    if (a.dead || a.layer !== "surface") continue;
    let foe = null;
    nearbyAnts(g, a.x, a.y, 8, (b) => {
      if (!foe && b.col !== a.col && dist2(a.x, a.y, b.x, b.y) < 7 * 7) foe = b;
    });
    if (foe) {
      a.engaged = true;
      foe.hp -= biteOf(g, a) * dt;
      a.heading = Math.atan2(foe.y - a.y, foe.x - a.x);
      if (foe.hp <= 0 && !foe.dead) killAnt(g, foe, "battle");
      continue;
    }
    const s = g.spider;
    if (s && !s.leaving && dist2(a.x, a.y, s.x, s.y) < 13 * 13) {
      a.engaged = true;
      s.hp -= biteOf(g, a) * dt;
      continue;
    }
    for (const b of g.bees) {
      if (!b.dead && b.state === "sting" && dist2(a.x, a.y, b.x, b.y) < 9 * 9) {
        a.engaged = true;
        b.hp -= biteOf(g, a) * dt;
        break;
      }
    }
  }
}

function killAnt(g, a, cause) {
  if (a.dead) return;
  a.dead = true;
  a.cause = cause;
  if (a.digCell >= 0) g.nest.claims.delete(a.digCell);
  if (a.brood) { a.brood.carrier = 0; a.brood = null; }
  if (a.state === "fetch") { a.state = "nest"; a.fetchId = 0; a.fetchDest = 0; }
  if (a.col === 0) g.stats.lost++;
  else if (cause === "battle" || cause === "squished") g.stats.rivalsKilled++;
  if (a.layer === "surface") {
    if (a.carry || g.rnd() < 0.5) g.foods.push({ id: g.nextId++, x: a.x, y: a.y, amount: 1 + a.carry, kind: "corpse" });
    fx(g, "dead", a.x, a.y, 2.5, { col: a.col });
  }
}

// ---------------------------------------------------------------- nest ants

function cellCenter(i) {
  const c = i % NEST.cols;
  return { x: c + 0.5, y: (i - c) / NEST.cols + 0.5 };
}

function followPath(a, dt) {
  if (!a.path) return true;
  const speed = 2.6 * dt;
  let budget = speed;
  while (budget > 0 && a.pathI < a.path.length) {
    const p = cellCenter(a.path[a.pathI]);
    const dx = p.x - a.cx, dy = p.y - a.cy;
    const d = Math.hypot(dx, dy);
    if (d <= budget) {
      a.cx = p.x; a.cy = p.y;
      budget -= d;
      a.pathI++;
    } else {
      a.cx += (dx / d) * budget;
      a.cy += (dy / d) * budget;
      a.heading = Math.atan2(dy, dx);
      budget = 0;
    }
  }
  a.walk += speed * 6;
  if (a.pathI >= a.path.length) { a.path = null; return true; }
  return false;
}

function goTo(g, a, goal) {
  const c = Math.floor(a.cx), r = Math.floor(a.cy);
  const path = nestPath(g.nest, c, r, goal);
  if (path) { a.path = path; a.pathI = 1; }
  return Boolean(path);
}

function entranceGassed(g) {
  const e = g.colonies[0].entrance;
  return g.clouds.some((c) => dist2(c.x, c.y, e.x, e.y) < (c.r + 6) * (c.r + 6));
}

function nestAnt(g, a, dt) {
  // Workers stay inside while poison covers the entrance or invaders are at the door.
  const lockdown = entranceGassed(g) || (a.caste === "worker" && g.colonies[0].sieged);
  if (!wantsNest(g, a) && !(lockdown && a.state !== "exit")) {
    // Head up the shaft and out.
    const ec = NEST.entranceCol, er = NEST.surfaceRows;
    if (!a.path || a.state !== "exit") {
      a.state = "exit";
      if (!goTo(g, a, (c, r) => c === ec && r === er)) { a.path = null; }
    }
    if (lockdown && a.cy < er + 2.5) return; // wait below the danger
    if (followPath(a, dt) && Math.floor(a.cx) === ec && Math.floor(a.cy) === er) {
      const ent = g.colonies[0].entrance;
      a.layer = "surface";
      a.x = ent.x + (g.rnd() - 0.5) * 8;
      a.y = ent.y + (g.rnd() - 0.5) * 8;
      a.heading = g.rnd() * Math.PI * 2;
      a.state = "search";
      a.path = null;
    }
    return;
  }
  if (a.state === "exit") { a.state = "nest"; a.path = null; }
  if (a.caste === "worker" && a.job === "dig" && !g.recall) return digger(g, a, dt);
  if (a.caste === "worker" && a.job === "nurse") return nurse(g, a, dt);
  wander(g, a, dt);
}

function wander(g, a, dt, roomTypes) {
  if (a.path) { followPath(a, dt); return; }
  a.thinkT -= dt;
  if (a.thinkT > 0) return;
  a.thinkT = 1 + g.rnd() * 3;
  const nest = g.nest;
  let targets = null;
  if (roomTypes) {
    targets = [];
    for (const room of nest.rooms) {
      if (!room.built || !roomTypes.includes(room.type)) continue;
      for (let r = room.r; r < room.r + room.h; r++) for (let c = room.c; c < room.c + room.w; c++) if (inRoom(room,c,r)) targets.push(nestIndex(c, r));
    }
  }
  if (!targets || !targets.length) {
    refreshOpenList(nest);
    targets = nest.openList;
  }
  const goal = targets[Math.floor(g.rnd() * targets.length)];
  if (goal != null) goTo(g, a, (c, r, i) => i === goal);
}

function digger(g, a, dt) {
  const nest = g.nest;
  if (a.digCell >= 0) {
    if (nest.cells[a.digCell] !== DIRT || !nest.marks[a.digCell]) {
      nest.claims.delete(a.digCell);
      a.digCell = -1;
      a.path = null;
      return;
    }
    if (a.path) { followPath(a, dt); return; }
    a.digT += dt;
    const row = Math.floor(a.digCell / NEST.cols);
    const need = 1 + row * 0.03;
    const tc = cellCenter(a.digCell);
    a.heading = Math.atan2(tc.y - a.cy, tc.x - a.cx);
    a.walk += dt * 4;
    if (a.digT >= need) {
      nest.cells[a.digCell] = OPEN;
      nest.marks[a.digCell] = 0;
      nest.claims.delete(a.digCell);
      nest.version++;
      a.soilUntil = g.t + 1.4;
      g.stats.dug++;
      fx(g, "dig", tc.x, tc.y, 0.6, { layer: "nest" });
      a.digCell = -1;
      checkRooms(g);
    }
    return;
  }
  a.thinkT -= dt;
  if (a.thinkT > 0) { if (a.path) followPath(a, dt); else wander(g, a, dt); return; }
  a.thinkT = 1.2;
  let target = -1;
  const path = nestPath(nest, Math.floor(a.cx), Math.floor(a.cy), (c, r) => {
    for (const [dx, dy] of N4) {
      const nc = c + dx, nr = r + dy;
      if (nc < 0 || nr < 0 || nc >= NEST.cols || nr >= NEST.rows) continue;
      const ni = nestIndex(nc, nr);
      if (nest.marks[ni] && nest.cells[ni] === DIRT && !nest.claims.has(ni)) { target = ni; return true; }
    }
    return false;
  });
  if (path && target >= 0) {
    a.digCell = target;
    a.digT = 0;
    nest.claims.set(target, a.id);
    a.path = path;
    a.pathI = 1;
    if (path.length <= 1) a.path = null;
  } else {
    a.thinkT = 2.5;
    wander(g, a, dt);
  }
}

function nurse(g, a, dt) {
  const col = g.colonies[0];
  if (a.brood) {
    const b = a.brood;
    if (!b || b.carrier !== a.id) { a.brood = null; return; }
    if (a.path) { followPath(a, dt); return; }
    // Arrived at the nursery.
    const room = g.nest.rooms.find((r) => r.id === a.brood.dest);
    if (room && room.built) {
      b.loc = room.id;
      b.slot = freeSlot(col, room.id);
    } else {
      b.loc = 0;
    }
    b.carrier = 0;
    a.brood = null;
    return;
  }
  if (a.state === "fetch") {
    if (a.path) { followPath(a, dt); return; }
    a.state = "nest";
    const fetchId = a.fetchId, fetchDest = a.fetchDest;
    a.fetchId = 0; a.fetchDest = 0;
    const b = col.brood.find((x) => x.id === fetchId && x.loc === 0 && !x.carrier);
    const room = g.nest.rooms.find((r) => r.id === fetchDest);
    if (b && room) {
      b.carrier = a.id;
      b.dest = room.id;
      a.brood = b;
      goTo(g, a, (c, r) => inRoom(room, c, r));
      if (!a.path) { b.carrier = 0; a.brood = null; }
    }
    return;
  }
  a.thinkT -= dt;
  if (a.thinkT <= 0 && !a.path) {
    a.thinkT = 1;
    const egg = col.brood.find((b) => b.loc === 0 && !b.carrier && !g.ants.some((n) => !n.dead && n.job === "nurse" && n.state === "fetch" && n.fetchId === b.id));
    const nursery = egg && g.nest.rooms.find((room) => room.built && room.type === "nursery" && nurseryLoad(g, col, room.id) < NURSERY_SLOTS);
    if (egg && nursery) {
      a.state = "fetch";
      a.fetchId = egg.id;
      a.fetchDest = nursery.id;
      const queen = g.nest.rooms[0];
      goTo(g, a, (c, r) => inRoom(queen, c, r));
      if (!a.path) { a.state = "nest"; a.fetchId = 0; a.fetchDest = 0; }
      return;
    }
  }
  wander(g, a, dt, ["nursery", "queen"]);
}

function nurseryLoad(g, col, roomId) {
  let n = 0;
  for (const b of col.brood) if (b.loc === roomId || (b.carrier && b.dest === roomId)) n++;
  for (const a of g.ants) if (!a.dead && a.job === "nurse" && a.state === "fetch" && a.fetchDest === roomId) n++;
  return n;
}

function freeSlot(col, roomId) {
  const used = new Set(col.brood.filter((b) => b.loc === roomId).map((b) => b.slot));
  for (let s = 0; s < NURSERY_SLOTS; s++) if (!used.has(s)) return s;
  return 0;
}

// ---------------------------------------------------------------- spider

function updateSpider(g, dt) {
  if (!g.spider) {
    g.spiderT -= dt;
    if (g.spiderT <= 0) {
      const side = Math.floor(g.rnd() * 4);
      const x = side === 0 ? 5 : side === 1 ? WORLD.w - 5 : 200 + g.rnd() * (WORLD.w - 400);
      const y = side === 2 ? 5 : side === 3 ? WORLD.h - 5 : 200 + g.rnd() * (WORLD.h - 400);
      g.spider = { x, y, hp: 90 * (g.difficulty === "hard" ? 1.3 : 1), maxHp: 90, heading: Math.atan2(WORLD.h / 2 - y, WORLD.w / 2 - x), state: "wander", eatT: 0, target: null, leaving: false, walk: 0, kills: 0 };
      g.spider.maxHp = g.spider.hp;
      log(g, "A wolf spider has crept into the yard. It hunts ants! Gang up on it with soldiers.", "bad");
    }
    return;
  }
  const s = g.spider;
  if (s.hp <= 0) {
    g.foods.push({ id: g.nextId++, x: s.x, y: s.y, amount: 45, kind: "spider" });
    fx(g, "fallen", s.x, s.y, 2);
    log(g, "The spider is dead! Its body is a feast — 45 food for whoever drags it home.", "good");
    g.stats.spiders++;
    g.spider = null;
    g.spiderT = (90 + g.rnd() * 60) * g.diff.events;
    return;
  }
  const speed = s.state === "hunt" ? 46 : 24;
  if (s.leaving) {
    s.x += Math.cos(s.heading) * 40 * dt;
    s.y += Math.sin(s.heading) * 40 * dt;
    s.walk += dt * 10;
    if (s.x < -30 || s.y < -30 || s.x > WORLD.w + 30 || s.y > WORLD.h + 30) {
      g.spider = null;
      g.spiderT = (70 + g.rnd() * 50) * g.diff.events;
    }
    return;
  }
  if (s.hp < s.maxHp * 0.3 || s.kills >= 10) {
    s.leaving = true;
    const ex = s.x < WORLD.w / 2 ? -50 : WORLD.w + 50;
    s.heading = Math.atan2(0, ex - s.x);
    log(g, s.kills >= 10 ? "The spider has eaten its fill and wanders off." : "The wounded spider retreats!", "info");
    return;
  }
  if (s.state === "eat") {
    s.eatT -= dt;
    if (s.eatT <= 0) s.state = "wander";
    return;
  }
  // Hunt the nearest surface ant.
  let prey = null, bd = 150 * 150;
  nearbyAnts(g, s.x, s.y, 150, (a) => {
    const d = dist2(s.x, s.y, a.x, a.y);
    if (d < bd) { bd = d; prey = a; }
  });
  if (prey) {
    s.state = "hunt";
    const want = Math.atan2(prey.y - s.y, prey.x - s.x);
    s.heading += clamp(wrapAngle(want - s.heading), -4 * dt, 4 * dt);
    if (bd < 11 * 11) {
      killAnt(g, prey, "spider");
      s.kills++;
      s.state = "eat";
      s.eatT = 2.4;
      s.hp = Math.min(s.maxHp, s.hp + 6);
      return;
    }
  } else {
    s.state = "wander";
    s.heading += (g.rnd() - 0.5) * 3 * dt;
  }
  s.x += Math.cos(s.heading) * speed * dt;
  s.y += Math.sin(s.heading) * speed * dt;
  s.walk += speed * dt * 0.25;
  if (s.x < 20 || s.x > WORLD.w - 20) { s.heading = Math.PI - s.heading; s.x = clamp(s.x, 20, WORLD.w - 20); }
  if (s.y < 20 || s.y > WORLD.h - 20) { s.heading = -s.heading; s.y = clamp(s.y, 20, WORLD.h - 20); }
}

// ---------------------------------------------------------------- bees

const FLOWER_CENTER = { x: 280, y: 290 };

function updateBees(g, dt) {
  for (let i = 0; i < g.bees.length; i++) {
    const b = g.bees[i];
    if (b.dead) {
      b.t -= dt;
      if (b.t <= 0) { g.bees[i] = makeBee(g, i); }
      continue;
    }
    if (b.hp <= 0) {
      b.dead = true;
      b.t = 35;
      g.foods.push({ id: g.nextId++, x: b.x, y: b.y, amount: 4, kind: "bee" });
      g.stats.bees++;
      continue;
    }
    b.cool = Math.max(0, b.cool - dt);
    b.phase += dt * 0.7;
    if (b.state === "patrol") {
      const tx = FLOWER_CENTER.x + Math.cos(b.phase) * 140 + Math.sin(b.phase * 2.3) * 40;
      const ty = FLOWER_CENTER.y + Math.sin(b.phase * 1.3) * 120;
      b.x += (tx - b.x) * Math.min(1, dt * 1.5);
      b.y += (ty - b.y) * Math.min(1, dt * 1.5);
      if (b.cool <= 0) {
        // Anyone poking around the flowers gets dived on.
        let prey = null, bd = 220 * 220;
        for (const a of g.ants) {
          if (a.dead || a.layer !== "surface") continue;
          if (dist2(a.x, a.y, FLOWER_CENTER.x, FLOWER_CENTER.y) > 175 * 175) continue;
          const d = dist2(a.x, a.y, b.x, b.y);
          if (d < bd) { bd = d; prey = a; }
        }
        if (prey) { b.state = "dive"; b.target = prey; }
      }
    } else if (b.state === "dive") {
      const p = b.target;
      if (!p || p.dead || p.layer !== "surface") { b.state = "patrol"; continue; }
      const d = Math.hypot(p.x - b.x, p.y - b.y) || 1;
      const v = 95 * dt;
      if (d <= v + 3) {
        b.state = "sting";
        b.t = 1.1;
        p.hp -= 14;
        fx(g, "sting", p.x, p.y, 0.6);
        if (p.hp <= 0) killAnt(g, p, "bee");
      } else {
        b.x += ((p.x - b.x) / d) * v;
        b.y += ((p.y - b.y) / d) * v;
      }
    } else if (b.state === "sting") {
      b.t -= dt;
      if (b.t <= 0) { b.state = "patrol"; b.cool = 5; b.target = null; }
    }
  }
}

// ---------------------------------------------------------------- exterminator

// A person is about fifty ants tall. Their sneakers are drawn (and squash) at this size.
export const BOOT_SPREAD = 44, BOOT_REACH = 50, BOOT_RADIUS = 34;

function updateHuman(g, dt) {
  if (!g.human) {
    g.humanT -= dt;
    if (g.humanT <= 0) {
      const alive = g.colonies.filter((c) => c.alive);
      // Target the busiest colony (most ants on the surface).
      let target = alive[0], most = -1;
      for (const c of alive) {
        const n = colonyCounts(g, c.id).surface + (c.isPlayer ? 4 : 0);
        if (n > most) { most = n; target = c; }
      }
      const fromLeft = target.entrance.x > WORLD.w / 2 ? false : true;
      const start = { x: fromLeft ? -120 : WORLD.w + 120, y: clamp(target.entrance.y + (g.rnd() - 0.5) * 300, 100, WORLD.h - 100) };
      g.human = { phase: "warn", t: 15, x: start.x, y: start.y, target: target.id, heading: Math.atan2(target.entrance.y - start.y, target.entrance.x - start.x), stepT: 0, foot: 0, sprayT: 0, boots: [], spraying: 0, exitX: fromLeft ? WORLD.w + 320 : -320 };
      log(g, target.isPlayer
        ? "⚠ A pest-control van just parked at the curb — and it's heading for YOUR nest! Hit Recall to hide underground!"
        : `⚠ A pest-control van just parked at the curb. The exterminator is heading for the ${target.name}.`, "bad");
    }
    return;
  }
  const h = g.human;
  const tgt = g.colonies[h.target];
  h.t -= dt;
  if (h.phase === "warn") {
    if (h.t <= 0) { h.phase = "walk"; h.t = 60; }
    return;
  }
  let goal;
  if (h.phase === "walk") goal = tgt.entrance;
  else if (h.phase === "spray") goal = null;
  else goal = { x: h.exitX, y: h.y };
  if (goal) {
    const d = Math.hypot(goal.x - h.x, goal.y - h.y);
    h.heading = Math.atan2(goal.y - h.y, goal.x - h.x);
    const v = 60 * dt;
    if (d < 110 && h.phase === "walk") { h.phase = "spray"; h.t = 6; h.sprayT = 0; }
    else { h.x += Math.cos(h.heading) * v; h.y += Math.sin(h.heading) * v; }
    if (h.phase === "leave" && (h.x < -200 || h.x > WORLD.w + 200)) {
      g.human = null;
      g.humanT = (210 + g.rnd() * 120) * g.diff.events;
      log(g, "The exterminator drove away. The coast is clear.", "info");
      return;
    }
  }
  // Footsteps: a boot comes down every 0.9 s and squashes anything under it.
  h.stepT -= dt;
  if (h.stepT <= 0 && h.phase !== "spray") {
    h.stepT = 0.9;
    h.foot = 1 - h.foot;
    const side = h.foot ? 1 : -1;
    const bx = h.x + Math.cos(h.heading + Math.PI / 2) * BOOT_SPREAD * side + Math.cos(h.heading) * BOOT_REACH;
    const by = h.y + Math.sin(h.heading + Math.PI / 2) * BOOT_SPREAD * side + Math.sin(h.heading) * BOOT_REACH;
    h.boots.push({ x: bx, y: by, a: h.heading, t: 0 });
    if (h.boots.length > 6) h.boots.shift();
    for (const a of g.ants) if (!a.dead && a.layer === "surface" && dist2(a.x, a.y, bx, by) < BOOT_RADIUS * BOOT_RADIUS) killAnt(g, a, "stomped");
    if (g.spider && dist2(g.spider.x, g.spider.y, bx, by) < (BOOT_RADIUS + 6) ** 2) g.spider.hp -= 40;
    fx(g, "stomp", bx, by, 0.5);
  }
  for (const b of h.boots) b.t += dt;
  // Spray.
  h.sprayT -= dt;
  h.spraying = Math.max(0, h.spraying - dt);
  const sprayEvery = h.phase === "spray" ? 1.2 : 2.2;
  if (h.sprayT <= 0 && h.phase !== "leave") {
    h.sprayT = sprayEvery;
    h.spraying = 0.6;
    const ang = h.phase === "spray" ? g.rnd() * Math.PI * 2 : h.heading + (g.rnd() - 0.5);
    const dd = h.phase === "spray" ? 15 + g.rnd() * 45 : 140;
    const cx = (h.phase === "spray" ? tgt.entrance.x : h.x) + Math.cos(ang) * dd;
    const cy = (h.phase === "spray" ? tgt.entrance.y : h.y) + Math.sin(ang) * dd;
    if (cx > 0 && cy > 0 && cx < WORLD.w && cy < WORLD.h) g.clouds.push({ x: cx, y: cy, r: 48, life: 13, max: 13 });
  }
  if (h.phase === "spray" && h.t <= 0) { h.phase = "leave"; }
}

function updateClouds(g, dt) {
  for (const c of g.clouds) {
    c.life -= dt;
    const r2 = c.r * c.r;
    nearbyAnts(g, c.x, c.y, c.r, (a) => {
      if (dist2(a.x, a.y, c.x, c.y) < r2) {
        a.hp -= 2.6 * dt;
        if (a.hp <= 0) killAnt(g, a, "poison");
      }
    });
    if (g.spider && dist2(g.spider.x, g.spider.y, c.x, c.y) < r2) g.spider.hp -= 4 * dt;
    for (const b of g.bees) if (!b.dead && dist2(b.x, b.y, c.x, c.y) < r2) b.hp -= 2 * dt;
    // Poison wipes scent trails.
    for (const col of g.colonies) {
      const c0 = Math.max(0, ((c.x - c.r) / SCENT_CELL) | 0), c1 = Math.min(SCOLS - 1, ((c.x + c.r) / SCENT_CELL) | 0);
      const r0 = Math.max(0, ((c.y - c.r) / SCENT_CELL) | 0), r1 = Math.min(SROWS - 1, ((c.y + c.r) / SCENT_CELL) | 0);
      for (let r = r0; r <= r1; r++) for (let cc = c0; cc <= c1; cc++) col.scent[r * SCOLS + cc] *= 0.9;
    }
  }
  g.clouds = g.clouds.filter((c) => c.life > 0);
}

// ---------------------------------------------------------------- sieges

function sieges(g, dt) {
  for (const col of g.colonies) {
    if (!col.alive) continue;
    let attack = 0, attackers = 0, defenders = 0, playerAttackers = 0;
    nearbyAnts(g, col.entrance.x, col.entrance.y, 70, (a) => {
      const d = dist2(a.x, a.y, col.entrance.x, col.entrance.y);
      if (a.col === col.id) { if (d < 70 * 70) defenders++; }
      else if (d < 36 * 36) { attackers++; if (a.col === 0) playerAttackers++; attack += a.caste === "soldier" ? 1 : 0.3; }
    });
    const wasSieged = col.sieged;
    col.sieged = attackers > 0;
    if (attackers > 0 && defenders === 0) {
      col.nestHp -= attack * (col.isPlayer ? 0.3 : 0.45) * dt;
      col.food = Math.max(0, col.food - 0.6 * attackers * dt);
      if (col.nestHp <= 0) {
        col.nestHp = 0;
        // The nest is breached: invaders reach the queen's chamber.
        // Ants inside the nest block the tunnels and slow the invaders down.
        let inside = 0;
        if (col.isPlayer) for (const a of g.ants) if (!a.dead && a.col === 0 && a.layer === "nest") inside++;
        col.queenHp -= (attack * 0.6 * dt) / (1 + inside * 0.12);
        if (col.brood.length && g.rnd() < 0.4 * dt) {
          const lost = col.brood.pop();
          if (lost && lost.carrier) {
            const carrier = g.ants.find((a) => a.id === lost.carrier);
            if (carrier) carrier.brood = null;
          }
        }
        if (col.queenHp <= 0) {
          if (col.isPlayer) gameOver(g, false, "Invaders broke into the queen's chamber. Your colony has fallen.");
          else destroyColony(g, col, playerAttackers > 0 ? "Your army stormed its nest." : "A rival colony stormed its nest.");
        }
      }
    } else if (!attackers) {
      col.nestHp = Math.min(100, col.nestHp + 1.2 * dt);
    }
    if (col.isPlayer && col.sieged && !wasSieged) log(g, "Enemy ants are at your entrance! Soldiers are rushing to defend.", "bad");
  }
}

// ---------------------------------------------------------------- objectives

function checkObjectives(g) {
  const done = (id, ok) => {
    const o = g.objectives.find((x) => x.id === id);
    if (o && !o.done && ok) { o.done = true; log(g, `★ Goal complete: ${o.text}`, "goal"); }
  };
  done("pop30", colonyCounts(g, 0).total >= 30);
  done("rooms", roomCount(g, "granary") && roomCount(g, "nursery") && roomCount(g, "barracks"));
  done("spider", g.stats.spiders > 0);
  done("rival1", !g.colonies[1].alive);
  done("rival2", !g.colonies[2].alive);
}

// How efficient is the colony right now? Food per minute over the last minute,
// and a letter grade from food per worker.
export function efficiency(g) {
  const h = g.history;
  const now = { t: g.t, gathered: g.stats.gathered };
  let past = h.length ? h[0] : { t: 0, gathered: 0 };
  for (let i = h.length - 1; i >= 0; i--) { if (g.t - h[i].t >= 60) { past = h[i]; break; } }
  const span = Math.max(1, now.t - past.t);
  const perMin = ((now.gathered - past.gathered) / span) * 60;
  const counts = colonyCounts(g, 0);
  const upkeepMin = (counts.workers * CASTE.worker.upkeep + counts.soldiers * CASTE.soldier.upkeep + 0.03) * 60 * g.diff.upkeep;
  const perForager = counts.forage ? perMin / counts.forage : 0;
  const grade = perForager >= 3 ? "A" : perForager >= 2.2 ? "B" : perForager >= 1.5 ? "C" : perForager >= 0.8 ? "D" : "F";
  return { perMin, upkeepMin, net: perMin - upkeepMin, perForager, grade };
}
