// Blockopolis — a tribute to 1989's original city-building sim.
//
// The simulation is a plain 2D grid of tiles; the renderer is three.js, drawing
// each tile with a model from the KayKit "City Builder Bits" kit (CC0, Kay
// Lousberg — see models/License.txt). The kit is authored on a 2x2 unit lot, so
// one grid cell maps to one 2x2 patch of world space with no rescaling.
//
// Each simulated month:
//   1. power flows out from plants along lines and roads;
//   2. industry and plants spread pollution, parks soak it up, and the two set
//      each lot's land value;
//   3. R/C/I demand is worked out from people vs. jobs (and the tax rate);
//   4. powered lots next to a road grow when their zone is in demand, and
//      shrink when it isn't, when the power goes out, or when the air is bad;
//   5. taxes come in and upkeep goes out.
import { THREE, GLTFLoader, OrbitControls } from "../../../assets/vendor/three-bundle.min.js";

const $ = (id) => document.getElementById(id);
const canvas = $("game");
const loadingEl = $("loading");
const fundsEl = $("funds");
const cashflowEl = $("cashflow");
const popEl = $("population");
const rankEl = $("rank");
const dateEl = $("date");
const taxRateInput = $("taxRate");
const taxRateValueEl = $("taxRateValue");
const toolbar = $("toolbar");
const newCityBtn = $("newCityBtn");
const speedGroup = $("speed");
const overlayBtn = $("overlayBtn");
const advisorEl = $("advisor");
const infoEl = $("info");
const fxEl = $("fx");
const bannerEl = $("banner");
const viewTagEl = $("viewTag");
const gameRoot = $("gameRoot");
const rciEls = { r: $("rciR"), c: $("rciC"), i: $("rciI") };

// World size of one lot, fixed by the KayKit kit's own modelling grid.
const TILE = 2;
const COLS = 28;
const ROWS = 18;

const TOOLS = {
  bulldoze: { cost: 1, key: "1" },
  road: { cost: 10, key: "2" },
  rzone: { cost: 20, key: "3" },
  czone: { cost: 25, key: "4" },
  izone: { cost: 25, key: "5" },
  power: { cost: 15, key: "6" },
  plant: { cost: 500, key: "7" },
  park: { cost: 30, key: "8" },
};

const services = {
  bus: { icon: "🚏", name: "Bus stop", code: "T", cost: 100, fee: 2, color: 0xffd048, effect: "Two stops shift 60% of trips to buses" },
  school: { icon: "🏫", name: "School", code: "S", cost: 250, fee: 5, color: 0xffbd39, model: "building_B", effect: "Homes grow 35% faster" },
  hospital: { icon: "🏥", name: "Hospital", code: "H", cost: 450, fee: 9, color: 0x29c9b0, model: "building_D", effect: "Cuts smog-related move-outs by 75%" },
  police: { icon: "🚓", name: "Police", code: "L", cost: 300, fee: 6, color: 0x4087ff, model: "building_F", effect: "Shops grow 40% faster" },
  fire: { icon: "🚒", name: "Fire", code: "F", cost: 300, fee: 6, color: 0xf04b38, model: "building_C", effect: "Industry grows 40% faster" },
};
const serviceTypes = Object.keys(services);
const coverage = {};
let serviceFees = 0;
let offline = 0;
for (const type of serviceTypes) {
  TOOLS[type] = services[type];
  coverage[type] = new Uint8Array(ROWS * COLS);
}

const ZONES = new Set(["rzone", "czone", "izone"]);
const PEOPLE_PER_LEVEL = 18;
const JOBS_PER_LEVEL = 12;

// Milliseconds per simulated month at each speed (0 = paused).
const SPEEDS = { 0: Infinity, 1: 1000, 2: 450, 3: 160 };

const RANKS = [
  [0, "Empty land"],
  [1, "Settlement"],
  [150, "Village"],
  [600, "Town"],
  [1800, "City"],
  [4000, "Capital"],
  [6500, "Metropolis"],
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SAVE_KEY = "blockopolis:save:v1";

const COLORS = {
  sky: "#8fc7e8",
  grassA: "#5fbf62",
  grassB: "#57b25a",
  rzoneEmpty: "#cdeccb",
  czoneEmpty: "#cfe3f5",
  izoneEmpty: "#f0e2bd",
  power: "#8a8a2f",
  powerLive: "#ffe14d",
  pole: "#4a4030",
};

let grid = [];
let tool = "bulldoze";
let funds = 10000;
let population = 0;
let jobs = 0;
let monthCounter = 0;
let taxRate = 9;
let speed = 1;
let painting = false;
let previousCell = null;
let stroke = null;
const history = [];
const budget = $("budget");
const undoBtn = $("undoBtn");
let cashflow = 0;
let demand = { r: 0.3, c: 0.1, i: 0.4 };
let pollution = new Float32Array(ROWS * COLS);
let landValue = new Float32Array(ROWS * COLS);
let bestRank = 0;
let overlayDirty = true;
let yearNet = 0;
let hoverCell = null; // the lot under the pointer, for the inspector line
let flash = null; // { text, until } — a one-off advisor message (milestones)

function emptyTile() {
  return { type: "grass", level: 0, powered: false, dark: 0 };
}

function makeTile(type, level = 0) {
  return { type, level, powered: false, dark: 0 };
}

function blankGrid() {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, emptyTile));
}

function newCity() {
  history.length = 0;
  undoBtn.disabled = true;
  yearNet = 0;
  grid = blankGrid();
  funds = 10000;
  population = 0;
  jobs = 0;
  monthCounter = 0;
  cashflow = 0;
  bestRank = 0;
  flash = null;
  demand = { r: 0.3, c: 0.1, i: 0.4 };
  pollution.fill(0);
  landValue.fill(0.5);
  updateHUD();
}

// --- save / load ---------------------------------------------------------
// One character per tile type plus one digit for its level keeps a whole city
// to about a kilobyte of localStorage.

const TYPE_CODES = { grass: ".", road: "=", rzone: "r", czone: "c", izone: "i", power: "+", plant: "P", park: "p" };
for (const type of serviceTypes) TYPE_CODES[type] = services[type].code;
const CODE_TYPES = Object.fromEntries(Object.entries(TYPE_CODES).map(([k, v]) => [v, k]));

function saveCity() {
  try {
    const tiles = grid.map((row) => row.map((t) => TYPE_CODES[t.type] + t.level).join("")).join("");
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, cols: COLS, rows: ROWS, tiles, funds, monthCounter, taxRate, bestRank, yearNet })
    );
  } catch {
    /* private mode or storage full: the city just won't persist */
  }
}

function loadCity() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!data || data.v !== 1 || data.cols !== COLS || data.rows !== ROWS) return false;
    if (typeof data.tiles !== "string" || data.tiles.length !== ROWS * COLS * 2) return false;
    const next = blankGrid();
    for (let i = 0; i < ROWS * COLS; i++) {
      const type = CODE_TYPES[data.tiles[i * 2]];
      const level = Math.min(3, Math.max(0, Number(data.tiles[i * 2 + 1]) || 0));
      if (!type) return false;
      next[Math.floor(i / COLS)][i % COLS] = makeTile(type, ZONES.has(type) ? level : 0);
    }
    grid = next;
    funds = Number.isFinite(data.funds) ? data.funds : 10000;
    monthCounter = Number.isInteger(data.monthCounter) ? Math.max(0, data.monthCounter) : 0;
    taxRate = Math.min(20, Math.max(0, data.taxRate ?? 9));
    yearNet = Number.isFinite(data.yearNet) ? data.yearNet : 0;
    bestRank = Number.isInteger(data.bestRank) ? data.bestRank : 0;
    taxRateInput.value = taxRate;
    refreshCity();
    return true;
  } catch {
    return false;
  }
}

// --- simulation ----------------------------------------------------------

function neighbors4(r, c) {
  return [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ].filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS);
}

function nearRoad(r, c) {
  return neighbors4(r, c).some(([nr, nc]) => grid[nr][nc].type === "road");
}

function isConductive(tile) {
  return tile.type === "power" || tile.type === "plant" || tile.type === "road";
}

// Flood-fill power outward from every plant across the conductive network
// (power lines, roads, and the plants themselves).
function updatePower() {
  for (const row of grid) for (const t of row) t.powered = false;
  const queue = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c].type === "plant") {
        grid[r][c].powered = true;
        queue.push([r, c]);
      }
    }
  }
  while (queue.length) {
    const [r, c] = queue.shift();
    for (const [nr, nc] of neighbors4(r, c)) {
      const t = grid[nr][nc];
      if (!t.powered && isConductive(t)) {
        t.powered = true;
        queue.push([nr, nc]);
      }
    }
  }
  // zoned lots draw power from an adjacent powered conductor without being
  // conductors themselves (so power doesn't leapfrog across whole districts)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = grid[r][c];
      if (ZONES.has(t.type) || services[t.type]) {
        t.powered = neighbors4(r, c).some(([nr, nc]) => isConductive(grid[nr][nc]) && grid[nr][nc].powered);
      }
    }
  }
}

// Spread a value out from (r, c), fading to nothing just past `radius` tiles.
function splash(field, r, c, strength, radius) {
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
      const d = Math.hypot(dr, dc);
      if (d > radius + 0.5) continue;
      field[rr * COLS + cc] += strength * (1 - d / (radius + 1));
    }
  }
}

// Factories and power plants dirty the air around them; parks clean it and
// make a neighbourhood nicer to live in. Land value is what's left over.
function updateServices() {
  serviceFees = offline = 0;
  for (const type of serviceTypes) coverage[type].fill(0);
  // Multi-source breadth-first search. Overlapping districts never stack.
  for (const type of serviceTypes) {
    const queue = [];
    const field = coverage[type];
    function visit(r, c, distance) {
      for (const [y, x] of neighbors4(r, c)) {
        const i = y * COLS + x;
        if (field[i]) continue;
        if (grid[y][x].type === "road") {
          if (distance > (type === "bus" ? 3 : 6)) continue;
          queue.push([y, x, distance]);
        } else if (distance === 1) continue;
        field[i] = 1;
      }
    }
    grid.forEach((row, r) => row.forEach((t, c) => {
      if (t.type !== type) return;
      serviceFees += services[type].fee;
      t.active = t.powered && nearRoad(r, c);
      if (t.active) visit(r, c, 1);
      else offline++;
    }));
    for (const [r, c, distance] of queue) visit(r, c, distance + 1);
  }
}

// A commuter is one working-age resident. Allocate trips to available
// jobs by shortest road distance, without filling a job twice.
const load = new Float32Array(ROWS * COLS);
const junction = new Uint8Array(ROWS * COLS);
let routes = [];
let networkKey = "";
let trips = 0, riders = 0, jams = 0;
const roadIndex = (r, c) => r * COLS + c;
const coords = i => [Math.floor(i / COLS), i % COLS];

function planTrips() {
  const lots = grid.flat();
  const key = lots.map(t => TYPE_CODES[t.type] + (t.active ? "+" : t.level)).join("");
  if (networkKey === key) return;
  networkKey = key;
  load.fill(0);
  junction.fill(0);
  trips = riders = jams = 0;
  routes = [];
  const adjacent = lots.map((_, i) => neighbors4(...coords(i)).map(([r,c]) => roadIndex(r,c)));
  const roads = adjacent.map(list => list.filter(i => lots[i].type === "road"));
  const openings = lots.map(t => ["czone","izone"].includes(t.type) ? t.level * JOBS_PER_LEVEL : 0);
  const stops = adjacent.map(list => list.filter(i => lots[i].type === "bus" && lots[i].active));
  lots.forEach((t, i) => {
    if (t.type === "road" && roads[i].length >= 3) junction[i] = 1;
  });
  lots.forEach((home, start) => {
    if (home.type !== "rzone" || !home.level) return;
    let workers = home.level * PEOPLE_PER_LEVEL / 2;
    const parent = new Int16Array(lots.length).fill(-2);
    const queue = [...roads[start]];
    for (const i of queue) parent[i] = -1;
    for (const i of queue) {
      for (const j of adjacent[i]) {
        if (!openings[j]) continue;
        const count = Math.min(workers, openings[j]);
        workers -= count;
        openings[j] -= count;
        trips += count;
        const path = [];
        for (let k = i; k !== -1; k = parent[k]) path.push(k);
        path.reverse();
        // Board and alight at distinct stops along the commute.
        const first = path.findIndex(k => stops[k].length);
        let last = path.length - 1;
        while (last > first && last >= 0 && !stops[path[last]].length) last--;
        const transit = first >= 0 && first < 3 && last > first && last >= path.length - 3 &&
          stops[path[first]].some(a => stops[path[last]].some(b => a !== b));
        const bus = transit ? Math.round(count * 0.6) : 0;
        riders += bus;
        for (const k of path) load[k] += (count - bus) / (junction[k] ? 36 : 48);
        if (path.length > 1) routes.push({ path: path.map(coords), count: count - bus, bus: false });
        if (bus) routes.push({ path: path.slice(first,last+1).map(coords), count: bus, bus: true });
        if (!workers) return;
      }
      for (const next of roads[i]) {
        if (parent[next] !== -2) continue;
        parent[next] = i;
        queue.push(next);
      }
    }
  });
  for (const value of load) if (value >= 1) jams++;
}

function updateEnvironment() {
  updateServices();
  planTrips();
  const dirt = new Float32Array(ROWS * COLS);
  const green = new Float32Array(ROWS * COLS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = grid[r][c];
      if (t.type === "izone" && t.level > 0) splash(dirt, r, c, 0.22 * t.level, 3);
      else if (t.type === "plant") splash(dirt, r, c, 0.7, 3);
      else if (t.type === "road") dirt[r * COLS + c] += 0.04 + Math.min(1.5, load[r * COLS + c]) * 0.16;
      else if (t.type === "park") splash(green, r, c, 0.35, 2);
    }
  }
  for (let i = 0; i < ROWS * COLS; i++) {
    pollution[i] = Math.min(1, Math.max(0, dirt[i] - green[i] * 0.6));
    landValue[i] = Math.min(1, Math.max(0, 0.45 + green[i] - pollution[i] * 0.7));
  }
}

function clamp1(x) {
  return Math.max(-1, Math.min(1, x));
}

// R/C/I demand in -1..1. People move in when there are jobs; shops open when
// there are customers; factories sell to the wider world, so they always have
// a little demand. High taxes push every bar down.
function updateDemand(comJobs, indJobs) {
  const taxDrag = (taxRate - 7) * 0.045;
  demand = {
    r: clamp1((jobs * 1.3 + 40 - population) / (population + 60) - taxDrag),
    c: clamp1((population * 0.4 - comJobs) / (comJobs + 30) - taxDrag),
    i: clamp1((population * 0.5 + 50 - indJobs) / (indJobs + 40) - taxDrag),
  };
}

function countCity() {
  const counts = { road: 0, power: 0, plant: 0, park: 0, comJobs: 0, indJobs: 0, pop: 0 };
  for (const row of grid) {
    for (const t of row) {
      if (t.type === "rzone") counts.pop += t.level * PEOPLE_PER_LEVEL;
      else if (t.type === "czone") counts.comJobs += t.level * JOBS_PER_LEVEL;
      else if (t.type === "izone") counts.indJobs += t.level * JOBS_PER_LEVEL;
      else if (t.type in counts) counts[t.type]++;
    }
  }
  return counts;
}

function simulateTick() {
  updatePower();
  updateEnvironment();

  let counts = countCity();
  population = counts.pop;
  jobs = counts.comJobs + counts.indJobs;
  updateDemand(counts.comJobs, counts.indJobs);

  let grew = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = grid[r][c];
      if (!ZONES.has(t.type)) continue;

      // Lots that lose power for a few months start emptying out.
      if (!t.powered) {
        t.dark++;
        if (t.level > 0 && t.dark >= 4 && Math.random() < 0.25) t.level--;
        continue;
      }
      t.dark = 0;
      if (!nearRoad(r, c)) continue;

      const d = demand[t.type[0]];
      const lv = landValue[r * COLS + c];
      // Homes care about the neighbourhood; shops and factories less so.
      let appeal = t.type === "rzone" ? 0.3 + lv * 1.4 : t.type === "czone" ? 0.6 + lv * 0.8 : 1;

      const i = r * COLS + c;
      if (t.type === "rzone" && coverage.school[i]) appeal *= 1.35;
      if (t.type === "czone" && coverage.police[i]) appeal *= 1.4;
      if (t.type === "izone" && coverage.fire[i]) appeal *= 1.4;
      if (t.level < 3 && d > 0 && Math.random() < (0.02 + d * 0.14) * appeal) {
        t.level++;
        if (grew++ < 6) puff(r, c, 0xffe27a, 4);
      }
      else if (t.level > 0 && d < -0.35 && Math.random() < -d * 0.05) t.level--;
      else if (t.type === "rzone" && t.level > 0 && pollution[r * COLS + c] > 0.65 && Math.random() < (coverage.hospital[i] ? 0.01 : 0.04)) t.level--;
    }
  }

  planTrips();
  forecast(true);

  monthCounter++;
  yearNet += cashflow;
  checkMilestones();
  updateHUD();
  if (grew && speed < 3) sfx.grow();
  if (monthCounter % 12 === 0) {
    // New year: show what the city earned, by the funds counter.
    const box = fundsEl.getBoundingClientRect();
    floatAt(box.left + box.width / 2, box.bottom + 16, `${1900 + monthCounter / 12 - 1}: ${yearNet >= 0 ? "+" : ""}${money(yearNet)}`, `yearly${yearNet >= 0 ? " gain" : ""}`);
    if (yearNet > 0) sfx.coin();
    fundsEl.classList.remove("bump");
    void fundsEl.offsetWidth;
    fundsEl.classList.add("bump");
    yearNet = 0;
  }
  if (monthCounter % 3 === 0) saveCity();
}

function rankIndex(pop) {
  let i = 0;
  while (i + 1 < RANKS.length && pop >= RANKS[i + 1][0]) i++;
  return i;
}

function checkMilestones() {
  const i = rankIndex(population);
  if (i > bestRank) {
    bestRank = i;
    if (i >= 2) {
      flash = { text: `🎉 We're a ${RANKS[i][1]} now! Keep it up, Mayor.`, until: monthCounter + 4 };
      showBanner("Your city is now a", RANKS[i][1]);
      sfx.fanfare();
    }
  }
}

// The advisor names the single most useful thing to do next.
function advice() {
  if (tool === "bus" && offline) return "🚏 " + offline + " service buildings offline. Check power and road access. Bus stops cost $2/mo each.";
  if (tool === "bus") return "🚏 Place powered stops by the first and last 3 road tiles of a commute. $2/mo each · " + riders + " riders. T shows traffic.";
  if (services[tool]) {
    const def = services[tool];
    return def.icon + " " + def.effect + ". $" + def.fee + "/mo. Needs power and a road. " + (offline ? offline + " offline." : "Reach: 6 road tiles.");
  }
  if (offline) return "🏛️ " + offline + " offline. Connect each service to power and a road. Upkeep still applies.";
  if (flash && monthCounter < flash.until) return flash.text;
  let unpowered = 0;
  let noRoad = 0;
  let plants = 0;
  let smoggyHomes = 0;
  const zoned = { rzone: 0, czone: 0, izone: 0 };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = grid[r][c];
      if (t.type === "plant") plants++;
      if (!ZONES.has(t.type)) continue;
      zoned[t.type]++;
      if (!t.powered) unpowered++;
      else if (!nearRoad(r, c)) noRoad++;
      if (t.type === "rzone" && t.level > 0 && pollution[r * COLS + c] > 0.65) smoggyHomes++;
    }
  }
  if (funds < 0) return "💸 You're in debt! Raise taxes a little or bulldoze roads and lines you don't need.";
  if (!grid.some(row => row.some(t => t.type === "road"))) return "Lay a road first. Drag across empty land or tap one lot at a time.";
  if (!zoned.rzone) return "Zone homes beside the road. People need a place to live.";
  if (!zoned.izone && !jobs) return "Zone industry farther down the road for jobs. Keep smog away from homes.";
  if (plants === 0) return "🔌 Nothing grows without electricity. Build a Power Plant.";
  if (unpowered > 0) return `⚡ ${unpowered} zoned lot${unpowered > 1 ? "s have" : " has"} no power (red diamonds). Connect them with a road or power line.`;
  if (noRoad > 0) return `🛣️ ${noRoad} lot${noRoad > 1 ? "s" : ""} can't be reached. Every zone needs to touch a road.`;
  if (jams) return "🚦 " + jams + " overloaded road tiles. Press T to find them. Add a shortcut or pair bus stops near homes and jobs.";
  if (smoggyHomes > 0) return `🏭 ${smoggyHomes} home${smoggyHomes > 1 ? "s are" : " is"} choking on smog. Keep homes away from factories, or plant parks between.`;
  if (population >= 150 && !serviceFees && cashflow >= 5) return "🏛️ Open City services to build your first school along a busy residential road.";
  if (cashflow < 0) return `📉 You're losing $${Math.round(-cashflow)} a month. Grow the city or raise taxes.`;
  if (taxRate >= 14 && demand.r < 0) return "🧾 High taxes are driving people away. Try lowering the tax rate.";
  const want = [
    ["r", "rzone", "🏠 People want to move in. Zone more Residential."],
    ["c", "czone", "🏬 Residents want places to shop. Zone more Commercial."],
    ["i", "izone", "🏭 Businesses want factories. Zone more Industrial."],
  ].sort((a, b) => demand[b[0]] - demand[a[0]]);
  const [k, type, msg] = want[0];
  if (demand[k] > 0.4) {
    const free = grid.flat().filter((t) => t.type === type && t.level < 3).length;
    if (free < 3) return msg;
  }
  if (population > 0) return `🙂 ${RANKS[rankIndex(population)][1]} of ${population.toLocaleString()}. Parks raise land value, so homes grow faster near them.`;
  return "⏳ Lots grow on their own over the months. Give it a little time.";
}

function money(n) {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString()}`;
}

function updateHUD() {
  fundsEl.textContent = money(funds);
  fundsEl.classList.toggle("bad", funds < 0);
  cashflowEl.textContent = `${cashflow >= 0 ? "+" : ""}${money(cashflow)}/mo`;
  cashflowEl.classList.toggle("bad", cashflow < 0);
  popEl.textContent = population.toLocaleString();
  const rank = rankIndex(population);
  rankEl.textContent = RANKS[rank][1] + (RANKS[rank + 1] ? " → " + RANKS[rank + 1][0] : " ★");
  dateEl.textContent = `${MONTHS[monthCounter % 12]} ${1900 + Math.floor(monthCounter / 12)}`;
  taxRateValueEl.textContent = `${taxRate}%`;
  for (const k of ["r", "c", "i"]) {
    rciEls[k].style.setProperty("--d", demand[k].toFixed(3));
    rciEls[k].closest(".rci-bar").title = `${{ r: "Residential", c: "Commercial", i: "Industrial" }[k]} demand: ${Math.round(demand[k] * 100)}`;
  }
  const tip = advice();
  if (advisorEl.textContent !== tip) {
    advisorEl.textContent = tip;
    advisorEl.classList.remove("new");
    void advisorEl.offsetWidth; // restart the pop-in animation
    advisorEl.classList.add("new");
  }
  for (const el of toolbar.querySelectorAll(".tool")) {
    if (!el.dataset.tool) continue;
    el.classList.toggle("cant", funds < TOOLS[el.dataset.tool].cost);
  }
  if (hoverCell) showInfo(hoverCell);
  overlayDirty = true;
}

// Re-derive everything that isn't saved (power, pollution, counts) after a load
// or a big edit, without advancing the clock.
function forecast(collect = false) {
  const counts = countCity();
  population = counts.pop;
  jobs = counts.comJobs + counts.indJobs;

  const upkeep = counts.road * 0.4 + counts.power * 0.3 + counts.plant * 40 + counts.park * 0.5 + serviceFees;
  const income = (population + jobs) * (taxRate / 100) * 0.75;
  cashflow = income - upkeep;
  if (collect) funds += cashflow;
  updateDemand(counts.comJobs, counts.indJobs);
  const next = RANKS[rankIndex(population) + 1];
  const dollars = n => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  $("ledger").textContent = [
    next ? "Next rank · " + next[1] + " at " + next[0].toLocaleString() + (next[0] === 1 ? " resident" : " residents") : "Metropolis · Highest rank",
    population.toLocaleString() + " residents · " + jobs.toLocaleString() + " jobs",
    "Commutes   " + trips + " · " + riders + " by bus",
    "Overloaded roads   " + jams,
    "Monthly taxes   " + dollars(income),
    "Upkeep   " + dollars(upkeep),
    "Services included   " + dollars(serviceFees) + " · " + offline + " offline",
    "Net per month   " + dollars(cashflow),
    "Funds in 12 months   " + dollars(funds + 12 * cashflow),
  ].join("\n");
  $("budgetTax").value = taxRate;
  $("budgetRate").textContent = taxRate + "%";
}

function refreshCity() {
  updatePower();
  updateEnvironment();
  forecast();
  bestRank = Math.max(bestRank, rankIndex(population));
  updateHUD();
}

let lastComplaint = 0;
function complain(r, c) {
  const now = performance.now();
  if (now - lastComplaint < 700) return;
  lastComplaint = now;
  floatAtTile(r, c, "Not enough money!");
  sfx.error();
}

function applyTool(r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
  const t = grid[r][c];
  const def = TOOLS[tool];

  if (tool === "bulldoze") {
    if (t.type === "grass") return false;
    grid[r][c] = emptyTile();
    funds -= def.cost;
    puff(r, c, 0x9b8b76, 12);
    sfx.bulldoze();
  } else {
    if (t.type !== "grass") return false; // build on empty land only
    if (funds < def.cost) {
      complain(r, c);
      return false;
    }
    grid[r][c] = makeTile(tool);
    funds -= def.cost;
    puff(r, c, 0xffffff, 6);
    sfx.build(tool);
  }
  if (!stroke) {
    stroke = { edits: [], cost: 0 };
    history.push(stroke);
    if (history.length > 40) history.shift();
    undoBtn.disabled = false;
  }
  stroke.edits.push({ r, c, before: t });
  stroke.cost += def.cost;
  floatAtTile(r, c, `-$${def.cost}`);
  // Power and pollution update immediately, so a new line lights up at once.
  refreshCity();
  return true;
}

function meter(label, value, color) {
  return `<span class="meter">${label}<span><i style="width:${Math.round(value * 100)}%;background:${color}"></i></span></span>`;
}

const TILE_NAMES = {
  grass: ["🌱", "Empty land"],
  road: ["🛣️", "Road"],
  power: ["⚡", "Power line"],
  plant: ["🔌", "Power plant"],
  park: ["🌳", "Park"],
  rzone: ["🏠", "Homes"],
  czone: ["🏬", "Shops"],
  izone: ["🏭", "Industry"],
};

const TOOL_NAMES = {
  bulldoze: "Bulldoze",
  road: "Build road",
  rzone: "Zone homes",
  czone: "Zone shops",
  izone: "Zone industry",
  power: "Build power line",
  plant: "Build power plant",
  park: "Build park",
};

// The inspector card: what this lot is, what it needs, and what the current
// tool would do to it. Built from our own strings only.
function tileInfoHTML(r, c) {
  const t = grid[r][c];
  const i = r * COLS + c;
  const [icon, name] = TILE_NAMES[t.type];
  const parts = [`<strong>${icon} ${name}</strong>`];
  const line = (html) => parts.push(`<div>${html}</div>`);
  if (services[t.type]) {
    const def = services[t.type];
    line((t.active ? "Open" : "Offline · needs power and road access") + " · $" + def.fee + "/mo");
    line(def.effect);
  }
  if (ZONES.has(t.type)) {
    const icons = serviceTypes.filter(k => coverage[k][i]).map(k => services[k].icon);
    line("Services · " + (icons.join(" ") || "None"));
  }
  switch (t.type) {
    case "road":
      line((junction[i] ? "Intersection" : "Road") + " · " + Math.round(load[i] * 100) + "% of capacity");
      line("Connects lots and carries power.");
      break;
    case "power":
      line(t.powered ? '<span class="ok">⚡ Live</span>' : '<span class="need">Not connected to a plant</span>');
      break;
    case "plant":
      line("Powers everything wired to it. $40/mo upkeep, and it pollutes.");
      break;
    case "park":
      line("Cleans the air and raises land value nearby.");
      break;
    case "rzone":
    case "czone":
    case "izone": {
      const amount = t.type === "rzone" ? `${t.level * PEOPLE_PER_LEVEL} people` : `${t.level * JOBS_PER_LEVEL} jobs`;
      line(`Level ${t.level} of 3 · ${amount}`);
      const needs = [];
      if (!t.powered) needs.push("power");
      if (!nearRoad(r, c)) needs.push("a road");
      if (needs.length) line(`<span class="need">Needs ${needs.join(" and ")}</span>`);
      else line(t.level >= 3 ? '<span class="ok">Fully grown</span>' : '<span class="ok">Growing</span>');
      break;
    }
    default:
      break;
  }
  if (t.type !== "road" && t.type !== "power") {
    parts.push(meter("Pollution", pollution[i], "#ff8a5b"));
    parts.push(meter("Land value", landValue[i], "#6fb6ff"));
  }
  const def = TOOLS[tool];
  const blocked = tool === "bulldoze" ? t.type === "grass" : t.type !== "grass";
  if (!blocked) {
    const short = funds < def.cost;
    parts.push(`<div class="cost${short ? " bad" : ""}">${TOOL_NAMES[tool]}: $${def.cost}${short ? " (not enough money)" : ""}</div>`);
  }
  return parts.join("");
}

let pointerX = 0;
let pointerY = 0;

// The card sits beside the pointer, flipping left near the right edge.
function showInfo(cell) {
  infoEl.innerHTML = tileInfoHTML(cell.r, cell.c);
  infoEl.hidden = false;
  const w = infoEl.offsetWidth;
  const h = infoEl.offsetHeight;
  const x = pointerX + 18 + w > innerWidth - 8 ? pointerX - 18 - w : pointerX + 18;
  const y = Math.min(pointerY + 18, innerHeight - h - 8);
  infoEl.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`;
}

// ---------------------------------------------------------------------------
// 3D renderer
// ---------------------------------------------------------------------------

const MODEL_DIR = "models/";
const MODEL_NAMES = [
  "base",
  "road_straight", "road_straight_crossing", "road_corner", "road_tsplit", "road_junction",
  "building_A", "building_B", "building_C", "building_D",
  "building_E", "building_F", "building_G", "building_H",
  "watertower", "bush", "bench", "dumpster", "box_A", "box_B",
  "firehydrant", "streetlight", "trafficlight_A", "trash_A",
  "car_sedan", "car_taxi", "car_hatchback", "car_stationwagon", "car_police",
];

// Which kit building stands in for each zone type at growth levels 1-3.
// Industrial level 1 is a yard of crates rather than a building, so it reads as
// "zoned and working" without pretending to be an office block.
const ZONE_BUILDINGS = {
  rzone: ["building_A", "building_B", "building_E"],
  czone: ["building_F", "building_D", "building_H"],
  izone: [null, "building_C", "building_G"],
};

const CARS = ["car_sedan", "car_taxi", "car_hatchback", "car_stationwagon", "car_police"];

const models = new Map();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.sky);
scene.fog = new THREE.Fog(COLORS.sky, 80, 200);

const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400);
camera.position.set(0, 31, 33);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 14;
controls.maxDistance = 130;
controls.maxPolarAngle = 1.35;
controls.target.set(0, 0, 0);
// Left button paints; orbiting is on the right button (two fingers on touch) so
// that dragging out a row of road never spins the camera.
controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

const skyLight = new THREE.HemisphereLight(0xcfe8ff, 0x6f8a5c, 1.05);
scene.add(skyLight);
scene.add(new THREE.AmbientLight(0xffffff, 0.2));

const sun = new THREE.DirectionalLight(0xfff4dd, 1.5);
sun.position.set(34, 58, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 160;
sun.shadow.camera.left = -45;
sun.shadow.camera.right = 45;
sun.shadow.camera.top = 45;
sun.shadow.camera.bottom = -45;
sun.shadow.bias = -0.0015;
scene.add(sun);

const cityGroup = new THREE.Group();
scene.add(cityGroup);

const WORLD_W = COLS * TILE;
const WORLD_H = ROWS * TILE;
const HALF_PI = Math.PI / 2;

function tileX(c) {
  return (c - (COLS - 1) / 2) * TILE;
}

function tileZ(r) {
  return (r - (ROWS - 1) / 2) * TILE;
}

// Two-tone checkerboard ground, the 2D version's grass carried over as a texture.
function makeGroundTexture() {
  const size = 64;
  const tile = document.createElement("canvas");
  tile.width = size * 2;
  tile.height = size * 2;
  const g = tile.getContext("2d");
  g.fillStyle = COLORS.grassA;
  g.fillRect(0, 0, size, size);
  g.fillRect(size, size, size, size);
  g.fillStyle = COLORS.grassB;
  g.fillRect(size, 0, size, size);
  g.fillRect(0, size, size, size);
  const texture = new THREE.CanvasTexture(tile);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(COLS / 2, ROWS / 2);
  texture.magFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD_W, WORLD_H),
  new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 1 })
);
ground.rotation.x = -HALF_PI;
ground.receiveShadow = true;
scene.add(ground);

// Skirt of plain grass so the city doesn't float on a hard-edged slab.
const skirt = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD_W * 4, WORLD_H * 4),
  new THREE.MeshStandardMaterial({ color: COLORS.grassB, roughness: 1 })
);
skirt.rotation.x = -HALF_PI;
skirt.position.y = -0.02;
scene.add(skirt);

// Materials we build ourselves; everything else rides the kit's texture atlas.
const zoneTintMaterials = {
  rzone: new THREE.MeshStandardMaterial({ color: COLORS.rzoneEmpty, roughness: 0.85 }),
  czone: new THREE.MeshStandardMaterial({ color: COLORS.czoneEmpty, roughness: 0.85 }),
  izone: new THREE.MeshStandardMaterial({ color: COLORS.izoneEmpty, roughness: 0.85 }),
};
const parkMaterial = new THREE.MeshStandardMaterial({ color: 0x4fa64f, roughness: 1 });
const poleMaterial =new THREE.MeshStandardMaterial({ color: COLORS.pole, roughness: 0.8 });
const wireLiveMaterial = new THREE.MeshStandardMaterial({
  color: COLORS.powerLive,
  emissive: 0x6b5a00,
  roughness: 0.5,
});
const wireDeadMaterial = new THREE.MeshStandardMaterial({ color: COLORS.power, roughness: 0.8 });
const alertMaterial = new THREE.MeshStandardMaterial({
  color: 0xd94f3d,
  emissive: 0x5a1a12,
  roughness: 0.5,
});

const poleGeometry = new THREE.BoxGeometry(0.12, 1.6, 0.12);
const armGeometry = new THREE.BoxGeometry(0.9, 0.1, 0.1);
const wireGeometry = new THREE.BoxGeometry(2, 0.06, 0.06);
const alertGeometry = new THREE.OctahedronGeometry(0.22);
const stackGeometry = new THREE.CylinderGeometry(0.16, 0.2, 1.5, 10);
const lampGeometry = new THREE.SphereGeometry(0.16, 12, 12);

// Deterministic per-tile randomness, so decor doesn't reshuffle every rebuild.
function hash(r, c, salt) {
  const n = Math.sin((r + 1) * 127.1 + (c + 1) * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// One visual day lasts two minutes, independent of calendar fast-forward.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const skyModes = ["Auto", "Day", "Dusk", "Night", "Rain"];
const skyIcons = ["🌤️", "☀️", "🌇", "🌙", "🌧️"];
let skyMode = reducedMotion.matches ? 1 : 0;
let worldTime = 0;
const windowLight = { value: 0 };
const litMaterials = new Map();

// The kit uses blue-grey glass in its atlas. Only powered copies use
// this shader, leaving roofs, brickwork and unpowered copies untouched.
function litMaterial(original) {
  if (!litMaterials.has(original)) {
    const mat = original.clone();
    mat.onBeforeCompile = shader => {
      shader.uniforms.windowLight = windowLight;
      shader.fragmentShader = "uniform float windowLight;\n" + shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float glassMask = smoothstep(0.045, 0.085, diffuseColor.b - diffuseColor.r)
                        * (1.0 - smoothstep(0.23, 0.35, diffuseColor.b));
        totalEmissiveRadiance += vec3(1.0,0.56,0.16) * glassMask * windowLight;`
      );
    };
    litMaterials.set(original, mat);
  }
  return litMaterials.get(original);
}

const skyDay = new THREE.Color(COLORS.sky), skyNight = new THREE.Color(0x172549);
const sunset = new THREE.Color(0xffae80), overcast = new THREE.Color(0x7795aa);
const sunlight = new THREE.Color(0xfff4dd), moonlight = new THREE.Color(0x99baff);
const skylightDay = new THREE.Color(0xcfe8ff), skylightNight = new THREE.Color(0x869acc);
const drops = new Float32Array(720 * 6);
const rainGeometry = new THREE.BufferGeometry();
rainGeometry.setAttribute("position", new THREE.BufferAttribute(drops, 3));
const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({
  color: 0xd4efff, transparent: true, depthWrite: false
}));
rain.frustumCulled = false;
scene.add(rain);
const seeds = Array.from({length: drops.length / 6}, (_, i) =>
  [hash(i,1,1), hash(i,2,1), hash(i,3,1)]);

function updateSky() {
  const angle = worldTime * Math.PI / 60;
  const elevation = skyMode === 0 ? Math.cos(angle) : [0,1,0,-1,0.65][skyMode];
  const night = 1 - THREE.MathUtils.smoothstep(elevation, -0.42, 0.36);
  const dusk = Math.max(0, 1 - Math.abs(elevation) * 2.4);
  const wet = skyMode === 4 ? 1 : skyMode === 0 ?
    THREE.MathUtils.smoothstep(Math.sin(worldTime / 14 - 1), 0.64, 0.95) : 0;
  scene.background.copy(skyDay).lerp(skyNight,night).lerp(sunset,dusk*0.9).lerp(overcast,wet*0.6);
  scene.fog.color.copy(scene.background);
  scene.fog.near = 80 - 26 * wet;
  scene.fog.far = 200 - 85 * wet;
  skyLight.color.copy(skylightDay).lerp(skylightNight,night);
  skyLight.intensity = 1.05 - 0.32 * night;
  sun.color.copy(sunlight).lerp(moonlight,night).lerp(sunset,dusk);
  sun.intensity = (1.5 - night * 0.99) * (1 - wet * 0.55);
  sun.position.set(34 - 65 * (skyMode ? dusk : Math.sin(angle)), 58 - dusk * 32, 26);
  windowLight.value = night * 1.3 + wet * 0.18;
  rain.visible = wet > 0.01 && !reducedMotion.matches;
  if (!rain.visible) return;
  rain.material.opacity = 0.48 * wet;
  seeds.forEach(([x,y,z], i) => {
    const h = 12 - (y * 12 + worldTime * 10) % 12;
    const k = i * 6;
    drops[k] = (x - 0.5) * (WORLD_W + 12) - h * 0.16;
    drops[k+1] = h;
    drops[k+2] = (z - 0.5) * (WORLD_H + 12);
    drops[k+3] = drops[k] - 0.06;
    drops[k+4] = h + 0.38;
    drops[k+5] = drops[k+2];
  });
  rainGeometry.attributes.position.needsUpdate = true;
}

function showSkyMode() {
  const btn = $("skyBtn");
  btn.textContent = skyIcons[skyMode];
  btn.title = "Sky: " + skyModes[skyMode] + " (N)";
  btn.setAttribute("aria-label", btn.title);
  updateSky();
}
$("skyBtn").onclick = () => {
  skyMode = (skyMode + 1) % skyModes.length;
  showSkyMode();
};
showSkyMode();

// Batch the walkers into a single draw call, including alternating legs.
const walkers = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
  new THREE.MeshLambertMaterial(), 32 * 4);
walkers.frustumCulled = false;
scene.add(walkers);
const pose = new THREE.Object3D();
const shirtColors = [0xf45542,0xffcf32,0x39cac7,0x8454e5,0xf9fbff];
const walkerColor = new THREE.Color();
for (let i = 0; i < 32; i++) {
  [shirtColors[i%5], [0x9b583a,0xffcea3,0xc58150][i%3],0x233450,0x233450].forEach((color,j) =>
    walkers.setColorAt(i*4+j, walkerColor.set(color)));
}
let footRoutes = [], lastRoutes;
// Offset both ends to the same sidewalk corner where two roads meet.
function sidewalk(path, k, side) {
  const [r,c] = path[k];
  const [pr,pc] = path[Math.max(0,k-1)];
  const [nr,nc] = path[Math.min(path.length-1,k+1)];
  return [tileX(c) - Math.sign(nr-pr)*side, tileZ(r) + Math.sign(nc-pc)*side];
}

function updateWalkers() {
  if (lastRoutes !== routes) {
    lastRoutes = routes;
    footRoutes = routes.filter(route => !route.bus);
  }
  const n = footRoutes.length && !reducedMotion.matches ? Math.min(32, Math.ceil(population/32)) : 0;
  walkers.count = n * 4;
  for (let i = 0; i < n; i++) {
    const path = footRoutes[i % footRoutes.length].path;
    const length = path.length - 1;
    const distance = (worldTime * (0.35 + hash(i,4,1)*0.2) + hash(i,5,1)*2*length) % (2*length);
    const pos = Math.min(length - 0.0001, length - Math.abs(distance - length));
    const k = Math.floor(pos), f = pos-k;
    const [r,c] = path[k], [nr,nc] = path[k+1];
    const side = i%2 ? 0.8 : -0.8;
    const dx = nc-c, dz = nr-r;
    const [x1,z1] = sidewalk(path,k,side);
    const [x2,z2] = sidewalk(path,k+1,side);
    const x = x1 + (x2-x1)*f, z = z1 + (z2-z1)*f;
    const stride = Math.sin(distance * 21)*0.05;
    function part(j, y, w, h, offset) {
      pose.position.set(x + dx*offset, y, z + dz*offset);
      pose.scale.set(w,h,w);
      pose.updateMatrix();
      walkers.setMatrixAt(i*4+j, pose.matrix);
    }
    part(0,0.31,0.15,0.17,0);
    part(1,0.46,0.12,0.12,0);
    part(2,0.17,0.065,0.14,stride);
    part(3,0.17,0.065,0.14,-stride);
  }
  if (n) walkers.instanceMatrix.needsUpdate = true;
}

function instance(name, powered = false) {
  const proto = models.get(name);
  if (!proto) return new THREE.Group();
  const clone = proto.clone(true);
  clone.traverse((obj) => {
    if (!obj.isMesh) return;
    if (powered) obj.material = litMaterial(obj.material);
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
  return clone;
}

const DIR = { N: 1, S: 2, E: 4, W: 8 };

function roadMask(r, c) {
  let mask = 0;
  if (r > 0 && grid[r - 1][c].type === "road") mask |= DIR.N;
  if (r < ROWS - 1 && grid[r + 1][c].type === "road") mask |= DIR.S;
  if (c < COLS - 1 && grid[r][c + 1].type === "road") mask |= DIR.E;
  if (c > 0 && grid[r][c - 1].type === "road") mask |= DIR.W;
  return mask;
}

// Road pieces are authored open along -Z/+Z (straight), +X/+Z (corner) and
// everything-but--X (T-split); these rotations spin them onto the neighbour mask.
function roadPiece(mask, crossing) {
  const n = !!(mask & DIR.N);
  const s = !!(mask & DIR.S);
  const e = !!(mask & DIR.E);
  const w = !!(mask & DIR.W);
  const count = n + s + e + w;

  if (count === 4) return { name: "road_junction", rot: 0 };
  if (count === 3) {
    if (!w) return { name: "road_tsplit", rot: 0 };
    if (!s) return { name: "road_tsplit", rot: HALF_PI };
    if (!e) return { name: "road_tsplit", rot: Math.PI };
    return { name: "road_tsplit", rot: 3 * HALF_PI };
  }
  if (count === 2 && ((n && s) || (e && w))) {
    const name = crossing ? "road_straight_crossing" : "road_straight";
    return { name, rot: n && s ? 0 : HALF_PI };
  }
  if (count === 2) {
    if (e && s) return { name: "road_corner", rot: 0 };
    if (n && e) return { name: "road_corner", rot: HALF_PI };
    if (n && w) return { name: "road_corner", rot: Math.PI };
    return { name: "road_corner", rot: 3 * HALF_PI };
  }
  // Dead ends and lone tiles: lay a straight piece along whichever axis it joins.
  if (e || w) return { name: "road_straight", rot: HALF_PI };
  return { name: "road_straight", rot: 0 };
}

// A straight road gets painted crosswalks where it runs past a grown lot.
function wantsCrossing(r, c) {
  return neighbors4(r, c).some(([nr, nc]) => {
    const t = grid[nr][nc];
    return (t.type === "rzone" || t.type === "czone" || t.type === "izone") && t.level > 0;
  });
}

const bobbing = [];

function buildGrassTile(group, r, c) {
  const roll = hash(r, c, 3);
  if (roll < 0.1) {
    const bush = instance("bush");
    bush.position.set((hash(r, c, 4) - 0.5) * 1.2, 0, (hash(r, c, 5) - 0.5) * 1.2);
    bush.scale.setScalar(1.4 + hash(r, c, 6) * 0.8);
    group.add(bush);
  } else if (roll < 0.13) {
    const trash = instance("trash_A");
    trash.position.set((hash(r, c, 7) - 0.5) * 1.2, 0, (hash(r, c, 8) - 0.5) * 1.2);
    group.add(trash);
  }
}

function buildRoadTile(group, r, c, mask) {
  const { name, rot } = roadPiece(mask, wantsCrossing(r, c));
  const road = instance(name);
  road.rotation.y = rot;
  // Flat plates: let them receive shadows but not cast, which only causes acne.
  road.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = false;
  });
  group.add(road);

  const bits = hash(r, c, 11);
  if (name === "road_junction" && bits < 0.6) {
    const light = instance("trafficlight_A");
    light.position.set(0.78, 0.1, 0.78);
    light.rotation.y = Math.PI;
    group.add(light);
  } else if (bits < 0.18) {
    const lamp = instance("streetlight");
    lamp.position.set(0.85, 0.1, hash(r, c, 12) - 0.5);
    lamp.rotation.y = rot;
    group.add(lamp);
  } else if (bits < 0.24) {
    const hydrant = instance("firehydrant");
    hydrant.position.set(-0.82, 0.1, hash(r, c, 16) - 0.5);
    group.add(hydrant);
  }
}

function buildZoneTile(group, r, c, type, level, powered) {
  const lot = instance("base");
  if (level === 0) {
    // An empty lot is the kit's blank base plate, tinted to the zone colour.
    lot.traverse((obj) => {
      if (obj.isMesh) obj.material = zoneTintMaterials[type];
    });
  }
  group.add(lot);

  if (level === 0) {
    const marker = instance(hash(r, c, 21) < 0.5 ? "box_A" : "box_B");
    marker.position.set((hash(r, c, 22) - 0.5) * 1.1, 0.1, (hash(r, c, 23) - 0.5) * 1.1);
    group.add(marker);
  } else {
    const name = ZONE_BUILDINGS[type][level - 1];
    if (name) {
      const building = instance(name, powered);
      // Buildings ship with their own base plate; drop it on top of the lot.
      building.position.y = 0.1;
      building.rotation.y = Math.floor(hash(r, c, 24) * 4) * HALF_PI;
      group.add(building);
    } else {
      // Industrial level 1: a working yard rather than a building.
      const dumpster = instance("dumpster");
      dumpster.position.set(-0.4, 0.1, -0.4);
      dumpster.rotation.y = HALF_PI * Math.floor(hash(r, c, 25) * 4);
      group.add(dumpster);
      for (let i = 0; i < 3; i++) {
        const box = instance(i % 2 ? "box_A" : "box_B");
        box.position.set(0.2 + hash(r, c, 26 + i) * 0.6, 0.1, 0.1 + hash(r, c, 30 + i) * 0.7);
        box.scale.setScalar(1.6);
        group.add(box);
      }
    }

    if (type === "rzone" && hash(r, c, 33) < 0.4) {
      const bench = instance("bench");
      bench.position.set(-0.75, 0.1, 0.7);
      bench.scale.setScalar(1.6);
      group.add(bench);
    }
  }

  if (!powered) {
    // Floating red marker: this lot is zoned but unpowered, so it won't grow.
    const alert = new THREE.Mesh(alertGeometry, alertMaterial);
    alert.position.set(0, 2.4, 0);
    group.add(alert);
    bobbing.push({ mesh: alert, phase: hash(r, c, 34) * Math.PI * 2 });
  }
}

function buildPowerTile(group, powered) {
  const pole = new THREE.Mesh(poleGeometry, poleMaterial);
  pole.position.y = 0.8;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(armGeometry, poleMaterial);
  arm.position.y = 1.5;
  arm.castShadow = true;
  group.add(arm);

  // Wires run both ways so a line reads as connected from any angle.
  for (const rot of [0, HALF_PI]) {
    const wire = new THREE.Mesh(wireGeometry, powered ? wireLiveMaterial : wireDeadMaterial);
    wire.position.y = 1.5;
    wire.rotation.y = rot;
    group.add(wire);
  }
}

function buildPlantTile(group, powered) {
  group.add(instance("base"));

  const tower = instance("watertower");
  tower.position.set(-0.45, 0.1, -0.4);
  tower.scale.setScalar(1.9);
  group.add(tower);

  const stack = new THREE.Mesh(stackGeometry, poleMaterial);
  stack.position.set(0.5, 0.85, 0.35);
  stack.castShadow = true;
  group.add(stack);

  const dumpster = instance("dumpster");
  dumpster.position.set(0.45, 0.1, -0.6);
  group.add(dumpster);

  const lamp = new THREE.Mesh(lampGeometry, powered ? wireLiveMaterial : wireDeadMaterial);
  lamp.position.set(0.5, 1.72, 0.35);
  group.add(lamp);
}

function buildParkTile(group, r, c) {
  const lawn = instance("base");
  lawn.traverse((obj) => {
    if (obj.isMesh) obj.material = parkMaterial;
  });
  group.add(lawn);

  const spots = [
    [-0.55, -0.5],
    [0.5, -0.45],
    [-0.4, 0.5],
    [0.55, 0.45],
    [0, 0],
  ];
  spots.forEach(([x, z], i) => {
    if (i === 4 && hash(r, c, 40) < 0.5) return;
    const bush = instance("bush");
    bush.position.set(x + (hash(r, c, 41 + i) - 0.5) * 0.2, 0.1, z + (hash(r, c, 46 + i) - 0.5) * 0.2);
    bush.scale.setScalar(1.5 + hash(r, c, 51 + i) * 1.1);
    group.add(bush);
  });
  const bench = instance("bench");
  bench.position.set(0, 0.1, 0.75);
  bench.scale.setScalar(1.6);
  bench.rotation.y = Math.floor(hash(r, c, 56) * 4) * HALF_PI;
  group.add(bench);
}

// Share rooftop signs across buildings and camera angles.
const signs = {};
for (const type of serviceTypes) {
  const def = services[type];
  const badge = document.createElement("canvas");
  badge.width = badge.height = 128;
  const ctx = badge.getContext("2d");
  ctx.fillStyle = "#" + def.color.toString(16).padStart(6, "0");
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#17263b";
  ctx.stroke();
  ctx.font = "72px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(def.icon, 64, 88);
  const map = new THREE.CanvasTexture(badge);
  map.colorSpace = THREE.SRGBColorSpace;
  signs[type] = new THREE.SpriteMaterial({ map });
}

function buildTile(r, c, tile, mask) {
  const group = new THREE.Group();
  group.position.set(tileX(c), 0, tileZ(r));

  if (services[tile.type]) {
    const building = tile.type === "bus" ? instance("base") : instance(services[tile.type].model, tile.powered);
    if (tile.type === "bus") {
      group.add(instance("bench"));
      const post = new THREE.Mesh(poleGeometry, poleMaterial);
      post.scale.y = 0.55;
      post.position.set(0, 0.48, 0);
      group.add(post);
    }
    building.scale.y = 0.72;
    group.add(building);
    const sign = new THREE.Sprite(signs[tile.type]);
    sign.position.y = tile.type === "bus" ? 1.3 : new THREE.Box3().setFromObject(building).max.y + 0.65;
    sign.scale.setScalar(1.1);
    group.add(sign);
    if (!tile.active) {
      const alert = new THREE.Mesh(alertGeometry, alertMaterial);
      alert.position.set(0.65, sign.position.y, 0);
      group.add(alert);
    }
    return group;
  }
  switch (tile.type) {
    case "road":
      buildRoadTile(group, r, c, mask);
      break;
    case "power":
      buildPowerTile(group, tile.powered);
      break;
    case "plant":
      buildPlantTile(group, tile.powered);
      break;
    case "park":
      buildParkTile(group, r, c);
      break;
    case "rzone":
    case "czone":
    case "izone":
      buildZoneTile(group, r, c, tile.type, tile.level, tile.powered);
      break;
    default:
      buildGrassTile(group, r, c);
  }

  return group;
}

// One signature per tile; a tile is only rebuilt when its own signature moves,
// which keeps a 500-lot city to a handful of scene edits per simulated month.
function signature(r, c, tile) {
  if (tile.type === "road") {
    return `road|${roadMask(r, c)}|${wantsCrossing(r, c) ? 1 : 0}`;
  }
  if (services[tile.type]) return tile.type + "|0|" + tile.active + "|" + tile.powered;
  if (tile.type === "grass" || tile.type === "park") return tile.type;
  return `${tile.type}|${tile.level}|${tile.powered ? 1 : 0}`;
}

let tileNodes = [];
let tileSignatures = [];

function resetTiles() {
  for (const row of tileNodes) {
    for (const node of row) if (node) cityGroup.remove(node);
  }
  tileNodes = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
  tileSignatures = Array.from({ length: ROWS }, () => new Array(COLS).fill(""));
  bobbing.length = 0;
  for (const p of popping) if (p.frame) cityGroup.remove(p.frame);
  popping.length = 0;
}

function dropTile(r, c) {
  const old = tileNodes[r][c];
  if (!old) return;
  cityGroup.remove(old);
  for (let i = bobbing.length - 1; i >= 0; i--) {
    if (bobbing[i].mesh.parent === old) bobbing.splice(i, 1);
  }
}

// What a tile *is* (type and level), ignoring road joins and power, so only a
// real change makes it spring up.
function kindOf(sig) {
  return sig.split("|").slice(0, 2).join("|").replace(/^road\|.*/, "road");
}

function syncScene(now = 0) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const sig = signature(r, c, grid[r][c]);
      if (tileNodes[r][c] && sig === tileSignatures[r][c]) continue;

      const before = tileSignatures[r][c];
      dropTile(r, c);
      const node = buildTile(r, c, grid[r][c], roadMask(r, c));
      cityGroup.add(node);
      if (speed && !reducedMotion.matches && before && sig !== "grass" && kindOf(before) !== kindOf(sig)) {
        node.scale.set(1, 0.02, 1);
        const lot = grid[r][c];
        const rise = (ZONES.has(lot.type) && lot.level > Number(before.split("|")[1])) || services[lot.type] || lot.type === "plant";
        const frame = rise ? new THREE.LineSegments(frameGeometry, frameMaterial) : null;
        if (frame) {
          frame.position.set(node.position.x, 0, node.position.z);
          cityGroup.add(frame);
        }
        popping.push({ node, start: now, frame });
      }
      tileNodes[r][c] = node;
      tileSignatures[r][c] = sig;
    }
  }
}

// --- picking -------------------------------------------------------------

const pickPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD_W, WORLD_H),
  new THREE.MeshBasicMaterial({ visible: false })
);
pickPlane.rotation.x = -HALF_PI;
scene.add(pickPlane);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const hoverGeometry = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(-1, 0, -1),
  new THREE.Vector3(1, 0, -1),
  new THREE.Vector3(1, 0, 1),
  new THREE.Vector3(-1, 0, 1),
  new THREE.Vector3(-1, 0, -1),
]);
const hover = new THREE.Line(hoverGeometry, new THREE.LineBasicMaterial({ color: 0xf4c430 }));
hover.position.y = 0.16;
hover.visible = false;
scene.add(hover);

// A translucent tile in the tool's colour previews what you're about to place.
const TOOL_COLORS = {
  bulldoze: 0xff7a45,
  road: 0x9aa3b5,
  rzone: 0x6fe07a,
  czone: 0x6fb6ff,
  izone: 0xffc93c,
  power: 0xffe14d,
  plant: 0xffe14d,
  park: 0x3fbf5a,
};
const ghost = new THREE.Mesh(
  new THREE.PlaneGeometry(TILE * 0.96, TILE * 0.96),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })
);
ghost.rotation.x = -HALF_PI;
ghost.position.y = 0.15;
ghost.renderOrder = 3;
ghost.visible = false;
scene.add(ghost);

function cellFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(pickPlane, false)[0];
  if (!hit) return null;
  const c = Math.floor(hit.point.x / TILE + COLS / 2);
  const r = Math.floor(hit.point.z / TILE + ROWS / 2);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
  return { r, c };
}

function updateHover(cell) {
  if (!cell) {
    hover.visible = false;
    ghost.visible = false;
    infoEl.hidden = true;
    hoverCell = null;
    return;
  }
  hover.visible = true;
  hover.position.x = tileX(cell.c);
  hover.position.z = tileZ(cell.r);
  const affordable = tool === "bulldoze" || funds >= TOOLS[tool].cost;
  hover.material.color.set(affordable ? 0xf4c430 : 0xd94f3d);
  hoverCell = cell;
  ghost.visible = true;
  ghost.position.x = hover.position.x;
  ghost.position.z = hover.position.z;
  ghost.material.color.set(affordable ? TOOL_COLORS[tool] : 0xd94f3d);
  showInfo(cell);
}

// A single touch is a tap-to-build; two fingers orbit and pinch, so a one-finger
// drag isn't treated as a paint stroke (see controls.touches above).
let touchStart = null;

function finishStroke() {
  painting = false;
  previousCell = null;
  touchStart = null;
  if (stroke) saveCity();
  stroke = null;
}

function undoBuild() {
  finishStroke();
  const last = history.pop();
  if (!last) return;
  for (const { r, c, before } of last.edits.reverse()) grid[r][c] = before;
  funds += last.cost;
  undoBtn.disabled = !history.length;
  refreshCity();
  saveCity();
}

// Fill skipped samples with edge-connected steps so roads conduct even diagonally.
function paintTo(cell) {
  if (cell && previousCell && (tool === "road" || tool === "power")) {
    let { r, c } = previousCell;
    while (r !== cell.r || c !== cell.c) {
      if (Math.abs(cell.r - r) > Math.abs(cell.c - c)) r += Math.sign(cell.r - r);
      else c += Math.sign(cell.c - c);
      applyTool(r, c);
    }
  } else if (cell) applyTool(cell.r, cell.c);
  previousCell = cell;
}

undoBtn.addEventListener("click", undoBuild);
window.addEventListener("blur", finishStroke);

canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") {
    touchStart = e.isPrimary ? cellFromEvent(e) : null;
    return;
  }
  if (e.button !== 0) return;
  painting = true;
  canvas.setPointerCapture(e.pointerId);
  const cell = cellFromEvent(e);
  paintTo(cell);
});

canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  pointerX = e.clientX;
  pointerY = e.clientY;
  const cell = cellFromEvent(e);
  updateHover(cell);
  if (painting) paintTo(cell);
});

canvas.addEventListener("pointerup", (e) => {
  if (e.pointerType === "touch") {
    const cell = cellFromEvent(e);
    if (touchStart && cell && cell.r === touchStart.r && cell.c === touchStart.c) {
      applyTool(cell.r, cell.c);
    }
  } else if (painting && e.button === 0 && (tool === "road" || tool === "power")) {
    paintTo(cellFromEvent(e));
  }
  finishStroke();
});

canvas.addEventListener("pointercancel", finishStroke);
window.addEventListener("pointerup", finishStroke);
canvas.addEventListener("pointerleave", () => {
  updateHover(null);
});

// --- traffic -------------------------------------------------------------
// Cars drive tile to tile along the road network, keeping to the right-hand
// lane. More people means more cars, up to a cap.

const LANE = 0.42;
const cars = [];

const busBody = new THREE.BoxGeometry(0.54, 0.46, 1.34);
const busGlass = new THREE.BoxGeometry(0.55, 0.18, 1.35);
const busPaint = new THREE.MeshStandardMaterial({ color: 0xffbf24 });
const glass = new THREE.MeshStandardMaterial({ color: 0x203854 });
function spawnCar(route) {
  const mesh = route.bus ? new THREE.Group() : instance(CARS[Math.floor(Math.random() * CARS.length)]);
  if (route.bus) {
    const body = new THREE.Mesh(busBody, busPaint);
    body.position.y = 0.29;
    const windows = new THREE.Mesh(busGlass, glass);
    windows.position.y = 0.38;
    mesh.add(body, windows);
  }
  const step = Math.floor(Math.random() * (route.path.length - 1));
  scene.add(mesh);
  cars.push({ mesh, route, step, direction: 1, from: route.path[step], to: route.path[step+1],
    t: Math.random(), speed: route.bus ? 1.15 : 1.5, wait: 0 });
}

function removeCar(i) {
  scene.remove(cars[i].mesh);
  cars.splice(i, 1);
}

function placeCar(car) {
  const [fr, fc] = car.from;
  const [tr, tc] = car.to;
  const dx = tc - fc;
  const dz = tr - fr;
  const x = tileX(fc) + (tileX(tc) - tileX(fc)) * car.t - dz * LANE;
  const z = tileZ(fr) + (tileZ(tr) - tileZ(fr)) * car.t + dx * LANE;
  car.mesh.position.set(x, 0.1, z);
  // Ease the heading so cars swing round corners instead of snapping.
  const target = Math.atan2(dx, dz);
  let delta = target - car.mesh.rotation.y;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  car.mesh.rotation.y += delta * 0.25;
}

let displayedRoutes;
function updateTraffic(dt) {
  if (displayedRoutes !== routes) {
    displayedRoutes = routes;
    // Retain moving vehicles on routes that survived a change in demand.
    const key = route => route.bus + ":" + route.path.join(";");
    const active = new Map(routes.map(route => [key(route), route]));
    for (let i = cars.length - 1; i >= 0; i--) {
      if (!active.delete(key(cars[i].route))) removeCar(i);
    }
    const pending = [...active.values()].sort((a,b) => Number(b.bus) - Number(a.bus) || b.count - a.count);
    for (const route of pending) {
      if (cars.length >= 36) break;
      spawnCar(route);
    }
  }
  const pace = speed === 0 || isModal() ? 0 : 1 + (speed - 1) * 0.5;
  for (const car of cars) {
    const i = roadIndex(...car.to);
    car.wait = Math.max(0, car.wait - dt * pace);
    if (!car.wait) car.t += dt * car.speed * pace / (TILE * (1 + Math.min(3, load[i])));
    if (car.t >= 1) {
      car.t -= 1;
      car.step += car.direction;
      if (junction[i]) car.wait = 0.35 + Math.min(1, load[i]);
      if (!car.step || car.step === car.route.path.length - 1) {
        car.direction *= -1;
        if (car.route.bus) car.wait += 1;
      }
      car.from = car.to;
      car.to = car.route.path[car.step + car.direction];
    }
    placeCar(car);
  }
}

function clearTraffic() {
  while (cars.length) removeCar(cars.length - 1);
}

// --- data overlay ----------------------------------------------------------
// A translucent sheet over the ground that colours each lot by pollution or
// land value, so you can see why a neighbourhood is (or isn't) growing.

const OVERLAYS = ["off", "pollution", "land value", "power", "traffic"];
let overlay = "off";
const overlayData = new Uint8Array(COLS * ROWS * 4);
const overlayTexture = new THREE.DataTexture(overlayData, COLS, ROWS, THREE.RGBAFormat);
overlayTexture.magFilter = THREE.LinearFilter;
overlayTexture.colorSpace = THREE.SRGBColorSpace;
const overlayMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD_W, WORLD_H),
  new THREE.MeshBasicMaterial({ map: overlayTexture, transparent: true, depthWrite: false })
);
overlayMesh.rotation.x = -HALF_PI;
overlayMesh.position.y = 0.14;
overlayMesh.renderOrder = 2;
overlayMesh.visible = false;
scene.add(overlayMesh);

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function paintOverlay() {
  overlayDirty = false;
  overlayMesh.visible = overlay !== "off";
  if (!overlayMesh.visible) return;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const t = grid[r][c];
      let rgba;
      if (overlay === "traffic") {
        rgba = t.type !== "road" ? [0,0,0,0] : load[i] >= 1 ? [245,49,43,225] :
          load[i] >= 0.65 ? [255,177,20,210] : [34,215,151,170];
      } else if (services[overlay]) {
        rgba = coverage[overlay][i] ? [28, 234, 184, 175] : ZONES.has(t.type) ? [255, 100, 65, 170] : [0, 0, 0, 0];
      } else if (overlay === "pollution") {
        const p = pollution[i];
        rgba = [...mix([90, 200, 90], [150, 60, 20], p), 40 + p * 170];
      } else if (overlay === "land value") {
        const v = landValue[i];
        rgba = [...mix([200, 70, 60], [60, 140, 230], v), 150];
      } else if (ZONES.has(t.type) || services[t.type] || isConductive(t)) {
        rgba = t.powered ? [255, 220, 60, 170] : [220, 50, 40, 190];
      } else {
        rgba = [0, 0, 0, 0];
      }
      // DataTexture row 0 is the bottom (v = 0), which is the far edge (row ROWS-1).
      overlayData.set(rgba, ((ROWS - 1 - r) * COLS + c) * 4);
    }
  }
  overlayTexture.needsUpdate = true;
}

const OVERLAY_LEGENDS = {
  traffic: "<b>Traffic</b><br>Green · clear<br>Amber · busy<br>Red · overloaded",
  pollution: '<b>Pollution</b><span class="ramp" style="background:linear-gradient(90deg,#5ac85a,#963c14)"></span><span class="ends"><span>Clean</span><span>Smoggy</span></span>',
  "land value": '<b>Land value</b><span class="ramp" style="background:linear-gradient(90deg,#c8463c,#3c8ce6)"></span><span class="ends"><span>Low</span><span>High</span></span>',
  power: '<b>Power</b><span class="ramp" style="background:linear-gradient(90deg,#ffdc3c 50%,#dc3228 50%)"></span><span class="ends"><span>Powered</span><span>No power</span></span>',
};

function setOverlay(mode) {
  overlay = mode;
  const label = `Map view: ${overlay}`;
  overlayBtn.title = `${label} (V)`;
  overlayBtn.setAttribute("aria-label", label);
  overlayBtn.setAttribute("aria-pressed", String(overlay !== "off"));
  viewTagEl.hidden = overlay === "off";
  if (overlay !== "off") viewTagEl.innerHTML = OVERLAY_LEGENDS[overlay];
  paintOverlay();
}
$("trafficBtn").addEventListener("click", () => setOverlay("traffic"));
overlayBtn.addEventListener("click", () => {
  const modes = services[tool] ? [...OVERLAYS, tool] : OVERLAYS;
  setOverlay(modes[(modes.indexOf(overlay) + 1) % modes.length]);
  sfx.click();
});

// --- game feel: floating text, dust, pop-ins --------------------------------

const projected = new THREE.Vector3();

function floatAt(x, y, text, cls = "") {
  if (fxEl.childElementCount > 40) fxEl.firstElementChild.remove();
  const el = document.createElement("div");
  el.className = `float ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.addEventListener("animationend", () => el.remove());
  fxEl.append(el);
}

function floatAtTile(r, c, text, cls) {
  projected.set(tileX(c), 1.2, tileZ(r)).project(camera);
  if (projected.z > 1) return;
  floatAt(((projected.x + 1) / 2) * canvas.clientWidth, ((1 - projected.y) / 2) * canvas.clientHeight, text, cls);
}

let bannerTimer = 0;
function showBanner(small, big) {
  bannerEl.innerHTML = "";
  const ribbon = document.createElement("div");
  ribbon.className = "ribbon";
  const s = document.createElement("small");
  s.textContent = small;
  const b = document.createElement("strong");
  b.textContent = `${big}!`;
  ribbon.append(s, b);
  bannerEl.append(ribbon);
  bannerEl.classList.remove("show");
  void bannerEl.offsetWidth;
  bannerEl.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove("show"), 3600);
}

// Little cubes that burst out of a tile when you build or bulldoze.
const puffGeometry = new THREE.BoxGeometry(0.22, 0.22, 0.22);
const particles = [];

function puff(r, c, color, count) {
  if (reducedMotion.matches || !speed) return;
  for (let i = 0; i < count && particles.length < 160; i++) {
    const mesh = new THREE.Mesh(
      puffGeometry,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false })
    );
    mesh.position.set(tileX(c) + (Math.random() - 0.5) * 1.4, 0.3, tileZ(r) + (Math.random() - 0.5) * 1.4);
    scene.add(mesh);
    particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 3,
      vy: 2.5 + Math.random() * 2.5,
      vz: (Math.random() - 0.5) * 3,
      spin: (Math.random() - 0.5) * 10,
      life: 0.6 + Math.random() * 0.3,
      max: 0.9,
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      particles.splice(i, 1);
      continue;
    }
    p.vy -= 9 * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y = Math.max(0.12, p.mesh.position.y + p.vy * dt);
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.x += p.spin * dt;
    p.mesh.rotation.y += p.spin * dt;
    p.mesh.material.opacity = Math.min(0.9, p.life / p.max * 1.4);
  }
}

// Newly placed or newly grown tiles spring up out of the ground.
const popping = [];
const frameGeometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.95,1,1.95).translate(0,0.5,0));
const frameMaterial = new THREE.LineBasicMaterial({color:0xffbf32});

function easeOutBack(t) {
  const k = 1.9;
  return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
}

function updatePopping(now) {
  for (let i = popping.length - 1; i >= 0; i--) {
    const p = popping[i];
    const t = !p.node.parent || reducedMotion.matches ? 1 : Math.min(1, (now - p.start) / (p.frame ? 1250 : 380));
    if (p.frame) {
      p.frame.scale.y = 0.25 + 1.6 * t;
      p.node.scale.y = 0.04 + 0.96 * THREE.MathUtils.smoothstep(t, 0, 1);
      if (t === 1) cityGroup.remove(p.frame);
    } else p.node.scale.set(1, Math.max(0.02, easeOutBack(t)), 1);
    if (t >= 1) popping.splice(i, 1);
  }
}

// --- sound ------------------------------------------------------------------
// Tiny synthesised blips, so there are no audio files to load.

const MUTE_KEY = "blockopolis:muted";
const sfx = (() => {
  let ctx = null;
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    /* storage blocked: default to sound on */
  }
  let last = 0;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, { type = "square", vol = 0.06, slide = 0, delay = 0 } = {}) {
    if (muted) return;
    const a = audio();
    if (!a) return;
    const t = a.currentTime + delay;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function rumble(dur, vol) {
    if (muted) return;
    const a = audio();
    if (!a) return;
    const buffer = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = a.createBufferSource();
    src.buffer = buffer;
    const filter = a.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    const gain = a.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(a.destination);
    src.start();
  }

  // While dragging out a road, don't fire a sound for every single tile.
  const throttled = (fn) => (...args) => {
    const now = performance.now();
    if (now - last < 55) return;
    last = now;
    fn(...args);
  };

  const BUILD_PITCH = { road: 330, power: 523, plant: 220, park: 440, rzone: 392, czone: 440, izone: 294 };

  return {
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = value;
      try {
        localStorage.setItem(MUTE_KEY, value ? "1" : "0");
      } catch {
        /* ignore */
      }
    },
    click: () => tone(880, 0.04, { type: "triangle", vol: 0.04 }),
    build: throttled((kind) => {
      const f = BUILD_PITCH[kind] || 392;
      tone(f, 0.09, { type: "triangle", vol: 0.09 });
      tone(f * 1.5, 0.09, { type: "triangle", vol: 0.06, delay: 0.05 });
    }),
    bulldoze: throttled(() => {
      rumble(0.2, 0.25);
      tone(160, 0.16, { type: "sawtooth", vol: 0.03, slide: 0.5 });
    }),
    error: () => tone(140, 0.2, { type: "square", vol: 0.05, slide: 0.8 }),
    grow: () => {
      tone(784, 0.1, { type: "sine", vol: 0.035 });
      tone(1175, 0.16, { type: "sine", vol: 0.03, delay: 0.06 });
    },
    coin: () => {
      tone(988, 0.08, { type: "square", vol: 0.035 });
      tone(1319, 0.28, { type: "square", vol: 0.035, delay: 0.08 });
    },
    fanfare: () =>
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(f, i === 3 ? 0.55 : 0.14, { type: "triangle", vol: 0.08, delay: i * 0.12 })
      ),
  };
})();

const muteBtn = $("muteBtn");
function syncMute() {
  muteBtn.textContent = sfx.muted ? "🔇" : "🔊";
  muteBtn.setAttribute("aria-pressed", String(sfx.muted));
  muteBtn.setAttribute("aria-label", sfx.muted ? "Sound off" : "Sound on");
}
muteBtn.addEventListener("click", () => {
  sfx.setMuted(!sfx.muted);
  syncMute();
  sfx.click();
});
syncMute();

// --- screens: title and help ---------------------------------------------

const titleScreen = $("titleScreen");
const helpScreen = $("helpScreen");
const continueBtn = $("continueBtn");
const helpClose = $("helpClose");
let helpReturnFocus = null;

function isModal() {
  return budget.open || !titleScreen.hidden || !helpScreen.hidden || !!document.getElementById("loading");
}

function cityIsEmpty() {
  return grid.every((row) => row.every((t) => t.type === "grass"));
}

function showTitle() {
  const hasCity = !cityIsEmpty();
  continueBtn.hidden = !hasCity;
  $("continueInfo").textContent = hasCity
    ? `${RANKS[rankIndex(population)][1]} · ${population.toLocaleString()} people · ${dateEl.textContent}`
    : "";
  titleScreen.hidden = false;
  controls.autoRotate = !reducedMotion.matches;
  controls.autoRotateSpeed = 0.6;
  (hasCity ? continueBtn : $("startBtn")).focus();
}

function closeTitle() {
  titleScreen.hidden = true;
  controls.autoRotate = false;
  sfx.click();
  canvas.focus({ preventScroll: true });
}

function openHelp() {
  helpReturnFocus = document.activeElement;
  helpScreen.hidden = false;
  helpClose.focus();
  sfx.click();
}

function closeHelp() {
  helpScreen.hidden = true;
  if (helpReturnFocus && helpReturnFocus.isConnected) helpReturnFocus.focus();
}

function resetCity() {
  worldTime = 0;
  finishStroke();
  newCity();
  selectTool("road", true);
  setSpeed(1);
  taxRate = 9;
  taxRateInput.value = taxRate;
  resetTiles();
  clearTraffic();
  refreshCity();
  saveCity();
}

continueBtn.addEventListener("click", closeTitle);
$("startBtn").addEventListener("click", () => {
  if (!cityIsEmpty() && !confirm("Start a brand-new city? Your current city will be bulldozed.")) return;
  resetCity();
  closeTitle();
});
$("titleHelpBtn").addEventListener("click", openHelp);
$("helpBtn").addEventListener("click", openHelp);
helpClose.addEventListener("click", closeHelp);
helpScreen.addEventListener("click", (e) => {
  if (e.target === helpScreen) closeHelp();
});

const fullscreenBtn = $("fullscreenBtn");
if (!gameRoot.requestFullscreen) fullscreenBtn.hidden = true;
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else gameRoot.requestFullscreen?.().catch(() => {});
}
fullscreenBtn.addEventListener("click", toggleFullscreen);

// --- shell wiring --------------------------------------------------------

const servicesBtn = $("servicesBtn");
const standardTools = [...toolbar.children];
const serviceTools = [];
for (const type of serviceTypes) {
  const def = services[type];
  TILE_NAMES[type] = [def.icon, def.name];
  TOOL_NAMES[type] = "Build " + def.name;
  TOOL_COLORS[type] = def.color;
  OVERLAY_LEGENDS[type] = type === "bus" ? "<b>Bus stops</b><br>Mint · stop nearby<br>Orange · no stop" : "<b>" + def.name + "</b><br>Mint · served<br>Orange · out of reach";
  const btn = document.createElement("button");
  btn.className = "tool";
  btn.dataset.tool = type;
  btn.title = def.effect + " · $" + def.fee + "/mo";
  btn.innerHTML = '<span class="tool-icon">' + def.icon + '</span><span class="tool-name">' + def.name + '</span><small>$' + def.cost + '</small>';
  serviceTools.push(btn);
}
const back = document.createElement("button");
back.className = "tool";
back.innerHTML = "←<br>Build";
let previousTool = "road";
back.onclick = () => selectTool(previousTool);
servicesBtn.onclick = () => selectTool(services[tool] ? previousTool : "school");

function selectTool(name, quiet) {
  if (!TOOLS[name]) return;
  if (!!services[name] !== !!services[tool]) {
    if (services[name]) previousTool = tool;
    toolbar.replaceChildren(...(services[name] ? [back, ...serviceTools] : standardTools));
    servicesBtn.setAttribute("aria-pressed", String(!!services[name]));
    toolbar.scrollLeft = 0;
  }
  tool = name;
  if (services[name]) setOverlay(name);
  else if (services[overlay]) setOverlay("off");
  updateHUD();
  for (const el of toolbar.querySelectorAll(".tool")) {
    if (!el.dataset.tool) continue;
    const on = el.dataset.tool === name;
    if (on && services[name]) el.scrollIntoView({ block: "nearest", inline: "nearest" });
    el.classList.toggle("active", on);
    el.setAttribute("aria-pressed", String(on));
  }
  if (!quiet) sfx.click();
  if (hoverCell) updateHover(hoverCell);
}

toolbar.addEventListener("click", (e) => {
  const btn = e.target.closest(".tool");
  if (btn) selectTool(btn.dataset.tool);
});

function setSpeed(next) {
  speed = next;
  for (const el of speedGroup.querySelectorAll("button")) {
    el.setAttribute("aria-pressed", String(Number(el.dataset.speed) === speed));
  }
}

speedGroup.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-speed]");
  if (btn) {
    setSpeed(Number(btn.dataset.speed));
    sfx.click();
  }
});

// Camera keys: WASD / arrows pan across the map, Q / E spin around it.
const heldKeys = new Set();
const CAMERA_KEYS = new Set(["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camMove = new THREE.Vector3();

function updateCameraKeys(dt) {
  if (!heldKeys.size) return;
  const has = (...keys) => keys.some((k) => heldKeys.has(k));
  camera.getWorldDirection(camForward);
  camForward.y = 0;
  camForward.normalize();
  camRight.set(-camForward.z, 0, camForward.x);
  camMove.set(0, 0, 0);
  if (has("w", "arrowup")) camMove.add(camForward);
  if (has("s", "arrowdown")) camMove.sub(camForward);
  if (has("d", "arrowright")) camMove.add(camRight);
  if (has("a", "arrowleft")) camMove.sub(camRight);
  if (camMove.lengthSq()) {
    camMove.normalize().multiplyScalar(dt * camera.position.distanceTo(controls.target) * 0.8);
    const tx = Math.max(-WORLD_W / 2, Math.min(WORLD_W / 2, controls.target.x + camMove.x));
    const tz = Math.max(-WORLD_H / 2, Math.min(WORLD_H / 2, controls.target.z + camMove.z));
    camMove.set(tx - controls.target.x, 0, tz - controls.target.z);
    controls.target.add(camMove);
    camera.position.add(camMove);
  }
  const spin = (has("q") ? 1 : 0) - (has("e") ? 1 : 0);
  if (spin) {
    camMove.copy(camera.position).sub(controls.target).applyAxisAngle(Y_AXIS, spin * dt * 1.6);
    camera.position.copy(controls.target).add(camMove);
  }
}

let speedBeforePause = 1;
document.addEventListener("keydown", (e) => {
  if (budget.open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isModal() && !e.shiftKey) {
    e.preventDefault();
    if (!e.repeat) undoBuild();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  const target = e.target instanceof Element ? e.target : document.body;
  if (!helpScreen.hidden) {
    if (key === "escape" || key === "?" || key === "/") closeHelp();
    return;
  }
  if (!titleScreen.hidden) return;
  if (target.closest("input, textarea, select")) return;
  const name = Object.keys(TOOLS).find((k) => TOOLS[k].key === e.key);
  if (name) {
    selectTool(name);
    e.preventDefault();
  } else if (CAMERA_KEYS.has(key)) {
    heldKeys.add(key);
    e.preventDefault();
  } else if (e.key === " " && !target.closest("button")) {
    if (speed === 0) setSpeed(speedBeforePause || 1);
    else {
      speedBeforePause = speed;
      setSpeed(0);
    }
    sfx.click();
    e.preventDefault();
  } else if (key === "b") {
    servicesBtn.click();
  } else if (key === "n" && !e.repeat) {
    $("skyBtn").click();
  } else if (key === "t") {
    setOverlay(overlay === "traffic" ? "off" : "traffic");
  } else if (key === "v") {
    overlayBtn.click();
  } else if (key === "m") {
    muteBtn.click();
  } else if (key === "f") {
    toggleFullscreen();
  } else if (key === "?" || key === "/" || key === "h") {
    openHelp();
  }
});
document.addEventListener("keyup", (e) => heldKeys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => heldKeys.clear());

$("budgetBtn").addEventListener("click", () => {
  heldKeys.clear();
  forecast();
  budget.showModal();
});
$("budgetTax").addEventListener("input", () => {
  taxRateInput.value = $("budgetTax").value;
  taxRateInput.dispatchEvent(new Event("input"));
});
taxRateInput.addEventListener("input", () => {
  taxRate = Number(taxRateInput.value);
  refreshCity();
  saveCity();
});

newCityBtn.addEventListener("click", () => {
  if (!cityIsEmpty() && !confirm("Bulldoze this whole city and start over?")) return;
  resetCity();
  sfx.bulldoze();
});

window.addEventListener("pagehide", saveCity);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveCity();
});

function resize() {
  const width = canvas.clientWidth || 1;
  const height = canvas.clientHeight || 1;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

// --- boot ----------------------------------------------------------------

function loadModels() {
  const loader = new GLTFLoader();
  return Promise.all(
    MODEL_NAMES.map(
      (name) =>
        new Promise((resolve, reject) => {
          loader.load(
            `${MODEL_DIR}${name}.gltf`,
            (gltf) => {
              models.set(name, gltf.scene);
              resolve();
            },
            undefined,
            reject
          );
        })
    )
  );
}

let lastTick = 0;
let lastFrame = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - (lastFrame || now)) / 1000);
  lastFrame = now;
  if (!isModal() && now - lastTick > SPEEDS[speed]) {
    lastTick = now;
    simulateTick();
  }
  const liveDt = speed && !isModal() && !document.hidden ? dt : 0;
  worldTime += liveDt;
  syncScene(worldTime * 1000);
  if (liveDt) updateSky();
  updateWalkers();
  updateTraffic(liveDt);
  updateParticles(liveDt);
  updatePopping(worldTime * 1000);
  updateCameraKeys(dt);
  if (overlayDirty) paintOverlay();

  const t = reducedMotion.matches ? 0 : worldTime;
  for (const item of bobbing) {
    item.mesh.position.y = 2.4 + Math.sin(t * 2.4 + item.phase) * 0.16;
    item.mesh.rotation.y = t * 1.2 + item.phase;
  }

  controls.update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

newCity();
resetTiles();
if (!loadCity()) refreshCity();
selectTool("road", true);
setSpeed(1);
resize();

loadModels()
  .then(() => {
    if (loadingEl) loadingEl.remove();
    showTitle();
    requestAnimationFrame(loop);
  })
  .catch((error) => {
    console.error("Blockopolis: failed to load the city kit", error);
    if (loadingEl) loadingEl.querySelector("p").textContent = "Couldn't load the city models.";
  });
