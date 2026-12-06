/* Scatter Plots, Correlation & Regression — pure maths (no DOM).
   Loaded as a browser global (ScatterCorrelationCore) and by node tests. */
(function (global, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    global.ScatterCorrelationCore = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  /* Every plot lives on a 0–10 by 0–10 grid; presets say what the axes mean. */
  var PRESETS = {
    study: {
      label: 'Study time vs quiz score',
      x: 'Hours studied', y: 'Quiz score (out of 10)',
      points: [[0.5, 2.5], [1, 3.5], [1.5, 3], [2, 4.5], [2.5, 4], [3, 5.5], [3.5, 5], [4, 6.5], [5, 6], [5.5, 7.5], [6.5, 7], [7, 8.5], [8, 8], [9, 9.5]]
    },
    phone: {
      label: 'Phone time vs sleep',
      x: 'Hours on a phone after 8 pm', y: 'Hours of sleep',
      points: [[0.5, 9.5], [1, 9], [1.5, 9.2], [2, 8.4], [2.5, 8.6], [3, 7.6], [3.5, 8], [4, 7], [4.5, 7.3], [5, 6.4], [6, 6], [7, 5.2]]
    },
    none: {
      label: 'Birthday vs height',
      x: 'Day of the month you were born (÷3)', y: 'Height (rescaled)',
      points: [[1, 6], [1.5, 3], [2, 8], [2.5, 4.5], [3, 2], [4, 7], [4.5, 4], [5, 9], [6, 3.5], [6.5, 6.5], [7, 2.5], [8, 5.5], [8.5, 8], [9, 4]]
    },
    curve: {
      label: 'A thrown ball (not a line!)',
      x: 'Time after the throw (s ÷ 0.3)', y: 'Height of the ball (m)',
      points: [[0.5, 1.8], [1.5, 4.8], [2.5, 7], [3.5, 8.4], [4.5, 9], [5.5, 8.8], [6.5, 7.8], [7.5, 6], [8.5, 3.4], [9.5, 0.2]]
    },
    outlier: {
      label: 'One point that pulls the line',
      x: 'Hours studied', y: 'Quiz score (out of 10)',
      points: [[1, 3], [1.5, 3.5], [2, 4], [2.5, 4.2], [3, 5], [3.5, 5.2], [4, 6], [4.5, 6.4], [5, 7], [9.5, 1]]
    }
  };

  function mean(a) {
    if (!a.length) return 0;
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i];
    return s / a.length;
  }

  /* Least-squares line ŷ = m·x + b and Pearson's r for a list of [x, y]. */
  function stats(points) {
    var n = points.length;
    var out = { n: n, mx: 0, my: 0, sxx: 0, syy: 0, sxy: 0, m: 0, b: 0, r: 0, r2: 0, sse: 0, valid: false };
    if (!n) return out;
    var xs = points.map(function (p) { return p[0]; });
    var ys = points.map(function (p) { return p[1]; });
    out.mx = mean(xs);
    out.my = mean(ys);
    for (var i = 0; i < n; i++) {
      var dx = xs[i] - out.mx;
      var dy = ys[i] - out.my;
      out.sxx += dx * dx;
      out.syy += dy * dy;
      out.sxy += dx * dy;
    }
    if (n >= 2 && out.sxx > 1e-12) {
      out.m = out.sxy / out.sxx;
      out.b = out.my - out.m * out.mx;
      out.valid = true;
    } else {
      out.m = 0;
      out.b = out.my;
    }
    if (out.sxx > 1e-12 && out.syy > 1e-12) {
      out.r = out.sxy / Math.sqrt(out.sxx * out.syy);
      out.r = Math.max(-1, Math.min(1, out.r));
    }
    out.r2 = out.r * out.r;
    out.sse = sseForLine(points, out.m, out.b);
    return out;
  }

  function predict(m, b, x) { return m * x + b; }

  function residuals(points, m, b) {
    return points.map(function (p) { return p[1] - predict(m, b, p[0]); });
  }

  function sseForLine(points, m, b) {
    var s = 0;
    for (var i = 0; i < points.length; i++) {
      var e = points[i][1] - predict(m, b, points[i][0]);
      s += e * e;
    }
    return s;
  }

  /* Line through two handle points (the student's "fit by eye" line). */
  function lineThrough(p, q) {
    var dx = q[0] - p[0];
    if (Math.abs(dx) < 1e-9) return null;
    var m = (q[1] - p[1]) / dx;
    return { m: m, b: p[1] - m * p[0] };
  }

  function describeR(r) {
    var a = Math.abs(r);
    if (a < 0.1) return 'no linear correlation';
    var strength = a >= 0.8 ? 'strong' : a >= 0.5 ? 'moderate' : 'weak';
    return strength + ' ' + (r > 0 ? 'positive' : 'negative');
  }

  /* Seeded generator so every class sees the same "random" plot for a seed. */
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gauss(rand) {
    var u = Math.max(1e-12, rand());
    var v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function rescale(a, lo, hi) {
    var min = Math.min.apply(null, a);
    var max = Math.max.apply(null, a);
    var span = max - min || 1;
    return a.map(function (v) { return lo + (v - min) / span * (hi - lo); });
  }

  /* n points whose correlation is exactly `r` (to rounding). x and the noise are
     made orthogonal, so y = r·x + √(1−r²)·z has r exactly; rescaling each axis by
     a positive factor keeps r unchanged. */
  function makeCorrelated(seed, n, r) {
    var rand = rng(seed);
    var x = [];
    var z = [];
    for (var i = 0; i < n; i++) { x.push(gauss(rand)); z.push(gauss(rand)); }
    var mx = mean(x);
    var mz = mean(z);
    x = x.map(function (v) { return v - mx; });
    z = z.map(function (v) { return v - mz; });
    var xx = 0;
    var xz = 0;
    for (i = 0; i < n; i++) { xx += x[i] * x[i]; xz += x[i] * z[i]; }
    z = z.map(function (v, k) { return v - (xz / xx) * x[k]; });
    var zz = 0;
    for (i = 0; i < n; i++) zz += z[i] * z[i];
    var sx = Math.sqrt(xx);
    var sz = Math.sqrt(zz) || 1;
    var rr = Math.max(-1, Math.min(1, r));
    var y = x.map(function (v, k) { return rr * v / sx + Math.sqrt(1 - rr * rr) * z[k] / sz; });
    var X = rescale(x, 0.6, 9.4);
    var Y = rescale(y, 0.6, 9.4);
    return X.map(function (v, k) { return [v, Y[k]]; });
  }

  /* Correlation-guessing round: a seed → a target r between −0.95 and 0.95. */
  function guessRound(seed) {
    var rand = rng(seed * 7919 + 17);
    var r = Math.round((rand() * 1.9 - 0.95) * 100) / 100;
    var n = 25 + Math.floor(rand() * 16);
    var pts = makeCorrelated(seed, n, r);
    return { r: stats(pts).r, points: pts };
  }

  function guessScore(guess, actual) {
    var err = Math.abs(guess - actual);
    if (err <= 0.05) return 3;
    if (err <= 0.15) return 2;
    if (err <= 0.3) return 1;
    return 0;
  }

  /* The confounder story: 36 summer-season weeks. Temperature drives both ice
     cream sales and lifeguard rescues; neither one affects the other. */
  function confounderWeeks(seed) {
    var rand = rng(seed || 19);
    var weeks = [];
    for (var i = 0; i < 36; i++) {
      var tempC = 10 + 22 * (i / 35) + gauss(rand) * 1.5;
      var iceCream = 40 + 9 * (tempC - 10) + gauss(rand) * 18;   // tubs sold
      var rescues = 0.5 + 0.38 * (tempC - 10) + gauss(rand) * 1.4; // rescues per week
      weeks.push({
        tempC: Math.round(tempC * 10) / 10,
        iceCream: Math.max(0, Math.round(iceCream)),
        rescues: Math.max(0, Math.round(rescues)),
        band: tempC < 17 ? 'cool' : tempC < 24 ? 'warm' : 'hot'
      });
    }
    return weeks;
  }

  function weeksToPoints(weeks) {
    return weeks.map(function (w) { return [w.iceCream, w.rescues]; });
  }

  /* "Take away the heat": predict each variable from temperature, keep only the
     leftovers (residuals), and correlate those. This is the partial correlation;
     if heat explains the link, the leftovers have r near 0. */
  function controlForHeat(weeks) {
    var temps = weeks.map(function (w) { return w.tempC; });
    var iceFit = stats(weeks.map(function (w, i) { return [temps[i], w.iceCream]; }));
    var resFit = stats(weeks.map(function (w, i) { return [temps[i], w.rescues]; }));
    var pts = weeks.map(function (w, i) {
      return [w.iceCream - predict(iceFit.m, iceFit.b, temps[i]), w.rescues - predict(resFit.m, resFit.b, temps[i])];
    });
    return { points: pts, r: stats(pts).r, iceVsTemp: iceFit.r, rescuesVsTemp: resFit.r };
  }

  /* Truncated-axis bar chart: how much bigger the second bar *looks* vs *is*. */
  function axisExaggeration(small, big, axisStart) {
    var s = Math.max(0, Math.min(axisStart, small - 1e-9));
    return {
      realRatio: big / small,
      drawnRatio: (big - s) / (small - s),
      axisStart: s
    };
  }

  /* Extrapolation story: a child's height from age 2 to 12, fitted by a line. */
  var CHILD_HEIGHTS = [[2, 87], [3, 95], [4, 102], [5, 109], [6, 115], [7, 121], [8, 127], [9, 133], [10, 138], [11, 143], [12, 149]];

  function extrapolation(age) {
    var st = stats(CHILD_HEIGHTS);
    var lo = CHILD_HEIGHTS[0][0];
    var hi = CHILD_HEIGHTS[CHILD_HEIGHTS.length - 1][0];
    return {
      m: st.m,
      b: st.b,
      heightCm: predict(st.m, st.b, age),
      inside: age >= lo && age <= hi,
      lo: lo,
      hi: hi
    };
  }

  /* Discovery missions for Lab 1. `mine` is the student's line or null. */
  function evaluateMissions(points, mine) {
    var st = stats(points);
    var mineSse = mine ? sseForLine(points, mine.m, mine.b) : Infinity;
    return {
      strongPos: st.n >= 5 && st.r >= 0.9,
      strongNeg: st.n >= 5 && st.r <= -0.9,
      noCorr: st.n >= 6 && Math.abs(st.r) < 0.1,
      eyeFit: st.n >= 4 && st.valid && !!mine && mineSse <= st.sse * 1.1 + 1e-9
    };
  }

  function f2(v) {
    if (!isFinite(v)) return '—';
    var s = (Math.round(v * 100) / 100).toFixed(2);
    return s === '-0.00' ? '0.00' : s;
  }

  function equation(m, b) {
    var sign = b < 0 ? ' − ' : ' + ';
    return 'ŷ = ' + f2(m).replace('-', '−') + 'x' + sign + f2(Math.abs(b));
  }

  return {
    PRESETS: PRESETS,
    CHILD_HEIGHTS: CHILD_HEIGHTS,
    mean: mean,
    stats: stats,
    predict: predict,
    residuals: residuals,
    sseForLine: sseForLine,
    lineThrough: lineThrough,
    describeR: describeR,
    rng: rng,
    makeCorrelated: makeCorrelated,
    guessRound: guessRound,
    guessScore: guessScore,
    confounderWeeks: confounderWeeks,
    weeksToPoints: weeksToPoints,
    controlForHeat: controlForHeat,
    axisExaggeration: axisExaggeration,
    extrapolation: extrapolation,
    evaluateMissions: evaluateMissions,
    equation: equation,
    f2: f2
  };
}));
