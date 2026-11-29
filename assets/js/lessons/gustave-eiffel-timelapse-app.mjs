import {
  CAMERA_PRESETS,
  CONSTRUCTION_PHASES,
  PAINT_FINISHES,
  TOTAL_IRON_TONNES,
  TOTAL_PARTS,
  getConstructionState,
  getInnerHalfWidth,
  getOuterHalfWidth,
} from './gustave-eiffel-timelapse-data.mjs';
import { createEiffelTimelapse3D } from './gustave-eiffel-timelapse-3d.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BASE_PLAY_SECONDS = 26; // 1 historical month per second at 1x speed

const PHASE_SHOWCASE_PROGRESS = {
  foundations: 0.08,
  'lower-legs': 0.22,
  scaffolds: 0.36,
  'first-platform': 0.46,
  'second-platform': 0.61,
  'upper-shaft': 0.78,
  summit: 0.92,
  opening: 1.0,
};

function formatRivets(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `${Math.round(n / 1000).toLocaleString('en-US')}k`;
  return String(n);
}

function createSvgFallback(container) {
  container.innerHTML = '';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 760 440');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '2D construction elevation diagram of the Eiffel Tower from 1887 to 1889');
  svg.classList.add('ge-tl-svg-diagram');

  const cx = 300;
  const groundY = 398;
  const scale = 1.15; // 300 m -> 345 px
  const sx = (m) => cx + m * scale;
  const sy = (m) => groundY - m * scale;

  function buildPolyPath(hMaxM) {
    if (hMaxM <= 3) return '';
    const steps = 18;
    const left = [];
    const right = [];
    for (let i = 0; i <= steps; i++) {
      const h = 3 + ((hMaxM - 3) * i) / steps;
      const ow = getOuterHalfWidth(h);
      left.push(`${sx(-ow).toFixed(1)},${sy(h).toFixed(1)}`);
      right.unshift(`${sx(ow).toFixed(1)},${sy(h).toFixed(1)}`);
    }
    return `M ${left.join(' L ')} L ${right.join(' L ')} Z`;
  }

  function buildInnerCutoutPath(hMaxM) {
    const hCap = Math.min(hMaxM, 134);
    if (hCap <= 3) return '';
    const steps = 10;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const h = 3 + ((hCap - 3) * i) / steps;
      const iw = getInnerHalfWidth(h);
      pts.push(`${sx(-iw).toFixed(1)},${sy(h).toFixed(1)}`);
    }
    for (let i = steps; i >= 0; i--) {
      const h = 3 + ((hCap - 3) * i) / steps;
      const iw = getInnerHalfWidth(h);
      pts.push(`${sx(iw).toFixed(1)},${sy(h).toFixed(1)}`);
    }
    return `M ${pts.join(' L ')} Z`;
  }

  svg.innerHTML = `
    <rect x="0" y="0" width="760" height="440" fill="#dbeafe" fill-opacity="0.35" rx="10" />
    <line x1="20" y1="${groundY}" x2="740" y2="${groundY}" stroke="#64748b" stroke-width="2" />
    <g id="ge-svg-scale" opacity="0">
      <rect x="470" y="${sy(69)}" width="36" height="${69 * scale}" fill="#3b82f6" fill-opacity="0.22" stroke="#1d4ed8" stroke-dasharray="4 3" />
      <text x="488" y="${sy(69) - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e3a8a">Notre-Dame 69 m</text>
      <polygon points="545,${groundY} 615,${sy(146)} 685,${groundY}" fill="#3b82f6" fill-opacity="0.18" stroke="#1d4ed8" stroke-dasharray="4 3" />
      <text x="615" y="${sy(146) - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e3a8a">Great Pyramid 146 m</text>
      <polygon points="705,${groundY} 711,${sy(169)} 717,${groundY}" fill="#3b82f6" fill-opacity="0.22" stroke="#1d4ed8" />
      <text x="711" y="${sy(169) - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e3a8a">Washington 169 m</text>
    </g>
    <g id="ge-svg-foundations">
      <rect x="${sx(-64)}" y="${groundY - 6}" width="32" height="10" fill="#9ca3af" stroke="#475569" />
      <rect x="${sx(32)}" y="${groundY - 6}" width="32" height="10" fill="#9ca3af" stroke="#475569" />
    </g>
    <g id="ge-svg-scaffolds" opacity="0">
      <polygon points="${sx(-34)},${groundY} ${sx(-24)},${sy(52)} ${sx(-14)},${groundY}" fill="#d97706" fill-opacity="0.45" stroke="#92400e" stroke-width="1.5" />
      <polygon points="${sx(-12)},${groundY} ${sx(0)},${sy(54)} ${sx(12)},${groundY}" fill="#d97706" fill-opacity="0.45" stroke="#92400e" stroke-width="1.5" />
      <polygon points="${sx(14)},${groundY} ${sx(24)},${sy(52)} ${sx(34)},${groundY}" fill="#d97706" fill-opacity="0.45" stroke="#92400e" stroke-width="1.5" />
    </g>
    <path id="ge-svg-tower" d="" fill="#8b3a2b" fill-opacity="0.72" stroke="#7c2d12" stroke-width="2" />
    <path id="ge-svg-cutout" d="" fill="#f8fafc" fill-opacity="0.88" stroke="#7c2d12" stroke-width="1.4" />
    <g id="ge-svg-decks">
      <rect id="ge-svg-deck1" x="${sx(-36)}" y="${sy(60)}" width="${72 * scale}" height="8" fill="#7c2d12" opacity="0" />
      <rect id="ge-svg-deck2" x="${sx(-21)}" y="${sy(118)}" width="${42 * scale}" height="6" fill="#7c2d12" opacity="0" />
      <rect id="ge-svg-deck3" x="${sx(-9)}" y="${sy(279)}" width="${18 * scale}" height="6" fill="#7c2d12" opacity="0" />
    </g>
    <g id="ge-svg-crane" opacity="0">
      <line x1="-10" y1="0" x2="10" y2="0" stroke="#b91c1c" stroke-width="4" />
      <line x1="0" y1="0" x2="0" y2="-16" stroke="#b91c1c" stroke-width="3" />
    </g>
    <g id="ge-svg-flag" opacity="0">
      <line x1="${cx}" y1="${sy(300)}" x2="${cx}" y2="${sy(315)}" stroke="#334155" stroke-width="2" />
      <rect x="${cx}" y="${sy(315)}" width="6" height="9" fill="#1d4ed8" />
      <rect x="${cx + 6}" y="${sy(315)}" width="6" height="9" fill="#f8fafc" />
      <rect x="${cx + 12}" y="${sy(315)}" width="6" height="9" fill="#dc2626" />
    </g>
    <g id="ge-svg-wind" opacity="0">
      <line x1="60" y1="${sy(230)}" x2="245" y2="${sy(230)}" stroke="#0284c7" stroke-width="3" stroke-dasharray="8 4" />
      <line x1="80" y1="${sy(145)}" x2="230" y2="${sy(145)}" stroke="#0284c7" stroke-width="3" stroke-dasharray="8 4" />
      <line x1="100" y1="${sy(70)}" x2="215" y2="${sy(70)}" stroke="#0284c7" stroke-width="2.5" stroke-dasharray="8 4" />
    </g>
  `;

  container.appendChild(svg);

  const towerPath = svg.querySelector('#ge-svg-tower');
  const cutoutPath = svg.querySelector('#ge-svg-cutout');
  const scaffoldsEl = svg.querySelector('#ge-svg-scaffolds');
  const deck1El = svg.querySelector('#ge-svg-deck1');
  const deck2El = svg.querySelector('#ge-svg-deck2');
  const deck3El = svg.querySelector('#ge-svg-deck3');
  const craneEl = svg.querySelector('#ge-svg-crane');
  const flagEl = svg.querySelector('#ge-svg-flag');
  const windEl = svg.querySelector('#ge-svg-wind');
  const scaleEl = svg.querySelector('#ge-svg-scale');

  let curProgress = 0;
  let curShowWind = false;
  let curShowScale = false;
  let curShowAids = true;
  let curColor = '#8b3a2b';

  function redraw() {
    const st = getConstructionState(curProgress);
    towerPath.setAttribute('d', buildPolyPath(st.heightM));
    towerPath.setAttribute('fill', curColor);
    cutoutPath.setAttribute('d', buildInnerCutoutPath(st.heightM));

    deck1El.setAttribute('opacity', st.deck1Progress > 0.2 ? '1' : '0');
    deck2El.setAttribute('opacity', st.deck2Progress > 0.2 ? '1' : '0');
    deck3El.setAttribute('opacity', st.deck3Progress > 0.2 ? '1' : '0');
    scaffoldsEl.setAttribute('opacity', curShowAids ? String(st.scaffoldProgress) : '0');
    flagEl.setAttribute('opacity', st.flagProgress > 0.4 ? '1' : '0');

    if (curShowAids && st.craneMode !== 'none') {
      craneEl.setAttribute('opacity', '1');
      craneEl.setAttribute('transform', `translate(${cx}, ${sy(st.craneHeightM).toFixed(1)})`);
    } else {
      craneEl.setAttribute('opacity', '0');
    }

    windEl.setAttribute('opacity', curShowWind ? '1' : '0');
    scaleEl.setAttribute('opacity', curShowScale ? '1' : '0');
  }

  redraw();

  return {
    setProgress(p) {
      curProgress = p;
      redraw();
    },
    setPlaying() {},
    setPaintFinish(id) {
      const spec = PAINT_FINISHES[id] || PAINT_FINISHES.venetian1889;
      curColor = `#${spec.hex.toString(16).padStart(6, '0')}`;
      redraw();
    },
    setShowWind(v) {
      curShowWind = Boolean(v);
      redraw();
    },
    setShowScale(v) {
      curShowScale = Boolean(v);
      redraw();
    },
    setShowAids(v) {
      curShowAids = Boolean(v);
      redraw();
    },
    setCameraPreset() {},
    setTheme() {},
    resize() {},
    dispose() {},
  };
}

(function initEiffelTimelapse() {
  const lab = document.getElementById('ge-tl-lab');
  if (!lab) return;

  const canvas = document.getElementById('ge-tl-canvas');
  const svgFallback = document.getElementById('ge-tl-svg-fallback');
  const playBtn = document.getElementById('ge-tl-play');
  const replayBtn = document.getElementById('ge-tl-replay');
  const scrubber = document.getElementById('ge-tl-scrubber');
  const speedBtns = Array.from(lab.querySelectorAll('[data-ge-speed]'));
  const camBtns = Array.from(lab.querySelectorAll('[data-ge-cam]'));
  const paintSelect = document.getElementById('ge-tl-paint');
  const windToggle = document.getElementById('ge-tl-toggle-wind');
  const scaleToggle = document.getElementById('ge-tl-toggle-scale');
  const aidsToggle = document.getElementById('ge-tl-toggle-aids');
  const milestonesWrap = document.getElementById('ge-tl-milestones');
  const phaseListWrap = document.getElementById('ge-tl-phase-list');

  // HUD & Telemetry readouts
  const hudDate = document.getElementById('ge-tl-hud-date');
  const hudHeight = document.getElementById('ge-tl-hud-height');
  const valDate = document.getElementById('ge-tl-val-date');
  const valMonth = document.getElementById('ge-tl-val-month');
  const valHeight = document.getElementById('ge-tl-val-height');
  const valIron = document.getElementById('ge-tl-val-iron');
  const valParts = document.getElementById('ge-tl-val-parts');
  const valRivets = document.getElementById('ge-tl-val-rivets');
  const valCrew = document.getElementById('ge-tl-val-crew');

  // Inspector readouts
  const inspBadge = document.getElementById('ge-tl-insp-badge');
  const inspTitle = document.getElementById('ge-tl-insp-title');
  const inspDates = document.getElementById('ge-tl-insp-dates');
  const inspSpecs = document.getElementById('ge-tl-insp-specs');
  const inspSummary = document.getElementById('ge-tl-insp-summary');
  const inspTrick = document.getElementById('ge-tl-insp-trick');
  const inspSafety = document.getElementById('ge-tl-insp-safety');
  const inspPaintNote = document.getElementById('ge-tl-insp-paint-note');
  const inspFocusBtn = document.getElementById('ge-tl-insp-focus');

  // Goals
  const goalComplete = document.getElementById('ge-tl-goal-complete');
  const goalScaffolds = document.getElementById('ge-tl-goal-scaffolds');
  const goalWind = document.getElementById('ge-tl-goal-wind');
  const goalScale = document.getElementById('ge-tl-goal-scale');

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const state = {
    progress: reducedMotion ? 1.0 : 0.0,
    playing: !reducedMotion,
    speed: 1,
    cameraPreset: 'hero',
    paintFinish: 'venetian1889',
    showWind: false,
    showScale: false,
    showAids: true,
    goals: {
      complete: reducedMotion,
      scaffolds: false,
      wind: false,
      scale: false,
    },
  };

  let activePhaseId = null;

  const controller3D = createEiffelTimelapse3D(canvas, {
    onUserOrbit() {
      state.cameraPreset = 'custom';
      updateCameraButtons();
    },
  });

  let viewer = controller3D;
  if (!viewer) {
    if (canvas) canvas.hidden = true;
    if (svgFallback) svgFallback.hidden = false;
    viewer = createSvgFallback(svgFallback);
  }

  // Render milestone jump buttons under the scrubber
  if (milestonesWrap) {
    milestonesWrap.innerHTML = '';
    CONSTRUCTION_PHASES.forEach((phase) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ge-tl-milestone-btn';
      btn.dataset.gePhaseJump = phase.id;
      btn.title = `${phase.badge}: ${phase.dateRange}`;
      btn.textContent = `${phase.index}. ${phase.shortTitle}`;
      btn.addEventListener('click', () => jumpToPhase(phase.id));
      milestonesWrap.appendChild(btn);
    });
  }

  // Render 8 construction phase cards in right-hand column
  if (phaseListWrap) {
    phaseListWrap.innerHTML = '';
    CONSTRUCTION_PHASES.forEach((phase) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ge-tl-phase-btn';
      btn.dataset.gePhase = phase.id;
      btn.innerHTML = `
        <span class="ge-tl-phase-num">${phase.index}</span>
        <span class="ge-tl-phase-meta">
          <strong>${phase.shortTitle}</strong>
          <small>${phase.dateRange} · ${phase.heightRangeM}</small>
        </span>
      `;
      btn.addEventListener('click', () => jumpToPhase(phase.id));
      phaseListWrap.appendChild(btn);
    });
  }

  function updateGoals() {
    if (goalComplete) goalComplete.dataset.ok = String(state.goals.complete);
    if (goalScaffolds) goalScaffolds.dataset.ok = String(state.goals.scaffolds);
    if (goalWind) goalWind.dataset.ok = String(state.goals.wind);
    if (goalScale) goalScale.dataset.ok = String(state.goals.scale);
  }

  function updateCameraButtons() {
    camBtns.forEach((btn) => {
      const active = btn.dataset.geCam === state.cameraPreset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function updatePlayButton() {
    if (!playBtn) return;
    if (state.playing) {
      playBtn.textContent = 'Pause';
      playBtn.setAttribute('aria-pressed', 'true');
    } else if (state.progress >= 0.999) {
      playBtn.textContent = 'Replay';
      playBtn.setAttribute('aria-pressed', 'false');
    } else {
      playBtn.textContent = 'Play';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function renderInspector(phase) {
    if (!phase) return;
    if (inspBadge) inspBadge.textContent = `${phase.badge} · ${phase.heightRangeM}`;
    if (inspTitle) inspTitle.textContent = phase.title;
    if (inspDates) inspDates.textContent = phase.dateRange;
    if (inspSpecs) {
      inspSpecs.innerHTML = phase.specs.map((s) => `<li>${s}</li>`).join('');
    }
    if (inspSummary) inspSummary.textContent = phase.summary;
    if (inspTrick) inspTrick.textContent = phase.engineeringTrick;
    if (inspSafety) inspSafety.textContent = phase.safetyNote;
    if (inspPaintNote) {
      const finish = PAINT_FINISHES[state.paintFinish] || PAINT_FINISHES.venetian1889;
      inspPaintNote.textContent = `${finish.label} (${finish.year}): ${finish.note}`;
    }
  }

  function syncUI() {
    const sim = getConstructionState(state.progress);

    if (scrubber) scrubber.value = String(Math.round(state.progress * 1000));
    if (hudDate) hudDate.textContent = sim.dateLabel;
    if (hudHeight) {
      const hDisplay = sim.progress >= 0.96
        ? `${Math.round(sim.flagpoleHeightM)} m (with flagpole)`
        : `${Math.round(sim.heightM)} m`;
      hudHeight.textContent = `${hDisplay} · Phase ${sim.phaseIndex}/8`;
    }

    if (valDate) valDate.textContent = sim.dateLabel;
    if (valMonth) valMonth.textContent = `Month ${sim.monthNumber} / 26`;
    if (valHeight) valHeight.textContent = `${Math.round(sim.heightM)} / 300 m`;
    if (valIron) valIron.textContent = `${sim.ironTonnes.toLocaleString('en-US')} / ${TOTAL_IRON_TONNES.toLocaleString('en-US')} t`;
    if (valParts) valParts.textContent = `${sim.partsCount.toLocaleString('en-US')} / ${TOTAL_PARTS.toLocaleString('en-US')}`;
    if (valRivets) valRivets.textContent = `${formatRivets(sim.rivetsCount)} / 2.50M`;
    if (valCrew) valCrew.textContent = `~${sim.activeCrew} workers`;

    if (sim.progress >= 0.995) {
      state.goals.complete = true;
    }
    if (sim.phase.id === 'scaffolds' || sim.phase.id === 'first-platform') {
      state.goals.scaffolds = true;
    }
    updateGoals();

    // Update phase cards & milestone ticks
    const currentIdx = sim.phaseIndex;
    lab.querySelectorAll('[data-ge-phase]').forEach((btn) => {
      const pId = btn.dataset.gePhase;
      const phaseObj = CONSTRUCTION_PHASES.find((p) => p.id === pId);
      const isActive = pId === sim.phase.id;
      const isDone = phaseObj ? phaseObj.index < currentIdx || (sim.progress >= 0.999 && phaseObj.index === 8) : false;
      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-done', isDone && !isActive);
      btn.setAttribute('aria-current', isActive ? 'step' : 'false');
    });

    lab.querySelectorAll('[data-ge-phase-jump]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.gePhaseJump === sim.phase.id);
    });

    if (activePhaseId !== sim.phase.id) {
      activePhaseId = sim.phase.id;
      renderInspector(sim.phase);
    }

    viewer.setProgress(state.progress);
    updatePlayButton();
  }

  function jumpToPhase(phaseId) {
    const targetProgress = PHASE_SHOWCASE_PROGRESS[phaseId];
    if (targetProgress === undefined) return;
    state.playing = false;
    viewer.setPlaying(false);
    state.progress = targetProgress;
    const phase = CONSTRUCTION_PHASES.find((p) => p.id === phaseId);
    if (phase && CAMERA_PRESETS[phase.cameraPreset]) {
      state.cameraPreset = phase.cameraPreset;
      viewer.setCameraPreset(phase.cameraPreset);
      updateCameraButtons();
    }
    syncUI();
  }

  // Transport controls
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (state.playing) {
        state.playing = false;
      } else {
        if (state.progress >= 0.999) state.progress = 0;
        state.playing = true;
      }
      viewer.setPlaying(state.playing);
      syncUI();
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      state.progress = 0;
      state.playing = !reducedMotion;
      viewer.setPlaying(state.playing);
      syncUI();
    });
  }

  if (scrubber) {
    scrubber.addEventListener('input', () => {
      state.playing = false;
      viewer.setPlaying(false);
      state.progress = Number(scrubber.value) / 1000;
      syncUI();
    });
  }

  speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const spd = Number(btn.dataset.geSpeed);
      if (!Number.isFinite(spd) || spd <= 0) return;
      state.speed = spd;
      speedBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetId = btn.dataset.geCam;
      if (!CAMERA_PRESETS[presetId]) return;
      state.cameraPreset = presetId;
      viewer.setCameraPreset(presetId);
      updateCameraButtons();
    });
  });

  if (paintSelect) {
    paintSelect.addEventListener('change', () => {
      state.paintFinish = paintSelect.value;
      viewer.setPaintFinish(state.paintFinish);
      const sim = getConstructionState(state.progress);
      renderInspector(sim.phase);
    });
  }

  if (windToggle) {
    windToggle.addEventListener('click', () => {
      state.showWind = !state.showWind;
      windToggle.classList.toggle('is-active', state.showWind);
      windToggle.setAttribute('aria-pressed', String(state.showWind));
      viewer.setShowWind(state.showWind);
      if (state.showWind) state.goals.wind = true;
      updateGoals();
    });
  }

  if (scaleToggle) {
    scaleToggle.addEventListener('click', () => {
      state.showScale = !state.showScale;
      scaleToggle.classList.toggle('is-active', state.showScale);
      scaleToggle.setAttribute('aria-pressed', String(state.showScale));
      viewer.setShowScale(state.showScale);
      if (state.showScale) state.goals.scale = true;
      updateGoals();
    });
  }

  if (aidsToggle) {
    aidsToggle.addEventListener('click', () => {
      state.showAids = !state.showAids;
      aidsToggle.classList.toggle('is-active', state.showAids);
      aidsToggle.setAttribute('aria-pressed', String(state.showAids));
      viewer.setShowAids(state.showAids);
    });
  }

  if (inspFocusBtn) {
    inspFocusBtn.addEventListener('click', () => {
      const sim = getConstructionState(state.progress);
      const preset = sim.phase.cameraPreset || 'hero';
      state.cameraPreset = preset;
      viewer.setCameraPreset(preset);
      updateCameraButtons();
    });
  }

  // Playback timer synced with visibility
  let lastTick = performance.now();
  let visibleOnScreen = true;

  function stepPlayback(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTick) / 1000));
    lastTick = now;

    if (state.playing && visibleOnScreen) {
      state.progress = Math.min(1, state.progress + (dt * state.speed) / BASE_PLAY_SECONDS);
      if (state.progress >= 1) {
        state.progress = 1;
        state.playing = false;
        viewer.setPlaying(false);
      }
      syncUI();
    }

    requestAnimationFrame(stepPlayback);
  }

  if (window.SimKit?.onScreen) {
    window.SimKit.onScreen(lab, (on) => {
      visibleOnScreen = on;
      lastTick = performance.now();
    });
  }

  // Theme integration (watch data-lighting + all dark themes)
  const DARK_THEMES = new Set(['night', 'vaporwave', 'bark', 'mandelbrot', 'lavalamp']);

  function syncThemeFromDom() {
    const html = document.documentElement;
    const body = document.body;
    const isDark =
      html.getAttribute('data-lighting') === 'night' ||
      body?.getAttribute('data-lighting') === 'night' ||
      DARK_THEMES.has(html.getAttribute('data-theme')) ||
      DARK_THEMES.has(body?.getAttribute('data-theme'));
    viewer.setTheme(isDark);
  }

  if (window.SimKit?.theme?.onChange) {
    window.SimKit.theme.onChange(syncThemeFromDom);
  }
  const themeObserver = new MutationObserver(syncThemeFromDom);
  const themeWatchOpts = { attributes: true, attributeFilter: ['data-lighting', 'data-theme', 'data-theme-mode', 'class'] };
  themeObserver.observe(document.documentElement, themeWatchOpts);
  if (document.body) themeObserver.observe(document.body, themeWatchOpts);
  syncThemeFromDom();

  viewer.setPlaying(state.playing);
  viewer.setPaintFinish(state.paintFinish);
  viewer.setShowAids(state.showAids);
  syncUI();
  requestAnimationFrame(stepPlayback);
})();
