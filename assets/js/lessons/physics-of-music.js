(function () {
  'use strict';

  var M = window.PhysicsOfMusicMath;
  var SimKit = window.SimKit;
  if (!M || !SimKit) return;

  var reducedMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  // ── Shared Web Audio Engine ───────────────────────────────────────────────

  var audioCtx = null;
  var masterGain = null;
  var analyser = null;
  var masterSlider = document.getElementById('pom-master-vol');
  var masterOut = document.getElementById('pom-master-out');
  var stopAllBtn = document.getElementById('pom-stop-all');
  var statusPill = document.getElementById('pom-audio-status');

  // Active continuous audio handles
  var scopeSource = null;
  var scopePlaying = false;
  var micStream = null;
  var micActive = false;
  var tuningVoices = [];
  var tuningPlaying = false;
  var resVoice = null;
  var resAudioMode = 'off'; // 'off' | 'interference' | 'resonance'
  var oneShotCount = 0;

  function masterLevel() {
    var pct = masterSlider ? Number(masterSlider.value) : 55;
    return Math.max(0, Math.min(1, pct / 100)) * 0.28;
  }

  function ensureAudio() {
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      masterGain = audioCtx.createGain();
      masterGain.gain.value = masterLevel();
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function setStatus(text) {
    if (statusPill) statusPill.textContent = text;
  }

  function syncAudioButtons() {
    var any = scopePlaying || micActive || tuningPlaying || resAudioMode !== 'off' || oneShotCount > 0;
    if (stopAllBtn) stopAllBtn.disabled = !any;
  }

  function registerOneShot(durationSec) {
    oneShotCount += 1;
    syncAudioButtons();
    setTimeout(function () {
      oneShotCount = Math.max(0, oneShotCount - 1);
      if (oneShotCount === 0 && !scopePlaying && !micActive && !tuningPlaying && resAudioMode === 'off') {
        setStatus('Audio ready');
      }
      syncAudioButtons();
    }, Math.max(150, durationSec * 1000 + 80));
  }

  function stopScopeAudio() {
    if (scopeSource) {
      try { scopeSource.stop && scopeSource.stop(); } catch (e) {}
      try { scopeSource.disconnect(); } catch (e) {}
      scopeSource = null;
    }
    if (micStream) {
      micStream.getTracks().forEach(function (track) { track.stop(); });
      micStream = null;
    }
    scopePlaying = false;
    micActive = false;
    syncScopeButtons();
  }

  function stopTuningAudio() {
    if (tuningVoices.length && audioCtx) {
      var now = audioCtx.currentTime;
      tuningVoices.forEach(function (v) {
        try {
          v.gain.gain.cancelScheduledValues(now);
          v.gain.gain.setValueAtTime(v.gain.gain.value, now);
          v.gain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
          v.osc.stop(now + 0.05);
        } catch (e) {}
      });
    }
    tuningVoices = [];
    tuningPlaying = false;
    syncTuningButtons();
  }

  function stopResAudio() {
    if (resVoice && audioCtx) {
      var now = audioCtx.currentTime;
      try {
        resVoice.gain.gain.cancelScheduledValues(now);
        resVoice.gain.gain.setValueAtTime(resVoice.gain.gain.value, now);
        resVoice.gain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
        resVoice.osc.stop(now + 0.05);
      } catch (e) {}
    }
    resVoice = null;
    resAudioMode = 'off';
    syncResAudioButtons();
  }

  function stopAllAudio() {
    stopScopeAudio();
    stopTuningAudio();
    stopResAudio();
    setStatus('Stopped');
    syncAudioButtons();
  }

  if (masterSlider) {
    masterSlider.addEventListener('input', function () {
      if (masterOut) masterOut.textContent = masterSlider.value + '%';
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(masterLevel(), audioCtx.currentTime, 0.02);
      }
    });
  }

  if (stopAllBtn) {
    stopAllBtn.addEventListener('click', stopAllAudio);
  }

  // ── Bravura Staff Helper ──────────────────────────────────────────────────

  function renderMiniStaff(container, freqList, labelEl, fallbackText) {
    if (!container) return;
    var infos = freqList.filter(function (f) { return f > 20 && isFinite(f); }).map(M.freqToPitchInfo);
    if (labelEl) {
      if (infos.length) {
        labelEl.textContent = infos.map(function (info) {
          var sign = info.cents > 0 ? '+' : '';
          return info.noteName + (info.cents === 0 ? '' : ' (' + sign + info.cents + '¢)');
        }).join(' · ');
      } else if (fallbackText) {
        labelEl.textContent = fallbackText;
      }
    }
    if (!window.MusicNotation || !infos.length) {
      container.innerHTML = '';
      return;
    }
    var MN = window.MusicNotation;
    var avgMidi = infos.reduce(function (a, b) { return a + b.midi; }, 0) / infos.length;
    var clefName = avgMidi >= 57 ? 'treble' : 'bass';
    var clefDef = MN.clefs[clefName];
    var space = 5.4;
    var halfSpace = space / 2;
    var bottomY = 37;

    var svgParts = [
      '<svg viewBox="0 0 118 54" role="img" aria-label="Musical staff notation">'
    ];
    for (var line = 0; line < 5; line++) {
      var ly = (bottomY - line * space).toFixed(1);
      svgParts.push('<line x1="4" y1="' + ly + '" x2="114" y2="' + ly + '" stroke="rgba(248,250,252,0.34)" stroke-width="0.9"/>');
    }
    svgParts.push('<g style="color:#cbd5e1">' + MN.clef(clefName, 9, bottomY, halfSpace, '') + '</g>');

    var startX = infos.length === 1 ? 68 : infos.length === 2 ? 56 : 48;
    var stepX = infos.length === 2 ? 26 : 20;
    infos.forEach(function (info, idx) {
      var clampedMidi = Math.max(clefName === 'treble' ? 55 : 34, Math.min(clefName === 'treble' ? 84 : 64, info.midi));
      var parsed = MN.fromMidi(clampedMidi, false);
      var diatonic = parsed.o * 7 + parsed.l;
      var step = diatonic - clefDef.bottom;
      var x = startX + idx * stepX;
      var y = bottomY - step * halfSpace;
      var ledgers = MN.ledgerSteps(step);
      ledgers.forEach(function (ls) {
        var lly = (bottomY - ls * halfSpace).toFixed(1);
        svgParts.push('<line x1="' + (x - 7).toFixed(1) + '" y1="' + lly + '" x2="' + (x + 7).toFixed(1) + '" y2="' + lly + '" stroke="rgba(248,250,252,0.5)" stroke-width="0.9"/>');
      });
      if (parsed.a !== 0) {
        svgParts.push('<g style="color:#fbbf24">' + MN.accidental(parsed.a, x - 9, y, space * 0.85, '') + '</g>');
      }
      var stemUp = step < 4;
      svgParts.push('<g style="color:#5eead4">' + MN.note(x, y, space, 1, false, stemUp, '', step % 2 === 0) + '</g>');
    });
    svgParts.push('</svg>');
    container.innerHTML = svgParts.join('');
  }

  // ── Tab Router & Deep Links ───────────────────────────────────────────────

  var studioEl = document.getElementById('pom-studio');
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.pom-tab[data-tab]'));
  var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.pom-panel[data-panel]'));
  var activeTab = 'string';

  // Canvas wrappers created after DOM lookup
  var canvases = {};

  function resizeVisibleCanvases() {
    Object.keys(canvases).forEach(function (key) {
      var c = canvases[key];
      if (c && c.canvas && c.canvas.offsetParent !== null) {
        c.resize();
      }
    });
  }

  function activateTab(tabName, opts) {
    opts = opts || {};
    var valid = tabPanels.some(function (p) { return p.dataset.panel === tabName; });
    if (!valid) return;
    activeTab = tabName;
    tabButtons.forEach(function (btn) {
      var sel = btn.dataset.tab === tabName;
      btn.setAttribute('aria-selected', sel ? 'true' : 'false');
      btn.tabIndex = sel ? 0 : -1;
    });
    tabPanels.forEach(function (panel) {
      var show = panel.dataset.panel === tabName;
      panel.hidden = !show;
    });
    requestAnimationFrame(function () {
      resizeVisibleCanvases();
      renderActiveTab(0);
    });
    if (opts.scroll && studioEl) {
      studioEl.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      activateTab(btn.dataset.tab);
    });
    btn.addEventListener('keydown', function (evt) {
      var nextIdx = -1;
      if (evt.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
      else if (evt.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (evt.key === 'Home') nextIdx = 0;
      else if (evt.key === 'End') nextIdx = tabButtons.length - 1;
      if (nextIdx >= 0) {
        evt.preventDefault();
        tabButtons[nextIdx].focus();
        activateTab(tabButtons[nextIdx].dataset.tab);
      }
    });
  });

  function applyHashRoute() {
    var h = (window.location.hash || '').toLowerCase();
    if (!h) return;
    if (h === '#interference-canvas' || h === '#pom-resonance-lab') {
      activateTab('resonance', { scroll: h === '#interference-canvas' });
    } else if (h === '#scope-canvas' || h === '#spectrum-canvas' || h === '#pom-scope-lab') {
      activateTab('scope', { scroll: h === '#scope-canvas' || h === '#spectrum-canvas' });
    } else if (h === '#tuning-canvas' || h === '#pom-tuning-lab') {
      activateTab('tuning', { scroll: h === '#tuning-canvas' });
    } else if (h === '#music-canvas' || h === '#pom-string-lab') {
      activateTab('string', { scroll: h === '#music-canvas' });
    }
  }
  window.addEventListener('hashchange', applyHashRoute);
  document.addEventListener('creation-app-resize', resizeVisibleCanvases);

  // ── Tab 1: Pythagorean Monochord & Harmonics ──────────────────────────────

  var musicCanvas = document.getElementById('music-canvas');
  var harmCanvas = document.getElementById('music-harmonics-canvas');
  canvases.string = SimKit.canvas2d(musicCanvas, { box: musicCanvas.parentElement });
  canvases.harmonics = SimKit.canvas2d(harmCanvas, { box: harmCanvas.parentElement });

  var lengthInput = document.getElementById('music-length');
  var tensionInput = document.getElementById('music-tension');
  var muInput = document.getElementById('music-mu');
  var harmonicSelect = document.getElementById('music-harmonic');
  var lengthOut = document.getElementById('music-length-out');
  var tensionOut = document.getElementById('music-tension-out');
  var muOut = document.getElementById('music-mu-out');
  var rF0 = document.getElementById('music-r-f0');
  var rFn = document.getElementById('music-r-fn');
  var rWave = document.getElementById('music-r-wave');
  var rPattern = document.getElementById('music-r-pattern');
  var stringPitchLabel = document.getElementById('pom-string-pitch');
  var stringStaffEl = document.getElementById('pom-string-staff');
  var nodeChips = Array.prototype.slice.call(document.querySelectorAll('[data-node-touch]'));
  var presetChips = Array.prototype.slice.call(document.querySelectorAll('[data-string-preset]'));
  var ratioChips = Array.prototype.slice.call(document.querySelectorAll('[data-bridge-ratio]'));

  var STRING_PRESETS = {
    a3: { length: 100, tension: 97, muG: 0.5, label: 'Monochord A3' },
    'guitar-e': { length: 65, tension: 72, muG: 6.3, label: 'Guitar Low E2' },
    'violin-g': { length: 33, tension: 42, muG: 2.5, label: 'Violin G3' },
    'bass-e': { length: 86, tension: 120, muG: 24.0, label: 'Bass E1' }
  };

  var KANON_STOPS = [
    { ratio: 1 / 3, label: '1/3', name: '12th' },
    { ratio: 0.5, label: '1/2', name: '2:1 Octave' },
    { ratio: 2 / 3, label: '2/3', name: '3:2 Fifth' },
    { ratio: 0.75, label: '3/4', name: '4:3 Fourth' },
    { ratio: 0.8, label: '4/5', name: '5:4 Third' },
    { ratio: 8 / 9, label: '8/9', name: '9:8 Tone' },
    { ratio: 1, label: '1:1', name: 'Unison' }
  ];

  var N_NODES = 96;
  var N_RIGHT = 64;
  var stringY = new Float32Array(N_NODES);
  var stringYPrev = new Float32Array(N_NODES);
  var stringScratch = new Float32Array(N_NODES);
  var rightY = new Float32Array(N_RIGHT);
  var rightYPrev = new Float32Array(N_RIGHT);
  var rightScratch = new Float32Array(N_RIGHT);
  var peakHarmonics = new Float32Array(8);
  var stringMode = 'harmonic'; // 'harmonic' | 'plucked'
  var nodeTouch = 0; // 0 = open, 2 = L/2, 3 = L/3, 4 = L/4
  var lastPluckPos = 0.5;
  var rightPluckPos = 0.5;
  var dragging = false;
  var dragTarget = 'left'; // 'left' | 'right' | 'bridge'
  var dragD = 0;
  var soundboardGlow = 0;

  function currentLengthM() {
    return Number(lengthInput.value) / 100;
  }

  function currentTensionN() {
    return Number(tensionInput.value);
  }

  function currentMuKgM() {
    return Number(muInput.value) / 1000;
  }

  function matchingKanonStop(ratio) {
    for (var i = 0; i < KANON_STOPS.length; i++) {
      if (Math.abs(ratio - KANON_STOPS[i].ratio) < 0.008) return KANON_STOPS[i];
    }
    return null;
  }

  function syncRatioChips() {
    var ratio = currentLengthM();
    ratioChips.forEach(function (chip) {
      var target = Number(chip.dataset.bridgeRatio);
      var on = Math.abs(ratio - target) < 0.008;
      chip.classList.toggle('active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function syncStringOutputs() {
    if (lengthOut) lengthOut.textContent = Number(lengthInput.value).toFixed(1) + ' cm';
    if (tensionOut) tensionOut.textContent = Number(tensionInput.value).toFixed(0) + ' N';
    if (muOut) muOut.textContent = Number(muInput.value).toFixed(1) + ' g/m';
    syncRatioChips();
  }

  function monochordGeometry(w, h) {
    var boxLeft = 44;
    var boxRight = Math.max(boxLeft + 180, w - 64);
    var boxTop = 34;
    var boxBottom = Math.max(boxTop + 72, Math.min(h - 36, boxTop + 148));
    var nutX = boxLeft + 24;
    var endBridgeX = boxRight - 20;
    var spanW = Math.max(40, endBridgeX - nutX);
    var ratio = Math.max(0.25, Math.min(1, currentLengthM()));
    var bridgeX = nutX + ratio * spanW;
    var stringYBase = boxTop + (boxBottom - boxTop) * 0.48;
    return {
      boxLeft: boxLeft,
      boxRight: boxRight,
      boxTop: boxTop,
      boxBottom: boxBottom,
      nutX: nutX,
      endBridgeX: endBridgeX,
      spanW: spanW,
      ratio: ratio,
      bridgeX: bridgeX,
      stringYBase: stringYBase
    };
  }

  function seedHarmonic(n) {
    stringMode = 'harmonic';
    var amp = 26 / Math.sqrt(n);
    for (var i = 0; i < N_NODES; i++) {
      stringY[i] = Math.sin(n * Math.PI * i / (N_NODES - 1)) * amp;
    }
    stringYPrev.set(stringY);
    peakHarmonics.fill(0);
  }

  function seedPluck(p, d) {
    stringMode = 'plucked';
    lastPluckPos = Math.max(0.06, Math.min(0.94, p));
    var clampedD = Math.max(-34, Math.min(34, d));
    var peakIndex = Math.min(N_NODES - 2, Math.max(1, Math.round(lastPluckPos * (N_NODES - 1))));
    for (var i = 0; i < N_NODES; i++) {
      stringY[i] = i <= peakIndex ? clampedD * (i / peakIndex) : clampedD * ((N_NODES - 1 - i) / (N_NODES - 1 - peakIndex));
    }
    stringY[0] = 0;
    stringY[N_NODES - 1] = 0;
    stringYPrev.set(stringY);
    soundboardGlow = Math.min(1, soundboardGlow + 0.7);
  }

  function seedRightPluck(p, d) {
    rightPluckPos = Math.max(0.06, Math.min(0.94, p));
    var clampedD = Math.max(-28, Math.min(28, d));
    var peakIndex = Math.min(N_RIGHT - 2, Math.max(1, Math.round(rightPluckPos * (N_RIGHT - 1))));
    for (var i = 0; i < N_RIGHT; i++) {
      rightY[i] = i <= peakIndex ? clampedD * (i / peakIndex) : clampedD * ((N_RIGHT - 1 - i) / (N_RIGHT - 1 - peakIndex));
    }
    rightY[0] = 0;
    rightY[N_RIGHT - 1] = 0;
    rightYPrev.set(rightY);
    soundboardGlow = Math.min(1, soundboardGlow + 0.55);
  }

  function stepWaveBuffer(buf, prev, scratch, count, lengthM, speed, realDt, decayRate, touchIdx) {
    var dx = Math.max(0.02, lengthM) / (count - 1);
    var dt = dx / Math.max(1, speed);
    var steps = Math.max(1, Math.min(500, Math.round(realDt / dt)));
    for (var s = 0; s < steps; s++) {
      for (var i = 1; i < count - 1; i++) {
        scratch[i] = buf[i - 1] + buf[i + 1] - prev[i];
      }
      scratch[0] = 0;
      scratch[count - 1] = 0;
      if (touchIdx > 0 && touchIdx < count - 1) {
        scratch[touchIdx] *= 0.85;
      }
      prev.set(buf);
      buf.set(scratch);
    }
    if (decayRate < 1) {
      var factor = Math.pow(decayRate, realDt);
      for (var k = 1; k < count - 1; k++) {
        buf[k] *= factor;
        prev[k] *= factor;
      }
    }
  }

  function stepString(realDt) {
    var speed = M.stringWaveSpeed(currentTensionN(), currentMuKgM());
    var leftLen = currentLengthM();
    var touchIdx = nodeTouch > 1 ? Math.round((N_NODES - 1) / nodeTouch) : -1;
    stepWaveBuffer(
      stringY, stringYPrev, stringScratch, N_NODES,
      leftLen, speed, realDt,
      stringMode === 'plucked' ? 0.24 : 1,
      touchIdx
    );

    var rightLen = Math.max(0, 1.0 - leftLen);
    if (rightLen >= 0.03) {
      stepWaveBuffer(rightY, rightYPrev, rightScratch, N_RIGHT, rightLen, speed, realDt, 0.22, -1);
    } else {
      rightY.fill(0);
      rightYPrev.fill(0);
    }

    if (soundboardGlow > 0) {
      soundboardGlow = Math.max(0, soundboardGlow - realDt * 0.9);
    }
  }

  function harmonicContent() {
    var amps = [];
    for (var n = 1; n <= 8; n++) {
      var sum = 0;
      for (var i = 0; i < N_NODES; i++) {
        sum += stringY[i] * Math.sin(n * Math.PI * i / (N_NODES - 1));
      }
      amps.push(Math.abs(sum) * (2 / N_NODES));
    }
    return amps;
  }

  // Pluck-position comb-filtered Karplus-Strong synthesis with wooden soundbox resonance
  function playPluckedString(f0, amplitude, pluckPos, touchHarmonic, statusTag) {
    var ctx = ensureAudio();
    var sr = ctx.sampleRate;
    var activeF0 = touchHarmonic > 1 ? f0 * touchHarmonic : f0;
    var clampedF0 = Math.max(36, Math.min(1800, activeF0));
    var bufferLen = Math.max(4, Math.round(sr / clampedF0));
    var durationSeconds = Math.min(3.2, 1.15 + 240 / clampedF0);
    var totalSamples = Math.floor(sr * durationSeconds);

    var raw = new Float32Array(bufferLen);
    for (var i = 0; i < bufferLen; i++) raw[i] = Math.random() * 2 - 1;

    // Comb filter models pluck position p along the string
    var p = Math.max(0.06, Math.min(0.94, pluckPos || 0.5));
    var delay = Math.max(1, Math.min(bufferLen - 1, Math.round(p * bufferLen)));
    var ring = new Float32Array(bufferLen);
    var peak = 0.001;
    for (var j = 0; j < bufferLen; j++) {
      var val = raw[j] - raw[(j - delay + bufferLen) % bufferLen];
      ring[j] = val;
      if (Math.abs(val) > peak) peak = Math.abs(val);
    }
    for (var k = 0; k < bufferLen; k++) ring[k] /= peak;

    var decay = touchHarmonic > 1 ? 0.9965 : 0.9942;
    var audioBuffer = ctx.createBuffer(1, totalSamples, sr);
    var channel = audioBuffer.getChannelData(0);
    var fadeSamples = Math.min(totalSamples, Math.floor(sr * 0.06));
    var gain = Math.max(0.22, Math.min(1, amplitude || 0.72)) * 0.74;
    var readPos = 0;

    for (var n = 0; n < totalSamples; n++) {
      var curr = ring[readPos];
      var next = ring[(readPos + 1) % bufferLen];
      ring[readPos] = 0.5 * (curr + next) * decay;
      var sample = curr * gain;
      if (n > totalSamples - fadeSamples) {
        sample *= (totalSamples - n) / fadeSamples;
      }
      channel[n] = sample;
      readPos = (readPos + 1) % bufferLen;
    }

    // Wooden soundbox resonance body filters
    var airMode = ctx.createBiquadFilter();
    airMode.type = 'peaking';
    airMode.frequency.value = 195;
    airMode.Q.value = 2.2;
    airMode.gain.value = 3.5;

    var woodMode = ctx.createBiquadFilter();
    woodMode.type = 'peaking';
    woodMode.frequency.value = 460;
    woodMode.Q.value = 1.8;
    woodMode.gain.value = 2.4;

    var warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 5200;

    var src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(airMode);
    airMode.connect(woodMode);
    woodMode.connect(warmth);
    warmth.connect(masterGain);
    src.start();
    registerOneShot(durationSeconds);
    soundboardGlow = 1;
    if (statusTag) {
      setStatus(statusTag + ' (' + Math.round(clampedF0) + ' Hz)');
    } else {
      setStatus(touchHarmonic > 1 ? 'Harmonic ' + touchHarmonic + 'f (' + Math.round(clampedF0) + ' Hz)' : 'Plucked @ ' + Math.round(p * 100) + '% L (' + Math.round(clampedF0) + ' Hz)');
    }
  }

  function playIsolatedHarmonic() {
    var ctx = ensureAudio();
    var now = ctx.currentTime;
    var n = Number(harmonicSelect.value);
    var fn = M.stringHarmonicFreq(n, currentLengthM(), currentTensionN(), currentMuKgM());
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = Math.max(30, Math.min(4000, fn));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.45, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 1.85);
    registerOneShot(1.85);
    setStatus('Isolated harmonic ' + n + 'f (' + Math.round(fn) + ' Hz)');
  }

  function updateStringStaff() {
    var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
    var n = Number(harmonicSelect.value);
    var activeFreq = nodeTouch > 1 ? f0 * nodeTouch : (stringMode === 'harmonic' ? f0 * n : f0);
    renderMiniStaff(stringStaffEl, [activeFreq], stringPitchLabel);
  }

  function setBridgeLengthCm(cmVal) {
    var clamped = Math.max(25, Math.min(100, cmVal));
    var stop = matchingKanonStop(clamped / 100);
    if (stop) clamped = stop.ratio * 100;
    lengthInput.value = clamped.toFixed(1);
    presetChips.forEach(function (c) {
      c.classList.remove('active');
      c.setAttribute('aria-pressed', 'false');
    });
    syncStringOutputs();
    updateStringStaff();
  }

  function handleCanvasPointer(evt, isDown) {
    var rect = musicCanvas.getBoundingClientRect();
    var x = evt.clientX - rect.left;
    var y = evt.clientY - rect.top;
    var geo = monochordGeometry(canvases.string.width, canvases.string.height);

    if (isDown) {
      var onBridge = Math.abs(x - geo.bridgeX) <= 18 && y >= geo.stringYBase - 16 && y <= geo.stringYBase + 48;
      var onRuler = x >= geo.nutX && x <= geo.endBridgeX && y >= geo.boxTop && y <= geo.boxTop + 32;
      if (onBridge || onRuler) {
        dragTarget = 'bridge';
        if (onRuler) {
          var rawCm = ((x - geo.nutX) / geo.spanW) * 100;
          setBridgeLengthCm(rawCm);
        }
        return;
      }
      if (currentLengthM() < 0.96 && x > geo.bridgeX + 12 && x <= geo.endBridgeX + 8) {
        dragTarget = 'right';
      } else {
        dragTarget = 'left';
      }
    }

    if (dragTarget === 'bridge') {
      var cm = ((x - geo.nutX) / geo.spanW) * 100;
      // Soft magnetic snap within 1.2 cm of pure Pythagorean stops
      var bestStop = null;
      var bestDist = 1.2;
      for (var i = 0; i < KANON_STOPS.length; i++) {
        var dist = Math.abs(cm - KANON_STOPS[i].ratio * 100);
        if (dist < bestDist) {
          bestDist = dist;
          bestStop = KANON_STOPS[i];
        }
      }
      lengthInput.value = (bestStop ? bestStop.ratio * 100 : Math.max(25, Math.min(100, cm))).toFixed(1);
      presetChips.forEach(function (c) {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      syncStringOutputs();
      updateStringStaff();
    } else if (dragTarget === 'right') {
      var rightSpan = Math.max(1, geo.endBridgeX - geo.bridgeX);
      var pR = Math.min(0.92, Math.max(0.08, (x - geo.bridgeX) / rightSpan));
      dragD = Math.max(-28, Math.min(28, y - geo.stringYBase));
      seedRightPluck(pR, dragD);
    } else {
      var leftSpan = Math.max(1, geo.bridgeX - geo.nutX);
      var pL = Math.min(0.92, Math.max(0.08, (x - geo.nutX) / leftSpan));
      dragD = Math.max(-34, Math.min(34, y - geo.stringYBase));
      seedPluck(pL, dragD);
    }
  }

  musicCanvas.addEventListener('pointerdown', function (evt) {
    dragging = true;
    musicCanvas.setPointerCapture(evt.pointerId);
    handleCanvasPointer(evt, true);
  });

  musicCanvas.addEventListener('pointermove', function (evt) {
    if (dragging) {
      handleCanvasPointer(evt, false);
      return;
    }
    var rect = musicCanvas.getBoundingClientRect();
    var x = evt.clientX - rect.left;
    var y = evt.clientY - rect.top;
    var geo = monochordGeometry(canvases.string.width, canvases.string.height);
    if (Math.abs(x - geo.bridgeX) <= 18 && y >= geo.stringYBase - 16 && y <= geo.stringYBase + 48) {
      musicCanvas.style.cursor = 'ew-resize';
    } else if (x >= geo.nutX && x <= geo.endBridgeX && y >= geo.boxTop && y <= geo.boxTop + 32) {
      musicCanvas.style.cursor = 'pointer';
    } else {
      musicCanvas.style.cursor = 'grab';
    }
  });

  musicCanvas.addEventListener('pointerup', function () {
    if (!dragging) return;
    dragging = false;
    if (dragTarget === 'bridge') {
      seedPluck(0.38, 24);
      var fBridge = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
      var stop = matchingKanonStop(currentLengthM());
      playPluckedString(fBridge, 0.72, 0.38, nodeTouch, stop ? 'Bridge @ ' + stop.label + ' (' + stop.name + ')' : 'Bridge @ ' + Number(lengthInput.value).toFixed(1) + ' cm');
      updateStringStaff();
    } else if (dragTarget === 'right') {
      var rightLenM = Math.max(0.04, 1.0 - currentLengthM());
      var fRight = M.stringFundamental(rightLenM, currentTensionN(), currentMuKgM());
      playPluckedString(fRight, Math.max(0.35, Math.abs(dragD) / 28), rightPluckPos, 0, 'Complementary span');
    } else {
      var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
      playPluckedString(f0, Math.max(0.35, Math.abs(dragD) / 34), lastPluckPos, nodeTouch);
      updateStringStaff();
    }
  });
  musicCanvas.addEventListener('pointercancel', function () { dragging = false; });

  document.getElementById('music-pluck-center').addEventListener('click', function () {
    seedPluck(0.5, 28);
    var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
    playPluckedString(f0, 0.8, 0.5, nodeTouch);
    updateStringStaff();
  });
  document.getElementById('music-pluck-bridge').addEventListener('click', function () {
    seedPluck(0.12, 26);
    var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
    playPluckedString(f0, 0.8, 0.12, nodeTouch);
    updateStringStaff();
  });
  document.getElementById('music-play-harmonic').addEventListener('click', function () {
    nodeTouch = 0;
    syncNodeChips();
    seedHarmonic(Number(harmonicSelect.value));
    playIsolatedHarmonic();
    updateStringStaff();
  });

  function syncNodeChips() {
    nodeChips.forEach(function (chip) {
      var val = Number(chip.dataset.nodeTouch);
      var on = val === nodeTouch;
      chip.classList.toggle('active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  nodeChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      nodeTouch = Number(chip.dataset.nodeTouch);
      syncNodeChips();
      var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
      if (nodeTouch > 1) {
        seedPluck(0.18, 26);
        playPluckedString(f0, 0.82, 0.18, nodeTouch);
      } else {
        seedPluck(0.5, 28);
        playPluckedString(f0, 0.78, 0.5, 0);
      }
      updateStringStaff();
    });
  });

  ratioChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var r = Number(chip.dataset.bridgeRatio);
      lengthInput.value = (r * 100).toFixed(1);
      presetChips.forEach(function (c) {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      syncStringOutputs();
      seedPluck(0.35, 26);
      var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
      var stop = matchingKanonStop(currentLengthM());
      playPluckedString(f0, 0.8, 0.35, nodeTouch, stop ? 'Kanōn ' + stop.label + ' · ' + stop.name : '');
      updateStringStaff();
    });
  });

  function applyStringPreset(key) {
    var p = STRING_PRESETS[key];
    if (!p) return;
    lengthInput.value = p.length;
    tensionInput.value = p.tension;
    muInput.value = p.muG;
    presetChips.forEach(function (c) {
      var on = c.dataset.stringPreset === key;
      c.classList.toggle('active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    syncStringOutputs();
    updateStringStaff();
  }

  presetChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      applyStringPreset(chip.dataset.stringPreset);
      var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
      seedPluck(0.24, 26);
      playPluckedString(f0, 0.78, 0.24, nodeTouch);
      updateStringStaff();
    });
  });

  [lengthInput, tensionInput, muInput].forEach(function (el) {
    el.addEventListener('input', function () {
      presetChips.forEach(function (c) {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      syncStringOutputs();
      updateStringStaff();
    });
  });

  harmonicSelect.addEventListener('change', function () {
    nodeTouch = 0;
    syncNodeChips();
    if (!dragging) seedHarmonic(Number(harmonicSelect.value));
    updateStringStaff();
  });

  function drawPhysicalStringSegment(ctx, x0, x1, baseY, buf, count, wireW, muG, dimmed) {
    var span = Math.max(1, x1 - x0);
    var maxAbs = 0;
    for (var i = 0; i < count; i++) {
      var a = Math.abs(buf[i]);
      if (a > maxAbs) maxAbs = a;
    }

    // 1) Cast shadow on wooden soundboard
    ctx.beginPath();
    for (var s = 0; s < count; s++) {
      var sx = x0 + span * (s / (count - 1));
      var sy = baseY + 11 + buf[s] * 0.45;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = dimmed ? 'rgba(10, 6, 3, 0.28)' : 'rgba(10, 6, 3, 0.56)';
    ctx.lineWidth = wireW + 2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 2) Persistence-of-vision standing-wave blur envelope
    if (maxAbs > 0.6) {
      ctx.beginPath();
      for (var u = 0; u < count; u++) {
        var ux = x0 + span * (u / (count - 1));
        var uy = baseY - Math.abs(buf[u]);
        if (u === 0) ctx.moveTo(ux, uy);
        else ctx.lineTo(ux, uy);
      }
      for (var d = count - 1; d >= 0; d--) {
        var dx = x0 + span * (d / (count - 1));
        var dy = baseY + Math.abs(buf[d]);
        ctx.lineTo(dx, dy);
      }
      ctx.closePath();
      ctx.fillStyle = dimmed ? 'rgba(229, 185, 112, 0.12)' : 'rgba(246, 206, 132, 0.24)';
      ctx.fill();
    }

    // 3) Bronze / gut string body + specular metallic highlight
    ctx.beginPath();
    for (var k = 0; k < count; k++) {
      var kx = x0 + span * (k / (count - 1));
      var ky = baseY + buf[k];
      if (k === 0) ctx.moveTo(kx, ky);
      else ctx.lineTo(kx, ky);
    }
    ctx.strokeStyle = dimmed ? '#8c693d' : '#d6a15c';
    ctx.lineWidth = wireW;
    ctx.stroke();

    // Wound-string texture for heavy bass strings
    if (muG >= 4.5 && !dimmed) {
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(78, 50, 18, 0.45)';
      ctx.lineWidth = Math.max(1, wireW * 0.65);
      ctx.stroke();
      ctx.restore();
    }

    // Specular highlight thread along top edge
    ctx.beginPath();
    for (var h = 0; h < count; h++) {
      var hx = x0 + span * (h / (count - 1));
      var hy = baseY + buf[h] - wireW * 0.22;
      if (h === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.strokeStyle = dimmed ? 'rgba(255, 240, 210, 0.28)' : 'rgba(255, 249, 230, 0.82)';
    ctx.lineWidth = Math.max(0.75, wireW * 0.28);
    ctx.stroke();
  }

  function drawStringTab(realDt) {
    var w = canvases.string.width;
    var h = canvases.string.height;
    if (w < 60 || h < 60) return;
    var ctx = canvases.string.ctx;
    var L = currentLengthM();
    var T = currentTensionN();
    var mu = currentMuKgM();
    var muG = mu * 1000;
    var speed = M.stringWaveSpeed(T, mu);
    var n = Number(harmonicSelect.value);
    var f0 = M.stringFundamental(L, T, mu);
    var activeModeN = nodeTouch > 1 ? nodeTouch : (stringMode === 'harmonic' ? n : 1);
    var fn = f0 * activeModeN;
    var wavelengthCm = (2 * L / activeModeN) * 100;
    var geo = monochordGeometry(w, h);

    if (!dragging) stepString(realDt);

    // 1) Workshop backdrop
    ctx.clearRect(0, 0, w, h);
    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#1a130f');
    bgGrad.addColorStop(1, '#0d0907');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2) Wooden Resonant Soundbox
    var boxW = geo.boxRight - geo.boxLeft;
    var boxH = geo.boxBottom - geo.boxTop;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    var woodGrad = ctx.createLinearGradient(geo.boxLeft, geo.boxTop, geo.boxLeft, geo.boxBottom);
    woodGrad.addColorStop(0, '#85532b');
    woodGrad.addColorStop(0.16, '#9c6638');
    woodGrad.addColorStop(0.55, '#7c4c26');
    woodGrad.addColorStop(0.88, '#623a1c');
    woodGrad.addColorStop(1, '#472811');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.roundRect(geo.boxLeft, geo.boxTop, boxW, boxH, 7);
    ctx.fill();
    ctx.restore();

    // Subtle horizontal cedar/olivewood grain & inlaid purfling border
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(geo.boxLeft, geo.boxTop, boxW, boxH, 7);
    ctx.clip();
    ctx.strokeStyle = 'rgba(42, 21, 7, 0.24)';
    ctx.lineWidth = 1;
    for (var gy = geo.boxTop + 8; gy < geo.boxBottom; gy += 7) {
      ctx.beginPath();
      ctx.moveTo(geo.boxLeft, gy);
      ctx.bezierCurveTo(
        geo.boxLeft + boxW * 0.33, gy + ((gy % 14 === 0) ? 2 : -2),
        geo.boxLeft + boxW * 0.66, gy + ((gy % 14 === 0) ? -2 : 2),
        geo.boxRight, gy
      );
      ctx.stroke();
    }
    ctx.restore();

    // Outer box bevel & inner purfling line
    ctx.strokeStyle = 'rgba(235, 195, 136, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(geo.boxLeft, geo.boxTop, boxW, boxH, 7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(35, 18, 6, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(geo.boxLeft + 5, geo.boxTop + 5, boxW - 10, boxH - 10, 4);
    ctx.stroke();

    // 3) Carved Soundhole Rosette
    var holeX = (geo.nutX + geo.endBridgeX) * 0.5;
    var holeY = geo.stringYBase + 8;
    var holeR = Math.max(8, Math.min(36, boxH * 0.26));
    var holeGrad = ctx.createRadialGradient(holeX, holeY, 2, holeX, holeY, holeR);
    holeGrad.addColorStop(0, soundboardGlow > 0.02 ? 'rgba(' + Math.round(70 + soundboardGlow * 110) + ',' + Math.round(38 + soundboardGlow * 55) + ',14,0.96)' : '#120b06');
    holeGrad.addColorStop(0.78, '#1a0f08');
    holeGrad.addColorStop(1, '#2d1a0d');
    ctx.fillStyle = holeGrad;
    ctx.beginPath();
    ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2);
    ctx.fill();

    // Concentric rosette purfling rings
    ctx.strokeStyle = 'rgba(245, 213, 152, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(holeX, holeY, holeR + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40, 22, 10, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(holeX, holeY, holeR + 7, 0, Math.PI * 2);
    ctx.stroke();

    // Delicate wooden lattice inside soundhole
    ctx.save();
    ctx.beginPath();
    ctx.arc(holeX, holeY, holeR - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(182, 130, 74, 0.25)';
    ctx.lineWidth = 1.2;
    for (var rAng = 0; rAng < 6; rAng++) {
      var radA = (rAng * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(holeX - Math.cos(radA) * holeR, holeY - Math.sin(radA) * holeR);
      ctx.lineTo(holeX + Math.cos(radA) * holeR, holeY + Math.sin(radA) * holeR);
      ctx.stroke();
    }
    ctx.restore();

    // 4) Graduated Brass Kanōn Ratio Ruler along top of soundboard
    var rulerY = geo.boxTop + 7;
    var rulerH = 20;
    var rulerGrad = ctx.createLinearGradient(0, rulerY, 0, rulerY + rulerH);
    rulerGrad.addColorStop(0, 'rgba(222, 185, 118, 0.22)');
    rulerGrad.addColorStop(1, 'rgba(120, 82, 36, 0.28)');
    ctx.fillStyle = rulerGrad;
    ctx.fillRect(geo.nutX, rulerY, geo.spanW, rulerH);
    ctx.strokeStyle = 'rgba(235, 198, 135, 0.36)';
    ctx.lineWidth = 1;
    ctx.strokeRect(geo.nutX, rulerY, geo.spanW, rulerH);

    KANON_STOPS.forEach(function (st) {
      var tx = geo.nutX + st.ratio * geo.spanW;
      var activeStop = Math.abs(L - st.ratio) < 0.008;
      ctx.strokeStyle = activeStop ? '#fde68a' : 'rgba(245, 222, 179, 0.55)';
      ctx.lineWidth = activeStop ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, rulerY + rulerH - 7);
      ctx.lineTo(tx, rulerY + rulerH);
      ctx.stroke();
      ctx.fillStyle = activeStop ? '#fde68a' : 'rgba(245, 222, 179, 0.8)';
      ctx.font = activeStop ? '800 9.5px "IBM Plex Mono", monospace' : '600 9px "IBM Plex Mono", monospace';
      var lblW = ctx.measureText(st.label).width;
      ctx.fillText(st.label, Math.min(geo.endBridgeX - lblW - 2, tx - lblW / 2), rulerY + 11);
    });

    // 5) Left Carved Tuning Peg & Bone Nut
    var pegGrad = ctx.createLinearGradient(0, geo.stringYBase - 9, 0, geo.stringYBase + 9);
    pegGrad.addColorStop(0, '#5a361a');
    pegGrad.addColorStop(0.5, '#3b210e');
    pegGrad.addColorStop(1, '#241307');
    ctx.fillStyle = pegGrad;
    ctx.beginPath();
    ctx.roundRect(12, geo.stringYBase - 5, geo.boxLeft - 10, 10, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(16, geo.stringYBase - 8, 6, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Brass tuning collar
    ctx.fillStyle = '#d4a359';
    ctx.fillRect(geo.boxLeft - 5, geo.stringYBase - 6, 6, 12);

    // Bone Nut at nutX
    ctx.fillStyle = '#f5eedc';
    ctx.strokeStyle = '#6b4726';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(geo.nutX - 4, geo.stringYBase - 3, 8, 22, 2);
    ctx.fill();
    ctx.stroke();

    // 6) Right Fixed Saddle, Brass Pulley & Hanging Bronze Tension Weight
    ctx.fillStyle = '#e7dcc5';
    ctx.beginPath();
    ctx.roundRect(geo.endBridgeX - 3, geo.stringYBase - 3, 7, 22, 2);
    ctx.fill();

    // Pulley at right edge of soundbox
    var pulleyX = geo.boxRight + 10;
    var pulleyY = geo.stringYBase + 10;
    var pulleyR = 10;
    // Bracket
    ctx.fillStyle = '#926734';
    ctx.fillRect(geo.boxRight - 2, pulleyY - 3, 13, 6);
    // Brass wheel
    var wheelGrad = ctx.createRadialGradient(pulleyX - 2, pulleyY - 2, 1, pulleyX, pulleyY, pulleyR);
    wheelGrad.addColorStop(0, '#fde68a');
    wheelGrad.addColorStop(0.7, '#b7833a');
    wheelGrad.addColorStop(1, '#6b4719');
    ctx.fillStyle = wheelGrad;
    ctx.beginPath();
    ctx.arc(pulleyX, pulleyY, pulleyR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2410';
    ctx.beginPath();
    ctx.arc(pulleyX, pulleyY, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // String segment over pulley down to hanging bronze weight
    var weightTopY = pulleyY + 26;
    var weightW = 24 + ((T - 30) / 150) * 14;
    var weightH = 26 + ((T - 30) / 150) * 14;
    var ropeX = pulleyX + pulleyR - 1;
    ctx.strokeStyle = '#d6a15c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(geo.endBridgeX, geo.stringYBase);
    ctx.lineTo(pulleyX, pulleyY - pulleyR + 1);
    ctx.arc(pulleyX, pulleyY, pulleyR - 1, -Math.PI / 2, 0);
    ctx.lineTo(ropeX, weightTopY);
    ctx.stroke();

    // Cast-bronze trapezoidal weight
    var wGrad = ctx.createLinearGradient(ropeX - weightW / 2, weightTopY, ropeX + weightW / 2, weightTopY);
    wGrad.addColorStop(0, '#6e4e26');
    wGrad.addColorStop(0.35, '#d4a359');
    wGrad.addColorStop(0.7, '#9c6e32');
    wGrad.addColorStop(1, '#4f3617');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.moveTo(ropeX - weightW * 0.34, weightTopY);
    ctx.lineTo(ropeX + weightW * 0.34, weightTopY);
    ctx.lineTo(ropeX + weightW * 0.5, weightTopY + weightH);
    ctx.lineTo(ropeX - weightW * 0.5, weightTopY + weightH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#1f1307';
    ctx.font = '800 9px "IBM Plex Mono", monospace';
    var tTxt = T.toFixed(0) + 'N';
    ctx.fillText(tTxt, ropeX - ctx.measureText(tTxt).width / 2, weightTopY + weightH * 0.64);

    // 7) Subtle harmonic node guide lines on left span
    if ((stringMode === 'harmonic' && n > 1) || nodeTouch > 1) {
      var modeCount = nodeTouch > 1 ? nodeTouch : n;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
      ctx.lineWidth = 1.2;
      for (var k = 1; k < modeCount; k++) {
        var nx = geo.nutX + (geo.bridgeX - geo.nutX) * (k / modeCount);
        ctx.beginPath();
        ctx.moveTo(nx, geo.stringYBase - 26);
        ctx.lineTo(nx, geo.stringYBase + 26);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8) Physical Bronze/Gut Strings (Right Complementary + Left Sounding Span)
    var wireW = Math.max(1.5, Math.min(4.2, 1.3 + Math.sqrt(muG) * 0.56));
    if (L < 0.96) {
      drawPhysicalStringSegment(ctx, geo.bridgeX, geo.endBridgeX, geo.stringYBase, rightY, N_RIGHT, wireW, muG, true);
    }
    drawPhysicalStringSegment(ctx, geo.nutX, geo.bridgeX, geo.stringYBase, stringY, N_NODES, wireW, muG, false);

    // 9) Movable Carved Wooden Bridge (Magas) at bridgeX
    var bx = geo.bridgeX;
    var by = geo.stringYBase;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 5, 2, 0.5)';
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + 35);
    ctx.lineTo(bx + 15, by + 35);
    ctx.lineTo(bx + 9, by + 7);
    ctx.lineTo(bx - 5, by + 7);
    ctx.closePath();
    ctx.fill();

    var bridgeGrad = ctx.createLinearGradient(bx - 11, by, bx + 11, by);
    bridgeGrad.addColorStop(0, '#3a1f0d');
    bridgeGrad.addColorStop(0.5, '#6e3f1c');
    bridgeGrad.addColorStop(1, '#2b1608');
    ctx.fillStyle = bridgeGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 2);
    ctx.lineTo(bx + 5, by + 2);
    ctx.lineTo(bx + 11, by + 33);
    ctx.lineTo(bx - 11, by + 33);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 210, 150, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Ivory saddle cap under the string
    ctx.fillStyle = '#faf3e3';
    ctx.fillRect(bx - 5, by - 1, 10, 4);
    // Small brass grip dots
    ctx.fillStyle = '#e5b970';
    ctx.beginPath();
    ctx.arc(bx, by + 18, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bridge readout pill below soundbox
    var activeStopTag = matchingKanonStop(L);
    var bridgeTag = (activeStopTag ? activeStopTag.label + ' · ' : '') + (L * 100).toFixed(1) + ' cm';
    ctx.font = '700 10px "IBM Plex Mono", monospace';
    var tagW = ctx.measureText(bridgeTag).width + 12;
    var tagX = Math.max(geo.boxLeft, Math.min(geo.boxRight - tagW, bx - tagW / 2));
    var tagY = geo.boxBottom + 7;
    ctx.fillStyle = 'rgba(26, 17, 11, 0.92)';
    ctx.strokeStyle = 'rgba(229, 185, 112, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(tagX, tagY, tagW, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillText(bridgeTag, tagX + 6, tagY + 12.5);

    // 10) Touch-node diamond & pluck drag cue
    if (nodeTouch > 1) {
      var tx = geo.nutX + (geo.bridgeX - geo.nutX) * (1 / nodeTouch);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(tx, by - 8);
      ctx.lineTo(tx + 6, by);
      ctx.lineTo(tx, by + 8);
      ctx.lineTo(tx - 6, by);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 10.5px Inter, sans-serif';
      ctx.fillText('touch L/' + nodeTouch, Math.max(geo.nutX, tx - 24), by - 13);
    }

    if (dragging && dragTarget !== 'bridge') {
      var segX0 = dragTarget === 'right' ? geo.bridgeX : geo.nutX;
      var segX1 = dragTarget === 'right' ? geo.endBridgeX : geo.bridgeX;
      var segPos = dragTarget === 'right' ? rightPluckPos : lastPluckPos;
      var px = segX0 + (segX1 - segX0) * segPos;
      var py = by + dragD;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 10.5px Inter, sans-serif';
      ctx.fillText('pluck ' + Math.round(segPos * 100) + '% (release)', Math.max(geo.boxLeft, Math.min(geo.boxRight - 130, px - 42)), by - 22);
    }

    // 11) Top parchment telemetry bar
    ctx.fillStyle = '#e7dcc8';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    var ratioLabel = activeStopTag ? ' (' + activeStopTag.name + ')' : '';
    ctx.fillText(
      'L = ' + (L * 100).toFixed(1) + ' cm' + ratioLabel + '  ·  T = ' + T.toFixed(0) + ' N  ·  μ = ' + muG.toFixed(1) + ' g/m  ·  v = ' + speed.toFixed(0) + ' m/s',
      16, 20
    );

    rF0.textContent = Math.round(f0) + ' Hz';
    rFn.textContent = Math.round(fn) + ' Hz';
    rWave.textContent = Math.round(wavelengthCm) + ' cm';
    rPattern.textContent = nodeTouch > 1
      ? nodeTouch + ' loops (node L/' + nodeTouch + ')'
      : (stringMode === 'harmonic' ? n + (n === 1 ? ' loop' : ' loops') : 'plucked @ ' + Math.round(lastPluckPos * 100) + '% L');

    // Harmonic bar chart with peak-hold ticks
    var hw = canvases.harmonics.width;
    var hh = canvases.harmonics.height;
    var hctx = canvases.harmonics.ctx;
    hctx.clearRect(0, 0, hw, hh);
    hctx.fillStyle = '#0c0907';
    hctx.fillRect(0, 0, hw, hh);
    var amps = harmonicContent();
    var maxAmp = Math.max(1, Math.max.apply(null, amps));
    var gap = 6;
    var barW = (hw - gap * (amps.length + 1)) / amps.length;
    amps.forEach(function (amp, idx) {
      var norm = amp / maxAmp;
      if (norm > peakHarmonics[idx]) peakHarmonics[idx] = norm;
      else peakHarmonics[idx] = Math.max(norm, peakHarmonics[idx] * 0.985);
      var barH = norm * (hh - 20);
      var peakH = peakHarmonics[idx] * (hh - 20);
      var bxBar = gap + idx * (barW + gap);
      hctx.fillStyle = idx === 0 ? '#f59e0b' : 'hsl(' + (36 + norm * 16) + ', 78%, ' + (46 + norm * 24) + '%)';
      hctx.fillRect(bxBar, hh - barH - 13, barW, barH);
      hctx.fillStyle = 'rgba(255,245,220,0.72)';
      hctx.fillRect(bxBar, hh - peakH - 14, barW, 1.5);
      hctx.fillStyle = '#e7dcc8';
      hctx.font = '700 9px Inter, sans-serif';
      hctx.fillText((idx + 1) + 'f', bxBar + barW / 2 - 5, hh - 2);
    });
  }

  // ── Tab 2: Oscilloscope & Fourier Additive Synth ──────────────────────────

  var scopeCanvas = document.getElementById('scope-canvas');
  var spectrumCanvas = document.getElementById('spectrum-canvas');
  canvases.scope = SimKit.canvas2d(scopeCanvas, { box: scopeCanvas.parentElement });
  canvases.spectrum = SimKit.canvas2d(spectrumCanvas, { box: spectrumCanvas.parentElement });

  var scopePlayBtn = document.getElementById('audio-play');
  var scopeStopBtn = document.getElementById('audio-stop');
  var scopeMicBtn = document.getElementById('audio-mic');
  var scopeFreqInput = document.getElementById('scope-freq');
  var scopeFreqOut = document.getElementById('scope-freq-out');
  var scopeLabel = document.getElementById('scope-label');
  var waveButtons = Array.prototype.slice.call(document.querySelectorAll('[data-wave]'));
  var harmSliders = [];
  var harmOutputs = [];
  for (var hIdx = 1; hIdx <= 8; hIdx++) {
    harmSliders.push(document.getElementById('harm-slider-' + hIdx));
    harmOutputs.push(document.getElementById('harm-out-' + hIdx));
  }

  var activeWave = 'sine';
  var harmWeights = [1, 0, 0, 0, 0, 0, 0, 0];

  function wavePresetWeights(wave) {
    var out = [];
    for (var n = 1; n <= 8; n++) {
      if (wave === 'sine') out.push(n === 1 ? 1 : 0);
      else if (wave === 'square') out.push(n % 2 ? 1 / n : 0);
      else if (wave === 'sawtooth') out.push(1 / n);
      else if (wave === 'triangle') out.push(n % 2 ? 1 / (n * n) : 0);
      else out.push(0.45);
    }
    return out;
  }

  function syncHarmonicSliders() {
    harmSliders.forEach(function (sl, i) {
      if (!sl) return;
      var pct = Math.round(harmWeights[i] * 100);
      sl.value = String(pct);
      if (harmOutputs[i]) harmOutputs[i].textContent = pct + '%';
    });
  }

  function makeNoiseBuffer(ctx) {
    var bufferSize = 2 * ctx.sampleRate;
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    return noise;
  }

  function buildPeriodicWave(ctx) {
    var real = new Float32Array(9);
    var imag = new Float32Array(9);
    var sumSq = 0;
    for (var n = 1; n <= 8; n++) {
      var w = harmWeights[n - 1] || 0;
      imag[n] = w;
      sumSq += w * w;
    }
    if (sumSq < 1e-6) imag[1] = 1;
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  function syncScopeButtons() {
    if (scopePlayBtn) {
      scopePlayBtn.classList.toggle('active', scopePlaying);
      scopePlayBtn.setAttribute('aria-pressed', scopePlaying ? 'true' : 'false');
    }
    if (scopeMicBtn) {
      scopeMicBtn.classList.toggle('active', micActive);
      scopeMicBtn.setAttribute('aria-pressed', micActive ? 'true' : 'false');
    }
    if (scopeStopBtn) scopeStopBtn.disabled = !(scopePlaying || micActive);
  }

  function startScopeSynth(wave) {
    var ctx = ensureAudio();
    stopTuningAudio();
    stopResAudio();
    stopScopeAudio();
    activeWave = wave;
    var hz = Number(scopeFreqInput ? scopeFreqInput.value : 220);
    if (wave === 'noise') {
      scopeSource = makeNoiseBuffer(ctx);
      scopeLabel.textContent = 'noise (live)';
      setStatus('White noise playing');
    } else if (wave === 'custom') {
      scopeSource = ctx.createOscillator();
      scopeSource.setPeriodicWave(buildPeriodicWave(ctx));
      scopeSource.frequency.value = hz;
      scopeLabel.textContent = 'Fourier synth @ ' + hz + ' Hz';
      setStatus('Fourier synth @ ' + hz + ' Hz');
    } else {
      scopeSource = ctx.createOscillator();
      scopeSource.type = wave;
      scopeSource.frequency.value = hz;
      scopeLabel.textContent = wave + ' @ ' + hz + ' Hz';
      setStatus(wave + ' @ ' + hz + ' Hz');
    }
    scopeSource.connect(masterGain);
    scopeSource.start();
    scopePlaying = true;
    syncScopeButtons();
    syncAudioButtons();
  }

  async function startMicInput() {
    var ctx = ensureAudio();
    stopTuningAudio();
    stopResAudio();
    stopScopeAudio();
    scopeLabel.textContent = 'microphone';
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone API unavailable');
      }
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      scopeSource = ctx.createMediaStreamSource(micStream);
      scopeSource.connect(analyser);
      micActive = true;
      setStatus('Mic input active');
    } catch (err) {
      scopeLabel.textContent = 'mic unavailable';
      setStatus('Mic permission denied');
      micActive = false;
    }
    syncScopeButtons();
    syncAudioButtons();
  }

  waveButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      waveButtons.forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      activeWave = btn.dataset.wave;
      if (activeWave !== 'custom') {
        harmWeights = wavePresetWeights(activeWave);
        syncHarmonicSliders();
      }
      scopeLabel.textContent = activeWave;
      if (scopePlaying) startScopeSynth(activeWave);
    });
  });

  harmSliders.forEach(function (sl, idx) {
    if (!sl) return;
    sl.addEventListener('input', function () {
      harmWeights[idx] = Number(sl.value) / 100;
      if (harmOutputs[idx]) harmOutputs[idx].textContent = sl.value + '%';
      activeWave = 'custom';
      waveButtons.forEach(function (b) {
        var on = b.dataset.wave === 'custom';
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      scopeLabel.textContent = 'custom Fourier';
      if (scopePlaying && scopeSource && audioCtx && scopeSource.setPeriodicWave) {
        scopeSource.setPeriodicWave(buildPeriodicWave(audioCtx));
      } else if (scopePlaying) {
        startScopeSynth('custom');
      }
    });
  });

  if (scopeFreqInput) {
    scopeFreqInput.addEventListener('input', function () {
      var hz = Number(scopeFreqInput.value);
      var info = M.freqToPitchInfo(hz);
      if (scopeFreqOut) scopeFreqOut.textContent = hz + ' Hz (' + info.noteName + ')';
      if (scopePlaying && scopeSource && scopeSource.frequency && audioCtx) {
        scopeSource.frequency.setTargetAtTime(hz, audioCtx.currentTime, 0.02);
        scopeLabel.textContent = activeWave + ' @ ' + hz + ' Hz';
        setStatus(activeWave + ' @ ' + hz + ' Hz');
      }
    });
  }

  if (scopePlayBtn) scopePlayBtn.addEventListener('click', function () { startScopeSynth(activeWave); });
  if (scopeStopBtn) scopeStopBtn.addEventListener('click', function () {
    stopScopeAudio();
    setStatus('Stopped');
    syncAudioButtons();
  });
  if (scopeMicBtn) scopeMicBtn.addEventListener('click', startMicInput);

  function drawGrid(ctx, w, h, axisY) {
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    for (var x = 0; x <= w; x += Math.max(40, w / 8)) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (var y = 0; y <= h; y += Math.max(34, h / 5)) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(226,232,240,0.32)';
    ctx.beginPath();
    ctx.moveTo(0, axisY);
    ctx.lineTo(w, axisY);
    ctx.stroke();
  }

  function drawScopeTab(animTime) {
    var sw = canvases.scope.width;
    var sh = canvases.scope.height;
    var sctx = canvases.scope.ctx;
    var fw = canvases.spectrum.width;
    var fh = canvases.spectrum.height;
    var fctx = canvases.spectrum.ctx;

    sctx.clearRect(0, 0, sw, sh);
    fctx.clearRect(0, 0, fw, fh);
    sctx.fillStyle = '#020617';
    fctx.fillStyle = '#020617';
    sctx.fillRect(0, 0, sw, sh);
    fctx.fillRect(0, 0, fw, fh);
    drawGrid(sctx, sw, sh, sh / 2);

    sctx.strokeStyle = '#5eead4';
    sctx.lineWidth = 2.6;

    var liveScope = (scopePlaying || micActive) && analyser && audioCtx;
    if (liveScope) {
      var timeData = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(timeData);
      var center = 128;
      var start = 0;
      for (var i = 1; i < timeData.length - 1; i++) {
        if (timeData[i - 1] < center && timeData[i] >= center && timeData[i + 1] > timeData[i]) {
          start = i;
          break;
        }
      }
      var usable = Math.min(timeData.length - start, Math.floor(timeData.length * 0.55));
      sctx.beginPath();
      for (var j = 0; j < usable; j++) {
        var tx = (j / Math.max(1, usable - 1)) * sw;
        var norm = (timeData[start + j] - 128) / 128;
        var ty = sh * 0.5 + norm * sh * 0.42;
        if (j === 0) sctx.moveTo(tx, ty);
        else sctx.lineTo(tx, ty);
      }
      sctx.stroke();

      var freqData = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(freqData);
      var minHz = 40;
      var maxHz = 8000;
      var nyquist = audioCtx.sampleRate / 2;
      var bars = 88;
      for (var b = 0; b < bars; b++) {
        var lowHz = minHz * Math.pow(maxHz / minHz, b / bars);
        var highHz = minHz * Math.pow(maxHz / minHz, (b + 1) / bars);
        var lowBin = Math.max(0, Math.floor(lowHz / nyquist * freqData.length));
        var highBin = Math.min(freqData.length - 1, Math.ceil(highHz / nyquist * freqData.length));
        var peak = 0;
        for (var k = lowBin; k <= highBin; k++) peak = Math.max(peak, freqData[k]);
        var val = Math.pow(peak / 255, 0.72);
        var bh = val * (fh - 34);
        fctx.fillStyle = 'hsl(' + (174 + val * 42) + ', 82%, ' + (42 + val * 26) + '%)';
        fctx.fillRect((b * fw) / bars, fh - bh - 18, Math.max(1, fw / bars - 2), bh);
      }
      fctx.fillStyle = '#cbd5e1';
      fctx.font = '700 10px Inter, sans-serif';
      [[100, '100 Hz'], [1000, '1 kHz'], [5000, '5 kHz']].forEach(function (tick) {
        var xPos = (Math.log(tick[0] / minHz) / Math.log(maxHz / minHz)) * fw;
        fctx.fillText(tick[1], xPos + 3, fh - 4);
        fctx.fillRect(xPos, fh - 18, 1, 5);
      });
    } else {
      // Ideal live waveform preview from current pitch + harmonic weights
      var hz = Number(scopeFreqInput ? scopeFreqInput.value : 220);
      var cycles = 2.4 * (hz / 220);
      var phaseDrift = reducedMotion() ? 0 : animTime * 1.8;
      sctx.beginPath();
      var peakSample = 0.001;
      var samples = new Float32Array(Math.max(2, Math.floor(sw)));
      for (var x = 0; x < samples.length; x++) {
        var p = x / samples.length;
        var theta = p * Math.PI * 2 * cycles + phaseDrift;
        var yVal = 0;
        if (activeWave === 'noise') {
          yVal = Math.sin(x * 17.3 + phaseDrift * 3) * Math.cos(x * 3.1 - phaseDrift);
        } else if (activeWave === 'custom') {
          for (var n = 1; n <= 8; n++) {
            yVal += harmWeights[n - 1] * Math.sin(n * theta);
          }
        } else if (activeWave === 'square') {
          yVal = Math.sin(theta) >= 0 ? 0.78 : -0.78;
        } else if (activeWave === 'sawtooth') {
          var cyc = (p * cycles + phaseDrift / (Math.PI * 2));
          yVal = 2 * (cyc - Math.floor(0.5 + cyc)) * 0.82;
        } else if (activeWave === 'triangle') {
          yVal = (2 / Math.PI) * Math.asin(Math.sin(theta)) * 0.9;
        } else {
          yVal = Math.sin(theta) * 0.85;
        }
        samples[x] = yVal;
        if (Math.abs(yVal) > peakSample) peakSample = Math.abs(yVal);
      }
      var normScale = peakSample > 1 ? 1 / peakSample : 1;
      for (var sx = 0; sx < samples.length; sx++) {
        var py = sh * 0.5 - samples[sx] * normScale * sh * 0.34;
        if (sx === 0) sctx.moveTo(sx, py);
        else sctx.lineTo(sx, py);
      }
      sctx.stroke();

      // Ideal harmonic spectrum preview
      if (activeWave === 'noise') {
        for (var nb = 0; nb < 64; nb++) {
          var pseudo = Math.abs(Math.sin(nb * 78.233) * 43758.5453 % 1);
          var nval = 0.25 + pseudo * 0.62;
          fctx.fillStyle = '#5eead4';
          fctx.fillRect((nb * fw) / 64, fh - nval * (fh - 34) - 18, Math.max(1, fw / 64 - 2), nval * (fh - 34));
        }
      } else {
        var colW = (fw - 28) / 8;
        for (var hn = 1; hn <= 8; hn++) {
          var amp = harmWeights[hn - 1] || 0;
          var bhIdeal = Math.min(1, amp) * (fh - 42);
          var bxIdeal = 14 + (hn - 1) * colW + colW * 0.16;
          fctx.fillStyle = hn === 1 ? '#fbbf24' : '#5eead4';
          fctx.fillRect(bxIdeal, fh - bhIdeal - 20, colW * 0.68, bhIdeal);
          fctx.fillStyle = '#cbd5e1';
          fctx.font = '700 10px Inter, sans-serif';
          fctx.fillText(hn + 'f', bxIdeal + colW * 0.2, fh - 5);
        }
      }
    }

    fctx.fillStyle = '#cbd5e1';
    fctx.font = '700 10px Inter, sans-serif';
    fctx.fillText(liveScope ? 'live FFT (40 Hz – 8 kHz)' : 'harmonic ingredients (1f – 8f)', 10, 14);
  }

  // ── Tab 3: Tuning & Interval Ratios ───────────────────────────────────────

  var tuningCanvas = document.getElementById('tuning-canvas');
  canvases.tuning = SimKit.canvas2d(tuningCanvas, { box: tuningCanvas.parentElement });

  var tuningSystemChips = Array.prototype.slice.call(document.querySelectorAll('[data-tuning-sys]'));
  var tuningIntervalBtns = Array.prototype.slice.call(document.querySelectorAll('[data-interval]'));
  var tuningPlayBtn = document.getElementById('tuning-play');
  var tuningStopBtn = document.getElementById('tuning-stop');
  var tuningRName = document.getElementById('tuning-r-name');
  var tuningRCents = document.getElementById('tuning-r-cents');
  var tuningRDelta = document.getElementById('tuning-r-delta');
  var tuningRBeat = document.getElementById('tuning-r-beat');
  var tuningDesc = document.getElementById('tuning-desc');
  var tuningStaffEl = document.getElementById('pom-tuning-staff');
  var tuningPitchLabel = document.getElementById('pom-tuning-pitch');

  var currentTuningSys = 'just';
  var currentIntervalId = 'fifth';

  function currentIntervalMetrics() {
    return M.getIntervalMetrics(currentIntervalId, currentTuningSys, 220);
  }

  function syncTuningButtons() {
    if (tuningPlayBtn) {
      tuningPlayBtn.textContent = tuningPlaying ? 'Holding Tone…' : 'Play / Hold';
      tuningPlayBtn.classList.toggle('active', tuningPlaying);
      tuningPlayBtn.setAttribute('aria-pressed', tuningPlaying ? 'true' : 'false');
    }
    if (tuningStopBtn) tuningStopBtn.disabled = !tuningPlaying;
  }

  function updateTuningReadouts() {
    var info = currentIntervalMetrics();
    if (tuningRName) tuningRName.textContent = info.ratioText;
    if (tuningRCents) tuningRCents.textContent = info.cents.toFixed(1) + ' ¢';
    if (tuningRDelta) {
      var d = info.deltaCents;
      tuningRDelta.textContent = (d >= 0 ? '+' : '') + d.toFixed(2) + ' ¢';
    }
    if (tuningRBeat) {
      tuningRBeat.textContent = info.beatHz === 0 ? '0 Hz (pure)' : info.beatHz.toFixed(2) + ' Hz';
    }
    if (tuningDesc) tuningDesc.textContent = info.description;
    renderMiniStaff(tuningStaffEl, info.freqs, tuningPitchLabel);
  }

  function startTuningAudio() {
    var ctx = ensureAudio();
    stopScopeAudio();
    stopResAudio();
    var info = currentIntervalMetrics();

    if (tuningPlaying && tuningVoices.length === info.freqs.length) {
      var now = ctx.currentTime;
      info.freqs.forEach(function (hz, idx) {
        tuningVoices[idx].osc.frequency.exponentialRampToValueAtTime(hz, now + 0.03);
      });
      setStatus(info.label + ' (' + info.system.toUpperCase() + ')');
      return;
    }

    stopTuningAudio();
    var tNow = ctx.currentTime;
    var perGain = 0.42 / info.freqs.length;
    info.freqs.forEach(function (hz) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, tNow);
      g.gain.exponentialRampToValueAtTime(perGain, tNow + 0.04);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(tNow);
      tuningVoices.push({ osc: osc, gain: g });
    });
    tuningPlaying = true;
    syncTuningButtons();
    syncAudioButtons();
    setStatus(info.label + ' (' + info.system.toUpperCase() + ')');
  }

  tuningSystemChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      currentTuningSys = chip.dataset.tuningSys;
      tuningSystemChips.forEach(function (c) {
        var on = c.dataset.tuningSys === currentTuningSys;
        c.classList.toggle('active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      updateTuningReadouts();
      if (tuningPlaying) startTuningAudio();
    });
  });

  tuningIntervalBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentIntervalId = btn.dataset.interval;
      tuningIntervalBtns.forEach(function (b) {
        var on = b.dataset.interval === currentIntervalId;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      updateTuningReadouts();
      startTuningAudio();
    });
  });

  if (tuningPlayBtn) {
    tuningPlayBtn.addEventListener('click', function () {
      if (tuningPlaying) {
        stopTuningAudio();
        setStatus('Stopped');
        syncAudioButtons();
      } else {
        startTuningAudio();
      }
    });
  }
  if (tuningStopBtn) {
    tuningStopBtn.addEventListener('click', function () {
      stopTuningAudio();
      setStatus('Stopped');
      syncAudioButtons();
    });
  }

  function drawTuningTab(animTime) {
    var w = canvases.tuning.width;
    var h = canvases.tuning.height;
    var tctx = canvases.tuning.ctx;
    var info = currentIntervalMetrics();

    tctx.clearRect(0, 0, w, h);
    tctx.fillStyle = '#020617';
    tctx.fillRect(0, 0, w, h);

    // Split into left Lissajous portrait and right beat waveform + cents bar
    var splitX = Math.round(w * 0.42);
    tctx.strokeStyle = 'rgba(148,163,184,0.22)';
    tctx.lineWidth = 1;
    tctx.beginPath();
    tctx.moveTo(splitX, 14);
    tctx.lineTo(splitX, h - 14);
    tctx.stroke();

    // 1) Lissajous phase portrait
    var lcx = splitX * 0.5;
    var lcy = h * 0.52;
    var rad = Math.min(splitX * 0.36, h * 0.36);
    tctx.strokeStyle = 'rgba(148,163,184,0.16)';
    tctx.strokeRect(lcx - rad, lcy - rad, rad * 2, rad * 2);

    var f1 = info.freqs[0];
    var f2 = info.freqs.length > 1 ? info.freqs[1] : f1;
    var ratio = f2 / f1;
    // Animate relative phase advance at the real mistuning/beat speed!
    var phaseWalk = reducedMotion() ? 0 : animTime * (info.beatHz > 0 ? Math.min(8, info.beatHz * 0.45) : 0);
    tctx.beginPath();
    var lissSteps = 420;
    for (var i = 0; i <= lissSteps; i++) {
      var u = (i / lissSteps) * Math.PI * 16;
      var lx = lcx + Math.sin(u) * rad * 0.92;
      var ly = lcy - Math.sin(u * ratio + phaseWalk) * rad * 0.92;
      if (i === 0) tctx.moveTo(lx, ly);
      else tctx.lineTo(lx, ly);
    }
    tctx.strokeStyle = info.beatHz === 0 ? '#5eead4' : '#fbbf24';
    tctx.lineWidth = 2;
    tctx.stroke();

    tctx.fillStyle = '#cbd5e1';
    tctx.font = '700 11px Inter, sans-serif';
    tctx.fillText('Lissajous phase portrait', 14, 20);
    tctx.fillStyle = info.beatHz === 0 ? '#5eead4' : '#fbbf24';
    tctx.font = '600 11px Inter, sans-serif';
    tctx.fillText(info.beatHz === 0 ? 'pattern locked (pure ratio)' : 'pattern rotates (' + info.beatHz.toFixed(1) + ' Hz beat)', 14, h - 12);

    // 2) Right top: Superposed waveform + beat envelope
    var rx0 = splitX + 16;
    var rw = w - rx0 - 14;
    var waveMidY = h * 0.36;
    var waveAmp = h * 0.2;

    tctx.strokeStyle = 'rgba(148,163,184,0.22)';
    tctx.beginPath();
    tctx.moveTo(rx0, waveMidY);
    tctx.lineTo(rx0 + rw, waveMidY);
    tctx.stroke();

    var winSec = info.beatHz > 0 ? Math.min(1.2, Math.max(0.28, 2.2 / info.beatHz)) : 0.04;
    var scroll = reducedMotion() ? 0 : animTime * 0.12;
    tctx.beginPath();
    for (var x = 0; x <= rw; x++) {
      var sTime = scroll + (x / rw) * winSec;
      // Scale display carrier so high frequencies still show clear modulation cycles
      var carrierScale = info.beatHz > 0 ? (60 / f1) : 1;
      var ySum = 0;
      for (var k = 0; k < info.freqs.length; k++) {
        var dispFreq = info.freqs[k] * carrierScale;
        ySum += Math.sin(2 * Math.PI * dispFreq * sTime);
      }
      ySum /= info.freqs.length;
      var py = waveMidY - ySum * waveAmp;
      if (x === 0) tctx.moveTo(rx0 + x, py);
      else tctx.lineTo(rx0 + x, py);
    }
    tctx.strokeStyle = '#60a5fa';
    tctx.lineWidth = 2;
    tctx.stroke();

    tctx.fillStyle = '#cbd5e1';
    tctx.font = '700 11px Inter, sans-serif';
    tctx.fillText('Combined pressure wave & beat envelope', rx0, 20);

    // 3) Right bottom: Cents comparison ruler (-25c .. +25c relative to 12-TET)
    var barY = h * 0.78;
    tctx.fillStyle = '#cbd5e1';
    tctx.fillText('Deviation from 12-TET (0¢)', rx0, barY - 22);
    tctx.strokeStyle = 'rgba(148,163,184,0.45)';
    tctx.lineWidth = 2;
    tctx.beginPath();
    tctx.moveTo(rx0, barY);
    tctx.lineTo(rx0 + rw, barY);
    tctx.stroke();

    var maxSpan = 26;
    [-20, -10, 0, 10, 20].forEach(function (tickC) {
      var tx = rx0 + ((tickC + maxSpan) / (2 * maxSpan)) * rw;
      tctx.strokeStyle = 'rgba(148,163,184,0.4)';
      tctx.beginPath();
      tctx.moveTo(tx, barY - 6);
      tctx.lineTo(tx, barY + 6);
      tctx.stroke();
      tctx.fillStyle = '#94a3b8';
      tctx.font = '600 10px Inter, sans-serif';
      tctx.fillText((tickC > 0 ? '+' : '') + tickC + '¢', tx - 11, barY + 20);
    });

    var justMetric = M.getIntervalMetrics(currentIntervalId, 'just', 220);
    var pythMetric = M.getIntervalMetrics(currentIntervalId, 'pythagorean', 220);
    var markers = [
      { label: 'Just', delta: justMetric.deltaCents, color: '#5eead4' },
      { label: '12-TET', delta: 0, color: '#cbd5e1' },
      { label: 'Pyth', delta: pythMetric.deltaCents, color: '#fbbf24' }
    ];
    markers.forEach(function (mk) {
      var clamped = Math.max(-maxSpan, Math.min(maxSpan, mk.delta));
      var mx = rx0 + ((clamped + maxSpan) / (2 * maxSpan)) * rw;
      var isSelected = (mk.label === 'Just' && currentTuningSys === 'just') ||
        (mk.label === '12-TET' && currentTuningSys === 'tet') ||
        (mk.label === 'Pyth' && currentTuningSys === 'pythagorean');
      tctx.fillStyle = mk.color;
      tctx.beginPath();
      tctx.arc(mx, barY, isSelected ? 7 : 4.5, 0, Math.PI * 2);
      tctx.fill();
      if (isSelected) {
        tctx.strokeStyle = '#ffffff';
        tctx.lineWidth = 2;
        tctx.stroke();
      }
    });
  }

  // ── Tab 4: Interference & Resonance ───────────────────────────────────────

  var interferenceCanvas = document.getElementById('interference-canvas');
  canvases.interference = SimKit.canvas2d(interferenceCanvas, { box: interferenceCanvas.parentElement });

  var phaseSlider = document.getElementById('phase-slider');
  var phaseOut = document.getElementById('phase-out');
  var driveSlider = document.getElementById('drive-slider');
  var driveOut = document.getElementById('drive-out');
  var naturalSelect = document.getElementById('natural-freq-select');
  var dampingSlider = document.getElementById('damping-slider');
  var dampingOut = document.getElementById('damping-out');
  var resonanceReadout = document.getElementById('resonance-readout');
  var phasePresetBtns = Array.prototype.slice.call(document.querySelectorAll('[data-phase-deg]'));
  var resListenBtns = Array.prototype.slice.call(document.querySelectorAll('[data-res-listen]'));

  var OSC_VIS = 0.0049;
  var oscX = 0;
  var oscV = 0;
  var drivePhase = 0;
  var responseEnvelope = 0;

  function currentNaturalHz() {
    return Number(naturalSelect ? naturalSelect.value : 440);
  }

  function currentDamping() {
    return Number(dampingSlider ? dampingSlider.value : 0.08);
  }

  function currentPhaseRad() {
    var deg = Number(phaseSlider ? phaseSlider.value : 0);
    return (deg * Math.PI) / 180;
  }

  function syncResAudioButtons() {
    resListenBtns.forEach(function (b) {
      var on = b.dataset.resListen === resAudioMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function startResAudio(mode) {
    if (mode === 'off') {
      stopResAudio();
      setStatus('Stopped');
      syncAudioButtons();
      return;
    }
    var ctx = ensureAudio();
    stopScopeAudio();
    stopTuningAudio();
    stopResAudio();

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    var driveHz = Number(driveSlider.value);
    osc.frequency.value = mode === 'interference' ? 220 : driveHz;
    var initAmp = mode === 'interference'
      ? M.interferenceAmplitude(currentPhaseRad()) * 0.35
      : Math.max(0.02, Math.min(1, responseEnvelope)) * 0.45;
    g.gain.setValueAtTime(Math.max(0.0001, initAmp), ctx.currentTime);
    osc.connect(g);
    g.connect(masterGain);
    osc.start();
    resVoice = { osc: osc, gain: g };
    resAudioMode = mode;
    syncResAudioButtons();
    syncAudioButtons();
    setStatus(mode === 'interference' ? 'Interference monitor' : 'Resonance monitor @ ' + driveHz + ' Hz');
  }

  resListenBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.dataset.resListen;
      if (resAudioMode === mode) startResAudio('off');
      else startResAudio(mode);
    });
  });

  phasePresetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (phaseSlider) phaseSlider.value = btn.dataset.phaseDeg;
      if (phaseOut) phaseOut.textContent = btn.dataset.phaseDeg + '°';
    });
  });

  if (phaseSlider) {
    phaseSlider.addEventListener('input', function () {
      if (phaseOut) phaseOut.textContent = phaseSlider.value + '°';
    });
  }
  if (driveSlider) {
    driveSlider.addEventListener('input', function () {
      if (driveOut) driveOut.textContent = driveSlider.value + ' Hz';
    });
  }
  if (dampingSlider) {
    dampingSlider.addEventListener('input', function () {
      var z = currentDamping();
      var q = 1 / (2 * z);
      if (dampingOut) dampingOut.textContent = 'ζ=' + z.toFixed(2) + ' (Q=' + q.toFixed(1) + ')';
    });
  }

  function stepDrivenOscillator(realDt) {
    var f0 = currentNaturalHz();
    var zeta = currentDamping();
    var omega0 = f0 * OSC_VIS;
    var omegaD = Number(driveSlider.value) * OSC_VIS;
    var subSteps = 8;
    var h = realDt / subSteps;
    for (var s = 0; s < subSteps; s++) {
      var accel = -omega0 * omega0 * oscX - 2 * zeta * omega0 * oscV + omega0 * omega0 * Math.cos(drivePhase);
      oscV += accel * h;
      oscX += oscV * h;
      drivePhase += omegaD * h;
    }
    var peak = 1 / (2 * zeta);
    responseEnvelope = responseEnvelope * 0.96 + Math.abs(oscX / peak) * 0.04;
  }

  function drawInterferenceTab(realDt, animTime) {
    stepDrivenOscillator(realDt);

    var w = canvases.interference.width;
    var h = canvases.interference.height;
    var ictx = canvases.interference.ctx;
    var phaseRad = currentPhaseRad();
    var phaseDeg = Number(phaseSlider.value);
    var driveHz = Number(driveSlider.value);
    var naturalHz = currentNaturalHz();
    var zeta = currentDamping();
    var resp = M.oscillatorResponse(driveHz, naturalHz, zeta);

    // Update live interference/resonance audio gain smoothly
    if (resVoice && audioCtx) {
      var now = audioCtx.currentTime;
      if (resAudioMode === 'interference') {
        var ampI = M.interferenceAmplitude(phaseRad) * 0.35;
        resVoice.gain.gain.setTargetAtTime(Math.max(0.0001, ampI), now, 0.02);
      } else if (resAudioMode === 'resonance') {
        var ampR = Math.max(0.015, Math.min(1, responseEnvelope)) * 0.45;
        resVoice.osc.frequency.setTargetAtTime(driveHz, now, 0.02);
        resVoice.gain.gain.setTargetAtTime(ampR, now, 0.03);
        setStatus('Resonance @ ' + driveHz + ' Hz (' + Math.round(resp.normalized * 100) + '%)');
      }
    }

    var topH = h * 0.52;
    var bottomTop = h * 0.6;
    var bottomH = h * 0.32;
    var scrollPhase = reducedMotion() ? 0 : animTime * 2.2;

    ictx.clearRect(0, 0, w, h);
    ictx.fillStyle = '#020617';
    ictx.fillRect(0, 0, w, h);

    ictx.strokeStyle = 'rgba(148,163,184,0.22)';
    ictx.lineWidth = 1;
    ictx.beginPath();
    ictx.moveTo(0, topH / 2);
    ictx.lineTo(w, topH / 2);
    ictx.moveTo(0, bottomTop + bottomH);
    ictx.lineTo(w, bottomTop + bottomH);
    ictx.stroke();

    function drawComponentWave(color, offset) {
      ictx.beginPath();
      for (var x = 0; x < w; x++) {
        var y = topH / 2 + Math.sin(x * 0.035 + offset + scrollPhase) * 28;
        if (x === 0) ictx.moveTo(x, y);
        else ictx.lineTo(x, y);
      }
      ictx.strokeStyle = color;
      ictx.lineWidth = 1.8;
      ictx.stroke();
    }

    drawComponentWave('rgba(96,165,250,0.78)', 0);
    drawComponentWave('rgba(248,113,113,0.78)', phaseRad);

    ictx.beginPath();
    for (var x = 0; x < w; x++) {
      var y1 = Math.sin(x * 0.035 + scrollPhase);
      var y2 = Math.sin(x * 0.035 + phaseRad + scrollPhase);
      var y = topH / 2 + (y1 + y2) * 22;
      if (x === 0) ictx.moveTo(x, y);
      else ictx.lineTo(x, y);
    }
    ictx.strokeStyle = '#fbbf24';
    ictx.lineWidth = 3.5;
    ictx.stroke();

    // Dashed f0 vertical marker on resonance plot
    var f0X = ((naturalHz - 100) / 600) * w;
    ictx.save();
    ictx.setLineDash([4, 4]);
    ictx.strokeStyle = 'rgba(94,234,212,0.45)';
    ictx.beginPath();
    ictx.moveTo(f0X, bottomTop);
    ictx.lineTo(f0X, bottomTop + bottomH);
    ictx.stroke();
    ictx.restore();

    // Lorentzian resonance curve
    ictx.beginPath();
    for (var rx = 0; rx < w; rx++) {
      var freq = 100 + (rx / w) * 600;
      var amp = M.oscillatorResponse(freq, naturalHz, zeta).normalized;
      var ry = bottomTop + bottomH - amp * bottomH;
      if (rx === 0) ictx.moveTo(rx, ry);
      else ictx.lineTo(rx, ry);
    }
    ictx.strokeStyle = '#f97316';
    ictx.lineWidth = 3;
    ictx.stroke();

    var driveX = ((driveHz - 100) / 600) * w;
    var driveY = bottomTop + bottomH - resp.normalized * bottomH;
    ictx.fillStyle = '#5eead4';
    ictx.beginPath();
    ictx.arc(driveX, driveY, 5.5, 0, Math.PI * 2);
    ictx.fill();

    var measuredY = bottomTop + bottomH - Math.min(1.15, responseEnvelope) * bottomH;
    ictx.strokeStyle = '#f8fafc';
    ictx.lineWidth = 2;
    ictx.beginPath();
    ictx.arc(driveX, measuredY, 8, 0, Math.PI * 2);
    ictx.stroke();

    var interferencePct = Math.round(M.interferenceAmplitude(phaseRad) * 100);
    ictx.fillStyle = '#cbd5e1';
    ictx.font = '700 11px Inter, sans-serif';
    ictx.fillText('wave addition (blue + red = amber) · ' + interferencePct + '% resultant amplitude at ' + phaseDeg + '°', 12, 18);
    ictx.fillText('resonance curve (f₀ = ' + naturalHz + ' Hz, Q = ' + resp.qFactor.toFixed(1) + ') · teal = theory, white ring = live oscillator', 12, bottomTop - 8);

    if (resonanceReadout) {
      resonanceReadout.textContent = Math.round(resp.normalized * 100) + '% theory · ' +
        Math.round(Math.min(115, responseEnvelope * 100)) + '% live @ ' + driveHz + ' Hz';
    }
  }

  // ── Unified Render Loop (Single SimKit.loop) ──────────────────────────────

  var animTime = 0;

  function renderActiveTab(dt) {
    if (activeTab === 'string') drawStringTab(dt);
    else if (activeTab === 'scope') drawScopeTab(animTime);
    else if (activeTab === 'tuning') drawTuningTab(animTime);
    else if (activeTab === 'resonance') drawInterferenceTab(dt, animTime);
  }

  SimKit.loop(function (dt) {
    var clampedDt = Math.min(0.05, Math.max(0, dt || 0.016));
    if (!reducedMotion()) animTime += clampedDt;
    renderActiveTab(clampedDt);
  }, { el: SimKit.stage('#pom-studio') });

  // ── Instrument Timbre Previews ────────────────────────────────────────────

  function playInstrumentTimbre(kind) {
    var ctx = ensureAudio();
    var now = ctx.currentTime;

    if (kind === 'guitar') {
      playPluckedString(196, 0.85, 0.18, 0);
      setStatus('Guitar timbre (pluck @ 18% L)');
      return;
    }

    if (kind === 'piano') {
      var partials = [
        [1, 0.38, 1.4],
        [2.002, 0.22, 1.1],
        [3.008, 0.14, 0.85],
        [4.018, 0.08, 0.65],
        [5.035, 0.05, 0.5]
      ];
      partials.forEach(function (p) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 261.63 * p[0];
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(p[1], now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p[2]);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + p[2] + 0.04);
      });
      registerOneShot(1.45);
      setStatus('Piano hammer timbre (C4)');
      return;
    }

    if (kind === 'brass') {
      var oscB = ctx.createOscillator();
      var filtB = ctx.createBiquadFilter();
      var gB = ctx.createGain();
      oscB.type = 'sawtooth';
      oscB.frequency.value = 233.08;
      filtB.type = 'lowpass';
      filtB.Q.value = 3.2;
      filtB.frequency.setValueAtTime(320, now);
      filtB.frequency.exponentialRampToValueAtTime(1900, now + 0.12);
      filtB.frequency.exponentialRampToValueAtTime(900, now + 1.0);
      gB.gain.setValueAtTime(0.0001, now);
      gB.gain.exponentialRampToValueAtTime(0.36, now + 0.07);
      gB.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      oscB.connect(filtB);
      filtB.connect(gB);
      gB.connect(masterGain);
      oscB.start(now);
      oscB.stop(now + 1.15);
      registerOneShot(1.15);
      setStatus('Brass horn timbre (B♭3)');
      return;
    }

    if (kind === 'reed') {
      // Clarinet-like closed pipe: strong odd harmonics (1, 3, 5, 7)
      var real = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0]);
      var imag = new Float32Array([0, 1, 0.08, 0.65, 0.05, 0.36, 0.03, 0.18]);
      var oscR = ctx.createOscillator();
      var gR = ctx.createGain();
      oscR.setPeriodicWave(ctx.createPeriodicWave(real, imag));
      oscR.frequency.value = 293.66;
      gR.gain.setValueAtTime(0.0001, now);
      gR.gain.exponentialRampToValueAtTime(0.38, now + 0.06);
      gR.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      oscR.connect(gR);
      gR.connect(masterGain);
      oscR.start(now);
      oscR.stop(now + 1.2);
      registerOneShot(1.2);
      setStatus('Closed-pipe reed timbre (odd harmonics)');
      return;
    }

    if (kind === 'drum') {
      // Circular membrane Bessel modes: 1.00, 1.59, 2.14, 2.30
      [1.0, 1.59, 2.14, 2.3].forEach(function (ratio, idx) {
        var oscD = ctx.createOscillator();
        var gD = ctx.createGain();
        oscD.type = 'sine';
        var base = 115 * ratio;
        oscD.frequency.setValueAtTime(base * 1.25, now);
        oscD.frequency.exponentialRampToValueAtTime(base, now + 0.08);
        var amp = 0.42 / (idx + 1);
        gD.gain.setValueAtTime(0.0001, now);
        gD.gain.exponentialRampToValueAtTime(amp, now + 0.006);
        gD.gain.exponentialRampToValueAtTime(0.0001, now + 0.55 / (1 + idx * 0.4));
        oscD.connect(gD);
        gD.connect(masterGain);
        oscD.start(now);
        oscD.stop(now + 0.6);
      });
      registerOneShot(0.62);
      setStatus('Drum membrane (inharmonic 2D modes)');
      return;
    }

    if (kind === 'voice') {
      var oscV = ctx.createOscillator();
      oscV.type = 'sawtooth';
      oscV.frequency.value = 174.61;
      var f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = 730;
      f1.Q.value = 6;
      var f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 1090;
      f2.Q.value = 8;
      var gV = ctx.createGain();
      gV.gain.setValueAtTime(0.0001, now);
      gV.gain.exponentialRampToValueAtTime(0.55, now + 0.09);
      gV.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      oscV.connect(f1);
      oscV.connect(f2);
      f1.connect(gV);
      f2.connect(gV);
      gV.connect(masterGain);
      oscV.start(now);
      oscV.stop(now + 1.25);
      registerOneShot(1.25);
      setStatus('Vocal formants ("ah" vowel filter)');
    }
  }

  document.querySelectorAll('.pom-hear-btn[data-instrument]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      playInstrumentTimbre(btn.dataset.instrument);
    });
  });

  // ── Lesson Cross-Links & Interactive Exercises ────────────────────────────

  document.querySelectorAll('[data-open-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      activateTab(btn.dataset.openTab, { scroll: true });
    });
  });

  document.querySelectorAll('[data-open-interval]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentIntervalId = btn.dataset.openInterval;
      currentTuningSys = btn.dataset.openSystem || 'just';
      tuningIntervalBtns.forEach(function (b) {
        var on = b.dataset.interval === currentIntervalId;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      tuningSystemChips.forEach(function (c) {
        var on = c.dataset.tuningSys === currentTuningSys;
        c.classList.toggle('active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      updateTuningReadouts();
      activateTab('tuning', { scroll: true });
      startTuningAudio();
    });
  });

  var workedLaunchBtn = document.getElementById('pom-load-worked');
  if (workedLaunchBtn) {
    workedLaunchBtn.addEventListener('click', function () {
      applyStringPreset('guitar-e');
      nodeTouch = 3;
      syncNodeChips();
      harmonicSelect.value = '3';
      seedPluck(0.18, 42);
      activateTab('string', { scroll: true });
      var f0 = M.stringFundamental(currentLengthM(), currentTensionN(), currentMuKgM());
      playPluckedString(f0, 0.8, 0.18, 3);
      updateStringStaff();
    });
  }

  // Predict, Test, Correct
  var predictButtons = Array.prototype.slice.call(document.querySelectorAll('[data-predict]'));
  var predictAnswer = document.getElementById('music-predict-answer');
  predictButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      predictButtons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (!predictAnswer) return;
      if (btn.dataset.predict === 'half-high') {
        predictAnswer.textContent = 'Correct. Frequency is inversely proportional to string length (f ∝ 1/L), so half the length gives twice the frequency.';
      } else {
        predictAnswer.textContent = 'Not quite. A shorter string fits a shorter half-wavelength; at the same wave speed, frequency rises. Half length gives double frequency.';
      }
    });
  });

  // Practice Problems (5 items with Enter-key check and solved tracker)
  var solvedProblems = {};
  var scoreBadge = document.getElementById('pom-practice-score');

  function updatePracticeScore() {
    if (!scoreBadge) return;
    var count = Object.keys(solvedProblems).length;
    scoreBadge.textContent = count + ' / 5 solved';
  }

  function checkProblem(n, answer, tol) {
    var input = document.getElementById('music-ans-' + n);
    var fb = document.getElementById('music-fb-' + n);
    var hint = document.getElementById('music-hint-' + n);
    if (!input || !fb) return;
    var value = parseFloat(input.value);
    if (Number.isNaN(value)) {
      fb.textContent = 'Enter a number.';
      fb.className = 'music-feedback err';
      return;
    }
    if (Math.abs(value - answer) <= tol) {
      fb.textContent = 'Correct.';
      fb.className = 'music-feedback ok';
      solvedProblems[n] = true;
      updatePracticeScore();
    } else {
      fb.textContent = 'Try again.';
      fb.className = 'music-feedback err';
      if (hint) hint.style.display = 'block';
    }
  }

  document.querySelectorAll('.pom-check-btn[data-prob]').forEach(function (btn) {
    var n = Number(btn.dataset.prob);
    var ans = Number(btn.dataset.ans);
    var tol = Number(btn.dataset.tol || 0.5);
    var input = document.getElementById('music-ans-' + n);
    btn.addEventListener('click', function () { checkProblem(n, ans, tol); });
    if (input) {
      input.addEventListener('keydown', function (evt) {
        if (evt.key === 'Enter') {
          evt.preventDefault();
          checkProblem(n, ans, tol);
        }
      });
    }
  });

  // Review Quiz with accessible text explanations
  var QUIZ_EXPLAINS = {
    1: 'Because f ∝ √T, doubling tension T multiplies frequency by √2 ≈ 1.414.',
    2: 'A symmetric square wave contains only odd harmonics (1f, 3f, 5f, 7f, …), giving it a hollow clarinet-like timbre.',
    3: '12-TET spreads the Pythagorean comma evenly across all 12 steps so every key shares the same slight compromises without retuning.'
  };

  document.querySelectorAll('.music-review-options').forEach(function (group) {
    var answer = group.dataset.answer;
    var qNum = group.dataset.q;
    var explainEl = document.getElementById('pom-quiz-explain-' + qNum);
    group.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        group.querySelectorAll('button').forEach(function (b) {
          b.classList.remove('correct', 'wrong');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.setAttribute('aria-pressed', 'true');
        var right = btn.dataset.choice === answer;
        if (right) {
          btn.classList.add('correct');
        } else {
          btn.classList.add('wrong');
          var correctBtn = group.querySelector('[data-choice="' + answer + '"]');
          if (correctBtn) correctBtn.classList.add('correct');
        }
        if (explainEl) {
          explainEl.textContent = (right ? 'Correct. ' : 'Not quite. ') + (QUIZ_EXPLAINS[qNum] || '');
        }
      });
    });
  });

  // ── Initial Sync ──────────────────────────────────────────────────────────

  applyStringPreset('a3');
  seedHarmonic(Number(harmonicSelect.value));
  syncHarmonicSliders();
  updateTuningReadouts();
  if (scopeFreqInput && scopeFreqOut) {
    var initInfo = M.freqToPitchInfo(Number(scopeFreqInput.value));
    scopeFreqOut.textContent = scopeFreqInput.value + ' Hz (' + initInfo.noteName + ')';
  }
  syncScopeButtons();
  syncTuningButtons();
  syncResAudioButtons();
  syncAudioButtons();
  applyHashRoute();
  renderActiveTab(0);
})();
