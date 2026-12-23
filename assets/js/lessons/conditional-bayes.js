/* Conditional Probability, Bayes & Risk — page UI. Maths lives in
   conditional-bayes-core.js (ConditionalBayesCore). */
(function () {
  'use strict';

  var Core = window.ConditionalBayesCore;
  if (!Core || !window.SimKit) return;

  var pct = Core.pct;

  function $(id) { return document.getElementById(id); }
  function col() { return SimKit.theme.colors(); }
  function cssVar(name, fallback) {
    var page = document.querySelector('.cb-page');
    var v = page ? getComputedStyle(page).getPropertyValue(name).trim() : '';
    return v || fallback;
  }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function num(v) { return Math.round(v).toLocaleString('en-US'); }

  function mk(id, boxId, draw) {
    return SimKit.canvas2d($(id), { box: $(boxId), onResize: function () { draw(); } });
  }

  function label(ctx, t, x, y, color, align, size, weight) {
    ctx.fillStyle = color;
    ctx.font = (weight || '600') + ' ' + (size || 11) + "px 'IBM Plex Mono', monospace";
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function setPressed(selector, attr, value) {
    document.querySelectorAll(selector).forEach(function (b) {
      var on = b.getAttribute(attr) === String(value);
      b.classList.toggle('primary', on);
      if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* Draws `order` (group index per icon) as dots or squares filling w × h. */
  function iconArray(ctx, x0, y0, w, h, order, colors, alphaFor, shape) {
    var g = Core.iconGrid(order.length, w, h);
    if (!g.cols) return g;
    var gx = x0 + (w - g.cols * g.size) / 2;
    var gy = y0 + (h - g.rows * g.size) / 2;
    var pad = g.size > 8 ? g.size * 0.14 : 0.4;
    for (var i = 0; i < order.length; i++) {
      var cx = gx + (i % g.cols) * g.size;
      var cy = gy + Math.floor(i / g.cols) * g.size;
      ctx.globalAlpha = alphaFor ? alphaFor(order[i]) : 1;
      ctx.fillStyle = colors[order[i]];
      if (shape === 'square') {
        ctx.fillRect(cx + pad, cy + pad, g.size - pad * 2, g.size - pad * 2);
      } else {
        ctx.beginPath();
        ctx.arc(cx + g.size / 2, cy + g.size / 2, g.size / 2 - pad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    return g;
  }

  /* ── Lab 1: Given that… ────────────────────────────────────────────── */
  var tw = { key: 'clubs', counts: Object.assign({}, Core.TABLES.clubs.counts), given: 'all' };
  var twKit = null;
  var SLIDERS = [['ab', 'tw-s-ab', 'tw-v-ab'], ['aOnly', 'tw-s-a', 'tw-v-a'], ['bOnly', 'tw-s-b', 'tw-v-b'], ['neither', 'tw-s-n', 'tw-v-n']];

  function twNames() {
    return tw.key ? Core.TABLES[tw.key] : { a: 'A', b: 'B', notA: 'not A', notB: 'not B' };
  }

  function twKeep(g) {
    if (tw.given === 'a') return g === 0 || g === 1;
    if (tw.given === 'b') return g === 0 || g === 2;
    return true;
  }

  function drawTw() {
    if (!twKit) return;
    var c = col();
    var ctx = twKit.ctx;
    var w = twKit.width;
    var h = twKit.height;
    var t = Core.twoWay(tw.counts);
    var names = twNames();
    ctx.clearRect(0, 0, w, h);
    var colors = [cssVar('--cb-ab', '#7c3aed'), cssVar('--cb-a', '#2563eb'), cssVar('--cb-b', '#ea580c'), cssVar('--cb-n', '#94a3b8')];
    var order = Core.iconOrder([t.ab, t.aOnly, t.bOnly, t.neither]);
    iconArray(ctx, 10, 34, w - 20, h - 44, order, colors, function (g) { return twKeep(g) ? 1 : 0.12; });
    var head;
    if (tw.given === 'a') head = 'P(B | A): of ' + t.a + ' "' + names.a + '", ' + t.ab + ' are "' + names.b + '" = ' + f2(t.pBgivenA);
    else if (tw.given === 'b') head = 'P(A | B): of ' + t.b + ' "' + names.b + '", ' + t.ab + ' are "' + names.a + '" = ' + f2(t.pAgivenB);
    else head = 'Everyone: ' + t.total + ' people, ' + t.ab + ' in both groups';
    label(ctx, head, 12, 17, c.text, 'left', w < 420 ? 10 : 12, '700');
  }

  function updateTw() {
    var t = Core.twoWay(tw.counts);
    var names = twNames();
    $('tw-ha').textContent = names.a;
    $('tw-hna').textContent = names.notA;
    $('tw-hb').textContent = names.b;
    $('tw-hnb').textContent = names.notB;
    $('tw-ab').textContent = t.ab;
    $('tw-a-only').textContent = t.aOnly;
    $('tw-b-only').textContent = t.bOnly;
    $('tw-neither').textContent = t.neither;
    $('tw-a').textContent = t.a;
    $('tw-na').textContent = t.notA;
    $('tw-b').textContent = t.b;
    $('tw-nb').textContent = t.notB;
    $('tw-total').textContent = t.total;
    var cells = { 'tw-ab': 0, 'tw-a-only': 1, 'tw-b-only': 2, 'tw-neither': 3 };
    Object.keys(cells).forEach(function (id) {
      $(id).classList.toggle('is-dim', !twKeep(cells[id]));
    });
    $('tw-a').classList.toggle('is-given', tw.given === 'a');
    $('tw-b').classList.toggle('is-given', tw.given === 'b');
    $('tw-pa').textContent = f2(t.pA);
    $('tw-pb').textContent = f2(t.pB);
    $('tw-pab').textContent = f2(t.pAB);
    $('tw-pagb').textContent = t.b ? f2(t.pAgivenB) : '—';
    $('tw-pbga').textContent = t.a ? f2(t.pBgivenA) : '—';
    $('tw-ind').textContent = t.total && t.b && t.a ? (t.independent ? 'Yes' : 'No') : '—';
    var note;
    if (!t.total) note = 'Add some people with the sliders.';
    else if (!t.a || !t.b) note = 'With nobody in one group, a "given" probability has nothing to count.';
    else if (t.independent) note = 'P(' + names.a + ' | ' + names.b + ') equals P(' + names.a + '): knowing B tells you nothing about A. The two are independent.';
    else if (t.gap > 0) note = 'Knowing "' + names.b + '" raises the chance of "' + names.a + '" from ' + f2(t.pA) + ' to ' + f2(t.pAgivenB) + '. And P(A | B) = ' + f2(t.pAgivenB) + ' is not the same as P(B | A) = ' + f2(t.pBgivenA) + ': same top, different bottom.';
    else note = 'Knowing "' + names.b + '" lowers the chance of "' + names.a + '" from ' + f2(t.pA) + ' to ' + f2(t.pAgivenB) + '.';
    $('tw-note').textContent = note;
    drawTw();
  }

  function loadTable(key) {
    tw.key = key;
    tw.counts = Object.assign({}, Core.TABLES[key].counts);
    SLIDERS.forEach(function (s) {
      $(s[1]).value = tw.counts[s[0]];
      $(s[2]).textContent = tw.counts[s[0]];
    });
    setPressed('#tw-presets [data-set]', 'data-set', key);
    updateTw();
  }

  function initTw() {
    twKit = mk('tw-canvas', 'tw-box', drawTw);
    document.querySelectorAll('#tw-presets [data-set]').forEach(function (b) {
      b.addEventListener('click', function () { loadTable(b.dataset.set); });
    });
    document.querySelectorAll('[data-given]').forEach(function (b) {
      b.addEventListener('click', function () {
        tw.given = b.dataset.given;
        setPressed('[data-given]', 'data-given', tw.given);
        updateTw();
      });
    });
    SLIDERS.forEach(function (s) {
      $(s[1]).addEventListener('input', function () {
        tw.counts[s[0]] = Number(this.value);
        $(s[2]).textContent = this.value;
        updateTw();
      });
    });
  }

  /* ── Lab 2: The test that cries wolf ───────────────────────────────── */
  var BT_PRESETS = {
    rare: { prev: 3, sens: 90, spec: 91 },
    flu: { prev: 7, sens: 80, spec: 95 },
    screen: { prev: 0, sens: 99, spec: 99 }
  };
  var btTests = 1;
  var btTouched = false;
  var btKit = null;
  var treeKit = null;
  var btDone = { mostlyFalse: false, trustworthy: false, retest: false };
  var BT_MISSIONS = [
    ['mostlyFalse', 'With sensitivity and specificity both ≥ 90%, make most positives false alarms'],
    ['trustworthy', 'Keep it rare (≤ 2%) but make a positive at least 90% sure'],
    ['retest', 'Turn a "probably not" into "probably sick" by testing again']
  ];

  function btSettings() {
    return {
      prevalence: Core.PREVALENCE_STEPS[Number($('bt-prev').value)] / 100,
      sensitivity: Number($('bt-sens').value) / 100,
      specificity: Number($('bt-spec').value) / 100
    };
  }

  function btScreen() {
    var s = btSettings();
    return Core.screen({ population: 1000, prevalence: s.prevalence, sensitivity: s.sensitivity, specificity: s.specificity });
  }

  function btColors() {
    return [cssVar('--cb-tp', '#dc2626'), cssVar('--cb-fn', '#f59e0b'), cssVar('--cb-fp', '#0ea5e9'), cssVar('--cb-tn', '#cbd5e1')];
  }

  function drawBt() {
    if (!btKit) return;
    var ctx = btKit.ctx;
    var w = btKit.width;
    var h = btKit.height;
    var s = btScreen();
    var onlyPos = $('bt-only-pos').checked;
    ctx.clearRect(0, 0, w, h);
    var order = Core.iconOrder([s.tp, s.fn, s.fp, s.tn]);
    iconArray(ctx, 8, 8, w - 16, h - 16, order, btColors(), function (g) {
      return onlyPos && (g === 1 || g === 3) ? 0.1 : 1;
    }, 'square');
  }

  function drawTree() {
    if (!treeKit) return;
    var c = col();
    var ctx = treeKit.ctx;
    var w = treeKit.width;
    var h = treeKit.height;
    var s = btScreen();
    var st = btSettings();
    var colors = btColors();
    ctx.clearRect(0, 0, w, h);
    var small = w < 560;
    var bw = small ? Math.max(70, Math.min(92, (w - 44) / 3)) : 128;
    var bh = small ? 40 : 46;
    var edge = small ? 4 : 12;
    var xs = [edge, small ? (w - bw) / 2 : w * 0.36 - bw / 2, w - bw - edge];
    var nodes = {
      root: { x: xs[0], y: h / 2 - bh / 2, t: num(s.population) + ' people', sub: '', color: c.text },
      sick: { x: xs[1], y: h * 0.25 - bh / 2, t: num(s.sick) + ' sick', sub: pct(st.prevalence), color: c.text },
      healthy: { x: xs[1], y: h * 0.75 - bh / 2, t: num(s.healthy) + ' healthy', sub: pct(1 - st.prevalence), color: c.text },
      tp: { x: xs[2], y: h * 0.08, t: num(s.tp) + ' positive', sub: 'caught', color: colors[0] },
      fn: { x: xs[2], y: h * 0.08 + bh + 6, t: num(s.fn) + ' negative', sub: 'missed', color: colors[1] },
      fp: { x: xs[2], y: h * 0.92 - bh * 2 - 6, t: num(s.fp) + ' positive', sub: 'false alarm', color: colors[2] },
      tn: { x: xs[2], y: h * 0.92 - bh, t: num(s.tn) + ' negative', sub: 'cleared', color: colors[3] }
    };
    var edges = [['root', 'sick', pct(st.prevalence)], ['root', 'healthy', pct(1 - st.prevalence)],
      ['sick', 'tp', pct(st.sensitivity)], ['sick', 'fn', pct(1 - st.sensitivity)],
      ['healthy', 'fp', pct(1 - st.specificity)], ['healthy', 'tn', pct(st.specificity)]];
    ctx.lineWidth = 1.4;
    edges.forEach(function (e) {
      var a = nodes[e[0]];
      var b = nodes[e[1]];
      var x1 = a.x + bw;
      var y1 = a.y + bh / 2;
      var x2 = b.x;
      var y2 = b.y + bh / 2;
      ctx.strokeStyle = c.textMuted;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (small && e[0] !== 'root') {
        b.sub = e[2] + ' of them';
        return;
      }
      label(ctx, e[2], (x1 + x2) / 2, (y1 + y2) / 2 - 8, c.textMuted, 'center', small ? 9 : 10);
    });
    Object.keys(nodes).forEach(function (k) {
      var n = nodes[k];
      roundRect(ctx, n.x, n.y, bw, bh, 8);
      ctx.fillStyle = c.cardBg || c.panelBg || c.bg || '#fff';
      ctx.fill();
      ctx.lineWidth = k === 'tp' || k === 'fp' ? 2.6 : 1.4;
      ctx.strokeStyle = n.color;
      ctx.stroke();
      label(ctx, n.t, n.x + bw / 2, n.y + bh * 0.36, c.text, 'center', small ? 10 : 12, '700');
      if (n.sub) label(ctx, n.sub, n.x + bw / 2, n.y + bh * 0.72, c.textMuted, 'center', small ? 9 : 10);
    });
  }

  function updateBt() {
    var st = btSettings();
    var s = btScreen();
    $('bt-prevv').textContent = pct(st.prevalence);
    $('bt-sensv').textContent = pct(st.sensitivity);
    $('bt-specv').textContent = pct(st.specificity);
    $('bt-pos').textContent = num(s.positives);
    $('bt-tp').textContent = num(s.tp);
    $('bt-ppv').textContent = pct(s.ppv);
    $('bt-npv').textContent = pct(s.npv);
    $('cb-p-prior').textContent = pct(st.prevalence);
    $('cb-p-post').textContent = pct(s.ppv);
    $('cb-p-tp').textContent = num(s.tp);
    $('cb-p-fp').textContent = num(s.fp);

    var note;
    if (!s.positives) note = 'Nobody tested positive. Make the disease more common or the test less specific.';
    else if (s.fp > s.tp) note = 'Of ' + num(s.positives) + ' positives, only ' + num(s.tp) + ' are sick. The ' + num(s.fp) + ' false alarms come from the huge healthy group: a small error rate times a big crowd beats a big catch rate times a small crowd.';
    else note = 'Of ' + num(s.positives) + ' positives, ' + num(s.tp) + ' are sick, so a positive result is more likely right than wrong here.';
    $('bt-note').textContent = note;

    var steps = [st.prevalence];
    for (var k = 1; k <= btTests; k++) steps.push(Core.repeatPositive(st.prevalence, st.sensitivity, st.specificity, k));
    var ladder = $('bt-ladder');
    ladder.textContent = '';
    steps.forEach(function (p, i) {
      if (i) {
        var arrow = document.createElement('span');
        arrow.className = 'arrow';
        arrow.textContent = '→ test ' + i + ' positive →';
        ladder.appendChild(arrow);
      }
      var box = document.createElement('span');
      box.className = 'step' + (i === steps.length - 1 ? ' is-last' : '');
      box.textContent = (i ? 'P(sick) = ' : 'Before: ') + pct(p, p < 0.01 ? 2 : 1);
      ladder.appendChild(box);
    });

    var now = Core.evaluateMissions(s, {
      prevalence: st.prevalence, sensitivity: st.sensitivity, specificity: st.specificity,
      tests: btTests, afterTests: steps[steps.length - 1]
    });
    if (btTouched) Object.keys(now).forEach(function (key) { if (now[key]) btDone[key] = true; });
    renderMissions();
    drawBt();
    drawTree();
  }

  function renderMissions() {
    var box = $('cb-missions');
    box.textContent = '';
    var count = 0;
    BT_MISSIONS.forEach(function (m) {
      var ok = btDone[m[0]];
      if (ok) count++;
      var chip = document.createElement('div');
      chip.className = 'cb-mission-chip' + (ok ? ' is-done' : '');
      var mark = document.createElement('span');
      mark.className = 'cb-mission-mark';
      mark.textContent = ok ? '✓' : '';
      chip.appendChild(mark);
      chip.appendChild(document.createTextNode(m[1]));
      box.appendChild(chip);
    });
    $('cb-mission-pill').textContent = 'Missions: ' + count + '/' + BT_MISSIONS.length;
  }

  function loadBt(key) {
    var p = BT_PRESETS[key];
    $('bt-prev').value = p.prev;
    $('bt-sens').value = p.sens;
    $('bt-spec').value = p.spec;
    setPressed('#bt-presets [data-set]', 'data-set', key);
    updateBt();
  }

  function initBt() {
    btKit = mk('bt-canvas', 'bt-box', drawBt);
    treeKit = mk('tree-canvas', 'tree-box', drawTree);
    document.querySelectorAll('#bt-presets [data-set]').forEach(function (b) {
      b.addEventListener('click', function () { loadBt(b.dataset.set); });
    });
    ['bt-prev', 'bt-sens', 'bt-spec'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        btTouched = true;
        setPressed('#bt-presets [data-set]', 'data-set', '');
        updateBt();
      });
    });
    $('bt-only-pos').addEventListener('change', drawBt);
    document.querySelectorAll('[data-tests]').forEach(function (b) {
      b.addEventListener('click', function () {
        btTests = Number(b.dataset.tests);
        btTouched = true;
        setPressed('[data-tests]', 'data-tests', btTests);
        updateBt();
      });
    });
  }

  /* ── Lab 3: Fair or loaded? ────────────────────────────────────────── */
  var BIAS = 0.75;
  var coin = { loaded: false, flips: [], revealed: false, right: 0, played: 0 };
  var coinKit = null;

  function newCoin() {
    coin.loaded = Math.random() < 0.5;
    coin.flips = [];
    coin.revealed = false;
    updateCoin();
  }

  function flip(n) {
    if (coin.revealed) newCoin();
    for (var i = 0; i < n; i++) coin.flips.push(Math.random() < (coin.loaded ? BIAS : 0.5) ? 1 : 0);
    updateCoin();
  }

  function coinPath() {
    return Core.coinPath(Number($('coin-prior').value) / 100, BIAS, coin.flips);
  }

  function drawCoin() {
    if (!coinKit) return;
    var c = col();
    var ctx = coinKit.ctx;
    var w = coinKit.width;
    var h = coinKit.height;
    var path = coinPath();
    var L = 44;
    var R = 14;
    var T = 14;
    var B = 30;
    var maxN = Math.max(20, Math.ceil(coin.flips.length / 10) * 10);
    function X(i) { return L + i / maxN * (w - L - R); }
    function Y(p) { return h - B - p * (h - T - B); }
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = c.text;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1;
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) {
      ctx.beginPath();
      ctx.moveTo(L, Y(p));
      ctx.lineTo(w - R, Y(p));
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { label(ctx, Math.round(p * 100) + '%', L - 6, Y(p), c.textMuted, 'right', 10); });
    for (var t = 0; t <= maxN; t += maxN > 40 ? 10 : 5) label(ctx, String(t), X(t), h - B + 12, c.textMuted, 'center', 10);
    label(ctx, 'flips', w - R, h - 6, c.textMuted, 'right', 10);
    label(ctx, 'loaded ↑', L + 6, Y(1) + 10, c.textMuted, 'left', 10);
    label(ctx, 'fair ↓', L + 6, Y(0) - 10, c.textMuted, 'left', 10);
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.textMuted;
    ctx.beginPath();
    ctx.moveTo(L, Y(0.5));
    ctx.lineTo(w - R, Y(0.5));
    ctx.stroke();
    ctx.setLineDash([]);
    var purple = '#7c3aed';
    ctx.strokeStyle = purple;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    path.forEach(function (p, i) { if (i) ctx.lineTo(X(i), Y(p)); else ctx.moveTo(X(i), Y(p)); });
    ctx.stroke();
    path.forEach(function (p, i) {
      ctx.beginPath();
      ctx.arc(X(i), Y(p), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? c.textMuted : (coin.flips[i - 1] ? purple : '#0ea5e9');
      ctx.fill();
    });
    if (coin.revealed) {
      var truth = coin.loaded ? 1 : 0;
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(L, Y(truth));
      ctx.lineTo(w - R, Y(truth));
      ctx.stroke();
      label(ctx, 'It was ' + (coin.loaded ? 'loaded' : 'fair'), w - R - 4, Y(truth) + (truth ? 12 : -12), '#16a34a', 'right', 12, '700');
    }
  }

  function updateCoin() {
    var path = coinPath();
    var p = path[path.length - 1];
    var heads = coin.flips.reduce(function (a, b) { return a + b; }, 0);
    $('coin-priorv').textContent = $('coin-prior').value + '%';
    $('coin-n').textContent = coin.flips.length;
    $('coin-h').textContent = heads;
    $('coin-p').textContent = pct(p);
    $('coin-score').textContent = coin.right + ' / ' + coin.played;
    $('coin-flips').textContent = coin.flips.length
      ? coin.flips.slice(-60).map(function (f) { return f ? 'H' : 'T'; }).join(' ') + (coin.flips.length > 60 ? ' …' : '')
      : 'No flips yet.';
    var note;
    if (coin.revealed) {
      var call = p > 0.5;
      note = 'Your evidence said ' + (call ? 'loaded' : 'fair') + ' (' + pct(p) + ' loaded). It was ' + (coin.loaded ? 'loaded' : 'fair') + '. ' + (call === coin.loaded ? 'Good call.' : 'Unlucky: a short run of flips can point the wrong way. More flips make a mistake less likely.');
    } else if (!coin.flips.length) {
      note = 'Flip to gather evidence. One flip tells you little; watch how the line settles as flips pile up.';
    } else {
      note = 'Each head multiplies the odds of "loaded" by 1.5 (0.75 ÷ 0.5); each tail multiplies them by 0.5 (0.25 ÷ 0.5). Order does not matter, only how many of each.';
    }
    $('coin-note').textContent = note;
    $('coin-reveal').disabled = coin.revealed || !coin.flips.length;
    drawCoin();
  }

  function initCoin() {
    coinKit = mk('coin-canvas', 'coin-box', drawCoin);
    $('coin-prior').addEventListener('input', updateCoin);
    $('coin-flip').addEventListener('click', function () { flip(1); });
    $('coin-flip10').addEventListener('click', function () { flip(10); });
    $('coin-new').addEventListener('click', newCoin);
    $('coin-reveal').addEventListener('click', function () {
      if (coin.revealed || !coin.flips.length) return;
      var path = coinPath();
      coin.revealed = true;
      coin.played++;
      if ((path[path.length - 1] > 0.5) === coin.loaded) coin.right++;
      updateCoin();
    });
    newCoin();
  }

  /* ── Lab 4: Risk headlines ─────────────────────────────────────────── */
  var riskKit = null;
  var riskOrder = (function () {
    var r = Core.rng(2026);
    var a = [];
    for (var i = 0; i < 10000; i++) a.push(i);
    for (var j = a.length - 1; j > 0; j--) {
      var k = Math.floor(r() * (j + 1));
      var t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }());

  function riskNow() {
    return Core.risk(Number($('risk-base').value), Number($('risk-rr').value), 10000);
  }

  function drawRisk() {
    if (!riskKit) return;
    var c = col();
    var ctx = riskKit.ctx;
    var w = riskKit.width;
    var h = riskKit.height;
    var r = riskNow();
    ctx.clearRect(0, 0, w, h);
    var gap = 22;
    var top = 26;
    var stacked = w < 520;
    var side = stacked ? Math.min(w - 20, (h - top * 2 - 10) / 2) : Math.min((w - gap - 20) / 2, h - top - 10);
    var grids = stacked
      ? [[(w - side) / 2, top], [(w - side) / 2, top * 2 + side]]
      : [[(w - side * 2 - gap) / 2, top], [(w - side * 2 - gap) / 2 + side + gap, top]];
    var cell = side / 100;
    var before = Math.round(r.before);
    var after = Math.round(r.after);
    var base = cssVar('--cb-a', '#2563eb');
    var extraCol = '#dc2626';
    var savedCol = '#16a34a';
    [['Without X', before, 0], ['With X', after, 1]].forEach(function (g, gi) {
      var x0 = grids[gi][0];
      var y0 = grids[gi][1];
      ctx.fillStyle = c.text;
      ctx.globalAlpha = 0.07;
      ctx.fillRect(x0, y0, side, side);
      ctx.globalAlpha = 1;
      var extraTxt = gi && after > before ? ' (' + num(after - before) + ' extra, red)' : gi && after < before ? ' (' + num(before - after) + ' fewer, green)' : '';
      label(ctx, g[0] + ': ' + num(g[1]) + ' cases' + extraTxt, x0, y0 - 11, c.text, 'left', 11, '700');
      var n = Math.max(before, after);
      var size = Math.max(cell, 2.2);
      for (var i = 0; i < n; i++) {
        var idx = riskOrder[i];
        var isCase = i < g[1];
        var color;
        if (gi === 0) {
          if (!isCase) continue;
          color = base;
        } else if (i < before) {
          color = isCase ? base : savedCol;
          if (!isCase) { ctx.strokeStyle = savedCol; ctx.lineWidth = 1; ctx.strokeRect(x0 + (idx % 100) * cell, y0 + Math.floor(idx / 100) * cell, size, size); continue; }
        } else {
          if (!isCase) continue;
          color = extraCol;
        }
        ctx.fillStyle = color;
        ctx.fillRect(x0 + (idx % 100) * cell, y0 + Math.floor(idx / 100) * cell, size, size);
      }
    });
  }

  function updateRisk() {
    var rr = Number($('risk-rr').value);
    var r = riskNow();
    $('risk-basev').textContent = $('risk-base').value;
    $('risk-rrv').textContent = rr.toFixed(1) + '×';
    var rel = Math.round(r.relativeChange * 100);
    $('risk-rel').textContent = (rel > 0 ? '+' : rel < 0 ? '−' : '') + Math.abs(rel) + '%';
    $('risk-before').textContent = num(r.before) + ' in 10,000';
    $('risk-after').textContent = num(r.after) + ' in 10,000';
    var extra = r.extraCases;
    $('risk-extra').textContent = (extra < 0 ? '−' : '') + (Math.round(Math.abs(extra) * 10) / 10).toLocaleString('en-US') + ' in 10,000';
    $('risk-nnh').textContent = r.nnh === Infinity ? '—' : num(r.nnh);
    var note;
    if (rr === 1) note = 'A relative risk of 1 means no change at all.';
    else if (rr < 1) note = 'X lowers the risk: ' + num(r.before - r.after) + ' fewer cases per 10,000 (green outlines). Headlines say "cuts risk by ' + Math.abs(rel) + '%".';
    else if (r.extraCases < 10) note = '"' + (rr >= 2 ? rr.toFixed(1) + ' times the risk' : 'Up ' + rel + '%') + '!" sounds alarming, yet only ' + (Math.round(extra * 10) / 10) + ' extra people in 10,000 are affected. You would need to expose about ' + num(r.nnh) + ' people to cause one extra case.';
    else note = 'Here the extra cases (red) are easy to see: ' + num(extra) + ' more in every 10,000. The same relative change matters much more when the starting risk is bigger.';
    $('risk-note').textContent = note;
    drawRisk();
  }

  var CLAIMS = [
    { q: 'Nearly every professional basketball player is tall. So if you are tall, you will probably go pro.', a: 'flip', why: 'P(tall | pro) is high, but P(pro | tall) is tiny: millions of tall people never play professionally.' },
    { q: 'Most people hurt in car crashes were wearing seat belts, so seat belts do not protect you.', a: 'base', why: 'Almost everyone wears a seat belt, so of course most crash victims did. Compare injury rates for belted and unbelted drivers instead.' },
    { q: 'Our fire alarm goes off for burnt toast far more often than for real fires, so the alarm going off right now is probably toast.', a: 'ok', why: 'Right: the alarm going off is evidence, and among alarm events, toast is the common cause.' },
    { q: 'Most lottery winners bought tickets every week, so buying every week makes you likely to win.', a: 'flip', why: 'P(weekly buyer | winner) is high; P(winner | weekly buyer) is still about one in millions.' },
    { q: 'Shark attacks double on summer weekends, so swimming then is very dangerous.', a: 'base', why: 'Doubling a risk of a few in many millions still leaves it tiny. Ask for the absolute numbers.' },
    { q: 'Side effects: 3 in 10,000 with the pill, 1 in 10,000 without. The pill triples a small risk: 2 extra cases per 10,000 people.', a: 'ok', why: 'Right: it gives both the relative change (3 times) and the absolute one (2 in 10,000).' }
  ];
  var CHOICES = [['ok', 'Sound reasoning'], ['flip', 'Flipped the bar'], ['base', 'Forgot the base rate']];

  function initQuiz() {
    var box = $('cb-quiz');
    CLAIMS.forEach(function (cl, n) {
      var row = document.createElement('div');
      row.className = 'cb-claim';
      var p = document.createElement('p');
      p.textContent = (n + 1) + '. ' + cl.q;
      row.appendChild(p);
      var btns = document.createElement('div');
      btns.className = 'cb-btns';
      btns.setAttribute('role', 'group');
      btns.setAttribute('aria-label', 'Sort claim ' + (n + 1));
      var fb = document.createElement('p');
      fb.className = 'cb-claim-fb';
      fb.setAttribute('aria-live', 'polite');
      CHOICES.forEach(function (ch) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cb-btn';
        b.textContent = ch[1];
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          btns.querySelectorAll('button').forEach(function (o) {
            o.setAttribute('aria-pressed', 'false');
            o.classList.remove('is-right', 'is-wrong');
          });
          var ok = ch[0] === cl.a;
          b.setAttribute('aria-pressed', 'true');
          b.classList.add(ok ? 'is-right' : 'is-wrong');
          fb.textContent = (ok ? '✔ ' : 'Not quite. ') + cl.why;
        });
        btns.appendChild(b);
      });
      row.appendChild(btns);
      row.appendChild(fb);
      box.appendChild(row);
    });
  }

  function initRisk() {
    riskKit = mk('risk-canvas', 'risk-box', drawRisk);
    ['risk-base', 'risk-rr'].forEach(function (id) { $(id).addEventListener('input', updateRisk); });
    initQuiz();
    updateRisk();
  }

  /* ── Practice ──────────────────────────────────────────────────────── */
  function initPractice() {
    document.querySelectorAll('.cb-practice-item').forEach(function (item) {
      var input = item.querySelector('input');
      var fb = item.querySelector('.fb');
      function check() {
        var v = parseFloat(String(input.value).replace('−', '-').replace(/[,%]/g, ''));
        if (isNaN(v)) {
          fb.textContent = 'Enter a number.';
          fb.className = 'fb no';
          return;
        }
        var tol = item.dataset.tol ? parseFloat(item.dataset.tol) : 0.005;
        var ok = Math.abs(v - parseFloat(item.dataset.answer)) <= tol;
        fb.textContent = ok ? '✔ Correct.' : 'Not yet. Hint: ' + item.dataset.hint;
        fb.className = 'fb ' + (ok ? 'ok' : 'no');
      }
      item.querySelector('button').addEventListener('click', check);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
    });
  }

  initTw();
  loadTable('clubs');
  initBt();
  loadBt('rare');
  initCoin();
  initRisk();
  initPractice();

  SimKit.theme.onChange(function () {
    drawTw();
    drawBt();
    drawTree();
    drawCoin();
    drawRisk();
  });
})();
