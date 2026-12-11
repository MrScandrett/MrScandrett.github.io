/* LineArrayModel: the physics behind the Line Array PA lesson (no DOM).
 *
 * A side section (x = metres out from the stage lip, y = metres above the floor) of a
 * venue with a PA at x ≈ 0. Every loudspeaker is a source with a position, an aim and a
 * directivity; the sound at any point is the coherent (complex) sum of all of them,
 * e^{-ikr}/r spreading plus air absorption, averaged in energy over a band of
 * frequencies. That one sum is enough to show the real behaviour of a line array:
 * boxes that couple into one tall source, −3 dB per doubling in the near field,
 * splay angles that spread the coverage, and lobes when the curve is wrong.
 * Free field: no floor or wall reflections.
 *
 * Tested in tests/line-array-model.test.mjs. Used by assets/js/lessons/line-array-lab.js.
 */
var LineArrayModel = (function () {
  var C = 343; // speed of sound, m/s at 20 °C
  var DEG = Math.PI / 180;
  var MAX_SPLAY = 10; // most rigging frames stop at 10° between boxes

  /* Side sections. ear(x) is ear height of the audience at x. */
  var VENUES = {
    cafe: {
      label: 'Coffee house', depth: 14, height: 4.2, stageH: 0.4, audStart: 2, audEnd: 13,
      ear: function () { return 1.2; }, crowd: 'seated', size: 'about 60 people'
    },
    hall: {
      label: 'Multipurpose room', depth: 21, height: 6, stageH: 0.6, audStart: 2.5, audEnd: 19,
      ear: function () { return 1.65; }, crowd: 'standing', size: 'about 250 people'
    },
    gym: {
      label: 'School gym', depth: 32, height: 9, stageH: 0.9, audStart: 3, audEnd: 30,
      ear: function () { return 1.65; }, crowd: 'standing', size: 'about 600 people'
    },
    theatre: {
      label: 'Raked theatre', depth: 34, height: 14, stageH: 1, audStart: 3, audEnd: 32,
      ear: function (x) { return 1.15 + Math.max(0, Math.min(1, (x - 4) / 28)) * 6.4; },
      crowd: 'seated', size: 'about 900 seats'
    },
    festival: {
      label: 'Festival field', depth: 90, height: 30, stageH: 1.8, audStart: 5, audEnd: 85,
      ear: function () { return 1.65; }, crowd: 'standing', size: '10,000+ people'
    }
  };

  /* The four families of PA in the lesson. */
  var SYSTEMS = {
    point: {
      label: 'Point source', boxes: [1, 1], boxDefault: 1, trim: [1.6, 3.2], trimDefault: 2.4,
      note: 'One two-way box on a stand: a woofer and a horn.'
    },
    column: {
      label: 'Column + sub', boxes: [1, 3], boxDefault: 2, trim: [0, 0], trimDefault: 0,
      note: 'A sub on the floor, a pole, and a tower of small drivers 7 cm apart.'
    },
    ground: {
      label: 'Ground stack', boxes: [2, 8], boxDefault: 4, trim: [1.2, 2.4], trimDefault: 1.4,
      note: 'Compact line-array boxes stacked on the subwoofers.'
    },
    flown: {
      label: 'Flown array', boxes: [4, 16], boxDefault: 10, trim: [4, 16], trimDefault: 9,
      note: 'Large-format boxes hung from a bumper on chain motors.'
    }
  };

  var BOX = {
    flown: { h: 0.42, d: 0.62, spl: 127 },
    ground: { h: 0.3, d: 0.48, spl: 121 }
  };
  var COLUMN = { seg: 0.7, pitch: 0.07, bottom: 0.95, spl: 94 };
  var POINT = { h: 0.62, d: 0.38, spl: 118 };
  // Continuous (not peak) output at 1 m: about 10 dB under the spec-sheet peak.
  var SUB_SPL = { point: 0, column: 118, ground: 126, flown: 131 };

  /* Air absorption, dB per metre (20 °C, 50 % RH, after ISO 9613-1), log-log interpolated. */
  var AIR = [[63, 0.0001], [125, 0.0004], [250, 0.0011], [500, 0.0024], [1000, 0.0045], [2000, 0.0092], [4000, 0.0283], [8000, 0.101]];
  function airDbPerM(f) {
    if (f <= AIR[0][0]) return AIR[0][1];
    for (var i = 1; i < AIR.length; i++) {
      if (f <= AIR[i][0]) {
        var a = AIR[i - 1], b = AIR[i];
        var t = Math.log(f / a[0]) / Math.log(b[0] / a[0]);
        return Math.exp(Math.log(a[1]) + t * Math.log(b[1] / a[1]));
      }
    }
    return AIR[AIR.length - 1][1];
  }

  /* Five frequencies spread across one octave around the band centre. */
  function bandFreqs(fc, n) {
    n = n || 5;
    var out = [];
    for (var i = 0; i < n; i++) out.push(fc * Math.pow(2, (i - (n - 1) / 2) / (n - 1)));
    return out;
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* Splay angles (degrees, one per joint) for n boxes, a curve shape and a total. */
  function splays(n, curve, total) {
    var joints = Math.max(0, n - 1);
    var out = [];
    if (!joints) return out;
    if (curve === 'straight' || !total) {
      for (var i = 0; i < joints; i++) out.push(0);
      return out;
    }
    var w = [], sum = 0;
    for (var j = 1; j <= joints; j++) {
      var wj = curve === 'j' ? Math.pow(j, 1.7) : 1;
      w.push(wj); sum += wj;
    }
    // Share the total by weight, then pass whatever the 10° limit clips on to the joints above.
    var raw = w.map(function (wj) { return total * wj / sum; });
    for (var pass = 0; pass < joints; pass++) {
      var spill = 0, free = 0;
      for (var k = 0; k < joints; k++) {
        if (raw[k] > MAX_SPLAY) { spill += raw[k] - MAX_SPLAY; raw[k] = MAX_SPLAY; }
        else if (raw[k] < MAX_SPLAY) free += w[k];
      }
      if (spill < 1e-9 || !free) break;
      for (var m = 0; m < joints; m++) if (raw[m] < MAX_SPLAY) raw[m] += spill * w[m] / free;
    }
    // Rigging pins come in 0.5° steps.
    return raw.map(function (v) { return Math.round(v * 2) / 2; });
  }

  function resolveVenue(v) {
    if (v && typeof v === 'object') return v;
    if (typeof v === 'string' && VENUES[v]) return VENUES[v];
    return { depth: 34, height: 14, stageH: 1, audStart: 3, audEnd: 32, ear: function () { return 1.65; } };
  }

  /* Build the sources (and drawable cabinets) for a configuration.
     cfg: { system, boxes, trim, tilt (deg, + = up), curve, splay (total deg), frontFill, delay, venue } */
  function build(cfg) {
    var sys = cfg.system;
    var v = resolveVenue(cfg.venue);
    var sources = [], cabinets = [], subs = [];
    var tilt = (cfg.tilt || 0) * DEG;
    var n = sys === 'point' ? 1 : Math.round(cfg.boxes || SYSTEMS[sys].boxDefault);

    if (sys === 'point') {
      var yc = cfg.trim;
      cabinets.push(cab(0.05, yc + POINT.h / 2, tilt, POINT.h, POINT.d, 'point'));
      sources.push({ x: 0.05, y: yc, aim: tilt, kind: 'horn', h: POINT.h, amp: Math.pow(10, POINT.spl / 20), full: true });
    } else if (sys === 'column') {
      var segs = clamp(n, 1, 3);
      var top = COLUMN.bottom + segs * COLUMN.seg;
      var count = Math.round(segs * COLUMN.seg / COLUMN.pitch);
      subs.push({ x: -0.05, y: 0, w: 0.5, h: 0.65 });
      cabinets.push({ kind: 'column', x: 0, y0: COLUMN.bottom, y1: top, aim: tilt, w: 0.12, pole: [0.65, COLUMN.bottom] });
      for (var i = 0; i < count; i++) {
        var y = COLUMN.bottom + (i + 0.5) * COLUMN.pitch;
        // A straight column tilted as a whole: rotate each driver about the column's base.
        var dy = y - COLUMN.bottom;
        sources.push({ x: 0.06 - dy * Math.sin(tilt), y: COLUMN.bottom + dy * Math.cos(tilt), aim: tilt, kind: 'driver', h: 0.06, amp: Math.pow(10, COLUMN.spl / 20) });
      }
      sources.push({ x: 0.2, y: 0.3, aim: 0, kind: 'sub', amp: Math.pow(10, SUB_SPL.column / 20) });
    } else {
      var box = BOX[sys];
      var sp = splays(n, cfg.curve, cfg.splay || 0);
      // Hang from the top: each box hinges on the front-bottom corner of the one above.
      var px = 0.1, py = 0, aim = tilt, list = [];
      for (var b = 0; b < n; b++) {
        if (b > 0) aim -= sp[b - 1] * DEG;
        var dx = Math.sin(aim), dyv = -Math.cos(aim); // down the front face
        list.push({ tx: px, ty: py, aim: aim });
        px += dx * box.h; py += dyv * box.h;
      }
      // Flown: the top of the hang is at trim. Ground stack: the bottom box sits on the subs at trim.
      var shift = sys === 'flown' ? cfg.trim : cfg.trim - Math.min.apply(null, list.map(function (l) {
        var back = Math.sin(l.aim) * box.d, fall = Math.cos(l.aim) * box.h;
        return Math.min(l.ty, l.ty - fall, l.ty - back, l.ty - fall - back);
      }));
      list.forEach(function (l) {
        var fx = l.tx, fy = l.ty + shift;
        var cx = fx + Math.sin(l.aim) * box.h / 2, cy = fy - Math.cos(l.aim) * box.h / 2;
        sources.push({ x: cx, y: cy, aim: l.aim, kind: 'box', h: box.h, amp: Math.pow(10, box.spl / 20) });
        cabinets.push({ kind: 'box', fx: fx, fy: fy, aim: l.aim, h: box.h, d: box.d });
      });
      if (sys === 'ground') {
        var stackH = cfg.trim;
        subs.push({ x: -0.6, y: 0, w: 0.8, h: stackH });
        sources.push({ x: 0.2, y: stackH / 2, aim: 0, kind: 'sub', amp: Math.pow(10, SUB_SPL.ground / 20) });
      } else {
        subs.push({ x: -0.2, y: 0, w: 1.4, h: 0.7 });
        sources.push({ x: 0.5, y: 0.35, aim: 0, kind: 'sub', amp: Math.pow(10, SUB_SPL.flown / 20) });
      }
      cabinets.splays = sp;
    }

    var ys = sources.filter(function (s) { return s.kind !== 'sub'; }).map(function (s) { return s.y; });
    var mainTop = Math.max.apply(null, ys);
    var mainBottom = Math.min.apply(null, ys);
    var mainCentre = (mainBottom + mainTop) / 2;

    if (cfg.frontFill) {
      var fillAim = -10 * DEG;
      var fillSpl = sys === 'flown' ? 117 : sys === 'ground' ? 112 : 104;
      sources.push({
        x: -0.62, y: v.stageH + 0.16, aim: fillAim, kind: 'fill', h: 0.24,
        amp: Math.pow(10, fillSpl / 20), delayM: 0
      });
      cabinets.push({ kind: 'fill', fx: -0.62, fy: v.stageH + 0.28, aim: fillAim, h: 0.24, d: 0.30 });
    }

    var delayInfo = null;
    if (cfg.delay && v.depth >= 28) {
      var delayX = Math.round(v.depth * 0.54);
      var delayY = Math.min(v.height - 1.2, Math.max(v.ear(delayX) + 3.2, v.depth >= 60 ? 7.8 : 4.8));
      // Acoustic path from main array + 3.4 m (~10 ms Haas precedence offset)
      var delayDist = Math.hypot(delayX - 0.1, delayY - mainCentre) + 3.4;
      var delayMs = delayDist / C * 1000;
      var dCount = v.depth >= 60 ? 3 : 2;
      var dAim = (v.depth >= 60 ? -6 : -8) * DEG;
      var dSplay = (v.depth >= 60 ? 3 : 5) * DEG;
      var delaySpl = sys === 'flown' ? (v.depth >= 60 ? 124 : 114) : 115;
      var dpx = delayX, dpy = delayY;
      for (var db = 0; db < dCount; db++) {
        if (db > 0) dAim -= dSplay;
        var dcx = dpx + Math.sin(dAim) * 0.15, dcy = dpy - Math.cos(dAim) * 0.15;
        sources.push({
          x: dcx, y: dcy, aim: dAim, kind: 'delay', h: 0.3,
          amp: Math.pow(10, delaySpl / 20), delayM: delayDist
        });
        cabinets.push({ kind: 'delay', fx: dpx, fy: dpy, aim: dAim, h: 0.3, d: 0.45 });
        dpx += Math.sin(dAim) * 0.3;
        dpy -= Math.cos(dAim) * 0.3;
      }
      delayInfo = { x: delayX, y: delayY, dist: delayDist, ms: delayMs };
    }

    return {
      system: sys, sources: sources, cabinets: cabinets, subs: subs,
      splays: cabinets.splays || [],
      lineHeight: lineHeight(sys, n),
      centre: mainCentre,
      top: mainTop, bottom: mainBottom,
      delayInfo: delayInfo,
      hasFrontFill: !!cfg.frontFill,
      weight: weightKg(sys, n) + (cfg.frontFill ? 16 : 0) + (delayInfo ? 140 : 0)
    };
  }

  /* Trim range for a system in a venue: a flown hang has to fit under the roof. */
  function trimRange(sys, venue) {
    var t = SYSTEMS[sys].trim;
    if (sys !== 'flown') return [t[0], t[1]];
    var hi = Math.min(t[1], venue.height - 1);
    return [Math.min(t[0], hi), hi];
  }

  function cab(x, y, aim, h, d, kind) { return { kind: kind, fx: x, fy: y, aim: aim, h: h, d: d }; }

  /* Height of the radiating line, metres. */
  function lineHeight(sys, n) {
    if (sys === 'point') return POINT.h;
    if (sys === 'column') return clamp(n, 1, 3) * COLUMN.seg;
    return n * BOX[sys].h;
  }

  /* Rough rigging weight for the lesson's flown-array check: 60 kg boxes + an 80 kg bumper. */
  function weightKg(sys, n) {
    if (sys === 'flown') return n * 60 + 80;
    if (sys === 'ground') return n * 26;
    if (sys === 'column') return 32;
    return 20;
  }

  /* Directivity (pressure ratio 0…1) of a source at angle th off its aim, wavenumber k. */
  function directivity(s, th, k, f) {
    var c = Math.cos(th);
    var front = (1 + c) / 2;
    if (s.kind === 'sub') return Math.pow(front, 0.2);
    if (s.kind === 'horn') {
      var n = clamp(Math.log(f / 125) / Math.LN2 * 5, 0.3, 14);
      return Math.pow(front, n);
    }
    if (s.kind === 'fill') {
      return Math.pow(front, clamp(Math.log(f / 125) / Math.LN2 * 2.5, 0.3, 6));
    }
    var u = k * s.h / 2 * Math.sin(th);
    var sinc = Math.abs(u) < 1e-6 ? 1 : Math.sin(u) / u;
    var m = s.kind === 'driver'
      ? clamp(Math.log(f / 250) / Math.LN2 + 0.5, 0.3, 2.5)
      : s.kind === 'delay'
        ? clamp(Math.log(f / 125) / Math.LN2 + 0.8, 0.8, 4.5)
        : clamp(Math.log(f / 125) / Math.LN2, 0.3, 3);
    return Math.abs(sinc) * Math.pow(front, m);
  }

  /* Which sources play in a band: subs below the crossover, everything else above it.
     The point-source box is full range (its woofer plays the bass, 6 dB down at 63 Hz). */
  function playing(s, fc) {
    if (fc < 120) return s.kind === 'sub' || s.full;
    return s.kind !== 'sub';
  }

  /* Per-frequency constants for each playing source, so the inner loop is only
     distance, angle, spreading and phase. */
  function compile(sources, f, fc) {
    var k = 2 * Math.PI * f / C;
    var out = [];
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      if (!playing(s, fc)) continue;
      var m, hk = 0;
      if (s.kind === 'sub') m = 0.2;
      else if (s.kind === 'horn') m = clamp(Math.log(f / 125) / Math.LN2 * 5, 0.3, 14);
      else if (s.kind === 'fill') m = clamp(Math.log(f / 125) / Math.LN2 * 2.5, 0.3, 6);
      else {
        hk = k * s.h / 2;
        m = s.kind === 'driver'
          ? clamp(Math.log(f / 250) / Math.LN2 + 0.5, 0.3, 2.5)
          : s.kind === 'delay'
            ? clamp(Math.log(f / 125) / Math.LN2 + 0.8, 0.8, 4.5)
            : clamp(Math.log(f / 125) / Math.LN2, 0.3, 3);
      }
      out.push({
        x: s.x, y: s.y, ca: Math.cos(s.aim), sa: Math.sin(s.aim),
        m: m, hk: hk, amp: s.amp * (s.full && fc < 120 ? 0.5 : 1), delayM: s.delayM || 0
      });
    }
    return { k: k, air: airDbPerM(f) / 8.686, src: out };
  }

  /* Complex pressure (re, im) at (x, y) from compiled sources. */
  function pressureC(cs, x, y) {
    var re = 0, im = 0, k = cs.k, air = cs.air, src = cs.src;
    for (var i = 0; i < src.length; i++) {
      var s = src[i];
      var dx = x - s.x, dy = y - s.y;
      var r = Math.sqrt(dx * dx + dy * dy);
      if (r < 0.25) r = 0.25;
      var c = (dx * s.ca + dy * s.sa) / r;         // cos of the angle off the aim
      var d = Math.pow((1 + c) / 2, s.m);
      if (s.hk) {
        var u = s.hk * (dy * s.ca - dx * s.sa) / r; // k·h/2·sin θ
        d *= Math.abs(u) < 1e-6 ? 1 : Math.abs(Math.sin(u) / u);
      }
      var a = s.amp * d * Math.exp(-air * r) / r;
      var ph = k * (r + s.delayM);
      re += a * Math.cos(ph); im -= a * Math.sin(ph);
    }
    return [re, im];
  }

  function pressureAt(sources, x, y, f, fc) { return pressureC(compile(sources, f, fc), x, y); }

  /* Band-averaged SPL (dB, free field, full continuous output) at a point. */
  function splAt(sources, x, y, fc, freqs) {
    freqs = freqs || bandFreqs(fc);
    var e = 0;
    for (var i = 0; i < freqs.length; i++) {
      var p = pressureAt(sources, x, y, freqs[i], fc);
      e += p[0] * p[0] + p[1] * p[1];
    }
    e /= freqs.length;
    return 10 * Math.log10(e + 1e-12);
  }

  /* Band-averaged SPL across all 4 frequency bands at one point. */
  function splBandsAt(sources, x, y) {
    return {
      63: splAt(sources, x, y, 63),
      250: splAt(sources, x, y, 250),
      1000: splAt(sources, x, y, 1000),
      4000: splAt(sources, x, y, 4000)
    };
  }

  /* Band-averaged SPL at many points [[x, y], …]. */
  function splPoints(sources, pts, fc) {
    var freqs = bandFreqs(fc), e = new Float64Array(pts.length);
    freqs.forEach(function (f) {
      var cs = compile(sources, f, fc);
      for (var i = 0; i < pts.length; i++) {
        var p = pressureC(cs, pts[i][0], pts[i][1]);
        e[i] += p[0] * p[0] + p[1] * p[1];
      }
    });
    var out = [];
    for (var j = 0; j < pts.length; j++) out.push(10 * Math.log10(e[j] / freqs.length + 1e-12));
    return out;
  }

  /* Band-averaged SPL over a grid. grid: { x0, x1, y0, y1, cols, rows }. Row 0 is the top. */
  function field(sources, fc, grid) {
    var freqs = bandFreqs(fc);
    var n = grid.cols * grid.rows;
    var e = new Float32Array(n);
    var dx = (grid.x1 - grid.x0) / grid.cols, dy = (grid.y1 - grid.y0) / grid.rows;
    freqs.forEach(function (f) {
      var cs = compile(sources, f, fc);
      for (var r = 0; r < grid.rows; r++) {
        var y = grid.y1 - (r + 0.5) * dy;
        for (var c = 0; c < grid.cols; c++) {
          var p = pressureC(cs, grid.x0 + (c + 0.5) * dx, y);
          e[r * grid.cols + c] += p[0] * p[0] + p[1] * p[1];
        }
      }
    });
    for (var i = 0; i < n; i++) e[i] = 10 * Math.log10(e[i] / freqs.length + 1e-12);
    return e;
  }

  /* Complex field at one frequency, for drawing moving wavefronts. */
  function waveField(sources, f, fc, grid) {
    var n = grid.cols * grid.rows;
    var re = new Float32Array(n), im = new Float32Array(n);
    var cs = compile(sources, f, fc);
    var dx = (grid.x1 - grid.x0) / grid.cols, dy = (grid.y1 - grid.y0) / grid.rows;
    for (var r = 0; r < grid.rows; r++) {
      var y = grid.y1 - (r + 0.5) * dy;
      for (var c = 0; c < grid.cols; c++) {
        var p = pressureC(cs, grid.x0 + (c + 0.5) * dx, y);
        re[r * grid.cols + c] = p[0]; im[r * grid.cols + c] = p[1];
      }
    }
    return { re: re, im: im };
  }

  /* Levels along the audience's ear line, front to back. */
  function audience(sources, venue, fc, n) {
    n = n || 48;
    var xs = [], pts = [];
    for (var i = 0; i < n; i++) {
      var x = venue.audStart + (venue.audEnd - venue.audStart) * i / (n - 1);
      xs.push(x); pts.push([x, venue.ear(x)]);
    }
    var db = splPoints(sources, pts, fc);
    return { x: xs, db: db, stats: stats(db) };
  }

  function energyMean(db) {
    var e = 0;
    for (var i = 0; i < db.length; i++) e += Math.pow(10, db[i] / 10);
    return 10 * Math.log10(e / db.length);
  }

  function stats(db) {
    var lo = Infinity, hi = -Infinity;
    db.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; });
    // Front and back rows: the mean of the first and last 10 % of seats.
    var k = Math.max(1, Math.round(db.length * 0.1));
    var front = energyMean(db.slice(0, k)), back = energyMean(db.slice(-k));
    return { front: front, back: back, frontBack: front - back, min: lo, max: hi, spread: hi - lo, mean: energyMean(db) };
  }

  /* How hard the PA hits the ceiling (or, outdoors, the sky above the crowd's heads),
     in dB relative to the audience average. Above about −6 dB the room gets a wash of
     reflections indoors; outdoors it is wasted power that carries to the neighbours. */
  function ceilingHit(sources, venue, fc, aud) {
    var pts = [];
    for (var i = 0; i < 24; i++) pts.push([venue.audStart + (venue.audEnd - venue.audStart) * i / 23, venue.height]);
    return energyMean(splPoints(sources, pts, fc)) - aud.stats.mean;
  }

  /* Level against distance along a horizontal line through the array's centre,
     for the whole system and for one of its boxes, normalised to 0 dB at 2 m. */
  function dropOff(built, fc, opts) {
    opts = opts || {};
    var y = built.centre;
    var main = built.sources.filter(function (s) { return s.kind !== 'sub' && s.kind !== 'fill' && s.kind !== 'delay'; });
    // Straighten the line (no splay, aimed level) so the graph shows spreading alone.
    var straight = main.map(function (s) {
      return { x: 0.1, y: s.y, aim: 0, kind: s.kind, h: s.h, amp: s.amp, full: s.full };
    });
    var mid = straight[Math.floor(straight.length / 2)];
    var one = [{ x: 0.1, y: y, aim: 0, kind: mid.kind, h: mid.h, amp: mid.amp, full: mid.full }];
    var d = [], pts = [];
    var steps = opts.steps || 70; // ten points per doubling, so 2, 4, 8 … land on the grid
    for (var i = 0; i <= steps; i++) {
      var r = Math.pow(2, i / steps * 7); // 1 … 128 m
      d.push(r); pts.push([0.1 + r, y]);
    }
    var all = splPoints(straight, pts, fc), single = splPoints(one, pts, fc);
    var at2 = function (arr) { return interpLog(d, arr, 2); };
    var a2 = at2(all), s2 = at2(single);
    var allN = all.map(function (v) { return v - a2; });
    var oneN = single.map(function (v) { return v - s2; });
    var per = [];
    for (var j = 1; j < 7; j++) {
      per.push({ from: Math.pow(2, j), to: Math.pow(2, j + 1), loss: interpLog(d, allN, Math.pow(2, j)) - interpLog(d, allN, Math.pow(2, j + 1)) });
    }
    var H = built.lineHeight;
    return { d: d, array: allN, one: oneN, perDoubling: per, nearField: nearField(H, fc) };
  }

  function interpLog(xs, ys, x) {
    for (var i = 1; i < xs.length; i++) {
      if (x <= xs[i]) {
        var t = Math.log(x / xs[i - 1]) / Math.log(xs[i] / xs[i - 1]);
        return ys[i - 1] + t * (ys[i] - ys[i - 1]);
      }
    }
    return ys[ys.length - 1];
  }

  /* Where a straight line source of height H stops acting like a line (rule of thumb):
     d ≈ f·H² / (2c). Beyond it, even a line array falls 6 dB per doubling. */
  function nearField(H, f) { return f * H * H / (2 * C); }

  /* Search top angle and total splay (with a J curve) for the most even coverage
     across the audience, the way prediction software helps a system tech. */
  function autoSplay(cfg, venue) {
    if (cfg.system !== 'flown' && cfg.system !== 'ground') return null;
    var maxTotal = Math.min(60, (cfg.boxes - 1) * MAX_SPLAY);
    var tried = [];
    for (var tilt = -12; tilt <= 12; tilt += 1) {
      for (var total = 0; total <= maxTotal; total += 2) {
        var b = build({
          system: cfg.system, boxes: cfg.boxes, trim: cfg.trim, tilt: tilt, curve: 'j', splay: total,
          frontFill: !!cfg.frontFill, delay: !!cfg.delay, venue: venue
        });
        var a1 = audience(b.sources, venue, 1000, 20), a4 = audience(b.sources, venue, 4000, 20);
        tried.push({
          tilt: tilt, splay: total,
          spread: Math.max(a1.stats.spread, a4.stats.spread),
          mean: Math.min(a1.stats.mean, a4.stats.mean),
          ceil: Math.max(ceilingHit(b.sources, venue, 1000, a1), ceilingHit(b.sources, venue, 4000, a4))
        });
      }
    }
    // Even first, then keep the ceiling dark, then don't throw away level.
    var loudest = Math.max.apply(null, tried.map(function (t) { return t.mean; }));
    var best = null;
    tried.forEach(function (t) {
      t.score = t.spread + Math.max(0, t.ceil + 8) * 0.7 + (loudest - t.mean) * 0.3;
      if (!best || t.score < best.score) best = t;
    });
    return { tilt: best.tilt, splay: best.splay, spread: best.spread, ceil: best.ceil };
  }

  /* Gig missions: pass when every check is true. Checked at 1 kHz and 4 kHz (the voice). */
  var MISSIONS = {
    m1: { label: 'Singer-songwriter at the coffee house', venue: 'cafe', backMin: 88, spreadMax: 10, ceilMax: -8, maxWeight: 40,
      brief: 'One person loads in, sets up in ten minutes and fills a 60-seat café evenly.' },
    m2: { label: 'DJ at the school dance', venue: 'hall', backMin: 92, spreadMax: 12, ceilMax: -8, maxWeight: 80,
      brief: 'The DJ brings the PA in one car. Loud enough at the back wall without blasting the front row.' },
    m3: { label: 'The spring musical', venue: 'theatre', backMin: 100, spreadMax: 7, ceilMax: -8, needs: 'flown',
      brief: 'Hang the PA above the proscenium so the balcony rake hears what the front row hears.' },
    m4: { label: 'Main stage at the festival', venue: 'festival', backMin: 95, spreadMax: 10, ceilMax: -8,
      brief: 'Throw 85 metres to the mix tower and beyond, evenly.' }
  };

  function checkMission(id, cfg) {
    var m = MISSIONS[id];
    if (!m) return null;
    var venue = VENUES[m.venue];
    var b = build({
      system: cfg.system, boxes: cfg.boxes, trim: cfg.trim, tilt: cfg.tilt, curve: cfg.curve, splay: cfg.splay,
      frontFill: !!cfg.frontFill, delay: !!cfg.delay, venue: m.venue
    });
    var a1 = audience(b.sources, venue, 1000, 36), a4 = audience(b.sources, venue, 4000, 36);
    var back = Math.min(a1.stats.back, a4.stats.back);
    var spread = Math.max(a1.stats.spread, a4.stats.spread);
    var ceil = Math.max(ceilingHit(b.sources, venue, 1000, a1), ceilingHit(b.sources, venue, 4000, a4));
    var checks = [
      { label: 'Back row ≥ ' + m.backMin + ' dB', pass: back >= m.backMin, value: back },
      { label: 'Even within ' + m.spreadMax + ' dB', pass: spread <= m.spreadMax, value: spread },
      { label: (m.venue === 'festival' ? 'Sky' : 'Ceiling') + ' ≤ ' + m.ceilMax + ' dB', pass: ceil <= m.ceilMax, value: ceil }
    ];
    if (m.maxWeight) checks.push({ label: m.maxWeight <= 40 ? 'One-person carry' : 'Fits in one car', pass: b.weight <= m.maxWeight, value: b.weight });
    if (m.needs) checks.push({ label: 'Clear sightlines (flown)', pass: cfg.system === m.needs, value: cfg.system });
    return { mission: m, checks: checks, pass: checks.every(function (c) { return c.pass; }) };
  }

  return {
    C: C, MAX_SPLAY: MAX_SPLAY, VENUES: VENUES, SYSTEMS: SYSTEMS, MISSIONS: MISSIONS,
    airDbPerM: airDbPerM, bandFreqs: bandFreqs, splays: splays, build: build,
    directivity: directivity, pressureAt: pressureAt, splAt: splAt, splBandsAt: splBandsAt, splPoints: splPoints, field: field,
    waveField: waveField, audience: audience, ceilingHit: ceilingHit, dropOff: dropOff,
    nearField: nearField, trimRange: trimRange, autoSplay: autoSplay, checkMission: checkMission, stats: stats
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LineArrayModel;
