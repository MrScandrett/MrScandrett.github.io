/* FourierKit: shared pieces for the Fourier Series lesson's studio and labs
 * (wave catalogue, partial sums, 2D complex DFT, winding transform, heat diffusion,
 * Gibbs windowing, canvas sizing, on-screen-only animation loop, one shared AudioContext).
 * Tested in tests/fourier-kit.test.mjs. */
  var FourierKit = (function () {
    var TAU = Math.PI * 2;
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* Wrap an angle into (−π, π]. */
    function wrap(x) {
      var w = ((x + Math.PI) % TAU + TAU) % TAU - Math.PI;
      return w;
    }

    /* Size a canvas to its container at device resolution and hand back a
       cleared, correctly scaled 2D context in CSS pixels. */
    function fit(canvas, cssH) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var host = canvas.parentElement;
      var w = Math.max(160, Math.round((host && host.clientWidth) || canvas.clientWidth || 320));
      var h = cssH != null ? cssH : Math.max(120, Math.round((host && host.clientHeight) || canvas.clientHeight || 240));
      var pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
        canvas.style.height = h + 'px';
      }
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return { ctx: ctx, w: w, h: h };
    }

    /* Redraw whenever the canvas's container actually changes width.
       A plain window resize listener is not enough: opening the side
       panel narrows the content column without resizing the window,
       which would leave any off-screen canvas stretched at its old
       width until something else happened to redraw it. */
    function onResize(canvas, fn) {
      var host = canvas.parentElement || canvas;
      var lastW = -1;
      function check() {
        var w = Math.round(host.clientWidth);
        if (w === lastW || w === 0) return;
        lastW = w;
        fn();
      }
      if ('ResizeObserver' in window) {
        new ResizeObserver(check).observe(host);
      }
      window.addEventListener('resize', function () { lastW = -1; check(); });
    }

    /* An animation loop that only burns frames while its element is on
       screen and the tab is visible. Six labs on one page makes this
       the difference between a smooth page and a hot laptop. */
    function loop(el, draw) {
      var running = false, id = null, last = 0, wanted = false, forced = false;
      function frame(now) {
        id = requestAnimationFrame(frame);
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        draw(dt);
      }
      function start() {
        if (running) return;
        running = true; last = 0;
        id = requestAnimationFrame(frame);
      }
      function stop() {
        running = false;
        if (id) cancelAnimationFrame(id);
        id = null;
      }
      function sync() {
        if ((wanted || forced) && !document.hidden) start(); else stop();
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { wanted = e.isIntersecting; });
          sync();
        }, { rootMargin: '140px' }).observe(el);
      } else {
        wanted = true;
      }
      document.addEventListener('visibilitychange', sync);
      sync();
      return {
        sync: sync,
        force: function (v) { forced = v; sync(); },
        isVisible: function () { return wanted; }
      };
    }

    /* ── Waveform catalogue ──────────────────────────────
       Every harmonic is expressed the same way — amplitude
       and phase — so one renderer can draw sine-only waves
       (square/triangle/saw) and cosine ones (pulse/rectified) alike.
       Term value = amp · sin(n·x + phase).
    ─────────────────────────────────────────────────────── */
    var WAVES = {
      square: {
        label: 'Square',
        dc: function () { return 0; },
        harmonic: function (n) {
          return (n % 2) ? { n: n, amp: 4 / (Math.PI * n), phase: 0 } : null;
        },
        target: function (x) { return wrap(x) >= 0 ? 1 : -1; }
      },
      triangle: {
        label: 'Triangle',
        dc: function () { return 0; },
        harmonic: function (n) {
          if (n % 2 === 0) return null;
          var k = (n - 1) / 2;
          return { n: n, amp: 8 / (Math.PI * Math.PI * n * n), phase: (k % 2 === 0) ? 0 : Math.PI };
        },
        target: function (x) { return (2 / Math.PI) * Math.asin(Math.sin(x)); }
      },
      sawtooth: {
        label: 'Sawtooth',
        dc: function () { return 0; },
        harmonic: function (n) {
          return { n: n, amp: 2 / (Math.PI * n), phase: (n % 2 === 1) ? 0 : Math.PI };
        },
        target: function (x) { return wrap(x) / Math.PI; }
      },
      pulse: {
        label: 'Pulse',
        dc: function (duty) { return 2 * duty - 1; },
        harmonic: function (n, duty) {
          var a = 4 * Math.sin(n * Math.PI * duty) / (n * Math.PI);
          if (Math.abs(a) < 1e-6) return null;      // an even harmonic that cancelled
          return { n: n, amp: Math.abs(a), phase: a > 0 ? Math.PI / 2 : -Math.PI / 2 };
        },
        target: function (x, duty) { return Math.abs(wrap(x)) < Math.PI * duty ? 1 : -1; }
      },
      rectified: {
        label: 'Half-Wave Rectifier',
        dc: function () { return 1 / Math.PI; },
        harmonic: function (n) {
          if (n === 1) return { n: 1, amp: 0.5, phase: 0 };
          if (n >= 2 && n % 2 === 0) {
            // -2 / (π(n² - 1)) · cos(nx) = (2 / (π(n² - 1))) · sin(nx - π/2)
            return { n: n, amp: 2 / (Math.PI * (n * n - 1)), phase: -Math.PI / 2 };
          }
          return null;
        },
        target: function (x) { return Math.max(0, Math.sin(x)); }
      }
    };

    /* The first `count` harmonics that are actually non-zero. */
    function terms(type, count, duty) {
      var wave = WAVES[type], out = [], n = 1;
      while (out.length < count && n <= 400) {
        var h = wave.harmonic(n, duty);
        if (h) out.push(h);
        n++;
      }
      return out;
    }

    function sumAt(list, x, dc, muted) {
      var s = dc || 0;
      for (var i = 0; i < list.length; i++) {
        if (muted && muted[list[i].n]) continue;
        s += list[i].amp * Math.sin(list[i].n * x + list[i].phase);
      }
      return s;
    }

    /* ── 2D Closed-Path Resampling & Complex DFT ──────────
       Used by the 2D Epicycles studio mode to trace any closed shape.
    ──────────────────────────────────────────────────────── */
    function resampleClosedPath(points, M) {
      M = M || 256;
      if (!points || points.length < 2) {
        var fallback = [];
        for (var f = 0; f < M; f++) {
          var a = (f / M) * TAU;
          fallback.push({ x: Math.cos(a), y: Math.sin(a) });
        }
        return fallback;
      }

      var n = points.length;
      var cum = new Float64Array(n + 1);
      var total = 0;
      for (var i = 0; i < n; i++) {
        var p0 = points[i];
        var p1 = points[(i + 1) % n];
        total += Math.hypot(p1.x - p0.x, p1.y - p0.y);
        cum[i + 1] = total;
      }

      var resampled = [];
      if (total < 1e-9) {
        for (var k = 0; k < M; k++) resampled.push({ x: 0, y: 0 });
        return resampled;
      }

      var seg = 0;
      for (var m = 0; m < M; m++) {
        var target = (m / M) * total;
        while (seg < n - 1 && cum[seg + 1] < target) seg++;
        var segLen = cum[seg + 1] - cum[seg];
        var t = segLen > 1e-12 ? (target - cum[seg]) / segLen : 0;
        var aPt = points[seg];
        var bPt = points[(seg + 1) % n];
        resampled.push({
          x: aPt.x + (bPt.x - aPt.x) * t,
          y: aPt.y + (bPt.y - aPt.y) * t
        });
      }

      var cx = 0, cy = 0;
      for (var c = 0; c < M; c++) { cx += resampled[c].x; cy += resampled[c].y; }
      cx /= M; cy /= M;

      var maxR = 0;
      for (var r = 0; r < M; r++) {
        resampled[r].x -= cx;
        resampled[r].y -= cy;
        var dist = Math.hypot(resampled[r].x, resampled[r].y);
        if (dist > maxR) maxR = dist;
      }
      if (maxR > 1e-9) {
        for (var s = 0; s < M; s++) {
          resampled[s].x /= maxR;
          resampled[s].y /= maxR;
        }
      }
      return resampled;
    }

    function complexDFT(points) {
      var M = points.length;
      if (!M) return [];
      var kMin = -Math.floor(M / 2);
      var kMax = Math.ceil(M / 2) - 1;
      var out = [];
      for (var k = kMin; k <= kMax; k++) {
        var re = 0, im = 0;
        for (var m = 0; m < M; m++) {
          var phi = (TAU * k * m) / M;
          var cosPhi = Math.cos(phi);
          var sinPhi = Math.sin(phi);
          var zx = points[m].x;
          var zy = points[m].y;
          // (zx + i*zy) * (cosPhi - i*sinPhi)
          re += zx * cosPhi + zy * sinPhi;
          im += zy * cosPhi - zx * sinPhi;
        }
        re /= M;
        im /= M;
        out.push({
          k: k,
          re: re,
          im: im,
          amp: Math.hypot(re, im),
          phase: Math.atan2(im, re)
        });
      }
      return out;
    }

    function sortEpicycles(coeffs, mode) {
      var copy = coeffs.slice();
      if (mode === 'freq') {
        copy.sort(function (a, b) {
          var da = Math.abs(a.k), db = Math.abs(b.k);
          if (da !== db) return da - db;
          return b.k - a.k; // +k before -k
        });
        return copy;
      }
      // 'amp' (default): keep DC k=0 first if present, then sort rest by descending amplitude
      copy.sort(function (a, b) {
        if (a.k === 0 && b.k !== 0) return -1;
        if (b.k === 0 && a.k !== 0) return 1;
        return b.amp - a.amp;
      });
      return copy;
    }

    function evalEpicycles(coeffs, t, count) {
      var limit = Math.min(count != null ? count : coeffs.length, coeffs.length);
      var x = 0, y = 0, joints = [];
      for (var i = 0; i < limit; i++) {
        var c = coeffs[i];
        var ang = c.k * t + c.phase;
        var nx = x + c.amp * Math.cos(ang);
        var ny = y + c.amp * Math.sin(ang);
        joints.push({ cx: x, cy: y, x: nx, y: ny, r: c.amp, k: c.k });
        x = nx;
        y = ny;
      }
      return { x: x, y: y, joints: joints };
    }

    /* ── Complex Winding Center of Mass ──────────────────
       (1/N) Σ s_j · e^(-i 2π f t_j), t_j = j/N
    ──────────────────────────────────────────────────────── */
    function windingCenter(samples, f) {
      var N = samples.length;
      if (!N) return { re: 0, im: 0, mag: 0 };
      var re = 0, im = 0;
      for (var j = 0; j < N; j++) {
        var ang = -TAU * f * (j / N);
        re += samples[j] * Math.cos(ang);
        im += samples[j] * Math.sin(ang);
      }
      re /= N;
      im /= N;
      return { re: re, im: im, mag: Math.hypot(re, im) };
    }

    /* ── 1D Heat Equation Fourier Model ──────────────────
       u(x, t) = dc + Σ exp(-α n² t) (a_n cos(nx) + b_n sin(nx))
    ──────────────────────────────────────────────────────── */
    function heatAnalyse(samples, maxN) {
      maxN = maxN || 40;
      var N = samples.length;
      var dc = 0, i;
      for (i = 0; i < N; i++) dc += samples[i];
      dc = N ? dc / N : 0;
      var an = new Float64Array(maxN + 1);
      var bn = new Float64Array(maxN + 1);
      for (var n = 1; n <= maxN; n++) {
        var a = 0, b = 0;
        for (i = 0; i < N; i++) {
          var x = (i / N) * TAU;
          a += samples[i] * Math.cos(n * x);
          b += samples[i] * Math.sin(n * x);
        }
        an[n] = (2 / N) * a;
        bn[n] = (2 / N) * b;
      }
      return { dc: dc, an: an, bn: bn, maxN: maxN };
    }

    function evalHeat(model, x, t, alpha) {
      alpha = alpha != null ? alpha : 0.08;
      var v = model.dc;
      for (var n = 1; n <= model.maxN; n++) {
        var decay = Math.exp(-alpha * n * n * t);
        if (decay < 1e-7) break;
        v += decay * (model.an[n] * Math.cos(n * x) + model.bn[n] * Math.sin(n * x));
      }
      return v;
    }

    function heatModeAmp(model, n, t, alpha) {
      alpha = alpha != null ? alpha : 0.08;
      if (n < 1 || n > model.maxN) return 0;
      return Math.exp(-alpha * n * n * t) * Math.hypot(model.an[n], model.bn[n]);
    }

    /* ── Gibbs Windowing / Cesaro Summation Factors ────── */
    function gibbsFactor(mode, n, maxHarmonic) {
      if (mode === 'lanczos') {
        if (n === 0) return 1;
        var arg = (Math.PI * n) / (maxHarmonic + 1);
        return Math.sin(arg) / arg;
      }
      if (mode === 'fejer') {
        return Math.max(0, 1 - n / (maxHarmonic + 1));
      }
      return 1;
    }

    /* ── 2D Preset Contours for Epicycles Studio ───────── */
    var PRESET_CONTOURS = {
      pi: function () {
        // Stylized closed outline of the Greek letter π
        return [
          { x: -0.78, y: -0.34 }, { x: -0.66, y: -0.52 }, { x: -0.40, y: -0.56 },
          { x: 0.72, y: -0.56 }, { x: 0.78, y: -0.44 }, { x: 0.70, y: -0.35 },
          { x: 0.36, y: -0.35 }, { x: 0.34, y: 0.24 }, { x: 0.38, y: 0.42 },
          { x: 0.50, y: 0.46 }, { x: 0.62, y: 0.38 }, { x: 0.66, y: 0.48 },
          { x: 0.54, y: 0.62 }, { x: 0.34, y: 0.64 }, { x: 0.20, y: 0.52 },
          { x: 0.16, y: 0.24 }, { x: 0.18, y: -0.35 }, { x: -0.18, y: -0.35 },
          { x: -0.22, y: 0.26 }, { x: -0.28, y: 0.54 }, { x: -0.42, y: 0.64 },
          { x: -0.54, y: 0.58 }, { x: -0.52, y: 0.44 }, { x: -0.42, y: 0.34 },
          { x: -0.36, y: -0.35 }, { x: -0.56, y: -0.35 }, { x: -0.68, y: -0.24 }
        ];
      },
      heart: function () {
        var pts = [], steps = 160;
        for (var i = 0; i < steps; i++) {
          var th = (i / steps) * TAU;
          var x = 16 * Math.pow(Math.sin(th), 3);
          var y = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th));
          pts.push({ x: x, y: y });
        }
        return pts;
      },
      star: function () {
        var pts = [], spikes = 5;
        for (var i = 0; i < spikes * 2; i++) {
          var ang = (i / (spikes * 2)) * TAU - Math.PI / 2;
          var r = i % 2 === 0 ? 1.0 : 0.42;
          pts.push({ x: r * Math.cos(ang), y: r * Math.sin(ang) });
        }
        return pts;
      },
      note: function () {
        // Stylized eighth note closed silhouette
        return [
          { x: -0.04, y: -0.78 }, { x: 0.08, y: -0.78 }, { x: 0.14, y: -0.55 },
          { x: 0.44, y: -0.38 }, { x: 0.50, y: -0.16 }, { x: 0.38, y: -0.02 },
          { x: 0.34, y: -0.20 }, { x: 0.14, y: -0.34 }, { x: 0.08, y: 0.42 },
          { x: 0.00, y: 0.64 }, { x: -0.22, y: 0.74 }, { x: -0.46, y: 0.70 },
          { x: -0.56, y: 0.54 }, { x: -0.46, y: 0.34 }, { x: -0.22, y: 0.24 },
          { x: -0.04, y: 0.28 }
        ];
      },
      gear: function () {
        var pts = [], teeth = 8, segs = teeth * 4;
        for (var i = 0; i < segs; i++) {
          var base = (i / segs) * TAU;
          var phase = i % 4;
          var r = (phase === 1 || phase === 2) ? 1.0 : 0.72;
          pts.push({ x: r * Math.cos(base), y: r * Math.sin(base) });
        }
        return pts;
      },
      knot: function () {
        var pts = [], steps = 180;
        for (var i = 0; i < steps; i++) {
          var th = (i / steps) * TAU;
          var r = 0.62 + 0.36 * Math.cos(3 * th);
          pts.push({ x: r * Math.cos(th), y: r * Math.sin(th) });
        }
        return pts;
      }
    };

    var PALETTE = [
      '#38bdf8', '#818cf8', '#34d399', '#fb923c', '#f472b6', '#a78bfa',
      '#facc15', '#4ade80', '#60a5fa', '#f87171', '#2dd4bf', '#c084fc',
      '#fbbf24', '#86efac', '#67e8f9', '#e879f9', '#94a3b8', '#f9a8d4',
      '#6ee7b7', '#c4b5fd', '#7dd3fc', '#fda4af', '#bef264', '#d8b4fe'
    ];

    /* ── Shared audio ────────────────────────────────────
       One AudioContext for the whole page, and one owner at
       a time — pressing play in a second lab politely stops
       the first. Nothing starts without a user gesture.
    ─────────────────────────────────────────────────────── */
    var ctx = null, owner = null, stopFns = {};
    function audio() {
      if (!ctx) {
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function claim(name, stopFn) {
      if (owner && owner !== name && stopFns[owner]) stopFns[owner]();
      owner = name;
      stopFns[name] = stopFn;
    }
    function release(name) {
      if (owner === name) owner = null;
      delete stopFns[name];
    }

    /* Grid + axis furniture shared by most of the plots. */
    function plotFrame(ctx2, w, h, opts) {
      opts = opts || {};
      ctx2.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx2.lineWidth = 1;
      var rows = opts.rows || 4;
      for (var i = 1; i < rows; i++) {
        var y = (h * i) / rows;
        ctx2.beginPath(); ctx2.moveTo(0, y); ctx2.lineTo(w, y); ctx2.stroke();
      }
      ctx2.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx2.beginPath();
      ctx2.moveTo(0, h / 2); ctx2.lineTo(w, h / 2);
      ctx2.stroke();
    }

    return {
      TAU: TAU, reduced: reduced, wrap: wrap, fit: fit, loop: loop, onResize: onResize,
      WAVES: WAVES, terms: terms, sumAt: sumAt, PALETTE: PALETTE,
      resampleClosedPath: resampleClosedPath, complexDFT: complexDFT,
      sortEpicycles: sortEpicycles, evalEpicycles: evalEpicycles,
      windingCenter: windingCenter,
      heatAnalyse: heatAnalyse, evalHeat: evalHeat, heatModeAmp: heatModeAmp,
      gibbsFactor: gibbsFactor, PRESET_CONTOURS: PRESET_CONTOURS,
      audio: audio, claim: claim, release: release, plotFrame: plotFrame
    };
  })();
