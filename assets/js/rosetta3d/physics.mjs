/* rosetta3d/physics.mjs: loose objects that fall, roll, stack, float and hang from joints (pure: no DOM or Three.js).
 * controller.mjs makes one for any level that has loose objects, and steps it with the platforms.
 *
 * In a scene file:
 *   object.physics: { weight, bounce, grip }     kg, 0–1 (how much speed a bounce keeps), 0–2 (friction)
 *   joints: [{ id, type, a, b?, … }]             `a` is a loose object; `b` is any object, or missing for a fixed point in space
 *     hinge   { at, axis, limit?, motor? }       turns about `axis` through `at`; limit ± degrees; motor in degrees per second
 *     weld    { at }                             stuck together
 *     rope    { from, to, length }               never further apart than `length`; slack when closer
 *     spring  { from, to, length, strength }     pulls and pushes towards `length`; strength in newtons per metre
 *   Points are where things are when the level starts; `at` and `from` belong to a, `to` belongs to b.
 *
 * How it works (the "soft step" method of Box2D 3, in 3D): find touching pairs once per step, then cut the step into SUBSTEPS.
 * In each, forces change speeds, impulses fix the speeds at contacts and joints, bodies move, and a second pass takes out the
 * extra speed that pushing overlaps apart had added. Impulses are remembered from step to step, which is what keeps a stack still.
 * Groups of touching bodies that hardly move fall asleep until something disturbs them.
 */
import { heightAt, normalAt, touchLand } from './terrain.mjs';

const SUBSTEPS = 6, MARGIN = 0.02, BOUNCE_FROM = 0.8, WATER = 1000;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const volumeOf = ({ type, size }) => (type === 'ball' ? Math.PI / 6 * size[0] ** 3 : size[0] * size[1] * size[2]);

/* ── Rotation. A body's `axes` are its own X, Y and Z in the world; `q` is the same turn as a quaternion [x, y, z, w]. ── */
const mulQ = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const flipQ = (q) => [-q[0], -q[1], -q[2], q[3]];
export function quatOf([x, y, z]) {
  const t = x[0] + y[1] + z[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return q;
}
function pose(b) {   // axes and inverse inertia in the world, from q
  const [x, y, z, w] = b.q, [X, Y, Z] = b.axes, I = b.I, [i, j, k] = b.il;
  X[0] = 1 - 2 * (y * y + z * z); X[1] = 2 * (x * y + w * z); X[2] = 2 * (x * z - w * y);
  Y[0] = 2 * (x * y - w * z); Y[1] = 1 - 2 * (x * x + z * z); Y[2] = 2 * (y * z + w * x);
  Z[0] = 2 * (x * z + w * y); Z[1] = 2 * (y * z - w * x); Z[2] = 1 - 2 * (x * x + y * y);
  I[0] = i * X[0] * X[0] + j * Y[0] * Y[0] + k * Z[0] * Z[0]; I[1] = i * X[0] * X[1] + j * Y[0] * Y[1] + k * Z[0] * Z[1]; I[2] = i * X[0] * X[2] + j * Y[0] * Y[2] + k * Z[0] * Z[2];
  I[3] = i * X[1] * X[1] + j * Y[1] * Y[1] + k * Z[1] * Z[1]; I[4] = i * X[1] * X[2] + j * Y[1] * Y[2] + k * Z[1] * Z[2]; I[5] = i * X[2] * X[2] + j * Y[2] * Y[2] + k * Z[2] * Z[2];
}
const toWorld = (b, l) => [0, 1, 2].map((i) => b.axes[0][i] * l[0] + b.axes[1][i] * l[1] + b.axes[2][i] * l[2]);
const toLocal = (b, v) => b.axes.map((a) => dot(a, v));
const spinOf = (b, t) => { const I = b.I; return [I[0] * t[0] + I[1] * t[1] + I[2] * t[2], I[1] * t[0] + I[3] * t[1] + I[4] * t[2], I[2] * t[0] + I[4] * t[1] + I[5] * t[2]]; };
/* An impulse j at r from the centre. `k` is +1 or −1. */
function kick(b, j, r, k) {
  if (!b.im) return;
  const s = spinOf(b, cross(r, j));
  for (let i = 0; i < 3; i++) { b.v[i] += j[i] * b.im * k; b.w[i] += s[i] * k; }
}
function twist(b, axis, k) { if (!b.im) return; const s = spinOf(b, axis); for (let i = 0; i < 3; i++) b.w[i] += s[i] * k; }
const speedAt = (b, r) => { const s = cross(b.w, r); return [b.v[0] + s[0], b.v[1] + s[1], b.v[2] + s[2]]; };
/* How easily a point on the body is pushed along n (1 ÷ the mass you would feel). */
const ease = (b, r, n) => { if (!b.im) return 0; const c = cross(r, n); return b.im + dot(c, spinOf(b, c)); };

/* ── Touching: { n (from a to b), points: [{ p, s }] }, s is the gap (negative: overlap) ── */
const reachAlong = (b, n) => b.half[0] * Math.abs(dot(b.axes[0], n)) + b.half[1] * Math.abs(dot(b.axes[1], n)) + b.half[2] * Math.abs(dot(b.axes[2], n));
function keepFour(points) {
  if (points.length <= 4) return points;
  const far = (score) => points.reduce((best, p) => (score(p) > score(best) ? p : best)), gap = (a, b) => Math.hypot(...sub(a.p, b.p));
  const a = far((p) => -p.s), b = far((p) => gap(p, a)), ab = sub(b.p, a.p);
  const c = far((p) => Math.hypot(...cross(ab, sub(p.p, a.p)))), up = cross(ab, sub(c.p, a.p));
  const d = far((p) => (p === a || p === b || p === c ? -Infinity : Math.max(-dot(cross(ab, sub(p.p, a.p)), up), -dot(cross(sub(c.p, b.p), sub(p.p, b.p)), up), -dot(cross(sub(a.p, c.p), sub(p.p, c.p)), up))));
  return [...new Set([a, b, c, d])];
}
function boxBox(A, B, margin) {
  const d = sub(B.p, A.p); let best = -Infinity, face = null;
  for (const [ref, other, sign] of [[A, B, 1], [B, A, -1]]) for (let i = 0; i < 3; i++) {
    const n = ref.axes[i], t = dot(d, n) * sign, s = Math.abs(t) - ref.half[i] - reachAlong(other, n);
    if (s > margin) return null;
    if (s > best + (face && face.ref !== ref ? 0.002 : 1e-5)) { best = s; face = { ref, other, i, side: t < 0 ? -1 : 1 }; }
  }
  let edge = null, edgeBest = best + 0.004;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let n = cross(A.axes[i], B.axes[j]); const l = Math.hypot(...n);
    if (l < 1e-3) continue;
    const t = dot(d, n) / l; n = n.map((v) => v / l * (t < 0 ? -1 : 1));
    const s = Math.abs(t) - reachAlong(A, n) - reachAlong(B, n);
    if (s > margin) return null;
    if (s > edgeBest) { edgeBest = s; edge = { i, j, n }; }
  }
  if (edge) {
    const { i, j, n } = edge, pa = [...A.p], pb = [...B.p];
    for (let k = 0; k < 3; k++) {
      if (k !== i) { const m = A.half[k] * (dot(A.axes[k], n) > 0 ? 1 : -1); for (let x = 0; x < 3; x++) pa[x] += A.axes[k][x] * m; }
      if (k !== j) { const m = B.half[k] * (dot(B.axes[k], n) > 0 ? -1 : 1); for (let x = 0; x < 3; x++) pb[x] += B.axes[k][x] * m; }
    }
    const u = A.axes[i], v = B.axes[j], w = sub(pa, pb), uv = dot(u, v), q = 1 - uv * uv, uw = dot(u, w), vw = dot(v, w);
    const a = along(pa, u, (uv * vw - uw) / q), b = along(pb, v, (vw - uv * uw) / q);
    return { n, points: [{ p: a.map((x, k) => (x + b[k]) / 2), s: edgeBest }] };
  }
  const { ref, other, i, side } = face, n = ref.axes[i].map((v) => v * side);
  let k = 0, facing = 0;
  for (let j = 0; j < 3; j++) { const t = dot(other.axes[j], n); if (Math.abs(t) > Math.abs(facing)) { facing = t; k = j; } }
  const middle = along(other.p, other.axes[k], other.half[k] * (facing > 0 ? -1 : 1)), u = (k + 1) % 3, v = (k + 2) % 3;
  let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => along(along(middle, other.axes[u], a * other.half[u]), other.axes[v], b * other.half[v]));
  for (const j of [(i + 1) % 3, (i + 2) % 3]) for (const m of [1, -1]) {   // cut it to the reference face
    const out = [], over = poly.map((p) => dot(sub(p, ref.p), ref.axes[j]) * m - ref.half[j]);
    poly.forEach((p, a) => { const b = (a + 1) % poly.length; if (over[a] <= 0) out.push(p); if (over[a] * over[b] < 0) out.push(along(p, sub(poly[b], p), over[a] / (over[a] - over[b]))); });
    poly = out;
  }
  const points = poly.map((p) => { const s = dot(sub(p, ref.p), n) - ref.half[i]; return { p: along(p, n, -s / 2), s }; }).filter((p) => p.s <= margin);
  return points.length ? { n: ref === A ? n : n.map((x) => -x), points: keepFour(points) } : null;
}
function boxBall(A, B, margin) {
  const l = toLocal(A, sub(B.p, A.p)), c = l.map((v, i) => clamp(v, -A.half[i], A.half[i])), off = sub(l, c), d = Math.hypot(...off);
  if (d - B.r > margin) return null;
  let n, s;
  if (d > 1e-6) { n = off.map((v) => v / d); s = d - B.r; } else {   // the centre is inside: out through the nearest face
    let k = 0; for (let i = 1; i < 3; i++) if (A.half[i] - Math.abs(l[i]) < A.half[k] - Math.abs(l[k])) k = i;
    n = [0, 0, 0]; n[k] = l[k] < 0 ? -1 : 1; s = Math.abs(l[k]) - A.half[k] - B.r;
  }
  const w = toWorld(A, n);
  return { n: w, points: [{ p: along(B.p, w, -B.r - s / 2), s }] };
}
function touch(A, B, margin) {
  if (A.r && B.r) { const d = sub(B.p, A.p), l = Math.hypot(...d), s = l - A.r - B.r; if (s > margin) return null; const n = l > 1e-6 ? d.map((v) => v / l) : [0, 1, 0]; return { n, points: [{ p: along(A.p, n, A.r + s / 2), s }] }; }
  if (B.r) return boxBall(A, B, margin);
  if (A.r) { const m = boxBall(B, A, margin); return m && { n: m.n.map((v) => -v), points: m.points }; }
  return boxBox(A, B, margin);
}
/* Land is tested at the corners, edge middles and face middles of a box. One normal for the pair would not fit a valley, so each point keeps its own. */
const SPOTS = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) SPOTS.push([x, y, z]);
function touchGround(land, B, margin) {
  if (B.min[1] - margin > land.high) return [];
  if (B.r) { const h = touchLand(land, B.p[0], B.p[2], B.p[1], B.p[1], B.r + margin); if (!h) return []; const s = margin - h.depth; return [{ n: h.normal, p: along(B.p, h.normal, -B.r - s / 2), s }]; }
  const out = [];
  for (const spot of SPOTS) {
    const p = along(B.p, toWorld(B, spot.map((v, i) => v * B.half[i])), 1);
    if (Math.abs(p[0]) > land.half || Math.abs(p[2]) > land.half) continue;
    const n = normalAt(land, p[0], p[2]), s = (p[1] - heightAt(land, p[0], p[2])) * n[1];
    if (s <= margin && s > -2) out.push({ n, p: along(p, n, -s / 2), s });
  }
  return keepFour(out);
}

/* ── The world of loose things ─────────────────────────────────────── */
const soft = (hertz, damping, h) => { const o = 2 * Math.PI * hertz, a = 2 * damping + h * o, b = h * o * a, c = 1 / (1 + b); return { rate: o / a, mass: b * c, keep: c }; };
const RIGID = { rate: 0, mass: 1, keep: 0 };
const inverse = (m) => {
  const [a, b, c, d, e, f] = m, A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, t = 1 / (a * A + b * B + c * C || 1e-12);
  return [A * t, B * t, C * t, (a * f - c * c) * t, (b * c - a * e) * t, (a * d - b * b) * t];
};
const times = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[1] * v[0] + m[3] * v[1] + m[4] * v[2], m[2] * v[0] + m[4] * v[1] + m[5] * v[2]];

/* `boxes` are the collision boxes of controller.mjs; those made from loose objects are kept up to date in place. */
export function createPhysics(scene, boxes, { land = null } = {}) {
  const byId = new Map(), fixed = [], loose = [];
  for (const box of boxes) {
    const o = box.loose, { half } = box, r = box.ball || 0;
    const b = { id: box.id, box, half, r, p: [...box.pos], v: [0, 0, 0], w: [0, 0, 0], axes: box.axes, I: [0, 0, 0, 0, 0, 0], im: 0, min: box.min, max: box.max, grip: o ? o.grip : 0.6, bounce: o ? o.bounce : 0, awake: !!o, rest: 0 };
    if (o) {
      const m = o.weight, [x, y, z] = half.map((n) => 4 * n * n);
      Object.assign(b, { m, im: 1 / m, il: r ? [2.5 / m / r / r, 2.5 / m / r / r, 2.5 / m / r / r] : [12 / m / (y + z), 12 / m / (x + z), 12 / m / (x + y)], volume: volumeOf({ type: r ? 'ball' : 'box', size: half.map((n) => n * 2) }), q: quatOf(box.axes), home: [...box.pos] });
      b.homeQ = b.q; b.prevP = [...b.p]; b.prevQ = b.q; b.axes = box.axes = box.axes.map((a) => [...a]); box.spin = [0, 0, 0]; box.body = b; pose(b); loose.push(b);
    } else fixed.push(b);
    byId.set(b.id, b);
  }
  // Heavy scenery first tests by x, so a body only looks at what overlaps it.
  fixed.sort((a, b) => a.min[0] - b.min[0]);
  const widest = fixed.reduce((w, b) => Math.max(w, b.box.mobile ? 0 : b.max[0] - b.min[0]), 0), still = fixed.filter((b) => !b.box.mobile), movers = fixed.filter((b) => b.box.mobile);
  const WORLD = { id: null, p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], q: [0, 0, 0, 1], I: [0, 0, 0, 0, 0, 0], im: 0, half: [0, 0, 0], r: 0, grip: 0.8, bounce: 0 };

  const joints = (scene.joints || []).map((j) => {
    const a = byId.get(j.a), b = j.b ? byId.get(j.b) : WORLD;
    if (!a?.im || !b) return null;
    const from = j.from || j.at, to = j.to || j.at, axis = unit(j.axis || [0, 1, 0]), out = { ...j, a, b, la: toLocal(a, sub(from, a.p)), lb: toLocal(b, sub(to, b.p)), J: [0, 0, 0], T: [0, 0, 0], M: 0, L: 0 };
    b.q ||= quatOf(b.axes);
    out.xa = toLocal(a, axis); out.xb = toLocal(b, axis); out.rel = mulQ(flipQ(a.q), b.q);
    return out;
  }).filter(Boolean);
  const pair = (a, b) => (a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`), joined = new Set(joints.filter((j) => j.b !== WORLD).map((j) => pair(j.a, j.b)));

  let contacts = new Map(), held = null;
  const wake = (b) => { if (!b.im) return; b.rest = 0; if (b.awake) return; b.awake = true; for (const c of contacts.values()) if (c.a === b) wake(c.b); else if (c.b === b) wake(c.a); for (const j of joints) if (j.a === b) wake(j.b); else if (j.b === b) wake(j.a); };

  function detect(dt) {
    const next = new Map();
    for (const [k, c] of contacts) if (!c.b.awake && !c.a.im && !c.a.box?.mobile && !c.a.box?.off && !c.b.box.off) next.set(k, c);
    const test = (a, b) => {   // a: scenery or an earlier body; b: always loose
      if (a.box.off || b.box.off) return;
      if (!a.awake && !b.awake && !a.moving) { const old = contacts.get(pair(a, b)); if (old) next.set(pair(a, b), old); return; }
      const gap = MARGIN;
      for (let i = 0; i < 3; i++) if (a.min[i] - gap > b.max[i] || b.min[i] - gap > a.max[i]) return;
      const key = pair(a, b);
      if (joined.has(key)) return;
      if (a.im && a.id > b.id) [a, b] = [b, a];   // always the same way round, so last step's impulses still fit
      const m = touch(a, b, gap + Math.min(0.2, Math.hypot(...sub(b.v, a.v)) * dt));
      if (m) add(next, key, a, b, m.points.map((p) => ({ ...p, n: m.n })));
    };
    loose.sort((a, b) => a.min[0] - b.min[0]);
    for (let i = 0; i < loose.length; i++) {
      const b = loose[i];
      for (let j = i + 1; j < loose.length && loose[j].min[0] - MARGIN <= b.max[0]; j++) test(b, loose[j]);
      for (const m of movers) test(m, b);
      if (!b.awake || b.box.off) continue;
      let lo = 0, hi = still.length; const from = b.min[0] - widest - MARGIN;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (still[mid].min[0] < from) lo = mid + 1; else hi = mid; }
      for (; lo < still.length && still[lo].min[0] - MARGIN <= b.max[0]; lo++) test(still[lo], b);
      if (land) { const points = touchGround(land, b, MARGIN + Math.min(0.2, Math.hypot(...b.v) * dt)); if (points.length) add(next, `|land|${b.id}`, WORLD, b, points); }
    }
    contacts = next;
  }
  function add(next, key, a, b, points) {
    const old = contacts.get(key)?.points || [], grip = Math.sqrt(a.grip * b.grip), bounce = Math.max(a.bounce, b.bounce);
    next.set(key, { a, b, grip, bounce, points: points.map(({ p, s, n }) => {
      const ra = sub(p, a.p), rb = sub(p, b.p), la = toLocal(a, ra), lb = toLocal(b, rb), was = old.find((o) => Math.hypot(...sub(o.lb, lb)) < 0.05);
      const t1 = unit(Math.abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0])), t2 = cross(n, t1);
      return { s, n, t1, t2, ra, rb, la, lb, gap: s - dot(sub(rb, ra), n) - dot(sub(b.p, a.p), n), J: was?.J || 0, J1: was?.J1 || 0, J2: was?.J2 || 0, most: 0,
        m: 1 / (ease(a, ra, n) + ease(b, rb, n)), m1: 1 / (ease(a, ra, t1) + ease(b, rb, t1)), m2: 1 / (ease(a, ra, t2) + ease(b, rb, t2)), hit: dot(sub(speedAt(b, rb), speedAt(a, ra)), n) };
    }) });
  }

  /* Bodies that touch or are joined wake and sleep together. */
  function islands(dt) {
    const up = new Map(loose.map((b) => [b, b])), root = (b) => { while (up.get(b) !== b) { up.set(b, up.get(up.get(b))); b = up.get(b); } return b; };
    const tie = (a, b) => { if (a.im && b.im) up.set(root(a), root(b)); else { const [s, l] = a.im ? [b, a] : [a, b]; if (s.moving) l.rest = 0; } };
    for (const c of contacts.values()) tie(c.a, c.b); for (const j of joints) { tie(j.a, j.b); if (j.motor) j.a.rest = 0; }
    const calm = new Map();
    for (const b of loose) {
      if (b.awake) b.rest = Math.hypot(...b.v) < 0.06 && Math.hypot(...b.w) < 0.1 && held?.body !== b ? b.rest + dt : 0;
      const r = root(b); calm.set(r, Math.min(calm.get(r) ?? Infinity, b.rest));
    }
    for (const b of loose) { const sleep = calm.get(root(b)) > 0.6; if (sleep && b.awake) { b.v.fill(0); b.w.fill(0); } if (!sleep && !b.awake) b.rest = 0; b.awake = !sleep; }
  }

  // Differential drive. Each underside contact requests a belt velocity opposite
  // the desired motion. The ordinary friction impulse still limits traction.
  function driveSurface(body, local, normal, sign, relative) {
    const motor = body.motor;
    if (!motor || local[1] > -body.half[1] * .7 || sign * dot(body.axes[1], normal) < .55) return;
    const forward = motor.speed - motor.turn * local[0], sideways = motor.turn * local[2];
    for (let i=0; i<3; i++) relative[i] -= sign * (forward * body.axes[2][i] + sideways * body.axes[0][i]);
  }

  function solveContact(c, h, softness, push) {
    const { a, b } = c;
    for (const k of c.points) {
      const { n, t1, t2, ra, rb } = k;
      const s = k.gap + dot(sub(b.p, a.p), n) + dot(sub(toWorld(b, k.lb), toWorld(a, k.la)), n);
      const soften = push && s < 0 ? softness : RIGID, bias = s > 0 ? s / h : push ? Math.max(softness.rate * s, -3) : 0;
      let dv = sub(speedAt(b, rb), speedAt(a, ra));
      const J = Math.max(0, k.J - k.m * soften.mass * (dot(dv, n) + bias) - soften.keep * k.J), dj = J - k.J; k.J = J; if (J > k.most) k.most = J;
      if (dj) { const j = [n[0] * dj, n[1] * dj, n[2] * dj]; kick(a, j, ra, -1); kick(b, j, rb, 1); dv = sub(speedAt(b, rb), speedAt(a, ra)); }
      if (a.motor) driveSurface(a, k.la, n, -1, dv);
      if (b.motor) driveSurface(b, k.lb, n, 1, dv);
      let j1 = k.J1 - k.m1 * dot(dv, t1), j2 = k.J2 - k.m2 * dot(dv, t2); const most = c.grip * k.J, l = Math.hypot(j1, j2);
      if (l > most) { j1 *= most / l; j2 *= most / l; }
      const d1 = j1 - k.J1, d2 = j2 - k.J2; k.J1 = j1; k.J2 = j2;
      if (d1 || d2) { const j = [t1[0] * d1 + t2[0] * d2, t1[1] * d1 + t2[1] * d2, t1[2] * d1 + t2[2] * d2]; kick(a, j, ra, -1); kick(b, j, rb, 1); }
    }
  }

  /* One turning row of a joint: stop (or set) the turning about `axis`. Returns the new total. */
  function turnRow(a, b, axis, error, total, s, lo = -Infinity, hi = Infinity) {
    const m = 1 / (dot(axis, spinOf(a, axis)) * (a.im ? 1 : 0) + dot(axis, spinOf(b, axis)) * (b.im ? 1 : 0));
    const next = clamp(total - m * s.mass * (dot(sub(b.w, a.w), axis) + s.rate * error) - s.keep * total, lo, hi), d = next - total;
    twist(a, axis, -d); twist(b, axis, d); return next;
  }
  const angleOf = (j) => { const q = mulQ(flipQ(j.rel), mulQ(flipQ(j.a.q), j.b.q)), t = 2 * Math.atan2(dot(q, j.xb), q[3]); return Math.atan2(Math.sin(t), Math.cos(t)); };
  function solveJoint(j, h, s, first) {
    const { a, b } = j;
    if (first) {
      j.ra = toWorld(a, j.la); j.rb = toWorld(b, j.lb); j.c = sub(along(b.p, j.rb, 1), along(a.p, j.ra, 1));
      if (j.type === 'rope' || j.type === 'spring') { j.len = Math.hypot(...j.c); j.n = j.len > 1e-4 ? j.c.map((v) => v / j.len) : [0, 1, 0]; j.k = ease(a, j.ra, j.n) + ease(b, j.rb, j.n); }
      else {
        const K = [a, b].reduce((K, o, i) => { if (!o.im) return K; const [x, y, z] = i ? j.rb : j.ra, I = o.I, S = [[0, -z, y], [z, 0, -x], [-y, x, 0]], F = [[I[0], I[1], I[2]], [I[1], I[3], I[4]], [I[2], I[4], I[5]]];
          const at = (r, c) => { let t = 0; for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) t += S[r][p] * F[p][q] * S[c][q]; return t; };
          return [K[0] + o.im + at(0, 0), K[1] + at(0, 1), K[2] + at(0, 2), K[3] + o.im + at(1, 1), K[4] + at(1, 2), K[5] + o.im + at(2, 2)]; }, [0, 0, 0, 0, 0, 0]);
        j.K = inverse(K);
        if (j.type === 'hinge') { j.n = toWorld(a, j.xa); j.u = unit(Math.abs(j.n[1]) < 0.9 ? cross(j.n, [0, 1, 0]) : cross(j.n, [1, 0, 0])); j.t = cross(j.n, j.u); j.e = cross(j.n, toWorld(b, j.xb)); if (j.limit !== undefined) j.angle = angleOf(j); }
        else { const q = mulQ(b.q, flipQ(mulQ(a.q, j.rel))), k = q[3] < 0 ? -2 : 2; j.e = [q[0] * k, q[1] * k, q[2] * k]; }
      }
      // Start from last time's answer.
      if (j.type === 'rope' || j.type === 'spring') { const i = j.n.map((v) => v * j.M); kick(a, i, j.ra, -1); kick(b, i, j.rb, 1); }
      else {
        kick(a, j.J, j.ra, -1); kick(b, j.J, j.rb, 1);
        const rows = j.type === 'hinge' ? [j.u, j.t] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; rows.forEach((x, i) => { twist(a, x, -j.T[i]); twist(b, x, j.T[i]); });
        if (j.type === 'hinge') { twist(a, j.n, -j.M - j.L); twist(b, j.n, j.M + j.L); }
      }
    }
    const relative = () => sub(speedAt(b, j.rb), speedAt(a, j.ra));
    if (j.type === 'rope' || j.type === 'spring') {
      const v = dot(relative(), j.n), c = j.len - j.length; let next;
      if (j.type === 'spring') { const k = j.strength, d = 2 * 0.06 * Math.sqrt(k / j.k), g = 1 / (h * (d + h * k)); next = j.M - (v + c * h * k * g + g * j.M) / (j.k + g); }
      else { const bias = c < 0 ? c / h : s.rate * c, t = c < 0 ? RIGID : s; next = Math.min(0, j.M - t.mass / j.k * (v + bias) - t.keep * j.M); }
      const i = j.n.map((x) => x * (next - j.M)); j.M = next; kick(a, i, j.ra, -1); kick(b, i, j.rb, 1);
      return;
    }
    if (j.type === 'hinge') {
      if (j.motor) { const m = 1 / (dot(j.n, spinOf(a, j.n)) + dot(j.n, spinOf(b, j.n))), want = -j.motor * Math.PI / 180, next = clamp(j.M + m * (want - dot(sub(b.w, a.w), j.n)), -4000 * h, 4000 * h); twist(a, j.n, -(next - j.M)); twist(b, j.n, next - j.M); j.M = next; }
      if (j.limit !== undefined) { const top = j.limit * Math.PI / 180, over = Math.abs(j.angle) - top, side = Math.sign(j.angle) || 1, t = over < 0 ? RIGID : s;
        const m = 1 / (dot(j.n, spinOf(a, j.n)) + dot(j.n, spinOf(b, j.n))), v = dot(sub(b.w, a.w), j.n) * side, next = Math.min(0, j.L * side - m * t.mass * (v + (over < 0 ? over / h : s.rate * over)) - t.keep * j.L * side) * side; twist(a, j.n, -(next - j.L)); twist(b, j.n, next - j.L); j.L = next; }
      j.T[0] = turnRow(a, b, j.u, dot(j.e, j.u), j.T[0], s); j.T[1] = turnRow(a, b, j.t, dot(j.e, j.t), j.T[1], s);
    } else [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((x, i) => { j.T[i] = turnRow(a, b, x, j.e[i], j.T[i], s); });
    const v = relative(), d = times(j.K, v.map((x, i) => x + s.rate * j.c[i])).map((x, i) => -s.mass * x - s.keep * j.J[i]);
    j.J = along(j.J, d, 1); kick(a, d, j.ra, -1); kick(b, d, j.rb, 1);
  }

  /* Water pushes up on each eighth of a body by how deep it is, so things float level, and slows it. */
  function float(b, h, g) {
    const level = scene.water.level; if (b.min[1] > level) return;
    const tall = b.max[1] - b.min[1], part = b.volume / 8; let wet = 0;
    for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) {
      const r = b.r ? [x * b.r, y * b.r, z * b.r] : toWorld(b, [x * b.half[0], y * b.half[1], z * b.half[2]]), k = clamp((level - (b.p[1] + r[1])) / (tall / 2) + 0.5, 0, 1);
      if (!k) continue;
      wet += k / 8; kick(b, [0, WATER * part * k * g * h, 0], r, 1);
    }
    const slow = Math.exp(-h * wet * Math.max(1.2, 0.8 * WATER * b.volume * b.im)); for (let i = 0; i < 3; i++) { b.v[i] *= slow; b.w[i] *= slow; }
  }

  function step(dt, g = 9.81) {
    for (const m of movers) { m.moving = Math.hypot(...m.box.vel) > 1e-6; for (let i = 0; i < 3; i++) { m.p[i] = m.box.prev[i]; m.v[i] = m.box.vel[i]; } }
    for (const b of loose) { b.prevP = [...b.p]; b.prevQ = b.q; }
    for (const b of loose) if (b.box.loose.drive) {
      const spec = b.box.loose.drive, input = b.controls;
      b.controls = null;
      if (!input || b.box.off) { b.motor = null; continue; }
      const throttle = input.brake ? 0 : input.throttle;
      const target = spec.speed * throttle * (throttle < 0 ? .5 : 1);
      const current = dot(b.v, b.axes[2]);
      const change = dt * (input.brake ? 18 : throttle ? spec.acceleration : 2);
      b.motor = { speed: current + clamp(target-current, -change, change),
        turn: input.brake ? 0 : -input.steer * spec.steering * Math.PI / 180 };
      if (throttle || input.steer || input.brake) wake(b);
    }
    if (held) wake(held.body);
    detect(dt); islands(dt);
    const h = dt / SUBSTEPS, contactSoft = soft(Math.min(30, 0.25 / h), 10, h), jointSoft = soft(Math.min(60, 0.25 / h), 2, h);
    const live = [...contacts.values()].filter((c) => c.a.awake || c.b.awake), links = joints.filter((j) => (j.a.awake || (j.b.im && j.b.awake)) && !j.a.box.off && !j.b.box?.off), awake = loose.filter((b) => b.awake && !b.box.off);
    for (let n = 0; n < SUBSTEPS; n++) {
      for (const b of awake) {
        if (held?.body === b) steer(b, h); else b.v[1] -= g * h;
        if (scene.water) float(b, h, g);
        const spin = Math.hypot(...b.w), cap = spin > 40 ? 40 / spin : 1, drag = (1 - 0.12 * h) * cap; for (let i = 0; i < 3; i++) { b.v[i] *= 1 - 0.01 * h; b.w[i] *= drag; }
      }
      for (const c of live) for (const k of c.points) if (k.J || k.J1 || k.J2) { const j = [0, 1, 2].map((i) => k.n[i] * k.J + k.t1[i] * k.J1 + k.t2[i] * k.J2); kick(c.a, j, k.ra, -1); kick(c.b, j, k.rb, 1); }
      for (const j of links) solveJoint(j, h, jointSoft, true);
      for (const c of live) solveContact(c, h, contactSoft, true);
      for (const m of movers) for (let i = 0; i < 3; i++) m.p[i] += m.v[i] * h;
      for (const b of awake) {
        for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * h;
        const d = mulQ([b.w[0] * h / 2, b.w[1] * h / 2, b.w[2] * h / 2, 0], b.q), q = b.q.map((v, i) => v + d[i]), l = Math.hypot(...q); b.q = q.map((v) => v / l); pose(b);
      }
      for (const j of links) solveJoint(j, h, RIGID, false);
      for (const c of live) solveContact(c, h, contactSoft, false);
    }
    for (const c of live) {
      let rolls = 0;
      for (const k of c.points) {
        rolls += k.J;
        if (!c.bounce || k.hit > -BOUNCE_FROM || !k.most) continue;
        const v = dot(sub(speedAt(c.b, k.rb), speedAt(c.a, k.ra)), k.n), J = Math.max(0, k.J - k.m * (v + c.bounce * k.hit)), j = k.n.map((x) => x * (J - k.J)); k.J = J; kick(c.a, j, k.ra, -1); kick(c.b, j, k.rb, 1);
      }
      // A real ball squashes a little where it touches, which is why it rolls to a stop.
      for (const b of [c.a, c.b]) if (b.r && b.im && rolls) { const spin = Math.hypot(...b.w), slow = 0.012 * b.r * rolls * SUBSTEPS * b.il[0]; const k = spin ? Math.max(0, 1 - slow / spin) : 0; for (let i = 0; i < 3; i++) b.w[i] *= k; }
    }
    for (const b of awake) {
      if (!b.p.every(Number.isFinite) || b.p[1] < -20) { b.p = [...b.home]; b.q = b.homeQ; b.v.fill(0); b.w.fill(0); b.prevP = [...b.p]; b.prevQ = b.q; pose(b); if (held?.body === b) held = null; }
      if (b.box.loose.drive) {
        b.travel = (b.travel || 0) + dot(sub(b.p,b.prevP), b.axes[2]);
        b.heading = (b.heading || 0) + b.w[1]*dt;
      }
      place(b, dt);
    }
    for (const b of loose) if (!b.awake) { b.box.vel.fill(0); b.box.spin.fill(0); }
  }
  function place(b, dt) {
    const { box } = b;
    for (let i = 0; i < 3; i++) {
      const reach = b.r || b.half[0] * Math.abs(b.axes[0][i]) + b.half[1] * Math.abs(b.axes[1][i]) + b.half[2] * Math.abs(b.axes[2][i]);
      box.pos[i] = b.p[i]; box.min[i] = b.p[i] - reach; box.max[i] = b.p[i] + reach; box.vel[i] = (b.p[i] - b.prevP[i]) / dt; box.spin[i] = b.w[i];
    }
  }
  /* A carried body is drawn towards the hands, but still bumps into things. */
  function steer(b, h) {
    const want = sub(held.at, b.p).map((v, i) => clamp(v * 14, -9, 9) + (held.vel?.[i] || 0)), k = 1 - Math.exp(-30 * h);
    for (let i = 0; i < 3; i++) b.v[i] += (want[i] - b.v[i]) * k;
    const q = mulQ(held.q, flipQ(b.q)), s = q[3] < 0 ? -2 : 2; for (let i = 0; i < 3; i++) b.w[i] += (clamp(q[i] * s * 10, -8, 8) - b.w[i]) * k;
  }

  return {
    bodies: loose, joints, step, wake,
    get asleep() { return loose.every((b) => !b.awake); },
    /* An impulse (kg·m/s) at a point in the world. */
    push(b, impulse, at) { wake(b); kick(b, impulse, sub(at, b.p), 1); },
    ease: (b, at, n) => ease(b, sub(at, b.p), n),
    velocity: (b, at) => speedAt(b, sub(at, b.p)),
    /* Where a joint's two ends are now. */
    ends: (j) => [along(j.a.p, toWorld(j.a, j.la), 1), along(j.b.p, toWorld(j.b, j.lb), 1)],
    axis: (j) => toWorld(j.a, j.xa),
    /* Pairs that start inside each other, which would burst apart: [[id, id]]. For the level check. */
    tangled() { detect(0); return [...contacts.values()].filter((c) => c.points.some((p) => p.s < -0.04)).map((c) => [c.a.id, c.b.id]); },
    /* A game rule took an object out of the level, or put it back (loose ones where they started). What leaned on it wakes up. */
    toggled(box) {
      const b = byId.get(box.id); if (!b) return;
      for (const c of contacts.values()) if (c.a === b) wake(c.b); else if (c.b === b) wake(c.a);
      for (const j of joints) if (j.a === b) wake(j.b); else if (j.b === b) wake(j.a);
      if (box.off) { if (held?.body === b) held = null; return; }
      if (b.im) { b.q = b.homeQ; this.put(b, b.home); }
      for (const o of loose) if (o !== b && [0, 1, 2].every((i) => o.min[i] < box.max[i] + 0.1 && o.max[i] > box.min[i] - 0.1)) wake(o);
    },
    put(b, at) { b.p = [...at]; b.v.fill(0); b.w.fill(0); b.prevP = [...b.p]; b.prevQ = b.q; pose(b); place(b, 1); wake(b); },
    hold(b) { held = b ? { body: b, at: [...b.p], q: b.q, vel: null } : null; if (b) wake(b); },
    carry(at, yaw, vel) { if (held) { held.at = at; held.q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; held.vel = vel; } },
    get held() { return held?.body || null; },
  };
}
