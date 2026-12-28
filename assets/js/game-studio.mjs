import { createStateEditor } from './rosetta3d/state-editor.mjs';
import { saveSnapshot, listSnapshots, readSnapshot, removeSnapshot } from './rosetta3d/snapshots.mjs';
import { collectWorld, restoreWorld, packProject, unpackProject } from './rosetta3d/project.mjs';
/* game-studio.mjs: Game Studio 3D. The page wiring for game-studio.html.
 * The rules live elsewhere: movement in rosetta3d/controller.mjs, the level in rosetta3d/testing-grounds.mjs,
 * what plays in rosetta3d/animation-graph.mjs, GLB loading and posing in rosetta3d/character.mjs. This file draws, listens and reports. */
import { arrivedByHandoff, takeFile } from './handoff.mjs';
import { ANIM_DEFAULTS, SLOTS, transitionSettings } from './rosetta3d/animation-graph.mjs';
import { MODES, createCamera } from './rosetta3d/camera.mjs';
import { DEFAULTS, airTime, createCharacter, createWorld, takeoffSpeed } from './rosetta3d/controller.mjs';
import { createGame } from './rosetta3d/game.mjs';
import { ICONS, clock, isOpen } from './rosetta3d/quest.mjs';
import { goalsOf, phrases, scripts, showNumber } from './rosetta3d/rules.mjs';
import { emptyScene, fromFile, toFile } from './rosetta3d/scene-edit.mjs';
import { LEVELS } from './rosetta3d/starter-levels.mjs';
import { createLevelView } from './rosetta3d/level-view.mjs';
import { clothe, createCrowdView, standing } from './rosetta3d/crowd-view.mjs';
import { createLightView } from './rosetta3d/light-view.mjs';
import { createSounds } from './rosetta3d/sounds.mjs';
import { MAX_LEVELS, deleteLevel, incomingLinks, listLevels, loadLevel, newLevelId, saveLevel, saveWorld } from './rosetta3d/level-store.mjs';
import { clipWords, loadCharacter } from './rosetta3d/character.mjs';
import { clearCharacter, loadSavedCharacter, saveCharacter } from './rosetta3d/character-store.mjs';

const $ = (id) => document.getElementById(id);
const canvas = $('gs-canvas');
const asked = new URLSearchParams(location.search);
const embedded = !window.studioPlayer && asked.has('embed') && Object.hasOwn(LEVELS, asked.get('level'));
const standalone = window.studioPlayer || (embedded ? { playing: false } : null);
if (embedded) document.documentElement.classList.add('gs-embedded');
const DUMMY = standalone?.dummy || new URL('../models/animation-studio/quaternius-human.glb', import.meta.url).href;
const SAVE_KEY = 'classroomos:game-studio:v1';
const MAX_BYTES = 60 * 1024 * 1024;
const STEP = 1 / 60;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* The site paints slider fills when the value attribute changes, so set both. */
const setSlider = (input, value) => { input.setAttribute('value', value); input.value = value; };

/* ── Settings ─────────────────────────────────────────────────────── */
const FIELDS = {
  walkSpeed: { unit: 'm/s', digits: 1 }, runSpeed: { unit: 'm/s', digits: 1 },
  jumpHeight: { unit: 'm', digits: 1 }, gravity: { unit: 'm/s²', digits: 2 },
  maxSlope: { unit: '°', digits: 0 }, step: { unit: 'm', digits: 2 }, airControl: { unit: '%', digits: 0, scale: 100 },
};
const saved = standalone ? {} : (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; } })();
const DEFAULT_LEVEL = 'testing-grounds';

let levelId = [asked.get('level'), saved.level, DEFAULT_LEVEL].find((id) => typeof id === 'string' && (Object.hasOwn(LEVELS, id) || loadLevel(id)));
let level = LEVELS[levelId]?.scene || loadLevel(levelId);
const world = createWorld(level);
const player = createCharacter(world);
const cfg = player.config;
/* Goals reached, per level. Older saves had one list, for the Testing Grounds. */
const doneIn = Array.isArray(saved.done) ? { [DEFAULT_LEVEL]: saved.done } : saved.done && typeof saved.done === 'object' ? { ...saved.done } : {};
const done = new Set();
/* The quickest complete run of each level, in seconds. */
const bestIn = saved.best && typeof saved.best === 'object' ? { ...saved.best } : {};
function recallDone() { done.clear(); const was = doneIn[levelId]; for (const z of goalsOf(level)) if (Array.isArray(was) && was.includes(z.id)) done.add(z.id); }
recallDone();
for (const key of Object.keys(FIELDS)) {
  const input = $(`gs-${key}`), v = Number(saved.settings?.[key]);
  if (Number.isFinite(v) && saved.settings?.[key] !== undefined) cfg[key] = clamp(v, Number(input.min), Number(input.max));
  input.addEventListener('input', () => { cfg[key] = Number(input.value); showSettings(); persist(); });
}
const anim = { ...ANIM_DEFAULTS, transitions: transitionSettings(saved.anim?.transitions) };
for (const [key, normal] of Object.entries(ANIM_DEFAULTS)) if (typeof saved.anim?.[key] === typeof normal) anim[key] = saved.anim[key];
anim.fade = clamp(anim.fade, 0, 0.6) || 0;
const plainSlots = (v) => Object.fromEntries(Object.keys(SLOTS).filter((k) => typeof v?.[k] === 'string').map((k) => [k, v[k]]));
let dummySlots = plainSlots(saved.dummySlots);
const amount = (key) => { const f = FIELDS[key]; return `${(cfg[key] * (f.scale || 1)).toFixed(f.digits)}${/^[°%]/.test(f.unit) ? '' : ' '}${f.unit}`; };
function persist() {
  doneIn[levelId] = [...done];
  if (standalone) return;
  const settings = Object.fromEntries(Object.keys(FIELDS).map((k) => [k, cfg[k]]));
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ settings, done: doneIn, best: bestIn, level: levelId, anim, dummySlots, camera: cam.mode, look: { speed: cam.lookSpeed, invert: cam.invert, fov } })); } catch { /* storage blocked: play on */ }
}
function showSettings() {
  for (const key of Object.keys(FIELDS)) {
    setSlider($(`gs-${key}`), cfg[key]);
    $(`gs-${key}-out`).textContent = amount(key);
    $(`gs-${key}`).setAttribute('aria-valuetext', amount(key));
  }
  $('gs-jump-math').textContent = `Takeoff speed ${takeoffSpeed(cfg.gravity, cfg.jumpHeight).toFixed(1)} m/s · ${airTime(cfg.gravity, cfg.jumpHeight).toFixed(2)} s in the air · a running jump covers about ${(cfg.runSpeed * airTime(cfg.gravity, cfg.jumpHeight)).toFixed(1)} m`;
  for (const b of document.querySelectorAll('[data-gravity]')) b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.gravity) - cfg.gravity) < 0.005));
}
for (const b of document.querySelectorAll('[data-gravity]')) b.addEventListener('click', () => { cfg.gravity = Number(b.dataset.gravity); showSettings(); persist(); });
$('gs-reset-settings').addEventListener('click', () => { for (const key of Object.keys(FIELDS)) cfg[key] = DEFAULTS[key]; showSettings(); persist(); });

/* ── Stations ─────────────────────────────────────────────────────── */
/* What the game says about a goal in this run: open or not, and how far a count has got. */
const runOf = (z) => game.objectives().find((o) => o.zone.id === z.id);
function showStations() {
  showSound();
  $('gs-stations').replaceChildren(...goalsOf(level).map((z) => {
    const li = document.createElement('li'), mark = document.createElement('span'), text = document.createElement('div'), name = document.createElement('b'), hint = document.createElement('small');
    const run = runOf(z), shut = run && !run.open && !done.has(z.id); li.className = done.has(z.id) ? 'gs-done' : shut ? 'gs-shut' : '';
    mark.className = 'gs-tick'; mark.textContent = done.has(z.id) ? '✓' : ''; mark.setAttribute('aria-hidden', 'true');
    name.textContent = (z.destination ? '➜ ' : '') + z.label; hint.textContent = done.has(z.id) ? 'Done' : shut ? 'Finish the one before it first.' : [run?.need !== undefined && `${showNumber(run.have)} of ${showNumber(run.need)}.`, z.hint].filter(Boolean).join(' ');
    if (z.bonus) name.append(Object.assign(document.createElement('i'), { className: 'gs-bonus', textContent: 'Bonus' }));
    text.append(name, hint); li.append(mark, text);
    return li;
  }));
  const all = goalsOf(level).length, count = all ? `${done.size} of ${all} done.${bestIn[levelId] > 0 ? ` Best time ${clock(bestIn[levelId])}.` : ''}` : 'This level has no goals yet. Press Build to add one.';
  if ($('gs-count').textContent !== count) $('gs-count').textContent = count;   // it is read aloud, so only when it changes
}
$('gs-reset-stations').addEventListener('click', () => { done.clear(); showStations(); persist(); refreshSigns(); });
/* The game reports a goal every time it is reached in a run; the ticks here last until they are cleared. */
function reached(z) {
    if (z.destination) unlockTravel(z);
    refreshSigns(); if (level.zones.some((o) => o.after)) showStations();
    if (done.has(z.id)) return;
    done.add(z.id); showStations(); persist(); refreshSigns();
    say(done.size === goalsOf(level).length ? (levelId === DEFAULT_LEVEL ? 'Every station tested. Now change one setting and see which station breaks.' : `Level complete! That is every goal in ${level.name}.`) : `✓ ${z.label}`);
}

let sayTimer;
function say(text, hold = 4500) {
  $('gs-toast').textContent = text; $('gs-toast').hidden = false;
  clearTimeout(sayTimer); sayTimer = setTimeout(() => { $('gs-toast').hidden = true; }, hold);
}

/* ── Input: keys, stick, drag ─────────────────────────────────────── */
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'camLeft', KeyE: 'camRight', Space: 'jump', KeyC: 'crouch' };
const held = new Set();
const stick = { x: 0, y: 0 };
let jumpPressed = false;
canvas.addEventListener('keydown', (e) => {
  if (building) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyN' && !e.repeat && !game.talk) { $('gs-travel').querySelector('button')?.click(); return; }
  if (e.code === 'KeyX' && !e.repeat && player.rover) { toggleDrive(); return; }
  if (e.code === 'KeyR') { restart(); return; }
  if (e.code === 'KeyB') { setBuilding(true); return; }
  if (e.code === 'KeyF' || e.code === 'Enter') { if (!e.repeat) useOrAct(); return; }
  if (/^Digit[1-9]$/.test(e.code)) { if (!e.repeat) useSlot(Number(e.code[5]) - 1); return; }
  if (e.code === 'KeyG') { if (!e.repeat) grab(); return; }
  if (e.code === 'KeyV' && !e.repeat) { cam.cycle(); showCamera(true); return; }
  const name = KEYS[e.code];
  if (!name) return;
  e.preventDefault();
  if (name === 'jump' && !e.repeat) jumpPressed = true;
  held.add(e.code);
});
canvas.addEventListener('keyup', (e) => held.delete(e.code));
const release = () => { held.clear(); stick.x = stick.y = 0; $('gs-stick-knob').style.transform = ''; };
canvas.addEventListener('blur', release);
window.addEventListener('blur', release);
const isHeld = (name) => [...held].some((code) => KEYS[code] === name);

const cam = createCamera(world);
cam.yaw = player.yaw;
const restart = () => { scriptEvents?.reset(); $('gs-travel').replaceChildren(); $('gs-travel').hidden = true; daytime = 0; crowd?.quiet(); lights?.cut(); world.reset(); player.respawn(); game.reset(); refreshSigns(); showStations(); snap = true; cam.yaw = MODES[cam.mode].yaw ?? player.yaw; };
let snap = true;
const drags = new Map();
canvas.addEventListener('pointerdown', (e) => {
  if (building) return;
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(e.pointerId);
  drags.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', (e) => {
  const from = drags.get(e.pointerId);
  if (!from) return;
  if (drags.size === 2) {   // pinch
    const other = [...drags].find(([id]) => id !== e.pointerId)[1];
    const was = Math.hypot(from.x - other.x, from.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
    if (was > 0 && now > 0) { cam.zoom(was / now); showCamera(); }
  } else {
    cam.turn((e.clientX - from.x) * 0.006, (e.clientY - from.y) * 0.005);
  }
  from.x = e.clientX; from.y = e.clientY;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (e) => drags.delete(e.pointerId));
canvas.addEventListener('wheel', (e) => { if (building || document.activeElement !== canvas) return; e.preventDefault(); cam.zoom(Math.exp(clamp(e.deltaY, -100, 100) * 0.0015)); showCamera(); }, { passive: false });

const pad = $('gs-stick');
let stickId = null;
const moveStick = (e) => {
  const r = pad.getBoundingClientRect(), reach = r.width / 2;
  let x = (e.clientX - r.left - reach) / reach, y = (e.clientY - r.top - reach) / reach;
  const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
  stick.x = x; stick.y = -y;
  $('gs-stick-knob').style.transform = `translate(${x * 32}px, ${y * 32}px)`;
};
pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stickId = e.pointerId; pad.setPointerCapture(stickId); moveStick(e); });
pad.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, (e) => { if (e.pointerId === stickId) { stickId = null; stick.x = stick.y = 0; $('gs-stick-knob').style.transform = ''; } });
$('gs-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); jumpPressed = true; });
$('gs-jump').addEventListener('click', (e) => { if (e.detail === 0) jumpPressed = true; });
$('gs-restart').addEventListener('click', () => { restart(); canvas.focus({ preventScroll: true }); });

/* Touch crouch is a switch: holding it as well as the stick and Jump would take three thumbs. */
let crouchOn = false;
const setCrouch = (on) => { crouchOn = on; $('gs-crouch').setAttribute('aria-pressed', String(on)); };
$('gs-crouch').addEventListener('click', () => setCrouch(!crouchOn));

/* Gamepads, in the browser's standard layout: left stick moves, right stick looks. Off while typing or in another tab. */
let padWas = [];
function readPad(dt) {
  const p = document.hasFocus() && [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.mapping === 'standard');
  if (!p) { padWas = []; return null; }
  const dead = (v) => (Math.abs(v) < 0.15 ? 0 : v), on = (i) => !!p.buttons[i]?.pressed, hit = (i) => on(i) && padWas[i] === false;
  cam.turn(dead(p.axes[2]) * 2.6 * dt, dead(p.axes[3]) * 1.8 * dt);
  if (game.talk) { if (hit(12)) moveAnswer(-1); if (hit(13)) moveAnswer(1); if (hit(0)) answer(Math.max(0, answers().indexOf(document.activeElement))); if (hit(1)) game.hangUp(); padWas = p.buttons.map((b) => b.pressed); return null; }
  if (hit(10) && player.rover) toggleDrive();
  if (hit(0)) jumpPressed = true;
  if (hit(2)) useOrAct();
  [12, 15, 13, 14].forEach((button, slot) => { if (hit(button)) useSlot(slot); });
  if (hit(4)) grab();
  if (hit(3)) { cam.cycle(); showCamera(true); }
  if (hit(9)) restart();
  padWas = p.buttons.map((b) => b.pressed);
  return { x: dead(p.axes[0]), y: -dead(p.axes[1]), crouch: on(1), run: on(7) || on(5) };
}
window.addEventListener('gamepadconnected', (e) => say(e.gamepad.mapping === 'standard' ? 'Gamepad ready: left stick moves, right stick looks, A or ✕ jumps, B or ○ crouches, X or □ is the action, left bumper picks up, right trigger runs.' : 'That gamepad uses a layout this page does not know.', 7000));

/* ── Camera settings ──────────────────────────────────────────────── */
let fov = 55;
const cameraButtons = Object.entries(MODES).map(([name, m]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = m.label;
  b.addEventListener('click', () => { cam.setMode(name); showCamera(); persist(); });
  $('gs-cameras').append(b);
  return [name, b];
});
function showCamera(announce = false) {
  const m = MODES[cam.mode];
  for (const [name, b] of cameraButtons) b.setAttribute('aria-pressed', String(name === cam.mode));
  $('gs-camera-about').textContent = m.about + (m.locked ? ' The angle is fixed.' : '');
  const d = $('gs-distance');
  d.disabled = m.near === m.far; d.min = m.near; d.max = m.far || 1; setSlider(d, cam.distance);
  $('gs-distance-out').textContent = d.disabled ? 'none' : `${cam.distance.toFixed(1)} m`;
  setSlider($('gs-fov'), fov); $('gs-fov-out').textContent = `${fov}°`;
  setSlider($('gs-look'), cam.lookSpeed); $('gs-look-out').textContent = `× ${cam.lookSpeed.toFixed(1)}`;
  $('gs-invert').checked = cam.invert;
  if (view) { view.camera.fov = fov; view.camera.updateProjectionMatrix(); }
  if (announce) { say(`${m.label} camera`, 1800); persist(); }
}
$('gs-distance').addEventListener('input', () => { cam.setDistance(Number($('gs-distance').value)); showCamera(); });
$('gs-fov').addEventListener('input', () => { fov = Number($('gs-fov').value); showCamera(); persist(); });
$('gs-look').addEventListener('input', () => { cam.lookSpeed = Number($('gs-look').value); showCamera(); persist(); });
$('gs-invert').addEventListener('change', () => { cam.invert = $('gs-invert').checked; persist(); });
if (typeof saved.camera === 'string') { cam.setMode(saved.camera); }
if (Number.isFinite(saved.look?.speed)) cam.lookSpeed = clamp(saved.look.speed, 0.3, 3);
if (Number.isFinite(saved.look?.fov)) fov = clamp(saved.look.fov, 35, 100);
cam.invert = saved.look?.invert === true;

function toggleDrive() {
  if (building || game.talk) return;
  if (player.carrying || player.crouched) return say('Stand up and put down what you are carrying first.');
  setCrouch(false);
  if (player.toggleDrive()) {
    const front = player.rover.axes[2];
    if (!MODES[cam.mode].locked) cam.yaw = Math.atan2(front[0],front[2]);
    say('Forward / back to drive · Left / right to steer · C brakes · X to walk');
  } else say('On foot. Walk or jump off the deck.');
}
$('gs-drive').onclick = () => { toggleDrive(); canvas.focus({preventScroll:true}); };
let drivingLastFrame = false;
function showDrive() {
  const button = $('gs-drive'), driving = player.driving;
  if (driving !== drivingLastFrame) {
    setCrouch(false);
    $('gs-crouch').textContent = driving ? 'Brake' : 'Crouch';
    drivingLastFrame = driving;
  }
  button.hidden = !player.rover || !!game.talk;
  if (button.hidden) return;
  const speed = Math.hypot(player.rover.v[0], player.rover.v[2]);
  const label = driving ? 'Exit (X) · ' + speed.toFixed(1) + ' m/s' : 'Drive rover (X)';
  if (button.textContent !== label) button.textContent = label;
}
function readInput(dt) {
  const gp = readPad(dt);
  let x = (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0), y = (isHeld('up') ? 1 : 0) - (isHeld('down') ? 1 : 0), run = isHeld('run');
  const push = Math.hypot(stick.x, stick.y);
  if (push > 0.12) { run = push > 0.92; const s = run ? 1 : 1 / 0.92; x = stick.x * s; y = stick.y * s; }
  if (gp && Math.hypot(gp.x, gp.y) > 0) { x = gp.x; y = gp.y; run = gp.run; }
  // Forward is wherever the camera looks.
  const sin = Math.sin(cam.yaw), cos = Math.cos(cam.yaw);
  if (game.talk) { x = y = 0; jumpPressed = false; }   // no walking off in the middle of a sentence
  const input = { x: sin * y - cos * x, z: cos * y + sin * x, run, jump: jumpPressed, crouch: isHeld('crouch') || crouchOn || !!gp?.crouch, side: x, throttle: y };
  jumpPressed = false;
  return input;
}

/* ── Three.js view ────────────────────────────────────────────────── */
let kit, view, crowd = null, levelView = null, lights = null, model = null, capsule, loop, daytime = 0;
const refreshSigns = () => levelView?.repaintSigns();

let under = false;
let capsuleTall = 0;
function sizeCapsule() {
  if (!capsule) return;
  capsule.geometry.dispose();
  const r = player.radius;
  capsule.geometry = new kit.THREE.CapsuleGeometry(r, Math.max(0.01, player.tall - 2 * r), 6, 16);
  capsuleTall = player.tall;
}
$('gs-show-capsule').addEventListener('change', sizeCapsule);

const seen = [0, 0, 0], last = [0, 0, 0];
let lag = 0, eyeTall = cfg.height;
function placeCamera(dt) {
  eyeTall = snap ? player.tall : eyeTall + (player.tall - eyeTall) * (1 - Math.exp(-14 * dt));
  if (snap) cam.cut();
  const v = cam.view(seen, { height: cfg.height, tall: eyeTall }, dt);
  view.camera.position.set(...v.eye); view.camera.lookAt(...v.look);
  under = v.eye[1] < world.water; levelView.animate(dt);   // with the camera under water everything turns blue and close
  if (model) model.root.visible = !v.hide;
  if (skeleton) skeleton.visible = !v.hide;
  capsule.visible = $('gs-show-capsule').checked && cam.mode !== 'first';
}
function frame(dt) {
  if (standalone && !standalone.playing) return;
  dt = Math.min(dt, 0.1);
  if (building) { buildFrame(dt); return; }
  const input = readInput(dt);
  const turn = (isHeld('camRight') ? 1 : 0) - (isHeld('camLeft') ? 1 : 0);
  if (turn) cam.turn(turn * 2 / cam.lookSpeed * dt, 0);
  if (player.driving && !drags.size && !turn && !MODES[cam.mode].locked) {
    const angle = player.yaw - cam.yaw;
    cam.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-6*dt));
  } else if (!player.driving && MODES[cam.mode].swing && !drags.size && !player.riding) cam.yaw -= input.side * 0.7 * dt;
  lag += dt * slow;
  while (lag >= STEP) {
    last.splice(0, 3, ...player.pos);
    const respawns = player.respawns;
    world.step(STEP);
    player.step(STEP, input); input.jump = false; lag -= STEP;
    if (player.respawns !== respawns) { snap = true; cam.yaw = MODES[cam.mode].yaw ?? player.yaw; setCrouch(false); }
    game.step(STEP);
  }
  if (input.jump) jumpPressed = true;   // no physics step ran this frame: keep the press
  if (snap) { last.splice(0, 3, ...player.pos); }
  // Draw between the last two physics steps, and smooth stair steps for the eye only.
  const a = lag / STEP;
  for (const i of [0, 2]) seen[i] = last[i] + (player.pos[i] - last[i]) * a;
  const y = last[1] + (player.pos[1] - last[1]) * a;
  seen[1] = snap || !player.grounded ? y : seen[1] + (y - seen[1]) * (1 - Math.exp(-22 * dt));
  if (model) { model.root.position.set(...seen); model.root.rotation.y = player.yaw; model.update(dt * slow, player, { ground: groundUnder }); showMix(); }
  showDrive(); showGame(); levelView.showParts(world.parts); levelView.moveMovers(world.movers, a); levelView.moveLoose(world.physics, a); showGrab();
  crowd.draw(game.people.list, dt * slow, { alpha: a, ground: groundFor, eye: view.camera.position.toArray() });
  if (capsuleTall !== player.tall) sizeCapsule();
  capsule.position.set(seen[0], seen[1] + player.tall / 2, seen[2]);
  placeCamera(dt);
  snap = false;
  daytime += dt * slow; lights.update(dt, { focus: seen, seconds: daytime, under });
  view.syncSize();
  view.renderer.render(view.scene, view.camera);
  hud();
}
/* Building: the character waits at the start and the level stands still. */
const WAITING = { state: 'idle', speed: 0, vel: [0, 0, 0], grounded: true, crouched: false, landings: 0, config: cfg };
function buildFrame(dt) {
  editor.tick(dt); levelView.animate(dt); levelView.drawJoints(world.physics);
  const at = world.scene.spawn;   // follows a drag before it is let go
  if (model) { model.root.visible = true; model.root.position.set(...at.pos); model.root.rotation.y = at.yaw * Math.PI / 180; model.update(dt, WAITING); showMix(); }
  capsule.visible = false; crowd.draw(standing(world.scene), dt);
  const { target } = editor.orbit;
  lights.update(dt, { focus: target.toArray(), editing: true });
  view.syncSize();
  view.renderer.render(view.scene, view.camera);
}
const STATES = { idle: 'Standing', walk: 'Walking', run: 'Running', jump: 'Jumping', fall: 'Falling', slide: 'Sliding: too steep', swim: 'Swimming' };
let hudText = '';
function hud() {
  const pose = player.driving ? 'Driving' : player.crouched && player.grounded ? 'Crouching' : player.riding && player.state === 'idle' ? 'Riding' : world.physics?.held ? `${STATES[player.state]}, carrying` : STATES[player.state];
  const text = `${player.blocked && player.grounded && player.speed < 0.3 ? 'Blocked' : pose}|${(player.driving ? Math.hypot(player.rover.v[0],player.rover.v[2]) : player.speed).toFixed(1)} m/s|${Math.max(0, player.pos[1]).toFixed(1)} m up`;
  if (text === hudText) return;
  hudText = text;
  text.split('|').forEach((part, i) => { $('gs-hud').children[i].textContent = part; });
}

/* ── Characters ───────────────────────────────────────────────────── */
let record = null, loading = 0;
const plainName = (file) => file.replace(/\.(glb|vrm)$/i, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

function setHeight(h, save = true) {
  cfg.height = clamp(h, 0.4, 3);
  model?.setHeight(cfg.height); sizeCapsule();
  setSlider($('gs-height'), cfg.height); $('gs-height-out').textContent = `${cfg.height.toFixed(2)} m`;
  $('gs-height').setAttribute('aria-valuetext', `${cfg.height.toFixed(2)} metres`);
  if (record) { record.height = cfg.height; if (save) remember(); }
}
let rememberTimer;
function remember() { if (standalone) return; clearTimeout(rememberTimer); rememberTimer = setTimeout(() => { if (record && !record.dummy) saveCharacter(record); }, 400); }
$('gs-height').addEventListener('input', () => setHeight(Number($('gs-height').value)));
$('gs-turn').addEventListener('click', () => { if (!record) return; record.turn = ((record.turn || 0) + 90) % 360; model.setTurn(record.turn); remember(); });

/* ── Animation ────────────────────────────────────────────────────── */
const COLOURS = { idle: '#5b7a99', walk: '#2f8f6b', run: '#d2742a', jump: '#8a5cc2', fall: '#b0486f', land: '#a08a2c', crouch: '#3b86b8', crouchWalk: '#2aa3a3', action: '#c23b3b' };
const SWITCHES = ['blend', 'match', 'fit', 'dip', 'plant'];
let skeleton = null, slow = 1;
const shortName = (name) => clipWords(name).replace(/^./, (c) => c.toUpperCase()) || name;
const swatch = (slot) => { const i = document.createElement('i'); i.className = 'gs-swatch'; i.style.background = COLOURS[slot]; return i; };

const machine = standalone ? null : createStateEditor(anim, persist);
function showAnimation() {
  machine?.refresh();
  for (const key of SWITCHES) $(`gs-anim-${key}`).checked = anim[key];
  setSlider($('gs-fade'), anim.fade); $('gs-fade-out').textContent = `${anim.fade.toFixed(2)} s`;
  setSlider($('gs-slow'), slow); $('gs-slow-out').textContent = slow === 1 ? 'normal' : `${Math.round(slow * 100)}%`;
}
for (const key of SWITCHES) $(`gs-anim-${key}`).addEventListener('change', () => { anim[key] = $(`gs-anim-${key}`).checked; persist(); });
$('gs-fade').addEventListener('input', () => { anim.fade = Number($('gs-fade').value); showAnimation(); persist(); });
$('gs-slow').addEventListener('input', () => { slow = Number($('gs-slow').value); showAnimation(); });
$('gs-reset-anim').addEventListener('click', () => { Object.assign(anim, ANIM_DEFAULTS, { transitions: transitionSettings() }); slow = 1; showAnimation(); persist(); if (model) chooseClips({}); });

function chooseClips(choices) {
  model.setSlots(choices);
  record.slots = { ...model.choices };
  if (record.dummy) { dummySlots = record.slots; persist(); } else remember();
  showClips(); describe();
}
/* One row per move: which clip plays, and a button to see it. */
function showClips() {
  $('gs-clips').replaceChildren(...Object.entries(SLOTS).map(([slot, label]) => {
    const row = document.createElement('div'), name = document.createElement('label'), select = document.createElement('select'), play = document.createElement('button');
    row.className = 'gs-clip';
    select.id = `gs-clip-${slot}`; name.htmlFor = select.id; name.append(swatch(slot), label);
    const picked = model.choices[slot], auto = picked === undefined && model.clips[slot];
    select.add(new Option(auto ? `Auto: ${model.source[slot] === 'made' ? 'made here' : shortName(auto)}` : 'Auto', 'auto'));
    for (const clip of new Set(model.library)) select.add(new Option(shortName(clip), `=${clip}`));
    select.add(new Option('None', '='));
    select.value = picked === undefined ? 'auto' : `=${picked}`;
    select.addEventListener('change', () => {
      const next = { ...model.choices };
      if (select.value === 'auto') delete next[slot]; else next[slot] = select.value.slice(1);
      chooseClips(next); $(`gs-clip-${slot}`).focus(); model.graph.show(slot);
    });
    play.type = 'button'; play.textContent = '▶'; play.setAttribute('aria-label', `Play the ${label.toLowerCase()} clip`); play.disabled = !model.clips[slot];
    play.addEventListener('click', () => model.graph.show(slot));
    row.append(name, select, play);
    return row;
  }));
  $('gs-act').hidden = !model.clips.action;
}
/* What is playing right now, as a bar split by weight. The heart of the lesson, so it updates live. */
let mixText = '';
function showMix() {
  machine?.update(model.graph);
  const w = Object.entries(model.graph.weights).filter(([, v]) => v > 0.005).map(([slot, v]) => [slot, Math.round(v * 100)]);
  if (model.graph.action.upper > 0.005) w.push(['action', Math.round(model.graph.action.upper * 100)]);
  const text = w.join('|');
  if (text === mixText) return;
  mixText = text;
  $('gs-mix-bar').replaceChildren(...w.filter(([slot]) => slot !== 'action').map(([slot, v]) => { const b = document.createElement('span'); b.style.background = COLOURS[slot]; b.style.flexGrow = v; return b; }));
  $('gs-mix-key').replaceChildren(...(w.length ? w.map(([slot, v]) => { const k = document.createElement('span'); k.append(swatch(slot), `${SLOTS[slot]} ${v}%`); return k; }) : ['No clips to play.']));
}
function showSkeleton() {
  if (skeleton) { skeleton.removeFromParent(); skeleton.dispose(); skeleton = null; }
  if (!model || !$('gs-skeleton').checked) return;
  skeleton = new kit.THREE.SkeletonHelper(model.root);
  Object.assign(skeleton.material, { depthTest: false, transparent: true }); skeleton.renderOrder = 5;
  view.scene.add(skeleton);
}
$('gs-skeleton').addEventListener('change', showSkeleton);
$('gs-act').addEventListener('click', () => useOrAct());
$('gs-prompt').addEventListener('click', () => { useOrAct(); canvas.focus({ preventScroll: true }); });
const useOrAct = () => { if (game.talk) return; if (game.use()) { if (!game.talk && model?.clips.action) model.graph.act(); } else act(); };
const act = () => { const threw = player.throwIt(); if (threw) showGrab(); if (model?.clips.action) model.graph.act(); else if (model && !threw) say('No action clip. Pick one under Animation → Choose clips.'); };

/* ── Rules at work: the counters, the "F: Open" button, and the list that lights up as rules fire ── */
let heartsWere = '', nextWas = '', bagWas = '', countersWere = '', promptWas = '', rulesWere = null;
function showGame() {
  const shown = (level.vars || []).filter((v) => v.show), text = shown.map((v) => `${v.name}|${showNumber(game.value(v.id))}`).join('\n');
  if (text !== countersWere) {
    countersWere = text; $('gs-counters').hidden = !text;
    $('gs-counters').replaceChildren(...shown.map((v) => { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = showNumber(game.value(v.id)); s.append(`${v.name} `, b); return s; }));
  }
  showQuest();
  const label = game.ready?.label || '';
  if (label !== promptWas) { promptWas = label; $('gs-prompt').hidden = !label; $('gs-prompt-text').textContent = label; }
  if (talkWas !== game.talk) showTalk();
  showMinds();
  if (rulesWere !== level.rules) {
    rulesWere = level.rules; $('gs-live').hidden = !rulesWere?.length;
    $('gs-live-rules').replaceChildren(...(rulesWere || []).map((r) => {
      const li = document.createElement('li'), p = phrases(level, r), line = (word, rest) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = `${word} `; d.append(b, rest); return d; };
      li.dataset.rule = r.id; li.append(line('When', p.when)); if (p.if) li.append(line('If', p.if)); li.append(line('Do', p.do)); if (p.else) li.append(line('Otherwise', p.else)); if (r.off) li.append(line('Off', 'this rule is switched off'));
      return li;
    }));
  }
}
/* ── Hearts, the goal to go for, and the bag ── */
const tag = (name, props, ...kids) => { const n = Object.assign(document.createElement(name), props); n.append(...kids); return n; };
function showQuest() {
  const full = level.health?.hearts || 0, hearts = `${game.hearts}/${full}`;
  if (hearts !== heartsWere) {
    heartsWere = hearts; const box = $('gs-hearts'); box.hidden = !full; box.setAttribute('aria-label', `${game.hearts} of ${full} hearts`);
    box.replaceChildren(...Array.from({ length: full }, (_, i) => tag('span', { textContent: i < game.hearts ? '♥' : '♡' })));
  }
  const all = game.objectives(), next = all.find((o) => !o.done && o.open && !o.zone.bonus), text = !next ? '' : `${next.zone.label}${next.need === undefined ? '' : ` · ${showNumber(next.have)} of ${showNumber(next.need)}`}`;
  if (text !== nextWas) { if (next?.need !== undefined) showStations(); nextWas = text; $('gs-next').hidden = !text; $('gs-next').replaceChildren(tag('b', { textContent: 'Goal ' }), text); }
  const slots = (level.items || []).filter((t) => game.bag.has(t.id)), bag = slots.map((t) => `${t.id}${t.icon}${t.name}${game.bag.get(t.id)}${usable(t.id)}`).join('|');
  if (bag === bagWas) return;
  bagWas = bag; const box = $('gs-bag'), at = [...box.querySelectorAll('button')].findIndex((b) => b === document.activeElement); box.hidden = !slots.length;
  box.replaceChildren(...slots.map((t, i) => {
    const n = game.bag.get(t.id), kids = [tag('span', { className: 'gs-icon', textContent: t.icon, ariaHidden: 'true' }), tag('span', { className: 'gs-item-name', textContent: t.name }), tag('b', { textContent: n > 1 ? `×${n}` : '' })];
    if (!usable(t.id)) return tag('li', {}, tag('span', { className: 'gs-slot-box', title: `${t.name} (${ICONS[t.icon]})` }, ...kids));
    const b = tag('button', { type: 'button', className: 'gs-slot-box', title: `Use: ${t.name}` }, ...kids, ...(i < 9 ? [tag('kbd', { textContent: i + 1, ariaHidden: 'true' })] : []));
    b.setAttribute('aria-label', `Use ${t.name}${n > 1 ? `, you have ${n}` : ''}`); b.addEventListener('click', () => { useSlot(i); canvas.focus({ preventScroll: true }); }); return tag('li', {}, b);
  }));
  if (at >= 0) canvas.focus({ preventScroll: true });
}
const usable = (id) => (level.rules || []).some((r) => !r.off && r.when.type === 'item' && r.when.item === id);
function useSlot(i) { const t = (level.items || []).filter((o) => game.bag.has(o.id))[i]; if (t && !game.talk) game.useItem(t.id); }
/* A soft red edge that fades: at most two a second, and never a flash of the whole screen. */
function wasHurt(left) {
  const e = $('gs-hurt'); e.classList.remove('gs-hit'); void e.offsetWidth; e.classList.add('gs-hit');
  $('gs-heard').textContent = left === 1 ? 'Hurt. One heart left.' : `Hurt. ${left} hearts left.`;
}
function finished({ seconds, lost, bonus, extra }) {
  const best = bestIn[levelId], quicker = !(best > 0) || seconds < best; if (quicker) { bestIn[levelId] = Math.round(seconds * 10) / 10; persist(); }
  showStations();
  say([`Level complete in ${clock(seconds)}!`, quicker && best > 0 && 'Your best time yet.', level.health && (lost ? `Hearts lost: ${lost}.` : 'Not one heart lost.'), extra > 0 && `Bonus goals: ${bonus} of ${extra}.`, levelId === DEFAULT_LEVEL && 'Now change one setting and see which station breaks.'].filter(Boolean).join(' '), 9000);
}
/* Messages on a touch screen sit under whatever is in the corner. */
new ResizeObserver(([e]) => $('gs-drop').style.setProperty('--gs-over', `${Math.round(e.contentRect.height)}px`)).observe($('gs-over'));

/* ── Talking: the answers are buttons, so keys, touch, gamepad and screen readers all work ── */
let talkWas = null, mindsWere = null, mindRows = [];
const answers = () => [...$('gs-talk-answers').querySelectorAll('button')];
const answer = (i) => { game.choose(i); if (!game.talk) canvas.focus({ preventScroll: true }); };
const moveAnswer = (by) => { const list = answers(), at = list.indexOf(document.activeElement); list[(at + by + list.length) % list.length]?.focus({ preventScroll: true }); };
function showTalk() {
  talkWas = game.talk; $('gs-talk').hidden = !talkWas; document.querySelector('.gs').classList.toggle('gs-talking', !!talkWas);
  if (!talkWas) { if ($('gs-talk').contains(document.activeElement) || document.activeElement === document.body) canvas.focus({ preventScroll: true }); return; }
  release(); $('gs-talk-name').textContent = talkWas.name; $('gs-talk-text').textContent = talkWas.text;
  $('gs-talk-answers').replaceChildren(...talkWas.choices.map((c, i) => { const b = document.createElement('button'), k = document.createElement('kbd'); b.type = 'button'; k.textContent = i + 1; k.setAttribute('aria-hidden', 'true'); b.append(k, ' ', c.text); b.addEventListener('click', () => answer(i)); return b; }));
  answers()[0]?.focus({ preventScroll: true });
}
$('gs-talk').addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key), go = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
  if (n >= 1 && n <= answers().length) { e.preventDefault(); if (!e.repeat) answer(n - 1); } else if (go) { e.preventDefault(); moveAnswer(go); } else if (e.key === 'Escape') { e.preventDefault(); game.hangUp(); showTalk(); } else if ((e.key === 'Enter' || e.key === ' ') && e.repeat) e.preventDefault();
});
/* What everyone is doing right now: one row a person, with the state they are in lit up. */
function showMinds() {
  if (mindsWere !== level.people) {
    mindsWere = level.people; $('gs-minds').hidden = !mindsWere?.length; mindRows = [];
    $('gs-minds-list').replaceChildren(...(mindsWere || []).map((p) => {
      const li = document.createElement('li'), name = document.createElement('b'), eye = document.createElement('small'), row = document.createElement('div'); name.textContent = `${p.name} `; row.className = 'gs-states';
      const chips = p.states.map((s) => { const c = document.createElement('span'); c.textContent = s.name; row.append(c); return c; });
      li.append(name, eye, row); mindRows.push({ id: p.id, p, chips, eye, was: '' }); return li;
    }));
  }
  for (const m of mindRows) {
    const p = game.people.find(m.id); if (!p) continue;
    const now = `${p.state.id}|${p.away ? 'not here' : game.people.talking === p.id ? 'talking to you' : p.seen ? 'sees you' : ''}`; if (now === m.was) continue; m.was = now;
    m.chips.forEach((c, i) => c.classList.toggle('gs-now', m.p.states[i].id === p.state.id)); m.eye.textContent = now.split('|')[1];
  }
}
// Stage 5 — record the selected branch before the engine applies its actions.
function createEventLog() {
  const panel = document.createElement('details'), summary = document.createElement('summary');
  const list = document.createElement('ol'), pause = document.createElement('button'), clear = document.createElement('button');
  const note = document.createElement('p');
  let paused = false;
  panel.className = 'gs-events';
  note.className = 'gs-help';
  note.textContent = 'Newest first. Values are shown before actions run. Pausing the log keeps the game running.';
  pause.type = clear.type = 'button';
  pause.textContent = 'Pause log'; clear.textContent = 'Clear';
  panel.append(summary, note, pause, clear, list);
  $('gs-h-live').after(panel);
  const label = () => { summary.textContent = 'Event log · ' + list.childElementCount + (paused ? ' · paused' : ''); };
  function reset() { list.replaceChildren(); label(); }
  clear.onclick = reset;
  pause.onclick = () => { paused = !paused; pause.textContent = paused ? 'Resume log' : 'Pause log'; label(); };
  reset();
  function record(id, pass) {
    if (paused) return;
    const rule = level.rules?.find(r => r.id === id);
    if (!rule) return;
    const p = phrases(level, rule), row = document.createElement('li');
    const title = document.createElement('strong'), info = document.createElement('div');
    row.dataset.branch = pass ? 'yes' : 'no';
    title.textContent = game.seconds.toFixed(1) + 's · ' + (rule.name || p.when);
    const path = pass ? (p.if ? 'Yes' : 'Do') : (p.else ? 'No' : 'Skipped');
    info.textContent = (p.if ? 'If ' + p.if + ' → ' : '') + path + ' · ' + (pass ? p.do : p.else || 'No action');
    row.append(title, info);
    if (level.vars?.length) {
      const values = document.createElement('small');
      values.textContent = level.vars.map(v => v.name + ' = ' + game.value(v.id)).join(' · ');
      row.append(values);
    }
    list.prepend(row);
    if (list.childElementCount > 30) list.lastChild.remove();
    label();
  }
  return { reset, record };
}
const scriptEvents = window.studioPlayer ? null : createEventLog();
function ruleFired(id, passed) {
  scriptEvents?.record(id, passed);
  const li = $('gs-live-rules').querySelector(`[data-rule="${CSS.escape(id)}"]`); if (!li) return;
  li.classList.remove('gs-fired', 'gs-refused'); void li.offsetWidth; li.classList.add(passed ? 'gs-fired' : 'gs-refused');
}
const sounds = createSounds();
function showSound() { const b = $('gs-sound'); b.hidden = !scripts(level).some(({ script: r }) => [...r.do, ...(r.else || [])].some((s) => s.type === 'sound')); b.textContent = sounds.muted ? 'Sound off' : 'Sound on'; }
$('gs-sound').addEventListener('click', () => { sounds.muted = !sounds.muted; showSound(); canvas.focus({ preventScroll: true }); });
const game = createGame(world, player, {
  sound: (name) => sounds.play(name),
  goal: reached, won: finished, hurt: wasHurt, fired: ruleFired,
  fainted: (to) => say({ checkpoint: 'You ran out of hearts. Back to the checkpoint.', start: 'You ran out of hearts. Back to the start.', restart: 'You ran out of hearts. The level starts again.' }[to]), say: (text) => say(text, Math.max(3500, text.length * 75)),
  sent: () => { snap = true; }, restart: () => restart(),
  says: (p, text) => { crowd?.speak(p.id, text); if (Math.hypot(...p.body.pos.map((v, i) => v - player.pos[i])) < 15) $('gs-heard').textContent = `${p.data.name}: ${text}`; },
});

/* Picking up, putting down and (with the action) throwing. */
const nameThing = (id) => (level.objects.find((o) => o.id === id)?.name || 'it').replace(/ \d+$/, '').toLowerCase();
function grab() {
  if (player.driving) return say('Exit the rover before picking things up.');
  const r = player.grab();
  if (!r.ok) say(r.why === 'heavy' ? 'That is too heavy to pick up, or tied to something. Try pushing it.' : 'Nothing here to pick up. Stand close to something loose and face it.', 2600);
  else if (r.held) say(`Carrying the ${nameThing(r.held)}. ${matchMedia('(pointer: coarse)').matches ? 'Drop puts it down, Throw throws it.' : 'G puts it down, F throws it.'}`, 2600);
  showGrab();
}
let handsWere = '';
function showGrab() {
  const can = !!world.physics, held = !!world.physics?.held, now = `${can}${held}${!!model?.clips.action}`;
  if (now === handsWere) return;
  handsWere = now; $('gs-grab').hidden = !can; $('gs-grab').textContent = held ? 'Drop' : 'Grab'; $('gs-grab').setAttribute('aria-pressed', String(held));
  $('gs-act').textContent = held ? 'Throw' : 'Action'; $('gs-act').hidden = !held && !model?.clips.action;
}
$('gs-grab').addEventListener('click', grab);

/* The floor under one foot. Walls and steep faces are not something to stand on. */
const groundUnder = (x, y, z, reachDown) => groundFor(x, y, z, reachDown, cfg.height * 0.4);
function groundFor(x, y, z, reachDown, up = 0.6) {
  const hit = world.raycast([x, y + up, z], [0, -1, 0], up + reachDown);
  return hit && hit.normal[1] > 0.6 ? { y: y + up - hit.t, normal: hit.normal } : null;
}

function describe() {
  const { clips, source, triangles, pace } = model, own = Object.keys(clips).filter((c) => source[c] !== 'made'), made = Object.keys(clips).filter((c) => source[c] === 'made');
  const list = (slots) => slots.map((s) => SLOTS[s].toLowerCase()).join(', ');
  $('gs-name').textContent = record.dummy ? 'Practice dummy' : plainName(record.filename);
  const notes = [`${triangles.toLocaleString()} triangles.`];
  if (own.length) notes.push(`Clips from the file: ${list(own)}.`);
  if (made.length) notes.push(`Made here from its skeleton: ${list(made)}.`);
  if (!clips.walk && !clips.run) notes.push(model.library.length ? 'No walk clip, so it hops along in one piece. Pick one under Animation.' : 'No walk clip found, so it hops along in one piece. Rig and animate it, then open it again.');
  if (triangles > 150000) notes.push('That is heavy for a game character; a slow computer may stutter.');
  $('gs-about').textContent = notes.join(' ');
  const natural = ['walk', 'run'].filter((k) => pace[k]).map((k) => `${k} ${(pace[k] * cfg.height).toFixed(1)} m/s`);
  $('gs-pace').textContent = natural.length ? `Speed the feet really travel in each clip: ${natural.join(', ')}. At other speeds the clip plays faster or slower to match.` : '';
  label();
}
function label() {
  canvas.setAttribute('aria-label', building ? `Building ${level.name}. Click a thing to select it; arrow keys move it, W E R switch between move, turn and size, and P plays the level.` : `3D level with ${$('gs-name').textContent}. Click, then use W A S D to move, Shift to run, Space to jump, C to crouch, G to pick things up and F to use things, throw or do an action.`);
}

/* Loads first, swaps second: a bad file leaves the current character playing. */
async function useCharacter(next, { fresh = true, beforeSwap } = {}) {
  if (!kit) return false;
  const turn = ++loading;
  $('gs-status').textContent = 'Loading the character…'; $('gs-status').hidden = false;
  try {
    const loaded = await loadCharacter(kit, next.bytes, { slots: plainSlots(next.slots), settings: anim });
    if (turn !== loading) { loaded.dispose(); return false; }
    if (beforeSwap && !beforeSwap()) { loaded.dispose(); return false; }
    model?.dispose(); model = loaded; record = next;
    view.scene.add(model.root); if (embedded) clothe(kit.THREE, model, { id: 'ferry', color: '#b5562f' });
    model.setTurn(next.turn || 0);
    const natural = model.naturalHeight;
    // Odd file units get a sensible size: people stand 1.7 m tall, and long, low animals are 1.7 m long.
    setHeight(next.height || (natural >= 0.4 && natural <= 3 ? natural : DEFAULTS.height / model.stretch), false);
    describe(); showClips(); showSkeleton();
    if (fresh) { done.clear(); showStations(); refreshSigns(); persist(); restart(); }
    if (standalone) return true;
    if (next.dummy) { if (fresh) clearCharacter(); } else saveCharacter(record);
    return true;
  } catch (error) {
    if (turn === loading) say(`Could not open that character. ${error.message}`, 9000);
    return false;
  } finally { if (turn === loading) $('gs-status').hidden = true; }
}
async function useDummy(options) {
  try {
    const res = await fetch(DUMMY);
    if (!res.ok) throw new Error(`The practice dummy did not load (${res.status}).`);
    return await useCharacter({ bytes: new Uint8Array(await res.arrayBuffer()), filename: 'practice-dummy.glb', dummy: true, height: 1.7, slots: dummySlots }, options);
  } catch (error) { say(error.message); return false; }
}
async function openFile(file) {
  if (!file) return;
  if (/\.(json|game3d)$/i.test(file.name)) { openLevelFile(file); return; }
  if (!/\.(glb|vrm)$/i.test(file.name)) { say('Game Studio opens .glb files. In Blender choose File → Export → glTF 2.0 and the glTF Binary (.glb) format.', 9000); return; }
  if (file.size > MAX_BYTES) { say(`That file is ${(file.size / 1048576).toFixed(0)} MB; the limit is 60 MB. Smaller textures usually fix it.`, 9000); return; }
  if (await useCharacter({ bytes: new Uint8Array(await file.arrayBuffer()), filename: file.name })) { say(`${plainName(file.name)} is ready to play.`); canvas.focus({ preventScroll: true }); }
}
$('gs-open').addEventListener('click', () => $('gs-file').click());
$('gs-file').addEventListener('change', () => { openFile($('gs-file').files[0]); $('gs-file').value = ''; });
$('gs-dummy').addEventListener('click', () => useDummy());
const drop = $('gs-drop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('gs-dragging'); });
drop.addEventListener('dragleave', () => drop.classList.remove('gs-dragging'));
drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('gs-dragging'); if (!standalone) openFile(e.dataTransfer.files[0]); });

/* ── Levels ───────────────────────────────────────────────────────── */
let building = false, editor = null, opening = false;
const isMine = () => !Object.hasOwn(LEVELS, levelId);

let publishedLevels = new Map();
function resolveLevel(id) {
  if (embedded) return Object.hasOwn(LEVELS, id) ? LEVELS[id].scene : null;
  if (standalone) return publishedLevels.get(id);
  if (id === levelId) return level;
  return Object.hasOwn(LEVELS, id) ? LEVELS[id].scene : loadLevel(id);
}
function unlockTravel(goal) {
  const target = resolveLevel(goal.destination);
  if (!target) { say('Missing destination. In Build, open Link levels to repair this exit.'); return; }
  const row = $('gs-travel');
  if ([...row.children].some(b => b.dataset.target === goal.destination)) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.target = goal.destination;
  button.textContent = '➜ ' + target.name + (row.children.length ? '' : ' (N)');
  button.addEventListener('click', () => {
    if (building || game.talk || !game.finished.has(goal.id)) return;
    const next = resolveLevel(goal.destination);
    if (!next) return say('That level is no longer available.');
    release(); drags.clear(); jumpPressed = false; lag = 0;
    openLevel(goal.destination, next);
    canvas.focus({ preventScroll: true });
    say('Entering ' + next.name, 2400);
  });
  row.append(button); row.hidden = false;
}
const destinations = () => [...$('gs-level-build').options].filter(o => o.value !== levelId);
function previewWorld() {
  if (!$('gs-publish').open) return;
  const id = $('gs-start-level').value || levelId;
  const summary = $('gs-world-preview');
  try {
    const root = resolveLevel(id);
    if (!root) throw new Error('Choose an available level.');
    const scenes = collectWorld(id, root, resolveLevel);
    summary.textContent = 'Included · ' + scenes.map(scene => scene.name).join(' · ');
  } catch (error) { summary.textContent = error.message; }
}
$('gs-publish').addEventListener('toggle', previewWorld);
$('gs-start-level').addEventListener('change', previewWorld);
function showRoutes() {
  if (!$('gs-world').open) return;
  const names = new Map(destinations().map(o => [o.value, o.text]));
  const goals = goalsOf(level);
  $('gs-routes').replaceChildren(...goals.map(goal => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = goal.label + ' → ' + (goal.destination ? names.get(goal.destination) || 'Missing level' : 'Stay here');
    b.onclick = () => { editor.select([goal.id], { single: true }); $('gs-destination')?.focus(); };
    return b;
  }));
  if (!goals.length) $('gs-routes').textContent = 'No goals yet.';
}
$('gs-world').addEventListener('toggle', showRoutes);
$('gs-add-exit').onclick = () => { $('gs-add-goal').click(); $('gs-destination')?.focus(); };
$('gs-world-new').onclick = () => $('gs-new-level').click();
$('gs-world-levels').onclick = () => $('gs-level-build').focus();

function showLevels() {
  const mine = standalone ? [] : listLevels();
  for (const select of [$('gs-level'), $('gs-level-build')]) {
    const own = document.createElement('optgroup'), given = document.createElement('optgroup');
    given.label = 'Ready to play'; own.label = 'My levels';
    for (const [id, l] of Object.entries(LEVELS)) given.append(new Option(l.label, id));
    for (const l of mine) own.append(new Option(l.name, l.id));
    select.replaceChildren(given, ...(mine.length ? [own] : [])); select.value = levelId;
  }
  const startLevel = $('gs-start-level');
  startLevel.replaceChildren(new Option('Current · ' + level.name, ''));
  for (const item of $('gs-level-build').options) {
    if (item.value !== levelId) startLevel.add(new Option(item.text, item.value));
  }
  showRoutes(); previewWorld();
  $('gs-level-name').value = level.name; $('gs-level-name').disabled = !isMine();
  $('gs-delete-level').disabled = !isMine();
  $('gs-level-note').textContent = isMine() ? 'Saved in this browser as you work. Save a file to keep it safe or share it.' : 'This one is built in. Change anything and you get your own copy.';
}
/* Shows a level and starts it from the beginning. */
function openLevel(id, scene) {
  cancelDeletion(); flushSave();
  persist(); levelId = id; level = scene; recallDone();
  world.load(level); levelView?.sync(level); lights?.sync(level); refreshSigns(); restart(); setCrouch(false);
  showLevels(); showStations(); persist();
  if (editor) { editor.open(level); if (building) { editor.leave(); editor.open(level); editor.enter(); } }
}
function pickLevel(id) {
  const scene = LEVELS[id]?.scene || loadLevel(id);
  if (scene) openLevel(id, scene); else { say('That level could not be opened.'); showLevels(); }
}
for (const id of ['gs-level', 'gs-level-build']) $(id).addEventListener('change', () => pickLevel($(id).value));

let saveTimer = 0;
function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer); saveTimer = 0;
  if (!saveLevel(levelId, level)) say('This browser could not save the level. Press Save project so you do not lose it.', 9000);
  previewWorld();
}
window.addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });

/* Every change in the editor lands here. The first change to a built-in level turns it into the student's own copy. */
function levelChanged(scene) {
  if (!isMine()) {
    if (listLevels().length >= MAX_LEVELS) { say(`You have ${MAX_LEVELS} levels. Delete one, or this change will not be saved.`, 9000); level = scene; return; }
    levelId = newLevelId();
    say(`This is now your own copy of ${scene.name}.`);
    level = editor.rename(`My ${scene.name}`);
    saveLevel(levelId, level); showLevels();
  } else level = scene;
  showRoutes();
  delete bestIn[levelId];   // a changed level is a new race
  for (const id of done) if (!goalsOf(level).some((z) => z.id === id)) done.delete(id);
  clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 400);
}
async function setBuilding(on) {
  if (standalone || !view || opening || on === building) return;
  if (on) sounds.play('quiet');
  if (on && !editor) {
    opening = true;
    $('gs-status').textContent = 'Opening the editor…'; $('gs-status').hidden = false;
    try {
      const { createEditor } = await import('./rosetta3d/editor.mjs');
      editor = await createEditor({ kit, view, canvas, levelView, lights, world, say, destinations, onChange: levelChanged, onPlay: () => setBuilding(false) });
      editor.open(level);
    } catch (error) { console.error(error); say('The editor did not load. Check the connection and try again.'); return; } finally { opening = false; $('gs-status').hidden = true; }
  }
  building = on; release(); drags.clear();
  document.querySelector('.gs').classList.toggle('gs-building', on);
  $('gs-build').setAttribute('aria-pressed', String(on)); $('gs-play').setAttribute('aria-pressed', String(!on));
  if (skeleton) skeleton.visible = !on;
  if (on) editor.enter(); else {
    editor.leave(); flushSave();
    world.load(level); levelView.sync(level); lights?.sync(level); refreshSigns(); showStations(); setCrouch(false); restart(); showCamera(); persist();
    lag = 0;
  }
  label();
  canvas.focus({ preventScroll: true });
}
$('gs-build').addEventListener('click', () => setBuilding(true));
$('gs-play').addEventListener('click', () => setBuilding(false));

$('gs-level-name').addEventListener('change', () => { const name = $('gs-level-name').value.trim(); if (name) { level = editor.rename(name); if (!saveLevel(levelId, level)) say('The new name could not be saved.'); } showLevels(); });
$('gs-new-level').addEventListener('click', () => {
  const id = newLevelId(), scene = emptyScene(`My level ${listLevels().length + 1}`);
  if (!saveLevel(id, scene)) { say(`A new level could not be saved. This browser keeps up to ${MAX_LEVELS}; delete one and try again.`, 9000); return; }
  openLevel(id, scene); say('A new, empty level. Add some pieces.');
});
function downloadLevel(blob, extension, title = level.name) {
  const a = document.createElement('a'), name = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'level';
  a.href = URL.createObjectURL(blob); a.download = name + extension;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('gs-save-level').addEventListener('click', () => downloadLevel(new Blob([toFile(level)], { type: 'application/json' }), '.scene.json'));
function currentProject(scenes = collectWorld(levelId, level, resolveLevel), camera = cam.mode) {
  if (!record) throw new Error('Open a character first.');
  const movement = Object.fromEntries(Object.keys(FIELDS).map(k => [k, cfg[k]]));
  return packProject(scenes[0], record, { movement, anim, camera, distance: camera === cam.mode ? cam.distance : MODES[camera].distance, fov }, scenes.slice(1));
}
for (const [key, mode] of Object.entries(MODES)) $('gs-start-camera').add(new Option(mode.label, key));
$('gs-export').addEventListener('click', async () => {
  const button = $('gs-export'), status = $('gs-export-info');
  button.disabled = true;
  status.textContent = 'Packing the game and 3D player…';
  try {
    const id = $('gs-start-level').value;
    const scene = id ? LEVELS[id]?.scene || loadLevel(id) : level;
    if (!scene) throw new Error('Choose an available level.');
    const value = key => $('gs-' + key).value.trim();
    const details = { title: value('title') || scene.name, author: value('author'), story: value('story'),
      difficulty: value('difficulty'), win: value('win'), camera: value('start-camera') || cam.mode };
    const scenes = collectWorld(id || levelId, scene, resolveLevel);
    const { exportScene, playable } = await import('./rosetta3d/publish.mjs');
    const copies = scenes.map(item => exportScene(item, details));
    details.levelCount = copies.length;
    const file = await playable(currentProject(copies, details.camera), details, copies[0]);
    downloadLevel(file, '.html', details.title);
    status.textContent = copies.length + (copies.length === 1 ? ' level' : ' levels') + ' ready · ' + (file.size / 1048576).toFixed(1) + ' MB. Open the downloaded HTML to play.';
  } catch (error) { status.textContent = 'Export failed. ' + error.message; }
  finally { button.disabled = false; }
});

for (const target of ['godot','unity']) {
  const button = $('gs-' + target);
  button.addEventListener('click', async () => {
    const info = $('gs-export-info');
    button.disabled = true;
    info.textContent = 'Preparing engine files…';
    try {
      const id = $('gs-start-level').value || levelId;
      const start = resolveLevel(id);
      if (!start) throw new Error('Choose an available start level.');
      const scenes = collectWorld(id, start, resolveLevel);
      const source = currentProject(scenes);
      const movement = { ...cfg };
      const title = $('gs-title').value.trim() || start.name;
      const { engineArchive } = await import('./rosetta3d/engine-export.mjs');
      const archive = engineArchive(target, scenes, movement, new Uint8Array(await source.arrayBuffer()));
      downloadLevel(archive, '-' + target + '.zip', title);
      info.textContent = target === 'godot' ? 'Extract the ZIP, import project.godot and press F5.' :
        'Extract the ZIP. Copy Assets/GameStudio to a new Unity 6 project. Follow README.txt to build your scenes.';
    } catch (error) { info.textContent = 'Export failed. ' + error.message; }
    finally { button.disabled = false; }
  });
}

$('gs-save-project').addEventListener('click', () => {
  try { downloadLevel(currentProject(), '.game3d'); }
  catch (error) { say(error.message, 9000); }
});

const versions = $('gs-versions'), info = $('gs-version-info');
let snapshots = [], busy = false;
function describeVersion() {
  const key = snapshots[versions.selectedIndex];
  info.textContent = key ? key[2] + ' · ' + new Date(key[0]).toLocaleString() + ' · ' +
    (key[3] / 1048576).toFixed(2) + ' MB' : 'No snapshots yet.';
}
async function historyAction(action) {
  if (busy) return;
  busy = true;
  const key = snapshots[versions.selectedIndex];
  const controls = [versions, $('gs-restore'), $('gs-backup'), $('gs-remove')];
  for (const control of controls) control.disabled = true;
  $('gs-snapshot').disabled = true;
  try {
    if (action === 'save') {
      await saveSnapshot(level.name, currentProject());
      say('Snapshot saved in this browser.');
    } else if (action === 'remove' && key) {
      if (!confirm('Delete the snapshot of ' + key[2] + ' from ' + new Date(key[0]).toLocaleString() + '?')) return;
      await removeSnapshot(key);
    } else if (key && (action === 'restore' || action === 'backup')) {
      const blob = await readSnapshot(key);
      if (blob) {
        if (action === 'restore') await openProject(blob);
        else downloadLevel(blob, '.game3d', key[2] + '-' + key[0]);
        return;
      }
      say('That snapshot was removed.');
    }
    snapshots = await listSnapshots();
    versions.replaceChildren(...snapshots.map(([time, , name]) => new Option(name + ' · ' + new Date(time).toLocaleString())));
    describeVersion();
  } catch (error) {
    info.textContent = error?.name === 'QuotaExceededError' ? 'Storage full. Download a project file instead.' :
      'Snapshot unavailable. ' + (error?.message || 'Try Save project instead.');
  } finally {
    busy = false;
    $('gs-snapshot').disabled = false;
    for (const control of controls) control.disabled = !snapshots.length;
  }
}
versions.addEventListener('change', describeVersion);
$('gs-history').addEventListener('toggle', e => { if (e.target.open) historyAction('list'); });
$('gs-snapshot').addEventListener('click', () => historyAction('save'));
for (const action of ['restore', 'backup', 'remove'])
  $('gs-' + action).addEventListener('click', () => historyAction(action));

async function openProject(file) {
  const { levels, character, settings } = await unpackProject(file);
  const copies = restoreWorld(levels, standalone ? i => 'play-' + i : newLevelId);
  const [id, scene] = copies.entries().next().value;
  const ready = await useCharacter(character, { fresh: false, beforeSwap() {
    if (standalone) return true;
    flushSave();
    if (saveWorld(copies)) return true;
    say('No room for a project copy. Back up your levels and free space first.', 9000);
    return false;
  } });
  if (!ready) return;
  if (standalone) publishedLevels = copies;
  for (const key of Object.keys(FIELDS)) {
    const input = $('gs-' + key), value = settings.movement?.[key];
    if (Number.isFinite(value)) cfg[key] = clamp(value, Number(input.min), Number(input.max));
  }
  for (const key of SWITCHES) if (typeof settings.anim?.[key] === 'boolean') anim[key] = settings.anim[key];
  anim.transitions = transitionSettings(settings.anim?.transitions);
  if (Number.isFinite(settings.anim?.fade)) anim.fade = clamp(settings.anim.fade, 0, 0.6);
  if (typeof settings.camera === 'string' && Object.hasOwn(MODES, settings.camera)) cam.setMode(settings.camera);
  if (Number.isFinite(settings.distance)) cam.setDistance(settings.distance);
  if (Number.isFinite(settings.fov)) fov = clamp(settings.fov, Number($('gs-fov').min), Number($('gs-fov').max));
  showCamera(); showAnimation(); showSettings();
  openLevel(id, scene);
  if (standalone) return true;
  say(copies.size === 1 ? 'Project opened as a copy.' : copies.size + ' linked levels opened as new copies.');
}
$('gs-open-level').addEventListener('click', () => $('gs-level-file').click());
$('gs-level-file').addEventListener('change', () => { openLevelFile($('gs-level-file').files[0]); $('gs-level-file').value = ''; });
async function openLevelFile(file) {
  if (!file) return;
  if (/\.game3d$/i.test(file.name)) {
    try { await openProject(file); } catch (error) { say('Could not open project. ' + error.message, 9000); }
    return;
  }
  if (file.size > 2 * 1024 * 1024) { say('That file is too big to be a level.'); return; }
  try {
    const scene = fromFile(await file.text()), id = newLevelId();
    // A loose scene must never resolve somebody else's keys into local projects.
    const linked = scene.zones.some(z => z.destination);
    if (linked) scene.zones = scene.zones.map(({ destination, ...zone }) => zone);
    if (!saveLevel(id, scene)) { say(`It could not be saved. This browser keeps up to ${MAX_LEVELS} levels; delete one and try again.`, 9000); return; }
    openLevel(id, scene); say(linked ? 'Level opened. Reconnect exits under Link levels, or open a .game3d world.' : `${scene.name} is open.`);
  } catch (error) { say(`Could not open that level. ${error.message}`, 9000); }
}
/* Two presses to delete: the second must come within 4 seconds. */
let sure = 0;
function cancelDeletion() {
  clearTimeout(sure); sure = 0; $('gs-delete-level').textContent = 'Delete level';
}
$('gs-delete-level').addEventListener('click', () => {
  const b = $('gs-delete-level');
  if (!sure) {
    const incoming = incomingLinks(levelId);
    if (incoming.length) say('Deleting this level breaks exits from ' + incoming.join(', ') + '. Change those links first to keep them working.', 8000);
    b.textContent = incoming.length ? 'Break links and delete?' : 'Really delete?';
    sure = setTimeout(cancelDeletion, 4000);
    return;
  }
  cancelDeletion();
  if (!deleteLevel(levelId)) return say('Could not delete this level.');
  clearTimeout(saveTimer); saveTimer = 0;
  const name = level.name; delete doneIn[levelId]; delete bestIn[levelId];
  const gone = levelId; pickLevel(DEFAULT_LEVEL); delete doneIn[gone]; persist(); say(`${name} is deleted.`);
});

/* ── Start ────────────────────────────────────────────────────────── */
async function start() {
  showSettings(); showLevels(); showStations(); showCamera(); showAnimation();
  try {
    const [bundle, { createScene }] = await Promise.all([import('../vendor/three-bundle.min.js'), import('./sim-kit-three.mjs')]);
    const { THREE } = bundle;
    view = createScene(canvas, { THREE, fov, near: 0.05, far: 200 });
    kit = bundle;
  } catch (error) {
    console.error(error);
    $('gs-status').hidden = true; $('gs-nogl').hidden = false;
    for (const id of ['gs-open', 'gs-dummy', 'gs-turn', 'gs-restart', 'gs-build', 'gs-play']) $(id).disabled = true;
    return;
  }
  const { THREE } = kit, { scene } = view;
  capsule = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ff3d7f', wireframe: true, transparent: true, opacity: 0.6 }));
  scene.add(capsule);
  levelView = createLevelView(THREE, scene, { isDone: (id) => done.has(id), isOpen: (z) => isOpen(z, game.finished) }); levelView.sync(level); crowd = createCrowdView(kit, scene, DUMMY); lights = createLightView(THREE, view, levelView); lights.sync(level); sizeCapsule();
  loop = window.SimKit.loop(frame, { el: canvas, maxDt: 0.1 });

  if (standalone) {
    if (embedded) {
      canvas.setAttribute('aria-label', level.name + ' game');
      canvas.closest('.gs-stage').setAttribute('aria-label', level.name);
      if (!await useDummy({ fresh: false })) throw new Error('Could not load the game character. Reload to try again.');
    } else if (!await openProject(standalone.project)) throw new Error('Character could not load.');
    standalone.playing = true;
    canvas.focus();
    return;
  }
  let sent = null;
  if (arrivedByHandoff()) { sent = await takeFile().catch(() => null); if (!sent) say('The character did not arrive. Go back and press Playtest in 3D again.', 9000); }
  if (sent && await useCharacter({ bytes: sent.bytes, filename: sent.filename })) { say(`${plainName(sent.filename)} is here. Click the scene, then W A S D to move.`); return; }
  const kept = await loadSavedCharacter();
  if (!(kept && await useCharacter(kept, { fresh: false }))) await useDummy({ fresh: false });
  if (asked.has('build')) setBuilding(true);
}
start().catch(error => { $('gs-status').hidden = false; $('gs-status').textContent = error.message; });

/* For tests and the console: read the player, or drive it without a keyboard. */
if (!standalone) window.GameStudio = { player, cam, world, get level() { return level; }, get levelId() { return levelId; }, get editor() { return editor; }, get building() { return building; }, get view() { return view; }, get model() { return model; }, get crowd() { return crowd; }, get lights() { return lights; }, get daytime() { return daytime; }, set daytime(v) { daytime = v; }, game, get done() { return [...done]; }, get loop() { return loop; } };
