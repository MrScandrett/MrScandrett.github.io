// Dom's five creatures in 3D, after their pictures in assets/sprites, and how they move. Each faces +Z and stands 2.6 tall.
import { THREE, join, tint } from './engine.mjs';

const G = '#60aa7e', B = '#366078';                     // the green-to-blue fade every one of them has
const ball = (x, y = x, z = x, n = 22) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(x, y, z);
const rock = (x, y, z, n = 0) => new THREE.IcosahedronGeometry(1, n).scale(x, y, z);
const post = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
/** A box with soft corners. */
function soft(x, y, z, k = 5) { const g = new THREE.SphereGeometry(1, 28, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], l = (Math.abs(v[0]) ** k + Math.abs(v[1]) ** k + Math.abs(v[2]) ** k) ** (1 / k); p.setXYZ(i, v[0] / l * x, v[1] / l * y, v[2] / l * z); } g.computeVertexNormals(); return g; }
function wing(points, depth = 0.05) { const s = new THREE.Shape(); s.moveTo(...points[0]); for (const p of points.slice(1)) if (p.length === 2) s.lineTo(...p); else s.quadraticCurveTo(...p); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }); }

const BUILD = {
  godzilla(p, hot) {
    const [hi, lo, moss, spike, face, leg] = hot ? ['#5a4038', '#2c2430', '#3a2b2b', '#ff9a3c', '#7a5a4a', '#33262a'] : [G, B, '#457147', '#b1cf78', '#91c49c', '#315d50'];
    p.body(join([[tint(ball(0.86, 0.66, 1.25), hi, lo), 0, 1.15, 0], [tint(ball(0.8, 0.72, 1.05), moss), 0, 1.45, -0.12]]), 0, 0, 0);
    const spikes = []; for (const [x, z, s] of [[0, 0.62, 0.75], [0, 0.12, 1.1], [0, -0.42, 1], [0, -0.92, 0.7], [0.42, 0.3, 0.6], [-0.42, 0.3, 0.6], [0.44, -0.3, 0.7], [-0.44, -0.3, 0.7]]) spikes.push([tint(cone(0.2 * s, 0.62 * s, 5), spike, moss), x, 2.06 + 0.22 * s - Math.abs(x) * 0.55 - Math.abs(z + 0.1) * 0.24, z, -0.15 - z * 0.25, 0, -x * 1.1]);
    p.glow(join(spikes));
    p.head([0, 1.3, 1.12], join([[tint(ball(0.5, 0.45, 0.52), face, leg), 0, 0.1, 0.32], [tint(ball(0.36, 0.2, 0.34), face), 0, 0.02, 0.58], [tint(ball(0.12), face), 0.3, 0.38, 0.36], [tint(ball(0.12), face), -0.3, 0.38, 0.36]]));
    p.jaw([0, -0.1, 0.22], join([[tint(ball(0.34, 0.13, 0.42), face, leg), 0, -0.05, 0.3]])); p.eyes([[0.33, 0.4, 0.44], [-0.33, 0.4, 0.44]], 0.095, hot ? '#ffb347' : '#12323a', !!hot);
    for (const [x, z] of [[0.58, 0.72], [-0.58, 0.72], [0.58, -0.72], [-0.58, -0.72]]) p.leg([x, 0.95, z], join([[tint(post(0.24, 0.3, 0.95), leg), 0, -0.42, 0], [tint(ball(0.33, 0.15, 0.4), leg), 0, -0.8, 0.08]]));
    p.tail([0, 1.1, -1.1], [0.34, 0.27, 0.2, 0.13].map((r, i) => join([[tint(ball(r, r * 0.85, 0.34), i % 2 ? leg : hi, lo), 0, 0, -0.18], [tint(cone(r * 0.4, r, 5), spike), 0, r * 0.95, -0.18]])), 0.36);
  },
  kong(p) {
    const grey = '#6e6786', pale = '#c8b2d6';
    p.body(join([[tint(rock(0.86, 0.8, 0.6, 1), G, B), 0, 1.35, 0], [tint(rock(0.55, 0.4, 0.45), B), 0, 0.85, 0], [tint(rock(0.4, 0.36, 0.42), grey), 0.75, 1.78, 0], [tint(rock(0.4, 0.36, 0.42), grey), -0.75, 1.78, 0]]));
    p.glow(join([[tint(new THREE.OctahedronGeometry(0.27).scale(0.8, 1, 0.5), '#f4d77b'), 0, 1.4, 0.55]]));
    p.head([0, 1.98, 0.12], join([[tint(rock(0.5, 0.45, 0.45, 1), pale, '#a48fb8'), 0, 0.26, 0.05], [tint(box(0.8, 0.11, 0.2), '#a48fb8'), 0, 0.42, 0.38, 0.2]])); p.jaw([0, 0.06, 0.12], join([[tint(rock(0.38, 0.16, 0.36), '#a48fb8'), 0, -0.05, 0.12]]));
    p.eyes([[0.19, 0.29, 0.47], [-0.19, 0.29, 0.47]], 0.075, '#f4d77b', true);
    for (const s of [1, -1]) { p.arm([s * 0.98, 1.72, 0], join([[tint(rock(0.27, 0.45, 0.27), grey), 0, -0.36, 0], [tint(rock(0.38, 0.42, 0.38, 1), grey, '#4f4a66'), 0, -0.98, 0.08]])); p.leg([s * 0.42, 0.8, 0], join([[tint(rock(0.31, 0.46, 0.33), grey), 0, -0.34, 0], [tint(box(0.5, 0.22, 0.66), '#585271'), 0, -0.69, 0.08]])); }
    p.flat();
  },
  mothra(p) {
    p.hover = 0.45; p.body(join([[tint(ball(0.38, 0.88, 0.4), '#2f62a3', '#1b3b66'), 0, 1.25, 0], [tint(ball(0.44, 0.3, 0.42), '#d6ffee', '#74c6ca'), 0, 1.62, 0]]));
    p.head([0, 1.85, 0.05], join([[tint(ball(0.36, 0.34, 0.36), '#2f62a3', '#244f7a'), 0, 0.14, 0.06], ...[1, -1].flatMap((s) => [[tint(post(0.025, 0.035, 0.6, 6), '#74c6ca'), s * 0.22, 0.6, 0.05, 0.2, 0, -s * 0.5], [tint(ball(0.075), '#f2ffb0'), s * 0.36, 0.86, 0.11]])]));
    p.jaw([0, 0.02, 0.2], join([[tint(ball(0.18, 0.08, 0.18), '#74c6ca'), 0, -0.05, 0.08]])); p.eyes([[0.17, 0.2, 0.34], [-0.17, 0.2, 0.34]], 0.12, '#f2ffb0', true);
    for (const s of [1, -1]) { const up = tint(wing([[0, 0], [0.5, 1.2, 1.55, 1.15], [1.05, 0.45, 1.2, -0.05], [0.5, -0.1, 0, -0.2]]), G, B), down = tint(wing([[0, 0], [0.7, 0, 1.1, -0.25], [1, -0.95, 0.55, -0.95], [0.15, -0.6, 0, -0.2]]), G, B), mark = tint(wing([[0.55, 0.75], [0.95, 0.35], [0.6, -0.02], [0.72, -0.1], [1.12, 0.35], [0.67, 0.85]], 0.02), '#d6ffee'); p.wing([s * 0.2, 1.45, -0.15], join([[up], [down]]), join([[mark, 0, 0, 0.07]]), s); }
    p.tail([0, 0.55, -0.1], [0.14, 0.12, 0.1, 0.08, 0.07].map((r) => join([[tint(ball(r, r, 0.2, 12), '#74c6ca'), 0, 0, -0.13]])), 0.24);
  },
  rodan(p) {
    p.hover = 0.55; const red = '#a94b45';
    p.body(join([[tint(new THREE.OctahedronGeometry(1).scale(1.35, 1.12, 0.26), G, B), 0, 1.35, 0], [tint(post(0.05, 0.05, 2.35, 8), red), 0, 1.35, 0.23], [tint(post(0.05, 0.05, 2.75, 8), red), 0, 1.37, 0.23, 0, 0, Math.PI / 2], [tint(ball(0.13, 0.13, 0.13), '#f7d488'), 0, 2.5, 0.2]]));
    p.glow(join([1, -1].flatMap((s) => [0, 1, 2].map((i) => [tint(cone(0.1, 0.42 - i * 0.07, 6), '#ffcf70', '#e8642f'), s * (1.2 - i * 0.28), 1.62 + i * 0.24, -0.05, 0, 0, -s * 0.8]))));
    p.head([0, 1.3, 0.28], join([[tint(box(0.42, 0.13, 0.06), '#5e3a47'), 0.33, 0.34, 0, 0, 0, 0.32], [tint(box(0.42, 0.13, 0.06), '#5e3a47'), -0.33, 0.34, 0, 0, 0, -0.32]]));
    p.jaw([0, 0.03, 0.02], join([[tint(new THREE.TorusGeometry(0.3, 0.05, 8, 18, Math.PI), '#fff0c4'), 0, 0.02, 0, 0, 0, Math.PI]])); p.eyes([[0.31, 0.23, 0.05], [-0.31, 0.23, 0.05]], 0.09, '#ffcf70', true);
    p.tail([0, 0.3, 0], [0, 1, 2, 3, 4].map((i) => join([[tint(box(0.13, 0.07, 0.4), '#f7d488', '#e8a13f'), 0, 0, -0.17, 0, i % 2 ? 0.75 : -0.75], [tint(cone(0.12, 0.2, 4), red), 0, 0.1, -0.3]])), 0.32);
  },
  mecha(p) {
    const steel = '#64869b', dark = '#36566d';
    p.body(join([[tint(soft(0.8, 0.72, 0.6), G, B), 0, 1.38, 0], [tint(soft(0.62, 0.32, 0.12), '#173c52'), 0, 1.6, 0.54], [tint(post(0.1, 0.1, 0.24), dark), 0, 1.4, -0.62, Math.PI / 2]]));
    p.gear([0, 1.4, -0.72], join([[tint(post(0.42, 0.42, 0.12, 20), '#f3c45c', '#c78f2f'), 0, 0, 0, Math.PI / 2], ...Array.from({ length: 8 }, (_, i) => [tint(box(0.17, 0.17, 0.12), '#f3c45c'), Math.cos(i * Math.PI / 4) * 0.48, Math.sin(i * Math.PI / 4) * 0.48, 0, 0, 0, i * Math.PI / 4])]));
    p.head([0, 1.6, 0.5], join([[tint(post(0.05, 0.05, 0.42, 8), dark), 0, 0.66, -0.4], [tint(post(0.05, 0.05, 0.4, 8), dark), 0.17, 0.92, -0.4, 0, 0, -1.1]])); p.eyes([[0.27, 0, 0.13], [-0.27, 0, 0.13]], 0.115, '#a8f3da', true);
    p.glow(join([[tint(ball(0.15), '#ffcf5a'), 0.38, 2.62, 0.1]])); p.jaw([0, -0.42, 0.06], join([[tint(soft(0.4, 0.07, 0.08), dark), 0, 0, 0]]));
    for (const s of [1, -1]) { p.arm([s * 0.88, 1.62, 0], join([[tint(ball(0.2), dark), 0, 0, 0], [tint(soft(0.19, 0.4, 0.22), steel), s * 0.08, -0.42, 0], [tint(soft(0.27, 0.24, 0.3), steel, dark), s * 0.1, -0.86, 0.06]])); p.leg([s * 0.4, 0.78, 0], join([[tint(soft(0.2, 0.36, 0.22), dark), 0, -0.3, 0], [tint(soft(0.29, 0.13, 0.4), dark), 0, -0.65, 0.08]])); }
  },
};

export function createCreature(kind, { boss = false } = {}) {
  const root = new THREE.Group(), whole = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), light = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0 });
  const legs = [], arms = [], wings = [], tails = []; let head = whole, jaw = null, gear = null, phase = Math.random() * 6, squash = 0, wasUp = false, swing = 0, hot = 0;
  root.add(whole); whole.rotation.order = 'YXZ';
  const mesh = (g, m = skin, to = whole) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = m === skin; to.add(x); return x; };
  const joint = (at, to = whole) => { const g = new THREE.Group(); g.position.set(...at); to.add(g); return g; };
  const p = {
    hover: 0, body: (g) => mesh(g), glow: (g) => { light.emissive.set(boss ? '#ff6a1f' : '#8fe8ff'); mesh(g, light); }, flat: () => { skin.flatShading = true; },
    head: (at, g) => { head = joint(at); head.home = head.position.clone(); mesh(g, skin, head); }, jaw: (at, g) => { jaw = joint(at, head); mesh(g, skin, jaw); }, gear: (at, g) => { gear = joint(at); mesh(g, skin, gear); },
    eyes: (list, r, color, lit) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.2, emissive: lit ? color : '#000', emissiveIntensity: 0.9 }); for (const at of list) { const e = mesh(ball(r, r, r * 0.7, 14), m, head); e.position.set(...at); e.castShadow = false; if (!lit) { const s = mesh(ball(r * 0.32, r * 0.32, r * 0.32, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), head); s.position.set(at[0] + r * 0.25, at[1] + r * 0.35, at[2] + r * 0.62); s.castShadow = false; } } },
    leg: (at, g) => { const j = joint(at); mesh(g, skin, j); legs.push(j); }, arm: (at, g) => { const j = joint(at); mesh(g, skin, j); arms.push(j); },
    wing: (at, g, mark, s) => { const j = joint(at); mesh(g, skin, j); light.emissive.set('#8fe8ff'); mesh(mark, light, j); j.scale.x = s; j.side = s; wings.push(j); },
    tail: (at, list, gap) => { let to = joint(at); tails.push(to); list.forEach((g, i) => { mesh(g, skin, to); if (i < list.length - 1) { to = joint([0, 0, -gap], to); tails.push(to); } }); },
  };
  BUILD[kind](p, boss); if (boss) root.scale.setScalar(2);
  const shoulder = arms.length ? 0 : 1, at = new THREE.Vector3(), warm = new THREE.Color('#ff5a1f'), ease = (v) => v * v * (3 - 2 * v);
  return {
    root, height: boss ? 5.2 : 2.6,
    /** Where a beam leaves from. */
    mouth: (out) => { root.updateWorldMatrix(true, true); return (jaw || head).getWorldPosition(out || at); },
    /** f: { speed, grounded, act, hurt, stun, dead, thermo, gliding, holding } */
    pose(f, dt, time) {
      const a = f.act, t = a ? a.t : 0, k = a ? Math.min(1, t / Math.max(0.01, a.wind)) : 0, after = a ? Math.min(1, Math.max(0, (t - a.wind) / 0.3)) : 0, walk = Math.min(1, f.speed / 3);
      phase += dt * (2 + f.speed * 1.5 / (boss ? 1.8 : 1)); swing += ((a?.name === 'tail' ? 1 : 0) - swing) * Math.min(1, dt * 14);
      if (wasUp && f.grounded) squash = 1; wasUp = !f.grounded; squash = Math.max(0, squash - dt * 4.5);
      const lift = p.hover ? p.hover + Math.sin(time * 2.6 + phase * 0.1) * 0.1 : Math.abs(Math.sin(phase)) * 0.07 * walk, crouch = a && ['leap', 'stomp'].includes(a.name) && f.grounded ? k * 0.16 : 0;
      whole.position.set(0, f.dead ? -Math.max(0, f.dead - 1) * 2 : lift, 0); whole.rotation.set(p.hover ? walk * 0.28 : 0, 0, Math.sin(phase) * 0.035 * walk); whole.scale.set(1 + squash * 0.13 + crouch * 0.5, 1 - squash * 0.2 - crouch, 1 + squash * 0.13 + crouch * 0.5);
      let nod = Math.sin(time * 1.7) * 0.03, open = 0;
      if (a?.name === 'tail') whole.rotation.y = -0.5 * k + (0.5 + Math.PI * 2) * ease(after);
      if (a?.name === 'bite') { const go = after < 0.4 ? after / 0.4 : 1 - (after - 0.4) / 0.6; whole.position.z = -0.25 * k + 1.05 * go; whole.rotation.x += 0.24 * go - 0.1 * k; open = after ? Math.max(0, 0.75 - after * 3) : k * 0.75; }
      if (a && /beam|burning/.test(a.name)) { nod = after ? 0 : -0.45 * k; open = 0.55 * k; whole.position.x = Math.sin(time * 60) * 0.012 * k; }
      if (f.stun > 0) whole.rotation.x -= 0.25;
      if (f.dead) whole.rotation.z = Math.min(1.45, f.dead * 3.2);
      if (head !== whole) head.rotation.x = nod; if (jaw) jaw.rotation.x = open;
      legs.forEach((l, i) => { const beat = legs.length === 4 ? [0, Math.PI, Math.PI, 0][i] : i * Math.PI; l.rotation.x = f.grounded ? Math.sin(phase + beat) * 0.55 * walk : 0.4; });
      arms.forEach((r, i) => { const s = i ? -1 : 1, act = a?.name === 'bite' ? -1.9 * (after ? 1 - after : k) : 0; r.rotation.x = f.holding ? -1.35 : act || (f.grounded ? Math.sin(phase + (i ? 0 : Math.PI)) * 0.5 * walk : -0.7); r.rotation.z = f.holding ? s * -0.1 : s * (0.1 + swing * 1.2 + (f.grounded ? 0 : 0.5)); });
      wings.forEach((w) => { const flap = f.gliding ? 0.15 : Math.sin(time * (f.speed > 1 ? 13 : 7)) * 0.5; w.rotation.y = w.side * (flap - 0.1); w.rotation.z = 0; });
      tails.forEach((s, i) => { s.rotation.y = Math.sin(time * 2.4 - i * 0.7 + phase * 0.3) * (0.14 + walk * 0.1) + swing * 0.35; s.rotation.x = i ? 0.02 : p.hover ? -0.9 : -0.12; });
      if (gear) gear.rotation.z += dt * (1.2 + f.speed);
      const want = f.thermo > 0 ? 1.6 + Math.sin(time * 5) * 0.35 : a && /beam|burning/.test(a.name) ? 0.4 + 1.8 * k : boss ? (f.angry ? 1.1 : 0.45) : 0.12; hot += (want - hot) * Math.min(1, dt * 9); light.emissiveIntensity = hot;
      if (f.hurt > 0) skin.emissive.set('#ff3b2a').multiplyScalar(0.35 * Math.min(1, f.hurt * 6)); else if (f.thermo > 0) skin.emissive.copy(warm).multiplyScalar(0.32 + Math.sin(time * 5) * 0.08); else if (f.angry) skin.emissive.copy(warm).multiplyScalar(0.09); else skin.emissive.set(0);
      if (!shoulder && f.holding) whole.rotation.x -= 0.08;
    },
    dispose() { root.removeFromParent(); root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); },
  };
}
