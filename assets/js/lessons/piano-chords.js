/* piano-chords.js — keyboard note engine, chord detector, and encyclopedia */
(function () {
  'use strict';

  var PITCHES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11]; /* C D E F G A B, within one octave */
  var BLACK_AFTER = [[0, 1], [1, 3], [3, 6], [4, 8], [5, 10]]; /* [whiteIdxWithinOctave, blackPc] */
  var OCTAVES = 2;
  var WHITE_COUNT = OCTAVES * 7 + 1; /* 15: two octaves + closing C */
  var KEY_SPAN = OCTAVES * 12; /* 24, plus the closing C at 24 */

  var CHORD_TYPES = [
    { suffix: '', name: 'Major', intervals: [0, 4, 7] },
    { suffix: 'm', name: 'Minor', intervals: [0, 3, 7] },
    { suffix: '7', name: 'Dominant 7th', intervals: [0, 4, 7, 10] },
    { suffix: 'maj7', name: 'Major 7th', intervals: [0, 4, 7, 11] },
    { suffix: 'm7', name: 'Minor 7th', intervals: [0, 3, 7, 10] },
    { suffix: 'sus2', name: 'Suspended 2nd', intervals: [0, 2, 7] },
    { suffix: 'sus4', name: 'Suspended 4th', intervals: [0, 5, 7] },
    { suffix: 'dim', name: 'Diminished', intervals: [0, 3, 6] },
    { suffix: 'aug', name: 'Augmented', intervals: [0, 4, 8] },
    { suffix: '6', name: 'Major 6th', intervals: [0, 4, 7, 9] },
    { suffix: 'm6', name: 'Minor 6th', intervals: [0, 3, 7, 9] },
    { suffix: 'm7♭5', name: 'Half-Diminished 7th', intervals: [0, 3, 6, 10] },
    { suffix: 'dim7', name: 'Diminished 7th', intervals: [0, 3, 6, 9] },
    { suffix: 'add9', name: 'Add 9', intervals: [0, 4, 7, 2] },
    { suffix: '9', name: 'Dominant 9th', intervals: [0, 4, 7, 10, 2] },
    { suffix: 'maj9', name: 'Major 9th', intervals: [0, 4, 7, 11, 2] },
    { suffix: 'm9', name: 'Minor 9th', intervals: [0, 3, 7, 10, 2] },
    { suffix: '5', name: 'Power Chord', intervals: [0, 7] }
  ];

  /* When voicing a chord for display, some intervals read better stacked an
     octave up (e.g. the 9th in add9) even though detection still works mod 12. */
  var VOICE_BUMP = {
    'add9': { 2: 14 },
    '9': { 2: 14 },
    'maj9': { 2: 14 },
    'm9': { 2: 14 }
  };

  var SCALE_TYPES = [
    { key: 'ionian', name: 'Major (Ionian)', intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'], mode: 1, desc: 'The reference scale everything else is measured against — bright and fully resolved.' },
    { key: 'dorian', name: 'Dorian', intervals: [0, 2, 3, 5, 7, 9, 10], degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'], mode: 2, desc: 'Minor-feeling but with a bright natural 6th — the jazzy, folky minor mode.' },
    { key: 'phrygian', name: 'Phrygian', intervals: [0, 1, 3, 5, 7, 8, 10], degrees: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'], mode: 3, desc: 'Dark and Spanish-tinged, thanks to that lowered 2nd sitting right next to the root.' },
    { key: 'lydian', name: 'Lydian', intervals: [0, 2, 4, 6, 7, 9, 11], degrees: ['1', '2', '3', '#4', '5', '6', '7'], mode: 4, desc: 'Major with a raised 4th — dreamy and floating, a favorite for film scores.' },
    { key: 'mixolydian', name: 'Mixolydian', intervals: [0, 2, 4, 5, 7, 9, 10], degrees: ['1', '2', '3', '4', '5', '6', '♭7'], mode: 5, desc: 'Major with a lowered 7th — bluesy and unresolved, the dominant-7th sound.' },
    { key: 'aeolian', name: 'Minor (Aeolian)', intervals: [0, 2, 3, 5, 7, 8, 10], degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], mode: 6, desc: 'The natural minor scale — dark and resolved, the minor-key equivalent of Ionian.' },
    { key: 'locrian', name: 'Locrian', intervals: [0, 1, 3, 5, 6, 8, 10], degrees: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'], mode: 7, desc: 'Tense and unstable — even the chord built on its root is diminished.' },
    { key: 'majorPent', name: 'Major Pentatonic', intervals: [0, 2, 4, 7, 9], degrees: ['1', '2', '3', '5', '6'], mode: null, desc: 'The major scale with the 4th and 7th removed — no half-steps, so it always sounds consonant.' },
    { key: 'minorPent', name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10], degrees: ['1', '♭3', '4', '5', '♭7'], mode: null, desc: 'The natural minor scale with the 2nd and 6th removed — the rock and blues soloing staple.' },
    { key: 'blues', name: 'Blues', intervals: [0, 3, 5, 6, 7, 10], degrees: ['1', '♭3', '4', '♭5', '5', '♭7'], mode: null, desc: 'Minor pentatonic plus a chromatic ♭5 "blue note" passing between the 4th and 5th.' },
    { key: 'harmonicMinor', name: 'Harmonic Minor', intervals: [0, 2, 3, 5, 7, 8, 11], degrees: ['1', '2', '♭3', '4', '5', '♭6', '7'], mode: null, desc: 'Natural minor with a raised 7th, opening a dramatic step-and-a-half gap right before the root.' },
    { key: 'melodicMinor', name: 'Melodic Minor (ascending form)', intervals: [0, 2, 3, 5, 7, 9, 11], degrees: ['1', '2', '♭3', '4', '5', '6', '7'], mode: null, desc: 'This ascending form raises the 6th and 7th; here it is played in both directions, as in jazz. Classical descending melodic minor instead uses natural minor.' }
  ];

  var INVERSION_LABELS = ['Root position', '1st inversion', '2nd inversion', '3rd inversion', '4th inversion'];

  function mod12(n) { return ((n % 12) + 12) % 12; }

  /* Build the 15 white / 10 black key descriptors, abs index 0..24 (C4..C6). */
  function buildKeys() {
    var white = [];
    var black = [];
    for (var oct = 0; oct < OCTAVES; oct++) {
      for (var i = 0; i < 7; i++) {
        var globalWhiteIdx = oct * 7 + i;
        var absIndex = oct * 12 + WHITE_OFFSETS[i];
        white.push({ absIndex: absIndex, pc: WHITE_OFFSETS[i], globalWhiteIdx: globalWhiteIdx, isC: WHITE_OFFSETS[i] === 0, octave: oct });
      }
      BLACK_AFTER.forEach(function (pair) {
        var globalWhiteIdx = oct * 7 + pair[0];
        var absIndex = oct * 12 + pair[1];
        black.push({ absIndex: absIndex, pc: pair[1], leftWhiteIdx: globalWhiteIdx });
      });
    }
    /* closing C6 */
    white.push({ absIndex: KEY_SPAN, pc: 0, globalWhiteIdx: OCTAVES * 7, isC: true, octave: OCTAVES });
    return { white: white, black: black };
  }

  /* ---- Chord spelling ----
     A chord is a stack of letters, not just of keys: C minor is C–E♭–G, never C–D♯–G. Every chord name
     and note list on the page comes from spellChord(). The root is whichever enharmonic name needs fewer
     accidentals (B♭ major, not A♯), unless the caller passes the name a key calls for (D♯ minor in B major). */
  function letterOffset(interval, chordType) {
    if (interval === 9) return chordType.suffix === 'dim7' ? 6 : 5;
    return [0, 1, 1, 2, 2, 3, 4, 4, 4, 5, 6, 6][interval];
  }
  function spellChord(rootPC, chordType, rootName) {
    var MN = window.MusicNotation, byPc = {};
    if (!MN) return { root: PITCHES[rootPC], byPc: byPc };
    var offsets = chordType.intervals.map(function (iv) { return letterOffset(iv, chordType); });
    function attempt(root) {
      var names = MN.spellPattern(root, chordType.intervals, offsets);
      return { root: MN.pitchName(root), names: names, cost: names.reduce(function (n, name) { return n + Math.abs(MN.parsePitch(name).a); }, 0) };
    }
    var best = null;
    if (rootName) {
      try { best = attempt(MN.parsePitch(rootName + '4')); } catch (e) { /* too many accidentals: use the plain name */ }
    }
    if (!best) {
      var sharp = attempt(MN.fromMidi(60 + rootPC)), flat = attempt(MN.fromMidi(60 + rootPC, true));
      best = sharp.cost < flat.cost || (sharp.cost === flat.cost && rootPC === 6) ? sharp : flat;
    }
    best.names.forEach(function (name) { var p = MN.parsePitch(name); byPc[mod12(p.midi)] = MN.pitchName(p); });
    return { root: best.root, byPc: byPc };
  }

  function chordDisplayName(rootPC, chordType, rootName) {
    return spellChord(rootPC, chordType, rootName).root + chordType.suffix;
  }

  /* 'E♭4' for a key inside a spelled chord; keys outside the chord keep their sharp name. */
  function spelledNote(absIndex, spelling, baseOctave) {
    var name = spelling && spelling.byPc[mod12(absIndex)];
    if (!name) return noteLabel(absIndex, baseOctave);
    var MN = window.MusicNotation, p = MN.parsePitch(name + '4');
    return name + (MN.writtenOctave(60 + absIndex, name.charAt(0), p.a) + (baseOctave != null ? baseOctave - 4 : 0));
  }

  /* Where a note sits, in words. step 0 = the bottom line, 8 = the top line; even = line, odd = space. */
  function staffPlace(step, clefName) {
    if (step >= 0 && step <= 8) return step === 0 ? 'the bottom line' : step === 8 ? 'the top line' : step % 2 ? 'a space' : 'a line';
    var side = step < 0 ? 'below' : 'above', distance = step < 0 ? -step : step - 8;
    var nth = ['', 'first', 'second', 'third'][Math.floor(distance / 2)] || 'next';
    if (distance === 1) return 'the space just ' + side + ' the ' + clefName + ' staff';
    if (distance % 2) return 'the space ' + side + ' the ' + nth + ' ledger line ' + side + ' the ' + clefName + ' staff';
    return 'the ' + nth + ' ledger line ' + side + ' the ' + clefName + ' staff';
  }

  function noteLabel(absIndex, baseOctave) {
    var pc = mod12(absIndex);
    var octave = (baseOctave != null ? baseOctave : 4) + Math.floor(absIndex / 12);
    return PITCHES[pc].replace('#', '♯') + octave;
  }

  /* Real-world pitch in Hz for a key (absIndex 0 = C4, MIDI 60) — used for audio
     playback only; everything else on this page works in abstract key indices. */
  function noteFreq(absIndex) {
    return 440 * Math.pow(2, (absIndex - 9) / 12);
  }

  /* Compute the absolute key indices (0..24) for a closed-position voicing,
     rotated so the interval at `inversionIndex` (0 = root) sits in the bass. */
  function voiceChord(rootPC, chordType, inversionIndex) {
    inversionIndex = inversionIndex || 0;
    var bump = VOICE_BUMP[chordType.suffix] || {};

    /* Which raw interval is the bass for this inversion is decided by
       "display" order (root, 3rd, 5th, then any bumped color tone like a 9th
       last) — so add9's 1st inversion means the 3rd in the bass, not the raw
       2nd/9th, matching how these are actually described and named. */
    var byDisplay = chordType.intervals.slice().sort(function (a, b) {
      var da = bump[a] !== undefined ? bump[a] : a;
      var db = bump[b] !== undefined ? bump[b] : b;
      return da - db;
    });
    var bassRaw = byDisplay[inversionIndex % byDisplay.length];

    /* Build the actual closed-position stack purely from raw (single-octave)
       interval values, rotated so bassRaw is first — the same safe algorithm
       every chord type uses. Feeding an already-bumped value (e.g. 14 for a
       9th) into this stacking step is what used to blow the span out to
       nearly two octaves or push notes below the keyboard entirely, since
       every later note then has to climb past that artificially high value
       too; keeping this pass entirely in raw 0–11 terms avoids that. */
    var sortedRaw = chordType.intervals.slice().sort(function (a, b) { return a - b; });
    var bassPos = sortedRaw.indexOf(bassRaw);
    var rotated = sortedRaw.slice(bassPos).concat(sortedRaw.slice(0, bassPos));

    var abs = [];
    var prev = null;
    rotated.forEach(function (iv, i) {
      var val = mod12(rootPC + iv);
      if (i > 0) { while (val <= prev) val += 12; }
      abs.push(val);
      prev = val;
    });

    /* Now nudge any display-bumped tone up an extra octave so it reads as a
       color tone on top — but only when it isn't the bass note itself (that
       would defeat the inversion just selected), only when it still fits on
       the keyboard, and only when doing so keeps the whole chord within a
       single reasonable hand span. Root position needs the nudge (without it
       the 9th sits a clashing 2 semitones from the root); most inversions
       already land it in a sensible spot on their own, so skipping an
       over-wide nudge there — rather than forcing it and blowing the voicing
       out — is the safer default. */
    var topBefore = Math.max.apply(null, abs);
    var bottomBefore = Math.min.apply(null, abs);
    var MAX_SPAN = 14; /* a major 9th — the same span root position's nudge produces */
    abs = abs.map(function (v, i) {
      var iv = rotated[i];
      if (i > 0 && bump[iv] !== undefined && v < topBefore) {
        var nudged = v + 12;
        if (nudged <= KEY_SPAN && nudged - bottomBefore <= MAX_SPAN) return nudged;
      }
      return v;
    });

    var maxIdx = Math.max.apply(null, abs);
    if (maxIdx > KEY_SPAN) abs = abs.map(function (v) { return v - 12; });
    return abs;
  }

  /* A general beginner-method fingering, bass to top. Right hand: thumb (1) at the bottom, pinky (5) on
     top; the left hand mirrors it. In a triad the middle finger follows the gaps between the keys, which
     is what method books teach for inversions: a wide gap under the pinky side takes 2 (E–G–C is 1–2–5),
     a narrow one takes 4 (C–F–G is 1–4–5). Returns null when one hand can't reach. */
  var HAND_REACH = 14; /* a major 9th: the widest chord voiceChord() builds for one hand */
  function typicalFingering(noteCount, hand, sortedAbs) {
    var left = hand === 'left', middle = 3;
    if (sortedAbs && sortedAbs.length > 1 && sortedAbs[sortedAbs.length - 1] - sortedAbs[0] > HAND_REACH) return null;
    if (sortedAbs && noteCount === 3) {
      var pinkyGap = left ? sortedAbs[1] - sortedAbs[0] : sortedAbs[2] - sortedAbs[1];
      middle = pinkyGap >= 5 ? 2 : pinkyGap <= 2 ? 4 : 3;
    }
    var right = noteCount <= 1 ? [1] : noteCount === 2 ? [1, 5] : noteCount === 3 ? [1, middle, 5]
      : noteCount === 4 ? [1, 2, 4, 5] : [1, 2, 3, 4, 5];
    if (!left) return right;
    return noteCount <= 1 ? [5] : right.slice().reverse();
  }

  /* Detect chords from a set of absolute key indices (0..24), order-independent. */
  function detectChords(absIndices) {
    var notes = absIndices.slice().sort(function (a, b) { return a - b; }).map(function (idx) {
      return { absIndex: idx, pc: mod12(idx) };
    });
    if (notes.length === 0) return { notes: notes, matches: [] };

    var uniquePCs = [];
    notes.forEach(function (n) { if (uniquePCs.indexOf(n.pc) === -1) uniquePCs.push(n.pc); });
    var bassPC = notes[0].pc;

    var matches = [];
    uniquePCs.forEach(function (root) {
      var intervalSet = [];
      uniquePCs.forEach(function (pc) {
        var iv = mod12(pc - root);
        if (intervalSet.indexOf(iv) === -1) intervalSet.push(iv);
      });
      intervalSet.sort(function (a, b) { return a - b; });
      CHORD_TYPES.forEach(function (ct) {
        var ref = ct.intervals.slice().sort(function (a, b) { return a - b; });
        if (ref.length === intervalSet.length && ref.every(function (v, i) { return v === intervalSet[i]; })) {
          matches.push({
            root: root,
            chordType: ct,
            name: chordDisplayName(root, ct),
            isRootPosition: root === bassPC,
            slashName: root === bassPC ? null : chordDisplayName(root, ct) + '/' + (spellChord(root, ct).byPc[bassPC] || PITCHES[bassPC])
          });
        }
      });
    });

    matches.sort(function (a, b) {
      if (a.isRootPosition !== b.isRootPosition) return a.isRootPosition ? -1 : 1;
      return a.chordType.intervals.length - b.chordType.intervals.length;
    });

    return { notes: notes, uniquePCs: uniquePCs, bassPC: bassPC, matches: matches };
  }

  /* Interval label (R, ♭3, 3, ♭5, 5, ♯5, 6, ♭7, 7, plus 9/11 vs 2/4 depending
     on whether a 3rd is present) — same convention GuitarTheory uses, so
     chords and scales read consistently across both lessons. */
  function intervalLabel(iv, hasThird) {
    var LABELS = { 0: 'R', 3: '♭3', 4: '3', 6: '♭5', 7: '5', 8: '♯5', 9: '6', 10: '♭7', 11: '7' };
    if (iv === 2) return hasThird ? '9' : '2';
    if (iv === 5) return hasThird ? '11' : '4';
    return LABELS[iv] || String(iv);
  }

  /* Bucket a degree label into a coarse interval-quality category for the
     "color by interval quality" display mode. */
  function degreeQuality(label) {
    if (label === 'R' || label === '1') return 'root';
    var first = label.charAt(0);
    var flat = first === '♭';
    var sharp = first === '♯' || first === '#';
    var num = parseInt(flat || sharp ? label.slice(1) : label, 10);
    if (sharp) return 'augmented';
    if (label.slice(0, 2) === '♭♭') return 'diminished';
    if (flat) return num === 5 ? 'diminished' : 'minor';
    if (num === 4 || num === 5 || num === 11) return 'perfect';
    return 'major';
  }

  window.PianoTheory = {
    PITCHES: PITCHES,
    CHORD_TYPES: CHORD_TYPES,
    SCALE_TYPES: SCALE_TYPES,
    KEY_SPAN: KEY_SPAN,
    WHITE_COUNT: WHITE_COUNT,
    INVERSION_LABELS: INVERSION_LABELS,
    mod12: mod12,
    buildKeys: buildKeys,
    spellChord: spellChord,
    chordDisplayName: chordDisplayName,
    spelledNote: spelledNote,
    staffPlace: staffPlace,
    HAND_REACH: HAND_REACH,
    noteLabel: noteLabel,
    noteFreq: noteFreq,
    voiceChord: voiceChord,
    typicalFingering: typicalFingering,
    detectChords: detectChords,
    intervalLabel: intervalLabel,
    degreeQuality: degreeQuality
  };
})();

/* piano-chords.js — piano tone for the lesson widgets. Uses the site's shared
   sampled instrument engine (AudioKit + MusicSynth in audio-kit.js / music-synth.js),
   preloading the multisample piano and harp banks and falling back to synthetic
   harmonics if samples cannot load. */
(function () {
  'use strict';

  var activeVoices = new Set(), generation = 0, warmPromise = null, warmed = false, held = new Set();
  /* AudioKit keeps at most 48 voices (20 on iPhone/iPad) and steals the oldest past that. Players
     here schedule a whole exercise or piece at once, so a long one used to steal its own opening
     notes before they sounded. Notes further ahead than this wait in a timer instead. */
  var LOOKAHEAD = 0.6;
  function getContext() {
    var ctx = window.AudioKit && window.MusicSynth ? window.AudioKit.context() : null;
    if (ctx && !warmPromise && window.MusicSynth.prepare) {
      warmPromise = Promise.resolve(window.MusicSynth.prepare(ctx, [
        { instrument: 'piano', pitches: [36, 45, 51, 57, 63, 69, 75, 81, 87] },
        { instrument: 'harp', pitches: [55, 59, 65, 72, 79] }
      ])).catch(function () { /* the synthetic piano still plays */ }).then(function () { warmed = true; });
    }
    return ctx;
  }

  /* Run fn once the piano samples are loaded: at once after the first sound, and never if Stop comes
     first. Players that light keys or bars on a timer start here, so the picture can't run ahead of
     the sound while the samples are still downloading. */
  function ready(fn) {
    if (!getContext() || !warmPromise || warmed) { fn(); return; }
    var token = generation;
    warmPromise.then(function () { if (token === generation) fn(); });
  }

  function setVolume(v) {
    if (window.AudioKit) window.AudioKit.setVolume(v);
  }
  function stop() {
    generation++;
    held.forEach(clearTimeout);
    held.clear();
    var ctx = window.AudioKit && window.AudioKit.peek ? window.AudioKit.peek() : null;
    var now = ctx ? ctx.currentTime : 0;
    activeVoices.forEach(function (v) { try { v.kill(now); } catch (e) { /* already stopped */ } });
    activeVoices.clear();
  }
  if (window.AudioKit) window.AudioKit.onStop(stop);

  /* Plays a sampled piano (or specified instrument) voice through AudioKit. */
  async function tone(freq, opts) {
    opts = opts || {};
    var audioCtx = getContext();
    if (!audioCtx || !freq) return;
    var token = generation;
    var inst = opts.instrument || 'piano';
    if (warmPromise) {
      await warmPromise;
      if (token !== generation) return;
    }
    var at = audioCtx.currentTime + (opts.delay || 0);
    var wait = at - audioCtx.currentTime - LOOKAHEAD;
    if (wait > 0) {
      await new Promise(function (resolve) {
        var id = setTimeout(function () { held.delete(id); resolve(); }, wait * 1000);
        held.add(id);
      });
      if (token !== generation) return;
    }
    var duration = opts.duration || 2.4;
    var vel = Math.max(0.1, Math.min(1, (opts.gain != null ? opts.gain : 0.28) / 0.35));
    var voice = window.AudioKit.note({
      instrument: inst,
      hz: freq,
      velocity: vel,
      at: at,
      duration: duration,
      onEnded: function (v) { activeVoices.delete(v); }
    });
    if (voice) activeVoices.add(voice);
  }

  /* All notes struck together — a "block" chord, with a subtle strum spread. */
  function block(freqs, opts) {
    opts = opts || {};
    var baseDelay = opts.delay || 0;
    freqs.forEach(function (f, i) {
      tone(f, { delay: baseDelay + (freqs.length > 1 ? i * 0.012 : 0), duration: opts.duration, gain: opts.gain, instrument: opts.instrument });
    });
  }

  /* Notes one at a time, evenly spaced — a "broken" chord, or a scale run. */
  function broken(freqs, opts) {
    opts = opts || {};
    var interval = opts.interval != null ? opts.interval : 0.26;
    freqs.forEach(function (f, i) {
      tone(f, { delay: i * interval, duration: opts.duration || interval * 2.6, gain: opts.gain, instrument: opts.instrument });
    });
  }

  window.PianoAudio = { tone: tone, block: block, broken: broken, ready: ready, getContext: getContext, stop: stop, setVolume: setVolume };
})();

document.addEventListener('DOMContentLoaded', function () {
  var PT = window.PianoTheory;
  if (!PT || !document.getElementById('pcDisplayBar')) return;
  var KEYS = PT.buildKeys();

  /* ---------- Shared keyboard rendering ---------- */

  /* Chromatic "rainbow solfège" hue for a semitone-from-root value: red at the
     root through violet at the major 7th (0–270°, not a full wrap back to red,
     so adjacent-ish intervals stay visually distinct like the classroom
     rainbow-boomwhacker convention). */
  function rainbowHue(iv) {
    return Math.round((typeof iv === 'number' ? iv : 0) / 11 * 270);
  }

  /* Build a qualityMap (absIndex -> {label, quality, iv}) for a set of active
     notes given a chord's root pitch class and formula. */
  function buildQualityMap(rootPC, chordType, absIndices) {
    var ivs = chordType.intervals;
    var hasThird = ivs.indexOf(3) !== -1 || ivs.indexOf(4) !== -1;
    var map = {};
    absIndices.forEach(function (idx) {
      var iv = PT.mod12(PT.mod12(idx) - rootPC);
      var label = iv === 9 && chordType.suffix === 'dim7' ? '♭♭7' : PT.intervalLabel(iv, hasThird);
      map[idx] = { label: label, quality: PT.degreeQuality(label), iv: iv };
    });
    return map;
  }

  // White and black keys live in separate layers. Navigate by pitch, skipping silent keys.
  const pitch = key => Number(key.dataset.abs ?? key.dataset.note);
  const keySelector = 'button.pc-key[data-abs]:enabled, button.parp-key[data-note]:enabled';
  function keysOf(board) {
    return Array.from(board.querySelectorAll(keySelector)).sort((a, b) => pitch(a) - pitch(b));
  }
  PT.prepareKeyboard = function (board, previous) {
    const keys = keysOf(board);
    const current = keys.find(key => pitch(key) === previous) || keys[0];
    keys.forEach(key => { key.tabIndex = key === current ? 0 : -1; });
    if (previous != null && current) current.focus({ preventScroll: true });
  };
  document.addEventListener('focusin', event => {
    const key = event.target;
    if (!key.matches(keySelector)) return;
    const board = key.closest('.pc-keyboard, .parp-keyboard');
    if (board) keysOf(board).forEach(k => { k.tabIndex = k === key ? 0 : -1; });
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey ||
        !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) ||
        !event.target.matches?.(keySelector)) return;
    const board = event.target.closest('.pc-keyboard, .parp-keyboard');
    if (!board) return;
    const keys = keysOf(board);
    const index = keys.indexOf(event.target);
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: keys.length - 1 };
    event.preventDefault();
    keys[next[event.key]]?.focus();
  });

  function setPickerState(button, selected) {
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }

  var pcStaffHosts = [];
  function renderKeyboard(container, opts) {
    opts = opts || {};
    var active = opts.active || {}; /* map absIndex -> true */
    var fingerMap = opts.fingerMap || {}; /* map absIndex -> finger number */
    var qualityMap = opts.qualityMap || {}; /* map absIndex -> {label, quality, iv} */
    var landmarks = opts.landmarks || {};
    var badges = opts.badges || {};
    var targetKey = opts.targetKey;
    var baseOctave = opts.baseOctave != null ? opts.baseOctave : 4;
    var spelling = opts.spelling; /* PT.spellChord() result: names the active keys as the chord spells them */
    function keyName(absIndex) { return PT.spelledNote(absIndex, active[absIndex] ? spelling : null, baseOctave); }
    var pitchOffset = opts.pitchOffset || 0;
    var interactive = !!opts.interactive;
    var onToggle = opts.onToggle;
    /* Read-only keyboards still let a student click any active key to hear its
       pitch — independent of edit mode, which is builder-only. */
    var playable = !interactive && opts.playable !== false;

    const previous = container.contains(document.activeElement) && document.activeElement.matches(keySelector)
      ? pitch(document.activeElement) : null;
    container.innerHTML = '';
    var kb = document.createElement('div');
    kb.className = 'pc-keyboard' + (interactive ? ' is-interactive' : '') + (playable ? ' is-playable' : '');

    var whiteRow = document.createElement('div');
    whiteRow.className = 'pc-white-row';
    KEYS.white.forEach(function (k) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-key pc-white';
      btn.setAttribute('data-abs', String(k.absIndex));
      if (active[k.absIndex]) btn.classList.add('is-active');
      if (landmarks[k.absIndex]) btn.classList.add('is-landmark');
      if (targetKey === k.absIndex) btn.classList.add('is-target');
      if (active[k.absIndex] && qualityMap[k.absIndex]) {
        btn.setAttribute('data-quality', qualityMap[k.absIndex].quality);
        btn.style.setProperty('--pc-hue', rainbowHue(qualityMap[k.absIndex].iv));
      }
      btn.setAttribute('aria-label', keyName(k.absIndex) + (fingerMap[k.absIndex] ? ', finger ' + fingerMap[k.absIndex] : ''));
      if (opts.labelWhiteKeys || k.isC) {
        var tag = document.createElement('span');
        tag.className = opts.labelWhiteKeys ? 'pc-ladder-key-name' : 'pc-key-tag';
        tag.textContent = opts.labelWhiteKeys ? PT.PITCHES[k.pc] : 'C' + (baseOctave + k.octave);
        if (opts.labelWhiteKeys && k.isC) {
          var octave = document.createElement('small');
          octave.textContent = baseOctave + k.octave;
          tag.appendChild(octave);
        }
        btn.appendChild(tag);
      }
      if (badges[k.absIndex] != null) {
        var bw = document.createElement('span');
        bw.className = 'pc-semitone-badge';
        bw.textContent = badges[k.absIndex];
        btn.appendChild(bw);
      } else if (fingerMap[k.absIndex]) {
        var fw = document.createElement('span');
        fw.className = 'pc-finger-num pc-finger-white';
        fw.textContent = fingerMap[k.absIndex];
        btn.appendChild(fw);
      }
      if (interactive) {
        btn.setAttribute('aria-pressed', String(!!active[k.absIndex]));
        btn.addEventListener('click', function () { onToggle(k.absIndex); });
      } else if (playable && active[k.absIndex]) {
        btn.addEventListener('click', function () {
          if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(k.absIndex + pitchOffset));
        });
      } else {
        btn.disabled = true;
      }
      whiteRow.appendChild(btn);
    });
    kb.appendChild(whiteRow);

    var blackLayer = document.createElement('div');
    blackLayer.className = 'pc-black-layer';
    var whiteWidth = 100 / PT.WHITE_COUNT;
    var blackWidth = whiteWidth * 0.62;
    KEYS.black.forEach(function (k) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-key pc-black';
      btn.setAttribute('data-abs', String(k.absIndex));
      if (active[k.absIndex]) btn.classList.add('is-active');
      if (landmarks[k.absIndex]) btn.classList.add('is-landmark');
      if (targetKey === k.absIndex) btn.classList.add('is-target');
      if (active[k.absIndex] && qualityMap[k.absIndex]) {
        btn.setAttribute('data-quality', qualityMap[k.absIndex].quality);
        btn.style.setProperty('--pc-hue', rainbowHue(qualityMap[k.absIndex].iv));
      }
      btn.setAttribute('aria-label', keyName(k.absIndex) + (fingerMap[k.absIndex] ? ', finger ' + fingerMap[k.absIndex] : ''));
      btn.style.left = ((k.leftWhiteIdx + 1) * whiteWidth - blackWidth / 2) + '%';
      btn.style.width = blackWidth + '%';
      if (badges[k.absIndex] != null) {
        var bb = document.createElement('span');
        bb.className = 'pc-semitone-badge';
        bb.textContent = badges[k.absIndex];
        btn.appendChild(bb);
      } else if (fingerMap[k.absIndex]) {
        var fb = document.createElement('span');
        fb.className = 'pc-finger-num pc-finger-black';
        fb.textContent = fingerMap[k.absIndex];
        btn.appendChild(fb);
      }
      if (interactive) {
        btn.setAttribute('aria-pressed', String(!!active[k.absIndex]));
        btn.addEventListener('click', function (e) { e.stopPropagation(); onToggle(k.absIndex); });
      } else if (playable && active[k.absIndex]) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(k.absIndex + pitchOffset));
        });
      } else {
        btn.disabled = true;
      }
      blackLayer.appendChild(btn);
    });
    kb.appendChild(blackLayer);

    container.appendChild(kb);
    PT.prepareKeyboard(kb, previous);
  }

  var COMPUTER_KEY_MAP = {
    KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5,
    KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11,
    KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16
  };
  function bindComputerKeys(board, handler) {
    if (!board) return;
    board.addEventListener('keydown', function (e) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      var abs = COMPUTER_KEY_MAP[e.code];
      if (abs === undefined) return;
      e.preventDefault();
      handler(abs);
      var keyBtn = board.querySelector('[data-abs="' + abs + '"]');
      if (keyBtn) keyBtn.focus();
    });
  }

  function buildFingerMap(sortedAbsIndices, hand) {
    var fingers = PT.typicalFingering(sortedAbsIndices.length, hand, sortedAbsIndices);
    var map = {};
    if (!fingers) return map; /* too wide for one hand */
    sortedAbsIndices.forEach(function (idx, i) { map[idx] = fingers[i]; });
    return map;
  }

  /* ---------- Key color-coding mode (applies to every keyboard on the page) ---------- */

  var COLOR_MODES = [
    { key: 'default', label: 'Default', legend: 'The root (the note the chord or scale is named after) is dark ink; every other active note shares one accent color.' },
    { key: 'rainbow', label: 'Rainbow (solfège)', legend: 'Chromatic rainbow order from the root (red) up through the major 7th (violet) — the same note is always the same color, in every chord and scale.' },
    { key: 'quality', label: 'Interval quality', legend: 'Minor = blue, Major = green, Perfect (4th/5th) = teal, Augmented = red, Diminished = purple. The root keeps its own dark marker.' },
    { key: 'bw', label: 'Black & white', legend: 'High-contrast outlines with no color — built for printing on a plain printer.' }
  ];
  var colorModePicker = document.getElementById('pcColorModePicker');
  var colorLegend = document.getElementById('pcColorLegend');
  var pcColorMode = 'default';
  try {
    var savedMode = localStorage.getItem('pcColorMode');
    if (savedMode && COLOR_MODES.some(function (m) { return m.key === savedMode; })) pcColorMode = savedMode;
  } catch (e) { /* localStorage unavailable — fall back to default */ }

  function applyColorMode() {
    document.body.setAttribute('data-pc-color-mode', pcColorMode);
    var mode = COLOR_MODES.filter(function (m) { return m.key === pcColorMode; })[0];
    if (colorLegend && mode) colorLegend.textContent = mode.legend;
    if (colorModePicker) {
      Array.prototype.forEach.call(colorModePicker.children, function (btn) {
        setPickerState(btn, btn.getAttribute('data-mode') === pcColorMode);
      });
    }
  }

  if (colorModePicker) {
    COLOR_MODES.forEach(function (mode) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-pick-btn pc-type-btn';
      btn.textContent = mode.label;
      btn.setAttribute('data-mode', mode.key);
      btn.addEventListener('click', function () {
        pcColorMode = mode.key;
        try { localStorage.setItem('pcColorMode', pcColorMode); } catch (e) { /* ignore */ }
        applyColorMode();
      });
      colorModePicker.appendChild(btn);
    });
  }
  applyColorMode();

  /* ---------- Chord playback (shared by builder + encyclopedia) ---------- */

  /* mode: 'block' (all notes struck together), 'brokenUp'/'brokenDown' (one at
     a time in that direction), 'brokenUpDown' (up then back down without
     repeating the top note). */
  function playIndices(absIndices, mode) {
    if (!window.PianoAudio) return;
    var sorted = absIndices.slice().sort(function (a, b) { return a - b; });
    var freqs = sorted.map(function (idx) { return PT.noteFreq(idx); });
    if (!freqs.length) return;
    if (mode === 'block') window.PianoAudio.block(freqs);
    else if (mode === 'brokenDown') window.PianoAudio.broken(freqs.slice().reverse());
    else if (mode === 'brokenUpDown') window.PianoAudio.broken(freqs.concat(freqs.slice(0, -1).reverse()));
    else window.PianoAudio.broken(freqs);
  }

  /* ---------- Builder (place-your-own-notes) ---------- */

  var builderActive = {};
  var builderBoard = document.getElementById('pcBuilderBoard');
  var builderResult = document.getElementById('pcBuilderResult');
  var builderNotes = document.getElementById('pcBuilderNotes');
  var builderStaffWrap = document.getElementById('pcBuilderStaffWrap');
  var builderStaff = document.getElementById('pcBuilderStaff');
  var builderAddToProgBtn = document.getElementById('pcBuilderAddToProg');
  var activeChallenge = null;
  var challengesSolved = 0;

  function renderChordStaff(container, absIndices, spelling) {
    if (!container || !window.MusicNotation) return;
    remember(container, function () { renderChordStaff(container, absIndices, spelling); });
    var MN = window.MusicNotation, space = 12, hs = space / 2;
    var sorted = absIndices.slice().sort(function (a, b) { return a - b; });
    var pitches = sorted.map(function (idx) { return MN.parsePitch(PT.spelledNote(idx, spelling)); });
    var steps = pitches.map(function (p) { return p.diatonic - MN.clefs.treble.bottom; });
    var top = Math.max(12, Math.max.apply(null, steps) + 3) * hs + 8;
    var lowest = Math.min.apply(null, steps);
    var height = top + Math.max(4, -lowest) * hs + 20;
    var x = 112, width = 220;
    var svg = '<svg class="pc-staff-svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img" aria-label="Treble chord: ' + MN.escape(sorted.map(function (idx) { return PT.spelledNote(idx, spelling); }).join(', ')) + '">';
    for (var li = 0; li < 5; li++) svg += '<line class="pc-staff-line" x1="8" x2="' + (width - 8) + '" y1="' + (top - li * space) + '" y2="' + (top - li * space) + '"/>';
    svg += MN.clef('treble', 14, top, hs);
    var nudgedPrev = false;
    var accSlot = 0;
    pitches.forEach(function (p, i) {
      var step = steps[i], y = top - step * hs;
      var isSecond = i > 0 && (step - steps[i - 1]) <= 1 && !nudgedPrev;
      nudgedPrev = isSecond;
      var nx = x + (isSecond ? 13 : 0);
      svg += '<g class="pc-note-group">';
      MN.ledgerSteps(step).forEach(function (st) {
        svg += '<line class="pc-staff-ledger" x1="' + (nx - 13) + '" x2="' + (nx + 13) + '" y1="' + (top - st * hs) + '" y2="' + (top - st * hs) + '"/>';
      });
      if (p.a) {
        svg += MN.accidental(p.a, x - 24 - (accSlot % 2) * 14, y, space);
        accSlot++;
      }
      svg += '<g class="mn-note">' + MN.note(nx, y, space, 4, false, true, '', step % 2 === 0) + '</g>';
      if (MN.preferredHead) svg += MN.preferredHead(p, nx, y, 4, space, 'mn-nhead');
      svg += '</g>';
    });
    container.innerHTML = svg + '</svg>';
  }

  function toggleBuilderKey(absIndex) {
    var turningOn = !builderActive[absIndex];
    if (builderActive[absIndex]) delete builderActive[absIndex];
    else builderActive[absIndex] = true;
    renderBuilder();
    if (turningOn && window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(absIndex));
  }

  function detectedSpelling(detection) {
    var best = detection.matches[0];
    return best ? PT.spellChord(best.root, best.chordType) : null;
  }

  function renderBuilder() {
    if (!builderBoard) return;
    var sortedIndices = Object.keys(builderActive).map(Number).sort(function (a, b) { return a - b; });
    var detection = PT.detectChords(sortedIndices);
    var qualityMap = (detection.matches && detection.matches.length)
      ? buildQualityMap(detection.matches[0].root, detection.matches[0].chordType, sortedIndices)
      : {};
    renderKeyboard(builderBoard, {
      active: builderActive,
      fingerMap: buildFingerMap(sortedIndices),
      qualityMap: qualityMap,
      spelling: detectedSpelling(detection),
      interactive: true,
      onToggle: toggleBuilderKey
    });
    updateBuilderResult();
  }
  bindComputerKeys(builderBoard, toggleBuilderKey);

  function updateBuilderResult() {
    if (!builderResult) return;
    var indices = Object.keys(builderActive).map(Number).sort(function (a, b) { return a - b; });
    var detection = PT.detectChords(indices);
    var spelling = detectedSpelling(detection);
    if (builderAddToProgBtn) builderAddToProgBtn.disabled = indices.length < 2;
    if (builderStaffWrap && builderStaff) {
      builderStaffWrap.hidden = indices.length === 0;
      if (indices.length > 0) renderChordStaff(builderStaff, indices, spelling);
    }

    if (detection.notes.length === 0) {
      builderResult.innerHTML = '<p class="pc-result-empty">Click keys on the keyboard above to select notes. Select three or more to see chord names appear.</p>';
      if (builderNotes) builderNotes.textContent = '';
      return;
    }

    var noteNames = detection.notes.map(function (n) { return PT.spelledNote(n.absIndex, spelling); });
    if (builderNotes) builderNotes.textContent = 'Notes played (low to high): ' + noteNames.join(' – ');

    if (activeChallenge && detection.matches.length > 0) {
      var hit = detection.matches.filter(function (m) {
        return m.root === activeChallenge.root && m.chordType.suffix === activeChallenge.type.suffix;
      })[0];
      if (hit && challengeReadout) {
        challengesSolved++;
        challengeReadout.className = 'pc-challenge-ok';
        challengeReadout.textContent = '✓ Nailed it! You built ' + (hit.isRootPosition ? hit.name + ' (root position)' : hit.slashName + ' (inversion)') + '. Solved: ' + challengesSolved + '. Click “Give me a chord to build” for another!';
        activeChallenge = null;
      }
    }

    if (detection.matches.length === 0) {
      builderResult.innerHTML = '<p class="pc-result-none"><strong>Not a standard chord in our dictionary.</strong> That\'s OK — not every combination of notes has a name. The Chord library shows every chord this tool knows.</p>';
      return;
    }

    var best = detection.matches[0];
    var html = '<div class="pc-result-main">';
    html += '<span class="pc-result-badge">' + (best.isRootPosition ? 'Root position' : 'Inversion') + '</span>';
    html += '<h3>' + (best.isRootPosition ? best.name : best.slashName) + '</h3>';
    html += '<p>' + best.chordType.name + ' — built from ' + spelling.root + '.</p>';
    html += '</div>';

    if (detection.matches.length > 1) {
      html += '<div class="pc-result-alt"><p class="pc-result-alt-label">These exact notes also spell:</p><ul>';
      detection.matches.slice(1).forEach(function (m) {
        html += '<li><strong>' + (m.isRootPosition ? m.name : m.slashName) + '</strong> <span>(' + m.chordType.name + ')</span></li>';
      });
      html += '</ul></div>';
    }
    builderResult.innerHTML = html;
  }

  var clearBtn = document.getElementById('pcClearBuilder');
  if (clearBtn) clearBtn.addEventListener('click', function () {
    builderActive = {};
    renderBuilder();
  });

  var challengeBtn = document.getElementById('pcChallengeBuilder');
  var challengeReadout = document.getElementById('pcChallengeReadout');
  if (challengeBtn) challengeBtn.addEventListener('click', function () {
    var root = Math.floor(Math.random() * 12);
    var typeList = [PT.CHORD_TYPES[0], PT.CHORD_TYPES[1], PT.CHORD_TYPES[2], PT.CHORD_TYPES[3], PT.CHORD_TYPES[4]];
    var type = typeList[Math.floor(Math.random() * typeList.length)];
    activeChallenge = { root: root, type: type };
    if (challengeReadout) {
      challengeReadout.className = 'pc-challenge-hint';
      challengeReadout.textContent = 'Build a ' + PT.chordDisplayName(root, type) + ' (' + type.name + '). Select keys so the intervals from the root match ' + type.intervals.join(', ') + ' semitones.';
    }
  });

  if (builderAddToProgBtn) builderAddToProgBtn.addEventListener('click', function () {
    var indices = Object.keys(builderActive).map(Number).sort(function (a, b) { return a - b; });
    if (indices.length < 2) return;
    var detection = PT.detectChords(indices);
    var label = detection.matches.length
      ? (detection.matches[0].isRootPosition ? detection.matches[0].name : detection.matches[0].slashName)
      : indices.map(function (idx) { return PT.noteLabel(idx); }).join('–');
    if (addProgressionEntry(label, indices)) {
      flashButton(builderAddToProgBtn, '✓ Added as bar ' + pcProgression.length);
    }
  });

  var builderPlayBlock = document.getElementById('pcPlayBlock');
  var builderPlayBrokenUp = document.getElementById('pcPlayBrokenUp');
  var builderPlayBrokenDown = document.getElementById('pcPlayBrokenDown');
  var builderPlayBrokenUpDown = document.getElementById('pcPlayBrokenUpDown');
  if (builderPlayBlock) builderPlayBlock.addEventListener('click', function () { playIndices(Object.keys(builderActive).map(Number), 'block'); });
  if (builderPlayBrokenUp) builderPlayBrokenUp.addEventListener('click', function () { playIndices(Object.keys(builderActive).map(Number), 'brokenUp'); });
  if (builderPlayBrokenDown) builderPlayBrokenDown.addEventListener('click', function () { playIndices(Object.keys(builderActive).map(Number), 'brokenDown'); });
  if (builderPlayBrokenUpDown) builderPlayBrokenUpDown.addEventListener('click', function () { playIndices(Object.keys(builderActive).map(Number), 'brokenUpDown'); });

  renderBuilder();

  /* ---------- Encyclopedia ---------- */

  var rootPicker = document.getElementById('pcRootPicker');
  var typePicker = document.getElementById('pcTypePicker');
  var inversionPicker = document.getElementById('pcInversionPicker');
  var encBoard = document.getElementById('pcEncBoard');
  var encMeta = document.getElementById('pcEncMeta');
  var encCurrentRoot = 0;
  var encCurrentType = PT.CHORD_TYPES[0];
  var encCurrentInversion = 0;

  /* A black key is the root of both its sharp and its flat chords, so its button carries both names. */
  function rootButtonName(pc) {
    var MN = window.MusicNotation, sharp = MN.pitchName(MN.fromMidi(60 + pc)), flat = MN.pitchName(MN.fromMidi(60 + pc, true));
    return sharp === flat ? sharp : sharp + '/' + flat;
  }

  function buildPickers() {
    if (rootPicker) {
      PT.PITCHES.forEach(function (name, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pc-pick-btn';
        btn.textContent = rootButtonName(idx);
        setPickerState(btn, idx === encCurrentRoot);
        btn.addEventListener('click', function () {
          encCurrentRoot = idx;
          Array.from(rootPicker.children).forEach(c => setPickerState(c, c === btn));
          renderEncyclopedia();
        });
        rootPicker.appendChild(btn);
      });
    }
    if (typePicker) {
      PT.CHORD_TYPES.forEach(function (ct, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pc-pick-btn pc-type-btn';
        btn.textContent = ct.name;
        setPickerState(btn, idx === 0);
        btn.addEventListener('click', function () {
          encCurrentType = ct;
          encCurrentInversion = 0;
          Array.from(typePicker.children).forEach(c => setPickerState(c, c === btn));
          buildInversionPicker();
          renderEncyclopedia();
        });
        typePicker.appendChild(btn);
      });
    }
  }

  function buildInversionPicker() {
    if (!inversionPicker) return;
    inversionPicker.innerHTML = '';
    var toneCount = encCurrentType.intervals.length;
    for (var i = 0; i < toneCount; i++) {
      (function (idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pc-pick-btn pc-inv-btn';
        btn.textContent = PT.INVERSION_LABELS[idx] || (idx + 'th inversion');
        setPickerState(btn, idx === encCurrentInversion);
        btn.addEventListener('click', function () {
          encCurrentInversion = idx;
          Array.from(inversionPicker.children).forEach(c => setPickerState(c, c === btn));
          renderEncyclopedia();
        });
        inversionPicker.appendChild(btn);
      })(i);
    }
  }

  function renderEncyclopedia() {
    if (!encBoard) return;
    var abs = PT.voiceChord(encCurrentRoot, encCurrentType, encCurrentInversion);
    var sortedAbs = abs.slice().sort(function (a, b) { return a - b; });
    var name = PT.chordDisplayName(encCurrentRoot, encCurrentType);
    var spelling = PT.spellChord(encCurrentRoot, encCurrentType);
    var active = {};
    abs.forEach(function (idx) { active[idx] = true; });
    var fingerMap = buildFingerMap(sortedAbs);
    var qualityMap = buildQualityMap(encCurrentRoot, encCurrentType, sortedAbs);

    renderKeyboard(encBoard, { active: active, spelling: spelling, fingerMap: fingerMap, qualityMap: qualityMap, interactive: false });

    if (encMeta) {
      var notesLine = sortedAbs.map(function (idx) { return PT.spelledNote(idx, spelling); }).join(' – ');
      var rhLine = sortedAbs.map(function (idx) { return fingerMap[idx]; }).join(' – ');
      var lhFingerMap = buildFingerMap(sortedAbs, 'left');
      var lhLine = sortedAbs.map(function (idx) { return lhFingerMap[idx]; }).join(' – ');
      var invLabel = PT.INVERSION_LABELS[encCurrentInversion] || (encCurrentInversion + 'th inversion');
      var bassNote = spelling.byPc[PT.mod12(sortedAbs[0])];
      encMeta.innerHTML = '<h3>' + name + (encCurrentInversion === 0 ? '' : ' / ' + bassNote) + '</h3>' +
        '<p class="pc-enc-notes"><strong>' + invLabel + '</strong> — bass note ' + bassNote + '</p>' +
        '<p class="pc-enc-notes">Notes: ' + notesLine + '</p>' +
        '<p class="pc-enc-notes">Right-hand fingering (typical): ' + rhLine + '</p>' +
        '<p class="pc-enc-notes">Left-hand fingering (typical): ' + lhLine + '</p>' +
        '<p class="pc-enc-formula">Formula: root' + encCurrentType.intervals.slice(1).map(function (i) { return ' + ' + i; }).join('') + ' semitones from ' + spelling.root + '</p>';
    }
  }

  buildPickers();
  buildInversionPicker();
  renderEncyclopedia();

  // The builder may sit in a hidden activity panel: ask the workspace to show it, then scroll.
  function showBuilder() {
    document.dispatchEvent(new CustomEvent('instrument-reveal', { detail: 'builder' }));
    var target = document.getElementById('builder');
    if (target) requestAnimationFrame(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  var sendToBuilder = document.getElementById('pcSendToBuilder');
  if (sendToBuilder) sendToBuilder.addEventListener('click', function () {
    var abs = PT.voiceChord(encCurrentRoot, encCurrentType, encCurrentInversion);
    builderActive = {};
    abs.forEach(function (idx) { builderActive[idx] = true; });
    renderBuilder();
    showBuilder();
  });

  function currentEncIndices() {
    return PT.voiceChord(encCurrentRoot, encCurrentType, encCurrentInversion);
  }
  var encPlayBlock = document.getElementById('pcEncPlayBlock');
  var encPlayBrokenUp = document.getElementById('pcEncPlayBrokenUp');
  var encPlayBrokenDown = document.getElementById('pcEncPlayBrokenDown');
  var encPlayBrokenUpDown = document.getElementById('pcEncPlayBrokenUpDown');
  if (encPlayBlock) encPlayBlock.addEventListener('click', function () { playIndices(currentEncIndices(), 'block'); });
  if (encPlayBrokenUp) encPlayBrokenUp.addEventListener('click', function () { playIndices(currentEncIndices(), 'brokenUp'); });
  if (encPlayBrokenDown) encPlayBrokenDown.addEventListener('click', function () { playIndices(currentEncIndices(), 'brokenDown'); });
  if (encPlayBrokenUpDown) encPlayBrokenUpDown.addEventListener('click', function () { playIndices(currentEncIndices(), 'brokenUpDown'); });

  /* ---------- Diatonic triad ladder (root / 1st inv / 2nd inv walk-up) ----------
     The seven triads built on each degree of the C major scale, root-to-root —
     compare the bass in root position, first inversion and second inversion.
     Adjacent scale-degree triads need not share tones; movement depends on
     the actual voicings. The 8th entry repeats
     the tonic to close the ladder back home. */
  var DIATONIC_TRIADS = [
    { root: 0, suffix: '' }, { root: 2, suffix: 'm' }, { root: 4, suffix: 'm' },
    { root: 5, suffix: '' }, { root: 7, suffix: '' }, { root: 9, suffix: 'm' },
    { root: 11, suffix: 'dim' }, { root: 0, suffix: '' }
  ];
  var DIATONIC_ROMANS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', 'I'];

  function ladderChordType(suffix) {
    return PT.CHORD_TYPES.filter(function (ct) { return ct.suffix === suffix; })[0];
  }

  function ladderIndices(inversionIndex) {
    return DIATONIC_TRIADS.map(function (entry) {
      return PT.voiceChord(entry.root, ladderChordType(entry.suffix), inversionIndex);
    });
  }

  function renderLadderStrip(containerId, inversionIndex) {
    var strip = document.getElementById(containerId);
    if (!strip) return;
    strip.innerHTML = '';
    DIATONIC_TRIADS.forEach(function (entry, i) {
      var ct = ladderChordType(entry.suffix);
      var abs = PT.voiceChord(entry.root, ct, inversionIndex);
      var sortedAbs = abs.slice().sort(function (a, b) { return a - b; });
      var active = {};
      abs.forEach(function (idx) { active[idx] = true; });
      var qualityMap = buildQualityMap(entry.root, ct, sortedAbs);

      var card = document.createElement('div');
      card.className = 'pc-ladder-chord';
      var label = document.createElement('p');
      label.className = 'pc-ladder-chord-label';
      label.innerHTML = '<strong>' + PT.chordDisplayName(entry.root, ct) + '</strong><span>' + DIATONIC_ROMANS[i] + '</span>';
      card.appendChild(label);
      var boardHost = document.createElement('div');
      card.appendChild(boardHost);
      renderKeyboard(boardHost, { active: active, qualityMap: qualityMap, labelWhiteKeys: true });
      var notes = document.createElement('p');
      notes.className = 'pc-ladder-notes';
      notes.textContent = sortedAbs.map(function (idx) { return PT.noteLabel(idx); }).join(' · ');
      card.appendChild(notes);
      strip.appendChild(card);
    });
  }

  renderLadderStrip('pcLadderStrip0', 0);
  renderLadderStrip('pcLadderStrip1', 1);
  renderLadderStrip('pcLadderStrip2', 2);

  var LADDER_CHORD_GAP = 0.9;
  Array.prototype.forEach.call(document.querySelectorAll('.pc-ladder-play'), function (btn) {
    btn.addEventListener('click', function () {
      if (!window.PianoAudio) return;
      var inv = parseInt(btn.getAttribute('data-inversion'), 10);
      ladderIndices(inv).forEach(function (abs, chordIdx) {
        var freqs = abs.map(function (idx) { return PT.noteFreq(idx); });
        freqs.forEach(function (f) { window.PianoAudio.tone(f, { delay: chordIdx * LADDER_CHORD_GAP }); });
      });
    });
  });

  var ladderPlayAll = document.getElementById('pcLadderPlayAll');
  if (ladderPlayAll) ladderPlayAll.addEventListener('click', function () {
    if (!window.PianoAudio) return;
    var all = ladderIndices(0).concat(ladderIndices(1)).concat(ladderIndices(2));
    all.forEach(function (abs, chordIdx) {
      var freqs = abs.map(function (idx) { return PT.noteFreq(idx); });
      freqs.forEach(function (f) { window.PianoAudio.tone(f, { delay: chordIdx * LADDER_CHORD_GAP }); });
    });
  });

  var ladderAddPractice = document.getElementById('pcLadderAddPractice');
  if (ladderAddPractice) ladderAddPractice.addEventListener('click', function () {
    var items = [];
    [0, 1, 2].forEach(function (inv) {
      DIATONIC_TRIADS.slice(0, 7).forEach(function (entry) {
        items.push(window.InstrumentWorksheetCore.pianoItem({ kind: 'chord', rootPC: entry.root, typeSuffix: entry.suffix, inversionIndex: inv }));
      });
    });
    window.InstrumentWorksheet.addMany(items);
  });

  /* ---------- Scales & modes ---------- */

  var scaleRootPicker = document.getElementById('pcScaleRootPicker');
  var scaleTypePicker = document.getElementById('pcScaleTypePicker');
  var scaleBoard = document.getElementById('pcScaleBoard');
  var scaleMeta = document.getElementById('pcScaleMeta');
  var scaleCurrentRoot = 0;
  var scaleCurrentType = PT.SCALE_TYPES[0];

  var MODE_ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];

  /* ---- Spelling: which tonic name and key signature a scale is written in ----
     The root picker gives a pitch class; the scale is spelled from whichever
     enharmonic tonic (C♯ or D♭) needs fewer accidentals in its key signature,
     so A♭ major is written with four flats rather than G♯ major's eight sharps.
     Pentatonic, blues and the minor variants borrow the key signature of their
     parent major / natural minor, the way they are written in real music. */
  var MN_ = window.MusicNotation;
  var SIG_PARENT = { majorPent: 'ionian', minorPent: 'aeolian', blues: 'aeolian', harmonicMinor: 'aeolian', melodicMinor: 'aeolian' };
  function scaleTypeByKey(key) { return PT.SCALE_TYPES.filter(function (t) { return t.key === key; })[0]; }
  function sigScaleType(type) { return SIG_PARENT[type.key] ? scaleTypeByKey(SIG_PARENT[type.key]) : type; }
  function letterOffsets(type) { return type.degrees.map(function (d) { return Number(d.replace(/[^0-9]/g, '')) - 1; }); }
  function spellFrom(tonic, type) { return MN_.spellPattern(tonic, type.intervals, letterOffsets(type)); }
  function accidentalCount(tonic, type) {
    try { return spellFrom(tonic, type).reduce(function (n, name) { return n + Math.abs(MN_.parsePitch(name).a); }, 0); }
    catch (e) { return Infinity; }
  }
  function scaleTonic(rootPC, type) {
    var sharp = MN_.fromMidi(60 + rootPC, false);
    if (!sharp.a) return sharp;
    var flat = MN_.fromMidi(60 + rootPC, true), ref = sigScaleType(type);
    /* Ties (F♯ / G♭ major, D♯ / E♭ minor) go to the flat name, except F♯. */
    var s = accidentalCount(sharp, ref), f = accidentalCount(flat, ref);
    return s < f || (s === f && rootPC === 6) ? sharp : flat;
  }
  /* Key signature as { letterIndex: accidental }, from the parent 7-note scale. */
  function scaleKeySignature(rootPC, type) {
    var sig = {};
    spellFrom(scaleTonic(rootPC, type), sigScaleType(type)).forEach(function (name) {
      var p = MN_.parsePitch(name);
      if (p.a) sig[p.l] = p.a;
    });
    return sig;
  }
  /* One octave, tonic to tonic, spelled: ['A♭4', 'B♭4', ..., 'A♭5']. */
  function spelledScale(rootPC, type) {
    var tonic = scaleTonic(rootPC, type);
    var names = spellFrom(tonic, type);
    names.push(MN_.pitchName(tonic) + (tonic.o + 1));
    return names;
  }
  function scaleDisplayName(rootPC, type) { return MN_.pitchName(scaleTonic(rootPC, type)) + ' ' + type.name; }

  /* The keys of one octave run, tonic to tonic, starting on the tonic nearest the
     left of the two-octave keyboard — the same notes the staff below shows and the
     Play buttons sound. Each key carries its spelled name (an E♯ sits on the F key). */
  function buildScaleToneMap(rootPC, scaleType) {
    var map = {};
    var names = spelledScale(rootPC, scaleType);
    var degrees = scaleType.degrees.concat([scaleType.degrees[0]]);
    var intervals = scaleType.intervals.concat([12]);
    intervals.forEach(function (iv, i) {
      map[rootPC + iv] = { label: degrees[i], name: MN_.pitchName(names[i]), isRoot: iv % 12 === 0, iv: iv % 12 };
    });
    return map;
  }

  /* Read-only keyboard that labels every active key with its scale degree
     instead of a fingering number, and marks the root distinctly. */
  function renderScaleKeyboard(container, opts) {
    var toneMap = (opts && opts.toneMap) || {};
    var playable = !opts || opts.playable !== false;

    const previous = container.contains(document.activeElement) && document.activeElement.matches(keySelector)
      ? pitch(document.activeElement) : null;
    container.innerHTML = '';
    var kb = document.createElement('div');
    kb.className = 'pc-keyboard pc-scale-keyboard' + (playable ? ' is-playable' : '');

    var whiteRow = document.createElement('div');
    whiteRow.className = 'pc-white-row';
    KEYS.white.forEach(function (k) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-key pc-white';
      btn.setAttribute('data-abs', k.absIndex);
      var tone = toneMap[k.absIndex];
      if (tone) {
        btn.classList.add('is-active');
        if (tone.isRoot) btn.classList.add('is-root');
        btn.setAttribute('data-quality', PT.degreeQuality(tone.label));
        btn.style.setProperty('--pc-hue', rainbowHue(tone.iv));
      }
      btn.setAttribute('aria-label', (tone ? tone.name : PT.noteLabel(k.absIndex)) + (tone ? ', scale degree ' + tone.label : ''));
      var nameTag = document.createElement('span');
      nameTag.className = 'pc-key-name';
      nameTag.textContent = tone ? tone.name : 'CDEFGAB'.charAt([0, 2, 4, 5, 7, 9, 11].indexOf(k.pc));
      btn.appendChild(nameTag);
      if (tone) {
        var dw = document.createElement('span');
        dw.className = 'pc-degree-num pc-degree-white';
        dw.textContent = tone.label;
        btn.appendChild(dw);
      }
      if (playable && tone) {
        btn.addEventListener('click', function () {
          if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(k.absIndex));
        });
      } else {
        btn.disabled = true;
      }
      whiteRow.appendChild(btn);
    });
    kb.appendChild(whiteRow);

    var blackLayer = document.createElement('div');
    blackLayer.className = 'pc-black-layer';
    var whiteWidth = 100 / PT.WHITE_COUNT;
    var blackWidth = whiteWidth * 0.62;
    KEYS.black.forEach(function (k) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-key pc-black';
      btn.setAttribute('data-abs', k.absIndex);
      var tone = toneMap[k.absIndex];
      if (tone) {
        btn.classList.add('is-active');
        if (tone.isRoot) btn.classList.add('is-root');
        btn.setAttribute('data-quality', PT.degreeQuality(tone.label));
        btn.style.setProperty('--pc-hue', rainbowHue(tone.iv));
      }
      btn.setAttribute('aria-label', (tone ? tone.name : PT.noteLabel(k.absIndex)) + (tone ? ', scale degree ' + tone.label : ''));
      btn.style.left = ((k.leftWhiteIdx + 1) * whiteWidth - blackWidth / 2) + '%';
      btn.style.width = blackWidth + '%';
      if (playable && tone) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(k.absIndex));
        });
      } else {
        btn.disabled = true;
      }
      if (tone) {
        var db = document.createElement('span');
        db.className = 'pc-degree-num pc-degree-black';
        db.textContent = tone.label;
        btn.appendChild(db);
        var bn = document.createElement('span');
        bn.className = 'pc-key-name pc-key-name-black';
        bn.textContent = tone.name;
        btn.appendChild(bn);
      }
      blackLayer.appendChild(btn);
    });
    kb.appendChild(blackLayer);

    container.appendChild(kb);
    PT.prepareKeyboard(kb, previous);
  }

  function buildScalePickers() {
    if (scaleRootPicker) {
      PT.PITCHES.forEach(function (name, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pc-pick-btn';
        var flatName = MN_.pitchName(MN_.fromMidi(60 + idx, true));
        btn.textContent = flatName === MN_.pitchName(MN_.fromMidi(60 + idx)) ? flatName : MN_.pitchName(MN_.fromMidi(60 + idx)) + '/' + flatName;
        setPickerState(btn, idx === scaleCurrentRoot);
        btn.addEventListener('click', function () {
          scaleCurrentRoot = idx;
          Array.from(scaleRootPicker.children).forEach(c => setPickerState(c, c === btn));
          renderScales();
        });
        scaleRootPicker.appendChild(btn);
      });
    }
    if (scaleTypePicker) {
      PT.SCALE_TYPES.forEach(function (st, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pc-pick-btn pc-type-btn';
        btn.textContent = st.name;
        setPickerState(btn, idx === 0);
        btn.addEventListener('click', function () {
          scaleCurrentType = st;
          Array.from(scaleTypePicker.children).forEach(c => setPickerState(c, c === btn));
          renderScales();
        });
        scaleTypePicker.appendChild(btn);
      });
    }
  }

  function renderScales() {
    if (!scaleBoard) return;
    var toneMap = buildScaleToneMap(scaleCurrentRoot, scaleCurrentType);
    renderScaleKeyboard(scaleBoard, { toneMap: toneMap });

    if (scaleMeta) {
      var name = scaleDisplayName(scaleCurrentRoot, scaleCurrentType);
      var noteNames = spelledScale(scaleCurrentRoot, scaleCurrentType).slice(0, -1).map(function (n) { return MN_.pitchName(n); });
      var sig = scaleKeySignature(scaleCurrentRoot, scaleCurrentType);
      var sigLetters = Object.keys(sig);
      var sigText = sigLetters.length ? sigLetters.length + ' ' + (sig[sigLetters[0]] > 0 ? 'sharp' : 'flat') + (sigLetters.length > 1 ? 's' : '') : 'no sharps or flats';
      var html = '<h3>' + name + '</h3>';
      html += '<p class="pc-enc-notes">' + scaleCurrentType.degrees.length + '-note scale</p>';
      html += '<p class="pc-enc-notes">Notes: ' + noteNames.join(' – ') + '</p>';
      html += '<p class="pc-enc-notes">Scale degrees: ' + scaleCurrentType.degrees.join(' – ') + '</p>';
      html += '<p class="pc-enc-notes">Key signature: ' + sigText + (sigScaleType(scaleCurrentType) !== scaleCurrentType ? ' (borrowed from ' + MN_.pitchName(scaleTonic(scaleCurrentRoot, scaleCurrentType)) + ' ' + sigScaleType(scaleCurrentType).name.replace(/ \(.*\)/, '').toLowerCase() + ')' : '') + '</p>';
      if (scaleCurrentType.mode) {
        var parentName = MN_.pitchName(spellFrom(scaleTonic(scaleCurrentRoot, scaleCurrentType), scaleCurrentType)[(8 - scaleCurrentType.mode) % 7]);
        html += '<p class="pc-enc-notes">' + MODE_ORDINALS[scaleCurrentType.mode] + ' mode of the major scale — the same seven notes as <strong>' + parentName + ' Major</strong>, just starting from ' + MN_.pitchName(scaleTonic(scaleCurrentRoot, scaleCurrentType)) + '.</p>';
      }
      html += '<p class="pc-enc-formula">' + scaleCurrentType.desc + '</p>';
      scaleMeta.innerHTML = html;
    }
  }

  buildScalePickers();
  renderScales();

  /* One clean octave run starting on the root, using its actual position on
     the keyboard rather than an arbitrary register — matches exactly what the
     scale keyboard above highlights. */
  function scaleIndices() {
    var abs = scaleCurrentType.intervals.map(function (iv) { return scaleCurrentRoot + iv; });
    abs.push(scaleCurrentRoot + 12);
    return abs;
  }

  var scalePlayUp = document.getElementById('pcScalePlayUp');
  var scalePlayDown = document.getElementById('pcScalePlayDown');
  var scalePlayUpDown = document.getElementById('pcScalePlayUpDown');
  /* Light each key and its staff note as the scale plays, so the class can follow
     the sound on both pictures at once. steps are indices into scaleIndices(). */
  var SCALE_STEP = 0.22;
  var scaleFollowTimers = [];
  function clearScaleFollow() {
    scaleFollowTimers.forEach(clearTimeout);
    scaleFollowTimers = [];
    document.querySelectorAll('.pc-scale-explorer .is-sounding').forEach(function (el) { el.classList.remove('is-sounding'); });
  }
  function playScaleSteps(steps) {
    if (!window.PianoAudio) return;
    var abs = scaleIndices();
    clearScaleFollow();
    window.PianoAudio.stop();
    window.PianoAudio.ready(function () { startScaleSteps(steps, abs); });
  }
  function startScaleSteps(steps, abs) {
    window.PianoAudio.broken(steps.map(function (i) { return PT.noteFreq(abs[i]); }), { interval: SCALE_STEP });
    steps.forEach(function (i, n) {
      scaleFollowTimers.push(setTimeout(function () {
        document.querySelectorAll('.pc-scale-explorer .is-sounding').forEach(function (el) { el.classList.remove('is-sounding'); });
        var key = scaleBoard && scaleBoard.querySelector('[data-abs="' + abs[i] + '"]');
        var note = document.querySelector('#pcScaleStaff .pc-note-group[data-index="' + i + '"]');
        if (key) key.classList.add('is-sounding');
        if (note) note.classList.add('is-sounding');
      }, n * SCALE_STEP * 1000));
    });
    scaleFollowTimers.push(setTimeout(clearScaleFollow, steps.length * SCALE_STEP * 1000 + 250));
  }
  function scaleSteps() { return scaleIndices().map(function (_, i) { return i; }); }
  if (scalePlayUp) scalePlayUp.addEventListener('click', function () { playScaleSteps(scaleSteps()); });
  if (scalePlayDown) scalePlayDown.addEventListener('click', function () { playScaleSteps(scaleSteps().reverse()); });
  if (scalePlayUpDown) scalePlayUpDown.addEventListener('click', function () {
    var up = scaleSteps();
    playScaleSteps(up.concat(up.slice(0, -1).reverse()));
  });
  if (window.AudioKit && window.AudioKit.onStop) window.AudioKit.onStop(clearScaleFollow);
  window.addEventListener('piano-studio-stop', clearScaleFollow);

  /* ---------- Studio bar: stop all audio, volume, keyboard size ---------- */
  var studioTimers = [];
  function laterTimer(fn, ms) { studioTimers.push(setTimeout(fn, ms)); }
  function studioStop() {
    window.dispatchEvent(new Event('piano-studio-stop'));
    studioTimers.forEach(clearTimeout); studioTimers = [];
    if (window.AudioKit) window.AudioKit.stopAll();
    else if (window.PianoAudio) window.PianoAudio.stop();
    document.querySelectorAll('.studio-playing').forEach(function (el) { el.classList.remove('studio-playing'); });
    if (typeof stopProgression === 'function') stopProgression();
  }
  // The workspace's Stop sound, Escape, tab switches and hidden tabs call AudioKit.stopAll(); end the
  // timers that would otherwise start the next chord or exercise step from a hidden panel.
  if (window.AudioKit) window.AudioKit.onStop(function () {
    studioTimers.forEach(clearTimeout); studioTimers = [];
    document.querySelectorAll('.studio-playing').forEach(function (el) { el.classList.remove('studio-playing'); });
    if (typeof stopProgression === 'function') stopProgression();
    if (typeof stopPiece === 'function') stopPiece();
    window.dispatchEvent(new Event('piano-studio-stop'));
  });
  var pcStopBtn = document.getElementById('pcStop');
  var pcVolumeIn = document.getElementById('pcVolume');
  var pcSizeSel = document.getElementById('pcSize');
  if (pcStopBtn) pcStopBtn.addEventListener('click', function () { studioStop(); });
  if (pcVolumeIn) {
    // Apply the slider once at the shared output, including the first tune.
    function syncVolume() {
      pcVolumeIn.setAttribute('aria-valuetext', pcVolumeIn.value + '%');
      window.PianoAudio.setVolume(Number(pcVolumeIn.value) / 100);
    }
    syncVolume();
    pcVolumeIn.addEventListener('input', syncVolume);
  }
  if (pcSizeSel) pcSizeSel.addEventListener('change', function () { document.body.classList.toggle('pc-large', pcSizeSel.value === 'large'); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) studioStop(); });
  window.addEventListener('pagehide', function () { studioStop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.target.closest('dialog, [role=dialog]')) studioStop(); });

  // A new demonstration stops the previous synth schedule and visual cursor.
  document.addEventListener('click', function (event) {
    var btn = event.target.closest('button');
    if (btn && btn.id !== 'pcPlayProg' && btn.id !== 'pcPiecePlay' &&
        !btn.closest('#pcBuilderBoard, #pcAnatomyBoard, #pcPieceKeyboard') &&
        (/Play|Broken|Hear|One at a time/i.test(btn.textContent) || btn.classList.contains('pc-key'))) studioStop();
  }, true);

  /* ---------- Voicings: close vs. open (spread) position ---------- */
  var voiceRootPicker = document.getElementById('pcVoiceRootPicker');
  var voiceTypePicker = document.getElementById('pcVoiceTypePicker');
  var voiceInversionPicker = document.getElementById('pcVoiceInversionPicker');
  var voiceKindPicker = document.getElementById('pcVoiceKindPicker');
  var voiceBoard = document.getElementById('pcVoiceBoard');
  var voiceMeta = document.getElementById('pcVoiceMeta');
  var VOICE_TYPES = PT.CHORD_TYPES.filter(function (ct) { return ct.intervals.length === 3 || ct.intervals.length === 4; });
  var voiceCurrentRoot = 0, voiceCurrentType = VOICE_TYPES[0], voiceCurrentInversion = 0, voiceCurrentKind = 'close';

  /* Same pitch classes as the close voicing, but the top note jumps up an
     octave when there's room — opens a gap in the middle of the chord. */
  function openVoicing(abs) {
    var sorted = abs.slice().sort(function (a, b) { return a - b; });
    if (sorted.length < 2) return null;
    var bumped = sorted[sorted.length - 1] + 12;
    if (bumped > PT.KEY_SPAN) return null;
    return sorted.slice(0, -1).concat(bumped);
  }

  function currentVoiceAbs() {
    var close = PT.voiceChord(voiceCurrentRoot, voiceCurrentType, voiceCurrentInversion);
    if (voiceCurrentKind === 'close') return close;
    return openVoicing(close) || close;
  }

  function buildVoicePickers() {
    if (voiceRootPicker) {
      PT.PITCHES.forEach(function (name, idx) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'pc-pick-btn';
        btn.textContent = rootButtonName(idx);
        setPickerState(btn, idx === voiceCurrentRoot);
        btn.addEventListener('click', function () {
          voiceCurrentRoot = idx;
          Array.from(voiceRootPicker.children).forEach(c => setPickerState(c, c === btn));
          renderVoicing();
        });
        voiceRootPicker.appendChild(btn);
      });
    }
    if (voiceTypePicker) {
      VOICE_TYPES.forEach(function (ct, idx) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'pc-pick-btn pc-type-btn';
        btn.textContent = ct.name;
        setPickerState(btn, idx === 0);
        btn.addEventListener('click', function () {
          voiceCurrentType = ct; voiceCurrentInversion = 0;
          Array.from(voiceTypePicker.children).forEach(c => setPickerState(c, c === btn));
          buildVoiceInversionPicker();
          renderVoicing();
        });
        voiceTypePicker.appendChild(btn);
      });
    }
    if (voiceKindPicker) {
      [['close', 'Close'], ['open', 'Open']].forEach(function (pair) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'pc-pick-btn pc-type-btn';
        btn.textContent = pair[1];
        setPickerState(btn, pair[0] === voiceCurrentKind);
        btn.addEventListener('click', function () {
          voiceCurrentKind = pair[0];
          Array.from(voiceKindPicker.children).forEach(c => setPickerState(c, c === btn));
          renderVoicing();
        });
        voiceKindPicker.appendChild(btn);
      });
    }
  }

  function buildVoiceInversionPicker() {
    if (!voiceInversionPicker) return;
    voiceInversionPicker.innerHTML = '';
    var toneCount = voiceCurrentType.intervals.length;
    for (var i = 0; i < toneCount; i++) {
      (function (idx) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'pc-pick-btn pc-inv-btn';
        btn.textContent = PT.INVERSION_LABELS[idx] || (idx + 'th inversion');
        setPickerState(btn, idx === voiceCurrentInversion);
        btn.addEventListener('click', function () {
          voiceCurrentInversion = idx;
          Array.from(voiceInversionPicker.children).forEach(c => setPickerState(c, c === btn));
          renderVoicing();
        });
        voiceInversionPicker.appendChild(btn);
      })(i);
    }
  }

  function renderVoicing() {
    if (!voiceBoard) return;
    var close = PT.voiceChord(voiceCurrentRoot, voiceCurrentType, voiceCurrentInversion);
    var open = openVoicing(close);
    var abs = voiceCurrentKind === 'close' ? close : (open || close);
    var sortedAbs = abs.slice().sort(function (a, b) { return a - b; });
    var name = PT.chordDisplayName(voiceCurrentRoot, voiceCurrentType);
    var spelling = PT.spellChord(voiceCurrentRoot, voiceCurrentType);
    var active = {};
    abs.forEach(function (idx) { active[idx] = true; });
    var fingerMap = buildFingerMap(sortedAbs);
    var qualityMap = buildQualityMap(voiceCurrentRoot, voiceCurrentType, sortedAbs);
    renderKeyboard(voiceBoard, { active: active, spelling: spelling, fingerMap: fingerMap, qualityMap: qualityMap, interactive: false });
    if (voiceMeta) {
      var span = sortedAbs[sortedAbs.length - 1] - sortedAbs[0];
      var notesLine = sortedAbs.map(function (idx) { return PT.spelledNote(idx, spelling); }).join(' – ');
      var kindLabel = voiceCurrentKind === 'close' ? 'Close position' : (open ? 'Open / spread position' : 'Open position (no room to spread — showing close)');
      voiceMeta.innerHTML = '<h3>' + name + '</h3>' +
        '<p class="pc-enc-notes"><strong>' + kindLabel + '</strong> — ' + PT.INVERSION_LABELS[voiceCurrentInversion] + '</p>' +
        '<p class="pc-enc-notes">Notes: ' + notesLine + '</p>' +
        '<p class="pc-enc-notes">Span: ' + span + ' semitones (' + (span > 12 ? 'wider than an octave' : 'within an octave') + ')</p>' +
        (span > PT.HAND_REACH ? '<p class="pc-enc-notes">Too wide for one hand: play the top note with your right hand and the rest with your left.</p>' : '');
    }
  }

  function currentVoiceIndices() { return currentVoiceAbs(); }
  var voicePlayBlock = document.getElementById('pcVoicePlayBlock');
  var voicePlayBrokenUp = document.getElementById('pcVoicePlayBrokenUp');
  var voicePlayBrokenDown = document.getElementById('pcVoicePlayBrokenDown');
  var voicePlayBrokenUpDown = document.getElementById('pcVoicePlayBrokenUpDown');
  if (voicePlayBlock) voicePlayBlock.addEventListener('click', function () { studioStop(); playIndices(currentVoiceIndices(), 'block'); });
  if (voicePlayBrokenUp) voicePlayBrokenUp.addEventListener('click', function () { studioStop(); playIndices(currentVoiceIndices(), 'brokenUp'); });
  if (voicePlayBrokenDown) voicePlayBrokenDown.addEventListener('click', function () { studioStop(); playIndices(currentVoiceIndices(), 'brokenDown'); });
  if (voicePlayBrokenUpDown) voicePlayBrokenUpDown.addEventListener('click', function () { studioStop(); playIndices(currentVoiceIndices(), 'brokenUpDown'); });

  var voiceSendToBuilder = document.getElementById('pcVoiceSendToBuilder');
  if (voiceSendToBuilder) voiceSendToBuilder.addEventListener('click', function () {
    builderActive = {};
    currentVoiceIndices().forEach(function (idx) { builderActive[idx] = true; });
    renderBuilder();
    showBuilder();
  });

  buildVoicePickers();
  buildVoiceInversionPicker();
  renderVoicing();

  /* ---------- Progressions: build a chord chart, play it back with a moving cursor ---------- */
  var pcProgression = [], pcProgressionPlaying = false;
  var progList = document.getElementById('pcProgression');
  var progTransport = document.getElementById('pcTransport');
  var progNowBoard = document.getElementById('pcNowBoard');
  var progPlayBtn = document.getElementById('pcPlayProg');

  function progressionChordType(suffix) { return PT.CHORD_TYPES.filter(function (c) { return c.suffix === suffix; })[0]; }

  function saveProgression() {
    try { localStorage.setItem('piano-studio-progression-v1', JSON.stringify(pcProgression)); } catch (e) { /* ignore */ }
  }

  function addProgressionEntry(name, abs) {
    studioStop();
    if (pcProgression.length >= 32) { if (progTransport) progTransport.textContent = '32 bars is the limit. Remove a bar to add another.'; return false; }
    pcProgression.push({ name: name, abs: abs.slice() });
    renderProgression();
    if (progTransport) progTransport.textContent = 'Added ' + name + ' as bar ' + pcProgression.length + '.';
    return true;
  }

  window.addEventListener('piano-add-route', function (event) {
    event.detail.entries.forEach(function (entry) {
      if (addProgressionEntry(entry.name, entry.abs)) event.detail.added++;
    });
  });

  /* Spell a bar's notes to match the root in its name, so D♯m added in B major stays D♯–F♯–A♯. */
  function entrySpelling(entry) {
    var matches = PT.detectChords(entry.abs).matches, root = (/^[A-G][♯♭]?/.exec(entry.name) || [''])[0];
    var pc = root ? PT.mod12(MN_.parsePitch(root + '4').midi) : -1;
    var match = matches.filter(function (m) { return m.root === pc; })[0];
    if (match) return PT.spellChord(pc, match.chordType, root);
    return matches.length ? PT.spellChord(matches[0].root, matches[0].chordType) : null;
  }
  /* Bars saved before chords were spelled properly have names like "A# (IV)". */
  function respellSavedName(name) {
    var m = /^([A-G]#?)([^ /]*)(?:\/([A-G]#?))?( \(.*\))?$/.exec(name), type = m && progressionChordType(m[2]);
    if (!type || name.indexOf('#') < 0) return name;
    var spelling = PT.spellChord(PT.PITCHES.indexOf(m[1]), type);
    return spelling.root + type.suffix + (m[3] ? '/' + (spelling.byPc[PT.PITCHES.indexOf(m[3])] || m[3]) : '') + (m[4] || '');
  }

  function showNowPlaying(entry) {
    if (!progNowBoard) return;
    if (!entry) { progNowBoard.hidden = true; return; }
    progNowBoard.hidden = false;
    var title = document.createElement('p'); title.className = 'studio-now-title'; title.textContent = 'Now: ' + entry.name;
    var board = document.createElement('div');
    progNowBoard.replaceChildren(title, board);
    var sorted = entry.abs.slice().sort(function (a, b) { return a - b; });
    var active = {};
    sorted.forEach(function (idx) { active[idx] = true; });
    var detection = PT.detectChords(sorted);
    var qualityMap = detection.matches.length
      ? buildQualityMap(detection.matches[0].root, detection.matches[0].chordType, sorted)
      : {};
    renderKeyboard(board, {
      spelling: entrySpelling(entry),
      active: active,
      fingerMap: buildFingerMap(sorted),
      qualityMap: qualityMap,
      interactive: false,
      playable: false
    });
  }

  function renderProgression() {
    if (!progList) return;
    progList.replaceChildren();
    pcProgression.forEach(function (entry, i) {
      var li = document.createElement('li');
      var title = document.createElement('strong'); title.textContent = 'Bar ' + (i + 1) + ' · ' + entry.name; li.appendChild(title);
      var notes = document.createElement('p'); notes.textContent = 'Notes: ' + entry.abs.slice().sort(function (a, b) { return a - b; }).map(function (idx) { return PT.spelledNote(idx, entrySpelling(entry)); }).join(' – '); li.appendChild(notes);
      function control(label, action, disabled) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pc-btn'; b.textContent = label;
        b.setAttribute('aria-label', label + ' bar ' + (i + 1) + ' ' + entry.name);
        b.disabled = !!disabled;
        b.onclick = function () { studioStop(); action(); };
        li.appendChild(b);
      }
      control('Hear', function () { playIndices(entry.abs, 'block'); });
      control('Earlier', function () { var item = pcProgression.splice(i, 1)[0]; pcProgression.splice(i - 1, 0, item); renderProgression(); }, i === 0);
      control('Later', function () { var item = pcProgression.splice(i, 1)[0]; pcProgression.splice(i + 1, 0, item); renderProgression(); }, i === pcProgression.length - 1);
      control('Remove', function () { pcProgression.splice(i, 1); renderProgression(); });
      progList.appendChild(li);
    });
    if (progPlayBtn) progPlayBtn.disabled = !pcProgression.length;
    var clearProgBtn = document.getElementById('pcClearProg');
    if (clearProgBtn) clearProgBtn.disabled = !pcProgression.length;
    if (progList) progList.setAttribute('data-empty', 'Your progression is empty. Load a pattern, press a quick chord, or add one from the Chord library or Voicings.');
    saveProgression();
  }

  function loadProgressionPreset() {
    studioStop(); pcProgression = [];
    var root = Number(pcKeySel.value), pattern = document.getElementById('pcPreset').value;
    var entries = pattern === 'easy' ? [[4, 'm', 'Em'], [9, 'm', 'Am']]
      : pattern === 'pop' ? [[0, '', 'I'], [7, '', 'V'], [9, 'm', 'vi'], [5, '', 'IV']]
      : pattern === 'cadence' ? [[2, 'm', 'ii'], [7, '', 'V'], [0, '', 'I']]
      : [[0, '7', 'I7'], [0, '7', 'I7'], [0, '7', 'I7'], [0, '7', 'I7'], [5, '7', 'IV7'], [5, '7', 'IV7'], [0, '7', 'I7'], [0, '7', 'I7'], [7, '7', 'V7'], [5, '7', 'IV7'], [0, '7', 'I7'], [7, '7', 'V7']];
    /* the "easy" pattern is fixed Em–Am regardless of key, matching how a
       true beginner meets their first chord change before transposing */
    entries.forEach(function (e) {
      var pc = pattern === 'easy' ? e[0] : PT.mod12(root + e[0]);
      var ct = progressionChordType(e[1]);
      var abs = PT.voiceChord(pc, ct, 0);
      pcProgression.push({ name: PT.chordDisplayName(pc, ct, pattern === 'easy' ? null : keyRootName(root, e[0])) + (pattern === 'easy' ? '' : ' (' + e[2] + ')'), abs: abs });
    });
    renderProgression();
    if (progTransport) progTransport.textContent = 'Pattern ready. Four beats per bar; start slowly.';
  }

  function stopProgression() {
    if (!pcProgressionPlaying) return;
    pcProgressionPlaying = false;
    showNowPlaying(null);
    if (progTransport) progTransport.textContent = 'Stopped. Press Play progression to start again from bar 1.';
    if (progPlayBtn) progPlayBtn.textContent = 'Play progression';
  }

  var FRIENDLY_KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  var pcKeySel = document.getElementById('pcKey');
  if (pcKeySel) FRIENDLY_KEYS.forEach(function (name, idx) { var o = document.createElement('option'); o.value = idx; o.textContent = name; pcKeySel.appendChild(o); });
  /* The chord root as the chosen key spells it: degree letters counted up from the tonic. */
  function keyRootName(keyIndex, semitones) {
    var offset = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][semitones];
    return MN_.pitchName(MN_.spellPattern(FRIENDLY_KEYS[keyIndex] + '4', [semitones], [offset])[0]);
  }
  var progQuickEl = document.getElementById('pcProgQuickChords');
  var PROG_DIATONIC = [
    [0, '', 'I'], [2, 'm', 'ii'], [4, 'm', 'iii'], [5, '', 'IV'],
    [7, '', 'V'], [9, 'm', 'vi'], [11, 'dim', 'vii°']
  ];
  function renderProgQuickChords() {
    if (!progQuickEl || !pcKeySel) return;
    var root = Number(pcKeySel.value) || 0;
    progQuickEl.replaceChildren();
    PROG_DIATONIC.forEach(function (item) {
      var pc = PT.mod12(root + item[0]);
      var ct = progressionChordType(item[1]);
      var name = PT.chordDisplayName(pc, ct, keyRootName(root, item[0]));
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-pick-btn';
      btn.textContent = item[2] + ' · ' + name;
      btn.setAttribute('aria-label', 'Add ' + name + ' (' + item[2] + ' in ' + FRIENDLY_KEYS[root] + ') to progression');
      btn.addEventListener('click', function () {
        var abs = PT.voiceChord(pc, ct, 0);
        if (addProgressionEntry(name + ' (' + item[2] + ')', abs)) {
          flashButton(btn, '✓ ' + name);
        }
      });
      progQuickEl.appendChild(btn);
    });
  }
  if (pcKeySel) pcKeySel.addEventListener('change', renderProgQuickChords);
  renderProgQuickChords();
  var pcLoadBtn = document.getElementById('pcLoad');
  if (pcLoadBtn) pcLoadBtn.addEventListener('click', loadProgressionPreset);
  var pcClearProgBtn = document.getElementById('pcClearProg');
  if (pcClearProgBtn) pcClearProgBtn.addEventListener('click', function () { studioStop(); pcProgression = []; renderProgression(); if (progTransport) progTransport.textContent = 'Empty. Load a pattern or add a voicing from an explorer.'; });

  if (progPlayBtn) progPlayBtn.addEventListener('click', function () {
    var wasPlaying = pcProgressionPlaying;
    studioStop();
    if (wasPlaying) return; /* the same button toggles playback off */
    if (!window.PianoAudio || !window.PianoAudio.getContext()) { if (progTransport) progTransport.textContent = 'Audio is unavailable in this browser.'; return; }
    var bpm = Math.max(40, Math.min(180, Number(document.getElementById('pcTempo').value) || 76));
    document.getElementById('pcTempo').value = bpm;
    var beat = 60 / bpm, style = document.getElementById('pcStyle').value;
    var loopCheck = document.getElementById('pcLoop');
    pcProgressionPlaying = true; progPlayBtn.textContent = '■ Stop progression';
    function cycle() {
      pcProgression.forEach(function (entry, i) {
        var freqs = entry.abs.slice().sort(function (a, b) { return a - b; }).map(function (idx) { return PT.noteFreq(idx); });
        for (var b = 0; b < 4; b++) {
          var when = (i * 4 + b) * beat;
          if (style === 'arp') window.PianoAudio.tone(freqs[b % freqs.length], { delay: when, duration: beat * 0.95 });
          else if (b === 0) freqs.forEach(function (f, j) { window.PianoAudio.tone(f, { delay: when + j * 0.012, duration: style === 'sustain' ? beat * 3.8 : beat * 0.85 }); });
          (function (bar, pulse, delay) {
            laterTimer(function () {
              document.querySelectorAll('#pcProgression li').forEach(function (el, n) { el.classList.toggle('studio-playing', n === bar); });
              if (pulse === 0) showNowPlaying(entry);
              if (progTransport) progTransport.textContent = 'Bar ' + (bar + 1) + ' of ' + pcProgression.length + ' · ' + entry.name + ' · beat ' + (pulse + 1) + ' of 4';
            }, delay * 1000);
          })(i, b, when);
        }
      });
      laterTimer(function () {
        if (loopCheck && loopCheck.checked) cycle();
        else { studioStop(); if (progTransport) progTransport.textContent = 'Finished. Repeat slowly, then try playing along.'; }
      }, pcProgression.length * 4 * beat * 1000);
    }
    window.PianoAudio.ready(cycle);
  });

  var addChordToProgressionBtn = document.getElementById('pcAddChordToProgression');
  if (addChordToProgressionBtn) addChordToProgressionBtn.addEventListener('click', function () {
    var abs = currentEncIndices();
    if (addProgressionEntry(PT.chordDisplayName(encCurrentRoot, encCurrentType), abs)) flashButton(addChordToProgressionBtn, '✓ Added as bar ' + pcProgression.length);
  });
  var voiceAddToProgressionBtn = document.getElementById('pcVoiceAddToProgression');
  if (voiceAddToProgressionBtn) voiceAddToProgressionBtn.addEventListener('click', function () {
    if (addProgressionEntry(PT.chordDisplayName(voiceCurrentRoot, voiceCurrentType), currentVoiceIndices())) flashButton(voiceAddToProgressionBtn, '✓ Added as bar ' + pcProgression.length);
  });

  try {
    var savedProg = JSON.parse(localStorage.getItem('piano-studio-progression-v1') || 'null');
    if (Array.isArray(savedProg)) {
      pcProgression = savedProg.filter(function (e) {
        return typeof e.name === 'string' && e.name.length < 100 && Array.isArray(e.abs) && e.abs.length &&
          e.abs.every(function (v) { return Number.isInteger(v) && v >= 0 && v <= PT.KEY_SPAN; });
      }).slice(0, 32);
      pcProgression.forEach(function (e) { e.name = respellSavedName(e.name); });
    }
  } catch (e) { /* ignore */ }
  renderProgression();

  function addPracticeItem(item) {
    return window.InstrumentWorksheet.addMany([window.InstrumentWorksheetCore.pianoItem(item)]);
  }

  function flashButton(btn, msg) {
    if (!btn) return;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = msg;
    clearTimeout(btn._flash);
    btn._flash = setTimeout(function () { btn.textContent = btn.dataset.label; }, 1600);
    var live = document.getElementById('pcLiveStatus');
    if (live) live.textContent = msg;
  }

  var addChordToPracticeBtn = document.getElementById('pcAddChordToPractice');
  if (addChordToPracticeBtn) addChordToPracticeBtn.addEventListener('click', function () {
    var added = addPracticeItem({
      kind: 'chord',
      rootPC: encCurrentRoot,
      typeSuffix: encCurrentType.suffix,
      inversionIndex: encCurrentInversion
    });
    flashButton(addChordToPracticeBtn, added ? '✓ Added to worksheet' : 'Worksheet full');
  });

  var addScaleToPracticeBtn = document.getElementById('pcAddScaleToPractice');
  if (addScaleToPracticeBtn) addScaleToPracticeBtn.addEventListener('click', function () {
    var added = addPracticeItem({ kind: 'scale', rootPC: scaleCurrentRoot, scaleKey: scaleCurrentType.key });
    flashButton(addScaleToPracticeBtn, added ? '✓ Added to worksheet' : 'Worksheet full');
  });

  /* ---------- Hand position (five-finger position, both hands) ---------- */

  var HAND_POSITIONS = {
    right: { fingers: { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5 }, order: [0, 2, 4, 5, 7], label: 'Right hand', desc: 'Thumb (1) on Middle C, pinky (5) on G — the standard beginner "C position."' },
    left: { fingers: { 0: 5, 2: 4, 4: 3, 5: 2, 7: 1 }, order: [0, 2, 4, 5, 7], label: 'Left hand', desc: 'Pinky (5) on C, thumb (1) on G — mirrored from the right hand. On a real piano this same shape sits an octave or more lower; we show it here on the same five keys so you can compare finger numbers directly.' }
  };
  var handBoard = document.getElementById('pcHandBoard');
  var handMeta = document.getElementById('pcHandMeta');
  var handCurrent = 'right';

  function renderHandPosition() {
    if (!handBoard) return;
    var pos = HAND_POSITIONS[handCurrent];
    var active = {};
    pos.order.forEach(function (idx) { active[idx] = true; });
    renderKeyboard(handBoard, { active: active, fingerMap: pos.fingers, interactive: false });
    if (handMeta) handMeta.innerHTML = '<h3>' + pos.label + ' — five-finger C position</h3><p class="pc-enc-notes">' + pos.desc + '</p>';
    Array.prototype.forEach.call(document.querySelectorAll('.pc-hand-toggle'), function (btn) {
      setPickerState(btn, btn.getAttribute('data-hand') === handCurrent);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.pc-hand-toggle'), function (btn) {
    btn.addEventListener('click', function () { handCurrent = btn.getAttribute('data-hand'); renderHandPosition(); });
  });
  renderHandPosition();

  var handPlayUp = document.getElementById('pcHandPlayUp');
  var handPlayDown = document.getElementById('pcHandPlayDown');
  if (handPlayUp) handPlayUp.addEventListener('click', function () {
    if (!window.PianoAudio) return;
    var pos = HAND_POSITIONS[handCurrent];
    window.PianoAudio.broken(pos.order.map(function (idx) { return PT.noteFreq(idx); }), { interval: 0.32 });
  });
  if (handPlayDown) handPlayDown.addEventListener('click', function () {
    if (!window.PianoAudio) return;
    var pos = HAND_POSITIONS[handCurrent];
    window.PianoAudio.broken(pos.order.slice().reverse().map(function (idx) { return PT.noteFreq(idx); }), { interval: 0.32 });
  });

  /* ---------- Keyboard anatomy explorer (#anatomy) ---------- */
  var anatomyBoard = document.getElementById('pcAnatomyBoard');
  var anatomyFindC = document.getElementById('pcAnatomyFindC');
  var anatomyWalk12 = document.getElementById('pcAnatomyWalk12');
  var anatomyClear = document.getElementById('pcAnatomyClear');
  var anatomyStatus = document.getElementById('pcAnatomyStatus');
  var anatomyHighlight = {};
  var anatomyLandmarks = {};
  var anatomyBadges = {};
  var anatomyFindingC = false;
  var anatomyWalkTimers = [];

  var anatomyWalkRun = 0; /* a walk still waiting for the samples is dropped when this moves on */
  function stopAnatomyWalk() {
    anatomyWalkTimers.forEach(clearTimeout);
    anatomyWalkTimers = [];
    anatomyWalkRun++;
  }
  window.addEventListener('piano-studio-stop', stopAnatomyWalk);

  function renderAnatomyBoard() {
    if (!anatomyBoard) return;
    renderKeyboard(anatomyBoard, {
      active: anatomyHighlight,
      landmarks: anatomyLandmarks,
      badges: anatomyBadges,
      interactive: true,
      onToggle: function (absIndex) {
        stopAnatomyWalk();
        anatomyFindingC = false;
        if (anatomyFindC) anatomyFindC.setAttribute('aria-pressed', 'false');
        anatomyLandmarks = {};
        anatomyBadges = {};
        anatomyHighlight = {};
        anatomyHighlight[absIndex] = true;
        renderAnatomyBoard();
        if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(absIndex));
        if (anatomyStatus) {
          var isBlack = [1, 3, 6, 8, 10].indexOf(PT.mod12(absIndex)) !== -1;
          anatomyStatus.textContent = PT.noteLabel(absIndex) + ' — ' +
            (isBlack ? 'black key (sharp/flat)' : 'white key (natural)') +
            ' · ' + absIndex + (absIndex === 1 ? ' semitone' : ' semitones') + ' above Middle C (C4).';
        }
      }
    });
  }

  bindComputerKeys(anatomyBoard, function (absIndex) {
    stopAnatomyWalk();
    anatomyFindingC = false;
    if (anatomyFindC) anatomyFindC.setAttribute('aria-pressed', 'false');
    anatomyLandmarks = {};
    anatomyBadges = {};
    anatomyHighlight = {};
    anatomyHighlight[absIndex] = true;
    renderAnatomyBoard();
    if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(absIndex));
    if (anatomyStatus) {
      var isBlack = [1, 3, 6, 8, 10].indexOf(PT.mod12(absIndex)) !== -1;
      anatomyStatus.textContent = PT.noteLabel(absIndex) + ' — ' +
        (isBlack ? 'black key (sharp/flat)' : 'white key (natural)') +
        ' · ' + absIndex + (absIndex === 1 ? ' semitone' : ' semitones') + ' above Middle C (C4).';
    }
  });

  if (anatomyFindC) anatomyFindC.addEventListener('click', function () {
    stopAnatomyWalk();
    anatomyFindingC = !anatomyFindingC;
    anatomyFindC.setAttribute('aria-pressed', String(anatomyFindingC));
    anatomyBadges = {};
    if (anatomyFindingC) {
      anatomyHighlight = { 0: true, 12: true, 24: true };
      anatomyLandmarks = { 1: true, 3: true, 13: true, 15: true };
      if (window.PianoAudio) window.PianoAudio.broken([0, 12, 24].map(PT.noteFreq), { interval: 0.25 });
      if (anatomyStatus) anatomyStatus.textContent = 'Three Cs on this two-octave keyboard (C4, C5, C6) — each sits just left of a pair of two black keys (gold).';
    } else {
      anatomyHighlight = {};
      anatomyLandmarks = {};
      if (anatomyStatus) anatomyStatus.textContent = 'Click any key to hear its pitch and see its distance from Middle C (C4).';
    }
    renderAnatomyBoard();
  });

  if (anatomyWalk12) anatomyWalk12.addEventListener('click', function () {
    stopAnatomyWalk();
    anatomyFindingC = false;
    if (anatomyFindC) anatomyFindC.setAttribute('aria-pressed', 'false');
    anatomyLandmarks = {};
    anatomyHighlight = {};
    anatomyBadges = {};
    if (!window.PianoAudio || !window.PianoAudio.getContext()) return;
    window.PianoAudio.stop();
    var run = anatomyWalkRun;
    window.PianoAudio.ready(function () { if (run === anatomyWalkRun) walkOctave(); });
  });
  function walkOctave() {
    for (var s = 0; s <= 12; s++) {
      (function (step) {
        anatomyWalkTimers.push(setTimeout(function () {
          anatomyHighlight = {};
          anatomyHighlight[step] = true;
          anatomyBadges[step] = String(step);
          renderAnatomyBoard();
          window.PianoAudio.tone(PT.noteFreq(step), { duration: 0.45 });
          if (anatomyStatus) {
            var extra = step === 5 ? ' — E to F has no black key between!' : (step === 12 ? ' — B to C has no black key between: 12 semitones = 1 octave!' : '');
            anatomyStatus.textContent = 'Semitone ' + step + ' of 12: ' + PT.noteLabel(step) + extra;
          }
        }, step * 280));
      })(s);
    }
  }

  if (anatomyClear) anatomyClear.addEventListener('click', function () {
    stopAnatomyWalk();
    anatomyFindingC = false;
    if (anatomyFindC) anatomyFindC.setAttribute('aria-pressed', 'false');
    anatomyHighlight = {};
    anatomyLandmarks = {};
    anatomyBadges = {};
    renderAnatomyBoard();
    if (anatomyStatus) anatomyStatus.textContent = 'Click any key to hear its pitch and see its distance from Middle C (C4).';
  });

  renderAnatomyBoard();

  /* ---------- Staff notation engine ----------
     A simplified single-clef (treble) engraving: this whole lesson's keyboard
     never goes below Middle C, so every note that needs drawing lands on or
     above the treble staff. Vertical placement is computed in "diatonic
     steps" — one step per natural letter name, independent of accidentals —
     which is exactly how real engraving spaces lines and spaces evenly
     regardless of sharps. Reference: E4 (the treble staff's bottom line) = 0. */
  var LETTER_ORDER = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var PC_TO_LETTER = {
    0: { letter: 'C', acc: 0 }, 1: { letter: 'C', acc: 1 }, 2: { letter: 'D', acc: 0 }, 3: { letter: 'D', acc: 1 },
    4: { letter: 'E', acc: 0 }, 5: { letter: 'F', acc: 0 }, 6: { letter: 'F', acc: 1 }, 7: { letter: 'G', acc: 0 },
    8: { letter: 'G', acc: 1 }, 9: { letter: 'A', acc: 0 }, 10: { letter: 'A', acc: 1 }, 11: { letter: 'B', acc: 0 }
  };
  var STAFF_REF_STEP = 4 * 7 + 2; /* E4 */

  function diatonicStep(absIndex) {
    var octave = 4 + Math.floor(absIndex / 12);
    var pc = PT.mod12(absIndex);
    var info = PC_TO_LETTER[pc];
    var letterIndex = LETTER_ORDER.indexOf(info.letter);
    return (octave * 7 + letterIndex) - STAFF_REF_STEP;
  }

  var STAFF_SPACE = 9; /* px per diatonic step */
  var STAFF_TOP_PAD = 46; /* room above the top line for high ledger lines + clef */
  var STAFF_BOTTOM_PAD = 40;
  var STAFF_LINE_COUNT = 5;

  /* Renders a horizontal sequence of notes on a single treble staff. `notes`
     is [{absIndex, dur, dotted}]. opts.showLabels prints the letter name
     under each note; opts.onNoteClick(index) makes every notehead clickable;
     opts.currentIndex highlights one note (the playback cursor). */
  // Note names / colours: staffs drawn here redraw when the student changes them.
  if (window.MusicNotation && window.MusicNotation.onPreferencesChange) window.MusicNotation.onPreferencesChange(function () {
    pcStaffHosts.forEach(function (c) { if (c.isConnected && c._pcRedraw) c._pcRedraw(); });
  });
  function remember(container, fn) { container._pcRedraw = fn; if (pcStaffHosts.indexOf(container) === -1) pcStaffHosts.push(container); }
  function renderStaff(container, notes, opts) {
    opts = opts || {};
    remember(container, function () { renderStaff(container, notes, opts); });
    var MN = window.MusicNotation, space = 14, hs = space / 2;
    var cellW = Math.max(42, opts.cellWidth || 54);
    var spelled = notes.map(function(n) { return n.spelling ? MN.parsePitch(n.spelling) : MN.fromMidi(n.absIndex + 60); });
    var clefName = opts.clef === 'bass' ? 'bass' : 'treble';
    var steps = spelled.map(function(n){return n.diatonic - MN.clefs[clefName].bottom;});
    var top = Math.max(14, Math.max.apply(null, steps)) * hs + 12;
    var bottom = Math.max(5, -Math.min.apply(null, steps)) * hs + 34;
    var height = top + bottom, width = Math.max(220, 86 + notes.length * cellW + 30);
    var svg = '<svg class="pc-staff-svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img" aria-label="' + (clefName === 'bass' ? 'Bass' : 'Treble') + ' staff: ' + MN.escape(opts.description || notes.map(function(n,i){return n.spelling || PT.noteLabel(n.absIndex);}).join(', ')) + '">';
    for(var li=0;li<5;li++) svg += '<line class="pc-staff-line" x1="8" x2="' + (width-8) + '" y1="' + (top-li*space) + '" y2="' + (top-li*space) + '"/>';
    svg += MN.clef(clefName, 16, top, hs);
    notes.forEach(function(n,i) {
      var x=84+i*cellW, step=steps[i], y=top-step*hs, pitch=spelled[i];
      svg += '<g class="pc-note-group' + (opts.currentIndex===i?' is-current':'') + (opts.onNoteClick?' is-clickable':'') + '" data-index="' + i + '">';
      MN.ledgerSteps(step).forEach(function(st){svg += '<line class="pc-staff-ledger" x1="' + (x-13) + '" x2="' + (x+13) + '" y1="' + (top-st*hs) + '" y2="' + (top-st*hs) + '"/>';});
      // These instructional sequences have no key signature/bar context: spell every altered note,
      // and explicitly cancel an earlier accidental at the same written pitch.
      if(pitch.a || spelled.slice(0,i).some(function(prev){return prev.l===pitch.l && prev.o===pitch.o && prev.a;})) svg += MN.accidental(pitch.a,x-26,y,space);
      svg += '<g class="mn-note">' + MN.note(x,y,space,n.dur||1,!!n.dotted,step<4,'',step%2===0) + '</g>';
      // Reading quizzes stay plain: a lettered head would give the answer away.
      if (MN.preferredHead && !opts.plain) svg += MN.preferredHead(pitch, x, y, n.dur || 1, space, 'mn-nhead');
      if (/^[1-5]$/.test(String(n.finger || ''))) svg += '<text class="pc-note-label pc-fingering" x="' + x + '" y="' + (height-30) + '">' + n.finger + '</text>';
      if(opts.showLabels) svg += '<text class="pc-note-label" x="' + x + '" y="' + (height-10) + '">' + MN.escape(n.spelling || PT.noteLabel(n.absIndex)) + '</text>';
      svg += '</g>';
    });
    container.innerHTML=svg+'</svg>';
    if(opts.onNoteClick) Array.prototype.forEach.call(container.querySelectorAll('.pc-note-group'),function(g){g.addEventListener('click',function(){opts.onNoteClick(Number(g.dataset.index));});});
  }

  PT.renderStaff = renderStaff;

  /* ---------- Reading music: click a key, see it appear on the staff ---------- */
  var readBoard = document.getElementById('pcReadBoard');
  var readStaff = document.getElementById('pcReadStaff');
  var readLabel = document.getElementById('pcReadLabel');
  var readClef = 'treble';
  var readActive = { 4: true };

  function renderReading() {
    if (!readBoard) return;
    var isBass = readClef === 'bass';
    var baseOct = isBass ? 2 : 4;
    var offset = isBass ? -24 : 0;
    renderKeyboard(readBoard, {
      active: readActive,
      baseOctave: baseOct,
      pitchOffset: offset,
      interactive: true,
      onToggle: function (absIndex) {
        readActive = {};
        readActive[absIndex] = true;
        renderReading();
        if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(absIndex + offset));
      }
    });
    var idx = Number(Object.keys(readActive)[0]);
    var actualIdx = idx + offset;
    if (readStaff) renderStaff(readStaff, [{ absIndex: actualIdx, dur: 1 }], { clef: readClef, showLabels: false, cellWidth: 90, plain: true });
    if (readLabel) {
      var info = PC_TO_LETTER[PT.mod12(actualIdx)];
      var MN = window.MusicNotation;
      var step = MN ? MN.fromMidi(60 + actualIdx).diatonic - MN.clefs[readClef].bottom : diatonicStep(actualIdx);
      var where = PT.staffPlace(step, readClef);
      readLabel.textContent = PT.noteLabel(idx, baseOct) + (info.acc ? ' (sharp)' : '') + ' — sits ' + (where.indexOf('space') >= 0 ? 'in ' : 'on ') + where + '.';
    }
  }
  document.querySelectorAll('.pc-read-clef').forEach(function (btn) {
    btn.addEventListener('click', function () {
      readClef = btn.getAttribute('data-clef') === 'bass' ? 'bass' : 'treble';
      document.querySelectorAll('.pc-read-clef').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      readActive = readClef === 'bass' ? { 12: true } : { 4: true };
      renderReading();
    });
  });
  renderReading();

  /* ---------- Note-ID flashcard quiz ---------- */
  var quizStaffEl = document.getElementById('pcQuizStaff');
  var quizLetters = document.getElementById('pcQuizLetters');
  var quizResultEl = document.getElementById('pcQuizNoteResult');
  var quizScoreEl = document.getElementById('pcQuizNoteScore');
  var quizNextBtn = document.getElementById('pcNoteQuizNext');
  const quizLevel = document.getElementById('pcQuizLevel');
  const quizReview = document.getElementById('pcQuizReview');
  const quizAdvance = document.getElementById('pcQuizAdvance');
  const quizSave = document.getElementById('pcQuizSave');
  const quizOpen = document.getElementById('pcQuizOpen');
  const quizMode = document.getElementById('pcQuizMode');
  let quizClefMode = 'treble';
  let deck = [], missed = [], card, firstTry, locked, right, streak, reviewing;

  function positionName(step) {
    if (step === -2 || step === 10) return 'first ledger line ' + (step < 0 ? 'below' : 'above') + ' the staff';
    if (step === -1 || step === 9) return 'space just ' + (step < 0 ? 'below' : 'above') + ' the staff';
    return (step % 2 ? 'space ' : 'line ') + (Math.floor(step / 2) + 1) + ' from the bottom';
  }

  function startRound(review = false) {
    reviewing = review;
    deck = review ? missed.slice() : [];
    if (!review) {
      const clefs = quizClefMode === 'both' ? ['treble','bass'] : [quizClefMode];
      for (const clef of clefs) {
        const notes = clef === 'treble' ? 'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5' :
          'E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4';
        notes.split(' ').forEach((note, i) => {
          const step = i - 2;
          if (quizLevel.value === 'start' && (clef === 'treble' ? i > 2 : i < 10)) return;
          if (quizLevel.value === 'staff' && (step < 0 || step > 8)) return;
          deck.push({ clef, note, step, absIndex: window.MusicNotation.parsePitch(note).midi - 60 });
        });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    missed = [];
    right = streak = 0;
    card = null;
    quizReview.hidden = quizAdvance.hidden = quizSave.hidden = quizOpen.hidden = true;
    quizMode.textContent = review ? 'Review missed notes' : quizLevel.selectedOptions[0].textContent;
    nextQuizNote();
  }

  function nextQuizNote() {
    if (card && !locked) {
      finishCard(false, 'Skipped.');
      if (card === deck[deck.length - 1]) return;
    }
    const index = card ? deck.indexOf(card) + 1 : 0;
    if (index === deck.length) return startRound();
    card = deck[index];
    firstTry = true;
    locked = false;
    quizNextBtn.textContent = 'Skip note';
    quizResultEl.textContent = '';
    quizScoreEl.textContent = 'Card ' + (index + 1) + ' of ' + deck.length + ' · First try ' + right + ' · Streak ' + streak;
    const description = positionName(card.step);
    renderStaff(quizStaffEl, [card], { clef: card.clef, cellWidth: 90, plain: true, description });
    for (const b of quizLetters.children) b.removeAttribute('aria-disabled');
  }

  function finishCard(success, message) {
    locked = true;
    if (success && firstTry) { right++; streak++; }
    else { missed.push(card); streak = 0; }
    for (const b of quizLetters.children) b.setAttribute('aria-disabled', 'true');
    quizResultEl.textContent = message + ' ' + card.note + ' sits on the ' + positionName(card.step) + ' in ' + card.clef + ' clef.';
    const done = right + missed.length;
    const last = done === deck.length;
    quizScoreEl.textContent = (last ? 'Round complete' : 'Card ' + done + ' of ' + deck.length) +
      ' · First try ' + right + '/' + done + ' · Streak ' + streak;
    quizNextBtn.textContent = last ? 'New round' : 'Next note';
    if (last) {
      quizReview.hidden = !missed.length;
      quizSave.hidden = !missed.length || !window.InstrumentWorksheet;
      quizReview.textContent = 'Review missed notes (' + missed.length + ')';
      quizAdvance.hidden = reviewing || missed.length > 0 || quizLevel.selectedIndex === quizLevel.options.length - 1;
      quizScoreEl.textContent += missed.length ? ' · Review ' + missed.map(c => c.note + ' (' + c.clef + ')').join(', ') :
        reviewing ? ' · Try the full round again.' : ' · Play these notes on your piano.';
    }
  }

  function answerQuizLetter(letter) {
    if (locked || !card) return;
    const correct = letter === card.note[0];
    if (!correct && firstTry) {
      firstTry = false;
      const anchor = card.clef === 'treble' ? 'E4' : 'G2';
      if (card.step === 0) {
        quizResultEl.textContent = 'Try again. The bottom line is ' + anchor + ' in ' + card.clef + ' clef.';
        return;
      }
      quizResultEl.textContent = 'Try again. Find the ' + positionName(card.step) + '. Start at ' + anchor +
        ' on the bottom line and count ' + (card.step < 0 ? 'down' : 'up') + ' one letter per line or space.';
      return;
    }
    finishCard(correct, correct ? (firstTry ? 'Correct!' : 'Got it on the second try.') : 'Listen and try it again in review.');
    window.PianoAudio?.tone(PT.noteFreq(card.absIndex));
  }

  if (quizLetters) {
    LETTER_ORDER.forEach(function (letter) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-btn';
      btn.textContent = letter;
      btn.addEventListener('click', function () { answerQuizLetter(letter); });
      quizLetters.appendChild(btn);
    });
    var quizWrap = quizLetters.closest('.pc-staff-wrap');
    if (quizWrap) {
      quizWrap.addEventListener('keydown', function (e) {
        if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
        var ch = String(e.key || '').toUpperCase();
        if (LETTER_ORDER.indexOf(ch) !== -1 && !e.target.closest('button')) return;
        if (LETTER_ORDER.indexOf(ch) !== -1) {
          e.preventDefault();
          answerQuizLetter(ch);
        }
      });
    }
  }
  document.querySelectorAll('.pc-quiz-clef').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-clef');
      quizClefMode = (mode === 'bass' || mode === 'both') ? mode : 'treble';
      document.querySelectorAll('.pc-quiz-clef').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      startRound();
    });
  });
  if (quizLevel) {
    quizSave.onclick = () => {
      const items = ['treble', 'bass'].map(clef => ({
        t: 'name-notes', clef,
        steps: missed.filter(c => c.clef === clef).map(c => c.step)
      })).filter(item => item.steps.length);
      if (!items.length || !window.InstrumentWorksheet.addMany(items)) return;
      quizSave.hidden = true;
      quizOpen.hidden = false;
      quizOpen.focus({ preventScroll: true });
    };
    document.addEventListener('piano-review-notes', event => {
      const W = window.InstrumentWorksheetCore;
      const item = W.cleanItem(event.detail);
      if (!item?.steps || !item.clef) return;
      quizClefMode = item.clef;
      document.querySelectorAll('.pc-quiz-clef').forEach(btn => setPickerState(btn, btn.dataset.clef === quizClefMode));
      quizLevel.value = item.steps.every(step => step >= 0 && step <= 8) ? 'staff' : 'ledger';
      missed = item.steps.map(step => {
        const pitch = W.reviewPitch(item.clef, step);
        return { step, clef: item.clef, note: W.fullName(pitch), absIndex: pitch.midi - 60 };
      });
      startRound(true);
      quizMode.textContent = 'Worksheet review · ' + item.clef + ' clef';
      quizLetters.firstElementChild.focus({ preventScroll: true });
    });
    quizNextBtn.onclick = nextQuizNote;
    quizLevel.onchange = () => startRound();
    quizReview.onclick = () => { startRound(true); quizLetters.firstElementChild.focus(); };
    quizAdvance.onclick = () => { quizLevel.selectedIndex++; startRound(); quizLetters.firstElementChild.focus(); };
    startRound();
  }

  /* ---------- Scales on the staff (companion to the keyboard view above) ----------
     Written the way a method book prints a scale: treble clef, the key signature,
     one whole note per scale step (no stems, no rhythm to read), and the note's
     name in large type under each note. Accidentals appear only where a note
     differs from the key signature (C harmonic minor's B♮, the blues scale's G♭
     then G♮), carried through the octave like a single bar. */
  var SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; /* F C G D A E B */
  var FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];  /* B E A D G C F */
  function renderScaleStaff(container, rootPC, type) {
    remember(container, function () { renderScaleStaff(container, rootPC, type); });
    var MN = window.MusicNotation, space = 14, hs = space / 2, treble = MN.clefs.treble;
    var names = spelledScale(rootPC, type);
    var pitches = names.map(function (n) { return MN.parsePitch(n); });
    var steps = pitches.map(function (p) { return p.diatonic - treble.bottom; });
    var sig = scaleKeySignature(rootPC, type);
    var sigLetters = Object.keys(sig).map(Number);
    var sigSharp = sigLetters.length && sig[sigLetters[0]] > 0;
    var order = sigSharp ? SHARP_ORDER : FLAT_ORDER;
    var sigList = order.filter(function (l) { return sig[l]; });
    var top = Math.max(14, Math.max.apply(null, steps) + 4) * hs; /* y of the bottom staff line */
    var lowest = Math.min.apply(null, steps);
    var labelY = top + Math.max(0, -lowest) * hs + 36;
    var sigX = 62, sigW = sigList.length * space * 0.95;
    var firstX = sigX + sigW + 40, cellW = 62;
    var width = firstX + (pitches.length - 1) * cellW + 46, height = labelY + 16;
    var label = scaleDisplayName(rootPC, type) + ' on the treble staff: ' + names.map(function (n) { return MN.pitchName(n); }).join(', ');
    var svg = '<svg class="pc-staff-svg pc-scale-staff-svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img" aria-label="' + MN.escape(label) + '">';
    for (var li = 0; li < 5; li++) svg += '<line class="pc-staff-line" x1="8" x2="' + (width - 8) + '" y1="' + (top - li * space) + '" y2="' + (top - li * space) + '"/>';
    svg += MN.clef('treble', 16, top, hs);
    sigList.forEach(function (l, i) {
      var pos = (sigSharp ? treble.sharp : treble.flat)[order.indexOf(l)];
      svg += '<g class="pc-key-sig">' + MN.accidental(sig[l], sigX + i * space * 0.95, top - pos * hs, space) + '</g>';
    });
    var current = {};
    pitches.forEach(function (p, i) {
      var x = firstX + i * cellW, y = top - steps[i] * hs, slot = p.l + ':' + p.o;
      var inForce = Object.prototype.hasOwnProperty.call(current, slot) ? current[slot] : (sig[p.l] || 0);
      svg += '<g class="pc-note-group" data-index="' + i + '">';
      MN.ledgerSteps(steps[i]).forEach(function (st) { svg += '<line class="pc-staff-ledger" x1="' + (x - 15) + '" x2="' + (x + 15) + '" y1="' + (top - st * hs) + '" y2="' + (top - st * hs) + '"/>'; });
      if (p.a !== inForce) svg += MN.accidental(p.a, x - 27, y, space);
      current[slot] = p.a;
      svg += '<g class="mn-note">' + MN.note(x, y, space, 4, false, true, '', steps[i] % 2 === 0) + '</g>';
      if (MN.preferredHead) svg += MN.preferredHead(p, x, y, 4, space, 'mn-nhead');
      svg += '<text class="pc-note-label pc-scale-note-name" x="' + x + '" y="' + labelY + '">' + MN.escape(MN.pitchName(p)) + '</text>';
      svg += '</g>';
    });
    container.innerHTML = svg + '</svg>';
  }

  var scaleStaffEl = document.getElementById('pcScaleStaff');
  var renderScalesBase = renderScales;
  renderScales = function () {
    renderScalesBase();
    if (scaleStaffEl) renderScaleStaff(scaleStaffEl, scaleCurrentRoot, scaleCurrentType);
  };
  renderScales();

  /* ---------- Play a piece: public-domain classical themes & hymn phrases ----------
     Pitches are the well-known opening phrases (kept short and simple on
     purpose so the transcription is unambiguous); rhythm is simplified to
     quarter/half/dotted values that fit easily on one staff line. All works
     are long out of copyright. */
  var PIECES = [
    {
      id: 'twinkle', title: 'Twinkle, Twinkle, Little Star', composer: 'Traditional (French folk melody, published 1761)',
      notes: [
        { absIndex: 0, dur: 1 }, { absIndex: 0, dur: 1 }, { absIndex: 7, dur: 1 }, { absIndex: 7, dur: 1 },
        { absIndex: 9, dur: 1 }, { absIndex: 9, dur: 1 }, { absIndex: 7, dur: 2 },
        { absIndex: 5, dur: 1 }, { absIndex: 5, dur: 1 }, { absIndex: 4, dur: 1 }, { absIndex: 4, dur: 1 },
        { absIndex: 2, dur: 1 }, { absIndex: 2, dur: 1 }, { absIndex: 0, dur: 2 }
      ]
    },
    {
      id: 'ode', title: 'Ode to Joy (opening theme)', composer: 'Ludwig van Beethoven — Symphony No. 9 (1824)',
      notes: [
        { absIndex: 4, dur: 1 }, { absIndex: 4, dur: 1 }, { absIndex: 5, dur: 1 }, { absIndex: 7, dur: 1 },
        { absIndex: 7, dur: 1 }, { absIndex: 5, dur: 1 }, { absIndex: 4, dur: 1 }, { absIndex: 2, dur: 1 },
        { absIndex: 0, dur: 1 }, { absIndex: 0, dur: 1 }, { absIndex: 2, dur: 1 }, { absIndex: 4, dur: 1 },
        { absIndex: 4, dur: 1.5, dotted: true }, { absIndex: 2, dur: 0.5 }, { absIndex: 2, dur: 2 }
      ]
    },
    {
      id: 'furelise', title: 'Für Elise (opening motif)', composer: 'Ludwig van Beethoven (c. 1810)',
      notes: [
        { absIndex: 16, dur: 0.5 }, { absIndex: 15, spelling: 'D♯5', dur: 0.5 }, { absIndex: 16, dur: 0.5 }, { absIndex: 15, spelling: 'D♯5', dur: 0.5 },
        { absIndex: 16, dur: 0.5 }, { absIndex: 11, dur: 0.5 }, { absIndex: 14, dur: 0.5 }, { absIndex: 12, dur: 0.5 },
        { absIndex: 9, dur: 1.5, dotted: true }
      ]
    },
    {
      id: 'frere', title: 'Frère Jacques (opening)', composer: 'Traditional French round (18th c.)',
      notes: [
        { absIndex: 0, dur: 1 }, { absIndex: 2, dur: 1 }, { absIndex: 4, dur: 1 }, { absIndex: 0, dur: 1 },
        { absIndex: 0, dur: 1 }, { absIndex: 2, dur: 1 }, { absIndex: 4, dur: 1 }, { absIndex: 0, dur: 1 },
        { absIndex: 4, dur: 1 }, { absIndex: 5, dur: 1 }, { absIndex: 7, dur: 2 }
      ]
    },
    {
      id: 'minuet', title: 'Minuet in G (opening)', composer: 'Christian Petzold — Notebook for Anna Magdalena Bach (1725)',
      notes: [
        { absIndex: 14, dur: 1 }, { absIndex: 7, dur: 0.5 }, { absIndex: 9, dur: 0.5 }, { absIndex: 11, dur: 0.5 }, { absIndex: 12, dur: 0.5 },
        { absIndex: 14, dur: 1 }, { absIndex: 7, dur: 1 }, { absIndex: 7, dur: 1 }
      ]
    },
    {
      id: 'joytotheworld', title: 'Joy to the World (opening line)', composer: 'Lowell Mason, 1848 — hymn tune "Antioch"',
      notes: [
        { absIndex: 12, dur: 1 }, { absIndex: 11, dur: 1 }, { absIndex: 9, dur: 1 }, { absIndex: 7, dur: 1 },
        { absIndex: 5, dur: 1 }, { absIndex: 4, dur: 1 }, { absIndex: 2, dur: 1 }, { absIndex: 0, dur: 2 }
      ]
    },
    {
      id: 'amazinggrace', title: 'Amazing Grace (opening phrase)', composer: 'Traditional American hymn tune "New Britain" (19th c.)',
      notes: [
        { absIndex: 0, dur: 1 }, { absIndex: 5, dur: 2 }, { absIndex: 9, dur: 0.5 }, { absIndex: 5, dur: 0.5 },
        { absIndex: 9, dur: 2 }, { absIndex: 7, dur: 1 }, { absIndex: 5, dur: 2 },
        { absIndex: 2, dur: 1 }, { absIndex: 0, dur: 2 }
      ]
    }
  ];

  var pieceRow = document.getElementById('pcPieceRow');
  var pieceStaff = document.getElementById('pcPieceStaff');
  var pieceCardEl = document.getElementById('pcPieceCard');
  var pieceKeyboardEl = document.getElementById('pcPieceKeyboard');
  var pieceTransport = document.getElementById('pcPieceTransport');
  var pieceTempoIn = document.getElementById('pcPieceTempo');
  var pieceTempoOut = document.getElementById('pcPieceTempoOut');
  var pieceShowNames = document.getElementById('pcPieceShowNames');
  var piecePlayBtn = document.getElementById('pcPiecePlay');
  var piecePracticeBtn = document.getElementById('pcPiecePractice');
  var pieceLoopIn = document.getElementById('pcPieceLoop');
  var pieceCurrent = PIECES[0];
  var piecePlaying = false;
  var piecePracticeMode = false;
  var piecePracticeStep = 0;
  var pieceTimers = [];

  function renderPieceStaff(currentIndex) {
    if (!pieceStaff) return;
    renderStaff(pieceStaff, pieceCurrent.notes, {
      showLabels: !!(pieceShowNames && pieceShowNames.checked),
      cellWidth: 50,
      currentIndex: currentIndex,
      onNoteClick: function (idx) {
        if (piecePlaying) { studioStop(); stopPiece(); }
        var note = pieceCurrent.notes[idx];
        if (!note) return;
        if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(note.absIndex));
        if (piecePracticeMode) {
          piecePracticeStep = idx;
          renderPiecePracticeBoard();
          if (pieceTransport) pieceTransport.textContent = 'Target note ' + (idx + 1) + ' of ' + pieceCurrent.notes.length + ': press ' + (note.spelling || PT.noteLabel(note.absIndex)) + '.';
          return;
        }
        renderPieceStaff(idx);
        if (pieceKeyboardEl) {
          var active = {};
          active[note.absIndex] = true;
          renderKeyboard(pieceKeyboardEl, { active: active, interactive: false, playable: false });
        }
        if (pieceTransport) pieceTransport.textContent = 'Note ' + (idx + 1) + ' of ' + pieceCurrent.notes.length + ' — ' + (note.spelling || PT.noteLabel(note.absIndex)) + '.';
      }
    });
  }

  function renderPiecePracticeBoard() {
    if (!pieceKeyboardEl) return;
    var target = pieceCurrent.notes[piecePracticeStep];
    renderPieceStaff(piecePracticeStep);
    renderKeyboard(pieceKeyboardEl, {
      active: {},
      targetKey: target ? target.absIndex : null,
      interactive: true,
      onToggle: function (absIndex) {
        if (piecePlaying) { studioStop(); stopPiece(); }
        if (window.PianoAudio) window.PianoAudio.tone(PT.noteFreq(absIndex));
        var want = pieceCurrent.notes[piecePracticeStep];
        if (!want) return;
        if (absIndex === want.absIndex) {
          piecePracticeStep++;
          if (piecePracticeStep >= pieceCurrent.notes.length) {
            piecePracticeStep = 0;
            renderPiecePracticeBoard();
            if (pieceTransport) pieceTransport.textContent = '🎉 You played all ' + pieceCurrent.notes.length + ' notes of ' + pieceCurrent.title + '! Tap the gold key to go again.';
          } else {
            var nextNote = pieceCurrent.notes[piecePracticeStep];
            renderPiecePracticeBoard();
            if (pieceTransport) pieceTransport.textContent = '✓ Good! Next note (' + (piecePracticeStep + 1) + ' of ' + pieceCurrent.notes.length + '): ' + (nextNote.spelling || PT.noteLabel(nextNote.absIndex)) + '.';
          }
        } else if (pieceTransport) {
          pieceTransport.textContent = 'You pressed ' + PT.noteLabel(absIndex) + '. Aim for ' + (want.spelling || PT.noteLabel(want.absIndex)) + ' (' + (absIndex < want.absIndex ? 'higher' : 'lower') + ').';
        }
      }
    });
  }

  function renderPiece() {
    piecePracticeStep = 0;
    if (pieceCardEl) pieceCardEl.innerHTML = '<h3>' + pieceCurrent.title + '</h3><p>' + pieceCurrent.composer + ' — public domain.</p>';
    if (piecePracticeMode) {
      renderPiecePracticeBoard();
      var first = pieceCurrent.notes[0];
      if (pieceTransport) pieceTransport.textContent = 'Step-by-step practice: tap the highlighted key (' + (first.spelling || PT.noteLabel(first.absIndex)) + ').';
    } else {
      renderPieceStaff(-1);
      if (pieceKeyboardEl) renderKeyboard(pieceKeyboardEl, { active: {}, interactive: false, playable: false });
      if (pieceTransport) pieceTransport.textContent = 'Ready. Press Play to hear it, click any note on the staff, or try Step-by-step practice.';
    }
    Array.prototype.forEach.call(document.querySelectorAll('.pc-piece-pick'), function (btn) {
      setPickerState(btn, btn.getAttribute('data-piece') === pieceCurrent.id);
    });
  }

  function stopPiece() {
    var wasPlaying = piecePlaying;
    piecePlaying = false;
    pieceTimers.forEach(clearTimeout); pieceTimers = [];
    if (piecePlayBtn) piecePlayBtn.textContent = '▶ Play';
    if (piecePracticeMode) renderPiecePracticeBoard();
    else {
      renderPieceStaff(-1);
      if (pieceKeyboardEl) renderKeyboard(pieceKeyboardEl, { active: {}, interactive: false, playable: false });
    }
    if (wasPlaying && pieceTransport) pieceTransport.textContent = 'Stopped. Replay starts at the first note.';
  }

  if (pieceRow) {
    PIECES.forEach(function (piece) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-btn pc-piece-pick';
      btn.setAttribute('data-piece', piece.id);
      btn.textContent = piece.title;
      btn.addEventListener('click', function () {
        studioStop(); stopPiece();
        pieceCurrent = piece;
        renderPiece();
      });
      pieceRow.appendChild(btn);
    });
  }
  renderPiece();

  if (pieceShowNames) pieceShowNames.addEventListener('change', function () { renderPieceStaff(piecePracticeMode ? piecePracticeStep : -1); });
  if (pieceTempoIn) pieceTempoIn.addEventListener('input', function () {
    if (pieceTempoOut) pieceTempoOut.textContent = pieceTempoIn.value + ' BPM';
  });
  if (piecePracticeBtn) piecePracticeBtn.addEventListener('click', function () {
    if (piecePlaying) { studioStop(); stopPiece(); }
    piecePracticeMode = !piecePracticeMode;
    piecePracticeBtn.setAttribute('aria-pressed', String(piecePracticeMode));
    renderPiece();
  });

  function startPiecePlayback() {
    if (!window.PianoAudio || !window.PianoAudio.getContext()) { if (pieceTransport) pieceTransport.textContent = 'Audio is unavailable in this browser.'; return; }
    piecePlaying = true;
    piecePlayBtn.textContent = '■ Stop';
    window.PianoAudio.ready(schedulePiece);
  }
  function schedulePiece() {
    var bpm = Math.max(40, Math.min(180, Number(pieceTempoIn ? pieceTempoIn.value : 96) || 96));
    var beat = 60 / bpm;
    var t = 0;
    pieceCurrent.notes.forEach(function (note, i) {
      var when = t;
      window.PianoAudio.tone(PT.noteFreq(note.absIndex), { delay: when, duration: note.dur * beat * 0.95 });
      (function (idx, delay) {
        pieceTimers.push(setTimeout(function () {
          renderPieceStaff(idx);
          if (pieceKeyboardEl) { var active = {}; active[note.absIndex] = true; renderKeyboard(pieceKeyboardEl, { active: active, interactive: false, playable: false }); }
          if (pieceTransport) pieceTransport.textContent = 'Playing note ' + (idx + 1) + ' of ' + pieceCurrent.notes.length + ' — ' + (note.spelling || PT.noteLabel(note.absIndex)) + '.';
        }, delay * 1000));
      })(i, when);
      t += note.dur * beat;
    });
    pieceTimers.push(setTimeout(function () {
      if (pieceLoopIn && pieceLoopIn.checked && piecePlaying) {
        startPiecePlayback();
        return;
      }
      piecePlaying = false;
      if (piecePlayBtn) piecePlayBtn.textContent = '▶ Play';
      if (piecePracticeMode) renderPiecePracticeBoard();
      else {
        renderPieceStaff(-1);
        if (pieceKeyboardEl) renderKeyboard(pieceKeyboardEl, { active: {}, interactive: false, playable: false });
      }
      if (pieceTransport) pieceTransport.textContent = 'Finished. Try a slower tempo, or follow along on a real keyboard.';
    }, t * 1000));
  }

  if (piecePlayBtn) piecePlayBtn.addEventListener('click', function () {
    if (piecePlaying) { studioStop(); stopPiece(); if (pieceTransport) pieceTransport.textContent = 'Stopped.'; return; }
    if (piecePracticeMode) {
      piecePracticeMode = false;
      if (piecePracticeBtn) piecePracticeBtn.setAttribute('aria-pressed', 'false');
    }
    studioStop();
    startPiecePlayback();
  });

  var oldStudioStop = studioStop;
  studioStop = function () { oldStudioStop(); stopPiece(); };

  /* ---------- Quiz ---------- */
  var QUIZ_EXPLANATIONS = {
    qh1: 'Cristofori’s hammers struck softer or louder depending on key velocity — “piano e forte” literally means “soft and loud.”',
    qh2: 'The escapement lets the hammer fall back immediately after striking so the string can keep vibrating freely.',
    q1: 'Major is 0–4–7 and minor is 0–3–7: lowering the 3rd by one semitone turns a major triad into a minor triad.',
    q2: 'E–F and B–C are natural half steps with no black key between them.',
    q3: 'E–G–C contains the notes of C major. E, its third, is the lowest note, so this is first inversion (C/E).',
    q4: 'D Dorian keeps D as the tonic and lowers the 3rd (F♯→F) and 7th (C♯→C) compared to D Ionian.'
  };
  var checkBtn = document.getElementById('pcCheckQuiz');
  if (checkBtn) checkBtn.addEventListener('click', function () {
    var quiz = document.getElementById('pcQuiz');
    var total = quiz.querySelectorAll('fieldset').length;
    var correct = 0;
    quiz.querySelectorAll('fieldset').forEach(function (fs) {
      var picked = fs.querySelector('input:checked');
      var isRight = !!(picked && picked.value === 'correct');
      if (isRight) correct++;
      fs.classList.toggle('is-correct', isRight);
      fs.classList.toggle('is-wrong', !isRight);
      var input = fs.querySelector('input[name]');
      var name = input ? input.name : '';
      var fb = fs.querySelector('.quiz-feedback');
      if (!fb) {
        fb = document.createElement('p');
        fb.className = 'quiz-feedback';
        fs.appendChild(fb);
      }
      var note = QUIZ_EXPLANATIONS[name] || '';
      fb.textContent = (isRight ? '✓ Correct. ' : (picked ? '✗ Not quite. ' : 'Choose an option. ')) + note;
    });
    var out = document.getElementById('pcQuizResult');
    out.textContent = correct === total ? 'All ' + total + ' correct — you can read a keyboard chord like a pianist now.' : correct + ' of ' + total + ' correct. Review the feedback under each question and try again.';
  });
});
