/* groove-sheet-core.js — the pure parts of the homework sheet builder (no DOM).
 *
 *  • Counting: the one place that decides "1 e & a" vs "1 &" vs "1". drums.js draws the count line
 *    from countLabels(); fake-book.js takes its syllables and grid positions from here too, so the
 *    drum lesson, the groove builder, the printed sheet and the fake book can't disagree.
 *  • Groove codec: a 16-step, 9-lane, 4-state grid packs into 36 bytes (+1 tempo byte) = 50 URL
 *    characters. That is what the sheet's QR code carries. Triplets and swing travel beside it
 *    (&split=, &swing=, &feel=), so a plain beat's link is the same as it always was.
 *  • Sheet store: sheets (one per student) of patterns, in localStorage, with JSON export/import.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../rhythm-engine.js'));
  else root.GrooveSheetCore = factory(root.RhythmEngine);
}(typeof self !== 'undefined' ? self : this, function (Rhythm) {
  'use strict';

  /* ------------------------------------------------------------ grid vocabulary */
  var STEPS = 16;
  // Order is part of the URL format (g1). Never reorder or insert; a new lane means a new "g2".
  var LANES = ['crash', 'ride', 'hat', 'ohat', 'snare', 'tomHi', 'tomMid', 'tomLo', 'kick'];
  var ALL_LANES = LANES.concat('pedal');         // the hi-hat foot came later, so a link carries it beside the code (&foot=)
  var STATES = '-xXg';                           // off, normal, accent, ghost
  var SYLLABLES = ['', 'e', '&', 'a'];           // after the beat number: 1 e & a
  var COUNT_MODES = ['auto', 'quarter', 'eighth', 'sixteenth'];

  /* ------------------------------------------------------------------- counting */
  function used(tracks, k) {
    for (var i = 0; i < ALL_LANES.length; i++) {
      var s = tracks[ALL_LANES[i]];
      if (s && s.charAt(k) && s.charAt(k) !== '-') return true;
    }
    return false;
  }

  /** The coarsest count grid that still lands a number or syllable on every note. */
  function resolutionFor(tracks, steps) {
    var n = steps || STEPS, eighth = false;
    for (var k = 0; k < n; k++) {
      if (!used(tracks || {}, k)) continue;
      if (k % 2 === 1) return 'sixteenth';
      if (k % 4 === 2) eighth = true;
    }
    return eighth ? 'eighth' : 'quarter';
  }

  function resolveMode(mode, tracks, steps) {
    return COUNT_MODES.indexOf(mode) > 0 ? mode : resolutionFor(tracks, steps);
  }

  /**
   * One entry per step: the label to print under it, or null where this count grid skips it.
   * Returns { mode (resolved), labels, isBeat } — the staff, the print card and the builder grid
   * all read this one array.
   */
  function countLabels(mode, tracks, opts) {
    opts = opts || {};
    var steps = opts.steps || STEPS, beats = opts.beats || 4;
    var resolved = resolveMode(mode, tracks, steps), labels = [], isBeat = [];
    if (opts.compound && mode === 'auto' && resolved === 'quarter') resolved = 'eighth';
    for (var k = 0; k < steps; k++) {
      if (opts.compound) {
        var sub = k % 6;
        isBeat.push(sub === 0);
        var syllable = [null, '+', '&', '+', 'a', '+'][sub];
        if (resolved === 'quarter' || (resolved === 'eighth' && sub % 2)) syllable = null;
        labels.push(sub === 0 ? String(Math.floor(k / 6) % beats + 1) : syllable);
        continue;
      }
      var rem = k % 4, show = resolved === 'sixteenth' || (resolved === 'eighth' && rem % 2 === 0) || rem === 0;
      isBeat.push(rem === 0);
      labels.push(!show ? null : rem === 0 ? String((Math.floor(k / 4) % beats) + 1) : SYLLABLES[rem]);
    }
    return { mode: resolved, labels: labels, isBeat: isBeat };
  }

  // What to say on each part of a beat that isn't in sixteenths. A dot is a part with no usual syllable.
  var TUPLET_COUNTS = {
    4: { 3: ['trip', 'let'], 6: ['trip', 'let', '&', 'trip', 'let'], 8: ['·', 'e', '·', '&', '·', 'a', '·'], 5: ['·', '·', '·', '·'], 7: ['·', '·', '·', '·', '·', '·'] },
    6: { 2: ['+'], 4: ['·', '+', '·'] }
  };
  /**
   * The count line for any rhythm: one entry per column of a RhythmEngine layout. Beats in sixteenths read as countLabels()
   * says; a beat the hands split differently is counted the hands' way (you can only count one at a time), or the kick's
   * way when only the kick plays there. 5/8 and 7/8 count their eighth notes straight through.
   */
  function countLine(L, mode) {
    var six = !L.odd && L.beats[0].size === 6, plain = {}, n = 0, labels = [], isBeat = [], tracks = {};
    function played(lane, b, g) { return /[^-]/.test((L.tracks[lane] || '').slice(b.first[g], b.first[g] + b[g])); }
    // Which hits decide how fine the count is: those in ordinary sixteenth-note beats, laid out in sixteenths.
    Object.keys(L.tracks).forEach(function (lane) {
      var g = Rhythm.groupOf(lane);
      tracks[lane] = L.beats.map(function (b) { return b[g] === b.size ? L.tracks[lane].slice(b.first[g], b.first[g] + b.size) : '-'.repeat(b.size); }).join('');
    });
    var steps = L.ticks / (Rhythm.PPQ / 4);
    var base = countLabels(mode, tracks, { steps: steps, beats: L.perBar, compound: six });
    if (L.odd && mode === 'auto' && base.mode === 'quarter') base.mode = 'eighth';
    L.beats.forEach(function (b) {
      if (!b.inBar) n = 0;
      var g = b.hands !== b.size || !Object.keys(L.tracks).some(function (lane) { return Rhythm.groupOf(lane) === 'feet' && played(lane, b, 'feet'); }) ||
        Object.keys(L.tracks).some(function (lane) { return Rhythm.groupOf(lane) === 'hands' && played(lane, b, 'hands'); }) ? 'hands' : 'feet';
      var own = TUPLET_COUNTS[b.size][b[g]], number = L.odd ? n + 1 : b.inBar + 1;
      for (var k = 0; k < b[g]; k++) {
        var label;
        if (!k) label = String(number);
        else if (own) label = base.mode === 'quarter' && mode !== 'auto' ? null : own[k - 1];
        else if (L.odd) label = k % 2 ? (base.mode === 'sixteenth' ? '&' : null) : base.mode === 'quarter' ? null : String(number + k / 2);
        else label = base.labels[b.t / (Rhythm.PPQ / 4) + k];
        plain[b.t + k * b.ticks / b[g]] = label;
      }
      n += b.size / 2;
    });
    L.cols.forEach(function (c) { labels.push(plain[c.t] === undefined ? null : plain[c.t]); isBeat.push(c.t === L.beats[c.beat].t); });
    return { mode: base.mode, labels: labels, isBeat: isBeat };
  }

  /** Beat positions (in quarter notes) a count grid covers, or null for "every sixteenth". Used by fake-book.js. */
  function gridPositions(mode, beats) {
    var i, out = [];
    if (mode === 'quarter') { for (i = 0; i < beats; i++) out.push(i); return out; }
    if (mode === 'eighth') { for (i = 0; i < beats * 2; i++) out.push(i / 2); return out; }
    return null;
  }

  var MODE_NAMES = { auto: 'Auto', quarter: 'Quarter', eighth: 'Eighth', sixteenth: 'Sixteenth' };
  var MODE_SAMPLE = { quarter: '1 2 3 4', eighth: '1 & 2 & 3 & 4 &', sixteenth: '1 e & a 2 e & a …' };

  /* -------------------------------------------------------------------- tracks */
  function knownMeter(meter) { return Object.prototype.hasOwnProperty.call(Rhythm.METERS, meter); }
  function stepsFor(meter) { return knownMeter(meter) ? Rhythm.cellCount(meter) : STEPS; }
  function cellsFor(lane, meter, splits) { return Rhythm.cellCount(knownMeter(meter) ? meter : '4/4', splits, Rhythm.groupOf(lane)); }

  function cleanTracks(tracks, meter, splits) {
    var out = {};
    ALL_LANES.forEach(function (lane) {
      var s = String((tracks && tracks[lane]) || ''), t = '';
      for (var k = 0; k < cellsFor(lane, meter, splits); k++) { var ch = s.charAt(k); t += STATES.indexOf(ch) > 0 ? ch : '-'; }
      if (/[^-]/.test(t)) out[lane] = t;
    });
    return out;
  }

  function sameTracks(a, b) {
    var x = cleanTracks(a), y = cleanTracks(b);
    return ALL_LANES.every(function (l) { return (x[l] || '') === (y[l] || ''); });
  }

  /* ---------------------------------------------------------------- URL codec */
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function b64encode(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0), left = bytes.length - i;
      out += B64.charAt(n >> 18 & 63) + B64.charAt(n >> 12 & 63) + (left > 1 ? B64.charAt(n >> 6 & 63) : '') + (left > 2 ? B64.charAt(n & 63) : '');
    }
    return out;
  }
  function b64decode(str) {
    var bytes = [], acc = 0, bits = 0;
    for (var i = 0; i < str.length; i++) {
      var v = B64.indexOf(str.charAt(i));
      if (v < 0) return null;
      acc = (acc << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; bytes.push((acc >> bits) & 255); acc &= (1 << bits) - 1; }
    }
    return bytes;
  }

  function clampTempo(t) { t = Math.round(+t); return isFinite(t) ? Math.max(40, Math.min(240, t)) : 100; }

  /** tracks + tempo -> 50 URL-safe characters for a bar of 4/4. */
  function encodeGroove(tracks, tempo, meter, splits) {
    var t = cleanTracks(tracks, meter, splits), bytes = [], cur = 0, n = 0;
    LANES.forEach(function (lane) {
      for (var k = 0; k < cellsFor(lane, meter, splits); k++) {
        cur = (cur << 2) | Math.max(0, STATES.indexOf((t[lane] || '').charAt(k)));
        if (++n === 4) { bytes.push(cur); cur = 0; n = 0; }
      }
    });
    if (n) bytes.push(cur << 2 * (4 - n));
    bytes.push(clampTempo(tempo));
    return b64encode(bytes);
  }

  function decodeGroove(code, meter, splits) {
    var bytes = b64decode(String(code || '')), cells = 0;
    LANES.forEach(function (lane) { cells += cellsFor(lane, meter, splits); });
    var need = Math.ceil(cells / 4) + 1;
    if (!bytes || bytes.length !== need) return null;
    var tracks = {}, i = 0;
    LANES.forEach(function (lane) {
      var s = '';
      for (var k = 0; k < cellsFor(lane, meter, splits); k++, i++) s += STATES.charAt((bytes[i >> 2] >> (6 - 2 * (i & 3))) & 3);
      if (/[^-]/.test(s)) tracks[lane] = s;
    });
    return { tracks: tracks, tempo: clampTempo(bytes[need - 1]) };
  }

  /** How a beat is played, beyond its notes. Only what isn't plain is kept, so an ordinary beat has none of these keys. */
  function cleanTiming(src, meter) {
    var out = {}, splits = Rhythm.cleanSplits(src.splits, meter), swing = src.swing === true ? (src.swingStrength == null ? 100 : src.swingStrength) : Number(src.swing);
    if (Object.keys(splits).length) out.splits = splits;
    if (swing > 0 && !/\/8$/.test(meter)) { out.swing = Math.min(150, Math.round(swing)); if (src.swingUnit === 'sixteenth') out.swingUnit = 'sixteenth'; }
    if (src.feel && src.feel !== 'exact' && Object.prototype.hasOwnProperty.call(Rhythm.FEELS, src.feel)) out.feel = src.feel;
    return out;
  }

  /** What is printed around the notes: hands, feet, grace notes, dynamics, held notes and buzz strokes. Only what fits the bar is kept. */
  function cleanMarks(src, meter, splits, tracks) {
    var out = {}, cells = { sticking: cellsFor('snare', meter, splits), footing: cellsFor('kick', meter, splits) };
    Object.keys(cells).forEach(function (k) { if (typeof src[k] === 'string' && src[k].length <= cells[k] && /^[RL-]*[RL][RL-]*$/.test(src[k])) out[k] = src[k]; });
    var grace = {}, stick = {};
    Object.keys(src.grace && typeof src.grace === 'object' ? src.grace : {}).forEach(function (k) {
      if (!/^\d{1,3}$/.test(k) || +k >= cells.sticking || (src.grace[k] !== 1 && src.grace[k] !== 2)) return;
      grace[k] = src.grace[k];
      var hand = src.graceStick && src.graceStick[k];
      if (typeof hand === 'string' && /^[rl]{1,2}$/.test(hand)) stick[k] = hand;
    });
    if (Object.keys(grace).length) { out.grace = grace; if (Object.keys(stick).length) out.graceStick = stick; }
    if (typeof src.dynamics === 'string' && src.dynamics.length <= 80 && Rhythm.dynamicsOf(src)) out.dynamics = src.dynamics;
    if (typeof src.notes === 'string' && src.notes.length <= 80 && Rhythm.heldNotes({ meter: meter, splits: splits, tracks: tracks, notes: src.notes })) out.notes = src.notes;
    if (src.buzz === true) out.buzz = true;
    return out;
  }

  var HASH_KEY = 'g1';
  function hashFor(pattern) {
    var meter = pattern.meter || '4/4', timing = cleanTiming(pattern, meter), sizes = Rhythm.sizesOf(meter), splits = timing.splits;
    var foot = cleanTracks({ pedal: (pattern.tracks || {}).pedal }, meter, splits).pedal;
    return '#' + HASH_KEY + '=' + encodeGroove(pattern.tracks, pattern.tempo, meter, splits) + (meter !== '4/4' ? '&meter=' + meter : '') +
      (splits ? '&split=' + Rhythm.GROUPS.map(function (g) { return (splits[g] || sizes).join(''); }).join('.') : '') +
      (timing.swing ? '&swing=' + timing.swing + (timing.swingUnit ? 's' : '') : '') + (timing.feel ? '&feel=' + timing.feel : '') +
      (foot ? '&foot=' + foot : '');
  }
  function parseHash(hash) {
    hash = String(hash || '');
    var m = /[#&]g1=([A-Za-z0-9_-]+)/.exec(hash), match = /[&]meter=(\d+\/\d+)(?:&|$)/.exec(hash), meter = match && knownMeter(match[1]) ? match[1] : null;
    var split = /&split=(\d+)\.(\d+)(?:&|$)/.exec(hash), swing = /&swing=(\d+)(s?)(?:&|$)/.exec(hash), feel = /&feel=([a-z]+)(?:&|$)/.exec(hash);
    var timing = cleanTiming({ splits: split && { hands: split[1].split('').map(Number), feet: split[2].split('').map(Number) },
      swing: swing ? +swing[1] : 0, swingUnit: swing && swing[2] ? 'sixteenth' : '', feel: feel && feel[1] }, meter || '4/4');
    var result = m && decodeGroove(m[1], meter, timing.splits);
    if (result && meter) result.meter = meter;
    var foot = /&foot=([-xXg]{1,96})(?:&|$)/.exec(hash);
    if (result && foot) Object.assign(result.tracks, cleanTracks({ pedal: foot[1] }, meter || '4/4', timing.splits));
    return result ? Object.assign(result, timing) : null;
  }

  /* --------------------------------------------------------------------- ladder */
  var DEFAULT_LADDER = [60, 80, 100];
  function parseLadder(text) {
    var nums = String(text == null ? '' : text).split(/[^0-9]+/).map(Number).filter(function (n) { return n >= 30 && n <= 260; });
    return nums.length ? nums.slice(0, 5) : DEFAULT_LADDER.slice();
  }

  /* ---------------------------------------------------------------------- store */
  var STORE_KEY = 'classroomos:groove-sheets:v1';
  var uid = function () { return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); };
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function str(v, max) { return String(v == null ? '' : v).slice(0, max); }

  function makePattern(src) {
    src = src || {};
    var meter = knownMeter(src.meter) ? src.meter : '4/4', timing = cleanTiming(src, meter), tracks = cleanTracks(src.tracks, meter, timing.splits);
    return Object.assign({
      id: str(src.id, 24) || uid(),
      title: str(src.title, 60) || 'Groove',
      note: str(src.note, 130),
      tempo: clampTempo(src.tempo == null ? 100 : src.tempo),
      meter: meter,
      tracks: tracks,
      count: COUNT_MODES.indexOf(src.count) >= 0 ? src.count : 'auto',
      ladder: Array.isArray(src.ladder) ? parseLadder(src.ladder.join(' ')) : DEFAULT_LADDER.slice()
    }, timing, cleanMarks(src, meter, timing.splits, tracks));
  }
  function makeSheet(src) {
    src = src || {};
    return {
      id: str(src.id, 24) || uid(),
      student: str(src.student, 60),
      assigned: /^\d{4}-\d{2}-\d{2}$/.test(src.assigned) ? src.assigned : today(),
      due: /^\d{4}-\d{2}-\d{2}$/.test(src.due) ? src.due : '',
      perPage: +src.perPage === 2 ? 2 : 3,
      patterns: (Array.isArray(src.patterns) ? src.patterns : []).slice(0, 60).map(makePattern)
    };
  }

  function createStore(storage) {
    var state, persistent = true;
    function read() {
      try { var raw = storage && storage.getItem(STORE_KEY); if (raw) return JSON.parse(raw); } catch (e) { persistent = false; }
      return null;
    }
    function normalize(s) {
      var sheets = (s && Array.isArray(s.sheets) ? s.sheets : []).slice(0, 80).map(makeSheet);
      if (!sheets.length) sheets = [makeSheet({})];
      var cur = sheets.some(function (x) { return x.id === (s && s.current); }) ? s.current : sheets[0].id;
      return { v: 1, sheets: sheets, current: cur, siteUrl: str(s && s.siteUrl, 200) };
    }
    state = normalize(read());

    var api = {
      get state() { return state; },
      get persistent() { return persistent; },
      save: function () {
        try { storage.setItem(STORE_KEY, JSON.stringify(state)); persistent = true; } catch (e) { persistent = false; }
        return persistent;
      },
      reload: function () { state = normalize(read()); },
      sheet: function (id) { return state.sheets.filter(function (s) { return s.id === (id || state.current); })[0]; },
      select: function (id) { if (api.sheet(id)) { state.current = id; api.save(); } },
      newSheet: function (student) { var s = makeSheet({ student: student }); state.sheets.push(s); state.current = s.id; api.save(); return s; },
      duplicateSheet: function (id) {
        var src = api.sheet(id), s = makeSheet(JSON.parse(JSON.stringify(src)));
        s.id = uid(); s.student = ''; s.patterns.forEach(function (p) { p.id = uid(); });
        state.sheets.push(s); state.current = s.id; api.save(); return s;
      },
      deleteSheet: function (id) {
        state.sheets = state.sheets.filter(function (s) { return s.id !== id; });
        if (!state.sheets.length) state.sheets.push(makeSheet({}));
        if (!api.sheet(state.current)) state.current = state.sheets[0].id;
        api.save();
      },
      updateSheet: function (patch) {
        var s = api.sheet(), merged = makeSheet(Object.assign({}, s, patch, { patterns: s.patterns }));
        Object.assign(s, { student: merged.student, assigned: merged.assigned, due: merged.due, perPage: merged.perPage });
        api.save();
      },
      addPattern: function (src, sheetId) {
        var s = api.sheet(sheetId), p = makePattern(src);
        if (!src || !src.title) p.title = 'Groove ' + (s.patterns.length + 1);
        s.patterns.push(p); api.save(); return p;
      },
      updatePattern: function (id, patch) {
        var s = api.sheet(), i = s.patterns.map(function (p) { return p.id; }).indexOf(id);
        if (i < 0) return null;
        s.patterns[i] = makePattern(Object.assign({}, s.patterns[i], patch));
        api.save(); return s.patterns[i];
      },
      movePattern: function (id, delta) {
        var ps = api.sheet().patterns, i = ps.map(function (p) { return p.id; }).indexOf(id), j = i + delta;
        if (i < 0 || j < 0 || j >= ps.length) return false;
        var t = ps[i]; ps[i] = ps[j]; ps[j] = t; api.save(); return true;
      },
      duplicatePattern: function (id) {
        var ps = api.sheet().patterns, i = ps.map(function (p) { return p.id; }).indexOf(id);
        if (i < 0) return null;
        var c = makePattern(JSON.parse(JSON.stringify(ps[i]))); c.id = uid(); c.title = str(c.title + ' (copy)', 60);
        ps.splice(i + 1, 0, c); api.save(); return c;
      },
      deletePattern: function (id) {
        var s = api.sheet(); s.patterns = s.patterns.filter(function (p) { return p.id !== id; }); api.save();
      },
      setSiteUrl: function (u) { state.siteUrl = str(u, 200); api.save(); },
      exportJSON: function (all) {
        return JSON.stringify({ kind: 'classroomos-groove-sheets', v: 1, sheets: all === false ? [api.sheet()] : state.sheets }, null, 2);
      },
      /** Merges imported sheets in as new sheets (fresh ids). Returns how many came in, or throws a readable error. */
      importJSON: function (text) {
        var data;
        try { data = JSON.parse(text); } catch (e) { throw new Error('That file is not valid JSON.'); }
        if (!data || data.kind !== 'classroomos-groove-sheets' || !Array.isArray(data.sheets)) throw new Error('That file is not a groove-sheet export.');
        var fresh = data.sheets.slice(0, 80).map(function (s) {
          var c = makeSheet(s); c.id = uid(); c.patterns.forEach(function (p) { p.id = uid(); }); return c;
        });
        if (!fresh.length) throw new Error('That export has no sheets in it.');
        // An untouched blank starter sheet is replaced rather than left as clutter.
        if (state.sheets.length === 1 && !state.sheets[0].patterns.length && !state.sheets[0].student) state.sheets = [];
        state.sheets = state.sheets.concat(fresh); state.current = fresh[0].id; api.save();
        return fresh.length;
      }
    };
    return api;
  }

  return {
    stepsFor: stepsFor, STEPS: STEPS, LANES: LANES, ALL_LANES: ALL_LANES, STATES: STATES, SYLLABLES: SYLLABLES, COUNT_MODES: COUNT_MODES, MODE_NAMES: MODE_NAMES, MODE_SAMPLE: MODE_SAMPLE,
    resolutionFor: resolutionFor, resolveMode: resolveMode, countLabels: countLabels, countLine: countLine, gridPositions: gridPositions,
    cleanTracks: cleanTracks, cleanTiming: cleanTiming, sameTracks: sameTracks,
    encodeGroove: encodeGroove, decodeGroove: decodeGroove, hashFor: hashFor, parseHash: parseHash,
    DEFAULT_LADDER: DEFAULT_LADDER, parseLadder: parseLadder,
    makePattern: makePattern, makeSheet: makeSheet, createStore: createStore, STORE_KEY: STORE_KEY
  };
}));
