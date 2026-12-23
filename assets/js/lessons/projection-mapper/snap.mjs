/* Snapping and groups for the Stage Mapper: pure, so both are tested without a browser.
 *
 * Snapping pulls a corner (or a whole dragged surface) onto the nearest corner of another
 * surface when it comes within `tol` output pixels, so two flats that share an edge can be
 * pinned exactly together. Failing that, it pulls onto the output's own edges (0 and W, 0 and
 * H) one axis at a time. Every function returns where things ended up and what they snapped
 * to, so the page can draw a ring or a guide line. */

const near = (a, b, tol) => Math.abs(a - b) <= tol;

/* Every corner / mask point of the surfaces that are NOT being moved. */
export function snapTargets(surfaces, skipIds = new Set()) {
  const out = [];
  for (const s of surfaces) {
    if (skipIds.has(s.id) || s.visible === false) continue;
    for (const p of s.shape === 'mask' ? s.points : s.corners) out.push([p[0], p[1]]);
  }
  return out;
}

/* Snap one point. Returns { x, y, hit: [x, y] | null, lineX: number | null, lineY: number | null }. */
export function snapPoint([x, y], targets, W, H, tol) {
  let best = null, bd = tol;
  for (const t of targets) {
    const d = Math.hypot(t[0] - x, t[1] - y);
    if (d <= bd) { best = t; bd = d; }
  }
  if (best) return { x: best[0], y: best[1], hit: best, lineX: null, lineY: null };
  let sx = x, sy = y, lineX = null, lineY = null;
  for (const e of [0, W]) if (near(x, e, tol)) { sx = e; lineX = e; break; }
  for (const e of [0, H]) if (near(y, e, tol)) { sy = e; lineY = e; break; }
  return { x: sx, y: sy, hit: null, lineX, lineY };
}

/* Snap a rigid move: `own` are the dragged points at the start, `d` the raw [dx, dy]. The
   whole group shifts by whatever brings its closest point onto a target (or edge). */
export function snapMove(own, d, targets, W, H, tol) {
  let dx = d[0], dy = d[1], best = null, bd = tol;
  for (const p of own) {
    const x = p[0] + d[0], y = p[1] + d[1];
    for (const t of targets) {
      const dist = Math.hypot(t[0] - x, t[1] - y);
      if (dist <= bd) { bd = dist; best = { dx: t[0] - p[0], dy: t[1] - p[1], hit: t }; }
    }
  }
  if (best) return { dx: best.dx, dy: best.dy, hit: best.hit, lineX: null, lineY: null };
  let lineX = null, lineY = null, ex = tol + 1, ey = tol + 1;
  for (const p of own) {
    for (const e of [0, W]) { const err = e - (p[0] + d[0]); if (Math.abs(err) <= tol && Math.abs(err) < Math.abs(ex)) { ex = err; lineX = e; } }
    for (const e of [0, H]) { const err = e - (p[1] + d[1]); if (Math.abs(err) <= tol && Math.abs(err) < Math.abs(ey)) { ey = err; lineY = e; } }
  }
  if (lineX !== null) dx = d[0] + ex;
  if (lineY !== null) dy = d[1] + ey;
  return { dx, dy, hit: null, lineX, lineY };
}

/* ── Groups: surfaces that share a (non-empty) name move together ── */
export const groupName = (s) => String(s?.group || '').trim();

export function groupMembers(surfaces, s) {
  const g = groupName(s);
  return g ? surfaces.filter((o) => groupName(o) === g) : [s];
}

export function groupNames(surfaces) {
  return [...new Set(surfaces.map(groupName).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
