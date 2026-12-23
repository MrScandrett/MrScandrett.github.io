/* Digital Signal Processing — Interactive Studio & Lesson Script
 * Depends on window.SimKit and window.DSPModel.
 */
(function () {
  'use strict';

  var M = window.DSPModel;
  var SK = window.SimKit;
  if (!M || !SK) return;

  var BG = '#0b1922';
  var GRID = 'rgba(255, 255, 255, 0.12)';
  var LABEL = 'rgba(226, 232, 240, 0.78)';
  var MONO = '"JetBrains Mono", ui-monospace, monospace';
  var F_MIN = 30;
  var F_MAX = 20000;
  var S_MIN = 40;
  var S_MAX = 16000;
  var N_HARM = 8;

  /* ════════════════ Shared State ════════════════ */
  var state = {
    tab: 'synth',
    f0: 220,
    amps: [80, 40, 20, 10, 0, 0, 0, 0],
    // Tab 2: Sampling & aliasing
    sigFreq: 3,
    fs: 20,
    antiAlias: false,
    zohMode: false,
    aliasPlayKind: 'none', // 'none' | 'original' | 'sampled'
    // Tab 3: Bit depth & dither
    bits: 16,
    headroomDb: 0,
    ditherOn: false,
    // Tab 4: Graphic EQ
    eqGains: [0, 0, 0, 0, 0, 0],
    eqBypass: false,
    // Tab 5: Filter rescue
    scenarioIdx: 0,
    hpSlider: 0,
    lpSlider: 1000,
    slopeDb: 12,
    notchOn: false,
    // Tab 6: Live lab
    liveView: 'spectrum', // 'spectrum' | 'spectrogram'
    peakHold: false,
    freeze: false,
    masterVol: 0.7
  };

  function clear(ctx, w, h) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);
  }

  function logX(f, W) {
    return W * Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN);
  }

  function xToLogFreq(x, W) {
    var u = Math.max(0, Math.min(1, x / Math.max(1, W)));
    return F_MIN * Math.pow(F_MAX / F_MIN, u);
  }

  function specX(f, W) {
    return W * Math.log(f / S_MIN) / Math.log(S_MAX / S_MIN);
  }

  /* ════════════════ Audio Engine ════════════════ */
  var audioCtx = null;
  var analyser = null;
  var monitor = null;
  var masterOut = null;
  var inputBus = null;
  var ditherSource = null;
  var ditherGain = null;
  var levelGain = null;
  var quantizer = null;
  var trim = null;
  var eqIn = null;
  var eqDry = null;
  var eqWet = null;
  var eqNodes = [];
  var osc = null;
  var oscGain = null;
  var micSource = null;
  var micStream = null;
  var aliasOsc = null;
  var aliasGainNode = null;
  var rescue = null;
  var rescueTimer = null;
  var mode = 'none'; // 'none' | 'tone' | 'mic' | 'dry' | 'wet' | 'alias'

  function quantCurve(b, headroomDb) {
    if (b >= 16 && !state.ditherOn && (headroomDb || 0) === 0) return null;
    if (b >= 16) return null;
    var n = 65536;
    var curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      curve[i] = M.quantize((i / (n - 1)) * 2 - 1, b, 0);
    }
    return curve;
  }

  function createTpdfNoiseBuffer(ctx) {
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() - Math.random(); // TPDF in -1..+1
    }
    return buf;
  }

  function syncDitherAndLevel() {
    if (!audioCtx) return;
    var t = audioCtx.currentTime;
    var lin = Math.pow(10, state.headroomDb / 20);
    if (levelGain) levelGain.gain.setTargetAtTime(lin, t, 0.02);
    if (ditherGain) {
      var step = 2 / M.quantLevels(state.bits);
      // TPDF noise amplitude = 1 LSB step (scaled appropriately before WaveShaper).
      var dAmp = (state.ditherOn && state.bits < 16) ? step : 0;
      ditherGain.gain.setTargetAtTime(dAmp, t, 0.02);
    }
    if (quantizer) quantizer.curve = quantCurve(state.bits, state.headroomDb);
  }

  function syncEqRouting() {
    if (!audioCtx || !eqDry || !eqWet) return;
    var t = audioCtx.currentTime;
    eqDry.gain.setTargetAtTime(state.eqBypass ? 1 : 0, t, 0.02);
    eqWet.gain.setTargetAtTime(state.eqBypass ? 0 : 1, t, 0.02);
  }

  function initAudio() {
    if (audioCtx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 8192;
    analyser.smoothingTimeConstant = 0.72;
    analyser.minDecibels = -95;
    analyser.maxDecibels = -5;

    inputBus = audioCtx.createGain();
    levelGain = audioCtx.createGain();
    quantizer = audioCtx.createWaveShaper();
    trim = audioCtx.createGain();
    trim.gain.value = 0.3;

    // Continuous TPDF dither source (zero gain unless dither is enabled)
    ditherSource = audioCtx.createBufferSource();
    ditherSource.buffer = createTpdfNoiseBuffer(audioCtx);
    ditherSource.loop = true;
    ditherGain = audioCtx.createGain();
    ditherGain.gain.value = 0;
    ditherSource.connect(ditherGain);
    ditherSource.start();

    inputBus.connect(levelGain);
    ditherGain.connect(quantizer);
    levelGain.connect(quantizer);
    quantizer.connect(trim);

    eqIn = audioCtx.createGain();
    eqDry = audioCtx.createGain();
    eqWet = audioCtx.createGain();
    trim.connect(eqIn);
    eqIn.connect(eqDry);

    eqNodes = M.EQ_BANDS.map(function (f, i) {
      var eq = audioCtx.createBiquadFilter();
      eq.type = 'peaking';
      eq.frequency.value = f;
      eq.Q.value = M.EQ_Q;
      eq.gain.value = state.eqGains[i];
      return eq;
    });
    eqIn.connect(eqNodes[0]);
    for (var i = 0; i < eqNodes.length - 1; i++) {
      eqNodes[i].connect(eqNodes[i + 1]);
    }
    eqNodes[eqNodes.length - 1].connect(eqWet);

    eqDry.connect(analyser);
    eqWet.connect(analyser);

    masterOut = audioCtx.createGain();
    masterOut.gain.value = state.masterVol;

    // Monitor gain mutes speakers in mic mode to prevent feedback.
    monitor = audioCtx.createGain();
    monitor.gain.value = 1;
    analyser.connect(masterOut);
    masterOut.connect(monitor);
    monitor.connect(audioCtx.destination);

    syncDitherAndLevel();
    syncEqRouting();
  }

  function resumeAudio() {
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    monitor.gain.setTargetAtTime(1, audioCtx.currentTime, 0.02);
  }

  function buildPeriodicWave(amps) {
    var real = new Float32Array(N_HARM + 1);
    var imag = new Float32Array(N_HARM + 1);
    amps.forEach(function (a, i) { imag[i + 1] = a / 100; });
    return audioCtx.createPeriodicWave(real, imag);
  }

  function syncTone() {
    if (!osc || !audioCtx) return;
    var t = audioCtx.currentTime;
    osc.frequency.setTargetAtTime(state.f0, t, 0.02);
    var silent = state.amps.every(function (a) { return a === 0; });
    if (!silent) osc.setPeriodicWave(buildPeriodicWave(state.amps));
    oscGain.gain.setTargetAtTime(silent ? 0 : 0.88, t, 0.02);
  }

  function fadeOut(nodes, gain) {
    if (!audioCtx || !gain) return;
    gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02);
    setTimeout(function () {
      nodes.forEach(function (n) {
        try { if (n.stop) n.stop(); } catch (e) {}
        try { n.disconnect(); } catch (e) {}
      });
    }, 150);
  }

  function stopTone() {
    if (!osc) return;
    fadeOut([osc, oscGain], oscGain);
    osc = null;
    oscGain = null;
  }

  function stopMic() {
    if (micSource) { micSource.disconnect(); micSource = null; }
    if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; }
  }

  function stopAliasAudio() {
    if (!aliasOsc) return;
    fadeOut([aliasOsc, aliasGainNode], aliasGainNode);
    aliasOsc = null;
    aliasGainNode = null;
    state.aliasPlayKind = 'none';
  }

  function stopRescue() {
    if (rescueTimer) { clearInterval(rescueTimer); rescueTimer = null; }
    if (!rescue) return;
    fadeOut(rescue.sources.concat(rescue.nodes), rescue.master);
    rescue = null;
  }

  function stopAll() {
    stopTone();
    stopMic();
    stopRescue();
    stopAliasAudio();
    mode = 'none';
    updateTransportUI();
  }

  function startTone() {
    resumeAudio();
    stopAll();
    trim.gain.setTargetAtTime(0.32, audioCtx.currentTime, 0.02);
    osc = audioCtx.createOscillator();
    oscGain = audioCtx.createGain();
    oscGain.gain.value = 0;
    osc.connect(oscGain);
    oscGain.connect(inputBus);
    osc.start();
    syncTone();
    mode = 'tone';
    updateTransportUI();
  }

  function startMic() {
    resumeAudio();
    stopAll();
    navigator.mediaDevices.getUserMedia({ audio: true, video: false }).then(function (stream) {
      micStream = stream;
      micSource = audioCtx.createMediaStreamSource(micStream);
      micSource.connect(inputBus);
      trim.gain.setTargetAtTime(1, audioCtx.currentTime, 0.01);
      monitor.gain.setTargetAtTime(0, audioCtx.currentTime, 0.01);
      mode = 'mic';
      updateTransportUI();
    }).catch(function () {
      mode = 'none';
      liveStatus.textContent = 'Microphone access was blocked or no microphone was found.';
      updateTransportUI();
    });
  }

  function startAliasAudio(kind) {
    resumeAudio();
    stopAll();
    aliasOsc = audioCtx.createOscillator();
    aliasOsc.type = 'sine';
    aliasGainNode = audioCtx.createGain();
    aliasGainNode.gain.value = 0;
    aliasOsc.connect(aliasGainNode);
    aliasGainNode.connect(analyser);
    aliasOsc.start();
    state.aliasPlayKind = kind;
    mode = 'alias';
    syncAliasAudio();
    updateTransportUI();
  }

  function syncAliasAudio() {
    if (!aliasOsc || !audioCtx || mode !== 'alias') return;
    var f = state.sigFreq;
    var fs = state.fs;
    var fa = Math.abs(M.aliasFreq(f, fs));
    var aaGain = state.antiAlias ? M.antiAliasGain(f, fs, 4) : 1;
    // Scale 1..40 Hz up by 60x into audible 60..2400 Hz range.
    var pitchHz = state.aliasPlayKind === 'original' ? f * 60 : Math.max(55, fa * 60);
    var amp = state.aliasPlayKind === 'original'
      ? 0.22
      : (fa === 0 ? 0 : 0.22 * aaGain);
    var t = audioCtx.currentTime;
    aliasOsc.frequency.setTargetAtTime(pitchHz, t, 0.025);
    aliasGainNode.gain.setTargetAtTime(amp, t, 0.025);
  }

  /* ════════════════ DOM References ════════════════ */
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.dsp-tab[role="tab"]'));
  var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.dsp-panel[role="tabpanel"]'));

  var topPlaySynth = document.getElementById('topPlaySynth');
  var topPlayMic = document.getElementById('topPlayMic');
  var topStopAll = document.getElementById('topStopAll');
  var masterVolSlider = document.getElementById('masterVolSlider');
  var masterVolOut = document.getElementById('masterVolOut');

  var playSynthBtns = Array.prototype.slice.call(document.querySelectorAll('.js-play-synth'));
  var micBtn = document.getElementById('micBtn');
  var liveStatus = document.getElementById('liveStatus');
  var hearDryBtn = document.getElementById('hearDry');
  var hearWetBtn = document.getElementById('hearWet');
  var hearOrigAliasBtn = document.getElementById('hearOrigAlias');
  var hearSampledAliasBtn = document.getElementById('hearSampledAlias');

  /* ════════════════ Transport UI Sync ════════════════ */
  function updateTransportUI() {
    var isTone = mode === 'tone';
    var isMic = mode === 'mic';
    var isDry = mode === 'dry';
    var isWet = mode === 'wet';
    var isOrigAlias = mode === 'alias' && state.aliasPlayKind === 'original';
    var isSampAlias = mode === 'alias' && state.aliasPlayKind === 'sampled';

    playSynthBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(isTone));
      b.textContent = isTone ? '■ Stop synth' : '▶ Play synth';
    });
    if (topPlaySynth) {
      topPlaySynth.setAttribute('aria-pressed', String(isTone));
      topPlaySynth.textContent = isTone ? '■ Stop synth' : '▶ Synth';
    }
    if (topPlayMic) {
      topPlayMic.setAttribute('aria-pressed', String(isMic));
      topPlayMic.textContent = isMic ? '■ Stop mic' : '🎤 Mic';
    }
    if (topStopAll) topStopAll.disabled = (mode === 'none');

    if (micBtn) {
      micBtn.setAttribute('aria-pressed', String(isMic));
      micBtn.textContent = isMic ? '■ Stop mic' : '🎤 Microphone';
    }
    if (hearDryBtn) {
      hearDryBtn.setAttribute('aria-pressed', String(isDry));
      hearDryBtn.textContent = isDry ? '■ Stop' : '▶ Original (Dry)';
    }
    if (hearWetBtn) {
      hearWetBtn.setAttribute('aria-pressed', String(isWet));
      hearWetBtn.textContent = isWet ? '■ Stop' : '▶ Filtered (Wet)';
    }
    if (hearOrigAliasBtn) {
      hearOrigAliasBtn.setAttribute('aria-pressed', String(isOrigAlias));
      hearOrigAliasBtn.textContent = isOrigAlias ? '■ Stop original' : '🔊 Hear original (×60)';
    }
    if (hearSampledAliasBtn) {
      hearSampledAliasBtn.setAttribute('aria-pressed', String(isSampAlias));
      hearSampledAliasBtn.textContent = isSampAlias ? '■ Stop sampled' : '🔊 Hear sampled (×60)';
    }

    if (liveStatus) {
      if (isTone) liveStatus.textContent = 'Live: Test Synth → ' + state.bits + '-bit' + (state.ditherOn ? ' + Dither' : '') + ' → ' + (state.eqBypass ? 'EQ Bypassed' : '6-Band EQ');
      else if (isMic) liveStatus.textContent = 'Live: Microphone (speakers muted to prevent feedback) → ' + state.bits + '-bit → EQ';
      else if (isDry || isWet) liveStatus.textContent = 'Live: Rescue Recording (' + (isDry ? 'Original Dry' : 'Filtered Wet') + ')';
      else if (mode === 'alias') liveStatus.textContent = 'Live: Aliasing Audio (' + (state.aliasPlayKind === 'original' ? 'Original ×60' : 'Sampled ×60') + ')';
      else if (!/blocked/.test(liveStatus.textContent)) liveStatus.textContent = 'Previewing test-sound recipe. Press Play Synth, Microphone, or Rescue audio.';
    }
  }

  playSynthBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (mode === 'tone') stopAll();
      else startTone();
    });
  });
  if (topPlayMic) {
    topPlayMic.addEventListener('click', function () {
      if (mode === 'mic') stopAll();
      else startMic();
    });
  }
  if (micBtn) {
    micBtn.addEventListener('click', function () {
      if (mode === 'mic') stopAll();
      else startMic();
    });
  }
  if (topStopAll) {
    topStopAll.addEventListener('click', stopAll);
  }
  if (masterVolSlider) {
    masterVolSlider.addEventListener('input', function () {
      state.masterVol = +masterVolSlider.value / 100;
      masterVolOut.textContent = masterVolSlider.value + '%';
      if (masterOut && audioCtx) {
        masterOut.gain.setTargetAtTime(state.masterVol, audioCtx.currentTime, 0.02);
      }
    });
  }

  /* ════════════════ Canvas Handles (init lazily on resize/tab switch) ════════════════ */
  var synthWave = SK.canvas2d(document.getElementById('synthWave'), { height: 158, onResize: function () { drawSynth(); } });
  var synthSpec = SK.canvas2d(document.getElementById('synthSpec'), { height: 158, onResize: function () { drawSynth(); } });
  var aliasCanvas = SK.canvas2d(document.getElementById('aliasCanvas'), { height: 224, onResize: function () { drawAlias(); } });
  var wheelCanvas = SK.canvas2d(document.getElementById('wheelCanvas'), { height: 224 });
  var quantCanvas = SK.canvas2d(document.getElementById('quantCanvas'), { height: 268, onResize: function () { drawQuant(); } });
  var eqCanvas = SK.canvas2d(document.getElementById('eqCanvas'), { height: 264, onResize: function () { drawEq(); } });
  var rescueCanvas = SK.canvas2d(document.getElementById('rescueCanvas'), { height: 274, onResize: function () { drawRescue(); } });
  var waveCanvas = SK.canvas2d(document.getElementById('waveCanvas'), { height: 146 });
  var spectrumCanvas = SK.canvas2d(document.getElementById('spectrumCanvas'), { height: 174 });

  function redrawActiveTab() {
    if (state.tab === 'synth') { synthWave.resize(); synthSpec.resize(); drawSynth(); }
    else if (state.tab === 'sample') { aliasCanvas.resize(); wheelCanvas.resize(); drawAlias(); drawWheel(performance.now() / 1000); }
    else if (state.tab === 'quant') { quantCanvas.resize(); drawQuant(); }
    else if (state.tab === 'eq') { eqCanvas.resize(); drawEq(); }
    else if (state.tab === 'rescue') { rescueCanvas.resize(); drawRescue(); }
    else if (state.tab === 'live') { waveCanvas.resize(); spectrumCanvas.resize(); drawLive(); }
  }

  function activateTab(tabId, focusTab) {
    state.tab = tabId;
    tabButtons.forEach(function (btn) {
      var selected = btn.dataset.tab === tabId;
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) btn.focus();
    });
    tabPanels.forEach(function (panel) {
      panel.hidden = panel.dataset.panel !== tabId;
    });
    requestAnimationFrame(redrawActiveTab);
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () { activateTab(btn.dataset.tab, false); });
    btn.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabButtons.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabButtons.length - 1;
      if (next !== null) {
        e.preventDefault();
        activateTab(tabButtons[next].dataset.tab, true);
      }
    });
  });

  document.addEventListener('creation-app-resize', function () {
    setTimeout(redrawActiveTab, 30);
  });

  /* ════════════════ Tab 1: Additive Synth ════════════════ */
  var harmWrap = document.getElementById('harmonics');
  var f0Slider = document.getElementById('f0Slider');
  var f0Out = document.getElementById('f0Out');
  var telSynthF0 = document.getElementById('telSynthF0');
  var telSynthActive = document.getElementById('telSynthActive');
  var telSynthTop = document.getElementById('telSynthTop');
  var telSynthCrest = document.getElementById('telSynthCrest');
  var harmInputs = [], harmHz = [], harmPct = [];
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

  for (var i = 0; i < N_HARM; i++) {
    (function (idx) {
      var box = document.createElement('div');
      box.className = 'dsp-harm';
      box.style.setProperty('--hc', M.HARM_COLORS[idx]);
      var id = 'harm' + idx;
      box.innerHTML =
        '<label for="' + id + '">' + (idx === 0 ? '1st' : ORD[idx]) + '</label>' +
        '<span class="hz"></span>' +
        '<input type="range" id="' + id + '" min="0" max="100" step="1" />' +
        '<span class="pct"></span>';
      harmWrap.appendChild(box);
      var inp = box.querySelector('input');
      harmInputs.push(inp);
      harmHz.push(box.querySelector('.hz'));
      harmPct.push(box.querySelector('.pct'));
      inp.addEventListener('input', function () {
        state.amps[idx] = +inp.value;
        onSynthChange();
      });
    })(i);
  }

  function syncSynthControls() {
    f0Slider.value = state.f0;
    var note = M.noteFromHz(state.f0);
    f0Out.textContent = state.f0 + ' Hz · ' + note;
    var activeCount = 0;
    var topHz = state.f0;
    for (var n = 0; n < N_HARM; n++) {
      harmInputs[n].value = state.amps[n];
      var f = Math.round(state.f0 * (n + 1));
      harmHz[n].textContent = f + ' Hz';
      harmPct[n].textContent = state.amps[n] + '%';
      harmInputs[n].setAttribute('aria-valuetext', state.amps[n] + ' percent at ' + f + ' hertz');
      if (state.amps[n] > 0) {
        activeCount++;
        topHz = f;
      }
    }
    var peak = M.normalizePeak(state.amps, 300);
    var rmsSq = 0;
    for (var j = 0; j < N_HARM; j++) {
      var a = state.amps[j] / 100;
      rmsSq += 0.5 * a * a;
    }
    var rms = Math.sqrt(Math.max(rmsSq, 1e-6));
    telSynthF0.textContent = state.f0 + ' Hz (' + note + ')';
    telSynthActive.textContent = activeCount + ' / ' + N_HARM;
    telSynthTop.textContent = topHz + ' Hz';
    telSynthCrest.textContent = (peak / rms).toFixed(2) + '×';
  }

  function onSynthChange() {
    syncSynthControls();
    drawSynth();
    if (state.tab === 'eq') drawEq();
    if (state.tab === 'quant') drawQuant();
    syncTone();
  }

  f0Slider.addEventListener('input', function () {
    state.f0 = +f0Slider.value;
    onSynthChange();
  });

  document.querySelectorAll('[data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.dataset.preset;
      state.amps = key === 'random' ? M.randomHarmonics() : M.SYNTH_PRESETS[key].slice();
      onSynthChange();
    });
  });

  // Direct drag on spectrum bars
  var specEl = document.getElementById('synthSpec');
  var specDragging = false;
  function updateSpecFromPointer(e) {
    var rect = specEl.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var W = rect.width, H = rect.height;
    var base = H - 24, top = 12, slot = (W - 20) / N_HARM;
    var idx = Math.max(0, Math.min(N_HARM - 1, Math.floor((x - 10) / slot)));
    var pct = Math.max(0, Math.min(100, Math.round(((base - y) / Math.max(1, base - top)) * 100)));
    state.amps[idx] = pct;
    onSynthChange();
  }
  specEl.addEventListener('pointerdown', function (e) {
    specDragging = true;
    specEl.setPointerCapture(e.pointerId);
    updateSpecFromPointer(e);
  });
  specEl.addEventListener('pointermove', function (e) {
    if (specDragging) updateSpecFromPointer(e);
  });
  specEl.addEventListener('pointerup', function () { specDragging = false; });
  specEl.addEventListener('pointercancel', function () { specDragging = false; });

  function drawSynth() {
    if (!synthWave || !synthSpec || !synthWave.width) return;
    var ctx = synthWave.ctx, W = synthWave.width, H = synthWave.height;
    clear(ctx, W, H);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

    var steps = Math.max(200, Math.floor(W));
    var peak = M.normalizePeak(state.amps, steps);
    var scale = (H * 0.42) / peak;

    state.amps.forEach(function (a, n) {
      if (!a) return;
      ctx.strokeStyle = M.HARM_COLORS[n];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var k = 0; k <= steps; k++) {
        var x = (k / steps) * W;
        var y = H / 2 - (a / 100) * Math.sin((n + 1) * (k / steps) * 2 * M.TAU) * scale;
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    });

    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (var k = 0; k <= steps; k++) {
      var x = (k / steps) * W;
      var y = H / 2 - M.synthSample(state.amps, (k / steps) * 2 * M.TAU) * scale;
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = LABEL;
    ctx.font = '10px ' + MONO;
    ctx.textAlign = 'left';
    ctx.fillText('2 cycles · time →', 8, H - 7);

    // Spectrum bars
    ctx = synthSpec.ctx; W = synthSpec.width; H = synthSpec.height;
    clear(ctx, W, H);
    var base = H - 24, top = 12, slot = (W - 20) / N_HARM;
    ctx.strokeStyle = GRID;
    ctx.beginPath(); ctx.moveTo(10, base); ctx.lineTo(W - 10, base); ctx.stroke();
    ctx.textAlign = 'center';
    state.amps.forEach(function (a, n) {
      var cx = 10 + slot * (n + 0.5);
      var h = (a / 100) * (base - top);
      ctx.fillStyle = M.HARM_COLORS[n];
      ctx.fillRect(cx - slot * 0.3, base - h, slot * 0.6, Math.max(h, 2));
      ctx.fillStyle = LABEL;
      ctx.font = '10px ' + MONO;
      ctx.fillText(M.hzText(state.f0 * (n + 1)), cx, base + 13);
      if (a) ctx.fillText(a + '%', cx, Math.max(top + 8, base - h - 4));
    });
  }

  /* ════════════════ Tab 2: Sample Rate & Aliasing ════════════════ */
  var sigSlider = document.getElementById('sigSlider');
  var fsSlider = document.getElementById('fsSlider');
  var sigOut = document.getElementById('sigOut');
  var fsOut = document.getElementById('fsOut');
  var antiAliasBox = document.getElementById('antiAliasBox');
  var zohBox = document.getElementById('zohBox');
  var aliasStatus = document.getElementById('aliasStatus');
  var foldBar = document.getElementById('foldBar');
  var PHASE = 0.5;

  function drawAlias() {
    if (!aliasCanvas || !aliasCanvas.width) return;
    var f = state.sigFreq;
    var fs = state.fs;
    var nyq = M.nyquistLimit(fs);
    var fa = M.aliasFreq(f, fs);
    var aaGain = state.antiAlias ? M.antiAliasGain(f, fs, 4) : 1;

    sigOut.textContent = f + ' Hz';
    fsOut.textContent = fs + ' Hz';

    var ctx = aliasCanvas.ctx, W = aliasCanvas.width, H = aliasCanvas.height;
    clear(ctx, W, H);
    var pad = 12, amp = H * 0.37, mid = H / 2;
    var X = function (t) { return pad + t * (W - 2 * pad); };

    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, mid); ctx.lineTo(W - pad, mid); ctx.stroke();

    // Real continuous signal (faint grey)
    var steps = Math.max(700, W * 2);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var k = 0; k <= steps; k++) {
      var t = k / steps;
      var y = mid - Math.sin(M.TAU * f * t + PHASE) * amp;
      if (k) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y);
    }
    ctx.stroke();

    // If anti-aliasing filter is on and attenuating the input, draw the filtered pre-ADC signal in violet
    if (state.antiAlias && aaGain < 0.96) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (var k = 0; k <= steps; k++) {
        var t = k / steps;
        var y = mid - Math.sin(M.TAU * f * t + PHASE) * amp * aaGain;
        if (k) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Reconstructed / perceived wave (orange): either ZOH staircase or smooth bandlimited sine
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (state.zohMode) {
      for (var n = 0; n < fs; n++) {
        var t0 = n / fs, t1 = (n + 1) / fs;
        var val = Math.sin(M.TAU * f * t0 + PHASE) * aaGain;
        var y0 = mid - val * amp;
        if (n === 0) ctx.moveTo(X(t0), y0); else ctx.lineTo(X(t0), y0);
        ctx.lineTo(X(t1), y0);
      }
    } else {
      for (var k = 0; k <= steps; k++) {
        var t = k / steps;
        var y = mid - Math.sin(M.TAU * fa * t + PHASE) * amp * aaGain;
        if (k) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y);
      }
    }
    ctx.stroke();

    // Sample dots & stems
    for (var n = 0; n <= fs; n++) {
      var t = n / fs;
      var y = mid - Math.sin(M.TAU * f * t + PHASE) * amp * aaGain;
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(t), mid); ctx.lineTo(X(t), y); ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath(); ctx.arc(X(t), y, 4.2, 0, M.TAU); ctx.fill();
    }

    aliasStatus.classList.remove('is-warn', 'is-edge');
    if (state.antiAlias && f > nyq) {
      aliasStatus.classList.add('is-edge');
      aliasStatus.textContent = 'Anti-aliasing LPF active: ' + f + ' Hz exceeds Nyquist (' + nyq + ' Hz), so the analog filter cuts it to ' + Math.round(aaGain * 100) + '% before sampling — preventing false alias tones.';
    } else if (f < nyq) {
      aliasStatus.textContent = 'Captured cleanly: ' + f + ' Hz < Nyquist (' + nyq + ' Hz). ' + (fs / f).toFixed(1) + ' samples per cycle.';
    } else if (f === nyq) {
      aliasStatus.classList.add('is-edge');
      aliasStatus.textContent = 'On the Nyquist limit (' + nyq + ' Hz = 2 samples/cycle). Frequency survives, but phase controls amplitude.';
    } else {
      aliasStatus.classList.add('is-warn');
      aliasStatus.textContent = 'Aliased! ' + f + ' Hz > Nyquist (' + nyq + ' Hz) folds back to ' + Math.abs(fa) + ' Hz' +
        (fa < 0 ? ' (spinning backward!)' : fa === 0 ? ' (frozen!)' : '') + '. Enable Anti-Aliasing LPF to block it.';
    }

    foldBar.innerHTML =
      '<span>Nyquist limit <i>f</i><sub>N</sub> = <strong>' + nyq + ' Hz</strong></span>' +
      '<span>Input <i>f</i> = <strong>' + f + ' Hz</strong></span>' +
      '<span>Perceived <i>f</i><sub>alias</sub> = <strong>' + (state.antiAlias && f > nyq ? Math.abs(fa) + ' Hz (muted ' + Math.round(aaGain * 100) + '%)' : Math.abs(fa) + ' Hz') + '</strong></span>' +
      '<span>Samples/cycle = <strong>' + (fs / f).toFixed(2) + '</strong></span>';

    syncAliasAudio();
  }

  function drawWheel(nowSec) {
    if (!wheelCanvas || !wheelCanvas.width) return;
    var f = state.sigFreq, fs = state.fs;
    var ctx = wheelCanvas.ctx, W = wheelCanvas.width, H = wheelCanvas.height;
    clear(ctx, W, H);
    var tSample = Math.floor(nowSec * fs) / fs;
    var angle = M.TAU * f * tSample;
    var cx = W / 2, cy = H / 2 - 8, r = Math.min(W, H) * 0.34;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, M.TAU); ctx.stroke();

    for (var s = 0; s < 6; s++) {
      var a = angle + s * Math.PI / 3;
      ctx.strokeStyle = s === 0 ? '#fb923c' : 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = s === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - Math.PI / 2) * r, cy + Math.sin(a - Math.PI / 2) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle - Math.PI / 2) * r, cy + Math.sin(angle - Math.PI / 2) * r, 6, 0, M.TAU);
    ctx.fill();

    var fa = M.aliasFreq(f, fs);
    ctx.fillStyle = LABEL;
    ctx.font = '10px ' + MONO;
    ctx.textAlign = 'center';
    ctx.fillText('real: ' + f + ' rev/s', cx, H - 20);
    ctx.fillText('seen: ' + (fa === 0 ? 'frozen' : Math.abs(fa) + (fa < 0 ? ' back' : ' fwd')), cx, H - 7);
  }

  sigSlider.addEventListener('input', function () { state.sigFreq = +sigSlider.value; drawAlias(); });
  fsSlider.addEventListener('input', function () { state.fs = +fsSlider.value; drawAlias(); });
  antiAliasBox.addEventListener('change', function () { state.antiAlias = antiAliasBox.checked; drawAlias(); });
  zohBox.addEventListener('change', function () { state.zohMode = zohBox.checked; drawAlias(); });

  document.querySelectorAll('[data-alias]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parts = btn.dataset.alias.split(',').map(Number);
      state.sigFreq = parts[0];
      state.fs = parts[1];
      sigSlider.value = state.sigFreq;
      fsSlider.value = state.fs;
      drawAlias();
    });
  });

  hearOrigAliasBtn.addEventListener('click', function () {
    if (mode === 'alias' && state.aliasPlayKind === 'original') stopAll();
    else startAliasAudio('original');
  });
  hearSampledAliasBtn.addEventListener('click', function () {
    if (mode === 'alias' && state.aliasPlayKind === 'sampled') stopAll();
    else startAliasAudio('sampled');
  });

  /* ════════════════ Tab 3: Bit Depth & Dither ════════════════ */
  var bitsSlider = document.getElementById('bitsSlider');
  var bitsOut = document.getElementById('bitsOut');
  var headroomSlider = document.getElementById('headroomSlider');
  var headroomOut = document.getElementById('headroomOut');
  var ditherBox = document.getElementById('ditherBox');
  var qLevels = document.getElementById('qLevels');
  var qStep = document.getElementById('qStep');
  var qSnr = document.getElementById('qSnr');
  var qSize = document.getElementById('qSize');
  var SAMPLES_PER_CYCLE = 24;

  function setBits(b) {
    state.bits = b;
    bitsSlider.value = b;
    syncDitherAndLevel();
    drawQuant();
  }

  function drawQuant() {
    if (!quantCanvas || !quantCanvas.width) return;
    var b = state.bits;
    var levels = M.quantLevels(b);
    var step = 2 / levels;
    var scaleLin = Math.pow(10, state.headroomDb / 20);
    var meas = M.measuredSnrDb(state.amps, b, state.headroomDb, state.ditherOn);

    bitsOut.textContent = b + (b === 1 ? ' bit' : ' bits');
    headroomOut.textContent = state.headroomDb + ' dB';
    qLevels.textContent = levels.toLocaleString();
    var pct = 100 / levels;
    qStep.textContent = (pct >= 1 ? pct.toFixed(0) : pct >= 0.01 ? pct.toFixed(2) : pct.toFixed(4)) + '% step';
    qSnr.textContent = meas.snrDb.toFixed(1) + ' dB (' + meas.enob.toFixed(1) + ' ENOB)';
    qSize.textContent = M.stereoMinuteMB(b, 44100).toFixed(1) + ' MB';

    var ctx = quantCanvas.ctx, W = quantCanvas.width, H = quantCanvas.height;
    clear(ctx, W, H);
    var mainH = H - 72, mid = mainH / 2 + 8, amp = mainH * 0.44;
    var steps = Math.max(200, Math.floor(W));
    var peak = M.normalizePeak(state.amps, steps);
    var sig = function (t) { return (0.9 / peak) * scaleLin * M.synthSample(state.amps, t * 2 * M.TAU); };

    if (levels <= 64) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      for (var k = 0; k < levels; k++) {
        var y = mid - (-1 + step * (k + 0.5)) * amp;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    }

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (var k = 0; k <= steps; k++) {
      var y = mid - sig(k / steps) * amp;
      if (k) ctx.lineTo((k / steps) * W, y); else ctx.moveTo(0, y);
    }
    ctx.stroke();

    var N = SAMPLES_PER_CYCLE * 2;
    var rng = (function () {
      var s = 4242;
      return function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
    })();

    var qVals = [], errVals = [];
    for (var n = 0; n < N; n++) {
      var raw = sig(n / N);
      var dith = state.ditherOn ? (rng() - rng()) * step : 0;
      var qv = M.quantize(raw, b, dith);
      qVals.push(qv);
      errVals.push(qv - raw);
    }

    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var n = 0; n < N; n++) {
      var y = mid - qVals[n] * amp;
      var x0 = (n / N) * W, x1 = ((n + 1) / N) * W;
      if (n) ctx.lineTo(x0, y); else ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
    }
    ctx.stroke();

    var eMid = H - 32;
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, eMid); ctx.lineTo(W, eMid); ctx.stroke();
    for (var n = 0; n < N; n++) {
      var h = Math.max(-26, Math.min(26, -errVals[n] * amp * 4));
      ctx.fillStyle = '#fb923c';
      ctx.fillRect((n / N) * W + 1, eMid, Math.max(2, W / N - 3), h || 0.5);
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc((n / N) * W, mid - qVals[n] * amp, 2.8, 0, M.TAU);
      ctx.fill();
    }
    ctx.fillStyle = LABEL;
    ctx.font = '10px ' + MONO;
    ctx.textAlign = 'left';
    ctx.fillText((state.ditherOn ? 'TPDF dithered ' : '') + 'rounding error ×4 · theory ' + Math.round(M.theoreticalSnrDb(b)) + ' dB', 6, H - 6);
  }

  bitsSlider.addEventListener('input', function () { setBits(+bitsSlider.value); });
  headroomSlider.addEventListener('input', function () {
    state.headroomDb = +headroomSlider.value;
    syncDitherAndLevel();
    drawQuant();
  });
  ditherBox.addEventListener('change', function () {
    state.ditherOn = ditherBox.checked;
    syncDitherAndLevel();
    drawQuant();
  });
  document.querySelectorAll('[data-bits]').forEach(function (btn) {
    btn.addEventListener('click', function () { setBits(+btn.dataset.bits); });
  });

  /* ════════════════ Tab 4: 6-Band Graphic EQ ════════════════ */
  var eqWrap = document.getElementById('eqWrap');
  var eqBypassBtn = document.getElementById('eqBypassBtn');
  var telEqState = document.getElementById('telEqState');
  var telEqF0Gain = document.getElementById('telEqF0Gain');
  var telEqPeakBoost = document.getElementById('telEqPeakBoost');
  var telEqPeakCut = document.getElementById('telEqPeakCut');
  var eqInputs = [], eqDbs = [];

  M.EQ_BANDS.forEach(function (f, idx) {
    var band = document.createElement('div');
    band.className = 'dsp-fader-col';
    band.innerHTML =
      '<span class="dsp-fader-db">0 dB</span>' +
      '<input type="range" min="-12" max="12" step="1" value="0" aria-label="' + M.hzText(f) + ' hertz band gain" />' +
      '<span class="dsp-fader-label">' + M.hzText(f) + '</span>';
    eqWrap.appendChild(band);
    var inp = band.querySelector('input');
    eqInputs.push(inp);
    eqDbs.push(band.querySelector('.dsp-fader-db'));
    inp.addEventListener('input', function () { setEq(idx, +inp.value); });
  });

  function setEq(idx, db) {
    var clamped = Math.max(-12, Math.min(12, Math.round(db)));
    state.eqGains[idx] = clamped;
    eqInputs[idx].value = clamped;
    eqDbs[idx].textContent = (clamped > 0 ? '+' : '') + clamped + ' dB';
    eqInputs[idx].setAttribute('aria-valuetext', (clamped > 0 ? 'plus ' : clamped < 0 ? 'minus ' : '') + Math.abs(clamped) + ' decibels');
    if (eqNodes[idx] && audioCtx) eqNodes[idx].gain.setTargetAtTime(clamped, audioCtx.currentTime, 0.04);
    drawEq();
  }

  document.querySelectorAll('[data-eq]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var preset = M.EQ_PRESETS[btn.dataset.eq];
      if (!preset) return;
      preset.forEach(function (db, idx) { setEq(idx, db); });
    });
  });

  eqBypassBtn.addEventListener('click', function () {
    state.eqBypass = !state.eqBypass;
    eqBypassBtn.setAttribute('aria-pressed', String(state.eqBypass));
    eqBypassBtn.textContent = state.eqBypass ? 'Bypassed (Dry)' : 'EQ Active (Wet)';
    syncEqRouting();
    drawEq();
  });

  // Drag EQ band nodes directly on eqCanvas
  var eqCanvasEl = document.getElementById('eqCanvas');
  var eqDragBand = -1;
  eqCanvasEl.addEventListener('pointerdown', function (e) {
    var rect = eqCanvasEl.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var W = rect.width;
    var bestIdx = 0, bestDist = Infinity;
    M.EQ_BANDS.forEach(function (f, idx) {
      var d = Math.abs(logX(f, W) - x);
      if (d < bestDist) { bestDist = d; bestIdx = idx; }
    });
    if (bestDist < 42) {
      eqDragBand = bestIdx;
      eqCanvasEl.setPointerCapture(e.pointerId);
      updateEqFromY(e, rect);
    }
  });
  eqCanvasEl.addEventListener('pointermove', function (e) {
    if (eqDragBand < 0) return;
    updateEqFromY(e, eqCanvasEl.getBoundingClientRect());
  });
  eqCanvasEl.addEventListener('pointerup', function () { eqDragBand = -1; });
  eqCanvasEl.addEventListener('pointercancel', function () { eqDragBand = -1; });

  function updateEqFromY(e, rect) {
    var y = e.clientY - rect.top;
    var top = 12, bot = rect.height - 24;
    var norm = 1 - (y - top) / Math.max(1, bot - top);
    var db = Math.round(norm * 30 - 15);
    setEq(eqDragBand, db);
  }

  function drawEq() {
    if (!eqCanvas || !eqCanvas.width) return;
    var fsr = audioCtx ? audioCtx.sampleRate : 48000;
    var ctx = eqCanvas.ctx, W = eqCanvas.width, H = eqCanvas.height;
    clear(ctx, W, H);
    var top = 12, bot = H - 24;
    var Y = function (db) { return top + (bot - top) * (1 - (Math.max(-15, Math.min(15, db)) + 15) / 30); };

    ctx.font = '10px ' + MONO;
    ctx.lineWidth = 1;
    [-12, -6, 0, 6, 12].forEach(function (db) {
      ctx.strokeStyle = db === 0 ? 'rgba(255,255,255,0.34)' : GRID;
      ctx.beginPath(); ctx.moveTo(0, Y(db)); ctx.lineTo(W, Y(db)); ctx.stroke();
      ctx.fillStyle = LABEL;
      ctx.textAlign = 'left';
      ctx.fillText((db > 0 ? '+' : '') + db, 4, Y(db) - 3);
    });
    [100, 1000, 10000].forEach(function (f) {
      ctx.strokeStyle = GRID;
      ctx.beginPath(); ctx.moveTo(logX(f, W), top); ctx.lineTo(logX(f, W), bot); ctx.stroke();
    });
    ctx.textAlign = 'center';
    [50, 100, 250, 500, 1000, 2000, 4000, 8000, 16000].forEach(function (f) {
      ctx.fillStyle = LABEL;
      ctx.fillText(M.hzText(f), logX(f, W), H - 7);
    });

    // Harmonics ticks + gain impact arrows
    state.amps.forEach(function (a, n) {
      var f = state.f0 * (n + 1);
      if (!a || f > F_MAX) return;
      var x = logX(f, W);
      var gDb = state.eqBypass ? 0 : M.eqResponseDb(f, state.eqGains, fsr);
      ctx.fillStyle = M.HARM_COLORS[n];
      ctx.fillRect(x - 1.5, Y(0) - 6, 3, 12);
      if (Math.abs(gDb) > 0.3) {
        ctx.strokeStyle = M.HARM_COLORS[n];
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, Y(0)); ctx.lineTo(x, Y(gDb)); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, Y(gDb), 3, 0, M.TAU); ctx.fill();
      }
    });

    ctx.strokeStyle = state.eqBypass ? 'rgba(251, 191, 36, 0.35)' : '#fbbf24';
    ctx.lineWidth = 3;
    if (state.eqBypass) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (var px = 0; px <= W; px += 2) {
      var f = F_MIN * Math.pow(F_MAX / F_MIN, px / W);
      var y = Y(M.eqResponseDb(f, state.eqGains, fsr));
      if (px) ctx.lineTo(px, y); else ctx.moveTo(px, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    M.EQ_BANDS.forEach(function (f) {
      ctx.fillStyle = state.eqBypass ? '#94a3b8' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(logX(f, W), Y(M.eqResponseDb(f, state.eqGains, fsr)), 5, 0, M.TAU);
      ctx.fill();
    });

    var f0Gain = state.eqBypass ? 0 : M.eqResponseDb(state.f0, state.eqGains, fsr);
    telEqState.textContent = state.eqBypass ? 'Bypassed (0 dB)' : 'Active';
    telEqF0Gain.textContent = (f0Gain >= 0 ? '+' : '') + f0Gain.toFixed(1) + ' dB';
    telEqPeakBoost.textContent = '+' + Math.max.apply(null, [0].concat(state.eqGains)) + ' dB';
    telEqPeakCut.textContent = Math.min.apply(null, [0].concat(state.eqGains)) + ' dB';
  }

  /* ════════════════ Tab 5: Filter Rescue Challenge ════════════════ */
  var scenarioSelect = document.getElementById('scenarioSelect');
  var scenarioSummary = document.getElementById('scenarioSummary');
  var hpSlider = document.getElementById('hpSlider');
  var lpSlider = document.getElementById('lpSlider');
  var hpOut = document.getElementById('hpOut');
  var lpOut = document.getElementById('lpOut');
  var notchBox = document.getElementById('notchBox');
  var notchLabel = document.getElementById('notchLabel');
  var slopeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-slope]'));
  var rescueStatus = document.getElementById('rescueStatus');

  M.RESCUE_SCENARIOS.forEach(function (sc, idx) {
    var opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = sc.name;
    scenarioSelect.appendChild(opt);
  });

  function currentScenario() {
    return M.RESCUE_SCENARIOS[state.scenarioIdx] || M.RESCUE_SCENARIOS[0];
  }

  function hpHz() {
    return state.hpSlider === 0 ? 0 : 20 * Math.pow(50, state.hpSlider / 1000);
  }
  function lpHz() {
    return state.lpSlider === 1000 ? 0 : 500 * Math.pow(40, state.lpSlider / 1000);
  }

  function setGoal(id, value, goalLabel, ok) {
    var el = document.getElementById(id);
    el.querySelector('strong').textContent = value.toFixed(1) + ' dB';
    el.querySelector('em').textContent = goalLabel;
    el.classList.toggle('is-met', ok);
  }

  function drawRescue() {
    if (!rescueCanvas || !rescueCanvas.width) return;
    var sc = currentScenario();
    var fsr = audioCtx ? audioCtx.sampleRate : 48000;
    var hp = hpHz();
    var lp = lpHz();

    scenarioSummary.textContent = sc.summary;
    notchLabel.textContent = sc.notchLabel;
    hpOut.textContent = hp ? Math.round(hp) + ' Hz' : 'off';
    lpOut.textContent = lp ? (lp >= 1000 ? (lp / 1000).toFixed(1) + 'k' : Math.round(lp)) + ' Hz' : 'off';

    var cfg = {
      hpHz: hp,
      lpHz: lp,
      slope: state.slopeDb,
      notchOn: state.notchOn,
      notchHz: sc.notchHz,
      notchQ: M.NOTCH_Q
    };
    var res = M.evaluateRescue(sc, cfg, fsr);

    setGoal('goalHum', res.humDb, 'goal ≥ ' + sc.goals.humMin + ' dB', res.okHum);
    setGoal('goalHiss', res.hissDb, 'goal ≥ ' + sc.goals.hissMin + ' dB', res.okHiss);
    setGoal('goalMelody', res.melodyLossDb, 'goal ≤ ' + sc.goals.melodyMax + ' dB', res.okMelody);

    if (res.passed) {
      rescueStatus.className = 'dsp-status';
      rescueStatus.textContent = 'Rescued! Hum and hiss are suppressed while the melody stays clear. Toggle Original / Filtered to compare.';
    } else if (!res.okMelody) {
      rescueStatus.className = 'dsp-status is-warn';
      rescueStatus.textContent = 'Too aggressive: your filters are cutting into the cyan melody spikes.';
    } else if (!res.okHum) {
      rescueStatus.className = 'dsp-status is-edge';
      rescueStatus.textContent = 'Red hum/rumble spikes are still too loud. Raise the High-pass cutoff (or try 24 dB/oct).';
    } else {
      rescueStatus.className = 'dsp-status is-edge';
      rescueStatus.textContent = 'Hum handled! Now lower the Low-pass cutoff (or notch whine) to tame the orange hiss.';
    }

    var ctx = rescueCanvas.ctx, W = rescueCanvas.width, H = rescueCanvas.height;
    clear(ctx, W, H);
    var top = 14, bot = H - 22, DB_MIN = -60, DB_MAX = 6;
    var Y = function (db) { return top + (bot - top) * (DB_MAX - Math.max(DB_MIN, Math.min(DB_MAX, db))) / (DB_MAX - DB_MIN); };
    var X = function (f) { return logX(f, W); };

    ctx.font = '10px ' + MONO;
    ctx.lineWidth = 1;
    [0, -20, -40].forEach(function (db) {
      ctx.strokeStyle = db === 0 ? 'rgba(255,255,255,0.3)' : GRID;
      ctx.beginPath(); ctx.moveTo(0, Y(db)); ctx.lineTo(W, Y(db)); ctx.stroke();
      ctx.fillStyle = LABEL;
      ctx.textAlign = 'left';
      ctx.fillText(db + ' dB', 4, Y(db) - 3);
    });
    ctx.textAlign = 'center';
    [60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000].forEach(function (f) {
      ctx.fillStyle = LABEL;
      ctx.fillText(M.hzText(f), X(f), H - 7);
    });

    var resp = function (f) { return M.rescueResponseDb(f, cfg, fsr); };
    var hissParts = M.buildHissSpectrum(sc.hissCorner, sc.hissAmp, sc.whine, fsr);
    var amp2db = function (a) { return 20 * Math.log10(Math.max(a, 1e-6)); };

    function hissPath(withFilter) {
      ctx.beginPath();
      ctx.moveTo(X(hissParts[0][0]), bot);
      hissParts.forEach(function (pt) {
        ctx.lineTo(X(pt[0]), Y(amp2db(pt[1]) + (withFilter ? resp(pt[0]) : 0)));
      });
      ctx.lineTo(X(hissParts[hissParts.length - 1][0]), bot);
      ctx.closePath();
    }
    ctx.fillStyle = 'rgba(251, 146, 60, 0.16)'; hissPath(false); ctx.fill();
    ctx.fillStyle = 'rgba(251, 146, 60, 0.72)'; hissPath(true); ctx.fill();

    function drawSpikes(parts, color) {
      parts.forEach(function (pt) {
        var f = pt[0], a = pt[1], x = X(f);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x, bot); ctx.lineTo(x, Y(amp2db(a))); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, bot); ctx.lineTo(x, Y(amp2db(a) + resp(f))); ctx.stroke();
      });
    }
    drawSpikes(sc.hum, '#f87171');
    drawSpikes(sc.melody, '#67e8f9');

    // Draggable cutoff vertical guides
    if (hp > 0) {
      var hx = X(hp);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(hx, top); ctx.lineTo(hx, bot); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(hx, Y(resp(hp)), 5, 0, M.TAU); ctx.fill();
    }
    if (lp > 0) {
      var lx = X(lp);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(lx, top); ctx.lineTo(lx, bot); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(lx, Y(resp(lp)), 5, 0, M.TAU); ctx.fill();
    }

    // Filter response curve
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (var px = 0; px <= W; px += 2) {
      var f = F_MIN * Math.pow(F_MAX / F_MIN, px / W);
      var y = Y(resp(f));
      if (px) ctx.lineTo(px, y); else ctx.moveTo(px, y);
    }
    ctx.stroke();

    syncRescueFilters();
  }

  // Drag HP / LP cutoff directly on rescueCanvas
  var rescueCanvasEl = document.getElementById('rescueCanvas');
  var rescueDrag = null; // 'hp' | 'lp'
  rescueCanvasEl.addEventListener('pointerdown', function (e) {
    var rect = rescueCanvasEl.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var f = xToLogFreq(x, rect.width);
    rescueDrag = f < 750 ? 'hp' : 'lp';
    rescueCanvasEl.setPointerCapture(e.pointerId);
    updateRescueFromX(f);
  });
  rescueCanvasEl.addEventListener('pointermove', function (e) {
    if (!rescueDrag) return;
    var rect = rescueCanvasEl.getBoundingClientRect();
    updateRescueFromX(xToLogFreq(e.clientX - rect.left, rect.width));
  });
  rescueCanvasEl.addEventListener('pointerup', function () { rescueDrag = null; });
  rescueCanvasEl.addEventListener('pointercancel', function () { rescueDrag = null; });

  function updateRescueFromX(f) {
    if (rescueDrag === 'hp') {
      var s = Math.max(0, Math.min(1000, Math.round(1000 * Math.log(Math.max(20, f) / 20) / Math.log(50))));
      state.hpSlider = s < 15 ? 0 : s;
      hpSlider.value = state.hpSlider;
    } else {
      var s2 = Math.max(0, Math.min(1000, Math.round(1000 * Math.log(Math.max(500, f) / 500) / Math.log(40))));
      state.lpSlider = s2 > 985 ? 1000 : s2;
      lpSlider.value = state.lpSlider;
    }
    drawRescue();
  }

  function syncRescueFilters() {
    if (!rescue || !audioCtx) return;
    var sc = currentScenario();
    var t = audioCtx.currentTime;
    var hp = hpHz();
    var lp = lpHz();
    var twoStage = state.slopeDb === 24;

    rescue.hp1.type = hp ? 'highpass' : 'allpass';
    if (hp) rescue.hp1.frequency.setTargetAtTime(hp, t, 0.02);
    rescue.hp2.type = (hp && twoStage) ? 'highpass' : 'allpass';
    if (hp && twoStage) rescue.hp2.frequency.setTargetAtTime(hp, t, 0.02);

    rescue.lp1.type = lp ? 'lowpass' : 'allpass';
    if (lp) rescue.lp1.frequency.setTargetAtTime(lp, t, 0.02);
    rescue.lp2.type = (lp && twoStage) ? 'lowpass' : 'allpass';
    if (lp && twoStage) rescue.lp2.frequency.setTargetAtTime(lp, t, 0.02);

    rescue.notch.type = state.notchOn ? 'notch' : 'allpass';
    rescue.notch.frequency.setTargetAtTime(sc.notchHz, t, 0.02);

    if (rescue.dryGain && rescue.wetGain) {
      var isWet = mode === 'wet';
      rescue.dryGain.gain.setTargetAtTime(isWet ? 0 : 1, t, 0.025);
      rescue.wetGain.gain.setTargetAtTime(isWet ? 1 : 0, t, 0.025);
    }
  }

  function harmonicOsc(parts, gainValue, out) {
    var f0 = parts[0][0];
    var nMax = Math.max(1, Math.round(parts[parts.length - 1][0] / f0));
    var real = new Float32Array(nMax + 1), imag = new Float32Array(nMax + 1);
    parts.forEach(function (pt) {
      var idx = Math.max(1, Math.min(nMax, Math.round(pt[0] / f0)));
      imag[idx] = pt[1];
    });
    var o = audioCtx.createOscillator();
    o.setPeriodicWave(audioCtx.createPeriodicWave(real, imag));
    o.frequency.value = f0;
    var g = audioCtx.createGain();
    g.gain.value = gainValue;
    o.connect(g);
    g.connect(out);
    return o;
  }

  function startRescue(wet) {
    if (rescue && (mode === 'dry' || mode === 'wet')) {
      mode = wet ? 'wet' : 'dry';
      syncRescueFilters();
      updateTransportUI();
      return;
    }
    resumeAudio();
    stopAll();
    var sc = currentScenario();
    var t = audioCtx.currentTime;
    var master = audioCtx.createGain();
    master.gain.value = 0;
    master.gain.setTargetAtTime(1, t, 0.03);
    var mix = audioCtx.createGain();

    var mel = harmonicOsc(sc.melody, 0.22, mix);
    var hum = harmonicOsc(sc.hum, 0.28, mix);
    var sources = [mel, hum];
    var extraNodes = [mix, master];

    // Optional tonal whine (e.g. 4 kHz camera whine)
    if (sc.whine && sc.whine.length) {
      sc.whine.forEach(function (w) {
        var wo = audioCtx.createOscillator();
        wo.frequency.value = w[0];
        var wg = audioCtx.createGain();
        wg.gain.value = w[1] * 0.14;
        wo.connect(wg);
        wg.connect(mix);
        sources.push(wo);
        extraNodes.push(wg);
      });
    }

    var len = audioCtx.sampleRate * 2;
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var noise = audioCtx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    var hissHp = audioCtx.createBiquadFilter();
    hissHp.type = 'highpass';
    hissHp.frequency.value = sc.hissCorner;
    hissHp.Q.value = -3.0103; // Web Audio HP/LP Q is in dB; -3 dB = Butterworth
    var hissGain = audioCtx.createGain();
    hissGain.gain.value = 0.13;
    noise.connect(hissHp);
    hissHp.connect(hissGain);
    hissGain.connect(mix);
    sources.push(noise);
    extraNodes.push(hissHp, hissGain);

    var hp1 = audioCtx.createBiquadFilter(), hp2 = audioCtx.createBiquadFilter();
    var lp1 = audioCtx.createBiquadFilter(), lp2 = audioCtx.createBiquadFilter();
    var notch = audioCtx.createBiquadFilter();
    hp1.Q.value = hp2.Q.value = lp1.Q.value = lp2.Q.value = -3.0103;
    notch.frequency.value = sc.notchHz;
    notch.Q.value = M.NOTCH_Q;

    var dryGain = audioCtx.createGain();
    var wetGain = audioCtx.createGain();

    mix.connect(master);
    master.connect(dryGain);
    dryGain.connect(analyser);

    master.connect(hp1);
    hp1.connect(hp2);
    hp2.connect(lp1);
    lp1.connect(lp2);
    lp2.connect(notch);
    notch.connect(wetGain);
    wetGain.connect(analyser);

    extraNodes.push(hp1, hp2, lp1, lp2, notch, dryGain, wetGain);
    sources.forEach(function (s) { s.start(); });

    // Gentle arpeggiated melody movement so the scenario sounds musical
    var stepIdx = 0;
    rescueTimer = setInterval(function () {
      if (!audioCtx || !rescue) return;
      stepIdx = (stepIdx + 1) % sc.notes.length;
      mel.frequency.setTargetAtTime(sc.notes[stepIdx], audioCtx.currentTime, 0.03);
    }, 520);

    rescue = {
      sources: sources,
      nodes: extraNodes,
      master: master,
      hp1: hp1,
      hp2: hp2,
      lp1: lp1,
      lp2: lp2,
      notch: notch,
      dryGain: dryGain,
      wetGain: wetGain
    };
    mode = wet ? 'wet' : 'dry';
    syncRescueFilters();
    updateTransportUI();
  }

  scenarioSelect.addEventListener('change', function () {
    state.scenarioIdx = +scenarioSelect.value;
    if (mode === 'dry' || mode === 'wet') {
      var wasWet = mode === 'wet';
      stopRescue();
      startRescue(wasWet);
    }
    drawRescue();
  });
  hpSlider.addEventListener('input', function () { state.hpSlider = +hpSlider.value; drawRescue(); });
  lpSlider.addEventListener('input', function () { state.lpSlider = +lpSlider.value; drawRescue(); });
  notchBox.addEventListener('change', function () { state.notchOn = notchBox.checked; drawRescue(); });
  slopeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.slopeDb = +b.dataset.slope;
      slopeBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      drawRescue();
    });
  });
  hearDryBtn.addEventListener('click', function () {
    if (mode === 'dry') stopAll();
    else startRescue(false);
  });
  hearWetBtn.addEventListener('click', function () {
    if (mode === 'wet') stopAll();
    else startRescue(true);
  });

  /* ════════════════ Tab 6: Live Scope & Spectrogram ════════════════ */
  var liveViewBtns = Array.prototype.slice.call(document.querySelectorAll('[data-live-view]'));
  var peakHoldBtn = document.getElementById('peakHoldBtn');
  var freezeBtn = document.getElementById('freezeBtn');
  var telLiveBits = document.getElementById('telLiveBits');
  var telLiveEq = document.getElementById('telLiveEq');
  var telLivePeak = document.getElementById('telLivePeak');
  var telLiveMode = document.getElementById('telLiveMode');

  var timeData = null, freqData = null, peakBins = null;
  var liveZoom = 0.3;
  var waterfallCanvas = document.createElement('canvas');
  var waterfallCtx = waterfallCanvas.getContext('2d');

  liveViewBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.liveView = b.dataset.liveView;
      liveViewBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    });
  });
  peakHoldBtn.addEventListener('click', function () {
    state.peakHold = !state.peakHold;
    peakHoldBtn.setAttribute('aria-pressed', String(state.peakHold));
    if (!state.peakHold) peakBins = null;
  });
  freezeBtn.addEventListener('click', function () {
    state.freeze = !state.freeze;
    freezeBtn.setAttribute('aria-pressed', String(state.freeze));
    freezeBtn.textContent = state.freeze ? '▶ Unfreeze' : '⏸ Freeze';
  });

  function drawSpecGrid(ctx, W, H) {
    ctx.font = '10px ' + MONO;
    ctx.textAlign = 'center';
    ctx.lineWidth = 1;
    [50, 100, 250, 500, 1000, 2000, 4000, 8000].forEach(function (f) {
      var x = specX(f, W);
      ctx.strokeStyle = GRID;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H - 16); ctx.stroke();
      ctx.fillStyle = LABEL;
      ctx.fillText(M.hzText(f), x, H - 4);
    });
  }

  function heatColor(v) {
    // 0..255 -> dark teal -> cyan -> magenta -> warm yellow
    var t = v / 255;
    if (t < 0.25) {
      var u = t / 0.25;
      return [11, Math.round(25 + u * 85), Math.round(34 + u * 110)];
    } else if (t < 0.6) {
      var u2 = (t - 0.25) / 0.35;
      return [Math.round(11 + u2 * 165), Math.round(110 + u2 * 90), Math.round(144 + u2 * 105)];
    } else {
      var u3 = (t - 0.6) / 0.4;
      return [Math.round(176 + u3 * 79), Math.round(200 - u3 * 30), Math.round(249 - u3 * 160)];
    }
  }

  function drawLive() {
    if (!waveCanvas || !spectrumCanvas || !waveCanvas.width || !spectrumCanvas.width) return;
    if (state.freeze && mode !== 'none') return;

    telLiveBits.textContent = state.bits + '-bit' + (state.ditherOn ? ' + Dither' : '');
    telLiveEq.textContent = state.eqBypass ? 'Bypassed' : 'Active';
    telLiveMode.textContent = mode === 'none' ? 'Preview' : mode.toUpperCase();

    var W1 = waveCanvas.width, H1 = waveCanvas.height;
    var W2 = spectrumCanvas.width, H2 = spectrumCanvas.height;
    var wctx = waveCanvas.ctx, sctx = spectrumCanvas.ctx;
    clear(wctx, W1, H1);
    clear(sctx, W2, H2);

    var grad = sctx.createLinearGradient(0, H2, 0, 0);
    grad.addColorStop(0, '#06b6d4');
    grad.addColorStop(0.55, '#a855f7');
    grad.addColorStop(1, '#ec4899');

    if (!analyser || mode === 'none') {
      drawSpecGrid(sctx, W2, H2);
      var cycles = Math.max(1, state.f0 * 0.025);
      wctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
      wctx.lineWidth = 2;
      var peak = M.normalizePeak(state.amps, 300);
      wctx.beginPath();
      for (var px = 0; px <= W1; px += 2) {
        var y = H1 / 2 - M.synthSample(state.amps, (px / W1) * M.TAU * cycles) / peak * H1 * 0.38;
        if (px) wctx.lineTo(px, y); else wctx.moveTo(px, y);
      }
      wctx.stroke();

      sctx.fillStyle = grad;
      state.amps.forEach(function (a, n) {
        if (!a) return;
        var x = specX(state.f0 * (n + 1), W2);
        var h = (a / 100) * (H2 - 28);
        sctx.fillRect(x - 2, H2 - 16 - h, 4, h);
      });
      telLivePeak.textContent = state.f0 + ' Hz (' + M.noteFromHz(state.f0) + ')';
      wctx.fillStyle = LABEL; wctx.font = '10px ' + MONO; wctx.textAlign = 'left';
      wctx.fillText('recipe preview · press Play Synth or Microphone', 8, 15);
      return;
    }

    if (!timeData) {
      timeData = new Float32Array(analyser.fftSize);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    }

    analyser.getFloatTimeDomainData(timeData);
    var win = Math.round(audioCtx.sampleRate * 0.025);
    var start = 0;
    for (var i = 1; i < timeData.length - win; i++) {
      if (timeData[i - 1] < 0 && timeData[i] >= 0) { start = i; break; }
    }
    var pk = 0;
    for (var i = 0; i < win; i++) pk = Math.max(pk, Math.abs(timeData[start + i]));
    liveZoom += (Math.max(pk, 0.02) - liveZoom) * 0.15;

    wctx.strokeStyle = GRID; wctx.lineWidth = 1;
    wctx.beginPath(); wctx.moveTo(0, H1 / 2); wctx.lineTo(W1, H1 / 2); wctx.stroke();
    wctx.strokeStyle = '#67e8f9'; wctx.lineWidth = 2.2;
    wctx.beginPath();
    for (var i = 0; i < win; i++) {
      var x = (i / (win - 1)) * W1;
      var y = H1 / 2 - (timeData[start + i] / liveZoom) * (H1 / 2 - 10);
      if (i) wctx.lineTo(x, y); else wctx.moveTo(x, y);
    }
    wctx.stroke();

    analyser.getByteFrequencyData(freqData);
    var hzPerBin = audioCtx.sampleRate / analyser.fftSize;

    // Dominant bin calculation
    var maxBin = 1, maxVal = 0;
    for (var b = 1; b < freqData.length; b++) {
      if (freqData[b] > maxVal) { maxVal = freqData[b]; maxBin = b; }
    }
    var domHz = maxBin * hzPerBin;
    telLivePeak.textContent = maxVal > 12 ? Math.round(domHz) + ' Hz (' + M.noteFromHz(domHz) + ')' : 'Quiet';

    if (state.liveView === 'spectrogram') {
      var wfW = Math.max(120, Math.floor(W2));
      var wfH = Math.max(80, Math.floor(H2 - 16));
      if (waterfallCanvas.width !== wfW || waterfallCanvas.height !== wfH) {
        waterfallCanvas.width = wfW;
        waterfallCanvas.height = wfH;
        waterfallCtx.fillStyle = BG;
        waterfallCtx.fillRect(0, 0, wfW, wfH);
      }
      // Scroll spectrogram upward by 2px and paint the newest spectrum row along bottom
      waterfallCtx.drawImage(waterfallCanvas, 0, 2, wfW, wfH - 2, 0, 0, wfW, wfH - 2);
      for (var px = 0; px < wfW; px += 2) {
        var fa = S_MIN * Math.pow(S_MAX / S_MIN, px / wfW);
        var fb = S_MIN * Math.pow(S_MAX / S_MIN, (px + 2) / wfW);
        var b0 = Math.floor(fa / hzPerBin);
        var b1 = Math.max(b0, Math.floor(fb / hzPerBin));
        var v = 0;
        for (var bb = b0; bb <= b1 && bb < freqData.length; bb++) v = Math.max(v, freqData[bb]);
        var rgb = heatColor(v);
        waterfallCtx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
        waterfallCtx.fillRect(px, wfH - 2, 2, 2);
      }
      sctx.drawImage(waterfallCanvas, 0, 0, wfW, wfH);
      drawSpecGrid(sctx, W2, H2);
      return;
    }

    drawSpecGrid(sctx, W2, H2);
    if (state.peakHold) {
      if (!peakBins || peakBins.length !== freqData.length) {
        peakBins = new Uint8Array(freqData.length);
      }
      for (var k = 0; k < freqData.length; k++) {
        peakBins[k] = Math.max(freqData[k], Math.max(0, peakBins[k] - 1));
      }
    }

    var plotH = H2 - 20;
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.moveTo(0, H2 - 16);
    for (var px = 0; px <= W2; px += 2) {
      var fa = S_MIN * Math.pow(S_MAX / S_MIN, px / W2);
      var fb = S_MIN * Math.pow(S_MAX / S_MIN, (px + 2) / W2);
      var b0 = Math.floor(fa / hzPerBin), b1 = Math.max(b0, Math.floor(fb / hzPerBin));
      var v = 0;
      for (var bb = b0; bb <= b1 && bb < freqData.length; bb++) v = Math.max(v, freqData[bb]);
      sctx.lineTo(px, H2 - 16 - (v / 255) * plotH);
    }
    sctx.lineTo(W2, H2 - 16);
    sctx.closePath();
    sctx.fill();

    if (state.peakHold && peakBins) {
      sctx.strokeStyle = '#fbbf24';
      sctx.lineWidth = 1.6;
      sctx.beginPath();
      for (var px = 0; px <= W2; px += 2) {
        var fa = S_MIN * Math.pow(S_MAX / S_MIN, px / W2);
        var fb = S_MIN * Math.pow(S_MAX / S_MIN, (px + 2) / W2);
        var b0 = Math.floor(fa / hzPerBin), b1 = Math.max(b0, Math.floor(fb / hzPerBin));
        var pv = 0;
        for (var bb = b0; bb <= b1 && bb < peakBins.length; bb++) pv = Math.max(pv, peakBins[bb]);
        var py = H2 - 16 - (pv / 255) * plotH;
        if (px) sctx.lineTo(px, py); else sctx.moveTo(px, py);
      }
      sctx.stroke();
    }
  }

  /* ════════════════ Interactive Worked Example Calculator ════════════════ */
  var calcFs = document.getElementById('calcFs');
  var calcMusic = document.getElementById('calcMusic');
  var calcNoise = document.getElementById('calcNoise');
  var calcSteps = document.getElementById('calcSteps');

  function updateWorkedExample() {
    if (!calcFs || !calcSteps) return;
    var fs = Math.max(1000, +calcFs.value || 44100);
    var fm = Math.max(100, +calcMusic.value || 12000);
    var fn = Math.max(100, +calcNoise.value || 27000);
    var res = M.workedNyquistCase(fs, fm, fn);

    calcSteps.innerHTML =
      '<p><strong>Step 1 — Nyquist limit:</strong> ' +
        '<span class="dsp-math-line"><i>f</i><sub>N</sub> = <span class="dsp-frac"><span><i>f</i><sub>s</sub></span><span>2</span></span> = ' +
        '<span class="dsp-frac"><span>' + fs.toLocaleString() + ' Hz</span><span>2</span></span> = <strong>' + res.nyquistHz.toLocaleString() + ' Hz</strong></span></p>' +
      '<p><strong>Step 2 — Check the music harmonic (' + fm.toLocaleString() + ' Hz):</strong> ' +
        (res.musicSafe
          ? 'Because ' + fm.toLocaleString() + ' Hz &lt; ' + res.nyquistHz.toLocaleString() + ' Hz, it sits safely below Nyquist (' + res.samplesPerMusicCycle.toFixed(2) + ' samples/cycle) and records cleanly.'
          : 'Warning! ' + fm.toLocaleString() + ' Hz exceeds ' + res.nyquistHz.toLocaleString() + ' Hz, so even the musical harmonic will alias to ' + Math.abs(M.aliasFreq(fm, fs)).toLocaleString() + ' Hz.') +
      '</p>' +
      '<p><strong>Step 3 — Check the interference (' + fn.toLocaleString() + ' Hz):</strong> ' +
        (res.noiseAliased
          ? 'Because ' + fn.toLocaleString() + ' Hz &gt; ' + res.nyquistHz.toLocaleString() + ' Hz, it folds back across the sample rate: ' +
            '<span class="dsp-math-line"><i>f</i><sub>alias</sub> = |<i>f</i><sub>noise</sub> − <i>f</i><sub>s</sub> × round(<i>f</i><sub>noise</sub> / <i>f</i><sub>s</sub>)| = <strong>' + Math.round(res.aliasHz).toLocaleString() + ' Hz</strong></span> ' +
            '— folding ultrasonic interference down into the audible band!'
          : 'Because ' + fn.toLocaleString() + ' Hz ≤ ' + res.nyquistHz.toLocaleString() + ' Hz, it does not alias.') +
      '</p>' +
      '<p><strong>Step 4 — Required sample rate &amp; analog prevention:</strong> To capture ' + fn.toLocaleString() + ' Hz without aliasing requires <strong><i>f</i><sub>s</sub> &gt; ' + res.requiredFsHz.toLocaleString() + ' Hz</strong>. Otherwise, an analog anti-aliasing low-pass filter must remove frequencies above ' + res.nyquistHz.toLocaleString() + ' Hz <em>before</em> the ADC samples the signal.</p>';
  }

  if (calcFs) {
    [calcFs, calcMusic, calcNoise].forEach(function (inp) {
      inp.addEventListener('input', updateWorkedExample);
    });
    document.querySelectorAll('[data-calc-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.dataset.calcPreset.split(',').map(Number);
        calcFs.value = parts[0];
        calcMusic.value = parts[1];
        calcNoise.value = parts[2];
        updateWorkedExample();
      });
    });
    updateWorkedExample();
  }

  /* ════════════════ Numeric Practice Problems ════════════════ */
  var practiceProgress = document.getElementById('practiceProgress');
  var solvedProblems = new Set();
  var problemEls = Array.prototype.slice.call(document.querySelectorAll('.dsp-problem'));

  problemEls.forEach(function (prob, idx) {
    var input = prob.querySelector('input');
    var checkBtn = prob.querySelector('[data-check]');
    var hintBtn = prob.querySelector('[data-hint]');
    var fb = prob.querySelector('.dsp-feedback');
    var hint = prob.querySelector('.dsp-hint');
    var target = parseFloat(prob.dataset.answer);
    var tol = parseFloat(prob.dataset.tol || '0.01');

    function grade() {
      var val = parseFloat(input.value);
      if (Number.isNaN(val)) {
        fb.textContent = 'Enter a number first.';
        return;
      }
      if (Math.abs(val - target) <= tol) {
        fb.textContent = '✓ Correct!';
        solvedProblems.add(idx);
      } else {
        fb.textContent = '✗ Not quite — try the hint or check your formula.';
      }
      if (practiceProgress) {
        practiceProgress.textContent = solvedProblems.size + ' / ' + problemEls.length + ' solved';
      }
    }

    checkBtn.addEventListener('click', grade);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') grade(); });
    hintBtn.addEventListener('click', function () { hint.hidden = !hint.hidden; });
  });

  /* ════════════════ Conceptual Quiz ════════════════ */
  var QUIZ = [
    {
      q: 'CDs store 44,100 samples per second. What is the highest frequency a CD can hold?',
      opts: ['44,100 Hz', '88,200 Hz', 'About 22,050 Hz', 'About 4,400 Hz'],
      a: 2,
      why: 'The Nyquist frequency is half the sample rate: 44,100 ÷ 2 = 22,050 Hz — just above the ~20,000 Hz limit of human hearing.'
    },
    {
      q: 'A 17 Hz signal is sampled 20 times per second. What frequency do the stored samples show?',
      opts: ['17 Hz, correctly', '3 Hz, an alias', '37 Hz', '10 Hz'],
      a: 1,
      why: '17 Hz is above the 10 Hz Nyquist limit, so it folds back to 20 − 17 = 3 Hz. The sample dots match a 3 Hz wave identically.'
    },
    {
      q: 'How many different levels can a 3-bit sample have?',
      opts: ['3', '6', '8', '9'],
      a: 2,
      why: 'Each extra bit doubles the levels: 2 × 2 × 2 = 2³ = 8. CD audio uses 16 bits, giving 65,536 levels.'
    },
    {
      q: 'A song is converted from 16-bit to 8-bit. What do you hear?',
      opts: ['The pitch drops an octave', 'More hiss and a gritty edge at the same pitch', 'The high notes disappear', 'It plays half as fast'],
      a: 1,
      why: 'Bit depth sets rounding precision. Fewer bits create larger rounding errors (quantization noise), while sample timing—and pitch—stays unchanged.'
    },
    {
      q: 'You add a notch filter at 60 Hz, but the recording still buzzes. What is the most likely reason?',
      opts: ['The notch filter is broken', 'Hum also has harmonics at 120 Hz, 180 Hz and higher, and the notch removes only 60 Hz', 'The sample rate is too high', 'Notch filters only work on hiss'],
      a: 1,
      why: 'Electrical hum has harmonics above 60 Hz. A high-pass filter below your lowest melody note clears 60, 120, and 180 Hz all at once.'
    },
    {
      q: 'You add a low-pass filter at 3 kHz to a hissy voice recording. What else happens?',
      opts: ['Nothing else; only the hiss changes', 'The voice gets louder', 'The voice sounds slightly muffled because "s" and "t" consonants also live above 3 kHz', 'The bass disappears'],
      a: 2,
      why: 'Filters separate by frequency, not intent: cutting above 3 kHz removes hiss along with bright vocal consonants.'
    }
  ];

  var quizEl = document.getElementById('quiz');
  var quizScore = document.getElementById('quizScore');
  var answered = new Map();

  QUIZ.forEach(function (item, qi) {
    var fs = document.createElement('fieldset');
    fs.className = 'dsp-q';
    fs.innerHTML = '<legend>' + (qi + 1) + '. ' + item.q + '</legend><div class="dsp-q-opts"></div><p class="dsp-q-fb" aria-live="polite"></p>';
    var opts = fs.querySelector('.dsp-q-opts');
    var fb = fs.querySelector('.dsp-q-fb');
    item.opts.forEach(function (text, oi) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', function () {
        opts.querySelectorAll('button').forEach(function (x) { x.classList.remove('is-right', 'is-wrong'); });
        var right = oi === item.a;
        b.classList.add(right ? 'is-right' : 'is-wrong');
        fb.textContent = (right ? '✓ Correct. ' : '✗ Not quite. ') + item.why;
        if (!answered.has(qi)) answered.set(qi, right);
        var firstTry = Array.from(answered.values()).filter(Boolean).length;
        quizScore.textContent = 'First-try score: ' + firstTry + ' / ' + answered.size + (answered.size === QUIZ.length ? ' (all done)' : '');
      });
      opts.appendChild(b);
    });
    quizEl.appendChild(fs);
  });

  /* ════════════════ Boot ════════════════ */
  syncSynthControls();
  drawSynth();
  updateTransportUI();

  SK.loop(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (state.tab === 'sample') drawWheel(performance.now() / 1000);
    else if (state.tab === 'live') drawLive();
  }, { el: document.getElementById('dsp-studio') });
})();
