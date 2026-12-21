/* harmony-deck.js — Unified minimalist synth-style harmony & instrument translator.
 * Renders Bravura sheet music (MusicNotation), Roman numerals, Nashville numbers,
 * and playable diagrams for all 7 ClassroomOS instruments:
 *   Piano · Guitar · Ukulele · Kalimba · Violin · Saxophone · Drums
 *
 * Mount modes:
 *   - inline: <div data-harmony-deck="inline"></div>  (embedded in Chords & Extended Harmony)
 *   - dock:   <div data-harmony-dock="guitar"></div>  (collapsed 1-line strip on instrument lessons)
 *
 * Sync API:
 *   HarmonyDeck.update({ key, mode, degree, suffix, bass, root, notes, symbol })
 *   window.dispatchEvent(new CustomEvent('harmony:select', { detail: { symbol: 'G7' } }))
 */
(function (root) {
  'use strict';

  var LETTERS = 'CDEFGAB';
  var STEPS = [0, 2, 4, 5, 7, 9, 11];
  var KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'G♭'];
  var MODES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
  var SEVENTHS = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7♭5'];
  var ROLES = ['Home', 'Away', 'Color', 'Away', 'Pull', 'Color', 'Pull'];
  var CATALOG = [
    ['', 'Major', '1 3 5'], ['m', 'Minor', '1 ♭3 5'], ['dim', 'Diminished', '1 ♭3 ♭5'], ['aug', 'Augmented', '1 3 ♯5'],
    ['sus2', 'Suspended 2nd', '1 2 5'], ['sus4', 'Suspended 4th', '1 4 5'],
    ['6', 'Major 6th', '1 3 5 6'], ['m6', 'Minor 6th', '1 ♭3 5 6'],
    ['maj7', 'Major 7th', '1 3 5 7'], ['7', 'Dominant 7th', '1 3 5 ♭7'], ['m7', 'Minor 7th', '1 ♭3 5 ♭7'],
    ['m7♭5', 'Half-dim 7th', '1 ♭3 ♭5 ♭7'], ['dim7', 'Diminished 7th', '1 ♭3 ♭5 ♭♭7'], ['mMaj7', 'Minor maj7', '1 ♭3 5 7'],
    ['add9', 'Added 9th', '1 3 5 9'], ['6/9', 'Six nine', '1 3 5 6 9'], ['maj9', 'Major 9th', '1 3 5 7 9'],
    ['9', 'Dominant 9th', '1 3 5 ♭7 9'], ['m9', 'Minor 9th', '1 ♭3 5 ♭7 9'], ['7♭9', 'Dom ♭9', '1 3 5 ♭7 ♭9'],
    ['7♯9', 'Dom ♯9', '1 3 5 ♭7 ♯9'], ['11', 'Dominant 11th', '1 3 5 ♭7 9 11'], ['m11', 'Minor 11th', '1 ♭3 5 ♭7 9 11'],
    ['maj9♯11', 'Maj9♯11', '1 3 5 7 9 ♯11'], ['13', 'Dominant 13th', '1 3 5 ♭7 9 11 13'],
    ['maj13', 'Major 13th', '1 3 5 7 9 11 13'], ['m13', 'Minor 13th', '1 ♭3 5 ♭7 9 11 13']
  ];
  var INSTRUMENTS = [
    ['piano', 'Piano'],
    ['guitar', 'Guitar'],
    ['ukulele', 'Ukulele'],
    ['kalimba', 'Kalimba'],
    ['violin', 'Violin'],
    ['sax', 'Sax'],
    ['drums', 'Drums']
  ];
  var ROMAN_BASE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  var GUITAR_OPEN = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4
  var GUITAR_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
  var UKULELE_OPEN = [67, 60, 64, 69]; // G4 C4 E4 A4 (re-entrant high-G)
  var UKULELE_NAMES = ['G', 'C', 'E', 'A'];

  var GUITAR_OPEN_SHAPES = {
    'C': ['x', 3, 2, 0, 1, 0], 'Cmaj7': ['x', 3, 2, 0, 0, 0], 'C7': ['x', 3, 2, 3, 1, 0], 'Cadd9': ['x', 3, 2, 0, 3, 0],
    'D': ['x', 'x', 0, 2, 3, 2], 'Dm': ['x', 'x', 0, 2, 3, 1], 'D7': ['x', 'x', 0, 2, 1, 2], 'Dm7': ['x', 'x', 0, 2, 1, 1], 'Dmaj7': ['x', 'x', 0, 2, 2, 2], 'Dsus2': ['x', 'x', 0, 2, 3, 0], 'Dsus4': ['x', 'x', 0, 2, 3, 3],
    'E': [0, 2, 2, 1, 0, 0], 'Em': [0, 2, 2, 0, 0, 0], 'E7': [0, 2, 0, 1, 0, 0], 'Em7': [0, 2, 0, 0, 0, 0], 'Emaj7': [0, 2, 1, 1, 0, 0],
    'F': [1, 3, 3, 2, 1, 1], 'Fmaj7': ['x', 'x', 3, 2, 1, 0], 'Fm': [1, 3, 3, 1, 1, 1],
    'G': [3, 2, 0, 0, 0, 3], 'G7': [3, 2, 0, 0, 0, 1], 'Gmaj7': [3, 2, 0, 0, 0, 2], 'Gsus4': [3, 3, 0, 0, 1, 3],
    'A': ['x', 0, 2, 2, 2, 0], 'Am': ['x', 0, 2, 2, 1, 0], 'A7': ['x', 0, 2, 0, 2, 0], 'Am7': ['x', 0, 2, 0, 1, 0], 'Amaj7': ['x', 0, 2, 1, 2, 0], 'Asus2': ['x', 0, 2, 2, 0, 0], 'Asus4': ['x', 0, 2, 2, 3, 0],
    'B7': ['x', 2, 1, 2, 0, 2], 'Bm': ['x', 2, 4, 4, 3, 2], 'B': ['x', 2, 4, 4, 4, 2]
  };
  var UKULELE_OPEN_SHAPES = {
    'C': [0, 0, 0, 3], 'Cmaj7': [0, 0, 0, 2], 'C7': [0, 0, 0, 1], 'Cm': [0, 3, 3, 3], 'Cm7': [3, 3, 3, 3],
    'D': [2, 2, 2, 0], 'Dm': [2, 2, 1, 0], 'D7': [2, 2, 2, 3], 'Dm7': [2, 2, 1, 3], 'Dmaj7': [2, 2, 2, 4],
    'E': [4, 4, 4, 2], 'Em': [0, 4, 3, 2], 'E7': [1, 2, 0, 2], 'Em7': [0, 2, 0, 2],
    'F': [2, 0, 1, 0], 'Fmaj7': [2, 4, 1, 3], 'Fm': [1, 0, 1, 3], 'F7': [2, 3, 1, 3],
    'G': [0, 2, 3, 2], 'G7': [0, 2, 1, 2], 'Gm': [0, 2, 3, 1], 'Gm7': [0, 2, 1, 1], 'Gmaj7': [0, 2, 2, 2],
    'A': [2, 1, 0, 0], 'Am': [2, 0, 0, 0], 'A7': [0, 1, 0, 0], 'Am7': [0, 0, 0, 0], 'Amaj7': [1, 1, 0, 0],
    'Bb': [3, 2, 1, 1], 'Bm': [4, 2, 2, 2], 'B7': [2, 3, 2, 2], 'Bm7': [2, 2, 2, 2], 'Bm7b5': [2, 2, 1, 2]
  };
  // 17-tine C-major kalimba ordered visually left → right (alternating around center C4)
  var KALIMBA_TINES = [
    { midi: 86, label: '2″', name: 'D', oct: 6 },
    { midi: 83, label: '7′', name: 'B', oct: 5 },
    { midi: 79, label: '5′', name: 'G', oct: 5 },
    { midi: 76, label: '3′', name: 'E', oct: 5 },
    { midi: 72, label: '1′', name: 'C', oct: 5 },
    { midi: 69, label: '6', name: 'A', oct: 4 },
    { midi: 65, label: '4', name: 'F', oct: 4 },
    { midi: 62, label: '2', name: 'D', oct: 4 },
    { midi: 60, label: '1', name: 'C', oct: 4 },
    { midi: 64, label: '3', name: 'E', oct: 4 },
    { midi: 67, label: '5', name: 'G', oct: 4 },
    { midi: 71, label: '7', name: 'B', oct: 4 },
    { midi: 74, label: '2′', name: 'D', oct: 5 },
    { midi: 77, label: '4′', name: 'F', oct: 5 },
    { midi: 81, label: '6′', name: 'A', oct: 5 },
    { midi: 84, label: '1″', name: 'C', oct: 6 },
    { midi: 88, label: '3″', name: 'E', oct: 6 }
  ];

  // Drum comping patterns per harmonic role (8 eighth-note steps in 4/4; 1=hit, 2=accent)
  var DRUM_GROOVES = {
    Home: {
      note: 'Steady pocket anchors the tonic home.',
      bpm: 96,
      rows: [
        ['Ride', [1, 0, 1, 0, 1, 0, 1, 0], 'ride'],
        ['Snare', [0, 0, 2, 0, 0, 0, 2, 0], 'snare'],
        ['Kick', [2, 0, 0, 0, 1, 0, 0, 0], 'kick']
      ]
    },
    Away: {
      note: 'Lighter motion lifts the phrase away from home.',
      bpm: 100,
      rows: [
        ['Hat', [1, 1, 1, 1, 1, 1, 1, 1], 'hat'],
        ['Snare', [0, 0, 1, 0, 0, 0, 2, 0], 'snare'],
        ['Kick', [2, 0, 0, 1, 0, 0, 1, 0], 'kick']
      ]
    },
    Pull: {
      note: 'Syncopated ride bell builds tension toward resolution.',
      bpm: 106,
      rows: [
        ['Ride', [2, 0, 1, 1, 2, 0, 1, 1], 'ride'],
        ['Snare', [0, 0, 2, 0, 0, 1, 2, 0], 'snare'],
        ['Kick', [2, 0, 0, 0, 1, 0, 0, 1], 'kick']
      ]
    },
    Color: {
      note: 'Open space lets extended chord colors ring.',
      bpm: 88,
      rows: [
        ['Ride', [1, 0, 0, 1, 1, 0, 0, 1], 'ride'],
        ['Snare', [0, 0, 0, 0, 0, 0, 1, 0], 'snare'],
        ['Kick', [1, 0, 0, 0, 0, 1, 0, 0], 'kick']
      ]
    }
  };

  function mod(n, m) { return ((n % m) + m) % m; }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pc(note) {
    if (root.HarmonyMap) return root.HarmonyMap.pc(note);
    var acc = note.slice(1).replace(/b/g, '♭').replace(/#/g, '♯');
    var a = acc === '♭♭' ? -2 : acc === '♭' ? -1 : acc === '♯' ? 1 : acc === '♯♯' ? 2 : 0;
    return mod(STEPS[LETTERS.indexOf(note[0])] + a, 12);
  }
  function spell(rNote, deg, dist) {
    if (root.HarmonyMap) return root.HarmonyMap.spell(rNote, deg, dist);
    var i = (LETTERS.indexOf(rNote[0]) + deg - 1) % 7;
    var delta = mod(pc(rNote) + dist - STEPS[i] + 18, 12) - 6;
    return LETTERS[i] + (delta < 0 ? '♭' : '♯').repeat(Math.abs(delta));
  }
  function scaleOf(key, mode) {
    if (root.HarmonyMap) return root.HarmonyMap.scale(key, mode);
    return STEPS.map(function (_, i) {
      var d = (mode + i) % 7;
      return spell(key, d + 1, STEPS[d]);
    });
  }
  function normalizeKey(k) {
    return String(k || 'C').replace(/#/g, '♯').replace(/b/g, '♭');
  }
  function asciiChord(s) {
    return String(s || '').replace(/♯/g, '#').replace(/♭/g, 'b');
  }
  function catalogEntry(suffix) {
    var s = String(suffix || '');
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i][0] === s) return CATALOG[i];
    return CATALOG[0];
  }
  function parseSymbol(sym) {
    var s = normalizeKey(String(sym || 'C').trim());
    var slash = s.split('/');
    var head = slash[0], bassName = slash[1] || '';
    var m = /^([A-G][♯♭]?)(.*)$/.exec(head);
    if (!m) return null;
    var r = m[1], suf = m[2];
    var found = CATALOG.some(function (c) { return c[0] === suf; });
    if (!found && suf === '°') suf = 'dim';
    if (!found && suf === '+') suf = 'aug';
    if (!found && suf === 'ø7') suf = 'm7♭5';
    return { root: r, suffix: CATALOG.some(function (c) { return c[0] === suf; }) ? suf : '', bassName: bassName };
  }

  function buildNotes(rootName, suffix, bassIndex) {
    var entry = catalogEntry(suffix);
    var list = entry[2].split(' ').map(function (token) {
      var d = parseInt(token.replace(/[♭♯]/g, ''), 10);
      var dist = STEPS[(d - 1) % 7] + (d > 7 ? 12 : 0) +
        (token.indexOf('♭♭') === 0 ? -2 : token.indexOf('♭') === 0 ? -1 : token.indexOf('♯') === 0 ? 1 : 0);
      return { token: token, d: d, name: spell(rootName, d, dist), pitch: 48 + pc(rootName) + dist };
    });
    var b = Math.max(0, Math.min(Number(bassIndex) || 0, list.length - 1));
    for (var i = 0; i < b; i++) {
      var low = list.shift();
      while (low.pitch <= list[list.length - 1].pitch) low.pitch += 12;
      list.push(low);
    }
    while (list[0].pitch >= 60) list.forEach(function (n) { n.pitch -= 12; });
    return { notes: list, bass: b, entry: entry };
  }

  // Compute Roman numeral, Nashville number, and functional role against the home scale
  function analyze(st) {
    var sc = scaleOf(st.key, st.mode);
    var rootPC = pc(st.root);
    var degIdx = -1;
    for (var i = 0; i < 7; i++) if (pc(sc[i]) === rootPC) { degIdx = i; break; }
    var acc = '';
    if (degIdx < 0) {
      var tonicPC = pc(sc[0]);
      var diff = mod(rootPC - tonicPC, 12);
      var map = { 1: [1, '♭'], 3: [2, '♭'], 6: [3, '♯'], 8: [5, '♭'], 10: [6, '♭'] };
      var hit = map[diff] || [0, ''];
      degIdx = hit[0];
      acc = hit[1];
    }
    var suf = st.suffix || '';
    var isMin = /^m(?!aj)/.test(suf) || suf === 'dim' || suf === 'dim7';
    var isDim = suf === 'dim' || suf === 'dim7';
    var isHalfDim = suf === 'm7♭5';
    var isAug = suf === 'aug';
    var romanBase = isMin || isHalfDim ? ROMAN_BASE[degIdx].toLowerCase() : ROMAN_BASE[degIdx];
    var romanSuf = suf;
    if (suf === 'm') romanSuf = '';
    else if (suf === 'dim') romanSuf = '°';
    else if (suf === 'dim7') romanSuf = '°7';
    else if (suf === 'm7♭5') romanSuf = 'ø7';
    else if (suf === 'aug') romanSuf = '+';
    else if (/^m(?!aj)/.test(suf)) romanSuf = suf.slice(1);
    var roman = acc + romanBase + romanSuf;

    // Nashville number counts from the selected mode's tonic (1..7)
    var nashSuf = suf === 'dim' ? '°' : suf === 'aug' ? '+' : suf === 'm7♭5' ? 'ø7' : suf;
    var nashville = acc + (degIdx + 1) + nashSuf;

    var bassNote = st.bass > 0 && st.notes && st.notes[0] ? st.notes[0].name : '';
    var bassDegree = '';
    if (bassNote) {
      var bpc = pc(bassNote);
      var bi = sc.findIndex(function (n) { return pc(n) === bpc; });
      bassDegree = bi >= 0 ? '/' + (bi + 1) : '/' + bassNote;
      roman += '/' + bassNote;
      nashville += bassDegree;
    }
    var role = ROLES[(st.mode + degIdx) % 7] || 'Home';
    return { roman: roman, nashville: nashville, role: role, degIdx: degIdx, isDim: isDim, isAug: isAug, scale: sc };
  }

  // ── Audio playback (AudioKit + MusicSynth if present, Web Audio fallback) ──
  var _actx = null, _out = null, _drumTimer = null, _drumStep = -1;
  function stopAudio() {
    if (_drumTimer) { clearInterval(_drumTimer); _drumTimer = null; }
    _drumStep = -1;
    if (_out) { try { _out.disconnect(); } catch (_) {} _out = null; }
    document.querySelectorAll('.hd-drum-step.is-now').forEach(function (el) { el.classList.remove('is-now'); });
  }
  function getCtx() {
    if (root.AudioKit && root.AudioKit.context) {
      var c = root.AudioKit.context();
      if (c) return c;
    }
    if (!_actx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (AC) _actx = new AC();
    }
    return _actx;
  }
  function playPitches(midis, opts) {
    stopAudio();
    if (!midis || !midis.length) return;
    opts = opts || {};
    var spread = opts.spread || 0;
    var dur = opts.duration || 1.3;
    var inst = opts.instrument || 'piano';
    if (root.AudioKit && root.AudioKit.note && root.MusicSynth && root.MusicSynth.prepare) {
      var ctx0 = getCtx();
      if (ctx0) {
        Promise.resolve(root.AudioKit.resume && root.AudioKit.resume())
          .then(function () { return root.MusicSynth.prepare(ctx0, [{ instrument: inst, pitches: midis }]); })
          .then(function () {
            var now = ctx0.currentTime + 0.02;
            midis.forEach(function (m, i) {
              root.AudioKit.note({ instrument: inst, midi: m, velocity: midis.length > 1 ? 0.52 : 0.72, at: now + i * spread, duration: dur });
            });
          })
          .catch(function () { fallbackTone(midis, spread, dur); });
        return;
      }
    }
    fallbackTone(midis, spread, dur);
  }
  function fallbackTone(midis, spread, dur) {
    try {
      var c = getCtx();
      if (!c) return;
      if (c.state === 'suspended') c.resume();
      var bus = _out = c.createGain();
      bus.connect(c.destination);
      var t0 = c.currentTime + 0.02;
      midis.forEach(function (m, i) {
        var osc = c.createOscillator(), g = c.createGain(), t = t0 + i * spread;
        osc.type = 'triangle';
        osc.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g).connect(bus);
        osc.start(t); osc.stop(t + dur + 0.02);
      });
    } catch (_) {}
  }
  function playDrumHit(type, accent) {
    try {
      var c = getCtx();
      if (!c) return;
      if (c.state === 'suspended') c.resume();
      var t = c.currentTime + 0.005;
      var vol = accent ? 0.24 : 0.14;
      if (type === 'kick') {
        var osc = c.createOscillator(), g = c.createGain();
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        g.gain.setValueAtTime(vol * 1.4, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(g).connect(c.destination); osc.start(t); osc.stop(t + 0.19);
      } else {
        var len = Math.floor(c.sampleRate * (type === 'snare' ? 0.12 : type === 'ride' ? 0.16 : 0.05));
        var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        var src = c.createBufferSource(); src.buffer = buf;
        var flt = c.createBiquadFilter();
        flt.type = type === 'snare' ? 'bandpass' : 'highpass';
        flt.frequency.value = type === 'snare' ? 1800 : type === 'ride' ? 5500 : 7500;
        var gn = c.createGain();
        gn.gain.setValueAtTime(vol * (type === 'ride' ? 0.65 : 0.8), t);
        gn.gain.exponentialRampToValueAtTime(0.001, t + len / c.sampleRate);
        src.connect(flt).connect(gn).connect(c.destination); src.start(t);
      }
    } catch (_) {}
  }

  // ── Chord voicing search (Guitar & Ukulele) ──
  function voicingScore(frets, open, reqPCs, bassPC, notes) {
    var pos = frets.filter(function (f) { return typeof f === 'number' && f > 0; });
    var span = pos.length ? Math.max.apply(null, pos) - Math.min.apply(null, pos) : 0;
    var maxF = pos.length ? Math.max.apply(null, pos) : 0;
    var muted = frets.filter(function (f) { return f === 'x'; }).length;
    var present = {};
    notes.forEach(function (n) { present[mod(n, 12)] = true; });
    var missing = reqPCs.filter(function (p) { return !present[p]; }).length;
    var bassOk = notes.length && mod(Math.min.apply(null, notes), 12) === bassPC ? 0 : 12;
    return missing * 20 + bassOk + maxF * 1.4 + span * 1.8 + muted * 2.5;
  }
  function findGrip(rootPC, intervals, bassPC, open, openShapes, symKey, maxFret) {
    var reqPCs = intervals.map(function (iv) { return mod(rootPC + iv, 12); });
    if (openShapes[symKey]) {
      var sh = openShapes[symKey];
      var sNotes = [];
      sh.forEach(function (f, i) { if (typeof f === 'number') sNotes.push(open[i] + f); });
      var allMatch = reqPCs.every(function (p) { return sNotes.some(function (n) { return mod(n, 12) === p; }); });
      var noExtra = sNotes.every(function (n) { return reqPCs.indexOf(mod(n, 12)) >= 0; });
      // High-G ukulele is re-entrant (G4 sits above C4), so standard open root-position
      // shapes (like G7 = 0·2·1·2) legitimately have another chord tone as lowest pitch.
      var reEntrant = open === UKULELE_OPEN && bassPC === rootPC;
      if (allMatch && noExtra && (reEntrant || mod(Math.min.apply(null, sNotes), 12) === bassPC)) return sh.slice();
    }
    // For extended chords (5+ notes) on 4- or 6-string necks, prioritize guide tones (R, 3, 7, top ext)
    var corePCs = reqPCs.length > open.length ? [reqPCs[0], reqPCs[1], reqPCs[3] != null ? reqPCs[3] : reqPCs[2], reqPCs[reqPCs.length - 1]].filter(function (v, i, a) { return v != null && a.indexOf(v) === i; }) : reqPCs;
    var allowed = {};
    reqPCs.forEach(function (p) { allowed[p] = true; });
    allowed[bassPC] = true;
    var best = null, bestScore = Infinity;
    var winCount = open.length === 4 ? 7 : 6;
    for (var start = 1; start <= Math.min(maxFret - 3, winCount); start++) {
      var end = start + 3;
      var opts = open.map(function (o) {
        var list = [];
        if (allowed[mod(o, 12)]) list.push(0);
        for (var f = start; f <= end; f++) if (allowed[mod(o + f, 12)]) list.push(f);
        if (list.length === 0 || open.length === 6) list.push('x');
        return list.slice(0, 3);
      });
      var cur = new Array(open.length);
      var tries = 0;
      (function dfs(s, mutes) {
        if (++tries > 900) return;
        if (s === open.length) {
          var played = [];
          for (var i = 0; i < open.length; i++) if (typeof cur[i] === 'number') played.push(open[i] + cur[i]);
          if (played.length < Math.min(3, open.length)) return;
          var score = voicingScore(cur, open, corePCs, bassPC, played);
          if (score < bestScore) { bestScore = score; best = cur.slice(); }
          return;
        }
        var maxMutes = open.length === 6 ? 2 : 0;
        for (var k = 0; k < opts[s].length; k++) {
          var v = opts[s][k];
          if (v === 'x' && mutes >= maxMutes) continue;
          cur[s] = v;
          dfs(s + 1, mutes + (v === 'x' ? 1 : 0));
        }
      })(0, 0);
    }
    return best;
  }

  // ── SVG Renderers ──
  function miniClefSVG(clefName) {
    var MN = root.MusicNotation;
    if (!MN) return clefName === 'bass' ? '𝄢' : '𝄞';
    var isBass = clefName === 'bass';
    // Bass clef anchor sits on step 6 (top F line), so bottomY must leave room below y=0.
    return '<svg class="hd-clef-icon" viewBox="0 0 20 22" aria-hidden="true">' +
      MN.clef(isBass ? 'bass' : 'treble', isBass ? 3 : 4, isBass ? 24 : 15, isBass ? 3 : 2.3) +
      '</svg>';
  }

  function renderStaffSVG(notes, clefName, rootName, layoutMode, isInverted) {
    var MN = root.MusicNotation;
    if (!MN) return '<p class="hd-foot">Notation module unavailable.</p>';
    var isBass = clefName === 'bass';
    var isSpread = layoutMode === 'spread';
    var refStep = isBass ? 18 : 30; // F3 bottom line for bass, E4 bottom line for treble
    var sp = 10, half = sp / 2;

    // Parse written diatonic steps preserving the exact voicing order (so inversions stay on bottom)
    var raw = notes.map(function (n, idx) {
      var accStr = n.name.slice(1);
      var accVal = accStr === '♭♭' ? -2 : accStr === '♭' ? -1 : accStr === '♯' ? 1 : accStr === '♯♯' ? 2 : null;
      var oct = MN.writtenOctave(n.pitch, n.name[0], accVal || 0);
      var diat = oct * 7 + LETTERS.indexOf(n.name[0]);
      return {
        n: n,
        diat: diat,
        accVal: accVal,
        isRoot: n.name === rootName,
        isExt: n.d > 7,
        isBassNote: !!isInverted && idx === 0
      };
    });

    // Shift the WHOLE chord together by octaves so its center sits nearest the middle line (step 4)
    var minDiat = Math.min.apply(null, raw.map(function (p) { return p.diat; }));
    var maxDiat = Math.max.apply(null, raw.map(function (p) { return p.diat; }));
    var midStep = (minDiat + maxDiat) / 2 - refStep;
    var octShift = Math.round((4 - midStep) / 7);
    var parsed = raw.map(function (p) {
      return {
        n: p.n,
        step: (p.diat + octShift * 7) - refStep,
        accVal: p.accVal,
        isRoot: p.isRoot,
        isExt: p.isExt,
        isBassNote: p.isBassNote
      };
    }).sort(function (a, b) { return a.step - b.step; });

    var W = 286;
    var left = 8;
    var staffRight = isSpread ? W - 10 : 178;
    var minStep = Math.min(0, parsed[0].step);
    var maxStep = Math.max(8, parsed[parsed.length - 1].step);
    var minVisualStep = minStep;
    if (isSpread) {
      // Account for downward stems (3.5 spaces = 7 steps) so labels never touch stem tips
      parsed.forEach(function (p) { if (p.step >= 4) minVisualStep = Math.min(minVisualStep, p.step - 7); });
    }
    var padTop = Math.max(16, (maxStep - 8) * half + 14);
    var padBot = Math.max(isSpread ? 30 : 16, (-minVisualStep) * half + (isSpread ? 26 : 14));
    var topY = padTop;
    var bottomY = topY + 4 * sp;
    var H = bottomY + padBot;

    var o = [];
    // Measure staff lines + subtle opening/closing barlines
    for (var ln = 0; ln < 5; ln++) {
      var ly = topY + ln * sp;
      o.push('<line x1="' + left + '" y1="' + ly + '" x2="' + staffRight + '" y2="' + ly + '" stroke="var(--hd-screen-muted)" stroke-width="0.95"/>');
    }
    o.push('<line x1="' + left + '" y1="' + topY + '" x2="' + left + '" y2="' + bottomY + '" stroke="var(--hd-screen-muted)" stroke-width="1.25"/>');
    o.push('<line x1="' + staffRight + '" y1="' + topY + '" x2="' + staffRight + '" y2="' + bottomY + '" stroke="var(--hd-screen-muted)" stroke-width="' + (isSpread ? '1.25' : '1.1') + '"/>');
    o.push(MN.clef(isBass ? 'bass' : 'treble', 15, bottomY, half));

    if (isSpread) {
      // Sequential arpeggio reading: one crisp horizontal column per chord tone
      var startX = 62, endX = staffRight - 20;
      var stepX = parsed.length > 1 ? (endX - startX) / (parsed.length - 1) : 0;
      var labelY = Math.max(bottomY + 15, bottomY - minVisualStep * half + 11);
      parsed.forEach(function (p, i) {
        var nx = parsed.length > 1 ? startX + i * stepX : (startX + endX) / 2;
        var ny = bottomY - p.step * half;
        var color = p.isRoot ? 'var(--hd-root-ink)' : p.isExt ? 'var(--hd-ext-ink)' : 'var(--hd-screen-ink)';
        var cls = p.isRoot ? 'hd-note-root' : p.isExt ? 'hd-note-ext' : '';
        MN.ledgerSteps(p.step).forEach(function (ls) {
          var lgy = bottomY - ls * half;
          o.push('<line x1="' + (nx - 8) + '" y1="' + lgy + '" x2="' + (nx + 8) + '" y2="' + lgy + '" stroke="var(--hd-screen-muted)" stroke-width="0.95"/>');
        });
        if (p.accVal !== null) {
          o.push(MN.accidental(p.accVal, nx - 14.5, ny, sp, cls));
        }
        o.push('<g data-hd-midi="' + p.n.pitch + '" class="' + cls + '">' +
          MN.note(nx, ny, sp, 1, false, p.step < 4) +
          '<title>' + esc(p.n.name + ' · ' + p.n.token) + '</title></g>');
        var roleTxt = p.isRoot ? 'R' : p.n.token;
        o.push('<text x="' + nx.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" font-size="8.4" font-weight="800" fill="' + color + '">' + esc(p.n.name) + '</text>');
        o.push('<text x="' + nx.toFixed(1) + '" y="' + (labelY + 9.5).toFixed(1) + '" text-anchor="middle" font-size="6.8" font-weight="700" fill="' + (p.isBassNote ? 'var(--hd-root-ink)' : 'var(--hd-screen-muted)') + '">' + esc(p.isBassNote ? roleTxt + '↓' : roleTxt) + '</text>');
      });
      return '<svg class="hd-staff-svg" viewBox="0 0 ' + W + ' ' + Math.round(H) + '" role="img" aria-label="Chord tones spread as an arpeggio">' + o.join('') + '</svg>';
    }

    // Stack mode: engraved closed chord inside measure + clean collision-free callout margin
    var noteX = 114;
    var ledgers = {};
    parsed.forEach(function (p) {
      MN.ledgerSteps(p.step).forEach(function (ls) { ledgers[ls] = true; });
    });
    Object.keys(ledgers).forEach(function (k) {
      var y = bottomY - Number(k) * half;
      o.push('<line x1="' + (noteX - 11) + '" y1="' + y + '" x2="' + (noteX + 20) + '" y2="' + y + '" stroke="var(--hd-screen-muted)" stroke-width="0.95"/>');
    });

    // Horizontal second offsets + smart accidental column packing (closest column first)
    var prevStep = -99, offsetRight = false;
    var accColumns = []; // stores last occupied step per column (index 0 = closest to notehead)
    var drawItems = parsed.map(function (p) {
      offsetRight = p.step - prevStep === 1 && !offsetRight;
      prevStep = p.step;
      var nx = noteX + (offsetRight ? 11.2 : 0);
      var ny = bottomY - p.step * half;
      var accLane = -1;
      if (p.accVal !== null) {
        accLane = 0;
        while (accColumns[accLane] !== undefined && Math.abs(p.step - accColumns[accLane]) < 3.6) accLane++;
        accColumns[accLane] = p.step;
      }
      return { p: p, nx: nx, ny: ny, accLane: accLane };
    });

    // Collision-free vertical label layout in the clean margin right of the barline
    var minLabelGap = 13.8;
    var callouts = drawItems.map(function (it) {
      return { it: it, y: it.ny };
    });
    for (var i = 1; i < callouts.length; i++) {
      // parsed is ascending step => descending y
      if (callouts[i - 1].y - callouts[i].y < minLabelGap) {
        var push = (minLabelGap - (callouts[i - 1].y - callouts[i].y)) / 2;
        callouts[i - 1].y += push;
        callouts[i].y -= push;
      }
    }
    // Second forward/backward clamp inside SVG height so badges never clip
    var topBound = 8, botBound = H - 8;
    for (var j = callouts.length - 2; j >= 0; j--) {
      if (callouts[j].y - callouts[j + 1].y < minLabelGap) callouts[j].y = callouts[j + 1].y + minLabelGap;
    }
    if (callouts.length && callouts[0].y > botBound) {
      var shiftUp = callouts[0].y - botBound;
      callouts.forEach(function (c) { c.y -= shiftUp; });
    }
    if (callouts.length && callouts[callouts.length - 1].y < topBound) {
      var shiftDn = topBound - callouts[callouts.length - 1].y;
      callouts.forEach(function (c) { c.y += shiftDn; });
    }
    // Expand SVG height gracefully if 7 stacked pills need a hair more space
    if (callouts.length) {
      var maxY = callouts[0].y + 8;
      if (maxY > H) H = maxY;
    }

    // Subtle leader lines first (behind noteheads & pills)
    var pillX = staffRight + 10;
    var pillW = 84;
    callouts.forEach(function (c) {
      var it = c.it, p = it.p;
      var leadCol = p.isRoot ? '#58a898' : p.isExt ? '#dfa44f' : '#b7c7c3';
      o.push('<path d="M' + (it.nx + 9).toFixed(1) + ' ' + it.ny.toFixed(1) +
        ' H' + (staffRight + 2) +
        ' L' + pillX + ' ' + c.y.toFixed(1) +
        '" fill="none" stroke="' + leadCol + '" stroke-width="0.9" stroke-dasharray="2 2"/>');
    });

    // Noteheads + accidentals
    drawItems.forEach(function (it) {
      var p = it.p;
      var cls = p.isRoot ? 'hd-note-root' : p.isExt ? 'hd-note-ext' : '';
      if (it.accLane >= 0) {
        var ax = noteX - 18.5 - it.accLane * 9.5;
        o.push(MN.accidental(p.accVal, ax, it.ny, sp, cls));
      }
      o.push('<g data-hd-midi="' + p.n.pitch + '" class="' + cls + '">' +
        MN.note(it.nx, it.ny, sp, 4) +
        '<title>' + esc(p.n.name + ' · ' + p.n.token) + '</title></g>');
    });

    // Clean right-hand margin callout pills (never crossed by staff lines!)
    callouts.forEach(function (c) {
      var p = c.it.p;
      var bg = p.isRoot ? 'var(--hd-root-soft)' : p.isExt ? 'var(--hd-ext-soft)' : 'var(--hd-soft)';
      var border = p.isRoot ? 'var(--hd-root-ink)' : p.isExt ? 'var(--hd-ext-ink)' : 'var(--hd-edge)';
      var ink = 'var(--hd-screen-ink)';
      var role = p.isRoot ? 'R' : p.n.token;
      var tag = p.isBassNote ? role + ' · B' : role;
      var py = c.y - 6.2;
      o.push('<g data-hd-midi="' + p.n.pitch + '">' +
        '<rect x="' + pillX + '" y="' + py.toFixed(1) + '" width="' + pillW + '" height="12.4" rx="4" fill="' + bg + '" stroke="' + border + '" stroke-width="0.8"/>' +
        '<text x="' + (pillX + 6) + '" y="' + (c.y + 2.9).toFixed(1) + '" font-size="8.4" font-weight="800" fill="' + ink + '">' + esc(p.n.name) + '</text>' +
        '<text x="' + (pillX + pillW - 6) + '" y="' + (c.y + 2.7).toFixed(1) + '" text-anchor="end" font-size="7.4" font-weight="800" fill="' + ink + '" opacity="0.88">' + esc(tag) + '</text>' +
        '<title>' + esc(p.n.name + ' · ' + p.n.token + (p.isBassNote ? ' (bass)' : '')) + '</title></g>');
    });

    return '<svg class="hd-staff-svg" viewBox="0 0 ' + W + ' ' + Math.round(H) + '" role="img" aria-label="Sheet music chord stack with labeled tones">' + o.join('') + '</svg>';
  }

  function renderPianoSVG(notes, rootPC) {
    var pcs = {};
    notes.forEach(function (n) { pcs[mod(n.pitch, 12)] = n; });
    var start = Math.floor(notes[0].pitch / 12) * 12;
    var end = start + 23;
    if (notes[notes.length - 1].pitch > end) end += 12;
    var whites = [];
    for (var m = start; m <= end; m++) if ([0, 2, 4, 5, 7, 9, 11].indexOf(mod(m, 12)) >= 0) whites.push(m);
    var W = 420, H = 112, kw = W / whites.length;
    var activeSet = {};
    notes.forEach(function (n) { activeSet[n.pitch] = n; });
    var o = [];
    function key(midi, x, w, h, black) {
      var hit = activeSet[midi] || (!Object.keys(activeSet).length && pcs[mod(midi, 12)]);
      var isRoot = hit && mod(midi, 12) === rootPC;
      var isExt = hit && hit.d > 7;
      var fill = hit ? (isRoot ? '#176153' : isExt ? '#f6c96c' : '#8fd8c7') : (black ? '#192a29' : '#fffdf7');
      var txt = hit ? (isRoot ? '#fff' : '#122a28') : '';
      // SVG ignores background-color; it tells contrast checkers what the label really sits on.
      o.push('<g data-hd-midi="' + midi + '"' + (hit ? ' style="background-color:' + fill + '"' : '') + '><rect x="' + x.toFixed(1) + '" y="1" width="' + w.toFixed(1) + '" height="' + h + '" rx="2" fill="' + fill + '" stroke="var(--hd-screen-ink)" stroke-width="1"/>');
      if (hit) {
        o.push('<text x="' + (x + w / 2).toFixed(1) + '" y="' + (h - 9) + '" text-anchor="middle" font-size="' + (black ? 9 : 10.5) + '" font-weight="800" fill="' + txt + '">' + esc(hit.name) + '</text>');
      }
      o.push('</g>');
    }
    whites.forEach(function (m, i) { key(m, i * kw, kw, H - 4, false); });
    whites.forEach(function (m, i) { if ([0, 2, 5, 7, 9].indexOf(mod(m, 12)) >= 0 && m < end) key(m + 1, (i + 1) * kw - kw * 0.32, kw * 0.64, H * 0.62, true); });
    return {
      html: '<svg class="hd-svg-wide" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Piano keyboard voicing">' + o.join('') + '</svg>',
      pitches: notes.map(function (n) { return n.pitch; }),
      foot: 'Dark = root · Teal = chord · Gold = 9/11/13. Tap any key.'
    };
  }

  function renderNeckSVG(label, open, names, frets, rootPC) {
    if (!frets) {
      return {
        html: '<p class="hd-foot">No compact 4-fret shape found. Hear the arpeggio or try Piano/Violin.</p>',
        pitches: [],
        foot: 'Use Piano or Violin to inspect every extended tone.'
      };
    }
    var nStr = open.length;
    var sp = nStr === 4 ? 32 : 24, left = 36, right = left + (nStr - 1) * sp;
    var W = right + 28, topY = 26, fretH = 22, H = topY + 4 * fretH + 22;
    var pos = frets.filter(function (f) { return typeof f === 'number' && f > 0; });
    var first = !pos.length || Math.max.apply(null, pos) <= 4 ? 1 : Math.min.apply(null, pos);
    var o = [];
    for (var f = 0; f <= 4; f++) {
      o.push('<line x1="' + left + '" y1="' + (topY + f * fretH) + '" x2="' + right + '" y2="' + (topY + f * fretH) + '" stroke="var(--hd-screen-ink)" stroke-width="' + (f === 0 && first === 1 ? 3.5 : 1) + '"/>');
    }
    if (first > 1) o.push('<text x="6" y="' + (topY + fretH * 0.65) + '" font-size="10" font-weight="800" fill="var(--hd-screen-ink)">' + first + 'fr</text>');
    var played = [];
    frets.forEach(function (fr, i) {
      var x = left + i * sp;
      o.push('<line x1="' + x + '" y1="' + topY + '" x2="' + x + '" y2="' + (topY + 4 * fretH) + '" stroke="var(--hd-screen-muted)" stroke-width="' + (1 + (nStr - 1 - i) * 0.22).toFixed(2) + '"/>');
      if (fr === 'x') {
        o.push('<text x="' + x + '" y="' + (topY - 9) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--hd-screen-muted)">×</text>');
      } else {
        var midi = open[i] + fr;
        played.push(midi);
        var isR = mod(midi, 12) === rootPC;
        if (fr === 0) {
          o.push('<circle data-hd-midi="' + midi + '" cx="' + x + '" cy="' + (topY - 12) + '" r="5" fill="' + (isR ? 'var(--hd-root-ink)' : 'none') + '" stroke="var(--hd-root-ink)" stroke-width="1.6"/>');
        } else {
          var cy = topY + (fr - first + 0.5) * fretH;
          o.push('<g data-hd-midi="' + midi + '"><circle cx="' + x + '" cy="' + cy + '" r="8" fill="' + (isR ? 'var(--hd-root-ink)' : 'var(--hd-screen-ink)') + '"/>' +
            (isR ? '<text x="' + x + '" y="' + (cy + 3.2) + '" text-anchor="middle" font-size="8.5" font-weight="800" fill="var(--hd-screen)">R</text>' : '') + '</g>');
        }
      }
      o.push('<text x="' + x + '" y="' + (topY + 4 * fretH + 14) + '" text-anchor="middle" font-size="10" font-weight="800" fill="var(--hd-screen-ink)">' + names[i] + '</text>');
    });
    return {
      html: '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + ' chord diagram">' + o.join('') + '</svg>',
      pitches: played,
      foot: 'Frets: ' + frets.map(function (f) { return f === 'x' ? '×' : f; }).join(' · ') + ' (○ open · R root)'
    };
  }

  function renderKalimbaSVG(notes, rootPC) {
    var pcs = {};
    notes.forEach(function (n) { pcs[mod(n.pitch, 12)] = n; });
    var W = 408, H = 122, tw = 19, gap = 4, startX = (W - (KALIMBA_TINES.length * (tw + gap) - gap)) / 2;
    var o = ['<rect x="6" y="4" width="' + (W - 12) + '" height="18" rx="4" fill="#2a3d3b"/>'];
    var played = [], matchedPCs = {};
    KALIMBA_TINES.forEach(function (t, i) {
      var dist = Math.abs(i - 8);
      var len = 94 - dist * 6.5;
      var x = startX + i * (tw + gap);
      var hit = pcs[mod(t.midi, 12)];
      var isR = hit && mod(t.midi, 12) === rootPC;
      if (hit) { matchedPCs[mod(t.midi, 12)] = true; if (t.oct === 4 || (t.oct === 5 && played.length < 5)) played.push(t.midi); }
      var fill = hit ? (isR ? '#176153' : hit.d > 7 ? '#f6c96c' : '#8fd8c7') : '#dfe6e4';
      var ink = hit && isR ? '#fff' : '#173330';
      o.push('<g data-hd-midi="' + t.midi + '"><rect x="' + x.toFixed(1) + '" y="18" width="' + tw + '" height="' + len.toFixed(1) + '" rx="4" fill="' + fill + '" stroke="#35524e" stroke-width="0.9"/>' +
        '<text x="' + (x + tw / 2).toFixed(1) + '" y="' + (len + 4).toFixed(1) + '" text-anchor="middle" font-size="8.5" font-weight="800" fill="' + ink + '">' + esc(t.label) + '</text>' +
        '<text x="' + (x + tw / 2).toFixed(1) + '" y="' + (len + 14).toFixed(1) + '" text-anchor="middle" font-size="7.5" font-weight="700" fill="' + ink + '">' + t.name + '</text></g>');
    });
    var missing = notes.filter(function (n) { return !matchedPCs[mod(n.pitch, 12)]; }).map(function (n) { return n.name; });
    return {
      html: '<svg class="hd-svg-wide" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="17-tine C-major kalimba chord tones">' + o.join('') + '</svg>',
      pitches: Array.from(new Set(played)).sort(function (a, b) { return a - b; }),
      foot: missing.length ? 'C-major tines · Outside tuning: ' + missing.join(', ') : 'All chord tones ring on C-major tines. Tap to pluck.'
    };
  }

  function renderViolinSVG(notes, rootPC) {
    var ivs = [], labels = [];
    notes.forEach(function (n) {
      ivs.push(mod(n.pitch - rootPC, 12));
      labels.push(n.d === 1 ? 'R' : n.token);
    });
    var FBV = root.FakeBookViolin;
    if (FBV && FBV.draw) {
      var map = FBV.toneMap(ivs, labels);
      var svg = FBV.draw(rootPC, map, 'Violin first position chord tones').replace(/data-vm=/g, 'data-hd-midi=');
      return {
        html: svg,
        pitches: FBV.climb(rootPC, ivs, false),
        foot: '1st position G–D–A–E · ↓ low · ↑ high · Tap any tone.'
      };
    }
    // Minimal inline fallback matching FakeBookViolin geometry
    var OPEN = [55, 62, 69, 76], NAMES = ['G', 'D', 'A', 'E'], FING = [[0, ''], [1, '↓'], [1, ''], [2, '↓'], [2, ''], [3, ''], [3, '↑'], [4, '']];
    var map2 = {};
    ivs.forEach(function (iv, i) { map2[iv] = { label: labels[i], root: iv === 0 }; });
    var nutX = 48, colW = 54, W = nutX + 7 * colW + 14, H = 136, strY = [114, 86, 58, 30];
    var xOf = function (off) { return off === 0 ? nutX - 18 : nutX + (off - 0.5) * colW; };
    var o = ['<rect class="fb-vv-board" x="' + (nutX - 4) + '" y="16" width="' + (7 * colW + 8) + '" height="112" rx="7"/>'];
    for (var k = 1; k <= 7; k++) o.push('<text class="fb-vv-col" x="' + xOf(k) + '" y="10">' + FING[k][0] + FING[k][1] + '</text>');
    o.push('<line class="fb-vv-nut" x1="' + nutX + '" y1="16" x2="' + nutX + '" y2="128"/>');
    strY.forEach(function (y, s) {
      o.push('<line class="fb-vv-string" x1="' + nutX + '" y1="' + y + '" x2="' + (W - 10) + '" y2="' + y + '" stroke-width="' + (1 + (3 - s) * 0.4).toFixed(1) + '"/>');
      o.push('<text class="fb-vv-tag" x="14" y="' + y + '">' + NAMES[s] + '</text>');
    });
    var climb = [];
    for (var s = 0; s < 4; s++) {
      for (var off = 0; off <= 7; off++) {
        var t = map2[mod(OPEN[s] + off - rootPC, 12)];
        if (!t) continue;
        var cx = xOf(off), cy = strY[s], m = OPEN[s] + off;
        o.push('<g class="fb-vv-spot' + (t.root ? ' is-root' : '') + '" data-hd-midi="' + m + '">' +
          '<circle class="fb-vv-dot" cx="' + cx + '" cy="' + cy + '" r="11"/>' +
          '<text class="fb-vv-lbl" x="' + cx + '" y="' + cy + '">' + esc(t.label) + '</text></g>');
      }
    }
    var r0 = 55; while (mod(r0, 12) !== rootPC) r0++;
    ivs.slice().sort(function (a, b) { return a - b; }).forEach(function (iv) { climb.push(r0 + iv); });
    return {
      html: '<svg class="hd-svg-wide" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Violin first position chord tones">' + o.join('') + '</svg>',
      pitches: climb,
      foot: '1st position G–D–A–E · ↓ low · ↑ high · Tap any tone.'
    };
  }

  function renderSaxHTML(notes, rootPC, saxKey) {
    var FBS = root.FakeBookSax;
    var shift = saxKey === 'alto' ? 9 : saxKey === 'tenor' ? 2 : 0;
    var label = saxKey === 'alto' ? 'Alto E♭' : saxKey === 'tenor' ? 'Tenor B♭' : 'Concert C';
    if (!FBS || !FBS.draw) {
      return {
        html: '<p class="hd-foot">Saxophone fingerings load on Music &amp; Saxophone pages.</p>',
        pitches: notes.map(function (n) { return n.pitch; }),
        foot: 'Arpeggiate chord tones on ' + label + '.'
      };
    }
    var cards = notes.map(function (n) {
      var written = n.pitch + shift;
      while (written < 58) written += 12;
      while (written > 84) written -= 12;
      var wName = spell(n.name, 1, 0);
      if (shift) {
        var MN = root.MusicNotation;
        if (MN && MN.fromMidi && MN.pitchName) wName = MN.pitchName(MN.fromMidi(written, /[♭]/.test(n.name)));
      }
      var svg = FBS.draw(written, wName) || '';
      var isR = mod(n.pitch, 12) === rootPC;
      return '<button type="button" class="hd-sax-item' + (isR ? ' is-root' : '') + '" data-hd-midi="' + n.pitch + '" aria-label="Hear ' + esc(n.name) + ' (' + label + ' written ' + esc(wName) + ')">' +
        svg + '<strong>' + esc(wName) + '</strong><small>' + esc(n.token) + '</small></button>';
    });
    return {
      html: '<div class="hd-sax-strip" role="group" aria-label="Saxophone arpeggio fingerings">' + cards.join('') + '</div>',
      pitches: notes.map(function (n) { return n.pitch; }),
      foot: label + ' written fingerings · Filled key = pressed · Tap to hear.'
    };
  }

  function renderDrumsHTML(role) {
    var g = DRUM_GROOVES[role] || DRUM_GROOVES.Home;
    var cells = ['<span></span>'];
    for (var b = 0; b < 8; b++) cells.push('<span class="hd-drum-beat">' + (b % 2 === 0 ? (b / 2 + 1) : '+') + '</span>');
    g.rows.forEach(function (row) {
      cells.push('<span class="hd-drum-label">' + row[0] + '</span>');
      row[1].forEach(function (v, s) {
        cells.push('<span class="hd-drum-step' + (v ? ' is-on' : '') + (v === 2 ? ' is-accent' : '') + '" data-drum-step="' + s + '" data-drum-voice="' + row[2] + '" data-drum-val="' + v + '"></span>');
      });
    });
    return {
      html: '<div class="hd-drum-grid" role="img" aria-label="' + role + ' groove pattern">' + cells.join('') + '</div>',
      groove: g,
      foot: g.note + ' (' + g.bpm + ' BPM)'
    };
  }

  // ── State & Instances ──
  var instances = [];
  var sharedState = {
    key: 'C',
    mode: 0,
    degree: 0,
    root: 'C',
    suffix: 'maj7',
    bass: 0,
    symbol: 'Cmaj7',
    notes: buildNotes('C', 'maj7', 0).notes
  };

  function hydrateState(patch) {
    if (patch.symbol && !patch.root) {
      var p = parseSymbol(patch.symbol);
      if (p) {
        patch = Object.assign({}, patch, { root: p.root, suffix: p.suffix });
        if (p.bassName) {
          var built0 = buildNotes(p.root, p.suffix, 0).notes;
          var bIdx = built0.findIndex(function (n) { return pc(n.name) === pc(p.bassName); });
          patch.bass = bIdx >= 0 ? bIdx : 0;
        }
      }
    }
    var next = Object.assign({}, sharedState, patch);
    if (next.key) next.key = normalizeKey(next.key);
    if (next.root) next.root = normalizeKey(next.root);
    if (!patch.notes) {
      var built = buildNotes(next.root, next.suffix, next.bass);
      next.notes = built.notes;
      next.bass = built.bass;
    }
    next.symbol = next.root + next.suffix + (next.bass > 0 && next.notes[0] ? '/' + next.notes[0].name : '');
    sharedState = next;
    return next;
  }

  function createDeck(host, opts) {
    var isDock = opts.mode === 'dock';
    var rawInst = opts.instrument || 'piano';
    var state = {
      activeInst: rawInst === 'saxophone' ? 'sax' : (INSTRUMENTS.some(function (it) { return it[0] === rawInst; }) ? rawInst : 'piano'),
      clef: 'treble',
      staffMode: 'stack',
      saxKey: 'alto'
    };

    var wrapper = isDock ? document.createElement('details') : document.createElement('div');
    if (isDock) {
      wrapper.className = 'hd-dock';
      wrapper.setAttribute('data-skin-keep', '');
      wrapper.setAttribute('data-no-glossary', '');
      var sum = document.createElement('summary');
      sum.innerHTML =
        '<span class="hd-dock-summary-left"><span class="hd-dock-led" aria-hidden="true"></span>' +
        '<span>Harmony Translator</span>' +
        '<span class="hd-dock-pill" data-hd-dsym></span>' +
        '<span class="hd-dock-summary-meta"><span data-hd-drom></span> · <span data-hd-dnash></span></span></span>' +
        '<span class="hd-dock-toggle-lbl" data-hd-dtog>Open ▾</span>';
      wrapper.appendChild(sum);
    }

    var deck = document.createElement('div');
    deck.className = 'hd-deck';
    deck.setAttribute('data-skin-keep', '');
    deck.setAttribute('data-no-glossary', '');
    if (isDock) {
      deck.innerHTML =
        '<div class="hd-dock-controls">' +
        '<label>Key <select data-hd-key></select></label>' +
        '<label>Root <select data-hd-root></select></label>' +
        '<label>Chord <select data-hd-qual></select></label>' +
        '<label>Bass <select data-hd-bass></select></label>' +
        '<a class="hd-dock-link" href="../theory/chords-and-extended-harmony.html">Full lab →</a>' +
        '</div>';
    }

    deck.insertAdjacentHTML('beforeend',
      '<div class="hd-bar">' +
        '<div class="hd-readout">' +
          '<span class="hd-chip hd-chip-sym" data-hd-sym></span>' +
          '<span class="hd-chip"><small>Roman</small><strong data-hd-rom></strong></span>' +
          '<span class="hd-chip"><small>Nash</small><strong data-hd-nash></strong></span>' +
          '<span class="hd-chip hd-chip-role" data-hd-role-chip><small>Role</small><strong data-hd-role></strong></span>' +
        '</div>' +
        '<div class="hd-tabs" role="group" aria-label="Instrument representation">' +
          INSTRUMENTS.map(function (it) {
            return '<button type="button" class="hd-tab" data-hd-inst="' + it[0] + '" aria-pressed="' + (it[0] === state.activeInst) + '">' + it[1] + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="hd-grid">' +
        '<div class="hd-pane">' +
          '<div class="hd-pane-head">' +
            '<span class="hd-pane-title">Notation</span>' +
            '<div class="hd-mini-tools">' +
              '<button type="button" class="hd-mini-btn hd-seg-btn" data-hd-staff-mode="stack" aria-pressed="true" aria-label="Stacked chord">Stack</button>' +
              '<button type="button" class="hd-mini-btn hd-seg-btn" data-hd-staff-mode="spread" aria-pressed="false" aria-label="Spread arpeggio">Arp</button>' +
              '<button type="button" class="hd-mini-btn hd-clef-btn" data-hd-clef="treble" aria-pressed="true" aria-label="Treble clef">' + miniClefSVG('treble') + '</button>' +
              '<button type="button" class="hd-mini-btn hd-clef-btn" data-hd-clef="bass" aria-pressed="false" aria-label="Bass clef">' + miniClefSVG('bass') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="hd-viz" data-hd-staff></div>' +
          '<div class="hd-staff-foot" data-hd-staff-foot></div>' +
        '</div>' +
        '<div class="hd-pane">' +
          '<div class="hd-pane-head">' +
            '<span class="hd-pane-title" data-hd-inst-title>Piano</span>' +
            '<div class="hd-mini-tools" data-hd-inst-tools></div>' +
          '</div>' +
          '<div class="hd-viz" data-hd-inst-viz></div>' +
          '<p class="hd-foot" data-hd-inst-foot></p>' +
        '</div>' +
      '</div>'
    );

    wrapper.appendChild(deck);
    host.replaceWith(wrapper);

    var q = function (sel) { return wrapper.querySelector(sel); };
    var currentPitches = [], currentGroove = null, currentInstSound = 'piano';

    if (isDock) {
      var keySel = q('[data-hd-key]'), rootSel = q('[data-hd-root]'), qualSel = q('[data-hd-qual]'), bassSel = q('[data-hd-bass]');
      KEYS.forEach(function (k) { keySel.add(new Option(k, k)); });
      KEYS.forEach(function (k) { rootSel.add(new Option(k, k)); });
      CATALOG.forEach(function (c) { qualSel.add(new Option(c[1] + (c[0] ? ' · ' + c[0] : ''), c[0])); });
      keySel.addEventListener('change', function () { update({ key: keySel.value }); });
      rootSel.addEventListener('change', function () { update({ root: rootSel.value, bass: 0 }); });
      qualSel.addEventListener('change', function () { update({ suffix: qualSel.value, bass: 0 }); });
      bassSel.addEventListener('change', function () { update({ bass: Number(bassSel.value) }); });
      wrapper.addEventListener('toggle', function () {
        var lbl = q('[data-hd-dtog]');
        if (lbl) lbl.textContent = wrapper.open ? 'Close ▴' : 'Open ▾';
        if (wrapper.open) draw(sharedState);
      });
    }

    deck.querySelectorAll('[data-hd-inst]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stopAudio();
        state.activeInst = btn.dataset.hdInst;
        deck.querySelectorAll('[data-hd-inst]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        draw(sharedState);
      });
    });

    deck.querySelectorAll('[data-hd-clef]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.clef = btn.dataset.hdClef;
        deck.querySelectorAll('[data-hd-clef]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        draw(sharedState);
      });
    });

    deck.querySelectorAll('[data-hd-staff-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.staffMode = btn.dataset.hdStaffMode;
        deck.querySelectorAll('[data-hd-staff-mode]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        draw(sharedState);
      });
    });

    deck.addEventListener('click', function (e) {
      var target = e.target.closest('[data-hd-midi]');
      if (!target) return;
      var midi = Number(target.getAttribute('data-hd-midi'));
      if (!isNaN(midi)) {
        playPitches([midi], { duration: 1.1, instrument: currentInstSound });
      }
    });

    function draw(st) {
      var info = analyze(st);
      q('[data-hd-sym]').textContent = st.symbol;
      q('[data-hd-rom]').textContent = info.roman;
      q('[data-hd-nash]').textContent = info.nashville;
      q('[data-hd-role]').textContent = info.role;
      q('[data-hd-role-chip]').setAttribute('data-role', info.role);

      if (isDock) {
        q('[data-hd-dsym]').textContent = st.symbol;
        q('[data-hd-drom]').textContent = info.roman;
        q('[data-hd-dnash]').textContent = info.nashville;
        q('[data-hd-key]').value = st.key;
        q('[data-hd-root]').value = st.root;
        q('[data-hd-qual]').value = st.suffix;
        var bSel = q('[data-hd-bass]');
        bSel.replaceChildren.apply(bSel, st.notes.map(function (n, i) { return new Option(i ? n.name : 'Root', String(i)); }));
        bSel.value = String(st.bass);
        if (!wrapper.open) return;
      }

      // Left pane: Bravura Sheet Music
      q('[data-hd-staff]').innerHTML = renderStaffSVG(st.notes, state.clef, st.root, state.staffMode, st.bass > 0);
      var footNotes = st.notes.map(function (n, idx) {
        return esc(n.name) + (st.bass > 0 && idx === 0 ? '<small> bass</small>' : '');
      }).join(' · ');
      q('[data-hd-staff-foot]').innerHTML =
        '<span class="hd-staff-tones">' + footNotes + '</span>' +
        '<span class="hd-staff-key">' + esc(st.key + ' ' + MODES[st.mode]) + '</span>';

      // Right pane: Selected instrument
      var rootPC = pc(st.root);
      var bassPC = pc(st.notes[0].name);
      var ivs = st.notes.map(function (n) { return mod(n.pitch - rootPC, 12); }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var tools = q('[data-hd-inst-tools]');
      tools.textContent = '';
      var viz = q('[data-hd-inst-viz]');
      var foot = q('[data-hd-inst-foot]');
      var res;
      var instTitle = INSTRUMENTS.filter(function (it) { return it[0] === state.activeInst; })[0][1];
      q('[data-hd-inst-title]').textContent = instTitle;

      currentGroove = null;
      if (state.activeInst === 'piano') {
        currentInstSound = 'piano';
        res = renderPianoSVG(st.notes, rootPC);
      } else if (state.activeInst === 'guitar') {
        currentInstSound = 'pluck';
        var gGrip = findGrip(rootPC, ivs, bassPC, GUITAR_OPEN, GUITAR_OPEN_SHAPES, asciiChord(st.root + st.suffix), 12);
        res = renderNeckSVG('Guitar', GUITAR_OPEN, GUITAR_NAMES, gGrip, rootPC);
      } else if (state.activeInst === 'ukulele') {
        currentInstSound = 'pluck';
        var uGrip = findGrip(rootPC, ivs, bassPC, UKULELE_OPEN, UKULELE_OPEN_SHAPES, asciiChord(st.root + st.suffix), 10);
        res = renderNeckSVG('Ukulele', UKULELE_OPEN, UKULELE_NAMES, uGrip, rootPC);
      } else if (state.activeInst === 'kalimba') {
        currentInstSound = 'ePiano';
        res = renderKalimbaSVG(st.notes, rootPC);
      } else if (state.activeInst === 'violin') {
        currentInstSound = 'strings';
        res = renderViolinSVG(st.notes, rootPC);
      } else if (state.activeInst === 'sax') {
        currentInstSound = 'flute';
        [['alto', 'E♭'], ['tenor', 'B♭'], ['concert', 'C']].forEach(function (opt) {
          var tb = document.createElement('button');
          tb.type = 'button';
          tb.className = 'hd-mini-btn';
          tb.textContent = opt[1];
          tb.setAttribute('aria-pressed', String(state.saxKey === opt[0]));
          tb.addEventListener('click', function () { state.saxKey = opt[0]; draw(sharedState); });
          tools.appendChild(tb);
        });
        res = renderSaxHTML(st.notes, rootPC, state.saxKey);
      } else if (state.activeInst === 'drums') {
        currentInstSound = 'drums';
        res = renderDrumsHTML(info.role);
        currentGroove = res.groove;
      }

      viz.innerHTML = res.html;
      foot.textContent = res.foot;
      currentPitches = res.pitches || [];

      var playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'hd-mini-btn hd-mini-btn-play';
      if (state.activeInst === 'drums') {
        playBtn.textContent = '▶ Groove';
        playBtn.addEventListener('click', function () {
          if (_drumTimer) { stopAudio(); return; }
          var g = currentGroove, stepMs = 30000 / g.bpm;
          function tick() {
            _drumStep = (_drumStep + 1) % 8;
            viz.querySelectorAll('.hd-drum-step.is-now').forEach(function (el) { el.classList.remove('is-now'); });
            viz.querySelectorAll('[data-drum-step="' + _drumStep + '"]').forEach(function (el) {
              el.classList.add('is-now');
              var v = Number(el.dataset.drumVal);
              if (v) playDrumHit(el.dataset.drumVoice, v === 2);
            });
          }
          tick();
          _drumTimer = setInterval(tick, stepMs);
        });
      } else {
        playBtn.textContent = state.activeInst === 'guitar' || state.activeInst === 'ukulele' ? '▶ Strum' : state.activeInst === 'violin' || state.activeInst === 'sax' ? '▶ Arp' : '▶ Play';
        playBtn.disabled = !currentPitches.length;
        playBtn.addEventListener('click', function () {
          var spread = state.activeInst === 'guitar' || state.activeInst === 'ukulele' ? 0.032 : state.activeInst === 'violin' || state.activeInst === 'sax' ? 0.2 : 0.01;
          playPitches(currentPitches, { spread: spread, duration: 1.25, instrument: currentInstSound });
        });
      }
      tools.appendChild(playBtn);
    }

    var inst = { draw: draw, el: wrapper };
    instances.push(inst);
    draw(sharedState);
    return inst;
  }

  function update(patch) {
    var st = hydrateState(patch || {});
    instances.forEach(function (inst) { inst.draw(st); });
  }

  function autoMount() {
    document.querySelectorAll('[data-harmony-deck]').forEach(function (el) {
      createDeck(el, { mode: 'inline', instrument: el.getAttribute('data-instrument') || 'piano' });
    });
    document.querySelectorAll('[data-harmony-dock]').forEach(function (el) {
      createDeck(el, { mode: 'dock', instrument: el.getAttribute('data-harmony-dock') || 'piano' });
    });
  }

  // Interlacing: let any instrument lesson's existing controls sync the dock
  window.addEventListener('harmony:select', function (e) {
    if (e && e.detail) update(e.detail);
  });
  document.addEventListener('click', function (e) {
    var shapeBtn = e.target.closest && e.target.closest('[data-shape]');
    if (shapeBtn && shapeBtn.dataset.shape) {
      update({ symbol: shapeBtn.dataset.shape, key: 'C', mode: 0 });
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') stopAudio(); });
  window.addEventListener('pagehide', stopAudio);

  root.HarmonyDeck = { mount: createDeck, update: update, stop: stopAudio, analyze: analyze };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else autoMount();
})(typeof window !== 'undefined' ? window : globalThis);
