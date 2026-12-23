import {
  computeClimate,
  computeEnergyBudget,
  evaluateTippingPoints,
  computeLocalProbe,
  PRESETS,
  clamp,
} from "./climate-model.mjs";

export { clamp };

export const COLS = 120;
export const ROWS = 60;
export const N = COLS * ROWS;

export const BIOMES = Object.freeze({
  DEEP_OCEAN: 0,
  SHALLOW_SEA: 1,
  CORAL_REEF: 2,
  SEA_ICE: 3,
  POLAR_ICE: 4,
  TUNDRA: 5,
  TAIGA: 6,
  TEMPERATE_FOREST: 7,
  RAINFOREST: 8,
  GRASSLAND: 9,
  SAVANNA: 10,
  DESERT: 11,
  MOUNTAIN: 12,
  SCORCHED: 13,
  FLOODED: 14,
});

export const BIOME_META = Object.freeze([
  { id: 0, name: "Deep Ocean", color: "#0b248c", isWater: true },
  { id: 1, name: "Coastal Shelf", color: "#215dc9", isWater: true },
  { id: 2, name: "Coral Reef", color: "#15aabf", isWater: true },
  { id: 3, name: "Polar Sea Ice", color: "#cfe8ff", isWater: true },
  { id: 4, name: "Glacial Ice Sheet", color: "#eef6ff", isWater: false },
  { id: 5, name: "Arctic Tundra", color: "#8fa893", isWater: false },
  { id: 6, name: "Boreal Taiga", color: "#2d6a4f", isWater: false },
  { id: 7, name: "Temperate Forest", color: "#3b873e", isWater: false },
  { id: 8, name: "Tropical Rainforest", color: "#1f6f34", isWater: false },
  { id: 9, name: "Grassland", color: "#79a846", isWater: false },
  { id: 10, name: "Savanna", color: "#b69c48", isWater: false },
  { id: 11, name: "Arid Desert", color: "#cca05e", isWater: false },
  { id: 12, name: "Alpine Peaks", color: "#cfd7e0", isWater: false },
  { id: 13, name: "Scorched Barrens", color: "#7b462f", isWater: false },
  { id: 14, name: "Flooded Coast", color: "#38bdf8", isWater: true },
]);

export const ERAS = Object.freeze([
  { id: 0, name: "Agrarian Dawn", minTech: 0, emissionFactor: 0.28, extractFactor: 0.30, desc: "Low-intensity farming and wood fuel." },
  { id: 1, name: "Coal & Steam", minTech: 15, emissionFactor: 0.90, extractFactor: 0.80, desc: "Railways, coal furnaces, and early factories." },
  { id: 2, name: "Oil & Auto", minTech: 32, emissionFactor: 1.45, extractFactor: 1.25, desc: "Rapid urbanization, petrochemicals, and highways." },
  { id: 3, name: "Hyper-Industrial", minTech: 52, emissionFactor: 1.95, extractFactor: 1.65, desc: "Global megacities straining carbon and mineral sinks." },
  { id: 4, name: "High-Energy Age", minTech: 72, emissionFactor: 2.15, extractFactor: 1.85, desc: "Compute, heavy industry, and planetary-scale energy demand." },
  { id: 5, name: "Planetary Apex", minTech: 90, emissionFactor: 2.25, extractFactor: 1.95, desc: "Peak technological power — eco-harmony or total overshoot." },
]);

export const DOMAINS = Object.freeze([
  { id: "geosphere", label: "Geosphere", short: "Geo", accent: "#c78646" },
  { id: "hydrosphere", label: "Hydrosphere", short: "Hydro", accent: "#3898ff" },
  { id: "atmosphere", label: "Atmosphere", short: "Atmos", accent: "#7dd3fc" },
  { id: "bio", label: "Bio", short: "Bio", accent: "#4ade80" },
  { id: "civ", label: "Civ", short: "Civ", accent: "#fbbf24" },
]);

export const TOOLS = Object.freeze({
  inspect: {
    id: "inspect",
    domain: "geosphere",
    name: "Inspect",
    icon: "🔍",
    cost: 0,
    radius: 0,
    desc: "Free planetary probe: inspect local climate, albedo, resources, and population.",
  },
  uplift: {
    id: "uplift",
    domain: "geosphere",
    name: "Tectonic Dike",
    icon: "⛰",
    cost: 15,
    radius: 2,
    desc: "Raise coastal elevation to reclaim flooded lowlands and fortify shores.",
  },
  soil: {
    id: "soil",
    domain: "geosphere",
    name: "Restore Soil",
    icon: "🪨",
    cost: 18,
    radius: 3,
    desc: "Replenish depleted soils and mineral reserves across exhausted land.",
  },
  volcano: {
    id: "volcano",
    domain: "geosphere",
    name: "Volcanic Pulse",
    icon: "🌋",
    cost: 25,
    radius: 2,
    desc: "Inject stratospheric sulfates (+30% aerosols) for ~8 years of solar cooling.",
  },
  ice: {
    id: "ice",
    domain: "hydrosphere",
    name: "Ice Comet",
    icon: "☄️",
    cost: 20,
    radius: 3,
    desc: "Cool high-latitude waters, rebuild polar ice albedo, and boost ice cover.",
  },
  rain: {
    id: "rain",
    domain: "hydrosphere",
    name: "Cloud Seed",
    icon: "🌧️",
    cost: 12,
    radius: 3,
    desc: "Trigger regional rain to extinguish wildfires, cool drought zones, and hydrate soils.",
  },
  reef: {
    id: "reef",
    domain: "hydrosphere",
    name: "Coral & Alkali",
    icon: "🪸",
    cost: 22,
    radius: 3,
    desc: "Buffer ocean pH, revive tropical coral reefs, and restore ocean carbon uptake.",
  },
  scrubber: {
    id: "scrubber",
    domain: "atmosphere",
    name: "CO₂ Scrubber",
    icon: "🌬️",
    cost: 25,
    radius: 3,
    desc: "Draw down atmospheric CO₂ (−22 ppm) and clear industrial smog locally.",
  },
  methane: {
    id: "methane",
    domain: "atmosphere",
    name: "Seal Methane",
    icon: "❄️",
    cost: 20,
    radius: 3,
    desc: "Freeze boreal permafrost seeps and slash atmospheric CH₄ (−240 ppb).",
  },
  cleansky: {
    id: "cleansky",
    domain: "atmosphere",
    name: "Clean Sky",
    icon: "🌤️",
    cost: 18,
    radius: 4,
    desc: "Enforce clean-air scrubbing across a wide region, cutting local smog & acid haze.",
  },
  forest: {
    id: "forest",
    domain: "bio",
    name: "Plant Forest",
    icon: "🌲",
    cost: 10,
    radius: 2,
    desc: "Rewild degraded land with native forest, absorbing carbon and boosting wildlife.",
  },
  sanctuary: {
    id: "sanctuary",
    domain: "bio",
    name: "Sanctuary",
    icon: "🦋",
    cost: 16,
    radius: 2,
    desc: "Declare a protected biosphere reserve: blocks logging/mining and boosts +Ω recharge.",
  },
  remediate: {
    id: "remediate",
    domain: "bio",
    name: "Bio-Remediate",
    icon: "🍄",
    cost: 15,
    radius: 3,
    desc: "Deploy microbes and wetlands to detoxify polluted land and coastal dead zones.",
  },
  cleantech: {
    id: "cleantech",
    domain: "civ",
    name: "Clean Tech",
    icon: "⚡",
    cost: 28,
    radius: 4,
    desc: "Accelerate solar, wind, and grid storage in regional cities and advance clean tech.",
  },
  ecopolicy: {
    id: "ecopolicy",
    domain: "civ",
    name: "Eco Accord",
    icon: "📜",
    cost: 22,
    radius: 4,
    desc: "Enact resource conservation & sustainable forestry, curbing over-exploitation.",
  },
  arcology: {
    id: "arcology",
    domain: "civ",
    name: "Eco-Arcology",
    icon: "🏙️",
    cost: 28,
    radius: 2,
    desc: "Transform dense metros into circular green arcologies with minimal footprint.",
  },
});

export const SCENARIOS = Object.freeze({
  classic: {
    id: "classic",
    name: "1850 · Industrial Dawn",
    subtitle: "Guide Earth from coal and steam to a regenerative future by 2150.",
    startYear: 1850,
    targetYear: 2150,
    omega: 120,
    maxOmega: 250,
    unlimitedOmega: false,
    techLevel: 8,
    popScale: 1.0,
    climateState: {
      co2: PRESETS.preindustrial.co2,
      solar: PRESETS.preindustrial.solar,
      ice: 96,
      deforest: 6,
      ch4: PRESETS.preindustrial.ch4,
      ocean: 72,
      aerosols: 0,
    },
  },
  crisis: {
    id: "crisis",
    name: "2026 · Tipping Point",
    subtitle: "8.1 billion people, 429 ppm CO₂, and active tipping thresholds. Stabilize Earth before collapse.",
    startYear: 2026,
    targetYear: 2150,
    omega: 110,
    maxOmega: 250,
    unlimitedOmega: false,
    techLevel: 58,
    popScale: 6.4,
    climateState: {
      co2: PRESETS.today.co2,
      solar: PRESETS.today.solar,
      ice: PRESETS.today.ice,
      deforest: PRESETS.today.deforest,
      ch4: PRESETS.today.ch4,
      ocean: PRESETS.today.ocean,
      aerosols: PRESETS.today.aerosols,
    },
  },
  sandbox: {
    id: "sandbox",
    name: "1900 · Endless Sandbox",
    subtitle: "Unlimited Omega energy and live climate parameter controls. Experiment freely.",
    startYear: 1900,
    targetYear: 9999,
    omega: 999,
    maxOmega: 999,
    unlimitedOmega: true,
    techLevel: 20,
    popScale: 1.45,
    climateState: {
      co2: 296,
      solar: 100,
      ice: 88,
      deforest: 12,
      ch4: 890,
      ocean: 72,
      aerosols: 0,
    },
  },
});

// Deterministic hash & fBm noise for reproducible geography & initial biosphere
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function vnoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y) {
  return (
    vnoise(x, y) * 0.56 +
    vnoise(x * 2.03 + 17.3, y * 2.03 + 9.1) * 0.28 +
    vnoise(x * 4.11 + 41.7, y * 4.11 + 27.4) * 0.16
  );
}

export function tileLonLat(tx, ty) {
  const lon = ((tx + 0.5) / COLS) * 360 - 180;
  const lat = 90 - ((ty + 0.5) / ROWS) * 180;
  return { lon, lat };
}

export function lonLatToTile(lon, lat) {
  const tx = ((Math.floor(((lon + 180) / 360) * COLS) % COLS) + COLS) % COLS;
  const ty = clamp(Math.floor(((90 - lat) / 180) * ROWS), 0, ROWS - 1);
  return { tx, ty };
}

export function wrapX(tx) {
  return ((tx % COLS) + COLS) % COLS;
}

export function idx(tx, ty) {
  return clamp(ty, 0, ROWS - 1) * COLS + wrapX(tx);
}

export function buildLandMaskFromPixels(rgba, width = COLS, height = ROWS) {
  const mask = new Uint8Array(N);
  for (let ty = 0; ty < ROWS; ty++) {
    const py = clamp(Math.floor(((ty + 0.5) / ROWS) * height), 0, height - 1);
    for (let tx = 0; tx < COLS; tx++) {
      const px = clamp(Math.floor(((tx + 0.5) / COLS) * width), 0, width - 1);
      const off = (py * width + px) * 4;
      mask[ty * COLS + tx] = rgba[off] > 128 ? 1 : 0;
    }
  }
  return mask;
}

// Fallback continent approximation ONLY for headless Node unit tests when EarthEngine isn't mounted
function buildFallbackLandMask() {
  const mask = new Uint8Array(N);
  const blobs = [
    { lon: -102, lat: 46, rx: 32, ry: 22 }, // North America
    { lon: -60, lat: -15, rx: 18, ry: 24 }, // South America
    { lon: 18, lat: 52, rx: 22, ry: 14 },   // Europe
    { lon: 20, lat: 4, rx: 22, ry: 28 },    // Africa
    { lon: 88, lat: 46, rx: 48, ry: 25 },   // Asia
    { lon: 134, lat: -25, rx: 16, ry: 12 }, // Australia
    { lon: -42, lat: 73, rx: 14, ry: 9 },   // Greenland
  ];
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const { lon, lat } = tileLonLat(tx, ty);
      if (lat <= -68) {
        mask[ty * COLS + tx] = 1;
        continue;
      }
      for (const b of blobs) {
        const dx = (lon - b.lon) / b.rx;
        const dy = (lat - b.lat) / b.ry;
        const n = (fbm(tx * 0.14, ty * 0.14) - 0.5) * 0.45;
        if (dx * dx + dy * dy + n < 1.0) {
          mask[ty * COLS + tx] = 1;
          break;
        }
      }
    }
  }
  return mask;
}

// Major real-world mountain belts & plateaus for realistic SimEarth elevation rendering
const OROGENY_RIDGES = [
  { lon: -112, lat: 46, rx: 11, ry: 18, h: 0.48 }, // Rockies
  { lon: -69, lat: -18, rx: 6, ry: 26, h: 0.58 },  // Andes
  { lon: 10, lat: 46, rx: 9, ry: 5, h: 0.42 },     // Alps
  { lon: 86, lat: 33, rx: 22, ry: 9, h: 0.72 },    // Himalayas / Tibet
  { lon: 38, lat: 8, rx: 7, ry: 12, h: 0.36 },     // East African / Ethiopian Highlands
  { lon: 48, lat: 33, rx: 10, ry: 7, h: 0.34 },    // Zagros / Iranian Plateau
  { lon: 92, lat: 60, rx: 24, ry: 10, h: 0.28 },   // Siberian Uplands
  { lon: -42, lat: 73, rx: 13, ry: 8, h: 0.44 },   // Greenland Dome
  { lon: 45, lat: -80, rx: 90, ry: 10, h: 0.55 },  // East Antarctica Dome
];

const POP_CRADLES = [
  { lon: 6, lat: 50, rx: 14, ry: 8, w: 1.05 },    // Western Europe
  { lon: 35, lat: 54, rx: 16, ry: 9, w: 0.65 },   // Eastern Europe
  { lon: 114, lat: 32, rx: 14, ry: 11, w: 1.30 }, // East Asia
  { lon: 78, lat: 22, rx: 11, ry: 10, w: 1.25 },  // South Asia
  { lon: 106, lat: 12, rx: 11, ry: 10, w: 0.75 }, // SE Asia
  { lon: -82, lat: 40, rx: 16, ry: 9, w: 0.80 },  // Eastern N. America
  { lon: -99, lat: 19, rx: 9, ry: 7, w: 0.55 },   // Mesoamerica
  { lon: -46, lat: -18, rx: 10, ry: 11, w: 0.55 },// South America Coast
  { lon: 8, lat: 7, rx: 16, ry: 12, w: 0.70 },    // West/Central Africa
  { lon: 36, lat: 2, rx: 9, ry: 11, w: 0.65 },    // East Africa
  { lon: 34, lat: 31, rx: 11, ry: 8, w: 0.55 },   // Nile / Levant
  { lon: 148, lat: -33, rx: 8, ry: 6, w: 0.30 },  // SE Australia
];

function gaussian(dx, dy) {
  return Math.exp(-(dx * dx + dy * dy));
}

export function getEraForTech(techLevel) {
  let era = ERAS[0];
  for (const candidate of ERAS) {
    if (techLevel >= candidate.minTech) era = candidate;
  }
  return era;
}

function classifyBiome(world, i, lat, isLandTile) {
  const elev = world.elev[i];
  const temp = world.temp[i];
  const rain = world.rain[i];
  const veg = world.veg[i];
  const life = world.life[i];
  const flooded = world.flooded[i];

  if (flooded) return BIOMES.FLOODED;

  if (!isLandTile) {
    if (temp <= -1.8) return BIOMES.SEA_ICE;
    if (elev > -0.20) {
      if (temp >= 20 && Math.abs(lat) <= 32 && life > 0.42) return BIOMES.CORAL_REEF;
      return BIOMES.SHALLOW_SEA;
    }
    return BIOMES.DEEP_OCEAN;
  }

  if (elev > 0.72) return BIOMES.MOUNTAIN;
  if (temp <= -6.0 || (Math.abs(lat) >= 66 && temp <= -1.0 && elev > 0.28)) return BIOMES.POLAR_ICE;
  if (temp >= 34 && veg < 0.14 && world.pollution[i] > 0.35) return BIOMES.SCORCHED;
  if (temp <= 2.5) return BIOMES.TUNDRA;
  if (temp <= 9.5 && rain >= 0.32) return veg >= 0.28 ? BIOMES.TAIGA : BIOMES.TUNDRA;

  if (rain < 0.24 && veg < 0.20) return BIOMES.DESERT;
  if (temp >= 20) {
    if (veg >= 0.56 && rain >= 0.52) return BIOMES.RAINFOREST;
    if (veg >= 0.24 || rain >= 0.30) return BIOMES.SAVANNA;
    return BIOMES.DESERT;
  }
  if (veg >= 0.46 && rain >= 0.42) return BIOMES.TEMPERATE_FOREST;
  return BIOMES.GRASSLAND;
}

// The terrain contribution is constant across every scenario and forecast.
const terrainMoisture = Float64Array.from({length:N}, (_,i) =>
  (fbm((i%COLS)*0.18, Math.floor(i/COLS)*0.18)-0.5)*0.14);

export function updateTileClimatesAndBiomes(world, dtYears, initialPass = false) {
  const { climate, climateState } = world;
  const tAnom = climate.tempAnomaly;
  const defoFrac = climateState.deforest / 100;
  const iceLatDeg = clamp(82 - (climateState.ice / 100) * 14 + tAnom * 3.2, 12, 89);

  let totalPop = 0;
  let totalCleanWeighted = 0;
  let totalLife = 0;
  let totalRes = 0;
  let totalPol = 0;
  let landCount = 0;
  let floodedCount = 0;
  let burningCount = 0;
  let currentVegSum = 0;
  let reefHealthSum = 0;
  let reefTileCount = 0;
  let sanctuaryCount = 0;

  for (let ty = 0; ty < ROWS; ty++) {
    const { lat } = tileLonLat(0, ty);
    const absLat = Math.abs(lat);
    const latNorm = clamp(lat / 90, -1, 1);
    const northPolar = Math.max(0, Math.min(1, (latNorm - 0.35) / 0.57));
    const northAmp = northPolar * northPolar * (3 - 2 * northPolar) * 1.05;
    const southPolar = Math.max(0, Math.min(1, (-latNorm - 0.45) / 0.47));
    const southAmp = southPolar * southPolar * (3 - 2 * southPolar) * 0.55;
    const polarAmp = 0.82 + northAmp + southAmp;

    // Baseline solar latitude curve (+27°C equator to -22°C poles)
    const baseSolarT = 27.5 * Math.cos(lat * Math.PI / 180) - 18.0 * Math.pow(absLat / 90, 2.2);
    // Hadley rainfall: wet equator (ITCZ), dry subtropics (~25°), wet mid-latitudes (~50°), dry poles
    const itcz = Math.exp(-Math.pow(lat / 13, 2)) * 0.72;
    const subDry = Math.exp(-Math.pow((absLat - 25) / 9, 2)) * 0.52;
    const stormBelt = Math.exp(-Math.pow((absLat - 50) / 13, 2)) * 0.52;
    const baseBeltRain = clamp(0.38 + itcz + stormBelt - subDry, 0.06, 0.96);

    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      const isLandTile = world.isLand[i] === 1;
      const elev = world.elev[i];
      const landAmp = isLandTile ? 1.24 : 0.88;
      const localAnom = tAnom * polarAmp * landAmp;

      // Elevation cooling lapse rate on mountains/plateaus
      const lapseC = isLandTile ? Math.max(0, elev - 0.15) * 16.5 : 0;
      const localT = baseSolarT + localAnom - lapseC + (isLandTile ? 0.5 : -0.5);
      world.temp[i] = localT;

      // Regional moisture boosted by maritime proximity & forest transpiration, reduced by warming drought
      const coastMoisture = world.coastDist[i] < 2.5 ? 0.12 : -0.05 * Math.min(1, world.coastDist[i] / 8);
      const forestFeedback = isLandTile ? world.veg[i] * 0.18 : 0;
      const heatDrying = isLandTile ? Math.max(0, tAnom - 1.0) * 0.038 * (subDry > 0.2 ? 1.4 : 0.9) : 0;
      const localRain = clamp(baseBeltRain + coastMoisture + forestFeedback - heatDrying + terrainMoisture[i], 0.03, 1.0);
      world.rain[i] = localRain;

      // Sea-level rise flooding check for low coastal land tiles
      let flooded = 0;
      if (isLandTile && climate.seaLevel > 0.35 && world.coastDist[i] <= 1.6) {
        const floodThreshold = 0.05 + elev * 0.55;
        if (climate.seaLevel * 0.085 > floodThreshold) {
          flooded = 1;
          floodedCount += 1;
        }
      }
      world.flooded[i] = flooded;

      if (!initialPass) {
        // Wildfire dynamics on hot, dry vegetated land
        if (isLandTile && !flooded) {
          if (world.fire[i] > 0) {
            world.fire[i] = Math.max(0, world.fire[i] - dtYears * (0.65 + localRain * 0.9));
            world.veg[i] = clamp(world.veg[i] - dtYears * 0.42, 0, 1);
            world.pollution[i] = clamp(world.pollution[i] + dtYears * 0.06, 0, 1);
            if (world.fire[i] > 0.05) burningCount += 1;
          } else if (world.veg[i] > 0.35 && localT > 22 && localRain < 0.34 && !world.sanctuary[i]) {
            const sparkChance = (localT - 20) * (0.36 - localRain) * 0.012 * dtYears;
            if (hash2(tx + world.tick * 0.37, ty + world.year * 1.13) < sparkChance) {
              world.fire[i] = 1.0;
              burningCount += 1;
            }
          }

          // Natural vegetation regrowth / heat stress
          const idealVeg = clamp((localRain - 0.14) * 1.35 * (1 - Math.max(0, localT - 31) * 0.06) * (1 - Math.max(0, 1.5 - localT) * 0.07), 0, 1);
          const polStress = world.pollution[i] * 0.45;
          const targetVeg = clamp(idealVeg * (1 - polStress) * (1 - world.pop[i] * 0.28), 0, 1);
          const rate = world.veg[i] < targetVeg ? 0.035 : 0.045;
          world.veg[i] = clamp(world.veg[i] + (targetVeg - world.veg[i]) * rate * dtYears, 0, 1);
        }

        // Wildlife & marine life health
        const thermalStress = isLandTile
          ? Math.max(0, Math.abs(localT - 16) - 18) * 0.025
          : Math.max(0, tAnom - 1.2) * 0.08 + Math.max(0, 8.08 - climate.oceanPH) * 1.15;
        const habitatTarget = isLandTile
          ? clamp((0.28 + world.veg[i] * 0.72) * (1 - world.pollution[i] * 0.78) * (1 - world.pop[i] * 0.42) * (1 - thermalStress) + (world.sanctuary[i] ? 0.18 : 0), 0.02, 1)
          : clamp((elev > -0.20 ? 0.88 : 0.62) * (1 - world.pollution[i] * 0.85) * (1 - thermalStress), 0.04, 1);
        world.life[i] = clamp(world.life[i] + (habitatTarget - world.life[i]) * 0.14 * dtYears, 0.02, 1);
      }

      // Ice cover check with North Atlantic warmth & organic wave edge
      const { lon } = tileLonLat(tx, ty);
      const nAtlWarm = lat > 45 ? Math.exp(-Math.pow((lon + 10) / 28, 2)) * 5.0 : 0;
      const waveMod = Math.sin(lon * 5 * Math.PI / 180) * 2.2 + Math.cos(lon * 11 * Math.PI / 180) * 1.4;
      const isIce = Math.abs(lat) >= iceLatDeg - (isLandTile ? 3.5 : 0) + nAtlWarm + waveMod;
      let biome = classifyBiome(world, i, lat, isLandTile);
      if (isIce && !flooded) {
        biome = isLandTile ? BIOMES.POLAR_ICE : BIOMES.SEA_ICE;
      }
      world.biome[i] = biome;

      if (isLandTile) {
        landCount += 1;
        totalPop += world.pop[i];
        totalCleanWeighted += world.pop[i] * world.cleanTech[i];
        totalRes += world.resources[i];
        currentVegSum += world.veg[i];
        if (world.sanctuary[i]) sanctuaryCount += 1;
      } else if (biome === BIOMES.CORAL_REEF || (elev > -0.20 && localT >= 20 && Math.abs(lat) <= 32)) {
        reefTileCount += 1;
        reefHealthSum += world.life[i];
      }

      totalLife += world.life[i];
      totalPol += world.pollution[i];
    }
  }

  world.stats.totalPopUnits = totalPop;
  // Convert pop units to billions (calibrated so classic ~1.2B, crisis ~8.1B)
  world.stats.populationB = totalPop * 0.046;
  world.stats.cleanShare = totalPop > 0.001 ? clamp((totalCleanWeighted / totalPop) * 100, 0, 100) : 0;
  world.stats.biodiversity = clamp((totalLife / N) * 135, 0, 100);
  world.stats.resourcesPct = clamp((totalRes / Math.max(1, landCount)) * 100, 0, 100);
  world.stats.pollutionPct = clamp((totalPol / N) * 540, 0, 100);
  world.stats.reefHealth = reefTileCount > 0 ? clamp((reefHealthSum / reefTileCount) * 100, 0, 100) : 50;
  world.stats.floodedTiles = floodedCount;
  world.stats.burningTiles = burningCount;
  world.stats.sanctuaryTiles = sanctuaryCount;

  // Deforestation metric relative to baseline pre-industrial potential
  if (world.baseVegSum > 1) {
    const lostFrac = clamp(1 - currentVegSum / world.baseVegSum, 0, 1);
    if (!world.sandboxOverrides.deforest) {
      world.climateState.deforest = clamp(Math.round((lostFrac * 105 + defoFrac * 10) * 10) / 10, 0, 100);
    }
  }

  // Composite Gaia Health (0–100)
  const tempPenalty = Math.max(0, Math.abs(climate.tempAnomaly) - 0.8) * 11.5;
  const polPenalty = world.stats.pollutionPct * 0.42;
  const resScore = world.stats.resourcesPct * 0.25;
  const bioScore = world.stats.biodiversity * 0.45;
  const phPenalty = Math.max(0, 8.05 - climate.oceanPH) * 48;
  const rawHealth = 35 + bioScore + resScore - tempPenalty - polPenalty - phPenalty;
  world.stats.gaiaHealth = clamp(Math.round(rawHealth), 0, 100);
}

export function createWorld({ scenario = "classic", landMask = null } = {}) {
  const cfg = SCENARIOS[scenario] || SCENARIOS.classic;
  const mask = landMask && landMask.length === N ? landMask : buildFallbackLandMask();

  const world = {
    scenario: cfg.id,
    scenarioName: cfg.name,
    year: cfg.startYear,
    targetYear: cfg.targetYear,
    tick: 0,
    omega: cfg.omega,
    maxOmega: cfg.maxOmega,
    unlimitedOmega: cfg.unlimitedOmega,
    omegaRate: 12,
    techLevel: cfg.techLevel,
    eraIndex: getEraForTech(cfg.techLevel).id,
    outcome: null, // null | 'victory' | 'doom'
    outcomeReason: "",
    doomStreakYears: 0,
    globalCleanFloor: cfg.id === "crisis" ? 0.25 : 0,
    globalPolicyFloor: 0,
    sandboxOverrides: {},

    isLand: mask,
    elev: new Float32Array(N),
    coastDist: new Float32Array(N),
    temp: new Float32Array(N),
    rain: new Float32Array(N),
    veg: new Float32Array(N),
    baseVeg: new Float32Array(N),
    pop: new Float32Array(N),
    cleanTech: new Float32Array(N),
    policy: new Float32Array(N),
    resources: new Float32Array(N),
    pollution: new Float32Array(N),
    life: new Float32Array(N),
    sanctuary: new Uint8Array(N),
    flooded: new Uint8Array(N),
    fire: new Float32Array(N),
    biome: new Uint8Array(N),
    windU: new Float32Array(N),
    windV: new Float32Array(N),
    curU: new Float32Array(N),
    curV: new Float32Array(N),

    climateState: { ...cfg.climateState },
    climate: null,
    energyBudget: null,
    tippingPoints: [],
    prevTippingStatus: {},

    stats: {
      populationB: 1.2,
      totalPopUnits: 0,
      biodiversity: 82,
      resourcesPct: 95,
      pollutionPct: 4,
      cleanShare: 15,
      reefHealth: 85,
      gaiaHealth: 88,
      floodedTiles: 0,
      burningTiles: 0,
      sanctuaryTiles: 0,
    },
    baseVegSum: 0,
    history: [],
    alerts: [],
    fx: [],
    lastAlertYear: -999,
    lastTippingAlertYear: {},
  };

  // 1. Compute rough distance from coast so continents have realistic interior plateaus & shallow shelves
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      const selfLand = mask[i];
      let minD = 99;
      for (let dy = -6; dy <= 6; dy++) {
        const ny = ty + dy;
        if (ny < 0 || ny >= ROWS) continue;
        for (let dx = -6; dx <= 6; dx++) {
          const nx = wrapX(tx + dx);
          if (mask[ny * COLS + nx] !== selfLand) {
            const d = Math.hypot(dx, dy);
            if (d < minD) minD = d;
          }
        }
      }
      world.coastDist[i] = minD;
    }
  }

  // 2. Populate elevation, winds, ocean currents, vegetation, resources & initial population
  const isCrisis = cfg.id === "crisis";
  const baseClean = isCrisis ? 0.30 : cfg.id === "sandbox" ? 0.14 : 0.08;
  const baseResLevel = isCrisis ? 0.64 : cfg.id === "sandbox" ? 0.90 : 0.97;
  const defoRatio = cfg.climateState.deforest / 100;

  let baseVegSum = 0;

  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      const { lon, lat } = tileLonLat(tx, ty);
      const absLat = Math.abs(lat);
      const isLandTile = mask[i] === 1;
      const nVal = fbm(tx * 0.12, ty * 0.12);

      // Elevation
      if (isLandTile) {
        let ridge = 0;
        for (const r of OROGENY_RIDGES) {
          let dLon = lon - r.lon;
          if (dLon > 180) dLon -= 360;
          if (dLon < -180) dLon += 360;
          ridge = Math.max(ridge, gaussian(dLon / r.rx, (lat - r.lat) / r.ry) * r.h);
        }
        const interior = clamp(world.coastDist[i] / 5.5, 0, 1) * 0.24;
        world.elev[i] = clamp(0.08 + interior + ridge + (nVal - 0.45) * 0.22, 0.03, 0.98);
      } else {
        const shelf = world.coastDist[i] <= 1.6 ? -0.09 : world.coastDist[i] <= 3.0 ? -0.25 : -0.68;
        world.elev[i] = clamp(shelf - (nVal - 0.5) * 0.16, -0.95, -0.02);
      }

      // Planetary wind belts (Trade winds, Westerlies, Polar Easterlies)
      const zonalWind = absLat < 30 ? -0.85 : absLat < 60 ? 0.95 : -0.55;
      const meridWind = Math.sin(lon * Math.PI / 45) * 0.25 + (absLat < 30 ? -Math.sign(lat) * 0.25 : Math.sign(lat) * 0.18);
      world.windU[i] = zonalWind + (nVal - 0.5) * 0.2;
      world.windV[i] = meridWind;

      // Ocean currents (subtropical gyres + ACC + Gulf Stream warmth)
      if (!isLandTile) {
        const gyre = Math.sin(lat * Math.PI / 32) * -0.75;
        const acc = lat < -45 ? 1.1 : 0;
        world.curU[i] = acc || gyre;
        world.curV[i] = Math.cos(lon * Math.PI / 60) * 0.28 * (lat >= 0 ? 1 : -1);
      }

      // Initial vegetation & resources
      if (isLandTile) {
        const itcz = Math.exp(-Math.pow(lat / 14, 2)) * 0.68;
        const subDry = Math.exp(-Math.pow((absLat - 25) / 9, 2)) * 0.52;
        const stormBelt = Math.exp(-Math.pow((absLat - 50) / 13, 2)) * 0.50;
        const rawPot = clamp(0.40 + itcz + stormBelt - subDry + (nVal - 0.5) * 0.22 - Math.max(0, world.elev[i] - 0.55) * 0.85, 0, 1);
        const latIceMask = absLat > 70 ? 0 : 1;
        const potentialVeg = rawPot * latIceMask;
        world.baseVeg[i] = potentialVeg;
        baseVegSum += potentialVeg;
        world.veg[i] = clamp(potentialVeg * (1 - defoRatio * 0.9), 0, 1);

        world.resources[i] = clamp(baseResLevel * (0.72 + nVal * 0.35), 0.15, 1.0);
        world.life[i] = clamp(0.32 + world.veg[i] * 0.62, 0.08, 0.98);
      } else {
        world.resources[i] = 0.85;
        world.life[i] = clamp((world.elev[i] > -0.22 ? 0.85 : 0.60) * (isCrisis ? 0.86 : 0.96), 0.2, 0.98);
      }

      // Seed historical human population centers
      if (isLandTile && world.elev[i] < 0.72 && absLat < 64) {
        let cradle = 0;
        for (const c of POP_CRADLES) {
          let dLon = lon - c.lon;
          if (dLon > 180) dLon -= 360;
          if (dLon < -180) dLon += 360;
          cradle = Math.max(cradle, gaussian(dLon / c.rx, (lat - c.lat) / c.ry) * c.w);
        }
        if (cradle > 0.08) {
          const pVal = clamp(cradle * 0.14 * cfg.popScale * (0.65 + nVal * 0.7), 0, 1.6);
          world.pop[i] = pVal;
          world.cleanTech[i] = baseClean;
          world.pollution[i] = isCrisis ? clamp(pVal * 0.28, 0, 0.75) : clamp(pVal * 0.04, 0, 0.2);
          world.veg[i] = clamp(world.veg[i] * (1 - pVal * 0.22), 0, 1);
        }
      }
    }
  }

  world.baseVegSum = Math.max(1, baseVegSum);

  // Initial climate compute
  world.climate = computeClimate(world.climateState);
  world.energyBudget = computeEnergyBudget(world.climateState, world.climate);
  world.tippingPoints = evaluateTippingPoints(world.climateState, world.climate);
  for (const tp of world.tippingPoints) {
    world.prevTippingStatus[tp.id] = tp.status;
  }

  updateTileClimatesAndBiomes(world, 0, true);
  pushHistoryPoint(world);
  pushAlert(
    world,
    cfg.id === "crisis"
      ? "ALERT: CO₂ at 429 ppm — polar ice & coral reefs are under stress."
      : "ALERT: Civilization enters the Industrial Era. Guide growth without ecological collapse.",
    0,
    Math.floor(ROWS / 2),
    "info"
  );

  return world;
}

export function pushAlert(world, text, tx = 60, ty = 30, severity = "warn") {
  const last = world.alerts[0];
  if (last && last.text === text && Math.abs(world.year - last.year) < 4) return;
  world.alerts.unshift({
    text,
    year: Math.round(world.year),
    tx: wrapX(tx),
    ty: clamp(ty, 0, ROWS - 1),
    severity,
  });
  if (world.alerts.length > 16) world.alerts.length = 16;
}

function pushHistoryPoint(world) {
  world.history.push({
    year: Math.round(world.year * 10) / 10,
    tempAnomaly: Math.round(world.climate.tempAnomaly * 100) / 100,
    co2: Math.round(world.climateState.co2),
    populationB: Math.round(world.stats.populationB * 100) / 100,
    biodiversity: Math.round(world.stats.biodiversity),
    resourcesPct: Math.round(world.stats.resourcesPct),
    pollutionPct: Math.round(world.stats.pollutionPct),
    gaiaHealth: world.stats.gaiaHealth,
  });
  if (world.history.length > 320) world.history.shift();
}

export function stepWorld(world, dtYears = 0.25) {
  if (world.outcome) return world;

  const prevYearInt = Math.floor(world.year);
  world.year += dtYears;
  world.tick += 1;
  const newYearInt = Math.floor(world.year);

  // Decay visual FX
  for (let k = world.fx.length - 1; k >= 0; k--) {
    world.fx[k].age += dtYears;
    if (world.fx[k].age >= world.fx[k].life) world.fx.splice(k, 1);
  }

  // 1. Era & global tech progression
  const prevEra = world.eraIndex;
  const popDrive = clamp(world.stats.populationB / 4.2, 0.25, 1.85);
  const resDrag = world.stats.resourcesPct < 18 ? 0.35 : 1.0;
  const cleanMomentum = world.stats.cleanShare * 0.004;
  const naturalTechGain = (0.17 * popDrive * resDrag + cleanMomentum) * dtYears;
  world.techLevel = clamp(world.techLevel + naturalTechGain, 0, 100);
  const era = getEraForTech(world.techLevel);
  world.eraIndex = era.id;
  if (era.id > prevEra) {
    pushAlert(world, `ALERT: Civilization entered the ${era.name} era (${era.desc})`, 60, 22, "info");
  }

  // 2. Population growth, resource exploitation, deforestation & pollution
  let globalFossilEmissions = 0;
  let globalMethaneEmissions = 0;
  let globalCarbonSink = 0;
  let globalCleanDrift = 0;
  let activePopTiles = 0;

  const nextPop = new Float32Array(world.pop);
  const nextPol = new Float32Array(world.pollution);

  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      const isLandTile = world.isLand[i] === 1;
      const p = world.pop[i];

      if (isLandTile && p > 0.005) {
        activePopTiles += 1;
        const clean = world.cleanTech[i];
        const polRule = world.policy[i];
        const res = world.resources[i];
        const floodedPenalty = world.flooded[i] ? 0.85 : 0;

        // Carrying capacity depends on water, benign climate, resources, and tech
        const tempComfort = clamp(1 - Math.max(0, Math.abs(world.temp[i] - 15) - 13) * 0.055, 0.05, 1.0);
        const rainComfort = clamp(0.25 + world.rain[i] * 0.85, 0.2, 1.0);
        const resSupport = clamp(0.18 + res * 0.82 + clean * 0.35, 0.12, 1.25);
        const polHarm = world.pollution[i] * 0.62;
        const cap = clamp(
          (0.45 + (world.techLevel / 100) * 1.15) * tempComfort * rainComfort * resSupport * (1 - polHarm) * (1 - floodedPenalty),
          0.02,
          1.75
        );

        const growthRate = p < cap ? 0.019 * (1 - p / cap) : -0.095 * ((p - cap) / Math.max(0.2, cap));
        nextPop[i] = clamp(p + p * growthRate * dtYears, 0, 1.9);

        // Resource exploitation by population & industrial intensity
        const demand = p * era.extractFactor * (1 - clean * 0.72) * (1 - polRule * 0.56) * (world.sanctuary[i] ? 0.12 : 1.0);
        const extracted = Math.min(res, demand * 0.026 * dtYears);
        world.resources[i] = clamp(res - extracted, 0, 1);

        // Logging / land clearing around hungry settlements unless protected
        if (!world.sanctuary[i] && world.veg[i] > 0.05) {
          const logRate = (world.clearingScale ?? 1) * p * (0.020 + era.extractFactor * 0.016) * (1 - polRule * 0.65) * (1 - clean * 0.45);
          world.veg[i] = clamp(world.veg[i] - logRate * dtYears, 0, 1);
        }

        // Emissions & local smog
        const dirtyIntensity = p * era.emissionFactor * (1 - clean * 0.95) * (1 - polRule * 0.30);
        globalFossilEmissions += dirtyIntensity;
        globalMethaneEmissions += p * (0.38 + era.extractFactor * 0.28) * (1 - clean * 0.85) * (1 - polRule * 0.20);

        nextPol[i] = clamp(nextPol[i] + dirtyIntensity * 0.16 * dtYears, 0, 1);

        // Passive clean tech grows very slowly on its own; player action diffuses globally
        const targetClean = Math.max(0.12 + era.id * 0.04, world.globalCleanFloor);
        if (world.cleanTech[i] < targetClean) {
          const cleanRate = world.globalCleanFloor > world.cleanTech[i] ? 0.055 : 0.004;
          world.cleanTech[i] = clamp(world.cleanTech[i] + cleanRate * dtYears, 0, 1);
        }
        if (world.policy[i] < world.globalPolicyFloor) {
          world.policy[i] = clamp(world.policy[i] + 0.05 * dtYears, 0, 1);
        }
        globalCleanDrift += world.cleanTech[i];

        // Urban sprawl into adjacent habitable tiles
        if (p > 0.26 && hash2(tx * 1.7 + world.tick, ty * 2.3) < 0.036 * dtYears) {
          const dir = Math.floor(hash2(tx + world.tick * 0.3, ty) * 4);
          const dx = dir === 0 ? 1 : dir === 1 ? -1 : 0;
          const dy = dir === 2 ? 1 : dir === 3 ? -1 : 0;
          const ny = clamp(ty + dy, 0, ROWS - 1);
          const ni = ny * COLS + wrapX(tx + dx);
          if (world.isLand[ni] && !world.flooded[ni] && world.elev[ni] < 0.68 && !world.sanctuary[ni] && nextPop[ni] < 0.16) {
            nextPop[ni] = clamp(nextPop[ni] + 0.045, 0, 1.5);
            world.cleanTech[ni] = Math.max(world.cleanTech[ni], clean * 0.8);
            world.policy[ni] = Math.max(world.policy[ni], polRule * 0.6);
          }
        }
      }

      // Forest carbon sink & pollution advection/decay
      if (isLandTile) {
        globalCarbonSink += world.veg[i] * (0.85 + (world.sanctuary[i] ? 0.35 : 0));
      }

      // Atmospheric wind advection + natural proportional decay over forests/oceans
      const pol = world.pollution[i];
      if (pol > 0.002) {
        const decay = pol * (isLandTile ? 0.035 + world.veg[i] * 0.05 : 0.065) * dtYears;
        const drift = Math.min(pol * 0.28 * dtYears, pol);
        nextPol[i] = clamp(nextPol[i] - decay - drift, 0, 1);
        const targetX = wrapX(tx + Math.round(world.windU[i]));
        const targetY = clamp(ty + Math.round(world.windV[i]), 0, ROWS - 1);
        nextPol[targetY * COLS + targetX] = clamp(nextPol[targetY * COLS + targetX] + drift * 0.86, 0, 1);
      }
    }
  }

  world.pop.set(nextPop);
  world.pollution.set(nextPol);

  // 3. Coupled global climate updates (feeding Climate Simulator's computeClimate)
  const cs = world.climateState;
  const oceanSinkFactor = clamp(cs.ocean / 70, 0.25, 1.25);

  if (!world.sandboxOverrides.co2) {
    // Calibrated so unchecked industrialization pushes ~280 -> ~580+ ppm over 1850-2150
    const emitRate = globalFossilEmissions * (world.emissionScale ?? 0.056);
    const fireEmit = world.stats.burningTiles * 0.04;
    const sinkRate = (globalCarbonSink * 0.0016 + 1.55 * oceanSinkFactor) * clamp((cs.co2 - 250) / 180, 0.1, 1.65);
    const permafrostCo2 = world.climate.tempAnomaly > 1.8 ? (world.climate.tempAnomaly - 1.8) * 0.45 : 0;
    cs.co2 = clamp(cs.co2 + (emitRate + fireEmit + permafrostCo2 - sinkRate) * dtYears, 180, 700);
  }

  if (!world.sandboxOverrides.ch4) {
    const ch4Emit = globalMethaneEmissions * 0.28;
    const permafrostCh4 = world.climate.tempAnomaly > 1.6 ? Math.pow(world.climate.tempAnomaly - 1.6, 1.15) * 18 : 0;
    const ch4Decay = Math.max(0, cs.ch4 - 450) * 0.020;
    cs.ch4 = clamp(cs.ch4 + (ch4Emit + permafrostCh4 - ch4Decay) * dtYears, 350, 4000);
  }

  if (!world.sandboxOverrides.ice) {
    // Ice-albedo feedback slowly chases equilibrium ice cover
    const eqIce = clamp(96 - Math.max(0, world.climate.tempAnomaly) * 18.5 + Math.max(0, -world.climate.tempAnomaly) * 10, 0, 100);
    cs.ice = clamp(cs.ice + (eqIce - cs.ice) * 0.045 * dtYears, 0, 100);
  }

  if (!world.sandboxOverrides.aerosols) {
    // Volcanic sulfate pulses decay over ~8 years toward a light background industrial haze
    const hazeFloor = clamp(world.stats.pollutionPct * 0.14, 0, 8);
    cs.aerosols = clamp(cs.aerosols + (hazeFloor - cs.aerosols) * 0.18 * dtYears, 0, 100);
  }

  if (!world.sandboxOverrides.ocean) {
    const acidDamage = world.climate.oceanPH < 7.98 ? (7.98 - world.climate.oceanPH) * 3.2 : 0;
    const marinePolDamage = world.stats.pollutionPct * 0.015;
    const reefBuff = (world.stats.reefHealth - 50) * 0.008;
    cs.ocean = clamp(cs.ocean + (reefBuff - acidDamage - marinePolDamage) * dtYears, 25, 100);
  }

  // Run the authentic Climate Modeling Simulator engine!
  world.climate = computeClimate(cs);
  world.energyBudget = computeEnergyBudget(cs, world.climate);
  world.tippingPoints = evaluateTippingPoints(cs, world.climate);

  // 4. Update tile climates, sea-level flooding, biomes, wildlife & Gaia Health
  updateTileClimatesAndBiomes(world, dtYears, false);

  // 5. Tipping point & environmental ALERTs
  for (const tp of world.tippingPoints) {
    const prevStatus = world.prevTippingStatus[tp.id];
    if (tp.status !== prevStatus && (tp.status === "crossed" || (tp.status === "stressed" && prevStatus === "safe"))) {
      const { tx, ty } = lonLatToTile(tp.lon, tp.lat);
      let msg = `ALERT: ${tp.name} ${tp.status === "crossed" ? "tipping threshold crossed!" : "under severe climate stress."}`;
      if (tp.id === "arctic-ice" || tp.id === "greenland" || tp.id === "wais") {
        msg = "ALERT: Sea Level is rising as the icecaps melt.";
      } else if (tp.id === "permafrost") {
        msg = "ALERT: Boreal permafrost thawing — methane (CH₄) feedback active!";
      } else if (tp.id === "coral") {
        msg = "ALERT: Coral reefs bleaching from heat & ocean acidification!";
      } else if (tp.id === "amazon") {
        msg = "ALERT: Amazon Basin drying toward savanna tipping point!";
      }
      pushAlert(world, msg, tx, ty, tp.status === "crossed" ? "danger" : "warn");
    }
    world.prevTippingStatus[tp.id] = tp.status;
  }

  if (world.stats.resourcesPct < 24 && world.year - world.lastAlertYear > 12) {
    pushAlert(world, "ALERT: Natural resources critically depleted — deploy Eco Accord or Clean Tech!", 60, 26, "danger");
    world.lastAlertYear = world.year;
  } else if (world.stats.pollutionPct > 42 && world.year - world.lastAlertYear > 12) {
    pushAlert(world, "ALERT: Global industrial smog choking ecosystems!", 60, 24, "danger");
    world.lastAlertYear = world.year;
  }

  // 6. Omega Energy (Ω) recharge from living biosphere + sanctuaries
  const bioFactor = world.stats.biodiversity / 100;
  const reefFactor = world.stats.reefHealth / 100;
  const sancBonus = Math.min(8, world.stats.sanctuaryTiles * 0.16);
  world.omegaRate = Math.round((5.5 + bioFactor * 10.5 + reefFactor * 4.0 + sancBonus) * 10) / 10;
  if (!world.unlimitedOmega) {
    world.omega = clamp(world.omega + world.omegaRate * dtYears, 0, world.maxOmega);
  } else {
    world.omega = 999;
  }

  // 7. Record yearly telemetry & check win/doom outcomes
  if (newYearInt > prevYearInt) {
    pushHistoryPoint(world);

    if (world.stats.gaiaHealth <= 8) {
      world.doomStreakYears += 1;
    } else {
      world.doomStreakYears = 0;
    }

    if (world.scenario !== "sandbox") {
      if (world.climate.tempAnomaly >= 5.2) {
        world.outcome = "doom";
        world.outcomeReason = "Runaway Hothouse Collapse: Global warming exceeded +5.2°C, triggering cascading permafrost methane and ice-free oceans.";
        pushAlert(world, "ALERT: ECOLOGICAL DOOM — Runaway hothouse Earth!", 60, 30, "danger");
      } else if (world.stats.biodiversity <= 6) {
        world.outcome = "doom";
        world.outcomeReason = "Biosphere Collapse: Biodiversity fell below 6%, collapsing food webs and oxygen/carbon cycling.";
        pushAlert(world, "ALERT: ECOLOGICAL DOOM — Biosphere collapsed!", 60, 30, "danger");
      } else if (world.doomStreakYears >= 3) {
        world.outcome = "doom";
        world.outcomeReason = "Planetary Collapse: Gaia Health remained critically broken for 3 consecutive years under pollution and resource exhaustion.";
        pushAlert(world, "ALERT: ECOLOGICAL DOOM — Mother Earth overwhelmed!", 60, 30, "danger");
      } else if (
        world.techLevel >= 92 &&
        world.stats.gaiaHealth >= 78 &&
        world.climate.tempAnomaly < 1.8 &&
        world.stats.cleanShare >= 75
      ) {
        world.outcome = "victory";
        world.outcomeReason = `Gaia Harmony Achieved in ${Math.round(world.year)}! Civilization reached regenerative clean technology while keeping Mother Earth thriving (+${world.climate.tempAnomaly.toFixed(1)}°C).`;
        pushAlert(world, "ALERT: GAIA HARMONY ACHIEVED — Mother Earth saved!", 60, 30, "good");
      } else if (world.year >= world.targetYear) {
        if (world.stats.gaiaHealth >= 55 && world.climate.tempAnomaly < 2.5) {
          world.outcome = "victory";
          world.outcomeReason = `Century Stewardship Victory (${world.targetYear})! You guided ${world.stats.populationB.toFixed(1)}B people safely to ${world.targetYear} with Gaia Health ${world.stats.gaiaHealth}% and ΔT +${world.climate.tempAnomaly.toFixed(1)}°C.`;
        } else {
          world.outcome = "doom";
          world.outcomeReason = `Unstable Planet at ${world.targetYear}: Warming reached +${world.climate.tempAnomaly.toFixed(1)}°C with Gaia Health at ${world.stats.gaiaHealth}%.`;
        }
      }
    }
  }

  return world;
}

export function interventionArea(tool,cx,cy) {
  const r = tool.radius;
  const affected = [];
  for (let dy = -r; dy <= r; dy++) {
    const ny = cy + dy;
    if (ny < 0 || ny >= ROWS) continue;
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + 0.35) continue;
      const nx = wrapX(cx + dx);
      const distFactor = 1 - Math.hypot(dx, dy) / (r + 1);
      affected.push({ i: ny * COLS + nx, tx: nx, ty: ny, w: distFactor });
    }
  }

  return affected;
}

export function applyTool(world, toolId, tx, ty) {
  const tool = TOOLS[toolId];
  if (!tool) return { ok: false, message: "Unknown tool." };

  const cx = wrapX(Math.round(tx));
  const cy = clamp(Math.round(ty), 0, ROWS - 1);

  if (toolId === "inspect") {
    const probe = probeTile(world, cx, cy);
    return { ok: true, cost: 0, probe, message: `${probe.regionName} (${probe.biomeName})` };
  }

  if (!world.unlimitedOmega && world.omega < tool.cost) {
    return { ok: false, cost: tool.cost, message: `Need ${tool.cost} Ω (have ${Math.floor(world.omega)} Ω).` };
  }

  const r = tool.radius;
  const affected = interventionArea(tool,cx,cy);
  let didWork = false;
  let msg = "";

  switch (toolId) {
    case "uplift": {
      for (const a of affected) {
        if (world.isLand[a.i]) {
          world.elev[a.i] = clamp(world.elev[a.i] + 0.18 * a.w, 0.04, 0.98);
          world.flooded[a.i] = 0;
          didWork = true;
        }
      }
      msg = "Coastal crust uplifted — flooded shores reclaimed.";
      break;
    }
    case "soil": {
      for (const a of affected) {
        if (world.isLand[a.i] && !world.flooded[a.i]) {
          world.resources[a.i] = clamp(world.resources[a.i] + 0.38 * a.w, 0, 1);
          world.pollution[a.i] = clamp(world.pollution[a.i] - 0.15 * a.w, 0, 1);
          didWork = true;
        }
      }
      msg = "Mineral & topsoil reserves replenished.";
      break;
    }
    case "volcano": {
      world.climateState.aerosols = clamp(world.climateState.aerosols + 30, 0, 100);
      for (const a of affected) {
        if (world.isLand[a.i]) {
          world.elev[a.i] = clamp(world.elev[a.i] + 0.08 * a.w, 0.03, 0.98);
        }
      }
      didWork = true;
      msg = "Stratospheric sulfate pulse (+30% aerosols) cooling Earth!";
      break;
    }
    case "ice": {
      world.climateState.ice = clamp(world.climateState.ice + 8, 0, 100);
      for (const a of affected) {
        world.life[a.i] = clamp(world.life[a.i] + 0.08 * a.w, 0, 1);
      }
      didWork = true;
      msg = "Polar ice albedo bolstered (+8% ice cover).";
      break;
    }
    case "rain": {
      for (const a of affected) {
        world.fire[a.i] = 0;
        world.pollution[a.i] = clamp(world.pollution[a.i] - 0.16 * a.w, 0, 1);
        if (world.isLand[a.i]) {
          world.veg[a.i] = clamp(world.veg[a.i] + 0.12 * a.w, 0, 1);
        }
      }
      didWork = true;
      msg = "Cloud seeding extinguished fires and hydrated soil.";
      break;
    }
    case "reef": {
      world.climateState.ocean = clamp(world.climateState.ocean + 6, 25, 100);
      world.climateState.co2 = clamp(world.climateState.co2 - 6, 180, 700);
      for (const a of affected) {
        if (!world.isLand[a.i]) {
          world.life[a.i] = clamp(world.life[a.i] + 0.36 * a.w, 0, 1);
          world.pollution[a.i] = clamp(world.pollution[a.i] - 0.32 * a.w, 0, 1);
          didWork = true;
        }
      }
      if (!didWork) didWork = true;
      msg = "Ocean alkalinity buffered — coral reefs recovering.";
      break;
    }
    case "scrubber": {
      world.climateState.co2 = clamp(world.climateState.co2 - 22, 180, 700);
      for (const a of affected) {
        world.pollution[a.i] = clamp(world.pollution[a.i] - 0.30 * a.w, 0, 1);
      }
      didWork = true;
      msg = "Direct air capture drew down −22 ppm CO₂.";
      break;
    }
    case "methane": {
      world.climateState.ch4 = clamp(world.climateState.ch4 - 240, 350, 4000);
      for (const a of affected) {
        world.pollution[a.i] = clamp(world.pollution[a.i] - 0.15 * a.w, 0, 1);
      }
      didWork = true;
      msg = "Permafrost & industrial methane sealed (−240 ppb CH₄).";
      break;
    }
    case "cleansky": {
      for (const a of affected) {
        world.pollution[a.i] = clamp(world.pollution[a.i] - 0.55 * a.w, 0, 1);
      }
      world.climateState.aerosols = clamp(world.climateState.aerosols - 4, 0, 100);
      didWork = true;
      msg = "Regional skies scrubbed clear of industrial smog.";
      break;
    }
    case "forest": {
      let planted = 0;
      for (const a of affected) {
        if (world.isLand[a.i] && !world.flooded[a.i]) {
          world.fire[a.i] = 0;
          world.veg[a.i] = clamp(world.veg[a.i] + 0.34 * a.w, 0, 1);
          world.life[a.i] = clamp(world.life[a.i] + 0.18 * a.w, 0, 1);
          planted += 1;
        }
      }
      world.climateState.co2 = clamp(world.climateState.co2 - planted * 0.45, 180, 700);
      didWork = planted > 0;
      msg = didWork ? "Native forest canopy restored & carbon sequestered." : "Plant Forest works on unflooded land.";
      break;
    }
    case "sanctuary": {
      let count = 0;
      for (const a of affected) {
        if (world.isLand[a.i] && !world.flooded[a.i]) {
          world.sanctuary[a.i] = 1;
          world.veg[a.i] = clamp(world.veg[a.i] + 0.15, 0, 1);
          world.life[a.i] = clamp(world.life[a.i] + 0.25, 0, 1);
          world.pollution[a.i] = clamp(world.pollution[a.i] - 0.22, 0, 1);
          count += 1;
        }
      }
      didWork = count > 0;
      msg = didWork ? "Biosphere Sanctuary established — protected from logging & mining." : "Place Sanctuaries on land.";
      break;
    }
    case "remediate": {
      for (const a of affected) {
        world.pollution[a.i] = clamp(world.pollution[a.i] - 0.50 * a.w, 0, 1);
        world.life[a.i] = clamp(world.life[a.i] + 0.22 * a.w, 0, 1);
        if (world.isLand[a.i]) {
          world.resources[a.i] = clamp(world.resources[a.i] + 0.10 * a.w, 0, 1);
        }
      }
      didWork = true;
      msg = "Bio-remediation detoxified soil and coastal waters.";
      break;
    }
    case "cleantech": {
      for (const a of affected) {
        if (world.isLand[a.i] && !world.flooded[a.i]) {
          world.cleanTech[a.i] = clamp(world.cleanTech[a.i] + 0.48 * a.w, 0, 1);
          world.pollution[a.i] = clamp(world.pollution[a.i] - 0.25 * a.w, 0, 1);
        }
      }
      world.globalCleanFloor = clamp(world.globalCleanFloor + 0.045, 0, 0.96);
      world.techLevel = clamp(world.techLevel + 2.8, 0, 100);
      didWork = true;
      msg = "Clean energy & storage deployed — emissions intensity slashed!";
      break;
    }
    case "ecopolicy": {
      for (const a of affected) {
        if (world.isLand[a.i]) {
          world.policy[a.i] = clamp(world.policy[a.i] + 0.55 * a.w, 0, 1);
        }
      }
      world.globalPolicyFloor = clamp(world.globalPolicyFloor + 0.045, 0, 0.85);
      didWork = true;
      msg = "Conservation Accord enacted — resource depletion & logging slowed.";
      break;
    }
    case "arcology": {
      for (const a of affected) {
        if (world.isLand[a.i] && !world.flooded[a.i]) {
          world.cleanTech[a.i] = clamp(Math.max(world.cleanTech[a.i], 0.88), 0, 1);
          world.policy[a.i] = clamp(Math.max(world.policy[a.i], 0.72), 0, 1);
          world.pollution[a.i] = clamp(world.pollution[a.i] - 0.42, 0, 1);
          world.veg[a.i] = clamp(world.veg[a.i] + 0.16, 0, 1);
          if (world.pop[a.i] > 0.04) world.pop[a.i] = clamp(world.pop[a.i] + 0.08, 0, 2.2);
          didWork = true;
        }
      }
      world.globalCleanFloor = clamp(world.globalCleanFloor + 0.03, 0, 0.96);
      world.techLevel = clamp(world.techLevel + 1.5, 0, 100);
      msg = didWork ? "Eco-Arcology built — high density with near-zero footprint." : "Place Eco-Arcologies on land.";
      break;
    }
  }

  if (!didWork) {
    return { ok: false, cost: 0, message: msg };
  }

  if (!world.unlimitedOmega) {
    world.omega = clamp(world.omega - tool.cost, 0, world.maxOmega);
  }

  // Recompute climate & stats immediately so HUD updates instantaneously on tool use
  world.climate = computeClimate(world.climateState);
  world.energyBudget = computeEnergyBudget(world.climateState, world.climate);
  world.tippingPoints = evaluateTippingPoints(world.climateState, world.climate);
  updateTileClimatesAndBiomes(world, 0, true);

  world.fx.push({
    toolId,
    tx: cx,
    ty: cy,
    radius: Math.max(1.5, r),
    age: 0,
    life: 1.4,
  });

  return { ok: true, cost: tool.cost, message: msg };
}

export function setSandboxParam(world, key, value) {
  if (!(key in world.climateState)) return;
  const bounds = {
    co2: [180, 700],
    solar: [95, 105],
    ice: [0, 100],
    deforest: [0, 100],
    ch4: [350, 4000],
    ocean: [0, 100],
    aerosols: [0, 100],
  }[key];
  const prev = world.climateState[key];
  world.climateState[key] = clamp(Number(value), bounds[0], bounds[1]);
  if (key === "deforest") {
    const change = (prev - world.climateState.deforest) / 100;
    if (change) {
      for (let i = 0; i < N; i++) {
        if (world.isLand[i] && !world.flooded[i]) {
          world.veg[i] = clamp(world.veg[i] + world.baseVeg[i] * change, 0, 1);
        }
      }
    }
  }
  world.sandboxOverrides[key] = true;
  world.climate = computeClimate(world.climateState);
  world.energyBudget = computeEnergyBudget(world.climateState, world.climate);
  world.tippingPoints = evaluateTippingPoints(world.climateState, world.climate);
  updateTileClimatesAndBiomes(world, 0, true);
}

export function probeTile(world, tx, ty) {
  const cx = wrapX(Math.round(tx));
  const cy = clamp(Math.round(ty), 0, ROWS - 1);
  const i = cy * COLS + cx;
  const { lon, lat } = tileLonLat(cx, cy);
  const isLandTile = world.isLand[i] === 1;

  const baseProbe = computeLocalProbe({
    lat,
    lon,
    isLand: isLandTile,
    state: world.climateState,
    climate: world.climate,
  });

  const biomeId = world.biome[i];
  const biomeMeta = BIOME_META[biomeId] || BIOME_META[0];
  return {
    ...baseProbe,
    tx: cx,
    ty: cy,
    biomeId,
    biomeName: biomeMeta.name,
    elev: world.elev[i],
    localTempC: world.temp[i],
    rainfallPct: Math.round(world.rain[i] * 100),
    vegPct: Math.round(world.veg[i] * 100),
    popMillions: Math.round(world.pop[i] * 46),
    cleanPct: Math.round(world.cleanTech[i] * 100),
    resourcesPct: Math.round(world.resources[i] * 100),
    pollutionPct: Math.round(world.pollution[i] * 100),
    wildlifePct: Math.round(world.life[i] * 100),
    sanctuary: world.sanctuary[i] === 1,
    flooded: world.flooded[i] === 1,
    fire: world.fire[i] > 0.05,
  };
}
