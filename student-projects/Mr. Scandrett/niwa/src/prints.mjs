/* prints.mjs: Japanese models to 3D print, built as real solids with the site's Manifold kernel (pure: no page, no Three.js).
 * Millimetres, Z up, sitting on the print bed. build(kernel, id, options) → { positions, size, grams, parts } or an Error. */
import { ring } from './fruit.mjs';
import { bounds, placeOnBed, signedVolume, writeBinaryStl } from '../../../../assets/js/fab-io.mjs';
import { grow } from './skeleton.mjs';

const TAU = Math.PI * 2, PLA = 1.24;   // g/cm³
export const PRINTS = {
  lantern: { name: 'Stone lantern', jp: '石灯籠', romaji: 'ishidōrō', height: 120, support: 'Needs supports under the roof.', about: 'Stone lanterns first lit the way to Buddhist temples, then tea gardens. From the ground up, the parts stand for earth, water, fire, wind and spirit. A battery tea light fits in the 100% size.' },
  torii: { name: 'Torii gate', jp: '鳥居', romaji: 'torii', height: 100, support: 'Prints lying on its back. No supports.', about: 'A torii marks the line between the everyday world and a Shintō shrine. The top beam curves up at the ends, and a second beam ties the posts together.' },
  daruma: { name: 'Daruma', jp: '達磨', romaji: 'daruma', height: 70, support: 'No supports.', about: 'Paint in one eye when you set a goal and the other when you reach it. The round, heavy base means it gets up again: “fall seven times, stand up eight”.' },
  kokeshi: { name: 'Kokeshi doll', jp: 'こけし', romaji: 'kokeshi', height: 90, support: 'No supports.', about: 'Woodturners in the hot-spring towns of northern Japan made these from scraps in the 1800s. Each village has its own face and pattern, so paint yours.' },
  asanoha: { name: 'Kumiko coaster', jp: '麻の葉', romaji: 'asanoha', height: 92, flat: true, support: 'No supports. Try wood-filled filament.', about: 'Kumiko is a lattice of thin wooden strips held together without nails. This is the hemp-leaf pattern. Hemp grows fast and straight, so it was put on babies’ clothes for luck.' },
  seigaiha: { name: 'Wave tile', jp: '青海波', romaji: 'seigaiha', height: 90, flat: true, support: 'No supports. Change filament at 3 mm for two colors.', about: 'Overlapping circles for a calm, endless sea. The pattern is more than a thousand years old in Japan, and wishes the viewer peace.' },
  tray: { name: 'Desk zen garden', jp: '箱庭', romaji: 'hakoniwa', height: 150, flat: true, support: 'No supports. Add fine sand and three pebbles.', about: 'A karesansui for your desk. Hakoniwa, gardens in a box, were a popular pastime in the Edo period. Print the rake too.' },
  rake: { name: 'Sand rake', jp: '熊手', romaji: 'kumade', height: 95, flat: true, support: 'No supports. Prints flat.', about: 'Goes with the desk garden. The name means “bear’s paw”. Big decorated ones are sold for luck in November.' },
  pot: { name: 'Bonsai pot', jp: '盆', romaji: 'bon', height: 110, flat: true, support: 'No supports. Use PETG if it will hold water.', about: 'Shallow, with feet and two drainage holes, so water never sits round the roots. Cover the holes with mesh before you plant.' },
  pagoda: { name: 'Five-storey pagoda', jp: '五重塔', romaji: 'gojūnotō', height: 140, support: 'Needs supports under the eaves, or print slowly with a fan.', about: 'Wooden pagodas have stood through more than a thousand years of earthquakes. The floors are not nailed to each other, so they sway in turn. Tokyo’s Skytree tower borrowed the idea.' },
  moldSquare: { name: 'Square fruit mold', jp: '四角', romaji: 'shikaku', height: 104, mold: 'square', support: 'No supports. Print it twice and turn one over to close the box. Clear PETG, 5 walls.', about: 'One half of a box for a small watermelon or pumpkin. Put it on when the fruit is the size of an egg, with the stem through the slot, and bolt it shut. Growing fruit pushes very hard: farmers use tempered glass and steel.' },
  moldHeart: { name: 'Heart fruit mold', jp: 'ハート型', romaji: 'hāto-gata', height: 110, mold: 'heart', support: 'No supports: it prints standing up. Clear PETG lets the light in.', about: 'For a real cucumber. Snap the two halves apart, close them round a thumb-sized cucumber on the vine, and bolt or zip-tie them. Pick it when it fills the tube, then wash it and slice it. It splits at its widest line, so the fruit comes out.' },
  moldStar: { name: 'Star fruit mold', jp: '星型', romaji: 'hoshi-gata', height: 110, mold: 'star', support: 'No supports: it prints standing up. Clear PETG lets the light in.', about: 'Star slices for a bento. It works like the heart mold, on a cucumber. Make it bigger for a small squash, and smaller if your cucumbers are thin.' },
  mine: { name: 'Your bonsai', jp: '私の盆栽', romaji: 'watashi no bonsai', height: 110, support: 'Needs tree supports.', about: 'The tree on your shelf, just as it stands now: its style, its thickness and its overgrown branches.' },
};

export function shapes(kernel) {
  const { Manifold: M, CrossSection: CS } = kernel, bin = [], keep = (o) => (bin.push(o), o);
  const s = {
    box: (x, y, z, at = [0, 0, 0]) => keep(keep(M.cube([x, y, z], true)).translate(at)),
    tube: (r0, r1, h, at = [0, 0, 0], n = 48) => keep(keep(M.cylinder(h, r0, r1, n, true)).translate(at)),
    ball: (r, at = [0, 0, 0], n = 40, scale = [1, 1, 1]) => keep(keep(keep(M.sphere(r, n)).scale(scale)).translate(at)),
    /* A spun shape from [radius, height] points, bottom to top, smoothed between them. */
    lathe: (pts, n = 72) => keep(M.revolve(keep(new CS([[...pts.map(([r, z]) => [Math.max(r, 0), z]), [0, pts.at(-1)[1]], [0, pts[0][1]]]])), n)),
    sheet: (rings, h, at = [0, 0, 0]) => keep(keep(M.extrude(keep(new CS(rings, 'EvenOdd')), h)).translate(at)),
    /* Flat shapes are joined in the plane first, so strips that cross leave no slivers. Every ring runs the same way round. */
    flat: (rings) => keep(new CS(rings.map(ccw), 'NonZero')), less: (a, b) => keep(a.subtract(b)), plus: (list) => keep(CS.union(list)), inFlat: (a, b) => keep(a.intersect(b)),
    grow: (flat, by) => keep(flat.offset(by, 'Round')),
    raise: (flat, h, z = 0) => keep(keep(M.extrude(flat, h)).translate([0, 0, z])),
    hull: (points) => keep(M.hull(points)),
    join: (list) => keep(M.union(list)), cut: (a, list) => keep(M.difference([a, ...list])), both: (a, b) => keep(M.intersection([a, b])),
    turn: (o, r) => keep(o.rotate(r)), move: (o, t) => keep(o.translate(t)), scale: (o, k) => keep(o.scale(k)),
    bin,
  };
  /* A roof with lifted corners, as one closed skin: rings from the eaves (k = 0) up to a small flat top, outside and inside. */
  s.roof = (half, rise, z, { sides = 4, top = 0.16, lift = 0.16, thick = 3 } = {}) => {
    const K = 8, n = sides * 8, wedge = TAU / sides, xyz = [], tri = [];
    for (const up of [thick, 0]) for (let k = 0; k <= K; k++) for (let j = 0; j < n; j++) {
      const f = k / K, a = j / n * TAU, off = (a % wedge) - wedge / 2, corner = Math.abs(off) / (wedge / 2), r = half * (1 - (1 - top) * f) * Math.cos(wedge / 2) / Math.cos(off);   // corners at 0, wedge, 2 wedge…
      xyz.push(Math.cos(a + wedge / 2) * r, Math.sin(a + wedge / 2) * r, z + rise * f ** 1.45 + lift * half * corner ** 3 * (1 - f) ** 2 + up);
    }
    const at = (side, k, j) => side * (K + 1) * n + k * n + (j % n), quad = (a, b, c, d) => tri.push(a, b, c, a, c, d);
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < K; k++) { quad(at(0, k, j), at(0, k, j + 1), at(0, k + 1, j + 1), at(0, k + 1, j)); quad(at(1, k, j), at(1, k + 1, j), at(1, k + 1, j + 1), at(1, k, j + 1)); }
      quad(at(1, 0, j), at(1, 0, j + 1), at(0, 0, j + 1), at(0, 0, j));
    }
    const a = xyz.length / 3; xyz.push(0, 0, z + rise * 1.12 + thick, 0, 0, z + rise * 1.12);
    for (let j = 0; j < n; j++) tri.push(at(0, K, j), at(0, K, j + 1), a, at(1, K, j + 1), at(1, K, j), a + 1);
    return keep(new M(new kernel.Mesh({ numProp: 3, vertProperties: Float32Array.from(xyz), triVerts: Uint32Array.from(tri) })));
  };
  s.rod = (a, b, ra, rb = ra, n = 10) => s.hull([...ball(a, ra, n), ...ball(b, rb, n)]);
  s.free = () => { for (const o of bin.splice(0).reverse()) o.delete(); };
  return s;
}
const ball = (c, r, n) => { const out = []; for (let i = 0; i <= n / 2; i++) { const e = (i / (n / 2) - 0.5) * Math.PI; for (let j = 0; j < n; j++) out.push([c[0] + r * Math.cos(e) * Math.cos(j / n * TAU), c[1] + r * Math.cos(e) * Math.sin(j / n * TAU), c[2] + r * Math.sin(e)]); } return out; };
const ccw = (ring) => (ring.reduce((n, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return n + x * v - u * y; }, 0) < 0 ? [...ring].reverse() : ring);
const poly = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU + turn) * r, Math.sin(i / n * TAU + turn) * r]);
const bar = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), x = -dy / l * w / 2, y = dx / l * w / 2; return [[a[0] + x, a[1] + y], [a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y]]; };
const round = (w, h, r, n = 8) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: n + 1 }, (_, i) => { const a = (q + i / n) * Math.PI / 2; return [sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]; }));

/* Every model at its 100% size. */
const MAKE = {
  lantern(s) {
    const six = (r0, r1, h, z) => s.tube(r0, r1, h, [0, 0, z + h / 2], 6), fire = s.cut(six(21, 21, 30, 66), [six(16.5, 16.5, 27, 65), s.box(60, 13, 17, [0, 0, 80]), s.turn(s.box(60, 13, 17, [0, 0, 80]), [0, 0, 60]), s.turn(s.box(60, 13, 17, [0, 0, 80]), [0, 0, 120])]);
    return s.join([six(33, 31, 7, 0), six(28, 20, 7, 6.9), s.tube(11, 11, 42, [0, 0, 34]), s.tube(13, 13, 5, [0, 0, 34]), six(15, 29, 11, 53), six(29, 29, 4, 63.5), fire, s.turn(s.tube(22, 9.3, 15, [0, 0, 102.9], 30), [0, 0, 5]), s.roof(41, 15, 94, { sides: 6, top: 0.2, lift: 0.14, thick: 4 }), s.turn(s.tube(9.1, 6, 8, [0, 0, 113.7], 38), [0, 0, 3]), s.ball(8, [0, 0, 121], 32, [1, 1, 1.05]), s.tube(5, 0.6, 8, [0, 0, 130], 32)]);
  },
  torii(s) {
    const beam = (w, h, d, y, curve) => s.join(Array.from({ length: 24 }, (_, i) => { const at = (k) => { const x = (k / 24 - 0.5) * w; return [x, y + curve * (2 * x / w) ** 2]; }, [a, b] = [at(i), at(i + 1)]; return s.hull([a, b].flatMap(([x, z]) => [[x, z, 0], [x, z + h, 0], [x, z, d], [x, z + h, d]])); }));
    const post = (side) => s.both(s.hull([...ring3([side * 37, 0], 5.6), ...ring3([side * 32, 90], 4.8)]), s.box(200, 260, 40, [0, 0, 20]));
    return s.join([post(-1), post(1), s.box(14, 6, 11, [-37, 3, 5.5]), s.box(14, 6, 11, [37, 3, 5.5]), beam(104, 6, 10.5, 88, 5), beam(112, 4, 12.5, 93.5, 6.5), s.box(84, 6, 7, [0, 71, 3.5]), s.box(8, 15, 6, [0, 81, 3])]);
    function ring3([x, y], r) { return Array.from({ length: 28 }, (_, i) => [x + Math.cos(i / 28 * TAU) * r, y, 4.6 + Math.sin(i / 28 * TAU) * r]); }
  },
  daruma(s) {
    const body = s.lathe(Array.from({ length: 41 }, (_, i) => { const t = i / 40, z = t * 70, r = 31 * Math.sin(Math.PI * Math.min(1, 0.17 + 0.83 * t)) ** 0.72 * (1 - 0.12 * t); return [i === 40 ? 0 : Math.max(r, 0.01), z]; }), 96);
    const front = -27, eye = (x) => [s.cut(s.turn(s.tube(6.6, 6.6, 30, [0, 0, 0], 40), [90, 0, 0]), [s.turn(s.tube(4.9, 4.9, 40, [0, 0, 0], 40), [90, 0, 0])])].map((o) => s.move(o, [x, front + 11.5, 47]))[0];
    const face = s.scale(s.move(s.turn(s.tube(17, 17, 34, [0, 0, 0], 48), [90, 0, 0]), [0, -24, 0]), [1.18, 1, 0.82]);
    const brow = (x) => s.hull([[x * 3, -40, 54.5], [x * 15, -40, 59], [x * 15, -40, 55.8], [x * 3, -40, 52.5], [x * 3, -14, 54.5], [x * 15, -14, 59], [x * 15, -14, 55.8], [x * 3, -14, 52.5]]);
    const skin = s.scale(s.move(body, [0, 0, 0]), [1.035, 1.035, 1.0]), inner = s.scale(body, [0.95, 0.95, 1]);
    const hollow = s.cut(body, [s.cut(s.move(face, [0, 0, 47]), [inner])]), onFace = s.both(s.join([eye(-9), eye(9), brow(-1), brow(1), s.box(7, 30, 2, [0, -25, 37])]), s.cut(s.scale(body, [0.995, 0.995, 1]), []));
    const folds = [0, 1, 2].map((i) => s.both(s.turn(s.cut(s.tube(17 - i * 5, 17 - i * 5, 60, [0, 0, 0], 48), [s.tube(15.4 - i * 5, 15.4 - i * 5, 70, [0, 0, 0], 48)]), [90, 0, 0]), s.box(80, 80, 40, [0, 0, -14])));
    return s.join([hollow, onFace, s.both(s.join(folds.map((o) => s.move(o, [0, -30, 27]))), skin)]);
  },
  kokeshi(s) {
    const body = s.lathe([[14, 0], [15.6, 1.5], [16, 8], [14.6, 24], [12.6, 40], [11.4, 50], [10.6, 55], [7, 59.5], [6.2, 61]]), head = s.ball(17, [0, 0, 74], 72, [1, 1, 0.97]);
    const cap = s.both(s.ball(18, [0, 0.9, 74.8], 72, [1, 1, 0.98]), s.join([s.box(60, 60, 30, [0, 0, 96]), s.box(60, 30, 40, [0, 19, 78])]));
    const rings = [6, 9, 44, 47].map((z) => s.cut(s.tube(20, 20, 1.1, [0, 0, z], 72), [s.tube(z < 20 ? 15.3 : 11.5, z < 20 ? 15.3 : 11.3, 2, [0, 0, z], 72)]));
    const nose = s.ball(1.5, [0, -16.9, 73], 20, [0.8, 1, 1.5]), eye = (x) => s.both(s.move(s.scale(s.ball(3, [0, 0, 0], 24), [1, 1, 0.34]), [x, -15.9, 76.2]), s.ball(17.7, [0, 0, 74], 60, [1, 1, 0.97]));
    return s.cut(s.join([body, head, cap, s.ball(4.2, [0, 1, 92.4], 30), nose, eye(-6), eye(6)]), rings);
  },
  asanoha(s) {
    const H = 44, h = 5, w = 1.7, tri = [], out = [], step = H / 2, pt = (a, b) => [(a + b / 2) * step, b * step * Math.sqrt(3) / 2];
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) tri.push([pt(a, b), pt(a + 1, b), pt(a, b + 1)], [pt(a + 1, b), pt(a + 1, b + 1), pt(a, b + 1)]);
    for (const t of tri) { const c = [0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3); if (Math.hypot(...c) > H) continue; t.forEach((p, i) => { const q = t[(i + 1) % 3]; if (Math.hypot(...p) < H + 1 && Math.hypot(...q) < H + 1) out.push(bar(p, q, w)); out.push(bar(p, c, w)); }); }
    const frame = s.less(s.flat([poly(6, H + 2)]), s.flat([poly(6, H - 2.4)]));
    return s.join([s.raise(s.inFlat(s.flat([...out, ...tri.flat().map((p) => poly(12, 1.5).map(([x, y]) => [x + p[0], y + p[1]]))]), s.flat([poly(6, H)])), h), s.raise(frame, h + 1)]);
  },
  seigaiha(s) {
    const r = 15, rows = [], disc = (x, y, a) => s.flat([poly(48, a, 0.03).map(([u, v]) => [x + u, y + v])]);
    // Each wave hides part of the ones behind it: cut away whatever the next rows down will cover.
    for (let j = 0; j < 14; j++) for (let i = -4; i <= 4; i++) rows.push({ x: (i + (j % 2) / 2) * 2 * r, y: 52 - j * r / 2, j });
    const waves = rows.map(({ x, y, j }) => {
      const bands = s.plus([[r - 0.4, r - 2], [r - 4.6, r - 6.6], [r - 9.2, r - 11.2]].map(([a, b]) => s.less(disc(x, y, a), disc(x, y, b)))), hide = rows.filter((o) => o.j > j && o.j <= j + 3 && Math.hypot(o.x - x, o.y - y) < 2 * r).map((o) => disc(o.x, o.y, r + 0.4));
      return hide.length ? s.less(bands, s.plus(hide)) : bands;
    });
    const edge = s.flat([round(90, 90, 7)]), inside = s.flat([round(85.4, 85.4, 5.2)]);
    return s.join([s.raise(edge, 3), s.raise(s.inFlat(s.plus(waves), s.flat([round(86, 86, 5.5)])), 2.2, 2.9), s.raise(s.less(edge, inside), 2.3, 2.9)]);
  },
  tray(s) {
    const feet = [-1, 1].flatMap((x) => [-1, 1].map((y) => s.box(16, 16, 5, [x * 62, y * 36, 2.5])));
    return s.join([s.cut(s.sheet([round(150, 96, 6)], 17, [0, 0, 4]), [s.sheet([round(143, 89, 4)], 30, [0, 0, 7])]), ...feet]);
  },
  rake(s) {
    const teeth = Array.from({ length: 7 }, (_, i) => { const x = (i - 3) * 5.5; return s.hull([[x - 1.3, 0, 0], [x + 1.3, 0, 0], [x - 0.8, -11, 0], [x + 0.8, -11, 0], [x - 1.3, 0, 3.4], [x + 1.3, 0, 3.4], [x - 0.8, -11, 3.4], [x + 0.8, -11, 3.4]]); });
    return s.join([...teeth, s.sheet([round(38, 6, 2)], 3.4, [0, 2, 0]), s.sheet([round(5, 82, 2.4)], 3.4, [0, 43, 0]), ...[-1, 1].map((x) => s.sheet([bar([x * 14, 3], [0, 20], 2.6)], 3.4))]);
  },
  pot(s) {
    const at = (w, d, r, z, h) => s.sheet([round(w, d, r)], h, [0, 0, z]), wall = s.hull([...round(92, 62, 12).map((p) => [...p, 5]), ...round(104, 74, 15).map((p) => [...p, 36])]), hole = s.hull([...round(85, 55, 10).map((p) => [...p, 9]), ...round(98, 68, 13).map((p) => [...p, 42])]);
    const feet = [-1, 1].flatMap((x) => [-1, 1].map((y) => s.sheet([round(18, 14, 4)], 7, [x * 33, y * 20, 0])));
    return s.cut(s.join([wall, at(110, 80, 17, 33, 6), ...feet]), [hole, s.tube(6.5, 6.5, 30, [-22, 0, 8]), s.tube(6.5, 6.5, 30, [22, 0, 8])]);
  },
  pagoda(s) {
    const out = [s.box(62, 62, 5, [0, 0, 2.5]), s.box(54, 54, 4, [0, 0, 6.8])]; let z = 8.6;
    for (let i = 0; i < 5; i++) { const w = 36 - i * 3.6, half = 31 - i * 2.9, h = i ? 9.5 : 13; out.push(s.cut(s.box(w, w, h + 1, [0, 0, z + h / 2]), [0, 90].map((a) => s.turn(s.box(w * 0.26, w + 2, h * 0.62, [0, 0, z + h * 0.42]), [0, 0, a])).slice()), s.box(w * 0.8, w * 0.8, h + 1, [0, 0, z + h / 2])); z += h; out.push(s.hull([[w / 2 - 0.3, z - 1], [w * 0.3, z + 9.6]].flatMap(([a, y]) => [[a, a, y], [-a, a, y], [-a, -a, y], [a, -a, y]]))); out.push(s.turn(s.roof(half * 1.16, 8.5, z, { sides: 4, top: 0.42, lift: 0.1, thick: 2.4 }), [0, 0, 0])); z += 10; }
    out.push(s.tube(2.1, 1.3, 27, [0, 0, z + 11], 20), ...[0, 1, 2, 3, 4].map((i) => s.tube(4.6 - i * 0.5, 4.6 - i * 0.5, 1.3, [0, 0, z + 5 + i * 3], 28)), s.ball(2.3, [0, 0, z + 24], 24));
    return s.join(out);
  },
  /* Half a box with one whole end. The second half, turned over, brings the other end. */
  moldSquare(s) {
    const IN = 100, W = 4, out = IN + W * 2, flange = (x) => s.box(12, 5, IN + W, [x * (out / 2 + 5), -2.5, (IN + W) / 2]);
    const wall = s.raise(s.less(s.flat([[[-out / 2, 0], [-out / 2, -out / 2], [out / 2, -out / 2], [out / 2, 0]]]), s.flat([round(IN, IN, 9)])), IN + W), end = s.sheet([round(out, out, 9)], W);
    const bolts = [-1, 1].flatMap((x) => [0.2, 0.5, 0.8].map((k) => s.turn(s.tube(2.3, 2.3, 40, [0, 0, 0], 20), [90, 0, 0])).map((o, i) => s.move(o, [x * (out / 2 + 6.4), 0, W + IN * [0.2, 0.5, 0.8][i]])));
    const air = [-1, 0, 1].flatMap((x) => [0.25, 0.5, 0.75].map((k) => s.move(s.turn(s.tube(3, 3, 20, [0, 0, 0], 20), [90, 0, 0]), [x * 28, -out / 2, W + IN * k])));
    return s.cut(s.join([wall, end, flange(-1), flange(1)]), [s.tube(11, 11, 20, [0, 0, 0]), s.box(14, out, 20, [0, out / 2, 0]), ...bolts, ...air]);
  },
  moldHeart: (s) => tube(s, 'heart', 0.394), moldStar: (s) => tube(s, 'star', 0.309),
  mine(s, tree = {}) {
    const k = 78, lift = tree.style === 'kengai' ? 52 : 20, body = grow({ ...tree, girth: (tree.girth || 1) * 1.25 }), up = ([x, y, z]) => [x * k, -z * k, y * k + lift], parts = [];
    for (const limb of [body.trunk, ...body.branches]) for (let i = 1; i < limb.length; i++) parts.push(s.rod(up(limb[i - 1].p), up(limb[i].p), Math.max(1.3, limb[i - 1].r * k), Math.max(1.2, limb[i].r * k)));
    body.pads.forEach((p, i) => { const g = 1 + 0.35 * (tree.shoots?.[i] ?? 0.2); for (let n = 0; n < 7; n++) { const a = n * 2.4 + i, d = n ? 0.58 : 0; parts.push(s.ball(1, up([p.p[0] + Math.cos(a) * p.size[0] * d, p.p[1] + (n ? 0 : p.size[1] * 0.25), p.p[2] + Math.sin(a) * p.size[2] * d]), 16, [p.size[0] * k * 0.56 * g, p.size[2] * k * 0.56 * g, Math.max(3, p.size[1] * k * 0.8 * g)])); } });
    const tall = lift - 1, deep = Math.min(tall, 19), pot = tree.style === 'kengai' ? s.hull([...round(34, 34, 5).map((p) => [...p, 0]), ...round(40, 40, 6).map((p) => [...p, tall + 2])]) : s.hull([...round(54, 38, 6).map((p) => [...p, 0]), ...round(62, 46, 8).map((p) => [...p, deep + 2])]);
    return s.join([pot, s.ball(1, [0, 0, tall + 1], 32, [15, 13, 4]), ...parts]);
  },
};

/* A tube in two halves, joined by two thin tabs you snap. It opens along `split`, where the outline is widest: split any other way, the fruit would be locked in. */
function tube(s, shape, split) {
  const R = 21, W = 3.2, L = 110, GAP = 6, line = ring(shape, 160, R), hole = s.flat([line]), y = split * R, wide = Math.max(...line.filter((p) => Math.abs(p[1] - y) < 1.5).map((p) => p[0])), shell = s.less(s.grow(hole, W), hole);
  const side = (up) => { const half = s.inFlat(shell, s.flat([bar([0, y], [0, y + up * 60], 160)])), ears = [-1, 1].map((x) => s.flat([bar([x * (wide + 1.2), y + up * 2], [x * (wide + W + 10), y + up * 2], 4)])); return s.raise(s.less(s.plus([half, ...ears]), hole), L); };
  const bolts = [-1, 1].flatMap((x) => [0.15, 0.5, 0.85].map((k) => s.move(s.turn(s.tube(2.2, 2.2, 80, [0, 0, 0], 20), [90, 0, 0]), [x * (wide + W + 5), y, L * k])));
  return s.join([s.cut(side(-1), bolts), s.move(s.cut(side(1), bolts), [0, GAP, 0]), ...[-1, 1].map((x) => s.box(2.4, GAP + 2, 1.2, [x * (wide + 8), y + GAP / 2, 0.6]))]);
}
/* `scale` is a percentage of the 100% size. The answer is one closed solid sitting on the bed. */
export function build(kernel, id, { scale = 100, tree } = {}) {
  if (!MAKE[id]) throw new Error('Unknown model.');
  if (!(scale >= 30 && scale <= 300)) throw new Error('Choose a size from 30% to 300%.');
  const s = shapes(kernel);
  try {
    let solid = s.scale(MAKE[id](s, tree), scale / 100); if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error('This model could not be built. Try another size.');
    // Overlapping leaf pads can close round a bubble of air. It is a separate, inside-out shell: leave it out.
    const shells = solid.decompose(); s.bin.push(...shells); const outer = shells.filter((p) => p.volume() > 0); if (outer.length === 1) [solid] = outer;
    const mesh = solid.getMesh(), raw = new Float32Array(mesh.triVerts.length * 3);
    mesh.triVerts.forEach((v, i) => { for (let k = 0; k < 3; k++) raw[i * 3 + k] = mesh.vertProperties[v * mesh.numProp + k]; });
    const positions = placeOnBed(raw);
    return { positions, size: bounds(positions).size, grams: signedVolume(positions) / 1000 * PLA, parts: outer.length };
  } finally { s.free(); }
}
export const stl = (made, name) => writeBinaryStl(made.positions, `Niwa ${name}; mm`);
