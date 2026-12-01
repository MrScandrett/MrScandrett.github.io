/* "Attention Is All You Need" lesson: who-is-"it" self-attention, the Q·K·V calculator, the √d
 * experiment and positional encodings. Maths: attention-kit.js. Drawing: attention-ui.js. */
(function () {
  'use strict';
  var K = window.AttentionKit, UI = window.AttentionUI;
  if (!K || !UI) return;

  // ── Lab 1: what does "it" mean? ─────────────────────────────────────────
  (function coref() {
    var subj = document.getElementById('tf-subject');
    var place = document.getElementById('tf-place');
    var adj = document.getElementById('tf-adjective');
    var chips = document.getElementById('tf-chips');
    var heat = document.getElementById('tf-heat');
    var readout = document.getElementById('tf-coref-readout');
    var layerBtns = document.querySelectorAll('[data-tf-layer]');
    if (!subj || !chips) return;

    function fill(sel, list, value) {
      list.forEach(function (w) {
        var o = document.createElement('option');
        o.value = w; o.textContent = w;
        if (w === value) o.selected = true;
        sel.appendChild(o);
      });
    }
    fill(subj, K.CHOICES.subject, 'animal');
    fill(place, K.CHOICES.place, 'street');
    fill(adj, K.CHOICES.adjective, 'tired');

    var layer = 1;
    var words = [], focusIndex = 7;

    function render() {
      words = K.sentenceFor({ subject: subj.value, place: place.value, adjective: adj.value });
      if (focusIndex >= words.length) focusIndex = words.indexOf('it');
      var result = K.coreference(words);
      var L = result.layers[layer];
      var row = L.weights[focusIndex];
      var best = K.strongest(L.weights, focusIndex);

      chips.textContent = '';
      words.forEach(function (w, i) {
        var b = UI.el('button', { type: 'button', class: 'att-chip', 'aria-pressed': String(i === focusIndex) });
        b.appendChild(document.createTextNode(w));
        b.appendChild(UI.el('span', { class: 'att-chip-weight' }, UI.pct(row[i])));
        b.style.background = 'rgba(224, 89, 42, ' + Math.min(0.85, row[i] * 0.95).toFixed(3) + ')';
        if (row[i] >= 0.5) b.style.color = '#fff';
        b.addEventListener('click', function () { focusIndex = i; render(); });
        chips.appendChild(b);
      });

      UI.heatmap(heat, words, words, L.weights, {
        current: focusIndex, hotCol: best,
        caption: L.name + ': each row is a word, shaded by where it looks.',
        onPick: function (i) { focusIndex = i; render(); }
      });

      var w = words[focusIndex];
      var it = words.indexOf('it');
      var l2 = result.layers[1];
      var who = words[K.strongest(l2.weights, it)];
      var msg = 'In ' + L.name.split(' · ')[0].toLowerCase() + ', "' + w + '" puts ' + UI.pct(row[best]) + ' of its attention on "' + words[best] + '". ';
      if (focusIndex === it && layer === 0) {
        msg += 'This head finds the word that describes "it". The value it copies back carries one fact: "' + words[best] + '" ' +
          (K.featureVector(words[best])[3] ? 'describes a living thing.' : 'describes a place.');
      } else if (focusIndex === it) {
        msg += 'Layer 1 already added "' + adj.value + '" to the vector for "it", so now its query asks for ' +
          (K.featureVector(adj.value)[3] ? 'a living thing' : 'a place') + ' and finds "' + who + '". Neither layer could do this alone.';
      } else if (row[best] < 0.3) {
        msg += 'This word has nothing to ask for in this layer, so it spreads its attention out evenly. Real models have many heads so most words find something useful.';
      }
      readout.textContent = msg;
      layerBtns.forEach(function (btn) { btn.setAttribute('aria-pressed', String(Number(btn.getAttribute('data-tf-layer')) === layer)); });
    }

    [subj, place, adj].forEach(function (s) { s.addEventListener('change', render); });
    layerBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { layer = Number(btn.getAttribute('data-tf-layer')); render(); });
    });
    render();
  }());

  // ── Lab 2: Q·Kᵀ ÷ √d → softmax → × V ────────────────────────────────────
  (function qkv() {
    var host = document.getElementById('tf-qkv');
    var maskBox = document.getElementById('tf-mask');
    var shuffle = document.getElementById('tf-random');
    var resetBtn = document.getElementById('tf-preset');
    var readout = document.getElementById('tf-qkv-readout');
    if (!host) return;
    var words = ['the', 'cat', 'sat', 'down'];
    var dims = ['d1', 'd2', 'd3', 'd4'];
    var PRESET = {
      Q: [[0, 1, 0, 0], [1, 0, 1, 0], [0, 2, 0, 1], [1, 1, 1, 0]],
      K: [[1, 0, 0, 0], [0, 2, 0, 1], [1, 1, 1, 0], [0, 0, 1, 1]],
      V: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    };
    var state = PRESET, seed = 1;

    function randomMatrix(rand) {
      return words.map(function () { return dims.map(function () { return Math.round((rand() * 4 - 2) * 2) / 2; }); });
    }
    function slot(id) { return host.querySelector('[data-m="' + id + '"]'); }

    function render() {
      var r = K.attention(state.Q, state.K, state.V, { causal: maskBox.checked });
      UI.matrix(slot('Q'), state.Q, words, dims, { digits: 1 });
      UI.matrix(slot('K'), state.K, words, dims, { digits: 1 });
      UI.matrix(slot('V'), state.V, words, dims, { digits: 1 });
      UI.matrix(slot('S'), r.scores, words, words, { digits: 1 });
      UI.matrix(slot('D'), r.scaled, words, words, { digits: 2 });
      UI.matrix(slot('W'), r.weights, words, words, { digits: 2 });
      UI.matrix(slot('O'), r.output, words, dims, { digits: 2 });
      var i = 2, row = r.weights[i], best = row.indexOf(Math.max.apply(null, row));
      readout.textContent = 'Read the row for "' + words[i] + '": its query scored highest against the key of "' + words[best] +
        '", so after softmax "' + words[best] + '" gets ' + UI.pct(row[best]) + ' and the output row for "' + words[i] +
        '" is mostly ' + words[best] + "'s value." + (maskBox.checked ? ' With the mask on, nobody can see a word to their right: the top row can only look at itself.' : '');
    }
    maskBox.addEventListener('change', render);
    shuffle.addEventListener('click', function () {
      var rand = K.mulberry32(++seed * 7919);
      state = { Q: randomMatrix(rand), K: randomMatrix(rand), V: PRESET.V };
      render();
    });
    resetBtn.addEventListener('click', function () { state = PRESET; render(); });
    render();
  }());

  // ── Lab 3: why divide by √d ─────────────────────────────────────────────
  (function scaling() {
    var slider = document.getElementById('tf-d');
    var out = document.getElementById('tf-d-value');
    var bars = document.getElementById('tf-scale-bars');
    var readout = document.getElementById('tf-scale-readout');
    if (!slider) return;
    function render() {
      var d = Math.pow(2, Number(slider.value));
      out.textContent = String(d);
      var s = K.saturation(d, { trials: 150 });
      UI.bars(bars, ['no scaling', '÷ √' + d, 'even split'], [s.unscaled, s.scaled, s.uniform], { hot: 0 });
      readout.textContent = 'With ' + d + ' numbers per vector and 10 words to choose from, unscaled attention gives the top word ' +
        UI.pct(s.unscaled) + ' on average' + (s.unscaled > 0.85 ? ': almost all-or-nothing, so the gradient for every other word is nearly zero and learning stalls.' : '.') +
        ' Dividing by √' + d + ' = ' + Math.sqrt(d).toFixed(1) + ' keeps it near ' + UI.pct(s.scaled) + ' whatever the size.';
    }
    slider.addEventListener('input', render);
    render();
  }());

  // ── Lab 4: positions ────────────────────────────────────────────────────
  (function positions() {
    var canvas = document.getElementById('tf-pe');
    if (canvas && canvas.getContext) {
      var n = 64, d = 64, cell = 8;
      canvas.width = d * cell; canvas.height = n * cell;
      var ctx = canvas.getContext('2d');
      for (var pos = 0; pos < n; pos++) {
        var pe = K.positionalEncoding(pos, d);
        for (var i = 0; i < d; i++) {
          var v = pe[i];
          var r = v > 0 ? 224 : Math.round(224 + v * 187), g = Math.round(89 + (1 - Math.abs(v)) * 150),
            b = v < 0 ? 235 : Math.round(235 - v * 193);
          ctx.fillStyle = 'rgb(' + r + ',' + Math.min(255, g) + ',' + b + ')';
          ctx.fillRect(i * cell, pos * cell, cell, cell);
        }
      }
    }

    var a = document.getElementById('tf-order-a');
    var b = document.getElementById('tf-order-b');
    var usePE = document.getElementById('tf-order-pe');
    var result = document.getElementById('tf-order-result');
    if (!a) return;
    function render() {
      var wa = K.tokenize(a.value), wb = K.tokenize(b.value);
      if (!wa.length || !wb.length) { result.textContent = 'Type two sentences.'; return; }
      var rows = K.orderTest(wa, wb, usePE.checked);
      var sameSet = wa.slice().sort().join(' ') === wb.slice().sort().join(' ');
      var allSame = rows.every(function (r) { return r.same; });
      result.textContent = rows.map(function (r) {
        return '"' + r.word + '": ' + (r.distance === null ? 'not in the second sentence' : r.same ? 'identical output' : 'different output (by ' + r.distance.toFixed(3) + ')');
      }).join(' · ') + '. ' + (sameSet && allSame
        ? 'Same words, same outputs: without positions, self-attention cannot tell these sentences apart.'
        : sameSet ? 'Adding the position waves gives each word a different vector depending on where it sits, so order now matters.'
          : 'These sentences use different words, so try two with the same words in a different order.');
    }
    [a, b].forEach(function (x) { x.addEventListener('input', render); });
    usePE.addEventListener('change', render);
    render();
  }());
}());
