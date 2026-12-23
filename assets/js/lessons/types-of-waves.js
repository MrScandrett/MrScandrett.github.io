/* Types of Waves lesson: wave lab, speed bars, sorting activity, seismograph,
   Earth shadow-zone explorer, EM spectrum, practice.
   Physics lives in wave-types-model.js (window.WaveTypes); this file is DOM and drawing. */
(function () {
  'use strict';
  var W = window.WaveTypes;
  var Kit = window.SimKit;
  if (!W || !Kit) return;

  var $ = function (id) { return document.getElementById(id); };
  var colors = Kit.theme.colors();
  var listeners = [];
  function syncTheme() {
    colors = Kit.theme.colors();
    listeners.forEach(function (fn) { fn(); });
  }
  Kit.theme.onChange(syncTheme);
  // Also watch data-lighting directly so Day/Night toggles always repaint canvases immediately.
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(syncTheme).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-lighting', 'data-theme', 'data-theme-mode']
    });
  }

  function parseHex(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
    if (m) {
      var n = parseInt(m[1], 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    }
    var r = /rgba?\(([^)]+)\)/.exec(String(hex));
    if (r) return r[1].split(',').slice(0, 3).map(Number);
    return [245, 245, 247];
  }
  function rgba(hex, a) {
    var rgb = parseHex(hex);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';
  }
  function isDarkTheme() {
    var rgb = parseHex(colors.bg);
    var lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    return lum < 0.45;
  }
  function palette() {
    var dark = isDarkTheme();
    return {
      dark: dark,
      blue: dark ? '#38bdf8' : '#0284c7',
      pink: dark ? '#f472b6' : '#db2777',
      amber: dark ? '#fbbf24' : '#b45309',
      gold: dark ? '#facc15' : '#ca8a04',
      teal: dark ? '#2dd4bf' : '#0d9488',
      orange: dark ? '#fb923c' : '#ea580c',
      purple: dark ? '#c084fc' : '#7c3aed',
      green: dark ? '#4ade80' : '#16a34a'
    };
  }
  function fmt(v, d) { return v.toFixed(d); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function drawDoubleArrow(ctx, x1, y1, x2, y2, color, label, labelDy) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 12) return;
    var ux = dx / len, uy = dy / len;
    var ah = 6;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // heads
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + ux * ah - uy * 4, y1 + uy * ah + ux * 4);
    ctx.lineTo(x1 + ux * ah + uy * 4, y1 + uy * ah - ux * 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * ah - uy * 4, y2 - uy * ah + ux * 4);
    ctx.lineTo(x2 - ux * ah + uy * 4, y2 - uy * ah - ux * 4);
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 + (labelDy || -7));
    }
    ctx.restore();
  }

  /* ══ 1. Wave lab ═══════════════════════════════════════════════ */
  (function lab() {
    var canvas = $('tw-lab-canvas');
    if (!canvas) return;
    var view = null;
    view = Kit.canvas2d(canvas, { box: canvas.parentElement, onResize: function () { if (view) draw(); } });
    var ctx = view.ctx;
    var WORLD = 8;
    var state = {
      mode: 'transverse',
      f: 0.6,
      lambda: 2.5,
      A: 0.25,
      phase: 0,
      playing: true,
      track: true,
      annotate: false,
      lockV: false,
      lockedV: 0.6 * 2.5,
      pulse: null,
      customPick: null
    };

    var CAPTIONS = {
      transverse: '<strong>Transverse:</strong> each particle moves up and down while the wave moves to the right. Click any dot to follow it.',
      longitudinal: '<strong>Longitudinal:</strong> particles slide back and forth along the wave path. The bottom graph shows pressure peaks (<em>compressions</em>) and dips (<em>rarefactions</em>).',
      water: '<strong>Water surface:</strong> particles move in forward (prograde) circles that shrink rapidly with depth. Below half a wavelength (0.5 λ), water barely stirs.',
      rayleigh: '<strong>Rayleigh ground roll:</strong> near the surface, rock moves in <em>retrograde</em> (backward-rolling) ellipses. Below ~0.19 λ, the orbits flip to prograde.',
      love: '<strong>Love surface wave:</strong> the ground shears side to side across the wave path, shaking foundations sideways while fading quickly with depth.',
      em: '<strong>Electromagnetic wave:</strong> oscillating electric (<strong>E</strong>) and magnetic (<strong>B</strong>) fields carry each other forward with no medium particles needed.'
    };

    var steadyBtn = document.createElement('button');
    steadyBtn.type = 'button';
    steadyBtn.className = 'tw-btn';
    steadyBtn.textContent = '↻ Back to a steady wave';
    steadyBtn.hidden = true;
    $('tw-pulse').after(steadyBtn);

    function effA() {
      var k = 2 * Math.PI / state.lambda;
      return state.mode === 'longitudinal' ? Math.min(state.A, 0.8 / k) : state.A;
    }

    function updateReadouts() {
      var v = state.f * state.lambda;
      $('tw-f-out').textContent = fmt(state.f, 2) + ' Hz';
      $('tw-l-out').textContent = fmt(state.lambda, 1) + ' m';
      $('tw-a-out').textContent = fmt(state.A, 2) + ' m';
      $('tw-r-f').textContent = fmt(state.f, 2) + ' Hz';
      $('tw-r-t').textContent = fmt(1 / state.f, 2) + ' s';
      $('tw-r-l').textContent = fmt(state.lambda, 1) + ' m';
      $('tw-r-v').textContent = fmt(v, 2) + ' m/s';
    }

    function setMode(mode) {
      state.mode = mode;
      state.customPick = null;
      document.querySelectorAll('.tw-mode').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
      });
      $('tw-lab-caption').innerHTML = CAPTIONS[mode];
      draw();
    }

    document.querySelectorAll('.tw-mode').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.mode); });
    });

    $('tw-f').addEventListener('input', function (e) {
      state.f = parseFloat(e.target.value);
      if (state.lockV) {
        state.lambda = clamp(state.lockedV / state.f, 1, 4);
        $('tw-l').value = state.lambda.toFixed(1);
        state.f = clamp(state.lockedV / state.lambda, 0.2, 1.5);
      }
      updateReadouts();
      draw();
    });
    $('tw-l').addEventListener('input', function (e) {
      state.lambda = parseFloat(e.target.value);
      if (state.lockV) {
        state.f = clamp(state.lockedV / state.lambda, 0.2, 1.5);
        $('tw-f').value = state.f.toFixed(2);
        state.lambda = clamp(state.lockedV / state.f, 1, 4);
      }
      updateReadouts();
      draw();
    });
    $('tw-a').addEventListener('input', function (e) {
      state.A = parseFloat(e.target.value);
      updateReadouts();
      draw();
    });
    $('tw-lock-v').addEventListener('change', function (e) {
      state.lockV = e.target.checked;
      if (state.lockV) state.lockedV = state.f * state.lambda;
      updateReadouts();
    });
    $('tw-annotate').addEventListener('change', function (e) {
      state.annotate = e.target.checked;
      draw();
    });
    $('tw-play').addEventListener('click', function () {
      state.playing = !state.playing;
      this.textContent = state.playing ? '⏸ Pause' : '▶ Play';
      this.setAttribute('aria-pressed', String(!state.playing));
      if (state.playing) loop.resume(); else loop.pause();
    });
    $('tw-track').addEventListener('change', function (e) { state.track = e.target.checked; draw(); });
    $('tw-pulse').addEventListener('click', function () {
      state.pulse = -1.2 * state.lambda;
      steadyBtn.hidden = false;
      if (!state.playing) $('tw-play').click();
    });
    steadyBtn.addEventListener('click', function () { state.pulse = null; steadyBtn.hidden = true; draw(); });

    function layout() {
      var w = view.width, h = view.height;
      var pad = 16;
      WORLD = Math.max(4, Math.min(8, Math.round((w - pad * 2) / 90)));
      var scale = (w - pad * 2) / WORLD;
      var surface = state.mode === 'water' || state.mode === 'rayleigh';
      var top = surface ? Math.max(54, h * 0.28) : state.mode === 'longitudinal' ? h * 0.36 : h / 2;
      return { w: w, h: h, pad: pad, scale: scale, surface: surface, top: top };
    }

    function rows(L) {
      if (L.surface) {
        var list = [];
        var maxDepth = (L.h - L.top - 24) / L.scale;
        var step = Math.max(0.22, maxDepth / 6);
        for (var d = 0; d <= maxDepth + 1e-6; d += step) list.push({ depth: d, y: L.top + d * L.scale });
        return list;
      }
      var gap = Math.min(20, L.h / 10.5);
      return [-2, -1, 0, 1, 2].map(function (i) { return { depth: 0, y: L.top + i * gap }; });
    }

    function opts(x) {
      var o = { A: effA(), lambda: state.lambda, f: state.f };
      if (state.pulse != null) {
        var sigma = 0.38 * state.lambda;
        var s = (x - state.pulse) / sigma;
        o.env = Math.exp(-s * s);
      }
      return o;
    }
    function time() {
      if (state.pulse != null) return state.pulse / (state.f * state.lambda);
      return state.phase / (2 * Math.PI * state.f);
    }

    // Click canvas to choose which particle to track
    canvas.addEventListener('click', function (e) {
      if (state.mode === 'em') return;
      var L = layout();
      var rect = canvas.getBoundingClientRect();
      var cx = (e.clientX - rect.left) * (L.w / rect.width);
      var cy = (e.clientY - rect.top) * (L.h / rect.height);
      var t = time();
      var px = function (x) { return L.pad + x * L.scale; };

      if (state.mode === 'love') {
        var xPick = clamp((cx - L.pad) / L.scale, 0.3, WORLD - 0.3);
        var snappedX = Math.round(xPick / 0.25) * 0.25;
        state.customPick = { x: snappedX, depth: 0 };
        if (!state.track) { state.track = true; $('tw-track').checked = true; }
        draw();
        return;
      }

      var R = rows(L);
      var best = null, bestDist = Infinity;
      for (var xi = 0; xi <= WORLD + 1e-6; xi += 0.2) {
        for (var r = 0; r < R.length; r++) {
          var d = W.displace(state.mode, xi, R[r].depth, t, opts(xi));
          var pxX = px(xi + d.dx), pxY = R[r].y - d.dy * L.scale;
          var dist = Math.hypot(pxX - cx, pxY - cy);
          if (dist < bestDist) {
            bestDist = dist;
            best = { x: xi, depth: R[r].depth, row: r };
          }
        }
      }
      if (best) {
        state.customPick = best;
        if (!state.track) { state.track = true; $('tw-track').checked = true; }
        draw();
      }
    });

    function drawEmMode(L, P, t) {
      var c = colors;
      var px = function (x) { return L.pad + x * L.scale; };
      var midY = L.h * 0.52;
      var ampPx = Math.min(L.h * 0.3, effA() * L.scale * 1.45);
      // Oblique tilt vector for B-field (pointing down-left/up-right in depth)
      var bxSkew = 0.42, bySkew = 0.36;

      // Vacuum badge
      ctx.save();
      ctx.font = '700 11px system-ui, sans-serif';
      var badge = 'Vacuum · no medium particles needed';
      var bw = ctx.measureText(badge).width + 16;
      ctx.fillStyle = rgba(P.purple, 0.14);
      ctx.strokeStyle = rgba(P.purple, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(L.pad, 10, bw, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.purple;
      ctx.fillText(badge, L.pad + 8, 25);
      ctx.restore();

      // Propagation axis
      ctx.strokeStyle = rgba(c.text, 0.35);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px(0), midY);
      ctx.lineTo(px(WORLD), midY);
      ctx.stroke();

      // B-field vectors and envelope (drawn first, behind E-field)
      ctx.strokeStyle = rgba(P.teal, 0.55);
      ctx.lineWidth = 1.4;
      for (var xb = 0; xb <= WORLD + 1e-6; xb += 0.16) {
        var fB = W.emField(xb, t, opts(xb));
        var normB = effA() ? fB.B / effA() : 0;
        var ox = px(xb), oy = midY;
        var ex = ox - normB * ampPx * bxSkew;
        var ey = oy + normB * ampPx * bySkew;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.beginPath();
      for (var xb2 = 0; xb2 <= WORLD + 1e-6; xb2 += 0.04) {
        var fB2 = W.emField(xb2, t, opts(xb2));
        var nB2 = effA() ? fB2.B / effA() : 0;
        var x2 = px(xb2) - nB2 * ampPx * bxSkew;
        var y2 = midY + nB2 * ampPx * bySkew;
        if (xb2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
      }
      ctx.strokeStyle = P.teal;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // E-field vectors and envelope (vertical)
      ctx.strokeStyle = rgba(P.orange, 0.6);
      ctx.lineWidth = 1.4;
      for (var xe = 0; xe <= WORLD + 1e-6; xe += 0.16) {
        var fE = W.emField(xe, t, opts(xe));
        var normE = effA() ? fE.E / effA() : 0;
        var ex0 = px(xe), ey1 = midY - normE * ampPx;
        ctx.beginPath();
        ctx.moveTo(ex0, midY);
        ctx.lineTo(ex0, ey1);
        ctx.stroke();
        if (Math.abs(normE) > 0.22) {
          var dir = normE > 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(ex0 - 3, ey1 + dir * 5);
          ctx.lineTo(ex0, ey1);
          ctx.lineTo(ex0 + 3, ey1 + dir * 5);
          ctx.stroke();
        }
      }
      ctx.beginPath();
      for (var xe2 = 0; xe2 <= WORLD + 1e-6; xe2 += 0.04) {
        var fE2 = W.emField(xe2, t, opts(xe2));
        var nE2 = effA() ? fE2.E / effA() : 0;
        var xx = px(xe2), yy = midY - nE2 * ampPx;
        if (xe2 === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.strokeStyle = P.orange;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Legend & travel arrow
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillStyle = P.orange;
      ctx.fillText('E-field (vertical ↕)', L.pad, L.h - 10);
      ctx.fillStyle = P.teal;
      ctx.fillText('B-field (horizontal ⤢)', L.pad + 125, L.h - 10);
      ctx.fillStyle = P.orange;
      ctx.textAlign = 'right';
      ctx.fillText('wave travels →', L.w - L.pad, L.h - 10);
      ctx.textAlign = 'left';

      if (state.annotate) {
        var v = state.f * state.lambda;
        var firstCrest = state.pulse != null ? state.pulse : ((v * t) % state.lambda + state.lambda) % state.lambda;
        if (firstCrest + state.lambda <= WORLD) {
          drawDoubleArrow(ctx, px(firstCrest), midY - ampPx - 14, px(firstCrest + state.lambda), midY - ampPx - 14, P.blue, 'λ = ' + fmt(state.lambda, 1) + ' m', -7);
        }
        var ax = firstCrest <= WORLD ? firstCrest : 0.3 * WORLD;
        drawDoubleArrow(ctx, px(ax) + 8, midY, px(ax) + 8, midY - ampPx, P.green, 'A', -5);
      }
    }

    function drawLoveMode(L, P, t) {
      var c = colors;
      var px = function (x) { return L.pad + x * L.scale; };
      // Oblique projection of horizontal surface (x along travel, z across screen depth, d down)
      var surfTopY = 56;
      var surfBotY = L.h * 0.62;
      var zMid = (surfTopY + surfBotY) / 2;
      var shearPx = Math.min(28, effA() * L.scale * 0.95);
      var scaleZ = shearPx / (effA() || 1);

      // Ground surface polygon + cutaway front face
      ctx.fillStyle = rgba(P.gold, 0.1);
      ctx.fillRect(L.pad, surfTopY, L.w - L.pad * 2, surfBotY - surfTopY);
      ctx.fillStyle = rgba(P.amber, 0.14);
      ctx.fillRect(L.pad, surfBotY, L.w - L.pad * 2, L.h - 24 - surfBotY);

      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = rgba(c.text, 0.65);
      ctx.fillText('top view of ground surface (side-to-side shear)', L.pad + 4, surfTopY - 8);
      ctx.fillText('cutaway depth (shaking fades below)', L.pad + 4, L.h - 28);

      // Surface grid lines (sheared sideways by dz)
      var zRows = [-1.4, -0.7, 0, 0.7, 1.4];
      var zGap = (surfBotY - surfTopY) / 5.4;
      ctx.strokeStyle = rgba(P.gold, 0.45);
      ctx.lineWidth = 1.4;
      zRows.forEach(function (zr) {
        ctx.beginPath();
        for (var x = 0; x <= WORLD + 1e-6; x += 0.06) {
          var disp = W.displace('love', x, 0, t, opts(x));
          var Y = zMid + zr * zGap - disp.dz * scaleZ;
          if (x === 0) ctx.moveTo(px(x), Y); else ctx.lineTo(px(x), Y);
        }
        ctx.stroke();
      });

      // Surface dots + cutaway depth dots
      var xs = [];
      for (var x0 = 0; x0 <= WORLD + 1e-6; x0 += 0.25) xs.push(x0);
      ctx.fillStyle = rgba(c.text, 0.6);
      zRows.forEach(function (zr) {
        xs.forEach(function (x) {
          var disp = W.displace('love', x, 0, t, opts(x));
          var py = zMid + zr * zGap - disp.dz * scaleZ;
          ctx.beginPath();
          ctx.arc(px(x), py, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Depth cutaway shear layers
      var cutTop = surfBotY + 14;
      var cutBot = L.h - 36;
      var depthSteps = 3;
      for (var di = 0; di < depthSteps; di++) {
        var frac = di / (depthSteps - 1);
        var depthM = frac * 0.7 * state.lambda;
        var cy = cutTop + frac * (cutBot - cutTop);
        ctx.beginPath();
        for (var xc = 0; xc <= WORLD + 1e-6; xc += 0.08) {
          var dc = W.displace('love', xc, depthM, t, opts(xc));
          var yy = cy - dc.dz * scaleZ * 0.45;
          if (xc === 0) ctx.moveTo(px(xc), yy); else ctx.lineTo(px(xc), yy);
        }
        ctx.strokeStyle = rgba(P.amber, 0.7 - frac * 0.4);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Stylized building on the surface showing sideways foundation shake
      var bX = 0.66 * WORLD;
      var bDisp = W.displace('love', bX, 0, t, opts(bX));
      var bCenterX = px(bX);
      var bCenterY = zMid - bDisp.dz * scaleZ;
      ctx.save();
      ctx.fillStyle = rgba(P.blue, 0.24);
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bCenterX - 18, bCenterY - 14, 36, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.text;
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('house', bCenterX, bCenterY + 3);
      ctx.restore();

      // Tracked particle
      if (state.track) {
        var pickX = state.customPick ? state.customPick.x : 0.3 * WORLD;
        var now = W.displace('love', pickX, 0, t, opts(pickX));
        var later = W.displace('love', pickX, 0, t + 0.08 / state.f, opts(pickX));
        var pxX = px(pickX);
        var pxY = zMid - now.dz * scaleZ;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = rgba(c.accent, 0.85);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pxX, zMid - shearPx);
        ctx.lineTo(pxX, zMid + shearPx);
        ctx.stroke();
        ctx.setLineDash([]);
        // velocity arrow
        var vy = -(later.dz - now.dz) * scaleZ;
        if (Math.abs(vy) > 0.5) {
          var sgn = vy > 0 ? 1 : -1;
          var len = Math.min(24, 6 + Math.abs(vy) * 1.1);
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pxX, pxY);
          ctx.lineTo(pxX, pxY + sgn * len);
          ctx.lineTo(pxX - 4, pxY + sgn * (len - 5));
          ctx.moveTo(pxX, pxY + sgn * len);
          ctx.lineTo(pxX + 4, pxY + sgn * (len - 5));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(pxX, pxY, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = c.accent;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = c.bg;
        ctx.stroke();
      }

      ctx.fillStyle = P.orange;
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('wave travels →', L.w - L.pad, L.h - 8);
      ctx.textAlign = 'left';

      if (state.annotate) {
        var v = state.f * state.lambda;
        var firstCrest = state.pulse != null ? state.pulse : ((v * t) % state.lambda + state.lambda) % state.lambda;
        if (firstCrest + state.lambda <= WORLD) {
          drawDoubleArrow(ctx, px(firstCrest), surfTopY - 22, px(firstCrest + state.lambda), surfTopY - 22, P.blue, 'λ = ' + fmt(state.lambda, 1) + ' m', -6);
        }
      }
    }

    function draw() {
      var L = layout();
      var P = palette();
      var c = colors;
      ctx.clearRect(0, 0, L.w, L.h);
      var t = time();

      if (state.mode === 'em') {
        drawEmMode(L, P, t);
        return;
      }
      if (state.mode === 'love') {
        drawLoveMode(L, P, t);
        return;
      }

      var R = rows(L);
      var dx0 = 0.2;
      var xs = [];
      for (var x = 0; x <= WORLD + 1e-6; x += dx0) xs.push(x);
      var px = function (x) { return L.pad + x * L.scale; };

      // Surface fill + depth boundary guide lines (water / rayleigh)
      if (L.surface) {
        ctx.beginPath();
        ctx.moveTo(px(0), L.h);
        var fine = [];
        for (var xf = 0; xf <= WORLD + 1e-6; xf += 0.05) {
          var dd = W.displace(state.mode, xf, 0, t, opts(xf));
          fine.push([px(xf + dd.dx), L.top - dd.dy * L.scale]);
        }
        fine.forEach(function (pt) { ctx.lineTo(pt[0], pt[1]); });
        ctx.lineTo(px(WORLD), L.h);
        ctx.closePath();
        ctx.fillStyle = state.mode === 'water' ? rgba(P.blue, 0.14) : rgba(P.amber, 0.15);
        ctx.fill();
        ctx.beginPath();
        fine.forEach(function (pt, i) { if (i) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]); });
        ctx.strokeStyle = state.mode === 'water' ? P.blue : P.amber;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Depth reference guide (0.5 λ for water, 0.19 λ flip line for Rayleigh)
        var guideDepth = state.mode === 'water' ? 0.5 * state.lambda : 0.19 * state.lambda;
        var guideY = L.top + guideDepth * L.scale;
        if (guideY < L.h - 22) {
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = rgba(c.text, 0.28);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(L.pad, guideY);
          ctx.lineTo(L.w - L.pad, guideY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '600 10.5px system-ui, sans-serif';
          ctx.fillStyle = rgba(c.text, 0.65);
          ctx.fillText(
            state.mode === 'water' ? '0.5 λ — wave base (motion fades)' : '0.19 λ — orbits flip direction',
            L.pad + 4,
            guideY - 5
          );
          ctx.restore();
        }

        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillStyle = rgba(c.text, 0.6);
        ctx.fillText('air', L.pad + 4, 16);
        ctx.fillText(state.mode === 'water' ? 'water' : 'ground', L.pad + 4, L.h - 8);
      }

      // Longitudinal: shade compressions + draw synced pressure curve along bottom
      if (state.mode === 'longitudinal') {
        var k = 2 * Math.PI / state.lambda;
        for (var i = 0; i < xs.length - 1; i++) {
          var a = W.displace('longitudinal', xs[i], 0, t, opts(xs[i]));
          var b = W.displace('longitudinal', xs[i + 1], 0, t, opts(xs[i + 1]));
          var squeeze = -((b.dx - a.dx) / dx0) / (effA() * k || 1);
          if (squeeze > 0.05) {
            ctx.fillStyle = rgba(P.pink, 0.28 * squeeze);
            ctx.fillRect(px(xs[i] + a.dx), R[0].y - 12, Math.max(1, (xs[i + 1] + b.dx - xs[i] - a.dx) * L.scale), R[R.length - 1].y - R[0].y + 24);
          }
        }
        // Synced pressure / density graph below particles
        var graphMid = L.h * 0.78;
        var graphAmp = Math.min(26, L.h * 0.11);
        ctx.strokeStyle = rgba(c.text, 0.2);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(L.pad, graphMid);
        ctx.lineTo(L.w - L.pad, graphMid);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        for (var xg = 0; xg <= WORLD + 1e-6; xg += 0.05) {
          var oG = opts(xg);
          var dens = (oG.env == null ? 1 : oG.env) * Math.sin(k * xg - 2 * Math.PI * state.f * t);
          var yg = graphMid - dens * graphAmp;
          if (xg === 0) ctx.moveTo(px(xg), yg); else ctx.lineTo(px(xg), yg);
        }
        ctx.strokeStyle = P.pink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '600 10.5px system-ui, sans-serif';
        ctx.fillStyle = rgba(c.text, 0.65);
        ctx.fillText('pressure / density', L.pad + 4, graphMid - graphAmp - 4);
      }

      // Rope line for transverse
      if (state.mode === 'transverse') {
        ctx.beginPath();
        for (var xr = 0; xr <= WORLD + 1e-6; xr += 0.05) {
          var dr = W.displace('transverse', xr, 0, t, opts(xr));
          var yy = R[2].y - dr.dy * L.scale;
          if (xr === 0) ctx.moveTo(px(xr), yy); else ctx.lineTo(px(xr), yy);
        }
        ctx.strokeStyle = rgba(P.blue, 0.6);
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Particles
      ctx.fillStyle = rgba(c.text, 0.58);
      R.forEach(function (row) {
        xs.forEach(function (x) {
          var d = W.displace(state.mode, x, row.depth, t, opts(x));
          ctx.beginPath();
          ctx.arc(px(x + d.dx), row.y - d.dy * L.scale, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Crest / compression markers moving with the wave
      var v = state.f * state.lambda;
      var shift = state.mode === 'longitudinal' ? state.lambda / 4 : 0;
      var marks = [];
      if (state.pulse != null) marks.push(state.pulse + shift);
      else {
        var first = ((v * t + shift) % state.lambda + state.lambda) % state.lambda;
        for (var m = first; m <= WORLD; m += state.lambda) marks.push(m);
      }
      var markY = L.surface ? Math.max(12, L.top - effA() * L.scale - 22) : R[0].y - Math.max(effA() * L.scale, 12) - 12;
      ctx.fillStyle = P.orange;
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      marks.forEach(function (mx, idx) {
        if (mx < 0 || mx > WORLD) return;
        var X = px(mx);
        ctx.beginPath();
        ctx.moveTo(X - 6, markY - 8); ctx.lineTo(X + 6, markY - 8); ctx.lineTo(X, markY);
        ctx.fill();
        if (idx === 0 || (state.pulse == null && idx === 1 && marks[0] < 0.6)) {
          ctx.fillText(state.mode === 'longitudinal' ? 'compression' : 'crest', X, markY - 12);
        }
      });
      ctx.textAlign = 'right';
      ctx.fillText('wave travels →', L.w - L.pad, L.h - 8);
      ctx.textAlign = 'left';

      // Live λ and A anatomy brackets
      if (state.annotate) {
        var visibleMarks = marks.filter(function (mx) { return mx >= 0.05 && mx <= WORLD - 0.05; });
        if (visibleMarks.length >= 2) {
          var bracketY = Math.max(20, markY - 22);
          drawDoubleArrow(ctx, px(visibleMarks[0]), bracketY, px(visibleMarks[1]), bracketY, P.blue, 'λ = ' + fmt(state.lambda, 1) + ' m', -6);
        }
        var ax = visibleMarks[0] != null ? visibleMarks[0] : 0.45 * WORLD;
        var ampY0 = L.surface ? L.top : R[2].y;
        if (state.mode === 'longitudinal') {
          var aPx = effA() * L.scale;
          drawDoubleArrow(ctx, px(0.45 * WORLD), ampY0 - 26, px(0.45 * WORLD) + aPx, ampY0 - 26, P.green, 'A', -5);
        } else {
          var aTop = ampY0 - effA() * L.scale;
          drawDoubleArrow(ctx, px(ax) + 10, ampY0, px(ax) + 10, aTop, P.green, 'A', -5);
        }
      }

      // Followed particles
      if (state.track) {
        var picks;
        if (state.customPick) {
          picks = [state.customPick];
        } else if (L.surface) {
          picks = [
            { x: 0.3 * WORLD, depth: 0 },
            { x: 0.7 * WORLD, depth: state.mode === 'rayleigh' ? 0.38 * state.lambda : 0.18 * state.lambda }
          ];
        } else {
          picks = [{ x: 0.3 * WORLD, row: 2 }];
        }
        picks.forEach(function (pk, pIdx) {
          var row = pk.row != null ? R[pk.row] : null;
          var baseY = row ? row.y : L.top + (pk.depth || 0) * L.scale;
          if (baseY > L.h - 6) return;
          var o = { A: effA(), lambda: state.lambda, f: state.f };
          ctx.beginPath();
          for (var s = 0; s <= 64; s++) {
            var d = W.displace(state.mode, pk.x, pk.depth || 0, (s / 64) / state.f, o);
            var X = px(pk.x + d.dx), Y = baseY - d.dy * L.scale;
            if (s) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
          }
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = rgba(c.accent, 0.85);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
          // rest crosshair
          ctx.strokeStyle = rgba(c.text, 0.5);
          ctx.beginPath();
          ctx.moveTo(px(pk.x) - 5, baseY); ctx.lineTo(px(pk.x) + 5, baseY);
          ctx.moveTo(px(pk.x), baseY - 5); ctx.lineTo(px(pk.x), baseY + 5);
          ctx.stroke();
          var now = W.displace(state.mode, pk.x, pk.depth || 0, t, opts(pk.x));
          var later = W.displace(state.mode, pk.x, pk.depth || 0, t + 0.08 / state.f, opts(pk.x));
          var PX = px(pk.x + now.dx), PY = baseY - now.dy * L.scale;
          var vx = (later.dx - now.dx) * L.scale, vy = -(later.dy - now.dy) * L.scale;
          var mag = Math.hypot(vx, vy);
          if (mag > 0.5) {
            var len = Math.min(28, 6 + mag * 1.2);
            var ux = vx / mag, uy = vy / mag;
            ctx.strokeStyle = c.accent;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(PX, PY); ctx.lineTo(PX + ux * len, PY + uy * len);
            ctx.lineTo(PX + ux * (len - 6) - uy * 4, PY + uy * (len - 6) + ux * 4);
            ctx.moveTo(PX + ux * len, PY + uy * len);
            ctx.lineTo(PX + ux * (len - 6) + uy * 4, PY + uy * (len - 6) - ux * 4);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(PX, PY, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = c.accent;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = c.bg;
          ctx.stroke();

          if (L.surface && pIdx < 2) {
            var sense = W.orbitSense(state.mode, pk.depth || 0, o);
            ctx.font = '700 10.5px system-ui, sans-serif';
            ctx.fillStyle = c.accent;
            ctx.textAlign = 'center';
            ctx.fillText(sense, px(pk.x), baseY + Math.max(18, effA() * L.scale * 0.8) + 10);
            ctx.textAlign = 'left';
          }
        });
      }
    }

    var loop = Kit.loop(function (dt) {
      dt = Math.min(dt, 0.05);
      if (state.pulse != null) {
        state.pulse += state.f * state.lambda * dt;
        if (state.pulse > WORLD + 1.5 * state.lambda) state.pulse = WORLD + 1.5 * state.lambda;
      } else {
        state.phase = (state.phase + 2 * Math.PI * state.f * dt) % (2 * Math.PI * 1000);
      }
      draw();
    }, { el: Kit.stage(canvas) });

    listeners.push(draw);
    updateReadouts();
    setMode('transverse');
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) $('tw-play').click();
  })();

  /* ══ 2. Wave speeds comparison bars ══════════════════════════ */
  (function renderSpeeds() {
    var box = $('tw-speeds');
    if (!box || !W.MEDIUM_SPEEDS) return;
    var maxMech = 6000;
    W.MEDIUM_SPEEDS.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'tw-speed-row' + (item.kind === 'electromagnetic' ? ' is-em' : '');

      var label = document.createElement('span');
      label.className = 'tw-speed-label';
      label.textContent = item.label;

      var track = document.createElement('div');
      track.className = 'tw-speed-track';
      var fill = document.createElement('div');
      fill.className = 'tw-speed-fill';
      var pct = item.kind === 'electromagnetic' ? 100 : Math.max(5, Math.round((item.speed / maxMech) * 84));
      fill.style.width = pct + '%';
      track.appendChild(fill);

      var val = document.createElement('span');
      val.className = 'tw-speed-val';
      val.textContent = item.kind === 'electromagnetic'
        ? '~300,000,000 m/s'
        : item.speed.toLocaleString('en-US') + ' m/s';

      row.appendChild(label);
      row.appendChild(track);
      row.appendChild(val);
      box.appendChild(row);
    });
  })();

  /* ══ 3. Sorting activity (segmented pills) ═══════════════════ */
  (function sorter() {
    var grid = $('tw-sort-grid');
    if (!grid) return;
    var MEDIUM = [['mechanical', 'Mechanical'], ['electromagnetic', 'Electromagnetic']];
    var MOTION = [['transverse', 'Transverse'], ['longitudinal', 'Longitudinal'], ['surface', 'Surface']];
    var picks = {};

    function makePillGroup(itemId, kind, options, ariaLabel) {
      var grp = document.createElement('div');
      grp.className = 'tw-pill-group';
      grp.setAttribute('role', 'group');
      grp.setAttribute('aria-label', ariaLabel);
      options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tw-pill';
        btn.dataset.kind = kind;
        btn.dataset.value = opt[0];
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = opt[1];
        btn.addEventListener('click', function () {
          picks[itemId] = picks[itemId] || {};
          picks[itemId][kind] = opt[0];
          grp.querySelectorAll('.tw-pill').forEach(function (p) {
            p.setAttribute('aria-pressed', String(p === btn));
            p.classList.remove('is-right', 'is-wrong');
          });
          var card = grp.closest('.tw-sort-card');
          var why = card.querySelector('.tw-why');
          if (why) why.hidden = true;
          updateProgress();
        });
        grp.appendChild(btn);
      });
      return grp;
    }

    function updateProgress() {
      var answered = 0;
      W.SORT_ITEMS.forEach(function (it) {
        var pk = picks[it.id];
        if (pk && pk.medium && pk.motion) answered++;
      });
      $('tw-sort-progress').textContent = answered + ' of ' + W.SORT_ITEMS.length + ' answered';
    }

    W.SORT_ITEMS.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'tw-sort-card';
      card.dataset.id = item.id;
      var title = document.createElement('strong');
      title.textContent = item.label;
      var why = document.createElement('p');
      why.className = 'tw-why';
      why.hidden = true;
      card.appendChild(title);
      card.appendChild(makePillGroup(item.id, 'medium', MEDIUM, item.label + ': what carries it'));
      card.appendChild(makePillGroup(item.id, 'motion', MOTION, item.label + ': how it moves'));
      card.appendChild(why);
      grid.appendChild(card);
    });

    $('tw-sort-check').addEventListener('click', function () {
      var right = 0, answered = 0;
      grid.querySelectorAll('.tw-sort-card').forEach(function (card) {
        var id = card.dataset.id;
        var pk = picks[id] || {};
        var res = W.checkSort(id, pk.medium || '', pk.motion || '');
        var why = card.querySelector('.tw-why');
        card.querySelectorAll('.tw-pill').forEach(function (p) {
          p.classList.remove('is-right', 'is-wrong');
          if (p.getAttribute('aria-pressed') === 'true') {
            var ok = p.dataset.kind === 'medium' ? res.medium : res.motion;
            p.classList.add(ok ? 'is-right' : 'is-wrong');
          }
        });
        if (pk.medium && pk.motion) answered++;
        if (res.medium && res.motion) {
          right++;
          why.className = 'tw-why is-ok';
          why.textContent = '✓ ' + res.item.why;
          why.hidden = false;
        } else if (pk.medium || pk.motion) {
          var hints = [];
          if (!pk.medium) hints.push('Choose Mechanical or Electromagnetic.');
          else if (!res.medium) hints.push(res.item.hintMedium);
          if (!pk.motion) hints.push('Choose Transverse, Longitudinal, or Surface.');
          else if (!res.motion) hints.push(res.item.hintMotion);
          why.className = 'tw-why is-hint';
          why.textContent = 'Hint: ' + hints.join(' ');
          why.hidden = false;
        } else {
          why.hidden = true;
        }
      });
      var total = W.SORT_ITEMS.length;
      $('tw-sort-score').textContent = right + ' of ' + total + ' fully right' +
        (answered < total ? ' (' + (total - answered) + ' still to finish)' : right === total ? ' — every wave sorted!' : ' — fix the red pills and check again.');
    });

    $('tw-sort-reset').addEventListener('click', function () {
      picks = {};
      grid.querySelectorAll('.tw-pill').forEach(function (p) {
        p.setAttribute('aria-pressed', 'false');
        p.classList.remove('is-right', 'is-wrong');
      });
      grid.querySelectorAll('.tw-why').forEach(function (p) { p.hidden = true; });
      $('tw-sort-score').textContent = '';
      updateProgress();
    });
    updateProgress();
  })();

  /* ══ 4. Seismograph ════════════════════════════════════════════ */
  (function seismograph() {
    var canvas = $('tw-seis-canvas');
    if (!canvas) return;
    var view = null;
    view = Kit.canvas2d(canvas, { box: canvas.parentElement, onResize: function () { if (view) draw(); } });
    var ctx = view.ctx;
    var st = { km: 600, mystery: false, shown: Infinity, markers: [], hoverT: null, playId: null, lastT: null };
    var WAVES = [
      { key: 'p', label: 'P', amp: 0.22, period: 0.7, dur: 18, colorKey: 'pink' },
      { key: 's', label: 'S', amp: 0.5, period: 1.2, dur: 24, colorKey: 'blue' },
      { key: 'love', label: 'Love', amp: 0.75, period: 3.5, dur: 30, colorKey: 'gold' },
      { key: 'rayleigh', label: 'Rayleigh', amp: 1, period: 5, dur: 45, colorKey: 'teal' }
    ];
    function span() { return W.arrivals(st.km).rayleigh * 1.12 + 55; }
    function hash(n) { var s = Math.sin(n * 127.1 + st.km * 0.013) * 43758.5453; return s - Math.floor(s); }
    function motion(t) {
      var arr = W.arrivals(st.km);
      var y = (hash(Math.floor(t * 8)) - 0.5) * 0.04;
      var fade = Math.min(1, 300 / st.km);
      WAVES.forEach(function (wv, i) {
        var dt = t - arr[wv.key];
        if (dt < 0) return;
        var env = (1 - Math.exp(-dt * 3)) * Math.exp(-dt / wv.dur);
        y += wv.amp * (0.45 + 0.55 * fade) * env * Math.sin(2 * Math.PI * dt / wv.period + i) *
          (0.7 + 0.3 * Math.sin(dt * 1.7 + i * 2));
      });
      return y;
    }
    function geom() {
      var w = view.width, h = view.height, l = 38, r = 18;
      var raceTop = 8, raceH = 26, pillTop = 38, plotTop = 60, plotBot = h - 22;
      var mid = (plotTop + plotBot) / 2;
      var amp = (plotBot - plotTop) * 0.38;
      return { w: w, h: h, l: l, r: r, raceTop: raceTop, raceH: raceH, pillTop: pillTop, plotTop: plotTop, plotBot: plotBot, mid: mid, amp: amp, T: span(), plotW: w - l - r };
    }
    function draw() {
      var G = geom(), c = colors, P = palette();
      ctx.clearRect(0, 0, G.w, G.h);
      var tx = function (t) { return G.l + (t / G.T) * G.plotW; };
      var arr = W.arrivals(st.km);
      var end = Math.min(G.T, st.shown);

      // ── Wavefront Race Strip (Fault -> Station) ──
      var raceY = G.raceTop + 13;
      var raceL = G.l + 32, raceR = G.w - G.r - 42;
      ctx.strokeStyle = rgba(c.text, 0.25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(raceL, raceY);
      ctx.lineTo(raceR, raceY);
      ctx.stroke();
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillStyle = rgba(c.text, 0.65);
      ctx.textAlign = 'right';
      ctx.fillText('Fault', raceL - 6, raceY + 3.5);
      ctx.textAlign = 'left';
      ctx.fillText('Station', raceR + 6, raceY + 3.5);

      var simT = isFinite(st.shown) ? st.shown : G.T;
      WAVES.forEach(function (wv) {
        var frac = Math.min(1, simT / arr[wv.key]);
        var rx = raceL + frac * (raceR - raceL);
        ctx.fillStyle = P[wv.colorKey];
        ctx.beginPath();
        ctx.arc(rx, raceY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // ── Time grid ──
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      var step = G.T > 400 ? 60 : G.T > 200 ? 30 : 10;
      for (var s = 0; s <= G.T; s += step) {
        ctx.strokeStyle = rgba(c.text, s % (step * 3) === 0 ? 0.18 : 0.08);
        ctx.beginPath(); ctx.moveTo(tx(s), G.plotTop); ctx.lineTo(tx(s), G.plotBot); ctx.stroke();
        ctx.fillStyle = rgba(c.text, 0.65);
        ctx.fillText(s + ' s', tx(s), G.h - 6);
      }
      for (var ss = 0; ss <= G.T; ss += step / 5) {
        ctx.strokeStyle = rgba(c.text, 0.2);
        ctx.beginPath(); ctx.moveTo(tx(ss), G.plotBot); ctx.lineTo(tx(ss), G.plotBot + 4); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = rgba(c.text, 0.65);
      ctx.fillText('quake', 4, G.mid - 5);
      ctx.fillText('t = 0', 4, G.mid + 10);

      // ── Seismogram trace ──
      ctx.beginPath();
      var n = Math.ceil(G.plotW * 1.5);
      for (var i = 0; i <= n; i++) {
        var t = (i / n) * G.T;
        if (t > end) break;
        var y = G.mid - motion(t) * G.amp;
        if (i) ctx.lineTo(tx(t), y); else ctx.moveTo(tx(t), y);
      }
      ctx.strokeStyle = c.text;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Live ground deflection meter on right edge
      var currentDeflect = end < G.T ? motion(end) : 0;
      var needleY = G.mid - currentDeflect * G.amp;
      ctx.fillStyle = rgba(c.text, 0.2);
      ctx.fillRect(G.w - 10, G.plotTop + 4, 4, G.plotBot - G.plotTop - 8);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(G.w - 8, needleY, 4, 0, Math.PI * 2);
      ctx.fill();

      if (end < G.T) {
        ctx.fillStyle = c.accent;
        ctx.beginPath(); ctx.arc(tx(end), G.mid - motion(end) * G.amp, 4, 0, Math.PI * 2); ctx.fill();
      }

      // ── Arrival pills in dedicated band above trace ──
      if (!st.mystery) {
        WAVES.forEach(function (wv, idx) {
          var tA = arr[wv.key];
          if (tA > end) return;
          var X = tx(tA);
          var col = P[wv.colorKey];
          var pillY = idx % 2 === 0 ? G.pillTop : G.pillTop + 14;
          ctx.strokeStyle = col;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(X, pillY + 12); ctx.lineTo(X, G.plotBot); ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = '700 10.5px system-ui, sans-serif';
          var tw = ctx.measureText(wv.label).width + 10;
          var pxBox = Math.min(G.w - tw - 4, Math.max(G.l, X - tw / 2));
          ctx.fillStyle = rgba(col, 0.16);
          ctx.beginPath();
          ctx.roundRect(pxBox, pillY, tw, 13, 4);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.textAlign = 'center';
          ctx.fillText(wv.label, pxBox + tw / 2, pillY + 10);
          ctx.textAlign = 'left';
        });
      }

      // ── Hover crosshair ──
      if (st.hoverT != null) {
        var HX = tx(st.hoverT);
        ctx.strokeStyle = rgba(c.text, 0.32);
        ctx.setLineDash([2, 2]);
        ctx.beginPath(); ctx.moveTo(HX, G.plotTop); ctx.lineTo(HX, G.plotBot); ctx.stroke();
        ctx.setLineDash([]);
        var htLabel = fmt(st.hoverT, 1) + ' s';
        ctx.font = '700 10.5px system-ui, sans-serif';
        var htw = ctx.measureText(htLabel).width + 8;
        var hbx = clamp(HX - htw / 2, G.l, G.w - htw - 6);
        ctx.fillStyle = c.bg;
        ctx.strokeStyle = rgba(c.text, 0.35);
        ctx.beginPath();
        ctx.roundRect(hbx, G.plotBot - 18, htw, 15, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.text;
        ctx.fillText(htLabel, hbx + 4, G.plotBot - 7);
      }

      // ── Measuring markers ──
      st.markers.forEach(function (tM, i) {
        var X = tx(tM);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X, G.plotTop); ctx.lineTo(X, G.plotBot); ctx.stroke();
        ctx.fillStyle = c.accent;
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText(String(i + 1), X + 3, G.plotBot - 6);
      });
      ctx.lineWidth = 1;
    }

    function readouts() {
      var m = st.markers;
      $('tw-seis-m1').textContent = m[0] != null ? fmt(m[0], 1) + ' s' : '–';
      $('tw-seis-m2').textContent = m[1] != null ? fmt(m[1], 1) + ' s' : '–';
      $('tw-seis-gap').textContent = m.length === 2 ? fmt(Math.abs(m[1] - m[0]), 1) + ' s' : '–';
      var a = W.arrivals(st.km);
      $('tw-seis-sp').textContent = st.mystery ? '?' : fmt(a.s - a.p, 1) + ' s → ' + Math.round(W.distanceFromLag(a.s - a.p)) + ' km';
      $('tw-seis-dist-out').textContent = st.mystery ? '???' : st.km + ' km';
    }

    function timeAtEvent(e) {
      var G = geom();
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (G.w / rect.width);
      return clamp(((x - G.l) / G.plotW) * G.T, 0, G.T);
    }

    canvas.addEventListener('pointermove', function (e) {
      st.hoverT = timeAtEvent(e);
      draw();
    });
    canvas.addEventListener('pointerleave', function () {
      st.hoverT = null;
      draw();
    });
    canvas.addEventListener('click', function (e) {
      var t = timeAtEvent(e);
      if (st.markers.length >= 2) st.markers = [];
      st.markers.push(t);
      readouts(); draw();
    });
    $('tw-seis-clear').addEventListener('click', function () {
      st.markers = [];
      readouts(); draw();
    });
    $('tw-seis-dist').addEventListener('input', function (e) {
      st.km = parseInt(e.target.value, 10);
      st.markers = [];
      readouts(); draw();
    });
    function play() {
      st.shown = 0;
      st.lastT = null;
      Kit.frame.cancel(canvas, st.playId);
      var speed = span() / 9;
      function step(ts) {
        if (st.lastT == null) st.lastT = ts;
        st.shown += Math.min(0.05, (ts - st.lastT) / 1000) * speed;
        st.lastT = ts;
        draw();
        if (st.shown < span()) st.playId = Kit.frame(canvas, step);
        else { st.shown = Infinity; draw(); }
      }
      st.playId = Kit.frame(canvas, step);
    }
    $('tw-seis-play').addEventListener('click', play);

    function rollMystery() {
      st.km = 10 * Math.round((120 + Math.random() * 1080) / 10);
      st.markers = [];
      st.shown = Infinity;
      $('tw-mystery-fb').textContent = '';
      $('tw-mystery-km').value = '';
      readouts(); draw();
    }
    $('tw-seis-mystery').addEventListener('click', function () {
      st.mystery = !st.mystery;
      this.textContent = st.mystery ? '✕ End mystery' : '🔍 Mystery quake';
      $('tw-mystery').hidden = !st.mystery;
      $('tw-seis-dist').disabled = st.mystery;
      $('tw-seis-mode-label').textContent = st.mystery ? 'Mystery quake' : 'Seismograph';
      if (st.mystery) rollMystery();
      else {
        st.km = parseInt($('tw-seis-dist').value, 10);
        st.markers = [];
        st.shown = Infinity;
        $('tw-mystery-fb').textContent = '';
        readouts(); draw();
      }
    });
    $('tw-mystery-new').addEventListener('click', rollMystery);

    function checkMystery() {
      var guess = parseFloat($('tw-mystery-km').value);
      var fb = $('tw-mystery-fb');
      if (!isFinite(guess)) { fb.textContent = 'Type a distance in km.'; fb.className = 'tw-feedback err'; return; }
      var a = W.arrivals(st.km);
      var err = Math.abs(guess - st.km) / st.km;
      var gap = fmt(a.s - a.p, 1);
      if (err <= 0.1) {
        fb.textContent = '✓ Yes! It was ' + st.km + ' km away (S − P gap ' + gap + ' s).';
        fb.className = 'tw-feedback ok';
      } else {
        fb.textContent = (guess < st.km ? 'Too close. ' : 'Too far. ') + 'Check your markers sit on the first wiggle of P and S, then multiply the gap by 8.4.';
        fb.className = 'tw-feedback err';
      }
    }
    $('tw-mystery-check').addEventListener('click', checkMystery);
    $('tw-mystery-km').addEventListener('keydown', function (e) { if (e.key === 'Enter') checkMystery(); });
    listeners.push(draw);
    readouts();
    draw();
  })();

  /* ══ 5. Earth interior & seismic shadow zones ═════════════════ */
  (function earthShadow() {
    var canvas = $('tw-earth-canvas');
    if (!canvas) return;
    var view = null;
    view = Kit.canvas2d(canvas, { box: canvas.parentElement, onResize: function () { if (view) draw(); } });
    var ctx = view.ctx;
    var angleSlider = $('tw-earth-angle');
    var pCheck = $('tw-earth-p');
    var sCheck = $('tw-earth-s');
    var st = { angle: parseInt(angleSlider.value, 10) || 120, showP: true, showS: true, dragging: false };

    function ptAt(cx, cy, r, deg) {
      // deg = 0 is top (epicentre); positive runs clockwise down the right side
      var rad = (deg - 90) * Math.PI / 180;
      return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    }

    function drawCurvedRay(cx, cy, r, degStart, degEnd, bend, color, dashed) {
      var a = ptAt(cx, cy, r, degStart);
      var b = ptAt(cx, cy, r, degEnd);
      var midDeg = (degStart + degEnd) / 2;
      var ctrl = ptAt(cx, cy, r * bend, midDeg);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      var w = view.width, h = view.height, c = colors, P = palette();
      ctx.clearRect(0, 0, w, h);
      var cx = w * 0.5, cy = h * 0.51;
      var R = Math.min(w * 0.36, h * 0.42);
      var rOuter = R * (W.EARTH_LAYERS.outerCore / W.EARTH_LAYERS.radius);
      var rInner = R * (W.EARTH_LAYERS.innerCore / W.EARTH_LAYERS.radius);

      // Shadow zone outer ring highlights
      var drawArcBand = function (d0, d1, col) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, R + 6, (d0 - 90) * Math.PI / 180, (d1 - 90) * Math.PI / 180);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, R + 6, (-d1 - 90) * Math.PI / 180, (-d0 - 90) * Math.PI / 180);
        ctx.stroke();
        ctx.restore();
      };

      if (st.showS) drawArcBand(104, 180, rgba(P.blue, 0.28));
      if (st.showP) drawArcBand(104, 140, rgba(P.pink, 0.32));

      // Earth layers: Mantle, Liquid Outer Core, Solid Inner Core
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = rgba(P.amber, 0.14); ctx.fill();
      ctx.strokeStyle = rgba(c.text, 0.55); ctx.lineWidth = 2; ctx.stroke();

      ctx.beginPath(); ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.fillStyle = rgba(P.orange, 0.25); ctx.fill();
      ctx.strokeStyle = P.orange; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.beginPath(); ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
      ctx.fillStyle = rgba(P.gold, 0.48); ctx.fill();
      ctx.strokeStyle = P.gold; ctx.lineWidth = 1.5; ctx.stroke();

      // S-waves (mantle only, up to 104° on both sides)
      if (st.showS) {
        [24, 48, 74, 102].forEach(function (deg, i) {
          var bend = 0.85 - i * 0.11;
          drawCurvedRay(cx, cy, R, 0, deg, bend, rgba(P.blue, 0.72), true);
          drawCurvedRay(cx, cy, R, 0, -deg, bend, rgba(P.blue, 0.72), true);
        });
      }

      // P-waves (direct to 104°, plus core-refracted 140°..180°)
      if (st.showP) {
        [22, 46, 72, 103].forEach(function (deg, i) {
          var bend = 0.86 - i * 0.11;
          drawCurvedRay(cx, cy, R, 0, deg, bend, rgba(P.pink, 0.78), false);
          drawCurvedRay(cx, cy, R, 0, -deg, bend, rgba(P.pink, 0.78), false);
        });
        [142, 160, 176].forEach(function (deg) {
          var side = deg > 170 ? 1 : 0.75;
          var enter = ptAt(cx, cy, R, 0);
          var c1 = ptAt(cx, cy, rOuter, 26 * side);
          var c2 = ptAt(cx, cy, rOuter, deg - 24 * side);
          var exit = ptAt(cx, cy, R, deg);
          ctx.strokeStyle = rgba(P.pink, 0.78);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(enter.x, enter.y);
          ctx.quadraticCurveTo(c1.x, c1.y, c2.x, c2.y);
          ctx.lineTo(exit.x, exit.y);
          ctx.stroke();

          var c1L = ptAt(cx, cy, rOuter, -26 * side);
          var c2L = ptAt(cx, cy, rOuter, -deg + 24 * side);
          var exitL = ptAt(cx, cy, R, -deg);
          ctx.beginPath();
          ctx.moveTo(enter.x, enter.y);
          ctx.quadraticCurveTo(c1L.x, c1L.y, c2L.x, c2L.y);
          ctx.lineTo(exitL.x, exitL.y);
          ctx.stroke();
        });
      }

      // Layer labels (with subtle text halo for legibility over ray lines)
      ctx.save();
      ctx.font = '700 10.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = rgba(c.bg, 0.85);
      ctx.fillStyle = c.text;
      var drawHaloText = function (txt, x, y) { ctx.strokeText(txt, x, y); ctx.fillText(txt, x, y); };
      drawHaloText('Mantle (solid)', cx, cy - rOuter - (R - rOuter) * 0.42);
      drawHaloText('Liquid outer core', cx, cy + rInner + (rOuter - rInner) * 0.55);
      drawHaloText('Inner core', cx, cy + 4);
      ctx.restore();

      // Epicentre star at top (0°)
      var epi = ptAt(cx, cy, R, 0);
      ctx.fillStyle = P.orange;
      ctx.beginPath(); ctx.arc(epi.x, epi.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c.bg; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = P.orange;
      ctx.fillText('Quake (0°)', epi.x, epi.y - 11);

      // Angle ticks 104° and 140°
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillStyle = rgba(c.text, 0.7);
      [104, 140].forEach(function (dg) {
        var pt = ptAt(cx, cy, R + 16, dg);
        ctx.textAlign = 'left';
        ctx.fillText(dg + '°', pt.x, pt.y + 3);
      });

      // Station marker at st.angle
      var stPt = ptAt(cx, cy, R + 3, st.angle);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(stPt.x, stPt.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.bg;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = st.angle > 15 ? 'left' : 'center';
      ctx.fillText('Station (' + st.angle + '°)', stPt.x + (st.angle > 15 ? 11 : 0), stPt.y + (st.angle > 15 ? 4 : -11));

      // Legend on left
      ctx.textAlign = 'left';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = P.pink;
      ctx.fillText('— P-wave (solid & liquid)', 10, 18);
      ctx.fillStyle = P.blue;
      ctx.fillText('-- S-wave (solid only)', 10, 34);
    }

    function updateReadouts() {
      var info = W.shadowZoneAt(st.angle);
      $('tw-earth-angle-out').textContent = st.angle + '°';
      $('tw-earth-deg').textContent = st.angle + '°';
      $('tw-earth-p-stat').textContent = info.p ? 'Arrives' : 'Blocked (shadow)';
      $('tw-earth-s-stat').textContent = info.s ? 'Arrives' : 'Blocked (shadow)';
      $('tw-earth-zone').textContent = info.zone === 'direct' ? 'Direct zone' : info.zone === 'shadow' ? '104°–140° shadow' : 'S-shadow only';
      $('tw-earth-caption').innerHTML = '<strong>' + info.label + ':</strong> ' + info.detail;
      draw();
    }

    function setAngleFromPointer(e) {
      var w = view.width, h = view.height;
      var cx = w * 0.5, cy = h * 0.51;
      var rect = canvas.getBoundingClientRect();
      var px = (e.clientX - rect.left) * (w / rect.width);
      var py = (e.clientY - rect.top) * (h / rect.height);
      var deg = Math.atan2(py - cy, px - cx) * 180 / Math.PI + 90;
      deg = ((deg % 360) + 360) % 360;
      if (deg > 180) deg = 360 - deg;
      st.angle = Math.round(clamp(deg, 0, 180));
      angleSlider.value = String(st.angle);
      updateReadouts();
    }

    canvas.addEventListener('pointerdown', function (e) {
      st.dragging = true;
      canvas.setPointerCapture(e.pointerId);
      setAngleFromPointer(e);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (st.dragging) setAngleFromPointer(e);
    });
    canvas.addEventListener('pointerup', function () { st.dragging = false; });
    canvas.addEventListener('pointercancel', function () { st.dragging = false; });

    angleSlider.addEventListener('input', function () {
      st.angle = parseInt(angleSlider.value, 10);
      updateReadouts();
    });
    pCheck.addEventListener('change', function () { st.showP = pCheck.checked; draw(); });
    sCheck.addEventListener('change', function () { st.showS = sCheck.checked; draw(); });
    listeners.push(draw);
    updateReadouts();
  })();

  /* ══ 6. Electromagnetic spectrum ═══════════════════════════════ */
  (function spectrum() {
    var canvas = $('tw-em-canvas');
    if (!canvas) return;
    var view = null;
    view = Kit.canvas2d(canvas, { box: canvas.parentElement, onResize: function () { if (view) draw(); } });
    var ctx = view.ctx;
    var LOG_MAX = 4, LOG_MIN = -12; // 10 km down to 1 pm
    var slider = $('tw-em');
    var landmarksBox = $('tw-em-landmarks');
    var dragging = false;

    function lambdaAt(u) { return Math.pow(10, LOG_MAX - (LOG_MAX - LOG_MIN) * u); }
    function uOf(lambda) { return (LOG_MAX - Math.log10(lambda)) / (LOG_MAX - LOG_MIN); }

    if (landmarksBox && W.EM_LANDMARKS) {
      W.EM_LANDMARKS.forEach(function (lm) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tw-landmark';
        btn.dataset.lambda = String(lm.lambda);
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = lm.label;
        btn.addEventListener('click', function () {
          var u = clamp(uOf(lm.lambda), 0, 1);
          slider.value = String(Math.round(u * 1000));
          update();
        });
        landmarksBox.appendChild(btn);
      });
    }

    function draw() {
      var w = view.width, h = view.height, c = colors, l = 12, r = 12, pw = w - l - r;
      var X = function (u) { return l + u * pw; };
      ctx.clearRect(0, 0, w, h);
      var barTop = 62, barH = 34;

      W.EM_BANDS.forEach(function (b) {
        var u0 = Math.max(0, uOf(Math.min(b.max, Math.pow(10, LOG_MAX))));
        var u1 = Math.min(1, uOf(Math.max(b.min, Math.pow(10, LOG_MIN))));
        if (b.id === 'visible') {
          for (var px = Math.floor(X(u0)); px <= Math.ceil(X(u1)); px++) {
            var lam = lambdaAt((px - l) / pw);
            ctx.fillStyle = W.visibleColor(lam) || b.color;
            ctx.fillRect(px, barTop, 1, barH);
          }
        } else {
          ctx.fillStyle = rgba(b.color, 0.28);
          ctx.fillRect(X(u0), barTop, X(u1) - X(u0), barH);
          ctx.strokeStyle = rgba(c.text, 0.25);
          ctx.strokeRect(X(u0) + 0.5, barTop + 0.5, X(u1) - X(u0) - 1, barH - 1);
          var short = { radio: 'Radio', microwave: 'Micro', ir: 'IR', uv: 'UV', xray: 'X-ray', gamma: 'Gamma' }[b.id];
          var bw = X(u1) - X(u0);
          ctx.fillStyle = c.text;
          ctx.font = '700 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          var label = bw > 70 ? b.name : short;
          if (ctx.measureText(label).width < bw - 4) ctx.fillText(label, (X(u0) + X(u1)) / 2, barTop + barH / 2 + 4);
        }
      });

      // Illustrative wave getting shorter to the right
      ctx.beginPath();
      var phase = 0;
      for (var px2 = 0; px2 <= pw; px2++) {
        var u = px2 / pw;
        var lpx = 70 * Math.pow(0.035, u);
        phase += 2 * Math.PI / lpx;
        var y = 30 + 14 * Math.sin(phase);
        if (px2) ctx.lineTo(l + px2, y); else ctx.moveTo(l + px2, y);
      }
      ctx.strokeStyle = rgba(c.text, 0.55);
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Decade ticks
      ctx.font = '10px system-ui, sans-serif';
      for (var e = LOG_MAX; e >= LOG_MIN; e -= 2) {
        var xx = X(uOf(Math.pow(10, e)));
        ctx.fillStyle = rgba(c.text, 0.65);
        ctx.fillRect(xx, barTop + barH, 1, 5);
        ctx.textAlign = e === LOG_MAX ? 'left' : e === LOG_MIN ? 'right' : 'center';
        ctx.fillText(W.formatLength(Math.pow(10, e)), xx, barTop + barH + 17);
      }
      ctx.textAlign = 'left';
      ctx.fillText('long waves · low frequency', l, h - 6);
      ctx.textAlign = 'right';
      ctx.fillText('short waves · high frequency', w - r, h - 6);

      // Marker
      var um = slider.value / 1000;
      var mx = X(um);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(mx, barTop - 2); ctx.lineTo(mx - 7, barTop - 12); ctx.lineTo(mx + 7, barTop - 12);
      ctx.fill();
      ctx.fillRect(mx - 1, barTop, 2, barH);
    }

    function setSliderFromPointer(e) {
      var w = view.width, l = 12, r = 12, pw = w - l - r;
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (w / rect.width);
      var u = clamp((x - l) / pw, 0, 1);
      slider.value = String(Math.round(u * 1000));
      update();
    }
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      setSliderFromPointer(e);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (dragging) setSliderFromPointer(e);
    });
    canvas.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointercancel', function () { dragging = false; });

    function update() {
      var lambda = lambdaAt(slider.value / 1000);
      var band = W.emBand(lambda);
      var ev = W.photonEnergyEv(lambda);
      var safety = W.ionizingClass(lambda);
      $('tw-em-out').textContent = W.formatLength(lambda);
      $('tw-em-band').textContent = band.name;
      $('tw-em-f').textContent = W.formatFrequency(W.C / lambda);
      $('tw-em-energy').textContent = W.formatEnergy(ev);
      var safetyEl = $('tw-em-safety');
      safetyEl.dataset.safety = safety;
      safetyEl.textContent = safety === 'ionizing'
        ? 'Ionizing (high energy)'
        : safety === 'uv-hazard'
          ? 'UV skin/eye hazard'
          : 'Non-ionizing';
      $('tw-em-size').textContent = band.size;
      $('tw-em-example').textContent = band.example + '.';
      slider.setAttribute('aria-valuetext', W.formatLength(lambda) + ', ' + band.name);

      // Highlight nearest landmark if close
      if (landmarksBox) {
        var curLog = Math.log10(lambda);
        landmarksBox.querySelectorAll('.tw-landmark').forEach(function (btn) {
          var lmLog = Math.log10(parseFloat(btn.dataset.lambda));
          btn.setAttribute('aria-pressed', String(Math.abs(curLog - lmLog) < 0.08));
        });
      }

      // Zoomed visible strip pointer (750 nm on left -> 380 nm on right)
      var pin = $('tw-vis-pin');
      if (pin) {
        var nm = lambda * 1e9;
        if (nm >= 380 && nm <= 750) {
          var frac = (750 - nm) / (750 - 380);
          pin.style.left = (frac * 100).toFixed(2) + '%';
          pin.hidden = false;
        } else {
          pin.hidden = true;
        }
      }

      draw();
    }
    slider.addEventListener('input', update);
    listeners.push(draw);
    update();
  })();

  /* ══ 7. Practice ═══════════════════════════════════════════════ */
  (function practice() {
    var scoreEl = $('tw-practice-score');
    var problems = Array.prototype.slice.call(document.querySelectorAll('.tw-problem'));
    var checkable = problems.filter(function (p) { return p.querySelector('[data-check]') || p.dataset.choice; });

    function updateScore() {
      var solved = checkable.filter(function (p) { return p.dataset.solved === 'true'; }).length;
      if (scoreEl) scoreEl.textContent = solved + ' / ' + checkable.length + ' solved';
    }

    problems.forEach(function (prob) {
      var fb = prob.querySelector('.tw-feedback');
      var hint = prob.querySelector('.tw-hint');
      var hintBtn = prob.querySelector('[data-hint-btn]');
      if (hintBtn && hint) {
        hintBtn.addEventListener('click', function () {
          hint.hidden = !hint.hidden;
          hintBtn.textContent = hint.hidden ? 'Hint' : 'Hide hint';
        });
      }

      var checkBtn = prob.querySelector('[data-check]');
      if (checkBtn) {
        var input = prob.querySelector('input');
        var check = function () {
          var v = parseFloat(String(input.value).replace(/,/g, ''));
          var want = parseFloat(prob.dataset.answer), tol = parseFloat(prob.dataset.tol || '0.02');
          if (!isFinite(v)) { fb.textContent = 'Type a number first.'; fb.className = 'tw-feedback err'; return; }
          var ok = Math.abs(v - want) <= Math.abs(want) * tol;
          prob.dataset.solved = ok ? 'true' : 'false';
          fb.textContent = ok ? '✓ Correct' : '✗ Not quite. Check the hint.';
          fb.className = 'tw-feedback ' + (ok ? 'ok' : 'err');
          if (hint) { hint.hidden = false; if (hintBtn) hintBtn.textContent = 'Hide hint'; }
          updateScore();
        };
        checkBtn.addEventListener('click', check);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
      }
      if (prob.dataset.choice) {
        prob.querySelectorAll('.tw-choices button').forEach(function (b) {
          b.addEventListener('click', function () {
            prob.querySelectorAll('.tw-choices button').forEach(function (o) { o.classList.remove('is-right', 'is-wrong'); });
            var ok = b.dataset.value === prob.dataset.choice;
            b.classList.add(ok ? 'is-right' : 'is-wrong');
            prob.dataset.solved = ok ? 'true' : 'false';
            fb.textContent = ok ? '✓ Correct' : '✗ Try again.';
            fb.className = 'tw-feedback ' + (ok ? 'ok' : 'err');
            if (ok && hint) { hint.hidden = false; if (hintBtn) hintBtn.textContent = 'Hide hint'; }
            updateScore();
          });
        });
      }
    });
    updateScore();
  })();
})();
