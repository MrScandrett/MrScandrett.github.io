/* rosetta3d/level-view.mjs: draws a scene with Three.js and keeps the drawing in step with it.
 *
 *   const view = createLevelView(THREE, threeScene, { isDone: (id) => false });
 *   view.sync(level);                      // call after every change; only what changed is rebuilt
 *   view.setEditing(true); view.select(ids); view.pick(raycaster);
 */
import { createLandView } from './land-view.mjs';
import { FLOOR, START, find } from './scene-edit.mjs';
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
function metreBox(THREE, [w, h, d]) {
  const geometry = new THREE.BoxGeometry(w, h, d), uv = geometry.attributes.uv, faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [u, v] = faces[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); }
  return geometry;
}

export function createLevelView(THREE, stage, { isDone }) {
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

  const outline = new THREE.Group(); marks.add(outline);
  const lineMaterial = new THREE.LineBasicMaterial({ color: '#ffb000', depthTest: false, transparent: true }), pathMaterial = new THREE.LineDashedMaterial({ color: '#ffb000', dashSize: 0.3, gapSize: 0.2, depthTest: false, transparent: true });

  function paintSign(z) {
    const { canvas, texture } = zones.get(z.id), g = canvas.getContext('2d'), ok = isDone(z.id);
    g.clearRect(0, 0, 512, 112);
    g.fillStyle = ok ? '#1f6f5c' : '#17212b'; g.beginPath(); g.roundRect(4, 4, 504, 104, 22); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 40; const text = (ok ? '✓ ' : '') + z.label;
    do { g.font = `600 ${px}px system-ui, sans-serif`; px -= 2; } while (px > 12 && g.measureText(text).width > 470);
    g.fillText(text, 256, 58);
    texture.needsUpdate = true;
  }
  function dropZone(id) {
    const e = zones.get(id);
    e.sprite.removeFromParent(); e.sprite.material.dispose(); e.texture.dispose(); e.box.removeFromParent(); e.box.geometry.dispose(); e.box.material.dispose(); zones.delete(id);
  }

  function sync(next) {
    level = next; land.sync(level);
    const live = new Set(level.objects.map((o) => o.id)), liveZones = new Set(level.zones.map((z) => z.id));
    for (const [id, { mesh }] of meshes) if (!live.has(id)) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); meshes.delete(id); }
    for (const id of zones.keys()) if (!liveZones.has(id)) dropZone(id);
    for (const o of level.objects) {
      let e = meshes.get(o.id);
      if (!e) {
        const mesh = new THREE.Mesh(metreBox(THREE, o.size), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
        mesh.userData.id = o.id; mesh.receiveShadow = true; root.add(mesh); meshes.set(o.id, e = { mesh });
      } else if (e.o === o) { if (o.motion) e.mesh.position.set(...o.pos); continue; } else if (e.o.size.some((n, i) => n !== o.size[i])) { e.mesh.geometry.dispose(); e.mesh.geometry = metreBox(THREE, o.size); }
      e.o = o;
      e.mesh.material.color.set(o.color);
      if (e.mesh.material.transparent === o.solid) { Object.assign(e.mesh.material, { transparent: !o.solid, opacity: o.solid ? 1 : 0.55 }); e.mesh.material.needsUpdate = true; }
      e.mesh.castShadow = o.id !== FLOOR && o.solid;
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
      e.z = z; e.box.position.set(...z.pos); e.box.scale.set(...z.size);
      e.sprite.position.set(z.pos[0], z.pos[1] + z.size[1] / 2 + 1.3, z.pos[2]);
      paintSign(z);
    }
    start.position.set(...level.spawn.pos); start.rotation.y = level.spawn.yaw * RAD;
    outlineChosen();
  }

  function outlineChosen() {
    for (const l of [...outline.children]) { l.removeFromParent(); l.geometry.dispose(); }
    if (!editing || !level) return;
    for (const id of chosen) {
      const t = find(level, id); if (!t) continue;
      const size = t.size || [1, 1.8, 1], frame = new THREE.BoxGeometry(...size), edges = new THREE.LineSegments(new THREE.EdgesGeometry(frame), lineMaterial);
      frame.dispose();
      edges.position.set(t.pos[0], t.pos[1] + (t.size ? 0 : 0.9), t.pos[2]); if (t.rot) edges.rotation.set(...t.rot.map((r) => r * RAD)); edges.renderOrder = 6;
      outline.add(edges);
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
    setEditing(on) { editing = marks.visible = on; land.setEditing(on); if (on) sync(level); else outlineChosen(); },
    select(ids) { chosen = ids; outlineChosen(); },
    /* Moving platforms: `a` is how far we are between two physics steps. */
    moveMovers(movers, a) { for (const b of movers) meshes.get(b.id)?.mesh.position.set(...b.pos.map((v, i) => b.prev[i] + (v - b.prev[i]) * a)); },
    /* The nearest thing under a ray: { id, point }. Sculpted land answers as the floor. A goal is see-through, so anything solid in or behind it wins only if nearer. */
    pick(raycaster) {
      const hits = raycaster.intersectObjects([...[...meshes.values()].map((e) => e.mesh), ...[...zones.values()].map((e) => e.box), grab], false);
      const { origin, direction } = raycaster.ray, from = origin.toArray(), dir = direction.toArray(), ground = level.terrain && rayLand(readLand(level.terrain), from, dir, 400);
      if (ground && !(hits[0]?.distance < ground.t)) return { id: FLOOR, point: from.map((v, i) => v + dir[i] * ground.t) };
      return hits.length ? { id: hits[0].object.userData.id, point: hits[0].point.toArray() } : null;
    },
  };
}
