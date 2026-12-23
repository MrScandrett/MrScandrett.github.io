import {
  EAR_MODULES,
  EAR_PRESETS,
  computeRelayState,
  getModuleById,
} from './human-ear-data.mjs';
import { createEar3D } from './human-ear-3d.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

const SVG_EXPLODE_OFFSETS = {
  pinna: [-46, 4],
  temporal_bone: [0, -34],
  tympanic: [-18, 8],
  ossicles: [0, -24],
  eustachian: [6, 34],
  vestibule: [18, -32],
  cochlea: [32, 10],
  nerve: [52, -8],
};

function createSvgFallback(container, onSelectModule) {
  container.innerHTML = '';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 760 400');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    'Interactive 2D cutaway of the 8 anatomical structures of the human ear',
  );
  svg.classList.add('ear-svg-diagram');

  svg.innerHTML = `
    <defs>
      <linearGradient id="ear-bg-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#ccfbf1" stop-opacity="0.15"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="760" height="400" fill="url(#ear-bg-grad)" rx="10"/>
    <g data-ear-module="temporal_bone" tabindex="0" role="button" aria-label="Temporal Bone and Mastoid Air Cells">
      <path d="M185 88 L590 88 Q630 140 605 268 L415 292 L185 268 Z" fill="#e9dec8" fill-opacity="0.85" stroke="#94a3b8" stroke-width="2"/>
      <text x="395" y="76" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">2 · Temporal Bone &amp; Mastoid</text>
    </g>
    <g data-ear-module="eustachian" tabindex="0" role="button" aria-label="Tympanic Cavity, Round Window and Eustachian Tube">
      <ellipse cx="332" cy="196" rx="52" ry="60" fill="#c97476" fill-opacity="0.72" stroke="#9f1239" stroke-width="2"/>
      <path d="M334 252 L422 336" fill="none" stroke="#c97476" stroke-width="22" stroke-linecap="round"/>
      <circle cx="388" cy="222" r="10" fill="#5eead4" stroke="#0f766e" stroke-width="2"/>
      <text x="415" y="360" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">5 · Eustachian Tube &amp; Round Window</text>
    </g>
    <g data-ear-module="pinna" tabindex="0" role="button" aria-label="Auricle (Pinna) and External Auditory Canal">
      <path d="M98 112 C48 118 42 252 96 276 C122 288 134 252 134 224 L274 214 L274 176 L132 164 C132 132 118 110 98 112 Z" fill="#e3ad91" stroke="#b45309" stroke-width="2"/>
      <path d="M116 153 C116 126 92 120 78 139 C57 168 61 223 80 249" fill="none" stroke="#f7c9aa" stroke-width="8" stroke-linecap="round"/>
      <path d="M84 237 Q67 212 84 181 Q94 165 88 148 M83 183 Q98 168 108 168" fill="none" stroke="#ab6955" stroke-width="5" stroke-linecap="round"/>
      <path d="M96 177 Q79 196 93 217 Q103 226 116 211 Q126 202 140 203 C184 198 220 206 272 199 L272 186 C220 193 177 183 136 190 Q120 192 116 181 Q109 168 96 177Z" fill="#a96557"/>
      <path d="M127 182 Q106 182 114 201 Q119 210 127 202" fill="#e7ad90" stroke="#ae715c" stroke-width="2"/>
      <text x="148" y="302" text-anchor="middle" font-size="11" font-weight="700" fill="#0f766e">1 · Pinna &amp; Ear Canal</text>
    </g>
    <g data-ear-module="tympanic" tabindex="0" role="button" aria-label="Tympanic Membrane (Eardrum)">
      <ellipse cx="282" cy="195" rx="14" ry="34" transform="rotate(-12 282 195)" fill="#cffafe" fill-opacity="0.88" stroke="#0891b2" stroke-width="3"/>
      <text x="275" y="252" text-anchor="middle" font-size="11" font-weight="700" fill="#0891b2">3 · Eardrum</text>
    </g>
    <g data-ear-module="ossicles" tabindex="0" role="button" aria-label="Auditory Ossicles: Malleus, Incus and Stapes">
      <path d="M286 192 L310 146 L342 152 L352 192 L386 192" fill="none" stroke="#fbf6ea" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M286 192 L310 146 L342 152 L352 192 L386 192" fill="none" stroke="#d97706" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="330" y="128" text-anchor="middle" font-size="11" font-weight="700" fill="#b45309">4 · Malleus, Incus &amp; Stapes</text>
    </g>
    <g data-ear-module="vestibule" tabindex="0" role="button" aria-label="Vestibule and Three Semicircular Canals">
      <path d="M405 172 C385 104 445 86 456 154 C486 96 520 132 478 176" fill="none" stroke="#38bdf8" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="430" cy="176" rx="28" ry="22" fill="#06b6d4" fill-opacity="0.72" stroke="#2563eb" stroke-width="2"/>
      <text x="454" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#1d4ed8">6 · Semicircular Canals</text>
    </g>
    <g data-ear-module="cochlea" tabindex="0" role="button" aria-label="Spiral Cochlea and Basilar Membrane">
      <path d="M454 202 C486 160 554 168 556 212 C558 256 496 266 486 226 C478 198 524 190 526 214" fill="none" stroke="#7c3aed" stroke-width="18" stroke-linecap="round"/>
      <path d="M454 202 C486 160 554 168 556 212 C558 256 496 266 486 226 C478 198 524 190 526 214" fill="none" stroke="#67e8f9" stroke-width="6" stroke-linecap="round"/>
      <text x="524" y="280" text-anchor="middle" font-size="11" font-weight="700" fill="#6d28d9">7 · Spiral Cochlea</text>
    </g>
    <g data-ear-module="nerve" tabindex="0" role="button" aria-label="Vestibulocochlear Nerve (Cranial Nerve VIII)">
      <path d="M458 172 L688 182 M546 212 L688 186" fill="none" stroke="#c084fc" stroke-width="14" stroke-linecap="round"/>
      <text x="645" y="160" text-anchor="middle" font-size="11" font-weight="700" fill="#7e22ce">8 · CN VIII Nerve</text>
    </g>
  `;

  const groups = new Map();
  svg.querySelectorAll('[data-ear-module]').forEach((el) => {
    const id = el.dataset.earModule;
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
  let selectedId = 'cochlea';
  const visibleMap = new Map(EAR_MODULES.map((m) => [m.id, true]));

  function renderSvg() {
    for (const [id, el] of groups.entries()) {
      el.style.display = visibleMap.get(id) ? '' : 'none';
      const [dx, dy] = SVG_EXPLODE_OFFSETS[id] || [0, 0];
      el.setAttribute(
        'transform',
        `translate(${(dx * currentExplode).toFixed(1)}, ${(dy * currentExplode).toFixed(1)})`,
      );
      el.style.opacity = currentXray && id === 'temporal_bone' ? '0.28' : '1';
      el.classList.toggle('is-selected', id === selectedId);
    }
  }

  return {
    setRelayState() {},
    setExplode(percent) {
      currentExplode = Math.max(0, Math.min(1, Number(percent) / 100));
      renderSvg();
    },
    setXray(enabled) {
      currentXray = Boolean(enabled);
      renderSvg();
    },
    setModuleVisible(id, visible) {
      visibleMap.set(id, Boolean(visible));
      renderSvg();
    },
    setSelectedModule(id) {
      selectedId = id;
      renderSvg();
    },
    setRunning() {},
    setCameraPreset() {},
    setTheme() {},
    resize() {},
    dispose() {},
  };
}

(function initHumanEarLab() {
  const lab = document.getElementById('ear-lab');
  if (!lab) return;

  const canvas = document.getElementById('ear-canvas');
  const svgFallback = document.getElementById('ear-svg-fallback');
  const modeTabs = [...lab.querySelectorAll('[data-ear-mode]')];
  const presetBtns = [...lab.querySelectorAll('[data-ear-preset]')];
  const xrayBtn = document.getElementById('ear-xray-btn');
  const blockageBtn = document.getElementById('ear-blockage-btn');
  const camBtns = [...lab.querySelectorAll('[data-ear-cam]')];

  const explodeSlider = document.getElementById('ear-explode');
  const explodeOut = document.getElementById('ear-explode-out');
  const freqSlider = document.getElementById('ear-freq');
  const freqOut = document.getElementById('ear-freq-value');
  const dbSlider = document.getElementById('ear-db');
  const dbOut = document.getElementById('ear-db-value');

  const playBtn = document.getElementById('ear-play');
  const audioBtn = document.getElementById('ear-audio');

  const hudMode = document.getElementById('ear-hud-mode');
  const hudMeta = document.getElementById('ear-hud-meta');
  const statPath = document.getElementById('ear-stat-path');
  const statGain = document.getElementById('ear-stat-gain');
  const statZone = document.getElementById('ear-stat-zone');
  const statNerve = document.getElementById('ear-stat-nerve');
  const readoutEl = document.getElementById('ear-lab-readout');

  const moduleListEl = document.getElementById('ear-module-list');
  const inspBadge = document.getElementById('ear-insp-badge');
  const inspTitle = document.getElementById('ear-insp-title');
  const inspTagline = document.getElementById('ear-insp-tagline');
  const inspSpecs = document.getElementById('ear-insp-specs');
  const inspStructure = document.getElementById('ear-insp-structure');
  const inspPhysiology = document.getElementById('ear-insp-physiology');
  const inspClinical = document.getElementById('ear-insp-clinical');
  const inspFocusBtn = document.getElementById('ear-insp-focus');
  const inspToggleBtn = document.getElementById('ear-insp-toggle');

  const goalInspect = document.getElementById('ear-goal-inspect');
  const goalExplode = document.getElementById('ear-goal-explode');
  const goalPitch = document.getElementById('ear-goal-pitch');
  const goalBone = document.getElementById('ear-goal-bone');

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const state = {
    mode: 'air',
    freqHz: 1000,
    loudnessDb: 60,
    blockage: false,
    explode: 0,
    xray: false,
    running: !reducedMotion,
    soundOn: false,
    selectedId: 'cochlea',
    visibleModules: new Set(EAR_MODULES.map((m) => m.id)),
    inspectedIds: new Set(['cochlea']),
    usedExplode: false,
    usedXray: false,
    sawLowPitch: false,
    sawHighPitch: false,
    testedBoneBypass: false,
  };

  let viewer = createEar3D(canvas, {
    onSelectModule: (id) => handleModuleSelect(id),
  });

  if (!viewer) {
    if (canvas) canvas.hidden = true;
    if (svgFallback) svgFallback.hidden = false;
    viewer = createSvgFallback(svgFallback, (id) => handleModuleSelect(id));
  }

  // Optional gentle sine tone (off by default, strictly capped gain)
  let audioCtx = null;
  let osc = null;
  let gainNode = null;

  function stopTone() {
    if (!audioCtx || !gainNode) return;
    const now = audioCtx.currentTime;
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setTargetAtTime(0.0001, now, 0.03);
  }

  function syncTone(relayState) {
    if (!state.soundOn || !state.running || document.hidden) {
      stopTone();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioCtor();
      osc = audioCtx.createOscillator();
      gainNode = audioCtx.createGain();
      osc.type = 'sine';
      gainNode.gain.value = 0.0001;
      osc.connect(gainNode).connect(audioCtx.destination);
      osc.start();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    osc.frequency.setTargetAtTime(relayState.freqHz, now, 0.03);
    const targetGain = Math.max(0.002, relayState.cochleaAmp * 0.055);
    gainNode.gain.setTargetAtTime(targetGain, now, 0.04);
  }

  function updateGoals() {
    if (goalInspect) {
      goalInspect.dataset.ok = String(state.inspectedIds.size >= EAR_MODULES.length);
    }
    if (goalExplode) {
      goalExplode.dataset.ok = String(state.usedExplode && state.usedXray);
    }
    if (goalPitch) {
      goalPitch.dataset.ok = String(state.sawLowPitch && state.sawHighPitch);
    }
    if (goalBone) {
      goalBone.dataset.ok = String(state.testedBoneBypass);
    }
  }

  function renderRelayTelemetry() {
    const relay = computeRelayState({
      mode: state.mode,
      freqHz: state.freqHz,
      loudnessDb: state.loudnessDb,
      blockage: state.blockage,
    });

    if (relay.freqHz <= 400) state.sawLowPitch = true;
    if (relay.freqHz >= 4000) state.sawHighPitch = true;
    if (state.mode === 'bone' && state.blockage) state.testedBoneBypass = true;

    viewer.setRelayState(relay);
    syncTone(relay);

    // A schematic envelope rises toward the tuned region and falls steeply beyond it.
    const peakX = 12 + relay.place * 296;
    const height = 35 * relay.cochleaAmp;
    const points = [];
    for (let x = 12; x <= 308; x += 2) {
      const width = x < peakX ? 34 : 13;
      const offset = (x - peakX) / width;
      points.push(`L${x} ${(40 - height * Math.exp(-0.5 * offset * offset)).toFixed(2)}`);
    }
    document.getElementById('ear-response-curve').setAttribute('d', `M12 40 ${points.join(' ')} L308 40Z`);
    const marker = document.getElementById('ear-response-peak');
    marker.setAttribute('cx', peakX);
    marker.setAttribute('cy', 40 - height);

    if (freqOut) freqOut.textContent = `${relay.freqHz} Hz`;
    if (dbOut) dbOut.textContent = `${relay.loudnessDb} dB`;
    if (explodeOut) explodeOut.textContent = `${state.explode}%`;

    if (hudMode) {
      hudMode.textContent = state.mode === 'air' ? 'Air Conduction' : 'Bone Conduction';
    }
    if (hudMeta) {
      hudMeta.textContent = `${relay.freqHz} Hz · ${relay.loudnessDb} dB`;
    }

    if (statPath) {
      statPath.textContent =
        state.mode === 'air' ? 'Outer → Middle → Cochlea' : 'Skull Bone → Cochlea';
    }
    if (statGain) {
      statGain.textContent =
        state.mode === 'bone'
          ? 'Bypassed (bone drive)'
          : state.blockage
            ? 'Damped (blocked)'
            : '~20× pressure boost';
    }
    if (statZone) statZone.textContent = relay.regionLabel;
    if (statNerve) statNerve.textContent = `${Math.round(relay.cochleaAmp * 100)}%`;
    if (readoutEl) readoutEl.textContent = relay.hearingStatus;

    modeTabs.forEach((tab) => {
      const active = tab.dataset.earMode === state.mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    if (blockageBtn) {
      blockageBtn.setAttribute('aria-pressed', String(state.blockage));
      blockageBtn.textContent = state.blockage
        ? 'Middle-Ear Blockage: On'
        : 'Simulate Blockage';
    }

    if (xrayBtn) {
      xrayBtn.setAttribute('aria-pressed', String(state.xray));
      xrayBtn.classList.toggle('is-active', state.xray);
      xrayBtn.textContent = state.xray ? 'X-Ray Bone: On' : 'X-Ray Bone';
    }

    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(state.running));
      playBtn.textContent = state.running ? 'Pause Wave' : 'Play Wave';
    }

    if (audioBtn) {
      audioBtn.setAttribute('aria-pressed', String(state.soundOn));
      audioBtn.textContent = state.soundOn ? 'Tone On' : 'Tone Off';
    }

    updateGoals();
  }

  function renderModuleList() {
    if (!moduleListEl) return;
    moduleListEl.innerHTML = '';

    for (const mod of EAR_MODULES) {
      const card = document.createElement('div');
      card.className = 'ear-mod-chip';
      if (mod.id === state.selectedId) card.classList.add('is-selected');
      const isVisible = state.visibleModules.has(mod.id);
      if (!isVisible) card.classList.add('is-dimmed');

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'ear-mod-select';
      mainBtn.dataset.earModuleBtn = mod.id;
      mainBtn.innerHTML = `
        <span class="ear-mod-num" style="background:${mod.accent}">${mod.order}</span>
        <span class="ear-mod-name">${mod.shortName}</span>
      `;
      mainBtn.addEventListener('click', () => handleModuleSelect(mod.id));
      card.appendChild(mainBtn);

      const visBtn = document.createElement('button');
      visBtn.type = 'button';
      visBtn.className = 'ear-mod-vis';
      visBtn.setAttribute('aria-pressed', String(isVisible));
      visBtn.setAttribute('aria-label', `${isVisible ? 'Hide' : 'Show'} ${mod.name}`);
      visBtn.textContent = isVisible ? 'Show' : 'Off';
      visBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleModuleVisibility(mod.id);
      });
      card.appendChild(visBtn);

      moduleListEl.appendChild(card);
    }
  }

  function renderInspector() {
    const mod = getModuleById(state.selectedId) || EAR_MODULES[0];
    if (inspBadge) {
      inspBadge.textContent = `Stage ${mod.order} · ${mod.region}`;
      inspBadge.style.background = mod.accent;
    }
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

    if (inspStructure) inspStructure.textContent = mod.structure;
    if (inspPhysiology) inspPhysiology.textContent = mod.physiology;
    if (inspClinical) inspClinical.textContent = mod.clinicalNote;

    if (inspToggleBtn) {
      const visible = state.visibleModules.has(mod.id);
      inspToggleBtn.textContent = visible ? 'Hide Layer' : 'Show Layer';
    }
  }

  function syncViewerVisibility() {
    for (const mod of EAR_MODULES) {
      viewer.setModuleVisible(mod.id, state.visibleModules.has(mod.id));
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
    if (state.visibleModules.has(id)) state.visibleModules.delete(id);
    else state.visibleModules.add(id);
    syncViewerVisibility();
    renderModuleList();
    renderInspector();
  }

  function setCameraButtonActive(camId) {
    camBtns.forEach((btn) => {
      const active = btn.dataset.earCam === camId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  // Mode Tabs (Air vs. Bone Conduction)
  modeTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      state.mode = tab.dataset.earMode === 'bone' ? 'bone' : 'air';
      renderRelayTelemetry();
    });
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % modeTabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + modeTabs.length) % modeTabs.length;
      if (next !== null) {
        e.preventDefault();
        modeTabs[next].focus();
        state.mode = modeTabs[next].dataset.earMode === 'bone' ? 'bone' : 'air';
        renderRelayTelemetry();
      }
    });
  });

  // Quick Presets
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = EAR_PRESETS[btn.dataset.earPreset];
      if (!preset) return;
      state.visibleModules = new Set(preset.visible);
      state.explode = preset.explode;
      state.xray = preset.xray;
      if (preset.explode >= 50) state.usedExplode = true;
      if (preset.xray) state.usedXray = true;

      if (explodeSlider) explodeSlider.value = String(preset.explode);
      viewer.setExplode(preset.explode);
      viewer.setXray(preset.xray);
      syncViewerVisibility();
      if (preset.camera) {
        setCameraButtonActive(preset.camera);
        viewer.setCameraPreset(preset.camera);
      }
      if (preset.selected) {
        handleModuleSelect(preset.selected);
      } else {
        renderModuleList();
        renderInspector();
      }
      renderRelayTelemetry();
    });
  });

  // X-Ray Bone Toggle
  if (xrayBtn) {
    xrayBtn.addEventListener('click', () => {
      state.xray = !state.xray;
      if (state.xray) state.usedXray = true;
      viewer.setXray(state.xray);
      renderRelayTelemetry();
    });
  }

  // Middle-Ear Blockage Toggle
  if (blockageBtn) {
    blockageBtn.addEventListener('click', () => {
      state.blockage = !state.blockage;
      renderRelayTelemetry();
    });
  }

  // Camera Presets
  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const camId = btn.dataset.earCam;
      setCameraButtonActive(camId);
      viewer.setCameraPreset(camId);
    });
  });

  // Sliders
  if (explodeSlider) {
    explodeSlider.addEventListener('input', () => {
      state.explode = Number(explodeSlider.value);
      if (state.explode >= 50) state.usedExplode = true;
      if (explodeOut) explodeOut.textContent = `${state.explode}%`;
      viewer.setExplode(state.explode);
      updateGoals();
    });
  }

  if (freqSlider) {
    freqSlider.addEventListener('input', () => {
      state.freqHz = Number(freqSlider.value);
      renderRelayTelemetry();
    });
  }

  if (dbSlider) {
    dbSlider.addEventListener('input', () => {
      state.loudnessDb = Number(dbSlider.value);
      renderRelayTelemetry();
    });
  }

  // Wave Play/Pause & Audio Tone
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      state.running = !state.running;
      viewer.setRunning(state.running);
      renderRelayTelemetry();
    });
  }

  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      renderRelayTelemetry();
    });
  }

  document.addEventListener('visibilitychange', () => {
    const relay = computeRelayState({
      mode: state.mode,
      freqHz: state.freqHz,
      loudnessDb: state.loudnessDb,
      blockage: state.blockage,
    });
    syncTone(relay);
  });

  // Inspector Buttons
  if (inspFocusBtn) {
    inspFocusBtn.addEventListener('click', () => {
      const mod = getModuleById(state.selectedId);
      if (!mod) return;
      setCameraButtonActive(mod.cameraPreset);
      viewer.setCameraPreset(mod.cameraPreset);
    });
  }

  if (inspToggleBtn) {
    inspToggleBtn.addEventListener('click', () => {
      toggleModuleVisibility(state.selectedId);
    });
  }

  // Theme sync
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

  // Initial sync
  viewer.setSelectedModule(state.selectedId);
  viewer.setRunning(state.running);
  syncViewerVisibility();
  renderModuleList();
  renderInspector();
  renderRelayTelemetry();
})();
