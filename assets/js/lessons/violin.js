/* violin.js — fretless fingerboard engine: note math, staff range map, interaction, audio */
(function () {
  'use strict';

  var PITCHES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var ROOTS = [
    { label: 'C', pc: 0 }, { label: 'C♯', pc: 1 }, { label: 'D', pc: 2 },
    { label: 'E♭', pc: 3 }, { label: 'E', pc: 4 }, { label: 'F', pc: 5 },
    { label: 'F♯', pc: 6 }, { label: 'G', pc: 7 }, { label: 'A♭', pc: 8 },
    { label: 'A', pc: 9 }, { label: 'B♭', pc: 10 }, { label: 'B', pc: 11 }
  ];
  var LETTER_STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  var LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var NATURAL_PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  /* Standard tuning, perfect 5ths apart, low to high. */
  var STRINGS = [
    { label: 'G', openMidi: 55, hue: 'g' },
    { label: 'D', openMidi: 62, hue: 'd' },
    { label: 'A', openMidi: 69, hue: 'a' },
    { label: 'E', openMidi: 76, hue: 'e' }
  ];

  var FULL_SPAN = 24;   /* two octaves shown per string on the full neck */
  var FIRST_SPAN = 7;   /* first position: open string through 4th finger, a perfect fifth higher */

  var INTERVAL_LABELS = ['R', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'];

  var PATTERNS = [
    { id: 'major', name: 'Major scale', kind: 'Scale', intervals: [0, 2, 4, 5, 7, 9, 11], degrees: [0, 1, 2, 3, 4, 5, 6], labels: ['R', '2', '3', '4', '5', '6', '7'] },
    { id: 'natminor', name: 'Natural minor scale', kind: 'Scale', intervals: [0, 2, 3, 5, 7, 8, 10], degrees: [0, 1, 2, 3, 4, 5, 6], labels: ['R', '2', '♭3', '4', '5', '♭6', '♭7'] },
    { id: 'harmminor', name: 'Harmonic minor scale', kind: 'Scale', intervals: [0, 2, 3, 5, 7, 8, 11], degrees: [0, 1, 2, 3, 4, 5, 6], labels: ['R', '2', '♭3', '4', '5', '♭6', '7'] },
    { id: 'melminor', name: 'Melodic minor scale (classical)', kind: 'Scale', intervals: [0, 2, 3, 5, 7, 9, 11], descendingIntervals: [10, 8, 7, 5, 3, 2, 0], descendingDegrees: [6, 5, 4, 3, 2, 1, 0], descendingLabels: ['♭7', '♭6', '5', '4', '♭3', '2', 'R'], degrees: [0, 1, 2, 3, 4, 5, 6], labels: ['R', '2', '♭3', '4', '5', '6', '7'] },
    { id: 'majtriad', name: 'Major triad', kind: 'Arpeggio', intervals: [0, 4, 7], degrees: [0, 2, 4], labels: ['R', '3', '5'] },
    { id: 'mintriad', name: 'Minor triad', kind: 'Arpeggio', intervals: [0, 3, 7], degrees: [0, 2, 4], labels: ['R', '♭3', '5'] },
    { id: 'dim7', name: 'Diminished 7th chord', kind: 'Arpeggio', intervals: [0, 3, 6, 9], degrees: [0, 2, 4, 6], labels: ['R', '♭3', '♭5', '𝄫7'] },
    { id: 'dom7', name: 'Dominant 7th chord', kind: 'Arpeggio', intervals: [0, 4, 7, 10], degrees: [0, 2, 4, 6], labels: ['R', '3', '5', '♭7'] }
  ];

  function mod12(n) { return ((n % 12) + 12) % 12; }
  function mod2(n) { return ((n % 2) + 2) % 2; }

  /* A real string's speaking length shrinks geometrically as a finger moves toward the
     bridge (each semitone removes a fixed fraction of what's left) — so frets/positions
     compress higher up the neck instead of spacing out evenly like a ruler. */
  function semitoneFrac(n) { return 1 - Math.pow(2, -n / 12); }
  function fracToSemitone(f) { return -12 * (Math.log(1 - f) / Math.LN2); }

  /* First-position finger choice depends on distance from the open string, not scale degree.
     L/H mean a finger is placed a semitone below/above its usual natural-note location. */
  var FIRST_POSITION_FINGERS = ['0', 'L1', '1', 'L2', '2', '3', 'H3', '4'];
  function fingerForOffset(offset) { return FIRST_POSITION_FINGERS[offset] || null; }

  function accidentalFor(delta) {
    if (delta === -2) return '𝄫';
    if (delta === -1) return '♭';
    if (delta === 1) return '♯';
    if (delta === 2) return '𝄪';
    return '';
  }

  function spellPattern(root, pattern) {
    var rootLetterIndex = LETTERS.indexOf(root.label.charAt(0));
    return pattern.intervals.map(function (interval, idx) {
      var letter = LETTERS[(rootLetterIndex + pattern.degrees[idx]) % LETTERS.length];
      var targetPc = mod12(root.pc + interval);
      var delta = mod12(targetPc - NATURAL_PCS[letter]);
      if (delta > 6) delta -= 12;
      return letter + accidentalFor(delta);
    });
  }

  function pcInfo(midi) {
    var pc = mod12(midi);
    var name = PITCHES[pc];
    var letter = name.charAt(0);
    var accidental = name.length > 1 ? '♯' : '';
    return { pc: pc, letter: letter, accidental: accidental };
  }

  function noteName(midi) {
    var info = pcInfo(midi);
    var octave = Math.floor(midi / 12) - 1;
    return info.letter + info.accidental + octave;
  }

  function freqOfMidi(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  function diatonicStep(midi) {
    var info = pcInfo(midi);
    var octave = Math.floor(midi / 12) - 1;
    return octave * 7 + LETTER_STEP[info.letter];
  }

  var ViolinTheory = {
    PITCHES: PITCHES,
    ROOTS: ROOTS,
    STRINGS: STRINGS,
    FULL_SPAN: FULL_SPAN,
    FIRST_SPAN: FIRST_SPAN,
    INTERVAL_LABELS: INTERVAL_LABELS,
    PATTERNS: PATTERNS,
    mod12: mod12,
    pcInfo: pcInfo,
    noteName: noteName,
    freqOfMidi: freqOfMidi,
    diatonicStep: diatonicStep,
    fingerForOffset: fingerForOffset,
    spellPattern: spellPattern
  };
  window.ViolinTheory = ViolinTheory;

  /* ---------------- Audio: sampled solo violin + chamber room + pizzicato shaping ----------------
     Uses the site's recorded solo violin bank (assets/audio/instruments/violin, ~390 KB)
     loaded on the first user gesture through MusicSynth.prepare(), falling back immediately
     to the body-resonant synth voice while samples decode or offline. Dragging along a string
     glides the held voice rather than restarting it, so a slide sounds like a slide. */

  var Audio = (function () {
    var master = null, arcoBus = null, pizzBus = null, muted = false, LEVEL = 0.82, bowStyle = 'arco';
    var voices = {}; /* stringLabel -> MusicSynth voice */
    var warmPromise = null, warmed = false;
    var VIOLIN_ROOTS = [57, 60, 67, 72, 79, 84, 91, 96];
    var PLUCK_ROOTS = [57, 64, 69, 76, 82];

    /* Deterministic small chamber impulse (early reflections + darkened tail), matching jam-sound.js. */
    function chamberImpulse(c) {
      var seconds = 0.95, rate = c.sampleRate, length = Math.max(1, Math.ceil(rate * seconds));
      var early = [0.008, 0.015, 0.024, 0.036], dark = 0.52, seed = 41923;
      function rand() { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; }
      var buf = c.createBuffer(2, length, rate);
      for (var side = 0; side < 2; side++) {
        var out = buf.getChannelData(side), low = 0;
        for (var i = Math.floor(early[0] * rate); i < length; i++) {
          var t = i / rate, keep = Math.min(0.97, dark * (0.35 + t / seconds));
          low = low * keep + rand() * (1 - keep);
          out[i] = low * Math.exp(-6.9 * t / seconds) / Math.sqrt((1 - keep) / (1 + keep));
        }
        early.forEach(function (et, n) {
          var idx = Math.min(length - 1, Math.floor((et + side * 0.0014 * (n + 1)) * rate));
          out[idx] += (n % 2 ? -1 : 1) * 1.9 / (n + 1);
        });
      }
      return buf;
    }

    function warm() {
      var K = window.AudioKit, S = window.MusicSynth;
      var c = K && K.peek ? K.peek() : null;
      if (!c || !S || !S.prepare || warmPromise) return warmPromise;
      warmPromise = Promise.resolve(S.prepare(c, [
        { instrument: 'violin', pitches: VIOLIN_ROOTS },
        { instrument: 'pluck', pitches: PLUCK_ROOTS }
      ])).catch(function () { return null; }).then(function () { warmed = true; });
      return warmPromise;
    }

    function ensureBuses() {
      var K = window.AudioKit;
      if (master) return master;
      if (!K || !window.MusicSynth || !K.context()) return null;
      var c = K.context();
      master = c.createGain();
      master.gain.value = muted ? 0 : LEVEL;
      master.connect(K.output());

      /* Shared warm chamber send (skipped under 200 Hz so low G-string notes stay clear). */
      if (c.createConvolver) {
        var send = c.createBiquadFilter(), room = c.createConvolver(), wet = c.createGain();
        send.type = 'highpass'; send.frequency.value = 200; send.Q.value = 0.7;
        room.buffer = chamberImpulse(c);
        wet.gain.value = 0.16;
        master.connect(send); send.connect(room); room.connect(wet); wet.connect(K.output());
      }

      /* Arco bus: light rumble cut to keep bowed notes focused. */
      arcoBus = c.createBiquadFilter();
      arcoBus.type = 'highpass'; arcoBus.frequency.value = 150; arcoBus.Q.value = 0.7;
      arcoBus.connect(master);

      /* Pizzicato bus: shapes plucked strings toward a wooden violin body instead of acoustic guitar. */
      var pHp = c.createBiquadFilter(), pBody = c.createBiquadFilter(), pLp = c.createBiquadFilter(), pGain = c.createGain();
      pHp.type = 'highpass'; pHp.frequency.value = 185; pHp.Q.value = 0.7;
      pBody.type = 'peaking'; pBody.frequency.value = 520; pBody.gain.value = 2.5; pBody.Q.value = 1.1;
      pLp.type = 'lowpass'; pLp.frequency.value = 2650; pLp.Q.value = 0.65;
      pGain.gain.value = 1.08;
      pHp.connect(pBody); pBody.connect(pLp); pLp.connect(pGain); pGain.connect(master);
      pizzBus = pHp;

      warm();
      return master;
    }

    function ready(fn) {
      if (!ensureBuses() || !warmPromise || warmed) { fn(); return; }
      warmPromise.then(fn);
    }

    function setMuted(v) {
      muted = v;
      if (master) master.gain.setTargetAtTime(muted ? 0 : LEVEL, window.AudioKit.now(), 0.02);
    }

    function setBowStyle(style) {
      bowStyle = style === 'pizz' ? 'pizz' : 'arco';
      if (bowStyle === 'pizz') {
        Object.keys(voices).forEach(function (l) { stop(l, true); });
      }
    }

    function getBowStyle() { return bowStyle; }

    function play(freq, duration, opts) {
      if (!ensureBuses()) return null;
      opts = opts || {};
      var isPizz = bowStyle === 'pizz';
      var inst = isPizz ? 'pluck' : 'violin';
      var dest = isPizz ? pizzBus : arcoBus;
      var dur = isPizz ? Math.min(0.45, Math.max(0.24, duration || 0.36)) : duration;
      var vel = opts.velocity != null ? opts.velocity : (isPizz ? 0.76 : 0.72);
      var settings = isPizz
        ? { attack: 0.004, release: 0.18, scoreExpression: true }
        : { attack: opts.attack != null ? opts.attack : 0.018, release: opts.release != null ? opts.release : 0.22, scoreExpression: true };
      return window.AudioKit.note({ instrument: inst, hz: freq, velocity: vel, duration: dur, delay: opts.delay || 0, settings: settings, destination: dest });
    }

    function start(label, freq) {
      try {
        stop(label, true);
        if (bowStyle === 'pizz') {
          play(freq, 0.42);
          return;
        }
        var v = play(freq, null, { attack: 0.026, release: 0.26 });
        if (v) voices[label] = v;
      } catch (e) { /* audio is a bonus feature; ignore failures */ }
    }

    function update(label, freq) {
      var v = voices[label];
      if (v) v.glide(window.AudioKit.hzToMidi(freq), window.AudioKit.now(), 0.018);
    }

    function stop(label, immediate) {
      var v = voices[label];
      if (!v) return;
      delete voices[label];
      try {
        var now = window.AudioKit.now();
        if (immediate) v.kill(now); else v.release(now);
      } catch (e) { /* ignore */ }
    }

    function blip(freq, ms, opts) {
      try {
        opts = opts || {};
        var isPizz = bowStyle === 'pizz';
        var dur = isPizz ? Math.min(0.45, Math.max(0.24, ms / 1000)) : Math.max(0.08, ms / 1000 - 0.04);
        var vel = opts.velocity != null ? opts.velocity : ((isPizz ? 0.75 : 0.7) * (0.96 + Math.random() * 0.08));
        play(freq, dur, { velocity: vel, delay: opts.delay || 0 });
      } catch (e) { /* ignore */ }
    }

    return { start: start, update: update, stop: stop, blip: blip, ready: ready, warm: warm, setMuted: setMuted, setBowStyle: setBowStyle, getBowStyle: getBowStyle };
  })();

  /* ---------------- Fingerboard widget (percentage-based: always fills its container) ---------------- */

  function FingerboardWidget(root) {
    this.root = root;
    this.span = FIRST_SPAN;
    this.showNames = true;
    this.showTapes = true;
    this.highlight = null; /* {rootPC, pattern} */
    this.played = {}; /* label -> semitone (integer) or undefined */
    this.dragging = null;
    this.stepLabel = null; /* which string the playback cursor is currently on */
    this.stepOffset = null;
    this.build();
  }

  FingerboardWidget.prototype.build = function () {
    var self = this;
    this.root.innerHTML = '';
    this.root.className = (this.root.className || '') + ' vln-lanes';
    this.laneEls = {};

    STRINGS.forEach(function (str) {
      var lane = document.createElement('div');
      lane.className = 'vln-lane vln-hue-' + str.hue;

      var head = document.createElement('button');
      head.type = 'button';
      head.className = 'vln-open-btn';
      head.innerHTML = '<span class="vln-open-name">' + noteName(str.openMidi) + '</span><span class="vln-open-str">' + str.label + '</span><span class="vln-open-hz">' + freqOfMidi(str.openMidi).toFixed(1) + ' Hz</span>';
      head.addEventListener('click', function () {
        self.setPlayed(str.label, 0);
        Audio.blip(freqOfMidi(str.openMidi), 550);
      });
      head.classList.add('vln-hue-' + str.hue);
      document.getElementById('vlnOpenStrings').appendChild(head);

      var track = document.createElement('div');
      track.className = 'vln-track';
      track.setAttribute('data-string', str.label);
      track.tabIndex = 0;
      track.setAttribute('role', 'slider');
      track.setAttribute('aria-label', str.label + ' string pitch — arrow keys move by semitone, Home for open string');
      track.setAttribute('aria-valuemin', '0');
      lane.appendChild(track);

      self.attachDrag(track, str);
      self.attachKeys(track, str);

      this.root.appendChild(lane);
      this.laneEls[str.label] = { lane: lane, track: track };
    }, this);

    this.render();
  };

  FingerboardWidget.prototype.setSpan = function (span) {
    var self = this;
    Object.keys(this.played).forEach(function (l) { Audio.stop(l, true); });
    this.span = span;
    this.played = {};
    this.render();
    if (this.onChange) this.onChange();
  };

  FingerboardWidget.prototype.setShowNames = function (v) { this.showNames = v; this.render(); };

  FingerboardWidget.prototype.setShowTapes = function (v) {
    this.showTapes = v;
    this.root.classList.toggle('no-tapes', !v);
    this.render();
  };

  FingerboardWidget.prototype.setHighlight = function (h) { this.highlight = h; this.render(); };

  FingerboardWidget.prototype.setPlayed = function (label, semitone) {
    this.lastPlayed = label;
    this.played[label] = semitone;
    this.render();
    if (this.onChange) this.onChange();
  };

  FingerboardWidget.prototype.playAll = function () {
    var self = this;
    var active = [];
    STRINGS.forEach(function (str) {
      var s = self.played[str.label];
      if (s !== undefined) active.push(freqOfMidi(str.openMidi + s));
    });
    if (!active.length) return;
    var vel = active.length > 2 ? 0.56 : active.length === 2 ? 0.64 : 0.72;
    Audio.ready(function () {
      active.forEach(function (freq, i) {
        Audio.blip(freq, 950, { velocity: vel, delay: Audio.getBowStyle() === 'pizz' ? i * 0.018 : i * 0.028 });
      });
    });
  };

  FingerboardWidget.prototype.clear = function () {
    var self = this;
    Object.keys(this.played).forEach(function (l) { Audio.stop(l, true); });
    this.played = {};
    this.render();
    if (this.onChange) this.onChange();
  };

  FingerboardWidget.prototype.attachKeys = function (track, str) {
    var self = this;
    track.addEventListener('keydown', function (e) {
      var cur = self.played[str.label];
      var next = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = (cur === undefined ? 0 : cur) + (e.shiftKey ? 7 : 1);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = (cur === undefined ? 0 : cur) - (e.shiftKey ? 7 : 1);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = self.span;
      else if (e.key === 'Enter' || e.key === ' ') next = cur === undefined ? 0 : cur;
      else return;
      e.preventDefault();
      if (next < 0) next = 0;
      if (next > self.span) next = self.span;
      self.setPlayed(str.label, next);
      Audio.blip(freqOfMidi(str.openMidi + next), 450);
    });
  };

  FingerboardWidget.prototype.attachDrag = function (track, str) {
    var self = this;
    var dot = document.createElement('div');
    dot.className = 'vln-ghost';
    dot.hidden = true;
    var lbl = document.createElement('div');
    lbl.className = 'vln-ghost-label';
    lbl.hidden = true;
    track.appendChild(dot);
    track.appendChild(lbl);

    function semitoneFromClientY(clientY) {
      var rect = track.getBoundingClientRect();
      var pct = (clientY - rect.top) / rect.height;
      if (pct < 0) pct = 0;
      if (pct > 1) pct = 1;
      var raw = fracToSemitone(pct * semitoneFrac(self.span));
      if (raw < 0) raw = 0;
      if (raw > self.span) raw = self.span;
      return raw;
    }

    function positionGhost(raw) {
      var pct = (semitoneFrac(raw) / semitoneFrac(self.span)) * 100;
      dot.style.top = pct + '%';
      dot.hidden = false;
      lbl.style.top = pct + '%';
      lbl.hidden = false;
      var nearest = Math.round(raw);
      var dist = Math.abs(raw - nearest);
      var midi = str.openMidi + nearest;
      if (dist < 0.14) {
        lbl.textContent = noteName(midi);
        lbl.classList.add('is-locked');
      } else {
        var lower = str.openMidi + Math.floor(raw);
        var upper = str.openMidi + Math.ceil(raw);
        lbl.textContent = noteName(lower) + ' → ' + noteName(upper);
        lbl.classList.remove('is-locked');
      }
      if (self.onPreview) self.onPreview(str.label, raw);
      return nearest;
    }

    // Each string follows its own finger. With one shared "dragging" slot, a second finger on another
    // string took it over and the first string's note never stopped (and its listeners leaked).
    var pointer = null;
    var lastPluckSemi = null;
    function onDown(e) {
      if (pointer !== null) return;
      pointer = e.pointerId != null ? e.pointerId : 'mouse';
      e.preventDefault();
      track.focus();
      var clientY = e.touches ? e.touches[0].clientY : e.clientY;
      var raw = semitoneFromClientY(clientY);
      lastPluckSemi = Math.round(raw);
      positionGhost(raw);
      Audio.start(str.label, freqOfMidi(str.openMidi + raw));
      self.dragging = { label: str.label, track: track, active: true };
      if (track.setPointerCapture && e.pointerId != null) {
        try { track.setPointerCapture(e.pointerId); } catch (err) {}
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }

    function onMove(e) {
      if (pointer === null || (e.pointerId != null && e.pointerId !== pointer)) return;
      var clientY = e.touches ? e.touches[0].clientY : e.clientY;
      var raw = semitoneFromClientY(clientY);
      positionGhost(raw);
      if (Audio.getBowStyle() === 'pizz') {
        var rounded = Math.round(raw);
        if (rounded !== lastPluckSemi) {
          lastPluckSemi = rounded;
          Audio.blip(freqOfMidi(str.openMidi + rounded), 550);
        }
      } else {
        Audio.update(str.label, freqOfMidi(str.openMidi + raw));
      }
    }

    function onUp(e) {
      if (pointer === null || (e.pointerId != null && e.pointerId !== pointer)) return;
      pointer = null;
      var clientY = (e.changedTouches ? e.changedTouches[0].clientY : e.clientY);
      var raw = typeof clientY === 'number' ? semitoneFromClientY(clientY) : 0;
      var nearest = Math.round(raw);
      Audio.stop(str.label);
      dot.hidden = true;
      lbl.hidden = true;
      if (self.dragging && self.dragging.track === track) self.dragging = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      self.setPlayed(str.label, nearest);
    }

    track.addEventListener('pointerdown', onDown);
  };


  FingerboardWidget.prototype.render = function () {
    var self = this;
    self.root.classList.toggle('has-pattern', !!self.highlight);
    self.root.dataset.span = self.span === FIRST_SPAN ? 'first' : 'full';

    STRINGS.forEach(function (str) {
      var entry = self.laneEls[str.label];
      var track = entry.track;
      var openButton = document.querySelector('.vln-open-strings .vln-hue-' + str.hue);
      openButton.setAttribute('aria-pressed', String(self.played[str.label] === 0));
      track.setAttribute('aria-valuemax', String(self.span));
      if (self.played[str.label] !== undefined) {
        track.setAttribute('aria-valuenow', String(self.played[str.label]));
        track.setAttribute('aria-valuetext', noteName(str.openMidi + self.played[str.label]));
      } else {
        track.setAttribute('aria-valuenow', '0');
        track.setAttribute('aria-valuetext', 'no note selected');
      }
      /* wipe everything except the persistent ghost/label nodes */
      var ghost = track.querySelector('.vln-ghost');
      var ghostLbl = track.querySelector('.vln-ghost-label');
      track.innerHTML = '';
      track.appendChild(ghost);
      track.appendChild(ghostLbl);

      var line = document.createElement('div');
      line.className = 'vln-string-line';
      track.appendChild(line);

      if (self.span === FIRST_SPAN && self.showTapes) {
        [2, 4, 5, 7].forEach(function (semi) {
          var tape = document.createElement('div');
          tape.className = 'vln-tape';
          tape.style.top = ((semitoneFrac(semi) / semitoneFrac(self.span)) * 100) + '%';
          track.appendChild(tape);
        });
      }

      var highlightSet = null;
      if (self.highlight) {
        highlightSet = {};
        self.highlight.pattern.intervals.forEach(function (iv) {
          var pc = mod12(self.highlight.rootPC + iv);
          highlightSet[pc] = iv;
        });
      }

      openButton.classList.toggle('is-step', self.stepLabel === str.label && self.stepOffset === 0);
      var openPC = mod12(str.openMidi);
      openButton.classList.toggle('is-pattern-note', !!highlightSet && highlightSet.hasOwnProperty(openPC));
      openButton.classList.toggle('is-outside-pattern', !!highlightSet && !highlightSet.hasOwnProperty(openPC));

      var lastLabelY = -Infinity;
      for (var i = 1; i <= self.span; i++) {
        var midi = str.openMidi + i;
        var posPct = (semitoneFrac(i) / semitoneFrac(self.span)) * 100;
        var tick = document.createElement('div');
        tick.className = 'vln-tick' + (i === 0 ? ' vln-tick-open' : '') + (self.span === FIRST_SPAN ? ' vln-teaching-dot' : '');
        tick.style.top = posPct + '%';
        tick.setAttribute('data-semitones', String(i));
        tick.setAttribute('data-midi', String(midi));

        var mark = document.createElement('span');
        mark.className = 'vln-tick-mark';
        tick.appendChild(mark);

        var pc = mod12(midi);
        var hlIv = highlightSet && highlightSet.hasOwnProperty(pc) ? highlightSet[pc] : null;
        if (hlIv !== null) {
          tick.classList.add('is-hl');
          var deg = document.createElement('span');
          deg.className = 'vln-degree';
          var degreeIndex = self.highlight.pattern.intervals.indexOf(hlIv);
          deg.textContent = self.highlight.pattern.labels[degreeIndex];
          tick.appendChild(deg);

        }

        if (self.span === FIRST_SPAN) {
          var badge = document.createElement('span');
          badge.className = 'vln-finger';
          badge.textContent = fingerForOffset(i);
          tick.appendChild(badge);
        }

        var labelY = posPct / 100 * track.clientHeight;
        var labelFits = self.span === FIRST_SPAN || labelY - lastLabelY >= 16 || self.played[str.label] === i || (self.stepLabel === str.label && self.stepOffset === i);
        if (self.showNames && labelFits) {
          lastLabelY = labelY;
          var name = document.createElement('span');
          name.className = 'vln-tick-name';
          name.textContent = noteName(midi);

          tick.appendChild(name);
        }

        if (self.played[str.label] === i) {
          tick.classList.add('is-played');
        }

        if (self.stepLabel === str.label && self.stepOffset === i) {
          tick.classList.add('is-step');
        }

        track.appendChild(tick);
      }
    });
  };

  FingerboardWidget.prototype.setStep = function (label, i) {
    this.stepLabel = label;
    this.stepOffset = i;
    this.render();
    if (this.onPreview) this.onPreview(label, i);
  };

  FingerboardWidget.prototype.clearStep = function () {
    this.stepLabel = null;
    this.stepOffset = null;
    this.render();
    if (this.onChange) this.onChange();
  };

  /* Build one coherent octave, then choose a practical displayed location for each pitch.
     Prefer first-position and open-string choices; never jump backward in pitch. */
  FingerboardWidget.prototype.getHighlightSequence = function () {
    if (!this.highlight) return [];
    var self = this;
    var rootPC = this.highlight.rootPC;
    var pattern = this.highlight.pattern;
    var lowest = STRINGS[0].openMidi;
    var rootMidi = lowest + mod12(rootPC - mod12(lowest));
    var targets = pattern.intervals.map(function (iv) { return rootMidi + iv; });
    targets.push(rootMidi + 12);

    function chooseLocation(midi) {
      var choices = [];
      STRINGS.forEach(function (str, stringIndex) {
        var offset = midi - str.openMidi;
        if (offset >= 0 && offset <= self.span) {
          choices.push({ label: str.label, offset: offset, midi: midi, stringIndex: stringIndex });
        }
      });
      choices.sort(function (a, b) {
        var aShift = a.offset > FIRST_SPAN ? 1 : 0;
        var bShift = b.offset > FIRST_SPAN ? 1 : 0;
        return aShift - bShift || a.offset - b.offset || b.stringIndex - a.stringIndex;
      });
      return choices[0];
    }

    var seq = targets.map(chooseLocation).filter(Boolean);
    var down = pattern.descendingIntervals
      ? pattern.descendingIntervals.map(function (iv) { return chooseLocation(rootMidi + iv); }).filter(Boolean)
      : seq.slice(0, -1).reverse();
    return seq.concat(down);
  };

  window.ViolinFingerboard = { create: function (el) { return new FingerboardWidget(el); }, Audio: Audio };

  /* ---------------- Treble-clef range staff (compact, sized for a side panel) ---------------- */

  function buildRangeStaff(container) {
    // Note names / colours: rebuild when the student changes them.
    if (!container._vlnPrefs && window.MusicNotation.onPreferencesChange) container._vlnPrefs = window.MusicNotation.onPreferencesChange(function () { buildRangeStaff(container); });
    var REF = diatonicStep(64); /* E4 = bottom line */
    var LINE_SPACING = 13;
    var STEP_PX = LINE_SPACING / 2;
    var NOTE_R = 5;

    var allSteps = [REF, REF + 8];
    STRINGS.forEach(function (str) {
      allSteps.push(diatonicStep(str.openMidi));
      allSteps.push(diatonicStep(str.openMidi + FIRST_SPAN));
      allSteps.push(diatonicStep(str.openMidi + FULL_SPAN));
    });
    var minStep = Math.min.apply(null, allSteps) - 2;
    var maxStep = Math.max.apply(null, allSteps) + 2;

    var padTop = 36, padBottom = 22;
    var height = padTop + padBottom + (maxStep - minStep) * STEP_PX;
    var staffBottomY = padTop + (maxStep - REF) * STEP_PX;

    function yFor(step) { return staffBottomY - (step - REF) * STEP_PX; }

    var laneX0 = 82, laneW = 56;
    var width = laneX0 + STRINGS.length * laneW + 26;

    var svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Treble clef staff showing the pitch range of each violin string" xmlns="http://www.w3.org/2000/svg" class="vln-staff-svg">';

    for (var li = 0; li <= 4; li++) {
      var step = REF + li * 2;
      var y = yFor(step);
      svg += '<line x1="46" x2="' + (width - 8) + '" y1="' + y + '" y2="' + y + '" class="vln-staff-line" />';
    }
    svg += window.MusicNotation.clef('treble', 47, staffBottomY, STEP_PX);

    STRINGS.forEach(function (str, idx) {
      var x = laneX0 + idx * laneW + laneW / 2;
      var openStep = diatonicStep(str.openMidi);
      var firstPosStep = diatonicStep(str.openMidi + FIRST_SPAN);
      var topStep = diatonicStep(str.openMidi + FULL_SPAN);

      svg += '<rect x="' + (x - 12) + '" y="' + yFor(topStep) + '" width="24" height="' + (yFor(openStep) - yFor(topStep)) + '" rx="7" class="vln-range-band vln-hue-' + str.hue + '" />';
      svg += '<rect x="' + (x - 12) + '" y="' + yFor(firstPosStep) + '" width="24" height="' + (yFor(openStep) - yFor(firstPosStep)) + '" rx="7" class="vln-range-band-core vln-hue-' + str.hue + '" />';

      [
        { step: openStep, midi: str.openMidi },
        { step: firstPosStep, midi: str.openMidi + FIRST_SPAN },
        { step: topStep, midi: str.openMidi + FULL_SPAN }
      ].forEach(function (pt) {
        var ny = yFor(pt.step);
        if (pt.step < REF) {
          for (var s = REF - 2; s >= pt.step; s -= 2) {
            var ly = yFor(s);
            svg += '<line x1="' + (x - 9) + '" x2="' + (x + 9) + '" y1="' + ly + '" y2="' + ly + '" class="vln-ledger" />';
          }
        } else if (pt.step > REF + 8) {
          for (var s2 = REF + 10; s2 <= pt.step; s2 += 2) {
            var ly2 = yFor(s2);
            svg += '<line x1="' + (x - 9) + '" x2="' + (x + 9) + '" y1="' + ly2 + '" y2="' + ly2 + '" class="vln-ledger" />';
          }
        }
        var info = pcInfo(pt.midi);
        svg += window.MusicNotation.glyph('quarter', x - 7, ny, LINE_SPACING, 'vln-notehead vln-hue-' + str.hue);
        if (window.MusicNotation.preferredHead) svg += window.MusicNotation.preferredHead(window.MusicNotation.fromMidi(pt.midi), x, ny, 1, LINE_SPACING, 'mn-nhead');
        if (info.accidental) svg += window.MusicNotation.accidental(1, x - 22, ny, LINE_SPACING);
        svg += '<text x="' + x + '" y="' + (ny - 8) + '" class="vln-note-label">' + noteName(pt.midi) + '</text>';
      });

      svg += '<text x="' + x + '" y="' + (height - 5) + '" class="vln-string-label vln-hue-' + str.hue + '-text">' + str.label + '</text>';
    });

    svg += '</svg>';
    container.innerHTML = svg;
  }

  window.ViolinFingerboard.buildRangeStaff = buildRangeStaff;
})();

document.addEventListener('DOMContentLoaded', function () {
  var VT = window.ViolinTheory;
  var VF = window.ViolinFingerboard;
  if (!VT || !VF) return;

  var boardEl = document.getElementById('vlnBoard');
  if (!boardEl) return;
  var board = VF.create(boardEl);

  var score = document.getElementById('vlnLiveStaff');
  var scoreNote = document.getElementById('vlnScoreNote');
  var scorePlacement = document.getElementById('vlnScorePlacement');
  var liveArgs = null;
  if (window.MusicNotation && window.MusicNotation.onPreferencesChange) window.MusicNotation.onPreferencesChange(function () { if (liveArgs) drawLiveScore(liveArgs[0], liveArgs[1]); });
  function drawLiveScore(label, raw) {
    if (!score) return;
    liveArgs = [label, raw];
    var MN = window.MusicNotation;
    var str = VT.STRINGS.find(function (s) { return s.label === label; });
    var selected = str && raw !== undefined;
    var midi = selected ? str.openMidi + Math.round(raw) : 69;
    var pitch = MN.fromMidi(midi);
    // Use the selected pattern's spelling (including flats and double accidentals).
    if (selected && board.highlight) {
      var h = board.highlight;
      var degree = h.pattern.intervals.indexOf(VT.mod12(midi - h.rootPC));
      if (degree !== -1) {
        var root = VT.ROOTS.find(function (r) { return r.pc === h.rootPC; });
        var spelling = VT.spellPattern(root, h.pattern)[degree];
        var accidental = {'':0,'♯':1,'♭':-1,'𝄪':2,'𝄫':-2}[spelling.slice(1)];
        pitch = MN.parsePitch(spelling + MN.writtenOctave(midi, spelling.charAt(0), accidental));
      }
    }
    var step = pitch.diatonic - MN.clefs.treble.bottom;
    var space = 16, bottom = 256, x = 146, y = bottom - step * space / 2;
    var noteText;
    var letters = 'CDEFGAB';
    noteText = letters[pitch.l] + ({'-2':'𝄫','-1':'♭','0':'','1':'♯','2':'𝄪'}[pitch.a]) + pitch.o;
    var svg = '<svg viewBox="0 0 260 330" role="img" aria-label="' + (selected ? noteText + ' on treble clef' : 'Treble clef staff: place a note on the violin') + '">';
    for (var i = 0; i < 5; i++) {
      var ly = bottom - i * space;
      svg += '<line x1="20" x2="222" y1="' + ly + '" y2="' + ly + '" stroke="currentColor" stroke-width="1.2"/>';
      svg += '<text x="232" y="' + (ly + 4) + '" font-size="12">' + ['E','G','B','D','F'][i] + '</text>';
    }
    svg += MN.clef('treble', 29, bottom, space / 2);
    if (selected) {
      svg += '<path d="M90 ' + y + ' H207" stroke="#9b3535" stroke-dasharray="3 4" opacity=".5"/>';
      MN.ledgerSteps(step).forEach(function (s) { var ly = bottom - s * space / 2; svg += '<line x1="129" x2="164" y1="' + ly + '" y2="' + ly + '" stroke="currentColor" stroke-width="1.5"/>'; });
      svg += '<g style="color:' + ({G:'#6f470f',D:'#176354',A:'#65418d',E:'#8d2e46'}[label]) + '">' + MN.note(x, y, space, 1, false, step < 4, '', step % 2 === 0);
      if (MN.preferredHead) svg += MN.preferredHead(pitch, x, y, 1, space, 'mn-nhead');
      if (pitch.a) svg += MN.accidental(pitch.a, x - 33, y, space);
      svg += '</g>';
    }
    score.innerHTML = svg + '</svg>';
    // Fit the actual engraved symbols, including the clef's upper curl and tail.
    // Note-only estimates crop the clef when a low note moves the viewport down.
    var liveSvg = score.querySelector('svg');
    // A hidden panel (display: none) measures as an empty box at 0,0; keep the last good view.
    var bounds = liveSvg.getClientRects().length ? liveSvg.getBBox() : null;
    if (bounds && bounds.height > 0) {
      var top = Math.floor(bounds.y - 12);
      var end = Math.ceil(bounds.y + bounds.height + 12);
      liveSvg.setAttribute('viewBox', '0 ' + top + ' 260 ' + (end - top));
    }
    var cents = selected ? Math.round((raw - Math.round(raw)) * 100) : 0;
    var heading = selected ? noteText + ' · ' + label + ' string' : 'Place a note to begin';
    if (scoreNote.textContent !== heading) scoreNote.textContent = heading;
    var placement = !selected ? 'The staff follows your finger, arrow keys, and pattern playback.' : (step < 0 ? 'Below the staff' : step > 8 ? 'Above the staff' : step % 2 === 0 ? 'Line ' + (step / 2 + 1) + ' from the bottom' : 'Space ' + ((step + 1) / 2) + ' from the bottom') + ' · ' + VT.freqOfMidi(midi).toFixed(1) + ' Hz';
    scorePlacement.textContent = placement;

    var centsNeedle = document.getElementById('vlnCentsNeedle');
    var centsText = document.getElementById('vlnCentsText');
    var scoreRatio = document.getElementById('vlnScoreRatio');
    if (centsNeedle && centsText) {
      if (!selected) {
        centsNeedle.style.left = '50%';
        centsNeedle.classList.remove('is-in-tune');
        centsText.textContent = 'Drag along a string to test pitch centering.';
      } else {
        var clamped = Math.max(-50, Math.min(50, cents));
        centsNeedle.style.left = (50 + clamped) + '%';
        centsNeedle.classList.toggle('is-in-tune', Math.abs(cents) <= 8);
        if (Math.abs(cents) <= 4) centsText.textContent = 'Centered · ' + (cents === 0 ? '0¢' : (cents > 0 ? '+' : '') + cents + '¢');
        else if (cents > 0) centsText.textContent = '+' + cents + '¢ sharp — slide toward scroll ↑';
        else centsText.textContent = cents + '¢ flat — slide toward body ↓';
      }
    }
    if (scoreRatio) {
      if (!selected) {
        scoreRatio.textContent = 'Tap G, D, A, or E — or slide down any string.';
      } else {
        var semi = Math.round(raw);
        var pct = Math.round(Math.pow(2, -semi / 12) * 100);
        var ivNames = ['Open string (unison)', 'Minor 2nd', 'Major 2nd', 'Minor 3rd', 'Major 3rd', 'Perfect 4th', 'Tritone', 'Perfect 5th', 'Minor 6th', 'Major 6th', 'Minor 7th', 'Major 7th', 'Octave'];
        var iv = ivNames[semi] || ('+' + semi + ' semitones');
        scoreRatio.textContent = iv + ' · ' + pct + '% of string vibrating';
      }
    }
  }
  board.onPreview = drawLiveScore;
  if (window.ResizeObserver) {
    var previousWidth = 0, previousHeight = 0;
    new ResizeObserver(function (entries) {
      var width = entries[0].contentRect.width;
      var height = entries[0].contentRect.height;
      if (Math.abs(width - previousWidth) < 1 && Math.abs(height - previousHeight) < 1) return;
      previousWidth = width;
      previousHeight = height;
      board.render();
    }).observe(boardEl);
  }
  // Related lessons remain available without consuming the phone's first screen.
  setTimeout(function () {
    var nav = document.querySelector('.music-family');
    if (!nav) return;
    var related = document.createElement('details');
    related.className = 'vln-related';
    var summary = document.createElement('summary');
    summary.textContent = 'More music lessons';
    nav.before(related);
    related.append(summary, nav);
    var compact = window.matchMedia('(max-width: 980px)');
    function updateRelated() { related.open = !compact.matches; }
    updateRelated();
    compact.addEventListener('change', updateRelated);
    var guide = document.querySelector('.vln-guide');
    if (guide) guide.open = false;
  });

  var readout = document.getElementById('vlnReadout');
  var playAllBtn = document.getElementById('vlnPlayAll');
  board.onChange = function () {
    var parts = [];
    VT.STRINGS.forEach(function (str) {
      var s = board.played[str.label];
      if (s === undefined) return;
      var placement = s <= VT.FIRST_SPAN ? ' · common fingering ' + VT.fingerForOffset(s) : ' · +' + s + ' semitones';
      parts.push(str.label + ' string · ' + VT.noteName(str.openMidi + s) + placement);
    });
    if (readout) readout.textContent = parts.length ? parts.join('  ·  ') : 'Click, tap, or drag a string to place a note.';
    if (playAllBtn) playAllBtn.disabled = Object.keys(board.played).length < 2;
    drawLiveScore(board.lastPlayed, board.played[board.lastPlayed]);
    checkPractice();
  };
  if (playAllBtn) playAllBtn.addEventListener('click', function () {
    window.dispatchEvent(new Event('violin-user-action'));
    board.playAll();
  });
  board.onChange();

  /* Guided tasks assess the most recent placement, so old notes cannot earn a pass. */
  var tasks = [
    { title: 'Meet the open strings', prompt: 'Predict which string is lowest. Then play open G3 using its header or Home on the G string.', string: 'G', offset: 0, hint: 'G–D–A–E run from lowest to highest. Open means no finger down.', explain: 'G3 is the lowest open string. Adjacent open strings are a perfect fifth apart.' },
    { title: 'Place the first finger', prompt: 'Find E4 on the D string. Predict: does your finger move toward the body or the scroll?', string: 'D', offset: 2, hint: 'From open D4, move up two semitones. Look for finger 1.', explain: 'D4 → E4 is a whole step (two semitones). Shortening the string raises pitch.' },
    { title: 'Close the half-step gap', prompt: 'Find G4 on the D string. Compare its distance from F♯4 with the E4–F♯4 gap.', string: 'D', offset: 5, hint: 'Use finger 3, five semitones above open D. Finger 2 at F♯ is only one semitone away.', explain: 'F♯4 → G4 is a half step. Fingers 2 and 3 are closer than fingers 1 and 2 in this pattern.' },
    { title: 'One pitch, two places', prompt: 'Hear open A4, then find the same pitch on the D string.', string: 'D', offset: 7, hint: 'Fourth finger on D is seven semitones above D4: the same pitch as open A4.', explain: 'Fourth-finger A4 on D and open A4 have the same frequency here. On a violin, their tone colors can differ.' },
    { title: 'Low second finger', prompt: 'Switch to a minor third: find F4 (natural) on the D string.', string: 'D', offset: 3, hint: 'F4 sits one semitone above E4 (finger 1), so finger L2 touches finger 1.', explain: 'D4 → F4 is a minor third (three semitones). Pulling finger 2 back creates the Low-2 pattern.' },
    { title: 'High on the A string', prompt: 'Match open E5 using your fourth finger on the A string.', string: 'A', offset: 7, hint: 'Move seven semitones down the A string to finger 4.', explain: 'E5 on A (finger 4) and open E5 sound the same pitch — a built-in fifths check on every string pair.' },
    { title: 'Reach onto the G string', prompt: 'Find B3 on the G string — the major third above open G3.', string: 'G', offset: 4, hint: 'Four semitones above G3: look for finger 2 on the G string.', explain: 'G3 → B3 is a major third (four semitones). The exact same finger spacing works on every string.' },
    { title: 'High third finger', prompt: 'Find G♯4 on the D string (a half step below finger 4 A4).', string: 'D', offset: 6, hint: 'Stretch finger 3 up one semitone past G4 to H3, right next to finger 4.', explain: 'H3 (G♯4) is one semitone below finger 4. That is the High-3 pattern used in A major.' }
  ];
  var taskIndex = 0, taskPassed = false;
  var feedback = document.getElementById('vlnPracticeFeedback');
  var nextTask = document.getElementById('vlnPracticeNext');
  function showTask() {
    taskPassed = false;
    board.lastPlayed = null;
    document.getElementById('vlnPracticeProgress').textContent = 'Try → listen → explain · ' + (taskIndex + 1) + ' / ' + tasks.length;
    document.getElementById('vlnPracticeTitle').textContent = tasks[taskIndex].title;
    document.getElementById('vlnPracticePrompt').textContent = tasks[taskIndex].prompt;
    feedback.textContent = 'Place your answer on the fingerboard.';
    nextTask.disabled = true;
    nextTask.textContent = taskIndex === tasks.length - 1 ? 'Practice again ↺' : 'Next challenge →';
  }
  function checkPractice() {
    if (!feedback || taskPassed || !board.lastPlayed || !tasks) return;
    var task = tasks[taskIndex];
    var label = board.lastPlayed;
    var offset = board.played[label];
    if (offset === undefined) return;
    taskPassed = label === task.string && offset === task.offset;
    feedback.textContent = taskPassed ? 'Found it! ' + task.explain : 'You placed ' + VT.noteName(VT.STRINGS.find(function (s) { return s.label === label; }).openMidi + offset) + ' on ' + label + '. Try ' + task.string + ' for this challenge.';
    nextTask.disabled = !taskPassed;
  }
  document.getElementById('vlnHearTarget').addEventListener('click', function () {
    var task = tasks[taskIndex];
    var str = VT.STRINGS.find(function (s) { return s.label === task.string; });
    VF.Audio.blip(VT.freqOfMidi(str.openMidi + task.offset), 650);
  });
  document.getElementById('vlnPracticeHint').addEventListener('click', function () { feedback.textContent = tasks[taskIndex].hint; });
  nextTask.addEventListener('click', function () { taskIndex = (taskIndex + 1) % tasks.length; board.clear(); showTask(); });
  showTask();

  /* Span toggle */
  var spanBtns = document.querySelectorAll('[data-vln-span]');
  spanBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      spanBtns.forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      spanBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      stopPlayback();
      board.setSpan(btn.getAttribute('data-vln-span') === 'first' ? VT.FIRST_SPAN : VT.FULL_SPAN);
    });
  });

  /* Bow style toggle (Arco / Pizz.) */
  var bowBtns = document.querySelectorAll('[data-vln-bow]');
  bowBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var style = btn.getAttribute('data-vln-bow');
      bowBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      VF.Audio.setBowStyle(style);
    });
  });

  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopPlayback(); board.clear(); } });

  /* Show-names & tapes toggles */
  var namesToggle = document.getElementById('vlnShowNames');
  if (namesToggle) namesToggle.addEventListener('change', function () { board.setShowNames(namesToggle.checked); });
  var tapesToggle = document.getElementById('vlnShowTapes');
  if (tapesToggle) tapesToggle.addEventListener('change', function () { board.setShowTapes(tapesToggle.checked); });

  /* Mute toggle */
  var muteToggle = document.getElementById('vlnMute');
  if (muteToggle) muteToggle.addEventListener('change', function () { VF.Audio.setMuted(muteToggle.checked); });

  /* Clear */
  var clearBtn = document.getElementById('vlnClear');
  if (clearBtn) clearBtn.addEventListener('click', function () { stopPlayback(); board.clear(); });

  /* Highlight picker: off / pattern / root */
  var rootPicker = document.getElementById('vlnRootPicker');
  var patternPicker = document.getElementById('vlnPatternPicker');
  var highlightOff = document.getElementById('vlnHighlightOff');
  var formulaOut = document.getElementById('vlnFormula');
  var patternFingers = document.getElementById('vlnPatternFingers');
  var playBtn = document.getElementById('vlnPlayPattern');
  var currentRoot = VT.ROOTS[7]; /* G, matches the violin's lowest open string */
  var currentPattern = VT.PATTERNS[0];
  var highlightOn = false;
  var playTimer = null, playGen = 0;

  function playLabel() { return highlightOn ? '▶ Play one octave' : '▶ Play'; }

  if (window.AudioKit) window.AudioKit.onStop(function () { stopPlayback(); });
  function stopPlayback() {
    playGen++;
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    board.clearStep();
    if (playBtn) playBtn.textContent = playLabel();
  }

  function startPlayback() {
    if (!highlightOn) return;
    var seq = board.getHighlightSequence();
    if (!seq.length) return;
    var idx = 0, gen = ++playGen;
    if (playBtn) playBtn.textContent = '■ Stop';
    function step() {
      if (idx >= seq.length) { stopPlayback(); return; }
      var n = seq[idx];
      board.setStep(n.label, n.offset);
      VF.Audio.blip(VT.freqOfMidi(n.midi), 395);
      idx++;
    }
    VF.Audio.ready(function () {
      if (gen !== playGen) return;
      step();
      playTimer = setInterval(step, 420);
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', function () {
      if (playTimer) stopPlayback(); else startPlayback();
    });
  }

  function describeHalfSteps() {
    if (!highlightOn || currentPattern.kind !== 'Scale') return '';
    var pcSet = {};
    currentPattern.intervals.forEach(function (iv) { pcSet[VT.mod12(currentRoot.pc + iv)] = true; });
    var touches = [];
    VT.STRINGS.forEach(function (str) {
      var offs = [];
      for (var o = 0; o <= 7; o++) {
        if (pcSet[VT.mod12(str.openMidi + o)]) offs.push(o);
      }
      var pairs = [];
      for (var k = 0; k + 1 < offs.length; k++) {
        if (offs[k + 1] - offs[k] === 1) {
          pairs.push(VT.fingerForOffset(offs[k]) + '–' + VT.fingerForOffset(offs[k + 1]));
        }
      }
      if (pairs.length) touches.push(str.label + ': ' + pairs.join(', '));
    });
    return touches.length ? 'Half-step touches · ' + touches.join(' · ') : '';
  }

  function applyHighlight() {
    stopPlayback();
    board.setHighlight(highlightOn ? { rootPC: currentRoot.pc, pattern: currentPattern } : null);
    drawLiveScore(board.lastPlayed, board.played[board.lastPlayed]);
    if (playBtn) {
      playBtn.disabled = !highlightOn;
      playBtn.textContent = playLabel();
    }
    if (highlightOff) highlightOff.setAttribute('aria-pressed', String(!highlightOn));
    if (formulaOut) {
      if (!highlightOn) {
        formulaOut.textContent = 'Pick a root and a pattern to highlight it across all four strings.';
      } else {
        var pitches = VT.spellPattern(currentRoot, currentPattern);
        var formulaHtml = '<strong>' + currentRoot.label + ' ' + currentPattern.name + '</strong>';
        if (currentPattern.descendingIntervals) {
          var descending = VT.spellPattern(currentRoot, { intervals: currentPattern.descendingIntervals, degrees: currentPattern.descendingDegrees });
          formulaHtml += '<span>Up: ' + pitches.join(' · ') + '</span><span>Down: ' + descending.join(' · ') + '</span><small>Board highlights the ascending form; playback lowers 6 and 7 on the way down.</small>';
        } else {
          formulaHtml += '<span>' + pitches.join(' · ') + '</span><small>Degrees: ' + currentPattern.labels.join(' – ') + '</small>';
        }
        formulaOut.innerHTML = formulaHtml;
      }
    }
    if (patternFingers) patternFingers.textContent = describeHalfSteps();
  }

  function syncPickerButtons() {
    if (rootPicker) Array.prototype.forEach.call(rootPicker.children, function (c) {
      var on = highlightOn && c.textContent === currentRoot.label;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    if (patternPicker) Array.prototype.forEach.call(patternPicker.children, function (c) {
      var on = highlightOn && c.textContent === currentPattern.name;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    if (highlightOff) {
      highlightOff.classList.toggle('is-active', !highlightOn);
      highlightOff.setAttribute('aria-pressed', String(!highlightOn));
    }
  }

  if (rootPicker) {
    VT.ROOTS.forEach(function (root, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vln-pick-btn';
      btn.textContent = root.label;
      btn.setAttribute('aria-pressed', idx === 7 ? 'true' : 'false');
      if (idx === 7) btn.classList.add('is-active');
      btn.addEventListener('click', function () {
        currentRoot = root;
        highlightOn = true;
        syncPickerButtons();
        applyHighlight();
      });
      rootPicker.appendChild(btn);
    });
  }
  if (patternPicker) {
    VT.PATTERNS.forEach(function (pt, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vln-pick-btn vln-pattern-btn';
      btn.textContent = pt.name;
      btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
      if (idx === 0) btn.classList.add('is-active');
      btn.addEventListener('click', function () {
        currentPattern = pt;
        highlightOn = true;
        syncPickerButtons();
        applyHighlight();
      });
      patternPicker.appendChild(btn);
    });
  }
  if (highlightOff) {
    highlightOff.addEventListener('click', function () {
      highlightOn = false;
      syncPickerButtons();
      applyHighlight();
    });
  }
  applyHighlight();

  window.addEventListener('violin-technique-note', function (event) {
    stopPlayback();
    if (board.span !== VT.FIRST_SPAN) {
      board.setSpan(VT.FIRST_SPAN);
      spanBtns.forEach(function (b) { var active = b.dataset.vlnSpan === 'first'; b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active)); });
    }
    board.setStep(event.detail.label, event.detail.offset);
  });
  window.addEventListener('violin-technique-stop', function () { board.clearStep(); });
  window.addEventListener('violin-triad-start', function () { stopPlayback(); });
  window.addEventListener('violin-triad-stop', function () { board.clearStep(); });
  window.addEventListener('violin-triad-note', function (event) {
    var n = event.detail;
    if (board.span !== n.span) {
      board.setSpan(n.span);
      spanBtns.forEach(function (b) { var active = (b.dataset.vlnSpan === 'first') === (n.span === VT.FIRST_SPAN); b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active)); });
    }
    var intervals = window.TriadAssistantTheory.qualities[n.quality];
    var labels = {major:['R','3','5'],minor:['R','♭3','5'],diminished:['R','♭3','♭5'],augmented:['R','3','♯5']}[n.quality];
    currentRoot = VT.ROOTS.find(function (r) { return r.pc === n.root; });
    currentPattern = {name:n.quality+' triad',intervals:intervals,degrees:[0,2,4],labels:labels};
    highlightOn = true;
    Array.from(rootPicker.children).forEach(function (b) { var active = b.textContent === currentRoot.label; b.classList.toggle('is-active',active); b.setAttribute('aria-pressed',String(active)); });
    Array.from(patternPicker.children).forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed','false'); });
    highlightOff.classList.remove('is-active');
    applyHighlight();
    board.setPlayed(n.label,n.offset);
  });
  boardEl.addEventListener('pointerdown', function () { window.dispatchEvent(new Event('violin-user-action')); });
  boardEl.addEventListener('keydown', function () { window.dispatchEvent(new Event('violin-user-action')); });
  spanBtns.forEach(function (b) { b.addEventListener('click', function () { window.dispatchEvent(new Event('violin-user-action')); }); });
  clearBtn.addEventListener('click', function () { window.dispatchEvent(new Event('violin-user-action')); });

  /* Range staff */
  var staffEl = document.getElementById('vlnStaff');
  if (staffEl) VF.buildRangeStaff(staffEl);

  /* Unified practice desk switcher */
  var deskTabs = Array.prototype.slice.call(document.querySelectorAll('.vln-desk-tabs [data-vln-view]'));
  var deskBody = document.querySelector('.vln-desk-body');
  function showDeskView(viewId, moveFocus) {
    var targetBtn = deskTabs.find(function (b) { return b.getAttribute('data-vln-view') === viewId; });
    if (!targetBtn) return false;
    stopPlayback();
    if (window.AudioKit) window.AudioKit.stopAll();
    deskTabs.forEach(function (b) {
      var active = b === targetBtn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
      b.setAttribute('aria-pressed', String(active));
      b.tabIndex = active ? 0 : -1;
      var panel = document.getElementById(b.getAttribute('data-vln-view'));
      if (panel) {
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
      }
    });
    if (deskBody) deskBody.scrollTop = 0;
    if (viewId === 'vlnStaffView') drawLiveScore(board.lastPlayed, board.played[board.lastPlayed]);
    if (moveFocus) targetBtn.focus();
    return true;
  }

  deskTabs.forEach(function (btn, index) {
    btn.tabIndex = btn.classList.contains('is-active') ? 0 : -1;
    btn.addEventListener('click', function () {
      if (btn.classList.contains('is-active')) return;
      showDeskView(btn.getAttribute('data-vln-view'), false);
    });
    btn.addEventListener('keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowRight') next = (index + 1) % deskTabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + deskTabs.length) % deskTabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = deskTabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      showDeskView(deskTabs[next].getAttribute('data-vln-view'), true);
    });
  });

  function openStudioView(viewId) {
    var app = document.querySelector('[data-creation-app]');
    document.dispatchEvent(new CustomEvent('instrument-reveal', { detail: viewId }));
    showDeskView(viewId, false);
    if (app) app.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  window.ViolinDesk = {
    show: openStudioView,
    loadPattern: function (rootLabel, patternId) {
      var r = VT.ROOTS.find(function (item) { return item.label === rootLabel; });
      var p = VT.PATTERNS.find(function (item) { return item.id === patternId; });
      if (r) currentRoot = r;
      if (p) currentPattern = p;
      highlightOn = true;
      syncPickerButtons();
      applyHighlight();
      openStudioView('pane-highlight');
    }
  };

  document.addEventListener('click', function (event) {
    var jump = event.target.closest && event.target.closest('[data-studio-view]');
    if (jump) {
      event.preventDefault();
      openStudioView(jump.getAttribute('data-studio-view'));
      return;
    }
    var link = event.target.closest && event.target.closest('a[href^="#"]');
    if (!link) return;
    var hashId = link.getAttribute('href').slice(1);
    if (deskTabs.some(function (b) { return b.getAttribute('data-vln-view') === hashId; })) {
      event.preventDefault();
      openStudioView(hashId);
    }
  }, true);

  function checkDeskHash() {
    var h = location.hash ? location.hash.slice(1) : '';
    if (h && deskTabs.some(function (b) { return b.getAttribute('data-vln-view') === h; })) {
      openStudioView(h);
    }
  }
  window.addEventListener('hashchange', checkDeskHash);
  checkDeskHash();

  /* Quiz */
  var checkBtn = document.getElementById('vlnCheckQuiz');
  var resetQuizBtn = document.getElementById('vlnResetQuiz');
  if (checkBtn) checkBtn.addEventListener('click', function () {
    var quiz = document.getElementById('vlnQuiz');
    var total = quiz.querySelectorAll('fieldset').length;
    var correct = 0;
    quiz.querySelectorAll('fieldset').forEach(function (fs) {
      var picked = fs.querySelector('input:checked');
      var isCorrect = picked && picked.value === 'correct';
      if (isCorrect) correct++;
      fs.classList.toggle('is-correct', Boolean(isCorrect));
      fs.classList.toggle('is-incorrect', !isCorrect);
      var msg = fs.getAttribute('data-explain');
      if (msg) {
        var note = fs.querySelector('.vln-q-explain');
        if (!note) {
          note = document.createElement('p');
          note.className = 'vln-q-explain';
          fs.appendChild(note);
        }
        note.textContent = (isCorrect ? '✓ ' : '✗ ') + msg;
      }
    });
    var out = document.getElementById('vlnQuizResult');
    out.textContent = correct === total ? 'All ' + total + ' correct. Your map of the fingerboard is in tune.' : correct + ' of ' + total + ' correct. Review the highlighted questions and try again.';
    if (correct === total && window.InstrumentPathway && window.InstrumentPathway.complete) {
      window.InstrumentPathway.complete('check');
    }
  });
  if (resetQuizBtn) resetQuizBtn.addEventListener('click', function () {
    var quiz = document.getElementById('vlnQuiz');
    quiz.querySelectorAll('fieldset').forEach(function (fs) {
      fs.classList.remove('is-correct', 'is-incorrect');
      fs.querySelectorAll('input').forEach(function (inp) { inp.checked = false; });
      var note = fs.querySelector('.vln-q-explain');
      if (note) note.remove();
    });
    var out = document.getElementById('vlnQuizResult');
    if (out) out.textContent = '';
  });

  /* Glossary filter */
  var glossFilter = document.getElementById('vlnGlossFilter');
  if (glossFilter) {
    glossFilter.addEventListener('input', function () {
      var q = glossFilter.value.trim().toLowerCase();
      document.querySelectorAll('#pane-glossary details.vln-acc').forEach(function (acc) {
        var any = false;
        acc.querySelectorAll('.vln-gloss-row').forEach(function (row) {
          var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.hidden = !show;
          if (show) any = true;
        });
        acc.hidden = !any;
        if (q && any) acc.open = true;
      });
    });
  }
});
