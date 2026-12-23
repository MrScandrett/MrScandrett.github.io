/* rosetta3d/nav.mjs: finding a way on foot through a level (pure: no DOM or Three.js).
 *
 *   const nav = createNav(world, { height: 1.7, radius: 0.29, step: 0.35 });
 *   const trip = nav.plan(from, to);          // a search in progress
 *   while (!trip.done) trip.run(50);          // a slice of it, so a long search never holds up a frame
 *   trip.path                                 // corners to walk through, feet positions: [[x, y, z], …]
 *   trip.reached                              // false: no way there, so the path ends as close as it gets
 *
 * The level is cut into squares CELL wide. Each square asks the world the questions the character controller asks: where is the
 * floor, is it too steep, does the body fit? One square can have several floors, so bridges, stairs and upstairs rooms just work.
 * Squares are only looked at when a search gets there, and remembered until `world.version` changes (a door slid, a wall vanished).
 * A* then searches outwards, always trying the square with the smallest "walked so far + straight line to go".
 * Walkers do not jump, swim or ride: moving platforms count as walls, everywhere they pass. Loose things are not walls, but `avoid` makes
 * walking through them dear.
 */
export const CELL = 0.4;
const LEAVE = 0.03;      // m of room to spare on each side
const STEEP = Math.cos(45 * Math.PI / 180) - 1e-6;
const DEAR = 8;          // × distance, near something to avoid
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function createNav(world, { height = 1.7, radius = height * 0.17, step = 0.35 } = {}) {
  step = Math.min(step, height * 0.3);
  const r = radius + LEAVE;
  let columns = new Map(), version = null, roof = 0, swept = [];
  function fresh() {
    if (version === world.version) return;
    version = world.version; columns = new Map();
    roof = Math.max(0, ...world.boxes.map((b) => b.max[1]), world.land ? Math.max(...world.land.heights) : 0) + 1;
    swept = world.movers.filter((m) => m.motion && m.isSolid && !m.off).map((m) => { const at = [0, 1].map((k) => m.base.map((v, i) => v + m.offset[i] + m.motion.by[i] * k)); return { min: at[0].map((v, i) => Math.min(v, at[1][i]) - m.reach[i]), max: at[0].map((v, i) => Math.max(v, at[1][i]) + m.reach[i]) }; });
  }

  /* The next floor below `top`, or null. Platforms on the move are not floor. */
  function below(x, top, z, depth) {
    for (let i = 0; i < 6 && depth > 0; i++) {
      const hit = world.raycast([x, top, z], [0, -1, 0], depth, true); if (!hit) return null;
      if (!hit.box.motion) return { y: top - hit.t, normal: hit.normal, land: hit.id === 'land' };
      top -= hit.t + 0.02; depth -= hit.t + 0.02;
    }
    return null;
  }
  /* Does the body fit, standing here? Anything lower than a step is stepped on, and a gentle slope only lifts it. */
  function fits(x, y, z) {
    if (Math.abs(x) > world.scene.bounds || Math.abs(z) > world.scene.bounds || world.water - y > height * 0.55) return false;
    const low = y + step + r, high = Math.max(low, y + height - r);
    if (swept.some((m) => x + r > m.min[0] && x - r < m.max[0] && z + r > m.min[2] && z - r < m.max[2] && y + height > m.min[1] && y - 0.05 < m.max[1])) return false;
    return !world.overlaps(x, z, low, high, r).some((h) => !h.box?.body && !h.box?.motion && h.normal[1] < STEEP);
  }
  function column(i, k) {
    const key = i * 65536 + k; let nodes = columns.get(key); if (nodes) return nodes;
    columns.set(key, nodes = []);
    const x = i * CELL, z = k * CELL; if (Math.abs(x) > world.scene.bounds || Math.abs(z) > world.scene.bounds) return nodes;
    for (let top = roof, n = 0; n < 12; n++) {
      const hit = below(x, top, z, top + 20); if (!hit) break;
      if (hit.normal[1] >= STEEP && !nodes.some((o) => Math.abs(o.y - hit.y) < 0.05) && fits(x, hit.y, z)) nodes.push({ i, k, x, y: hit.y, z, at: [x, hit.y, z], links: null });
      if (hit.land) break; top = hit.y - 0.02;
    }
    return nodes;
  }
  /* Can the feet go straight from one height to another here, never rising or dropping more than a step at once? */
  function climbs(a, b, pieces) {
    let y = a[1];
    for (let n = 1; n <= pieces; n++) {
      const t = n / pieces, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, hit = below(x, y + step + 0.01, z, step * 2 + 0.02);
      if (!hit || hit.normal[1] < STEEP || !fits(x, hit.y, z)) return false;
      y = hit.y;
    }
    return Math.abs(y - b[1]) < 0.06;
  }
  function linksOf(node) {
    if (node.links) return node.links;
    node.links = [];
    for (const [di, dk] of WAYS) for (const to of column(node.i + di, node.k + dk)) {
      const rise = Math.abs(to.y - node.y), wide = di && dk ? CELL * Math.SQRT2 : CELL;
      if (rise <= wide + step && climbs(node.at, to.at, rise > step * 0.9 ? 4 : 2)) node.links.push({ to, cost: Math.hypot(wide, rise) });
    }
    return node.links;
  }
  /* The square to start or finish in: the nearest one with room, up to `far` metres away. */
  function nearest([x, y, z], far = 1.3) {
    const ci = Math.round(x / CELL), ck = Math.round(z / CELL), rings = Math.ceil(far / CELL); let best = null, score = Infinity;
    for (let ring = 0; ring <= rings; ring++) {
      if (best && score < (ring - 0.5) * CELL) break;
      for (let i = -ring; i <= ring; i++) for (let k = -ring; k <= ring; k++) {
        if (Math.max(Math.abs(i), Math.abs(k)) !== ring) continue;
        for (const n of column(ci + i, ck + k)) { const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 1.5; if (d < score && Math.abs(n.y - y) < 1.6) { best = n; score = d; } }
      }
    }
    return best;
  }
  /* A straight walk with room all the way and nothing to avoid? */
  const near = (avoid, a, b) => avoid.some((o) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((o.x - a[0]) * dx + (o.z - a[2]) * dz) / l)) : 0;
    return Math.hypot(a[0] + dx * t - o.x, a[2] + dz * t - o.z) < o.r + r && Math.abs((a[1] + b[1]) / 2 - o.y) < 2.5;
  });
  const straight = (a, b, avoid = []) => { fresh(); return !near(avoid, a, b) && climbs(a, b, Math.max(1, Math.ceil(flat(a, b) / 0.2))); };

  /* Everything the search does is counted, so callers can share out the work of a frame. */
  function plan(from, to, { avoid = [], limit = 12000 } = {}) {
    fresh();
    const trip = { done: false, reached: false, path: [], looked: 0, run }, born = version;
    const finish = (path, reached) => { trip.path = path; trip.reached = reached; trip.done = true; };
    if (flat(from, to) < 12 && straight(from, to, avoid)) { finish([[...to]], true); return trip; }
    const start = nearest(from), goal = nearest(to);
    if (!start) { finish([], false); return trip; }
    const aim = goal ? goal.at : to, best = new Map([[start, { g: 0, from: null, shut: false }]]), heap = [];
    const guess = (n) => { const dx = Math.abs(n.x - aim[0]), dz = Math.abs(n.z - aim[2]); return Math.hypot(Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz), 0) * 1.001 + Math.abs(n.y - aim[1]) * 0.2; };
    const push = (n, f) => { let i = heap.push({ n, f }) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up].f <= heap[i].f) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++; if (heap[k].f >= heap[i].f) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top.n; };
    let closest = start, gap = guess(start); push(start, gap);
    function run(work) {
      if (trip.done) return 0;
      if (born !== world.version) { finish([], false); trip.stale = true; return 0; }   // the level changed under the search: ask again
      let spent = 0;
      while (spent < work) {
        if (!heap.length || trip.looked >= limit) { end(closest, false); break; }
        const n = pop(), mine = best.get(n); if (mine.shut) continue;
        mine.shut = true; trip.looked++; spent += n.links ? 0.15 : 1;
        if (n === goal) { end(n, true); break; }
        const h = guess(n); if (h < gap) { gap = h; closest = n; }
        for (const { to: m, cost } of linksOf(n)) {
          const dear = avoid.length && avoid.some((o) => Math.hypot(m.x - o.x, m.z - o.z) < o.r + r && Math.abs(m.y - o.y) < 2.5), g = mine.g + cost * (dear ? DEAR : 1), old = best.get(m);
          if (!old || (g < old.g - 1e-9 && !old.shut)) { best.set(m, { g, from: n, shut: false }); push(m, g + guess(m)); }
        }
      }
      return spent;
    }
    function end(last, reached) {
      const cells = []; for (let n = last; n; n = best.get(n).from) cells.unshift(n.at);
      if (reached && climbs(last.at, to, Math.max(1, Math.ceil(flat(last.at, to) / 0.2)))) cells.push([...to]); else if (reached && flat(last.at, to) > 1) reached = false;
      // Keep the corners, then cut every corner that has a clear straight line past it.
      const turns = cells.filter((c, i) => { const a = cells[i - 1], b = cells[i + 1]; return !a || !b || Math.abs((c[0] - a[0]) * (b[2] - c[2]) - (c[2] - a[2]) * (b[0] - c[0])) > 1e-6 || Math.abs((c[1] - a[1]) - (b[1] - c[1])) > 0.02; });
      const path = []; let at = from;
      for (let i = 0; i < turns.length;) { let k = i; while (k + 1 < turns.length && k - i < 24 && straight(at, turns[k + 1], avoid)) k++; path.push(at = turns[k]); i = k + 1; }
      finish(path, reached);
    }
    return trip;
  }
  /* The whole search at once: for checking a level, not for a game in motion. */
  const find = (from, to, options) => { const trip = plan(from, to, options); while (!trip.done) trip.run(1000); return trip; };
  return { plan, find, straight, nearest: (p, far) => { fresh(); return nearest(p, far)?.at || null; }, get squares() { return columns.size; } };
}
