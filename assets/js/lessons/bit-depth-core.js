/* Bit depth & bit rate: the maths behind the Binary, Bits & Logic lesson, with no DOM.
 *
 *   BitDepth.levels(3)                       → 8       (2^bits distinct values)
 *   BitDepth.quantize(0.5, 2)                → 0.6667  (nearest of 4 evenly spaced levels in [0, 1])
 *   BitDepth.quantizeSigned(0.3, 3)          → audio-style: levels spread over [-1, 1]
 *   BitDepth.snrDb(16)                       → 98.09   (ideal quantisation SNR = 6.02·n + 1.76 dB)
 *   BitDepth.audioBitRate(44100, 16, 2)      → 1 411 200 bits per second (a CD)
 *   BitDepth.videoBitRate(1920, 1080, 24, 30)→ uncompressed bits per second
 *   BitDepth.formatBits(1411200)             → '1.41 Mbps'
 *   BitDepth.formatBytes(10584000)           → '10.6 MB'
 *   BitDepth.ditherGray(values, w, h, bits)  → Floyd–Steinberg error diffusion on a Float32 0..1 image
 *   BitDepth.logic(gate, a, b)               → 0 | 1 for AND OR XOR NAND NOR NOT
 *
 * Units are decimal (kilo = 1000), the way bit rates are advertised.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BitDepth = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function clampBits(bits) {
    var n = Math.round(Number(bits));
    if (!isFinite(n) || n < 1) return 1;
    return n > 32 ? 32 : n;
  }

  function levels(bits) {
    return Math.pow(2, clampBits(bits));
  }

  /* Unsigned 0..1 signal (a pixel brightness) → nearest of 2^bits evenly spaced levels,
     which include both 0 (black) and 1 (white). */
  function quantize(v, bits) {
    var steps = levels(bits) - 1;
    var x = v < 0 ? 0 : v > 1 ? 1 : v;
    return Math.round(x * steps) / steps;
  }

  /* The integer code a sample is stored as: 0 .. 2^bits − 1. */
  function code(v, bits) {
    var steps = levels(bits) - 1;
    var x = v < 0 ? 0 : v > 1 ? 1 : v;
    return Math.round(x * steps);
  }

  /* Signed −1..1 signal (an audio sample): map to 0..1, quantize, map back. */
  function quantizeSigned(v, bits) {
    return quantize((v + 1) / 2, bits) * 2 - 1;
  }

  function snrDb(bits) {
    return 6.02 * clampBits(bits) + 1.76;
  }

  function audioBitRate(sampleRate, bits, channels) {
    return Math.max(0, sampleRate) * clampBits(bits) * Math.max(1, Math.round(channels || 1));
  }

  function videoBitRate(width, height, bitsPerPixel, fps) {
    return Math.max(0, width) * Math.max(0, height) * Math.max(0, bitsPerPixel) * Math.max(0, fps);
  }

  function trim(n) {
    var s = n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2);
    return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s;
  }

  var BIT_UNITS = ['bps', 'kbps', 'Mbps', 'Gbps', 'Tbps'];
  var BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

  function scaled(n, units) {
    var i = 0;
    var x = Math.abs(n);
    while (x >= 1000 && i < units.length - 1) { x /= 1000; i++; }
    return trim(x) + ' ' + units[i];
  }

  function formatBits(bitsPerSecond) { return scaled(bitsPerSecond, BIT_UNITS); }
  function formatBytes(bytes) { return scaled(bytes, BYTE_UNITS); }

  /* Floyd–Steinberg dithering on a grey image. `values` is 0..1 per pixel (row-major);
     returns a new Float32Array of quantized values. Pure, so it can be tested. */
  function ditherGray(values, w, h, bits) {
    var buf = new Float32Array(values);
    var out = new Float32Array(buf.length);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = y * w + x;
        var old = buf[i];
        var q = quantize(old, bits);
        out[i] = q;
        var err = old - q;
        if (x + 1 < w) buf[i + 1] += err * 7 / 16;
        if (y + 1 < h) {
          if (x > 0) buf[i + w - 1] += err * 3 / 16;
          buf[i + w] += err * 5 / 16;
          if (x + 1 < w) buf[i + w + 1] += err * 1 / 16;
        }
      }
    }
    return out;
  }

  var GATES = {
    AND: function (a, b) { return a & b; },
    OR: function (a, b) { return a | b; },
    XOR: function (a, b) { return a ^ b; },
    NAND: function (a, b) { return (a & b) ? 0 : 1; },
    NOR: function (a, b) { return (a | b) ? 0 : 1; },
    NOT: function (a) { return a ? 0 : 1; }
  };

  function logic(gate, a, b) {
    var fn = GATES[String(gate).toUpperCase()];
    if (!fn) throw new Error('Unknown gate: ' + gate);
    return fn(a ? 1 : 0, b ? 1 : 0);
  }

  /* Every pattern n bits can make, in counting order: patterns(2) → ['00','01','10','11']. */
  function patterns(bits) {
    var n = clampBits(bits);
    var out = [];
    for (var i = 0; i < Math.pow(2, n); i++) {
      var s = i.toString(2);
      while (s.length < n) s = '0' + s;
      out.push(s);
    }
    return out;
  }

  return {
    levels: levels,
    quantize: quantize,
    quantizeSigned: quantizeSigned,
    code: code,
    snrDb: snrDb,
    audioBitRate: audioBitRate,
    videoBitRate: videoBitRate,
    formatBits: formatBits,
    formatBytes: formatBytes,
    ditherGray: ditherGray,
    logic: logic,
    patterns: patterns,
    GATES: Object.keys(GATES)
  };
}));
