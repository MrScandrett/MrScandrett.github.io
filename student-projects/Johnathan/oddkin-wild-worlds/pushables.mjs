// Things to push, roll and knock about: what each world has, where it goes, and how it looks.
// player-body.mjs moves them; this file only places and draws them.
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2;
// r: radius (m). weight: kg. bounce: 0-1. drag: how hard the ground slows it (m/s²), so it can rest on a gentle slope.
const KINDS = {
  boulder: { r: .85, weight: 75, bounce: .05, grip: .9, drag: 1.9 },
  stone:   { r: .55, weight: 45, bounce: .1, grip: .9, drag: 2.4 },
  log:     { r: .42, weight: 34, bounce: .05, grip: .9, drag: 2.4, reach: .78 },
  gourd:   { r: .5, weight: 7, bounce: .35, grip: .8, drag: 3.4 },
  ember:   { r: .5, weight: 14, bounce: .25, grip: .8, drag: 3.2 },
  puff:    { r: .55, weight: 2.5, bounce: .7, grip: .7, drag: 2.6 },
  weed:    { r: .6, weight: 2, bounce: .55, grip: .7, drag: 2.3 }
};
// One set per world, in the order of PLANETS. The first few land near the nest.
const SETS = [
  ['gourd', 'log', 'stone', 'gourd', 'boulder', 'gourd', 'log', 'boulder', 'gourd'],
  ['ember', 'stone', 'log', 'ember', 'boulder', 'ember', 'stone', 'boulder', 'log'],
  ['puff', 'puff', 'log', 'puff', 'stone', 'puff', 'boulder', 'puff', 'log'],
  ['weed', 'stone', 'weed', 'weed', 'log', 'weed', 'boulder', 'weed', 'stone']
];

/* open(x, z, room): is there space here? */
export function placePushables(planet, { rnd, ground, open }) {
  const out = [];
  SETS[planet].forEach((kind, n) => {
    const spec = KINDS[kind], room = spec.r + (spec.reach || 0) + .5;
    for (let t = 0; t < 80; t++) {
      const near = n < 3, a = rnd() * TAU, d = near ? 10 + rnd() * 8 : 18 + Math.sqrt(rnd()) * 48;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const slope = Math.hypot(ground(x + .6, z) - ground(x - .6, z), ground(x, z + .6) - ground(x, z - .6)) / 1.2;
      if (slope > .2 || !open(x, z, room) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue;
      out.push({ id: `${kind}${n}`, kind, x, z, ...spec });
      break;
    }
  });
  return out;
}

const c1 = new THREE.Color(), c2 = new THREE.Color();
/* Join painted shapes into one. Each: { g, color } or { g, color: (x, y, z) => hex }. A face takes its middle's color. */
function join(parts) {
  const pos = [], nor = [], col = [];
  for (const { g, color, smooth } of parts) {
    const flat = g.index ? g.toNonIndexed() : g;
    if (!smooth) flat.computeVertexNormals();
    const p = flat.attributes.position, n = flat.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const mid = [p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)];
      c1.set(typeof color === 'function' ? color(...mid.map((v) => v / 3)) : color);
      for (let k = i; k < i + 3; k++) {
        pos.push(p.getX(k), p.getY(k), p.getZ(k));
        nor.push(n.getX(k), n.getY(k), n.getZ(k));
        col.push(c1.r, c1.g, c1.b);
      }
    }
    if (flat !== g) flat.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
/* Move every corner by a rule of its place, so corners that share a place stay together. */
function bend(g, rule) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { rule(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
const blend = (a, b, k) => c1.set(a).lerp(c2.set(b), k).getHex();

const SHAPES = {
  rock(r, p) {
    const g = bend(new THREE.IcosahedronGeometry(r, 1), (v) => v.multiplyScalar(1 + .05 * Math.sin(v.x * 7.3 / r + 1) * Math.cos(v.z * 5.1 / r - v.y * 6.7 / r)));
    const cap = p.tree === 'cactus' || p.lava ? blend(p.rock, p.ground, .55) : blend(p.rock, p.leaf[0], .8);
    return join([{ g, color: (x, y, z) => y > r * (.42 + .18 * Math.sin(x * 5 / r + z * 3 / r)) ? cap : blend(p.rock, 0x000000, .06 + .06 * Math.sin(x * 9 / r + y * 4 / r)) }]);
  },
  log(r, p, long) {
    const bark = new THREE.CylinderGeometry(r, r * 1.04, long, 11, 5, true);
    bend(bark, (v) => { const k = 1 + .05 * Math.sin(v.y * 5 + Math.atan2(v.z, v.x) * 3); v.x *= k; v.z *= k; });
    const pale = blend(p.trunk, 0xf2d9ac, .62), parts = [{ g: bark, color: (x, y, z) => blend(p.trunk, 0x000000, .1 + .1 * Math.sin(Math.atan2(z, x) * 5.5)) }];
    for (const s of [-1, 1]) for (const [size, off, color] of [[1.02, 0, pale], [.66, .012, blend(pale, p.trunk, .4)], [.36, .024, pale]])
      parts.push({ g: new THREE.CircleGeometry(r * size, 11).rotateX(-s * Math.PI / 2).translate(0, s * (long / 2 + off), 0), color });
    const shelf = p.glow ? p.accent : p.lava ? 0x2a1d1a : p.leaf[1];
    for (const [y, a] of [[-.5, .4], [-.28, 1], [.55, 3.6]])
      parts.push({ g: new THREE.IcosahedronGeometry(1, 0).scale(.15, .2, .15).translate(Math.cos(a) * r * .93, y, Math.sin(a) * r * .93), color: shelf });
    return join(parts).rotateZ(Math.PI / 2);
  },
  gourd(r, p) {
    const g = bend(new THREE.SphereGeometry(r, 32, 14), (v) => { const k = 1 - .09 * Math.abs(Math.cos(Math.atan2(v.z, v.x) * 4)) * Math.hypot(v.x, v.z) / r; v.x *= k; v.z *= k; v.y *= .93; });
    return join([
      { g, smooth: true, color: (x, y, z) => blend(p.flowers[0], 0xe08a3c, .5 + .5 * Math.cos(Math.atan2(z, x) * 8)) },
      { g: new THREE.CylinderGeometry(.045, .085, .2, 6).translate(0, r * .97, 0), color: 0x5b7a3a },
      { g: new THREE.OctahedronGeometry(1).scale(.24, .025, .12).translate(.2, r * .95, .04), color: p.leaf[1] }
    ]);
  },
  // Dark plates with gaps between them; the glowing core shows through.
  shell(r) {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) for (const get of ['X', 'Y', 'Z']) {
      const a = p[`get${get}`](i), b = p[`get${get}`](i + 1), c = p[`get${get}`](i + 2), m = (a + b + c) / 3;
      [a, b, c].forEach((v, k) => p[`set${get}`](i + k, m + (v - m) * .8));
    }
    return join([{ g, color: (x, y) => blend(0x2d1b18, 0x5a3529, .5 + .5 * Math.sin(x * 11 + y * 17)) }]);
  },
  spots(r, p) {
    const parts = [];
    for (let i = 0; i < 16; i++) {
      const y = 1 - (i + .5) / 8, a = i * 2.4, w = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w), s = .07 + .05 * Math.abs(Math.sin(i * 2.3));
      const g = new THREE.SphereGeometry(1, 8, 6).scale(s, s, .03);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(n.x * r * .985, n.y * r * .985, n.z * r * .985);
      parts.push({ g, color: i % 3 ? p.leaf[2] : p.leaf[1] });
    }
    return join(parts);
  },
  weed(r) {
    const parts = [];
    for (let i = 0; i < 13; i++) {
      const size = r * (.62 + .36 * ((i * .618) % 1));
      const g = new THREE.TorusGeometry(size, .02 + .012 * (i % 3), 4, 18, TAU * (.72 + .28 * ((i * .37) % 1)));
      bend(g, (v) => { v.z += .07 * Math.sin(v.x * 9 + i); });
      parts.push({ g: g.rotateX(i * 1.9).rotateY(i * 2.4), color: [0xa9814a, 0x8a6434, 0xc49b5c][i % 3] });
    }
    return join(parts);
  }
};

/* One Three.js object for an item. geo and mat are the game's shape and material caches. */
export function drawPushable(item, p, { geo, mat, mesh }) {
  const { kind, r } = item, key = `push-${p.name}-${kind}`, white = mat(0xffffff, .88);
  let paint = white.userData.painted;
  if (!paint) { paint = white.userData.painted = white.clone(); paint.vertexColors = true; paint.userData = {}; }
  const part = (name, make) => mesh(geo(`${key}-${name}`, make), paint);
  const g = new THREE.Group();
  if (kind === 'boulder' || kind === 'stone') g.add(part('rock', () => SHAPES.rock(r, p)));
  if (kind === 'log') g.add(part('log', () => SHAPES.log(r, p, 2 * item.reach + r * 1.5)));
  if (kind === 'gourd') g.add(part('gourd', () => SHAPES.gourd(r, p)));
  if (kind === 'weed') g.add(part('weed', () => SHAPES.weed(r)));
  if (kind === 'ember') g.add(part('shell', () => SHAPES.shell(r)), mesh(geo(`${key}-core`, () => new THREE.SphereGeometry(r * .86, 14, 10)), mat(0xff8a35, .6, 0xff5a14, { glow: 1.5 }), false));
  if (kind === 'puff') g.add(part('spots', () => SHAPES.spots(r, p)), mesh(geo(`${key}-body`, () => new THREE.SphereGeometry(r * .98, 20, 14)), mat(0xbfeee6, .7, p.accent, { glow: .42 })));
  return g;
}
