/* Connected standard-tuning chord grips. Uses GuitarTheory's screened candidates. */
(function (host) {
  'use strict';
  var OPEN = [40, 45, 50, 55, 59, 64];
  function pc(n) { return ((n % 12) + 12) % 12; }
  function pitches(frets) { return frets.map(function (f, s) { return typeof f === 'number' ? OPEN[s] + f : null; }).filter(function (n) { return n !== null; }).sort(function (a, b) { return a - b; }); }
  function position(frets) {
    var f = frets.filter(function (n) { return typeof n === 'number' && n > 0; });
    return f.length ? Math.min.apply(null, f) : 0;
  }
  function motion(a, b, mode) {
    var cost = Math.abs(position(a) - position(b)) * (mode === 'low' ? 1 : 2);
    a.forEach(function (f, s) {
      var next = b[s], on = typeof f === 'number', nextOn = typeof next === 'number';
      if (on && nextOn) cost += Math.abs(f - next) + (mode === 'common' && f !== next && pc(OPEN[s] + f) === pc(OPEN[s] + next) ? 6 : 0);
      else if (on !== nextOn) cost += 3;
      if (mode === 'common' && on && f !== next && pitches(b).some(function (n) { return pc(n) === pc(OPEN[s] + f); })) cost += 4;
    });
    return cost;
  }
  // Root, 3rd (or the 2nd or 4th standing in for it) and 7th (or 6th), found by interval: counting places would give an
  // 11 chord its 9th and lose its ♭7.
  function shellOf(ivs) {
    var first = function (list) { return list.filter(function (iv) { return ivs.indexOf(iv) >= 0; })[0]; };
    var mid = first([4, 3, 5, 2, 17]), top = first([10, 11, 9]);
    if (top === undefined) top = ivs[ivs.length - 1];
    return ivs.filter(function (iv) { return iv === 0 || iv === mid || iv === top; });
  }
  // Six strings and four fingers can't hold every tone of the biggest chords (13♯11 has seven). When no grip holds them
  // all, leave out what players leave out: the plain 5th, then the plain 9th. Never the 3rd, the 7th or an altered tone.
  // The search takes up to half a second for a seven-note chord and the page asks again on every redraw, so it is remembered.
  var libraries = new WeakMap();
  function candidates(chord, mode, GT) {
    var key = [chord.rootPC, chord.bassPC, mode === 'shell', chord.type.intervals.join('.')].join('|');
    var remembered = libraries.get(GT);
    if (!remembered) libraries.set(GT, remembered = new Map());
    if (!remembered.has(key)) {
      if (remembered.size > 400) remembered.clear();
      remembered.set(key, search(chord, mode, GT));
    }
    return remembered.get(key).slice();
  }
  function search(chord, mode, GT) {
    var ivs = chord.type.intervals.slice();
    if (mode === 'shell' && ivs.length >= 4) ivs = shellOf(ivs);
    var found = gripsFor(chord, ivs, GT);
    [7, 14].forEach(function (drop) {
      if (found.length || ivs.length < 5 || pc(chord.rootPC + drop) === chord.bassPC) return;
      ivs = ivs.filter(function (iv) { return iv !== drop; });
      found = gripsFor(chord, ivs, GT);
    });
    return found;
  }
  function gripsFor(chord, tones, GT) {
    var ivs = tones.slice();
    if (chord.bassPC != null && !ivs.some(function (iv) { return pc(chord.rootPC + iv) === chord.bassPC; })) ivs.push(pc(chord.bassPC - chord.rootPC));
    var type = { suffix: chord.type.suffix + ':connected:' + ivs.join(','), intervals: ivs };
    var found = [], seen = {};
    ivs.forEach(function (iv, inversion) {
      if (chord.bassPC != null && pc(chord.rootPC + iv) !== chord.bassPC) return;
      GT.findVoicings(chord.rootPC, type, inversion).forEach(function (frets) {
        var key = frets.join(',');
        if (seen[key]) return;
        seen[key] = true;
        var nums = frets.filter(function (f) { return typeof f === 'number' && f > 0; });
        var notes = pitches(frets), expected = ivs.map(function (iv) { return pc(chord.rootPC + iv); });
        if (!notes.length || !expected.every(function (p) { return notes.some(function (n) { return pc(n) === p; }); })) return;
        if (notes.some(function (n) { return expected.indexOf(pc(n)) < 0; })) return;
        if (nums.length && Math.max.apply(null, nums) - Math.min.apply(null, nums) > 3) return;
        if (GT.computeFingering(frets).indexOf('?') >= 0) return;
        if (chord.bassPC != null && pc(notes[0]) !== chord.bassPC) return;
        found.push({ frets: frets, notes: notes, position: position(frets), local: (nums.length ? Math.max.apply(null, nums) - Math.min.apply(null, nums) : 0) * .2 + notes.length * .08 });
      });
    });
    // Bound the path search while retaining grips from every neck position.
    var buckets = {};
    found.sort(function (a, b) { return a.local - b.local; });
    return found.filter(function (c) { var key = c.position; buckets[key] = (buckets[key] || 0) + 1; return buckets[key] <= 4; });
  }
  /* Chord-melody grips: the melody note is the highest note of the grip, on the highest string that sounds,
     with chord tones below it inside one hand position (a four-fret window, open strings allowed). The melody
     may be any note, chord tone or not (an E over Fmaj7, an A over E♭7♯11). The guitar reads an octave above
     where it sounds, so the melody is tried at its sounding pitch and an octave down; the octave nearer the
     middle of the neck wins ties. Every grip keeps the chord's third and seventh (or sixth) unless the melody
     is that note; the fifth is optional, the root preferred at the bottom, a slash bass required there. */
  var melodyCache = {}, melodyCacheSize = 0;
  function melodyCandidates(chord, melodyMidi, GT) {
    var cacheKey = [chord.rootPC, chord.type.intervals.join(','), chord.bassPC, melodyMidi].join('|');
    if (melodyCache[cacheKey]) return melodyCache[cacheKey];
    if (++melodyCacheSize > 2000) { melodyCache = {}; melodyCacheSize = 1; }
    return (melodyCache[cacheKey] = searchMelodyGrips(chord, melodyMidi, GT));
  }
  function searchMelodyGrips(chord, melodyMidi, GT) {
    var tones = chord.type.intervals.map(function (iv) { return pc(chord.rootPC + iv); });
    if (chord.bassPC != null && tones.indexOf(chord.bassPC) < 0) tones.push(chord.bassPC);
    var ivs = chord.type.intervals, mpc = pc(melodyMidi);
    var third = ivs.filter(function (iv) { return iv === 3 || iv === 4; })[0], seventh = ivs.filter(function (iv) { return iv >= 9 && iv <= 11; })[0];
    var guide = [third, seventh].filter(function (iv) { return iv !== undefined; }).map(function (iv) { return pc(chord.rootPC + iv); });
    if (third === undefined && ivs.indexOf(5) >= 0) guide.push(pc(chord.rootPC + 5));            // sus4 keeps its fourth
    // A ♭5 or ♯5 is what makes ø7, °7 and + chords what they are, so it is kept too (anywhere, melody included).
    var altered = ivs.indexOf(7) < 0 ? ivs.filter(function (iv) { return iv === 6 || iv === 8; }).map(function (iv) { return pc(chord.rootPC + iv); }) : [];
    var found = [], seen = {};
    var keeps = 0;
    [melodyMidi - 12, melodyMidi].forEach(function (top, octaveTry) {
      for (var ts = 5; ts >= 1; ts--) {
        var tf = top - OPEN[ts];
        if (tf < 0 || tf > 15) continue;
        for (var lo = Math.max(1, tf - 3); lo <= Math.max(1, tf); lo++) {
          if (tf > 0 && (tf < lo || tf > lo + 3)) continue;
          var frets = ['x', 'x', 'x', 'x', 'x', 'x'];
          frets[ts] = tf;
          // Down from the melody string: each lower string is left out or plays a lower chord tone.
          (function walk(s, below, count, skipped) {
            if (s < 0 || count === 5) { if (count >= 3) keep(frets.slice(), octaveTry, ts); return; }
            if (count >= 3) keep(frets.slice(), octaveTry, ts);                         // the strings below stay silent
            if (skipped < 2) walk(s - 1, below, count, skipped + 1);                    // leave this string out
            for (var f = lo > 5 ? lo : 0; f <= lo + 3; f = f === 0 ? lo : f + 1) {      // open strings only in low positions
              var n = OPEN[s] + f;
              if (n >= below || tones.indexOf(pc(n)) < 0) continue;
              frets[s] = f; walk(s - 1, n, count + 1, skipped); frets[s] = 'x';
            }
          })(ts - 1, top, 1, 0);
        }
      }
    });
    function keep(frets, octaveTry, ts) {
      var key = frets.join(',');
      if (seen[key]) return;
      var notes = pitches(frets);
      if (notes.length < 3 || notes.length > 5) return;
      // Strings left out inside the grip: one is fine (fingerstyle), two is a stretch nobody reads.
      var on = frets.map(function (f) { return typeof f === 'number'; }), first = on.indexOf(true), holes = 0;
      for (var s = first; s < 6; s++) if (!on[s] && on.slice(s).indexOf(true) >= 0) holes++;
      if (holes > 1) return;
      var below = notes.slice(0, -1).map(pc), all = notes.map(pc);
      if (!guide.every(function (g) { return g === mpc || below.indexOf(g) >= 0; })) return;
      if (!altered.every(function (a) { return all.indexOf(a) >= 0; })) return;
      // Three different notes at least: D–A–D–A is a power chord whatever it is called.
      var distinct = all.filter(function (p, i) { return all.indexOf(p) === i; }).length;
      if (distinct < 3) return;
      if (chord.bassPC != null && pc(notes[0]) !== chord.bassPC) return;
      var nums = frets.filter(function (f) { return typeof f === 'number' && f > 0; });
      if (nums.length && Math.max.apply(null, nums) - Math.min.apply(null, nums) > 3) return;
      if (GT && GT.computeFingering && GT.computeFingering(frets).indexOf('?') >= 0) return;
      seen[key] = true;
      var rootLow = pc(notes[0]) === pc(chord.rootPC) || pc(notes[0]) === chord.bassPC;
      var top = notes[notes.length - 1];
      found.push({ frets: frets, notes: notes, position: position(frets), melody: top, shift: top - melodyMidi,
        local: (nums.length ? Math.max.apply(null, nums) - Math.min.apply(null, nums) : 0) * .2 + (rootLow ? 0 : 1.6) + Math.abs(notes.length - 4) * .3 +
          holes * .6 + (notes.length - distinct) * .4 + octaveTry * .5 + Math.abs(top - 67) * .03 + (5 - ts) * .25 });
    }
    var buckets = {};
    found.sort(function (a, b) { return a.local - b.local; });
    return found.filter(function (c) { var key = c.position; buckets[key] = (buckets[key] || 0) + 1; return buckets[key] <= 5; });
  }
  /* The grip an imported tab actually plays under each chord, so the diagram can't disagree with the
     tab beside it. tab: [{ start, dur, f: [[string, fret]…] }] (string 1 = highest), tuning: sounding
     MIDI per string, string 1 first. Frets are re-expressed in standard tuning on the same string
     (identical for a standard-tuned tab) so the diagram's degrees stay right. Returns frets low→high
     like plan(); a chord whose span holds no real grip (≥3 notes, ≥2 chord tones) gets null, and the
     caller falls back to a suggested grip. */
  function fromTab(chords, tab, tuning) {
    if (!tab || !tab.length || !tuning || tuning.length !== 6) return [];
    return chords.map(function (c) {
      var end = c.start + c.dur, tones = c.type.intervals.map(function (iv) { return pc(c.rootPC + iv); });
      if (c.bassPC != null) tones.push(c.bassPC);
      var best = null;
      tab.forEach(function (e) {
        if (e.start < c.start - 1e-6 || e.start >= end - 1e-6 || !e.f || e.f.length < 3) return;
        var frets = [null, null, null, null, null, null], ok = true;
        e.f.forEach(function (sf) {
          var idx = 6 - sf[0], fret = tuning[sf[0] - 1] + sf[1] - OPEN[idx];
          if (idx < 0 || idx > 5 || fret < 0 || fret > 24 || frets[idx] !== null) ok = false; else frets[idx] = fret;
        });
        if (!ok) return;
        var notes = pitches(frets), hit = {}, off = 0;
        notes.forEach(function (n) { if (tones.indexOf(pc(n)) >= 0) hit[pc(n)] = true; else off++; });
        if (Object.keys(hit).length < 2) return;
        var score = off * 10 - Object.keys(hit).length - notes.length * .1;   // fewest foreign notes, then most chord tones; earlier wins ties
        if (!best || score < best.score) best = { score: score, frets: frets, notes: notes, position: position(frets) };
      });
      return best && { frets: best.frets, notes: best.notes, position: best.position, source: 'tab' };
    });
  }
  function plan(chords, mode, GT) {
    if (mode === 'tab') mode = 'smooth';   // 'tab' only changes which grips win; gaps use the smooth plan
    if (!GT || mode === 'manual') return [];
    // A chord with a `melody` (MIDI) gets chord-melody grips with that note on top; if none fits the hand,
    // it falls back to ordinary grips, marked melodyMissed so the page can say so.
    var cache = {}, layers = chords.map(function (c) {
      var key = [c.rootPC, c.type.suffix, c.type.intervals.join(','), c.bassPC, c.melody == null ? '' : c.melody].join('|');
      if (!cache[key]) {
        var list = c.melody != null ? melodyCandidates(c, c.melody, GT) : [];
        if (!list.length) {
          list = candidates(c, mode, GT);
          if (c.melody != null) list = list.map(function (g) { return Object.assign({}, g, { melodyMissed: true }); });
        }
        cache[key] = list;
      }
      return cache[key].map(function (candidate) { return Object.assign({}, candidate); });
    });
    var result = Array(chords.length).fill(null), start = 0;
    // Missing grips break the path, rather than inventing a playable shape.
    while (start < layers.length) {
      if (!layers[start].length) { start++; continue; }
      var end = start;
      while (end < layers.length && layers[end].length) {
        layers[end].forEach(function (c) {
          var local = c.local + c.position * (mode === 'low' ? 1.2 : .08);
          c.cost = end === start ? local : Infinity; c.previous = -1;
          if (end === start) return;
          layers[end - 1].forEach(function (prev, i) {
            // The tune keeps its shape: jumping the melody to the other octave between chords costs a lot.
            var octaveJump = c.shift !== undefined && prev.shift !== undefined && c.shift !== prev.shift ? 12 : 0;
            var score = prev.cost + motion(prev.frets, c.frets, mode) + local + octaveJump;
            if (score < c.cost) { c.cost = score; c.previous = i; }
          });
        });
        end++;
      }
      var last = layers[end - 1], best = 0;
      last.forEach(function (c, i) { if (c.cost < last[best].cost) best = i; });
      for (var i = end - 1; i >= start; i--) { result[i] = layers[i][best]; best = result[i].previous; }
      start = end;
    }
    return result;
  }
  var api = { plan: plan, fromTab: fromTab, candidates: candidates, melodyCandidates: melodyCandidates, motion: motion, pitches: pitches };
  host.FakeBookGuitarVoice = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
