(function () {
  'use strict';

  var MathCore = window.PiCosmosMath;
  var SimKit = window.SimKit;
  if (!MathCore || !SimKit) return;

  var canvas = document.getElementById('pi-cosmos-canvas');
  if (!canvas) return;

  var studioEl = document.getElementById('pi-cosmos-studio');
  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-pi-mode]'));
  var playBtn = document.getElementById('pi-play-btn');
  var stepBtn = document.getElementById('pi-step-btn');
  var resetBtn = document.getElementById('pi-reset-btn');
  var camResetBtn = document.getElementById('pi-cam-reset-btn');
  var speedSlider = document.getElementById('pi-speed-slider');
  var speedOut = document.getElementById('pi-speed-out');
  var paletteSelect = document.getElementById('pi-palette-select');
  var colorBySelect = document.getElementById('pi-colorby-select');
  var depthToggleBtn = document.getElementById('pi-depth-toggle');
  var soundBtn = document.getElementById('pi-sound-btn');
  var volumeSlider = document.getElementById('pi-volume-slider');
  var scaleSelect = document.getElementById('pi-scale-select');
  var bassToggleBtn = document.getElementById('pi-bass-toggle');

  var engineBadge = document.getElementById('pi-engine-badge');
  var ribbonEl = document.getElementById('pi-digit-ribbon');
  var freqStripEl = document.getElementById('pi-freq-strip');
  var telIndexEl = document.getElementById('pi-tel-index');
  var telVectorEl = document.getElementById('pi-tel-vector');
  var telOrderEl = document.getElementById('pi-tel-order');
  var telMusicEl = document.getElementById('pi-tel-music');
  var paneSummaryEl = document.getElementById('pi-pane-summary');

  /* ── Digit Streamer (100k instant + unbounded Chudnovsky Web Worker) ── */
  var rawDigits = (window.PI_DIGITS_100K || MathCore.computePiDigitsChudnovsky(5000)).replace(/\./g, '');
  var digitBuffer = rawDigits;
  var worker = null;
  var workerBusy = false;
  var computedTarget = digitBuffer.length - 1;

  function setEngineBadge(text, isLive) {
    if (!engineBadge) return;
    engineBadge.textContent = text;
    engineBadge.classList.toggle('is-computing', !!isLive);
  }

  function ensureWorker() {
    if (worker || typeof Worker !== 'function' || typeof Blob !== 'function') return worker;
    try {
      var blob = new Blob([MathCore.chudnovskyWorkerSource()], { type: 'application/javascript' });
      var url = URL.createObjectURL(blob);
      worker = new Worker(url);
      worker.onmessage = function (ev) {
        var msg = ev.data || {};
        workerBusy = false;
        if (msg.digits && msg.digits.length > digitBuffer.length) {
          digitBuffer = msg.digits;
          setEngineBadge('Chudnovsky ∞ · ' + (digitBuffer.length - 1).toLocaleString() + ' digits', false);
        } else {
          setEngineBadge('Pi Stream ∞', false);
        }
      };
      worker.onerror = function () {
        workerBusy = false;
        worker = null;
      };
    } catch (e) {
      worker = null;
    }
    return worker;
  }

  function requestMoreDigitsIfNeeded(cursor) {
    if (workerBusy) return;
    if (digitBuffer.length - cursor > 12000) return;

    var increment = digitBuffer.length < 250000 ? 100000 : 150000;
    computedTarget = digitBuffer.length - 1 + increment;
    var w = ensureWorker();
    if (w) {
      workerBusy = true;
      setEngineBadge('Expanding to ' + computedTarget.toLocaleString() + ' digits…', true);
      w.postMessage({ id: Date.now(), count: computedTarget });
    } else {
      workerBusy = true;
      setEngineBadge('Computing ' + computedTarget.toLocaleString() + ' digits…', true);
      setTimeout(function () {
        try {
          digitBuffer = MathCore.computePiDigitsChudnovsky(computedTarget);
          setEngineBadge('Chudnovsky ∞ · ' + (digitBuffer.length - 1).toLocaleString() + ' digits', false);
        } finally {
          workerBusy = false;
        }
      }, 20);
    }
  }

  /* ── Web Audio Procedural Sonifier ──────────────────────────────────── */
  function createSoundEngine() {
    var ctx = null;
    var masterGain = null;
    var compressor = null;
    var echoDelay = null;
    var echoFilter = null;
    var echoFeedback = null;
    var enabled = false;
    var volume = 0.55;
    var lastNoteAt = 0;
    var lastBassAt = 0;

    function initAudio() {
      if (ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = enabled ? volume * 0.42 : 0;

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.2;

      echoDelay = ctx.createDelay(1.0);
      echoDelay.delayTime.value = 0.24;
      echoFilter = ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2200;
      echoFeedback = ctx.createGain();
      echoFeedback.gain.value = 0.24;

      echoDelay.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoDelay);
      echoFilter.connect(masterGain);

      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
      return true;
    }

    function setEnabled(next) {
      enabled = !!next;
      if (enabled) {
        if (!initAudio()) {
          enabled = false;
          return false;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(function () {});
        masterGain.gain.setTargetAtTime(volume * 0.42, ctx.currentTime, 0.03);
      } else if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      }
      return enabled;
    }

    function setVolume(val01) {
      volume = Math.max(0, Math.min(1, Number(val01) || 0));
      if (ctx && masterGain && enabled) {
        masterGain.gain.setTargetAtTime(volume * 0.42, ctx.currentTime, 0.03);
      }
    }

    function playDigit(digit, panX, scaleId, bassOn, avgDigit, totalCount) {
      if (!enabled || !ctx || document.hidden) return;
      if (ctx.state === 'suspended') return;
      var nowMs = performance.now();
      if (nowMs - lastNoteAt < 72) return;
      lastNoteAt = nowMs;

      var now = ctx.currentTime;
      var note = MathCore.noteForDigit(scaleId, digit);

      var osc1 = ctx.createOscillator();
      var osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(note.freq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(note.freq * 2, now);

      var overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.16;

      var env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      var targetNode = masterGain;
      if (typeof ctx.createStereoPanner === 'function') {
        var panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.9, Math.min(0.9, panX * 0.85));
        env.connect(panner);
        panner.connect(masterGain);
        panner.connect(echoDelay);
      } else {
        env.connect(targetNode);
        env.connect(echoDelay);
      }

      osc1.connect(env);
      osc2.connect(overtoneGain);
      overtoneGain.connect(env);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.4);
      osc2.stop(now + 0.4);

      if (bassOn && totalCount % 16 === 0 && nowMs - lastBassAt > 420) {
        lastBassAt = nowMs;
        var bass = MathCore.bassNoteForCentroid(avgDigit, scaleId);
        var bOsc = ctx.createOscillator();
        var bEnv = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bass.freq, now);
        bEnv.gain.setValueAtTime(0.0001, now);
        bEnv.gain.linearRampToValueAtTime(0.16, now + 0.06);
        bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
        bOsc.connect(bEnv);
        bEnv.connect(masterGain);
        bOsc.start(now);
        bOsc.stop(now + 1.2);
      }
    }

    return {
      setEnabled: setEnabled,
      setVolume: setVolume,
      playDigit: playDigit,
      isEnabled: function () { return enabled; }
    };
  }

  var sound = createSoundEngine();

  /* ── Trajectory & Simulation State ──────────────────────────────────── */
  var HISTORY_CAP = 14000;
  var TAIL_CAP = 2400;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = {
    mode: 'walk3d',
    running: !reducedMotion,
    speedDps: 12,
    paletteId: 'spectral',
    colorBy: 'digit',
    depthFx: true,
    scaleId: 'pentatonic',
    bassOn: true,

    cursor: 0,
    totalDigits: 0,
    digitSum: 0,
    currentDigit: 3,
    prevDigit: 3,
    currTurnNorm: 0,
    counts: new Array(10).fill(0),
    transitions: Array.from({ length: 10 }, function () { return new Array(10).fill(0); }),

    pos2D: { x: 0, y: 0 },
    pos3D: { x: 0, y: 0, z: 0 },
    pos4D: { x: 0, y: 0, z: 0, w: 0 },
    maxR2D: 4,
    maxR3D: 4,
    maxR4D: 4,

    history: [],
    liveTail: [],
    transitionEvents: [],

    cam: {
      yaw: 0.55,
      pitch: 0.34,
      distance: 14,
      tx: 0,
      ty: 0,
      tz: 0,
      zoomFactor: 1,
      pan2X: 0,
      pan2Y: 0,
      zoom2D: 1,
      angleXW: 0,
      angleZW: 0,
      pointerX: 0,
      pointerY: 0,
      dragging: false
    },

    sparkProgress: 1,
    lastTransition: null,
    accumulator: 0,
    uiThrottleMs: 0,
    timeSec: 0
  };

  /* ── Starfield & Offscreen Mandala Buffer ───────────────────────────── */
  var STARS = [];
  for (var si = 0; si < 84; si++) {
    STARS.push({
      x: SimKit.noise.hash(si, 11),
      y: SimKit.noise.hash(si, 29),
      z: 0.25 + SimKit.noise.hash(si, 47) * 0.75,
      size: 0.6 + SimKit.noise.hash(si, 73) * 1.4,
      phase: SimKit.noise.hash(si, 97) * Math.PI * 2
    });
  }

  var mandalaCanvas = document.createElement('canvas');
  var mandalaCtx = mandalaCanvas.getContext('2d');
  var mandalaDirty = true;

  function mandalaPointFor(digit, occCount, cx, cy, ringR) {
    var baseAngle = (Math.PI * 2 * digit) / 10 - Math.PI / 2;
    var sectorHalf = (Math.PI * 2) / 10 * 0.38;
    var jitter = (((occCount * 0.618033988749895) % 1) - 0.5) * 2 * sectorHalf;
    var a = baseAngle + jitter;
    return {
      x: cx + Math.cos(a) * ringR,
      y: cy + Math.sin(a) * ringR,
      angle: a
    };
  }

  function drawMandalaChord(ctx, ev, cx, cy, ringR, alpha) {
    var p0 = mandalaPointFor(ev.from, ev.fromOcc, cx, cy, ringR);
    var p1 = mandalaPointFor(ev.to, ev.toOcc, cx, cy, ringR);
    var c = MathCore.colorForSegment(
      state.paletteId,
      state.colorBy,
      ev.to,
      0.5 + 0.4 * Math.sin(ev.idx * 0.05),
      ev.turn,
      (ev.idx % 120) / 120
    );

    // Subtle curvature pull toward center with deterministic twist
    var midPull = 0.14 + ev.turn * 0.18;
    var ctrlX = cx + ((p0.x + p1.x) * 0.5 - cx) * midPull;
    var ctrlY = cy + ((p0.y + p1.y) * 0.5 - cy) * midPull;

    ctx.strokeStyle = 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, p1.x, p1.y);
    ctx.stroke();
    return { p0: p0, p1: p1, ctrlX: ctrlX, ctrlY: ctrlY, color: c };
  }

  function rebuildMandalaBuffer(w, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pw = Math.max(1, Math.floor(w * dpr));
    var ph = Math.max(1, Math.floor(h * dpr));
    if (mandalaCanvas.width !== pw || mandalaCanvas.height !== ph) {
      mandalaCanvas.width = pw;
      mandalaCanvas.height = ph;
    }
    mandalaCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mandalaCtx.clearRect(0, 0, w, h);

    var cx = w * 0.5;
    var cy = h * 0.5;
    var ringR = Math.min(w, h) * 0.37;
    var events = state.transitionEvents;
    mandalaCtx.save();
    mandalaCtx.globalCompositeOperation = 'lighter';
    var start = Math.max(0, events.length - 3600);
    for (var i = start; i < events.length; i++) {
      var ageFrac = (i - start) / Math.max(1, events.length - start);
      var alpha = 0.08 + ageFrac * 0.22;
      drawMandalaChord(mandalaCtx, events[i], cx, cy, ringR, alpha);
    }
    mandalaCtx.restore();
    mandalaDirty = false;
  }

  /* ── Advance One Digit ──────────────────────────────────────────────── */
  function advanceDigit(emitSound) {
    requestMoreDigitsIfNeeded(state.cursor);
    if (state.cursor >= digitBuffer.length) return false;

    var ch = digitBuffer.charCodeAt(state.cursor) - 48;
    if (ch < 0 || ch > 9) {
      state.cursor++;
      return false;
    }

    var prev = state.totalDigits > 0 ? state.currentDigit : ch;
    var turnNorm = state.totalDigits > 0 ? ((ch - prev + 10) % 10) / 10 : 0;

    state.cursor++;
    state.totalDigits++;
    state.digitSum += ch;
    state.prevDigit = prev;
    state.currentDigit = ch;
    state.currTurnNorm = turnNorm;
    state.counts[ch]++;

    var v2 = MathCore.digitVector2D(ch);
    var v3 = MathCore.digitVector3D(ch);
    var v4 = MathCore.digitVector4D(ch, prev);

    state.pos2D.x += v2.x;
    state.pos2D.y += v2.y;
    state.pos3D.x += v3.x;
    state.pos3D.y += v3.y;
    state.pos3D.z += v3.z;
    state.pos4D.x += v4.x;
    state.pos4D.y += v4.y;
    state.pos4D.z += v4.z;
    state.pos4D.w += v4.w;

    state.maxR2D = Math.max(state.maxR2D, Math.hypot(state.pos2D.x, state.pos2D.y));
    state.maxR3D = Math.max(state.maxR3D, Math.hypot(state.pos3D.x, state.pos3D.y, state.pos3D.z));
    state.maxR4D = Math.max(state.maxR4D, Math.hypot(state.pos4D.x, state.pos4D.y, state.pos4D.z, state.pos4D.w));

    var pt = {
      x2: state.pos2D.x,
      y2: state.pos2D.y,
      x3: state.pos3D.x,
      y3: state.pos3D.y,
      z3: state.pos3D.z,
      x4: state.pos4D.x,
      y4: state.pos4D.y,
      z4: state.pos4D.z,
      w4: state.pos4D.w,
      d: ch,
      prev: prev,
      turn: turnNorm,
      idx: state.totalDigits
    };

    state.history.push(pt);
    if (state.history.length >= HISTORY_CAP) {
      var compacted = [];
      var half = HISTORY_CAP >> 1;
      for (var k = 0; k < half; k += 2) compacted.push(state.history[k]);
      for (var m = half; m < state.history.length; m++) compacted.push(state.history[m]);
      state.history = compacted;
    }

    state.liveTail.push(pt);
    if (state.liveTail.length > TAIL_CAP) state.liveTail.shift();

    if (state.totalDigits > 1) {
      state.transitions[prev][ch]++;
      var ev = {
        from: prev,
        to: ch,
        fromOcc: state.counts[prev],
        toOcc: state.counts[ch],
        turn: turnNorm,
        idx: state.totalDigits
      };
      state.transitionEvents.push(ev);
      if (state.transitionEvents.length > 4200) state.transitionEvents.shift();
      state.lastTransition = ev;
      state.sparkProgress = 0;

      if (!mandalaDirty && viewW > 0 && viewH > 0 && state.mode === 'mandala') {
        var cx = viewW * 0.5;
        var cy = viewH * 0.5;
        var ringR = Math.min(viewW, viewH) * 0.37;
        mandalaCtx.save();
        mandalaCtx.globalCompositeOperation = 'lighter';
        drawMandalaChord(mandalaCtx, ev, cx, cy, ringR, 0.24);
        mandalaCtx.restore();
      }
    }

    if (emitSound) {
      var avg = state.digitSum / state.totalDigits;
      sound.playDigit(ch, v3.x, state.scaleId, state.bassOn, avg, state.totalDigits);
    }

    return true;
  }

  function seedSimulation(count) {
    state.cursor = 0;
    state.totalDigits = 0;
    state.digitSum = 0;
    state.currentDigit = 3;
    state.prevDigit = 3;
    state.currTurnNorm = 0;
    state.counts.fill(0);
    for (var i = 0; i < 10; i++) state.transitions[i].fill(0);
    state.pos2D = { x: 0, y: 0 };
    state.pos3D = { x: 0, y: 0, z: 0 };
    state.pos4D = { x: 0, y: 0, z: 0, w: 0 };
    state.maxR2D = 4;
    state.maxR3D = 4;
    state.maxR4D = 4;
    state.history = [{ x2: 0, y2: 0, x3: 0, y3: 0, z3: 0, x4: 0, y4: 0, z4: 0, w4: 0, d: 3, prev: 3, turn: 0, idx: 0 }];
    state.liveTail = [state.history[0]];
    state.transitionEvents = [];
    state.lastTransition = null;
    state.accumulator = 0;
    mandalaDirty = true;

    for (var s = 0; s < count; s++) advanceDigit(false);
    updateTelemetry(true);
  }

  /* ── Canvas Setup & Rendering ───────────────────────────────────────── */
  var ctx, viewW = 640, viewH = 330;
  var stage = SimKit.canvas2d(canvas, {
    onResize: function (rCtx, w, h) {
      ctx = rCtx;
      viewW = w;
      viewH = h;
      mandalaDirty = true;
      renderFrame();
    }
  });

  function drawStarfield(w, h) {
    var grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, '#0c1630');
    grad.addColorStop(0.55, '#050a18');
    grad.addColorStop(1, '#02040b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (!state.depthFx) return;

    var pxShift = (state.cam.yaw * 22 + state.cam.pointerX * 16);
    var pyShift = (state.cam.pitch * 18 + state.cam.pointerY * 14);
    for (var i = 0; i < STARS.length; i++) {
      var st = STARS[i];
      var sx = ((st.x * w - pxShift * st.z) % w + w) % w;
      var sy = ((st.y * h + pyShift * st.z) % h + h) % h;
      var twinkle = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(state.timeSec * 1.4 + st.phase));
      ctx.fillStyle = 'rgba(203, 213, 225, ' + (twinkle * st.z).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, st.size * st.z, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawArrow2D(x1, y1, x2, y2, color, width, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - 0.42), y2 - headLen * Math.sin(angle - 0.42));
    ctx.lineTo(x2 - headLen * Math.cos(angle + 0.42), y2 - headLen * Math.sin(angle + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCompassInset(w, h, activeDigit, is3D) {
    var r = Math.min(44, Math.max(30, Math.min(w, h) * 0.12));
    var cx = 18 + r;
    var cy = h - 18 - r;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 15, 32, 0.76)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (var d = 0; d < 10; d++) {
      var v2 = MathCore.digitVector2D(d);
      var isActive = d === activeDigit;
      var c = MathCore.colorForSegment(state.paletteId, 'digit', d, 0.5, 0, 0);
      var spokeR = isActive ? r - 2 : r * 0.72;
      var px = cx + v2.x * spokeR;
      var py = cy + v2.y * spokeR;
      ctx.strokeStyle = isActive ? c.css : 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',0.38)';
      ctx.lineWidth = isActive ? 2.4 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = isActive ? '#f8fafc' : 'rgba(203, 213, 225, 0.65)';
      ctx.font = (isActive ? '700 10px' : '600 9px') + ' "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d), cx + v2.x * (r - 1), cy + v2.y * (r - 1));
    }

    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '600 9px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(is3D ? '3D ANTIPRISM' : '10-SPOKE ROSE', cx + r + 12, cy - 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('36°/digit', cx + r + 12, cy + 9);
    ctx.restore();
  }

  /* ── Mode 1: 3D Vector Walk ─────────────────────────────────────────── */
  function renderWalk3D(w, h) {
    var cx = w * 0.5;
    var cy = h * 0.5;
    var pts = state.history;
    var n = pts.length;
    if (n < 2) return;

    var head = pts[n - 1];
    state.cam.tx += (head.x3 * 0.36 - state.cam.tx) * 0.08;
    state.cam.ty += (head.y3 * 0.36 - state.cam.ty) * 0.08;
    state.cam.tz += (head.z3 * 0.36 - state.cam.tz) * 0.08;

    var targetDist = Math.max(7.5, state.maxR3D * 2.15) / state.cam.zoomFactor;
    state.cam.distance += (targetDist - state.cam.distance) * 0.08;
    var baseScale = Math.min(w, h) * 0.34;

    // Reference axes + equatorial unit circle
    var axisLen = Math.max(3, state.maxR3D * 0.55);
    var origP = MathCore.project3D({ x: 0, y: 0, z: 0 }, state.cam, cx, cy, baseScale);
    var axes = [
      { pt: { x: axisLen, y: 0, z: 0 }, col: 'rgba(248, 113, 113, 0.25)' },
      { pt: { x: 0, y: axisLen, z: 0 }, col: 'rgba(74, 222, 128, 0.25)' },
      { pt: { x: 0, y: 0, z: axisLen }, col: 'rgba(96, 165, 250, 0.25)' }
    ];
    if (origP.visible) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      for (var a = 0; a < axes.length; a++) {
        var ep = MathCore.project3D(axes[a].pt, state.cam, cx, cy, baseScale);
        if (!ep.visible) continue;
        ctx.strokeStyle = axes[a].col;
        ctx.beginPath();
        ctx.moveTo(origP.sx, origP.sy);
        ctx.lineTo(ep.sx, ep.sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Project points & compute depth range
    var projected = new Array(n);
    var minD = Infinity;
    var maxD = -Infinity;
    for (var i = 0; i < n; i++) {
      var p = pts[i];
      var pr = MathCore.project3D({ x: p.x3, y: p.y3, z: p.z3 }, state.cam, cx, cy, baseScale);
      projected[i] = pr;
      if (pr.visible) {
        if (pr.depth < minD) minD = pr.depth;
        if (pr.depth > maxD) maxD = pr.depth;
      }
    }
    var depthSpan = Math.max(0.5, maxD - minD);

    // Draw trajectory ribbon
    for (var j = 1; j < n; j++) {
      var pA = projected[j - 1];
      var pB = projected[j];
      if (!pA.visible || !pB.visible) continue;
      var ptB = pts[j];
      var depthNorm = 1 - (pB.depth - minD) / depthSpan;
      var col = MathCore.colorForSegment(
        state.paletteId,
        state.colorBy,
        ptB.d,
        depthNorm,
        ptB.turn,
        (ptB.idx % 160) / 160
      );
      var recency = j / n;
      var alpha = state.depthFx
        ? Math.min(0.95, 0.18 + depthNorm * 0.45 + recency * 0.32)
        : Math.min(0.92, 0.35 + recency * 0.5);
      ctx.strokeStyle = 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',' + alpha.toFixed(2) + ')';
      ctx.lineWidth = state.depthFx ? (0.85 + depthNorm * 1.65) : 1.5;
      ctx.beginPath();
      ctx.moveTo(pA.sx, pA.sy);
      ctx.lineTo(pB.sx, pB.sy);
      ctx.stroke();
    }

    // Luminous glowing live tail
    var tail = state.liveTail;
    var tailCount = Math.min(tail.length, 48);
    if (tailCount > 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var prevProj = null;
      for (var t = tail.length - tailCount; t < tail.length; t++) {
        var tp = tail[t];
        var tProj = MathCore.project3D({ x: tp.x3, y: tp.y3, z: tp.z3 }, state.cam, cx, cy, baseScale);
        if (prevProj && prevProj.visible && tProj.visible) {
          var frac = (t - (tail.length - tailCount)) / tailCount;
          var tc = MathCore.colorForSegment(state.paletteId, state.colorBy, tp.d, frac, tp.turn, (tp.idx % 160) / 160);
          ctx.strokeStyle = 'rgba(' + tc.r + ',' + tc.g + ',' + tc.b + ',' + (0.15 + frac * 0.65).toFixed(2) + ')';
          ctx.lineWidth = 1.6 + frac * 2.4;
          ctx.beginPath();
          ctx.moveTo(prevProj.sx, prevProj.sy);
          ctx.lineTo(tProj.sx, tProj.sy);
          ctx.stroke();
        }
        prevProj = tProj;
      }
      ctx.restore();
    }

    // Resultant vector R from origin to tip + active unit vector v_d
    var tipProj = projected[n - 1];
    if (origP.visible && tipProj.visible) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(origP.sx, origP.sy);
      ctx.lineTo(tipProj.sx, tipProj.sy);
      ctx.stroke();
      ctx.restore();

      var v3 = MathCore.digitVector3D(state.currentDigit);
      var arrowTip = MathCore.project3D(
        { x: head.x3 + v3.x * 1.4, y: head.y3 + v3.y * 1.4, z: head.z3 + v3.z * 1.4 },
        state.cam,
        cx,
        cy,
        baseScale
      );
      var activeCol = MathCore.colorForSegment(state.paletteId, 'digit', state.currentDigit, 1, state.currTurnNorm, 0);
      if (arrowTip.visible) {
        drawArrow2D(tipProj.sx, tipProj.sy, arrowTip.sx, arrowTip.sy, '#f8fafc', 2.2, 8);
      }

      ctx.save();
      ctx.fillStyle = activeCol.css;
      ctx.shadowColor = activeCol.css;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(tipProj.sx, tipProj.sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCompassInset(w, h, state.currentDigit, true);
  }

  /* ── Mode 2: 2D Compass Walk ────────────────────────────────────────── */
  function renderWalk2D(w, h) {
    var cx = w * 0.5 + state.cam.pan2X;
    var cy = h * 0.5 + state.cam.pan2Y;
    var scale = (Math.min(w, h) * 0.39 / Math.max(5, state.maxR2D)) * state.cam.zoom2D;
    var pts = state.history;
    var n = pts.length;

    // 10-spoke ordered polar coordinate frame
    var gridR = Math.max(w, h) * 0.44;
    ctx.save();
    for (var ring = 1; ring <= 4; ring++) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, (gridR * ring) / 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (var d = 0; d < 10; d++) {
      var v = MathCore.digitVector2D(d);
      var isCurr = d === state.currentDigit;
      ctx.strokeStyle = isCurr ? 'rgba(248, 250, 252, 0.35)' : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = isCurr ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + v.x * gridR, cy + v.y * gridR);
      ctx.stroke();

      var lx = cx + v.x * Math.min(w * 0.44, h * 0.44);
      var ly = cy + v.y * Math.min(w * 0.44, h * 0.44);
      var dc = MathCore.colorForSegment(state.paletteId, 'digit', d, 0.5, 0, 0);
      ctx.fillStyle = isCurr ? '#ffffff' : 'rgba(' + dc.r + ',' + dc.g + ',' + dc.b + ',0.78)';
      ctx.font = (isCurr ? '700 12px' : '600 10px') + ' "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d + ' (' + v.angleDeg + '°)', lx, ly);
    }
    ctx.restore();

    if (n < 2) return;
    for (var i = 1; i < n; i++) {
      var a = pts[i - 1];
      var b = pts[i];
      var frac = i / n;
      var col = MathCore.colorForSegment(state.paletteId, state.colorBy, b.d, frac, b.turn, (b.idx % 160) / 160);
      ctx.strokeStyle = 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',' + (0.24 + frac * 0.7).toFixed(2) + ')';
      ctx.lineWidth = 1.2 + frac * 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + a.x2 * scale, cy + a.y2 * scale);
      ctx.lineTo(cx + b.x2 * scale, cy + b.y2 * scale);
      ctx.stroke();
    }

    var tip = pts[n - 1];
    var tipX = cx + tip.x2 * scale;
    var tipY = cy + tip.y2 * scale;

    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.restore();

    var activeV = MathCore.digitVector2D(state.currentDigit);
    var activeScale = Math.max(20, Math.min(44, scale * 1.4));
    drawArrow2D(tipX, tipY, tipX + activeV.x * activeScale, tipY + activeV.y * activeScale, '#f8fafc', 2.2, 8);

    var headCol = MathCore.colorForSegment(state.paletteId, 'digit', state.currentDigit, 1, state.currTurnNorm, 0);
    ctx.save();
    ctx.fillStyle = headCol.css;
    ctx.shadowColor = headCol.css;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ── Mode 3: Chord Mandala ──────────────────────────────────────────── */
  function renderMandala(w, h) {
    if (mandalaDirty) rebuildMandalaBuffer(w, h);

    var px = state.cam.pointerX * 8;
    var py = state.cam.pointerY * 6;
    ctx.drawImage(mandalaCanvas, px, py, w, h);

    var cx = w * 0.5 + px;
    var cy = h * 0.5 + py;
    var ringR = Math.min(w, h) * 0.37;
    var total = Math.max(1, state.totalDigits);

    // Outer proportional 0..9 digit arcs
    for (var d = 0; d < 10; d++) {
      var centerA = (Math.PI * 2 * d) / 10 - Math.PI / 2;
      var span = (Math.PI * 2) / 10 * 0.78;
      var share = state.counts[d] / total;
      var isCurr = d === state.currentDigit;
      var col = MathCore.colorForSegment(state.paletteId, 'digit', d, 0.5, 0, 0);

      ctx.strokeStyle = isCurr ? '#ffffff' : col.css;
      ctx.lineWidth = 4 + share * 34 + (isCurr ? 2.5 : 0);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, ringR + 8, centerA - span * 0.5, centerA + span * 0.5);
      ctx.stroke();

      var labelR = ringR + 28;
      var lx = cx + Math.cos(centerA) * labelR;
      var ly = cy + Math.sin(centerA) * labelR;
      ctx.fillStyle = isCurr ? '#ffffff' : 'rgba(226, 232, 240, 0.85)';
      ctx.font = (isCurr ? '800 13px' : '600 11px') + ' "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d), lx, ly);
    }

    // Active glowing Bezier transition + traveling vector spark
    if (state.lastTransition) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var geom = drawMandalaChord(ctx, state.lastTransition, cx, cy, ringR, 0.88);
      var t = Math.min(1, state.sparkProgress);
      var omt = 1 - t;
      var sx = omt * omt * geom.p0.x + 2 * omt * t * geom.ctrlX + t * t * geom.p1.x;
      var sy = omt * omt * geom.p0.y + 2 * omt * t * geom.ctrlY + t * t * geom.p1.y;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = geom.color.css;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ── Mode 4: 4D Hyper-Tunnel ────────────────────────────────────────── */
  function renderHyper4D(w, h) {
    var cx = w * 0.5;
    var cy = h * 0.5;
    var tail = state.liveTail;
    var count = Math.min(tail.length, 380);
    if (count < 2) return;

    var head = tail[tail.length - 1];
    var cam4 = {
      yaw: state.cam.yaw * 0.35 + state.cam.pointerX * 0.35,
      pitch: state.cam.pitch * 0.35 + state.cam.pointerY * 0.3,
      distance: 10.5 / state.cam.zoomFactor,
      tx: 0,
      ty: 0,
      tz: 0
    };
    var baseScale = Math.min(w, h) * 0.35;
    var prevProj = null;

    // 4D stereographic ring reference
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var s = 0; s <= 10; s++) {
      var v4r = MathCore.digitVector4D(s % 10, 0);
      var rr = MathCore.rotate4D(v4r.x * 2.2, v4r.y * 2.2, v4r.z * 2.2, v4r.w * 2.2, state.cam.angleXW, state.cam.angleZW);
      var rp = MathCore.project3D(rr, cam4, cx, cy, baseScale);
      if (!rp.visible) continue;
      if (s === 0) ctx.moveTo(rp.sx, rp.sy);
      else ctx.lineTo(rp.sx, rp.sy);
    }
    ctx.stroke();
    ctx.restore();

    for (var i = tail.length - count; i < tail.length; i++) {
      var pt = tail[i];
      var frac = (i - (tail.length - count)) / count;
      var dx = (pt.x4 - head.x4) * 0.42;
      var dy = (pt.y4 - head.y4) * 0.42;
      var dz = (pt.z4 - head.z4) * 0.42 - (1 - frac) * 4.5;
      var dw = (pt.w4 - head.w4) * 0.42;

      var rot = MathCore.rotate4D(dx, dy, dz, dw, state.cam.angleXW, state.cam.angleZW);
      var pr = MathCore.project3D(rot, cam4, cx, cy, baseScale);
      if (prevProj && prevProj.visible && pr.visible) {
        var col = MathCore.colorForSegment(state.paletteId, state.colorBy, pt.d, frac, pt.turn, (pt.idx % 120) / 120);
        ctx.strokeStyle = 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',' + (0.14 + frac * 0.8).toFixed(2) + ')';
        ctx.lineWidth = 1 + frac * 2.5 * Math.min(1.6, rot.factor4D * 0.65);
        ctx.beginPath();
        ctx.moveTo(prevProj.sx, prevProj.sy);
        ctx.lineTo(pr.sx, pr.sy);
        ctx.stroke();
      }
      prevProj = pr;
    }

    if (prevProj && prevProj.visible) {
      var headC = MathCore.colorForSegment(state.paletteId, 'digit', state.currentDigit, 1, state.currTurnNorm, 0);
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = headC.css;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(prevProj.sx, prevProj.sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
    ctx.font = '600 10px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(
      'XW ' + ((state.cam.angleXW * 180 / Math.PI) % 360).toFixed(0) + '° · ZW ' + ((state.cam.angleZW * 180 / Math.PI) % 360).toFixed(0) + '°',
      16,
      h - 16
    );
    ctx.restore();
  }

  function renderFrame() {
    if (!ctx || viewW <= 0 || viewH <= 0) return;
    drawStarfield(viewW, viewH);
    if (state.mode === 'walk3d') renderWalk3D(viewW, viewH);
    else if (state.mode === 'walk2d') renderWalk2D(viewW, viewH);
    else if (state.mode === 'mandala') renderMandala(viewW, viewH);
    else renderHyper4D(viewW, viewH);
  }

  /* ── Telemetry & UI Rendering ───────────────────────────────────────── */
  function buildFreqStrip() {
    if (!freqStripEl) return;
    freqStripEl.innerHTML = '';
    for (var d = 0; d < 10; d++) {
      var cell = document.createElement('div');
      cell.className = 'pi-freq-cell';
      cell.setAttribute('data-pi-cell', String(d));

      var bar = document.createElement('span');
      bar.className = 'pi-freq-bar';

      var num = document.createElement('strong');
      num.className = 'pi-freq-digit';
      num.textContent = String(d);

      var note = document.createElement('span');
      note.className = 'pi-freq-note';

      var pct = document.createElement('span');
      pct.className = 'pi-freq-pct';
      pct.textContent = '10.0%';

      cell.append(bar, num, note, pct);
      freqStripEl.append(cell);
    }
  }

  function updateFreqStrip() {
    if (!freqStripEl) return;
    var pcts = MathCore.digitPercentages(state.counts, state.totalDigits);
    var cells = freqStripEl.children;
    for (var d = 0; d < 10; d++) {
      var cell = cells[d];
      if (!cell) continue;
      var c = MathCore.colorForSegment(state.paletteId, 'digit', d, 0.5, 0, 0);
      var note = MathCore.noteForDigit(state.scaleId, d);
      cell.classList.toggle('is-active', d === state.currentDigit);
      cell.style.setProperty('--cell-color', c.css);
      cell.children[0].style.height = Math.max(14, Math.min(100, pcts[d] * 5.2)) + '%';
      cell.children[2].textContent = note.name;
      cell.children[3].textContent = pcts[d].toFixed(1) + '%';
    }
  }

  function updateRibbon() {
    if (!ribbonEl) return;
    var idx = Math.max(0, state.cursor - 1);
    var leftStart = Math.max(0, idx - 18);
    var leftStr = digitBuffer.slice(leftStart, idx);
    if (leftStart === 0 && leftStr.length > 0) leftStr = '3.' + leftStr.slice(1);
    var currChar = idx === 0 ? '3.' : digitBuffer.charAt(idx);
    var rightStr = digitBuffer.slice(idx + 1, idx + 15);
    var activeC = MathCore.colorForSegment(state.paletteId, 'digit', state.currentDigit, 1, state.currTurnNorm, 0);

    ribbonEl.innerHTML =
      '<span class="pi-ribbon-tag">#' + state.totalDigits.toLocaleString() + '</span>' +
      '<span class="pi-ribbon-past">' + (leftStart > 0 ? '…' : '') + leftStr + '</span>' +
      '<span class="pi-ribbon-now" style="background:' + activeC.css + ';">' + currChar + '</span>' +
      '<span class="pi-ribbon-next">' + rightStr + '…</span>';
  }

  function updateTelemetry(force) {
    var now = performance.now();
    if (!force && now - state.uiThrottleMs < 90) return;
    state.uiThrottleMs = now;

    if (telIndexEl) {
      telIndexEl.textContent = '#' + state.totalDigits.toLocaleString() + ' · Digit ' + state.currentDigit;
    }
    if (telVectorEl) {
      if (state.mode === 'walk2d') {
        var v2 = MathCore.digitVector2D(state.currentDigit);
        telVectorEl.textContent = '(' + v2.x.toFixed(2) + ', ' + v2.y.toFixed(2) + ') · ' + v2.angleDeg + '°';
      } else {
        var v3 = MathCore.digitVector3D(state.currentDigit);
        telVectorEl.textContent = '(' + v3.x.toFixed(2) + ', ' + v3.y.toFixed(2) + ', ' + v3.z.toFixed(2) + ')';
      }
    }
    if (telOrderEl) {
      var hBits = MathCore.shannonEntropy(state.counts, state.totalDigits);
      var balance = MathCore.orderBalanceScore(state.counts, state.totalDigits);
      telOrderEl.textContent = hBits.toFixed(2) + ' bits · ' + balance.toFixed(1) + '%';
    }
    if (telMusicEl) {
      var note = MathCore.noteForDigit(state.scaleId, state.currentDigit);
      telMusicEl.textContent = note.label;
    }

    updateRibbon();
    updateFreqStrip();
  }

  /* ── Animation Loop ─────────────────────────────────────────────────── */
  var loop = SimKit.loop(function (dt) {
    state.timeSec += dt;
    state.sparkProgress = Math.min(1, state.sparkProgress + dt * 5.2);

    if (!state.cam.dragging && !reducedMotion) {
      state.cam.yaw += dt * 0.22;
      state.cam.angleXW += dt * 0.34;
      state.cam.angleZW += dt * 0.21;
    }

    if (state.running) {
      state.accumulator += dt * state.speedDps;
      var steps = Math.min(80, Math.floor(state.accumulator));
      state.accumulator -= steps;
      for (var i = 0; i < steps; i++) {
        if (!advanceDigit(i === steps - 1)) break;
      }
      if (steps > 0) updateTelemetry(false);
    }

    renderFrame();
  }, { el: canvas, maxDt: 0.05 });

  /* ── Pointer Orbit / Pan / Zoom ─────────────────────────────────────── */
  var lastPtr = null;
  canvas.addEventListener('pointerdown', function (ev) {
    state.cam.dragging = true;
    lastPtr = { x: ev.clientX, y: ev.clientY };
    if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', function (ev) {
    var rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      state.cam.pointerX = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
      state.cam.pointerY = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    if (!state.cam.dragging || !lastPtr) return;
    var dx = ev.clientX - lastPtr.x;
    var dy = ev.clientY - lastPtr.y;
    lastPtr = { x: ev.clientX, y: ev.clientY };
    if (state.mode === 'walk2d') {
      state.cam.pan2X += dx;
      state.cam.pan2Y += dy;
    } else if (state.mode === 'hyper4d') {
      state.cam.angleXW += dx * 0.008;
      state.cam.angleZW += dy * 0.008;
    } else {
      state.cam.yaw += dx * 0.008;
      state.cam.pitch = Math.max(-1.35, Math.min(1.35, state.cam.pitch + dy * 0.008));
    }
  });
  function stopDrag(ev) {
    state.cam.dragging = false;
    lastPtr = null;
    if (ev && canvas.releasePointerCapture && canvas.hasPointerCapture && canvas.hasPointerCapture(ev.pointerId)) {
      canvas.releasePointerCapture(ev.pointerId);
    }
  }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    var factor = ev.deltaY < 0 ? 1.1 : 0.91;
    if (state.mode === 'walk2d') {
      state.cam.zoom2D = Math.max(0.35, Math.min(8, state.cam.zoom2D * factor));
    } else {
      state.cam.zoomFactor = Math.max(0.35, Math.min(6, state.cam.zoomFactor * factor));
    }
  }, { passive: false });

  function resetCamera() {
    state.cam.yaw = 0.55;
    state.cam.pitch = 0.34;
    state.cam.zoomFactor = 1;
    state.cam.pan2X = 0;
    state.cam.pan2Y = 0;
    state.cam.zoom2D = 1;
  }

  /* ── Control Bindings ───────────────────────────────────────────────── */
  var MODE_NOTES = {
    walk3d: '10 antiprism unit vectors (0–9) walk infinitely through 3D depth with zero directional drift.',
    walk2d: 'Ordered 10-spoke polar compass (36° per digit) turns irrational digits into a planar trajectory.',
    mandala: 'Each transition (dₙ₋₁ → dₙ) weaves a luminous Bézier chord across 10 ordered outer arcs.',
    hyper4d: '4D (x,y,z,w) digit vectors rotate through XW/ZW planes and project into a stereographic tunnel.'
  };

  function setMode(mode) {
    state.mode = mode;
    modeButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-pi-mode') === mode;
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    if (mode === 'mandala') mandalaDirty = true;
    if (paneSummaryEl) paneSummaryEl.textContent = MODE_NOTES[mode] || '';
    updateTelemetry(true);
    renderFrame();
  }

  modeButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      setMode(btn.getAttribute('data-pi-mode'));
    });
    btn.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        var nextIdx = (idx + (ev.key === 'ArrowRight' ? 1 : -1) + modeButtons.length) % modeButtons.length;
        modeButtons[nextIdx].focus();
        setMode(modeButtons[nextIdx].getAttribute('data-pi-mode'));
      }
    });
  });

  function syncPlayButton() {
    if (!playBtn) return;
    playBtn.textContent = state.running ? 'Pause' : 'Play ∞';
    playBtn.setAttribute('aria-pressed', String(state.running));
  }

  if (playBtn) {
    playBtn.addEventListener('click', function () {
      state.running = !state.running;
      syncPlayButton();
      if (state.running) loop.resume();
      else updateTelemetry(true);
    });
  }

  if (stepBtn) {
    stepBtn.addEventListener('click', function () {
      state.running = false;
      syncPlayButton();
      advanceDigit(true);
      updateTelemetry(true);
      renderFrame();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      seedSimulation(64);
      resetCamera();
      renderFrame();
    });
  }

  if (camResetBtn) {
    camResetBtn.addEventListener('click', function () {
      resetCamera();
      renderFrame();
    });
  }

  function sliderToDps(val) {
    var t = Math.max(0, Math.min(1, Number(val) / 100));
    return Math.round(1 + Math.pow(t, 2.3) * 599);
  }

  if (speedSlider) {
    var applySpeed = function () {
      state.speedDps = sliderToDps(speedSlider.value);
      if (speedOut) speedOut.textContent = state.speedDps + ' d/s';
    };
    speedSlider.addEventListener('input', applySpeed);
    applySpeed();
  }

  if (paletteSelect) {
    paletteSelect.addEventListener('change', function () {
      state.paletteId = paletteSelect.value;
      mandalaDirty = true;
      updateTelemetry(true);
      renderFrame();
    });
  }

  if (colorBySelect) {
    colorBySelect.addEventListener('change', function () {
      state.colorBy = colorBySelect.value;
      mandalaDirty = true;
      updateTelemetry(true);
      renderFrame();
    });
  }

  if (depthToggleBtn) {
    depthToggleBtn.addEventListener('click', function () {
      state.depthFx = !state.depthFx;
      depthToggleBtn.setAttribute('aria-pressed', String(state.depthFx));
      depthToggleBtn.textContent = state.depthFx ? 'Depth FX: On' : 'Depth FX: Off';
      renderFrame();
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      var active = sound.setEnabled(!sound.isEnabled());
      soundBtn.setAttribute('aria-pressed', String(active));
      soundBtn.textContent = active ? 'Sound: On' : 'Sound: Off';
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener('input', function () {
      sound.setVolume(Number(volumeSlider.value) / 100);
    });
  }

  if (scaleSelect) {
    scaleSelect.addEventListener('change', function () {
      state.scaleId = scaleSelect.value;
      updateTelemetry(true);
    });
  }

  if (bassToggleBtn) {
    bassToggleBtn.addEventListener('click', function () {
      state.bassOn = !state.bassOn;
      bassToggleBtn.setAttribute('aria-pressed', String(state.bassOn));
      bassToggleBtn.textContent = state.bassOn ? 'Bass Drone: On' : 'Bass Drone: Off';
    });
  }

  if (studioEl) {
    studioEl.addEventListener('keydown', function (ev) {
      if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
      if (ev.code === 'Space') {
        ev.preventDefault();
        if (playBtn) playBtn.click();
      } else if (ev.key === 'm' || ev.key === 'M') {
        if (soundBtn) soundBtn.click();
      } else if (ev.key === 'r' || ev.key === 'R') {
        resetCamera();
      } else if (ev.key >= '1' && ev.key <= '4') {
        var idx = Number(ev.key) - 1;
        if (modeButtons[idx]) setMode(modeButtons[idx].getAttribute('data-pi-mode'));
      }
    });
  }

  document.addEventListener('creation-app-resize', function () {
    stage.resize();
    mandalaDirty = true;
    renderFrame();
  });

  /* ── Initialize ─────────────────────────────────────────────────────── */
  buildFreqStrip();
  seedSimulation(64);
  syncPlayButton();
  setMode('walk3d');
  setEngineBadge('100k Instant · Ready ∞', false);
  stage.resize();
  renderFrame();
})();
