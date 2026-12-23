/* Lazy-loaded ocean for the 'abyss' background (Oceanic and Oceanic Day themes).
 *
 * One small WebGL2 scene, no libraries. Light themes float just under the surface: sun shafts,
 * caustics on the sand, kelp, a sardine shoal that flees the sharks, dolphins, turtles, a manta.
 * Dark themes sink to the abyss: pulsing jellyfish, comb jellies, a giant squid, anglerfish that
 * light their own faces, lanternfish, and plankton that flashes where the pointer stirs it.
 * Changing between them dives (see `dive`).
 *
 * Units are metres-ish and seconds; the camera looks down −z, y is up. Animals are built facing +x,
 * about one unit long, then scaled. The geometry and the swimming are pure (tests/ocean-bg.test.mjs);
 * only create() touches the DOM. canvas-bg.js keeps its flat jellyfish for browsers without WebGL2. */
(function (root) {
  'use strict';

  var FLOOR = -4.2, SURFACE = 8.5, FOCAL = 2.1445; // 50° vertical field of view
  var TAU = Math.PI * 2;

  /* ── Small maths ─────────────────────────────────────────────── */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, f) { return a + (b - a) * f; }
  function mix3(a, b, f) { return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function wrapAngle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function hex(value) { var v = parseInt(value.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; }
  function random(seed) {
    var s = seed >>> 0;
    return function () {
      s = s + 0x6D2B79F5 >>> 0;
      var r = Math.imul(s ^ s >>> 15, 1 | s);
      r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
      return ((r ^ r >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ── Geometry: everything is a tube of ellipses ──────────────── */
  var STRIDE = 11; // position 3, normal 3, colour 3, glow, flex

  /** Catmull–Rom through rows of numbers, so a few hand-placed stations make a smooth animal. */
  function spline(rows, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var at = i / (count - 1) * (rows.length - 1), k = Math.min(rows.length - 2, Math.floor(at)), f = at - k;
      var p0 = rows[Math.max(0, k - 1)], p1 = rows[k], p2 = rows[k + 1], p3 = rows[Math.min(rows.length - 1, k + 2)];
      out.push(p1.map(function (_, n) {
        return 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * f + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * f * f +
          (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * f * f * f);
      }));
    }
    return out;
  }

  function Mesh() { this.v = []; this.i = []; }

  /** stations: [{ c: centre, a: half axis, b: half axis, flex }]; color is rgb or fn(x, y, z, up, along). */
  Mesh.prototype.tube = function (stations, segs, color, glow) {
    var rows = stations.map(function (s) {
      var ring = [];
      for (var j = 0; j < segs; j++) {
        var t = j / segs * TAU, ca = Math.cos(t), sa = Math.sin(t);
        ring.push([0, 1, 2].map(function (n) { return s.c[n] + s.a[n] * ca + s.b[n] * sa; }));
      }
      return ring;
    });
    var base = this.v.length / STRIDE, last = stations.length - 1;
    for (var r = 0; r <= last; r++) for (var q = 0; q < segs; q++) {
      var p = rows[r][q], s = stations[r];
      var d1 = sub(rows[Math.min(last, r + 1)][q], rows[Math.max(0, r - 1)][q]);
      var d2 = sub(rows[r][(q + 1) % segs], rows[r][(q + segs - 1) % segs]);
      var out = sub(p, s.c), n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
      var len = Math.hypot(n[0], n[1], n[2]);
      if (len < 1e-9) { n = r ? [-1, 0, 0] : [1, 0, 0]; len = 1; }
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) len = -len;
      n = n.map(function (v) { return v / len; });
      var c = typeof color === 'function' ? color(p[0], p[1], p[2], n[1], r / last) : color;
      this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], glow || 0, s.flex || 0);
      if (r < last) {
        var a = base + r * segs + q, b = base + r * segs + (q + 1) % segs;
        this.i.push(a, b, a + segs, b, b + segs, a + segs);
      }
    }
    return this;
  };
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }

  /** A body along x from rows of [x, centre y, half height, half width]. */
  Mesh.prototype.body = function (rows, color, rings, segs) {
    return this.tube(spline(rows, rings || 30).map(function (s) {
      return { c: [s[0], s[1], 0], a: [0, Math.max(0.0005, s[2]), 0], b: [0, 0, Math.max(0.0005, s[3])] };
    }), segs || 16, color);
  };

  /** A fin from root to tip. rows: [x, y, z, half chord, flex]; the chord runs along x, `thin` across it. */
  Mesh.prototype.fin = function (rows, color, thin, chord) {
    var axis = chord || [1, 0, 0];
    return this.tube(spline(rows, 9).map(function (s, i) {
      var t = 0.011 * (1 - i / 11);
      return { c: [s[0], s[1], s[2]], a: axis.map(function (v) { return v * Math.max(0.001, s[3]); }), b: thin.map(function (v) { return v * t; }), flex: s[4] || 0 };
    }), 8, color);
  };

  Mesh.prototype.blob = function (c, r, color, glow, flex) {
    var rows = [];
    for (var i = 0; i <= 8; i++) {
      var t = i / 8 * Math.PI, s = Math.max(0.02, Math.sin(t));
      rows.push({ c: [c[0] + r[0] * Math.cos(t), c[1], c[2]], a: [0, r[1] * s, 0], b: [0, 0, r[2] * s], flex: flex || 0 });
    }
    return this.tube(rows, 10, color, glow);
  };

  function countershade(back, belly, low, high) {
    return function (x, y, z, up) { return mix3(belly, back, smooth(low === undefined ? -0.45 : low, high === undefined ? 0.15 : high, up)); };
  }
  var SIDES = [-1, 1], UP = [0, 1, 0], SIDE = [0, 0, 1], EYE = [0.015, 0.02, 0.03];

  var build = {
    shark: function () {
      var m = new Mesh(), back = hex('#6d8a9b'), belly = hex('#e3edf0');
      m.body([[0.5, 0.004, 0.002, 0.002], [0.47, 0.002, 0.022, 0.03], [0.4, 0, 0.044, 0.054], [0.28, 0, 0.07, 0.07], [0.12, 0, 0.084, 0.074], [-0.06, 0.002, 0.07, 0.056],
        [-0.22, 0.004, 0.046, 0.034], [-0.34, 0.008, 0.024, 0.018], [-0.42, 0.012, 0.016, 0.01]], countershade(back, belly, -0.35, 0.05), 34, 18);
      m.fin([[0.08, 0.06, 0, 0.066], [0.045, 0.12, 0, 0.046], [-0.005, 0.175, 0, 0.018], [-0.022, 0.19, 0, 0.002]], back, SIDE);
      m.fin([[-0.4, 0.012, 0, 0.032], [-0.45, 0.07, 0, 0.034], [-0.51, 0.145, 0, 0.02], [-0.545, 0.19, 0, 0.003]], back, SIDE);
      m.fin([[-0.405, 0.005, 0, 0.028], [-0.43, -0.035, 0, 0.022], [-0.465, -0.085, 0, 0.003]], back, SIDE);
      m.fin([[-0.24, 0.035, 0, 0.022], [-0.262, 0.062, 0, 0.012], [-0.28, 0.07, 0, 0.002]], back, SIDE);
      m.fin([[-0.25, -0.03, 0, 0.02], [-0.272, -0.058, 0, 0.01], [-0.29, -0.066, 0, 0.002]], back, SIDE);
      SIDES.forEach(function (z) {
        m.fin([[0.19, -0.035, z * 0.05, 0.052], [0.15, -0.062, z * 0.13, 0.04], [0.085, -0.09, z * 0.22, 0.018], [0.05, -0.1, z * 0.255, 0.002]], countershade(back, belly), UP);
        m.fin([[-0.12, -0.045, z * 0.03, 0.026], [-0.15, -0.065, z * 0.07, 0.014], [-0.17, -0.07, z * 0.085, 0.002]], countershade(back, belly), UP);
        m.blob([0.415, 0.012, z * 0.047], [0.0075, 0.0075, 0.006], EYE);
        for (var g = 0; g < 4; g++) m.tube(spline([[0.285 - g * 0.017, 0.03, z * 0.0665], [0.28 - g * 0.017, 0.002, z * 0.0735], [0.285 - g * 0.017, -0.028, z * 0.0675]], 6).map(function (s) {
          return { c: s, a: [0.0022, 0, 0], b: [0, 0, 0.002] };
        }), 5, hex('#3f5866'));
      });
      return m;
    },
    dolphin: function () {
      var m = new Mesh(), back = hex('#56788f'), flank = hex('#9dbac7'), belly = hex('#eef6f7');
      function skin(x, y, z, up) { return up > 0.1 ? mix3(flank, back, smooth(0.1, 0.62, up)) : mix3(belly, flank, smooth(-0.7, -0.1, up)); }
      m.body([[0.5, -0.02, 0.005, 0.006], [0.475, -0.018, 0.013, 0.015], [0.43, -0.014, 0.018, 0.02], [0.4, -0.004, 0.034, 0.034], [0.35, 0.004, 0.056, 0.052],
        [0.24, 0.002, 0.076, 0.068], [0.08, 0, 0.084, 0.072], [-0.1, 0, 0.066, 0.054], [-0.26, 0, 0.041, 0.03], [-0.38, 0, 0.022, 0.014], [-0.46, 0, 0.011, 0.007]], skin, 36, 18);
      m.fin([[0.02, 0.07, 0, 0.056], [-0.02, 0.115, 0, 0.037], [-0.072, 0.155, 0, 0.017], [-0.1, 0.163, 0, 0.002]], back, SIDE);
      SIDES.forEach(function (z) {
        m.fin([[-0.45, 0, z * 0.004, 0.034], [-0.465, 0, z * 0.055, 0.03], [-0.5, 0, z * 0.11, 0.015], [-0.527, 0, z * 0.138, 0.002]], back, UP);
        m.fin([[0.23, -0.045, z * 0.048, 0.035], [0.19, -0.085, z * 0.09, 0.026], [0.135, -0.115, z * 0.12, 0.011], [0.11, -0.122, z * 0.128, 0.002]], back, UP);
        m.blob([0.375, -0.004, z * 0.045], [0.0075, 0.0065, 0.005], EYE);
      });
      return m;
    },
    turtle: function () {
      var m = new Mesh(), skin = hex('#7d8b57'), pale = hex('#e6dfae'), shell = hex('#80663a');
      m.tube(spline([[0.31, 0.01, 0.012, 0.03], [0.27, 0.018, 0.05, 0.12], [0.16, 0.03, 0.085, 0.205], [0, 0.035, 0.1, 0.228], [-0.16, 0.026, 0.082, 0.185], [-0.28, 0.01, 0.046, 0.095], [-0.36, -0.002, 0.01, 0.018]], 24).map(function (s) {
        return { c: [s[0], s[1], 0], a: [0, Math.max(0.001, s[2]), 0], b: [0, 0, Math.max(0.001, s[3])] };
      }), 22, function (x, y, z, up) { return up > -0.12 ? shell : pale; });
      m.body([[0.49, 0.03, 0.004, 0.004], [0.475, 0.03, 0.026, 0.027], [0.43, 0.035, 0.044, 0.044], [0.37, 0.028, 0.04, 0.04], [0.31, 0.012, 0.034, 0.044], [0.22, 0.01, 0.03, 0.05]], countershade(skin, pale), 16, 12);
      SIDES.forEach(function (z) {
        m.fin([[0.2, 0, z * 0.15, 0.055, 0], [0.22, 0, z * 0.27, 0.058, 0.3], [0.15, -0.005, z * 0.4, 0.044, 0.7], [0.03, -0.01, z * 0.5, 0.02, 1], [-0.025, -0.01, z * 0.53, 0.002, 1.1]], countershade(skin, pale), [0, 1.5, 0]);
        m.fin([[-0.24, -0.005, z * 0.09, 0.034, 0], [-0.32, -0.01, z * 0.17, 0.036, 0.12], [-0.4, -0.01, z * 0.2, 0.012, 0.2], [-0.42, -0.01, z * 0.205, 0.002, 0.2]], countershade(skin, pale), UP);
        m.blob([0.445, 0.046, z * 0.038], [0.01, 0.01, 0.007], EYE);
      });
      return m;
    },
    manta: function () {
      var m = new Mesh(), back = hex('#3f6076'), belly = hex('#f0f6f7');
      var rows = [];
      for (var i = 0; i <= 30; i++) {
        var z = -1 + i / 15, u = Math.abs(z), k = Math.pow(1 - Math.pow(u, 1.25), 0.82);
        rows.push({ c: [0.02 - 0.15 * Math.pow(u, 1.7), 0, z * 0.74], a: [Math.max(0.002, 0.31 * k), 0, 0], b: [0, Math.max(0.002, 0.066 * Math.pow(1 - u, 1.35) + 0.008 * (1 - u)), 0] });
      }
      m.tube(rows, 16, function (x, y, z, up) {
        if (up < -0.05) return belly;
        return mix3(back, hex('#c5d6dd'), 0.8 * smooth(0.08, 0.02, Math.abs(x - 0.13 + Math.abs(z) * 0.16)) * smooth(0.1, 0.16, Math.abs(z)) * smooth(0.36, 0.26, Math.abs(z)));
      });
      m.tube(spline([[-0.26, 0.004, 0.012], [-0.5, 0.008, 0.007], [-0.82, 0.004, 0.0025]], 12).map(function (s) { return { c: [s[0], s[1], 0], a: [0, s[2], 0], b: [0, 0, s[2]] }; }), 6, back);
      SIDES.forEach(function (z) {
        m.fin([[0.28, -0.004, z * 0.085, 0.042], [0.35, -0.018, z * 0.1, 0.034], [0.42, -0.034, z * 0.092, 0.018], [0.445, -0.04, z * 0.085, 0.002]], back, [0, 0.9, z * 0.9]);
        m.blob([0.27, 0, z * 0.125], [0.013, 0.012, 0.01], EYE);
      });
      return m;
    },
    minnow: function () { // sardines by day, lanternfish by night
      var m = new Mesh(), back = hex('#3f7f9c'), belly = hex('#eefafc');
      m.body([[0.5, 0, 0.004, 0.004], [0.44, 0, 0.045, 0.03], [0.3, 0, 0.088, 0.05], [0.1, 0, 0.1, 0.052], [-0.12, 0, 0.078, 0.038], [-0.3, 0, 0.035, 0.016], [-0.38, 0, 0.022, 0.008]], countershade(back, belly, -0.1, 0.6), 12, 8);
      m.fin([[-0.36, 0.006, 0, 0.03], [-0.44, 0.06, 0, 0.028], [-0.52, 0.12, 0, 0.003]], back, SIDE);
      m.fin([[-0.36, -0.006, 0, 0.03], [-0.44, -0.06, 0, 0.028], [-0.52, -0.12, 0, 0.003]], back, SIDE);
      m.fin([[0, 0.085, 0, 0.05], [-0.05, 0.15, 0, 0.018], [-0.07, 0.16, 0, 0.002]], back, SIDE);
      SIDES.forEach(function (z) { m.blob([0.39, 0.014, z * 0.034], [0.02, 0.022, 0.012], EYE); });
      return m;
    },
    reeffish: function () {
      var m = new Mesh(), white = [1, 1, 1], fin = [0.92, 0.92, 0.92];
      m.body([[0.46, -0.01, 0.006, 0.006], [0.41, -0.005, 0.05, 0.034], [0.28, 0, 0.16, 0.062], [0.08, 0, 0.215, 0.07], [-0.12, 0, 0.175, 0.052], [-0.27, 0, 0.075, 0.024], [-0.33, 0, 0.048, 0.013]], white, 16, 10);
      m.fin([[-0.31, 0, 0, 0.026], [-0.4, 0.07, 0, 0.04], [-0.5, 0.135, 0, 0.004]], fin, SIDE);
      m.fin([[-0.31, 0, 0, 0.026], [-0.4, -0.07, 0, 0.04], [-0.5, -0.135, 0, 0.004]], fin, SIDE);
      m.fin([[0.04, 0.17, 0, 0.16], [-0.04, 0.26, 0, 0.12], [-0.13, 0.31, 0, 0.02]], fin, SIDE);
      m.fin([[-0.04, -0.17, 0, 0.12], [-0.1, -0.25, 0, 0.08], [-0.17, -0.29, 0, 0.01]], fin, SIDE);
      SIDES.forEach(function (z) {
        m.fin([[0.17, -0.03, z * 0.06, 0.035, 0.1], [0.1, -0.05, z * 0.13, 0.03, 0.3], [0.05, -0.06, z * 0.16, 0.003, 0.4]], fin, [0, 0.8, 0.5]);
        m.blob([0.33, 0.04, z * 0.046], [0.026, 0.028, 0.014], EYE);
      });
      return m;
    },
    angler: function () {
      var m = new Mesh(), skin = hex('#6e4a3c'), dark = hex('#180c0c');
      // The tube starts deep in the throat, comes out to the lips, then folds back over the body.
      var rows = spline([[0.08, -0.02, 0.05, 0.05], [0.24, -0.03, 0.14, 0.13], [0.36, -0.035, 0.188, 0.172], [0.385, -0.03, 0.205, 0.185], [0.34, -0.015, 0.232, 0.2], [0.2, 0, 0.268, 0.222], [0, 0.005, 0.25, 0.195], [-0.18, 0.006, 0.165, 0.115], [-0.32, 0.004, 0.085, 0.045], [-0.39, 0, 0.055, 0.02]], 40);
      m.tube(rows.map(function (s) { return { c: [s[0], s[1], 0], a: [-0.32 * s[2] * smooth(0.12, 0.36, s[0]), s[2], 0], b: [0, 0, s[3]] }; }), 22, function (x, y, z, up, along) {
        return along < 0.3 ? dark : mix3(skin, hex('#3c2a2c'), 0.55 * Math.abs(Math.sin(x * 47 + y * 31) * Math.cos(z * 43 - x * 19)));
      });
      var tooth = hex('#e7f0dc');
      for (var i = 0; i < 18; i++) {
        var t = i / 18 * TAU + 0.12, cy = Math.cos(t), sz = Math.sin(t), long = (0.075 + 0.05 * ((i * 7) % 5) / 4) * (0.45 + 0.55 * Math.abs(cy));
        var lip = [0.383 - 0.062 * cy, -0.03 + 0.194 * cy, 0.176 * sz];
        m.tube([0, 0.5, 1].map(function (f) {
          var w = 0.0115 * (1 - f) + 0.0008;
          return { c: [lip[0] + 0.02 * f, lip[1] - Math.sign(cy) * long * f, lip[2] * (1 - 0.12 * f)], a: [w, 0, 0], b: [0, 0, w] };
        }), 5, tooth);
      }
      m.tube(spline([[0.2, 0.25, 0.012], [0.21, 0.37, 0.009], [0.32, 0.47, 0.007], [0.48, 0.46, 0.006], [0.565, 0.385, 0.006]], 16).map(function (s) {
        return { c: [s[0], s[1], 0], a: [s[2], s[2], 0], b: [0, 0, s[2]] };
      }), 6, skin);
      m.blob(LURE, [0.036, 0.042, 0.036], hex('#a8fff0'), 2.4);
      m.fin([[-0.36, 0, 0, 0.05], [-0.45, 0.07, 0, 0.06], [-0.56, 0.12, 0, 0.012]], skin, SIDE);
      m.fin([[-0.36, 0, 0, 0.05], [-0.46, 0, 0, 0.06], [-0.59, 0, 0, 0.012]], skin, SIDE);
      m.fin([[-0.36, 0, 0, 0.05], [-0.45, -0.07, 0, 0.06], [-0.56, -0.12, 0, 0.012]], skin, SIDE);
      m.fin([[-0.17, 0.15, 0, 0.06], [-0.24, 0.24, 0, 0.04], [-0.3, 0.28, 0, 0.005]], skin, SIDE);
      m.fin([[-0.2, -0.13, 0, 0.05], [-0.27, -0.21, 0, 0.035], [-0.32, -0.24, 0, 0.005]], skin, SIDE);
      SIDES.forEach(function (z) {
        m.fin([[0.02, -0.06, z * 0.18, 0.045], [-0.05, -0.08, z * 0.28, 0.045], [-0.11, -0.1, z * 0.33, 0.006]], skin, UP);
        m.blob([0.245, 0.165, z * 0.15], [0.026, 0.028, 0.02], hex('#9fd9d8'), 0.22);
        m.blob([0.258, 0.168, z * 0.163], [0.014, 0.016, 0.012], dark);
      });
      return m;
    },
    squid: function () {
      var m = new Mesh(), red = hex('#d2452f'), pale = hex('#f0a085');
      var skin = countershade(red, pale, -0.9, 0.1);
      m.body([[0.5, 0, 0.002, 0.002], [0.46, 0, 0.018, 0.018], [0.36, 0, 0.043, 0.043], [0.2, 0, 0.06, 0.06], [0.06, 0, 0.061, 0.061], [0.005, 0, 0.055, 0.055], [-0.005, 0, 0.034, 0.034], [-0.04, 0, 0.04, 0.044], [-0.08, 0, 0.037, 0.04], [-0.105, 0, 0.024, 0.024]], skin, 34, 16);
      SIDES.forEach(function (z) {
        m.fin([[0.385, 0, z * 0.025, 0.1], [0.385, 0, z * 0.075, 0.078], [0.372, 0, z * 0.125, 0.032], [0.365, 0, z * 0.142, 0.003]], skin, UP);
        m.blob([-0.048, 0.004, z * 0.04], [0.024, 0.024, 0.013], hex('#d6f6ee'), 0.5);
        m.blob([-0.048, 0.004, z * 0.0485], [0.012, 0.014, 0.008], EYE);
      });
      for (var i = 0; i < 10; i++) {
        var hunter = i > 7, t = hunter ? (i - 8.5) * 1.4 + Math.PI : (i + 0.5) / 8 * TAU, len = hunter ? 0.74 : 0.36 + 0.04 * (i % 3), spread = hunter ? 0.05 : 0.085;
        var rows = [];
        for (var k = 0; k <= 18; k++) {
          var f = k / 18, r = 0.02 + spread * Math.sin(f * Math.PI * 0.72), w = hunter ? (f > 0.84 ? 0.0135 * Math.sin((f - 0.84) / 0.16 * 2.9 + 0.2) + 0.001 : 0.0045) : 0.0145 * (1 - f) + 0.001;
          rows.push({ c: [-0.085 - len * f, r * Math.cos(t), r * Math.sin(t)], a: [0, w, 0], b: [0, 0, w], flex: f * (hunter ? 1.5 : 1) + 4 * i });
        }
        m.tube(rows, 6, skin);
      }
      return m;
    },
    jelly: function () {
      var m = new Mesh(), white = [1, 1, 1], rows = [], id = 0;
      for (var i = 0; i <= 18; i++) {
        var a = Math.max(0.03, i / 18 * Math.PI / 2), r = Math.pow(Math.sin(a), 0.82), y = 0.82 * Math.cos(a);
        rows.push({ c: [0, y, 0], a: [r, 0, 0], b: [0, 0, r], flex: 1 - y / 0.82 });
      }
      rows.push({ c: [0, -0.05, 0], a: [0.95, 0, 0], b: [0, 0, 0.95], flex: 1 }, { c: [0, -0.03, 0], a: [0.86, 0, 0], b: [0, 0, 0.86], flex: 1 });
      m.tube(rows, 32, white, 0.3);
      for (var t = 0; t < 20; t++) strand(t / 20 * TAU, 0.93, 2.1 + 1.3 * ((t * 7) % 5) / 4, 0.011, 0.011, 0.8);
      for (var o = 0; o < 5; o++) strand(o / 5 * TAU + 0.3, 0.17, 1.5 + 0.25 * (o % 2), 0.07, 0.012, 0.2);
      function strand(ang, radius, len, wide, thin, glow) {
        var list = [], c = Math.cos(ang), s = Math.sin(ang);
        id++;
        for (var k = 0; k <= 22; k++) {
          var f = k / 22, taper = 1 - f * 0.85, curl = wide > 0.05 ? Math.sin(f * 19 + ang * 2) * 0.05 : 0;
          list.push({ c: [(radius + curl) * c, -len * f + (wide > 0.05 ? 0.25 : 0), (radius + curl) * s], a: [-s * wide * taper, 0, c * wide * taper], b: [c * thin * taper, 0, s * thin * taper], flex: 1 + f + 4 * id });
        }
        m.tube(list, 4, white, glow);
      }
      return m;
    },
    comb: function () {
      var rows = [];
      for (var i = 0; i <= 18; i++) {
        var a = 0.06 + i / 18 * 2.5, r = 0.5 * Math.pow(Math.sin(a), 0.8) * (0.82 + 0.18 * i / 18);
        rows.push({ c: [0, 0.8 * Math.cos(a), 0], a: [r, 0, 0], b: [0, 0, r * 0.8] });
      }
      return new Mesh().tube(rows, 40, [1, 1, 1], 0.2);
    },
    siphonophore: function () {
      var m = new Mesh(), rows = [];
      for (var i = 0; i <= 70; i++) rows.push({ c: [0.5 - i / 70, 0, 0], a: [0, 0.0028, 0], b: [0, 0, 0.0028] });
      m.tube(rows, 5, hex('#7fc8f0'), 0.35);
      for (var b = 0; b < 46; b++) {
        var x = 0.48 - b / 46 * 0.95, big = b < 7 ? 0.017 : 0.0075 + 0.004 * (b % 3);
        m.blob([x, big * 0.5, 0], [big * 0.62, big, big], b < 7 ? hex('#7fd4ff') : b % 4 ? hex('#6ee7ff') : hex('#ff9bd0'), b % 4 ? 0.5 : 1.3);
        if (b > 7) for (var h = 0; h < 2; h++) {
          var drop = 0.05 + 0.035 * ((b * 5 + h * 3) % 4);
          m.tube([0, 0.5, 1].map(function (f) { return { c: [x - 0.012 * f, -drop * f, (h - 0.5) * 0.02 * f], a: [0.0007, 0, 0], b: [0, 0, 0.0007] }; }), 3, hex('#6fb8f0'), 0.12);
        }
      }
      return m;
    },
    kelp: function () {
      var m = new Mesh(), stalk = hex('#7c7a2c'), rows = [];
      for (var i = 0; i <= 18; i++) rows.push({ c: [0, i / 18, 0], a: [0.006, 0, 0], b: [0, 0, 0.006], flex: 1 });
      m.tube(rows, 5, stalk);
      for (var b = 1; b < 44; b++) {
        var y = b / 44.5, t = b * 2.4, len = 0.17 * (1 - 0.5 * y), c = Math.cos(t), s = Math.sin(t);
        m.fin([[0, y, 0, 0.003, 1], [c * len * 0.3, y + 0.022, s * len * 0.3, 0.0085, 1], [c * len * 0.7, y + 0.012, s * len * 0.7, 0.0065, 1], [c * len, y - 0.03, s * len, 0.0008, 1]], mix3(hex('#857f2b'), hex('#b9a83c'), y), [0.4 * -s, 0, 0.4 * c], [0, 1, 0]);
      }
      return m;
    },
    coral: function () {
      var m = new Mesh(), rnd = random(11);
      (function grow(p, dir, len, w, depth) {
        var q = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
        m.tube([0, 0.5, 1].map(function (f) {
          var r = w * (1 - 0.28 * f);
          return { c: [mix(p[0], q[0], f), mix(p[1], q[1], f), mix(p[2], q[2], f)], a: [r, -r * dir[0], 0], b: [0, -r * dir[2], r] };
        }), 7, mix3([0.75, 0.75, 0.75], [1.1, 1.1, 1.1], q[1]));
        if (!depth) { m.blob(q, [w * 0.75, w * 0.75, w * 0.75], [1.15, 1.15, 1.15]); return; }
        for (var k = 0; k < 3; k++) {
          var a = rnd() * TAU + k * 2.1, tilt = 0.55 + rnd() * 0.3, d = [dir[0] + Math.cos(a) * tilt, dir[1] + 0.25, dir[2] + Math.sin(a) * tilt], l = Math.hypot(d[0], d[1], d[2]);
          grow(q, [d[0] / l, d[1] / l, d[2] / l], len * 0.8, w * 0.7, depth - 1);
        }
      })([0, -0.05, 0], [0, 1, 0], 0.3, 0.065, 3);
      return m;
    },
    boulder: function () {
      var rows = [];
      for (var i = 0; i <= 14; i++) {
        var a = 0.04 + i / 14 * 1.75, r = Math.sin(a) * (1 + 0.05 * Math.sin(i * 2.3));
        rows.push({ c: [0.05 * Math.sin(i), 0.62 * Math.cos(a), 0], a: [r, 0, 0], b: [0, 0, r * 0.86] });
      }
      return new Mesh().tube(rows, 26, [1, 1, 1]);
    }
  };
  var LURE = [0.585, 0.335, 0];

  /* ── Swimming ────────────────────────────────────────────────── */

  /** Half the width of the view at a distance, with the camera straight ahead. */
  function halfWidth(z, aspect) { return -z / FOCAL * aspect; }

  /** One large animal. It steers toward waypoints at a limited turn rate and banks into the turn.
   *  `roam: 'cross'` swims right through the view and back; 'hover' patrols the page margins. */
  function Cruiser(o, rnd, aspect) {
    Object.assign(this, { speed: 1, turn: 0.5, beat: 1, scale: 1, near: -8, far: -18, low: -2, high: 3, roam: 'cross', tint: [1, 1, 1], lean: 0.9, climb: 0.3 }, o);
    this.rnd = rnd;
    this.side = rnd() < 0.5 ? -1 : 1;
    this.phase = rnd() * 10;
    this.yawRate = this.roll = this.pitch = 0;
    this.pos = this.spot(aspect, this.start === undefined ? rnd() * 1.6 - 0.8 : this.start);
    this.aim = this.next(aspect);
    this.yaw = Math.atan2(-(this.aim[2] - this.pos[2]), this.aim[0] - this.pos[0]);
  }
  Cruiser.prototype.spot = function (aspect, across) {
    var z = mix(this.near, this.far, this.rnd());
    return [across * halfWidth(z, aspect), mix(this.low, this.high, this.rnd()), z];
  };
  Cruiser.prototype.next = function (aspect) {
    this.side = -this.side;
    this.patience = 60;
    if (this.roam === 'hover') return this.spot(aspect, this.side * (0.5 + 0.42 * this.rnd()));
    var p = this.spot(aspect, 0);
    p[0] = this.side * (halfWidth(p[2], aspect) + this.scale * 0.8 + 1.5);
    return p;
  };
  Cruiser.prototype.step = function (dt, aspect) {
    var aim = this.lead ? this.lead.beside(this.offset) : this.aim;
    var dx = aim[0] - this.pos[0], dy = aim[1] - this.pos[1], dz = aim[2] - this.pos[2], flat = Math.hypot(dx, dz);
    this.patience -= dt;
    if (!this.lead && (flat < 1 + this.scale * 0.25 || this.patience < 0)) this.aim = this.next(aspect);
    var want = this.lead && flat < 2.5 ? wrapAngle(this.lead.yaw - this.yaw) : wrapAngle(Math.atan2(-dz, dx) - this.yaw);
    this.yawRate += (clamp(want * 0.9, -1, 1) * this.turn - this.yawRate) * Math.min(1, dt * 1.6);
    this.yaw = wrapAngle(this.yaw + this.yawRate * dt);
    var rise = clamp(Math.atan2(dy, Math.max(flat, 2)), -this.climb, this.climb);
    if (this.porpoise) rise += this.porpoise * Math.sin(this.phase * 0.42);
    this.pitch += (rise - this.pitch) * Math.min(1, dt * 0.9);
    this.roll += (clamp(-this.yawRate * this.lean, -0.6, 0.6) - this.roll) * Math.min(1, dt * 1.5);
    // Turtles and squid push, then coast.
    var push = this.glide ? 0.55 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(this.phase), 2) : 1;
    var v = this.speed * push * (this.lead ? clamp(0.6 + flat * 0.16, 0.6, 1.5) : 1);
    this.phase += dt * this.beat * (this.lead ? 0.7 + 0.3 * v / this.speed : 1);
    this.pos[0] += Math.cos(this.yaw) * Math.cos(this.pitch) * v * dt;
    this.pos[1] = clamp(this.pos[1] + Math.sin(this.pitch) * v * dt, FLOOR + this.scale * 0.15, SURFACE);
    this.pos[2] -= Math.sin(this.yaw) * Math.cos(this.pitch) * v * dt;
    this.pos[2] = clamp(this.pos[2], this.far - 8, -4.5);
  };
  Cruiser.prototype.beside = function (o) {
    var c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return [this.pos[0] + c * o[0] + s * o[2], this.pos[1] + o[1], this.pos[2] - s * o[0] + c * o[2]];
  };
  Cruiser.prototype.write = function (out, at) {
    out.set([this.pos[0], this.pos[1], this.pos[2], this.scale, this.yaw, this.pitch, this.roll, this.phase, this.tint[0], this.tint[1], this.tint[2], clamp(this.yawRate, -0.6, 0.6)], at);
  };

  /** Reynolds' boids (separation, alignment, cohesion) following a slow wander, and fleeing `hunters`. */
  function Shoal(o, rnd, aspect) {
    Object.assign(this, { count: 40, scale: 0.5, speed: 1.6, space: 0.55, see: 1.9, near: -9, far: -16, low: -1.5, high: 3, tints: [[1, 1, 1]], beat: 9, pull: 0.5, seed: rnd() * 100, pace: 0.09 }, o);
    this.clock = this.seed;
    this.home = this.goal(aspect);
    this.fish = [];
    for (var i = 0; i < this.count; i++) {
      var r = this.space * Math.cbrt(this.count) * 0.9;
      this.fish.push({ p: [this.home[0] + (rnd() - 0.5) * 2.4 * r, clamp(this.home[1] + (rnd() - 0.5) * r, FLOOR + 0.4, SURFACE), this.home[2] + (rnd() - 0.5) * r],
        v: [this.speed, 0, 0], phase: rnd() * 9, size: this.scale * (0.8 + 0.4 * rnd()), tint: this.tints[i % this.tints.length], yaw: 0, pitch: 0, bend: 0 });
    }
  }
  Shoal.prototype.goal = function (aspect) {
    var c = this.clock * this.pace, z = mix(this.near, this.far, 0.5 + 0.5 * Math.sin(c * 1.3 + this.seed));
    return [Math.sin(c) * halfWidth(z, aspect) * 0.95, mix(this.low, this.high, 0.5 + 0.5 * Math.sin(c * 0.83 + this.seed * 2)), z];
  };
  Shoal.prototype.step = function (dt, aspect, hunters) {
    this.clock += dt;
    var home = this.home = this.goal(aspect), list = this.fish, see2 = this.see * this.see, space = this.space;
    for (var i = 0; i < list.length; i++) {
      var f = list[i], ax = 0, ay = 0, az = 0, n = 0, cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0;
      for (var j = 0; j < list.length; j++) {
        if (i === j) continue;
        var g = list[j], dx = g.p[0] - f.p[0], dy = g.p[1] - f.p[1], dz = g.p[2] - f.p[2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > see2) continue;
        n++; cx += dx; cy += dy; cz += dz; vx += g.v[0]; vy += g.v[1]; vz += g.v[2];
        if (d2 < space * space) { var d = Math.sqrt(d2) + 1e-4, k = (1 - d / space) * 7 / d; ax -= dx * k; ay -= dy * k; az -= dz * k; }
      }
      if (n) {
        ax += cx / n * 0.8 + (vx / n - f.v[0]) * 1.5; ay += cy / n * 0.8 + (vy / n - f.v[1]) * 1.5; az += cz / n * 0.8 + (vz / n - f.v[2]) * 1.5;
      }
      ax += (home[0] - f.p[0]) * this.pull; ay += (home[1] - f.p[1]) * this.pull; az += (home[2] - f.p[2]) * this.pull;
      var fear = 0;
      for (var h = 0; hunters && h < hunters.length; h++) {
        var q = hunters[h].pos, ex = f.p[0] - q[0], ey = f.p[1] - q[1], ez = f.p[2] - q[2], e = Math.hypot(ex, ey, ez) + 1e-4, reach = hunters[h].scale * 0.5 + 1.6;
        if (e < reach) { var m = (1 - e / reach) * 34 / e; fear = 1; ax += ex * m; ay += ey * m; az += ez * m; }
      }
      f.v[0] += ax * dt; f.v[1] += (ay - f.v[1] * 1.2) * dt; f.v[2] += az * dt;
      var speed = Math.hypot(f.v[0], f.v[1], f.v[2]) + 1e-6, top = this.speed * (fear ? 2.6 : 1.35), k2 = clamp(speed, this.speed * 0.55, top) / speed;
      for (var a = 0; a < 3; a++) { f.v[a] *= k2; f.p[a] += f.v[a] * dt; }
      if (f.p[1] < FLOOR + 0.25) { f.p[1] = FLOOR + 0.25; f.v[1] = Math.abs(f.v[1]); }
      if (f.p[1] > SURFACE - 0.3) { f.p[1] = SURFACE - 0.3; f.v[1] = -Math.abs(f.v[1]); }
      if (f.p[2] > -4) { f.p[2] = -4; f.v[2] = -Math.abs(f.v[2]); }
      var turn = wrapAngle(Math.atan2(-f.v[2], f.v[0]) - f.yaw), ease = Math.min(1, dt * 7);
      f.yaw = wrapAngle(f.yaw + turn * ease);
      f.bend += (clamp(turn, -0.7, 0.7) - f.bend) * ease;
      f.pitch += (Math.asin(clamp(f.v[1] / (speed * k2), -0.8, 0.8)) - f.pitch) * ease;
      f.phase += dt * this.beat * (speed * k2) / this.speed;
    }
  };
  Shoal.prototype.write = function (out, at) {
    for (var i = 0; i < this.fish.length; i++, at += 12) {
      var f = this.fish[i];
      out.set([f.p[0], f.p[1], f.p[2], f.size, f.yaw, f.pitch, 0, f.phase, f.tint[0], f.tint[1], f.tint[2], f.bend], at);
    }
  };

  /** Fast squeeze, slow refill. The vertex shader uses the same curve. */
  function squeeze(phase) { var p = phase - Math.floor(phase); return p < 0.28 ? smooth(0, 0.28, p) : 1 - smooth(0.28, 1, p); }

  /** A jellyfish moves only because its bell does: each squeeze is a kick, then drag and a slow sink. */
  function Drifter(o, rnd, aspect) {
    Object.assign(this, { scale: 1, near: -7, far: -18, rate: 0.36, kick: 2.6, sink: 0.12, trail: 3.4, tint: [0.4, 0.9, 1], spread: [0.4, 1] }, o);
    this.rnd = rnd;
    this.side = this.side || (rnd() < 0.5 ? -1 : 1);
    this.phase = rnd() * 10; this.turn = rnd() * TAU; this.v = 0;
    this.place(aspect, rnd() * 1.5 - 0.6);
  }
  Drifter.prototype.place = function (aspect, height) {
    this.z = mix(this.near, this.far, this.rnd());
    this.x = this.side * mix(this.spread[0], this.spread[1], this.rnd()) * halfWidth(this.z, aspect);
    this.y = height * -this.z / FOCAL;
  };
  Drifter.prototype.step = function (dt, aspect) {
    var before = squeeze(this.phase);
    this.phase += dt * this.rate;
    this.v += Math.max(0, squeeze(this.phase) - before) * this.kick * this.rate;
    this.v -= this.v * 0.75 * dt;
    this.turn += dt * 0.07;
    this.leanX = 0.2 * Math.sin(this.turn * 1.7); this.leanZ = 0.2 * Math.cos(this.turn * 1.3);
    this.y += (this.v - this.sink * 0.25) * this.scale * dt;
    this.x += -this.leanX * this.v * this.scale * dt * 0.7;
    var edge = -this.z / FOCAL;
    if (this.y - this.trail * this.scale > edge + 1) { this.place(aspect, 0); this.y = this.z / FOCAL - this.scale * 1.2; }
  };
  Drifter.prototype.write = function (out, at) {
    out.set([this.x, this.y, this.z, this.scale, this.turn, this.leanX, this.leanZ, this.phase, this.tint[0], this.tint[1], this.tint[2], 0], at);
  };

  /** Who lives where. `lite` is the smaller cast for phones and slow machines. */
  function createCast(day, aspect, lite, seed) {
    var rnd = random(seed || (day ? 5 : 9)), cast = {}, narrow = aspect < 0.9;
    function cruise(kind, o) { var c = new Cruiser(o, rnd, aspect); (cast[kind] = cast[kind] || []).push(c); return c; }
    if (day) {
      cruise('shark', { scale: 5.2, speed: 1.35, beat: 2.6, turn: 0.32, near: -11, far: -18, low: -1.5, high: 2.2, start: 0.72 });
      if (!lite) cruise('shark', { scale: 4.2, speed: 1.2, beat: 2.9, turn: 0.32, near: -17, far: -26, low: -2, high: 4, start: -0.3 });
      var lead = cruise('dolphin', { scale: 3.5, speed: 2.5, beat: 4.4, turn: 0.5, near: -11, far: -19, low: 1.5, high: 5, porpoise: 0.3, start: -0.75 });
      cruise('dolphin', { scale: 3.1, speed: 2.5, beat: 4.7, turn: 0.8, lead: lead, offset: [-2.6, -0.9, 1.6], porpoise: 0.3, near: -11, far: -19, start: -0.9 });
      if (!narrow) cruise('dolphin', { scale: 2.3, speed: 2.5, beat: 5.6, turn: 0.9, lead: lead, offset: [-2.2, 1, -1.8], porpoise: 0.3, near: -11, far: -19, start: -1 });
      cruise('turtle', { scale: 2.5, speed: 0.62, beat: 1.5, glide: true, turn: 0.26, near: -7.5, far: -10.5, low: -0.8, high: 2.1, start: 0.82, lean: 1.3, roam: 'hover' });
      if (!lite) cruise('turtle', { scale: 1.9, speed: 0.55, beat: 1.6, glide: true, turn: 0.26, near: -10, far: -15, low: -2, high: 3.5, start: -0.8, lean: 1.3, roam: 'hover' });
      cruise('manta', { scale: 4, speed: 1.15, beat: 1.25, turn: 0.24, near: -13, far: -22, low: 0.5, high: 4.5, start: -0.5, lean: 1.5 });
      var hunters = cast.shark.concat(cast.dolphin);
      cast.minnow = [new Shoal({ count: lite ? 46 : 100, scale: 0.5, near: -8.5, far: -15, low: -0.6, high: 3.4, hunters: hunters }, rnd, aspect)];
      var blue = hex('#2d74e0'), gold = hex('#ffd02e'), orange = hex('#ff7a2c');
      cast.reeffish = [[gold], [orange], [blue, blue, hex('#8be3ff')]].slice(0, lite ? 2 : 3).map(function (tints, i) {
        return new Shoal({ count: lite ? 6 : 9, scale: 0.58, speed: 0.75, space: 0.8, see: 2.6, beat: 7, near: -7.5, far: -13, low: -3.2 + i * 0.5, high: -0.4 + i, tints: tints, pull: 0.35, pace: 0.07 + i * 0.013, hunters: hunters }, rnd, aspect);
      });
    } else {
      cruise('squid', { scale: 9, speed: 0.95, beat: 1.7, glide: true, turn: 0.2, near: -12, far: -17, low: -1.5, high: 2.6, start: -0.62, lean: 0.5, climb: 0.35 });
      cruise('angler', { scale: 2.2, speed: 0.22, beat: 2.2, turn: 0.22, near: -6.6, far: -8.5, low: -1.7, high: 0.3, start: 0.74, roam: 'hover', climb: 0.12 });
      if (!lite) cruise('angler', { scale: 1.7, speed: 0.2, beat: 2.4, turn: 0.22, near: -9, far: -13, low: -2.8, high: 2, start: -0.8, roam: 'hover', climb: 0.12 });
      cruise('siphonophore', { scale: 13, speed: 0.4, beat: 0.8, turn: 0.1, near: -12, far: -18, low: 2, high: 4.6, start: 0.4, lean: 0, climb: 0.1 });
      cast.minnow = [new Shoal({ count: lite ? 20 : 44, scale: 0.42, speed: 0.8, space: 0.9, see: 2.6, near: -9, far: -17, low: -2.5, high: 2.5, pace: 0.05, hunters: cast.squid }, rnd, aspect)];
      var glow = ['#35d6ff', '#ff6fc7', '#8f7bff', '#3dffc4', '#ffad5c', '#57a8ff', '#d877ff', '#38f0e0', '#ff7f9f'].map(hex);
      cast.jelly = glow.slice(0, lite ? 5 : 9).map(function (tint, i) {
        return new Drifter({ tint: tint, side: i % 2 ? -1 : 1, scale: [1.05, 0.8, 0.62, 1.3, 0.5, 1, 0.75, 0.45, 0.9][i], rate: [0.3, 0.36, 0.44, 0.26, 0.5, 0.32, 0.38, 0.54, 0.34][i], near: -6.5 - i * 0.7, far: -9 - i * 1.3, spread: i > 4 ? [0.05, 1] : [0.5, 0.96] }, rnd, aspect);
      });
      cast.comb = [0, 1, 2].slice(0, lite ? 2 : 3).map(function (i) {
        return new Drifter({ side: i % 2 ? 1 : -1, scale: 0.42 + 0.13 * i, rate: 0.2, kick: 1.5, near: -6, far: -11, trail: 1, tint: [0.75, 0.95, 1], spread: [0.45, 0.95] }, rnd, aspect);
      });
    }
    return cast;
  }
  function stepCast(cast, dt, aspect) {
    Object.keys(cast).forEach(function (kind) { cast[kind].forEach(function (one) { one.step(dt, aspect, one.hunters); }); });
  }

  /** The anglerfish's lamp in world space, so it can light the fish that carries it. */
  function lurePosition(a) {
    var x = LURE[0], y = LURE[1], cp = Math.cos(a.pitch), sp = Math.sin(a.pitch), cr = Math.cos(a.roll), sr = Math.sin(a.roll);
    var ry = y * cr, rz = y * sr, px = x * cp - ry * sp, py = x * sp + ry * cp, c = Math.cos(a.yaw), s = Math.sin(a.yaw);
    return [a.pos[0] + a.scale * (px * c + rz * s), a.pos[1] + a.scale * py, a.pos[2] + a.scale * (rz * c - px * s)];
  }

  /* ── Shaders ─────────────────────────────────────────────────── */
  var COMMON = `#version 300 es
  precision highp float;
  uniform float time, dive, aspect, fog; uniform vec3 eye; uniform mat3 look;
  const float F = 2.1445;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  // Sunlight focused by ripples: thin bright threads round dim cells.
  float caustic(vec2 p, float t){ float s = 0.;
    for (int i = 0; i < 3; i++) { float k = float(i);
      p += .55 * sin(p.yx * 1.6 + vec2(t * .8, -t * .65) + k * 2.1);
      s += 1. - abs(sin(p.x * 1.1 + p.y * .6 + k * 1.7 + t * .3)); }
    return pow(s / 3., 5.) * 2.2; }
  // Colour of open water along a direction. Everything fades to this, so distance reads as depth.
  vec3 water(vec3 d){
    float h = clamp(d.y * 1.1 + .5, 0., 1.);
    vec3 day = mix(mix(vec3(.20,.63,.77), vec3(.42,.80,.89), smoothstep(0., .5, h)), vec3(.72,.95,.97), smoothstep(.45, 1., h));
    vec3 night = mix(mix(vec3(.002,.010,.026), vec3(.006,.036,.072), smoothstep(0., .55, h)), vec3(.012,.115,.185), smoothstep(.5, 1.05, h));
    return mix(day, night, dive); }
  `;

  var WATER_VS = `#version 300 es
  in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 1., 1.); }`;
  var WATER_FS = COMMON + `
  in vec2 uv; out vec4 color;
  void main(){
    vec3 d = normalize(transpose(look) * vec3(uv.x * aspect / F, uv.y / F, -1.));
    vec3 c = water(d);
    float sun = 1. - dive;
    if (sun > 0.) {
      if (d.y > .02) { // the underside of the surface
        float t = (${SURFACE.toFixed(1)} - eye.y) / d.y; vec2 q = eye.xz + d.xz * t;
        float wave = caustic(q * .34, time * .8), swell = noise(q * .22 + time * .22);
        c += sun * exp(-t * .035) * (vec3(.95,1.,.97) * wave * .5 + vec3(.22,.2,.16) * (swell - .4));
      } else if (d.y < -.02) { // sand, rippled by the swell
        float t = (${FLOOR.toFixed(1)} - eye.y) / d.y; vec2 q = eye.xz + d.xz * t;
        float ripple = sin(q.x * 2.2 + noise(q * .7) * 5. + q.y * .8) * .5 + .5;
        vec3 sand = vec3(1.,.93,.74) * (.78 + .08 * ripple + .16 * noise(q * .45)) + caustic(q * .75, time) * vec3(.40,.40,.30);
        c = mix(c, sand, sun * exp(-t * fog * .85) * smoothstep(-.02, -.12, d.y));
      }
    }
    // Warm surface light lingers above the cooler water at twilight.
    float twilight = 4. * sun * dive;
    float gleam = exp(-1.7 * length(vec2((uv.x - .35) * aspect, uv.y - 1.)));
    c += twilight * (vec3(.29,.105,.035) * gleam + vec3(.025,-.032,.045));
    // Shafts fan out from the sun's refracted position above the frame.
    vec2 s = vec2(uv.x * aspect - .35 * aspect, 2.1 - uv.y);
    float a = s.x / s.y;
    float shaft = noise(vec2(a * 7. + time * .05, time * .11)) * noise(vec2(a * 17. - time * .08, 4. + time * .07));
    c += smoothstep(.1, .85, shaft) * smoothstep(-1.2, 1.3, uv.y) * mix(vec3(.30,.29,.22), vec3(.004,.035,.05), dive);
    c += (hash(gl_FragCoord.xy + fract(time)) - .5) / 160.;
    color = vec4(c, 1.);
  }`;

  var BODY_VS = COMMON + `
  layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec3 tone; layout(location=3) in vec2 extra;
  layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC;
  uniform int mode;
  out vec3 vN, vW, vTone, vTint, vL; out vec2 vE; out float vDist;
  float squeeze(float p){ p = fract(p); return p < .28 ? smoothstep(0., .28, p) : 1. - smoothstep(.28, 1., p); }
  mat3 turn(vec3 r){ float c = cos(r.x), s = sin(r.x), d = cos(r.y), e = sin(r.y), f = cos(r.z), g = sin(r.z);
    return mat3(c, 0., -s, 0., 1., 0., s, 0., c) * mat3(d, e, 0., -e, d, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., f, g, 0., -g, f); }
  void main(){
    vec3 p = pos, n = nor; float ph = iB.w, back = max(0., .5 - p.x), w = extra.y;
    float strand = floor(w / 4.); w -= strand * 4.; strand *= 2.4; // each arm or tentacle bends as one piece
    if (mode == 1) { // side to side: fish and sharks
      float amp = .012 + .085 * back * back, a = back * 5.2 - ph;
      p.z += amp * sin(a) + iC.w * .22 * back * back;
      n.x += amp * 5.2 * cos(a) * n.z;
      p.z += sign(p.z) * w * .06 * sin(ph * .6);
    } else if (mode == 2) { // up and down: dolphins are mammals
      float amp = .008 + .10 * back * back; p.y += amp * sin(back * 3.2 - ph); n.x += amp * 3.2 * cos(back * 3.2 - ph) * n.y;
      p.z += iC.w * .16 * back * back;
    } else if (mode == 3) { // turtle: the front flippers fly
      p.y += w * w * .24 * sin(ph) + w * .04 * sin(ph - 1.2); p.x -= w * .09 * cos(ph);
    } else if (mode == 4) { // manta
      float u = abs(p.z) / .74; p.y += .30 * pow(u, 1.6) * sin(ph - u * 1.1) + .02 * sin(ph + 2.); n.z -= sign(p.z) * .5 * u * sin(ph - u * 1.1) * n.y;
      p.y += step(p.x, -.3) * .05 * sin(p.x * 7. + ph);
    } else if (mode == 5) { // jellyfish
      float l = max(0., w - 1.), m = min(w, 1.), c = squeeze(ph - l * .3);
      p.xz *= 1. - .34 * c * m * m; p.y += c * (.16 * (1. - m) + .16 * m) ;
      p.xz += l * (.34 + .2 * l) * vec2(sin(ph * 2.6 - l * 5. + strand), cos(ph * 2.1 - l * 4.3 + strand * 1.7));
      p.y += l * .22 * c;
    } else if (mode == 6) { // squid: mantle pumps, arms trail
      float c = .5 + .5 * sin(ph); if (p.x > 0. && w == 0.) p.yz *= 1.06 - .2 * c * smoothstep(.5, .1, p.x);
      p.yz *= 1. + w * (.5 - .9 * c); p.yz += w * w * .07 * vec2(sin(ph * .9 - w * 4. + strand), cos(ph * .7 - w * 3.6 + strand * 2.));
      p.y += step(.06, abs(p.z)) * step(.2, p.x) * (abs(p.z) - .06) * .35 * sin(ph * 2. + p.x * 26.);
      p.z += iC.w * .5 * back * back;
    } else if (mode == 7) { // siphonophore: one long slow wave
      p.y += .07 * sin(p.x * 9. + ph) + .03 * sin(p.x * 21. + ph * 1.7); p.z += .09 * sin(p.x * 6.5 - ph * .8);
    } else if (w > 0.) { // kelp in the swell
      p.x += p.y * p.y * (.13 * sin(time * .55 + ph) + .035 * sin(time * 1.3 + p.y * 6. + ph * 2.)); p.z += p.y * .03 * sin(time * .8 + p.y * 5. + ph);
    }
    mat3 r = turn(iB.xyz);
    vW = iA.xyz + r * p * iA.w; vN = r * n; vL = pos; vTone = tone; vTint = iC.rgb; vE = vec2(extra.x, w);
    vec3 v = look * (vW - eye); vDist = length(vW - eye);
    gl_Position = vec4(v.x * F / aspect, v.y * F, -v.z * 1.004 - .4, -v.z);
  }`;

  var BODY_FS = COMMON + `
  in vec3 vN, vW, vTone, vTint, vL; in vec2 vE; in float vDist; out vec4 color;
  uniform int kind; uniform vec4 lamps[2]; uniform float column;
  vec3 rainbow(float h){ return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
  void main(){
    vec3 v = normalize(eye - vW), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
    float rim = 1. - max(dot(n, v), 0.), glow = vE.x, keep = exp(-vDist * fog);
    vec3 sea = water(-v), c = vTone * vTint;
    if (kind == 4) { // clear animals: light gathers where you look along the skin
      float a = atan(vL.z, vL.x), r = length(vL.xz), bell = step(vE.y, 1.);
      float rib = pow(abs(cos(a * 8.)), 22.) * bell * .5, heart = bell * smoothstep(.17, .03, abs(r - .3 - .13 * abs(cos(a * 2.)))) * .55;
      float pulse = .75 + .25 * sin(time * 1.1 + vW.x * 2.), fade = 1. - .75 * max(0., vE.y - 1.);
      color = vec4(vTint * (.05 + .8 * pow(rim, 1.8) * mix(.55, 1., bell) + rib + heart + glow * .32 * (1. - bell) + smoothstep(.93, 1., vE.y) * bell * .45) * pulse * fade * keep * 1.15, 1.); return;
    }
    if (kind == 5) { // comb jelly: beating combs split light into running rainbows
      float a = atan(vL.z / .8, vL.x), row = pow(abs(cos(a * 4.)), 60.), run = vL.y * 1.6 - time * .55;
      float beat = .45 + .55 * pow(.5 + .5 * sin(run * 16.), 2.);
      color = vec4((vTint * vec3(.5,.75,1.) * (.04 + .6 * pow(rim, 2.4)) + rainbow(run) * row * beat * 1.15) * keep, 1.); return;
    }
    if (kind == 6) { color = vec4(c * (.2 + glow + .5 * rim) * (.6 + .4 * sin(vL.x * 30. + time * 2.4)) * keep, 1.); return; }
    if (kind == 1 && vN.y > -2. && vTone.r > .45 && vTone.b < .3) { // turtle scutes
      vec2 q = vec2(vL.x * 8.6, vL.z * 8.2), best = vec2(9.), cell = floor(q);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = cell + vec2(x, y); vec2 o = g + .5 + .5 * vec2(mod(g.y, 2.) - .5, 0.); float d = length(q - o); if (d < best.x) best = vec2(d, best.x); else if (d < best.y) best.y = d; }
      c = mix(vec3(.86,.75,.45), c * (.75 + .5 * noise(q * 3.)) * (1.25 - .45 * best.x), smoothstep(.04, .14, best.y - best.x));
    }
    if (kind == 1 && vTone.g > vTone.r) c *= .72 + .5 * smoothstep(.35, .5, noise(vL.xz * 42.)); // scaled skin
    if (kind == 2) { // reef fish
      float band = smoothstep(.028, .018, abs(vL.x - .2)) + smoothstep(.035, .025, abs(vL.x + .06)), clown = step(.9, vTint.r) * step(vTint.g, .6);
      c = mix(c, vec3(.98), band * clown); c = mix(c, c * .55, smoothstep(-.22, -.3, vL.x) * (1. - clown) * step(vTint.r, .4));
    }
    if (kind == 3) c = mix(c, vec3(.8,.95,1.), .35 * (1. - dive));
    if (kind == 7) c *= .78 + .4 * noise(vL.xz * 9. + vL.y * 7.);
    if (kind == 9) { // brain coral: one long folded ridge
      vec2 q = vL.xz * 5. + vL.y * 3.; float fold = abs(sin(q.x * 3. + 5. * noise(q * 1.3) + 3.5 * noise(q * 2.6 + 7.)));
      c *= .80 + .24 * smoothstep(0., .95, fold) + .12 * noise(vL.xz * 30.); }
    if (kind == 8) c *= .7 + .55 * noise(vL.xz * vec2(60., 90.) + vL.y * 50.);

    float top = n.y * .5 + .5, sun = 1. - dive;
    vec3 lit = c * mix(vec3(.60,.69,.74), vec3(1.26,1.24,1.14), smoothstep(.1, .95, top));
    lit += c * caustic(vW.xz * .95 + vW.y * .4, time) * max(n.y, 0.) * .75;
    if (kind == 3) lit += pow(max(0., dot(reflect(-v, n), normalize(vec3(.25,.9,.35)))), 10.) * .8; // silver scales flash as the shoal turns
    lit += sea * pow(rim, 3.) * .25;

    vec3 deep = c * (vec3(.07,.10,.13) + vec3(.05,.14,.18) * top) + vec3(.03,.22,.31) * pow(rim, 2.2);
    for (int i = 0; i < 2; i++) { vec3 l = lamps[i].xyz - vW; float d2 = dot(l, l); deep += c * vec3(.62,1.,.92) * lamps[i].w * (.25 + .75 * max(0., dot(n, normalize(l)))) / (1. + d2 * 1.7); }
    if (kind == 8) { // squid skin: colour cells, and sparks of light running down the body
      vec2 q = vec2(vL.x * 44., atan(vL.z, vL.y) * 4.), g = floor(q); float d = length(fract(q) - .5 - .3 * (vec2(hash(g), hash(g + 9.)) - .5));
      deep = deep * 1.7 + c * (.13 + .16 * top) + vec3(.3,.85,1.) * smoothstep(.2, .04, d) * step(.62, hash(g + 3.)) * pow(.5 + .5 * sin(time * 1.5 + vL.x * 16.), 2.) * .9;
    }
    if (kind == 3) { // lanternfish wear a row of lights along the belly
      float spot = smoothstep(.034, .012, length(vec2(mod(vL.x, .09) - .045, (vL.y + .045) * .9)));
      deep += vec3(.35,.85,1.) * spot * step(abs(vL.x), .34) * 1.5;
    }
    c = mix(lit, deep, dive) + vTone * vTint * glow;
    // Haze the middle of a bright page a little so dark bodies never sit behind its text.
    float x = abs(gl_FragCoord.x / column - 1.);
    float page = sun * smoothstep(.94, .8, x);
    color = vec4(mix(mix(sea, c, keep), max(sea, vec3(.60,.88,.93)), page * .6), 1.);
  }`;

  // Marine snow, bubbles and plankton: a box of specks that wraps round the camera.
  var SPECK_VS = COMMON + `
  layout(location=0) in vec4 seed; uniform vec3 stir; uniform float px; out vec4 tint; out float bubble;
  void main(){
    float rises = step(.86, seed.w);
    bubble = rises * (1. - dive);
    vec3 box = vec3(34., 20., 22.);
    vec3 p = seed.xyz * box + vec3(time * .12, time * mix(-.09, .9, rises), 0.);
    p.xz += vec2(sin(time * .3 + seed.w * 40.), cos(time * .24 + seed.w * 70.)) * .35;
    p = mod(p - eye + box * .5, box) - box * .5 + eye; p.z -= 13.;
    vec3 v = look * (p - eye);
    gl_Position = vec4(v.x * F / aspect, v.y * F, -v.z * 1.004 - .4, -v.z);
    vec2 s = (gl_Position.xy / gl_Position.w - stir.xy) * vec2(aspect, 1.);
    float near = exp(-dot(s, s) * 16.) * stir.z, live = step(.55, fract(seed.w * 17.));
    float twinkle = pow(.5 + .5 * sin(time * (.5 + seed.w) + seed.w * 90.), 12.) * live;
    float size = mix(mix(.028, .075, seed.w * seed.w), .13 * fract(seed.w * 31.) + .05, bubble);
    gl_PointSize = clamp(size * (1. + dive * (twinkle * .7 + near * live * 2.)) * px * F / -v.z, 1., 40.);
    vec3 spark = mix(vec3(.2,.8,1.), vec3(.35,1.,.75), fract(seed.w * 53.));
    tint = vec4(mix(vec3(.9,1.,1.), mix(vec3(.45,.62,.7), spark, min(1., twinkle + near * live)), dive), mix(mix(.3, .75, bubble), .2 + .8 * twinkle + near * live * 1.4, dive) * smoothstep(-25., -16., v.z) * smoothstep(-1.5, -4., v.z));
    if (gl_VertexID >= 380) tint.a *= dive;
  }`;
  var SPECK_FS = `#version 300 es
  precision highp float; uniform float dive; in vec4 tint; in float bubble; out vec4 color;
  void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q);
    float soft = smoothstep(1., .1, r), ring = smoothstep(1., .9, r) * (.2 + .8 * smoothstep(.5, .92, r)) + smoothstep(.3, .05, length(q - vec2(-.35, -.4)));
    color = vec4(tint.rgb, 1. - dive) * tint.a * mix(soft, ring, bubble); }`;

  // Halos of scattered light round anything that glows.
  var HALO_VS = COMMON + `
  layout(location=0) in vec4 at; layout(location=1) in vec3 tone; uniform float px; out vec3 tint;
  void main(){ vec3 v = look * (at.xyz - eye); gl_Position = vec4(v.x * F / aspect, v.y * F, -v.z * 1.004 - .4, -v.z);
    vec2 n = abs(gl_Position.xy / gl_Position.w); gl_PointSize = min(at.w * px * F / -v.z, 500.);
    tint = tone * exp(v.z * fog) * smoothstep(1., .75, max(n.x, n.y)); }`;
  var HALO_FS = `#version 300 es
  precision highp float; in vec3 tint; out vec4 color;
  void main(){ float r = length(gl_PointCoord * 2. - 1.); float g = max(0., 1. - r); color = vec4(tint * (g * g * .55 + pow(g, 7.) * .8), 1.); }`;

  // [mesh, deformation, material, see-through]
  var SPECIES = {
    boulder: [0, 9], coral: [0, 7], kelp: [0, 7],
    shark: [1, 0], dolphin: [2, 0], turtle: [3, 1], manta: [4, 0], minnow: [1, 3], reeffish: [1, 2],
    squid: [6, 8], angler: [1, 0], siphonophore: [7, 6, true], jelly: [5, 4, true], comb: [0, 5, true]
  };

  /* ── Renderer ────────────────────────────────────────────────── */
  function create() {
    var surface = document.createElement('canvas');
    var gl = surface.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'low-power' });
    if (!gl || !gl.createVertexArray) return null;

    function program(vs, fs, names) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (pair) {
        var s = gl.createShader(pair[0]);
        gl.shaderSource(s, pair[1]); gl.compileShader(s); gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var at = { program: p };
      ['time', 'dive', 'aspect', 'fog', 'eye', 'look'].concat(names).forEach(function (n) { at[n] = gl.getUniformLocation(p, n); });
      return at;
    }
    var waterP, bodyP, speckP, haloP;
    try {
      waterP = program(WATER_VS, WATER_FS, []);
      bodyP = program(BODY_VS, BODY_FS, ['mode', 'kind', 'lamps', 'column']);
      speckP = program(SPECK_VS, SPECK_FS, ['stir', 'px']);
      haloP = program(HALO_VS, HALO_FS, ['px']);
    } catch (error) { console.warn('Ocean background unavailable:', error.message); return null; }

    function attributes(list, stride, divisor) {
      list.forEach(function (a) {
        gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, stride * 4, a[2] * 4);
        if (divisor) gl.vertexAttribDivisor(a[0], 1);
      });
    }
    function buffer(data, usage) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW); return b; }

    var quad = gl.createVertexArray(); gl.bindVertexArray(quad); buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    var corner = gl.getAttribLocation(waterP.program, 'p'); attributes([[corner, 2, 0]], 2);

    var specks = gl.createVertexArray(), SPECKS = 620, rnd = random(3), seeds = new Float32Array(SPECKS * 4).map(function () { return rnd(); });
    gl.bindVertexArray(specks); buffer(seeds); attributes([[0, 4, 0]], 4);
    var halos = gl.createVertexArray(), haloData = new Float32Array(7 * 32); gl.bindVertexArray(halos);
    var haloBuffer = buffer(haloData, gl.DYNAMIC_DRAW); attributes([[0, 4, 0], [1, 3, 4]], 7);

    // Meshes are built the first time their animal appears.
    var meshes = {};
    function mesh(kind) {
      if (meshes[kind]) return meshes[kind];
      var m = build[kind](), vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      buffer(new Float32Array(m.v)); attributes([[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]], STRIDE);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW);
      var data = new Float32Array(12 * 128), b = buffer(data, gl.DYNAMIC_DRAW); attributes([[4, 4, 0], [5, 4, 4], [6, 4, 8]], 12, true);
      return meshes[kind] = { vao: vao, size: m.i.length, data: data, buffer: b };
    }

    var width = 0, height = 0, aspect = 1, lite = null, budget = 0, casts = {}, reef = null, last = null, frames = 0;
    var dive = null, camera = { x: 0, y: 0, scroll: 0 }, stir = [0, 0, 0], lastView = null;

    function resize(w, h, economy) {
      width = w; height = h; aspect = w / h; budget = economy ? 520000 : 1350000;
      var scale = Math.min(1.25, Math.sqrt(budget / (w * h)));
      surface.width = Math.max(1, Math.round(w * scale)); surface.height = Math.max(1, Math.round(h * scale));
    }
    function cast(day) {
      var id = day ? 'day' : 'night';
      if (!casts[id]) {
        casts[id] = createCast(day, aspect, lite);
        // Let shoals form and turns begin before anyone looks, so a still picture is a good one too.
        for (var i = 0; i < 24; i++) stepCast(casts[id], 1 / 20, aspect);
      }
      return casts[id];
    }
    function plantReef() {
      var r = random(21), out = { boulder: [], coral: [], kelp: [] };
      function plant(kind, x, z, scale, tint) { out[kind].push([x, FLOOR - 0.05, z, scale, r() * 6, 0, 0, r() * 9, tint[0], tint[1], tint[2], 0]); }
      var corals = ['#ff7f8f', '#ffb14f', '#d77be0', '#ff9a6b', '#f4e27a'].map(hex), stones = ['#b98a78', '#a7a06b', '#8f9fa0'].map(hex);
      for (var side = -1; side <= 1; side += 2) for (var i = 0; i < 8; i++) {
        var z = -11.5 - i * 1.5, half = halfWidth(z, aspect), x = side * half * (0.5 + 0.55 * r());
        plant('boulder', x, z, 0.7 + r() * 0.9, stones[i % 3]);
        plant('coral', x + r() * 2 - 1, z + 0.9, 0.9 + r() * 0.8, corals[(i + (side > 0 ? 2 : 0)) % 5]);
        if (i % 2) plant('coral', x - 1.6 * side, z - 0.5, 0.8 + r() * 0.6, corals[(i + 3) % 5]);
        if (i < 6) for (var k = 0; k < 2; k++) plant('kelp', side * half * (0.8 + 0.22 * r()), z - 1, 6.5 + r() * 4, [0.85 + r() * 0.3, 1, 0.9]);
      }
      return out;
    }

    function shared(p, now, fog, eye, look) {
      gl.useProgram(p.program);
      gl.uniform1f(p.time, now); gl.uniform1f(p.dive, shade(dive)); gl.uniform1f(p.aspect, aspect); gl.uniform1f(p.fog, fog);
      gl.uniform3fv(p.eye, eye); gl.uniformMatrix3fv(p.look, false, look);
    }
    function shade(v) { return smooth(0, 1, v); }

    function paint(kind, count) {
      if (!count) return;
      var m = mesh(kind), s = SPECIES[kind];
      gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, count * 12);
      gl.uniform1i(bodyP.mode, s[0]); gl.uniform1i(bodyP.kind, s[1]);
      gl.drawElementsInstanced(gl.TRIANGLES, m.size, gl.UNSIGNED_SHORT, 0, count);
    }

    var api = {
      failed: false,
      pause: function () { last = null; },
      stats: function () {
        var animals = {};
        Object.keys(casts).forEach(function (id) { Object.keys(casts[id]).forEach(function (k) { animals[k] = casts[id][k].reduce(function (n, one) { return n + (one.fish ? one.fish.length : 1); }, 0); }); });
        return { frames: frames, dive: dive, pixels: surface.width * surface.height, animals: animals, error: gl.getError() };
      },
      /** seconds: the background's own clock (already slowed for gentle motion). view: pointer, −1…1. */
      draw: function (ctx, w, h, seconds, o) {
        if (api.failed) return false;
        if (w !== width || h !== height || (budget < 1e6) !== !!o.economy) {
          var old = aspect; resize(w, h, o.economy);
          if (lite === null) lite = !!o.economy || w < 700;
          if (Math.abs(old - aspect) > 0.15) { casts = {}; reef = null; }
        }
        var dt = last === null ? 0 : clamp(seconds - last, 0, 0.12); last = seconds;
        var target = o.day ? 0 : 1;
        // The dive: keep one reversible clock for lighting, camera and wildlife.
        if (dive === null || o.still) dive = target;
        else dive += clamp(target - dive, -dt / 3.6, dt / 3.6);
        var day = dive < 0.5, now = cast(day), depth = shade(dive);
        var sinking = -0.45 * Math.sin(Math.PI * depth);
        var visibility = smooth(0.025, 0.35, Math.abs(dive - 0.5));
        if (dt) stepCast(now, dt, aspect);

        camera.x += (o.view.x - camera.x) * Math.min(1, dt * 3); camera.y += (o.view.y - camera.y) * Math.min(1, dt * 3);
        camera.scroll += (clamp((o.scroll || 0) / 1400, 0, 1) - camera.scroll) * Math.min(1, dt * 2);
        if (lastView) stir[2] = clamp(stir[2] * Math.exp(-dt * 1.3) + Math.hypot(o.aim.x - lastView[0], o.aim.y - lastView[1]) * 1.6, 0, 1);
        lastView = [o.aim.x, o.aim.y]; stir[0] = o.aim.x; stir[1] = -o.aim.y;
        var eye = [camera.x * 0.7 + 0.25 * Math.sin(seconds * 0.11), sinking - camera.y * 0.3 - camera.scroll * 1.3 + 0.12 * Math.sin(seconds * 0.43), 0];
        var yaw = camera.x * 0.05 + 0.012 * Math.sin(seconds * 0.17), pitch = 0.05 * (1 - depth) - camera.y * 0.03;
        var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
        // World → camera, column-major.
        var look = [cy, -sx * sy, -cx * sy, 0, cx, -sx, sy, sx * cy, cx * cy];
        var fog = mix(0.024, 0.045, dive) + 0.08 * Math.sin(Math.PI * depth);

        gl.viewport(0, 0, surface.width, surface.height);
        gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        shared(waterP, seconds, fog, eye, look); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.DEPTH_TEST);
        gl.blendColor(0, 0, 0, visibility);
        if (visibility < 1) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        }
        shared(bodyP, seconds, fog, eye, look); gl.uniform1f(bodyP.column, surface.width / 2);
        var lamps = new Float32Array(8), lit = [], flicker = 0.85 + 0.15 * Math.sin(seconds * 2.1) * Math.sin(seconds * 5.3);
        if (!day) now.angler.forEach(function (a, i) { var at = lurePosition(a); lamps.set([at[0], at[1], at[2], 2.6 * flicker], i * 4); lit.push([at, a.scale * 1.15, [0.42 * flicker, 1 * flicker, 0.86 * flicker]], [at, a.scale * 3.2, [0.03, 0.11, 0.12]]); });
        gl.uniform4fv(bodyP.lamps, lamps);
        if (day) {
          reef = reef || plantReef();
          Object.keys(reef).forEach(function (kind) { var d = mesh(kind).data; reef[kind].forEach(function (row, i) { d.set(row, i * 12); }); paint(kind, reef[kind].length); });
        }
        function animals(clear) {
          Object.keys(now).forEach(function (kind) {
            if (!!SPECIES[kind][2] !== clear) return;
            var data = mesh(kind).data, n = 0;
            now[kind].forEach(function (one) { one.write(data, n * 12); n += one.fish ? one.fish.length : 1; });
            paint(kind, n);
          });
        }
        animals(false);

        gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
        if (!day) {
          animals(true);
          now.jelly.forEach(function (j) { var p = 0.10 + 0.05 * squeeze(j.phase); lit.push([[j.x, j.y + 0.2 * j.scale, j.z], j.scale * 6, [j.tint[0] * p, j.tint[1] * p, j.tint[2] * p]]); });
          lit = lit.slice(0, 32);
          lit.forEach(function (l, i) { haloData.set([l[0][0], l[0][1], l[0][2], l[1], l[2][0], l[2][1], l[2][2]], i * 7); });
          shared(haloP, seconds, fog, eye, look); gl.uniform1f(haloP.px, surface.height / 2);
          gl.bindVertexArray(halos); gl.bindBuffer(gl.ARRAY_BUFFER, haloBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, haloData);
          gl.drawArrays(gl.POINTS, 0, lit.length);
        }
        shared(speckP, seconds, fog, eye, look); gl.uniform3fv(speckP.stir, stir); gl.uniform1f(speckP.px, surface.height / 2);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(specks); gl.drawArrays(gl.POINTS, 0, lite ? 260 : depth === 0 ? 380 : SPECKS);
        gl.bindVertexArray(null);

        frames++;
        ctx.drawImage(surface, 0, 0, w, h);
        return true;
      }
    };
    surface.addEventListener('webglcontextlost', function (e) { e.preventDefault(); api.failed = true; });
    return api;
  }

  root.ClassroomOSOcean = {
    create: create, build: build, SPECIES: SPECIES, STRIDE: STRIDE, FLOOR: FLOOR, SURFACE: SURFACE, squeeze: squeeze,
    createCast: createCast, stepCast: stepCast, Shoal: Shoal, Drifter: Drifter, random: random
  };
})(typeof window !== 'undefined' ? window : this);
