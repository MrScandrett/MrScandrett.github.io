import test from 'node:test';
import assert from 'node:assert/strict';
import {
  homography, applyH, UNIT_SQUARE, baseMapper, isConvexQuad, makeMesh, offsetAt, resizeMesh,
  meshPoints, setMeshPoint, surfacePoint, tessellate, earClip, polygonArea, pointInPolygon,
  sanitizeShow, fadeProgress, outline, simplifyPath, maskGeometry,
} from '../assets/js/lessons/projection-mapper/warp.mjs';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);
const quad = (corners, extra = {}) => ({ shape: 'quad', corners, perspective: true, mesh: makeMesh(4, 4), precision: 4, input: { x: 0, y: 0, w: 1, h: 1 }, ...extra });
const KEYSTONE = [[300, 100], [1500, 180], [1400, 900], [350, 1000]];

test('homography sends the four corners exactly where they were pinned', () => {
  const H = homography(UNIT_SQUARE, KEYSTONE);
  UNIT_SQUARE.forEach(([u, v], i) => {
    const [x, y] = applyH(H, u, v);
    near(x, KEYSTONE[i][0], 1e-6); near(y, KEYSTONE[i][1], 1e-6);
  });
});

test('a perspective warp keeps straight lines straight; bilinear bends the diagonal', () => {
  const persp = baseMapper(KEYSTONE, true), bil = baseMapper(KEYSTONE, false);
  const straightness = (map) => {
    const [x0, y0] = map(0, 0), [x1, y1] = map(1, 1), [xm, ym] = map(0.5, 0.5);
    return Math.abs((x1 - x0) * (ym - y0) - (y1 - y0) * (xm - x0)) / Math.hypot(x1 - x0, y1 - y0);
  };
  assert.ok(straightness(persp) < 1e-6);
  assert.ok(straightness(bil) > 1);
});

test('folded quads fall back to bilinear instead of exploding', () => {
  const bow = [[0, 0], [100, 100], [100, 0], [0, 100]];
  assert.equal(isConvexQuad(bow), false);
  const [x, y] = baseMapper(bow, true)(0.5, 0.5);
  assert.ok(Number.isFinite(x) && Number.isFinite(y));
});

test('mesh nudges follow their lattice point and fade out between points', () => {
  const s = quad([[0, 0], [400, 0], [400, 400], [0, 400]]);
  const k = 2 * 5 + 2; // centre point of a 4×4 lattice
  setMeshPoint(s, k, 230, 180);
  const pts = meshPoints(s);
  near(pts[k][0], 230); near(pts[k][1], 180);
  const [cx, cy] = surfacePoint(s, 0.5, 0.5);
  near(cx, 230); near(cy, 180);
  near(surfacePoint(s, 0, 0)[0], 0);
  for (const smooth of [false, true]) {
    const [dx] = offsetAt(s.mesh, 0.375, 0.5, smooth);
    assert.ok(dx > 0 && dx < 30, `${smooth ? 'smooth' : 'bilinear'} falls off: ${dx}`);
  }
});

test('mesh offsets ride along when a corner moves', () => {
  const s = quad([[0, 0], [400, 0], [400, 400], [0, 400]]);
  setMeshPoint(s, 12, 210, 200);
  s.corners[1] = [500, 0];
  const [x] = meshPoints(s)[12];
  assert.ok(x > 210, 'nudged point moved with the stretch');
});

test('resizing the lattice keeps the warped shape', () => {
  const m = makeMesh(2, 2);
  m.off[(1 * 3 + 1) * 2] = 40; // centre point pushed right
  const r = resizeMesh(m, 4, 4);
  assert.equal(r.off.length, 5 * 5 * 2);
  near(r.off[(2 * 5 + 2) * 2], 40);
});

test('tessellation covers the input rectangle and lands on the corners', () => {
  const s = quad(KEYSTONE, { input: { x: 0.25, y: 0.1, w: 0.5, h: 0.8 }, flipH: true });
  const { pos, uv, loc, idx } = tessellate(s);
  const n = Math.sqrt(pos.length / 2) - 1;
  assert.equal(idx.length, n * n * 6);
  near(pos[0], 300, 1e-3); near(pos[1], 100, 1e-3);
  const last = pos.length - 2;
  near(pos[last], 1400, 1e-3); near(pos[last + 1], 900, 1e-3);
  near(uv[0], 0.75); near(uv[1], 0.1); // flipped horizontally
  near(loc[0], 0); near(loc[last], 1);
  assert.ok(Math.max(...idx) < pos.length / 2);
});

test('triangles map the input triangle with three vertices', () => {
  const t = tessellate({ shape: 'triangle', corners: [[50, 0], [100, 100], [0, 100]], input: { x: 0, y: 0, w: 1, h: 1 } });
  assert.deepEqual([...t.idx], [0, 1, 2]);
  assert.deepEqual([...t.uv], [0.5, 0, 1, 1, 0, 1]);
});

test('ear clipping fills concave masks with the right area, any winding', () => {
  const L = [[0, 0], [200, 0], [200, 100], [100, 100], [100, 200], [0, 200]];
  for (const poly of [L, [...L].reverse()]) {
    const idx = earClip(poly);
    assert.equal(idx.length, (poly.length - 2) * 3);
    let area = 0;
    for (let i = 0; i < idx.length; i += 3) area += Math.abs(polygonArea([poly[idx[i]], poly[idx[i + 1]], poly[idx[i + 2]]]));
    near(area, 30000);
  }
});

test('outline and point-in-polygon agree for a circle surface', () => {
  const s = quad([[0, 0], [200, 0], [200, 200], [0, 200]], { shape: 'circle' });
  const ring = outline(s);
  assert.ok(pointInPolygon(ring, 100, 100));
  assert.ok(!pointInPolygon(ring, 5, 5), 'the corner of the square is outside the circle');
});

test('show files are rebuilt field by field', () => {
  assert.throws(() => sanitizeShow({ surfaces: [] }));
  const show = sanitizeShow({
    format: 'stage-mapper', output: { w: 1280, h: 720 },
    surfaces: [
      { id: 'a', shape: 'quad', opacity: 7, blend: '<script>', corners: [[0, 0], [1, 0], [1, 1]], mesh: { cols: 99, rows: 2, off: [1] } },
      { id: 'm', shape: 'mask', points: [[0, 0], [10, 0], [10, 10]] },
      { id: 't', shape: 'triangle', corners: [[0, 0], [5, 9], [0, 9]] },
    ],
    cues: [{ name: 'Storm', fade: 900, states: { a: { source: 'rain', opacity: 0.5 }, ghost: { source: 'x' } } }],
  });
  const [a, m, t] = show.surfaces;
  assert.equal(a.opacity, 1);
  assert.equal(a.blend, 'over');
  assert.equal(a.corners.length, 4, 'bad corners replaced');
  assert.equal(a.mesh.cols, 16);
  assert.equal(a.mesh.off.length, 17 * 3 * 2);
  assert.equal(m.points.length, 3);
  assert.equal(t.corners.length, 3);
  assert.equal(show.cues[0].fade, 60);
  assert.deepEqual(Object.keys(show.cues[0].states), ['a']);
});

test('cue fades run linearly and a zero fade snaps', () => {
  assert.equal(fadeProgress(1, 0), 1);
  assert.equal(fadeProgress(1, 4), 0.25);
  assert.equal(fadeProgress(9, 4), 1);
});

test('holiday presets and lettering: every cue names a real look, and every setting is valid', async () => {
  const { KINDS } = await import('../assets/js/lessons/projection-mapper/sources.mjs');
  const { PRESET_SHOWS } = await import('../assets/js/lessons/projection-mapper/presets.mjs');
  const { titleLines, FONTS } = await import('../assets/js/lessons/projection-mapper/lettering.mjs');
  for (const [id, p] of Object.entries(PRESET_SHOWS)) {
    const raw = p.make(), show = sanitizeShow(raw);
    assert.equal(show.cues.length, raw.cues.length, id);
    for (const c of show.cues) for (const st of Object.values(c.states)) assert.ok(KINDS[st.source], `${id} cue ${c.number}: ${st.source}`);
    for (const [src, params] of Object.entries(show.params)) {
      assert.ok(KINDS[src], `${id} params for ${src}`);
      for (const k of Object.keys(params)) assert.ok(KINDS[src].params.some((q) => q.key === k), `${src}.${k}`);
    }
  }
  for (const [kind, def] of Object.entries(KINDS)) {
    const params = def.params || [];
    assert.ok(params.length <= 16, `${kind}: show files keep at most 16 settings per look`);
    for (const q of params) {
      if (q.type === 'select') assert.ok(q.options.some(([v]) => v === q.def), `${kind}.${q.key} default is an option`);
      if (q.type === 'range') assert.ok(q.def >= q.min && q.def <= q.max, `${kind}.${q.key} default in range`);
      if (q.type === 'toggle') assert.ok(q.def === 0 || q.def === 1, `${kind}.${q.key} toggles are stored as 0/1 so show files keep them`);
    }
  }
  for (const f of Object.values(FONTS)) if (f.file) {
    const { existsSync } = await import('node:fs');
    assert.ok(existsSync(new URL(`../assets/fonts/${f.file}`, import.meta.url)), f.file);
  }
  assert.deepEqual(titleLines('Before| Christmas |'), ['Before', 'Christmas']);
});

test('a traced outline is simplified to at most 64 points and keeps its shape', () => {
  // A freehand circle of 500 points, plus duplicates from a hand that paused.
  const pts = [];
  for (let i = 0; i < 500; i++) { const a = (i / 500) * Math.PI * 2; pts.push([500 + 200 * Math.cos(a), 400 + 150 * Math.sin(a)]); if (i % 50 === 0) pts.push(pts[pts.length - 1]); }
  const out = simplifyPath(pts, 64, 2);
  assert.ok(out.length <= 64 && out.length >= 12, `${out.length} points`);
  const area = Math.abs(polygonArea(out)), full = Math.PI * 200 * 150;
  assert.ok(area > full * 0.95 && area < full * 1.01, `area ${area} vs ${full}`);
  assert.ok(earClip(out).length / 3 === out.length - 2, 'the mask still triangulates');
  assert.deepEqual(simplifyPath([[0, 0], [10, 0], [10, 10]]), [[0, 0], [10, 0], [10, 10]]);
});

test('a feathered mask fades outward from its outline, whichever way it was traced', () => {
  const sq = [[100, 100], [300, 100], [300, 300], [100, 300]];
  const ell = [[100, 100], [400, 100], [400, 200], [200, 200], [200, 400], [100, 400]]; // concave L
  for (const pts of [sq, [...sq].reverse(), ell, [...ell].reverse()]) {
    const hard = maskGeometry(pts, 0);
    assert.equal(hard.pos.length, pts.length * 2);
    assert.ok([...hard.loc].filter((_, i) => i % 2 === 0).every((v) => v === 1), 'no feather: full strength everywhere');
    const g = maskGeometry(pts, 20), n = pts.length;
    assert.equal(g.pos.length, n * 4);
    const outer = [];
    for (let i = 0; i < n; i++) {
      assert.equal(g.loc[i * 2], 1, 'outline vertices are full strength');
      assert.equal(g.loc[(n + i) * 2], 0, 'outer ring fades to nothing');
      outer.push([g.pos[(n + i) * 2], g.pos[(n + i) * 2 + 1]]);
    }
    const a0 = Math.abs(polygonArea(pts)), a1 = Math.abs(polygonArea(outer));
    assert.ok(a1 > a0, `ring grows outward (${a1} > ${a0})`);
    for (const p of outer) assert.ok(!pointInPolygon(pts, p[0], p[1]), 'outer vertex lies outside the outline');
    assert.equal(g.idx.length, (n - 2) * 3 + n * 6);
  }
  // A 90° corner pushed out by 20 px along its bisector lands 20 px out on both axes.
  const g = maskGeometry(sq, 20);
  near(g.pos[8], 80, 1e-6); near(g.pos[9], 80, 1e-6);
});

test('a logo loses only the background that touches its edges', async () => {
  const { knockOutBackground } = await import('../assets/js/lessons/projection-mapper/logo-knockout.mjs');
  // 40×40 white picture: a blue ring (radius 10–16) with a white middle, like a seal with an open book.
  const w = 40, h = 40, data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = Math.hypot(x - 20, y - 20), i = (y * w + x) * 4;
    if (r >= 10 && r <= 16) { data[i] = 20; data[i + 1] = 60; data[i + 2] = 160; }
  }
  const out = knockOutBackground({ data, width: w, height: h });
  assert.ok(out.width <= 34 && out.width >= 30, `cropped to the ring (${out.width})`);
  const a = (x, y) => out.data[(y * out.width + x) * 4 + 3];
  const c = Math.floor(out.width / 2);
  assert.equal(a(0, 0), 0, 'outside corner is clear');
  assert.equal(a(c, c), 255, 'white inside the ring stays');
  assert.equal(a(c, c - 13), 255, 'the ring itself stays');
  assert.equal(knockOutBackground({ data: new Uint8ClampedArray(16 * 4).fill(255), width: 4, height: 4 }), null, 'all background: nothing left');
});

test('Newsies front page: every edition, face and picture is real', async () => {
  const { existsSync } = await import('node:fs');
  const { EDITIONS, MASTHEADS, LIGHTS, PAPER_CREDITS, newsiesPaperLook } = await import('../assets/js/lessons/projection-mapper/newsies-paper.mjs');
  const faces = ['pulitzer', 'hearst', 'roosevelt', 'dewey'];
  for (const [id, ed] of Object.entries(EDITIONS)) {
    assert.ok(ed.head && ed.deck && ed.lead, id);
    assert.match(ed.date, /^[A-Z]+DAY, [A-Z]+ \d{1,2}, 1899$/, `${id} date`);
    assert.equal(ed.faces.length, 2, id);
    for (const f of ed.faces) assert.ok(faces.includes(f), `${id}: ${f}`);
  }
  for (const name of ['liberty', 'newsboys', ...faces]) {
    assert.ok(existsSync(new URL(`../assets/images/projection-scenes/newsies/${name}.webp`, import.meta.url)), name);
  }
  assert.equal(PAPER_CREDITS.length, 6);
  for (const c of PAPER_CREDITS) assert.match(c.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  const opts = (key) => newsiesPaperLook.params.find((q) => q.key === key).options.map(([v]) => v);
  assert.deepEqual(opts('edition'), Object.keys(EDITIONS));
  assert.deepEqual(opts('paper'), Object.keys(MASTHEADS));
  assert.deepEqual(opts('light'), Object.keys(LIGHTS));
});

import { MapRenderer } from '../assets/js/lessons/projection-mapper/renderer.mjs';

function mockOutput() {
  const calls = [];
  const gl = new Proxy({}, {
    get: (_, key) => /^[A-Z]/.test(key) ? key : (...args) => calls.push([key, ...args]),
  });
  const renderer = Object.assign(Object.create(MapRenderer.prototype), {
    gl, canvas: { width: 1280, height: 720 }, textures: new Map(), uploadedVideos: new Set(),
    surf: { loc: {} }, present: { loc: {} }, ensureFbo() {}, geometry: () => ({ count: 6 }),
    makeTexture: () => ({}), fboTex: {},
  });
  return { renderer, calls };
}

test('clean blackout clears the output to opaque black without drawing or uploading', () => {
  const { renderer, calls } = mockOutput();
  renderer.render({ blackout: true, items: [{}] });
  assert.deepEqual(calls, [
    ['bindFramebuffer', 'FRAMEBUFFER', null], ['clearColor', 0, 0, 0, 1], ['clear', 'COLOR_BUFFER_BIT'],
  ]);
});

test('a video shared by three surfaces uploads once per output frame', () => {
  const { renderer, calls } = mockOutput();
  const item = { live: true, el: {}, srcRev: 1, opacity: 1, rgb: [1, 1, 1] };
  for (let i = 0; i < 2; i++) renderer.render({ items: [item, item, item] });
  assert.equal(calls.filter(([op]) => op === 'texImage2D').length, 2);
  assert.equal(calls.filter(([op]) => op === 'drawElements').length, 6);
});

test('refreshing the practice backdrop preserves the projection texture on unit zero', () => {
  const { renderer, calls } = mockOutput();
  renderer.render({ items: [], back: { el: {}, rev: 1 } });
  let unit, projection;
  for (const [op, arg, value] of calls) {
    if (op === 'activeTexture') unit = arg;
    if (op === 'bindTexture' && unit === 'TEXTURE0') projection = value;
  }
  assert.equal(projection, renderer.fboTex);
});

/* ── Autosave: rolling history, pictures, and honest failure ── */
async function fakeStorage(limit = Infinity) {
  const m = new Map();
  const size = () => [...m.values()].reduce((n, v) => n + v.length, 0);
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) { const old = m.get(k)?.length || 0; if (size() - old + v.length > limit) throw new Error('QuotaExceededError'); m.set(k, v); },
    removeItem: (k) => m.delete(k),
  };
}
const AS = () => import('../assets/js/lessons/projection-mapper/autosave.mjs');

test('autosave keeps a rolling, throttled history and reads the latest back', async () => {
  const { createAutosave } = await AS();
  const st = await fakeStorage();
  let t = 0;
  const a = createAutosave({ storage: st, key: 'k', keep: 3, minGapMs: 1000, now: () => t });
  for (let i = 0; i < 6; i++) { t += 2000; assert.equal(a.write({ show: { title: `v${i}` }, liveCue: i }).ok, true); }
  t += 10; a.write({ show: { title: 'too soon' }, liveCue: 9 });      // inside the gap: current slot only
  assert.equal(a.read().show.title, 'too soon');
  const h = a.history();
  assert.deepEqual(h.map((e) => e.data.show.title), ['v5', 'v4', 'v3']);  // newest first, capped at 3
});

test('autosave stores pictures once per set of pictures, and says when they do not fit', async () => {
  const { createAutosave } = await AS();
  const st = await fakeStorage(400);
  const a = createAutosave({ storage: st, key: 'k', keep: 2 });
  let calls = 0;
  const pics = (n) => () => { calls++; return [{ id: 'img-a', name: 'a.png', data: 'x'.repeat(n) }]; };
  assert.deepEqual(a.write({ show: {} }, pics(50), 'img-a'), { ok: true, mediaSaved: true });
  a.write({ show: {} }, pics(50), 'img-a');
  assert.equal(calls, 1, 'unchanged pictures are not serialised again');
  assert.equal(a.readMedia()[0].data.length, 50);
  const big = a.write({ show: {} }, pics(5000), 'img-a,img-b');
  assert.equal(big.ok, true);
  assert.equal(big.mediaSaved, false);
  assert.equal(a.readMedia()[0].data.length, 50, 'the earlier pictures are kept, not erased');
});

test('autosave reports a full or blocked store instead of throwing, and frees history to fit', async () => {
  const { createAutosave } = await AS();
  const full = createAutosave({ storage: await fakeStorage(5), key: 'k' });
  assert.deepEqual(full.write({ show: { title: 'a long title' } }), { ok: false, mediaSaved: false });
  const blocked = createAutosave({ storage: { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } }, key: 'k' });
  assert.equal(blocked.write({ show: {} }).ok, false);
  assert.equal(blocked.read(), null);
  // History yields before the live slot does.
  const st = await fakeStorage(700);
  let t = 0;
  const a = createAutosave({ storage: st, key: 'k', keep: 8, minGapMs: 0, now: () => (t += 1) });
  for (let i = 0; i < 12; i++) assert.equal(a.write({ show: { title: `show ${i}`, pad: 'p'.repeat(60) } }).ok, true);
  assert.equal(a.read().show.title, 'show 11');
  assert.ok(a.history().length >= 1);
});

test('typed size and position move and scale a shape without changing its proportions inside', async () => {
  const { pointsBounds, fitPointsToBounds } = await import('../assets/js/lessons/projection-mapper/warp.mjs');
  const tri = [[100, 100], [300, 100], [200, 400]];
  assert.deepEqual(pointsBounds(tri), { x: 100, y: 100, w: 200, h: 300 });
  const moved = fitPointsToBounds(tri, { x: 0, y: 50 });
  assert.deepEqual(moved, [[0, 50], [200, 50], [100, 350]]);                 // moved, same size
  const big = fitPointsToBounds(tri, { w: 400, h: 150 });
  assert.deepEqual(pointsBounds(big), { x: 100, y: 100, w: 400, h: 150 });
  assert.deepEqual(big[2], [300, 250]);                                      // apex stays halfway across
  const flat = fitPointsToBounds([[10, 5], [60, 5]], { w: 100, h: 20 });     // a flat line can't gain height
  assert.deepEqual(flat, [[10, 5], [110, 5]]);
  assert.deepEqual(pointsBounds(fitPointsToBounds(tri, { w: 0 })).w, 1);      // never collapses to nothing
  const clamped = fitPointsToBounds(tri, { x: 5000 }, { minX: -10, maxX: 100, minY: -10, maxY: 100 });
  assert.ok(clamped.every(([x]) => x <= 100));
});

test('input rotation turns the picture clockwise about the crop centre, rigidly for any source shape', async () => {
  const { cropPoint, tessellate, sanitizeShow } = await import('../assets/js/lessons/projection-mapper/warp.mjs');
  const whole = { x: 0, y: 0, w: 1, h: 1 };
  const same = (p, q) => { near(p[0], q[0]); near(p[1], q[1]); };
  same(cropPoint(whole, 0.3, 0.7), [0.3, 0.7]);                                  // no rot: unchanged
  same(cropPoint({ ...whole, rot: 90 }, 0, 0), [0, 1]);                          // square: surface top-left shows source bottom-left
  same(cropPoint({ ...whole, rot: 180 }, 0, 0), [1, 1]);
  same(cropPoint({ ...whole, rot: 360 }, 0.2, 0.9), [0.2, 0.9]);
  same(cropPoint({ x: 0.25, y: 0.1, w: 0.5, h: 0.4, rot: 180 }, 0.5, 0.5), [0.5, 0.3]);  // the crop's centre stays put
  // Rigid on a 2:1 source: distances in pixel proportions are preserved.
  const a = 2, r = { x: 0.2, y: 0.2, w: 0.5, h: 0.5, rot: 37 };
  const p = cropPoint(r, 0.2, 0.3, a), q = cropPoint(r, 0.8, 0.9, a), p0 = cropPoint({ ...r, rot: 0 }, 0.2, 0.3, a), q0 = cropPoint({ ...r, rot: 0 }, 0.8, 0.9, a);
  near(Math.hypot((q[0] - p[0]) * a, q[1] - p[1]), Math.hypot((q0[0] - p0[0]) * a, q0[1] - p0[1]));
  // It reaches the mesh, and survives a save/open round trip.
  const sh = sanitizeShow({ format: 'stage-mapper', surfaces: [{ id: 's1', shape: 'quad', corners: KEYSTONE, input: { x: 0, y: 0, w: 1, h: 1, rot: 90 } }] }).surfaces[0];
  assert.equal(sh.input.rot, 90);
  const uv = tessellate(sh, 1).uv;
  same([uv[0], uv[1]], [0, 1]);
  assert.equal(sanitizeShow({ format: 'stage-mapper', surfaces: [{ id: 's1', shape: 'quad', corners: KEYSTONE, input: { rot: 0 } }] }).surfaces[0].input.rot, undefined);
  assert.equal(sanitizeShow({ format: 'stage-mapper', surfaces: [{ id: 's1', shape: 'quad', corners: KEYSTONE, input: { rot: 9999 } }] }).surfaces[0].input.rot, 360);
});

/* ── Pattern generators ── */
test('grid lines divide the picture evenly and keep the outer lines on screen', async () => {
  const { gridLines, squareRows } = await import('../assets/js/lessons/projection-mapper/patterns.mjs');
  assert.deepEqual(gridLines(4, 100, 0), [0, 25, 50, 75, 100]);
  const th = gridLines(2, 100, 10);
  assert.deepEqual(th, [5, 50, 95]);                         // a 10 px line at each edge is whole
  assert.equal(gridLines(0, 100).length, 2);                  // never fewer than one cell
  assert.equal(squareRows(16, 1600, 900), 9);                 // 16 across at 16:9 → 9 square rows
  assert.equal(squareRows(1, 1000, 10), 1);
});

test('bars, tile labels and gradient stops', async () => {
  const { barColors, tileLabel, gradientStops, mixColors } = await import('../assets/js/lessons/projection-mapper/patterns.mjs');
  assert.equal(barColors('smpte').length, 7);
  assert.equal(barColors('primaries').length, 8);
  assert.equal(barColors('gray', 5).length, 5);
  assert.equal(barColors('gray', 3)[0], 'rgb(0,0,0)');
  assert.equal(barColors('gray', 3)[2], 'rgb(255,255,255)');
  assert.equal(barColors('rainbow', 12).length, 12);
  assert.deepEqual([0, 1, 5, 6].map((i) => tileLabel(i, 6, 'number')), ['1', '2', '6', '7']);
  assert.deepEqual([0, 1, 5, 6, 12].map((i) => tileLabel(i, 6, 'ref')), ['A1', 'B1', 'F1', 'A2', 'A3']);
  assert.equal(tileLabel(27, 28, 'ref'), 'AB1');             // past Z carries on: AA, AB …
  assert.equal(tileLabel(3, 6, 'none'), '');
  assert.equal(gradientStops('#000000', '#ffffff', 0).length, 2);
  const banded = gradientStops('#000000', '#ffffff', 4);
  assert.equal(banded.length, 8);                             // each band is a flat colour: two stops
  assert.equal(banded[0][1], banded[1][1]);
  assert.equal(banded[0][0], 0); assert.equal(banded[7][0], 1);
  assert.equal(mixColors('#000000', '#ff0000', 0.5), 'rgb(128,0,0)');
});

test('formula plots break at undefined points and asymptotes instead of drawing across them', async () => {
  const { plotSamples } = await import('../assets/js/lessons/projection-mapper/patterns.mjs');
  const { createRequire } = await import('node:module');
  const GE = createRequire(import.meta.url)('../assets/js/lessons/graph-expr.js');
  const ev = (e, x) => GE.evaluate(e, x);
  const sine = plotSamples(ev, 'sin(x)', -10, 10, -5.6, 5.6, 100);
  assert.ok(sine.every(Boolean) && sine.length === 101);
  const sq = plotSamples(ev, 'sqrt(x)', -4, 4, -3, 3, 80);
  assert.ok(sq.some((p) => p === null) && sq.some(Boolean));  // left of 0 is a gap
  const tan = plotSamples(ev, 'tan(x)', -3, 3, -3, 3, 300);
  for (let i = 1; i < tan.length; i++) if (tan[i] && tan[i - 1]) assert.ok(Math.abs(tan[i][1] - tan[i - 1][1]) <= 6 * 1.5 + 1e-9)   // the view is 6 tall;
  assert.ok(plotSamples(ev, 'not a formula ((', -5, 5, -3, 3, 20).every((p) => p === null));
});

test('every pattern generator is a real, well-formed look that draws without throwing', async () => {
  const { patternLooks } = await import('../assets/js/lessons/projection-mapper/patterns.mjs');
  const { createRequire } = await import('node:module');
  globalThis.GraphExpr = createRequire(import.meta.url)('../assets/js/lessons/graph-expr.js');
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push(k); }),
    set: () => true,
  });
  for (const [id, def] of Object.entries(patternLooks)) {
    assert.ok(def.label && def.group === 'Generators' && def.icon, id);
    const p = {};
    for (const q of def.params) {
      assert.ok(q.key && q.label && ['range', 'toggle', 'color', 'select', 'text'].includes(q.type), `${id}.${q.key}`);
      if (q.type === 'range') assert.ok(q.def >= q.min && q.def <= q.max && q.step > 0, `${id}.${q.key} default in range`);
      if (q.type === 'select') assert.ok(q.options.some(([v]) => v === q.def), `${id}.${q.key} default is an option`);
      p[q.key] = q.def;
    }
    calls.length = 0;
    def.draw(ctx, 1024, 576, 1.5, p);
    assert.ok(calls.length > 0, `${id} drew something`);
    // The extremes of every slider must also draw.
    for (const q of def.params.filter((x) => x.type === 'range')) for (const v of [q.min, q.max]) def.draw(ctx, 1024, 576, 0, { ...p, [q.key]: v });
  }
  delete globalThis.GraphExpr;
});

/* ── Snapping and groups ── */
test('a corner snaps to the nearest corner of another surface, then to the output edges', async () => {
  const { snapPoint, snapTargets } = await import('../assets/js/lessons/projection-mapper/snap.mjs');
  const flats = [
    { id: 'a', shape: 'quad', corners: [[100, 100], [500, 100], [500, 400], [100, 400]] },
    { id: 'b', shape: 'mask', points: [[800, 800], [900, 800], [900, 900]] },
    { id: 'hidden', shape: 'quad', visible: false, corners: [[700, 300], [710, 300], [710, 310], [700, 310]] },
  ];
  const targets = snapTargets(flats, new Set(['b']));
  assert.equal(targets.length, 4);                                    // not the skipped mask, not the hidden flat
  const hit = snapPoint([507, 96], targets, 1920, 1080, 12);
  assert.deepEqual([hit.x, hit.y], [500, 100]);
  assert.deepEqual(hit.hit, [500, 100]);
  const miss = snapPoint([530, 96], targets, 1920, 1080, 12);
  assert.deepEqual([miss.x, miss.y], [530, 96]);                      // too far: stays put
  const edge = snapPoint([1915, 640], [], 1920, 1080, 12);
  assert.deepEqual([edge.x, edge.y, edge.lineX, edge.lineY], [1920, 640, 1920, null]);   // one axis only
  const both = snapPoint([4, 1075], [], 1920, 1080, 12);
  assert.deepEqual([both.x, both.y], [0, 1080]);
  // The closest target wins when two are in range.
  const two = snapPoint([50, 50], [[44, 50], [53, 50]], 1920, 1080, 12);
  assert.equal(two.x, 53);
});

test('a rigid move snaps its closest corner, and a whole group shifts together', async () => {
  const { snapMove } = await import('../assets/js/lessons/projection-mapper/snap.mjs');
  const own = [[0, 0], [200, 0], [200, 100], [0, 100]];
  // Dragged 395 right: its right edge (x=200+395=595) is 5 px short of a corner at (600, 5).
  const r = snapMove(own, [395, 3], [[600, 5], [900, 900]], 1920, 1080, 12);
  assert.deepEqual([r.dx, r.dy], [400, 5]);
  assert.deepEqual(r.hit, [600, 5]);
  const free = snapMove(own, [395, 300], [[600, 5]], 1920, 1080, 12);
  assert.deepEqual([free.dx, free.dy, free.hit], [395, 300, null]);
  const edge = snapMove(own, [1715, 500], [], 1920, 1080, 12);          // right edge ends at 1915 → 1920
  assert.deepEqual([edge.dx, edge.dy, edge.lineX], [1720, 500, 1920]);
});

test('groups are surfaces sharing a name, ignoring blanks and case of spacing', async () => {
  const { groupMembers, groupNames, groupName } = await import('../assets/js/lessons/projection-mapper/snap.mjs');
  const ss = [{ id: 1, group: 'Facade' }, { id: 2, group: ' Facade ' }, { id: 3 }, { id: 4, group: '' }, { id: 5, group: 'Roof' }];
  assert.deepEqual(groupMembers(ss, ss[0]).map((s) => s.id), [1, 2]);
  assert.deepEqual(groupMembers(ss, ss[2]).map((s) => s.id), [3]);        // no group: just itself
  assert.deepEqual(groupMembers(ss, ss[3]).map((s) => s.id), [4]);        // blank is not a group
  assert.deepEqual(groupNames(ss), ['Facade', 'Roof']);
  assert.equal(groupName({ group: '  x ' }), 'x');
});

test('a surface\'s group survives save and open, and blank groups are not stored', () => {
  const sh = sanitizeShow({ format: 'stage-mapper', surfaces: [
    { id: 'a', shape: 'quad', corners: KEYSTONE, group: '  Facade ' },
    { id: 'b', shape: 'quad', corners: KEYSTONE, group: '   ' },
    { id: 'c', shape: 'mask', group: 'Facade' },
  ] });
  assert.equal(sh.surfaces[0].group, 'Facade');
  assert.equal('group' in sh.surfaces[1], false);
  assert.equal(sh.surfaces[2].group, 'Facade');
});

/* ── Formula mesh ── */
test('a typed formula bends the mesh along the curve, scaled to the surface, with the chosen edge pinned', async () => {
  const { formulaMesh, FORMULA_PRESETS, surfacePoint, makeMesh: mk } = await import('../assets/js/lessons/projection-mapper/warp.mjs');
  const { createRequire } = await import('node:module');
  const GE = createRequire(import.meta.url)('../assets/js/lessons/graph-expr.js');
  const ev = (e, x) => GE.evaluate(e, x);
  const flat = () => ({ shape: 'quad', corners: [[200, 200], [1000, 200], [1000, 600], [200, 600]], perspective: true, meshOn: true, smooth: true, mesh: mk(4, 4) });
  const off = (m, i, j) => { const n = (j * (m.cols + 1) + i) * 2; return [m.off[n], m.off[n + 1]]; };

  // Arch, whole surface: 1 − x² is 1 in the middle, 0 at the edges. 30% of a 400 px height = 120 px up.
  const all = formulaMesh(flat(), { expr: '1 - x^2', axis: 'x', pin: 'all', amount: 30 }, ev);
  assert.equal(all.ok, true);
  assert.ok(all.mesh.cols >= 16 && all.mesh.rows >= 4);                       // enough points to follow the curve
  const mid = all.mesh.cols / 2;
  near(off(all.mesh, mid, 0)[1], -120, 1e-6); near(off(all.mesh, 0, 0)[1], 0, 1e-9); near(off(all.mesh, all.mesh.cols, 2)[1], 0, 1e-9);
  assert.equal(off(all.mesh, mid, 0)[0], 0);                                  // only moves along y

  // Pinned to the top edge: the bottom edge stays put, the top takes the whole bend.
  const top = formulaMesh(flat(), { expr: '1 - x^2', axis: 'x', pin: 'start', amount: 30 }, ev);
  near(off(top.mesh, top.mesh.cols / 2, 0)[1], -120, 1e-6);
  near(off(top.mesh, top.mesh.cols / 2, top.mesh.rows)[1], 0, 1e-9);
  const bottom = formulaMesh(flat(), { expr: '1 - x^2', axis: 'x', pin: 'end', amount: 30 }, ev);
  near(off(bottom.mesh, bottom.mesh.cols / 2, 0)[1], 0, 1e-9);
  near(off(bottom.mesh, bottom.mesh.cols / 2, bottom.mesh.rows)[1], -120, 1e-6);

  // Axis y bends sideways, as a percentage of the surface's width (800 px).
  const side = formulaMesh(flat(), { expr: 'x', axis: 'y', pin: 'all', amount: 10 }, ev);
  near(off(side.mesh, 0, side.mesh.rows)[0], 80, 1e-6); near(off(side.mesh, 0, 0)[0], -80, 1e-6);
  assert.equal(off(side.mesh, 0, 0)[1], 0);

  // A negative amount flips it; the curve really reaches the drawn surface.
  const down = formulaMesh(flat(), { expr: '1 - x^2', axis: 'x', pin: 'all', amount: -30 }, ev);
  near(off(down.mesh, down.mesh.cols / 2, 0)[1], 120, 1e-6);
  const live = { ...flat(), mesh: all.mesh };
  near(surfacePoint(live, 0.5, 0)[1], 200 - 120, 1e-6);

  // Bad or partly undefined formulas never produce NaN offsets.
  assert.equal(formulaMesh(flat(), { expr: '((', axis: 'x', amount: 20 }, ev).ok, false);
  const part = formulaMesh(flat(), { expr: 'sqrt(x)', axis: 'x', pin: 'all', amount: 20 }, ev);
  assert.equal(part.ok, true); assert.equal(part.partial, true);
  assert.ok(part.mesh.off.every(Number.isFinite));
  // Every preset is a formula the parser reads, and bends something.
  for (const p of FORMULA_PRESETS) {
    const r = formulaMesh(flat(), p, ev);
    assert.ok(r.ok && !r.partial && r.mesh.off.some((v) => v !== 0), p.id);
  }
});

test('a surface keeps its formula settings through save and open', () => {
  const sh = sanitizeShow({ format: 'stage-mapper', surfaces: [
    { id: 'a', shape: 'quad', corners: KEYSTONE, formula: { expr: '1 - x^2', axis: 'y', pin: 'end', amount: 500 } },
    { id: 'b', shape: 'quad', corners: KEYSTONE, formula: { expr: '  ', axis: 'x' } },
    { id: 'c', shape: 'quad', corners: KEYSTONE, formula: { expr: 'x', axis: 'diag', pin: 'weird' } },
  ] }).surfaces;
  assert.deepEqual(sh[0].formula, { expr: '1 - x^2', axis: 'y', pin: 'end', amount: 100 });
  assert.equal('formula' in sh[1], false);
  assert.deepEqual(sh[2].formula, { expr: 'x', axis: 'x', pin: 'all', amount: 20 });
});

import { outputSlice, followPlan } from '../assets/js/lessons/projection-mapper/outputs.mjs';

test('paired 1080p slices align across 192 shared pixels, single mode bypasses blending', () => {
  const {rig} = sanitizeShow({format:'stage-mapper',rig:{dual:true}});
  const a = outputSlice(3648,1080,rig,0), b = outputSlice(3648,1080,rig,1);
  assert.equal(a.width,1920);
  near((a.scale-b.origin)*3648,192);
  near(b.origin+b.scale,1);
  near(a.seam,.1);
  const single = outputSlice(1920,1080,{...rig,dual:false},0);
  assert.equal(single.seam,0);
  assert.equal(single.scale,1);
});

test('saved output corrections and cue holds round trip with manual defaults', () => {
  const show = sanitizeShow({format:'stage-mapper',rig:{dual:true,x:6,y:-3,gamma:2.4},cues:[{fade:2,hold:3},{},{hold:0},{}]});
  const {rig,cues} = sanitizeShow(JSON.parse(JSON.stringify(show)));
  assert.deepEqual(rig,show.rig);
  const b = outputSlice(3648,1080,rig,1);
  near(b.origin*3648,1722);
  near(b.y*1080,-3);
  assert.equal(followPlan(cues,0,10).due,15);
  assert.equal(followPlan(cues,1,15),null);
  assert.equal(followPlan(cues,2,15).due,17);
  assert.equal(followPlan(cues,3,17),null);
});
