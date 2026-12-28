// Circuit mode: joins the menu, the race, the drawing and the sound together.
import { THREE, lerp } from './three.mjs';
import { G, ROAD, clamp, createTrack, speedPlan, turn } from './track.mjs';
import { GRIP, MPH, stopping } from './car.mjs';
import { FIELD, createRace } from './race.mjs';
import { createSky } from './sky.mjs';
import { createWorld } from './world.mjs';
import { createCarModel } from './cars.mjs';
import { createEffects } from './effects.mjs';
import { createSound } from './sound.mjs';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const low = touch || (navigator.hardwareConcurrency || 8) <= 4;
const clock = (t) => (t === null || t === undefined ? '–' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(`speedway:${k}`)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(`speedway:${k}`, JSON.stringify(v)); } catch { /* full or private */ } } };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !low, powerPreference: 'high-performance' }); }
catch { $('loading').textContent = "This browser can't show 3D graphics. Moriah's original may still work."; throw new Error('No WebGL'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1900);
const track = createTrack(), sky = createSky(scene, renderer), world = createWorld(scene, track, low), effects = createEffects(scene, { calm, low }), sound = createSound();

const mine = createCarModel(0xe42330, { number: '1', plate: 'MORIAH' }), theirs = FIELD.map((f, i) => createCarModel(f.color, { number: String(i + 2) })), ghost = createCarModel(0xbfe8ff, { ghost: true });
for (const m of [mine, ...theirs, ghost]) scene.add(m.group);
const beam = new THREE.SpotLight(0xfff0d4, 0, 130, 0.42, 0.8, 0.9); beam.position.set(0, 1.3, 1.6); beam.target.position.set(0, -0.2, 34); mine.group.add(beam, beam.target);

let ratio = Math.min(devicePixelRatio || 1, low ? 1.25 : 1.75), width = 1, height = 1;
function resize() { width = innerWidth; height = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---- what is being played ----
let choice = { event: 'race', level: 'easy', weather: 'dry', sky: 'day', line: true, ...store.get('choice') };
let race = createRace(track, { solo: true }), plan = speedPlan(track, GRIP.dry, 0.8), mode = 'menu', paused = false, view = 0, time = 0, wait = 0, lamps = 0, best = null, trace = [], traceFrom = 0, hour = 0, cheer = 0, gear = 0, shown = {}, lab = null, shake = 0, placed = 6, tour = track.start - 60;
const wet = () => choice.weather === 'wet', grip = () => GRIP[choice.weather], keys = new Set(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), moved = new THREE.Vector3();

function setSky(h) { hour = h; sky.set(h, wet() ? 1 : 0); world.light(sky.night, wet() ? 1 : 0); effects.rain.visible = wet(); beam.intensity = Math.max(sky.night, wet() ? 0.5 : 0, clamp(h - 0.75, 0, 1)) * 420; }
const skyStart = () => ({ day: 0, dusk: 0.8, night: 2 })[choice.sky];

function begin() {
  const event = choice.event; paused = false; effects.clear(); world.clearMarks(); world.lamps(0); keys.clear(); trace = []; traceFrom = 0; gear = 0; shown = {}; lab = null; ghost.group.visible = false; cheer = 0.35; eye.set(0, 0, 0);
  race = createRace(track, { level: event === 'race' ? choice.level : 'medium', grip: grip(), solo: event !== 'race' });
  plan = speedPlan(track, grip(), 0.78); best = store.get(`best:${choice.weather}`);
  setSky(event === 'lab' ? 0 : skyStart());
  theirs.forEach((m) => { m.group.visible = event === 'race'; }); mine.group.visible = true;
  document.body.dataset.mode = event; document.body.classList.add('driving'); $('menu').hidden = $('results').hidden = $('pause').hidden = true; $('hud').hidden = false; $('lab').hidden = event !== 'lab'; $('pads').hidden = !touch;
  $('place-box').hidden = event !== 'race'; sound.play(true);
  if (event === 'lab') return labReady();
  mode = 'count'; lamps = 0; wait = 0.9; tell(touch ? 'Hold GAS when the lights go out' : 'Hold ↑ or W when the lights go out', 4);
}
function toMenu() { mode = 'menu'; paused = false; race = createRace(track, { solo: true }); document.body.classList.remove('driving'); document.body.dataset.mode = 'menu'; for (const id of ['hud', 'results', 'pause', 'lab', 'pads']) $(id).hidden = true; $('menu').hidden = false; sound.play(false); world.lamps(0); world.clearMarks(); effects.clear(); setSky(skyStart()); mine.group.visible = ghost.group.visible = false; theirs.forEach((m) => { m.group.visible = false; }); $('go').focus({ preventScroll: true }); }
function pause(on) { if (!['race', 'count'].includes(mode) && !(mode === 'lab')) return; paused = on; keys.clear(); $('pause').hidden = !on; sound.play(!on); if (on) $('resume').focus(); else $('view').focus({ preventScroll: true }); }

let told = 0;
function tell(text, seconds = 2.4, big = false) { const n = $('message'); n.textContent = text; n.classList.toggle('big', big); n.hidden = !text; told = seconds; }

// ---- controls ----
const NAMES = { arrowup: 'gas', w: 'gas', arrowdown: 'brake', s: 'brake', ' ': 'brake', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (mode === 'menu' || mode === 'done' || paused) { if (paused && !e.repeat && (k === 'p' || k === 'escape')) { e.preventDefault(); pause(false); } return; }
  if (k === ' ' && e.target.closest?.('button')) return;      // Space still presses a focused button
  if (NAMES[k]) { e.preventDefault(); if (!e.repeat && NAMES[k] === 'brake') labBrake(); keys.add(NAMES[k]); }
  if (e.repeat) return;
  if (k === 'p' || k === 'escape') pause(true); else if (k === 'c') nextView(); else if (k === 'r' && mode === 'race') race.reset(); else if (k === 'm') mute();
});
addEventListener('keyup', (e) => keys.delete(NAMES[e.key.toLowerCase()]));
addEventListener('blur', () => pause(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
for (const b of document.querySelectorAll('[data-pad]')) {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (b.dataset.pad === 'brake') labBrake(); keys.add(b.dataset.pad); b.classList.add('on'); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { keys.delete(b.dataset.pad); b.classList.remove('on'); });
}
const nextView = () => { view = (view + 1) % 3; tell(['Chase view', 'Driver view', 'High view'][view], 1.2); eye.set(0, 0, 0); };
function mute() { sound.muted = !sound.muted; showMute(); }
function showMute() { for (const b of document.querySelectorAll('[data-sound]')) b.textContent = sound.muted ? 'Sound: off' : 'Sound: on'; }
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = mute; showMute();
$('camera').onclick = () => { nextView(); $('view').focus({ preventScroll: true }); }; $('pause-button').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('restart').onclick = $('again').onclick = begin; for (const id of ['quit', 'back']) $(id).onclick = toMenu;

function readMenu() { const f = new FormData($('setup')); choice = { event: f.get('event'), level: f.get('level'), weather: f.get('weather'), sky: f.get('sky'), line: f.has('line') }; $('level-box').hidden = choice.event !== 'race'; $('sky-box').hidden = $('weather-box').hidden = $('line-box').hidden = choice.event === 'lab'; $('go').textContent = { race: 'Start race', trial: 'Start time trial', lab: 'Open the stopping lab' }[choice.event]; store.set('choice', choice); setSky(skyStart()); }
for (const [k, v] of Object.entries(choice)) { if (k === 'line') $('setup').elements.line.checked = !!v; else { const r = $('setup').querySelector(`input[name="${k}"][value="${v}"]`); if (r) r.checked = true; } }
$('setup').addEventListener('change', readMenu); $('setup').addEventListener('submit', (e) => { e.preventDefault(); readMenu(); begin(); $('view').focus({ preventScroll: true }); });

// ---- the stopping lab: drive at a steady speed, see red, brake ----
const tries = [];
function labReady() {
  mode = 'lab'; const mph = Number($('lab').querySelector('input[name="mph"]:checked').value), surface = $('lab').querySelector('input[name="surface"]:checked').value;
  choice.weather = surface; setSky(0); race = createRace(track, { solo: true, grip: GRIP[surface] }); race.you.s = 10; race.reset();
  lab = { state: 'ready', mph, surface, v: mph / MPH, red: 105 + Math.random() * 85 }; world.clearMarks(); world.lamps(0); effects.clear(); keys.clear(); eye.set(0, 0, 0); $('signal').hidden = true; $('lab-go').hidden = false; $('lab-go').textContent = tries.length ? 'Drive again' : 'Drive'; tell('');
}
function labGo() { labReady(); lab.state = 'cruise'; race.you.car.v = lab.v; $('lab-go').hidden = true; $('lab-result').textContent = touch ? 'Tap BRAKE the moment the signal turns red.' : 'Press Space or ↓ the moment the signal turns red.'; $('view').focus({ preventScroll: true }); }
function labBrake() {
  if (mode !== 'lab' || paused || !lab) return;
  if (lab.state === 'cruise') { lab.state = 'early'; $('lab-result').textContent = 'Too soon! Wait for the red signal, then brake.'; $('lab-go').hidden = false; $('lab-go').textContent = 'Try again'; }
  else if (lab.state === 'red') { lab.state = 'braking'; lab.pressAt = race.you.dist; lab.think = race.clock - lab.redTime; }
}
function labStep(dt) {
  const you = race.you, slowing = lab.state === 'braking' || lab.state === 'early' || lab.state === 'missed';
  if (lab.state === 'ready' || lab.state === 'done') return;
  const lean = clamp(turn(you.car.h - track.at(you.s + 10).h) * 4 + (you.off - 0) * -0.25, -1, 1);
  if (!slowing) you.car.v = lab.v;
  race.step({ gas: 0, brake: slowing ? 1 : 0, steer: lean }, dt); if (!slowing) you.car.v = lab.v;
  if (lab.state === 'cruise' && you.s > lab.red) { lab.state = 'red'; lab.redTime = race.clock; lab.redAt = you.dist; $('signal').hidden = false; world.lamps(5); sound.beep(false); }
  if (lab.state === 'red' && you.dist - lab.redAt > 210) { lab.state = 'missed'; $('signal').hidden = true; $('lab-result').textContent = 'The signal turned red but the brake was never pressed.'; $('lab-go').hidden = false; }
  if (lab.state === 'red' || lab.state === 'braking') { const s0 = you.s - (you.dist - lab.redAt), s1 = lab.pressAt === undefined ? you.s : s0 + lab.pressAt - lab.redAt; world.mark(0, s0, s1, you.off); if (lab.pressAt !== undefined) world.mark(1, s1, you.s, you.off); }
  if (lab.state === 'braking' && you.car.v < 0.05) {
    lab.state = 'done'; $('signal').hidden = true; world.lamps(0);
    const t = { mph: lab.mph, surface: lab.surface, think: lab.think, thinking: lab.pressAt - lab.redAt, braking: you.dist - lab.pressAt }; tries.unshift(t); tries.length = Math.min(tries.length, 6); labShow(t); $('lab-go').hidden = false; $('lab-go').textContent = 'Drive again'; sound.chime();
  }
}
function labShow(t) {
  const g = GRIP[t.surface], v = t.mph / MPH, m = (x) => `${Math.round(x)} m`;
  $('lab-result').innerHTML = `You reacted in <strong>${t.think.toFixed(2)} s</strong> and stopped in <strong>${m(t.thinking + t.braking)}</strong>.`;
  $('lab-sum').textContent = `Formula: v² ÷ (2 × grip × g) = ${v.toFixed(1)}² ÷ (2 × ${g} × ${G}) = ${m(stopping(v, g))}. Air resistance helped the car stop a little sooner.`; $('lab-sum').hidden = false;
  const most = Math.max(...tries.map((x) => x.thinking + x.braking)); $('lab-tries').replaceChildren(...tries.map((x) => { const li = document.createElement('li'), name = document.createElement('span'), bar = document.createElement('span'), end = document.createElement('span'); name.textContent = `${x.mph} mph ${x.surface}`; bar.className = 'bar'; for (const k of ['thinking', 'braking']) { const b = document.createElement('i'); b.className = k; b.style.width = `${x[k] / most * 100}%`; bar.append(b); } end.textContent = `${Math.round(x.thinking)} + ${Math.round(x.braking)} m`; li.append(name, bar, end); return li; }));
  $('lab-key').hidden = false;
}
$('lab-go').onclick = labGo; for (const r of $('lab').querySelectorAll('input')) r.addEventListener('change', labReady);

// ---- one tick of the race ----
const input = { gas: 0, brake: 0, steer: 0 };
function tick(dt) {
  if (mode === 'lab') return labStep(dt);
  if (mode === 'count') { wait -= dt; if (wait <= 0) { if (lamps < 5) { lamps++; world.lamps(lamps); sound.beep(false); wait = lamps === 5 ? 0.7 + Math.random() * 0.9 : 0.65; } else { mode = 'race'; world.lamps(5, 0x35e06a); sound.beep(true); tell('GO!', 1.1, true); cheer = 1; } } return; }
  if (mode !== 'race') return;
  input.gas = keys.has('gas') ? 1 : 0; input.brake = keys.has('brake') ? 1 : 0; input.steer = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
  const you = race.you, lap = you.laps.length; race.step(input, dt);
  if (race.wall > 2) { sound.thud(race.wall); shake = Math.min(0.5, race.wall * 0.05); sparks(); } else if (race.bump > 1.5) { sound.thud(race.bump); shake = 0.15; }
  if (race.clock - traceFrom >= trace.length * 0.1) trace.push([you.car.x, you.car.z, you.car.h].map((v) => Math.round(v * 100) / 100));
  if (you.laps.length > lap) lapDone(you.laps.at(-1));
}
function lapDone(t) {
  const record = !best || t < best.time;
  if (record) { best = { time: t, trace }; store.set(`best:${choice.weather}`, best); }
  if (race.you.done !== null) return finish();
  const left = race.laps - race.you.lap; tell(`${clock(t)}${record ? '  Best lap!' : ''}${left === 1 ? '  Final lap' : ''}`, 3); if (record) sound.chime(); trace = []; traceFrom = race.clock; cheer = 1;
}
function finish() {
  mode = 'finish'; wait = 2.2; cheer = 1; sound.chime(); placed = race.place; tell(choice.event === 'race' ? ['', 'You won!', 'Second place', 'Third place', 'Fourth place', 'Fifth place', 'Sixth place'][race.place] : 'Finished!', 3, true);
}
function results() {
  mode = 'done'; tell(''); $('hud').hidden = $('pads').hidden = true; $('results').hidden = false; sound.play(false);
  const you = race.you, quick = Math.min(...you.laps); $('results-title').textContent = choice.event === 'race' ? ['', 'First place!', 'Second place', 'Third place', 'Fourth place', 'Fifth place', 'Sixth place'][placed] : 'Time trial complete';
  $('results-note').textContent = `Laps: ${you.laps.map(clock).join(' · ')}. Fastest ${clock(quick)}; your best in the ${wet() ? 'rain' : 'dry'} is ${clock(best?.time)}.`;
  $('standings').replaceChildren(...(choice.event === 'race' ? race.order : []).map((r) => { const li = document.createElement('li'); if (r.you) li.className = 'you'; const a = document.createElement('span'), b = document.createElement('span'); a.textContent = r.name; b.textContent = r.done === null ? 'still racing' : r === race.order[0] ? clock(r.done) : `+${(r.done - race.order[0].done).toFixed(2)} s`; li.append(a, b); return li; })); $('again').focus();
}

// ---- drawing ----
const TOPS = [15, 25, 35, 46, 57, 72];
function sparks() { const c = race.you.car, p = track.at(race.you.s, race.you.off * 1.06); for (let i = 0; i < 7; i++) effects.puff(c.x + (p.x - c.x) * 0.9, p.y + 0.5, c.z + (p.z - c.z) * 0.9, { vy: 1 + Math.random() * 2, vx: Math.random() * 6 - 3, vz: Math.random() * 6 - 3, size: 0.12, grow: 0, life: 0.35, color: [1, 0.7, 0.25], alpha: 1 }); }
const poses = new Map();
function drawMine(dt) {
  const { car, s, off, edge } = race.you, p = track.at(s, off), v = car.v, lights = Math.max(sky.night, wet() ? 0.6 : 0), o = poses.get('me') || { lean: 0, dip: 0 }, k = Math.min(1, dt * 7);
  o.lean = lerp(o.lean, car.pull * 0.05, k); o.dip = lerp(o.dip, -car.push * 0.028, k); poses.set('me', o);
  const bumpy = edge ? Math.sin(time * 41) * 0.03 * Math.min(1, v / 12) : 0;
  mine.pose({ x: car.x, y: p.y + bumpy, z: car.z, h: car.h, pitch: -Math.atan(p.grade) * Math.cos(turn(car.h - p.h)), steer: -car.wheel * lerp(0.45, 0.12, clamp(v / 45, 0, 1)), lean: o.lean, dip: o.dip, braking: input.brake > 0 || race.helping || (lab && ['braking', 'early', 'missed'].includes(lab.state)), lights }, paused ? 0 : v * dt);
  if (paused) return;
  const hard = Math.abs(car.slip) > 0.09 || (car.push < -0.9 && v > 6) || (car.push > 0.9 && v < 8 && v > 0.5), fx = Math.sin(car.h), fz = Math.cos(car.h);
  for (const [i, x] of [[0, 0.86], [1, -0.86]]) {
    const wx = car.x - fx * 1.36 + fz * x, wz = car.z - fz * 1.36 - fx * x; effects.mark(i, wx, p.y + 0.02, wz, car.h, hard && !edge && !wet());
    if (v > 4 && Math.random() < dt * (calm ? 15 : 55)) {
      if (edge) effects.puff(wx, p.y + 0.2, wz, { vx: fx * v * 0.3, vz: fz * v * 0.3, vy: 1.2, color: [0.5, 0.44, 0.3], alpha: 0.4 });
      else if (wet()) effects.puff(wx, p.y + 0.3, wz, { vx: fx * v * 0.35, vz: fz * v * 0.35, vy: 1.4, size: 0.5, grow: 2.2, life: 0.6, color: [0.72, 0.78, 0.84], alpha: Math.min(0.24, v / 160) });
      else if (hard) effects.puff(wx, p.y + 0.2, wz, { vx: fx * v * 0.15, vz: fz * v * 0.15, size: 0.5, grow: 2.4, life: 1.1, alpha: 0.26 });
    }
  }
}
function drawRivals(dt) {
  const lights = Math.max(sky.night, wet() ? 0.6 : 0);
  race.rivals.forEach((r, i) => {
    const p = track.at(r.s, r.off), o = poses.get(i) || { h: 0, lean: 0 }, k = Math.min(1, dt * 6); o.h = lerp(o.h, r.h, k); o.lean = lerp(o.lean, clamp(-p.bend * r.v * r.v / (grip() * G), -1, 1) * 0.05, k); poses.set(i, o);
    theirs[i].pose({ x: p.x, y: p.y, z: p.z, h: p.h + o.h, pitch: -Math.atan(p.grade), steer: clamp(p.bend * 9, -0.35, 0.35), lean: o.lean, dip: r.braking ? 0.02 : 0, braking: r.braking, lights }, paused ? 0 : r.v * dt);
    if (!paused && r.v > 12 && wet() && Math.random() < dt * 25 && Math.abs(race.you.dist - r.dist) < 90) effects.puff(p.x - Math.sin(p.h) * 2, p.y + 0.4, p.z - Math.cos(p.h) * 2, { vx: Math.sin(p.h) * r.v * 0.35, vz: Math.cos(p.h) * r.v * 0.35, vy: 1.5, size: 0.8, grow: 2.6, life: 0.7, color: [0.72, 0.78, 0.84], alpha: 0.2 });
  });
}
function drawGhost() {
  const t = race.clock - traceFrom, show = choice.event === 'trial' && mode === 'race' && best && t * 10 < best.trace.length - 1; ghost.group.visible = !!show; if (!show) return;
  const i = Math.floor(t * 10), f = t * 10 - i, a = best.trace[i], b = best.trace[i + 1], x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f); ghost.pose({ x, y: track.at(track.find(x, z).s).y, z, h: a[2] + turn(b[2] - a[2]) * f });
}
function look(dt) {
  if (mode === 'menu') { if (!calm) tour += dt * 16; const p = track.at(tour, 11 * Math.sin(tour / 130)), q = track.at(tour + 45); camera.position.set(p.x, p.y + 5.5, p.z); camera.lookAt(q.x, q.y + 2.5, q.z); camera.fov = 58; camera.updateProjectionMatrix(); return p; }
  const { car, s, off } = race.you, p = track.at(s, off), quick = clamp(car.v / 62, 0, 1), dir = car.h + clamp(car.slip, -0.5, 0.5) * 0.6, fx = Math.sin(dir), fz = Math.cos(dir), out = mode === 'finish' || mode === 'done';
  const [back, up, far, high] = [[6.3 + quick * 1.4, 2.35, 9, 1.15], [-0.35, 1.12, 20, 0.85], [13, 6.5, 14, 0]][view];
  if (out && !calm) { const a = car.h + 2.6 + time * 0.25; eye.lerp(moved.set(car.x + Math.sin(a) * 8, p.y + 2.6, car.z + Math.cos(a) * 8), Math.min(1, dt * 2)); aim.set(car.x, p.y + 0.8, car.z); }
  else {
    const goal = moved.set(car.x - fx * back, p.y + up - (view === 1 ? 0 : p.grade * back * 0.6), car.z - fz * back);
    if (view === 1 || eye.lengthSq() === 0) eye.copy(goal); else { eye.x = lerp(eye.x, goal.x, Math.min(1, dt * 16)); eye.y = lerp(eye.y, goal.y, Math.min(1, dt * 6)); eye.z = lerp(eye.z, goal.z, Math.min(1, dt * 16)); }
    aim.set(car.x + fx * far, p.y + high + p.grade * far, car.z + fz * far);
  }
  camera.position.copy(eye); shake = Math.max(0, shake - dt); if (shake && !calm) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake * 0.6; }
  camera.lookAt(aim); const fov = (view === 1 ? 70 : 60) + (calm ? 0 : quick * quick * 15) + (width < height ? 12 : 0); camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 4)); camera.updateProjectionMatrix(); mine.body.visible = view !== 1 || out; return p;
}

// ---- dials ----
const put = (id, text) => { if (shown[id] !== text) { shown[id] = text; $(id).textContent = text; } };
const mapDots = [], bounds = track.pts.reduce((b, p) => [Math.min(b[0], p.x), Math.max(b[1], p.x), Math.min(b[2], p.z), Math.max(b[3], p.z)], [1e9, -1e9, 1e9, -1e9]);
function map() {
  const c = $('map'), g = c.getContext('2d'), k = (c.width - 24) / (bounds[1] - bounds[0]), at = (x, z) => [c.width - 12 - (x - bounds[0]) * k, c.height - 12 - (z - bounds[2]) * k]; g.clearRect(0, 0, c.width, c.height);
  if (!mapDots.length) for (const p of track.pts) mapDots.push(at(p.x, p.z));
  g.lineJoin = 'round'; for (const [w, s] of [[13, 'rgba(5,12,20,.75)'], [6, '#f3f5f4']]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); mapDots.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }
  const dot = (x, z, r, color) => { const [a, b] = at(x, z); g.beginPath(); g.arc(a, b, r, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#08111c'; g.stroke(); };
  for (const r of race.rivals) { const p = track.at(r.s, r.off); dot(p.x, p.z, 7, `#${r.color.toString(16).padStart(6, '0')}`); } dot(race.you.car.x, race.you.car.z, 10, '#ff3b46');
}
function grips() {
  const c = $('grip'), g = c.getContext('2d'), m = c.width / 2, r = m - 14, { push, pull, use } = race.you.car, x = m + clamp(pull, -1.05, 1.05) * r, y = m + clamp(push, -1.05, 1.05) * r, tone = use > 0.97 ? '#ff5a52' : use > 0.75 ? '#ffc53d' : '#4fe08a';
  g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(5,12,20,.6)'; g.beginPath(); g.arc(m, m, r + 9, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(m - r, m); g.lineTo(m + r, m); g.moveTo(m, m - r); g.lineTo(m, m + r); g.stroke(); g.strokeStyle = tone; g.lineWidth = 6; g.beginPath(); g.moveTo(m, m); g.lineTo(x, y); g.stroke(); g.fillStyle = tone; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill();
}
function dials() {
  const you = race.you, v = Math.abs(you.car.v); while (gear < 5 && v > TOPS[gear] * 0.97) gear++; while (gear > 0 && v < TOPS[gear - 1] * 0.8) gear--;
  put('speed', String(Math.round(v * MPH))); put('gear', you.car.v < -0.3 ? 'R' : String(gear + 1)); put('grip-use', `${Math.min(100, Math.round(you.car.use * 100))}%`);
  if (mode !== 'lab') { put('lap', `${Math.min(race.laps, you.lap + 1)}/${race.laps}`); put('time', clock(race.clock - traceFrom)); put('best', clock(best?.time)); if (choice.event === 'race') put('place', `${mode === 'finish' ? placed : race.place}/6`); }
  const help = mode === 'race' ? (race.wrongWay ? 'Wrong way! Turn around, or press R' : race.helping ? 'Brake help on' : you.edge ? 'Grass has less grip' : '') : ''; if (shown.help !== help) { shown.help = help; $('help').textContent = help; $('help').hidden = !help; }
  map(); grips();
}

// ---- the loop ----
let before = performance.now(), owed = 0, frame = 0;
const pace = { sum: 0, n: 0, tried: 0, was: 0, stop: false };
function draw(now) {
  requestAnimationFrame(draw); const dt = clamp((now - before) / 1000, 0, 0.1); before = now; if (document.hidden) return;
  // If the computer can't keep up, draw fewer pixels, not fewer frames.
  // Some browsers hold every page to 30 frames, so if fewer pixels didn't help, put them back and leave it.
  pace.sum += dt; if (++pace.n === 90) {
    const each = pace.sum / 90; pace.sum = pace.n = 0;
    if (pace.tried) { if (each > pace.tried * 0.88) { ratio = pace.was; pace.stop = true; resize(); } pace.tried = 0; }
    else if (each > 0.026 && ratio > 0.8 && !pace.stop) { pace.tried = each; pace.was = ratio; ratio = Math.max(0.75, ratio * 0.78); resize(); }
  }
  if (!paused) {
    time += dt; owed += dt; while (owed >= 1 / 120) { tick(1 / 120); owed -= 1 / 120; }
    if (mode === 'finish') { race.step(input, dt); if ((wait -= dt) <= 0) results(); } else if (mode === 'done') race.step({ gas: 0, brake: 0, steer: 0 }, dt);
    if (choice.sky === 'dusk' && mode === 'race' && ++frame % 20 === 0) setSky(Math.min(2, 0.8 + 1.2 * Math.max(0, race.you.dist) / (track.length * race.laps)));
    if (told > 0 && (told -= dt) <= 0) tell('');
    cheer = Math.max(track.ahead(track.start, race.you.s) > -170 && track.ahead(track.start, race.you.s) < 90 ? 0.4 : 0, cheer - dt * 0.35);
  }
  if (mode !== 'menu') { drawMine(dt); drawRivals(dt); drawGhost(); dials(); }
  const showLine = choice.line && (mode === 'race' || mode === 'count'); world.guide.visible = showLine; if (showLine) world.line(race.you.s, race.you.car.v, plan);
  const p = look(dt), c = race.you.car; sky.follow(p, time); world.update(time, calm ? 0 : cheer);
  effects.update(paused ? 0 : dt, camera, height * ratio, moved.set(Math.sin(c.h) * c.v, 0, Math.cos(c.h) * c.v).multiplyScalar(mode === 'menu' || calm ? 0 : 0.6), time);
  let rival = null; for (const r of race.rivals) { const far = Math.abs(r.dist - race.you.dist); if (!rival || far < rival.far) rival = { far, speed: r.v, closing: (c.v - r.v) * Math.sign(r.dist - race.you.dist), side: clamp((r.off - race.you.off) / 6, -0.8, 0.8) }; }
  sound.update({ revs: mode === 'count' ? (keys.has('gas') ? 0.8 : 0.12) : clamp(Math.abs(c.v) / TOPS[gear], 0.08, 1), gas: keys.has('gas') ? 1 : 0, speed: Math.abs(c.v), slide: clamp((Math.abs(c.slip) - 0.05) * 4 + (c.push < -0.9 && c.v > 5 ? 0.35 : 0), 0, 1), wet: wet(), cheer, rival });
  renderer.render(scene, camera);
}
readMenu(); toMenu(); $('loading').remove(); requestAnimationFrame(draw);
if (location.hash === '#lab' || location.hash === '#race') { $('setup').querySelector(`input[name="event"][value="${location.hash.slice(1)}"]`).checked = true; readMenu(); }
// For the browser checks.
window.speedway = { get race() { return race; }, get mode() { return mode; }, track, renderer, get lab() { return lab; }, tries, keys };
