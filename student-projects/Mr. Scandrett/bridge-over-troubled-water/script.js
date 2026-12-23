import Core from "../../../assets/js/lessons/bridge-lab-core.js";
import Materials from "../../../assets/js/lessons/bridge-materials.js";
import AudioFX from "../../../assets/js/lessons/bridge-audio.js";

const STORAGE_KEY = "botw_arcade_v1";
const {
  LEFT_ANCHOR_ID, RIGHT_ANCHOR_ID, DECK_Y, BUILD_ZONE, GRID,
  ROAD_FAILURE_SAG, ROAD_FAILURE_SLOPE, VERLET_DAMPING, MATERIALS, REQUIRED_TRIANGLES,
  CAMPAIGN_LEVELS, nodeMapFrom, distance, clamp, computeCost, findRoadPath,
  getVehiclePositions
} = Core;

const FAILURE_MESSAGES = {
  strain: "A member stretched or compressed past its breaking limit. Shorten the panel or upgrade the weak member to steel/cable.",
  sag: "The deck deflected too far below its built line. Drop joints underneath and triangulate the span.",
  slope: "The deck tilted too sharply for the rescue vehicle. Rigid triangles stop the road from whipping or dipping."
};

const TOOL_COPY = {
  move: "Move tool: drag any free joint to flatten the deck or deepen your truss.",
  road: "Road ($120/m · max 4.4 m): click grid points to lay the driveable deck from bank to bank.",
  wood: "Wood ($55/m · max 4.9 m): affordable struts for short triangles and braces.",
  steel: "Steel ($90/m · max 6.7 m): stiff beams that resist both compression and tension.",
  cable: "Cable ($35/m · max 8.4 m): cheapest tension line — goes slack if squeezed in compression!",
  delete: "Delete tool: click any member or non-anchor joint to remove it and refund its cost."
};

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { stars: {}, bestCost: {}, bestScore: {} };
  } catch {
    return { stars: {}, bestCost: {}, bestScore: {} };
  }
}

function saveProgress(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Private browsing or disabled storage.
  }
}

const el = {
  cabinet: document.getElementById("cabinet"),
  stage: document.getElementById("stage"),
  svg: document.getElementById("bridge-svg"),
  windLayer: document.getElementById("bridge-wind-layer"),
  pierLayer: document.getElementById("bridge-pier-layer"),
  reactionLayer: document.getElementById("bridge-reaction-layer"),
  memberLayer: document.getElementById("bridge-member-layer"),
  nodeLayer: document.getElementById("bridge-node-layer"),
  previewLayer: document.getElementById("bridge-preview-layer"),
  selectionLayer: document.getElementById("bridge-selection-layer"),
  vehicleLayer: document.getElementById("bridge-vehicle-layer"),
  fxLayer: document.getElementById("bridge-fx-layer"),
  modeCampaignBtn: document.getElementById("modeCampaignBtn"),
  modeSandboxBtn: document.getElementById("modeSandboxBtn"),
  starsPill: document.getElementById("starsPill"),
  starsVal: document.getElementById("starsVal"),
  budgetPill: document.getElementById("budgetPill"),
  budgetVal: document.getElementById("budgetVal"),
  riskPill: document.getElementById("riskPill"),
  riskVal: document.getElementById("riskVal"),
  trisPill: document.getElementById("trisPill"),
  trisVal: document.getElementById("trisVal"),
  levelsBtn: document.getElementById("levelsBtn"),
  blueprintBtn: document.getElementById("blueprintBtn"),
  soundBtn: document.getElementById("soundBtn"),
  fullscreenBtn: document.getElementById("fullscreenBtn"),
  levelBadgeTitle: document.getElementById("levelBadgeTitle"),
  levelBadgeMeta: document.getElementById("levelBadgeMeta"),
  levelOverlay: document.getElementById("levelOverlay"),
  totalStarsSub: document.getElementById("totalStarsSub"),
  levelGrid: document.getElementById("levelGrid"),
  playLevelBtn: document.getElementById("playLevelBtn"),
  openSandboxBtn: document.getElementById("openSandboxBtn"),
  winOverlay: document.getElementById("winOverlay"),
  winStarsBadge: document.getElementById("winStarsBadge"),
  winLevelSub: document.getElementById("winLevelSub"),
  winTitle: document.getElementById("winTitle"),
  winBreakdown: document.getElementById("winBreakdown"),
  winTip: document.getElementById("winTip"),
  nextLevelBtn: document.getElementById("nextLevelBtn"),
  optimizeBtn: document.getElementById("optimizeBtn"),
  winLevelsBtn: document.getElementById("winLevelsBtn"),
  failOverlay: document.getElementById("failOverlay"),
  failBadge: document.getElementById("failBadge"),
  failLevelSub: document.getElementById("failLevelSub"),
  failTitle: document.getElementById("failTitle"),
  failDesc: document.getElementById("failDesc"),
  failEditBtn: document.getElementById("failEditBtn"),
  failRetryBtn: document.getElementById("failRetryBtn"),
  failHintBtn: document.getElementById("failHintBtn"),
  sandboxBar: document.getElementById("sandboxBar"),
  sbLoad: document.getElementById("sbLoad"),
  sbLoadVal: document.getElementById("sbLoadVal"),
  sbWind: document.getElementById("sbWind"),
  sbWindVal: document.getElementById("sbWindVal"),
  sbPierBtn: document.getElementById("sbPierBtn"),
  sbVehiclesBtn: document.getElementById("sbVehiclesBtn"),
  testBtn: document.getElementById("testBtn"),
  editBtn: document.getElementById("editBtn"),
  undoBtn: document.getElementById("undoBtn"),
  exampleBtn: document.getElementById("exampleBtn"),
  resetBtn: document.getElementById("resetBtn"),
  statusLine: document.getElementById("statusLine")
};

let progress = loadProgress();
let mode = "campaign";
let selectedLevelIndex = 0;
let activeLevel = CAMPAIGN_LEVELS[0];
let sandboxOpts = {
  id: "sandbox",
  number: 0,
  name: "Sandbox Crossing",
  targetLoad: 105,
  budget: 14000,
  parCost: 4800,
  windAmplitude: 0,
  vehicleCount: 1,
  vehicleGap: 0.44,
  hasPier: false,
  pierNode: { x: 390, y: 244 },
  createStarter: () => CAMPAIGN_LEVELS[0].createStarter(),
  createExample: () => CAMPAIGN_LEVELS[0].createExample()
};

let bridgeState = cloneState(activeLevel.createStarter());
let selectedTool = "road";
let selectedNodeId = null;
let hoverPoint = null;
let hoverNodeId = null;
let hoverMemberId = null;
let dragState = null;
let suppressClick = false;
let history = [];
let testSpeed = 1;
let animId = 0;
let fxRaf = 0;
let fxParticles = [];
let lastFailedSpot = null;
let editNotice = "";
let testState = emptyTest();

function cloneState(s) {
  return {
    nodes: s.nodes.map((n) => ({ ...n })),
    members: s.members.map((m) => ({ ...m })),
    nextNodeId: s.nextNodeId,
    nextMemberId: s.nextMemberId
  };
}

function emptyTest() {
  return {
    running: false,
    finished: false,
    result: "edit",
    progress: 0,
    path: null,
    simNodes: null,
    memberStress: new Map(),
    maxStrain: 0,
    maxSag: 0,
    maxSlope: 0,
    collapsing: false,
    collapseFrames: 0,
    collapseReason: null,
    reactionForces: { left: 0, right: 0 },
    elapsedMs: 0,
    run: null,
    tickBudget: 0
  };
}

function currentConfig() {
  return mode === "sandbox" ? sandboxOpts : activeLevel;
}

function fmtMoney(v) {
  return "$" + Math.round(v).toLocaleString();
}

function isBuildTool(t) {
  return t === "road" || t === "wood" || t === "steel" || t === "cable";
}

function nodeById(id) {
  return bridgeState.nodes.find((n) => n.id === id) || null;
}

function memberBetween(a, b) {
  return bridgeState.members.find((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a)) || null;
}

function totalStarsEarned() {
  return CAMPAIGN_LEVELS.reduce((sum, lvl) => sum + (progress.stars[lvl.id] || 0), 0);
}

function hideOutcomeOverlays() {
  el.winOverlay.hidden = true;
  el.failOverlay.hidden = true;
}

function stopAnim() {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = 0;
  }
}

function clearTest() {
  stopAnim();
  testState = emptyTest();
  fxParticles = [];
  el.fxLayer.innerHTML = "";
  el.editBtn.hidden = true;
  el.testBtn.textContent = "▶ Run Test";
  hideOutcomeOverlays();
}

function commitIfChanged(before) {
  if (JSON.stringify(before) === JSON.stringify(cloneState(bridgeState))) return;
  history.push(before);
  if (history.length > 35) history.shift();
  el.undoBtn.disabled = false;
}

function renderLevelGrid() {
  el.totalStarsSub.textContent = `${totalStarsEarned()} / ${CAMPAIGN_LEVELS.length * 3} Stars Earned`;
  el.levelGrid.innerHTML = CAMPAIGN_LEVELS.map((lvl, idx) => {
    const s = progress.stars[lvl.id] || 0;
    const starStr = "★".repeat(s) + "☆".repeat(3 - s);
    const best = progress.bestCost[lvl.id];
    const badges = [];
    badges.push(`${lvl.targetLoad} kN`);
    if (lvl.windAmplitude > 0) badges.push("Wind");
    if (lvl.hasPier) badges.push("Pier");
    if (lvl.vehicleCount > 1) badges.push("×2");
    return `<button type="button" class="level-tile ${idx === selectedLevelIndex ? "is-selected" : ""}" data-level-idx="${idx}">
      <div class="level-tile-head"><span>Level ${lvl.number}</span><span class="level-tile-stars">${starStr}</span></div>
      <strong>${lvl.name}</strong>
      <small>${badges.join(" · ")} · Budget ${fmtMoney(lvl.budget)}${best ? ` · Best ${fmtMoney(best)}` : ""}</small>
    </button>`;
  }).join("");
}

function loadLevel(idx, keepOverlayClosed = true) {
  mode = "campaign";
  selectedLevelIndex = clamp(0, idx, CAMPAIGN_LEVELS.length - 1);
  activeLevel = CAMPAIGN_LEVELS[selectedLevelIndex];
  el.modeCampaignBtn.setAttribute("aria-pressed", "true");
  el.modeSandboxBtn.setAttribute("aria-pressed", "false");
  el.sandboxBar.hidden = true;
  history = [];
  selectedNodeId = null;
  lastFailedSpot = null;
  editNotice = "";
  clearTest();
  bridgeState = cloneState(activeLevel.createStarter());
  if (keepOverlayClosed) el.levelOverlay.hidden = true;
  el.undoBtn.disabled = true;
  renderEnvironment();
  render();
  updateHUD();
}

function enterSandbox() {
  mode = "sandbox";
  el.modeCampaignBtn.setAttribute("aria-pressed", "false");
  el.modeSandboxBtn.setAttribute("aria-pressed", "true");
  el.sandboxBar.hidden = false;
  el.levelOverlay.hidden = true;
  history = [];
  selectedNodeId = null;
  lastFailedSpot = null;
  editNotice = "";
  clearTest();
  bridgeState = cloneState(sandboxOpts.createStarter());
  syncSandboxPier();
  el.undoBtn.disabled = true;
  renderEnvironment();
  render();
  updateHUD();
}

function syncSandboxPier() {
  if (mode !== "sandbox") return;
  const existing = bridgeState.nodes.find((n) => n.fixed && n.x === 390 && n.y === 244);
  if (sandboxOpts.hasPier && !existing) {
    bridgeState.nodes.push({ id: bridgeState.nextNodeId++, x: 390, y: 244, fixed: true });
  } else if (!sandboxOpts.hasPier && existing) {
    bridgeState.nodes = bridgeState.nodes.filter((n) => n.id !== existing.id);
    bridgeState.members = bridgeState.members.filter((m) => m.a !== existing.id && m.b !== existing.id);
  }
}

function renderEnvironment() {
  const cfg = currentConfig();
  if (cfg.hasPier) {
    el.pierLayer.innerHTML = `
      <rect x="372" y="244" width="36" height="90" fill="url(#bridgePierStone)" stroke="#3f463d" stroke-width="1"/>
      <rect x="366" y="240" width="48" height="8" rx="1.5" fill="#b4b4a4" stroke="#3f463d" stroke-width="1"/>
      <path d="M372 268h36M372 288h36M372 308h36" stroke="#4f564c" stroke-width="0.8" opacity="0.55"/>
    `;
  } else {
    el.pierLayer.innerHTML = "";
  }
  if (cfg.windAmplitude > 0) {
    const rows = [78, 114, 148, 198, 232];
    el.windLayer.innerHTML = rows.map((y, i) => `
      <line class="wind-streak ${i % 2 ? "slow" : ""}" x1="${180 + i * 70}" y1="${y}" x2="${255 + i * 70}" y2="${y}" style="animation-delay:${(-i * 0.45).toFixed(2)}s"/>
    `).join("");
  } else {
    el.windLayer.innerHTML = "";
  }
}

function stressStyle(member, stress) {
  const mat = MATERIALS[member.type];
  const base = { stroke: mat.color, width: mat.width, className: "bridge-member", opacity: "0.96" };
  if (!stress || stress.mode === "slack") return base;
  let ratio = stress.ratio;
  if (testState.collapsing) ratio = Math.max(ratio, Math.min(1.35, (testState.collapseFrames / 36) * 1.45));
  if (ratio < 0.08) return base;
  const k = clamp(0, ratio, 1.3);
  const light = stress.mode === "tension" ? (84 - k * 38) : (88 - k * 46);
  const stroke = stress.mode === "tension"
    ? `hsl(209 100% ${light.toFixed(1)}%)`
    : `hsl(5 94% ${light.toFixed(1)}%)`;
  return {
    stroke,
    width: (mat.width * (1 + Math.min(0.55, k * 0.34))).toFixed(2),
    className: "bridge-member bridge-member--active",
    opacity: (0.86 + Math.min(0.14, k * 0.1)).toFixed(2)
  };
}

function computeReactions(path, nodes, progressVal) {
  const cfg = currentConfig();
  if (!path || path.length < 2) return { left: 0, right: 0 };
  const lookup = nodeMapFrom(nodes);
  const left = lookup.get(LEFT_ANCHOR_ID);
  const right = lookup.get(RIGHT_ANCHOR_ID);
  const vehicles = getVehiclePositions(path, nodes, progressVal, cfg);
  if (!left || !right || !vehicles.length) {
    return { left: cfg.targetLoad * 0.5, right: cfg.targetLoad * 0.5 };
  }
  const span = Math.max(1, right.x - left.x);
  const dead = cfg.targetLoad * 0.18;
  let rL = dead * 0.5;
  let rR = dead * 0.5;
  vehicles.forEach((v) => {
    const t = clamp(0, (v.x - left.x) / span, 1);
    rL += cfg.targetLoad * 0.82 * (1 - t);
    rR += cfg.targetLoad * 0.82 * t;
  });
  return { left: rL, right: rR };
}

function reactionArrow(anchor, force, side) {
  const capped = Math.min(force, 260);
  const height = 18 + capped * 0.36;
  const width = 10 + Math.min(10, capped * 0.04);
  const tipY = anchor.y - height;
  const baseY = anchor.y + 16;
  const dir = side === "left" ? -1 : 1;
  return `<g class="bridge-reaction-vector" aria-hidden="true">
    <path d="M${anchor.x} ${baseY}L${anchor.x} ${tipY + 14}" stroke-width="3" stroke-linecap="round"/>
    <path d="M${anchor.x - width * 0.5} ${tipY + 15}L${anchor.x} ${tipY}L${anchor.x + width * 0.5} ${tipY + 15}Z"/>
    <text x="${anchor.x + dir * 18}" y="${tipY - 6}" text-anchor="${side === "left" ? "end" : "start"}">${Math.round(force)} kN</text>
  </g>`;
}

function renderVehicles(displayNodes) {
  const cfg = currentConfig();
  const testing = testState.running || testState.finished;
  const path = testing ? testState.path : findRoadPath(bridgeState, bridgeState.nodes);
  let list = [];
  if (testing && path) {
    list = getVehiclePositions(path, displayNodes, testState.progress, cfg);
  } else {
    list = [{ x: 120, y: DECK_Y, angle: 0, index: 0 }];
  }
  el.vehicleLayer.innerHTML = list.map((v) => {
    const bounce = testState.running ? Math.sin(testState.elapsedMs / 160 + v.index * 1.4) * Math.min(1.2, 0.3 + testState.maxSag * 0.025) : 0;
    const x = v.x;
    const y = v.y - 14 + bounce;
    const deg = (v.angle * 180) / Math.PI;
    const rot = ((x - 120) / 6.4) * 180 / Math.PI;
    const px1 = x - 24 * Math.cos(v.angle) + 16 * Math.sin(v.angle);
    const py1 = y - 24 * Math.sin(v.angle) - 16 * Math.cos(v.angle);
    const px2 = x + 9 * Math.cos(v.angle) + 16 * Math.sin(v.angle);
    const py2 = y + 9 * Math.sin(v.angle) - 16 * Math.cos(v.angle);
    return `<g class="bridge-puppet-strings" aria-hidden="true">
      <path class="bridge-puppet-string-shadow" d="M${(px1 - 5.5).toFixed(1)} 12L${(px1 + 0.5).toFixed(1)} ${py1.toFixed(1)}" fill="none"/>
      <path class="bridge-puppet-string" d="M${(px1 - 6).toFixed(1)} 12L${px1.toFixed(1)} ${py1.toFixed(1)}" fill="none"/>
      <path class="bridge-puppet-string-shadow" d="M${(px2 - 5.5).toFixed(1)} 12L${(px2 + 0.5).toFixed(1)} ${py2.toFixed(1)}" fill="none"/>
      <path class="bridge-puppet-string" d="M${(px2 - 6).toFixed(1)} 12L${px2.toFixed(1)} ${py2.toFixed(1)}" fill="none"/>
    </g>
    <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})">
      <ellipse class="bridge-vehicle-contact" cx="1" cy="16" rx="30" ry="1.5" fill="#24362d" opacity=".35" />
      <g class="bridge-puppet-skin" filter="url(#bridgePuppetShadow)">
        <image href="./assets/ambulance-miniature.webp" x="-36" y="-20" width="72" height="36" />
        <g class="bridge-wheel" transform="rotate(${rot.toFixed(1)} -18.6 9.8)">
          <image href="./assets/ambulance-miniature.webp" x="-36" y="-20" width="72" height="36" clip-path="url(#bridgeRearHub)" />
        </g>
        <g class="bridge-wheel" transform="rotate(${rot.toFixed(1)} 20.4 9.8)">
          <image href="./assets/ambulance-miniature.webp" x="-36" y="-20" width="72" height="36" clip-path="url(#bridgeFrontHub)" />
        </g>
      </g>
      <g class="bridge-vehicle-plan" fill="none" stroke="#d1e5dc" stroke-width=".9">
        <path d="M-32 7V-12Q-32-17-27-17H9L21-7H30V7H26M-12 7H13M-31 7H-26M7-15V-6H19M-23-12H-12V-6H-23ZM-17-3V4M-20 .5H-14" />
        <circle cx="-19" cy="9" r="6"/><circle cx="20" cy="9" r="6"/>
      </g>
    </g>`;
  }).join("");
}

function renderPreview(lookup) {
  if (testState.running || testState.finished) {
    el.previewLayer.innerHTML = "";
    return;
  }
  const out = [];
  if (selectedTool === "delete") {
    if (hoverMemberId != null) {
      const m = bridgeState.members.find((item) => item.id === hoverMemberId);
      if (m) {
        const a = lookup.get(m.a), b = lookup.get(m.b);
        if (a && b) {
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          out.push(`<line class="bridge-delete-hover" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`);
          out.push(`<rect x="${mx - 28}" y="${my - 22}" width="56" height="16" rx="4" fill="#991b1b" opacity="0.92"/>`);
          out.push(`<text x="${mx}" y="${my - 11}" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="700">-${fmtMoney(Core.memberCost(bridgeState, m))}</text>`);
        }
      }
    } else if (hoverNodeId != null) {
      const n = lookup.get(hoverNodeId);
      if (n && !n.fixed) {
        out.push(`<circle cx="${n.x}" cy="${n.y}" r="11" fill="#ef4444" fill-opacity="0.22" stroke="#ef4444" stroke-width="2"/>`);
      }
    }
    el.previewLayer.innerHTML = out.join("");
    return;
  }
  if (!isBuildTool(selectedTool) || !hoverPoint || !inBuildZone(hoverPoint)) {
    el.previewLayer.innerHTML = "";
    return;
  }
  const tgt = hoverNodeId != null ? lookup.get(hoverNodeId) : null;
  const snap = tgt ? { x: tgt.x, y: tgt.y } : snapPoint(hoverPoint);
  out.push(`<circle cx="${snap.x}" cy="${snap.y}" r="5" fill="#38bdf8" fill-opacity="0.4" stroke="#fff" stroke-width="1.2"/>`);
  if (selectedNodeId != null) {
    const o = lookup.get(selectedNodeId);
    if (o && (Math.abs(o.x - snap.x) > 1 || Math.abs(o.y - snap.y) > 1)) {
      const len = distance(o, snap);
      const tooLong = Core.memberTooLong(selectedTool, len);
      const mText = Core.toMeters(len).toFixed(1);
      const cText = fmtMoney(Core.toMeters(len) * MATERIALS[selectedTool].cost);
      const label = tooLong ? `${mText} m (max ${Core.toMeters(MATERIALS[selectedTool].maxLength).toFixed(1)})` : `${mText} m · ${cText}`;
      const mx = (o.x + snap.x) / 2, my = (o.y + snap.y) / 2;
      const w = tooLong ? 98 : 80;
      out.push(`<line x1="${o.x}" y1="${o.y}" x2="${snap.x}" y2="${snap.y}" stroke="${tooLong ? "#ef4444" : (selectedTool === "cable" ? "#38bdf8" : "#22c55e")}" stroke-width="4" stroke-dasharray="6 4" stroke-linecap="round"/>`);
      out.push(`<rect x="${mx - w / 2}" y="${my - 23}" width="${w}" height="16" rx="4" fill="${tooLong ? "#991b1b" : "#142d2d"}" opacity="0.92"/>`);
      out.push(`<text x="${mx}" y="${my - 12}" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="700">${label}</text>`);
    }
  }
  el.previewLayer.innerHTML = out.join("");
}

function spawnFx(type, x, y) {
  if (type === "collapse") {
    for (let i = 0; i < 18; i += 1) {
      fxParticles.push({ x, y, vx: (Math.random() - 0.5) * 4.8, vy: -1.6 - Math.random() * 3.4, life: 44 + Math.random() * 20, maxLife: 64, size: 2.6 + Math.random() * 3, color: i % 3 === 0 ? "#fde68a" : (i % 3 === 1 ? "#b18b58" : "#e24a3b"), g: 0.14 });
    }
    for (let i = 0; i < 16; i += 1) {
      fxParticles.push({ x: 220 + Math.random() * 340, y: 268 + Math.random() * 14, vx: (Math.random() - 0.5) * 3.6, vy: -2.5 - Math.random() * 3.6, life: 36 + Math.random() * 18, maxLife: 54, size: 3 + Math.random() * 4, color: i % 2 === 0 ? "#e0f7ff" : "#7dd3fc", g: 0.18 });
    }
  } else if (type === "win") {
    const pal = ["#22c55e", "#f59e0b", "#38bdf8", "#fb7185", "#fef08a"];
    for (let i = 0; i < 42; i += 1) {
      fxParticles.push({ x: 615 + (Math.random() - 0.5) * 90, y: 135 + (Math.random() - 0.5) * 45, vx: (Math.random() - 0.5) * 5.6, vy: -2.8 - Math.random() * 3.8, life: 64 + Math.random() * 28, maxLife: 92, size: 3 + Math.random() * 3.2, color: pal[i % pal.length], g: 0.08 });
    }
  }
  if (!fxRaf) fxRaf = requestAnimationFrame(stepFx);
}

function stepFx() {
  fxRaf = 0;
  fxParticles = fxParticles.filter((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.g;
    p.life -= 1;
    return p.life > 0;
  });
  const out = fxParticles.map((p) => {
    const op = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.5))).toFixed(2);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.size.toFixed(1)}" fill="${p.color}" opacity="${op}"/>`;
  });
  if (lastFailedSpot && !testState.running) {
    const { x, y, label } = lastFailedSpot;
    out.push(`<circle class="bridge-fail-ring" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12"/>`);
    out.push(`<rect x="${(x - 42).toFixed(1)}" y="${Math.max(16, y - 34).toFixed(1)}" width="84" height="16" rx="4" fill="#991b1b" opacity="0.92"/>`);
    out.push(`<text x="${x.toFixed(1)}" y="${Math.max(27, y - 23).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="800">${label}</text>`);
  }
  el.fxLayer.innerHTML = out.join("");
  if (fxParticles.length) fxRaf = requestAnimationFrame(stepFx);
}

function render() {
  const displayNodes = (testState.running || testState.finished) && testState.simNodes ? testState.simNodes : bridgeState.nodes;
  const lookup = nodeMapFrom(displayNodes);
  const stressMap = (testState.running || testState.finished) ? testState.memberStress : new Map();
  const idleIds = testState.finished && testState.run
    ? new Set(Core.idleMembers(bridgeState, testState.run.peakRatios).map((m) => m.id))
    : new Set();

  el.memberLayer.innerHTML = bridgeState.members.map((m) => {
    const a = lookup.get(m.a), b = lookup.get(m.b);
    const style = stressStyle(m, stressMap.get(m.id));
    let html = Materials.member(m, a, b, style, stressMap.get(m.id));
    if (idleIds.has(m.id)) {
      html += `<line class="bridge-idle-ring" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;
    }
    return html;
  }).join("");

  el.nodeLayer.innerHTML = displayNodes.map(Materials.node).join("");

  if (!testState.running && !testState.finished && selectedNodeId != null) {
    const sel = lookup.get(selectedNodeId);
    el.selectionLayer.innerHTML = sel
      ? `<circle cx="${sel.x.toFixed(1)}" cy="${sel.y.toFixed(1)}" r="13" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="5 4"/>`
      : "";
  } else {
    el.selectionLayer.innerHTML = "";
  }

  const left = lookup.get(LEFT_ANCHOR_ID), right = lookup.get(RIGHT_ANCHOR_ID);
  const cfg = currentConfig();
  const forces = (testState.running || testState.finished) ? testState.reactionForces : { left: cfg.targetLoad * 0.5, right: cfg.targetLoad * 0.5 };
  el.reactionLayer.innerHTML = left && right ? reactionArrow(left, forces.left, "left") + reactionArrow(right, forces.right, "right") : "";

  renderPreview(lookup);
  renderVehicles(displayNodes);
  stepFx();
}

function updateHUD() {
  const cfg = currentConfig();
  const cost = computeCost(bridgeState);
  const path = findRoadPath(bridgeState, bridgeState.nodes);
  const bracing = Core.bracingTriangles(bridgeState);
  const tested = testState.running || testState.finished;
  const risk = tested ? Math.max(testState.maxStrain, testState.maxSag / ROAD_FAILURE_SAG, testState.maxSlope / ROAD_FAILURE_SLOPE) : 0;

  el.levelBadgeTitle.textContent = mode === "sandbox" ? "Sandbox Mode" : `${cfg.number} · ${cfg.name}`;
  el.levelBadgeMeta.textContent = `${cfg.targetLoad} kN · Par ${fmtMoney(cfg.parCost)}${cfg.windAmplitude > 0 ? " · Wind" : ""}${cfg.vehicleCount > 1 ? " · ×2" : ""}`;

  el.starsVal.textContent = `${totalStarsEarned()} / ${CAMPAIGN_LEVELS.length * 3}`;
  el.budgetVal.textContent = `${fmtMoney(cost)} / ${fmtMoney(cfg.budget)}`;
  el.budgetPill.classList.toggle("is-over", cost > cfg.budget);
  el.budgetPill.classList.toggle("is-good", cost > 0 && cost <= cfg.parCost);
  el.riskVal.textContent = tested ? `${Math.round(Math.min(risk, 1.5) * 100)}%` : "—";
  el.riskPill.classList.toggle("is-over", tested && risk > 1);
  el.riskPill.classList.toggle("is-warn", tested && risk > 0.78 && risk <= 1);
  el.riskPill.classList.toggle("is-good", tested && risk <= 0.78);
  el.trisVal.textContent = `${Math.min(bracing.length, REQUIRED_TRIANGLES)} / ${REQUIRED_TRIANGLES}`;
  el.trisPill.classList.toggle("is-good", bracing.length >= REQUIRED_TRIANGLES);
  el.undoBtn.disabled = history.length === 0 || testState.running;

  if (editNotice) {
    el.statusLine.textContent = editNotice;
  } else if (testState.running) {
    const total = (testState.run && testState.run.finishProgress) || 1;
    const pct = Math.round(Math.min(1, testState.progress / total) * 100);
    el.statusLine.textContent = `Testing (${pct}%) — Blue = Tension · Red = Compression · Green = Support Reaction`;
  } else if (!path) {
    el.statusLine.textContent = "Gap not connected. Use the Road tool to connect the start bank to the clinic bank.";
  } else {
    el.statusLine.textContent = TOOL_COPY[selectedTool];
  }
}

function runTest() {
  if (testState.running) return;
  const cfg = currentConfig();
  const path = findRoadPath(bridgeState, bridgeState.nodes);
  if (!path) {
    editNotice = "Road is broken! Connect a continuous Road path from the start bank to the clinic bank first.";
    AudioFX.error();
    updateHUD();
    return;
  }
  editNotice = "";
  lastFailedSpot = null;
  clearTest();
  selectedNodeId = null;
  testState.running = true;
  testState.run = Core.createCrossing(bridgeState, cfg);
  testState.path = path;
  testState.simNodes = testState.run.simNodes;
  testState.memberStress = Core.computeMemberStress(bridgeState, testState.simNodes);
  testState.reactionForces = computeReactions(path, testState.simNodes, 0);
  el.testBtn.textContent = "Testing…";
  AudioFX.startRun();

  let lastTs = performance.now();

  function tick(ts) {
    if (!testState.running) return;
    if (testState.collapsing) {
      testState.collapseFrames += 1;
      testState.simNodes.forEach((n) => {
        if (n.fixed) { n.x = n.homeX; n.y = n.homeY; return; }
        const vx = (n.x - n.prevX) * VERLET_DAMPING;
        const vy = (n.y - n.prevY) * VERLET_DAMPING;
        n.prevX = n.x; n.prevY = n.y;
        n.x = clamp(BUILD_ZONE.left - 60, n.x + vx, BUILD_ZONE.right + 60);
        n.y = clamp(BUILD_ZONE.top - 20, n.y + vy + 2.1, BUILD_ZONE.bottom + 120);
      });
      testState.memberStress = Core.computeMemberStress(bridgeState, testState.simNodes);
      render();
      if (testState.collapseFrames >= 38) {
        finishFail(testState.collapseReason);
        return;
      }
      animId = requestAnimationFrame(tick);
      return;
    }

    const elapsed = Math.max(0, ts - lastTs);
    lastTs = ts;
    testState.elapsedMs += elapsed;
    testState.tickBudget = Math.min(testState.tickBudget + (elapsed / 16.6667) * testSpeed, 4);
    const run = testState.run;
    while (testState.tickBudget >= 1 && run.status === "running") {
      Core.advanceCrossing(bridgeState, run);
      testState.tickBudget -= 1;
    }
    testState.progress = run.progress;
    testState.maxStrain = run.maxStrain;
    testState.maxSag = run.maxSag;
    testState.maxSlope = run.maxSlope;
    testState.memberStress = Core.computeMemberStress(bridgeState, testState.simNodes);
    testState.reactionForces = computeReactions(path, testState.simNodes, testState.progress);

    const risk = Math.max(run.maxStrain, run.maxSag / ROAD_FAILURE_SAG, run.maxSlope / ROAD_FAILURE_SLOPE);
    AudioFX.stressCreak(risk);
    render();
    updateHUD();

    if (run.status === "fail") {
      testState.collapsing = true;
      testState.collapseFrames = 0;
      testState.collapseReason = run.reason;
      const lookup = nodeMapFrom(run.simNodes);
      let fx = 390, fy = DECK_Y, label = run.reason.toUpperCase();
      if (run.failedMemberId != null) {
        const fm = bridgeState.members.find((m) => m.id === run.failedMemberId);
        if (fm) {
          const a = lookup.get(fm.a), b = lookup.get(fm.b);
          if (a && b) { fx = (a.x + b.x) / 2; fy = (a.y + b.y) / 2; }
          label = run.failedMemberMode === "compression" ? "BUCKLED" : "SNAPPED";
        }
      } else if (run.failedNodeId != null) {
        const fn = lookup.get(run.failedNodeId);
        if (fn) { fx = fn.x; fy = fn.y; }
        label = run.reason === "sag" ? "TOO MUCH SAG" : "TOO STEEP";
      }
      lastFailedSpot = { x: fx, y: fy, label };
      spawnFx("collapse", fx, fy);
      AudioFX.collapse();
      el.stage.classList.remove("is-shaking");
      void el.stage.offsetWidth;
      el.stage.classList.add("is-shaking");
      window.setTimeout(() => el.stage.classList.remove("is-shaking"), 460);
      animId = requestAnimationFrame(tick);
      return;
    }

    if (run.status === "arrived") {
      finishWin();
      return;
    }

    animId = requestAnimationFrame(tick);
  }

  animId = requestAnimationFrame(tick);
  render();
  updateHUD();
}

function finishFail(reason) {
  stopAnim();
  testState.running = false;
  testState.collapsing = false;
  testState.finished = true;
  testState.result = "fail";
  el.editBtn.hidden = false;
  el.testBtn.textContent = "↺ Replay";
  const cfg = currentConfig();
  el.failBadge.textContent = lastFailedSpot ? lastFailedSpot.label : "STRUCTURE FAILED";
  el.failLevelSub.textContent = cfg.name;
  el.failTitle.textContent = reason === "strain" ? "Member Overloaded" : reason === "sag" ? "Excessive Deck Sag" : "Road Too Steep";
  el.failDesc.textContent = FAILURE_MESSAGES[reason] || "Reinforce the failing section with deeper triangles.";
  el.failOverlay.hidden = false;
  render();
  updateHUD();
}

function finishWin() {
  stopAnim();
  testState.running = false;
  testState.finished = true;
  const cfg = currentConfig();
  const cost = Math.round(computeCost(bridgeState));
  const risk = Math.max(testState.maxStrain, testState.maxSag / ROAD_FAILURE_SAG, testState.maxSlope / ROAD_FAILURE_SLOPE);
  const stars = Core.evaluateStars(bridgeState, testState.run, cfg);
  const overBudget = cost > cfg.budget;
  testState.result = overBudget ? "warn" : "pass";
  el.editBtn.hidden = false;
  el.testBtn.textContent = "↺ Replay";

  if (!overBudget && mode === "campaign") {
    const prevStars = progress.stars[cfg.id] || 0;
    if (stars > prevStars) progress.stars[cfg.id] = stars;
    const prevCost = progress.bestCost[cfg.id];
    if (prevCost == null || cost < prevCost) progress.bestCost[cfg.id] = cost;
    const score = Core.calculateScore(bridgeState, testState.run, cfg);
    const prevScore = progress.bestScore[cfg.id];
    if (prevScore == null || score > prevScore) progress.bestScore[cfg.id] = score;
    saveProgress(progress);
  }

  const idle = Core.idleMembers(bridgeState, testState.run.peakRatios);
  const idleCost = Math.round(idle.reduce((s, m) => s + Core.memberCost(bridgeState, m), 0));

  if (overBudget) {
    el.winStarsBadge.textContent = "OVER BUDGET";
    el.winTitle.textContent = "Crossed, but Too Expensive";
    el.winTip.textContent = `Trim ${fmtMoney(cost - cfg.budget)} to pass! Try swapping steel for wood or tension cable ($35/m).`;
  } else {
    el.winStarsBadge.textContent = `${"★".repeat(stars)}${"☆".repeat(3 - stars)} ${stars === 3 ? "PERFECT" : stars === 2 ? "GREAT" : "CLEARED"}`;
    el.winTitle.textContent = "Clinic Reached!";
    el.winTip.textContent = idle.length
      ? `${idle.length} highlighted member(s) barely carried load (~${fmtMoney(idleCost)} you can trim for a higher rating).`
      : stars === 3
        ? "Efficient, rigid, and under par — every member pulled its weight!"
        : `Swap steel chords for cable ($35/m) or trim members to beat the ${fmtMoney(cfg.parCost)} par target for 3 stars.`;
    spawnFx("win", 615, 140);
    AudioFX.arrive(stars);
  }

  el.winLevelSub.textContent = `${cfg.name} · Cost ${fmtMoney(cost)}`;
  el.winBreakdown.innerHTML = `
    <span class="star-chip ${!overBudget ? "is-earned" : ""}">${!overBudget ? "✓" : "✗"} Budget ≤ ${fmtMoney(cfg.budget)}</span>
    <span class="star-chip ${cost <= cfg.parCost ? "is-earned" : ""}">${cost <= cfg.parCost ? "✓" : "○"} Par ≤ ${fmtMoney(cfg.parCost)}</span>
    <span class="star-chip ${risk <= 0.78 ? "is-earned" : ""}">${risk <= 0.78 ? "✓" : "○"} Risk ${Math.round(risk * 100)}% (≤ 78%)</span>
  `;
  el.nextLevelBtn.hidden = mode !== "campaign" || selectedLevelIndex >= CAMPAIGN_LEVELS.length - 1 || overBudget;
  el.winOverlay.hidden = false;
  render();
  updateHUD();
}

function pointFromEvent(ev) {
  const b = el.svg.getBoundingClientRect();
  const k = Math.min(b.width / 780, b.height / 380) || 1;
  return { x: (ev.clientX - b.left - (b.width - 780 * k) / 2) / k, y: (ev.clientY - b.top - (b.height - 380 * k) / 2) / k };
}

function inBuildZone(p) {
  return p.x >= BUILD_ZONE.left - 10 && p.x <= BUILD_ZONE.right + 10 && p.y >= BUILD_ZONE.top - 10 && p.y <= BUILD_ZONE.bottom + 10;
}

function snapPoint(p) {
  return {
    x: clamp(BUILD_ZONE.left, BUILD_ZONE.left + Math.round((p.x - BUILD_ZONE.left) / GRID.x) * GRID.x, BUILD_ZONE.right),
    y: clamp(BUILD_ZONE.top, BUILD_ZONE.top + Math.round((p.y - BUILD_ZONE.top) / GRID.y) * GRID.y, BUILD_ZONE.bottom)
  };
}

function nodeNear(p, ignoreId) {
  return bridgeState.nodes.find((n) => n.id !== ignoreId && distance(n, p) < 16) || null;
}

function connectNodes(a, b, type) {
  if (a === b) return false;
  const na = nodeById(a), nb = nodeById(b);
  const len = distance(na, nb);
  if (Core.memberTooLong(type, len)) {
    editNotice = `${MATERIALS[type].label} max length is ${Core.toMeters(MATERIALS[type].maxLength).toFixed(1)} m (that gap is ${Core.toMeters(len).toFixed(1)} m). Add a joint in between or choose steel/cable.`;
    AudioFX.error();
    return false;
  }
  editNotice = "";
  const existing = memberBetween(a, b);
  if (existing) {
    existing.type = type;
    existing.restLength = len;
  } else {
    bridgeState.members.push({ id: bridgeState.nextMemberId++, a, b, type, restLength: len });
  }
  AudioFX.placeMember(type);
  selectedNodeId = b;
  return true;
}

function setTool(tool) {
  selectedTool = tool;
  if (!isBuildTool(tool)) selectedNodeId = null;
  document.querySelectorAll("[data-tool]").forEach((btn) => {
    const active = btn.dataset.tool === tool;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  editNotice = "";
  render();
  updateHUD();
}

function undo() {
  if (!history.length || testState.running) return;
  bridgeState = history.pop();
  selectedNodeId = null;
  lastFailedSpot = null;
  editNotice = "";
  clearTest();
  render();
  updateHUD();
}

// Event wiring
el.svg.addEventListener("pointerdown", (ev) => {
  if (testState.running || selectedTool !== "move") return;
  const nodeEl = ev.target instanceof Element ? ev.target.closest("[data-node-id]") : null;
  if (!nodeEl) return;
  const node = nodeById(Number(nodeEl.dataset.nodeId));
  if (!node || node.fixed) return;
  clearTest();
  selectedNodeId = node.id;
  dragState = { id: ev.pointerId, nodeId: node.id, moved: false, before: cloneState(bridgeState) };
  suppressClick = false;
  el.svg.setPointerCapture(ev.pointerId);
});

el.svg.addEventListener("pointermove", (ev) => {
  const pt = pointFromEvent(ev);
  hoverPoint = pt;
  const t = ev.target instanceof Element ? ev.target : null;
  const ne = t ? t.closest("[data-node-id]") : null;
  const me = t ? t.closest("[data-member-id]") : null;
  hoverNodeId = ne ? Number(ne.dataset.nodeId) : null;
  hoverMemberId = !ne && me ? Number(me.dataset.memberId) : null;
  if (!dragState) {
    renderPreview(nodeMapFrom(bridgeState.nodes));
    return;
  }
  const snap = snapPoint(pt);
  if (nodeNear(snap, dragState.nodeId)) return;
  const node = nodeById(dragState.nodeId);
  if (!node || (Math.abs(node.x - snap.x) < 0.5 && Math.abs(node.y - snap.y) < 0.5)) return;
  const bad = bridgeState.members.find((m) => {
    if (m.a !== node.id && m.b !== node.id) return false;
    const other = nodeById(m.a === node.id ? m.b : m.a);
    return Core.memberTooLong(m.type, distance(snap, other));
  });
  if (bad) {
    editNotice = `Would exceed ${MATERIALS[bad.type].label.toLowerCase()} max length.`;
    updateHUD();
    return;
  }
  editNotice = "";
  if (!dragState.moved) {
    history.push(dragState.before);
    if (history.length > 35) history.shift();
  }
  dragState.moved = true;
  suppressClick = true;
  node.x = snap.x;
  node.y = snap.y;
  bridgeState.members.forEach((m) => {
    if (m.a === node.id || m.b === node.id) {
      const a = nodeById(m.a), b = nodeById(m.b);
      m.restLength = distance(a, b);
    }
  });
  render();
  updateHUD();
});

window.addEventListener("pointerup", () => {
  if (!dragState) return;
  if (el.svg.hasPointerCapture(dragState.id)) el.svg.releasePointerCapture(dragState.id);
  dragState = null;
  window.setTimeout(() => { suppressClick = false; }, 0);
});

el.svg.addEventListener("pointerleave", () => {
  hoverPoint = null;
  hoverNodeId = null;
  hoverMemberId = null;
  el.previewLayer.innerHTML = "";
});

el.svg.addEventListener("click", (ev) => {
  if (testState.running) return;
  if (suppressClick) { suppressClick = false; return; }
  const t = ev.target instanceof Element ? ev.target : null;
  const ne = t ? t.closest("[data-node-id]") : null;
  const me = t ? t.closest("[data-member-id]") : null;

  clearTest();
  const before = cloneState(bridgeState);
  if (ne) {
    const id = Number(ne.dataset.nodeId);
    const n = nodeById(id);
    if (!n) return;
    if (selectedTool === "delete") {
      if (!n.fixed) {
        bridgeState.nodes = bridgeState.nodes.filter((c) => c.id !== id);
        bridgeState.members = bridgeState.members.filter((m) => m.a !== id && m.b !== id);
        AudioFX.deleteMember();
      }
    } else if (isBuildTool(selectedTool)) {
      if (selectedNodeId == null) selectedNodeId = id;
      else if (selectedNodeId === id) selectedNodeId = null;
      else connectNodes(selectedNodeId, id, selectedTool);
    }
  } else if (me && selectedTool === "delete") {
    const id = Number(me.dataset.memberId);
    bridgeState.members = bridgeState.members.filter((m) => m.id !== id);
    AudioFX.deleteMember();
  } else if (isBuildTool(selectedTool)) {
    const pt = pointFromEvent(ev);
    if (inBuildZone(pt)) {
      const snap = snapPoint(pt);
      let node = nodeNear(snap, null);
      if (!node) {
        node = { id: bridgeState.nextNodeId++, x: snap.x, y: snap.y, fixed: false };
        bridgeState.nodes.push(node);
        AudioFX.placeNode();
      }
      if (selectedNodeId != null && selectedNodeId !== node.id) connectNodes(selectedNodeId, node.id, selectedTool);
      else selectedNodeId = node.id;
    } else {
      selectedNodeId = null;
    }
  }
  commitIfChanged(before);
  render();
  updateHUD();
});

document.querySelectorAll("[data-tool]").forEach((btn) => btn.addEventListener("click", () => setTool(btn.dataset.tool)));
document.querySelectorAll("[data-speed]").forEach((btn) => {
  btn.addEventListener("click", () => {
    testSpeed = Number(btn.dataset.speed);
    document.querySelectorAll("[data-speed]").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
      b.setAttribute("aria-pressed", String(b === btn));
    });
  });
});

el.testBtn.addEventListener("click", runTest);
el.editBtn.addEventListener("click", () => { clearTest(); render(); updateHUD(); });
el.undoBtn.addEventListener("click", undo);
el.exampleBtn.addEventListener("click", () => {
  const before = cloneState(bridgeState);
  clearTest();
  bridgeState = cloneState(currentConfig().createExample());
  if (mode === "sandbox") syncSandboxPier();
  lastFailedSpot = null;
  selectedNodeId = null;
  commitIfChanged(before);
  render();
  updateHUD();
});
el.resetBtn.addEventListener("click", () => {
  const before = cloneState(bridgeState);
  clearTest();
  bridgeState = cloneState(currentConfig().createStarter());
  if (mode === "sandbox") syncSandboxPier();
  lastFailedSpot = null;
  selectedNodeId = null;
  commitIfChanged(before);
  render();
  updateHUD();
});

el.levelGrid.addEventListener("click", (ev) => {
  const tile = ev.target instanceof Element ? ev.target.closest("[data-level-idx]") : null;
  if (!tile) return;
  selectedLevelIndex = Number(tile.dataset.levelIdx);
  renderLevelGrid();
});
el.playLevelBtn.addEventListener("click", () => loadLevel(selectedLevelIndex, true));
el.openSandboxBtn.addEventListener("click", enterSandbox);
el.levelsBtn.addEventListener("click", () => { clearTest(); renderLevelGrid(); el.levelOverlay.hidden = false; });
el.modeCampaignBtn.addEventListener("click", () => { clearTest(); renderLevelGrid(); el.levelOverlay.hidden = false; });
el.modeSandboxBtn.addEventListener("click", enterSandbox);
el.nextLevelBtn.addEventListener("click", () => loadLevel(selectedLevelIndex + 1, true));
el.optimizeBtn.addEventListener("click", () => { clearTest(); render(); updateHUD(); });
el.winLevelsBtn.addEventListener("click", () => { clearTest(); renderLevelGrid(); el.levelOverlay.hidden = false; });
el.failEditBtn.addEventListener("click", () => { clearTest(); render(); updateHUD(); });
el.failRetryBtn.addEventListener("click", () => { hideOutcomeOverlays(); runTest(); });
el.failHintBtn.addEventListener("click", () => {
  hideOutcomeOverlays();
  clearTest();
  bridgeState = cloneState(currentConfig().createExample());
  lastFailedSpot = null;
  render();
  updateHUD();
});

el.blueprintBtn.addEventListener("click", () => {
  const next = !el.stage.classList.contains("is-blueprint");
  el.stage.classList.toggle("is-blueprint", next);
  el.blueprintBtn.classList.toggle("is-on", next);
  el.blueprintBtn.setAttribute("aria-pressed", String(next));
});
el.soundBtn.addEventListener("click", () => {
  const muted = !AudioFX.isMuted();
  AudioFX.setMuted(muted);
  el.soundBtn.classList.toggle("is-on", !muted);
  el.soundBtn.setAttribute("aria-pressed", String(!muted));
  el.soundBtn.textContent = muted ? "Sound: Off" : "Sound: On";
});
el.fullscreenBtn.addEventListener("click", () => {
  const expanded = el.cabinet.classList.toggle("is-expanded");
  el.fullscreenBtn.setAttribute("aria-pressed", String(expanded));
  el.fullscreenBtn.textContent = expanded ? "Exit full screen" : "Full screen";
});

el.sbLoad.addEventListener("input", () => {
  sandboxOpts.targetLoad = Number(el.sbLoad.value);
  el.sbLoadVal.textContent = `${sandboxOpts.targetLoad} kN`;
  updateHUD();
});
el.sbWind.addEventListener("input", () => {
  sandboxOpts.windAmplitude = Number(el.sbWind.value);
  el.sbWindVal.textContent = sandboxOpts.windAmplitude.toFixed(1);
  renderEnvironment();
  updateHUD();
});
el.sbPierBtn.addEventListener("click", () => {
  sandboxOpts.hasPier = !sandboxOpts.hasPier;
  el.sbPierBtn.setAttribute("aria-pressed", String(sandboxOpts.hasPier));
  el.sbPierBtn.classList.toggle("is-active", sandboxOpts.hasPier);
  el.sbPierBtn.textContent = sandboxOpts.hasPier ? "Pier: On" : "Pier: Off";
  syncSandboxPier();
  renderEnvironment();
  render();
  updateHUD();
});
el.sbVehiclesBtn.addEventListener("click", () => {
  sandboxOpts.vehicleCount = sandboxOpts.vehicleCount === 1 ? 2 : 1;
  el.sbVehiclesBtn.setAttribute("aria-pressed", String(sandboxOpts.vehicleCount === 2));
  el.sbVehiclesBtn.classList.toggle("is-active", sandboxOpts.vehicleCount === 2);
  el.sbVehiclesBtn.textContent = `Vehicles: ${sandboxOpts.vehicleCount}`;
  updateHUD();
});

document.addEventListener("keydown", (ev) => {
  if (ev.target instanceof Element && ev.target.closest("input, textarea, select")) return;
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); undo(); return; }
  const map = { "1": "move", "2": "road", "3": "wood", "4": "steel", "5": "cable", "6": "delete" };
  if (map[ev.key] && !testState.running) { setTool(map[ev.key]); return; }
  if (ev.key === "Escape") { selectedNodeId = null; render(); return; }
  if (ev.key.toLowerCase() === "e" && testState.finished) { clearTest(); render(); updateHUD(); return; }
  if (ev.key.toLowerCase() === "r" && el.levelOverlay.hidden && !testState.running) { hideOutcomeOverlays(); runTest(); return; }
  if (ev.key === " " && el.levelOverlay.hidden && !ev.target.closest("button, a")) {
    ev.preventDefault();
    if (!testState.running) runTest();
  }
});

// Boot
renderLevelGrid();
renderEnvironment();
render();
updateHUD();
