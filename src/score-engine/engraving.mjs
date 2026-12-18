import { root, EPS, tiesFrom, barIndexOf, barNumber, keyAlters } from "./model.mjs";

// ── Engraving ─────────────────────────────────────────────────────────────
function stepOf(p, clef) { return p.diatonic - root.MusicNotation.clefs[clef].bottom; }

function beamUnit(ts) { return ts.den === 8 && ts.num % 3 === 0 ? 1.5 : ts.den === 8 ? 0.5 * ts.num : 1; }

// Beam groups within one bar of one staff.
function beamGroups(bar, ts) {
  var unit = beamUnit(ts), groups = [], cur = null;
  bar.events.forEach(function (ev) {
    var beamable = ev.kind === 'note' && ev.base <= 0.5;
    var slot = Math.floor(ev.start / unit + EPS);
    if (beamable && cur && !ev.beamBreak && cur.slot === slot &&
        cur.events[cur.events.length - 1].stem === ev.stem &&
        cur.events[cur.events.length - 1].clef === ev.clef) cur.events.push(ev);
    else {
      if (cur) groups.push(cur);
      cur = beamable ? { slot: slot, events: [ev], unit: unit } : null;
    }
  });
  if (cur) groups.push(cur);
  // In 4/4, four plain eighths across beats 1–2 or 3–4 share a beam.
  if (ts.num === 4 && ts.den === 4) {
    for (var i = 0; i < groups.length - 1; i++) {
      var a = groups[i], b = groups[i + 1];
      var plain = a.events.concat(b.events).every(function (e) { return e.base === 0.5 && !e.dots; });
      if (plain && !b.events[0].beamBreak && a.events.length === 2 && b.events.length === 2 && a.slot % 2 === 0 && b.slot === a.slot + 1 &&
          a.events[0].stem === b.events[0].stem && a.events[0].clef === b.events[0].clef) {
        groups.splice(i, 2, { slot: a.slot, unit: unit, events: a.events.concat(b.events) });
      }
    }
  }
  return groups.filter(function (g) { return g.events.length > 1; });
}

// A rest in one voice must not sit on what another voice draws at the same moment: a held
// head (a quarter rest over a dotted-half bass note), the stem of a note that starts with it,
// or a beam running across it. Pick the nearest clear height, trying the rest's own side
// first, so a crowded passage tucks it into a gap instead of sending it far off the staff.
// Stem ends sit 7 steps past the head, as in extents(). Obstacles are kept on rest.clearOf
// so tests can check the result.
function placeRests(bar) {
  bar.events.forEach(function (rest) {
    if (rest.kind !== 'rest' || rest.hidden || rest.whole) return;
    var home = rest.restStep, up = home >= 4;
    // Half-height of the glyph in steps: half rest 1.5, quarter 3, eighth 2, shorter 3.
    var hh = rest.base >= 2 ? 1.5 : rest.base >= 1 ? 3 : rest.base >= 0.5 ? 2 : 3;
    var end = rest.start + rest.dur, obstacles = [], heads = [];
    bar.events.forEach(function (n) {
      if (n.kind !== 'note' || n.grace || n.voice === rest.voice) return;
      if (n.start < end - EPS && n.start + n.dur > rest.start + EPS) { obstacles.push([n.lo - 1, n.hi + 1]); heads.push([n.lo - 1, n.hi + 1]); }
      if (n.base < 4 && Math.abs(n.start - rest.start) < EPS && !n.beam) obstacles.push(n.up ? [n.hi, n.hi + 7] : [n.lo - 7, n.lo]);
    });
    bar.beams.forEach(function (g) {
      if (g.events[0].voice === rest.voice) {
        // The run this rest leads into: keep clear of where its beam starts.
        var f = g.events[0];
        if (Math.abs(f.start - end) < EPS) { var e0 = g.up ? f.hi + 7 : f.lo - 7; obstacles.push([Math.min(e0, f.lo) - 1, Math.max(e0, f.hi) + 1]); }
        return;
      }
      var first = g.events[0].start, last = g.events[g.events.length - 1].start;
      if (rest.start < first - EPS || rest.start > last + EPS) return;
      var ends = g.events.map(function (n) { return g.up ? n.hi + 7 : n.lo - 7; });
      var heads = g.events.map(function (n) { return g.up ? n.hi : n.lo; });
      var a = Math.min.apply(null, ends.concat(heads)), z = Math.max.apply(null, ends.concat(heads));
      obstacles.push([a - 1, z + 1]);
    });
    rest.clearOf = obstacles;
    if (!obstacles.length) return;
    function search(list, reach) {
      for (var d = 0; d <= reach; d++) {
        var tries = up ? [home + d, home - d] : [home - d, home + d];
        for (var k = 0; k < 2; k++) {
          if (list.every(function (o) { return o[0] > tries[k] + hh || o[1] < tries[k] - hh; })) return tries[k];
        }
      }
      return undefined;
    }
    // Stems and beams are avoided only when a clear gap is close by; a noteheads-only
    // clearance is the fallback, so a rest never strays far from its voice for a stem.
    var spot = search(obstacles, 8);
    if (spot === undefined) { spot = search(heads, 30); rest.clearOf = heads; }
    if (spot !== undefined) rest.restStep = spot;
    rest.restHalf = hh;
  });
}

function decideStems(model) {
  model.staves.forEach(function (st) {
    st.bars.forEach(function (bar, bi) {
      bar.events.forEach(function (ev) {
        if (ev.kind !== 'note') return;
        var lo = stepOf(ev.pitches[0], ev.clef || st.clef), hi = stepOf(ev.pitches[ev.pitches.length - 1], ev.clef || st.clef);
        ev.lo = lo; ev.hi = hi;
        // The note farthest from the middle line decides; a tie points the stem down.
        ev.up = ev.stem ? ev.stem === "up" : (4 - lo) > (hi - 4);
        ev.beam = null;
      });
      bar.beams = [];
      st.voices.forEach(function (_, vi) {
        bar.beams = bar.beams.concat(beamGroups({ events: bar.events.filter(function (ev) { return ev.voice === vi; }) }, model.barMeta[bi].ts));
      });
      bar.beams.forEach(function (g) {
        var far = 0;
        g.events.forEach(function (ev) {
          if (Math.abs(ev.hi - 4) > Math.abs(far)) far = ev.hi - 4;
          if (Math.abs(ev.lo - 4) > Math.abs(far)) far = ev.lo - 4;
        });
        var up = g.events[0].stem ? g.events[0].stem === "up" : far < 0;
        g.events.forEach(function (ev) { ev.up = up; ev.beam = g; });
        g.up = up;
      });
      placeRests(bar);
    });
  });
}

// Column spacing for a gap of `d` quarter-note beats, in staff spaces.
function gapFor(d) { return (2.6 + 2.9 * Math.pow(Math.max(d, 0.125), 0.6)) * 0.82; }

// Named heads are wider than engraving glyphs. Separate simultaneous
// voices as well as seconds within a chord, and share accidental columns.
function spaceNamedHeads(column) {
  var occupied = [], left = 0, right = 1.84, accidentals = {}, maxAcc = 0;
  column.events.forEach(function (ev) {
    ev.namedOffset = 0;
    if (ev.kind !== 'note' || ev.hidden) return;
    var w = ev.base >= 4 ? 2.1 : 1.84, shift = {}, ps = ev.pitches;
    if (ev.up) {
      for (var i = 1; i < ps.length; i++) if (ps[i].diatonic - ps[i - 1].diatonic === 1 && !shift[i - 1]) shift[i] = w - .12;
    } else {
      for (var j = ps.length - 2; j >= 0; j--) if (ps[j + 1].diatonic - ps[j].diatonic === 1 && !shift[j + 1]) shift[j] = -(w - .12);
    }
    var offset = 0;
    function clashes() {
      return ps.some(function (p, k) { return occupied.some(function (q) {
        return q.staff === ev.staff && p.midi !== q.midi && Math.abs(p.diatonic - q.step) <= 1 &&
          Math.abs(offset + (shift[k] || 0) + w / 2 - q.center) < (w + q.width) / 2 + .15;
      }); });
    }
    while (clashes()) offset += 2.05;
    ev.namedOffset = offset;
    ps.forEach(function (p, k) {
      var x = offset + (shift[k] || 0);
      left = Math.min(left, x); right = Math.max(right, x + w);
      occupied.push({ staff: ev.staff, step: p.diatonic, midi: p.midi, center: x + w / 2, width: w });
      if (p.showAcc !== null) (accidentals[ev.staff] = accidentals[ev.staff] || []).push(p);
    });
  });
  Object.keys(accidentals).forEach(function (staff) {
    var cols = [];
    accidentals[staff].sort(function (a, b) { return b.diatonic - a.diatonic; }).forEach(function (p) {
      var col = 0;
      while (cols[col] && cols[col].some(function (s) { return Math.abs(s - p.diatonic) < 6; })) col++;
      (cols[col] = cols[col] || []).push(p.diatonic); p.namedAccColumn = col;
    });
    maxAcc = Math.max(maxAcc, cols.length);
  });
  column.acc = maxAcc;
  column.namedLeft = -left; column.namedExtra = right - 1.84;
}

// Width, in staff spaces, of a key signature change (cancelling naturals plus the new accidentals).
function keyChangeUnits(from, to, readableSize) {
  var cancel = (from > 0 && to <= 0) || (from < 0 && to >= 0) ? Math.abs(from) : Math.max(0, Math.abs(from) - Math.abs(to));
  return (cancel * (readableSize ? 1.25 : 0.9) + Math.abs(to) * (readableSize ? 1.3 : 1.05)) + 0.8;
}
function graceUnits(ev) {
  return (ev.graces || []).reduce(function (w, g) { return w + 1.15 + (g.pitches.some(function (p) { return p.showAcc !== null; }) ? 0.85 : 0); }, 0);
}

// Reader layout preferences, shared by every score on the page (and by print): notation size, note
// spacing, line spacing, and which staves are drawn. Hidden staves are still heard; only the
// engraving leaves them out, so a student can print just the melody or just the bass.
var LAYOUT_KEY = 'classroomos:score-layout';
var layoutPrefs = { scale: 1, hgap: 1, vgap: 1, spread: false, hidden: {} };
function clampPref(v, lo, hi) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 1; }
try {
  var savedLayout = JSON.parse(root.localStorage.getItem(LAYOUT_KEY));
  if (savedLayout && typeof savedLayout === 'object') {
    layoutPrefs.scale = clampPref(savedLayout.scale, 0.6, 1.8);
    layoutPrefs.hgap = clampPref(savedLayout.hgap, 0.6, 1.8);
    layoutPrefs.vgap = clampPref(savedLayout.vgap, 0.4, 1.8);
    layoutPrefs.spread = savedLayout.spread === true;
    if (savedLayout.hidden && typeof savedLayout.hidden === 'object') layoutPrefs.hidden = savedLayout.hidden;
  }
} catch (err) { /* private mode, or Node */ }
function saveLayoutPrefs() {
  try { root.localStorage.setItem(LAYOUT_KEY, JSON.stringify(layoutPrefs)); } catch (err) { /* private mode */ }
  if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('score-layout:change'));
}
// {staffIndex: true} for the staves this score should not draw. One staff always stays.
function hiddenStaves(model) {
  var list = layoutPrefs.hidden[model.id], out = {}, left = model.staves.length;
  if (!Array.isArray(list) || model.staves.length < 2) return out;
  list.forEach(function (i) { if (model.staves[i] && !out[i] && left > 1) { out[i] = true; left--; } });
  return out;
}

function layoutBars(model, S, readableSize) {
  return model.barStart.map(function (b0, bi) {
    var times = {}, meta = model.barMeta[bi];
    var len = model.staves[0].bars[bi].length;
    // Things printed at the start of a bar, before its first note.
    var lead = 0;
    if (meta.repStart) lead += 1.6;
    if (meta.keyChange) lead += keyChangeUnits(meta.prevKey, meta.key, readableSize);
    if (meta.timeChange) lead += 2.8;
    if (bi > 0 && model.staves.some(function (st) { return st.bars[bi].clefStart && st.bars[bi].clefStart !== st.clefAt[bi - 1]; })) lead += 2.6;
    model.staves.forEach(function (st) {
      st.bars[bi].events.forEach(function (ev) {
        var c = times[ev.start.toFixed(4)] = times[ev.start.toFixed(4)] || { t: ev.start, acc: 0, seconds: false, events: [], whole: false, grace: 0, clef: false };
        c.events.push(ev);
        if (ev.whole && !ev.hidden) c.whole = true;
        if (ev.clefChange) c.clef = true;
        if (ev.kind === 'note') {
          var n = ev.pitches.filter(function (p) { return p.showAcc !== null; }).length;
          c.acc = Math.max(c.acc, n ? Math.min(3, n) : 0);
          c.grace = Math.max(c.grace, graceUnits(ev));
          for (var i = 1; i < ev.pitches.length; i++) {
            if (ev.pitches[i].diatonic - ev.pitches[i - 1].diatonic === 1) c.seconds = true;
          }
        }
      });
    });
    var cols = Object.keys(times).map(function (k) { return times[k]; }).sort(function (a, b) { return a.t - b.t; });
    var x = 1.4 + lead, widths = [];
    cols.forEach(function (c, i) {
      if (root.MusicNotation.preferences.pitchNames) spaceNamedHeads(c);
      else c.events.forEach(function (ev) { ev.namedOffset = 0; });
      if (c.clef) x += 2.2;
      x += c.grace;
      c.accW = c.acc ? (readableSize ? 1.5 : 1.15) * c.acc + 0.2 : 0;
      x += c.accW;
      x += c.namedLeft || 0;
      c.x = x;
      var next = i + 1 < cols.length ? cols[i + 1].t : len;
      var w = gapFor(next - c.t) * layoutPrefs.hgap + (c.seconds ? 1.1 : 0) + (c.namedExtra || 0);
      widths.push(w);
      x += w;
    });
    if (meta.repEnd) x += 1.2;
    var whole = cols.length === 1 && cols[0].whole;
    if (whole) { cols[0].x = 4 + lead; x = 9 + lead + (meta.repEnd ? 1.2 : 0); }
    return { cols: cols, width: Math.max(x + 0.4, 6) * S, natural: x, whole: whole, lead: lead };
  });
}

function engrave(model, width, readableSize, windowed, readingLayout, pagePlan) {
  var M = root.MusicNotation;
  var S = (width < 520 ? 7.5 : width < 820 ? 8.5 : 9.5) * (readableSize ? 1.45 : 1) * layoutPrefs.scale;
  var vg = layoutPrefs.vgap;
  var h = S / 2;
  decideStems(model);
  var bars = layoutBars(model, S, readableSize);
  var tabConfig = model.score.tablature;
  var tabBars = tabConfig && root.GuitarTablature ? (model.guitarTabBars || (model.guitarTabBars = root.GuitarTablature.finger(model, tabConfig.tuning, tabConfig.pitchShift || 0, tabConfig))) : null;
  function keyW(k) { return Math.abs(k) * (readableSize ? 1.3 : k > 0 ? 1.05 : 0.95) * S; }
  var hidden = hiddenStaves(model);
  function hid(si) { return !!hidden[si]; }
  var shownIdx = model.staves.map(function (_, i) { return i; }).filter(function (i) { return !hidden[i]; });
  var firstShown = shownIdx[0], lastShown = shownIdx[shownIdx.length - 1];
  var grand = model.staves.length === 2 && shownIdx.length === 2 && model.score.grand !== false;
  var expressions = model.score.expressions || {};
  var suggestedFingers = false;
  try { suggestedFingers = !!root.document && root.localStorage.getItem('classroomos-score-fingering') === 'on'; } catch (e) { /* optional */ }
  function endpoint(point) {
    var st = model.staves[point.staff || 0], bar = st && st.bars[point.bar - 1];
    var notes = bar && bar.events.filter(function (ev) { return ev.kind === 'note' && ev.voice === (point.voice || 0); });
    return notes && notes[point.note < 0 ? notes.length + point.note : point.note || 0];
  }
  function covers(span, sys, si) {
    return !hid(si) && (span.staff || 0) === si && span.from.bar <= sys.bars[sys.bars.length - 1] + 1 && span.to.bar >= sys.first + 1;
  }
  var braceW = grand || shownIdx.length > 1 ? 1.4 * S : 0;
  var tsDigits = String(model.ts.num).length > String(model.ts.den).length ? String(model.ts.num) : String(model.ts.den);
  var timeW = (tsDigits.length * 1.8 + 1.2) * S;
  var left = 0.5 * S + braceW;
  function headerW(bi) { return 3.6 * S + keyW(model.barMeta[bi].key) + (bi === 0 ? timeW : 0) + 0.6 * S; }
  // In reading view only the system containing a dense bar needs to be wider.
  // Print and Fit use one width for the whole score.
  if (!readingLayout) width = Math.max(width, Math.ceil(left + headerW(0) + Math.max.apply(null, bars.map(function (bar) { return bar.width; })) + 2 * S));
  var lineWidth = width;

  // Sections by bar index (score.sections use printed bar numbers).
  var sectionAt = {};
  (model.score.sections || []).forEach(function (sec) {
    var bi = barIndexOf(model, sec.bar);
    if (bi >= 0) sectionAt[bi] = sec;
  });

  // Break into systems. A new section prefers a fresh line when the current one is well filled.
  var systems = [], cur = null, avail;
  bars.forEach(function (b, bi) {
    var hw = headerW(bi);
    var full = cur && cur.used + b.width > cur.avail + 0.5;
    var sectionBreak = cur && sectionAt[bi] && cur.used > cur.avail * 0.72;
    if (!cur || full || sectionBreak) {
      avail = lineWidth - left - hw - 2 * S;
      if (readingLayout) {
        avail = Math.max(avail, b.width);
        width = Math.max(width, Math.ceil(left + hw + avail + 2 * S));
      }
      cur = { bars: [], used: 0, avail: avail, header: hw, first: bi };
      systems.push(cur);
    }
    cur.bars.push(bi); cur.used += b.width;
  });

  // Vertical extents per staff per system, in steps above the bottom line.
  function extents(sys, si) {
    var st = model.staves[si], hi = 8, lo = 0, dyn = false, violin = false;
    sys.bars.forEach(function (bi) {
      st.bars[bi].events.forEach(function (ev) {
        if (ev.dyn) dyn = true;
        if (model.violinFingerings?.has(ev)) violin = true;
        if (ev.hidden) return;
        if (ev.kind !== 'note') {
          hi = Math.max(hi, ev.restStep + 3);
          lo = Math.min(lo, ev.restStep - 3);
          return;
        }
        var orn = ev.orn && ev.orn.some(function (o) { return o === 'tr' || o === 'mord' || o === 'turn'; }) ? 3 : 0;
        hi = Math.max(hi, ev.hi + (ev.up ? 7 : 1) + (ev.fermata ? 4 : 0) + orn + (ev.tupletStart ? 3 : 0));
        lo = Math.min(lo, ev.lo - (ev.up ? 1 : 7) - (ev.tupletStart && !ev.up ? 3 : 0));
      });
    });
    // Leave room for optional fingering outside beams and tuplet labels.
    var fingers = (suggestedFingers && (/hand/i.test(st.label || '') || st.instrument === 'piano')) ||
      sys.bars.some(function (bi) { return st.bars[bi].events.some(function (ev) { return !!ev.fingering; }); });
    // Teaching fingerings sit above the right hand and below the left hand.
    // Reserving both sides of both staves needlessly separates the grand staff.
    var rightHand = rightHandStaff(st);
    var slurs = (expressions.slurs || []).filter(function (span) { return covers(span, sys, si); });
    if (slurs.some(function (span) { return span.side === 'below'; })) lo -= 6;
    if (slurs.some(function (span) { return span.side !== 'below'; })) hi += 6;
    var directionLo = lo;
    var hasDirections = (expressions.directions || []).some(function (d) { return (d.staff || 0) === si && sys.bars.indexOf(d.bar - 1) >= 0; }) ||
      (expressions.hairpins || []).some(function (span) { return covers(span, sys, si); });
    var hasText = (expressions.directions || []).some(function (d) { return d.text && (d.staff || 0) === si && sys.bars.indexOf(d.bar - 1) >= 0; });
    return { hi: hi + 1 + (violin ? 3 : 0) + (fingers && rightHand ? 6 : 0), violinHi: hi, lo: lo - 1 - (hasText ? 9 : dyn || hasDirections ? 6 : 0) - (fingers && !rightHand ? 6 : 0), directionLo: directionLo };
  }

  var out = [], hl = [], y = 0, evIndex = 0;
  var measureRects = [], crossSystemTies = [];
  var separator = '<!--score-system-->';
  var ink = 'currentColor';
  var lineW = Math.max(1, 0.11 * S);
  var allEvents = [];
  var tupletDraws = [];
  function signatureAccidental(acc, x, y) {
    if (!readableSize) return M.accidental(acc, x, y, S);
    return '<rect class="se-accidental-back" x="' + (x - 0.08 * S) + '" y="' + (y - 1.7 * S) +
      '" width="' + (1.28 * S) + '" height="' + (3.4 * S) + '" rx="' + (0.08 * S) + '"/>' +
      M.accidental(acc, x, y, 1.18 * S);
  }

  function keySig(k, x, b, clef) {
    var s = '', pos = M.clefs[clef][k > 0 ? 'sharp' : 'flat'];
    for (var i = 0; i < Math.abs(k); i++) { s += signatureAccidental(k > 0 ? 1 : -1, x, b - pos[i] * h); x += (readableSize ? 1.3 : k > 0 ? 1.05 : 0.95) * S; }
    return s;
  }
  function keyChange(from, to, x, b, clef) {
    var s = '', cancel = 0, kind = from > 0 ? 'sharp' : 'flat';
    if ((from > 0 && to <= 0) || (from < 0 && to >= 0)) cancel = Math.abs(from);
    else cancel = Math.max(0, Math.abs(from) - Math.abs(to));
    var pos = M.clefs[clef][kind], startAt = Math.abs(from) - cancel;
    if ((from > 0 && to <= 0) || (from < 0 && to >= 0)) startAt = 0;
    for (var i = startAt; i < startAt + cancel; i++) { s += signatureAccidental(0, x, b - pos[i] * h); x += (readableSize ? 1.25 : 0.9) * S; }
    return s + keySig(to, x + 0.2 * S, b, clef);
  }
  function timeSigAt(ts, x, b) {
    var s = '';
    var dw = function (str) { return str.split('').reduce(function (a, d) { return a + [470, 334, 446, 421, 470, 403, 434, 441, 436, 434][+d] / 250 * S; }, 0); };
    var wn = dw(String(ts.num)), wd = dw(String(ts.den)), wmax = Math.max(wn, wd);
    [[String(ts.num), 6, wn], [String(ts.den), 2, wd]].forEach(function (row) {
      var dx = x + (wmax - row[2]) / 2;
      row[0].split('').forEach(function (d) {
        s += M.glyph('timeSig' + d, dx, b - row[1] * h, S);
        dx += [470, 334, 446, 421, 470, 403, 434, 441, 436, 434][+d] / 250 * S;
      });
    });
    return s;
  }
  function smallClef(name, x, b) {
    var c = M.clefs[name];
    return M.glyph(name, x, b - c.anchor * h, 2 * h * 0.72);
  }
  // Repeat barlines: a thick and a thin line with two dots on the inside.
  function repeatSign(x, dir, ranges) {
    var s = '';
    ranges.forEach(function (r) {
      var thick = dir > 0 ? x : x - 0.5 * S, thin = dir > 0 ? x + 0.85 * S : x - 0.85 * S;
      s += '<rect x="' + thick + '" y="' + r[0] + '" width="' + (0.5 * S) + '" height="' + (r[1] - r[0]) + '" fill="currentColor"/>';
      s += '<line x1="' + thin + '" x2="' + thin + '" y1="' + r[0] + '" y2="' + r[1] + '" stroke="currentColor" stroke-width="' + lineW * 1.4 + '"/>';
    });
    return s;
  }
  function repeatDots(x, bottoms) {
    return bottoms.map(function (b) {
      return '<circle cx="' + x + '" cy="' + (b - 3 * h) + '" r="' + 0.24 * S + '" fill="currentColor"/>' +
        '<circle cx="' + x + '" cy="' + (b - 5 * h) + '" r="' + 0.24 * S + '" fill="currentColor"/>';
    }).join('');
  }

  systems.forEach(function (sys, sIndex) {
    // Page view: paginate() moved this system to its place on a page.
    if (pagePlan && pagePlan.startY[sIndex] != null) y = pagePlan.startY[sIndex];
    var stretch = sys.avail / sys.used;
    var last = sIndex === systems.length - 1;
    // A ragged last line, unless it is a cut that filled a full line (score.justifyLast).
    if (last && stretch > 1.45 && !model.score.justifyLast) stretch = 1;
    if (stretch < 1) stretch = 1;
    var ext = model.staves.map(function (_, si) { return extents(sys, si); });
    var hasAbove = sys.bars.some(function (bi) { var mt = model.barMeta[bi]; return mt.volta || mt.fine || mt.dc || sectionAt[bi]; });
    var bottoms = [];
    var top = y + (sIndex === 0 && model.score.tempoText ? 3.4 * S : 0.6 * S) + (hasAbove ? 3.6 * S : 0);
    model.staves.forEach(function (st, si) {
      if (hid(si)) { bottoms.push(null); return; }
      var above = Math.max(8, ext[si].hi) * h;
      var below = Math.max(0, -ext[si].lo) * h;
      var gapAbove = si === 0 ? above : Math.max(above, 2.5 * S);
      var bottom = top + gapAbove;
      if (grand && si > 0) {
        // Compare the two hands measure by measure. Combining the lowest
        // RH note in one measure with the highest LH stem in another adds
        // empty space that no actual pair of notes needs.
        var separation = Math.max.apply(null, sys.bars.map(function (bi) {
          var one = { bars: [bi], first: bi }, upper = extents(one, si - 1), lower = extents(one, si);
          return (Math.max(0, -upper.lo) + Math.max(8, lower.hi)) * h + 1.2 * S * vg;
        }));
        bottom = bottoms[si - 1] + separation;
      }
      bottoms.push(bottom);
      // Piano staves sit close; ensemble staves need clear air between parts.
      top = bottom + below + (si < model.staves.length - 1 ? (grand ? 1.2 : 2.6) * S * vg : 0);
    });
    bottoms = bottoms.map(function (b) { return b == null ? bottoms[firstShown] : b; });
    var shownBottoms = shownIdx.map(function (i) { return bottoms[i]; });
    var sysTop = bottoms[firstShown] - 8 * h, sysBottom = bottoms[lastShown];
    var staffInkBottom = sysBottom + Math.max(0, -ext[lastShown].lo) * h;
    var tabTop = staffInkBottom + 4.2 * S, tabGap = 1.65 * S;
    if (tabBars) sysBottom = tabTop + (tabConfig.tuning.length - 1) * tabGap;
    var aboveY = sysTop - Math.max(0, ext[firstShown].hi - 9) * h - 1.4 * S;
    var x0 = left, x1 = left + sys.header + sys.bars.reduce(function (s, bi) { return s + bars[bi].width * stretch; }, 0);
    if (!last || stretch > 1) x1 = Math.min(x1, width - 1.5 * S);
    var sysKey = model.barMeta[sys.first].key;
    var barRanges = grand ? [[sysTop, sysBottom]] : shownBottoms.map(function (bb) { return [bb - 8 * h, bb]; });

    if (windowed) out.push(separator);
    out.push('<g data-se-system="' + sIndex + '">');
    // Staff lines, clefs, key and time signatures.
    model.staves.forEach(function (st, si) {
      if (hid(si)) return;
      var b = bottoms[si], clef = st.clefAt[sys.first];
      for (var l = 0; l < 5; l++) out.push('<line x1="' + x0 + '" x2="' + x1 + '" y1="' + (b - l * S) + '" y2="' + (b - l * S) + '" stroke="' + ink + '" stroke-width="' + lineW + '" class="se-line"/>');
      out.push(M.clef(clef, x0 + 0.7 * S, b, h));
      out.push(keySig(sysKey, x0 + 3.6 * S, b, clef));
      if (sys.first === 0) out.push(timeSigAt(model.ts, x0 + 3.6 * S + keyW(sysKey) + 0.5 * S, b));
    });
    if (shownIdx.length > 1) {
      var bx = x0 - 0.2 * S;
      if (grand) {
        var hgt = sysBottom - sysTop;
        var sxB = Math.min(hgt / 1000, 3.2 * S / 250);
        out.push('<g class="mn-glyph" transform="translate(' + (bx - 70 * sxB - 0.35 * S) + ' ' + sysBottom + ') scale(' + sxB + ' ' + (-hgt / 1000) + ')"><path d="' + braceGlyph() + '" fill="currentColor"/></g>');
      } else {
        out.push('<rect x="' + (bx - 0.9 * S) + '" y="' + (sysTop - 0.5 * S) + '" width="' + (0.5 * S) + '" height="' + (sysBottom - sysTop + S) + '" fill="currentColor"/>');
      }
    }
    out.push('<line x1="' + x0 + '" x2="' + x0 + '" y1="' + sysTop + '" y2="' + sysBottom + '" stroke="' + ink + '" stroke-width="' + lineW + '"/>');
    if (sIndex === 0 && model.score.tempoText) {
      out.push('<text class="se-tempo" x="' + (x0 + 3.6 * S) + '" y="' + (aboveY - (hasAbove ? 3.7 * S : 0)) + '" font-size="' + (2.1 * S) + '">' + M.escape(model.score.tempoText) + '</text>');
    }
    if (tabBars) {
      out.push('<g class="se-tablature" aria-label="' + (tabConfig.tuning.length === 4 ? 'Bass tablature' : 'Guitar tablature') + '">');
      out.push('<text x="' + x0 + '" y="' + (tabTop - 1.3 * S) + '" font-size="' + S + '">' + M.escape(tabConfig.label || 'TAB') + '</text>');
      tabConfig.tuning.forEach(function (_, string) {
        var ty = tabTop + string * tabGap;
        out.push('<line class="se-line" x1="' + x0 + '" x2="' + x1 + '" y1="' + ty + '" y2="' + ty + '" stroke="currentColor" stroke-width="' + lineW + '"/>');
      });
      out.push('<text x="' + (x0 + S) + '" y="' + (tabTop + 3 * tabGap) + '" font-size="' + (1.3 * S) + '">TAB</text></g>');
    }
    var firstBarNo = barNumber(model, sys.bars[0]);
    if (firstBarNo > 1) out.push('<text class="se-barno" x="' + (x0 + 0.2 * S) + '" y="' + (sysTop - 1.0 * S - Math.max(0, ext[firstShown].hi - 9) * h) + '" font-size="' + (1.1 * S) + '">' + firstBarNo + '</text>');

    var bx0 = x0 + sys.header;
    var sysCols = [], systemEvents = [];
    var volta = null;
    sys.bars.forEach(function (bi, k) {
      var bar = bars[bi], bw = bar.width * stretch, meta = model.barMeta[bi];
      var barEvents = [];
      (windowed ? measureRects : out).push('<rect class="se-measure" data-measure="' + bi + '" x="' + bx0 + '" y="' + (sysTop - S) + '" width="' + bw + '" height="' + (sysBottom - sysTop + 2 * S) + '"/>');
      // Start-of-bar marks: repeat sign, key and time changes, clef changes.
      var lx = bx0 + 0.3 * S;
      if (meta.repStart) {
        out.push(repeatSign(lx - 0.3 * S + (k === 0 ? 0.4 * S : 0), 1, barRanges));
        out.push(repeatDots(lx + 1.15 * S + (k === 0 ? 0.4 * S : 0), shownBottoms));
        lx += 1.6 * S;
      }
      if (meta.keyChange) {
        if (k > 0) model.staves.forEach(function (st, si) { if (!hid(si)) out.push(keyChange(meta.prevKey, meta.key, lx, bottoms[si], st.clefAt[bi])); });
        lx += keyChangeUnits(meta.prevKey, meta.key, readableSize) * S;
      }
      if (meta.timeChange) { model.staves.forEach(function (st, si) { if (!hid(si)) out.push(timeSigAt(meta.ts, lx + 0.3 * S, bottoms[si])); }); lx += 2.8 * S; }
      if (bi > 0 && k > 0) model.staves.forEach(function (st, si) {
        if (!hid(si) && st.bars[bi].clefStart && st.bars[bi].clefStart !== st.clefAt[bi - 1]) out.push(smallClef(st.bars[bi].clefStart, lx + 0.2 * S, bottoms[si]));
      });
      // Endings (voltas) and section labels above the top staff.
      if (meta.volta) {
        if (!volta || volta.label !== meta.volta) {
          volta = { label: meta.volta, x: bx0 + 0.2 * S };
          out.push('<line x1="' + volta.x + '" x2="' + volta.x + '" y1="' + aboveY + '" y2="' + (aboveY + 1.6 * S) + '" stroke="currentColor" stroke-width="' + lineW + '"/>');
          out.push('<text class="se-volta" x="' + (volta.x + 0.5 * S) + '" y="' + (aboveY + 1.4 * S) + '" font-size="' + (1.15 * S) + '">' + meta.volta.replace('.', ', ') + '.</text>');
        }
        var endsHere = meta.repEnd || k === sys.bars.length - 1 || !model.barMeta[bi + 1] || model.barMeta[bi + 1].volta !== meta.volta;
        var xa = Math.max(volta.x, bx0), xb = bx0 + bw - 0.3 * S;
        out.push('<line x1="' + xa + '" x2="' + xb + '" y1="' + aboveY + '" y2="' + aboveY + '" stroke="currentColor" stroke-width="' + lineW + '"/>');
        if (endsHere && meta.repEnd) out.push('<line x1="' + xb + '" x2="' + xb + '" y1="' + aboveY + '" y2="' + (aboveY + 1.6 * S) + '" stroke="currentColor" stroke-width="' + lineW + '"/>');
        if (endsHere) volta = null;
      } else volta = null;
      if (sectionAt[bi]) {
        var lab = String(sectionAt[bi].label || '');
        var tw = Math.max(2.5, lab.length * 1.3 + 1.2) * S;
        var sy = aboveY - (meta.volta ? 2.2 * S : 0) - 0.6 * S;
        out.push('<g class="se-section"><rect x="' + (bx0 + 0.1 * S) + '" y="' + (sy - 2.2 * S) + '" width="' + tw + '" height="' + (2.6 * S) + '" rx="' + (0.35 * S) + '" fill="none" stroke="currentColor" stroke-width="' + (lineW * 1.6) + '"/>' +
          '<text x="' + (bx0 + 0.1 * S + tw / 2) + '" y="' + (sy - 0.25 * S) + '" font-size="' + (1.9 * S) + '" font-weight="700" text-anchor="middle">' + M.escape(lab) + '</text></g>');
      }
      if (meta.fine || meta.dc) {
        out.push('<text class="se-volta se-jump" x="' + (bx0 + bw - 0.4 * S) + '" y="' + (aboveY + 1.4 * S) + '" font-size="' + (1.15 * S) + '" text-anchor="end">' + (meta.dc ? 'D.C. al Fine' : 'Fine') + '</text>');
      }
      var sx = function (u) { return bx0 + (bar.whole ? bw * 0.5 - 0.9 * S : u * S * stretch); };
      bar.cols.forEach(function (c) { c.px = sx(c.x); sysCols.push({ t: model.barStart[bi] + c.t, x: c.px, sys: sIndex }); });
      model.staves.forEach(function (st, si) {
        var b = bottoms[si];
        var barModel = st.bars[bi];
        barModel.events.forEach(function (ev) {
          var col = bar.cols.find(function (c) { return Math.abs(c.t - ev.start) < EPS; });
          ev.x = ev.whole ? bx0 + bw / 2 - 0.7 * S : col.px + (ev.namedOffset || 0) * S;
          ev.namedAccAnchor = col ? col.px - (col.namedLeft || 0) * S : ev.x;
          ev.accW = col ? col.accW : 0;
          ev.bottom = b; ev.hiddenStaff = hid(si); ev.sys = sIndex; ev.sysEnd = x1; ev.sysStart = bx0;
          ev.i = evIndex++;
          if (model.violinFingerings?.has(ev)) ev.violinY = b - ext[si].violinHi * h - 0.8 * S;
          allEvents.push(ev);
          systemEvents.push(ev);
          barEvents.push(ev);
        });
        // Beams first, so stems know where to stop.
        if (!hid(si)) barModel.beams.forEach(function (g) { placeBeam(g, st.clef, b, S, h); });
      });
      var crossBeams = [];
      (expressions.crossBeams || []).forEach(function (spec) {
        if (spec.bar !== bi + 1 || !grand) return;
        var events = spec.notes.map(endpoint);
        if (events.some(function (e) { return !e; })) return;
        var upper = Math.min.apply(null, events.map(function (e) { return e.staff; }));
        var lower = Math.max.apply(null, events.map(function (e) { return e.staff; }));
        // A beam between the hands gives upper notes downward stems and
        // lower notes upward stems, preserving the one rhythmic group.
        var yy = (bottoms[upper] + bottoms[lower] - 4 * S) / 2;
        var g = { events: events, up: true, levels: 2, crossStaff: true };
        events.forEach(function (e) { e.up = e.staff !== upper; e.beam = g; });
        g.x0 = stemX(events[0], S); g.x1 = stemX(events[events.length - 1], S);
        g.at = function (x) { return yy - Math.min(S, (g.x1 - g.x0) * .12) * (x - g.x0) / (g.x1 - g.x0); };
        model.staves.forEach(function (st) {
          st.bars[bi].beams = st.bars[bi].beams.filter(function (b) { return !b.events.some(function (e) { return events.indexOf(e) >= 0; }); });
        });
        crossBeams.push(g);
      });
      model.staves.forEach(function (st, si) {
        if (hid(si)) return;
        var b = bottoms[si], barModel = st.bars[bi];
        // A dynamic goes under the lowest note sounding with it, whichever voice
        // carries the mark: under its own note it can land on a lower voice's head.
        var columnLow = {};
        barModel.events.forEach(function (ev) {
          if (ev.kind !== 'note' || ev.hidden) return;
          var k = ev.start.toFixed(6), y = b - ev.lo * h + (ev.up ? 2.2 : 4.6) * S;
          columnLow[k] = Math.max(columnLow[k] || -Infinity, y);
        });
        barModel.events.forEach(function (ev) { if (ev.dyn) ev.dynLow = columnLow[ev.start.toFixed(6)]; });
        barModel.events.forEach(function (ev) { out.push(drawEvent(ev, ev.clef || st.clef, b, S, h, model, readableSize)); });
        barModel.beams.forEach(function (g) { out.push(drawBeam(g, S)); });
        barModel.events.forEach(function (ev) { if (ev.tupletStart && !(ev.beam && ev.beam.crossStaff)) tupletDraws.push(ev.tupletStart); });
      });
      crossBeams.forEach(function (g) {
        out.push('<g class="se-cross-staff-beam">' + drawBeam(g, S) +
          '<text class="se-tuplet" x="' + ((g.x0 + g.x1) / 2) + '" y="' + (g.at((g.x0 + g.x1) / 2) - S) + '" font-size="' + (1.15 * S) + '" text-anchor="middle">3</text></g>');
      });
      if (tabBars) {
        tabBars[bi].forEach(function (group) {
          var col = bar.cols.find(function (c) { return Math.abs(c.t - group.start) < EPS; });
          group.notes.forEach(function (note) {
            var event = barEvents.find(function (ev) { return Math.abs(ev.start - group.start) < EPS && ev.kind === 'note' && ev.pitches.some(function (p) { return p.midi + (tabConfig.pitchShift || 0) === note.midi; }); });
            if (!event || !col) return;
            var tx = col.px + 0.65 * S, ty = tabTop + Math.max(0, note.string) * tabGap;
            var label = note.string < 0 ? '×' : String(note.fret), tw = Math.max(1.25, label.length * 0.85) * S;
            out.push('<g class="se-tab-note" data-i="' + event.i + '"><title>' + M.escape(note.string < 0 ? 'No available string' : 'String ' + (note.string + 1) + ', fret ' + note.fret + (note.tied ? ', held' : '')) + '</title>');
            out.push('<rect class="se-tab-bg" x="' + (tx - tw / 2) + '" y="' + (ty - 0.8 * S) + '" width="' + tw + '" height="' + (1.6 * S) + '" rx="' + (0.2 * S) + '"/>');
            out.push('<text x="' + tx + '" y="' + (ty + 0.48 * S) + '" font-size="' + (1.35 * S) + '" text-anchor="middle">' + label + '</text>');
            if (note.tied) out.push('<path d="M ' + (tx - 0.65 * S) + ' ' + (ty + 0.8 * S) + ' q ' + (0.65 * S) + ' ' + S + ' ' + (1.3 * S) + ' 0" fill="none" stroke="currentColor"/>');
            out.push('</g>');
          });
        });
        out.push('<line x1="' + (bx0 + bw) + '" x2="' + (bx0 + bw) + '" y1="' + tabTop + '" y2="' + sysBottom + '" stroke="currentColor" stroke-width="' + lineW + '"/>');
      }
      var xe = bx0 + bw;
      var final = bi === model.count - 1;
      // An excerpt that stops mid-piece ("ending": "open") ends on a plain barline.
      if (meta.repEnd) {
        out.push(repeatDots(xe - 1.85 * S, shownBottoms));
        out.push(repeatSign(xe, -1, barRanges));
      } else if (final && model.score.ending !== 'open') {
        out.push('<line x1="' + (xe - 0.75 * S) + '" x2="' + (xe - 0.75 * S) + '" y1="' + sysTop + '" y2="' + sysBottom + '" stroke="' + ink + '" stroke-width="' + lineW * 1.4 + '"/>');
        out.push('<rect x="' + (xe - 0.5 * S) + '" y="' + sysTop + '" width="' + (0.5 * S) + '" height="' + (sysBottom - sysTop) + '" fill="currentColor"/>');
      } else {
        barRanges.forEach(function (r) {
          out.push('<line x1="' + xe + '" x2="' + xe + '" y1="' + r[0] + '" y2="' + r[1] + '" stroke="' + ink + '" stroke-width="' + lineW * 1.4 + '"/>');
        });
        if (!grand && shownIdx.length > 1) out.push('<line x1="' + xe + '" x2="' + xe + '" y1="' + sysTop + '" y2="' + sysBottom + '" stroke="' + ink + '" stroke-width="' + lineW * 1.4 + '"/>');
      }
      sysCols.push({ t: model.barStart[bi] + model.staves[0].bars[bi].length, x: xe - 0.6 * S, sys: sIndex, barEnd: true });
      bx0 = xe;
    });
    // Expression marks belong to each system so screen and paginated print
    // share the same notation. Continue spans at system boundaries.
    function timeX(point) {
      var t = model.barStart[point.bar - 1] + (point.beat || 0);
      var cols = sysCols.filter(function (c) { return !c.barEnd; });
      if (t <= cols[0].t) return cols[0].x;
      for (var ci = 1; ci < sysCols.length; ci++) {
        var a = sysCols[ci - 1], z = sysCols[ci];
        if (t <= z.t + EPS && z.t > a.t) return a.x + (z.x - a.x) * (t - a.t) / (z.t - a.t);
      }
      return x1 - S;
    }
    (expressions.slurs || []).forEach(function (span) {
      var si = span.staff || 0;
      if (!covers(span, sys, si)) return;
      var a = endpoint(Object.assign({ staff: si }, span.from)), z = endpoint(Object.assign({ staff: si }, span.to));
      if (!a || !z) return;
      var segment = systemEvents.filter(function (ev) { return ev.staff === si && ev.kind === 'note' && ev.abs >= a.abs - EPS && ev.abs <= z.abs + EPS; });
      if (!segment.length) return;
      var below = span.side === 'below', dir = below ? 1 : -1;
      var yy = below ? Math.max.apply(null, segment.map(function (e) { return Math.max(e.bottom - e.lo * h, e.tipY || -Infinity); })) :
        Math.min.apply(null, segment.map(function (e) { return Math.min(e.bottom - e.hi * h, e.tipY || Infinity); }));
      yy += dir * 2 * S;
      var xa = a.sys === sIndex ? a.x + 0.6 * S : left + sys.header;
      var xz = z.sys === sIndex ? z.x + 0.6 * S : x1 - 0.4 * S;
      var arch = dir * 1.05 * S;
      out.push('<path class="se-slur" d="M' + xa + ' ' + yy + ' C' + (xa + (xz - xa) / 4) + ' ' + (yy + arch) + ' ' + (xz - (xz - xa) / 4) + ' ' + (yy + arch) + ' ' + xz + ' ' + yy + '" fill="none" stroke="currentColor" stroke-width="' + (0.13 * S) + '"/>');
    });
    function directionY(si) { return bottoms[si] - Math.min(0, ext[si].directionLo) * h + 2 * S; }
    (expressions.directions || []).forEach(function (d) {
      if (sys.bars.indexOf(d.bar - 1) < 0 || hid(d.staff || 0)) return;
      var xx = timeX(d), yy = directionY(d.staff || 0);
      out.push('<g class="se-direction">' + (d.dynamic ? dynamicGlyphs(d.dynamic, xx, yy, S) :
        '<text x="' + xx + '" y="' + (yy + 1.6 * S) + '" font-size="' + (1.2 * S) + '" font-style="italic">' + M.escape(d.text) + '</text>') + '</g>');
    });
    (expressions.hairpins || []).forEach(function (span) {
      var si = span.staff || 0;
      if (!covers(span, sys, si)) return;
      var xa = timeX(span.from), xz = timeX(span.to), yy = directionY(si) - 0.4 * S;
      var open = 0.5 * S, cresc = span.type === 'crescendo';
      // A continuation retains its open end when a hairpin crosses a line.
      var ha = cresc ? (span.from.bar < sys.first + 1 ? open * 0.4 : 0) : open;
      var hz = cresc ? open : (span.to.bar > sys.bars[sys.bars.length - 1] + 1 ? open * 0.4 : 0);
      out.push('<path class="se-hairpin" d="M' + xa + ' ' + (yy - ha) + ' L' + xz + ' ' + (yy - hz) + ' M' + xa + ' ' + (yy + ha) + ' L' + xz + ' ' + (yy + hz) + '" fill="none" stroke="currentColor" stroke-width="' + (0.12 * S) + '"/>');
    });
    out.push('</g>');
    var inkBottom = tabBars ? sysBottom + 2 * S : sysBottom + Math.max(0, -ext[lastShown].lo) * h + S;
    hl.push({ index: sIndex, first: sys.first, top: y, bottom: inkBottom, right: x1, cols: sysCols });
    y = inkBottom + 1.2 * S * vg;
  });

  // Ties need every event placed first (they can cross bars and systems).
  allEvents.forEach(function (ev) {
    if (!ev.tie || !ev.tieTo || ev.hiddenStaff) return;
    var tie = '<g data-se-from="' + ev.sys + '" data-se-to="' + ev.tieTo.sys + '">' + drawTie(ev, S, h, model) + '</g>';
    if (windowed) crossSystemTies.push({ from: ev.sys, to: ev.tieTo.sys, svg: tie });
    else out.push(tie);
  });
  if (windowed) {
    // Decorations that belong to a single system are mounted alongside its notes.
    var decorations = systems.map(function () { return []; });
    tupletDraws.forEach(function (tp) {
      decorations[tp.events[0].sys].push(drawTuplet(tp, S, h));
    });
    var chunks = shareGlyphs(out.join(''), model.id).split(separator);
    return {
      svg: chunks[0] + measureRects.join(''), height: pagePlan ? pagePlan.height : Math.ceil(y + S), width: width, systems: hl, events: allEvents, S: S,
      notation: hl.map(function (_, i) { return chunks[i + 1] + decorations[i].join(''); }),
      ties: crossSystemTies
    };
  }
  tupletDraws.forEach(function (tp) { out.push('<g data-se-system="' + tp.events[0].sys + '">' + drawTuplet(tp, S, h) + '</g>'); });

  var height = pagePlan ? pagePlan.height : Math.ceil(y + S);
  return { svg: shareGlyphs(out.join(''), model.id), height: height, width: width, systems: hl, events: allEvents, S: S };
}

// Page view: lay engraved systems out on portrait US Letter sheets, the way a printed edition
// (or MuseScore's page view) does. The layout's width is the 7.5in between the side margins.
// Systems never straddle a sheet; full sheets spread their systems down the page (capped, so a
// sheet with two systems doesn't look exploded). Pure: returns where each system starts, and the
// sheets, in layout units. Page k's sheet starts at gap/2 + k * (height + gap), so the stack of
// sheets begins at y = 0 with half a gap above the first.
function paginate(layout, options) {
  options = options || {};
  var inch = layout.width / 7.5, S = layout.S;
  var page = {
    width: 8.5 * inch, height: 11 * inch, gap: 0.35 * inch,
    marginTop: 0.55 * inch, marginBottom: 0.6 * inch, title: options.title ? 1.23 * inch : 0, inch: inch
  };
  page.x = -(page.width - layout.width) / 2;   // centres the staves on the sheet
  var systems = layout.systems, between = 1.2 * S * layoutPrefs.vgap, sheets = [], startY = [];
  var sheet = null, cursor = 0;
  function open() {
    var top = sheet ? sheet.top + sheet.height + page.gap : page.gap / 2;
    sheet = { top: top, height: page.height, systems: [] };
    sheets.push(sheet);
    cursor = top + page.marginTop + (sheets.length === 1 ? page.title : 0);
  }
  open();
  systems.forEach(function (system, i) {
    var tall = system.bottom - system.top;
    if (sheet.systems.length && cursor + tall > sheet.top + page.height - page.marginBottom) open();
    startY[i] = cursor;
    sheet.systems.push(i);
    cursor += tall + between;
    // A system taller than a sheet (a big orchestral page) gets a taller sheet rather than clipping.
    sheet.height = Math.max(sheet.height, cursor - between - sheet.top + page.marginBottom);
  });
  sheets.forEach(function (s, k) {
    if (k === sheets.length - 1 || s.systems.length < 2) return;
    var last = s.systems[s.systems.length - 1];
    var spare = s.top + s.height - page.marginBottom - (startY[last] + systems[last].bottom - systems[last].top);
    var each = Math.max(0, Math.min(spare / (s.systems.length - 1), layoutPrefs.spread ? 6 * S : 0));
    s.systems.forEach(function (i, n) { startY[i] += n * each; });
  });
  var end = sheets[sheets.length - 1];
  sheets.forEach(function (s) { s.first = s.systems[0]; s.last = s.systems[s.systems.length - 1]; });
  return { startY: startY, sheets: sheets, page: page, height: Math.ceil(end.top + end.height + page.gap / 2) };
}

// Each glyph outline is defined once and reused (<use>): a whole symphony movement would otherwise
// repeat the same notehead path thousands of times.
function shareGlyphs(svg, id) {
  var ids = {}, defs = [], n = 0, prefix = 'sg-' + String(id || 'score').replace(/[^a-z0-9-]/gi, '') + '-';
  var body = svg.replace(/<path d="([^"]{40,})" fill="currentColor" stroke="none"\/>/g, function (all, d) {
    if (!ids[d]) { ids[d] = prefix + (n++); defs.push('<path id="' + ids[d] + '" d="' + d + '" fill="currentColor" stroke="none"/>'); }
    return '<use href="#' + ids[d] + '"/>';
  });
  // Coordinates to a tenth of a unit (glyph scale factors keep three significant figures).
  body = body.replace(/-?\d+\.\d{3,}/g, function (num) {
    var v = parseFloat(num), a = Math.abs(v);
    return a >= 10 ? String(Math.round(v * 10) / 10) : a >= 1 ? String(Math.round(v * 100) / 100) : String(+v.toPrecision(3));
  });
  return (defs.length ? '<defs>' + defs.join('') + '</defs>' : '') + body;
}

// Tuplet number centred over (or under) its notes.
function drawTuplet(tp, S, h) {
  var evs = tp.events.filter(function (e) { return e.x != null && !e.hidden; });
  // Importers also use ratios for an isolated note's exact playback duration.
  // These are not visible tuplet groups (e.g. a lone 9:4 or 15:8 note).
  if (evs.filter(function (e) { return e.kind === 'note'; }).length < 2) return '';
  var notes = evs.filter(function (e) { return e.kind === 'note'; });
  var up = notes.length ? notes[0].up : true;
  var xa = evs[0].x, xb = evs[evs.length - 1].x + (evs[evs.length - 1].headW || 1.2 * S);
  var y;
  if (up) {
    y = Math.min.apply(null, evs.map(function (e) { return e.kind === 'note' ? Math.min(e.tipY != null ? e.tipY : e.bottom - e.hi * h, e.bottom - e.hi * h) : e.bottom - 8 * h; })) - 0.7 * S;
  } else {
    y = Math.max.apply(null, evs.map(function (e) { return e.kind === 'note' ? Math.max(e.tipY != null ? e.tipY : e.bottom - e.lo * h, e.bottom - e.lo * h) : e.bottom; })) + 1.6 * S;
  }
  return '<text class="se-tuplet" x="' + ((xa + xb) / 2) + '" y="' + y + '" font-size="' + (1.15 * S) + '" text-anchor="middle">' + tp.n + '</text>';
}

var BRACE = null;
function braceGlyph() {
  if (!BRACE) {
    var g = root.MusicNotation.glyph('brace', 0, 0, 250);
    BRACE = /d="([^"]+)"/.exec(g)[1];
  }
  return BRACE;
}

function headName(ev) { return ev.base >= 4 ? 'whole' : ev.base >= 2 ? 'half' : 'quarter'; }
function headW(ev, S) {
  if (root.MusicNotation.preferences.pitchNames) return (ev.base >= 4 ? 2.1 : 1.84) * S;
  return (ev.base >= 4 ? 426 : 295) / 250 * S;
}
function durationLabel(ev) {
  if (ev.whole || ev.base >= 4) return 'whole note';
  var name = ev.base >= 2 ? 'half' : ev.base >= 1 ? 'quarter' : ev.base >= 0.5 ? 'eighth' : ev.base >= 0.25 ? 'sixteenth' : ev.base >= 0.125 ? 'thirty-second' : 'sixty-fourth';
  return name + (ev.dots ? ' dotted' : '') + ' note';
}
function eventLabel(ev, model) {
  var bar = model.pickup && ev.bar === 0 ? 'pickup' : 'bar ' + barNumber(model, ev.bar);
  var at = 'beat ' + Math.round((ev.start + 1) * 100) / 100;
  var name = function (p) { return root.MusicNotation.pitchName(p); };
  var pitches = ev.kind === 'rest' ? 'rest' : ev.pitches.map(name).join(' plus ');
  var extra = (ev.tuplet ? ', in a group of ' + ev.tuplet.n : '') +
    (ev.graces ? ', after grace note ' + ev.graces.map(function (g) { return g.pitches.map(name).join(' plus '); }).join(' and ') : '') +
    (ev.orn ? ', ' + ev.orn.map(function (o) { return { tr: 'trill', mord: 'mordent', turn: 'turn', '.': 'staccato', '>': 'accent', '-': 'tenuto' }[o]; }).join(', ') : '');
  return pitches + ', ' + durationLabel(ev) + ', ' + bar + ', ' + at + extra;
}

// Stem tip y for an unbeamed note.
function stemTip(ev, b, S, h) {
  var y = ev.up ? b - ev.hi * h - 3.5 * S : b - ev.lo * h + 3.5 * S;
  // Notes far outside the staff stretch their stem back to the middle line.
  if (ev.up && y > b - 4 * h) y = b - 4 * h;
  if (!ev.up && y < b - 4 * h) y = b - 4 * h;
  return y;
}

function placeBeam(g, clef, b, S, h) {
  var evs = g.events, first = evs[0], last = evs[evs.length - 1];
  var dx = last.x - first.x || 1;
  var levels = Math.max.apply(null, evs.map(function (e) { return Math.round(Math.log2(1 / e.base)); }));
  var minStem = levels >= 2 ? 3.0 * S + (levels - 2) * 0.75 * S : 2.75 * S;
  var noteY = function (e) { return g.up ? b - e.hi * h : b - e.lo * h; };
  var ya = noteY(first) + (g.up ? -3.5 : 3.5) * S, yb = noteY(last) + (g.up ? -3.5 : 3.5) * S;
  // A long ascending run must not turn into a diagonal ladder of stems.
  // Limit the total beam rise as well as its angle; stem clearance follows below.
  var maxSlope = Math.min(0.18, S / Math.abs(dx));
  var slope = Math.max(-maxSlope, Math.min(maxSlope, (yb - ya) / dx));
  var mono = true;
  for (var i = 1; i < evs.length; i++) {
    var d = noteY(evs[i]) - noteY(evs[i - 1]);
    if (i > 1 && Math.sign(d) !== Math.sign(noteY(evs[1]) - noteY(evs[0]))) mono = false;
  }
  if (!mono || Math.abs(noteY(last) - noteY(first)) < h * 0.5) slope = 0;
  var x0 = stemX(first, S), x1s = stemX(last, S);
  var offset = 0;
  evs.forEach(function (e) {
    var by = ya + slope * (stemX(e, S) - x0);
    var need = g.up ? (noteY(e) - minStem) - by : by - (noteY(e) + minStem);
    if (need < 0) offset = g.up ? Math.min(offset, need) : Math.max(offset, -need);
  });
  var base = ya + offset;
  g.at = function (x) { return base + slope * (x - x0); };
  g.x0 = x0; g.x1 = x1s; g.levels = levels;
}

function stemX(ev, S) {
  var w = headW(ev, S);
  return ev.up ? ev.x + w - 0.06 * S : ev.x + 0.06 * S;
}

function drawBeam(g, S) {
  var t = 0.5 * S, gap = 0.75 * S, dir = g.up ? 1 : -1, out = '';
  function bar(xa, xb, lvl) {
    var ya = g.at(xa) + dir * gap * lvl, yb = g.at(xb) + dir * gap * lvl;
    return '<path class="se-beam" d="M' + xa + ' ' + ya + 'L' + xb + ' ' + yb + 'L' + xb + ' ' + (yb + dir * t) + 'L' + xa + ' ' + (ya + dir * t) + 'Z" fill="currentColor"/>';
  }
  out += bar(g.x0, g.x1, 0);
  var evs = g.events;
  [0.25, 0.125, 0.0625, 0.03125].forEach(function (lim, li) {
    for (var i = 0; i < evs.length; i++) {
      if (evs[i].base > lim) continue;
      var j = i;
      // Keep the primary compound beat intact, but expose its eighth-note
      // subdivisions in secondary beams (and quarter beats in simple time).
      var subdivision = g.unit >= 1.5 ? 0.5 : (g.unit || 1);
      while (j + 1 < evs.length && evs[j + 1].base <= lim &&
          Math.floor((evs[j + 1].start + EPS) / subdivision) === Math.floor((evs[i].start + EPS) / subdivision)) j++;
      if (j > i) out += bar(stemX(evs[i], S), stemX(evs[j], S), li + 1);
      else {
        var sx = stemX(evs[i], S), toLeft = i > 0 && (i === evs.length - 1 || evs[i - 1].base > evs[i].base);
        out += toLeft ? bar(sx - 1.1 * S, sx, li + 1) : bar(sx, sx + 1.1 * S, li + 1);
      }
      i = j;
    }
  });
  return out;
}

function dynamicGlyphs(text, x, y, S) {
  var M = root.MusicNotation, adv = { p: 365, m: 437, f: 364 }, names = { p: 'dynamicPiano', m: 'dynamicMezzo', f: 'dynamicForte' };
  var out = '', dx = x;
  text.split('').forEach(function (c) { out += M.glyph(names[c], dx, y, S); dx += adv[c] / 250 * S * 0.92; });
  return out;
}

// Grace notes: small heads with slashed stems, left of the main note (and its accidentals).
function drawGraces(ev, clef, b, S, h) {
  var M = root.MusicNotation, out = '', gs = 0.66 * S, gx = ev.x - (ev.accW || 0) * S - graceUnits(ev) * S;
  ev.graces.forEach(function (g) {
    var accs = g.pitches.filter(function (p) { return p.showAcc !== null; });
    if (accs.length) gx += 0.85 * S;
    var steps = g.pitches.map(function (p) { return stepOf(p, clef); });
    accs.forEach(function (p) { out += M.accidental(p.showAcc, gx - 0.8 * S, b - stepOf(p, clef) * h, gs); });
    steps.forEach(function (st) {
      M.ledgerSteps(st).forEach(function (ls) { out += '<line x1="' + (gx - 0.25 * S) + '" x2="' + (gx + 1.0 * S) + '" y1="' + (b - ls * h) + '" y2="' + (b - ls * h) + '" stroke="currentColor" stroke-width="' + 0.12 * S + '"/>'; });
      out += M.glyph('quarter', gx, b - st * h, gs);
    });
    var hiY = b - Math.max.apply(null, steps) * h, loY = b - Math.min.apply(null, steps) * h;
    var sx = gx + 295 / 250 * gs - 0.04 * S, tip = hiY - 2.5 * S;
    out += '<line x1="' + sx + '" x2="' + sx + '" y1="' + loY + '" y2="' + tip + '" stroke="currentColor" stroke-width="' + 0.09 * S + '"/>';
    if (g.base <= 0.5) out += M.glyph('flag8Up', sx - 0.04 * S, tip, gs);
    if (g.base <= 0.25) out += M.glyph('flag8Up', sx - 0.04 * S, tip + 0.75 * S, gs);
    out += '<line x1="' + (sx - 0.55 * S) + '" x2="' + (sx + 0.75 * S) + '" y1="' + (tip + 1.7 * S) + '" y2="' + (tip + 0.6 * S) + '" stroke="currentColor" stroke-width="' + 0.09 * S + '"/>';
    gx += 1.15 * S;
  });
  return '<g class="se-grace">' + out + '</g>';
}

// Ornaments above the note; articulations next to the head, away from the stem.
function drawOrnaments(ev, b, S, h) {
  var out = '', cx = ev.x + (ev.headW || 1.2 * S) / 2;
  var top = Math.min(b - 9 * h, ev.kind === 'note' ? Math.min(b - ev.hi * h - 1.4 * S, ev.up && ev.tipY != null ? ev.tipY - 0.8 * S : Infinity) : Infinity);
  if (ev.fermata) top -= 2 * S;
  ev.orn.forEach(function (o) {
    if (o === 'tr') { out += '<text class="se-orn" x="' + cx + '" y="' + top + '" font-size="' + (1.35 * S) + '" text-anchor="middle">tr</text>'; top -= 1.6 * S; }
    else if (o === 'mord' || o === 'turn') {
      var w = 1.0 * S, yy = top - 0.4 * S;
      out += o === 'mord'
        ? '<path d="M' + (cx - w) + ' ' + yy + 'l' + (w / 2) + ' ' + (-0.6 * S) + 'l' + (w / 2) + ' ' + (0.6 * S) + 'l' + (w / 2) + ' ' + (-0.6 * S) + 'l' + (w / 2) + ' ' + (0.6 * S) + '" fill="none" stroke="currentColor" stroke-width="' + 0.16 * S + '"/><line x1="' + cx + '" x2="' + cx + '" y1="' + (yy - 0.9 * S) + '" y2="' + (yy + 0.3 * S) + '" stroke="currentColor" stroke-width="' + 0.12 * S + '"/>'
        : '<path d="M' + (cx - w) + ' ' + yy + 'c' + (0.2 * S) + ' ' + (-0.9 * S) + ' ' + (0.9 * S) + ' ' + (-0.6 * S) + ' ' + w + ' 0s' + (0.8 * S) + ' ' + (0.6 * S) + ' ' + w + ' 0" fill="none" stroke="currentColor" stroke-width="' + 0.16 * S + '"/>';
      top -= 1.6 * S;
    } else if (ev.kind === 'note') {
      var below = ev.up, hy = below ? b - ev.lo * h + 1.3 * S : b - ev.hi * h - 1.3 * S;
      if (o === '.') out += '<circle cx="' + cx + '" cy="' + hy + '" r="' + 0.2 * S + '" fill="currentColor"/>';
      else if (o === '-') out += '<line x1="' + (cx - 0.6 * S) + '" x2="' + (cx + 0.6 * S) + '" y1="' + hy + '" y2="' + hy + '" stroke="currentColor" stroke-width="' + 0.16 * S + '"/>';
      else if (o === '>') out += '<path d="M' + (cx - 0.7 * S) + ' ' + (hy - 0.4 * S) + 'L' + (cx + 0.7 * S) + ' ' + hy + 'L' + (cx - 0.7 * S) + ' ' + (hy + 0.4 * S) + '" fill="none" stroke="currentColor" stroke-width="' + 0.14 * S + '"/>';
    }
  });
  return out;
}

function rightHandStaff(staff) {
  var label = staff.label || '';
  if (/left/i.test(label)) return false;
  if (/right/i.test(label)) return true;
  if (/accompaniment/i.test(label)) return false;
  if (/lead|melody/i.test(label)) return true;
  if (/\bbass\b/i.test(label)) return false;
  return staff.clef !== 'bass';
}

function drawEvent(ev, clef, b, S, h, model, readableSize) {
  var M = root.MusicNotation;
  var out = '<g class="se-ev" data-i="' + ev.i + '">';
  var lw = 0.12 * S;
  if (ev.clefChange) {
    var cx0 = ev.x - ((ev.accW || 0) + graceUnits(ev) + 2.2) * S + 0.1 * S;
    out += '<g class="se-clef-change">' + M.glyph(ev.clefChange, cx0, b - M.clefs[ev.clefChange].anchor * h, 2 * h * 0.72) + '</g>';
  }
  if (ev.fingering) {
    var above = rightHandStaff(model.staves[ev.staff]);
    var step = above ? Math.max(8, ev.hi + (ev.up ? 7 : 1)) : Math.min(0, ev.lo - (ev.up ? 1 : 7));
    var fingerY = b - step * h + (above ? -2 : 3) * S;
    out += '<text class="se-fingering" x="' + (ev.x + headW(ev, S) / 2) + '" y="' + fingerY + '" font-size="' + S + '" text-anchor="middle">' + ev.fingering + '</text>';
  }
  var violin = model.violinFingerings?.get(ev);
  if (violin) {
    out += '<text class="se-violin-finger" x="' + (ev.x + headW(ev, S) / 2) + '" y="' +
      ev.violinY + '" font-size="' + (1.08 * S) + '" text-anchor="middle" aria-label="' + M.escape(violin.description) +
      '">' + (violin.review ? '†' : violin.finger) + '<title>' + M.escape(violin.description) + '</title></text>';
  }
  if (ev.graces) out += drawGraces(ev, clef, b, S, h);
  if (ev.hidden) { ev.headX = ev.x; ev.headY = b - 4 * h; return out + '</g>'; }
  if (ev.kind === 'rest') {
    var mid = b - ev.restStep * h;
    if (ev.whole || ev.base >= 4) out += M.glyph('restWhole', ev.x, b - 6 * h, S);
    else if (ev.base >= 2) out += M.glyph('restHalf', ev.x, mid, S);
    else out += M.glyph(ev.base >= 1 ? 'restQuarter' : ev.base >= 0.5 ? 'rest8' : ev.base >= 0.25 ? 'rest16' : ev.base >= 0.125 ? 'rest32' : ev.base >= 0.0625 ? 'rest64' : 'rest128', ev.x, mid, S);
    for (var rd = 0; rd < ev.dots; rd++) out += '<circle cx="' + (ev.x + (1.6 + rd * 0.55) * S) + '" cy="' + (mid - h) + '" r="' + 0.18 * S + '" fill="currentColor"/>';
    ev.headX = ev.x; ev.headY = mid;
  } else {
    var w = headW(ev, S), name = headName(ev), namedHeads = '';
    var keyAlt = M.preferences.pitchNames ? keyAlters(model.barMeta[ev.bar].key) : null;
    // Heads: seconds in a chord sit on the far side of the stem.
    var ps = ev.pitches.slice(), shifted = {};
    if (ev.up) {
      for (var i = 1; i < ps.length; i++) if (ps[i].diatonic - ps[i - 1].diatonic === 1 && !shifted[i - 1]) shifted[i] = 1;
    } else {
      for (var j = ps.length - 2; j >= 0; j--) if (ps[j + 1].diatonic - ps[j].diatonic === 1 && !shifted[j + 1]) shifted[j] = -1;
    }
    // Ledger lines.
    var steps = ps.map(function (p) { return stepOf(p, clef); });
    var ledg = {};
    steps.forEach(function (s, k) {
      M.ledgerSteps(s).forEach(function (ls) {
        var xx = ev.x + (shifted[k] || 0) * (w - lw);
        ledg[ls] = ledg[ls] ? [Math.min(ledg[ls][0], xx), Math.max(ledg[ls][1], xx)] : [xx, xx];
      });
    });
    Object.keys(ledg).forEach(function (ls) {
      var yy = b - ls * h;
      out += '<line x1="' + (ledg[ls][0] - 0.4 * S) + '" x2="' + (ledg[ls][1] + w + 0.4 * S) + '" y1="' + yy + '" y2="' + yy + '" stroke="currentColor" stroke-width="' + 0.16 * S + '"/>';
    });
    // Accidentals, stacked into columns so they never collide.
    var accCols = [], accBacks = [], accGlyphs = [];
    var accLeft = ev.x - 0.3 * S - (Object.keys(shifted).some(function (k) { return shifted[k] < 0; }) ? w : 0);
    if (M.preferences.pitchNames) accLeft = ev.namedAccAnchor - .3 * S;
    for (var a = ps.length - 1; a >= 0; a--) {
      if (ps[a].showAcc === null) continue;
      var col = 0;
      while (accCols[col] && accCols[col].some(function (s) { return Math.abs(s - steps[a]) < 6; })) col++;
      if (M.preferences.pitchNames) col = ps[a].namedAccColumn || 0;
      (accCols[col] = accCols[col] || []).push(steps[a]);
      var aw = ps[a].showAcc === 0 ? 0.68 : ps[a].showAcc < 0 ? 0.9 : 1.0;
      var accScale = readableSize ? 1.3 : 1;
      var ax = accLeft - aw * accScale * S - col * (readableSize ? 1.5 : 1.15) * S;
      var ay = b - steps[a] * h;
      if (readableSize) accBacks.push('<rect class="se-accidental-back" x="' + (ax - 0.1 * S) + '" y="' + (ay - 1.8 * S) +
        '" width="' + ((aw * accScale + 0.2) * S) + '" height="' + (3.6 * S) + '" rx="' + (0.1 * S) + '"/>');
      accGlyphs.push(M.accidental(ps[a].showAcc, ax, ay, accScale * S));
    }
    out += accBacks.join('') + accGlyphs.join('');
    ps.forEach(function (p, k) {
      var px = ev.x + (shifted[k] || 0) * (w - lw), py = b - steps[k] * h;
      if (M.preferences.pitchNames) {
        // Draw heads after stems and beams, as in the Fake Book, so the
        // colored oval and its letter remain unobscured.
        namedHeads += M.namedHead(p, px + w / 2, py, ev.base, keyAlt[p.l], S, 'se-nhead', M.preferences.noteColors);
      } else out += '<g class="se-notehead"' + (M.preferences.noteColors ? ' style="color:' + M.solfegeColor(p) + '"' : '') + '>' +
        M.glyph(name, px, py, S, 'se-head') + '</g>';
    });
    // Dots.
    if (ev.dots) {
      var dotX = ev.x + w + 0.5 * S + (Object.keys(shifted).some(function (k) { return shifted[k] > 0; }) ? w : 0);
      var used = {};
      steps.forEach(function (s) {
        var ds = s % 2 === 0 ? s + 1 : s;
        if (used[ds]) return;
        used[ds] = 1;
        for (var d = 0; d < ev.dots; d++) out += '<circle cx="' + (dotX + d * 0.55 * S) + '" cy="' + (b - ds * h) + '" r="' + 0.18 * S + '" fill="currentColor"/>';
      });
    }
    // Stem and flag.
    if (ev.base < 4) {
      var sx = stemX(ev, S);
      var from = ev.up ? b - ev.lo * h : b - ev.hi * h;
      var tip = ev.beam ? ev.beam.at(sx) + (ev.beam.crossStaff && !ev.up ? 1.25 * S : 0) : stemTip(ev, b, S, h);
      out += '<line class="se-stem" x1="' + sx + '" x2="' + sx + '" y1="' + from + '" y2="' + tip + '" stroke="currentColor" stroke-width="' + lw + '"/>';
      if (!ev.beam && ev.base <= 0.5) {
        var fl = ev.base <= 0.03125 ? '128' : ev.base <= 0.0625 ? '64' : ev.base <= 0.125 ? '32' : ev.base <= 0.25 ? '16' : '8';
        out += M.glyph('flag' + fl + (ev.up ? 'Up' : 'Down'), sx - (ev.up ? 0.06 * S : 0.06 * S), tip, S);
      }
      ev.tipY = tip;
    }
    out += namedHeads;
    ev.headX = ev.x; ev.headW = w; ev.steps = steps; ev.shifted = shifted;
  }
  if (ev.fermata) {
    var fy = Math.min(b - 10 * h, ev.kind === 'note' ? Math.min(b - ev.hi * h - 1.6 * S, ev.up && ev.tipY != null ? ev.tipY - 0.8 * S : Infinity) : Infinity);
    out += M.glyph('fermataAbove', ev.x + (ev.headW || 1.2 * S) / 2 - 1.2 * S, fy, S);
  }
  if (ev.orn) out += drawOrnaments(ev, b, S, h);
  if (ev.dyn) {
    var lowest = ev.kind === 'note' ? Math.max(b + 2.4 * S, b - ev.lo * h + (ev.up ? 2.2 : 4.6) * S) : b + 2.4 * S;
    if (ev.dynLow != null) lowest = Math.max(lowest, ev.dynLow);
    out += dynamicGlyphs(ev.dyn, ev.x - 0.2 * S, lowest, S);
  }
  return out + '</g>';
}

function drawTie(ev, S, h) {
  var next = ev.tieTo, out = '';
  ev.pitches.forEach(function (p, k) {
    if (!tiesFrom(ev, p)) return;
    var k2 = next.pitches.findIndex(function (q) { return q.midi === p.midi; });
    if (k2 < 0) return;
    var y1 = ev.bottom - ev.steps[k] * h;
    var below = ev.tieSide ? ev.tieSide === 'below' : ev.stem ? ev.stem === "down" : ev.pitches.length > 1 ? k < ev.pitches.length / 2 : ev.up;
    var dir = below ? 1 : -1;
    var xa = ev.headX + ev.headW + 0.15 * S;
    var segs = [];
    if (next.sys === ev.sys) segs.push([xa, next.headX - 0.15 * S]);
    else { segs.push([xa, ev.sysEnd - 0.3 * S]); segs.push([next.sysStart - 1.2 * S, next.headX - 0.15 * S, next]); }
    segs.forEach(function (sg) {
      var yy = sg[2] ? next.bottom - next.steps[k2] * h : y1;
      var x0 = sg[0], x1 = sg[1], dy = dir * (0.55 * S + 0.04 * (x1 - x0)), oy = dir * 0.6 * S;
      var th = 0.18 * S;
      out += '<path class="se-tie" d="M' + x0 + ' ' + (yy + oy) + 'C' + (x0 + (x1 - x0) * 0.25) + ' ' + (yy + oy + dy) + ' ' + (x0 + (x1 - x0) * 0.75) + ' ' + (yy + oy + dy) + ' ' + x1 + ' ' + (yy + oy) +
        'C' + (x0 + (x1 - x0) * 0.75) + ' ' + (yy + oy + dy - dir * th) + ' ' + (x0 + (x1 - x0) * 0.25) + ' ' + (yy + oy + dy - dir * th) + ' ' + x0 + ' ' + (yy + oy) + 'Z" fill="currentColor"/>';
    });
  });
  return out;
}

export { rightHandStaff, layoutPrefs, saveLayoutPrefs, hiddenStaves, engrave, paginate, eventLabel };
