const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d", { alpha: false });
const setup = document.querySelector("#setup");
const startButton = document.querySelector("#startButton");
const teamAColorInput = document.querySelector("#teamAColor");
const teamBColorInput = document.querySelector("#teamBColor");
const difficultyInput = document.querySelector("#difficulty");
const scoreTargetInput = document.querySelector("#scoreTarget");
const roundLabel = document.querySelector("#roundLabel");
const scoreLabel = document.querySelector("#scoreLabel");
const statusLabel = document.querySelector("#statusLabel");
const weaponLabel = document.querySelector("#weaponLabel");
const healthFill = document.querySelector("#healthFill");
const fuelFill = document.querySelector("#fuelFill");
const heatFill = document.querySelector("#heatFill");
const heatMeter = document.querySelector("#heatMeter");
const timeLabel = document.querySelector("#timeLabel");
const pauseButton = document.querySelector("#pauseButton");
const muteButton = document.querySelector("#muteButton");
const announcement = document.querySelector("#announcement");
const announcementKicker = document.querySelector("#announcementKicker");
const announcementTitle = document.querySelector("#announcementTitle");
const movesPanel = document.querySelector(".moves-panel");
const killFeed = document.querySelector("#killFeed");
const resultPanel = document.querySelector("#result");
const weaponButtons = [...document.querySelectorAll(".weapon")];
const touchPad = document.querySelector("#touchPad");

const MatterLib = window.Matter;
if (!MatterLib) {
  statusLabel.textContent = "Matter.js failed to load";
  throw new Error("Matter.js is required to run Mechaterra.");
}
const { Engine, World, Bodies, Body, Vector, Query } = MatterLib;

const worldWidth = 4200;
const worldHeight = 1500;
const terrainStep = 18;
const terrainBodyWidth = terrainStep + 6;
const terrainScanStep = 9;
const terrainDepth = 54;
const spriteColumns = 4;
const spriteRows = 2;
const animationColumns = 7;
const animationRows = 5;
const gravity = 1.05;
// Matter.js 0.20 measures velocity in pixels per 1/60 s "step". Every speed
// below uses those units and is changed through setVelocity, so movement feels
// the same at 30, 60 or 120 frames per second.
const stepsPerSecond = 60;
const gravityPerStep = gravity * 0.001 * (1000 / 60) ** 2;
const playerWalkSpeed = 5.6;
const playerWalkAcceleration = 34;
const playerAirAcceleration = 16;
const jumpSpeed = 9.4;
const jetClimbAcceleration = 31;
const jetMaxRise = 9;
const mechsPerTeam = 4;
const roundLimit = 180;
const weapons = ["Grav Well", "Excavator", "Bulwark"];
const teamNames = ["Alpha", "Vector"];
const powerRange = 560;
const carveRadius = 74;
const raiseRadius = 92;
const shotSpeed = 14;
const shotLife = 2.4;
const shotAirFriction = 0.01;
const overheatLimit = 88;
const maxParticles = 900;
const CATEGORY_TERRAIN = 0x0001;
const CATEGORY_MECH = 0x0002;
const CATEGORY_SHOT = 0x0004;
const mechNames = [
  ["Nova Scout", "Bolt Buddy", "Rocket Pip", "Star Hopper"],
  ["Comet Cub", "Gear Gleam", "Moon Zippy", "Astro Sprout"]
];
const keys = new Set();
const pointer = { x: 0, y: 0, down: false, id: null };

let engine;
let terrainCanvas;
let terrainCtx;
let terrainAlpha;
let terrainDepthCanvas;
let columnBodies = [];
let terrainHeights = [];
let mechs = [];
let projectiles = [];
let impacts = [];
let particles = [];
let floaters = [];
let camera = { x: 0, y: 0 };
let selectedWeapon = 0;
let running = false;
let paused = false;
let lastTime = 0;
let match;
let mechSprites;
let mechAnimationAtlas;
let sceneTransition = 0;
let cameraShake = 0;
let damageFlash = 0;
let announcementVersion = 0;
let movesFadeTimer = 0;
let idleLoopRunning = false;
const particleSprites = new Map();
const tintedAtlases = new Map();

const difficultyMap = {
  easy: { aim: 0.55, fireDelay: 1500, aggression: 0.5, evade: 0.25, jet: 0.35 },
  normal: { aim: 0.78, fireDelay: 950, aggression: 0.75, evade: 0.55, jet: 0.65 },
  hard: { aim: 0.94, fireDelay: 620, aggression: 1, evade: 0.85, jet: 0.9 }
};

loadMechAnimationAtlas();

// ── Sound ─────────────────────────────────────────────────────────────────
// Every effect is synthesised with Web Audio, so the game ships no sound files.
const sound = (() => {
  let audio = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;
  try { muted = localStorage.getItem("mechaterra:muted") === "1"; } catch { /* private mode */ }
  const lastPlayed = {};

  function ensure() {
    if (!audio) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      audio = new AudioCtor();
      master = audio.createGain();
      master.gain.value = muted ? 0 : 0.42;
      master.connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }

  function noise() {
    if (!noiseBuffer) {
      noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function tone(type, from, to, duration, volume, delay = 0) {
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function hiss(filterType, from, to, duration, volume) {
    const start = audio.currentTime;
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = noise();
    filter.type = filterType;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration + 0.02);
  }

  // AI squads fire constantly; a short gate per effect keeps the mix clean.
  function gate(name, ms) {
    const now = performance.now();
    if (lastPlayed[name] && now - lastPlayed[name] < ms) return false;
    lastPlayed[name] = now;
    return true;
  }

  return {
    unlock: ensure,
    get muted() { return muted; },
    setMuted(value) {
      muted = value;
      try { localStorage.setItem("mechaterra:muted", muted ? "1" : "0"); } catch { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.42;
    },
    play(name, at = null) {
      if (muted || !audio || audio.state !== "running") return;
      let level = 1;
      if (at) {
        const cx = camera.x + window.innerWidth / 2;
        const cy = camera.y + window.innerHeight / 2;
        level = Math.max(0.12, 1 - Math.hypot(at.x - cx, at.y - cy) / 1500);
      }
      if (name === "shot" && gate(name, 45)) tone("square", 540, 170, 0.12, 0.09 * level);
      if (name === "boom" && gate(name, 50)) {
        hiss("lowpass", 1100, 90, 0.55, 0.5 * level);
        tone("sine", 95, 38, 0.45, 0.32 * level);
      }
      if (name === "carve" && gate(name, 60)) hiss("bandpass", 700, 180, 0.4, 0.35 * level);
      if (name === "raise" && gate(name, 60)) {
        tone("sine", 55, 150, 0.32, 0.3 * level);
        hiss("lowpass", 260, 120, 0.3, 0.22 * level);
      }
      if (name === "kill" && gate(name, 80)) {
        tone("square", 330, 55, 0.5, 0.12 * level);
        hiss("lowpass", 1600, 70, 0.8, 0.45 * level);
      }
      if (name === "hit" && gate(name, 70)) tone("triangle", 220, 110, 0.12, 0.16);
      if (name === "overheat" && gate(name, 500)) tone("square", 160, 120, 0.18, 0.08);
      if (name === "jump" && gate(name, 120)) tone("triangle", 180, 360, 0.12, 0.08 * level);
      if (name === "round") [392, 523, 659].forEach((freq, i) => tone("triangle", freq, freq, 0.18, 0.12, i * 0.11));
      if (name === "win") [523, 659, 784, 1046].forEach((freq, i) => tone("triangle", freq, freq, 0.24, 0.13, i * 0.13));
      if (name === "lose") [392, 330, 262].forEach((freq, i) => tone("triangle", freq, freq * 0.97, 0.28, 0.12, i * 0.16));
    }
  };
})();

function updateMuteButton() {
  muteButton.textContent = sound.muted ? "🔇" : "🔊";
  muteButton.setAttribute("aria-label", sound.muted ? "Turn sound on" : "Turn sound off");
  muteButton.setAttribute("aria-pressed", String(sound.muted));
}

function toggleMute() {
  sound.setMuted(!sound.muted);
  sound.unlock();
  updateMuteButton();
}

// ── Setup and round flow ──────────────────────────────────────────────────
function resize() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * scale);
  canvas.height = Math.floor(window.innerHeight * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (pointer.x === 0 && pointer.y === 0) {
    pointer.x = window.innerWidth / 2;
    pointer.y = window.innerHeight / 2;
  }
}

function showAnnouncement(kicker, title, duration = 1200) {
  const version = ++announcementVersion;
  announcementKicker.textContent = kicker;
  announcementTitle.textContent = title;
  announcement.classList.remove("hidden");
  window.setTimeout(() => {
    if (version === announcementVersion) announcement.classList.add("hidden");
  }, duration);
}

function selectWeapon(index) {
  selectedWeapon = (index + weapons.length) % weapons.length;
  weaponLabel.textContent = weapons[selectedWeapon];
  weaponButtons.forEach((button, buttonIndex) => button.classList.toggle("active", buttonIndex === selectedWeapon));
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  pointer.down = false;
  keys.clear();
  pauseButton.textContent = paused ? "▶" : "Ⅱ";
  pauseButton.setAttribute("aria-label", paused ? "Resume game" : "Pause game");
  movesPanel.classList.toggle("faded", !paused);
  if (paused) showAnnouncement("Systems on hold", "Paused", 60 * 60 * 1000);
  else {
    announcementVersion += 1;
    announcement.classList.add("hidden");
    lastTime = performance.now();
  }
}

function startMatch() {
  sound.unlock();
  const requestedTarget = Number(scoreTargetInput.value);
  match = {
    colors: [teamAColorInput.value, teamBColorInput.value],
    difficulty: difficultyMap[difficultyInput.value],
    target: Math.max(1, Math.min(mechsPerTeam, Number.isFinite(requestedTarget) ? requestedTarget : mechsPerTeam)),
    round: 1,
    roundWins: [0, 0],
    scores: [0, 0],
    timeLeft: roundLimit,
    suddenDeath: false,
    finished: false,
    stats: { shots: 0, damage: 0, eliminations: 0 }
  };
  setup.classList.add("hidden");
  resultPanel.classList.add("hidden");
  paused = false;
  pauseButton.textContent = "Ⅱ";
  pauseButton.setAttribute("aria-label", "Pause game");
  startRound();
}

function startRound() {
  engine = Engine.create({ gravity: { x: 0, y: gravity } });
  engine.positionIterations = 12;
  engine.velocityIterations = 10;
  engine.constraintIterations = 4;
  projectiles = [];
  impacts = [];
  particles = [];
  floaters = [];
  mechs = [];
  columnBodies = [];
  killFeed.replaceChildren();
  match.scores = [0, 0];
  match.timeLeft = roundLimit;
  match.suddenDeath = false;
  createTerrain();
  spawnMechs();
  running = true;
  lastTime = performance.now();
  statusLabel.textContent = "Round live";
  sceneTransition = 1;
  cameraShake = 0;
  damageFlash = 0;
  const player = mechs.find((mech) => mech.isPlayer);
  if (player) {
    camera.x = clampCameraX(player.body.position.x - window.innerWidth / 2);
    camera.y = clampCameraY(player.body.position.y - window.innerHeight / 2);
  }
  updateHud();
  showAnnouncement(`Round ${match.round}`, "Deploy!", 1200);
  sound.play("round");
  // The control strip covers the top of the battlefield, so it steps aside once
  // the round is under way and comes back whenever the game is paused.
  movesPanel.classList.remove("faded");
  window.clearTimeout(movesFadeTimer);
  movesFadeTimer = window.setTimeout(() => { if (!paused) movesPanel.classList.add("faded"); }, 7000);
  requestAnimationFrame(update);
}

// ── Terrain ───────────────────────────────────────────────────────────────
function createTerrain() {
  terrainCanvas = document.createElement("canvas");
  terrainCanvas.width = worldWidth;
  terrainCanvas.height = worldHeight;
  terrainCtx = terrainCanvas.getContext("2d", { willReadFrequently: true });
  terrainCtx.clearRect(0, 0, worldWidth, worldHeight);
  terrainHeights = [];

  const soilGradient = terrainCtx.createLinearGradient(0, 500, 0, worldHeight);
  soilGradient.addColorStop(0, "#6a5d37");
  soilGradient.addColorStop(0.38, "#3f3a24");
  soilGradient.addColorStop(1, "#211d12");
  terrainCtx.fillStyle = soilGradient;
  terrainCtx.beginPath();
  terrainCtx.moveTo(0, worldHeight);
  // A random phase per round gives every round its own hills.
  const phase = Math.random() * Math.PI * 2;
  for (let x = 0; x <= worldWidth; x += terrainStep) {
    const base = 870 + Math.sin(x * 0.006 + phase) * 105 + Math.sin(x * 0.017 + phase * 2) * 38;
    const ridge = Math.sin(x * 0.0017 + 3 + phase * 0.5) * 150;
    const y = Math.max(530, Math.min(1120, base + ridge));
    terrainHeights.push(y);
    terrainCtx.lineTo(x, y);
  }
  terrainCtx.lineTo(worldWidth, worldHeight);
  terrainCtx.closePath();
  terrainCtx.fill();

  // Cache alpha once and use direct array lookups for collision. Calling
  // getImageData for every individual terrain probe stalls the game badly.
  syncTerrainPixels();

  for (let i = 0; i < 46000; i++) {
    const x = Math.random() * worldWidth;
    const y = Math.random() * worldHeight;
    if (isTerrainPixel(x, y)) {
      const warm = 95 + Math.random() * 120;
      const mineral = Math.random() < 0.22;
      terrainCtx.fillStyle = mineral
        ? `rgba(${warm * 1.15}, ${warm * 0.95}, ${warm * 0.46}, ${0.12 + Math.random() * 0.18})`
        : `rgba(${warm * 0.78}, ${warm * 0.67}, ${warm * 0.38}, ${0.07 + Math.random() * 0.16})`;
      terrainCtx.fillRect(x, y, 1 + Math.random() * 7, 1 + Math.random() * 4);
    }
  }

  addTerrainStrata();
  // Speckles can poke a pixel or two above the hill line, so re-read the mask.
  syncTerrainPixels();

  // Derive spawn positions from the finished terrain texture.
  for (let i = 0; i < terrainHeights.length; i++) terrainHeights[i] = findTerrainTop(i * terrainStep);

  rebuildTerrainDepthCache();
  rebuildTerrainBodies(0, worldWidth);

  // A thick catch floor begins at the visible world edge. It is never rebuilt,
  // so no dynamic body can leave the map however much terrain is destroyed.
  World.add(engine.world, [
    Bodies.rectangle(worldWidth / 2, worldHeight + 40, worldWidth, 160, { isStatic: true, friction: 1, restitution: 0 }),
    Bodies.rectangle(-60, worldHeight / 2, 120, worldHeight, { isStatic: true }),
    Bodies.rectangle(worldWidth + 60, worldHeight / 2, 120, worldHeight, { isStatic: true })
  ]);
}

function addTerrainStrata() {
  terrainCtx.save();
  terrainCtx.globalCompositeOperation = "source-atop";
  for (let layer = 0; layer < 24; layer++) {
    const y = 560 + layer * 38 + Math.sin(layer * 1.3) * 18;
    terrainCtx.strokeStyle = layer % 3 === 0 ? "rgba(229, 196, 111, 0.11)" : "rgba(29, 24, 14, 0.18)";
    terrainCtx.lineWidth = 1 + Math.random() * 3;
    terrainCtx.beginPath();
    for (let x = 0; x <= worldWidth; x += 70) {
      const waveY = y + Math.sin(x * 0.009 + layer) * 12 + Math.sin(x * 0.027) * 5;
      if (x === 0) terrainCtx.moveTo(x, waveY);
      else terrainCtx.lineTo(x, waveY);
    }
    terrainCtx.stroke();
  }
  terrainCtx.restore();
}

function buildTerrainColumn(i) {
  const bodies = [];
  const x = i * terrainStep + terrainStep / 2;
  let segmentStart = null;
  for (let y = 0; y <= worldHeight; y += terrainScanStep) {
    const solid = y < worldHeight && isTerrainPixel(x, y);
    if (solid && segmentStart === null) segmentStart = y;
    if ((!solid || y >= worldHeight) && segmentStart !== null) {
      const h = y - segmentStart;
      if (h > terrainScanStep) {
        bodies.push(Bodies.rectangle(x, segmentStart + h / 2, terrainBodyWidth, h + 2, {
          isStatic: true,
          friction: 0.96,
          render: { visible: false }
        }));
      }
      segmentStart = null;
    }
  }
  return bodies;
}

// Rebuilds only the collision columns whose centre lies in [x0, x1]. A blast
// touches a dozen columns, so there is no need to rebuild all 233 of them.
function rebuildTerrainBodies(x0, x1) {
  const columns = Math.floor(worldWidth / terrainStep);
  const first = Math.max(0, Math.floor((x0 - terrainStep) / terrainStep));
  const last = Math.min(columns - 1, Math.ceil((x1 + terrainStep) / terrainStep));
  const removed = [];
  const added = [];
  for (let i = first; i <= last; i++) {
    if (columnBodies[i]) removed.push(...columnBodies[i]);
    columnBodies[i] = buildTerrainColumn(i);
    added.push(...columnBodies[i]);
  }
  if (removed.length) World.remove(engine.world, removed);
  if (added.length) World.add(engine.world, added);
}

// Everything that depends on the terrain picture, refreshed for one rectangle.
function terrainChanged(x0, y0, x1, y1) {
  syncTerrainPixels(x0, y0, x1, y1);
  rebuildTerrainDepthCache(x0, y0, x1, y1);
  rebuildTerrainBodies(x0, x1);
  refreshHeightsAround((x0 + x1) / 2, (x1 - x0) / 2 + terrainStep);
}

function spawnMechs() {
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < mechsPerTeam; i++) {
      const x = team === 0 ? 360 + i * 130 : worldWidth - 360 - i * 130;
      const y = sampleTerrainHeight(x) - 80;
      const body = Bodies.rectangle(x, y, 44, 64, {
        friction: 0.55,
        frictionAir: 0.025,
        restitution: 0.02,
        density: 0.004,
        // Mechs are self-balancing walkers; impacts can push them but cannot
        // topple their collision body onto its side.
        inertia: Infinity,
        collisionFilter: { category: CATEGORY_MECH, mask: CATEGORY_TERRAIN | CATEGORY_MECH }
      });
      Body.setAngle(body, 0);
      Body.setAngularVelocity(body, 0);
      World.add(engine.world, body);
      mechs.push({
        id: `${team}-${i}`,
        name: mechNames[team][i],
        team,
        body,
        health: 100,
        fuel: 100,
        heat: 0,
        cooldown: 0,
        firedAt: 0,
        hitAt: 0,
        jumpLock: 0,
        evadeLock: 0,
        facing: team === 0 ? 1 : -1,
        jetting: false,
        aiTimer: 0,
        targetX: x,
        isPlayer: team === 0 && i === 0,
        alive: true
      });
    }
  }
}

// ── Main loop ─────────────────────────────────────────────────────────────
function update(time) {
  if (!running) return;
  if (paused) {
    lastTime = time;
    render();
    requestAnimationFrame(update);
    return;
  }
  const realDt = Math.min((time - lastTime) / 1000, 0.25);
  const dt = Math.min(realDt, 0.033);
  lastTime = time;
  match.timeLeft -= realDt;
  sceneTransition = Math.max(0, sceneTransition - realDt * 0.9);
  cameraShake = Math.max(0, cameraShake - realDt * 18);
  damageFlash = Math.max(0, damageFlash - realDt * 2.8);

  handlePlayer(dt);
  handleAI(dt);
  updateProjectiles(dt);
  updateEnvironmentPowers(dt);
  updateParticles(dt);
  // Smaller physics steps prevent fast jetting/blast movement from tunnelling
  // through the narrow terrain columns.
  const substeps = Math.max(2, Math.min(5, Math.ceil(dt / (1 / 120))));
  for (let step = 0; step < substeps; step++) Engine.update(engine, (dt * 1000) / substeps);
  resolveTerrainPenetration();
  cleanupDead();
  updateRoundState();
  updateCamera(dt);
  updateHud();
  render();
  requestAnimationFrame(update);
}

function velocityOf(body) {
  return Body.getVelocity(body);
}

// Moves a body's horizontal speed toward `target` at no more than `rate`
// steps-per-second of change.
function steer(body, target, rate, dt) {
  const velocity = velocityOf(body);
  const change = Math.max(-rate * dt, Math.min(rate * dt, target - velocity.x));
  Body.setVelocity(body, { x: velocity.x + change, y: velocity.y });
}

function kick(body, dx, dy) {
  const velocity = velocityOf(body);
  Body.setVelocity(body, { x: velocity.x + dx, y: velocity.y + dy });
}

function tryJump(mech, speed = jumpSpeed) {
  if (mech.jumpLock > 0 || !isGrounded(mech.body)) return false;
  const velocity = velocityOf(mech.body);
  Body.setVelocity(mech.body, { x: velocity.x, y: Math.min(velocity.y, 0) - speed });
  mech.jumpLock = 0.32;
  return true;
}

function handlePlayer(dt) {
  const player = mechs.find((mech) => mech.isPlayer && mech.alive);
  if (!player) return;
  player.jetting = false;
  player.jumpLock = Math.max(0, player.jumpLock - dt);
  const grounded = isGrounded(player.body);
  const move = (keys.has("a") || keys.has("arrowleft") ? -1 : 0) + (keys.has("d") || keys.has("arrowright") ? 1 : 0);
  if (move) steer(player.body, move * playerWalkSpeed, grounded ? playerWalkAcceleration : playerAirAcceleration, dt);
  if ((keys.has("w") || keys.has(" ") || keys.has("arrowup")) && tryJump(player)) sound.play("jump");
  if (keys.has("shift")) useJetpack(player, dt, move);
  else player.fuel = Math.min(100, player.fuel + dt * (grounded ? 24 : 9));
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.heat = Math.max(0, player.heat - dt * 16);
  const aim = screenToWorld(pointer.x, pointer.y);
  if (Math.abs(aim.x - player.body.position.x) > 6) player.facing = Math.sign(aim.x - player.body.position.x);
  if (pointer.down && player.cooldown <= 0) {
    if (player.heat > overheatLimit) sound.play("overheat");
    else firePower(player, aim);
  }
}

function handleAI(dt) {
  for (const mech of mechs) {
    if (!mech.alive || mech.isPlayer) continue;
    mech.jetting = false;
    mech.cooldown = Math.max(0, mech.cooldown - dt);
    mech.jumpLock = Math.max(0, mech.jumpLock - dt);
    mech.evadeLock = Math.max(0, mech.evadeLock - dt);
    mech.heat = Math.max(0, mech.heat - dt * 16);
    mech.aiTimer -= dt;
    let target = null;
    let distance = Infinity;
    for (const candidate of mechs) {
      if (!candidate.alive || candidate.team === mech.team) continue;
      const d = Vector.magnitude(Vector.sub(candidate.body.position, mech.body.position));
      if (d < distance) {
        distance = d;
        target = candidate;
      }
    }
    if (!target) continue;
    const dx = target.body.position.x - mech.body.position.x;
    const dy = target.body.position.y - mech.body.position.y;
    const toward = Math.sign(dx) || mech.facing;
    mech.facing = toward;
    // Close in from far away, hold a fighting distance, and back off when an
    // enemy gets right on top of them.
    const gap = Math.abs(dx);
    const desired = gap > 330 ? toward : gap < 170 ? -toward : 0;
    const grounded = isGrounded(mech.body);
    const lookDirection = desired || toward;
    const wallAhead = isTerrainPixel(mech.body.position.x + lookDirection * 58, mech.body.position.y + 6);
    const pitAhead = !isTerrainPixel(mech.body.position.x + lookDirection * 86, mech.body.position.y + 72);
    const incoming = projectiles.some((projectile) => projectile.team !== mech.team && Vector.magnitude(Vector.sub(projectile.body.position, mech.body.position)) < 240);
    const walkSpeed = playerWalkSpeed * (0.28 + 0.22 * match.difficulty.aggression);
    steer(mech.body, desired * walkSpeed, grounded ? 18 : 8, dt);
    const jetChance = 1 - Math.exp(-match.difficulty.jet * 5 * dt);
    if (desired && (wallAhead || pitAhead || dy < -100 || incoming) && mech.fuel > 8 && Math.random() < jetChance) {
      useJetpack(mech, dt, desired);
    } else {
      mech.fuel = Math.min(100, mech.fuel + dt * (grounded ? 22 : 8));
    }
    if (desired && (wallAhead || pitAhead)) tryJump(mech);
    const evadeChance = 1 - Math.exp(-match.difficulty.evade * 4 * dt);
    if (incoming && mech.evadeLock <= 0 && Math.random() < evadeChance) {
      kick(mech.body, -toward * 2.4, grounded ? -6 : -2);
      mech.evadeLock = 0.6;
    }
    if (distance < 720 && mech.cooldown <= 0 && mech.heat <= overheatLimit) {
      const noise = (1 - match.difficulty.aim) * 360;
      const weapon = chooseAIWeapon(mech, target, wallAhead);
      const aimPoint = {
        x: target.body.position.x + (Math.random() - 0.5) * noise,
        y: target.body.position.y + (Math.random() - 0.5) * noise
      };
      firePower(mech, weapon === 0 ? leadShot(mech, aimPoint) : aimPoint, weapon);
      mech.cooldown = match.difficulty.fireDelay / 1000;
    }
    if (Math.random() < dt * 0.28) tryJump(mech, jumpSpeed * 0.7);
  }
}

// Grav Well orbs fall, so aiming straight at a target lands short. The AI aims
// above it by the drop the orb will have picked up on the way.
function leadShot(mech, point) {
  const origin = shotOrigin(mech);
  const steps = Math.min(shotLife * stepsPerSecond, Math.hypot(point.x - origin.x, point.y - origin.y) / shotSpeed);
  return { x: point.x, y: point.y - 0.5 * gravityPerStep * steps * steps * match.difficulty.aim };
}

function useJetpack(mech, dt, direction) {
  if (mech.fuel <= 0) return;
  const velocity = velocityOf(mech.body);
  // Falling mechs get extra thrust so a jet burn can catch a long drop.
  const climb = velocity.y > 0 ? jetClimbAcceleration * 1.4 : jetClimbAcceleration;
  Body.setVelocity(mech.body, {
    x: velocity.x + direction * 10 * dt,
    y: Math.max(-jetMaxRise, velocity.y - climb * dt)
  });
  mech.fuel = Math.max(0, mech.fuel - dt * 22);
  mech.jetting = true;
  spawnJetParticles(mech);
}

function chooseAIWeapon(mech, target, wallAhead) {
  if (wallAhead) return 1;
  if (target.body.position.y < mech.body.position.y - 80) return 0;
  if (Math.random() < 0.16) return 2;
  return 0;
}

function shotOrigin(mech) {
  return Vector.add(mech.body.position, { x: 0, y: -34 });
}

// Excavator and Bulwark reach only so far: a target beyond powerRange is pulled
// back along the aim line to the edge of the range.
function clampToRange(origin, target) {
  const offset = Vector.sub(target, origin);
  const length = Vector.magnitude(offset);
  if (length <= powerRange) return { x: target.x, y: target.y, clamped: false };
  const scaled = Vector.add(origin, Vector.mult(offset, powerRange / length));
  return { x: scaled.x, y: scaled.y, clamped: true };
}

function firePower(mech, target, weaponOverride = null) {
  if (mech.heat > overheatLimit) return;
  const origin = shotOrigin(mech);
  const direction = Vector.normalise(Vector.sub(target, origin));
  const type = weaponOverride ?? selectedWeapon;
  if (type === 0) {
    const body = Bodies.circle(origin.x, origin.y, 10, {
      frictionAir: shotAirFriction,
      restitution: 0.2,
      collisionFilter: { category: CATEGORY_SHOT, mask: CATEGORY_TERRAIN }
    });
    Body.setVelocity(body, Vector.mult(direction, shotSpeed));
    World.add(engine.world, body);
    projectiles.push({ body, team: mech.team, type, life: shotLife, owner: mech });
    spawnMuzzleParticles(origin.x, origin.y, direction, match.colors[mech.team]);
    sound.play("shot", origin);
  } else if (type === 1) {
    const point = clampToRange(origin, target);
    carveTerrain(point.x, point.y, carveRadius);
    blast(point.x, point.y, 130, 3.4, mech.team, mech);
    spawnDust(point.x, point.y, 52, 1.2);
    sound.play("carve", point);
  } else {
    const point = clampToRange(origin, target);
    raiseTerrain(point.x, point.y, raiseRadius);
    spawnDust(point.x, point.y, 38, 0.7);
    sound.play("raise", point);
  }
  if (mech.isPlayer) match.stats.shots += 1;
  mech.cooldown = 0.35;
  mech.firedAt = performance.now();
  mech.heat += 18;
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const projectile = projectiles[i];
    projectile.life -= dt;
    const position = projectile.body.position;
    const terrainHit = isTerrainPixel(position.x, position.y);
    const mechHit = Query.collides(projectile.body, mechs.filter((mech) => mech.alive && mech.team !== projectile.team).map((mech) => mech.body)).length > 0;
    if (projectile.life <= 0 || terrainHit || mechHit) {
      carveTerrain(position.x, position.y, 96);
      blast(position.x, position.y, 190, 5.2, projectile.team, projectile.owner);
      impacts.push({ x: position.x, y: position.y, r: 10, life: 0.55 });
      spawnExplosion(position.x, position.y);
      sound.play("boom", position);
      World.remove(engine.world, projectile.body);
      projectiles.splice(i, 1);
    }
  }
}

function updateEnvironmentPowers(dt) {
  for (const mech of mechs) {
    if (!mech.alive) continue;
    if (mech.body.position.y > worldHeight + 200) killMech(mech, 1 - mech.team, null, "fell off the map");
    mech.health -= Math.max(0, mech.heat - 92) * dt * 0.2;
    if (mech.health <= 0) killMech(mech, 1 - mech.team, null, "overheated");
  }
  impacts = impacts.filter((impact) => {
    impact.life -= dt;
    impact.r += dt * 350;
    return impact.life > 0;
  });
  floaters = floaters.filter((floater) => {
    floater.life -= dt;
    floater.y -= 46 * dt;
    return floater.life > 0;
  });
}

function resolveTerrainPenetration() {
  for (const mech of mechs) {
    if (!mech.alive) continue;
    Body.setAngle(mech.body, 0);
    Body.setAngularVelocity(mech.body, 0);
    const position = mech.body.position;
    const halfHeight = 34;
    const footY = position.y + halfHeight;
    const leftFootSolid = isTerrainPixel(position.x - 16, footY);
    const centerFootSolid = isTerrainPixel(position.x, footY);
    const rightFootSolid = isTerrainPixel(position.x + 16, footY);
    const coreBuried = isTerrainPixel(position.x, position.y);
    const velocity = velocityOf(mech.body);

    // Last-resort world-floor clamp. Matter's static floor handles normal contact;
    // this guard makes the invariant absolute after extreme explosion impulses.
    if (position.y + halfHeight > worldHeight) {
      Body.setPosition(mech.body, { x: position.x, y: worldHeight - halfHeight });
      Body.setVelocity(mech.body, { x: velocity.x * 0.85, y: Math.min(0, velocity.y) });
      continue;
    }

    if (!leftFootSolid && !centerFootSolid && !rightFootSolid && !coreBuried) continue;

    for (let y = Math.floor(footY); y > 0; y -= 2) {
      const clear =
        !isTerrainPixel(position.x - 18, y) &&
        !isTerrainPixel(position.x, y) &&
        !isTerrainPixel(position.x + 18, y);
      const floor =
        isTerrainPixel(position.x - 18, y + 8) ||
        isTerrainPixel(position.x, y + 8) ||
        isTerrainPixel(position.x + 18, y + 8);

      if (clear && floor) {
        Body.setPosition(mech.body, { x: position.x, y: y - halfHeight });
        if (velocity.y > 0) Body.setVelocity(mech.body, { x: velocity.x, y: 0 });
        break;
      }
    }
  }
}

function updateParticles(dt) {
  particles = particles.filter((particle) => {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - particle.drag * dt;
    particle.vy += particle.gravity * dt;
    particle.radius += particle.grow * dt;
    return particle.life > 0;
  });
  if (particles.length > maxParticles) particles.splice(0, particles.length - maxParticles);
}

// `push` is a speed (pixels per step) given to a mech at the centre of the blast,
// fading to nothing at its edge, with a little lift so hits pop mechs upward.
function blast(x, y, radius, push, team, owner = null) {
  cameraShake = Math.max(cameraShake, radius / 22);
  for (const mech of mechs) {
    if (!mech.alive || mech.team === team) continue;
    const offset = Vector.sub(mech.body.position, { x, y });
    const distance = Math.max(1, Vector.magnitude(offset));
    if (distance < radius) {
      const amount = (1 - distance / radius);
      const away = Vector.normalise(offset);
      kick(mech.body, away.x * push * amount, (away.y - 0.6) * push * amount);
      const damage = amount * 38;
      mech.health -= damage;
      mech.hitAt = performance.now();
      floaters.push({
        x: mech.body.position.x + (Math.random() - 0.5) * 20,
        y: mech.body.position.y - 96,
        text: `-${Math.max(1, Math.round(damage))}`,
        color: match.colors[team],
        life: 0.9,
        maxLife: 0.9
      });
      if (owner?.isPlayer) {
        match.stats.damage += Math.min(damage, Math.max(0, mech.health + damage));
        sound.play("hit");
      }
      if (mech.isPlayer) damageFlash = Math.max(damageFlash, amount * 0.68);
      if (mech.health <= 0) killMech(mech, team, owner);
    }
  }
}

function killMech(mech, scoringTeam, killer = null, reason = "") {
  if (!mech.alive) return;
  const wasPlayer = mech.isPlayer;
  mech.alive = false;
  mech.isPlayer = false;
  match.scores[scoringTeam] += 1;
  if (killer?.isPlayer) match.stats.eliminations += 1;
  World.remove(engine.world, mech.body);
  impacts.push({ x: mech.body.position.x, y: mech.body.position.y, r: 20, life: 0.8 });
  spawnExplosion(mech.body.position.x, mech.body.position.y);
  cameraShake = Math.max(cameraShake, 16);
  sound.play("kill", mech.body.position);
  addKillFeed(mech, killer, reason);

  if (wasPlayer) {
    const replacement = mechs.find((candidate) => candidate.alive && candidate.team === 0);
    if (replacement) {
      replacement.isPlayer = true;
      showAnnouncement("Mech lost", `Control: ${replacement.name}`, 1100);
    }
  }
}

function addKillFeed(victim, killer, reason) {
  const item = document.createElement("li");
  const swatch = (team, name) => {
    const span = document.createElement("span");
    span.textContent = name;
    span.style.color = readableTeamColor(match.colors[team]);
    return span;
  };
  if (killer) {
    item.append(swatch(killer.team, killer.name), document.createTextNode(" ✕ "), swatch(victim.team, victim.name));
  } else {
    item.append(swatch(victim.team, victim.name), document.createTextNode(` ${reason || "was destroyed"}`));
  }
  killFeed.prepend(item);
  while (killFeed.children.length > 4) killFeed.lastElementChild.remove();
  window.setTimeout(() => item.classList.add("gone"), 4200);
  window.setTimeout(() => item.remove(), 4700);
}

function cleanupDead() {
  mechs = mechs.filter((mech) => mech.alive);
}

function updateRoundState() {
  const aliveTeams = [0, 1].map((team) => mechs.some((mech) => mech.alive && mech.team === team));
  const winnerByScore = match.scores.findIndex((score) => score >= match.target);
  let winner = winnerByScore;
  if (winner < 0 && aliveTeams.filter(Boolean).length === 1) winner = aliveTeams[0] ? 0 : 1;
  if (winner < 0 && match.timeLeft <= 0) {
    const health = [0, 1].map((team) => mechs
      .filter((mech) => mech.alive && mech.team === team)
      .reduce((sum, mech) => sum + Math.max(0, mech.health), 0));
    if (health[0] !== health[1]) winner = health[0] > health[1] ? 0 : 1;
    else {
      match.timeLeft = 15;
      match.suddenDeath = true;
    }
  }
  if (winner >= 0) {
    match.roundWins[winner] += 1;
    running = false;
    pointer.down = false;
    if (match.roundWins[winner] >= 2) {
      statusLabel.textContent = `Team ${teamNames[winner]} wins the match`;
      showAnnouncement("Match complete", `${teamNames[winner]} victorious`, 2400);
      sound.play(winner === 0 ? "win" : "lose");
      window.setTimeout(() => showResult(winner), 1600);
    } else {
      match.round += 1;
      statusLabel.textContent = `Team ${teamNames[winner]} wins the round`;
      showAnnouncement(`Team ${teamNames[winner]}`, "Round secured", 1250);
      sound.play(winner === 0 ? "win" : "lose");
      setTimeout(startRound, 1400);
    }
  }
  roundLabel.textContent = `Round ${match.round} | ${match.roundWins[0]}-${match.roundWins[1]}`;
  scoreLabel.textContent = `${match.scores[0]} - ${match.scores[1]}`;
}

function showResult(winner) {
  const { shots, damage, eliminations } = match.stats;
  resultPanel.querySelector("strong").textContent = winner === 0 ? "Victory — Team Alpha takes the match" : "Defeat — Team Vector takes the match";
  resultPanel.querySelector("p").textContent =
    `Rounds ${match.roundWins[0]}–${match.roundWins[1]}. You fired ${shots} power${shots === 1 ? "" : "s"}, ` +
    `dealt ${Math.round(damage)} damage and scored ${eliminations} elimination${eliminations === 1 ? "" : "s"}.`;
  resultPanel.classList.remove("hidden");
  setup.classList.remove("hidden");
  startButton.textContent = "Deploy again";
  startRenderIdle();
}

function updateHud() {
  const secondsLeft = Math.max(0, Math.ceil(match.timeLeft));
  timeLabel.textContent = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;
  timeLabel.classList.toggle("danger", secondsLeft <= 15);
  weaponLabel.textContent = weapons[selectedWeapon];
  weaponButtons.forEach((button, index) => button.classList.toggle("active", index === selectedWeapon));
  const player = mechs.find((mech) => mech.isPlayer && mech.alive);
  if (player) {
    healthFill.style.transform = `scaleX(${Math.max(0, player.health / 100)})`;
    fuelFill.style.transform = `scaleX(${Math.max(0, player.fuel / 100)})`;
    heatFill.style.transform = `scaleX(${Math.min(1, player.heat / 106)})`;
  }
  const overheated = Boolean(player && player.heat > overheatLimit);
  heatMeter.classList.toggle("hot", overheated);
  if (running) {
    statusLabel.textContent = paused
      ? "Battle paused"
      : overheated
        ? "Overheated — cooling"
        : match.suddenDeath ? "Sudden death" : "Round live";
  }
}

function clampCameraX(x) {
  return Math.max(0, Math.min(worldWidth - window.innerWidth, x));
}

function clampCameraY(y) {
  return Math.max(0, Math.min(worldHeight - window.innerHeight, y));
}

function updateCamera(dt) {
  const player = mechs.find((mech) => mech.isPlayer && mech.alive);
  const focus = player ? player.body.position : { x: worldWidth / 2, y: 700 };
  // Look a little toward the reticle so you can see where you are aiming.
  const lookX = (pointer.x - window.innerWidth / 2) * 0.18;
  const lookY = (pointer.y - window.innerHeight / 2) * 0.12;
  const targetX = focus.x - window.innerWidth / 2 + (player ? lookX : 0);
  const targetY = focus.y - window.innerHeight / 2 + (player ? lookY : 0);
  camera.x += (targetX - camera.x) * Math.min(1, dt * 5);
  camera.y += (targetY - camera.y) * Math.min(1, dt * 5);
  camera.x = clampCameraX(camera.x);
  camera.y = clampCameraY(camera.y);
}

// ── Rendering ─────────────────────────────────────────────────────────────
function render() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  ctx.fillStyle = "#111713";
  ctx.fillRect(0, 0, width, height);
  drawSky(width, height);
  ctx.save();
  const shakeX = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake : 0;
  const shakeY = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake * 0.65 : 0;
  ctx.translate(-camera.x + shakeX, -camera.y + shakeY);
  drawTerrainDepth(width, height);
  drawTerrain(width, height);
  drawAimGuide();
  for (const projectile of projectiles) drawProjectile(projectile);
  for (const particle of particles) drawParticle(particle);
  for (const mech of mechs) if (mech.alive) drawMech(mech);
  for (const impact of impacts) drawImpact(impact);
  for (const floater of floaters) drawFloater(floater);
  ctx.restore();
  drawMinimap(width, height);
  drawOffscreenMarkers(width, height);
  drawCombatOverlay(width, height);
  drawSceneTransition(width, height);
}

function drawCombatOverlay(width, height) {
  if (!running) return;
  const player = mechs.find((mech) => mech.isPlayer && mech.alive);
  const hot = player && player.heat > overheatLimit;
  const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
  ctx.save();
  ctx.translate(pointer.x, pointer.y);
  ctx.strokeStyle = hot ? "rgba(255, 112, 84, 0.95)" : "rgba(241, 226, 173, 0.9)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 10 * pulse, 0, Math.PI * 2);
  ctx.moveTo(-18, 0); ctx.lineTo(-7, 0);
  ctx.moveTo(18, 0); ctx.lineTo(7, 0);
  ctx.moveTo(0, -18); ctx.lineTo(0, -7);
  ctx.moveTo(0, 18); ctx.lineTo(0, 7);
  ctx.stroke();
  // A ring around the reticle fills back up as the weapon cools down.
  if (player && player.cooldown > 0) {
    ctx.strokeStyle = "rgba(241, 226, 173, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.cooldown / 0.35));
    ctx.stroke();
  }
  ctx.restore();

  if (damageFlash > 0) {
    const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.18, width / 2, height / 2, height * 0.78);
    vignette.addColorStop(0, "rgba(170, 28, 18, 0)");
    vignette.addColorStop(1, `rgba(170, 28, 18, ${damageFlash})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  if (paused) {
    ctx.fillStyle = "rgba(3, 5, 4, 0.7)";
    ctx.fillRect(0, 0, width, height);
  }
}

// Shows where the selected power will land: the Grav Well's falling arc, or the
// reach and footprint of Excavator and Bulwark.
function drawAimGuide() {
  if (!running || paused) return;
  const player = mechs.find((mech) => mech.isPlayer && mech.alive);
  if (!player) return;
  const origin = shotOrigin(player);
  const aim = screenToWorld(pointer.x, pointer.y);
  const color = match.colors[player.team];
  ctx.save();
  if (selectedWeapon === 0) {
    const direction = Vector.normalise(Vector.sub(aim, origin));
    let x = origin.x;
    let y = origin.y;
    let vx = direction.x * shotSpeed;
    let vy = direction.y * shotSpeed;
    const steps = 66;
    let hit = false;
    ctx.fillStyle = colorToRgba(color, 0.85);
    for (let step = 1; step <= steps; step++) {
      vx *= 1 - shotAirFriction;
      vy = vy * (1 - shotAirFriction) + gravityPerStep;
      x += vx;
      y += vy;
      if (isTerrainPixel(x, y) || y > worldHeight) { hit = true; break; }
      if (step % 3 === 0) {
        ctx.globalAlpha = 0.9 * (1 - step / (steps + 8));
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (hit) {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = colorToRgba(color, 0.9);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(x, y, 34, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    const point = clampToRange(origin, aim);
    ctx.setLineDash([8, 10]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(241, 226, 173, 0.22)";
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, powerRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = point.clamped ? "rgba(255, 150, 110, 0.9)" : colorToRgba(color, 0.9);
    ctx.fillStyle = colorToRgba(color, 0.12);
    ctx.beginPath();
    if (selectedWeapon === 1) ctx.arc(point.x, point.y, carveRadius * 0.8, 0, Math.PI * 2);
    else {
      ctx.arc(point.x, point.y + 44, raiseRadius, Math.PI, Math.PI * 2);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSky(width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#25312b");
  gradient.addColorStop(0.48, "#354036");
  gradient.addColorStop(1, "#171a13");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "rgba(239, 224, 172, 0.11)";
  for (let i = 0; i < 42; i++) ctx.fillRect((i * 193 - camera.x * 0.12) % width, 90 + Math.sin(i) * 70, 120, 1);
  ctx.fillStyle = "rgba(112, 154, 132, 0.08)";
  ctx.fillRect(0, 0, width, height);

  drawRetroParallax(width, height);

  // Perspective horizon and distant silhouettes sell depth while keeping the
  // deterministic side-on combat plane readable.
  const horizon = height * 0.57;
  ctx.save();
  ctx.translate(-((camera.x * 0.08) % 420), 0);
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = `rgba(${35 + layer * 10}, ${44 + layer * 12}, ${38 + layer * 8}, ${0.42 - layer * 0.08})`;
    ctx.beginPath();
    ctx.moveTo(-500, height);
    for (let x = -500; x < width + 900; x += 210) {
      const peak = horizon - 45 - layer * 28 + Math.sin(x * 0.011 + layer) * 35;
      ctx.lineTo(x, peak);
      ctx.lineTo(x + 105, horizon + 42 + layer * 18);
    }
    ctx.lineTo(width + 900, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(213, 224, 192, 0.075)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const y = horizon + Math.pow(t, 2.15) * (height - horizon);
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  for (let x = -width; x <= width * 2; x += 110) {
    ctx.moveTo(width / 2, horizon);
    ctx.lineTo(x - ((camera.x * 0.15) % 110), height);
  }
  ctx.stroke();
}

function drawRetroParallax(width, height) {
  const time = performance.now() * 0.001;
  const horizon = height * 0.57;
  ctx.save();

  // Pixel sun with animated scan bands.
  const sunX = width * 0.78 - camera.x * 0.018;
  const sunY = height * 0.24;
  const sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 92);
  sun.addColorStop(0, "rgba(255,245,179,0.95)");
  sun.addColorStop(0.46, "rgba(231,154,91,0.62)");
  sun.addColorStop(1, "rgba(231,154,91,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
  ctx.fillStyle = "rgba(255,225,142,0.72)";
  for (let y = -54; y <= 54; y += 10) {
    const half = Math.sqrt(Math.max(0, 58 * 58 - y * y));
    ctx.fillRect(Math.round(sunX - half), Math.round(sunY + y), Math.round(half * 2), 5);
  }

  // Three looping, stepped silhouette layers evoke 16-bit platformer scenery.
  const layers = [
    { speed: 0.07, base: horizon + 12, step: 190, color: "rgba(31,45,48,0.72)", height: 95 },
    { speed: 0.14, base: horizon + 76, step: 132, color: "rgba(39,61,50,0.82)", height: 64 },
    { speed: 0.25, base: horizon + 128, step: 86, color: "rgba(44,72,49,0.9)", height: 42 }
  ];
  for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
    const layer = layers[layerIndex];
    const offset = -((camera.x * layer.speed + time * (5 + layerIndex * 3)) % layer.step);
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-layer.step, height);
    for (let x = offset - layer.step; x < width + layer.step; x += layer.step) {
      const variation = ((Math.floor((x - offset) / layer.step) * 37 + layerIndex * 19) % 31) - 15;
      ctx.lineTo(Math.round(x), Math.round(layer.base));
      ctx.lineTo(Math.round(x + layer.step * 0.22), Math.round(layer.base - layer.height - variation));
      ctx.lineTo(Math.round(x + layer.step * 0.52), Math.round(layer.base - layer.height * 0.55));
      ctx.lineTo(Math.round(x + layer.step * 0.75), Math.round(layer.base - layer.height * 0.82 + variation));
      ctx.lineTo(Math.round(x + layer.step), Math.round(layer.base));
    }
    ctx.lineTo(width + layer.step, height);
    ctx.closePath();
    ctx.fill();
  }

  // Fast foreground flecks add motion when the camera travels.
  ctx.fillStyle = "rgba(171,205,140,0.2)";
  for (let i = 0; i < 38; i++) {
    const x = ((i * 173 - camera.x * 0.38 - time * 9) % (width + 80) + width + 80) % (width + 80) - 40;
    const y = horizon + 55 + ((i * 47) % Math.max(80, height - horizon - 70));
    ctx.fillRect(Math.round(x), Math.round(y), 12 + (i % 4) * 7, 2);
  }
  ctx.restore();
}

// The world is 4200 × 1500 but the screen shows a fraction of it, so the big
// terrain layers are copied only for the part the camera can see.
function viewRect(width, height, pad = 0) {
  const x = Math.max(0, Math.floor(camera.x - pad));
  const y = Math.max(0, Math.floor(camera.y - pad));
  return {
    x,
    y,
    w: Math.min(worldWidth + terrainDepth, Math.ceil(camera.x + width + pad)) - x,
    h: Math.min(worldHeight + terrainDepth, Math.ceil(camera.y + height + pad)) - y
  };
}

function drawTerrainDepth(width, height) {
  if (!terrainDepthCanvas) return;
  const view = viewRect(width, height, 24);
  if (view.w > 0 && view.h > 0) ctx.drawImage(terrainDepthCanvas, view.x, view.y, view.w, view.h, view.x, view.y, view.w, view.h);
}

function rebuildTerrainDepthCache(x0 = null, y0 = 0, x1 = 0, y1 = 0) {
  if (!terrainCanvas) return;
  const cacheWidth = worldWidth + terrainDepth;
  const cacheHeight = worldHeight + terrainDepth;
  if (!terrainDepthCanvas) {
    terrainDepthCanvas = document.createElement("canvas");
    terrainDepthCanvas.width = cacheWidth;
    terrainDepthCanvas.height = cacheHeight;
  }
  // Each depth copy is the terrain shifted right and up, so a change at
  // (x0..x1, y0..y1) shows up to terrainDepth pixels to the right and above.
  const full = x0 === null;
  const left = full ? 0 : Math.max(0, Math.floor(x0) - 2);
  const top = full ? 0 : Math.max(0, Math.floor(y0 - terrainDepth * 0.32) - 2);
  const right = full ? cacheWidth : Math.min(cacheWidth, Math.ceil(x1 + terrainDepth * 0.72) + 2);
  const bottom = full ? cacheHeight : Math.min(cacheHeight, Math.ceil(y1) + 2);
  const depthCtx = terrainDepthCanvas.getContext("2d");
  depthCtx.save();
  depthCtx.beginPath();
  depthCtx.rect(left, top, right - left, bottom - top);
  depthCtx.clip();
  depthCtx.clearRect(left, top, right - left, bottom - top);
  depthCtx.globalAlpha = 0.9;
  for (let depth = terrainDepth; depth >= 8; depth -= 8) {
    depthCtx.drawImage(terrainCanvas, depth * 0.72, -depth * 0.32);
  }
  depthCtx.globalCompositeOperation = "source-atop";
  depthCtx.globalAlpha = 1;
  depthCtx.fillStyle = "rgba(7, 9, 7, 0.36)";
  depthCtx.fillRect(left, top, right - left, bottom - top);
  depthCtx.restore();
}

function drawTerrain(width, height) {
  const view = viewRect(width, height, 8);
  const w = Math.min(worldWidth - view.x, view.w);
  const h = Math.min(worldHeight - view.y, view.h);
  if (w > 0 && h > 0) ctx.drawImage(terrainCanvas, view.x, view.y, w, h, view.x, view.y, w, h);
  ctx.globalCompositeOperation = "overlay";
  const light = ctx.createLinearGradient(0, 420, 0, worldHeight);
  light.addColorStop(0, "rgba(226, 197, 121, 0.26)");
  light.addColorStop(0.48, "rgba(108, 142, 102, 0.16)");
  light.addColorStop(1, "rgba(0, 0, 0, 0.34)");
  ctx.fillStyle = light;
  ctx.fillRect(view.x, view.y, view.w, view.h);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "rgba(235, 219, 172, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const firstX = Math.max(0, Math.floor((view.x - 120) / 120) * 120);
  for (let x = firstX; x < Math.min(worldWidth, view.x + view.w + 120); x += 120) {
    const y = sampleTerrainHeight(x);
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x + 60, sampleTerrainHeight(x + 60) + 5);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
  ctx.fillRect(view.x, worldHeight - 72, view.w, 72);
}

function drawMech(mech) {
  const { x, y } = mech.body.position;
  const angle = mech.body.angle;
  drawGroundShadow(mech, x, y);
  if (mech.isPlayer) drawPlayerBeacon(mech, x, y);
  const hurt = performance.now() - mech.hitAt < 120;
  if (mechAnimationAtlas?.ready) {
    const action = getMechAction(mech);
    const frame = getAnimationFrame(mech, action);
    const sx = frame * mechAnimationAtlas.cellWidth;
    const sy = action * mechAnimationAtlas.cellHeight;
    const atlas = teamAtlas(mech.team);

    ctx.save();
    ctx.translate(x, y - 8);
    ctx.rotate(angle * 0.25);
    ctx.scale(mech.facing, 1);
    drawTeamAura(mech, 0, 58);
    drawSpriteDepth(mechAnimationAtlas.silhouette, sx, sy, mechAnimationAtlas.cellWidth, mechAnimationAtlas.cellHeight, -46, -72, 92, 118);
    ctx.drawImage(atlas, sx, sy, mechAnimationAtlas.cellWidth, mechAnimationAtlas.cellHeight, -46, -72, 92, 118);
    if (hurt) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.55;
      ctx.drawImage(atlas, sx, sy, mechAnimationAtlas.cellWidth, mechAnimationAtlas.cellHeight, -46, -72, 92, 118);
    }
    ctx.restore();
    drawMechBars(mech, x, y);
    return;
  }

  if (mechSprites?.ready) {
    const spriteIndex = mech.team === 0 ? mech.id.endsWith("-0") ? 0 : (Number(mech.id.split("-")[1]) % 4) : 4 + (Number(mech.id.split("-")[1]) % 4);
    const sx = (spriteIndex % spriteColumns) * mechSprites.cellWidth;
    const sy = Math.floor(spriteIndex / spriteColumns) * mechSprites.cellHeight;

    ctx.save();
    ctx.translate(x, y - 10);
    ctx.rotate(angle * 0.35);
    ctx.scale(mech.facing, 1);
    drawTeamAura(mech, 0, 58);
    drawSpriteDepth(mechSprites.silhouette, sx, sy, mechSprites.cellWidth, mechSprites.cellHeight, -42, -70, 84, 112);
    ctx.drawImage(mechSprites.canvas, sx, sy, mechSprites.cellWidth, mechSprites.cellHeight, -42, -70, 84, 112);
    ctx.restore();
    drawMechBars(mech, x, y);
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = darken(match.colors[mech.team], 0.35);
  ctx.fillRect(-20, -26, 40, 50);
  ctx.fillStyle = match.colors[mech.team];
  ctx.fillRect(-15, -34, 30, 18);
  ctx.fillStyle = "#1a1d1a";
  ctx.fillRect(-24, 6, 14, 38);
  ctx.fillRect(10, 6, 14, 38);
  ctx.fillStyle = "rgba(235, 225, 182, 0.75)";
  ctx.fillRect(-9, -29, 18, 4);
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(-18, -12, 36, 3);
  ctx.fillStyle = "rgba(190, 220, 226, 0.42)";
  ctx.fillRect(-8, 24, 16, 10);
  ctx.restore();

  drawMechBars(mech, x, y);
}

// The extruded "3D" back of each sprite: a pre-darkened copy drawn a few times,
// offset up and to the right (cheaper than a live canvas filter every frame).
function drawSpriteDepth(silhouette, sx, sy, sw, sh, dx, dy, dw, dh) {
  if (!silhouette) return;
  ctx.save();
  ctx.globalAlpha = 0.2;
  for (let depth = 7; depth >= 2; depth -= 2) {
    ctx.drawImage(silhouette, sx, sy, sw, sh, dx + depth, dy - depth * 0.35, dw, dh);
  }
  ctx.restore();
}

function drawPlayerBeacon(mech, x, y) {
  const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.08;
  ctx.save();
  ctx.strokeStyle = match.colors[mech.team];
  ctx.fillStyle = "rgba(5, 8, 6, 0.88)";
  ctx.lineWidth = 3;
  ctx.shadowColor = match.colors[mech.team];
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.ellipse(x, y + 48, 48 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  // A small "YOU" chevron above the name tag.
  ctx.shadowBlur = 0;
  ctx.fillStyle = match.colors[mech.team];
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 118);
  ctx.lineTo(x + 7, y - 118);
  ctx.lineTo(x, y - 109);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGroundShadow(mech, x, y) {
  let floorY = y + 36;
  for (let scan = Math.floor(y + 34); scan < Math.min(worldHeight, y + 190); scan += 4) {
    if (isTerrainPixel(x, scan)) {
      floorY = scan;
      break;
    }
  }
  const distance = Math.max(0, floorY - (y + 34));
  ctx.save();
  ctx.globalAlpha = Math.max(0.1, 0.46 - distance / 380);
  ctx.fillStyle = "#030403";
  ctx.beginPath();
  ctx.ellipse(x + 12, floorY + 5, Math.max(14, 38 - distance * 0.08), 9, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getMechAction(mech) {
  const speed = Math.abs(velocityOf(mech.body).x);
  const recentlyFired = performance.now() - mech.firedAt < 260;
  if (mech.jetting) return 3;
  if (recentlyFired && speed > 1.6) return 4;
  if (recentlyFired) return 2;
  if (speed > 1.6) return 1;
  return 0;
}

function getAnimationFrame(mech, action) {
  const speed = Math.max(1, Math.abs(velocityOf(mech.body).x) * 0.6);
  const rate = action === 0 ? 5 : action === 2 ? 14 : 9 + speed * 1.4;
  const phase = Number(mech.id.split("-")[1]) * 0.17;
  return Math.floor((performance.now() / 1000 + phase) * rate) % animationColumns;
}

function drawTeamAura(mech, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = match.colors[mech.team];
  ctx.lineWidth = 3;
  ctx.shadowColor = match.colors[mech.team];
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Outlined text is one of the slowest things a canvas draws, so each name tag
// is drawn once into its own small canvas and copied from then on.
const nameTags = new Map();
function nameTag(name) {
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const key = `${name}@${scale}`;
  let tag = nameTags.get(key);
  if (!tag) {
    const font = "800 12px Inter, ui-sans-serif, sans-serif";
    ctx.save();
    ctx.font = font;
    const width = Math.ceil(ctx.measureText(name).width) + 8;
    ctx.restore();
    tag = document.createElement("canvas");
    tag.width = width * scale;
    tag.height = 20 * scale;
    const tagCtx = tag.getContext("2d");
    tagCtx.scale(scale, scale);
    tagCtx.font = font;
    tagCtx.textAlign = "center";
    tagCtx.textBaseline = "bottom";
    tagCtx.lineWidth = 4;
    tagCtx.lineJoin = "round";
    tagCtx.strokeStyle = "rgba(4, 7, 5, 0.9)";
    tagCtx.strokeText(name, width / 2, 17);
    tagCtx.fillStyle = "#f5f3df";
    tagCtx.fillText(name, width / 2, 17);
    tag.cssWidth = width;
    nameTags.set(key, tag);
  }
  return tag;
}

function drawMechBars(mech, x, y) {
  const barY = y - 82;
  const tag = nameTag(mech.name);
  ctx.save();
  ctx.drawImage(tag, Math.round(x - tag.cssWidth / 2), barY - 6 - 17, tag.cssWidth, 20);
  ctx.fillStyle = "rgba(5, 7, 5, 0.8)";
  ctx.fillRect(x - 29, barY, 58, 7);
  ctx.fillStyle = match.colors[mech.team];
  ctx.fillRect(x - 28, barY + 1, 56 * Math.max(0, mech.health / 100), 5);
  ctx.strokeStyle = "rgba(235, 240, 218, 0.38)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 29, barY, 58, 7);
  ctx.restore();
}

function drawFloater(floater) {
  const t = floater.life / floater.maxLife;
  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 1.6);
  ctx.font = `900 ${Math.round(15 + (1 - t) * 4)}px Inter, ui-sans-serif, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(4, 7, 5, 0.9)";
  ctx.strokeText(floater.text, floater.x, floater.y);
  ctx.fillStyle = "#fff4d2";
  ctx.fillText(floater.text, floater.x, floater.y);
  ctx.restore();
}

// Soft round particles are drawn from one cached gradient sprite per colour
// instead of building a new radial gradient for every particle every frame.
function particleSprite(color) {
  let sprite = particleSprites.get(color);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const spriteCtx = sprite.getContext("2d");
    const gradient = spriteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, color.replace("ALPHA", "1"));
    gradient.addColorStop(1, color.replace("ALPHA", "0"));
    spriteCtx.fillStyle = gradient;
    spriteCtx.fillRect(0, 0, 64, 64);
    particleSprites.set(color, sprite);
  }
  return sprite;
}

function drawParticle(particle) {
  const alpha = Math.max(0, particle.life / particle.maxLife);
  if (!Number.isFinite(particle.x) || !Number.isFinite(particle.y)) return;
  const radius = Math.max(0.5, Number.isFinite(particle.radius) ? particle.radius : 0.5);
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(particleSprite(particle.color), particle.x - radius, particle.y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

function drawProjectile(projectile) {
  const { x, y } = projectile.body.position;
  const velocity = projectile.body.velocity;
  const angle = Math.atan2(velocity.y, velocity.x);
  const flicker = Math.sin(performance.now() * 0.025 + x * 0.08) * 2;
  ctx.save();

  // Soft contact shadow preserves the scene's depth without making the shot
  // resemble a floating planet.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x + 7, y + 15, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = "lighter";

  // Layered flame tail, aligned opposite the projectile's travel direction.
  const tail = ctx.createLinearGradient(-52, 0, 8, 0);
  tail.addColorStop(0, "rgba(50,130,255,0)");
  tail.addColorStop(0.32, "rgba(70,155,255,0.32)");
  tail.addColorStop(0.68, "rgba(255,93,34,0.7)");
  tail.addColorStop(1, "rgba(255,235,146,0.95)");
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.quadraticCurveTo(-14, -12 - flicker, -50 - flicker * 2, -2);
  ctx.quadraticCurveTo(-28, 4 + flicker, -7, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(130,205,255,0.72)";
  for (let i = 0; i < 4; i++) {
    const sparkX = -18 - i * 10 - ((performance.now() * 0.05 + i * 13) % 9);
    const sparkY = Math.sin(performance.now() * 0.018 + i * 2.3) * (4 + i);
    ctx.fillRect(sparkX, sparkY, 7 - i, 2);
  }

  const glow = ctx.createRadialGradient(-3, -4, 1, 0, 0, 17);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(0.22, "#fff3a1");
  glow.addColorStop(0.5, "#ff7938");
  glow.addColorStop(0.76, "rgba(82,157,255,0.72)");
  glow.addColorStop(1, "rgba(36,102,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffef0";
  ctx.beginPath();
  ctx.ellipse(3, -2, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawImpact(impact) {
  ctx.save();
  ctx.strokeStyle = `rgba(232, 217, 134, ${impact.life})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(impact.x, impact.y, impact.r, impact.r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(118, 164, 190, ${impact.life * 0.7})`;
  ctx.beginPath();
  ctx.ellipse(impact.x + 8, impact.y - 8, impact.r * 0.72, impact.r * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Arrows on the screen edge point at enemies the camera can't see.
function drawOffscreenMarkers(width, height) {
  if (!running) return;
  const cx = width / 2;
  const cy = height / 2;
  const inset = 30;
  ctx.save();
  ctx.font = "800 11px Inter, ui-sans-serif, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Enemies that would put their arrows on top of each other share one arrow,
  // labelled with the nearest distance and how many are in that direction.
  const markers = [];
  for (const mech of mechs) {
    if (!mech.alive || mech.team === 0) continue;
    const sx = mech.body.position.x - camera.x;
    const sy = mech.body.position.y - camera.y;
    if (sx > -20 && sx < width + 20 && sy > -60 && sy < height + 20) continue;
    const dx = sx - cx;
    const dy = sy - cy;
    const scale = Math.min((cx - inset) / Math.max(1, Math.abs(dx)), (cy - inset) / Math.max(1, Math.abs(dy)));
    markers.push({ ex: cx + dx * scale, ey: cy + dy * scale, angle: Math.atan2(dy, dx), distance: Math.hypot(dx, dy), team: mech.team, count: 1 });
  }
  markers.sort((a, b) => a.distance - b.distance);
  const shown = [];
  for (const marker of markers) {
    const near = shown.find((other) => Math.hypot(other.ex - marker.ex, other.ey - marker.ey) < 44);
    if (near) near.count += 1;
    else shown.push(marker);
  }
  for (const { ex, ey, angle, distance, team, count } of shown) {
    const mech = { team };
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(angle);
    ctx.fillStyle = match.colors[mech.team];
    ctx.strokeStyle = "rgba(4, 7, 5, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -10);
    ctx.lineTo(-8, 10);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    const label = `${Math.round(distance / 10)}m${count > 1 ? ` ×${count}` : ""}`;
    const labelWidth = count > 1 ? 52 : 36;
    const labelX = ex - Math.cos(angle) * (labelWidth / 2 + 12);
    const labelY = ey - Math.sin(angle) * 22;
    ctx.fillStyle = "rgba(4, 7, 5, 0.78)";
    ctx.fillRect(labelX - labelWidth / 2, labelY - 8, labelWidth, 16);
    ctx.fillStyle = "#f5f3df";
    ctx.fillText(label, labelX, labelY);
  }
  ctx.restore();
}

function drawMinimap(width, height) {
  if (!running || width < 760 || !terrainHeights.length) return;
  const mapW = 220;
  const mapH = Math.round(mapW * (worldHeight - 420) / worldWidth) + 10;
  const left = width - mapW - 16;
  const top = 64;
  const sx = mapW / worldWidth;
  const sy = (mapH - 10) / (worldHeight - 420);
  const toY = (y) => top + 5 + (y - 420) * sy;
  ctx.save();
  roundedRectPath(ctx, left, top, mapW, mapH, 8);
  ctx.fillStyle = "rgba(8, 10, 8, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = "rgba(146, 128, 78, 0.55)";
  ctx.beginPath();
  ctx.moveTo(left, top + mapH);
  for (let i = 0; i < terrainHeights.length; i += 2) ctx.lineTo(left + i * terrainStep * sx, toY(terrainHeights[i]));
  ctx.lineTo(left + mapW, top + mapH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(241, 226, 173, 0.6)";
  ctx.lineWidth = 1;
  ctx.strokeRect(left + camera.x * sx, toY(camera.y), width * sx, height * sy);
  for (const projectile of projectiles) {
    ctx.fillStyle = "#ffe9a6";
    ctx.fillRect(left + projectile.body.position.x * sx - 1, toY(projectile.body.position.y) - 1, 2, 2);
  }
  for (const mech of mechs) {
    if (!mech.alive) continue;
    ctx.fillStyle = match.colors[mech.team];
    ctx.beginPath();
    ctx.arc(left + mech.body.position.x * sx, toY(mech.body.position.y), mech.isPlayer ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (mech.isPlayer) {
      ctx.strokeStyle = "#fff";
      ctx.stroke();
    }
  }
  ctx.restore();
}

function roundedRectPath(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.arcTo(x + width, y, x + width, y + r, r);
  context.lineTo(x + width, y + height - r);
  context.arcTo(x + width, y + height, x + width - r, y + height, r);
  context.lineTo(x + r, y + height);
  context.arcTo(x, y + height, x, y + height - r, r);
  context.lineTo(x, y + r);
  context.arcTo(x, y, x + r, y, r);
  context.closePath();
}

function drawSceneTransition(width, height) {
  if (sceneTransition <= 0) return;
  const eased = sceneTransition * sceneTransition;
  ctx.save();
  const focusX = width / 2;
  const focusY = height * 0.56;
  const radius = Math.max(width, height) * (1.25 - eased * 1.18);
  ctx.fillStyle = "rgba(4,7,6,0.96)";
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.arc(focusX, focusY, Math.max(1, radius), 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.restore();
}

// ── Terrain editing ───────────────────────────────────────────────────────
function carveTerrain(x, y, radius) {
  terrainCtx.save();
  terrainCtx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const distance = Math.random() * radius * 0.3;
    terrainCtx.beginPath();
    terrainCtx.ellipse(
      x + Math.cos(angle) * distance,
      y + Math.sin(angle) * distance,
      radius * (0.64 + Math.random() * 0.2),
      radius * (0.46 + Math.random() * 0.22),
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    terrainCtx.fill();
  }
  terrainCtx.restore();
  stainTerrainEdge(x, y, radius);
  const reach = radius * 1.4;
  terrainChanged(x - reach, y - reach, x + reach, y + reach);
}

function raiseTerrain(x, y, radius) {
  terrainCtx.save();
  const gradient = terrainCtx.createRadialGradient(x, y, 8, x, y, radius);
  gradient.addColorStop(0, "#4c4735");
  gradient.addColorStop(1, "#211d13");
  terrainCtx.fillStyle = gradient;
  terrainCtx.beginPath();
  terrainCtx.arc(x, y + 44, radius, Math.PI, Math.PI * 2);
  terrainCtx.lineTo(x + radius, worldHeight);
  terrainCtx.lineTo(x - radius, worldHeight);
  terrainCtx.closePath();
  terrainCtx.fill();
  terrainCtx.restore();
  stainTerrainEdge(x, y, radius);
  const reach = radius * 1.4;
  terrainChanged(x - reach, y - reach, x + reach, worldHeight);
}

function stainTerrainEdge(x, y, radius) {
  terrainCtx.save();
  terrainCtx.globalCompositeOperation = "source-atop";
  const gradient = terrainCtx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 1.35);
  gradient.addColorStop(0, "rgba(18, 14, 10, 0.05)");
  gradient.addColorStop(0.48, "rgba(204, 145, 74, 0.18)");
  gradient.addColorStop(1, "rgba(19, 14, 10, 0)");
  terrainCtx.fillStyle = gradient;
  terrainCtx.beginPath();
  terrainCtx.arc(x, y, radius * 1.35, 0, Math.PI * 2);
  terrainCtx.fill();
  terrainCtx.restore();
}

// ── Particles ─────────────────────────────────────────────────────────────
function spawnJetParticles(mech) {
  const base = mech.body.position;
  const velocity = velocityOf(mech.body);
  for (let i = 0; i < 3; i++) {
    particles.push({
      x: base.x + (Math.random() - 0.5) * 24,
      y: base.y + 32,
      vx: (Math.random() - 0.5) * 90 - velocity.x * 5,
      vy: 120 + Math.random() * 95,
      radius: 4 + Math.random() * 5,
      grow: 24,
      gravity: -18,
      drag: 1.8,
      life: 0.34 + Math.random() * 0.18,
      maxLife: 0.52,
      color: Math.random() < 0.45 ? "rgba(125, 184, 202, ALPHA)" : "rgba(232, 217, 134, ALPHA)"
    });
  }
}

function spawnMuzzleParticles(x, y, direction, color) {
  for (let i = 0; i < 12; i++) {
    particles.push({
      x,
      y,
      vx: direction.x * (180 + Math.random() * 260) + (Math.random() - 0.5) * 80,
      vy: direction.y * (180 + Math.random() * 260) + (Math.random() - 0.5) * 80,
      radius: 2 + Math.random() * 4,
      grow: 8,
      gravity: 80,
      drag: 2.4,
      life: 0.18 + Math.random() * 0.18,
      maxLife: 0.36,
      color: colorToRgba(color, "ALPHA")
    });
  }
}

function spawnExplosion(x, y) {
  spawnDust(x, y, 86, 1.3);
  for (let i = 0; i < 38; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 90 + Math.random() * 430;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 8,
      grow: 18,
      gravity: 240,
      drag: 1.7,
      life: 0.35 + Math.random() * 0.45,
      maxLife: 0.8,
      color: Math.random() < 0.45 ? "rgba(232, 217, 134, ALPHA)" : "rgba(116, 101, 74, ALPHA)"
    });
  }
}

function spawnDust(x, y, count, intensity) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (40 + Math.random() * 170) * intensity;
    particles.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      radius: 5 + Math.random() * 13,
      grow: 10 + Math.random() * 24,
      gravity: 155,
      drag: 1.15,
      life: 0.55 + Math.random() * 0.75,
      maxLife: 1.3,
      color: "rgba(93, 82, 58, ALPHA)"
    });
  }
}

// ── Terrain queries ───────────────────────────────────────────────────────
function refreshHeightsAround(x, radius) {
  const start = Math.max(0, Math.floor((x - radius) / terrainStep));
  const end = Math.min(terrainHeights.length - 1, Math.ceil((x + radius) / terrainStep));
  for (let i = start; i <= end; i++) terrainHeights[i] = findTerrainTop(i * terrainStep);
}

function findTerrainTop(x) {
  for (let y = 0; y < worldHeight; y += 3) {
    if (isTerrainPixel(x, y)) return y;
  }
  return worldHeight;
}

function sampleTerrainHeight(x) {
  const i = Math.max(0, Math.min(terrainHeights.length - 1, Math.floor(x / terrainStep)));
  return terrainHeights[i] || worldHeight;
}

// Keeps a one-byte-per-pixel copy of the terrain's alpha. After a blast only
// the rectangle it touched is read back from the canvas.
function syncTerrainPixels(x0 = 0, y0 = 0, x1 = worldWidth, y1 = worldHeight) {
  const left = Math.max(0, Math.floor(x0));
  const top = Math.max(0, Math.floor(y0));
  const right = Math.min(worldWidth, Math.ceil(x1));
  const bottom = Math.min(worldHeight, Math.ceil(y1));
  const w = right - left;
  const h = bottom - top;
  if (w <= 0 || h <= 0) return;
  if (!terrainAlpha) terrainAlpha = new Uint8Array(worldWidth * worldHeight);
  const data = terrainCtx.getImageData(left, top, w, h).data;
  for (let row = 0; row < h; row++) {
    let source = row * w * 4 + 3;
    let target = (top + row) * worldWidth + left;
    for (let col = 0; col < w; col++, source += 4) terrainAlpha[target++] = data[source];
  }
}

function isTerrainPixel(x, y) {
  if (x < 0 || y < 0 || x >= worldWidth || y >= worldHeight) return false;
  if (!terrainAlpha) return false;
  return terrainAlpha[Math.floor(y) * worldWidth + Math.floor(x)] > 10;
}

function isGrounded(body) {
  const y = body.position.y + 42;
  return isTerrainPixel(body.position.x - 18, y) || isTerrainPixel(body.position.x, y) || isTerrainPixel(body.position.x + 18, y);
}

function screenToWorld(x, y) {
  return { x: x + camera.x, y: y + camera.y };
}

// ── Colour helpers ────────────────────────────────────────────────────────
function parseHex(hex) {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
}

function darken(hex, amount) {
  const [r, g, b] = parseHex(hex).map((c) => Math.max(0, c * (1 - amount)));
  return `rgb(${r}, ${g}, ${b})`;
}

function colorToRgba(hex, alpha) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Team colours are picked freely, so a very dark pick is lifted for text.
function readableTeamColor(hex) {
  const [r, g, b] = parseHex(hex);
  const lift = Math.max(0, 150 - (0.299 * r + 0.587 * g + 0.114 * b)) / 255;
  return `rgb(${Math.round(r + (255 - r) * lift)}, ${Math.round(g + (255 - g) * lift)}, ${Math.round(b + (255 - b) * lift)})`;
}

// ── Sprites ───────────────────────────────────────────────────────────────
function makeSilhouette(source) {
  const silhouette = document.createElement("canvas");
  silhouette.width = source.width;
  silhouette.height = source.height;
  const silhouetteCtx = silhouette.getContext("2d");
  silhouetteCtx.drawImage(source, 0, 0);
  silhouetteCtx.globalCompositeOperation = "source-in";
  silhouetteCtx.fillStyle = "#070807";
  silhouetteCtx.fillRect(0, 0, source.width, source.height);
  return silhouette;
}

// The atlas robots are grey; each team gets a copy washed in its own colour
// (the "color" blend keeps the shading and swaps the hue), built once per colour.
function teamAtlas(team) {
  const color = match.colors[team];
  let tinted = tintedAtlases.get(color);
  if (!tinted) {
    const source = mechAnimationAtlas.canvas;
    tinted = document.createElement("canvas");
    tinted.width = source.width;
    tinted.height = source.height;
    const tintCtx = tinted.getContext("2d");
    tintCtx.drawImage(source, 0, 0);
    tintCtx.globalCompositeOperation = "color";
    tintCtx.globalAlpha = 0.62;
    tintCtx.fillStyle = color;
    tintCtx.fillRect(0, 0, source.width, source.height);
    tintCtx.globalAlpha = 1;
    tintCtx.globalCompositeOperation = "destination-in";
    tintCtx.drawImage(source, 0, 0);
    tintedAtlases.set(color, tinted);
  }
  return tinted;
}

function loadImage(sources, onLoad, onFail) {
  const image = new Image();
  let index = 0;
  image.addEventListener("load", () => onLoad(image));
  image.addEventListener("error", () => {
    index += 1;
    if (index < sources.length) image.src = sources[index];
    else onFail?.();
  });
  image.src = sources[0];
}

function loadMechSprites() {
  mechSprites = { canvas: document.createElement("canvas"), silhouette: null, ready: false, cellWidth: 1, cellHeight: 1 };
  loadImage(["assets/mecha-spritesheet.webp", "assets/mecha-spritesheet.png"], (image) => {
    mechSprites.canvas.width = image.naturalWidth;
    mechSprites.canvas.height = image.naturalHeight;
    mechSprites.cellWidth = image.naturalWidth / spriteColumns;
    mechSprites.cellHeight = image.naturalHeight / spriteRows;
    const spriteCtx = mechSprites.canvas.getContext("2d", { willReadFrequently: true });
    spriteCtx.drawImage(image, 0, 0);
    const pixels = spriteCtx.getImageData(0, 0, image.naturalWidth, image.naturalHeight);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const r = pixels.data[i];
      const g = pixels.data[i + 1];
      const b = pixels.data[i + 2];
      const isBrightBackground = r > 218 && g > 218 && b > 212;
      const isNeutralGrid = Math.abs(r - g) < 10 && Math.abs(g - b) < 14 && r > 190;
      if (isBrightBackground || isNeutralGrid) {
        const alpha = Math.max(0, 255 - (Math.min(r, g, b) - 222) * 8);
        pixels.data[i + 3] = Math.min(pixels.data[i + 3], alpha);
      }
    }
    spriteCtx.putImageData(pixels, 0, 0);
    mechSprites.silhouette = makeSilhouette(mechSprites.canvas);
    mechSprites.ready = true;
  });
}

// The class site serves a WebP copy of each PNG (a tenth of the size); a local
// copy of the project only has the PNG, so it falls back to that.
function loadMechAnimationAtlas() {
  mechAnimationAtlas = { canvas: document.createElement("canvas"), silhouette: null, ready: false, cellWidth: 1, cellHeight: 1 };
  loadImage(["assets/mecha-animation-atlas.webp", "assets/mecha-animation-atlas.png"], (image) => {
    mechAnimationAtlas.canvas.width = image.naturalWidth;
    mechAnimationAtlas.canvas.height = image.naturalHeight;
    mechAnimationAtlas.cellWidth = image.naturalWidth / animationColumns;
    mechAnimationAtlas.cellHeight = image.naturalHeight / animationRows;
    const spriteCtx = mechAnimationAtlas.canvas.getContext("2d", { willReadFrequently: true });
    spriteCtx.drawImage(image, 0, 0);
    const pixels = spriteCtx.getImageData(0, 0, image.naturalWidth, image.naturalHeight);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const r = pixels.data[i];
      const g = pixels.data[i + 1];
      const b = pixels.data[i + 2];
      const greenDominance = g - Math.max(r, b);
      const isGreenKey = g > 92 && greenDominance > 24 && g > r * 1.18 && g > b * 1.12;
      const isWhiteGrid = r > 210 && g > 210 && b > 200;
      // The generated atlas contains tiny saturated-red rigging markers around
      // character joints. Remove only that narrow color range, leaving armor,
      // team lighting, and orange jet flames intact.
      const isRedRigMarker = r > 145 && g < 78 && b < 68 && r > g * 2;
      if (isGreenKey || isWhiteGrid || isRedRigMarker) {
        pixels.data[i + 3] = isWhiteGrid || isRedRigMarker ? 0 : Math.max(0, 255 - greenDominance * 6);
        if (isGreenKey) {
          pixels.data[i] = Math.min(r, 38);
          pixels.data[i + 1] = Math.min(g, 44);
          pixels.data[i + 2] = Math.min(b, 34);
        }
      }
    }
    spriteCtx.putImageData(pixels, 0, 0);
    mechAnimationAtlas.silhouette = makeSilhouette(mechAnimationAtlas.canvas);
    mechAnimationAtlas.ready = true;
  }, () => {
    // Only fetch the older still spritesheet if the animation atlas is missing.
    loadMechSprites();
  });
}

// ── Input ─────────────────────────────────────────────────────────────────
const gameKeys = ["a", "d", "w", " ", "arrowleft", "arrowright", "arrowup"];

window.addEventListener("resize", resize);
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  keys.add(key);
  if (gameKeys.includes(key)) event.preventDefault();
  if (event.key === "1") selectWeapon(0);
  if (event.key === "2") selectWeapon(1);
  if (event.key === "3") selectWeapon(2);
  if ((key === "p" || key === "escape") && !event.repeat) togglePause();
  if (key === "m" && !event.repeat) toggleMute();
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (gameKeys.includes(key)) event.preventDefault();
});
// A key released while the window was in the background never sends keyup, so
// forget every held key (and the fire button) when focus leaves.
window.addEventListener("blur", () => {
  keys.clear();
  pointer.down = false;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && running && !paused) togglePause();
});
canvas.addEventListener("pointermove", (event) => {
  if (pointer.id !== null && event.pointerId !== pointer.id && event.pointerType === "touch") return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
canvas.addEventListener("pointerdown", (event) => {
  if (paused) return;
  // On a touch screen the finger is the reticle: aim where it lands.
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.id = event.pointerId;
  pointer.down = true;
});
window.addEventListener("pointerup", (event) => {
  if (pointer.id !== null && event.pointerId !== pointer.id) return;
  pointer.down = false;
  pointer.id = null;
});
window.addEventListener("pointercancel", (event) => {
  if (event.pointerId !== pointer.id) return;
  pointer.down = false;
  pointer.id = null;
});
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  selectWeapon(selectedWeapon + (event.deltaY > 0 ? 1 : -1));
}, { passive: false });
weaponButtons.forEach((button) => {
  button.addEventListener("click", () => selectWeapon(Number(button.dataset.weapon)));
});
// Touch screens get move/jump/jet buttons that hold a key down while pressed.
if (window.matchMedia?.("(pointer: coarse)").matches) touchPad.hidden = false;
touchPad.querySelectorAll("[data-key]").forEach((button) => {
  const key = button.dataset.key;
  const release = () => {
    keys.delete(key);
    button.classList.remove("on");
  };
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    keys.add(key);
    button.classList.add("on");
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});
pauseButton.addEventListener("click", togglePause);
muteButton.addEventListener("click", toggleMute);
startButton.addEventListener("click", () => {
  startMatch();
});

if (new URLSearchParams(location.search).has("debug")) {
  window.__mechaterra = { get mechs() { return mechs; }, get projectiles() { return projectiles; }, get match() { return match; }, get camera() { return camera; }, Body };
}

updateMuteButton();
resize();
startRenderIdle();

function startRenderIdle() {
  if (idleLoopRunning) return;
  idleLoopRunning = true;
  requestAnimationFrame(renderIdle);
}

function renderIdle() {
  if (running) {
    idleLoopRunning = false;
    return;
  }
  ctx.fillStyle = "#111713";
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  drawSky(window.innerWidth, window.innerHeight);
  requestAnimationFrame(renderIdle);
}
