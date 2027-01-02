/* stations/sand.mjs: raking. The rake trails a little behind your hand, as if it had weight, so curves come out smooth. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { COURT, STONES } from '../level.mjs';
import { M, builder, rock } from '../materials.mjs';
import { MAX_STROKES, RAKES, arc, createSand, onRing, packStroke, raked, readStrokes, ringAround, unpackStroke } from '../sand.mjs';
import { createSandView } from '../sand-view.mjs';
import { button, choice, saveFile } from '../ui.mjs';

const POT = 0.3, EDGE = 0.25;
export function createSandStation(app) {
  const sand = createSand(COURT.width, COURT.depth), view = createSandView(sand, COURT); app.scene.add(view.mesh); app.state.strokes = readStrokes(app.state.strokes, sand);
  const stones = app.state.stones.map((s, i) => { const m = new THREE.Mesh(rock([5, 9, 14][i], 0.24), M.stone.clone()); m.material.vertexColors = false; m.material.color.set(['#6f726c', '#7d7c73', '#686d6b'][i]); m.scale.set(s.r, s.r * [1.15, 0.72, 0.62][i], s.r * 0.9); m.castShadow = m.receiveShadow = true; m.rotation.y = i * 2.1; app.scene.add(m); return m; });
  const moss = stones.map((m, i) => { const g = new THREE.Mesh(rock(30 + i, 0.2), new THREE.MeshStandardMaterial({ color: '#6b8040', roughness: 1 })); g.receiveShadow = true; app.scene.add(g); return g; });
  const rakeM = new THREE.Group(); app.scene.add(rakeM); rakeM.visible = false; const heads = Object.fromEntries(Object.entries(RAKES).map(([id, r]) => { const g = new THREE.Group(), b = builder(g); b.box(M.pale, [0, 0.085, 0], [r.width + 0.05, 0.05, 0.045], '#e8d0a8'); for (let i = 0; i < r.teeth; i++) b.box(M.pale, [(i - (r.teeth - 1) / 2) * r.width / r.teeth, 0.04, 0], [0.02, 0.09, 0.02], '#dcbf92'); b.bar(M.pale, [0, 0.09, 0], [0, 1.05, 1.5], 0.016, '#f0dcb8'); b.bar(M.pale, [-r.width * 0.3, 0.1, 0], [0, 0.3, 0.33], 0.009, '#dcbf92'); b.bar(M.pale, [r.width * 0.3, 0.1, 0], [0, 0.3, 0.33], 0.009, '#dcbf92'); b.done(); g.visible = false; rakeM.add(g); return [id, g]; }));
  let rake = 'wide', guide = 'rings', mode = 'rake', hand = null, at = null, path = null, lane = null, ring = null, grabbed = null, heading = 0, speed = 0, foot = null, left = 1;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02), hit = new THREE.Vector3(), inside = (p, e = 0) => p[0] > -e && p[1] > -e && p[0] < COURT.width + e && p[1] < COURT.depth + e;
  const blocks = () => [...app.state.stones, ...(app.state.display ? [{ x: app.state.display[0], z: app.state.display[1], r: POT, pot: true }] : [])];
  function settle() { app.state.stones.forEach((s, i) => { stones[i].position.set(COURT.x + s.x, s.r * [0.55, 0.36, 0.3][i], COURT.z + s.z); moss[i].position.set(COURT.x + s.x, 0.005, COURT.z + s.z); moss[i].scale.set(s.r * 1.22, 0.075, s.r * 1.12); }); }
  function replay() { sand.smooth(); for (const s of app.state.strokes) sand.stroke(unpackStroke(s), RAKES[s[0]]); }
  const point = (ray) => { if (!ray.intersectPlane(plane, hit)) return null; return [hit.x - COURT.x, hit.z - COURT.z]; };
  const dragTo = (p) => { if (Math.hypot(p[0] - at[0], p[1] - at[1]) < 0.004) return; sand.drag(at, p, RAKES[rake]); const a = Math.atan2(p[0] - at[0], p[1] - at[1]); heading += Math.atan2(Math.sin(a - heading), Math.cos(a - heading)) * 0.35; path.push(p); at = p; };
  function finish() { if (path?.length > 1) { app.state.strokes.push(packStroke(rake, path)); app.state.strokes.splice(0, Math.max(0, app.state.strokes.length - MAX_STROKES)); if (ring && Math.abs(ring.swept) > 5) { app.learn('karesansui'); if (!ring.stone.pot) app.say('A ring of waves around an island.'); } app.changed(); } path = ring = lane = null; speed = 0; app.audio.rake(0); }

  const station = {
    id: 'sand', title: 'Sand garden', jp: '枯山水', word: 'karesansui', sand,
    view() { return { eye: [COURT.x + COURT.width / 2, 7.6, COURT.z + COURT.depth + 3.4], look: [COURT.x + COURT.width / 2, 0, COURT.z + COURT.depth / 2 + 0.1], fit: [COURT.width * 1.2, COURT.depth * 0.9] }; },
    open(body) {
      mode = 'rake'; const draw = () => { body.replaceChildren(
        choice('Rake', Object.entries(RAKES).map(([id, r]) => [id, r.name, `${Math.round(r.width * 100)} cm`]), rake, (v) => { rake = v; }),
        choice('Guide', [['free', 'Free'], ['straight', 'Straight'], ['rings', 'Rings', 'Circles round the nearest stone']], guide, (v) => { guide = v; app.say({ free: 'The rake follows your hand.', straight: 'Lines stay straight, in lanes that meet.', rings: 'Drag around a stone. Start close, then work outward.' }[v]); }),
        choice('Your hand', [['rake', 'Rakes'], ['move', 'Moves stones']], mode, (v) => { mode = v; app.say(v === 'move' ? 'Drag a stone, or the bonsai if it is here.' : ''); }),
        Object.assign(document.createElement('div'), { className: 'grid' })); body.lastChild.append(
        button('Undo', () => { app.state.strokes.pop(); replay(); app.changed(); }), button('Smooth the sand', () => { app.state.strokes = []; replay(); app.changed(); app.say('Smooth. A fresh morning.'); }),
        button(app.state.display ? 'Take the bonsai back' : 'Bring the bonsai here', () => { app.state.display = app.state.display ? null : [7, 2.6]; app.state.tree.place = 'sun'; app.changed(); app.sandChanged(); draw(); }), button('Save a picture', () => app.photo().then((b) => saveFile(b, 'sand-garden.png')))); }; draw(); app.say('Drag across the sand to rake it.');
    },
    close() { finish(); hand = at = grabbed = null; rakeM.visible = false; },
    hover(ray) { const p = point(ray); hand = p && inside(p, 0.4) ? p : null; },
    down(ray) {
      const p = point(ray); if (!p || !inside(p, 0.2)) return false; hand = p;
      if (mode === 'move') { grabbed = blocks().map((s, i) => ({ s, i, d: Math.hypot(s.x - p[0], s.z - p[1]) - s.r })).sort((a, b) => a.d - b.d)[0]; if (grabbed.d > 0.25) grabbed = null; else { grabbed.off = [grabbed.s.x - p[0], grabbed.s.z - p[1]]; } return true; }
      if (guide === 'rings') { const r = ringAround(p, blocks(), RAKES[rake].width); if (r) { ring = { ...r, swept: 0 }; at = onRing(r, r.angle); } else at = [...p]; } else at = [...p];
      if (guide === 'straight') lane = { from: [...p], axis: null }; path = [at]; return true;
    },
    move(ray) { const p = point(ray); if (p) hand = p;
      if (grabbed && p) { const w = Math.min(COURT.width - grabbed.s.r - EDGE, Math.max(grabbed.s.r + EDGE, p[0] + grabbed.off[0])), d = Math.min(COURT.depth - grabbed.s.r - EDGE, Math.max(grabbed.s.r + EDGE, p[1] + grabbed.off[1])); if (blocks().some((o, i) => i !== grabbed.i && Math.hypot(o.x - w, o.z - d) < o.r + grabbed.s.r + 0.08)) return; grabbed.s.x = w; grabbed.s.z = d; if (grabbed.s.pot) app.state.display = [w, d]; else Object.assign(app.state.stones[grabbed.i], { x: w, z: d }); settle(); } },
    up() { if (grabbed) { grabbed = null; app.changed(); app.stonesMoved(); } finish(); },
    step(dt, active) {
      if (path && hand && active) {
        const was = at, k = 1 - Math.exp(-13 * dt);
        if (ring) { const to = Math.atan2(hand[1] - ring.z, hand[0] - ring.x), turn = Math.atan2(Math.sin(to - ring.angle), Math.cos(to - ring.angle)) * k; if (Math.abs(turn) > 0.002) { for (const p of arc(ring, ring.angle, ring.angle + turn).slice(1)) dragTo(p); ring.angle += turn; ring.swept += turn; } }
        else if (lane) { if (!lane.axis) { const dx = Math.abs(hand[0] - lane.from[0]), dz = Math.abs(hand[1] - lane.from[1]); if (Math.max(dx, dz) > 0.12) { lane.axis = dx > dz ? 'x' : 'z'; const w = RAKES[rake].width, snap = (v) => (Math.floor(v / w) + 0.5) * w; at = lane.axis === 'x' ? [lane.from[0], snap(lane.from[1])] : [snap(lane.from[0]), lane.from[1]]; path = [at]; heading = lane.axis === 'x' ? Math.sign(hand[0] - lane.from[0]) * Math.PI / 2 : hand[1] > lane.from[1] ? 0 : Math.PI; } } else dragTo(lane.axis === 'x' ? [at[0] + (hand[0] - at[0]) * k, at[1]] : [at[0], at[1] + (hand[1] - at[1]) * k]); }
        else dragTo([at[0] + (hand[0] - at[0]) * k, at[1] + (hand[1] - at[1]) * k]);
        speed += (Math.hypot(at[0] - was[0], at[1] - was[1]) / Math.max(dt, 0.004) - speed) * 0.3; app.audio.rake(speed);
      }
      rakeM.visible = active && mode === 'rake' && !!(path ? at : hand); if (rakeM.visible) { const p = path ? at : hand; rakeM.position.set(COURT.x + p[0], 0.015, COURT.z + p[1]); rakeM.rotation.y = heading; for (const [id, g] of Object.entries(heads)) g.visible = id === rake; }
      view.sync();
    },
    /* Your own footprints, when you walk across it. */
    walk([x, , z], yaw, grounded) { const p = [x - COURT.x, z - COURT.z]; if (!grounded || !inside(p)) { foot = null; return; } if (foot && Math.hypot(p[0] - foot[0], p[1] - foot[1]) < 0.55) return; if (foot) { left = -left; sand.print(p[0] + Math.cos(yaw) * 0.1 * left, p[1] - Math.sin(yaw) * 0.1 * left, yaw); } foot = p; },
    settle, replay, on: ([x, , z]) => inside([x - COURT.x, z - COURT.z]), share: () => raked(sand), reset() { app.state.stones = STONES.map((s) => ({ ...s })); settle(); },
  };
  settle(); replay(); return station;
}
