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
