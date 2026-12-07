/* Growing Neural Cellular Automata: the engine behind the lesson, with no DOM.
 *
 * A faithful CPU port of the update rule in Mordvintsev, Randazzo, Niklasson & Levin,
 * "Growing Neural Cellular Automata" (Distill, 2020), run with the weights Google Research
 * published (google-research/self-organising-systems, assets/growing_ca/models.zip).
 *
 * Every cell holds 16 numbers: R, G, B, alpha, then 12 hidden channels nobody told it what to
 * mean. One step, for every cell at once:
 *   1. perceive  each channel through three 3×3 filters: itself, Sobel-x/8, Sobel-y/8
 *                (16 × 3 = 48 numbers; the 8 neighbours are all a cell ever sees)
 *   2. think     48 → 128 (ReLU) → 16: the same tiny network, 8 336 weights, in every cell
 *   3. fire      each cell applies its update with probability fireRate (0.5): no clock
 *   4. live      a cell is alive if alpha > 0.1 anywhere in its 3×3 block, before and after;
 *                everything else is zeroed (empty space stays empty)
 *
 *   var ca = GrowingNCA.create(GrowingNCA.decodeWeights(json), { size: 72 });
 *   ca.seed();  for (...) ca.step();  ca.paint(imageData.data);
 *
 * Tests: node --test tests/growing-nca.test.mjs
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GrowingNCA = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CH = 16;        // channels per cell
  var PER = CH * 3;   // perception vector length
  var HID = 128;      // hidden units
  var ALIVE = 0.1;    // alpha threshold for "alive"

  function b64ToFloat32(b64) {
    var bytes;
    if (typeof atob === 'function') {
      var s = atob(b64);
      bytes = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    } else {
      bytes = new Uint8Array(Buffer.from(b64, 'base64'));
    }
    // Little-endian float32, as TensorFlow wrote it.
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var out = new Float32Array(bytes.byteLength / 4);
    for (var j = 0; j < out.length; j++) out[j] = dv.getFloat32(j * 4, true);
    return out;
  }

  // { w1, b1, w2, b2 } base64 strings → Float32Arrays, shape-checked.
  //   w1: [48][128] (in, out)   b1: [128]   w2: [128][16]   b2: [16]
  function decodeWeights(json) {
    var w = {
      w1: b64ToFloat32(json.w1), b1: b64ToFloat32(json.b1),
      w2: b64ToFloat32(json.w2), b2: b64ToFloat32(json.b2)
    };
    if (w.w1.length !== PER * HID || w.b1.length !== HID || w.w2.length !== HID * CH || w.b2.length !== CH) {
      throw new Error('GrowingNCA: weights have the wrong shape');
    }
    return w;
  }

  // Small seeded RNG (mulberry32), so tests and "replay" are deterministic.
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function create(weights, opts) {
    opts = opts || {};
    var N = opts.size || 72;
    var cells = N * N;
    var x = new Float32Array(cells * CH);
    var next = new Float32Array(cells * CH);
    var preLife = new Uint8Array(cells);
    var postLife = new Uint8Array(cells);
    var activity = new Float32Array(cells);
    var percep = new Float32Array(PER);
    var hidden = new Float32Array(HID);
    var delta = new Float32Array(CH);
    var random = opts.random || rng(opts.seed || 1);
    var W1 = weights.w1, B1 = weights.b1, W2 = weights.w2, B2 = weights.b2;
    var ca = { size: N, channels: CH, state: x, activity: activity, steps: 0, angle: 0, fireRate: 0.5 };

    function aliveMask(src, out) {
      for (var y = 0; y < N; y++) {
        for (var xx = 0; xx < N; xx++) {
          var on = 0;
          for (var dy = -1; dy <= 1 && !on; dy++) {
            var yy = y + dy;
            if (yy < 0 || yy >= N) continue;
            for (var dx = -1; dx <= 1; dx++) {
              var xn = xx + dx;
              if (xn < 0 || xn >= N) continue;
              if (src[(yy * N + xn) * CH + 3] > ALIVE) { on = 1; break; }
            }
          }
          out[y * N + xx] = on;
        }
      }
      return out;
    }

    // The 48 numbers cell (cx, cy) perceives. Zero padding outside the grid, like TF 'SAME'.
    function perceive(cx, cy, out, cosA, sinA) {
      out = out || new Float32Array(PER);
      var c = cosA == null ? Math.cos(ca.angle) : cosA;
      var s = sinA == null ? Math.sin(ca.angle) : sinA;
      if (cx > 0 && cx < N - 1 && cy > 0 && cy < N - 1) {
        var rowPrev = (cy - 1) * N, rowCurr = cy * N, rowNext = (cy + 1) * N;
        var nNW = (rowPrev + cx - 1) * CH, nN = (rowPrev + cx) * CH, nNE = (rowPrev + cx + 1) * CH;
        var nW = (rowCurr + cx - 1) * CH, nC = (rowCurr + cx) * CH, nE = (rowCurr + cx + 1) * CH;
        var nSW = (rowNext + cx - 1) * CH, nS = (rowNext + cx) * CH, nSE = (rowNext + cx + 1) * CH;
        for (var ch = 0; ch < CH; ch++) {
          var gx = 0.125 * (x[nNE + ch] - x[nNW + ch] + x[nSE + ch] - x[nSW + ch]) + 0.25 * (x[nE + ch] - x[nW + ch]);
          var gy = 0.125 * (x[nSW + ch] - x[nNW + ch] + x[nSE + ch] - x[nNE + ch]) + 0.25 * (x[nS + ch] - x[nN + ch]);
          out[ch * 3] = x[nC + ch];
          out[ch * 3 + 1] = c * gx - s * gy;
          out[ch * 3 + 2] = s * gx + c * gy;
        }
        return out;
      }
      for (var ch2 = 0; ch2 < CH; ch2++) {
        var gx2 = 0, gy2 = 0;
        for (var ky = -1; ky <= 1; ky++) {
          var yy = cy + ky;
          if (yy < 0 || yy >= N) continue;
          for (var kx = -1; kx <= 1; kx++) {
            if (kx === 0) continue;
            var xn = cx + kx;
            if (xn < 0 || xn >= N) continue;
            // Sobel-x / 8: [[-1,0,1],[-2,0,2],[-1,0,1]] / 8
            gx2 += kx * (ky === 0 ? 0.25 : 0.125) * x[(yy * N + xn) * CH + ch2];
          }
        }
        for (var kx2 = -1; kx2 <= 1; kx2++) {
          var xn2 = cx + kx2;
          if (xn2 < 0 || xn2 >= N) continue;
          for (var ky2 = -1; ky2 <= 1; ky2 += 2) {
            var yy2 = cy + ky2;
            if (yy2 < 0 || yy2 >= N) continue;
            // Sobel-y / 8 is the transpose
            gy2 += ky2 * (kx2 === 0 ? 0.25 : 0.125) * x[(yy2 * N + xn2) * CH + ch2];
          }
        }
        out[ch2 * 3] = x[(cy * N + cx) * CH + ch2];
        out[ch2 * 3 + 1] = c * gx2 - s * gy2;
        out[ch2 * 3 + 2] = s * gx2 + c * gy2;
      }
      return out;
    }

    // The network: 48 → 128 ReLU → 16. Returns the update the cell proposes.
    function think(p, outDelta, outHidden) {
      var h = outHidden || hidden;
      for (var j = 0; j < HID; j++) h[j] = B1[j];
      for (var i = 0; i < PER; i++) {
        var v = p[i];
        if (v === 0) continue;
        var row = i * HID;
        for (var k = 0; k < HID; k++) h[k] += v * W1[row + k];
      }
      for (var o = 0; o < CH; o++) outDelta[o] = B2[o];
      for (var jj = 0; jj < HID; jj++) {
        var hv = h[jj];
        if (hv <= 0) { h[jj] = 0; continue; }
        var r = jj * CH;
        for (var oo = 0; oo < CH; oo++) outDelta[oo] += hv * W2[r + oo];
      }
      return outDelta;
    }

    ca.step = function () {
      aliveMask(x, preLife);
      var fire = ca.fireRate;
      var cosA = Math.cos(ca.angle), sinA = Math.sin(ca.angle);
      for (var i = 0; i < cells; i++) {
        var base = i * CH;
        if (!preLife[i]) {
          for (var z = 0; z < CH; z++) next[base + z] = 0;
          activity[i] = 0;
          continue;
        }
        if (random() >= fire) {
          for (var k = 0; k < CH; k++) next[base + k] = x[base + k];
          activity[i] *= 0.88;
          continue;
        }
        perceive(i % N, (i / N) | 0, percep, cosA, sinA);
        think(percep, delta);
        var act = 0;
        for (var c = 0; c < CH; c++) {
          var d = delta[c];
          next[base + c] = x[base + c] + d;
          act += d < 0 ? -d : d;
        }
        activity[i] = act / CH;
      }
      // A cell must be alive before and after the update.
      aliveMask(next, postLife);
      for (var j = 0; j < cells; j++) {
        if (preLife[j] && postLife[j]) continue;
        var b = j * CH;
        for (var q = 0; q < CH; q++) next[b + q] = 0;
        activity[j] = 0;
      }
      x.set(next);
      ca.steps++;
      return ca;
    };

    // Swap learned rule weights in place without clearing cells (genetic reprogramming).
    ca.setWeights = function (newWeights) {
      W1 = newWeights.w1; B1 = newWeights.b1;
      W2 = newWeights.w2; B2 = newWeights.b2;
      return ca;
    };

    // One living cell in the middle: alpha and every hidden channel = 1, colour 0.
    ca.seed = function (sx, sy) {
      x.fill(0);
      activity.fill(0);
      var cx = sx == null ? N >> 1 : sx, cy = sy == null ? N >> 1 : sy;
      for (var c = 3; c < CH; c++) x[(cy * N + cx) * CH + c] = 1;
      ca.steps = 0;
      return ca;
    };

    // Zero every cell in a disc (a cut, a bite). Returns how many living cells it removed.
    ca.erase = function (cx, cy, r) {
      var n = 0, r2 = r * r;
      for (var y = Math.max(0, Math.floor(cy - r)); y <= Math.min(N - 1, Math.ceil(cy + r)); y++) {
        for (var xx = Math.max(0, Math.floor(cx - r)); xx <= Math.min(N - 1, Math.ceil(cx + r)); xx++) {
          var dx = xx - cx, dy = y - cy;
          if (dx * dx + dy * dy > r2) continue;
          var idx = y * N + xx, b = idx * CH;
          if (x[b + 3] > ALIVE) n++;
          for (var c = 0; c < CH; c++) x[b + c] = 0;
          activity[idx] = 0;
        }
      }
      return n;
    };

    // Zero one side of a line through the grid: x-axis split for 'left'/'right', y for 'top'/'bottom'.
    ca.cut = function (side, at) {
      var mid = at == null ? N / 2 : at;
      for (var y = 0; y < N; y++) {
        for (var xx = 0; xx < N; xx++) {
          var kill = side === 'left' ? xx < mid : side === 'right' ? xx >= mid : side === 'top' ? y < mid : y >= mid;
          if (!kill) continue;
          var idx = y * N + xx, b = idx * CH;
          for (var c = 0; c < CH; c++) x[b + c] = 0;
          activity[idx] = 0;
        }
      }
      return ca;
    };

    // Slice along an arbitrary line segment (x0,y0) -> (x1,y1), removing the smaller half of living cells.
    ca.cutLine = function (x0, y0, x1, y1) {
      var dx = x1 - x0, dy = y1 - y0;
      if (dx * dx + dy * dy < 1) return 0;
      var posAlive = 0, negAlive = 0;
      for (var y = 0; y < N; y++) {
        for (var xx = 0; xx < N; xx++) {
          if (x[(y * N + xx) * CH + 3] <= ALIVE) continue;
          var cross = dx * (y - y0) - dy * (xx - x0);
          if (cross >= 0) posAlive++; else negAlive++;
        }
      }
      var killPos = posAlive < negAlive;
      var removed = 0;
      for (var yy = 0; yy < N; yy++) {
        for (var x2 = 0; x2 < N; x2++) {
          var cr = dx * (yy - y0) - dy * (x2 - x0);
          if ((cr >= 0) !== killPos) continue;
          var idx = yy * N + x2, b = idx * CH;
          if (x[b + 3] > ALIVE) removed++;
          for (var c = 0; c < CH; c++) x[b + c] = 0;
          activity[idx] = 0;
        }
      }
      return removed;
    };

    // Keep `count` random mature cells (alpha > 0.1) with all 16 channels; zero the rest.
    ca.keepRandom = function (count, pick) {
      var r = pick || random;
      var alive = [];
      for (var i = 0; i < cells; i++) if (x[i * CH + 3] > ALIVE) alive.push(i);
      for (var k = alive.length - 1; k > 0; k--) {
        var j = Math.floor(r() * (k + 1));
        var t = alive[k]; alive[k] = alive[j]; alive[j] = t;
      }
      var keep = new Uint8Array(cells);
      for (var m = 0; m < Math.min(count, alive.length); m++) keep[alive[m]] = 1;
      for (var q = 0; q < cells; q++) {
        if (keep[q]) continue;
        var b = q * CH;
        for (var c = 0; c < CH; c++) x[b + c] = 0;
        activity[q] = 0;
      }
      return Math.min(count, alive.length);
    };

    // Wipe only the hidden channels (4..15) of living cells, keeping the picture.
    ca.forgetHidden = function () {
      for (var i = 0; i < cells; i++) {
        for (var c = 4; c < CH; c++) x[i * CH + c] = 0;
      }
      return ca;
    };

    ca.countAlive = function () {
      var n = 0;
      for (var i = 0; i < cells; i++) if (x[i * CH + 3] > ALIVE) n++;
      return n;
    };

    ca.meanActivity = function () {
      var sum = 0, n = 0;
      for (var i = 0; i < cells; i++) {
        if (x[i * CH + 3] > ALIVE) { sum += activity[i]; n++; }
      }
      return n ? sum / n : 0;
    };

    // Visible RGBA similarity (0..100%) compared to a reference state over living union cells.
    ca.visibleSimilarity = function (refState) {
      if (!refState || refState.length !== x.length) return 0;
      var sum = 0, count = 0;
      for (var i = 0; i < cells; i++) {
        var b = i * CH;
        if (x[b + 3] <= ALIVE && refState[b + 3] <= ALIVE) continue;
        for (var c = 0; c < 4; c++) {
          var d = x[b + c] - refState[b + c];
          sum += d * d;
        }
        count++;
      }
      if (!count) return 0;
      var rmse = Math.sqrt(sum / (count * 4));
      return Math.max(0, Math.min(100, (1 - rmse) * 100));
    };

    // RGBA bytes (length N*N*4). The colour channels are premultiplied by alpha, as trained;
    // writing rgb/alpha with alpha lets the canvas composite the creature onto any background.
    ca.paint = function (rgba) {
      for (var i = 0; i < cells; i++) {
        var b = i * CH, o = i * 4;
        var a = x[b + 3];
        a = a < 0 ? 0 : a > 1 ? 1 : a;
        if (a < 0.004) { rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0; continue; }
        for (var c = 0; c < 3; c++) {
          var v = x[b + c];
          v = v < 0 ? 0 : v > 1 ? 1 : v;
          var u = v / a;
          rgba[o + c] = (u > 1 ? 1 : u) * 255;
        }
        rgba[o + 3] = a * 255;
      }
      return rgba;
    };

    // Thermal heatmap of smoothed cell update magnitude (activity) over living cells.
    ca.paintActivity = function (rgba, scale) {
      var S = scale || 0.04;
      for (var i = 0; i < cells; i++) {
        var a = x[i * CH + 3], act = activity[i], o = i * 4;
        if (a <= 0.004 && act <= 0) { rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0; continue; }
        var t = Math.min(1, Math.sqrt(Math.max(0, act) / S));
        if (a <= ALIVE && t < 0.08) { rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0; continue; }
        if (t < 0.5) {
          var k = t * 2;
          rgba[o] = 28 + 205 * k;
          rgba[o + 1] = 44 + 74 * k;
          rgba[o + 2] = 92 - 62 * k;
        } else {
          var k2 = (t - 0.5) * 2;
          rgba[o] = 233 + 22 * k2;
          rgba[o + 1] = 118 + 132 * k2;
          rgba[o + 2] = 30 + 185 * k2;
        }
        rgba[o + 3] = Math.max(a > ALIVE ? 155 : 0, Math.min(255, 110 + 145 * t));
      }
      return rgba;
    };

    // Alive mask: living cells (alpha > 0.1) in bright emerald-cyan, sub-threshold halo faint.
    ca.paintAlpha = function (rgba) {
      for (var i = 0; i < cells; i++) {
        var a = x[i * CH + 3], o = i * 4;
        if (a <= 0.004) { rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0; continue; }
        if (a > ALIVE) {
          var k = Math.min(1, (a - ALIVE) / (1 - ALIVE));
          rgba[o] = 24 + 34 * k;
          rgba[o + 1] = 175 + 65 * k;
          rgba[o + 2] = 140 + 45 * k;
          rgba[o + 3] = 190 + 65 * k;
        } else {
          rgba[o] = 110; rgba[o + 1] = 140; rgba[o + 2] = 165; rgba[o + 3] = 95;
        }
      }
      return rgba;
    };

    // One channel as a signed heat map: positive warm, negative cool, scaled by `range`
    // (opacity is the square root, so faint values still show).
    ca.paintChannel = function (ch, rgba, range) {
      var R = range || 1;
      for (var i = 0; i < cells; i++) {
        var v = x[i * CH + ch] / R, o = i * 4;
        if (x[i * CH + 3] <= 0 && v === 0) { rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0; continue; }
        v = v < -1 ? -1 : v > 1 ? 1 : v;
        if (v >= 0) { rgba[o] = 255; rgba[o + 1] = 150 + 60 * (1 - v); rgba[o + 2] = 60; }
        else { rgba[o] = 70; rgba[o + 1] = 150 - 40 * v; rgba[o + 2] = 255; }
        rgba[o + 3] = Math.sqrt(Math.abs(v)) * 255;
      }
      return rgba;
    };

    // What one cell sees and decides, for the "cell's-eye view" panel.
    ca.inspect = function (cx, cy) {
      var p = perceive(cx, cy, new Float32Array(PER));
      var h = new Float32Array(HID);
      var d = think(p, new Float32Array(CH), h);
      var self = x.slice((cy * N + cx) * CH, (cy * N + cx + 1) * CH);
      var active = 0;
      for (var j = 0; j < HID; j++) if (h[j] > 0) active++;
      return { state: self, perception: p, hidden: h, update: d, activeNeurons: active };
    };

    ca.snapshot = function () { return { state: x.slice(), activity: activity.slice(), steps: ca.steps }; };
    ca.restore = function (snap) {
      x.set(snap.state);
      if (snap.activity) activity.set(snap.activity); else activity.fill(0);
      ca.steps = snap.steps;
      return ca;
    };

    return ca;
  }

  // Count of learned numbers in the rule (the "genome").
  function parameterCount() { return PER * HID + HID + HID * CH + CH; }

  return {
    create: create,
    decodeWeights: decodeWeights,
    rng: rng,
    parameterCount: parameterCount,
    CHANNELS: CH,
    HIDDEN: HID,
    ALIVE: ALIVE
  };
}));
