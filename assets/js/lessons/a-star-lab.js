const gridEl = document.getElementById("astar-grid");
const statusEl = document.getElementById("astar-status");
const cellDescriptionEl = document.getElementById("astar-cell-description");
const widthEl = document.getElementById("astar-grid-width");
const heightEl = document.getElementById("astar-grid-height");
const themeEl = document.getElementById("astar-theme");
const aiNameEl = document.getElementById("astar-ai-name");
const buildGridBtn = document.getElementById("astar-build-grid");
const modeEl = document.getElementById("astar-mode");
const heuristicEl = document.getElementById("astar-heuristic");
const fuelLabelEl = document.getElementById("astar-fuel-label");
const fuelInputEl = document.getElementById("astar-fuel-limit");
const speedEl = document.getElementById("astar-speed");
const runBtn = document.getElementById("astar-run");
const stepBtn = document.getElementById("astar-step");
const clearBtn = document.getElementById("astar-clear-search");
const toolButtons = Array.from(document.querySelectorAll(".astar-tool[data-tool]"));
const toolStartBtn = document.getElementById("astar-tool-start");
const toolGoalBtn = document.getElementById("astar-tool-goal");
const toolBlockedBtn = document.getElementById("astar-tool-blocked");
const toolSandBtn = document.getElementById("astar-tool-sand");

const missionTitleEl = document.getElementById("astar-mission-title");
const missionSubtitleEl = document.getElementById("astar-mission-subtitle");
const missionNarrativeEl = document.getElementById("astar-mission-narrative");
const legendStartEl = document.getElementById("astar-legend-start");
const legendGoalEl = document.getElementById("astar-legend-goal");
const legendBlockedEl = document.getElementById("astar-legend-blocked");
const legendSlowEl = document.getElementById("astar-legend-slow");

const instrumentG = document.getElementById("astar-g");
const instrumentH = document.getElementById("astar-h");
const instrumentF = document.getElementById("astar-f");

const nodesExpandedEl = document.getElementById("astar-nodes-expanded");
const pathCostEl = document.getElementById("astar-path-cost");
const solveTimeEl = document.getElementById("astar-time");
const optimalityEl = document.getElementById("astar-optimality");
const compareBodyEl = document.getElementById("astar-compare-body");

const scrubberEl = document.getElementById("astar-scrubber");
const playPauseBtn = document.getElementById("astar-play-pause");
const scrubberLabelEl = document.getElementById("astar-scrubber-label");
const showHeatmapEl = document.getElementById("astar-show-heatmap");

const required = [
  gridEl,
  statusEl,
  cellDescriptionEl,
  widthEl,
  heightEl,
  themeEl,
  aiNameEl,
  buildGridBtn,
  modeEl,
  heuristicEl,
  fuelLabelEl,
  fuelInputEl,
  speedEl,
  runBtn,
  stepBtn,
  clearBtn,
  toolStartBtn,
  toolGoalBtn,
  toolBlockedBtn,
  toolSandBtn,
  missionTitleEl,
  missionSubtitleEl,
  missionNarrativeEl,
  legendStartEl,
  legendGoalEl,
  legendBlockedEl,
  legendSlowEl,
  instrumentG,
  instrumentH,
  instrumentF,
  nodesExpandedEl,
  pathCostEl,
  solveTimeEl,
  optimalityEl,
  compareBodyEl,
  scrubberEl,
  playPauseBtn,
  scrubberLabelEl,
  showHeatmapEl
];

if (required.some((node) => !node)) {
  throw new Error("A* lab failed to initialize. Missing required DOM nodes.");
}

const TERRAIN = {
  clear: 1,
  sand: 3,
  blocked: Infinity
};

const PLATFORMER = {
  maxRunSpeed: 2,
  jumpVelocity: -4,
  maxFallSpeed: 3,
  gravity: 1,
  reversePenalty: 0.35,
  jumpPenalty: 0.45,
  airControlPenalty: 0.1,
  momentumPenalty: 0.08,
  hazardPenalty: 2
};

const THEMES = {
  mars: {
    title: "Rescue Grid: The A* Mission",
    subtitle: "Find a route, test your prediction, and discover how A* (say “A-star”) chooses where to look next.",
    startLabel: "Rover",
    goalLabel: "Beacon",
    blockedLabel: "Craters",
    slowLabel: "Sand",
    startSymbol: "🤖",
    goalSymbol: "📡",
    blockedSymbol: "🪨",
    slowSymbol: "🟡",
    narrative: "Navigate across the Martian surface to reach the rescue beacon while avoiding craters and slow sand zones.",
    bg: "#f9ebe0",
    bgDark: "#241814"
  },
  restaurant: {
    title: "Restaurant AI: Robot Waiter Route",
    subtitle: "Train the robot waiter to deliver food to the right table while avoiding chairs and slippery spills.",
    startLabel: "Robot",
    goalLabel: "Dinner Table",
    blockedLabel: "Chairs",
    slowLabel: "Spill",
    startSymbol: "🤖",
    goalSymbol: "🍽",
    blockedSymbol: "🪑",
    slowSymbol: "🧃",
    narrative: "Train the restaurant robot to deliver food to the correct table while avoiding chairs and slippery spills.",
    bg: "#f8fafc",
    bgDark: "#0f172a"
  },
  car: {
    title: "City Navigator: Self-Driving Car",
    subtitle: "Teach the car to reach its destination by finding the most efficient route through city streets.",
    startLabel: "Car",
    goalLabel: "Destination",
    blockedLabel: "Roadblocks",
    slowLabel: "Traffic",
    startSymbol: "🚗",
    goalSymbol: "🏠",
    blockedSymbol: "🚧",
    slowSymbol: "🚦",
    narrative: "Teach the car how to navigate city streets and reach the destination using the most efficient route.",
    bg: "#e2e8f0",
    bgDark: "#1e293b"
  },
  drone: {
    title: "Delivery Drone: Urban Route Planning",
    subtitle: "Program the drone to deliver a package through the city while avoiding buildings and wind zones.",
    startLabel: "Drone",
    goalLabel: "Delivery House",
    blockedLabel: "Buildings",
    slowLabel: "Wind Zones",
    startSymbol: "🚁",
    goalSymbol: "📦",
    blockedSymbol: "🏢",
    slowSymbol: "🌬",
    narrative: "Program the drone to deliver a package through the city while avoiding buildings and strong winds.",
    bg: "#f0f9ff",
    bgDark: "#0c4a6e"
  },
  firefighter: {
    title: "Emergency Route: Firefighter Rescue",
    subtitle: "Find the fastest route through blocked streets to reach the emergency location.",
    startLabel: "Fire Truck",
    goalLabel: "House on Fire",
    blockedLabel: "Debris",
    slowLabel: "Flooded Roads",
    startSymbol: "🚒",
    goalSymbol: "🏠",
    blockedSymbol: "🚧",
    slowSymbol: "🌊",
    narrative: "Find the fastest route through blocked streets to reach the emergency.",
    bg: "#f1f5f9",
    bgDark: "#0f172a"
  },
  hospital: {
    title: "Care Route: Hospital Robot",
    subtitle: "Train the hospital robot nurse to deliver medicine as quickly as possible.",
    startLabel: "Robot Nurse",
    goalLabel: "Patient Room",
    blockedLabel: "Closed Doors",
    slowLabel: "Crowded Hallway",
    startSymbol: "🤖",
    goalSymbol: "🛏",
    blockedSymbol: "🚪",
    slowSymbol: "👥",
    narrative: "Train the hospital robot to bring medicine to the patient as quickly as possible.",
    bg: "#f0fdf4",
    bgDark: "#064e3b"
  },
  treasure: {
    title: "Jungle Quest: Treasure Hunter",
    subtitle: "Plan the safest route through hazards to reach the treasure.",
    startLabel: "Explorer",
    goalLabel: "Treasure",
    blockedLabel: "Jungle",
    slowLabel: "Swamp",
    startSymbol: "🧭",
    goalSymbol: "💰",
    blockedSymbol: "🌳",
    slowSymbol: "🐊",
    narrative: "Find the safest path through the jungle to reach the treasure.",
    bg: "#ecfdf5",
    bgDark: "#022c22"
  },
  mario: {
    title: "Grid Platformer: Mario Adventure",
    subtitle: "Train Mario's AI brain to search with jump arcs, gravity, and momentum on the way to the flag.",
    startLabel: "Mario",
    goalLabel: "Flag",
    blockedLabel: "Blocks",
    slowLabel: "Enemy Tile",
    startSymbol: "🧑",
    goalSymbol: "🏁",
    blockedSymbol: "🧱",
    slowSymbol: "🐢",
    narrative: "Mario Adventure uses platformer physics: legal moves depend on support, gravity, jump height, and momentum, not just adjacent grid squares.",
    bg: "#e0f2fe",
    bgDark: "#0c4a6e"
  }
};

const FALLBACK_AI_NAME = "Byte";

// Every strategy is the same best-first loop with a different priority:
// priority = wg * (cost so far) + wh * (estimate left). BFS ranks by steps
// taken instead of terrain cost, so it ignores sand when choosing.
const STRATEGY = {
  manhattan: { label: "A* · grid steps", h: "manhattan", wg: 1, wh: 1 },
  euclidean: { label: "A* · straight line", h: "euclidean", wg: 1, wh: 1 },
  zero: { label: "Dijkstra", h: "zero", wg: 1, wh: 1 },
  greedy: { label: "Greedy best-first", h: "manhattan", wg: 0, wh: 1 },
  bfs: { label: "Breadth-first (BFS)", h: "zero", wg: 1, wh: 1, unitSteps: true }
};
const STRATEGY_ORDER = ["manhattan", "euclidean", "zero", "greedy", "bfs"];
const HEURISTIC_LABEL = Object.fromEntries(STRATEGY_ORDER.map((key) => [key, STRATEGY[key].label]));

function strategyOf(kind) {
  return STRATEGY[kind] || STRATEGY.manhattan;
}

const state = {
  width: Number(widthEl.value),
  height: Number(heightEl.value),
  cells: [],
  start: { x: 1, y: 1 },
  goal: { x: 10, y: 6 },
  tool: "blocked",
  mode: modeEl.value,
  theme: themeEl.value,
  aiName: aiNameEl.value.trim(),
  heuristic: heuristicEl.value,
  showHeatmap: showHeatmapEl ? showHeatmapEl.checked : true,
  fuelLimit: Number(fuelInputEl.value),
  speed: Number(speedEl.value),
  frames: [],
  frameIndex: 0,
  currentFrame: null,
  timer: null,
  running: false,
  lastResult: null,
  pendingDynamicGrid: null,
  hoveredCell: null
};

function getTheme() {
  return THEMES[state.theme] || THEMES.mars;
}

function getAiName() {
  const candidate = String(state.aiName || "").trim();
  return candidate || FALLBACK_AI_NAME;
}

function modeCopy(mode) {
  const theme = getTheme();
  const ai = getAiName();
  const lowerStart = theme.startLabel.toLowerCase();
  if (mode === "fuel") {
    return `${ai} in Fuel Critical mode: keep total route cost within mission limits.`;
  }
  if (mode === "dynamic") {
    return `${ai} in Dynamic Obstacles mode: ${lowerStart} path may change while searching.`;
  }
  if (mode === "step") {
    return `${ai} in Step mode: press Next step to advance one node at a time.`;
  }
  return `${ai} in Classic mode: balanced route planning.`;
}

function applyThemeUI() {
  const theme = getTheme();

  missionTitleEl.textContent = theme.title;
  missionSubtitleEl.textContent = theme.subtitle;
  missionNarrativeEl.textContent = theme.narrative;

  toolStartBtn.textContent = theme.startLabel;
  toolGoalBtn.textContent = theme.goalLabel;
  toolBlockedBtn.textContent = theme.blockedLabel;
  toolSandBtn.textContent = `${theme.slowLabel} (Cost 3)`;

  legendStartEl.textContent = `${theme.startLabel} (Start)`;
  legendGoalEl.textContent = `${theme.goalLabel} (Goal)`;
  legendBlockedEl.textContent = `${theme.blockedLabel} (Blocked)`;
  legendSlowEl.textContent = `${theme.slowLabel} (Cost 3)`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function keyOf(x, y) {
  return `${x},${y}`;
}

function coordsFromKey(key) {
  const [x, y] = key.split(",").map(Number);
  return { x, y };
}

function cellIndex(x, y) {
  return y * state.width + x;
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < state.width && y < state.height;
}

function terrainAt(cells, x, y) {
  return cells[cellIndex(x, y)] || "clear";
}

function movementCost(cells, x, y) {
  const terrain = terrainAt(cells, x, y);
  return TERRAIN[terrain];
}

function isStart(x, y) {
  return state.start.x === x && state.start.y === y;
}

function isGoal(x, y) {
  return state.goal.x === x && state.goal.y === y;
}

function cloneFrame(frame) {
  return {
    type: frame.type,
    openSet: frame.openSet ? frame.openSet.slice() : [],
    closedSet: frame.closedSet ? frame.closedSet.slice() : [],
    pathSet: frame.pathSet ? frame.pathSet.slice() : [],
    currentKey: frame.currentKey || null,
    g: Number.isFinite(frame.g) ? frame.g : 0,
    h: Number.isFinite(frame.h) ? frame.h : 0,
    f: Number.isFinite(frame.f) ? frame.f : 0,
    expandedCount: frame.expandedCount || 0,
    message: frame.message || ""
  };
}

function heuristicValue(kind, x, y, gx, gy) {
  kind = strategyOf(kind).h;
  if (state.theme === "mario") {
    return platformerHeuristicValue(kind, x, y, gx, gy);
  }

  const dx = Math.abs(gx - x);
  const dy = Math.abs(gy - y);
  if (kind === "euclidean") {
    return Math.hypot(dx, dy);
  }
  if (kind === "zero") {
    return 0;
  }
  return dx + dy;
}

function platformerHeuristicValue(kind, x, y, gx, gy) {
  const dx = Math.abs(gx - x);
  const dy = gy - y;
  const horizontalTicks = Math.ceil(dx / PLATFORMER.maxRunSpeed);
  const verticalTicks = dy < 0
    ? Math.ceil(Math.abs(dy) / Math.abs(PLATFORMER.jumpVelocity))
    : Math.ceil(Math.abs(dy) / PLATFORMER.maxFallSpeed);

  if (kind === "euclidean") {
    return Math.hypot(horizontalTicks, verticalTicks);
  }
  if (kind === "zero") {
    return 0;
  }
  return horizontalTicks + verticalTicks;
}

function chooseBestOpen(openMap) {
  let best = null;
  for (const node of openMap.values()) {
    if (!best) {
      best = node;
      continue;
    }
    if (node.f < best.f) {
      best = node;
      continue;
    }
    if (node.f === best.f && node.h < best.h) {
      best = node;
      continue;
    }
    if (node.f === best.f && node.h === best.h && node.g < best.g) {
      best = node;
    }
  }
  return best;
}

function reconstructPath(cameFrom, goalKey) {
  const path = [goalKey];
  let cursor = goalKey;
  while (cameFrom.has(cursor)) {
    cursor = cameFrom.get(cursor);
    path.unshift(cursor);
  }
  return path;
}

function runGridAStar(cells, start, goal, options) {
  const theme = getTheme();
  const heuristic = options.heuristic || "manhattan";
  const strategy = strategyOf(heuristic);
  const fuelLimit = Number.isFinite(options.fuelLimit) ? options.fuelLimit : Infinity;
  const recordFrames = options.recordFrames !== false;

  const startKey = keyOf(start.x, start.y);
  const goalKey = keyOf(goal.x, goal.y);
  const openMap = new Map();
  const closedSet = new Set();
  const cameFrom = new Map();
  const gScore = new Map();
  const nodeScores = new Map();
  const frames = [];

  const startH = heuristicValue(heuristic, start.x, start.y, goal.x, goal.y);
  const startF = strategy.wh * startH;
  openMap.set(startKey, {
    key: startKey,
    x: start.x,
    y: start.y,
    g: 0,
    rankG: 0,
    h: startH,
    f: startF
  });
  gScore.set(startKey, 0);
  const rankScore = new Map([[startKey, 0]]);
  nodeScores.set(startKey, { g: 0, h: startH, f: startF });

  let expandedCount = 0;
  let success = false;
  let finalKey = null;

  while (openMap.size > 0 && expandedCount < 6000) {
    const current = chooseBestOpen(openMap);
    if (!current) break;

    openMap.delete(current.key);
    if (closedSet.has(current.key)) continue;

    closedSet.add(current.key);
    expandedCount += 1;

    if (current.key === goalKey) {
      success = true;
      finalKey = current.key;
      if (recordFrames) {
        frames.push({
          type: "search",
          openSet: [...openMap.keys()],
          closedSet: [...closedSet],
          pathSet: [],
          currentKey: current.key,
          g: current.g,
          h: current.h,
          f: current.f,
          expandedCount,
          message: `${theme.goalLabel} reached. Reconstructing optimal route.`
        });
      }
      break;
    }

    const neighbors = [
      [current.x + 1, current.y],
      [current.x - 1, current.y],
      [current.x, current.y + 1],
      [current.x, current.y - 1]
    ];

    for (const [nx, ny] of neighbors) {
      if (!inBounds(nx, ny)) continue;
      if (movementCost(cells, nx, ny) === Infinity) continue;

      const neighborKey = keyOf(nx, ny);
      if (closedSet.has(neighborKey)) continue;

      const stepCost = movementCost(cells, nx, ny);
      const tentativeG = current.g + stepCost;
      if (tentativeG > fuelLimit) continue;

      const tentativeRank = current.rankG + (strategy.unitSteps ? 1 : stepCost);
      const previousRank = rankScore.get(neighborKey);
      if (previousRank !== undefined && tentativeRank >= previousRank) continue;

      cameFrom.set(neighborKey, current.key);
      gScore.set(neighborKey, tentativeG);
      rankScore.set(neighborKey, tentativeRank);

      const h = heuristicValue(heuristic, nx, ny, goal.x, goal.y);
      const candidate = {
        key: neighborKey,
        x: nx,
        y: ny,
        g: tentativeG,
        rankG: tentativeRank,
        h,
        f: strategy.wg * tentativeRank + strategy.wh * h
      };

      openMap.set(neighborKey, candidate);
      nodeScores.set(neighborKey, { g: candidate.g, h: candidate.h, f: candidate.f });
    }

    if (recordFrames) {
      frames.push({
        type: "search",
        openSet: [...openMap.keys()],
        closedSet: [...closedSet],
        pathSet: [],
        currentKey: current.key,
        g: current.g,
        h: current.h,
        f: current.f,
        expandedCount,
        message: `Expanding node ${current.key.replace(",", ", ")}.`,
        cameFrom: new Map(cameFrom),
        nodeScores: new Map(nodeScores)
      });
    }
  }

  const path = success ? reconstructPath(cameFrom, finalKey) : [];
  const finalCost = success ? gScore.get(goalKey) : null;

  return {
    success,
    frames,
    path,
    finalCost,
    expandedCount,
    nodeScores,
    closedSet,
    cameFrom,
    message: success ? "Route solved." : "No route under current constraints."
  };
}

function platformerStateKey(x, y, vx, vy) {
  return `${x},${y}|${vx},${vy}`;
}

function isPlatformerSolid(cells, x, y) {
  if (x < 0 || x >= state.width) return true;
  if (y < 0 || y >= state.height) return true;
  return terrainAt(cells, x, y) === "blocked";
}

function hasPlatformerSupport(cells, x, y) {
  return isPlatformerSolid(cells, x, y + 1);
}

function applyPlatformerInput(vx, inputX) {
  let nextVx = vx;

  if (inputX > 0) {
    nextVx += 1;
  } else if (inputX < 0) {
    nextVx -= 1;
  } else if (nextVx > 0) {
    nextVx -= 1;
  } else if (nextVx < 0) {
    nextVx += 1;
  }

  return clamp(nextVx, -PLATFORMER.maxRunSpeed, PLATFORMER.maxRunSpeed);
}

function projectNodesToCells(nodes) {
  const cellKeys = new Set();
  for (const node of nodes) {
    if (!node) continue;
    cellKeys.add(node.cellKey || keyOf(node.x, node.y));
  }
  return [...cellKeys];
}

function projectStateKeysToCells(keys, stateByKey) {
  const cellKeys = new Set();
  for (const stateKey of keys) {
    const node = stateByKey.get(stateKey);
    if (!node) continue;
    cellKeys.add(node.cellKey || keyOf(node.x, node.y));
  }
  return [...cellKeys];
}

function compressPlatformerScoresByCell(stateByKey) {
  const nodeScores = new Map();

  for (const node of stateByKey.values()) {
    const existing = nodeScores.get(node.cellKey);
    if (!existing || node.g < existing.g) {
      nodeScores.set(node.cellKey, { g: node.g, h: node.h, f: node.f });
    }
  }

  return nodeScores;
}

function getPlatformerActions(grounded) {
  if (grounded) {
    return [
      { inputX: -1, jump: false, label: "run left" },
      { inputX: 0, jump: false, label: "wait" },
      { inputX: 1, jump: false, label: "run right" },
      { inputX: -1, jump: true, label: "jump left" },
      { inputX: 0, jump: true, label: "jump straight" },
      { inputX: 1, jump: true, label: "jump right" }
    ];
  }

  return [
    { inputX: -1, jump: false, label: "air drift left" },
    { inputX: 0, jump: false, label: "coast" },
    { inputX: 1, jump: false, label: "air drift right" }
  ];
}

function simulatePlatformerStep(cells, node, action) {
  const wasGrounded = hasPlatformerSupport(cells, node.x, node.y);
  let nextVx = applyPlatformerInput(node.vx, action.inputX);
  let nextVy = wasGrounded
    ? (action.jump ? PLATFORMER.jumpVelocity : 0)
    : clamp(node.vy + PLATFORMER.gravity, PLATFORMER.jumpVelocity, PLATFORMER.maxFallSpeed);

  let x = node.x;
  let y = node.y;
  let touchedHazard = false;
  const trail = [keyOf(x, y)];
  const horizontalDir = Math.sign(nextVx);
  const verticalDir = Math.sign(nextVy);
  const totalHorizontalSteps = Math.abs(nextVx);
  const totalVerticalSteps = Math.abs(nextVy);
  const microSteps = Math.max(totalHorizontalSteps, totalVerticalSteps, 1);

  let movedX = 0;
  let movedY = 0;

  for (let step = 0; step < microSteps; step += 1) {
    if (movedY < totalVerticalSteps) {
      const targetY = y + verticalDir;
      if (isPlatformerSolid(cells, x, targetY)) {
        nextVy = 0;
        movedY = totalVerticalSteps;
      } else {
        y = targetY;
        movedY += 1;
        touchedHazard = touchedHazard || terrainAt(cells, x, y) === "sand";
        if (trail[trail.length - 1] !== keyOf(x, y)) {
          trail.push(keyOf(x, y));
        }
      }
    }

    if (movedX < totalHorizontalSteps) {
      const targetX = x + horizontalDir;
      if (isPlatformerSolid(cells, targetX, y)) {
        nextVx = 0;
        movedX = totalHorizontalSteps;
      } else {
        x = targetX;
        movedX += 1;
        touchedHazard = touchedHazard || terrainAt(cells, x, y) === "sand";
        if (trail[trail.length - 1] !== keyOf(x, y)) {
          trail.push(keyOf(x, y));
        }
      }
    }
  }

  let cost = 1;
  if (action.jump && wasGrounded) {
    cost += PLATFORMER.jumpPenalty;
  }
  if (!wasGrounded) {
    cost += PLATFORMER.airControlPenalty;
  }
  if (Math.sign(node.vx) !== 0 && action.inputX !== 0 && Math.sign(node.vx) !== Math.sign(action.inputX)) {
    cost += PLATFORMER.reversePenalty;
  }
  if (Math.abs(nextVx) > 0) {
    cost += Math.abs(nextVx) * PLATFORMER.momentumPenalty;
  }
  if (touchedHazard || terrainAt(cells, x, y) === "sand") {
    cost += PLATFORMER.hazardPenalty;
  }

  return {
    key: platformerStateKey(x, y, nextVx, nextVy),
    cellKey: keyOf(x, y),
    x,
    y,
    vx: nextVx,
    vy: nextVy,
    cost,
    trail,
    actionLabel: action.label
  };
}

function runMarioAStar(cells, start, goal, options) {
  const theme = getTheme();
  const heuristic = options.heuristic || "manhattan";
  const strategy = strategyOf(heuristic);
  const fuelLimit = Number.isFinite(options.fuelLimit) ? options.fuelLimit : Infinity;
  const recordFrames = options.recordFrames !== false;

  const startKey = platformerStateKey(start.x, start.y, 0, 0);
  const openMap = new Map();
  const closedStates = new Set();
  const cameFrom = new Map();
  const gScore = new Map();
  const stateByKey = new Map();
  const frames = [];

  const startNode = {
    key: startKey,
    cellKey: keyOf(start.x, start.y),
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    trail: [keyOf(start.x, start.y)],
    g: 0,
    rankG: 0,
    h: heuristicValue(heuristic, start.x, start.y, goal.x, goal.y),
    f: strategy.wh * heuristicValue(heuristic, start.x, start.y, goal.x, goal.y)
  };

  openMap.set(startKey, startNode);
  gScore.set(startKey, 0);
  const rankScore = new Map([[startKey, 0]]);
  stateByKey.set(startKey, startNode);

  let expandedCount = 0;
  let success = false;
  let finalKey = null;

  while (openMap.size > 0 && expandedCount < 16000) {
    const current = chooseBestOpen(openMap);
    if (!current) break;

    openMap.delete(current.key);
    if (closedStates.has(current.key)) continue;

    closedStates.add(current.key);
    expandedCount += 1;

    if (current.x === goal.x && current.y === goal.y) {
      success = true;
      finalKey = current.key;
      if (recordFrames) {
        frames.push({
          type: "search",
          openSet: projectNodesToCells(openMap.values()),
          closedSet: projectStateKeysToCells(closedStates, stateByKey),
          pathSet: [],
          currentKey: current.cellKey,
          g: current.g,
          h: current.h,
          f: current.f,
          expandedCount,
          message: `${theme.goalLabel} reached with vx=${current.vx}, vy=${current.vy}. Reconstructing route.`
        });
      }
      break;
    }

    const grounded = hasPlatformerSupport(cells, current.x, current.y);
    const actions = getPlatformerActions(grounded);

    for (const action of actions) {
      const neighbor = simulatePlatformerStep(cells, current, action);
      if (closedStates.has(neighbor.key)) continue;

      const tentativeG = current.g + neighbor.cost;
      if (tentativeG > fuelLimit) continue;

      const tentativeRank = current.rankG + (strategy.unitSteps ? 1 : neighbor.cost);
      const previousRank = rankScore.get(neighbor.key);
      if (previousRank !== undefined && tentativeRank >= previousRank) continue;

      const h = heuristicValue(heuristic, neighbor.x, neighbor.y, goal.x, goal.y);
      const candidate = {
        ...neighbor,
        g: tentativeG,
        rankG: tentativeRank,
        h,
        f: strategy.wg * tentativeRank + strategy.wh * h
      };

      cameFrom.set(candidate.key, current.key);
      gScore.set(candidate.key, tentativeG);
      rankScore.set(candidate.key, tentativeRank);
      openMap.set(candidate.key, candidate);
      stateByKey.set(candidate.key, candidate);
    }

    if (recordFrames) {
      frames.push({
        type: "search",
        openSet: projectNodesToCells(openMap.values()),
        closedSet: projectStateKeysToCells(closedStates, stateByKey),
        pathSet: [],
        currentKey: current.cellKey,
        g: current.g,
        h: current.h,
        f: current.f,
        expandedCount,
        message: `Expanding (${current.x + 1}, ${current.y + 1}) with vx=${current.vx}, vy=${current.vy}.`
      });
    }
  }

  const statePath = success ? reconstructPath(cameFrom, finalKey) : [];
  const pathScores = [];
  for (const stateKey of statePath) {
    const node = stateByKey.get(stateKey);
    if (!node) continue;

    const trail = Array.isArray(node.trail) && node.trail.length ? node.trail : [node.cellKey];
    for (const trailKey of trail) {
      if (pathScores[pathScores.length - 1]?.key === trailKey) continue;
      pathScores.push({
        key: trailKey,
        g: node.g,
        h: node.h,
        f: node.f
      });
    }
  }

  return {
    success,
    frames,
    path: pathScores.map((entry) => entry.key),
    pathScores,
    finalCost: success ? gScore.get(finalKey) : null,
    expandedCount,
    nodeScores: compressPlatformerScoresByCell(stateByKey),
    closedSet: new Set(projectStateKeysToCells(closedStates, stateByKey)),
    message: success ? "Route solved with platformer physics." : "No platform route under current constraints."
  };
}

function runAStar(cells, start, goal, options) {
  if (state.theme === "mario") {
    return runMarioAStar(cells, start, goal, options);
  }
  return runGridAStar(cells, start, goal, options);
}

function buildPathFrames(result, prefixExpansions = 0) {
  if (!result.path.length) return [];

  const frames = [];
  const closed = [...result.closedSet];

  for (let i = 0; i < result.path.length; i += 1) {
    const key = result.path[i];
    const scores = result.pathScores?.[i] || result.nodeScores.get(key) || { g: 0, h: 0, f: 0 };

    frames.push({
      type: "path",
      openSet: [],
      closedSet: closed,
    pathSet: new Set(result.path.slice(0, i + 1)),
    pathArray: result.path.slice(0, i + 1),
      currentKey: key,
      g: scores.g,
      h: scores.h,
      f: scores.f,
      expandedCount: prefixExpansions + result.expandedCount,
      message: `Final path step ${i + 1} of ${result.path.length}.`
    });
  }

  return frames;
}

function pickDynamicObstacle(path, cells) {
  if (path.length > 3) {
    const startIndex = Math.floor(path.length * 0.4);
    for (let i = startIndex; i < path.length - 1; i += 1) {
      const key = path[i];
      const { x, y } = coordsFromKey(key);
      if (isStart(x, y) || isGoal(x, y)) continue;
      if (terrainAt(cells, x, y) === "blocked") continue;
      return key;
    }
  }

  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      if (isStart(x, y) || isGoal(x, y)) continue;
      if (terrainAt(cells, x, y) === "blocked") continue;
      return keyOf(x, y);
    }
  }

  return null;
}

function runDynamicMission(baseCells, options) {
  const theme = getTheme();
  const firstPass = runAStar(baseCells, state.start, state.goal, {
    heuristic: options.heuristic,
    fuelLimit: options.fuelLimit,
    recordFrames: true
  });

  if (!firstPass.frames.length) {
    return {
      frames: firstPass.frames,
      result: firstPass,
      finalCells: baseCells.slice()
    };
  }

  const splitIndex = Math.max(1, Math.floor(firstPass.frames.length * 0.45));
  const combinedFrames = firstPass.frames.slice(0, splitIndex).map(cloneFrame);

  const shiftedCells = baseCells.slice();
  const obstacleKey = pickDynamicObstacle(firstPass.path, shiftedCells);

  let eventMessage = `${theme.blockedLabel} shifted. Recalculating route.`;
  if (obstacleKey) {
    const { x, y } = coordsFromKey(obstacleKey);
    shiftedCells[cellIndex(x, y)] = "blocked";
    eventMessage = `${theme.blockedLabel} moved to (${x + 1}, ${y + 1}). Recalculating route.`;
  } else {
    eventMessage = `No safe tile found for new ${theme.blockedLabel.toLowerCase()}. Continuing route.`;
  }

  combinedFrames.push({
    type: "event",
    openSet: [],
    closedSet: [],
    pathSet: [],
    currentKey: obstacleKey,
    g: 0,
    h: 0,
    f: 0,
    expandedCount: splitIndex,
    message: eventMessage
  });

  const secondPass = runAStar(shiftedCells, state.start, state.goal, {
    heuristic: options.heuristic,
    fuelLimit: options.fuelLimit,
    recordFrames: true
  });

  for (const frame of secondPass.frames) {
    const mergedFrame = cloneFrame(frame);
    mergedFrame.expandedCount = splitIndex + frame.expandedCount;
    combinedFrames.push(mergedFrame);
  }

  const pathFrames = buildPathFrames(secondPass, splitIndex);
  combinedFrames.push(...pathFrames);

  return {
    frames: combinedFrames,
    result: {
      ...secondPass,
      expandedCount: splitIndex + secondPass.expandedCount
    },
    finalCells: shiftedCells
  };
}

function stopAnimation() {
  state.running = false;
  if (state.timer !== null) {
    window.clearTimeout(state.timer);
    state.timer = null;
  }
  if (playPauseBtn) {
    playPauseBtn.textContent = "Play";
    playPauseBtn.title = "Play Mission";
  }
}

function resetInstruments() {
  instrumentG.textContent = "0.00";
  instrumentH.textContent = "0.00";
  instrumentF.textContent = "0.00";
}

function updateDecisionInspector(frame) {
  const whyEl = document.getElementById("astar-decision-why");
  const detailEl = document.getElementById("astar-decision-detail");
  if (!whyEl || !detailEl) return;

  if (!frame) {
    whyEl.textContent = "Ready to inspect";
    detailEl.textContent = "Click 'Run search' or step through the search to analyze the algorithm's decisions in real time.";
    return;
  }

  const theme = getTheme();
  const ai = getAiName();

  if (frame.type === "event") {
    whyEl.textContent = "⚠️ Dynamic Obstacle Shifted!";
    detailEl.textContent = `${frame.message} The AI's existing path is blocked, triggering an immediate recalculation of the optimal route.`;
    return;
  }

  const { x, y } = coordsFromKey(frame.currentKey || "0,0");
  const colLetter = String.fromCharCode(65 + x);
  const rowNum = y + 1;
  const cellName = `${colLetter}${rowNum}`;

  if (frame.type === "path") {
    whyEl.textContent = `📍 Path Node: ${cellName}`;
    detailEl.textContent = `This cell is part of the route found to the ${theme.goalLabel.toLowerCase()}. Cost so far g(n) = ${frame.g.toFixed(2)}.`;
  } else if (frame.type === "search") {
    if (frame.currentKey === keyOf(state.goal.x, state.goal.y)) {
      whyEl.textContent = `🏁 Goal Reached at ${cellName}!`;
      detailEl.textContent = `${HEURISTIC_LABEL[state.heuristic]} has found the target. It will now backtrack using parent pointers to draw the optimal path.`;
    } else {
      whyEl.textContent = `🔍 Expanding Cell: ${cellName}`;
      
      const why = {
        manhattan: `one of the waiting cells with the lowest total: ${frame.g.toFixed(1)} cost so far + ${frame.h.toFixed(1)} grid steps left = ${frame.f.toFixed(1)}.`,
        euclidean: `one of the waiting cells with the lowest total: ${frame.g.toFixed(1)} cost so far + ${frame.h.toFixed(1)} straight-line distance left = ${frame.f.toFixed(1)}. The straight line underestimates more than grid steps, so the search spreads wider.`,
        zero: `the waiting cell with the lowest cost so far (${frame.g.toFixed(1)}). Dijkstra has no estimate (h = 0), so it spreads out evenly in every direction.`,
        greedy: `the waiting cell that looks closest to the ${theme.goalLabel.toLowerCase()} (${frame.h.toFixed(1)} steps away). Greedy ignores the cost so far, so it is fast but can walk into expensive terrain.`,
        bfs: `a waiting cell only ${frame.f.toFixed(0)} steps from the start. BFS counts steps, not terrain cost, so sand looks the same as open ground.`
      }[state.heuristic] || "";

      detailEl.textContent = `${ai} chose ${cellName}, ${why}`;
    }
  }
}

function clearSearchOverlay() {
  stopAnimation();
  state.frames = [];
  state.frameIndex = 0;
  state.currentFrame = null;
  state.lastResult = null;
  state.pendingDynamicGrid = null;

  nodesExpandedEl.textContent = "0";
  pathCostEl.textContent = "--";
  solveTimeEl.textContent = "--";
  optimalityEl.textContent = "Pending";
  resetInstruments();
  for (const row of compareBodyEl.rows) {
    for (const cell of Array.from(row.cells).slice(1)) cell.textContent = "—";
  }

  if (scrubberEl) {
    scrubberEl.max = 0;
    scrubberEl.value = 0;
    scrubberEl.disabled = true;
  }
  if (playPauseBtn) {
    playPauseBtn.disabled = true;
    playPauseBtn.textContent = "Play";
    playPauseBtn.title = "Play Mission";
  }
  if (scrubberLabelEl) {
    scrubberLabelEl.textContent = "0 / 0";
  }
  
  updateDecisionInspector(null);
  renderGrid();
}

function updateStatus(text) {
  statusEl.textContent = text;
}

function applyFrame(rawFrame) {
  if (!rawFrame) return;

  const frame = {
    ...rawFrame,
    openSet: new Set(rawFrame.openSet || []),
    closedSet: new Set(rawFrame.closedSet || []),
    pathSet: new Set(rawFrame.pathSet || []),
    pathArray: Array.isArray(rawFrame.pathSet) ? rawFrame.pathSet : (rawFrame.pathArray || []),
    cameFrom: rawFrame.cameFrom || new Map(),
    nodeScores: rawFrame.nodeScores || new Map()
  };

  if (frame.cells) state.cells = frame.cells.slice();

  state.currentFrame = frame;

  instrumentG.textContent = frame.g.toFixed(2);
  instrumentH.textContent = frame.h.toFixed(2);
  instrumentF.textContent = frame.f.toFixed(2);
  nodesExpandedEl.textContent = String(frame.expandedCount || 0);

  if (frame.message) {
    updateStatus(`${getAiName()}: ${frame.message}`);
  }

  updateDecisionInspector(frame);
  renderGrid(frame);
}

function playAnimation() {
  const theme = getTheme();
  const ai = getAiName();
  stopAnimation();

  if (!state.frames.length) {
    updateStatus("No mission frames available. Adjust the map and try again.");
    return;
  }

  state.running = true;
  if (playPauseBtn) {
    playPauseBtn.textContent = "Pause";
    playPauseBtn.title = "Pause Mission";
  }

  const tick = () => {
    if (!state.running) return;

    if (state.frameIndex >= state.frames.length) {
      stopAnimation();
      if (state.lastResult?.success) {
        updateStatus(`${ai} reached the ${theme.goalLabel.toLowerCase()}. Mission complete.`);
      } else {
        updateStatus(`${ai} could not find a route. Erase a blocking tile or, in Fuel Critical mode, raise the cost budget and try again.`);
      }
      return;
    }

    applyFrame(state.frames[state.frameIndex]);
    
    if (scrubberEl) {
      scrubberEl.value = state.frameIndex;
    }
    if (scrubberLabelEl) {
      scrubberLabelEl.textContent = `${state.frameIndex + 1} / ${state.frames.length}`;
    }

    state.frameIndex += 1;
    state.timer = window.setTimeout(tick, state.speed);
  };

  tick();
}

function formatCost(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function fillComparisonTable(resultByHeuristic, selectedHeuristic) {
  const best = resultByHeuristic.zero.result;
  const mostChecked = Math.max(1, ...STRATEGY_ORDER.map((key) => resultByHeuristic[key].result.expandedCount));
  const rows = STRATEGY_ORDER
    .map((key) => {
      const { result } = resultByHeuristic[key];
      const cost = result.success ? formatCost(result.finalCost) : "No route";
      let verdict = "—";
      if (result.success && best.success) {
        const extra = result.finalCost - best.finalCost;
        verdict = extra < 1e-9 ? "✓ Cheapest" : `+${formatCost(extra)} extra`;
      }
      const verdictClass = verdict.startsWith("✓") ? "is-best" : verdict.startsWith("+") ? "is-worse" : "";
      const pct = Math.round((result.expandedCount / mostChecked) * 100);
      const selectedMark = key === selectedHeuristic ? " class=\"is-selected\"" : "";
      return `<tr${selectedMark}><th scope="row"><button type="button" data-strategy="${key}" aria-pressed="${key === selectedHeuristic}">${HEURISTIC_LABEL[key]}</button></th>`
        + `<td><span class="race-bar"><i style="width:${pct}%"></i></span><span class="race-num">${result.expandedCount}</span></td>`
        + `<td>${cost}</td><td class="${verdictClass}">${verdict}</td></tr>`;
    })
    .join("");

  compareBodyEl.innerHTML = rows;
}

function computeOptimalityLabel(selectedResult, dijkstraResult) {
  if (selectedResult.success && dijkstraResult.success) {
    const diff = selectedResult.finalCost - dijkstraResult.finalCost;
    if (Math.abs(diff) < 1e-9) {
      return "Cheapest possible";
    }
    if (diff > 0) {
      return `${formatCost(diff)} more than cheapest`;
    }
    return "Lower than Dijkstra (check configuration)";
  }

  if (!selectedResult.success && !dijkstraResult.success) {
    return "No feasible route under this mission setup";
  }

  if (!selectedResult.success && dijkstraResult.success) {
    return "Missed a route that exists";
  }

  return "Feasible route found";
}

function computeHeuristicComparison(cells, options) {
  const summary = {};
  for (const kind of STRATEGY_ORDER) {
    const startedAt = performance.now();
    const result = runAStar(cells, state.start, state.goal, {
      heuristic: kind,
      fuelLimit: options.fuelLimit,
      recordFrames: false
    });
    const ms = performance.now() - startedAt;
    summary[kind] = { result, ms };
  }

  return summary;
}

function runMission() {
  const ai = getAiName();
  stopAnimation();
  state.mode = modeEl.value;
  state.heuristic = heuristicEl.value;
  state.fuelLimit = Number(fuelInputEl.value);
  state.speed = Number(speedEl.value);

  const fuelLimit = state.mode === "fuel" ? state.fuelLimit : Infinity;
  const baseCells = state.cells.slice();

  resetInstruments();
  for (const row of compareBodyEl.rows) {
    for (const cell of Array.from(row.cells).slice(1)) cell.textContent = "—";
  }
  nodesExpandedEl.textContent = "0";
  pathCostEl.textContent = "--";
  solveTimeEl.textContent = "--";
  optimalityEl.textContent = "Pending";
  updateStatus(`${ai} is exploring...`);

  const solveStartedAt = performance.now();

  let missionFrames = [];
  let result;
  let finalCells = baseCells.slice();

  if (state.mode === "dynamic") {
    const dynamicOutcome = runDynamicMission(baseCells, {
      heuristic: state.heuristic,
      fuelLimit
    });

    missionFrames = dynamicOutcome.frames;
    result = dynamicOutcome.result;
    finalCells = dynamicOutcome.finalCells;
    state.pendingDynamicGrid = finalCells.slice();
  } else {
    result = runAStar(baseCells, state.start, state.goal, {
      heuristic: state.heuristic,
      fuelLimit,
      recordFrames: true
    });
    missionFrames = result.frames.concat(buildPathFrames(result));
    state.pendingDynamicGrid = null;
  }

  const solveMs = performance.now() - solveStartedAt;

  let replayCells = baseCells;
  for (const frame of missionFrames) {
    if (frame.type === "event") replayCells = finalCells;
    frame.cells = replayCells;
  }
  state.currentFrame = null;
  state.frames = missionFrames;
  state.frameIndex = 0;
  state.lastResult = result;

  nodesExpandedEl.textContent = String(result.expandedCount);
  pathCostEl.textContent = result.success ? formatCost(result.finalCost) : "No route";
  solveTimeEl.textContent = `${solveMs.toFixed(1)} ms`;

  const comparison = computeHeuristicComparison(finalCells, { fuelLimit });
  fillComparisonTable(comparison, state.heuristic);
  optimalityEl.textContent = computeOptimalityLabel(result, comparison.zero.result);

  if (!missionFrames.length) {
    updateStatus(`${ai} found no route search steps. Check map setup and try again.`);
    return;
  }

  if (scrubberEl) {
    scrubberEl.max = Math.max(0, missionFrames.length - 1);
    scrubberEl.value = 0;
    scrubberEl.disabled = missionFrames.length === 0;
  }
  if (playPauseBtn) {
    playPauseBtn.disabled = missionFrames.length === 0;
  }
  if (scrubberLabelEl) {
    scrubberLabelEl.textContent = missionFrames.length > 0 ? `1 / ${missionFrames.length}` : "0 / 0";
  }

  if (state.mode === "step" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    renderGrid();
    updateStatus(`${ai} is ready in Step mode. Press Next step to advance.`);
    return;
  }

  playAnimation();
}

function stepMission() {
  const ai = getAiName();
  const theme = getTheme();
  stopAnimation();

  if (!state.frames.length || state.frameIndex >= state.frames.length) {
    runMission();
    stopAnimation();
    state.frameIndex = 0;
    if (!state.frames.length) return;
  }

  applyFrame(state.frames[state.frameIndex]);
  
  if (scrubberEl) {
    scrubberEl.value = state.frameIndex;
  }
  if (scrubberLabelEl) {
    scrubberLabelEl.textContent = `${state.frameIndex + 1} / ${state.frames.length}`;
  }

  state.frameIndex += 1;

  if (state.frameIndex >= state.frames.length) {
    if (state.lastResult?.success) {
      updateStatus(`Step mode complete: ${ai} reached the ${theme.goalLabel.toLowerCase()}.`);
    } else {
      updateStatus(`Step mode complete: ${ai} ended with no valid route.`);
    }
  }
}

function setTool(tool) {
  state.tool = tool;
  for (const btn of toolButtons) {
    const active = btn.dataset.tool === tool;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

function updateModeUI() {
  state.mode = modeEl.value;
  const fuelVisible = state.mode === "fuel";
  fuelLabelEl.hidden = !fuelVisible;
  fuelInputEl.hidden = !fuelVisible;

  stepBtn.disabled = false;

  updateStatus(modeCopy(state.mode));
}

function createDefaultGrid() {
  state.width = Number(widthEl.value);
  state.height = Number(heightEl.value);
  state.cells = Array(state.width * state.height).fill("clear");

  if (state.theme === "mario") {
    const floorY = state.height - 1;
    const groundY = clamp(floorY - 1, 0, state.height - 1);
    const pipeX = clamp(Math.floor(state.width * 0.35), 2, state.width - 5);
    const midPlatformY = clamp(state.height - 3, 2, floorY - 1);
    const upperPlatformY = clamp(state.height - 5, 1, midPlatformY - 1);
    const midStart = clamp(pipeX + 1, 3, state.width - 5);
    const midEnd = clamp(midStart + 2, midStart, state.width - 3);
    const upperStart = clamp(midEnd + 1, midEnd + 1, state.width - 3);
    const upperEnd = clamp(upperStart + 2, upperStart, state.width - 2);

    state.start = { x: 1, y: groundY };
    state.goal = { x: clamp(upperEnd - 1, upperStart, upperEnd), y: clamp(upperPlatformY - 1, 0, state.height - 1) };

    for (let x = 0; x < state.width; x += 1) {
      state.cells[cellIndex(x, floorY)] = "blocked";
    }

    for (let x = midStart; x <= midEnd; x += 1) {
      state.cells[cellIndex(x, midPlatformY)] = "blocked";
    }

    for (let x = upperStart; x <= upperEnd; x += 1) {
      state.cells[cellIndex(x, upperPlatformY)] = "blocked";
    }

    state.cells[cellIndex(pipeX, floorY)] = "blocked";
    if (groundY >= 0) {
      state.cells[cellIndex(pipeX, groundY)] = "blocked";
    }
    if (state.height > 9) {
      state.cells[cellIndex(pipeX, clamp(groundY - 1, 0, state.height - 1))] = "blocked";
    }

    const enemyTiles = [
      { x: clamp(pipeX + 1, 0, state.width - 1), y: groundY },
      { x: clamp(midStart + 1, 0, state.width - 1), y: clamp(midPlatformY - 1, 0, state.height - 1) }
    ];

    for (const tile of enemyTiles) {
      if (isStart(tile.x, tile.y) || isGoal(tile.x, tile.y)) continue;
      if (terrainAt(state.cells, tile.x, tile.y) === "blocked") continue;
      state.cells[cellIndex(tile.x, tile.y)] = "sand";
    }

    return;
  }

  state.start = {
    x: clamp(1, 0, state.width - 1),
    y: clamp(Math.floor(state.height / 2), 0, state.height - 1)
  };

  state.goal = {
    x: clamp(state.width - 2, 0, state.width - 1),
    y: clamp(Math.floor(state.height / 2), 0, state.height - 1)
  };

  for (let y = 1; y < state.height - 1; y += 1) {
    const ridgeX = clamp(Math.floor(state.width * 0.5), 1, state.width - 2);
    if (y !== state.start.y && y !== state.goal.y) {
      state.cells[cellIndex(ridgeX, y)] = "blocked";
    }
  }

  for (let y = 0; y < state.height; y += 1) {
    const sandX = clamp(Math.floor(state.width * 0.68), 0, state.width - 1);
    if (!isStart(sandX, y) && !isGoal(sandX, y) && state.cells[cellIndex(sandX, y)] !== "blocked") {
      state.cells[cellIndex(sandX, y)] = "sand";
    }
  }
}

function updateCellByTool(x, y) {
  if (!inBounds(x, y)) return false;

  if (state.tool === "start") {
    if (isGoal(x, y) || terrainAt(state.cells, x, y) === "blocked") return false;
    if (state.start.x === x && state.start.y === y) return false;
    state.start = { x, y };
    return true;
  }

  if (state.tool === "goal") {
    if (isStart(x, y) || terrainAt(state.cells, x, y) === "blocked") return false;
    if (state.goal.x === x && state.goal.y === y) return false;
    state.goal = { x, y };
    return true;
  }

  if (isStart(x, y) || isGoal(x, y)) return false;

  const oldTerrain = terrainAt(state.cells, x, y);
  let newTerrain = "clear";
  if (state.tool === "blocked") {
    newTerrain = "blocked";
  } else if (state.tool === "sand") {
    newTerrain = "sand";
  }

  if (oldTerrain === newTerrain) return false;
  state.cells[cellIndex(x, y)] = newTerrain;
  return true;
}

function terrainClass(terrain) {
  if (terrain === "blocked") return "is-debris";
  if (terrain === "sand") return "is-sand";
  return "is-clear";
}

function describeCell(x, y, terrain, frame) {
  const theme = getTheme();
  const cellName = `${String.fromCharCode(65 + x)}${y + 1}`;
  let desc = `${cellName}: Clear`;
  if (isStart(x, y)) desc = `${cellName}: ${theme.startLabel} start`;
  else if (isGoal(x, y)) desc = `${cellName}: ${theme.goalLabel} goal`;
  else if (terrain === "blocked") desc = `${cellName}: ${theme.blockedLabel} blocked`;
  else if (terrain === "sand") desc = `${cellName}: ${theme.slowLabel} cost three`;

  const key = keyOf(x, y);
  if (frame?.currentKey === key) {
    desc += ", current expansion node";
  } else if (frame?.pathSet?.has(key)) {
    desc += ", final path";
  } else if (frame?.openSet?.has(key)) {
    desc += ", open set";
  } else if (frame?.closedSet?.has(key)) {
    desc += ", closed set";
  }

  return desc;
}

function drawMarsLandmark(ctx, x, y, size, kind, seed = 0) {
  ctx.save();
  ctx.translate(x + size / 2, y + size * 0.54);
  ctx.scale(size / 60, size / 60);
  if (kind === "crater") {
    const angle = -0.28 + ((seed % 7) - 3) * 0.11;
    const scale = 0.9 + (seed % 3) * 0.06;
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    // Cast shadow, illuminated northwest rim, terraced inner crater wall, and dark floor
    for (const [dx, dy, rx, ry, color] of [
      [2.5, 4.5, 23, 15.5, "rgba(8, 15, 28, 0.52)"],
      [-1.2, -1.2, 22.5, 15, "#d8dee8"],
      [0, 0.6, 22, 14.5, "#8795aa"],
      [0.4, 0.8, 17.5, 11.2, "#243247"],
      [2, 2.8, 13.5, 8.2, "#3a4b63"],
      [3.5, 4.2, 8.5, 4.8, "#1b2638"]
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-1, -1, 20.5, 13.5, 0, Math.PI * 0.95, Math.PI * 1.75);
    ctx.stroke();
  } else if (kind === "rover") {
    // Soft ground shadow
    ctx.fillStyle = "rgba(10, 20, 38, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 14, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rocker-bogie suspension struts
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, 11); ctx.lineTo(-7, 2); ctx.lineTo(0, 11);
    ctx.moveTo(0, 11); ctx.lineTo(7, 2); ctx.lineTo(14, 11);
    ctx.stroke();
    // 6-wheel bogie treads
    for (const wx of [-14, 0, 14]) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(wx, 11, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#93c5fd";
      ctx.beginPath(); ctx.arc(wx, 11, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    // Solar deck + chassis body
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-19, -5, 38, 11, 3) : ctx.rect(-19, -5, 38, 11);
    ctx.fill();
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(-16, -3.5, 11, 5);
    ctx.fillRect(-2, -3.5, 11, 5);
    // Warm gold foil instrumentation core
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(11, -3, 5, 6);
    // Mast & stereo camera head
    ctx.strokeStyle = "#0f2744";
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(9, -5); ctx.lineTo(9, -18); ctx.lineTo(16, -18); ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(12, -22, 9, 7, 2) : ctx.rect(12, -22, 9, 7); ctx.fill();
    ctx.fillStyle = "#2563eb";
    ctx.beginPath(); ctx.arc(18, -18.5, 1.8, 0, Math.PI * 2); ctx.fill();
  } else {
    // Lander base & shadow
    ctx.fillStyle = "rgba(6, 30, 22, 0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 15, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Beacon mast & base
    ctx.strokeStyle = "#065f46";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(0, 13);
    ctx.moveTo(-11, 13); ctx.lineTo(11, 13);
    ctx.stroke();
    // Pennant flag
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.moveTo(1.5, -17); ctx.lineTo(20, -11); ctx.lineTo(1.5, -5); ctx.closePath();
    ctx.fill();
    // Glowing beacon emitter & concentric radar arcs
    ctx.fillStyle = "#34d399";
    ctx.beginPath(); ctx.arc(0, -17, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#059669";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -17, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
    ctx.beginPath(); ctx.arc(0, -17, 14, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  }
  ctx.restore();
}

function renderGrid(frame = state.currentFrame) {
  if (!gridEl.getContext) return;
  const ctx = gridEl.getContext("2d");
  const theme = getTheme();
  document.getElementById("astar-map-size").textContent = `${state.width} × ${state.height}`;
  document.getElementById("astar-phase").textContent = frame?.type === "path" ? "Tracing the route" : frame?.type === "event" ? "Map changed · replanning" : frame ? `Checking ${String.fromCharCode(65 + coordsFromKey(frame.currentKey || "0,0").x)}${coordsFromKey(frame.currentKey || "0,0").y + 1}` : "Ready to explore";
  const isNight = document.documentElement.dataset.lighting === "night" || document.body.dataset.lighting === "night" || ["bark", "vaporwave", "night"].includes(document.documentElement.dataset.theme);

  const dpr = window.devicePixelRatio || 1;
  const cWidth = gridEl.clientWidth;
  if (!cWidth) return;
  const cHeight = (cWidth / state.width) * state.height;

  if (gridEl.width !== Math.round(cWidth * dpr) || gridEl.height !== Math.round(cHeight * dpr)) {
    gridEl.width = Math.round(cWidth * dpr);
    gridEl.height = Math.round(cHeight * dpr);
    gridEl.style.height = `${cHeight + 4}px`;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cWidth, cHeight);
  ctx.save();

  const cellW = cWidth / state.width;
  const gap = Math.min(2.5, cellW * 0.055);
  const size = cellW - gap;
  const maxH = heuristicValue(state.heuristic, 0, 0, state.goal.x, state.goal.y) || 1;

  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = `${Math.max(10, Math.floor(size * 0.55))}px 'IBM Plex Mono', monospace`;

  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      const key = keyOf(x, y);
      const cx = x * cellW + gap / 2;
      const cy = y * cellW + gap / 2;
      const seed = x * 17 + y * 31 + x * y;

      const terrain = terrainAt(state.cells, x, y);
      let bgColor = isNight ? "#1b2738" : "#f1f5f9";

      if (terrain === "blocked") {
        bgColor = isNight ? "#334155" : "#9aa6b8";
      } else if (terrain === "sand") {
        bgColor = isNight ? "#8f581c" : "#f3c978";
      } else if (state.showHeatmap) {
        const hVal = heuristicValue(state.heuristic, x, y, state.goal.x, state.goal.y);
        const intensity = Math.max(0, 1 - (hVal / maxH));
        const hue = 215 - (intensity * 172); // Cobalt to Warm Gold
        const light = isNight ? 18 + intensity * 20 : 90 - intensity * 20;
        bgColor = `hsla(${hue}, 78%, ${light}%, 1)`;
      } else {
        bgColor = isNight ? (theme.bgDark || "#1e293b") : (theme.bg || "#f1f5f9");
      }

      ctx.fillStyle = bgColor;
      if (state.theme === "mars" && (terrain !== "clear" || !state.showHeatmap)) {
        const relief = ctx.createLinearGradient(cx, cy, cx + size * 0.35, cy + size);
        const warm = seed % 5 < 2;
        const tones = terrain === "blocked"
          ? (isNight ? ["#38475e", "#222c3c"] : ["#98a4b6", "#5e6c82"])
          : terrain === "sand"
          ? (isNight ? ["#b36c22", "#75410e"] : ["#ffe296", "#df8c30"])
          : isNight
          ? (warm ? ["#302127", "#21171c"] : ["#2b1f25", "#1d1419"])
          : (warm ? ["#fbf0e1", "#edd0b3"] : ["#f8ead8", "#e8c6a6"]);
        relief.addColorStop(0, tones[0]);
        relief.addColorStop(1, tones[1]);
        ctx.fillStyle = relief;
      }
      if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(cx, cy, size, size, 4); ctx.fill();
      } else {
        ctx.fillRect(cx, cy, size, size);
      }

      // Subtle terrain relief texture that stays legible under search overlays
      ctx.save();
      ctx.lineCap = "round";
      if (terrain === "sand") {
        ctx.strokeStyle = isNight ? "rgba(253, 211, 117, 0.55)" : "rgba(138, 70, 16, 0.55)";
        ctx.lineWidth = Math.max(1.2, size * 0.036);
        for (let stripe = 0; stripe < 3; stripe++) {
          const yBase = cy + size * (0.32 + stripe * 0.21);
          ctx.beginPath();
          ctx.moveTo(cx + size * 0.14, yBase);
          ctx.bezierCurveTo(
            cx + size * 0.38, yBase - size * 0.09,
            cx + size * 0.62, yBase + size * 0.09,
            cx + size * 0.86, yBase
          );
          ctx.stroke();
        }
      } else if (terrain === "clear" && state.theme === "mars") {
        ctx.strokeStyle = isNight ? "rgba(234, 152, 108, 0.14)" : "rgba(168, 96, 52, 0.16)";
        ctx.lineWidth = Math.max(1, size * 0.025);
        if (seed % 3 === 0) {
          ctx.beginPath();
          ctx.moveTo(cx + size * 0.16, cy + size * 0.72);
          ctx.quadraticCurveTo(cx + size * 0.52, cy + size * 0.54, cx + size * 0.84, cy + size * 0.78);
          ctx.stroke();
        } else if (seed % 3 === 1) {
          ctx.beginPath();
          ctx.arc(cx + size * 0.68, cy + size * 0.66, size * 0.11, Math.PI * 0.2, Math.PI * 1.35);
          ctx.stroke();
        }
        ctx.fillStyle = isNight ? "rgba(255, 220, 195, 0.12)" : "rgba(140, 75, 36, 0.15)";
        ctx.beginPath();
        ctx.arc(cx + size * (0.28 + (seed % 4) * 0.12), cy + size * (0.35 + (seed % 3) * 0.14), Math.max(1, size * 0.024), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (frame?.closedSet?.has(key)) {
        ctx.fillStyle = isNight ? "rgba(56, 189, 248, 0.22)" : "rgba(56, 146, 196, 0.25)";
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx, cy, size, size, 4); ctx.fill(); }
        else { ctx.fillRect(cx, cy, size, size); }
      }
      if (frame?.openSet?.has(key)) {
        ctx.fillStyle = isNight ? "rgba(59, 130, 246, 0.34)" : "rgba(59, 130, 246, 0.28)";
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx, cy, size, size, 4); ctx.fill(); }
        else { ctx.fillRect(cx, cy, size, size); }
      }
      if (frame?.currentKey === key) {
        ctx.fillStyle = "rgba(251, 191, 36, 0.85)";
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx, cy, size, size, 4); ctx.fill(); }
        else { ctx.fillRect(cx, cy, size, size); }
      }
      if (frame?.type === "event" && frame.currentKey === key) {
        ctx.save();
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = Math.max(2.5, size * 0.12);
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 12;
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx + 1, cy + 1, size - 2, size - 2, 4); ctx.stroke(); }
        else { ctx.strokeRect(cx + 1, cy + 1, size - 2, size - 2); }
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = isNight ? "#7dd3fc" : "#1557a0";
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = Math.max(1.5, size * 0.036);
      if (frame?.openSet?.has(key)) {
        ctx.beginPath(); ctx.arc(cx + size * 0.77, cy + size * 0.77, size * 0.09, 0, Math.PI * 2); ctx.stroke();
      } else if (frame?.closedSet?.has(key)) {
        ctx.beginPath(); ctx.arc(cx + size * 0.77, cy + size * 0.77, size * 0.052, 0, Math.PI * 2); ctx.fill();
      }
      if (frame?.currentKey === key) {
        const pad = 3;
        const arm = size * 0.22;
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = Math.max(1.8, size * 0.045);
        ctx.beginPath();
        ctx.moveTo(cx + pad, cy + pad + arm); ctx.lineTo(cx + pad, cy + pad); ctx.lineTo(cx + pad + arm, cy + pad);
        ctx.moveTo(cx + size - pad - arm, cy + pad); ctx.lineTo(cx + size - pad, cy + pad); ctx.lineTo(cx + size - pad, cy + pad + arm);
        ctx.moveTo(cx + pad, cy + size - pad - arm); ctx.lineTo(cx + pad, cy + size - pad); ctx.lineTo(cx + pad + arm, cy + size - pad);
        ctx.moveTo(cx + size - pad - arm, cy + size - pad); ctx.lineTo(cx + size - pad, cy + size - pad); ctx.lineTo(cx + size - pad, cy + size - pad - arm);
        ctx.stroke();
      }
      ctx.restore();

      // Draw subtle grid coordinates
      ctx.save();
      ctx.fillStyle = isNight ? "rgba(226, 232, 240, 0.78)" : "rgba(30, 41, 59, 0.76)";
      ctx.font = `600 ${Math.max(8, Math.floor(size * 0.21))}px 'IBM Plex Mono', monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const colLetter = String.fromCharCode(65 + x);
      const rowNum = y + 1;
      if (size >= 34 && !isStart(x, y) && !isGoal(x, y)) {
        if (terrain === "blocked") ctx.fillStyle = isNight ? "rgba(226, 232, 240, 0.78)" : "#101e34";
        if (frame?.currentKey === key || (terrain === "sand" && state.theme === "mars" && !isNight)) ctx.fillStyle = "#442508";
        ctx.fillText(`${colLetter}${rowNum}`, cx + 4, cy + 3);
      }
      ctx.restore();

      const parentKey = frame?.cameFrom?.get(key);
      if (parentKey && (frame?.closedSet?.has(key)) && !isStart(x, y) && !isGoal(x, y)) {
        const { x: px, y: py } = coordsFromKey(parentKey);
        const pcx = px * cellW + cellW / 2;
        const pcy = py * cellW + cellW / 2;
        const ccx = x * cellW + cellW / 2;
        const ccy = y * cellW + cellW / 2;

        ctx.beginPath();
        ctx.moveTo(ccx, ccy);
        ctx.lineTo(ccx + (pcx - ccx) * 0.34, ccy + (pcy - ccy) * 0.34);
        ctx.strokeStyle = isNight ? "rgba(186, 230, 253, 0.45)" : "rgba(15, 23, 42, 0.32)";
        ctx.lineWidth = Math.max(1.5, size * 0.07);
        ctx.lineCap = "round";
        ctx.stroke();
      }

      if (isStart(x, y) || isGoal(x, y)) continue;
      if (state.theme === "mars") {
        if (terrain === "blocked") drawMarsLandmark(ctx, cx, cy, size, "crater", seed);
      } else if (terrain !== "clear") {
        ctx.fillText(terrain === "blocked" ? theme.blockedSymbol : theme.slowSymbol, cx + size / 2, cy + size * 0.58);
      }
    }
  }

  const path = frame?.pathArray || [];
  if (path.length) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (const key of path) {
      const { x, y } = coordsFromKey(key);
      ctx.lineTo((x + 0.5) * cellW, (y + 0.5) * cellW);
    }
    const coreColor = isNight ? "#8b5cf6" : "#6d28d9";
    for (const [color, width] of [["rgba(139, 92, 246, 0.32)", 0.34], ["#fcf7ff", 0.24], [coreColor, 0.15]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, size * width);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    for (const key of path) {
      const { x, y } = coordsFromKey(key);
      ctx.beginPath();
      ctx.arc((x + 0.5) * cellW, (y + 0.5) * cellW, size * 0.048, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Keep both landmarks visible above the route and search overlays
  for (const [point, start] of [[state.start, true], [state.goal, false]]) {
    const x = (point.x + 0.5) * cellW;
    const y = (point.y + 0.5) * cellW;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, size * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = start ? "#e0f2fe" : "#d1fae5";
    ctx.fill();
    ctx.lineWidth = size * 0.075;
    ctx.strokeStyle = start ? "#1557a0" : "#059669";
    ctx.stroke();
    if (state.theme === "mars") {
      drawMarsLandmark(ctx, x - size * 0.45, y - size * 0.45, size * 0.9, start ? "rover" : "beacon");
    } else {
      ctx.fillText(start ? theme.startSymbol : theme.goalSymbol, x, y + size * 0.04);
    }
    ctx.restore();
  }

  if (state.hoveredCell && inBounds(state.hoveredCell.x, state.hoveredCell.y)) {
    const { x, y } = state.hoveredCell;
    const key = keyOf(x, y);
    ctx.strokeStyle = isNight ? "#60a5fa" : "#1557a0";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x * cellW + 2, y * cellW + 2, cellW - 4, cellW - 4);
    const scores = frame?.nodeScores?.get(key);

    if (scores) {
      const cx = x * cellW + gap / 2;
      const cy = y * cellW + gap / 2;

      const hudW = Math.max(76, size * 1.85);
      const hudH = Math.max(56, size * 1.4);
      const hx = Math.min(cx, cWidth - hudW);
      const hy = Math.max(cy - hudH - 8, 0);

      ctx.fillStyle = isNight ? "rgba(15, 24, 38, 0.96)" : "rgba(255, 255, 255, 0.96)";
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 12;
      if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(hx, hy, hudW, hudH, 6); ctx.fill();
      } else {
        ctx.fillRect(hx, hy, hudW, hudH);
      }
      ctx.shadowBlur = 0;

      ctx.lineWidth = 1;
      ctx.strokeStyle = isNight ? "rgba(148, 184, 232, 0.25)" : "rgba(21, 87, 160, 0.22)";
      ctx.stroke();

      ctx.font = "bold 11px 'IBM Plex Mono', monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      ctx.fillStyle = isNight ? "#60a5fa" : "#1557a0";
      ctx.fillText(`g: ${scores.g.toFixed(1)}`, hx + 8, hy + 8);

      ctx.fillStyle = isNight ? "#fbbf24" : "#9c5308";
      ctx.fillText(`h: ${scores.h.toFixed(1)}`, hx + 8, hy + 22);

      ctx.beginPath();
      ctx.moveTo(hx + 8, hy + 37);
      ctx.lineTo(hx + hudW - 8, hy + 37);
      ctx.stroke();

      ctx.fillStyle = isNight ? "#c084fc" : "#6d28d9";
      ctx.fillText(`f: ${scores.f.toFixed(1)}`, hx + 8, hy + 41);
    }
  }

  ctx.restore();
}

let keyboardCell = { x: 0, y: 0 };
function announceKeyboardCell() {
  state.hoveredCell = keyboardCell;
  cellDescriptionEl.textContent = describeCell(keyboardCell.x, keyboardCell.y, terrainAt(state.cells, keyboardCell.x, keyboardCell.y), state.currentFrame);
  renderGrid();
}
gridEl.addEventListener("focus", announceKeyboardCell);
gridEl.addEventListener("keydown", (event) => {
  const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (moves[event.key]) {
    event.preventDefault();
    const [dx, dy] = moves[event.key];
    keyboardCell = { x: clamp(keyboardCell.x + dx, 0, state.width - 1), y: clamp(keyboardCell.y + dy, 0, state.height - 1) };
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (state.running) { updateStatus("Pause the search before editing the map."); return; }
    if (updateCellByTool(keyboardCell.x, keyboardCell.y)) {
      clearSearchOverlay();
      updateStatus("Map changed. Run search to test your new route.");
    }
  } else return;
  announceKeyboardCell();
});

buildGridBtn.addEventListener("click", () => {
  const ai = getAiName();
  stopAnimation();
  createDefaultGrid();
  setActiveScenario("starter");
  keyboardCell = { x: 0, y: 0 };
  clearSearchOverlay();
  renderGrid();
  updateStatus(`New mission grid ready. ${ai} is waiting for instructions.`);
});

let isPainting = false;

function handlePointer(event) {
  if (state.running) return;
  if (event.type === "pointermove" && !isPainting) return;
  event.preventDefault(); // Prevents dragging artifacts on desktop

  const rect = gridEl.getBoundingClientRect();
  const cellW = rect.width / state.width;
  const x = Math.floor((event.clientX - rect.left) / cellW);
  const y = Math.floor((event.clientY - rect.top) / cellW);

  if (!Number.isFinite(x) || !Number.isFinite(y)) return;

  if (updateCellByTool(x, y)) {
    clearSearchOverlay();
    if (event.type === "pointerdown") {
      updateStatus(`${getAiName()} found a new map setup. Run search to test the route.`);
    }
  }
}

gridEl.addEventListener("pointerdown", (event) => {
  isPainting = true;
  handlePointer(event);
});

gridEl.addEventListener("pointermove", (event) => {
  const rect = gridEl.getBoundingClientRect();
  const cellW = rect.width / state.width;
  const hx = Math.floor((event.clientX - rect.left) / cellW);
  const hy = Math.floor((event.clientY - rect.top) / cellW);
  if (inBounds(hx, hy)) {
    const isNewCell = !state.hoveredCell || state.hoveredCell.x !== hx || state.hoveredCell.y !== hy;
    state.hoveredCell = { x: hx, y: hy };
    if (!state.running) requestAnimationFrame(() => renderGrid(state.currentFrame));
    if (isNewCell) {
      const terrain = terrainAt(state.cells, hx, hy);
      cellDescriptionEl.textContent = describeCell(hx, hy, terrain, state.currentFrame);
    }
  }
  handlePointer(event);
});

gridEl.addEventListener("pointerleave", () => {
  state.hoveredCell = null;
  cellDescriptionEl.textContent = "";
  if (!state.running) requestAnimationFrame(() => renderGrid(state.currentFrame));
});

window.addEventListener("pointerup", () => {
  isPainting = false;
});

window.addEventListener("pointercancel", () => {
  isPainting = false;
});

window.addEventListener("resize", () => {
  renderGrid();
});

for (const button of toolButtons) {
  button.addEventListener("click", () => setTool(button.dataset.tool || "start"));
}

modeEl.addEventListener("change", () => {
  updateModeUI();
  clearSearchOverlay();
});

heuristicEl.addEventListener("change", () => {
  state.heuristic = heuristicEl.value;
  clearSearchOverlay();
  updateStatus(`${getAiName()} switched to ${HEURISTIC_LABEL[state.heuristic]}. Run search to watch it explore.`);
});

// Race rows double as a quick way to watch any strategy explore the same map.
compareBodyEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-strategy]");
  if (!button) return;
  heuristicEl.value = button.dataset.strategy;
  state.heuristic = heuristicEl.value;
  runMission();
});

themeEl.addEventListener("change", () => {
  state.theme = themeEl.value;
  applyThemeUI();
  clearSearchOverlay();
  renderGrid();
  if (state.theme === "mario") {
    updateStatus(`${getAiName()} loaded Mario Adventure. Press Build Grid for the platform layout with gravity and jump physics.`);
    return;
  }
  updateStatus(`${getAiName()} loaded the ${getTheme().title} theme.`);
});

aiNameEl.addEventListener("input", () => {
  state.aiName = aiNameEl.value.trim();
  updateStatus(modeCopy(state.mode));
});

fuelInputEl.addEventListener("input", () => {
  state.fuelLimit = Number(fuelInputEl.value);
});

speedEl.addEventListener("input", () => {
  state.speed = Number(speedEl.value);
});

runBtn.addEventListener("click", runMission);
stepBtn.addEventListener("click", stepMission);
clearBtn.addEventListener("click", () => {
  clearSearchOverlay();
  updateStatus(`${getAiName()} reset search overlays. Grid terrain unchanged.`);
});

scrubberEl.addEventListener("input", (event) => {
  stopAnimation();
  const index = Number(event.target.value);
  state.frameIndex = index + 1;
  applyFrame(state.frames[index]);
  if (scrubberLabelEl) {
    scrubberLabelEl.textContent = `${index + 1} / ${state.frames.length}`;
  }
});

playPauseBtn.addEventListener("click", () => {
  if (state.running) {
    stopAnimation();
  } else {
    if (state.frameIndex >= state.frames.length) {
      state.frameIndex = 0;
    }
    playAnimation();
  }
});

showHeatmapEl.addEventListener("change", () => {
  state.showHeatmap = showHeatmapEl.checked;
  renderGrid();
});

setTool("start");
state.theme = themeEl.value;
state.aiName = aiNameEl.value.trim();
applyThemeUI();
createDefaultGrid();
updateModeUI();
clearSearchOverlay();
updateStatus(`The starter map is ready. Predict the route, then choose Run search.`);

// Keep the shared unit introduction available after the first experiment.
const unitMission = document.querySelector(".aai-mission");
if (unitMission) {
  unitMission.open = false;
  document.getElementById("astar-live").insertAdjacentElement("afterend", unitMission);
}

new ResizeObserver(() => requestAnimationFrame(() => renderGrid())).observe(gridEl);
new MutationObserver(() => renderGrid()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-lighting"] });

const scenarioButtons = Array.from(document.querySelectorAll("[data-scenario]"));
function setActiveScenario(scenarioKey) {
  for (const btn of scenarioButtons) {
    const active = btn.dataset.scenario === scenarioKey;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

for (const button of scenarioButtons) {
  button.addEventListener("click", () => {
    stopAnimation();
    themeEl.value = "mars"; state.theme = "mars";
    modeEl.value = "classic"; updateModeUI();
    widthEl.value = "12"; heightEl.value = "8";
    createDefaultGrid();
    const scenario = button.dataset.scenario;
    setActiveScenario(scenario);
    if (scenario !== "starter") {
      state.cells.fill("clear");
      if (scenario === "detour") {
        for (let y = 2; y < 8; y++) state.cells[cellIndex(6, y)] = "blocked";
      } else {
        for (let x = 3; x < 9; x++) state.cells[cellIndex(x, 4)] = "sand";
      }
    }
    keyboardCell = { ...state.start };
    state.hoveredCell = null;
    applyThemeUI(); clearSearchOverlay(); setTool("start");
    updateStatus(scenario === "sand" ? "Predict: is the straight route through sand cheaper than going around it? Run search to find out." : scenario === "detour" ? "Predict: where can the rover get around this ridge? Run search to test your idea." : "First contact: follow the search from rover to beacon.");
  });
}
