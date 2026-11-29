import {
  GEAR_MODES,
  MODEL_T_MODULES,
  MODEL_T_PRESETS,
  canInstallModule,
  computeDrivetrainTelemetry,
  getAssemblyProgress,
  getModuleById,
} from './henry-ford-model-t-data.mjs';
import { createModelT3D } from './henry-ford-model-t-3d.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

const SVG_EXPLODE_OFFSETS = {
  frame: [0, 0],
  suspension: [0, 38],
  engine: [20, -48],
  transmission: [-20, 28],
  cooling: [56, -24],
  fuel: [-10, -28],
  controls: [-12, -52],
  body: [0, -86],
};

function createSvgFallback(container, onSelectModule) {
  container.innerHTML = '';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 760 400');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Interactive 2D cutaway of the 8 modular Ford Model T engineering assemblies');
  svg.classList.add('mt-svg-diagram');

  svg.innerHTML = `
    <defs>
      <linearGradient id="mt-bg-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e2e8f0" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.15"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="760" height="400" fill="url(#mt-bg-grad)" rx="10"/>
    <line x1="40" y1="322" x2="720" y2="322" stroke="#64748b" stroke-width="3" stroke-dasharray="10 6"/>
    <g data-mt-module="frame" tabindex="0" role="button" aria-label="Vanadium Steel Ladder Frame">
      <rect x="135" y="238" width="470" height="16" rx="4" fill="#334155" stroke="#1e293b" stroke-width="2"/>
      <rect x="260" y="254" width="200" height="10" rx="3" fill="#475569"/>
      <path d="M605 246 L628 246 L628 262" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
      <text x="370" y="232" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">1 · Vanadium Ladder Frame</text>
    </g>
    <g data-mt-module="suspension" tabindex="0" role="button" aria-label="Transverse Leaf Springs and Axles">
      <path d="M165 256 Q190 232 215 256" fill="none" stroke="#b45309" stroke-width="6"/>
      <path d="M535 256 Q560 232 585 256" fill="none" stroke="#b45309" stroke-width="6"/>
      <circle cx="190" cy="272" r="48" fill="none" stroke="#1e293b" stroke-width="11"/>
      <circle cx="190" cy="272" r="36" fill="none" stroke="#78350f" stroke-width="4"/>
      <circle cx="190" cy="272" r="12" fill="#d97706"/>
      <circle cx="560" cy="272" r="48" fill="none" stroke="#1e293b" stroke-width="11"/>
      <circle cx="560" cy="272" r="36" fill="none" stroke="#78350f" stroke-width="4"/>
      <circle cx="560" cy="272" r="12" fill="#d97706"/>
      <text x="190" y="346" text-anchor="middle" font-size="11" font-weight="700" fill="#92400e">2 · Axles &amp; Leaf Springs</text>
    </g>
    <g data-mt-module="transmission" tabindex="0" role="button" aria-label="Planetary Transmission and Torque Tube">
      <rect x="355" y="218" width="90" height="44" rx="10" fill="#7c3aed" fill-opacity="0.88" stroke="#4c1d95" stroke-width="2"/>
      <line x1="355" y1="242" x2="195" y2="272" stroke="#6d28d9" stroke-width="9" stroke-linecap="round"/>
      <text x="400" y="278" text-anchor="middle" font-size="11" font-weight="700" fill="#5b21b6">4 · Planetary Gearbox</text>
    </g>
    <g data-mt-module="engine" tabindex="0" role="button" aria-label="20 HP L-Head Inline-4 Engine">
      <rect x="450" y="196" width="96" height="58" rx="6" fill="#dc2626" fill-opacity="0.9" stroke="#7f1d1d" stroke-width="2"/>
      <rect x="458" y="186" width="80" height="12" rx="3" fill="#991b1b"/>
      <circle cx="472" cy="216" r="6" fill="#fef08a"/>
      <circle cx="491" cy="216" r="6" fill="#fef08a"/>
      <circle cx="510" cy="216" r="6" fill="#fef08a"/>
      <circle cx="529" cy="216" r="6" fill="#fef08a"/>
      <text x="498" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#991b1b">3 · 20 HP Inline-4</text>
    </g>
    <g data-mt-module="cooling" tabindex="0" role="button" aria-label="Brass Radiator and Thermo-Siphon Cooling">
      <rect x="556" y="172" width="24" height="78" rx="6" fill="#eab308" stroke="#92400e" stroke-width="2"/>
      <path d="M534 192 Q546 184 556 184" fill="none" stroke="#ef4444" stroke-width="5"/>
      <path d="M534 234 Q546 238 556 238" fill="none" stroke="#3b82f6" stroke-width="5"/>
      <text x="582" y="164" text-anchor="middle" font-size="11" font-weight="700" fill="#b45309">5 · Brass Cooling</text>
    </g>
    <g data-mt-module="fuel" tabindex="0" role="button" aria-label="Gravity-Fed Under-Seat Fuel System">
      <ellipse cx="322" cy="206" rx="38" ry="18" fill="#10b981" stroke="#065f46" stroke-width="2"/>
      <path d="M358 214 Q415 224 468 232" fill="none" stroke="#b45309" stroke-width="3.5"/>
      <text x="322" y="182" text-anchor="middle" font-size="11" font-weight="700" fill="#065f46">6 · Gravity Fuel</text>
    </g>
    <g data-mt-module="controls" tabindex="0" role="button" aria-label="Steering Column, Firewall and 3-Pedal Floorboard">
      <rect x="424" y="158" width="12" height="74" rx="2" fill="#78350f"/>
      <line x1="424" y1="196" x2="365" y2="144" stroke="#d97706" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="362" cy="142" rx="16" ry="5" transform="rotate(-38 362 142)" fill="none" stroke="#78350f" stroke-width="4"/>
      <text x="382" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="#1d4ed8">7 · Controls &amp; 3 Pedals</text>
    </g>
    <g data-mt-module="body" tabindex="0" role="button" aria-label="Modular Touring Body, Hood, Fenders and Lamps">
      <path d="M168 154 L286 154 L296 184 L416 184 L436 164 L554 176 L554 226 L160 226 Z" fill="#111827" fill-opacity="0.72" stroke="#0f172a" stroke-width="2"/>
      <path d="M132 232 Q190 198 250 246 M500 246 Q560 198 614 232" fill="none" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
      <circle cx="586" cy="186" r="10" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>
      <text x="242" y="142" text-anchor="middle" font-size="11" font-weight="700" fill="#111827">8 · Touring Body</text>
    </g>
  `;

  const groups = new Map();
  svg.querySelectorAll('[data-mt-module]').forEach((el) => {
    const id = el.dataset.mtModule;
    groups.set(id, el);
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => onSelectModule(id));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectModule(id);
      }
    });
  });

  container.appendChild(svg);

  let currentExplode = 0;
  let currentXray = false;
  let selectedId = 'engine';
  const visibleMap = new Map(MODEL_T_MODULES.map((m) => [m.id, true]));
  const installedSet = new Set(MODEL_T_MODULES.map((m) => m.id));

  function renderSvg() {
    for (const [id, el] of groups.entries()) {
      const show = visibleMap.get(id) && installedSet.has(id);
      el.style.display = show ? '' : 'none';
      const [dx, dy] = SVG_EXPLODE_OFFSETS[id] || [0, 0];
      el.setAttribute('transform', `translate(${(dx * currentExplode).toFixed(1)}, ${(dy * currentExplode).toFixed(1)})`);
      el.style.opacity = currentXray && (id === 'body' || id === 'engine' || id === 'transmission') ? '0.45' : '1';
      el.classList.toggle('is-selected', id === selectedId);
    }
  }

  return {
    setExplode(percent) {
      currentExplode = Math.max(0, Math.min(1, Number(percent) / 100));
      renderSvg();
    },
    setXray(enabled) {
      currentXray = Boolean(enabled);
      renderSvg();
    },
    setBodyFinish(finishId) {
      const bodyPath = groups.get('body')?.querySelector('path');
      if (bodyPath) {
        bodyPath.setAttribute('fill', finishId === 'green' ? '#143828' : '#111827');
      }
    },
    setModuleVisible(id, visible) {
      visibleMap.set(id, Boolean(visible));
      renderSvg();
    },
    setInstalledModules(set) {
      installedSet.clear();
      for (const id of set) installedSet.add(id);
      renderSvg();
    },
    setSelectedModule(id) {
      selectedId = id;
      renderSvg();
    },
    setGear() {},
    setRpm() {},
    setRunning() {},
    setCameraPreset() {},
    triggerDropAnimation() {},
    setTheme() {},
    resize() {},
    dispose() {},
  };
}

(function initModelTLab() {
  const lab = document.getElementById('mt-lab');
  if (!lab) return;

  const canvas = document.getElementById('mt-canvas');
  const svgFallback = document.getElementById('mt-svg-fallback');
  const modeTabs = [...lab.querySelectorAll('[data-mt-mode]')];
  const moduleListEl = document.getElementById('mt-module-list');
  const explodeSlider = document.getElementById('mt-explode');
  const explodeOut = document.getElementById('mt-explode-out');
  const xrayBtn = document.getElementById('mt-xray-btn');
  const finishBtn = document.getElementById('mt-finish-btn');
  const presetBtns = [...lab.querySelectorAll('[data-mt-preset]')];
  const camBtns = [...lab.querySelectorAll('[data-mt-cam]')];

  const playBtn = document.getElementById('mt-play-btn');
  const rpmSlider = document.getElementById('mt-rpm');
  const rpmOut = document.getElementById('mt-rpm-out');
  const gearBtns = [...lab.querySelectorAll('[data-mt-gear]')];
  const telShaft = document.getElementById('mt-tel-shaft');
  const telWheels = document.getElementById('mt-tel-wheels');
  const telSpeed = document.getElementById('mt-tel-speed');
  const telHint = document.getElementById('mt-tel-hint');

  const assemblyBar = document.getElementById('mt-assembly-bar');
  const assemblyFill = document.getElementById('mt-assembly-fill');
  const assemblyCount = document.getElementById('mt-assembly-count');
  const assemblyTime = document.getElementById('mt-assembly-time');
  const assemblyMsg = document.getElementById('mt-assembly-msg');
  const assemblyNextBtn = document.getElementById('mt-assembly-next');
  const assemblyResetBtn = document.getElementById('mt-assembly-reset');

  const inspBadge = document.getElementById('mt-insp-badge');
  const inspTitle = document.getElementById('mt-insp-title');
  const inspTagline = document.getElementById('mt-insp-tagline');
  const inspSpecs = document.getElementById('mt-insp-specs');
  const inspHow = document.getElementById('mt-insp-how');
  const inspInnov = document.getElementById('mt-insp-innov');
  const inspTradeoff = document.getElementById('mt-insp-tradeoff');
  const inspFocusBtn = document.getElementById('mt-insp-focus');
  const inspActionBtn = document.getElementById('mt-insp-action');

  const goalInspect = document.getElementById('mt-goal-inspect');
  const goalExplode = document.getElementById('mt-goal-explode');
  const goalGears = document.getElementById('mt-goal-gears');
  const goalAssemble = document.getElementById('mt-goal-assemble');

  const state = {
    mode: 'explore',
    selectedId: 'engine',
    explode: 0,
    xray: false,
    running: true,
    rpm: 800,
    gear: 'low',
    bodyFinish: 'black',
    visibleModules: new Set(MODEL_T_MODULES.map((m) => m.id)),
    installedModules: new Set(),
    inspectedIds: new Set(['engine']),
    testedGears: new Set(['low']),
    usedExplode: false,
    usedXray: false,
    completedAssembly: false,
  };

  let viewer = createModelT3D(canvas, {
    onSelectModule: (id) => handleModuleSelect(id),
  });

  if (!viewer) {
    if (canvas) canvas.hidden = true;
    if (svgFallback) svgFallback.hidden = false;
    viewer = createSvgFallback(svgFallback, (id) => handleModuleSelect(id));
  }

  function updateGoals() {
    if (goalInspect) goalInspect.dataset.ok = String(state.inspectedIds.size >= MODEL_T_MODULES.length);
    if (goalExplode) goalExplode.dataset.ok = String(state.usedExplode && state.usedXray);
    if (goalGears) {
      const done = state.testedGears.has('low') && state.testedGears.has('high') && state.testedGears.has('reverse');
      goalGears.dataset.ok = String(done);
    }
    if (goalAssemble) goalAssemble.dataset.ok = String(state.completedAssembly);
  }

  function renderModuleList() {
    moduleListEl.innerHTML = '';
    for (const mod of MODEL_T_MODULES) {
      const card = document.createElement('div');
      card.className = 'mt-mod-chip';
      if (mod.id === state.selectedId) card.classList.add('is-selected');

      const isInstalled = state.installedModules.has(mod.id);
      const isVisible = state.visibleModules.has(mod.id);
      const installCheck = state.mode === 'assemble' ? canInstallModule(state.installedModules, mod.id) : null;

      if (state.mode === 'explore' && !isVisible) card.classList.add('is-dimmed');
      if (state.mode === 'assemble' && isInstalled) card.classList.add('is-installed');
      if (state.mode === 'assemble' && !isInstalled && !installCheck.ok) card.classList.add('is-locked');

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'mt-mod-select';
      mainBtn.dataset.mtModuleBtn = mod.id;
      mainBtn.innerHTML = `
        <span class="mt-mod-num" style="background:${mod.accent}">${mod.station}</span>
        <span class="mt-mod-name">${mod.shortName}</span>
      `;
      mainBtn.addEventListener('click', () => {
        if (state.mode === 'assemble') {
          attemptInstall(mod.id);
        } else {
          handleModuleSelect(mod.id);
        }
      });
      card.appendChild(mainBtn);

      if (state.mode === 'explore') {
        const visBtn = document.createElement('button');
        visBtn.type = 'button';
        visBtn.className = 'mt-mod-vis';
        visBtn.setAttribute('aria-pressed', String(isVisible));
        visBtn.setAttribute('aria-label', `${isVisible ? 'Hide' : 'Show'} ${mod.name}`);
        visBtn.textContent = isVisible ? 'Show' : 'Off';
        visBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleModuleVisibility(mod.id);
        });
        card.appendChild(visBtn);
      } else {
        const statusBadge = document.createElement('span');
        statusBadge.className = 'mt-mod-state';
        statusBadge.textContent = isInstalled ? 'Bolted' : installCheck.ok ? 'Next' : 'Wait';
        card.appendChild(statusBadge);
      }

      moduleListEl.appendChild(card);
    }
  }

  function renderInspector() {
    const mod = getModuleById(state.selectedId) || MODEL_T_MODULES[0];
    inspBadge.textContent = `Station ${mod.station} · ${mod.category}`;
    inspBadge.style.background = mod.accent;
    inspTitle.textContent = mod.name;
    inspTagline.textContent = mod.tagline;

    inspSpecs.innerHTML = '';
    for (const spec of mod.specs) {
      const li = document.createElement('li');
      li.textContent = spec;
      inspSpecs.appendChild(li);
    }

    inspHow.textContent = mod.howItWorks;
    inspInnov.textContent = mod.fordInnovation;
    inspTradeoff.textContent = mod.tradeoff;

    if (state.mode === 'explore') {
      const visible = state.visibleModules.has(mod.id);
      inspActionBtn.textContent = visible ? 'Hide Layer' : 'Show Layer';
      inspActionBtn.disabled = false;
    } else {
      const installed = state.installedModules.has(mod.id);
      inspActionBtn.textContent = installed ? 'Installed on Chassis' : `Bolt Station ${mod.station}`;
      inspActionBtn.disabled = installed;
    }
  }

  function renderTelemetry() {
    const t = computeDrivetrainTelemetry(state.running ? state.rpm : 0, state.gear);
    const speedSign = t.direction < 0 ? '−' : '';
    if (rpmOut) rpmOut.textContent = `${state.running ? t.engineRpm : 0} RPM`;
    if (telShaft) telShaft.textContent = `${t.driveshaftRpm} RPM`;
    if (telWheels) telWheels.textContent = `${t.wheelRpm} RPM`;
    if (telSpeed) telSpeed.textContent = `${speedSign}${t.speedMph} mph`;
    if (telHint) telHint.textContent = state.running ? `${t.gearLabel}: ${t.pedalHint}` : 'Engine paused (hand brake set).';

    gearBtns.forEach((btn) => {
      const active = btn.dataset.mtGear === state.gear;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(state.running));
      playBtn.textContent = state.running ? 'Pause Engine' : 'Crank Engine';
    }
  }

  function renderAssemblyBar() {
    const isAssemble = state.mode === 'assemble';
    if (assemblyBar) assemblyBar.hidden = !isAssemble;
    if (!isAssemble) return;

    const prog = getAssemblyProgress(state.installedModules);
    if (assemblyFill) assemblyFill.style.width = `${prog.percent}%`;
    if (assemblyCount) assemblyCount.textContent = `${prog.count} / ${prog.total} stations bolted`;
    if (assemblyTime) {
      assemblyTime.textContent = `Line: ${prog.lineMinutes} min vs. Craft: ${prog.craftHours} hr`;
    }
    if (assemblyNextBtn) {
      assemblyNextBtn.disabled = prog.complete;
      const nextMod = prog.nextSuggestedId ? getModuleById(prog.nextSuggestedId) : null;
      assemblyNextBtn.textContent = nextMod ? `Install Station ${nextMod.station}: ${nextMod.shortName}` : 'Line Complete!';
    }
  }

  function syncViewerVisibility() {
    if (state.mode === 'explore') {
      viewer.setInstalledModules(new Set(MODEL_T_MODULES.map((m) => m.id)));
      for (const mod of MODEL_T_MODULES) {
        viewer.setModuleVisible(mod.id, state.visibleModules.has(mod.id));
      }
    } else {
      for (const mod of MODEL_T_MODULES) {
        viewer.setModuleVisible(mod.id, true);
      }
      viewer.setInstalledModules(state.installedModules);
    }
  }

  function handleModuleSelect(id) {
    if (!getModuleById(id)) return;
    state.selectedId = id;
    state.inspectedIds.add(id);
    viewer.setSelectedModule(id);
    renderModuleList();
    renderInspector();
    updateGoals();
  }

  function toggleModuleVisibility(id) {
    if (state.visibleModules.has(id)) {
      state.visibleModules.delete(id);
    } else {
      state.visibleModules.add(id);
    }
    syncViewerVisibility();
    renderModuleList();
    renderInspector();
  }

  function attemptInstall(id) {
    const check = canInstallModule(state.installedModules, id);
    handleModuleSelect(id);

    if (!check.ok) {
      if (assemblyMsg) {
        assemblyMsg.textContent = check.reason;
        assemblyMsg.dataset.tone = check.alreadyInstalled ? 'info' : 'warn';
      }
      return;
    }

    state.installedModules.add(id);
    viewer.triggerDropAnimation(id);
    syncViewerVisibility();

    const mod = getModuleById(id);
    const prog = getAssemblyProgress(state.installedModules);
    if (prog.complete) {
      state.completedAssembly = true;
      if (assemblyMsg) {
        assemblyMsg.textContent =
          'Model T complete! 8 stations bolted in ~93 minutes on the Highland Park moving line vs. 12.5 hours by craft hand-fitting.';
        assemblyMsg.dataset.tone = 'ok';
      }
    } else if (assemblyMsg) {
      const nextMod = getModuleById(prog.nextSuggestedId);
      assemblyMsg.textContent = `Bolted Station ${mod.station} (${mod.shortName}). Next up: Station ${nextMod.station} (${nextMod.shortName}).`;
      assemblyMsg.dataset.tone = 'ok';
    }

    renderAssemblyBar();
    renderModuleList();
    renderInspector();
    updateGoals();
  }

  function setMode(nextMode) {
    state.mode = nextMode === 'assemble' ? 'assemble' : 'explore';
    modeTabs.forEach((tab) => {
      const active = tab.dataset.mtMode === state.mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    if (state.mode === 'assemble') {
      state.explode = 0;
      if (explodeSlider) explodeSlider.value = '0';
      if (explodeOut) explodeOut.textContent = '0%';
      viewer.setExplode(0);

      if (state.installedModules.size === 0) {
        if (assemblyMsg) {
          assemblyMsg.textContent = 'Station 1 ready: bolt the Vanadium Steel Ladder Frame onto the Highland Park line first.';
          assemblyMsg.dataset.tone = 'info';
        }
        handleModuleSelect('frame');
      }
    }

    syncViewerVisibility();
    renderAssemblyBar();
    renderModuleList();
    renderInspector();
  }

  // Wire Mode Tabs
  modeTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setMode(tab.dataset.mtMode));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % modeTabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + modeTabs.length) % modeTabs.length;
      if (next !== null) {
        e.preventDefault();
        modeTabs[next].focus();
        setMode(modeTabs[next].dataset.mtMode);
      }
    });
  });

  // Wire Explode Slider
  if (explodeSlider) {
    explodeSlider.addEventListener('input', () => {
      const val = Number(explodeSlider.value);
      state.explode = val;
      if (val >= 50) state.usedExplode = true;
      if (explodeOut) explodeOut.textContent = `${val}%`;
      viewer.setExplode(val);
      updateGoals();
    });
  }

  // Wire X-Ray Toggle
  if (xrayBtn) {
    xrayBtn.addEventListener('click', () => {
      state.xray = !state.xray;
      if (state.xray) state.usedXray = true;
      xrayBtn.setAttribute('aria-pressed', String(state.xray));
      xrayBtn.classList.toggle('is-active', state.xray);
      xrayBtn.textContent = state.xray ? 'X-Ray: On' : 'X-Ray Cutaway';
      viewer.setXray(state.xray);
      updateGoals();
    });
  }

  // Wire Body Finish Toggle
  if (finishBtn) {
    finishBtn.addEventListener('click', () => {
      state.bodyFinish = state.bodyFinish === 'black' ? 'green' : 'black';
      finishBtn.textContent = state.bodyFinish === 'black' ? 'Paint: 1914 Japan Black' : 'Paint: 1910 Brewster Green';
      viewer.setBodyFinish(state.bodyFinish);
    });
  }

  // Wire Presets
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = MODEL_T_PRESETS[btn.dataset.mtPreset];
      if (!preset) return;
      if (state.mode !== 'explore') setMode('explore');
      state.visibleModules = new Set(preset.visible);
      state.explode = preset.explode;
      state.xray = preset.xray;
      if (preset.explode >= 50) state.usedExplode = true;
      if (preset.xray) state.usedXray = true;

      if (explodeSlider) explodeSlider.value = String(preset.explode);
      if (explodeOut) explodeOut.textContent = `${preset.explode}%`;
      if (xrayBtn) {
        xrayBtn.setAttribute('aria-pressed', String(state.xray));
        xrayBtn.classList.toggle('is-active', state.xray);
        xrayBtn.textContent = state.xray ? 'X-Ray: On' : 'X-Ray Cutaway';
      }

      viewer.setExplode(preset.explode);
      viewer.setXray(preset.xray);
      syncViewerVisibility();
      renderModuleList();
      renderInspector();
      updateGoals();
    });
  });

  // Wire Camera Presets
  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      camBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      viewer.setCameraPreset(btn.dataset.mtCam);
    });
  });

  // Wire Engine & Planetary Drivetrain Controls
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      state.running = !state.running;
      viewer.setRunning(state.running);
      renderTelemetry();
    });
  }

  if (rpmSlider) {
    rpmSlider.addEventListener('input', () => {
      state.rpm = Number(rpmSlider.value);
      viewer.setRpm(state.rpm);
      renderTelemetry();
    });
  }

  gearBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const gearId = btn.dataset.mtGear;
      if (!GEAR_MODES[gearId]) return;
      state.gear = gearId;
      state.testedGears.add(gearId);
      viewer.setGear(gearId);
      renderTelemetry();
      updateGoals();
    });
  });

  // Wire Assembly Line Buttons
  if (assemblyNextBtn) {
    assemblyNextBtn.addEventListener('click', () => {
      const prog = getAssemblyProgress(state.installedModules);
      if (prog.nextSuggestedId) attemptInstall(prog.nextSuggestedId);
    });
  }

  if (assemblyResetBtn) {
    assemblyResetBtn.addEventListener('click', () => {
      state.installedModules.clear();
      syncViewerVisibility();
      handleModuleSelect('frame');
      if (assemblyMsg) {
        assemblyMsg.textContent = 'Line cleared! Bolt Station 1 (Vanadium Steel Ladder Frame) first.';
        assemblyMsg.dataset.tone = 'info';
      }
      renderAssemblyBar();
      renderModuleList();
      renderInspector();
    });
  }

  // Wire Inspector Actions
  if (inspFocusBtn) {
    inspFocusBtn.addEventListener('click', () => {
      const mod = getModuleById(state.selectedId);
      if (mod) viewer.setCameraPreset(mod.cameraPreset);
    });
  }

  if (inspActionBtn) {
    inspActionBtn.addEventListener('click', () => {
      if (state.mode === 'explore') toggleModuleVisibility(state.selectedId);
      else attemptInstall(state.selectedId);
    });
  }

  // Sync theme changes with 3D studio
  function syncThemeFromDom() {
    const html = document.documentElement;
    const isDark =
      html.getAttribute('data-lighting') === 'night' ||
      html.getAttribute('data-theme') === 'vaporwave' ||
      html.getAttribute('data-theme') === 'bark';
    viewer.setTheme(isDark);
  }

  if (window.SimKit?.theme?.onChange) {
    window.SimKit.theme.onChange(syncThemeFromDom);
  } else {
    syncThemeFromDom();
  }

  // Initial render
  viewer.setSelectedModule(state.selectedId);
  viewer.setGear(state.gear);
  viewer.setRpm(state.rpm);
  viewer.setRunning(state.running);
  syncViewerVisibility();
  renderModuleList();
  renderInspector();
  renderTelemetry();
  renderAssemblyBar();
  updateGoals();
})();
