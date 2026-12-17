import {
  COLS,
  ROWS,
  DOMAINS,
  TOOLS,
  SCENARIOS,
  ERAS,
  buildLandMaskFromPixels,
  createWorld,
  stepWorld,
  applyTool,
  probeTile,
  setSandboxParam,
  lonLatToTile,
  tileLonLat,
  wrapX,
  clamp,
} from "./sim.mjs";
import {
  EDIT_COLS,
  EDIT_ROWS,
  OVERLAYS,
  renderGlobalMap,
  renderEditView,
  renderGlobeView,
  renderHistoryGraphs,
  renderSplashGlobe,
} from "./render.mjs";

const $ = (id) => document.getElementById(id);

const canvas = $("worldCanvas");
const ctx = canvas.getContext("2d");

let landMask = null;
let world = null;

const uiState = {
  view: "map", // 'map' | 'edit' | 'globe'
  overlay: "terrain",
  domain: "bio",
  toolId: "forest",
  speed: 1,
  started: false,
  selectedScenario: "classic",
  camX: 26, // North America / Atlantic focus default
  camY: 16,
  globeLon: 30,
  globeLat: -15,
  animTime: 0,
  hoverTile: null,
  hoverEditCell: null,
  activeToolRadius: TOOLS.forest.radius,
  minimapRect: null,
  globeProj: null,
  alertIdx: 0,
  soundOn: localStorage.getItem("gaia-earth:sound") !== "off",
};

// Procedural Web Audio retro sound cues
const sound = (() => {
  let ac = null;
  function getCtx() {
    if (!uiState.soundOn) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }
  function playTone(freq, dur = 0.09, type = "triangle", gain = 0.05, slide = 0) {
    const a = getCtx();
    if (!a) return;
    const t = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  return {
    tool(ok, id) {
      if (!ok) {
        playTone(150, 0.12, "sawtooth", 0.04, -40);
        return;
      }
      if (id === "volcano") playTone(110, 0.24, "sawtooth", 0.06, -50);
      else if (id === "rain" || id === "ice") playTone(540, 0.14, "sine", 0.05, 160);
      else playTone(420, 0.09, "triangle", 0.05, 180);
    },
    alert() {
      playTone(620, 0.07, "square", 0.03, 0);
      setTimeout(() => playTone(780, 0.09, "square", 0.03, 0), 80);
    },
    victory() {
      [392, 493.88, 587.33, 783.99].forEach((f, idx) =>
        setTimeout(() => playTone(f, 0.2, "triangle", 0.05, 0), idx * 90)
      );
    },
    doom() {
      [260, 220, 174, 130].forEach((f, idx) =>
        setTimeout(() => playTone(f, 0.24, "sawtooth", 0.05, -20), idx * 120)
      );
    },
  };
})();

function initLandMask() {
  if (landMask) return landMask;
  if (window.EarthEngine && window.WORLD_GEOGRAPHY) {
    const c = window.EarthEngine.landCanvas(COLS, ROWS, { ocean: "#000000", land: "#ffffff" });
    const img = c.getContext("2d").getImageData(0, 0, COLS, ROWS);
    landMask = buildLandMaskFromPixels(img.data, COLS, ROWS);
  }
  return landMask;
}

function startScenario(scenarioId) {
  initLandMask();
  world = createWorld({ scenario: scenarioId, landMask });
  uiState.started = true;
  uiState.speed = 1;
  uiState.alertIdx = 0;
  uiState.globeLon = 20;
  uiState.globeLat = -15;
  $("probeCard").hidden = true;
  $("outcomeOverlay").hidden = true;
  $("startOverlay").hidden = true;
  syncSandboxBar();
  syncSpeedButtons();
  updateUI();
}

function buildOverlayButtons() {
  const bankA = $("overlayBankA");
  const bankB = $("overlayBankB");
  const groupA = ["terrain", "biomes", "cities", "life", "pollution"];
  const groupB = ["heat", "rainfall", "winds", "seaflow", "resources"];

  const makeBtn = (id, isB) => {
    const ov = OVERLAYS[id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `strip-btn${isB ? " bank-b" : ""}${uiState.overlay === id ? " active" : ""}`;
    btn.dataset.overlay = id;
    btn.textContent = ov.label;
    btn.addEventListener("click", () => {
      uiState.overlay = id;
      document.querySelectorAll("[data-overlay]").forEach((el) => {
        el.classList.toggle("active", el.dataset.overlay === id);
      });
      syncLegend();
      updateHeaderAndTitles();
    });
    return btn;
  };

  bankA.replaceChildren(...groupA.map((id) => makeBtn(id, false)));
  bankB.replaceChildren(...groupB.map((id) => makeBtn(id, true)));
}

function buildDomainDock() {
  const tabsEl = $("domainTabs");
  tabsEl.replaceChildren(
    ...DOMAINS.map((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = `domain-tab${uiState.domain === d.id ? " active" : ""}`;
      btn.dataset.domain = d.id;
      btn.style.borderBottomColor = d.accent;
      btn.textContent = d.label;
      btn.setAttribute("aria-selected", uiState.domain === d.id ? "true" : "false");
      btn.addEventListener("click", () => {
        uiState.domain = d.id;
        const firstTool = Object.values(TOOLS).find((t) => t.domain === d.id);
        if (firstTool) selectTool(firstTool.id);
        renderDomainTabs();
        renderToolButtons();
      });
      return btn;
    })
  );
  renderToolButtons();
}

function renderDomainTabs() {
  document.querySelectorAll(".domain-tab").forEach((el) => {
    const active = el.dataset.domain === uiState.domain;
    el.classList.toggle("active", active);
    el.setAttribute("aria-selected", active ? "true" : "false");
  });
}

function selectTool(toolId) {
  const t = TOOLS[toolId];
  if (!t) return;
  uiState.toolId = toolId;
  uiState.domain = t.domain;
  uiState.activeToolRadius = t.radius;
  renderDomainTabs();
  renderToolButtons();
  $("toolName").textContent = `${t.icon} ${t.name}${t.cost ? ` (${t.cost} Ω)` : " (Free)"}`;
  $("toolDesc").textContent = t.desc;
}

function renderToolButtons() {
  const wrap = $("toolButtons");
  const list = Object.values(TOOLS).filter((t) => t.domain === uiState.domain);
  wrap.replaceChildren(
    ...list.map((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tool-btn${uiState.toolId === t.id ? " active" : ""}`;
      btn.dataset.tool = t.id;
      btn.title = t.desc;

      const ico = document.createElement("span");
      ico.setAttribute("aria-hidden", "true");
      ico.textContent = t.icon;
      const lbl = document.createElement("span");
      lbl.textContent = t.name;
      const cost = document.createElement("span");
      cost.className = "t-cost";
      cost.textContent = t.cost > 0 ? `${t.cost}Ω` : "FREE";

      btn.append(ico, lbl, cost);
      btn.addEventListener("click", () => selectTool(t.id));
      return btn;
    })
  );
}

function buildScenarioCards() {
  const grid = $("scenarioGrid");
  grid.replaceChildren(
    ...Object.values(SCENARIOS).map((sc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scen-card${uiState.selectedScenario === sc.id ? " selected" : ""}`;
      btn.dataset.scen = sc.id;
      const title = document.createElement("strong");
      title.textContent = sc.name;
      const sub = document.createElement("span");
      sub.textContent = sc.subtitle;
      btn.append(title, sub);
      btn.addEventListener("click", () => {
        uiState.selectedScenario = sc.id;
        document.querySelectorAll(".scen-card").forEach((c) => {
          c.classList.toggle("selected", c.dataset.scen === sc.id);
        });
      });
      return btn;
    })
  );
}

function syncLegend() {
  const ov = OVERLAYS[uiState.overlay];
  const strip = $("legendStrip");
  strip.replaceChildren(
    ...ov.legend.map((item) => {
      const span = document.createElement("span");
      span.className = "legend-item";
      const sw = document.createElement("i");
      sw.className = "legend-swatch";
      sw.style.background = item.color;
      span.append(sw, document.createTextNode(item.text));
      return span;
    })
  );
}

function syncSpeedButtons() {
  document.querySelectorAll("[data-speed]").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.speed) === uiState.speed);
  });
}

function syncViewButtons() {
  document.querySelectorAll("[data-view]").forEach((btn) => {
    const active = btn.dataset.view === uiState.view;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  const hint = $("winHint");
  if (uiState.view === "map") {
    hint.textContent = "Click to apply tool · Shift-drag or right-click to focus Edit box";
  } else if (uiState.view === "edit") {
    hint.textContent = "Click tile to apply tool · Click corner minimap to jump";
  } else {
    hint.textContent = "Drag to spin Earth · Click hemisphere to probe or apply tool";
  }
}

function syncSandboxBar() {
  const bar = $("sandboxBar");
  const isSb = Boolean(world && world.scenario === "sandbox");
  bar.hidden = !isSb;
  if (!isSb) return;
  const cs = world.climateState;
  $("sbCo2").value = cs.co2;
  $("sbCo2Val").textContent = `${Math.round(cs.co2)}ppm`;
  $("sbSolar").value = cs.solar;
  $("sbSolarVal").textContent = `${cs.solar.toFixed(1)}%`;
  $("sbIce").value = cs.ice;
  $("sbIceVal").textContent = `${Math.round(cs.ice)}%`;
  $("sbCh4").value = cs.ch4;
  $("sbCh4Val").textContent = `${Math.round(cs.ch4)}ppb`;
  $("sbAer").value = cs.aerosols;
  $("sbAerVal").textContent = `${Math.round(cs.aerosols)}%`;
}

function updateHeaderAndTitles() {
  if (!world) return;
  const era = ERAS[world.eraIndex] || ERAS[0];
  const yr = Math.floor(world.year);
  $("hdrYear").textContent = `Year ${yr}`;
  $("hdrEra").textContent = era.name;
  const ov = OVERLAYS[uiState.overlay];
  const viewTag = uiState.view === "edit" ? " · Edit" : uiState.view === "globe" ? " · Globe" : "";
  $("winTitle").textContent = `${ov.title}${viewTag} : ${yr} · ${era.name}`;
}

let lastDisplayedAlert = "";

function updateUI() {
  if (!world) return;
  updateHeaderAndTitles();

  const { climate, stats, tippingPoints } = world;
  $("omegaVal").textContent = world.unlimitedOmega ? "∞" : `${Math.floor(world.omega)}`;
  $("omegaRate").textContent = world.unlimitedOmega ? "Sandbox Mode" : `+${world.omegaRate.toFixed(1)} Ω / yr`;

  // Alert ticker
  const activeAlert = world.alerts[uiState.alertIdx] || world.alerts[0];
  if (activeAlert) {
    const ab = $("alertBtn");
    ab.textContent = `${activeAlert.text} (${activeAlert.year})`;
    ab.className = `alert-btn${activeAlert.severity === "danger" ? " danger" : activeAlert.severity === "good" ? " good" : ""}`;
    if (activeAlert.text !== lastDisplayedAlert && uiState.started && world.tick > 1) {
      sound.alert();
      lastDisplayedAlert = activeAlert.text;
    }
  }

  // Gaia Health & Pop
  const gh = stats.gaiaHealth;
  $("gaiaVal").textContent = `${gh}%`;
  const gBar = $("gaiaBar");
  gBar.style.width = `${gh}%`;
  gBar.className = `meter-fill ${gh >= 65 ? "good" : gh >= 35 ? "warn" : "danger"}`;
  $("popVal").textContent = `${stats.populationB.toFixed(2)} B`;

  // Climate LCD readouts
  const tEl = $("mTemp");
  tEl.textContent = `${climate.tempAnomaly >= 0 ? "+" : ""}${climate.tempAnomaly.toFixed(1)}°C`;
  tEl.className = climate.tempAnomaly >= 2.2 ? "hot" : climate.tempAnomaly >= 1.5 ? "warm" : "cool";

  $("mCo2").textContent = `${Math.round(world.climateState.co2)} ppm`;
  $("mCo2").className = world.climateState.co2 >= 450 ? "hot" : world.climateState.co2 >= 360 ? "warm" : "cool";
  $("mSea").textContent = `${climate.seaLevel >= 0 ? "+" : ""}${climate.seaLevel.toFixed(2)} m`;
  $("mPh").textContent = climate.oceanPH.toFixed(2);
  $("mPh").className = climate.oceanPH < 7.98 ? "hot" : climate.oceanPH < 8.06 ? "warm" : "cool";
  $("mIce").textContent = `${Math.round(climate.iceLeft)}%`;
  $("mForce").textContent = `${climate.totalForcing >= 0 ? "+" : ""}${climate.totalForcing.toFixed(1)} W/m²`;

  // Biosphere & Exploitation bars
  $("vBio").textContent = `${Math.round(stats.biodiversity)}%`;
  $("bBio").style.width = `${clamp(stats.biodiversity, 0, 100)}%`;
  $("vRes").textContent = `${Math.round(stats.resourcesPct)}%`;
  $("bRes").style.width = `${clamp(stats.resourcesPct, 0, 100)}%`;
  $("vPol").textContent = `${Math.round(stats.pollutionPct)}%`;
  $("bPol").style.width = `${clamp(stats.pollutionPct, 0, 100)}%`;
  $("vClean").textContent = `${Math.round(stats.cleanShare)}%`;
  $("bClean").style.width = `${clamp(stats.cleanShare, 0, 100)}%`;

  // Tipping points
  const tpWrap = $("tippingList");
  tpWrap.replaceChildren(
    ...tippingPoints.map((tp) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tp-pill ${tp.status}`;
      btn.title = `${tp.name} (${tp.thresholdLabel}): ${tp.detail}`;
      const dot = document.createElement("span");
      dot.className = "tp-dot";
      const lbl = document.createElement("span");
      lbl.textContent = tp.shortName;
      btn.append(dot, lbl);
      btn.addEventListener("click", () => {
        const { tx, ty } = lonLatToTile(tp.lon, tp.lat);
        focusCoordinates(tx, ty, tp.lon, tp.lat);
        showProbe(probeTile(world, tx, ty));
      });
      return btn;
    })
  );

  // Check outcome modal
  if (world.outcome && $("outcomeOverlay").hidden) {
    uiState.speed = 0;
    syncSpeedButtons();
    $("outcomeTitle").textContent =
      world.outcome === "victory" ? "Mother Earth Saved · Victory!" : "Ecological Doom · Planetary Collapse";
    $("outcomeReason").textContent = world.outcomeReason;
    const statsGrid = $("outcomeStats");
    const items = [
      ["Final Year", `${Math.round(world.year)}`],
      ["Gaia Health", `${world.stats.gaiaHealth}%`],
      ["Warming ΔT", `${climate.tempAnomaly >= 0 ? "+" : ""}${climate.tempAnomaly.toFixed(2)}°C`],
      ["CO₂ Level", `${Math.round(world.climateState.co2)} ppm`],
      ["Population", `${world.stats.populationB.toFixed(2)} B`],
      ["Biodiversity", `${Math.round(world.stats.biodiversity)}%`],
    ];
    statsGrid.replaceChildren(
      ...items.map(([k, v]) => {
        const d = document.createElement("div");
        d.className = "eb-chip";
        const s = document.createElement("span");
        s.textContent = k;
        const b = document.createElement("strong");
        b.textContent = v;
        d.append(s, b);
        return d;
      })
    );
    $("outcomeOverlay").hidden = false;
    if (world.outcome === "victory") sound.victory();
    else sound.doom();
  }
}

function showProbe(probe) {
  if (!probe) return;
  const card = $("probeCard");
  card.hidden = false;
  $("probeTitle").textContent = probe.regionName;
  const ns = probe.lat >= 0 ? `${probe.lat.toFixed(1)}°N` : `${Math.abs(probe.lat).toFixed(1)}°S`;
  const ew = probe.lon >= 0 ? `${probe.lon.toFixed(1)}°E` : `${Math.abs(probe.lon).toFixed(1)}°W`;
  $("probeSub").textContent = `${ns}, ${ew} · ${probe.biomeName}${probe.sanctuary ? " · 🛡️ Sanctuary" : ""}`;

  const cells = [
    ["Local Temp", `${probe.localTempC.toFixed(1)}°C`],
    ["Polar Amp", `${probe.multiplier.toFixed(2)}×`],
    ["Albedo", `${Math.round(probe.localAlbedo * 100)}%`],
    ["Resources", `${probe.resourcesPct}%`],
    ["Pollution", `${probe.pollutionPct}%`],
    ["City Pop", probe.popMillions > 0 ? `${probe.popMillions}M (${probe.cleanPct}% clean)` : "Uninhabited"],
  ];
  $("probeGrid").replaceChildren(
    ...cells.map(([k, v]) => {
      const div = document.createElement("div");
      div.className = "probe-cell";
      const sp = document.createElement("span");
      sp.textContent = k;
      const b = document.createElement("b");
      b.textContent = v;
      div.append(sp, b);
      return div;
    })
  );
  $("probeNote").textContent = probe.note;
}

function focusCoordinates(tx, ty, lon = null, lat = null) {
  uiState.camX = wrapX(tx);
  uiState.camY = clamp(ty, Math.floor(EDIT_ROWS / 2), ROWS - Math.ceil(EDIT_ROWS / 2));
  if (lon === null || lat === null) {
    const ll = tileLonLat(tx, ty);
    lon = ll.lon;
    lat = ll.lat;
  }
  uiState.globeLon = -lon;
  uiState.globeLat = -lat;
}

function syncCanvasSize() {
  const stage = $("canvasStage");
  const rect = stage.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(200, Math.floor(rect.height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function canvasPointToTile(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  const y = ((clientY - rect.top) / rect.height) * canvas.height;

  if (uiState.view === "map") {
    const tx = wrapX(Math.floor((x / canvas.width) * COLS));
    const ty = clamp(Math.floor((y / canvas.height) * ROWS), 0, ROWS - 1);
    return { tx, ty, zone: "map" };
  }

  if (uiState.view === "edit") {
    const m = uiState.minimapRect;
    if (m && x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h) {
      const tx = wrapX(Math.floor(((x - m.x) / m.w) * COLS));
      const ty = clamp(Math.floor(((y - m.y) / m.h) * ROWS), 0, ROWS - 1);
      return { tx, ty, zone: "minimap" };
    }
    const startX = uiState.camX - Math.floor(EDIT_COLS / 2);
    const startY = clamp(uiState.camY - Math.floor(EDIT_ROWS / 2), 0, ROWS - EDIT_ROWS);
    const col = clamp(Math.floor((x / canvas.width) * EDIT_COLS), 0, EDIT_COLS - 1);
    const row = clamp(Math.floor((y / canvas.height) * EDIT_ROWS), 0, EDIT_ROWS - 1);
    return { tx: wrapX(startX + col), ty: startY + row, col, row, zone: "edit" };
  }

  if (uiState.view === "globe" && uiState.globeProj) {
    const ll = uiState.globeProj.invert([x, y]);
    if (!ll || !Number.isFinite(ll[0]) || !Number.isFinite(ll[1])) return null;
    const { tx, ty } = lonLatToTile(ll[0], ll[1]);
    return { tx, ty, zone: "globe" };
  }
  return null;
}

function handleCanvasAction(hit, isSecondary = false) {
  if (!hit || !world) return;
  if (hit.zone === "minimap" || isSecondary) {
    focusCoordinates(hit.tx, hit.ty);
    return;
  }
  const toolId = uiState.toolId;
  const res = applyTool(world, toolId, hit.tx, hit.ty);
  sound.tool(res.ok, toolId);
  if (toolId === "inspect" && res.probe) {
    showProbe(res.probe);
    $("toolDesc").textContent = `${res.probe.regionName}: ${res.probe.biomeName} · Local ΔT ${res.probe.localAnomaly >= 0 ? "+" : ""}${res.probe.localAnomaly.toFixed(1)}°C`;
  } else {
    $("toolDesc").textContent = res.message;
  }
  updateUI();
}

// Pointer controls (click/drag to paint or rotate globe)
const ptr = { down: false, dragged: false, startX: 0, startY: 0, lastX: 0, lastY: 0, button: 0, shift: false };

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener("pointerdown", (e) => {
  ptr.down = true;
  ptr.dragged = false;
  ptr.startX = e.clientX;
  ptr.startY = e.clientY;
  ptr.lastX = e.clientX;
  ptr.lastY = e.clientY;
  ptr.button = e.button;
  ptr.shift = e.shiftKey;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", (e) => {
  const hit = canvasPointToTile(e.clientX, e.clientY);
  if (hit && hit.zone === "edit") {
    uiState.hoverEditCell = { col: hit.col, row: hit.row };
    uiState.hoverTile = null;
  } else if (hit && hit.zone === "map") {
    uiState.hoverTile = { tx: hit.tx, ty: hit.ty };
    uiState.hoverEditCell = null;
  } else {
    uiState.hoverTile = null;
    uiState.hoverEditCell = null;
  }

  if (!ptr.down) return;
  const dx = e.clientX - ptr.lastX;
  const dy = e.clientY - ptr.lastY;
  if (Math.hypot(e.clientX - ptr.startX, e.clientY - ptr.startY) > 5) {
    ptr.dragged = true;
  }

  if (uiState.view === "globe") {
    uiState.globeLon += dx * 0.45;
    uiState.globeLat = clamp(uiState.globeLat - dy * 0.45, -80, 80);
  } else if ((ptr.shift || ptr.button === 2) && hit) {
    focusCoordinates(hit.tx, hit.ty);
  }
  ptr.lastX = e.clientX;
  ptr.lastY = e.clientY;
});

canvas.addEventListener("pointerup", (e) => {
  if (!ptr.down) return;
  ptr.down = false;
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
  const hit = canvasPointToTile(e.clientX, e.clientY);
  if (uiState.view === "globe" && ptr.dragged) return;
  if (ptr.button === 2 || ptr.shift) {
    handleCanvasAction(hit, true);
  } else {
    handleCanvasAction(hit, false);
  }
});

canvas.addEventListener("pointerleave", () => {
  uiState.hoverTile = null;
  uiState.hoverEditCell = null;
});

// Wire buttons & dialogs
document.querySelectorAll("[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    uiState.view = btn.dataset.view;
    syncViewButtons();
    updateHeaderAndTitles();
  });
});

document.querySelectorAll("[data-speed]").forEach((btn) => {
  btn.addEventListener("click", () => {
    uiState.speed = Number(btn.dataset.speed);
    syncSpeedButtons();
  });
});

$("alertBtn").addEventListener("click", () => {
  if (!world || !world.alerts.length) return;
  const al = world.alerts[uiState.alertIdx] || world.alerts[0];
  focusCoordinates(al.tx, al.ty);
  uiState.alertIdx = (uiState.alertIdx + 1) % world.alerts.length;
  updateUI();
});

$("probeClose").addEventListener("click", () => {
  $("probeCard").hidden = true;
});

$("btnStartGame").addEventListener("click", () => startScenario(uiState.selectedScenario));
$("btnNew").addEventListener("click", () => {
  $("startOverlay").hidden = false;
});
$("btnPlayAgain").addEventListener("click", () => {
  $("outcomeOverlay").hidden = true;
  $("startOverlay").hidden = false;
});
$("btnContinueSandbox").addEventListener("click", () => {
  if (!world) return;
  world.outcome = null;
  world.scenario = "sandbox";
  world.unlimitedOmega = true;
  world.omega = 999;
  $("outcomeOverlay").hidden = true;
  syncSandboxBar();
  updateUI();
});

$("btnGraphs").addEventListener("click", () => {
  if (!world) return;
  renderHistoryGraphs($("graphsCanvas"), world);
  const eb = world.energyBudget;
  const items = [
    ["Incoming Solar", `${eb.incomingSolar.toFixed(1)} W/m²`],
    ["Reflected Albedo", `${eb.reflectedSolar.toFixed(1)} W/m² (${Math.round(eb.albedo * 100)}%)`],
    ["Absorbed Solar", `${eb.absorbedSolar.toFixed(1)} W/m²`],
    ["Surface IR (σT⁴)", `${eb.surfaceIR.toFixed(1)} W/m²`],
    ["Greenhouse Back-Rad", `${eb.backRadiation.toFixed(1)} W/m²`],
    ["Outgoing IR", `${eb.outgoingIR.toFixed(1)} W/m²`],
    ["Net Imbalance", `${eb.netImbalance >= 0 ? "+" : ""}${eb.netImbalance.toFixed(2)} W/m²`],
    ["Equilibrium ΔT", `${world.climate.equilibriumTemp >= 0 ? "+" : ""}${world.climate.equilibriumTemp.toFixed(1)}°C`],
  ];
  $("energySummary").replaceChildren(
    ...items.map(([k, v]) => {
      const div = document.createElement("div");
      div.className = "eb-chip";
      const sp = document.createElement("span");
      sp.textContent = k;
      const b = document.createElement("strong");
      b.textContent = v;
      div.append(sp, b);
      return div;
    })
  );
  $("graphsOverlay").hidden = false;
});

$("btnGuide").addEventListener("click", () => {
  $("guideOverlay").hidden = false;
});

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.dataset.close;
    const modal = $(id);
    if (modal) modal.hidden = true;
  });
});

$("btnSound").addEventListener("click", () => {
  uiState.soundOn = !uiState.soundOn;
  localStorage.setItem("gaia-earth:sound", uiState.soundOn ? "on" : "off");
  $("btnSound").textContent = uiState.soundOn ? "Sound: On" : "Sound: Off";
  $("btnSound").setAttribute("aria-pressed", uiState.soundOn ? "true" : "false");
});

$("btnFullscreen").addEventListener("click", () => {
  if (!document.fullscreenElement) {
    $("app").requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.addEventListener("fullscreenchange", () => {
  const isFull = Boolean(document.fullscreenElement);
  $("btnFullscreen").setAttribute("aria-pressed", isFull ? "true" : "false");
  $("btnFullscreen").textContent = isFull ? "✕ Exit" : "⛶ Full";
  syncCanvasSize();
});

// Sandbox climate sliders
[
  ["sbCo2", "co2", "sbCo2Val", (v) => `${Math.round(v)}ppm`],
  ["sbSolar", "solar", "sbSolarVal", (v) => `${Number(v).toFixed(1)}%`],
  ["sbIce", "ice", "sbIceVal", (v) => `${Math.round(v)}%`],
  ["sbCh4", "ch4", "sbCh4Val", (v) => `${Math.round(v)}ppb`],
  ["sbAer", "aerosols", "sbAerVal", (v) => `${Math.round(v)}%`],
].forEach(([elId, key, lblId, fmt]) => {
  $(elId).addEventListener("input", (e) => {
    if (!world) return;
    setSandboxParam(world, key, e.target.value);
    $(lblId).textContent = fmt(world.climateState[key]);
    updateUI();
  });
});

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (e.key === "Escape") {
    ["graphsOverlay", "guideOverlay"].forEach((id) => {
      $(id).hidden = true;
    });
    $("probeCard").hidden = true;
    return;
  }
  if (!$("startOverlay").hidden) return;

  if (e.code === "Space") {
    e.preventDefault();
    uiState.speed = uiState.speed === 0 ? 1 : 0;
    syncSpeedButtons();
  } else if (e.key === "1") { uiState.speed = 1; syncSpeedButtons(); }
  else if (e.key === "2") { uiState.speed = 2; syncSpeedButtons(); }
  else if (e.key === "3") { uiState.speed = 5; syncSpeedButtons(); }
  else if (e.key.toLowerCase() === "m") { uiState.view = "map"; syncViewButtons(); updateHeaderAndTitles(); }
  else if (e.key.toLowerCase() === "e") { uiState.view = "edit"; syncViewButtons(); updateHeaderAndTitles(); }
  else if (e.key.toLowerCase() === "g") { uiState.view = "globe"; syncViewButtons(); updateHeaderAndTitles(); }
  else if (e.key === "ArrowLeft") {
    e.preventDefault();
    if (uiState.view === "globe") uiState.globeLon -= 12;
    else focusCoordinates(uiState.camX - 3, uiState.camY);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    if (uiState.view === "globe") uiState.globeLon += 12;
    else focusCoordinates(uiState.camX + 3, uiState.camY);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (uiState.view === "globe") uiState.globeLat = clamp(uiState.globeLat + 10, -80, 80);
    else focusCoordinates(uiState.camX, uiState.camY - 2);
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (uiState.view === "globe") uiState.globeLat = clamp(uiState.globeLat - 10, -80, 80);
    else focusCoordinates(uiState.camX, uiState.camY + 2);
  } else if (e.key === "Enter" && document.activeElement === canvas) {
    e.preventDefault();
    handleCanvasAction({ tx: uiState.camX, ty: uiState.camY, zone: uiState.view }, false);
  }
});

// Boot & Main Loop
initLandMask();
buildOverlayButtons();
buildDomainDock();
buildScenarioCards();
selectTool("forest");
syncLegend();
syncViewButtons();
syncSpeedButtons();
$("btnSound").textContent = uiState.soundOn ? "Sound: On" : "Sound: Off";
$("btnSound").setAttribute("aria-pressed", uiState.soundOn ? "true" : "false");

// Create background preview world behind start dialog
world = createWorld({ scenario: "classic", landMask });
renderSplashGlobe($("splashCanvas"), world.isLand);
updateUI();

let lastTs = performance.now();
let simAccum = 0;
let uiAccum = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) {
    lastTs = now;
    return;
  }

  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  uiState.animTime += dt;

  if (uiState.started && uiState.speed > 0 && world && !world.outcome) {
    // At 1x speed: 1 year ≈ 1.4 seconds (0.25yr steps every 0.35s)
    const stepInterval = 0.35 / uiState.speed;
    simAccum += dt;
    let steps = 0;
    while (simAccum >= stepInterval && steps < 4) {
      stepWorld(world, 0.25);
      simAccum -= stepInterval;
      steps += 1;
    }
    uiAccum += dt;
    if (steps > 0 && uiAccum >= 0.2) {
      uiAccum = 0;
      updateUI();
      if (world.scenario === "sandbox") syncSandboxBar();
      if (!$("graphsOverlay").hidden) {
        renderHistoryGraphs($("graphsCanvas"), world);
      }
    }
  }

  syncCanvasSize();
  if (world) {
    if (uiState.view === "map") {
      renderGlobalMap(ctx, canvas.width, canvas.height, world, uiState);
    } else if (uiState.view === "edit") {
      const info = renderEditView(ctx, canvas.width, canvas.height, world, uiState);
      uiState.minimapRect = info ? info.minimapRect : null;
    } else {
      uiState.globeProj = renderGlobeView(ctx, canvas.width, canvas.height, world, uiState);
    }
  }
}

window.addEventListener("resize", syncCanvasSize);
requestAnimationFrame(frame);
