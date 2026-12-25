/* drum-workspace-core.js: the rules behind the drum workspace's settings (no DOM, no audio).
 *
 *  • One plain object (DEFAULTS) holds the beat and every setting. drums.js plays it, drum-workspace.js
 *    draws the controls, and undo, presets, reset, autosave and saved beats all work on the same object.
 *  • BEAT keys are the music itself. SETTINGS keys are how it is heard and shown. A preset or
 *    "Reset settings" never touches the beat; "Clear the beat" never touches the settings.
 *  • History needs no hook in a control: commit(state) compares it with last time and names what moved,
 *    so a new control is undoable as soon as its key is in DEFAULTS and NAMES.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./groove-sheet-core.js'), require('../rhythm-engine.js'));
  else root.DrumWorkspaceCore = factory(root.GrooveSheetCore, root.RhythmEngine);
}(typeof self !== 'undefined' ? self : this, function (Groove, Rhythm) {
  'use strict';

  var METERS = ['2/4', '3/4', '4/4', '5/4', '6/8', '9/8', '12/8', '5/8', '7/8'];
  var TEMPO = [50, 180];
  var DEFAULTS = {
    name: '', meter: '4/4', tempo: 100, swing: false, swingAmount: 65, swingUnit: 'eighth', feel: 'exact', splits: {},
    tracks: { hat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-------' },
    click: false, countIn: false, volume: 70, size: 'normal', count: 'auto', allDrums: false,
    sound: { kit: 'studio', lanes: {} }
  };
  var BEAT = ['name', 'meter', 'tempo', 'swing', 'swingAmount', 'swingUnit', 'feel', 'splits', 'tracks'];
  var SETTINGS = Object.keys(DEFAULTS).filter(function (k) { return BEAT.indexOf(k) < 0; });
  // What undo calls each one.
  var NAMES = {
    name: 'Beat name', meter: 'Time signature', tempo: 'Speed', swing: 'Swing', swingAmount: 'Swing amount', swingUnit: 'Swing notes', feel: 'Feel',
    splits: 'Beat parts', tracks: 'Beat',
    click: 'Click track', countIn: 'Count-in', volume: 'Volume', size: 'Notation size', count: 'Count line',
    allDrums: 'Drums shown', sound: 'Drum sounds'
  };
  var LANE_NAMES = { crash: 'Crash', ride: 'Ride', hat: 'Hi-hat', ohat: 'Open hat', snare: 'Snare', tomHi: 'High tom', tomMid: 'Mid tom', tomLo: 'Floor tom', kick: 'Kick', pedal: 'Hi-hat foot' };

  function copy(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  // Key order never matters: a beat drawn snare-first is the same beat.
  function stable(v) {
    if (!v || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stable).join() + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join() + '}';
  }
  function same(a, b) { return stable(a) === stable(b); }
  function pick(state, keys) { var out = {}; keys.forEach(function (k) { if (state[k] !== undefined) out[k] = copy(state[k]); }); return out; }
  function isMap(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  /* ---------------------------------------------------------------- cleaning
     Everything read back from storage goes through here, so a half-written or older save can't break the page. */
  function number(v, lo, hi, fallback) { return typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : fallback; }
  function cleanSound(raw) {
    var out = { kit: isMap(raw) && /^[a-z]{1,20}$/i.test(raw.kit) ? raw.kit : DEFAULTS.sound.kit, lanes: {} };
    if (!isMap(raw) || !isMap(raw.lanes)) return out;
    Object.keys(raw.lanes).filter(function (id) { return LANE_NAMES[id] && isMap(raw.lanes[id]); }).forEach(function (id) {
      var lane = {};
      Object.keys(raw.lanes[id]).forEach(function (k) {
        var v = raw.lanes[id][k];
        if (k === 'sample' ? /^[a-z]{1,20}$/i.test(v) : /^(tune|decay|tone|drive|level|pan)$/.test(k) && typeof v === 'number' && isFinite(v)) lane[k] = v;
      });
      out.lanes[id] = lane;
    });
    return out;
  }
  function clean(raw) {
    raw = isMap(raw) ? raw : {};
    var meter = METERS.indexOf(raw.meter) >= 0 ? raw.meter : DEFAULTS.meter, out = {};
    out.name = typeof raw.name === 'string' ? raw.name.slice(0, 60) : '';
    out.meter = meter;
    out.tempo = number(raw.tempo, TEMPO[0], TEMPO[1], DEFAULTS.tempo);
    out.swing = raw.swing === true;
    out.swingAmount = number(raw.swingAmount, 0, 150, DEFAULTS.swingAmount);
    out.swingUnit = raw.swingUnit === 'sixteenth' ? 'sixteenth' : 'eighth';
    out.feel = Object.prototype.hasOwnProperty.call(Rhythm.FEELS, raw.feel) ? raw.feel : DEFAULTS.feel;
    out.splits = Rhythm.cleanSplits(raw.splits, meter);
    out.tracks = isMap(raw.tracks) ? Groove.cleanTracks(raw.tracks, meter, out.splits) : Groove.cleanTracks(DEFAULTS.tracks, meter);
    ['click', 'countIn', 'allDrums'].forEach(function (k) { out[k] = raw[k] === true; });
    out.volume = number(raw.volume, 0, 100, DEFAULTS.volume);
    out.size = raw.size === 'large' ? 'large' : 'normal';
    out.count = Groove.COUNT_MODES.indexOf(raw.count) >= 0 ? raw.count : DEFAULTS.count;
    out.sound = cleanSound(raw.sound);
    return out;
  }

  /* ----------------------------------------------------------------- presets
     Settings only. Each one sets every key in PRESET_KEYS, so switching leaves nothing behind. */
  var PRESET_KEYS = ['click', 'countIn', 'size', 'count', 'allDrums', 'sound'];
  function kit(id) { return { kit: id, lanes: {} }; }
  var PRESETS = {
    standard: { label: 'Standard', about: 'The studio kit, with nothing extra switched on.', set: {} },
    beginner: { label: 'Beginner', about: 'A count-in, a click to follow, big notation, and every “&” counted.', set: { click: true, countIn: true, size: 'large', count: 'eighth' } },
    machine: { label: 'Drum machine', about: 'Deep electronic sounds, with every drum row open.', set: { sound: kit('electronic'), allDrums: true } },
    brushes: { label: 'Brushes', about: 'A soft brushed kit for quiet songs. Try it with Swing.', set: { sound: kit('brush') } }
  };
  function presetSettings(id) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, id)) return null;
    return Object.assign(pick(DEFAULTS, PRESET_KEYS), copy(PRESETS[id].set));
  }
  /** The preset the settings match right now, or null for the student's own mix. A kit's untouched lanes count as no change:
      `plain(sound)` drops them (the page knows each kit's starting sounds; this file doesn't). */
  function presetOf(state, plain) {
    plain = plain || copy;
    return Object.keys(PRESETS).filter(function (id) {
      var want = presetSettings(id);
      return PRESET_KEYS.every(function (k) { return k === 'sound' ? same(plain(state.sound), want.sound) : same(state[k], want[k]); });
    })[0] || null;
  }

  /* ------------------------------------------------------------------- reset */
  function resetSettings() { return pick(DEFAULTS, SETTINGS); }
  function clearBeat() { return { name: '', tracks: {} }; }
  function startOver() { return copy(DEFAULTS); }
  /** How many settings differ from the starting ones, for the Reset button's label. */
  function changedSettings(state, plain) {
    plain = plain || copy;
    return SETTINGS.filter(function (k) { return !same(k === 'sound' ? plain(state[k]) : state[k], DEFAULTS[k]); });
  }

  /* ------------------------------------------------------------------ naming */
  function whichHit(before, after) {
    var L = Rhythm.layout({ meter: after.meter, splits: after.splits, tracks: {} }), hits = [];
    Object.keys(LANE_NAMES).forEach(function (lane) {
      L.cells[Rhythm.groupOf(lane)].forEach(function (cell, k) {
        var a = (before.tracks[lane] || '').charAt(k) || '-', b = (after.tracks[lane] || '').charAt(k) || '-';
        if (a !== b) hits.push({ lane: lane, cell: cell, off: b === '-' });
      });
    });
    if (hits.length !== 1) return '';
    var h = hits[0], g = Rhythm.groupOf(h.lane), beat = L.beats[h.cell.beat], only = {};
    only[g] = after.splits[g];
    // Counted the way its own limb is split, so a kick under triplets is still "on 2 &".
    var own = Rhythm.layout({ meter: after.meter, splits: { hands: only[g], feet: only[g] }, tracks: {} }), line = Groove.countLine(own, 'sixteenth');
    var label = line.labels[Rhythm.indexAt(own.cols, h.cell.t)];
    var where = !h.cell.sub ? L.odd ? label : String(beat.inBar + 1) : L.odd ? label : beat.inBar + 1 + ' ' + label;
    if (label === '·' || (L.odd && label === '&')) where = beat.inBar + 1 + ', part ' + (h.cell.sub + 1);
    return LANE_NAMES[h.lane] + (h.off ? ' off' : '') + ' on ' + where;
  }
  function describe(before, after) {
    var moved = Object.keys(DEFAULTS).filter(function (k) { return !same(before[k], after[k]); });
    if (!moved.length) return '';
    if (moved.length === 1 && moved[0] === 'tracks') return whichHit(before, after) || NAMES.tracks;
    // Changing the time signature trims the beat and drops its name; that is one change to the student.
    if (moved.indexOf('meter') >= 0) return NAMES.meter;
    if (moved.indexOf('splits') >= 0 && moved.every(function (k) { return k === 'splits' || k === 'tracks'; })) return NAMES.splits;
    var seen = moved.filter(function (k) { return k !== 'name'; });
    var names = (seen.length ? seen : moved).map(function (k) { return NAMES[k]; });
    return names.length > 2 ? names[0] + ' and ' + (names.length - 1) + ' more' : names.join(' and ');
  }

  /* ------------------------------------------------------------ undo and redo
     A list of whole states and a position in it. A state is a few hundred bytes, so nothing cleverer is needed. */
  function createHistory(first, opts) {
    opts = opts || {};
    var limit = opts.limit || 80, clock = opts.clock || Date.now, together = opts.together || 900, last = 0;
    var saved = opts.saved, list = [{ label: '', state: clean(first) }], at = 0;
    if (isMap(saved) && Array.isArray(saved.list) && saved.list.length) {
      list = saved.list.filter(function (e) { return isMap(e) && isMap(e.state); })
        .map(function (e) { return { label: String(e.label || '').slice(0, 80), state: clean(e.state) }; }).slice(-limit);
      at = number(saved.at, 0, list.length - 1, list.length - 1);
      if (!list.length) { list = [{ label: '', state: clean(first) }]; at = 0; }
    }
    function current() { return copy(list[at].state); }
    /** Records what changed since last time and returns its name, or '' when nothing did. A dragged slider is one step, not fifty. */
    function commit(state, label) {
      var next = clean(state), now = clock(), before = list[at].state;
      if (same(before, next)) return '';
      var moved = Object.keys(DEFAULTS).filter(function (k) { return !same(before[k], next[k]); });
      var slider = !label && moved.length === 1 && (typeof next[moved[0]] === 'number' || moved[0] === 'sound') ? moved[0] : null;
      var top = list[at];
      if (slider && at === list.length - 1 && top.slider === slider && now - last < together) {
        top.state = next; last = now;
        if (at && same(list[at - 1].state, next)) { list.pop(); at--; }     // dragged back to where it started
        return top.label;
      }
      list = list.slice(0, at + 1);
      list.push({ label: label || describe(before, next), state: next, slider: slider });
      if (list.length > limit) list.shift();
      at = list.length - 1; last = now;
      return list[at].label;
    }
    function step(by) {
      if (!list[at + by]) return null;
      var label = by < 0 ? list[at].label : list[at + 1].label;
      at += by; last = 0;
      return { label: label, state: current() };
    }
    return {
      commit: commit, current: current,
      undo: function () { return step(-1); }, redo: function () { return step(1); },
      undoLabel: function () { return at > 0 ? list[at].label : ''; },
      redoLabel: function () { return list[at + 1] ? list[at + 1].label : ''; },
      /** The part worth keeping between visits, newest steps first in line. */
      save: function (keep) {
        var from = Math.max(0, Math.min(at, list.length - (keep || 25)));
        return { at: at - from, list: list.slice(from, from + (keep || 25)).map(function (e) { return { label: e.label, state: e.state }; }) };
      }
    };
  }

  /* -------------------------------------------------------------- saved beats */
  var MAX_SAVED = 40, SAVED_KEYS = BEAT.concat('sound');
  function cleanSaved(list) {
    return (Array.isArray(list) ? list : []).filter(function (b) { return isMap(b) && typeof b.id === 'string' && typeof b.name === 'string' && b.name.trim() && isMap(b.state); })
      .slice(0, MAX_SAVED).map(function (b) { return { id: b.id.slice(0, 24), name: b.name.trim().slice(0, 60), state: pick(clean(b.state), SAVED_KEYS) }; });
  }
  /** Newest first. Saving under a name already used replaces that beat. Null when the list is full. */
  function saveBeat(list, state, name, id) {
    name = String(name || '').trim().slice(0, 60);
    if (!name) return null;
    var old = list.filter(function (b) { return b.name.toLowerCase() === name.toLowerCase(); })[0];
    var rest = list.filter(function (b) { return b !== old; });
    if (rest.length >= MAX_SAVED) return null;
    var kept = pick(clean(state), SAVED_KEYS);
    kept.name = name;
    return { replaced: !!old, list: [{ id: old ? old.id : String(id), name: name, state: kept }].concat(rest) };
  }

  /** A starter groove from the lesson as a beat. Its settings are left alone. */
  function fromGroove(g) {
    var state = clean({ name: g.name, meter: g.meter || (g.beats ? g.beats + '/4' : '4/4'), tempo: g.tempo, tracks: g.tracks || {}, splits: g.splits, feel: g.feel,
      swing: !!g.swing, swingUnit: g.swingUnit, swingAmount: !g.swing ? DEFAULTS.swingAmount : typeof g.swing === 'number' ? g.swing : g.swingStrength == null ? 100 : g.swingStrength });
    return pick(state, BEAT);
  }

  return {
    DEFAULTS: DEFAULTS, BEAT: BEAT, SETTINGS: SETTINGS, NAMES: NAMES, LANE_NAMES: LANE_NAMES, METERS: METERS, TEMPO: TEMPO,
    PRESETS: PRESETS, PRESET_KEYS: PRESET_KEYS, MAX_SAVED: MAX_SAVED,
    clean: clean, same: same, copy: copy, describe: describe,
    presetSettings: presetSettings, presetOf: presetOf,
    resetSettings: resetSettings, clearBeat: clearBeat, startOver: startOver, changedSettings: changedSettings,
    createHistory: createHistory, cleanSaved: cleanSaved, saveBeat: saveBeat, fromGroove: fromGroove
  };
}));
