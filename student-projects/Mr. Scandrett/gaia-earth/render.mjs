import {
  COLS,
  ROWS,
  BIOMES,
  BIOME_META,
  clamp,
  wrapX,
  tileLonLat,
  lonLatToTile,
} from "./sim.mjs";

export const EDIT_COLS = 24;
export const EDIT_ROWS = 15;

export const OVERLAYS = Object.freeze({
  terrain: {
    id: "terrain",
    label: "Terrain",
    title: "Terrain Map",
    legend: [
      { color: "#eef6ff", text: "Polar Ice" },
      { color: "#cfd7e0", text: "High Altitude" },
      { color: "#9e6b3b", text: "Low Altitude" },
      { color: "#0b248c", text: "Ocean" },
      { color: "#38bdf8", text: "Flooded" },
    ],
  },
  biomes: {
    id: "biomes",
    label: "Biomes",
    title: "Biome Map",
    legend: [
      { color: "#1f6f34", text: "Rainforest" },
      { color: "#3b873e", text: "Forest" },
      { color: "#79a846", text: "Grassland" },
      { color: "#cca05e", text: "Desert" },
      { color: "#15aabf", text: "Coral Reef" },
    ],
  },
  cities: {
    id: "cities",
    label: "Cities",
    title: "Civilization & Tech Map",
    legend: [
      { color: "#ef4444", text: "Fossil Metro" },
      { color: "#f59e0b", text: "Mixed City" },
      { color: "#22d3ee", text: "Clean Tech" },
      { color: "#4ade80", text: "Sanctuary" },
    ],
  },
  life: {
    id: "life",
    label: "Life",
    title: "Biosphere & Wildlife Map",
    legend: [
      { color: "#16a34a", text: "Rich Land Life" },
      { color: "#06b6d4", text: "Healthy Reefs" },
      { color: "#854d0e", text: "Stressed" },
      { color: "#475569", text: "Barren" },
    ],
  },
  pollution: {
    id: "pollution",
    label: "Pollution",
    title: "Smog & Fallout Map",
    legend: [
      { color: "#1e293b", text: "Clean" },
      { color: "#eab308", text: "Light Haze" },
      { color: "#f97316", text: "Heavy Smog" },
      { color: "#d946ef", text: "Toxic Crisis" },
    ],
  },
  heat: {
    id: "heat",
    label: "Heat",
    title: "Temperature Anomaly (GISTEMP)",
    legend: [
      { color: "#2c82ba", text: "−2°C Cool" },
      { color: "#f2f5f5", text: "0°C Base" },
      { color: "#fcd97a", text: "+1.5°C" },
      { color: "#f56e42", text: "+3°C" },
      { color: "#8c0029", text: "+6°C Extreme" },
    ],
  },
  rainfall: {
    id: "rainfall",
    label: "Rainfall",
    title: "Precipitation & Moisture Map",
    legend: [
      { color: "#b45309", text: "Arid" },
      { color: "#84cc16", text: "Seasonal" },
      { color: "#0ea5e9", text: "Humid" },
      { color: "#1d4ed8", text: "Monsoon" },
    ],
  },
  winds: {
    id: "winds",
    label: "Winds",
    title: "Planetary Winds & Storms",
    legend: [
      { color: "#7dd3fc", text: "Trade / Westerly Flow" },
      { color: "#facc15", text: "Storm Belt" },
    ],
  },
  seaflow: {
    id: "seaflow",
    label: "SeaFlow",
    title: "Ocean Currents & pH",
    legend: [
      { color: "#38bdf8", text: "Gyre / Current" },
      { color: "#f43f5e", text: "Acidified / Warm" },
    ],
  },
  resources: {
    id: "resources",
    label: "Resources",
    title: "Natural Resource Reserves",
    legend: [
      { color: "#22c55e", text: "Abundant" },
      { color: "#eab308", text: "Exploited" },
      { color: "#ef4444", text: "Depleted" },
    ],
  },
});

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

const BIOME_RGB = BIOME_META.map((m) => hexToRgb(m.color));

// GISTEMP diverging scale matching climate-simulator.mjs
function gistempRgb(degC) {
  const x = clamp((degC + 2.0) / 8.0, 0, 1);
  const cCold2 = [43, 130, 186];
  const cCold1 = [128, 204, 194];
  const cZero = [242, 245, 245];
  const cWarm1 = [252, 219, 122];
  const cWarm2 = [245, 110, 66];
  const cHot1 = [184, 23, 43];
  const cHot2 = [115, 0, 41];
  if (x < 0.15) return mixRgb(cCold2, cCold1, x / 0.15);
  if (x < 0.25) return mixRgb(cCold1, cZero, (x - 0.15) / 0.10);
  if (x < 0.42) return mixRgb(cZero, cWarm1, (x - 0.25) / 0.17);
  if (x < 0.62) return mixRgb(cWarm1, cWarm2, (x - 0.42) / 0.20);
  if (x < 0.82) return mixRgb(cWarm2, cHot1, (x - 0.62) / 0.20);
  return mixRgb(cHot1, cHot2, (x - 0.82) / 0.18);
}

function getTileColorRgb(world, i, tx, ty, overlay) {
  const isLand = world.isLand[i] === 1;
  const biome = world.biome[i];
  const elev = world.elev[i];
  const checker = (tx + ty) & 1;

  if (overlay === "terrain") {
    if (world.flooded[i]) return checker ? [56, 189, 248] : [37, 155, 224];
    if (biome === BIOMES.SEA_ICE || biome === BIOMES.POLAR_ICE) {
      return checker ? [238, 246, 255] : [206, 228, 248];
    }
    if (!isLand) {
      if (elev > -0.20) return checker ? [40, 108, 224] : [30, 90, 200];
      return checker ? [10, 34, 146] : [8, 28, 128];
    }
    if (elev > 0.72) return checker ? [242, 245, 250] : [204, 212, 222];
    if (elev > 0.50) return checker ? [178, 186, 198] : [156, 142, 128];
    // SimEarth iconic brown/tan lowlands with gentle green tint on dense forests
    const baseLow = checker ? [168, 114, 64] : [148, 96, 52];
    const greenHint = clamp((world.veg[i] - 0.35) * 0.55, 0, 0.35);
    return mixRgb(baseLow, [74, 126, 60], greenHint);
  }

  if (overlay === "biomes") {
    const rgb = BIOME_RGB[biome] || [120, 120, 120];
    return checker ? rgb : [Math.max(0, rgb[0] - 10), Math.max(0, rgb[1] - 10), Math.max(0, rgb[2] - 10)];
  }

  if (overlay === "cities") {
    const base = isLand ? (checker ? [58, 66, 54] : [50, 58, 48]) : (checker ? [12, 28, 86] : [10, 24, 74]);
    if (world.sanctuary[i]) return [56, 186, 98];
    if (world.pop[i] > 0.04) {
      const c = world.cleanTech[i];
      if (c > 0.65) return [34, 211, 238];
      if (c > 0.35) return [245, 158, 11];
      return [239, 68, 68];
    }
    return base;
  }

  if (overlay === "life") {
    const l = world.life[i];
    if (!isLand) {
      return mixRgb([14, 32, 92], [20, 184, 166], l);
    }
    if (l < 0.25) return mixRgb([72, 62, 54], [140, 108, 52], l / 0.25);
    return mixRgb([140, 155, 58], [22, 163, 74], (l - 0.25) / 0.75);
  }

  if (overlay === "pollution") {
    const base = isLand ? (checker ? [52, 60, 52] : [44, 52, 44]) : (checker ? [14, 30, 74] : [12, 24, 62]);
    const p = world.pollution[i];
    if (p < 0.04) return base;
    if (p < 0.35) return mixRgb(base, [234, 179, 8], (p - 0.04) / 0.31);
    if (p < 0.68) return mixRgb([234, 179, 8], [249, 115, 22], (p - 0.35) / 0.33);
    return mixRgb([249, 115, 22], [217, 70, 239], (p - 0.68) / 0.32);
  }

  if (overlay === "heat") {
    const { lat } = tileLonLat(tx, ty);
    const latNorm = clamp(lat / 90, -1, 1);
    const northPolar = Math.max(0, Math.min(1, (latNorm - 0.35) / 0.57));
    const northAmp = northPolar * northPolar * (3 - 2 * northPolar) * 1.05;
    const southPolar = Math.max(0, Math.min(1, (-latNorm - 0.45) / 0.47));
    const southAmp = southPolar * southPolar * (3 - 2 * southPolar) * 0.55;
    const polarAmp = 0.82 + northAmp + southAmp;
    const localAnom = world.climate.tempAnomaly * polarAmp * (isLand ? 1.24 : 0.88);
    const g = gistempRgb(localAnom);
    const shade = isLand ? 1.0 : 0.84;
    return [Math.round(g[0] * shade), Math.round(g[1] * shade), Math.round(g[2] * shade)];
  }

  if (overlay === "rainfall") {
    const r = world.rain[i];
    if (!isLand) return mixRgb([16, 46, 128], [29, 78, 216], r);
    if (r < 0.35) return mixRgb([180, 83, 9], [163, 180, 40], r / 0.35);
    return mixRgb([132, 204, 22], [14, 165, 233], (r - 0.35) / 0.65);
  }

  if (overlay === "winds") {
    return isLand
      ? (checker ? [84, 78, 66] : [76, 70, 58])
      : (checker ? [14, 34, 96] : [12, 30, 84]);
  }

  if (overlay === "seaflow") {
    if (isLand) return checker ? [78, 72, 60] : [70, 64, 54];
    const stress = clamp((8.08 - world.climate.oceanPH) * 3.5, 0, 1);
    const baseSea = mixRgb([12, 42, 132], [190, 42, 86], stress);
    return checker ? baseSea : [Math.max(0, baseSea[0] - 8), Math.max(0, baseSea[1] - 8), Math.max(0, baseSea[2] - 8)];
  }

  if (overlay === "resources") {
    if (!isLand) return checker ? [12, 30, 86] : [10, 26, 74];
    const res = world.resources[i];
    if (res < 0.35) return mixRgb([220, 38, 38], [234, 179, 8], res / 0.35);
    return mixRgb([234, 179, 8], [34, 197, 94], (res - 0.35) / 0.65);
  }

  return [100, 100, 100];
}

// Reusable 120×60 offscreen canvas for crisp pixel-art stretching
const mapBuf = document.createElement("canvas");
mapBuf.width = COLS;
mapBuf.height = ROWS;
const mapBufCtx = mapBuf.getContext("2d");
const mapImgData = mapBufCtx.createImageData(COLS, ROWS);

function fillTileBuffer(world, overlay) {
  const data = mapImgData.data;
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      let rgb = getTileColorRgb(world, i, tx, ty, overlay);
      if (world.fire[i] > 0.1) {
        rgb = [255, 118, 24];
      }
      const off = i * 4;
      data[off] = rgb[0];
      data[off + 1] = rgb[1];
      data[off + 2] = rgb[2];
      data[off + 3] = 255;
    }
  }
  mapBufCtx.putImageData(mapImgData, 0, 0);
}

function drawVectorArrow(ctx, x, y, ux, vy, color, scale = 1) {
  const len = Math.hypot(ux, vy);
  if (len < 0.05) return;
  const nx = ux / len;
  const ny = vy / len;
  const L = 7 * scale;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, 1.3 * scale);
  ctx.beginPath();
  ctx.moveTo(x - nx * L * 0.5, y + ny * L * 0.5);
  ctx.lineTo(x + nx * L * 0.5, y - ny * L * 0.5);
  ctx.stroke();

  const hx = x + nx * L * 0.5;
  const hy = y - ny * L * 0.5;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - nx * 3 * scale + ny * 2.2 * scale, hy + ny * 3 * scale + nx * 2.2 * scale);
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - nx * 3 * scale - ny * 2.2 * scale, hy + ny * 3 * scale - nx * 2.2 * scale);
  ctx.stroke();
}

export function renderGlobalMap(ctx, w, h, world, state) {
  const tileW = w / COLS;
  const tileH = h / ROWS;

  fillTileBuffer(world, state.overlay);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mapBuf, 0, 0, w, h);
  ctx.restore();

  // Animated wind / sea-current vectors
  if (state.overlay === "winds" || state.overlay === "seaflow") {
    const phase = (state.animTime * 0.7) % 1;
    for (let ty = 3; ty < ROWS; ty += 6) {
      for (let tx = 3; tx < COLS; tx += 6) {
        const i = ty * COLS + tx;
        const isLand = world.isLand[i] === 1;
        if (state.overlay === "seaflow" && isLand) continue;
        const ux = state.overlay === "winds" ? world.windU[i] : world.curU[i];
        const vy = state.overlay === "winds" ? world.windV[i] : world.curV[i];
        const driftX = (ux * phase) * tileW * 1.1;
        const driftY = (-vy * phase) * tileH * 1.1;
        const cx = (tx + 0.5) * tileW + driftX;
        const cy = (ty + 0.5) * tileH + driftY;
        drawVectorArrow(ctx, cx, cy, ux, vy, state.overlay === "winds" ? "#7dd3fc" : "#38bdf8", 1);
      }
    }
    // Tropical cyclone swirls in warm oceans when tempAnomaly > 0.8
    if (state.overlay === "winds" && world.climate.tempAnomaly > 0.8) {
      const storms = [
        { tx: 28, ty: 24 },
        { tx: 105, ty: 23 },
      ];
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.6;
      for (const s of storms) {
        const sx = (s.tx + 0.5) * tileW;
        const sy = (s.ty + 0.5) * tileH;
        const r = Math.min(tileW, tileH) * 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy, r, state.animTime * 2.5, state.animTime * 2.5 + Math.PI * 1.4);
        ctx.stroke();
      }
    }
  }

  // City indicators, sanctuaries, & smog dots
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      const px = tx * tileW;
      const py = ty * tileH;

      if (world.sanctuary[i]) {
        ctx.strokeStyle = "rgba(74, 222, 128, 0.85)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, Math.max(2, tileW - 1), Math.max(2, tileH - 1));
      }

      if (world.pop[i] > 0.16 && state.overlay !== "cities") {
        const clean = world.cleanTech[i];
        ctx.fillStyle = clean > 0.65 ? "#22d3ee" : clean > 0.35 ? "#facc15" : "#fb7185";
        const sz = Math.max(2, Math.min(tileW, tileH) * 0.52);
        ctx.fillRect(px + (tileW - sz) * 0.5, py + (tileH - sz) * 0.5, sz, sz);
      }
    }
  }

  // Tipping point warning pings
  const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 4.2);
  for (const tp of world.tippingPoints) {
    if (tp.status === "safe") continue;
    const { tx, ty } = lonLatToTile(tp.lon, tp.lat);
    const sx = (tx + 0.5) * tileW;
    const sy = (ty + 0.5) * tileH;
    ctx.strokeStyle = tp.status === "crossed" ? `rgba(244, 63, 94, ${0.45 + pulse * 0.5})` : `rgba(251, 191, 36, ${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 6 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Active tool FX ripples
  for (const fx of world.fx) {
    const t = fx.age / fx.life;
    const cx = (fx.tx + 0.5) * tileW;
    const cy = (fx.ty + 0.5) * tileH;
    const maxR = (fx.radius + 1.5) * Math.max(tileW, tileH) * (0.4 + t * 0.9);
    ctx.strokeStyle = `rgba(255, 240, 130, ${1 - t})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hover tile & tool radius preview
  if (state.hoverTile) {
    const { tx, ty } = state.hoverTile;
    const r = Math.max(0.5, state.activeToolRadius);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      (tx - r + 0.5) * tileW,
      (ty - r + 0.5) * tileH,
      r * 2 * tileW,
      r * 2 * tileH
    );
  }

  // Iconic SimEarth yellow viewport focus rectangle (24 × 15 tiles)
  const left = state.camX - Math.floor(EDIT_COLS / 2);
  const top = clamp(state.camY - Math.floor(EDIT_ROWS / 2), 0, ROWS - EDIT_ROWS);
  const drawRect = (xTiles) => {
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.strokeRect(xTiles * tileW + 1, top * tileH + 1, EDIT_COLS * tileW - 2, EDIT_ROWS * tileH - 2);
  };

  if (left < 0) {
    drawRect(left + COLS);
    drawRect(left);
  } else if (left + EDIT_COLS > COLS) {
    drawRect(left);
    drawRect(left - COLS);
  } else {
    drawRect(left);
  }
}

/* ══════════════════════════════════════════
   ZOOMED EDIT VIEW (24×15 SPRITE VIEWPORT)
══════════════════════════════════════════ */
function drawPixelTree(ctx, x, y, s, type, animTime) {
  const sway = Math.sin(animTime * 2 + x * 0.1) * s * 0.02;
  if (type === "pine") {
    ctx.fillStyle = "#5c3d24";
    ctx.fillRect(x + s * 0.45, y + s * 0.65, s * 0.12, s * 0.24);
    ctx.fillStyle = "#1b4332";
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5 + sway, y + s * 0.14);
    ctx.lineTo(x + s * 0.22, y + s * 0.68);
    ctx.lineTo(x + s * 0.78, y + s * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#2d6a4f";
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5 + sway, y + s * 0.14);
    ctx.lineTo(x + s * 0.30, y + s * 0.48);
    ctx.lineTo(x + s * 0.70, y + s * 0.48);
    ctx.closePath();
    ctx.fill();
  } else if (type === "rainforest") {
    ctx.fillStyle = "#4b331d";
    ctx.fillRect(x + s * 0.44, y + s * 0.56, s * 0.14, s * 0.32);
    ctx.fillStyle = "#14532d";
    ctx.fillRect(x + s * 0.18 + sway, y + s * 0.24, s * 0.64, s * 0.36);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(x + s * 0.26 + sway, y + s * 0.16, s * 0.48, s * 0.24);
  } else if (type === "acacia") {
    ctx.fillStyle = "#5b3b1e";
    ctx.fillRect(x + s * 0.46, y + s * 0.46, s * 0.09, s * 0.40);
    ctx.fillStyle = "#4d7c0f";
    ctx.fillRect(x + s * 0.20 + sway, y + s * 0.34, s * 0.60, s * 0.16);
  } else {
    ctx.fillStyle = "#5c3d24";
    ctx.fillRect(x + s * 0.44, y + s * 0.58, s * 0.12, s * 0.28);
    ctx.fillStyle = "#2f855a";
    ctx.fillRect(x + s * 0.24 + sway, y + s * 0.26, s * 0.52, s * 0.36);
    ctx.fillStyle = "#48bb78";
    ctx.fillRect(x + s * 0.32 + sway, y + s * 0.20, s * 0.34, s * 0.20);
  }
}

function drawSettlement(ctx, x, y, s, pop, cleanTech, eraId, animTime) {
  const isClean = cleanTech > 0.62;
  const isArcology = cleanTech > 0.84 && pop > 0.35;

  if (isArcology) {
    // Sleek green eco-arcology dome + wind turbine
    ctx.fillStyle = "#0e7490";
    ctx.fillRect(x + s * 0.22, y + s * 0.44, s * 0.56, s * 0.42);
    ctx.fillStyle = "#67e8f9";
    ctx.fillRect(x + s * 0.28, y + s * 0.26, s * 0.44, s * 0.24);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(x + s * 0.32, y + s * 0.52, s * 0.36, s * 0.12);
    return;
  }

  if (eraId <= 1 && pop < 0.35) {
    // Town / village cottages
    ctx.fillStyle = "#d6c39c";
    ctx.fillRect(x + s * 0.22, y + s * 0.52, s * 0.24, s * 0.28);
    ctx.fillRect(x + s * 0.54, y + s * 0.48, s * 0.26, s * 0.32);
    ctx.fillStyle = "#9b2c2c";
    ctx.fillRect(x + s * 0.19, y + s * 0.44, s * 0.30, s * 0.10);
    ctx.fillRect(x + s * 0.51, y + s * 0.40, s * 0.32, s * 0.10);
  } else {
    // Urban towers + factory smokestack if fossil-heavy
    ctx.fillStyle = isClean ? "#38bdf8" : "#64748b";
    ctx.fillRect(x + s * 0.18, y + s * 0.34, s * 0.26, s * 0.52);
    ctx.fillStyle = isClean ? "#e0f2fe" : "#94a3b8";
    ctx.fillRect(x + s * 0.48, y + s * 0.22, s * 0.30, s * 0.64);
    // Lit windows
    ctx.fillStyle = isClean ? "#a7f3d0" : "#fde047";
    ctx.fillRect(x + s * 0.24, y + s * 0.42, s * 0.06, s * 0.08);
    ctx.fillRect(x + s * 0.56, y + s * 0.32, s * 0.07, s * 0.08);
    ctx.fillRect(x + s * 0.66, y + s * 0.46, s * 0.07, s * 0.08);

    if (!isClean && eraId >= 1) {
      // Smokestack + animated puff
      ctx.fillStyle = "#475569";
      ctx.fillRect(x + s * 0.78, y + s * 0.38, s * 0.10, s * 0.44);
      const puff = (animTime * 1.4 + x * 0.03) % 1;
      ctx.fillStyle = `rgba(148, 163, 184, ${0.75 * (1 - puff)})`;
      ctx.beginPath();
      ctx.arc(x + s * 0.83 + puff * s * 0.18, y + s * 0.34 - puff * s * 0.28, s * (0.07 + puff * 0.10), 0, Math.PI * 2);
      ctx.fill();
    } else if (isClean) {
      // Solar glint
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(x + s * 0.20, y + s * 0.28, s * 0.22, s * 0.05);
    }
  }
}

export function renderEditView(ctx, w, h, world, state) {
  const startX = state.camX - Math.floor(EDIT_COLS / 2);
  const startY = clamp(state.camY - Math.floor(EDIT_ROWS / 2), 0, ROWS - EDIT_ROWS);
  const tileW = w / EDIT_COLS;
  const tileH = h / EDIT_ROWS;
  const s = Math.min(tileW, tileH);

  ctx.fillStyle = "#081430";
  ctx.fillRect(0, 0, w, h);

  for (let row = 0; row < EDIT_ROWS; row++) {
    const ty = startY + row;
    for (let col = 0; col < EDIT_COLS; col++) {
      const tx = wrapX(startX + col);
      const i = ty * COLS + tx;
      const x = col * tileW;
      const y = row * tileH;
      const rgb = getTileColorRgb(world, i, tx, ty, state.overlay);

      ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      ctx.fillRect(x, y, Math.ceil(tileW), Math.ceil(tileH));

      // Subtle grid seam for SimEarth pixel feel
      ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, tileW, tileH);

      const biome = world.biome[i];
      const isLand = world.isLand[i] === 1;

      if (!isLand && !world.flooded[i]) {
        // Wave shimmer or coral dots
        if (biome === BIOMES.CORAL_REEF) {
          ctx.fillStyle = "#fb7185";
          ctx.fillRect(x + tileW * 0.28, y + tileH * 0.48, 4, 4);
          ctx.fillStyle = "#fde047";
          ctx.fillRect(x + tileW * 0.60, y + tileH * 0.34, 4, 4);
        } else if (biome !== BIOMES.SEA_ICE && ((tx + ty + Math.floor(state.animTime * 2)) % 3 === 0)) {
          ctx.fillStyle = "rgba(186, 230, 253, 0.28)";
          ctx.fillRect(x + tileW * 0.24, y + tileH * 0.52, tileW * 0.42, 2);
        }
        // Whale / marine wildlife sprite
        if (world.life[i] > 0.72 && (tx * 7 + ty * 13) % 11 === 0) {
          ctx.fillStyle = "#cbd5e1";
          const bob = Math.sin(state.animTime * 2 + tx) * 2;
          ctx.fillRect(x + tileW * 0.4, y + tileH * 0.4 + bob, tileW * 0.22, 4);
        }
      } else if (isLand && !world.flooded[i]) {
        if (biome === BIOMES.MOUNTAIN) {
          ctx.fillStyle = "#94a3b8";
          ctx.beginPath();
          ctx.moveTo(x + tileW * 0.5, y + tileH * 0.14);
          ctx.lineTo(x + tileW * 0.14, y + tileH * 0.86);
          ctx.lineTo(x + tileW * 0.86, y + tileH * 0.86);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.moveTo(x + tileW * 0.5, y + tileH * 0.14);
          ctx.lineTo(x + tileW * 0.34, y + tileH * 0.44);
          ctx.lineTo(x + tileW * 0.66, y + tileH * 0.44);
          ctx.closePath();
          ctx.fill();
        } else if (world.pop[i] > 0.08) {
          drawSettlement(ctx, x, y, s, world.pop[i], world.cleanTech[i], world.eraIndex, state.animTime);
        } else if (biome === BIOMES.TAIGA) {
          drawPixelTree(ctx, x, y, s, "pine", state.animTime);
        } else if (biome === BIOMES.RAINFOREST) {
          drawPixelTree(ctx, x, y, s, "rainforest", state.animTime);
        } else if (biome === BIOMES.TEMPERATE_FOREST) {
          drawPixelTree(ctx, x, y, s, "broadleaf", state.animTime);
        } else if (biome === BIOMES.SAVANNA && world.veg[i] > 0.22) {
          drawPixelTree(ctx, x, y, s, "acacia", state.animTime);
        } else if (biome === BIOMES.DESERT && (tx + ty) % 3 === 0) {
          ctx.fillStyle = "#15803d";
          ctx.fillRect(x + tileW * 0.46, y + tileH * 0.46, 4, tileH * 0.32);
        }

        // Wildlife dots on healthy wild land
        if (world.life[i] > 0.68 && world.pop[i] < 0.2 && (tx * 5 + ty * 3) % 4 === 0) {
          ctx.fillStyle = "#fef08a";
          const hop = Math.abs(Math.sin(state.animTime * 3 + tx)) * 2.5;
          ctx.fillRect(x + tileW * 0.68, y + tileH * 0.72 - hop, 4, 4);
        }
      }

      // Sanctuary gold fence
      if (world.sanctuary[i]) {
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, tileW - 4, tileH - 4);
      }

      // Smog veil
      if (world.pollution[i] > 0.14) {
        const a = clamp(world.pollution[i] * 0.68, 0.1, 0.68);
        ctx.fillStyle = `rgba(120, 96, 118, ${a})`;
        ctx.fillRect(x, y, tileW, tileH);
      }

      // Wildfire flicker
      if (world.fire[i] > 0.1) {
        const fl = 0.6 + 0.4 * Math.sin(state.animTime * 12 + tx);
        ctx.fillStyle = `rgba(255, 110, 18, ${fl})`;
        ctx.beginPath();
        ctx.moveTo(x + tileW * 0.5, y + tileH * 0.2);
        ctx.lineTo(x + tileW * 0.25, y + tileH * 0.8);
        ctx.lineTo(x + tileW * 0.75, y + tileH * 0.8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Hover highlight
  if (state.hoverEditCell) {
    const { col, row } = state.hoverEditCell;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(col * tileW + 1, row * tileH + 1, tileW - 2, tileH - 2);
  }

  // Clickable corner global minimap (bottom-left)
  const mw = 144;
  const mh = 72;
  const mx = 10;
  const my = h - mh - 10;
  ctx.fillStyle = "#0b1326";
  ctx.fillRect(mx - 3, my - 3, mw + 6, mh + 6);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);

  fillTileBuffer(world, state.overlay);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mapBuf, mx, my, mw, mh);
  ctx.restore();

  const left = wrapX(startX);
  const rx = mx + (left / COLS) * mw;
  const ry = my + (startY / ROWS) * mh;
  const rw = (EDIT_COLS / COLS) * mw;
  const rh = (EDIT_ROWS / ROWS) * mh;
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx, ry, Math.min(rw, mw - (rx - mx)), rh);

  return { minimapRect: { x: mx, y: my, w: mw, h: mh }, startX, startY };
}

/* ══════════════════════════════════════════
   ORTHOGRAPHIC EARTH GLOBE VIEW
══════════════════════════════════════════ */
const globeBuf = document.createElement("canvas");
const GLOBE_PIX = 148;
globeBuf.width = GLOBE_PIX;
globeBuf.height = GLOBE_PIX;
const globeBufCtx = globeBuf.getContext("2d");
const globeImgData = globeBufCtx.createImageData(GLOBE_PIX, GLOBE_PIX);
let lastGlobeKey = "";

export function renderGlobeView(ctx, w, h, world, state) {
  ctx.fillStyle = "#030712";
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic starfield
  ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
  for (let s = 0; s < 90; s++) {
    const sx = ((s * 173 + 41) % 997) / 997 * w;
    const sy = ((s * 313 + 89) % 991) / 991 * h;
    ctx.fillRect(sx, sy, (s % 3 === 0) ? 2 : 1, (s % 3 === 0) ? 2 : 1);
  }

  const radius = Math.min(w, h) * 0.41;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const E = window.EarthEngine;
  if (!E) return null;

  const proj = E.projection("globe", {
    rotate: [state.globeLon, state.globeLat],
    scale: radius,
    translate: [cx, cy],
  });

  // Render live simulation colors onto the cached offscreen globe buffer when rotated/ticked
  const key = `${Math.round(state.globeLon)}:${Math.round(state.globeLat)}:${state.overlay}:${world.tick}:${world.fx.length}`;
  if (key !== lastGlobeKey) {
    lastGlobeKey = key;
    const bufProj = E.projection("globe", {
      rotate: [state.globeLon, state.globeLat],
      scale: GLOBE_PIX * 0.48,
      translate: [GLOBE_PIX * 0.5, GLOBE_PIX * 0.5],
    });
    const data = globeImgData.data;
    const half = GLOBE_PIX * 0.5;
    const radBuf = GLOBE_PIX * 0.48;

    for (let py = 0; py < GLOBE_PIX; py++) {
      for (let px = 0; px < GLOBE_PIX; px++) {
        const dx = px - half;
        const dy = py - half;
        const d2 = dx * dx + dy * dy;
        const off = (py * GLOBE_PIX + px) * 4;
        if (d2 > radBuf * radBuf) {
          data[off + 3] = 0;
          continue;
        }
        const lonLat = bufProj.invert([px, py]);
        if (!lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1])) {
          data[off + 3] = 0;
          continue;
        }
        const { tx, ty } = lonLatToTile(lonLat[0], lonLat[1]);
        const i = ty * COLS + tx;
        const rgb = getTileColorRgb(world, i, tx, ty, state.overlay);
        // Limb shading for 3D spherical depth
        const limb = clamp(1.06 - Math.pow(Math.sqrt(d2) / radBuf, 2.6) * 0.36, 0.55, 1.05);
        data[off] = clamp(Math.round(rgb[0] * limb), 0, 255);
        data[off + 1] = clamp(Math.round(rgb[1] * limb), 0, 255);
        data[off + 2] = clamp(Math.round(rgb[2] * limb), 0, 255);
        data[off + 3] = 255;
      }
    }
    globeBufCtx.putImageData(globeImgData, 0, 0);
  }

  // Atmospheric Fresnel rim glow (shifts warm with high CO₂)
  const warmGlow = clamp((world.climate.tempAnomaly - 1.0) / 4.0, 0, 1);
  const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.94, cx, cy, radius * 1.12);
  rimGrad.addColorStop(0, `rgba(${Math.round(70 + warmGlow * 170)}, ${Math.round(170 - warmGlow * 60)}, ${Math.round(255 - warmGlow * 140)}, 0.45)`);
  rimGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.12, 0, Math.PI * 2);
  ctx.fill();

  const drawSize = radius / 0.48;
  ctx.drawImage(globeBuf, cx - drawSize * 0.5, cy - drawSize * 0.5, drawSize, drawSize);

  // Crisp Natural Earth coastlines & sphere rim
  ctx.save();
  ctx.beginPath();
  E.path(proj, E.data().land, ctx);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Tipping point indicators on visible hemisphere
  const pulse = 0.5 + 0.5 * Math.sin(state.animTime * 4.2);
  for (const tp of world.tippingPoints) {
    if (tp.status === "safe") continue;
    const ll = [tp.lon, tp.lat];
    if (!E.visible(proj, ll)) continue;
    const pt = proj(ll);
    if (!pt) continue;
    ctx.strokeStyle = tp.status === "crossed" ? `rgba(244, 63, 94, ${0.5 + pulse * 0.5})` : `rgba(251, 191, 36, ${0.5 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 7 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  return proj;
}

/* ══════════════════════════════════════════
   TREND GRAPHS & SPLASH GLOBE
══════════════════════════════════════════ */
export function renderHistoryGraphs(canvas, world) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#081422";
  ctx.fillRect(0, 0, w, h);

  const hist = world.history;
  if (hist.length < 2) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px Verdana, sans-serif";
    ctx.fillText("Advance time to plot multi-year planetary trends…", 18, 36);
    return;
  }

  const drawPanel = (py, ph, title, series) => {
    const padL = 44;
    const padR = 14;
    const padT = py + 24;
    const padB = py + ph - 20;
    const gw = w - padL - padR;
    const gh = padB - padT;

    ctx.fillStyle = "#0d1c30";
    ctx.fillRect(padL, padT, gw, gh);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, gw, gh);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 11px Verdana, sans-serif";
    ctx.fillText(title, padL, py + 15);

    for (let sIdx = 0; sIdx < series.length; sIdx++) {
      const s = series[sIdx];
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < hist.length; k++) {
        const x = padL + (k / (hist.length - 1)) * gw;
        const norm = clamp((hist[k][s.key] - s.min) / (s.max - s.min), 0, 1);
        const y = padB - norm * gh;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Legend chip
      const lx = padL + 155 + sIdx * 115;
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, py + 7, 10, 8);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "10px Verdana, sans-serif";
      ctx.fillText(s.label, lx + 14, py + 15);
    }

    ctx.fillStyle = "#94a3b8";
    ctx.font = "10px monospace";
    ctx.fillText(`${Math.round(hist[0].year)}`, padL, py + ph - 5);
    ctx.fillText(`${Math.round(hist[hist.length - 1].year)}`, w - padR - 32, py + ph - 5);
  };

  drawPanel(4, h * 0.47, "Climate Forcing", [
    { key: "tempAnomaly", label: "ΔT (−2..+6°C)", min: -2, max: 6, color: "#fb7185" },
    { key: "co2", label: "CO₂ (180..700)", min: 180, max: 700, color: "#facc15" },
    { key: "gaiaHealth", label: "Gaia Health", min: 0, max: 100, color: "#4ade80" },
  ]);

  drawPanel(h * 0.51, h * 0.47, "Biosphere & Industry", [
    { key: "biodiversity", label: "Biodiversity %", min: 0, max: 100, color: "#22c55e" },
    { key: "resourcesPct", label: "Resources %", min: 0, max: 100, color: "#38bdf8" },
    { key: "pollutionPct", label: "Pollution %", min: 0, max: 100, color: "#e879f9" },
  ]);
}

export function renderSplashGlobe(canvas, landMask) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#040b1c";
  ctx.fillRect(0, 0, w, h);

  // Subtle stars
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  for (let i = 0; i < 65; i++) {
    ctx.fillRect(((i * 97) % w), ((i * 53) % h), 1.5, 1.5);
  }

  // Pixel terrain mini-map banner
  const padX = 24;
  const padY = 12;
  const mapW = w - padX * 2;
  const mapH = h - padY * 2;
  const tw = mapW / COLS;
  const th = mapH / ROWS;

  for (let ty = 0; ty < ROWS; ty++) {
    const absLat = Math.abs(90 - ((ty + 0.5) / ROWS) * 180);
    for (let tx = 0; tx < COLS; tx++) {
      const isLand = landMask[ty * COLS + tx] === 1;
      if (absLat > 73) ctx.fillStyle = "#e6f2ff";
      else if (isLand) ctx.fillStyle = (tx + ty) % 3 === 0 ? "#b9844e" : "#5a8e43";
      else ctx.fillStyle = "#0c2b96";
      ctx.fillRect(padX + tx * tw, padY + ty * th, Math.ceil(tw), Math.ceil(th));
    }
  }
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2;
  ctx.strokeRect(padX + mapW * 0.12, padY + mapH * 0.15, mapW * 0.24, mapH * 0.3);
}
