(function (root) {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var LOG2_10 = Math.log2(10);
  var ANTIPRISM_ELEV_RAD = (32 * Math.PI) / 180;
  var NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

  function bigIntSqrt(n) {
    if (n < 0n) throw new RangeError('Square root of negative BigInt');
    if (n < 2n) return n;
    var x = 1n << BigInt((n.toString(2).length + 1) >> 1);
    while (true) {
      var y = (x + n / x) >> 1n;
      if (y >= x) return x;
      x = y;
    }
  }

  /**
   * Compute exact digits of Pi via binary-splitting Chudnovsky algorithm.
   * Returns a string without decimal point ("314159...") of length count + 1.
   */
  function computePiDigitsChudnovsky(count) {
    var digits = Math.max(1, Math.floor(Number(count) || 0));
    var guard = 16;
    var C3_OVER_24 = 10939058860032000n;

    function binarySplit(a, b) {
      if (b - a === 1n) {
        var Pab, Qab;
        if (a === 0n) {
          Pab = 1n;
          Qab = 1n;
        } else {
          Pab = (6n * a - 5n) * (2n * a - 1n) * (6n * a - 1n);
          Qab = a * a * a * C3_OVER_24;
        }
        var Tab = Pab * (13591409n + 545140134n * a);
        if (a & 1n) Tab = -Tab;
        return [Pab, Qab, Tab];
      }
      var m = (a + b) >> 1n;
      var left = binarySplit(a, m);
      var right = binarySplit(m, b);
      return [
        left[0] * right[0],
        left[1] * right[1],
        right[1] * left[2] + left[0] * right[2]
      ];
    }

    var terms = BigInt(Math.floor((digits + guard) / 14.181647462725477) + 2);
    var res = binarySplit(0n, terms);
    var Q = res[1];
    var T = res[2];
    var one = 10n ** BigInt(digits + 10);
    var sqrt10005 = bigIntSqrt(10005n * one * one);
    return ((Q * 426880n * sqrt10005) / T).toString().slice(0, digits + 1);
  }

  /**
   * Self-contained Web Worker source for expanding Pi digits off the main thread.
   */
  function chudnovskyWorkerSource() {
    return [
      "'use strict';",
      bigIntSqrt.toString(),
      computePiDigitsChudnovsky.toString(),
      "self.onmessage = function (ev) {",
      "  var msg = ev.data || {};",
      "  try {",
      "    var digits = computePiDigitsChudnovsky(msg.count || 200000);",
      "    self.postMessage({ id: msg.id, digits: digits });",
      "  } catch (err) {",
      "    self.postMessage({ id: msg.id, error: err && err.message ? err.message : String(err) });",
      "  }",
      "};"
    ].join('\n');
  }

  function normDigit(d) {
    return ((Math.floor(Number(d)) % 10) + 10) % 10;
  }

  /**
   * 10-spoke zero-bias 2D unit vectors (36 deg increments, 0 = North).
   */
  var VECTORS_2D = [];
  for (var i2 = 0; i2 < 10; i2++) {
    var a2 = (TWO_PI * i2) / 10 - Math.PI / 2;
    VECTORS_2D.push({
      digit: i2,
      x: Math.cos(a2),
      y: Math.sin(a2),
      angleRad: a2,
      angleDeg: (i2 * 36) % 360
    });
  }

  function digitVector2D(d) {
    return VECTORS_2D[normDigit(d)];
  }

  /**
   * 10-vertex pentagonal antiprism zero-bias 3D unit vectors.
   * Even digits elevate +32 deg, odd digits dip -32 deg; sum of all 10 is (0, 0, 0).
   */
  var VECTORS_3D = [];
  for (var i3 = 0; i3 < 10; i3++) {
    var az = (TWO_PI * i3) / 10;
    var el = (i3 % 2 === 0 ? 1 : -1) * ANTIPRISM_ELEV_RAD;
    var cosEl = Math.cos(el);
    VECTORS_3D.push({
      digit: i3,
      x: cosEl * Math.cos(az),
      y: Math.sin(el),
      z: cosEl * Math.sin(az),
      azimuthRad: az,
      elevationRad: el,
      azimuthDeg: (i3 * 36) % 360,
      elevationDeg: i3 % 2 === 0 ? 32 : -32
    });
  }

  function digitVector3D(d) {
    return VECTORS_3D[normDigit(d)];
  }

  /**
   * 4D hyper-vector extending the 3D antiprism with w-phase and transition curvature.
   */
  function digitVector4D(d, prevD) {
    var curr = normDigit(d);
    var prev = prevD === undefined || prevD === null ? curr : normDigit(prevD);
    var v3 = VECTORS_3D[curr];
    var phaseW = (TWO_PI * ((curr + prev) % 10)) / 10;
    var turnNorm = ((curr - prev + 10) % 10) / 10;
    return {
      digit: curr,
      x: v3.x,
      y: v3.y,
      z: v3.z,
      w: Math.cos(phaseW),
      turnNorm: turnNorm
    };
  }

  function rotate4D(x, y, z, w, angleXW, angleZW) {
    var cxw = Math.cos(angleXW);
    var sxw = Math.sin(angleXW);
    var x1 = x * cxw - w * sxw;
    var w1 = x * sxw + w * cxw;

    var czw = Math.cos(angleZW);
    var szw = Math.sin(angleZW);
    var z2 = z * czw - w1 * szw;
    var w2 = z * szw + w1 * czw;

    // Stereographic 4D -> 3D projection
    var dist4 = 2.6;
    var denom = Math.max(0.35, dist4 - w2);
    var factor = dist4 / denom;
    return {
      x: x1 * factor,
      y: y * factor,
      z: z2 * factor,
      w: w2,
      factor4D: factor
    };
  }

  function project3D(pt, cam, cx, cy, scale) {
    var yaw = cam.yaw || 0;
    var pitch = cam.pitch || 0;
    var dist = cam.distance || 8;
    var tx = cam.tx || 0;
    var ty = cam.ty || 0;
    var tz = cam.tz || 0;

    var dx = pt.x - tx;
    var dy = pt.y - ty;
    var dz = pt.z - tz;

    var cyaw = Math.cos(yaw);
    var syaw = Math.sin(yaw);
    var rx = dx * cyaw - dz * syaw;
    var rz = dx * syaw + dz * cyaw;

    var cp = Math.cos(pitch);
    var sp = Math.sin(pitch);
    var ry = dy * cp - rz * sp;
    var rz2 = dy * sp + rz * cp;

    var depth = dist + rz2;
    if (depth <= 0.12) {
      return { sx: cx, sy: cy, depth: depth, scale: 0, visible: false };
    }
    var persp = (dist / depth) * scale;
    return {
      sx: cx + rx * persp,
      sy: cy - ry * persp,
      depth: depth,
      scale: persp,
      visible: true
    };
  }

  function shannonEntropy(counts, total) {
    if (!total || total <= 0) return 0;
    var h = 0;
    for (var i = 0; i < 10; i++) {
      var c = counts[i] || 0;
      if (c > 0) {
        var p = c / total;
        h -= p * Math.log2(p);
      }
    }
    return h;
  }

  function digitPercentages(counts, total) {
    var pct = new Array(10);
    if (!total || total <= 0) {
      for (var z = 0; z < 10; z++) pct[z] = 0;
      return pct;
    }
    for (var i = 0; i < 10; i++) {
      pct[i] = ((counts[i] || 0) / total) * 100;
    }
    return pct;
  }

  function orderBalanceScore(counts, total) {
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.max(0, (shannonEntropy(counts, total) / LOG2_10) * 100));
  }

  var PALETTES = {
    spectral: {
      id: 'spectral',
      label: 'Spectral 0-9',
      stops: [
        [99, 102, 241],  // 0 indigo
        [56, 189, 248],  // 1 sky cyan
        [20, 184, 166],  // 2 teal
        [52, 211, 153],  // 3 emerald
        [163, 230, 53],  // 4 chartreuse
        [250, 204, 21],  // 5 solar gold
        [251, 146, 60],  // 6 amber
        [244, 63, 94],   // 7 coral crimson
        [232, 121, 249], // 8 magenta
        [168, 85, 247]   // 9 ultraviolet
      ]
    },
    plasma: {
      id: 'plasma',
      label: 'Solar Plasma',
      stops: [
        [76, 29, 149],
        [124, 58, 237],
        [192, 38, 211],
        [236, 72, 153],
        [244, 63, 94],
        [249, 115, 22],
        [245, 158, 11],
        [250, 204, 21],
        [254, 240, 138],
        [255, 251, 235]
      ]
    },
    biolum: {
      id: 'biolum',
      label: 'Bioluminescent',
      stops: [
        [14, 116, 144],
        [6, 182, 212],
        [34, 211, 238],
        [45, 212, 191],
        [16, 185, 129],
        [110, 231, 183],
        [96, 165, 250],
        [129, 140, 248],
        [167, 139, 250],
        [217, 70, 239]
      ]
    },
    aurora: {
      id: 'aurora',
      label: 'Aurora Borealis',
      stops: [
        [37, 99, 235],
        [56, 189, 248],
        [52, 211, 153],
        [16, 185, 129],
        [132, 204, 22],
        [186, 230, 253],
        [196, 181, 253],
        [244, 114, 182],
        [251, 113, 133],
        [147, 197, 253]
      ]
    }
  };

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function samplePaletteStops(stops, t) {
    var clamped = clamp01(t);
    var scaled = clamped * (stops.length - 1);
    var idx = Math.floor(scaled);
    var frac = scaled - idx;
    var a = stops[idx];
    var b = stops[Math.min(stops.length - 1, idx + 1)];
    return [
      Math.round(a[0] + (b[0] - a[0]) * frac),
      Math.round(a[1] + (b[1] - a[1]) * frac),
      Math.round(a[2] + (b[2] - a[2]) * frac)
    ];
  }

  function colorForSegment(paletteId, colorMode, digit, depthNorm, turnNorm, timeNorm) {
    var palette = PALETTES[paletteId] || PALETTES.spectral;
    var rgb;
    if (colorMode === 'depth') {
      rgb = samplePaletteStops(palette.stops, depthNorm == null ? 0.5 : depthNorm);
    } else if (colorMode === 'turn') {
      rgb = samplePaletteStops(palette.stops, turnNorm == null ? 0 : turnNorm);
    } else if (colorMode === 'time') {
      var wrapped = ((Number(timeNorm) || 0) % 1 + 1) % 1;
      rgb = samplePaletteStops(palette.stops, wrapped);
    } else {
      rgb = palette.stops[normDigit(digit)];
    }
    return {
      r: rgb[0],
      g: rgb[1],
      b: rgb[2],
      rgb: rgb,
      css: 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'
    };
  }

  var SCALES = {
    pentatonic: {
      id: 'pentatonic',
      label: 'C Pentatonic',
      midi: [48, 50, 52, 55, 57, 60, 62, 64, 67, 69]
    },
    lydian: {
      id: 'lydian',
      label: 'C Lydian',
      midi: [48, 50, 52, 54, 55, 57, 59, 60, 62, 64]
    },
    dorian: {
      id: 'dorian',
      label: 'D Dorian',
      midi: [50, 52, 53, 55, 57, 59, 60, 62, 64, 65]
    },
    chromatic: {
      id: 'chromatic',
      label: 'Chromatic 0-9',
      midi: [55, 56, 57, 58, 59, 60, 61, 62, 63, 64]
    }
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function midiToName(midi) {
    var rounded = Math.round(midi);
    var name = NOTE_NAMES[((rounded % 12) + 12) % 12];
    var octave = Math.floor(rounded / 12) - 1;
    return name + octave;
  }

  function noteForDigit(scaleId, digit) {
    var scale = SCALES[scaleId] || SCALES.pentatonic;
    var d = normDigit(digit);
    var midi = scale.midi[d];
    var freq = midiToFreq(midi);
    return {
      digit: d,
      midi: midi,
      freq: freq,
      name: midiToName(midi),
      label: midiToName(midi) + ' · ' + Math.round(freq) + ' Hz'
    };
  }

  function bassNoteForCentroid(avgDigit, scaleId) {
    var scale = SCALES[scaleId] || SCALES.pentatonic;
    var clamped = Math.max(0, Math.min(9, Number(avgDigit) || 4.5));
    var idx = Math.min(4, Math.floor(clamped / 2));
    var midi = scale.midi[idx] - 12;
    return {
      midi: midi,
      freq: midiToFreq(midi),
      name: midiToName(midi)
    };
  }

  var api = {
    LOG2_10: LOG2_10,
    computePiDigitsChudnovsky: computePiDigitsChudnovsky,
    chudnovskyWorkerSource: chudnovskyWorkerSource,
    digitVector2D: digitVector2D,
    digitVector3D: digitVector3D,
    digitVector4D: digitVector4D,
    rotate4D: rotate4D,
    project3D: project3D,
    shannonEntropy: shannonEntropy,
    digitPercentages: digitPercentages,
    orderBalanceScore: orderBalanceScore,
    PALETTES: PALETTES,
    colorForSegment: colorForSegment,
    SCALES: SCALES,
    noteForDigit: noteForDigit,
    bassNoteForCentroid: bassNoteForCentroid
  };

  root.PiCosmosMath = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
