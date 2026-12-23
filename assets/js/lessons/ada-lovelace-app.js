import {
  CARD_DECK_PRESETS,
  CHALLENGES,
  LOOM_COLS,
  LOOM_NOTES,
  NOTE_G_PRESETS,
  PRESET_ORDER,
  TRACE_EXERCISES,
  buildEngineTrace,
  checkTraceSubmission,
  cloneLoomGrid,
  decodeBinaryCard,
  decodeDecimalCard,
  encodeBinaryCard,
  encodeDecimalCard,
  encodeLoomColumn,
  evaluateChallenges,
  executeCardDeck,
  generateDeckPython,
} from './ada-lovelace-engine.js';

(function () {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Gentle Web Audio Synth (User-Gesture Only) ──────────────────────────── */
  let sharedAudioCtx = null;
  function getAudioCtx() {
    if (!sharedAudioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playTone(freq, duration = 0.14, type = 'triangle', gainPeak = 0.05) {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    } catch {
      /* Audio blocked or unavailable */
    }
  }

  /* ── Challenge Tracker & Studio Navigation ───────────────────────────────── */
  const challengeProgress = {};
  const challengePill = document.getElementById('al-challenge-pill');
  const challengeDrawer = document.getElementById('al-challenges-drawer');
  const challengeList = document.getElementById('al-challenges-list');
  const challengeCloseBtn = document.getElementById('al-challenges-close');

  const modeTabs = [...document.querySelectorAll('[data-al-tab]')];
  const modePanels = [...document.querySelectorAll('[data-al-panel]')];
  let activeTab = 'engine';

  function renderChallenges() {
    const items = evaluateChallenges(challengeProgress);
    const doneCount = items.filter((c) => c.completed).length;
    if (challengePill) {
      challengePill.textContent = `Challenges: ${doneCount} / ${items.length}`;
    }
    if (!challengeList) return;
    challengeList.innerHTML = '';
    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = `al-challenge-item${item.completed ? ' is-done' : ''}`;

      const top = document.createElement('div');
      top.className = 'al-challenge-top';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const badge = document.createElement('span');
      badge.className = 'al-challenge-state';
      badge.textContent = item.completed ? 'Done ✓' : 'Try it';
      top.append(title, badge);

      const desc = document.createElement('p');
      desc.textContent = item.description;

      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'al-mini-btn';
      goBtn.textContent = item.completed ? 'Revisit workspace' : 'Go to workspace →';
      goBtn.addEventListener('click', () => {
        switchModeTab(item.tab);
        if (item.preset && presetSelect) {
          presetSelect.value = item.preset;
          loadPreset(item.preset);
        }
        toggleChallengesDrawer(false);
      });

      card.append(top, desc, goBtn);
      challengeList.appendChild(card);
    });
  }

  function markChallenge(id) {
    if (challengeProgress[id]) return;
    challengeProgress[id] = true;
    renderChallenges();
    const ch = CHALLENGES.find((c) => c.id === id);
    if (ch) {
      window.LessonContent?.toast?.(`✓ Challenge complete: ${ch.title}`);
    }
  }

  function toggleChallengesDrawer(force) {
    if (!challengeDrawer || !challengePill) return;
    const open = typeof force === 'boolean' ? force : challengeDrawer.hidden;
    challengeDrawer.hidden = !open;
    challengePill.setAttribute('aria-expanded', String(open));
  }

  challengePill?.addEventListener('click', () => toggleChallengesDrawer());
  challengeCloseBtn?.addEventListener('click', () => toggleChallengesDrawer(false));

  function resizeAllCanvases() {
    engineSim2d?.resize();
    deckSim2d?.resize();
    loomSim2d?.resize();
  }

  function switchModeTab(tabId) {
    activeTab = tabId;
    modeTabs.forEach((btn) => {
      const isMatch = btn.dataset.alTab === tabId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
      btn.tabIndex = isMatch ? 0 : -1;
    });
    modePanels.forEach((panel) => {
      panel.hidden = panel.dataset.alPanel !== tabId;
    });
    if (tabId !== 'engine') pauseEngine();
    if (tabId !== 'loom') stopLoomPlayback();
    requestAnimationFrame(() => {
      resizeAllCanvases();
      window.dispatchEvent(new Event('resize'));
    });
  }

  document.addEventListener('creation-app-resize', () => {
    requestAnimationFrame(resizeAllCanvases);
  });

  modeTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchModeTab(btn.dataset.alTab));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % modeTabs.length
            : (idx - 1 + modeTabs.length) % modeTabs.length;
        modeTabs[nextIdx].focus();
        switchModeTab(modeTabs[nextIdx].dataset.alTab);
      }
    });
  });

  /* ============================================================================
     TAB 1: NOTE G ANALYTICAL ENGINE STUDIO
     ============================================================================ */
  const engineCanvas = document.getElementById('al-engine-canvas');
  const presetSelect = document.getElementById('al-preset-select');
  const bugToggleBtn = document.getElementById('al-bug-toggle');
  const backBtn = document.getElementById('al-back');
  const playBtn = document.getElementById('al-play');
  const nextBtn = document.getElementById('al-next');
  const resetBtn = document.getElementById('al-reset');
  const speedSelect = document.getElementById('al-speed-select');
  const soundBtn = document.getElementById('al-sound-toggle');
  const seekSlider = document.getElementById('al-seek');

  const stepReadout = document.getElementById('al-step-readout');
  const hudLeft = document.getElementById('al-hud-left');
  const hudRight = document.getElementById('al-hud-right');
  const statStep = document.getElementById('al-stat-step');
  const statOp = document.getElementById('al-stat-op');
  const statRead = document.getElementById('al-stat-read');
  const statWrite = document.getElementById('al-stat-write');

  const narrationBox = document.getElementById('al-narration-box');
  const phasePill = document.getElementById('al-phase-pill');
  const narrationText = document.getElementById('al-narration-text');
  const tapeBar = document.getElementById('al-tape-bar');
  const storeBody = document.getElementById('al-store-tbody');
  const tableBody = document.getElementById('al-1843-tbody');
  const pythonOut = document.getElementById('al-python-out');
  const copyPythonBtn = document.getElementById('al-copy-python');

  const inspTabs = [...document.querySelectorAll('[data-al-insp-tab]')];
  const inspPanels = [...document.querySelectorAll('[data-al-insp-panel]')];

  let currentPresetId = 'note-g-n1';
  let injectOp4Bug = false;
  let currentTrace = buildEngineTrace(currentPresetId, { injectOp4Bug });
  let stepIdx = 0;
  let enginePlaying = false;
  let engineTimer = null;
  let engineSound = false;
  let gearAngle = 0;
  let transitionStart = -Infinity;
  let engineSim2d = null;
  let deckSim2d = null;
  let colHitboxes = [];
  let hoveredColId = null;

  if (presetSelect) {
    PRESET_ORDER.forEach((id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = NOTE_G_PRESETS[id].shortTitle;
      presetSelect.appendChild(opt);
    });
    presetSelect.value = currentPresetId;
  }

  function updateEngineChallenges(step) {
    if (!step) return;
    if (step.bugActive) markChallenge('catch-1843-bug');
    const produced = (label) =>
      step.tape.some((t) => t.label === label && !t.isBuggy && !t.preloaded);
    if (!injectOp4Bug && produced('B1')) {
      markChallenge('run-note-g');
    }
    if (!injectOp4Bug && produced('B7')) {
      markChallenge('witness-inner-loop');
    }
  }

  function pauseEngine() {
    if (engineTimer) {
      clearInterval(engineTimer);
      engineTimer = null;
    }
    enginePlaying = false;
    if (playBtn) {
      playBtn.textContent = 'Play';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function scheduleEnginePlayback() {
    if (engineTimer) clearInterval(engineTimer);
    const speed = Number(speedSelect?.value || 2);
    const delayMs = Math.max(220, 1500 - speed * 250);
    engineTimer = setInterval(() => {
      if (stepIdx < currentTrace.steps.length - 1) {
        stepIdx += 1;
        transitionStart = performance.now();
        gearAngle += 0.7;
        playEngineTick();
        renderEngine();
      } else {
        pauseEngine();
        renderEngine();
      }
    }, delayMs);
  }

  function playEngine() {
    if (enginePlaying) return;
    if (stepIdx >= currentTrace.steps.length - 1) stepIdx = 0;
    enginePlaying = true;
    if (playBtn) {
      playBtn.textContent = 'Pause';
      playBtn.setAttribute('aria-pressed', 'true');
    }
    scheduleEnginePlayback();
    renderEngine();
  }

  function seekEngine(nextIndex) {
    pauseEngine();
    stepIdx = Math.max(0, Math.min(currentTrace.steps.length - 1, nextIndex));
    transitionStart = performance.now();
    gearAngle += 0.7;
    playEngineTick();
    renderEngine();
  }

  function playEngineTick() {
    if (!engineSound) return;
    const step = currentTrace.steps[stepIdx];
    if (!step) return;
    if (step.bugActive) playTone(145, 0.2, 'sawtooth', 0.04);
    else if (step.opNum === 24) playTone(660, 0.22, 'sine', 0.05);
    else playTone(260 + (step.opNum % 8) * 32, 0.08, 'triangle', 0.03);
  }

  function loadPreset(presetId, preserveStep = false) {
    pauseEngine();
    currentPresetId = presetId;
    const preset = NOTE_G_PRESETS[presetId];
    if (bugToggleBtn) {
      bugToggleBtn.disabled = !preset.supportsBug;
      if (!preset.supportsBug) {
        injectOp4Bug = false;
        bugToggleBtn.setAttribute('aria-pressed', 'false');
        bugToggleBtn.textContent = '1843 Op 4 Bug: Off';
      }
    }
    currentTrace = buildEngineTrace(currentPresetId, { injectOp4Bug });
    stepIdx = preserveStep
      ? Math.min(stepIdx, currentTrace.steps.length - 1)
      : 0;
    if (seekSlider) {
      seekSlider.max = String(currentTrace.steps.length);
      seekSlider.value = String(stepIdx + 1);
    }
    renderStatic1843Table();
    renderEngine();
  }

  function renderStatic1843Table() {
    if (!tableBody) return;
    if (!currentTrace.tableRows.length) {
      tableBody.innerHTML =
        '<tr><td colspan="3">Warm-Up preset uses whole numbers. Switch to any Note G preset to inspect Ada’s 25 operations.</td></tr>';
      return;
    }
    tableBody.innerHTML = currentTrace.tableRows
      .map(
        (row) => `<tr class="is-clickable" data-op-row="${row.op}">
          <td>Op ${row.op}</td>
          <td>${row.instr}</td>
          <td>${row.meaning}</td>
        </tr>`,
      )
      .join('');
    tableBody.querySelectorAll('[data-op-row]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const targetOp = Number(tr.dataset.opRow);
        const matchIdx = currentTrace.steps.findIndex((s) => s.opNum === targetOp);
        if (matchIdx >= 0) seekEngine(matchIdx);
      });
    });
  }

  function drawSpurGear(ctx, cx, cy, r, teeth, angle, fillCol, strokeCol) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let t = 0; t < teeth; t++) {
      const a0 = (t * Math.PI * 2) / teeth;
      const a1 = a0 + (Math.PI * 2) / (teeth * 4);
      const a2 = a0 + (Math.PI * 2) / (teeth * 2);
      const a3 = a0 + (Math.PI * 6) / (teeth * 4);
      if (t === 0) ctx.moveTo(Math.cos(a0) * (r - 3), Math.sin(a0) * (r - 3));
      ctx.lineTo(Math.cos(a1) * (r + 2.5), Math.sin(a1) * (r + 2.5));
      ctx.lineTo(Math.cos(a2) * (r + 2.5), Math.sin(a2) * (r + 2.5));
      ctx.lineTo(Math.cos(a3) * (r - 3), Math.sin(a3) * (r - 3));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#16110a';
    ctx.fill();
    ctx.stroke();

    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * (r * 0.42), Math.sin(sa) * (r * 0.42));
      ctx.lineTo(Math.cos(sa) * (r - 3.5), Math.sin(sa) * (r - 3.5));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEngineFrame() {
    if (!engineCanvas) return;
    const ctx = engineCanvas.getContext('2d');
    const W = engineSim2d ? engineSim2d.width : engineCanvas.clientWidth || 680;
    const H = engineSim2d ? engineSim2d.height : engineCanvas.clientHeight || 360;
    if (W < 40 || H < 40) return;
    if (!engineSim2d) {
      engineCanvas.width = W;
      engineCanvas.height = H;
    }

    const step = currentTrace.steps[stepIdx] || currentTrace.steps[0];
    const prior = stepIdx > 0 ? currentTrace.steps[stepIdx - 1] : null;
    const cols = step.columns;
    const nCols = cols.length;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#22190e');
    bgGrad.addColorStop(1, '#0d0a07');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle mechanical blueprint framing lines
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.06)';
    ctx.lineWidth = 1;
    for (let y = 32; y < H; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 1. Jacquard Operation Card Carriage (top)
    const padX = W < 440 ? 8 : 14;
    const cardY = 10;
    const cardH = 38;
    const animT = prefersReducedMotion()
      ? 1
      : Math.min(1, (performance.now() - transitionStart) / 550);

    // Brass guide rails behind card
    ctx.fillStyle = '#785520';
    ctx.fillRect(padX - 4, cardY + 5, 4, cardH - 10);
    ctx.fillRect(W - padX, cardY + 5, 4, cardH - 10);

    ctx.fillStyle = step.bugActive ? '#fde2e4' : '#f4e6c7';
    ctx.beginPath();
    ctx.roundRect(padX, cardY, W - padX * 2, cardH, 6);
    ctx.fill();
    ctx.strokeStyle = step.bugActive ? '#be123c' : '#a16207';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Sprocket punch holes along left & right edges
    ctx.fillStyle = '#291a05';
    for (let h = 0; h < 3; h++) {
      ctx.beginPath();
      ctx.arc(padX + 12 + (h % 2) * 8, cardY + 11 + h * 8, 2.2, 0, Math.PI * 2);
      ctx.arc(W - padX - 12 - (h % 2) * 8, cardY + 11 + h * 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Integrated status pill on right inside card carriage
    const badgeW = W < 480 ? 86 : 114;
    const badgeX = W - padX - 28 - badgeW;
    ctx.fillStyle = step.bugActive || injectOp4Bug ? '#9f1239' : '#0f5952';
    ctx.beginPath();
    ctx.roundRect(badgeX, cardY + 8, badgeW, cardH - 16, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      step.bugActive || injectOp4Bug ? `n=${step.n} · OP 4 BUG` : `n=${step.n} · EXACT`,
      badgeX + badgeW / 2,
      cardY + cardH / 2,
      badgeW - 8,
    );

    ctx.fillStyle = step.bugActive ? '#881337' : '#291a05';
    ctx.font = `800 ${W < 500 ? 10.5 : 12}px ui-monospace, Menlo, monospace`;
    ctx.textAlign = 'left';
    const cardLabel = step.opNum === 0
      ? step.cardText
      : `OP ${step.opNum} (${step.opSymbol}): ${step.cardText}`;
    ctx.fillText(cardLabel, padX + 32, cardY + cardH / 2, Math.max(120, badgeX - (padX + 42)));

    // 2. Cylindrical Brass Number-Wheel Store Columns
    const storeTop = cardY + cardH + 22;
    const millH = 60;
    const millY = H - millH - 10;
    const railY = millY - 22;
    const colH = Math.max(88, railY - storeTop - 22);
    const availW = W - padX * 2;
    const colGap = W < 440 ? (nCols > 10 ? 2 : 5) : (nCols > 10 ? 4 : 8);
    const colW = Math.max(12, (availW - colGap * (nCols - 1)) / nCols);

    if (nCols > 10) {
      const drawGroupLabel = (startIdx, count, label, color) => {
        const gx = padX + startIdx * (colW + colGap);
        const gw = count * colW + (count - 1) * colGap;
        ctx.fillStyle = color;
        ctx.font = `700 ${W < 440 ? 8 : 9.5}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(label, gx + gw / 2, storeTop - 10, gw);
      };
      drawGroupLabel(0, 3, 'DATA', '#5eead4');
      drawGroupLabel(3, 10, 'WORKING STORE', '#fbbf24');
      drawGroupLabel(13, 4, 'RESULTS', '#c4b5fd');
    }

    colHitboxes = [];
    const colCenters = {};
    const activeCallouts = [];

    cols.forEach((col, i) => {
      const x = padX + i * (colW + colGap);
      const cx = x + colW / 2;
      colCenters[col.id] = cx;
      colHitboxes.push({ col, x, y: storeTop, w: colW, h: colH + 18 });

      const isRead = step.reads.includes(col.id);
      const isWrite = step.writes.includes(col.id);
      const isHovered = hoveredColId === col.id;
      const isBug = step.bugActive && (isRead || isWrite);
      const isIdleZero = !isRead && !isWrite && !isHovered && (col.value === '0' || col.value === '—') && col.group === 'work';

      ctx.save();
      if (isIdleZero) ctx.globalAlpha = 0.56;

      // Brass/Teal 3D cylindrical wheel body
      const cGrad = ctx.createLinearGradient(x, 0, x + colW, 0);
      if (isBug && isWrite) {
        cGrad.addColorStop(0, '#881337');
        cGrad.addColorStop(0.5, '#e11d48');
        cGrad.addColorStop(1, '#881337');
      } else if (isWrite) {
        cGrad.addColorStop(0, '#78350f');
        cGrad.addColorStop(0.5, '#f59e0b');
        cGrad.addColorStop(1, '#78350f');
      } else if (isRead) {
        cGrad.addColorStop(0, '#0f4c47');
        cGrad.addColorStop(0.5, '#14b8a6');
        cGrad.addColorStop(1, '#0f4c47');
      } else if (col.group === 'result') {
        cGrad.addColorStop(0, '#2e1d4a');
        cGrad.addColorStop(0.5, '#5b3c8f');
        cGrad.addColorStop(1, '#2e1d4a');
      } else {
        cGrad.addColorStop(0, '#241b10');
        cGrad.addColorStop(0.5, '#46351e');
        cGrad.addColorStop(1, '#241b10');
      }

      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.roundRect(x, storeTop + 20, colW, colH - 20, 5);
      ctx.fill();
      ctx.strokeStyle = isBug
        ? '#fda4af'
        : isWrite
          ? '#fbbf24'
          : isRead
            ? '#5eead4'
            : isHovered
              ? '#fde68a'
              : 'rgba(251,191,36,0.3)';
      ctx.lineWidth = isRead || isWrite || isHovered ? 1.8 : 1;
      ctx.stroke();

      // Notched decimal gear wheel rings
      const ringCount = 5;
      for (let g = 0; g < ringCount; g++) {
        const gy = storeTop + 34 + g * ((colH - 46) / Math.max(1, ringCount - 1));
        const shift = (isRead || isWrite) && !prefersReducedMotion()
          ? Math.sin(gearAngle * 1.4 + g * 1.1) * 2.8
          : 0;
        ctx.strokeStyle = isWrite
          ? 'rgba(254, 240, 138, 0.65)'
          : isRead
            ? 'rgba(204, 251, 241, 0.6)'
            : 'rgba(217, 119, 6, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 3 + shift, gy);
        ctx.lineTo(x + colW - 3 + shift, gy);
        ctx.stroke();
      }

      // Value cap at top of column
      ctx.fillStyle = isWrite ? '#1c1204' : '#120e09';
      ctx.beginPath();
      ctx.roundRect(x - 1, storeTop, colW + 2, 23, 4);
      ctx.fill();
      ctx.strokeStyle = isWrite ? '#fbbf24' : isRead ? '#5eead4' : '#574429';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = isBug
        ? '#fecdd3'
        : isWrite
          ? '#fef08a'
          : isRead
            ? '#99f6e4'
            : '#f5e8ce';
      ctx.font = `700 ${colW < 22 ? 8 : colW < 34 ? 9.5 : 11}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(col.value, cx, storeTop + 11.5, colW - 2);

      // Register Name below column
      ctx.fillStyle = isWrite ? '#fde047' : isRead ? '#5eead4' : '#d6cbba';
      ctx.font = `700 ${colW < 22 ? 7.5 : colW < 34 ? 9 : 10.5}px sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(col.id, cx, storeTop + colH + 3, colW + 2);
      ctx.restore();

      if ((isRead || isWrite) && nCols > 10) {
        activeCallouts.push({ col, cx, isWrite, isBug });
      }
    });

    // Floating legible callout badges for active narrow Note G columns
    activeCallouts.slice(0, 3).forEach((c, idx) => {
      const tag = `${c.col.id}=${c.col.value}`;
      const pillW = Math.max(54, tag.length * 7 + 16);
      const px = Math.max(padX + 2, Math.min(W - padX - pillW - 2, c.cx - pillW / 2));
      const py = storeTop + colH * 0.48 + (idx % 2) * 20 - 10;
      ctx.fillStyle = c.isBug ? '#881337' : c.isWrite ? '#78350f' : '#115e59';
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, 18, 9);
      ctx.fill();
      ctx.strokeStyle = c.isBug ? '#fda4af' : c.isWrite ? '#fbbf24' : '#5eead4';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, px + pillW / 2, py + 9, pillW - 6);
    });

    // 3. Ingress / Egress Brass Transfer Rails to The Mill (sequential data orbs)
    const millCenter = W / 2;
    step.reads.forEach((regId) => {
      const rx = colCenters[regId];
      if (rx == null) return;
      ctx.strokeStyle = step.bugActive ? '#fda4af' : '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, storeTop + colH + 15);
      ctx.lineTo(rx, railY);
      ctx.lineTo(millCenter - 40, railY);
      ctx.lineTo(millCenter - 40, millY);
      ctx.stroke();

      if (animT < 0.55 && !prefersReducedMotion()) {
        const t = Math.min(1, animT / 0.5);
        const bx = rx + (millCenter - 40 - rx) * t;
        ctx.fillStyle = step.bugActive ? '#ffe4e6' : '#99f6e4';
        ctx.beginPath();
        ctx.arc(bx, railY, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    step.writes.forEach((regId) => {
      const wx = colCenters[regId];
      if (wx == null) return;
      ctx.strokeStyle = step.bugActive ? '#fb7185' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(millCenter + 40, millY);
      ctx.lineTo(millCenter + 40, railY + 4);
      ctx.lineTo(wx, railY + 4);
      ctx.lineTo(wx, storeTop + colH + 15);
      ctx.stroke();

      if (animT >= 0.45 && animT < 1 && !prefersReducedMotion()) {
        const t = Math.min(1, (animT - 0.45) / 0.55);
        const bx = millCenter + 40 + (wx - (millCenter + 40)) * t;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bx, railY + 4, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 4. The Mill Mechanical Gear Assembly (bottom)
    ctx.fillStyle = '#1b150c';
    ctx.beginPath();
    ctx.roundRect(padX, millY, W - padX * 2, millH, 9);
    ctx.fill();
    ctx.strokeStyle = step.bugActive ? '#fda4af' : '#d97706';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Two interlocking pairs of meshing spur gears
    drawSpurGear(ctx, padX + 26, millY + millH / 2, 15, 10, gearAngle, '#451a03', '#fbbf24');
    drawSpurGear(ctx, padX + 52, millY + millH / 2 + 6, 10, 8, -gearAngle * 1.25 + 0.3, '#134e4a', '#5eead4');
    drawSpurGear(ctx, W - padX - 26, millY + millH / 2, 15, 10, -gearAngle, '#451a03', '#fbbf24');
    drawSpurGear(ctx, W - padX - 52, millY + millH / 2 + 6, 10, 8, gearAngle * 1.25 - 0.3, '#134e4a', '#5eead4');

    ctx.fillStyle = step.bugActive ? '#fecdd3' : '#fef3c7';
    ctx.font = `800 ${W < 500 ? 10.5 : 12.5}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`THE MILL: ${step.millText}`, W / 2, millY + 21, W - 156);

    let subNote = `Pass counter n = ${step.n}`;
    if (step.bugActive) subNote = step.bugNote?.message || '1843 Op 4 typo active!';
    else if (step.overwrote) {
      subNote = `OVERWRITE: ${step.overwrote.reg} replaced ${step.overwrote.oldVal} → ${step.overwrote.newVal}`;
    } else if (prior && step.branchTaken) {
      subNote = `Branch decision: ${step.branchTaken}`;
    }
    ctx.fillStyle = step.bugActive ? '#fda4af' : step.overwrote ? '#fde68a' : '#99f6e4';
    ctx.font = '600 10.5px sans-serif';
    ctx.fillText(subNote, W / 2, millY + 42, W - 156);

    // Optional hover tooltip for inspecting any Store wheel
    if (hoveredColId) {
      const hit = colHitboxes.find((b) => b.col.id === hoveredColId);
      if (hit) {
        const tip = `${hit.col.id} (${hit.col.role}): ${hit.col.value}`;
        const tw = Math.min(W - 24, tip.length * 6.8 + 18);
        const tx = Math.max(12, Math.min(W - tw - 12, hit.x + hit.w / 2 - tw / 2));
        const ty = Math.max(cardY + cardH + 2, storeTop - 22);
        ctx.fillStyle = 'rgba(16, 13, 9, 0.95)';
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, 19, 6);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.fillText(tip, tx + tw / 2, ty + 9.5, tw - 10);
      }
    }

    ctx.textBaseline = 'alphabetic';
  }

  function renderEngine() {
    const step = currentTrace.steps[stepIdx] || currentTrace.steps[0];
    const prior = stepIdx > 0 ? currentTrace.steps[stepIdx - 1] : null;
    const total = currentTrace.steps.length;

    updateEngineChallenges(step);
    drawEngineFrame();

    if (backBtn) backBtn.disabled = stepIdx === 0;
    if (nextBtn) nextBtn.disabled = stepIdx >= total - 1;
    if (seekSlider) {
      seekSlider.max = String(total);
      seekSlider.value = String(stepIdx + 1);
      seekSlider.setAttribute('aria-valuetext', `Step ${stepIdx + 1} of ${total}: ${step.cardText}`);
    }
    if (stepReadout) {
      stepReadout.textContent = `Step ${stepIdx + 1} / ${total}`;
    }

    if (hudLeft) hudLeft.textContent = `${NOTE_G_PRESETS[currentPresetId].badge} · n = ${step.n}`;
    if (hudRight) {
      hudRight.textContent = injectOp4Bug ? '1843 Op 4 Bug: ON' : 'Exact Fractions';
      hudRight.classList.toggle('is-bug', Boolean(step.bugActive || injectOp4Bug));
    }

    if (statStep) statStep.textContent = `${stepIdx + 1} / ${total}`;
    if (statOp) statOp.textContent = step.opNum === 0 ? 'Setup' : `Op ${step.opNum}`;
    if (statRead) statRead.textContent = step.reads.length ? step.reads.join(', ') : '—';
    if (statWrite) statWrite.textContent = step.writes.length ? step.writes.join(', ') : '—';

    if (narrationBox) narrationBox.classList.toggle('is-bug', Boolean(step.bugActive));
    if (phasePill) phasePill.textContent = step.phase;
    if (narrationText) narrationText.textContent = step.detail;

    // Printer Tape
    if (tapeBar) {
      if (!step.tape.length) {
        tapeBar.innerHTML = '<span>Printer tape: waiting for output…</span>';
      } else {
        tapeBar.innerHTML =
          '<span>Printer tape:</span> ' +
          step.tape
            .map(
              (t) =>
                `<span class="al-tape-chip${t.isBuggy ? ' is-bug' : ''}">${t.label} = ${t.value} <small>(mod. ${t.modernLabel})</small></span>`,
            )
            .join('');
      }
    }

    // Store Inspector Table
    if (storeBody) {
      storeBody.innerHTML = step.columns
        .map((col, idx) => {
          const prevVal = prior ? prior.columns[idx]?.value || '—' : '—';
          const isRead = step.reads.includes(col.id);
          const isWrite = step.writes.includes(col.id);
          const changed = prior && prevVal !== col.value;
          const status = isWrite && changed && prevVal !== '—'
            ? 'Overwrite'
            : isWrite
              ? 'Write'
              : isRead
                ? 'Read'
                : 'Idle';
          const isIdleZero = !isRead && !isWrite && (col.value === '0' || col.value === '—');
          const cls = isWrite ? 'is-write' : isRead ? 'is-read' : isIdleZero ? 'is-idle-zero' : '';
          return `<tr class="${cls}" data-store-row="${col.id}">
            <th scope="row">${col.id}</th>
            <td>${col.role}</td>
            <td>${col.value}</td>
            <td>${prevVal}</td>
            <td>${status}</td>
          </tr>`;
        })
        .join('');
      const storePanel = storeBody.closest('[data-al-insp-panel="store"]');
      if (storePanel && !storePanel.hidden && activeTab === 'engine') {
        const focusRow = storeBody.querySelector('tr.is-write') || storeBody.querySelector('tr.is-read');
        if (focusRow) focusRow.scrollIntoView({ block: 'nearest' });
      }
    }

    // Highlight active 1843 Table row
    if (tableBody) {
      tableBody.querySelectorAll('[data-op-row]').forEach((tr) => {
        const match = Number(tr.dataset.opRow) === step.opNum;
        tr.classList.toggle('is-current', match);
        if (match && activeTab === 'engine') {
          tr.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    // Synchronized Python lines
    if (pythonOut) {
      pythonOut.innerHTML = step.pythonLines
        .map(
          (line, idx) =>
            `<span class="al-code-line${idx === step.pythonActiveLine ? ' is-active' : ''}">${line
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')}</span>`,
        )
        .join('');
    }
  }

  presetSelect?.addEventListener('change', (e) => loadPreset(e.target.value));
  bugToggleBtn?.addEventListener('click', () => {
    injectOp4Bug = !injectOp4Bug;
    bugToggleBtn.setAttribute('aria-pressed', String(injectOp4Bug));
    bugToggleBtn.textContent = `1843 Op 4 Bug: ${injectOp4Bug ? 'On' : 'Off'}`;
    loadPreset(currentPresetId, true);
  });
  backBtn?.addEventListener('click', () => seekEngine(stepIdx - 1));
  nextBtn?.addEventListener('click', () => seekEngine(stepIdx + 1));
  resetBtn?.addEventListener('click', () => seekEngine(0));
  playBtn?.addEventListener('click', () => (enginePlaying ? pauseEngine() : playEngine()));
  speedSelect?.addEventListener('change', () => {
    if (enginePlaying) scheduleEnginePlayback();
  });
  seekSlider?.addEventListener('input', (e) => seekEngine(Number(e.target.value) - 1));
  soundBtn?.addEventListener('click', () => {
    engineSound = !engineSound;
    soundBtn.setAttribute('aria-pressed', String(engineSound));
    soundBtn.classList.toggle('is-active', engineSound);
    soundBtn.innerHTML = engineSound ? '&#128266;' : '&#128264;';
    soundBtn.setAttribute('aria-label', engineSound ? 'Sound effects on' : 'Sound effects off');
    if (engineSound) playTone(440, 0.08, 'triangle', 0.04);
  });
  copyPythonBtn?.addEventListener('click', () => {
    const code = (currentTrace.steps[stepIdx]?.pythonLines || []).join('\n');
    navigator.clipboard?.writeText(code).catch(() => {});
    window.LessonContent?.toast?.('Python reference copied');
  });

  inspTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.alInspTab;
      inspTabs.forEach((b) => {
        const active = b.dataset.alInspTab === target;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      inspPanels.forEach((p) => {
        p.hidden = p.dataset.alInspPanel !== target;
      });
    });
  });

  engineCanvas?.addEventListener('pointermove', (e) => {
    const rect = engineCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = colHitboxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    const nextHover = hit ? hit.col.id : null;
    if (nextHover !== hoveredColId) {
      hoveredColId = nextHover;
      drawEngineFrame();
    }
  });

  engineCanvas?.addEventListener('pointerleave', () => {
    if (hoveredColId) {
      hoveredColId = null;
      drawEngineFrame();
    }
  });

  engineCanvas?.addEventListener('click', (e) => {
    const rect = engineCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = colHitboxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    hoveredColId = hit ? (hoveredColId === hit.col.id ? null : hit.col.id) : null;
    drawEngineFrame();
  });

  engineCanvas?.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ') {
      e.preventDefault();
      enginePlaying ? pauseEngine() : playEngine();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekEngine(stepIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekEngine(stepIdx - 1);
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      seekEngine(0);
    }
  });

  if (engineCanvas && window.SimKit?.canvas2d) {
    engineSim2d = window.SimKit.canvas2d(engineCanvas, {
      dpr: 2,
      onResize: () => drawEngineFrame(),
    });
    window.SimKit.loop(
      (dt) => {
        if (activeTab !== 'engine') return;
        const moving = enginePlaying || performance.now() - transitionStart < 600;
        if (moving && !prefersReducedMotion()) {
          gearAngle += dt * 2.2;
          drawEngineFrame();
        }
      },
      { el: window.SimKit.stage(engineCanvas), maxDt: 0.05 },
    );
  }

  /* ============================================================================
     TAB 2: PUNCH-CARD PROGRAMMER
     ============================================================================ */
  const cardModeDecimalBtn = document.getElementById('al-cmode-decimal');
  const cardModeBinaryBtn = document.getElementById('al-cmode-binary');
  const decimalPanel = document.getElementById('al-card-decimal-panel');
  const binaryPanel = document.getElementById('al-card-binary-panel');
  const cardTargetReg = document.getElementById('al-card-target-reg');
  const decimalGrid = document.getElementById('al-decimal-grid');
  const decimalValBadge = document.getElementById('al-decimal-val');
  const binaryHolesWrap = document.getElementById('al-binary-holes');
  const binaryPatBadge = document.getElementById('al-binary-pat');
  const binaryValBadge = document.getElementById('al-binary-val');

  const deckAddForm = document.getElementById('al-deck-form');
  const deckCanvas = document.getElementById('al-deck-canvas');
  const deckTabs = [...document.querySelectorAll('[data-al-deck-tab]')];
  const deckPanels = [...document.querySelectorAll('[data-al-deck-panel]')];
  const deckOpSel = document.getElementById('al-deck-op');
  const deckASel = document.getElementById('al-deck-a');
  const deckBSel = document.getElementById('al-deck-b');
  const deckDestSel = document.getElementById('al-deck-dest');
  const deckRepeatSel = document.getElementById('al-deck-repeat');
  const deckListEl = document.getElementById('al-deck-list');
  const regStripEl = document.getElementById('al-reg-strip');
  const deckStatusEl = document.getElementById('al-deck-status');
  const deckPythonEl = document.getElementById('al-deck-python');
  const deckStepBtn = document.getElementById('al-deck-step');
  const deckRunBtn = document.getElementById('al-deck-run');
  const deckResetBtn = document.getElementById('al-deck-reset');

  let deckState = {
    initialRegisters: { ...CARD_DECK_PRESETS['ticket-bill'].initialRegisters },
    cards: CARD_DECK_PRESETS['ticket-bill'].cards.map((c) => ({ ...c })),
    repeatCount: CARD_DECK_PRESETS['ticket-bill'].repeatCount,
  };
  let deckExecResult = executeCardDeck(deckState);
  let deckStepCursor = -1; // -1 = initial state before step 0
  let binaryBits = encodeBinaryCard(10);
  let deckAnimStart = -Infinity;
  let deckGearAngle = 0;

  function drawDeckFrame() {
    if (!deckCanvas) return;
    const ctx = deckCanvas.getContext('2d');
    const W = deckSim2d ? deckSim2d.width : deckCanvas.clientWidth || 520;
    const H = deckSim2d ? deckSim2d.height : deckCanvas.clientHeight || 160;
    if (W < 40 || H < 40) return;
    if (!deckSim2d) {
      deckCanvas.width = W;
      deckCanvas.height = H;
    }

    ctx.fillStyle = '#120e09';
    ctx.fillRect(0, 0, W, H);

    const activeStep =
      deckStepCursor >= 0 ? deckExecResult.steps[deckStepCursor] : null;
    const padX = 12;
    const midY = H / 2;

    // 1. Left: Punched Operation Card
    const cardW = Math.min(155, Math.max(105, W * 0.3));
    const cardH = Math.min(82, H - 30);
    const cardX = padX;
    const cardY = midY - cardH / 2;
    ctx.fillStyle = activeStep?.error ? '#fde2e4' : '#f4e6c7';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 7);
    ctx.fill();
    ctx.strokeStyle = activeStep?.error ? '#be123c' : '#b48a3e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Decorative punch holes
    ctx.fillStyle = '#291a05';
    for (let h = 0; h < 4; h++) {
      ctx.beginPath();
      ctx.arc(cardX + 12 + h * 11, cardY + 12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#78350f';
    ctx.font = '800 8.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      activeStep ? `CARD ${activeStep.cardIndex + 1} · PASS ${activeStep.pass}/${deckExecResult.repeatCount}` : 'CARD READER IDLE',
      cardX + cardW / 2,
      cardY + 27,
      cardW - 12,
    );

    const cardOpText = activeStep
      ? `${activeStep.dest} ← ${activeStep.card.a} ${activeStep.card.op === '*' ? '×' : activeStep.card.op === '/' ? '÷' : activeStep.card.op === '-' ? '−' : '+'} ${activeStep.card.b}`
      : deckState.cards.length
        ? `${deckState.cards.length} card(s) ready`
        : 'Add a card';
    ctx.fillStyle = activeStep?.error ? '#881337' : '#291a05';
    ctx.font = '800 11.5px ui-monospace, monospace';
    ctx.fillText(cardOpText, cardX + cardW / 2, cardY + cardH * 0.66, cardW - 12);

    // 2. Right: Destination Register Wheel
    const regW = Math.min(130, Math.max(92, W * 0.25));
    const regH = cardH;
    const regX = W - padX - regW;
    const regY = midY - regH / 2;

    ctx.fillStyle = activeStep?.error ? '#4c0519' : activeStep ? '#2c1e0c' : '#1a140d';
    ctx.beginPath();
    ctx.roundRect(regX, regY, regW, regH, 8);
    ctx.fill();
    ctx.strokeStyle = activeStep?.error ? '#fda4af' : activeStep ? '#fbbf24' : 'rgba(251, 191, 36, 0.3)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const destName = activeStep ? activeStep.dest : 'STORE';
    const destVal = activeStep
      ? (activeStep.error ? 'ERR' : activeStep.newVal)
      : `V1=${deckExecResult.initialRegisters.V1}`;
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 10px ui-monospace, monospace';
    ctx.fillText(destName, regX + regW / 2, regY + 18, regW - 10);
    ctx.fillStyle = activeStep?.error ? '#fecdd3' : '#5eead4';
    ctx.font = '800 16px ui-monospace, monospace';
    ctx.fillText(destVal, regX + regW / 2, regY + regH * 0.56, regW - 10);
    if (activeStep?.overwrote) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 8.5px ui-monospace, monospace';
      ctx.fillText(`OVERWRITE (${activeStep.prevVal}→)`, regX + regW / 2, regY + regH - 12, regW - 8);
    }

    // 3. Center: Interlocking Mill Gear & Live Equation
    const cx = (cardX + cardW + regX) / 2;
    ctx.strokeStyle = activeStep ? '#5eead4' : 'rgba(94, 234, 212, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cardX + cardW, midY);
    ctx.lineTo(regX, midY);
    ctx.stroke();

    drawSpurGear(ctx, cx, midY - 6, 22, 12, deckGearAngle, '#332411', activeStep?.error ? '#fda4af' : '#fbbf24');
    drawSpurGear(ctx, cx + 24, midY + 14, 12, 8, -deckGearAngle * 1.5, '#134e4a', '#5eead4');

    const eqLabel = activeStep
      ? activeStep.error
        ? 'Divide by zero!'
        : activeStep.calcText.split('← ')[1] || activeStep.calcText
      : 'Press Step Card or Run Deck';
    ctx.fillStyle = activeStep?.error ? '#fda4af' : '#e7decb';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillText(eqLabel, W / 2, H - 10, W - padX * 2);
    ctx.textBaseline = 'alphabetic';
  }

  function renderNumberCardUI() {
    const targetReg = cardTargetReg?.value || 'V1';
    const currentVal = Number(deckState.initialRegisters[targetReg] || 0);
    const digits = encodeDecimalCard(currentVal);

    if (decimalValBadge) {
      decimalValBadge.textContent = `${targetReg} = ${decodeDecimalCard(digits)}`;
    }
    if (decimalGrid) {
      const colNames = ['Hundreds', 'Tens', 'Ones'];
      decimalGrid.innerHTML = '';
      colNames.forEach((label, colIdx) => {
        const colDiv = document.createElement('div');
        colDiv.className = 'al-dec-col';
        const title = document.createElement('span');
        title.className = 'al-dec-col-title';
        title.textContent = label;
        const btns = document.createElement('div');
        btns.className = 'al-dec-digits';
        for (let d = 0; d <= 9; d++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `al-dec-btn${digits[colIdx] === d ? ' is-punched' : ''}`;
          b.textContent = String(d);
          b.setAttribute('aria-label', `${label} digit ${d}`);
          b.setAttribute('aria-pressed', String(digits[colIdx] === d));
          b.addEventListener('click', () => {
            const nextDigits = [...digits];
            nextDigits[colIdx] = d;
            deckState.initialRegisters[targetReg] = decodeDecimalCard(nextDigits);
            recomputeDeck(false);
            renderNumberCardUI();
            playTone(340 + d * 22, 0.06, 'triangle', 0.03);
          });
          btns.appendChild(b);
        }
        colDiv.append(title, btns);
        decimalGrid.appendChild(colDiv);
      });
    }

    if (binaryHolesWrap) {
      binaryHolesWrap.innerHTML = '';
      binaryBits.forEach((bit, idx) => {
        const col = document.createElement('div');
        col.className = 'al-bin-col';
        const wt = document.createElement('small');
        wt.textContent = String(1 << (7 - idx));
        const hole = document.createElement('button');
        hole.type = 'button';
        hole.className = `al-hole-btn${bit ? ' is-punched' : ''}`;
        hole.setAttribute('aria-label', `Bit ${1 << (7 - idx)}`);
        hole.setAttribute('aria-pressed', String(Boolean(bit)));
        hole.addEventListener('click', () => {
          binaryBits[idx] = binaryBits[idx] ? 0 : 1;
          syncBinaryToRegister();
        });
        col.append(wt, hole);
        binaryHolesWrap.appendChild(col);
      });
    }
    if (binaryPatBadge) binaryPatBadge.textContent = binaryBits.join('');
    if (binaryValBadge) {
      binaryValBadge.textContent = `Decimal: ${decodeBinaryCard(binaryBits)}`;
    }
  }

  function syncBinaryToRegister() {
    const val = decodeBinaryCard(binaryBits);
    const targetReg = cardTargetReg?.value || 'V1';
    deckState.initialRegisters[targetReg] = val;
    recomputeDeck(false);
    renderNumberCardUI();
    playTone(300 + val, 0.06, 'triangle', 0.025);
  }

  function recomputeDeck(runToEnd = false) {
    deckExecResult = executeCardDeck(deckState);
    if (runToEnd) {
      deckStepCursor = deckExecResult.steps.length - 1;
      markChallenge('program-mill');
    } else {
      deckStepCursor = -1;
    }
    renderDeckUI();
  }

  function renderDeckUI() {
    const activeStep =
      deckStepCursor >= 0 ? deckExecResult.steps[deckStepCursor] : null;
    const shownRegs = activeStep
      ? activeStep.registers
      : deckExecResult.initialRegisters;
    const writtenReg = activeStep ? activeStep.dest : null;

    if (regStripEl) {
      regStripEl.innerHTML = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6']
        .map(
          (id) => `<div class="al-reg-box${writtenReg === id ? ' is-write' : ''}">
            <span>${id}</span><strong>${shownRegs[id]}</strong>
          </div>`,
        )
        .join('');
    }

    if (deckRepeatSel) deckRepeatSel.value = String(deckState.repeatCount);

    if (deckListEl) {
      if (!deckState.cards.length) {
        deckListEl.innerHTML =
          '<p class="al-narration-text">Deck empty. Add an Operation Card above or pick a starter deck.</p>';
      } else {
        deckListEl.innerHTML = '';
        deckState.cards.forEach((card, idx) => {
          const item = document.createElement('div');
          const isActive = activeStep && activeStep.cardIndex === idx;
          item.className = `al-deck-item${isActive ? ' is-active' : ''}`;
          const sym = card.op === '*' ? '×' : card.op === '/' ? '÷' : card.op === '-' ? '−' : '+';
          const code = document.createElement('span');
          code.className = 'al-deck-code';
          code.textContent = `${idx + 1}. ${card.dest} ← ${card.a} ${sym} ${card.b}`;

          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'al-mini-btn';
          del.textContent = '✕';
          del.setAttribute('aria-label', `Remove card ${idx + 1}`);
          del.addEventListener('click', () => {
            deckState.cards.splice(idx, 1);
            recomputeDeck(false);
          });

          item.append(code, del);
          deckListEl.appendChild(item);
        });
      }
    }

    if (deckStatusEl) {
      if (activeStep) {
        deckStatusEl.textContent = activeStep.error
          ? activeStep.error
          : `Pass ${activeStep.pass}/${deckExecResult.repeatCount} · Card ${activeStep.cardIndex + 1}: ${activeStep.calcText}`;
      } else if (!deckState.cards.length) {
        deckStatusEl.textContent = 'Add cards or load a preset deck, then press Step or Run Deck.';
      } else {
        deckStatusEl.textContent = `Ready · ${deckState.cards.length} card(s) × ${deckState.repeatCount} pass(es).`;
      }
    }

    if (deckPythonEl) {
      deckPythonEl.textContent = generateDeckPython(deckState);
    }
    drawDeckFrame();
  }

  cardModeDecimalBtn?.addEventListener('click', () => {
    cardModeDecimalBtn.classList.add('is-active');
    cardModeDecimalBtn.setAttribute('aria-selected', 'true');
    cardModeBinaryBtn?.classList.remove('is-active');
    cardModeBinaryBtn?.setAttribute('aria-selected', 'false');
    if (decimalPanel) decimalPanel.hidden = false;
    if (binaryPanel) binaryPanel.hidden = true;
  });

  cardModeBinaryBtn?.addEventListener('click', () => {
    cardModeBinaryBtn.classList.add('is-active');
    cardModeBinaryBtn.setAttribute('aria-selected', 'true');
    cardModeDecimalBtn?.classList.remove('is-active');
    cardModeDecimalBtn?.setAttribute('aria-selected', 'false');
    if (binaryPanel) binaryPanel.hidden = false;
    if (decimalPanel) decimalPanel.hidden = true;
    binaryBits = encodeBinaryCard(
      Number(deckState.initialRegisters[cardTargetReg?.value || 'V1'] || 0),
    );
    renderNumberCardUI();
  });

  cardTargetReg?.addEventListener('change', () => {
    binaryBits = encodeBinaryCard(
      Number(deckState.initialRegisters[cardTargetReg.value] || 0),
    );
    renderNumberCardUI();
  });

  document.querySelectorAll('[data-bin-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.binPreset;
      const val = kind === 'random' ? Math.floor(Math.random() * 256) : Number(kind);
      binaryBits = encodeBinaryCard(val);
      syncBinaryToRegister();
    });
  });

  document.querySelectorAll('[data-deck-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deckPreset;
      if (id === 'clear') {
        deckState.cards = [];
        deckState.repeatCount = 1;
      } else if (CARD_DECK_PRESETS[id]) {
        const p = CARD_DECK_PRESETS[id];
        deckState = {
          initialRegisters: { ...p.initialRegisters },
          cards: p.cards.map((c) => ({ ...c })),
          repeatCount: p.repeatCount,
        };
      }
      renderNumberCardUI();
      recomputeDeck(false);
    });
  });

  deckAddForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    deckState.cards.push({
      op: deckOpSel?.value || '+',
      a: deckASel?.value || 'V1',
      b: deckBSel?.value || 'V2',
      dest: deckDestSel?.value || 'V4',
    });
    recomputeDeck(false);
  });

  deckRepeatSel?.addEventListener('change', () => {
    deckState.repeatCount = Number(deckRepeatSel.value || 1);
    recomputeDeck(false);
  });

  deckStepBtn?.addEventListener('click', () => {
    if (!deckExecResult.steps.length) return;
    deckStepCursor =
      deckStepCursor >= deckExecResult.steps.length - 1 ? 0 : deckStepCursor + 1;
    deckAnimStart = performance.now();
    deckGearAngle += 0.8;
    markChallenge('program-mill');
    renderDeckUI();
    playTone(380, 0.08, 'triangle', 0.035);
  });

  deckRunBtn?.addEventListener('click', () => {
    if (!deckExecResult.steps.length) return;
    deckStepCursor = deckExecResult.steps.length - 1;
    deckAnimStart = performance.now();
    deckGearAngle += 1.4;
    markChallenge('program-mill');
    renderDeckUI();
    playTone(540, 0.14, 'sine', 0.045);
  });

  deckResetBtn?.addEventListener('click', () => {
    deckStepCursor = -1;
    renderDeckUI();
  });

  deckTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.alDeckTab;
      deckTabs.forEach((b) => {
        const active = b.dataset.alDeckTab === target;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      deckPanels.forEach((p) => {
        p.hidden = p.dataset.alDeckPanel !== target;
      });
    });
  });

  if (deckCanvas && window.SimKit?.canvas2d) {
    deckSim2d = window.SimKit.canvas2d(deckCanvas, {
      dpr: 2,
      onResize: () => drawDeckFrame(),
    });
    window.SimKit.loop(
      (dt) => {
        if (activeTab !== 'cards' || prefersReducedMotion()) return;
        if (performance.now() - deckAnimStart < 650) {
          deckGearAngle += dt * 3.2;
          drawDeckFrame();
        }
      },
      { el: window.SimKit.stage(deckCanvas), maxDt: 0.05 },
    );
  }

  /* ============================================================================
     TAB 3: POETICAL SCIENCE JACQUARD LOOM
     ============================================================================ */
  const loomMatrixEl = document.getElementById('al-loom-matrix');
  const loomCanvas = document.getElementById('al-loom-canvas');
  const loomPlayBtn = document.getElementById('al-loom-play');
  const loomTempoSel = document.getElementById('al-loom-tempo');
  const loomMuteBtn = document.getElementById('al-loom-mute');
  const encBinEl = document.getElementById('al-enc-binary');
  const encDecEl = document.getElementById('al-enc-decimal');
  const encNotesEl = document.getElementById('al-enc-notes');
  const encHeddlesEl = document.getElementById('al-enc-heddles');

  let loomGrid = cloneLoomGrid('victorian-chime');
  let loomBeat = 0;
  let loomPlaying = false;
  let loomMuted = false;
  let loomTimer = null;
  let loomSim2d = null;
  let shuttleProgress = 0;

  function updateLoomEncoding(col) {
    const info = encodeLoomColumn(loomGrid, col);
    if (encBinEl) encBinEl.textContent = info.binary;
    if (encDecEl) encDecEl.textContent = String(info.decimal);
    if (encNotesEl) {
      encNotesEl.textContent = info.activeNotes.length
        ? info.activeNotes.join(' + ')
        : 'Rest';
    }
    if (encHeddlesEl) {
      encHeddlesEl.textContent = info.liftedHeddles.length
        ? `#${info.liftedHeddles.join(', #')}`
        : 'None';
    }
  }

  function renderLoomMatrix() {
    if (!loomMatrixEl) return;
    loomMatrixEl.innerHTML = '';

    const corner = document.createElement('span');
    corner.className = 'al-matrix-colhead';
    corner.textContent = 'Note';
    loomMatrixEl.appendChild(corner);

    for (let c = 0; c < LOOM_COLS; c++) {
      const head = document.createElement('span');
      head.className = `al-matrix-colhead${c === loomBeat ? ' is-beat' : ''}`;
      head.textContent = `B${c + 1}`;
      loomMatrixEl.appendChild(head);
    }

    LOOM_NOTES.forEach((note, r) => {
      const lbl = document.createElement('span');
      lbl.className = 'al-matrix-rowlabel';
      lbl.textContent = note.name;
      loomMatrixEl.appendChild(lbl);

      for (let c = 0; c < LOOM_COLS; c++) {
        const on = Boolean(loomGrid[r][c]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `al-loom-cell${on ? ' is-punched' : ''}${c === loomBeat ? ' is-beat' : ''}`;
        btn.textContent = on ? '●' : '○';
        btn.setAttribute('aria-label', `${note.name} beat ${c + 1}`);
        btn.setAttribute('aria-pressed', String(on));
        btn.addEventListener('click', () => {
          loomGrid[r][c] = on ? 0 : 1;
          loomBeat = c;
          if (!on && !loomMuted) playTone(note.freq, 0.3, 'sine', 0.06);
          markChallenge('weave-music');
          renderLoomMatrix();
          updateLoomEncoding(loomBeat);
          drawLoomCanvas();
        });
        loomMatrixEl.appendChild(btn);
      }
    });
  }

  let loomCellBoxes = [];

  function drawLoomCanvas() {
    if (!loomCanvas) return;
    const ctx = loomCanvas.getContext('2d');
    const W = loomSim2d ? loomSim2d.width : loomCanvas.clientWidth || 560;
    const H = loomSim2d ? loomSim2d.height : loomCanvas.clientHeight || 250;
    if (W < 40 || H < 40) return;
    if (!loomSim2d) {
      loomCanvas.width = W;
      loomCanvas.height = H;
    }

    ctx.fillStyle = '#120e09';
    ctx.fillRect(0, 0, W, H);

    const padX = 28;
    const harnessY = 14;
    const padY = 34;
    const weaveW = W - padX - 16;
    const weaveH = H - padY - 22;
    const colW = weaveW / LOOM_COLS;
    const rowH = weaveH / LOOM_NOTES.length;

    // Top Brass Heddle & Harness Bar (lifts active row hooks)
    ctx.fillStyle = '#241a0d';
    ctx.fillRect(padX, 6, weaveW, 18);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, 6, weaveW, 18);

    LOOM_NOTES.forEach((note, r) => {
      const lifted = Boolean(loomGrid[r][loomBeat]);
      const hx = padX + 18 + r * Math.min(44, (weaveW - 36) / LOOM_NOTES.length);
      const hy = lifted ? harnessY - 4 : harnessY + 3;
      ctx.fillStyle = lifted ? note.color : '#574429';
      ctx.beginPath();
      ctx.roundRect(hx, hy - 3, 18, 6, 3);
      ctx.fill();
    });

    // Vertical silk warp threads
    ctx.strokeStyle = 'rgba(247, 241, 227, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = padX + 8; x < padX + weaveW; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, padY - 6);
      ctx.lineTo(x, padY + weaveH + 4);
      ctx.stroke();
    }

    // Active beat column highlight
    ctx.fillStyle = 'rgba(124, 58, 237, 0.2)';
    ctx.fillRect(padX + loomBeat * colW, padY - 4, colW, weaveH + 8);
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(padX + loomBeat * colW, padY - 4, colW, weaveH + 8);

    loomCellBoxes = [];

    // Horizontal silk weft threads woven over & under per punched card column
    LOOM_NOTES.forEach((note, r) => {
      const y = padY + r * rowH + rowH / 2;
      const lifted = Boolean(loomGrid[r][loomBeat]);

      ctx.strokeStyle = lifted ? 'rgba(251, 191, 36, 0.28)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = lifted ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(padX + weaveW, y);
      ctx.stroke();

      for (let c = 0; c < LOOM_COLS; c++) {
        const x0 = padX + c * colW + 4;
        const wCell = colW - 8;
        const y0 = y - rowH * 0.29;
        const hCell = rowH * 0.58;
        loomCellBoxes.push({ r, c, x: x0, y: y0, w: wCell, h: hCell });

        if (!loomGrid[r][c]) continue;

        // Silk thread shading gradient
        const sGrad = ctx.createLinearGradient(0, y0, 0, y0 + hCell);
        sGrad.addColorStop(0, note.color);
        sGrad.addColorStop(0.5, note.color);
        sGrad.addColorStop(1, 'rgba(10, 7, 3, 0.45)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.roundRect(x0, y0, wCell, hCell, 5);
        ctx.fill();

        // Over-under warp interlacing ribs
        for (let wx = x0 + 8; wx < x0 + wCell - 4; wx += 13) {
          ctx.strokeStyle = ((Math.floor(wx) + r) % 2 === 0)
            ? 'rgba(255, 248, 225, 0.45)'
            : 'rgba(15, 10, 5, 0.35)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(wx, y0);
          ctx.lineTo(wx, y0 + hCell);
          ctx.stroke();
        }

        // Harmonic ring + gold brocade glint on active beat
        if (c === loomBeat) {
          const ringR = Math.max(2, Math.min(wCell, hCell) * 0.46);
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(x0 + wCell / 2, y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(x0, y0, wCell, hCell);
        }

        ctx.fillStyle = c === loomBeat ? '#fef08a' : 'rgba(254, 243, 199, 0.85)';
        ctx.beginPath();
        ctx.arc(x0 + wCell / 2, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = lifted ? '#fef08a' : '#e7decb';
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(note.name, 4, y);
    });

    // Animated wooden boat shuttle & luminous gold weft thread
    if (loomPlaying && !prefersReducedMotion()) {
      const sx = padX + shuttleProgress * weaveW;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, H - 10);
      ctx.lineTo(sx, H - 10);
      ctx.stroke();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(sx, H - 10, 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.textBaseline = 'alphabetic';
  }

  function playLoomBeat(col) {
    if (!loomMuted) {
      LOOM_NOTES.forEach((note, r) => {
        if (loomGrid[r][col]) playTone(note.freq, 0.35, 'sine', 0.05);
      });
    }
    updateLoomEncoding(col);
    renderLoomMatrix();
    drawLoomCanvas();
  }

  function stopLoomPlayback() {
    if (loomTimer) {
      clearInterval(loomTimer);
      loomTimer = null;
    }
    loomPlaying = false;
    if (loomPlayBtn) {
      loomPlayBtn.textContent = '▶ Play & Weave';
      loomPlayBtn.setAttribute('aria-pressed', 'false');
    }
    drawLoomCanvas();
  }

  function startLoomPlayback() {
    stopLoomPlayback();
    loomPlaying = true;
    markChallenge('weave-music');
    if (loomPlayBtn) {
      loomPlayBtn.textContent = '■ Stop';
      loomPlayBtn.setAttribute('aria-pressed', 'true');
    }
    const bpm = Number(loomTempoSel?.value || 120);
    const intervalMs = Math.round(60000 / (bpm * 2));
    playLoomBeat(loomBeat);
    loomTimer = setInterval(() => {
      loomBeat = (loomBeat + 1) % LOOM_COLS;
      playLoomBeat(loomBeat);
    }, intervalMs);
  }

  loomPlayBtn?.addEventListener('click', () => {
    if (loomPlaying) stopLoomPlayback();
    else startLoomPlayback();
  });

  loomTempoSel?.addEventListener('change', () => {
    if (loomPlaying) startLoomPlayback();
  });

  loomMuteBtn?.addEventListener('click', () => {
    loomMuted = !loomMuted;
    loomMuteBtn.setAttribute('aria-pressed', String(loomMuted));
    loomMuteBtn.textContent = loomMuted ? 'Muted' : 'Audio: On';
  });

  document.querySelectorAll('[data-loom-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.loomPreset;
      loomGrid = cloneLoomGrid(id);
      loomBeat = 0;
      if (id !== 'clear') markChallenge('weave-music');
      renderLoomMatrix();
      updateLoomEncoding(0);
      drawLoomCanvas();
    });
  });

  loomCanvas?.addEventListener('click', (e) => {
    const rect = loomCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = loomCellBoxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (hit) {
      const wasOn = Boolean(loomGrid[hit.r][hit.c]);
      loomGrid[hit.r][hit.c] = wasOn ? 0 : 1;
      loomBeat = hit.c;
      if (!wasOn && !loomMuted) playTone(LOOM_NOTES[hit.r].freq, 0.3, 'sine', 0.06);
      markChallenge('weave-music');
      renderLoomMatrix();
      updateLoomEncoding(loomBeat);
      drawLoomCanvas();
    }
  });

  if (loomCanvas && window.SimKit?.canvas2d) {
    loomSim2d = window.SimKit.canvas2d(loomCanvas, {
      dpr: 2,
      onResize: () => drawLoomCanvas(),
    });
    window.SimKit.loop(
      (dt) => {
        if (activeTab !== 'loom' || !loomPlaying || prefersReducedMotion()) return;
        shuttleProgress = (shuttleProgress + dt * 1.4) % 1;
        drawLoomCanvas();
      },
      { el: window.SimKit.stage(loomCanvas), maxDt: 0.05 },
    );
  }

  /* ============================================================================
     UNSPOILED TRACE EXERCISE (Warm-Up + 1843 Note G Bug Hunt)
     ============================================================================ */
  const traceTabs = [...document.querySelectorAll('[data-trace-mode]')];
  const traceGiven = document.getElementById('al-trace-given');
  const traceBody = document.getElementById('al-trace-tbody');
  const traceFeedback = document.getElementById('al-trace-feedback');
  const traceBreakdown = document.getElementById('al-trace-breakdown');
  const traceCheckBtn = document.getElementById('al-trace-check');
  const traceRevealBtn = document.getElementById('al-trace-reveal');
  const traceResetBtn = document.getElementById('al-trace-reset');

  let activeTraceMode = 'warmup-overwrite';

  function renderTraceTable() {
    const ex = TRACE_EXERCISES[activeTraceMode];
    if (!ex || !traceBody) return;

    if (traceGiven) {
      traceGiven.innerHTML =
        activeTraceMode === 'warmup-overwrite'
          ? '<span>V1 = 10</span><span>V2 = 4</span><span>V3 = 6</span>'
          : '<span>V1 = 1</span><span>V2 = 2</span><span>V3 = 4 (n)</span><span>V13 starts at 0</span>';
    }

    traceBody.innerHTML = ex.rows
      .map(
        (row, idx) => `<tr>
          <td><strong>${row.step}</strong></td>
          <td><code>${row.op}</code></td>
          <td><code>${row.dest}</code></td>
          <td>
            <input
              type="text"
              inputmode="text"
              class="al-trace-input"
              data-trace-idx="${idx}"
              placeholder="?"
              aria-label="${row.step} result for ${row.dest}"
            />
          </td>
        </tr>`,
      )
      .join('');

    if (traceFeedback) traceFeedback.textContent = '';
    if (traceBreakdown) traceBreakdown.innerHTML = '';
  }

  traceTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTraceMode = btn.dataset.traceMode;
      traceTabs.forEach((b) => {
        const on = b.dataset.traceMode === activeTraceMode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      renderTraceTable();
    });
  });

  traceCheckBtn?.addEventListener('click', () => {
    const inputs = [...document.querySelectorAll('.al-trace-input')];
    const submitted = inputs.map((el) => el.value);
    const report = checkTraceSubmission(activeTraceMode, submitted);

    inputs.forEach((el, idx) => {
      const ok = report.results[idx].ok;
      el.classList.toggle('is-ok', ok);
      el.classList.toggle('is-bad', !ok);
    });

    if (traceFeedback) {
      traceFeedback.className = `al-feedback ${report.allCorrect ? 'ok' : 'err'}`;
      traceFeedback.textContent = report.allCorrect
        ? `✓ All ${report.total} correct!`
        : `${report.correctCount} / ${report.total} correct — check highlighted rows.`;
    }
    if (traceBreakdown) {
      const wrong = report.results.filter((r) => !r.ok);
      traceBreakdown.innerHTML = wrong.length
        ? wrong.map((w) => `<p>${w.step}: ${w.hint}</p>`).join('')
        : '<p>Every register value matches exact execution!</p>';
    }
  });

  traceRevealBtn?.addEventListener('click', () => {
    const ex = TRACE_EXERCISES[activeTraceMode];
    const inputs = [...document.querySelectorAll('.al-trace-input')];
    inputs.forEach((el, idx) => {
      el.value = ex.rows[idx].answer.den === 1n
        ? String(ex.rows[idx].answer.num)
        : `${ex.rows[idx].answer.num}/${ex.rows[idx].answer.den}`;
      el.classList.remove('is-bad');
      el.classList.add('is-ok');
    });
    if (traceFeedback) {
      traceFeedback.className = 'al-feedback';
      traceFeedback.textContent = 'Answers shown.';
    }
    if (traceBreakdown) {
      traceBreakdown.innerHTML = ex.rows.map((r) => `<p>${r.step}: ${r.hint}</p>`).join('');
    }
  });

  traceResetBtn?.addEventListener('click', () => renderTraceTable());

  /* ============================================================================
     PRACTICE & DEBUGGING CHECKER
     ============================================================================ */
  const hintsToggle = document.getElementById('al-hints-toggle');
  const scoreBadge = document.getElementById('al-practice-score');
  const solvedQuestions = new Set();

  hintsToggle?.addEventListener('change', (e) => {
    document.body.classList.toggle('al-show-hints', e.target.checked);
  });

  document.querySelectorAll('.al-practice button[data-check]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q;
      const type = btn.dataset.check;
      const ans = btn.dataset.ans;
      const input = document.getElementById(`alans-${q}`);
      const fb = document.getElementById(`alfb-${q}`);
      const hint = document.getElementById(`alhint-${q}`);
      if (!input || !fb) return;

      let ok = false;
      if (type === 'num') {
        const val = parseFloat(input.value);
        const tol = parseFloat(btn.dataset.tol || '0');
        if (Number.isNaN(val)) {
          fb.textContent = 'Enter a number.';
          fb.className = 'al-feedback err';
          return;
        }
        ok = Math.abs(val - parseFloat(ans)) <= tol;
      } else {
        ok = input.value.trim().toLowerCase() === ans.toLowerCase();
      }

      if (ok) {
        fb.textContent = '✓ Correct!';
        fb.className = 'al-feedback ok';
        solvedQuestions.add(q);
      } else {
        fb.textContent = '✗ Try again.';
        fb.className = 'al-feedback err';
        if (hint) hint.style.display = 'block';
      }

      if (scoreBadge) {
        scoreBadge.textContent = `Completed: ${solvedQuestions.size} / 9`;
      }
    });
  });

  /* ── Initial Render ──────────────────────────────────────────────────────── */
  renderChallenges();
  renderStatic1843Table();
  renderEngine();
  renderNumberCardUI();
  renderDeckUI();
  renderLoomMatrix();
  updateLoomEncoding(0);
  drawLoomCanvas();
  renderTraceTable();
})();
