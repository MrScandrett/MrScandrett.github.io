/* CompressionRider — Listening-first "Manual Volume Rider" starter mode for Audio Compression.
 * Lets students manually ride the volume of the exact 4-phrase uneven singer
 * (quiet → loud belt → quiet → loud belt), see their loudness stay in the green
 * target zone, score their smoothness, and jump straight into the auto compressor.
 */
(function () {
  'use strict';

  var workbench = document.getElementById('compressor-workbench');
  var riderPanel = document.getElementById('cmp-mode-rider');
  var autoPanel = document.getElementById('cmp-mode-auto');
  var canvas = document.getElementById('rider-canvas');
  var fader = document.getElementById('rider-fader');
  var faderOut = document.getElementById('rider-fader-out');
  var playBtn = document.getElementById('rider-play');
  var rawBtn = document.getElementById('rider-raw');
  var autoCta = document.getElementById('rider-to-auto');
  var resetBtn = document.getElementById('rider-reset');
  var statusEl = document.getElementById('rider-status');
  var scoreEl = document.getElementById('rider-score');
  var zoneEl = document.getElementById('rider-zone');
  var modeTabs = Array.prototype.slice.call(workbench ? workbench.querySelectorAll('[data-cmp-mode-tab]') : []);
  var unlockChip = document.getElementById('cmp-unlock-engineer');

  if (!workbench || !riderPanel || !autoPanel || !canvas) return;

  var SR = 44100, DUR = 4.0, TAU = Math.PI * 2;
  var PHRASES = [
    { t0: 0.05, t1: 0.90, f: 220, db: -24, label: 'quiet' },
    { t0: 1.00, t1: 1.90, f: 262, db: -4,  label: 'LOUD!' },
    { t0: 2.00, t1: 2.90, f: 196, db: -19, label: 'quiet' },
    { t0: 3.00, t1: 3.90, f: 247, db: -2,  label: 'BELT!' }
  ];
  var TARGET_MIN = -17, TARGET_MAX = -7;
  var MIN_DB = -36, MAX_DB = 2;
  var SAMPLES = 160;

  var origLevels = new Float32Array(SAMPLES);
  var handOut = new Float32Array(SAMPLES);
  var handTouched = new Uint8Array(SAMPLES);

  function db2a(d) { return Math.pow(10, d / 20); }

  // Precompute the exact phrase envelope in dB so visuals match the Web Audio singer
  for (var i = 0; i < SAMPLES; i++) {
    var sec = (i / (SAMPLES - 1)) * DUR;
    var lv = -40;
    for (var p = 0; p < PHRASES.length; p++) {
      var ph = PHRASES[p];
      if (sec >= ph.t0 && sec <= ph.t1) {
        var u = sec - ph.t0, len = ph.t1 - ph.t0;
        var env = Math.min(1, u / 0.05) * Math.min(1, (len - u) / 0.1) * (0.88 + 0.12 * Math.sin(TAU * 1.7 * u));
        lv = ph.db + 20 * Math.log10(Math.max(0.05, env));
        break;
      }
    }
    origLevels[i] = lv;
    handOut[i] = lv;
  }

  /* ── Web Audio Singer Synthesis ──────────────────────────────────────── */
  var ac = null, srcNode = null, rideGain = null, vocalBuf = null;
  var playingMode = null; // 'ride' | 'raw' | null
  var playStart = 0, playHead = 0, rafId = null;

  function ensureAC() {
    if (!ac) {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ac = new Ctor();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function getVocalBuffer(ctx) {
    if (vocalBuf) return vocalBuf;
    var len = Math.floor(SR * DUR);
    var buf = ctx.createBuffer(1, len, SR);
    var d = buf.getChannelData(0);
    PHRASES.forEach(function (ph) {
      var a = db2a(ph.db), s0 = Math.floor(ph.t0 * SR), s1 = Math.floor(ph.t1 * SR), phase = 0;
      for (var n = s0; n < s1 && n < len; n++) {
        var u = (n - s0) / SR, pLen = ph.t1 - ph.t0;
        var env = Math.min(1, u / 0.05) * Math.min(1, (pLen - u) / 0.1) * (0.88 + 0.12 * Math.sin(TAU * 1.7 * u));
        phase += TAU * ph.f * (1 + 0.008 * Math.sin(TAU * 5.5 * u)) / SR;
        var v = 0;
        for (var h = 1; h <= 8; h++) v += (Math.sin(phase * h) / h) * (h === 2 || h === 3 ? 1.5 : 1);
        d[n] += v * 0.42 * a * env;
      }
    });
    vocalBuf = buf;
    return buf;
  }

  function currentFaderDb() {
    return fader ? parseFloat(fader.value) : 0;
  }

  function stopAudio() {
    if (srcNode) {
      try { srcNode.onended = null; srcNode.stop(); srcNode.disconnect(); } catch (e) { /* ok */ }
      srcNode = null;
    }
    if (rideGain) {
      try { rideGain.disconnect(); } catch (e) { /* ok */ }
      rideGain = null;
    }
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    playingMode = null;
    syncButtons();
  }

  function startAudio(mode) {
    if (playingMode === mode) { stopAudio(); return; }
    stopAudio();
    var ctx = ensureAC();
    if (!ctx) return;

    // Fresh trace when starting a manual ride
    if (mode === 'ride') {
      handTouched.fill(0);
      for (var k = 0; k < SAMPLES; k++) handOut[k] = origLevels[k];
    }

    var src = ctx.createBufferSource();
    src.buffer = getVocalBuffer(ctx);
    var g = ctx.createGain();
    var initialGain = mode === 'ride' ? db2a(currentFaderDb()) : 1.0;
    g.gain.value = Math.min(4.0, initialGain);
    src.connect(g);
    g.connect(ctx.destination);
    srcNode = src;
    rideGain = g;
    playingMode = mode;
    playStart = ctx.currentTime;
    playHead = 0;

    src.onended = function () {
      if (playingMode === mode) {
        stopAudio();
        playHead = DUR;
        if (mode === 'ride') summarizeScore();
        draw();
      }
    };
    src.start();
    syncButtons();
    tick();
  }

  function computeSmoothness() {
    var total = 0, good = 0, active = 0;
    for (var i = 0; i < SAMPLES; i++) {
      if (origLevels[i] < -32) continue;
      active++;
      if (!handTouched[i]) continue;
      total++;
      if (handOut[i] >= TARGET_MIN && handOut[i] <= TARGET_MAX) good++;
    }
    if (total === 0) return { pct: null, touched: false };
    return { pct: Math.round((good / Math.max(1, total)) * 100), touched: true, progress: total / Math.max(1, active) };
  }

  function summarizeScore() {
    var s = computeSmoothness();
    if (!s.touched || !statusEl) return;
    if (s.pct >= 75) {
      statusEl.textContent = 'Awesome ride! You kept ' + s.pct + '% of the singing in the green zone — a compressor automates that exact hand movement in milliseconds.';
    } else if (s.pct >= 45) {
      statusEl.textContent = 'Nice try (' + s.pct + '% in the green zone). Turn UP on the quiet lines and pull DOWN on the loud belts — or let the compressor do it for you!';
    } else {
      statusEl.textContent = 'Score: ' + s.pct + '% in the green zone. It is hard to ride fast enough by hand! Try again, or switch to the compressor to automate it.';
    }
  }

  function tick() {
    if (!playingMode || !ac) return;
    playHead = Math.min(DUR, ac.currentTime - playStart);
    var idx = Math.min(SAMPLES - 1, Math.max(0, Math.floor((playHead / DUR) * (SAMPLES - 1))));
    if (playingMode === 'ride') {
      var gainDb = currentFaderDb();
      if (rideGain) rideGain.gain.setTargetAtTime(Math.min(4.0, db2a(gainDb)), ac.currentTime, 0.015);
      // Fill from previous frame gently so fast motion never skips samples
      handOut[idx] = origLevels[idx] + gainDb;
      handTouched[idx] = 1;
      if (idx > 0 && !handTouched[idx - 1]) {
        handOut[idx - 1] = origLevels[idx - 1] + gainDb;
        handTouched[idx - 1] = 1;
      }
      var liveLv = handOut[idx];
      if (origLevels[idx] < -32) {
        if (zoneEl) { zoneEl.textContent = 'Breath'; zoneEl.dataset.state = 'idle'; }
      } else if (liveLv > TARGET_MAX) {
        if (zoneEl) { zoneEl.textContent = 'Too loud!'; zoneEl.dataset.state = 'hot'; }
      } else if (liveLv < TARGET_MIN) {
        if (zoneEl) { zoneEl.textContent = 'Too quiet'; zoneEl.dataset.state = 'low'; }
      } else {
        if (zoneEl) { zoneEl.textContent = 'Just right!'; zoneEl.dataset.state = 'good'; }
      }
      var sm = computeSmoothness();
      if (scoreEl) scoreEl.textContent = sm.pct != null ? sm.pct + '%' : '—';
    }
    draw();
    if (playHead < DUR) rafId = requestAnimationFrame(tick);
  }

  function syncButtons() {
    if (playBtn) {
      var on = playingMode === 'ride';
      playBtn.setAttribute('aria-pressed', String(on));
      playBtn.textContent = on ? '⏹ Stop ride' : '▶ Sing & ride!';
    }
    if (rawBtn) {
      var onR = playingMode === 'raw';
      rawBtn.setAttribute('aria-pressed', String(onR));
      rawBtn.textContent = onR ? '⏹ Stop original' : '👂 Hear uneven';
    }
    if (faderOut) {
      var v = currentFaderDb();
      faderOut.textContent = (v > 0 ? '+' : '') + v.toFixed(1) + ' dB';
    }
  }

  /* ── Canvas Drawing ─────────────────────────────────────────────────── */
  function fitCanvas() {
    var host = canvas.parentElement;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(240, Math.round((host && host.clientWidth) || 560));
    var h = Math.max(190, Math.round((host && host.clientHeight) || 245));
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
      canvas.style.height = h + 'px';
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function dbToY(db, top, h) {
    var clamped = Math.max(MIN_DB, Math.min(MAX_DB, db));
    var frac = (clamped - MIN_DB) / (MAX_DB - MIN_DB);
    return top + h * (1 - frac);
  }

  function draw() {
    var f = fitCanvas(), ctx = f.ctx, W = f.w, H = f.h;
    var padL = 44, padR = 14, padT = 24, padB = 26;
    var plotW = Math.max(100, W - padL - padR);
    var plotH = Math.max(80, H - padT - padB);

    ctx.fillStyle = '#070d12';
    ctx.fillRect(0, 0, W, H);

    // Green target safe zone
    var yTop = dbToY(TARGET_MAX, padT, plotH);
    var yBot = dbToY(TARGET_MIN, padT, plotH);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
    ctx.fillRect(padL, yTop, plotW, yBot - yTop);
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.42)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, yTop); ctx.lineTo(padL + plotW, yTop);
    ctx.moveTo(padL, yBot); ctx.lineTo(padL + plotW, yBot);
    ctx.stroke();
    ctx.setLineDash([]);

    // Too loud hint label
    ctx.fillStyle = 'rgba(255, 118, 108, 0.72)';
    ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.fillText('TOO LOUD', padL + 6, Math.max(padT + 9, yTop - 6));
    ctx.fillStyle = 'rgba(134, 239, 172, 0.85)';
    ctx.fillText('JUST RIGHT (TARGET)', padL + 6, (yTop + yBot) / 2 + 3);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.fillText('TOO QUIET', padL + 6, Math.min(padT + plotH - 6, yBot + 12));

    // Y-axis dB labels
    ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.textAlign = 'right';
    [0, -10, -20, -30].forEach(function (db) {
      var y = dbToY(db, padT, plotH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      ctx.fillText(db + ' dB', padL - 6, y + 3);
    });
    ctx.textAlign = 'left';

    // Phrase labels
    ctx.textAlign = 'center';
    PHRASES.forEach(function (ph) {
      var midX = padL + (((ph.t0 + ph.t1) / 2) / DUR) * plotW;
      ctx.fillStyle = ph.db > -10 ? '#ff766c' : '#94a3b8';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillText(ph.label, midX, padT - 9);
    });
    ctx.textAlign = 'left';

    // Original uneven singer line (dashed gray)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (var i = 0; i < SAMPLES; i++) {
      var x = padL + (i / (SAMPLES - 1)) * plotW;
      var y = dbToY(origLevels[i], padT, plotH);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Student's ridden curve (cyan, turns coral when above safe ceiling)
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var hasAny = false;
    for (var j = 1; j < SAMPLES; j++) {
      if (!handTouched[j] || !handTouched[j - 1]) continue;
      hasAny = true;
      var x0 = padL + ((j - 1) / (SAMPLES - 1)) * plotW;
      var y0 = dbToY(handOut[j - 1], padT, plotH);
      var x1 = padL + (j / (SAMPLES - 1)) * plotW;
      var y1 = dbToY(handOut[j], padT, plotH);
      ctx.strokeStyle = handOut[j] > TARGET_MAX ? '#ff766c' : (handOut[j] < TARGET_MIN && origLevels[j] > -30 ? '#f0b448' : '#59c8d8');
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Playhead
    if (playingMode || (playHead > 0 && playHead < DUR)) {
      var px = padL + (playHead / DUR) * plotW;
      ctx.strokeStyle = '#f0b448';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, padT + plotH);
      ctx.stroke();
    }

    // Footer time axis
    ctx.fillStyle = 'rgba(203, 213, 225, 0.58)';
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (var s = 0; s <= 4; s++) {
      ctx.fillText(s + 's', padL + (s / 4) * plotW, H - 8);
    }
    ctx.textAlign = 'left';

    if (!hasAny && !playingMode && W >= 400) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press "Sing & ride!" and move Your Hand fader to stay green', padL + plotW / 2, H - 24);
      ctx.textAlign = 'left';
    }
  }

  /* ── Mode tabs & LessonLevels progressive reveal ────────────────────── */
  var currentMode = 'rider';
  var CMP_LEVEL_MODES = {
    discover: ['rider'],
    explore: ['rider', 'auto'],
    understand: ['rider', 'auto'],
    engineer: ['rider', 'auto']
  };

  function setMode(mode) {
    if (mode !== 'rider' && mode !== 'auto') return;
    if (mode !== 'rider') stopAudio();
    currentMode = mode;
    workbench.setAttribute('data-cmp-mode', mode);
    riderPanel.hidden = mode !== 'rider';
    autoPanel.hidden = mode !== 'auto';
    modeTabs.forEach(function (t) {
      var on = t.getAttribute('data-cmp-mode-tab') === mode;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (mode === 'rider') {
      requestAnimationFrame(draw);
    } else {
      window.dispatchEvent(new Event('resize'));
    }
  }

  function applyCmpLevel(lvl) {
    var allowed = CMP_LEVEL_MODES[lvl] || CMP_LEVEL_MODES.understand;
    modeTabs.forEach(function (t) {
      t.hidden = allowed.indexOf(t.getAttribute('data-cmp-mode-tab')) === -1;
    });
    if (unlockChip) unlockChip.hidden = lvl === 'engineer';
    workbench.setAttribute('data-cmp-level', lvl);
    if (allowed.indexOf(currentMode) === -1) setMode(allowed[0]);
  }

  modeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      setMode(tab.getAttribute('data-cmp-mode-tab'));
    });
  });

  if (playBtn) playBtn.addEventListener('click', function () { startAudio('ride'); });
  if (rawBtn) rawBtn.addEventListener('click', function () { startAudio('raw'); });
  if (fader) fader.addEventListener('input', function () {
    syncButtons();
    if (playingMode === 'ride' && rideGain && ac) {
      rideGain.gain.setTargetAtTime(Math.min(4.0, db2a(currentFaderDb())), ac.currentTime, 0.015);
    }
  });
  if (resetBtn) resetBtn.addEventListener('click', function () {
    stopAudio();
    playHead = 0;
    if (fader) fader.value = '0';
    handTouched.fill(0);
    for (var k = 0; k < SAMPLES; k++) handOut[k] = origLevels[k];
    if (scoreEl) scoreEl.textContent = '—';
    if (zoneEl) { zoneEl.textContent = 'Ready'; zoneEl.dataset.state = 'idle'; }
    if (statusEl) statusEl.textContent = 'Hit "Sing & ride!" — push the fader UP on quiet parts, and pull DOWN fast on LOUD parts!';
    syncButtons();
    draw();
  });
  if (autoCta) autoCta.addEventListener('click', function () {
    var srcSel = document.getElementById('source');
    if (srcSel) {
      srcSel.value = 'vocal';
      srcSel.dispatchEvent(new Event('change'));
    }
    if (window.LessonLevels && window.LessonLevels.get() === 'discover') {
      window.LessonLevels.set('explore', { source: 'unlock' });
    }
    setMode('auto');
  });

  // Also allow dragging directly on the canvas to ride the volume intuitively!
  var dragging = false;
  function faderFromPointer(ev) {
    if (!fader) return;
    var rect = canvas.getBoundingClientRect();
    var frac = 1 - Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, rect.height)));
    var min = parseFloat(fader.min), max = parseFloat(fader.max);
    fader.value = (min + frac * (max - min)).toFixed(1);
    fader.dispatchEvent(new Event('input'));
  }
  canvas.addEventListener('pointerdown', function (ev) {
    dragging = true;
    canvas.setPointerCapture(ev.pointerId);
    faderFromPointer(ev);
  });
  canvas.addEventListener('pointermove', function (ev) { if (dragging) faderFromPointer(ev); });
  canvas.addEventListener('pointerup', function () { dragging = false; });
  canvas.addEventListener('pointercancel', function () { dragging = false; });

  document.addEventListener('lesson-level-change', function (ev) {
    var lvl = ev.detail && ev.detail.level;
    if (lvl) applyCmpLevel(lvl);
  });
  window.addEventListener('resize', function () { if (currentMode === 'rider') draw(); });
  window.addEventListener('pagehide', stopAudio);

  syncButtons();
  var initLvl = (window.LessonLevels && document.querySelector('[data-llv-ready="1"]'))
    ? window.LessonLevels.get()
    : 'understand';
  applyCmpLevel(initLvl);
  setMode('rider');
})();
