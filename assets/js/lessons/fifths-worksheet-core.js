/* fifths-worksheet-core.js: the pure part of the Circle of Fifths worksheets (no DOM).
 *
 * Every key is spelled from its signature (never by enharmonic substitution), and every sheet is drawn
 * from a seed, so Version A and B are different sheets but the Teacher key always matches the student copy
 * printed with the same settings. fifths-worksheets.js turns a plan into printable pages.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FifthsWorksheetCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LETTERS = 'CDEFGAB';
  var SHARP_ORDER = 'FCGDAEB', FLAT_ORDER = 'BEADGCF';
  // count = sharps (positive) or flats (negative) in the signature.
  var MAJOR = { '-7': 'C♭', '-6': 'G♭', '-5': 'D♭', '-4': 'A♭', '-3': 'E♭', '-2': 'B♭', '-1': 'F', '0': 'C',
    '1': 'G', '2': 'D', '3': 'A', '4': 'E', '5': 'B', '6': 'F♯', '7': 'C♯' };
  var MINOR = { '-7': 'A♭', '-6': 'E♭', '-5': 'B♭', '-4': 'F', '-3': 'C', '-2': 'G', '-1': 'D', '0': 'A',
    '1': 'E', '2': 'B', '3': 'F♯', '4': 'C♯', '5': 'G♯', '6': 'D♯', '7': 'A♯' };
  // Clockwise from the top; the bottom slot is the enharmonic pair F♯ / G♭.
  var WHEEL = [0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1];
  var LEVELS = {
    starter: { label: 'Starter (up to 2 ♯ or ♭)', max: 2 },
    core: { label: 'Core (up to 4 ♯ or ♭)', max: 4 },
    full: { label: 'All 15 keys', max: 7 }
  };
  var ACTIVITIES = [
    { id: 'wheel', title: 'Fill in the circle', short: 'Circle' },
    { id: 'name', title: 'Name the key', short: 'Name the key' },
    { id: 'write', title: 'Write the key signature', short: 'Write signatures' },
    { id: 'scale', title: 'Spell the scale', short: 'Scales' },
    { id: 'facts', title: 'Key facts', short: 'Key facts' },
    { id: 'neighbors', title: 'The key’s neighbourhood', short: 'Neighbourhood' },
    { id: 'chords', title: 'Chords in the key', short: 'Chords' }
  ];
  var QUALITY = ['Major', 'minor', 'minor', 'Major', 'Major', 'minor', 'diminished'];
  var ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];

  function accidentals(count) {
    var order = count > 0 ? SHARP_ORDER : FLAT_ORDER, sign = count > 0 ? '♯' : '♭';
    return order.slice(0, Math.abs(count)).split('').map(function (l) { return l + sign; });
  }

  // The seven notes of the major key with this signature, tonic first.
  function scale(count) {
    var tonic = MAJOR[count], start = LETTERS.indexOf(tonic[0]), changed = {};
    accidentals(count).forEach(function (a) { changed[a[0]] = a[1]; });
    var out = [];
    for (var i = 0; i < 7; i++) { var l = LETTERS[(start + i) % 7]; out.push(l + (changed[l] || '')); }
    return out;
  }

  function chords(count) {
    var notes = scale(count);
    return ROMAN.map(function (roman, i) {
      var quality = roman === roman.toUpperCase() ? '' : roman.slice(-1) === '°' ? '°' : 'm';
      return { roman: roman, name: notes[i] + quality };
    });
  }

  // Natural minor: the same notes as the relative major, starting on its sixth note.
  function minorScale(count) { var s = scale(count); return s.slice(5).concat(s.slice(0, 5)); }

  function key(count) {
    var c = Number(count);
    if (!(c in MAJOR)) throw new Error('No key with ' + count + ' sharps/flats');
    return { count: c, major: MAJOR[c], minor: MINOR[c] + 'm', minorName: MINOR[c] + ' minor',
      majorName: MAJOR[c] + ' major', accidentals: accidentals(c), scale: scale(c),
      label: c === 0 ? 'no ♯ or ♭' : Math.abs(c) + (c > 0 ? ' ♯' : ' ♭') };
  }

  // Small, fast, seedable generator (mulberry32).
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
  // n keys from the pool, spread out: each key once before any repeats, no key twice in a row.
  function pick(pool, n, rand) {
    var out = [];
    while (out.length < n) {
      var round = shuffle(pool, rand);
      if (out.length && round.length > 1 && round[0] === out[out.length - 1]) round.push(round.shift());
      out = out.concat(round);
    }
    return out.slice(0, n);
  }

  function pool(level) {
    var max = (LEVELS[level] || LEVELS.core).max, out = [];
    for (var c = -max; c <= max; c++) out.push(c);
    return out;
  }

  var DEFAULTS = { level: 'core', activities: ['wheel', 'name', 'write'], clef: 'treble', count: 8, minor: true, tips: true, seed: 1 };

  // A key to use as a worked example: one the sheet doesn't ask about, preferably just outside the level
  // (with every key in play, the simplest one left over).
  function example(side, used, level) {
    var max = (LEVELS[level] || LEVELS.core).max, tries = [], n;
    if (max < 7) for (n = max + 1; n <= 7; n++) tries.push(n);
    for (n = 2; n <= Math.min(max, 7); n++) tries.push(n);
    var pickN = tries.filter(function (n) { return used.indexOf(side * n) < 0 && n >= 2; })[0] || Math.min(3, max) || 1;
    return side * pickN;
  }
  // Short questions about the circle itself, with answers, for under the wheel.
  function wheelQuestions(keys, rand) {
    var slot = function (c) { return WHEEL.indexOf(c); }; // only called for |c| <= 5
    var at = function (i) { var c = WHEEL[((i % 12) + 12) % 12]; return c === 6 ? 'F♯ / G♭' : MAJOR[c]; };
    var inner = keys.filter(function (c) { return Math.abs(c) <= 5; });
    var p = shuffle(inner, rand), q = [];
    var a = p[0], b = p[1 % p.length], c = p[2 % p.length], d = p[3 % p.length];
    q.push({ q: 'Which key sits opposite ' + MAJOR[a] + ' on the circle?', a: at(slot(a) + 6) });
    q.push({ q: 'Which two keys are next to ' + MAJOR[b] + '?', a: at(slot(b) - 1) + ' and ' + at(slot(b) + 1) });
    q.push({ q: 'How many ♯ or ♭ does ' + MAJOR[c] + ' major have?', a: key(c).label });
    q.push(rand() < 0.5 ? { q: 'What is the relative minor of ' + MAJOR[d] + ' major?', a: MINOR[d] + 'm' }
      : { q: 'What is the relative major of ' + MINOR[d] + ' minor?', a: MAJOR[d] });
    return q;
  }

  function normalize(s) {
    s = Object.assign({}, DEFAULTS, s || {});
    if (!LEVELS[s.level]) s.level = 'core';
    s.activities = (s.activities || []).filter(function (id) { return ACTIVITIES.some(function (a) { return a.id === id; }); });
    if (!s.activities.length) s.activities = DEFAULTS.activities.slice();
    if (['treble', 'bass', 'both'].indexOf(s.clef) < 0) s.clef = 'treble';
    s.count = Math.max(4, Math.min(12, Math.round(Number(s.count) || 8)));
    s.seed = Math.max(1, Math.floor(Number(s.seed) || 1));
    s.minor = s.minor !== false;
    s.tips = s.tips !== false;
    return s;
  }

  // A plan is plain data: one page per activity, each with its items and their answers.
  function plan(settings) {
    var s = normalize(settings), keys = pool(s.level);
    var pages = s.activities.map(function (id, p) {
      var rand = rng(s.seed * 7919 + p * 104729 + 17);
      var clefFor = function (i) { return s.clef === 'both' ? (i % 2 ? 'bass' : 'treble') : s.clef; };
      var meta = ACTIVITIES.filter(function (a) { return a.id === id; })[0];
      var page = { id: id, title: meta.title, items: [] };
      if (id === 'wheel') {
        var given = s.level === 'starter' ? [0, 1, -1] : s.level === 'core' ? [0] : [];
        page.instructions = 'Write each major key on the outside of the circle and its relative minor on the inside. ' +
          'Moving clockwise adds one ♯ (or takes away one ♭).';
        page.items = WHEEL.map(function (c, i) {
          var k = key(c), alt = c === 6 ? key(-6) : null;
          return { slot: i, count: c, given: given.indexOf(c) >= 0, major: k.major + (alt ? ' / ' + alt.major : ''),
            minor: k.minor + (alt ? ' / ' + alt.minor : ''), label: c === 6 ? '6 ♯ / 6 ♭' : k.label };
        });
        page.showCounts = s.level !== 'full';
        page.questions = wheelQuestions(keys, rand);
        page.tip = { title: 'How to build it', lines: [
          'Start at C, which has no ♯ or ♭. Count up five letter names to reach the next key clockwise: C D E F G.',
          'Counter-clockwise, count up four: C D E F. Each step that way adds one ♭.',
          'The relative minor (inside) is the 6th note of the major scale: three half steps below the major key.'] };
      } else if (id === 'name') {
        page.instructions = s.minor ? 'Name the major key and its relative minor for each key signature.'
          : 'Name the major key for each key signature.';
        page.items = pick(keys, s.count, rand).map(function (c, i) {
          var k = key(c); return { count: c, clef: clefFor(i), major: k.major, minor: k.minor };
        });
        var used = page.items.map(function (i) { return i.count; });
        var ex = [example(1, used, s.level), example(-1, used, s.level)].map(key);
        page.tip = { title: 'Two shortcuts', examples: [
          { count: ex[0].count, text: 'Sharps: the last sharp is note 7. Go up a half step: ' + ex[0].accidentals.slice(-1)[0] + ' → ' + ex[0].major + ' major.' },
          { count: ex[1].count, text: ex[1].count === -1 ? 'One flat is F major: learn this one by heart.'
            : 'Flats: the second-to-last flat names the key: ' + ex[1].accidentals.join(' ') + ' → ' + ex[1].major + ' major.' }],
          lines: s.minor ? ['Relative minor: count down three half steps (two letter names) from the major key.'] : [] };
      } else if (id === 'write') {
        page.instructions = 'Draw the key signature for each key on the staff. Sharps and flats go in their set order.';
        page.items = pick(keys, s.count, rand).map(function (c, i) {
          var k = key(c), asMinor = s.minor && rand() < 0.35;
          return { count: c, clef: clefFor(i), prompt: asMinor ? k.minorName : k.majorName, answer: k.accidentals.join(' ') || 'none', minorPrompt: asMinor };
        });
        page.tip = { title: 'The order never changes', order: true, lines: [
          'Sharps: F C G D A E B (Father Charles Goes Down And Ends Battle).',
          'Flats: the same letters backwards, B E A D G C F.'].concat(s.minor ? ['A minor key uses the signature of its relative major, three half steps up.'] : []) };
      } else if (id === 'scale') {
        page.instructions = 'Write the notes of each scale, low to high, ending on the starting note. Use every letter once.';
        page.items = pick(keys, Math.min(Math.max(s.count, 6), 8), rand).map(function (c) {
          var k = key(c), asMinor = s.minor && rand() < 0.35, notes = asMinor ? minorScale(c) : k.scale;
          return { count: c, minor: asMinor, prompt: asMinor ? k.minorName : k.majorName, notes: notes.concat(notes[0]),
            half: asMinor ? [2, 5] : [3, 7], signature: k.label };
        });
        page.tip = { title: 'Steps and half steps', lines: [
          'Major: whole, whole, half, whole, whole, whole, half. The half steps fall between notes 3–4 and 7–8.',
          s.minor ? 'Natural minor: the same notes as its relative major, starting on note 6. Half steps fall between 2–3 and 5–6.'
            : 'Every note of the scale takes the key signature’s ♯ or ♭.',
          'The ⌃ marks under the boxes show where the half steps go.'] };
      } else if (id === 'neighbors') {
        var near = keys.filter(function (c) { return Math.abs(c) <= 6; });
        page.instructions = 'Each slice is a key and its two neighbours on the circle. Fill in the empty boxes: major keys outside, their relative minors inside.';
        page.items = pick(near, Math.min(s.count, 6), rand).map(function (c) {
          return { count: c, outer: [MAJOR[c - 1], MAJOR[c], MAJOR[c + 1]], inner: [MINOR[c - 1] + 'm', MINOR[c] + 'm', MINOR[c + 1] + 'm'],
            roman: [['IV', 'I', 'V'], ['ii', 'vi', 'iii']] };
        });
        page.tip = { title: 'Why this matters', lines: [
          'These six chords are the main chords of the middle key: I, IV, V, ii, iii and vi.',
          'Most songs use only chords from one slice. Find the slice and you know the song’s chords.'] };
      } else if (id === 'facts') {
        page.instructions = 'Fill in the empty boxes. One box in each row is done for you.';
        var cols = ['major', 'count', 'accidentals', 'minor'];
        page.columns = ['Major key', '♯ or ♭', 'Which ones', 'Relative minor'];
        page.items = pick(keys, Math.min(s.count + 2, 12), rand).map(function (c) {
          var k = key(c), show = cols[Math.floor(rand() * (s.minor ? 4 : 3))];
          var cells = { major: k.major, count: k.label, accidentals: k.accidentals.join(' ') || 'none', minor: k.minor };
          return { count: c, cells: cols.map(function (col) { return { text: cells[col], given: col === show }; }) };
        });
        var exk = key(example(rand() < 0.5 ? 1 : -1, page.items.map(function (r) { return r.count; }), s.level));
        page.example = cols.map(function (col) {
          return { major: exk.major, count: exk.label, accidentals: exk.accidentals.join(' '), minor: exk.minor }[col];
        });
        if (!s.minor) { page.columns.pop(); page.example.pop(); page.items.forEach(function (r) { r.cells.pop(); }); }
        page.tip = { title: 'Work it out', lines: ['From the major key: count the ♯ or ♭ on the circle, list them in order, then count down three half steps for the minor.',
          'Given only the sharps or flats? Use the shortcuts: last sharp + a half step, or the second-to-last flat.'] };
      } else if (id === 'chords') {
        page.instructions = 'Write the chords for each key. Chord IV is the key one step counter-clockwise on the circle, ' +
          'chord V one step clockwise, and vi is the relative minor.';
        var which = s.level === 'starter' ? [0, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
        page.columns = ['Key'].concat(which.map(function (i) { return ROMAN[i]; }));
        page.qualities = which.map(function (i) { return QUALITY[i]; });
        page.items = pick(keys, Math.min(s.count, 10), rand).map(function (c) {
          var ch = chords(c);
          return { count: c, key: key(c).majorName, answers: which.map(function (i) { return ch[i].name; }) };
        });
        var exc = example(rand() < 0.5 ? 1 : -1, page.items.map(function (r) { return r.count; }), s.level), chx = chords(exc);
        page.example = { key: key(exc).majorName, answers: which.map(function (i) { return chx[i].name; }) };
        if (which.length > 4) page.instructions = 'Write the seven chords of each key. Build each one on a note of the scale; the row under the numbers says major, minor or diminished.';
        page.tip = { title: 'Build it from the scale', lines: [
          'Write the scale, then put a chord on each note. Upper-case numerals are major, lower-case are minor (m), ° is diminished.',
          'Check with the circle: IV is one step counter-clockwise, V one step clockwise, and vi is the relative minor.'] };
      }
      if (!s.tips) delete page.tip;
      return page;
    });
    return { settings: s, pages: pages };
  }

  return { MAJOR: MAJOR, MINOR: MINOR, WHEEL: WHEEL, LEVELS: LEVELS, ACTIVITIES: ACTIVITIES, DEFAULTS: DEFAULTS,
    QUALITY: QUALITY, accidentals: accidentals, scale: scale, minorScale: minorScale, chords: chords, key: key, rng: rng, pick: pick, pool: pool,
    normalize: normalize, plan: plan };
}));
