// The circuit as plain numbers: where the road goes, how it bends, and the quickest way round.
// Nothing here draws. Units are metres; a heading h points along (sin h, cos h), and "right" is a positive offset.

export const ROAD = 7;      // half the width of the tarmac
export const WALL = 15;     // the barrier, measured from the middle of the road
export const G = 9.8;

// x, z, height. The first four make the main straight, which is flat for the braking test.
const SHAPE = [
  [-240, 0, 0], [-90, 0, 0], [80, 0, 0], [235, 0, 0],
  [345, 45, 1], [365, 150, 5], [290, 225, 9], [185, 235, 11],
  [125, 305, 14], [140, 400, 17], [60, 465, 16], [-40, 420, 12],
  [-55, 310, 7], [-65, 200, 4], [-150, 145, 5], [-245, 195, 9],
  [-345, 235, 9], [-425, 160, 5], [-410, 55, 1], [-335, 8, 0],
];
const STEP = 4;

const wrap = (v, n) => ((v % n) + n) % n;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));   // an angle, brought back to -π…π

function curve(p0, p1, p2, p3, t) {
  return p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
    + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
}

export function createTrack(shape = SHAPE) {
  // Walk the smooth curve in tiny steps, then lay out points a fixed distance apart.
  const fine = [];
  for (let i = 0; i < shape.length; i++) {
    const at = (k) => shape[wrap(i + k, shape.length)];
    for (let j = 0; j < 60; j++) fine.push(curve(at(-1), at(0), at(1), at(2), j / 60));
  }
  // Rounding the points off a little spreads each bend out, so none of them snaps tight.
  for (let pass = 0; pass < 190; pass++) {
    const old = fine.map((p) => [...p]);
    fine.forEach((p, i) => { const a = old[wrap(i - 1, old.length)], b = old[wrap(i + 1, old.length)]; for (let k = 0; k < 3; k++) p[k] = (a[k] + 2 * old[i][k] + b[k]) / 4; });
  }
  const run = [0];
  for (let i = 0; i < fine.length; i++) { const a = fine[i], b = fine[wrap(i + 1, fine.length)]; run.push(run[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const length = run.at(-1), n = Math.round(length / STEP), gap = length / n;
  const pts = [];
  for (let i = 0, j = 0; i < n; i++) {
    while (run[j + 1] < i * gap) j++;
    const t = (i * gap - run[j]) / (run[j + 1] - run[j]), a = fine[j], b = fine[wrap(j + 1, fine.length)];
    pts.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t });
  }
  const near = (i) => pts[wrap(i, n)];
  pts.forEach((p, i) => { const a = near(i - 1), b = near(i + 1); p.h = Math.atan2(b.x - a.x, b.z - a.z); p.grade = (b.y - a.y) / (2 * gap); });
  pts.forEach((p, i) => { p.bend = turn(near(i + 1).h - near(i - 1).h) / (2 * gap); });   // + bends left, 1/radius

  const track = {
    pts, n, gap, length, start: 250,
    /** Position and direction s metres round, `off` metres right of the middle. */
    at(s, off = 0) {
      const f = wrap(s, length) / gap, i = Math.floor(f) % n, t = f - Math.floor(f), a = pts[i], b = near(i + 1);
      const h = a.h + turn(b.h - a.h) * t;
      return { x: a.x + (b.x - a.x) * t - Math.cos(h) * off, z: a.z + (b.z - a.z) * t + Math.sin(h) * off, y: a.y + (b.y - a.y) * t, h, grade: a.grade + (b.grade - a.grade) * t, bend: a.bend + (b.bend - a.bend) * t };
    },
    /** The nearest place on the road to a point. Give the last answer as a hint and it only looks close by. */
    find(x, z, hint = null) {
      let best = 0, d2 = Infinity;
      const mid = hint === null ? 0 : Math.round(hint / gap), reach = hint === null ? n / 2 : 12;
      for (let k = -Math.floor(reach); k <= reach; k++) { const p = near(mid + k), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < d2) { d2 = d; best = wrap(mid + k, n); } }
      const p = pts[best], dx = x - p.x, dz = z - p.z;
      const along = clamp(dx * Math.sin(p.h) + dz * Math.cos(p.h), -gap, gap);
      const q = track.at(best * gap + along);
      return { s: wrap(best * gap + along, length), off: -(x - q.x) * Math.cos(q.h) + (z - q.z) * Math.sin(q.h) };
    },
    /** How far from a to b going round by the short way: + means b is ahead. */
    ahead(a, b) { const d = wrap(b - a, length); return d > length / 2 ? d - length : d; },
  };
  track.line = racingLine(track);
  return track;
}

// The quick way round uses the whole road: wide, in to touch the inside, and wide again.
// Bend a springy strip along the road and let it straighten as far as the kerbs allow.
function racingLine(track) {
  const { pts, n } = track, off = new Float64Array(n), room = ROAD - 1.7;
  const px = (i) => { const j = wrap(i, n); return pts[j].x - Math.cos(pts[j].h) * off[j]; };
  const pz = (i) => { const j = wrap(i, n); return pts[j].z + Math.sin(pts[j].h) * off[j]; };
  for (const hop of [16, 8, 4, 2, 1]) for (let pass = 0; pass < 220; pass++) for (let i = 0; i < n; i++) {
    const p = pts[i], sx = (4 * (px(i - hop) + px(i + hop)) - px(i - 2 * hop) - px(i + 2 * hop)) / 6;
    const sz = (4 * (pz(i - hop) + pz(i + hop)) - pz(i - 2 * hop) - pz(i + 2 * hop)) / 6;
    off[i] = clamp(-(sx - p.x) * Math.cos(p.h) + (sz - p.z) * Math.sin(p.h), -room, room);
  }
  for (let pass = 0; pass < 12; pass++) { const old = Float64Array.from(off); for (let i = 0; i < n; i++) off[i] = (old[wrap(i - 1, n)] + 2 * old[i] + old[wrap(i + 1, n)]) / 4; }
  return off;
}

/** Tightness (1/radius) of the racing line at each point. */
export function lineBend(track) {
  const at = track.pts.map((p, i) => ({ x: p.x - Math.cos(p.h) * track.line[i], z: p.z + Math.sin(p.h) * track.line[i] }));
  return at.map((p, i) => {
    const a = at[wrap(i - 3, track.n)], b = at[wrap(i + 3, track.n)];
    const h1 = Math.atan2(p.x - a.x, p.z - a.z), h2 = Math.atan2(b.x - p.x, b.z - p.z);
    return Math.abs(turn(h2 - h1)) / ((Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(b.x - p.x, b.z - p.z)) / 2);
  });
}

/**
 * The fastest a car can be going at each point and still make every corner ahead.
 * Going round a bend needs v²/r of sideways grip, so v = √(grip · g · r); slowing for it takes (v² − u²) / 2a metres.
 */
export function speedPlan(track, grip, share = 1, top = 64) {
  const hold = grip * G * share, bend = lineBend(track);
  const v = bend.map((k) => Math.min(top, Math.sqrt(hold / Math.max(k, 1e-5))));
  for (let i = 2 * track.n; i > 0; i--) { const a = (i - 1) % track.n, b = i % track.n; v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * hold * 0.8 * track.gap)); }
  return v;
}
