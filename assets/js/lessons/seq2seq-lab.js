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
      UI.bars(attnHost, words, words.map(function (_, i) { return (n - i) / n; }), {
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
        (k < 3 ? ' — lower sharpness spreads weight across more positions.' : '.');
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

// A three-token alignment with one adjustable logit per selected row.
(function () {
  const get = id => document.getElementById(id);
  const slider = get('boost');
  if (!slider || !window.AttentionKit) return;
  const source = [...get('sources').children];
  const target = [...get('targets').children];
  const matches = [0, 2, 1];
  const reasons = [
    'The article stays first. The noun also matters because Spanish articles agree with their nouns.',
    'The decoder needs the noun next. Follow the crossing line back to the third English word.',
    'The adjective follows the noun here. The decoder returns to the second English word.'
  ];
  let step = 1;
  function draw() {
    const best = matches[step];
    const weights = window.AttentionKit.softmax(source.map((_, i) => i === best ? +slider.value : 0));
    const word = source[best].textContent;
    get('phase').textContent = 'Decoder step ' + (step + 1) + ' of 3';
    get('focus-title').textContent = word + ' → ' + target[step].textContent;
    get('reason').textContent = reasons[step];
    get('score').textContent = Number(slider.value).toFixed(1);
    get('links').replaceChildren();
    get('mixture').replaceChildren();
    const mass = Math.exp(Number(slider.value)).toFixed(2);
    get("calculation").textContent = "e^" + Number(slider.value).toFixed(1) + " ≈ " + mass + " · Weight ≈ " + mass + " ÷ (" + mass + " + 1 + 1)";
    // Ghost curves show the reference order. Solid curves show the active distribution.
    function curve(i, j, color, width) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const x = 50 + i * 100, y = 50 + j * 100;
      path.setAttribute('d', 'M' + x + ' 0 C' + x + ' 38 ' + y + ' 32 ' + y + ' 70');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', width);
      get('links').append(path);
    }
    matches.forEach((i,j) => {
      target[j].setAttribute('aria-pressed', String(j === step));
      if (j !== step) curve(i,j,'#55728a',1);
    });
    weights.forEach((w,i) => {
      const color = i === best ? '#7de7d7' : '#abc5e6';
      source[i].classList.toggle('match', i === best);
      curve(i,step,color,.6 + w * 6);
      const part = document.createElement('span');
      part.style.flex = String(w);
      part.style.background = color;
      get('mixture').append(part);
    });
    get('blend').textContent = weights.map((w,i) => source[i].textContent + ' ' + (100*w).toFixed(1) + '%').join(' · ');
  }
  target.forEach((button,i) => button.addEventListener('click', () => { step = i; draw(); }));
  slider.addEventListener('input', draw);
  draw();
}());
