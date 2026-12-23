import {
  MISSION_PHASES,
  TLI_PRESETS,
  TERRAIN_WIDTH,
  LANDING_PAD,
  BOULDER_ZONE,
  terrainHeight,
  simulateTranslunarShot,
  createDescentState,
  stepDescent,
  getAgcSchedulerState,
  computeSaturnVComparison,
  decodeCoreRopeBits
} from './apollo-moon-landing-model.mjs';

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Deterministic starfield for the space canvas
const STARS = Array.from({ length: 85 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 1.618) * 28461.1234;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: i % 7 === 0 ? 1.5 : 0.9,
    alpha: 0.35 + (i % 5) * 0.13
  };
});

function initLesson() {
  const lab = document.getElementById('apollo-lab');
  const canvas = document.getElementById('ap-lab-canvas');
  if (!lab || !canvas || !window.SimKit) return;

  const simCanvas = window.SimKit.canvas2d(canvas, {
    box: canvas.parentElement,
    maxPixels: 1920 * 1080
  });

  // ── Shared Lab State ──
  const state = {
    activeTab: 'replay', // 'replay' | 'tli' | 'descent'
    // Tab 1: Replay
    phaseIdx: 0,
    replayPlaying: false,
    replayTimer: 0,
    phaseAnim: 0,
    // Tab 2: TLI Lead Shot
    leadAngleDeg: TLI_PRESETS.apollo.leadAngleDeg,
    speedFactor: TLI_PRESETS.apollo.speedFactor,
    tliResult: simulateTranslunarShot(TLI_PRESETS.apollo),
    tliPlayProgress: 1,
    tliAnimating: false,
    // Tab 3: Descent + DSKY
    descent: createDescentState({ autopilot: false, radarSlew: false }),
    radarSlew: false,
    alarmCleared: false,
    keys: { up: false, down: false, left: false, right: false }
  };

  // ── DOM References ──
  const tabButtons = Array.from(lab.querySelectorAll('[data-lab-tab]'));
  const sidePanels = Array.from(lab.querySelectorAll('[data-lab-panel]'));

  // Telemetry strip
  const telemLabelEls = [1, 2, 3, 4].map((n) => document.getElementById(`ap-t${n}-label`));
  const telemValEls = [1, 2, 3, 4].map((n) => document.getElementById(`ap-t${n}-val`));

  // Tab 1 controls
  const phasePillsWrap = document.getElementById('ap-phase-pills');
  const replayTitleEl = document.getElementById('ap-replay-title');
  const replaySummaryEl = document.getElementById('ap-replay-summary');
  const replayPrevBtn = document.getElementById('ap-replay-prev');
  const replayPlayBtn = document.getElementById('ap-replay-play');
  const replayNextBtn = document.getElementById('ap-replay-next');

  // Tab 2 controls
  const leadSlider = document.getElementById('ap-lead-slider');
  const leadValEl = document.getElementById('ap-lead-val');
  const speedSlider = document.getElementById('ap-speed-slider');
  const speedValEl = document.getElementById('ap-speed-val');
  const tliFireBtn = document.getElementById('ap-tli-fire');
  const tliVerdictEl = document.getElementById('ap-tli-verdict');
  const tliPresetBtns = Array.from(lab.querySelectorAll('[data-tli-preset]'));

  // Tab 3 controls
  const dskyProgLamp = document.getElementById('ap-lamp-prog');
  const dskyCompLamp = document.getElementById('ap-lamp-comp');
  const dskyProgEl = document.getElementById('ap-dsky-prog');
  const dskyVerbEl = document.getElementById('ap-dsky-verb');
  const dskyNounEl = document.getElementById('ap-dsky-noun');
  const dskyR1El = document.getElementById('ap-dsky-r1');
  const dskyR2El = document.getElementById('ap-dsky-r2');
  const dskyR3El = document.getElementById('ap-dsky-r3');
  const dskyProBtn = document.getElementById('ap-dsky-pro');
  const descentRadarBtn = document.getElementById('ap-descent-radar');
  const descentAutoBtn = document.getElementById('ap-descent-auto');
  const descentResetBtn = document.getElementById('ap-descent-reset');
  const descentStatusEl = document.getElementById('ap-descent-status');

  // ── Tab Switching ──
  function setActiveTab(tabId) {
    state.activeTab = tabId;
    tabButtons.forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.labTab === tabId ? 'true' : 'false');
    });
    sidePanels.forEach((panel) => {
      panel.hidden = panel.dataset.labPanel !== tabId;
    });
    updateTelemetryStrip();
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.labTab));
  });

  document.querySelectorAll('[data-open-lab-tab]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetTab = link.getAttribute('data-open-lab-tab');
      if (targetTab) setActiveTab(targetTab);
    });
  });

  function setTelemetry(items) {
    items.forEach(([label, val], idx) => {
      if (telemLabelEls[idx]) telemLabelEls[idx].textContent = label;
      if (telemValEls[idx]) telemValEls[idx].textContent = val;
    });
  }

  function updateTelemetryStrip() {
    if (state.activeTab === 'replay') {
      const p = MISSION_PHASES[state.phaseIdx];
      setTelemetry([
        ['Mission Elapsed Time', p.met],
        ['Peak Velocity', p.speedMph ? `${p.speedMph.toLocaleString()} mph` : 'On Lunar Surface'],
        ['Distance / Altitude', p.distanceLabel],
        ['Key Physics / Stack', `${p.stageStack.join(' · ')}`]
      ]);
    } else if (state.activeTab === 'tli') {
      const r = state.tliResult;
      const pct = Math.round(state.speedFactor * 100);
      setTelemetry([
        ['Lead Angle Aimed', `${state.leadAngleDeg}° ahead`],
        ['TLI Burn Power', `${pct}% nominal`],
        ['Closest Moon Approach', `${r.minDistMiles.toLocaleString()} mi`],
        ['Transit Time', `${r.flightHours} hours`]
      ]);
    } else {
      const d = state.descent;
      const alt = Math.max(0, d.y - terrainHeight(d.x));
      setTelemetry([
        ['Radar Altitude', `${alt.toFixed(1)} m`],
        ['Vertical Speed', `${d.vy.toFixed(1)} m/s`],
        ['Horizontal Speed', `${d.vx.toFixed(1)} m/s`],
        ['Fuel Remaining', `${d.fuelSec.toFixed(1)} s`]
      ]);
    }
  }

  // ── Tab 1: Mission Replay Setup ──
  function renderReplayControls() {
    const p = MISSION_PHASES[state.phaseIdx];
    if (replayTitleEl) replayTitleEl.textContent = p.title;
    if (replaySummaryEl) replaySummaryEl.textContent = `${p.summary} (${p.lawLabel})`;
    if (phasePillsWrap) {
      phasePillsWrap.querySelectorAll('.ap-pill-btn').forEach((btn, idx) => {
        btn.setAttribute('aria-pressed', idx === state.phaseIdx ? 'true' : 'false');
      });
    }
    if (replayPlayBtn) {
      replayPlayBtn.textContent = state.replayPlaying ? 'Pause' : 'Play Mission';
      replayPlayBtn.setAttribute('aria-pressed', state.replayPlaying ? 'true' : 'false');
    }
    if (state.activeTab === 'replay') updateTelemetryStrip();
  }

  if (phasePillsWrap) {
    phasePillsWrap.innerHTML = '';
    MISSION_PHASES.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ap-pill-btn';
      btn.textContent = p.shortTitle;
      btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
      btn.addEventListener('click', () => {
        state.phaseIdx = idx;
        state.replayTimer = 0;
        renderReplayControls();
      });
      phasePillsWrap.appendChild(btn);
    });
  }

  if (replayPrevBtn) {
    replayPrevBtn.addEventListener('click', () => {
      state.phaseIdx = (state.phaseIdx - 1 + MISSION_PHASES.length) % MISSION_PHASES.length;
      state.replayTimer = 0;
      renderReplayControls();
    });
  }
  if (replayNextBtn) {
    replayNextBtn.addEventListener('click', () => {
      state.phaseIdx = (state.phaseIdx + 1) % MISSION_PHASES.length;
      state.replayTimer = 0;
      renderReplayControls();
    });
  }
  if (replayPlayBtn) {
    replayPlayBtn.addEventListener('click', () => {
      state.replayPlaying = !state.replayPlaying;
      renderReplayControls();
    });
  }
  renderReplayControls();

  // ── Tab 2: Translunar Lead Shot Setup ──
  function runTliSimulation(animate) {
    state.tliResult = simulateTranslunarShot({
      leadAngleDeg: state.leadAngleDeg,
      speedFactor: state.speedFactor
    });
    if (animate && !prefersReducedMotion) {
      state.tliPlayProgress = 0.02;
      state.tliAnimating = true;
    } else {
      state.tliPlayProgress = 1;
      state.tliAnimating = false;
    }
    if (leadValEl) leadValEl.textContent = `${state.leadAngleDeg}°`;
    if (speedValEl) speedValEl.textContent = `${Math.round(state.speedFactor * 100)}%`;

    if (tliVerdictEl) {
      const r = state.tliResult;
      tliVerdictEl.textContent = r.summary;
      tliVerdictEl.classList.remove('is-good', 'is-warn');
      if (r.outcome === 'capture') tliVerdictEl.classList.add('is-good');
      else tliVerdictEl.classList.add('is-warn');
    }
    tliPresetBtns.forEach((btn) => {
      const preset = TLI_PRESETS[btn.dataset.tliPreset];
      const active =
        preset &&
        preset.leadAngleDeg === state.leadAngleDeg &&
        Math.abs(preset.speedFactor - state.speedFactor) < 0.005;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (state.activeTab === 'tli') updateTelemetryStrip();
  }

  if (leadSlider) {
    leadSlider.addEventListener('input', () => {
      state.leadAngleDeg = Number(leadSlider.value);
      runTliSimulation(false);
    });
  }
  if (speedSlider) {
    speedSlider.addEventListener('input', () => {
      state.speedFactor = Number(speedSlider.value) / 100;
      runTliSimulation(false);
    });
  }
  if (tliFireBtn) {
    tliFireBtn.addEventListener('click', () => {
      runTliSimulation(true);
    });
  }
  tliPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = TLI_PRESETS[btn.dataset.tliPreset];
      if (!preset) return;
      state.leadAngleDeg = preset.leadAngleDeg;
      state.speedFactor = preset.speedFactor;
      if (leadSlider) leadSlider.value = String(preset.leadAngleDeg);
      if (speedSlider) speedSlider.value = String(Math.round(preset.speedFactor * 100));
      runTliSimulation(true);
    });
  });
  runTliSimulation(false);

  // ── Tab 3: Descent + DSKY + Scheduler Sync ──
  const schedulerBody = document.getElementById('ap-scheduler-body');
  const schedulerLoadText = document.getElementById('ap-scheduler-load');
  const schedulerSwitchBtn = document.getElementById('ap-scheduler-slew');

  function syncSchedulerAndDsky() {
    const sched = getAgcSchedulerState(state.radarSlew, state.alarmCleared);
    if (descentRadarBtn) {
      descentRadarBtn.setAttribute('aria-pressed', state.radarSlew ? 'true' : 'false');
      descentRadarBtn.textContent = state.radarSlew ? 'Radar: SLEW (1202 ON)' : 'Radar: OFF';
      descentRadarBtn.classList.toggle('ap-btn-danger', state.radarSlew);
    }
    if (schedulerSwitchBtn) {
      schedulerSwitchBtn.setAttribute('aria-pressed', state.radarSlew ? 'true' : 'false');
      schedulerSwitchBtn.textContent = state.radarSlew
        ? 'Rendezvous Radar: SLEW (1202 Active)'
        : 'Rendezvous Radar: OFF (Normal)';
    }
    if (schedulerLoadText) {
      schedulerLoadText.textContent = state.radarSlew
        ? `CPU Demand: ${sched.totalDemandPct}% → OVERLOAD! Executive sheds low-priority tasks (${sched.activeCpuPct}% essential load kept).`
        : `CPU Demand: ${sched.totalDemandPct}% — Nominal margin available.`;
    }
    if (schedulerBody) {
      schedulerBody.innerHTML = sched.jobs
        .map(
          (job) => `
          <tr>
            <td><strong>${job.name}</strong></td>
            <td>${job.priority}</td>
            <td>${job.cpuPct}%</td>
            <td><span class="ap-chip-badge ${job.status === 'SHED' ? 'is-shed' : 'is-kept'}">${job.status}</span></td>
          </tr>`
        )
        .join('');
    }

    const d = state.descent;
    const alt = Math.max(0, d.y - terrainHeight(d.x));
    const show1202 = Boolean(d.alarmCode) || (state.radarSlew && !state.alarmCleared);
    if (dskyProgLamp) dskyProgLamp.classList.toggle('is-lit-amber', show1202);
    if (dskyCompLamp) {
      const blink = Math.floor(performance.now() / 320) % 2 === 0;
      dskyCompLamp.classList.toggle('is-lit-green', d.status === 'flying' ? blink : true);
    }
    if (dskyProgEl) dskyProgEl.textContent = show1202 ? '1202' : d.autopilot ? 'P64' : 'P66';
    if (dskyVerbEl) dskyVerbEl.textContent = show1202 ? '05' : '06';
    if (dskyNounEl) dskyNounEl.textContent = show1202 ? '09' : '68';
    if (dskyR1El) dskyR1El.textContent = `+${String(Math.round(alt * 10)).padStart(5, '0')}`;
    if (dskyR2El) {
      const sign = d.vy >= 0 ? '+' : '-';
      dskyR2El.textContent = `${sign}${String(Math.round(Math.abs(d.vy) * 100)).padStart(5, '0')}`;
    }
    if (dskyR3El) dskyR3El.textContent = `+${String(Math.round(d.fuelSec * 10)).padStart(5, '0')}`;

    if (descentAutoBtn) {
      descentAutoBtn.setAttribute('aria-pressed', d.autopilot ? 'true' : 'false');
      descentAutoBtn.textContent = d.autopilot ? 'Autopilot: ON' : 'Autopilot Demo';
    }

    if (descentStatusEl) {
      descentStatusEl.classList.remove('is-good', 'is-warn');
      if (d.status === 'landed') {
        descentStatusEl.textContent = d.reason;
        descentStatusEl.classList.add('is-good');
      } else if (d.status === 'crashed') {
        descentStatusEl.textContent = d.reason;
        descentStatusEl.classList.add('is-warn');
      } else if (show1202) {
        descentStatusEl.textContent =
          '1202 Executive Overflow! Low-priority radar jobs shed; guidance continues. Press PRO to clear lamp or keep flying to Tranquility Base.';
        descentStatusEl.classList.add('is-warn');
      } else {
        descentStatusEl.textContent =
          'Steer past the West Crater boulder field to the flat green Tranquility Base pad. Touch down gently (|vy| ≤ 2.6 m/s).';
      }
    }
  }

  function resetDescent(opts = {}) {
    const keepAuto = opts.autopilot != null ? opts.autopilot : state.descent.autopilot;
    state.alarmCleared = false;
    state.descent = createDescentState({
      autopilot: keepAuto,
      radarSlew: state.radarSlew
    });
    syncSchedulerAndDsky();
    if (state.activeTab === 'descent') updateTelemetryStrip();
  }

  function toggleRadarSlew() {
    state.radarSlew = !state.radarSlew;
    state.alarmCleared = false;
    state.descent.radarSlew = state.radarSlew;
    state.descent.alarmCleared = false;
    state.descent.alarmCode = state.radarSlew ? '1202' : null;
    syncSchedulerAndDsky();
  }

  if (descentRadarBtn) descentRadarBtn.addEventListener('click', toggleRadarSlew);
  if (schedulerSwitchBtn) schedulerSwitchBtn.addEventListener('click', toggleRadarSlew);

  if (dskyProBtn) {
    dskyProBtn.addEventListener('click', () => {
      state.alarmCleared = true;
      state.descent.alarmCleared = true;
      state.descent.alarmCode = null;
      syncSchedulerAndDsky();
    });
  }
  if (descentAutoBtn) {
    descentAutoBtn.addEventListener('click', () => {
      const nextAuto = !state.descent.autopilot;
      if (state.descent.status !== 'flying') {
        resetDescent({ autopilot: nextAuto });
      } else {
        state.descent.autopilot = nextAuto;
        syncSchedulerAndDsky();
      }
    });
  }
  if (descentResetBtn) {
    descentResetBtn.addEventListener('click', () => resetDescent({ autopilot: false }));
  }

  // Hold-to-fire touch/pointer buttons for mobile & classroom boards
  lab.querySelectorAll('[data-flight-cmd]').forEach((btn) => {
    const cmd = btn.getAttribute('data-flight-cmd');
    const setFlag = (on) => {
      if (cmd in state.keys) state.keys[cmd] = on;
      btn.classList.toggle('is-active', on);
      if (on && state.descent.autopilot) {
        state.descent.autopilot = false;
        syncSchedulerAndDsky();
      }
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      setFlag(true);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
      btn.addEventListener(ev, () => setFlag(false));
    });
  });

  // Guarded keyboard flight controls: only active on Descent tab when focus is inside #apollo-lab
  window.addEventListener('keydown', (e) => {
    if (state.activeTab !== 'descent') return;
    if (!lab.contains(document.activeElement) && document.activeElement !== document.body) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    let handled = true;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
      state.keys.up = true;
      state.descent.autopilot = false;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      state.keys.down = true;
      state.descent.autopilot = false;
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      state.keys.left = true;
      state.descent.autopilot = false;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      state.keys.right = true;
      state.descent.autopilot = false;
    } else if (e.key === 'r' || e.key === 'R') {
      resetDescent({ autopilot: false });
    } else {
      handled = false;
    }
    if (handled) e.preventDefault();
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') state.keys.up = false;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') state.keys.down = false;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
  });

  syncSchedulerAndDsky();

  // ── Canvas Rendering Helpers ──
  function drawStars(ctx, w, h) {
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, w, h);
    for (const s of STARS) {
      ctx.fillStyle = `rgba(224, 236, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSpacecraft(ctx, x, y, angleRad, burning) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    if (burning) {
      const flameLen = 10 + Math.sin(state.phaseAnim * 28) * 3;
      const grad = ctx.createLinearGradient(0, 0, -flameLen - 6, 0);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#f97316');
      grad.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(-flameLen - 6, 0);
      ctx.lineTo(-4, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-5, -2.5, 3, 5);
    ctx.restore();
  }

  function drawReplayCanvas(ctx, w, h) {
    drawStars(ctx, w, h);
    const p = MISSION_PHASES[state.phaseIdx];

    const ex = w * 0.2;
    const ey = h * 0.54;
    const mx = w * 0.8;
    const my = h * 0.44;
    const earthR = Math.min(w, h) * 0.1;
    const moonR = Math.min(w, h) * 0.055;

    // Outbound translunar arc & return path
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
    ctx.beginPath();
    ctx.moveTo(ex + earthR * 1.25, ey - earthR * 0.4);
    ctx.bezierCurveTo(w * 0.44, h * 0.16, w * 0.68, h * 0.2, mx, my - moonR * 1.6);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.48)';
    ctx.beginPath();
    ctx.moveTo(mx, my + moonR * 1.6);
    ctx.bezierCurveTo(w * 0.65, h * 0.78, w * 0.4, h * 0.82, ex + earthR * 1.15, ey + earthR * 0.5);
    ctx.stroke();
    ctx.restore();

    // Parking orbit rings
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ex, ey, earthR * 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, my, moonR * 1.6, 0, Math.PI * 2);
    ctx.stroke();

    // Earth glow + disk
    const eg = ctx.createRadialGradient(ex - earthR * 0.3, ey - earthR * 0.3, earthR * 0.15, ex, ey, earthR);
    eg.addColorStop(0, '#60a5fa');
    eg.addColorStop(0.65, '#1d4ed8');
    eg.addColorStop(1, '#0f172a');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex, ey, earthR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
    ctx.beginPath();
    ctx.arc(ex - earthR * 0.2, ey - earthR * 0.15, earthR * 0.32, 0, Math.PI * 2);
    ctx.fill();

    // Moon disk + craters
    const mg = ctx.createRadialGradient(mx - moonR * 0.25, my - moonR * 0.25, moonR * 0.1, mx, my, moonR);
    mg.addColorStop(0, '#e5e7eb');
    mg.addColorStop(1, '#6b7280');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(75, 85, 99, 0.45)';
    ctx.beginPath();
    ctx.arc(mx - moonR * 0.22, my + moonR * 0.12, moonR * 0.22, 0, Math.PI * 2);
    ctx.arc(mx + moonR * 0.28, my - moonR * 0.18, moonR * 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = '#dbeafe';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Earth', ex, ey + earthR + 18);
    ctx.fillText('Moon (238,855 mi)', mx, my + moonR + 18);

    // Compute spacecraft position along the active phase
    const bob = prefersReducedMotion ? 0 : Math.sin(state.phaseAnim * 2.2) * 0.03;
    let sx = ex;
    let sy = ey;
    let ang = 0;

    if (p.id === 'launch') {
      const a = -0.6 + (prefersReducedMotion ? 0 : state.phaseAnim * 0.9);
      sx = ex + Math.cos(a) * earthR * 1.4;
      sy = ey + Math.sin(a) * earthR * 1.4;
      ang = a + Math.PI * 0.5;
    } else if (p.id === 'tli') {
      sx = ex + earthR * 1.55;
      sy = ey - earthR * 0.65;
      ang = -0.45;
    } else if (p.id === 'coast') {
      const u = 0.45 + bob;
      sx = ex + (mx - ex) * u;
      sy = h * 0.26;
      ang = -0.05;
    } else if (p.id === 'loi') {
      const a = -Math.PI * 0.5 + bob * 3;
      sx = mx + Math.cos(a) * moonR * 1.6;
      sy = my + Math.sin(a) * moonR * 1.6;
      ang = a + Math.PI * 0.5;
    } else if (p.id === 'descent') {
      sx = mx - moonR * 1.25;
      sy = my - moonR * 0.2;
      ang = 0.3;
    } else if (p.id === 'eva') {
      sx = mx - moonR * 0.92;
      sy = my;
      ang = 0;
    } else if (p.id === 'ascent') {
      sx = mx + moonR * 0.4;
      sy = my + moonR * 1.55;
      ang = 0.2;
    } else {
      sx = ex + earthR * 1.25;
      sy = ey + earthR * 0.55;
      ang = Math.PI * 0.85;
    }

    drawSpacecraft(ctx, sx, sy, ang, p.burn);

    // Top-left HUD badge
    ctx.fillStyle = 'rgba(10, 16, 36, 0.82)';
    ctx.fillRect(14, 14, Math.min(w - 28, 355), 46);
    ctx.strokeStyle = 'rgba(130, 165, 255, 0.32)';
    ctx.strokeRect(14, 14, Math.min(w - 28, 355), 46);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.fillText(`PHASE ${p.index + 1} OF 8 · MET ${p.met}`, 24, 32);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText(p.title, 24, 50);
  }

  function drawTliCanvas(ctx, w, h) {
    drawStars(ctx, w, h);
    const r = state.tliResult;
    const cx = w * 0.42;
    const cy = h * 0.56;
    const scale = Math.min(w, h) * 0.34;

    // Lunar orbit ring
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.stroke();

    // Earth parking orbit
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 0.075, 0, Math.PI * 2);
    ctx.stroke();

    // Aimed point along lunar orbit
    const aimX = cx + Math.cos(r.aimAngleRad) * scale;
    const aimY = cy - Math.sin(r.aimAngleRad) * scale;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.42)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(aimX, aimY);
    ctx.stroke();
    ctx.restore();

    // Ghost Moon at launch (angle = 0)
    const m0x = cx + scale;
    const m0y = cy;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.beginPath();
    ctx.arc(m0x, m0y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Moon at Launch', m0x + 14, m0y + 4);

    // Earth
    const eg = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 13);
    eg.addColorStop(0, '#60a5fa');
    eg.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();

    // Draw trajectory up to tliPlayProgress
    const pts = r.points;
    const maxIdx = Math.max(1, Math.min(pts.length - 1, Math.floor(pts.length * state.tliPlayProgress)));

    ctx.strokeStyle = r.outcome === 'capture' ? '#4ade80' : '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= maxIdx; i++) {
      const px = cx + pts[i].x * scale;
      const py = cy - pts[i].y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const cur = pts[maxIdx];
    const prev = pts[Math.max(0, maxIdx - 1)];
    const mx = cx + cur.mx * scale;
    const my = cy - cur.my * scale;

    // Moon at current time
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Moon (Moving)', mx + 14, my - 4);

    // Capture corridor ring around moving Moon
    ctx.strokeStyle = r.outcome === 'capture' ? 'rgba(74, 222, 128, 0.5)' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(mx, my, scale * 0.085, 0, Math.PI * 2);
    ctx.stroke();

    // Spacecraft
    const sx = cx + cur.x * scale;
    const sy = cy - cur.y * scale;
    const heading = Math.atan2(-(cur.y - prev.y), cur.x - prev.x);
    drawSpacecraft(ctx, sx, sy, heading, maxIdx < 16);

    // HUD
    ctx.fillStyle = 'rgba(10, 16, 36, 0.84)';
    ctx.fillRect(14, 14, Math.min(w - 28, 290), 46);
    ctx.strokeStyle = 'rgba(130, 165, 255, 0.32)';
    ctx.strokeRect(14, 14, Math.min(w - 28, 290), 46);
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.fillText(`LEAD ${state.leadAngleDeg}° · TLI ${Math.round(state.speedFactor * 100)}%`, 24, 32);
    ctx.fillStyle = r.outcome === 'capture' ? '#86efac' : '#fde68a';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText(`Closest approach: ${r.minDistMiles.toLocaleString()} mi (${r.flightHours} h)`, 24, 49);
  }

  function drawDescentCanvas(ctx, w, h) {
    drawStars(ctx, w, h);
    const sx = (x) => (x / TERRAIN_WIDTH) * w;
    const sy = (y) => h - (y / 170) * h;

    // Terrain fill
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= TERRAIN_WIDTH; x += 4) {
      ctx.lineTo(sx(x), sy(terrainHeight(x)));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = '#374151';
    ctx.fill();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Highlight West Crater boulder hazard zone
    const bx1 = sx(BOULDER_ZONE.xMin);
    const bx2 = sx(BOULDER_ZONE.xMax);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.fillRect(bx1, h - 38, bx2 - bx1, 38);
    ctx.fillStyle = '#fcd34d';
    ctx.font = '700 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('West Crater Boulders', (bx1 + bx2) * 0.5, h - 8);

    // Highlight Tranquility Base flat landing zone
    const px1 = sx(LANDING_PAD.xMin);
    const px2 = sx(LANDING_PAD.xMax);
    const py = sy(LANDING_PAD.elevation);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(px1, py);
    ctx.lineTo(px2, py);
    ctx.stroke();
    ctx.fillStyle = '#86efac';
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.fillText('TRANQUILITY BASE', (px1 + px2) * 0.5, py + 15);

    // Draw Eagle Lunar Module
    const d = state.descent;
    const lx = sx(d.x);
    const ly = sy(d.y);

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate((d.angle * Math.PI) / 180);

    // Descent plume
    if (d.status === 'flying' && d.throttle > 0.04 && d.fuelSec > 0) {
      const len = 10 + d.throttle * 26 + (prefersReducedMotion ? 0 : Math.random() * 5);
      const grad = ctx.createLinearGradient(0, 6, 0, 6 + len);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#fb923c');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(0, 6 + len);
      ctx.lineTo(4, 6);
      ctx.closePath();
      ctx.fill();
    }

    // Landing legs
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-14, 11);
    ctx.moveTo(8, 2);
    ctx.lineTo(14, 11);
    ctx.stroke();

    // Gold descent stage
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-9, -2, 18, 7);

    // Ascent cabin
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(-7, -11, 14, 9);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -9, 3, 3);
    ctx.fillRect(1, -9, 3, 3);
    ctx.restore();

    // HUD
    const alt = Math.max(0, d.y - terrainHeight(d.x));
    ctx.fillStyle = 'rgba(10, 16, 36, 0.84)';
    ctx.fillRect(14, 14, 232, 54);
    ctx.strokeStyle = 'rgba(130, 165, 255, 0.32)';
    ctx.strokeRect(14, 14, 232, 54);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 11px ui-monospace, monospace';
    ctx.fillText(`ALT ${alt.toFixed(1)}m   FUEL ${d.fuelSec.toFixed(0)}s`, 24, 33);
    ctx.fillStyle = Math.abs(d.vy) <= 2.6 ? '#86efac' : '#fca5a5';
    ctx.fillText(`VY ${d.vy.toFixed(1)} m/s  VX ${d.vx.toFixed(1)} m/s`, 24, 53);
  }

  // ── Main Loop ──
  window.SimKit.loop((dt) => {
    const safeDt = Math.min(dt, 0.05);
    state.phaseAnim += safeDt;

    if (state.activeTab === 'replay' && state.replayPlaying) {
      state.replayTimer += safeDt;
      if (state.replayTimer >= 3.2) {
        state.replayTimer = 0;
        state.phaseIdx = (state.phaseIdx + 1) % MISSION_PHASES.length;
        renderReplayControls();
      }
    }

    if (state.activeTab === 'tli' && state.tliAnimating) {
      state.tliPlayProgress = Math.min(1, state.tliPlayProgress + safeDt * 0.45);
      if (state.tliPlayProgress >= 1) state.tliAnimating = false;
    }

    if (state.activeTab === 'descent' && state.descent.status === 'flying') {
      const rotate = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
      state.descent = stepDescent(
        state.descent,
        {
          thrustUp: state.keys.up,
          thrustDown: state.keys.down,
          rotate
        },
        safeDt
      );
      syncSchedulerAndDsky();
      updateTelemetryStrip();
    }

    const { ctx, width, height } = simCanvas;
    if (state.activeTab === 'replay') drawReplayCanvas(ctx, width, height);
    else if (state.activeTab === 'tli') drawTliCanvas(ctx, width, height);
    else drawDescentCanvas(ctx, width, height);
  });

  // ── Saturn V Staging & Tsiolkovsky Explorer ──
  const stageExplorer = document.getElementById('ap-stage-explorer');
  if (stageExplorer) {
    let stageMode = 'three-stage';
    const modeBtns = Array.from(stageExplorer.querySelectorAll('[data-stage-mode]'));
    const payloadSlider = document.getElementById('ap-payload-slider');
    const payloadValEl = document.getElementById('ap-payload-val');
    const exhaustSlider = document.getElementById('ap-exhaust-slider');
    const exhaustValEl = document.getElementById('ap-exhaust-val');
    const dvBarFill = document.getElementById('ap-dv-fill');
    const dvTextEl = document.getElementById('ap-dv-total');
    const dvTargetEl = document.getElementById('ap-dv-target');
    const propBarEl = document.getElementById('ap-mass-prop');
    const dryBarEl = document.getElementById('ap-mass-dry');
    const payBarEl = document.getElementById('ap-mass-pay');
    const massSummaryEl = document.getElementById('ap-mass-summary');
    const stageVerdictEl = document.getElementById('ap-stage-verdict');
    const stageBreakdownEl = document.getElementById('ap-stage-breakdown');

    function updateStageExplorer() {
      const payloadKg = payloadSlider ? Number(payloadSlider.value) : 45000;
      const exhaustFactor = exhaustSlider ? Number(exhaustSlider.value) / 100 : 1.0;
      const res = computeSaturnVComparison({ payloadKg, mode: stageMode, exhaustFactor });

      if (payloadValEl) payloadValEl.textContent = `${payloadKg.toLocaleString()} kg`;
      if (exhaustValEl) exhaustValEl.textContent = `${Math.round(exhaustFactor * 100)}%`;
      if (dvTextEl) dvTextEl.textContent = `Total Δv: ${res.totalDeltaVMs.toLocaleString()} m/s`;
      if (dvTargetEl) dvTargetEl.textContent = `LEO + TLI Target: ${res.targetDeltaVMs.toLocaleString()} m/s`;

      if (dvBarFill) {
        const pct = Math.min(100, Math.round((res.totalDeltaVMs / 15500) * 100));
        dvBarFill.style.width = `${pct}%`;
        dvBarFill.classList.toggle('is-go', res.reachesMoon);
        dvBarFill.classList.toggle('is-short', !res.reachesMoon);
      }

      const propPct = res.propellantFractionPct;
      const payPct = res.payloadFractionPct;
      const dryPct = Math.max(0, Number((100 - propPct - payPct).toFixed(2)));
      if (propBarEl) propBarEl.style.width = `${propPct}%`;
      if (dryBarEl) dryBarEl.style.width = `${dryPct}%`;
      if (payBarEl) payBarEl.style.width = `${Math.max(1.5, payPct)}%`;
      if (massSummaryEl) {
        massSummaryEl.textContent = `Propellant: ${propPct}% · Empty Structure: ${dryPct}% · Payload: ${payPct}%`;
      }
      if (stageVerdictEl) stageVerdictEl.textContent = res.verdict;

      if (stageBreakdownEl) {
        stageBreakdownEl.innerHTML = res.stages
          .map(
            (st) => `
            <tr>
              <td><strong>${st.name}</strong></td>
              <td>${st.fuelType}</td>
              <td>${st.veMs.toLocaleString()} m/s</td>
              <td><strong>${st.deltaVMs.toLocaleString()} m/s</strong></td>
            </tr>`
          )
          .join('');
      }
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        stageMode = btn.dataset.stageMode;
        modeBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        updateStageExplorer();
      });
    });
    if (payloadSlider) payloadSlider.addEventListener('input', updateStageExplorer);
    if (exhaustSlider) exhaustSlider.addEventListener('input', updateStageExplorer);
    updateStageExplorer();
  }

  // ── Core Rope Memory Weaver ──
  const ropeWeaver = document.getElementById('ap-rope-weaver');
  if (ropeWeaver) {
    const bits = [0, 1, 1, 0, 0, 1, 0, 1];
    const coreBtns = Array.from(ropeWeaver.querySelectorAll('[data-core-bit]'));
    const binEl = document.getElementById('ap-rope-bin');
    const decEl = document.getElementById('ap-rope-dec');
    const hexEl = document.getElementById('ap-rope-hex');
    const noteEl = document.getElementById('ap-rope-note');

    function renderRope() {
      const decoded = decodeCoreRopeBits(bits);
      coreBtns.forEach((btn, idx) => {
        const val = decoded.bits[idx];
        btn.setAttribute('aria-pressed', val === 1 ? 'true' : 'false');
        const bitSpan = btn.querySelector('.ap-core-bit');
        const ring = btn.querySelector('.ap-core-ring');
        if (bitSpan) bitSpan.textContent = String(val);
        if (ring) ring.textContent = val === 1 ? 'IN' : 'OUT';
      });
      if (binEl) binEl.textContent = decoded.binary;
      if (decEl) decEl.textContent = String(decoded.decimal);
      if (hexEl) hexEl.textContent = decoded.hex;
      if (noteEl) noteEl.textContent = decoded.note;
    }

    coreBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.coreBit);
        bits[idx] = bits[idx] ? 0 : 1;
        renderRope();
      });
    });
    renderRope();
  }

  // ── Quick Check Quiz with Score & Reset ──
  const quiz = document.getElementById('ap-quiz');
  if (quiz) {
    const questions = Array.from(quiz.querySelectorAll('.ap-question'));
    const scoreEl = document.getElementById('ap-quiz-score');
    const resetQuizBtn = document.getElementById('ap-quiz-reset');

    function updateQuizScore() {
      let answered = 0;
      let correct = 0;
      questions.forEach((q) => {
        const selected = q.querySelector('.ap-option.is-correct, .ap-option.is-wrong');
        if (selected) answered += 1;
        const picked = q.dataset.picked;
        if (picked && picked === q.dataset.answer) correct += 1;
      });
      if (scoreEl) scoreEl.textContent = `Score: ${correct} / ${questions.length} (${answered} answered)`;
    }

    questions.forEach((question) => {
      const answer = question.dataset.answer;
      const explanation = question.dataset.explanation;
      const feedback = question.querySelector('.ap-q-feedback');
      const options = Array.from(question.querySelectorAll('.ap-option'));

      options.forEach((option) => {
        option.addEventListener('click', () => {
          if (option.disabled) return;
          question.dataset.picked = option.dataset.choice;
          options.forEach((item) => {
            item.disabled = true;
            item.classList.remove('is-correct', 'is-wrong');
            if (item.dataset.choice === answer) item.classList.add('is-correct');
          });
          feedback.classList.remove('is-correct', 'is-wrong');
          if (option.dataset.choice === answer) {
            feedback.textContent = `Correct. ${explanation}`;
            feedback.classList.add('is-correct');
          } else {
            option.classList.add('is-wrong');
            feedback.textContent = `Not quite. ${explanation}`;
            feedback.classList.add('is-wrong');
          }
          updateQuizScore();
        });
      });
    });

    if (resetQuizBtn) {
      resetQuizBtn.addEventListener('click', () => {
        questions.forEach((q) => {
          delete q.dataset.picked;
          q.querySelectorAll('.ap-option').forEach((opt) => {
            opt.disabled = false;
            opt.classList.remove('is-correct', 'is-wrong');
          });
          const fb = q.querySelector('.ap-q-feedback');
          if (fb) {
            fb.textContent = '';
            fb.classList.remove('is-correct', 'is-wrong');
          }
        });
        updateQuizScore();
      });
    }
    updateQuizScore();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLesson);
} else {
  initLesson();
}
