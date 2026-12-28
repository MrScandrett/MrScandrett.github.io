/* Draws the three-lane runner (game-studio-collectibles-lab.js) in 3D. The lab keeps every rule; this file only shows it.
   Lanes are 2.2 m apart. A thing's z goes from 0 (far away) to 1; at 0.4 a second that is the run's 9 m/s, so z = 1 is 22.5 m. */
import { block, box, makeBody, makeScene, openStage } from './game-studio-stage.mjs';
import { buildCollectible } from './game-studio-collectible-model.mjs';

const LANE = 2.2, REACH = 22.5, HERE = 0.96, LOOP = 24;
const glow = (color, power = 9) => ({ light: { kind: 'glow', color, power, reach: 9 }, solid: false });
/* One 24 m stretch of each world. It repeats, so the run never ends. */
const WORLDS = {
  skyway: { road: '#5d6f7d', ground: '#88a8a0', line: '#f2f6f8', edge: '#7ad9ff', sky: { time: 12.2, turn: 180, fog: 150 }, make: (n, z) => [0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => {
    const tall = 4 + ((i * 5 + (s + 1) * 3) % 7) * 1.3; return block(`tower-${n}-${i}-${s}`, s * (8.5 + (i % 2) * 2.5), z - i * 6 - 3, 4, 4.4, tall, ['#c8d3da', '#9fb6c4', '#e0c9a2', '#b7c7b2'][(i + (s > 0 ? 2 : 0)) % 4]);
  })) },
  ruins: { road: '#8a7f63', ground: '#6f8a5a', line: '#e9dcb4', edge: '#ffd98a', sky: { time: 16.6, turn: 150, fog: 110 }, make: (n, z) => [-1, 1].flatMap((s) => [
    block(`base-${n}-${s}`, s * 11, z - 7, 9, 9, 1.8, '#a89a74'), box(`mid-${n}-${s}`, [s * 11, 2.7, z - 7], [6.4, 1.8, 6.4], '#b5a780'), box(`top-${n}-${s}`, [s * 11, 4.5, z - 7], [3.6, 1.8, 3.6], '#c2b48c'),
    block(`pillar-${n}-${s}`, s * 5, z - 15, 0.9, 0.9, s > 0 ? 3.6 : 2.1, '#c2b48c'), block(`pillar-b-${n}-${s}`, s * 5, z - 20, 0.9, 0.9, s > 0 ? 1.4 : 3.6, '#b5a780'),
    block(`trunk-${n}-${s}`, s * 8, z - 18, 0.4, 0.4, 2.4, '#7a5a3a'), box(`leaves-${n}-${s}`, [s * 8, 3.2, z - 18], [2.6, 2.2, 2.6], '#4f7f4a', { rot: [0, 25, 0] })]) },
  neon: { road: '#262b52', ground: '#191c3a', line: '#59ecff', edge: '#ff4eb8', sky: { time: 21.6, turn: 210, fog: 110, fill: 1.7 }, make: (n, z) => [0, 1, 2].flatMap((i) => [-1, 1].flatMap((s) => {
    const tall = 5 + ((i * 3 + (s + 1) * 2) % 5) * 1.8, x = s * (8.5 + (i % 2) * 2), color = (i + (s > 0 ? 1 : 0)) % 2 ? '#3be8ff' : '#ff4eb8', at = z - i * 8 - 4;
    return [block(`tower-${n}-${i}-${s}`, x, at, 4, 5, tall, '#3a3f78'), box(`sign-${n}-${i}-${s}`, [x - s * 2.1, tall * 0.55, at], [0.16, tall * 0.6, 0.7], color, glow(color))];
  })) },
};
/* `flat` leaves out everything beside the near edge, which would stand in front of the 2D and 2.5D cameras. */
const road = (name, flat) => {
  const w = WORLDS[name] || WORLDS.skyway, objects = [box('ground', [0, -0.6, -60], [120, 1, 260], w.ground), box('road', [0, -0.25, -60], [LANE * 3 + 0.8, 0.5, 260], w.road)];
  for (let n = -1; n < 6; n++) {
    objects.push(...w.make(n + 1, -n * LOOP));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) objects.push(box(`dash-${n + 1}-${i}-${s}`, [s * LANE / 2, 0.01, -n * LOOP - i * 4 - 1], [0.12, 0.02, 1.8], w.line, { solid: false }));
  }
  return makeScene('Runner road', flat ? objects.filter((o) => o.pos[0] < 4) : objects, { bounds: 200, sky: w.sky });
};

export async function createRunnerView(canvas) {
  let world = 'skyway', flat = false, look = '', model = null, trail = [], beat = 0;
  const stage = await openStage(canvas, road(world), { fov: 46 }), { THREE, camera } = stage, body = makeBody();
  body.config = { walkSpeed: 1.8, runSpeed: 6 };
  const run = new THREE.Group(); stage.extras.add(run);   // everything that travels with the player
  const pool = (make) => { const all = []; return (list, put) => { list.forEach((data, i) => { all[i] ||= run.add(make()).children.at(-1); all[i].visible = true; put(all[i], data); }); all.slice(list.length).forEach((m) => { m.visible = false; }); }; };
  const solid = (geometry, color, more) => { const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...more })); m.castShadow = m.receiveShadow = true; return m; };
  const cage = (w, h, d, color) => new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color }));

  const crates = pool(() => { const g = new THREE.Group(); g.add(solid(new THREE.BoxGeometry(1.1, 1.1, 1.1), '#b4483d'), cage(1.12, 1.12, 1.12, '#ffc1b8')); return g; });
  const pads = pool(() => {
    const g = new THREE.Group(), base = solid(new THREE.BoxGeometry(1.7, 0.08, 1.9), '#1f7a4c', { emissive: '#1b8a52', emissiveIntensity: 0.6 }); base.position.y = 0.04; g.add(base);
    for (const z of [-0.4, 0.35]) { const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 3), new THREE.MeshBasicMaterial({ color: '#d9ffe9' })); arrow.rotation.x = -Math.PI / 2; arrow.scale.z = 0.08; arrow.position.set(0, 0.1, z); g.add(arrow); }
    return g;
  });
  const boxes = pool(() => cage(1.8, 1.8, 1.8, '#65e49b')), crateBoxes = pool(() => cage(1.5, 1.5, 1.5, '#ff7e75')), mine = cage(0.9, 1.75, 0.9, '#7ad9ff'); run.add(mine);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 20), stage.paint('#ffd166', { opacity: 0.2 })); run.add(shield);
  const edges = [-1, 1].map((s) => { const m = stage.add(new THREE.BoxGeometry(0.14, 0.1, 260), new THREE.MeshBasicMaterial({ color: '#7ad9ff' })); m.position.set(s * (LANE * 1.5 + 0.3), 0.06, -60); return m; });
  const wake = stage.ribbon('#69e6ff', 0.5, 40, 0.06), items = [];
  const xOf = (lane) => (lane - 1) * LANE, zOf = (z) => (HERE - z) * -REACH;

  function lens(mode, at) {
    const fov = mode === '2d' ? 11 : mode === '2.5d' ? 34 : 50; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const narrow = Math.max(1, 1.45 / Math.max(0.5, camera.aspect));
    if (mode === '2d') stage.look([44 * narrow, 25 * narrow, at - 6], [0, 0.6, at - 6]);
    else if (mode === '2.5d') stage.look([7 * narrow, 9.5 * narrow, at + 9 * narrow], [0, 0, at - 5]);
    else stage.look([0, 3.4 * narrow, at + 6.4 * narrow], [0, 0.9, at - 7]);
    camera.updateMatrixWorld();
  }
  return {
    get ctx() { return stage.ctx; }, get width() { return stage.width; }, get height() { return stage.height; },
    /* Where a thing in a lane is on screen, for pop-up words and sparks. */
    point: (lane, z) => stage.px([xOf(lane), 1, run.position.z + zOf(z)]),
    laneAt: (event) => Math.max(0, Math.min(2, Math.round(stage.ray(event).floor[0] / LANE) + 1)),
    draw(dt, s) {
      const { style, item, still } = s;
      const next = WORLDS[style.world] ? style.world : 'skyway', side = style.dimension !== '3d';
      if (next !== world || side !== flat) { world = next; flat = side; stage.load(road(world, flat)); }
      stage.size();
      const at = still ? 0 : -(s.distance % LOOP), wanted = JSON.stringify([item.shape, item.color, style.detail, style.texture, style.roughness, style.glow]);
      if (wanted !== look) { look = wanted; items.splice(0).forEach((m) => m.removeFromParent()); model?.dispose(); model = buildCollectible(THREE, { ...style, shape: item.shape || style.shape, color: item.color || style.color }); }
      run.position.z = at; if (!s.paused) beat += dt;
      s.pickups.forEach((p, i) => {
        items[i] ||= run.add(model.group.clone()).children.at(-1); const m = items[i]; m.visible = true;
        m.position.set(xOf(p.lane), 0.95 + (still ? 0 : Math.sin(beat * 4 + p.spin) * 0.08), zOf(p.z)); m.scale.set(style.width * 0.5, style.height * 0.5, (style.dimension === '2d' ? 0.12 : style.depth) * 0.5);
        m.rotation.y = (style.dimension === '2d' ? Math.PI / 2 : 0) + style.twist * Math.PI / 180 + (still || style.dimension === '2d' ? 0 : p.spin * 0.6);
      });
      items.slice(s.pickups.length).forEach((m) => { m.visible = false; });
      crates(s.crates, (m, c) => m.position.set(xOf(c.lane), 0.55, zOf(c.z))); pads(s.boostPads, (m, p) => m.position.set(xOf(p.lane), 0, zOf(p.z)));
      const hit = s.overlapFlash > 0 ? '#ffd166' : null, x = xOf(s.lane), lean = still ? 0 : (s.targetLane - s.lane) * LANE;
      boxes(s.showHitboxes ? s.pickups : [], (m, p) => { m.position.set(xOf(p.lane), 0.95, zOf(p.z)); m.material.color.set(hit || '#65e49b'); }); crateBoxes(s.showHitboxes ? s.crates : [], (m, c) => m.position.set(xOf(c.lane), 0.6, zOf(c.z)));
      mine.visible = s.showHitboxes; mine.position.set(x, 0.9, 0); mine.material.color.set(hit || '#7ad9ff');
      shield.visible = s.shield; shield.position.set(x, 0.95, 0);
      edges.forEach((m) => m.material.color.set(s.boost ? '#65e49b' : (WORLDS[world].edge)));
      const pace = s.boost ? 15.75 : 9;
      if (!s.paused) { trail.forEach((p) => { p[1] += pace * dt; }); if (s.trail && !still) { trail.unshift([x, 0]); trail.length = Math.min(trail.length, 26); } else trail = []; }
      wake.mesh.position.z = at; wake.set(trail);
      body.speed = s.paused || still ? 0 : s.boost ? 7 : 5.6; body.state = body.speed ? 'run' : 'idle'; body.yaw = Math.atan2(lean * 0.45, -1); body.vel = [0, 0, -body.speed];
      body.pos = [x, 0, at];
      stage.people([{ id: 'runner', color: '#ef7168', height: 1.7 + s.pop * 0.12, body }], dt);
      lens(style.dimension, at);
      stage.render(dt, { focus: [0, 0, at - 5] });
      for (const p of s.pickups) if (p.z > 0.3) { const q = stage.px([xOf(p.lane), 1.85, at + zOf(p.z)]); stage.label(`+${item.value}`, q.x, q.y, { color: '#ffe7a3' }); }
      if (s.showHitboxes) for (const p of s.pickups) if (p.z > 0.55) { const q = stage.px([xOf(p.lane), 0, at + zOf(p.z)]); stage.label('touch box', q.x, q.y + 12, { color: '#c8ffe0' }); }
      if (s.showHitboxes) for (const c of s.crates) if (c.z > 0.55) { const q = stage.px([xOf(c.lane), 1.5, at + zOf(c.z)]); stage.label('Crate', q.x, q.y, { color: '#ffd0cb' }); }
    },
  };
}
