/* Growing Neural Cellular Automata lesson: multi-organism lab UI around growing-nca-core.js.
 * lessons/computer-science/artificial-intelligence/growing-neural-cellular-automata.html
 */
(function () {
  'use strict';

  var root = document.querySelector('[data-gnca]');
  if (!root || !window.GrowingNCA) return;
  var G = window.GrowingNCA;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('gnca-canvas');
  var overlay = $('gnca-overlay');
  var sparkCanvas = $('gnca-spark');
  var gradCanvas = $('gnca-grad');
  var ctx = canvas.getContext('2d');
  var octx = overlay ? overlay.getContext('2d') : null;
  var status = $('gnca-status');
  var N = 72;
  var image = ctx.createImageData(N, N);

  var defaultWeightsAttr = root.getAttribute('data-weights') || '../../../assets/data/nca/lizard-regenerating.json';
  var baseDir = defaultWeightsAttr.replace(/[^/]+$/, '');

  var MODELS = {
    'lizard-regenerating':    { file: 'lizard-regenerating.json',    label: 'Regenerating Lizard',    organism: 'lizard',    regime: 'regenerating' },
    'lizard-growing':         { file: 'lizard-growing.json',         label: 'Growing Lizard (Exp 1)', organism: 'lizard',    regime: 'growing' },
    'lizard-persistent':      { file: 'lizard-persistent.json',      label: 'Persistent Lizard (Exp 2)', organism: 'lizard', regime: 'persistent' },
    'butterfly-regenerating': { file: 'butterfly-regenerating.json', label: 'Regenerating Butterfly', organism: 'butterfly', regime: 'regenerating' },
    'ladybug-regenerating':   { file: 'ladybug-regenerating.json',   label: 'Regenerating Ladybug',   organism: 'ladybug',   regime: 'regenerating' },
    'fish-regenerating':      { file: 'fish-regenerating.json',      label: 'Regenerating Fish',      organism: 'fish',      regime: 'regenerating' },
    'smiley-regenerating':    { file: 'smiley-regenerating.json',    label: 'Regenerating Smiley',    organism: 'smiley',    regime: 'regenerating' },
    'tree-regenerating':      { file: 'tree-regenerating.json',      label: 'Regenerating Tree',      organism: 'tree',      regime: 'regenerating' }
  };

  var REGIME_PROMPTS = {
    growing: 'Experiment 1 (Grow only): watch it peak around step 80, then keep watching past step 120!',
    persistent: 'Experiment 2 (Persist): wait for it to stabilize, then try cutting it in half.',
    regenerating: 'Experiment 3 (Regenerate): trained on damaged pools — grow it, cut it, and watch it heal.'
  };

  var weightCache = Object.create(null);
  var currentOrganism = 'lizard';
  var currentRegime = 'regenerating';
  var loadToken = 0;

  var ca = null;
  var running = true;
  var speed = 2;
  var tool = 'bite';
  var brushRadius = 4;
  var viewMode = 'rgb';     // 'rgb' | 'activity' | 'alpha' | 'hidden'
  var viewChannel = 4;
  var beforeDamage = null;
  var adultRef = null;
  var inspected = null;     // [x, y]
  var inspectedChannel = 3; // Alpha by default
  var hoverCell = null;     // [x, y]
  var sliceDrag = null;     // { x0, y0, x1, y1 }
  var lastCut = -1;
  var frame = 0;
  var growing = false;
  var hiddenVisible = true;

  var sparkHistory = [];
  var MAX_SPARK = 220;
  var lastSparkStep = -1;
  var themePalette = {
    bg: '#f5f5f7',
    text: '#1d1d1f',
    textMuted: '#6e6e73',
    accent: '#2f8a3a',
    cardBg: '#ffffff'
  };

  var CHANNEL_NAMES = ['Red', 'Green', 'Blue', 'Alpha'];
  for (var h = 1; h <= 12; h++) CHANNEL_NAMES.push('Hidden ' + h);

  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function say(text) { status.textContent = text; }

  /* ── Model Loading ───────────────────────────────────── */

  function fetchModel(key) {
    if (weightCache[key]) return Promise.resolve(weightCache[key]);
    var meta = MODELS[key];
    return fetch(baseDir + meta.file)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) {
        var decoded = G.decodeWeights(json);
        weightCache[key] = decoded;
        return decoded;
      });
  }

  function syncModelButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-organism]'), function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.organism === currentOrganism ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-regime]'), function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.regime === currentRegime ? 'true' : 'false');
    });
  }

  function switchModel(organism, regime, opts) {
    opts = opts || {};
    var note = '';
    if (regime !== 'regenerating' && organism !== 'lizard') {
      organism = 'lizard';
      note = ' (Experiments 1 & 2 use the Lizard model.)';
    }
    var key = organism + '-' + regime;
    if (!MODELS[key]) return Promise.resolve();
    var prevOrganism = currentOrganism;
    var prevRegime = currentRegime;
    currentOrganism = organism;
    currentRegime = regime;
    syncModelButtons();

    var token = ++loadToken;
    say('Loading ' + MODELS[key].label + '…');
    return fetchModel(key).then(function (w) {
      if (token !== loadToken) return;
      var morphEl = $('gnca-morph');
      var shouldMorph = Boolean(morphEl && morphEl.checked && !opts.forceSeed && ca.countAlive() > 0);
      ca.setWeights(w);
      if (shouldMorph) {
        adultRef = null;
        growing = false;
        setRunning(true);
        pushSpark('reprogram');
        say((opts.statusText || ('DNA swapped to ' + MODELS[key].label + ' without resetting cells — watch it reorganize!')) + note);
      } else {
        ca.seed();
        beforeDamage = null;
        adultRef = null;
        $('gnca-restore').disabled = true;
        sparkHistory.length = 0;
        lastSparkStep = -1;
        growing = true;
        setRunning(true);
        pushSpark('seed');
        say((opts.statusText || ('Growing ' + MODELS[key].label + ' from one cell…')) + note);
      }
      draw();
    }).catch(function () {
      if (token !== loadToken) return;
      currentOrganism = prevOrganism;
      currentRegime = prevRegime;
      syncModelButtons();
      say('Could not load ' + MODELS[key].label + '. Keeping current model.');
    });
  }

  /* ── Sparkline ───────────────────────────────────────── */

  function pushSpark(eventName) {
    if (!ca) return;
    if (!eventName && ca.steps === lastSparkStep) return;
    lastSparkStep = ca.steps;
    sparkHistory.push({
      step: ca.steps,
      alive: ca.countAlive(),
      activity: ca.meanActivity(),
      event: eventName || null
    });
    if (sparkHistory.length > MAX_SPARK) sparkHistory.shift();
  }

  function drawSpark() {
    if (!sparkCanvas) return;
    var rect = sparkCanvas.getBoundingClientRect();
    var w = Math.max(240, Math.round(rect.width || 320));
    var h = Math.max(54, Math.round(rect.height || 68));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (sparkCanvas.width !== w * dpr || sparkCanvas.height !== h * dpr) {
      sparkCanvas.width = w * dpr;
      sparkCanvas.height = h * dpr;
    }
    var sctx = sparkCanvas.getContext('2d');
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, w, h);

    var padL = 4, padR = 4, padT = 6, padB = 6;
    var pw = w - padL - padR, ph = h - padT - padB;

    // Subtle horizontal guide lines
    sctx.strokeStyle = 'rgba(128, 140, 160, 0.22)';
    sctx.lineWidth = 1;
    for (var g = 0; g <= 2; g++) {
      var gy = Math.round(padT + (ph * g) / 2) + 0.5;
      sctx.beginPath();
      sctx.moveTo(padL, gy);
      sctx.lineTo(padL + pw, gy);
      sctx.stroke();
    }

    if (sparkHistory.length < 2) return;

    var maxAlive = 700;
    var maxAct = 0.03;
    for (var i = 0; i < sparkHistory.length; i++) {
      if (sparkHistory[i].alive > maxAlive) maxAlive = sparkHistory[i].alive;
      if (sparkHistory[i].activity > maxAct) maxAct = sparkHistory[i].activity;
    }

    var n = sparkHistory.length;
    var stepX = pw / Math.max(1, n - 1);

    // Event markers
    sctx.strokeStyle = 'rgba(128, 140, 160, 0.45)';
    sctx.setLineDash([2, 2]);
    for (var e = 0; e < n; e++) {
      if (!sparkHistory[e].event || sparkHistory[e].event === 'seed') continue;
      var ex = Math.round(padL + e * stepX) + 0.5;
      sctx.beginPath();
      sctx.moveTo(ex, padT);
      sctx.lineTo(ex, padT + ph);
      sctx.stroke();
    }
    sctx.setLineDash([]);

    // Activity curve (orange)
    sctx.strokeStyle = '#e8772e';
    sctx.lineWidth = 1.6;
    sctx.beginPath();
    for (var a = 0; a < n; a++) {
      var ax = padL + a * stepX;
      var ay = padT + ph - clamp(sparkHistory[a].activity / maxAct, 0, 1) * ph;
      if (a === 0) sctx.moveTo(ax, ay); else sctx.lineTo(ax, ay);
    }
    sctx.stroke();

    // Living cells curve (theme accent)
    sctx.strokeStyle = themePalette.accent || '#2f8a3a';
    sctx.lineWidth = 2;
    sctx.beginPath();
    for (var l = 0; l < n; l++) {
      var lx = padL + l * stepX;
      var ly = padT + ph - clamp(sparkHistory[l].alive / maxAlive, 0, 1) * ph;
      if (l === 0) sctx.moveTo(lx, ly); else sctx.lineTo(lx, ly);
    }
    sctx.stroke();
  }

  /* ── Overlay Canvas ──────────────────────────────────── */

  function syncOverlaySize() {
    if (!overlay) return;
    var rect = canvas.getBoundingClientRect();
    var w = Math.round(rect.width || 400);
    var h = Math.round(rect.height || 400);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (overlay.width !== w * dpr || overlay.height !== h * dpr) {
      overlay.width = w * dpr;
      overlay.height = h * dpr;
    }
  }

  function drawOverlay() {
    if (!overlay || !octx) return;
    syncOverlaySize();
    var rect = canvas.getBoundingClientRect();
    var w = rect.width || 400;
    var h = rect.height || 400;
    var dpr = overlay.width / Math.max(1, w);
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, w, h);

    var cellW = w / N;
    var cellH = h / N;

    // 1. Slice line preview + cut-away half-plane shading
    if (sliceDrag && ca) {
      var dx = sliceDrag.x1 - sliceDrag.x0;
      var dy = sliceDrag.y1 - sliceDrag.y0;
      if (dx * dx + dy * dy >= 1) {
        var posAlive = 0, negAlive = 0;
        for (var y = 0; y < N; y++) {
          for (var xx = 0; xx < N; xx++) {
            if (ca.state[(y * N + xx) * 16 + 3] <= G.ALIVE) continue;
            if (dx * (y - sliceDrag.y0) - dy * (xx - sliceDrag.x0) >= 0) posAlive++; else negAlive++;
          }
        }
        var killPos = posAlive < negAlive;
        var px0 = (sliceDrag.x0 + 0.5) * cellW;
        var py0 = (sliceDrag.y0 + 0.5) * cellH;
        var px1 = (sliceDrag.x1 + 0.5) * cellW;
        var py1 = (sliceDrag.y1 + 0.5) * cellH;
        var vdx = px1 - px0, vdy = py1 - py0;
        var len = Math.hypot(vdx, vdy) || 1;
        var ux = vdx / len, uy = vdy / len;
        // Normal pointing into the side where dx*(y-y0) - dy*(x-x0) > 0: (-uy, ux)
        var nx = killPos ? -uy : uy;
        var ny = killPos ? ux : -ux;
        var big = Math.max(w, h) * 3;
        octx.save();
        octx.fillStyle = 'rgba(220, 50, 50, 0.22)';
        octx.beginPath();
        octx.moveTo(px0 - ux * big, py0 - uy * big);
        octx.lineTo(px0 + ux * big, py0 + uy * big);
        octx.lineTo(px0 + ux * big + nx * big, py0 + uy * big + ny * big);
        octx.lineTo(px0 - ux * big + nx * big, py0 - uy * big + ny * big);
        octx.closePath();
        octx.fill();

        octx.strokeStyle = '#ff4d4d';
        octx.lineWidth = 2;
        octx.setLineDash([6, 4]);
        octx.beginPath();
        octx.moveTo(px0, py0);
        octx.lineTo(px1, py1);
        octx.stroke();
        octx.setLineDash([]);
        octx.restore();
      }
    }

    // 2. Bite brush hover preview
    if (hoverCell && tool === 'bite' && !sliceDrag) {
      octx.save();
      octx.strokeStyle = 'rgba(232, 119, 46, 0.9)';
      octx.lineWidth = 1.5;
      octx.setLineDash([3, 3]);
      octx.beginPath();
      octx.arc((hoverCell[0] + 0.5) * cellW, (hoverCell[1] + 0.5) * cellH, brushRadius * cellW, 0, Math.PI * 2);
      octx.stroke();
      octx.restore();
    }

    // 3. Inspected cell 3x3 reticle
    if (inspected) {
      var icx = inspected[0], icy = inspected[1];
      octx.save();
      octx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      octx.lineWidth = 2.5;
      octx.strokeRect((icx - 1) * cellW, (icy - 1) * cellH, 3 * cellW, 3 * cellH);
      octx.strokeStyle = themePalette.accent || '#2f8a3a';
      octx.lineWidth = 1.5;
      octx.setLineDash([3, 2]);
      octx.strokeRect((icx - 1) * cellW, (icy - 1) * cellH, 3 * cellW, 3 * cellH);
      octx.setLineDash([]);
      octx.strokeStyle = '#ffffff';
      octx.lineWidth = 1.5;
      octx.strokeRect(icx * cellW, icy * cellH, cellW, cellH);
      octx.restore();
    }

    // 4. Perception angle compass when rotated
    if (ca && Math.abs(ca.angle) > 0.001) {
      var cx = w - 24, cy = 24, r = 14;
      octx.save();
      octx.translate(cx, cy);
      octx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      octx.beginPath();
      octx.arc(0, 0, r, 0, Math.PI * 2);
      octx.fill();
      octx.rotate(ca.angle);
      octx.strokeStyle = '#ffffff';
      octx.lineWidth = 2;
      octx.beginPath();
      octx.moveTo(0, 8);
      octx.lineTo(0, -8);
      octx.moveTo(-4, -4);
      octx.lineTo(0, -8);
      octx.lineTo(4, -4);
      octx.stroke();
      octx.restore();
    }
  }

  /* ── Drawing ─────────────────────────────────────────── */

  function paintMain() {
    if (viewMode === 'activity') {
      ca.paintActivity(image.data);
    } else if (viewMode === 'alpha') {
      ca.paintAlpha(image.data);
    } else if (viewMode === 'hidden') {
      var x = ca.state, max = 0.05;
      for (var i = viewChannel; i < x.length; i += 16) {
        var a = Math.abs(x[i]);
        if (a > max) max = a;
      }
      ca.paintChannel(viewChannel, image.data, max);
    } else {
      ca.paint(image.data);
    }
    ctx.putImageData(image, 0, 0);
  }

  function draw() {
    if (!ca) return;
    paintMain();
    drawOverlay();

    var alive = ca.countAlive();
    var act = ca.meanActivity();
    $('gnca-steps').textContent = fmt(ca.steps);
    $('gnca-alive').textContent = fmt(alive);
    $('gnca-activity').textContent = act.toFixed(3);
    $('gnca-match').textContent = adultRef ? Math.round(ca.visibleSimilarity(adultRef.state)) + '%' : '—';

    drawSpark();
    if (inspected) drawInspect();
    if (hiddenVisible && frame % 6 === 0) drawHidden();
  }

  // Hidden channel small multiples (cached 2D contexts, clickable buttons).
  var hiddenButtons = [];
  var hiddenContexts = [];
  var hiddenImage = null;

  function buildHidden() {
    var host = $('gnca-hidden');
    if (!host) return;
    for (var c = 4; c < 16; c++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gnca-hidden-cell';
      btn.dataset.ch = String(c);
      btn.setAttribute('aria-label', 'Inspect ' + CHANNEL_NAMES[c] + ' in Lab 1');
      var cv = document.createElement('canvas');
      cv.width = N; cv.height = N;
      cv.setAttribute('aria-hidden', 'true');
      var label = document.createElement('span');
      label.textContent = CHANNEL_NAMES[c];
      btn.appendChild(cv);
      btn.appendChild(label);
      host.appendChild(btn);
      hiddenButtons.push(btn);
      hiddenContexts.push(cv.getContext('2d'));
    }
    hiddenImage = hiddenContexts[0].createImageData(N, N);
    host.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ch]');
      if (!btn) return;
      var ch = Number(btn.dataset.ch);
      setViewMode('hidden', ch);
      $('lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        hiddenVisible = entries.some(function (en) { return en.isIntersecting; });
        if (hiddenVisible && ca) drawHidden();
      }, { rootMargin: '120px' });
      io.observe(host);
    }
  }

  function drawHidden() {
    if (!hiddenContexts.length || !ca) return;
    var x = ca.state;
    for (var k = 0; k < 12; k++) {
      var c = k + 4, max = 0.05;
      for (var i = c; i < x.length; i += 16) { var a = Math.abs(x[i]); if (a > max) max = a; }
      ca.paintChannel(c, hiddenImage.data, max);
      hiddenContexts[k].putImageData(hiddenImage, 0, 0);
      hiddenButtons[k].classList.toggle('is-active', viewMode === 'hidden' && viewChannel === c);
    }
  }

  /* ── Cell's-eye view & Sobel Visualizer ──────────────── */

  var eye = $('gnca-eye');
  var eyeCtx = eye ? eye.getContext('2d') : null;
  var eyeImage = eyeCtx ? eyeCtx.createImageData(3, 3) : null;
  var eyeRgba = new Uint8ClampedArray(N * N * 4);
  var neuronDots = [];
  var stateBars = null, updateBars = null;

  function bars(host, n, interactive) {
    host.innerHTML = '';
    var out = [];
    for (var i = 0; i < n; i++) {
      var li = document.createElement('li');
      if (i >= 4) li.className = 'is-hidden-ch';
      if (interactive) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gnca-bar-btn';
        btn.dataset.ch = String(i);
        btn.setAttribute('aria-pressed', i === inspectedChannel ? 'true' : 'false');
        btn.innerHTML = '<span class="gnca-bar-name"></span><span class="gnca-bar"><i></i></span><span class="gnca-bar-val"></span>';
        btn.firstChild.textContent = CHANNEL_NAMES[i];
        li.appendChild(btn);
      } else {
        li.innerHTML = '<span class="gnca-bar-name"></span><span class="gnca-bar"><i></i></span><span class="gnca-bar-val"></span>';
        li.firstChild.textContent = CHANNEL_NAMES[i];
      }
      host.appendChild(li);
      out.push(li);
    }
    return out;
  }

  function setBars(list, values, scale, interactive) {
    for (var i = 0; i < list.length; i++) {
      var v = values[i];
      var w = Math.min(1, Math.abs(v) / scale) * 50;
      var container = interactive ? list[i].firstChild : list[i];
      var bar = container.children[1].firstChild;
      bar.style.left = (v >= 0 ? 50 : 50 - w) + '%';
      bar.style.width = w + '%';
      bar.className = v >= 0 ? 'pos' : 'neg';
      container.children[2].textContent = (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(Math.abs(v) < 0.1 ? 3 : 2);
      if (interactive) container.setAttribute('aria-pressed', i === inspectedChannel ? 'true' : 'false');
    }
  }

  function drawSobel(info) {
    var ch = inspectedChannel;
    var selfV = info.perception[ch * 3];
    var gx = info.perception[ch * 3 + 1];
    var gy = info.perception[ch * 3 + 2];
    $('gnca-sobel-ch').textContent = CHANNEL_NAMES[ch];
    $('gnca-sobel-self').textContent = (selfV >= 0 ? '+' : '−') + Math.abs(selfV).toFixed(3);
    $('gnca-sobel-gx').textContent = (gx >= 0 ? '+' : '−') + Math.abs(gx).toFixed(3);
    $('gnca-sobel-gy').textContent = (gy >= 0 ? '+' : '−') + Math.abs(gy).toFixed(3);

    if (!gradCanvas) return;
    var gctx = gradCanvas.getContext('2d');
    var w = gradCanvas.width, h = gradCanvas.height;
    var cx = w / 2, cy = h / 2, r = w * 0.39;
    gctx.clearRect(0, 0, w, h);

    // Crosshairs & unit circle
    gctx.strokeStyle = 'rgba(128, 140, 160, 0.35)';
    gctx.lineWidth = 1;
    gctx.beginPath();
    gctx.arc(cx, cy, r, 0, Math.PI * 2);
    gctx.moveTo(cx - r, cy); gctx.lineTo(cx + r, cy);
    gctx.moveTo(cx, cy - r); gctx.lineTo(cx, cy + r);
    gctx.stroke();

    var mag = Math.hypot(gx, gy);
    if (mag < 0.001) {
      gctx.fillStyle = themePalette.textMuted || '#5b6474';
      gctx.beginPath();
      gctx.arc(cx, cy, 3, 0, Math.PI * 2);
      gctx.fill();
      return;
    }

    var scaleLen = Math.min(1, mag / 0.25) * r;
    var ux = gx / mag, uy = gy / mag;
    var ex = cx + ux * scaleLen, ey = cy + uy * scaleLen;

    gctx.strokeStyle = '#e8772e';
    gctx.fillStyle = '#e8772e';
    gctx.lineWidth = 2.2;
    gctx.beginPath();
    gctx.moveTo(cx, cy);
    gctx.lineTo(ex, ey);
    gctx.stroke();

    var ang = Math.atan2(uy, ux);
    gctx.beginPath();
    gctx.moveTo(ex, ey);
    gctx.lineTo(ex - 7 * Math.cos(ang - 0.5), ey - 7 * Math.sin(ang - 0.5));
    gctx.lineTo(ex - 7 * Math.cos(ang + 0.5), ey - 7 * Math.sin(ang + 0.5));
    gctx.closePath();
    gctx.fill();
  }

  function drawInspect() {
    if (!inspected || !ca) return;
    var cx = inspected[0], cy = inspected[1];
    var info = ca.inspect(cx, cy);
    // Always show RGB organism colours in the 3x3 eye regardless of main view mode.
    ca.paint(eyeRgba);
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var o = ((dy + 1) * 3 + (dx + 1)) * 4;
        var x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= N || y >= N) { eyeImage.data[o + 3] = 0; continue; }
        var s = (y * N + x) * 4;
        for (var c = 0; c < 4; c++) eyeImage.data[o + c] = eyeRgba[s + c];
      }
    }
    eyeCtx.putImageData(eyeImage, 0, 0);
    $('gnca-cell-pos').textContent = 'Cell (' + cx + ', ' + cy + '), alpha ' + info.state[3].toFixed(2) + (info.state[3] > G.ALIVE ? ', alive.' : '.');
    setBars(stateBars, info.state, 1.5, true);
    var big = 0;
    for (var u = 0; u < 16; u++) big = Math.max(big, Math.abs(info.update[u]));
    setBars(updateBars, info.update, Math.max(0.01, big), false);
    $('gnca-update-note').textContent = big < 0.01
      ? 'Almost nothing (largest ' + big.toFixed(3) + '): this cell is content to stay as it is.'
      : 'Bars scaled to the largest change, ' + big.toFixed(2) + '.';
    for (var j = 0; j < neuronDots.length; j++) {
      var on = info.hidden[j] > 0;
      neuronDots[j].style.opacity = on ? String(Math.min(1, 0.35 + info.hidden[j])) : '';
      neuronDots[j].classList.toggle('on', on);
    }
    $('gnca-active').textContent = '(' + info.activeNeurons + ' firing)';
    drawSobel(info);

    var jump = $('gnca-inspect-jump');
    if (jump) {
      jump.hidden = false;
      $('gnca-inspect-summary').textContent = 'Inspecting (' + cx + ', ' + cy + ') · ' + info.activeNeurons + '/128 neurons firing';
    }
  }

  function startInspect(x, y) {
    inspected = [clamp(x, 0, N - 1), clamp(y, 0, N - 1)];
    $('gnca-inspect-empty').hidden = true;
    $('gnca-inspect-body').hidden = false;
    if (!stateBars) {
      var stateHost = $('gnca-state');
      stateBars = bars(stateHost, 16, true);
      updateBars = bars($('gnca-update'), 16, false);
      stateHost.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-ch]');
        if (!btn) return;
        inspectedChannel = Number(btn.dataset.ch);
        drawInspect();
      });
      var host = $('gnca-neurons');
      for (var i = 0; i < G.HIDDEN; i++) {
        var d = document.createElement('i');
        host.appendChild(d);
        neuronDots.push(d);
      }
    }
    drawInspect();
    drawOverlay();
  }

  /* ── View Modes & Controls ───────────────────────────── */

  function setViewMode(mode, ch) {
    viewMode = mode;
    if (ch != null) viewChannel = clamp(ch, 4, 15);
    var sel = $('gnca-view-ch');
    if (sel) {
      sel.value = String(viewChannel);
      sel.hidden = mode !== 'hidden';
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.view === mode ? 'true' : 'false');
    });
    var legend = $('gnca-legend');
    if (legend) {
      if (mode === 'activity') {
        legend.hidden = false;
        legend.textContent = 'Activity (Δ): Dark = calm equilibrium · Amber → White = active wound repair';
      } else if (mode === 'alpha') {
        legend.hidden = false;
        legend.textContent = 'Alive mask: Teal = living cells (alpha > 0.1) · Faint = sub-threshold boundary';
      } else if (mode === 'hidden') {
        legend.hidden = false;
        legend.textContent = CHANNEL_NAMES[viewChannel] + ': Orange = positive (+) · Blue = negative (−)';
      } else {
        legend.hidden = true;
        legend.textContent = '';
      }
    }
    draw();
    if (hiddenVisible) drawHidden();
  }

  function setRunning(on) {
    running = on;
    var b = $('gnca-play');
    b.textContent = on ? '⏸ Pause' : '▶ Play';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function rememberAdult() {
    beforeDamage = ca.snapshot();
    if (!adultRef && currentRegime !== 'growing' && ca.countAlive() > 100) {
      adultRef = beforeDamage;
    }
    $('gnca-restore').disabled = false;
  }

  function cellAt(evt) {
    var r = canvas.getBoundingClientRect();
    var x = Math.floor((evt.clientX - r.left) / r.width * N);
    var y = Math.floor((evt.clientY - r.top) / r.height * N);
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    return [x, y];
  }

  function fastGrow(targetSteps) {
    var steps = targetSteps || 180;
    for (var i = 0; i < steps; i++) ca.step();
    growing = false;
    if (currentRegime !== 'growing') adultRef = ca.snapshot();
    pushSpark('fast');
  }

  var dragging = false;
  function onPointer(evt, first) {
    var p = cellAt(evt);
    if (!p) return;
    hoverCell = p;
    if (tool === 'bite') {
      if (first) rememberAdult();
      ca.erase(p[0], p[1], brushRadius);
      if (first) {
        pushSpark('bite');
        say('Bite! Watch the edge of the wound.');
      }
    } else if (tool === 'slice') {
      if (first) {
        sliceDrag = { x0: p[0], y0: p[1], x1: p[0], y1: p[1] };
      } else if (sliceDrag) {
        sliceDrag.x1 = p[0];
        sliceDrag.y1 = p[1];
      }
      drawOverlay();
      return;
    } else if (tool === 'inspect') {
      startInspect(p[0], p[1]);
    } else if (tool === 'seed' && first) {
      for (var c = 3; c < 16; c++) ca.state[(p[1] * N + p[0]) * 16 + c] = 1;
      pushSpark('seed');
      say('Seed planted at (' + p[0] + ', ' + p[1] + '). A second organism, or a fight for space?');
    }
    draw();
  }

  function finishSlice() {
    if (!sliceDrag) return;
    var s = sliceDrag;
    sliceDrag = null;
    var dx = s.x1 - s.x0, dy = s.y1 - s.y0;
    if (dx * dx + dy * dy >= 1) {
      rememberAdult();
      var removed = ca.cutLine(s.x0, s.y0, s.x1, s.y1);
      pushSpark('slice');
      say('Sliced along the line (' + fmt(removed) + ' living cells removed). Watch the wound edge heal.');
      draw();
    } else {
      drawOverlay();
    }
  }

  function wire() {
    // Populate hidden channel selector
    var sel = $('gnca-view-ch');
    if (sel) {
      for (var c = 4; c < 16; c++) {
        var opt = document.createElement('option');
        opt.value = String(c);
        opt.textContent = CHANNEL_NAMES[c];
        sel.appendChild(opt);
      }
      sel.addEventListener('change', function () {
        setViewMode('hidden', Number(sel.value));
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (btn) {
      btn.addEventListener('click', function () {
        setViewMode(btn.dataset.view, viewChannel);
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-organism]'), function (btn) {
      btn.addEventListener('click', function () {
        switchModel(btn.dataset.organism, currentRegime);
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-regime]'), function (btn) {
      btn.addEventListener('click', function () {
        switchModel(currentOrganism, btn.dataset.regime);
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-brush]'), function (btn) {
      btn.addEventListener('click', function () {
        brushRadius = Number(btn.dataset.brush);
        Array.prototype.forEach.call(document.querySelectorAll('[data-brush]'), function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        drawOverlay();
      });
    });

    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      onPointer(e, true);
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = cellAt(e);
      if (dragging && tool !== 'seed') {
        onPointer(e, false);
      } else if (p) {
        hoverCell = p;
        if (tool === 'bite') drawOverlay();
      }
    });
    canvas.addEventListener('pointerleave', function () {
      hoverCell = null;
      if (!dragging) drawOverlay();
    });
    var stop = function () {
      dragging = false;
      if (tool === 'slice') finishSlice();
    };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);

    if ('ResizeObserver' in window && overlay) {
      new ResizeObserver(function () { drawOverlay(); drawSpark(); }).observe(canvas);
    }

    $('gnca-play').addEventListener('click', function () { setRunning(!running); });
    $('gnca-step').addEventListener('click', function () { setRunning(false); ca.step(); pushSpark(); draw(); });
    $('gnca-seed').addEventListener('click', function () {
      ca.seed();
      beforeDamage = null;
      adultRef = null;
      $('gnca-restore').disabled = true;
      sparkHistory.length = 0;
      lastSparkStep = -1;
      setRunning(true);
      growing = true;
      pushSpark('seed');
      say('One cell: alpha and all 12 hidden numbers set to 1. Everything else is zero.');
      draw();
    });
    $('gnca-fast').addEventListener('click', function () {
      fastGrow(180);
      setRunning(true);
      say('Fast-forwarded 180 steps. Ready to cut, slice, or inspect.');
      draw();
    });
    $('gnca-cut').addEventListener('click', function () {
      rememberAdult();
      var sides = ['right', 'left', 'top', 'bottom'];
      lastCut = (lastCut + 1) % sides.length;
      ca.cut(sides[lastCut]);
      pushSpark('cut');
      say('Cut away the ' + sides[lastCut] + ' half.');
      draw();
    });
    $('gnca-keep').addEventListener('click', function () {
      rememberAdult();
      var n = Number($('gnca-keep-range').value);
      var kept = ca.keepRandom(n);
      pushSpark('keep');
      say('Kept ' + kept + ' random living pixels (all 16 numbers each). Everything else erased.');
      draw();
    });
    $('gnca-forget').addEventListener('click', function () {
      rememberAdult();
      ca.forgetHidden();
      pushSpark('forget');
      say('Every colour kept, every hidden number set to 0. The picture looks the same. Does it stay that way?');
      draw();
    });
    $('gnca-restore').addEventListener('click', function () {
      if (!beforeDamage) return;
      ca.restore(beforeDamage);
      pushSpark('restore');
      say('Back to the moment before the damage.');
      draw();
    });

    Array.prototype.forEach.call(document.querySelectorAll('input[name="gnca-tool"]'), function (r) {
      r.addEventListener('change', function () {
        if (!r.checked) return;
        tool = r.value;
        canvas.dataset.tool = tool;
        var brushGroup = $('gnca-brush-group');
        if (brushGroup) brushGroup.hidden = tool !== 'bite';
        say(tool === 'inspect' ? 'Click a cell to see what it sees and decides (below the lab).'
          : tool === 'slice' ? 'Drag a line across the organism to slice off a piece.'
          : tool === 'seed' ? 'Click an empty spot to plant a new seed cell.'
          : 'Drag across the organism to erase cells.');
        drawOverlay();
      });
    });

    var keepRange = $('gnca-keep-range');
    keepRange.addEventListener('input', function () {
      $('gnca-keep-out').textContent = keepRange.value;
      $('gnca-keep-n').textContent = keepRange.value;
    });
    var speedRange = $('gnca-speed');
    speedRange.addEventListener('input', function () {
      speed = Number(speedRange.value);
      $('gnca-speed-out').textContent = speed + (speed === 1 ? ' step' : ' steps') + ' / frame';
    });
    var fire = $('gnca-fire');
    fire.addEventListener('input', function () {
      ca.fireRate = Number(fire.value);
      $('gnca-fire-out').textContent = Math.round(ca.fireRate * 100) + '% of cells' + (ca.fireRate === 0.5 ? '' : ca.fireRate === 1 ? ' (all at once)' : '');
    });
    var angle = $('gnca-angle');
    angle.addEventListener('input', function () {
      ca.angle = Number(angle.value) * Math.PI / 180;
      $('gnca-angle-out').textContent = angle.value + '°';
      drawOverlay();
      if (inspected) drawInspect();
    });

    // Nudge buttons & arrow keys in cell inspector
    Array.prototype.forEach.call(document.querySelectorAll('[data-nudge]'), function (btn) {
      btn.addEventListener('click', function () {
        if (!inspected) return;
        var parts = btn.dataset.nudge.split(',');
        startInspect(inspected[0] + Number(parts[0]), inspected[1] + Number(parts[1]));
      });
    });

    // Keyboard shortcuts inside lab
    root.addEventListener('keydown', function (e) {
      if (e.target.closest('input, textarea, select, button, a')) return;
      if (e.key === ' ') { e.preventDefault(); setRunning(!running); }
      else if (e.key === '.') { setRunning(false); ca.step(); pushSpark(); draw(); }
      else if (e.key === 'g' || e.key === 'G') { $('gnca-seed').click(); }
    });

    // Lab 2 predictions persistence & experiment launchers
    wirePredictions();
    wireTrainingLaunchers();
    wireQuiz();
  }

  function wirePredictions() {
    var KEY = 'gnca-predictions-v1';
    var p64 = $('gnca-pred-64');
    var pwipe = $('gnca-pred-wipe');
    var savedNote = $('gnca-pred-saved');
    if (p64 && pwipe) {
      try {
        var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
        if (typeof raw.p64 === 'string') p64.value = raw.p64;
        if (typeof raw.pwipe === 'string') pwipe.value = raw.pwipe;
      } catch (err) { /* ignore storage restrictions */ }

      var save = function () {
        try {
          localStorage.setItem(KEY, JSON.stringify({ p64: p64.value, pwipe: pwipe.value }));
          if (savedNote) savedNote.textContent = 'Saved locally';
        } catch (err) {
          if (savedNote) savedNote.textContent = 'Notes are active for this session';
        }
      };
      p64.addEventListener('input', save);
      pwipe.addEventListener('input', save);

      var clearBtn = $('gnca-pred-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          p64.value = '';
          pwipe.value = '';
          try { localStorage.removeItem(KEY); } catch (err) { /* ignore */ }
          if (savedNote) savedNote.textContent = 'Notes cleared';
        });
      }
    }

    function ensureAdultLizardThen(fn) {
      var needSwitch = currentOrganism !== 'lizard' || currentRegime !== 'regenerating';
      var p = needSwitch ? switchModel('lizard', 'regenerating', { forceSeed: true }) : Promise.resolve();
      p.then(function () {
        if (ca.steps < 140 || ca.countAlive() < 250) fastGrow(180);
        rememberAdult();
        fn();
        setRunning(true);
        draw();
        $('lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    var run64 = $('gnca-run-64');
    if (run64) {
      run64.addEventListener('click', function () {
        ensureAdultLizardThen(function () {
          var kept = ca.keepRandom(64);
          pushSpark('keep');
          say('Lab 2 test: kept ' + kept + ' random pixels (all 16 channels each). Watch them regrow!');
        });
      });
    }

    var runWipe = $('gnca-run-wipe');
    if (runWipe) {
      runWipe.addEventListener('click', function () {
        ensureAdultLizardThen(function () {
          ca.forgetHidden();
          pushSpark('forget');
          say('Lab 2 test: colours kept, all 12 hidden channels wiped to 0. Watch what happens!');
        });
      });
    }
  }

  function wireTrainingLaunchers() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-try-regime]'), function (btn) {
      btn.addEventListener('click', function () {
        var r = btn.dataset.tryRegime;
        switchModel('lizard', r, { forceSeed: true, statusText: REGIME_PROMPTS[r] });
        $('lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function wireQuiz() {
    var FEEDBACK = [
      'Correct! Each cell computes 16 values + 16 Sobel-X + 16 Sobel-Y = 48 perception numbers.',
      'Correct! No cell knows global coordinates; every living cell carries the full 8,336-weight rule.',
      'Correct! Random asynchronous updates ensure the rule works without a shared global clock.',
      'Correct! Training from pooled outputs penalized drift after step 80, creating a stable attractor.'
    ];
    Array.prototype.forEach.call(document.querySelectorAll('#gnca-quiz [data-quiz]'), function (item) {
      var idx = Number(item.dataset.quiz);
      var ans = item.dataset.answer;
      var fb = item.querySelector('.gnca-quiz-fb');
      item.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-choice]');
        if (!btn) return;
        Array.prototype.forEach.call(item.querySelectorAll('[data-choice]'), function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          b.classList.remove('is-correct', 'is-wrong');
        });
        var ok = btn.dataset.choice === ans;
        btn.classList.add(ok ? 'is-correct' : 'is-wrong');
        if (fb) {
          fb.hidden = false;
          fb.className = 'gnca-quiz-fb ' + (ok ? 'is-correct' : 'is-wrong');
          fb.textContent = ok ? FEEDBACK[idx] : 'Not quite — re-read the rules or test it in Lab 1 and try again.';
        }
      });
    });
  }

  function tick() {
    if (running) {
      var t0 = performance.now();
      for (var i = 0; i < speed; i++) {
        ca.step();
        if (ca.steps % 2 === 0) pushSpark();
        if (performance.now() - t0 > 16) break;
      }
    }
    frame++;
    if (growing && ca.steps >= 200) {
      growing = false;
      if (currentRegime !== 'growing' && !adultRef) adultRef = ca.snapshot();
      say(currentRegime === 'growing'
        ? 'Past step 200 (Exp 1): notice how without a training pool it keeps drifting or overgrowing.'
        : 'Grown, and holding its shape. Now hurt it or inspect a cell.');
    }
    if (running || frame % 10 === 0) draw();
  }

  function start(weights) {
    weightCache['lizard-regenerating'] = G.decodeWeights(weights);
    ca = G.create(weightCache['lizard-regenerating'], { size: N, seed: (Date.now() & 0xffff) + 1 });
    $('gnca-params').textContent = fmt(G.parameterCount());

    if (window.SimKit && SimKit.theme && SimKit.theme.onChange) {
      SimKit.theme.onChange(function (colors) {
        themePalette = colors;
        drawSpark();
        drawOverlay();
        if (inspected) drawInspect();
      });
    }

    buildHidden();
    wire();
    ca.seed();
    growing = true;
    pushSpark('seed');
    say('Growing Regenerating Lizard from one cell…');
    draw();

    if (window.SimKit && SimKit.loop) {
      SimKit.loop(tick, { el: SimKit.stage(canvas) });
    } else {
      (function raf() { tick(); requestAnimationFrame(raf); }());
    }
  }

  fetch(defaultWeightsAttr)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () { say('Could not load the weights file. Try reloading the page.'); });
}());
