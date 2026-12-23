/* ------------------------------------------------------------------------
 * Crawlspace: the Expedition dungeon.
 *
 * Rogue's nine rooms are all open to you from the first step. An Expedition
 * floor is cut into regions, and the way from one to the next is shut. Every
 * lock is answered somewhere you can already reach, so there is always
 * something to do and never a floor you cannot finish.
 *
 * How a floor is made:
 *   1. Drop rooms on a loose 5 x 3 grid. Leave a few squares empty and keep one
 *      or two back as secrets.
 *   2. Grow a random tree through the rooms, and cut it at one to three
 *      doorways. The pieces are the regions; the cuts are the locked doors.
 *   3. Put region n's key, or the puzzle that opens it, in region n - 1. That
 *      one rule is why the floor can always be finished.
 *   4. Dig winding passages that never touch each other by accident: here you
 *      can step diagonally, so two that brushed corners would be a way round.
 *   5. Add loops, dead ends, and doors barred from the far side.
 *   6. Set out three plinths. You may leave with what is on one of them.
 *
 * The top half builds floors and is pure: a seed and a depth in, a floor out.
 * The bottom half is what the doors, braziers, blocks and cracks do.
 * ---------------------------------------------------------------------- */
import RogueDungeon from "../../../assets/js/rogue-dungeon.js";
import { GEAR, isGear, offerOn } from "./satchel.js";
import { seasoned } from "./tactics.js";

const RULES = RogueDungeon.CRAWLSPACE;
const { cols: COLS, rows: ROWS } = RULES.dungeon;

const GRID_COLS = 5, GRID_ROWS = 3;
const CELL_W = 13, CELL_H = 7;
const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const SIDE_NAMES = { n: "north", e: "east", s: "south", w: "west" };
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const MAX_TRIES = 400; // most floors work out within a handful

const REGION_NAMES = [
  "the Root Cellars", "the Cisterns", "the Bone Rooms", "the Old Kitchens", "the Wine Vaults",
  "the Masons' Halls", "the Quiet Rooms", "the Lamp Store", "the Long Dark", "the Lower Wards",
];
const DOOR_NAMES = { key: "iron door", braziers: "ember gate", plate: "stone gate", bar: "barred door" };

const cellKey = (x, y) => y * COLS + x;
const inRoom = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export function generateExpedition(seed, depth) {
  // Mixed with a word of its own, so this is not a rearranged classic floor.
  const random = RogueDungeon.mulberry32(RogueDungeon.levelSeed(`expedition ${seed}`, depth));
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    const floor = tryFloor(random, depth, offerOn(seed, depth));
    if (floor) return { ...floor, depth, tries };
  }
  throw new Error(`No Expedition floor for "${seed}" at depth ${depth}.`);
}

// One attempt. Returns null the moment something does not fit: starting over
// is simpler than repairing, and quick.
function tryFloor(random, depth, offer) {
  const rnd = (min, max) => Math.floor(random() * (max - min + 1)) + min;
  const pick = (list) => list[rnd(0, list.length - 1)];
  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = rnd(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  /* --- Rooms ------------------------------------------------------------ */

  const squares = shuffle(Array.from({ length: GRID_COLS * GRID_ROWS }, (_, i) => i));
  squares.splice(0, rnd(1, 3)); // left as solid rock
  const secretCount = rnd(1, 2);
  const rooms = squares.map((square, i) => {
    const secret = i < secretCount;
    const gc = square % GRID_COLS, gr = Math.floor(square / GRID_COLS);
    const w = secret ? rnd(3, 4) : rnd(5, 9);
    const h = secret ? 3 : rnd(3, 4);
    return {
      x: rnd(gc * CELL_W + 1, gc * CELL_W + CELL_W - 1 - w),
      y: rnd(gr * CELL_H + 1, gr * CELL_H + CELL_H - 1 - h),
      w, h, gc, gr, secret, region: -1,
    };
  });
  const main = rooms.filter((r) => !r.secret);
  const beside = (a, b) => Math.abs(a.gc - b.gc) + Math.abs(a.gr - b.gr) === 1;

  /* --- Regions ---------------------------------------------------------- */

  const first = pick(main);
  const links = []; // the tree, as [nearer the start, further from it]
  const joined = new Set([first]);
  while (joined.size < main.length) {
    const ways = main.filter((b) => !joined.has(b)).flatMap((b) => [...joined].filter((a) => beside(a, b)).map((a) => [a, b]));
    if (!ways.length) return null; // the empty squares cut the floor in two
    const way = pick(ways);
    links.push(way);
    joined.add(way[1]);
  }

  const locks = shuffle(["key", "braziers", "plate"]).slice(0, depth === 1 ? 1 : depth < 4 ? 2 : 3);
  const cuts = cutTree();
  if (!cuts) return null;

  // Choose which links to lock, so that every region is worth walking through.
  function cutTree() {
    for (let i = 0; i < 40; i++) {
      const chosen = shuffle(links).slice(0, locks.length);
      const order = [];
      const waiting = new Set(chosen);
      main.forEach((r) => { r.region = -1; });
      first.region = 0;
      const spread = () => {
        // Links are in the order the tree grew, so one pass reaches everything.
        for (const link of links) {
          const [a, b] = link;
          if (b.region < 0 && a.region >= 0 && !waiting.has(link)) b.region = a.region;
        }
      };
      spread();
      while (waiting.size) {
        const next = pick([...waiting].filter(([a]) => a.region >= 0));
        waiting.delete(next);
        order.push(next);
        next[1].region = order.length;
        spread();
      }
      const sizes = locks.map((_, n) => main.filter((r) => r.region === n + 1).length);
      if (main.filter((r) => r.region === 0).length >= 3 && sizes.every((n) => n >= 2)) return order;
    }
    return null;
  }

  /* --- Digging ---------------------------------------------------------- */

  const tiles = Array.from({ length: ROWS }, () => new Array(COLS).fill(" "));
  const SPECIAL = -1; // doors and cracks: nothing may be dug beside them
  const HIDDEN = -1; // the "region" of anything behind a crack, so nothing else joins on to it
  const zone = new Map(); // open cell -> the room or passage it belongs to
  const zones = []; // zone number -> { region, cells }
  const noise = Array.from({ length: COLS * ROWS }, () => 1 + random() * 2.5);
  const inside = (x, y) => x >= 1 && x < COLS - 1 && y >= 1 && y < ROWS - 1;

  function addZone(region, cells, tile) {
    zones.push({ region, cells, passage: tile === "#" });
    for (const [x, y] of cells) {
      tiles[y][x] = tile;
      zone.set(cellKey(x, y), zones.length - 1);
    }
    return zones.length - 1;
  }
  for (const room of rooms) {
    const cells = [];
    for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) cells.push([x, y]);
    room.zone = addZone(room.region, cells, ".");
  }

  // Which zones a cell of rock touches, corners included.
  function touching(x, y) {
    const found = new Set();
    for (const [dx, dy] of AROUND) {
      const z = zone.get(cellKey(x + dx, y + dy));
      if (z !== undefined) found.add(z);
    }
    return found;
  }
  const opensOnto = (x, y, z) => Object.values(SIDES).some(([dx, dy]) => zone.get(cellKey(x + dx, y + dy)) === z);

  // The cheapest way through the rock from one zone to another. Each cell costs
  // a random amount, which is what makes passages wander. A passage may touch
  // its two ends and nothing else, not even at a corner.
  function route(from, to) {
    const cost = new Map(), back = new Map(), open = [];
    const role = (x, y) => {
      if (!inside(x, y) || tiles[y][x] !== " " || zone.has(cellKey(x, y))) return null;
      const near = touching(x, y);
      const start = near.delete(from), end = near.delete(to);
      if (near.size || (start && !opensOnto(x, y, from)) || (end && !opensOnto(x, y, to))) return null;
      return { start, end };
    };
    const offer = (x, y, total, via) => {
      const k = cellKey(x, y);
      if (cost.has(k) && cost.get(k) <= total) return;
      cost.set(k, total);
      back.set(k, via);
      open.push([total, x, y]);
    };
    for (const [cx, cy] of zones[from].cells) {
      for (const [dx, dy] of Object.values(SIDES)) {
        const x = cx + dx, y = cy + dy;
        if (role(x, y)?.start) offer(x, y, noise[cellKey(x, y)], null);
      }
    }
    while (open.length) {
      let best = 0;
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[best][0]) best = i;
      const [total, x, y] = open[best];
      open[best] = open[open.length - 1];
      open.pop();
      if (total > cost.get(cellKey(x, y))) continue;
      if (role(x, y).end) {
        const path = [];
        for (let at = [x, y]; at; at = back.get(cellKey(...at))) path.unshift(at);
        return path;
      }
      for (const [dx, dy] of Object.values(SIDES)) {
        const next = role(x + dx, y + dy);
        if (next && !next.start) offer(x + dx, y + dy, total + noise[cellKey(x + dx, y + dy)], [x, y]);
      }
    }
    return null;
  }

  // A shut way through: the door stands in the wall of the nearer room, and
  // everything past it belongs to the further region.
  function digShut(near, far, tile, region = far.region) {
    const path = route(near.zone, far.zone);
    if (!path) return null;
    const [[x, y], ...rest] = path;
    tiles[y][x] = tile;
    zone.set(cellKey(x, y), SPECIAL);
    if (rest.length) addZone(region, rest, "#");
    const facing = Object.keys(SIDES).find((s) => inRoom(near, x - SIDES[s][0], y - SIDES[s][1]));
    return { x, y, facing };
  }
  function digOpen(fromZone, toZone, region) {
    const path = route(fromZone, toZone);
    if (path) addZone(region, path, "#");
    return Boolean(path);
  }

  const fixtures = [];
  for (const link of links) {
    const cut = cuts.indexOf(link);
    if (cut < 0) {
      if (!digOpen(link[0].zone, link[1].zone, link[0].region)) return null;
      continue;
    }
    const door = digShut(link[0], link[1], "#");
    if (!door) return null;
    fixtures.push({ kind: "door", lock: locks[cut], name: DOOR_NAMES[locks[cut]], open: false, ...door });
  }

  // Secrets hang off any room they happen to be next to.
  for (const room of rooms.filter((r) => r.secret)) {
    for (const host of shuffle(main.filter((r) => beside(r, room)))) {
      const crack = digShut(host, room, " ", HIDDEN); // looks like any other wall
      if (!crack) continue;
      room.region = host.region;
      fixtures.push({ kind: "crack", felt: false, ...crack });
      break;
    }
    if (room.region < 0) return null;
  }

  // Loops, so there is more than one way round. Some leave from the middle of a
  // passage, which makes a fork.
  const linked = (a, b) => links.some((l) => l.includes(a) && l.includes(b));
  const spare = [];
  main.forEach((a, i) => main.slice(i + 1).forEach((b) => { if (beside(a, b) && !linked(a, b)) spare.push([a, b]); }));
  let bars = depth < 3 ? 1 : 2;
  for (const [a, b] of shuffle(spare)) {
    if (a.region === b.region) {
      if (random() > 0.5) continue;
      const forks = zones.map((z, i) => i).filter((i) => zones[i].passage && zones[i].region === a.region && zones[i].cells.length > 3);
      digOpen(forks.length && random() < 0.5 ? pick(forks) : a.zone, b.zone, a.region);
    } else if (bars) {
      const [near, far] = a.region < b.region ? [a, b] : [b, a];
      const door = digShut(near, far, "#");
      if (!door) continue;
      fixtures.push({ kind: "door", lock: "bar", name: DOOR_NAMES.bar, open: false, ...door });
      bars--;
    }
  }

  // Dead ends, off the sides of passages.
  const nooks = [];
  const passages = shuffle(zones.map((z, i) => i).filter((i) => zones[i].passage && zones[i].region !== HIDDEN && zones[i].cells.length > 3));
  for (const from of passages) {
    if (nooks.length >= 3) break;
    const path = wander(from, rnd(3, 6));
    if (!path) continue;
    addZone(zones[from].region, path, "#");
    nooks.push(path[path.length - 1]);
  }
  function wander(from, length) {
    const mouths = zones[from].cells.flatMap(([x, y]) => Object.values(SIDES).map(([dx, dy]) => [x + dx, y + dy, dx, dy]))
      .filter(([x, y]) => inside(x, y) && tiles[y][x] === " " && [...touching(x, y)].every((z) => z === from));
    if (!mouths.length) return null;
    let [x, y, dx, dy] = pick(mouths);
    const path = [[x, y]];
    while (path.length < length) {
      const ways = shuffle([[dx, dy], [dx, dy], [dy, dx], [-dy, -dx]]);
      const curlsBack = (nx, ny) => path.slice(0, -2).some(([px, py]) => Math.abs(px - nx) <= 1 && Math.abs(py - ny) <= 1);
      const way = ways.find(([ax, ay]) => inside(x + ax, y + ay) && tiles[y + ay][x + ax] === " " &&
        !touching(x + ax, y + ay).size && !curlsBack(x + ax, y + ay));
      if (!way) break;
      [dx, dy] = way;
      x += dx;
      y += dy;
      path.push([x, y]);
    }
    return path.length >= 3 ? path : null;
  }

  /* --- What is in it ----------------------------------------------------- */

  const taken = new Set();
  const cellsOf = (room) => zones[room.zone].cells;
  // Next to a way in or out, where anything solid would be a nuisance.
  const threshold = ([x, y]) => AROUND.some(([dx, dy]) => {
    const z = zone.get(cellKey(x + dx, y + dy));
    return z === SPECIAL || zones[z]?.passage;
  });
  function claim(cells) {
    const free = cells.filter(([x, y]) => tiles[y][x] === "." && !taken.has(cellKey(x, y)));
    if (!free.length) return null;
    const [x, y] = pick(free);
    taken.add(cellKey(x, y));
    return { x, y };
  }

  const start = { x: Math.floor(first.x + first.w / 2), y: Math.floor(first.y + first.h / 2) };
  taken.add(cellKey(start.x, start.y));

  const monsters = [];
  const items = [];
  const quiet = new Set([first]); // rooms with nothing dropped in them at random
  for (const [i, lock] of locks.entries()) {
    const rooms = main.filter((r) => r.region === i && r !== first);
    if (lock === "key") {
      items.push({ ch: "k", kind: "key", ...claim(cellsOf(pick(rooms))) });
      continue;
    }
    const roomy = rooms.filter((r) => r.w >= 6);
    if (!roomy.length) return null;
    const room = pick(roomy);
    quiet.add(room);
    if (!(lock === "plate" ? layBlock(room) : layBraziers(room))) return null;
  }

  // The block starts and ends clear of the walls, so there is always somewhere
  // to stand behind it.
  function layBlock(room) {
    const middle = cellsOf(room).filter(([x, y]) =>
      x > room.x && x < room.x + room.w - 1 && y > room.y && y < room.y + room.h - 1);
    const [bx, by] = pick(middle);
    const plates = middle.filter(([x, y]) => Math.abs(x - bx) + Math.abs(y - by) >= 2);
    if (!plates.length) return false;
    const [px, py] = pick(plates);
    fixtures.push({ kind: "plate", x: px, y: py });
    fixtures.push({ kind: "block", x: bx, y: by, home: { x: bx, y: by }, set: false, felt: false });
    return true;
  }

  function layBraziers(room) {
    const spots = cellsOf(room).filter((c) => !threshold(c));
    for (let i = 0; i < 30; i++) {
      const three = shuffle(spots).slice(0, 3);
      if (three.length < 3) return false;
      const apart = three.every((a, m) => three.every((b, n) => m === n || Math.abs(a[0] - b[0]) >= 2));
      if (!apart || !stillConnected(cellsOf(room), three)) continue;
      shuffle([1, 2, 3]).forEach((notches, n) =>
        fixtures.push({ kind: "brazier", x: three[n][0], y: three[n][1], notches, lit: false, felt: false }));
      fixtures.find((f) => f.lock === "braziers").order = shuffle([1, 2, 3]);
      return true;
    }
    return false;
  }

  const lastRegion = main.filter((r) => r.region === locks.length);
  const gate = cuts[cuts.length - 1][1];
  const far = (r) => Math.abs(r.gc - gate.gc) + Math.abs(r.gr - gate.gr);
  const stairRoom = lastRegion.reduce((a, b) => (far(b) > far(a) ? b : a));
  const stairs = claim(cellsOf(stairRoom).filter((c) => !threshold(c))) ?? claim(cellsOf(stairRoom));
  tiles[stairs.y][stairs.x] = ">";

  const available = RULES.monsters.types.filter((t) => t.minDepth <= depth);
  const lairs = main.filter((r) => r !== first);
  for (let i = rnd(...MONSTERS) + Math.floor(depth / 4); i > 0; i--) {
    const lair = pick(lairs);
    const spot = claim(cellsOf(lair).filter(([x, y]) => !fixtures.some((f) => f.x === x && f.y === y)));
    if (!spot) continue;
    const type = seasoned(pick(available), depth);
    monsters.push({ ...type, ...spot, maxHp: type.hp });
  }

  const gold = (spot, times = 1) => ({ ch: "$", kind: "gold", amount: rnd(...RULES.items.gold) * depth * times, ...spot });
  const flask = (spot) => ({ ch: "!", kind: "potion", ...spot });
  const drop = (spot) => { if (spot) items.push(random() < RULES.items.goldChance ? gold(spot) : flask(spot)); };
  const plain = main.filter((r) => !quiet.has(r));
  for (let i = rnd(...ITEMS); i > 0; i--) drop(claim(cellsOf(pick(plain))));
  for (const [x, y] of nooks) items.push(gold({ x, y }));
  for (const [i, room] of rooms.filter((r) => r.secret).entries()) {
    items.push(gold(claim(cellsOf(room)), 2), gold(claim(cellsOf(room)), 2));
    if (i === 0) items.push(flask(claim(cellsOf(room)))); // one flask a floor, however many secrets
  }

  const names = shuffle(REGION_NAMES);

  // These come last, so that adding them moved nothing that was already there.
  const goods = (room) => {
    const spot = room && claim(cellsOf(room));
    if (!spot) return;
    const id = pick(["knife", "knife", "powder", "chalk"]);
    items.push({ ch: "?", kind: "thing", id, n: id === "knife" ? 2 : 1, ...spot });
  };
  setOutPlinths(shuffle(plain.filter((r) => r !== stairRoom)).concat(stairRoom));
  goods(pick(plain));
  goods(rooms.find((r) => r.secret));

  // In a row if they fit, two apart, and never where they would cut a room in
  // half. They are solid, so nobody takes one by walking past.
  function setOutPlinths(choices) {
    for (const room of choices) {
      const cells = cellsOf(room);
      const free = cells.filter((c) => !threshold(c) && tiles[c[1]][c[0]] === "." && !taken.has(cellKey(...c)) &&
        !fixtures.some((f) => f.x === c[0] && f.y === c[1]));
      const isFree = (x, y) => free.some((c) => c[0] === x && c[1] === y);
      const rows = shuffle(free).map(([x, y]) => [[x, y], [x + 2, y], [x + 4, y]]).filter((row) => row.every((c) => isFree(...c)));
      const loose = Array.from({ length: 30 }, () => shuffle(free).slice(0, 3))
        .filter((t) => t.length === 3 && t.every((a, m) => t.every((b, n) => m === n || Math.abs(a[0] - b[0]) >= 2)));
      const three = [...rows, ...loose].find((spots) => stillConnected(cells, spots));
      if (!three) continue;
      three.forEach(([x, y], i) => {
        taken.add(cellKey(x, y));
        fixtures.push({ kind: "plinth", x, y, gear: offer[i], felt: false, asked: false });
      });
      return;
    }
  }
  return {
    tiles, start, stairs, monsters, items, fixtures,
    rooms: rooms.map(({ x, y, w, h, region, secret }) => ({ x, y, w, h, region, secret })),
    regions: Array.from({ length: locks.length + 1 }, (_, i) => ({ name: names[i], found: i === 0 })),
  };
}

const MONSTERS = [4, 6];
const ITEMS = [3, 5];

// Can you still walk to every free cell with these ones filled in?
function stillConnected(cells, solid) {
  const free = new Set(cells.map(([x, y]) => cellKey(x, y)));
  for (const [x, y] of solid) free.delete(cellKey(x, y));
  const queue = [free.values().next().value];
  const reached = new Set(queue);
  for (const k of queue) {
    for (const [dx, dy] of AROUND) {
      const next = k + dy * COLS + dx;
      if (free.has(next) && !reached.has(next)) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  return reached.size === free.size;
}

/* ------------------------------------------------------------------------
 * What the doors, braziers, blocks and cracks do.
 *
 * `world` is what engine.js lets them see: fixtures, player, tiles, rooms,
 * roomAt / monsterAt / itemAt, and take(id) for the satchel. An outcome is { type, text }: with a type,
 * something happened and it took a turn; without one, it is only an answer.
 * ---------------------------------------------------------------------- */

const COUNT = ["no", "one", "two", "three"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const doorWith = (fixtures, lock) => fixtures.find((f) => f.kind === "door" && f.lock === lock);

// A crack counts as solid too, but it stands in a wall that already is.
export const isSolid = (f) =>
  (f.kind === "door" && !f.open) || f.kind === "brazier" || f.kind === "block" || f.kind === "crack" || f.kind === "plinth";

export function useFixture(world, f, dx, dy) {
  if (f.kind === "door") return useDoor(f, dx, dy);
  if (f.kind === "brazier") return lightBrazier(world, f);
  if (f.kind === "block") return pushBlock(world, f, dx, dy);
  if (f.kind === "plinth") return askPlinth(world, f);
  return { type: "reveal", text: "The cracked wall gives way. There is a passage behind it." };
}

function open(door, text) {
  door.open = true;
  return { type: "open", text };
}

function useDoor(door, dx, dy) {
  door.read = true;
  if (door.lock === "key") {
    if (door.keyHeld) return open(door, "The iron key turns, and the iron door sinks into the floor.");
    return { text: "An iron door, locked. Its key is somewhere on this side." };
  }
  if (door.lock === "bar") {
    const [ox, oy] = SIDES[door.facing];
    if (dx * ox + dy * oy < 0) return open(door, "You lift the bar. Now there is a quicker way back.");
    return { text: "This door is barred from the other side." };
  }
  if (door.lock === "braziers") {
    const [a, b, c] = door.order.map((n) => COUNT[n]);
    return { text: `Carved on the ember gate are three fires: ${a}, then ${b}, then ${c}.` };
  }
  return { text: "The stone gate has no keyhole, only a carving of a block resting on a plate." };
}

function lightBrazier({ fixtures }, brazier) {
  if (brazier.lit) return { text: "This brazier is already burning." };
  const all = fixtures.filter((f) => f.kind === "brazier");
  const door = doorWith(fixtures, "braziers");
  const burning = all.filter((f) => f.lit).length;
  const which = `The brazier with ${COUNT[brazier.notches]} notch${brazier.notches > 1 ? "es" : ""}`;
  if (brazier.notches !== door.order[burning]) {
    all.forEach((f) => { f.lit = false; });
    return { type: "snuff", text: `${which} flares, and a cold draught puts ${burning ? "them all" : "it"} out. The order must matter.` };
  }
  brazier.lit = true;
  if (burning + 1 < all.length) return { type: "light", text: `${which} catches and burns.` };
  return open(door, `${which} catches. Somewhere the ember gate grinds open.`);
}

// Once to be told what it is, and again to take it. The others go to dust.
function askPlinth({ fixtures, take }, plinth) {
  if (!plinth.gear) return { text: "An empty plinth, and a little dust." };
  const { name, deal } = GEAR[plinth.gear];
  const all = fixtures.filter((f) => f.kind === "plinth");
  if (!plinth.asked) {
    all.forEach((f) => { f.asked = f === plinth; });
    return { text: `${cap(name)}. ${deal} Push again to take it.` };
  }
  const answer = take(plinth.gear);
  if (!answer.taken) return { text: answer.text };
  all.forEach((f) => { f.gear = null; f.asked = false; });
  return { type: "take", text: `${answer.text} The others go to dust.` };
}

function pushBlock({ fixtures, tiles, roomAt, monsterAt, itemAt }, block, dx, dy) {
  if (block.set) return { text: "The block has settled into the plate for good." };
  if (dx && dy) return { text: "You cannot get behind the block from a corner. Push it straight." };
  const x = block.x + dx, y = block.y + dy;
  const free = roomAt(x, y) && roomAt(x, y) === roomAt(block.x, block.y) && tiles[y][x] === "." &&
    !monsterAt(x, y) && !itemAt(x, y) && !fixtures.some((f) => f.x === x && f.y === y && isSolid(f));
  if (!free) return { text: "The block will not go that way. Leave the room and it will slide back." };
  Object.assign(block, { x, y });
  const plate = fixtures.find((f) => f.kind === "plate");
  if (plate.x !== x || plate.y !== y) return { type: "push", text: "The block grinds across the floor." };
  block.set = true;
  return open(doorWith(fixtures, "plate"), "The plate sinks under the block. Somewhere the stone gate grinds open.");
}

// After every step: what is there to notice from here? Outcomes, all free.
export function lookAround({ fixtures, regions, player, roomAt, monsterAt }) {
  const noticed = [];
  const room = roomAt(player.x, player.y);

  // A block left in a bad spot goes home once you are out of its room, so it
  // can never be stuck for good.
  for (const f of fixtures) {
    if (f.kind !== "block" || f.set || (f.x === f.home.x && f.y === f.home.y)) continue;
    if (room === roomAt(f.home.x, f.home.y) || monsterAt(f.home.x, f.home.y)) continue;
    Object.assign(f, f.home);
    noticed.push({ type: "reset", text: "Behind you, the block grinds back to where it started." });
  }
  for (const f of fixtures) if (f.asked) f.asked = false; // walked off to think about it
  if (!room) return noticed;

  const region = regions[room.region];
  if (region && !region.found && !room.secret) {
    region.found = true;
    noticed.push({ type: "region", text: `You have come into ${region.name}.` });
  }
  for (const f of fixtures) {
    if (f.felt !== false || !besideRoom(room, f)) continue;
    f.felt = true;
    if (f.kind === "crack") noticed.push({ type: "draught", text: `A draught comes through the ${SIDE_NAMES[f.facing]} wall.` });
    if (f.kind === "block") noticed.push({ type: "puzzle", text: "There is a loose block here, and a plate set in the floor." });
    if (f.kind === "plinth") {
      fixtures.forEach((g) => { if (g.kind === "plinth") g.felt = true; });
      noticed.push({ type: "plinths", text: "Three plinths, and a carving: take one, and leave the rest." });
    }
    if (f.kind === "brazier") {
      fixtures.forEach((g) => { if (g.kind === "brazier") g.felt = true; });
      noticed.push({ type: "puzzle", text: `Three cold braziers. The notches on them, west to east: ${notchesWestToEast(fixtures)}.` });
    }
  }
  return noticed;
}

// In the room, or in the wall around it. A crack is only felt from the room it
// was cut from, never from the secret side.
function besideRoom(room, f) {
  if (f.kind !== "crack") return inRoom(room, f.x, f.y);
  const [dx, dy] = SIDES[f.facing];
  return inRoom(room, f.x - dx, f.y - dy);
}
const notchesWestToEast = (fixtures) =>
  fixtures.filter((f) => f.kind === "brazier").sort((a, b) => a.x - b.x).map((f) => f.notches).join(", ");

// What the adventurer would have scribbled in the margin of the map: everything
// they have seen and not yet dealt with.
export function fieldNotes({ fixtures, seen, player, roomAt }) {
  const notes = [];
  const known = (f) => seen[f.y][f.x];
  const room = roomAt(player.x, player.y);
  for (const f of fixtures) {
    if (f.kind === "crack" && f.felt && room && besideRoom(room, f)) notes.push(`A draught in the ${SIDE_NAMES[f.facing]} wall here`);
    if (f.kind !== "door" || f.open) continue;
    if (f.lock === "key" && f.keyHeld) notes.push(known(f) ? "Iron door: you have the key" : "Iron key: find its door");
    else if (f.lock === "braziers") {
      if (f.read) notes.push(`Ember gate: light ${f.order.join(", then ")}`);
      else if (known(f)) notes.push("Ember gate: something is carved on it");
      if (fixtures.some((b) => b.kind === "brazier" && b.felt)) notes.push(`Braziers, west to east: ${notchesWestToEast(fixtures)}`);
    } else if (!known(f)) continue;
    else if (f.lock === "key") notes.push("Iron door: locked, needs a key");
    else if (f.lock === "plate") notes.push("Stone gate: a block belongs on a plate");
    else notes.push(`${cap(f.name)}: opens from the other side`);
  }
  if (fixtures.some((f) => f.kind === "plinth" && f.felt && f.gear)) notes.push("Plinths: walk into one to see what it is");
  return notes;
}

/* --- Is this really part of a save? --------------------------------------- */

const isFlag = (v) => typeof v === "boolean";
const isOrder = (v) => Array.isArray(v) && [...v].sort().join() === "1,2,3";

// Takes the save's own onMap test, and checks that every puzzle still has all
// of its pieces: a brazier with no gate would crash the game when lit.
export function areFixtures(list, items, onMap) {
  if (!Array.isArray(list) || !list.every(onMap)) return false;
  const count = (kind) => list.filter((f) => f.kind === kind).length;
  const locks = (lock) => list.filter((f) => f.kind === "door" && f.lock === lock).length;
  const sound = list.every((f) => {
    if (f.kind === "door") {
      return Object.hasOwn(DOOR_NAMES, f.lock) && f.name === DOOR_NAMES[f.lock] && isFlag(f.open) &&
        Object.hasOwn(SIDES, f.facing) && (f.lock !== "braziers" || isOrder(f.order));
    }
    if (f.kind === "crack") return Object.hasOwn(SIDES, f.facing) && isFlag(f.felt);
    if (f.kind === "brazier") return [1, 2, 3].includes(f.notches) && isFlag(f.lit) && isFlag(f.felt);
    if (f.kind === "block") return onMap(f.home) && isFlag(f.set) && isFlag(f.felt);
    if (f.kind === "plinth") return (f.gear === null || isGear(f.gear)) && isFlag(f.felt) && isFlag(f.asked);
    return f.kind === "plate";
  });
  return sound &&
    ["key", "braziers", "plate"].every((lock) => locks(lock) <= 1) &&
    count("brazier") === locks("braziers") * 3 &&
    count("block") === locks("plate") && count("plate") === locks("plate") &&
    (locks("key") === 1 || !items.some((i) => i.kind === "key"));
}
