(function (root) {
  'use strict';

  var NOTE_NAMES_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var NOTE_NAMES_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

  function stringWaveSpeed(tensionN, muKgPerM) {
    if (!(tensionN > 0) || !(muKgPerM > 0)) return 0;
    return Math.sqrt(tensionN / muKgPerM);
  }

  function stringFundamental(lengthM, tensionN, muKgPerM) {
    if (!(lengthM > 0)) return 0;
    return stringWaveSpeed(tensionN, muKgPerM) / (2 * lengthM);
  }

  function stringHarmonicFreq(n, lengthM, tensionN, muKgPerM) {
    if (!(n >= 1)) return 0;
    return n * stringFundamental(lengthM, tensionN, muKgPerM);
  }

  function pluckModeWeight(n, pluckPos) {
    if (!(n >= 1)) return 0;
    var p = Math.max(0, Math.min(1, Number(pluckPos)));
    var w = Math.abs(Math.sin(n * Math.PI * p));
    return w < 1e-12 ? 0 : w;
  }

  function freqToPitchInfo(hz) {
    if (!(hz > 0) || !isFinite(hz)) {
      return { midi: 69, noteName: 'A4', sharpName: 'A4', flatName: 'A4', octave: 4, cents: 0, exactHz: 440 };
    }
    var exactMidi = 69 + 12 * Math.log2(hz / 440);
    var midi = Math.round(exactMidi);
    var cents = Math.round((exactMidi - midi) * 100);
    var pc = ((midi % 12) + 12) % 12;
    var octave = Math.floor(midi / 12) - 1;
    var sharpName = NOTE_NAMES_SHARP[pc] + octave;
    var flatName = NOTE_NAMES_FLAT[pc] + octave;
    var exactHz = 440 * Math.pow(2, (midi - 69) / 12);
    return {
      midi: midi,
      noteName: sharpName,
      sharpName: sharpName,
      flatName: flatName,
      octave: octave,
      cents: cents,
      exactHz: exactHz
    };
  }

  function ratioToCents(ratio) {
    if (!(ratio > 0)) return 0;
    return 1200 * Math.log2(ratio);
  }

  function equalTemperamentRatio(semitones) {
    return Math.pow(2, semitones / 12);
  }

  var TUNING_INTERVALS = {
    octave: {
      id: 'octave',
      label: 'Octave (2:1)',
      semitones: [0, 12],
      justRatios: [1, 2],
      pythRatios: [1, 2],
      ratioLabel: { just: '2:1', tet: '2^(12/12) = 2:1', pythagorean: '2:1' },
      coincidence: [2, 1],
      description: 'Double frequency; crests align every single cycle in every system.'
    },
    fifth: {
      id: 'fifth',
      label: 'Perfect fifth (3:2)',
      semitones: [0, 7],
      justRatios: [1, 3 / 2],
      pythRatios: [1, 3 / 2],
      ratioLabel: { just: '3:2', tet: '2^(7/12) ≈ 1.4983', pythagorean: '3:2' },
      coincidence: [3, 2],
      description: 'Pure 3:2 is dead-still; 12-TET narrows it by 1.96¢, creating a gentle shimmer.'
    },
    fourth: {
      id: 'fourth',
      label: 'Perfect fourth (4:3)',
      semitones: [0, 5],
      justRatios: [1, 4 / 3],
      pythRatios: [1, 4 / 3],
      ratioLabel: { just: '4:3', tet: '2^(5/12) ≈ 1.3348', pythagorean: '4:3' },
      coincidence: [4, 3],
      description: 'Pure 4:3 locks smoothly; 12-TET widens it by 1.96¢.'
    },
    'major-third': {
      id: 'major-third',
      label: 'Major third (5:4)',
      semitones: [0, 4],
      justRatios: [1, 5 / 4],
      pythRatios: [1, 81 / 64],
      ratioLabel: { just: '5:4', tet: '2^(4/12) ≈ 1.2599', pythagorean: '81:64' },
      coincidence: [5, 4],
      description: 'Just 5:4 is pure; 12-TET is +13.69¢ sharp and Pythagorean 81:64 is +21.51¢ sharp.'
    },
    'major-triad': {
      id: 'major-triad',
      label: 'Major triad (4:5:6)',
      semitones: [0, 4, 7],
      justRatios: [1, 5 / 4, 3 / 2],
      pythRatios: [1, 81 / 64, 3 / 2],
      ratioLabel: { just: '4:5:6', tet: '0, 400¢, 700¢', pythagorean: '1 : 81/64 : 3/2' },
      coincidence: [5, 4],
      description: 'In Just intonation, 4:5:6 locks into one calm chord. Compare 12-TET and Pythagorean!'
    },
    'pythagorean-comma': {
      id: 'pythagorean-comma',
      label: 'Pythagorean comma',
      semitones: [0, 0],
      justRatios: [1, 1],
      pythRatios: [1, 531441 / 524288],
      tetRatios: [1, 1],
      ratioLabel: { just: '1:1 (exact)', tet: '1:1 (closed)', pythagorean: '(3/2)^12 / 2^7 = 531441:524288' },
      coincidence: [1, 1],
      description: 'Twelve pure 3:2 fifths overshoot seven octaves by 531441/524288 (+23.46¢) — an unmistakable beat!'
    },
    beating: {
      id: 'beating',
      label: 'Acoustic beating (440 vs 444 Hz)',
      fixedFreqs: [440, 444],
      semitones: [0, 0],
      justRatios: [1, 444 / 440],
      pythRatios: [1, 444 / 440],
      tetRatios: [1, 444 / 440],
      ratioLabel: { just: '440 Hz + 444 Hz', tet: '440 Hz + 444 Hz', pythagorean: '440 Hz + 444 Hz' },
      coincidence: [1, 1],
      description: 'Two tones 4 Hz apart drift in and out of phase four times per second.'
    }
  };

  function getIntervalMetrics(id, system, baseHz) {
    var spec = TUNING_INTERVALS[id] || TUNING_INTERVALS.fifth;
    var sys = system === 'tet' || system === 'pythagorean' ? system : 'just';
    var rootHz = baseHz > 0 ? baseHz : 220;
    var ratios;
    var freqs;

    if (spec.fixedFreqs) {
      freqs = spec.fixedFreqs.slice();
      ratios = [1, freqs[1] / freqs[0]];
    } else {
      if (sys === 'just') {
        ratios = spec.justRatios.slice();
      } else if (sys === 'pythagorean') {
        ratios = spec.pythRatios.slice();
      } else {
        ratios = spec.tetRatios ? spec.tetRatios.slice() : spec.semitones.map(equalTemperamentRatio);
      }
      freqs = ratios.map(function (r) { return rootHz * r; });
    }

    var primaryRatio = ratios.length > 1 ? ratios[1] : 1;
    var justRatio = spec.justRatios.length > 1 ? spec.justRatios[1] : 1;
    var tetRatio = spec.tetRatios
      ? spec.tetRatios[1]
      : (spec.semitones.length > 1 ? equalTemperamentRatio(spec.semitones[1]) : 1);

    var cents = ratioToCents(primaryRatio);
    var justCents = ratioToCents(justRatio);
    var tetCents = spec.fixedFreqs ? cents : ratioToCents(tetRatio);
    var deltaCents = cents - tetCents;
    var deltaFromJust = cents - justCents;

    var beatHz = 0;
    if (spec.fixedFreqs) {
      beatHz = Math.abs(freqs[1] - freqs[0]);
    } else if (freqs.length >= 2) {
      var p = spec.coincidence[0];
      var q = spec.coincidence[1];
      beatHz = Math.abs(q * freqs[1] - p * freqs[0]);
      if (beatHz < 1e-9) beatHz = 0;
    }

    return {
      id: spec.id,
      label: spec.label,
      system: sys,
      ratioText: spec.ratioLabel[sys],
      ratios: ratios,
      freqs: freqs,
      primaryRatio: primaryRatio,
      cents: cents,
      justCents: justCents,
      tetCents: tetCents,
      deltaCents: deltaCents,
      deltaFromJust: deltaFromJust,
      beatHz: beatHz,
      description: spec.description
    };
  }

  function oscillatorResponse(driveHz, naturalHz, damping) {
    var f0 = naturalHz > 0 ? naturalHz : 440;
    var zeta = Math.max(0.005, Number(damping) || 0.08);
    var r = Math.max(0, Number(driveHz) || 0) / f0;
    var denom = Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
    var rawGain = denom > 0 ? 1 / denom : 0;
    var qFactor = 1 / (2 * zeta);
    var normalized = Math.min(1, rawGain / qFactor);
    var phaseLagRad = Math.atan2(2 * zeta * r, 1 - r * r);
    return {
      ratio: r,
      rawGain: rawGain,
      normalized: normalized,
      qFactor: qFactor,
      phaseLagRad: phaseLagRad
    };
  }

  function interferenceAmplitude(phaseRad) {
    var val = Math.abs(Math.cos(phaseRad / 2));
    return val < 1e-12 ? 0 : val;
  }

  var api = {
    stringWaveSpeed: stringWaveSpeed,
    stringFundamental: stringFundamental,
    stringHarmonicFreq: stringHarmonicFreq,
    pluckModeWeight: pluckModeWeight,
    freqToPitchInfo: freqToPitchInfo,
    ratioToCents: ratioToCents,
    equalTemperamentRatio: equalTemperamentRatio,
    TUNING_INTERVALS: TUNING_INTERVALS,
    getIntervalMetrics: getIntervalMetrics,
    oscillatorResponse: oscillatorResponse,
    interferenceAmplitude: interferenceAmplitude
  };

  root.PhysicsOfMusicMath = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
