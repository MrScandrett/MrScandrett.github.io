(function () {
  'use strict';

  var canvas = document.getElementById('pidCanvas');
  var graphCanvas = document.getElementById('pidGraph');
  if (!canvas || !graphCanvas) return;

  var ctx = canvas.getContext('2d');
  var gctx = graphCanvas.getContext('2d');

  // ── Elements ──
  var kpSlider = document.getElementById('kpSlider');
  var kiSlider = document.getElementById('kiSlider');
  var kdSlider = document.getElementById('kdSlider');
  var targetSlider = document.getElementById('targetSlider');
  var massSlider = document.getElementById('massSlider');
  var noiseSlider = document.getElementById('noiseSlider');

  var kpVal = document.getElementById('kpVal');
  var kiVal = document.getElementById('kiVal');
  var kdVal = document.getElementById('kdVal');
  var targetVal = document.getElementById('targetVal');
  var massVal = document.getElementById('massVal');
  var noiseVal = document.getElementById('noiseVal');

  var pauseBtn = document.getElementById('pauseTrial');
  var slowBtn = document.getElementById('slowTrial');
  var refBtn = document.getElementById('refTrial');
  var thrustTraceBtn = document.getElementById('thrustTraceToggle');
  var windupBtn = document.getElementById('windupToggle');
  var holdDownBtn = document.getElementById('holdDownBtn');
  var coachEl = document.getElementById('pid-coach');
  var refBanner = document.getElementById('refBanner');
  var refText = document.getElementById('refText');
  var probeReadout = document.getElementById('probeReadout');
  var arduinoCodeEl = document.getElementById('arduinoCode');

  // ── Constants & Sim State ──
  var ALT_MAX = 10;
  var GRAVITY = 1.5;
  var DRAG = 0.35;
  var MAX_THRUST = 12;
  var INTEGRAL_LIMIT = 8;
  var WINDOW_SEC = 10;

  var gains = { kp: 1.0, ki: 0.0, kd: 0.0 };
  var setpoint = 6.0;
  var mass = 1.0;
  var noiseAmp = 0.0;
  var antiWindup = true;
  var showThrustTrace = false;
  var slowMo = false;
  var paused = false;

  var altitude = 3.0;
  var velocity = 0.0;
  var integral = 0.0;
  var lastThrust = 0.0;
  var lastRawOutput = 0.0;
  var lastP = 0.0, lastI = 0.0, lastD = 0.0;
  var measuredAlt = 3.0;
  var measuredVel = 0.0;
  var prevMeasuredAlt = 3.0;
  var sensorClock = 0.0;
  var propAngle = 0.0;
  var elapsed = 0.0;

  // Step / disturbance metrics
  var stepDir = 1; // +1 rising toward target, -1 falling toward target
  var peakOvershoot = 0.0;
  var holdTime = 0.0;
  var settleTime = null;
  var gustActiveTimer = 0.0;
  var gustPendingRecovery = false;
  var gustStartTime = 0.0;
  var gustRecoveryTime = null;
  var holdDownTimer = 0.0;
  var gustFlash = 0.0;
  var gustFlashDir = -1;

  // Traces & Events
  var history = [];
  var events = []; // { t, kind: 'gust'|'target', label }
  var refTrace = null; // { points: [{t, alt}], gainsLabel, peakOS, steadyErr, finalAlt }
  var probeTime = null; // relative seconds in window when hovering graph

  // UI throttles
  var uiClock = 0.0;
  var activePresetIdx = 1;
  var completedMissions = new Set();

  var presets = [
    { name: 'Off',    kp: 0, ki: 0,   kd: 0 },
    { name: 'P=1',    kp: 1, ki: 0,   kd: 0 },
    { name: 'P=3',    kp: 3, ki: 0,   kd: 0 },
    { name: 'PD',     kp: 3, ki: 0,   kd: 2 },
    { name: 'PID',    kp: 3, ki: 0.5, kd: 2 },
    { name: 'Fast I', kp: 3, ki: 1.5, kd: 2 }
  ];

  // Resize-aware DPR canvases
  var simDims = SimKit.canvas2d(canvas, { height: 240 });
  var graphDims = SimKit.canvas2d(graphCanvas, { height: 176 });

  function updateCanvasHeightsForFullscreen() {
    var expanded = document.fullscreenElement === document.getElementById('pid-lab') ||
      document.getElementById('pid-lab').classList.contains('creation-app-expanded');
    var sh = expanded ? 320 : (window.innerWidth <= 640 ? 210 : 240);
    var gh = expanded ? 220 : (window.innerWidth <= 640 ? 155 : 176);
    if (simDims.height !== sh) { canvas.style.height = sh + 'px'; simDims.resize(); }
    if (graphDims.height !== gh) { graphCanvas.style.height = gh + 'px'; graphDims.resize(); }
  }
  document.addEventListener('creation-app-resize', updateCanvasHeightsForFullscreen);
  window.addEventListener('resize', function () {
    // Re-fit canvas heights cleanly across desktop/mobile breakpoints
    var lab = document.getElementById('pid-lab');
    var expanded = document.fullscreenElement === lab || lab.classList.contains('creation-app-expanded');
    var sh = expanded ? 320 : (window.innerWidth <= 640 ? 210 : 240);
    var gh = expanded ? 220 : (window.innerWidth <= 640 ? 155 : 176);
    if (canvas.offsetHeight !== sh) {
      canvas.style.height = sh + 'px';
      simDims = SimKit.canvas2d(canvas, { height: sh });
    }
    if (graphCanvas.offsetHeight !== gh) {
      graphCanvas.style.height = gh + 'px';
      graphDims = SimKit.canvas2d(graphCanvas, { height: gh });
    }
  });

  // ── Formatting helpers ──
  function signed(v, d) {
    var s = v.toFixed(d == null ? 2 : d);
    return (v >= 0 ? '+' : '') + s;
  }

  function gainsSummary() {
    return 'Kp ' + gains.kp.toFixed(1) + ' · Ki ' + gains.ki.toFixed(2) + ' · Kd ' + gains.kd.toFixed(1);
  }

  // ── Missions ──
  function markMission(id) {
    if (completedMissions.has(id)) return;
    completedMissions.add(id);
    var li = document.querySelector('#pid-missions li[data-mission="' + id + '"]');
    if (li) li.classList.add('is-done');
    document.getElementById('pid-score').textContent = completedMissions.size + ' of 6';
  }

  function checkMissions() {
    // 1. Open loop
    if (gains.kp === 0 && gains.ki === 0 && gains.kd === 0 && altitude <= 0.05 && elapsed >= 0.8) {
      markMission('open');
    }
    // 2. P-only droop
    if (gains.kp > 0 && gains.kp <= 1.2 && gains.ki === 0 && gains.kd === 0 &&
        elapsed >= 3.0 && Math.abs(velocity) < 0.25 && (setpoint - altitude) > 0.9) {
      markMission('p-droop');
    }
    // 3. PD damping
    if (gains.kp >= 2.5 && gains.ki === 0 && gains.kd >= 1.5 &&
        elapsed >= 2.0 && Math.abs(velocity) < 0.25 && peakOvershoot < 0.45) {
      markMission('pd-damp');
    }
    // 4. PID hold for 3 s
    if (gains.ki > 0 && holdTime >= 3.0) {
      markMission('pid-hold');
    }
    // 5. Gust recovery
    if (gustPendingRecovery && holdTime >= 3.0) {
      gustRecoveryTime = elapsed - gustStartTime;
      gustPendingRecovery = false;
      markMission('gust-recover');
    }
    // 6. Real-world trap (sensor noise + D OR windup)
    if ((noiseAmp >= 0.1 && gains.kd >= 1.5) || (!antiWindup && Math.abs(integral) > 9.0)) {
      markMission('real-trap');
    }
  }

  // ── Tabs ──
  var tabButtons = document.querySelectorAll('#pid-tabs [role="tab"]');
  var tabPanes = {
    tune: document.getElementById('pid-pane-tune'),
    stress: document.getElementById('pid-pane-stress'),
    code: document.getElementById('pid-pane-code')
  };
  function switchTab(name) {
    tabButtons.forEach(function (btn) {
      var active = btn.dataset.tab === name;
      btn.setAttribute('aria-selected', String(active));
    });
    Object.keys(tabPanes).forEach(function (k) {
      tabPanes[k].hidden = (k !== name);
    });
    if (name === 'code') renderArduinoCode();
  }
  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
  });

  // ── Sliders & Presets ──
  function syncPresetChips() {
    document.querySelectorAll('.pid-preset-chip').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(Number(chip.dataset.trial) === activePresetIdx));
    });
  }

  function wireGainSlider(slider, valEl, key, decimals) {
    slider.addEventListener('input', function () {
      var prevKi = gains.ki;
      gains[key] = parseFloat(slider.value);
      valEl.textContent = gains[key].toFixed(decimals);
      // Avoid surprise drop when nudging Ki mid-flight; only reset when leaving Ki=0.
      if (key === 'ki' && (gains.ki === 0 || prevKi === 0)) integral = 0;
      activePresetIdx = -1;
      syncPresetChips();
      updateCoach();
      renderReadouts();
      if (!tabPanes.code.hidden) renderArduinoCode();
    });
  }
  wireGainSlider(kpSlider, kpVal, 'kp', 1);
  wireGainSlider(kiSlider, kiVal, 'ki', 2);
  wireGainSlider(kdSlider, kdVal, 'kd', 1);

  function updateTarget(value, recordEvent) {
    value = Math.max(1, Math.min(9, Math.round(value * 10) / 10));
    if (Math.abs(value - setpoint) < 0.001) return;
    stepDir = value >= altitude ? 1 : -1;
    setpoint = value;
    targetSlider.value = value;
    targetVal.textContent = value.toFixed(1) + ' m';
    peakOvershoot = 0;
    holdTime = 0;
    settleTime = null;
    if (recordEvent && history.length > 1) {
      events.push({ t: elapsed, kind: 'target', label: value.toFixed(1) + ' m' });
    }
    renderReadouts();
  }
  targetSlider.addEventListener('input', function () { updateTarget(parseFloat(this.value), true); });

  massSlider.addEventListener('input', function () {
    mass = parseFloat(this.value);
    massVal.textContent = mass.toFixed(1) + '×';
    document.getElementById('hoverNeedVal').textContent = (mass * GRAVITY).toFixed(1);
    holdTime = 0;
    updateCoach();
  });

  noiseSlider.addEventListener('input', function () {
    noiseAmp = parseFloat(this.value);
    noiseVal.textContent = noiseAmp.toFixed(2) + ' m';
    updateCoach();
  });

  function loadPreset(idx) {
    var p = presets[idx];
    if (!p) return;
    gains.kp = p.kp; gains.ki = p.ki; gains.kd = p.kd;
    kpSlider.value = p.kp; kpVal.textContent = p.kp.toFixed(1);
    kiSlider.value = p.ki; kiVal.textContent = p.ki.toFixed(2);
    kdSlider.value = p.kd; kdVal.textContent = p.kd.toFixed(1);
    activePresetIdx = idx;
    syncPresetChips();
    setpoint = 6.0;
    targetSlider.value = 6.0;
    targetVal.textContent = '6.0 m';
    resetRun();
  }

  document.querySelectorAll('.pid-preset-chip').forEach(function (chip) {
    chip.addEventListener('click', function () { loadPreset(Number(chip.dataset.trial)); });
  });

  document.querySelectorAll('[data-jump-trial]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab('tune');
      loadPreset(Number(btn.dataset.jumpTrial));
      document.getElementById('pid-lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.getElementById('jumpStressBtn').addEventListener('click', function () {
    switchTab('stress');
    document.getElementById('pid-lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('jumpCodeBtn').addEventListener('click', function () {
    switchTab('code');
    document.getElementById('pid-lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ── Reset & Transport ──
  function resetRun() {
    altitude = 3.0;
    velocity = 0.0;
    measuredAlt = 3.0;
    prevMeasuredAlt = 3.0;
    measuredVel = 0.0;
    sensorClock = 0.0;
    integral = 0.0;
    lastThrust = 0.0;
    lastRawOutput = 0.0;
    lastP = gains.kp * (setpoint - altitude);
    lastI = 0.0;
    lastD = 0.0;
    elapsed = 0.0;
    stepDir = setpoint >= altitude ? 1 : -1;
    peakOvershoot = 0.0;
    holdTime = 0.0;
    settleTime = null;
    gustPendingRecovery = false;
    gustRecoveryTime = null;
    holdDownTimer = 0.0;
    gustFlash = 0.0;
    history = [{ t: 0, setpoint: setpoint, altitude: altitude, thrust: 0 }];
    events = [];
    paused = false;
    pauseBtn.textContent = 'Pause';
    pauseBtn.setAttribute('aria-pressed', 'false');
    updateCoach();
    renderReadouts();
    if (!tabPanes.code.hidden) renderArduinoCode();
  }

  document.getElementById('resetTrial').addEventListener('click', resetRun);

  pauseBtn.addEventListener('click', function () {
    paused = !paused;
    this.textContent = paused ? 'Resume' : 'Pause';
    this.setAttribute('aria-pressed', String(paused));
  });

  document.getElementById('stepTrial').addEventListener('click', function () {
    paused = true;
    pauseBtn.textContent = 'Resume';
    pauseBtn.setAttribute('aria-pressed', 'true');
    for (var s = 0; s < 5; s++) integratePhysics(0.02);
    drawSim();
    drawGraph();
    renderReadouts();
    updateCoach();
    if (!tabPanes.code.hidden) renderArduinoCode();
  });

  slowBtn.addEventListener('click', function () {
    slowMo = !slowMo;
    this.setAttribute('aria-pressed', String(slowMo));
  });

  function applyGust(dv) {
    velocity += dv;
    velocity = Math.max(-8, Math.min(8, velocity));
    gustFlash = 1.0;
    gustFlashDir = dv < 0 ? -1 : 1;
    gustActiveTimer = 0.45;
    holdTime = 0;
    gustPendingRecovery = true;
    gustStartTime = elapsed;
    gustRecoveryTime = null;
    events.push({ t: elapsed, kind: 'gust', label: dv < 0 ? 'Gust ↓' : 'Updraft ↑' });
    updateCoach();
    renderReadouts();
  }

  document.getElementById('gustTrial').addEventListener('click', function () { applyGust(-2.0); });
  document.getElementById('gustDownBtn').addEventListener('click', function () { applyGust(-2.0); });
  document.getElementById('gustUpBtn').addEventListener('click', function () { applyGust(2.0); });

  holdDownBtn.addEventListener('click', function () {
    holdDownTimer = 2.0;
    altitude = Math.min(altitude, 1.5);
    velocity = 0;
    holdTime = 0;
    events.push({ t: elapsed, kind: 'gust', label: 'Trapped 2s' });
    updateCoach();
  });

  windupBtn.addEventListener('click', function () {
    antiWindup = !antiWindup;
    this.setAttribute('aria-pressed', String(antiWindup));
    this.textContent = antiWindup ? 'Anti-windup: ON' : 'Anti-windup: OFF';
    if (antiWindup) integral = Math.max(-INTEGRAL_LIMIT, Math.min(INTEGRAL_LIMIT, integral));
    updateCoach();
  });

  thrustTraceBtn.addEventListener('click', function () {
    showThrustTrace = !showThrustTrace;
    this.setAttribute('aria-pressed', String(showThrustTrace));
    drawGraph();
  });

  // ── Reference Trace (Hold ref) ──
  function clearRef() {
    refTrace = null;
    refBtn.setAttribute('aria-pressed', 'false');
    refBtn.textContent = 'Hold ref';
    refBanner.hidden = true;
    drawGraph();
  }

  refBtn.addEventListener('click', function () {
    if (history.length < 3) return;
    var lastT = history[history.length - 1].t;
    var startT = Math.max(0, lastT - WINDOW_SEC);
    var snapshot = history.filter(function (p) { return p.t >= startT; }).map(function (p) {
      return { dt: p.t - startT, alt: p.altitude };
    });
    var err = setpoint - altitude;
    refTrace = {
      points: snapshot,
      span: Math.max(1, lastT - startT),
      gainsLabel: gains.kp.toFixed(1) + '/' + gains.ki.toFixed(2) + '/' + gains.kd.toFixed(1),
      peakOS: peakOvershoot,
      steadyErr: err
    };
    refBtn.setAttribute('aria-pressed', 'true');
    refBtn.textContent = 'Update ref';
    refBanner.hidden = false;
    refText.textContent = 'Ref ' + refTrace.gainsLabel + ' · OS ' + refTrace.peakOS.toFixed(2) + ' m · Err ' + signed(refTrace.steadyErr) + ' m';
    drawGraph();
  });
  document.getElementById('clearRefBtn').addEventListener('click', clearRef);

  // ── Dragging setpoint on flight canvas ──
  var dragging = false;
  function altFromClientY(clientY) {
    var rect = canvas.getBoundingClientRect();
    var y = clientY - rect.top;
    return Math.max(1.0, Math.min(ALT_MAX - 1.0, ((rect.height - y) / rect.height) * ALT_MAX));
  }
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    updateTarget(altFromClientY(e.clientY), true);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (dragging) updateTarget(altFromClientY(e.clientY), false);
  });
  function stopDrag(e) {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  // ── Probing oscilloscope canvas ──
  graphCanvas.addEventListener('pointermove', function (e) {
    if (history.length < 2) return;
    var rect = graphCanvas.getBoundingClientRect();
    var padL = 34, padR = 10;
    var plotW = Math.max(1, rect.width - padL - padR);
    var frac = Math.max(0, Math.min(1, (e.clientX - rect.left - padL) / plotW));
    var now = history[history.length - 1].t;
    var tMin = Math.max(0, now - WINDOW_SEC);
    probeTime = tMin + frac * (now < WINDOW_SEC ? WINDOW_SEC : WINDOW_SEC);
    if (probeTime > now) probeTime = now;
    drawGraph();
  });
  graphCanvas.addEventListener('pointerleave', function () {
    probeTime = null;
    probeReadout.textContent = 'Hover scope to probe';
    drawGraph();
  });

  // ── Physics step (pure & deterministic) ──
  function gaussishNoise() {
    // Sum of 3 uniforms approximated as zero-mean noise in [-1, 1]
    return ((Math.random() + Math.random() + Math.random()) / 1.5 - 1.0);
  }

  function integratePhysics(dt) {
    elapsed += dt;

    // Update simulated sensor at 20 Hz when noise is active, else exact
    if (noiseAmp > 0) {
      sensorClock += dt;
      if (sensorClock >= 0.05) {
        var sampleDt = sensorClock;
        sensorClock = 0;
        prevMeasuredAlt = measuredAlt;
        measuredAlt = altitude + gaussishNoise() * noiseAmp;
        // Raw finite-difference derivative shows real noise amplification!
        measuredVel = Math.max(-10, Math.min(10, (measuredAlt - prevMeasuredAlt) / sampleDt));
      }
    } else {
      measuredAlt = altitude;
      measuredVel = velocity;
      prevMeasuredAlt = altitude;
      sensorClock = 0;
    }

    var error = setpoint - measuredAlt;

    // Accumulate integral only when Ki > 0 so dragging from 0 doesn't spike
    if (gains.ki > 0) {
      var nextI = integral + error * dt;
      integral = antiWindup
        ? Math.max(-INTEGRAL_LIMIT, Math.min(INTEGRAL_LIMIT, nextI))
        : Math.max(-40, Math.min(40, nextI)); // safety cap to avoid Infinity
    } else {
      integral = 0;
    }

    // Derivative on measurement avoids setpoint-change kick
    var deriv = -measuredVel;

    lastP = gains.kp * error;
    lastI = gains.ki * integral;
    lastD = gains.kd * deriv;
    lastRawOutput = lastP + lastI + lastD;

    var thrust = Math.max(0, Math.min(MAX_THRUST, lastRawOutput));
    lastThrust = thrust;

    if (holdDownTimer > 0) {
      holdDownTimer = Math.max(0, holdDownTimer - dt);
      altitude = Math.min(altitude, 1.5);
      velocity = 0;
    } else {
      var weight = mass * GRAVITY;
      var accel = (thrust - weight - DRAG * velocity) / mass;
      velocity += accel * dt;
      velocity = Math.max(-8, Math.min(8, velocity));
      altitude += velocity * dt;

      if (altitude <= 0) { altitude = 0; velocity = Math.max(0, velocity * -0.2); }
      if (altitude >= ALT_MAX) { altitude = ALT_MAX; velocity = Math.min(0, velocity); }
    }

    // Metrics
    var signedPast = stepDir >= 0 ? (altitude - setpoint) : (setpoint - altitude);
    if (signedPast > peakOvershoot) peakOvershoot = signedPast;

    var trueErr = setpoint - altitude;
    if (Math.abs(trueErr) <= 0.2) {
      holdTime += dt;
      if (settleTime === null) settleTime = elapsed;
    } else {
      holdTime = 0;
    }

    if (gustFlash > 0) gustFlash = Math.max(0, gustFlash - dt * 1.4);
    if (gustActiveTimer > 0) gustActiveTimer = Math.max(0, gustActiveTimer - dt);

    history.push({ t: elapsed, setpoint: setpoint, altitude: altitude, thrust: thrust });
    while (history.length > 2 && elapsed - history[0].t > WINDOW_SEC) history.shift();
    while (events.length && elapsed - events[0].t > WINDOW_SEC) events.shift();

    checkMissions();
  }

  // ── Coach message ──
  function updateCoach() {
    var hover = mass * GRAVITY;
    var err = setpoint - altitude;
    var title, body, tone = 'info';

    if (holdDownTimer > 0) {
      title = antiWindup ? 'Drone trapped — anti-windup protecting integral.' : 'Drone trapped — integral winding up!';
      body = antiWindup
        ? 'Integral is capped at ±8 m·s so the drone will not skyrocket when released.'
        : 'With anti-windup OFF, ∫e·dt keeps climbing (' + integral.toFixed(1) + ' m·s). Wait for the massive overshoot when released!';
      tone = antiWindup ? 'warn' : 'bad';
    } else if (noiseAmp >= 0.08 && gains.kd >= 1.2) {
      title = 'Derivative is amplifying sensor noise.';
      body = 'Watch the purple D bar jitter! Tiny altitude errors divided by 0.05 s look like huge velocity spikes. Real drones add a low-pass filter on D.';
      tone = 'warn';
    } else if (gains.kp === 0 && gains.ki === 0 && gains.kd === 0) {
      title = 'Open loop: zero feedback.';
      body = 'With Kp = Ki = Kd = 0, the controller ignores the error and the drone falls under gravity. Load P=1 to close the loop.';
      tone = 'bad';
    } else if (holdTime >= 3.0) {
      title = 'Locked on target — held ±0.2 m for ' + holdTime.toFixed(1) + ' s!';
      body = gustRecoveryTime !== null
        ? 'Recovered from the gust in ' + gustRecoveryTime.toFixed(1) + ' s with peak overshoot ' + peakOvershoot.toFixed(2) + ' m. Stamp it into your Evidence Log!'
        : 'Notice how P ≈ 0 while I supplies the exact hover thrust (' + hover.toFixed(1) + '). Now try Gust ↓ to test recovery!';
      tone = 'ok';
    } else if (gains.ki === 0 && gains.kp > 0 && Math.abs(velocity) < 0.2 && err > 0.3) {
      var predErr = hover / gains.kp;
      title = 'Steady-state droop: P alone stops below target.';
      body = 'At rest, P must equal gravity (' + hover.toFixed(1) + '). With Kp = ' + gains.kp.toFixed(1) + ', that requires ' + predErr.toFixed(2) + ' m of lasting error. Add Ki to close the gap!';
      tone = 'warn';
    } else if (gains.ki === 0 && gains.kd >= 1.5) {
      title = 'D is braking the approach.';
      body = 'Look at the purple D bar turn negative while rising fast below setpoint. It trims overshoot cleanly — but equals zero at rest, so the final gap stays.';
      tone = 'info';
    } else if (gains.ki >= 1.2) {
      title = 'High Ki builds memory quickly.';
      body = 'Fast integral action shrinks steady-state error sooner, but stored correction keeps pushing after crossing the target, creating bigger overshoot.';
      tone = 'warn';
    } else {
      title = 'Watch all four bars together.';
      body = 'To hover at ' + setpoint.toFixed(1) + ' m, total output must average ' + hover.toFixed(1) + ' thrust units. P reacts now, I remembers past gaps, and D brakes speed.';
      tone = 'info';
    }

    coachEl.dataset.tone = tone;
    coachEl.innerHTML = '<strong>' + title + '</strong> ' + body;
  }

  // ── Readouts, Bars, Diagram & Code ──
  function setBar(el, val, maxRange) {
    var pct = Math.max(-1, Math.min(1, val / maxRange)) * 50;
    if (pct >= 0) {
      el.style.left = '50%';
      el.style.width = pct + '%';
    } else {
      el.style.left = (50 + pct) + '%';
      el.style.width = (-pct) + '%';
    }
  }

  function renderReadouts() {
    var err = setpoint - altitude;
    var hover = mass * GRAVITY;
    var BAR_MAX = 12;

    setBar(document.getElementById('barP'), lastP, BAR_MAX);
    setBar(document.getElementById('barI'), lastI, BAR_MAX);
    setBar(document.getElementById('barD'), lastD, BAR_MAX);
    setBar(document.getElementById('barU'), lastThrust, BAR_MAX);
    document.getElementById('gravMark').style.left = (50 + (hover / BAR_MAX) * 50) + '%';

    document.getElementById('valP').textContent = signed(lastP);
    document.getElementById('valI').textContent = signed(lastI);
    document.getElementById('valD').textContent = signed(lastD);
    document.getElementById('valU').textContent = lastThrust.toFixed(2);
    document.getElementById('termDetail').textContent = '∫e·dt = ' + signed(integral) + ' m·s';

    var badges = '';
    if (lastRawOutput > MAX_THRUST + 0.01) badges += '<span class="pid-badge pid-badge-sat">SAT MAX</span>';
    else if (lastRawOutput < -0.01) badges += '<span class="pid-badge pid-badge-sat">CUT 0</span>';
    if (gains.ki > 0 && antiWindup && Math.abs(integral) >= INTEGRAL_LIMIT - 0.02) {
      badges += '<span class="pid-badge pid-badge-clamp">I CLAMPED</span>';
    } else if (gains.ki > 0 && !antiWindup && Math.abs(integral) > INTEGRAL_LIMIT) {
      badges += '<span class="pid-badge pid-badge-windup">WINDUP!</span>';
    }
    document.getElementById('statusBadges').innerHTML = badges || '<span style="color:#8ea5bc">Scale −12 … +12</span>';

    document.getElementById('readAlt').textContent = altitude.toFixed(2) + ' m · ' + signed(velocity, 1);
    document.getElementById('readErr').textContent = signed(err) + ' m';
    document.getElementById('readOS').textContent = peakOvershoot.toFixed(2) + ' m';
    document.getElementById('readHold').textContent = holdTime >= 3 ? '✓ ' + holdTime.toFixed(1) + ' s' : holdTime.toFixed(1) + ' s';
    document.getElementById('holdTile').classList.toggle('is-held', holdTime >= 3);

    // Sync live feedback loop SVG
    document.getElementById('diagSP').textContent = setpoint.toFixed(2) + ' m';
    document.getElementById('diagErr').textContent = signed(err) + ' m';
    document.getElementById('diagP').textContent = 'P = ' + signed(lastP);
    document.getElementById('diagI').textContent = 'I = ' + signed(lastI);
    document.getElementById('diagD').textContent = 'D = ' + signed(lastD);
    document.getElementById('diagU').textContent = lastThrust.toFixed(2);
    document.getElementById('diagAlt').textContent = altitude.toFixed(2) + ' m';
    document.getElementById('diagMeas').textContent = 'meas: ' + measuredAlt.toFixed(2) + ' m';
  }

  function renderArduinoCode() {
    var pwm = Math.round((lastThrust / MAX_THRUST) * 255);
    var err = setpoint - measuredAlt;
    var clampLine = antiWindup
      ? '  integral = constrain(integral, -8.0, 8.0);'
      : '  // anti-windup OFF — integral can grow unchecked!';
    var html =
      '<span class="pid-code-kw">const float</span> Kp = <span class="pid-code-live">' + gains.kp.toFixed(2) + '</span>, ' +
      'Ki = <span class="pid-code-live">' + gains.ki.toFixed(2) + '</span>, ' +
      'Kd = <span class="pid-code-live">' + gains.kd.toFixed(2) + '</span>;\n' +
      '<span class="pid-code-kw">const float</span> dt = 0.02; <span class="pid-code-cmt">// 50 Hz fixed loop</span>\n' +
      '<span class="pid-code-kw">void</span> loop() {\n' +
      '  <span class="pid-code-kw">float</span> alt = readSensor();        <span class="pid-code-cmt">// ' + measuredAlt.toFixed(2) + ' m</span>\n' +
      '  <span class="pid-code-kw">float</span> error = ' + setpoint.toFixed(1) + ' - alt;       <span class="pid-code-cmt">// ' + signed(err) + ' m</span>\n' +
      '  integral += error * dt;          <span class="pid-code-cmt">// ' + signed(integral) + '</span>\n' +
      clampLine + '\n' +
      '  <span class="pid-code-kw">float</span> deriv = -(alt - prevAlt)/dt; <span class="pid-code-cmt">// ' + signed(-measuredVel) + '</span>\n' +
      '  <span class="pid-code-kw">float</span> u = Kp*error + Ki*integral + Kd*deriv;\n' +
      '  <span class="pid-code-kw">int</span> pwm = constrain(u / 12.0 * 255, 0, 255);\n' +
      '  analogWrite(MOTOR_PIN, pwm);     <span class="pid-code-cmt">// ' + pwm + '</span>\n' +
      '  prevAlt = alt; delay(20);\n' +
      '}';
    arduinoCodeEl.innerHTML = html;
  }

  document.getElementById('copyCodeBtn').addEventListener('click', function () {
    var plain = arduinoCodeEl.textContent;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(plain).catch(function () {});
    }
    var btn = this;
    btn.textContent = 'Copied!';
    setTimeout(function () { btn.textContent = 'Copy'; }, 1200);
  });

  // ── Draw Drone Flight Viewport ──
  function drawSim() {
    var w = simDims.width, h = simDims.height;
    if (!w || !h) return;

    // Sky gradient
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#091521');
    sky.addColorStop(1, '#122a42');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle stars
    ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
    for (var s = 0; s < 22; s++) {
      ctx.fillRect(((s * 67.3) % w), ((s * 51.9) % (h * 0.62)), 1.4, 1.4);
    }

    // Horizontal gridlines & altimeter ticks (0, 2, 4, 6, 8, 10 m)
    ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
    for (var m = 0; m <= ALT_MAX; m += 2) {
      var gy = h - (m / ALT_MAX) * h;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.fillText(m + ' m', 8, m === ALT_MAX ? 12 : gy - 3);
    }

    // Ground pad
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fillRect(0, h - 5, w, 5);

    // ±0.2 m tolerance band around target
    var spY = h - (setpoint / ALT_MAX) * h;
    var bandTop = h - ((setpoint + 0.2) / ALT_MAX) * h;
    var bandBot = h - ((setpoint - 0.2) / ALT_MAX) * h;
    ctx.fillStyle = holdTime > 0 ? 'rgba(52, 211, 153, 0.22)' : 'rgba(52, 211, 153, 0.10)';
    ctx.fillRect(0, bandTop, w, Math.max(4, bandBot - bandTop));

    // Draggable setpoint line
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(0, spY);
    ctx.lineTo(w, spY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Target badge (right on desktop, compact right on mobile)
    var badgeW = w < 420 ? 84 : 110;
    var badgeText = w < 420 ? ('SP ' + setpoint.toFixed(1) + ' m') : ('TARGET ' + setpoint.toFixed(1) + ' m');
    ctx.fillStyle = '#f87171';
    ctx.fillRect(w - badgeW - 8, spY - 17, badgeW, 15);
    ctx.fillStyle = '#0b1620';
    ctx.font = '800 9.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(badgeText, w - badgeW - 2, spY - 6);

    // Drone position
    var dx = w * 0.5;
    var dy = h - (altitude / ALT_MAX) * h;
    var thrustRatio = lastThrust / MAX_THRUST;

    // Error bracket linking altitude to target (offset label away from dashed target line)
    var err = setpoint - altitude;
    if (Math.abs(err) > 0.08) {
      var bx = dx + (w < 420 ? 48 : 68);
      var errColor = Math.abs(err) <= 0.2 ? '#34d399' : (err > 0 ? '#fbbf24' : '#fb7185');
      ctx.strokeStyle = errColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 5, spY); ctx.lineTo(bx + 5, spY);
      ctx.moveTo(bx, spY); ctx.lineTo(bx, dy);
      ctx.moveTo(bx - 5, dy); ctx.lineTo(bx + 5, dy);
      ctx.stroke();
      ctx.fillStyle = errColor;
      ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
      var errLabelY = Math.abs(spY - dy) < 18
        ? (err > 0 ? dy + 13 : dy - 7)
        : (spY + dy) * 0.5 + 4;
      ctx.fillText('e=' + signed(err, 2) + 'm', bx + 8, errLabelY);
    }

    // Velocity arrow on the left of drone
    if (Math.abs(velocity) > 0.15) {
      var vx = dx - 68;
      var vyLen = Math.max(-55, Math.min(55, -velocity * 14));
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(vx, dy);
      ctx.lineTo(vx, dy + vyLen);
      ctx.stroke();
      var tip = dy + vyLen;
      var dir = vyLen > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(vx - 5, tip - dir * 6);
      ctx.lineTo(vx, tip);
      ctx.lineTo(vx + 5, tip - dir * 6);
      ctx.stroke();
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 9.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('v=' + signed(velocity, 1), vx - 46, dy + vyLen * 0.5 + 3);
    }

    // Gust streaks overlay
    if (gustFlash > 0) {
      ctx.strokeStyle = 'rgba(251, 146, 60, ' + (gustFlash * 0.85) + ')';
      ctx.lineWidth = 2;
      for (var g = 0; g < 6; g++) {
        var gx = w * (0.2 + g * 0.12);
        var gy0 = gustFlashDir < 0 ? 18 + (1 - gustFlash) * 45 : h - 18 - (1 - gustFlash) * 45;
        ctx.beginPath();
        ctx.moveTo(gx, gy0);
        ctx.lineTo(gx, gy0 - gustFlashDir * 28);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(251, 146, 60, ' + gustFlash + ')';
      ctx.font = '800 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(gustFlashDir < 0 ? '▼ DOWNWARD GUST' : '▲ UPDRAFT', 14, 24);
    }

    // Trap clamp bracket if held down
    if (holdDownTimer > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(dx - 46, dy - 22, 92, 34);
      ctx.fillStyle = '#fca5a5';
      ctx.font = '800 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('TRAPPED ' + holdDownTimer.toFixed(1) + 's', dx - 38, dy - 28);
    }

    // Thrust downwash glow
    var isSat = lastRawOutput > MAX_THRUST + 0.01;
    ctx.fillStyle = isSat
      ? 'rgba(251, 146, 60, ' + (0.30 + thrustRatio * 0.35) + ')'
      : 'rgba(56, 189, 248, ' + (0.12 + thrustRatio * 0.32) + ')';
    ctx.beginPath();
    ctx.ellipse(dx, dy + 14 + thrustRatio * 10, 26 + thrustRatio * 8, 6 + thrustRatio * 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Drone body
    ctx.save();
    ctx.translate(dx, dy);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -6); ctx.lineTo(28, -6);
    ctx.moveTo(-28, -6); ctx.lineTo(-34, -12);
    ctx.moveTo(28, -6); ctx.lineTo(34, -12);
    ctx.stroke();

    // Payload crate visual when mass > 1.2
    if (mass > 1.2) {
      var cw = 12 + Math.min(10, (mass - 1) * 5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-cw / 2, 5, cw, 9);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1;
      ctx.strokeRect(-cw / 2, 5, cw, 9);
    }

    ctx.fillStyle = holdTime >= 3 ? '#34d399' : '#e2e8f0';
    ctx.fillRect(-15, -5, 30, 10);
    // Little status LED
    ctx.fillStyle = holdTime >= 3 ? '#052e16' : (isSat ? '#f97316' : '#0284c7');
    ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();

    // Rotors
    if (!paused) propAngle += 0.25 + thrustRatio * 1.6;
    [-34, 34].forEach(function (px) {
      ctx.save();
      ctx.translate(px, -12);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.lineWidth = 2.2;
      var blade = 10 + Math.sin(propAngle) * 3;
      ctx.beginPath();
      ctx.moveTo(-blade, 0); ctx.lineTo(blade, 0);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    // Noisy sensor ghost dot
    if (noiseAmp > 0) {
      var my = h - (measuredAlt / ALT_MAX) * h;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.beginPath();
      ctx.arc(dx, my, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Time badge top-right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(w - 78, 8, 70, 19);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('t=' + elapsed.toFixed(1) + 's', w - 70, 21);
  }

  // ── Draw Oscilloscope Response Graph ──
  function drawGraph() {
    var w = graphDims.width, h = graphDims.height;
    if (!w || !h) return;

    var padL = 34, padR = 10, padT = 10, padB = 20;
    var plotW = Math.max(10, w - padL - padR);
    var plotH = Math.max(10, h - padT - padB);

    gctx.fillStyle = '#0b1620';
    gctx.fillRect(0, 0, w, h);

    var now = history.length ? history[history.length - 1].t : 0;
    var tMin = now < WINDOW_SEC ? 0 : now - WINDOW_SEC;
    var tMax = tMin + WINDOW_SEC;
    function xFor(t) { return padL + ((t - tMin) / WINDOW_SEC) * plotW; }
    function yFor(v) { return padT + plotH - (v / ALT_MAX) * plotH; }

    // Gridlines (meters)
    gctx.font = '600 9.5px "JetBrains Mono", ui-monospace, monospace';
    for (var m = 0; m <= ALT_MAX; m += 2) {
      var gy = yFor(m);
      gctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      gctx.lineWidth = 1;
      gctx.beginPath(); gctx.moveTo(padL, gy); gctx.lineTo(w - padR, gy); gctx.stroke();
      gctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
      gctx.fillText(m + 'm', 4, gy + 3);
    }

    // Time gridlines (2 s intervals)
    var firstTick = Math.ceil(tMin / 2) * 2;
    for (var tk = firstTick; tk <= tMax; tk += 2) {
      var tx = xFor(tk);
      gctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
      gctx.beginPath(); gctx.moveTo(tx, padT); gctx.lineTo(tx, padT + plotH); gctx.stroke();
      gctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      gctx.fillText(tk.toFixed(0) + 's', tx - 7, h - 5);
    }

    // Tolerance band around current setpoint
    gctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
    gctx.fillRect(padL, yFor(setpoint + 0.2), plotW, Math.max(3, yFor(setpoint - 0.2) - yFor(setpoint + 0.2)));

    // Reference trace (dashed)
    if (refTrace && refTrace.points.length >= 2) {
      gctx.save();
      gctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
      gctx.lineWidth = 1.6;
      gctx.setLineDash([5, 4]);
      gctx.beginPath();
      refTrace.points.forEach(function (p, i) {
        var rx = padL + (p.dt / WINDOW_SEC) * plotW;
        var ry = yFor(p.alt);
        if (i === 0) gctx.moveTo(rx, ry); else gctx.lineTo(rx, ry);
      });
      gctx.stroke();
      gctx.restore();
    }

    // Event markers (gusts & target steps)
    events.forEach(function (ev) {
      if (ev.t < tMin || ev.t > tMax) return;
      var ex = xFor(ev.t);
      gctx.save();
      gctx.strokeStyle = ev.kind === 'gust' ? 'rgba(251, 146, 60, 0.65)' : 'rgba(248, 113, 113, 0.45)';
      gctx.lineWidth = 1.2;
      gctx.setLineDash([3, 3]);
      gctx.beginPath(); gctx.moveTo(ex, padT); gctx.lineTo(ex, padT + plotH); gctx.stroke();
      gctx.restore();
      gctx.fillStyle = ev.kind === 'gust' ? '#fdba74' : '#fca5a5';
      gctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
      gctx.fillText(ev.label, ex + 3, padT + 9);
    });

    if (history.length >= 2) {
      // Shaded error gap
      gctx.beginPath();
      history.forEach(function (p, i) {
        var x = xFor(p.t), y = yFor(p.altitude);
        if (i === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
      });
      for (var i = history.length - 1; i >= 0; i--) {
        gctx.lineTo(xFor(history[i].t), yFor(history[i].setpoint));
      }
      gctx.closePath();
      gctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      gctx.fill();

      // Optional thrust trace (0-12 scaled to plot height)
      if (showThrustTrace) {
        gctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        gctx.lineWidth = 1.6;
        gctx.beginPath();
        history.forEach(function (p, i) {
          var x = xFor(p.t), y = padT + plotH - (p.thrust / MAX_THRUST) * plotH;
          if (i === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
        });
        gctx.stroke();
      }

      // Target line
      gctx.strokeStyle = '#f87171';
      gctx.lineWidth = 1.8;
      gctx.beginPath();
      history.forEach(function (p, i) {
        var x = xFor(p.t), y = yFor(p.setpoint);
        if (i === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
      });
      gctx.stroke();

      // Measured altitude trace
      gctx.strokeStyle = '#38bdf8';
      gctx.lineWidth = 2.2;
      gctx.beginPath();
      history.forEach(function (p, i) {
        var x = xFor(p.t), y = yFor(p.altitude);
        if (i === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
      });
      gctx.stroke();
    } else {
      // Static initial setpoint preview
      gctx.strokeStyle = '#f87171';
      gctx.lineWidth = 1.8;
      gctx.beginPath(); gctx.moveTo(padL, yFor(setpoint)); gctx.lineTo(w - padR, yFor(setpoint)); gctx.stroke();
    }

    // Hover crosshair probe
    if (probeTime !== null && history.length >= 2) {
      var nearest = history[0], bestD = Infinity;
      for (var k = 0; k < history.length; k++) {
        var d = Math.abs(history[k].t - probeTime);
        if (d < bestD) { bestD = d; nearest = history[k]; }
      }
      var px = xFor(nearest.t), py = yFor(nearest.altitude);
      gctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      gctx.lineWidth = 1;
      gctx.beginPath(); gctx.moveTo(px, padT); gctx.lineTo(px, padT + plotH); gctx.stroke();
      gctx.fillStyle = '#38bdf8';
      gctx.beginPath(); gctx.arc(px, py, 3.8, 0, Math.PI * 2); gctx.fill();
      probeReadout.textContent = 't=' + nearest.t.toFixed(1) + 's · Alt ' + nearest.altitude.toFixed(2) + ' · Err ' + signed(nearest.setpoint - nearest.altitude) + ' · U ' + nearest.thrust.toFixed(1);
    }
  }

  // ── Concept check quiz ──
  document.querySelectorAll('.ee-question').forEach(function (qEl) {
    var feedback = qEl.querySelector('.ee-q-feedback');
    var notes = {
      '0': {
        ok: 'Correct! D multiplies minus vertical velocity (−v). Rising fast makes D negative, braking the drone before it overshoots.',
        bad: 'Check what D measures: speed, not distance. P already pushes up because the drone is below target; D opposes the fast upward motion by subtracting thrust.'
      },
      '1': {
        ok: 'Exact! At rest, thrust = 1.5. Solving 2.0 × error = 1.5 gives error = +0.75 m, so altitude settles at 6.00 − 0.75 = 5.25 m.',
        bad: 'At rest, velocity = 0 and Ki = 0, so P alone must supply 1.5 units of thrust: error = 1.5 / 2.0 = 0.75 m below 6.0 m.'
      },
      '2': {
        ok: 'Right! That is integral windup. While trapped, the positive error keeps adding to ∫e·dt every millisecond, launching the drone far past setpoint once freed.',
        bad: 'Try it in Stress tests! Turn Anti-windup OFF, press Trap drone (2 s), and watch the green I bar shoot past +12 before launching the drone.'
      },
      '3': {
        ok: 'Spot on! Noise changes rapidly from reading to reading. Dividing a tiny 0.1 m jump by 0.02 s looks like a 5 m/s velocity spike, hammering the motor.',
        bad: 'Test Sensor noise = 0.15 m in Stress tests with Kd = 2.0 — the noisy altitude gets differentiated into huge thrust spikes!'
      }
    };
    var qid = qEl.dataset.q;
    qEl.querySelectorAll('.ee-option').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var right = btn.dataset.correct === 'true';
        qEl.querySelectorAll('.ee-option').forEach(function (o) {
          o.classList.remove('is-right', 'is-wrong');
          o.setAttribute('aria-pressed', String(o === btn));
        });
        btn.classList.add(right ? 'is-right' : 'is-wrong');
        feedback.textContent = right ? notes[qid].ok : notes[qid].bad;
        feedback.className = 'ee-q-feedback ' + (right ? 'is-right' : 'is-wrong');
      });
    });
  });

  // ── Evidence log with localStorage + auto-stamp + copy ──
  var NOTES_KEY = 'pid-control-notes-v1';
  var trialNotesEl = document.getElementById('trialNotes');
  var explainNotesEl = document.getElementById('explainNotes');
  var notesStatusEl = document.getElementById('notesStatus');

  try {
    var saved = JSON.parse(localStorage.getItem(NOTES_KEY) || 'null');
    if (saved) {
      trialNotesEl.value = saved.trials || '';
      explainNotesEl.value = saved.explain || '';
    }
  } catch (_) {}

  function persistNotes() {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify({
        trials: trialNotesEl.value,
        explain: explainNotesEl.value
      }));
    } catch (_) {}
  }
  trialNotesEl.addEventListener('input', persistNotes);
  explainNotesEl.addEventListener('input', persistNotes);

  document.getElementById('stampRunBtn').addEventListener('click', function () {
    var line = 'Run (' + gainsSummary() +
      ' | Target ' + setpoint.toFixed(1) + ' m, Mass ' + mass.toFixed(1) + '×, Noise ' + noiseAmp.toFixed(2) + ' m, AW ' + (antiWindup ? 'ON' : 'OFF') + '): ' +
      'Alt ' + altitude.toFixed(2) + ' m, Err ' + signed(setpoint - altitude) + ' m, Peak OS ' + peakOvershoot.toFixed(2) + ' m' +
      (gustRecoveryTime !== null ? ', Gust rec ' + gustRecoveryTime.toFixed(1) + ' s' : '') +
      ' | Notes: ';
    trialNotesEl.value = (trialNotesEl.value ? trialNotesEl.value.trimEnd() + '\n' : '') + line;
    persistNotes();
    notesStatusEl.textContent = 'Run stamped.';
    trialNotesEl.focus();
  });

  document.getElementById('copyNotesBtn').addEventListener('click', function () {
    var text = 'PID Control Evidence Log\n' + trialNotesEl.value + '\n\nExit Explanation\n' + explainNotesEl.value;
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    notesStatusEl.textContent = 'Copied to clipboard!';
    setTimeout(function () { notesStatusEl.textContent = ''; }, 1800);
  });

  document.getElementById('clearNotesBtn').addEventListener('click', function () {
    trialNotesEl.value = '';
    explainNotesEl.value = '';
    try { localStorage.removeItem(NOTES_KEY); } catch (_) {}
    notesStatusEl.textContent = 'Cleared.';
    setTimeout(function () { notesStatusEl.textContent = ''; }, 1500);
  });

  // ── Main Sim Loop ──
  function frame(frameDt) {
    if (!paused) {
      var scaled = Math.min(0.05, frameDt) * (slowMo ? 0.5 : 1.0);
      // Substep at <= 0.02s for crisp, consistent physics
      var steps = Math.max(1, Math.ceil(scaled / 0.02));
      var subDt = scaled / steps;
      for (var i = 0; i < steps; i++) integratePhysics(subDt);
    }

    drawSim();
    drawGraph();

    uiClock += frameDt;
    if (uiClock >= 0.08) {
      uiClock = 0;
      renderReadouts();
      updateCoach();
      if (!tabPanes.code.hidden) renderArduinoCode();
    }
  }

  // Initial render before loop ticks
  history = [{ t: 0, setpoint: setpoint, altitude: altitude, thrust: 0 }];
  renderReadouts();
  drawSim();
  drawGraph();
  updateCoach();

  SimKit.loop(frame, { el: SimKit.stage('#pidCanvas', '#pidGraph') });
}());
