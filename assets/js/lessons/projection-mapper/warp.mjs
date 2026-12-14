/* Stage Mapper: the geometry of projection mapping, with no DOM.
 *
 * A surface takes a rectangle (or triangle) of a source picture and lays it onto
 * the stage. Three layers decide where each point of the picture lands:
 *   1. corners: a homography (perspective) or a bilinear blend of the corners;
 *   2. the mesh: a lattice of nudges, stored as offsets from the corner warp so
 *      moving a corner later keeps the fine tuning;
 *   3. tessellation: a dense triangle grid the renderer draws.
 * Tests: tests/projection-mapper.test.mjs. */

export const MAX_SUBDIV = 16;
export const MAX_PRECISION = 8;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* Solve A·x = b (n×n) by Gaussian elimination with partial pivoting; null if singular. */
export function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (!f) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/* The 3×3 homography (row-major, H[8] = 1) taking four src points to four dst points. */
export function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
  }
  const h = solve(A, b);
  return h ? [...h, 1] : null;
}

export function applyH(H, x, y) {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}

export const UNIT_SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

/* Signed area (shoelace); positive is clockwise on a y-down screen. */
export function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

/* A quad can take a perspective warp only if it is convex and not folded over. */
export function isConvexQuad(c) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = c[i], [bx, by] = c[(i + 1) % 4], [cx, cy] = c[(i + 2) % 4];
    const z = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (Math.abs(z) < 1e-9) return false;
    const s = Math.sign(z);
    if (sign && s !== sign) return false;
    sign = s;
  }
  return true;
}

/* Where (u, v) in 0..1 lands before any mesh nudges. */
export function baseMapper(corners, perspective = true) {
  const H = perspective && isConvexQuad(corners) ? homography(UNIT_SQUARE, corners) : null;
  if (H) return (u, v) => applyH(H, u, v);
  const [a, b, c, d] = corners;
  return (u, v) => [
    (1 - u) * (1 - v) * a[0] + u * (1 - v) * b[0] + u * v * c[0] + (1 - u) * v * d[0],
    (1 - u) * (1 - v) * a[1] + u * (1 - v) * b[1] + u * v * c[1] + (1 - u) * v * d[1],
  ];
}

export function makeMesh(cols = 4, rows = 4) {
  cols = clamp(Math.round(cols), 1, MAX_SUBDIV);
  rows = clamp(Math.round(rows), 1, MAX_SUBDIV);
  return { cols, rows, off: new Array((cols + 1) * (rows + 1) * 2).fill(0) };
}

export function meshIsFlat(mesh) {
  return !mesh || mesh.off.every((v) => v === 0);
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/* The mesh nudge at (u, v): bilinear between lattice points, or a smooth
 * Catmull-Rom (bicubic) curve through them when `smooth` is on. */
export function offsetAt(mesh, u, v, smooth = false) {
  if (!mesh) return [0, 0];
  const { cols, rows, off } = mesh;
  const gx = clamp(u, 0, 1) * cols, gy = clamp(v, 0, 1) * rows;
  const ix = Math.min(cols - 1, Math.floor(gx)), iy = Math.min(rows - 1, Math.floor(gy));
  const fx = gx - ix, fy = gy - iy;
  const at = (i, j, k) => off[((clamp(j, 0, rows)) * (cols + 1) + clamp(i, 0, cols)) * 2 + k];
  const out = [0, 0];
  for (let k = 0; k < 2; k++) {
    if (!smooth) {
      const top = at(ix, iy, k) * (1 - fx) + at(ix + 1, iy, k) * fx;
      const bot = at(ix, iy + 1, k) * (1 - fx) + at(ix + 1, iy + 1, k) * fx;
      out[k] = top * (1 - fy) + bot * fy;
    } else {
      const r = [];
      for (let j = -1; j <= 2; j++) {
        r.push(catmull(at(ix - 1, iy + j, k), at(ix, iy + j, k), at(ix + 1, iy + j, k), at(ix + 2, iy + j, k), fx));
      }
      out[k] = catmull(r[0], r[1], r[2], r[3], fy);
    }
  }
  return out;
}

/* Same picture, new lattice size: sample the old nudges at the new points. */
export function resizeMesh(mesh, cols, rows, smooth = false) {
  const next = makeMesh(cols, rows);
  if (!mesh) return next;
  for (let j = 0; j <= next.rows; j++) {
    for (let i = 0; i <= next.cols; i++) {
      const [dx, dy] = offsetAt(mesh, i / next.cols, j / next.rows, smooth);
      const n = (j * (next.cols + 1) + i) * 2;
      next.off[n] = dx; next.off[n + 1] = dy;
    }
  }
  return next;
}

/* Every lattice point's position on the stage (for drawing handles), nudges included. */
export function meshPoints(surface) {
  const { mesh } = surface;
  const base = baseMapper(surface.corners, surface.perspective !== false);
  const pts = [];
  for (let j = 0; j <= mesh.rows; j++) {
    for (let i = 0; i <= mesh.cols; i++) {
      const [x, y] = base(i / mesh.cols, j / mesh.rows);
      const n = (j * (mesh.cols + 1) + i) * 2;
      pts.push([x + mesh.off[n], y + mesh.off[n + 1]]);
    }
  }
  return pts;
}

/* Move lattice point k to stage position (x, y). */
export function setMeshPoint(surface, k, x, y) {
  const { mesh } = surface;
  const i = k % (mesh.cols + 1), j = Math.floor(k / (mesh.cols + 1));
  const [bx, by] = baseMapper(surface.corners, surface.perspective !== false)(i / mesh.cols, j / mesh.rows);
  mesh.off[k * 2] = x - bx;
  mesh.off[k * 2 + 1] = y - by;
}

/* The point (u, v) of the surface lands here on stage. */
export function surfacePoint(surface, u, v) {
  const [x, y] = baseMapper(surface.corners, surface.perspective !== false)(u, v);
  if (surface.shape === 'triangle' || !surface.mesh || surface.meshOn === false) return [x, y];
  const [dx, dy] = offsetAt(surface.mesh, u, v, !!surface.smooth);
  return [x + dx, y + dy];
}

/* Input region → texture coordinates, with flips applied. */
function texCoord(input, u, v, flipH, flipV, aspect = 1) {
  return cropPoint(input, flipH ? 1 - u : u, flipV ? 1 - v : v, aspect);
}

/* Where (u, v) of the crop box lands in the source (both 0..1, y down). `input.rot` turns the
   *picture* clockwise by that many degrees about the crop's centre, so the window onto the
   source turns the other way. The turn is done in pixel proportions, not 0..1 units, so a
   wide source rotates rigidly instead of shearing: `aspect` is the source's width / height. */
export function cropPoint(input, u, v, aspect = 1) {
  const rot = input.rot || 0;
  if (!rot) return [input.x + u * input.w, input.y + v * input.h];
  const a = aspect > 0 ? aspect : 1, t = (-rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const dx = (u - 0.5) * input.w * a, dy = (v - 0.5) * input.h;
  return [input.x + input.w / 2 + (dx * c - dy * s) / a, input.y + input.h / 2 + dx * s + dy * c];
}

/* Grid density: enough triangles that per-triangle (affine) texturing hides
 * inside perspective, scaled up by the Precision setting. */
export function tessellationSteps(surface) {
  const sub = surface.mesh ? Math.max(surface.mesh.cols, surface.mesh.rows) : 4;
  const prec = clamp(surface.precision || 4, 1, MAX_PRECISION);
  return clamp(Math.max(24, sub * prec * 2), 2, 96);
}

/* Triangles for the renderer: positions in stage pixels, texture coords in the
 * source (0..1, y down), and local (u, v) for soft edges and the ellipse cut. */
export function tessellate(surface, aspect = 1) {
  const flipH = !!surface.flipH, flipV = !!surface.flipV;
  const input = surface.input || { x: 0, y: 0, w: 1, h: 1 };
  if (surface.shape === 'mask') return maskGeometry(surface.points, surface.feather || 0);
  if (surface.shape === 'triangle') {
    const [top, br, bl] = surface.corners;
    const local = [[0.5, 0], [1, 1], [0, 1]];
    const pos = new Float32Array([...top, ...br, ...bl]);
    const uv = new Float32Array(local.flatMap(([u, v]) => texCoord(input, u, v, flipH, flipV, aspect)));
    const loc = new Float32Array(local.flat());
    return { pos, uv, loc, idx: new Uint16Array([0, 1, 2]) };
  }
  const n = tessellationSteps(surface);
  const base = baseMapper(surface.corners, surface.perspective !== false);
  const smooth = !!surface.smooth;
  const flat = surface.meshOn === false || meshIsFlat(surface.mesh);
  const count = (n + 1) * (n + 1);
  const pos = new Float32Array(count * 2), uv = new Float32Array(count * 2), loc = new Float32Array(count * 2);
  let p = 0;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const u = i / n, v = j / n;
      let [x, y] = base(u, v);
      if (!flat) { const [dx, dy] = offsetAt(surface.mesh, u, v, smooth); x += dx; y += dy; }
      const [s, t] = texCoord(input, u, v, flipH, flipV, aspect);
      pos[p] = x; pos[p + 1] = y; uv[p] = s; uv[p + 1] = t; loc[p] = u; loc[p + 1] = v;
      p += 2;
    }
  }
  const idx = new Uint16Array(n * n * 6);
  let q = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      idx[q++] = a; idx[q++] = b; idx[q++] = d;
      idx[q++] = a; idx[q++] = d; idx[q++] = c;
    }
  }
  return { pos, uv, loc, idx };
}

/* The surface's outline on stage, for hit tests and drawing. */
export function outline(surface, steps = 12) {
  if (surface.shape === 'mask') return surface.points.map((p) => [...p]);
  if (surface.shape === 'triangle') return surface.corners.map((p) => [...p]);
  const out = [];
  const edge = (fn) => { for (let s = 0; s < steps; s++) out.push(surfacePoint(surface, ...fn(s / steps))); };
  if (surface.shape === 'circle') {
    for (let s = 0; s < steps * 4; s++) {
      const a = (s / (steps * 4)) * Math.PI * 2;
      out.push(surfacePoint(surface, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)));
    }
    return out;
  }
  edge((t) => [t, 0]); edge((t) => [1, t]); edge((t) => [1 - t, 1]); edge((t) => [0, 1 - t]);
  return out;
}

export function pointInPolygon(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* Ear clipping: a simple polygon (any winding) → triangle indices. */
export function earClip(pts) {
  const n = pts.length;
  if (n < 3) return [];
  const order = [...Array(n).keys()];
  if (polygonArea(pts) < 0) order.reverse();
  const out = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (order.length > 3 && guard++ < n * n) {
    let clipped = false;
    for (let k = 0; k < order.length; k++) {
      const ia = order[(k + order.length - 1) % order.length], ib = order[k], ic = order[(k + 1) % order.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (cross(a, b, c) <= 0) continue;
      let blocked = false;
      for (const o of order) {
        if (o === ia || o === ib || o === ic) continue;
        if (inTri(pts[o], a, b, c)) { blocked = true; break; }
      }
      if (blocked) continue;
      out.push(ia, ib, ic);
      order.splice(k, 1);
      clipped = true;
      break;
    }
    if (!clipped) break; // self-intersecting: draw what we have
  }
  if (order.length === 3) out.push(order[0], order[1], order[2]);
  return out;
}

/* ── Shows: the saved file ───────────────────────────────────────── */

export const SHAPES = ['quad', 'triangle', 'circle', 'mask'];
export const BLENDS = ['over', 'add', 'screen', 'multiply'];

const num = (v, lo, hi, d) => (Number.isFinite(+v) ? clamp(+v, lo, hi) : d);
const pt = (p, W, H) => [num(p?.[0], -W, W * 2, 0), num(p?.[1], -H, H * 2, 0)];
const str = (v, max, d = '') => (typeof v === 'string' ? v.slice(0, max) : d);

// Only content crosses between mapped surfaces. Never import a nested mesh or mask.
export const MAX_LAYERS = 16;
function cleanContent(s) {
  return {
    source: str(s?.source, 40, 'testcard'),
    visible: s?.visible !== false,
    opacity: num(s?.opacity, 0, 1, 1),
    blend: BLENDS.includes(s?.blend) ? s.blend : 'over',
    rgb: [0, 1, 2].map((k) => num(s?.rgb?.[k], 0, 2, 1)),
    flipH: !!s?.flipH, flipV: !!s?.flipV,
    input: { x: num(s?.input?.x, 0, 1, 0), y: num(s?.input?.y, 0, 1, 0), w: num(s?.input?.w, 0.01, 1, 1), h: num(s?.input?.h, 0.01, 1, 1), ...(num(s?.input?.rot, -360, 360, 0) ? { rot: num(s?.input?.rot, -360, 360, 0) } : {}) },
  };
}
export function cleanLayers(items) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, MAX_LAYERS).map(item => ({
    ...cleanContent(item),
    params: sanitizeParams({ layer: item?.params }).layer || {}
  }));
}

// A cue may change the mapping, never the surface identity or its lock.
function cleanStyle(raw) {
  const { input, blend, rgb, flipH, flipV } = cleanContent(raw);
  return { input, blend, rgb, flipH, flipV };
}

function cleanMap(s, shape, W, H) {
  const out = {};
  if (shape === 'mask') {
    const pts = Array.isArray(s?.points) ? s.points.slice(0, 64).map((p) => pt(p, W, H)) : [];
    out.points = pts.length >= 3 ? pts : [[W * 0.4, H * 0.4], [W * 0.6, H * 0.4], [W * 0.6, H * 0.6], [W * 0.4, H * 0.6]];
    out.feather = num(s?.feather, 0, 200, 0);
    return out;
  }
  const nCorners = shape === 'triangle' ? 3 : 4;
  const corners = Array.isArray(s?.corners) && s.corners.length === nCorners ? s.corners.map((p) => pt(p, W, H)) : null;
  out.corners = corners || (shape === 'triangle'
    ? [[W / 2, H * 0.25], [W * 0.7, H * 0.75], [W * 0.3, H * 0.75]]
    : [[W * 0.25, H * 0.25], [W * 0.75, H * 0.25], [W * 0.75, H * 0.75], [W * 0.25, H * 0.75]]);
  if (shape !== 'triangle') {
    out.perspective = s?.perspective !== false;
    out.smooth = !!s?.smooth;
    out.meshOn = s?.meshOn === true;
    out.precision = num(s?.precision, 1, MAX_PRECISION, 4);
    const m = makeMesh(num(s?.mesh?.cols, 1, MAX_SUBDIV, 4), num(s?.mesh?.rows, 1, MAX_SUBDIV, 4));
    if (Array.isArray(s?.mesh?.off) && s.mesh.off.length === m.off.length) m.off = s.mesh.off.map((v) => num(v, -W, W, 0));
    out.mesh = m;
    const f = s?.formula;
    if (f && typeof f === 'object' && str(f.expr, 80).trim()) {
      out.formula = { expr: str(f.expr, 80), axis: f.axis === 'y' ? 'y' : 'x', pin: ['start', 'end'].includes(f.pin) ? f.pin : 'all', amount: num(f.amount, -100, 100, 20) };
    }
  }
  return out;
}

/* A show file is untrusted: rebuild it field by field. */
export function sanitizeShow(raw) {
  if (!raw || typeof raw !== 'object' || raw.format !== 'stage-mapper') throw new Error('Not a Stage Mapper show file.');
  const W = num(raw.output?.w, 320, 7680, 1920), H = num(raw.output?.h, 240, 4320, 1080);
  const surfaces = (Array.isArray(raw.surfaces) ? raw.surfaces : []).slice(0, 64).map((s, i) => {
    const shape = SHAPES.includes(s?.shape) ? s.shape : 'quad';
    const out = {
      id: str(s?.id, 40) || `s${i + 1}`,
      name: str(s?.name, 60, `Surface ${i + 1}`),
      shape,
      ...(s?.geometryLocked === true ? { geometryLocked: true } : {}),
      ...(str(s?.group, 40).trim() ? { group: str(s?.group, 40).trim() } : {}),
      ...cleanContent(s),
      soft: ['l', 'r', 't', 'b'].reduce((o, k) => ((o[k] = num(s?.soft?.[k], 0, 0.5, 0)), o), {}),
      ...(shape !== 'mask' && s?.layers?.length && Array.isArray(s.layers) ? { layers: cleanLayers(s.layers) } : {}),
    };
    if (s?.sharedMap) out.sharedMap = cleanMap(s.sharedMap, shape, W, H);
    return Object.assign(out, cleanMap(s, shape, W, H));
  });
  const ids = new Map(surfaces.map(s => [s.id,s.shape]));
  const hasMasks = surfaces.some(s => s.shape === 'mask');
  const cues = (Array.isArray(raw.cues) ? raw.cues : []).slice(0, 200).map((c, i) => ({
    id: str(c?.id, 40) || `q${i + 1}`,
    number: str(c?.number, 12, String(i + 1)),
    name: str(c?.name, 80, `Cue ${i + 1}`),
    fade: num(c?.fade, 0, 60, 2),
    masks: ['on','off','keep'].includes(c?.masks) ? c.masks : i === 0 && !hasMasks ? 'off' : 'on',
    maskTiming: ['fade','after','delay'].includes(c?.maskTiming) ? c.maskTiming : 'instant',
    maskDelay: num(c?.maskDelay,0,300,0),
    ...(c?.canvas ? {canvas:{w:num(c.canvas.w,1,W,W),h:num(c.canvas.h,1,H,H)}} : {}),
    mapping: ['cut','morph','crossfade','black'].includes(c?.mapping) ? c.mapping : 'shared',
    hold: Number.isFinite(c?.hold) ? num(c.hold, 0, 3600, 0) : null,
    states: Object.fromEntries(Object.entries(c?.states && typeof c.states === 'object' ? c.states : {})
      .filter(([k]) => ids.has(k))
      .map(([k, v]) => [k, { source: str(v?.source, 40, 'black'), opacity: num(v?.opacity, 0, 1, 1), visible: v?.visible !== false,
        ...(v?.style ? {style:cleanStyle(v.style)} : {}),
        ...(v?.map && typeof v.map === 'object' ? {map:cleanMap(v.map,ids.get(k),W,H)} : {}),
        ...(Array.isArray(v?.layers) && v.layers.length ? { layers: cleanLayers(v.layers) } : {}) }])),
  }));
  return {
    format: 'stage-mapper', version: 1,
    title: str(raw.title, 80, 'Untitled show'),
    output: { w: Math.round(W), h: Math.round(H) },
    rig: {
      dual: raw.rig?.dual === true, overlap: num(raw.rig?.overlap, 0, 40, 10),
      gamma: num(raw.rig?.gamma, 1, 3, 2.2),
      x: num(raw.rig?.x, -100, 100, 0), y: num(raw.rig?.y, -100, 100, 0)
    },
    surfaces, cues, masksOn:raw.masksOn !== false,
    params: raw.params && typeof raw.params === 'object' ? sanitizeParams(raw.params) : {},
  };
}

function sanitizeParams(p) {
  const out = {};
  for (const [id, v] of Object.entries(p).slice(0, 64)) {
    if (!v || typeof v !== 'object') continue;
    const clean = {};
    for (const [k, x] of Object.entries(v).slice(0, 16)) {
      if (typeof x === 'number' && Number.isFinite(x)) clean[k] = x;
      else if (typeof x === 'string') clean[k] = x.slice(0, 200);
    }
    out[str(id, 40)] = clean;
  }
  return out;
}

/* Cue crossfade: 0 → 1 over `fade` seconds (a zero fade is a snap). */
export function fadeProgress(elapsed, fade) {
  if (!(fade > 0)) return 1;
  return clamp(elapsed / fade, 0, 1);
}

/* Traced outlines: drop points closer than `minGap` to their neighbour, then simplify
 * (Ramer–Douglas–Peucker), loosening the tolerance until at most `maxPoints` remain,
 * because a show file keeps at most 64 points per mask. */
export function simplifyPath(points, maxPoints = 64, minGap = 2) {
  let pts = [];
  for (const p of points) if (!pts.length || Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) >= minGap) pts.push([p[0], p[1]]);
  if (pts.length <= 3) return pts;
  const rdp = (list, eps) => {
    const keep = new Uint8Array(list.length); keep[0] = keep[list.length - 1] = 1;
    const stack = [[0, list.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let best = -1, bestD = eps;
      for (let i = a + 1; i < b; i++) {
        const [px, py] = list[i], [ax, ay] = list[a], [bx, by] = list[b];
        const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
        const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / l;
        if (d > bestD) { bestD = d; best = i; }
      }
      if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
    }
    return list.filter((_, i) => keep[i]);
  };
  let eps = 0.75, out = rdp(pts, eps);
  while (out.length > maxPoints) { eps *= 1.4; out = rdp(pts, eps); }
  return out.length >= 3 ? out : pts.slice(0, 3);
}

/* A mask's triangles. loc.x is the mask's strength at each vertex: 1 on the outline the
 * student placed. With a feather, a ring of quads runs `feather` output pixels outward from
 * the outline with strength 0 on its outer edge, so the black fades out instead of cutting off.
 * Each outer vertex sits along its corner's bisector (miter, capped at 2× so sharp spikes
 * don't shoot off); concave notches may overlap a little, which only darkens them slightly. */
export function maskGeometry(pts, feather = 0) {
  const n = pts.length;
  const inner = earClip(pts);
  if (!(feather > 0) || n < 3) {
    const loc = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) loc[i * 2] = 1;
    return { pos: new Float32Array(pts.flat()), uv: new Float32Array(n * 2), loc, idx: new Uint16Array(inner) };
  }
  const sign = polygonArea(pts) > 0 ? 1 : -1; // y-down screen space
  const outer = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const e1 = norm(p[0] - a[0], p[1] - a[1]), e2 = norm(b[0] - p[0], b[1] - p[1]);
    // Outward normals of the two edges meeting here.
    const n1 = [e1[1] * sign, -e1[0] * sign], n2 = [e2[1] * sign, -e2[0] * sign];
    let m = norm(n1[0] + n2[0], n1[1] + n2[1]);
    if (!m[0] && !m[1]) m = n1;
    const cos = Math.max(0.5, m[0] * n1[0] + m[1] * n1[1]);
    return [p[0] + m[0] * feather / cos, p[1] + m[1] * feather / cos];
  });
  const pos = new Float32Array([...pts.flat(), ...outer.flat()]);
  const loc = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) loc[i * 2] = 1;
  const idx = [...inner];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(i, j, n + j, i, n + j, n + i);
  }
  return { pos, uv: new Float32Array(n * 4), loc, idx: new Uint16Array(idx) };
}
function norm(x, y) { const l = Math.hypot(x, y); return l ? [x / l, y / l] : [0, 0]; }

/* ── Typed size and position ──────────────────────────────────────
   A surface's outline is its four/three corners, or a mask's points. These work on a bare
   list of [x, y] points in output pixels, so the inspector's X / Y / W / H boxes and the
   per-point table share one tested implementation. */
export function pointsBounds(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return pts.length ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 0, h: 0 };
}

/* The same points moved and scaled so their bounds become `to` (any of x, y, w, h may be left
   out to keep it). A flat axis (zero width or height) can be moved but not stretched. */
export function fitPointsToBounds(pts, to, limits = { minX: -Infinity, maxX: Infinity, minY: -Infinity, maxY: Infinity }) {
  const b = pointsBounds(pts);
  const w = Number.isFinite(to.w) ? Math.max(1, to.w) : b.w, h = Number.isFinite(to.h) ? Math.max(1, to.h) : b.h;
  const x = Number.isFinite(to.x) ? to.x : b.x, y = Number.isFinite(to.y) ? to.y : b.y;
  const kx = b.w > 1e-9 ? w / b.w : 1, ky = b.h > 1e-9 ? h / b.h : 1;
  return pts.map(([px, py]) => [
    clamp(x + (px - b.x) * kx, limits.minX, limits.maxX),
    clamp(y + (py - b.y) * ky, limits.minY, limits.maxY),
  ]);
}


/* ── Formula mesh ─────────────────────────────────────────────────
   Bend a surface along a curve the student types. `expr` is f(x), always written in x, with x running from −1 at the
   surface's left edge (axis 'x') or top edge (axis 'y') to +1 at the opposite one. f(x) = 1 is a
   lift of `amount` per cent of the surface's size the other way: up for axis 'x', right for
   axis 'y'. `pin` fades the bend out: 'start' bends the top (or left) edge and keeps the
   bottom (or right) where it was, 'end' the reverse, 'all' moves everything. The mesh needs
   enough lattice points to follow the curve, so it is raised to 16 along the bend (and at least
   2 across) before the offsets are written. `evaluate(expr, x)` is the site's graph parser. */
export const FORMULA_PRESETS = [
  { id: 'arch', label: 'Arch', expr: '1 - x^2', axis: 'x', pin: 'start', amount: 30 },
  { id: 'wave', label: 'Wave', expr: 'sin(3x)', axis: 'x', pin: 'all', amount: 12 },
  { id: 'bulge', label: 'Bulge', expr: 'cos(pi x / 2)', axis: 'x', pin: 'all', amount: 15 },
  { id: 'ramp', label: 'S-curve', expr: 'x^3', axis: 'x', pin: 'all', amount: 20 },
  { id: 'sag', label: 'Sag', expr: '-(1 - x^2)', axis: 'x', pin: 'end', amount: 25 },
  { id: 'column', label: 'Column swell', expr: '1 - x^2', axis: 'y', pin: 'start', amount: 15 },
];

export function formulaMesh(surface, spec, evaluate) {
  const expr = String(spec?.expr || '').trim();
  const axis = spec?.axis === 'y' ? 'y' : 'x', pin = ['start', 'end'].includes(spec?.pin) ? spec.pin : 'all';
  const amount = clamp(Number(spec?.amount) || 0, -100, 100) / 100;
  const c = surface.corners;
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  // The size the bend is a percentage of: the surface's extent across the direction it moves.
  const span = axis === 'x' ? (d(c[0], c[3]) + d(c[1], c[2])) / 2 : (d(c[0], c[1]) + d(c[3], c[2])) / 2;
  const cols = axis === 'x' ? Math.max(surface.mesh?.cols || 4, 16) : Math.max(surface.mesh?.cols || 4, 2);
  const rows = axis === 'y' ? Math.max(surface.mesh?.rows || 4, 16) : Math.max(surface.mesh?.rows || 4, 2);
  const mesh = makeMesh(cols, rows);
  let good = 0;
  for (let j = 0; j <= mesh.rows; j++) {
    for (let i = 0; i <= mesh.cols; i++) {
      const u = i / mesh.cols, v = j / mesh.rows;
      const t = axis === 'x' ? 2 * u - 1 : 2 * v - 1, across = axis === 'x' ? v : u;
      const y = evaluate(expr, t);
      if (!Number.isFinite(y)) continue;
      good++;
      const w = pin === 'start' ? 1 - across : pin === 'end' ? across : 1;
      const move = clamp(amount * span * y * w, -span * 2, span * 2);
      const n = (j * (mesh.cols + 1) + i) * 2;
      if (axis === 'x') mesh.off[n + 1] = -move; else mesh.off[n] = move;
    }
  }
  return { ok: good > 0, mesh, partial: good > 0 && good < (mesh.cols + 1) * (mesh.rows + 1) };
}
