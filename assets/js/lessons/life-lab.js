import { createScene } from "../sim-kit-three.mjs";

const canvas = document.getElementById("lifeCanvas");
const ctx = canvas.getContext("2d");

const modeSelect = document.getElementById("modeSelect");
const levelSelect = document.getElementById("levelSelect");
const ruleSelect = document.getElementById("ruleSelect");
const voxelRuleSelect = document.getElementById("voxelRuleSelect");
const seedSelect = document.getElementById("seedSelect");
const speedRange = document.getElementById("speedRange");
const speedValue = document.getElementById("speedValue");
const liveColorInput = document.getElementById("liveColorInput");
const renderStyle = document.getElementById("renderStyle");
const studio = document.getElementById("simulator");
const fieldStatus = document.getElementById("fieldStatus");
const fieldDimensions = document.getElementById("fieldDimensions");
const customRuleWrap = document.getElementById("customRuleWrap");
const customRuleInput = document.getElementById("customRuleInput");
const customRuleStatus = document.getElementById("customRuleStatus");

const rule2dWrap = document.getElementById("rule2dWrap");
const rule3dWrap = document.getElementById("rule3dWrap");
const patternWrap = document.getElementById("patternWrap");
const seedWrap = document.getElementById("seedWrap");
const hintText = document.getElementById("hintText");
const beginnerModeBtn = document.getElementById("beginnerModeBtn");
const advancedModeBtn = document.getElementById("advancedModeBtn");
const worksheetBtn = document.getElementById("worksheetBtn");
const glossaryDefinition = document.getElementById("glossaryDefinition");
const termChips = Array.from(document.querySelectorAll(".term-chip"));

const startPauseBtn = document.getElementById("startPauseBtn");
const stepBtn = document.getElementById("stepBtn");
const randomBtn = document.getElementById("randomBtn");
const clearBtn = document.getElementById("clearBtn");
const applyPatternBtn = document.getElementById("applyPatternBtn");

const generationCount = document.getElementById("generationCount");
const liveCount = document.getElementById("liveCount");
const stabilityPeak = document.getElementById("stabilityPeak");
const entropyValue = document.getElementById("entropyValue");
const levelSummary = document.getElementById("levelSummary");

const canvasWrap = document.getElementById("canvasWrap");
const voxelViewport = document.getElementById("voxelViewport");
const stampGhost = document.getElementById("stampGhost");
const entropySparkline = document.getElementById("entropySparkline");
const universalityToast = document.getElementById("universalityToast");
const patternButtons = Array.from(document.querySelectorAll(".ll-preset[data-preset]"));

const LEVELS = {
  beginner: {
    rows: 20,
    cols: 20,
    voxels: 12,
    speed: 4,
    wrap2d: false,
    wrap3d: false,
    randomFill2d: 0.28,
    randomFill3d: 0.18,
    summary2d: "Beginner 2D: 20 x 20, slower pace for first-time learners.",
    summary3d: "Beginner 3D: 12 x 12 x 12, no edge wrapping, easier to observe structures."
  },
  intermediate: {
    rows: 35,
    cols: 35,
    voxels: 16,
    speed: 8,
    wrap2d: false,
    wrap3d: false,
    randomFill2d: 0.24,
    randomFill3d: 0.16,
    summary2d: "Intermediate 2D: 35 x 35, richer interactions and moving structures.",
    summary3d: "Intermediate 3D: 16 x 16 x 16, denser interactions with manageable complexity."
  },
  advanced: {
    rows: 60,
    cols: 60,
    voxels: 22,
    speed: 12,
    wrap2d: true,
    wrap3d: true,
    randomFill2d: 0.2,
    randomFill3d: 0.14,
    summary2d: "Advanced 2D: 60 x 60, fast evolution with toroidal edge wrapping.",
    summary3d: "Advanced 3D: 22 x 22 x 22, toroidal wrapping in all axes and rapid evolution."
  }
};

const HINT_2D = "Click or drag to draw. Choose Patterns to stamp a specimen.";
const HINT_3D = "Drag to orbit, scroll to zoom. Choose a voxel seed under Patterns.";

let mode = "2d";
let generation = 0;
let running = false;
let timerId = null;
let pointerDown = false;

let rows = 20;
let cols = 20;
let grid2d = [];
let ageGrid2d = [];

let voxelSize = 12;
let grid3d = new Uint8Array(0);
let ageGrid3d = new Uint16Array(0);

let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let voxelMesh = null;
let voxelGeometry = null;
let voxelMaterial = null;
let voxelBounds = null;
let syncThreeSize = null;
let threeReady = false;
let threeAnimating = false;
let THREE = null;
let OrbitControls = null;
let liveCellColor = liveColorInput.value || "#48d6b0";
let keyboardCell = null;
const cellSprites = new Map();
const ageColors = new Map();
let activePattern = "none";
let hoverCell = null;
let entropyHistory = [];
let previousLiveCount = 0;
let universalityShown = false;

const PATTERN_COORDS = {
  none: [],
  block: [[0, 0], [0, 1], [1, 0], [1, 1]],
  beehive: [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 2]],
  loaf: [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 3], [3, 2]],
  boat: [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1]],
  blinker: [[0, -1], [0, 0], [0, 1]],
  toad: [[0, 0], [0, 1], [0, 2], [1, -1], [1, 0], [1, 1]],
  beacon: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 2], [2, 3], [3, 2], [3, 3]],
  pentadecathlon: [
    [-1, 2], [-1, 7],
    [0, 0], [0, 1], [0, 3], [0, 4], [0, 5], [0, 6], [0, 8], [0, 9],
    [1, 2], [1, 7]
  ],
  rpentomino: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]],
  acorn: [[0, 1], [1, 3], [2, 0], [2, 1], [2, 4], [2, 5], [2, 6]],
  dot: [[0, 0]],
  diehard: [[0, 6], [1, 0], [1, 1], [2, 1], [2, 5], [2, 6], [2, 7]],
  glider: [
    [0, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2]
  ],
  lwss: [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [1, 0],
    [1, 4],
    [2, 4],
    [3, 0],
    [3, 3]
  ],
  pulsar: [
    [-6, -4], [-6, -3], [-6, -2], [-6, 2], [-6, 3], [-6, 4],
    [-4, -6], [-3, -6], [-2, -6], [2, -6], [3, -6], [4, -6],
    [-1, -4], [-1, -3], [-1, -2], [-1, 2], [-1, 3], [-1, 4],
    [-4, -1], [-3, -1], [-2, -1], [2, -1], [3, -1], [4, -1],
    [-4, 1], [-3, 1], [-2, 1], [2, 1], [3, 1], [4, 1],
    [1, -4], [1, -3], [1, -2], [1, 2], [1, 3], [1, 4],
    [-4, 6], [-3, 6], [-2, 6], [2, 6], [3, 6], [4, 6],
    [6, -4], [6, -3], [6, -2], [6, 2], [6, 3], [6, 4]
  ],
  gosper: [
    [0, 24], [1, 22], [1, 24], [2, 12], [2, 13], [2, 20], [2, 21], [2, 34], [2, 35],
    [3, 11], [3, 15], [3, 20], [3, 21], [3, 34], [3, 35],
    [4, 0], [4, 1], [4, 10], [4, 16], [4, 20], [4, 21],
    [5, 0], [5, 1], [5, 10], [5, 14], [5, 16], [5, 17], [5, 22], [5, 24],
    [6, 10], [6, 16], [6, 24], [7, 11], [7, 15], [8, 12], [8, 13]
  ]
};

function parseRulePart(partText) {
  const part = partText.trim();
  if (!part) return new Set();

  if (part.includes(",")) {
    return new Set(
      part
        .split(",")
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isInteger(value) && value >= 0)
    );
  }

  const digits = part.match(/\d/g) || [];
  return new Set(digits.map(Number));
}

const RULE_PATTERN = /^B[0-8]*\/S[0-8]*$/i;

function currentRule2d() {
  if (ruleSelect.value !== "custom") return ruleSelect.value;
  const typed = (customRuleInput?.value || "").replace(/\s+/g, "");
  return RULE_PATTERN.test(typed) ? typed : "B3/S23";
}

function parseRule(rule) {
  const [birthPart = "B", survivePart = "S"] = rule.toUpperCase().split("/");
  const births = parseRulePart(birthPart.replace("B", ""));
  const survives = parseRulePart(survivePart.replace("S", ""));
  return { births, survives };
}

function makeGrid2d(r, c, fill = 0) {
  return Array.from({ length: r }, () => Array(c).fill(fill));
}

function makeAgeGrid2d(r, c) {
  return Array.from({ length: r }, () => Array(c).fill(0));
}

function makeGrid3d(size, fill = 0) {
  const data = new Uint8Array(size * size * size);
  if (fill !== 0) data.fill(fill);
  return data;
}

function makeAgeGrid3d(size) {
  return new Uint16Array(size * size * size);
}

function idx3d(x, y, z) {
  return x + y * voxelSize + z * voxelSize * voxelSize;
}

function countLive2d() {
  let total = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      total += grid2d[r][c];
    }
  }
  return total;
}

function countLive3d() {
  let total = 0;
  for (let i = 0; i < grid3d.length; i += 1) {
    total += grid3d[i];
  }
  return total;
}

function activeLiveCount() {
  return mode === "2d" ? countLive2d() : countLive3d();
}

function activeMaxAge() {
  if (mode === "2d") {
    let max = 0;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (ageGrid2d[r][c] > max) max = ageGrid2d[r][c];
      }
    }
    return max;
  }

  let max = 0;
  for (let i = 0; i < ageGrid3d.length; i += 1) {
    if (ageGrid3d[i] > max) max = ageGrid3d[i];
  }
  return max;
}

function pushEntropySample(currentLive) {
  const delta = currentLive - previousLiveCount;
  previousLiveCount = currentLive;
  entropyHistory.push(delta);
  if (entropyHistory.length > 80) entropyHistory.shift();
  drawEntropySparkline();
  return delta;
}

function updateStats() {
  const live = activeLiveCount();
  const maxAge = activeMaxAge();
  const delta = pushEntropySample(live);
  generationCount.textContent = String(generation);
  liveCount.textContent = String(live);
  if (stabilityPeak) stabilityPeak.textContent = String(maxAge);
  if (entropyValue) entropyValue.textContent = `${delta >= 0 ? "+" : ""}${delta}`;

  if (!universalityShown && generation >= 1000 && universalityToast) {
    universalityShown = true;
    universalityToast.classList.remove("hidden");
    window.setTimeout(() => {
      universalityToast.classList.add("hidden");
    }, 6200);
  }
}

function normalizeColor(value) {
  if (typeof value !== "string") return null;
  const color = value.trim();
  if (!color.startsWith("#")) return null;

  if (/^#[0-9a-fA-F]{3}$/.test(color)) {
    const r = color[1];
    const g = color[2];
    const b = color[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }

  if (/^#[0-9a-fA-F]{8}$/.test(color)) {
    return color.slice(0, 7).toLowerCase();
  }

  if (/^#[0-9a-fA-F]{6}$/.test(color)) {
    return color.toLowerCase();
  }

  return null;
}

function setLearningMode(nextMode) {
  const modeClass = nextMode === "advanced" ? "mode-advanced" : "mode-beginner";
  document.body.classList.remove("mode-beginner", "mode-advanced");
  document.body.classList.add(modeClass);

  if (beginnerModeBtn && advancedModeBtn) {
    beginnerModeBtn.classList.toggle("is-active", modeClass === "mode-beginner");
    advancedModeBtn.classList.toggle("is-active", modeClass === "mode-advanced");
  }
}

// Appearance is deliberately independent of the automaton's binary state.
function blendRgb(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}
function hexRgb(hex) {
  return [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16));
}
function rgb(values) {
  return `rgb(${values.join(",")})`;
}
function getCellColorFromAge(age, paper = false) {
  const key = `${paper}:${Math.min(age, 51)}`;
  if (ageColors.has(key)) return ageColors.get(key);
  const newborn = paper ? [23, 118, 171] : [120, 216, 255];
  const selected = hexRgb(liveCellColor);
  let mature = paper ? blendRgb(selected, [12, 44, 40], .38) : blendRgb(selected, [225, 255, 244], .12);
  const brightness = mature[0] * .2126 + mature[1] * .7152 + mature[2] * .0722;
  if (!paper && brightness < 115) mature = blendRgb(mature, [225, 255, 244], (115 - brightness) / (244 - brightness));
  if (paper && brightness > 145) mature = blendRgb(mature, [12, 44, 40], (brightness - 145) / (brightness - 37));
  const gold = paper ? [166, 111, 17] : [255, 207, 98];
  // Keep the 50-generation boundary unambiguous. The first 15 generations
  // gradually acquire the chosen mature color; older survivors become gold.
  const color = age > 50 ? gold : blendRgb(newborn, mature, Math.min(1, Math.max(0, age - 1) / 14));
  ageColors.set(key, color);
  return color;
}
function syncPalette() {
  cellSprites.clear();
  ageColors.clear();
  const paper = mode === "2d" && renderStyle.value === "paper";
  studio.style.setProperty("--life-new", rgb(getCellColorFromAge(1, paper)));
  studio.style.setProperty("--life-mature", rgb(getCellColorFromAge(15, paper)));
  studio.style.setProperty("--life-old", rgb(getCellColorFromAge(51, paper)));
}
function applyLiveCellColor(colorHex) {
  const normalized = normalizeColor(colorHex);
  if (!normalized) return;
  liveCellColor = normalized;
  liveColorInput.value = normalized;
  syncPalette();
  if (mode === "2d") drawGrid2d();
  else drawGrid3d();
}

function fitSimulationViewport() {
  // CSS owns the square's responsive size, including fullscreen and phone.
  // The backing store follows the actual rendered canvas, never a cropped wrapper.
  if (mode !== "2d") return;
  const size = canvas.clientWidth;
  if (size <= 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixels = Math.min(1600, Math.max(1, Math.round(size * dpr)));
  if (canvas.width !== pixels || canvas.height !== pixels) {
    canvas.width = pixels;
    canvas.height = pixels;
  }
}

// Cache illuminated tile textures by age so dense grids only paint images,
// rather than allocating thousands of gradients every generation.
function getCellSprite(age) {
  const key = Math.min(age, 51);
  if (cellSprites.has(key)) return cellSprites.get(key);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const g = tile.getContext("2d");
  const color = getCellColorFromAge(age);
  const surface = g.createLinearGradient(0, 0, 56, 64);
  surface.addColorStop(0, rgb(blendRgb(color, [255, 255, 255], .42)));
  surface.addColorStop(.32, rgb(color));
  surface.addColorStop(1, rgb(blendRgb(color, [2, 32, 42], .28)));
  g.fillStyle = rgb(blendRgb(color, [10, 32, 34], .7));
  g.beginPath(); g.roundRect(1, 1, 62, 62, 8); g.fill();
  g.fillStyle = surface;
  g.beginPath(); g.roundRect(3, 3, 58, 58, 6); g.fill();
  g.strokeStyle = "rgba(240,255,252,.45)";
  g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(10, 5); g.lineTo(54, 5); g.stroke();
  cellSprites.set(key, tile);
  return tile;
}

function drawEntropySparkline() {
  if (!entropySparkline) return;
  const sparkCtx = entropySparkline.getContext("2d");
  const width = entropySparkline.width;
  const height = entropySparkline.height;
  sparkCtx.clearRect(0, 0, width, height);

  sparkCtx.fillStyle = "#0d1418";
  sparkCtx.fillRect(0, 0, width, height);

  sparkCtx.strokeStyle = "rgba(126, 200, 160, 0.14)";
  sparkCtx.lineWidth = 1;
  for (let i = 1; i <= 3; i += 1) {
    const y = (height / 4) * i;
    sparkCtx.beginPath();
    sparkCtx.moveTo(0, y);
    sparkCtx.lineTo(width, y);
    sparkCtx.stroke();
  }

  if (!entropyHistory.length) return;
  const maxAbs = Math.max(4, ...entropyHistory.map((value) => Math.abs(value)));
  const baseline = height / 2;

  sparkCtx.strokeStyle = "rgba(87, 245, 255, 0.9)";
  sparkCtx.lineWidth = 2;
  sparkCtx.beginPath();
  entropyHistory.forEach((value, index) => {
    const x = (index / Math.max(entropyHistory.length - 1, 1)) * (width - 12) + 6;
    const y = baseline - (value / maxAbs) * (height * 0.36);
    if (index === 0) sparkCtx.moveTo(x, y);
    else sparkCtx.lineTo(x, y);
  });
  sparkCtx.stroke();

  sparkCtx.strokeStyle = "rgba(250, 204, 21, 0.26)";
  sparkCtx.beginPath();
  sparkCtx.moveTo(0, baseline);
  sparkCtx.lineTo(width, baseline);
  sparkCtx.stroke();
}

function renderStampGhost() {
  if (!stampGhost) return;
  const anchor = hoverCell || keyboardCell;
  if (mode !== "2d" || activePattern === "none" || !anchor) {
    stampGhost.classList.add("hidden");
    return;
  }
  const coords = PATTERN_COORDS[activePattern] || [];
  const cellWidth = canvas.clientWidth / cols;
  const cellHeight = canvas.clientHeight / rows;
  const wrap = LEVELS[levelSelect.value].wrap2d;
  const cells = document.createDocumentFragment();
  for (const [dr, dc] of coords) {
    let r = anchor.r + dr;
    let c = anchor.c + dc;
    if (wrap) {
      r = (r % rows + rows) % rows;
      c = (c % cols + cols) % cols;
    }
    if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
    const element = document.createElement("span");
    element.className = "stamp-ghost-cell";
    element.style.left = `${c * cellWidth + 1}px`;
    element.style.top = `${r * cellHeight + 1}px`;
    element.style.width = `${Math.max(1, cellWidth - 2)}px`;
    element.style.height = `${Math.max(1, cellHeight - 2)}px`;
    cells.appendChild(element);
  }
  stampGhost.replaceChildren(cells);
  stampGhost.classList.remove("hidden");
}

function drawGrid2d() {
  if (!grid2d.length) return;
  const width = canvas.width;
  const height = canvas.height;
  const cellWidth = width / cols;
  const cellHeight = height / rows;
  const paper = renderStyle.value === "paper";
  const pixels = Math.min(cellWidth, cellHeight);

  if (paper) ctx.fillStyle = "#f5f4e9";
  else {
    const field = ctx.createRadialGradient(width * .48, height * .45, 0, width * .5, height * .5, width * .72);
    field.addColorStop(0, "#142e33");
    field.addColorStop(1, "#081b20");
    ctx.fillStyle = field;
  }
  ctx.fillRect(0, 0, width, height);

  // Every fifth line is a reference axis; no animated noise or fake cells.
  const unit = width / Math.max(1, canvas.clientWidth);
  for (let major = 0; major <= 1; major++) {
    ctx.strokeStyle = paper ? (major ? "#abbeb8" : "#d5ded6") : (major ? "#35565b" : "#223c40");
    ctx.lineWidth = Math.max(.6, unit * (major ? .85 : .5));
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      if (Number(r % 5 === 0) !== major) continue;
      ctx.moveTo(0, r * cellHeight);
      ctx.lineTo(width, r * cellHeight);
    }
    for (let c = 0; c <= cols; c++) {
      if (Number(c % 5 === 0) !== major) continue;
      ctx.moveTo(c * cellWidth, 0);
      ctx.lineTo(c * cellWidth, height);
    }
    ctx.stroke();
  }

  const inset = Math.min(pixels * .09, Math.max(.6, unit * 1.45));
  const sizeW = Math.max(1, cellWidth - inset * 2);
  const sizeH = Math.max(1, cellHeight - inset * 2);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid2d[r][c] !== 1) continue;
      const age = ageGrid2d[r][c] || 1;
      const x = c * cellWidth + inset;
      const y = r * cellHeight + inset;
      if (paper || pixels < 9 * unit) {
        ctx.fillStyle = rgb(getCellColorFromAge(age, paper));
        ctx.fillRect(x, y, sizeW, sizeH);
      } else {
        ctx.drawImage(getCellSprite(age), x, y, sizeW, sizeH);
      }
    }
  }
  const cursor = hoverCell || keyboardCell;
  if (cursor && cursor.r >= 0 && cursor.r < rows && cursor.c >= 0 && cursor.c < cols) {
    ctx.strokeStyle = paper ? "#244e51" : "#e0fff3";
    ctx.lineWidth = Math.max(1, unit * 1.3);
    ctx.strokeRect(cursor.c * cellWidth + .5 * unit, cursor.r * cellHeight + .5 * unit, cellWidth - unit, cellHeight - unit);
  }
  renderStampGhost();
}

function resetGrid2d() {
  fitSimulationViewport();
  grid2d = makeGrid2d(rows, cols);
  ageGrid2d = makeAgeGrid2d(rows, cols);
  generation = 0;
  previousLiveCount = 0;
  entropyHistory = [];
  universalityShown = false;
  if (universalityToast) universalityToast.classList.add("hidden");
  drawGrid2d();
  updateStats();
}

function resetGrid3d() {
  grid3d = makeGrid3d(voxelSize);
  ageGrid3d = makeAgeGrid3d(voxelSize);
  generation = 0;
  previousLiveCount = 0;
  entropyHistory = [];
  universalityShown = false;
  if (universalityToast) universalityToast.classList.add("hidden");
  drawGrid3d();
  updateStats();
}

function neighbors2d(r, c, wrapMode) {
  let n = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;

      let nr = r + dr;
      let nc = c + dc;
      if (wrapMode) {
        nr = (nr + rows) % rows;
        nc = (nc + cols) % cols;
        n += grid2d[nr][nc];
      } else if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        n += grid2d[nr][nc];
      }
    }
  }
  return n;
}

function step2d() {
  const next = makeGrid2d(rows, cols);
  const nextAge = makeAgeGrid2d(rows, cols);
  const { births, survives } = parseRule(currentRule2d());
  const wrapMode = LEVELS[levelSelect.value].wrap2d;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const alive = grid2d[r][c] === 1;
      const n = neighbors2d(r, c, wrapMode);
      if (!alive && births.has(n)) {
        next[r][c] = 1;
        nextAge[r][c] = 1;
      } else if (alive && survives.has(n)) {
        next[r][c] = 1;
        nextAge[r][c] = ageGrid2d[r][c] + 1;
      }
    }
  }

  grid2d = next;
  ageGrid2d = nextAge;
  generation += 1;
  drawGrid2d();
  updateStats();
}

function neighbors3d(x, y, z, wrapMode) {
  let n = 0;

  for (let dz = -1; dz <= 1; dz += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0 && dz === 0) continue;

        let nx = x + dx;
        let ny = y + dy;
        let nz = z + dz;

        if (wrapMode) {
          nx = (nx + voxelSize) % voxelSize;
          ny = (ny + voxelSize) % voxelSize;
          nz = (nz + voxelSize) % voxelSize;
          n += grid3d[idx3d(nx, ny, nz)];
        } else if (nx >= 0 && nx < voxelSize && ny >= 0 && ny < voxelSize && nz >= 0 && nz < voxelSize) {
          n += grid3d[idx3d(nx, ny, nz)];
        }
      }
    }
  }

  return n;
}

function step3d() {
  const next = makeGrid3d(voxelSize);
  const nextAge = makeAgeGrid3d(voxelSize);
  const { births, survives } = parseRule(voxelRuleSelect.value);
  const wrapMode = LEVELS[levelSelect.value].wrap3d;

  for (let z = 0; z < voxelSize; z += 1) {
    for (let y = 0; y < voxelSize; y += 1) {
      for (let x = 0; x < voxelSize; x += 1) {
        const i = idx3d(x, y, z);
        const alive = grid3d[i] === 1;
        const n = neighbors3d(x, y, z, wrapMode);

        if (!alive && births.has(n)) {
          next[i] = 1;
          nextAge[i] = 1;
        } else if (alive && survives.has(n)) {
          next[i] = 1;
          nextAge[i] = ageGrid3d[i] + 1;
        }
      }
    }
  }

  grid3d = next;
  ageGrid3d = nextAge;
  generation += 1;
  drawGrid3d();
  updateStats();
}

function randomize2d() {
  const fillChance = LEVELS[levelSelect.value].randomFill2d;
  grid2d = makeGrid2d(rows, cols);
  ageGrid2d = makeAgeGrid2d(rows, cols);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const alive = Math.random() < fillChance ? 1 : 0;
      grid2d[r][c] = alive;
      ageGrid2d[r][c] = alive ? 1 : 0;
    }
  }
  generation = 0;
  previousLiveCount = 0;
  entropyHistory = [];
  universalityShown = false;
  if (universalityToast) universalityToast.classList.add("hidden");
  drawGrid2d();
  updateStats();
}

function randomize3d() {
  const fillChance = LEVELS[levelSelect.value].randomFill3d;
  grid3d = makeGrid3d(voxelSize);
  ageGrid3d = makeAgeGrid3d(voxelSize);

  for (let i = 0; i < grid3d.length; i += 1) {
    const alive = Math.random() < fillChance ? 1 : 0;
    grid3d[i] = alive;
    ageGrid3d[i] = alive ? 1 : 0;
  }

  generation = 0;
  previousLiveCount = 0;
  entropyHistory = [];
  universalityShown = false;
  if (universalityToast) universalityToast.classList.add("hidden");
  drawGrid3d();
  updateStats();
}

function injectPatternAt(anchorRow, anchorCol, coords) {
  const wrapMode = LEVELS[levelSelect.value].wrap2d;
  for (const [rowOffset, colOffset] of coords) {
    let nr = anchorRow + rowOffset;
    let nc = anchorCol + colOffset;
    if (wrapMode) {
      nr = (nr + rows) % rows;
      nc = (nc + cols) % cols;
    }
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
    grid2d[nr][nc] = 1;
    ageGrid2d[nr][nc] = 1;
  }
}

function applyPattern2d(name) {
  if (name === "none") return;
  const coords = PATTERN_COORDS[name] || [];
  if (!coords.length) return;
  const r = coords.map(pair => pair[0]), c = coords.map(pair => pair[1]);
  const height = Math.max(...r) - Math.min(...r) + 1;
  const width = Math.max(...c) - Math.min(...c) + 1;
  if (height > rows || width > cols) {
    hintText.textContent = "This stamp is too large for the current grid. Select a larger level in Controls.";
    return;
  }
  const centerR = Math.floor((rows - height) / 2) - Math.min(...r);
  const centerC = Math.floor((cols - width) / 2) - Math.min(...c);
  injectPatternAt(centerR, centerC, coords);
  drawGrid2d();
  updateStats();
}

function setVoxelCell(x, y, z, value) {
  if (x < 0 || x >= voxelSize || y < 0 || y >= voxelSize || z < 0 || z >= voxelSize) return;
  grid3d[idx3d(x, y, z)] = value;
  ageGrid3d[idx3d(x, y, z)] = value ? 1 : 0;
}

function applySeed3d(name) {
  resetGrid3d();
  const c = Math.floor(voxelSize / 2);

  if (name === "random") {
    randomize3d();
    return;
  }

  if (name === "cluster") {
    for (let z = c - 1; z <= c + 1; z += 1) {
      for (let y = c - 1; y <= c + 1; y += 1) {
        for (let x = c - 1; x <= c + 1; x += 1) {
          setVoxelCell(x, y, z, 1);
        }
      }
    }
  }

  if (name === "cross") {
    for (let i = -3; i <= 3; i += 1) {
      setVoxelCell(c + i, c, c, 1);
      setVoxelCell(c, c + i, c, 1);
      setVoxelCell(c, c, c + i, 1);
    }
  }

  if (name === "shell") {
    const radius = 3;
    for (let z = -radius; z <= radius; z += 1) {
      for (let y = -radius; y <= radius; y += 1) {
        for (let x = -radius; x <= radius; x += 1) {
          const edge =
            Math.abs(x) === radius ||
            Math.abs(y) === radius ||
            Math.abs(z) === radius;
          if (edge) {
            setVoxelCell(c + x, c + y, c + z, 1);
          }
        }
      }
    }
  }

  generation = 0;
  drawGrid3d();
  updateStats();
}

function pointerToCell2d(evt) {
  const rect = canvas.getBoundingClientRect();
  const x = evt.clientX - rect.left;
  const y = evt.clientY - rect.top;
  const c = Math.floor((x / rect.width) * cols);
  const r = Math.floor((y / rect.height) * rows);
  return { r, c };
}

function toggleCell2d(evt, paintValue = null) {
  const { r, c } = pointerToCell2d(evt);
  if (r < 0 || r >= rows || c < 0 || c >= cols) return;

  if (paintValue === null) {
    grid2d[r][c] = grid2d[r][c] ? 0 : 1;
    ageGrid2d[r][c] = grid2d[r][c] ? 1 : 0;
  } else {
    grid2d[r][c] = paintValue;
    ageGrid2d[r][c] = paintValue ? 1 : 0;
  }

  drawGrid2d();
  updateStats();
}

function setActivePattern(name) {
  activePattern = name;
  patternButtons.forEach((button) => {
    const selected = button.dataset.preset === name;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  applyPatternBtn.disabled = mode === "2d" && name === "none";
  hintText.textContent = name === "none"
    ? HINT_2D
    : `${name} stamp selected. Point at a cell to preview, then click to place it.`;
  drawGrid2d();
}

function setRunning(state) {
  running = state;
  startPauseBtn.textContent = running ? "Ⅱ  Pause" : "▶  Start";
  startPauseBtn.setAttribute("aria-label", running ? "Pause simulation" : "Start simulation");
  fieldStatus.textContent = running ? "Running" : "Paused";
  fieldStatus.dataset.running = String(running);
  stepBtn.disabled = running;

  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }

  if (running) {
    const intervalMs = Math.max(40, Math.floor(1000 / Number(speedRange.value)));
    timerId = setInterval(() => {
      if (mode === "2d") {
        step2d();
      } else {
        step3d();
      }
    }, intervalMs);
  }
}

function updateFieldDimensions() {
  const size = mode === "2d" ? `${cols} × ${rows}` : `${voxelSize}³`;
  const rule = mode === "2d" ? currentRule2d() : voxelRuleSelect.value;
  fieldDimensions.textContent = `${size} · ${rule.toUpperCase()}`;
}
function updateSummary() {
  updateFieldDimensions();
  const cfg = LEVELS[levelSelect.value];
  levelSummary.textContent = mode === "2d" ? cfg.summary2d : cfg.summary3d;
}

function applyLevel(levelName) {
  const cfg = LEVELS[levelName];
  hoverCell = keyboardCell = null;
  rows = cfg.rows;
  cols = cfg.cols;
  voxelSize = cfg.voxels;
  speedRange.value = String(cfg.speed);
  speedValue.textContent = String(cfg.speed);
  updateSummary();
  fitSimulationViewport();

  setRunning(false);

  if (mode === "2d") {
    resetGrid2d();
  } else {
    resetGrid3d();
    rebuildVoxelMesh();
    drawGrid3d();
  }
}

function updateModeUi() {
  const is3d = mode === "3d";

  rule2dWrap.classList.toggle("hidden", is3d);
  rule3dWrap.classList.toggle("hidden", !is3d);
  patternWrap.classList.toggle("hidden", is3d);
  seedWrap.classList.toggle("hidden", !is3d);

  canvas.classList.toggle("hidden", is3d);
  voxelViewport.classList.toggle("hidden", !is3d);

  applyPatternBtn.textContent = is3d ? "Place voxel seed" : "Place at center";
  applyPatternBtn.disabled = !is3d && activePattern === "none";
  document.getElementById("renderStyleWrap").classList.toggle("hidden", is3d);
  document.getElementById("patternInstructions").textContent = is3d
    ? "Choose a 3D seed and place it in the volume."
    : "Select a stamp, then click the grid or place it at the center.";
  syncPalette();
  hintText.textContent = is3d
    ? HINT_3D
    : (activePattern === "none"
      ? HINT_2D
      : `Stamp Tool: ${activePattern} selected. Move over the grid to preview, then click to inject the organism.`);
  if (is3d) {
    hoverCell = null;
    renderStampGhost();
  }
}

async function initThreeIfNeeded() {
  if (threeReady) return true;

  if (!THREE || !OrbitControls) {
    try {
      const mod = await import("../../vendor/three-bundle.min.js");
      THREE = mod.THREE;
      OrbitControls = mod.OrbitControls;
    } catch (error) {
      console.error("3D module load failed:", error);
      levelSummary.textContent = "3D mode unavailable right now. 2D mode is still available.";
      return false;
    }
  }

  const surface = document.createElement("canvas");
  voxelViewport.replaceChildren(surface);
  try {
    const setup = createScene(surface, { THREE, fov: 42, far: 300, clearColor: 0x09191e, maxPixels: 1400000 });
    ({ scene, camera, renderer, syncSize: syncThreeSize } = setup);
  } catch (error) {
    console.warn("3D rendering unavailable:", error);
    voxelViewport.replaceChildren();
    return false;
  }
  scene.background = new THREE.Color(0x09191e);
  camera.position.set(24, 22, 26);
  const ambient = new THREE.HemisphereLight(0xe2fff9, 0x183742, 1.25);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xe5fff1, 2.05);
  keyLight.position.set(12, 22, 18);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x70baff, 1.15);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.target.set(0, 0, 0);
  controls.minDistance = 5;
  controls.maxDistance = 100;

  voxelGeometry = new THREE.BoxGeometry(.92, .92, .92);
  voxelMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: .48, metalness: .06,
    emissive: 0x14373b, emissiveIntensity: .24
  });

  threeReady = true;
  resizeThree();

  if (!threeAnimating) {
    animateThree();
  }

  return true;
}

function animateThree() {
  if (!threeReady) return;
  threeAnimating = true;

  const frame = () => {
    if (!threeReady) {
      threeAnimating = false;
      return;
    }

    if (mode === "3d" && document.visibilityState === "visible") {
      if (controls) controls.update();
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

function rebuildVoxelMesh() {
  if (!threeReady) return;

  if (voxelMesh) {
    scene.remove(voxelMesh);
    voxelMesh.dispose();
  }

  const maxInstances = voxelSize * voxelSize * voxelSize;
  voxelMesh = new THREE.InstancedMesh(voxelGeometry, voxelMaterial, maxInstances);
  voxelMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(voxelMesh);
  if (voxelBounds) {
    scene.remove(voxelBounds);
    voxelBounds.traverse(object => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
  }
  voxelBounds = new THREE.Group();
  const box = new THREE.BoxGeometry(voxelSize, voxelSize, voxelSize);
  const edges = new THREE.EdgesGeometry(box);
  box.dispose();
  const frame = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
    color: 0x609f9c, transparent: true, opacity: .55
  }));
  voxelBounds.add(frame);
  const floor = new THREE.GridHelper(voxelSize, voxelSize, 0x5b9c97, 0x34565a);
  floor.position.y = -voxelSize / 2;
  voxelBounds.add(floor);
  scene.add(voxelBounds);
  camera.position.set(voxelSize * 1.45, voxelSize * 1.3, voxelSize * 1.55);
  controls.target.set(0, 0, 0);
  controls.update();
}

function drawGrid3d() {
  if (!threeReady || !voxelMesh) return;

  const dummy = new THREE.Object3D();
  const offset = (voxelSize - 1) / 2;
  let instanceCount = 0;
  const palette = new Map();

  for (let z = 0; z < voxelSize; z += 1) {
    for (let y = 0; y < voxelSize; y += 1) {
      for (let x = 0; x < voxelSize; x += 1) {
        const i = idx3d(x, y, z);
        if (grid3d[i] !== 1) continue;

        const age = ageGrid3d[i] || 1;
        dummy.position.set(x - offset, y - offset, z - offset);
        dummy.updateMatrix();
        voxelMesh.setMatrixAt(instanceCount, dummy.matrix);
        const ageKey = Math.min(age, 51);
        if (!palette.has(ageKey)) {
          const [r, g, b] = getCellColorFromAge(age);
          palette.set(ageKey, new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace));
        }
        voxelMesh.setColorAt(instanceCount, palette.get(ageKey));
        instanceCount += 1;
      }
    }
  }

  voxelMesh.count = instanceCount;
  voxelMesh.instanceMatrix.needsUpdate = true;
  if (voxelMesh.instanceColor) voxelMesh.instanceColor.needsUpdate = true;
  // Instances move as generations evolve; the domain bounds remain fixed.
  voxelMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(3) * voxelSize / 2);
}

function resizeThree() {
  fitSimulationViewport();
  if (!threeReady || voxelViewport.classList.contains("hidden")) return;

  syncThreeSize?.();
}

async function switchMode(nextMode) {
  mode = nextMode;
  setRunning(false);
  updateModeUi();

  if (mode === "3d") {
    const ok = await initThreeIfNeeded();
    if (!ok) {
      modeSelect.value = "2d";
      mode = "2d";
      updateModeUi();
      hintText.textContent = "3D rendering is unavailable on this device. The 2D grid remains available.";
    }
  }

  fitSimulationViewport();
  applyLevel(levelSelect.value);
  if (mode === "3d" && countLive3d() === 0) {
    applySeed3d(seedSelect.value);
  }
  resizeThree();
}

modeSelect.addEventListener("change", () => {
  switchMode(modeSelect.value).catch((error) => {
    console.error("Mode switch failed:", error);
  });
});

levelSelect.addEventListener("change", () => {
  applyLevel(levelSelect.value);
  if (mode === "3d" && countLive3d() === 0) {
    applySeed3d(seedSelect.value);
  }
});

speedRange.addEventListener("input", () => {
  speedValue.textContent = speedRange.value;
  if (running) setRunning(true);
});

const syncLiveColor = () => {
  applyLiveCellColor(liveColorInput.value);
};

liveColorInput.addEventListener("input", syncLiveColor);
liveColorInput.addEventListener("change", syncLiveColor);
renderStyle.addEventListener("change", () => {
  syncPalette();
  if (mode === "2d") drawGrid2d();
});
voxelRuleSelect.addEventListener("change", updateFieldDimensions);

if (beginnerModeBtn && advancedModeBtn) {
  beginnerModeBtn.addEventListener("click", () => {
    setLearningMode("beginner");
  });

  advancedModeBtn.addEventListener("click", () => {
    setLearningMode("advanced");
  });
}

if (worksheetBtn) {
  worksheetBtn.addEventListener("click", () => {
    const active = document.body.classList.toggle("worksheet-mode");
    worksheetBtn.textContent = active ? "Exit Worksheet" : "Worksheet Mode";
  });
}

if (glossaryDefinition && termChips.length > 0) {
  for (const chip of termChips) {
    chip.addEventListener("click", () => {
      for (const other of termChips) {
        other.classList.remove("is-active");
      }
      chip.classList.add("is-active");
      const term = chip.textContent ? chip.textContent.trim() : "term";
      const definition = chip.dataset.definition || "Definition unavailable.";
      glossaryDefinition.textContent = `${term}: ${definition}`;
    });
  }
}

startPauseBtn.addEventListener("click", () => {
  if (!running && mode === "3d" && countLive3d() === 0) {
    applySeed3d(seedSelect.value);
  }
  setRunning(!running);
});

stepBtn.addEventListener("click", () => {
  if (running) return;
  if (mode === "2d") {
    step2d();
  } else {
    step3d();
  }
});

randomBtn.addEventListener("click", () => {
  setRunning(false);
  if (mode === "2d") {
    randomize2d();
  } else {
    randomize3d();
  }
});

clearBtn.addEventListener("click", () => {
  setRunning(false);
  if (mode === "2d") {
    resetGrid2d();
  } else {
    resetGrid3d();
  }
});

applyPatternBtn.addEventListener("click", () => {
  setRunning(false);
  if (mode === "2d") {
    applyPattern2d(activePattern === "none" ? "glider" : activePattern);
  } else {
    applySeed3d(seedSelect.value);
  }
});

canvas.addEventListener("pointerdown", (evt) => {
  if (mode !== "2d") return;
  keyboardCell = null;
  hoverCell = pointerToCell2d(evt);
  pointerDown = true;
  canvas.setPointerCapture?.(evt.pointerId);
  if (activePattern !== "none") {
    const { r, c } = pointerToCell2d(evt);
    injectPatternAt(r, c, PATTERN_COORDS[activePattern] || []);
    drawGrid2d();
    updateStats();
    return;
  }
  toggleCell2d(evt);
});

canvas.addEventListener("pointermove", (evt) => {
  if (mode !== "2d") return;
  const nextHover = pointerToCell2d(evt);
  if (hoverCell?.r === nextHover.r && hoverCell?.c === nextHover.c) return;
  hoverCell = nextHover;
  if (!pointerDown || activePattern !== "none") {
    drawGrid2d();
    return;
  }
  toggleCell2d(evt, 1);
});

window.addEventListener("pointerup", () => { pointerDown = false; });
canvas.addEventListener("pointercancel", () => { pointerDown = false; hoverCell = null; drawGrid2d(); });

canvas.addEventListener("pointerleave", () => {
  hoverCell = null;
  drawGrid2d();
});

canvas.addEventListener("keydown", event => {
  if (mode !== "2d") return;
  if (event.code === "Space") {
    event.preventDefault();
    setRunning(!running);
    return;
  }
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"].includes(event.key)) return;
  event.preventDefault();
  hoverCell = null;
  keyboardCell ||= { r: Math.floor(rows / 2), c: Math.floor(cols / 2) };
  const { r, c } = keyboardCell;
  if (event.key === "Enter") {
    if (activePattern === "none") {
      grid2d[r][c] = grid2d[r][c] ? 0 : 1;
      ageGrid2d[r][c] = grid2d[r][c] ? 1 : 0;
    } else injectPatternAt(r, c, PATTERN_COORDS[activePattern] || []);
    updateStats();
  } else {
    keyboardCell.r = Math.max(0, Math.min(rows - 1, r + (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0)));
    keyboardCell.c = Math.max(0, Math.min(cols - 1, c + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0)));
  }
  drawGrid2d();
});
canvas.addEventListener("blur", () => { keyboardCell = null; drawGrid2d(); });

function renderPatternPreviews() {
  for (const button of patternButtons) {
    const preview = document.createElement("canvas");
    preview.className = "life-pattern-icon";
    preview.width = 200; preview.height = 72;
    preview.setAttribute("aria-hidden", "true");
    const g = preview.getContext("2d");
    const coords = PATTERN_COORDS[button.dataset.preset] || [];
    g.fillStyle = "#0b2125";
    g.fillRect(0, 0, 200, 72);
    if (coords.length) {
      const rr = coords.map(c => c[0]); const cc = coords.map(c => c[1]);
      const minR = Math.min(...rr), minC = Math.min(...cc);
      const h = Math.max(...rr) - minR + 1, w = Math.max(...cc) - minC + 1;
      const unit = Math.min(19, Math.floor(62 / h), Math.floor(184 / w));
      const ox = (200 - w * unit) / 2, oy = (72 - h * unit) / 2;
      g.fillStyle = "#6fd8c7";
      for (const [r, c] of coords) g.fillRect(ox + (c - minC) * unit, oy + (r - minR) * unit, Math.max(1, unit - 1), Math.max(1, unit - 1));
    } else {
      g.strokeStyle = "#8be7cf"; g.lineWidth = 3;
      g.strokeRect(85, 21, 30, 30);
      g.beginPath(); g.moveTo(100, 13); g.lineTo(100, 59); g.moveTo(77, 36); g.lineTo(123, 36); g.stroke();
    }
    button.prepend(preview);
  }
}
renderPatternPreviews();

patternButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActivePattern(button.dataset.preset || "none");
  });
});

// Use the stage's actual available height so site skins, large fonts and
// fullscreen toolbars do not push playback or the bottom of the board off screen.
function fitWorkspace() {
  const stacked = window.innerWidth <= 760;
  if (stacked) {
    studio.style.removeProperty("--life-board-limit");
    studio.style.removeProperty("--life-inspector-limit");
    return;
  }
  const full = document.fullscreenElement === studio || studio.classList.contains("creation-app-expanded");
  const scrollRoot = full ? studio : document.querySelector(".ll-sim");
  const workspace = studio.querySelector(".life-workspace");
  const observation = studio.querySelector(".life-observation");
  if (!scrollRoot || !workspace || !observation || !canvasWrap.offsetHeight) return;
  const start = workspace.getBoundingClientRect().top - scrollRoot.getBoundingClientRect().top + scrollRoot.scrollTop;
  const overhead = observation.offsetHeight - canvasWrap.offsetHeight;
  const limit = Math.max(175, Math.floor(scrollRoot.clientHeight - start - overhead - 29));
  const value = `${limit}px`;
  if (studio.style.getPropertyValue("--life-board-limit") !== value) studio.style.setProperty("--life-board-limit", value);
  studio.style.setProperty("--life-inspector-limit", `${Math.max(240, scrollRoot.clientHeight - start - 12)}px`);
}
function resizeSimulation() {
  fitWorkspace();
  fitSimulationViewport();
  if (mode === "2d") drawGrid2d();
  else resizeThree();
}
const viewportObserver = new ResizeObserver(() => {
  fitSimulationViewport();
  if (mode === "2d") drawGrid2d();
  else resizeThree();
});
viewportObserver.observe(canvasWrap);
let fitFrame = 0;
function scheduleFit() {
  if (fitFrame) cancelAnimationFrame(fitFrame);
  fitFrame = requestAnimationFrame(() => {
    fitFrame = 0;
    resizeSimulation();
  });
}
document.fonts?.ready.then(scheduleFit);
window.addEventListener("load", scheduleFit);
window.addEventListener("resize", scheduleFit);
document.addEventListener("creation-app-resize", scheduleFit);
scheduleFit();

switchMode("2d").then(() => {
  // An intentionally paused starter specimen: a moving glider, an oscillator,
  // and a still life. Clear gives students an empty board at any time.
  injectPatternAt(3, 3, PATTERN_COORDS.glider);
  injectPatternAt(6, 14, PATTERN_COORDS.blinker);
  injectPatternAt(14, 5, PATTERN_COORDS.block);
  previousLiveCount = countLive2d();
  drawGrid2d();
  updateStats();
}).catch(error => console.error("Initial mode setup failed:", error));

setLearningMode(document.body.classList.contains("mode-advanced") ? "advanced" : "beginner");
setActivePattern("none");

// Custom birth/survival rule typed by the student (e.g. B36/S23).
function syncCustomRuleUi() {
  updateFieldDimensions();
  const isCustom = ruleSelect.value === "custom";
  customRuleWrap?.classList.toggle("hidden", !isCustom);
  if (!isCustom || !customRuleInput || !customRuleStatus) return;
  const typed = customRuleInput.value.replace(/\s+/g, "");
  const ok = RULE_PATTERN.test(typed);
  customRuleInput.setAttribute("aria-invalid", ok ? "false" : "true");
  customRuleStatus.textContent = ok
    ? `Running ${typed.toUpperCase()}.`
    : "Use the form B…/S… with digits 0–8, like B36/S23. Falling back to B3/S23.";
}

ruleSelect.addEventListener("change", syncCustomRuleUi);
customRuleInput?.addEventListener("input", syncCustomRuleUi);
syncCustomRuleUi();

// Lesson hooks: buttons in the teaching sections load a named pattern into
// the studio, centered by its bounding box so wide patterns (the gun) fit.
const PATTERN_LEVEL = { dot: "advanced", gosper: "advanced", pentadecathlon: "advanced", rpentomino: "advanced", acorn: "advanced", diehard: "advanced" };

async function loadLessonPattern(name, { rule = null, level = null } = {}) {
  const isRandom = name === "random";
  const coords = isRandom ? [] : PATTERN_COORDS[name];
  if (!coords) return;
  if (mode !== "2d") {
    modeSelect.value = "2d";
    await switchMode("2d");
  }
  if (rule) {
    const known = Array.from(ruleSelect.options).some((opt) => opt.value === rule);
    if (known) {
      ruleSelect.value = rule;
    } else if (customRuleInput) {
      ruleSelect.value = "custom";
      customRuleInput.value = rule;
    }
    syncCustomRuleUi();
  }
  const targetLevel = level || PATTERN_LEVEL[name] || "intermediate";
  levelSelect.value = targetLevel;
  applyLevel(targetLevel);
  resetGrid2d();
  let minR = Infinity; let maxR = -Infinity; let minC = Infinity; let maxC = -Infinity;
  for (const [r, c] of coords) {
    minR = Math.min(minR, r); maxR = Math.max(maxR, r);
    minC = Math.min(minC, c); maxC = Math.max(maxC, c);
  }
  const offR = Math.floor(rows / 2) - Math.round((minR + maxR) / 2);
  const offC = Math.floor(cols / 2) - Math.round((minC + maxC) / 2);
  for (const [r, c] of coords) {
    const nr = r + offR;
    const nc = c + offC;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      grid2d[nr][nc] = 1;
      ageGrid2d[nr][nc] = 1;
    }
  }
  if (isRandom) {
    randomize2d();
  } else {
    generation = 0;
    entropyHistory = [];
    previousLiveCount = countLive2d();
    drawGrid2d();
    updateStats();
  }
  document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

window.LifeLab = { loadPattern: loadLessonPattern, patterns: PATTERN_COORDS };
document.addEventListener("click", (evt) => {
  const btn = evt.target.closest("[data-load-pattern]");
  if (!btn) return;
  loadLessonPattern(btn.dataset.loadPattern, { rule: btn.dataset.rule || null, level: btn.dataset.level || null });
});

const inspectorTabs = [...studio.querySelectorAll('[role="tab"]')];
for (const tab of inspectorTabs) {
  tab.addEventListener("keydown", event => {
    const index = inspectorTabs.indexOf(tab);
    const next = event.key === "ArrowRight" ? (index + 1) % inspectorTabs.length :
      event.key === "ArrowLeft" ? (index + inspectorTabs.length - 1) % inspectorTabs.length :
      event.key === "Home" ? 0 : event.key === "End" ? inspectorTabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    inspectorTabs[next].focus();
    inspectorTabs[next].click();
  });
}
