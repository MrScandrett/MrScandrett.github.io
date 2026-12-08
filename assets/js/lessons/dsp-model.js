/* DSPModel: DOM-free signal processing calculations for the Digital Signal Processing lesson
 * (harmonic synthesis, sampling & Nyquist foldover, quantization & TPDF dither SNR,
 *  RBJ biquad EQ / high-pass / low-pass / notch filters, and rescue evaluation).
 * Tests: node --test tests/dsp-model.test.mjs
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DSPModel = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TAU = Math.PI * 2;
  var BUTTER = Math.SQRT1_2;
  var EQ_BANDS = [60, 250, 1000, 4000, 8000, 16000];
  var EQ_Q = 1.4;
  var NOTCH_Q = 8;

  var HARM_COLORS = [
    '#67e8f9', '#a78bfa', '#f472b6', '#fbbf24',
    '#34d399', '#fb923c', '#60a5fa', '#f87171'
  ];

  var SYNTH_PRESETS = {
    sine:     [100, 0, 0, 0, 0, 0, 0, 0],
    triangle: [100, 0, 11, 0, 4, 0, 2, 0],
    square:   [100, 0, 33, 0, 20, 0, 14, 0],
    saw:      [100, 50, 33, 25, 20, 17, 14, 13],
    clarinet: [100, 12, 78, 8, 52, 6, 30, 4]
  };

  var EQ_PRESETS = {
    flat:  [0, 0, 0, 0, 0, 0],
    bass:  [10, 6, 0, 0, 0, 0],
    phone: [-12, -8, 6, 3, -12, -12],
    voice: [0, -3, 0, 6, 4, 0],
    lofi:  [-6, 3, 2, -4, -9, -12],
    scoop: [6, -5, -7, 2, 6, 5]
  };

  var RESCUE_SCENARIOS = [
    {
      id: 'studio',
      name: 'Buzzing Studio Melody',
      summary: 'A clean melody next to a 60 Hz power adapter (with 120 & 180 Hz harmonics) and fan hiss above 2.5 kHz.',
      melody: [[392, 1], [784, 0.6], [1176, 0.4], [1568, 0.25], [1960, 0.15]],
      hum: [[60, 0.9], [120, 0.36], [180, 0.18]],
      hissCorner: 2500,
      hissAmp: 0.07,
      whine: [],
      notchHz: 60,
      notchLabel: 'Notch filter at 60 Hz',
      goals: { humMin: 15, hissMin: 9, melodyMax: 1.5 },
      notes: [392, 440, 493.88, 587.33]
    },
    {
      id: 'outdoor',
      name: 'Windy Outdoor Interview',
      summary: 'Voice harmonics (260–1,820 Hz) fighting low wind buffeting (45–135 Hz) and a sharp 4 kHz camera whine + air hiss.',
      melody: [[260, 0.95], [520, 0.72], [780, 0.55], [1040, 0.34], [1560, 0.2]],
      hum: [[45, 0.95], [90, 0.45], [135, 0.22]],
      hissCorner: 3200,
      hissAmp: 0.06,
      whine: [[4000, 0.45]],
      notchHz: 4000,
      notchLabel: 'Notch filter at 4 kHz whine',
      goals: { humMin: 14, hissMin: 10, melodyMax: 1.8 },
      notes: [260, 293.66, 329.63, 260]
    },
    {
      id: 'vinyl',
      name: 'Old Vinyl Broadcast',
      summary: 'Warm chord tones (330–1,650 Hz) buried under turntable rumble & 60 Hz hum plus surface crackle above 2.2 kHz.',
      melody: [[330, 1], [660, 0.65], [990, 0.42], [1320, 0.28], [1650, 0.16]],
      hum: [[35, 0.85], [60, 0.7], [120, 0.28]],
      hissCorner: 2200,
      hissAmp: 0.08,
      whine: [],
      notchHz: 60,
      notchLabel: 'Notch filter at 60 Hz',
      goals: { humMin: 15, hissMin: 10, melodyMax: 1.6 },
      notes: [330, 392, 493.88, 659.25]
    }
  ];

  function randomHarmonics(rng) {
    var rand = rng || Math.random;
    var out = [];
    for (var i = 0; i < 8; i++) {
      if (i === 0) out.push(100);
      else out.push(rand() < 0.45 ? 0 : Math.round((rand() * 80) / (1 + i * 0.3)));
    }
    return out;
  }

  function hzText(f) {
    return f >= 1000
      ? (f / 1000).toFixed(f % 1000 === 0 ? 0 : 1) + 'k'
      : Math.round(f) + '';
  }

  var NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  function noteFromHz(hz) {
    if (!(hz > 0)) return '—';
    var midi = Math.round(69 + 12 * Math.log2(hz / 440));
    var name = NOTE_NAMES[((midi % 12) + 12) % 12];
    var octave = Math.floor(midi / 12) - 1;
    return name + octave;
  }

  function synthSample(amps, theta) {
    var s = 0;
    for (var n = 0; n < amps.length; n++) {
      s += (amps[n] / 100) * Math.sin((n + 1) * theta);
    }
    return s;
  }

  function normalizePeak(amps, samples) {
    var steps = Math.max(200, samples || 400);
    var peak = 0.01;
    for (var k = 0; k <= steps; k++) {
      var v = Math.abs(synthSample(amps, (k / steps) * 2 * TAU));
      if (v > peak) peak = v;
    }
    for (var i = 0; i < amps.length; i++) {
      if (amps[i] / 100 > peak) peak = amps[i] / 100;
    }
    return peak;
  }

  function nyquistLimit(fs) {
    return fs / 2;
  }

  function aliasFreq(f, fs) {
    return f - fs * Math.round(f / fs);
  }

  function samplesPerCycle(f, fs) {
    return f > 0 ? fs / f : Infinity;
  }

  function isAliased(f, fs) {
    return f > fs / 2;
  }

  function antiAliasGain(f, fs, order) {
    var ord = order || 4;
    var cutoff = Math.max(0.5, fs * 0.45);
    return 1 / Math.sqrt(1 + Math.pow(f / cutoff, 2 * ord));
  }

  function quantLevels(bits) {
    return Math.pow(2, bits);
  }

  // Mid-rise quantizer: b bits -> 2^b levels spread evenly across -1..+1.
  function quantize(x, bits, dither) {
    var step = 2 / Math.pow(2, bits);
    var shifted = x + (dither || 0);
    var q = (Math.floor(shifted / step) + 0.5) * step;
    return Math.max(-1 + step / 2, Math.min(1 - step / 2, q));
  }

  function theoreticalSnrDb(bits) {
    return 6.02 * bits + 1.76;
  }

  function stereoMinuteMB(bits, fs) {
    var rate = fs || 44100;
    return (bits * rate * 2 * 60) / 8 / 1e6;
  }

  // Deterministic LCG for reproducible TPDF dither SNR measurements in UI & tests.
  function makeRng(seed) {
    var s = (seed || 1337) >>> 0;
    return function () {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function measuredSnrDb(amps, bits, levelDb, useDither) {
    var N = 256;
    var levels = quantLevels(bits);
    var step = 2 / levels;
    var scaleLin = Math.pow(10, (levelDb || 0) / 20);
    var peak = normalizePeak(amps, N);
    var rng = makeRng(4242);
    var sigPow = 0;
    var errPow = 0;
    var maxAbs = 0;

    for (var n = 0; n < N; n++) {
      var theta = (n / N) * 2 * TAU;
      var x = (0.9 / peak) * scaleLin * synthSample(amps, theta);
      var dith = useDither ? (rng() - rng()) * step : 0;
      var q = quantize(x, bits, dith);
      var e = q - x;
      sigPow += x * x;
      errPow += e * e;
      if (Math.abs(x) > maxAbs) maxAbs = Math.abs(x);
    }

    var snrDb = 10 * Math.log10(Math.max(sigPow, 1e-12) / Math.max(errPow, 1e-12));
    var enob = Math.max(0, (snrDb - 1.76) / 6.02);
    var peakUsedLevels = Math.max(1, Math.round(maxAbs * levels));
    return {
      snrDb: snrDb,
      enob: enob,
      peakUsedLevels: Math.min(levels, peakUsedLevels)
    };
  }

  // Magnitude (dB) of one RBJ-cookbook biquad, matching Web Audio's BiquadFilterNode.
  // Q here is linear Q for every filter type (Butterworth = Math.SQRT1_2).
  function biquadDb(type, f, fc, Q, gainDb, fsr) {
    var sr = fsr || 48000;
    var A = Math.pow(10, (gainDb || 0) / 40);
    var w0 = TAU * fc / sr;
    var alpha = Math.sin(w0) / (2 * Q);
    var c = Math.cos(w0);
    var b0, b1, b2, a0 = 1 + alpha, a1 = -2 * c, a2 = 1 - alpha;

    if (type === 'peaking') {
      b0 = 1 + alpha * A;
      b1 = -2 * c;
      b2 = 1 - alpha * A;
      a0 = 1 + alpha / A;
      a2 = 1 - alpha / A;
    } else if (type === 'lowpass') {
      b0 = (1 - c) / 2;
      b1 = 1 - c;
      b2 = (1 - c) / 2;
    } else if (type === 'highpass') {
      b0 = (1 + c) / 2;
      b1 = -(1 + c);
      b2 = (1 + c) / 2;
    } else {
      b0 = 1;
      b1 = -2 * c;
      b2 = 1;
    }

    var w = TAU * f / sr;
    var cr = Math.cos(w), ci = -Math.sin(w);
    var c2r = Math.cos(2 * w), c2i = -Math.sin(2 * w);
    var nr = b0 + b1 * cr + b2 * c2r, ni = b1 * ci + b2 * c2i;
    var dr = a0 + a1 * cr + a2 * c2r, di = a1 * ci + a2 * c2i;
    return 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di));
  }

  function eqResponseDb(f, eqGains, fsr, eqDefs, Q) {
    var defs = eqDefs || EQ_BANDS;
    var qVal = Q || EQ_Q;
    var sr = fsr || 48000;
    var db = 0;
    for (var i = 0; i < defs.length; i++) {
      if (eqGains[i]) db += biquadDb('peaking', f, defs[i], qVal, eqGains[i], sr);
    }
    return db;
  }

  function buildHissSpectrum(hissCorner, hissAmp, whine, fsr) {
    var sr = fsr || 48000;
    var out = [];
    for (var i = 0; i < 140; i++) {
      var f = 300 * Math.pow(20000 / 300, i / 139);
      var amp = hissAmp * Math.pow(10, biquadDb('highpass', f, hissCorner, BUTTER, 0, sr) / 20);
      out.push([f, amp]);
    }
    if (whine && whine.length) {
      for (var j = 0; j < whine.length; j++) {
        out.push([whine[j][0], whine[j][1]]);
      }
      out.sort(function (a, b) { return a[0] - b[0]; });
    }
    return out;
  }

  function rescueResponseDb(f, cfg, fsr) {
    var sr = fsr || 48000;
    var stages = (cfg && cfg.slope === 24) ? 2 : 1;
    var db = 0;
    if (cfg && cfg.hpHz > 0) {
      db += stages * biquadDb('highpass', f, cfg.hpHz, BUTTER, 0, sr);
    }
    if (cfg && cfg.lpHz > 0) {
      db += stages * biquadDb('lowpass', f, cfg.lpHz, BUTTER, 0, sr);
    }
    if (cfg && cfg.notchOn) {
      db += biquadDb('notch', f, cfg.notchHz || 60, cfg.notchQ || NOTCH_Q, 0, sr);
    }
    return db;
  }

  function reductionDb(parts, responseFn) {
    var before = 0, after = 0;
    for (var i = 0; i < parts.length; i++) {
      var f = parts[i][0], a = parts[i][1];
      before += a * a;
      after += a * a * Math.pow(10, responseFn(f) / 10);
    }
    return 10 * Math.log10(before / Math.max(after, 1e-12));
  }

  function evaluateRescue(scenario, cfg, fsr) {
    var sr = fsr || 48000;
    var hissParts = buildHissSpectrum(scenario.hissCorner, scenario.hissAmp, scenario.whine, sr);
    var fullCfg = {
      hpHz: cfg.hpHz || 0,
      lpHz: cfg.lpHz || 0,
      slope: cfg.slope === 24 ? 24 : 12,
      notchOn: !!cfg.notchOn,
      notchHz: scenario.notchHz || 60,
      notchQ: cfg.notchQ || NOTCH_Q
    };
    var resp = function (f) { return rescueResponseDb(f, fullCfg, sr); };
    var humDb = reductionDb(scenario.hum, resp);
    var hissDb = reductionDb(hissParts, resp);
    var melodyLossDb = reductionDb(scenario.melody, resp);
    var g = scenario.goals;
    var okHum = humDb >= g.humMin;
    var okHiss = hissDb >= g.hissMin;
    var okMelody = melodyLossDb <= g.melodyMax;
    return {
      humDb: humDb,
      hissDb: hissDb,
      melodyLossDb: melodyLossDb,
      okHum: okHum,
      okHiss: okHiss,
      okMelody: okMelody,
      passed: okHum && okHiss && okMelody
    };
  }

  function workedNyquistCase(fsHz, musicHz, noiseHz) {
    var nyq = nyquistLimit(fsHz);
    var musicSafe = musicHz < nyq;
    var samplesPerMusicCycle = samplesPerCycle(musicHz, fsHz);
    var noiseAliased = noiseHz > nyq;
    var aliasHz = Math.abs(aliasFreq(noiseHz, fsHz));
    var requiredFsHz = noiseHz * 2;
    return {
      fsHz: fsHz,
      musicHz: musicHz,
      noiseHz: noiseHz,
      nyquistHz: nyq,
      musicSafe: musicSafe,
      samplesPerMusicCycle: samplesPerMusicCycle,
      noiseAliased: noiseAliased,
      aliasHz: aliasHz,
      requiredFsHz: requiredFsHz
    };
  }

  return {
    TAU: TAU,
    BUTTER: BUTTER,
    EQ_BANDS: EQ_BANDS,
    EQ_Q: EQ_Q,
    NOTCH_Q: NOTCH_Q,
    HARM_COLORS: HARM_COLORS,
    SYNTH_PRESETS: SYNTH_PRESETS,
    EQ_PRESETS: EQ_PRESETS,
    RESCUE_SCENARIOS: RESCUE_SCENARIOS,
    randomHarmonics: randomHarmonics,
    hzText: hzText,
    noteFromHz: noteFromHz,
    synthSample: synthSample,
    normalizePeak: normalizePeak,
    nyquistLimit: nyquistLimit,
    aliasFreq: aliasFreq,
    samplesPerCycle: samplesPerCycle,
    isAliased: isAliased,
    antiAliasGain: antiAliasGain,
    quantLevels: quantLevels,
    quantize: quantize,
    theoreticalSnrDb: theoreticalSnrDb,
    stereoMinuteMB: stereoMinuteMB,
    measuredSnrDb: measuredSnrDb,
    biquadDb: biquadDb,
    eqResponseDb: eqResponseDb,
    buildHissSpectrum: buildHissSpectrum,
    rescueResponseDb: rescueResponseDb,
    reductionDb: reductionDb,
    evaluateRescue: evaluateRescue,
    workedNyquistCase: workedNyquistCase
  };
}));
