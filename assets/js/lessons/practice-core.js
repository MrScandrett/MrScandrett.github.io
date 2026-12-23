/*
 * Practice & How to Practice: pure models (no DOM).
 *   hoursToTarget()      how long 10,000 hours takes at a given daily habit
 *   retentionCurve()     a simplified forgetting-curve model with reviews
 *   relativeAgeSim()     a toy model of the hockey birth-month cutoff
 *   buildSession()       an evidence-based practice session for a skill
 * Tests: node --test tests/practice-core.test.mjs
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PracticeCore = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ── 10,000 hours, in calendar time ─────────────────────────── */
  function hoursToTarget(minutesPerDay, daysPerWeek, target) {
    var m = Math.max(0, Number(minutesPerDay) || 0);
    var d = Math.min(7, Math.max(0, Number(daysPerWeek) || 0));
    var goal = target == null ? 10000 : Number(target);
    var hoursPerWeek = (m * d) / 60;
    var hoursPerYear = hoursPerWeek * 52;
    return {
      hoursPerWeek: hoursPerWeek,
      hoursPerYear: hoursPerYear,
      years: hoursPerYear > 0 ? goal / hoursPerYear : Infinity
    };
  }

  /* ── Forgetting curve with reviews ───────────────────────────────
     Memory strength is a "stability" S in days: retention after t days
     without review is exp(-t / S). A review resets the clock and multiplies
     S, and the multiplier is bigger the more you had forgotten (an effortful
     recall strengthens more than an easy one: Bjork's desirable difficulty).
     A teaching model with the right shape, not a fit to a dataset. */
  var MODEL = { s0: 1, base: 1.5, effort: 6 };

  function retentionCurve(reviewDays, opts) {
    opts = opts || {};
    var horizon = opts.horizon || 60;
    var step = opts.step || 0.25;
    var reviews = (reviewDays || [])
      .map(Number)
      .filter(function (d) { return d > 0 && d <= horizon; })
      .sort(function (a, b) { return a - b; });

    var S = MODEL.s0;
    var last = 0;
    var events = [];
    var ri = 0;

    function recallAt(t) { return Math.exp(-(t - last) / S); }

    var points = [];
    for (var t = 0; t <= horizon + 1e-9; t += step) {
      while (ri < reviews.length && reviews[ri] <= t + 1e-9) {
        var when = reviews[ri];
        var before = recallAt(when);
        S = S * (MODEL.base + MODEL.effort * (1 - before));
        last = when;
        events.push({ day: when, before: before, stability: S });
        ri++;
      }
      points.push({ day: Math.round(t * 1000) / 1000, recall: recallAt(t) });
    }

    function recallOn(day) {
      // Recall on a given day, counting only reviews up to that day.
      var s = MODEL.s0, l = 0;
      for (var i = 0; i < reviews.length && reviews[i] <= day; i++) {
        var b = Math.exp(-(reviews[i] - l) / s);
        s = s * (MODEL.base + MODEL.effort * (1 - b));
        l = reviews[i];
      }
      return Math.exp(-(day - l) / s);
    }

    return { points: points, reviews: events, stability: S, at: recallOn };
  }

  var SCHEDULES = {
    none: { label: 'Study once, never review', days: [] },
    cram: { label: 'Cram the night before (day 29)', days: [29, 29.1, 29.2, 29.3] },
    spaced: { label: 'Spaced: days 1, 3, 7, 14', days: [1, 3, 7, 14] },
    expanding: { label: 'Expanding: 1, 3, 7, 14, 28', days: [1, 3, 7, 14, 28] }
  };

  /* ── Relative age: a toy model of a birth-month cutoff ─────────── */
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
    var u = 1 - rand(), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /*
   * Every child has a talent ~ N(0, 1). At the age-9 tryout (a noisy look, ±0.5 SD), being m months
   * older than the youngest adds maturity * m / 11 (in talent SDs). The top
   * `selectPct`% make the rep team and get `boost` SDs of extra skill per
   * year of better coaching, games and practice for `years` years. By 16 the
   * maturity gap has mostly faded (`fade` of it remains). Elite = top `elitePct`%.
   * Month index 0 = the first month after the cutoff (the oldest children).
   */
  function relativeAgeSim(opts) {
    opts = opts || {};
    var n = opts.n || 6000;
    var maturity = opts.maturity == null ? 1.5 : Number(opts.maturity);
    var selectPct = opts.selectPct == null ? 10 : Number(opts.selectPct);
    var boost = opts.boost == null ? 0.3 : Number(opts.boost);
    var years = opts.years == null ? 7 : Number(opts.years);
    var fade = opts.fade == null ? 0.15 : Number(opts.fade);
    var elitePct = opts.elitePct == null ? 3 : Number(opts.elitePct);
    var rand = rng(opts.seed == null ? 1985 : opts.seed);

    var kids = [];
    for (var i = 0; i < n; i++) {
      var month = Math.floor(rand() * 12);
      var older = 11 - month;
      var talent = gauss(rand);
      // A one-day tryout is a noisy measurement of talent.
      kids.push({ month: month, talent: talent, tryout: talent + maturity * older / 11 + 0.5 * gauss(rand) });
    }

    function topSet(score, pct) {
      var sorted = kids.slice().sort(function (a, b) { return score(b) - score(a); });
      return sorted.slice(0, Math.max(1, Math.round(n * pct / 100)));
    }
    function byMonth(list) {
      var c = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      list.forEach(function (k) { c[k.month]++; });
      return c;
    }

    var picked = topSet(function (k) { return k.tryout; }, selectPct);
    picked.forEach(function (k) { k.picked = true; });
    kids.forEach(function (k) {
      k.later = k.talent + fade * maturity * (11 - k.month) / 11 + (k.picked ? boost * years : 0);
    });
    var elite = topSet(function (k) { return k.later; }, elitePct);

    function firstQuarterShare(c) {
      var total = c.reduce(function (a, b) { return a + b; }, 0);
      return total ? (c[0] + c[1] + c[2]) / total : 0;
    }
    var all = byMonth(kids);
    var pickedCounts = byMonth(picked);
    var eliteCounts = byMonth(elite);
    var avgTalentPicked = picked.reduce(function (s, k) { return s + k.talent; }, 0) / picked.length;
    return {
      all: all,
      picked: pickedCounts,
      elite: eliteCounts,
      share: {
        picked: firstQuarterShare(pickedCounts),
        elite: firstQuarterShare(eliteCounts)
      },
      avgTalentPicked: avgTalentPicked,
      // Talented kids born late who missed the team: lost to the cutoff, not to ability.
      missedLateTalent: kids.filter(function (k) { return k.month >= 9 && !k.picked && k.talent > 1.5; }).length
    };
  }

  /* ── Practice planner ─────────────────────────────────────────── */
  var SKILLS = {
    instrument: {
      label: 'A musical instrument',
      warm: 'Play last week\'s piece from memory, no music, before you look at anything.',
      edge: 'Pick the 2 hardest bars. Loop them at a tempo where you make no mistakes, then raise the metronome 4 bpm at a time.',
      mix: 'Rotate: scale in a new key → sight-read 8 bars → your piece. Switch every few minutes.',
      feedback: 'Record yourself on your phone and listen back once, score in hand.',
      lessons: [
        ['music/instruments/piano.html', 'Piano'],
        ['music/instruments/guitar.html', 'Guitar'],
        ['music/instruments/ukulele.html', 'Ukulele'],
        ['music/instruments/drums.html', 'Drum Lab: Rudiments & Fills'],
        ['music/instruments/violin-fingerboard.html', 'Violin Fingerboard'],
        ['music/theory/sheet-music-trainer.html', 'Sheet Music Trainer'],
        ['music/theory/fake-book.html', 'Fake Book Play-Along']
      ]
    },
    chess: {
      label: 'Chess',
      warm: 'Solve 5 easy tactics puzzles fast to wake up your pattern memory.',
      edge: 'Play one slow game, then find the move where it went wrong before you check with an engine.',
      mix: 'Mix puzzle themes (forks, pins, mates) instead of doing 20 of one kind.',
      feedback: 'Write down your plan before each critical move; compare it with the engine afterwards.',
      lessons: [
        ['computer-science/algorithms-and-ai/chess-origins-how-to-play.html', 'Chess: Origins and How to Play'],
        ['computer-science/algorithms-and-ai/chess-ai-core.html', 'Chess: Play & Practice'],
        ['computer-science/artificial-intelligence/minimax-1v1.html', '1v1 Game AI: Minimax']
      ]
    },
    code: {
      label: 'Coding',
      warm: 'Rewrite yesterday\'s function from a blank file without looking.',
      edge: 'Build one small feature just past what you can do. When you get stuck, write down the exact question before you search.',
      mix: 'Alternate: read someone else\'s code → fix a bug → write a test.',
      feedback: 'Run it after every few lines. The error message is your coach.',
      lessons: [
        ['computer-science/foundations/python-foundations.html', 'Python Foundations'],
        ['computer-science/graphics-and-games/from-scratch-browser-game.html', 'From Scratch: Build a Browser Game'],
        ['computer-science/foundations/github-collaboration.html', 'GitHub Collaboration'],
        ['computer-science/foundations/ai-coding-workflow.html', 'AI Coding Workflow']
      ]
    },
    math: {
      label: 'Math',
      warm: 'Close the book and write the 3 key steps of last lesson\'s method from memory.',
      edge: 'Do 3 problems one notch harder than is comfortable. Check each one before starting the next.',
      mix: 'Shuffle problem types (fractions, percents, equations) so you must first decide which method fits.',
      feedback: 'Mark every wrong answer and write one sentence on why it went wrong.',
      lessons: [
        ['mathematics/foundations/math-foundations-lab.html', 'Math Foundations Lab'],
        ['mathematics/foundations/fractions-decimals-percents.html', 'Fractions, Decimals & Percents'],
        ['mathematics/foundations/pemdas.html', 'PEMDAS'],
        ['mathematics/advanced-and-calculus/rubiks-cube-math.html', 'The Math of the Rubik\'s Cube']
      ]
    },
    art: {
      label: 'Drawing & design',
      warm: 'Two minutes of quick gesture drawings: 30 seconds each.',
      edge: 'Draw the one thing you avoid (hands, perspective, faces) from a reference, slowly.',
      mix: 'Change subject, size and tool every 10 minutes.',
      feedback: 'Flip your drawing in a mirror or on screen; mistakes jump out.',
      lessons: [
        ['2d-design/drawing-foundations.html', 'Drawing Foundations'],
        ['2d-design/perspective-city.html', 'Perspective City'],
        ['2d-design/vector-drawing-studio.html', 'Vector Drawing Studio'],
        ['3d-design/blender/blender-pathway.html', '3D Modeling Field Guide']
      ]
    },
    language: {
      label: 'A new language',
      warm: 'Say 10 words from last time out loud before you look at the list.',
      edge: 'Speak or write 5 sentences about your day using this week\'s new grammar.',
      mix: 'Mix old and new vocabulary in the same flashcard deck.',
      feedback: 'Record yourself and compare with a native speaker clip.',
      lessons: [
        ['language-literature/languages/language-foundations-lab.html', 'Language Foundations Lab'],
        ['language-literature/languages/spanish-foundations.html', 'Spanish Foundations'],
        ['language-literature/languages/japanese-foundations.html', 'Japanese Foundations'],
        ['language-literature/languages/latin-foundations.html', 'Latin Foundations']
      ]
    },
    sport: {
      label: 'A sport',
      warm: 'Dynamic warm-up, then 20 easy reps of a skill you already own.',
      edge: 'One weakness (off-hand, backhand, free throws under fatigue): short, sharp sets with full attention.',
      mix: 'Vary distance, angle and speed every few reps instead of 50 identical ones.',
      feedback: 'Have a friend film 3 reps from the side; compare with a pro clip.',
      lessons: [
        ['physics/mechanics/newtons-laws.html', 'Newton\'s Laws of Motion'],
        ['humanities/psychology-of-polymaths.html', 'Why sampling sports pays off later']
      ]
    }
  };

  function buildSession(skillId, minutes) {
    var skill = SKILLS[skillId] || SKILLS.instrument;
    var total = Math.max(10, Math.min(180, Math.round(Number(minutes) || 30)));
    // 10-80-10: plan/warm, focused work (edge + mix), review.
    var warm = Math.max(2, Math.round(total * 0.1));
    var review = Math.max(2, Math.round(total * 0.1));
    var focus = total - warm - review;
    var edge = Math.round(focus * 0.65);
    var mix = focus - edge;
    return {
      skill: skill.label,
      total: total,
      blocks: [
        { name: 'Recall warm-up', minutes: warm, why: 'Retrieval practice', text: skill.warm },
        { name: 'Edge work', minutes: edge, why: 'Deliberate practice', text: skill.edge },
        { name: 'Mixed practice', minutes: mix, why: 'Interleaving & variation', text: skill.mix },
        { name: 'Review & log', minutes: review, why: 'Feedback', text: skill.feedback + ' Then write: what improved, what\'s next, and when you\'ll practise again.' }
      ],
      lessons: skill.lessons
    };
  }

  return {
    MODEL: MODEL,
    SCHEDULES: SCHEDULES,
    SKILLS: SKILLS,
    hoursToTarget: hoursToTarget,
    retentionCurve: retentionCurve,
    relativeAgeSim: relativeAgeSim,
    buildSession: buildSession
  };
}));
