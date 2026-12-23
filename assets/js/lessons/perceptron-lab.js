const x1Input = document.getElementById("p-x1");
const x2Input = document.getElementById("p-x2");
const x1Value = document.getElementById("p-x1-value");
const x2Value = document.getElementById("p-x2-value");
const x1Label = document.getElementById("p-x1-label");
const x2Label = document.getElementById("p-x2-label");

const w1Range = document.getElementById("p-w1-range");
const w2Range = document.getElementById("p-w2-range");
const biasRange = document.getElementById("p-bias-range");
const lrRange = document.getElementById("p-lr-range");

const w1Input = document.getElementById("p-w1");
const w2Input = document.getElementById("p-w2");
const biasInput = document.getElementById("p-bias");
const lrInput = document.getElementById("p-lr");

const predictButton = document.getElementById("p-predict");
const train1Button = document.getElementById("p-train-1");
const train5Button = document.getElementById("p-train-5");
const resetButton = document.getElementById("p-reset");
const openControlsBtn = document.getElementById("p-open-controls");
const tuneOpenDrawerBtn = document.getElementById("p-tune-open-drawer");

const sumOutput = document.getElementById("p-sum");
const scorePin = document.getElementById("p-score-pin");
const predictionOutput = document.getElementById("p-prediction");
const predictionCard = document.getElementById("p-prediction-card");
const thresholdOutput = document.getElementById("p-threshold");
const thresholdLabel = document.getElementById("p-threshold-label");
const datasetCaseOutput = document.getElementById("p-dataset-case");
const scoreLabel = document.getElementById("p-score-label");
const ruleHint = document.getElementById("p-rule-hint");
const epochsChip = document.getElementById("p-epochs-chip");
const headerScore = document.getElementById("p-header-score");
const accuracyChip = document.getElementById("p-accuracy-chip");
const accuracyChipLabel = document.getElementById("p-accuracy-chip-label");
const livePill = document.getElementById("p-live-pill");
const statusKicker = document.getElementById("p-status-kicker");

const graphKicker = document.getElementById("p-graph-kicker");
const graphTitle = document.getElementById("p-graph-title");
const legendZero = document.getElementById("p-legend-zero");
const legendOne = document.getElementById("p-legend-one");
const probeTitle = document.getElementById("p-probe-title");

const accuracyInline = document.getElementById("p-accuracy-inline");
const accuracyBar = document.getElementById("p-accuracy-bar");

const accuracyOutput = document.getElementById("p-accuracy");
const epochsOutput = document.getElementById("p-epochs");
const epochsLabel = document.getElementById("p-epochs-label");
const separableOutput = document.getElementById("p-separable");
const separableLabel = document.getElementById("p-separable-label");
const tableBody = document.getElementById("p-table-body");

const graphCanvas = document.getElementById("p-graph");
const xorToggle = document.getElementById("p-xor-toggle");
const xorPanel = document.getElementById("p-xor-proof");
const xorCanvas = document.getElementById("p-xor-canvas");
const xorAngle = document.getElementById("p-xor-angle");
const xorOffset = document.getElementById("p-xor-offset");
const xorAngleVal = document.getElementById("p-xor-angle-val");
const xorOffsetVal = document.getElementById("p-xor-offset-val");
const xorProofText = document.getElementById("p-xor-proof-text");

const mlpToggle = document.getElementById("p-mlp-toggle");
const mlpPanel = document.getElementById("p-mlp-proof");
const mlpCanvas = document.getElementById("p-mlp-canvas");
const mlpProofText = document.getElementById("p-mlp-proof-text");

const eqTermW1 = document.getElementById("p-eq-term-w1");
const eqTermW2 = document.getElementById("p-eq-term-w2");
const eqTermBias = document.getElementById("p-eq-term-bias");
const eqTermSum = document.getElementById("p-eq-term-sum");
const eqTermOut = document.getElementById("p-eq-term-out");
const eqCapW1 = document.getElementById("p-eq-cap-w1");
const eqCapW2 = document.getElementById("p-eq-cap-w2");
const eqCapBias = document.getElementById("p-eq-cap-bias");
const equationExplorer = document.getElementById("p-equation-explorer");
const mathDetails = document.getElementById("p-math-details");

const analystBlock = document.getElementById("p-analyst-block");
const architectBlock = document.getElementById("p-architect-block");
const modeGuidance = document.getElementById("p-mode-guidance");
const liveStatus = document.getElementById("p-live-status");
const eraNote = document.getElementById("p-era-note");
const eraDetails = document.getElementById("p-era-details");
const biasLabel = document.getElementById("p-bias-label");

const consoleRoot = document.getElementById("perceptron-console");
const diagnostics = document.getElementById("p-diagnostics");
const diagnosticsSummary = diagnostics ? diagnostics.querySelector("summary") : null;

const contrastToggle = document.getElementById("p-toggle-contrast");
const dyslexiaToggle = document.getElementById("p-toggle-dyslexia");
const printButton = document.getElementById("p-print");

const whyText = document.getElementById("p-why-text");
const cornerButtons = Array.from(document.querySelectorAll("button[data-corner]"));

const pnLineW1 = document.getElementById("pn-line-w1");
const pnLineW2 = document.getElementById("pn-line-w2");
const pnLineBias = document.getElementById("pn-line-bias");
const pnLineOut = document.getElementById("pn-line-out");
const pnArrowOut = document.getElementById("pn-arrow-out");
const pnTextW1 = document.getElementById("pn-text-w1");
const pnTextW2 = document.getElementById("pn-text-w2");
const pnTextBias = document.getElementById("pn-text-bias");
const pnLblX1 = document.getElementById("pn-lbl-x1");
const pnLblX2 = document.getElementById("pn-lbl-x2");
const pnValX1 = document.getElementById("pn-val-x1");
const pnValX2 = document.getElementById("pn-val-x2");
const pnSumCircle = document.getElementById("pn-sum-circle");
const pnTextSum = document.getElementById("pn-text-sum");
const pnOutRect = document.getElementById("pn-out-rect");
const pnOutText = document.getElementById("pn-out-text");
const pnOutSub = document.getElementById("pn-out-sub");

const presetButtons = Array.from(document.querySelectorAll("button[data-preset]"));
const gradeButtons = Array.from(document.querySelectorAll("button[data-grade-mode]"));
const eraButtons = Array.from(document.querySelectorAll("button[data-era-mode]"));
const compactPanelButtons = Array.from(document.querySelectorAll("button[data-compact-panel]"));
const compactPanelPanels = Array.from(document.querySelectorAll("[data-compact-panel-group]"));

const required = [
  x1Input, x2Input, x1Value, x2Value,
  w1Range, w2Range, biasRange, lrRange,
  w1Input, w2Input, biasInput, lrInput,
  predictButton, train1Button, train5Button, resetButton,
  sumOutput, predictionOutput, thresholdOutput, thresholdLabel,
  datasetCaseOutput, scoreLabel,
  accuracyInline, accuracyBar, accuracyOutput,
  epochsOutput, epochsLabel, separableOutput, separableLabel,
  tableBody, graphCanvas,
  xorToggle, xorPanel, xorCanvas, xorAngle, xorOffset, xorProofText,
  mlpToggle, mlpPanel, mlpCanvas, mlpProofText,
  eqTermW1, eqTermW2, eqTermBias, eqTermSum, eqTermOut,
  equationExplorer, mathDetails, analystBlock, architectBlock,
  modeGuidance, liveStatus, eraNote, eraDetails, biasLabel,
  consoleRoot, diagnostics, contrastToggle, dyslexiaToggle, printButton
];

if (
  required.some((node) => !node) ||
  presetButtons.length === 0 ||
  gradeButtons.length === 0 ||
  eraButtons.length === 0 ||
  compactPanelButtons.length === 0 ||
  compactPanelPanels.length === 0
) {
  throw new Error("Perceptron Lab could not initialize. Missing required DOM nodes.");
}

const STORAGE_KEY = "perceptron_lab_state_v3";

const DEFAULT_PARAMS = {
  w1: 0.4,
  w2: 0.4,
  bias: -0.2,
  lr: 0.25
};

const DATASETS = {
  and: {
    name: "AND",
    caseLabel: "AND · Solvable",
    plainRule: "Both ON → YES",
    detailRule: "YES (1) only when both inputs are 1",
    separable: true,
    samples: [
      { x1: 0, x2: 0, y: 0 },
      { x1: 0, x2: 1, y: 0 },
      { x1: 1, x2: 0, y: 0 },
      { x1: 1, x2: 1, y: 1 }
    ]
  },
  or: {
    name: "OR",
    caseLabel: "OR · Solvable",
    plainRule: "Either ON → YES",
    detailRule: "YES (1) when at least one input is 1",
    separable: true,
    samples: [
      { x1: 0, x2: 0, y: 0 },
      { x1: 0, x2: 1, y: 1 },
      { x1: 1, x2: 0, y: 1 },
      { x1: 1, x2: 1, y: 1 }
    ]
  },
  nand: {
    name: "NAND",
    caseLabel: "NAND · Solvable",
    plainRule: "Not both ON → YES",
    detailRule: "YES (1) unless both inputs are 1",
    separable: true,
    samples: [
      { x1: 0, x2: 0, y: 1 },
      { x1: 0, x2: 1, y: 1 },
      { x1: 1, x2: 0, y: 1 },
      { x1: 1, x2: 1, y: 0 }
    ]
  },
  xor: {
    name: "XOR",
    caseLabel: "XOR · Needs 2 lines",
    plainRule: "Only ONE ON → YES",
    detailRule: "Not solvable by one straight line",
    separable: false,
    samples: [
      { x1: 0, x2: 0, y: 0 },
      { x1: 0, x2: 1, y: 1 },
      { x1: 1, x2: 0, y: 1 },
      { x1: 1, x2: 1, y: 0 }
    ]
  }
};

const MODE_META = {
  starter: {
    shortName: "K–5",
    statusKicker: "Goal",
    graphKicker: "Sorting map",
    graphTitle: "Watch the line learn",
    probeTitle: "Test your own dot",
    x1Label: "Switch A (left ↔ right)",
    x2Label: "Switch B (down ↔ up)",
    xAxis: "Switch A →",
    yAxis: "Switch B",
    yesShort: "YES",
    noShort: "NO",
    legendZero: "Square = NO (0)",
    legendOne: "Circle = YES (1)",
    scoreLabel: "GUESS SCORE",
    thresholdLabel: "YOUR DOT",
    biasLabel: "Bias (Starting Push)",
    epochsLabel: "ROUNDS TRAINED",
    separableLabel: "ONE-LINE CHECK",
    train1Text: "Step 1",
    train5Text: "Train ×5",
    capW1: "weight × A",
    capW2: "weight × B",
    capBias: "starting push",
    guidance: "K–5 mode: Pick a rule, click Train ×5, and watch the line move only when a dot is wrong.",
    eqExplain: "If the score is 0 or higher, the line guesses YES (1). Below 0, it guesses NO (0)."
  },
  explorer: {
    shortName: "6–8",
    statusKicker: "Mission",
    graphKicker: "Decision map",
    graphTitle: "One line splits the map",
    probeTitle: "Try any point",
    x1Label: "Input X1 (left ↔ right)",
    x2Label: "Input X2 (down ↔ up)",
    xAxis: "Input X1 →",
    yAxis: "Input X2",
    yesShort: "YES (1)",
    noShort: "NO (0)",
    legendZero: "Square = 0 (NO)",
    legendOne: "Circle = 1 (YES)",
    scoreLabel: "SCORE (0 = LINE)",
    thresholdLabel: "BIAS PUSH",
    biasLabel: "Bias (Starting Push)",
    epochsLabel: "ROUNDS TRAINED",
    separableLabel: "ONE-LINE CHECK",
    train1Text: "Step 1",
    train5Text: "Train ×5",
    capW1: "w1 × x1",
    capW2: "w2 × x2",
    capBias: "bias push",
    guidance: "6–8 mode: Test how weights tilt the line and how bias slides it left or right.",
    eqExplain: "Weights scale each input's vote. Bias gives a head start. Score ≥ 0 means YES (1)."
  },
  analyst: {
    shortName: "9–10",
    statusKicker: "Status",
    graphKicker: "Linear boundary",
    graphTitle: "Decision space (z = 0)",
    probeTitle: "Input probe (x1, x2)",
    x1Label: "Input x₁",
    x2Label: "Input x₂",
    xAxis: "x₁ →",
    yAxis: "x₂",
    yesShort: "ŷ = 1",
    noShort: "ŷ = 0",
    legendZero: "Square = y = 0",
    legendOne: "Circle = y = 1",
    scoreLabel: "z (WEIGHTED SUM)",
    thresholdLabel: "THRESHOLD (−b)",
    biasLabel: "Bias (b)",
    epochsLabel: "EPOCHS TRAINED",
    separableLabel: "LINEARLY SEPARABLE",
    train1Text: "1 epoch",
    train5Text: "Train ×5",
    capW1: "w₁ · x₁",
    capW2: "w₂ · x₂",
    capBias: "bias b",
    guidance: "9–10 mode: Track z = w₁x₁ + w₂x₂ + b, error = y − ŷ, and each epoch update.",
    eqExplain: "Each wrong sample updates w ← w + η · error · x and b ← b + η · error."
  },
  architect: {
    shortName: "11–12",
    statusKicker: "Status",
    graphKicker: "Hyperplane",
    graphTitle: "Single-layer classifier",
    probeTitle: "Feature vector probe",
    x1Label: "Feature x₁",
    x2Label: "Feature x₂",
    xAxis: "x₁ →",
    yAxis: "x₂",
    yesShort: "ŷ = 1",
    noShort: "ŷ = 0",
    legendZero: "Square = class 0",
    legendOne: "Circle = class 1",
    scoreLabel: "z = w·x + b",
    thresholdLabel: "OFFSET (−b)",
    biasLabel: "Bias (b)",
    epochsLabel: "EPOCHS TRAINED",
    separableLabel: "LINEARLY SEPARABLE",
    train1Text: "1 epoch",
    train5Text: "Train ×5",
    capW1: "w₁ · x₁",
    capW2: "w₂ · x₂",
    capBias: "bias b",
    guidance: "11–12 mode: Contrast single-layer limits (XOR) with two-layer hidden representations.",
    eqExplain: "The boundary line is the set where w₁x₁ + w₂x₂ + b = 0. Non-linear rules need hidden layers."
  }
};

const ERA_META = {
  "1958": {
    note: "1958 Hardware Mode: slower motor-dial steps, slight sensor noise (0.04), and learning rate capped at 0.35.",
    stepDelay: 120,
    interpSteps: 7,
    noise: 0.04,
    lrCap: 0.35
  },
  "2012": {
    note: "2012 Deep Learning Mode: fast, noise-free updates with full learning rate range (up to 1.0).",
    stepDelay: 40,
    interpSteps: 4,
    noise: 0,
    lrCap: 1
  }
};

const state = {
  datasetKey: "and",
  epochs: 0,
  gradeMode: "starter",
  eraMode: "1958",
  showXorProof: true,
  showMlpProof: false,
  highContrast: false,
  dyslexicFont: false,
  activeSampleIndex: null,
  trainingBusy: false,
  compactPanel: "play",
  probePulse: 0,
  draggingProbe: false
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function formatScore(value) {
  if (Math.abs(value) < 1e-6) return "0.00";
  if (Math.abs(value) < 0.005) {
    return value < 0 ? `−${Math.abs(value).toFixed(3)}` : value.toFixed(3);
  }
  return formatSigned(value);
}

function formatOutputWord(yHat) {
  const mode = state.gradeMode;
  if (mode === "analyst" || mode === "architect") {
    return yHat === 1 ? "ŷ = 1 (YES)" : "ŷ = 0 (NO)";
  }
  return yHat === 1 ? "YES (1)" : "NO (0)";
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function setPair(rangeInput, numberInput, value) {
  const v = round2(value);
  rangeInput.value = String(v);
  numberInput.value = String(v);
}

function readParams() {
  return {
    w1: finiteOr(Number(w1Input.value), DEFAULT_PARAMS.w1),
    w2: finiteOr(Number(w2Input.value), DEFAULT_PARAMS.w2),
    bias: finiteOr(Number(biasInput.value), DEFAULT_PARAMS.bias),
    lr: clamp(finiteOr(Number(lrInput.value), DEFAULT_PARAMS.lr), 0.05, ERA_META[state.eraMode].lrCap)
  };
}

function writeParams(params) {
  setPair(w1Range, w1Input, params.w1);
  setPair(w2Range, w2Input, params.w2);
  setPair(biasRange, biasInput, params.bias);
  setPair(lrRange, lrInput, clamp(params.lr, 0.05, ERA_META[state.eraMode].lrCap));
}

function formatSigned(value) {
  const rounded = round2(value);
  if (Object.is(rounded, -0) || Math.abs(rounded) < 0.005) return "0.00";
  return rounded < 0 ? `−${Math.abs(rounded).toFixed(2)}` : rounded.toFixed(2);
}

function predict(x1, x2, params) {
  const raw = x1 * params.w1 + x2 * params.w2 + params.bias;
  const z = Math.abs(raw) < 1e-6 ? 0 : raw;
  const yHat = z >= 0 ? 1 : 0;
  return { z, yHat };
}

function currentDataset() {
  return DATASETS[state.datasetKey] || DATASETS.and;
}

function datasetName(datasetKey) {
  return (DATASETS[datasetKey] || DATASETS.and).name;
}

function setLiveStatus(message) {
  liveStatus.textContent = message;
}

function openControlsDrawer() {
  const panel = document.querySelector(".ll-panel");
  const openBtn = document.querySelector(".ll-open-btn");
  if (!panel) return;
  const isOpen = panel.classList.contains("ll-open") && panel.getAttribute("aria-hidden") === "false";
  if (!isOpen && openBtn) {
    openBtn.click();
  }
  const controlsTab = panel.querySelector('.ll-tab[data-pane="perc-params"]');
  if (controlsTab) controlsTab.click();
}

function updateControlClasses() {
  consoleRoot.classList.toggle("perceptron-high-contrast", state.highContrast);
  consoleRoot.classList.toggle("perceptron-dyslexic", state.dyslexicFont);
  consoleRoot.dataset.gradeMode = state.gradeMode;
  consoleRoot.dataset.era = state.eraMode;
}

function applyCompactPanels() {
  for (const button of compactPanelButtons) {
    const active = button.dataset.compactPanel === state.compactPanel;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }

  for (const panel of compactPanelPanels) {
    const active = panel.dataset.compactPanelGroup === state.compactPanel;
    panel.classList.toggle("is-active", active);
    panel.hidden = !active;
  }
}

function setCompactPanel(panelKey, { save = true } = {}) {
  if (!compactPanelPanels.some((panel) => panel.dataset.compactPanelGroup === panelKey)) return;
  state.compactPanel = panelKey;
  applyCompactPanels();
  if (panelKey === "play" || panelKey === "learn") {
    renderAll({ save: false });
  }
  if (save) saveState();
}

function defaultMissionMessage() {
  const ds = currentDataset();
  const evaluation = evaluateDataset(readParams());
  if (evaluation.correct === evaluation.total) {
    return `Nice! The line gets all 4 of 4 right for ${ds.name}. Tap the map to test points between corners!`;
  }
  if (ds.name === "XOR") {
    return `XOR is tricky: matching dots sit on opposite corners. Click Train ×5, then try the XOR puzzle tab!`;
  }
  return `Goal: get all 4 dots right for ${ds.name} (${ds.plainRule}). Now ${evaluation.correct} of 4 — click Train ×5!`;
}

function setGradeMode(mode, { announce = true } = {}) {
  if (!MODE_META[mode]) return;
  state.gradeMode = mode;

  for (const button of gradeButtons) {
    const active = button.dataset.gradeMode === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }

  const meta = MODE_META[mode];
  modeGuidance.textContent = meta.guidance;
  scoreLabel.textContent = meta.scoreLabel;
  thresholdLabel.textContent = meta.thresholdLabel;
  biasLabel.textContent = meta.biasLabel;
  epochsLabel.textContent = meta.epochsLabel;
  separableLabel.textContent = meta.separableLabel;
  train1Button.textContent = meta.train1Text;
  train5Button.textContent = meta.train5Text;

  if (statusKicker) statusKicker.textContent = meta.statusKicker;
  if (graphKicker) graphKicker.textContent = meta.graphKicker;
  if (graphTitle) graphTitle.textContent = meta.graphTitle;
  if (probeTitle) probeTitle.textContent = meta.probeTitle;
  if (x1Label) x1Label.textContent = meta.x1Label;
  if (x2Label) x2Label.textContent = meta.x2Label;
  if (legendZero) legendZero.textContent = meta.legendZero;
  if (legendOne) legendOne.textContent = meta.legendOne;
  if (eqCapW1) eqCapW1.textContent = meta.capW1;
  if (eqCapW2) eqCapW2.textContent = meta.capW2;
  if (eqCapBias) eqCapBias.textContent = meta.capBias;

  if (mode === "starter" || mode === "explorer") {
    analystBlock.hidden = true;
    architectBlock.hidden = true;
    equationExplorer.textContent = meta.eqExplain;
    equationExplorer.hidden = false;
    mathDetails.open = false;
    eraDetails.open = false;
  } else {
    analystBlock.hidden = mode !== "analyst";
    architectBlock.hidden = mode !== "architect";
    equationExplorer.textContent = meta.eqExplain;
    equationExplorer.hidden = false;
    mathDetails.open = true;
    eraDetails.open = mode === "architect";
  }

  updateControlClasses();

  if (announce) {
    setLiveStatus(meta.guidance);
  }
}

function setEraMode(mode, { announce = true } = {}) {
  if (!ERA_META[mode]) return;
  state.eraMode = mode;

  for (const button of eraButtons) {
    const active = button.dataset.eraMode === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }

  eraNote.textContent = ERA_META[mode].note;

  const params = readParams();
  if (params.lr > ERA_META[mode].lrCap) {
    params.lr = ERA_META[mode].lrCap;
    writeParams(params);
  }

  updateControlClasses();

  if (announce) {
    setLiveStatus(
      mode === "1958"
        ? "1958 hardware mode is on: slower steps with mild sensor noise."
        : "2012 deep learning mode is on: faster, noise-free updates."
    );
  }
}

function setPreset(datasetKey, { announce = true } = {}) {
  if (!DATASETS[datasetKey]) return;
  state.datasetKey = datasetKey;
  state.epochs = 0;

  for (const button of presetButtons) {
    const active = button.dataset.preset === datasetKey;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }

  if (ruleHint) {
    ruleHint.textContent = DATASETS[datasetKey].plainRule;
  }

  if (announce) {
    const ds = DATASETS[datasetKey];
    const targetMessage =
      datasetKey === "xor"
        ? "XOR selected (only ONE ON → YES). Try training it, then open the XOR puzzle tab!"
        : `${ds.name} selected (${ds.plainRule}). Click Train ×5 to watch the line learn.`;
    setLiveStatus(targetMessage);
  }
}

// ── HiDPI canvas helper ──────────────────────────────────────────────
function prepareCanvas(canvas, logicalW, logicalH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(logicalW * dpr);
  const targetH = Math.round(logicalH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: logicalW, h: logicalH };
}

// Map data coordinates [0, 1] inside an inset range [-0.14, 1.14] so every corner dot,
// red mistake ring, ✓/✕ badge, and coordinate label sits cleanly INSIDE the graph frame!
const DATA_MIN = -0.15;
const DATA_MAX = 1.15;
const DATA_SPAN = DATA_MAX - DATA_MIN;
const GRAPH_BOX = { left: 48, right: 18, top: 14, bottom: 36 };
const SMALL_BOX = { left: 42, right: 14, top: 12, bottom: 30 };

function toGraphCanvas(point, w, h, box = GRAPH_BOX) {
  const innerW = w - box.left - box.right;
  const innerH = h - box.top - box.bottom;
  return {
    x: box.left + ((point.x - DATA_MIN) / DATA_SPAN) * innerW,
    y: box.top + (1 - (point.y - DATA_MIN) / DATA_SPAN) * innerH
  };
}

function fromGraphCanvas(cx, cy, w, h, box = GRAPH_BOX) {
  const innerW = w - box.left - box.right;
  const innerH = h - box.top - box.bottom;
  const x = clamp(DATA_MIN + ((cx - box.left) / innerW) * DATA_SPAN, 0, 1);
  const y = clamp(DATA_MIN + (1 - (cy - box.top) / innerH) * DATA_SPAN, 0, 1);
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10
  };
}

function boundaryIntersections(params, minV = DATA_MIN, maxV = DATA_MAX) {
  const eps = 1e-6;
  const points = [];

  if (Math.abs(params.w2) > eps) {
    const yAtMin = -(params.w1 * minV + params.bias) / params.w2;
    const yAtMax = -(params.w1 * maxV + params.bias) / params.w2;
    if (yAtMin >= minV && yAtMin <= maxV) points.push({ x: minV, y: yAtMin });
    if (yAtMax >= minV && yAtMax <= maxV) points.push({ x: maxV, y: yAtMax });
  }

  if (Math.abs(params.w1) > eps) {
    const xAtMin = -(params.w2 * minV + params.bias) / params.w1;
    const xAtMax = -(params.w2 * maxV + params.bias) / params.w1;
    if (xAtMin >= minV && xAtMin <= maxV) points.push({ x: xAtMin, y: minV });
    if (xAtMax >= minV && xAtMax <= maxV) points.push({ x: xAtMax, y: maxV });
  }

  const unique = [];
  for (const pt of points) {
    const dup = unique.some((u) => Math.abs(u.x - pt.x) < 0.002 && Math.abs(u.y - pt.y) < 0.002);
    if (!dup) unique.push(pt);
  }

  return unique.slice(0, 2);
}

function drawPillLabel(ctx, text, x, y, bg, fg, padX = 6, h = 17, fontSize = 10) {
  ctx.save();
  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const tw = ctx.measureText(text).width;
  const rx = x - tw / 2 - padX;
  const ry = y - h / 2;
  const r = h / 2;

  // Crisp white halo so pills stay legible even near lines or edges
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.roundRect(rx - 1.5, ry - 1.5, tw + padX * 2 + 3, h + 3, r + 1.5);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw + padX * 2, h, r);
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

// Find the clearest spot inside a region (furthest from line AND strictly clear of corners/probe)
function bestRegionPoint(params, targetClass, avoidPoints = [], minCornerDist = 0.24) {
  const norm = Math.hypot(params.w1, params.w2) || 1;
  let best = null;
  let bestScore = -Infinity;
  const steps = 20;
  for (let i = 0; i <= steps; i += 1) {
    const x = 0.02 + (i / steps) * 0.96;
    for (let j = 0; j <= steps; j += 1) {
      const y = 0.02 + (j / steps) * 0.96;
      const z = x * params.w1 + y * params.w2 + params.bias;
      const cls = z >= 0 ? 1 : 0;
      if (cls !== targetClass) continue;
      const lineDist = Math.abs(z) / norm;
      let minAvoid = Infinity;
      let blocked = false;
      for (const ap of avoidPoints) {
        const d = Math.hypot(x - ap.x, y - ap.y);
        if (d < minCornerDist) { blocked = true; break; }
        minAvoid = Math.min(minAvoid, d);
      }
      if (blocked || lineDist < 0.08) continue;
      const score = Math.min(lineDist * 2.4, 0.75) + Math.min(minAvoid, 0.45) * 1.1;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y, lineDist };
      }
    }
  }
  return best;
}

function drawAxes(ctx, w, h, box, xTitle, yTitle) {
  const innerW = w - box.left - box.right;
  const innerH = h - box.top - box.bottom;

  // Faint unit-square guide grid at 0, 0.5, 1
  const p00 = toGraphCanvas({ x: 0, y: 0 }, w, h, box);
  const p11 = toGraphCanvas({ x: 1, y: 1 }, w, h, box);
  const p5 = toGraphCanvas({ x: 0.5, y: 0.5 }, w, h, box);

  ctx.save();
  ctx.strokeStyle = "rgba(15, 23, 42, 0.14)";
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.strokeRect(p00.x, p11.y, p11.x - p00.x, p00.y - p11.y);
  ctx.beginPath();
  ctx.moveTo(p5.x, box.top);
  ctx.lineTo(p5.x, box.top + innerH);
  ctx.moveTo(box.left, p5.y);
  ctx.lineTo(box.left + innerW, p5.y);
  ctx.stroke();
  ctx.restore();

  // Outer frame
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.25;
  ctx.strokeRect(box.left, box.top, innerW, innerH);

  // Tick labels aligned cleanly to inset 0, 0.5, 1 coordinates
  const ticks = [
    { v: 0, label: "0" },
    { v: 0.5, label: "0.5" },
    { v: 1, label: "1" }
  ];
  ctx.fillStyle = "#475569";
  ctx.font = "700 10px ui-monospace, SFMono-Regular, Menlo, monospace";

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const t of ticks) {
    const pt = toGraphCanvas({ x: t.v, y: 0 }, w, h, box);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pt.x, box.top + innerH);
    ctx.lineTo(pt.x, box.top + innerH + 4);
    ctx.stroke();
    ctx.fillText(t.label, pt.x, box.top + innerH + 6);
  }

  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const t of ticks) {
    const pt = toGraphCanvas({ x: 0, y: t.v }, w, h, box);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.left - 4, pt.y);
    ctx.lineTo(box.left, pt.y);
    ctx.stroke();
    ctx.fillText(t.label, box.left - 7, pt.y);
  }

  // Axis titles
  ctx.fillStyle = "#334155";
  ctx.font = "700 10.5px ui-sans-serif, system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(xTitle, box.left + innerW / 2, h - 2);

  ctx.save();
  ctx.translate(13, box.top + innerH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(yTitle, 0, 0);
  ctx.restore();
}

function drawSampleCorner(ctx, x, y, targetY, isWrong, isActive, labelText, cornerX, cornerY) {
  ctx.save();

  // Active training pulse halo
  if (isActive) {
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Error ring (red) around true shape so students always see both target shape AND error
  if (isWrong) {
    ctx.fillStyle = "rgba(220, 38, 38, 0.16)";
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  // True class shape with crisp white ring for legibility against shading
  ctx.fillStyle = targetY === 1 ? "#1d4ed8" : "#1e293b";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  if (targetY === 1) {
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.strokeRect(x - 7, y - 7, 14, 14);
  }

  // Small ✓ or ✕ badge tucked on the outer-inward side of the dot
  const bx = cornerX === 0 ? x + 11 : x - 11;
  const by = cornerY === 0 ? y - 11 : y + 11;
  ctx.fillStyle = isWrong ? "#dc2626" : "#16a34a";
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (isWrong) {
    ctx.moveTo(bx - 2.2, by - 2.2);
    ctx.lineTo(bx + 2.2, by + 2.2);
    ctx.moveTo(bx + 2.2, by - 2.2);
    ctx.lineTo(bx - 2.2, by + 2.2);
  } else {
    ctx.moveTo(bx - 2.5, by + 0.1);
    ctx.lineTo(bx - 0.6, by + 2.1);
    ctx.lineTo(bx + 2.7, by - 2.0);
  }
  ctx.stroke();

  // Coordinate label cleanly beside the badge
  if (labelText) {
    ctx.font = "700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#334155";
    ctx.textAlign = cornerX === 0 ? "left" : "right";
    ctx.textBaseline = cornerY === 0 ? "middle" : "middle";
    const lx = cornerX === 0 ? x + 20 : x - 20;
    const ly = cornerY === 0 ? y + 1 : y - 1;
    ctx.fillText(labelText, lx, ly);
  }

  ctx.restore();
}

function drawGraph(params, evaluation) {
  const { ctx, w, h } = prepareCanvas(graphCanvas, 420, 290);
  const box = GRAPH_BOX;
  const innerW = w - box.left - box.right;
  const innerH = h - box.top - box.bottom;
  const mode = MODE_META[state.gradeMode] || MODE_META.starter;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, w, h);

  // Shade decision regions across the inset coordinate frame
  const cols = 48;
  const rows = 34;
  for (let gx = 0; gx < cols; gx += 1) {
    for (let gy = 0; gy < rows; gy += 1) {
      const x = DATA_MIN + ((gx + 0.5) / cols) * DATA_SPAN;
      const y = DATA_MIN + ((gy + 0.5) / rows) * DATA_SPAN;
      const { yHat } = predict(x, y, params);
      ctx.fillStyle = yHat === 1 ? "rgba(22, 163, 74, 0.16)" : "rgba(225, 29, 72, 0.12)";
      const px = box.left + (gx / cols) * innerW;
      const py = box.top + (1 - (gy + 1) / rows) * innerH;
      ctx.fillRect(px, py, innerW / cols + 0.7, innerH / rows + 0.7);
    }
  }

  drawAxes(ctx, w, h, box, mode.xAxis, mode.yAxis);

  // Decision boundary line (extended cleanly to the inset frame edges)
  const linePts = boundaryIntersections(params);
  if (linePts.length === 2) {
    const p0 = toGraphCanvas(linePts[0], w, h, box);
    const p1 = toGraphCanvas(linePts[1], w, h, box);
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.restore();
  }

  // Probe coordinates for avoidance + crosshair lines
  const px = Number(x1Input.value);
  const py = Number(x2Input.value);
  const probePt = toGraphCanvas({ x: px, y: py }, w, h, box);

  // Smart region pills that NEVER cover the decision line or corner dots
  const avoid = [
    { x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 },
    { x: px, y: py }
  ];
  const yesPt = bestRegionPoint(params, 1, avoid, 0.25);
  const noPt = bestRegionPoint(params, 0, avoid, 0.25);
  if (yesPt) {
    const pos = toGraphCanvas(yesPt, w, h, box);
    drawPillLabel(ctx, `${mode.yesShort} side`, pos.x, pos.y, "rgba(22, 101, 52, 0.90)", "#ffffff");
  }
  if (noPt) {
    const pos = toGraphCanvas(noPt, w, h, box);
    drawPillLabel(ctx, `${mode.noShort} side`, pos.x, pos.y, "rgba(159, 18, 57, 0.88)", "#ffffff");
  }

  // Subtle dashed crosshair guide lines connecting probe dot to both axes
  ctx.save();
  ctx.strokeStyle = "rgba(124, 58, 237, 0.45)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(probePt.x, probePt.y);
  ctx.lineTo(probePt.x, box.top + innerH);
  ctx.moveTo(probePt.x, probePt.y);
  ctx.lineTo(box.left, probePt.y);
  ctx.stroke();
  ctx.restore();

  // Training corners
  for (let i = 0; i < evaluation.rows.length; i += 1) {
    const row = evaluation.rows[i];
    const point = toGraphCanvas({ x: row.x1, y: row.x2 }, w, h, box);
    drawSampleCorner(
      ctx,
      point.x,
      point.y,
      row.y,
      row.error !== 0,
      state.activeSampleIndex === i,
      `(${row.x1},${row.x2})`,
      row.x1,
      row.x2
    );
  }

  // Live probe dot (purple diamond pin)
  ctx.save();
  if (state.probePulse > 0) {
    ctx.strokeStyle = `rgba(124, 58, 237, ${state.probePulse * 0.85})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(probePt.x, probePt.y, 11 + (1 - state.probePulse) * 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.translate(probePt.x, probePt.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#7c3aed";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.fillRect(-6.5, -6.5, 13, 13);
  ctx.strokeRect(-6.5, -6.5, 13, 13);
  ctx.restore();

  // Small axis-projection chips showing exact slider coordinates on frame edges
  drawPillLabel(ctx, px.toFixed(1), probePt.x, box.top + innerH, "#7c3aed", "#ffffff", 4, 13, 8.5);
  drawPillLabel(ctx, py.toFixed(1), box.left, probePt.y, "#7c3aed", "#ffffff", 4, 13, 8.5);
}

const MLP_OR_UNIT = { w1: 1, w2: 1, bias: -0.5 };
const MLP_NAND_UNIT = { w1: -1, w2: -1, bias: 1.5 };

function mlpPredict(x1, x2) {
  const h1 = predict(x1, x2, MLP_OR_UNIT).yHat;
  const h2 = predict(x1, x2, MLP_NAND_UNIT).yHat;
  const y = h1 === 1 && h2 === 1 ? 1 : 0;
  return { h1, h2, y };
}

function drawDashedBoundary(ctx, params, w, h, box, color) {
  const pts = boundaryIntersections(params);
  if (pts.length !== 2) return;
  const p0 = toGraphCanvas(pts[0], w, h, box);
  const p1 = toGraphCanvas(pts[1], w, h, box);
  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.stroke();
  ctx.restore();
}

function drawMlpProof() {
  if (mlpPanel.hidden) return;
  const { ctx, w, h } = prepareCanvas(mlpCanvas, 360, 230);
  const box = SMALL_BOX;
  const innerW = w - box.left - box.right;
  const innerH = h - box.top - box.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, w, h);

  const cols = 42;
  const rows = 28;
  for (let gx = 0; gx < cols; gx += 1) {
    for (let gy = 0; gy < rows; gy += 1) {
      const x = DATA_MIN + ((gx + 0.5) / cols) * DATA_SPAN;
      const y = DATA_MIN + ((gy + 0.5) / rows) * DATA_SPAN;
      const { y: yHat } = mlpPredict(x, y);
      ctx.fillStyle = yHat === 1 ? "rgba(22, 163, 74, 0.20)" : "rgba(225, 29, 72, 0.11)";
      const px = box.left + (gx / cols) * innerW;
      const py = box.top + (1 - (gy + 1) / rows) * innerH;
      ctx.fillRect(px, py, innerW / cols + 0.7, innerH / rows + 0.7);
    }
  }

  drawAxes(ctx, w, h, box, "A →", "B");
  drawDashedBoundary(ctx, MLP_OR_UNIT, w, h, box, "#0f766e");
  drawDashedBoundary(ctx, MLP_NAND_UNIT, w, h, box, "#b45309");

  const center = toGraphCanvas({ x: 0.5, y: 0.5 }, w, h, box);
  drawPillLabel(ctx, "BOTH = YES", center.x, center.y, "rgba(22, 101, 52, 0.92)", "#fff", 6, 16, 9.5);
  const orTag = toGraphCanvas({ x: 0.26, y: 0.24 }, w, h, box);
  drawPillLabel(ctx, "OR line", orTag.x, orTag.y, "#0f766e", "#fff", 5, 14, 8.5);
  const nandTag = toGraphCanvas({ x: 0.74, y: 0.76 }, w, h, box);
  drawPillLabel(ctx, "NAND line", nandTag.x, nandTag.y, "#b45309", "#fff", 5, 14, 8.5);

  let mis = 0;
  for (const sample of DATASETS.xor.samples) {
    const point = toGraphCanvas({ x: sample.x1, y: sample.x2 }, w, h, box);
    const { y: pred } = mlpPredict(sample.x1, sample.x2);
    const wrong = pred !== sample.y;
    if (wrong) mis += 1;
    drawSampleCorner(ctx, point.x, point.y, sample.y, wrong, false, `(${sample.x1},${sample.x2})`, sample.x1, sample.x2);
  }

  mlpProofText.textContent = `✓ ${4 - mis} / 4 right! Only the middle stripe passes both OR and NAND.`;
}

function xorLineParams() {
  const theta = (Number(xorAngle.value) * Math.PI) / 180;
  const offset = Number(xorOffset.value);
  const w1 = Math.cos(theta);
  const w2 = Math.sin(theta);
  const bias = offset - 0.5 * (w1 + w2);
  return { w1, w2, bias };
}

function drawXorProof() {
  if (xorPanel.hidden) return;
  const { ctx, w, h } = prepareCanvas(xorCanvas, 360, 230);
  const box = SMALL_BOX;
  const innerW = w - box.left - box.right;
  const innerH = h - box.top - box.bottom;
  const params = xorLineParams();
  const xorData = DATASETS.xor.samples;

  if (xorAngleVal) xorAngleVal.textContent = `${Number(xorAngle.value)}°`;
  if (xorOffsetVal) xorOffsetVal.textContent = Number(xorOffset.value).toFixed(2);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, w, h);

  const cols = 38;
  const rows = 24;
  for (let gx = 0; gx < cols; gx += 1) {
    for (let gy = 0; gy < rows; gy += 1) {
      const x = DATA_MIN + ((gx + 0.5) / cols) * DATA_SPAN;
      const y = DATA_MIN + ((gy + 0.5) / rows) * DATA_SPAN;
      const { yHat } = predict(x, y, params);
      ctx.fillStyle = yHat === 1 ? "rgba(22, 163, 74, 0.15)" : "rgba(225, 29, 72, 0.11)";
      const px = box.left + (gx / cols) * innerW;
      const py = box.top + (1 - (gy + 1) / rows) * innerH;
      ctx.fillRect(px, py, innerW / cols + 0.7, innerH / rows + 0.7);
    }
  }

  drawAxes(ctx, w, h, box, "A →", "B");

  const linePts = boundaryIntersections(params);
  if (linePts.length === 2) {
    const p0 = toGraphCanvas(linePts[0], w, h, box);
    const p1 = toGraphCanvas(linePts[1], w, h, box);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  const avoid = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
  const yesPt = bestRegionPoint(params, 1, avoid);
  const noPt = bestRegionPoint(params, 0, avoid);
  if (yesPt && yesPt.lineDist > 0.06) {
    const p = toGraphCanvas(yesPt, w, h, box);
    drawPillLabel(ctx, "YES", p.x, p.y, "rgba(22, 101, 52, 0.88)", "#fff", 5, 14, 8.5);
  }
  if (noPt && noPt.lineDist > 0.06) {
    const p = toGraphCanvas(noPt, w, h, box);
    drawPillLabel(ctx, "NO", p.x, p.y, "rgba(159, 18, 57, 0.85)", "#fff", 5, 14, 8.5);
  }

  let mis = 0;
  for (const sample of xorData) {
    const point = toGraphCanvas({ x: sample.x1, y: sample.x2 }, w, h, box);
    const pred = predict(sample.x1, sample.x2, params).yHat;
    const wrong = pred !== sample.y;
    if (wrong) mis += 1;
    drawSampleCorner(ctx, point.x, point.y, sample.y, wrong, false, `(${sample.x1},${sample.x2})`, sample.x1, sample.x2);
  }

  xorProofText.textContent = `${4 - mis} / 4 right — ${mis} mistake${mis === 1 ? "" : "s"} left. No single straight line can get 4 / 4!`;
}

function wireStrokeWidth(weight) {
  return (1.6 + Math.min(Math.abs(weight), 2) * 2.2).toFixed(1);
}

function renderNeuronDiagram(params, x1, x2, pred) {
  if (!pnLineW1 || !pnLineW2) return;
  const c1 = params.w1 >= 0 ? "#16a34a" : "#e11d48";
  const c2 = params.w2 >= 0 ? "#16a34a" : "#e11d48";
  const co = pred.yHat === 1 ? "#16a34a" : "#e11d48";
  const outBg = pred.yHat === 1 ? "#166534" : "#be123c";

  pnLineW1.setAttribute("stroke", c1);
  pnLineW1.setAttribute("stroke-width", wireStrokeWidth(params.w1));
  pnLineW2.setAttribute("stroke", c2);
  pnLineW2.setAttribute("stroke-width", wireStrokeWidth(params.w2));
  pnLineOut.setAttribute("stroke", co);
  pnArrowOut.setAttribute("fill", co);
  pnSumCircle.setAttribute("stroke", co);
  pnOutRect.setAttribute("fill", outBg);

  const isMath = state.gradeMode === "analyst" || state.gradeMode === "architect";
  pnLblX1.textContent = isMath ? "INPUT x₁" : "SWITCH A";
  pnLblX2.textContent = isMath ? "INPUT x₂" : "SWITCH B";
  pnValX1.textContent = x1.toFixed(1);
  pnValX2.textContent = x2.toFixed(1);
  pnTextW1.textContent = `×${formatSigned(params.w1)}`;
  pnTextW2.textContent = `×${formatSigned(params.w2)}`;
  pnTextBias.textContent = isMath ? `b = ${formatSigned(params.bias)}` : `push ${formatSigned(params.bias)}`;
  pnTextSum.textContent = formatScore(pred.z);
  pnOutText.textContent = pred.yHat === 1 ? "YES (1)" : "NO (0)";
  pnOutSub.textContent = pred.yHat === 1 ? "● circle side" : "■ square side";
}

function renderEquation(params) {
  const x1 = Number(x1Input.value);
  const x2 = Number(x2Input.value);
  const pred = predict(x1, x2, params);

  eqTermW1.textContent = `${formatSigned(params.w1)} × ${x1.toFixed(1)}`;
  eqTermW2.textContent = `${formatSigned(params.w2)} × ${x2.toFixed(1)}`;
  eqTermBias.textContent = formatSigned(params.bias);
  eqTermSum.textContent = formatScore(pred.z);
  eqTermOut.textContent = pred.yHat === 1 ? "YES (1)" : "NO (0)";
  eqTermOut.classList.toggle("is-yes", pred.yHat === 1);
  eqTermOut.classList.toggle("is-no", pred.yHat === 0);

  eqTermW1.classList.toggle("is-active", x1 > 0);
  eqTermW2.classList.toggle("is-active", x2 > 0);
  eqTermBias.classList.toggle("is-active", Math.abs(params.bias) > 0.01);

  renderNeuronDiagram(params, x1, x2, pred);

  if (whyText) {
    const t1 = params.w1 * x1;
    const t2 = params.w2 * x2;
    const cmp = pred.yHat === 1 ? "0 or higher" : "below 0";
    const ans = pred.yHat === 1 ? "YES (1)" : "NO (0)";
    whyText.textContent = `Because ${formatSigned(t1)} + ${formatSigned(t2)} + (${formatSigned(params.bias)}) = ${formatScore(pred.z)}, which is ${cmp}, it guesses ${ans}.`;
  }
}

function renderTable(rows) {
  tableBody.innerHTML = "";

  for (const row of rows) {
    const tr = document.createElement("tr");
    const isWrong = row.error !== 0;
    if (isWrong) tr.classList.add("perceptron-row-error");

    const cells = [
      row.x1 === 1 ? "1 (ON)" : "0 (OFF)",
      row.x2 === 1 ? "1 (ON)" : "0 (OFF)",
      row.y === 1 ? "● YES (1)" : "■ NO (0)",
      row.yHat === 1 ? "● YES (1)" : "■ NO (0)",
      isWrong ? "✗ Wrong" : "✓ Right"
    ];

    for (const value of cells) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    }

    tableBody.appendChild(tr);
  }
}

function evaluateDataset(params) {
  const dataset = currentDataset();
  const rows = dataset.samples.map((sample) => {
    const { yHat } = predict(sample.x1, sample.x2, params);
    const error = sample.y - yHat;
    return { ...sample, yHat, error };
  });

  const correct = rows.filter((row) => row.error === 0).length;
  return {
    rows,
    correct,
    total: rows.length,
    caseLabel: dataset.caseLabel,
    separable: dataset.separable
  };
}

function renderAll({ save = true } = {}) {
  const params = readParams();
  const x1 = Number(x1Input.value);
  const x2 = Number(x2Input.value);

  x1Value.textContent = x1.toFixed(1);
  x2Value.textContent = x2.toFixed(1);

  const pred = predict(x1, x2, params);
  sumOutput.textContent = formatScore(pred.z);
  predictionOutput.textContent = formatOutputWord(pred.yHat);
  predictionOutput.classList.toggle("is-yes", pred.yHat === 1);
  predictionOutput.classList.toggle("is-no", pred.yHat === 0);
  if (predictionCard) {
    predictionCard.classList.toggle("is-yes", pred.yHat === 1);
    predictionCard.classList.toggle("is-no", pred.yHat === 0);
  }

  if (scorePin) {
    const pct = clamp(((pred.z + 2) / 4) * 100, 3, 97);
    scorePin.style.left = `${pct}%`;
    scorePin.classList.toggle("is-yes", pred.yHat === 1);
    scorePin.classList.toggle("is-no", pred.yHat === 0);
  }

  if (state.gradeMode === "starter") {
    thresholdOutput.textContent = `(${x1.toFixed(1)}, ${x2.toFixed(1)})`;
  } else if (state.gradeMode === "explorer") {
    thresholdOutput.textContent = formatSigned(params.bias);
  } else {
    thresholdOutput.textContent = formatSigned(-params.bias);
  }

  for (const btn of cornerButtons) {
    const [cx, cy] = (btn.dataset.corner || "").split(",").map(Number);
    const active = Math.abs(x1 - cx) < 0.01 && Math.abs(x2 - cy) < 0.01;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }

  const evaluation = evaluateDataset(params);
  datasetCaseOutput.textContent = evaluation.caseLabel;

  const percent = Math.round((evaluation.correct / evaluation.total) * 100);
  accuracyInline.textContent = `ACCURACY ${percent}% (${evaluation.correct}/${evaluation.total})`;
  accuracyBar.style.width = `${percent}%`;

  const allRight = evaluation.correct === evaluation.total;
  if (accuracyChip) accuracyChip.textContent = `${evaluation.correct} / ${evaluation.total}`;
  if (accuracyChipLabel) accuracyChipLabel.textContent = allRight ? "Solved!" : "right";
  if (headerScore) headerScore.classList.toggle("is-perfect", allRight);
  if (livePill) {
    livePill.innerHTML = allRight ? "<i></i> Solved 4/4!" : "<i></i> Learning";
    livePill.classList.toggle("is-solved", allRight);
  }
  if (epochsChip) {
    epochsChip.textContent = `${state.gradeMode === "analyst" || state.gradeMode === "architect" ? "Epoch" : "Round"} ${state.epochs}`;
  }

  accuracyOutput.textContent = `${evaluation.correct} / ${evaluation.total}`;
  epochsOutput.textContent = String(state.epochs);
  separableOutput.textContent = evaluation.separable ? "YES" : "NO (XOR NEEDS 2 LINES)";

  renderEquation(params);
  renderTable(evaluation.rows);
  drawGraph(params, evaluation);
  drawXorProof();
  drawMlpProof();

  if (save) saveState();
}

function pulseProbeDot() {
  state.probePulse = 1;
  const tick = () => {
    state.probePulse = Math.max(0, state.probePulse - 0.08);
    drawGraph(readParams(), evaluateDataset(readParams()));
    if (state.probePulse > 0) {
      requestAnimationFrame(tick);
    }
  };
  requestAnimationFrame(tick);
}

async function animateParamTransition(fromParams, toParams) {
  const steps = ERA_META[state.eraMode].interpSteps;
  const delay = Math.max(18, Math.floor(ERA_META[state.eraMode].stepDelay / steps));

  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const p = {
      w1: fromParams.w1 + (toParams.w1 - fromParams.w1) * t,
      w2: fromParams.w2 + (toParams.w2 - fromParams.w2) * t,
      bias: fromParams.bias + (toParams.bias - fromParams.bias) * t,
      lr: toParams.lr
    };
    writeParams(p);
    renderAll({ save: false });
    await wait(delay);
  }
}

async function trainEpochs(count) {
  if (state.trainingBusy) return;
  state.trainingBusy = true;
  consoleRoot.classList.add("is-training");
  consoleRoot.setAttribute("aria-busy", "true");
  train1Button.disabled = true;
  train5Button.disabled = true;
  resetButton.disabled = true;
  for (const button of presetButtons) button.disabled = true;

  try {
    const dataset = currentDataset();
    const era = ERA_META[state.eraMode];
    setLiveStatus(
      `Training ${dataset.name} for ${count} round${count === 1 ? "" : "s"}. Watch the line nudge after each wrong dot!`
    );

    for (let epoch = 0; epoch < count; epoch += 1) {
      let params = readParams();

      for (let i = 0; i < dataset.samples.length; i += 1) {
        const sample = dataset.samples[i];
        state.activeSampleIndex = i;

        const noisyX1 = clamp(sample.x1 + (Math.random() * 2 - 1) * era.noise, 0, 1);
        const noisyX2 = clamp(sample.x2 + (Math.random() * 2 - 1) * era.noise, 0, 1);

        const result = predict(noisyX1, noisyX2, params);
        const error = sample.y - result.yHat;

        if (error !== 0) {
          setLiveStatus(
            `Checking (${sample.x1}, ${sample.x2}): guessed ${result.yHat === 1 ? "YES" : "NO"}, wanted ${sample.y === 1 ? "YES" : "NO"} → moving the line!`
          );
          const nextParams = {
            ...params,
            w1: params.w1 + params.lr * error * noisyX1,
            w2: params.w2 + params.lr * error * noisyX2,
            bias: params.bias + params.lr * error
          };
          await animateParamTransition(params, nextParams);
          params = nextParams;
        } else {
          setLiveStatus(
            `Checking (${sample.x1}, ${sample.x2}): already right (${sample.y === 1 ? "YES" : "NO"}) — line stays put.`
          );
          renderAll({ save: false });
          await wait(Math.floor(era.stepDelay * 0.45));
        }

        writeParams(params);
        renderAll({ save: false });
        await wait(Math.floor(era.stepDelay * 0.85));
      }

      state.epochs += 1;
    }

    const finalEvaluation = evaluateDataset(readParams());
    if (finalEvaluation.correct === finalEvaluation.total) {
      setLiveStatus(`🎉 Solved ${dataset.name}! 4 of 4 dots are on the right side.`);
    } else if (dataset.name === "XOR") {
      setLiveStatus(`Stuck at ${finalEvaluation.correct} of 4! One straight line can't solve XOR — open the XOR puzzle tab to see why.`);
    } else if (dataset.name === "NAND") {
      setLiveStatus(`Almost there! ${finalEvaluation.correct} of 4 right for NAND — click Train ×5 again to finish flipping the line.`);
    } else {
      setLiveStatus(`Done! Now ${finalEvaluation.correct} of 4 right for ${dataset.name}. Click Train ×5 to keep teaching!`);
    }
  } finally {
    state.activeSampleIndex = null;
    state.trainingBusy = false;
    consoleRoot.classList.remove("is-training");
    consoleRoot.removeAttribute("aria-busy");
    train1Button.disabled = false;
    train5Button.disabled = false;
    resetButton.disabled = false;
    for (const button of presetButtons) button.disabled = false;
    renderAll();
  }
}

function resetParameters({ announce = true } = {}) {
  writeParams(DEFAULT_PARAMS);
  state.epochs = 0;
  state.activeSampleIndex = null;
  renderAll();
  if (announce) {
    setLiveStatus(`Line reset for ${datasetName(state.datasetKey)}. Click Train ×5 to watch it learn again!`);
  }
}

function saveState() {
  const payload = {
    datasetKey: state.datasetKey,
    epochs: state.epochs,
    gradeMode: state.gradeMode,
    eraMode: state.eraMode,
    showXorProof: state.showXorProof,
    showMlpProof: state.showMlpProof,
    highContrast: state.highContrast,
    dyslexicFont: state.dyslexicFont,
    compactPanel: state.compactPanel,
    x1: Number(x1Input.value),
    x2: Number(x2Input.value),
    params: readParams(),
    xorAngle: Number(xorAngle.value),
    xorOffset: Number(xorOffset.value),
    diagnosticsOpen: diagnostics.open,
    eraDetailsOpen: eraDetails.open
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (_error) {
    // ignore localStorage failures
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);

    if (saved.datasetKey && DATASETS[saved.datasetKey]) state.datasetKey = saved.datasetKey;
    if (MODE_META[saved.gradeMode]) state.gradeMode = saved.gradeMode;
    if (ERA_META[saved.eraMode]) state.eraMode = saved.eraMode;
    if (typeof saved.compactPanel === "string" && compactPanelPanels.some((panel) => panel.dataset.compactPanelGroup === saved.compactPanel)) {
      state.compactPanel = saved.compactPanel;
    }

    state.epochs = Number.isFinite(saved.epochs) ? saved.epochs : 0;
    state.showXorProof = saved.showXorProof !== false;
    state.showMlpProof = Boolean(saved.showMlpProof);
    state.highContrast = Boolean(saved.highContrast);
    state.dyslexicFont = Boolean(saved.dyslexicFont);

    x1Input.value = String(clamp(finiteOr(Number(saved.x1), 0.7), 0, 1));
    x2Input.value = String(clamp(finiteOr(Number(saved.x2), 0.3), 0, 1));

    const params = saved.params || DEFAULT_PARAMS;
    writeParams({
      w1: finiteOr(Number(params.w1), DEFAULT_PARAMS.w1),
      w2: finiteOr(Number(params.w2), DEFAULT_PARAMS.w2),
      bias: finiteOr(Number(params.bias), DEFAULT_PARAMS.bias),
      lr: finiteOr(Number(params.lr), DEFAULT_PARAMS.lr)
    });

    xorAngle.value = String(clamp(finiteOr(Number(saved.xorAngle), 0), -85, 85));
    xorOffset.value = String(clamp(finiteOr(Number(saved.xorOffset), 0), -1, 1));

    diagnostics.open = Boolean(saved.diagnosticsOpen);
    eraDetails.open = Boolean(saved.eraDetailsOpen);
  } catch (_error) {
    // ignore invalid storage
  }
}

function syncRangeAndNumber(rangeInput, numberInput, min, max) {
  rangeInput.addEventListener("input", () => {
    numberInput.value = rangeInput.value;
    renderAll();
  });

  numberInput.addEventListener("input", () => {
    const value = clamp(finiteOr(Number(numberInput.value), min), min, max);
    rangeInput.value = String(value);
    numberInput.value = String(value);
    renderAll();
  });
}

// ── Interactive map click / drag to move probe dot ──────────────────
function setProbeFromPointer(event) {
  const rect = graphCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const cx = ((event.clientX - rect.left) / rect.width) * 420;
  const cy = ((event.clientY - rect.top) / rect.height) * 290;
  const pt = fromGraphCanvas(cx, cy, 420, 290);
  x1Input.value = String(pt.x);
  x2Input.value = String(pt.y);
  renderAll();
}

graphCanvas.style.cursor = "crosshair";
graphCanvas.style.touchAction = "none";
graphCanvas.addEventListener("pointerdown", (event) => {
  state.draggingProbe = true;
  if (typeof graphCanvas.setPointerCapture === "function") {
    try { graphCanvas.setPointerCapture(event.pointerId); } catch (_e) { /* ignore */ }
  }
  setProbeFromPointer(event);
  pulseProbeDot();
});
graphCanvas.addEventListener("pointermove", (event) => {
  if (!state.draggingProbe) return;
  setProbeFromPointer(event);
});
window.addEventListener("pointerup", () => {
  if (!state.draggingProbe) return;
  state.draggingProbe = false;
  const params = readParams();
  const x1 = Number(x1Input.value);
  const x2 = Number(x2Input.value);
  const result = predict(x1, x2, params);
  setLiveStatus(`Testing (${x1.toFixed(1)}, ${x2.toFixed(1)}): score is ${formatSigned(result.z)} → predicts ${result.yHat === 1 ? "YES (1)" : "NO (0)"}.`);
});

// ── Wire controls ────────────────────────────────────────────────────
predictButton.addEventListener("click", () => {
  renderAll();
  pulseProbeDot();
  const params = readParams();
  const x1 = Number(x1Input.value);
  const x2 = Number(x2Input.value);
  const result = predict(x1, x2, params);
  setLiveStatus(
    `Point (${x1.toFixed(1)}, ${x2.toFixed(1)}) has score ${formatSigned(result.z)} → predicts ${result.yHat === 1 ? "YES (1)" : "NO (0)"}.`
  );
});

train1Button.addEventListener("click", async () => {
  await trainEpochs(1);
});

train5Button.addEventListener("click", async () => {
  await trainEpochs(5);
});

resetButton.addEventListener("click", () => {
  resetParameters();
});

if (openControlsBtn) openControlsBtn.addEventListener("click", openControlsDrawer);
if (tuneOpenDrawerBtn) tuneOpenDrawerBtn.addEventListener("click", openControlsDrawer);

for (const button of presetButtons) {
  button.addEventListener("click", () => {
    setPreset(button.dataset.preset || "and");
    resetParameters({ announce: false });
  });
}

for (const button of gradeButtons) {
  button.addEventListener("click", () => {
    setGradeMode(button.dataset.gradeMode || "starter");
    renderAll();
  });
}

for (const button of eraButtons) {
  button.addEventListener("click", () => {
    setEraMode(button.dataset.eraMode || "1958");
    renderAll();
  });
}

for (const button of compactPanelButtons) {
  button.addEventListener("click", () => {
    setCompactPanel(button.dataset.compactPanel || "play");
  });
}

x1Input.addEventListener("input", () => renderAll());
x2Input.addEventListener("input", () => renderAll());

for (const btn of cornerButtons) {
  btn.addEventListener("click", () => {
    const [cx, cy] = (btn.dataset.corner || "0,0").split(",").map(Number);
    x1Input.value = String(cx);
    x2Input.value = String(cy);
    renderAll();
    pulseProbeDot();
    const res = predict(cx, cy, readParams());
    setLiveStatus(`Corner (${cx}, ${cy}): score is ${formatSigned(res.z)} → predicts ${res.yHat === 1 ? "YES (1)" : "NO (0)"}.`);
  });
}

syncRangeAndNumber(w1Range, w1Input, -2, 2);
syncRangeAndNumber(w2Range, w2Input, -2, 2);
syncRangeAndNumber(biasRange, biasInput, -2, 2);
syncRangeAndNumber(lrRange, lrInput, 0.05, 1);

xorToggle.addEventListener("click", () => {
  state.showXorProof = !state.showXorProof;
  xorPanel.hidden = !state.showXorProof;
  xorToggle.textContent = state.showXorProof ? "Hide XOR puzzle" : "Open XOR puzzle";
  drawXorProof();
  saveState();
});

mlpToggle.addEventListener("click", () => {
  state.showMlpProof = !state.showMlpProof;
  mlpPanel.hidden = !state.showMlpProof;
  mlpToggle.textContent = state.showMlpProof ? "Hide the 2-line fix" : "Show the 2-line fix →";
  drawMlpProof();
  setLiveStatus(
    state.showMlpProof
      ? "Two-line solution revealed: OR + NAND overlap to solve XOR 4 out of 4!"
      : "Two-line solution hidden."
  );
  saveState();
});

xorAngle.addEventListener("input", () => {
  drawXorProof();
  saveState();
});

xorOffset.addEventListener("input", () => {
  drawXorProof();
  saveState();
});

contrastToggle.addEventListener("change", () => {
  state.highContrast = contrastToggle.checked;
  updateControlClasses();
  saveState();
});

dyslexiaToggle.addEventListener("change", () => {
  state.dyslexicFont = dyslexiaToggle.checked;
  updateControlClasses();
  saveState();
});

printButton.addEventListener("click", () => {
  window.print();
});

if (diagnostics && diagnosticsSummary) {
  diagnostics.addEventListener("toggle", () => {
    diagnosticsSummary.textContent = diagnostics.open ? "CLOSE LAB LOG + DIAGNOSTICS" : "OPEN LAB LOG + DIAGNOSTICS";
    saveState();
  });
}

// Re-render crisp canvases on resize/fullscreen changes
window.addEventListener("resize", () => {
  renderAll({ save: false });
});

// ── Init ─────────────────────────────────────────────────────────────
loadState();
setGradeMode(state.gradeMode, { announce: false });
setEraMode(state.eraMode, { announce: false });
setPreset(state.datasetKey, { announce: false });

contrastToggle.checked = state.highContrast;
dyslexiaToggle.checked = state.dyslexicFont;
updateControlClasses();

xorPanel.hidden = !state.showXorProof;
xorToggle.textContent = state.showXorProof ? "Hide XOR puzzle" : "Open XOR puzzle";

mlpPanel.hidden = !state.showMlpProof;
mlpToggle.textContent = state.showMlpProof ? "Hide the 2-line fix" : "Show the 2-line fix →";

if (diagnosticsSummary) {
  diagnosticsSummary.textContent = diagnostics.open ? "CLOSE LAB LOG + DIAGNOSTICS" : "OPEN LAB LOG + DIAGNOSTICS";
}

applyCompactPanels();
renderAll({ save: false });
setLiveStatus(defaultMissionMessage());
saveState();

// Reserve exactly the space occupied by the site navigation on this device.
const siteHeader = document.querySelector(".perceptron-software .site-header");
if (siteHeader) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty(
      "--perceptron-header-height",
      `${siteHeader.getBoundingClientRect().height}px`
    );
  }).observe(siteHeader);
}
