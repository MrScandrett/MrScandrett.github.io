/* rosetta3d/camera.mjs: the five cameras most 3D games choose from (pure, no DOM or Three.js).
 *
 *   const cam = createCamera(world);
 *   cam.setMode('shoulder'); cam.turn(dx, dy); cam.zoom(1.1);
 *   const { eye, look, hide } = cam.view(feet, { height, tall }, dt);   // hide: too close to draw the body
 *
 * `yaw` is the way the camera looks (0 = +Z), `pitch` how far it looks down. Movement is relative to `yaw`,
 * so "forward" means "away from the camera" in every mode.
 */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const SKIN = 0.25;   // m kept between the camera and a wall

export const MODES = {
  follow: { label: 'Follow', pitch: 0.28, distance: 4.6, near: 1.5, far: 14, swing: true, about: 'Most adventure games. It swings round behind you as you turn.' },
  shoulder: { label: 'Shoulder', pitch: 0.12, distance: 2.1, near: 1.2, far: 4, side: 0.45, about: 'Close and to one side, so the character does not block what you aim at.' },
  first: { label: 'First person', pitch: 0, distance: 0, near: 0, far: 0, about: 'You see through the character’s eyes. Good for looking, hard for judging jumps.' },
  side: { label: 'Side', pitch: 0.22, yaw: -Math.PI / 2, distance: 10, near: 5, far: 18, locked: true, about: 'A platformer view. Gaps and heights are easy to read; depth is not.' },
  top: { label: 'Top down', pitch: 1.2, yaw: Math.PI, distance: 12, near: 6, far: 20, locked: true, about: 'Maps and mazes read clearly. Heights almost disappear.' },
};

export function createCamera(world) {
  const cam = { mode: 'follow', yaw: 0, pitch: 0, distance: 0, shown: 0, lookSpeed: 1, invert: false };
  const distances = Object.fromEntries(Object.entries(MODES).map(([k, m]) => [k, m.distance]));
  let snap = true;

  cam.setMode = (name) => {
    const next = MODES[name] ? name : 'follow', m = MODES[next];
    if (m.yaw !== undefined) cam.yaw = m.yaw;
    cam.mode = next; cam.pitch = m.pitch; cam.distance = distances[next]; snap = true;
  };
  cam.cycle = () => { const names = Object.keys(MODES); cam.setMode(names[(names.indexOf(cam.mode) + 1) % names.length]); };
  cam.cut = () => { snap = true; };   // jump to the new place instead of gliding (after a restart)
  cam.setDistance = (d) => { const m = MODES[cam.mode]; cam.distance = distances[cam.mode] = clamp(d, m.near, m.far); };
  cam.zoom = (factor) => cam.setDistance(cam.distance * factor);
  /* Radians: +x looks right, +y looks down. */
  cam.turn = (x, y) => {
    if (MODES[cam.mode].locked) return;
    const first = cam.mode === 'first';
    cam.yaw -= x * cam.lookSpeed;
    cam.pitch = clamp(cam.pitch + y * cam.lookSpeed * (cam.invert ? -1 : 1), first ? -1.4 : -0.35, first ? 1.4 : 1.35);
  };

  cam.view = (feet, { height, tall }, dt) => {
    const m = MODES[cam.mode], flat = Math.cos(cam.pitch);
    const dir = [Math.sin(cam.yaw) * flat, -Math.sin(cam.pitch), Math.cos(cam.yaw) * flat];
    const at = (p, d, k) => p.map((v, i) => v + d[i] * k);
    if (cam.mode === 'first') { snap = false; const eye = [feet[0], feet[1] + tall * 0.93, feet[2]]; return { eye, look: at(eye, dir, 1), hide: true }; }
    let target = [feet[0], feet[1] + tall * 0.8, feet[2]];
    const free = (from, d, length) => { const hit = world.raycast(from, d, length + SKIN, true); return hit ? Math.max(0, hit.t - SKIN) : length; };
    if (m.side) {
      const right = [-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)];
      target = at(target, right, free(target, right, m.side * height / 1.7));
    }
    const back = dir.map((v) => -v);
    // Come in front of whatever stands between the camera and the character. Locked views look over the scenery instead.
    const want = m.locked ? cam.distance : Math.max(0.15, free(target, back, cam.distance));
    cam.shown = snap || want < cam.shown ? want : cam.shown + (want - cam.shown) * (1 - Math.exp(-6 * dt));
    snap = false;
    return { eye: at(target, back, cam.shown), look: target, hide: cam.shown < height * 0.35 };
  };
  cam.setMode('follow');
  return cam;
}
