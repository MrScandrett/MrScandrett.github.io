// The other tools on the home page's Explore tab, in the same style as models.js. Pictures go to assets/images/tools/.
import * as T from 'three';
import { C, mat, metal, mesh, at, group, box, cyl, ball, cone, ring, lathe, tube, slab, paint, skin, brick } from './models.js';

const PI = Math.PI, HALF = PI / 2;
const shape = (points) => { const s = new T.Shape(); points.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
/** A box with a drawing on its front (or, with `face` 2, on its top). */
const panel = (w, h, d, texture, edge = C.white, face = 4, more = {}) => mesh(new T.BoxGeometry(w, h, d), Array.from({ length: 6 }, (_, i) => i === face ? skin(texture, { clearcoat: 0.2, ...more }) : mat(edge)));
/** A picture that lights itself, for screens. */
const screen = (w, h, d, texture) => panel(w, h, d, texture, C.ink, 4, { emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.55, roughness: 0.15 });
/** A tube whose thickness changes along its length. */
function horn(points, radius, m, n = 160) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), g = new T.TubeGeometry(curve, n, 1, 40), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i <= n; i++) { const o = curve.getPointAt(i / n), r = radius(i / n); for (let k = 0; k <= 40; k++) { const j = i * 41 + k; v.fromBufferAttribute(p, j).sub(o).multiplyScalar(r).add(o); p.setXYZ(j, v.x, v.y, v.z); } }
  g.computeVertexNormals(); m.side = T.DoubleSide; return mesh(g, m);
}
/** Paper or rock from flat triangles. */
const facets = (tris, m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tris.flat(2), 3)); g.computeVertexNormals(); m.side = T.DoubleSide; m.flatShading = true; return mesh(g, m); };
const star = (r, inner, depth, m, n = 5) => at(slab(shape(Array.from({ length: n * 2 }, (_, i) => { const a = HALF + i * PI / n, q = i % 2 ? r * inner : r; return [Math.cos(a) * q, Math.sin(a) * q]; })), depth, m, 0.09), 0, 0, -depth / 2);
const pencil = (l = 2, color = C.yellow) => group(cyl(0.16, 0.16, l, color, 6), at(cone(0.16, 0.38, 0xf3d3a4, 6), 0, -l / 2 - 0.19, 0, PI), at(cone(0.065, 0.15, C.ink, 12), 0, -l / 2 - 0.31, 0, PI), at(cyl(0.165, 0.165, 0.2, metal(C.steel), 24), 0, l / 2 + 0.08), at(cyl(0.16, 0.16, 0.24, C.pink, 24), 0, l / 2 + 0.28));
const folder = (c, w = 2.6, h = 1.8) => group(at(box(w, h, 0.12, c, 0.05), 0, h / 2), at(box(w * 0.4, 0.4, 0.12, c, 0.05), -w * 0.28, h + 0.08));
const lines = (c, x, y, w, n, gap = 34, color = '#a9b6cc') => { c.fillStyle = color; for (let i = 0; i < n; i++) c.fillRect(x, y + i * gap, w * (i === n - 1 ? 0.6 : 1), 12); };
/** Guitar, ukulele and violin share this: half an outline, then a neck, a head and strings. */
function strung({ half, depth, body, edge, neck, width, strings, frets = 0, hole, bridge, extra = [] }) {
  const curve = new T.SplineCurve([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].concat([half[0]]).map(([x, y]) => new T.Vector2(x, y))), out = new T.Shape(curve.getPoints(160)), top = half.at(-1)[1], end = top + neck;
  const g = group(slab(out, depth, edge, 0.05), at(slab(out, 0.03, body, 0.03), 0, 0, depth + 0.03), at(box(width, neck + 0.7, 0.16, C.dark, 0.04), 0, top + neck / 2 - 0.35, depth + 0.1), at(box(width * 1.7, 0.85, 0.16, edge, 0.06), 0, end + 0.36, depth + 0.06, -0.12), at(box(width * 1.9, 0.14, 0.18, C.cream, 0.04), 0, bridge, depth + 0.16));
  if (hole) g.add(at(cyl(0.42, 0.42, 0.05, C.ink), 0, hole, depth + 0.08, HALF), at(ring(0.46, 0.05, C.cream), 0, hole, depth + 0.09));
  for (let i = 0; i < frets; i++) g.add(at(box(width, 0.03, 0.04, metal(C.steel), 0.01), 0, top + 0.1 + i * neck / frets, depth + 0.19));
  for (let i = 0; i < strings; i++) { const x = ((i / (strings - 1)) - 0.5) * width * 0.72; g.add(at(cyl(0.014, 0.014, end - bridge, metal(0xffffff), 8), x, (end + bridge) / 2, depth + 0.25)); g.add(at(cyl(0.09, 0.09, 0.16, metal(C.gold), 20), (i % 2 ? 1 : -1) * width * 1.02, end + 0.14 + Math.floor(i / 2) * 0.26, depth, 0, 0, HALF)); }
  g.add(...extra); return group(at(g, 0, -half[0][1] * 1, 0, -0.12, 0, -0.16));
}
const wheel = (r = 0.5, w = 0.34) => group(at(cyl(r, r, w, mat(C.ink, { roughness: 0.8, clearcoat: 0 })), 0, 0, 0, HALF), at(cyl(r * 0.56, r * 0.56, w + 0.05, C.yellow), 0, 0, 0, HALF), at(cyl(r * 0.18, r * 0.18, w + 0.1, metal(C.steel)), 0, 0, 0, HALF));

export const TOOLS = {
  /* OfficeOS */
  office() {
    const page = paint(400, 520, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 520); c.fillStyle = '#2f6bff'; c.fillRect(40, 44, 190, 26); lines(c, 40, 110, 320, 4); });
    const chart = paint(400, 520, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 520); ['#ff6b4a', '#ffc531', '#6fe0b0'].forEach((q, i) => { c.fillStyle = q; c.fillRect(60 + i * 100, 210 - i * 60, 74, 200); }); });
    return group(at(folder(C.yellow, 3, 2), 0, 0, -0.4, -0.12), at(panel(1.5, 1.95, 0.06, page), -0.55, 1.65, -0.12, -0.08, 0, 0.1), at(panel(1.5, 1.95, 0.06, chart), 0.6, 1.5, 0.05, -0.05, 0, -0.12), at(box(3, 1.55, 0.14, 0xffd35c, 0.06), 0, 0.77, 0.42, 0.16));
  },
  writer() {
    const page = paint(512, 420, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 420); c.fillStyle = '#ff6b4a'; c.fillRect(60, 50, 230, 30); lines(c, 60, 130, 390, 7, 40); });
    const side = shape([[-1.2, 0], [1.35, 0], [1.35, 0.45], [0.2, 1.0], [0, 1.5], [-1.2, 1.5]]), g = group(at(slab(side, 2.9, C.mint, 0.1), 1.45, 0, 0, 0, -HALF), at(cyl(0.24, 0.24, 3.5, C.ink), 0, 1.65, -0.45, 0, 0, HALF), at(panel(2.1, 1.7, 0.05, page), 0, 2.5, -0.62, -0.18));
    for (const x of [-1.8, 1.8]) g.add(at(cyl(0.32, 0.32, 0.16, C.coral), x, 1.65, -0.45, 0, 0, HALF));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8 - r; i++) g.add(at(cyl(0.125, 0.125, 0.16, r === 1 && i === 3 ? C.coral : C.white, 24), (i - (7 - r) / 2) * 0.32, 0.98 - r * 0.15, 0.42 + r * 0.31, 0.46));
    return g;
  },
  slides() {
    const t = paint(640, 400, (c) => { c.fillStyle = '#2f6bff'; c.fillRect(0, 0, 640, 400); c.fillStyle = '#fff'; c.fillRect(50, 54, 250, 34); c.fillStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 3; i++) c.fillRect(50, 140 + i * 46, 190, 16); c.lineWidth = 62; [['#ffc531', -1.6, 1.2], ['#ff6b4a', 1.2, 3.1], ['#6fe0b0', 3.1, 4.68]].forEach(([q, a, b]) => { c.strokeStyle = q; c.beginPath(); c.arc(460, 210, 88, a, b); c.stroke(); }); });
    const g = group(at(screen(3.4, 2.1, 0.1, t), 0, 2.35), at(box(3.7, 0.2, 0.26, C.cream, 0.08), 0, 3.48), at(box(3.7, 0.16, 0.26, C.cream, 0.07), 0, 1.24));
    for (const x of [-1, 1]) g.add(at(cyl(0.07, 0.07, 1.6, C.wood), x * 0.95, 0.72, 0.15, 0.12, 0, x * 0.22)); g.add(at(cyl(0.07, 0.07, 1.7, C.wood), 0, 0.75, -0.5, -0.5)); return g;
  },
  data() {
    const g = group(at(box(3.7, 0.2, 2.9, C.cream, 0.08), 0, 0.1, 0.25));
    [[C.sky, 1.0], [C.mint, 1.7], [C.yellow, 1.35], [C.coral, 2.6]].forEach(([c, h], i) => g.add(at(box(0.62, h, 0.62, c, 0.08), -1.25 + i * 0.83, 0.2 + h / 2, -0.4)));
    const line = [[-1.25, 1.65, 0], [-0.42, 2.35, 0], [0.41, 2.0, 0], [1.24, 3.2, 0]]; g.add(at(tube(line, 0.05, C.white), 0, 0, -0.4)); line.forEach((p) => g.add(at(ball(0.13, C.white), p[0], p[1], -0.4)));
    [[C.pink, 0, 1.9, 0], [C.violet, 1.9, 1.5, 0.0], [C.blue, 3.4, 2.88, 0.14]].forEach(([c, a, w, out]) => { const s = new T.Shape(); s.moveTo(0, 0); s.absarc(0, 0, 0.62, a, a + w); s.closePath(); g.add(at(slab(s, 0.2, c, 0.03), 0.45 + Math.cos(a + w / 2) * out, 0.24, 0.95 - Math.sin(a + w / 2) * out, -HALF)); }); return g;
  },
  /* 2D art and animation */
  vector() {
    const s = shape([[0, -1.5], [0.62, -0.1], [0.42, 0.85], [-0.42, 0.85], [-0.62, -0.1]]), h = new T.Path(); h.absarc(0, -0.05, 0.16, 0, PI * 2, true); s.holes.push(h);
    const nib = group(at(slab(s, 0.18, metal(C.gold, 0.25), 0.05), 0, 0, -0.09), at(box(0.03, 1.1, 0.26, C.ink, 0.01), 0, -0.78), at(box(0.95, 0.34, 0.5, C.ink, 0.12), 0, 1.0), at(cyl(0.34, 0.4, 1.5, C.coral), 0, 1.9));
    const knot = (x, y, c = C.white) => at(box(0.34, 0.34, 0.34, c, 0.06), x, y, 0);
    return group(tube([[-2.2, 0.4, 0], [-1.5, 1.9, 0], [-0.5, 1.7, 0], [0.1, 0.55, 0], [1, 0.3, 0], [2.1, 1.2, 0]], 0.1, C.sky), knot(-2.2, 0.4), knot(2.1, 1.2), knot(0.1, 0.55, C.yellow), at(cyl(0.035, 0.035, 2.5, C.white), -1.15, 2.05, 0, 0, 0, HALF - 0.12), at(ball(0.16, C.pink), -2.38, 1.9), at(ball(0.16, C.pink), 0.08, 2.2), at(nib, 0.85, 2.0, 0.35, 0.1, 0, -0.55));
  },
  photo() {
    const t = paint(512, 400, (c) => { const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#63b8ff'); g.addColorStop(1, '#ffd9c0'); c.fillStyle = g; c.fillRect(0, 0, 512, 400); c.fillStyle = '#ffc531'; c.beginPath(); c.arc(370, 110, 48, 0, 7); c.fill(); c.fillStyle = '#8b63ff'; c.beginPath(); c.moveTo(0, 330); c.lineTo(170, 130); c.lineTo(330, 330); c.fill(); c.fillStyle = '#2fae6b'; c.beginPath(); c.moveTo(130, 400); c.lineTo(350, 210); c.lineTo(512, 330); c.lineTo(512, 400); c.lineTo(0, 400); c.lineTo(0, 330); c.fill(); });
    const camera = group(at(box(2.2, 1.35, 0.8, C.ink, 0.18), 0, 0.68), at(box(0.8, 0.35, 0.6, C.ink, 0.1), 0, 1.42), at(box(2.22, 0.5, 0.82, C.coral, 0.1), 0, 0.62), at(cyl(0.56, 0.56, 0.6, metal(C.steel, 0.3)), 0, 0.7, 0.6, HALF), at(cyl(0.44, 0.44, 0.62, C.ink), 0, 0.7, 0.62, HALF), at(ball(0.36, mat(C.blue, { roughness: 0.03, clearcoat: 1 }), 1, 1, 0.4), 0, 0.7, 0.9), at(cyl(0.14, 0.14, 0.14, C.yellow), 0.75, 1.4, 0));
    return group(at(group(box(3, 2.5, 0.12, C.white, 0.05), at(panel(2.6, 1.95, 0.04, t), 0, 0.12, 0.07)), -0.45, 1.75, -0.7, -0.14, 0, 0.1), at(camera, 0.75, 0, 0.75, 0, -0.1));
  },
  stick() {
    const pose = (m, joints) => { const g = group(at(ball(0.36, m), ...joints.head)); for (const l of joints.limbs) { g.add(tube(l, 0.11, m, 40)); for (const p of [l[0], l.at(-1)]) g.add(at(ball(0.11, m), ...p)); } return g; };
    const run = { head: [0.35, 2.95, 0], limbs: [[[0.25, 2.6, 0], [0.1, 2.0, 0], [0, 1.45, 0]], [[0.22, 2.4, 0], [0.75, 2.0, 0.2], [1.15, 2.45, 0.25]], [[0.22, 2.4, 0], [-0.4, 2.1, -0.2], [-0.65, 1.55, -0.25]], [[0, 1.45, 0], [0.75, 1.15, 0.15], [0.6, 0.35, 0.15], [0.9, 0.3, 0.15]], [[0, 1.45, 0], [-0.35, 0.8, -0.1], [-1.05, 0.75, -0.15], [-1.15, 1.0, -0.15]]] };
    const ghost = (o) => mat(C.sky, { transparent: true, opacity: o });
    return group(at(pose(ghost(0.28), run), -1.9, 0), at(pose(ghost(0.5), run), -1.0, 0), at(pose(mat(C.coral), run), 0.1, 0), at(box(4.4, 0.14, 1.1, C.cream, 0.06), -0.75, 0.07));
  },
  layout() {
    const g = group(at(box(2.9, 3.7, 0.12, C.white, 0.05), 0, 1.95));
    [[C.coral, 0, 2.95, 2.4, 1.2], [C.sky, -0.63, 1.55, 1.14, 1.15], [C.yellow, 0.63, 1.8, 1.14, 0.62], [C.mint, 0.63, 1.17, 1.14, 0.4], [C.ink, 0, 0.55, 2.4, 0.3]].forEach(([c, x, y, w, h], i) => g.add(at(box(w, h, 0.24, c, 0.06), x, y, 0.28 + (i % 3) * 0.14)));
    g.add(at(ball(0.3, C.yellow), 0.6, 3.05, 0.5)); return group(at(g, 0, 0, 0, -0.14));
  },
  type() {
    // Block letters drawn as shapes, so no font file has to be loaded.
    const A = shape([[0, 0], [0.62, 0], [0.86, 0.72], [1.74, 0.72], [1.98, 0], [2.6, 0], [1.62, 2.8], [0.98, 2.8]]), h = new T.Path([[1.04, 1.22], [1.3, 2.05], [1.56, 1.22]].map((p) => new T.Vector2(...p))); h.closePath(); A.holes.push(h);
    const a = new T.Shape(); a.absarc(0.8, 0.85, 0.85, 0, PI * 2); const q = new T.Path(); q.absarc(0.8, 0.85, 0.37, 0, PI * 2, true); a.holes.push(q);
    return group(at(slab(A, 0.6, C.coral, 0.07), -2.2, 0.07, -0.4), at(slab(a, 0.6, C.yellow, 0.07), 0.45, 0.07, 0.1), at(box(0.5, 1.8, 0.72, C.yellow, 0.07), 1.86, 0.93, 0.4));
  },
  pixel() {
    const art = ['..k....k..', '.kyk..kyk.', '.kyykkyyk.', 'kyyyyyyyyk', 'kykyyyykyk', 'kykyyyykyk', 'kpyykkyypk', '.kyyyyyyk.', '..kkkkkk..'], key = { k: C.ink, y: C.yellow, p: C.pink }, g = group();
    art.forEach((row, y) => [...row].forEach((c, x) => key[c] && g.add(at(box(0.33, 0.33, c === 'k' ? 0.42 : 0.33, key[c], 0.03), (x - 4.5) * 0.335, (8 - y) * 0.335 + 0.17)))); return g;
  },
  paint() {
    const s = new T.Shape(new T.SplineCurve([[-1.7, 0], [-1.2, 1.1], [0.2, 1.4], [1.5, 0.95], [1.8, 0], [1.2, -0.5], [0.6, -0.45], [0.5, -1.05], [-0.4, -1.3], [-1.35, -0.9], [-1.7, 0]].map((p) => new T.Vector2(...p))).getPoints(120)), h = new T.Path(); h.absarc(1.12, 0.12, 0.24, 0, PI * 2, true); s.holes.push(h);
    const g = group(at(slab(s, 0.12, C.wood, 0.05), 0, 0.06, 0, -HALF)); [[C.coral, -1.1, 0.35], [C.yellow, -0.85, -0.5], [C.mint, -0.05, -0.85], [C.sky, 0.75, -0.7], [C.violet, -0.4, 0.75]].forEach(([c, x, z]) => g.add(at(ball(0.3, mat(c, { roughness: 0.12, clearcoat: 1 }), 1, 0.5, 1), x, 0.26, z)));
    const brush = group(cyl(0.1, 0.07, 2.2, C.blue), at(cyl(0.12, 0.1, 0.4, metal(C.steel)), 0, -1.28), at(ball(0.17, C.coral, 0.9, 2, 0.9), 0, -1.65)); return group(at(g, 0, 0, 0, 0.3), at(brush, 0.75, 1.6, 0.35, 0.3, 0, -0.55));
  },
  origami() {
    const flip = (tri) => tri.map(([x, y, z]) => [x, y, -z]), both = (...tris) => [...tris, ...tris.map(flip)], m = (c) => mat(c, { roughness: 0.65, clearcoat: 0 });
    const g = group(at(group(
      facets(both([[0.85, 0.7, 0], [-0.85, 0.7, 0], [0, 0, 0.12]], [[0.85, 0.7, 0], [-0.85, 0.7, 0], [0, 1.15, 0.2]]), m(0xf2583a)),
      facets(both([[0.8, 0.75, 0.05], [-0.8, 0.75, 0.05], [-0.1, 2.15, 2.1]]), m(0xff8a6e)),
      facets(both([[0.25, 0.3, 0.2], [0.95, 0.85, 0.02], [1.75, 2.35, 0]], [[0.95, 0.85, 0.02], [0.4, 0.95, 0.12], [1.75, 2.35, 0]]), m(C.coral)),
      facets(both([[-0.25, 0.3, 0.2], [-0.95, 0.85, 0.02], [-2.1, 2.2, 0]], [[-0.95, 0.85, 0.02], [-0.4, 0.95, 0.12], [-2.1, 2.2, 0]]), m(C.coral)),
      facets(both([[1.78, 2.42, 0], [1.5, 1.88, 0.1], [2.45, 1.75, 0]]), m(C.yellow))), 0, 0, 0, 0, 1.0)); g.userData.scale = 1.18; return g;
  },
  /* The two 3D tools the Model Studio hub leaves out */
  playtest() {
    const g = group(box(2.6, 1.35, 0.62, C.cream, 0.3)); for (const x of [-1, 1]) g.add(at(mesh(new T.CapsuleGeometry(0.5, 0.75, 14, 32), mat(C.cream)), x * 1.25, -0.42, 0, 0, 0, x * 0.42));
    g.add(at(box(0.72, 0.24, 0.2, C.ink, 0.06), -0.95, 0.16, 0.34), at(box(0.24, 0.72, 0.2, C.ink, 0.06), -0.95, 0.16, 0.34)); [[0, 0.27, C.yellow], [0.27, 0, C.coral], [0, -0.27, C.mint], [-0.27, 0, C.sky]].forEach(([x, y, c]) => g.add(at(cyl(0.14, 0.14, 0.2, c), 0.95 + x, 0.16 + y, 0.36, HALF)));
    for (const x of [-0.42, 0.42]) g.add(at(cyl(0.27, 0.27, 0.16, C.ink), x, -0.36, 0.34, HALF), at(ball(0.24, C.violet, 1, 1, 0.55), x, -0.36, 0.5)); for (const x of [-0.95, 0.95]) g.add(at(box(0.8, 0.26, 0.5, C.coral, 0.1), x, 0.68, -0.05)); return group(at(g, 0, 1.2, 0, -0.45));
  },
  orbit() {
    const cam = group(box(0.95, 0.7, 0.6, C.ink, 0.12), at(cyl(0.26, 0.34, 0.45, metal(C.steel, 0.3)), 0.62, 0, 0, 0, 0, HALF), at(cyl(0.3, 0.3, 0.2, C.coral), -0.2, 0.58, 0, HALF), at(cyl(0.3, 0.3, 0.2, C.coral), 0.36, 0.52, 0, HALF));
    return group(at(box(1.7, 1.7, 1.7, C.yellow, 0.14), 0, 1.5, 0, 0.0, 0.4), at(ring(1.85, 0.09, C.white), 0, 1.5, 0, HALF - 0.2), at(cam, -1.35, 1.55, 1.4, 0, 0.8), at(cone(0.26, 0.5, C.coral), 1.3, 1.24, 1.3, 0, 0.75, -HALF));
  },
  /* Coding, websites and games */
  web() {
    const t = paint(640, 420, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 640, 420); c.fillStyle = '#8b63ff'; c.fillRect(40, 36, 560, 150); c.fillStyle = '#fff'; c.fillRect(74, 76, 230, 26); c.fillRect(74, 120, 140, 16); ['#6fe0b0', '#ffc531', '#ff6b4a'].forEach((q, i) => { c.fillStyle = q; c.fillRect(40 + i * 194, 216, 172, 100); }); lines(c, 40, 344, 560, 2, 30); });
    const g = group(at(box(3.5, 2.75, 0.2, C.ink, 0.1), 0, 1.5), at(panel(3.24, 2.1, 0.06, t), 0, 1.3, 0.1)); [C.coral, C.yellow, C.mint].forEach((c, i) => g.add(at(ball(0.11, c), -1.45 + i * 0.32, 2.62, 0.12))); g.add(at(box(1.9, 0.24, 0.1, C.white, 0.1), 0.45, 2.62, 0.1));
    const globe = group(ball(0.78, C.sky), ...[0, PI / 3, -PI / 3].map((a) => at(ring(0.79, 0.03, C.white), 0, 0, 0, 0, a)), at(ring(0.79, 0.03, C.white), 0, 0, 0, HALF), ...[0.4, -0.4].map((y) => at(ring(0.68, 0.03, C.white), 0, y, 0, HALF))); g.add(at(globe, 1.45, 0.8, 0.95, 0.2, 0.3)); return g;
  },
  starter() {
    const flap = (rz, x) => at(group(at(box(1.2, 0.08, 2, C.wood, 0.02), Math.sign(x) * 0.55, 0)), x, 1.5, 0, 0, 0, rz), card = (c, x, z, r) => at(group(box(1.15, 1.4, 0.1, C.white, 0.05), at(box(1.15, 0.36, 0.12, c, 0.05), 0, 0.52)), x, 1.85, z, -0.08, 0, r);
    return group(at(box(2.4, 1.5, 2, 0xd9a066, 0.04), 0, 0.75), at(box(2.2, 0.06, 1.8, C.dark, 0.01), 0, 1.49), flap(0.55, 1.2), flap(-0.55, -1.2), card(C.coral, -0.6, 0.1, 0.16), card(C.sky, 0.1, -0.25, -0.05), card(C.mint, 0.68, 0.25, -0.2), at(box(0.5, 1.52, 2.03, C.cream, 0.02), 0, 0.75));
  },
  canvas: () => group(at(star(1.25, 0.5, 0.45, C.yellow), 0.1, 1.95, 0, 0, 0, 0.15), at(star(0.55, 0.42, 0.25, C.sky, 4), -1.5, 2.6, 0.2, 0, 0, 0.1), at(star(0.42, 0.42, 0.2, C.pink, 4), 1.65, 2.9, 0.1), at(star(0.4, 0.42, 0.2, C.mint, 4), 1.55, 0.75, 0.5), at(ball(0.2, C.coral), -1.25, 1.15, 0.5), at(ball(0.13, C.white), 0.95, 3.35), tube([[-1.9, 0.15, 0.3], [-1.1, 0.35, 0.3], [-0.4, 0.8, 0.15], [0, 1.2, 0]], 0.09, C.coral)),
  firstsite() {
    const crack = (up) => { const g = new T.SphereGeometry(1.05, 90, 50, 0, PI * 2, up ? 0 : HALF, HALF), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.04) p.setY(i, 0.13 * (Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 14 / PI) % 2 ? 1 : -1)); g.computeVertexNormals(); return mesh(g, mat(C.white, { side: T.DoubleSide })); };
    const cap = crack(true), cup = crack(false); cup.scale.y = 1.15; cap.scale.y = 1.25;
    const g = group(at(cup, 0, 1.2), at(ball(0.9, C.yellow), 0, 1.75), at(cone(0.2, 0.42, C.coral, 4), 0, 1.72, 0.98, HALF), at(cap, 0.18, 2.45, -0.18, -0.25, 0, -0.32)); cap.scale.multiplyScalar(0.92);
    for (const x of [-1, 1]) g.add(at(ball(0.1, C.ink), x * 0.32, 1.92, 0.82), at(ball(0.12, C.pink, 1, 0.7, 0.4), x * 0.52, 1.65, 0.7), at(ball(0.36, C.yellow, 0.4, 0.8, 1), x * 0.98, 1.5, 0.15, 0, 0, x * 0.5)); return g;
  },
  rosetta2d() {
    const g = group(); const ground = (x, w, y) => g.add(at(box(w, 0.6, 1, C.wood, 0.05), x, y + 0.3), at(box(w + 0.04, 0.24, 1.04, C.green, 0.08), x, y + 0.68)); ground(-0.7, 2.6, 0); ground(1.6, 1.5, 0.75);
    g.add(at(box(0.85, 0.95, 0.75, C.coral, 0.16), -1.2, 1.7, 0, 0, 0, -0.12), at(ball(0.09, C.ink, 1, 1.5, 0.6), -0.98, 1.85, 0.38), at(ball(0.09, C.ink, 1, 1.5, 0.6), -1.28, 1.88, 0.38)); for (let i = 0; i < 3; i++) g.add(at(cyl(0.25, 0.25, 0.1, metal(C.gold)), -0.35 + i * 0.6, 2.6 + Math.sin(i * 1.57) * 0.35, 0, HALF));
    g.add(at(cyl(0.05, 0.05, 2, C.white), 1.95, 2.5), at(slab(shape([[0, 0], [-0.95, 0.35], [0, 0.7]]), 0.07, C.yellow, 0.02), 1.92, 2.75, -0.03)); return g;
  },
  rosetta() {
    const t = paint(560, 700, (c) => { c.fillStyle = '#5c6784'; c.fillRect(0, 0, 560, 700); c.fillStyle = '#fff1dc'; for (let i = 0; i < 5; i++) { const x = 70 + i * 90; c.beginPath(); if (i % 3 === 0) c.arc(x + 25, 115, 25, 0, 7); else if (i % 3 === 1) { c.moveTo(x, 140); c.lineTo(x + 25, 90); c.lineTo(x + 50, 140); } else c.rect(x, 90, 50, 50); c.fill(); } c.strokeStyle = '#ffc531'; c.lineWidth = 12; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(70 + i * 90, 320); c.quadraticCurveTo(95 + i * 90, 250 + (i % 2) * 90, 120 + i * 90, 320 - (i % 3) * 24); c.stroke(); } c.fillStyle = '#6fe0b0'; c.font = '700 66px ui-monospace, monospace'; c.fillText('{ x + 1 }', 90, 480); c.fillText('</>', 90, 590); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; for (const y of [200, 385]) { c.beginPath(); c.moveTo(60, y); c.lineTo(500, y); c.stroke(); } });
    const s = shape([[-1.4, 0], [1.4, 0], [1.4, 2.7], [1.05, 3.35], [0.35, 3.5], [-0.9, 3.45], [-1.4, 3.0]]), uv = new T.ShapeGeometry(shape([[-1.3, 0.1], [1.3, 0.1], [1.3, 2.68], [1.0, 3.25], [0.32, 3.4], [-0.86, 3.35], [-1.3, 2.95]])), p = uv.attributes.position; for (let i = 0; i < p.count; i++) uv.attributes.uv.setXY(i, (p.getX(i) + 1.4) / 2.8, p.getY(i) / 3.5);
    return group(at(group(at(slab(s, 0.5, 0x4c5672, 0.08), 0, 0, -0.5), at(mesh(uv, skin(t, { roughness: 0.6 })), 0, 0, 0.09)), 0, 0.3, 0, -0.1), at(box(3.4, 0.32, 1.5, C.cream, 0.08), 0, 0.16, -0.1));
  },
  godot() {
    const eye = (x) => group(at(ball(0.33, C.white, 1, 1, 0.45), x, 2.15, 0.82), at(ball(0.16, C.ink, 1, 1, 0.5), x + 0.03, 2.15, 0.96));
    const g = group(at(box(2.2, 1.55, 1.6, C.sky, 0.35), 0, 2.1), at(box(1.45, 1.05, 1.1, C.cream, 0.25), 0, 0.85), eye(-0.48), eye(0.48), at(box(0.7, 0.12, 0.1, C.ink, 0.05), 0, 1.62, 0.8), at(cyl(0.05, 0.05, 0.5, metal(C.steel)), 0, 3.1), at(ball(0.2, C.coral), 0, 3.42), at(cyl(0.22, 0.22, 0.08, C.yellow), 0, 0.95, 0.55, HALF));
    for (const x of [-1, 1]) g.add(at(cyl(0.26, 0.26, 0.24, C.yellow), x * 1.17, 2.1, 0, 0, 0, HALF), at(mesh(new T.CapsuleGeometry(0.17, 0.5, 10, 24), mat(C.sky)), x * 1.0, 0.85, 0, 0, 0, x * 0.45), at(box(0.5, 0.34, 0.75, C.ink, 0.12), x * 0.4, 0.17, 0.05)); return g;
  },
  bridge() {
    const s = shape([[-2.4, 0], [-2.4, 1.15], [2.4, 1.15], [2.4, 0]]); for (const x of [-1.25, 1.25]) { const h = new T.Path(); h.moveTo(x - 0.85, 0.001); h.absarc(x, 0.02, 0.85, PI, 0, true); h.closePath(); s.holes.push(h); }
    const g = group(at(slab(s, 1.3, C.cream, 0.04), 0, 0, -0.65), at(box(5, 0.2, 1.6, C.coral, 0.06), 0, 1.28), at(box(5.4, 0.06, 2.3, mat(C.blue, { roughness: 0.05 }), 0.02), 0, 0.02)); for (let i = 0; i < 9; i++) for (const z of [-0.7]) g.add(at(cyl(0.05, 0.05, 0.45, C.white, 16), -2.3 + i * 0.575, 1.58, z)); g.add(at(box(4.8, 0.1, 0.1, C.white, 0.04), 0, 1.82, -0.7));
    const bit = (c, x, kids) => at(group(box(1.15, 0.95, 0.6, c, 0.16), ...kids), x, 1.88, 0.1); g.add(bit(C.yellow, -0.85, []), bit(C.mint, 0.75, [])); const angle = (dir, x) => at(group(at(box(0.5, 0.13, 0.08, C.ink, 0.04), 0, 0.14, 0, 0, 0, dir * 0.65), at(box(0.5, 0.13, 0.08, C.ink, 0.04), 0, -0.14, 0, 0, 0, -dir * 0.65)), x, 1.88, 0.42); g.add(angle(1, -0.85), angle(-1, 0.75)); return g;
  },
  remix() {
    const t = paint(480, 600, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 480, 600); c.fillStyle = '#c9d2de'; c.fillRect(40, 40, 400, 170); lines(c, 40, 250, 400, 4, 40); c.fillStyle = '#ff8fc0'; c.fillRect(215, 0, 265, 380); c.fillStyle = '#fff'; c.fillRect(250, 60, 180, 30); });
    return group(at(panel(2.6, 3.25, 0.1, t), -0.3, 1.65, 0, -0.12), at(group(at(cyl(0.3, 0.3, 1.45, C.pink), 0, 0, 0, 0, 0, HALF), tube([[0.75, 0, 0], [1.02, 0, 0], [1.02, -0.4, 0.15], [0.1, -0.65, 0.3], [0, -1, 0.38]], 0.06, metal(C.steel)), at(cyl(0.16, 0.13, 1.1, C.blue), 0, -1.45, 0.5, -0.22)), 0.38, 1.4, 0.62, 0, 0, 0.0));
  },
  oseditor() {
    const t = paint(480, 600, (c) => { c.fillStyle = '#fff8ea'; c.fillRect(0, 0, 480, 600); c.fillStyle = '#2f6bff'; c.fillRect(50, 90, 220, 28); lines(c, 50, 170, 380, 3, 46); c.fillStyle = '#bff0d8'; c.fillRect(40, 310, 400, 90); lines(c, 50, 330, 380, 2, 40, '#2fae6b'); lines(c, 50, 440, 380, 2, 46); });
    const g = group(at(box(2.7, 3.4, 0.24, C.coral, 0.08), 0, 1.7, -0.1), at(panel(2.5, 3.15, 0.1, t), 0, 1.65, 0.06)); for (let i = 0; i < 6; i++) g.add(at(ring(0.17, 0.045, metal(C.steel)), -1.0 + i * 0.4, 3.36, 0.0, 0, HALF)); return group(at(g, -0.2, 0, 0, -0.16), at(pencil(1.9), 1.15, 1.45, 0.75, 0.15, 0, -0.45));
  },
  terminal() {
    const t = paint(640, 420, (c) => { c.fillStyle = '#131a35'; c.fillRect(0, 0, 640, 420); c.font = '700 62px ui-monospace, monospace'; c.fillStyle = '#6fe0b0'; c.fillText('$ ls', 44, 96); c.fillStyle = '#ffc531'; c.fillText('art  code', 44, 184); c.fillStyle = '#6fe0b0'; c.fillText('$ ', 44, 278); c.fillStyle = '#fff'; c.fillRect(124, 226, 38, 62); });
    const g = group(at(box(3.4, 2.4, 0.9, C.cream, 0.2), 0, 1.95), at(screen(2.8, 1.75, 0.08, t), 0, 2.05, 0.46), at(box(1.1, 0.5, 0.7, C.cream, 0.1), 0, 0.6), at(box(2, 0.2, 1.3, C.cream, 0.1), 0, 0.3), at(ball(0.08, C.mint), 1.35, 0.95, 0.46), at(box(3, 0.22, 1, C.cream, 0.08), 0, 0.11, 1.35)); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) g.add(at(box(0.26, 0.12, 0.22, i === 8 && !r ? C.coral : C.steel, 0.04), (i - 4) * 0.31, 0.26, 1.07 + r * 0.28)); return g;
  },
  /* Music */
  mixer() {
    const g = group(box(3.8, 0.5, 2.6, C.ink, 0.12), at(box(3.6, 0.1, 0.72, C.violet, 0.04), 0, 0.24, -0.82)); [0.5, -0.25, 0.15, 0.65, -0.05].forEach((z, i) => { const x = (i - 2) * 0.68, c = [C.coral, C.yellow, C.mint, C.sky, C.pink][i]; g.add(at(box(0.09, 0.04, 1.4, 0x0e1428, 0.01), x, 0.26, 0.35), at(box(0.38, 0.24, 0.26, c, 0.06), x, 0.38, 0.2 + z * 0.7), at(cyl(0.2, 0.22, 0.24, C.cream), x, 0.4, -0.82), at(box(0.05, 0.04, 0.18, C.ink, 0.01), x, 0.53, -0.9, 0, i - 2)); }); 
    return group(at(g, 0, 0.8, 0, 0.42));
  },
  piano() {
    const s = new T.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 1.0); s.bezierCurveTo(1.5, 2.0, 0.5, 1.7, 0.35, 2.6); s.bezierCurveTo(0.2, 3.3, -1.5, 3.4, -1.5, 2.4); s.closePath();
    const g = group(at(slab(s, 0.45, C.ink, 0.05), 0, 1.3, 0.6, -HALF), at(slab(s, 0.05, C.coral, 0.03), -0.02, 1.78, 0.6, -HALF), at(group(at(slab(s, 0.05, C.ink, 0.04), 1.5, 0, 0, -HALF)), -1.5, 1.95, 0.55, 0, 0, 0.62), at(box(3.08, 0.3, 0.75, C.ink, 0.06), 0, 1.42, 0.95), at(cyl(0.03, 0.03, 1.15, metal(C.gold)), 0.6, 2.4, 0, 0, 0, -0.2)); for (let i = 0; i < 14; i++) { g.add(at(box(0.19, 0.1, 0.6, C.white, 0.02), (i - 6.5) * 0.2, 1.62, 1.02)); if (![2, 6, 9, 13].includes(i)) g.add(at(box(0.11, 0.12, 0.36, C.ink, 0.02), (i - 6) * 0.2, 1.69, 0.92)); }
    for (const [x, z] of [[-1.25, 0.7], [1.25, 0.7], [-0.7, -1.9]]) g.add(at(cyl(0.12, 0.07, 1.3, C.ink), x, 0.65, z)); return g;
  },
  drums() {
    const drum = (r, h, c) => group(cyl(r, r, h, c), at(cyl(r * 0.97, r * 0.97, h + 0.05, C.white), 0, 0), at(ring(r, 0.05, metal(C.steel)), 0, h / 2, 0, HALF), at(ring(r, 0.05, metal(C.steel)), 0, -h / 2, 0, HALF)), cymbal = (x, y, z, r) => { const l = group(at(cyl(0.035, 0.035, y, metal(C.steel)), x, y / 2, z), at(lathe([[0, 0.13], [0.12, 0.1], [0.2, 0.03], [r, -0.03]], metal(C.gold, 0.25)), x, y, z, 0.18, 0, x * -0.08)); for (let i = 0; i < 3; i++) l.add(at(cyl(0.03, 0.03, 0.6, metal(C.steel)), x + Math.cos(i * 2.1) * 0.2, 0.2, z + Math.sin(i * 2.1) * 0.2, Math.sin(i * 2.1) * -0.75, 0, Math.cos(i * 2.1) * 0.75)); return l; };
    const g = group(at(drum(1.0, 0.95, C.coral), 0, 1.02, 0, HALF), at(star(0.42, 0.45, 0.04, C.yellow), 0, 1.02, 0.54), at(drum(0.5, 0.5, C.coral), -0.55, 2.3, 0.05, 0.4), at(drum(0.5, 0.5, C.coral), 0.55, 2.3, 0.05, 0.4), at(drum(0.62, 0.42, C.sky), -1.5, 1.2, 0.7, 0.12), at(cyl(0.05, 0.05, 1, metal(C.steel)), -1.5, 0.5, 0.7), at(drum(0.68, 0.85, C.coral), 1.6, 0.75, 0.6)); g.add(cymbal(-1.85, 2.5, -0.35, 0.85), cymbal(1.75, 3.0, -0.45, 0.95)); return g;
  },
  guitar: () => strung({ half: [[0, -1.5], [0.85, -1.38], [1.25, -0.75], [1.05, -0.1], [0.72, 0.25], [0.85, 0.75], [0.7, 1.15], [0, 1.25]], depth: 0.5, body: mat(0xf0a24b), edge: mat(C.dark), neck: 2.3, width: 0.36, strings: 6, frets: 9, hole: 0.25, bridge: -0.75 }),
  ukulele: () => strung({ half: [[0, -1.25], [0.75, -1.15], [1.1, -0.6], [0.9, -0.05], [0.68, 0.2], [0.78, 0.6], [0.62, 0.95], [0, 1.02]], depth: 0.45, body: mat(C.sky), edge: mat(C.blue), neck: 1.35, width: 0.4, strings: 4, frets: 6, hole: 0.15, bridge: -0.62 }),
  violin() {
    const f = (x) => tube([[x + 0.09, 0.28, 0.42], [x, 0.22, 0.42], [x, -0.12, 0.42], [x - 0.09, -0.2, 0.42]].map(([a, b, c]) => [x < 0 ? 2 * x - a : a, b, c]), 0.035, C.ink, 40);
    return strung({ half: [[0, -1.4], [0.72, -1.3], [0.95, -0.8], [0.78, -0.42], [0.5, -0.05], [0.55, 0.28], [0.76, 0.52], [0.68, 0.95], [0, 1.12]], depth: 0.3, body: mat(0xd9713a, { roughness: 0.2, clearcoat: 1 }), edge: mat(0x8c3d1c), neck: 1.5, width: 0.26, strings: 4, bridge: -0.15, extra: [f(-0.42), f(0.42), at(box(0.3, 0.8, 0.12, C.ink, 0.05), 0, -0.85, 0.45), at(cyl(0.03, 0.03, 3.9, C.dark), 1.35, 0.5, 0.3, 0, 0, 0.12), at(box(0.04, 3.6, 0.1, C.white, 0.01), 1.2, 0.5, 0.3, 0, 0, 0.12)] });
  },
  kalimba() {
    const g = group(box(2.3, 2.9, 0.5, C.wood, 0.28), at(cyl(0.38, 0.38, 0.05, C.ink), 0, -0.55, 0.24, HALF), at(ring(0.42, 0.04, C.cream), 0, -0.55, 0.26), at(box(2.0, 0.16, 0.2, C.dark, 0.05), 0, 0.72, 0.32), at(box(1.95, 0.1, 0.16, metal(C.steel), 0.04), 0, 0.98, 0.38)); for (let i = 0; i < 9; i++) { const l = 2.0 - Math.abs(i - 4) * 0.2; g.add(at(box(0.15, l, 0.05, metal(i % 3 === 1 ? C.gold : 0xf2f6ff, 0.18), 0.02), (i - 4) * 0.2, 1.3 - l / 2, 0.46, 0.05)); } return group(at(g, 0, 1.45, 0, -0.4));
  },
  sax() {
    const gold = () => metal(C.gold, 0.2), path = [[-0.75, 3.35, 0], [-0.35, 3.62, 0], [0, 3.3, 0], [0.02, 2.4, 0], [0.05, 1.2, 0], [0.25, 0.45, 0], [0.8, 0.28, 0], [1.25, 0.7, 0], [1.4, 1.4, 0], [1.55, 2.0, 0]];
    const g = group(horn(path, (t) => t < 0.8 ? 0.09 + 0.3 * t : 0.33 + ((t - 0.8) / 0.2) ** 2 * 0.55, gold()), at(cyl(0.1, 0.13, 0.5, C.ink), -0.95, 3.18, 0, 0, 0, -0.8), at(ring(0.87, 0.045, gold()), 1.56, 2.0, 0, HALF, -0.2)); for (let i = 0; i < 6; i++) g.add(at(cyl(0.16, 0.16, 0.1, i % 2 ? C.white : gold()), 0.02, 2.85 - i * 0.34, 0.27 + i * 0.012, HALF)); g.add(at(cyl(0.03, 0.03, 2.0, gold()), 0.24, 2.0, 0.22), at(cyl(0.2, 0.2, 0.08, gold()), 1.32, 1.0, 0.36, HALF)); return g;
  },
  /* Engineering */
  robot() {
    const joint = (x, y, r) => group(at(cyl(r, r, 0.75, C.ink), x, y, 0, HALF), at(cyl(r * 0.55, r * 0.55, 0.82, C.white), x, y, 0, HALF)), arm = (a, b, w) => at(box(Math.hypot(b[0] - a[0], b[1] - a[1]), w, 0.5, C.yellow, 0.14), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const g = group(at(cyl(1.05, 1.2, 0.35, C.ink), -0.8, 0.18), at(cyl(0.7, 0.85, 0.55, C.yellow), -0.8, 0.6), arm([-0.8, 1.05], [-0.35, 2.9], 0.55), arm([-0.35, 2.9], [1.35, 2.75], 0.44), joint(-0.8, 1.05, 0.42), joint(-0.35, 2.9, 0.38), joint(1.35, 2.75, 0.28), at(cyl(0.14, 0.14, 0.6, metal(C.steel)), 1.35, 2.3), at(box(0.95, 0.18, 0.4, C.ink, 0.06), 1.35, 2.0)); for (const x of [-1, 1]) g.add(at(box(0.15, 0.62, 0.36, metal(C.steel, 0.3), 0.04), 1.35 + x * 0.42, 1.65)); g.add(at(box(0.68, 0.68, 0.68, C.coral, 0.08), 1.35, 1.5)); g.add(at(box(1.2, 0.8, 1.2, C.sky, 0.08), 1.35, 0.4)); return g;
  },
  car() {
    const g = group(at(box(3, 0.16, 1.6, C.sky, 0.06), 0, 0.62), at(box(2.6, 0.14, 1.4, C.ink, 0.05), -0.1, 1.15), at(box(1, 0.4, 0.9, C.blue, 0.05), -0.45, 1.42), at(box(0.7, 0.3, 0.7, C.coral, 0.06), -0.1, 0.86)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(wheel(0.52), x * 1.0, 0.52, z * 1.0), at(cyl(0.05, 0.05, 0.5, metal(C.gold), 12), x * 0.95, 0.9, z * 0.55));
    // The distance sensor, which happens to look like eyes.
    g.add(at(box(0.2, 0.75, 1.3, C.mint, 0.06), 1.15, 1.65)); for (const z of [-0.34, 0.34]) g.add(at(cyl(0.25, 0.25, 0.24, metal(C.steel, 0.3)), 1.33, 1.68, z, 0, 0, HALF), at(cyl(0.18, 0.18, 0.26, C.ink), 1.34, 1.68, z, 0, 0, HALF)); g.add(tube([[-0.4, 1.6, 0.2], [0.2, 2.1, 0.3], [0.8, 2.0, 0.2], [1.1, 1.8, 0.1]], 0.04, C.coral), tube([[-0.4, 1.6, -0.1], [0.2, 2.25, -0.1], [0.8, 2.1, -0.1], [1.1, 1.8, -0.1]], 0.04, C.yellow)); return group(at(g, 0, 0, 0, 0, -0.75));
  },
  drone() {
    const g = group(box(1.3, 0.5, 1.3, C.coral, 0.22), at(ball(0.42, mat(C.ink, { roughness: 0.05, clearcoat: 1 }), 1, 0.8, 1), 0, -0.02, 0.6), at(box(0.7, 0.55, 0.7, C.white, 0.08), 0, -0.72), at(box(0.5, 0.15, 0.04, C.coral, 0.02), 0, -0.72, 0.36), at(box(0.15, 0.5, 0.04, C.coral, 0.02), 0, -0.72, 0.36));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(tube([[x * 0.4, 0.05, z * 0.4], [x * 1.0, 0.18, z * 1.0], [x * 1.35, 0.2, z * 1.35]], 0.1, C.ink), at(cyl(0.17, 0.2, 0.4, C.yellow), x * 1.35, 0.3, z * 1.35), at(ring(0.78, 0.05, C.white), x * 1.35, 0.46, z * 1.35, HALF), at(box(1.4, 0.035, 0.15, C.sky, 0.015), x * 1.35, 0.54, z * 1.35, 0, x * z * 0.7)); return group(at(g, 0, 1.5, 0, 0.1, 0.2, -0.06), at(cyl(0.9, 0.9, 0.03, C.cream), 0, 0.02));
  },
  schematic() {
    const g = group(at(box(4, 0.14, 2.9, C.blue, 0.05), 0, 0)); const w = (...p) => { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; g.add(at(box(Math.abs(b[0] - a[0]) + 0.1, 0.1, Math.abs(b[1] - a[1]) + 0.1, C.white, 0.04), (a[0] + b[0]) / 2, 0.12, (a[1] + b[1]) / 2)); } };
    w([-1.5, -0.25], [-1.5, -1], [-0.7, -1]); w([0.7, -1], [1.5, -1], [1.5, -0.45]); w([1.5, 0.45], [1.5, 1], [0.35, 1]); w([-0.35, 1], [-1.5, 1], [-1.5, 0.15]);
    g.add(tube([[-0.7, 0], [-0.55, 0.28], [-0.32, -0.28], [-0.1, 0.28], [0.13, -0.28], [0.36, 0.28], [0.55, -0.28], [0.7, 0]].map(([x, z]) => [x, 0.14, -1 + z]), 0.07, C.yellow, 200), at(ring(0.45, 0.07, C.coral), 1.5, 0.14, 0, HALF), at(box(0.72, 0.1, 0.1, C.coral, 0.04), 1.5, 0.14, 0, 0, 0.78), at(box(0.72, 0.1, 0.1, C.coral, 0.04), 1.5, 0.14, 0, 0, -0.78), at(box(0.85, 0.12, 0.1, C.mint, 0.04), -1.5, 0.14, -0.22), at(box(0.45, 0.12, 0.16, C.mint, 0.04), -1.5, 0.14, 0.1), at(ball(0.12, C.white), -0.35, 0.16, 1), at(ball(0.12, C.white), 0.35, 0.16, 1), at(box(0.75, 0.1, 0.1, C.pink, 0.04), 0, 0.3, 1, 0, 0, 0.45)); return group(at(g, 0, 1.2, 0, 0.75));
  },
  breadboard() {
    const t = paint(960, 520, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 960, 520); c.fillStyle = '#e4dccb'; c.fillRect(0, 248, 960, 24); for (const [y, q] of [[22, '#ff6b4a'], [92, '#2f6bff'], [428, '#ff6b4a'], [498, '#2f6bff']]) { c.fillStyle = q; c.fillRect(20, y - 3, 920, 6); } c.fillStyle = '#4b556f'; for (let x = 0; x < 28; x++) { for (const y of [44, 68, 450, 474]) c.fillRect(26 + x * 33, y, 11, 11); for (let i = 0; i < 4; i++) { c.fillRect(26 + x * 33, 118 + i * 32, 11, 11); c.fillRect(26 + x * 33, 288 + i * 32, 11, 11); } } });
    const led = (x, z, c) => group(at(cyl(0.2, 0.2, 0.32, mat(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.1 })), x, 0.85, z), at(ball(0.2, mat(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.1 })), x, 1.01, z), at(cyl(0.025, 0.025, 0.5, metal(C.steel)), x - 0.08, 0.5, z), at(cyl(0.025, 0.025, 0.5, metal(C.steel)), x + 0.08, 0.5, z)), wire = (a, b, h, c) => tube([[a[0], 0.3, a[1]], [a[0], 0.3 + h * 0.8, a[1]], [(a[0] + b[0]) / 2, 0.35 + h, (a[1] + b[1]) / 2], [b[0], 0.3 + h * 0.8, b[1]], [b[0], 0.3, b[1]]], 0.055, c);
    const g = group(at(panel(4, 0.4, 2.2, t, C.cream, 2), 0, 0.2), led(-1.3, -0.4, C.coral), led(-0.6, -0.4, C.yellow), led(0.1, -0.4, C.mint), at(box(0.95, 0.24, 0.5, C.ink, 0.04), 1.1, 0.52, 0), wire([-1.5, 0.9], [-1.2, 0.3], 0.5, C.blue), wire([-0.3, 0.9], [0.9, 0.55], 0.8, C.green), wire([0.6, -0.9], [1.6, -0.55], 0.65, C.coral)); for (let i = 0; i < 4; i++) for (const z of [-0.27, 0.27]) g.add(at(box(0.07, 0.24, 0.05, metal(C.steel), 0.01), 0.77 + i * 0.22, 0.46, z)); g.userData.scale = 0.84; return g;
  },
  sandbox() {
    const g = group(at(box(3.6, 0.24, 1.9, C.wood, 0.08), 0, 0.12)); for (const z of [-0.75, 0.75]) g.add(tube([[-1.5, 0.2, z], [-1.5, 2.4, z], [-1.35, 2.85, z], [1.35, 2.85, z], [1.5, 2.4, z], [1.5, 0.2, z]], 0.075, metal(C.steel, 0.25)));
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.56, a = i === 0 ? -0.75 : 0, l = 1.75, X = x + Math.sin(a) * l, Y = 2.85 - Math.cos(a) * l; g.add(at(ball(0.28, i ? metal(0xf2f6ff, 0.08) : mat(C.coral)), X, Y)); for (const z of [-0.75, 0.75]) g.add(tube([[x, 2.85, z], [(x + X) / 2, (2.85 + Y) / 2, z / 2], [X, Y + 0.2, 0]], 0.014, C.white, 12)); } return g;
  },
  /* My Work, and the home page's "Learn, get inspired & share" cards */
  books() {
    const book = (w, h, d, c) => group(at(box(w, 0.09, d, c, 0.03), 0, h - 0.045), at(box(w, 0.09, d, c, 0.03), 0, 0.045), at(box(0.12, h, d, c, 0.05), -w / 2 + 0.05, h / 2), at(box(w - 0.16, h - 0.16, d - 0.14, C.cream, 0.02), 0.02, h / 2));
    return group(at(book(2.9, 0.55, 2.1, C.blue), 0, 0, 0, 0, 0.1), at(book(2.7, 0.5, 2.0, C.coral), 0.05, 0.55, 0, 0, -0.14), at(book(2.4, 0.6, 1.8, C.yellow), -0.05, 1.05, 0, 0, 0.18), at(book(2.2, 0.42, 1.7, C.mint), 0.05, 1.65, 0, 0, -0.25));
  },
  bible() {
    const g = group(at(box(2.3, 3.1, 0.12, 0x7a2f2a, 0.05), 0, 0, 0.32), at(box(2.3, 3.1, 0.12, 0x7a2f2a, 0.05), 0, 0, -0.32), at(box(0.16, 3.1, 0.76, 0x7a2f2a, 0.07), -1.1, 0), at(box(2.12, 2.9, 0.54, metal(C.gold, 0.35), 0.03), 0.02, 0), at(box(0.2, 1.5, 0.06, metal(C.gold, 0.25), 0.03), 0.1, 0.05, 0.4), at(box(0.9, 0.2, 0.06, metal(C.gold, 0.25), 0.03), 0.1, 0.36, 0.4), at(box(0.2, 0.7, 0.04, C.coral, 0.01), 0.45, -1.72, 0.05)); return group(at(g, 0, 1.95, 0, -0.15));
  },
  sheet() {
    const t = paint(560, 720, (c) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 560, 720); c.fillStyle = '#26304a'; c.fillRect(150, 44, 260, 26); c.lineWidth = 3; c.strokeStyle = '#7d89a5'; for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(40, 130 + s * 150 + i * 16); c.lineTo(520, 130 + s * 150 + i * 16); c.stroke(); } });
    const note = (x, y, c) => group(at(ball(0.27, c, 1.2, 0.9, 0.7), x, y, 0.3, 0, 0, 0.35), at(cyl(0.05, 0.05, 1.3, c), x + 0.28, y + 0.66, 0.3));
    return group(at(group(panel(2.9, 3.7, 0.08, t), note(-0.65, 0.05, C.coral), note(0.4, 0.3, C.coral), at(box(1.15, 0.22, 0.14, C.coral, 0.04), 0.15, 1.5, 0.3, 0, 0, 0.235), note(0.75, -1.35, C.violet)), 0, 1.9, 0, -0.14), at(box(3.3, 0.16, 0.7, C.ink, 0.05), 0, 0.1, 0.3));
  },
  gallery() {
    const t = paint(560, 420, (c) => { c.fillStyle = '#fff1dc'; c.fillRect(0, 0, 560, 420); [['#63b8ff', 150, 160, 110], ['#ff6b4a', 300, 250, 120], ['#ffc531', 420, 130, 80]].forEach(([q, x, y, r]) => { c.fillStyle = q; c.globalAlpha = 0.92; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); c.globalAlpha = 1; c.strokeStyle = '#26304a'; c.lineWidth = 14; c.beginPath(); c.moveTo(60, 330); c.bezierCurveTo(180, 200, 300, 400, 500, 260); c.stroke(); });
    const g = group(at(box(3.2, 2.5, 0.22, metal(C.gold, 0.3), 0.06), 0, 2.6), at(panel(2.8, 2.1, 0.06, t), 0, 2.6, 0.12), at(box(2.6, 0.16, 0.5, C.wood, 0.05), 0, 1.25, 0.1)); for (const x of [-1, 1]) g.add(at(cyl(0.09, 0.09, 4.4, C.wood), x * 0.62, 2.1, -0.18, 0.05, 0, x * 0.2)); g.add(at(cyl(0.09, 0.09, 3.9, C.wood), 0, 1.75, -0.85, 0.38)); return g;
  },
  comic() {
    const bubble = (w, h, c, dir) => { const s = new T.Shape(); s.absellipse(0, 0, w, h, 0, PI * 2); return group(slab(s, 0.3, c, 0.08), at(slab(shape([[-0.35, 0], [0.35, 0], [dir * 0.75, -0.95]]), 0.3, c, 0.05), dir * w * 0.45, -h * 0.72)); };
    return group(at(group(bubble(1.55, 1.05, C.white, -1), ...[-0.6, 0, 0.6].map((x) => at(ball(0.2, C.ink), x, 0, 0.36))), -0.55, 2.55, 0), at(group(bubble(1.15, 0.8, C.yellow, 1), at(box(0.2, 0.7, 0.16, C.coral, 0.08), 0, 0.14, 0.42), at(ball(0.13, C.coral), 0, -0.42, 0.42)), 1.1, 1.15, 0.65));
  },
  stage() {
    const g = group(at(box(4.2, 0.4, 2, C.wood, 0.06), 0, 0.2), at(box(4, 3, 0.1, C.ink, 0.03), 0, 1.9, -0.7), at(box(4.3, 0.5, 0.6, C.coral, 0.12), 0, 3.3, 0.1)); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) g.add(at(cyl(0.2, 0.24, 2.9, C.coral), x * (2 - i * 0.29), 1.8, 0.05 + (i % 2) * 0.16)); for (let i = 0; i < 7; i++) g.add(at(ball(0.3, C.coral, 1, 0.8, 0.8), -1.8 + i * 0.6, 3.0, 0.2));
    g.add(at(star(0.55, 0.48, 0.2, metal(C.gold)), 0, 1.45, 0.2), at(cyl(0.4, 0.5, 0.35, C.violet), 0, 0.55, 0.2)); return g;
  },
  puzzle() {
    const s = new T.Shape(), k = 0.42; s.moveTo(-1, -1); s.lineTo(-0.25, -1); s.absarc(0, -0.78, k * 0.8, PI * 1.25, PI * 1.75, true); s.lineTo(1, -1); s.lineTo(1, -0.25); s.absarc(1.24, 0, k * 0.8, PI * 1.25, PI * 0.75, false); s.lineTo(1, 1); s.lineTo(0.25, 1); s.absarc(0, 1.24, k * 0.8, -PI * 0.25, PI * 1.25, false); s.lineTo(-1, 1); s.lineTo(-1, 0.25); s.absarc(-0.78, 0, k * 0.8, PI * 0.75, PI * 1.25, true); s.closePath();
    return group(at(slab(s, 0.5, C.mint, 0.08), -0.55, 1.3, 0, 0, 0, 0.12), at(slab(s, 0.5, C.coral, 0.08), 1.5, 2.2, -0.45, 0, 0, -0.35));
  },
  heart() { const s = new T.Shape(); s.moveTo(0, -1.35); s.bezierCurveTo(-2.1, 0.05, -1.55, 1.5, -0.7, 1.4); s.bezierCurveTo(-0.3, 1.35, -0.05, 1.05, 0, 0.75); s.bezierCurveTo(0.05, 1.05, 0.3, 1.35, 0.7, 1.4); s.bezierCurveTo(1.55, 1.5, 2.1, 0.05, 0, -1.35); return group(at(mesh(new T.ExtrudeGeometry(s, { depth: 0.35, bevelSize: 0.26, bevelThickness: 0.3, bevelSegments: 14, curveSegments: 50 }), mat(C.coral, { roughness: 0.2, clearcoat: 1 })), 0, 1.7)); },
  lessons() {
    const g = group(at(cyl(0.95, 1.05, 0.95, C.ink), 0, 0.5), at(box(3, 0.18, 3, C.ink, 0.05), 0, 1.08, 0, 0, PI / 4), at(cyl(0.17, 0.17, 0.12, C.yellow), 0, 1.22), tube([[0, 1.25, 0], [0.9, 1.25, 0.55], [1.5, 1.2, 0.95], [1.62, 0.95, 1.02], [1.62, 0.35, 1.02]], 0.05, C.yellow), at(cone(0.2, 0.7, C.yellow), 1.62, 0.1, 1.02), at(ball(0.14, C.coral), 1.62, 0.45, 1.02), at(ring(1.04, 0.06, C.coral), 0, 0.12, 0, HALF)); return group(at(g, 0, 0.3, 0, 0.22, 0.2));
  },
  fish() {
    const fin = (points, c) => at(slab(shape(points), 0.1, c, 0.05), 0, 0, -0.05), g = group(ball(1, C.coral, 1.45, 1, 0.62), at(ring(0.86, 0.13, C.white), 0.55, 0, 0, 0, HALF), at(ring(0.9, 0.13, C.white), -0.45, 0, 0, 0, HALF)); g.children[1].scale.x = g.children[2].scale.x = 0.64;
    g.add(at(fin([[0, 0], [-0.95, 0.85], [-0.75, 0], [-0.95, -0.85]], C.yellow), -1.25, 0), at(fin([[-0.75, 0], [0.55, 0], [-0.5, 0.65]], C.yellow), 0, 0.88), at(fin([[-0.4, 0], [0.3, 0], [-0.35, -0.5]], C.yellow), 0, -0.88), at(fin([[0, 0.2], [-0.7, 0.35], [-0.6, -0.25]], C.yellow), 0.15, -0.15, 0.62, 0, -0.35)); for (const z of [-1, 1]) g.add(at(ball(0.2, C.white), 0.98, 0.25, z * 0.4), at(ball(0.11, C.ink), 1.07, 0.27, z * 0.54)); [[1.9, 0.9, 0.16], [2.1, 1.35, 0.11], [1.75, 1.6, 0.08]].forEach(([x, y, r]) => g.add(at(ball(r, mat(0xcfeaff, { roughness: 0.05, clearcoat: 1 })), x, y))); return group(at(g, 0, 1.6));
  },
  map() {
    const W = 900, t = (i) => paint(300, 560, (c) => { c.translate(-i * 300, 0); c.fillStyle = '#bff0d8'; c.fillRect(0, 0, W, 560); c.fillStyle = '#63b8ff'; c.beginPath(); c.moveTo(0, 60); c.bezierCurveTo(250, 160, 380, -40, 520, 0); c.lineTo(0, 0); c.fill(); c.beginPath(); c.arc(760, 470, 130, 0, 7); c.fill(); c.strokeStyle = '#ff6b4a'; c.lineWidth = 18; c.setLineDash([40, 26]); c.beginPath(); c.moveTo(90, 460); c.bezierCurveTo(260, 200, 480, 520, 740, 190); c.stroke(); }), g = group();
    for (let i = 0; i < 3; i++) g.add(at(panel(1.3, 0.06, 2.3, t(i), C.white, 2), (i - 1) * 1.25, 0.22, 0, 0, 0, i % 2 ? -0.28 : 0.28)); g.add(at(group(at(ball(0.42, C.coral), 0, 1.25), at(cone(0.38, 0.95, C.coral), 0, 0.62, 0, PI), at(ball(0.18, C.white), 0, 1.3, 0.32)), 1.0, 0.25, -0.35), at(cyl(0.16, 0.16, 0.08, C.blue), -1.35, 0.25, 0.75)); return group(at(g, 0, 0.3, 0, 0.35));
  },
  quiz() {
    const row = (y, c, ok) => group(at(box(0.5, 0.5, 0.14, c, 0.08), -0.75, y, 0.12), at(box(1.25, 0.16, 0.06, C.steel, 0.03), 0.35, y, 0.08), ...(ok ? [at(box(0.12, 0.2, 0.08, C.white, 0.02), -0.84, y - 0.04, 0.22, 0, 0, 0.75), at(box(0.12, 0.36, 0.08, C.white, 0.02), -0.7, y + 0.02, 0.22, 0, 0, -0.65)] : []));
    return group(at(group(box(2.8, 3.6, 0.16, C.wood, 0.08), at(box(2.45, 3.1, 0.08, C.white, 0.03), 0, -0.12, 0.08), at(box(1.1, 0.4, 0.26, metal(C.steel, 0.3), 0.08), 0, 1.68, 0.12), row(0.85, C.green, true), row(0.0, C.green, true), row(-0.85, C.yellow, false)), -0.2, 1.85, 0, -0.16), at(pencil(1.7), 1.45, 1.35, 0.7, 0.15, 0, -0.35));
  },
  clapper() {
    const stripes = (w, h) => panel(3.4, h, 0.3, paint(w, 64, (c) => { c.fillStyle = '#26304a'; c.fillRect(0, 0, w, 64); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(i * 120 + 20, 64); c.lineTo(i * 120 + 75, 0); c.lineTo(i * 120 + 130, 0); c.lineTo(i * 120 + 75, 64); c.fill(); } }), C.ink);
    const arm = group(at(stripes(680, 0.5), 1.7, 0.25)); return group(at(box(3.4, 2.2, 0.3, C.ink, 0.05), 0, 1.1), at(stripes(680, 0.48), 0, 2.45), at(arm, -1.7, 2.75, 0, 0, 0, 0.36), at(ball(0.14, metal(C.gold)), -1.55, 2.72, 0.2), at(slab(shape([[-0.42, -0.55], [0.6, 0], [-0.42, 0.55]]), 0.12, C.coral, 0.06), 0, 1.1, 0.16));
  },
  rocket() {
    const g = group(lathe([[0.42, 0], [0.72, 0.5], [0.85, 1.3], [0.72, 2.2], [0.36, 2.95], [0, 3.35]], C.white), at(lathe([[0.62, 0], [0.36, 0.55], [0.0, 0.98]], C.coral), 0, 2.4), at(cyl(0.3, 0.42, 0.3, metal(C.steel, 0.3)), 0, -0.1), at(ring(0.34, 0.09, C.yellow), 0, 1.7, 0.78), at(ball(0.32, mat(C.sky, { roughness: 0.05, clearcoat: 1 }), 1, 1, 0.4), 0, 1.7, 0.74), at(cone(0.34, 1.0, mat(C.yellow, { emissive: C.yellow, emissiveIntensity: 0.6 })), 0, -0.75, 0, PI), at(cone(0.2, 0.6, mat(C.coral, { emissive: C.coral, emissiveIntensity: 0.6 })), 0, -0.55, 0.2, PI)); for (let i = 0; i < 3; i++) g.add(at(group(at(slab(shape([[0.6, 0.1], [1.35, -0.35], [1.3, 0.35], [0.78, 1.15]]), 0.12, C.coral, 0.04), 0, 0, -0.06)), 0, 0, 0, 0, HALF * -1 + i * PI * 2 / 3 + 0.5)); return group(at(g, 0, 1.6, 0, 0, 0, -0.4));
  },
  goggles() {
    const strap = tube([[-1.4, 0, 0], [-1.5, 0.1, -1.0], [-0.9, 0.2, -1.9], [0, 0.22, -2.1], [0.9, 0.2, -1.9], [1.5, 0.1, -1.0], [1.4, 0, 0]], 0.13, C.ink); strap.scale.y = 1.8;
    const g = group(box(3, 1.55, 1.2, C.white, 0.42), at(box(2.6, 1.15, 0.3, mat(C.ink, { roughness: 0.05, clearcoat: 1 }), 0.14), 0, 0, 0.55), at(box(2.7, 1.2, 0.4, C.steel, 0.15), 0, 0, -0.55), strap); for (const x of [-1, 1]) g.add(at(ball(0.13, mat(C.mint, { emissive: C.mint, emissiveIntensity: 0.7 })), x * 0.85, 0.2, 0.7)); return group(at(g, 0, 1.1));
  },
  /* The buttons and signposts around the tools */
  start: () => group(at(star(1.5, 0.52, 0.55, C.yellow), 0, 1.4)),
  recent() { const g = group(at(cyl(1.5, 1.5, 0.45, C.coral), 0, 0, 0, HALF), at(cyl(1.24, 1.24, 0.5, C.white), 0, 0, 0, HALF), at(box(0.13, 0.9, 0.08, C.ink, 0.04), 0, 0.38, 0.3), at(box(0.7, 0.13, 0.08, C.ink, 0.04), 0.3, 0, 0.3), at(ball(0.13, C.coral), 0, 0, 0.31)); for (let i = 0; i < 12; i++) g.add(at(box(0.07, i % 3 ? 0.13 : 0.24, 0.05, C.ink, 0.02), Math.sin(i * PI / 6) * 1.02, Math.cos(i * PI / 6) * 1.02, 0.26, 0, 0, -i * PI / 6)); return group(at(g, 0, 1.5)); },
  search: () => group(at(group(at(ring(1, 0.17, C.coral), 0, 0), at(cyl(0.98, 0.98, 0.08, mat(0xbfe6ff, { roughness: 0.05, clearcoat: 1 })), 0, 0, 0, HALF), at(cyl(0.15, 0.15, 0.4, metal(C.steel)), 0, -1.3), at(cyl(0.2, 0.23, 1.2, C.ink), 0, -2.0)), 0, 2.2, 0, -0.1, 0, 0.7)),
  make() {
    const hammer = group(at(cyl(0.13, 0.16, 2.8, C.wood), 0, 0), at(cyl(0.34, 0.34, 0.62, metal(C.steel, 0.3)), -0.5, 1.45, 0, 0, 0, HALF), at(box(0.7, 0.44, 0.44, metal(C.steel, 0.3), 0.08), 0.05, 1.45), at(cone(0.24, 0.75, metal(C.steel, 0.3), 4), 0.7, 1.45, 0, 0, 0, -HALF), at(cyl(0.19, 0.2, 1.1, C.coral), 0, -0.95));
    const s = new T.Shape(); s.absarc(0, 0, 0.62, 2.1, PI + 0 - 5.24 + PI * 2 + 0.0, false); s.lineTo(0.22, 0.1); s.lineTo(0, -0.14); s.lineTo(-0.22, 0.1); s.closePath(); const wrench = group(at(slab(s, 0.22, metal(C.sky, 0.35), 0.03), 0, 1.35, -0.11), at(box(0.36, 2.4, 0.22, metal(C.sky, 0.35), 0.06), 0, -0.2), at(ring(0.3, 0.14, metal(C.sky, 0.35)), 0, -1.55));
    return group(at(hammer, 0, 1.6, 0.25, 0, 0, 0.65), at(wrench, 0, 1.6, -0.25, 0, 0, -0.65));
  },
  path() {
    const g = group(at(cyl(1.6, 1.6, 0.4, metal(C.gold, 0.25)), 0, 0, 0, HALF), at(cyl(1.36, 1.36, 0.46, C.cream), 0, 0, 0, HALF), at(ring(0.26, 0.08, metal(C.gold, 0.25)), 0, 1.85), at(star(1.05, 0.24, 0.03, C.sky, 4), 0, 0, 0.24)); g.add(at(group(at(cone(0.24, 1.05, C.coral, 4), 0, 0.52), at(cone(0.24, 1.05, C.ink, 4), 0, -0.52, 0, 0, 0, PI), at(ball(0.14, metal(C.gold)), 0, 0, 0.2)), 0, 0, 0.42, 0, 0, -0.6)); return group(at(g, 0, 1.6, 0, -0.3));
  },
  idea() {
    const g = group(at(lathe([[0, 3.3], [0.75, 3.12], [1.15, 2.5], [1.05, 1.9], [0.62, 1.35], [0.5, 1.0]], mat(C.yellow, { emissive: C.yellow, emissiveIntensity: 0.25, roughness: 0.12, clearcoat: 1 })), 0, 0)); for (let i = 0; i < 3; i++) g.add(at(ring(0.45 - i * 0.03, 0.1, metal(C.steel, 0.3)), 0, 0.85 - i * 0.22, 0, HALF)); g.add(at(cyl(0.44, 0.36, 0.75, metal(C.steel, 0.3)), 0, 0.62), at(ball(0.25, C.ink, 1, 0.7, 1), 0, 0.2)); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.72; g.add(at(mesh(new T.CapsuleGeometry(0.075, 0.35, 8, 16), mat(C.coral)), Math.sin(a) * 1.8, 2.35 + Math.cos(a) * 1.65, 0, 0, 0, -a)); } return g;
  }
};
