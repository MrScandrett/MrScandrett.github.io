// 3D Motion: the drone flight and its position and velocity graphs.
// Loaded by lessons/physics/mechanics/3d-motion.html
import { THREE } from "../../vendor/three-bundle.min.js";

const container = document.getElementById("motion-lab-canvas");
const flightStage = document.getElementById("flight-stage");
const toggleVectorsButton = document.getElementById("toggle-vectors");
const vectorIndicator = document.getElementById("vector-indicator");
const resetButton = document.getElementById("reset-flight");
const flightControls = Array.from(document.querySelectorAll(".flight-control"));
const missionElements = {
  lift: document.getElementById("mission-lift"),
  combine: document.getElementById("mission-combine"),
  vectors: document.getElementById("mission-vectors")
};
const missionProgressText = document.getElementById("mission-progress-text");
const missionProgressFill = document.getElementById("mission-progress-fill");

const hud = {
  altitude: document.getElementById("hud-altitude"),
  altitudeBar: document.getElementById("hud-altitude-bar"),
  speed: document.getElementById("hud-speed"),
  speedBar: document.getElementById("hud-speed-bar"),
  accel: document.getElementById("hud-accel"),
  accelBar: document.getElementById("hud-accel-bar"),
  xPos: document.getElementById("hud-x-pos"),
  yPos: document.getElementById("hud-y-pos"),
  heading: document.getElementById("hud-heading"),
  axisX: document.getElementById("axis-x-readout"),
  axisY: document.getElementById("axis-y-readout"),
  axisZ: document.getElementById("axis-z-readout")
};

const graphConfigs = [
  { key: "position", canvas: document.getElementById("graph-position"), limit: 20, colors: ["#fb7185", "#34d399", "#60a5fa"] },
  { key: "velocity", canvas: document.getElementById("graph-velocity"), limit: 5, colors: ["#fb7185", "#34d399", "#60a5fa"] },
  { key: "acceleration", canvas: document.getElementById("graph-acceleration"), limit: 9, colors: ["#fb7185", "#34d399", "#60a5fa"] }
];

const keys = Object.create(null);
const history = {
  position: [],
  velocity: [],
  acceleration: []
};

const BASE_Y = 0.6;

const state = {
  position: new THREE.Vector3(0, BASE_Y, 0),
  velocity: new THREE.Vector3(),
  acceleration: new THREE.Vector3(),
  prevVelocity: new THREE.Vector3(),
  heading: 0,
  vectorsVisible: false,
  missions: { lift: false, combine: false, vectors: false }
};

const config = {
  thrust: 7.5,
  damping: 0.965,
  verticalDamping: 0.965,
  maxAltitude: 16,
  graphLength: 140
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020817);
scene.fog = new THREE.Fog(0x020817, 14, 62);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
camera.position.set(9, 8, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
container.appendChild(renderer.domElement);

const ambient = new THREE.AmbientLight(0x8eb4ff, 1.15);
scene.add(ambient);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.45);
dirLight.position.set(8, 12, 5);
scene.add(dirLight);

const rimLight = new THREE.PointLight(0x60a5fa, 2.2, 50, 1.6);
rimLight.position.set(-8, 9, -6);
scene.add(rimLight);

const grid = new THREE.GridHelper(60, 60, 0x1d4ed8, 0x0f172a);
grid.position.y = 0;
scene.add(grid);

// Coordinate legend axes matching lesson convention: X = rose (+x), Y = green (-z forward), Z = blue (+y up)
const axesGroup = new THREE.Group();
axesGroup.position.set(-8, 0.02, -8);
const makeAxisLine = (dir, color) => {
  const geom = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), dir]);
  return new THREE.Line(geom, new THREE.LineBasicMaterial({ color }));
};
axesGroup.add(makeAxisLine(new THREE.Vector3(4.5, 0, 0), 0xfb7185));
axesGroup.add(makeAxisLine(new THREE.Vector3(0, 0, -4.5), 0x34d399));
axesGroup.add(makeAxisLine(new THREE.Vector3(0, 4.5, 0), 0x60a5fa));
scene.add(axesGroup);

const droneGroup = new THREE.Group();
const core = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.55, 0),
  new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.55,
    flatShading: true,
    metalness: 0.22,
    roughness: 0.28
  })
);
droneGroup.add(core);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(0.95, 0.08, 14, 40),
  new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x0f172a,
    emissiveIntensity: 0.22,
    metalness: 0.6,
    roughness: 0.38
  })
);
ring.rotation.x = Math.PI / 2;
droneGroup.add(ring);

const glow = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 18, 18),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
);
droneGroup.add(glow);

const landingShadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.7, 24),
  new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34 })
);
landingShadow.rotation.x = -Math.PI / 2;
landingShadow.position.y = 0.01;
scene.add(landingShadow);

droneGroup.position.copy(state.position);
scene.add(droneGroup);

const arrowOrigin = new THREE.Vector3();
const arrows = {
  x: new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), arrowOrigin, 0.1, 0xfb7185, 0.4, 0.24),
  y: new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), arrowOrigin, 0.1, 0x34d399, 0.4, 0.24),
  z: new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), arrowOrigin, 0.1, 0x60a5fa, 0.4, 0.24)
};
Object.values(arrows).forEach((arrow) => {
  arrow.visible = false;
  scene.add(arrow);
});

const trailGeometry = new THREE.BufferGeometry();
const trailPositions = new Float32Array(config.graphLength * 3);
trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
trailGeometry.setDrawRange(0, 0);

const trailMaterial = new THREE.LineBasicMaterial({
  color: 0x93c5fd,
  transparent: true,
  opacity: 0.92
});
const trailLine = new THREE.Line(trailGeometry, trailMaterial);
scene.add(trailLine);

const trailPoints = [];

function resizeRenderer() {
  const width = container.clientWidth || 1000;
  const height = container.clientHeight || 640;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  graphConfigs.forEach(({ canvas }) => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(canvas.clientWidth || canvas.width, 10);
    const h = Math.max(canvas.clientHeight || canvas.height, 10);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  });
}

function pushHistory(bucket, vector) {
  const list = history[bucket];
  const zVal = bucket === "position" ? vector.y - BASE_Y : vector.y;
  list.push({ x: vector.x, y: -vector.z, z: zVal });
  if (list.length > config.graphLength) {
    list.shift();
  }
}

function updateTrail() {
  trailPoints.push(state.position.clone());
  if (trailPoints.length > config.graphLength) {
    trailPoints.shift();
  }

  trailPoints.forEach((point, index) => {
    trailPositions[index * 3] = point.x;
    trailPositions[index * 3 + 1] = point.y;
    trailPositions[index * 3 + 2] = point.z;
  });

  trailGeometry.setDrawRange(0, trailPoints.length);
  trailGeometry.attributes.position.needsUpdate = true;
}

function resetTrail() {
  trailPoints.length = 0;
  trailGeometry.setDrawRange(0, 0);
  trailGeometry.attributes.position.needsUpdate = true;
}

function setVectorsVisible(nextVisible) {
  state.vectorsVisible = nextVisible;
  Object.values(arrows).forEach((arrow) => {
    arrow.visible = nextVisible;
  });
  vectorIndicator.classList.toggle("is-on", nextVisible);
  toggleVectorsButton.setAttribute("aria-pressed", String(nextVisible));
  if (nextVisible) completeMission("vectors");
}

function completeMission(name) {
  if (state.missions[name]) return;
  state.missions[name] = true;
  missionElements[name].classList.add("is-complete");
  const count = Object.values(state.missions).filter(Boolean).length;
  missionProgressText.textContent = `${count} of 3${count === 3 ? " · Flight certified!" : ""}`;
  missionProgressFill.style.width = `${(count / 3) * 100}%`;
}

function resetFlight() {
  state.position.set(0, BASE_Y, 0);
  state.velocity.set(0, 0, 0);
  state.acceleration.set(0, 0, 0);
  state.prevVelocity.set(0, 0, 0);
  state.heading = 0;
  history.position = [];
  history.velocity = [];
  history.acceleration = [];
  resetTrail();
  droneGroup.position.copy(state.position);
  updateHUD();
  drawGraphs();
}

function updateArrow(arrow, component, axis) {
  const magnitude = Math.abs(component);
  arrow.position.copy(state.position);
  if (!state.vectorsVisible || magnitude < 0.04) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  const len = Math.max(0.22, magnitude * 0.9);
  const headLen = Math.min(0.36, len * 0.45);
  const headWidth = Math.min(0.2, headLen * 0.6);
  arrow.setLength(len, headLen, headWidth);

  if (axis === "x") {
    arrow.setDirection(new THREE.Vector3(component >= 0 ? 1 : -1, 0, 0));
  } else if (axis === "y") {
    arrow.setDirection(new THREE.Vector3(0, 0, component >= 0 ? 1 : -1));
  } else {
    arrow.setDirection(new THREE.Vector3(0, component >= 0 ? 1 : -1, 0));
  }
}

function formatSigned(value) {
  const clean = Math.abs(value) < 0.05 ? 0 : value;
  return `${clean >= 0 ? "+" : ""}${clean.toFixed(1)}`;
}

function updateHUD() {
  const speedMagnitude = state.velocity.length();
  const accelMagnitude = state.acceleration.length();
  const altitudeMeters = Math.max(0, state.position.y - BASE_Y);
  const yForwardPos = -state.position.z;
  const yForwardVel = -state.velocity.z;
  const yForwardAcc = -state.acceleration.z;

  if (altitudeMeters >= 2.0) completeMission("lift");
  if (altitudeMeters > 0.6 && Math.hypot(state.position.x, state.position.z) > 0.45) completeMission("combine");

  hud.altitude.textContent = `${altitudeMeters.toFixed(1)} m`;
  hud.altitudeBar.style.width = `${Math.min(100, (altitudeMeters / config.maxAltitude) * 100)}%`;

  hud.speed.textContent = `${speedMagnitude.toFixed(1)} m/s`;
  hud.speedBar.style.width = `${Math.min(100, speedMagnitude * 20)}%`;

  hud.accel.textContent = `${accelMagnitude.toFixed(1)} m/s²`;
  hud.accelBar.style.width = `${Math.min(100, accelMagnitude * 9)}%`;

  hud.xPos.textContent = (Math.abs(state.position.x) < 0.05 ? 0 : state.position.x).toFixed(1);
  hud.yPos.textContent = (Math.abs(yForwardPos) < 0.05 ? 0 : yForwardPos).toFixed(1);
  hud.heading.textContent = `${Math.round(state.heading)}°`;

  hud.axisX.textContent = `s=${formatSigned(state.position.x)} · v=${formatSigned(state.velocity.x)} · a=${formatSigned(state.acceleration.x)}`;
  hud.axisY.textContent = `s=${formatSigned(yForwardPos)} · v=${formatSigned(yForwardVel)} · a=${formatSigned(yForwardAcc)}`;
  hud.axisZ.textContent = `s=${formatSigned(altitudeMeters)} · v=${formatSigned(state.velocity.y)} · a=${formatSigned(state.acceleration.y)}`;
}

function drawGraph(canvas, samples, limit, colors) {
  const context = canvas.getContext("2d");
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.width;
  const height = canvas.height;
  const pad = 8 * ratio;

  context.clearRect(0, 0, width, height);
  context.fillStyle = "rgba(15, 23, 42, 0.9)";
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "rgba(148, 163, 184, 0.16)";
  context.lineWidth = 1;
  for (let i = 1; i <= 3; i += 1) {
    const y = (height / 4) * i;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  const mapY = (value) => {
    const clamped = Math.max(-limit, Math.min(limit, value));
    const normalized = (clamped + limit) / (2 * limit || 1);
    return height - pad - normalized * (height - pad * 2);
  };

  const keysToPlot = ["x", "y", "z"];
  keysToPlot.forEach((key, index) => {
    context.strokeStyle = colors[index];
    context.lineWidth = 2 * ratio;
    context.beginPath();
    samples.forEach((sample, sampleIndex) => {
      const x = pad + (sampleIndex / Math.max(samples.length - 1, 1)) * (width - pad * 2);
      const y = mapY(sample[key]);
      if (sampleIndex === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.stroke();
  });
}

function drawGraphs() {
  graphConfigs.forEach(({ key, canvas, limit, colors }) => {
    drawGraph(canvas, history[key], limit, colors);
  });
}

function updatePhysics(dt) {
  // Independent per-axis thrust (no 3D vector normalization) so orthogonal axes remain truly independent
  const thrustX = ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * config.thrust * dt;
  const thrustY = ((keys.Space ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 1 : 0)) * config.thrust * dt;
  const thrustZ = ((keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)) * config.thrust * dt;

  state.velocity.x = state.velocity.x * Math.pow(config.damping, dt * 60) + thrustX;
  state.velocity.z = state.velocity.z * Math.pow(config.damping, dt * 60) + thrustZ;
  state.velocity.y = state.velocity.y * Math.pow(config.verticalDamping, dt * 60) + thrustY;

  state.position.addScaledVector(state.velocity, dt);

  if (state.position.y < BASE_Y) {
    state.position.y = BASE_Y;
    if (state.velocity.y < 0) state.velocity.y = 0;
  }
  if (state.position.y > BASE_Y + config.maxAltitude) {
    state.position.y = BASE_Y + config.maxAltitude;
    if (state.velocity.y > 0) state.velocity.y = 0;
  }

  // Grid boundaries (keep drone within the 60x60 grid area)
  if (state.position.x > 30) { state.position.x = 30; state.velocity.x = 0; }
  if (state.position.x < -30) { state.position.x = -30; state.velocity.x = 0; }
  if (state.position.z > 30) { state.position.z = 30; state.velocity.z = 0; }
  if (state.position.z < -30) { state.position.z = -30; state.velocity.z = 0; }

  state.acceleration.copy(state.velocity).sub(state.prevVelocity).divideScalar(Math.max(dt, 0.0001));
  state.prevVelocity.copy(state.velocity);

  if (Math.abs(state.velocity.x) + Math.abs(state.velocity.z) > 0.01) {
    state.heading = (THREE.MathUtils.radToDeg(Math.atan2(state.velocity.x, -state.velocity.z)) + 360) % 360;
  }

  droneGroup.position.copy(state.position);
  droneGroup.rotation.y += 0.02 + state.velocity.length() * 0.01;
  droneGroup.rotation.x = state.velocity.z * 0.05;
  droneGroup.rotation.z = -state.velocity.x * 0.05;

  landingShadow.position.set(state.position.x, 0.02, state.position.z);
  landingShadow.scale.setScalar(THREE.MathUtils.clamp(1.45 - state.position.y * 0.05, 0.42, 1.2));
  landingShadow.material.opacity = THREE.MathUtils.clamp(0.4 - state.position.y * 0.02, 0.08, 0.34);

  rimLight.position.x = state.position.x - 7;
  rimLight.position.z = state.position.z - 4;

  updateArrow(arrows.x, state.velocity.x, "x");
  updateArrow(arrows.y, state.velocity.z, "y");
  updateArrow(arrows.z, state.velocity.y, "z");

  pushHistory("position", state.position);
  pushHistory("velocity", state.velocity);
  pushHistory("acceleration", state.acceleration);
  updateTrail();
  updateHUD();
  drawGraphs();
}

function updateCamera() {
  const desired = new THREE.Vector3(
    state.position.x + 9,
    Math.max(7.2, state.position.y + 6),
    state.position.z + 10
  );
  camera.position.lerp(desired, 0.05);
  camera.lookAt(state.position.x, state.position.y + 0.2, state.position.z);
}

function animate(dt) {
  dt = Math.min(dt, 0.05);
  updatePhysics(dt);
  updateCamera();
  renderer.render(scene, camera);
}

flightStage.addEventListener("keydown", (event) => {
  if (event.code === "Space") event.preventDefault();
  keys[event.code] = true;
  if (event.code === "KeyR") {
    setVectorsVisible(!state.vectorsVisible);
  }
});

flightStage.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

container.addEventListener("pointerdown", () => flightStage.focus());

flightControls.forEach((button) => {
  const code = button.dataset.key;
  const press = (event) => {
    event.preventDefault();
    keys[code] = true;
    button.classList.add("is-pressed");
    if (event.pointerId !== undefined) button.setPointerCapture(event.pointerId);
  };
  const release = () => {
    keys[code] = false;
    button.classList.remove("is-pressed");
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("keydown", (event) => {
    if (event.code === "Enter" || event.code === "Space") {
      event.stopPropagation();
      press(event);
    }
  });
  button.addEventListener("keyup", (event) => {
    if (event.code === "Enter" || event.code === "Space") {
      event.stopPropagation();
      release();
    }
  });
});

flightStage.addEventListener("focusout", (event) => {
  if (!flightStage.contains(event.relatedTarget)) {
    for (const key in keys) keys[key] = false;
    flightControls.forEach((button) => button.classList.remove("is-pressed"));
  }
});

window.addEventListener("blur", () => {
  for (const key in keys) {
    keys[key] = false;
  }
});

window.addEventListener("resize", resizeRenderer);

toggleVectorsButton.addEventListener("click", () => {
  setVectorsVisible(!state.vectorsVisible);
});

resetButton.addEventListener("click", () => {
  resetFlight();
});

resizeRenderer();
resetFlight();
setVectorsVisible(false);
window.SimKit.loop(animate, { el: window.SimKit.stage(renderer.domElement) });
