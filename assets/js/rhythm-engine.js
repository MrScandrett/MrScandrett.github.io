/* rhythm-engine.js: one description of a drum rhythm that notation, playback and editing all read (no DOM, no audio).
 *
 * Time is counted in ticks, 5040 to a quarter note, because 5040 divides evenly by 3, 4, 5, 6, 7 and 8. A triplet, a
 * quintuplet and a sixteenth are therefore all exact, and two hands in different subdivisions still meet on the beat.
 *
 * A pattern is plain data:
 *   { meter: '7/8', tracks: { snare: 'x-xX' … }, splits?: { hands: [4,3,4,4], feet: […] }, sticking?, swing…, feel? }
 *   • meter    A list of beats. A beat is a quarter note (4 sixteenths) or a dotted quarter (6), so 7/8 is 4 + 4 + 6.
 *   • splits   How many equal parts each beat is cut into, for the hands and for the kick separately. Beats left out are
 *              in sixteenths, so every pattern written before splits existed means exactly what it did.
 *   • tracks   One character per part: '-' rest, 'x' hit, 'X' loud, 'g' quiet. `kick` and `pedal` (hi-hat foot) are the feet.
 *   • dynamics "0=p 0.5-3< 3=f": a sign on a beat (counted from 0 in quarter notes), or a hairpin between two. It changes loudness.
 *   • notes    "4. 8 r4 2": the snare line spelled as held notes and rests, when their written length is the lesson.
 *
 * Three times are kept apart on purpose: `t` is where a note is WRITTEN, `at` is where swing puts it, and nudge() is the few
 * milliseconds a player leans ahead or behind. Changing how a beat feels never changes what is on the page.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RhythmEngine = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PPQ = 5040, SIXTEENTH = PPQ / 4;
  var METERS = {
    '2/4': [4, 4], '3/4': [4, 4, 4], '4/4': [4, 4, 4, 4], '5/4': [4, 4, 4, 4, 4],
    '6/8': [6, 6], '9/8': [6, 6, 6], '12/8': [6, 6, 6, 6], '5/8': [6, 4], '7/8': [4, 4, 6]
  };
  // The parts a beat may be cut into, by its size in sixteenths. The first is the plain one.
  var SPLITS = { 4: [4, 3, 6, 8, 5, 7], 6: [6, 2, 4] };
  var SPLIT_NAMES = {
    4: { 4: 'sixteenths', 3: 'triplets', 6: 'sextuplets', 8: 'thirty-seconds', 5: 'quintuplets', 7: 'septuplets' },
    6: { 6: 'sixteenths', 2: 'duplets', 4: 'quadruplets' }
  };
  var VEL = { X: 1, x: 0.74, g: 0.3 }, ART = { X: 'accent', x: 'normal', g: 'ghost' };
  var GROUPS = ['hands', 'feet'];
  function groupOf(lane) { return lane === 'kick' || lane === 'pedal' ? 'feet' : 'hands'; }

  /* ------------------------------------------------------------------- meter */
  function sizesOf(meter) {
    if (Object.prototype.hasOwnProperty.call(METERS, meter)) return METERS[meter];
    var m = /^(\d{1,2})\/4$/.exec(meter || ''), out = [];
    for (var i = 0; m && i < Math.min(12, +m[1]); i++) out.push(4);
    return out.length ? out : METERS['4/4'];
  }
  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }
  /** What the tempo number counts: a dotted quarter in 6/8, 9/8 and 12/8, otherwise a quarter note. */
  function pulseOf(meter) { return (sizesOf(meter).every(function (s) { return s === 6; }) ? 6 : 4) * SIXTEENTH; }
  function isOdd(meter) { return /\/8$/.test(meter) && pulseOf(meter) === PPQ; }

  /* ------------------------------------------------------------------ splits */
  function validSplit(size, n) { return SPLITS[size].indexOf(n) >= 0 ? n : size; }
  /** Only what differs from plain sixteenths, so an ordinary beat stores nothing. */
  function cleanSplits(raw, meter, bars) {
    var sizes = sizesOf(meter), out = {};
    GROUPS.forEach(function (g) {
      var from = raw && Array.isArray(raw[g]) ? raw[g] : [], list = [];
      for (var i = 0; i < sizes.length * (bars || 1); i++) list.push(validSplit(sizes[i % sizes.length], from[i]));
      if (list.some(function (n, i) { return n !== sizes[i % sizes.length]; })) out[g] = list;
    });
    return out;
  }
  /** How many characters a track in this group has in one bar (or in the bars its splits cover). */
  function cellCount(meter, splits, group) { return splits && splits[group] ? sum(splits[group]) : sum(sizesOf(meter)); }

  /* ------------------------------------------------------------------ layout */
  /** Every beat, every cell and every place in time a note can fall. Rebuilt from the pattern each time; nothing is cached. */
  function layout(p) {
    var meter = p.meter || (p.beats || 4) + '/4', sizes = sizesOf(meter), raw = p.splits || {}, tracks = p.tracks || {};
    var beats = [], at = { hands: 0, feet: 0 }, need = { hands: 0, feet: 0 }, t = 0, bar = 0;
    Object.keys(tracks).forEach(function (lane) { var g = groupOf(lane); need[g] = Math.max(need[g], tracks[lane].length); });
    do {
      sizes.forEach(function (size, i) {
        var n = beats.length, b = { i: n, bar: bar, inBar: i, t: t, size: size, ticks: size * SIXTEENTH, first: { hands: at.hands, feet: at.feet } };
        GROUPS.forEach(function (g) { b[g] = validSplit(size, (raw[g] || [])[n]); at[g] += b[g]; });
        beats.push(b);
        t += b.ticks;
      });
      bar++;
    } while (bar < 64 && (at.hands < need.hands || at.feet < need.feet));
    var padded = {};
    Object.keys(tracks).forEach(function (lane) { padded[lane] = (tracks[lane] + '-'.repeat(at[groupOf(lane)])).slice(0, at[groupOf(lane)]); });

    var cells = { hands: [], feet: [] }, byTick = {};
    beats.forEach(function (b) {
      GROUPS.forEach(function (g) {
        for (var k = 0; k < b[g]; k++) {
          var c = { t: b.t + k * b.ticks / b[g], beat: b.i, sub: k };
          (byTick[c.t] = byTick[c.t] || { t: c.t, beat: b.i, hands: -1, feet: -1 })[g] = cells[g].length;
          cells[g].push(c);
        }
      });
    });
    var cols = Object.keys(byTick).map(function (k) { return byTick[k]; }).sort(function (a, b) { return a.t - b.t; });
    return { meter: meter, odd: isOdd(meter), bars: bar, perBar: sizes.length, beats: beats, cells: cells, cols: cols, tracks: padded,
      ticks: t, barTicks: t / bar, pulse: pulseOf(meter) };
  }
  /** Index of the last entry at or before a tick, in a list sorted by `t`. */
  function indexAt(list, tick) {
    var lo = 0, hi = list.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (list[mid].t <= tick) lo = mid; else hi = mid - 1; }
    return lo;
  }

  /* ------------------------------------------------------------------- swing
     Amount 0 is even, 100 is the triplet feel (2:1) and 150 is dotted (3:1). Swing moves straight notes only: a triplet is
     already exact, and every beat still starts where the click is. */
  function longShare(amount) { return 0.5 + Math.max(0, Math.min(150, amount || 0)) / 600; }
  function swingOf(p) {
    if (!p.swing || /\/8$/.test(p.meter || '')) return null;
    // `swing: true` with a strength is how a lesson beat is written; a homework card stores the amount itself.
    var share = longShare(typeof p.swing === 'number' ? p.swing : p.swingStrength == null ? 100 : p.swingStrength);
    return share > 0.5 ? { share: share, unit: p.swingUnit === 'sixteenth' ? 0.5 : 1 } : null;
  }
  function bend(x, from, to) { return x < from ? x * to / from : to + (x - from) * (1 - to) / (1 - from); }
  function warp(x, swing, back) {
    if (!swing) return x;
    var base = Math.floor(x / swing.unit) * swing.unit, part = (x - base) / swing.unit;
    return base + swing.unit * (back ? bend(part, swing.share, 0.5) : bend(part, 0.5, swing.share));
  }
  function isStraight(beat, group) { return beat.size === 4 && beat[group] % 4 === 0; }
  /** Where a written tick is heard, in ticks. */
  function heardTick(L, swing, group, tick) {
    var b = L.beats[indexAt(L.beats, tick)];
    return swing && isStraight(b, group) ? b.t + warp((tick - b.t) / b.ticks, swing) * b.ticks : tick;
  }
  /** The written tick to point at when `tick` is sounding. It follows the hands, whose notes the reader is watching. */
  function writtenTick(L, swing, tick) {
    var b = L.beats[indexAt(L.beats, tick)];
    return swing && isStraight(b, 'hands') ? b.t + warp((tick - b.t) / b.ticks, swing, true) * b.ticks : tick;
  }

  /* ---------------------------------------------------------------- dynamics */
  var LEVELS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'], GAIN = { pp: 0.3, p: 0.45, mp: 0.65, mf: 0.85, f: 1.1, ff: 1.35 };
  /** The signs and hairpins of a pattern in order, or null. Anything unreadable is left out. */
  function dynamicsOf(p) {
    var marks = [], hairs = [];
    String(p.dynamics || '').split(/\s+/).forEach(function (word) {
      var m = /^(\d+(?:\.\d+)?)=(pp|p|mp|mf|f|ff)$/.exec(word), h = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)([<>])$/.exec(word);
      if (m) marks.push({ at: +m[1], mark: m[2] });
      else if (h && +h[2] > +h[1]) hairs.push({ from: +h[1], to: +h[2], up: h[3] === '<' });
    });
    return marks.length || hairs.length ? { marks: marks, hairs: hairs } : null;
  }
  /** How loud a beat is, against 1 for a page with no signs. A hairpin leads to the sign after it, or two steps if there is none. */
  function loudness(dyn, beat) {
    var level = 'mf', since = -1, out;
    dyn.marks.forEach(function (m) { if (m.at <= beat && m.at >= since) { level = m.mark; since = m.at; } });
    out = GAIN[level];
    dyn.hairs.forEach(function (h) {
      if (beat < h.from || h.from < since) return;
      var next = dyn.marks.filter(function (m) { return m.at >= h.to; })[0], i = LEVELS.indexOf(level) + (h.up ? 2 : -2);
      var goal = GAIN[next ? next.mark : LEVELS[Math.max(0, Math.min(5, i))]];
      out = GAIN[level] + (goal - GAIN[level]) * Math.min(1, (beat - h.from) / (h.to - h.from));
    });
    return out;
  }

  /* ------------------------------------------------------------------ events */
  /** Every hit in playing order. `at` is in pulses (what the tempo counts) from the start of the pattern. */
  function events(p, L) {
    L = L || layout(p);
    var swing = swingOf(p), dyn = dynamicsOf(p), out = [];
    Object.keys(L.tracks).forEach(function (lane) {
      var g = groupOf(lane), s = L.tracks[lane];
      for (var i = 0; i < s.length; i++) {
        if (!VEL[s[i]]) continue;
        var stick = g === 'feet' ? 'F' : (p.sticking || '').charAt(i).toUpperCase();
        out.push({ t: L.cells[g][i].t, at: heardTick(L, swing, g, L.cells[g][i].t) / L.pulse, lane: lane, cell: i, beat: L.cells[g][i].beat,
          vel: VEL[s[i]], art: ART[s[i]], limb: /[RLF]/.test(stick) ? stick : null });
        if (!dyn) continue;
        var ev = out[out.length - 1];
        ev.gain = loudness(dyn, ev.t / PPQ); ev.vel = Math.min(1, ev.vel * ev.gain);
      }
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }
  /** The clicks of one bar, in pulses: one where each beat starts, so 7/8 clicks long-short as it is grouped. */
  function clicks(L) { return L.beats.slice(0, L.perBar).map(function (b) { return { at: b.t / L.pulse, beat: b.inBar }; }); }
  /** The entries of a list repeating every `length` that fall in [from, to). Works before zero, for a count-in. */
  function between(list, length, from, to) {
    var out = [];
    for (var loop = Math.floor(from / length); loop * length < to; loop++) {
      list.forEach(function (e) { var at = loop * length + e.at; if (at >= from && at < to) out.push({ at: at, loop: loop, item: e }); });
    }
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  /* -------------------------------------------------------------------- feel
     Milliseconds against the click. The kick holds the beat; the hands lean. "Human" is small and repeatable, not random. */
  var FEELS = {
    exact: { label: 'Exactly on the beat', about: 'Every note lands where it is written.' },
    back: { label: 'Laid back', about: 'The snare lands about 15 ms after the click.' },
    push: { label: 'Pushing', about: 'The hands land about 10 ms before the click.' },
    human: { label: 'Human', about: 'Each note is up to 7 ms early or late and a little louder or softer, like a real player.' }
  };
  function noise(seed) { var h = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
  function nudge(feel, ev, loop) {
    if (feel === 'back') return { ms: ev.lane === 'snare' ? 15 : 0, gain: 1 };
    if (feel === 'push') return { ms: groupOf(ev.lane) === 'feet' ? 0 : -10, gain: 1 };
    if (feel !== 'human') return { ms: 0, gain: 1 };
    var seed = (loop || 0) * 7919 + ev.t * 31 + ev.lane.length * 101 + ev.lane.charCodeAt(0) * 13 + 1;
    return { ms: (noise(seed) * 2 - 1) * 7, gain: 1 + (noise(seed + 977) * 2 - 1) * 0.08 };
  }

  /** Quarter-note times and velocities for a sequencer such as Music Lab, swing included. */
  function toNotes(p) {
    var L = layout(p);
    return events(p, L).map(function (e) {
      var b = L.beats[e.beat];
      return { lane: e.lane, start: e.at * L.pulse / PPQ, duration: b.ticks / b[groupOf(e.lane)] / PPQ, velocity: e.vel };
    });
  }

  /* ---------------------------------------------------------------- engraving
     How one beat of one voice is written. The simplest correct spelling wins: triplets with only the first note played are
     printed as a plain quarter note. */
  var WRITE = {
    4: { 4: { beams: 2 }, 3: { beams: 1, tuplet: 3 }, 6: { beams: 2, tuplet: 6 }, 8: { beams: 3 }, 5: { beams: 2, tuplet: 5 }, 7: { beams: 2, tuplet: 7 } },
    6: { 6: { beams: 2 }, 2: { beams: 1, tuplet: 2 }, 4: { beams: 2, tuplet: 4 } }
  };
  function spell(size, split, hits) {
    var only = hits.every(function (k) { return k === 0; });
    var tryThese = size === 4 ? SPLITS[4] : only ? [6] : split === 6 ? [6] : [2, 4];
    var to = tryThese.filter(function (n) { return hits.every(function (k) { return k * n % split === 0; }); })[0] || split;
    var w = WRITE[size][to], cells = hits.map(function (k) { return k * to / split; }), pieces = [];
    function rests(from, length) {
      for (var v = 8; v >= 1; v /= 2) while (length >= v && beamsOf(w, v) >= 0) { pieces.push({ at: from, cells: v, beams: beamsOf(w, v), rest: true }); from += v; length -= v; }
    }
    if (cells.length) rests(0, cells[0]);
    cells.forEach(function (at, i) {
      var room = (i + 1 < cells.length ? cells[i + 1] : to) - at;
      var held = [8, 6, 4, 3, 2, 1].filter(function (v) { return v <= room && beamsOf(w, v % 3 ? v : v * 2 / 3) >= 0; })[0];
      var dot = held % 3 === 0;
      pieces.push({ at: at, cells: held, beams: beamsOf(w, dot ? held * 2 / 3 : held), dot: dot, hit: i });
      rests(at + held, room - held);
    });
    return { split: to, tuplet: w.tuplet || 0, pieces: pieces };
  }
  // Doubling a note's length takes one beam away: 1 cell, 2 cells, 4 cells …
  function beamsOf(w, cells) { return w.beams - Math.round(Math.log(cells) / Math.LN2); }

  /** Three even notes over two beats, with the parts of each beat that are played: a quarter-note triplet, or null. It starts on
      an odd beat, so it never hides the middle of the bar. */
  function wideTriplet(a, b, group, hitsA, hitsB) {
    var n = a[group];
    if (!b || a.size !== 4 || b.size !== 4 || a.bar !== b.bar || a.inBar % 2 || n % 3 || b[group] !== n) return null;
    if (hitsA.join() !== [0, 2 * n / 3].join() || hitsB.join() !== String(n / 3)) return null;
    return { split: 3, beats: 2, tuplet: 3, pieces: [0, 1, 2].map(function (k) { return { at: k, cells: 1, beams: 0, dot: false, hit: k }; }) };
  }

  var CELLS = { 1: 16, 2: 8, 4: 4, 8: 2, 16: 1 }, BEAMS = { 1: 0, 2: 0, 4: 0, 8: 1, 16: 2 };
  /** "4. 8 r4" as places on a sixteenth grid and the track that plays them, or null if a word isn't a note. */
  function readNotes(text) {
    var at = 0, track = '', pieces = [];
    var ok = String(text || '').split(/\s+/).filter(Boolean).every(function (word) {
      var m = /^(r?)(16|8|4|2|1)(\.?)$/.exec(word), cells = m && CELLS[m[2]] * (m[3] ? 1.5 : 1);
      if (!m || cells % 1) return false;
      pieces.push({ at: at, cells: cells, value: +m[2], beams: BEAMS[m[2]], dot: !!m[3], rest: !!m[1] });
      track += (m[1] ? '-' : 'x') + '-'.repeat(cells - 1);
      at += cells;
      return true;
    });
    return ok && at ? { cells: at, track: track, pieces: pieces } : null;
  }
  /** The held notes of a pattern, but only while they still say what its tracks play: an edited bar is spelled the usual way. */
  function heldNotes(p) {
    var read = p.notes ? readNotes(p.notes) : null, tracks = p.tracks || {}, meter = p.meter || (p.beats || 4) + '/4';
    if (!read || (p.splits && p.splits.hands) || sizesOf(meter).some(function (s) { return s !== 4; }) || read.cells !== cellCount(meter)) return null;
    var others = Object.keys(tracks).some(function (l) { return groupOf(l) === 'hands' && l !== 'snare' && /[^-]/.test(tracks[l]); });
    var snare = (tracks.snare || '').replace(/[^-]/g, 'x');
    return !others && snare + '-'.repeat(Math.max(0, read.cells - snare.length)) === read.track ? read : null;
  }

  /* ----------------------------------------------------------------- editing
     All return new objects and work on one bar. */
  function place(string, index, ch) { return string.slice(0, index) + ch + string.slice(index + 1); }
  function trim(tracks) { var out = {}; Object.keys(tracks).forEach(function (k) { if (/[^-]/.test(tracks[k])) out[k] = tracks[k]; }); return out; }
  function setHit(p, lane, cell, ch) {
    var tracks = Object.assign({}, layout(p).tracks), n = cellCount(p.meter, p.splits, groupOf(lane));
    tracks[lane] = place(tracks[lane] || '-'.repeat(n), cell, ch);
    return Object.assign({}, p, { tracks: trim(tracks) });
  }
  /** Puts a rhythm on another grid. A hit keeps its time where the new grid has that time, else it takes the nearest part
      (the later one on a tie, so two even eighths become a shuffle). Two hits meeting on one part keep the louder. */
  function regrid(p, meter, splits) {
    var from = layout(p), to = layout({ meter: meter, splits: splits, tracks: {} }), tracks = {};
    Object.keys(from.tracks).forEach(function (lane) {
      var g = groupOf(lane), s = '-'.repeat(to.cells[g].length);
      from.cells[g].forEach(function (c, i) {
        var ch = from.tracks[lane][i];
        if (!VEL[ch] || c.t >= to.ticks) return;
        var b = to.beats[indexAt(to.beats, c.t)], part = b.ticks / b[g], k = Math.min(b[g] - 1, Math.floor((c.t - b.t) / part + 0.5));
        var at = b.first[g] + k;
        if (!(VEL[s[at]] >= VEL[ch])) s = place(s, at, ch);
      });
      tracks[lane] = s;
    });
    return Object.assign({}, p, { meter: meter, splits: cleanSplits(splits, meter), tracks: trim(tracks) });
  }
  /** Cuts one beat (or every beat, with beat = null) into n parts. Beats that can't be cut that way are left alone. */
  function setSplit(p, groups, beat, n) {
    var L = layout(p), splits = {};
    GROUPS.forEach(function (g) {
      splits[g] = L.beats.map(function (b) { return groups.indexOf(g) >= 0 && (beat === null || beat === b.i) && SPLITS[b.size].indexOf(n) >= 0 ? n : b[g]; });
    });
    return regrid(p, L.meter, splits);
  }
  function setMeter(p, meter) {
    var L = layout(p), sizes = sizesOf(meter), splits = {}, t = 0;
    GROUPS.forEach(function (g) { splits[g] = []; });
    sizes.forEach(function (size) {
      var old = L.beats.filter(function (b) { return b.t === t && b.size === size; })[0];
      GROUPS.forEach(function (g) { splits[g].push(old ? old[g] : size); });
      t += size * SIXTEENTH;
    });
    return regrid(p, meter, splits);
  }

  return {
    PPQ: PPQ, METERS: METERS, SPLITS: SPLITS, SPLIT_NAMES: SPLIT_NAMES, GROUPS: GROUPS, FEELS: FEELS, VEL: VEL,
    groupOf: groupOf, sizesOf: sizesOf, pulseOf: pulseOf, isOdd: isOdd, cleanSplits: cleanSplits, cellCount: cellCount,
    layout: layout, indexAt: indexAt, swingOf: swingOf, longShare: longShare, heardTick: heardTick, writtenTick: writtenTick,
    events: events, clicks: clicks, between: between, nudge: nudge, toNotes: toNotes, spell: spell,
    LEVELS: LEVELS, dynamicsOf: dynamicsOf, loudness: loudness, wideTriplet: wideTriplet, readNotes: readNotes, heldNotes: heldNotes,
    setHit: setHit, regrid: regrid, setSplit: setSplit, setMeter: setMeter
  };
}));
