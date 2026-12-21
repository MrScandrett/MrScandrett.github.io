/* chord-worksheet-core.js: the pure part of the Chords & Extended Harmony worksheets (no DOM).
 *
 * Every chord is spelled by letter (stack every other letter from the root, then fix each one's accidental to
 * the interval), so B major gets D♯ and never E♭, and chords that would need a double sharp or flat are left
 * out. Sheets are drawn from a seed: Version A, B and C differ, and the Teacher key always matches.
 * chord-worksheets.js engraves a plan with worksheet-kit.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ChordWorksheetCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LETTERS = 'CDEFGAB', PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var SIGN = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
  var DEGREE = { 1: 'Root', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 7: '7th', 9: '9th', 13: '13th' };

  // [degree, semitones above the root]. level = the first level that uses it.
  var QUALITIES = {
    maj: { suffix: '', name: 'major', tones: [[1, 0], [3, 4], [5, 7]], level: 0 },
    min: { suffix: 'm', name: 'minor', tones: [[1, 0], [3, 3], [5, 7]], level: 0 },
    dim: { suffix: '°', name: 'diminished', tones: [[1, 0], [3, 3], [5, 6]], level: 1 },
    aug: { suffix: '+', name: 'augmented', tones: [[1, 0], [3, 4], [5, 8]], level: 1 },
    maj7: { suffix: 'maj7', name: 'major 7th', tones: [[1, 0], [3, 4], [5, 7], [7, 11]], level: 1 },
    dom7: { suffix: '7', name: 'dominant 7th', tones: [[1, 0], [3, 4], [5, 7], [7, 10]], level: 1 },
    min7: { suffix: 'm7', name: 'minor 7th', tones: [[1, 0], [3, 3], [5, 7], [7, 10]], level: 1 },
    hdim7: { suffix: 'ø7', name: 'half-diminished 7th', tones: [[1, 0], [3, 3], [5, 6], [7, 10]], level: 1 },
    dim7: { suffix: '°7', name: 'diminished 7th', tones: [[1, 0], [3, 3], [5, 6], [7, 9]], level: 2 },
    sus2: { suffix: 'sus2', name: 'suspended 2nd', tones: [[1, 0], [2, 2], [5, 7]], level: 2 },
    sus4: { suffix: 'sus4', name: 'suspended 4th', tones: [[1, 0], [4, 5], [5, 7]], level: 2 },
    add9: { suffix: 'add9', name: 'added 9th', tones: [[1, 0], [3, 4], [5, 7], [9, 14]], level: 2 },
    dom9: { suffix: '9', name: 'dominant 9th', tones: [[1, 0], [3, 4], [5, 7], [7, 10], [9, 14]], level: 2 },
    maj9: { suffix: 'maj9', name: 'major 9th', tones: [[1, 0], [3, 4], [5, 7], [7, 11], [9, 14]], level: 2 },
    min9: { suffix: 'm9', name: 'minor 9th', tones: [[1, 0], [3, 3], [5, 7], [7, 10], [9, 14]], level: 2 },
    // The 11th is left out of a dominant 13th, as players do (it clashes with the 3rd).
    dom13: { suffix: '13', name: 'dominant 13th', tones: [[1, 0], [3, 4], [5, 7], [7, 10], [9, 14], [13, 21]], level: 2 }
  };
  var LEVELS = {
    starter: { label: 'Starter (major, minor)', n: 0, roots: 'C D E F G A B', keys: 1 },
    core: { label: 'Core (triads, 7ths)', n: 1, roots: 'C D E F G A B B♭ E♭ A♭ F♯', keys: 3 },
    full: { label: 'Extended (9ths, sus, °7)', n: 2, roots: 'C D E F G A B B♭ E♭ A♭ D♭ F♯ C♯', keys: 5 }
  };
  var ACTIVITIES = [
    { id: 'spell', title: 'Spell the chord' },
    { id: 'name', title: 'Name the chord' },
    { id: 'build', title: 'Build it on the staff' },
    { id: 'diatonic', title: 'Chords of a key' },
    { id: 'analyze', title: 'Analyse the progression' },
    { id: 'secondary', title: 'Secondary dominants' }
  ];
  var INVERSIONS = ['root position', '1st inversion', '2nd inversion', '3rd inversion'];
  // The lesson's four chord jobs (its playground colours): Home 1 · Away 2 & 4 · Pull 5 & 7 · Color 3 & 6.
  var JOBS = { 1: 'Home', 2: 'Away', 4: 'Away', 5: 'Pull', 7: 'Pull', 3: 'Color', 6: 'Color' };
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  var MAJOR_KEYS = { '-6': 'G♭', '-5': 'D♭', '-4': 'A♭', '-3': 'E♭', '-2': 'B♭', '-1': 'F', '0': 'C', '1': 'G', '2': 'D', '3': 'A', '4': 'E', '5': 'B', '6': 'F♯' };

  function parse(note) {
    var l = LETTERS.indexOf(note[0]), a = { '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 }[note.slice(1)] || 0;
    if (l < 0) throw new Error('Not a note: ' + note);
    return { l: l, a: a, pc: (PC[note[0]] + a + 12) % 12 };
  }
  // The note `degree` letters above `root`, `semis` semitones up; null if it needs more than a double accidental.
  function interval(rootName, degree, semis) {
    var r = parse(rootName), l = (r.l + degree - 1) % 7, a = ((r.pc + semis - PC[LETTERS[l]]) % 12 + 12) % 12;
    if (a > 6) a -= 12;
    return Math.abs(a) > 2 ? null : LETTERS[l] + SIGN[a];
  }

  function chord(rootName, quality) {
    var q = QUALITIES[quality];
    if (!q) throw new Error('No chord quality ' + quality);
    var notes = q.tones.map(function (t) { return interval(rootName, t[0], t[1]); });
    if (notes.some(function (n) { return n === null; })) return null;
    return { root: rootName, quality: quality, symbol: rootName + q.suffix, name: rootName + ' ' + q.name, qualityName: q.name,
      notes: notes, degrees: q.tones.map(function (t) { return t[0]; }), labels: q.tones.map(function (t) { return DEGREE[t[0]]; }),
      plain: notes.every(function (n) { return n.length === 1 || /[♯♭]$/.test(n); }) };
  }

  // Octave-placed pitches ("E♭4") for a chord on a staff. inversion k moves the k lowest notes up an octave.
  // The root sits low on the staff (bottom line − 2 … + lift) so the stack stays readable.
  var BOTTOM = { treble: 30, bass: 18 };
  function voicing(c, clef, inversion) {
    var r = parse(c.root), span = (c.degrees[c.degrees.length - 1] - 1) || 0;
    var maxStep = span > 7 ? 1 : 4, oct = 4;
    while (oct * 7 + r.l - BOTTOM[clef] > maxStep) oct--;
    while (oct * 7 + r.l - BOTTOM[clef] < -2) oct++;
    var base = oct * 7 + r.l, k = inversion || 0;
    var list = c.notes.map(function (n, i) { return { name: n, d: base + c.degrees[i] - 1 + (i < k ? 7 : 0) }; });
    if (k) {
      // An inverted chord that climbs too high drops an octave as a whole.
      var top = Math.max.apply(null, list.map(function (x) { return x.d; }));
      if (top - BOTTOM[clef] > 11) list.forEach(function (x) { x.d -= 7; });
    }
    return list.sort(function (a, b) { return a.d - b.d; }).map(function (x) {
      return x.name + Math.floor(x.d / 7);
    });
  }

  // ---------------------------------------------------------------- keys and Roman numerals
  function keyScale(count) {
    var tonic = MAJOR_KEYS[count];
    return [0, 2, 4, 5, 7, 9, 11].map(function (s, i) { return interval(tonic, i + 1, s); });
  }
  var TRIAD = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'], SEVENTH = ['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'hdim7'];
  var SEVENTH_ROMAN = ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'], TRIAD_ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
  function diatonic(count, sevenths) {
    var sc = keyScale(count);
    return sc.map(function (n, i) {
      var c = chord(n, (sevenths ? SEVENTH : TRIAD)[i]);
      return { roman: (sevenths ? SEVENTH_ROMAN : TRIAD_ROMAN)[i], symbol: c.symbol, quality: c.qualityName };
    });
  }
  // A Roman numeral in a major key → chord symbol. Handles I…vii, °, 7, maj7, ø7 and V7/x (secondary dominants).
  function numeral(count, text) {
    var slash = text.split('/');
    if (slash.length === 2) {
      var target = numeral(count, slash[1]), tr = parse(target.root);
      var domRoot = interval(target.root, 5, 7);
      var dom = chord(domRoot, slash[0] === 'V7' ? 'dom7' : 'maj');
      return { root: domRoot, symbol: dom.symbol, degree: 5, secondary: true, target: target, leading: dom.notes[1], targetRoot: LETTERS[tr.l] + SIGN[tr.a] };
    }
    var m = /^(vii|iii|ii|iv|vi|v|i)(°|ø)?(maj7|7)?$/i.exec(text);
    if (!m) throw new Error('Bad numeral ' + text);
    var deg = ROMAN.indexOf(m[1].toUpperCase()) + 1, upper = m[1] === m[1].toUpperCase(), sc = keyScale(count);
    var q = m[2] === 'ø' ? 'hdim7' : m[2] === '°' ? (m[3] ? 'dim7' : 'dim') : m[3] === 'maj7' ? 'maj7' : m[3] === '7' ? (upper ? 'dom7' : 'min7') : upper ? 'maj' : 'min';
    var c = chord(sc[deg - 1], q);
    return { root: c.root, symbol: c.symbol, degree: deg };
  }

  var PROGRESSIONS = [
    { level: 0, roman: ['I', 'V', 'vi', 'IV'] }, { level: 0, roman: ['I', 'IV', 'V', 'I'] },
    { level: 0, roman: ['vi', 'IV', 'I', 'V'] }, { level: 0, roman: ['I', 'vi', 'IV', 'V'] },
    { level: 0, roman: ['ii', 'V', 'I', 'IV'] }, { level: 0, roman: ['I', 'iii', 'IV', 'V'] },
    { level: 1, roman: ['ii7', 'V7', 'Imaj7', 'vi7'] }, { level: 1, roman: ['Imaj7', 'vi7', 'ii7', 'V7'] },
    { level: 1, roman: ['IV', 'V', 'iii7', 'vi'] }, { level: 1, roman: ['Imaj7', 'IVmaj7', 'viiø7', 'iii7'] },
    { level: 2, roman: ['I', 'V7/V', 'V7', 'I'] }, { level: 2, roman: ['I', 'V7/vi', 'vi', 'IV'] },
    { level: 2, roman: ['Imaj7', 'V7/IV', 'IVmaj7', 'V7'] }, { level: 2, roman: ['I', 'V7/ii', 'ii7', 'V7'] }
  ];

  // ---------------------------------------------------------------- seeded picking
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // n items, each once before any repeats, never the same twice in a row.
  function pick(pool, n, rand, same) {
    same = same || function (a, b) { return a === b; };
    var out = [];
    while (out.length < n && pool.length) {
      var round = shuffle(pool, rand);
      if (out.length && round.length > 1 && same(round[0], out[out.length - 1])) round.push(round.shift());
      out = out.concat(round);
    }
    return out.slice(0, n);
  }

  // Chords for a level: every root × quality the level allows (filter picks a subset), plain spellings only.
  function chordPool(level, filter) {
    var L = LEVELS[level] || LEVELS.core, out = [];
    L.roots.split(' ').forEach(function (r) {
      Object.keys(QUALITIES).forEach(function (q) {
        if (QUALITIES[q].level > L.n || (filter && !filter(q))) return;
        var c = chord(r, q);
        if (c && c.plain) out.push(c);
      });
    });
    return out;
  }
  // Spread the qualities: pick a quality first, then a root, so 16 roots don't drown out one diminished chord.
  function pickChords(pool, n, rand) {
    var byQ = {};
    pool.forEach(function (c) { (byQ[c.quality] = byQ[c.quality] || []).push(c); });
    var qs = pick(Object.keys(byQ), n, rand), used = {};
    return qs.map(function (q) {
      var options = byQ[q].filter(function (c) { return !used[c.symbol]; });
      var c = (options.length ? options : byQ[q])[Math.floor(rand() * (options.length || byQ[q].length))];
      used[c.symbol] = true;
      return c;
    });
  }
  function keyPool(level) {
    var max = (LEVELS[level] || LEVELS.core).keys, out = [];
    for (var c = -max; c <= max; c++) out.push(c);
    return out;
  }

  var DEFAULTS = { level: 'core', activities: ['spell', 'name', 'build'], clef: 'treble', count: 8, inversions: true, tips: true, seed: 1 };

  function normalize(s) {
    s = Object.assign({}, DEFAULTS, s || {});
    if (!LEVELS[s.level]) s.level = 'core';
    s.activities = (s.activities || []).filter(function (id) { return ACTIVITIES.some(function (a) { return a.id === id; }); });
    if (!s.activities.length) s.activities = DEFAULTS.activities.slice();
    if (['treble', 'bass', 'both'].indexOf(s.clef) < 0) s.clef = 'treble';
    s.count = Math.max(4, Math.min(12, Math.round(Number(s.count) || 8)));
    s.seed = Math.max(1, Math.floor(Number(s.seed) || 1));
    s.inversions = s.inversions !== false;
    s.tips = s.tips !== false;
    return s;
  }

  function plan(settings) {
    var s = normalize(settings), L = LEVELS[s.level];
    var pages = s.activities.map(function (id, p) {
      var rand = rng(s.seed * 7919 + p * 104729 + 31);
      var clefFor = function (i) { return s.clef === 'both' ? (i % 2 ? 'bass' : 'treble') : s.clef; };
      var meta = ACTIVITIES.filter(function (a) { return a.id === id; })[0];
      var page = { id: id, title: meta.title, items: [] };

      if (id === 'spell') {
        page.instructions = 'Write the notes of each chord from the root up, then name its quality. The root is done for you.';
        page.items = pickChords(chordPool(s.level), Math.min(Math.max(s.count, 6), 8), rand).map(function (c) {
          return { symbol: c.symbol, notes: c.notes, labels: c.labels, quality: c.qualityName };
        });
        page.tip = { title: 'Stack every other letter', formulas: Object.keys(QUALITIES).filter(function (q) { return QUALITIES[q].level <= L.n; })
          .map(function (q) { var c = chord('C', q); return { symbol: c.symbol, notes: c.notes.join(' ') }; }),
          lines: ['Skip a letter each time: C E G B D … A. Then fix each letter’s ♯ or ♭ so the chord matches its quality.'].concat(L.n >= 2 ? ['A 13th chord usually leaves out the 11th: it clashes with the 3rd.'] : []).concat([
            'Same quality, any root: C major is C E G, so D major is D F♯ A (a major 3rd, then a minor 3rd).']) };
      } else if (id === 'name' || id === 'build') {
        var staffPool = chordPool(s.level, function (q) {
          // Chords that stay one stack readable on a staff; sus chords are left out of Name (Csus2 = Gsus4/C).
          return q !== 'dom13' && !(id === 'name' && (q === 'sus2' || q === 'sus4'));
        });
        // 6 to 8 staves: fewer leaves tall empty cards, more makes the notes too small to read.
        page.items = pickChords(staffPool, Math.min(Math.max(s.count, 6), 8), rand).map(function (c, i) {
          var clef = clefFor(i), inv = 0;
          // Symmetric chords (+, °7) and 9ths are left in root position; Core stops at 2nd inversion.
          var canInvert = id === 'name' && s.inversions && L.n >= 1 && ['aug', 'dim7', 'add9', 'dom9', 'maj9', 'min9'].indexOf(c.quality) < 0;
          if (canInvert && rand() < 0.6) inv = 1 + Math.floor(rand() * Math.min(c.notes.length - 1, L.n >= 2 ? 3 : 2));
          var bass = c.notes[inv];
          return { symbol: c.symbol, clef: clef, pitches: voicing(c, clef, inv), root: c.root, inversion: inv,
            answer: inv ? c.symbol + '/' + bass : c.symbol, inversionName: INVERSIONS[inv], quality: c.qualityName,
            rootPitch: voicing(c, clef, 0)[0] };
        });
        if (id === 'name') {
          page.instructions = 'Write the chord symbol for each chord.' + (s.inversions && L.n >= 1 ? ' If the lowest note is not the root, add a slash and the bass note, and name the inversion.' : '');
          page.askInversion = s.inversions && L.n >= 1;
          var ex = chord('F', 'maj7');
          page.tip = { title: 'Find the root', example: { pitches: voicing(ex, 'treble', 1), root: 'F', caption: 'A C E F: re-stack it in 3rds (F A C E). The root is F, so this is Fmaj7/A, 1st inversion.' },
            lines: ['Re-stack the notes so each is a 3rd above the last (line, line, line or space, space, space). The bottom of that stack is the root.',
              'The lowest note on the staff is the bass. Bass = root: root position. Bass = 3rd: 1st inversion. Bass = 5th: 2nd. Bass = 7th: 3rd.'] };
        } else {
          page.instructions = 'Draw the rest of each chord as whole notes stacked above the root.';
          page.tip = { title: 'Draw in 3rds', example: { pitches: voicing(chord('D', 'min7'), 'treble', 0), root: 'D', caption: 'Dm7: D F A C. Every note sits on the next line (or next space) up.' },
            lines: ['From a line note, the 3rd is on the next line up; from a space, the next space.',
              'Then add the ♯ or ♭ that each note needs, written just left of the note.'] };
        }
      } else if (id === 'diatonic') {
        var sev = L.n >= 1;
        page.title = sev ? 'Seventh chords of a key' : 'Chords of a key';
        page.instructions = 'Build a chord on every note of each major scale, using only notes from the key.';
        page.columns = ['Key'].concat(sev ? SEVENTH_ROMAN : TRIAD_ROMAN);
        page.qualities = (sev ? SEVENTH : TRIAD).map(function (q) { return QUALITIES[q].name.replace('half-diminished', 'half-dim.'); });
        var kp = keyPool(s.level), dk = pick(kp, Math.min(s.count, 9, kp.length), rand);
        page.items = dk.map(function (c) { return { key: MAJOR_KEYS[c] + ' major', chords: diatonic(c, sev).map(function (x) { return x.symbol; }) }; });
        var exKey = keyPool('full').filter(function (c) { return dk.indexOf(c) < 0; })[0];
        page.example = { key: MAJOR_KEYS[exKey] + ' major', chords: diatonic(exKey, sev).map(function (x) { return x.symbol; }) };
        page.tip = { title: 'The pattern never changes', lines: [sev ? 'Every major key: maj7 · m7 · m7 · maj7 · 7 · m7 · ø7. Only the root names move.' : 'Every major key: major · minor · minor · major · major · minor · diminished.',
          'Write the scale first, then stack every other note of the scale on each one.'] };
      } else if (id === 'analyze') {
        var progs = PROGRESSIONS.filter(function (x) { return x.level <= L.n; });
        page.instructions = 'Write the Roman numeral under each chord, then circle its job: ⌂ Home, ↗ Away, ⚡\uFE0E Pull or ☁\uFE0E Color.';
        page.items = pick(keyPool(s.level), Math.min(Math.max(s.count, 5), 6), rand).map(function (c, i) {
          // Prefer the higher level's progressions, so an Extended sheet really has secondary dominants.
          var choices = progs.filter(function (x) { return x.level === L.n; });
          var pr = (i % 2 && choices.length ? choices : progs)[Math.floor(rand() * (i % 2 && choices.length ? choices : progs).length)];
          return { key: MAJOR_KEYS[c] + ' major', chords: pr.roman.map(function (r) {
            var n = numeral(c, r);
            return { symbol: n.symbol, roman: r, job: n.secondary ? 'Pull' : JOBS[n.degree] };
          }) };
        });
        page.tip = { title: 'Four jobs', jobs: true, lines: ['Name the root’s scale step in the key: 1 = I, 2 = ii … Upper case for major chords, lower case for minor, ° for diminished.',
          '⌂ Home is I. ↗ Away is ii and IV. ⚡\uFE0E Pull is V and vii°. ☁\uFE0E Color is iii and vi.'].concat(L.n >= 2 ? ['A chord from outside the key that leads to the next chord is a secondary dominant: write V7/ and the chord it points to. Its job is Pull.'] : []) };
      } else if (id === 'secondary') {
        page.instructions = 'Give each target chord its own dominant 7th. Write the chord, its label, its notes and the new leading tone.';
        page.columns = ['Key', 'Target', 'Dominant 7th', 'Label', 'Its notes', 'Leading tone → target'];
        var targets = L.n === 0 ? ['V', 'IV'] : ['ii', 'iii', 'IV', 'V', 'vi'];
        var keys = L.n === 0 ? [0, 1, -1] : keyPool(s.level).filter(function (c) { return Math.abs(c) <= (L.n === 1 ? 2 : 4); });
        var combos = [];
        keys.forEach(function (c) { targets.forEach(function (t) { combos.push({ c: c, t: t }); }); });
        page.items = pick(combos, Math.min(s.count, 9), rand, function (a, b) { return a.c === b.c; }).map(function (x) {
          var n = numeral(x.c, 'V7/' + x.t), d = chord(n.root, 'dom7');
          return { key: MAJOR_KEYS[x.c] + ' major', target: n.target.symbol + ' (' + x.t + ')', chord: d.symbol, label: 'V7/' + x.t,
            notes: d.notes.join(' '), leading: n.leading + ' → ' + n.targetRoot };
        });
        page.example = { key: 'C major', target: 'G (V)', chord: 'D7', label: 'V7/V', notes: 'D F♯ A C', leading: 'F♯ → G' };
        page.tip = { title: 'Four steps', lines: ['Find the target’s root, then go up a perfect 5th: that is the root of its dominant (G → D).',
          'Build a dominant 7th there: major triad + minor 7th (D F♯ A C).',
          'Its 3rd is the new leading tone: it rises a half step to the target’s root (F♯ → G).'] };
      }
      if (!s.tips) delete page.tip;
      return page;
    });
    return { settings: s, pages: pages };
  }

  return { QUALITIES: QUALITIES, LEVELS: LEVELS, ACTIVITIES: ACTIVITIES, DEFAULTS: DEFAULTS, JOBS: JOBS, MAJOR_KEYS: MAJOR_KEYS,
    interval: interval, chord: chord, voicing: voicing, keyScale: keyScale, diatonic: diatonic, numeral: numeral,
    chordPool: chordPool, rng: rng, pick: pick, normalize: normalize, plan: plan };
}));
