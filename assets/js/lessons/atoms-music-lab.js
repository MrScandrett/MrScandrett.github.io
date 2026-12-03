(function () {
  'use strict';

  var M = window.AtomsMusicMath;
  var SimKit = window.SimKit;
  if (!M || !SimKit) return;

  var reducedMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  // ── Shared Web Audio Engine ───────────────────────────────────────────────

  var audioCtx = null;
  var masterGain = null;
  var masterSlider = document.getElementById('amm-master-vol');
  var masterOut = document.getElementById('amm-master-out');
  var stopAllBtn = document.getElementById('amm-stop-all');
  var statusPill = document.getElementById('amm-audio-status');

  var activeVoices = [];
  var activeThermal = null;
  var activeResVoice = null;
  var oneShotCount = 0;
  var scheduledTimers = [];

  function masterLevel() {
    var pct = masterSlider ? Number(masterSlider.value) : 55;
    return Math.max(0, Math.min(1, pct / 100)) * 0.16;
  }

  function ensureAudio() {
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = masterLevel();
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function setStatus(text) {
    if (statusPill) statusPill.textContent = text;
  }

  function syncAudioButtons() {
    var thermalOn = Boolean(activeThermal);
    var resOn = Boolean(activeResVoice);
    var any = activeVoices.length > 0 || thermalOn || resOn || oneShotCount > 0;
    if (stopAllBtn) stopAllBtn.disabled = !any;

    var thermalBtn = document.getElementById('amm-hear-thermal');
    if (thermalBtn) {
      thermalBtn.setAttribute('aria-pressed', String(thermalOn));
      thermalBtn.textContent = thermalOn ? 'Mute Thermal Motion' : 'Hear Thermal Motion';
    }
    var resBtn = document.getElementById('sound-lab-start');
    if (resBtn) {
      resBtn.setAttribute('aria-pressed', String(resOn));
      resBtn.textContent = resOn ? 'Mute Tone' : 'Start Tone';
    }
  }

  function clearScheduledTimers() {
    while (scheduledTimers.length) {
      clearTimeout(scheduledTimers.pop());
    }
  }

  function stopVoices() {
    if (!audioCtx) {
      activeVoices = [];
      return;
    }
    var now = audioCtx.currentTime;
    activeVoices.forEach(function (v) {
      try {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value), now);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        v.osc.stop(now + 0.05);
      } catch (e) {}
    });
    activeVoices = [];
  }

  function stopThermalAudio() {
    if (activeThermal && audioCtx) {
      var now = audioCtx.currentTime;
      try {
        activeThermal.outGain.gain.cancelScheduledValues(now);
        activeThermal.outGain.gain.setValueAtTime(Math.max(0.0001, activeThermal.outGain.gain.value), now);
        activeThermal.outGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        activeThermal.oscs.forEach(function (o) { o.stop(now + 0.06); });
        activeThermal.noise.stop(now + 0.06);
      } catch (e) {}
    }
    activeThermal = null;
    syncAudioButtons();
  }

  function stopResAudio() {
    if (activeResVoice && audioCtx) {
      var now = audioCtx.currentTime;
      try {
        activeResVoice.gain.gain.cancelScheduledValues(now);
        activeResVoice.gain.gain.setValueAtTime(Math.max(0.0001, activeResVoice.gain.gain.value), now);
        activeResVoice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        activeResVoice.osc.stop(now + 0.05);
      } catch (e) {}
    }
    activeResVoice = null;
    syncAudioButtons();
  }

  function stopAllAudio() {
    clearScheduledTimers();
    stopVoices();
    stopThermalAudio();
    stopResAudio();
    oneShotCount = 0;
    setStatus('Audio ready');
    syncAudioButtons();
  }

  function playTone(hz, durationSec, type, gainScale, delaySec) {
    var ctx = ensureAudio();
    var now = ctx.currentTime + (delaySec || 0);
    var dur = Math.max(0.08, durationSec || 0.7);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(40, Math.min(3500, hz)), now);
    var peak = Math.max(0.02, Math.min(0.9, gainScale || 0.45));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
    oneShotCount += 1;
    syncAudioButtons();
    var timer = setTimeout(function () {
      oneShotCount = Math.max(0, oneShotCount - 1);
      if (oneShotCount === 0 && !activeThermal && !activeResVoice && activeVoices.length === 0) {
        setStatus('Audio ready');
      }
      syncAudioButtons();
    }, ((delaySec || 0) + dur + 0.06) * 1000);
    scheduledTimers.push(timer);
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

  // ── Tab Switching ─────────────────────────────────────────────────────────

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-amm-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-amm-panel]'));
  var activeTab = 'spectra';
  var resizeHooks = [];

  function resizeAllCanvases() {
    requestAnimationFrame(function () {
      resizeHooks.forEach(function (fn) { fn(); });
    });
  }

  function switchTab(tabId) {
    if (!tabId) return;
    activeTab = tabId;
    tabs.forEach(function (btn) {
      var selected = btn.dataset.ammTab === tabId;
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.dataset.ammPanel !== tabId;
    });
    if (tabId !== 'thermal' && activeThermal) stopThermalAudio();
    if (tabId !== 'resonance' && activeResVoice) stopResAudio();
    resizeAllCanvases();
  }

  tabs.forEach(function (btn, index) {
    btn.addEventListener('click', function () {
      switchTab(btn.dataset.ammTab);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var next = e.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
      tabs[next].focus();
      switchTab(tabs[next].dataset.ammTab);
    });
  });

  document.addEventListener('creation-app-resize', resizeAllCanvases);

  // ── Tab 1: Atomic Spectra & Quantum Chords ────────────────────────────────

  var spectraCanvas = document.getElementById('amm-spectra-canvas');
  var specState = {
    elementId: 'hydrogen',
    mode: 'emission',
    selectedIndex: 0,
    phase: 0,
    photonPulse: 0,
    lineBounds: []
  };

  function getActiveElement() {
    return M.ELEMENTS[specState.elementId] || M.ELEMENTS.hydrogen;
  }

  var spectralChords = Object.create(null);

  function getElementSonification() {
    var el = getActiveElement();
    if (spectralChords[el.symbol]) return spectralChords[el.symbol];
    var freqs = el.lines.map(function (l) { return M.wavelengthNmToFreqHz(l.nm); });
    spectralChords[el.symbol] = M.sonifyGroup(freqs, 260);
    return spectralChords[el.symbol];
  }

  function renderSpectralLineChips() {
    var host = document.getElementById('amm-line-chips');
    if (!host) return;
    var el = getActiveElement();
    host.textContent = '';
    el.lines.forEach(function (line, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'amm-chip';
      btn.textContent = line.label;
      btn.style.setProperty('--line-color', M.wavelengthToRgb(line.nm).css);
      btn.setAttribute('aria-pressed', String(idx === specState.selectedIndex));
      btn.addEventListener('click', function () {
        specState.selectedIndex = idx;
        specState.photonPulse = 1;
        updateSpectraReadouts();
        var chord = getElementSonification();
        if (chord.audibleHz[idx]) {
          playTone(chord.audibleHz[idx], 0.9, 'triangle', 0.45);
          setStatus(el.symbol + ' ' + line.label + ' → ' + Math.round(chord.audibleHz[idx]) + ' Hz');
        }
      });
      host.appendChild(btn);
    });
  }

  function updateSpectraReadouts() {
    var el = getActiveElement();
    var idx = Math.max(0, Math.min(el.lines.length - 1, specState.selectedIndex));
    specState.selectedIndex = idx;
    var line = el.lines[idx];
    var freqHz = M.wavelengthNmToFreqHz(line.nm);
    var energyEv = M.photonEnergyEv(freqHz);
    var chord = getElementSonification();
    var audible = chord.audibleHz[idx] || 440;
    var pitch = chord.pitches[idx] || M.freqToPitchInfo(audible);

    document.querySelectorAll('#amm-line-chips button').forEach(function (button, index) {
      button.setAttribute('aria-pressed', String(index === idx));
    });
    var rLine = document.getElementById('amm-spec-line');
    var rFreq = document.getElementById('amm-spec-freq');
    var rEnergy = document.getElementById('amm-spec-energy');
    var rAudio = document.getElementById('amm-spec-audio');
    var rNote = document.getElementById('amm-spec-note');

    if (rLine) rLine.textContent = line.nm.toFixed(1) + ' nm (' + line.label + ')';
    if (rFreq) rFreq.textContent = (freqHz / 1e12).toFixed(1) + ' THz';
    if (rEnergy) rEnergy.textContent = energyEv.toFixed(2) + ' eV';
    if (rAudio) rAudio.textContent = audible.toFixed(1) + ' Hz (' + pitch.noteName + ' · ÷2^' + chord.octaves + ')';
    if (rNote) rNote.textContent = el.summary;

    document.querySelectorAll('[data-amm-element]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.ammElement === specState.elementId));
    });
    document.querySelectorAll('[data-amm-spec-mode]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.ammSpecMode === specState.mode));
    });
  }

  if (spectraCanvas) {
    var specSurface = SimKit.canvas2d(spectraCanvas, { box: spectraCanvas.parentElement, dpr: 2 });
    resizeHooks.push(specSurface.resize);

    spectraCanvas.addEventListener('click', function (e) {
      var rect = spectraCanvas.getBoundingClientRect();
      var cx = e.clientX - rect.left;
      var bestIdx = -1;
      var bestDist = 18;
      specState.lineBounds.forEach(function (b, idx) {
        var d = Math.abs(cx - b.x);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        specState.selectedIndex = bestIdx;
        specState.photonPulse = 1;
        updateSpectraReadouts();
        var chord = getElementSonification();
        if (chord.audibleHz[bestIdx]) {
          playTone(chord.audibleHz[bestIdx], 0.9, 'triangle', 0.45);
          setStatus(getActiveElement().symbol + ' ' + getActiveElement().lines[bestIdx].label);
        }
      }
    });

    function drawSpectra() {
      if (activeTab !== 'spectra') return;
      var ctx = specSurface.ctx;
      var w = specSurface.width;
      var h = specSurface.height;
      ctx.clearRect(0, 0, w, h);

      var el = getActiveElement();
      var padX = 24;
      var barW = Math.max(80, w - padX * 2);
      var barY = 22;
      var barH = 56;
      var minNm = 390;
      var maxNm = 720;
      var nmToX = function (nm) {
        return padX + ((nm - minNm) / (maxNm - minNm)) * barW;
      };

      // Top label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText((specState.mode === 'emission' ? 'EMISSION SPECTRUM' : 'ABSORPTION SPECTRUM') + ' · ' + el.name.toUpperCase() + ' (' + el.symbol + ')', padX, 14);

      // Draw spectrum bar background
      if (specState.mode === 'absorption') {
        for (var px = 0; px < barW; px += 2) {
          var nm = minNm + (px / barW) * (maxNm - minNm);
          var c = M.wavelengthToRgb(nm);
          ctx.fillStyle = c.css;
          ctx.fillRect(padX + px, barY, 3, barH);
        }
      } else {
        ctx.fillStyle = '#030712';
        ctx.fillRect(padX, barY, barW, barH);
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padX, barY, barW, barH);

      specState.lineBounds = [];
      el.lines.forEach(function (line, idx) {
        var x = nmToX(line.nm);
        specState.lineBounds.push({ x: x });
        var rgb = M.wavelengthToRgb(line.nm);
        var isSel = idx === specState.selectedIndex;

        if (specState.mode === 'emission') {
          ctx.save();
          ctx.strokeStyle = rgb.css;
          ctx.shadowColor = rgb.css;
          ctx.shadowBlur = isSel ? 16 : 8;
          ctx.lineWidth = isSel ? 4.5 : 2.8;
          ctx.beginPath();
          ctx.moveTo(x, barY + 2);
          ctx.lineTo(x, barY + barH - 2);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = '#020617';
          ctx.fillRect(x - (isSel ? 2.5 : 1.5), barY + 1, isSel ? 5 : 3, barH - 2);
        }

        if (isSel) {
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.moveTo(x, barY + barH + 2);
          ctx.lineTo(x - 5, barY + barH + 9);
          ctx.lineTo(x + 5, barY + barH + 9);
          ctx.closePath();
          ctx.fill();
        }
      });

      // Wavelength axis labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      [400, 480, 560, 640, 700].forEach(function (tick) {
        var tx = nmToX(tick);
        ctx.fillText(tick + 'nm', tx - 16, barY + barH + 21);
      });

      // Both levels share an arbitrary energy origin. Only the gap is measured.
      var selLine = el.lines[specState.selectedIndex];
      var selRgb = M.wavelengthToRgb(selLine.nm);
      var energy = M.photonEnergyEv(M.wavelengthNmToFreqHz(selLine.nm));
      var bottom = h - 25;
      var top = bottom - (h - 140) * energy / 3.3;
      var orbitCy = (top + bottom) / 2;
      var x = w * 0.22;
      var emitting = specState.mode === 'emission';
      ctx.fillStyle = '#a9bdd4';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('Atomic energy levels', padX, 114);
      [top, bottom].forEach(function (y) {
        ctx.fillRect(padX, y, w * 0.32, 2);
      });
      var tip = emitting ? bottom - 4 : top + 4;
      var tail = emitting ? top + 4 : bottom - 4;
      var direction = emitting ? 1 : -1;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, tail);
      ctx.lineTo(x, tip);
      ctx.lineTo(x - 4, tip - direction * 6);
      ctx.moveTo(x, tip);
      ctx.lineTo(x + 4, tip - direction * 6);
      ctx.stroke();
      ctx.fillText(energy.toFixed(2) + ' eV gap', padX, h - 8);

      var waveStart = w * 0.48;
      var waveEnd = w - 24;
      if (waveEnd > waveStart + 40) {
        var packetLen = waveEnd - waveStart;
        var freqVisual = 3 + ((720 - selLine.nm) / 330) * 7;
        ctx.beginPath();
        for (var wx = 0; wx <= packetLen; wx += 2) {
          var u = wx / packetLen;
          var env = Math.sin(Math.PI * u);
          var wy = orbitCy + Math.sin(u * Math.PI * 2 * freqVisual - direction * specState.phase * 5) * env * 18;
          if (wx === 0) ctx.moveTo(waveStart + wx, wy);
          else ctx.lineTo(waveStart + wx, wy);
        }
        ctx.strokeStyle = selRgb.css;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 11px system-ui, sans-serif';
        var actionLabel = specState.mode === 'emission' ? 'Emits photon: ' : 'Absorbs photon: ';
        ctx.fillText(actionLabel + selLine.nm.toFixed(1) + ' nm', waveStart, orbitCy - 28);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        var chord = getElementSonification();
        var aud = chord.audibleHz[specState.selectedIndex] || 440;
        ctx.fillText('Audible pitch: ' + aud.toFixed(1) + ' Hz (÷ 2^' + chord.octaves + ')', waveStart, orbitCy + 38);
      }

      if (!reducedMotion()) {
        specState.phase += 0.035;
        specState.photonPulse = Math.max(0, specState.photonPulse - 0.02);
      }
    }

    document.querySelectorAll('[data-amm-element]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stopAllAudio();
        specState.elementId = btn.dataset.ammElement;
        specState.selectedIndex = 0;
        renderSpectralLineChips();
        updateSpectraReadouts();
      });
    });

    document.querySelectorAll('[data-amm-spec-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        specState.mode = btn.dataset.ammSpecMode;
        updateSpectraReadouts();
      });
    });

    var playChordBtn = document.getElementById('amm-play-chord');
    if (playChordBtn) {
      playChordBtn.addEventListener('click', function () {
        var el = getActiveElement();
        var chord = getElementSonification();
        var gainPerVoice = Math.min(0.45, 0.9 / Math.max(1, chord.audibleHz.length));
        chord.audibleHz.forEach(function (hz) {
          playTone(hz, 1.45, 'triangle', gainPerVoice);
        });
        setStatus(el.name + ' chord (' + chord.audibleHz.length + ' lines)');
      });
    }

    var arpBtn = document.getElementById('amm-arpeggiate');
    if (arpBtn) {
      arpBtn.addEventListener('click', function () {
        var el = getActiveElement();
        var chord = getElementSonification();
        chord.audibleHz.forEach(function (hz, idx) {
          playTone(hz, 0.55, 'triangle', 0.48, idx * 0.28);
          var t = setTimeout(function () {
            specState.selectedIndex = idx;
            updateSpectraReadouts();
          }, idx * 280);
          scheduledTimers.push(t);
        });
        setStatus('Arpeggiating ' + el.name);
      });
    }

    renderSpectralLineChips();
    updateSpectraReadouts();
    SimKit.loop(drawSpectra, { el: SimKit.stage('#amm-spectra-canvas') });
  }

  // ── Tab 2: Molecular Bonds & IR Modes ─────────────────────────────────────

  var bondsCanvas = document.getElementById('amm-bonds-canvas');
  var bondState = {
    moleculeId: 'co2',
    modeIndex: 0,
    stiffnessScale: 1.0,
    massScale: 1.0,
    phase: 0
  };

  function getActiveMolecule() {
    return M.MOLECULES[bondState.moleculeId] || M.MOLECULES.co2;
  }

  function getActiveBondMode() {
    var mol = getActiveMolecule();
    var idx = Math.max(0, Math.min(mol.modes.length - 1, bondState.modeIndex));
    bondState.modeIndex = idx;
    return mol.modes[idx];
  }

  function getScaledBondFreq() {
    var mode = getActiveBondMode();
    return mode.freqHz * M.springFreqRatio(bondState.stiffnessScale, bondState.massScale);
  }

  function renderBondModeChips() {
    var host = document.getElementById('amm-mode-chips');
    if (!host) return;
    var mol = getActiveMolecule();
    host.textContent = '';
    mol.modes.forEach(function (m, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'amm-chip';
      btn.textContent = m.label;
      btn.setAttribute('aria-pressed', String(idx === bondState.modeIndex));
      btn.addEventListener('click', function () {
        bondState.modeIndex = idx;
        renderBondModeChips();
        updateBondReadouts();
      });
      host.appendChild(btn);
    });
  }

  function updateBondReadouts() {
    var mol = getActiveMolecule();
    var mode = getActiveBondMode();
    var freqHz = getScaledBondFreq();
    var periodFs = M.freqHzToPeriodSec(freqHz) * 1e15;
    var son = M.sonifyToAudible(freqHz, 240, 720);

    var rFreq = document.getElementById('amm-bond-freq');
    var rPer = document.getElementById('amm-bond-period');
    var rIr = document.getElementById('amm-bond-ir');
    var rAud = document.getElementById('amm-bond-audio');
    var rNote = document.getElementById('amm-bond-note');
    var kOut = document.getElementById('amm-bond-k-out');
    var mOut = document.getElementById('amm-bond-m-out');

    if (kOut) kOut.textContent = bondState.stiffnessScale.toFixed(2) + '×';
    if (mOut) mOut.textContent = bondState.massScale.toFixed(2) + '×';
    if (rFreq) rFreq.textContent = (freqHz / 1e12).toFixed(1) + ' THz';
    if (rPer) rPer.textContent = periodFs.toFixed(1) + ' fs';
    if (rIr) rIr.textContent = mode.irActive ? 'IR-Active (dipole swings)' : 'IR-Silent (dipole cancels)';
    if (rAud) rAud.textContent = son.audibleHz.toFixed(1) + ' Hz (' + son.pitch.noteName + ' · ÷2^' + son.octaves + ')';
    if (rNote) rNote.textContent = mol.formula + ' · ' + mode.note;

    document.querySelectorAll('[data-amm-molecule]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.ammMolecule === bondState.moleculeId));
    });
  }

  function drawSpringLine(ctx, x1, y1, x2, y2, coils) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy) || 1;
    var ux = dx / len;
    var uy = dy / len;
    var nx = -uy;
    var ny = ux;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (var i = 1; i < coils; i++) {
      var t = i / coils;
      var amp = i % 2 === 0 ? 7 : -7;
      ctx.lineTo(x1 + dx * t + nx * amp, y1 + dy * t + ny * amp);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  function drawAtomSphere(ctx, x, y, r, label, color) {
    var grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#041219';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  if (bondsCanvas) {
    var bondsSurface = SimKit.canvas2d(bondsCanvas, { box: bondsCanvas.parentElement, dpr: 2 });
    resizeHooks.push(bondsSurface.resize);

    function drawBonds() {
      if (activeTab !== 'bonds') return;
      var ctx = bondsSurface.ctx;
      var w = bondsSurface.width;
      var h = bondsSurface.height;
      ctx.clearRect(0, 0, w, h);

      var mol = getActiveMolecule();
      var mode = getActiveBondMode();
      var cx = w * 0.5;
      var cy = h * 0.45;
      var s = Math.sin(bondState.phase);
      var amp = 22;

      // IR Wave glow if IR active
      if (mode.irActive) {
        var pulse = (Math.sin(bondState.phase) + 1) * 0.5;
        ctx.strokeStyle = 'rgba(245, 158, 11, ' + (0.14 + pulse * 0.22).toFixed(2) + ')';
        ctx.lineWidth = 2;
        for (var ring = 1; ring <= 3; ring++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 85 + ring * 36 + pulse * 10, 44 + ring * 20 + pulse * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (mol.geometry === 'linear') {
        var baseSpan = Math.min(130, w * 0.26);
        var xO1 = cx - baseSpan;
        var yO1 = cy;
        var xC = cx;
        var yC = cy;
        var xO2 = cx + baseSpan;
        var yO2 = cy;

        if (mode.id === 'asym-stretch') {
          xC += s * amp * 0.9;
          xO1 -= s * amp * 0.7;
          xO2 -= s * amp * 0.7;
        } else if (mode.id === 'sym-stretch') {
          xO1 -= s * amp;
          xO2 += s * amp;
        } else {
          yC -= s * amp * 0.85;
          yO1 += s * amp * 0.85;
          yO2 += s * amp * 0.85;
        }

        drawSpringLine(ctx, xO1, yO1, xC, yC, 12);
        drawSpringLine(ctx, xC, yC, xO2, yO2, 12);
        drawAtomSphere(ctx, xO1, yO1, 22, 'O', '#fb7185');
        drawAtomSphere(ctx, xC, yC, 20, 'C', '#5eead4');
        drawAtomSphere(ctx, xO2, yO2, 22, 'O', '#fb7185');
      } else if (mol.geometry === 'bent') {
        var span = Math.min(105, w * 0.21);
        var halfAngle = (52.25 * Math.PI) / 180;
        var bx1 = cx - Math.sin(halfAngle) * span;
        var by1 = cy + Math.cos(halfAngle) * span * 0.72;
        var bx2 = cx + Math.sin(halfAngle) * span;
        var by2 = by1;
        var ox = cx;
        var oy = cy - 26;

        if (mode.id === 'bend') {
          bx1 -= s * amp * 0.75;
          bx2 += s * amp * 0.75;
          oy -= s * amp * 0.35;
        } else if (mode.id === 'sym-stretch') {
          bx1 -= s * amp * 0.65;
          by1 += s * amp * 0.45;
          bx2 += s * amp * 0.65;
          by2 += s * amp * 0.45;
        } else {
          bx1 -= s * amp * 0.7;
          by1 += s * amp * 0.5;
          bx2 -= s * amp * 0.5;
          by2 -= s * amp * 0.35;
        }

        drawSpringLine(ctx, bx1, by1, ox, oy, 11);
        drawSpringLine(ctx, ox, oy, bx2, by2, 11);
        drawAtomSphere(ctx, ox, oy, 24, 'O', '#fb7185');
        drawAtomSphere(ctx, bx1, by1, 15, 'H', '#93c5fd');
        drawAtomSphere(ctx, bx2, by2, 15, 'H', '#93c5fd');
      } else {
        var half = Math.min(82, w * 0.16);
        var ox1 = cx - half - s * amp * 0.85;
        var ox2 = cx + half + s * amp * 0.85;
        drawSpringLine(ctx, ox1, cy, ox2, cy, 12);
        drawAtomSphere(ctx, ox1, cy, 23, 'O', '#fb7185');
        drawAtomSphere(ctx, ox2, cy, 23, 'O', '#fb7185');
      }

      // Header + IR badge
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(mol.name + ' (' + mol.formula + ') · ' + mode.label, 18, 22);

      ctx.fillStyle = mode.irActive ? '#fbbf24' : '#94a3b8';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillText(mode.irActive ? '● IR-ACTIVE: oscillating electric dipole radiates/absorbs IR' : '○ IR-SILENT: symmetrical motion cancels dipole', 18, h - 18);

      if (!reducedMotion()) {
        var speedFactor = M.springFreqRatio(bondState.stiffnessScale, bondState.massScale);
        bondState.phase += 0.055 * speedFactor;
      }
    }

    document.querySelectorAll('[data-amm-molecule]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        bondState.moleculeId = btn.dataset.ammMolecule;
        bondState.modeIndex = 0;
        renderBondModeChips();
        updateBondReadouts();
      });
    });

    var kSlider = document.getElementById('amm-bond-k');
    var mSlider = document.getElementById('amm-bond-m');
    if (kSlider) {
      kSlider.addEventListener('input', function () {
        bondState.stiffnessScale = Number(kSlider.value);
        updateBondReadouts();
      });
    }
    if (mSlider) {
      mSlider.addEventListener('input', function () {
        bondState.massScale = Number(mSlider.value);
        updateBondReadouts();
      });
    }

    var hearBondBtn = document.getElementById('amm-hear-bond');
    if (hearBondBtn) {
      hearBondBtn.addEventListener('click', function () {
        var freq = getScaledBondFreq();
        var son = M.sonifyToAudible(freq, 240, 720);
        playTone(son.audibleHz, 1.0, 'sine', 0.48);
        setStatus(getActiveMolecule().formula + ' ' + getActiveBondMode().label + ' → ' + Math.round(son.audibleHz) + ' Hz');
      });
    }

    var playAllBtn = document.getElementById('amm-play-all-modes');
    if (playAllBtn) {
      playAllBtn.addEventListener('click', function () {
        var mol = getActiveMolecule();
        var freqs = mol.modes.map(function (m) {
          return m.freqHz * M.springFreqRatio(bondState.stiffnessScale, bondState.massScale);
        });
        var chord = M.sonifyGroup(freqs, 240);
        var g = Math.min(0.45, 0.85 / Math.max(1, chord.audibleHz.length));
        chord.audibleHz.forEach(function (hz) { playTone(hz, 1.3, 'triangle', g); });
        setStatus(mol.formula + ' vibrational chord');
      });
    }

    var compareA4Btn = document.getElementById('amm-compare-a4');
    if (compareA4Btn) {
      compareA4Btn.addEventListener('click', function () {
        var son = M.sonifyToAudible(getScaledBondFreq(), 240, 720);
        playTone(440, 0.55, 'sine', 0.42, 0);
        playTone(son.audibleHz, 0.75, 'triangle', 0.45, 0.62);
        setStatus('A4 (440 Hz) vs. ' + getActiveMolecule().formula + ' (' + Math.round(son.audibleHz) + ' Hz)');
      });
    }

    renderBondModeChips();
    updateBondReadouts();
    SimKit.loop(drawBonds, { el: SimKit.stage('#amm-bonds-canvas') });
  }

  // ── Tab 3: Thermal Matter (Heat → Motion) ─────────────────────────────────

  var thermalCanvas = document.getElementById('amm-thermal-canvas');
  var thermState = {
    tempK: 60,
    particles: []
  };

  function initThermalParticles() {
    thermState.particles = [];
    var cols = 6;
    var rows = 4;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var nx = (c + 0.5 + (r % 2) * 0.25) / (cols + 0.5);
        var ny = (r + 0.55) / (rows + 0.4);
        var angle = (r * 7 + c * 3) * 0.9;
        thermState.particles.push({
          homeX: nx,
          homeY: ny,
          x: nx,
          y: ny,
          vx: Math.cos(angle) * 0.002,
          vy: Math.sin(angle) * 0.002,
          phase: (r * 6 + c) * 0.65
        });
      }
    }
  }
  initThermalParticles();

  function updateThermalAudioParams() {
    if (!activeThermal || !audioCtx) return;
    var st = M.thermalState(thermState.tempK);
    var now = audioCtx.currentTime;
    var tonalGain = Math.max(0.02, st.coherence * 0.38);
    var noiseGain = Math.max(0.01, (1 - st.coherence) * 0.28);
    activeThermal.tonalGain.gain.setTargetAtTime(tonalGain, now, 0.06);
    activeThermal.noiseGain.gain.setTargetAtTime(noiseGain, now, 0.06);
    activeThermal.filter.frequency.setTargetAtTime(280 + thermState.tempK * 2.2, now, 0.06);
  }

  function updateThermalReadouts() {
    var st = M.thermalState(thermState.tempK);
    var tOut = document.getElementById('amm-temp-out');
    var rPhase = document.getElementById('amm-therm-phase');
    var rCel = document.getElementById('amm-therm-celsius');
    var rSpeed = document.getElementById('amm-therm-speed');
    var rOrder = document.getElementById('amm-therm-order');
    var rNote = document.getElementById('amm-therm-note');

    if (tOut) tOut.textContent = Math.round(st.kelvin) + ' K';
    if (rPhase) rPhase.textContent = st.phase === 'solid' ? 'Solid (Crystal lattice)' : (st.phase === 'liquid' ? 'Liquid (Sliding clusters)' : 'Gas (Free collisions)');
    if (rCel) rCel.textContent = Math.round(st.celsius) + ' °C';
    if (rSpeed) rSpeed.textContent = st.rmsFactor.toFixed(2) + '× room-temp RMS';
    if (rOrder) rOrder.textContent = st.phase === 'solid' ? 'Ordered lattice phonons' : (st.phase === 'liquid' ? 'Mixed order & drift' : 'Thermal broadband noise');
    if (rNote) {
      rNote.textContent = st.phase === 'solid'
        ? 'Low temperature: atoms stay anchored in crystal sites, oscillating coherently around equilibrium.'
        : (st.phase === 'liquid'
          ? 'Intermediate temperature: thermal energy breaks rigid bonds so atoms slide past neighbors.'
          : 'High temperature: atoms fly rapidly in chaotic paths—pure microscopic kinetic energy (heat).');
    }

    document.querySelectorAll('[data-amm-temp-preset]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(Math.abs(Number(btn.dataset.ammTempPreset) - thermState.tempK) < 15));
    });
    updateThermalAudioParams();
  }

  if (thermalCanvas) {
    var thermSurface = SimKit.canvas2d(thermalCanvas, { box: thermalCanvas.parentElement, dpr: 2 });
    resizeHooks.push(thermSurface.resize);

    function drawThermal() {
      if (activeTab !== 'thermal') return;
      var ctx = thermSurface.ctx;
      var w = thermSurface.width;
      var h = thermSurface.height;
      ctx.clearRect(0, 0, w, h);

      var st = M.thermalState(thermState.tempK);
      var pad = 26;
      var boxW = w - pad * 2;
      var boxH = h - pad * 2;

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad, pad, boxW, boxH);

      var motionScale = reducedMotion() ? 0 : 1;
      var list = thermState.particles;

      // Update positions
      list.forEach(function (p) {
        if (st.phase === 'solid') {
          p.phase += 0.14 * st.rmsFactor * motionScale;
          var jitter = 0.008 + (st.kelvin / 180) * 0.018;
          p.x = p.homeX + Math.sin(p.phase) * jitter;
          p.y = p.homeY + Math.cos(p.phase * 1.17) * jitter;
        } else {
          var speed = (st.phase === 'liquid' ? 0.004 : 0.011) * st.rmsFactor * motionScale;
          var mag = Math.hypot(p.vx, p.vy) || 0.001;
          p.vx = (p.vx / mag) * speed + (Math.sin(p.phase) * 0.0004 * motionScale);
          p.vy = (p.vy / mag) * speed + (Math.cos(p.phase) * 0.0004 * motionScale);
          p.phase += 0.08 * motionScale;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0.04 || p.x > 0.96) { p.vx *= -1; p.x = Math.max(0.04, Math.min(0.96, p.x)); }
          if (p.y < 0.08 || p.y > 0.92) { p.vy *= -1; p.y = Math.max(0.08, Math.min(0.92, p.y)); }
        }
      });

      // Draw neighbor bonds for solid or close pairs in liquid
      if (st.phase !== 'gas') {
        var maxLinkDist = st.phase === 'solid' ? 0.24 : 0.18;
        ctx.lineWidth = st.phase === 'solid' ? 1.8 : 1.1;
        for (var i = 0; i < list.length; i++) {
          for (var j = i + 1; j < list.length; j++) {
            var d = Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y);
            if (d < maxLinkDist) {
              ctx.strokeStyle = st.phase === 'solid'
                ? 'rgba(94, 234, 212, 0.35)'
                : 'rgba(56, 189, 248, 0.22)';
              ctx.beginPath();
              ctx.moveTo(pad + list[i].x * boxW, pad + list[i].y * boxH);
              ctx.lineTo(pad + list[j].x * boxW, pad + list[j].y * boxH);
              ctx.stroke();
            }
          }
        }
      }

      // Draw atoms
      var atomColor = st.phase === 'solid' ? '#5eead4' : (st.phase === 'liquid' ? '#38bdf8' : '#fb923c');
      list.forEach(function (p) {
        var ax = pad + p.x * boxW;
        var ay = pad + p.y * boxH;
        ctx.fillStyle = atomColor;
        ctx.beginPath();
        ctx.arc(ax, ay, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(ax - 2.5, ay - 2.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('CHAMBER · T = ' + Math.round(st.kelvin) + ' K (' + st.phase.toUpperCase() + ')', pad, 17);
    }

    var tempSlider = document.getElementById('amm-temp');
    if (tempSlider) {
      tempSlider.addEventListener('input', function () {
        thermState.tempK = Number(tempSlider.value);
        updateThermalReadouts();
      });
    }

    document.querySelectorAll('[data-amm-temp-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        thermState.tempK = Number(btn.dataset.ammTempPreset);
        if (tempSlider) tempSlider.value = String(thermState.tempK);
        updateThermalReadouts();
      });
    });

    var hearThermBtn = document.getElementById('amm-hear-thermal');
    if (hearThermBtn) {
      hearThermBtn.addEventListener('click', function () {
        if (activeThermal) {
          stopThermalAudio();
          setStatus('Audio ready');
          return;
        }
        var ctx = ensureAudio();
        var outGain = ctx.createGain();
        outGain.gain.value = 0.5;
        outGain.connect(masterGain);

        var tonalGain = ctx.createGain();
        tonalGain.connect(outGain);
        var oscs = [220, 330, 440].map(function (f) {
          var o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.value = f;
          o.connect(tonalGain);
          o.start();
          return o;
        });

        var bufSize = ctx.sampleRate;
        var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        var noise = ctx.createBufferSource();
        noise.buffer = buf;
        noise.loop = true;
        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.6;
        var noiseGain = ctx.createGain();
        noise.connect(filter).connect(noiseGain).connect(outGain);
        noise.start();

        activeThermal = { outGain: outGain, tonalGain: tonalGain, noiseGain: noiseGain, filter: filter, oscs: oscs, noise: noise };
        updateThermalAudioParams();
        syncAudioButtons();
        setStatus('Thermal sonification active');
      });
    }

    updateThermalReadouts();
    SimKit.loop(drawThermal, { el: SimKit.stage('#amm-thermal-canvas') });
  }

  // ── Tab 4: Oscillation & Resonance Lab ────────────────────────────────────

  var resCanvas = document.getElementById('amm-res-canvas');
  var freqInput = document.getElementById('sound-frequency');
  var ampInput = document.getElementById('sound-amplitude');
  var dampInput = document.getElementById('sound-damping');
  var resWave = 'sine';
  var resPhase = 0;

  function sampleWave(x, shape) {
    var cycle = x - Math.floor(x);
    if (shape === 'square') return cycle < 0.5 ? 1 : -1;
    if (shape === 'triangle') return 1 - 4 * Math.abs(cycle - 0.5);
    if (shape === 'sawtooth') return 2 * cycle - 1;
    return Math.sin(cycle * Math.PI * 2);
  }

  function syncResAudio() {
    if (!activeResVoice || !audioCtx) return;
    var now = audioCtx.currentTime;
    activeResVoice.osc.frequency.setTargetAtTime(Number(freqInput.value), now, 0.015);
    activeResVoice.osc.type = resWave;
    activeResVoice.gain.gain.setTargetAtTime((Number(ampInput.value) / 100) * 0.55, now, 0.02);
  }

  function updateResLabels() {
    if (!freqInput || !ampInput || !dampInput) return;
    var hz = Number(freqInput.value);
    var amp = Number(ampInput.value);
    var dampPct = Number(dampInput.value);
    var zeta = Math.max(0.02, dampPct / 250);
    var resp = M.resonanceResponse(hz, 440, zeta);

    document.getElementById('sound-frequency-output').textContent = hz + ' Hz';
    document.getElementById('sound-amplitude-output').textContent = amp + '%';
    document.getElementById('sound-damping-output').textContent = dampPct + '%';

    document.getElementById('sound-frequency-readout').textContent = hz + ' Hz (' + M.freqToPitchInfo(hz).noteName + ')';
    document.getElementById('sound-period-readout').textContent = (1000 / hz).toFixed(2) + ' ms';
    document.getElementById('sound-energy-readout').textContent = Math.round((amp * amp) / 100) + '% rel. energy';
    document.getElementById('sound-q-readout').textContent = Math.round(resp.normalized * 100) + '% (Q = ' + resp.qFactor.toFixed(1) + ')';

    document.querySelectorAll('[data-resonance]').forEach(function (btn) {
      btn.classList.toggle('is-hot', Math.abs(Number(btn.dataset.resonance) - hz) <= 2);
    });
    syncResAudio();
  }

  if (resCanvas) {
    var resSurface = SimKit.canvas2d(resCanvas, { box: resCanvas.parentElement, dpr: 2 });
    resizeHooks.push(resSurface.resize);

    function drawResonance() {
      if (activeTab !== 'resonance') return;
      var ctx = resSurface.ctx;
      var w = resSurface.width;
      var h = resSurface.height;
      ctx.clearRect(0, 0, w, h);

      var hz = Number(freqInput.value);
      var amp = Number(ampInput.value) / 100;
      var dampPct = Number(dampInput.value);
      var zeta = Math.max(0.02, dampPct / 250);
      var resp = M.resonanceResponse(hz, 440, zeta);

      // Grid
      ctx.strokeStyle = 'rgba(120, 238, 225, 0.08)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx < w; gx += 44) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (var gy = 0; gy < h; gy += 44) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

      // Top waveform
      var cycles = 1.2 + hz / 135;
      var mid = h * 0.28;
      ctx.beginPath();
      for (var x = 0; x <= w; x += 2) {
        var y = mid - sampleWave((x / w) * cycles + resPhase, resWave) * amp * h * 0.17;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#78eee1';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Particle row
      var response = amp * resp.normalized;
      ctx.fillStyle = '#9db8bd';
      for (var i = 0; i < 18; i++) {
        var baseX = 28 + (i * (w - 56)) / 17;
        var offset = sampleWave(i / 5 + resPhase * 0.5, resWave) * response * 16;
        ctx.beginPath();
        ctx.arc(baseX + offset, h * 0.53, 4.5 + response * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bottom Resonance Curve (80..880 Hz)
      var curveLeft = 36;
      var curveRight = w - 24;
      var curveTop = h * 0.64;
      var curveBottom = h * 0.9;
      var curveH = curveBottom - curveTop;
      var hzToX = function (f) { return curveLeft + ((f - 80) / (880 - 80)) * (curveRight - curveLeft); };

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.beginPath();
      ctx.moveTo(curveLeft, curveBottom);
      ctx.lineTo(curveRight, curveBottom);
      ctx.stroke();

      ctx.beginPath();
      for (var px = curveLeft; px <= curveRight; px += 3) {
        var f = 80 + ((px - curveLeft) / (curveRight - curveLeft)) * 800;
        var r = M.resonanceResponse(f, 440, zeta);
        var py = curveBottom - r.normalized * curveH;
        if (px === curveLeft) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Natural frequency marker at 440 Hz
      var x440 = hzToX(440);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x440, curveTop - 4);
      ctx.lineTo(x440, curveBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Driver dot
      var xCur = hzToX(hz);
      var yCur = curveBottom - resp.normalized * curveH;
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(xCur, yCur, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde68a';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillText('Resonance peak f₀ = 440 Hz · Receiver ' + Math.round(response * 100) + '%', curveLeft, h - 7);

      if (!reducedMotion()) resPhase += 0.008;
    }

    [freqInput, ampInput, dampInput].forEach(function (el) {
      if (el) el.addEventListener('input', updateResLabels);
    });

    document.querySelectorAll('[data-wave]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        resWave = btn.dataset.wave;
        document.querySelectorAll('[data-wave]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        syncResAudio();
      });
    });

    document.querySelectorAll('[data-resonance]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        freqInput.value = btn.dataset.resonance;
        updateResLabels();
      });
    });

    var resStartBtn = document.getElementById('sound-lab-start');
    if (resStartBtn) {
      resStartBtn.addEventListener('click', function () {
        if (activeResVoice) {
          stopResAudio();
          setStatus('Audio ready');
          return;
        }
        var ctx = ensureAudio();
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = resWave;
        osc.frequency.value = Number(freqInput.value);
        gain.gain.value = (Number(ampInput.value) / 100) * 0.55;
        osc.connect(gain).connect(masterGain);
        osc.start();
        activeResVoice = { osc: osc, gain: gain };
        syncAudioButtons();
        setStatus('Tone: ' + freqInput.value + ' Hz');
      });
    }

    var checkBtn = document.getElementById('sound-check');
    if (checkBtn) {
      checkBtn.addEventListener('click', function () {
        var changedPitch = Number(freqInput.value) > 220;
        var sameHeight = Number(ampInput.value) === 50;
        document.getElementById('sound-feedback').textContent = changedPitch && sameHeight
          ? 'Yes! Frequency changed the pitch while amplitude—and wave height—stayed at 50%.'
          : 'Raise Frequency above 220 Hz while keeping Amplitude at 50%. Frequency controls pitch; amplitude controls wave height.';
      });
    }

    updateResLabels();
    SimKit.loop(drawResonance, { el: SimKit.stage('#amm-res-canvas') });
  }

  // ── Below-the-Fold Studio Launchers ───────────────────────────────────────

  document.querySelectorAll('[data-launch-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetTab = btn.dataset.launchTab;
      switchTab(targetTab);
      if (btn.dataset.launchElement) {
        specState.elementId = btn.dataset.launchElement;
        specState.selectedIndex = 0;
        renderSpectralLineChips();
        updateSpectraReadouts();
      }
      if (btn.dataset.launchMolecule) {
        bondState.moleculeId = btn.dataset.launchMolecule;
        bondState.modeIndex = Number(btn.dataset.launchMode || 0);
        renderBondModeChips();
        updateBondReadouts();
      }
      if (btn.dataset.launchTemp) {
        thermState.tempK = Number(btn.dataset.launchTemp);
        var ts = document.getElementById('amm-temp');
        if (ts) ts.value = String(thermState.tempK);
        updateThermalReadouts();
      }
      var studio = document.getElementById('amm-studio');
      if (studio) studio.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ── Interactive Cosmic Frequency Ladder ───────────────────────────────────

  var ladderGrid = document.getElementById('amm-ladder-grid');
  var selectedRungIdx = 9; // CO2 molecular bond by default

  function renderLadderInspector() {
    var rung = M.FREQUENCY_LADDER[selectedRungIdx] || M.FREQUENCY_LADDER[0];
    var title = document.getElementById('amm-rung-title');
    var desc = document.getElementById('amm-rung-desc');
    var fBadge = document.getElementById('amm-rung-freq');
    var pBadge = document.getElementById('amm-rung-period');
    var mBadge = document.getElementById('amm-rung-medium');
    var senseBadge = document.getElementById('amm-rung-sense');
    if (title) title.textContent = (selectedRungIdx + 1) + '. ' + rung.name;
    if (desc) desc.textContent = rung.note;
    if (fBadge) fBadge.textContent = rung.displayFreq;
    if (pBadge) pBadge.textContent = 'Period: ' + rung.period;
    if (mBadge) mBadge.textContent = rung.medium;
    if (senseBadge) senseBadge.textContent = rung.perceptionLabel;

    if (ladderGrid) {
      ladderGrid.querySelectorAll('.amm-rung').forEach(function (btn, idx) {
        btn.setAttribute('aria-pressed', String(idx === selectedRungIdx));
      });
    }
  }

  if (ladderGrid) {
    ladderGrid.textContent = '';
    M.FREQUENCY_LADDER.forEach(function (rung, idx) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'amm-rung';
      btn.setAttribute('aria-pressed', String(idx === selectedRungIdx));

      var idxSpan = document.createElement('span');
      idxSpan.className = 'amm-rung-index';
      idxSpan.textContent = 'Rung ' + (idx + 1);

      var nameStrong = document.createElement('strong');
      nameStrong.textContent = rung.name;

      var freqSmall = document.createElement('small');
      freqSmall.textContent = rung.displayFreq;

      btn.appendChild(idxSpan);
      btn.appendChild(nameStrong);
      btn.appendChild(freqSmall);
      btn.addEventListener('click', function () {
        selectedRungIdx = idx;
        renderLadderInspector();
      });
      li.appendChild(btn);
      ladderGrid.appendChild(li);
    });
    renderLadderInspector();

    var sonifyRungBtn = document.getElementById('amm-ladder-sonify');
    if (sonifyRungBtn) {
      sonifyRungBtn.addEventListener('click', function () {
        var rung = M.FREQUENCY_LADDER[selectedRungIdx];
        var son = M.sonifyToAudible(rung.freqHz, 220, 660);
        playTone(son.audibleHz, 0.75, 'sine', 0.45);
        var shiftDir = son.octaves >= 0 ? '÷ 2^' + son.octaves : '× 2^' + Math.abs(son.octaves);
        setStatus(rung.name + ' → ' + Math.round(son.audibleHz) + ' Hz (' + shiftDir + ')');
      });
    }
  }

  // ── Arduino Tone Sketch Player ────────────────────────────────────────────

  var arduinoBtn = document.getElementById('amm-arduino-play');
  if (arduinoBtn) {
    arduinoBtn.addEventListener('click', function () {
      var steps = [
        { hz: 262, line: '1', delay: 0 },
        { hz: 294, line: '2', delay: 0.5 },
        { hz: 330, line: '3', delay: 1.0 }
      ];
      var lines = document.querySelectorAll('[data-arduino-step]');
      lines.forEach(function (el) { el.classList.remove('is-active'); });
      steps.forEach(function (st) {
        playTone(st.hz, 0.45, 'square', 0.28, st.delay);
        var t1 = setTimeout(function () {
          lines.forEach(function (el) {
            el.classList.toggle('is-active', el.dataset.arduinoStep === st.line);
          });
        }, st.delay * 1000);
        scheduledTimers.push(t1);
      });
      var tEnd = setTimeout(function () {
        lines.forEach(function (el) { el.classList.remove('is-active'); });
      }, 1550);
      scheduledTimers.push(tEnd);
      setStatus('Playing Arduino C4–D4–E4');
    });
  }

  // ── Practice Problems & Review Quiz ───────────────────────────────────────

  var solvedProblems = new Set();
  var practiceBadge = document.getElementById('amm-practice-score');

  document.querySelectorAll('[data-amm-problem]').forEach(function (box) {
    var id = box.dataset.ammProblem;
    var expected = Number(box.dataset.answer);
    var tol = Number(box.dataset.tol || 0.05);
    var input = box.querySelector('input');
    var check = box.querySelector('[data-check-problem]');
    var hintBtn = box.querySelector('[data-hint-problem]');
    var hintBox = box.querySelector('.amm-hint');
    var fb = box.querySelector('.amm-feedback');

    if (hintBtn && hintBox) {
      hintBtn.addEventListener('click', function () {
        hintBox.style.display = hintBox.style.display === 'block' ? 'none' : 'block';
      });
    }

    if (check && input && fb) {
      check.addEventListener('click', function () {
        var val = Number(input.value);
        if (!input.value.trim() || !isFinite(val)) {
          fb.textContent = 'Enter a number first.';
          fb.className = 'amm-feedback err';
          return;
        }
        var ok = Math.abs(val - expected) <= Math.max(tol, Math.abs(expected) * 0.03);
        if (ok) {
          solvedProblems.add(id);
          fb.textContent = 'Correct!';
          fb.className = 'amm-feedback ok';
        } else {
          fb.textContent = 'Not quite—check the units or use the hint.';
          fb.className = 'amm-feedback err';
        }
        if (practiceBadge) practiceBadge.textContent = solvedProblems.size + ' / 4 solved';
      });
    }
  });

  var QUIZ_EXPLAINS = {
    1: 'Higher frequency means more wave cycles per second, which we hear as a higher pitch without changing amplitude.',
    2: 'Electrons occupy discrete energy levels, so atoms emit and absorb light only at specific quantized photon frequencies.',
    3: 'As temperature rises, thermal energy breaks rigid crystal order into fast, random kinetic collisions—noise rather than a pure note.'
  };

  document.querySelectorAll('.amm-quiz-options[data-q]').forEach(function (group) {
    var qNum = group.dataset.q;
    var answer = group.dataset.answer;
    var explainEl = document.getElementById('amm-quiz-explain-' + qNum);
    group.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var chosen = btn.dataset.choice;
        group.querySelectorAll('button').forEach(function (b) {
          b.classList.remove('correct', 'wrong');
          b.setAttribute('aria-pressed', String(b === btn));
        });
        btn.classList.add(chosen === answer ? 'correct' : 'wrong');
        if (explainEl) {
          explainEl.textContent = (chosen === answer ? 'Correct! ' : 'Try again. ') + (QUIZ_EXPLAINS[qNum] || '');
        }
      });
    });
  });
})();
