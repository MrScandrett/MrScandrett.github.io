/* Recording Session lesson UI (recording-studio-sessions.html).
 * Routing rules and maths live in studio-signal.js (DOM-free, tested). */
(function () {
  'use strict';
  var S = window.StudioSignal;
  var Synth = window.AudioLabSynth;
  if (!S) return;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function press(buttons, active) { buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === active)); }); }
  function fmtDb(db) { return db === -Infinity ? 'off' : (db > 0 ? '+' : '') + db.toFixed(0) + ' dB'; }
  function dbToLin(db) { return db === -Infinity || db <= -80 ? 0 : Math.pow(10, db / 20); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ── Reusable Analog Controls (Rotary Knob, Vertical Fader, VU Needle) ─── */
  function createAnalogKnob(opts) {
    var min = opts.min;
    var max = opts.max;
    var step = opts.step || 1;
    var def = opts.defaultValue != null ? opts.defaultValue : opts.value;
    var value = opts.value;

    var unit = document.createElement('div');
    unit.className = 'rs-knob-unit' + (opts.variant ? ' ' + opts.variant : '');
    var bezel = document.createElement('div');
    bezel.className = 'rs-knob-bezel';
    var dial = document.createElement('div');
    dial.className = 'rs-knob-dial';
    dial.setAttribute('role', 'slider');
    dial.tabIndex = 0;
    dial.setAttribute('aria-label', opts.label);
    dial.setAttribute('aria-valuemin', String(min));
    dial.setAttribute('aria-valuemax', String(max));
    var pointer = document.createElement('div');
    pointer.className = 'rs-knob-pointer';
    dial.appendChild(pointer);
    bezel.appendChild(dial);
    unit.appendChild(bezel);

    function formatVal(v) { return opts.format ? opts.format(v) : String(v); }

    function render() {
      var frac = (value - min) / (max - min || 1);
      pointer.style.transform = 'rotate(' + (-135 + frac * 270).toFixed(1) + 'deg)';
      dial.setAttribute('aria-valuenow', String(value));
      dial.setAttribute('aria-valuetext', formatVal(value));
    }

    function setValue(v, silent, fromInput) {
      var snapped = Math.round(v / step) * step;
      value = clamp(snapped, min, max);
      render();
      if (opts.inputEl && !fromInput && Number(opts.inputEl.value) !== value) {
        opts.inputEl.value = String(value);
      }
      if (!silent && opts.onChange) opts.onChange(value);
    }

    var dragging = false, startY = 0, startVal = 0;
    dial.addEventListener('pointerdown', function (e) {
      dragging = true;
      startY = e.clientY;
      startVal = value;
      try { dial.setPointerCapture(e.pointerId); } catch (err) {}
      dial.classList.add('active');
      dial.focus();
      e.preventDefault();
    });
    dial.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dy = startY - e.clientY;
      setValue(startVal + dy * ((max - min) / 130), false, false);
    });
    function endDrag() { dragging = false; dial.classList.remove('active'); }
    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('pointercancel', endDrag);
    dial.addEventListener('dblclick', function () { setValue(def, false, false); });
    dial.addEventListener('wheel', function (e) {
      e.preventDefault();
      setValue(value + (e.deltaY < 0 ? step : -step), false, false);
    }, { passive: false });
    dial.addEventListener('keydown', function (e) {
      var big = Math.max(step, Math.round(((max - min) / 10) / step) * step);
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { setValue(value + step, false, false); e.preventDefault(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { setValue(value - step, false, false); e.preventDefault(); }
      else if (e.key === 'PageUp') { setValue(value + big, false, false); e.preventDefault(); }
      else if (e.key === 'PageDown') { setValue(value - big, false, false); e.preventDefault(); }
      else if (e.key === 'Home') { setValue(min, false, false); e.preventDefault(); }
      else if (e.key === 'End') { setValue(max, false, false); e.preventDefault(); }
    });

    if (opts.inputEl) {
      opts.inputEl.addEventListener('input', function () {
        setValue(Number(opts.inputEl.value), false, true);
      });
    }

    render();
    return {
      el: unit,
      get value() { return value; },
      set: function (v, silent) { setValue(v, !!silent, false); }
    };
  }

  function createAnalogFader(opts) {
    var min = opts.min;
    var max = opts.max;
    var step = opts.step || 1;
    var def = opts.defaultValue != null ? opts.defaultValue : opts.value;
    var value = opts.value;

    var unit = document.createElement('div');
    unit.className = 'rs-fader-unit';
    var track = document.createElement('div');
    track.className = 'rs-fader-track';

    var unity = null;
    if (opts.unityAt != null) {
      unity = document.createElement('div');
      unity.className = 'rs-fader-unity';
      var uFrac = (opts.unityAt - min) / (max - min || 1);
      unity.style.bottom = 'calc(' + (uFrac * 100).toFixed(2) + '% - ' + (uFrac * 16 - 8).toFixed(2) + 'px)';
      track.appendChild(unity);
    }

    var cap = document.createElement('div');
    cap.className = 'rs-fader-cap' + (opts.gold ? ' gold' : '');
    cap.setAttribute('role', 'slider');
    cap.tabIndex = 0;
    cap.setAttribute('aria-label', opts.label);
    cap.setAttribute('aria-valuemin', String(min));
    cap.setAttribute('aria-valuemax', String(max));
    track.appendChild(cap);
    unit.appendChild(track);

    function formatVal(v) { return opts.format ? opts.format(v) : String(v); }

    function render() {
      var frac = (value - min) / (max - min || 1);
      cap.style.bottom = 'calc(' + (frac * 100).toFixed(2) + '% - ' + (frac * 16).toFixed(2) + 'px)';
      cap.setAttribute('aria-valuenow', String(value));
      cap.setAttribute('aria-valuetext', formatVal(value));
    }

    function setValue(v, silent, fromInput) {
      var snapped = Math.round(v / step) * step;
      value = clamp(snapped, min, max);
      render();
      if (opts.inputEl && !fromInput && Number(opts.inputEl.value) !== value) {
        opts.inputEl.value = String(value);
      }
      if (!silent && opts.onChange) opts.onChange(value);
    }

    function clientYToVal(clientY) {
      var rect = track.getBoundingClientRect();
      var travel = Math.max(20, rect.height - 16);
      var rel = rect.bottom - clientY - 8;
      var frac = clamp(rel / travel, 0, 1);
      return min + frac * (max - min);
    }

    var dragging = false;
    cap.addEventListener('pointerdown', function (e) {
      dragging = true;
      try { cap.setPointerCapture(e.pointerId); } catch (err) {}
      cap.classList.add('active');
      cap.focus();
      e.preventDefault();
      e.stopPropagation();
    });
    track.addEventListener('pointerdown', function (e) {
      if (e.target === track) {
        setValue(clientYToVal(e.clientY), false, false);
        cap.focus();
      }
    });
    cap.addEventListener('pointermove', function (e) {
      if (dragging) setValue(clientYToVal(e.clientY), false, false);
    });
    function endDrag() { dragging = false; cap.classList.remove('active'); }
    cap.addEventListener('pointerup', endDrag);
    cap.addEventListener('pointercancel', endDrag);
    cap.addEventListener('dblclick', function () { setValue(def, false, false); });
    cap.addEventListener('keydown', function (e) {
      var big = Math.max(step, Math.round(((max - min) / 6) / step) * step);
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { setValue(value + step, false, false); e.preventDefault(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { setValue(value - step, false, false); e.preventDefault(); }
      else if (e.key === 'PageUp') { setValue(value + big, false, false); e.preventDefault(); }
      else if (e.key === 'PageDown') { setValue(value - big, false, false); e.preventDefault(); }
      else if (e.key === 'Home') { setValue(min, false, false); e.preventDefault(); }
      else if (e.key === 'End') { setValue(max, false, false); e.preventDefault(); }
    });

    if (opts.inputEl) {
      opts.inputEl.addEventListener('input', function () {
        setValue(Number(opts.inputEl.value), false, true);
      });
    }

    render();
    return {
      el: unit,
      get value() { return value; },
      set: function (v, silent) { setValue(v, !!silent, false); }
    };
  }

  function setVuNeedle(svgEl, db) {
    if (!svgEl) return;
    var wrap = svgEl.querySelector('.rs-vu-needle-wrap');
    if (!wrap) return;
    var deg;
    if (db === -Infinity || db <= -24) {
      deg = -44;
    } else if (db <= -3) {
      // Map -24.. -3 dB onto -44.. +4 deg
      deg = -44 + ((db + 24) / 21) * 48;
    } else {
      // Map -3.. +3 dB onto +4.. +41 deg
      deg = 4 + clamp((db + 3) / 6, 0, 1) * 37;
    }
    wrap.style.transform = 'rotate(' + deg.toFixed(1) + 'deg)';
    svgEl.classList.toggle('peak', db >= 0);
  }

  /* ── Shared Lazy Web Audio Engine & Unified Tally Coordinator ────────────── */
  var actx = null;
  var stems = null;
  var activeSources = {};
  var stopHandlers = {};
  var tallyLamp = $('rs-tally-lamp');
  var killBtn = $('rs-audio-kill');

  function ensureAudio() {
    if (!actx) {
      actx = Synth ? Synth.createContext().ctx : new (window.AudioContext || window.webkitAudioContext)();
    }
    if (actx.state === 'suspended') actx.resume();
    if (!stems && Synth) {
      stems = Synth.createBandStems(actx, { seconds: 2.4 });
    }
    return actx;
  }

  function createBassLoopBuffer(ctx, dur) {
    var sr = ctx.sampleRate || 44100;
    var len = Math.floor(sr * dur);
    var buf = ctx.createBuffer(1, len, sr);
    var d = buf.getChannelData(0);
    var notes = [65.41, 82.41, 98.00, 73.42]; // C2, E2, G2, D2
    var stepLen = len / 4;
    for (var i = 0; i < len; i++) {
      var step = Math.floor(i / stepLen) % 4;
      var localT = (i % stepLen) / sr;
      var f = notes[step];
      var env = (1 - Math.exp(-localT * 120)) * Math.exp(-localT * 3.8);
      var s = 0.65 * Math.sin(2 * Math.PI * f * localT) +
              0.28 * Math.sin(2 * Math.PI * f * 2 * localT) +
              0.12 * Math.sin(2 * Math.PI * f * 3 * localT);
      d[i] = s * env * 0.72;
    }
    return buf;
  }

  function updateTallyUI() {
    var keys = Object.keys(activeSources).filter(function (k) { return !!activeSources[k]; });
    if (tallyLamp) {
      var txt = tallyLamp.querySelector('span');
      if (keys.length) {
        tallyLamp.classList.add('live');
        if (txt) txt.textContent = 'ON AIR · ' + activeSources[keys[0]];
      } else {
        tallyLamp.classList.remove('live');
        if (txt) txt.textContent = 'STANDBY';
      }
    }
    if (killBtn) killBtn.hidden = keys.length === 0;
  }

  function announceAudio(key, label) {
    Object.keys(stopHandlers).forEach(function (other) {
      if (other !== key && activeSources[other]) stopHandlers[other]();
    });
    activeSources[key] = label;
    updateTallyUI();
  }

  function clearAudio(key) {
    delete activeSources[key];
    updateTallyUI();
  }

  if (killBtn) {
    killBtn.addEventListener('click', function () {
      Object.keys(stopHandlers).forEach(function (k) { stopHandlers[k](); });
    });
  }

  /* ── Workbench tabs & hash navigation ─────────────────────────────────────── */
  var tabButtons = all('#studio-workbench [role="tab"][data-panel]');
  var tabPanels = all('#studio-workbench .te-wb-panel');
  var HASH_TABS = {
    '#paths': 'paths',
    '#solo': 'solo',
    '#patchbay': 'patchbay',
    '#hearback': 'hearback',
    '#cue-print': 'cue-print',
    '#bit-depth': 'bit-depth'
  };

  function activateTab(panelId, moveFocus) {
    tabButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-panel') === panelId;
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
      if (active && moveFocus) btn.focus();
    });
    tabPanels.forEach(function (panel) {
      panel.hidden = panel.id !== panelId;
    });
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      activateTab(btn.getAttribute('data-panel'), false);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var dir = e.key === 'ArrowRight' ? 1 : -1;
        var next = (idx + dir + tabButtons.length) % tabButtons.length;
        activateTab(tabButtons[next].getAttribute('data-panel'), true);
        e.preventDefault();
      }
    });
  });

  function syncTabFromHash() {
    var target = HASH_TABS[window.location.hash];
    if (target) activateTab(target, false);
  }
  window.addEventListener('hashchange', syncTabFromHash);
  syncTabFromHash();

  /* ── 1. Channel path / monitor path explorer + Live VU & Fader Tester ───── */
  (function consolePaths() {
    var readout = $('rs-path-readout');
    if (!readout) return;
    var state = { mode: 'tracking', chop: 'pre', eqOn: true, largeFader: 0, smallFader: -4 };
    var modeBtns = all('[data-rs-mode]');
    var chopBtns = all('[data-rs-chop]');
    var eqBtn = $('rs-path-eq');
    var faderHost = $('rs-path-faders');
    var nodes = {};
    all('[data-node]').forEach(function (n) { nodes[n.dataset.node] = n; });

    var CHOP_TEXT = {
      input: '<strong>CHOP = INPUT.</strong> The recording captures the raw preamp. Control-room EQ, compression, and faders never alter the DAW file.',
      pre: '<strong>CHOP = PRE FADE.</strong> Strip EQ and compression are committed to the track, while large-fader moves stay out of the recording.',
      post: '<strong>CHOP = POST FADE.</strong> Every move of the large fader prints to the DAW — check carefully before rolling.',
      efx: '<strong>CHOP = EFX.</strong> An FX send exits through the channel output so you print a wet return onto its own DAW track.'
    };

    var lgOut, smOut;
    if (faderHost) {
      var lgCell = document.createElement('div');
      lgCell.className = 'rs-mini-fader-cell';
      var lgFader = createAnalogFader({
        label: 'Large Channel Fader',
        min: -24, max: 6, step: 1, value: 0, defaultValue: 0, unityAt: 0,
        format: function (v) { return (v > 0 ? '+' : '') + v + ' dB'; },
        onChange: function (v) { state.largeFader = v; render(); }
      });
      lgOut = document.createElement('output');
      var lgLbl = document.createElement('small');
      lgLbl.textContent = 'Large Fader (Ch)';
      lgCell.appendChild(lgFader.el);
      lgCell.appendChild(lgOut);
      lgCell.appendChild(lgLbl);

      var smCell = document.createElement('div');
      smCell.className = 'rs-mini-fader-cell';
      var smFader = createAnalogFader({
        label: 'Small Monitor Fader',
        min: -24, max: 6, step: 1, value: -4, defaultValue: -4, unityAt: 0, gold: true,
        format: function (v) { return (v > 0 ? '+' : '') + v + ' dB'; },
        onChange: function (v) { state.smallFader = v; render(); }
      });
      smOut = document.createElement('output');
      var smLbl = document.createElement('small');
      smLbl.textContent = 'Small Fader (Mon)';
      smCell.appendChild(smFader.el);
      smCell.appendChild(smOut);
      smCell.appendChild(smLbl);

      faderHost.appendChild(lgCell);
      faderHost.appendChild(smCell);
    }

    function fmtVu(db) {
      if (db <= -24) return '−24 VU';
      return (db > 0 ? '+' : '') + db.toFixed(0) + ' VU';
    }

    function render() {
      var rec = {}, mon = {}, idle = {}, chopAt = null;
      var tracking = state.mode === 'tracking';
      $('rs-chop-row').hidden = !tracking;

      if ($('rs-lg-fader-sub')) $('rs-lg-fader-sub').textContent = (state.largeFader > 0 ? '+' : '') + state.largeFader + ' dB';
      if ($('rs-sm-fader-sub')) $('rs-sm-fader-sub').textContent = (state.smallFader > 0 ? '+' : '') + state.smallFader + ' dB';
      if ($('rs-proc-sub')) $('rs-proc-sub').textContent = state.eqOn ? 'EQ + Comp IN' : 'bypassed';
      if (lgOut) lgOut.textContent = (state.largeFader > 0 ? '+' : '') + state.largeFader + ' dB';
      if (smOut) smOut.textContent = (state.smallFader > 0 ? '+' : '') + state.smallFader + ' dB';

      var dawDb, roomDb;
      var eqBoost = state.eqOn ? 2 : 0;

      if (tracking) {
        $('rs-input-label').textContent = 'Mic in';
        $('rs-out-label').textContent = state.chop === 'efx' ? 'FX send → CHOP' : 'CHOP → DAW in';
        $('rs-out-sub').textContent = 'channel output';
        $('rs-ret-label').textContent = 'DAW return';
        $('rs-daw-sub').textContent = 'records the CHOP, plays back for input monitoring';
        rec.input = rec.out = true;
        if (state.chop !== 'input') rec.process = true;
        if (state.chop === 'post' || state.chop === 'efx') rec.fader = true;
        chopAt = { input: 'input', pre: 'process', post: 'fader', efx: 'out' }[state.chop];
        mon.ret = mon.small = mon.bus = mon.room = true;
        readout.innerHTML = '<strong>Tracking:</strong> Channel path (red) feeds the recorder; Monitor path (blue) feeds your speakers. ' + CHOP_TEXT[state.chop];

        if (state.chop === 'input') dawDb = -2;
        else if (state.chop === 'pre') dawDb = -2 + eqBoost;
        else if (state.chop === 'post') dawDb = -2 + eqBoost + state.largeFader;
        else dawDb = -4 + eqBoost + state.largeFader;
        roomDb = -2 + state.smallFader;
      } else {
        $('rs-input-label').textContent = 'DAW playback';
        $('rs-out-label').textContent = '→ Mix bus';
        $('rs-out-sub').textContent = 'routing';
        $('rs-ret-label').textContent = 'Free: FX returns';
        $('rs-daw-sub').textContent = 'plays every track out, records the stereo print';
        mon.input = mon.process = mon.fader = mon.out = true;
        rec.bus = mon.bus = mon.room = true;
        idle.ret = idle.small = true;
        readout.innerHTML = '<strong>Mixdown:</strong> DAW tracks return into the main Channel path (large faders, EQ, dynamics) and sum into the stereo Mix Bus for printing. The small Monitor fader stays free for FX returns.';

        dawDb = -2 + eqBoost + state.largeFader;
        roomDb = dawDb;
      }

      setVuNeedle($('rs-vu-daw'), dawDb);
      setVuNeedle($('rs-vu-room'), roomDb);
      if ($('rs-vu-daw-db')) $('rs-vu-daw-db').textContent = fmtVu(dawDb);
      if ($('rs-vu-room-db')) $('rs-vu-room-db').textContent = fmtVu(roomDb);

      Object.keys(nodes).forEach(function (k) {
        var n = nodes[k];
        n.classList.toggle('rec', !!rec[k]);
        n.classList.toggle('mon', !!mon[k]);
        n.classList.toggle('idle', !!idle[k]);
        n.classList.toggle('chop', k === chopAt);
      });
    }

    modeBtns.forEach(function (b) { b.addEventListener('click', function () { state.mode = b.dataset.rsMode; press(modeBtns, b); render(); }); });
    chopBtns.forEach(function (b) { b.addEventListener('click', function () { state.chop = b.dataset.rsChop; press(chopBtns, b); render(); }); });
    if (eqBtn) {
      eqBtn.addEventListener('click', function () {
        state.eqOn = !state.eqOn;
        eqBtn.setAttribute('aria-pressed', String(state.eqOn));
        eqBtn.textContent = state.eqOn ? 'EQ / COMP IN' : 'EQ / COMP BYPASS';
        render();
      });
    }
    render();
  }());

  /* ── 2. Solo modes + Vertical Analog Strips + Dual Meter Bridge ─────────── */
  (function soloModes() {
    var strips = $('rs-strips');
    if (!strips) return;
    var mode = 'SIP';
    var listenBus = 'room';
    var soloAudioOn = false;
    var soloAudioGraph = null;
    var vuLoop = null;

    var channels = [
      { ch: 'CH 01', name: 'Kick', fader: -6 },
      { ch: 'CH 02', name: 'Bass', fader: -9 },
      { ch: 'CH 03', name: 'Guitar', fader: -12 },
      { ch: 'CH 04', name: 'Vocal', fader: -4, solo: true },
      { ch: 'FX RTN', name: 'Reverb', fader: -16, ret: true }
    ];
    var modeBtns = all('[data-solo-mode]');
    var hearBtn = $('rs-solo-audio');
    var busRoomBtn = $('rs-solo-hear-room');
    var busPrintBtn = $('rs-solo-hear-print');
    var printWarn = $('rs-print-warn');

    channels.forEach(function (c, i) {
      var d = document.createElement('div');
      d.className = 'rs-strip';

      var head = document.createElement('div');
      head.className = 'rs-strip-head';
      head.innerHTML = '<span>' + c.ch + '</span><i class="rs-strip-led" aria-hidden="true"></i>';
      var led = head.querySelector('.rs-strip-led');

      var out = document.createElement('output');
      out.textContent = c.fader + ' dB';

      var fader = createAnalogFader({
        label: c.name + ' fader level',
        min: -30, max: 0, step: 1, value: c.fader, defaultValue: c.fader, unityAt: 0,
        gold: !!c.ret,
        format: function (v) { return v + ' dB'; },
        onChange: function (v) {
          c.fader = v;
          out.textContent = v + ' dB';
          render();
        }
      });

      var scribble = document.createElement('span');
      scribble.className = 'rs-scribble';
      scribble.textContent = c.name;

      var btnsWrap = document.createElement('div');
      btnsWrap.className = 'rs-strip-btns';
      btnsWrap.innerHTML =
        '<button type="button" class="solo" data-k="solo" aria-pressed="false">SOLO</button>' +
        '<button type="button" class="mute" data-k="mute" aria-pressed="false">MUTE</button>' +
        (c.ret ? '<button type="button" class="iso" data-k="isolate" aria-pressed="false">SOLO ISO</button>' : '');

      all('button', btnsWrap).forEach(function (b) {
        b.setAttribute('aria-label', b.textContent + ' ' + c.name);
        b.setAttribute('aria-pressed', String(!!c[b.dataset.k]));
        b.addEventListener('click', function () {
          c[b.dataset.k] = !c[b.dataset.k];
          b.setAttribute('aria-pressed', String(c[b.dataset.k]));
          render();
        });
      });

      d.appendChild(head);
      d.appendChild(out);
      d.appendChild(fader.el);
      d.appendChild(scribble);
      d.appendChild(btnsWrap);
      strips.appendChild(d);
      c.index = i;
      c._led = led;
    });

    function ensureSoloAudio() {
      var ctx = ensureAudio();
      if (soloAudioGraph || !stems) return;
      var conv = ctx.createConvolver();
      conv.buffer = Synth.createRoomIR(ctx, { rt60: 1.45, preDelayMs: 14, damping: 0.45 });
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.ratio.value = 10;
      var master = ctx.createGain();
      master.gain.value = 0;

      var printAnalyser = ctx.createAnalyser();
      printAnalyser.fftSize = 256;
      var roomAnalyser = ctx.createAnalyser();
      roomAnalyser.fftSize = 256;

      limiter.connect(master).connect(ctx.destination);

      var kickSrc = ctx.createBufferSource();
      kickSrc.buffer = stems.kick;
      kickSrc.loop = true;
      var bassSrc = ctx.createBufferSource();
      bassSrc.buffer = createBassLoopBuffer(ctx, 2.4);
      bassSrc.loop = true;
      var gtrSrc = ctx.createBufferSource();
      gtrSrc.buffer = stems.guitar;
      gtrSrc.loop = true;
      var voxSrc = ctx.createBufferSource();
      voxSrc.buffer = stems.vocal;
      voxSrc.loop = true;

      var printGains = channels.map(function () {
        var g = ctx.createGain();
        g.gain.value = 0;
        g.connect(printAnalyser);
        return g;
      });
      var roomGains = channels.map(function () {
        var g = ctx.createGain();
        g.gain.value = 0;
        g.connect(roomAnalyser);
        return g;
      });

      var monPrint = ctx.createGain();
      var monRoom = ctx.createGain();
      printAnalyser.connect(monPrint).connect(limiter);
      roomAnalyser.connect(monRoom).connect(limiter);

      var sources = [kickSrc, bassSrc, gtrSrc, voxSrc, conv];
      voxSrc.connect(conv);
      sources.forEach(function (src, idx) {
        src.connect(printGains[idx]);
        src.connect(roomGains[idx]);
      });

      kickSrc.start();
      bassSrc.start();
      gtrSrc.start();
      voxSrc.start();

      soloAudioGraph = {
        printGains: printGains,
        roomGains: roomGains,
        monPrint: monPrint,
        monRoom: monRoom,
        printAnalyser: printAnalyser,
        roomAnalyser: roomAnalyser,
        buf: new Float32Array(128),
        master: master
      };
    }

    function readAnalyserDb(analyser, buf) {
      analyser.getFloatTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      var rms = Math.sqrt(sum / buf.length);
      return rms > 0.0005 ? 20 * Math.log10(rms) + 8 : -Infinity;
    }

    function startVuLoop() {
      if (vuLoop || !window.SimKit || !soloAudioGraph) return;
      vuLoop = window.SimKit.loop(function () {
        if (!soloAudioOn || !soloAudioGraph) return;
        setVuNeedle($('rs-vu-print'), readAnalyserDb(soloAudioGraph.printAnalyser, soloAudioGraph.buf));
        setVuNeedle($('rs-vu-ctrl'), readAnalyserDb(soloAudioGraph.roomAnalyser, soloAudioGraph.buf));
      });
      vuLoop.start();
    }

    function stopSoloAudio() {
      soloAudioOn = false;
      if (vuLoop) { vuLoop.stop(); vuLoop = null; }
      if (hearBtn) {
        hearBtn.setAttribute('aria-pressed', 'false');
        hearBtn.textContent = '🔊 Listen Live';
      }
      if (soloAudioGraph && actx) {
        Synth.smooth(soloAudioGraph.master.gain, 0, actx, 0.02);
      }
      clearAudio('solo');
      render();
    }
    stopHandlers.solo = stopSoloAudio;

    function updateSoloAudio(res) {
      if (!soloAudioGraph || !actx) return;
      Synth.smooth(soloAudioGraph.master.gain, soloAudioOn ? 0.42 : 0, actx, 0.02);
      if (!soloAudioOn) return;
      Synth.smooth(soloAudioGraph.monPrint.gain, listenBus === 'print' ? 1 : 0, actx, 0.02);
      Synth.smooth(soloAudioGraph.monRoom.gain, listenBus === 'room' ? 1 : 0, actx, 0.02);
      for (var i = 0; i < channels.length; i++) {
        var pDb = res.mixBus[i].level;
        var rDb = res.controlRoom[i].level;
        Synth.smooth(soloAudioGraph.printGains[i].gain, pDb === -Infinity ? 0 : dbToLin(pDb), actx, 0.02);
        Synth.smooth(soloAudioGraph.roomGains[i].gain, rDb === -Infinity ? 0 : dbToLin(rDb), actx, 0.02);
      }
    }

    function sumBusDb(list) {
      var energy = 0;
      list.forEach(function (m) {
        if (m.level !== -Infinity) energy += Math.pow(dbToLin(m.level), 2);
      });
      return energy > 0 ? 10 * Math.log10(energy) + 3 : -Infinity;
    }

    function meters(host, list) {
      host.innerHTML = '';
      list.forEach(function (m) {
        var row = document.createElement('div');
        var on = m.level !== -Infinity;
        row.className = 'rs-meter' + (on ? '' : ' off');
        var pct = on ? Math.max(4, Math.min(100, (m.level + 30) / 30 * 100)) : 0;
        row.innerHTML = '<span>' + m.name + '</span><div class="rs-meter-track"><div class="rs-meter-fill" style="width:' + pct + '%"></div></div><output>' + fmtDb(m.level) + '</output>';
        host.appendChild(row);
      });
    }

    function render() {
      var r = S.solo(channels, mode);
      meters($('rs-bus'), r.mixBus);
      meters($('rs-room'), r.controlRoom);
      updateSoloAudio(r);

      channels.forEach(function (c, i) {
        if (c._led) c._led.classList.toggle('lit', r.mixBus[i].level !== -Infinity);
      });

      if (printWarn) printWarn.hidden = !r.printChanged;
      if (!soloAudioOn) {
        setVuNeedle($('rs-vu-print'), sumBusDb(r.mixBus));
        setVuNeedle($('rs-vu-ctrl'), sumBusDb(r.controlRoom));
      }

      var out = $('rs-solo-readout');
      var reverb = channels[4];
      var liveInPrint = r.mixBus.filter(function (m) { return m.level !== -Infinity; }).map(function (m) { return m.name; });
      var liveInRoom = r.controlRoom.filter(function (m) { return m.level !== -Infinity; }).map(function (m) { return m.name; });
      var msg;

      if (!r.anySolo) {
        msg = liveInPrint.length
          ? 'Nothing soloed: speakers and the print bus receive the full unmuted mix.'
          : 'All channels are muted — both print bus and control room are silent.';
        out.className = 'te-readout rs-readout-compact' + (liveInPrint.length ? '' : ' bad');
      } else if (mode === 'SIP') {
        if (!liveInPrint.length) {
          msg = '<strong>Destructive mute + SIP silence:</strong> Your soloed channel(s) are muted, so SIP muted everything else and left <em>both the print bus and control room completely silent</em>!';
        } else {
          msg = '<strong>Destructive (SIP):</strong> Other channels are cut on the mix bus itself, so a recording print only captures <strong>' + liveInPrint.join(' + ') + '</strong>. ';
          msg += (reverb.solo || reverb.isolate) && !reverb.mute
            ? 'Reverb return survives because it is ' + (reverb.isolate ? 'SOLO ISO.' : 'soloed too.')
            : 'Notice the reverb died too — press <strong>SOLO ISO</strong> on Reverb to keep the tail.';
        }
        out.className = 'te-readout rs-readout-compact bad';
      } else {
        if (!liveInRoom.length) {
          msg = '<strong>Non-destructive (' + mode + '):</strong> Mix bus print is untouched (' + liveInPrint.length + ' channels live), while your soloed channel is currently muted in AFL.';
        } else {
          msg = '<strong>Non-destructive (' + mode + '):</strong> The print mix bus stays intact while the control room switches to <strong>' + liveInRoom.join(' + ') + '</strong>' +
            (mode === 'PFL' ? ' (<em>pre-fader &amp; pre-mute</em>, at unity level).' : ' (<em>post-fader</em>, respecting level &amp; mute).');
        }
        out.className = 'te-readout rs-readout-compact good';
      }
      out.innerHTML = msg;
    }

    modeBtns.forEach(function (b) { b.addEventListener('click', function () { mode = b.dataset.soloMode; press(modeBtns, b); render(); }); });
    if (busRoomBtn && busPrintBtn) {
      busRoomBtn.addEventListener('click', function () { listenBus = 'room'; press([busRoomBtn, busPrintBtn], busRoomBtn); render(); });
      busPrintBtn.addEventListener('click', function () { listenBus = 'print'; press([busRoomBtn, busPrintBtn], busPrintBtn); render(); });
    }
    if (hearBtn) {
      hearBtn.addEventListener('click', function () {
        if (!soloAudioOn) {
          ensureSoloAudio();
          soloAudioOn = true;
          hearBtn.setAttribute('aria-pressed', 'true');
          hearBtn.textContent = '🔇 Stop Mix';
          announceAudio('solo', 'SOLO BUS');
          startVuLoop();
          render();
        } else {
          stopSoloAudio();
        }
      });
    }
    render();
  }());

  /* ── 3. 1U TT Patchbay Normals ─────────────────────────────────────────── */
  (function patchPoint() {
    var why = $('pb-why');
    if (!why) return;
    var state = { normal: 'half', top: false, bottom: false };
    var normBtns = all('[data-pb-normal]');
    var plugBtns = all('[data-pb-plug]');
    var presetBtns = all('[data-pb-preset]');
    var topHit = $('pb-jack-top-btn');
    var botHit = $('pb-jack-bot-btn');
    function cls(el, name, on) { if (el) el.classList.toggle(name, !!on); }

    function syncButtons() {
      normBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pbNormal === state.normal)); });
      plugBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(!!state[b.dataset.pbPlug])); });
    }

    function render() {
      syncButtons();
      var r = S.patchbay(state.normal, state);
      cls($('pb-jack-top'), 'plugged', r.top);
      cls($('pb-jack-bot'), 'plugged', r.bottom);
      cls($('pb-plug-top'), 'show', r.top);
      cls($('pb-plug-bot'), 'show', r.bottom);

      var norm = $('pb-w-norm');
      cls(norm, 'on', r.linkIntact);
      cls(norm, 'broken', state.normal === 'none' || !r.linkIntact);
      $('pb-norm-t').textContent = state.normal === 'none' ? 'no normal' : r.linkIntact ? 'normal' : 'broken';
      var top = $('pb-cord-top'), bot = $('pb-cord-bot');
      cls(top, 'in', r.top); cls(top, 'on', r.top);
      cls(bot, 'in', r.bottom); cls(bot, 'alt', r.bottom);
      cls($('pb-ext-top'), 'show', r.top);
      cls($('pb-ext-bot'), 'show', r.bottom);
      ['pb-ext-top-t', 'pb-ext-bot-t'].forEach(function (id, i) {
        var t = $(id); if (t) t.style.opacity = (i ? r.bottom : r.top) ? 1 : 0;
      });
      var outLabel = document.querySelector('#pb-ext-bot-t + text');
      if (outLabel) outLabel.style.opacity = r.bottom ? 1 : 0;

      var dst = $('pb-w-dst');
      cls(dst, 'on', r.destination === 'source');
      cls(dst, 'alt', r.destination === 'patch');

      var dstLed = $('pb-led-dst');
      if (dstLed) {
        dstLed.classList.toggle('on', r.destination !== 'silence');
        dstLed.classList.toggle('warn', r.destination === 'silence');
      }

      $('pb-dest').textContent = { source: 'The preamp', patch: 'Compressor out', silence: 'Silence' }[r.destination];
      $('pb-link').textContent = state.normal === 'none' ? 'None' : r.linkIntact ? 'Intact' : 'Broken';
      $('pb-cord').textContent = r.top ? (r.split ? 'Preamp (split)' : 'Preamp (only)') : '—';
      why.textContent = r.why;
      why.className = 'te-readout rs-readout-compact ' + (r.destination === 'silence' && (r.top || state.normal === 'none') ? 'bad' : r.split ? 'good' : '');
    }

    function togglePlug(k) {
      state[k] = !state[k];
      render();
    }

    normBtns.forEach(function (b) { b.addEventListener('click', function () { state.normal = b.dataset.pbNormal; render(); }); });
    plugBtns.forEach(function (b) { b.addEventListener('click', function () { togglePlug(b.dataset.pbPlug); }); });

    [topHit, botHit].forEach(function (el, idx) {
      if (!el) return;
      var k = idx === 0 ? 'top' : 'bottom';
      el.addEventListener('click', function () { togglePlug(k); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePlug(k); }
      });
    });

    presetBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.pbPreset;
        if (p === 'normal') state = { normal: 'half', top: false, bottom: false };
        else if (p === 'split') state = { normal: 'half', top: true, bottom: false };
        else state = { normal: 'half', top: true, bottom: true };
        render();
      });
    });

    render();
  }());

  /* ── 4. HearBack Personal Cue Mixer ─────────────────────────────────────── */
  (function hearBackMixer() {
    var voxSlider = $('hb-cue-vox');
    if (!voxSlider) return;
    var fohFader = $('hb-foh-fader');
    var clickSlider = $('hb-cue-click');
    var masterSlider = $('hb-cue-master');
    var modeBtns = all('[data-hb-mode]');
    var hearBtn = $('hb-audio-btn');
    var readout = $('hb-readout');

    var cueMode = 'pre';
    var hbOn = false;
    var hbGraph = null;

    var fohHost = $('hb-foh-fader-host');
    if (fohHost) {
      var fohCtl = createAnalogFader({
        label: 'Engineer control-room vocal fader',
        min: -24, max: 6, step: 1, value: Number(fohFader.value), defaultValue: 0, unityAt: 0,
        inputEl: fohFader,
        format: function (v) { return v + ' dB'; },
        onChange: render
      });
      fohHost.appendChild(fohCtl.el);
    }

    var knobSpecs = [
      { host: 'hb-vox-knob-host', input: voxSlider, label: 'Singer HearBack vocal knob', def: 75, variant: 'cyan' },
      { host: 'hb-click-knob-host', input: clickSlider, label: 'Singer HearBack click knob', def: 40, variant: 'cyan' },
      { host: 'hb-master-knob-host', input: masterSlider, label: 'Singer HearBack master volume', def: 70, variant: 'red' }
    ];
    knobSpecs.forEach(function (spec) {
      var host = $(spec.host);
      if (!host) return;
      var k = createAnalogKnob({
        label: spec.label,
        min: 0, max: 100, step: 5, value: Number(spec.input.value), defaultValue: spec.def,
        variant: spec.variant,
        inputEl: spec.input,
        format: function (v) { return v + '%'; },
        onChange: render
      });
      host.appendChild(k.el);
    });

    function ensureHbAudio() {
      var ctx = ensureAudio();
      if (hbGraph || !stems) return;
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 12;
      var master = ctx.createGain();
      master.gain.value = 0;
      limiter.connect(master).connect(ctx.destination);

      var voxSrc = ctx.createBufferSource();
      voxSrc.buffer = stems.vocal;
      voxSrc.loop = true;
      var bandSrc = ctx.createBufferSource();
      bandSrc.buffer = stems.keys;
      bandSrc.loop = true;

      var clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2.4), ctx.sampleRate);
      var cd = clickBuf.getChannelData(0);
      for (var beat = 0; beat < 4; beat++) {
        var offset = Math.floor(beat * 0.6 * ctx.sampleRate);
        var freq = beat === 0 ? 1560 : 1040;
        for (var j = 0; j < Math.floor(0.03 * ctx.sampleRate) && offset + j < cd.length; j++) {
          var t = j / ctx.sampleRate;
          cd[offset + j] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 140) * 0.65;
        }
      }
      var clickSrc = ctx.createBufferSource();
      clickSrc.buffer = clickBuf;
      clickSrc.loop = true;

      var gv = ctx.createGain();
      var gb = ctx.createGain();
      var gc = ctx.createGain();
      voxSrc.connect(gv).connect(limiter);
      bandSrc.connect(gb).connect(limiter);
      clickSrc.connect(gc).connect(limiter);

      voxSrc.start();
      bandSrc.start();
      clickSrc.start();
      hbGraph = { gv: gv, gb: gb, gc: gc, master: master };
    }

    function stopHbAudio() {
      hbOn = false;
      if (hearBtn) {
        hearBtn.setAttribute('aria-pressed', 'false');
        hearBtn.textContent = '🔊 Hear Singer’s Headphones';
      }
      if (hbGraph && actx) {
        Synth.smooth(hbGraph.master.gain, 0, actx, 0.02);
      }
      clearAudio('hearback');
      render();
    }
    stopHandlers.hearback = stopHbAudio;

    function render() {
      var fohDb = Number(fohFader.value);
      var voxCuePct = Number(voxSlider.value);
      var clickPct = Number(clickSlider.value);
      var masterPct = Number(masterSlider.value);

      $('hb-foh-out').textContent = (fohDb > 0 ? '+' : '') + fohDb + ' dB';
      $('hb-cue-vox-out').textContent = voxCuePct + '%';
      $('hb-cue-click-out').textContent = clickPct + '%';
      $('hb-cue-master-out').textContent = masterPct + '%';

      var fohScale = cueMode === 'post' ? dbToLin(fohDb) : 1;
      var effectiveVoxPct = Math.round(voxCuePct * fohScale);

      var sendMeter = $('hb-send-meter');
      var sendLbl = $('hb-send-lbl');
      var cansMeter = $('hb-cans-meter');
      if (sendMeter) sendMeter.style.height = clamp(Math.round(78 * fohScale), 3, 100) + '%';
      if (sendLbl) sendLbl.textContent = cueMode === 'pre' ? 'Pre-fader (steady)' : Math.round(fohScale * 100) + '% send';
      if (cansMeter) cansMeter.style.width = clamp(Math.round((effectiveVoxPct * 0.65 + clickPct * 0.35) * (masterPct / 100)), 0, 100) + '%';

      if (cueMode === 'pre') {
        readout.className = 'te-readout rs-readout-compact good';
        readout.innerHTML = '<strong>PRE-FADER cue active:</strong> Your control-room vocal fader sits at <strong>' + fohDb + ' dB</strong>, while the singer’s HearBack holds steady at <strong>' + voxCuePct + '%</strong>. Pull your fader up or down — their cans never budge.';
      } else {
        readout.className = 'te-readout rs-readout-compact' + (fohDb < -6 ? ' bad' : '');
        readout.innerHTML = '<strong>POST-FADER mistake:</strong> Pulling your vocal fader to <strong>' + fohDb + ' dB</strong> drags the singer’s own voice down to <strong>' + effectiveVoxPct + '%</strong> in her headphones — the classic cause of “I can’t hear myself!”';
      }

      if (hbGraph && actx) {
        Synth.smooth(hbGraph.master.gain, hbOn ? (masterPct / 100) * 0.45 : 0, actx, 0.02);
        Synth.smooth(hbGraph.gv.gain, (voxCuePct / 100) * fohScale, actx, 0.02);
        Synth.smooth(hbGraph.gb.gain, 0.45, actx, 0.02);
        Synth.smooth(hbGraph.gc.gain, (clickPct / 100) * 0.55, actx, 0.02);
      }
    }

    modeBtns.forEach(function (b) { b.addEventListener('click', function () { cueMode = b.dataset.hbMode; press(modeBtns, b); render(); }); });
    [fohFader, voxSlider, clickSlider, masterSlider].forEach(function (el) {
      el.addEventListener('input', render);
      el.addEventListener('change', render);
    });
    if (hearBtn) {
      hearBtn.addEventListener('click', function () {
        if (!hbOn) {
          ensureHbAudio();
          hbOn = true;
          hearBtn.setAttribute('aria-pressed', 'true');
          hearBtn.textContent = '🔇 Stop Headphones';
          announceAudio('hearback', 'HEARBACK CUE');
          render();
        } else {
          stopHbAudio();
        }
      });
    }
    render();
  }());

  /* ── 5. Cue vs. Take Preamp Split & Tape Confidence Recorder ─────────────── */
  (function cuePrint() {
    var send = $('rs-room-send');
    var record = $('rs-track');
    var dry = $('rs-replay');
    var cue = $('rs-cue-replay');
    var status = $('rs-track-status');
    var reels = $('rs-tape-reels');
    var dotDry = $('rs-dot-dry');
    var dotWet = $('rs-dot-wet');
    var knobHost = $('rs-room-knob-host');
    if (!send || !record) return;

    var take = null, playing = null, cueLoop = null, activeAnalyser = null, activeChannel = 1;
    var aBuf = new Float32Array(128);

    if (knobHost) {
      var k = createAnalogKnob({
        label: 'Headphone reverb send',
        min: 0, max: 100, step: 5, value: Number(send.value), defaultValue: 80,
        inputEl: send,
        format: function (v) { return v + '%'; },
        onChange: function (v) { $('rs-room-value').textContent = v + '%'; }
      });
      knobHost.appendChild(k.el);
    }
    send.oninput = function () { $('rs-room-value').textContent = send.value + '%'; };

    function setTransportVisuals(mode) {
      if (reels) reels.classList.toggle('spinning', mode !== 'idle');
      if (dotDry) dotDry.classList.toggle('lit', mode === 'dry');
      if (dotWet) dotWet.classList.toggle('lit', mode === 'wet');
      if (mode === 'idle') {
        setVuNeedle($('rs-vu-dry'), -Infinity);
        setVuNeedle($('rs-vu-wet'), -Infinity);
      }
    }

    function stopCuePrint() {
      if (playing) {
        try { playing.stop(); } catch (e) {}
        playing = null;
      }
      if (cueLoop) { cueLoop.stop(); cueLoop = null; }
      activeAnalyser = null;
      setTransportVisuals('idle');
      clearAudio('cueprint');
    }
    stopHandlers.cueprint = stopCuePrint;

    function play(channel) {
      stopCuePrint();
      var ctx = ensureAudio();
      var buffer = ctx.createBuffer(1, take.length, take.sampleRate);
      buffer.copyToChannel(take.getChannelData(channel), 0);
      playing = ctx.createBufferSource();
      playing.buffer = buffer;
      var volume = ctx.createGain();
      volume.gain.value = 0.45;
      activeAnalyser = ctx.createAnalyser();
      activeAnalyser.fftSize = 256;
      activeChannel = channel;

      playing.connect(volume).connect(activeAnalyser).connect(ctx.destination);
      playing.start();
      announceAudio('cueprint', channel === 0 ? 'DRY TAKE' : 'CUE MIX');
      setTransportVisuals(channel === 0 ? 'dry' : 'wet');

      if (window.SimKit) {
        cueLoop = window.SimKit.loop(function () {
          if (!activeAnalyser) return;
          activeAnalyser.getFloatTimeDomainData(aBuf);
          var sum = 0;
          for (var i = 0; i < aBuf.length; i++) sum += aBuf[i] * aBuf[i];
          var rms = Math.sqrt(sum / aBuf.length);
          var db = rms > 0.0005 ? 20 * Math.log10(rms) + 10 : -Infinity;
          if (activeChannel === 0) {
            setVuNeedle($('rs-vu-dry'), db);
            setVuNeedle($('rs-vu-wet'), -Infinity);
          } else {
            setVuNeedle($('rs-vu-wet'), db);
            setVuNeedle($('rs-vu-dry'), -Infinity);
          }
        });
        cueLoop.start();
      }

      var src = playing;
      src.onended = function () {
        src.disconnect();
        volume.disconnect();
        if (playing === src) stopCuePrint();
      };
    }

    record.onclick = async function () {
      stopCuePrint();
      record.disabled = dry.disabled = cue.disabled = true;
      try {
        var ctx = ensureAudio();
        await ctx.resume();
        var phrase = stems.vocal;
        var offline = new OfflineAudioContext(2, phrase.length + Math.ceil(1.8 * ctx.sampleRate), ctx.sampleRate);
        var source = offline.createBufferSource();
        source.buffer = phrase;
        var room = offline.createConvolver();
        room.buffer = Synth.createRoomIR(offline, { rt60: 1.5 });
        var wet = offline.createGain();
        wet.gain.value = Number(send.value) / 100;
        var split = offline.createChannelMerger(2);
        source.connect(split, 0, 0);
        source.connect(split, 0, 1);
        source.connect(room).connect(wet).connect(split, 0, 1);
        split.connect(offline.destination);
        source.start();
        take = await offline.startRendering();
        play(1);
        status.textContent = 'Listening to the headphone mix. Play the take and compare the tail after the last note.';
      } catch (error) {
        status.textContent = 'Audio could not start. Try recording again.';
      } finally {
        record.disabled = false;
        dry.disabled = cue.disabled = !take;
      }
    };
    dry.onclick = function () { if (take) { play(0); status.textContent = 'Recorder return · dry preamp feed (stops abruptly with no reverb tail).'; } };
    cue.onclick = function () { if (take) { play(1); status.textContent = 'Headphone solo · dry vocal plus cue reverb tail.'; } };
  }());

  /* ── 6. Bit depth / sample rate + Headroom Meter + Quantization Audition ── */
  (function digitalCalc() {
    var bitsSel = $('rs-bits');
    if (!bitsSel) return;
    var rateSel = $('rs-rate'), peak = $('rs-peak');
    var quantBtns = all('[data-quant-bits]');
    var quantTimer = null;
    var quantNode = null;

    function stopQuant() {
      if (quantTimer) { clearTimeout(quantTimer); quantTimer = null; }
      if (quantNode) {
        try { quantNode.stop(); } catch (e) {}
        quantNode = null;
      }
      quantBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      clearAudio('quant');
    }
    stopHandlers.quant = stopQuant;

    function playQuantDemo(demoBits, btn) {
      stopQuant();
      var ctx = ensureAudio();
      if (!stems) return;

      var sr = ctx.sampleRate;
      var dur = 1.8;
      var len = Math.floor(sr * dur);
      var buf = ctx.createBuffer(1, len, sr);
      var out = buf.getChannelData(0);
      var src = stems.keys.getChannelData(0);
      var gain = dbToLin(-24);
      var levels = Math.pow(2, demoBits - 1);
      var fadeSamples = Math.floor(0.04 * sr);

      for (var i = 0; i < len; i++) {
        var x = src[i % src.length] * gain;
        var q = Math.round(x * levels) / levels;
        var boosted = Math.max(-0.9, Math.min(0.9, q / gain * 0.42));
        var env = i < fadeSamples ? i / fadeSamples : (i > len - fadeSamples ? (len - i) / fadeSamples : 1);
        out[i] = boosted * env;
      }

      quantNode = ctx.createBufferSource();
      quantNode.buffer = buf;
      quantNode.connect(ctx.destination);
      quantNode.start();
      btn.setAttribute('aria-pressed', 'true');
      announceAudio('quant', demoBits + '-BIT DEMO');
      quantTimer = setTimeout(stopQuant, 1800);
    }

    quantBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        playQuantDemo(Number(b.dataset.quantBits), b);
      });
    });

    function render() {
      var float = bitsSel.value === '32f';
      var bits = float ? 32 : Number(bitsSel.value);
      var rate = Number(rateSel.value);

      peak.max = float ? '6' : '0';
      if (!float && Number(peak.value) > 0) peak.value = '0';

      var p = Number(peak.value);
      $('rs-peak-out').textContent = (p > 0 ? '+' : '') + p + ' dBFS';
      var d = S.digital(bits, rate, { float: float, peak: p });
      $('rs-dr').textContent = float ? '1,528 dB (float)' : '≈ ' + d.dynamicRange.toFixed(0) + ' dB';
      $('rs-snr').textContent = float ? 'Headroom above 0!' : d.peaksAboveNoise.toFixed(0) + ' dB';
      $('rs-nyq').textContent = (d.nyquist / 1000).toFixed(d.nyquist % 1000 ? 2 : 0) + ' kHz';
      $('rs-size').textContent = d.mbPerMinute.toFixed(1) + ' MB';

      // Update calibrated -144..+6 dBFS headroom meter
      var noiseFloorDb = float ? -144 : -d.dynamicRange;
      var noisePct = clamp((noiseFloorDb + 144) / 150 * 100, float ? 0 : 1.5, 96);
      var peakPct = clamp((p + 144) / 150 * 100, noisePct, 100);
      var clipPct = 96;
      if ($('rs-hr-noise')) $('rs-hr-noise').style.width = noisePct.toFixed(1) + '%';
      if ($('rs-hr-signal')) {
        $('rs-hr-signal').style.left = noisePct.toFixed(1) + '%';
        $('rs-hr-signal').style.width = Math.max(0, Math.min(peakPct, clipPct) - noisePct).toFixed(1) + '%';
      }
      if ($('rs-hr-float')) {
        $('rs-hr-float').style.left = clipPct + '%';
        $('rs-hr-float').style.width = Math.max(0, peakPct - clipPct).toFixed(1) + '%';
      }
      if ($('rs-hr-peak-pin')) $('rs-hr-peak-pin').style.left = 'calc(' + peakPct.toFixed(1) + '% - 1.5px)';

      var o = $('rs-calc-readout');
      var lines = [];
      if (float) {
        lines.push('32-bit float represents exponents dynamically, so peaks at +' + Math.max(0, p) + ' dBFS above 0 dBFS recover cleanly without flattening tops — record stems at 24-bit, process inside 32-bit float.');
      } else if (d.peaksAboveNoise < 85) {
        lines.push('With peaks at ' + p + ' dBFS, quiet notes sit only ' + d.peaksAboveNoise.toFixed(0) + ' dB above quantization noise — leaving generous headroom at 16-bit reveals audible hiss.');
      } else {
        lines.push('Peaks at ' + p + ' dBFS stay ' + d.peaksAboveNoise.toFixed(0) + ' dB above the noise floor — quieter than any vocal booth, giving safe headroom.');
      }
      lines.push('Nyquist sits at ' + (d.nyquist / 1000) + ' kHz (' + (d.filterRoomHz / 1000).toFixed(2).replace(/\.?0+$/, '') + ' kHz transition guard band above 20 kHz).');
      o.innerHTML = lines.join(' ');
      o.className = 'te-readout rs-readout-compact' + (!float && bits === 24 && rate === 48000 ? ' good' : (float && p > 0 ? ' good' : ''));
    }
    [bitsSel, rateSel, peak].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
    render();
  }());

  /* ── 7. Session check + Reset ───────────────────────────────────────────── */
  (function quiz() {
    var qs = all('.rs-q');
    if (!qs.length) return;
    var score = $('rs-score'), resetBtn = $('rs-quiz-reset'), right = 0, done = 0;

    function updateScore() {
      if (!score) return;
      score.textContent = right + ' of ' + done + ' answered correctly' + (done === qs.length ? ' — Session check complete!' : '.');
    }

    qs.forEach(function (q) {
      var why = q.querySelector('.rs-why');
      if (why) q.dataset.rawWhy = why.innerHTML;
      var buttons = all('button[data-choice]', q);
      buttons.forEach(function (b) {
        b.addEventListener('click', function () {
          if (q.dataset.done) return;
          q.dataset.done = '1';
          var ok = b.dataset.choice === q.dataset.answer;
          b.classList.add(ok ? 'right' : 'wrong');
          buttons.forEach(function (o) {
            if (o.dataset.choice === q.dataset.answer) o.classList.add('right');
            o.setAttribute('aria-disabled', 'true');
          });
          if (why) {
            why.hidden = false;
            why.innerHTML = (ok ? '<strong>Right.</strong> ' : '<strong>Not quite.</strong> ') + (q.dataset.rawWhy || '');
          }
          done++;
          if (ok) right++;
          updateScore();
        });
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        right = 0;
        done = 0;
        qs.forEach(function (q) {
          delete q.dataset.done;
          var why = q.querySelector('.rs-why');
          if (why) {
            why.hidden = true;
            if (q.dataset.rawWhy) why.innerHTML = q.dataset.rawWhy;
          }
          all('button[data-choice]', q).forEach(function (b) {
            b.classList.remove('right', 'wrong');
            b.removeAttribute('aria-disabled');
          });
        });
        if (score) score.textContent = 'Select an answer on each studio scenario above.';
      });
    }
  }());
}());
