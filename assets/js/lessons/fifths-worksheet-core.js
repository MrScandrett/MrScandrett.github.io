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
    { id: 'facts', title: 'Key facts', short: 'Key facts' },
    { id: 'chords', title: 'Chords in the key', short: 'Chords' }
  ];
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

  var DEFAULTS = { level: 'core', activities: ['wheel', 'name', 'write'], clef: 'treble', count: 8, minor: true, seed: 1 };

  function normalize(s) {
    s = Object.assign({}, DEFAULTS, s || {});
    if (!LEVELS[s.level]) s.level = 'core';
    s.activities = (s.activities || []).filter(function (id) { return ACTIVITIES.some(function (a) { return a.id === id; }); });
    if (!s.activities.length) s.activities = DEFAULTS.activities.slice();
    if (['treble', 'bass', 'both'].indexOf(s.clef) < 0) s.clef = 'treble';
    s.count = Math.max(4, Math.min(12, Math.round(Number(s.count) || 8)));
    s.seed = Math.max(1, Math.floor(Number(s.seed) || 1));
    s.minor = s.minor !== false;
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
      } else if (id === 'name') {
        page.instructions = s.minor ? 'Name the major key and its relative minor for each key signature.'
          : 'Name the major key for each key signature.';
        page.items = pick(keys, s.count, rand).map(function (c, i) {
          var k = key(c); return { count: c, clef: clefFor(i), major: k.major, minor: k.minor };
        });
      } else if (id === 'write') {
        page.instructions = 'Draw the key signature for each key on the staff. Sharps and flats go in their set order.';
        page.items = pick(keys, s.count, rand).map(function (c, i) {
          var k = key(c), asMinor = s.minor && rand() < 0.35;
          return { count: c, clef: clefFor(i), prompt: asMinor ? k.minorName : k.majorName, answer: k.accidentals.join(' ') || 'none' };
        });
      } else if (id === 'facts') {
        page.instructions = 'Fill in the empty boxes. One box in each row is done for you.';
        var cols = ['major', 'count', 'accidentals', 'minor'];
        page.columns = ['Major key', '♯ or ♭', 'Which ones', 'Relative minor'];
        page.items = pick(keys, Math.min(s.count + 2, 12), rand).map(function (c) {
          var k = key(c), show = cols[Math.floor(rand() * (s.minor ? 4 : 3))];
          var cells = { major: k.major, count: k.label, accidentals: k.accidentals.join(' ') || 'none', minor: k.minor };
          return { count: c, cells: cols.map(function (col) { return { text: cells[col], given: col === show }; }) };
        });
        if (!s.minor) { page.columns.pop(); page.items.forEach(function (r) { r.cells.pop(); }); }
      } else if (id === 'chords') {
        page.instructions = 'Write the chords for each key. Chord IV is the key one step counter-clockwise on the circle, ' +
          'chord V one step clockwise, and vi is the relative minor.';
        page.columns = ['Key', 'I', 'IV', 'V', 'vi'];
        page.items = pick(keys, Math.min(s.count, 10), rand).map(function (c) {
          var ch = chords(c);
          return { count: c, key: key(c).majorName, answers: [ch[0].name, ch[3].name, ch[4].name, ch[5].name] };
        });
      }
      return page;
    });
    return { settings: s, pages: pages };
  }

  return { MAJOR: MAJOR, MINOR: MINOR, WHEEL: WHEEL, LEVELS: LEVELS, ACTIVITIES: ACTIVITIES, DEFAULTS: DEFAULTS,
    accidentals: accidentals, scale: scale, chords: chords, key: key, rng: rng, pick: pick, pool: pool,
    normalize: normalize, plan: plan };
}));
