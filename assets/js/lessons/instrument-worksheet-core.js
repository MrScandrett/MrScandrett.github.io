/* instrument-worksheet-core.js: the music behind the instrument worksheet builder.
 * DOM-free: every drawing comes back as an SVG string, and staff engraving takes MusicNotation
 * (Bravura outlines) as an argument, so tests run all of it in Node (tests/instrument-worksheet.test.mjs).
 *
 *   spellScale('G', 'major', 1, profile)       → [{ l, a, o, midi, d }]  correctly spelled pitches
 *   staffSvg(cols, MN, { clef, names })        → engraved staff, one column per note or chord
 *   keyboardSvg / fretboardSvg / chordBoxSvg / saxSvg / kalimbaSvg / grooveSvg
 *   placeOnStrings(midis, profile)             → one playable fingering in a single hand position
 *   noteQuiz / intervalQuiz / chordQuiz / countQuiz (seeded: the same seed prints the same sheet)
 *   encodeSheet / decodeSheet                  → the worksheet as a link (#worksheet=…), validated
 */
(function (root) {
  'use strict';

  var LETTERS = 'CDEFGAB';
  var NAT = [0, 2, 4, 5, 7, 9, 11];
  var ACC_TEXT = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* ------------------------------------------------------------------ instruments */
  // written: semitones the page is written above the sound (guitar reads an octave up).
  // comfort: the lowest tonic a beginner's one-octave scale starts on.
  var PROFILES = {
    piano: { id: 'piano', name: 'Piano', pitched: true, diagram: 'keys', range: [21, 108], comfort: 60, clef: 'treble', twoHands: true },
    guitar: { id: 'guitar', name: 'Guitar', pitched: true, diagram: 'frets', clef: 'treble', clef8: true, written: 12, range: [40, 88], comfort: 40, tuning: [40, 45, 50, 55, 59, 64], strings: ['E', 'A', 'D', 'G', 'B', 'e'], maxFret: 15, span: 4, chords: true },
    ukulele: { id: 'ukulele', name: 'Ukulele', pitched: true, diagram: 'frets', clef: 'treble', range: [60, 81], comfort: 60, tuning: [67, 60, 64, 69], strings: ['G', 'C', 'E', 'A'], maxFret: 12, span: 4, chords: true },
    violin: { id: 'violin', name: 'Violin', pitched: true, diagram: 'violin', clef: 'treble', range: [55, 93], comfort: 55, tuning: [55, 62, 69, 76], strings: ['G', 'D', 'A', 'E'], maxFret: 12, span: 6, fretless: true, preferOpen: true },
    saxophone: { id: 'saxophone', name: 'Saxophone', pitched: true, diagram: 'sax', clef: 'treble', range: [58, 89], comfort: 60, writtenNote: 'Written pitch. An alto sounds a major 6th lower; a tenor a major 9th lower.' },
    kalimba: { id: 'kalimba', name: 'Kalimba', pitched: true, diagram: 'kalimba', clef: 'treble', range: [60, 88], comfort: 60, naturalsOnly: true },
    drums: { id: 'drums', name: 'Drums', pitched: false }
  };

  /* ------------------------------------------------------------------ spelling */
  var SCALES = [
    { id: 'major', name: 'Major', semis: [0, 2, 4, 5, 7, 9, 11], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'minor', name: 'Natural minor', semis: [0, 2, 3, 5, 7, 8, 10], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'harmonic', name: 'Harmonic minor', semis: [0, 2, 3, 5, 7, 8, 11], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'melodic', name: 'Melodic minor (rising)', semis: [0, 2, 3, 5, 7, 9, 11], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'pent-major', name: 'Major pentatonic', semis: [0, 2, 4, 7, 9], letters: [0, 1, 2, 4, 5] },
    { id: 'pent-minor', name: 'Minor pentatonic', semis: [0, 3, 5, 7, 10], letters: [0, 2, 3, 4, 6] },
    { id: 'blues', name: 'Blues', semis: [0, 3, 5, 6, 7, 10], letters: [0, 2, 3, 3, 4, 6] },
    { id: 'dorian', name: 'Dorian mode', semis: [0, 2, 3, 5, 7, 9, 10], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'phrygian', name: 'Phrygian mode', semis: [0, 1, 3, 5, 7, 8, 10], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'lydian', name: 'Lydian mode', semis: [0, 2, 4, 6, 7, 9, 11], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'mixolydian', name: 'Mixolydian mode', semis: [0, 2, 4, 5, 7, 9, 10], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'locrian', name: 'Locrian mode', semis: [0, 1, 3, 5, 6, 8, 10], letters: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'chromatic', name: 'Chromatic', semis: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], letters: [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] }
  ];
  var SCALE_BY_ID = {};
  SCALES.forEach(function (s) { SCALE_BY_ID[s.id] = s; });
  var TONICS = ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B'];

  function parseName(name) {
    var m = /^([A-G])(𝄪|𝄫|##|bb|♯|♭|#|b)?$/u.exec(String(name || '').trim());
    if (!m) return null;
    return { l: LETTERS.indexOf(m[1]), a: { '#': 1, '♯': 1, b: -1, '♭': -1, '##': 2, '𝄪': 2, bb: -2, '𝄫': -2 }[m[2]] || 0 };
  }
  function pitch(l, a, o) {
    var d = o * 7 + l;
    return { l: l, a: a, o: o, d: d, midi: 12 * (o + 1) + NAT[l] + a };
  }
  function nameOf(p) { return LETTERS.charAt(p.l) + ACC_TEXT[String(p.a)]; }
  function fullName(p) { return nameOf(p) + p.o; }

  /* The tonic octave that puts a scale under a beginner's hands on this instrument. */
  function tonicOctave(tonic, profile, octaves) {
    var pc = ((NAT[tonic.l] + tonic.a) % 12 + 12) % 12;
    var m = profile.comfort;
    while (((m % 12) + 12) % 12 !== pc) m++;
    while (m + 12 * octaves > profile.range[1] && m - 12 >= profile.range[0]) m -= 12;
    return Math.round((m - NAT[tonic.l] - tonic.a) / 12) - 1;
  }

  /* Ascending pitches for `octaves` octaves, ending on the tonic. Null when a note would need a
     triple accidental (e.g. G♯ harmonic minor is fine, but D♯ Locrian on some degrees is not). */
  function spellScale(tonicName, scaleId, octaves, profile, octave) {
    var tonic = parseName(tonicName), scale = SCALE_BY_ID[scaleId];
    if (!tonic || !scale) return null;
    octaves = Math.max(1, Math.min(3, octaves | 0 || 1));
    var o = octave != null ? octave : tonicOctave(tonic, profile || PROFILES.piano, octaves);
    var start = pitch(tonic.l, tonic.a, o), out = [];
    for (var k = 0; k <= octaves; k++) {
      for (var i = 0; i < scale.semis.length; i++) {
        if (k === octaves && i > 0) break;
        var d = start.d + scale.letters[i] + 7 * k, l = ((d % 7) + 7) % 7, oo = Math.floor(d / 7);
        var target = start.midi + scale.semis[i] + 12 * k;
        var a = target - (12 * (oo + 1) + NAT[l]);
        if (a < -2 || a > 2) return null;
        out.push(pitch(l, a, oo));
      }
    }
    return out;
  }
  function upAndDown(notes) { return notes.concat(notes.slice(0, -1).reverse()); }
  function transposeOctaves(p, n) { return pitch(p.l, p.a, p.o + n); }

  // Chord members use diatonic letter offsets, including altered fifths and sevenths.
  var CHORDS = [
    ['major','Major',[0,4,7]], ['m','Minor',[0,3,7]], ['7','Dominant 7th',[0,4,7,10]],
    ['maj7','Major 7th',[0,4,7,11]], ['m7','Minor 7th',[0,3,7,10]],
    ['sus2','Suspended 2nd',[0,2,7],[0,1,4]], ['sus4','Suspended 4th',[0,5,7],[0,3,4]],
    ['dim','Diminished',[0,3,6]], ['aug','Augmented',[0,4,8]],
    ['6','Major 6th',[0,4,7,9],[0,2,4,5]], ['m6','Minor 6th',[0,3,7,9],[0,2,4,5]],
    ['halfDim','Half-diminished 7th',[0,3,6,10]], ['dim7','Diminished 7th',[0,3,6,9]],
    ['add9','Added 9th',[0,4,7,14],[0,2,4,8]], ['9','Dominant 9th',[0,4,7,10,14]],
    ['maj9','Major 9th',[0,4,7,11,14]], ['m9','Minor 9th',[0,3,7,10,14]],
    ['5','Power chord',[0,7],[0,4]]
  ].map(function (row) { return { id: row[0], name: row[1], semis: row[2], letters: row[3] || [0,2,4,6,8] }; });

  function spellChord(key, quality, inversion, profile) {
    var tonic = parseName(key), type = CHORDS.find(c => c.id === quality);
    if (!tonic || !type || !Number.isInteger(inversion) || inversion < 0 || inversion >= type.semis.length) return null;
    var start = pitch(tonic.l, tonic.a, tonicOctave(tonic, profile, 1));
    var notes = type.semis.map(function (offset, i) {
      var d = start.d + type.letters[i], l = d % 7, o = Math.floor(d / 7);
      return pitch(l, start.midi + offset - (12 * (o + 1) + NAT[l]), o);
    });
    if (notes.some(n => Math.abs(n.a) > 2)) return null;
    for (var i = 0; i < inversion; i++) {
      var bass = notes.shift();
      while (bass.midi <= notes[0].midi) bass = transposeOctaves(bass, 1);
      notes.push(bass);
      notes.sort((a,b) => a.midi - b.midi);
    }
    return notes;
  }

  function pianoItem(item) {
    if (!item) return null;
    var key = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][item.rootPC];
    if (!key) return null;
    if (item.kind === 'chord') {
      var quality = item.typeSuffix === 'm7♭5' ? 'halfDim' : item.typeSuffix || 'major';
      return cleanItem({ t:'chord', key, quality, inv:item.inversionIndex || 0 });
    }
    var aliases = { ionian:'major', aeolian:'minor', majorPent:'pent-major', minorPent:'pent-minor', harmonicMinor:'harmonic', melodicMinor:'melodic' };
    var scale = aliases[item.scaleKey] || item.scaleKey;
    return SCALES.some(s => s.id === scale) ? { t:'scale', key, scale, oct:1, dir:'updown', names:'show' } : null;
  }

  /* A practice pattern built from a one-octave scale: in thirds, or in groups of three or four. */
  function scalePattern(notes, kind) {
    var out = [], i, j, len = kind === 'fours' ? 4 : kind === 'threes' ? 3 : 0;
    if (kind === 'thirds') {
      for (i = 0; i + 2 < notes.length; i++) out.push(notes[i], notes[i + 2]);
      out.push(notes[notes.length - 1]);
      return out;
    }
    for (i = 0; i + len <= notes.length; i++) for (j = 0; j < len; j++) out.push(notes[i + j]);
    return out.length ? out : notes.slice();
  }

  /* Seven triads of a major key, with Roman numerals. */
  var NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
  var QUALITY = ['', 'm', 'm', '', '', 'm', '°'];
  function diatonicTriads(tonicName, profile) {
    var sc = spellScale(tonicName, 'major', 2, profile);
    if (!sc) return null;
    return NUMERALS.map(function (num, i) {
      return { numeral: num, name: nameOf(sc[i]) + QUALITY[i], notes: [sc[i], sc[i + 2], sc[i + 4]] };
    });
  }

  /* ------------------------------------------------------------------ random, seeded */
  function rng(seed) {
    var t = (seed >>> 0) || 1;
    return function () {
      t += 0x6D2B79F5;
      var x = Math.imul(t ^ (t >>> 15), 1 | t);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }

  var CLEF_STEPS = { treble: 30, bass: 18 };
  // Notes a reader meets first: one ledger line below to one above each staff.
  var QUIZ_RANGE = { treble: [28, 40], bass: [16, 28] };
  function reviewPitch(clef, step) {
    // Diatonic index from C0. Bottom lines are G2 and E4.
    var d = (clef === 'bass' ? 18 : 30) + step;
    return pitch(d % 7, 0, Math.floor(d / 7));
  }
  function noteQuiz(seed, clef, count, withAccidentals) {
    var rand = rng(seed), r = QUIZ_RANGE[clef] || QUIZ_RANGE.treble, out = [], last = -99;
    while (out.length < count) {
      var d = r[0] + Math.floor(rand() * (r[1] - r[0] + 1));
      if (d === last) continue;
      last = d;
      var a = withAccidentals && rand() < 0.3 ? (rand() < 0.5 ? 1 : -1) : 0;
      out.push(pitch(d % 7, a, Math.floor(d / 7)));
    }
    return out;
  }
  var INTERVAL_NAMES = {
    '1:1': 'minor 2nd', '1:2': 'major 2nd', '2:3': 'minor 3rd', '2:4': 'major 3rd', '3:5': 'perfect 4th', '3:6': 'augmented 4th',
    '4:6': 'diminished 5th', '4:7': 'perfect 5th', '5:8': 'minor 6th', '5:9': 'major 6th', '6:10': 'minor 7th', '6:11': 'major 7th', '7:12': 'octave'
  };
  function intervalName(a, b) {
    return INTERVAL_NAMES[(b.d - a.d) + ':' + (b.midi - a.midi)] || '';
  }
  /* Intervals between two white-key notes (a 2nd up to an octave), named by size and quality. */
  function intervalQuiz(seed, clef, count) {
    var rand = rng(seed), r = QUIZ_RANGE[clef] || QUIZ_RANGE.treble, out = [];
    while (out.length < count) {
      var size = 1 + Math.floor(rand() * 7), low = r[0] + Math.floor(rand() * (r[1] - r[0] - size + 1));
      var a = pitch(low % 7, 0, Math.floor(low / 7)), hi = low + size, b = pitch(hi % 7, 0, Math.floor(hi / 7));
      var name = intervalName(a, b);
      if (name && !/augmented|diminished/.test(name)) out.push({ notes: [a, b], answer: name });
    }
    return out;
  }
  var CHORD_ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B♭', 'E♭'];
  var CHORD_TYPES = [{ id: 'major', name: 'major', semis: [0, 4, 7] }, { id: 'minor', name: 'minor', semis: [0, 3, 7] }];
  function chordQuiz(seed, clef, count) {
    var rand = rng(seed), out = [], seen = {};
    var low = clef === 'bass' ? 2 : 4;
    while (out.length < count) {
      var root = pick(rand, CHORD_ROOTS), type = pick(rand, CHORD_TYPES);
      if (seen[root + type.id]) continue;
      seen[root + type.id] = true;
      var t = parseName(root), base = pitch(t.l, t.a, t.l >= 5 ? low - 1 : low);
      var notes = [0, 2, 4].map(function (step, i) {
        var d = base.d + step, l = d % 7, o = Math.floor(d / 7);
        return pitch(l, base.midi + type.semis[i] - (12 * (o + 1) + NAT[l]), o);
      });
      out.push({ prompt: root + ' ' + type.name, notes: notes, answer: notes.map(nameOf).join(' – ') });
    }
    return out;
  }
  /* Rhythm counting for drums: eighth-note grids in 4/4, a hit or a rest in each cell. */
  var COUNTS = ['1', '&', '2', '&', '3', '&', '4', '&'];
  function countQuiz(seed, bars) {
    var rand = rng(seed), out = [];
    for (var b = 0; b < bars; b++) {
      var cells = COUNTS.map(function (c, i) { return i === 0 || rand() < (i % 2 ? 0.4 : 0.7); });
      out.push(cells);
    }
    return out;
  }

  /* ------------------------------------------------------------------ the staff */
  /* cols: [{ notes: [pitch], text?, blank?, over? }]. opts: { clef, clef8, names: 'show' | 'blank' | 'none',
     answers (fill blanks), bars: [index after which to draw a bar], label }. One system; the caller
     splits long rows with chunk(). */
  function staffSvg(cols, MN, opts) {
    opts = opts || {};
    var clef = opts.clef === 'bass' ? 'bass' : 'treble', bottom = CLEF_STEPS[clef], H = 5, SP = 10;
    var gap = opts.gap || 34, out = [], x = 46, minY = -48, maxY = 8, xs = [];
    var y = function (p) { return -(p.d - bottom) * H; };
    cols.forEach(function (col) {
      var notes = (col.notes || []).slice().sort(function (p, q) { return p.d - q.d; });
      var accs = notes.filter(function (p) { return p.a; }).length;
      if (accs) x += 10 + (accs > 1 ? 9 : 0);
      xs.push(x);
      var shifted = [];
      notes.forEach(function (p, i) {
        var nx = x;
        if (i && notes[i - 1].d === p.d - 1 && !shifted[i - 1]) { nx = x + 16; shifted[i] = true; }
        var ny = y(p);
        MN.ledgerSteps(p.d - bottom).forEach(function (s) {
          out.push('<line class="iws-ledger" x1="' + r1(nx - 4) + '" x2="' + r1(nx + 21) + '" y1="' + -s * H + '" y2="' + -s * H + '"/>');
        });
        out.push(MN.glyph('whole', r1(nx), ny, SP, 'iws-head'));
        // Note names / colours (the site's notation setting); quizzes pass plain so they don't give the answer away.
        if (!opts.plain && (!col.blank || opts.answers) && MN.preferredHead) out.push(MN.preferredHead(p, r1(nx + 213 * SP / 250), ny, 4, SP, 'mn-nhead'));
        minY = Math.min(minY, ny - 10); maxY = Math.max(maxY, ny + 10);
      });
      var k = 0;
      notes.slice().reverse().forEach(function (p) {
        if (!p.a) return;
        out.push(MN.accidental(p.a, r1(x - 11 - 9 * (k % 2)), y(p), SP, 'iws-acc'));
        k++;
      });
      x += gap + (shifted.some(Boolean) ? 14 : 0);
    });
    var lastX = xs.length ? xs[xs.length - 1] + 8.5 : 0;
    var reach = cols.some(function (c) { return c.blank || c.over; }) ? Math.max(opts.boxW || 28, 40) / 2 + 6 : 0;
    var end = Math.max(x - gap + 30, lastX + reach, opts.minWidth || 0);
    var textY = maxY + 16, overY = minY - 6;
    cols.forEach(function (col, i) {
      var cx = xs[i] + 8.5;
      if (col.over) out.push('<text class="iws-over" x="' + r1(cx) + '" y="' + r1(overY) + '">' + esc(col.over) + '</text>');
      if (col.blank) {
        var bw = opts.boxW || 28;
        out.push('<rect class="iws-blank" x="' + r1(cx - bw / 2) + '" y="' + r1(textY - 13) + '" width="' + bw + '" height="18" rx="2"/>');
        if (opts.answers && col.text) out.push('<text class="iws-answer" x="' + r1(cx) + '" y="' + r1(textY) + '">' + esc(col.text) + '</text>');
      } else if (col.text && opts.names !== 'none') {
        out.push('<text class="iws-name" x="' + r1(cx) + '" y="' + r1(textY) + '">' + esc(col.text) + '</text>');
      }
    });
    var hasText = cols.some(function (c) { return c.blank || (c.text && opts.names !== 'none'); });
    if (hasText) maxY = textY + 8;
    if (cols.some(function (c) { return c.over; })) minY = overY - 14;
    (opts.bars || []).forEach(function (i) {
      if (i < 0 || i >= xs.length - 1) return;
      var bx = r1((xs[i] + xs[i + 1]) / 2 + 8);
      out.push('<line class="iws-bar" x1="' + bx + '" x2="' + bx + '" y1="-40" y2="0"/>');
    });
    var staff = [];
    for (var l = 0; l < 5; l++) staff.push('<line class="iws-line" x1="0" x2="' + r1(end) + '" y1="' + -l * SP + '" y2="' + -l * SP + '"/>');
    staff.push('<line class="iws-bar" x1="' + r1(end - 4) + '" x2="' + r1(end - 4) + '" y1="-40" y2="0"/>');
    staff.push('<rect class="iws-final" x="' + r1(end - 2) + '" y="-40" width="3" height="40"/>');
    staff.push(MN.clef(clef, 4, 0, H, 'iws-clef'));
    if (opts.clef8) staff.push('<text class="iws-clef8" x="16" y="' + (clef === 'treble' ? 24 : 14) + '">8</text>');
    minY = Math.min(minY, -66); maxY = Math.max(maxY, opts.clef8 ? 30 : 20);
    var w = end + 2, h = maxY - minY;
    return {
      width: w,
      svg: '<svg class="iws-staff" xmlns="http://www.w3.org/2000/svg" viewBox="-2 ' + r1(minY) + ' ' + r1(w + 2) + ' ' + r1(h) + '" width="' + Math.round(w * 1.15) + '" role="img" aria-label="' + esc(opts.label || 'Staff') + '">' + staff.join('') + out.join('') + '</svg>'
    };
  }
  function chunk(list, size) {
    var out = [];
    for (var i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
  }
  /* A scale row: note names (or blanks) under each note, bars between octaves. */
  function scaleColumns(notes, opts) {
    opts = opts || {};
    var shift = opts.written ? opts.written / 12 : 0;
    return notes.map(function (p, i) {
      var q = shift ? transposeOctaves(p, shift) : p;
      return { notes: [q], text: nameOf(p), blank: opts.names === 'blank', over: opts.degrees ? String(opts.degreeOf ? opts.degreeOf(i) : i + 1) : '' };
    });
  }

  /* ------------------------------------------------------------------ diagrams */
  function isBlack(m) { return [1, 3, 6, 8, 10].indexOf(((m % 12) + 12) % 12) !== -1; }
  /* marks: [{ midi, label, root }] */
  function keyboardSvg(marks, opts) {
    opts = opts || {};
    var mids = marks.map(function (m) { return m.midi; });
    var lo = mids.length ? Math.min.apply(null, mids) : opts.from || 60, hi = mids.length ? Math.max.apply(null, mids) : opts.to || 83;
    var from = lo - (((lo % 12) + 12) % 12), to = hi + (11 - (((hi % 12) + 12) % 12));
    if (opts.from != null) from = Math.min(from, opts.from - (((opts.from % 12) + 12) % 12));
    var W = 20, HH = 78, BW = 12, BH = 48, whites = [], blacks = [], xOf = {}, n = 0, m;
    for (m = from; m <= to; m++) if (!isBlack(m)) { xOf[m] = n * W; whites.push(m); n++; }
    for (m = from; m <= to; m++) if (isBlack(m)) { xOf[m] = xOf[m - 1] + W - BW / 2; blacks.push(m); }
    var byMidi = {};
    marks.forEach(function (k) { byMidi[k.midi] = k; });
    var out = [];
    whites.forEach(function (k) { out.push('<rect class="iws-kw' + (byMidi[k] ? ' is-on' + (byMidi[k].root ? ' is-root' : '') : '') + '" x="' + xOf[k] + '" y="0" width="' + W + '" height="' + HH + '" rx="2"/>'); });
    blacks.forEach(function (k) { out.push('<rect class="iws-kb' + (byMidi[k] ? ' is-on' + (byMidi[k].root ? ' is-root' : '') : '') + '" x="' + xOf[k] + '" y="0" width="' + BW + '" height="' + BH + '" rx="1.5"/>'); });
    marks.forEach(function (k) {
      var black = isBlack(k.midi), cx = xOf[k.midi] + (black ? BW / 2 : W / 2), cy = black ? BH - 9 : HH - 11;
      out.push('<circle class="iws-dot' + (k.root ? ' is-root' : '') + '" cx="' + cx + '" cy="' + cy + '" r="' + (black ? 5.5 : 7.5) + '"/>');
      if (k.label != null) out.push('<text class="iws-dot-t' + (black ? ' is-small' : '') + '" x="' + cx + '" y="' + (cy + (black ? 2.6 : 3.4)) + '">' + esc(k.label) + '</text>');
    });
    var w = n * W;
    return '<svg class="iws-diagram iws-keys" xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ' + (w + 2) + ' ' + (HH + 2) + '" width="' + Math.round(w * 1.1) + '" role="img" aria-label="' + esc(opts.label || 'Keyboard') + '">' + out.join('') + '</svg>';
  }

  /* One fingering in a single hand position: each note on the lowest string it fits in the window,
     moving across strings in pitch order. Returns [{ s, f }] in note order, or null. */
  function placeOnStrings(midis, profile) {
    var tuning = profile.tuning, order = tuning.map(function (p, s) { return s; }).sort(function (a, b) { return tuning[a] - tuning[b]; });
    var spans = profile.fretless ? [profile.span, profile.span + 1] : [profile.span];
    for (var si = 0; si < spans.length; si++) {
      var span = spans[si];
      for (var w = 0; w + span <= profile.maxFret; w++) {
        var res = [], rank = 0, ok = true;
        for (var i = 0; i < midis.length && ok; i++) {
          var found = null, openFound = null;
          for (var r = rank; r < order.length; r++) {
            var s = order[r], f = midis[i] - tuning[s];
            var inWindow = (f >= w && f <= w + span) || (f === 0 && w <= 1);
            if (!inWindow) continue;
            if (f === 0 && openFound === null) openFound = { s: s, f: 0, r: r };
            if (found === null) found = { s: s, f: f, r: r };
          }
          if (profile.preferOpen && openFound && found && found.f > 4) found = openFound;
          if (!found) { ok = false; break; }
          rank = found.r;
          res.push({ s: found.s, f: found.f });
        }
        if (ok) return res;
      }
    }
    return null;
  }
  /* Violin: which finger plays a semitone distance from the open string in first position. */
  function violinFinger(f) { return f === 0 ? '0' : f <= 2 ? '1' : f <= 4 ? '2' : f <= 6 ? '3' : '4'; }

  /* Horizontal neck, highest string on top (as in tab). marks: [{ s, f, label, root }] */
  function fretboardSvg(profile, marks, opts) {
    opts = opts || {};
    var n = profile.tuning.length, FW = 34, SG = 17, left = 24, openW = 20;
    var frets = marks.map(function (k) { return k.f; }).filter(function (f) { return f > 0; });
    var lo = frets.length ? Math.min.apply(null, frets) : 1, hi = frets.length ? Math.max.apply(null, frets) : 4;
    var from = lo <= 3 ? 1 : lo, to = Math.max(hi, from + 3);
    var x0 = left + openW, out = [], rowOf = function (s) { return (n - 1 - s) * SG + 10; };
    var colX = function (f) { return f === 0 ? left + openW / 2 - 2 : x0 + (f - from) * FW + FW / 2; };
    var w = x0 + (to - from + 1) * FW, bottom = rowOf(0);
    if (!profile.fretless) {
      for (var f = from; f <= to + 1; f++) {
        var fx = x0 + (f - from) * FW;
        out.push('<line class="iws-fret' + (f === 1 && from === 1 ? ' is-nut' : '') + '" x1="' + fx + '" x2="' + fx + '" y1="' + rowOf(n - 1) + '" y2="' + bottom + '"/>');
      }
      [3, 5, 7, 9, 12, 15].forEach(function (f) {
        if (f >= from && f <= to) out.push('<text class="iws-fretnum" x="' + colX(f) + '" y="' + (bottom + 17) + '">' + f + '</text>');
      });
    } else {
      out.push('<line class="iws-fret is-nut" x1="' + x0 + '" x2="' + x0 + '" y1="' + rowOf(n - 1) + '" y2="' + bottom + '"/>');
      out.push('<text class="iws-fretnum is-start" x="' + (x0 + 4) + '" y="' + (bottom + 17) + '">no frets: numbers are fingers</text>');
    }
    for (var s = 0; s < n; s++) {
      var y = rowOf(s);
      out.push('<line class="iws-string" x1="' + x0 + '" x2="' + w + '" y1="' + y + '" y2="' + y + '"/>');
      out.push('<text class="iws-strname" x="6" y="' + (y + 4) + '">' + esc(profile.strings[s]) + '</text>');
    }
    marks.forEach(function (k) {
      var cx = colX(k.f), cy = rowOf(k.s);
      out.push('<circle class="iws-dot' + (k.root ? ' is-root' : '') + (k.f === 0 ? ' is-open' : '') + '" cx="' + cx + '" cy="' + cy + '" r="7.5"/>');
      if (k.label != null) out.push('<text class="iws-dot-t" x="' + cx + '" y="' + (cy + 3.4) + '">' + esc(k.label) + '</text>');
    });
    var h = bottom + 24;
    return '<svg class="iws-diagram iws-frets" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (w + 4) + ' ' + h + '" width="' + Math.round((w + 4) * 1.1) + '" role="img" aria-label="' + esc(opts.label || profile.name + ' fingering') + '">' + out.join('') + '</svg>';
  }

  /* Vertical chord box. shape: one character per string, low to high: x = muted, 0 = open, 1–9 = fret. */
  function chordBoxSvg(profile, name, shape, opts) {
    opts = opts || {};
    var n = profile.tuning.length, SG = 14, FH = 16, top = 30, left = 12, chars = String(shape || '').split('');
    var fretted = chars.filter(function (c) { return /[1-9]/.test(c); }).map(Number);
    var base = fretted.length && Math.max.apply(null, fretted) > 5 ? Math.min.apply(null, fretted) : 1;
    var w = left * 2 + (n - 1) * SG, out = [];
    out.push('<text class="iws-box-name" x="' + (w / 2) + '" y="12">' + esc(opts.blank ? '' : name) + '</text>');
    if (opts.blank) out.push('<line class="iws-box-line" x1="' + (w / 2 - 22) + '" x2="' + (w / 2 + 22) + '" y1="14" y2="14"/>');
    for (var f = 0; f <= 5; f++) out.push('<line class="iws-fret' + (f === 0 && base === 1 ? ' is-nut' : '') + '" x1="' + left + '" x2="' + (left + (n - 1) * SG) + '" y1="' + (top + f * FH) + '" y2="' + (top + f * FH) + '"/>');
    for (var s = 0; s < n; s++) out.push('<line class="iws-string" x1="' + (left + s * SG) + '" x2="' + (left + s * SG) + '" y1="' + top + '" y2="' + (top + 5 * FH) + '"/>');
    if (base > 1) out.push('<text class="iws-fretnum is-start" x="' + (left + (n - 1) * SG + 4) + '" y="' + (top + FH / 2 + 4) + '">' + base + 'fr</text>');
    if (!opts.empty) chars.forEach(function (c, i) {
      var x = left + i * SG;
      if (c === 'x' || c === 'X') out.push('<text class="iws-box-mark" x="' + x + '" y="' + (top - 5) + '">×</text>');
      else if (c === '0') out.push('<circle class="iws-box-open" cx="' + x + '" cy="' + (top - 8) + '" r="3.6"/>');
      else if (/[1-9]/.test(c)) out.push('<circle class="iws-dot" cx="' + x + '" cy="' + (top + (Number(c) - base + 0.5) * FH) + '" r="5.6"/>');
    });
    var h = top + 5 * FH + 6;
    return '<svg class="iws-diagram iws-box" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (w + 14) + ' ' + h + '" width="' + Math.round((w + 14) * 1.25) + '" role="img" aria-label="' + esc(opts.blank ? 'Blank chord box' : name + ' chord box') + '">' + out.join('') + '</svg>';
  }
  var CHORD_SHAPES = {
    guitar: [['C', 'x32010'], ['G', '320003'], ['D', 'xx0232'], ['A', 'x02220'], ['E', '022100'], ['Am', 'x02210'], ['Em', '022000'], ['Dm', 'xx0231'], ['G7', '320001'], ['D7', 'xx0212'], ['E7', '020100'], ['A7', 'x02020'], ['F', '133211'], ['C7', 'x32310']],
    ukulele: [['C', '0003'], ['F', '2010'], ['G7', '0212'], ['Am', '2000'], ['G', '0232'], ['D', '2220'], ['Em', '0432'], ['A', '2100'], ['Dm', '2210'], ['E7', '1202'], ['A7', '0100'], ['C7', '0001']]
  };

  /* Saxophone fingering columns from SaxFingerings.byMidi (written pitch). */
  var SAX_EXTRA = { bis: 'Bis', Gsharp: 'G♯', lowCsharp: 'C♯', lowB: 'B', lowBflat: 'B♭', sideBflat: 'Side', lowC: 'C', Eflat: 'E♭' };
  function saxSvg(notes, byMidi, opts) {
    opts = opts || {};
    var CW = 34, out = [];
    notes.forEach(function (p, i) {
      var x = i * CW + CW / 2, entry = byMidi && byMidi.get ? byMidi.get(p.midi) : null;
      var keys = entry ? entry.variants[0].keys : null;
      if (!opts.hideNames) out.push('<text class="iws-sax-name" x="' + x + '" y="12">' + esc(nameOf(p)) + '</text>');
      if (!keys) { out.push('<text class="iws-sax-x" x="' + x + '" y="60">—</text>'); return; }
      var on = function (id) { return keys.indexOf(id) !== -1; };
      out.push('<circle class="iws-sax-key' + (on('octave') ? ' is-on' : '') + '" cx="' + (x - 9) + '" cy="24" r="3.5"/>');
      ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'].forEach(function (id, k) {
        var y = 36 + k * 12 + (k > 2 ? 6 : 0);
        out.push('<circle class="iws-sax-key' + (on(id) ? ' is-on' : '') + '" cx="' + x + '" cy="' + y + '" r="5"/>');
      });
      out.push('<line class="iws-sax-split" x1="' + (x - 7) + '" x2="' + (x + 7) + '" y1="69" y2="69"/>');
      var extra = keys.filter(function (id) { return SAX_EXTRA[id]; }).map(function (id) { return SAX_EXTRA[id]; });
      extra.forEach(function (label, k) { out.push('<text class="iws-sax-extra" x="' + x + '" y="' + (120 + k * 10) + '">' + esc(label) + '</text>'); });
    });
    var w = notes.length * CW;
    return '<svg class="iws-diagram iws-sax" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 150" width="' + Math.round(w * 1.1) + '" role="img" aria-label="' + esc(opts.label || 'Saxophone fingerings') + '">' + out.join('') + '</svg>';
  }

  /* 17-key kalimba in C, tines left to right as they sit on the instrument. */
  var KALIMBA = [86, 83, 79, 76, 72, 69, 65, 62, 60, 64, 67, 71, 74, 77, 81, 84, 88];
  function kalimbaSvg(marks, opts) {
    opts = opts || {};
    var TW = 18, out = [], byMidi = {};
    marks.forEach(function (k) { byMidi[k.midi] = k; });
    KALIMBA.forEach(function (m, i) {
      var len = 40 + (8 - Math.abs(8 - i)) * 6, x = i * TW + 2, k = byMidi[m];
      out.push('<rect class="iws-tine' + (k ? ' is-on' + (k.root ? ' is-root' : '') : '') + '" x="' + x + '" y="6" width="' + (TW - 5) + '" height="' + len + '" rx="5"/>');
      out.push('<text class="iws-tine-name" x="' + (x + (TW - 5) / 2) + '" y="' + (len - 2) + '">' + esc(LETTERS.charAt([0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12])) + '</text>');
      if (k && k.label != null) out.push('<circle class="iws-dot' + (k.root ? ' is-root' : '') + '" cx="' + (x + (TW - 5) / 2) + '" cy="18" r="7"/><text class="iws-dot-t" x="' + (x + (TW - 5) / 2) + '" y="21.4">' + esc(k.label) + '</text>');
    });
    var w = KALIMBA.length * TW + 2;
    return '<svg class="iws-diagram iws-kalimba" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 98" width="' + Math.round(w * 1.15) + '" role="img" aria-label="' + esc(opts.label || 'Kalimba tines') + '">' + out.join('') + '</svg>';
  }

  /* Drum grid: rows of an instrument name and one character per cell ('x', 'o' open hat, '>' accent). */
  var GROOVES = [
    { id: 'rock', name: 'Rock beat', rows: { 'Hi-hat': 'xxxxxxxx', Snare: '..x...x.', Kick: 'x...x...' } },
    { id: 'push', name: 'Rock beat, extra kick', rows: { 'Hi-hat': 'xxxxxxxx', Snare: '..x...x.', Kick: 'x..xx...' } },
    { id: 'floor', name: 'Four on the floor', rows: { 'Hi-hat': '.o.o.o.o', Snare: '..x...x.', Kick: 'x.x.x.x.' } },
    { id: 'half', name: 'Half-time', rows: { 'Hi-hat': 'xxxxxxxx', Snare: '....x...', Kick: 'x......x' } },
    { id: 'sync', name: 'Syncopated kick', rows: { 'Hi-hat': 'xxxxxxxx', Snare: '..x...x.', Kick: 'x..x.x..' } },
    { id: 'quarters', name: 'Quarter-note hats', rows: { 'Hi-hat': 'x.x.x.x.', Snare: '..x...x.', Kick: 'x...x...' } }
  ];
  var RUDIMENTS = [
    { id: 'single', name: 'Single stroke roll', sticking: 'RLRLRLRL' },
    { id: 'double', name: 'Double stroke roll', sticking: 'RRLLRRLL' },
    { id: 'paradiddle', name: 'Single paradiddle', sticking: 'RLRRLRLL' },
    { id: 'double-paradiddle', name: 'Double paradiddle', sticking: 'RLRLRRLRLRLL' },
    { id: 'paradiddle-diddle', name: 'Paradiddle-diddle', sticking: 'RLRRLLRLRRLL' },
    { id: 'triple', name: 'Triple stroke roll', sticking: 'RRRLLLRRRLLL' },
    { id: 'five', name: 'Five stroke roll', sticking: 'RRLLR.LLRRL.' }
  ];
  function grooveSvg(rows, opts) {
    opts = opts || {};
    var names = Object.keys(rows), cells = rows[names[0]].length, CW = 30, RH = 24, left = 60, out = [];
    var counts = cells === 8 ? COUNTS : cells === 16 ? ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'] : [];
    for (var i = 0; i < cells; i++) {
      out.push('<text class="iws-count' + (i % (cells / 4) === 0 ? ' is-beat' : '') + '" x="' + (left + i * CW + CW / 2) + '" y="14">' + esc(opts.hideCounts || (opts.writeRow && !opts.answers) ? '' : counts[i] || '') + '</text>');
    }
    names.forEach(function (name, r) {
      var y = 22 + r * RH;
      out.push('<text class="iws-row-name" x="' + (left - 6) + '" y="' + (y + 16) + '">' + esc(name) + '</text>');
      rows[name].split('').forEach(function (ch, i) {
        var x = left + i * CW;
        out.push('<rect class="iws-cell' + (i % (cells / 4) === 0 ? ' is-beat' : '') + '" x="' + x + '" y="' + y + '" width="' + CW + '" height="' + RH + '"/>');
        if (ch === 'x') out.push('<text class="iws-hit" x="' + (x + CW / 2) + '" y="' + (y + 17) + '">×</text>');
        else if (ch === 'o') out.push('<circle class="iws-hit-open" cx="' + (x + CW / 2) + '" cy="' + (y + RH / 2) + '" r="6"/>');
        else if (ch === '●') out.push('<circle class="iws-hit-dot" cx="' + (x + CW / 2) + '" cy="' + (y + RH / 2) + '" r="6"/>');
        else if (/[RL]/.test(ch)) out.push('<text class="iws-stick" x="' + (x + CW / 2) + '" y="' + (y + 17) + '">' + ch + '</text>');
      });
    });
    var w = left + cells * CW + 2, h = 26 + names.length * RH;
    if (opts.writeRow) {
      out.push('<text class="iws-row-name" x="' + (left - 6) + '" y="' + (h + 14) + '">Count</text>');
      for (var c = 0; c < cells; c++) {
        out.push('<rect class="iws-cell is-write" x="' + (left + c * CW) + '" y="' + (h - 2) + '" width="' + CW + '" height="' + RH + '"/>');
        if (opts.answers && opts.writeRow[c]) out.push('<text class="iws-answer" x="' + (left + c * CW + CW / 2) + '" y="' + (h + 15) + '">' + esc(opts.writeRow[c]) + '</text>');
      }
      h += RH + 2;
    }
    return '<svg class="iws-diagram iws-grid" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + Math.round(w * 1.1) + '" role="img" aria-label="' + esc(opts.label || 'Drum grid') + '">' + out.join('') + '</svg>';
  }

  /* ------------------------------------------------------------------ the sheet as a link */
  var ITEM_FIELDS = {
    chord: { key: 'tonic', quality: CHORDS.map(c => c.id), inv: 'int' },
    scale: { key: 'tonic', scale: 'scale', oct: 'int', dir: ['up', 'updown'], names: ['show', 'blank'] },
    pattern: { key: 'tonic', scale: 'scale', kind: ['thirds', 'threes', 'fours'] },
    triads: { key: 'tonic', names: ['show', 'blank'] },
    'name-notes': { steps: 'staffSteps', clef: ['treble', 'bass'], n: 'int', acc: 'bool', seed: 'int' },
    intervals: { clef: ['treble', 'bass'], n: 'int', seed: 'int' },
    'build-chords': { clef: ['treble', 'bass'], n: 'int', seed: 'int' },
    chords: { set: 'list', names: ['show', 'blank'] },
    hanon: { n: 'int', key: 'id', fingers: 'bool', tempo: 'int' },
    groove: { id: 'groove' },
    rudiment: { id: 'rudiment' },
    drill: { set: ['beats', 'rudiments', 'fills'], n: 'int' },     // a pattern from the Drums lesson (DrumLab.SETS)
    technique: { n: 'int' },                                       // one of the lesson's twelve techniques, from 1
    beat: { code: 'groove-code', name: 'words' },                  // a beat from the builder, as its homework-link code
    count: { seed: 'int', n: 'int' },
    station: { id: 'id' },
    log: { minutes: 'int' },
    blank: { kind: ['staff', 'tab', 'boxes', 'keys', 'grid', 'lines'] }
  };
  function cleanItem(raw) {
    if (!raw || typeof raw !== 'object' || !ITEM_FIELDS[raw.t]) return null;
    var spec = ITEM_FIELDS[raw.t], out = { t: raw.t };
    for (var k in spec) {
      if (!(k in raw)) continue;
      var v = raw[k], rule = spec[k];
      if (Array.isArray(rule)) { if (rule.indexOf(v) !== -1) out[k] = v; }
      else if (rule === 'staffSteps') {
        if (!Array.isArray(v) || !v.length || v.length > 13 ||
            !v.every(step => Number.isInteger(step) && step >= -2 && step <= 10)) return null;
        out.steps = v.slice();
      }
      else if (rule === 'int') { v = Math.round(Number(v)); if (isFinite(v)) out[k] = Math.max(0, Math.min(99999, v)); }
      else if (rule === 'bool') out[k] = !!v;
      else if (rule === 'tonic') { if (TONICS.indexOf(v) !== -1) out[k] = v; }
      else if (rule === 'scale') { if (SCALE_BY_ID[v]) out[k] = v; }
      else if (rule === 'groove') { if (GROOVES.some(function (g) { return g.id === v; })) out[k] = v; }
      else if (rule === 'rudiment') { if (RUDIMENTS.some(function (g) { return g.id === v; })) out[k] = v; }
      else if (rule === 'groove-code') { if (typeof v === 'string' && v.length <= 600 && /^g1=[\w-]+(?:&[a-z]+=[\w.\/-]+)*$/.test(v)) out[k] = v; }
      else if (rule === 'words') { if (typeof v === 'string' && cleanText(v, 60)) out[k] = cleanText(v, 60); }
      else if (rule === 'id') { if (typeof v === 'string' && /^[\w-]{1,60}$/.test(v)) out[k] = v; }
      else if (rule === 'list') { if (Array.isArray(v)) out[k] = v.filter(function (s) { return typeof s === 'string' && /^[A-G][\w♯♭#]{0,4}$/u.test(s); }).slice(0, 16); }
    }
    if (out.t === 'chord' && !spellChord(out.key, out.quality, out.inv, PROFILES.piano)) return null;
    if (out.t === 'drill' && !(out.set && 'n' in out)) return null;
    if (out.t === 'beat' && !out.code) return null;
    if (out.t === 'technique' && !out.n) return null;
    var edits = cleanEdits(raw);
    if (edits.hide) out.hide = edits.hide;
    if (edits.text) out.text = edits.text;
    return out;
  }
  /* Preview edits: pieces removed (hide: part keys) and text rewritten (text: { key: words }).
     Keys are the order a piece is drawn in (a number) or 'title'; anything else is dropped. */
  var PART_KEY = /^(?:\d{1,3}|title|who|foot|qr)$/;
  function cleanText(v, max) { return String(v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function cleanEdits(raw) {
    var out = {};
    if (Array.isArray(raw.hide)) {
      var hide = raw.hide.filter(function (k, i, a) { return typeof k === 'string' && PART_KEY.test(k) && a.indexOf(k) === i; }).slice(0, 80);
      if (hide.length) out.hide = hide;
    }
    if (raw.text && typeof raw.text === 'object' && !Array.isArray(raw.text)) {
      var text = {}, n = 0;
      Object.keys(raw.text).forEach(function (k) {
        if (n >= 40 || !PART_KEY.test(k) || typeof raw.text[k] !== 'string') return;
        var t = cleanText(raw.text[k], 400);
        if (t) { text[k] = t; n++; }
      });
      if (n) out.text = text;
    }
    return out;
  }
  function toBase64Url(text) {
    var bytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text) : Buffer.from(text, 'utf8');
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var b64 = typeof btoa !== 'undefined' ? btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromBase64Url(text) {
    var b64 = String(text).replace(/-/g, '+').replace(/_/g, '/');
    var bin = typeof atob !== 'undefined' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(bytes) : Buffer.from(bytes).toString('utf8');
  }
  var LIMIT = 24;
  function cleanSheet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var items = (Array.isArray(raw.items) ? raw.items : []).map(cleanItem).filter(Boolean).slice(0, LIMIT);
    var out = {
      title: String(raw.title || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80),
      answers: !!raw.answers,
      items: items
    };
    if (out.t === 'chord' && !spellChord(out.key, out.quality, out.inv, PROFILES.piano)) return null;
    var edits = cleanEdits(raw);
    if (edits.hide) out.hide = edits.hide.filter(function (k) { return /^(who|foot|qr)$/.test(k); });
    if (out.hide && !out.hide.length) delete out.hide;
    return out;
  }
  function encodeSheet(sheet) { return toBase64Url(JSON.stringify(cleanSheet(sheet))); }
  function decodeSheet(text) {
    if (typeof text !== 'string' || text.length > 12000) return null;
    try { return cleanSheet(JSON.parse(fromBase64Url(text))); } catch (e) { return null; }
  }

  var api = {
    CHORDS, spellChord, pianoItem, PROFILES: PROFILES, SCALES: SCALES, TONICS: TONICS, NUMERALS: NUMERALS, CHORD_SHAPES: CHORD_SHAPES, GROOVES: GROOVES, RUDIMENTS: RUDIMENTS,
    COUNTS: COUNTS, KALIMBA: KALIMBA, LIMIT: LIMIT,
    reviewPitch: reviewPitch, parseName: parseName, pitch: pitch, nameOf: nameOf, fullName: fullName, spellScale: spellScale, upAndDown: upAndDown,
    scalePattern: scalePattern, diatonicTriads: diatonicTriads, transposeOctaves: transposeOctaves, rng: rng,
    noteQuiz: noteQuiz, intervalQuiz: intervalQuiz, intervalName: intervalName, chordQuiz: chordQuiz, countQuiz: countQuiz,
    staffSvg: staffSvg, chunk: chunk, scaleColumns: scaleColumns, keyboardSvg: keyboardSvg, placeOnStrings: placeOnStrings,
    violinFinger: violinFinger, fretboardSvg: fretboardSvg, chordBoxSvg: chordBoxSvg, saxSvg: saxSvg, kalimbaSvg: kalimbaSvg,
    grooveSvg: grooveSvg, cleanItem: cleanItem, cleanSheet: cleanSheet, encodeSheet: encodeSheet, decodeSheet: decodeSheet, esc: esc
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.InstrumentWorksheetCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
