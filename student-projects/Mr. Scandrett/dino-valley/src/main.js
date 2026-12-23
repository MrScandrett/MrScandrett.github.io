import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { loadAllSpecies } from './assets.js';
import { SPECIES, flatDistance, populate, updateCreatures } from './creatures.js';
import { buildWorld, scatterCairns, WORLD_RADIUS } from './world.js';
import { enableTouchLook } from './touch-look.js';
import { enableTouchPad } from './touch-pad.js';
import { createHud } from './hud.js';
import { tremor } from './hud-model.js';
import { carveMaterials } from './materials.js';
import { paintPortraits } from './portraits.js';
import { createSound } from './sound.js';
import {
  advanceDay,
  createGame,
  dig,
  interactWithCreature,
  interactWithProp,
  nameTrike,
  ride,
  tryBuildCamp,
  tryBuildCorral,
} from './game.js';

const DAY_LENGTH = 150;
const WALK_SPEED = 22;
const RUN_SPEED = 46;
const EYE_HEIGHT = 12;

carveMaterials();

const dom = {
  blocker: document.getElementById('blocker'),
  instructions: document.getElementById('instructions'),
  play: document.getElementById('play'),
  loading: document.getElementById('loading'),
  loadingText: document.getElementById('loading-text'),
  loadingBar: document.getElementById('loading-bar'),
  panel: document.getElementById('panel'),
  sound: document.getElementById('btn-sound'),
  namePanel: document.getElementById('name-panel'),
  nameInput: document.getElementById('trike-name-input'),
  nameSubmit: document.getElementById('name-submit'),
  buttons: {
    camp: document.getElementById('btn-camp'),
    corral: document.getElementById('btn-corral'),
    ride: document.getElementById('btn-ride'),
  },
};

const sound = createSound();
const hud = createHud({ sound });
const log = hud.note;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('scene').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 240, 940);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.5, 2200);
const hemiLight = new THREE.HemisphereLight(0xcfe6ff, 0x4a6538, 1);
const sunLight = new THREE.DirectionalLight(0xfff2d8, 1.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 900;
Object.assign(sunLight.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260 });
sunLight.shadow.camera.updateProjectionMatrix();
scene.add(hemiLight, sunLight, sunLight.target);

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(26, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xffe98a })
);
const moonDisc = new THREE.Mesh(
  new THREE.SphereGeometry(18, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xdfe6f2 })
);
scene.add(sunDisc, moonDisc);

const rain = createRain();
scene.add(rain);

const controls = new PointerLockControls(camera, renderer.domElement);
const playerObject = controls.getObject();
scene.add(playerObject);
playerObject.position.set(0, EYE_HEIGHT, 90);

const world = buildWorld(scene);
const game = createGame(world);
const player = { position: playerObject.position, speed: 0 };
const weather = { raining: false, nextChange: 45 };
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const keys = new Set();

let creatures = [];
let cycleTime = DAY_LENGTH * 0.15;
let elapsed = 0;
let ready = false;
let inventoryOpen = false;
let dangerCooldown = 0;
let promptTimer = 0;
let rexWarned = false;

const cairnData = [
  { position: new THREE.Vector3(-185, 0, -120), contents: 'yoke', looted: false },
  { position: new THREE.Vector3(230, 0, 175), contents: 'reins', looted: false },
  { position: new THREE.Vector3(-265, 0, 190), contents: 'amber', looted: false },
  { position: new THREE.Vector3(105, 0, 285), contents: 'wood', looted: false },
];
scatterCairns(world, cairnData.map((site) => site.position));
game.cairnSites = cairnData;

const templates = await loadAllSpecies(SPECIES, (done, total) => {
  dom.loadingText.textContent = `Waking the dinosaurs… ${done} of ${total}`;
  dom.loadingBar.style.width = `${(done / total) * 100}%`;
});

hud.setPortraits(paintPortraits(renderer, templates));
creatures = populate(world, templates);
ready = true;
dom.loading.style.display = 'none';
dom.blocker.classList.remove('hidden');
dom.play.focus({ preventScroll: true });
log('You enter Dino Valley. A triceratops can become an ally, but only if you earn its trust.');
log('Walk near a triceratops. Running makes it bolt.');
log('Watch for a rex on the horizon — a parasaurolophus call means it is close.');
updateHud();

const touchLook = enableTouchLook({
  controls,
  camera,
  domElement: renderer.domElement,
  blocker: dom.blocker,
  canLook: () => !inventoryOpen && dom.namePanel.classList.contains('hidden'),
});

dom.instructions.addEventListener('click', () => {
  if (!touchLook) controls.lock();
});
if (touchLook) {
  enableTouchPad({ keys, actions: { act: interact, dig: digHere, pack: toggleInventory } });
}
controls.addEventListener('lock', () => {
  dom.blocker.classList.add('hidden');
  document.body.classList.remove('is-paused');
  document.activeElement?.blur();
});
controls.addEventListener('unlock', () => {
  if (inventoryOpen || !dom.namePanel.classList.contains('hidden')) return;
  dom.play.textContent = 'Return to the valley';
  dom.blocker.classList.remove('hidden');
  document.body.classList.add('is-paused');
  dom.play.focus({ preventScroll: true });
});

document.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  keys.add(event.code);
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'KeyM') toggleSound();
  if (!isPlaying()) return;
  if (event.code === 'KeyE') {
    event.preventDefault(); // or the "e" lands in the naming box this may open
    interact();
  }
  if (event.code === 'KeyF') digHere();
  if (event.code === 'KeyI') toggleInventory();
  if (event.code === 'Digit1') dom.buttons.camp.click();
  if (event.code === 'Digit2') dom.buttons.corral.click();
  if (event.code === 'Digit3') dom.buttons.ride.click();
});
document.addEventListener('keyup', (event) => keys.delete(event.code));
renderer.domElement.addEventListener('mousedown', (event) => {
  if (event.button === 0 && controls.isLocked) interact();
});

dom.buttons.camp.addEventListener('click', () => {
  log(tryBuildCamp(game, placementSpot()));
  updateHud();
});
dom.buttons.corral.addEventListener('click', () => {
  log(tryBuildCorral(game, placementSpot()));
  updateHud();
});
dom.buttons.ride.addEventListener('click', () => {
  const message = ride(game);
  if (message) log(message);
  updateHud();
});
dom.sound.addEventListener('click', toggleSound);
dom.sound.setAttribute('aria-pressed', String(sound.isEnabled()));
dom.nameSubmit.addEventListener('click', submitName);
dom.nameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') submitName();
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/** Walking about, or standing with the pack open: not on the title or naming screens. */
function isPlaying() {
  return ready && (controls.isLocked || inventoryOpen);
}

function digHere() {
  if (!isPlaying()) return;
  sound.play('dig');
  log(dig(game, player.position));
  updateHud();
}

function toggleSound() {
  sound.setEnabled(!sound.isEnabled());
  dom.sound.setAttribute('aria-pressed', String(sound.isEnabled()));
  sound.play('knock');
}

function interactionTargets() {
  return [...world.interactables, ...creatures.filter((creature) => creature.mesh.visible).map((creature) => creature.mesh)];
}

function creatureForObject(object) {
  let node = object;
  while (node) {
    const match = creatures.find((creature) => creature.mesh === node);
    if (match) return match;
    node = node.parent;
  }
  return null;
}

function pickUnderCrosshair() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  raycaster.far = 62;
  return raycaster.intersectObjects(interactionTargets(), true)[0] ?? null;
}

function interact() {
  if (!ready || !controls.isLocked) return;
  const hit = pickUnderCrosshair();
  if (!hit) return;

  const creature = creatureForObject(hit.object);
  if (creature) {
    log(interactWithCreature(game, creature, player));
    if (game.trike && !game.trikeName) openNamePanel();
    updateHud();
    return;
  }

  const prop = hit.object.userData.type ? hit.object : hit.object.parent;
  if (prop?.userData?.type === 'firepit') {
    if (isNight()) {
      cycleTime = DAY_LENGTH * 0.05;
      advanceDay(game).forEach(log);
    } else {
      log('The fire is ready, but it is too early to sleep.');
    }
    updateHud();
    return;
  }

  log(interactWithProp(game, hit.object));
  updateHud();
}

function placementSpot() {
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  direction.y = 0;
  return player.position.clone().addScaledVector(direction.normalize(), 80);
}

function setLocked(locked) {
  if (touchLook) touchLook.setLocked(locked);
  else if (locked) controls.lock();
  else controls.unlock();
}

function openNamePanel() {
  dom.namePanel.classList.remove('hidden');
  setLocked(false);
  dom.nameInput.focus();
}

function submitName() {
  log(nameTrike(game, dom.nameInput.value));
  if (!game.trikeName) return;
  dom.namePanel.classList.add('hidden');
  updateHud();
  setLocked(true);
}

function toggleInventory() {
  if (!isPlaying()) return;
  sound.play('knock');
  inventoryOpen = !inventoryOpen;
  document.body.classList.toggle('pack-open', inventoryOpen);
  setLocked(!inventoryOpen);
}

function updateHud() {
  hud.sync(game);
}

/** The slower readouts: what is under the crosshair, the sky, the companion. */
function updateReadouts() {
  let target = null;
  const hit = controls.isLocked ? pickUnderCrosshair() : null;
  if (hit) {
    const creature = creatureForObject(hit.object);
    const prop = hit.object.userData.type ? hit.object : hit.object.parent;
    target = creature ? { creature } : { prop: prop?.userData?.type };
  }
  hud.inspect(target, game.trikeName, Boolean(touchLook));
  hud.sky(cycleTime / DAY_LENGTH, game.day, weather.raining);
  hud.companion(game);
}

function updateTremor(delta) {
  if (!controls.isLocked) return;
  const rex = creatures.find((creature) => creature.kind === 'trex');
  if (!rex) return;
  const moving = rex.instance.current !== rex.instance.actions.idle;
  hud.feel(tremor(flatDistance(rex.mesh.position, player.position), moving), delta);
}

function isNight() {
  return sunDisc.position.y < 0;
}

function createRain() {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(3000 * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = Math.random() * 700 - 350;
    positions[i + 1] = Math.random() * 250;
    positions[i + 2] = Math.random() * 700 - 350;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xb8cbdd, size: 1.2, transparent: true, opacity: 0.7 })
  );
  points.visible = false;
  return points;
}

function updateWeather(delta) {
  weather.nextChange -= delta;
  if (weather.nextChange <= 0) {
    weather.raining = !weather.raining;
    weather.nextChange = weather.raining ? 25 + Math.random() * 25 : 50 + Math.random() * 60;
    log(weather.raining ? 'Rain sweeps across the valley. The herd grows restless.' : 'The rain clears.');
  }
  rain.visible = weather.raining;
  if (!weather.raining) return;
  rain.position.set(player.position.x, 0, player.position.z);
  const positions = rain.geometry.attributes.position.array;
  for (let i = 1; i < positions.length; i += 3) {
    positions[i] -= 260 * delta;
    if (positions[i] < 0) positions[i] = 250;
  }
  rain.geometry.attributes.position.needsUpdate = true;
}

function updateSky(delta) {
  cycleTime = (cycleTime + delta) % DAY_LENGTH;
  const angle = (cycleTime / DAY_LENGTH) * Math.PI * 2;
  const radius = 700;
  sunDisc.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, radius * 0.2);
  moonDisc.position.copy(sunDisc.position).negate();
  const daylight = THREE.MathUtils.clamp(sunDisc.position.y / 300, -1, 1);
  const brightness = THREE.MathUtils.smoothstep(daylight, -0.25, 0.35);
  sunLight.position.copy(sunDisc.position).multiplyScalar(0.4).add(player.position);
  sunLight.target.position.copy(player.position);
  sunLight.intensity = 0.15 + brightness * (weather.raining ? 0.4 : 1);
  hemiLight.intensity = 0.25 + brightness * 0.85;
  const daySky = weather.raining ? 0x8fa3b0 : 0x87ceeb;
  const skyColour = new THREE.Color(0x0a1030).lerp(new THREE.Color(daySky), brightness);
  scene.background.copy(skyColour);
  scene.fog.color.copy(skyColour);
}

function updateMovement(delta) {
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const target = running ? RUN_SPEED : WALK_SPEED;
  const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
  const strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  if (!controls.isLocked || (forward === 0 && strafe === 0)) {
    player.speed *= Math.max(0, 1 - delta * 8);
    return;
  }
  const magnitude = Math.hypot(forward, strafe) || 1;
  controls.moveForward((forward / magnitude) * target * delta);
  controls.moveRight((strafe / magnitude) * target * delta);
  player.speed = target;
  const flat = new THREE.Vector2(player.position.x, player.position.z);
  if (flat.length() > WORLD_RADIUS + 120) {
    flat.setLength(WORLD_RADIUS + 120);
    player.position.x = flat.x;
    player.position.z = flat.y;
  }
  player.position.y = EYE_HEIGHT;
}

function updateHazards(delta) {
  dangerCooldown = Math.max(0, dangerCooldown - delta);
  const rex = creatures.find((creature) => creature.kind === 'trex');
  if (rex && dangerCooldown === 0 && rex.lunging && flatDistance(rex.mesh.position, player.position) < 20) {
    dangerCooldown = 7;
    rex.cooldown = 8;
    const lost = Math.min(game.ferns, Math.ceil(game.ferns / 2));
    game.ferns -= lost;
    hud.hurt();
    log(lost ? `The rex charges. You escape, but drop ${lost} ferns.` : 'The rex charges. You barely escape its jaws.');
    const away = player.position.clone().sub(rex.mesh.position).setY(0).normalize();
    if (away.lengthSq() === 0) away.set(1, 0, 0);
    player.position.addScaledVector(away, 70);
    player.position.y = EYE_HEIGHT;
    updateHud();
    return;
  }

  for (const stego of creatures) {
    if (stego.kind !== 'stegosaurus' || !stego.justSwung) continue;
    stego.justSwung = false;
    if (flatDistance(stego.mesh.position, player.position) > 18) continue;
    hud.hurt();
    log('The stegosaurus swings its tail. You are knocked back onto the grass.');
    const away = player.position.clone().sub(stego.mesh.position).setY(0).normalize();
    if (away.lengthSq() === 0) away.set(1, 0, 0);
    player.position.addScaledVector(away, 30);
    player.position.y = EYE_HEIGHT;
  }
}

function animate() {
  const delta = Math.min(clock.getDelta(), 0.1);
  elapsed += delta;
  updateMovement(delta);
  updateSky(delta);
  updateWeather(delta);
  if (ready) {
    updateCreatures(creatures, { player, world, weather }, delta, elapsed);
    updateHazards(delta);
    updateTremor(delta);

    if (world.rexAlarm > 0 && !rexWarned) {
      rexWarned = true;
      sound.play('call');
      log('A parasaurolophus lets out a warning call. The rex is close.');
    } else if (world.rexAlarm <= 0) {
      rexWarned = false;
    }
  }
  promptTimer -= delta;
  if (promptTimer <= 0) {
    promptTimer = 0.15;
    updateReadouts();
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);
