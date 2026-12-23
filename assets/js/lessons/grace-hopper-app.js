import {
  CHALLENGES,
  COBOL_PRESETS,
  COBOL_PRESET_ORDER,
  MARK_II_CASES,
  MARK_II_CASE_ORDER,
  SIGNAL_MEDIA,
  TRACE_EXERCISES,
  WIRE_PRESETS,
  WIRE_PRESET_ORDER,
  checkTraceSubmission,
  compileCobol,
  computeSignalPhysics,
  evaluateChallenges,
  executeCompiledProgram,
  formatDistance,
  formatDurationNs,
  simulateMarkIIRelays,
} from './grace-hopper-engine.js';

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

  function playTone(freq, duration = 0.1, type = 'triangle', gainPeak = 0.04) {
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

  /* ── Toast & Mastery Challenges ──────────────────────────────────────────── */
  const toastEl = document.getElementById('gh-toast');
  let toastTimer = null;
  function showToast(msg) {
    if (window.LessonContent?.toast) {
      window.LessonContent.toast(msg);
    }
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  const challengeProgress = {};
  const challengePill = document.getElementById('gh-challenge-pill');
  const challengeDrawer = document.getElementById('gh-challenges-drawer');
  const challengeList = document.getElementById('gh-challenges-list');
  const challengeCloseBtn = document.getElementById('gh-challenges-close');

  const modeTabs = [...document.querySelectorAll('[data-gh-tab]')];
  const modePanels = [...document.querySelectorAll('[data-gh-panel]')];
  let activeTab = 'compiler';

  let compilerSim2d = null;
  let wireSim2d = null;
  let bugSim2d = null;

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
      card.className = `gh-challenge-item${item.completed ? ' is-done' : ''}`;

      const top = document.createElement('div');
      top.className = 'gh-challenge-top';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const badge = document.createElement('span');
      badge.className = 'gh-challenge-state';
      badge.textContent = item.completed ? 'Done ✓' : 'Try it';
      top.append(title, badge);

      const desc = document.createElement('p');
      desc.textContent = item.description;

      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'gh-mini-btn';
      goBtn.textContent = item.completed ? 'Revisit workspace' : 'Go to workspace →';
      goBtn.addEventListener('click', () => {
        switchModeTab(item.tab);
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
      showToast(`✓ Challenge complete: ${ch.title}`);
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
    compilerSim2d?.resize();
    wireSim2d?.resize();
    bugSim2d?.resize();
  }

  function switchModeTab(tabId) {
    activeTab = tabId;
    modeTabs.forEach((btn) => {
      const isMatch = btn.dataset.ghTab === tabId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
      btn.tabIndex = isMatch ? 0 : -1;
    });
    modePanels.forEach((panel) => {
      panel.hidden = panel.dataset.ghPanel !== tabId;
    });
    if (tabId !== 'compiler') pauseCompilerPlayback();
    requestAnimationFrame(() => {
      resizeAllCanvases();
      window.dispatchEvent(new Event('resize'));
    });
  }

  modeTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchModeTab(btn.dataset.ghTab));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % modeTabs.length
            : (idx - 1 + modeTabs.length) % modeTabs.length;
        modeTabs[nextIdx].focus();
        switchModeTab(modeTabs[nextIdx].dataset.ghTab);
      }
    });
  });

  document.addEventListener('creation-app-resize', () => {
    requestAnimationFrame(resizeAllCanvases);
  });

  /* ============================================================================
     TAB 1: FLOW-MATIC / COBOL MINI-COMPILER & CPU LAB
     ============================================================================ */
  const compilerCanvas = document.getElementById('gh-compiler-canvas');
  const presetSelect = document.getElementById('gh-preset-select');
  const compileBtn = document.getElementById('gh-compile-btn');
  const backBtn = document.getElementById('gh-back');
  const playBtn = document.getElementById('gh-play');
  const nextBtn = document.getElementById('gh-next');
  const resetBtn = document.getElementById('gh-reset');
  const bugToggleBtn = document.getElementById('gh-bug-toggle');
  const soundBtn = document.getElementById('gh-sound-toggle');
  const seekSlider = document.getElementById('gh-seek');

  const stepReadout = document.getElementById('gh-step-readout');
  const hudLeft = document.getElementById('gh-hud-left');
  const hudRight = document.getElementById('gh-hud-right');
  const statStage = document.getElementById('gh-stat-stage');
  const statRegs = document.getElementById('gh-stat-regs');
  const statBus = document.getElementById('gh-stat-bus');
  const statOut = document.getElementById('gh-stat-out');

  const codeEditor = document.getElementById('gh-code-editor');
  const editorStatus = document.getElementById('gh-editor-status');
  const errorBanner = document.getElementById('gh-compile-errors');
  const narrationBox = document.getElementById('gh-narration-box');
  const phasePill = document.getElementById('gh-phase-pill');
  const narrationText = document.getElementById('gh-narration-text');
  const teletypeBar = document.getElementById('gh-teletype-bar');

  const asmBody = document.getElementById('gh-asm-tbody');
  const binBody = document.getElementById('gh-bin-tbody');
  const symBody = document.getElementById('gh-sym-tbody');
  const pythonOut = document.getElementById('gh-python-out');
  const copyPythonBtn = document.getElementById('gh-copy-python');

  const inspTabs = [...document.querySelectorAll('[data-gh-insp-tab]')];
  const inspPanels = [...document.querySelectorAll('[data-gh-insp-panel]')];

  let currentPresetId = 'payroll';
  let injectHandCodeBug = false;
  let compiledProg = compileCobol(COBOL_PRESETS.payroll.source, { injectHandCodeBug });
  let execResult = executeCompiledProgram(compiledProg);
  let stepIdx = 0;
  let compilerPlaying = false;
  let compilerTimer = null;
  let compilerSound = false;
  let compilerAnimStart = -Infinity;
  let pulsePhase = 0;

  if (presetSelect) {
    COBOL_PRESET_ORDER.forEach((id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = COBOL_PRESETS[id].title;
      presetSelect.appendChild(opt);
    });
    presetSelect.value = currentPresetId;
  }

  if (codeEditor) {
    codeEditor.value = COBOL_PRESETS[currentPresetId].source;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function pauseCompilerPlayback() {
    if (compilerTimer) {
      clearInterval(compilerTimer);
      compilerTimer = null;
    }
    compilerPlaying = false;
    if (playBtn) {
      playBtn.textContent = 'Play';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function playCompilerSound(step) {
    if (!compilerSound || !step) return;
    if (step.bugActive || step.runtimeError) playTone(150, 0.16, 'sawtooth', 0.04);
    else if (step.output.length && step.phase.includes('PRINT')) playTone(680, 0.14, 'sine', 0.045);
    else playTone(290 + (step.stepIndex % 6) * 35, 0.07, 'triangle', 0.028);
  }

  function startCompilerPlayback() {
    if (compilerPlaying || !compiledProg.ok) return;
    if (stepIdx >= execResult.steps.length - 1) stepIdx = 0;
    compilerPlaying = true;
    if (playBtn) {
      playBtn.textContent = 'Pause';
      playBtn.setAttribute('aria-pressed', 'true');
    }
    compilerTimer = setInterval(() => {
      if (stepIdx < execResult.steps.length - 1) {
        stepIdx += 1;
        compilerAnimStart = performance.now();
        playCompilerSound(execResult.steps[stepIdx]);
        renderCompiler();
      } else {
        pauseCompilerPlayback();
        renderCompiler();
      }
    }, 850);
    renderCompiler();
  }

  function seekCompiler(nextIdx) {
    pauseCompilerPlayback();
    if (!execResult.steps.length) return;
    stepIdx = Math.max(0, Math.min(execResult.steps.length - 1, nextIdx));
    compilerAnimStart = performance.now();
    playCompilerSound(execResult.steps[stepIdx]);
    renderCompiler();
  }

  function runCompile(fromUserEdit = false, preserveStep = false) {
    pauseCompilerPlayback();
    const src = codeEditor ? codeEditor.value : COBOL_PRESETS[currentPresetId].source;
    const candidate = compileCobol(src, { injectHandCodeBug });
    compiledProg = candidate;

    if (!candidate.ok) {
      execResult = { ok: false, steps: [], output: [], runtimeError: null };
      if (errorBanner) {
        const firstErr = candidate.errors[0];
        errorBanner.innerHTML = `<strong>Line ${firstErr.line}:</strong> ${escapeHtml(firstErr.message)} <em>${escapeHtml(firstErr.hint)}</em>`;
        errorBanner.hidden = false;
      }
      if (editorStatus) editorStatus.textContent = `${candidate.errors.length} error(s)`;
      renderCompiler();
      return;
    }

    if (errorBanner) errorBanner.hidden = true;
    if (editorStatus) {
      editorStatus.textContent = `${candidate.instructions.length} instructions · ${candidate.symbolTable.length} vars`;
    }

    execResult = executeCompiledProgram(candidate);
    stepIdx = preserveStep
      ? Math.min(stepIdx, Math.max(0, execResult.steps.length - 1))
      : fromUserEdit
        ? Math.max(0, execResult.steps.length - 1)
        : 0;

    if (fromUserEdit) {
      const presetSrc = COBOL_PRESETS[currentPresetId]?.source.trim();
      if (src.trim() !== presetSrc) {
        markChallenge('edit-cobol');
      }
      markChallenge('compile-run');
    }
    if (injectHandCodeBug && candidate.bugSummary) {
      markChallenge('catch-handcode-bug');
    }

    compilerAnimStart = performance.now();
    renderCompiler();
  }

  function drawCompilerFrame() {
    if (!compilerCanvas) return;
    const ctx = compilerCanvas.getContext('2d');
    const W = compilerSim2d ? compilerSim2d.width : compilerCanvas.clientWidth || 640;
    const H = compilerSim2d ? compilerSim2d.height : compilerCanvas.clientHeight || 340;
    if (W < 40 || H < 40) return;
    if (!compilerSim2d) {
      compilerCanvas.width = W;
      compilerCanvas.height = H;
    }

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f1b30');
    bg.addColorStop(1, '#060b14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle PCB trace grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 20; y < H; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    if (!compiledProg.ok) {
      ctx.fillStyle = '#fda4af';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Compiler halted — fix syntax in the COBOL editor →', W / 2, H / 2);
      ctx.textBaseline = 'alphabetic';
      return;
    }

    const step = execResult.steps[stepIdx] || execResult.steps[0];
    const insn = step.insnIndex >= 0 ? compiledProg.instructions[step.insnIndex] : null;
    const padX = 12;
    const topY = 10;

    // 1. 4-Stage Pipeline Chevron Bar
    const stages = [
      { id: 'compile-lex', label: '1. Lexer' },
      { id: 'compile-sym', label: '2. Symbols' },
      { id: 'compile-gen', label: '3. Code Gen' },
      { id: 'execute', label: '4. CPU Run' },
    ];
    const activeStageIdx = Math.max(0, stages.findIndex((s) => s.id === step.stage));
    const badgeW = W < 500 ? 96 : 124;
    const pipeTotalW = W - padX * 2 - badgeW - 8;
    const pipeGap = 5;
    const pipeW = (pipeTotalW - pipeGap * 3) / 4;
    const pipeH = 22;

    stages.forEach((st, idx) => {
      const sx = padX + idx * (pipeW + pipeGap);
      const isActive = idx === activeStageIdx;
      const isDone = idx < activeStageIdx;
      ctx.fillStyle = isActive
        ? (step.bugActive ? '#9f1239' : '#0f766e')
        : isDone
          ? 'rgba(15, 118, 110, 0.28)'
          : '#0e1729';
      ctx.beginPath();
      ctx.roundRect(sx, topY, pipeW, pipeH, 5);
      ctx.fill();
      ctx.strokeStyle = isActive
        ? (step.bugActive ? '#fda4af' : '#5eead4')
        : isDone
          ? 'rgba(94, 234, 212, 0.42)'
          : 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = isActive ? 1.5 : 1;
      ctx.stroke();

      ctx.fillStyle = isActive ? '#ffffff' : isDone ? '#99f6e4' : '#94a3b8';
      ctx.font = `700 ${W < 480 ? 8.5 : 10}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.label, sx + pipeW / 2, topY + pipeH / 2, pipeW - 6);
    });

    // Clean / Bug status pill top-right
    const statusX = padX + pipeTotalW + 8;
    ctx.fillStyle = injectHandCodeBug ? 'rgba(159, 18, 57, 0.85)' : 'rgba(15, 89, 82, 0.55)';
    ctx.beginPath();
    ctx.roundRect(statusX, topY, badgeW, pipeH, 5);
    ctx.fill();
    ctx.strokeStyle = injectHandCodeBug ? '#fda4af' : 'rgba(94, 234, 212, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = injectHandCodeBug ? '#ffe4e6' : '#ccfbf1';
    ctx.font = `700 ${W < 480 ? 8.5 : 9.5}px ui-monospace, monospace`;
    ctx.fillText(injectHandCodeBug ? 'HEX BUG ON' : 'COMPILER CLEAN', statusX + badgeW / 2, topY + pipeH / 2, badgeW - 8);

    // 2. Stage-Aware Translation Strip (Tokens / Symbol Map / Active Assembly)
    const transY = topY + pipeH + 8;
    const transH = 34;
    ctx.fillStyle = step.bugActive ? '#4c0519' : '#0b1528';
    ctx.beginPath();
    ctx.roundRect(padX, transY, W - padX * 2, transH, 6);
    ctx.fill();
    ctx.strokeStyle = step.bugActive ? '#fda4af' : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    if (step.stage === 'compile-lex') {
      const firstStmt = compiledProg.statements[0];
      const toks = firstStmt.tokens.slice(0, 6);
      const pillGap = 6;
      const avail = W - padX * 2 - 20;
      const pillW = Math.min(96, (avail - pillGap * (toks.length - 1)) / Math.max(1, toks.length));
      const startX = W / 2 - (toks.length * pillW + (toks.length - 1) * pillGap) / 2;
      toks.forEach((tok, i) => {
        const px = startX + i * (pillW + pillGap);
        const isNum = /^-?\d/.test(tok);
        const isVerb = i === 0 || tok === 'TO' || tok === 'BY' || tok === 'FROM' || tok === 'GIVING';
        ctx.fillStyle = isNum ? '#451a03' : isVerb ? '#134e4a' : '#1e293b';
        ctx.beginPath();
        ctx.roundRect(px, transY + 5, pillW, transH - 10, 4);
        ctx.fill();
        ctx.strokeStyle = isNum ? '#fbbf24' : isVerb ? '#5eead4' : '#7dd3fc';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.fillText(tok, px + pillW / 2, transY + transH / 2, pillW - 6);
      });
    } else if (step.stage === 'compile-sym') {
      const syms = compiledProg.symbolTable.slice(0, 4);
      const pillGap = 8;
      const avail = W - padX * 2 - 20;
      const pillW = Math.min(132, (avail - pillGap * (syms.length - 1)) / Math.max(1, syms.length));
      const startX = W / 2 - (syms.length * pillW + (syms.length - 1) * pillGap) / 2;
      syms.forEach((sym, i) => {
        const px = startX + i * (pillW + pillGap);
        ctx.fillStyle = '#13213a';
        ctx.beginPath();
        ctx.roundRect(px, transY + 5, pillW, transH - 10, 4);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 9.5px ui-monospace, monospace';
        ctx.fillText(`${sym.name} → ${sym.hexAddr}`, px + pillW / 2, transY + transH / 2, pillW - 6);
      });
    } else {
      ctx.fillStyle = step.bugActive ? '#ffe4e6' : '#e0f2fe';
      ctx.font = `700 ${W < 480 ? 10 : 11.5}px ui-monospace, monospace`;
      const bannerTxt = insn
        ? `L${insn.sourceLine}: ${insn.sourceText}   ⇒   ${insn.opcode} ${insn.operands}`
        : `Generated ${compiledProg.instructions.length} 32-bit machine instructions`;
      ctx.fillText(bannerTxt, W / 2, transY + transH / 2, W - padX * 2 - 16);
    }

    // 3. Magnetic Core Memory Modules
    const memEntries = Object.entries(step.memory);
    const memTop = transY + transH + 10;
    const memH = 54;
    const maxSlots = Math.min(6, Math.max(1, memEntries.length));
    const slotGap = 7;
    const availW = W - padX * 2;
    const slotW = (availW - slotGap * (maxSlots - 1)) / maxSlots;
    const slotCenters = {};

    memEntries.slice(0, maxSlots).forEach(([addr, info], idx) => {
      const sx = padX + idx * (slotW + slotGap);
      const cx = sx + slotW / 2;
      slotCenters[addr] = cx;
      const isRead = step.readAddr === addr;
      const isWrite = step.writeAddr === addr;
      const isBugSlot = step.bugActive && isRead;

      ctx.fillStyle = isBugSlot
        ? '#4c0519'
        : isWrite
          ? '#422006'
          : isRead
            ? '#0f3f3c'
            : '#0f182a';
      ctx.beginPath();
      ctx.roundRect(sx, memTop, slotW, memH, 7);
      ctx.fill();
      ctx.strokeStyle = isBugSlot
        ? '#fda4af'
        : isWrite
          ? '#fbbf24'
          : isRead
            ? '#5eead4'
            : 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = isRead || isWrite || isBugSlot ? 2 : 1;
      ctx.stroke();

      // Header address band
      ctx.fillStyle = isBugSlot ? 'rgba(190, 18, 60, 0.5)' : 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(sx + 1, memTop + 1, slotW - 2, 15, [6, 6, 0, 0]);
      ctx.fill();

      ctx.fillStyle = isBugSlot ? '#fecdd3' : '#93c5fd';
      ctx.font = `700 ${slotW < 85 ? 8.5 : 9.5}px ui-monospace, monospace`;
      ctx.fillText(isBugSlot ? `${addr} WRONG!` : addr, cx, memTop + 8.5, slotW - 6);

      ctx.fillStyle = '#f8fafc';
      ctx.font = `800 ${slotW < 85 ? 12 : 14}px ui-monospace, monospace`;
      ctx.fillText(String(info.value), cx, memTop + 29, slotW - 8);

      ctx.fillStyle = isWrite ? '#fde68a' : isRead ? '#5eead4' : '#cbd5e1';
      ctx.font = `700 ${slotW < 85 ? 8.5 : 9.5}px sans-serif`;
      ctx.fillText(info.name, cx, memTop + 45, slotW - 6);

      // Gold connector pin tab on bottom edge
      ctx.fillStyle = isWrite ? '#fbbf24' : isRead ? '#5eead4' : '#475569';
      ctx.fillRect(cx - 8, memTop + memH - 1, 16, 3);
    });

    // 4. UNIVAC CPU & ALU Box + 32-Bit Binary LED Strip
    const outH = 34;
    const outY = H - outH - 8;
    const busGap = 20;
    const cpuTop = memTop + memH + busGap;
    const cpuH = Math.max(78, outY - cpuTop - 8);
    const busY = memTop + memH + busGap / 2;
    const animT = prefersReducedMotion()
      ? 1
      : Math.min(1, (performance.now() - compilerAnimStart) / 480);

    // Curved data bus traces
    if (step.readAddr && slotCenters[step.readAddr] !== undefined) {
      const rx = slotCenters[step.readAddr];
      const targetX = W / 2 - 46;
      ctx.strokeStyle = step.bugActive ? '#fda4af' : '#2dd4bf';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rx, memTop + memH + 2);
      ctx.lineTo(rx, busY);
      ctx.lineTo(targetX, busY);
      ctx.lineTo(targetX, cpuTop);
      ctx.stroke();

      if (animT < 1) {
        const px = rx + (targetX - rx) * animT;
        ctx.fillStyle = step.bugActive ? '#ffe4e6' : '#99f6e4';
        ctx.beginPath();
        ctx.arc(px, busY, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (step.writeAddr && slotCenters[step.writeAddr] !== undefined) {
      const wx = slotCenters[step.writeAddr];
      const srcX = W / 2 + 46;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(srcX, cpuTop);
      ctx.lineTo(srcX, busY + 3);
      ctx.lineTo(wx, busY + 3);
      ctx.lineTo(wx, memTop + memH + 2);
      ctx.stroke();

      if (animT < 1) {
        const px = srcX + (wx - srcX) * animT;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, busY + 3, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#0f182a';
    ctx.beginPath();
    ctx.roundRect(padX, cpuTop, W - padX * 2, cpuH, 9);
    ctx.fill();
    ctx.strokeStyle = step.bugActive ? '#fda4af' : '#2dd4bf';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // CPU Registers + Central ALU Plaque
    const regItems = [
      { label: 'R1 (Acc)', val: String(step.regs.R1), col: '#5eead4' },
      { label: 'R2 (ALU)', val: String(step.regs.R2), col: '#7dd3fc' },
      { label: 'ALU Op', val: insn ? insn.opcode : step.stage.replace('compile-', '').toUpperCase(), col: step.bugActive ? '#fda4af' : '#fde68a' },
      { label: 'PC', val: insn ? `#${insn.index}` : '—', col: '#e2e8f0' },
      { label: 'FLAGS', val: step.regs.FLAGS, col: '#c4b5fd' },
    ];
    const regGap = 6;
    const regW = Math.min(116, (W - padX * 2 - 20 - regGap * 4) / 5);
    const totalRegW = regW * 5 + regGap * 4;
    const regStartX = (W - totalRegW) / 2;
    const regH = Math.min(44, Math.max(32, cpuH - 64));

    regItems.forEach((r, idx) => {
      const rx = regStartX + idx * (regW + regGap);
      const ry = cpuTop + 10;
      ctx.fillStyle = idx === 2 ? '#16243d' : '#070c16';
      ctx.beginPath();
      ctx.roundRect(rx, ry, regW, regH, 6);
      ctx.fill();
      ctx.strokeStyle = idx === 2
        ? (step.bugActive ? '#fda4af' : 'rgba(251, 191, 36, 0.5)')
        : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 8.5px sans-serif';
      ctx.fillText(r.label, rx + regW / 2, ry + 11, regW - 6);

      ctx.fillStyle = r.col;
      ctx.font = `800 ${regW < 80 ? 10.5 : 12}px ui-monospace, monospace`;
      ctx.fillText(r.val, rx + regW / 2, ry + regH - 11, regW - 6);
    });

    // 32-bit Binary LED strip + Instruction Decoder Breakdown inside CPU box
    const ledY = cpuTop + regH + 22;
    const bitStr = insn ? insn.binary.replace(/\s+/g, '') : '0'.repeat(32);
    const ledSpan = Math.min(W - padX * 2 - 36, 420);
    const ledStartX = W / 2 - ledSpan / 2;
    const bitStep = ledSpan / 35;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 8.5px ui-monospace, monospace';
    ctx.textAlign = 'right';
    if (ledStartX - 10 > padX + 42) {
      ctx.fillText('32-BIT:', ledStartX - 6, ledY);
    }
    ctx.textAlign = 'center';

    let gx = 0;
    for (let b = 0; b < 32; b++) {
      if (b > 0 && b % 8 === 0) gx += bitStep;
      const bx = ledStartX + b * bitStep + gx;
      const isOne = bitStr[b] === '1';
      ctx.fillStyle = isOne
        ? (b < 8 ? '#5eead4' : b < 16 ? '#7dd3fc' : '#fbbf24')
        : '#1e293b';
      ctx.beginPath();
      ctx.arc(bx, ledY, W < 460 ? 2.6 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (cpuH > regH + 48) {
      const decY = ledY + 18;
      ctx.font = '600 9.5px ui-monospace, monospace';
      if (insn) {
        const hexParts = insn.hex.split(' ');
        ctx.fillStyle = '#5eead4';
        ctx.fillText(`OP ${hexParts[0] || '00'}`, W / 2 - 115, decY, 90);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(`REG ${hexParts[1] || '00'}`, W / 2 - 20, decY, 90);
        ctx.fillStyle = step.bugActive ? '#fda4af' : '#fde68a';
        ctx.fillText(`OPERAND ${hexParts[2] || '00'}${hexParts[3] || '00'}`, W / 2 + 100, decY, 130);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('A-0 / FLOW-MATIC compiler pipeline translating source into 32-bit words', W / 2, decY, W - padX * 2 - 24);
      }
    }

    // 5. Perforated Teletype Paper Tape (Bottom)
    const hasOut = step.output.length > 0;
    ctx.fillStyle = hasOut ? (injectHandCodeBug ? '#4c0519' : '#f4ecd8') : '#0c1424';
    ctx.beginPath();
    ctx.roundRect(padX, outY, W - padX * 2, outH, 7);
    ctx.fill();
    ctx.strokeStyle = hasOut ? (injectHandCodeBug ? '#fda4af' : '#d97706') : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Sprocket holes on teletype paper
    const holeColor = hasOut ? (injectHandCodeBug ? 'rgba(253, 164, 175, 0.4)' : 'rgba(120, 53, 15, 0.35)') : 'rgba(148, 163, 184, 0.2)';
    ctx.fillStyle = holeColor;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(padX + 12, outY + 9 + i * 8, 1.8, 0, Math.PI * 2);
      ctx.arc(W - padX - 12, outY + 9 + i * 8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = hasOut ? (injectHandCodeBug ? '#ffe4e6' : '#291a05') : '#94a3b8';
    ctx.font = '700 11.5px ui-monospace, monospace';
    const outSummary = hasOut
      ? `TELETYPE PRINT:  ${step.output.join('   |   ')}`
      : 'TELETYPE PAPER: waiting for DISPLAY instruction…';
    ctx.fillText(outSummary, W / 2, outY + outH / 2, W - padX * 2 - 44);
    ctx.textBaseline = 'alphabetic';
  }

  function renderCompiler() {
    drawCompilerFrame();

    if (!compiledProg.ok) {
      if (backBtn) backBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (playBtn) playBtn.disabled = true;
      if (statStage) statStage.textContent = 'Syntax Error';
      if (statRegs) statRegs.textContent = '—';
      if (statBus) statBus.textContent = '—';
      if (statOut) statOut.textContent = 'Fix code';
      return;
    }

    if (playBtn) playBtn.disabled = false;
    const total = execResult.steps.length;
    const step = execResult.steps[stepIdx] || execResult.steps[0];
    const activeInsnIdx = step.insnIndex;

    if (stepIdx >= total - 1 && execResult.ok && step.output.length) {
      markChallenge('compile-run');
    }

    if (backBtn) backBtn.disabled = stepIdx === 0;
    if (nextBtn) nextBtn.disabled = stepIdx >= total - 1;
    if (seekSlider) {
      seekSlider.max = String(total);
      seekSlider.value = String(stepIdx + 1);
      seekSlider.setAttribute('aria-valuetext', `Step ${stepIdx + 1} of ${total}: ${step.phase}`);
    }
    if (stepReadout) {
      stepReadout.textContent = `Step ${stepIdx + 1} / ${total}`;
    }

    if (hudLeft) {
      hudLeft.textContent = `${COBOL_PRESETS[currentPresetId]?.title || 'Custom COBOL'} · Step ${stepIdx + 1}/${total}`;
    }
    if (hudRight) {
      hudRight.textContent = injectHandCodeBug ? 'Hand-Code Bug: ON' : 'Compiler Clean';
      hudRight.classList.toggle('is-bug', injectHandCodeBug || Boolean(step.bugActive));
    }

    if (statStage) statStage.textContent = step.stage.startsWith('compile') ? 'Compile' : `PC #${Math.max(0, activeInsnIdx)}`;
    if (statRegs) statRegs.textContent = `R1=${step.regs.R1} R2=${step.regs.R2}`;
    if (statBus) statBus.textContent = step.writeAddr ? `W→${step.writeAddr}` : step.readAddr ? `R←${step.readAddr}` : 'Internal';
    if (statOut) {
      statOut.textContent = step.output.length ? step.output[step.output.length - 1] : '—';
      statOut.classList.toggle('is-warn', Boolean(step.bugActive || step.runtimeError));
    }

    if (narrationBox) narrationBox.classList.toggle('is-bug', Boolean(step.bugActive || step.runtimeError));
    if (phasePill) phasePill.textContent = step.phase;
    if (narrationText) narrationText.textContent = step.detail;

    if (teletypeBar) {
      if (!step.output.length) {
        teletypeBar.innerHTML = '<span>Teletype output: waiting for DISPLAY…</span>';
      } else {
        teletypeBar.innerHTML =
          '<span>Teletype:</span> ' +
          step.output
            .map((line) => `<span class="gh-tape-chip${injectHandCodeBug ? ' is-bug' : ''}">${escapeHtml(line)}</span>`)
            .join('');
      }
    }

    if (asmBody) {
      asmBody.innerHTML = compiledProg.instructions
        .map((insn) => {
          const cls = insn.index === activeInsnIdx
            ? 'is-current'
            : insn.bugCorrupted
              ? 'is-bug'
              : '';
          return `<tr class="${cls}" data-insn-idx="${insn.index}">
            <td>#${insn.index}</td>
            <td><code>${escapeHtml(insn.opcode)} ${escapeHtml(insn.operands)}</code></td>
            <td>${escapeHtml(insn.comment)}</td>
          </tr>`;
        })
        .join('');
      asmBody.querySelectorAll('[data-insn-idx]').forEach((tr) => {
        tr.addEventListener('click', () => {
          const targetInsn = Number(tr.dataset.insnIdx);
          const match = execResult.steps.findIndex((s) => s.insnIndex === targetInsn && s.stage === 'execute');
          if (match >= 0) seekCompiler(match);
        });
      });
    }

    if (binBody) {
      binBody.innerHTML = compiledProg.instructions
        .map((insn) => {
          const cls = insn.index === activeInsnIdx
            ? 'is-current'
            : insn.bugCorrupted
              ? 'is-bug'
              : '';
          return `<tr class="${cls}">
            <td>#${insn.index}</td>
            <td><code>${escapeHtml(insn.hex)}</code></td>
            <td><code>${escapeHtml(insn.binary)}</code></td>
          </tr>`;
        })
        .join('');
    }

    if (symBody) {
      symBody.innerHTML = compiledProg.symbolTable
        .map((sym) => {
          const memVal = step.memory[sym.hexAddr]?.value ?? 0;
          const isRead = step.readAddr === sym.hexAddr;
          const isWrite = step.writeAddr === sym.hexAddr;
          const cls = isWrite ? 'is-write' : isRead ? 'is-read' : '';
          return `<tr class="${cls}">
            <th scope="row">${escapeHtml(sym.name)}</th>
            <td><code>${sym.hexAddr}</code></td>
            <td>${memVal}</td>
            <td>Line ${sym.declaredLine}</td>
          </tr>`;
        })
        .join('');
    }

    if (pythonOut) {
      pythonOut.innerHTML = compiledProg.pythonLines
        .map(
          (line, idx) =>
            `<span class="gh-code-line${idx === step.pyLine ? ' is-active' : ''}">${escapeHtml(line)}</span>`,
        )
        .join('');
    }
  }

  presetSelect?.addEventListener('change', (e) => {
    currentPresetId = e.target.value;
    if (codeEditor) codeEditor.value = COBOL_PRESETS[currentPresetId].source;
    runCompile(false, false);
  });

  compileBtn?.addEventListener('click', () => runCompile(true, false));

  bugToggleBtn?.addEventListener('click', () => {
    injectHandCodeBug = !injectHandCodeBug;
    bugToggleBtn.setAttribute('aria-pressed', String(injectHandCodeBug));
    bugToggleBtn.textContent = `Hand-Code Bug: ${injectHandCodeBug ? 'On' : 'Off'}`;
    runCompile(false, true);
  });

  backBtn?.addEventListener('click', () => seekCompiler(stepIdx - 1));
  nextBtn?.addEventListener('click', () => seekCompiler(stepIdx + 1));
  resetBtn?.addEventListener('click', () => seekCompiler(0));
  playBtn?.addEventListener('click', () =>
    compilerPlaying ? pauseCompilerPlayback() : startCompilerPlayback(),
  );
  seekSlider?.addEventListener('input', (e) => seekCompiler(Number(e.target.value) - 1));
  soundBtn?.addEventListener('click', () => {
    compilerSound = !compilerSound;
    soundBtn.setAttribute('aria-pressed', String(compilerSound));
    soundBtn.classList.toggle('is-active', compilerSound);
    soundBtn.innerHTML = compilerSound ? '&#128266;' : '&#128264;';
    soundBtn.setAttribute('aria-label', compilerSound ? 'Sound effects on' : 'Sound effects off');
    if (compilerSound) playTone(440, 0.08, 'triangle', 0.04);
  });
  copyPythonBtn?.addEventListener('click', () => {
    const code = compiledProg.pythonLines.join('\n');
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast('Python equivalent copied');
  });

  inspTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.ghInspTab;
      inspTabs.forEach((b) => {
        const active = b.dataset.ghInspTab === target;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      inspPanels.forEach((p) => {
        p.hidden = p.dataset.ghInspPanel !== target;
      });
    });
  });

  compilerCanvas?.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ') {
      e.preventDefault();
      compilerPlaying ? pauseCompilerPlayback() : startCompilerPlayback();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekCompiler(stepIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekCompiler(stepIdx - 1);
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      seekCompiler(0);
    }
  });

  if (compilerCanvas && window.SimKit?.canvas2d) {
    compilerSim2d = window.SimKit.canvas2d(compilerCanvas, {
      dpr: 2,
      onResize: () => drawCompilerFrame(),
    });
    window.SimKit.loop(
      (dt) => {
        if (activeTab !== 'compiler') return;
        const animating = compilerPlaying || performance.now() - compilerAnimStart < 520;
        if (animating && !prefersReducedMotion()) {
          pulsePhase += dt * 3;
          drawCompilerFrame();
        }
      },
      { el: window.SimKit.stage(compilerCanvas), maxDt: 0.05 },
    );
  }

  /* ============================================================================
     TAB 2: NANOSECOND & SPEED-OF-LIGHT WIRE LAB
     ============================================================================ */
  const wireCanvas = document.getElementById('gh-wire-canvas');
  const wirePresetWrap = document.getElementById('gh-wire-presets');
  const wireMediumSel = document.getElementById('gh-wire-medium');
  const wireTimeSlider = document.getElementById('gh-wire-time');
  const wireLenSlider = document.getElementById('gh-wire-length');
  const wireTimeOut = document.getElementById('gh-wire-time-out');
  const wireLenOut = document.getElementById('gh-wire-len-out');
  const wirePulseBtn = document.getElementById('gh-wire-pulse-btn');
  const wireAnalogyEl = document.getElementById('gh-wire-analogy');

  const wireHudLeft = document.getElementById('gh-wire-hud-left');
  const wireHudRight = document.getElementById('gh-wire-hud-right');
  const wireStatDist = document.getElementById('gh-wire-stat-dist');
  const wireStatVac = document.getElementById('gh-wire-stat-vac');
  const wireStatFreq = document.getElementById('gh-wire-stat-freq');
  const wireStatTime = document.getElementById('gh-wire-stat-time');
  const wireStatStatus = document.getElementById('gh-wire-stat-status');

  const WIRE_SHORT_LABELS = {
    'ns-1': '1 ns · Hopper’s Wire',
    'ghz-3': '3 GHz CPU (0.33 ns)',
    univac: 'UNIVAC I (444 ns)',
    'us-1': '1 µs · 984-ft Coil',
    'ms-1': '1 ms · 186 Miles',
    'sec-1': '1 s · 7.5× Earth',
  };

  const sliderToNs = (v) => Math.pow(10, -0.7 + (Number(v) / 1000) * 9.7);
  const nsToSlider = (ns) =>
    Math.max(0, Math.min(1000, Math.round(((Math.log10(Math.max(0.2, ns)) + 0.7) / 9.7) * 1000)));
  const sliderToCm = (v) => Math.pow(10, -0.3 + (Number(v) / 1000) * 10.8);
  const cmToSlider = (cm) =>
    Math.max(0, Math.min(1000, Math.round(((Math.log10(Math.max(0.5, cm)) + 0.3) / 10.8) * 1000)));

  let wireState = {
    presetId: 'ns-1',
    timeNs: 1,
    mediumId: 'vacuum',
    wireLengthCm: 29.9,
  };
  let wirePulseT = 1;
  let wirePulseAnimating = false;

  if (wirePresetWrap) {
    WIRE_PRESET_ORDER.forEach((id) => {
      const p = WIRE_PRESETS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gh-mini-btn${id === wireState.presetId ? ' is-active' : ''}`;
      btn.dataset.wirePreset = id;
      btn.textContent = WIRE_SHORT_LABELS[id] || p.label;
      btn.title = p.label;
      btn.addEventListener('click', () => {
        wireState = {
          presetId: id,
          timeNs: p.timeNs,
          mediumId: p.mediumId,
          wireLengthCm: p.wireLengthCm,
        };
        syncWireSlidersFromState();
        triggerWirePulse();
      });
      wirePresetWrap.appendChild(btn);
    });
  }

  if (wireMediumSel) {
    Object.values(SIGNAL_MEDIA).forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      wireMediumSel.appendChild(opt);
    });
    wireMediumSel.value = wireState.mediumId;
  }

  function syncWireSlidersFromState() {
    if (wireMediumSel) wireMediumSel.value = wireState.mediumId;
    if (wireTimeSlider) wireTimeSlider.value = String(nsToSlider(wireState.timeNs));
    if (wireLenSlider) wireLenSlider.value = String(cmToSlider(wireState.wireLengthCm));
    wirePresetWrap?.querySelectorAll('[data-wire-preset]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.wirePreset === wireState.presetId);
    });
  }

  function triggerWirePulse() {
    if (prefersReducedMotion()) {
      wirePulseT = 1;
      wirePulseAnimating = false;
    } else {
      wirePulseT = 0;
      wirePulseAnimating = true;
    }
    renderWire();
  }

  function drawWireFrame() {
    if (!wireCanvas) return;
    const ctx = wireCanvas.getContext('2d');
    const W = wireSim2d ? wireSim2d.width : wireCanvas.clientWidth || 620;
    const H = wireSim2d ? wireSim2d.height : wireCanvas.clientHeight || 280;
    if (W < 40 || H < 40) return;
    if (!wireSim2d) {
      wireCanvas.width = W;
      wireCanvas.height = H;
    }

    const phys = computeSignalPhysics(wireState);

    ctx.fillStyle = '#060c17';
    ctx.fillRect(0, 0, W, H);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 24; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 24; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const padX = 28;
    const txX = padX + 34;
    const rxX = W - padX - 34;
    const trackW = Math.max(90, rxX - txX);
    const wireY = Math.round(H * 0.46);

    // Top integrated header bar inside canvas
    ctx.fillStyle = '#0e1729';
    ctx.beginPath();
    ctx.roundRect(padX, 10, W - padX * 2, 24, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${phys.medium.label} · ${phys.frequencyLabel}`, padX + 10, 22);
    ctx.fillStyle = phys.arrivesInTick ? '#86efac' : '#fda4af';
    ctx.textAlign = 'right';
    ctx.fillText(phys.arrivesInTick ? 'SYNC OK' : 'TIMING VIOLATION', W - padX - 10, 22);

    // Clock Tick Countdown Dial at top-left near TX
    const dialX = txX;
    const dialY = wireY - 52;
    const dialR = 14;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = phys.arrivesInTick ? '#5eead4' : '#fb923c';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, -Math.PI / 2, -Math.PI / 2 + wirePulseT * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 8px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TICK', dialX, dialY);

    // Ghost Vacuum 1.00c Photon Race Track (when slower medium selected)
    if (phys.medium.factor < 0.99) {
      const vacRatio = Math.min(1, phys.vacuumCm / phys.wireLengthCm) * wirePulseT;
      const vacX = txX + trackW * vacRatio;
      const ghostY = wireY - 32;

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(txX, ghostY);
      ctx.lineTo(vacX, ghostY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(vacX, ghostY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 9px ui-monospace, monospace';
      ctx.textAlign = vacRatio > 0.65 ? 'right' : 'left';
      ctx.fillText(
        `1.00c vacuum (${formatDistance(phys.vacuumMeters).split(' (')[0]})`,
        vacRatio > 0.65 ? vacX - 8 : vacX + 8,
        ghostY - 11,
      );
    }

    // Physical Medium Conductor Track
    const barH = 18;
    if (phys.medium.id === 'copper') {
      const cuGrad = ctx.createLinearGradient(0, wireY - barH / 2, 0, wireY + barH / 2);
      cuGrad.addColorStop(0, '#7c2d12');
      cuGrad.addColorStop(0.5, '#ea580c');
      cuGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = cuGrad;
    } else if (phys.medium.id === 'pcb') {
      ctx.fillStyle = '#064e3b';
    } else if (phys.medium.id === 'fiber') {
      ctx.fillStyle = '#0f2942';
    } else {
      ctx.fillStyle = '#0f172a';
    }
    ctx.beginPath();
    ctx.roundRect(txX, wireY - barH / 2, trackW, barH, 8);
    ctx.fill();
    ctx.strokeStyle = phys.arrivesInTick ? '#2dd4bf' : '#fb923c';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Medium internal visual detail
    if (phys.medium.id === 'pcb') {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(txX + 4, wireY - 2, trackW - 8, 4);
      for (let vx = txX + 36; vx < rxX - 24; vx += 46) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(vx, wireY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (phys.medium.id === 'fiber') {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let fx = txX + 10; fx <= rxX - 10; fx += 20) {
        if (fx === txX + 10) ctx.moveTo(fx, wireY - 5);
        else ctx.lineTo(fx, ((fx - txX) / 20) % 2 === 0 ? wireY - 5 : wireY + 5);
      }
      ctx.stroke();
    }

    // Traveling EM Pulse Wavefront
    const reachedRatio = Math.min(1, phys.fractionReached) * wirePulseT;
    const pulseX = txX + trackW * reachedRatio;
    const grad = ctx.createLinearGradient(txX, 0, Math.max(txX + 6, pulseX), 0);
    grad.addColorStop(0, 'rgba(2, 132, 199, 0.85)');
    grad.addColorStop(1, phys.arrivesInTick ? '#5eead4' : '#fb7185');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(txX + 2, wireY - 5, Math.max(4, pulseX - txX - 2), 10, 5);
    ctx.fill();

    // Wave ripple trail
    if (pulseX > txX + 24) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let wx = txX + 8; wx < pulseX - 4; wx += 4) {
        const wy = wireY + Math.sin((wx - pulseX) * 0.25) * 3.5;
        if (wx === txX + 8) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }

    // Unreached shortfall indicator on Timing Violation
    if (!phys.arrivesInTick && wirePulseT >= 0.99 && pulseX < rxX - 12) {
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.72)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pulseX + 8, wireY);
      ctx.lineTo(rxX - 26, wireY);
      ctx.stroke();
      ctx.setLineDash([]);
      const shortCm = Math.max(0, phys.wireLengthCm - phys.mediumCm);
      ctx.fillStyle = '#fda4af';
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Short by ${formatDistance(shortCm / 100).split(' (')[0]}`, (pulseX + rxX) / 2, wireY - 15);
    }

    // Glowing wavefront head
    ctx.fillStyle = phys.arrivesInTick ? '#ccfbf1' : '#ffe4e6';
    ctx.beginPath();
    ctx.arc(pulseX, wireY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Scale Ruler below wire
    const rulerY = wireY + 22;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(txX, rulerY);
    ctx.lineTo(rxX, rulerY);
    ctx.stroke();
    for (let t = 0; t <= 4; t++) {
      const rx = txX + (trackW * t) / 4;
      ctx.beginPath();
      ctx.moveTo(rx, rulerY - 3);
      ctx.lineTo(rx, rulerY + 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 8.5px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('0', txX, rulerY + 13);
    ctx.textAlign = 'center';
    ctx.fillText(formatDistance((phys.wireLengthCm / 100) * 0.5).split(' (')[0], txX + trackW / 2, rulerY + 13);
    ctx.textAlign = 'right';
    ctx.fillText(formatDistance(phys.wireLengthCm / 100).split(' (')[0], rxX, rulerY + 13);

    // Hopper 11.8-inch (29.98 cm) reference marker when wire length is within 2.5m
    if (phys.wireLengthCm >= 10 && phys.wireLengthCm <= 250) {
      const hopperFrac = 29.98 / phys.wireLengthCm;
      if (hopperFrac > 0.05 && hopperFrac < 0.98) {
        const hx = txX + trackW * hopperFrac;
        ctx.strokeStyle = '#fbbf24';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, wireY - 46);
        ctx.lineTo(hx, rulerY + 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 9.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Hopper 1 ns (11.8 in)', hx, wireY - 54);
      }
    }

    // Transmitter & Receiver Nodes
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.roundRect(txX - 24, wireY - 22, 48, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TX', txX, wireY - 5);
    ctx.font = '600 9px ui-monospace, monospace';
    ctx.fillText('t = 0', txX, wireY + 9);

    ctx.fillStyle = phys.arrivesInTick ? '#14532d' : '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(rxX - 28, wireY - 22, 56, 44, 8);
    ctx.fill();
    ctx.strokeStyle = phys.arrivesInTick ? '#86efac' : '#fda4af';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px sans-serif';
    ctx.fillText('RX', rxX, wireY - 5);
    ctx.font = '600 8.5px ui-monospace, monospace';
    ctx.fillText(formatDistance(phys.wireLengthCm / 100).split(' (')[0], rxX, wireY + 9, 50);

    // Distance & Timing Status Banner
    const statusY = Math.round(H * 0.84);
    ctx.fillStyle = phys.arrivesInTick ? 'rgba(20, 83, 45, 0.72)' : 'rgba(136, 19, 55, 0.8)';
    ctx.beginPath();
    ctx.roundRect(padX, statusY - 17, W - padX * 2, 34, 8);
    ctx.fill();
    ctx.strokeStyle = phys.arrivesInTick ? '#86efac' : '#fda4af';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 11px ui-monospace, monospace';
    const msg = phys.arrivesInTick
      ? `SYNC OK: Arrives in ${formatDurationNs(phys.requiredTimeNs)} (within ${phys.durationLabel} tick) · Click canvas to re-fire`
      : `TIMING VIOLATION: Needs ${formatDurationNs(phys.requiredTimeNs)}, exceeds ${phys.durationLabel} clock tick!`;
    ctx.fillText(msg, W / 2, statusY, W - padX * 2 - 16);
    ctx.textBaseline = 'alphabetic';
  }

  function renderWire() {
    const phys = computeSignalPhysics(wireState);
    drawWireFrame();

    if (wireTimeOut) wireTimeOut.textContent = `${phys.durationLabel} (${phys.frequencyLabel})`;
    if (wireLenOut) wireLenOut.textContent = formatDistance(phys.wireLengthCm / 100);
    if (wireAnalogyEl) {
      wireAnalogyEl.innerHTML =
        `<strong>${phys.medium.label}:</strong> Signal covers <strong>${formatDistance(phys.mediumMeters)}</strong> in ${phys.durationLabel}. ${phys.analogy}`;
    }

    if (wireHudLeft) wireHudLeft.textContent = `${phys.medium.shortLabel} · ${phys.frequencyLabel}`;
    if (wireHudRight) {
      wireHudRight.textContent = phys.arrivesInTick ? 'SYNC OK' : 'TIMING VIOLATION';
      wireHudRight.classList.toggle('is-bug', !phys.arrivesInTick);
      wireHudRight.classList.toggle('is-ok', phys.arrivesInTick);
    }

    if (wireStatDist) wireStatDist.textContent = formatDistance(phys.mediumMeters);
    if (wireStatVac) wireStatVac.textContent = formatDistance(phys.vacuumMeters);
    if (wireStatFreq) wireStatFreq.textContent = phys.frequencyLabel;
    if (wireStatTime) wireStatTime.textContent = `${formatDurationNs(phys.requiredTimeNs)} / ${phys.durationLabel}`;
    if (wireStatStatus) {
      wireStatStatus.textContent = phys.arrivesInTick ? 'Arrives OK' : 'Too Slow!';
      wireStatStatus.classList.toggle('is-warn', !phys.arrivesInTick);
    }

    if (!phys.arrivesInTick && activeTab === 'wire') {
      markChallenge('break-light-barrier');
    }
  }

  wireMediumSel?.addEventListener('change', (e) => {
    wireState.mediumId = e.target.value;
    wireState.presetId = '';
    syncWireSlidersFromState();
    triggerWirePulse();
  });

  wireTimeSlider?.addEventListener('input', (e) => {
    wireState.timeNs = sliderToNs(e.target.value);
    wireState.presetId = '';
    wirePresetWrap?.querySelectorAll('[data-wire-preset]').forEach((b) => b.classList.remove('is-active'));
    renderWire();
  });

  wireLenSlider?.addEventListener('input', (e) => {
    wireState.wireLengthCm = sliderToCm(e.target.value);
    wireState.presetId = '';
    wirePresetWrap?.querySelectorAll('[data-wire-preset]').forEach((b) => b.classList.remove('is-active'));
    renderWire();
  });

  wirePulseBtn?.addEventListener('click', () => {
    playTone(540, 0.08, 'sine', 0.03);
    triggerWirePulse();
  });

  wireCanvas?.addEventListener('click', () => {
    playTone(540, 0.08, 'sine', 0.03);
    triggerWirePulse();
  });

  if (wireCanvas && window.SimKit?.canvas2d) {
    wireSim2d = window.SimKit.canvas2d(wireCanvas, {
      dpr: 2,
      onResize: () => drawWireFrame(),
    });
    window.SimKit.loop(
      (dt) => {
        if (activeTab !== 'wire' || !wirePulseAnimating || prefersReducedMotion()) return;
        wirePulseT = Math.min(1, wirePulseT + dt * 1.35);
        drawWireFrame();
        if (wirePulseT >= 1) wirePulseAnimating = false;
      },
      { el: window.SimKit.stage(wireCanvas), maxDt: 0.05 },
    );
  }

  /* ============================================================================
     TAB 3: 1947 HARVARD MARK II RELAY PANEL F DEBUGGER
     ============================================================================ */
  const bugCanvas = document.getElementById('gh-bug-canvas');
  const bugCaseSel = document.getElementById('gh-bug-case');
  const bugBitBtns = [...document.querySelectorAll('[data-gh-bit]')];
  const bugRunBtn = document.getElementById('gh-bug-run-btn');
  const bugInspectBtn = document.getElementById('gh-bug-inspect-btn');
  const bugRepairBtn = document.getElementById('gh-bug-repair-btn');
  const bugResetBtn = document.getElementById('gh-bug-reset-btn');
  const relayPillsWrap = document.getElementById('gh-relay-pills');

  const bugHudLeft = document.getElementById('gh-bug-hud-left');
  const bugHudRight = document.getElementById('gh-bug-hud-right');
  const bugExpectedEl = document.getElementById('gh-bug-expected');
  const bugActualEl = document.getElementById('gh-bug-actual');
  const bugInspectText = document.getElementById('gh-bug-inspect-text');
  const bugLogbookEl = document.getElementById('gh-bug-logbook');

  let bugCaseId = 'relay-70-moth';
  let bugInputVal = MARK_II_CASES['relay-70-moth'].defaultInput;
  let bugSelectedRelay = 'R70';
  let bugInspected = false;
  let bugRepaired = false;
  let relayHitboxes = [];

  if (bugCaseSel) {
    MARK_II_CASE_ORDER.forEach((id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = MARK_II_CASES[id].shortTitle;
      bugCaseSel.appendChild(opt);
    });
    bugCaseSel.value = bugCaseId;
  }

  function syncBitButtons() {
    bugBitBtns.forEach((btn) => {
      const bitIdx = Number(btn.dataset.ghBit);
      const isOn = Boolean((bugInputVal >> bitIdx) & 1);
      btn.classList.toggle('is-on', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
    });
  }

  function drawBugFrame() {
    if (!bugCanvas) return;
    const ctx = bugCanvas.getContext('2d');
    const W = bugSim2d ? bugSim2d.width : bugCanvas.clientWidth || 620;
    const H = bugSim2d ? bugSim2d.height : bugCanvas.clientHeight || 310;
    if (W < 40 || H < 40) return;
    if (!bugSim2d) {
      bugCanvas.width = W;
      bugCanvas.height = H;
    }

    const sim = simulateMarkIIRelays(bugCaseId, bugInputVal, bugRepaired);
    ctx.fillStyle = '#070d18';
    ctx.fillRect(0, 0, W, H);

    const padX = 12;
    const headerY = 8;
    const headerH = 22;

    // Top Panel F Header Bar
    ctx.fillStyle = '#0e1729';
    ctx.beginPath();
    ctx.roundRect(padX, headerY, W - padX * 2, headerH, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PANEL F · ${sim.caseInfo.shortTitle}`, padX + 10, headerY + headerH / 2);

    ctx.fillStyle = sim.allMatch ? '#86efac' : '#fda4af';
    ctx.textAlign = 'right';
    ctx.fillText(sim.allMatch ? 'OUTPUT VERIFIED' : 'FAULT DETECTED', W - padX - 10, headerY + headerH / 2);

    const topY = headerY + headerH + 8;
    const bankH = Math.round((H - topY - 12) * 0.54);
    const gap = 6;
    const cardW = (W - padX * 2 - gap * 5) / 6;

    relayHitboxes = [];

    // Draw 6 Mark II Relays R67..R72
    sim.relays.forEach((relay, idx) => {
      const rx = padX + idx * (cardW + gap);
      const ry = topY;
      relayHitboxes.push({ id: relay.id, x: rx, y: ry, w: cardW, h: bankH });

      const selected = relay.id === bugSelectedRelay;
      ctx.fillStyle = selected ? '#18263f' : '#0f182a';
      ctx.beginPath();
      ctx.roundRect(rx, ry, cardW, bankH, 8);
      ctx.fill();
      ctx.strokeStyle = relay.isFaulty
        ? '#fda4af'
        : selected
          ? '#fbbf24'
          : 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = selected || relay.isFaulty ? 2 : 1;
      ctx.stroke();

      // Corner rack screws
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(rx + 6, ry + 6, 1.5, 0, Math.PI * 2);
      ctx.arc(rx + cardW - 6, ry + 6, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Relay Header
      ctx.fillStyle = selected ? '#fde68a' : '#e2e8f0';
      ctx.font = `800 ${cardW < 70 ? 10 : 11}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(relay.id, rx + cardW / 2, ry + 13);

      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 ${cardW < 70 ? 8 : 9}px sans-serif`;
      ctx.fillText(relay.label, rx + cardW / 2, ry + 26, cardW - 6);

      // Wire-wound copper electromagnet coil
      const cx = rx + cardW / 2;
      const cy = ry + bankH * 0.52;
      const coilW = Math.min(30, cardW * 0.44);
      const coilH = 22;

      if (relay.coilEnergized) {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, coilW * 0.72, -0.5, 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, coilW * 0.72, Math.PI - 0.5, Math.PI + 0.5);
        ctx.stroke();
      }

      const cuGrad = ctx.createLinearGradient(cx - coilW / 2, 0, cx + coilW / 2, 0);
      cuGrad.addColorStop(0, relay.coilEnergized ? '#9a3412' : '#334155');
      cuGrad.addColorStop(0.5, relay.coilEnergized ? '#fb923c' : '#475569');
      cuGrad.addColorStop(1, relay.coilEnergized ? '#9a3412' : '#334155');
      ctx.fillStyle = cuGrad;
      ctx.beginPath();
      ctx.roundRect(cx - coilW / 2, cy - coilH / 2, coilW, coilH, 3);
      ctx.fill();
      ctx.strokeStyle = relay.coilEnergized ? '#fdba74' : '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Coil copper winding lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      for (let wy = cy - coilH / 2 + 4; wy < cy + coilH / 2 - 2; wy += 4) {
        ctx.beginPath();
        ctx.moveTo(cx - coilW / 2 + 2, wy);
        ctx.lineTo(cx + coilW / 2 - 2, wy);
        ctx.stroke();
      }

      // Mechanical contact terminals & pivoting brass armature
      const contY = cy + 20;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 14, contY - 1, 5, 3);
      ctx.fillRect(cx + 9, contY - 1, 5, 3);

      ctx.strokeStyle = relay.isFaulty ? '#fb7185' : relay.contactClosed ? '#86efac' : '#94a3b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 12, contY);
      ctx.lineTo(cx + 12, relay.contactClosed ? contY : contY - 8);
      ctx.stroke();

      // Output Jeweled Pilot Lamp
      const lampY = ry + bankH - 13;
      ctx.fillStyle = relay.actualOut ? '#22c55e' : '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, lampY, 6, 0, Math.PI * 2);
      ctx.fill();
      if (relay.actualOut) {
        ctx.fillStyle = 'rgba(220, 252, 231, 0.7)';
        ctx.beginPath();
        ctx.arc(cx - 1.5, lampY - 1.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (relay.isFaulty) {
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, lampY, 7.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // Visual jumper / timing coil overlays on Rack for Case 3 & Case 4
    if (!bugRepaired && bugCaseId === 'swapped-wire' && relayHitboxes[1] && relayHitboxes[2]) {
      const r68 = relayHitboxes[1];
      const r69 = relayHitboxes[2];
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r68.x + r68.w / 2, r68.y + 32);
      ctx.quadraticCurveTo((r68.x + r69.x + r69.w) / 2, r68.y + 18, r69.x + r69.w / 2, r69.y + 32);
      ctx.stroke();
    } else if (!bugRepaired && bugCaseId === 'clock-skew' && relayHitboxes[5]) {
      const r72 = relayHitboxes[5];
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r72.x + r72.w / 2 + 12, r72.y + 36, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bottom Illuminated Brass Inspection Loupe
    const magY = topY + bankH + 10;
    const magH = H - magY - 8;
    const selRelay = sim.relays.find((r) => r.id === bugSelectedRelay) || sim.relays[3];
    const selBox = relayHitboxes.find((b) => b.id === bugSelectedRelay);

    if (selBox) {
      ctx.strokeStyle = selRelay.isFaulty ? 'rgba(253, 164, 175, 0.55)' : 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(selBox.x + selBox.w / 2, selBox.y + selBox.h);
      ctx.lineTo(selBox.x + selBox.w / 2, magY);
      ctx.stroke();
    }

    ctx.fillStyle = '#0e1729';
    ctx.beginPath();
    ctx.roundRect(padX, magY, W - padX * 2, magH, 9);
    ctx.fill();
    ctx.strokeStyle = selRelay.isFaulty ? '#fda4af' : '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const textMaxW = Math.max(180, W - padX * 2 - 190);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 11px ui-monospace, monospace';
    ctx.fillText(`BRASS LOUPE · ${selRelay.id} (${selRelay.role})`, padX + 12, magY + 18, textMaxW);

    ctx.fillStyle = selRelay.isFaulty ? '#ffe4e6' : bugRepaired ? '#bbf7d0' : '#cbd5e1';
    ctx.font = '600 10.5px sans-serif';
    const statusLine = bugRepaired
      ? `REPAIRED & LOGGED ✓ — ${selRelay.faultSummary}`
      : bugInspected
        ? selRelay.faultSummary
        : 'Click "Inspect Selected" or tap a relay above to inspect its contacts.';
    ctx.fillText(statusLine, padX + 12, magY + 38, textMaxW);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText(
      `Coil: ${selRelay.coilEnergized ? 'ENERGIZED' : 'IDLE'}  ·  Armature: ${selRelay.contactClosed ? 'CLOSED' : 'OPEN'}  ·  Out: ${selRelay.actualOut}`,
      padX + 12,
      magY + Math.min(magH - 14, 58),
      textMaxW,
    );

    // Illuminated Circular Loupe Chamber on Right
    const loupeR = Math.min(42, Math.max(26, magH * 0.42));
    const iconCx = W - padX - loupeR - 22;
    const iconCy = magY + magH / 2;

    ctx.fillStyle = '#070d18';
    ctx.beginPath();
    ctx.arc(iconCx, iconCy, loupeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = selRelay.isFaulty ? '#fda4af' : '#d97706';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Stationary silver contact posts inside loupe
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(iconCx - loupeR + 10, iconCy + 8);
    ctx.lineTo(iconCx - 9, iconCy + 8);
    ctx.moveTo(iconCx + 9, iconCy + 8);
    ctx.lineTo(iconCx + loupeR - 10, iconCy + 8);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(iconCx - 9, iconCy + 8, 3.2, 0, Math.PI * 2);
    ctx.arc(iconCx + 9, iconCy + 8, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Moving brass armature bar
    ctx.strokeStyle = selRelay.isFaulty ? '#fb7185' : '#5eead4';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(iconCx - 16, selRelay.contactClosed ? iconCy + 6 : iconCy - 7);
    ctx.lineTo(iconCx + 16, selRelay.contactClosed ? iconCy + 6 : iconCy - 10);
    ctx.stroke();

    // Detailed fault visuals when inspected
    if (bugInspected && selRelay.isFaulty) {
      if (sim.caseInfo.faultType === 'moth') {
        // Sepia moth wedged between contacts
        ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.beginPath();
        ctx.ellipse(iconCx - 7, iconCy - 1, 9, 5, -0.42, 0, Math.PI * 2);
        ctx.ellipse(iconCx + 7, iconCy - 1, 9, 5, 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(iconCx, iconCy, 2.6, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Antennae
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(iconCx - 1, iconCy - 6);
        ctx.lineTo(iconCx - 5, iconCy - 12);
        ctx.moveTo(iconCx + 1, iconCy - 6);
        ctx.lineTo(iconCx + 5, iconCy - 12);
        ctx.stroke();
      } else if (sim.caseInfo.faultType === 'stuck-closed') {
        // Welded arc glow
        ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
        ctx.beginPath();
        ctx.arc(iconCx, iconCy + 6, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(iconCx, iconCy + 6, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (sim.caseInfo.faultType === 'swapped-wire') {
        // Crossed copper jumper loop
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(iconCx - 16, iconCy - 12);
        ctx.bezierCurveTo(iconCx - 4, iconCy - 24, iconCx + 10, iconCy - 4, iconCx + 16, iconCy + 6);
        ctx.stroke();
      } else if (sim.caseInfo.faultType === 'timing-skew') {
        // Delayed strobe waveform
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(iconCx - 20, iconCy - 8);
        ctx.lineTo(iconCx - 8, iconCy - 8);
        ctx.lineTo(iconCx - 8, iconCy - 18);
        ctx.lineTo(iconCx + 4, iconCy - 18);
        ctx.stroke();
        ctx.strokeStyle = '#fb7185';
        ctx.beginPath();
        ctx.moveTo(iconCx + 2, iconCy - 2);
        ctx.lineTo(iconCx + 14, iconCy - 2);
        ctx.lineTo(iconCx + 14, iconCy - 12);
        ctx.lineTo(iconCx + 22, iconCy - 12);
        ctx.stroke();
      }
    }

    ctx.textBaseline = 'alphabetic';
  }

  function renderBugLab() {
    syncBitButtons();
    const sim = simulateMarkIIRelays(bugCaseId, bugInputVal, bugRepaired);
    drawBugFrame();

    if (bugHudLeft) bugHudLeft.textContent = sim.caseInfo.shortTitle;
    if (bugHudRight) {
      bugHudRight.textContent = sim.allMatch ? 'OUTPUT VERIFIED' : 'FAULT DETECTED';
      bugHudRight.classList.toggle('is-bug', !sim.allMatch);
      bugHudRight.classList.toggle('is-ok', sim.allMatch);
    }

    if (bugExpectedEl) {
      bugExpectedEl.textContent = `${sim.expectedValue} (${sim.expectedBinary})`;
    }
    if (bugActualEl) {
      bugActualEl.textContent = `${sim.actualValue} (${sim.actualBinary})`;
      bugActualEl.classList.toggle('is-mismatch', !sim.allMatch);
    }

    if (relayPillsWrap) {
      relayPillsWrap.innerHTML = '';
      sim.relays.forEach((relay) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `gh-relay-pill${relay.id === bugSelectedRelay ? ' is-selected' : ''}${relay.isFaulty ? ' is-fault' : ''}`;
        btn.textContent = relay.id;
        btn.setAttribute('aria-pressed', String(relay.id === bugSelectedRelay));
        btn.addEventListener('click', () => {
          bugSelectedRelay = relay.id;
          bugInspected = true;
          renderBugLab();
        });
        relayPillsWrap.appendChild(btn);
      });
    }

    const selRelay = sim.relays.find((r) => r.id === bugSelectedRelay) || sim.relays[3];
    if (bugInspectText) {
      if (!bugInspected) {
        bugInspectText.innerHTML =
          `<strong>Symptom:</strong> ${escapeHtml(sim.caseInfo.symptom)} Toggle input switches or click <strong>Inspect Selected</strong> to examine ${escapeHtml(bugSelectedRelay)}.`;
      } else if (selRelay.isFaulty) {
        bugInspectText.innerHTML =
          `<strong>Fault Found on ${escapeHtml(selRelay.id)}:</strong> ${escapeHtml(sim.caseInfo.inspectionNote)} Click <strong>Repair &amp; Log</strong> to fix it.`;
      } else if (bugRepaired) {
        bugInspectText.innerHTML =
          `<strong>${escapeHtml(selRelay.id)} Nominal:</strong> Repair verified — Panel F matches expected output across every input bit.`;
      } else {
        bugInspectText.innerHTML =
          `<strong>${escapeHtml(selRelay.id)} Healthy:</strong> ${escapeHtml(selRelay.faultSummary)}. Try inspecting another relay on Panel F!`;
      }
    }

    if (bugLogbookEl) {
      bugLogbookEl.innerHTML = bugRepaired
        ? `<strong>1947 Harvard Mark II Logbook · Entry Logged</strong>${escapeHtml(sim.caseInfo.logbookEntry)}`
        : `<strong>1947 Harvard Mark II Logbook · Pending Repair</strong>Suspected fault in Panel F (${escapeHtml(sim.caseInfo.symptom)}). Isolate faulty relay and log repair.`;
    }

    if (bugRepairBtn) {
      const canRepair = !bugRepaired && bugInspected && bugSelectedRelay === sim.caseInfo.faultRelay;
      bugRepairBtn.disabled = !canRepair;
    }

    if (bugCaseId === 'relay-70-moth' && bugRepaired) {
      markChallenge('debug-relay-70');
    }
  }

  bugCaseSel?.addEventListener('change', (e) => {
    bugCaseId = e.target.value;
    bugInputVal = MARK_II_CASES[bugCaseId].defaultInput;
    bugSelectedRelay = 'R70';
    bugInspected = false;
    bugRepaired = false;
    renderBugLab();
  });

  bugBitBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const bit = Number(btn.dataset.ghBit);
      bugInputVal ^= 1 << bit;
      playTone(330 + bit * 55, 0.06, 'triangle', 0.03);
      renderBugLab();
    });
  });

  bugRunBtn?.addEventListener('click', () => {
    playTone(440, 0.08, 'triangle', 0.03);
    renderBugLab();
  });

  bugInspectBtn?.addEventListener('click', () => {
    bugInspected = true;
    playTone(580, 0.09, 'sine', 0.035);
    renderBugLab();
  });

  bugRepairBtn?.addEventListener('click', () => {
    bugRepaired = true;
    playTone(740, 0.14, 'sine', 0.045);
    renderBugLab();
  });

  bugResetBtn?.addEventListener('click', () => {
    bugInputVal = MARK_II_CASES[bugCaseId].defaultInput;
    bugInspected = false;
    bugRepaired = false;
    renderBugLab();
  });

  bugCanvas?.addEventListener('click', (e) => {
    const rect = bugCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = relayHitboxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (hit) {
      bugSelectedRelay = hit.id;
      bugInspected = true;
      playTone(500, 0.07, 'sine', 0.03);
      renderBugLab();
    }
  });

  if (bugCanvas && window.SimKit?.canvas2d) {
    bugSim2d = window.SimKit.canvas2d(bugCanvas, {
      dpr: 2,
      onResize: () => drawBugFrame(),
    });
  }

  /* ============================================================================
     UNSPOILED HAND-TRACE EXERCISE
     ============================================================================ */
  const traceTabs = [...document.querySelectorAll('[data-trace-mode]')];
  const traceGiven = document.getElementById('gh-trace-given');
  const traceBody = document.getElementById('gh-trace-tbody');
  const traceFeedback = document.getElementById('gh-trace-feedback');
  const traceBreakdown = document.getElementById('gh-trace-breakdown');
  const traceCheckBtn = document.getElementById('gh-trace-check');
  const traceRevealBtn = document.getElementById('gh-trace-reveal');
  const traceResetBtn = document.getElementById('gh-trace-reset');

  let activeTraceMode = 'cobol-trace';

  function renderTraceTable() {
    const ex = TRACE_EXERCISES[activeTraceMode];
    if (!ex || !traceBody) return;

    if (traceGiven) {
      traceGiven.innerHTML = ex.given.map((g) => `<span>${escapeHtml(g)}</span>`).join('');
    }

    traceBody.innerHTML = ex.rows
      .map(
        (row, idx) => `<tr>
          <td><strong>${escapeHtml(row.step)}</strong></td>
          <td><code>${escapeHtml(row.op)}</code></td>
          <td><code>${escapeHtml(row.dest)}</code></td>
          <td>
            <input
              type="text"
              inputmode="decimal"
              class="gh-trace-input"
              data-trace-idx="${idx}"
              placeholder="?"
              aria-label="${escapeHtml(row.step)} answer for ${escapeHtml(row.dest)}"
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
    const inputs = [...document.querySelectorAll('.gh-trace-input')];
    const submitted = inputs.map((el) => el.value);
    const report = checkTraceSubmission(activeTraceMode, submitted);

    inputs.forEach((el, idx) => {
      const ok = report.results[idx].ok;
      el.classList.toggle('is-ok', ok);
      el.classList.toggle('is-bad', !ok);
    });

    if (traceFeedback) {
      traceFeedback.className = `gh-feedback ${report.allCorrect ? 'ok' : 'err'}`;
      traceFeedback.textContent = report.allCorrect
        ? `✓ All ${report.total} correct!`
        : `${report.correctCount} / ${report.total} correct — check highlighted rows.`;
    }
    if (traceBreakdown) {
      const wrong = report.results.filter((r) => !r.ok);
      traceBreakdown.innerHTML = wrong.length
        ? wrong.map((w) => `<p>${escapeHtml(w.step)}: ${escapeHtml(w.hint)}</p>`).join('')
        : '<p>Every traced value matches exact execution!</p>';
    }
  });

  traceRevealBtn?.addEventListener('click', () => {
    const ex = TRACE_EXERCISES[activeTraceMode];
    const inputs = [...document.querySelectorAll('.gh-trace-input')];
    inputs.forEach((el, idx) => {
      el.value = String(ex.rows[idx].answer);
      el.classList.remove('is-bad');
      el.classList.add('is-ok');
    });
    if (traceFeedback) {
      traceFeedback.className = 'gh-feedback';
      traceFeedback.textContent = 'Answers shown.';
    }
    if (traceBreakdown) {
      traceBreakdown.innerHTML = ex.rows.map((r) => `<p>${escapeHtml(r.step)}: ${escapeHtml(r.hint)}</p>`).join('');
    }
  });

  traceResetBtn?.addEventListener('click', () => renderTraceTable());

  /* ============================================================================
     PRACTICE & DEBUGGING PROBLEMS CHECKER
     ============================================================================ */
  const hintsToggle = document.getElementById('gh-hints-toggle');
  const scoreBadge = document.getElementById('gh-practice-score');
  const solvedQuestions = new Set();

  hintsToggle?.addEventListener('change', (e) => {
    document.body.classList.toggle('gh-show-hints', e.target.checked);
  });

  document.querySelectorAll('.gh-practice button[data-check]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q;
      const type = btn.dataset.check;
      const ans = btn.dataset.ans;
      const input = document.getElementById(`ghans-${q}`);
      const fb = document.getElementById(`ghfb-${q}`);
      const hint = document.getElementById(`ghhint-${q}`);
      if (!input || !fb) return;

      let ok = false;
      if (type === 'num') {
        const val = parseFloat(input.value);
        const tol = parseFloat(btn.dataset.tol || '0');
        if (Number.isNaN(val)) {
          fb.textContent = 'Enter a number.';
          fb.className = 'gh-feedback err';
          return;
        }
        ok = Math.abs(val - parseFloat(ans)) <= tol;
      } else {
        ok = input.value.trim().toLowerCase() === ans.toLowerCase();
      }

      if (ok) {
        fb.textContent = '✓ Correct!';
        fb.className = 'gh-feedback ok';
        solvedQuestions.add(q);
      } else {
        fb.textContent = '✗ Try again.';
        fb.className = 'gh-feedback err';
        if (hint) hint.style.display = 'block';
      }

      if (scoreBadge) {
        scoreBadge.textContent = `Completed: ${solvedQuestions.size} / 9`;
      }
    });
  });

  /* ── Initial Render ──────────────────────────────────────────────────────── */
  renderChallenges();
  syncWireSlidersFromState();
  runCompile(false, false);
  renderWire();
  renderBugLab();
  renderTraceTable();
})();
