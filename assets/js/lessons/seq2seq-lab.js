/* Seq2Seq lesson: the RNN bottleneck lab and the Bahdanau attention decoder lab.
 * Maths: attention-kit.js (AttentionKit). Drawing: attention-ui.js (AttentionUI). */
(function () {
  'use strict';
  var K = window.AttentionKit, UI = window.AttentionUI;
  if (!K || !UI) return;

  // ── Lab 1: one memory vector ────────────────────────────────────────────
  (function bottleneck() {
    var input = document.getElementById('s2s-sentence');
    var barsHost = document.getElementById('s2s-influence');
    var attnHost = document.getElementById('s2s-paths');
    var memHost = document.getElementById('s2s-memory');
    var readout = document.getElementById('s2s-bottleneck-readout');
    if (!input || !barsHost) return;

    function render() {
      var words = K.tokenize(input.value).slice(0, 40);
      if (!words.length) {
        barsHost.textContent = 'Type a sentence above.';
        attnHost.textContent = '';
        memHost.textContent = '';
        readout.textContent = '';
        return;
      }
      var inf = K.tokenInfluence(words);
      UI.bars(barsHost, words, inf, { hot: 0 });
      var n = words.length;
      UI.bars(attnHost, words, words.map(function (_, i) { return 1 / (n - i); }), {
        format: function (_, i) { return (n - i) + (n - i === 1 ? ' step' : ' steps'); }
      });
      var final = K.rnnEncode(words).pop();
      memHost.textContent = '[ ' + final.map(function (x) { return UI.fmt(x, 2); }).join(', ') + ' ]';
      var first = inf[0];
      readout.textContent = words.length < 2
        ? 'Add more words to see the memory fade.'
        : 'The first word, "' + words[0] + '", now moves the final memory only ' + UI.pct(first) +
          ' as much as the last word does. Every new word is squeezed into the same ' + K.RNN_DIM +
          ' numbers, so older words get written over. The decoder only ever sees those ' + K.RNN_DIM + ' numbers.';
    }
    input.addEventListener('input', render);
    document.querySelectorAll('[data-s2s-sentence]').forEach(function (btn) {
      btn.addEventListener('click', function () { input.value = btn.getAttribute('data-s2s-sentence'); render(); });
    });
    render();
  }());

  // ── Lab 2: the decoder looks back ───────────────────────────────────────
  (function decoder() {
    var pairSel = document.getElementById('s2s-pair');
    var sharp = document.getElementById('s2s-sharpness');
    var sharpOut = document.getElementById('s2s-sharpness-value');
    var heat = document.getElementById('s2s-heatmap');
    var focus = document.getElementById('s2s-focus');
    var out = document.getElementById('s2s-output');
    var note = document.getElementById('s2s-pair-note');
    var readout = document.getElementById('s2s-decoder-readout');
    var nextBtn = document.getElementById('s2s-next');
    var allBtn = document.getElementById('s2s-all');
    var resetBtn = document.getElementById('s2s-reset');
    if (!pairSel || !heat) return;

    K.PAIRS.forEach(function (p, i) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = p.label;
      pairSel.appendChild(o);
    });
    var step = 0;

    function pair() { return K.PAIRS[Number(pairSel.value) || 0]; }

    function render() {
      var p = pair();
      var k = Number(sharp.value);
      sharpOut.textContent = k.toFixed(1);
      var weights = K.alignment(p, k).weights;
      var last = p.target.length - 1;
      step = Math.max(0, Math.min(step, last));
      note.textContent = p.note;
      UI.heatmap(heat, p.target, p.source, weights, {
        current: step, upTo: step,
        caption: 'Attention weights: each row is a word the decoder wrote, each column a source word.',
        onPick: function (i) { step = i; render(); }
      });
      var row = weights[step];
      var best = row.indexOf(Math.max.apply(null, row));
      UI.bars(focus, p.source, row, { hot: best });
      out.textContent = p.target.slice(0, step + 1).join(' ') + (step === last ? ' <end>' : ' …');
      readout.textContent = 'Writing "' + p.target[step] + '": the decoder puts ' + UI.pct(row[best]) +
        ' of its attention on "' + p.source[best] + '". Its context vector is the encoder states blended with these weights' +
        (k < 3 ? ' — at this low sharpness the blend is blurry, so it would be unsure which word to translate.' : '.');
      nextBtn.disabled = step === last;
    }

    pairSel.addEventListener('change', function () { step = 0; render(); });
    sharp.addEventListener('input', render);
    nextBtn.addEventListener('click', function () { step += 1; render(); });
    allBtn.addEventListener('click', function () { step = pair().target.length - 1; render(); });
    resetBtn.addEventListener('click', function () { step = 0; render(); });
    render();
  }());
}());
