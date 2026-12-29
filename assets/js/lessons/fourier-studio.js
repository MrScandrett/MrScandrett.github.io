/* Fourier Studio — First-View 4-Mode Interactive Creation Workspace
 * Modes:
 *   1. epicycles2d : Draw any closed shape (or load presets) -> 2D Complex DFT -> Epicycle chain
 *   2. winding     : Visual Fourier Transform — wind g(t) around the complex plane & track center of mass
 *   3. heat        : Fourier's 1807 Heat Equation — paint temperatures and watch modes decay as exp(-α n² t)
 *   4. synth       : 12-harmonic interactive fader bank + Phase Scramble (Ohm's Acoustic Law)
 */
(function () {
  'use strict';
  if (typeof FourierKit === 'undefined') return;

  var studio = document.getElementById('fourier-studio');
  var canvas = document.getElementById('studio-canvas');
  var canvasBox = document.getElementById('studio-canvas-box');
  if (!studio || !canvas || !canvasBox) return;

  var hintEl = document.getElementById('studio-canvas-hint');
  var summaryEl = document.getElementById('studio-summary');
  var tabs = Array.prototype.slice.call(studio.querySelectorAll('[data-studio-tab]'));
  var panels = Array.prototype.slice.call(studio.querySelectorAll('[data-studio-panel]'));

  var tel = [
    { lbl: document.getElementById('studio-tel-1-lbl'), val: document.getElementById('studio-tel-1-val') },
    { lbl: document.getElementById('studio-tel-2-lbl'), val: document.getElementById('studio-tel-2-val') },
    { lbl: document.getElementById('studio-tel-3-lbl'), val: document.getElementById('studio-tel-3-val') },
    { lbl: document.getElementById('studio-tel-4-lbl'), val: document.getElementById('studio-tel-4-val') }
  ];

  var NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  function noteName(hz) {
    if (hz < 20) return '—';
    var midi = Math.round(69 + 12 * Math.log2(hz / 440));
    return NOTES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  }

  function setTel(items) {
    for (var i = 0; i < 4; i++) {
      if (tel[i].lbl) tel[i].lbl.textContent = items[i][0];
      if (tel[i].val) tel[i].val.textContent = items[i][1];
    }
  }

  function fitStudioCanvas() {
    var cssH = Math.max(220, Math.round(canvasBox.clientHeight || 340));
    return FourierKit.fit(canvas, cssH);
  }

  /* ── Shared Studio Web Audio ───────────────────────────── */
  var studioOsc = null, studioGain = null, studioOscList = [];
  var audioMode = null; // 'threewaves' | 'target' | 'epicycles2d' | 'winding' | 'synth' | null

  function stopStudioAudio() {
    if (studioOscList.length) {
      studioOscList.forEach(function (item) {
        try {
          var ac = FourierKit.audio();
          item.g.gain.cancelScheduledValues(0);
          item.g.gain.setTargetAtTime(0, ac.currentTime, 0.02);
          item.o.stop(ac.currentTime + 0.14);
        } catch (e) { /* already stopped */ }
      });
      studioOscList = [];
    }
    if (studioOsc) {
      try {
        var ac2 = FourierKit.audio();
        studioGain.gain.cancelScheduledValues(0);
        studioGain.gain.setTargetAtTime(0, ac2.currentTime, 0.02);
        studioOsc.stop(ac2.currentTime + 0.14);
      } catch (e) { /* already stopped */ }
      studioOsc = null;
      studioGain = null;
    }
    audioMode = null;
    updateAudioButtons();
    FourierKit.release('studio');
  }

  function updateAudioButtons() {
    var twBtn = document.getElementById('tw-sound');
    var twTargetBtn = document.getElementById('tw-hear-target');
    var epiBtn = document.getElementById('epi-sound');
    var windBtn = document.getElementById('wind-sound');
    var synthBtn = document.getElementById('synth-play');
    if (twBtn) {
      var on0 = audioMode === 'threewaves';
      twBtn.setAttribute('aria-pressed', String(on0));
      twBtn.textContent = on0 ? '⏹ Stop sound' : '🔊 Hear my sound';
    }
    if (twTargetBtn) {
      var onT = audioMode === 'target';
      twTargetBtn.setAttribute('aria-pressed', String(onT));
      twTargetBtn.textContent = onT ? '⏹ Stop target' : '👂 Hear target';
    }
    if (epiBtn) {
      var on1 = audioMode === 'epicycles2d';
      epiBtn.setAttribute('aria-pressed', String(on1));
      epiBtn.textContent = on1 ? '⏹ Stop chord' : '🔊 Hear chord';
    }
    if (windBtn) {
      var on2 = audioMode === 'winding';
      windBtn.setAttribute('aria-pressed', String(on2));
      windBtn.textContent = on2 ? '⏹ Stop tone' : '🔊 Hear signal';
    }
    if (synthBtn) {
      var on3 = audioMode === 'synth';
      synthBtn.setAttribute('aria-pressed', String(on3));
      synthBtn.textContent = on3 ? '⏹ Stop synth' : '🔊 Play synth';
    }
  }

  /* ══════════════════════════════════════════════════════
     MODE 0: THREE SIMPLE WAVES (INTUITIVE STARTER)
     Build a sound from just 3 pure sine waves: Low, Middle, High.
  ══════════════════════════════════════════════════════ */
  var threewaves = (function () {
    var sliders = [
      document.getElementById('tw-w1'),
      document.getElementById('tw-w2'),
      document.getElementById('tw-w3')
    ];
    var outs = [
      document.getElementById('tw-w1-val'),
      document.getElementById('tw-w2-val'),
      document.getElementById('tw-w3-val')
    ];
    var presetBtns = Array.prototype.slice.call(studio.querySelectorAll('[data-tw-preset]'));
    var soundBtn = document.getElementById('tw-sound');
    var playBtn = document.getElementById('tw-animate');
    var matchBtn = document.getElementById('tw-match');
    var hearTargetBtn = document.getElementById('tw-hear-target');
    var resetBtn = document.getElementById('tw-reset');
    var matchNote = document.getElementById('tw-match-note');
    var predictBtns = Array.prototype.slice.call(studio.querySelectorAll('[data-tw-answer]'));
    var predictNote = document.getElementById('tw-predict-note');
    var toSynthBtn = document.getElementById('tw-to-synth');

    var PRESETS = {
      hum:    [1.0, 0.0, 0.0],
      flute:  [1.0, 0.25, 0.08],
      organ:  [0.9, 0.65, 0.35],
      hollow: [1.0, 0.0, 0.55],
      buzzy:  [0.55, 0.75, 0.9]
    };
    var CHALLENGES = [
      [1.0, 0.0, 0.6],
      [0.8, 0.6, 0.0],
      [0.5, 0.9, 0.3],
      [1.0, 0.3, 0.9],
      [0.2, 0.8, 0.8]
    ];
    var COLORS = ['#38bdf8', '#34d399', '#c084fc'];
    var NAMES = ['Low (1×)', 'Middle (2×)', 'High (3×)'];
    var BASE_HZ = 220;

    var phase = 0;
    var playing = !FourierKit.reduced;
    var target = null; // [a1, a2, a3] when mystery match is active
    var challengeIdx = -1;
    var draggingLane = -1;

    function amps() {
      return sliders.map(function (s, i) {
        return s ? parseInt(s.value, 10) / 100 : (i === 0 ? 1 : 0);
      });
    }

    function setAmps(vals) {
      vals.forEach(function (v, i) {
        if (sliders[i]) sliders[i].value = String(Math.round(Math.max(0, Math.min(1, v)) * 100));
      });
      syncGains();
      syncUI();
    }

    function soundFeel(a) {
      var active = a.filter(function (v) { return v > 0.05; }).length;
      if (active === 0) return 'Silent';
      if (a[0] > 0.6 && a[1] < 0.15 && a[2] < 0.15) return 'Pure hum';
      if (a[0] > 0.5 && a[1] < 0.1 && a[2] >= 0.35) return 'Hollow';
      if (a[2] >= a[0] && a[2] > 0.4) return 'Bright & buzzy';
      if (a[1] > 0.45 && a[2] < 0.3) return 'Round & warm';
      return 'Blended tone';
    }

    function matchError(a) {
      if (!target) return null;
      var diff = 0;
      for (var i = 0; i < 3; i++) diff += Math.abs(a[i] - target[i]);
      return diff / 3;
    }

    function startTrio(vals, modeName) {
      var ac = FourierKit.audio();
      if (!ac) return;
      stopStudioAudio();
      FourierKit.claim('studio', stopStudioAudio);
      audioMode = modeName;
      for (var i = 0; i < 3; i++) {
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = 'sine';
        o.frequency.value = BASE_HZ * (i + 1);
        g.gain.value = 0;
        o.connect(g);
        g.connect(ac.destination);
        o.start();
        var level = 0.085 * vals[i] / (1 + i * 0.25);
        g.gain.setTargetAtTime(level, ac.currentTime, 0.03);
        studioOscList.push({ o: o, g: g });
      }
      updateAudioButtons();
    }

    function syncGains() {
      if (!studioOscList.length) return;
      var ac = FourierKit.audio();
      if (!ac) return;
      var vals = audioMode === 'target' && target ? target : (audioMode === 'threewaves' ? amps() : null);
      if (!vals) return;
      for (var i = 0; i < 3 && i < studioOscList.length; i++) {
        var level = 0.085 * vals[i] / (1 + i * 0.25);
        studioOscList[i].g.gain.setTargetAtTime(level, ac.currentTime, 0.03);
      }
    }

    function syncUI() {
      var a = amps();
      a.forEach(function (v, i) {
        if (outs[i]) outs[i].textContent = Math.round(v * 100) + '%';
      });
      presetBtns.forEach(function (btn) {
        var p = PRESETS[btn.getAttribute('data-tw-preset')];
        if (!p) return;
        var close = Math.abs(a[0] - p[0]) < 0.04 && Math.abs(a[1] - p[1]) < 0.04 && Math.abs(a[2] - p[2]) < 0.04;
        btn.setAttribute('aria-pressed', String(close));
      });
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', String(playing));
        playBtn.textContent = playing ? '⏸ Freeze' : '▶ Move';
      }
      if (hearTargetBtn) hearTargetBtn.hidden = !target;
      if (matchBtn) {
        matchBtn.textContent = target ? '🎲 New mystery' : '🎯 Mystery match';
      }
      if (matchNote) {
        if (!target) {
          matchNote.hidden = true;
        } else {
          matchNote.hidden = false;
          var err = matchError(a);
          if (err < 0.08) {
            matchNote.textContent = 'Exact match! Your three waves build the mystery sound.';
            matchNote.classList.add('is-matched');
          } else {
            matchNote.textContent = 'Slide Low, Middle, and High until your orange wave hugs the dashed target.';
            matchNote.classList.remove('is-matched');
          }
        }
      }
    }

    function step(dt) {
      if (!playing) return;
      phase += dt * 1.65;
      if (phase > FourierKit.TAU * 10) phase -= FourierKit.TAU * 10;
    }

    function draw() {
      var f = fitStudioCanvas(), ctx = f.ctx, W = f.w, H = f.h;
      var a = amps();
      var padL = 78, padR = 14, plotW = Math.max(80, W - padL - padR);
      if (W < 420) {
        padL = 54;
        plotW = Math.max(60, W - padL - padR);
      }

      var topZoneH = Math.round(H * 0.48);
      var laneH = topZoneH / 3;
      var botTop = topZoneH + 14;
      var botH = H - botTop - 14;
      var botMid = botTop + botH / 2;
      var span = FourierKit.TAU * 2;
      var pts = 220;

      // Top zone: 3 separate simple waves
      for (var k = 0; k < 3; k++) {
        var cy = (k + 0.5) * laneH + 4;
        var ampPx = Math.max(8, laneH * 0.36);

        // Label
        ctx.fillStyle = a[k] > 0.02 ? COLORS[k] : 'rgba(226,232,240,0.42)';
        ctx.font = '700 ' + (W < 420 ? '10' : '11') + 'px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(NAMES[k], 10, cy - 2);
        ctx.fillStyle = 'rgba(226,232,240,0.58)';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillText(Math.round(a[k] * 100) + '%', 10, cy + 12);

        // Zero line
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, cy);
        ctx.lineTo(padL + plotW, cy);
        ctx.stroke();

        // Wave curve
        ctx.strokeStyle = a[k] > 0.02 ? COLORS[k] : 'rgba(148,163,184,0.28)';
        ctx.lineWidth = a[k] > 0.02 ? 2.2 : 1.2;
        if (a[k] <= 0.02) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (var i = 0; i <= pts; i++) {
          var u = (i / pts) * span;
          var y = cy - a[k] * Math.sin((k + 1) * (u + phase)) * ampPx;
          var x = padL + (i / pts) * plotW;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Plus / equals divider bar
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(10, topZoneH + 6);
      ctx.lineTo(W - 10, topZoneH + 6);
      ctx.stroke();

      // Combined wave header
      ctx.fillStyle = '#fdba74';
      ctx.font = '700 ' + (W < 420 ? '10' : '11') + 'px Inter, sans-serif';
      ctx.fillText('Combined', 10, botMid - 4);
      ctx.fillStyle = 'rgba(226,232,240,0.6)';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText('1 + 2 + 3', 10, botMid + 11);

      // Center axis
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(padL, botMid);
      ctx.lineTo(padL + plotW, botMid);
      ctx.stroke();

      // Build wave terms using FourierKit.sumAt (reuses tested math!)
      var maxAmp = 2.4;
      var combinedScale = (botH * 0.44) / maxAmp;
      var myTerms = [
        { n: 1, amp: a[0], phase: 0 },
        { n: 2, amp: a[1], phase: 0 },
        { n: 3, amp: a[2], phase: 0 }
      ];

      // Target dashed mystery curve
      if (target) {
        var tTerms = [
          { n: 1, amp: target[0], phase: 0 },
          { n: 2, amp: target[1], phase: 0 },
          { n: 3, amp: target[2], phase: 0 }
        ];
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        for (var ti = 0; ti <= pts; ti++) {
          var tu = (ti / pts) * span;
          var ty = botMid - FourierKit.sumAt(tTerms, tu + phase, 0) * combinedScale;
          var tx = padL + (ti / pts) * plotW;
          if (ti === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Combined waveform glow + main stroke
      var peak = 0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var j = 0; j <= pts; j++) {
        var ju = (j / pts) * span;
        var val = FourierKit.sumAt(myTerms, ju + phase, 0);
        if (Math.abs(val) > peak) peak = Math.abs(val);
        var jx = padL + (j / pts) * plotW;
        var jy = botMid - val * combinedScale;
        if (j === 0) ctx.moveTo(jx, jy); else ctx.lineTo(jx, jy);
      }
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.28)';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Telemetry (plain language!)
      var onCount = a.filter(function (v) { return v > 0.05; }).length;
      var maxIdx = 0;
      if (a[1] > a[maxIdx]) maxIdx = 1;
      if (a[2] > a[maxIdx]) maxIdx = 2;
      var err = matchError(a);
      setTel([
        ['Waves On', onCount + ' of 3'],
        ['Sound Feel', soundFeel(a)],
        ['Strongest', a[maxIdx] > 0.05 ? NAMES[maxIdx] : 'None'],
        [target ? 'Match Score' : 'Wave Height', target ? Math.max(0, Math.round((1 - err) * 100)) + '%' : peak.toFixed(2)]
      ]);
    }

    function updateLaneFromPointer(ev) {
      var rect = canvas.getBoundingClientRect();
      var y = ev.clientY - rect.top;
      var x = ev.clientX - rect.left;
      var topZoneH = rect.height * 0.48;
      if (draggingLane === -1) {
        if (y > topZoneH) return;
        draggingLane = Math.max(0, Math.min(2, Math.floor((y / topZoneH) * 3)));
      }
      var padL = rect.width < 420 ? 54 : 78;
      var frac = Math.max(0, Math.min(1, (x - padL) / Math.max(60, rect.width - padL - 14)));
      if (sliders[draggingLane]) {
        sliders[draggingLane].value = String(Math.round(frac * 100));
        syncGains();
        syncUI();
        draw();
      }
    }

    function onPointerDown(ev) {
      draggingLane = -1;
      canvas.setPointerCapture(ev.pointerId);
      updateLaneFromPointer(ev);
    }
    function onPointerMove(ev) {
      if (draggingLane !== -1) updateLaneFromPointer(ev);
    }
    function onPointerUp() { draggingLane = -1; }

    sliders.forEach(function (s) {
      if (!s) return;
      s.addEventListener('input', function () {
        syncGains();
        syncUI();
        draw();
      });
    });
    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = PRESETS[btn.getAttribute('data-tw-preset')];
        if (p) {
          setAmps(p);
          draw();
        }
      });
    });
    if (soundBtn) soundBtn.addEventListener('click', function () {
      if (audioMode === 'threewaves') stopStudioAudio();
      else startTrio(amps(), 'threewaves');
    });
    if (hearTargetBtn) hearTargetBtn.addEventListener('click', function () {
      if (!target) return;
      if (audioMode === 'target') stopStudioAudio();
      else startTrio(target, 'target');
    });
    if (playBtn) playBtn.addEventListener('click', function () {
      playing = !playing;
      syncUI();
    });
    if (matchBtn) matchBtn.addEventListener('click', function () {
      challengeIdx = (challengeIdx + 1) % CHALLENGES.length;
      target = CHALLENGES[challengeIdx].slice();
      syncUI();
      draw();
    });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      target = null;
      if (audioMode === 'target') stopStudioAudio();
      setAmps([1.0, 0.0, 0.0]);
      if (predictNote) predictNote.textContent = '';
      predictBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      draw();
    });
    predictBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        predictBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        predictNote.textContent = btn.getAttribute('data-tw-answer') === 'pitch'
          ? 'Not quite. Low stays at 220 Hz in every mix. Play Hum, then Organ, and listen again.'
          : 'Yes! Tone color is called timbre. The faster waves are harmonics, and adding them up builds a Fourier series.';
      });
    });
    if (toSynthBtn) toSynthBtn.addEventListener('click', function () {
      var mix = amps().map(function (amp, i) { return { n: i + 1, amp: amp }; });
      // The synth tab is hidden at the Discover level, so step up to the first level that has it.
      if (window.LessonLevels && !window.LessonLevels.atLeast(window.LessonLevels.get(), 'explore')) {
        window.LessonLevels.set('explore', { source: 'unlock' });
      }
      synth.importMix(mix);
      activateMode('synth');
      document.getElementById('tab-synth').focus();
    });

    syncUI();

    return {
      step: step,
      draw: draw,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      drawable: false,
      hint: 'Drag across Low, Middle, or High — or use the sliders — to shape a sound',
      summary: 'Add three simple sine waves together to build a new wave shape and hear how its sound changes.'
    };
  })();

  /* ══════════════════════════════════════════════════════
     MODE 1: 2D COMPLEX EPICYCLES
  ══════════════════════════════════════════════════════ */
  var epi = (function () {
    var presetSel = document.getElementById('epi-preset');
    var termsSlider = document.getElementById('epi-terms');
    var termsVal = document.getElementById('epi-terms-val');
    var speedSlider = document.getElementById('epi-speed');
    var speedVal = document.getElementById('epi-speed-val');
    var playBtn = document.getElementById('epi-play');
    var stepBtn = document.getElementById('epi-step');
    var resetBtn = document.getElementById('epi-reset');
    var clearBtn = document.getElementById('epi-clear');
    var followBtn = document.getElementById('epi-follow');
    var ghostBtn = document.getElementById('epi-ghost');
    var sortBtn = document.getElementById('epi-sort');
    var soundBtn = document.getElementById('epi-sound');
    var saveBtn = document.getElementById('epi-save');
    var quickBtns = Array.prototype.slice.call(studio.querySelectorAll('[data-epi-quick]'));

    var M = 256;
    var contour = [];
    var rawCoeffs = [];
    var coeffs = [];
    var totalPower = 1;
    var t = 0;
    var trail = [];
    var playing = !FourierKit.reduced;
    var followTip = false;
    var showGhost = true;
    var sortMode = 'amp';
    var camX = 0, camY = 0;
    var isDrawing = false;
    var drawRaw = [];
    var readyToDrawBlank = false;

    function loadPoints(rawPts) {
      contour = FourierKit.resampleClosedPath(rawPts, M);
      rawCoeffs = FourierKit.complexDFT(contour);
      coeffs = FourierKit.sortEpicycles(rawCoeffs, sortMode);
      totalPower = rawCoeffs.reduce(function (s, c) { return s + c.amp * c.amp; }, 0) || 1;
      t = 0;
      trail = [];
      readyToDrawBlank = false;
      var maxAllowed = Math.min(120, coeffs.length);
      if (termsSlider) {
        termsSlider.max = String(maxAllowed);
        if (parseInt(termsSlider.value, 10) > maxAllowed) termsSlider.value = String(maxAllowed);
      }
      if (audioMode === 'epicycles2d') startChord();
    }

    function loadPreset(name) {
      var fn = FourierKit.PRESET_CONTOURS[name] || FourierKit.PRESET_CONTOURS.pi;
      loadPoints(fn());
    }

    function startChord() {
      var ac = FourierKit.audio();
      if (!ac) return;
      stopStudioAudio();
      FourierKit.claim('studio', stopStudioAudio);
      audioMode = 'epicycles2d';
      var N = Math.min(parseInt(termsSlider.value, 10) || 28, coeffs.length);
      var picks = coeffs.filter(function (c) { return c.k !== 0; }).slice(0, 8);
      var maxA = picks.length ? picks[0].amp : 1;
      picks.forEach(function (c) {
        var o = ac.createOscillator();
        var g = ac.createGain();
        var freq = Math.min(1400, 130 * (1 + Math.abs(c.k) * 0.28));
        o.type = 'sine';
        o.frequency.value = freq;
        var level = 0.045 * Math.min(1, c.amp / (maxA || 1));
        g.gain.value = 0;
        o.connect(g);
        g.connect(ac.destination);
        o.start();
        g.gain.setTargetAtTime(level, ac.currentTime, 0.04);
        studioOscList.push({ o: o, g: g });
      });
      updateAudioButtons();
    }

    function updateControlsUI() {
      var N = parseInt(termsSlider.value, 10);
      termsVal.textContent = String(N);
      speedVal.textContent = parseFloat(speedSlider.value).toFixed(1) + '×';
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
      followBtn.setAttribute('aria-pressed', String(followTip));
      ghostBtn.setAttribute('aria-pressed', String(showGhost));
      sortBtn.textContent = sortMode === 'amp' ? 'Sort: Size' : 'Sort: Freq';
      quickBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(parseInt(b.getAttribute('data-epi-quick'), 10) === N));
      });
    }

    function step(dt) {
      if (!playing || isDrawing || readyToDrawBlank || !coeffs.length) return;
      var spd = parseFloat(speedSlider.value);
      var prevT = t;
      t += dt * spd * 0.65;
      if (t >= FourierKit.TAU) {
        t = t % FourierKit.TAU;
        if (prevT > Math.PI) trail = [];
      }
      var N = Math.min(parseInt(termsSlider.value, 10), coeffs.length);
      var res = FourierKit.evalEpicycles(coeffs, t, N);
      trail.push({ x: res.x, y: res.y });
      if (trail.length > 900) trail.shift();
    }

    function draw() {
      var f = fitStudioCanvas(), ctx = f.ctx, W = f.w, H = f.h;
      var N = Math.min(parseInt(termsSlider.value, 10), coeffs.length);
      var baseScale = Math.min(W, H) * 0.36;
      var zoom = followTip ? 3.2 : 1;
      var scale = baseScale * zoom;

      if (readyToDrawBlank || isDrawing) {
        // Blank drawing pad
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(W / 2, 16); ctx.lineTo(W / 2, H - 16);
        ctx.moveTo(16, H / 2); ctx.lineTo(W - 16, H / 2);
        ctx.stroke();

        if (drawRaw.length > 1) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (var d = 0; d < drawRaw.length; d++) {
            if (d === 0) ctx.moveTo(drawRaw[d].x, drawRaw[d].y);
            else ctx.lineTo(drawRaw[d].x, drawRaw[d].y);
          }
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(226,232,240,0.65)';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Draw any closed loop in one stroke — release to decompose into epicycles', W / 2, H / 2 - 6);
          ctx.textAlign = 'left';
        }
        setTel([
          ['Active Circles', '0 / ' + M],
          ['Energy Captured', '—'],
          ['Compression', 'Drawing…'],
          ['Dominant Freq', '—']
        ]);
        return;
      }

      var res = FourierKit.evalEpicycles(coeffs, t, N);
      if (followTip) {
        camX += (res.x - camX) * 0.2;
        camY += (res.y - camY) * 0.2;
      } else {
        camX = 0; camY = 0;
      }

      var ox = W / 2 - camX * scale;
      var oy = H / 2 - camY * scale;

      // Subtle origin crosshairs
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox, 0); ctx.lineTo(ox, H);
      ctx.moveTo(0, oy); ctx.lineTo(W, oy);
      ctx.stroke();

      // Ghost target contour
      if (showGhost && contour.length > 2) {
        ctx.strokeStyle = 'rgba(56,189,248,0.24)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (var g = 0; g < contour.length; g++) {
          var gx = ox + contour[g].x * scale;
          var gy = oy + contour[g].y * scale;
          if (g === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Complete predicted curve (faint orange) so even paused/partial looks rich
      ctx.strokeStyle = 'rgba(249,115,22,0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      var fullSteps = 220;
      for (var fs = 0; fs <= fullSteps; fs++) {
        var ang = (fs / fullSteps) * FourierKit.TAU;
        var pt = FourierKit.evalEpicycles(coeffs, ang, N);
        var fx = ox + pt.x * scale, fy = oy + pt.y * scale;
        if (fs === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
      }
      ctx.stroke();

      // Epicycle circles and arms
      for (var i = 0; i < res.joints.length; i++) {
        var j = res.joints[i];
        var jx = ox + j.cx * scale;
        var jy = oy + j.cy * scale;
        var nx = ox + j.x * scale;
        var ny = oy + j.y * scale;
        var pr = j.r * scale;
        if (pr > 1.2) {
          ctx.strokeStyle = 'rgba(148,163,184,0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(jx, jy, pr, 0, FourierKit.TAU);
          ctx.stroke();
        }
        ctx.strokeStyle = FourierKit.PALETTE[i % FourierKit.PALETTE.length];
        ctx.lineWidth = pr > 6 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(jx, jy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }

      // Luminous traced path
      if (trail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var tr = 1; tr < trail.length; tr++) {
          var alpha = 0.22 + 0.78 * (tr / trail.length);
          ctx.strokeStyle = 'rgba(251, 146, 60, ' + alpha.toFixed(2) + ')';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(ox + trail[tr - 1].x * scale, oy + trail[tr - 1].y * scale);
          ctx.lineTo(ox + trail[tr].x * scale, oy + trail[tr].y * scale);
          ctx.stroke();
        }
      }

      // Drawing tip glow
      var tipX = ox + res.x * scale, tipY = oy + res.y * scale;
      ctx.fillStyle = 'rgba(253,186,116,0.28)';
      ctx.beginPath(); ctx.arc(tipX, tipY, 9, 0, FourierKit.TAU); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(tipX, tipY, 3.8, 0, FourierKit.TAU); ctx.fill();

      // Telemetry
      var keptPow = 0, domK = 0, domAmp = -1;
      for (var c = 0; c < N; c++) {
        keptPow += coeffs[c].amp * coeffs[c].amp;
        if (coeffs[c].k !== 0 && coeffs[c].amp > domAmp) {
          domAmp = coeffs[c].amp;
          domK = coeffs[c].k;
        }
      }
      setTel([
        ['Active Circles', N + ' / ' + coeffs.length],
        ['Energy Captured', ((keptPow / totalPower) * 100).toFixed(1) + '%'],
        ['Compression', (coeffs.length / Math.max(1, N)).toFixed(1) + '× fewer'],
        ['Dominant Freq', domAmp >= 0 ? 'k = ' + domK : 'DC only']
      ]);
    }

    function onPointerDown(ev) {
      var rect = canvas.getBoundingClientRect();
      isDrawing = true;
      readyToDrawBlank = false;
      drawRaw = [{ x: ev.clientX - rect.left, y: ev.clientY - rect.top }];
      canvas.setPointerCapture(ev.pointerId);
      draw();
    }
    function onPointerMove(ev) {
      if (!isDrawing) return;
      var rect = canvas.getBoundingClientRect();
      var x = ev.clientX - rect.left, y = ev.clientY - rect.top;
      var last = drawRaw[drawRaw.length - 1];
      if (Math.hypot(x - last.x, y - last.y) >= 3) {
        drawRaw.push({ x: x, y: y });
        draw();
      }
    }
    function onPointerUp() {
      if (!isDrawing) return;
      isDrawing = false;
      if (drawRaw.length >= 6) {
        loadPoints(drawRaw);
        playing = true;
        updateControlsUI();
      } else {
        readyToDrawBlank = false;
      }
      drawRaw = [];
      draw();
    }

    // Wire Mode 1 controls
    if (presetSel) presetSel.addEventListener('change', function () { loadPreset(presetSel.value); updateControlsUI(); draw(); });
    if (termsSlider) termsSlider.addEventListener('input', function () { trail = []; updateControlsUI(); draw(); });
    quickBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        termsSlider.value = btn.getAttribute('data-epi-quick');
        trail = [];
        updateControlsUI();
        draw();
      });
    });
    if (speedSlider) speedSlider.addEventListener('input', updateControlsUI);
    if (playBtn) playBtn.addEventListener('click', function () { playing = !playing; updateControlsUI(); });
    if (stepBtn) stepBtn.addEventListener('click', function () {
      playing = false;
      t = (t + FourierKit.TAU / 64) % FourierKit.TAU;
      var N = Math.min(parseInt(termsSlider.value, 10), coeffs.length);
      var res = FourierKit.evalEpicycles(coeffs, t, N);
      trail.push({ x: res.x, y: res.y });
      updateControlsUI();
      draw();
    });
    if (resetBtn) resetBtn.addEventListener('click', function () { t = 0; trail = []; draw(); });
    if (clearBtn) clearBtn.addEventListener('click', function () {
      readyToDrawBlank = true;
      drawRaw = [];
      draw();
    });
    if (followBtn) followBtn.addEventListener('click', function () { followTip = !followTip; updateControlsUI(); draw(); });
    if (ghostBtn) ghostBtn.addEventListener('click', function () { showGhost = !showGhost; updateControlsUI(); draw(); });
    if (sortBtn) sortBtn.addEventListener('click', function () {
      sortMode = sortMode === 'amp' ? 'freq' : 'amp';
      coeffs = FourierKit.sortEpicycles(rawCoeffs, sortMode);
      trail = [];
      updateControlsUI();
      draw();
    });
    if (soundBtn) soundBtn.addEventListener('click', function () {
      if (audioMode === 'epicycles2d') stopStudioAudio(); else startChord();
    });
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var a = document.createElement('a');
      a.download = 'fourier-epicycles-' + (presetSel ? presetSel.value : 'shape') + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    });

    loadPreset('pi');
    updateControlsUI();

    return {
      step: step,
      draw: draw,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      drawable: true,
      hint: 'Draw any closed shape directly on the canvas — or pick a preset',
      summary: 'Stack rotating complex vectors tip-to-tail: the largest circles carry the outline; tiny fast circles carve sharp corners.'
    };
  })();

  /* ══════════════════════════════════════════════════════
     MODE 2: COMPLEX WINDING MACHINE
  ══════════════════════════════════════════════════════ */
  var winding = (function () {
    var presetSel = document.getElementById('wind-preset');
    var freqSlider = document.getElementById('wind-freq');
    var freqVal = document.getElementById('wind-freq-val');
    var sweepBtn = document.getElementById('wind-sweep');
    var snapBtn = document.getElementById('wind-snap');
    var widthBlock = document.getElementById('wind-width-block');
    var widthSlider = document.getElementById('wind-width');
    var widthVal = document.getElementById('wind-width-val');
    var soundBtn = document.getElementById('wind-sound');
    var viewBtns = Array.prototype.slice.call(studio.querySelectorAll('[data-wind-view]'));

    var N = 240;
    var F_MIN = 0.2, F_MAX = 10.0;
    var samples = new Float64Array(N);
    var curve = [];
    var sweeping = false;
    var viewMode = 'mag'; // 'mag' | 're' | 'im'
    var draggingSpectrum = false;
    var rightX0 = 0, rightW = 1;

    function buildSamples() {
      var p = presetSel.value;
      var wFrac = parseInt(widthSlider.value, 10) / 100;
      widthBlock.hidden = p !== 'pulse';
      widthVal.textContent = Math.round(wFrac * 100) + '%';

      for (var j = 0; j < N; j++) {
        var t = j / N;
        var v = 0;
        if (p === 'pure3') {
          v = 0.55 * (1 + Math.cos(FourierKit.TAU * 3 * t));
        } else if (p === 'fifth') {
          v = 0.5 + 0.25 * Math.cos(FourierKit.TAU * 2 * t) + 0.25 * Math.cos(FourierKit.TAU * 3 * t);
        } else if (p === 'triad') {
          v = 0.5 + 0.17 * (Math.cos(FourierKit.TAU * 4 * t) + Math.cos(FourierKit.TAU * 5 * t) + Math.cos(FourierKit.TAU * 6 * t));
        } else {
          // Gaussian pulse centered at t = 0.5
          var d = (t - 0.5) / Math.max(0.02, wFrac * 0.45);
          v = Math.exp(-d * d);
        }
        samples[j] = v;
      }
      var steps = 220;
      curve = [];
      for (var s = 0; s <= steps; s++) {
        var f = F_MIN + (s / steps) * (F_MAX - F_MIN);
        curve.push({ f: f, c: FourierKit.windingCenter(samples, f) });
      }
      if (audioMode === 'winding') startWindAudio();
    }

    function startWindAudio() {
      var ac = FourierKit.audio();
      if (!ac) return;
      stopStudioAudio();
      FourierKit.claim('studio', stopStudioAudio);
      audioMode = 'winding';
      var p = presetSel.value;
      var freqs = p === 'pure3' ? [330]
        : p === 'fifth' ? [220, 330]
        : p === 'triad' ? [261.6, 329.6, 392.0]
        : [220];
      freqs.forEach(function (hz) {
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = p === 'pulse' ? 'triangle' : 'sine';
        o.frequency.value = hz;
        g.gain.value = 0;
        o.connect(g); g.connect(ac.destination);
        o.start();
        g.gain.setTargetAtTime(0.06 / Math.sqrt(freqs.length), ac.currentTime, 0.03);
        studioOscList.push({ o: o, g: g });
      });
      updateAudioButtons();
    }

    function step(dt) {
      if (!sweeping) return;
      var cur = parseFloat(freqSlider.value) + dt * 1.15;
      if (cur > F_MAX) cur = F_MIN;
      freqSlider.value = cur.toFixed(2);
    }

    function draw() {
      var fit = fitStudioCanvas(), ctx = fit.ctx, W = fit.w, H = fit.h;
      var f = parseFloat(freqSlider.value);
      freqVal.textContent = f.toFixed(2) + ' Hz';

      var split = Math.round(W * 0.48);
      rightX0 = split + 16;
      rightW = Math.max(80, W - rightX0 - 14);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(split, 12); ctx.lineTo(split, H - 12); ctx.stroke();

      // LEFT: Complex winding plane
      var cx = split / 2, cy = H / 2 + 6;
      var R = Math.min(split * 0.4, H * 0.38);

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(cx - R - 10, cy); ctx.lineTo(cx + R + 10, cy);
      ctx.moveTo(cx, cy - R - 10); ctx.lineTo(cx, cy + R + 10);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148,163,184,0.18)';
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.5, 0, FourierKit.TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, FourierKit.TAU); ctx.stroke();

      // Wound curve g(t) * e^(-i 2π f t)
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (var j = 0; j < N; j++) {
        var ang = -FourierKit.TAU * f * (j / N);
        var rad = samples[j] * R;
        var px = cx + rad * Math.cos(ang);
        var py = cy - rad * Math.sin(ang);
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      var com = FourierKit.windingCenter(samples, f);
      var mx = cx + com.re * R;
      var my = cy - com.im * R;

      // Center of mass vector
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.stroke();
      ctx.fillStyle = 'rgba(249,115,22,0.28)';
      ctx.beginPath(); ctx.arc(mx, my, 10, 0, FourierKit.TAU); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, FourierKit.TAU); ctx.fill();

      ctx.fillStyle = 'rgba(226,232,240,0.65)';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.fillText('COMPLEX WINDING PLANE', 10, 18);

      // RIGHT: Spectrum curve
      ctx.fillText('CENTER OF MASS vs FREQUENCY (CLICK TO TUNE)', rightX0, 18);
      var topY = 34, botY = H - 28, plotH = botY - topY;
      var zeroY = viewMode === 'mag' ? botY : topY + plotH / 2;

      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.moveTo(rightX0, zeroY); ctx.lineTo(rightX0 + rightW, zeroY); ctx.stroke();

      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      for (var kTick = 1; kTick <= 10; kTick++) {
        var tx = rightX0 + ((kTick - F_MIN) / (F_MAX - F_MIN)) * rightW;
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.beginPath(); ctx.moveTo(tx, topY); ctx.lineTo(tx, botY); ctx.stroke();
        ctx.fillStyle = 'rgba(226,232,240,0.45)';
        ctx.fillText(String(kTick), tx, H - 10);
      }
      ctx.textAlign = 'left';

      var scaleY = viewMode === 'mag' ? plotH / 0.65 : (plotH * 0.44) / 0.65;
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var s = 0; s < curve.length; s++) {
        var pt = curve[s];
        var val = viewMode === 'mag' ? pt.c.mag : (viewMode === 're' ? pt.c.re : pt.c.im);
        var sx = rightX0 + ((pt.f - F_MIN) / (F_MAX - F_MIN)) * rightW;
        var sy = Math.max(topY, Math.min(botY, zeroY - val * scaleY));
        if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Current f cursor
      var curVal = viewMode === 'mag' ? com.mag : (viewMode === 're' ? com.re : com.im);
      var curX = rightX0 + ((f - F_MIN) / (F_MAX - F_MIN)) * rightW;
      var curY = Math.max(topY, Math.min(botY, zeroY - curVal * scaleY));
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(curX, topY); ctx.lineTo(curX, botY); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(curX, curY, 4.5, 0, FourierKit.TAU); ctx.fill();

      var lockMsg = com.mag > 0.14 ? 'Resonance! (' + Math.round(f) + ' Hz)' : 'Balanced near 0';
      setTel([
        ['Winding f', f.toFixed(2) + ' Hz'],
        ['Center Mass |M|', com.mag.toFixed(3)],
        ['Real / Imag', com.re.toFixed(2) + ' / ' + com.im.toFixed(2)],
        ['Status', lockMsg]
      ]);
    }

    function setFreqFromClientX(clientX) {
      var rect = canvas.getBoundingClientRect();
      var x = clientX - rect.left;
      if (x < rightX0 - 8) return;
      var frac = Math.max(0, Math.min(1, (x - rightX0) / rightW));
      var newF = F_MIN + frac * (F_MAX - F_MIN);
      freqSlider.value = newF.toFixed(2);
      sweeping = false;
      sweepBtn.setAttribute('aria-pressed', 'false');
      sweepBtn.textContent = '▶ Sweep';
      draw();
    }

    function onPointerDown(ev) {
      draggingSpectrum = true;
      canvas.setPointerCapture(ev.pointerId);
      setFreqFromClientX(ev.clientX);
    }
    function onPointerMove(ev) {
      if (draggingSpectrum) setFreqFromClientX(ev.clientX);
    }
    function onPointerUp() { draggingSpectrum = false; }

    if (presetSel) presetSel.addEventListener('change', function () { buildSamples(); draw(); });
    if (freqSlider) freqSlider.addEventListener('input', function () { sweeping = false; sweepBtn.setAttribute('aria-pressed', 'false'); sweepBtn.textContent = '▶ Sweep'; draw(); });
    if (widthSlider) widthSlider.addEventListener('input', function () { buildSamples(); draw(); });
    if (sweepBtn) sweepBtn.addEventListener('click', function () {
      sweeping = !sweeping;
      sweepBtn.setAttribute('aria-pressed', String(sweeping));
      sweepBtn.textContent = sweeping ? '⏸ Pause' : '▶ Sweep';
    });
    if (snapBtn) snapBtn.addEventListener('click', function () {
      freqSlider.value = String(Math.max(1, Math.round(parseFloat(freqSlider.value))));
      sweeping = false;
      sweepBtn.setAttribute('aria-pressed', 'false');
      sweepBtn.textContent = '▶ Sweep';
      draw();
    });
    viewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewMode = btn.getAttribute('data-wind-view');
        viewBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        draw();
      });
    });
    if (soundBtn) soundBtn.addEventListener('click', function () {
      if (audioMode === 'winding') stopStudioAudio(); else startWindAudio();
    });

    buildSamples();

    return {
      step: step,
      draw: draw,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      drawable: false,
      hint: 'Click or drag anywhere on the right spectrum graph to tune the winding frequency',
      summary: 'Wrap a signal at frequency f: mismatched speeds cancel to 0; true frequencies pull the center outward.'
    };
  })();

  /* ══════════════════════════════════════════════════════
     MODE 3: HEAT BAR DIFFUSION (1807)
  ══════════════════════════════════════════════════════ */
  var heat = (function () {
    var presetSel = document.getElementById('heat-preset');
    var playBtn = document.getElementById('heat-play');
    var resetBtn = document.getElementById('heat-reset');
    var timeSlider = document.getElementById('heat-time');
    var timeVal = document.getElementById('heat-time-val');
    var alphaSlider = document.getElementById('heat-alpha');
    var alphaVal = document.getElementById('heat-alpha-val');

    var N = 200, MAXH = 24;
    var initTemps = new Float64Array(N);
    var model = null;
    var simTime = 0;
    var playing = !FourierKit.reduced;
    var painting = false;
    var lastIdx = null;

    function thermalColor(v) {
      // v in [-1, 1] -> normalized [0, 1]
      var u = Math.max(0, Math.min(1, (v + 1) / 2));
      var r, g, b;
      if (u < 0.25) {
        var k = u / 0.25;
        r = Math.round(18 + 30 * k);
        g = Math.round(28 + 62 * k);
        b = Math.round(92 + 120 * k);
      } else if (u < 0.5) {
        var k2 = (u - 0.25) / 0.25;
        r = Math.round(48 + 145 * k2);
        g = Math.round(90 - 20 * k2);
        b = Math.round(212 - 90 * k2);
      } else if (u < 0.78) {
        var k3 = (u - 0.5) / 0.28;
        r = Math.round(193 + 60 * k3);
        g = Math.round(70 + 115 * k3);
        b = Math.round(122 - 100 * k3);
      } else {
        var k4 = (u - 0.78) / 0.22;
        r = 255;
        g = Math.round(185 + 68 * k4);
        b = Math.round(22 + 185 * k4);
      }
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    function loadPreset(name) {
      for (var i = 0; i < N; i++) {
        var x = i / (N - 1);
        if (name === 'step') {
          initTemps[i] = x < 0.5 ? 0.92 : -0.82;
        } else if (name === 'twins') {
          var d1 = (x - 0.28) / 0.08, d2 = (x - 0.72) / 0.08;
          initTemps[i] = -0.6 + 1.55 * Math.exp(-d1 * d1) + 1.35 * Math.exp(-d2 * d2);
        } else if (name === 'saw') {
          initTemps[i] = (x * 2 - 1) * 0.9;
        } else {
          var d3 = (x - 0.5) / 0.04;
          initTemps[i] = -0.55 + 1.55 * Math.exp(-d3 * d3);
        }
        initTemps[i] = Math.max(-1, Math.min(1, initTemps[i]));
      }
      model = FourierKit.heatAnalyse(initTemps, MAXH);
      simTime = 0;
      timeSlider.value = '0';
    }

    function step(dt) {
      if (!playing || painting) return;
      simTime += dt * 0.55;
      if (simTime > 4.0) simTime = 4.0;
      timeSlider.value = simTime.toFixed(2);
    }

    function draw() {
      var f = fitStudioCanvas(), ctx = f.ctx, W = f.w, H = f.h;
      var alpha = parseFloat(alphaSlider.value);
      timeVal.textContent = simTime.toFixed(2) + 's';
      alphaVal.textContent = alpha.toFixed(2);
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.textContent = playing ? '⏸ Pause' : '▶ Flow';

      var padX = 16, plotW = W - padX * 2;
      var barY = 22, barH = 34;
      var curveTop = barY + barH + 16, curveBot = Math.round(H * 0.64), curveH = curveBot - curveTop;
      var specTop = curveBot + 24, specBot = H - 16, specH = Math.max(36, specBot - specTop);

      // 1. Glowing thermal metal bar
      ctx.fillStyle = 'rgba(226,232,240,0.6)';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.fillText('1D METAL BAR — DRAG TO PAINT HEAT', padX, 15);

      var peak = -1, minT = 1, current = new Float64Array(N);
      for (var i = 0; i < N; i++) {
        var xv = (i / (N - 1)) * FourierKit.TAU;
        var temp = FourierKit.evalHeat(model, xv, simTime, alpha);
        current[i] = temp;
        if (temp > peak) peak = temp;
        if (temp < minT) minT = temp;
        var bx = padX + (i / N) * plotW;
        var bw = Math.ceil(plotW / N) + 1;
        ctx.fillStyle = thermalColor(temp);
        ctx.fillRect(bx, barY, bw, barH);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padX, barY, plotW, barH);

      // 2. Temperature profile u(x, t) vs initial u(x, 0)
      var midY = curveTop + curveH / 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath(); ctx.moveTo(padX, midY); ctx.lineTo(padX + plotW, midY); ctx.stroke();

      // DC equilibrium line
      var eqY = midY - model.dc * (curveH * 0.42);
      ctx.strokeStyle = 'rgba(148,163,184,0.4)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(padX, eqY); ctx.lineTo(padX + plotW, eqY); ctx.stroke();

      // Initial profile ghost
      ctx.strokeStyle = 'rgba(56,189,248,0.4)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var j = 0; j < N; j++) {
        var gx = padX + (j / (N - 1)) * plotW;
        var gy = midY - initTemps[j] * (curveH * 0.42);
        if (j === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Live temperature profile
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var k = 0; k < N; k++) {
        var px = padX + (k / (N - 1)) * plotW;
        var py = midY - current[k] * (curveH * 0.42);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // 3. Fourier mode decay bars: A_n * exp(-α n² t)
      ctx.fillStyle = 'rgba(226,232,240,0.6)';
      ctx.fillText('FOURIER MODES DECAY AS e^(−α n² t) — HIGH FREQUENCIES VANISH FIRST', padX, specTop - 6);
      var maxAmp = 0.1;
      for (var n = 1; n <= MAXH; n++) {
        maxAmp = Math.max(maxAmp, FourierKit.heatModeAmp(model, n, 0, alpha));
      }
      var slot = plotW / MAXH;
      var strongestN = 1, strongestAmp = -1;
      for (var m = 1; m <= MAXH; m++) {
        var a0 = FourierKit.heatModeAmp(model, m, 0, alpha);
        var at = FourierKit.heatModeAmp(model, m, simTime, alpha);
        if (at > strongestAmp) { strongestAmp = at; strongestN = m; }
        var sx = padX + (m - 1) * slot + slot * 0.14;
        var sw = slot * 0.72;
        var h0 = (a0 / maxAmp) * specH;
        var ht = (at / maxAmp) * specH;

        ctx.fillStyle = 'rgba(148,163,184,0.16)';
        ctx.fillRect(sx, specBot - h0, sw, h0);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(sx, specBot - ht, sw, ht);

        if (m === 1 || m % 4 === 0) {
          ctx.fillStyle = 'rgba(226,232,240,0.45)';
          ctx.font = '600 9px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('n' + m, sx + sw / 2, H - 3);
        }
      }
      ctx.textAlign = 'left';

      var initContrast = 0, curContrast = 0;
      for (var q = 0; q < N; q++) {
        initContrast += Math.abs(initTemps[q] - model.dc);
        curContrast += Math.abs(current[q] - model.dc);
      }
      var pctContrast = initContrast > 1e-5 ? (curContrast / initContrast) * 100 : 0;

      setTel([
        ['Elapsed Time', simTime.toFixed(2) + ' s'],
        ['Temp Range', minT.toFixed(2) + ' .. ' + peak.toFixed(2)],
        ['Contrast Left', pctContrast.toFixed(1) + '%'],
        ['Lead Mode', strongestAmp > 0.01 ? 'n = ' + strongestN : 'Equilibrium']
      ]);
    }

    function paintAt(ev) {
      var rect = canvas.getBoundingClientRect();
      var padX = 16, plotW = rect.width - padX * 2;
      var fx = Math.max(0, Math.min(1, (ev.clientX - rect.left - padX) / plotW));
      var fy = (ev.clientY - rect.top) / rect.height;
      var val = fy < 0.25 ? 0.95 : Math.max(-1, Math.min(1, (0.45 - fy) / 0.22));
      var idx = Math.max(0, Math.min(N - 1, Math.round(fx * (N - 1))));
      if (lastIdx === null || lastIdx === idx) {
        initTemps[idx] = val;
      } else {
        var stepDir = idx > lastIdx ? 1 : -1;
        var span = Math.abs(idx - lastIdx);
        for (var i = 0; i <= span; i++) {
          var p = lastIdx + i * stepDir;
          initTemps[p] = initTemps[lastIdx] + (val - initTemps[lastIdx]) * (i / span);
        }
      }
      lastIdx = idx;
      model = FourierKit.heatAnalyse(initTemps, MAXH);
      simTime = 0;
      timeSlider.value = '0';
      draw();
    }

    function onPointerDown(ev) {
      painting = true;
      lastIdx = null;
      canvas.setPointerCapture(ev.pointerId);
      paintAt(ev);
    }
    function onPointerMove(ev) {
      if (painting) paintAt(ev);
    }
    function onPointerUp() { painting = false; lastIdx = null; }

    if (presetSel) presetSel.addEventListener('change', function () { loadPreset(presetSel.value); draw(); });
    if (playBtn) playBtn.addEventListener('click', function () {
      if (simTime >= 3.98) simTime = 0;
      playing = !playing;
      draw();
    });
    if (resetBtn) resetBtn.addEventListener('click', function () { simTime = 0; timeSlider.value = '0'; draw(); });
    if (timeSlider) timeSlider.addEventListener('input', function () {
      playing = false;
      simTime = parseFloat(timeSlider.value);
      draw();
    });
    if (alphaSlider) alphaSlider.addEventListener('input', draw);

    loadPreset('step');

    return {
      step: step,
      draw: draw,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      drawable: true,
      hint: 'Drag across the bar or graph to paint custom hot/cold spots, then watch n² heat decay',
      summary: "Fourier's 1807 breakthrough: sharp temperature steps smooth out instantly because high-frequency modes decay as e^(−αn²t)."
    };
  })();

  /* ══════════════════════════════════════════════════════
     MODE 4: HARMONIC SYNTH & PHASE LAB
  ══════════════════════════════════════════════════════ */
  var synth = (function () {
    var presetSel = document.getElementById('synth-preset');
    var freqSlider = document.getElementById('synth-freq');
    var freqVal = document.getElementById('synth-freq-val');
    var playBtn = document.getElementById('synth-play');
    var clearBtn = document.getElementById('synth-clear');
    var phaseBtns = Array.prototype.slice.call(studio.querySelectorAll('[data-synth-phase]'));

    var HARM = 12;
    var amps = new Float64Array(HARM + 1);
    var phases = new Float64Array(HARM + 1);
    var phaseMode = 'sine'; // 'sine' | 'cosine' | 'scramble'
    var draggingBar = -1;

    function loadPreset(name) {
      amps.fill(0);
      for (var n = 1; n <= HARM; n++) {
        if (name === 'square') amps[n] = (n % 2) ? 1 / n : 0;
        else if (name === 'saw') amps[n] = 1 / n;
        else if (name === 'triangle') amps[n] = (n % 2) ? 1 / (n * n) : 0;
        else if (name === 'clarinet') amps[n] = (n % 2) ? Math.pow(0.68, (n - 1) / 2) : 0;
        else if (name === 'organ') amps[n] = [0, 1, 0.7, 0.5, 0.35, 0, 0.25, 0, 0.18, 0, 0, 0, 0.12][n] || 0;
        else amps[n] = Math.exp(-0.22 * (n - 1)) * (n === 1 || n === 3 || n === 5 || n === 8 || n === 11 ? 1 : 0.25);
      }
      applyPhaseMode();
    }

    function applyPhaseMode() {
      for (var n = 1; n <= HARM; n++) {
        if (phaseMode === 'sine') phases[n] = 0;
        else if (phaseMode === 'cosine') phases[n] = Math.PI / 2;
        else phases[n] = (Math.random() * 2 - 1) * Math.PI;
      }
      if (audioMode === 'synth') startSynthAudio();
    }

    function startSynthAudio() {
      var ac = FourierKit.audio();
      if (!ac) return;
      stopStudioAudio();
      FourierKit.claim('studio', stopStudioAudio);
      audioMode = 'synth';
      var real = new Float32Array(HARM + 1);
      var imag = new Float32Array(HARM + 1);
      for (var n = 1; n <= HARM; n++) {
        real[n] = amps[n] * Math.sin(phases[n]);
        imag[n] = amps[n] * Math.cos(phases[n]);
      }
      studioOsc = ac.createOscillator();
      studioGain = ac.createGain();
      studioOsc.setPeriodicWave(ac.createPeriodicWave(real, imag));
      studioOsc.frequency.value = parseFloat(freqSlider.value);
      studioGain.gain.value = 0;
      studioOsc.connect(studioGain);
      studioGain.connect(ac.destination);
      studioOsc.start();
      studioGain.gain.setTargetAtTime(0.14, ac.currentTime, 0.03);
      updateAudioButtons();
    }

    function evalWave(x, useZeroPhase) {
      var s = 0;
      for (var n = 1; n <= HARM; n++) {
        if (amps[n] <= 0.001) continue;
        s += amps[n] * Math.sin(n * x + (useZeroPhase ? 0 : phases[n]));
      }
      return s;
    }

    function draw() {
      var f = fitStudioCanvas(), ctx = f.ctx, W = f.w, H = f.h;
      var hz = parseFloat(freqSlider.value);
      freqVal.textContent = hz + ' Hz · ' + noteName(hz);

      var waveTop = 18, waveBot = Math.round(H * 0.48), waveMid = (waveTop + waveBot) / 2;
      var barTop = waveBot + 24, barBot = H - 22, barH = Math.max(40, barBot - barTop);

      // Wave grid
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(12, waveMid); ctx.lineTo(W - 12, waveMid); ctx.stroke();

      var pts = 320, peak = 0.4, rmsSq = 0;
      var vals = new Float64Array(pts + 1);
      for (var i = 0; i <= pts; i++) {
        var x = (i / pts) * FourierKit.TAU * 2;
        var v = evalWave(x, false);
        vals[i] = v;
        peak = Math.max(peak, Math.abs(v));
        rmsSq += v * v;
      }
      var crest = (peak / Math.max(0.01, Math.sqrt(rmsSq / (pts + 1))));
      var scale = ((waveBot - waveTop) * 0.42) / peak;

      if (phaseMode !== 'sine') {
        ctx.strokeStyle = 'rgba(56,189,248,0.32)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (var g = 0; g <= pts; g++) {
          var gx = 12 + (g / pts) * (W - 24);
          var gy = waveMid - evalWave((g / pts) * FourierKit.TAU * 2, true) * scale;
          if (g === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var j = 0; j <= pts; j++) {
        var wx = 12 + (j / pts) * (W - 24);
        var wy = waveMid - vals[j] * scale;
        if (j === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(226,232,240,0.6)';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.fillText('DRAG HARMONIC BARS BELOW TO SCULPT SPECTRUM (n = 1 … 12)', 12, barTop - 7);

      var padX = 14, plotW = W - padX * 2, slot = plotW / HARM;
      var activeCount = 0;
      for (var n = 1; n <= HARM; n++) {
        if (amps[n] > 0.02) activeCount++;
        var bx = padX + (n - 1) * slot + slot * 0.14;
        var bw = slot * 0.72;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(bx, barTop, bw, barH);

        var hgt = amps[n] * barH;
        ctx.fillStyle = FourierKit.PALETTE[(n - 1) % FourierKit.PALETTE.length];
        ctx.fillRect(bx, barBot - hgt, bw, hgt);

        ctx.fillStyle = 'rgba(226,232,240,0.6)';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('n' + n, bx + bw / 2, H - 6);
      }
      ctx.textAlign = 'left';

      setTel([
        ['Pitch', hz + ' Hz (' + noteName(hz) + ')'],
        ['Active Harmonics', activeCount + ' / ' + HARM],
        ['Crest Factor', crest.toFixed(2) + '×'],
        ['Phase Alignment', phaseMode === 'scramble' ? 'Scrambled!' : phaseMode]
      ]);
    }

    function editBar(ev) {
      var rect = canvas.getBoundingClientRect();
      var padX = 14, plotW = rect.width - padX * 2, slot = plotW / HARM;
      var waveBot = rect.height * 0.48;
      var barTop = waveBot + 24, barBot = rect.height - 22, barH = Math.max(40, barBot - barTop);
      var x = ev.clientX - rect.left;
      var y = ev.clientY - rect.top;
      if (draggingBar === -1) {
        var idx = Math.floor((x - padX) / slot) + 1;
        if (idx < 1 || idx > HARM) return;
        draggingBar = idx;
      }
      var val = Math.max(0, Math.min(1, (barBot - y) / barH));
      amps[draggingBar] = val < 0.03 ? 0 : val;
      if (audioMode === 'synth') startSynthAudio();
      draw();
    }

    function onPointerDown(ev) {
      draggingBar = -1;
      canvas.setPointerCapture(ev.pointerId);
      editBar(ev);
    }
    function onPointerMove(ev) {
      if (draggingBar !== -1) editBar(ev);
    }
    function onPointerUp() { draggingBar = -1; }

    if (presetSel) presetSel.addEventListener('change', function () { loadPreset(presetSel.value); draw(); });
    if (freqSlider) freqSlider.addEventListener('input', function () {
      if (audioMode === 'synth' && studioOsc) {
        studioOsc.frequency.setTargetAtTime(parseFloat(freqSlider.value), FourierKit.audio().currentTime, 0.02);
      }
      draw();
    });
    phaseBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        phaseMode = btn.getAttribute('data-synth-phase');
        phaseBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        applyPhaseMode();
        draw();
      });
    });
    if (playBtn) playBtn.addEventListener('click', function () {
      if (audioMode === 'synth') stopStudioAudio(); else startSynthAudio();
    });
    if (clearBtn) clearBtn.addEventListener('click', function () {
      amps.fill(0); amps[1] = 0.8;
      if (audioMode === 'synth') startSynthAudio();
      draw();
    });

    loadPreset('square');

    return {
      importMix: function (waves) {
        amps.fill(0);
        waves.forEach(w => { amps[w.n] = w.amp; });
        freqSlider.value = 220;
        if (!presetSel.querySelector('[value="custom"]')) {
          const option = new Option('My mix', 'custom');
          option.disabled = true;
          presetSel.add(option);
        }
        presetSel.value = 'custom';
        phaseMode = 'sine';
        phaseBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.synthPhase === phaseMode)));
        applyPhaseMode();
      },
      step: function () {},
      draw: draw,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      drawable: false,
      hint: 'Drag the 12 harmonic bars up/down — then try Scramble Phases while listening!',
      summary: "Sculpt harmonics directly and toggle Phase Scramble to test Ohm's Acoustic Law: your eyes see a totally different curve, while your ears hear almost the exact same timbre."
    };
  })();

  /* ══════════════════════════════════════════════════════
     MODE DISPATCHER & STUDIO LIFECYCLE
  ══════════════════════════════════════════════════════ */
  var MODES = { threewaves: threewaves, epicycles2d: epi, winding: winding, heat: heat, synth: synth };
  var currentMode = 'threewaves';

  /* Progressive tab availability per learning level (LessonLevels). */
  var LEVEL_TABS = {
    discover: ['threewaves'],
    explore: ['threewaves', 'synth'],
    understand: ['threewaves', 'synth', 'epicycles2d', 'heat'],
    engineer: ['threewaves', 'epicycles2d', 'winding', 'heat', 'synth']
  };
  var unlockChip = document.getElementById('studio-unlock-engineer');
  var studioBadge = document.getElementById('studio-mode-badge');

  function applyStudioLevel(level) {
    var allowed = LEVEL_TABS[level] || LEVEL_TABS.understand;
    tabs.forEach(function (tab) {
      var id = tab.getAttribute('data-studio-tab');
      tab.hidden = allowed.indexOf(id) === -1;
    });
    if (unlockChip) unlockChip.hidden = level === 'engineer';
    if (studioBadge) {
      studioBadge.textContent = level === 'discover' ? 'Starter Lab · 3 Simple Waves'
        : level === 'explore' ? '2 Modes · Listen & Build'
        : level === 'understand' ? '4 Modes · Progressive Reveal'
        : 'All 5 Modes · Full DFT & Heat Lab';
    }
    if (allowed.indexOf(currentMode) === -1) {
      activateMode(allowed[0]);
    }
  }

  function activateMode(name) {
    if (!MODES[name]) return;
    if (name !== currentMode) stopStudioAudio();
    currentMode = name;
    tabs.forEach(function (tab) {
      var active = tab.getAttribute('data-studio-tab') === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-studio-panel') !== name;
    });
    var m = MODES[name];
    canvasBox.classList.toggle('is-drawable', !!m.drawable);
    if (hintEl) hintEl.textContent = m.hint;
    if (summaryEl) summaryEl.textContent = m.summary;
    m.draw();
  }

  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () {
      activateMode(tab.getAttribute('data-studio-tab'));
    });
    tab.addEventListener('keydown', function (ev) {
      var visibleTabs = tabs.filter(function (t) { return !t.hidden; });
      var vIdx = visibleTabs.indexOf(tab);
      if (vIdx === -1) return;
      var next = null;
      if (ev.key === 'ArrowRight') next = (vIdx + 1) % visibleTabs.length;
      else if (ev.key === 'ArrowLeft') next = (vIdx - 1 + visibleTabs.length) % visibleTabs.length;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = visibleTabs.length - 1;
      if (next !== null) {
        ev.preventDefault();
        visibleTabs[next].focus();
        activateMode(visibleTabs[next].getAttribute('data-studio-tab'));
      }
    });
  });

  canvas.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    MODES[currentMode].onPointerDown(ev);
  });
  canvas.addEventListener('pointermove', function (ev) {
    MODES[currentMode].onPointerMove(ev);
  });
  canvas.addEventListener('pointerup', function (ev) {
    MODES[currentMode].onPointerUp(ev);
  });
  canvas.addEventListener('pointercancel', function (ev) {
    MODES[currentMode].onPointerUp(ev);
  });

  FourierKit.loop(canvas, function (dt) {
    var m = MODES[currentMode];
    m.step(dt);
    m.draw();
  });

  FourierKit.onResize(canvas, function () { MODES[currentMode].draw(); });
  document.addEventListener('creation-app-resize', function () {
    requestAnimationFrame(function () { MODES[currentMode].draw(); });
  });
  window.addEventListener('pagehide', stopStudioAudio);

  document.addEventListener('lesson-level-change', function (ev) {
    var lvl = ev.detail && ev.detail.level;
    if (lvl) applyStudioLevel(lvl);
  });

  var initialLevel = (window.LessonLevels && window.LessonLevels.get && document.querySelector('[data-llv-ready="1"]'))
    ? window.LessonLevels.get()
    : 'understand';
  applyStudioLevel(initialLevel);
  activateMode('threewaves');
})();
