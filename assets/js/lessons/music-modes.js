/* music-modes.js — Greek genera & octave species, church modes, modern modes.
   One Web Audio engine plays arbitrary frequencies (so ancient tunings sound
   at their real pitch), and one keyboard component draws 12-TET keys with a
   "pin rail" above them that marks where a non-piano pitch actually falls. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var cents = function (ratio) { return 1200 * Math.log2(ratio); };
  var etFreq = function (midi) { return 440 * Math.pow(2, (midi - 69) / 12); };
  var A3 = 57; // anchor of the Greater Perfect System (proslambanomenos) in the reconstruction

  /* ---------------------------------------------------------------- audio */
  var Sound = (function () {
    var volume = 0.7, drone = null, generation = 0, droneToken = 0;
    var live = new Set(), timers = new Set(), prepared = {};
    function get() {
      if (!window.AudioKit || !window.MusicSynth) return null;
      var c = window.AudioKit.context();
      if (c) window.AudioKit.setVolume(volume);
      return c;
    }
    function currentInstrument() {
      var sel = document.getElementById('mmInstrument');
      return sel && sel.value ? sel.value : 'piano';
    }
    function warm(c, inst) {
      if (!window.MusicSynth || !window.MusicSynth.prepare) return Promise.resolve();
      if (!prepared[inst]) {
        prepared[inst] = window.MusicSynth.prepare(c, [
          { instrument: inst, pitches: [45, 51, 57, 63, 69, 75, 81] },
          { instrument: 'organ', pitches: [36, 42, 48, 54, 60, 66, 72] }
        ]);
      }
      return prepared[inst];
    }
    // Everything a button starts waits on this one promise, so on the first press (while the
    // samples load) the notes, the drone, and the key flashes still begin together.
    function ready() {
      var c = get();
      return c ? warm(c, currentInstrument()) : Promise.resolve();
    }
    function track(v) { if (v) live.add(v); }
    async function tone(freq, opt) {
      opt = opt || {};
      var c = get(); if (!c || !freq) return;
      var token = generation, inst = opt.instrument || currentInstrument();
      await warm(c, inst);
      if (token !== generation) return;
      var dur = opt.dur || 1.3, peak = opt.gain != null ? opt.gain : 0.24;
      var vel = Math.max(0.15, Math.min(1, peak / 0.3));
      var v = window.AudioKit.note({
        instrument: inst,
        hz: freq,
        delay: opt.at || 0,
        duration: dur,
        velocity: vel,
        onEnded: function (voice) { live.delete(voice); }
      });
      track(v);
    }
    /* Steady organ tone: sustained so beating between two close pitches is audible. */
    async function hold(freq, opt) {
      opt = opt || {};
      var c = get(); if (!c || !freq) return;
      var token = generation;
      await ready();
      if (token !== generation) return;
      var dur = opt.dur || 3;
      var v = window.AudioKit.note({
        instrument: 'organ',
        hz: freq,
        delay: opt.at || 0,
        duration: dur,
        velocity: 0.62,
        onEnded: function (voice) { live.delete(voice); }
      });
      track(v);
    }
    // opts.fifth === false leaves out the drone's 5th: Locrian's 5th is diminished, so a perfect
    // 5th under it rubs a half step against the mode's own ♭5.
    async function droneStart(freq, opts) {
      droneStop();
      var c = get(); if (!c || !freq) return;
      var token = generation, mine = droneToken;
      await ready();
      // A Stop (or another drone) while the organ samples load must win.
      if (token !== generation || mine !== droneToken) return;
      droneStop();
      var parts = [[freq / 2, 0.36], [freq, 0.32]];
      if (!opts || opts.fifth !== false) parts.push([freq * 0.75, 0.22]);
      var voices = parts.map(function (d) {
        return window.AudioKit.note({
          instrument: 'organ',
          hz: d[0],
          duration: null,
          velocity: d[1],
          settings: { attack: 0.25, release: 0.3 }
        });
      }).filter(Boolean);
      drone = { voices: voices };
    }
    function droneStop() {
      droneToken++;
      if (!drone) return;
      var c = window.AudioKit && window.AudioKit.peek ? window.AudioKit.peek() : null;
      var t = c ? c.currentTime : 0, d = drone;
      d.voices.forEach(function (v) { try { v.release(t); } catch (e) { /* stopped */ } });
      drone = null;
    }
    async function later(fn, ms) {
      var token = generation;
      await ready();
      if (token !== generation) return;
      var id = setTimeout(function () { timers.delete(id); fn(); }, ms);
      timers.add(id);
    }
    function stopAll() {
      generation++;
      var c = window.AudioKit && window.AudioKit.peek ? window.AudioKit.peek() : null;
      var t = c ? c.currentTime : 0;
      live.forEach(function (v) { try { v.kill(t); } catch (e) { /* stopped */ } });
      live.clear();
      timers.forEach(clearTimeout); timers.clear();
      droneStop();
      document.dispatchEvent(new CustomEvent('mm:stop'));
    }
    function setVolume(v) { volume = v; if (window.AudioKit) window.AudioKit.setVolume(v); }
    return { ready: ready, tone: tone, hold: hold, droneStart: droneStart, droneStop: droneStop, later: later, stopAll: stopAll, setVolume: setVolume, available: function () { return !!(window.AudioContext || window.webkitAudioContext); } };
  })();

  // Loops and drones end with the tab, the page, and any shared Stop (AudioKit.stopAll).
  if (document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) Sound.stopAll(); });
  if (window.addEventListener) window.addEventListener('pagehide', function () { Sound.stopAll(); });
  if (window.AudioKit && window.AudioKit.onStop) window.AudioKit.onStop(function () { Sound.stopAll(); });

  /* Play a list of {freq, midi?, x?} at a fixed step; onNote(i, note) fires in sync. */
  function playSeq(notes, opt) {
    opt = opt || {};
    var step = opt.step || 0.45;
    notes.forEach(function (n, i) {
      if (n.freq) Sound.tone(n.freq, { at: i * step, dur: n.dur || opt.dur || 1.1, gain: opt.gain });
      if (opt.onNote) Sound.later(function () { opt.onNote(i, n); }, i * step * 1000 + 30);
    });
    if (opt.onDone) Sound.later(opt.onDone, notes.length * step * 1000 + 500);
    return notes.length * step;
  }

  /* ---------------------------------------------------------------- names */
  var SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  var LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  var pc = function (m) { return ((m % 12) + 12) % 12; };
  var isWhite = function (m) { return LETTER_PC.indexOf(pc(m)) >= 0; };
  function keyName(m, flats) { return (flats ? FLAT : SHARP)[pc(m)]; }
  function keyNameOct(m, flats) { return keyName(m, flats) + (Math.floor(m / 12) - 1); }
  function fmtCents(c) {
    var r = Math.round(c);
    if (r === 0) return '±0¢';
    return (r > 0 ? '+' : '−') + Math.abs(r) + '¢';
  }
  /* Spell each scale degree with its own letter. A black-key tonic has two names; take the one that
     needs fewer accidentals (C♯ Locrian, not D♭ Locrian with its double flats). */
  function spell(tonicMidi, steps, tonicName) {
    if (tonicName) return spellFrom(tonicName, tonicMidi, steps);
    var usual = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][pc(tonicMidi)];
    var a = spellFrom(usual, tonicMidi, steps);
    var other = SHARP[pc(tonicMidi)] === usual ? FLAT[pc(tonicMidi)] : SHARP[pc(tonicMidi)];
    if (other === usual) return a;
    var b = spellFrom(other, tonicMidi, steps);
    return accidentals(b) < accidentals(a) ? b : a;
  }
  function accidentals(names) {
    return names.join('').replace(/𝄪|𝄫/g, '♯♯♯').replace(/[^♯♭]/g, '').length;
  }
  function spellFrom(root, tonicMidi, steps) {
    var li = LETTERS.indexOf(root[0]);
    if (li < 0) li = 0;
    return steps.map(function (s, i) {
      var letter = LETTERS[(li + i) % 7];
      var natural = LETTER_PC[(li + i) % 7];
      var diff = pc(tonicMidi + s) - natural;
      if (diff > 6) diff -= 12;
      if (diff < -6) diff += 12;
      return letter + (diff === 1 ? '♯' : diff === -1 ? '♭' : diff === 2 ? '𝄪' : diff === -2 ? '𝄫' : '');
    });
  }

  /* ---------------------------------------------------------------- keyboard */
  function Keyboard(host, opt) {
    this.host = host;
    this.low = opt.low; this.high = opt.high;
    this.onPress = opt.onPress || null;
    this.flats = !!opt.flats;
    this.keys = {};
    this.build(opt);
  }
  Keyboard.prototype.build = function (opt) {
    var self = this;
    var whites = [];
    for (var m = this.low; m <= this.high; m++) if (isWhite(m)) whites.push(m);
    this.whites = whites;
    var n = whites.length;
    var scroll = document.createElement('div');
    scroll.className = 'mm-kb-scroll';
    var inner = document.createElement('div');
    inner.className = 'mm-kb-inner';
    inner.style.minWidth = Math.max(360, n * 34) + 'px';
    var rail = document.createElement('div');
    rail.className = 'mm-rail';
    rail.setAttribute('aria-hidden', 'true');
    var kb = document.createElement('div');
    kb.className = 'mm-kb';
    kb.setAttribute('role', 'group');
    kb.setAttribute('aria-label', opt.label || 'Piano keyboard');
    for (var k = this.low; k <= this.high; k++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.midi = k;
      if (isWhite(k)) {
        var wi = whites.indexOf(k);
        b.className = 'mm-key mm-white';
        b.style.left = (wi / n * 100) + '%';
        b.style.width = (100 / n) + '%';
      } else {
        var left = whites.indexOf(k - 1) + 1;
        var w = 0.62 / n * 100;
        b.className = 'mm-key mm-black';
        b.style.left = (left / n * 100 - w / 2) + '%';
        b.style.width = w + '%';
      }
      b.innerHTML = '<span class="mm-key-name"></span><span class="mm-key-badge"></span>';
      this.label(b, k, keyName(k, this.flats));
      b.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        self.press(+this.dataset.midi);
      });
      // Assistive tech can fire a click with no pointer or key event first.
      b.addEventListener('click', function (e) { if (e.detail === 0) self.press(+this.dataset.midi); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.press(+this.dataset.midi); }
      });
      this.keys[k] = b;
      kb.appendChild(b);
    }
    inner.appendChild(rail);
    inner.appendChild(kb);
    scroll.appendChild(inner);
    this.host.innerHTML = '';
    this.host.appendChild(scroll);
    this.rail = rail; this.kb = kb; this.scroll = scroll;
  };
  Keyboard.prototype.label = function (b, m, name) {
    var oct = Math.floor(m / 12) - 1;
    b.setAttribute('aria-label', name + oct);
    b.querySelector('.mm-key-name').innerHTML = name + (name === 'C' ? '<small>' + oct + '</small>' : '');
  };
  /* Name the keys the way the current scale spells them, so the keys and the note list agree
     (E♭ in D Phrygian, not D♯). Keys outside the scale follow its sharps or flats. */
  Keyboard.prototype.nameKeys = function (midis, names) {
    var byPc = {}, flats = /♭|𝄫/.test(names.join(''));
    midis.forEach(function (m, i) { byPc[pc(m)] = names[i]; });
    Object.keys(this.keys).forEach(function (k) {
      this.label(this.keys[k], +k, byPc[pc(+k)] || keyName(+k, flats));
    }, this);
  };
  Keyboard.prototype.press = function (m) {
    Sound.tone(etFreq(m));
    this.flash(m);
    if (this.onPress) this.onPress(m);
  };
  /* Horizontal centre (0–100%) of a possibly fractional MIDI number. */
  Keyboard.prototype.xOf = function (x) {
    var self = this, n = this.whites.length;
    function center(m) {
      if (isWhite(m)) return (self.whites.indexOf(m) + 0.5) / n * 100;
      return (self.whites.indexOf(m - 1) + 1) / n * 100;
    }
    var lo = Math.floor(x), f = x - lo;
    lo = Math.max(this.low, Math.min(this.high, lo));
    var hi = Math.min(this.high, lo + 1);
    return center(lo) + (center(hi) - center(lo)) * f;
  };
  Keyboard.prototype.clear = function () {
    Object.keys(this.keys).forEach(function (k) {
      var b = this.keys[k];
      // A flash in progress survives a redraw; its own timer removes it.
      b.className = b.className.split(' ').filter(function (c) { return /^(mm-key|mm-white|mm-black|is-sounding|is-sounding-modern|is-wrong)$/.test(c); }).join(' ');
      b.querySelector('.mm-key-badge').textContent = '';
    }, this);
    this.rail.innerHTML = '';
  };
  Keyboard.prototype.mark = function (m, cls, badge) {
    var b = this.keys[m]; if (!b) return;
    b.classList.add(cls);
    if (badge != null) {
      var el = b.querySelector('.mm-key-badge');
      el.textContent = el.textContent ? el.textContent + '·' + badge : badge;
    }
  };
  Keyboard.prototype.flash = function (m, cls) {
    var b = this.keys[Math.round(m)]; if (!b) return;
    cls = cls || 'is-sounding';
    b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls);
    // One timer per key and colour, so a repeated note isn't switched off by the one before it.
    b.mmFlash = b.mmFlash || {};
    clearTimeout(b.mmFlash[cls]);
    b.mmFlash[cls] = setTimeout(function () { b.classList.remove(cls); }, 420);
  };
  /* Pins mark exact pitches; `x` is a fractional MIDI number. */
  Keyboard.prototype.pins = function (list) {
    var self = this, up = {}, prev = null;
    this.rail.innerHTML = '';
    // Stagger labels of pins that sit close together so the cents values stay readable.
    list.map(function (p, i) { return { i: i, x: self.xOf(p.x) }; }).sort(function (a, b) { return a.x - b.x; }).forEach(function (q) {
      up[q.i] = !!(prev && q.x - prev.x < 6 && !up[prev.i]);
      prev = q;
    });
    list.forEach(function (p, i) {
      var el = document.createElement('span');
      el.className = 'mm-pin' + (p.cls ? ' ' + p.cls : '') + (up[i] ? ' is-up' : '');
      el.style.left = self.xOf(p.x) + '%';
      el.dataset.i = i;
      el.innerHTML = '<i></i>' + (p.label ? '<b>' + p.label + '</b>' : '');
      if (p.title) el.title = p.title;
      self.rail.appendChild(el);
    });
  };
  Keyboard.prototype.pulsePin = function (i) {
    var el = this.rail.querySelector('.mm-pin[data-i="' + i + '"]');
    if (!el) return;
    el.classList.remove('is-sounding'); void el.offsetWidth; el.classList.add('is-sounding');
    setTimeout(function () { el.classList.remove('is-sounding'); }, 420);
  };
  Keyboard.prototype.scrollTo = function (m) {
    var x = this.xOf(m) / 100 * this.kb.scrollWidth;
    var sc = this.scroll;
    if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, x - sc.clientWidth / 2);
  };

  /* ---------------------------------------------------------------- Greek theory data */
  var RATIO_TETRA = {
    // Archytas, as reported by Ptolemy (Harmonics I.13); diatonic for the "ratio" species uses Pythagorean (ditonic) 256/243·9/8·9/8
    archytas: { dia: ['28/27', '8/7', '9/8'], chr: ['28/27', '243/224', '32/27'], enh: ['28/27', '36/35', '5/4'] },
    pythagorean: { dia: ['256/243', '9/8', '9/8'] }
  };
  var PARTS = { dia: [6, 12, 12], chr: [6, 6, 18], enh: [3, 3, 24] }; // Aristoxenus: tone = 12 parts, fourth = 30
  function ratioVal(s) { var p = s.split('/'); return +p[0] / +p[1]; }
  /* Tetrachord as cumulative cents [0, a, b, fourth] plus step labels. */
  function tetrachord(genus, tuning) {
    if (tuning === 'aristoxenus') {
      var p = PARTS[genus], u = 500 / 30;
      return { pts: [0, p[0] * u, (p[0] + p[1]) * u, 500], labels: p.map(function (x) { return x + ' parts'; }), tone: 200 };
    }
    var set = tuning === 'ratio' && genus === 'dia' ? RATIO_TETRA.pythagorean.dia : RATIO_TETRA.archytas[genus];
    var r = set.map(ratioVal);
    return { pts: [0, cents(r[0]), cents(r[0] * r[1]), cents(r[0] * r[1] * r[2])], labels: set, tone: cents(9 / 8) };
  }
  var GPS_NAMES = ['proslambanomenos', 'hypate hypaton', 'parhypate hypaton', 'lichanos hypaton', 'hypate meson', 'parhypate meson', 'lichanos meson', 'mese', 'paramese', 'trite diezeugmenon', 'paranete diezeugmenon', 'nete diezeugmenon', 'trite hyperbolaion', 'paranete hyperbolaion', 'nete hyperbolaion'];
  /* Greater Perfect System, 15 notes, as cents above proslambanomenos (A). */
  function gps(genus, tuning) {
    var t = tetrachord(genus, tuning), F = t.pts[3], T = t.tone, out = [0], base = T;
    function tet() { out.push(base, base + t.pts[1], base + t.pts[2]); base += F; }
    tet(); tet(); out.push(base); base += T; tet(); tet(); out.push(base);
    return out;
  }
  var SPECIES = {
    1: { name: 'Mixolydian', letter: 'B', sameKeys: 'Locrian', namesake: { mode: 'Mixolydian', tonic: 67 } },
    2: { name: 'Lydian', letter: 'C', sameKeys: 'Ionian', namesake: { mode: 'Lydian', tonic: 65 } },
    3: { name: 'Phrygian', letter: 'D', sameKeys: 'Dorian', namesake: { mode: 'Phrygian', tonic: 64 } },
    4: { name: 'Dorian', letter: 'E', sameKeys: 'Phrygian', namesake: { mode: 'Dorian', tonic: 62 } },
    5: { name: 'Hypolydian', letter: 'F', sameKeys: 'Lydian', plagal: { church: 6, text: 'In chant, Hypolydian became Mode 6: final F, range C–c.' } },
    6: { name: 'Hypophrygian', letter: 'G', sameKeys: 'Mixolydian', plagal: { church: 4, text: 'In chant, Hypophrygian became Mode 4: final E, range B–b.' } },
    7: { name: 'Hypodorian', letter: 'A', sameKeys: 'Aeolian', plagal: { church: 2, text: 'In chant, Hypodorian became Mode 2: final D, range A–a. Heraclides reportedly called the old A–A harmonia “Aeolian,” the name Glarean later gave A–A.' } }
  };
  /* Octave species s (1–7) as 8 notes ascending: {c: cents above A3, x: fractional midi, name}. */
  function species(s, genus, tuning) {
    var g = gps(genus, tuning);
    var notes = [];
    for (var i = s; i <= s + 7; i++) notes.push({ c: g[i], x: A3 + g[i] / 100, greek: GPS_NAMES[i] });
    notes.forEach(function (n) {
      n.freq = etFreq(A3) * Math.pow(2, n.c / 1200);
      n.key = Math.round(n.x);
      n.dev = (n.x - n.key) * 100;
    });
    return notes;
  }

  var MODES = {
    Lydian: { steps: [0, 2, 4, 6, 7, 9, 11], char: 3, charLabel: '♯4', formula: '1 2 3 ♯4 5 6 7', sound: 'Major with a raised 4th. Floating and bright; film composers use it for flight and wonder.', greek: 'Greek Lydian was C–C, today’s Ionian (major).' },
    Ionian: { steps: [0, 2, 4, 5, 7, 9, 11], char: 6, charLabel: '7', formula: '1 2 3 4 5 6 7', sound: 'The major scale. The leading tone (7) pulls strongly toward home.', greek: 'Named by Glarean in 1547. Plato’s “Ionian” harmonia was something else, which he called soft and suited to drinking.' },
    Mixolydian: { steps: [0, 2, 4, 5, 7, 9, 10], char: 6, charLabel: '♭7', formula: '1 2 3 4 5 6 ♭7', sound: 'Major with a lowered 7th. You hear it in rock riffs, Celtic fiddle tunes, and bagpipe music.', greek: 'Greek Mixolydian was B–B, today’s Locrian. Aristoxenus credited Sappho with inventing it.' },
    Dorian: { steps: [0, 2, 3, 5, 7, 9, 10], char: 5, charLabel: '♮6', formula: '1 2 ♭3 4 5 6 ♭7', sound: 'Minor with a raised 6th. Examples: “Drunken Sailor,” “Scarborough Fair,” Miles Davis’s “So What.”', greek: 'Greek Dorian was E–E, today’s Phrygian. Plato kept it for its courage.' },
    Aeolian: { steps: [0, 2, 3, 5, 7, 8, 10], char: 5, charLabel: '♭6', formula: '1 2 ♭3 4 5 ♭6 ♭7', sound: 'Natural minor. The ♭6 gives it a heavier sound than Dorian.', greek: 'Named by Glarean in 1547. The Greek A–A octave (Hypodorian) was reportedly once called Aeolian, so this name lands close to where it started.' },
    Phrygian: { steps: [0, 1, 3, 5, 7, 8, 10], char: 1, charLabel: '♭2', formula: '1 ♭2 ♭3 4 5 ♭6 ♭7', sound: 'Minor with a lowered 2nd, a half step above the tonic. Common in flamenco and metal.', greek: 'Greek Phrygian was D–D, today’s Dorian. Aristotle called it ecstatic.' },
    Locrian: { steps: [0, 1, 3, 5, 6, 8, 10], char: 4, charLabel: '♭5', formula: '1 ♭2 ♭3 4 ♭5 ♭6 ♭7', sound: 'Its 5th is diminished, so the tonic chord is unstable. It rarely works as a home key.', greek: 'Cleonides used “Locrian” for A–A, today’s Aeolian. Glarean rejected the B mode as unusable.' }
  };
  var LADDER = ['Lydian', 'Ionian', 'Mixolydian', 'Dorian', 'Aeolian', 'Phrygian', 'Locrian'];
  function modeMidis(mode, tonic) { return MODES[mode].steps.concat([12]).map(function (s) { return tonic + s; }); }
  function hasFifth(steps) { return steps.indexOf(7) >= 0; }

  var CHURCH = [
    { n: 1, name: 'Dorian', kind: 'authentic', final: 62, lo: 62, hi: 74, tenor: 69, family: 'protus' },
    { n: 2, name: 'Hypodorian', kind: 'plagal', final: 62, lo: 57, hi: 69, tenor: 65, family: 'protus' },
    { n: 3, name: 'Phrygian', kind: 'authentic', final: 64, lo: 64, hi: 76, tenor: 72, family: 'deuterus' },
    { n: 4, name: 'Hypophrygian', kind: 'plagal', final: 64, lo: 59, hi: 71, tenor: 69, family: 'deuterus' },
    { n: 5, name: 'Lydian', kind: 'authentic', final: 65, lo: 65, hi: 77, tenor: 72, family: 'tritus' },
    { n: 6, name: 'Hypolydian', kind: 'plagal', final: 65, lo: 60, hi: 72, tenor: 69, family: 'tritus' },
    { n: 7, name: 'Mixolydian', kind: 'authentic', final: 67, lo: 67, hi: 79, tenor: 74, family: 'tetrardus' },
    { n: 8, name: 'Hypomixolydian', kind: 'plagal', final: 67, lo: 62, hi: 74, tenor: 72, family: 'tetrardus' }
  ];
  function whiteRange(lo, hi, bflat) {
    var out = [];
    for (var m = lo; m <= hi; m++) if (isWhite(m)) out.push(bflat && pc(m) === 11 ? m - 1 : m);
    return out;
  }

  var ETHOS = [
    { name: 'Dorian', place: 'Dorians of the Peloponnese (Sparta, Argos) and Crete', plato: 'Kept. It imitates the voice of a brave person facing danger.', aristotle: 'The most settled and dignified harmonia, good for educating the young.' },
    { name: 'Phrygian', place: 'Phrygia, inland Anatolia (Gordion, King Midas)', plato: 'Kept, for peaceful and voluntary actions such as prayer and persuasion.', aristotle: 'Ecstatic and emotional, like the aulos. Aristotle says Plato was wrong to keep it.' },
    { name: 'Lydian', place: 'Lydia, western Anatolia (Sardis, King Croesus)', plato: 'Rejected, along with “slack” Ionian, as soft music for drinking parties.', aristotle: 'Possibly suitable for children, because it combines order with education.' },
    { name: 'Mixolydian', place: '“Mixed Lydian.” Aristoxenus credited Sappho of Lesbos with it, and tragic poets used it.', plato: 'Rejected, along with tense Lydian, as music for mourning.', aristotle: 'Makes listeners sorrowful and grave.' },
    { name: 'Ionian (Iastian)', place: 'Ionia, the Aegean coast of Anatolia (Miletus, Ephesus)', plato: 'Rejected as soft and slack.', l2: 'Later theory', aristotle: 'Iastian became the name of a transposition key (tonos). It never meant our major scale in antiquity.' },
    { name: 'Aeolian · Locrian', place: 'Aeolians of Lesbos and Aeolis. Locris in central Greece and Locri in Italy.', plato: 'Not discussed by Plato.', l2: 'Later sources', aristotle: 'Heraclides reportedly counted Aeolian among three original Greek harmoniai. Cleonides used “Locrian” for the A–A species.' }
  ];

  /* ---------------------------------------------------------------- shared UI bits */
  function setPressed(group, attr, val) {
    $$('[' + attr + ']', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute(attr) === String(val))); });
  }
  function status(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }
  function noAudioNote(id) { if (!Sound.available()) status(id, 'This browser does not support Web Audio, so the labs are silent. The keyboards and tables still work.'); }

  /* ---------------------------------------------------------------- 02 genus lab */
  function initGenus() {
    var host = $('#genusLab'); if (!host) return;
    var state = { genus: 'dia', tuning: 'archytas' };
    var E4 = 64;
    var kb = new Keyboard($('#genusKb'), { low: 60, high: 72, label: 'Keyboard for the tetrachord E to A' });
    var GNAMES = ['hypate', 'parhypate', 'lichanos', 'mese'];
    function notes() {
      var t = tetrachord(state.genus, state.tuning);
      return t.pts.map(function (c, i) {
        var x = E4 + c / 100, key = Math.round(x);
        return { c: c, x: x, key: key, dev: (x - key) * 100, freq: etFreq(E4) * Math.pow(2, c / 1200), greek: GNAMES[i], step: i ? t.labels[i - 1] : '' };
      });
    }
    function drawRuler(ns) {
      var svg = $('#genusRuler'), x0 = 40, k = 1.28, y = 80;
      var X = function (c) { return x0 + c * k; };
      var h = '';
      ['E', 'F', 'F♯', 'G', 'G♯', 'A'].forEach(function (nm, i) {
        h += '<line x1="' + X(i * 100) + '" y1="28" x2="' + X(i * 100) + '" y2="122" class="mm-ruler-grid"/>' +
          '<text x="' + X(i * 100) + '" y="142" text-anchor="middle" class="mm-ruler-key">' + nm + ' (' + i * 100 + '¢)</text>';
      });
      h += '<line x1="' + X(0) + '" y1="' + y + '" x2="' + X(ns[3].c) + '" y2="' + y + '" class="mm-ruler-line"/>';
      for (var i = 1; i < 4; i++) {
        var mx = (X(ns[i - 1].c) + X(ns[i].c)) / 2;
        h += '<text x="' + mx + '" y="' + (y - 22) + '" text-anchor="middle" class="mm-ruler-step">' + ns[i].step + '</text>' +
          '<text x="' + mx + '" y="' + (y + 32) + '" text-anchor="middle" class="mm-ruler-cents">' + Math.round(ns[i].c - ns[i - 1].c) + '¢</text>';
      }
      ns.forEach(function (n, i) { h += '<circle cx="' + X(n.c) + '" cy="' + y + '" r="8" class="mm-ruler-dot" data-i="' + i + '"/>'; });
      svg.innerHTML = h;
    }
    function render() {
      var ns = notes();
      kb.clear();
      ns.forEach(function (n, i) { kb.mark(n.key, 'is-greek', String(i + 1)); });
      kb.pins(ns.map(function (n) { return { x: n.x, label: fmtCents(n.dev), cls: Math.abs(n.dev) > 25 ? 'is-far' : '' }; }));
      drawRuler(ns);
      var dupes = {};
      ns.forEach(function (n) { dupes[n.key] = (dupes[n.key] || 0) + 1; });
      $('#genusTable').innerHTML = '<caption>Tetrachord on E (low) to A (high)</caption><thead><tr><th scope="col">Greek note</th><th scope="col">Cents above E</th><th scope="col">Step from previous</th><th scope="col">Nearest key</th><th scope="col">Piano error</th></tr></thead><tbody>' +
        ns.map(function (n) {
          return '<tr><th scope="row">' + n.greek + '</th><td>' + n.c.toFixed(1) + '</td><td>' + (n.step || '·') + '</td><td>' + keyName(n.key) + (dupes[n.key] > 1 ? ' <em>(shared)</em>' : '') + '</td><td class="' + (Math.abs(n.dev) > 25 ? 'is-bad' : '') + '">' + fmtCents(n.dev) + '</td></tr>';
        }).join('') + '</tbody>';
      var shared = Object.keys(dupes).filter(function (k) { return dupes[k] > 1; });
      status('genusStatus', shared.length
        ? 'Two Greek notes round to the same piano key (' + shared.map(function (k) { return keyName(+k); }).join(', ') + '). The piano cannot tell them apart.'
        : 'Every note has its own key. The worst rounding error here is ' + fmtCents(Math.max.apply(null, ns.map(function (n) { return Math.abs(n.dev); }))).replace(/^[+−±]/, '') + '.');
    }
    function pulse(i, n) { kb.flash(n.key); kb.pulsePin(n.idx != null ? n.idx : i); var d = $('#genusRuler .mm-ruler-dot[data-i="' + (n.idx != null ? n.idx : i) + '"]'); if (d) { d.classList.add('is-on'); setTimeout(function () { d.classList.remove('is-on'); }, 400); } }
    $$('[data-genus-pick]', host).forEach(function (b) {
      b.addEventListener('click', function () { state.genus = b.dataset.genusPick; setPressed(host, 'data-genus-pick', state.genus); render(); });
    });
    $('#genusTuning').addEventListener('change', function () { state.tuning = this.value; render(); });
    $('#genusDown').addEventListener('click', function () {
      Sound.stopAll();
      var ns = notes().map(function (n, i) { n.idx = i; return n; }).reverse();
      playSeq(ns, { onNote: pulse });
    });
    $('#genusUp').addEventListener('click', function () {
      Sound.stopAll();
      playSeq(notes().map(function (n, i) { n.idx = i; return n; }), { onNote: pulse });
    });
    $('#genusPiano').addEventListener('click', function () {
      Sound.stopAll();
      var ns = notes().map(function (n, i) { return { freq: etFreq(n.key), key: n.key, idx: i }; }).reverse();
      playSeq(ns, { onNote: function (i, n) { kb.flash(n.key); } });
    });
    $('#genusAB').addEventListener('click', function () {
      Sound.stopAll();
      var seq = [];
      notes().reverse().forEach(function (n, j) {
        seq.push({ freq: n.freq, key: n.key, idx: 3 - j });
        seq.push({ freq: etFreq(n.key), key: n.key, idx: 3 - j, piano: true });
      });
      playSeq(seq, { step: 0.55, onNote: function (i, n) { pulse(i, n); status('genusStatus', (n.piano ? 'Piano key ' : 'Greek pitch ') + '<b>' + keyName(n.key) + '</b>' + (n.piano ? '' : ' (' + fmtCents(notes()[n.idx].dev) + ' from the key)')); } });
    });
    render();
    noAudioNote('genusStatus');
  }

  /* ---------------------------------------------------------------- 03 octave species */
  function initSpecies() {
    var host = $('#speciesLab'); if (!host) return;
    var kb = new Keyboard($('#speciesKb'), { low: 57, high: 83, label: 'Keyboard comparing Greek and modern scales' });
    function get() { return { s: +$('#speciesPick').value, genus: $('#speciesGenus').value, tuning: $('#speciesTuning').value }; }
    function render() {
      var st = get(), sp = SPECIES[st.s], ns = species(st.s, st.genus, st.tuning);
      var modernKeys = sp.namesake ? modeMidis(sp.namesake.mode, sp.namesake.tonic) : [];
      kb.clear();
      ns.forEach(function (n, i) { kb.mark(n.key, 'is-greek', String(8 - i)); });
      modernKeys.forEach(function (m) { kb.mark(m, modernKeys && ns.some(function (n) { return n.key === m; }) ? 'is-both' : 'is-modern'); });
      kb.pins(ns.map(function (n) { return { x: n.x, label: fmtCents(n.dev), cls: Math.abs(n.dev) > 25 ? 'is-far' : '', title: n.greek }; }));
      var counts = {};
      ns.forEach(function (n) { counts[n.key] = (counts[n.key] || 0) + 1; });
      var greekLetters = ns.map(function (n) { return keyName(n.key); }).reverse().join(' ');
      var modernTxt = sp.namesake
        ? '<b>' + spell(sp.namesake.tonic, MODES[sp.namesake.mode].steps.concat([12])).join(' ') + '</b><span>' + keyName(sp.namesake.tonic) + ' ' + sp.namesake.mode + ', played from the bottom up. ' + MODES[sp.namesake.mode].formula + '</span>'
        : '<b>No modern mode with this name</b><span>' + sp.plagal.text + '</span>';
      $('#speciesCompare').innerHTML =
        '<article class="mm-cmp mm-cmp-greek"><h4>Greek ' + sp.name + ' · ' + sp.letter + '–' + sp.letter + '</h4><b>' + greekLetters + '</b><span>Sung from the top down. ' + (st.genus === 'dia' ? 'Diatonic genus.' : (st.genus === 'chr' ? 'Chromatic' : 'Enharmonic') + ' genus, so some notes have no piano key.') + '</span></article>' +
        '<article class="mm-cmp"><h4>' + (st.genus === 'dia' ? 'Same keys, modern name' : 'In the diatonic genus') + '</h4><b>' + sp.letter + ' ' + sp.sameKeys + '</b><span>Greek ' + sp.name + ' on white keys is what a modern musician calls <strong>' + sp.sameKeys + '</strong>.</span></article>' +
        '<article class="mm-cmp mm-cmp-modern"><h4>Today’s “' + sp.name + '”</h4>' + modernTxt + '</article>';
      $('#speciesTable').innerHTML = '<caption>Greek ' + sp.name + ', top to bottom (' + (st.tuning === 'ratio' ? 'ratio tuning' : 'Aristoxenus') + ')</caption><thead><tr><th scope="col">Greek note name</th><th scope="col">Cents above A</th><th scope="col">Nearest key</th><th scope="col">Greek minus piano</th></tr></thead><tbody>' +
        ns.slice().reverse().map(function (n) {
          return '<tr><th scope="row">' + n.greek + '</th><td>' + n.c.toFixed(1) + '</td><td>' + keyNameOct(n.key) + (counts[n.key] > 1 ? ' <em>(shared)</em>' : '') + '</td><td class="' + (Math.abs(n.dev) > 25 ? 'is-bad' : '') + '">' + fmtCents(n.dev) + '</td></tr>';
        }).join('') + '</tbody>';
      var shared = Object.keys(counts).filter(function (k) { return counts[k] > 1; });
      var worst = Math.round(Math.max.apply(null, ns.map(function (n) { return Math.abs(n.dev); })));
      $('#speciesModern').disabled = !sp.namesake;
      status('speciesStatus', shared.length
        ? '<strong>Piano limit:</strong> ' + shared.map(function (k) { return keyName(+k); }).join(' and ') + ' each have to stand for two different Greek notes. Play “Note by note” to hear the difference.'
        : worst === 0 ? 'All eight notes land exactly on piano keys in this tuning.'
        : worst <= 12 ? 'All eight notes land within ' + worst + ' cents of a key, so the piano is a close match in this genus.'
        : 'Every note has its own key, but the worst one is ' + worst + ' cents off, about a third of a semitone. Play “Note by note” to hear it.');
      kb.scrollTo(ns[4].x);
    }
    ['#speciesPick', '#speciesGenus', '#speciesTuning'].forEach(function (s) { $(s).addEventListener('change', render); });
    function greekSeq() { var st = get(); return species(st.s, st.genus, st.tuning).map(function (n, i) { n.idx = i; return n; }).reverse(); }
    function pulse(i, n) { kb.flash(n.key); if (n.idx != null) kb.pulsePin(n.idx); }
    $('#speciesGreek').addEventListener('click', function () { Sound.stopAll(); playSeq(greekSeq(), { onNote: pulse }); });
    $('#speciesPiano').addEventListener('click', function () {
      Sound.stopAll();
      playSeq(greekSeq().map(function (n) { return { freq: etFreq(n.key), key: n.key }; }), { onNote: pulse });
    });
    $('#speciesAB').addEventListener('click', function () {
      Sound.stopAll();
      var seq = [];
      greekSeq().forEach(function (n) { seq.push(n); seq.push({ freq: etFreq(n.key), key: n.key, piano: true, dev: n.dev }); });
      playSeq(seq, { step: 0.55, onNote: function (i, n) { pulse(i, n); status('speciesStatus', n.piano ? 'Piano key <b>' + keyName(n.key) + '</b>' : 'Greek <b>' + n.greek + '</b>, ' + fmtCents(n.dev) + ' from ' + keyName(n.key)); } });
    });
    $('#speciesModern').addEventListener('click', function () {
      Sound.stopAll();
      var sp = SPECIES[get().s];
      if (!sp.namesake) { status('speciesStatus', sp.plagal.text); return; }
      playSeq(modeMidis(sp.namesake.mode, sp.namesake.tonic).map(function (m) { return { freq: etFreq(m), key: m }; }), { onNote: function (i, n) { kb.flash(n.key, 'is-sounding-modern'); } });
    });
    render();
    noAudioNote('speciesStatus');
  }

  /* ---------------------------------------------------------------- 04 ethos */
  function initEthos() {
    var grid = $('#ethosGrid'); if (!grid) return;
    grid.innerHTML = ETHOS.map(function (e) {
      return '<article><h3>' + e.name + '</h3><p class="mm-place">' + e.place + '</p><dl><dt>Plato, <i>Republic</i> III</dt><dd>' + e.plato + '</dd><dt>' + (e.l2 || 'Aristotle, <i>Politics</i> VIII') + '</dt><dd>' + e.aristotle + '</dd></dl></article>';
    }).join('');
  }

  /* ---------------------------------------------------------------- 05 church modes */
  function initChurch() {
    var host = $('#churchLab'); if (!host) return;
    var kb = new Keyboard($('#churchKb'), { low: 57, high: 79, flats: true, label: 'Keyboard showing the church mode range' });
    var cur = CHURCH[0];
    var pick = $('#churchPick');
    pick.innerHTML = CHURCH.map(function (m) {
      return '<button type="button" class="mm-seg-btn" data-church="' + m.n + '" aria-pressed="' + (m.n === 1) + '">' + m.n + ' · ' + m.name + '</button>';
    }).join('');
    function notes() { return whiteRange(cur.lo, cur.hi, $('#churchBflat').checked); }
    function render() {
      setPressed(pick, 'data-church', cur.n);
      kb.clear();
      notes().forEach(function (m) { kb.mark(m, 'is-modern'); });
      kb.mark(cur.final, 'is-final', '●');
      kb.mark(cur.tenor, 'is-tenor', '◆');
      $('#churchInfo').innerHTML = '<p><strong>Mode ' + cur.n + ' · ' + cur.name + '</strong> (' + cur.kind + ', <em>' + cur.family + '</em>). Final <b>' + keyName(cur.final) + '</b>, reciting tone <b>' + keyName(cur.tenor, true) + '</b>, range <b>' + keyNameOct(cur.lo) + '–' + keyNameOct(cur.hi) + '</b>.</p>' +
        '<p class="mm-church-greek">' + churchVsGreek(cur) + '</p>';
    }
    function churchVsGreek(m) {
      var map = { Dorian: 'E–E', Phrygian: 'D–D', Lydian: 'C–C', Mixolydian: 'B–B', Hypodorian: 'A–A', Hypophrygian: 'G–G', Hypolydian: 'F–F' };
      if (m.name === 'Hypodorian') return 'The Greek species called Hypodorian also ran A–A. Here the range matches, but the chant’s home note is its final, D, in the middle of that range.';
      if (map[m.name]) return 'The Greek octave species called ' + m.name + ' was ' + map[m.name] + '. Same name, different notes.';
      return 'The Greeks had no “Hypomixolydian” species. Medieval theorists added this name to complete the pairs.';
    }
    pick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-church]'); if (!b) return;
      cur = CHURCH[+b.dataset.church - 1]; render();
    });
    $('#churchBflat').addEventListener('change', function () {
      render();
      status('churchStatus', this.checked ? 'Every B is now B♭ (“soft B”). In Mode 5, F Lydian with B♭ is the same as F major.' : 'B is natural again (“hard B”).');
    });
    $('#churchRange').addEventListener('click', function () {
      Sound.stopAll();
      playSeq(notes().map(function (m) { return { freq: etFreq(m), key: m }; }), { onNote: function (i, n) { kb.flash(n.key); } });
    });
    $('#churchChant').addEventListener('click', function () {
      Sound.stopAll();
      // Schematic psalm-tone shape: rise from the final to the tenor, recite on it, then fall back to the final.
      var r = notes(), fi = r.indexOf(cur.final), ti = r.indexOf(cur.tenor);
      if (ti < 0) ti = r.indexOf(cur.tenor - 1);
      var up = [];
      for (var i = fi; i <= ti; i++) up.push(r[i]);
      var recite = [r[ti], r[ti], r[ti], r[ti]];
      var down = [r[ti + 1] || r[ti], r[ti], r[ti - 1]].concat(up.slice(0, -1).reverse());
      var seq = up.concat(recite, down).filter(function (m) { return m != null; });
      playSeq(seq.map(function (m) { return { freq: etFreq(m), key: m }; }), { step: 0.38, onNote: function (i, n) { kb.flash(n.key); } });
      status('churchStatus', 'A made-up recitation shape: rise from the final to the reciting tone, chant on it, then fall back to the final. Real psalm tones are more detailed.');
    });
    render();
  }

  /* ---------------------------------------------------------------- 06 modern ladder */
  function initModern() {
    var host = $('#modernLab'); if (!host) return;
    var kb = new Keyboard($('#modernKb'), { low: 60, high: 84, label: 'Keyboard showing the selected modern mode' });
    var params = new URLSearchParams(window.location.search);
    var requestedMode = params.get('mode');
    var mode = Object.prototype.hasOwnProperty.call(MODES, requestedMode) ? requestedMode : 'Dorian';
    var requestedTonic = Number(params.get('tonic'));
    if (params.has('tonic') && Number.isInteger(requestedTonic) && requestedTonic >= 60 && requestedTonic <= 71) $('#modernTonic').value = String(requestedTonic);
    var ladder = $('#modernLadder');
    ladder.innerHTML = LADDER.map(function (m, i) {
      return '<button type="button" class="mm-rung" data-mode="' + m + '" aria-pressed="' + (m === mode) + '" style="--rung:' + i + (i >= 4 ? ';color:#fff' : '') + '"><span>' + m + '</span><small>' + MODES[m].charLabel + '</small></button>';
    }).join('');
    function modernSpell(t, steps) {
      var spelling = params.get('spelling');
      if (!/^[A-G][♯♭]?$/.test(spelling || '')) spelling = null;
      return spell(t, steps, t === requestedTonic ? spelling : null);
    }
    function tonic() { return +$('#modernTonic').value; }
    function render() {
      setPressed(ladder, 'data-mode', mode);
      var t = tonic(), M = MODES[mode], ms = modeMidis(mode, t), names = modernSpell(t, M.steps.concat([12]));
      kb.clear();
      kb.nameKeys(ms, names);
      ms.forEach(function (m, i) { kb.mark(m, i === 0 || i === 7 ? 'is-final' : (i === M.char ? 'is-char' : 'is-modern'), String(i + 1)); });
      var li = LADDER.indexOf(mode), prev = li > 0 ? LADDER[li - 1] : null, changed = '';
      if (prev) {
        var a = MODES[prev].steps, b = M.steps;
        for (var d = 0; d < 7; d++) if (a[d] !== b[d]) changed = spell(t, a, names[0])[d] + ' → ' + names[d];
      }
      $('#modernCard').innerHTML = '<h4>' + names[0] + ' ' + mode + '</h4><p class="mm-notes">' + names.map(function (n, i) { return i === M.char ? '<mark>' + n + '</mark>' : n; }).join(' ') + '</p>' +
        '<p><b>Formula:</b> <code>' + M.formula + '</code>. <b>Characteristic note:</b> ' + M.charLabel + '.' + (prev ? ' <b>One step darker than ' + prev + ':</b> ' + changed + '.' : ' <b>Brightest mode.</b> Every other mode is reached by lowering notes.') + '</p>' +
        '<p>' + M.sound + '</p><p class="mm-then">' + M.greek + '</p>';
    }
    ladder.addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (!b) return; mode = b.dataset.mode; render(); });
    $('#modernTonic').addEventListener('change', render);
    function withDrone(fn) {
      Sound.stopAll();
      if ($('#modernDrone').checked) Sound.droneStart(etFreq(tonic() - 12), { fifth: hasFifth(MODES[mode].steps) });
      return fn();
    }
    function scaleNotes(m) { var ms = modeMidis(m, tonic()); return ms.concat(ms.slice(0, -1).reverse()); }
    $('#modernPlay').addEventListener('click', function () {
      withDrone(function () {
        playSeq(scaleNotes(mode).map(function (m) { return { freq: etFreq(m), key: m }; }), { step: 0.36, onNote: function (i, n) { kb.flash(n.key); }, onDone: Sound.droneStop });
      });
    });
    $('#modernLick').addEventListener('click', function () {
      var t = tonic(), M = MODES[mode], c = t + M.steps[M.char];
      var seq = [t, t + M.steps[2], c, t + M.steps[M.char === 6 ? 5 : M.char + 1] || c, c, t + M.steps[2], t];
      if (M.char === 6) seq = [t, t + M.steps[4], t + M.steps[5], c, t + 12, c, t + M.steps[4], t];
      if (M.char === 1) seq = [t, c, t, t + M.steps[2], c, t];
      withDrone(function () {
        playSeq(seq.map(function (m) { return { freq: etFreq(m), key: m }; }), { step: 0.42, onNote: function (i, n) { kb.flash(n.key); }, onDone: Sound.droneStop });
      });
      status('modernStatus', 'Listen for <b>' + modernSpell(t, M.steps)[M.char] + '</b> (' + M.charLabel + ') against the drone.');
    });
    $('#modernTour').addEventListener('click', function () {
      Sound.stopAll();
      var t = tonic(), at = 0;
      // The tour visits Locrian too, so its drone is tonic and octave only.
      if ($('#modernDrone').checked) Sound.droneStart(etFreq(t - 12), { fifth: false });
      LADDER.forEach(function (m) {
        Sound.later(function () { mode = m; render(); status('modernStatus', 'Now playing: <b>' + m + '</b>'); }, at * 1000);
        modeMidis(m, t).forEach(function (k, i) {
          Sound.tone(etFreq(k), { at: at + i * 0.22, dur: 0.8 });
          Sound.later(function () { kb.flash(k); }, (at + i * 0.22) * 1000);
        });
        at += 8 * 0.22 + 0.5;
      });
      Sound.later(Sound.droneStop, at * 1000);
    });
    render();
  }

  /* ---------------------------------------------------------------- 07 in the wild */
  /* Signature vamps. `deg` are 0-based scale degrees; `roman` is the label shown. */
  var VAMPS = {
    Lydian:     { deg: [0, 1],       roman: ['I', 'II'] },
    Ionian:     { deg: [0, 3, 4, 0], roman: ['I', 'IV', 'V', 'I'] },
    Mixolydian: { deg: [0, 6],       roman: ['I', '♭VII'] },
    Dorian:     { deg: [0, 3],       roman: ['i', 'IV'] },
    Aeolian:    { deg: [0, 5, 6],    roman: ['i', '♭VI', '♭VII'] },
    Phrygian:   { deg: [0, 1],       roman: ['i', '♭II'] },
    Locrian:    { deg: [0, 1],       roman: ['i°', '♭II'] }
  };
  /* Stack thirds on scale degree `d` of a mode: semitones above the tonic, plus quality. */
  function triadOn(mode, d) {
    var s = MODES[mode].steps;
    var at = function (i) { return s[i % 7] + 12 * Math.floor(i / 7); };
    var r = at(d), third = at(d + 2) - r, fifth = at(d + 4) - r;
    var quality = third === 4 && fifth === 7 ? 'maj' : third === 3 && fifth === 7 ? 'min' : third === 3 && fifth === 6 ? 'dim' : third === 4 && fifth === 8 ? 'aug' : '?';
    return { root: r, tones: [r, r + third, r + fifth], quality: quality };
  }
  function initWild() {
    var host = $('#wildLab'); if (!host) return;
    var kb = new Keyboard($('#wildKb'), { low: 48, high: 84, label: 'Keyboard showing the selected mode and its chords' });
    var mode = 'Dorian', beat = 0.4, beats = 4;
    var pick = $('#wildPick'), strip = $('#wildChords');
    pick.innerHTML = LADDER.map(function (m) {
      return '<button type="button" class="mm-seg-btn" data-wild="' + m + '" aria-pressed="' + (m === mode) + '">' + m + '</button>';
    }).join('');
    function tonic() { return +$('#wildTonic').value; }
    function plan() {
      var t = tonic(), M = MODES[mode], V = VAMPS[mode], names = spell(t, M.steps);
      return V.deg.map(function (d, i) {
        var c = triadOn(mode, d), suffix = c.quality === 'min' ? 'm' : c.quality === 'dim' ? '°' : '';
        var shift = M.steps[d] >= 6 ? 12 : 0;
        return { label: names[d] + suffix, roman: V.roman[i], bass: t + c.root - shift - 12, tones: c.tones.map(function (x) { return t + x - shift; }) };
      });
    }
    function render() {
      setPressed(pick, 'data-wild', mode);
      var t = tonic(), M = MODES[mode], ms = modeMidis(mode, t);
      kb.clear();
      kb.nameKeys(ms, spell(t, M.steps.concat([12])));
      ms.forEach(function (m, i) { kb.mark(m, i === 0 || i === 7 ? 'is-final' : (i === M.char ? 'is-char' : 'is-modern')); });
      strip.innerHTML = plan().map(function (c) { return '<li><b>' + c.label + '</b><small>' + c.roman + '</small></li>'; }).join('');
      status('wildStatus', 'Press <b>Play the vamp</b>. Characteristic note of ' + mode + ': <b>' + M.charLabel + '</b>.');
    }
    function clearLit() { $$('li', strip).forEach(function (li) { li.classList.remove('is-on', 'is-spoil'); }); }
    document.addEventListener('mm:stop', clearLit);
    /* Queue a list of chords; `liIndex(n)` says which strip item lights up. */
    function playChords(list, opt) {
      opt = opt || {};
      var at = 0, len = beat * beats;
      list.forEach(function (c, n) {
        var li = strip.children[opt.liIndex ? opt.liIndex(n) : n];
        Sound.tone(etFreq(c.bass), { at: at, dur: len, gain: 0.26 });
        c.tones.forEach(function (m) { Sound.tone(etFreq(m), { at: at, dur: len, gain: 0.15 }); });
        Sound.later(function () {
          clearLit();
          if (li) li.classList.add(c.spoil ? 'is-spoil' : 'is-on');
          c.tones.forEach(function (m) { kb.flash(m); });
        }, at * 1000);
        if (opt.melody) opt.melody(at);
        at += len;
      });
      Sound.later(clearLit, at * 1000 + 200);
    }
    function run(withColor) {
      Sound.stopAll();
      var chords = plan(), t = tonic(), M = MODES[mode], names = spell(t, M.steps);
      var col = t + 12 + M.steps[M.char], third = t + 12 + M.steps[2];
      var loops = chords.length <= 2 ? 3 : 2, seq = [];
      for (var k = 0; k < loops; k++) seq = seq.concat(chords);
      playChords(seq, {
        liIndex: function (n) { return n % chords.length; },
        melody: withColor ? function (at) {
          [[t + 12, 0], [col, 1], [third, 2], [col, 3]].forEach(function (p) {
            Sound.tone(etFreq(p[0]), { at: at + p[1] * beat, dur: beat * 1.6, gain: 0.3 });
            Sound.later(function () { kb.flash(p[0]); }, (at + p[1] * beat) * 1000);
          });
        } : null
      });
      status('wildStatus', withColor
        ? 'Hear <b>' + names[M.char] + '</b> (' + M.charLabel + ') land twice in every bar. It is the note that separates ' + mode + ' from plain major or minor.'
        : 'The vamp <b>' + VAMPS[mode].roman.join(' – ') + '</b> keeps the tonic <b>' + names[0] + '</b> in charge. Now press <b>Vamp + color note</b>.');
    }
    function spoil() {
      Sound.stopAll();
      var chords = plan(), t = tonic(), M = MODES[mode];
      // Spelled from this tonic's major scale: V is degree 5 and its third is the leading tone.
      var home = spell(t, M.steps)[0], major = spell(t, MODES.Ionian.steps, home);
      // V is the major chord a perfect 5th above the tonic. Locrian's 5th step is ♭5, so building
      // on M.steps[4] gave a "V" a tritone away.
      var rootAbs = t + 7, third = rootAbs + 4;
      var inMode = M.steps.some(function (x) { return pc(t + x) === pc(third); });
      var shift = 12;
      var vChord = { bass: rootAbs - shift - 12, tones: [rootAbs - shift, third - shift, rootAbs + 7 - shift], spoil: true };
      playChords(chords.concat([vChord, chords[0]]), { liIndex: function (n) { return n < chords.length ? n : 0; } });
      var vName = major[4], note = major[6];
      status('wildStatus', inMode
        ? 'In ' + home + ' ' + mode + ' the major chord on ' + vName + ' only uses notes of the mode, so the mode survives. Try Dorian or Mixolydian to hear one break.'
        : 'The <b>' + vName + ' major</b> chord brings in <b>' + note + '</b>, a note that is not in ' + home + ' ' + mode + '. That raised 7th pulls home like a tonal cadence, so the sound drifts toward plain major or minor and the ' + mode + ' color is lost.');
    }
    pick.addEventListener('click', function (e) { var b = e.target.closest('[data-wild]'); if (!b) return; mode = b.dataset.wild; render(); });
    $('#wildTonic').addEventListener('change', render);
    $('#wildVamp').addEventListener('click', function () { run(false); });
    $('#wildColor').addEventListener('click', function () { run(true); });
    $('#wildSpoil').addEventListener('click', spoil);
    render();
  }

  /* ---------------------------------------------------------------- 08 melakarta */
  /* The 72 Carnatic parent scales. Sa (0) and Pa (7) are fixed; Ma is 5 or 6;
     Ri–Ga and Dha–Ni each take 2 of the 4 semitones in their gap, in order. */
  var MK_PAIRS = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];
  var MK_CHAKRAS = [['Indu', 'the moon: one'], ['Netra', 'eyes: two'], ['Agni', 'the fires: three'], ['Veda', 'the Vedas: four'], ['Bana', 'Kama’s arrows: five'], ['Rutu', 'the seasons: six'],
    ['Rishi', 'the sages: seven'], ['Vasu', 'the Vasus: eight'], ['Brahma', 'the Brahmas: nine'], ['Disi', 'the directions: ten'], ['Rudra', 'the Rudras: eleven'], ['Aditya', 'the Adityas: twelve']];
  var MK_NAMES = ['Kanakangi', 'Ratnangi', 'Ganamurti', 'Vanaspati', 'Manavati', 'Tanarupi', 'Senavati', 'Hanumatodi', 'Dhenuka', 'Natakapriya', 'Kokilapriya', 'Rupavati',
    'Gayakapriya', 'Vakulabharanam', 'Mayamalavagowla', 'Chakravakam', 'Suryakantam', 'Hatakambari', 'Jhankaradhvani', 'Natabhairavi', 'Keeravani', 'Kharaharapriya', 'Gourimanohari', 'Varunapriya',
    'Mararanjani', 'Charukesi', 'Sarasangi', 'Harikambhoji', 'Dheerasankarabharanam', 'Naganandini', 'Yagapriya', 'Ragavardhini', 'Gangeyabhushani', 'Vagadheeswari', 'Shulini', 'Chalanata',
    'Salagam', 'Jalarnavam', 'Jhalavarali', 'Navaneetam', 'Pavani', 'Raghupriya', 'Gavambhodi', 'Bhavapriya', 'Shubhapantuvarali', 'Shadvidamargini', 'Suvarnangi', 'Divyamani',
    'Dhavalambari', 'Namanarayani', 'Kamavardhini', 'Ramapriya', 'Gamanashrama', 'Vishwambari', 'Shamalangi', 'Shanmukhapriya', 'Simhendramadhyamam', 'Hemavati', 'Dharmavati', 'Neetimati',
    'Kantamani', 'Rishabhapriya', 'Latangi', 'Vachaspati', 'Mechakalyani', 'Chitrambari', 'Sucharitra', 'Jyotiswarupini', 'Dhatuvardhani', 'Nasikabhushani', 'Kosalam', 'Rasikapriya'];
  var MK_SWARA = {
    R1: 'Shuddha Ri', R2: 'Chatushruti Ri', R3: 'Shatshruti Ri', G1: 'Shuddha Ga', G2: 'Sadharana Ga', G3: 'Antara Ga', M1: 'Shuddha Ma', M2: 'Prati Ma',
    D1: 'Shuddha Dha', D2: 'Chatushruti Dha', D3: 'Shatshruti Dha', N1: 'Shuddha Ni', N2: 'Kaisiki Ni', N3: 'Kakali Ni'
  };
  /* Western scales with the same steps. Modes come first; Locrian has none (its ♭5 moves Pa). */
  var MK_WEST = [
    [65, 'Lydian'], [29, 'Ionian (major)'], [28, 'Mixolydian'], [22, 'Dorian'], [20, 'Aeolian (natural minor)'], [8, 'Phrygian'],
    [21, 'Harmonic minor'], [23, 'Melodic minor (rising)'], [14, 'Phrygian dominant'], [64, 'Lydian dominant'], [15, 'Double harmonic'], [57, 'Hungarian minor'],
    [9, 'Neapolitan minor'], [11, 'Neapolitan major'], [48, 'Enigmatic minor'], [51, 'Composite II'], [70, 'Hungarian major']
  ];
  function melakarta(n) {
    var k = n - 1, half = k < 36 ? 0 : 1, rg = Math.floor((k % 36) / 6), dn = k % 6;
    var p = MK_PAIRS[rg], q = MK_PAIRS[dn];
    var west = MK_WEST.filter(function (w) { return w[0] === n; })[0];
    return {
      n: n, name: MK_NAMES[k], chakra: Math.floor(k / 6), rg: rg, ma: half, dn: dn,
      steps: [0, p[0], p[1], 5 + half, 7, 7 + q[0], 7 + q[1]],
      swaras: ['S', 'R' + p[0], 'G' + (p[1] - 1), 'M' + (half + 1), 'P', 'D' + q[0], 'N' + (q[1] - 1)],
      west: west ? west[1] : null
    };
  }
  function melakartaNumber(ma, rg, dn) { return 36 * ma + 6 * rg + dn + 1; }

  function initMelakarta() {
    var host = $('#mkLab'); if (!host) return;
    var kb = new Keyboard($('#mkKb'), { low: 60, high: 84, label: 'Keyboard showing the selected Melakarta scale' });
    var n = 29;
    var rgLabel = function (i) { var p = MK_PAIRS[i]; return 'R' + p[0] + ' G' + (p[1] - 1); };
    var dnLabel = function (i) { var q = MK_PAIRS[i]; return 'D' + q[0] + ' N' + (q[1] - 1); };
    $('#mkRg').innerHTML = MK_PAIRS.map(function (p, i) { return '<button type="button" class="mm-seg-btn" data-mk-rg="' + i + '">' + rgLabel(i) + '</button>'; }).join('');
    $('#mkMa').innerHTML = '<button type="button" class="mm-seg-btn" data-mk-ma="0">M1 shuddha (4)</button><button type="button" class="mm-seg-btn" data-mk-ma="1">M2 prati (♯4)</button>';
    $('#mkDn').innerHTML = MK_PAIRS.map(function (q, i) { return '<button type="button" class="mm-seg-btn" data-mk-dn="' + i + '">' + dnLabel(i) + '</button>'; }).join('');
    $('#mkWest').innerHTML = '<span class="mk-step">Find a Western scale</span>' + MK_WEST.map(function (w) {
      return '<button type="button" class="mm-chip-btn" data-mk-go="' + w[0] + '">' + w[1] + '</button>';
    }).join('') + '<button type="button" class="mm-chip-btn" data-mk-go="locrian">Locrian?</button>';

    var grid = $('#mkGrid'), html = '';
    [0, 1].forEach(function (half) {
      html += '<div class="mk-half" role="grid" aria-label="Melakartas ' + (half ? '37 to 72, prati Ma (♯4)' : '1 to 36, shuddha Ma (4)') + '">' +
        '<div class="mk-row mk-head" role="row"><span class="mk-chakra" role="columnheader">' + (half ? 'Prati Ma · M2 (♯4)' : 'Shuddha Ma · M1 (4)') + '</span>' +
        MK_PAIRS.map(function (q, i) { return '<span role="columnheader">' + dnLabel(i) + '</span>'; }).join('') + '</div>';
      for (var rg = 0; rg < 6; rg++) {
        var c = half * 6 + rg;
        html += '<div class="mk-row" role="row"><span class="mk-chakra" role="rowheader"><b>' + (c + 1) + ' ' + MK_CHAKRAS[c][0] + '</b><small>' + rgLabel(rg) + '</small></span>';
        for (var dn = 0; dn < 6; dn++) {
          var m = melakarta(melakartaNumber(half, rg, dn));
          html += '<span role="gridcell"><button type="button" class="mk-cell' + (m.west ? ' is-west' : '') + '" data-mk="' + m.n + '" tabindex="-1" aria-label="' + m.n + ' ' + m.name + ': ' + m.swaras.join(' ') + (m.west ? ', same steps as ' + m.west : '') + '">' +
            '<b>' + m.n + '</b><span class="mk-name">' + m.name + '</span></button></span>';
        }
        html += '</div>';
      }
      html += '</div>';
    });
    grid.innerHTML = html;

    /* ---- Interactive 72-Melakarta Chakra wheel ---- */
    var wheel = $('#mkWheel'), wheelStage = $('#mkWheelStage');
    var cx = 560, cy = 460;
    var R_HUB = 96, R_CHAKRA = 172, R_RG = 210, R_DN = 278, R_NUM = 314, R_LABEL = 340;
    var SUBS = { 1: '₁', 2: '₂', 3: '₃' };
    function sub(d) { return SUBS[d] || String(d); }
    function pt(r, deg) {
      var rad = deg * Math.PI / 180;
      return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
    }
    function f2(v) { return v.toFixed(2); }
    function arcPath(rIn, rOut, deg0, deg1) {
      var p0 = pt(rOut, deg0), p1 = pt(rOut, deg1), p2 = pt(rIn, deg1), p3 = pt(rIn, deg0);
      var lg = Math.abs(deg1 - deg0) > 180 ? 1 : 0;
      return 'M' + f2(p0[0]) + ',' + f2(p0[1]) +
        ' A' + rOut + ',' + rOut + ' 0 ' + lg + ' 1 ' + f2(p1[0]) + ',' + f2(p1[1]) +
        ' L' + f2(p2[0]) + ',' + f2(p2[1]) +
        ' A' + rIn + ',' + rIn + ' 0 ' + lg + ' 0 ' + f2(p3[0]) + ',' + f2(p3[1]) + ' Z';
    }
    function outerArcPath(r, deg0, deg1) {
      var p0 = pt(r, deg0), p1 = pt(r, deg1);
      return 'M' + f2(p0[0]) + ',' + f2(p0[1]) + ' A' + r + ',' + r + ' 0 0 1 ' + f2(p1[0]) + ',' + f2(p1[1]);
    }

    if (wheel) {
      var hubSvg = '<g class="mk-w-hub">' +
        '<g class="mk-w-half" data-mk-ma-half="0" role="button" tabindex="0" aria-pressed="false" aria-label="Shuddha Madhyama, M1 natural 4th, scales 1 to 36">' +
        '<path d="' + arcPath(0.01, R_HUB, -90, 90) + '"/>' +
        '<text class="mk-w-hub-kicker" x="' + (cx + 22) + '" y="' + cy + '" transform="rotate(90 ' + (cx + 22) + ' ' + cy + ')" text-anchor="middle" dominant-baseline="central">MELAKARTAS</text>' +
        '<text class="mk-w-hub-main" x="' + (cx + 44) + '" y="' + cy + '" transform="rotate(90 ' + (cx + 44) + ' ' + cy + ')" text-anchor="middle" dominant-baseline="central">Shuddha Madhyama</text>' +
        '<text class="mk-w-hub-sub" x="' + (cx + 66) + '" y="' + cy + '" transform="rotate(90 ' + (cx + 66) + ' ' + cy + ')" text-anchor="middle" dominant-baseline="central">M1 (4) · 1–36</text>' +
        '</g>' +
        '<g class="mk-w-half" data-mk-ma-half="1" role="button" tabindex="0" aria-pressed="false" aria-label="Prati Madhyama, M2 sharp 4th, scales 37 to 72">' +
        '<path d="' + arcPath(0.01, R_HUB, 90, 270) + '"/>' +
        '<text class="mk-w-hub-kicker" x="' + (cx - 22) + '" y="' + cy + '" transform="rotate(-90 ' + (cx - 22) + ' ' + cy + ')" text-anchor="middle" dominant-baseline="central">MELAKARTAS</text>' +
        '<text class="mk-w-hub-main" x="' + (cx - 44) + '" y="' + cy + '" transform="rotate(-90 ' + (cx - 44) + ' ' + cy + ')" text-anchor="middle" dominant-baseline="central">Prati Madhyama</text>' +
        '<text class="mk-w-hub-sub" x="' + (cx - 66) + '" y="' + cy + '" transform="rotate(-90 ' + (cx - 66) + ' ' + cy + ')" text-anchor="middle" dominant-baseline="central">M2 (♯4) · 37–72</text>' +
        '</g></g>';

      var chSvg = '<g class="mk-w-chakras">';
      var rgSvg = '<g class="mk-w-rgs">';
      for (var c = 0; c < 12; c++) {
        var c0 = -90 + c * 30, c1 = c0 + 30, cm = c0 + 15;
        var rgIdx = c % 6, pair = MK_PAIRS[rgIdx], ri = pair[0], ga = pair[1] - 1;
        var pNum = pt(158.5, cm), pName = pt(133, cm);
        chSvg += '<g class="mk-w-chakra" data-mk-chakra="' + c + '" role="button" tabindex="0" aria-pressed="false" aria-label="Chakra ' + (c + 1) + ' ' + MK_CHAKRAS[c][0] + ', Ri' + ri + ' Ga' + ga + ', scales ' + (c * 6 + 1) + ' to ' + (c * 6 + 6) + '">' +
          '<path d="' + arcPath(R_HUB, R_CHAKRA, c0, c1) + '"/>' +
          '<text class="mk-w-ch-num" x="' + f2(pNum[0]) + '" y="' + f2(pNum[1]) + '" text-anchor="middle" dominant-baseline="central">' + (c + 1) + '</text>' +
          '<text class="mk-w-ch-name" x="' + f2(pName[0]) + '" y="' + f2(pName[1]) + '" text-anchor="middle" dominant-baseline="central">' + MK_CHAKRAS[c][0] + '</text>' +
          '</g>';
        var pRi = pt(191, c0 + 8.5), pGa = pt(191, c0 + 21.5);
        rgSvg += '<g class="mk-w-rg" data-mk-chakra="' + c + '" aria-hidden="true">' +
          '<path d="' + arcPath(R_CHAKRA, R_RG, c0, c1) + '"/>' +
          '<text class="mk-w-rg-txt" x="' + f2(pRi[0]) + '" y="' + f2(pRi[1]) + '" text-anchor="middle" dominant-baseline="central">ri' + sub(ri) + '</text>' +
          '<text class="mk-w-rg-txt" x="' + f2(pGa[0]) + '" y="' + f2(pGa[1]) + '" text-anchor="middle" dominant-baseline="central">ga' + sub(ga) + '</text>' +
          '</g>';
      }
      chSvg += '</g>';
      rgSvg += '</g>';

      var dnSvg = '<g class="mk-w-dns">';
      var numSvg = '<g class="mk-w-nums">';
      var lblSvg = '<g class="mk-w-labels">';
      var yTop = 36, yBot = 884, dy = (yBot - yTop) / 35;

      for (var k = 0; k < 72; k++) {
        var num = k + 1, mk = melakarta(num);
        var a0 = -90 + k * 5, a1 = a0 + 5, am = a0 + 2.5;
        var q = MK_PAIRS[mk.dn], daSub = q[0], niSub = q[1] - 1;
        var pDn = pt(244, am), dnRot = k < 36 ? am : am + 180;
        var pN = pt(296, am);
        var westCls = mk.west ? ' is-west' : '';

        dnSvg += '<g class="mk-w-dn" data-mk="' + num + '" aria-hidden="true">' +
          '<path d="' + arcPath(R_RG, R_DN, a0, a1) + '"/>' +
          '<text class="mk-w-dn-txt" x="' + f2(pDn[0]) + '" y="' + f2(pDn[1]) + '" transform="rotate(' + f2(dnRot) + ' ' + f2(pDn[0]) + ' ' + f2(pDn[1]) + ')" text-anchor="middle" dominant-baseline="central">da' + sub(daSub) + ' ni' + sub(niSub) + '</text>' +
          '</g>';

        numSvg += '<g class="mk-w-num' + westCls + '" data-mk="' + num + '" data-mk-wheel-btn="' + num + '" role="button" tabindex="-1" aria-pressed="false" aria-label="' + num + ' ' + mk.name + ', Chakra ' + (mk.chakra + 1) + ' ' + MK_CHAKRAS[mk.chakra][0] + ': ' + mk.swaras.join(' ') + (mk.west ? ', Western match: ' + mk.west : '') + '">' +
          '<path d="' + arcPath(R_DN, R_NUM, a0, a1) + '"/>' +
          (mk.west ? '<path class="mk-w-west-edge" d="' + outerArcPath(R_NUM - 2, a0 + 0.3, a1 - 0.3) + '"/>' : '') +
          '<text class="mk-w-num-txt" x="' + f2(pN[0]) + '" y="' + f2(pN[1]) + '" text-anchor="middle" dominant-baseline="central">' + num + '</text>' +
          '</g>';

        var axPt = pt(R_NUM, am), ax = axPt[0], ay = axPt[1];
        var isRight = k < 36;
        var row = isRight ? k : 71 - k;
        var ly = yTop + row * dy;
        var lx, leaderD, anchor;
        if (isRight) {
          anchor = 'start';
          if (k <= 5 || k >= 30) {
            lx = ax + 6;
            leaderD = 'M' + f2(ax) + ',' + f2(ay) + ' L' + f2(ax) + ',' + f2(ly) + ' L' + f2(lx - 2) + ',' + f2(ly);
          } else {
            var xArcR = cx + Math.sqrt(Math.max(0, R_LABEL * R_LABEL - (ly - cy) * (ly - cy)));
            lx = xArcR + 4;
            leaderD = 'M' + f2(ax) + ',' + f2(ay) + ' L' + f2(xArcR - 2) + ',' + f2(ly) + ' L' + f2(lx - 2) + ',' + f2(ly);
          }
        } else {
          anchor = 'end';
          if (k >= 66 || k <= 41) {
            lx = ax - 6;
            leaderD = 'M' + f2(ax) + ',' + f2(ay) + ' L' + f2(ax) + ',' + f2(ly) + ' L' + f2(lx + 2) + ',' + f2(ly);
          } else {
            var xArcL = cx - Math.sqrt(Math.max(0, R_LABEL * R_LABEL - (ly - cy) * (ly - cy)));
            lx = xArcL - 4;
            leaderD = 'M' + f2(ax) + ',' + f2(ay) + ' L' + f2(xArcL + 2) + ',' + f2(ly) + ' L' + f2(lx + 2) + ',' + f2(ly);
          }
        }
        var pillW = mk.name.length * 7.2 + 12;
        var pillX = isRight ? lx - 4 : lx - pillW + 4;
        lblSvg += '<g class="mk-w-label' + westCls + '" data-mk="' + num + '" data-side="' + (isRight ? 'r' : 'l') + '" aria-hidden="true">' +
          '<path class="mk-w-leader" d="' + leaderD + '"/>' +
          '<circle class="mk-w-dot" cx="' + f2(ax) + '" cy="' + f2(ay) + '" r="2.2"/>' +
          '<rect class="mk-w-pill" x="' + f2(pillX) + '" y="' + f2(ly - 9.5) + '" width="' + f2(pillW) + '" height="19" rx="5"/>' +
          '<text class="mk-w-name" x="' + f2(lx) + '" y="' + f2(ly) + '" text-anchor="' + anchor + '" dominant-baseline="central">' + mk.name + '</text>' +
          '</g>';
      }
      dnSvg += '</g>';
      numSvg += '</g>';
      lblSvg += '</g>';

      var divSvg = '<g class="mk-w-dividers" pointer-events="none">';
      [R_HUB, R_CHAKRA, R_RG, R_DN, R_NUM].forEach(function (r) {
        divSvg += '<circle class="mk-w-ring" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
      });
      for (var s = 0; s < 12; s++) {
        var sd = -90 + s * 30, sp0 = pt(R_HUB, sd), sp1 = pt(R_NUM, sd);
        divSvg += '<line class="mk-w-ch-spoke" x1="' + f2(sp0[0]) + '" y1="' + f2(sp0[1]) + '" x2="' + f2(sp1[0]) + '" y2="' + f2(sp1[1]) + '"/>';
      }
      divSvg += '<line class="mk-w-axis" x1="' + cx + '" y1="' + (cy - R_NUM) + '" x2="' + cx + '" y2="' + (cy + R_NUM) + '"/>';
      divSvg += '</g>';

      var overlaySvg = '<g class="mk-w-overlay" pointer-events="none">' +
        '<path id="mkTwinArc" class="mk-w-twin-arc" d=""/>' +
        '<path id="mkActiveArc" class="mk-w-active-arc" d=""/>' +
        '</g>';

      wheel.innerHTML = hubSvg + chSvg + rgSvg + dnSvg + numSvg + divSvg + overlaySvg + lblSvg;

      // Refine pill backgrounds to tightly hug rendered text widths when visible
      $$('.mk-w-label', wheel).forEach(function (g) {
        var txt = $('.mk-w-name', g), pill = $('.mk-w-pill', g);
        if (!txt || !pill || !txt.getBBox) return;
        try {
          var bb = txt.getBBox();
          if (bb && bb.width > 0) {
            pill.setAttribute('x', (bb.x - 5).toFixed(1));
            pill.setAttribute('y', (bb.y - 2).toFixed(1));
            pill.setAttribute('width', (bb.width + 10).toFixed(1));
            pill.setAttribute('height', (bb.height + 4).toFixed(1));
          }
        } catch (err) { /* fallback width already set */ }
      });
    }

    function tonic() { return +$('#mkTonic').value; }
    function cell(num) { return grid.querySelector('[data-mk="' + num + '"]'); }
    function render() {
      var m = melakarta(n), t = tonic(), names = spell(t, m.steps.concat([12]));
      setPressed($('#mkRg'), 'data-mk-rg', m.rg);
      setPressed($('#mkMa'), 'data-mk-ma', m.ma);
      setPressed($('#mkDn'), 'data-mk-dn', m.dn);
      $$('.mk-cell', grid).forEach(function (b) {
        var on = +b.dataset.mk === n;
        b.setAttribute('aria-pressed', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      var ch = MK_CHAKRAS[m.chakra], twin = n <= 36 ? n + 36 : n - 36;
      if (wheel) {
        $$('[data-mk-ma-half]', wheel).forEach(function (el) {
          var on = +el.getAttribute('data-mk-ma-half') === m.ma;
          el.classList.toggle('is-active', on);
          el.setAttribute('aria-pressed', String(on));
        });
        $$('[data-mk-chakra]', wheel).forEach(function (el) {
          var on = +el.getAttribute('data-mk-chakra') === m.chakra;
          el.classList.toggle('is-active', on);
          if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', String(on));
        });
        $$('[data-mk]', wheel).forEach(function (el) {
          var num = +el.getAttribute('data-mk');
          var isAct = num === n, isTwin = num === twin;
          el.classList.toggle('is-active', isAct);
          el.classList.toggle('is-twin', isTwin);
          if (el.hasAttribute('data-mk-wheel-btn')) {
            el.setAttribute('aria-pressed', String(isAct));
            el.tabIndex = isAct ? 0 : -1;
          }
        });
        var a0 = -90 + (n - 1) * 5, t0 = -90 + (twin - 1) * 5;
        var activeArc = $('#mkActiveArc'), twinArc = $('#mkTwinArc');
        if (activeArc) activeArc.setAttribute('d', arcPath(R_RG, R_NUM, a0, a0 + 5));
        if (twinArc) twinArc.setAttribute('d', arcPath(R_RG, R_NUM, t0, t0 + 5));
        var expTitle = $('#mkExpandTitle');
        if (expTitle) expTitle.textContent = n + ' · ' + m.name + ' — Chakra ' + (m.chakra + 1) + ' ' + ch[0] + ' (' + m.swaras.join(' ') + ')';
      }
      kb.clear();
      kb.nameKeys(scale(n), names);
      m.steps.concat([12]).forEach(function (s, i) {
        kb.mark(t + s, i === 0 || i === 4 || i === 7 ? 'is-final' : i === 3 ? 'is-char' : 'is-modern', i === 7 ? 'S' : m.swaras[i]);
      });
      $('#mkCard').innerHTML = '<h4>' + n + ' · ' + m.name + '</h4>' +
        '<p class="mm-notes mk-swaras">' + m.swaras.map(function (s, i) { return '<span><b>' + (i === 3 ? '<mark>' + s + '</mark>' : s) + '</b><small>' + names[i] + '</small></span>'; }).join('') + '<span><b>Ṡ</b><small>' + names[7] + '</small></span></p>' +
        '<p><b>Chakra ' + (m.chakra + 1) + ', ' + ch[0] + '</b> (' + ch[1] + '), scale ' + (m.dn + 1) + ' of 6. ' +
        m.swaras.slice(1).filter(function (s) { return s !== 'P'; }).map(function (s) { return s + ' = ' + MK_SWARA[s]; }).join(' · ') + '.</p>' +
        '<p><b>Steps in semitones:</b> <code>' + m.steps.concat([12]).slice(1).map(function (s, i) { return s - m.steps[i]; }).join(' ') + '</code>. ' +
        (m.west ? '<b>Western twin:</b> ' + m.west + '.' : '<b>No common Western name.</b> Most of the 72 scales have none.') +
        ' <b>Flip the Ma:</b> ' + twin + ' ' + MK_NAMES[twin - 1] + '.</p>';
    }
    function select(num, focusEl) {
      n = Math.max(1, Math.min(72, num));
      render();
      if (focusEl === 'grid') cell(n).focus();
      else if (focusEl === 'wheel' && wheel) {
        var wb = wheel.querySelector('[data-mk-wheel-btn="' + n + '"]');
        if (wb) wb.focus();
      }
    }
    function withDrone(fn) {
      Sound.stopAll();
      if ($('#mkDrone').checked) Sound.droneStart(etFreq(tonic() - 12));
      return fn();
    }
    function scale(num) { return melakarta(num).steps.concat([12]).map(function (s) { return tonic() + s; }); }
    function playQuick(num) {
      var up = scale(num);
      withDrone(function () {
        playSeq(up.map(function (k) { return { freq: etFreq(k), key: k }; }), { step: 0.22, onNote: function (i, x) { kb.flash(x.key); }, onDone: Sound.droneStop });
      });
      var m = melakarta(num);
      status('mkStatus', 'Playing <b>' + num + ' ' + m.name + '</b> (' + m.swaras.join(' ') + ').');
    }
    function maybePlay(num) {
      if ($('#mkTapPlay') && $('#mkTapPlay').checked) playQuick(num);
      else {
        var m = melakarta(num);
        status('mkStatus', '<b>' + num + ' ' + m.name + '</b> (' + m.swaras.join(' ') + ').');
      }
    }

    function onSeg(e, attr) {
      var b = e.target.closest('[' + attr + ']'); if (!b) return;
      var m = melakarta(n), v = +b.getAttribute(attr);
      select(melakartaNumber(attr === 'data-mk-ma' ? v : m.ma, attr === 'data-mk-rg' ? v : m.rg, attr === 'data-mk-dn' ? v : m.dn));
    }
    $('#mkRg').addEventListener('click', function (e) { onSeg(e, 'data-mk-rg'); });
    $('#mkMa').addEventListener('click', function (e) { onSeg(e, 'data-mk-ma'); });
    $('#mkDn').addEventListener('click', function (e) { onSeg(e, 'data-mk-dn'); });
    grid.addEventListener('click', function (e) { var b = e.target.closest('[data-mk]'); if (b) select(+b.dataset.mk); });
    // One tab stop for the 72 cells: arrows move through rows (6 across) and between halves.
    grid.addEventListener('keydown', function (e) {
      if (!e.target.closest('[data-mk]')) return;
      var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 6, ArrowUp: -6, Home: 1 - n, End: 72 - n }[e.key];
      if (d === undefined) return;
      e.preventDefault();
      select(n + d, 'grid');
    });

    if (wheel) {
      var hoverN = null;
      function setHover(num) {
        if (hoverN === num) return;
        if (hoverN !== null) $$('[data-mk="' + hoverN + '"]', wheel).forEach(function (el) { el.classList.remove('is-hover'); });
        hoverN = num;
        if (hoverN !== null) $$('[data-mk="' + hoverN + '"]', wheel).forEach(function (el) { el.classList.add('is-hover'); });
      }
      wheel.addEventListener('pointerover', function (e) {
        var el = e.target.closest('[data-mk]');
        setHover(el ? +el.getAttribute('data-mk') : null);
      });
      wheel.addEventListener('pointerleave', function () { setHover(null); });
      function activateWheelTarget(target) {
        var mkEl = target.closest('[data-mk]');
        if (mkEl) {
          var num = +mkEl.getAttribute('data-mk');
          select(num);
          maybePlay(num);
          return true;
        }
        var chEl = target.closest('[data-mk-chakra]');
        if (chEl) {
          var chIdx = +chEl.getAttribute('data-mk-chakra');
          var targetNum = chIdx * 6 + melakarta(n).dn + 1;
          select(targetNum);
          maybePlay(targetNum);
          return true;
        }
        var maEl = target.closest('[data-mk-ma-half]');
        if (maEl) {
          var half = +maEl.getAttribute('data-mk-ma-half');
          var cur = melakarta(n);
          var flipped = melakartaNumber(half, cur.rg, cur.dn);
          select(flipped);
          maybePlay(flipped);
          return true;
        }
        return false;
      }
      wheel.addEventListener('click', function (e) { activateWheelTarget(e.target); });
      wheel.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          var btn = e.target.closest('[data-mk-wheel-btn], [data-mk-chakra], [data-mk-ma-half]');
          if (!btn) return;
          e.preventDefault();
          if (btn.hasAttribute('data-mk-wheel-btn')) {
            select(+btn.getAttribute('data-mk-wheel-btn'));
            playQuick(n);
          } else {
            activateWheelTarget(btn);
          }
          return;
        }
        if (!e.target.closest('[data-mk-wheel-btn]')) return;
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (n % 72) + 1;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = ((n - 2 + 72) % 72) + 1;
        else if (e.key === 'PageDown') next = ((n - 1 + 6) % 72) + 1;
        else if (e.key === 'PageUp') next = ((n - 1 - 6 + 72) % 72) + 1;
        else if (e.key === 'Home') next = 1;
        else if (e.key === 'End') next = 72;
        if (next === null) return;
        e.preventDefault();
        select(next, 'wheel');
      });
    }

    var expandBtn = $('#mkExpand'), expandClose = $('#mkExpandClose');
    function setExpanded(on) {
      if (!wheelStage || !expandBtn) return;
      wheelStage.classList.toggle('is-expanded', on);
      expandBtn.setAttribute('aria-expanded', String(on));
      document.body.classList.toggle('mk-wheel-locked', on);
      if (on && expandClose) expandClose.focus();
      else if (!on) expandBtn.focus();
    }
    if (expandBtn) expandBtn.addEventListener('click', function () { setExpanded(!wheelStage.classList.contains('is-expanded')); });
    if (expandClose) expandClose.addEventListener('click', function () { setExpanded(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wheelStage && wheelStage.classList.contains('is-expanded')) setExpanded(false);
    });
    $$('[data-mk-proxy]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var target = $('#' + b.getAttribute('data-mk-proxy'));
        if (target) target.click();
      });
    });

    $$('[data-mk-view]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-mk-view');
        var isWheel = mode === 'wheel';
        if (wheelStage) wheelStage.hidden = !isWheel;
        grid.hidden = isWheel;
        if (expandBtn) expandBtn.hidden = !isWheel;
        if (!isWheel && wheelStage && wheelStage.classList.contains('is-expanded')) setExpanded(false);
        $$('[data-mk-view]', host).forEach(function (btn) {
          btn.setAttribute('aria-pressed', String(btn === b));
        });
      });
    });

    $('#mkWest').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mk-go]'); if (!b) return;
      if (b.dataset.mkGo === 'locrian') {
        status('mkStatus', 'Locrian is <b>1 ♭2 ♭3 4 ♭5 ♭6 ♭7</b>. Its 5th is lowered, and Pa never moves in a Melakarta, so Locrian is not one of the 72.');
        return;
      }
      select(+b.dataset.mkGo);
      var m = melakarta(n);
      status('mkStatus', '<b>' + m.west + '</b> is Melakarta ' + n + ', ' + m.name + ' (' + m.swaras.join(' ') + ').');
      if (!grid.hidden) cell(n).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      else if (wheelStage) {
        var rect = wheelStage.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) wheelStage.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    $('#mkTonic').addEventListener('change', render);

    $('#mkPlay').addEventListener('click', function () {
      var up = scale(n);
      withDrone(function () {
        playSeq(up.concat(up.slice(0, -1).reverse()).map(function (k) { return { freq: etFreq(k), key: k }; }), { step: 0.36, onNote: function (i, x) { kb.flash(x.key); }, onDone: Sound.droneStop });
      });
      status('mkStatus', 'Playing <b>' + n + ' ' + melakarta(n).name + '</b> up and down.');
    });
    function sequence(list, msg) {
      withDrone(function () {
        var at = 0;
        list.forEach(function (num) {
          Sound.later(function () { select(num); status('mkStatus', msg(num)); }, at * 1000);
          scale(num).forEach(function (k, i) {
            Sound.tone(etFreq(k), { at: at + i * 0.22, dur: 0.8 });
            Sound.later(function () { kb.flash(k); }, (at + i * 0.22) * 1000);
          });
          at += 8 * 0.22 + 0.5;
        });
        Sound.later(Sound.droneStop, at * 1000);
      });
    }
    $('#mkChakra').addEventListener('click', function () {
      var first = n - melakarta(n).dn, list = [0, 1, 2, 3, 4, 5].map(function (i) { return first + i; });
      sequence(list, function (num) { var m = melakarta(num); return 'Chakra ' + (m.chakra + 1) + ', scale ' + (m.dn + 1) + ' of 6: <b>' + num + ' ' + m.name + '</b>. Only Dha and Ni change (' + dnLabel(m.dn) + ').'; });
    });
    $('#mkFlip').addEventListener('click', function () {
      var twin = n <= 36 ? n + 36 : n - 36;
      sequence([n, twin], function (num) { var m = melakarta(num); return '<b>' + num + ' ' + m.name + '</b>: Ma is ' + m.swaras[3] + ' (' + MK_SWARA[m.swaras[3]] + '). Everything else stays.'; });
    });
    render();
  }

  /* ---------------------------------------------------------------- 09 tuning */
  function initTuning() {
    var host = $('#tuneLab'); if (!host) return;
    var C4 = etFreq(60);
    var thirds = [
      { id: 'just', label: 'Pure 5:4', note: 'The just third (Ptolemy, Renaissance singers)', ratio: 5 / 4 },
      { id: 'pyth', label: 'Pythagorean 81:64', note: 'Two stacked 9:8 tones (Greek diatonic)', ratio: 81 / 64 },
      { id: 'et', label: 'Piano 12-TET', note: 'Four equal semitones', ratio: Math.pow(2, 4 / 12) }
    ];
    $('#thirds').innerHTML = thirds.map(function (t) {
      var beat = Math.abs(5 * C4 - 4 * C4 * t.ratio);
      return '<button type="button" class="mm-third" data-third="' + t.id + '"><b>' + t.label + '</b><span>' + cents(t.ratio).toFixed(1) + '¢</span><small>' + t.note + '</small><em>' + (beat < 0.05 ? 'No beats' : '≈ ' + beat.toFixed(1) + ' beats per second') + '</em></button>';
    }).join('');
    $('#thirds').addEventListener('click', function (e) {
      var b = e.target.closest('[data-third]'); if (!b) return;
      var t = thirds.filter(function (x) { return x.id === b.dataset.third; })[0];
      Sound.stopAll();
      Sound.hold(C4, { dur: 3.2 }); Sound.hold(C4 * t.ratio, { dur: 3.2 });
      status('tuneStatus', 'Playing the ' + t.label + ' third: C4 = ' + C4.toFixed(2) + ' Hz, E = ' + (C4 * t.ratio).toFixed(2) + ' Hz.');
    });
    var comma = Math.pow(1.5, 12) / Math.pow(2, 7);
    $('#commaPlay').addEventListener('click', function () {
      Sound.stopAll();
      Sound.tone(C4, { dur: 1.4 }); Sound.tone(C4 * comma, { at: 1.1, dur: 1.4 });
      status('tuneStatus', 'Start: ' + C4.toFixed(2) + ' Hz. After 12 pure fifths, down 7 octaves: ' + (C4 * comma).toFixed(2) + ' Hz (+' + cents(comma).toFixed(2) + '¢).');
    });
    $('#commaTogether').addEventListener('click', function () {
      Sound.stopAll();
      Sound.hold(C4, { dur: 4 }); Sound.hold(C4 * comma, { dur: 4 });
      status('tuneStatus', 'The two Cs are ' + (C4 * comma - C4).toFixed(2) + ' Hz apart, so you hear about ' + (C4 * comma - C4).toFixed(1) + ' beats per second.');
    });
  }

  /* ---------------------------------------------------------------- 10 ear training */
  function initEar() {
    var host = $('#earLab'); if (!host) return;
    var game = 'mode', round = null, score = 0, total = 0;
    var POOLS = { starter: ['Ionian', 'Dorian', 'Aeolian', 'Lydian'], seven: LADDER.slice() };
    var TONICS = [60, 62, 64, 65, 67];
    function rand(a) { return a[Math.floor(Math.random() * a.length)]; }
    function answers(list) {
      $('#earAnswers').innerHTML = list.map(function (a) { return '<button type="button" class="mm-btn mm-answer" data-ans="' + a.id + '">' + a.label + '</button>'; }).join('');
    }
    function setGame(g) {
      if (round) Sound.stopAll(); // don't let the last round play on under the new game
      game = g; round = null;
      setPressed(host, 'data-ear-game', g);
      $('#earPoolWrap').hidden = g !== 'mode';
      $('#earReplay').disabled = true;
      $('#earAnswers').innerHTML = '';
      status('earFeedback', '');
      var prompts = {
        mode: 'You will hear a drone, then a scale up and down. Which mode is it?',
        genus: 'You will hear a Greek tetrachord sung from the top down (Archytas tuning). Which genus is it?',
        third: 'You will hear two sustained thirds, A and then B. Which one is the piano’s equal-tempered third? (Hint: it beats.)'
      };
      $('#earPrompt').textContent = prompts[g];
    }
    function play() {
      if (!round) return;
      Sound.stopAll();
      if (!round.done) {
        status('earFeedback', 'Listening…');
        Sound.later(function () { if (round && !round.done) status('earFeedback', 'What did you hear? Choose an answer, or press Replay.'); },
          { mode: 5200, genus: 4200, third: 5700 }[game]);
      }
      if (game === 'mode') {
        Sound.droneStart(etFreq(round.tonic - 12), { fifth: hasFifth(MODES[round.answer].steps) });
        var ms = modeMidis(round.answer, round.tonic);
        playSeq(ms.concat(ms.slice(0, -1).reverse()).map(function (m) { return { freq: etFreq(m) }; }), { step: 0.34, onDone: Sound.droneStop });
      } else if (game === 'genus') {
        var t = tetrachord(round.answer, 'archytas');
        var f = etFreq(64);
        var seq = t.pts.slice().reverse().map(function (c) { return { freq: f * Math.pow(2, c / 1200) }; });
        playSeq(seq.concat(seq.slice().reverse()), { step: 0.5 });
      } else {
        var C4 = etFreq(60);
        var a = round.answer === 'A' ? Math.pow(2, 4 / 12) : 5 / 4, b = round.answer === 'A' ? 5 / 4 : Math.pow(2, 4 / 12);
        Sound.hold(C4, { dur: 2.6 }); Sound.hold(C4 * a, { dur: 2.6 });
        Sound.hold(C4, { at: 3, dur: 2.6 }); Sound.hold(C4 * b, { at: 3, dur: 2.6 });
      }
    }
    function newRound() {
      if (game === 'mode') {
        var pool = POOLS[$('#earPool').value];
        round = { answer: rand(pool), tonic: rand(TONICS) };
        answers(pool.map(function (m) { return { id: m, label: m }; }));
      } else if (game === 'genus') {
        round = { answer: rand(['dia', 'chr', 'enh']) };
        answers([{ id: 'dia', label: 'Diatonic' }, { id: 'chr', label: 'Chromatic' }, { id: 'enh', label: 'Enharmonic' }]);
      } else {
        round = { answer: rand(['A', 'B']) };
        answers([{ id: 'A', label: 'A is the piano third' }, { id: 'B', label: 'B is the piano third' }]);
      }
      round.done = false;
      $('#earReplay').disabled = false;
      play();
    }
    $('#earAnswers').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ans]'); if (!b || !round || round.done) return;
      round.done = true; total++;
      var ok = b.dataset.ans === round.answer;
      if (ok) score++;
      $$('.mm-answer', host).forEach(function (x) {
        if (x.dataset.ans === round.answer) x.classList.add('is-right');
        else if (x === b) x.classList.add('is-wrong');
      });
      var why = '';
      if (game === 'mode') {
        var M = MODES[round.answer];
        why = keyName(round.tonic) + ' ' + round.answer + ': listen for the ' + M.charLabel + ' (' + spell(round.tonic, M.steps)[M.char] + ').';
      } else if (game === 'genus') {
        why = { dia: 'Diatonic: two whole-tone-sized steps on top.', chr: 'Chromatic: a minor-third leap on top, then two half-steps.', enh: 'Enharmonic: a major-third leap on top, then two tiny quarter-tone steps.' }[round.answer];
      } else {
        why = 'The tempered third is 14 cents wider than pure 5:4, so it beats about 10 times a second.';
      }
      status('earFeedback', (ok ? '✓ Correct. ' : '✗ Not quite. ') + why);
      $('#earScore').textContent = 'Score: ' + score + ' / ' + total;
    });
    $$('[data-ear-game]', host).forEach(function (b) { b.addEventListener('click', function () { setGame(b.dataset.earGame); }); });
    $('#earPool').addEventListener('change', function () { setGame('mode'); });
    $('#earNew').addEventListener('click', newRound);
    $('#earReplay').addEventListener('click', play);
    setGame('mode');
  }

  /* ---------------------------------------------------------------- 11 playing lab */
  var SAILOR_DORIAN = [69, 69, 69, 69, 69, 69, 69, 62, 65, 69, 67, 67, 67, 67, 67, 67, 67, 60, 64, 67, 69, 69, 69, 69, 69, 69, 69, 71, 72, 74, 72, 69, 67, 64, 62, 62];
  var EXERCISES = [
    { id: 'greek-dorian', title: 'Greek Dorian, the Greek way: E down to E', goal: 'Play the Greek Dorian octave from the top down, the way Greek theorists listed it. These are white keys only.', notes: [76, 74, 72, 71, 69, 67, 65, 64] },
    { id: 'modern-dorian', title: 'Modern Dorian: D up to D', goal: 'Play today’s Dorian upward on white keys. Compare it with the Greek Dorian exercise: same key colors, different starting note.', notes: [62, 64, 65, 67, 69, 71, 72, 74] },
    { id: 'flip', title: 'The flip: Greek Phrygian is modern Dorian', goal: 'Play Greek Phrygian from the top down (D to D). These are the same keys as modern Dorian, under a different name.', notes: [74, 72, 71, 69, 67, 65, 64, 62] },
    { id: 'sailor-dorian', title: '“Drunken Sailor” in D Dorian', goal: 'A traditional sea shanty in Dorian. The B natural in line 3 is Dorian’s raised 6th.', notes: SAILOR_DORIAN, lines: [10, 20, 30] },
    { id: 'sailor-aeolian', title: '“Drunken Sailor” in D Aeolian', goal: 'The same tune with B♭, a black key, in line 3. Only one note changes.', notes: SAILOR_DORIAN.map(function (m) { return m === 71 ? 70 : m; }), lines: [10, 20, 30], flats: true },
    { id: 'lydian', title: 'F Lydian: find the raised 4th', goal: 'Play F to F on white keys. The B natural (♯4 above F) is Lydian’s characteristic note. Then play it again with B♭ to hear F major (Ionian).', notes: [65, 67, 69, 71, 72, 74, 76, 77] },
    { id: 'mixo', title: 'G Mixolydian riff', goal: 'Up the scale, then land on the ♭7 (F) and back to G. This move is common in rock.', notes: [67, 69, 71, 72, 74, 76, 77, 79, 77, 74, 77, 79] },
    { id: 'mode8', title: 'Church Mode 8: range D–d, final G', goal: 'Plagal modes sit around their final. Walk up the D–d range, then come down to end on the final, G.', notes: [62, 64, 65, 67, 69, 71, 72, 74, 72, 71, 69, 67] }
  ];
  function initPlay() {
    var host = $('#playLab'); if (!host) return;
    var ex = EXERCISES[0], pos = 0;
    var kb = new Keyboard($('#playKb'), { low: 60, high: 84, label: 'Playable keyboard', onPress: function (m) { check(m); } });
    $('#playPick').innerHTML = EXERCISES.map(function (e, i) { return '<option value="' + i + '">' + e.title + '</option>'; }).join('');
    function draw() {
      $('#playGoal').textContent = ex.goal;
      $('#playSeq').innerHTML = ex.notes.map(function (m, i) {
        return '<li class="' + (i < pos ? 'is-done' : i === pos ? 'is-next' : '') + (ex.lines && ex.lines.indexOf(i) >= 0 ? ' mm-seq-break' : '') + '">' + keyName(m, ex.flats) + '</li>';
      }).join('');
      kb.clear();
      if ($('#playHints').checked && pos < ex.notes.length) { kb.mark(ex.notes[pos], 'is-target'); kb.scrollTo(ex.notes[pos]); }
    }
    function load(i) { ex = EXERCISES[i]; pos = 0; draw(); status('playStatus', 'Press the first key: <b>' + keyName(ex.notes[0], ex.flats) + '</b>.'); }
    function check(m) {
      if (pos >= ex.notes.length) return;
      if (m === ex.notes[pos]) {
        pos++;
        if (pos === ex.notes.length) status('playStatus', '✓ Finished: “' + ex.title + '.” Try it without the hints, or choose the next exercise.');
        else status('playStatus', '✓ Next: <b>' + keyName(ex.notes[pos], ex.flats) + '</b>');
      } else {
        kb.flash(m, 'is-wrong');
        status('playStatus', 'That was ' + keyName(m, ex.flats) + '. Look for <b>' + keyName(ex.notes[pos], ex.flats) + '</b>' + (m > ex.notes[pos] ? ' (lower)' : ' (higher)') + '.');
      }
      draw();
    }
    $('#playPick').addEventListener('change', function () { load(+this.value); });
    $('#playHints').addEventListener('change', draw);
    $('#playReset').addEventListener('click', function () { load(+$('#playPick').value); });
    $('#playDemo').addEventListener('click', function () {
      Sound.stopAll();
      playSeq(ex.notes.map(function (m) { return { freq: etFreq(m), key: m }; }), { step: 0.34, onNote: function (i, n) { kb.flash(n.key); } });
    });
    var MAP = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ';': 76, "'": 77 };
    var held = {};
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      var tag = (e.target && e.target.tagName) || '';
      // Choosing an exercise leaves the focus on its menu; the piano keys still play from there.
      if (/INPUT|SELECT|TEXTAREA/.test(tag) && e.target.type !== 'checkbox' && e.target.id !== 'playPick') return;
      var m = MAP[e.key.toLowerCase()];
      if (m == null || held[m]) return;
      var r = host.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return; // only when the playing lab is on screen
      held[m] = true;
      e.preventDefault();
      kb.press(m);
    });
    document.addEventListener('keyup', function (e) { var m = MAP[(e.key || '').toLowerCase()]; if (m != null) held[m] = false; });
    load(0);
  }

  /* ---------------------------------------------------------------- 12 composition */
  function initCompose() {
    var host = $('#composeLab'); if (!host) return;
    var STEPS = 16, grid = new Array(STEPS).fill(null), playing = false, col = -1, timer = null;
    // The grid and its settings (scale, tonic, genus, tempo, drone) come back together after a reload.
    // Older saves were the grid array alone.
    var STORE = 'mm-compose-v1', settings = null;
    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (Array.isArray(saved) && saved.length === STEPS) grid = saved;
      else if (saved && Array.isArray(saved.grid) && saved.grid.length === STEPS) { grid = saved.grid; settings = saved; }
    } catch (e) { /* storage unavailable */ }
    grid = grid.map(function (d) { return Number.isInteger(d) && d >= 0 && d <= 7 ? d : null; });
    function setIf(sel, value) { var el = $(sel); if (!el || value == null) return; if (el.type === 'checkbox') el.checked = !!value; else if (el.tagName !== 'SELECT' || [].some.call(el.options, function (o) { return o.value === String(value); })) el.value = String(value); }
    if (settings) { setIf('#compScale', settings.scale); setIf('#compTonic', settings.tonic); setIf('#compGenus', settings.genus); setIf('#compTempo', settings.tempo); setIf('#compDrone', settings.drone); if ($('#compTempoOut')) $('#compTempoOut').textContent = $('#compTempo').value; }
    function save() {
      try { localStorage.setItem(STORE, JSON.stringify({ grid: grid, scale: $('#compScale').value, tonic: $('#compTonic').value, genus: $('#compGenus').value, tempo: $('#compTempo').value, drone: $('#compDrone').checked })); } catch (e) { /* storage unavailable */ }
    }
    function saveSettings() { save(); }
    function startDrone() { var sc = scale(); Sound.droneStart(sc.drone, { fifth: sc.droneFifth }); }
    ['#compScale', '#compTonic', '#compGenus', '#compTempo'].forEach(function (sel) { var el = $(sel); if (el) el.addEventListener('change', saveSettings); });
    /* Current scale: 8 notes ascending with freq + label + nearest key. */
    function scale(override) {
      var v = override || $('#compScale').value;
      if (v.indexOf('m:') === 0) {
        var mode = v.slice(2), t = +$('#compTonic').value, st = MODES[mode].steps.concat([12]), names = spell(t, st);
        return { title: names[0] + ' ' + mode, notes: st.map(function (s, i) { return { freq: etFreq(t + s), label: names[i] }; }), drone: etFreq(t - 12), droneFifth: hasFifth(MODES[mode].steps) };
      }
      var s = +v.slice(2), genus = $('#compGenus').value, ns = species(s, genus, 'ratio');
      return { title: 'Greek ' + SPECIES[s].name + ' (' + { dia: 'diatonic', chr: 'chromatic', enh: 'enharmonic' }[genus] + ')', notes: ns.map(function (n) { return { freq: n.freq, label: keyName(n.key) + (Math.abs(n.dev) >= 10 ? '<small>' + fmtCents(n.dev) + '</small>' : '') }; }), drone: ns[0].freq / 2,
        droneFifth: ns.some(function (n) { return Math.abs(1200 * Math.log2(n.freq / ns[0].freq) - 702) < 15; }) };
    }
    var gEl = $('#compGrid'), tab = { c: 0, d: 0 };
    function render() {
      var sc = scale(), h = '';
      for (var d = 7; d >= 0; d--) {
        h += '<div class="mm-row"><span class="mm-row-head"><b>' + (d + 1) + '</b> ' + sc.notes[d].label + '</span>';
        for (var c = 0; c < STEPS; c++) {
          h += '<button type="button" class="mm-cell' + (grid[c] === d ? ' is-on' : '') + (c % 4 === 0 ? ' is-beat' : '') + (c === col ? ' is-col' : '') + '" data-c="' + c + '" data-d="' + d + '" tabindex="' + (c === tab.c && d === tab.d ? 0 : -1) + '" aria-pressed="' + (grid[c] === d) + '" aria-label="Beat ' + (c + 1) + ', degree ' + (d + 1) + '"></button>';
        }
        h += '</div>';
      }
      gEl.innerHTML = h;
    }
    function highlightCol(c) {
      $$('.mm-cell.is-col', gEl).forEach(function (x) { x.classList.remove('is-col'); });
      $$('.mm-cell[data-c="' + c + '"]', gEl).forEach(function (x) { x.classList.add('is-col'); });
    }
    gEl.addEventListener('click', function (e) {
      var b = e.target.closest('.mm-cell'); if (!b) return;
      var c = +b.dataset.c, d = +b.dataset.d;
      grid[c] = grid[c] === d ? null : d;
      if (grid[c] != null) Sound.tone(scale().notes[d].freq, { dur: 0.7 });
      save(); drawColumn(c); setTab(c, d);
    });
    // Clicking a cell repaints its column in place: rebuilding the grid threw keyboard focus back to the page.
    function drawColumn(c) {
      $$('.mm-cell[data-c="' + c + '"]', gEl).forEach(function (x) {
        var on = grid[c] === +x.dataset.d;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', String(on));
      });
    }
    function cellAt(c, d) { return $('.mm-cell[data-c="' + c + '"][data-d="' + d + '"]', gEl); }
    function setTab(c, d) { cellAt(tab.c, tab.d).tabIndex = -1; tab = { c: c, d: d }; cellAt(c, d).tabIndex = 0; }
    // One tab stop for the 128 cells; arrows move between them.
    gEl.addEventListener('keydown', function (e) {
      var move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!move || !e.target.closest('.mm-cell')) return;
      e.preventDefault();
      setTab(Math.max(0, Math.min(STEPS - 1, tab.c + move[0])), Math.max(0, Math.min(7, tab.d + move[1])));
      cellAt(tab.c, tab.d).focus();
    });
    var runId = 0;
    function stop() {
      runId++; playing = false; col = -1; clearTimeout(timer); Sound.droneStop();
      $('#compPlay').textContent = '▶ Play loop'; highlightCol(-1);
    }
    function tick() {
      if (!playing) return;
      col = (col + 1) % STEPS;
      highlightCol(col);
      var d = grid[col], sc = scale();
      var stepSec = 60 / +$('#compTempo').value / 2;
      // Each note lasts about one step, so fast tempos don't blur into a pedal.
      if (d != null) Sound.tone(sc.notes[d].freq, { dur: Math.max(0.15, Math.min(0.9, stepSec * 1.1)) });
      timer = setTimeout(tick, stepSec * 1000);
    }
    $('#compPlay').addEventListener('click', function () {
      if (playing) { stop(); return; }
      Sound.stopAll();
      playing = true; col = -1;
      if ($('#compDrone').checked) startDrone();
      this.textContent = '■ Stop loop';
      var mine = ++runId;
      status('compStatus', grid.some(function (d) { return d != null; }) ? '' : 'The grid is empty. Click squares to add notes while it loops, or load the starter phrase.');
      Sound.ready().then(function () { if (playing && mine === runId) tick(); });
    });
    document.addEventListener('mm:stop', function () { if (playing) stop(); else highlightCol(-1); });
    $('#compTour').addEventListener('click', function () {
      stop(); Sound.stopAll();
      if (grid.every(function (d) { return d == null; })) { status('compStatus', 'Add some notes first, or load the starter phrase.'); return; }
      var stepDur = 60 / +$('#compTempo').value / 2, at = 0;
      // The tour visits Locrian too, so its drone is tonic and octave only.
      if ($('#compDrone').checked) Sound.droneStart(etFreq(+$('#compTonic').value - 12), { fifth: false });
      LADDER.forEach(function (m) {
        var sc = scale('m:' + m);
        Sound.later(function () { status('compStatus', 'Your phrase in <b>' + sc.title + '</b>'); }, at * 1000);
        grid.forEach(function (d, c) {
          if (d != null) Sound.tone(sc.notes[d].freq, { at: at + c * stepDur, dur: 0.6 });
          Sound.later(function () { highlightCol(c); }, (at + c * stepDur) * 1000);
        });
        at += STEPS * stepDur + 0.6;
      });
      Sound.later(function () { Sound.droneStop(); highlightCol(-1); status('compStatus', 'Tour finished. Which mode suited your melody best?'); }, at * 1000);
    });
    $('#compStarter').addEventListener('click', function () {
      grid = [0, null, 2, null, 4, 5, 4, null, 3, 2, 5, null, 4, 1, 0, null];
      save(); render(); status('compStatus', 'Starter phrase loaded. It touches degree 6, so Dorian and Aeolian sound clearly different.');
    });
    $('#compClear').addEventListener('click', function () { grid = new Array(STEPS).fill(null); save(); render(); });
    $('#compCopy').addEventListener('click', function () {
      var sc = scale();
      var txt = sc.title + ': ' + grid.map(function (d) { return d == null ? '–' : sc.notes[d].label.replace(/<[^>]+>/g, ' ').trim(); }).join(' ');
      var done = function () { status('compStatus', 'Copied: <code>' + txt + '</code>'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { status('compStatus', txt); });
      else status('compStatus', txt);
    });
    function showScaleControls() {
      var greek = $('#compScale').value.indexOf('g:') === 0;
      $('#compGenusWrap').hidden = !greek;
      $('#compTonicWrap').hidden = greek;
    }
    showScaleControls(); // a restored Greek scale needs its Genus menu, not the Tonic menu
    $('#compScale').addEventListener('change', function () {
      showScaleControls();
      if (playing && $('#compDrone').checked) startDrone();
      render();
    });
    ['#compTonic', '#compGenus'].forEach(function (s) { $(s).addEventListener('change', function () { if (playing && $('#compDrone').checked) startDrone(); render(); }); });
    $('#compTempo').addEventListener('input', function () { $('#compTempoOut').textContent = this.value; });
    $('#compDrone').addEventListener('change', function () { saveSettings(); if (!playing) return; if (this.checked) startDrone(); else Sound.droneStop(); });
    render();
  }

  /* ---------------------------------------------------------------- hero, quiz, globals */
  function initFirstTest() {
    $$('[data-first-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        Sound.stopAll();
        var mode = button.dataset.firstMode;
        var degrees = [0, 2, 4, 5, 6, 5, 4, 0];
        var notes = modeMidis(mode, 62);
        Sound.droneStart(etFreq(50));
        status('firstNow', 'Playing D ' + mode + ': same phrase, same D drone.');
        playSeq(degrees.map(function (d) { return { freq: etFreq(notes[d]) }; }), {
          step: 0.45, onDone: function () { Sound.droneStop(); status('firstNow', 'Finished D ' + mode + '. Compare the other version or reveal the explanation.'); }
        });
        noAudioNote('firstNow');
      });
    });
    $('#firstReveal').addEventListener('click', function () {
      $('#firstExplanation').hidden = false;
      var prediction = $('input[name="modePrediction"]:checked');
      status('firstNow', prediction ? (prediction.value === '6' ? 'Your prediction matches: degree 6 changes.' : 'Revise your prediction: degree 6 changes; degrees 2 and 7 stay the same.') : 'Compare B with B♭: degree 6 is the changing note.');
      this.setAttribute('aria-expanded', 'true');
    });
    $('#firstReveal').setAttribute('aria-expanded', 'false');
    $('#firstReveal').setAttribute('aria-controls', 'firstExplanation');
  }

  function initHero() {
    $$('[data-hero-play]').forEach(function (b) {
      b.addEventListener('click', function () {
        Sound.stopAll();
        var which = b.dataset.heroPlay, notes;
        if (which === 'greek') notes = species(4, 'dia', 'ratio').reverse().map(function (n) { return { freq: n.freq }; });
        else if (which === 'medieval') notes = whiteRange(62, 74).concat([72, 71, 69, 67, 65, 64, 62]).map(function (m) { return { freq: etFreq(m) }; });
        else { Sound.droneStart(etFreq(50)); notes = modeMidis('Dorian', 62).map(function (m) { return { freq: etFreq(m) }; }); }
        playSeq(notes, { step: 0.36, onDone: which === 'modern' ? Sound.droneStop : null });
      });
    });
  }
  function initQuiz() {
    var btn = $('#mmQuizCheck'); if (!btn) return;
    $('#mmQuiz').addEventListener('change', function (e) {
      var fs = e.target.closest('fieldset');
      if (fs) fs.classList.remove('is-right', 'is-wrong'); // a changed answer hasn't been checked yet
    });
    btn.addEventListener('click', function () {
      var sets = $$('#mmQuiz fieldset'), right = 0, unanswered = 0;
      sets.forEach(function (fs) {
        var c = $('input:checked', fs);
        fs.classList.remove('is-right', 'is-wrong');
        if (!c) { unanswered++; return; }
        if (c.value === 'correct') { right++; fs.classList.add('is-right'); } else fs.classList.add('is-wrong');
      });
      $('#mmQuizResult').textContent = right + ' of ' + sets.length + ' correct' + (unanswered ? ' (' + unanswered + ' unanswered)' : '') + '. ' + (right === sets.length ? 'You can tell all three meanings apart.' : unanswered === sets.length ? 'Choose an answer for each question first.' : 'Review the questions marked ✗, then check again.');
    });
  }
  function initGlobal() {
    $('#mmStop').addEventListener('click', Sound.stopAll);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') Sound.stopAll(); });
    $('#mmVolume').addEventListener('input', function () { Sound.setVolume(this.value / 100); });
    var names = $('#mmNames');
    names.addEventListener('change', function () { document.body.classList.toggle('mm-hide-names', !this.checked); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initGlobal(); initFirstTest(); initHero(); initQuiz();

    // Build the long lesson progressively. Each lab remains ready before it
    // enters the viewport, while startup is no longer one monolithic task.
    var labs = [
      ['genera', initGenus], ['species', initSpecies], ['ethos', initEthos],
      ['boethius', initChurch], ['modern', initModern], ['wild', initWild], ['melakarta', initMelakarta], ['temperament', initTuning],
      ['listen', initEar], ['play', initPlay], ['compose', initCompose]
    ].map(function (item) { return { id: item[0], init: item[1], done: false }; });
    function run(lab) {
      if (!lab || lab.done) return;
      lab.done = true;
      lab.init();
    }
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var lab = labs.find(function (item) { return item.id === entry.target.id; });
          run(lab); observer.unobserve(entry.target);
        });
      }, { rootMargin: '500px 0px' });
      labs.forEach(function (lab) { var section = document.getElementById(lab.id); if (section) observer.observe(section); });
    }
    var next = 0;
    function fillIdle() {
      while (next < labs.length && labs[next].done) next++;
      if (next >= labs.length) return;
      run(labs[next++]);
      scheduleIdle(fillIdle);
    }
    function scheduleIdle(fn) {
      if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 1800 });
      else setTimeout(fn, 120);
    }
    scheduleIdle(fillIdle);
  });

  window.MusicModes = { Sound, etFreq, species: species, tetrachord: tetrachord, gps: gps, MODES: MODES, spell: spell, VAMPS: VAMPS, triadOn: triadOn, melakarta: melakarta, melakartaNumber: melakartaNumber, MK_WEST: MK_WEST };
})();
