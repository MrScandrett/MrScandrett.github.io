// HUD, Mission Control transport, telemetry ribbon, drawers, presets,
// sliders, keyboard shortcuts, and evidence panel for the Volcano Simulator.

import {
  clamp,
  viscosityLabel,
  vtypeName,
  matchesPresetFilter,
  formatTimelineTimestamp,
  evaluatePhase,
  computeTelemetry,
  computePdcMetrics,
} from './volcano-physics.mjs';

export function createVolcanoHUD({
  state,
  eruptions,
  getActiveEruption,
  setActiveEruption,
  getCurrentView,
  setCurrentView,
  isPlayingFn,
  setPlayingFn,
  getPlaybackSpeed,
  setPlaybackSpeed,
  getScene,
  conduitController,
  onUserInteraction,
}) {
  let rebuildTimer = 0;

  function syncSliderProgress(slider) {
    if (!slider) return;
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const val = parseFloat(slider.value);
    const minVal = Number.isFinite(min) ? min : 0;
    const maxVal = Number.isFinite(max) ? max : 100;
    const currVal = Number.isFinite(val) ? val : minVal;
    const pct = maxVal === minVal ? 0 : Math.max(0, Math.min(100, ((currVal - minVal) / (maxVal - minVal)) * 100));
    slider.style.setProperty('--range-pct', pct.toFixed(2) + '%');
  }

  function syncAllSliderProgress() {
    document.querySelectorAll('.param-row input[type="range"], #s-timeline').forEach(syncSliderProgress);
  }

  function updatePlayBtnState() {
    const btn = document.getElementById('btn-tl-play');
    if (!btn) return;
    if (isPlayingFn()) {
      btn.textContent = '⏸';
      btn.classList.add('playing');
      btn.title = 'Pause Eruption Sequence (Space)';
      btn.setAttribute('aria-label', 'Pause Eruption');
    } else {
      btn.textContent = '▶';
      btn.classList.remove('playing');
      btn.title = 'Play Eruption Sequence (Space)';
      btn.setAttribute('aria-label', 'Play Eruption');
    }
  }

  function updateTelemetryHUD() {
    const activeEruption = getActiveEruption();
    const ev = eruptions.find((e) => e.id === activeEruption) || eruptions[0];
    const record = window.VolcanoHistory?.[activeEruption] || {};
    const t = computeTelemetry({ state, ev, record, activeEruption });

    const mdrEl = document.getElementById('hud-telem-mdr');
    const meterMdrEl = document.getElementById('hud-meter-mdr');
    if (mdrEl) mdrEl.innerHTML = t.mdrHtml;
    if (meterMdrEl) meterMdrEl.style.width = t.mdrMeterPct.toFixed(1) + '%';

    const volEl = document.getElementById('hud-telem-vol');
    const veiEl = document.getElementById('hud-telem-vei');
    if (volEl) volEl.innerHTML = t.volHtml;
    if (veiEl) veiEl.textContent = t.veiText;

    const colEl = document.getElementById('hud-telem-col');
    const stratEl = document.getElementById('hud-telem-strat');
    if (colEl) colEl.innerHTML = t.colHtml;
    if (stratEl) {
      stratEl.className = t.stratClass;
      stratEl.textContent = t.stratText;
    }

    const tempEl = document.getElementById('hud-telem-temp');
    const compEl = document.getElementById('hud-telem-comp');
    if (tempEl) tempEl.innerHTML = t.tempHtml;
    if (compEl) compEl.textContent = t.compText;

    const so2El = document.getElementById('hud-telem-so2');
    if (so2El) so2El.innerHTML = t.so2Html;

    const hazardEl = document.getElementById('hud-telem-hazard');
    if (hazardEl) {
      hazardEl.className = t.hazardClass;
      hazardEl.textContent = t.hazardText;
    }
  }

  function updateReadouts() {
    const activeEruption = getActiveEruption();
    const ev = eruptions.find((e) => e.id === activeEruption);
    const historical = state.mode === 'historical';
    const record = window.VolcanoHistory?.[activeEruption] || {};
    const values = {
      ejecta: historical && record.ejecta ? record.ejecta : 'Unavailable',
      temp: historical && record.temp ? record.temp : 'Not modeled',
      col: historical && record.column ? record.column : (state.column + ' km · model input'),
      so2: historical && record.so2 ? record.so2 : 'Unavailable',
      ash: historical && record.ash ? record.ash : 'Not modeled',
      vei: historical && ev ? ev.vei + ' · historical classification' : 'Not inferred',
    };
    for (const [key, value] of Object.entries(values)) {
      const el = document.getElementById('out-' + key);
      if (el) el.textContent = value;
    }
    document.querySelectorAll('.vei-seg').forEach((seg, idx) => seg.classList.toggle('active', historical && ev && idx <= ev.vei));
    const veiBadge = document.getElementById('vei-badge');
    if (veiBadge) veiBadge.textContent = historical && ev ? 'Historical sequence · VEI ' + ev.vei : 'Hypothetical model';
    const noteEl = document.getElementById('readout-note');
    if (noteEl) {
      noteEl.textContent = historical
        ? 'Historical readouts cite published geological literature and satellite observations. Unmodeled metrics are marked unavailable.'
        : 'Hypothetical exploration model. No calibrated ejecta, temperature, SO₂ or ash-dispersal solver is available for user-adjusted parameters. Plume height is a scene input, not an observed measurement.';
    }

    const outPdcSpd = document.getElementById('out-pdc-spd');
    if (outPdcSpd) {
      const pdc = computePdcMetrics({ state, activeEruption });
      outPdcSpd.textContent = pdc.speedText;
      const outPdcDyn = document.getElementById('out-pdc-dyn');
      const outPdcTemp = document.getElementById('out-pdc-temp');
      const outPdcRunout = document.getElementById('out-pdc-runout');
      const outPdcRegime = document.getElementById('out-pdc-regime');
      if (outPdcDyn) outPdcDyn.textContent = pdc.dynText;
      if (outPdcTemp) outPdcTemp.textContent = pdc.tempText;
      if (outPdcRunout) outPdcRunout.textContent = pdc.runoutText;
      if (outPdcRegime) outPdcRegime.innerHTML = pdc.regimeHtml;
    }

    updateTelemetryHUD();
  }

  function syncMode() {
    const historical = state.mode === 'historical';
    const modeSelect = document.getElementById('eruption-mode');
    if (modeSelect) modeSelect.value = state.mode;
    const modeNote = document.getElementById('mode-note');
    if (modeNote) {
      modeNote.textContent = historical
        ? 'Documented event sequence; locked illustrative animation. Use exploration to change parameters.'
        : 'Hypothetical model — settings and flow paths do not reconstruct the selected event.';
    }
    document.querySelectorAll('#s-intensity, #s-column, #s-viscosity, #s-pyro, .type-tab').forEach((el) => {
      el.disabled = historical;
    });
    const yCard = document.querySelector('[data-id="yellowstone"]');
    if (yCard) yCard.hidden = historical;
    syncAllSliderProgress();
    conduitController.setMode(state.mode);
    const conduitToolbar = document.getElementById('conduit-toolbar');
    if (conduitToolbar) {
      conduitToolbar.style.display = state.mode === 'exploration' ? 'flex' : 'none';
    }
  }

  function applyPhase() {
    const activeEruption = getActiveEruption();
    const record = window.VolcanoHistory?.[activeEruption];
    const ev = eruptions.find((e) => e.id === activeEruption);
    const phase = evaluatePhase(record, ev, state.timeline, state.mode, state.vtype);

    const phaseLabel = document.getElementById('phase-label');
    if (phaseLabel) phaseLabel.textContent = phase.phaseLabel;
    const tlSlider = document.getElementById('s-timeline');
    if (tlSlider) tlSlider.setAttribute('aria-valuetext', phase.ariaText);

    if (phase.intensity !== null) {
      state.intensity = phase.intensity;
      state.pyro = phase.pyro;
      const sIntensity = document.getElementById('s-intensity');
      const sPyro = document.getElementById('s-pyro');
      if (sIntensity) {
        sIntensity.value = state.intensity;
        syncSliderProgress(sIntensity);
      }
      const vIntensity = document.getElementById('v-intensity');
      if (vIntensity) vIntensity.textContent = Math.round(state.intensity) + '%';
      if (sPyro) {
        sPyro.value = state.pyro;
        syncSliderProgress(sPyro);
      }
      const vPyro = document.getElementById('v-pyro');
      if (vPyro) vPyro.textContent = Math.round(state.pyro) + '%';
    }
    conduitController.setTimeline(state.timeline, state.intensity);
  }

  function updateTimelinePips() {
    const activeEruption = getActiveEruption();
    const record = window.VolcanoHistory?.[activeEruption];
    const ev = eruptions.find((e) => e.id === activeEruption);
    const phase = evaluatePhase(record, ev, state.timeline, state.mode, state.vtype);

    if (!phase.isParametric) {
      document.querySelectorAll('.tl-pip').forEach((p, idx) => {
        p.classList.toggle('active', idx === phase.activeIdx);
        p.classList.toggle('passed', idx < phase.activeIdx);
      });
    }
    const phasePill = document.getElementById('tl-phase-pill');
    const phaseTitle = document.getElementById('tl-phase-title');
    const timestampEl = document.getElementById('tl-timestamp');
    if (phasePill) phasePill.textContent = phase.phasePill;
    if (phaseTitle) phaseTitle.textContent = phase.phaseTitle;
    if (timestampEl) timestampEl.textContent = formatTimelineTimestamp(state.timeline, ev);
  }

  function rebuildTimelinePips() {
    const pipsContainer = document.getElementById('tl-pips');
    if (!pipsContainer) return;
    pipsContainer.replaceChildren();

    const record = window.VolcanoHistory?.[getActiveEruption()];
    if (!record || !record.timeline) return;

    record.timeline.forEach((frame, idx) => {
      const pip = document.createElement('button');
      pip.type = 'button';
      pip.className = 'tl-pip';
      pip.style.left = (frame.at * 100).toFixed(2) + '%';
      pip.setAttribute('aria-label', `Phase ${idx + 1}: ${frame.label}`);
      pip.title = `Phase ${idx + 1}: ${frame.label} (at ${(frame.at * 100).toFixed(0)}%)`;
      pip.innerHTML = `<span class="tl-pip-num">${idx + 1}</span>`;
      pip.addEventListener('click', (e) => {
        e.stopPropagation();
        jumpToTimeline(frame.at);
      });
      pipsContainer.appendChild(pip);
    });
  }

  function jumpToTimeline(val) {
    onUserInteraction?.();
    const prevStage = state.timeline;
    state.timeline = clamp(val, 0, 1);
    const sTl = document.getElementById('s-timeline');
    if (sTl) {
      sTl.value = state.timeline;
      syncSliderProgress(sTl);
    }
    const scene = getScene();
    if (state.timeline < prevStage || state.timeline === 0) {
      scene?.resetLavaField();
      scene?.resetPdcField();
    }
    applyPhase();
    if (state.intensity > 0) scene?.ensureEruptionAssets();
    if (scene) {
      scene.updateSky(state.intensity);
      const lavaI = (1 - state.viscosity / 100) * (state.intensity / 100);
      scene.updateTerrain(state.vtype, lavaI, state.timeline);
      scene.updateEnvironments(state.timeline);
      scene.updateLighting(state.intensity / 100);
      scene.markDirty();
    }
    updateReadouts();
    updateTimelinePips();
  }

  function stepPhase(dir) {
    const record = window.VolcanoHistory?.[getActiveEruption()];
    if (!record || !record.timeline) return;
    const frames = record.timeline;
    let idx = frames.findLastIndex((f) => state.timeline >= f.at);
    if (idx < 0) idx = 0;
    const targetIdx = clamp(idx + dir, 0, frames.length - 1);
    jumpToTimeline(frames[targetIdx].at);
  }

  function togglePlay() {
    onUserInteraction?.();
    if (state.timeline >= 1.0) jumpToTimeline(0.0);
    setPlayingFn(!isPlayingFn());
    updatePlayBtnState();
    if (isPlayingFn()) getScene()?.ensureEruptionAssets();
  }

  function togglePanel(side, open) {
    const panel = document.getElementById('panel-' + side);
    const launcher = document.getElementById('btn-open-' + side);
    if (!panel || !launcher) return;
    const willCollapse = open !== undefined ? !open : !panel.classList.contains('collapsed');
    panel.classList.toggle('collapsed', willCollapse);
    launcher.classList.toggle('visible', willCollapse);
  }

  function toggleCleanView() {
    const workspace = document.querySelector('.vol-workspace');
    const btn = document.getElementById('btn-clean-view');
    if (!workspace) return;
    const isClean = workspace.classList.toggle('hud-hidden');
    if (btn) btn.classList.toggle('active', isClean);
  }

  function setSimulationView(view) {
    onUserInteraction?.();
    setCurrentView(view);
    const stage = document.querySelector('.vol-workspace');
    const volOuter = document.getElementById('vol-outer');
    const conduitOuter = document.getElementById('conduit-outer');
    const btnToggleCutaway = document.getElementById('btn-toggle-cutaway');

    document.querySelectorAll('.view-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === view);
    });

    const telemHud = document.getElementById('vol-telemetry-hud');
    const camHud = document.getElementById('cam-director-hud');
    if (view === 'surface') {
      stage?.classList.remove('view-split', 'view-cross-section');
      stage?.classList.add('view-surface');
      if (volOuter) volOuter.style.display = 'block';
      if (conduitOuter) conduitOuter.style.display = 'none';
      if (btnToggleCutaway) btnToggleCutaway.textContent = '🔬 Inspect Subsurface Magma Conduit Cutaway';
      if (telemHud) telemHud.style.display = 'flex';
      if (camHud) camHud.style.display = 'flex';
    } else if (view === 'cross-section') {
      stage?.classList.remove('view-split', 'view-surface');
      stage?.classList.add('view-cross-section');
      if (volOuter) volOuter.style.display = 'none';
      if (conduitOuter) conduitOuter.style.display = 'flex';
      if (btnToggleCutaway) btnToggleCutaway.textContent = '🌋 Return to 3D Surface Dynamics View';
      togglePanel('left', false);
      togglePanel('right', false);
      if (telemHud) telemHud.style.display = 'none';
      if (camHud) camHud.style.display = 'none';
      conduitController.ensureEngine();
    } else if (view === 'split') {
      stage?.classList.remove('view-surface', 'view-cross-section');
      stage?.classList.add('view-split');
      if (volOuter) volOuter.style.display = 'block';
      if (conduitOuter) conduitOuter.style.display = 'flex';
      if (btnToggleCutaway) btnToggleCutaway.textContent = '🔬 View Magma Conduit Cutaway Only';
      togglePanel('left', false);
      togglePanel('right', false);
      if (telemHud) telemHud.style.display = 'flex';
      if (camHud) camHud.style.display = 'flex';
      conduitController.ensureEngine();
    }

    const gateEl = window.SimKit?.stage?.('#vol-outer', '#conduit-outer') || document.getElementById('vol-outer');
    const runFrame = window.SimKit?.frame || ((_el, fn) => window.requestAnimationFrame(fn));
    runFrame(gateEl, () => {
      getScene()?.onResize();
      conduitController.resize();
      conduitController.render(0);
    });
  }

  function loadEruption(id, { syncScene = true } = {}) {
    const ev = eruptions.find((e) => e.id === id);
    if (!ev) return;
    if (id === 'yellowstone') state.mode = 'exploration';
    else state.mode = 'historical';
    setActiveEruption(id);

    const scene = getScene();
    scene?.resetLavaField();
    scene?.resetPdcField();

    setPlayingFn(false);
    updatePlayBtnState();

    const scroll = document.getElementById('eruption-scroll');
    document.querySelectorAll('.ev-card').forEach((c) => c.classList.toggle('active', c.dataset.id === id));
    const activeCard = scroll?.querySelector(`[data-id="${id}"]`);
    if (activeCard && scroll) scroll.scrollLeft = activeCard.offsetLeft - scroll.offsetLeft - 4;

    state.timeline = 0.0;
    state.intensity = 0;
    state.column = ev.column;
    state.viscosity = ev.viscosity;
    state.pyro = ev.pyro;
    state.vtype = ev.vtype;

    const tlSlider = document.getElementById('s-timeline');
    if (tlSlider) tlSlider.value = 0;
    const sIntensity = document.getElementById('s-intensity');
    const sColumn = document.getElementById('s-column');
    const sViscosity = document.getElementById('s-viscosity');
    const sPyro = document.getElementById('s-pyro');
    if (sIntensity) sIntensity.value = 0;
    if (sColumn) sColumn.value = ev.column;
    if (sViscosity) sViscosity.value = ev.viscosity;
    if (sPyro) sPyro.value = ev.pyro;
    syncAllSliderProgress();

    const vInt = document.getElementById('v-intensity');
    const vCol = document.getElementById('v-column');
    const vVisc = document.getElementById('v-viscosity');
    const vPyro = document.getElementById('v-pyro');
    if (vInt) vInt.textContent = '0%';
    if (vCol) vCol.textContent = ev.column + ' km';
    if (vVisc) vVisc.textContent = viscosityLabel(ev.viscosity);
    if (vPyro) vPyro.textContent = ev.pyro + '%';

    document.querySelectorAll('.type-tab').forEach((t) => t.classList.toggle('active', t.dataset.vtype === ev.vtype));

    const nameBadge = document.getElementById('vol-name-badge');
    if (nameBadge) nameBadge.textContent = ev.flag + ' ' + ev.name + ' — ' + ev.year;
    const record = window.VolcanoHistory?.[id];
    if (record) {
      const descEl = document.getElementById('event-desc');
      if (descEl) descEl.textContent = record.note;
      const evidence = document.getElementById('historical-evidence');
      if (evidence) {
        evidence.replaceChildren();
        const phases = document.createElement('ol');
        record.timeline.forEach((f) => {
          const item = document.createElement('li');
          item.textContent = f.label;
          phases.append(item);
        });
        const source = document.createElement('a');
        source.href = record.source;
        source.textContent = 'Read the evidence and its context';
        evidence.append(phases, source);
      }
      const cardHost = document.getElementById('card-ch-host');
      if (cardHost) cardHost.textContent = record.host || 'Continental';
    }

    conduitController.loadBaseline(id);
    conduitController.setTimeline(0, 0);

    syncMode();
    applyPhase();
    rebuildTimelinePips();
    updateTimelinePips();

    const photoContainer = document.getElementById('event-photo-container');
    const photoImg = document.getElementById('event-photo');
    const photoCaption = document.getElementById('event-photo-caption');
    if (photoContainer && photoImg && photoCaption) {
      if (ev.photoCaption && ev.photoCredit) {
        photoImg.src = ev.photo;
        photoImg.alt = ev.photoCaption;
        photoCaption.replaceChildren();
        const capText = document.createElement('span');
        capText.className = 'plb-caption';
        capText.textContent = ev.photoCaption;
        const creditText = document.createElement('span');
        creditText.className = 'plb-credit';
        creditText.style.display = 'block';
        creditText.style.fontSize = '0.68rem';
        creditText.style.color = 'var(--text-muted, #9fb4d6)';
        creditText.style.marginTop = '0.25rem';
        creditText.textContent = ev.photoCredit;
        photoCaption.append(capText, creditText);
        photoContainer.style.display = 'block';
      } else {
        photoContainer.style.display = 'none';
      }
    }

    const videoBox = document.getElementById('event-video');
    if (videoBox) {
      videoBox.querySelectorAll('video').forEach((v) => v.pause());
      videoBox.replaceChildren();
      if (ev.video) {
        const fig = document.createElement('figure');
        fig.dataset.video = ev.video;
        const cap = document.createElement('figcaption');
        cap.textContent = ev.videoCaption || '';
        fig.append(cap);
        videoBox.append(fig);
      }
    }

    updateReadouts();
    if (syncScene && scene) {
      scene.rebuildTerrain();
      scene.updateSky(state.intensity);
      scene.updateLighting(state.intensity / 100);
      scene.updateEnvironments(state.timeline);
    }
  }

  function buildStaticChrome() {
    const veiColors = ['#90c860', '#b0e040', '#f0d030', '#f0a020', '#f06020', '#e03010', '#c01010', '#a00808', '#800000'];
    const veiBar = document.getElementById('vei-bar');
    if (veiBar) {
      veiColors.forEach((c, idx) => {
        const seg = document.createElement('div');
        seg.className = 'vei-seg' + (idx <= 5 ? ' active' : '');
        seg.style.background = c;
        veiBar.appendChild(seg);
      });
    }

    const scroll = document.getElementById('eruption-scroll');
    const activeEruption = getActiveEruption();
    if (scroll) {
      eruptions.forEach((ev) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'ev-card' + (ev.id === activeEruption ? ' active' : '');
        card.dataset.id = ev.id;
        card.innerHTML = `<div class="ev-flag">${ev.flag}</div><div class="ev-name">${ev.name}</div><div class="ev-year">${ev.year}</div><span class="ev-vei">${ev.id === 'yellowstone' ? 'Hypothetical' : 'Historical VEI ' + ev.vei}</span>`;
        card.addEventListener('click', () => {
          onUserInteraction?.();
          loadEruption(ev.id);
        });
        scroll.appendChild(card);
      });
    }

    document.getElementById('btn-cam-spin')?.classList.add('active');
  }

  function bindAllEvents() {
    function bindSlider(id, key, fmtFn) {
      const el = document.getElementById('s-' + id);
      if (!el) return;
      el.addEventListener('input', function () {
        if (state.mode !== 'exploration') return;
        onUserInteraction?.();
        state[key] = parseFloat(this.value);
        syncSliderProgress(this);
        const vel = document.getElementById('v-' + id);
        if (vel) vel.textContent = fmtFn(state[key]);
        const scene = getScene();
        if (key === 'viscosity' || key === 'intensity') {
          clearTimeout(rebuildTimer);
          rebuildTimer = setTimeout(() => {
            const lavaI = (1 - state.viscosity / 100) * (state.intensity / 100);
            scene?.updateTerrain(state.vtype, lavaI, state.timeline);
          }, 50);
        }
        if (key === 'intensity') {
          conduitController.setTimeline(state.timeline, state.intensity);
          if (state.intensity > 0) scene?.ensureEruptionAssets();
        }
        updateReadouts();
        scene?.updateSky(state.intensity);
        scene?.updateLighting(state.intensity / 100);
        scene?.markDirty();
      });
    }
    bindSlider('intensity', 'intensity', (v) => v + '%');
    bindSlider('column', 'column', (v) => v + ' km');
    bindSlider('viscosity', 'viscosity', viscosityLabel);
    bindSlider('pyro', 'pyro', (v) => v + '%');

    document.getElementById('s-timeline')?.addEventListener('input', function () {
      jumpToTimeline(parseFloat(this.value));
    });

    document.getElementById('btn-tl-play')?.addEventListener('click', togglePlay);
    document.getElementById('btn-tl-prev')?.addEventListener('click', () => stepPhase(-1));
    document.getElementById('btn-tl-next')?.addEventListener('click', () => stepPhase(1));
    document.getElementById('btn-tl-reset')?.addEventListener('click', () => {
      setPlayingFn(false);
      updatePlayBtnState();
      jumpToTimeline(0.0);
    });

    document.querySelectorAll('.tl-speed-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.tl-speed-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        setPlaybackSpeed(parseFloat(chip.dataset.speed) || 1.0);
      });
    });

    document.querySelectorAll('.cam-btn').forEach((btn) => {
      if (btn.id === 'btn-cam-spin') {
        btn.addEventListener('click', () => {
          onUserInteraction?.();
          const scene = getScene();
          const next = scene ? !scene.getAutoSpin() : !btn.classList.contains('active');
          scene?.setAutoSpin(next);
          btn.classList.toggle('active', next);
        });
      } else if (btn.dataset.cam) {
        btn.addEventListener('click', () => {
          onUserInteraction?.();
          getScene()?.setCameraPreset(btn.dataset.cam);
        });
      }
    });

    document.querySelectorAll('.panel-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const panel = tab.closest('.blender-panel');
        if (!panel) return;
        const targetTabId = tab.dataset.tab;
        panel.querySelectorAll('.panel-tab').forEach((t) => {
          t.classList.toggle('active', t === tab);
          t.setAttribute('aria-selected', String(t === tab));
        });
        panel.querySelectorAll('.panel-tab-pane').forEach((pane) => {
          pane.classList.toggle('active', pane.id === targetTabId);
        });
      });
    });

    document.getElementById('btn-close-left')?.addEventListener('click', () => togglePanel('left', false));
    document.getElementById('btn-open-left')?.addEventListener('click', () => togglePanel('left', true));
    document.getElementById('btn-close-right')?.addEventListener('click', () => togglePanel('right', false));
    document.getElementById('btn-open-right')?.addEventListener('click', () => togglePanel('right', true));
    document.getElementById('btn-clean-view')?.addEventListener('click', toggleCleanView);

    document.querySelectorAll('.preset-filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.preset-filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        const filter = chip.dataset.filter;
        document.querySelectorAll('.ev-card').forEach((card) => {
          const ev = eruptions.find((e) => e.id === card.dataset.id);
          if (ev) card.hidden = !matchesPresetFilter(ev, filter);
        });
      });
    });

    const presetScroll = document.getElementById('eruption-scroll');
    document.getElementById('btn-scroll-left')?.addEventListener('click', () => {
      presetScroll?.scrollBy({ left: -160, behavior: 'smooth' });
    });
    document.getElementById('btn-scroll-right')?.addEventListener('click', () => {
      presetScroll?.scrollBy({ left: 160, behavior: 'smooth' });
    });

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const scene = getScene();
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'KeyH' || (e.code === 'Tab' && e.altKey)) {
        e.preventDefault();
        toggleCleanView();
      } else if (e.code === 'KeyO') {
        const next = scene ? !scene.getAutoSpin() : !document.getElementById('btn-cam-spin')?.classList.contains('active');
        scene?.setAutoSpin(next);
        document.getElementById('btn-cam-spin')?.classList.toggle('active', next);
      } else if (e.code === 'KeyR') {
        setPlayingFn(false);
        updatePlayBtnState();
        jumpToTimeline(0.0);
      } else if (e.shiftKey && e.code === 'ArrowLeft') {
        e.preventDefault();
        stepPhase(-1);
      } else if (e.shiftKey && e.code === 'ArrowRight') {
        e.preventDefault();
        stepPhase(1);
      } else if (e.code === 'Digit1') {
        scene?.setCameraPreset('orbit');
      } else if (e.code === 'Digit2') {
        scene?.setCameraPreset('vent');
      } else if (e.code === 'Digit3') {
        scene?.setCameraPreset('flank');
      } else if (e.code === 'Digit4') {
        scene?.setCameraPreset('plume');
      } else if (e.code === 'Digit5') {
        scene?.setCameraPreset('flow');
      }
    });

    document.getElementById('eruption-mode')?.addEventListener('change', function () {
      onUserInteraction?.();
      const targetMode = this.value;
      if (targetMode === 'historical' && getActiveEruption() === 'yellowstone') {
        state.mode = 'historical';
        loadEruption('vesuvius79');
        return;
      }
      state.mode = targetMode;
      syncMode();
      if (state.mode === 'historical') applyPhase();
      syncAllSliderProgress();
      updateReadouts();
    });

    document.getElementById('type-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.type-tab');
      if (!btn || state.mode !== 'exploration') return;
      onUserInteraction?.();
      document.querySelectorAll('.type-tab').forEach((t) => t.classList.remove('active'));
      btn.classList.add('active');
      state.vtype = btn.dataset.vtype;
      setActiveEruption(null);
      document.querySelectorAll('.ev-card').forEach((c) => c.classList.remove('active'));
      const nameBadge = document.getElementById('vol-name-badge');
      const veiBadge = document.getElementById('vei-badge');
      if (nameBadge) nameBadge.textContent = 'Parametric ' + vtypeName(state.vtype);
      if (veiBadge) veiBadge.textContent = 'Parametric model';
      const scene = getScene();
      scene?.resetLavaField();
      scene?.resetPdcField();
      scene?.rebuildTerrain();
      rebuildTimelinePips();
      updateTimelinePips();
      applyPhase();
      updateReadouts();
    });

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => setSimulationView(btn.dataset.view));
    });

    const btnToggleCutaway = document.getElementById('btn-toggle-cutaway');
    if (btnToggleCutaway) {
      btnToggleCutaway.addEventListener('click', () => {
        setSimulationView(getCurrentView() === 'surface' ? 'cross-section' : 'surface');
      });
    }

    conduitController.bindUI();
  }

  function stepTimeline(dt) {
    const step = (dt / 32) * getPlaybackSpeed();
    const prevTimeline = state.timeline;
    state.timeline = Math.min(1.0, state.timeline + step);
    const sTl = document.getElementById('s-timeline');
    if (sTl) {
      sTl.value = state.timeline;
      syncSliderProgress(sTl);
    }
    const scene = getScene();
    if (state.timeline < prevTimeline || state.timeline === 0) {
      scene?.resetLavaField();
      scene?.resetPdcField();
    }
    applyPhase();
    if (state.intensity > 0) scene?.ensureEruptionAssets();
    if (scene) {
      scene.updateSky(state.intensity);
      const lavaI = (1 - state.viscosity / 100) * (state.intensity / 100);
      scene.updateTerrain(state.vtype, lavaI, state.timeline);
      scene.updateEnvironments(state.timeline);
      scene.updateLighting(state.intensity / 100);
    }
    updateReadouts();
    updateTimelinePips();
    if (state.timeline >= 1.0) {
      setPlayingFn(false);
      updatePlayBtnState();
    }
  }

  return {
    buildStaticChrome,
    bindAllEvents,
    loadEruption,
    stepTimeline,
    setSimulationView,
  };
}
