// The little 3D objects on the Model Studio hub, one per tool (tools.js has the home page's other tools). Each function returns a group, any size, standing on y = 0 or not:
// render.js centres and scales it. Drawn by scripts/build/build-model-studio-art.mjs; nothing here ships with the site.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = { cream: 0xfff1dc, white: 0xffffff, coral: 0xff6b4a, yellow: 0xffc531, sky: 0x63b8ff, blue: 0x2f6bff, mint: 0x6fe0b0, green: 0x2fae6b, pink: 0xff8fc0, violet: 0x8b63ff, ink: 0x26304a, wood: 0xc98a4e, dark: 0x8a5a30, clay: 0xd0714a, steel: 0xc9d2de, gold: 0xffc04d };
const mat = (color, more = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, ...more });
const metal = (color, roughness = 0.22) => mat(color, { metalness: 1, roughness, clearcoat: 0 });
const mesh = (g, m) => new T.Mesh(g, typeof m === 'number' ? mat(m) : m);
const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const group = (...parts) => { const g = new T.Group(); g.add(...parts); return g; };
const box = (w, h, d, m, r = 0.06) => mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);
const cyl = (r1, r2, h, m, n = 64) => mesh(new T.CylinderGeometry(r1, r2, h, n), m);
const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const b = mesh(new T.SphereGeometry(r, 64, 48), m); b.scale.set(sx, sy, sz); return b; };
const cone = (r, h, m, n = 64) => mesh(new T.ConeGeometry(r, h, n), m);
const ring = (r, t, m, arc = Math.PI * 2) => mesh(new T.TorusGeometry(r, t, 24, 96, arc), m);
const lathe = (points, m) => mesh(new T.LatheGeometry(new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y))).getPoints(90), 96), Object.assign(typeof m === 'number' ? mat(m) : m, { side: T.DoubleSide }));
const tube = (points, r, m, n = 90) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), n, r, 20), m);
const slab = (shape, depth, m, bevel = 0.04) => mesh(new T.ExtrudeGeometry(shape, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 40 }), m);
const paint = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const skin = (texture, more) => mat(0xffffff, { map: texture, ...more });

function gear(teeth, r, depth, m, hole = 0.3) {
  const s = new T.Shape(), step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) for (const [k, rad] of [[0, r], [0.16, r * 1.2], [0.4, r * 1.2], [0.56, r]]) {
    const a = (i + k) * step; s[i || k ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
  }
  const circle = (x, y, q) => { const p = new T.Path(); p.absarc(x, y, q, 0, Math.PI * 2, true); s.holes.push(p); };
  circle(0, 0, r * hole * 0.7);
  for (let i = 0; i < 6; i++) circle(Math.cos(i * Math.PI / 3) * r * 0.62, Math.sin(i * Math.PI / 3) * r * 0.62, r * 0.16);
  return slab(s, depth, m, 0.035);
}
function brick(nx, nz, color, h = 0.6) {
  const g = group(at(box(nx * 0.5 - 0.02, h, nz * 0.5 - 0.02, color, 0.03), 0, h / 2));
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) g.add(at(cyl(0.15, 0.15, 0.13, color, 32), (x - (nx - 1) / 2) * 0.5, h + 0.06, (z - (nz - 1) / 2) * 0.5));
  return g;
}

export { C, mat, metal, mesh, at, group, box, cyl, ball, cone, ring, lathe, tube, slab, paint, skin, brick };

export const MODELS = {
  workbench() {
    const s = new T.Shape(); s.moveTo(-1, -1); s.lineTo(1, -1); s.lineTo(1, 1); s.lineTo(-1, 1); s.closePath();
    const h = new T.Path(); h.absarc(0, 0, 0.6, 0, Math.PI * 2, true); s.holes.push(h);
    return group(at(slab(s, 1.7, C.sky, 0.12), 0, 1.12, -0.85), at(cyl(0.5, 0.5, 1.5, C.yellow), 0, 1.12, 1.35, Math.PI / 2), at(cone(0.62, 1.2, C.coral), 1.9, 0.6, 0.9), at(ball(0.52, C.mint), -1.75, 0.52, 1.15), at(box(0.8, 0.8, 0.8, C.pink, 0.1), 0.1, 2.64, -0.05, 0, 0.5));
  },
  forge: () => group(at(gear(14, 1.25, 0.5, C.yellow), 0, 1.5, 0), at(gear(9, 0.8, 0.5, C.coral), 1.98, 2.62, 0.0, 0, 0, 0.13), at(gear(8, 0.66, 0.5, metal(C.steel, 0.3)), 1.86, 0.78, 0, 0, 0, 0.3)),
  blueprint() {
    const t = paint(1024, 720, (c, w, h) => { c.fillStyle = '#f7fbff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c4daf7'; c.lineWidth = 2; for (let i = 0; i < w; i += 40) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } c.strokeStyle = '#1c4fc4'; c.lineWidth = 11; c.strokeRect(130, 330, 340, 230); c.strokeRect(210, 330, 90, 120); c.strokeRect(610, 330, 260, 230); c.beginPath(); c.arc(740, 445, 60, 0, 7); c.stroke(); c.strokeRect(130, 100, 340, 130); c.lineWidth = 5; c.beginPath(); c.moveTo(130, 610); c.lineTo(470, 610); c.moveTo(130, 590); c.lineTo(130, 630); c.moveTo(470, 590); c.lineTo(470, 630); c.stroke(); });
    const paper = mesh(new T.BoxGeometry(3.4, 0.05, 2.4), [mat(C.white), mat(C.white), skin(t, { clearcoat: 0 }), mat(C.white), mat(C.white), mat(C.white)]);
    const pencil = group(at(cyl(0.13, 0.13, 2, C.yellow, 6), 0, 0), at(cone(0.13, 0.32, 0xf3d3a4, 6), 0, -1.16), at(cone(0.05, 0.12, C.ink, 12), 0, -1.27), at(cyl(0.135, 0.135, 0.18, metal(C.steel), 24), 0, 1.08), at(cyl(0.13, 0.13, 0.2, C.pink, 24), 0, 1.26));
    const roll = at(cyl(0.2, 0.2, 2.4, C.white), -1.72, 0.2, 0, Math.PI / 2);
    return group(at(paper, 0, 0.03), roll, at(pencil, 0.95, 1.05, 0.75, 0.25, 0, -0.55), at(box(0.7, 0.62, 0.5, C.coral, 0.05), 0.95, 0.36, -0.55, 0, 0.3));
  },
  brick() {
    const g = group(at(brick(6, 4, C.mint, 0.2), 0, 0));
    [[C.coral, 4], [C.white, 4], [C.coral, 4], [C.white, 3], [C.coral, 3]].forEach(([c, n], i) => g.add(at(brick(n, n > 3 ? 3 : 2, c), 0, 0.2 + i * 0.6, 0)));
    g.add(at(brick(2, 2, C.yellow), 0, 3.2, 0), at(brick(2, 1, C.blue), 1.1, 0.2, 0.75));
    return g;
  },
  prep() {
    const g = group(at(box(2.8, 0.34, 2.4, C.ink, 0.1), 0, 0.17), at(box(2, 0.08, 1.8, C.sky, 0.03), 0, 0.42, 0.1));
    for (const x of [-1.2, 1.2]) g.add(at(box(0.24, 3, 0.3, C.cream, 0.08), x, 1.6, -0.7));
    g.add(at(box(2.7, 0.3, 0.36, C.cream, 0.1), 0, 3.1, -0.7), at(box(2.4, 0.14, 0.14, metal(C.steel)), 0, 2.35, -0.55), at(box(0.62, 0.62, 0.6, C.coral, 0.1), 0.1, 2.35, -0.25), at(cone(0.13, 0.3, metal(C.gold), 24), 0.1, 1.94, -0.25, Math.PI));
    for (let i = 0; i < 11; i++) { const r = 0.62 + Math.sin(i / 10 * 3.1) * 0.16 - i * 0.012; g.add(at(ring(r, 0.068, C.yellow), 0.05, 0.53 + i * 0.118, 0.1, Math.PI / 2)); }
    return g;
  },
  marble() {
    const vein = paint(1024, 1024, (c, w, h) => { c.fillStyle = '#f6f3ee'; c.fillRect(0, 0, w, h); let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(110,118,135,${0.12 + r() * 0.3})`; c.lineWidth = 1 + r() * 5; let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += (r() - 0.3) * 130, y += (r() - 0.35) * 150); c.stroke(); } });
    const stone = skin(vein, { roughness: 0.25, clearcoat: 0.7 }), s = new T.Shape(), n = 18;
    for (let i = 0; i <= n * 10; i++) { const a = i / (n * 10) * Math.PI * 2, r = 0.72 - 0.07 * Math.abs(Math.sin(a * n / 2)) ** 0.7 * 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const g = group(at(box(2, 0.26, 2, stone, 0.04), 0, 0.13), at(ring(0.8, 0.14, stone), 0, 0.38, 0, Math.PI / 2), at(slab(s, 1.9, stone, 0.01), 0, 0.45, 0, -Math.PI / 2), at(ring(0.76, 0.1, stone), 0, 2.4, 0, Math.PI / 2), at(box(2.1, 0.24, 1.5, stone, 0.04), 0, 2.76));
    for (const x of [-0.92, 0.92]) for (const [r, t] of [[0.3, 0.1], [0.12, 0.1]]) g.add(at(ring(r, t, stone), x, 2.5, 0.72));
    for (const x of [-0.92, 0.92]) g.add(at(cyl(0.38, 0.38, 1.36, stone), x, 2.5, 0, Math.PI / 2));
    g.add(at(group(at(cyl(0.1, 0.1, 1.1, metal(C.steel, 0.3), 8), 0, 0), at(box(0.3, 0.4, 0.08, metal(C.steel, 0.3), 0.02), 0, -0.7), at(cyl(0.17, 0.14, 0.75, C.coral), 0, 0.8)), 1.55, 0.98, 0.85, -0.12, 0, -0.3));
    return g;
  },
  clay() {
    const m = mat(C.clay, { roughness: 0.62, clearcoat: 0.12 }), l = mat(0xe89a72, { roughness: 0.6, clearcoat: 0.12 }), spiral = [];
    for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 5, r = 0.06 + 0.92 * (1 - i / 90) ** 0.9; spiral.push([Math.cos(a + 3.6) * r, Math.sin(a + 3.6) * r, 0.12 + 0.25 * i / 90]); }
    const shell = group(tube(spiral, 0.27, l, 300), at(ball(0.98, l, 1, 1, 0.42), 0, 0, 0), ...[1, -1].map((z) => at(ball(0.2, l), 0, 0, z * 0.42)));
    const back = tube(spiral.map(([x, y, z]) => [x, y, -z]), 0.27, l, 300); shell.add(back);
    const body = tube([[-1.9, 0.12, 0], [-1.1, 0.26, 0], [0, 0.32, 0], [0.95, 0.36, 0], [1.42, 0.78, 0], [1.55, 1.35, 0]], 0.33, m);
    const g = group(body, at(ball(0.33, m, 1.9, 0.4, 1), -1.8, 0.13), at(ball(0.44, m), 1.58, 1.5), at(shell, -0.15, 1.4, 0));
    for (const z of [-1, 1]) g.add(tube([[1.6, 1.75, z * 0.16], [1.72, 2.15, z * 0.26], [1.86, 2.4, z * 0.34]], 0.07, m), at(ball(0.16, m), 1.88, 2.46, z * 0.35), at(ball(0.07, C.ink), 2.0, 2.5, z * 0.38), at(ball(0.05, C.ink), 1.94, 1.62, z * 0.18));
    return g;
  },
  pottery: () => group(at(cyl(1.75, 1.75, 0.22, C.ink, 96), 0, 0.11), at(cyl(1.5, 1.5, 0.06, metal(C.steel, 0.35), 96), 0, 0.25), at(lathe([[0, 0], [0.6, 0], [0.68, 0.12], [1.12, 0.85], [1.2, 1.35], [0.92, 1.95], [0.52, 2.35], [0.5, 2.6], [0.74, 2.9], [0.68, 2.92], [0.42, 2.6]], mat(C.cream, { roughness: 0.3 })), 0, 0.28), at(ring(1.215, 0.045, C.coral), 0, 1.55, 0, Math.PI / 2), at(ring(1.2, 0.045, C.blue), 0, 1.76, 0, Math.PI / 2), at(ring(1.17, 0.045, C.coral), 0, 1.33, 0, Math.PI / 2)),
  sculpt() {
    const g = new T.IcosahedronGeometry(1.4, 40), p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1.4 + 0.16 * Math.sin(v.x * 4 + 1) * Math.cos(v.y * 5) + 0.14 * Math.sin(v.z * 6 + v.x * 3) + 0.42 * Math.exp(-14 * v.distanceToSquared(new T.Vector3(0.5, 0.55, 0.67))); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
    g.computeVertexNormals();
    const tip = new T.Vector3(0.5, 0.55, 0.67).normalize(), r = ring(0.62, 0.05, mat(C.yellow, { emissive: C.yellow, emissiveIntensity: 0.4 })); r.position.copy(tip).multiplyScalar(1.72); r.lookAt(tip.clone().multiplyScalar(9));
    const wires = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(1.86, 3)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 }));
    return group(at(mesh(g, mat(C.pink, { roughness: 0.5 })), 0, 0), wires, r);
  },
  city() {
    const g = group(at(box(4.4, 0.18, 4.4, C.ink, 0.08), 0, 0.09)), h = [[1.1, 2.1, 1.3, 0.9], [1.7, 3.6, 2.7, 1.4], [1.0, 2.5, 4.4, 1.9], [0.7, 1.3, 1.8, 1.1]], colors = [C.cream, C.yellow, C.coral, C.sky, C.mint, C.white];
    h.forEach((row, z) => row.forEach((tall, x) => {
      const color = colors[(x * 5 + z * 7) % 6], t = paint(128, 512, (c, w, H) => { c.fillStyle = `#${color.toString(16).padStart(6, '0')}`; c.fillRect(0, 0, w, H); c.fillStyle = 'rgba(30,44,80,.72)'; const n = Math.round(tall * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c.fillRect(16 + k * 36, H * (i + 0.28) / n, 24, H * 0.5 / n); });
      const side = skin(t), top = mat(color); g.add(at(mesh(new T.BoxGeometry(0.8, tall, 0.8), [side, side, top, top, side, side]), (x - 1.5) * 1.04, 0.18 + tall / 2, (z - 1.5) * 1.04));
    }));
    g.add(at(cyl(0.02, 0.05, 1, metal(C.steel)), 0.52, 5.05, 0.52));
    return g;
  },
  basics() {
    const arrow = (c, r) => at(group(at(cyl(0.07, 0.07, 1.3, c), 0, 1.6), at(cone(0.22, 0.5, c), 0, 2.5)), 0, 1, 0, ...r);
    return group(at(box(1.7, 1.7, 1.7, C.cream, 0.14), 0, 1), arrow(C.sky, [0, 0, 0]), arrow(C.coral, [0, 0, -Math.PI / 2]), arrow(C.yellow, [Math.PI / 2, 0, 0]));
  },
  doors() {
    const g = group(at(box(0.3, 3.4, 0.5, C.cream), -1.05, 1.7), at(box(0.3, 3.4, 0.5, C.cream), 1.05, 1.7), at(box(2.7, 0.34, 0.62, C.cream), 0, 3.5), at(box(2.7, 0.14, 1.1, C.steel), 0, 0.07, 0.2));
    const leaf = group(at(box(1.8, 3.2, 0.16, C.coral, 0.05), 0.9, 1.72), at(ball(0.13, metal(C.gold)), 1.58, 1.6, 0.2));
    for (const [x, y, w, h] of [[0.9, 2.55, 1.1, 0.95], [0.9, 0.95, 1.1, 0.95]]) leaf.add(at(box(w, h, 0.1, y > 2 ? mat(0xbfe6ff, { roughness: 0.05, clearcoat: 1 }) : mat(0xe85534), 0.04), x, y, 0.07));
    g.add(at(leaf, -0.9, 0, 0.15, 0, -0.75)); return g;
  },
  furniture() {
    const g = group(at(box(1.9, 0.34, 1.8, C.yellow, 0.16), 0, 1.45), at(box(1.9, 1.7, 0.32, C.yellow, 0.16), 0, 2.45, -0.82, -0.14));
    for (const x of [-0.75, 0.75]) for (const z of [-0.7, 0.7]) g.add(at(cyl(0.11, 0.07, 1.35, C.wood), x * 1.06, 0.66, z * 1.06, z * 0.16, 0, -x * 0.16));
    g.add(at(box(0.85, 0.7, 0.3, C.coral, 0.14), 0.25, 1.98, -0.45, -0.3, 0.1, 0.2)); return g;
  },
  props() {
    const lid = new T.Shape(); lid.absarc(0, 0, 0.8, 0, Math.PI); lid.closePath();
    const g = group(at(box(2.6, 1.15, 1.6, C.wood, 0.05), 0, 0.58)), top = group(at(slab(lid, 2.5, C.wood, 0.03), -1.25, 0, 0, 0, Math.PI / 2));
    for (const x of [-0.95, 0.95]) { g.add(at(box(0.26, 1.2, 1.68, metal(C.gold), 0.03), x, 0.59)); const s = new T.Shape(); s.absarc(0, 0, 0.86, 0, Math.PI); s.closePath(); top.add(at(slab(s, 0.22, metal(C.gold), 0.01), x - 0.11, 0, 0, 0, Math.PI / 2)); }
    g.add(at(top, 0, 1.45, -0.28, -0.5), at(box(0.42, 0.46, 0.14, metal(C.gold), 0.05), 0, 1.0, 0.84));
    for (let i = 0; i < 34; i++) g.add(at(cyl(0.2, 0.2, 0.06, metal(C.gold, 0.18), 28), Math.sin(i * 2.4) * (0.25 + i % 5 * 0.2), 1.15 + (i % 4) * 0.07, Math.cos(i * 1.7) * 0.5, i % 3 * 0.35, i, i % 4 * 0.2)); 
    g.add(at(ball(0.2, mat(C.coral, { roughness: 0.08 })), 0.45, 1.5, 0.3), at(mesh(new T.OctahedronGeometry(0.25), mat(C.sky, { roughness: 0.05, flatShading: true })), -0.4, 1.52, 0.35)); return g;
  },
  environments() {
    const flat = (c) => mat(c, { flatShading: true, roughness: 0.7, clearcoat: 0 }), rock = new T.ConeGeometry(1.8, 2, 11, 4), p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.9) p.setXYZ(i, p.getX(i) * (1 + 0.2 * Math.sin(p.getZ(i) * 5 + y * 3)), y, p.getZ(i) * (1 + 0.2 * Math.cos(p.getX(i) * 4))); }
    const g = group(at(mesh(rock, flat(C.dark)), 0, 0, 0, Math.PI), at(mesh(new T.CylinderGeometry(1.82, 1.84, 0.3, 11), flat(C.mint)), 0, 1.1));
    const tree = (x, z, s) => { const t = group(at(cyl(0.1, 0.14, 0.7, C.wood, 8), 0, 0.35), at(cone(0.62, 0.95, flat(C.green), 8), 0, 1.0), at(cone(0.5, 0.85, flat(0x43c47e), 8), 0, 1.5), at(cone(0.34, 0.7, flat(C.mint), 8), 0, 1.95)); t.scale.setScalar(s); return at(t, x, 1.24, z); };
    g.add(tree(-0.6, -0.4, 1.05), tree(0.35, -0.85, 0.75), at(mesh(new T.DodecahedronGeometry(0.34), flat(C.steel)), 0.95, 1.4, 0.35), at(cyl(0.6, 0.6, 0.05, mat(C.blue, { roughness: 0.04 }), 40), 0.1, 1.25, 0.72));
    for (const [x, y, z, r] of [[1.2, 3, -0.4, 0.3], [1.55, 2.95, -0.35, 0.22], [0.9, 2.93, -0.35, 0.2]]) g.add(at(ball(r, C.white), x, y, z)); return g;
  },
  nodes() {
    const node = (c, x, y, w = 1.25) => at(group(at(box(w, 0.95, 0.2, C.cream, 0.1), 0, 0), at(box(w, 0.32, 0.24, c, 0.1), 0, 0.34), at(box(w * 0.62, 0.09, 0.05, C.steel, 0.02), 0, -0.02, 0.1), at(box(w * 0.62, 0.09, 0.05, C.steel, 0.02), 0, -0.22, 0.1), at(ball(0.11, C.ink), -w / 2, -0.1, 0.05), at(ball(0.11, C.ink), w / 2, -0.1, 0.05)), x, y);
    const wire = (a, b, c) => tube([[a[0], a[1], 0.05], [a[0] + 0.35, a[1], 0.12], [b[0] - 0.35, b[1], 0.12], [b[0], b[1], 0.05]], 0.05, c);
    return group(node(C.coral, -1.7, 1.0), node(C.yellow, -1.7, -0.8), node(C.sky, 0.15, 0.15), at(mesh(new T.IcosahedronGeometry(0.62), mat(C.mint, { flatShading: true })), 2.0, 0.05, 0.1), wire([-1.07, 0.9], [-0.48, 0.2], C.coral), wire([-1.07, -0.9], [-0.48, -0.1], C.yellow), wire([0.78, 0.05], [1.45, 0.05], C.sky));
  },
  codeblocks() {
    const block = (w, c) => { const s = new T.Shape(), h = 0.62; s.moveTo(0, 0); s.lineTo(0.3, 0); s.lineTo(0.38, -0.13); s.lineTo(0.72, -0.13); s.lineTo(0.8, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0.8, h); s.lineTo(0.72, h - 0.13); s.lineTo(0.38, h - 0.13); s.lineTo(0.3, h); s.lineTo(0, h); s.closePath(); return slab(s, 0.5, c, 0.045); };
    const g = group(); [[2.9, C.yellow, 0], [2.3, C.coral, 0.35], [2.6, C.sky, 0.35], [1.9, C.mint, 0.35], [2.4, C.yellow, 0]].forEach(([w, c, x], i) => { g.add(at(block(w, c), x, 3.0 - i * 0.74)); if (i && i < 4) g.add(at(box(0.55, 0.3, 0.12, C.white, 0.12), x + w - 0.55, 3.31 - i * 0.74, 0.56)); });
    return g;
  },
  fidget() {
    const g = group(), s = [C.coral, C.yellow, C.sky];
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3, x = Math.cos(a) * 1.25, y = Math.sin(a) * 1.25; g.add(at(box(1.3, 0.72, 0.34, C.white, 0.16), x / 2, y / 2, 0, 0, 0, a), at(ring(0.62, 0.2, s[i]), x, y), at(ring(0.36, 0.1, metal(C.steel)), x, y), at(ball(0.24, metal(C.steel)), x, y)); }
    g.add(at(cyl(0.52, 0.52, 0.52, C.ink), 0, 0, 0, Math.PI / 2), at(cyl(0.4, 0.4, 0.6, C.mint), 0, 0, 0, Math.PI / 2)); return at(group(at(g, 0, 0, 0, -0.5, 0, 0.25)));
  },
  scale() {
    const roof = new T.Shape(); roof.moveTo(-1.25, 0); roof.lineTo(1.25, 0); roof.lineTo(0, 1.05); roof.closePath();
    const rule = paint(1024, 128, (c, w, h) => { c.fillStyle = '#ffc531'; c.fillRect(0, 0, w, h); c.fillStyle = '#26304a'; for (let i = 0; i < 41; i++) c.fillRect(12 + i * 25, 0, 4, i % 5 ? 34 : 66); c.font = 'bold 40px system-ui'; for (let i = 1; i < 8; i++) c.fillText(i, i * 125 + 4, 112); });
    return group(at(box(2, 1.5, 1.7, C.cream, 0.03), 0, 0.75), at(slab(roof, 1.9, C.coral, 0.04), 0, 1.5, -0.95), at(box(0.45, 0.85, 0.08, C.blue), -0.4, 0.43, 0.87), at(box(0.5, 0.45, 0.08, C.sky), 0.45, 0.85, 0.87), at(box(0.3, 0.9, 0.3, C.cream, 0.03), 0.65, 2.2, -0.4), at(mesh(new T.BoxGeometry(3.4, 0.08, 0.5), [mat(C.yellow), mat(C.yellow), skin(rule), mat(C.yellow), mat(C.yellow), mat(C.yellow)]), 0, 0.04, 1.6), ...[-1.35, 1.45].map((x) => at(group(at(cyl(0.05, 0.07, 0.4, C.wood), 0, 0.2), at(ball(0.36, C.green), 0, 0.68)), x, 0, 0.55)));
  },
  loft() {
    const n = 200, m = 120, g = new T.PlaneGeometry(1, 1, n, m), p = g.attributes.position;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = i / n * Math.PI * 2, r = (0.72 + 0.42 * Math.sin(t * 3.6 + 0.35)) * (1 + 0.13 * Math.cos(a * 7)); p.setXYZ(j * (n + 1) + i, Math.cos(a + t * 1.7) * r, 3.3 * t, Math.sin(a + t * 1.7) * r); }
    g.computeVertexNormals();
    return group(mesh(g, mat(C.yellow, { side: T.DoubleSide, roughness: 0.3 })), at(cyl(0.78, 0.78, 0.08, C.yellow), 0, 0.04));
  },
  character() {
    const tan = mat(0xf2b58c, { roughness: 0.55 }), g = group(at(box(1.35, 1.35, 0.85, C.coral, 0.34), 0, 1.65), at(ball(0.78, tan, 1, 0.95, 0.95), 0, 3.0), at(ball(0.84, C.ink, 1, 0.8, 1), 0, 3.28, -0.14), at(box(1.42, 0.2, 0.92, C.yellow, 0.08), 0, 1.15));
    for (const x of [-1, 1]) g.add(at(box(0.52, 0.95, 0.6, C.blue, 0.2), x * 0.35, 0.68), at(box(0.58, 0.36, 0.95, C.white, 0.16), x * 0.36, 0.18, 0.14), at(ball(0.095, C.ink, 1, 1.35, 0.6), x * 0.27, 2.96, 0.72), at(ball(0.11, C.pink, 1, 0.6, 0.3), x * 0.45, 2.75, 0.63));
    g.add(at(mesh(new T.CapsuleGeometry(0.21, 0.75, 12, 24), mat(C.coral)), -0.92, 1.62, 0, 0, 0, -0.35), at(ball(0.24, tan), -1.12, 1.06), at(mesh(new T.CapsuleGeometry(0.21, 0.75, 12, 24), mat(C.coral)), 1.0, 2.25, 0, 0, 0, -0.65), at(ball(0.25, tan), 1.36, 2.78));
    g.add(at(ring(0.17, 0.035, C.ink, Math.PI), 0, 2.72, 0.72, 0, 0, Math.PI)); 
    const cape = at(box(1.3, 1.7, 0.1, C.yellow, 0.05), 0, 1.45, -0.62, 0.22); g.add(cape); return g;
  },
  rigging() {
    const g = group(), dot = (p) => g.add(at(ball(0.2, C.yellow), ...p));
    const bone = (a, b, c = C.cream) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length(), k = 0.2; const q = new T.BufferGeometry(); const v = [[0, 0, 0], [k, l * 0.22, 0], [0, l * 0.22, k], [-k, l * 0.22, 0], [0, l * 0.22, -k], [0, l, 0]]; const f = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]]; q.setAttribute('position', new T.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3)); q.computeVertexNormals(); const o = mesh(q, mat(c, { flatShading: true, side: T.DoubleSide })); o.position.copy(A); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(o); dot(a); dot(b); };
    bone([0, 1.7, 0], [0, 2.7, 0]); bone([0, 2.7, 0], [0, 3.3, 0]); g.add(at(ball(0.42, mat(C.pink)), 0, 3.65));
    bone([0, 2.7, 0], [-0.85, 2.35, 0.1], C.sky); bone([-0.85, 2.35, 0.1], [-1.25, 1.5, 0.45], C.sky); bone([0, 2.7, 0], [0.85, 2.85, 0.1], C.coral); bone([0.85, 2.85, 0.1], [1.2, 3.7, 0.3], C.coral);
    bone([0, 1.7, 0], [-0.5, 0.95, 0.5], C.sky); bone([-0.5, 0.95, 0.5], [-0.6, 0.12, 0.1], C.sky); bone([0, 1.7, 0], [0.55, 0.95, -0.1], C.coral); bone([0.55, 0.95, -0.1], [1.0, 0.2, -0.5], C.coral); return g;
  },
  animation() {
    const g = group(at(box(4.6, 0.14, 1.2, C.cream, 0.06), 0, 0.07));
    [[-1.9, 1.9, 0.22, 1], [-1.45, 1.25, 0.4, 1], [-1.05, 0.52, 1, 0.68], [-0.55, 1.5, 0.45, 1.06], [0, 2.15, 0.6, 1], [0.6, 2.35, 0.75, 1], [1.45, 2.05, 1, 1]].forEach(([x, y, o, sq], i) => g.add(at(ball(0.42, mat(i === 6 ? C.yellow : C.coral, o < 1 ? { transparent: true, opacity: o * 0.8 } : {}), 1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)), x, y)));
    for (const [x, z] of [[1.32, 0.38], [1.58, 0.38]]) g.add(at(ball(0.055, C.ink, 1, 1.4, 0.6), x, 2.13, z)); return g;
  },
  arcade() {
    const s = new T.Shape(); [[0, 0], [1.5, 0], [1.5, 1.2], [1.85, 1.35], [1.75, 1.6], [1.15, 1.8], [0.85, 2.85], [1.35, 3.0], [1.3, 3.5], [0, 3.5]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
    const screen = paint(256, 256, (c) => { c.fillStyle = '#131a35'; c.fillRect(0, 0, 256, 256); const inv = ['00100100', '00111100', '01111110', '11011011', '11111111', '10111101', '00100100']; const put = (x, y, q, col) => { c.fillStyle = col; inv.forEach((r, j) => [...r].forEach((b, i) => +b && c.fillRect(x + i * q, y + j * q, q, q))); }; put(24, 34, 7, '#6fe0b0'); put(100, 34, 7, '#ff8fc0'); put(176, 34, 7, '#ffc531'); put(62, 104, 7, '#63b8ff'); put(138, 104, 7, '#6fe0b0'); c.fillStyle = '#fff'; c.fillRect(116, 208, 28, 14); c.fillRect(126, 196, 8, 14); c.fillRect(127, 168, 5, 18); });
    const g = group(...[-0.9, 0.78].map((x) => at(slab(s, 0.12, C.coral, 0.03), x, 0, 0, 0, -Math.PI / 2)));
    g.children.forEach((c) => { c.rotation.set(0, -Math.PI / 2, 0); c.position.x += 0.12; });
    const face = (w, h, m) => mesh(new T.BoxGeometry(w, h, 0.08), m);
    g.add(at(box(1.6, 3.4, 0.8, C.ink, 0.03), 0, 1.75, 0.42), at(box(1.6, 1.2, 1.4, C.ink, 0.03), 0, 0.62, 0.75), at(face(1.5, 1.05, mat(0xffffff, { map: screen, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 0.6, roughness: 0.1 })), 0, 2.3, 1.02, -0.27), at(box(1.6, 0.12, 0.72, C.yellow, 0.03), 0, 1.66, 1.42, 0.3), at(box(1.6, 0.46, 0.1, mat(C.yellow, { emissive: C.yellow, emissiveIntensity: 0.35 }), 0.03), 0, 3.24, 1.3));
    g.add(at(cyl(0.04, 0.04, 0.34, metal(C.steel)), -0.4, 1.86, 1.42), at(ball(0.13, C.coral), -0.4, 2.06, 1.42)); [C.sky, C.mint, C.pink].forEach((c, i) => g.add(at(cyl(0.09, 0.09, 0.1, c), 0.1 + i * 0.25, 1.75, 1.45, 0.3))); return g;
  },
  rooms() {
    const g = group(); for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) g.add(at(box(0.98, 0.2, 0.98, (x + z) % 2 ? C.cream : C.sky, 0.03), x - 1, 0.1, z - 1));
    for (let i = 0; i < 3; i++) { if (i !== 1) g.add(at(box(0.98, 1.9, 0.2, C.yellow, 0.04), i - 1, 1.17, -1.4)); g.add(at(box(0.2, i === 1 ? 0.8 : 1.9, 0.98, C.coral, 0.04), -1.4, i === 1 ? 0.62 : 1.17, i - 1)); }
    const arch = new T.Shape(); arch.moveTo(-0.48, 0); arch.lineTo(-0.48, 1.88); arch.lineTo(0.48, 1.88); arch.lineTo(0.48, 0); arch.lineTo(0.3, 0); arch.lineTo(0.3, 1.0); arch.absarc(0, 1.0, 0.3, 0, Math.PI); arch.lineTo(-0.3, 0); arch.closePath();
    g.add(at(slab(arch, 0.16, C.white, 0.015), 0, 0.22, -1.48), at(box(0.98, 1.9, 0.2, C.yellow, 0.04), 1.75, 1.55, -1.1, 0, -0.35, 0.05), at(box(0.7, 0.4, 0.7, C.mint, 0.08), 0.75, 0.4, 0.8)); return g;
  },
  textures() {
    const T1 = paint(256, 256, (c) => { c.fillStyle = '#f3dcc6'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#e0603f'; for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) c.fillRect(x * 86 + (y % 2) * 43, y * 43, 80, 37); });
    const T2 = paint(256, 256, (c) => { c.fillStyle = '#d99a5b'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#a5652f'; c.lineWidth = 4; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, i * 30 + 8); c.bezierCurveTo(80, i * 30 - 14, 170, i * 30 + 34, 256, i * 30 + 8); c.stroke(); } });
    const T3 = paint(256, 256, (c) => { c.fillStyle = '#4fc98d'; c.fillRect(0, 0, 256, 256); let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { c.fillStyle = r() > 0.5 ? '#2fae6b' : '#8ff0c0'; c.fillRect(r() * 32 | 0 ? (r() * 32 | 0) * 8 : 0, (r() * 32 | 0) * 8, 8, 8); } });
    return at(group(mesh(new RoundedBoxGeometry(2, 2, 2, 5, 0.12), [T2, T2, T3, T3, T1, T1].map((t) => skin(t, { roughness: 0.6, clearcoat: 0.1 })))), 0, 0);
  },
  uv() {
    const names = 'ABCDEF', cols = ['#ff6b4a', '#ffc531', '#63b8ff', '#6fe0b0', '#ff8fc0', '#fff1dc'];
    const face = (i) => { const t = paint(256, 256, (c) => { for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? cols[i] : '#ffffff'; c.fillRect(x * 64, y * 64, 64, 64); } c.fillStyle = '#26304a'; c.font = '800 130px system-ui'; c.textAlign = 'center'; c.fillText(names[i], 128, 176); }); const e = mat(0xffffff); return at(mesh(new T.BoxGeometry(1, 0.05, 1), [e, e, skin(t), e, e, e]), 0, 0.03, 0.5); };
    // Each flap hinges on the edge of the one before, so the net is caught halfway through folding.
    const hinge = (i, x, z, turn, fold) => { const h = group(face(i)); h.position.set(x, 0, z); h.rotation.set(-fold, turn, 0, 'YXZ'); return h; };
    const base = face(0); base.position.z = 0; const far = hinge(4, 0, 1, 0, 0.6), g = group(base, hinge(1, 0, 0.5, 0, 0.75), hinge(2, 0.5, 0, Math.PI / 2, 0.75), hinge(3, -0.5, 0, -Math.PI / 2, 0.75)), back = hinge(5, 0, -0.5, Math.PI, 0.75); back.add(far); g.add(back); return g;
  },
  materials: () => group(at(ball(0.95, metal(0xffffff, 0.04)), -1.15, 0.95, 0.35), at(ball(0.95, metal(C.gold, 0.28)), 0.95, 0.95, 0.35), at(ball(0.95, mat(C.pink, { roughness: 0.12, clearcoat: 1 })), -0.1, 2.5, -0.1), at(ball(0.8, mat(C.mint, { roughness: 0.95, clearcoat: 0 })), -0.1, 0.8, -1.35)),
  compositing() {
    const layer = (i, draw) => { const t = paint(512, 360, draw); return at(mesh(new T.PlaneGeometry(2.7, 1.9), new T.MeshPhysicalMaterial({ map: t, transparent: true, side: T.DoubleSide, roughness: 0.25, clearcoat: 0.8 })), i * 0.75, 1.0 + i * 0.12, i * 1.15 - 1.15); };
    const pane = (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.30)'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); };
    return group(layer(0, (c, w, h) => { c.fillStyle = '#63b8ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc531'; c.beginPath(); c.arc(370, 120, 62, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); }), layer(1, (c, w, h) => { pane(c, w, h); c.fillStyle = '#2fae6b'; c.beginPath(); c.moveTo(12, 348); c.lineTo(150, 130); c.lineTo(260, 260); c.lineTo(350, 160); c.lineTo(500, 348); c.fill(); }), layer(2, (c, w, h) => { pane(c, w, h); c.fillStyle = '#ff6b4a'; c.fillRect(170, 190, 150, 130); c.beginPath(); c.moveTo(140, 200); c.lineTo(245, 110); c.lineTo(350, 200); c.fill(); }));
  }
};
