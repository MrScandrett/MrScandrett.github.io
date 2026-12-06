/* Conditional Probability, Bayes & Risk — pure maths (no DOM).
   Loaded as a browser global (ConditionalBayesCore) and by node tests. */
(function (global, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    global.ConditionalBayesCore = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function div(a, b) { return b > 0 ? a / b : 0; }

  /* ── Two-way tables ──────────────────────────────────────────────────
     Counts for two yes/no questions A and B:
       ab = A and B, aOnly = A not B, bOnly = B not A, neither. */
  var TABLES = {
    clubs: {
      label: 'Band and sport',
      a: 'In the band', b: 'Plays a sport',
      notA: 'Not in band', notB: 'No sport',
      counts: { ab: 12, aOnly: 18, bOnly: 28, neither: 42 }
    },
    rain: {
      label: 'Clouds and rain',
      a: 'Rain', b: 'Cloudy morning',
      notA: 'No rain', notB: 'Clear morning',
      counts: { ab: 24, aOnly: 4, bOnly: 26, neither: 46 }
    },
    coins: {
      label: 'Two coins (independent)',
      a: 'Coin 1 heads', b: 'Coin 2 heads',
      notA: 'Coin 1 tails', notB: 'Coin 2 tails',
      counts: { ab: 25, aOnly: 25, bOnly: 25, neither: 25 }
    }
  };

  function twoWay(c) {
    var ab = Math.max(0, c.ab || 0);
    var aOnly = Math.max(0, c.aOnly || 0);
    var bOnly = Math.max(0, c.bOnly || 0);
    var neither = Math.max(0, c.neither || 0);
    var total = ab + aOnly + bOnly + neither;
    var a = ab + aOnly;
    var b = ab + bOnly;
    var out = {
      ab: ab, aOnly: aOnly, bOnly: bOnly, neither: neither,
      total: total, a: a, b: b, notA: total - a, notB: total - b,
      pA: div(a, total), pB: div(b, total), pAB: div(ab, total),
      pAgivenB: div(ab, b), pBgivenA: div(ab, a),
      pAgivenNotB: div(aOnly, total - b), pBgivenNotA: div(bOnly, total - a),
      pAorB: div(ab + aOnly + bOnly, total)
    };
    /* Independent when P(A | B) = P(A); "gap" is how far off it is. */
    out.gap = out.pAgivenB - out.pA;
    out.independent = total > 0 && b > 0 && Math.abs(out.gap) < 0.005;
    return out;
  }

  /* ── Bayes' rule ─────────────────────────────────────────────────────
     prior = P(H), likeH = P(E | H), likeNotH = P(E | not H). */
  function bayes(prior, likeH, likeNotH) {
    var num = prior * likeH;
    var den = num + (1 - prior) * likeNotH;
    return den > 0 ? num / den : prior;
  }

  /* Prevalence steps for the medical-test slider (percent). */
  var PREVALENCE_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 50];

  /* Natural frequencies for a screening test in a population.
     Counts are whole people and always add back up to the population. */
  function screen(o) {
    var pop = Math.max(0, Math.round(o.population || 1000));
    var prev = clamp01(o.prevalence);
    var sens = clamp01(o.sensitivity);
    var spec = clamp01(o.specificity);
    var sick = Math.round(pop * prev);
    var healthy = pop - sick;
    var tp = Math.round(sick * sens);
    var fn = sick - tp;
    var fp = Math.round(healthy * (1 - spec));
    var tn = healthy - fp;
    var pos = tp + fp;
    var neg = fn + tn;
    return {
      population: pop, sick: sick, healthy: healthy,
      tp: tp, fn: fn, fp: fp, tn: tn, positives: pos, negatives: neg,
      /* from the counts, so the words match the picture */
      ppvCount: div(tp, pos), npvCount: div(tn, neg),
      /* exact, from Bayes' rule */
      ppv: bayes(prev, sens, 1 - spec),
      npv: 1 - bayes(prev, 1 - sens, spec),
      accuracy: div(tp + tn, pop)
    };
  }

  /* Probability of being sick after k positive results in a row
     (each test independent given the true state). */
  function repeatPositive(prior, sens, spec, k) {
    var p = prior;
    for (var i = 0; i < k; i++) p = bayes(p, sens, 1 - spec);
    return p;
  }

  /* Odds form: posterior odds = prior odds × likelihood ratio. */
  function toOdds(p) { return p >= 1 ? Infinity : p / (1 - p); }
  function fromOdds(o) { return o === Infinity ? 1 : o / (1 + o); }
  function likelihoodRatio(sens, spec) { return spec >= 1 ? Infinity : sens / (1 - spec); }

  /* ── Mystery coin ────────────────────────────────────────────────────
     Is this coin fair (P(heads) = 0.5) or loaded (P(heads) = bias)?
     Returns the probability the coin is loaded after each flip. */
  function coinPath(prior, bias, flips) {
    var p = prior;
    var path = [p];
    for (var i = 0; i < flips.length; i++) {
      var heads = !!flips[i];
      p = heads ? bayes(p, bias, 0.5) : bayes(p, 1 - bias, 0.5);
      path.push(p);
    }
    return path;
  }

  /* Seeded generator (mulberry32) so a "deal" can be replayed. */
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

  /* ── Relative vs absolute risk ───────────────────────────────────────
     base = cases per `per` people without the exposure; rr = relative risk. */
  function risk(base, rr, per) {
    per = per || 10000;
    var p0 = Math.max(0, base) / per;
    var p1 = Math.min(1, p0 * Math.max(0, rr));
    var extra = p1 - p0;
    return {
      per: per,
      before: p0 * per,
      after: p1 * per,
      extraCases: extra * per,
      relativeChange: rr - 1,
      absoluteChange: extra,
      /* "number needed to harm": how many must be exposed for one extra case */
      nnh: extra > 0 ? 1 / extra : Infinity
    };
  }

  /* ── Icon arrays ─────────────────────────────────────────────────────
     Order icons so each group fills whole rows from the top-left:
     returns an array of group indexes, one per icon. */
  function iconOrder(counts) {
    var out = [];
    for (var g = 0; g < counts.length; g++) {
      for (var i = 0; i < counts[g]; i++) out.push(g);
    }
    return out;
  }

  /* Best grid for n icons in a w × h box: returns { cols, rows, size }. */
  function iconGrid(n, w, h) {
    if (n <= 0 || w <= 0 || h <= 0) return { cols: 0, rows: 0, size: 0 };
    var best = { cols: 1, rows: n, size: 0 };
    for (var cols = 1; cols <= n; cols++) {
      var rows = Math.ceil(n / cols);
      var size = Math.min(w / cols, h / rows);
      if (size > best.size) best = { cols: cols, rows: rows, size: size };
    }
    return best;
  }

  /* ── Missions for the medical-test lab ───────────────────────────── */
  function evaluateMissions(s, settings) {
    return {
      mostlyFalse: s.positives > 0 && s.ppv < 0.5 && settings.sensitivity >= 0.9 && settings.specificity >= 0.9,
      trustworthy: s.ppv >= 0.9 && settings.prevalence <= 0.02,
      retest: settings.tests >= 2 && settings.afterTests >= 0.5 && s.ppv < 0.5
    };
  }

  function pct(p, digits) {
    if (!isFinite(p)) return '—';
    var v = p * 100;
    var d = digits == null ? (v !== 0 && Math.abs(v) < 1 ? 2 : v < 10 ? 1 : v > 99 && v < 100 ? 2 : 0) : digits;
    return v.toFixed(d) + '%';
  }

  function oneIn(p) {
    if (!(p > 0)) return 'never';
    var n = 1 / p;
    return '1 in ' + (n >= 100 ? Math.round(n).toLocaleString('en-US') : (Math.round(n * 10) / 10));
  }

  return {
    TABLES: TABLES,
    PREVALENCE_STEPS: PREVALENCE_STEPS,
    twoWay: twoWay,
    bayes: bayes,
    screen: screen,
    repeatPositive: repeatPositive,
    toOdds: toOdds,
    fromOdds: fromOdds,
    likelihoodRatio: likelihoodRatio,
    coinPath: coinPath,
    rng: rng,
    risk: risk,
    iconOrder: iconOrder,
    iconGrid: iconGrid,
    evaluateMissions: evaluateMissions,
    pct: pct,
    oneIn: oneIn
  };
}));
