/* Attention kit: the maths behind the Seq2Seq and "Attention Is All You Need" lessons, with no DOM.
 *
 *   AttentionKit.softmax([1, 2, 3])                       → [0.090, 0.245, 0.665]
 *   AttentionKit.attention(Q, K, V, { causal: true })      → { scores, scaled, weights, output }
 *   AttentionKit.positionalEncoding(pos, d)                → Vaswani et al. sinusoids
 *   AttentionKit.rnnEncode(words) / tokenInfluence(words)  → a small fixed-weight RNN encoder
 *   AttentionKit.alignment(pair, sharpness)                → Bahdanau-style alignment weights
 *   AttentionKit.coreference(sentence)                     → two hand-wired self-attention layers
 *
 * Nothing here is trained. The RNN uses fixed seeded weights, the translation demo builds its
 * vectors from a small bilingual dictionary, and the coreference demo uses weight matrices written
 * by hand over readable features. The arithmetic (dot products, scaling, softmax, weighted sums,
 * residual adds) is exactly what a trained network does; only the numbers inside are chosen.
 *
 * Tests: node --test tests/attention-kit.test.mjs
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AttentionKit = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── Small linear algebra ──────────────────────────────────────────────────

  function dot(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  }
  function norm(a) { return Math.sqrt(dot(a, a)); }
  function add(a, b) { return a.map(function (v, i) { return v + b[i]; }); }
  function scale(a, k) { return a.map(function (v) { return v * k; }); }
  function matVec(M, v) { return M.map(function (row) { return dot(row, v); }); }
  function transpose(M) {
    if (!M.length) return [];
    return M[0].map(function (_, j) { return M.map(function (row) { return row[j]; }); });
  }
  function matMul(A, B) {
    var Bt = transpose(B);
    return A.map(function (row) { return Bt.map(function (col) { return dot(row, col); }); });
  }

  // Numerically safe softmax. -Infinity entries (masked) get weight 0.
  function softmax(xs, temperature) {
    var t = temperature > 0 ? temperature : 1;
    var max = -Infinity;
    xs.forEach(function (x) { if (x > max) max = x; });
    if (max === -Infinity) return xs.map(function () { return 1 / xs.length; });
    var exps = xs.map(function (x) { return x === -Infinity ? 0 : Math.exp((x - max) / t); });
    var sum = exps.reduce(function (a, b) { return a + b; }, 0);
    return exps.map(function (e) { return e / sum; });
  }

  // ── Deterministic randomness ──────────────────────────────────────────────

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashString(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }
  // Standard normal via Box–Muller.
  function gaussian(rand) {
    var u = 1 - rand(), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function randomVector(rand, d) {
    var v = [];
    for (var i = 0; i < d; i++) v.push(gaussian(rand));
    return v;
  }
  function unit(v) {
    var n = norm(v) || 1;
    return v.map(function (x) { return x / n; });
  }
  // The same word always gets the same unit vector (a stand-in for a learned embedding).
  function wordVector(word, d, salt) {
    return unit(randomVector(mulberry32(hashString(String(salt || '') + '|' + String(word).toLowerCase())), d));
  }

  // ── Scaled dot-product attention (Vaswani et al. 2017, eq. 1) ─────────────

  // Q: n×d queries, K: m×d keys, V: m×dv values.
  // opts.scale (default true) divides by √d; opts.causal hides keys after each query's position.
  function attention(Q, K, V, opts) {
    opts = opts || {};
    var d = K.length ? K[0].length : 1;
    var doScale = opts.scale !== false;
    var scores = Q.map(function (q) { return K.map(function (k) { return dot(q, k); }); });
    var scaled = scores.map(function (row, i) {
      return row.map(function (s, j) {
        if (opts.causal && j > i) return -Infinity;
        return doScale ? s / Math.sqrt(d) : s;
      });
    });
    var weights = scaled.map(function (row) { return softmax(row); });
    var output = matMul(weights, V);
    return { scores: scores, scaled: scaled, weights: weights, output: output };
  }

  // Why divide by √d? With random unit-variance vectors, q·k has variance d, so raw scores
  // grow with d and softmax collapses onto one key. Returns the average largest weight.
  function saturation(d, opts) {
    opts = opts || {};
    var keys = opts.keys || 10, trials = opts.trials || 200;
    var rand = mulberry32(opts.seed || 7);
    var raw = 0, scaled = 0;
    for (var t = 0; t < trials; t++) {
      var q = randomVector(rand, d);
      var s = [];
      for (var k = 0; k < keys; k++) s.push(dot(q, randomVector(rand, d)));
      raw += Math.max.apply(null, softmax(s));
      scaled += Math.max.apply(null, softmax(s.map(function (x) { return x / Math.sqrt(d); })));
    }
    return { unscaled: raw / trials, scaled: scaled / trials, uniform: 1 / keys };
  }

  // ── Positional encoding (Vaswani et al. 2017, section 3.5) ────────────────

  function positionalEncoding(pos, d) {
    var pe = [];
    for (var i = 0; i < d; i++) {
      var pair = Math.floor(i / 2);
      var angle = pos / Math.pow(10000, (2 * pair) / d);
      pe.push(i % 2 === 0 ? Math.sin(angle) : Math.cos(angle));
    }
    return pe;
  }

  // Plain self-attention treats a sentence as a bag of words: shuffle the words and every word's
  // output is unchanged. Adding positional encodings breaks that tie.
  // Returns, for each word in `a`, whether its output equals the same word's output in `b`.
  function orderTest(a, b, usePositions, d) {
    d = d || 16;
    function encode(words) {
      var X = words.map(function (w, pos) {
        var v = wordVector(w, d, 'order');
        return usePositions ? add(v, scale(positionalEncoding(pos, d), 0.8)) : v;
      });
      return attention(X, X, X).output;
    }
    var outA = encode(a), outB = encode(b);
    return a.map(function (word, i) {
      var j = b.indexOf(word);
      if (j < 0) return { word: word, same: false, distance: null };
      var diff = 0;
      for (var k = 0; k < d; k++) diff = Math.max(diff, Math.abs(outA[i][k] - outB[j][k]));
      return { word: word, same: diff < 1e-9, distance: diff };
    });
  }

  // ── A tiny RNN encoder (Sutskever, Vinyals & Le 2014 used LSTMs; this is the plain version) ──

  var RNN_DIM = 8;
  var rnnWeights = (function () {
    var rand = mulberry32(2014);
    function mat(rows, cols, gain) {
      var M = [];
      for (var r = 0; r < rows; r++) {
        var row = [];
        for (var c = 0; c < cols; c++) row.push(gaussian(rand) * gain / Math.sqrt(cols));
        M.push(row);
      }
      return M;
    }
    // A recurrent gain under 1 is what makes old inputs fade: the "vanishing" memory.
    return { W: mat(RNN_DIM, RNN_DIM, 0.9), U: mat(RNN_DIM, RNN_DIM, 1.0) };
  }());

  function tokenize(text) {
    return String(text || '').toLowerCase().match(/[a-z0-9'’]+/g) || [];
  }

  // h_t = tanh(W·h_{t−1} + U·x_t). Returns every hidden state (the last one is the "thought vector").
  function rnnEncode(words, embeddings) {
    var h = new Array(RNN_DIM).fill(0);
    var states = [];
    words.forEach(function (w, i) {
      var x = embeddings ? embeddings[i] : wordVector(w, RNN_DIM, 'rnn');
      var pre = add(matVec(rnnWeights.W, h), matVec(rnnWeights.U, x));
      h = pre.map(Math.tanh);
      states.push(h.slice());
    });
    return states;
  }

  // How much does each word still move the final memory? Nudge word i's vector in every direction
  // (finite differences) and measure how far the final state moves. Normalised so the largest = 1.
  function tokenInfluence(words) {
    if (!words.length) return [];
    var eps = 1e-4;
    var base = words.map(function (w) { return wordVector(w, RNN_DIM, 'rnn'); });
    var final0 = rnnEncode(words, base).pop();
    var raw = words.map(function (_, i) {
      var total = 0;
      for (var k = 0; k < RNN_DIM; k++) {
        var nudged = base.map(function (v) { return v.slice(); });
        nudged[i][k] += eps;
        var f = rnnEncode(words, nudged).pop();
        var dist = 0;
        for (var j = 0; j < RNN_DIM; j++) dist += (f[j] - final0[j]) * (f[j] - final0[j]);
        total += Math.sqrt(dist) / eps;
      }
      return total / RNN_DIM;
    });
    var max = Math.max.apply(null, raw) || 1;
    return raw.map(function (r) { return r / max; });
  }

  // ── Bahdanau-style alignment for a translation pair ───────────────────────
  // Each pair lists, for every target word, the source word indices it translates.
  // Source keys are word vectors; a target word's query is the mean of the vectors it is a
  // translation of. A trained model learns vectors that line up like this; here a dictionary does.

  var PAIRS = [
    {
      id: 'eea',
      label: 'English → French (Bahdanau, Cho & Bengio 2014, Figure 3)',
      source: ['the', 'agreement', 'on', 'the', 'European', 'Economic', 'Area', 'was', 'signed', 'in', 'August', '1992'],
      target: ["l'", 'accord', 'sur', 'la', 'zone', 'économique', 'européenne', 'a', 'été', 'signé', 'en', 'août', '1992'],
      align: [[0], [1], [2], [3], [6], [5], [4], [7], [7], [8], [9], [10], [11]],
      note: 'English puts adjectives first ("European Economic Area"); French puts them after ("zone économique européenne"). Watch the decoder look backwards.'
    },
    {
      id: 'cat',
      label: 'English → Spanish',
      source: ['the', 'black', 'cat', 'sleeps', 'on', 'the', 'red', 'sofa'],
      target: ['el', 'gato', 'negro', 'duerme', 'en', 'el', 'sofá', 'rojo'],
      align: [[0], [2], [1], [3], [4], [5], [7], [6]],
      note: 'Spanish adjectives follow the noun, so "gato negro" swaps "black cat". The diagonal bends twice.'
    },
    {
      id: 'de',
      label: 'English → German',
      source: ['I', 'have', 'read', 'the', 'book', 'today'],
      target: ['ich', 'habe', 'heute', 'das', 'Buch', 'gelesen'],
      align: [[0], [1], [5], [3], [4], [2]],
      note: 'German sends the past participle ("gelesen", read) to the very end. The decoder must remember it from the start of the sentence.'
    },
    {
      id: 'ja',
      label: 'English → Japanese (romaji)',
      source: ['I', 'eat', 'sushi', 'in', 'Tokyo'],
      target: ['watashi', 'wa', 'Tokyo', 'de', 'sushi', 'o', 'taberu'],
      align: [[0], [0], [4], [3], [2], [2], [1]],
      note: 'Japanese is subject–object–verb with particles after nouns ("wa", "de", "o"). The verb "taberu" (eat) comes last, so attention jumps all the way back.'
    }
  ];

  var ALIGN_DIM = 32;
  function alignment(pair, sharpness) {
    var k = sharpness > 0 ? sharpness : 6;
    var keys = pair.source.map(function (w, j) { return wordVector(w + '#' + j, ALIGN_DIM, pair.id); });
    var queries = pair.align.map(function (srcIdx) {
      var q = new Array(ALIGN_DIM).fill(0);
      srcIdx.forEach(function (j) { q = add(q, keys[j]); });
      return unit(q);
    });
    // Sharpness plays the role a trained model's weight magnitudes play: how confident it is.
    var Q = queries.map(function (q) { return scale(q, k); });
    var result = attention(Q, keys, keys, { scale: false });
    return { weights: result.weights, scores: result.scores };
  }

  // ── Two self-attention layers that resolve "it" ───────────────────────────
  // Features: 0 animate noun · 1 place noun · 2 pronoun · 3 describes a living thing
  //           4 describes a place · 5 verb · 6 function word
  var F = { ANIMATE: 0, PLACE: 1, PRONOUN: 2, ADJ_LIVING: 3, ADJ_PLACE: 4, VERB: 5, FUNC: 6 };
  var FEATURES = ['animate noun', 'place noun', 'pronoun', 'describes a living thing', 'describes a place', 'verb', 'function word'];
  var D = FEATURES.length;

  var LEXICON = {
    animal: F.ANIMATE, dog: F.ANIMATE, chicken: F.ANIMATE, horse: F.ANIMATE, turtle: F.ANIMATE,
    street: F.PLACE, road: F.PLACE, river: F.PLACE, bridge: F.PLACE,
    it: F.PRONOUN,
    tired: F.ADJ_LIVING, hungry: F.ADJ_LIVING, scared: F.ADJ_LIVING, slow: F.ADJ_LIVING,
    wide: F.ADJ_PLACE, busy: F.ADJ_PLACE, deep: F.ADJ_PLACE, icy: F.ADJ_PLACE,
    cross: F.VERB, was: F.VERB, "didn't": F.VERB
  };
  var CHOICES = {
    subject: ['animal', 'dog', 'chicken', 'horse', 'turtle'],
    place: ['street', 'road', 'river', 'bridge'],
    adjective: ['tired', 'hungry', 'scared', 'slow', 'wide', 'busy', 'deep', 'icy']
  };

  function featureVector(word) {
    var v = new Array(D).fill(0);
    var f = LEXICON[word.toLowerCase()];
    v[f === undefined ? F.FUNC : f] = 1;
    return v;
  }
  function zeros(r, c) {
    var M = [];
    for (var i = 0; i < r; i++) M.push(new Array(c).fill(0));
    return M;
  }

  // Layer 1, "find the description" head: a pronoun asks for adjectives and copies their features.
  // Layer 2, "find who it means" head: a word carrying "describes a living thing" asks for animate
  // nouns; one carrying "describes a place" asks for place nouns.
  var GAIN1 = 2.2, GAIN2 = 3;
  var LAYERS = (function () {
    var W1q = zeros(1, D); W1q[0][F.PRONOUN] = GAIN1;
    var W1k = zeros(1, D); W1k[0][F.ADJ_LIVING] = GAIN1; W1k[0][F.ADJ_PLACE] = GAIN1;
    var W1v = zeros(D, D); W1v[F.ADJ_LIVING][F.ADJ_LIVING] = 1; W1v[F.ADJ_PLACE][F.ADJ_PLACE] = 1;
    var W2q = zeros(2, D); W2q[0][F.ADJ_LIVING] = GAIN2; W2q[1][F.ADJ_PLACE] = GAIN2;
    var W2k = zeros(2, D); W2k[0][F.ANIMATE] = GAIN2; W2k[1][F.PLACE] = GAIN2;
    var W2v = zeros(D, D); W2v[F.ANIMATE][F.ANIMATE] = 1; W2v[F.PLACE][F.PLACE] = 1;
    return [
      { name: 'Layer 1 · find the description', Wq: W1q, Wk: W1k, Wv: W1v },
      { name: 'Layer 2 · find who "it" means', Wq: W2q, Wk: W2k, Wv: W2v }
    ];
  }());

  function sentenceFor(choice) {
    choice = choice || {};
    return ['the', choice.subject || 'animal', "didn't", 'cross', 'the', choice.place || 'street',
      'because', 'it', 'was', 'too', choice.adjective || 'tired'];
  }

  // Runs both layers with residual connections (x ← x + Attention(x)). Returns each layer's
  // weights and the states after it, so the page can show what changed.
  function coreference(words) {
    var X = words.map(featureVector);
    var layers = [];
    LAYERS.forEach(function (L) {
      var Q = X.map(function (x) { return matVec(L.Wq, x); });
      var K = X.map(function (x) { return matVec(L.Wk, x); });
      var V = X.map(function (x) { return matVec(L.Wv, x); });
      var res = attention(Q, K, V);
      X = X.map(function (x, i) { return add(x, res.output[i]); });
      layers.push({ name: L.name, weights: res.weights, states: X.map(function (r) { return r.slice(); }) });
    });
    return { words: words, layers: layers };
  }

  // Which word does `index` attend to most in a layer? (ties go to the first)
  function strongest(weights, index) {
    var row = weights[index], best = 0;
    for (var j = 1; j < row.length; j++) if (row[j] > row[best]) best = j;
    return best;
  }

  return {
    dot: dot, norm: norm, add: add, scale: scale, matVec: matVec, matMul: matMul, transpose: transpose,
    softmax: softmax, mulberry32: mulberry32, hashString: hashString, wordVector: wordVector,
    attention: attention, saturation: saturation,
    positionalEncoding: positionalEncoding, orderTest: orderTest,
    tokenize: tokenize, rnnEncode: rnnEncode, tokenInfluence: tokenInfluence, RNN_DIM: RNN_DIM,
    PAIRS: PAIRS, alignment: alignment,
    FEATURES: FEATURES.slice(), CHOICES: CHOICES, sentenceFor: sentenceFor, featureVector: featureVector,
    coreference: coreference, strongest: strongest
  };
}));
