/* Lesson 3: run, jump and watch the follow camera. The player and the camera are the engine's own (rosetta3d/controller.mjs and
   camera.mjs), so every number here means what it means in Game Studio 3D. You watch from outside the room; the inset is the game. */
import { createCamera } from '../rosetta3d/camera.mjs';
import { airTime, createCharacter, takeoffSpeed } from '../rosetta3d/controller.mjs';
import { block, box, makeScene, openStage } from './game-studio-stage.mjs';

const STEP = 1 / 60, W = 7, D = 2.6;
const ROOM = makeScene('Movement room', [
  box('floor', [0, -0.5, 0], [40, 1, 24], '#7f9b78'),
  block('back', 0, -D - 0.15, W * 2 + 0.6, 0.3, 3.2, '#b9c3cc'),
  block('left', -W - 0.15, 0, 0.3, D * 2, 3.2, '#c9a06a'), block('right', W + 0.15, 0, 0.3, D * 2, 3.2, '#c9a06a'),
  block('ledge', 4.3, -0.9, 2.6, 3.2, 1.5, '#6fa3b8'),
  block('crate', 1.4, -1.6, 0.8, 0.8, 0.8, '#a8794a'),
], { spawn: { pos: [-2.4, 0, 0.4], yaw: 90 }, sky: { time: 15.5, turn: 60, fog: 120 } });

async function start(root) {
  const canvas = root.querySelector('canvas'), readout = root.querySelector('[data-ctrl-readout]');
  const stage = await openStage(canvas, ROOM, { fov: 30 });
  const { THREE, world, camera } = stage;
  const player = createCharacter(world), cfg = player.config, cam = createCamera(world), eye = new THREE.PerspectiveCamera(55, 16 / 9, 0.05, 200);
  const OUTSIDE = 1; camera.layers.enable(OUTSIDE);   // the camera model and its arm are drawn for the onlooker only
  const restart = () => { player.respawn(); cam.yaw = player.yaw; cam.cut(); path = []; jump = null; last = null; };
  let path = [], jump = null, last = null, lag = 0, wantsJump = false, shape = '';
  const held = new Set();

  const FORMATS = { speed: (v) => `${v.toFixed(1)} m/s`, jump: (v) => `${v.toFixed(1)} m`, gravity: (v) => `${v.toFixed(2)} m/s²`, air: (v) => `${Math.round(v * 100)}%`, camera: (v) => `${v.toFixed(1)} m` };
  const APPLY = { speed: (v) => { cfg.runSpeed = v; }, jump: (v) => { cfg.jumpHeight = v; }, gravity: (v) => { cfg.gravity = v; }, air: (v) => { cfg.airControl = v; }, camera: (v) => cam.setDistance(v) };
  for (const [name, format] of Object.entries(FORMATS)) {
    const input = root.querySelector(`[data-ctrl="${name}"]`), out = root.querySelector(`[data-ctrl-out="${name}"]`);
    const sync = () => { const v = Number(input.value); APPLY[name](v); out.textContent = format(v); };
    input.addEventListener('input', sync); sync();
  }
  root.querySelectorAll('[data-ctrl-world]').forEach((b) => b.addEventListener('click', () => {
    const input = root.querySelector('[data-ctrl="gravity"]'); input.setAttribute('value', b.dataset.ctrlWorld); input.value = b.dataset.ctrlWorld; input.dispatchEvent(new Event('input'));
  }));

  const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'away', ArrowUp: 'away', KeyS: 'near', ArrowDown: 'near' };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const mine = document.activeElement === canvas;
    if (e.code === 'Space' && (mine || e.target === document.body)) { if (!e.repeat) wantsJump = true; if (mine) e.preventDefault(); }
    if (KEYS[e.code]) { held.add(KEYS[e.code]); if (mine) e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => held.delete(KEYS[e.code]));
  window.addEventListener('blur', () => held.clear());
  root.querySelectorAll('[data-ctrl-hold]').forEach((b) => {
    b.addEventListener('pointerdown', () => held.add(b.dataset.ctrlHold));
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, () => held.delete(b.dataset.ctrlHold));
    // From the keyboard or a switch, one press is a short run.
    b.addEventListener('click', (e) => { if (e.detail) return; held.add(b.dataset.ctrlHold); setTimeout(() => held.delete(b.dataset.ctrlHold), 450); });
  });
  root.querySelector('[data-ctrl-jump]').addEventListener('click', () => { wantsJump = true; });
  root.querySelector('[data-ctrl-reset]').addEventListener('click', restart);
  canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));

  /* The camera, as something you can see: a body, a lens and the arm that joins it to the player. */
  const gizmo = new THREE.Group(), shell = new THREE.MeshStandardMaterial({ color: '#17212b', roughness: 0.5 });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.24, 20), shell); lens.rotation.x = Math.PI / 2; lens.position.z = 0.3;
  gizmo.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.42), shell), lens); stage.extras.add(gizmo);
  const arm = stage.rod('#58c4ff', 0.035), corners = [0, 1, 2, 3].map(() => stage.rod('#58c4ff', 0.012));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), stage.paint('#ffd166'), 90); dots.frustumCulled = false; dots.count = 0; stage.extras.add(dots);
  stage.extras.traverse((o) => o.layers.set(OUTSIDE));
  const place = new THREE.Matrix4(), corner = new THREE.Vector3();

  const prev = [...player.pos];
  function step() {
    prev.splice(0, 3, ...player.pos);
    const on = (name) => (held.has(name) ? 1 : 0);
    let x = on('right') - on('left'), z = on('near') - on('away'); const l = Math.hypot(x, z) || 1;
    const grounded = player.grounded, was = [...player.pos];
    world.gravity = cfg.gravity; world.step(STEP);
    player.step(STEP, { x: x / l, z: z / l, run: true, jump: wantsJump, crouch: false }); wantsJump = false;
    if (grounded && !player.grounded && player.vel[1] > 0) { jump = { from: was, top: 0, peak: was }; path = []; }
    if (jump) {
      if (player.pos[1] - jump.from[1] > jump.top) { jump.top = player.pos[1] - jump.from[1]; jump.peak = [...player.pos]; }
      path.push([...player.pos]); if (path.length > 900) path.shift();
      if (player.grounded) { last = { top: jump.top, peak: jump.peak, far: Math.hypot(player.pos[0] - jump.from[0], player.pos[2] - jump.from[2]) }; jump = null; }
    }
    // The camera swings round behind the way the player faces, as Follow does.
    const turn = Math.atan2(Math.sin(player.yaw - cam.yaw), Math.cos(player.yaw - cam.yaw)); cam.yaw += turn * (1 - Math.exp(-5 * STEP));
  }

  let words = '';
  function report(clipped) {
    const next = [['speed', `${Math.hypot(player.vel[0], player.vel[2]).toFixed(1)} m/s`], ['take-off', `${takeoffSpeed(cfg.gravity, cfg.jumpHeight).toFixed(2)} m/s`], ['time in the air', `${airTime(cfg.gravity, cfg.jumpHeight).toFixed(2)} s`], ['camera', `${cam.shown.toFixed(1)} m${clipped ? ' (wall)' : ''}`]];
    if (next.join() === words) return; words = next.join();
    readout.innerHTML = next.map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join('');
  }

  window.SimKit.loop((dt) => {
    lag += dt; while (lag >= STEP) { step(); lag -= STEP; }
    stage.size();
    const now = `${stage.width}x${stage.height}`;
    if (now !== shape) { shape = now; stage.fit([[-W - 0.3, 0, D], [W + 0.3, 0, D], [-W - 0.3, 3.3, -D], [W + 0.3, 3.3, -D]], [0, 0.3, 1], [0, 2, 0], 0.97); }
    const a = lag / STEP, seen = player.pos.map((v, i) => prev[i] + (v - prev[i]) * a);
    stage.people([{ id: 'player', color: '#2f7fd1', body: player, prev }], dt, a);

    const v = cam.view(seen, { height: cfg.height, tall: player.tall }, dt), clipped = cam.shown < cam.distance - 0.08, tint = clipped ? '#ffd166' : '#58c4ff';
    eye.position.set(...v.eye); eye.lookAt(...v.look); eye.updateMatrixWorld();
    gizmo.position.set(...v.eye); gizmo.lookAt(...v.look);
    arm.set(v.look, v.eye); arm.mesh.material.color.set(tint);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i) => { corner.set(x, y, 0.5).unproject(eye).sub(eye.position).normalize().multiplyScalar(1.1).add(eye.position); corners[i].set(v.eye, corner.toArray()); corners[i].mesh.material.color.set(tint); });
    const every = Math.max(1, Math.ceil(path.length / 90)); dots.count = 0;
    for (let i = 0; i < path.length && dots.count < 90; i += every) dots.setMatrixAt(dots.count++, place.makeTranslation(path[i][0], path[i][1] + 0.05, path[i][2]));
    dots.instanceMatrix.needsUpdate = true;

    stage.render(dt, { focus: [0, 0, 0] });
    // The inset: the same moment through the game camera.
    const { renderer, view, width, height } = stage, w = Math.round(Math.min(width * 0.36, 260)), h = Math.round(w * 9 / 16), left = width - w - 10;
    renderer.setScissorTest(true); renderer.setScissor(left, height - h - 10, w, h); renderer.setViewport(left, height - h - 10, w, h);
    renderer.shadowMap.autoUpdate = false; stage.folk.visible = !v.hide;
    renderer.render(view.scene, eye);
    stage.folk.visible = true; renderer.shadowMap.autoUpdate = true;
    renderer.setScissorTest(false); renderer.setViewport(0, 0, width, height);

    const g = stage.ctx; g.strokeStyle = tint; g.lineWidth = 3; g.strokeRect(left - 1.5, 8.5, w + 3, h + 3);
    stage.label('What the player sees', left + w / 2, h + 24);
    stage.label(clipped ? 'Camera pulled in by the wall' : 'Camera clear', 10, 20, { align: 'left', color: clipped ? '#ffd166' : '#a5e0ff' });
    const ledge = stage.px([4.3, 1.5, 0.7]); stage.label('1.5 m', ledge.x, ledge.y + 16);
    const crate = stage.px([1.4, 0.8, -1.2]); stage.label('0.8 m', crate.x, crate.y + 14);
    if (last) { const p = stage.px([last.peak[0], last.peak[1] + 0.35, last.peak[2]]); stage.label(`${last.top.toFixed(2)} m up · ${last.far.toFixed(1)} m along`, p.x, Math.max(44, p.y), { color: '#ffe7a3' }); }
    if (width > 480) stage.label('A D run · W S in and out · Space jumps', 10, height - 18, { align: 'left' });
    report(clipped);
  }, { el: canvas, maxDt: 0.1 });
}
document.querySelectorAll('[data-gs-lab="controller"]').forEach((root) => start(root).catch((error) => console.warn(error)));
