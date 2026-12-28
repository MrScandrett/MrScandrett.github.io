/* Draws the guard lab (game-studio-people-lab.js) in 3D. The lab decides everything; this file only shows it. The lab's squares are
   1 m, so its x and y become the engine's x and z. */
import { block, box, makeBody, makeScene, openStage } from './game-studio-stage.mjs';

const COLS = 20, ROWS = 12, TALL = 1.7, EYES = 1.5;
const COLORS = { PATROL: '#47b8e0', ALERT: '#ffd166', CHASE: '#ff6f69', INVESTIGATE: '#c59bff', RETURN: '#5ee69c' };
const SKY = { time: 14.5, turn: 40, fog: 140 };

const arena = (grid) => {
  const walls = [];
  grid.forEach((row, y) => row.forEach((on, x) => { if (on) walls.push(block(`wall-${x}-${y}`, x + 0.5, y + 0.5, 1, 1, TALL, (x + y) % 2 ? '#8b98a5' : '#95a2ae')); }));
  return makeScene('Guard arena', [
    box('ground', [COLS / 2, -0.55, ROWS / 2], [70, 1, 50], '#4d6b57'), box('floor', [COLS / 2, -0.25, ROWS / 2], [COLS, 0.5, ROWS], '#5f7f8c'),
    block('rim-n', COLS / 2, -0.15, COLS + 0.6, 0.3, 0.5, '#3f5663'), block('rim-s', COLS / 2, ROWS + 0.15, COLS + 0.6, 0.3, 0.5, '#3f5663'),
    block('rim-w', -0.15, ROWS / 2, 0.3, ROWS, 0.5, '#3f5663'), block('rim-e', COLS + 0.15, ROWS / 2, 0.3, ROWS, 0.5, '#3f5663'), ...walls,
  ], { spawn: { pos: [2.5, 0, 9.5], yaw: 0 }, sky: SKY });
};

export async function createPeopleView(canvas, state) {
  let built = JSON.stringify(state.grid), shape = '';
  const stage = await openStage(canvas, arena(state.grid), { fov: 26 }), { THREE, world } = stage, place = new THREE.Matrix4();
  const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
  const over = (geometry, color, opacity, y) => { const m = stage.add(flat(geometry), stage.paint(color, { opacity })); m.position.y = y; return m; };

  const squares = new THREE.InstancedMesh(flat(new THREE.PlaneGeometry(0.9, 0.9)), stage.paint('#7df0e4', { opacity: 0.2 }), COLS * ROWS); squares.position.y = 0.012; squares.frustumCulled = false; stage.extras.add(squares);
  const pad = over(new THREE.RingGeometry(0.36, 0.46, 32), '#5ee69c', 0.9, 0.02);
  const sight = over(new THREE.CircleGeometry(1, 72), '#69e6ff', 0.14, 0.03), edge = over(new THREE.RingGeometry(0.985, 1, 96), '#69e6ff', 0.85, 0.035);
  const aim = over(new THREE.RingGeometry(0.16, 0.24, 24), '#5ee69c', 0.95, 0.04), known = over(new THREE.RingGeometry(0.26, 0.36, 28), '#c59bff', 0.95, 0.04);
  const route = stage.ribbon('#a9e4ff', 0.05, 12, 0.02), path = stage.ribbon('#ffd166', 0.12, 120, 0.045), ray = stage.rod('#ff7e75', 0.03), mark = stage.add(new THREE.SphereGeometry(0.1, 16, 12), stage.paint('#ffd166'));
  const discs = Array.from({ length: 6 }, () => over(new THREE.CircleGeometry(0.3, 28), '#69e6ff', 0.95, 0.05));
  const cells = Array.from({ length: 6 }, () => { const m = stage.add(new THREE.OctahedronGeometry(0.26), new THREE.MeshStandardMaterial({ color: '#69e6ff', emissive: '#1f9fc4', roughness: 0.25 })); m.castShadow = true; return m; });

  const bodies = { player: makeBody(), guard: makeBody() };
  /* Speed and facing come from how far the lab moved someone since the last picture. */
  function follow(body, x, z, dt, yaw) {
    const dx = x - body.pos[0], dz = z - body.pos[2], now = dt > 0 ? Math.hypot(dx, dz) / dt : 0, speed = now > 9 ? 0 : now;
    body.speed += (speed - body.speed) * (1 - Math.exp(-18 * dt)); if (body.speed < 0.08) body.speed = 0;
    body.state = body.speed > 3.1 ? 'run' : body.speed > 0 ? 'walk' : 'idle';
    const want = yaw ?? (speed > 0.3 ? Math.atan2(dx, dz) : body.yaw), turn = Math.atan2(Math.sin(want - body.yaw), Math.cos(want - body.yaw));
    body.yaw += turn * (1 - Math.exp(-14 * dt)); body.pos = [x, 0, z];
    body.vel = [Math.sin(body.yaw) * body.speed, 0, Math.cos(body.yaw) * body.speed];
  }

  return {
    /* The square under the pointer. A wall's top or side counts as its own square. */
    pick(event) {
      const { from, dir, floor } = stage.ray(event), hit = world.raycast(from, dir, 120)?.id.match(/^wall-(\d+)-(\d+)$/);
      return hit ? { x: Number(hit[1]) + 0.5, y: Number(hit[2]) + 0.5 } : { x: floor[0], y: floor[2] };
    },
    draw(dt, still) {
      const { player, enemy } = state, grid = JSON.stringify(state.grid);
      if (grid !== built) { built = grid; stage.load(arena(state.grid)); }
      stage.size();
      const size = `${stage.width}x${stage.height}`;
      if (size !== shape) { shape = size; stage.fit([[-0.3, 0, -0.3], [COLS + 0.3, 0, -0.3], [-0.3, 0, ROWS + 0.3], [COLS + 0.3, 0, ROWS + 0.3], [0, TALL, 0], [COLS, TALL, 0]], [0, 1.25, 1], [COLS / 2, 0, ROWS / 2], 0.98); }

      follow(bodies.player, player.x, player.y, dt); follow(bodies.guard, enemy.x, enemy.y, dt, Math.atan2(Math.cos(enemy.angle), Math.sin(enemy.angle)));
      const color = COLORS[enemy.fsm] || COLORS.PATROL;
      stage.people([{ id: 'player', color: player.hitFlash > 0 ? '#ff9c94' : '#f4f6f8', body: bodies.player }, { id: 'guard', color, body: bodies.guard }], dt);

      squares.visible = state.showNavMesh; squares.count = 0;
      if (squares.visible) { state.grid.forEach((row, y) => row.forEach((on, x) => { if (!on) squares.setMatrixAt(squares.count++, place.makeTranslation(x + 0.5, 0, y + 0.5)); })); squares.instanceMatrix.needsUpdate = true; }
      pad.position.set(state.spawn.x, pad.position.y, state.spawn.y);
      for (const m of [sight, edge]) { m.position.x = enemy.x; m.position.z = enemy.y; m.scale.set(state.detectionRadius, 1, state.detectionRadius); m.material.color.set(color); }
      const stops = state.patrolPoints; route.set((stops.length > 2 ? [...stops, stops[0]] : stops).map((p) => [p.x, p.y]));
      discs.forEach((m, i) => { m.visible = i < stops.length; if (m.visible) { m.position.x = stops[i].x; m.position.z = stops[i].y; m.material.color.set(i === enemy.patrolIndex ? '#ffd166' : '#69e6ff'); } });
      cells.forEach((m, i) => { const c = state.cells[i]; m.visible = !!c && !c.taken; if (m.visible) { m.position.set(c.x, 0.7 + (still ? 0 : Math.sin(state.simTime * 3 + i) * 0.08), c.y); m.rotation.y = still ? 0.4 : state.simTime * 1.4; } });
      path.mesh.visible = state.showPath && enemy.path.length > 0; if (path.mesh.visible) path.set([[enemy.x, enemy.y], ...enemy.path.map((p) => [p.x, p.y])]);
      aim.visible = !!player.moveTarget; if (aim.visible) aim.position.set(player.moveTarget.x, aim.position.y, player.moveTarget.y);
      known.visible = enemy.fsm === 'INVESTIGATE' && !!enemy.lastKnownPos; if (known.visible) known.position.set(enemy.lastKnownPos.x, known.position.y, enemy.lastKnownPos.y);
      const looks = state.showLOS && state.useLOS && enemy.inArea && !!enemy.losHit; ray.mesh.visible = looks; mark.visible = looks && !enemy.losClear;
      if (looks) { const end = [enemy.losHit.hitX, enemy.losClear ? 1.2 : EYES, enemy.losHit.hitY]; ray.set([enemy.x, EYES, enemy.y], end); ray.mesh.material.color.set(enemy.losClear ? '#ff5a50' : '#dfeaf2'); mark.position.set(...end); }

      stage.render(dt, { focus: [COLS / 2, 0, ROWS / 2] });
      const tag = (text, x, y, z, look) => { const p = stage.px([x, y, z]); stage.label(text, p.x, p.y, look); };
      stops.forEach((p, i) => tag(String(i + 1), p.x, 0.05, p.y, { plate: 'rgba(0,0,0,0)', color: '#071925' }));
      tag('Start', state.spawn.x, 0, state.spawn.y + 0.75, { color: '#9df5c4' });
      tag('You', player.x, TALL + 0.45, player.y); tag(enemy.fsm === 'ALERT' ? 'Guard !' : 'Guard', enemy.x, TALL + 0.45, enemy.y, { color });
      if (known.visible) tag('Last seen here', enemy.lastKnownPos.x, 0, enemy.lastKnownPos.y + 0.6, { color: '#d9beff' });
    },
  };
}
