import { propGeometry } from './props.mjs';
/* rosetta3d/level-view.mjs: draws a scene with Three.js and keeps the drawing in step with it.
 *
 *   const view = createLevelView(THREE, threeScene, { isDone: (id) => false, isOpen: (goal) => true });
 *   view.sync(level);                      // call after every change; only what changed is rebuilt
 *   view.setEditing(true); view.select(ids); view.pick(raycaster);
 */
import { createLandView } from './land-view.mjs';
import { FLOOR, START, find, stopId } from './scene-edit.mjs';
import { rayLand, readLand } from './terrain.mjs';

const RAD = Math.PI / 180;

function gridTexture(THREE) {
  // One tile is one metre, so the floor and walls work as a ruler.
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = 'rgba(0,0,0,.34)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const shapeOf = (THREE, o) => (o.type === 'ball' ? metreBall(THREE, o.size[0]) : metreBox(THREE, o.size));
function metreBall(THREE, across) {   // the squares go round it, so you can see it roll
  const geometry = new THREE.SphereGeometry(across / 2, 32, 20), uv = geometry.attributes.uv, n = Math.max(1, Math.round(across));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n * 6, uv.getY(i) * n * 3);
  return geometry;
}
function metreBox(THREE, [w, h, d]) {
  const geometry = new THREE.BoxGeometry(w, h, d), uv = geometry.attributes.uv, faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [u, v] = faces[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); }
  return geometry;
}

// The collision box is the chassis. Track rollers are visual and use the
// actual speed at each side of the chassis, including turns in place.
function clearRover(entry) {
  if (!entry.deck) return;
  entry.deck.removeFromParent();
  entry.deck.traverse(child => {
    if (child.isMesh) { child.geometry.dispose(); child.material.dispose(); }
  });
  entry.deck = null; entry.rollers = null;
}
function buildRover(T, entry, [width,height,length]) {
  const deck = new T.Group();
  entry.mesh.add(deck); entry.deck = deck; entry.rollers = [];
  const piece = (geometry,color,x,y,z,light=false) => {
    const material = light ? new T.MeshBasicMaterial({color}) : new T.MeshStandardMaterial({color, roughness:.65});
    const part = new T.Mesh(geometry,material);
    part.position.set(x,y,z); deck.add(part); return part;
  };
  const box = (x,y,z) => new T.BoxGeometry(x,y,z);
  piece(box(width*.7,.014,length*.72),0x273340,0,height/2,0);
  for (const side of [-1,1]) {
    const x = side*width;
    piece(box(width*.14,height*.96,length*.91),0x17202b,x*.54,0,0);
    piece(box(width*.04,.018,length*.83),0xf9d369,x*.39,height/2,0);
    piece(box(width*.22,height*.42,.036),0xfffce1,x*.28,0,length/2,true);
    piece(box(width*.17,height*.32,.036),0xf75032,x*.28,0,-length/2,true);
    for (let i=-2; i<=2; i++) {
      const radius = Math.min(height*.4,length*.08);
      const wheel = piece(new T.CylinderGeometry(radius,radius,width*.03,12),0x63758c,x*.62,0,i*length*.17);
      wheel.rotation.z = Math.PI/2;
      const stripe = piece(box(radius*1.5,width*.035,radius*.32),0xc3d3d9,0,0,0);
      wheel.add(stripe);
      entry.rollers.push({wheel, radius, offset:x*.62});
    }
  }
}
function roll(entry,b) {
  for (const r of entry.rollers) {
    const angle = ((b.travel || 0) - r.offset * (b.heading || 0)) / r.radius;
    r.wheel.rotation.set(0,0,Math.PI/2);
    r.wheel.rotateY(-angle);
  }
}

export function createLevelView(THREE, stage, { isDone, isOpen = () => true }) {
  const map = gridTexture(THREE), root = new THREE.Group(), marks = new THREE.Group();
  stage.add(root, marks); marks.visible = false;
  const land = createLandView(THREE, root, map);
  const meshes = new Map(), zones = new Map();
  let level = null, chosen = [], editing = false;

  const start = new THREE.Group();   // an arrow on the floor showing where, and which way, players begin
  const paint = new THREE.MeshBasicMaterial({ color: '#1f9d7a' });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), paint), tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 16), paint);
  ring.rotation.x = Math.PI / 2; tip.rotation.x = Math.PI / 2; tip.position.z = 0.85; ring.position.y = tip.position.y = 0.06;
  const grab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.9), new THREE.MeshBasicMaterial({ visible: false })); grab.position.y = 0.9; grab.userData.id = START;
  start.add(ring, tip, grab); marks.add(start);

  /* While building: something to click on each person, and their stops as numbered discs joined by a dashed line. */
  const folk = new THREE.Group(), numbers = new Map(); marks.add(folk);
  let folkWas = null;
  const discShape = new THREE.CylinderGeometry(0.3, 0.3, 0.06, 24), unseen = new THREE.MeshBasicMaterial({ visible: false }), trail = new THREE.LineDashedMaterial({ color: '#17212b', dashSize: 0.25, gapSize: 0.18 });
  function numberPaint(n) {
    if (numbers.has(n)) return numbers.get(n);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#17212b'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 36px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 32, 34);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map, transparent: true }); numbers.set(n, m); return m;
  }
  function drawFolk(people = []) {
    if (people === folkWas) return; folkWas = people;
    for (const o of [...folk.children]) { o.removeFromParent(); if (o.isLine || o.userData.own) o.geometry.dispose(); if (o.userData.tint) o.material.dispose(); }
    for (const p of people) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, p.height, 0.7), unseen); body.position.set(p.pos[0], p.pos[1] + p.height / 2, p.pos[2]); Object.assign(body.userData, { id: p.id, own: true }); folk.add(body);
      const tint = new THREE.MeshBasicMaterial({ color: p.color });
      p.stops.forEach((s, i) => {
        const disc = new THREE.Mesh(discShape, tint); disc.position.set(s[0], s[1] + 0.04, s[2]); Object.assign(disc.userData, { id: stopId(p.id, i), tint: !i });
        const sign = new THREE.Sprite(numberPaint(i + 1)); sign.scale.setScalar(0.45); sign.position.set(s[0], s[1] + 0.55, s[2]); sign.userData.id = disc.userData.id; folk.add(disc, sign);
      });
      if (!p.stops.length) { tint.dispose(); continue; }
      const round = [p.pos, ...p.stops, ...(p.tour === 'round' && p.stops.length > 1 ? [p.stops[0]] : [])].map((s) => new THREE.Vector3(s[0], s[1] + 0.08, s[2])), line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(round), trail); line.computeLineDistances(); folk.add(line);
    }
  }
  const outline = new THREE.Group(); marks.add(outline);
  const lineMaterial = new THREE.LineBasicMaterial({ color: '#ffb000', depthTest: false, transparent: true }), pathMaterial = new THREE.LineDashedMaterial({ color: '#ffb000', dashSize: 0.3, gapSize: 0.2, depthTest: false, transparent: true });

  function paintSign(z) {
    const { canvas, texture } = zones.get(z.id), g = canvas.getContext('2d'), ok = isDone(z.id);
    g.clearRect(0, 0, 512, 112);
    g.fillStyle = ok ? '#1f6f5c' : z.destination ? '#513390' : '#17212b'; g.beginPath(); g.roundRect(4, 4, 504, 104, 22); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 40; const text = (ok ? '✓ ' : '') + (z.destination ? '➜ ' : '') + z.label;
    do { g.font = `600 ${px}px system-ui, sans-serif`; px -= 2; } while (px > 12 && g.measureText(text).width > 470);
    g.fillText(text, 256, 58);
    texture.needsUpdate = true; showSign(zones.get(z.id));
  }
  /* Areas have no sign, and a goal that is not open yet keeps quiet. */
  function showSign({ sprite, z }) { sprite.visible = editing || (!z.area && isOpen(z)); }
  function dropZone(id) {
    const e = zones.get(id);
    e.sprite.removeFromParent(); e.sprite.material.dispose(); e.texture.dispose(); e.box.removeFromParent(); e.box.geometry.dispose(); e.box.material.dispose(); zones.delete(id);
  }

  function sync(next) {
    level = next; land.sync(level);
    const live = new Set(level.objects.map((o) => o.id)), liveZones = new Set(level.zones.map((z) => z.id));
    for (const [id, { mesh }] of meshes) if (!live.has(id)) { clearRover(meshes.get(id)); mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); meshes.delete(id); }
    for (const id of zones.keys()) if (!liveZones.has(id)) dropZone(id);
    for (const { mesh } of meshes.values()) { mesh.visible = true; mesh.userData.dark = false; mesh.userData.still = null; }
    for (const o of level.objects) {
      let e = meshes.get(o.id);
      const asset = o.prop ? level.props[o.prop] : null;
      const shape = () => asset ? propGeometry(THREE, asset, o.size) : shapeOf(THREE, o);
      if (!e) {
        const mesh = new THREE.Mesh(shape(), new THREE.MeshStandardMaterial({ roughness: 0.9 }));
        mesh.userData.id = o.id; mesh.receiveShadow = true; root.add(mesh); meshes.set(o.id, e = { mesh });
      } else if (e.o === o && e.asset === asset) {
        e.mesh.position.set(...o.pos); e.mesh.rotation.set(...o.rot.map(r => r * RAD)); continue;
      } else if (e.asset !== asset || e.o.type !== o.type || e.o.size.some((n,i) => n !== o.size[i])) {
        e.mesh.geometry.dispose(); e.mesh.geometry = shape();
      }
      if (e.asset !== asset) {
        e.asset = asset;
        Object.assign(e.mesh.material, { map: asset ? null : map, vertexColors: !!asset, side: asset ? THREE.DoubleSide : THREE.FrontSide });
        e.mesh.material.needsUpdate = true;
      }
      if (!!e.deck !== !!o.physics?.drive || (e.deck && e.o.size.some((n,i) => n !== o.size[i]))) {
        clearRover(e);
        if (o.physics?.drive) buildRover(THREE,e,o.size);
      }
      e.o = o;
      e.mesh.material.color.set(o.color);
      if (e.mesh.material.transparent === o.solid) { Object.assign(e.mesh.material, { transparent: !o.solid, opacity: o.solid ? 1 : 0.55 }); e.mesh.material.needsUpdate = true; }
      e.mesh.castShadow = o.id !== FLOOR && o.solid && !o.light;   // the light is inside a lamp, so its own shadow would black it out
      if (!o.light) e.mesh.material.emissive.set(0);
      e.mesh.position.set(...o.pos); e.mesh.rotation.set(...o.rot.map((r) => r * RAD));
    }
    for (const z of level.zones) {
      let e = zones.get(z.id);
      if (!e) {
        const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 112;
        const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true })); sprite.scale.set(2.75, 0.6, 1);
        const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.22, depthWrite: false })); box.userData.id = z.id;
        root.add(sprite); marks.add(box); zones.set(z.id, e = { canvas, texture, sprite, box });
      }
      if (e.z === z) continue;
      e.z = z; e.box.material.color.set(z.area ? '#4fb4ff' : '#ffd24a'); e.box.position.set(...z.pos); e.box.scale.set(...z.size);
      e.sprite.position.set(z.pos[0], z.pos[1] + z.size[1] / 2 + 1.3, z.pos[2]);
      paintSign(z);
    }
    start.position.set(...level.spawn.pos); start.rotation.y = level.spawn.yaw * RAD;
    if (editing) drawFolk(level.people);
    outlineChosen();
  }

  /* Ropes, springs and axles: one batch of thin rods, laid along each joint every frame. */
  const RODS = 4000, rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshStandardMaterial({ roughness: 0.7 }), RODS);
  rods.count = 0; rods.frustumCulled = false; rods.castShadow = true; root.add(rods);
  const rope = new THREE.Color('#c9a86a'), steel = new THREE.Color('#aab4bd'), pin = new THREE.Color('#ffb000'), from = new THREE.Vector3(), to = new THREE.Vector3(), way = new THREE.Vector3(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), other = new THREE.Vector3(), spin = new THREE.Quaternion(), place = new THREE.Matrix4();
  function rod(p, q, thick, color) {
    if (rods.count >= RODS) return;
    way.subVectors(q, p); const l = way.length(); if (l < 1e-5) return;
    place.compose(side.addVectors(p, q).multiplyScalar(0.5), spin.setFromUnitVectors(up, way.divideScalar(l)), size.set(thick, l * 1.02, thick));
    rods.setMatrixAt(rods.count, place); rods.setColorAt(rods.count++, color);
  }
  function drawJoints(physics) {
    rods.count = 0;
    for (const j of physics?.joints || []) {
      if (j.a.box.off || j.b.box?.off) continue;
      const [p, q] = physics.ends(j);
      if (j.type === 'hinge') { if (!editing) continue; const a = physics.axis(j); rod(from.set(...p.map((v, i) => v - a[i] * 0.45)), to.set(...p.map((v, i) => v + a[i] * 0.45)), 0.035, pin); continue; }
      if (j.type === 'weld') { if (editing) for (const k of [0, 1, 2]) rod(from.set(...p.map((v, i) => v - (i === k ? 0.12 : 0))), to.set(...p.map((v, i) => v + (i === k ? 0.12 : 0))), 0.03, pin); continue; }
      const far = Math.hypot(...p.map((v, i) => v - q[i]));
      if (j.type === 'rope') {   // a slack rope hangs in a curve about as deep as its spare length allows
        const spare = Math.max(0, j.length - far), sag = Math.min(spare / 2 + 0.6 * Math.sqrt(far * spare), j.length / 2), n = sag > 0.01 ? 12 : 1;
        const at = (t, v) => v.set(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t);
        for (let i = 0; i < n; i++) rod(at(i / n, from), at((i + 1) / n, to), 0.03, rope);
      } else {
        const d = q.map((v, i) => (v - p[i]) / (far || 1)), u = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [0, -d[2], d[1]], l = Math.hypot(...u), e = u.map((v) => v / l), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], turns = Math.max(4, Math.min(12, Math.round(j.length * 6))), n = turns * 10;
        const at = (t, v) => { const a = t * turns * Math.PI * 2, r = 0.09 * Math.min(1, t * 12, (1 - t) * 12); return v.set(...[0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t + (e[i] * Math.cos(a) + f[i] * Math.sin(a)) * r)); };
        for (let i = 0; i < n; i++) rod(at(i / n, from), at((i + 1) / n, to), 0.014, steel);
      }
    }
    rods.instanceMatrix.needsUpdate = true; if (rods.instanceColor) rods.instanceColor.needsUpdate = true;
  }

  function outlineChosen() {
    for (const l of [...outline.children]) { l.removeFromParent(); l.geometry.dispose(); }
    if (!editing || !level) return;
    for (const id of chosen) {
      const t = find(level, id); if (!t) continue;
      const size = t.size || (t.states ? [0.8, t.height, 0.8] : t.stop !== undefined ? [0.8, 0.8, 0.8] : [1, 1.8, 1]), frame = new THREE.BoxGeometry(...size), edges = new THREE.LineSegments(new THREE.EdgesGeometry(frame), lineMaterial);
      frame.dispose();
      edges.position.set(t.pos[0], t.pos[1] + (t.size ? 0 : size[1] / 2), t.pos[2]); if (t.rot) edges.rotation.set(...t.rot.map((r) => r * RAD)); edges.renderOrder = 6;
      outline.add(edges);
      if (t.states && t.sight) {   // how far, and how wide, they see
        const fan = new THREE.CircleGeometry(t.sight, 40, Math.PI / 2 - t.view * RAD / 2, t.view * RAD), see = new THREE.LineSegments(new THREE.EdgesGeometry(fan), lineMaterial); fan.dispose();
        see.rotation.set(Math.PI / 2, 0, 0); const turned = new THREE.Group(); turned.add(see); turned.updateMatrixWorld(true);
        see.geometry.applyMatrix4(see.matrixWorld); see.rotation.set(0, t.yaw * RAD, 0); see.position.set(t.pos[0], t.pos[1] + 0.1, t.pos[2]); see.renderOrder = 6; outline.add(see);
      }
      if (t.motion) {
        const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...t.pos), new THREE.Vector3(...t.pos.map((v, i) => v + t.motion.by[i]))]), pathMaterial);
        path.computeLineDistances(); path.renderOrder = 6;
        const end = edges.clone(); end.geometry = edges.geometry.clone(); end.position.add(new THREE.Vector3(...t.motion.by));
        outline.add(path, end);
      }
    }
  }

  return {
    sync,
    repaintSigns() { level?.zones.forEach(paintSign); },
    showBrush: land.showBrush, animate: land.animate,
    setEditing(on) { editing = marks.visible = on; for (const e of zones.values()) showSign(e); land.setEditing(on); if (on) sync(level); else outlineChosen(); },
    select(ids) { chosen = ids; outlineChosen(); },
    /* Moving platforms: `a` is how far we are between two physics steps. */
    moveMovers(movers, a) { for (const b of movers) meshes.get(b.id)?.mesh.position.set(...b.pos.map((v, i) => b.prev[i] + (v - b.prev[i]) * a)); },
    /* What game rules have hidden, and which lamps they have switched off. */
    showParts(parts) { for (const [id, p] of parts) { const mesh = meshes.get(id)?.mesh; if (mesh) { mesh.visible = !p.off; mesh.userData.dark = p.dark; } } },
    drawJoints, meshOf: (id) => meshes.get(id)?.mesh,
    /* Loose objects, drawn between the last two physics steps. */
    moveLoose(physics, a) {
      for (const b of physics?.bodies || []) { const mesh = meshes.get(b.id)?.mesh; if (!mesh || (!b.awake && mesh.userData.still === b)) continue; mesh.position.set(...b.p.map((v, i) => b.prevP[i] + (v - b.prevP[i]) * a)); mesh.quaternion.set(...b.prevQ).slerp(spin.set(...b.q), a); mesh.userData.still = b.awake ? null : b; const entry = meshes.get(b.id); if (entry.rollers) roll(entry,b); }
      drawJoints(physics);
    },
    /* The nearest thing under a ray: { id, point }. Sculpted land answers as the floor. A goal is see-through, so anything solid in or behind it wins only if nearer. */
    pick(raycaster) {
      const hits = raycaster.intersectObjects([...[...meshes.values()].map((e) => e.mesh), ...[...zones.values()].map((e) => e.box), ...folk.children.filter((o) => o.userData.id), grab], false);
      const { origin, direction } = raycaster.ray, from = origin.toArray(), dir = direction.toArray(), ground = level.terrain && rayLand(readLand(level.terrain), from, dir, 400);
      if (ground && !(hits[0]?.distance < ground.t)) return { id: FLOOR, point: from.map((v, i) => v + dir[i] * ground.t) };
      return hits.length ? { id: hits[0].object.userData.id, point: hits[0].point.toArray() } : null;
    },
  };
}
