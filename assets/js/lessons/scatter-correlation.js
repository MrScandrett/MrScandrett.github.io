/* Scatter Plots, Correlation & Regression — page UI. Maths lives in
   scatter-correlation-core.js (ScatterCorrelationCore). */
(function () {
  'use strict';

  var Core = window.ScatterCorrelationCore;
  if (!Core || !window.SimKit) return;

  var TAU = Math.PI * 2;
  var BLUE = '#2563eb';
  var ORANGE = '#ea580c';
  var GREEN = '#16a34a';
  var RED = '#dc2626';
  var PURPLE = '#7c3aed';
  var f2 = Core.f2;

  function $(id) { return document.getElementById(id); }
  function col() { return SimKit.theme.colors(); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function signed(v) { return f2(v).replace('-', '−'); }

  function mk(id, boxId, draw) {
    return SimKit.canvas2d($(id), { box: $(boxId), onResize: function () { draw(); } });
  }

  function line(ctx, x1, y1, x2, y2, color, w, dash) {
    ctx.beginPath();
    ctx.setLineDash(dash || []);
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function dot(ctx, x, y, r, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  function label(ctx, t, x, y, color, align, size, base) {
    ctx.fillStyle = color;
    ctx.font = '600 ' + (size || 11) + "px 'IBM Plex Mono', monospace";
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'middle';
    ctx.fillText(t, x, y);
  }

  function niceStep(span) {
    var raw = span / 6;
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var n = raw / p;
    return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
  }

  /* A plotting frame: data ranges → pixels, plus gridlines, ticks and titles. */
  function frame(w, h, xr, yr, opts) {
    opts = opts || {};
    var L = opts.L || 48;
    var R = opts.R || 14;
    var T = opts.T || 12;
    var B = opts.B || 40;
    var f = {
      L: L, R: R, T: T, B: B, w: w, h: h, xr: xr, yr: yr,
      X: function (v) { return L + (v - xr[0]) / (xr[1] - xr[0]) * (w - L - R); },
      Y: function (v) { return h - B - (v - yr[0]) / (yr[1] - yr[0]) * (h - T - B); },
      ix: function (px) { return xr[0] + (px - L) / (w - L - R) * (xr[1] - xr[0]); },
      iy: function (py) { return yr[0] + (h - B - py) / (h - T - B) * (yr[1] - yr[0]); }
    };
    return f;
  }

  function axes(ctx, f, xTitle, yTitle, c) {
    var xs = niceStep(f.xr[1] - f.xr[0]);
    var ys = niceStep(f.yr[1] - f.yr[0]);
    ctx.save();
    ctx.globalAlpha = 0.16;
    for (var gx = Math.ceil(f.xr[0] / xs) * xs; gx <= f.xr[1] + 1e-9; gx += xs) line(ctx, f.X(gx), f.T, f.X(gx), f.h - f.B, c.text, 1);
    for (var gy = Math.ceil(f.yr[0] / ys) * ys; gy <= f.yr[1] + 1e-9; gy += ys) line(ctx, f.L, f.Y(gy), f.w - f.R, f.Y(gy), c.text, 1);
    ctx.restore();
    var x0 = f.xr[0] <= 0 && f.xr[1] >= 0 ? f.X(0) : f.L;
    var y0 = f.yr[0] <= 0 && f.yr[1] >= 0 ? f.Y(0) : f.h - f.B;
    line(ctx, f.L, y0, f.w - f.R, y0, c.text, 1.4);
    line(ctx, x0, f.T, x0, f.h - f.B, c.text, 1.4);
    for (gx = Math.ceil(f.xr[0] / xs) * xs; gx <= f.xr[1] + 1e-9; gx += xs) {
      label(ctx, fmtTick(gx), f.X(gx), f.h - f.B + 12, c.textMuted, 'center', 10);
    }
    for (gy = Math.ceil(f.yr[0] / ys) * ys; gy <= f.yr[1] + 1e-9; gy += ys) {
      label(ctx, fmtTick(gy), f.L - 6, f.Y(gy), c.textMuted, 'right', 10);
    }
    label(ctx, xTitle, (f.L + f.w - f.R) / 2, f.h - 8, c.text, 'center', 11);
    ctx.save();
    ctx.translate(12, (f.T + f.h - f.B) / 2);
    ctx.rotate(-Math.PI / 2);
    label(ctx, yTitle, 0, 0, c.text, 'center', 11);
    ctx.restore();
  }

  function fmtTick(v) {
    var r = Math.round(v * 100) / 100;
    return String(r).replace('-', '−');
  }

  function fitLine(ctx, f, m, b, color, w, dash) {
    var xa = f.xr[0];
    var xb = f.xr[1];
    ctx.save();
    ctx.beginPath();
    ctx.rect(f.L, f.T, f.w - f.L - f.R, f.h - f.T - f.B);
    ctx.clip();
    line(ctx, f.X(xa), f.Y(m * xa + b), f.X(xb), f.Y(m * xb + b), color, w, dash);
    ctx.restore();
  }

  /* ── Lab 1: Plot & Fit ─────────────────────────────────────────────── */
  var preset = 'study';
  var pts = [];
  var mine = [[2, 3], [8, 7]];
  var fitKit = null;
  var fitFrame = null;
  var drag = null;
  var hover = -1;
  var done = { strongPos: false, strongNeg: false, noCorr: false, eyeFit: false };
  var MISSIONS = [
    ['strongPos', 'Make r ≥ 0.9 (strong positive)'],
    ['strongNeg', 'Make r ≤ −0.9 (strong negative)'],
    ['noCorr', 'Six or more points with r near 0'],
    ['eyeFit', 'Fit your own line within 10% of the best']
  ];

  function loadPreset(key) {
    preset = key;
    pts = Core.PRESETS[key].points.map(function (p) { return p.slice(); });
    var s = Core.stats(pts);
    mine = [[1.5, clamp(s.my - 1.5, 0.3, 9.7)], [8.5, clamp(s.my + 1.5, 0.3, 9.7)]];
    document.querySelectorAll('#fit-presets [data-set]').forEach(function (b) {
      b.classList.toggle('primary', b.dataset.set === key);
    });
    updateFit();
  }

  function myLine() {
    if (!$('fit-mine').checked) return null;
    return Core.lineThrough(mine[0], mine[1]);
  }

  function drawFit() {
    if (!fitKit) return;
    var c = col();
    var ctx = fitKit.ctx;
    var w = fitKit.width;
    var h = fitKit.height;
    var f = frame(w, h, [0, 10], [0, 10], { L: 46, B: 38 });
    fitFrame = f;
    var labels = preset ? Core.PRESETS[preset] : { x: 'x', y: 'y' };
    var s = Core.stats(pts);
    ctx.clearRect(0, 0, w, h);
    axes(ctx, f, labels.x, labels.y, c);

    var showLine = $('fit-show-line').checked;
    var mineLine = myLine();
    var useLine = showLine && s.valid ? s : (mineLine || null);

    if (useLine && $('fit-show-sq').checked) {
      pts.forEach(function (p) {
        var e = p[1] - Core.predict(useLine.m, useLine.b, p[0]);
        var side = Math.abs(f.Y(0) - f.Y(Math.abs(e)));
        var top = Math.min(f.Y(p[1]), f.Y(p[1] - e));
        var left = p[0] > 5 ? f.X(p[0]) - side : f.X(p[0]);
        ctx.fillStyle = e >= 0 ? 'rgba(22,163,74,0.16)' : 'rgba(220,38,38,0.16)';
        ctx.fillRect(left, top, side, side);
      });
    }
    if (useLine && $('fit-show-res').checked) {
      pts.forEach(function (p) {
        var yh = Core.predict(useLine.m, useLine.b, p[0]);
        line(ctx, f.X(p[0]), f.Y(p[1]), f.X(p[0]), f.Y(yh), p[1] >= yh ? GREEN : RED, 2);
      });
    }
    if (showLine && s.valid) {
      fitLine(ctx, f, s.m, s.b, BLUE, 2.6);
      var cx = f.X(s.mx);
      var cy = f.Y(s.my);
      line(ctx, cx - 6, cy, cx + 6, cy, BLUE, 2);
      line(ctx, cx, cy - 6, cx, cy + 6, BLUE, 2);
      label(ctx, '(x̄, ȳ)', cx + 8, cy - 10, BLUE, 'left', 10);
    }
    if (mineLine) {
      fitLine(ctx, f, mineLine.m, mineLine.b, ORANGE, 2.4, [8, 5]);
      mine.forEach(function (q) { dot(ctx, f.X(q[0]), f.Y(q[1]), 8, 'rgba(234,88,12,0.25)', ORANGE); });
    }
    var kbIdx = $('fit-keyboard').checked ? Number($('fit-idx').value) - 1 : -1;
    pts.forEach(function (p, i) {
      var active = (drag && drag.kind === 'pt' && drag.i === i) || hover === i || kbIdx === i;
      dot(ctx, f.X(p[0]), f.Y(p[1]), active ? 7.5 : 6, BLUE, active ? c.text : 'rgba(255,255,255,0.85)');
    });
    if (!pts.length) label(ctx, 'Click anywhere to add points', w / 2, h / 2, c.textMuted, 'center', 13);
  }

  function updateFit() {
    var s = Core.stats(pts);
    var ml = myLine();
    $('fit-n').textContent = String(s.n);
    $('fit-r').textContent = s.n >= 2 ? signed(s.r) : '—';
    $('fit-r2').textContent = s.n >= 2 ? f2(s.r2) : '—';
    $('fit-eq').textContent = s.valid ? Core.equation(s.m, s.b) : '—';
    $('fit-sse').textContent = s.valid ? f2(s.sse) : '—';
    $('fit-mine-sse').textContent = ml && s.n ? f2(Core.sseForLine(pts, ml.m, ml.b)) : '—';
    $('sc-p-r').textContent = s.n >= 2 ? signed(s.r) : '—';
    $('sc-p-r2').textContent = s.n >= 2 ? f2(s.r2) : '—';
    $('sc-p-m').textContent = s.valid ? signed(s.m) : '—';
    $('sc-p-n').textContent = String(s.n);

    var note = '';
    if (s.n < 2) note = 'Add at least two points.';
    else if (!s.valid) note = 'All the points share one x value, so no line can be fitted.';
    else {
      note = 'r = ' + signed(s.r) + ': ' + Core.describeR(s.r) + '. ';
      if (preset === 'curve') note += 'But look: the dots follow a perfect arc. r only measures straight-line patterns.';
      else if (preset === 'outlier' && s.r < 0.5) note += 'One point at the bottom right drags the whole line down. Drag it up and watch r jump.';
      else if (preset === 'outlier') note += 'With that one point moved, the line follows the other nine. Before deleting an outlier, ask: is it a mistake, or real news?';
      else note += 'The line explains ' + Math.round(s.r2 * 100) + '% of the variation in y.';
      if (ml) {
        var ratio = Core.sseForLine(pts, ml.m, ml.b) / Math.max(1e-9, s.sse);
        note += ' Your line\'s squared error is ' + (s.sse < 1e-9 ? '—' : f2(ratio) + '× the best') + '.';
      }
    }
    $('fit-note').textContent = note;

    var px = parseFloat($('fit-px').value);
    if (s.valid && isFinite(px)) {
      var xs = pts.map(function (p) { return p[0]; });
      var lo = Math.min.apply(null, xs);
      var hi = Math.max.apply(null, xs);
      var outside = px < lo || px > hi;
      $('fit-pred').textContent = 'ŷ = ' + signed(Core.predict(s.m, s.b, px)) +
        (outside ? '  ⚠ outside the data (' + f2(lo) + ' to ' + f2(hi) + '): extrapolating' : '');
    } else {
      $('fit-pred').textContent = '';
    }

    var now = Core.evaluateMissions(pts, ml);
    Object.keys(now).forEach(function (k) { if (now[k]) done[k] = true; });
    renderMissions();
    syncKb();
    drawFit();
  }

  function renderMissions() {
    var box = $('sc-missions');
    var count = 0;
    box.innerHTML = '';
    MISSIONS.forEach(function (m) {
      var ok = done[m[0]];
      if (ok) count++;
      var chip = document.createElement('div');
      chip.className = 'sc-mission-chip' + (ok ? ' is-done' : '');
      var mark = document.createElement('span');
      mark.className = 'sc-mission-mark';
      mark.textContent = ok ? '✓' : '';
      chip.appendChild(mark);
      chip.appendChild(document.createTextNode(m[1]));
      box.appendChild(chip);
    });
    $('sc-mission-pill').textContent = 'Missions: ' + count + '/' + MISSIONS.length;
  }

  function pointerData(e) {
    var rect = $('fit-canvas').getBoundingClientRect();
    var px = e.clientX - rect.left;
    var py = e.clientY - rect.top;
    return { px: px, py: py, x: clamp(fitFrame.ix(px), 0, 10), y: clamp(fitFrame.iy(py), 0, 10) };
  }

  function hit(px, py) {
    var f = fitFrame;
    if ($('fit-mine').checked) {
      for (var k = 0; k < 2; k++) {
        if (Math.hypot(f.X(mine[k][0]) - px, f.Y(mine[k][1]) - py) < 13) return { kind: 'handle', i: k };
      }
    }
    var best = -1;
    var bestD = 12;
    pts.forEach(function (p, i) {
      var d = Math.hypot(f.X(p[0]) - px, f.Y(p[1]) - py);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best >= 0 ? { kind: 'pt', i: best } : null;
  }

  function round1(v) { return Math.round(v * 10) / 10; }

  function initFit() {
    var cv = $('fit-canvas');
    fitKit = mk('fit-canvas', 'fit-box', drawFit);
    cv.addEventListener('pointerdown', function (e) {
      if (!fitFrame) return;
      var d = pointerData(e);
      var h = hit(d.px, d.py);
      if (!h) {
        if (d.px < fitFrame.L || d.py > fitFrame.h - fitFrame.B) return;
        if (pts.length >= 40) return;
        pts.push([round1(d.x), round1(d.y)]);
        h = { kind: 'pt', i: pts.length - 1 };
      }
      drag = h;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      updateFit();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!fitFrame) return;
      var d = pointerData(e);
      if (!drag) {
        var h = hit(d.px, d.py);
        var nh = h && h.kind === 'pt' ? h.i : -1;
        cv.style.cursor = h ? 'grab' : 'crosshair';
        if (nh !== hover) { hover = nh; drawFit(); }
        return;
      }
      if (drag.kind === 'pt') pts[drag.i] = [round1(d.x), round1(d.y)];
      else mine[drag.i] = [d.x, d.y];
      updateFit();
    });
    function stop() { if (drag) { drag = null; updateFit(); } }
    cv.addEventListener('pointerup', stop);
    cv.addEventListener('pointercancel', stop);
    cv.addEventListener('pointerleave', function () { if (hover !== -1) { hover = -1; drawFit(); } });
    cv.addEventListener('dblclick', function (e) {
      var d = pointerData(e);
      var h = hit(d.px, d.py);
      if (h && h.kind === 'pt') {
        pts.splice(h.i, 1);
        hover = -1;
        updateFit();
      }
    });

    document.querySelectorAll('#fit-presets [data-set]').forEach(function (b) {
      b.addEventListener('click', function () { loadPreset(b.dataset.set); });
    });
    $('fit-clear').addEventListener('click', function () {
      pts = [];
      document.querySelectorAll('#fit-presets [data-set]').forEach(function (b) { b.classList.remove('primary'); });
      preset = null;
      updateFit();
    });
    ['fit-show-line', 'fit-show-res', 'fit-show-sq', 'fit-mine'].forEach(function (id) {
      $(id).addEventListener('change', updateFit);
    });
    $('fit-px').addEventListener('input', updateFit);
    $('fit-keyboard').addEventListener('change', function () {
      $('fit-kb').hidden = !this.checked;
      updateFit();
    });
    $('fit-idx').addEventListener('input', function () { syncKb(); drawFit(); });
    ['fit-kx', 'fit-ky'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        var i = Number($('fit-idx').value) - 1;
        if (!pts[i]) return;
        pts[i] = [Number($('fit-kx').value), Number($('fit-ky').value)];
        updateFit();
      });
    });
  }

  function syncKb() {
    var idx = $('fit-idx');
    idx.max = String(Math.max(1, pts.length));
    if (Number(idx.value) > pts.length) idx.value = String(Math.max(1, pts.length));
    var i = Number(idx.value) - 1;
    $('fit-idxv').textContent = idx.value;
    if (pts[i]) {
      $('fit-kx').value = String(pts[i][0]);
      $('fit-ky').value = String(pts[i][1]);
      $('fit-kxv').textContent = f2(pts[i][0]);
      $('fit-kyv').textContent = f2(pts[i][1]);
    }
  }

  /* ── Lab 2: Guess the correlation ──────────────────────────────────── */
  var guessKit = null;
  var gBase = Math.floor(Math.random() * 100000) + 1;
  var gRound = 1;
  var gScore = 0;
  var gMisses = [];
  var gData = null;
  var gRevealed = false;

  function newGuess() {
    gData = Core.guessRound(gBase + gRound);
    gRevealed = false;
    $('guess-reveal').disabled = false;
    $('guess-out').textContent = '';
    $('guess-round').textContent = String(gRound);
    drawGuess();
  }

  function drawGuess() {
    if (!guessKit || !gData) return;
    var c = col();
    var ctx = guessKit.ctx;
    var w = guessKit.width;
    var h = guessKit.height;
    var f = frame(w, h, [0, 10], [0, 10], { L: 30, B: 28 });
    ctx.clearRect(0, 0, w, h);
    axes(ctx, f, 'x', 'y', c);
    gData.points.forEach(function (p) { dot(ctx, f.X(p[0]), f.Y(p[1]), 5, PURPLE, 'rgba(255,255,255,0.8)'); });
    if (gRevealed) {
      var s = Core.stats(gData.points);
      fitLine(ctx, f, s.m, s.b, ORANGE, 2.4);
      label(ctx, 'r = ' + signed(s.r), w - 18, 22, ORANGE, 'right', 13);
    }
  }

  function initGuess() {
    guessKit = mk('guess-canvas', 'guess-box', drawGuess);
    $('guess-r').addEventListener('input', function () { $('guess-rv').textContent = signed(Number(this.value)); });
    $('guess-reveal').addEventListener('click', function () {
      if (gRevealed || !gData) return;
      gRevealed = true;
      this.disabled = true;
      var g = Number($('guess-r').value);
      var pts3 = Core.guessScore(g, gData.r);
      gScore += pts3;
      gMisses.push(Math.abs(g - gData.r));
      $('guess-score').textContent = String(gScore);
      $('guess-avg').textContent = f2(Core.mean(gMisses));
      $('guess-out').textContent = 'Actual r = ' + signed(gData.r) + ' (' + Core.describeR(gData.r) + '). You guessed ' + signed(g) +
        ': off by ' + f2(Math.abs(g - gData.r)) + ', +' + pts3 + (pts3 === 1 ? ' point.' : ' points.');
      drawGuess();
    });
    $('guess-next').addEventListener('click', function () {
      gRound++;
      newGuess();
    });
    newGuess();
  }

  /* ── Lab 3: Correlation is not causation ───────────────────────────── */
  var weeks = Core.confounderWeeks();
  var heat = Core.controlForHeat(weeks);
  var causeKit = null;
  var causeMode = 'raw';
  var tMin = Math.min.apply(null, weeks.map(function (w) { return w.tempC; }));
  var tMax = Math.max.apply(null, weeks.map(function (w) { return w.tempC; }));

  function tempColor(t) {
    var u = clamp((t - tMin) / (tMax - tMin), 0, 1);
    var r = Math.round(37 + u * (220 - 37));
    var g = Math.round(99 + u * (38 - 99));
    var b = Math.round(235 + u * (38 - 235));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function drawCause() {
    if (!causeKit) return;
    var c = col();
    var ctx = causeKit.ctx;
    var w = causeKit.width;
    var h = causeKit.height;
    ctx.clearRect(0, 0, w, h);
    var f;
    var pts3;
    if (causeMode === 'control') {
      pts3 = heat.points;
      var ax = Math.ceil(Math.max.apply(null, pts3.map(function (p) { return Math.abs(p[0]); })) / 10) * 10;
      var ay = Math.ceil(Math.max.apply(null, pts3.map(function (p) { return Math.abs(p[1]); })));
      f = frame(w, h, [-ax, ax], [-ay, ay], { L: 50 });
      axes(ctx, f, 'Ice cream above (+) or below (−) what the heat predicts', 'Rescues above or below', c);
    } else {
      pts3 = Core.weeksToPoints(weeks);
      f = frame(w, h, [0, 300], [0, 12], { L: 50 });
      axes(ctx, f, 'Tubs of ice cream sold that week', 'Lifeguard rescues', c);
    }
    var s = Core.stats(pts3);
    fitLine(ctx, f, s.m, s.b, ORANGE, 2.2, causeMode === 'control' ? [6, 5] : null);
    pts3.forEach(function (p, i) {
      var fill = causeMode === 'raw' ? ORANGE : tempColor(weeks[i].tempC);
      dot(ctx, f.X(p[0]), f.Y(p[1]), 5.5, fill, 'rgba(255,255,255,0.85)');
    });
    if (causeMode !== 'raw') {
      var gw = 120;
      var gx = f.L + 12;
      var gy = f.T + 8;
      var grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
      grad.addColorStop(0, tempColor(tMin));
      grad.addColorStop(1, tempColor(tMax));
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, gw, 9);
      label(ctx, Math.round(tMin) + '°C', gx, gy + 20, c.textMuted, 'left', 10);
      label(ctx, Math.round(tMax) + '°C', gx + gw, gy + 20, c.textMuted, 'right', 10);
    }
    label(ctx, 'r = ' + signed(s.r), w - f.R - 4, f.T + 12, ORANGE, 'right', 13);
  }

  function setCauseMode(mode) {
    causeMode = mode;
    [['raw', 'cause-raw'], ['color', 'cause-color'], ['control', 'cause-control']].forEach(function (p) {
      var on = p[0] === mode;
      $(p[1]).classList.toggle('primary', on);
      $(p[1]).setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var notes = {
      raw: 'Strong positive correlation. Weeks with more ice cream sold also had more rescues.',
      color: 'Blue dots are cool weeks, red dots are hot weeks. Hot weeks sit at the top right: heat brings out both ice cream eaters and swimmers.',
      control: 'Here each week shows only what the temperature could not explain. With heat taken away, the link is gone: r ≈ ' + f2(heat.r) + '. Heat was the hidden third variable.'
    };
    $('cause-note').textContent = notes[mode];
    drawCause();
  }

  var CLAIMS = [
    { q: 'Weeks with more ice cream sales have more lifeguard rescues, so ice cream causes rescues.', a: 'third', why: 'Hot weather drives both: more people buy ice cream and more people swim.' },
    { q: 'Patients in hospitals are sicker than people at home, so hospitals make people sick.', a: 'reverse', why: 'Being sick is why people go to hospital. The arrow runs the other way.' },
    { q: 'Children with bigger feet are better readers.', a: 'third', why: 'Age: older children have bigger feet and have had more years of reading practice.' },
    { q: 'Suppose smartphone sales and avocado sales both rose every year from 2010 to 2020.', a: 'chance', why: 'Two things that both grow over time will correlate. The shared trend is time, not a link between them.' },
    { q: 'In a fair experiment, plants given more water (and nothing else changed) grew taller.', a: 'cause', why: 'Only water was changed, with everything else held the same. That is how an experiment can show cause.' },
    { q: 'The more firefighters at a fire, the more damage the fire does.', a: 'third', why: 'Bigger fires cause both more damage and more firefighters being sent.' }
  ];
  var CHOICES = [['cause', 'A causes B'], ['reverse', 'B causes A'], ['third', 'Third variable'], ['chance', 'Coincidence / trend']];

  function initQuiz() {
    var box = $('cause-quiz');
    CLAIMS.forEach(function (cl, n) {
      var card = document.createElement('div');
      card.className = 'sc-claim';
      var p = document.createElement('p');
      p.textContent = (n + 1) + '. ' + cl.q;
      var row = document.createElement('div');
      row.className = 'sc-btns';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Explanation for claim ' + (n + 1));
      var fb = document.createElement('p');
      fb.className = 'sc-claim-fb';
      fb.setAttribute('aria-live', 'polite');
      CHOICES.forEach(function (ch) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'sc-btn';
        b.textContent = ch[1];
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          row.querySelectorAll('button').forEach(function (o) {
            o.setAttribute('aria-pressed', 'false');
            o.classList.remove('is-right', 'is-wrong');
          });
          var ok = ch[0] === cl.a;
          b.setAttribute('aria-pressed', 'true');
          b.classList.add(ok ? 'is-right' : 'is-wrong');
          fb.textContent = (ok ? '✔ Yes. ' : 'Not quite. ') + cl.why;
        });
        row.appendChild(b);
      });
      card.appendChild(p);
      card.appendChild(row);
      card.appendChild(fb);
      box.appendChild(card);
    });
  }

  function initCause() {
    causeKit = mk('cause-canvas', 'cause-box', drawCause);
    var raw = Core.stats(Core.weeksToPoints(weeks)).r;
    $('cause-r-raw').textContent = 'r = ' + signed(raw);
    $('cause-r-ice').textContent = 'r = ' + signed(heat.iceVsTemp);
    $('cause-r-res').textContent = 'r = ' + signed(heat.rescuesVsTemp);
    $('cause-r-ctl').textContent = 'r = ' + signed(heat.r);
    $('cause-raw').addEventListener('click', function () { setCauseMode('raw'); });
    $('cause-color').addEventListener('click', function () { setCauseMode('color'); });
    $('cause-control').addEventListener('click', function () { setCauseMode('control'); });
    setCauseMode('raw');
    initQuiz();
  }

  /* ── Lab 4: Charts that mislead ────────────────────────────────────── */
  var axisKit = null;
  var extraKit = null;

  function drawAxis() {
    if (!axisKit) return;
    var c = col();
    var ctx = axisKit.ctx;
    var w = axisKit.width;
    var h = axisKit.height;
    var start = Number($('axis-start').value);
    var f = frame(w, h, [0, 1], [start, 55], { L: 46, B: 30, T: 16 });
    ctx.clearRect(0, 0, w, h);
    var ys = niceStep(55 - start);
    ctx.save();
    ctx.globalAlpha = 0.16;
    for (var gy = Math.ceil(start / ys) * ys; gy <= 55; gy += ys) line(ctx, f.L, f.Y(gy), w - f.R, f.Y(gy), c.text, 1);
    ctx.restore();
    for (gy = Math.ceil(start / ys) * ys; gy <= 55; gy += ys) label(ctx, fmtTick(gy) + '%', f.L - 6, f.Y(gy), c.textMuted, 'right', 10);
    line(ctx, f.L, f.Y(start), w - f.R, f.Y(start), c.text, 1.4);
    line(ctx, f.L, f.T, f.L, f.Y(start), c.text, 1.4);
    if (start > 0) {
      // Zig-zag: the conventional mark that an axis has been cut.
      ctx.beginPath();
      ctx.strokeStyle = RED;
      ctx.lineWidth = 2;
      var zy = f.Y(start) - 8;
      ctx.moveTo(f.L - 6, zy + 4);
      ctx.lineTo(f.L - 2, zy - 2);
      ctx.lineTo(f.L + 2, zy + 4);
      ctx.lineTo(f.L + 6, zy - 2);
      ctx.stroke();
    }
    var bars = [['Brand A', 52, BLUE], ['Brand B', 48, ORANGE]];
    var slot = (w - f.L - f.R) / 2;
    bars.forEach(function (b, i) {
      var bx = f.L + slot * i + slot * 0.2;
      var bw = slot * 0.6;
      ctx.fillStyle = b[2];
      ctx.fillRect(bx, f.Y(b[1]), bw, f.Y(start) - f.Y(b[1]));
      label(ctx, b[1] + '%', bx + bw / 2, f.Y(b[1]) - 9, c.text, 'center', 12);
      label(ctx, b[0], bx + bw / 2, h - 12, c.text, 'center', 11);
    });
  }

  function updateAxis() {
    var start = Number($('axis-start').value);
    var ex = Core.axisExaggeration(48, 52, start);
    $('axis-startv').textContent = start + '%';
    $('axis-real').textContent = f2(ex.realRatio) + '× B';
    $('axis-drawn').textContent = f2(ex.drawnRatio) + '× B';
    $('axis-note').textContent = start === 0
      ? 'Bars that start at zero: the picture matches the numbers.'
      : 'A is only 4 points ahead, but its bar looks ' + f2(ex.drawnRatio) + ' times as tall. Always check where the axis starts.';
    drawAxis();
  }

  function drawExtra() {
    if (!extraKit) return;
    var c = col();
    var ctx = extraKit.ctx;
    var w = extraKit.width;
    var h = extraKit.height;
    var age = Number($('extra-age').value);
    var ex = Core.extrapolation(age);
    var f = frame(w, h, [0, 40], [0, 340], { L: 50 });
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(22,163,74,0.10)';
    ctx.fillRect(f.X(ex.lo), f.T, f.X(ex.hi) - f.X(ex.lo), f.h - f.T - f.B);
    ctx.fillStyle = 'rgba(128,128,128,0.14)';
    ctx.fillRect(f.X(18), f.Y(190), f.X(40) - f.X(18), f.Y(150) - f.Y(190));
    axes(ctx, f, 'Age (years)', 'Height (cm)', c);
    label(ctx, 'data', (f.X(ex.lo) + f.X(ex.hi)) / 2, f.T + 10, GREEN, 'center', 10);
    label(ctx, 'real adults: 150–190 cm', f.X(39), f.Y(190) - 9, c.textMuted, 'right', 10);
    fitLine(ctx, f, ex.m, ex.b, RED, 2, [7, 5]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(f.X(ex.lo), 0, f.X(ex.hi) - f.X(ex.lo), h);
    ctx.clip();
    fitLine(ctx, f, ex.m, ex.b, BLUE, 2.6);
    ctx.restore();
    Core.CHILD_HEIGHTS.forEach(function (p) { dot(ctx, f.X(p[0]), f.Y(p[1]), 5, GREEN, 'rgba(255,255,255,0.85)'); });
    var py = clamp(ex.heightCm, 0, 340);
    line(ctx, f.X(age), f.Y(0), f.X(age), f.Y(py), ex.inside ? BLUE : RED, 1.2, [3, 4]);
    dot(ctx, f.X(age), f.Y(py), 7, ex.inside ? BLUE : RED, c.text);
  }

  function updateExtra() {
    var age = Number($('extra-age').value);
    var ex = Core.extrapolation(age);
    var totalIn = ex.heightCm / 2.54;
    var ft = Math.floor(totalIn / 12);
    var inch = Math.round(totalIn - ft * 12);
    if (inch === 12) { ft++; inch = 0; }
    $('extra-agev').textContent = String(age);
    $('extra-out').textContent = 'Line predicts ' + Math.round(ex.heightCm) + ' cm (' + ft + ' ft ' + inch + ' in)' +
      (ex.inside ? '' : '  ⚠ outside ages ' + ex.lo + '–' + ex.hi + ': extrapolation');
    drawExtra();
  }

  function initMislead() {
    axisKit = mk('axis-canvas', 'axis-box', drawAxis);
    extraKit = mk('extra-canvas', 'extra-box', drawExtra);
    $('axis-start').addEventListener('input', updateAxis);
    $('extra-age').addEventListener('input', updateExtra);
    updateAxis();
    updateExtra();
  }

  /* ── Practice ──────────────────────────────────────────────────────── */
  function initPractice() {
    document.querySelectorAll('.sc-practice-item').forEach(function (item) {
      var input = item.querySelector('input');
      var fb = item.querySelector('.fb');
      function check() {
        var v = parseFloat(String(input.value).replace('−', '-'));
        if (isNaN(v)) {
          fb.textContent = 'Enter a number.';
          fb.className = 'fb no';
          return;
        }
        var ok = Math.abs(v - parseFloat(item.dataset.answer)) <= 0.05;
        fb.textContent = ok ? '✔ Correct.' : 'Not yet. Hint: ' + item.dataset.hint;
        fb.className = 'fb ' + (ok ? 'ok' : 'no');
      }
      item.querySelector('button').addEventListener('click', check);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
    });
  }

  initFit();
  loadPreset('study');
  initGuess();
  initCause();
  initMislead();
  initPractice();

  SimKit.theme.onChange(function () {
    drawFit();
    drawGuess();
    drawCause();
    drawAxis();
    drawExtra();
  });
})();
