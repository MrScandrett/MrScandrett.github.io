/**
 * Controller for the 3D Maglev Anatomy & Live Guideway lab in maglev-train.html.
 * Connects UI controls, 3D WebGL viewport (with 2D SVG cutaway fallback),
 * optional live sync with the Magnetic Suspension Tuner, and mastery goals.
 */
import {
  CAMERA_PRESETS,
  DECONSTRUCTION_PRESETS,
  DRIVE_MODES,
  MAGLEV_MODULES,
  computeMaglevTelemetry,
  evaluateAnatomyGoals,
  getModuleById,
} from './maglev-train-data.mjs';
import { createMaglev3D } from './maglev-train-3d.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

const SVG_EXPLODE_OFFSETS = {
  guideway: [0, 42],
  bogie: [0, 14],
  levitation: [-24, 30],
  guidance: [26, 18],
  propulsion: [32, -8],
  sensors: [-42, -14],
  suspension: [0, -18],
  body: [0, -48],
};

function createSvgFallback(container, onSelectModule) {
  container.innerHTML = '';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 760 400');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    'Interactive 2D cutaway diagram of the 8 EMS maglev mechanical subsystems'
  );
  svg.classList.add('ml3d-svg-diagram');

  svg.innerHTML = `
    <defs>
      <linearGradient id="ml-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0b1d2b"/>
        <stop offset="100%" stop-color="#132e42"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="760" height="400" fill="url(#ml-sky)" rx="12"/>
    <g data-ml-module="guideway" tabindex="0" role="button" aria-label="Elevated T-Beam Guideway and Stator Packs">
      <rect x="332" y="276" width="96" height="92" fill="#475569" stroke="#94a3b8" stroke-width="2"/>
      <rect x="200" y="236" width="360" height="42" rx="6" fill="#64748b" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="218" y="274" width="66" height="12" rx="2" fill="#0f766e"/>
      <rect x="476" y="274" width="66" height="12" rx="2" fill="#0f766e"/>
      <text x="380" y="346" text-anchor="middle" font-size="12" font-weight="700" fill="#e2e8f0">1 · T-Beam Guideway &amp; Stator</text>
    </g>
    <g data-ml-module="bogie" tabindex="0" role="button" aria-label="Wrap-Around Levitation Bogie">
      <path d="M168 206 L592 206 L592 318 L480 318 L480 296 L568 296 L568 228 L192 228 L192 296 L280 296 L280 318 L168 318 Z" fill="#0a7884" stroke="#5eead4" stroke-width="2"/>
      <rect x="255" y="222" width="54" height="12" rx="2" fill="#f59e0b"/>
      <rect x="451" y="222" width="54" height="12" rx="2" fill="#f59e0b"/>
      <text x="380" y="219" text-anchor="middle" font-size="11" font-weight="700" fill="#f8fafc">2 · Wrap-Around C-Arm Bogie</text>
    </g>
    <g data-ml-module="levitation" tabindex="0" role="button" aria-label="EMS Support Electromagnets">
      <rect x="216" y="286" width="70" height="14" rx="3" fill="#d97706" stroke="#2ec4b6" stroke-width="2"/>
      <rect x="474" y="286" width="70" height="14" rx="3" fill="#d97706" stroke="#2ec4b6" stroke-width="2"/>
      <text x="155" y="302" text-anchor="end" font-size="11" font-weight="700" fill="#5eead4">3 · Lift Coils</text>
    </g>
    <g data-ml-module="guidance" tabindex="0" role="button" aria-label="Lateral Guidance Magnets and Brakes">
      <rect x="190" y="242" width="12" height="32" rx="2" fill="#f59e0b"/>
      <rect x="558" y="242" width="12" height="32" rx="2" fill="#f59e0b"/>
      <text x="612" y="262" text-anchor="start" font-size="11" font-weight="700" fill="#ffd166">4 · Guidance</text>
    </g>
    <g data-ml-module="propulsion" tabindex="0" role="button" aria-label="Linear Synchronous Motor and Inverter Bay">
      <rect x="305" y="180" width="150" height="24" rx="4" fill="#10b981" stroke="#a7f3d0" stroke-width="1.5"/>
      <text x="380" y="196" text-anchor="middle" font-size="11" font-weight="700" fill="#052e16">5 · LSM Inverter Bay</text>
    </g>
    <g data-ml-module="sensors" tabindex="0" role="button" aria-label="Air-Gap Sensors and PID Feedback Controller">
      <circle cx="250" cy="285" r="7" fill="#38bdf8"/>
      <circle cx="510" cy="285" r="7" fill="#38bdf8"/>
      <line x1="250" y1="285" x2="250" y2="275" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="3 2"/>
      <line x1="510" y1="285" x2="510" y2="275" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="3 2"/>
      <text x="155" y="268" text-anchor="end" font-size="11" font-weight="700" fill="#7dd3fc">6 · Gap Sensors</text>
    </g>
    <g data-ml-module="suspension" tabindex="0" role="button" aria-label="Pneumatic Air-Springs and Subfloor">
      <rect x="242" y="156" width="44" height="22" rx="6" fill="#a855f7"/>
      <rect x="474" y="156" width="44" height="22" rx="6" fill="#a855f7"/>
      <rect x="200" y="144" width="360" height="12" rx="3" fill="#cbd5e1"/>
      <text x="380" y="172" text-anchor="middle" font-size="11" font-weight="700" fill="#e9d5ff">7 · Air-Springs &amp; Subfloor</text>
    </g>
    <g data-ml-module="body" tabindex="0" role="button" aria-label="Aerodynamic Composite Shell and Cabin">
      <path d="M210 144 Q218 58 290 52 L470 52 Q542 58 550 144 Z" fill="#eaf4fb" fill-opacity="0.92" stroke="#0a7884" stroke-width="3"/>
      <rect x="230" y="88" width="90" height="34" rx="6" fill="#0b2538"/>
      <rect x="440" y="88" width="90" height="34" rx="6" fill="#0b2538"/>
      <text x="380" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#0a7884">8 · Aerodynamic Cabin Shell</text>
    </g>
  `;

  svg.querySelectorAll('[data-ml-module]').forEach((group) => {
    group.style.cursor = 'pointer';
    group.style.transition = 'transform 0.25s ease, opacity 0.2s ease';
    group.addEventListener('click', () => onSelectModule(group.dataset.mlModule));
    group.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectModule(group.dataset.mlModule);
      }
    });
  });

  container.appendChild(svg);

  return {
    setExplode(pct) {
      const k = Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
      svg.querySelectorAll('[data-ml-module]').forEach((group) => {
        const [dx, dy] = SVG_EXPLODE_OFFSETS[group.dataset.mlModule] || [0, 0];
        group.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
      });
    },
    setSelected(id) {
      svg.querySelectorAll('[data-ml-module]').forEach((group) => {
        const active = group.dataset.mlModule === id;
        group.style.filter = active ? 'drop-shadow(0 0 8px rgba(46,196,182,0.85))' : '';
      });
    },
    setHiddenModules(ids) {
      const set = new Set(ids || []);
      svg.querySelectorAll('[data-ml-module]').forEach((group) => {
        group.style.opacity = set.has(group.dataset.mlModule) ? '0.12' : '1';
      });
    },
  };
}

function initMaglev3DLab() {
  const root = document.getElementById('ml3d-studio');
  if (!root) return;

  const canvas = document.getElementById('maglev3dCanvas');
  const fallbackBox = document.getElementById('maglev3d-fallback');
  const stageHint = document.getElementById('ml3d-stage-hint');

  const speedInput = document.getElementById('ml3d-speed');
  const speedOut = document.getElementById('ml3d-speed-out');
  const explodeInput = document.getElementById('ml3d-explode');
  const explodeOut = document.getElementById('ml3d-explode-out');
  const xrayBtn = document.getElementById('ml3d-xray');
  const fieldsBtn = document.getElementById('ml3d-fields');
  const syncBtn = document.getElementById('ml3d-sync-tuner');
  const playBtn = document.getElementById('ml3d-play-btn');

  const telSpeed = document.getElementById('ml3d-tel-speed');
  const telGap = document.getElementById('ml3d-tel-gap');
  const telFreq = document.getElementById('ml3d-tel-freq');
  const telDrag = document.getElementById('ml3d-tel-drag');
  const telState = document.getElementById('ml3d-tel-state');

  const moduleList = document.getElementById('ml3d-module-list');
  const inspBadge = document.getElementById('ml3d-insp-badge');
  const inspTitle = document.getElementById('ml3d-insp-title');
  const inspTagline = document.getElementById('ml3d-insp-tagline');
  const inspSpecs = document.getElementById('ml3d-insp-specs');
  const inspHow = document.getElementById('ml3d-insp-how');
  const inspWhy = document.getElementById('ml3d-insp-why');
  const inspTradeoff = document.getElementById('ml3d-insp-tradeoff');
  const inspFocusBtn = document.getElementById('ml3d-insp-focus');
  const inspToggleBtn = document.getElementById('ml3d-insp-toggle');
  const inspIsolateBtn = document.getElementById('ml3d-insp-isolate');

  const goalInspect = document.getElementById('ml3d-goal-inspect');
  const goalExplode = document.getElementById('ml3d-goal-explode');
  const goalFields = document.getElementById('ml3d-goal-fields');
  const goalAction = document.getElementById('ml3d-goal-action');

  const tunerCurrent = document.getElementById('magnet-current');
  const tunerPayload = document.getElementById('train-payload');
  const tunerGap = document.getElementById('target-gap');
  const tunerThrust = document.getElementById('propulsion-power');
  const tunerTestBtn = document.getElementById('test-run');

  const appState = {
    driveMode: 'cruise',
    speedKmh: DRIVE_MODES.cruise.speedKmh,
    levitating: DRIVE_MODES.cruise.levitating,
    targetGapCm: DRIVE_MODES.cruise.targetGapCm,
    currentPct: DRIVE_MODES.cruise.currentPct,
    payloadTons: 38,
    stability: 92,
    explode: 0,
    xray: false,
    fieldsVisible: true,
    syncTuner: false,
    playing: !(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ),
    selectedId: 'levitation',
    cameraPreset: 'threeQuarter',
    hiddenIds: new Set(),
    inspectedIds: new Set(['levitation']),
    maxExplode: 0,
    usedCutawayOrHide: false,
    viewedBogieFields: false,
    testedDriveModes: new Set(['cruise']),
  };

  let svgCtrl = null;
  const view3d = createMaglev3D(canvas, {
    onSelectModule(id) {
      selectModule(id, { focus: false });
    },
  });

  if (!view3d) {
    if (canvas) canvas.hidden = true;
    if (fallbackBox) {
      fallbackBox.hidden = false;
      svgCtrl = createSvgFallback(fallbackBox, (id) => selectModule(id, { focus: false }));
    }
    if (stageHint) {
      stageHint.textContent = '2D Cutaway Mode · Click any subsystem to inspect its engineering';
    }
  }

  function readTunerValues() {
    if (!tunerCurrent || !tunerPayload || !tunerGap || !tunerThrust) return;
    const current = Number(tunerCurrent.value);
    const payload = Number(tunerPayload.value);
    const target = Number(tunerGap.value);
    const thrust = Number(tunerThrust.value);
    const liftCapacity = current * 0.92 + thrust * 0.05;
    const loadDemand = payload * 1.42 + target * 1.8;
    const liftMargin = liftCapacity - loadDemand;
    const rawGap = target + liftMargin * 0.11;
    const gap = Math.max(2, Math.min(21, rawGap));
    const gapError = Math.abs(gap - target);
    const currentPenalty = Math.max(0, current - 82) * 0.9;
    const stability = Math.max(
      0,
      Math.min(100, 100 - gapError * 18 - currentPenalty - Math.max(0, payload - 55) * 0.45)
    );
    const speed = Math.round((120 + thrust * 4.2) * (0.55 + stability / 220));

    appState.currentPct = current;
    appState.payloadTons = payload;
    appState.targetGapCm = gap;
    appState.stability = stability;
    appState.levitating = gap > 2.5;
    appState.speedKmh = appState.levitating ? speed : 0;
    appState.driveMode = appState.speedKmh >= 360 ? 'highspeed' : 'cruise';
    appState.testedDriveModes.add(appState.driveMode);
  }

  function renderChips() {
    if (!moduleList) return;
    moduleList.innerHTML = '';
    for (const mod of MAGLEV_MODULES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ml3d-chip-btn ml3d-mod-btn';
      btn.dataset.mlMod = mod.id;
      const isSelected = mod.id === appState.selectedId;
      const isHidden = appState.hiddenIds.has(mod.id);
      if (isSelected) btn.classList.add('is-active');
      if (isHidden) btn.classList.add('is-hidden-layer');
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.innerHTML = `<span>${mod.index} · ${mod.shortName}</span>${isHidden ? '<em>Hidden</em>' : ''}`;
      btn.addEventListener('click', () => selectModule(mod.id, { focus: false }));
      moduleList.appendChild(btn);
    }
  }

  function renderInspector() {
    const mod = getModuleById(appState.selectedId);
    if (!mod) return;
    if (inspBadge) inspBadge.textContent = `Subsystem ${mod.index} · ${mod.category}`;
    if (inspTitle) inspTitle.textContent = mod.name;
    if (inspTagline) inspTagline.textContent = mod.tagline;
    if (inspSpecs) {
      inspSpecs.innerHTML = '';
      for (const spec of mod.specs) {
        const li = document.createElement('li');
        li.textContent = spec;
        inspSpecs.appendChild(li);
      }
    }
    if (inspHow) inspHow.textContent = mod.howItWorks;
    if (inspWhy) inspWhy.textContent = mod.whyNeeded;
    if (inspTradeoff) inspTradeoff.textContent = mod.tradeoff;

    const isHidden = appState.hiddenIds.has(mod.id);
    if (inspToggleBtn) inspToggleBtn.textContent = isHidden ? 'Show Layer' : 'Hide Layer';
    const isIsolated =
      appState.hiddenIds.size === MAGLEV_MODULES.length - 1 && !appState.hiddenIds.has(mod.id);
    if (inspIsolateBtn) inspIsolateBtn.textContent = isIsolated ? 'Restore All' : 'Isolate Part';
  }

  function updateGoals() {
    const goals = evaluateAnatomyGoals({
      inspectedIds: Array.from(appState.inspectedIds),
      maxExplode: appState.maxExplode,
      usedCutawayOrHide: appState.usedCutawayOrHide,
      viewedBogieFields: appState.viewedBogieFields,
      testedDriveModes: Array.from(appState.testedDriveModes),
    });

    if (goalInspect) {
      goalInspect.dataset.ok = String(goals.inspectedAll);
      goalInspect.textContent = `Inspect all 8 mechanical subsystems (${appState.inspectedIds.size}/8)`;
    }
    if (goalExplode) goalExplode.dataset.ok = String(goals.deconstructed);
    if (goalFields) goalFields.dataset.ok = String(goals.inspectedFields);
    if (goalAction) goalAction.dataset.ok = String(goals.testedAction);
  }

  function syncSceneAndReadouts() {
    if (speedInput) speedInput.value = String(Math.round(appState.speedKmh));
    if (speedOut) speedOut.textContent = `${Math.round(appState.speedKmh)} km/h`;
    if (explodeInput) explodeInput.value = String(Math.round(appState.explode));
    if (explodeOut) explodeOut.textContent = `${Math.round(appState.explode)}%`;

    if (xrayBtn) xrayBtn.setAttribute('aria-pressed', String(appState.xray));
    if (fieldsBtn) fieldsBtn.setAttribute('aria-pressed', String(appState.fieldsVisible));
    if (syncBtn) syncBtn.setAttribute('aria-pressed', String(appState.syncTuner));
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(appState.playing));
      playBtn.textContent = appState.playing ? 'Pause Sim' : 'Play Sim';
    }

    root.querySelectorAll('[data-ml-drive]').forEach((btn) => {
      const active = btn.dataset.mlDrive === appState.driveMode && !appState.syncTuner;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    root.querySelectorAll('[data-ml-cam]').forEach((btn) => {
      const active = btn.dataset.mlCam === appState.cameraPreset;
      btn.classList.toggle('is-active', active);
    });

    const tel = computeMaglevTelemetry({
      speedKmh: appState.speedKmh,
      levitating: appState.levitating,
      targetGapCm: appState.targetGapCm,
      currentPct: appState.currentPct,
      payloadTons: appState.payloadTons,
      stability: appState.stability,
    });

    if (telSpeed) telSpeed.textContent = `${tel.speedKmh} km/h`;
    if (telGap) telGap.textContent = `${tel.actualGapCm.toFixed(1)} cm`;
    if (telFreq) telFreq.textContent = `${tel.statorFreqHz.toFixed(1)} Hz`;
    if (telDrag) telDrag.textContent = `${tel.aeroDragKn.toFixed(1)} kN`;
    if (telState) telState.textContent = tel.statusLabel;

    if (view3d) {
      view3d.setExplode(appState.explode);
      view3d.setXray(appState.xray);
      view3d.setFieldsVisible(appState.fieldsVisible);
      view3d.setSelected(appState.selectedId);
      view3d.setHiddenModules(appState.hiddenIds);
      view3d.setDriveState({
        speedKmh: appState.speedKmh,
        levitating: appState.levitating,
        targetGapCm: appState.targetGapCm,
        currentPct: appState.currentPct,
        stability: appState.stability,
      });
      view3d.setPlaying(appState.playing);
    }

    if (svgCtrl) {
      svgCtrl.setExplode(appState.explode);
      svgCtrl.setSelected(appState.selectedId);
      svgCtrl.setHiddenModules(appState.hiddenIds);
    }

    if (
      appState.fieldsVisible &&
      (appState.cameraPreset === 'underBogie' ||
        appState.cameraPreset === 'crossSection' ||
        appState.hiddenIds.has('body') ||
        appState.xray)
    ) {
      appState.viewedBogieFields = true;
    }

    renderChips();
    renderInspector();
    updateGoals();
  }

  function selectModule(id, { focus = false } = {}) {
    const mod = getModuleById(id);
    if (!mod) return;
    appState.selectedId = mod.id;
    appState.inspectedIds.add(mod.id);
    if (focus && view3d) {
      appState.cameraPreset = mod.cameraPreset;
      view3d.focusModule(mod.id);
    }
    syncSceneAndReadouts();
  }

  // Drive Mode Presets
  root.querySelectorAll('[data-ml-drive]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = DRIVE_MODES[btn.dataset.mlDrive];
      if (!mode) return;
      appState.syncTuner = false;
      appState.driveMode = mode.id;
      appState.speedKmh = mode.speedKmh;
      appState.levitating = mode.levitating;
      appState.targetGapCm = mode.targetGapCm;
      appState.currentPct = mode.currentPct;
      appState.stability = 94;
      appState.testedDriveModes.add(mode.id);
      syncSceneAndReadouts();
    });
  });

  // Deconstruction Presets
  root.querySelectorAll('[data-ml-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = DECONSTRUCTION_PRESETS[btn.dataset.mlPreset];
      if (!preset) return;
      appState.explode = preset.explode;
      appState.xray = preset.xray;
      appState.fieldsVisible = preset.fields;
      appState.hiddenIds = new Set(preset.hidden);
      appState.cameraPreset = preset.camera;
      appState.maxExplode = Math.max(appState.maxExplode, preset.explode);
      if (preset.xray || preset.hidden.length > 0) {
        appState.usedCutawayOrHide = true;
      }
      if (view3d) view3d.setCameraPreset(preset.camera);
      root.querySelectorAll('[data-ml-preset]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      syncSceneAndReadouts();
    });
  });

  // Camera Presets
  root.querySelectorAll('[data-ml-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.mlCam;
      if (!CAMERA_PRESETS[key]) return;
      appState.cameraPreset = key;
      if (view3d) view3d.setCameraPreset(key);
      syncSceneAndReadouts();
    });
  });

  if (speedInput) {
    speedInput.addEventListener('input', () => {
      appState.syncTuner = false;
      const val = Number(speedInput.value);
      appState.speedKmh = val;
      if (val > 0 && !appState.levitating) {
        appState.levitating = true;
        appState.targetGapCm = 10;
        appState.currentPct = 72;
      }
      appState.driveMode =
        !appState.levitating ? 'parked' : val === 0 ? 'hover' : val >= 360 ? 'highspeed' : 'cruise';
      appState.testedDriveModes.add(appState.driveMode);
      syncSceneAndReadouts();
    });
  }

  if (explodeInput) {
    explodeInput.addEventListener('input', () => {
      appState.explode = Number(explodeInput.value);
      appState.maxExplode = Math.max(appState.maxExplode, appState.explode);
      root.querySelectorAll('[data-ml-preset]').forEach((b) => b.classList.remove('is-active'));
      syncSceneAndReadouts();
    });
  }

  if (xrayBtn) {
    xrayBtn.addEventListener('click', () => {
      appState.xray = !appState.xray;
      if (appState.xray) appState.usedCutawayOrHide = true;
      syncSceneAndReadouts();
    });
  }

  if (fieldsBtn) {
    fieldsBtn.addEventListener('click', () => {
      appState.fieldsVisible = !appState.fieldsVisible;
      syncSceneAndReadouts();
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      appState.playing = !appState.playing;
      syncSceneAndReadouts();
    });
  }

  if (syncBtn) {
    syncBtn.addEventListener('click', () => {
      appState.syncTuner = !appState.syncTuner;
      if (appState.syncTuner) readTunerValues();
      syncSceneAndReadouts();
    });
  }

  if (inspFocusBtn) {
    inspFocusBtn.addEventListener('click', () => {
      selectModule(appState.selectedId, { focus: true });
    });
  }

  if (inspToggleBtn) {
    inspToggleBtn.addEventListener('click', () => {
      const id = appState.selectedId;
      if (appState.hiddenIds.has(id)) {
        appState.hiddenIds.delete(id);
      } else {
        appState.hiddenIds.add(id);
        appState.usedCutawayOrHide = true;
      }
      syncSceneAndReadouts();
    });
  }

  if (inspIsolateBtn) {
    inspIsolateBtn.addEventListener('click', () => {
      const id = appState.selectedId;
      const alreadyIsolated =
        appState.hiddenIds.size === MAGLEV_MODULES.length - 1 && !appState.hiddenIds.has(id);
      if (alreadyIsolated) {
        appState.hiddenIds.clear();
      } else {
        appState.hiddenIds = new Set(MAGLEV_MODULES.map((m) => m.id).filter((k) => k !== id));
        appState.usedCutawayOrHide = true;
        if (view3d) view3d.focusModule(id);
      }
      syncSceneAndReadouts();
    });
  }

  // Optional live binding to the Magnetic Suspension Tuner below
  [tunerCurrent, tunerPayload, tunerGap, tunerThrust].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => {
      if (!appState.syncTuner) return;
      readTunerValues();
      syncSceneAndReadouts();
    });
  });
  if (tunerTestBtn) {
    tunerTestBtn.addEventListener('click', () => {
      if (!appState.syncTuner) return;
      readTunerValues();
      appState.playing = true;
      syncSceneAndReadouts();
    });
  }

  syncSceneAndReadouts();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMaglev3DLab);
} else {
  initMaglev3DLab();
}
