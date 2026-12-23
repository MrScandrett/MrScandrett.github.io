/* Audio Equalizers: Choose, Hear, and Shape — Analog Outboard UX, DSP Engine & Scoring */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var bands = 48;
  var spectrum = $('spectrum');
  if (!spectrum) return;

  var REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bandEls = [];
  for (var bi = 0; bi < bands; bi++) {
    var b = document.createElement('span');
    b.className = 'te-band';
    spectrum.appendChild(b);
    bandEls.push(b);
  }

  var defs = {
    rumble: { f: 55, name: 'Rumble', kind: 'lowshelf' },
    mud:    { f: 240, name: 'Mud', kind: 'peaking' },
    boxy:   { f: 520, name: 'Boxiness', kind: 'peaking' },
    nasal:  { f: 1200, name: 'Nasal tone', kind: 'peaking' },
    harsh:  { f: 3800, name: 'Harshness', kind: 'peaking' },
    hiss:   { f: 9000, name: 'Hiss', kind: 'highshelf' }
  };

  var typeInfo = {
    parametric: { name: 'Parametric EQ', model: 'PQ-3 Precision', format: '1U PARAMETRIC EQUALIZER', family: 'Core equalizer', controls: 'Freq · Gain · Q · Trim', use: 'Surgical problem solving', description: 'Sweep center frequency, boost or cut, dial Q bandwidth, and match loudness with Output Trim.' },
    semi:       { name: 'Semi-Parametric EQ', model: 'Sweep-Mid 212', format: 'CONSOLE CHANNEL EQUALIZER', family: 'Core equalizer', controls: 'Freq · Gain · Fixed Q 1.2', use: 'Fast channel shaping', description: 'Frequency and gain sweep freely while Q stays fixed at 1.2—fast on a console, broader on tight rings.' },
    graphic:    { name: 'Graphic EQ', model: 'GE-8 Room Curve', format: '8-BAND GRAPHIC EQUALIZER', family: 'Core equalizer', controls: '8 fixed octave faders', use: 'Room & monitor ring-out', description: 'Eight fixed-frequency vertical faders whose caps visually draw the tonal response curve.' },
    shelf:      { name: 'Shelving EQ', model: 'Tone Shelf S2', format: 'DUAL SHELVING EQUALIZER', family: 'Specialized equalizer', controls: 'Corner · Gain · Low/High', use: 'Broad bass or air', description: 'Lifts or lowers all frequencies past a corner frequency rather than carving a narrow notch.' },
    dynamic:    { name: 'Dynamic EQ', model: 'DYN-EQ 4', format: 'LEVEL-DEPENDENT EQUALIZER', family: 'Advanced equalizer', controls: 'Freq · Max Cut · Q · Thresh', use: 'Intermittent harshness', description: 'Monitors energy inside the selected band and engages gain reduction only above Threshold.' },
    linear:     { name: 'Linear-Phase EQ', model: 'PhaseLine FIR', format: 'DIGITAL MASTERING EQUALIZER', family: 'Advanced equalizer', controls: 'Freq · Gain · Q · Phase Lock', use: 'Mastering & parallel blends', description: 'Preserves phase alignment across frequencies at the cost of look-ahead latency and pre-ringing.' },
    passive:    { name: 'Passive EQ', model: 'Program EQ P1', format: 'PASSIVE TUBE PROGRAM EQ', family: 'Specialized equalizer', controls: 'Broad bell (Q 0.65) · Tube stage', use: 'Smooth program weight', description: 'Passive RC/inductor networks yield wide, musical curves paired with a warm makeup gain stage.' }
  };

  var mixTracks = {
    orchestra: {
      title: '“Hush, hush, not a word” / “Softly sighing to the river”',
      detail: 'Orchestra · soloists · chorus · 1921 recording',
      duration: '3:59',
      src: 'https://upload.wikimedia.org/wikipedia/commons/8/8a/The_Pirates_of_Penzance_%28HMV%2C_cond._Byng%29_-_19_-_Hush%2C_hush%2C_not_a_word_-_Softly_sighing_to_the_river.mp3',
      source: 'https://commons.wikimedia.org/wiki/File:The_Pirates_of_Penzance_(HMV,_cond._Byng)_-_19_-_Hush,_hush,_not_a_word_-_Softly_sighing_to_the_river.mp3'
    },
    dialogue: {
      title: 'Act II dramatic recording',
      detail: 'Full cast · spoken dialogue · a cappella voices · room tone',
      duration: '45:12',
      src: 'https://archive.org/download/pirates_of_penzance_1204_librivox/pop_actii_64kb.mp3',
      source: 'https://librivox.org/the-pirates-of-penzance-by-william-s-gilbert-and-sir-arthur-sullivan/'
    }
  };

  var hardware = $('eq-hardware');
  var archButtons = Array.prototype.slice.call(document.querySelectorAll('.eq-arch-btn[data-eq-select]'));
  var shelfButtons = Array.prototype.slice.call(document.querySelectorAll('.eq-shelf-btn[data-shelf]'));
  var meterButtons = Array.prototype.slice.call(document.querySelectorAll('.eq-meter-btn[data-vu-mode]'));
  var graphicInputs = Array.prototype.slice.call(document.querySelectorAll('#graphic-sliders input[type="range"]'));
  var graphicHz = graphicInputs.map(function (input) { return Number(input.dataset.hz); });

  var current = 'mud';
  var currentType = 'parametric';
  var currentShelf = 'highshelf';
  var vuMode = 'out';
  var bypassed = false;
  var soloBand = false;
  var dynamicActive = false;

  var displayHeights = new Array(bands).fill(20);
  var lastFrame = 0;
  var eqState = { type: 'parametric', targetI: 0, chosenPos: 23.5, chosenI: 24, width: 1, gain: 0, trim: 0, hpfI: 0, threshold: -24, shelf: 'highshelf', graphicGains: new Array(8).fill(0) };

  var audioCtx = null, preEqSum = null, problemInjectFilter = null;
  var hpfFilter = null, peakFilter = null, graphicFilters = [], passiveShaper = null;
  var eqWetGain = null, soloTapGain = null, trimGain = null, masterLimiter = null;
  var preAnalyser = null, postAnalyser = null, scBandpass = null, scAnalyser = null, activeAudio = null;
  var localLoopOn = false, localSourceGain = null;
  var linearCurve = null, passiveWarmCurve = null;
  var analyzerData = new Uint8Array(1024);
  var meterTimeData = new Float32Array(1024);
  var scTimeData = new Float32Array(1024);
  var connectedAudio = new WeakSet();

  var vuLevelSmoothed = -8;
  var vuPeakVal = -8;
  var responseOverlay = $('eq-response-overlay');
  var responseCurve = $('eq-curve');
  var responseGlow = $('eq-curve-glow');
  var responseFill = $('eq-curve-fill');
  var frequencyMarker = $('eq-frequency-marker');
  var curveNode = $('eq-curve-node');
  var dynThreshLine = $('eq-dyn-thresh-line');
  var scopeTag = $('eq-scope-tag');
  var vuNeedle = $('eq-vu-needle');
  var vuPeakPin = $('eq-vu-peak-pin');
  var vuNumEl = $('eq-vu-num');
  var clipLed = $('eq-clip-led');
  var dynLed = $('eq-dyn-led');

  function sliderHz(v) { return Math.round(20 * Math.pow(1000, v / 1000)); }
  function posFor(f) { return Math.max(0, Math.min(bands - 1, Math.log(f / 20) / Math.log(1000) * (bands - 1))); }
  function indexFor(f) { return Math.round(posFor(f)); }
  function hzLabel(f) { return f >= 1000 ? (f / 1000).toFixed(f % 1000 ? 1 : 0) + ' kHz' : f + ' Hz'; }
  function timeLabel(sec) {
    if (!Number.isFinite(sec)) return '0:00';
    var whole = Math.max(0, Math.floor(sec));
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }
  function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }

  function makeWaveCurve(fn) {
    var len = 513;
    var c = new Float32Array(len);
    for (var i = 0; i < len; i++) {
      var x = (i * 2) / (len - 1) - 1;
      c[i] = fn(x);
    }
    return c;
  }

  function playRelayClick() {
    if (!audioCtx || audioCtx.state !== 'running' || REDUCED_MOTION) return;
    try {
      var now = audioCtx.currentTime;
      var len = Math.floor(audioCtx.sampleRate * 0.008);
      var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      var src = audioCtx.createBufferSource();
      src.buffer = buf;
      var bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650;
      bp.Q.value = 1.6;
      var g = audioCtx.createGain();
      g.gain.setValueAtTime(0.032, now);
      src.connect(bp).connect(g).connect(audioCtx.destination);
      src.start(now);
    } catch (_) {}
  }

  // ── Stationary SVG Faceplate Rotary Knobs ────────────────────────────────
  var KNOB_R = 21.5;
  var KNOB_ARC_LEN = 2 * Math.PI * KNOB_R * (270 / 360);
  var knobSyncers = {};

  function polarPt(deg, r) {
    var rad = (deg - 90) * Math.PI / 180;
    return [26 + r * Math.cos(rad), 26 + r * Math.sin(rad)];
  }

  function arcPath(degStart, degEnd, r) {
    var p1 = polarPt(degStart, r);
    var p2 = polarPt(degEnd, r);
    var large = Math.abs(degEnd - degStart) > 180 ? 1 : 0;
    return 'M ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2);
  }

  function initKnob(ctl) {
    var input = ctl.querySelector('input[type="range"]');
    var label = ctl.querySelector('label');
    var output = label ? label.querySelector('output') : null;
    if (!input || !label) return;

    var minTxt = ctl.dataset.knobMin != null ? ctl.dataset.knobMin : input.min;
    var maxTxt = ctl.dataset.knobMax != null ? ctl.dataset.knobMax : input.max;
    var defVal = ctl.dataset.knobDef != null ? ctl.dataset.knobDef : input.value;
    var isBipolar = ctl.dataset.knobBipolar === 'true';

    ctl.classList.add('eq-knob-ctl');
    if (output && output.parentNode === label) label.removeChild(output);
    input.dataset.defaultVal = String(defVal);

    var stage = document.createElement('div');
    stage.className = 'eq-knob-stage';

    var NS = 'http://www.w3.org/2000/svg';
    var ring = document.createElementNS(NS, 'svg');
    ring.setAttribute('class', 'eq-knob-ring');
    ring.setAttribute('viewBox', '0 0 52 52');
    ring.setAttribute('aria-hidden', 'true');

    // 11 stationary radial faceplate tick marks (-135° .. +135°)
    for (var ti = 0; ti <= 10; ti++) {
      var tickDeg = -135 + ti * 27;
      var pIn = polarPt(tickDeg, 23.2);
      var pOut = polarPt(tickDeg, 25.3);
      var tick = document.createElementNS(NS, 'line');
      tick.setAttribute('class', 'eq-knob-tick' + (isBipolar && ti === 5 ? ' is-center' : ''));
      tick.setAttribute('x1', pIn[0].toFixed(2));
      tick.setAttribute('y1', pIn[1].toFixed(2));
      tick.setAttribute('x2', pOut[0].toFixed(2));
      tick.setAttribute('y2', pOut[1].toFixed(2));
      ring.appendChild(tick);
    }

    var bgPath = document.createElementNS(NS, 'path');
    bgPath.setAttribute('class', 'eq-knob-arc-bg');
    bgPath.setAttribute('d', arcPath(-135, 135, KNOB_R));

    var valPath = document.createElementNS(NS, 'path');
    valPath.setAttribute('class', 'eq-knob-arc-val');
    if (!isBipolar) {
      valPath.setAttribute('d', arcPath(-135, 135, KNOB_R));
      valPath.setAttribute('stroke-dasharray', KNOB_ARC_LEN.toFixed(2));
    }

    ring.appendChild(bgPath);
    ring.appendChild(valPath);

    var dial = document.createElement('span');
    dial.className = 'eq-knob-dial';
    dial.setAttribute('aria-hidden', 'true');

    input.parentNode.insertBefore(stage, input);
    stage.appendChild(input);
    stage.appendChild(ring);
    stage.appendChild(dial);
    if (output) ctl.appendChild(output);

    var scale = document.createElement('div');
    scale.className = 'eq-knob-scale';
    scale.setAttribute('aria-hidden', 'true');
    scale.innerHTML = '<span>' + minTxt + '</span><span>' + maxTxt + '</span>';
    ctl.appendChild(scale);

    function sync() {
      var mn = Number(input.min), mx = Number(input.max), val = Number(input.value);
      var ratio = mx > mn ? clamp((val - mn) / (mx - mn), 0, 1) : 0;
      var deg = -135 + ratio * 270;
      dial.style.setProperty('--angle', deg.toFixed(1) + 'deg');

      if (isBipolar) {
        var zeroRatio = (0 - mn) / (mx - mn);
        var zeroDeg = -135 + zeroRatio * 270;
        if (Math.abs(deg - zeroDeg) < 0.8) {
          valPath.setAttribute('d', '');
        } else {
          valPath.setAttribute('d', arcPath(Math.min(zeroDeg, deg), Math.max(zeroDeg, deg), KNOB_R));
        }
        valPath.classList.toggle('is-cut', val < 0);
      } else {
        valPath.setAttribute('stroke-dashoffset', (KNOB_ARC_LEN * (1 - ratio)).toFixed(2));
      }
    }

    var drag = null;
    input.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      try { input.focus({ preventScroll: true }); } catch (_) {}
      drag = { x: e.clientX, y: e.clientY, startVal: Number(input.value) };
      ctl.classList.add('is-dragging');
      if (input.setPointerCapture) {
        try { input.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });
    input.addEventListener('pointermove', function (e) {
      if (!drag) return;
      e.preventDefault();
      var mn = Number(input.min), mx = Number(input.max), step = Number(input.step) || 1;
      var fine = e.shiftKey ? 0.25 : 1;
      var delta = ((drag.y - e.clientY) + (e.clientX - drag.x) * 0.45) * fine;
      var raw = drag.startVal + (delta / 145) * (mx - mn);
      if (isBipolar && !e.shiftKey && Math.abs(raw) < (mx - mn) * 0.022) {
        raw = 0;
      }
      var next = clamp(Math.round(raw / step) * step, mn, mx);
      if (next !== Number(input.value)) {
        input.value = next;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    function endDrag() {
      drag = null;
      ctl.classList.remove('is-dragging');
    }
    input.addEventListener('pointerup', endDrag);
    input.addEventListener('pointercancel', endDrag);
    input.addEventListener('dblclick', function () {
      input.value = defVal;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var mn = Number(input.min), mx = Number(input.max), step = Number(input.step) || 1;
      var coarse = (mx - mn) >= 200 ? Math.round((mx - mn) / 50) : step;
      var inc = e.shiftKey ? step : coarse;
      var dir = e.deltaY < 0 ? 1 : -1;
      var next = clamp(Math.round((Number(input.value) + dir * inc) / step) * step, mn, mx);
      if (next !== Number(input.value)) {
        input.value = next;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, { passive: false });
    input.addEventListener('input', sync);
    sync();
    knobSyncers[input.id] = sync;
  }

  document.querySelectorAll('.eq-hardware .eq-knob-grid > .te-control[data-knob-def]').forEach(initKnob);
  function syncKnob(input) {
    if (input && knobSyncers[input.id]) knobSyncers[input.id]();
  }

  // ── Sculpted 8-Band Graphic Faders ────────────────────────────────────────
  function syncGraphicFader(input) {
    var mn = Number(input.min), mx = Number(input.max), val = Number(input.value);
    var pct = ((val - mn) / (mx - mn)) * 100;
    if (input.parentElement && input.parentElement.classList.contains('eq-fader-slot')) {
      input.parentElement.style.setProperty('--pct', pct.toFixed(1) + '%');
    }
    var col = input.closest('.eq-fader-col');
    if (col) {
      var out = col.querySelector('output');
      if (out) out.value = (val > 0 ? '+' : '') + val;
    }
  }

  function initGraphicFaders() {
    graphicInputs.forEach(function (input) {
      var label = input.parentElement;
      if (!label) return;
      label.classList.add('eq-fader-col');

      var slot = document.createElement('div');
      slot.className = 'eq-fader-slot';
      var track = document.createElement('div');
      track.className = 'eq-fader-track';
      track.setAttribute('aria-hidden', 'true');
      var cap = document.createElement('div');
      cap.className = 'eq-fader-cap';
      cap.setAttribute('aria-hidden', 'true');

      label.insertBefore(slot, input);
      slot.appendChild(input);
      slot.appendChild(track);
      slot.appendChild(cap);

      var drag = null;
      input.addEventListener('pointerdown', function (e) {
        if (e.button && e.button !== 0) return;
        e.preventDefault();
        try { input.focus({ preventScroll: true }); } catch (_) {}
        drag = { y: e.clientY, startVal: Number(input.value) };
        if (input.setPointerCapture) {
          try { input.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });
      input.addEventListener('pointermove', function (e) {
        if (!drag) return;
        e.preventDefault();
        var mn = Number(input.min), mx = Number(input.max);
        var fine = e.shiftKey ? 0.35 : 1;
        var next = clamp(Math.round(drag.startVal + ((drag.y - e.clientY) * fine / 40) * (mx - mn)), mn, mx);
        if (next !== Number(input.value)) {
          input.value = next;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      input.addEventListener('pointerup', function () { drag = null; });
      input.addEventListener('pointercancel', function () { drag = null; });
      input.addEventListener('dblclick', function () {
        input.value = 0;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      slot.addEventListener('wheel', function (e) {
        e.preventDefault();
        var dir = e.deltaY < 0 ? 1 : -1;
        var next = clamp(Number(input.value) + dir, Number(input.min), Number(input.max));
        if (next !== Number(input.value)) {
          input.value = next;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, { passive: false });
      input.addEventListener('input', function () {
        syncGraphicFader(input);
        update();
      });
      syncGraphicFader(input);
    });
  }
  initGraphicFaders();

  // ── Biquad Response Curve & Interactive Puck ──────────────────────────────
  function filterGainAt(i, includeDynamicCheck) {
    var type = eqState.type, chosenPos = eqState.chosenPos, gain = eqState.gain, shelf = eqState.shelf, graphicGains = eqState.graphicGains;
    var freq = 20 * Math.pow(1000, i / (bands - 1));
    var hpf = Number($('hpf').value);
    var db = hpf > 20 ? -10 * Math.log10(1 + Math.pow(hpf / freq, 4)) : 0;

    var dynOn = includeDynamicCheck ? dynamicActive : true;
    if (type === 'parametric' || type === 'semi' || type === 'linear' || (type === 'dynamic' && dynOn)) {
      var q = type === 'semi' ? 1.2 : Number($('q').value) / 10;
      var sigma = Math.max(0.75, 5.5 / q);
      db += gain * Math.exp(-0.5 * Math.pow((i - chosenPos) / sigma, 2));
    }
    if (type === 'passive') {
      db += (gain * 0.85) * Math.exp(-0.5 * Math.pow((i - chosenPos) / (5.5 / 0.65), 2));
    }
    if (type === 'shelf') {
      var side = shelf === 'highshelf' ? 1 / (1 + Math.exp(-(i - chosenPos) / 1.2)) : 1 / (1 + Math.exp((i - chosenPos) / 1.2));
      db += gain * side;
    }
    if (type === 'graphic') {
      graphicGains.forEach(function (g, n) {
        db += g * Math.exp(-0.5 * Math.pow((i - posFor(graphicHz[n])) / 1.45, 2));
      });
    }
    return db;
  }

  function responseDbAt(i) {
    if (bypassed) return 0;
    return clamp(filterGainAt(i, true) + eqState.trim, -18, 18);
  }

  function renderResponseCurve() {
    var points = [];
    for (var n = 0; n <= 64; n++) {
      var i = (n / 64) * (bands - 1);
      var x = (n / 64) * 1000;
      var y = 90 - responseDbAt(i) * 4.35;
      points.push([x, y]);
    }
    var line = 'M' + points.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    responseCurve.setAttribute('d', line);
    if (responseGlow) responseGlow.setAttribute('d', line);
    responseFill.setAttribute('d', line + 'L1000 90L0 90Z');

    var mx = (eqState.chosenPos / (bands - 1)) * 1000;
    frequencyMarker.setAttribute('x1', mx.toFixed(1));
    frequencyMarker.setAttribute('x2', mx.toFixed(1));
    var showNode = eqState.type !== 'graphic' && !bypassed;
    frequencyMarker.style.opacity = showNode ? '0.8' : '0';
    responseCurve.style.opacity = bypassed ? '0.45' : '1';
    if (responseGlow) responseGlow.style.opacity = bypassed ? '0.2' : '1';

    if (curveNode) {
      curveNode.style.display = showNode ? '' : 'none';
      if (showNode) {
        var nodeDb = clamp(eqState.gain * (eqState.type === 'passive' ? 0.85 : 1) + eqState.trim, -18, 18);
        var my = 90 - nodeDb * 4.35;
        curveNode.setAttribute('transform', 'translate(' + mx.toFixed(1) + ' ' + my.toFixed(1) + ')');
      }
    }

    if (dynThreshLine) {
      var isDyn = eqState.type === 'dynamic' && !bypassed;
      dynThreshLine.hidden = !isDyn;
      if (isDyn) {
        var thRatio = (eqState.threshold - (-48)) / (-6 - (-48));
        var thY = 160 - thRatio * 136;
        dynThreshLine.setAttribute('y1', thY.toFixed(1));
        dynThreshLine.setAttribute('y2', thY.toFixed(1));
      }
    }
  }

  // Direct Curve Puck & Graphic Fader Dragging on #spectrum
  (function initSpectrumDrag() {
    var dragging = false;
    function applyPointer(e) {
      var rect = (responseOverlay || spectrum).getBoundingClientRect();
      var px = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      var py = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      var svgY = py * 180;
      var db = (90 - svgY) / 4.35 - (currentType === 'graphic' ? 0 : Number($('trim').value));

      if (currentType === 'graphic') {
        var bestIdx = 0, bestDist = Infinity;
        graphicHz.forEach(function (hz, idx) {
          var bandX = posFor(hz) / (bands - 1);
          var d = Math.abs(px - bandX);
          if (d < bestDist) { bestDist = d; bestIdx = idx; }
        });
        var inp = graphicInputs[bestIdx];
        if (inp) {
          var val = clamp(Math.round(db), -12, 12);
          if (val !== Number(inp.value)) {
            inp.value = val;
            syncGraphicFader(inp);
            update();
          }
        }
        return;
      }

      var freqInput = $('frequency');
      var gainInput = $('gain');
      var nextF = clamp(Math.round(px * 1000), 0, 1000);
      var gStep = e.shiftKey ? 0.5 : 0.5;
      var nextG = clamp(Math.round(db / gStep) * gStep, -15, 12);
      var changed = false;
      if (nextF !== Number(freqInput.value)) {
        freqInput.value = nextF;
        syncKnob(freqInput);
        changed = true;
      }
      if (nextG !== Number(gainInput.value)) {
        gainInput.value = nextG;
        syncKnob(gainInput);
        changed = true;
      }
      if (changed) update();
    }

    spectrum.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      spectrum.classList.add('is-dragging');
      if (spectrum.setPointerCapture) {
        try { spectrum.setPointerCapture(e.pointerId); } catch (_) {}
      }
      applyPointer(e);
    });
    spectrum.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      e.preventDefault();
      applyPointer(e);
    });
    function stopDrag() {
      dragging = false;
      spectrum.classList.remove('is-dragging');
    }
    spectrum.addEventListener('pointerup', stopDrag);
    spectrum.addEventListener('pointercancel', stopDrag);
    spectrum.addEventListener('dblclick', function () {
      if (currentType === 'graphic') return;
      $('gain').value = 0;
      syncKnob($('gain'));
      update();
    });
    spectrum.addEventListener('wheel', function (e) {
      if (!['parametric', 'dynamic', 'linear'].includes(currentType)) return;
      e.preventDefault();
      var qInput = $('q');
      var step = e.shiftKey ? 1 : 3;
      var dir = e.deltaY < 0 ? 1 : -1;
      var next = clamp(Number(qInput.value) + dir * step, 1, 100);
      if (next !== Number(qInput.value)) {
        qInput.value = next;
        syncKnob(qInput);
        update();
      }
    }, { passive: false });
  }());

  // ── DSP & State Synchronization ───────────────────────────────────────────
  function syncProblemFilter() {
    if (!problemInjectFilter || !audioCtx) return;
    var t = defs[current];
    var now = audioCtx.currentTime;
    problemInjectFilter.type = t.kind === 'lowshelf' ? 'lowshelf' : t.kind === 'highshelf' ? 'highshelf' : 'peaking';
    problemInjectFilter.frequency.setTargetAtTime(t.f, now, 0.02);
    problemInjectFilter.Q.setTargetAtTime(t.kind === 'peaking' ? 4.2 : 0.7, now, 0.02);
    problemInjectFilter.gain.setTargetAtTime(11.5, now, 0.02);
  }

  function choose(name) {
    var keys = Object.keys(defs);
    current = name === 'hidden' ? keys[Math.floor(Math.random() * keys.length)] : name;
    syncProblemFilter();
    update();
  }

  function setType() {
    var type = currentType;
    var info = typeInfo[type];
    $('eq-family').textContent = info.family;
    $('eq-type-name').textContent = info.name;
    $('eq-type-description').textContent = info.description;
    $('eq-type-controls').textContent = info.controls;
    $('eq-type-use').textContent = info.use;
    hardware.dataset.eqType = type;
    $('eq-model-name').textContent = info.model;
    $('eq-model-format').textContent = info.format;

    archButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.eqSelect === type ? 'true' : 'false');
    });

    $('frequency-control').hidden = type === 'graphic';
    $('gain-control').hidden = type === 'graphic';
    $('q-control').hidden = !['parametric', 'dynamic', 'linear'].includes(type);
    $('shelf-control').hidden = type !== 'shelf';
    $('threshold-control').hidden = type !== 'dynamic';
    $('graphic-control').hidden = type !== 'graphic';
    $('frequency-label').textContent = type === 'shelf' ? 'Corner frequency' : 'Center frequency';
    $('gain-label').textContent = type === 'dynamic' ? 'Max cut / boost' : 'Gain';
    update();
  }

  function updateScopeTag(type) {
    if (!scopeTag) return;
    if (soloBand && !bypassed && type !== 'graphic') {
      scopeTag.textContent = 'SOLO AUDITION · DRAG NODE · WHEEL Q';
    } else if (type === 'graphic') {
      scopeTag.textContent = '8-BAND GRAPHIC · DRAG FADERS OR BARS';
    } else if (['parametric', 'dynamic', 'linear'].includes(type)) {
      scopeTag.textContent = 'RTA + EQ · DRAG NODE · WHEEL Q';
    } else {
      scopeTag.textContent = 'RTA + EQ · DRAG NODE TO SWEEP';
    }
  }

  function update() {
    var type = currentType;
    var f = sliderHz(Number($('frequency').value));
    var gain = Number($('gain').value);
    var q = type === 'semi' ? 1.2 : Number($('q').value) / 10;
    var hpf = Number($('hpf').value);
    var trim = Number($('trim').value);
    var threshold = Number($('threshold').value);
    var shelf = currentShelf;
    var target = defs[current];
    var graphicGains = graphicInputs.map(function (input) { return Number(input.value); });

    if ((type === 'graphic' || bypassed) && soloBand) {
      soloBand = false;
    }

    var soloBtn = $('eq-solo-btn');
    if (soloBtn) {
      soloBtn.disabled = type === 'graphic' || bypassed;
      soloBtn.setAttribute('aria-pressed', soloBand ? 'true' : 'false');
    }
    var hpfSnapBtn = $('eq-hpf-snap-btn');
    if (hpfSnapBtn) {
      hpfSnapBtn.setAttribute('aria-pressed', hpf >= 70 ? 'true' : 'false');
    }

    spectrum.classList.toggle('is-solo', soloBand && !bypassed && type !== 'graphic');
    hardware.classList.toggle('is-bypassed', bypassed);
    updateScopeTag(type);

    // Honest scoring: HPF-only solves rumble cleanly; graphic EQ grades nearest octave band; Q & excess-cut moderation graded
    var score = 0;
    if (type === 'graphic') {
      var bestBandIdx = 0, bestDist = Infinity;
      graphicHz.forEach(function (hz, idx) {
        var d = Math.abs(Math.log2(hz / target.f));
        if (d < bestDist) { bestDist = d; bestBandIdx = idx; }
      });
      var bandCut = graphicGains[bestBandIdx];
      var hpfSolved = current === 'rumble' && hpf >= 70 && hpf <= 115;
      score = hpfSolved ? 100 : (bandCut < 0 ? Math.min(100, Math.round(100 * Math.min(1, -bandCut / 6))) : 0);
    } else if (current === 'rumble' && hpf >= 70 && hpf <= 120 && gain >= -3 && gain <= 1.5) {
      score = 100;
    } else {
      var delta = Math.abs(Math.log2(f / target.f));
      var freqScore = Math.max(0, 1 - delta / 1.25);
      var cutScore = gain < 0 ? Math.min(1, -gain / 5) : 0;
      var overCutPenalty = gain < -11 ? (-11 - gain) * 4 : 0;
      var wideQPenalty = (type === 'parametric' && q < 0.8 && gain < -2) ? 14 : 0;
      var hpfBonus = (current === 'rumble' && hpf >= 65) ? 0.35 : 0;
      score = Math.max(0, Math.min(100, Math.round(100 * (freqScore * 0.65 + cutScore * 0.35 + hpfBonus) - overCutPenalty - wideQPenalty)));
    }

    $('frequency-out').value = hzLabel(f);
    $('gain-out').value = (gain > 0 ? '+' : '') + gain.toFixed(1) + ' dB';
    $('q-out').value = q.toFixed(1);
    $('threshold-out').value = threshold + ' dBFS';
    $('hpf-out').value = hpf + ' Hz';
    $('trim-out').value = (trim > 0 ? '+' : '') + trim.toFixed(1) + ' dB';
    $('problem-label').textContent = $('source').value === 'hidden' ? 'Hidden' : target.name + ' (' + hzLabel(target.f) + ')';

    var correction = (gain > 0 ? '+' : '') + gain.toFixed(1) + ' dB @ ' + hzLabel(f);
    if (type === 'graphic') {
      var changed = graphicGains.map(function (g, i) { return g ? hzLabel(graphicHz[i]) + ' ' + (g > 0 ? '+' : '') + g : ''; }).filter(Boolean);
      correction = changed.length ? changed.slice(0, 2).join(' · ') + (changed.length > 2 ? '…' : '') : 'All flat';
    } else if (type === 'shelf') {
      correction = (gain > 0 ? '+' : '') + gain.toFixed(1) + ' dB ' + (shelf === 'highshelf' ? 'high' : 'low') + ' shelf';
    } else if (type === 'passive') {
      correction = 'Broad bell ' + (gain > 0 ? '+' : '') + gain.toFixed(1) + ' dB @ ' + hzLabel(f);
    }
    $('correction-label').textContent = correction;
    $('match-score').textContent = ['parametric', 'semi', 'dynamic', 'graphic', 'linear'].includes(type) ? score + '%' : 'Explore';

    var targetI = indexFor(target.f), chosenPos = posFor(f), chosenI = Math.round(chosenPos), width = Math.max(1, Math.round(7 / q));
    eqState = { type: type, targetI: targetI, chosenPos: chosenPos, chosenI: chosenI, width: width, gain: gain, trim: trim, hpfI: indexFor(hpf), threshold: threshold, shelf: shelf, graphicGains: graphicGains };

    var shapes = { parametric: 'Bell filter', semi: 'Fixed-Q bell', graphic: '8-Band Graphic', shelf: shelf === 'highshelf' ? 'High shelf' : 'Low shelf', dynamic: 'Dynamic bell', linear: 'Linear-phase bell', passive: 'Broad passive bell' };
    var widthText = type === 'graphic' ? '8 octaves' : type === 'shelf' ? 'Shelf slope' : type === 'passive' ? 'Q 0.65' : 'Q ' + q.toFixed(1);
    var activeGraphic = graphicGains.filter(Boolean).length;
    var action = type === 'dynamic'
      ? (dynamicActive ? 'Triggered · ' + (gain > 0 ? '+' : '') + gain.toFixed(1) + ' dB' : 'Waiting > ' + threshold + ' dBFS')
      : type === 'graphic' ? (activeGraphic ? activeGraphic + ' bands active' : 'All bands flat')
      : (gain === 0 ? 'Flat · 0 dB' : (gain > 0 ? 'Boost ' : 'Cut ') + Math.abs(gain).toFixed(1) + ' dB');

    $('filter-shape').textContent = bypassed ? 'Bypassed' : (soloBand ? 'Solo Band' : shapes[type]);
    $('filter-width').textContent = widthText;
    $('filter-action').textContent = bypassed ? 'Bypassed' : action;
    $('filter-hpf').textContent = bypassed ? 'Bypassed' : hpf + ' Hz';
    renderResponseCurve();

    bandEls.forEach(function (bandEl, i) {
      var isCut = gain < 0 && Math.abs(i - chosenI) <= width;
      if (type === 'graphic') isCut = graphicGains.some(function (g, n) { return g < 0 && Math.abs(i - indexFor(graphicHz[n])) < 2; });
      bandEl.className = 'te-band' + (Math.abs(i - targetI) < 2 ? ' problem' : '') + (isCut ? ' cut' : '');
    });

    if (peakFilter && audioCtx) {
      var now = audioCtx.currentTime;
      hpfFilter.frequency.setTargetAtTime(bypassed ? 10 : hpf, now, 0.015);
      hpfFilter.Q.value = -3.0103;
      peakFilter.frequency.setTargetAtTime(f, now, 0.015);
      if (scBandpass) {
        scBandpass.frequency.setTargetAtTime(f, now, 0.015);
        scBandpass.Q.setTargetAtTime(soloBand ? clamp(q, 0.7, 10) : 2.0, now, 0.015);
      }

      if (passiveShaper) {
        passiveShaper.curve = (!bypassed && type === 'passive') ? passiveWarmCurve : linearCurve;
      }

      if (eqWetGain && soloTapGain) {
        var soloNow = soloBand && !bypassed && type !== 'graphic';
        eqWetGain.gain.setTargetAtTime(soloNow ? 0 : 1, now, 0.02);
        soloTapGain.gain.setTargetAtTime(soloNow ? 1.35 : 0, now, 0.02);
      }

      graphicFilters.forEach(function (filter, i) {
        filter.gain.setTargetAtTime(!bypassed && type === 'graphic' ? graphicGains[i] : 0, now, 0.015);
      });

      if (bypassed) {
        peakFilter.type = 'peaking';
        peakFilter.gain.setTargetAtTime(0, now, 0.015);
        trimGain.gain.setTargetAtTime(1, now, 0.015);
      } else {
        trimGain.gain.setTargetAtTime(Math.pow(10, trim / 20), now, 0.015);
        if (type === 'parametric' || type === 'semi' || type === 'linear') {
          peakFilter.type = 'peaking';
          peakFilter.Q.setTargetAtTime(q, now, 0.015);
          peakFilter.gain.setTargetAtTime(gain, now, 0.015);
        } else if (type === 'shelf') {
          peakFilter.type = shelf;
          peakFilter.Q.setTargetAtTime(0.707, now, 0.015);
          peakFilter.gain.setTargetAtTime(gain, now, 0.015);
        } else if (type === 'passive') {
          peakFilter.type = 'peaking';
          peakFilter.Q.setTargetAtTime(0.65, now, 0.015);
          peakFilter.gain.setTargetAtTime(gain * 0.85, now, 0.015);
        } else if (type === 'dynamic') {
          peakFilter.type = 'peaking';
          peakFilter.Q.setTargetAtTime(q, now, 0.015);
          peakFilter.gain.setTargetAtTime(dynamicActive ? gain : 0, now, 0.03);
        } else {
          peakFilter.gain.setTargetAtTime(0, now, 0.015);
        }
      }
    }

    var o = $('eq-readout');
    if (bypassed) {
      o.className = 'te-readout eq-readout warn';
      o.innerHTML = '<strong>EQ Bypassed.</strong> Compare processed vs. bypassed at matched loudness using Out Trim or AUTO TRIM.';
    } else if (soloBand) {
      o.className = 'te-readout eq-readout';
      o.innerHTML = '<strong>Solo Band (' + hzLabel(f) + ', Q ' + q.toFixed(1) + '):</strong> Auditioning only the target frequency slice—drag the node until the problem jumps out.';
    } else if (score >= 85) {
      o.className = 'te-readout eq-readout good';
      o.innerHTML = '<strong>Surgical fix!</strong> You tamed <em>' + target.name + '</em> cleanly. Toggle Bypass and hit AUTO TRIM so loudness matches.';
    } else if (gain > 3) {
      o.className = 'te-readout eq-readout warn';
      o.innerHTML = '<strong>Sweep mode:</strong> Boosting makes ugly frequencies pop—click <strong>± INVERT</strong> or drag the node below 0 dB to cut cleanly.';
    } else {
      o.className = 'te-readout eq-readout';
      o.innerHTML = '<strong>' + typeInfo[type].name + ':</strong> Drag the glowing curve node (or Frequency knob) while listening, then cut cleanly and level-match Trim.';
    }
  }

  function ensureAudioChain() {
    if (audioCtx) return audioCtx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    preEqSum = audioCtx.createGain();
    problemInjectFilter = audioCtx.createBiquadFilter();

    hpfFilter = AudioEffects.eqNode(audioCtx);
    hpfFilter.type = 'highpass';
    hpfFilter.Q.value = -3.0103;

    peakFilter = AudioEffects.eqNode(audioCtx);
    peakFilter.type = 'peaking';

    linearCurve = makeWaveCurve(function (x) { return x; });
    passiveWarmCurve = makeWaveCurve(function (x) { return Math.tanh(1.35 * x) / Math.tanh(1.35); });
    passiveShaper = audioCtx.createWaveShaper();
    passiveShaper.curve = linearCurve;
    passiveShaper.oversample = '2x';

    eqWetGain = audioCtx.createGain();
    eqWetGain.gain.value = 1;
    soloTapGain = audioCtx.createGain();
    soloTapGain.gain.value = 0;

    trimGain = audioCtx.createGain();
    trimGain.gain.value = 1;

    masterLimiter = audioCtx.createDynamicsCompressor();
    masterLimiter.threshold.value = -2;
    masterLimiter.ratio.value = 14;

    preAnalyser = audioCtx.createAnalyser();
    preAnalyser.fftSize = 1024;
    postAnalyser = audioCtx.createAnalyser();
    postAnalyser.fftSize = 2048;
    postAnalyser.smoothingTimeConstant = 0.72;

    scBandpass = audioCtx.createBiquadFilter();
    scBandpass.type = 'bandpass';
    scBandpass.frequency.value = 1000;
    scBandpass.Q.value = 2.0;
    scAnalyser = audioCtx.createAnalyser();
    scAnalyser.fftSize = 1024;

    preEqSum.connect(preAnalyser);
    preEqSum.connect(hpfFilter);
    preEqSum.connect(scBandpass);
    scBandpass.connect(scAnalyser);
    scBandpass.connect(soloTapGain).connect(trimGain);

    hpfFilter.connect(peakFilter);
    var tail = peakFilter;
    graphicFilters = graphicHz.map(function (hz) {
      var filter = AudioEffects.eqNode(audioCtx);
      filter.type = 'peaking';
      filter.frequency.value = hz;
      filter.Q.value = 1.4;
      tail.connect(filter);
      tail = filter;
      return filter;
    });
    tail.connect(passiveShaper).connect(eqWetGain).connect(trimGain);
    trimGain.connect(postAnalyser).connect(masterLimiter).connect(audioCtx.destination);

    if (window.AudioLabSynth) {
      var vocal = AudioLabSynth.createVocalPhraseBuffer(audioCtx);
      var pink = AudioLabSynth.createNoiseBuffer(audioCtx, 2.4, 'pink', 912);
      var vSrc = audioCtx.createBufferSource(); vSrc.buffer = vocal; vSrc.loop = true;
      var pSrc = audioCtx.createBufferSource(); pSrc.buffer = pink; pSrc.loop = true;
      var pLevel = audioCtx.createGain(); pLevel.gain.value = 0.25;
      localSourceGain = audioCtx.createGain(); localSourceGain.gain.value = 0;

      vSrc.connect(problemInjectFilter);
      pSrc.connect(pLevel).connect(problemInjectFilter);
      problemInjectFilter.connect(localSourceGain).connect(preEqSum);
      vSrc.start(); pSrc.start();
      syncProblemFilter();
    }
    update();
    return audioCtx;
  }

  async function connectMusicalAudio(audio) {
    ensureAudioChain();
    if (!audioCtx) return;
    if (!connectedAudio.has(audio)) {
      audioCtx.createMediaElementSource(audio).connect(preEqSum);
      connectedAudio.add(audio);
    }
    await audioCtx.resume();
    activeAudio = audio;
  }

  // ── Analog VU Meter Ballistics & Spectrum Animation ───────────────────────
  var VU_POINTS = [[-20, -42], [-10, -24], [-7, -14], [-5, -5], [-3, 4], [0, 14], [2, 27], [3, 38]];
  function vuToDeg(vu) {
    if (vu <= VU_POINTS[0][0]) return VU_POINTS[0][1];
    for (var i = 1; i < VU_POINTS.length; i++) {
      if (vu <= VU_POINTS[i][0]) {
        var frac = (vu - VU_POINTS[i - 1][0]) / (VU_POINTS[i][0] - VU_POINTS[i - 1][0]);
        return VU_POINTS[i - 1][1] + frac * (VU_POINTS[i][1] - VU_POINTS[i - 1][1]);
      }
    }
    return VU_POINTS[VU_POINTS.length - 1][1];
  }

  function analyserRmsVu(analyser) {
    if (!analyser) return -20;
    analyser.getFloatTimeDomainData(meterTimeData);
    var sum = 0;
    for (var k = 0; k < meterTimeData.length; k++) sum += meterTimeData[k] * meterTimeData[k];
    var rms = Math.sqrt(sum / meterTimeData.length);
    var dbfs = 20 * Math.log10(Math.max(1e-4, rms));
    return clamp(dbfs + 18, -22, 4);
  }

  function avgCurveOffsetDb() {
    if (bypassed) return 0;
    var sum = 0, count = 0;
    for (var idx = 10; idx <= 38; idx += 2) {
      sum += filterGainAt(idx, true);
      count++;
    }
    return (sum / count) + eqState.trim;
  }

  function animateSpectrum(dt, time) {
    if (time - lastFrame < 38) return;
    lastFrame = time;
    var t = time / 1000;
    var type = eqState.type, targetI = eqState.targetI, chosenPos = eqState.chosenPos, width = eqState.width;
    var gain = eqState.gain, hpfI = eqState.hpfI, threshold = eqState.threshold, shelf = eqState.shelf, graphicGains = eqState.graphicGains;
    var isLive = postAnalyser && ((activeAudio && !activeAudio.paused) || localLoopOn);

    if (isLive) postAnalyser.getByteFrequencyData(analyzerData);

    // VU meter update (IN = pre-EQ, OUT = post-EQ)
    var targetVu;
    if (isLive) {
      targetVu = vuMode === 'in' ? analyserRmsVu(preAnalyser) : analyserRmsVu(postAnalyser);
    } else {
      var baseIdle = -8 + 3.1 * Math.sin(t * 2.1) + 1.3 * Math.sin(t * 4.7);
      targetVu = vuMode === 'in' ? baseIdle : clamp(baseIdle + avgCurveOffsetDb(), -22, 4);
    }
    vuLevelSmoothed += (targetVu - vuLevelSmoothed) * 0.28;
    if (vuLevelSmoothed > vuPeakVal) vuPeakVal = vuLevelSmoothed;
    else vuPeakVal = Math.max(vuLevelSmoothed, vuPeakVal - 0.14);

    if (vuNeedle) vuNeedle.style.transform = 'rotate(' + vuToDeg(vuLevelSmoothed).toFixed(2) + 'deg)';
    if (vuPeakPin) vuPeakPin.style.transform = 'rotate(' + vuToDeg(vuPeakVal).toFixed(2) + 'deg)';
    if (vuNumEl) {
      var txt = (vuLevelSmoothed >= 0 ? '+' : '−') + Math.abs(vuLevelSmoothed).toFixed(1) + ' VU';
      vuNumEl.textContent = vuLevelSmoothed <= -20 ? '−20+ VU' : txt;
    }
    if (clipLed) clipLed.classList.toggle('is-clip', vuLevelSmoothed > 1.5);

    if (type === 'dynamic') {
      var levelDb = -60;
      if (isLive && scAnalyser) {
        scAnalyser.getFloatTimeDomainData(scTimeData);
        var sum = 0;
        for (var k = 0; k < scTimeData.length; k++) sum += scTimeData[k] * scTimeData[k];
        var rms = Math.sqrt(sum / scTimeData.length);
        levelDb = 20 * Math.log10(Math.max(1e-4, rms));
      } else {
        levelDb = -24 + 14 * Math.sin(t * 2.3);
      }
      var nextActive = !bypassed && levelDb > threshold;
      if (nextActive !== dynamicActive) {
        dynamicActive = nextActive;
        $('filter-action').textContent = dynamicActive ? 'Triggered · ' + (gain > 0 ? '+' : '') + gain.toFixed(1) + ' dB' : 'Waiting > ' + threshold + ' dBFS';
        renderResponseCurve();
      }
      if (isLive && !bypassed && peakFilter && audioCtx) {
        peakFilter.gain.setTargetAtTime(dynamicActive ? gain : 0, audioCtx.currentTime, 0.03);
      }
    }
    if (dynLed) dynLed.classList.toggle('is-active', type === 'dynamic' && dynamicActive && !bypassed);

    bandEls.forEach(function (bandEl, i) {
      if (isLive) {
        var hz = 20 * Math.pow(1000, i / (bands - 1));
        var bin = Math.min(analyzerData.length - 1, Math.round(hz / (audioCtx.sampleRate / postAnalyser.fftSize)));
        var height = 5 + (analyzerData[bin] / 255) * 93;
        displayHeights[i] += (height - displayHeights[i]) * (height > displayHeights[i] ? 0.7 : 0.3);
        bandEl.style.height = displayHeights[i].toFixed(1) + '%';
        return;
      }
      var lowEnd = 30 * Math.exp(-i / 19), tilt = 38 - i * 0.48;
      var broadMotion = 11 * Math.sin(t * 2.1 + i * 0.43) + 6 * Math.sin(t * 4.7 - i * 0.77);
      var problemPeak = 34 * Math.exp(-Math.pow((i - targetI) / 2.35, 2)) * (0.78 + 0.22 * Math.sin(t * 3.4));
      var h = tilt + lowEnd + broadMotion + problemPeak;
      var eqShape = Math.max(0, 1 - Math.min(1, Math.abs(i - chosenPos) / (width + 1)));
      if (!bypassed) {
        if (type === 'parametric' || type === 'semi' || type === 'linear') h += gain * 5 * eqShape;
        if (type === 'dynamic' && dynamicActive) h += gain * 5 * eqShape;
        if (type === 'shelf') h += gain * 4.5 * (shelf === 'highshelf' ? 1 / (1 + Math.exp(-(i - chosenPos))) : 1 / (1 + Math.exp(i - chosenPos)));
        if (type === 'passive') h += (gain * 0.85) * 4.2 * Math.exp(-0.5 * Math.pow((i - chosenPos) / 8, 2));
        if (type === 'graphic') graphicGains.forEach(function (g, n) { h += g * 3.2 * Math.exp(-Math.pow((i - posFor(graphicHz[n])) / 2.2, 2)); });
        if (i < hpfI) h *= Math.max(0.12, (i + 1) / (hpfI + 1));
      }
      h = clamp(h + eqState.trim * 1.5, 5, 98);
      displayHeights[i] += (h - displayHeights[i]) * (h > displayHeights[i] ? 0.58 : 0.26);
      bandEl.style.height = displayHeights[i].toFixed(1) + '%';
    });
  }

  // One-shot Before / After check
  function playSnapshot(corrected) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ac = new AC(), now = ac.currentTime, master = ac.createGain(), bus = ac.createGain();
    var type = currentType, f = sliderHz(Number($('frequency').value)), gain = Number($('gain').value);
    var q = type === 'semi' ? 1.2 : Math.max(0.3, Number($('q').value) / 10);
    var trim = Number($('trim').value);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.075, now + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    master.connect(ac.destination);

    var tail = bus;
    if (corrected && !bypassed) {
      var hp = AudioEffects.eqNode(ac); hp.type = 'highpass'; hp.Q.value = -3.0103; hp.frequency.value = Number($('hpf').value);
      tail.connect(hp); tail = hp;
      if (type === 'graphic') {
        graphicInputs.forEach(function (input, i) {
          var eq = AudioEffects.eqNode(ac); eq.type = 'peaking'; eq.frequency.value = graphicHz[i]; eq.Q.value = 1.4; eq.gain.value = Number(input.value);
          tail.connect(eq); tail = eq;
        });
      } else {
        var eq = AudioEffects.eqNode(ac);
        eq.type = type === 'shelf' ? currentShelf : 'peaking';
        eq.frequency.value = f;
        eq.Q.value = type === 'passive' ? 0.65 : q;
        var activeGain = type === 'passive' ? gain * 0.85 : (type === 'dynamic' && Number($('threshold').value) > -18 ? gain * 0.3 : gain);
        eq.gain.value = activeGain;
        tail.connect(eq); tail = eq;
      }
      var tr = ac.createGain(); tr.gain.value = Math.pow(10, trim / 20);
      tail.connect(tr); tail = tr;
    }
    tail.connect(master);

    var target = defs[current];
    [110, 220, 440, 880, target.f].forEach(function (hz, i) {
      var osc = ac.createOscillator(), g = ac.createGain();
      osc.type = i === 4 ? 'sine' : 'sawtooth';
      osc.frequency.value = hz;
      g.gain.value = i === 4 ? 0.36 : 0.11 / (i + 1);
      osc.connect(g); g.connect(bus);
      osc.start(now); osc.stop(now + 1.3);
    });
    setTimeout(function () { ac.close(); }, 1500);
  }

  // ── Transport, Rack Switches & Controls ─────────────────────────────────
  var loopBtn = $('eq-local-loop-btn');
  if (loopBtn) {
    loopBtn.addEventListener('click', function () {
      ensureAudioChain();
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      localLoopOn = !localLoopOn;
      if (localLoopOn && mixPlayer && !mixPlayer.paused) mixPlayer.pause();
      if (localSourceGain) {
        AudioLabSynth.smooth(localSourceGain.gain, localLoopOn ? 0.48 : 0, audioCtx, 0.025);
      }
      loopBtn.setAttribute('aria-pressed', localLoopOn ? 'true' : 'false');
      loopBtn.classList.toggle('audio-on', localLoopOn);
      loopBtn.textContent = localLoopOn ? '🔇 Stop Problem Loop' : '▶ Live Sweep Loop';
    });
  }

  var mixPlayer = $('mix-player'), trackSelect = $('example-track'), mixPanel = document.querySelector('.eq-mix-player'), streamNote = $('eq-stream-note');
  function updateMixTime() {
    var fallback = mixTracks[trackSelect.value].duration;
    $('mix-time').textContent = timeLabel(mixPlayer.currentTime) + ' / ' + (Number.isFinite(mixPlayer.duration) ? timeLabel(mixPlayer.duration) : fallback);
  }
  trackSelect.addEventListener('change', function () {
    var track = mixTracks[trackSelect.value], resume = !mixPlayer.paused;
    mixPlayer.pause();
    if (streamNote) streamNote.hidden = true;
    $('mix-track-title').textContent = track.title;
    $('mix-track-detail').textContent = track.detail;
    $('mix-source-link').href = track.source;
    $('mix-time').textContent = '0:00 / ' + track.duration;
    mixPlayer.src = track.src;
    mixPlayer.load();
    if (resume) mixPlayer.addEventListener('canplay', function () { mixPlayer.play().catch(function () {}); }, { once: true });
  });
  mixPlayer.addEventListener('timeupdate', updateMixTime);
  mixPlayer.addEventListener('loadedmetadata', updateMixTime);
  mixPlayer.addEventListener('play', function () {
    if (localLoopOn && loopBtn) loopBtn.click();
    mixPanel.classList.add('playing');
  });
  mixPlayer.addEventListener('pause', function () { mixPanel.classList.remove('playing'); });
  mixPlayer.addEventListener('ended', function () { mixPanel.classList.remove('playing'); });
  mixPlayer.addEventListener('error', function () {
    if (streamNote) {
      streamNote.hidden = false;
      streamNote.textContent = 'External stream unavailable offline or blocked — use "Live Sweep Loop" below for full real-time EQ audio.';
    }
  });

  ['frequency', 'gain', 'q', 'threshold', 'hpf', 'trim'].forEach(function (id) {
    $(id).addEventListener('input', update);
  });

  archButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (currentType === btn.dataset.eqSelect) return;
      currentType = btn.dataset.eqSelect;
      playRelayClick();
      setType();
    });
  });

  shelfButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentShelf = btn.dataset.shelf;
      shelfButtons.forEach(function (other) {
        other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
      });
      playRelayClick();
      update();
    });
  });

  meterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      vuMode = btn.dataset.vuMode;
      meterButtons.forEach(function (other) {
        other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
      });
      playRelayClick();
    });
  });

  function flashToolButton(btn) {
    if (!btn) return;
    btn.classList.add('is-flash');
    setTimeout(function () { btn.classList.remove('is-flash'); }, 180);
  }

  var soloBtn = $('eq-solo-btn');
  if (soloBtn) {
    soloBtn.addEventListener('click', function () {
      if (currentType === 'graphic' || bypassed) return;
      soloBand = !soloBand;
      playRelayClick();
      update();
    });
  }

  var invertBtn = $('eq-invert-btn');
  if (invertBtn) {
    invertBtn.addEventListener('click', function () {
      if (currentType === 'graphic') {
        graphicInputs.forEach(function (inp) {
          inp.value = clamp(-Number(inp.value), -12, 12);
          syncGraphicFader(inp);
        });
      } else {
        var g = $('gain');
        g.value = clamp(-Number(g.value), -15, 12);
        syncKnob(g);
      }
      flashToolButton(invertBtn);
      playRelayClick();
      update();
    });
  }

  var hpfSnapBtn = $('eq-hpf-snap-btn');
  if (hpfSnapBtn) {
    hpfSnapBtn.addEventListener('click', function () {
      var hpfEl = $('hpf');
      hpfEl.value = Number(hpfEl.value) >= 70 ? 20 : 80;
      syncKnob(hpfEl);
      playRelayClick();
      update();
    });
  }

  var autoTrimBtn = $('eq-auto-trim-btn');
  if (autoTrimBtn) {
    autoTrimBtn.addEventListener('click', function () {
      var isLive = postAnalyser && ((activeAudio && !activeAudio.paused) || localLoopOn);
      var offset = 0;
      if (isLive && preAnalyser && postAnalyser) {
        var inVu = analyserRmsVu(preAnalyser);
        var outVu = analyserRmsVu(postAnalyser);
        offset = (outVu - inVu) - Number($('trim').value);
      } else {
        var sum = 0, cnt = 0;
        for (var idx = 10; idx <= 38; idx += 2) {
          sum += filterGainAt(idx, false);
          cnt++;
        }
        offset = sum / cnt;
      }
      var nextTrim = clamp(Math.round(-offset * 2) / 2, -12, 12);
      var trimEl = $('trim');
      trimEl.value = nextTrim;
      syncKnob(trimEl);
      flashToolButton(autoTrimBtn);
      playRelayClick();
      update();
    });
  }

  var resetBtn = $('eq-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      ['frequency', 'gain', 'q', 'threshold', 'hpf', 'trim'].forEach(function (id) {
        var el = $(id);
        el.value = el.dataset.defaultVal;
        syncKnob(el);
      });
      graphicInputs.forEach(function (inp) {
        inp.value = 0;
        syncGraphicFader(inp);
      });
      bypassed = false;
      soloBand = false;
      $('eq-bypass').setAttribute('aria-pressed', 'false');
      $('eq-bypass-label').textContent = 'IN';
      playRelayClick();
      update();
    });
  }

  $('source').addEventListener('change', function (e) { choose(e.target.value); });
  $('eq-bypass').addEventListener('click', function () {
    bypassed = !bypassed;
    $('eq-bypass').setAttribute('aria-pressed', String(bypassed));
    $('eq-bypass-label').textContent = bypassed ? 'BYPASS' : 'IN';
    playRelayClick();
    update();
  });
  $('new-problem').addEventListener('click', function () { $('source').value = 'hidden'; choose('hidden'); });
  $('hear-before').addEventListener('click', function () { playSnapshot(false); });
  $('hear-after').addEventListener('click', function () { playSnapshot(true); });

  document.querySelectorAll('.te-musical-audio').forEach(function (audio) {
    audio.addEventListener('play', function () {
      document.querySelectorAll('.te-musical-audio').forEach(function (other) { if (other !== audio) other.pause(); });
      connectMusicalAudio(audio).catch(function () {});
    });
  });

  // Scenario Matching Quiz with Score Counter & Reset
  var scenarioSelects = Array.prototype.slice.call(document.querySelectorAll('.eq-scenario select'));
  var scenarioScoreEl = $('eq-scenario-score');
  function updateScenarioScore() {
    var right = 0, answered = 0;
    scenarioSelects.forEach(function (sel) {
      if (sel.value) answered++;
      if (sel.value === sel.dataset.answer) right++;
    });
    if (scenarioScoreEl) scenarioScoreEl.textContent = 'Score: ' + right + ' / ' + scenarioSelects.length + ' (' + answered + ' answered)';
  }
  scenarioSelects.forEach(function (select) {
    select.addEventListener('change', function () {
      var feedback = select.nextElementSibling;
      var correct = select.value === select.dataset.answer;
      feedback.className = 'eq-feedback ' + (!select.value ? '' : correct ? 'correct' : 'wrong');
      feedback.textContent = !select.value ? '' : correct ? '✓ Correct — this architecture matches the situation.' : '✗ Try again: check which controls and sidechain/phase behavior the problem needs.';
      updateScenarioScore();
    });
  });
  var resetScenariosBtn = $('eq-scenarios-reset');
  if (resetScenariosBtn) {
    resetScenariosBtn.addEventListener('click', function () {
      scenarioSelects.forEach(function (sel) {
        sel.value = '';
        sel.nextElementSibling.className = 'eq-feedback';
        sel.nextElementSibling.textContent = '';
      });
      updateScenarioScore();
    });
  }
  updateScenarioScore();

  choose('mud');
  $('source').value = 'hidden';
  setType();

  if (window.SimKit && SimKit.loop) {
    SimKit.loop(animateSpectrum, { el: spectrum, maxDt: 0.05 });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && localLoopOn && loopBtn) loopBtn.click();
  });
})();
