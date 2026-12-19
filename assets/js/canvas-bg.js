/**
 * canvas-bg.js — Animated site canvas backgrounds
 * Settings panel (nav-mobile.js) writes the preference; this file reads it
 * and renders the selected background behind shared ClassroomOS pages.
 *
 * Modes: 'schematic' | 'meters' | 'abyss' | 'atlas' | 'rosewindow' | 'maples' | 'flurries' | 'orbit' | 'herbarium' | 'drafting' | 'harbor' | 'daylight' | 'starlight' | 'facets' | 'canopy' | 'prism' | 'study' | 'ivy' | 'cloister' | 'none' | 'mesh' | 'particles' | 'aurora' | 'petals' | 'hive' | 'goldfish' | 'mandelbrot' | 'lavalamp'
 * Storage key: classroomos-canvas-bg
 * Change event: classroomos:canvasbgchange  →  { detail: { bg: 'mesh' } }
 */

(function () {
  if (document.documentElement.hasAttribute('data-classroom-board')) return;
  if (window.ClassroomOSCanvasBg && window.ClassroomOSCanvasBg.__ready) return;

  var STORAGE_KEY  = 'classroomos-canvas-bg';
  var CHANGE_EVENT = 'classroomos:canvasbgchange';
  var scriptSrc = (document.currentScript && document.currentScript.src) || '';
  var scriptBase = scriptSrc ? scriptSrc.replace(/\/assets\/js\/[^/]*$/, '/') : '';
  var BEE_SPRITE = scriptBase ? scriptBase + 'assets/images/sprites/bee.png' : 'assets/images/sprites/bee.png';
  var STYLE_ID = 'classroomos-canvas-bg-style';

  var canvas, ctx, raf;
  /* Backgrounds whose motion is a pure function of `t` draw at 30 fps and step `t`
   * by the frames they skipped, so they move at the same speed for half the paint
   * work. Petals, hive and goldfish run per-frame physics, so they keep the native
   * rate; lava and Mandelbrot pace themselves. */
  var PACED = { particles: true, mesh: true, aurora: true };
  var PACED_MS = 1000 / 30, lastPaced = 0;
  /* A background nobody is touching freezes on its current frame after a minute and
   * wakes on the next input: a lesson left on the projector shouldn't cost a core. */
  var IDLE_MS = 60000, lastInput = Date.now(), idle = false, idleTimer = null;
  var lavaRenderer = null, lavaLoading = false, lavaLast = null, lavaAccumulator = 0;
  function loadLavaRenderer() {
    if (lavaLoading) return;
    lavaLoading = true;
    function loadScript(path, next) {
      var script = document.createElement("script");
      script.src = scriptBase + path;
      script.onload = next;
      script.onerror = next;
      document.head.appendChild(script);
    }
    function loadSurface() {
      loadScript("assets/js/canvas-bg-lava.js", function () { if (window.ClassroomOSLava) lavaRenderer = window.ClassroomOSLava.create(); });
    }
    // The lamp's wax physics come from the shared LiquidEngine.
    function loadEngine() {
      if (window.LiquidEngine && window.LiquidEngine.ThermalBlobs) loadSurface();
      else loadScript("assets/js/liquid-engine.js", loadSurface);
    }
    // Some lesson templates inject the background without the shared registry.
    if (window.ClassroomOSThemeRegistry) loadEngine();
    else loadScript("assets/js/theme-registry.js", loadEngine);
  }
  // The live fractal is a WebGL renderer, loaded on first use; the small
  // CPU version below stands in until it arrives or if WebGL is missing.
  var mandelRenderer = null, mandelLoading = false;
  function loadMandelRenderer() {
    if (mandelLoading) return;
    mandelLoading = true;
    var script = document.createElement('script');
    script.src = scriptBase + 'assets/js/canvas-bg-mandelbrot.js';
    script.onload = function () { if (window.ClassroomOSMandelbrot) mandelRenderer = window.ClassroomOSMandelbrot.create(); };
    document.head.appendChild(script);
  }
  // Cathedral's window, also WebGL and also loaded on first use.
  var glassRenderer = null, glassLoading = false, glassLoaded = false;
  function loadGlassRenderer() {
    if (glassLoading) return;
    glassLoading = true;
    var script = document.createElement('script');
    script.src = scriptBase + 'assets/js/canvas-bg-glass.js';
    script.onload = script.onerror = function () {
      if (window.ClassroomOSGlass) glassRenderer = window.ClassroomOSGlass.create();
      glassLoaded = true;
      // A still background draws one frame, which may have been the stand-in.
      if (currentBg === 'rosewindow' && canvas && !raf && canAnimate()) raf = requestAnimationFrame(tick);
    };
    document.head.appendChild(script);
  }
  // The Oceanic sea is a WebGL2 scene, loaded on first use; medusae() stands in without it.
  var oceanRenderer = null, oceanState = '';
  function loadOceanRenderer() {
    if (oceanState) return;
    oceanState = 'loading';
    function ready() {
      oceanRenderer = window.ClassroomOSOcean ? window.ClassroomOSOcean.create() : null;
      oceanState = oceanRenderer ? 'ready' : 'failed';
      // A still background has already drawn its one frame.
      if (currentBg === 'abyss' && !raf && canvas && canAnimate()) { motionLast = null; raf = requestAnimationFrame(tick); }
    }
    var script = document.createElement('script');
    script.src = scriptBase + 'assets/js/canvas-bg-ocean.js';
    script.onload = script.onerror = ready;
    document.head.appendChild(script);
  }
  var w = 0, h = 0, t = 0;
  var currentBg = 'none';
  var blobs = null, pts = null, petals = null, bees = null, goldfishSchool = null, goldfishRipples = null, goldfishBubbles = null, koiPetals = null, mandel = null, lavaBlobs = null, lavaBubbles = null;
  var lavaMouse = { x: -1000, y: -1000, vx: 0, vy: 0, lastX: -1000, lastY: -1000, active: false };
  var beeImg = null, beeImgReady = false;

  /* Theme → the falling/crawling background it debuts with, until a
   * visitor picks their own from the settings panel (for that theme). */
  var THEME_DEFAULT_BG = { cosmos: 'orbit', naturalist: 'herbarium', renaissance: 'drafting',
    blueprint: 'schematic',
    oceanic: 'abyss',
    'oceanic-day': 'abyss',
    cathedral: 'rosewindow',
    'cathedral-day': 'rosewindow',
    analog: 'meters',
    planetarium: 'atlas',
    autumn: 'maples',
    snowfall: 'flurries',
    day: 'daylight', night: 'starlight', vaporwave: 'harbor', emerald: 'facets', diamond: 'prism', bark: 'ivy', cobblestone: 'cloister', sakura: 'petals', topaz: 'hive', goldfish: 'goldfish', mandelbrot: 'mandelbrot', lavalamp: 'lavalamp' };

  /* ── Storage ─────────────────────────────────────────────────── */
  function currentTheme() {
    return document.documentElement.dataset.theme || 'day';
  }

  /* Per-theme picks, e.g. { topaz: 'mesh' } — a choice made under one
   * theme shouldn't stick around after switching to another. */
  function readPrefs() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) { return {}; }
  }

  function bgForTheme(theme) {
    var reg = window.ClassroomOSThemeRegistry;
    var fromTheme = reg && typeof reg.getDefaultBackground === 'function' ? reg.getDefaultBackground(theme) : THEME_DEFAULT_BG[theme];
    return readPrefs()[theme] || fromTheme || 'particles';
  }

  /* Site-level "Reduce motion" toggle in the settings panel — independent
   * of (and checked in addition to) the OS prefers-reduced-motion query. */
  function reducedMotionOverride() {
    if (document.documentElement.hasAttribute('data-classroom-presentation') ||
        document.documentElement.hasAttribute('data-classroom-focus')) return true;
    try {
      return localStorage.getItem('classroomos-reduced-motion') === 'on';
    } catch (e) {
      return false;
    }
  }

  /* ── Theme-aware accent colour ───────────────────────────────── */
  // Falls back to the Day theme's accent when this page never loaded
  // theme-registry.js (canvas-bg.js gets injected onto pages — some lesson
  // templates — that don't otherwise need the theme registry).
  var DAY_ACCENT_RGB = [0, 113, 227];

  function accentRGB() {
    var theme = document.documentElement.dataset.theme || 'day';
    var registry = window.ClassroomOSThemeRegistry;
    return registry ? registry.getAccentRGB(theme) : DAY_ACCENT_RGB;
  }

  function rgba(rgb, a) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';
  }

  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
    var num = parseInt(hex, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  /* Falls back to the Mandelbrot theme's own palette when this page never
   * loaded theme-registry.js — same reasoning as accentRGB() above. */
  var MANDELBROT_PALETTE_HEX = ['#05010f', '#5b0e9b', '#ff8c00', '#ffd23f'];

  var MANDELBROT_THEME_PALETTES = {
    day:         ['#020b17', '#004b99', '#0071e3', '#7cd0ff'],
    sakura:      ['#13020b', '#731346', '#ff6b9d', '#ffd4e5'],
    diamond:     ['#020d18', '#004c66', '#00c6ff', '#d0f8ff'],
    emerald:     ['#021308', '#0a4d29', '#22c55e', '#a7f3d0'],
    topaz:       ['#140b01', '#663d00', '#ff9f00', '#ffe875'],
    goldfish:    ['#140601', '#8c2c04', '#ff6a1a', '#ffc233'],
    cobblestone: ['#0a0b0d', '#33373d', '#8a8d91', '#e2e6eb'],
    bark:        ['#120a05', '#4a2c14', '#c48238', '#fcd385'],
    night:       ['#03050d', '#142247', '#3b82f6', '#a5c9ff'],
    vaporwave:   ['#07000d', '#590059', '#ff007f', '#00ffff'],
    mandelbrot:  ['#05010f', '#5b0e9b', '#ff8c00', '#ffd23f'],
    lavalamp:    ['#0a0103', '#7a081a', '#ff1a40', '#ff8ca3']
  };

  function themePalette() {
    var theme = document.documentElement.dataset.theme || 'day';
    var registry = window.ClassroomOSThemeRegistry;
    var swatch = (registry && typeof registry.getMandelSwatch === 'function')
      ? registry.getMandelSwatch(theme)
      : (MANDELBROT_THEME_PALETTES[theme] || MANDELBROT_PALETTE_HEX);
    return swatch.map(hexToRgb);
  }

  function paletteColor(pal, tt) {
    var n = pal.length;
    var scaled = ((tt % 1) + 1) % 1 * n;
    var i = Math.floor(scaled) % n;
    var j = (i + 1) % n;
    var f = scaled - Math.floor(scaled);
    var a = pal[i], b = pal[j];
    return [
      a[0] + (b[0] - a[0]) * f,
      a[1] + (b[1] - a[1]) * f,
      a[2] + (b[2] - a[2]) * f
    ];
  }

  /* ── Canvas mount / resize ───────────────────────────────────── */
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '#site-canvas-bg,#hero-canvas{' +
        'position:fixed;inset:0;width:100vw;height:100vh;z-index:0;' +
        'pointer-events:none;opacity:.42;display:block;' +
      '}' +
      'body.theme-liquid-woodland #site-canvas-bg,body.theme-liquid-woodland #hero-canvas{' +
        'position:fixed;z-index:0;' +
      '}' +
      '.site-header,main,.site-footer,' +
      'body.theme-liquid-woodland .site-header,body.theme-liquid-woodland main,body.theme-liquid-woodland .site-footer{' +
        'position:relative;z-index:1;' +
      '}' +
      // The header holds the Settings, search and menu popovers: keep it above <main>,
      // or every popover it owns is painted under the lesson (main is z-index 1 too).
      '.site-header{z-index:10030;}' +
      'body.theme-liquid-woodland .site-header{position:sticky;z-index:10030;}' +
      '@media (prefers-reduced-motion:reduce){#site-canvas-bg,#hero-canvas{display:none!important;}}';
    document.head.appendChild(style);
  }

  function mount() {
    if (!document.body) return false;
    injectStyles();

    canvas = document.getElementById('site-canvas-bg') || document.getElementById('hero-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'site-canvas-bg';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(canvas, document.body.firstChild);
    }

    ctx = canvas.getContext('2d');
    resize();
    return true;
  }

  // Share a damped camera across the ambient modes. Input never moves page content.
  var view = { x: 0, y: 0, aimX: 0, aimY: 0 };
  var economy = false, pressure = 0, lastFrame = 0;
  function advanceView(now, steps) {
    var ease = 1 - Math.exp(-steps / 60);
    view.x += (view.aimX - view.x) * ease;
    view.y += (view.aimY - view.y) * ease;
    // Sample native rAF intervals before pacing. Ignore long interruptions.
    var dt = now - lastFrame;
    lastFrame = now;
    if (env.economy || dt <= 0 || dt > 150) return;
    if (economy) pressure = dt < 23 ? pressure + dt : 0;
    else pressure = Math.max(0, pressure + (dt > 29 ? dt : -dt));
    if (pressure >= (economy ? 6000 : 1200)) {
      economy = !economy;
      pressure = 0;
      resize();
      lastPaced = 0;
    }
  }

  function resize() {
    if (!canvas) return;
    // Decorative at 42% opacity: 1.5x looks the same as 2x and paints 44% fewer pixels.
    var ratio = Math.max(1, Math.min(1.5, window.devicePixelRatio || 1));
    var cssW = window.innerWidth || document.documentElement.clientWidth || 960;
    var cssH = window.innerHeight || document.documentElement.clientHeight || 720;
    // Background-only resolution cap. Keep lesson and notation canvases untouched.
    if (cssW <= 600 || (cssW <= 1100 && navigator.maxTouchPoints > 0)) ratio = Math.min(ratio, 1);
    // Limit fill cost on high-density and projector displays.
    if (PACED[currentBg] || env.economy) {
      ratio = Math.min(ratio, Math.sqrt((economy ? 1200000 : 3200000) / (cssW * cssH)));
    }
    w = canvas.width = Math.max(1, Math.round(cssW * ratio));
    h = canvas.height = Math.max(1, Math.round(cssH * ratio));
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    w = cssW;
    h = cssH;
  }

  /* ── Mesh (drifting gradient blobs) ──────────────────────────── */
  function makeBlobs() {
    var rgb = accentRGB();
    blobs = [];
    var palette = themePalette();
    var alphas = [0.18, 0.14, 0.12, 0.10, 0.12];
    var offsets = [
      [0.20, 0.30], [0.70, 0.60], [0.50, 0.20],
      [0.15, 0.75], [0.80, 0.25]
    ];
    for (var i = 0; i < 5; i++) {
      blobs.push({
        x:   offsets[i][0],
        y:   offsets[i][1],
        r:   0.28 + (i * 0.04),
        ox:  i * 1.26,
        oy:  i * 0.94,
        sx:  0.00022 + i * 0.00004,
        sy:  0.00022 + i * 0.00003,
        rgb: i % 2 ? palette[2] : rgb,
        a:   alphas[i]
      });
    }
  }

  function drawMesh() {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < blobs.length; i++) {
      var b  = blobs[i];
      var bx = (b.x + 0.44 * Math.sin(t * b.sx + b.ox)) * w;
      var by = (b.y + 0.44 * Math.cos(t * b.sy + b.oy)) * h;
      bx += view.x * (i + 1) * 3;
      by += view.y * (i + 1) * 3;
      var br = b.r * Math.max(w, h);
      var g  = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0,   rgba(b.rgb, b.a));
      g.addColorStop(0.48, rgba(b.rgb, b.a * 0.42));
      g.addColorStop(1, rgba(b.rgb, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* ── Particles (connected dot field) ─────────────────────────── */
  function makeParticles() {
    pts = [];
    var count = Math.max(28, Math.min(55, Math.floor(w / 18)));
    for (var i = 0; i < count; i++) {
      pts.push({
        depth: i % 3,
        x:  Math.random() * w,
        y:  Math.random() * h,
        vx: (Math.random() - 0.5) * 0.38,
        vy: (Math.random() - 0.5) * 0.38
      });
    }
  }

  // Lines are bucketed by alpha so a frame is ~9 draw calls instead of one stroke per pair.
  var PARTICLE_ALPHA_STEPS = 8;
  function drawParticles(steps) {
    steps = steps || 1;
    ctx.clearRect(0, 0, w, h);
    var rgb = accentRGB();
    var MAX = Math.min(w, h) * 0.26;
    var MAX2 = MAX * MAX;

    var lightX = w * (0.3 + 0.14 * Math.sin(t * 0.001)) + view.x * 18;
    var light = ctx.createRadialGradient(lightX, 0, 0, lightX, 0, Math.max(w, h) * 0.78);
    light.addColorStop(0, rgba(rgb, 0.15));
    light.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);

    for (var layer = 0; layer < 3; layer++) {
      var depth = 0.45 + layer * 0.44;
      var radius = 0.95 + layer * 0.62;
      ctx.beginPath();
      for (var i = layer; i < pts.length; i += 3) {
        var p = pts[i];
        p.x = (p.x + p.vx * depth * steps + w) % w;
        p.y = (p.y + p.vy * depth * steps + h) % h;
        p.sx = p.x + depth * (view.x * 12 + 5 * Math.sin(t * 0.002 + i));
        p.sy = p.y + depth * (view.y * 12 + 4 * Math.cos(t * 0.003 + i));
        ctx.moveTo(p.sx + radius, p.sy);
        ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
      }
      ctx.fillStyle = rgba(rgb, 0.32 + layer * 0.19);
      ctx.fill();
    }

    var buckets = [];
    for (var k = 0; k < PARTICLE_ALPHA_STEPS; k++) buckets.push([]);
    for (var i = 0; i < pts.length; i++) {
      for (var j = i + 1; j < pts.length; j++) {
        if (Math.abs(pts[i].depth - pts[j].depth) > (economy ? 0 : 1)) continue;
        var dx = pts[i].sx - pts[j].sx;
        var dy = pts[i].sy - pts[j].sy;
        var d2 = dx * dx + dy * dy;
        if (d2 < MAX2) {
          var k = Math.min(PARTICLE_ALPHA_STEPS - 1, Math.floor((1 - Math.sqrt(d2) / MAX) * PARTICLE_ALPHA_STEPS));
          buckets[k].push(i, j);
        }
      }
    }
    ctx.lineWidth = 0.9;
    for (var k = 0; k < PARTICLE_ALPHA_STEPS; k++) {
      var pairs = buckets[k];
      if (!pairs.length) continue;
      ctx.beginPath();
      for (var n = 0; n < pairs.length; n += 2) {
        ctx.moveTo(pts[pairs[n]].sx, pts[pairs[n]].sy);
        ctx.lineTo(pts[pairs[n + 1]].sx, pts[pairs[n + 1]].sy);
      }
      ctx.strokeStyle = rgba(rgb, 0.16 * (k + 0.5) / PARTICLE_ALPHA_STEPS);
      ctx.stroke();
    }
  }

  /* ── Petals (falling sakura & rose blossoms, 3D aerodynamics) ─
   * Realistic cherry blossom & rose petals falling with true 3D
   * physics: pendulum glide & aerodynamic lift, edge-on tumbling
   * (coupled pitch, roll, and yaw), variable terminal velocity
   * based on projected surface area, subtle air turbulence, interactive
   * mouse wake, depth-of-field z-layers, botanical cleft notch &
   * cupped geometries, and multi-stop translucent blush shading. */
  var petalMouse = { x: -1000, y: -1000, vx: 0, vy: 0, lastX: -1000, lastY: -1000, active: false };
  var petalMouseBound = false;

  function onPetalMouseMove(e) {
    if (!env.interactive) return;
    if (currentBg !== 'petals') return;
    var x = e.clientX, y = e.clientY;
    if (petalMouse.active) {
      petalMouse.vx = (x - petalMouse.lastX) * 0.35;
      petalMouse.vy = (y - petalMouse.lastY) * 0.35;
    }
    petalMouse.x = x;
    petalMouse.y = y;
    petalMouse.lastX = x;
    petalMouse.lastY = y;
    petalMouse.active = true;
  }

  function spawnPetal(customY) {
    // Continuous depth layer: 0.36 (distant, soft, slow) to 1.15 (foreground, large, crisp)
    var z = 0.36 + Math.random() * 0.79;
    // 0: classic sakura (cleft notch), 1: velvety cupped rose petal, 2: slender curled petal
    var typeRand = Math.random();
    var type = typeRand < 0.58 ? 0 : (typeRand < 0.86 ? 1 : 2);
    var baseLength = (type === 1 ? 11 : (type === 0 ? 12.5 : 10)) + Math.random() * 7;
    var length = baseLength * z;
    var aspectRatio = (type === 1 ? 0.88 : (type === 0 ? 0.76 : 0.58)) + (Math.random() - 0.5) * 0.14;
    var baseRotZ = (Math.random() - 0.5) * Math.PI * 0.85;

    return {
      x:            Math.random() * (w || 960),
      y:            (customY !== undefined) ? customY : -20 - Math.random() * (h || 720),
      z:            z,
      type:         type,
      length:       length,
      width:        length * aspectRatio,
      notch:        0.18 + Math.random() * 0.16,
      asym:         (Math.random() - 0.5) * 0.14,
      curl:         (Math.random() - 0.5) * 0.28,
      baseSpeed:    0.42 + Math.random() * 0.38,
      swayAmp:      14 + Math.random() * 22,
      swayFreq:     0.012 + Math.random() * 0.012,
      swayPhase:    Math.random() * Math.PI * 2,
      baseRotZ:     baseRotZ,
      rotZ:         baseRotZ,
      pitch:        Math.random() * Math.PI * 2,
      pitchSpeed:   (0.012 + Math.random() * 0.02) * (Math.random() < 0.5 ? 1 : -1),
      roll:         Math.random() * Math.PI * 2,
      rollSpeed:    (0.016 + Math.random() * 0.022) * (Math.random() < 0.5 ? 1 : -1),
      flutterFreq:  0.035 + Math.random() * 0.05,
      flutterAmp:   0.25 + Math.random() * 0.45,
      flutterPhase: Math.random() * Math.PI * 2,
      shade:        Math.random(),
      alpha:        0.55 + z * 0.38,
      vx:           0,
      vy:           0
    };
  }

  function makePetals() {
    if (!petalMouseBound && typeof window !== 'undefined') {
      window.addEventListener('mousemove', onPetalMouseMove, { passive: true });
      window.addEventListener('touchmove', function (e) {
        if (e.touches && e.touches[0]) onPetalMouseMove(e.touches[0]);
      }, { passive: true });
      petalMouseBound = true;
    }
    petals = [];
    var count = Math.max(16, Math.min(32, Math.floor((w || 960) / 40)));
    for (var i = 0; i < count; i++) {
      petals.push(spawnPetal(Math.random() * (h || 720)));
    }
  }

  function getPetalPalette(theme, rgb, p) {
    if (theme === 'sakura') {
      if (p.type === 1) {
        // Velvety rose petal
        return {
          base:     [206 - Math.round(p.shade * 18), 30 + Math.round(p.shade * 10), 84],
          mid:      [244, 92 + Math.round(p.shade * 25), 142 + Math.round(p.shade * 15)],
          tip:      [255, 218 + Math.round(p.shade * 20), 232],
          rim:      [255, 175, 205],
          crease:   [172, 22, 68],
          backBase: [216, 60, 108],
          backMid:  [248, 138, 174],
          backTip:  [255, 225, 238]
        };
      }
      // Classic sakura cherry blossom petal
      return {
        base:     [218 - Math.round(p.shade * 22), 42 + Math.round(p.shade * 14), 104],
        mid:      [255, 178 + Math.round(p.shade * 25), 202 + Math.round(p.shade * 18)],
        tip:      [255, 245, 249],
        rim:      [255, 210, 228],
        crease:   [192, 32, 88],
        backBase: [228, 74, 122],
        backMid:  [252, 186, 210],
        backTip:  [255, 240, 246]
      };
    }

    // Theme-coordinated petal palette
    var r = rgb[0], g = rgb[1], b = rgb[2];
    var baseR = Math.round(r * 0.8), baseG = Math.round(g * 0.72), baseB = Math.round(b * 0.8);
    var tipR = Math.min(255, Math.round(r * 0.35 + 165));
    var tipG = Math.min(255, Math.round(g * 0.35 + 165));
    var tipB = Math.min(255, Math.round(b * 0.35 + 165));
    return {
      base:     [baseR, baseG, baseB],
      mid:      rgb,
      tip:      [tipR, tipG, tipB],
      rim:      [Math.min(255, tipR + 25), Math.min(255, tipG + 25), Math.min(255, tipB + 25)],
      crease:   [Math.round(baseR * 0.85), Math.round(baseG * 0.85), Math.round(baseB * 0.85)],
      backBase: [Math.round(r * 0.9), Math.round(g * 0.85), Math.round(b * 0.9)],
      backMid:  [Math.min(255, Math.round(r * 0.6 + 100)), Math.min(255, Math.round(g * 0.6 + 100)), Math.min(255, Math.round(b * 0.6 + 100))],
      backTip:  [tipR, tipG, tipB]
    };
  }

  function tracePetalPath(ctx, p, L, W) {
    ctx.beginPath();
    if (p.type === 0) {
      // Classic Sakura petal with apical cleft notch
      var baseY = L * 0.82;
      var tipY = -L * 0.88;
      var notchY = tipY + L * (0.26 + p.notch * 0.16);
      var rightW = W * (1 + p.asym);
      var leftW = W * (1 - p.asym);

      ctx.moveTo(0, baseY);
      // Right flank
      ctx.bezierCurveTo(
        rightW * 0.52, baseY - L * 0.28,
        rightW * 1.08, baseY - L * 0.92,
        rightW * 0.92, tipY + L * 0.54
      );
      // Right lobe crown
      ctx.bezierCurveTo(
        rightW * 0.82, tipY + L * 0.18,
        rightW * 0.52, tipY - L * 0.04,
        rightW * 0.28, tipY
      );
      // Notch dip
      ctx.bezierCurveTo(
        rightW * 0.12, tipY + L * 0.06,
        0, notchY - L * 0.05,
        0, notchY
      );
      // Left lobe rise
      ctx.bezierCurveTo(
        0, notchY - L * 0.05,
        -leftW * 0.12, tipY + L * 0.06,
        -leftW * 0.28, tipY
      );
      // Left lobe crown
      ctx.bezierCurveTo(
        -leftW * 0.52, tipY - L * 0.04,
        -leftW * 0.82, tipY + L * 0.18,
        -leftW * 0.92, tipY + L * 0.54
      );
      // Left flank back to base
      ctx.bezierCurveTo(
        -leftW * 1.08, baseY - L * 0.92,
        -leftW * 0.52, baseY - L * 0.28,
        0, baseY
      );
    } else if (p.type === 1) {
      // Velvety cupped rose petal with broad scalloped crown
      var baseY = L * 0.85;
      var tipY = -L * 0.86;
      var rightW = W * 1.15 * (1 + p.asym);
      var leftW = W * 1.15 * (1 - p.asym);

      ctx.moveTo(0, baseY);
      ctx.bezierCurveTo(
        rightW * 0.5, baseY - L * 0.22,
        rightW * 1.14, baseY - L * 0.88,
        rightW * 0.96, tipY + L * 0.55
      );
      ctx.bezierCurveTo(
        rightW * 0.86, tipY + L * 0.14,
        rightW * 0.44, tipY - L * 0.06,
        0, tipY
      );
      ctx.bezierCurveTo(
        -leftW * 0.44, tipY - L * 0.06,
        -leftW * 0.86, tipY + L * 0.14,
        -leftW * 0.96, tipY + L * 0.55
      );
      ctx.bezierCurveTo(
        -leftW * 1.14, baseY - L * 0.88,
        -leftW * 0.5, baseY - L * 0.22,
        0, baseY
      );
    } else {
      // Slender curled petal
      var baseY = L * 0.88;
      var tipY = -L * 0.88;
      var midW = W * 0.72;

      ctx.moveTo(0, baseY);
      ctx.bezierCurveTo(midW * 0.4, baseY - L * 0.32, midW * 1.05, 0, midW * 0.72, tipY + L * 0.42);
      ctx.bezierCurveTo(midW * 0.5, tipY + L * 0.12, midW * 0.22, tipY, 0, tipY);
      ctx.bezierCurveTo(-midW * 0.12, tipY, -midW * 0.42, tipY + L * 0.2, -midW * 0.65, tipY + L * 0.52);
      ctx.bezierCurveTo(-midW * 0.82, 0, -midW * 0.42, baseY - L * 0.32, 0, baseY);
    }
    ctx.closePath();
  }

  function drawPetals() {
    ctx.clearRect(0, 0, w, h);
    var theme = currentTheme();
    var rgb = accentRGB();

    if (theme === 'sakura') springHills();

    // Ambient wind with natural waves and occasional gusts
    var windBase = 0.32 + Math.sin(t * 0.0009) * 0.24;
    var windGust = Math.sin(t * 0.0031) * Math.sin(t * 0.0011) * 0.32;
    var wind = windBase + windGust;

    // Damp mouse wake velocity
    if (petalMouse.active) {
      petalMouse.vx *= 0.92;
      petalMouse.vy *= 0.92;
      if (Math.abs(petalMouse.vx) < 0.01) petalMouse.vx = 0;
      if (Math.abs(petalMouse.vy) < 0.01) petalMouse.vy = 0;
    }

    // Sort back-to-front by depth
    petals.sort(function (a, b) { return a.z - b.z; });

    for (var i = 0; i < petals.length; i++) {
      var p = petals[i];

      // Interactive mouse wake push
      if (petalMouse.active && (Math.abs(petalMouse.vx) + Math.abs(petalMouse.vy) > 0.1)) {
        var mdx = p.x - petalMouse.x;
        var mdy = p.y - petalMouse.y;
        var mDistSq = mdx * mdx + mdy * mdy;
        var maxDist = 135;
        if (mDistSq < maxDist * maxDist) {
          var mDist = Math.sqrt(mDistSq);
          var push = (1 - mDist / maxDist);
          p.vx += (petalMouse.vx * 0.25 + (mdx / (mDist || 1)) * 0.8) * push;
          p.vy += (petalMouse.vy * 0.15 - 0.75) * push; // gentle updraft
          p.pitchSpeed += (Math.random() - 0.5) * push * 0.06;
          p.rollSpeed += (Math.random() - 0.5) * push * 0.06;
        }
      }

      // Air resistance damping on impulse
      p.vx *= 0.94;
      p.vy *= 0.94;

      // 3D rotation update
      p.pitch += p.pitchSpeed;
      p.roll  += p.rollSpeed;

      // Aerodynamic pendulum sway
      var swayAngle = t * p.swayFreq + p.swayPhase;
      var swayVel = Math.cos(swayAngle);

      // Petal turns its 2D heading into the glide direction
      var targetRotZ = p.baseRotZ + (swayVel * 0.52);
      p.rotZ += (targetRotZ - p.rotZ) * 0.055;

      // Micro flutter
      var flutter = Math.sin(t * p.flutterFreq + p.flutterPhase) * p.flutterAmp;

      // Projected area: aerodynamic drag slows descent when broadside, speeds up when edge-on
      var cosRoll = Math.cos(p.roll);
      var cosPitch = Math.cos(p.pitch);
      var isBackface = (cosRoll * cosPitch) < 0;
      var projectedArea = Math.abs(cosRoll * cosPitch);
      var drag = 0.42 + projectedArea * 0.58;
      var vy = (p.baseSpeed / drag) * p.z;

      p.y += vy + p.vy;
      p.x += (wind + swayVel * 0.88 + flutter + p.vx) * p.z;

      // Recycle when falling past screen bottom
      if (p.y - p.length * 2 > h) {
        petals[i] = spawnPetal(-20 - Math.random() * 35);
        continue;
      }
      if (p.x < -35) p.x = w + 30;
      if (p.x > w + 35) p.x = -30;

      // Render 3D petal
      var scaleX = Math.max(0.08, Math.abs(cosRoll));
      var scaleY = Math.max(0.12, Math.abs(cosPitch));
      var pal = getPetalPalette(theme, rgb, p);
      var alpha = p.alpha;
      var L = p.length;
      var W = p.width;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotZ);

      // Affine 3D transform: pitch, roll, and gentle perspective curl
      ctx.transform(scaleX, (isBackface ? -1 : 1) * p.curl * scaleY * 0.35, 0, scaleY, 0, 0);

      // 1. Trace petal path
      tracePetalPath(ctx, p, L, W);

      // 2. Base-to-tip blush gradient
      var grad = ctx.createLinearGradient(0, L * 0.85, 0, -L * 0.88);
      if (!isBackface) {
        grad.addColorStop(0, rgba(pal.base, alpha * 0.95));
        grad.addColorStop(0.35, rgba(pal.mid, alpha * 0.86));
        grad.addColorStop(0.82, rgba(pal.tip, alpha * 0.80));
        grad.addColorStop(1, rgba(pal.rim, alpha * 0.70));
      } else {
        grad.addColorStop(0, rgba(pal.backBase, alpha * 0.84));
        grad.addColorStop(0.42, rgba(pal.backMid, alpha * 0.76));
        grad.addColorStop(1, rgba(pal.backTip, alpha * 0.62));
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // 3. 3D cupping / dimensional half-tone shading (clipped strictly to petal interior)
      ctx.save();
      ctx.clip();

      var shadeGrad = ctx.createLinearGradient(-W, 0, W, 0);
      shadeGrad.addColorStop(0, 'rgba(255, 255, 255, ' + (alpha * 0.22) + ')');
      shadeGrad.addColorStop(0.46, 'rgba(255, 255, 255, 0.02)');
      shadeGrad.addColorStop(0.54, rgba(pal.crease, alpha * 0.14));
      shadeGrad.addColorStop(1, rgba(pal.crease, alpha * 0.05));
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(-W * 1.5, -L * 1.5, W * 3, L * 3);

      // 4. Center crease / fold line
      ctx.beginPath();
      ctx.moveTo(0, L * 0.75);
      ctx.quadraticCurveTo(W * p.curl * 0.4, 0, 0, -L * 0.45);
      ctx.strokeStyle = rgba(pal.crease, alpha * (isBackface ? 0.12 : 0.20));
      ctx.lineWidth = Math.max(0.6, 0.85 * p.z);
      ctx.stroke();

      ctx.restore(); // unclip

      // 5. Delicate translucent rim highlight
      ctx.strokeStyle = rgba(pal.rim, alpha * (isBackface ? 0.26 : 0.42));
      ctx.lineWidth = Math.max(0.55, 0.75 * p.z);
      ctx.stroke();

      ctx.restore();
    }
  }

  /* ── Bee Hive (sprites crawling the hive walls) ───────────────
   * Loads assets/images/sprites/bee.png once and animates several
   * copies wandering the canvas like bees walking a hive interior:
   * mostly-straight crawling with a wandering heading, and a turn
   * (not a fall-off) whenever they reach an edge. */
  function loadBeeImg() {
    if (beeImg) return;
    beeImg = new Image();
    beeImg.onload = function () {
      beeImgReady = true;
      if (currentBg === 'hive' && env.motion === 'still' && !raf && canAnimate()) {
        motionLast = physicsLast = null;
        raf = requestAnimationFrame(tick);
      }
    };
    beeImg.src = BEE_SPRITE;
  }

  function spawnBee() {
    var size = 22 + Math.random() * 14;
    return {
      x:          Math.random() * w,
      y:          Math.random() * h,
      heading:    Math.random() * Math.PI * 2,
      rest:       0,
      speed:      0.28 + Math.random() * 0.32,
      turnTimer:  60 + Math.random() * 120,
      wigglePhase: Math.random() * Math.PI * 2,
      size:       size,
      alpha:      0.65 + Math.random() * 0.3
    };
  }

  function makeHive() {
    loadBeeImg();
    bees = [];
    var count = Math.max(6, Math.min(14, Math.floor(w / 90)));
    for (var i = 0; i < count; i++) bees.push(spawnBee());
  }

  function drawHive() {
    ctx.clearRect(0, 0, w, h);
    if (currentTheme() === 'topaz') amberCells();
    if (!beeImgReady) return;

    var margin = 16;
    for (var i = 0; i < bees.length; i++) {
      var b = bees[i];

      // Wander: small continuous jitter plus an occasional bigger turn.
      b.heading += (Math.random() - 0.5) * 0.06;
      b.turnTimer--;
      if (b.turnTimer <= 0) {
        b.heading   += (Math.random() - 0.5) * 1.4;
        b.turnTimer  = 60 + Math.random() * 120;
      }

      // Slow to inspect a cell, then ease back into the walk.
      if (!b.rest && Math.random() < 0.003) b.rest = 45 + Math.floor(Math.random() * 70);
      var target = b.rest ? 0.04 : b.speed;
      if (b.rest) b.rest--;
      b.pace = (b.pace || 0) * 0.92 + target * 0.08;
      b.x += Math.cos(b.heading) * b.pace;
      b.y += Math.sin(b.heading) * b.pace;

      // Hit a wall of the hive interior: turn along it instead of leaving.
      if (b.x < margin)     { b.x = margin;     b.heading = Math.PI - b.heading; }
      if (b.x > w - margin) { b.x = w - margin; b.heading = Math.PI - b.heading; }
      if (b.y < margin)     { b.y = margin;     b.heading = -b.heading; }
      if (b.y > h - margin) { b.y = h - margin; b.heading = -b.heading; }

      var wiggle = Math.sin(t * 0.2 + b.wigglePhase) * 0.12;
      var hh = b.size * (beeImg.naturalHeight / beeImg.naturalWidth || 1);

      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.heading + wiggle);
      ctx.drawImage(beeImg, -b.size / 2, -hh / 2, b.size, hh);
      ctx.restore();
    }
  }

  /* ── Goldfish (tranquil pond; koi under the Sakura theme) ────────
   * Renders a school of goldfish (or koi, when the theme is Sakura) seen from an overhead pond
   * perspective, with smooth undulating spine physics, burst-and-glide
   * swimming locomotion, gossamer veil tails that ripple like silk,
   * gentle water ripples, rising micro-bubbles, and reactive mouse steering. */
  var pondMouse = { x: -1000, y: -1000, vx: 0, vy: 0, lastX: -1000, lastY: -1000, active: false };
  var pondMouseBound = false;

  function onPondMouseMove(e) {
    if (!env.interactive) return;
    if (currentBg !== 'goldfish') return;
    var x = e.clientX, y = e.clientY;
    if (pondMouse.active) {
      pondMouse.vx = (x - pondMouse.lastX) * 0.25;
      pondMouse.vy = (y - pondMouse.lastY) * 0.25;
    }
    pondMouse.x = x;
    pondMouse.y = y;
    pondMouse.lastX = x;
    pondMouse.lastY = y;
    pondMouse.active = true;

    // Moving mouse across pond creates occasional gentle surface ripple
    if (goldfishRipples && Math.random() < 0.16 && (Math.abs(pondMouse.vx) + Math.abs(pondMouse.vy) > 1.2)) {
      if (goldfishRipples.length < 18) {
        goldfishRipples.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 16,
          r: 4,
          maxR: 35 + Math.random() * 25,
          speed: 1.2 + Math.random() * 0.6,
          alpha: 0.38
        });
      }
    }
  }

  /* Fish looks. Goldfish under every theme; koi when the pond is under
   * Sakura (cherry blossoms over a koi pond). Colours are kept saturated
   * on purpose: the canvas sits behind light pages at reduced opacity.
   * base/dark/light shade the body (dorsal colour, rim, lit flank), fin
   * tints the fins, tail picks the caudal fin, patches the markings. */
  var GOLDFISH_LOOKS = [
    { base: [255, 86, 0],   dark: [178, 34, 0],   light: [255, 170, 40],  fin: [255, 104, 16],  tail: 'comet' },               // common comet
    { base: [255, 136, 0],  dark: [196, 70, 0],   light: [255, 214, 80],  fin: [255, 150, 30],  tail: 'fan' },                 // fantail
    { base: [238, 34, 14],  dark: [150, 12, 4],   light: [255, 112, 64],  fin: [255, 150, 120], tail: 'comet', patches: 'sarasa' },
    { base: [255, 194, 0],  dark: [204, 120, 0],  light: [255, 238, 120], fin: [255, 200, 40],  tail: 'fan' },                 // lemon / metallic yellow
    { base: [70, 120, 200], dark: [28, 58, 128],  light: [150, 192, 240], fin: [110, 156, 224], tail: 'comet', patches: 'calico' } // shubunkin
  ];
  var KOI_LOOKS = [
    { base: [255, 251, 246], dark: [150, 132, 128], light: [255, 255, 255], fin: [255, 246, 240], patches: 'kohaku' },
    { base: [255, 251, 246], dark: [150, 132, 128], light: [255, 255, 255], fin: [255, 246, 240], patches: 'sanke' },
    { base: [34, 28, 32],    dark: [6, 4, 6],       light: [96, 88, 96],    fin: [60, 50, 56],    patches: 'showa' },
    { base: [255, 251, 246], dark: [150, 132, 128], light: [255, 255, 255], fin: [255, 246, 240], patches: 'tancho' },
    { base: [255, 188, 12],  dark: [196, 116, 0],   light: [255, 240, 150], fin: [255, 210, 70],  patches: 'ogon', scales: 0.5 },
    { base: [84, 124, 176],  dark: [36, 66, 116],   light: [168, 198, 232], fin: [250, 116, 44],  patches: 'asagi', scales: 0.55 }
  ];
  var KOI_RED = [230, 28, 34], KOI_SUMI = [20, 16, 20], KOI_WHITE = [255, 252, 248];

  function pondIsKoi() { return currentTheme() === 'sakura'; }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* Markings in body coordinates: u runs 0 (snout) → 1 (tail root),
   * v −1 → 1 across the back; sizes are fractions of length / width. */
  function makeFishPatches(kind) {
    var p = [];
    function add(u, v, ru, rv, col) { p.push({ u: u, v: v, ru: ru, rv: rv, rot: rnd(-0.5, 0.5), col: col }); }
    var i, n;
    if (kind === 'sarasa') {
      n = 2 + Math.floor(Math.random() * 2);
      for (i = 0; i < n; i++) add(rnd(0.15, 0.85), rnd(-0.6, 0.6), rnd(0.08, 0.14), rnd(0.45, 0.8), [255, 246, 238]);
    } else if (kind === 'calico') {
      for (i = 0; i < 4; i++) add(rnd(0.1, 0.9), rnd(-0.7, 0.7), rnd(0.06, 0.12), rnd(0.3, 0.6), [255, 104, 18]);
      for (i = 0; i < 2; i++) add(rnd(0.2, 0.8), rnd(-0.6, 0.6), rnd(0.05, 0.09), rnd(0.25, 0.4), [250, 246, 240]);
      for (i = 0; i < 9; i++) add(rnd(0.1, 0.95), rnd(-0.85, 0.85), rnd(0.015, 0.035), rnd(0.08, 0.16), [16, 18, 30]);
    } else if (kind === 'kohaku' || kind === 'sanke') {
      n = 2 + Math.floor(Math.random() * 2);
      for (i = 0; i < n; i++) add(0.1 + i * (0.7 / n) + rnd(0, 0.08), rnd(-0.25, 0.25), rnd(0.1, 0.16), rnd(0.55, 0.9), KOI_RED);
      if (kind === 'sanke') for (i = 0; i < 4; i++) add(rnd(0.3, 0.9), rnd(-0.6, 0.6), rnd(0.03, 0.06), rnd(0.15, 0.3), KOI_SUMI);
    } else if (kind === 'showa') {
      add(rnd(0.05, 0.15), rnd(-0.2, 0.2), 0.12, 0.7, KOI_RED);
      add(rnd(0.4, 0.6), rnd(-0.3, 0.3), rnd(0.1, 0.14), rnd(0.5, 0.8), KOI_RED);
      for (i = 0; i < 3; i++) add(rnd(0.15, 0.85), rnd(-0.7, 0.7), rnd(0.06, 0.1), rnd(0.25, 0.45), KOI_WHITE);
    } else if (kind === 'tancho') {
      p.push({ u: 0.12, v: 0, ru: 0.065, rv: 0.42, rot: 0, col: KOI_RED, round: true });
    } else if (kind === 'asagi') {
      for (i = 0; i < 6; i++) add(0.2 + i * 0.13, i % 2 ? 0.95 : -0.95, 0.09, 0.32, [250, 100, 30]);
      add(0.06, 0, 0.07, 0.5, [214, 228, 240]);
    }
    return p;
  }

  /* Point on the bent spine at u (0..1), offset v half-widths sideways. */
  function fishPoint(nodes, hw, u, v) {
    var s = Math.max(0, Math.min(3.999, u * 4)), i = Math.floor(s), k = s - i;
    var a = nodes[i], b = nodes[i + 1];
    var ang = a.angle + (b.angle - a.angle) * k;
    var half = hw[i] + (hw[i + 1] - hw[i]) * k;
    var x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
    return { x: x - Math.sin(ang) * half * v, y: y + Math.cos(ang) * half * v, angle: ang, half: half };
  }

  function bodyPath(nodes, hw, dx, dy) {
    var L = [], R = [];
    for (var i = 0; i <= 4; i++) {
      var n = nodes[i], px = -Math.sin(n.angle) * hw[i], py = Math.cos(n.angle) * hw[i];
      L.push({ x: n.x + px + dx, y: n.y + py + dy });
      R.push({ x: n.x - px + dx, y: n.y - py + dy });
    }
    var head = nodes[0], nose = hw[0] * 0.9;
    var nx = head.x + Math.cos(head.angle) * nose + dx, ny = head.y + Math.sin(head.angle) * nose + dy;
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.bezierCurveTo(nx - Math.sin(head.angle) * hw[0] * 0.9, ny + Math.cos(head.angle) * hw[0] * 0.9, L[0].x, L[0].y, L[1].x, L[1].y);
    ctx.bezierCurveTo(L[2].x, L[2].y, L[3].x, L[3].y, L[4].x, L[4].y);
    ctx.lineTo(R[4].x, R[4].y);
    ctx.bezierCurveTo(R[3].x, R[3].y, R[2].x, R[2].y, R[1].x, R[1].y);
    ctx.bezierCurveTo(R[0].x, R[0].y, nx + Math.sin(head.angle) * hw[0] * 0.9, ny - Math.cos(head.angle) * hw[0] * 0.9, nx, ny);
    ctx.closePath();
  }

  function rgbaA(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  /* One fin as a fan from a root point: spread (rad) either side of ang. */
  function drawFin(x, y, ang, len, spread, col, alpha, rays) {
    var tx = x + Math.cos(ang) * len, ty = y + Math.sin(ang) * len;
    var ax = x + Math.cos(ang - spread) * len * 0.92, ay = y + Math.sin(ang - spread) * len * 0.92;
    var bx = x + Math.cos(ang + spread) * len * 0.92, by = y + Math.sin(ang + spread) * len * 0.92;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(ang - spread * 1.1) * len * 0.6, y + Math.sin(ang - spread * 1.1) * len * 0.6, ax, ay);
    ctx.quadraticCurveTo(tx, ty, bx, by);
    ctx.quadraticCurveTo(x + Math.cos(ang + spread * 1.1) * len * 0.6, y + Math.sin(ang + spread * 1.1) * len * 0.6, x, y);
    ctx.closePath();
    var g = ctx.createLinearGradient(x, y, tx, ty);
    g.addColorStop(0, rgbaA(col, alpha));
    g.addColorStop(0.6, rgbaA(col, alpha * 0.72));
    g.addColorStop(1, rgbaA(col, alpha * 0.35));
    ctx.fillStyle = g;
    ctx.fill();
    if (rays) {
      ctx.beginPath();
      for (var r = -rays; r <= rays; r++) {
        var ra = ang + (r / rays) * spread * 0.85;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ra) * len * 0.88, y + Math.sin(ra) * len * 0.88);
      }
      ctx.strokeStyle = rgbaA([255, 255, 255], alpha * 0.35);
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }

  function drawPondFish(f, nodes) {
    var look = f.look, koi = f.koi, L = f.length, W = f.width;
    var hw = koi ? [W * 0.3, W * 0.47, W * 0.5, W * 0.33, W * 0.12]
                 : [W * 0.34, W * 0.5, W * 0.52, W * 0.32, W * 0.11];
    var head = nodes[0], tailBase = nodes[4];

    // Shadow on the pond floor: the same silhouette, offset and faint.
    bodyPath(nodes, hw, L * 0.1, L * 0.16);
    ctx.fillStyle = 'rgba(30, 40, 60, 0.16)';
    ctx.fill();

    // Pectoral + pelvic fins (under the body).
    var flutter = Math.sin(f.finPhase) * 0.3;
    var pecRoot = fishPoint(nodes, hw, 0.24, 0), pelRoot = fishPoint(nodes, hw, 0.62, 0);
    for (var side = -1; side <= 1; side += 2) {
      var pr = fishPoint(nodes, hw, 0.24, side * 0.7);
      drawFin(pr.x, pr.y, pecRoot.angle + Math.PI - side * (1.05 + flutter), L * (koi ? 0.26 : 0.3), koi ? 0.42 : 0.34, look.fin, 0.88, 3);
      var pl = fishPoint(nodes, hw, 0.62, side * 0.6);
      drawFin(pl.x, pl.y, pelRoot.angle + Math.PI - side * (0.75 - flutter * 0.5), L * 0.16, 0.3, look.fin, 0.8, 0);
    }

    // Tail: comet = long forked, fan = double fan tail, koi = short forked.
    var tailType = koi ? 'koi' : look.tail;
    var wave1 = Math.sin(f.swimPhase - 3.4), wave2 = Math.sin(f.swimPhase - 4.1);
    var back = tailBase.angle + Math.PI;
    if (tailType === 'fan') {
      drawFin(tailBase.x, tailBase.y, back + 0.5 + wave1 * 0.35, L * 0.62, 0.42, look.fin, 0.88, 4);
      drawFin(tailBase.x, tailBase.y, back - 0.5 + wave2 * 0.35, L * 0.58, 0.42, look.fin, 0.85, 4);
    } else {
      var tlen = tailType === 'koi' ? L * 0.34 : L * 0.66, fork = tailType === 'koi' ? 0.36 : 0.3;
      drawFin(tailBase.x, tailBase.y, back + fork + wave1 * 0.32, tlen, 0.26, look.fin, 0.9, 3);
      drawFin(tailBase.x, tailBase.y, back - fork + wave2 * 0.32, tlen * 0.96, 0.26, look.fin, 0.86, 3);
    }

    // Body, lit from the upper left: the rim facing the light is bright,
    // the far rim falls into shadow, the back carries the strong colour.
    var mid = nodes[2], perpX = -Math.sin(mid.angle), perpY = Math.cos(mid.angle);
    if (perpX + perpY > 0) { perpX = -perpX; perpY = -perpY; } // point perp toward the light
    var half = hw[2] * 1.05;
    var bg = ctx.createLinearGradient(mid.x + perpX * half, mid.y + perpY * half, mid.x - perpX * half, mid.y - perpY * half);
    bg.addColorStop(0, rgbaA(look.light, 1));
    bg.addColorStop(0.3, rgbaA(look.base, 1));
    bg.addColorStop(0.7, rgbaA(look.base, 1));
    bg.addColorStop(1, rgbaA(look.dark, 1));
    bodyPath(nodes, hw, 0, 0);
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Markings
    for (var pi = 0; pi < f.patches.length; pi++) {
      var pt = f.patches[pi], at = fishPoint(nodes, hw, pt.u, pt.v);
      ctx.beginPath();
      ctx.ellipse(at.x, at.y, Math.max(1, pt.ru * L), Math.max(1, pt.rv * at.half), at.angle + pt.rot * (pt.round ? 0 : 1), 0, Math.PI * 2);
      ctx.fillStyle = rgbaA(pt.col, 0.96);
      ctx.fill();
    }
    // Scales: rows of crescents opening toward the tail, one stroke.
    var scaleA = koi ? (look.scales || 0.22) : 0.38;
    var sr = Math.max(1.4, W * (koi ? 0.085 : 0.1));
    ctx.beginPath();
    for (var su = 0.26, row = 0; su < 0.92; su += 0.07, row++) {
      for (var sv = -0.8 + (row % 2) * 0.27; sv <= 0.85; sv += 0.54) {
        var sp = fishPoint(nodes, hw, su, sv), ta = sp.angle + Math.PI;
        ctx.moveTo(sp.x + Math.cos(ta - 1.15) * sr, sp.y + Math.sin(ta - 1.15) * sr);
        ctx.arc(sp.x, sp.y, sr, ta - 1.15, ta + 1.15);
      }
    }
    ctx.strokeStyle = rgbaA(look.dark, scaleA);
    ctx.lineWidth = 0.7;
    ctx.stroke();
    // Wet sheen along the back, on the lit side.
    var s0 = fishPoint(nodes, hw, 0.18, 0.28), s1 = fishPoint(nodes, hw, 0.5, 0.3), s2 = fishPoint(nodes, hw, 0.82, 0.22);
    var flip = ((-Math.sin(mid.angle)) * perpX + Math.cos(mid.angle) * perpY) > 0 ? 1 : -1;
    if (flip < 0) { s0 = fishPoint(nodes, hw, 0.18, -0.28); s1 = fishPoint(nodes, hw, 0.5, -0.3); s2 = fishPoint(nodes, hw, 0.82, -0.22); }
    ctx.beginPath();
    ctx.moveTo(s0.x, s0.y);
    ctx.quadraticCurveTo(s1.x, s1.y, s2.x, s2.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (koi && look.patches === 'ogon' ? 0.75 : 0.5) + ')';
    ctx.lineWidth = Math.max(1, W * 0.09);
    ctx.lineCap = 'round';
    ctx.stroke();
    // Gill cover
    var g0 = fishPoint(nodes, hw, 0.2, -0.85), g1 = fishPoint(nodes, hw, 0.25, 0), g2 = fishPoint(nodes, hw, 0.2, 0.85);
    ctx.beginPath();
    ctx.moveTo(g0.x, g0.y);
    ctx.quadraticCurveTo(g1.x, g1.y, g2.x, g2.y);
    ctx.strokeStyle = rgbaA(look.dark, 0.35);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();

    // Outline keeps the fish readable on light pages.
    bodyPath(nodes, hw, 0, 0);
    ctx.strokeStyle = rgbaA(look.dark, koi ? 0.55 : 0.6);
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Dorsal fin: a thin ridge down the back that leans with the stroke.
    var lean = Math.sin(f.swimPhase - 1.2) * 0.35;
    var d0 = fishPoint(nodes, hw, 0.32, 0), d1 = fishPoint(nodes, hw, 0.55, lean), d2 = fishPoint(nodes, hw, 0.78, lean * 1.4);
    ctx.beginPath();
    ctx.moveTo(d0.x, d0.y);
    ctx.quadraticCurveTo(d1.x, d1.y, d2.x, d2.y);
    ctx.strokeStyle = rgbaA(koi ? look.dark : look.fin, 0.55);
    ctx.lineWidth = Math.max(1.2, W * 0.13);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Eyes sit on the sides of the head (goldfish eyes bulge past the outline).
    var er = Math.max(1.3, L * (koi ? 0.024 : 0.04));
    for (var es = -1; es <= 1; es += 2) {
      var ep = fishPoint(nodes, hw, 0.09, es * (koi ? 0.82 : 1.0));
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, er, 0, Math.PI * 2);
      ctx.fillStyle = koi ? '#2a1d18' : 'rgba(255, 214, 120, 1)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, er * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = '#120804';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ep.x - er * 0.3, ep.y - er * 0.3, er * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    // Koi barbels: two short whiskers at the corners of the mouth.
    if (koi) {
      var nose = fishPoint(nodes, hw, 0, 0), sway = Math.sin(f.finPhase * 0.7) * 0.25;
      ctx.beginPath();
      for (var bs = -1; bs <= 1; bs += 2) {
        var bx = nose.x - Math.sin(head.angle) * hw[0] * 0.5 * bs, by = nose.y + Math.cos(head.angle) * hw[0] * 0.5 * bs;
        var ba = head.angle + bs * (0.9 + sway);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * L * 0.07, by + Math.sin(ba) * L * 0.07);
      }
      ctx.strokeStyle = rgbaA(look.dark, 0.7);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  /* Cherry blossom petals floating on the koi pond's surface. */
  function spawnSurfacePetal() {
    return { x: Math.random() * (w || 800), y: Math.random() * (h || 600), rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.006, vx: 0.08 + Math.random() * 0.14, vy: (Math.random() - 0.5) * 0.08,
      s: 5 + Math.random() * 5, bob: Math.random() * Math.PI * 2 };
  }

  function drawSurfacePetals() {
    if (!koiPetals) return;
    for (var i = 0; i < koiPetals.length; i++) {
      var p = koiPetals[i];
      p.x += p.vx; p.y += p.vy + Math.sin(t * 0.01 + p.bob) * 0.04; p.rot += p.vr;
      if (p.x > w + 12) { p.x = -12; p.y = Math.random() * h; }
      if (p.y < -12) p.y = h + 12; else if (p.y > h + 12) p.y = -12;
      var r = p.s;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.moveTo(0, r);
      ctx.bezierCurveTo(-r * 0.9, r * 0.4, -r * 0.7, -r * 0.8, -r * 0.18, -r);
      ctx.lineTo(0, -r * 0.72);
      ctx.lineTo(r * 0.18, -r);
      ctx.bezierCurveTo(r * 0.7, -r * 0.8, r * 0.9, r * 0.4, 0, r);
      ctx.fillStyle = 'rgba(255, 168, 204, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 84, 140, 0.55)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  function spawnGoldfish() {
    var koi = pondIsKoi();
    var looks = koi ? KOI_LOOKS : GOLDFISH_LOOKS;
    var look = looks[Math.floor(Math.random() * looks.length)];
    var length = koi ? 54 + Math.random() * 34 : 34 + Math.random() * 22; // koi are longer, slimmer
    var angle = Math.random() * Math.PI * 2;
    var baseSpeed = (koi ? 0.38 : 0.45) + Math.random() * 0.4;
    return {
      x: Math.random() * (w || 800),
      y: Math.random() * (h || 600),
      heading: angle,
      targetHeading: angle,
      turnTimer: 45 + Math.floor(Math.random() * 90),
      speed: baseSpeed,
      baseSpeed: baseSpeed,
      burstTimer: Math.floor(Math.random() * 120),
      length: length,
      width: length * (koi ? 0.3 : 0.42),
      swimPhase: Math.random() * Math.PI * 2,
      finPhase: Math.random() * Math.PI * 2,
      koi: koi,
      look: look,
      patches: makeFishPatches(look.patches),
      wakeCooldown: Math.floor(Math.random() * 60)
    };
  }

  function spawnPondBubble(customY) {
    return {
      x: Math.random() * (w || 800),
      y: (customY !== undefined) ? customY : Math.random() * (h || 600),
      r: 1.2 + Math.random() * 2.2,
      speed: 0.35 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.25,
      seed: Math.random() * 100,
      alpha: 0.25 + Math.random() * 0.35
    };
  }

  function makeGoldfish() {
    if (!pondMouseBound && typeof window !== 'undefined') {
      window.addEventListener('mousemove', onPondMouseMove, { passive: true });
      pondMouseBound = true;
    }
    goldfishSchool = [];
    var koi = pondIsKoi();
    var count = Math.max(4, Math.min(koi ? 8 : 10, Math.floor((w || 800) / (koi ? 170 : 130))));
    koiPetals = null;
    if (koi) {
      koiPetals = [];
      var petalCount = Math.max(6, Math.min(14, Math.floor((w || 800) / 110)));
      for (var pp = 0; pp < petalCount; pp++) koiPetals.push(spawnSurfacePetal());
    }
    for (var i = 0; i < count; i++) {
      goldfishSchool.push(spawnGoldfish());
    }

    goldfishRipples = [];

    goldfishBubbles = [];
    var bubbleCount = Math.max(8, Math.min(16, Math.floor((w || 800) / 90)));
    for (var b = 0; b < bubbleCount; b++) {
      goldfishBubbles.push(spawnPondBubble());
    }
  }

  // Use shared vertices so adjoining ripples meet as the light moves.
  function pondLight() {
    var span = Math.max(65, w / 13, h / 10);
    var time = t * 0.009;
    ctx.save();
    ctx.beginPath();
    for (var row = -1; row <= Math.ceil(h / span) + 1; row++) {
      var lastX, lastY;
      for (var col = -1; col <= Math.ceil(w / span) + 1; col++) {
        var x = span * (col + 0.26 * Math.sin(row * 2.4 + col + time));
        var y = span * (row + 0.28 * Math.cos(col * 2.1 - row - time * 0.8));
        if (col > -1) ctx.quadraticCurveTo((lastX + x) / 2, lastY, x, y);
        ctx.moveTo(x, y);
        var nextX = span * (col + 0.26 * Math.sin((row + 1) * 2.4 + col + time));
        var nextY = span * (row + 1 + 0.28 * Math.cos(col * 2.1 - row - 1 - time * 0.8));
        ctx.quadraticCurveTo(x, (y + nextY) / 2, nextX, nextY);
        ctx.moveTo(x, y);
        lastX = x; lastY = y;
      }
    }
    ctx.strokeStyle = 'rgba(255,249,199,.15)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,239,.36)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Ribbon grass rooted at the margins, behind the swimming school.
    for (var side = 0; side < 2; side++) {
      ctx.save();
      ctx.translate(side ? w : 0, h);
      ctx.scale(side ? -1 : 1, 1);
      for (var i = 0; i < 9; i++) {
        var len = Math.min(h * 0.32, w * 0.33) * (0.7 + 0.29 * Math.cos(i * 4));
        var root = i * len * 0.045;
        var bend = len * (0.17 + 0.15 * Math.sin(time + i * 0.42 + side));
        ctx.beginPath();
        ctx.moveTo(root, 0);
        ctx.bezierCurveTo(root - bend, -len * 0.38, root + bend, -len * 0.55, root + bend, -len);
        ctx.bezierCurveTo(root + bend * 1.45, -len * 0.6, root - bend + 19, -len * 0.34, root + 13, 0);
        ctx.fillStyle = i % 2 ? 'rgba(22,108,89,.66)' : 'rgba(83,143,81,.56)';
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Cache the print or skyline at display resolution. Only the water and petals move.
  var landscape;
  function scenery(name, paint) {
    var key = [name,w,h,canvas.width,canvas.height,economy].join('/');
    if (landscape && landscape.key === key) return landscape;
    var plate = document.createElement('canvas');
    plate.width = canvas.width;
    plate.height = canvas.height;
    var g = plate.getContext('2d'), seed = 1849;
    g.scale(plate.width/w, plate.height/h);
    function random() {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed/4294967296;
    }
    landscape = {key:key, plate:plate};
    paint(g, random, landscape);
    return landscape;
  }

  function paintHarbor(g, random, scene) {
    var shore = h*.64, unit = Math.min(w,h), sx = w*.84, sy = h*.365;
    var sky = g.createLinearGradient(0,0,0,shore);
    ['#161433','#423266','#975687','#fe917e','#ffd59e'].forEach(function(color,i){
      sky.addColorStop([0,.39,.68,.88,1][i],color);
    });
    g.fillStyle = sky;
    g.fillRect(0,0,w,shore+1);
    function glow(x,y,r,color) {
      var bloom = g.createRadialGradient(x,y,0,x,y,r);
      bloom.addColorStop(0,color);
      bloom.addColorStop(1,'transparent');
      g.fillStyle = bloom;
      g.fillRect(x-r,y-r,r*2,r*2);
    }
    glow(sx,sy,unit*.34,'#ffaf64');
    g.fillStyle = '#fff2bd';
    g.beginPath();
    g.arc(sx,sy,unit*.065,0,Math.PI*2);
    g.fill();
    for(var i=0;i<85;i++){
      g.fillStyle = i%2 ? '#ffbeaa24' : '#59255618';
      g.beginPath();
      g.ellipse(random()*w,shore*(.4+random()*.5),unit*random()*.16,random()*2,-.025,0,Math.PI*2);
      g.fill();
    }
    for(var layer=0;layer<3;layer++){
      for(var x=-10;x<w;){
        var width = 5+unit*(.012+random()*.034)*(1+layer*.45);
        var top = shore-unit*(.035+random()*.19)*(.36+layer*.45)*(.3+Math.min(1,Math.abs(x-sx)/(.22*w)));
        g.fillStyle = ['#975679','#543964','#201e43'][layer];
        g.fillRect(x,top,width+1,shore-top);
        g.fillRect(x+width*.2,top-5,width*.37,6);
        g.fillStyle = '#ff9e9540';
        g.fillRect(x+(x<sx?width*.8:0),top,width*.2,shore-top);
        if(layer===2){
          var neon = ['#59faff','#ff52b2','#ffbd83'][Math.floor(random()*3)];
          if(random()<.4){
            g.fillStyle = '#282044';
            g.fillRect(x+width*.32,top-22,1,20);
            g.fillStyle = '#ff6655';
            g.fillRect(x+width*.32,top-23,2,2);
          }
          for(var y=top+4;y<shore-4;y+=5){
            for(var j=3;j<width-3;j+=5){
              if(random()<.64) continue;
              g.fillStyle = random()<.6?'#ffdb9e99':neon;
              g.fillRect(x+j,y,2.4,1.5);
            }
          }
          glow(x,shore-4,width,neon+'99');
          g.fillStyle = neon;
          if(random()<.45) g.fillRect(x,top,1.6,shore-top);
          g.fillRect(x,shore-5,width*.7,2);
          g.fillStyle = '#fffadd';
          g.fillRect(x,shore-4,4,2);
        }
        x+=width;
      }
    }
    // Downsample once for sampling the reflected city in the wave field.
    var water = scene.water = document.createElement('canvas');
    var W = water.width = Math.max(1,Math.min(economy?360:720,Math.round(w*.65)));
    var H = water.height = Math.max(1,Math.min(economy?108:210,Math.round(h*.31)));
    var c = scene.c = water.getContext('2d');
    c.drawImage(scene.plate,0,0,canvas.width,canvas.height*.64,0,0,W,H);
    scene.sky = c.getImageData(0,0,W,H).data;
    scene.frame = c.createImageData(W,H);
    scene.noise = Float32Array.from({length:65536},function(){return random()-.5;});
  }

  function drawHarbor() {
    var s = scenery('harbor',paintHarbor);
    var W=s.water.width,H=s.water.height,out=s.frame.data,clock=t*.018;
    ctx.drawImage(s.plate,0,0,w,h);
    for(var y=0,k=0;y<H;y++){
      var d=y/H, scale=1+5*d, z=100*Math.log(1+5*d);
      var phase=z+clock, swell=Math.sin(z*.37-clock);
      for(var x=0;x<W;x++,k+=4){
        var u=x/W, a=u*80/scale;
        // Crossing wave trains and fine capillary ripples stretch toward the viewer.
        var ripple=Math.sin(phase+a+1.7*Math.sin(a*.7+phase*.45))+
          .6*Math.sin(z*2.34-a*1.8-clock*1.3)+.32*Math.sin(z*5+a*4+clock*2);
        var rough=s.noise[(y*733+x)&65535];
        var cross=Math.sin(a*2.6+z*.64-clock*.74)+Math.sin(a*5.7-z*1.4+clock);
        ripple+=.34*cross;
        var slope=ripple*.48+.2*swell+rough*.36;
        var row=Math.min(H-1,Math.floor(H*Math.abs(d*.57+(.045+.38*d)*slope)));
        var col=Math.max(0,Math.min(W-1,Math.floor(x+scale*(slope+rough)*2)));
        var p=((H-1-row)*W+col)*4;
        var shine=Math.max(0,1-Math.abs(u-.84+slope*.044)/(.018+.055*d));
        var gold=shine*shine*Math.max(0,1-Math.abs(row/H-.43)*7)*175;
        var gain=(.81-.49*d)*(.9+.2*ripple);
        out[k]=10+s.sky[p]*gain+gold;
        out[k+1]=13+s.sky[p+1]*gain+gold*.68;
        out[k+2]=37+s.sky[p+2]*gain+gold*.26+8*ripple;
        out[k+3]=255;
      }
    }
    s.c.putImageData(s.frame,0,0);
    ctx.drawImage(s.water,0,Math.floor(h*.64),w,Math.ceil(h*.36));
  }

  function drawGoldfish() {
    ctx.clearRect(0, 0, w, h);
    var rgb = accentRGB();
    if (goldfishSchool && goldfishSchool[0] && goldfishSchool[0].koi) {
      // Koi pond water: a deep jade wash so white Kohaku and Tancho stand out.
      ctx.fillStyle = 'rgba(40, 140, 128, 0.08)';
      ctx.fillRect(0, 0, w, h);
    }

    // 1. Soft sunlight caustics drifting across pond bottom
    var c1x = (0.32 + Math.sin(t * 0.00035) * 0.18) * w;
    var c1y = (0.38 + Math.cos(t * 0.00028) * 0.16) * h;
    var c1r = Math.max(w, h) * 0.38;
    var g1 = ctx.createRadialGradient(c1x, c1y, 0, c1x, c1y, c1r);
    g1.addColorStop(0, rgba(rgb, 0.08));
    g1.addColorStop(0.5, rgba(rgb, 0.03));
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    var c2x = (0.72 + Math.cos(t * 0.00032) * 0.16) * w;
    var c2y = (0.68 + Math.sin(t * 0.00038) * 0.18) * h;
    var c2r = Math.max(w, h) * 0.42;
    var g2 = ctx.createRadialGradient(c2x, c2y, 0, c2x, c2y, c2r);
    g2.addColorStop(0, rgba([255, 215, 120], 0.06));
    g2.addColorStop(0.5, rgba([255, 215, 120], 0.02));
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    pondLight();

    // 2. Water micro-bubbles gently rising
    if (goldfishBubbles) {
      for (var bi = 0; bi < goldfishBubbles.length; bi++) {
        var bub = goldfishBubbles[bi];
        bub.y -= bub.speed;
        bub.x += bub.drift + Math.sin(t * 0.025 + bub.seed) * 0.35;
        if (bub.y < -12) {
          goldfishBubbles[bi] = spawnPondBubble(h + 12 + Math.random() * 20);
          continue;
        }
        if (bub.x < 0) bub.x = w;
        if (bub.x > w) bub.x = 0;

        ctx.beginPath();
        ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(rgb, bub.alpha * 0.4);
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bub.x - bub.r * 0.3, bub.y - bub.r * 0.3, bub.r * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (bub.alpha * 0.75) + ')';
        ctx.fill();
      }
    }

    // 3. Water surface ripples expanding
    if (goldfishRipples) {
      for (var ri = goldfishRipples.length - 1; ri >= 0; ri--) {
        var rip = goldfishRipples[ri];
        rip.r += rip.speed;
        var progress = rip.r / rip.maxR;
        if (progress >= 1.0) {
          goldfishRipples.splice(ri, 1);
          continue;
        }
        var ripAlpha = rip.alpha * (1.0 - progress);

        // Outer specular ripple ring
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (ripAlpha * 0.55) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Inner refraction ring
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.r * 0.82, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(rgb, ripAlpha * 0.28);
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }

    // Random calm pond drop ripple every now and then
    if (goldfishRipples && Math.random() < 0.007 && goldfishRipples.length < 12) {
      goldfishRipples.push({
        x: 40 + Math.random() * Math.max(10, w - 80),
        y: 40 + Math.random() * Math.max(10, h - 80),
        r: 3,
        maxR: 45 + Math.random() * 30,
        speed: 1.1 + Math.random() * 0.5,
        alpha: 0.32
      });
    }

    // 4. Update and render Goldfish School
    if (!goldfishSchool) return;

    var margin = 55;
    for (var fi = 0; fi < goldfishSchool.length; fi++) {
      var f = goldfishSchool[fi];

      // Swimming rhythm: burst-and-glide cycle
      f.burstTimer--;
      if (f.burstTimer <= 0) {
        f.burstTimer = 80 + Math.floor(Math.random() * 120);
        f.speed = f.baseSpeed * (1.3 + Math.random() * 0.5);
      } else {
        f.speed += (f.baseSpeed - f.speed) * 0.025; // Ease back to cruising glide
      }

      // Smooth steering & turning
      f.turnTimer--;
      if (f.turnTimer <= 0) {
        f.targetHeading += (Math.random() - 0.5) * 1.2;
        f.turnTimer = 60 + Math.floor(Math.random() * 100);
      }

      // Boundary avoidance (smooth turn back into pond)
      if (f.x < margin)     f.targetHeading = (f.targetHeading + (0 - f.targetHeading) * 0.2);
      if (f.x > w - margin) f.targetHeading = (f.targetHeading + (Math.PI - f.targetHeading) * 0.2);
      if (f.y < margin)     f.targetHeading = (f.targetHeading + (Math.PI * 0.5 - f.targetHeading) * 0.2);
      if (f.y > h - margin) f.targetHeading = (f.targetHeading + (-Math.PI * 0.5 - f.targetHeading) * 0.2);

      // Mouse evasion / interaction
      if (pondMouse.active) {
        var mdx = f.x - pondMouse.x;
        var mdy = f.y - pondMouse.y;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 140 && mdist > 1) {
          var repulseAngle = Math.atan2(mdy, mdx);
          var repulseStr = (1 - mdist / 140) * 0.45;
          f.targetHeading = repulseAngle;
          f.speed = Math.min(f.baseSpeed * 2.4, f.speed + repulseStr * 0.8);
          // Tail flick wake ripple
          if (goldfishRipples && f.wakeCooldown <= 0 && Math.random() < 0.4) {
            goldfishRipples.push({
              x: f.x - Math.cos(f.heading) * f.length * 0.5,
              y: f.y - Math.sin(f.heading) * f.length * 0.5,
              r: 3,
              maxR: 40 + Math.random() * 20,
              speed: 1.4,
              alpha: 0.35
            });
            f.wakeCooldown = 30;
          }
        }
      }

      // Smooth heading interpolation (shortest angular path)
      var dHeading = f.targetHeading - f.heading;
      while (dHeading < -Math.PI) dHeading += Math.PI * 2;
      while (dHeading > Math.PI)  dHeading -= Math.PI * 2;
      f.heading += dHeading * 0.045;

      // Position update
      f.x += Math.cos(f.heading) * f.speed;
      f.y += Math.sin(f.heading) * f.speed;

      // Keep inside bounds wrap cushion
      if (f.x < -f.length) f.x = w + f.length;
      if (f.x > w + f.length) f.x = -f.length;
      if (f.y < -f.length) f.y = h + f.length;
      if (f.y > h + f.length) f.y = -f.length;

      // Phase updates
      f.swimPhase += f.speed * 0.18 + 0.032;
      f.finPhase  += f.speed * 0.14 + 0.045;
      if (f.wakeCooldown > 0) f.wakeCooldown--;

      // ── Render Fish Geometry ──
      var L = f.length;
      var W = f.width;

      // 5 Spine Vertebrae Nodes: 0=snout, 1=gills, 2=mid, 3=rear, 4=peduncle
      var segLens = [0, L * 0.22, L * 0.28, L * 0.28, L * 0.22];
      var nodes = [{ x: f.x, y: f.y, angle: f.heading }];
      for (var si = 1; si <= 4; si++) {
        var prevNode = nodes[si - 1];
        var waveLag = f.swimPhase - si * 0.82;
        var segAng = f.heading + Math.sin(waveLag) * (0.04 + si * 0.075);
        nodes.push({
          x: prevNode.x - Math.cos(segAng) * segLens[si],
          y: prevNode.y - Math.sin(segAng) * segLens[si],
          angle: segAng
        });
      }

      drawPondFish(f, nodes);
    }

    // 5. Blossoms resting on the surface, above the fish
    if (koiPetals) drawSurfacePetals();
  }

  /* ── Aurora (sine-wave light bands) ─────────────────────────── */
  function drawAurora() {
    ctx.clearRect(0, 0, w, h);
    var rgb = accentRGB();

    var bands = [
      { a: 0.13, phase: 0,    freq: 0.0034, amp: 0.13, yBase: 0.28 },
      { a: 0.09, phase: 2.09, freq: 0.0042, amp: 0.11, yBase: 0.52 },
      { a: 0.07, phase: 4.19, freq: 0.0027, amp: 0.16, yBase: 0.74 }
    ];

    for (var i = 0; i < bands.length; i++) {
      var bd = bands[i];
      ctx.beginPath();
      var stride = economy ? 10 : 4;
      for (var sample = 0; sample < w + stride; sample += stride) {
        var x = Math.min(sample, w);
        var y = (bd.yBase + bd.amp * Math.sin((x + view.x * 14 * i) * bd.freq + t * (0.0017 + i * 0.0005) + bd.phase)) * h;
        y += view.y * (i + 1) * 5 + h * 0.035 * Math.sin(x * 0.009 - t * 0.003 + i);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      var curtain = ctx.createLinearGradient(0, (bd.yBase - 0.2) * h, 0, (bd.yBase + 0.38) * h);
      curtain.addColorStop(0, rgba(rgb, bd.a * 1.6));
      curtain.addColorStop(0.36, rgba(rgb, bd.a));
      curtain.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = curtain;
      ctx.fill();
    }
  }

  /* ── Mandelbrot (live escape-time fractal, lava-lamp drift) ────
   * Normally drawn by canvas-bg-mandelbrot.js (WebGL, full resolution,
   * a zoom tour of the set's landmarks). This CPU version is its fallback:
   * rendered into a small offscreen buffer (real per-pixel escape-time
   * math, not a decorative gradient) and scaled up onto the visible
   * canvas with a soft blur — full-resolution per frame would be too
   * slow, and the blur turns the low-res pixelation into smooth liquid
   * blobs instead of a static picture. The view point drifts along a
   * slow Lissajous path near the fractal boundary while breathing
   * in and out and gently turning, so self-similar detail keeps folding
   * into new shapes rather than just spinning a fixed picture. */
  var MANDEL_MAX_ITER = 60;
  var MANDEL_CENTER_X = -0.745;
  var MANDEL_CENTER_Y = 0.115;
  var MANDEL_ZOOM = 2.4;

  function makeMandelbrot() {
    var cw = Math.max(80, Math.min(220, Math.round(w / 5.5)));
    var ch = Math.max(56, Math.min(160, Math.round(h / 5.5)));
    var off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    mandel = { cw: cw, ch: ch, octx: off.getContext('2d'), canvas: off };
  }

  function drawMandelbrot(now) {
    if (mandelRenderer && mandelRenderer.draw(ctx, w, h, now, motionClock / 1000)) return;
    if (!mandel) makeMandelbrot();
    var cw = mandel.cw, ch = mandel.ch, octx = mandel.octx;
    var img = octx.createImageData(cw, ch);
    var data = img.data;
    var pal = themePalette();

    var angle = t * 0.00012;
    var cosA = Math.cos(angle), sinA = Math.sin(angle);
    var zoomPulse = 1 + Math.sin(t * 0.00008) * 0.25;
    var scale = (MANDEL_ZOOM / w) / zoomPulse;
    var driftX = Math.sin(t * 0.00009) * 0.12;
    var driftY = Math.cos(t * 0.00007) * 0.10;
    var colorPhase = t * 0.00025;

    var themeId = currentTheme();
    var isGoldfish = (themeId === 'goldfish');

    for (var py = 0; py < ch; py++) {
      var scY = Math.floor(py / 6);
      var scRowOffset = (scY % 2 === 1) ? 3 : 0;
      for (var px = 0; px < cw; px++) {
        var nx = (px - cw / 2) * scale * w / cw;
        var ny = (py - ch / 2) * scale * h / ch;
        var rx = nx * cosA - ny * sinA;
        var ry = nx * sinA + ny * cosA;
        var cx = MANDEL_CENTER_X + driftX + rx;
        var cy = MANDEL_CENTER_Y + driftY + ry;

        var x = 0, y = 0, x2 = 0, y2 = 0, iter = 0;
        while (x2 + y2 <= 4 && iter < MANDEL_MAX_ITER) {
          y = 2 * x * y + cy;
          x = x2 - y2 + cx;
          x2 = x * x;
          y2 = y * y;
          iter++;
        }

        var idx = (py * cw + px) * 4;
        var col;
        if (iter >= MANDEL_MAX_ITER) {
          col = pal[0];
          data[idx] = col[0] * 0.4; data[idx + 1] = col[1] * 0.4; data[idx + 2] = col[2] * 0.4;
        } else {
          var logZn = Math.log(x2 + y2) / 2;
          var nu = Math.log(logZn / Math.LN2) / Math.LN2;
          var smooth = (iter + 1 - nu) / MANDEL_MAX_ITER;
          col = paletteColor(pal, Math.log2(1 + smooth * MANDEL_MAX_ITER) * 0.24 + colorPhase);
          var r = col[0], g = col[1], b = col[2];
          if (isGoldfish) {
            var scX = (px + scRowOffset) % 6 - 3;
            var scD = Math.sqrt(scX * scX + (py % 6) * (py % 6));
            if (scD >= 2.0 && scD <= 3.2) { r = Math.min(255, r + 45); g = Math.min(255, g + 35); }
          }
          data[idx] = r; data[idx + 1] = g; data[idx + 2] = b;
        }
        data[idx + 3] = 255;
      }
    }

    octx.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    if ('filter' in ctx) ctx.filter = 'blur(3px)';
    ctx.drawImage(mandel.canvas, 0, 0, cw, ch, 0, 0, w, h);
    if ('filter' in ctx) ctx.filter = 'none';
  }

  /* ── Lava Lamp (buoyant procedural lava physics with neon depth) ─ */
  function onLavaMouseMove(e) {
    if (!env.interactive) return;
    if (currentBg !== 'lavalamp') return;
    var x = e.clientX, y = e.clientY;
    if (lavaMouse.active) {
      lavaMouse.vx = (x - lavaMouse.lastX) * 0.2;
      lavaMouse.vy = (y - lavaMouse.lastY) * 0.2;
    }
    lavaMouse.x = x;
    lavaMouse.y = y;
    lavaMouse.lastX = x;
    lavaMouse.lastY = y;
    lavaMouse.active = true;
  }

  function spawnLavaBlob(customY, layer) {
    var minR = 24, maxR = 76;
    var baseR = minR + Math.random() * (maxR - minR);
    if (Math.random() < 0.28) baseR = 56 + Math.random() * 30;
    else if (Math.random() < 0.32) baseR = 20 + Math.random() * 16;

    var zLayer = (layer !== undefined) ? layer : Math.floor(Math.random() * 3);
    var yPos = (customY !== undefined) ? customY : (Math.random() * (h || 600));
    var normY = (h > 0) ? yPos / h : 0.5;

    // Hot at bottom (rises), cool at top (sinks)
    var initialTemp = normY + (Math.random() - 0.5) * 0.32;
    initialTemp = Math.max(0.1, Math.min(0.9, initialTemp));

    return {
      x: 30 + Math.random() * Math.max(10, (w || 800) - 60),
      y: yPos,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (initialTemp > 0.48 ? -1 : 1) * (0.3 + Math.random() * 0.4),
      _width: w, _height: h,
      baseR: baseR,
      rx: baseR,
      ry: baseR,
      layer: zLayer, // 0: back, 1: mid, 2: front
      temp: initialTemp,
      phase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.014 + Math.random() * 0.018,
      wobbleAmp: 0.04 + Math.random() * 0.05,
      seed: Math.random() * 100
    };
  }

  function makeLavaLamp() {
    lavaBlobs = [];
    lavaBubbles = [];
    var count = Math.max(10, Math.min(18, Math.floor((w || 800) / 75)));

    for (var i = 0; i < count; i++) {
      lavaBlobs.push(spawnLavaBlob(Math.random() * (h || 600), i % 3));
    }

    var bubbleCount = Math.max(14, Math.min(26, Math.floor((w || 800) / 50)));
    for (var j = 0; j < bubbleCount; j++) {
      lavaBubbles.push({
        x: Math.random() * (w || 800),
        y: Math.random() * (h || 600),
        r: 1.2 + Math.random() * 2.2,
        speed: 0.6 + Math.random() * 1.1,
        drift: (Math.random() - 0.5) * 0.4,
        seed: Math.random() * 100,
        alpha: 0.35 + Math.random() * 0.45
      });
    }

    if (!window.__lavaLampMouseBound) {
      window.addEventListener('mousemove', onLavaMouseMove, { passive: true });
      window.__lavaLampMouseBound = true;
    }
  }

  function drawLavaMetaballBridge(b1, b2, layer) {
    var dx = b2.x - b1.x;
    var dy = b2.y - b1.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var maxD = (b1.rx + b2.rx) * 1.34;
    if (d < 1 || d >= maxD) return;

    var theta = Math.atan2(dy, dx);
    var phi = theta + Math.PI / 2;
    var cosPhi = Math.cos(phi);
    var sinPhi = Math.sin(phi);

    var p1a_x = b1.x + cosPhi * b1.rx * 0.85;
    var p1a_y = b1.y + sinPhi * b1.ry * 0.85;
    var p1b_x = b1.x - cosPhi * b1.rx * 0.85;
    var p1b_y = b1.y - sinPhi * b1.ry * 0.85;

    var p2a_x = b2.x + cosPhi * b2.rx * 0.85;
    var p2a_y = b2.y + sinPhi * b2.ry * 0.85;
    var p2b_x = b2.x - cosPhi * b2.rx * 0.85;
    var p2b_y = b2.y - sinPhi * b2.ry * 0.85;

    var ratio = d / maxD;
    var wr = ((b1.rx + b2.rx) * 0.5) * (1.0 - ratio) * 0.85;
    var mx = (b1.x + b2.x) * 0.5;
    var my = (b1.y + b2.y) * 0.5;

    var ca_x = mx + cosPhi * wr;
    var ca_y = my + sinPhi * wr;
    var cb_x = mx - cosPhi * wr;
    var cb_y = my - sinPhi * wr;

    ctx.beginPath();
    ctx.moveTo(p1a_x, p1a_y);
    ctx.quadraticCurveTo(ca_x, ca_y, p2a_x, p2a_y);
    ctx.lineTo(p2b_x, p2b_y);
    ctx.quadraticCurveTo(cb_x, cb_y, p1b_x, p1b_y);
    ctx.closePath();

    var bridgeGrad = ctx.createLinearGradient(b1.x, b1.y, b2.x, b2.y);
    if (layer === 0) {
      bridgeGrad.addColorStop(0, 'rgba(150, 0, 24, 0.7)');
      bridgeGrad.addColorStop(0.5, 'rgba(190, 4, 32, 0.75)');
      bridgeGrad.addColorStop(1, 'rgba(150, 0, 24, 0.7)');
    } else if (layer === 1) {
      bridgeGrad.addColorStop(0, 'rgba(215, 6, 36, 0.85)');
      bridgeGrad.addColorStop(0.5, 'rgba(255, 30, 60, 0.88)');
      bridgeGrad.addColorStop(1, 'rgba(215, 6, 36, 0.85)');
    } else {
      bridgeGrad.addColorStop(0, 'rgba(255, 24, 60, 0.95)');
      bridgeGrad.addColorStop(0.5, 'rgba(255, 70, 100, 0.96)');
      bridgeGrad.addColorStop(1, 'rgba(255, 24, 60, 0.95)');
    }
    ctx.fillStyle = bridgeGrad;
    ctx.fill();
  }

  function drawLavaLamp() {
    if (!lavaBlobs) makeLavaLamp();
    ctx.clearRect(0, 0, w, h);

    // 1. Incandescent Bottom Heater Glow (pulsating thermal radiance)
    var pulse = 0.24 + Math.sin(t * 0.022) * 0.05;
    var heater = ctx.createRadialGradient(w * 0.5, h + 30, 20, w * 0.5, h, Math.max(w * 0.65, 420));
    heater.addColorStop(0, 'rgba(255, 60, 90, ' + (pulse * 1.5) + ')');
    heater.addColorStop(0.35, 'rgba(255, 20, 50, ' + pulse + ')');
    heater.addColorStop(0.75, 'rgba(160, 0, 25, ' + (pulse * 0.35) + ')');
    heater.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = heater;
    ctx.fillRect(0, h - 260, w, 260);

    // 2. Micro-bubbles (ascending glowing specks)
    if (lavaBubbles) {
      for (var bi = 0; bi < lavaBubbles.length; bi++) {
        var bub = lavaBubbles[bi];
        bub.y -= bub.speed;
        bub.x += bub.drift + Math.sin(t * 0.03 + bub.seed) * 0.55;
        if (bub.y < -10) {
          bub.y = h + 10 + Math.random() * 20;
          bub.x = 20 + Math.random() * (w - 40);
        }
        if (bub.x < 0) bub.x = w;
        if (bub.x > w) bub.x = 0;

        ctx.beginPath();
        ctx.arc(bub.x, bub.y, bub.r * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 30, 60, ' + (bub.alpha * 0.28) + ')';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 225, 235, ' + bub.alpha + ')';
        ctx.fill();
      }
    }

    // 3. Step Blob Physics
    var m = lavaMouse;
    for (var i = 0; i < lavaBlobs.length; i++) {
      var b = lavaBlobs[i];

      // Thermal exchange: heat at bottom, cool at top
      if (b.y > h - 140) {
        b.temp += (1.0 - b.temp) * 0.0075;
      } else if (b.y < 120) {
        b.temp -= b.temp * 0.0065;
      } else {
        b.temp += (0.45 - b.temp) * 0.00025;
      }

      // Buoyancy force
      var buoyancy = (b.temp - 0.48) * 0.055 * (0.8 + b.layer * 0.2);
      b.vy -= buoyancy;

      // Gentle lateral convection current
      b.vx += Math.sin(t * 0.006 + b.y * 0.003 + b.seed) * 0.024;

      // Mouse fluid interaction
      if (m.active) {
        var mdx = b.x - m.x;
        var mdy = b.y - m.y;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 180 && mdist > 1) {
          var push = (1 - mdist / 180) * 0.25;
          b.vx += (mdx / mdist) * push + m.vx * 0.05;
          b.vy += (mdy / mdist) * push + m.vy * 0.05;
        }
      }

      // Viscous liquid drag
      b.vy *= 0.982;
      b.vx *= 0.96;

      // Position update
      b.x += b.vx;
      b.y += b.vy;

      // Boundary cushions
      var margin = b.baseR * 0.75 + 16;
      if (b.x < margin)     { b.x = margin;     b.vx = Math.abs(b.vx) * 0.5; }
      if (b.x > w - margin) { b.x = w - margin; b.vx = -Math.abs(b.vx) * 0.5; }

      var topLimit = 28 + b.baseR * 0.35;
      if (b.y < topLimit) { b.y = topLimit; b.vy = Math.max(0, b.vy * -0.2); }
      var botLimit = h - 28 - b.baseR * 0.35;
      if (b.y > botLimit) { b.y = botLimit; b.vy = Math.min(0, b.vy * -0.2); }

      // Aspect elongation and liquid wobble
      var stretch = Math.max(-0.25, Math.min(0.4, -b.vy * 0.065));
      b.phase += b.wobbleSpeed;
      var wobble = Math.sin(b.phase) * b.wobbleAmp;
      b.ry = b.baseR * (1 + stretch + wobble);
      b.rx = b.baseR * (1 - stretch * 0.45 - wobble);
    }

    // 4. Render Depth Layers (0: back, 1: mid, 2: front)
    var layerProps = [
      {
        scale: 0.74, alpha: 0.52, auraScale: 2.3,
        auraInner: 'rgba(190, 0, 30, 0.24)', auraMid: 'rgba(130, 0, 20, 0.12)',
        core: 'rgba(255, 130, 150, 0.65)', mid: 'rgba(200, 4, 32, 0.78)',
        deep: 'rgba(120, 0, 18, 0.85)', rim: 'rgba(220, 10, 40, 0.88)',
        stroke: 'rgba(255, 30, 60, 0.45)', strokeWidth: 1.4
      },
      {
        scale: 0.96, alpha: 0.78, auraScale: 2.0,
        auraInner: 'rgba(255, 20, 50, 0.32)', auraMid: 'rgba(180, 0, 30, 0.16)',
        core: 'rgba(255, 185, 200, 0.82)', mid: 'rgba(255, 20, 50, 0.88)',
        deep: 'rgba(165, 0, 25, 0.92)', rim: 'rgba(255, 45, 80, 0.94)',
        stroke: 'rgba(255, 55, 90, 0.75)', strokeWidth: 2.0
      },
      {
        scale: 1.20, alpha: 0.95, auraScale: 1.85,
        auraInner: 'rgba(255, 40, 75, 0.42)', auraMid: 'rgba(220, 10, 45, 0.22)',
        core: 'rgba(255, 245, 248, 0.95)', mid: 'rgba(255, 30, 65, 0.96)',
        deep: 'rgba(195, 0, 30, 0.96)', rim: 'rgba(255, 75, 110, 0.98)',
        stroke: 'rgba(255, 120, 145, 0.95)', strokeWidth: 2.6
      }
    ];

    for (var l = 0; l < 3; l++) {
      var lp = layerProps[l];
      var layerBlobs = [];
      for (var k = 0; k < lavaBlobs.length; k++) {
        if (lavaBlobs[k].layer === l) layerBlobs.push(lavaBlobs[k]);
      }

      // Step A: Neon Auras
      for (var a = 0; a < layerBlobs.length; a++) {
        var ab = layerBlobs[a];
        var auraR = Math.max(ab.rx, ab.ry) * lp.auraScale;
        var auraGrad = ctx.createRadialGradient(ab.x, ab.y, Math.min(ab.rx, ab.ry) * 0.35, ab.x, ab.y, auraR);
        auraGrad.addColorStop(0, lp.auraInner);
        auraGrad.addColorStop(0.55, lp.auraMid);
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(ab.x, ab.y, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Step B: Metaball Bridges between close blobs in this layer
      for (var i1 = 0; i1 < layerBlobs.length; i1++) {
        for (var i2 = i1 + 1; i2 < layerBlobs.length; i2++) {
          drawLavaMetaballBridge(layerBlobs[i1], layerBlobs[i2], l);
        }
      }

      // Step C: 3D Spherical Neon Blob Bodies
      for (var bIdx = 0; bIdx < layerBlobs.length; bIdx++) {
        var bb = layerBlobs[bIdx];
        ctx.save();
        ctx.translate(bb.x, bb.y);

        if (Math.abs(bb.vy) > 0.1 || Math.abs(bb.vx) > 0.1) {
          ctx.rotate((bb.vx / (Math.abs(bb.vy) + 0.5)) * 0.32);
        }

        var lx = -bb.rx * 0.28;
        var ly = -bb.ry * 0.30;
        var bGrad = ctx.createRadialGradient(lx, ly, bb.rx * 0.08, 0, 0, Math.max(bb.rx, bb.ry));
        bGrad.addColorStop(0, lp.core);
        bGrad.addColorStop(0.36, lp.mid);
        bGrad.addColorStop(0.82, lp.deep);
        bGrad.addColorStop(1, lp.rim);

        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, bb.rx, bb.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = lp.stroke;
        ctx.lineWidth = lp.strokeWidth;
        ctx.stroke();

        // Glossy Specular Highlight Arc on top
        if (l >= 1) {
          ctx.beginPath();
          ctx.ellipse(-bb.rx * 0.22, -bb.ry * 0.44, bb.rx * 0.36, bb.ry * 0.16, -0.22, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.28 + l * 0.12) + ')';
          ctx.fill();
        }

        ctx.restore();
      }
    }

    // 5. Undulating Bottom & Top Molten Wax Pools
    ctx.save();

    // Bottom Molten Wax Pool
    ctx.beginPath();
    var botBaseY = h - 36;
    ctx.moveTo(0, h);
    ctx.lineTo(0, botBaseY);
    var poolStep = Math.max(16, Math.floor(w / 40));
    for (var px = 0; px <= w; px += poolStep) {
      var botWave = Math.sin(px * 0.006 + t * 0.015) * 11 + Math.cos(px * 0.012 - t * 0.02) * 5;
      ctx.lineTo(px, botBaseY + botWave);
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    var poolGrad = ctx.createLinearGradient(0, h - 55, 0, h);
    poolGrad.addColorStop(0, 'rgba(255, 34, 68, 0.92)');
    poolGrad.addColorStop(0.45, 'rgba(200, 10, 40, 0.96)');
    poolGrad.addColorStop(1, 'rgba(120, 0, 20, 0.98)');
    ctx.fillStyle = poolGrad;
    ctx.fill();

    // Glowing surface rim along bottom pool
    ctx.beginPath();
    ctx.moveTo(0, botBaseY + Math.sin(t * 0.015) * 11);
    for (var px2 = 0; px2 <= w; px2 += poolStep) {
      var botWave2 = Math.sin(px2 * 0.006 + t * 0.015) * 11 + Math.cos(px2 * 0.012 - t * 0.02) * 5;
      ctx.lineTo(px2, botBaseY + botWave2);
    }
    ctx.strokeStyle = 'rgba(255, 140, 165, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Top Cooling Ceiling Layer
    ctx.beginPath();
    var topBaseY = 20;
    ctx.moveTo(0, 0);
    ctx.lineTo(0, topBaseY);
    for (var px3 = 0; px3 <= w; px3 += poolStep) {
      var topWave = Math.sin(px3 * 0.008 + t * 0.01) * 7 + Math.cos(px3 * 0.016 + t * 0.018) * 3;
      ctx.lineTo(px3, topBaseY + topWave);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();

    var topPoolGrad = ctx.createLinearGradient(0, 0, 0, 32);
    topPoolGrad.addColorStop(0, 'rgba(150, 0, 25, 0.94)');
    topPoolGrad.addColorStop(0.7, 'rgba(230, 20, 50, 0.65)');
    topPoolGrad.addColorStop(1, 'rgba(255, 40, 70, 0)');
    ctx.fillStyle = topPoolGrad;
    ctx.fill();

    ctx.restore();
    // Keep the classic 2D fallback within the active theme's existing colors too.
    var registry = window.ClassroomOSThemeRegistry;
    var theme = registry && registry.get(currentTheme());
    var waxPalette = theme ? (theme.swatch.length > 2 ? theme.swatch.slice(1) : theme.swatch) : ['#0071e3', '#6eb6ff'];
    var tint = ctx.createLinearGradient(0, h, 0, 0);
    waxPalette.forEach(function (color, index) { tint.addColorStop(index / Math.max(1, waxPalette.length - 1), color); });
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.72; ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h); ctx.restore();
  }

  /* ── Animation loop ──────────────────────────────────────────── */
  // Corner studies sit over the theme's tiled material. Work in local units
  // so the artwork frames the page even on narrow portrait displays.
  var environments = { facets: true, canopy: true, prism: true, study: true, ivy: true, cloister: true };
  function wash(x, y, radius, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }

  function facet(x, y, u, v, a, b, color) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.lineTo(a, b);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function frond(clock, ivy) {
    ctx.save();
    ctx.rotate(0.035 * Math.sin(clock));
    ctx.strokeStyle = ivy ? '#535731' : '#276643';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(120, 10, 230, 126);
    ctx.stroke();
    for (var i = 0; i < 12; i++) {
      var f = (i + 1) / 13;
      var side = i % 2 ? 1 : -1;
      ctx.save();
      ctx.translate(-8 + 256 * f - 18 * f * f, 20 * f + 106 * f * f);
      ctx.rotate(0.8 * f + side * (1.18 - 0.6 * f) + 0.07 * Math.sin(clock + i));
      var length = 74 - 34 * f + 7 * Math.sin(i * 3.7);
      ctx.scale(length, side * length);
      ctx.fillStyle = ivy ? '#657039' : i % 3 ? '#238158' : '#5da549';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.2, -0.36, 0.64, -0.27, 1, -0.08);
      ctx.bezierCurveTo(0.72, 0.04, 0.46, 0.38, 0, 0);
      ctx.fill();
      ctx.strokeStyle = '#e6ffb3';
      ctx.lineWidth = 0.013;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0.48, -0.09, 0.94, -0.08);
      for (var j = 1; j <= 4; j++) {
        ctx.moveTo(j * 0.14, -j * 0.016);
        ctx.lineTo(j * 0.14 + 0.15, -0.18);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function compass(clock) {
    ctx.translate(38, 46);
    ctx.rotate(0.09 * Math.sin(clock * 0.4));
    ctx.strokeStyle = '#ffcb79';
    ctx.lineWidth = 1;
    [47, 106, 113, 137, 140].forEach(function (r) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * Math.PI);
      ctx.stroke();
    });
    ctx.beginPath();
    for (var i = 0; i < 96; i++) {
      ctx.moveTo(0, 136);
      ctx.lineTo(0, i % 4 ? 131 : 116);
      ctx.rotate(Math.PI / 48);
    }
    ctx.stroke();
    for (var k = 0; k < 8; k++) {
      var len = k % 2 ? 68 : 101;
      facet(-13, 13, 0, len, 0, 0, '#f4bd6f');
      facet(13, 13, 0, len, 0, 0, '#905421');
      ctx.rotate(Math.PI / 4);
    }
    wash(0, 0, 20, '#ffeabb');
  }

  // Sun breaks through the canopy along the margin. No continuous animation.
  var ivyArt;
  function drawIvy() {
    if (!ivyArt) {
      ivyArt = new Image();
      ivyArt.onload = function () {
        if (currentBg === 'ivy' && canvas && canAnimate()) {
          drawIvy();
          mirror();
        }
      };
      ivyArt.src = scriptBase + 'assets/images/theme-patterns/ivy.webp';
    }
    ctx.clearRect(0, 0, w, h);
    var scale = Math.min(1.55, w / 990, h / 680);
    ctx.save();
    var sunlight = ctx.createLinearGradient(0, 0, 420 * scale, -155 * scale);
    sunlight.addColorStop(0, 'rgba(226,188,73,.12)');
    sunlight.addColorStop(.22, 'rgba(255,213,107,.26)');
    sunlight.addColorStop(.33, 'rgba(25,30,12,.17)');
    sunlight.addColorStop(.5, 'rgba(255,224,137,.14)');
    sunlight.addColorStop(1, 'rgba(249,196,90,0)');
    ctx.fillStyle = sunlight;
    ctx.fillRect(0, 0, w, h);
    for (var side = 0; side < 2; side++) {
      ctx.save();
      if (side) { ctx.translate(w, h); ctx.rotate(Math.PI); }
      ctx.scale(scale, scale);
      for (var i = 0; i < 24; i++) {
        var y = (i * 157 + side * 79) % 480;
        var x = 24 + (i * 83 % 160) * (1 - y / 550);
        var radius = 15 + i * 13 % 47;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(.4 + Math.sin(i) * .3);
        ctx.scale(.65, 1);
        var spot = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        spot.addColorStop(0, side ? 'rgba(4,16,6,.52)' : 'rgba(255,224,125,.23)');
        spot.addColorStop(1, 'rgba(77,90,39,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
        ctx.restore();
      }
      if (ivyArt.complete && ivyArt.naturalWidth) {
        ctx.shadowColor = 'rgba(7,10,2,.85)';
        ctx.shadowBlur = 6 * scale;
        ctx.shadowOffsetY = (side ? -6 : 6) * scale;
        ctx.drawImage(ivyArt, side * 600, 0, 600, 840, 0, 0, 400, 560);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Fixed architecture. Stretch only the straight shaft between capital and base.
  var cloisterArt;
  function drawCloister() {
    if (!cloisterArt) {
      cloisterArt = new Image();
      cloisterArt.onload = function () {
        if (currentBg === 'cloister' && canvas && canAnimate()) {
          drawCloister();
          mirror();
        }
      };
      cloisterArt.src = scriptBase + 'assets/images/theme-patterns/cloister.svg';
    }
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    var scale = Math.min(1.6, w / 900, h / 565);
    var light = ctx.createLinearGradient(0, h * 0.42, w, h * 0.42 - w * 0.48);
    light.addColorStop(0, 'rgba(43,45,36,.37)');
    light.addColorStop(.14, 'rgba(255,224,152,.46)');
    light.addColorStop(.18, 'rgba(255,243,203,.6)');
    light.addColorStop(.24, 'rgba(255,234,177,.12)');
    light.addColorStop(.27, 'rgba(255,237,190,.36)');
    light.addColorStop(.43, 'rgba(255,227,161,0)');
    light.addColorStop(1, 'rgba(36,40,48,.32)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    for (var side = 0; side < 2; side++) {
      ctx.save();
      ctx.translate(side ? w : 0, 0);
      ctx.scale(side ? -scale : scale, scale);
      var height = h / scale;
      if (cloisterArt.complete && cloisterArt.naturalWidth) {
        ctx.globalAlpha = side ? .84 : 1;
        ctx.drawImage(cloisterArt, 0, 0, 360, 362, 0, 0, 360, 362);
        ctx.drawImage(cloisterArt, 0, 362, 90, 145, 0, 361.5, 90, height - 414);
        ctx.drawImage(cloisterArt, 0, 507, 90, 53, 0, height - 53, 90, 53);
      }
      var damp = ctx.createRadialGradient(35, height, 0, 35, height, 270);
      damp.addColorStop(0, 'rgba(29,36,19,.85)');
      damp.addColorStop(.46, 'rgba(54,65,36,.39)');
      damp.addColorStop(1, 'rgba(60,65,46,0)');
      ctx.fillStyle = damp;
      ctx.fillRect(0, height - 270, 310, 270);
      ctx.restore();
    }
    ctx.restore();
  }

  // A summer afternoon above a valley. Clouds and land are ray-marched once by
  // scripts/bake-day-sky.mjs; here they only drift. The sun sits high on the right in both.
  var dayArt, dayFade = 0;
  // Per cloud: atlas cell, start, height in the sky (0 zenith, 1 skyline), width, speed.
  // Like a real cloud street they shrink, crowd together and slow toward the skyline.
  var DAY_CLOUDS = [
    [0, 0.05, 0.96, 0.17, 0.9], [3, 0.31, 0.94, 0.20, 1], [1, 0.60, 0.97, 0.16, 0.9], [4, 0.83, 0.95, 0.15, 1],
    [3, 0.18, 0.78, 0.33, 1.9], [1, 0.71, 0.74, 0.36, 2], [4, 0.47, 0.80, 0.27, 1.8],
    [2, 0.97, 0.56, 0.58, 3.6], [0, 0.40, 0.36, 0.62, 4.1]
  ];
  // Night is this same valley after dark: the same clouds, with the moon where the sun was.
  function daylight(night) {
    if (!dayArt) {
      dayArt = new Image();
      dayArt.decoding = 'async';
      dayArt.fetchPriority = 'low';
      dayArt.onload = function () {
        if ((currentBg === 'daylight' || currentBg === 'starlight') && canvas && env.motion === 'still' && canAnimate()) {
          drawSky();
          mirror();
        }
      };
      dayArt.src = scriptBase + 'assets/images/theme-patterns/day-sky.webp';
    }
    var wide = Math.max(w, 0.8 * h), skyline = h * 0.7;
    ctx.drawImage(daySky(skyline, night), 0, 0, w, h);
    if (night) starlight(skyline);

    var ready = dayArt.complete && dayArt.naturalWidth;
    var art = ready && night ? nightArt() : dayArt, unit = night ? nightScale : 1;
    if (ready) {
      dayFade = env.motion === 'still' ? 1 : Math.min(1, dayFade + 0.05);
      ctx.globalAlpha = (night ? 0.3 : 0.8) * dayFade;
      ctx.drawImage(art, 1024 * unit, 1456 * unit, 1024 * unit, 448 * unit, w * 0.02 - t * 0.004 % (w * 0.1), h * 0.02, wide * 0.95, h * 0.36);
      DAY_CLOUDS.forEach(function (c, i) {
        if (economy && (i === 2 || i === 6)) return;
        var cw = wide * c[3], ch = cw * 448 / 1024;
        var x = (c[1] * (w + cw) + t * c[4] * 0.016) % (w + cw) - cw;
        // Distant clouds are seen through more air, so they fade toward the sky colour.
        ctx.globalAlpha = dayFade * (0.6 + 0.4 * Math.min(1, c[3] * 2.4));
        ctx.drawImage(art, c[0] % 2 * 1024 * unit, (560 + (c[0] >> 1) * 448) * unit, 1024 * unit, 448 * unit,
          x + view.x * c[4] * 2.5, skyline * c[2] - ch * 0.92 + view.y * c[4], cw, ch);
      });
    }
    ctx.globalAlpha = 1;

    var landH = Math.max((w + 24) * 560 / 2048, h * 0.34), landW = landH * 2048 / 560;
    var landY = skyline - landH * 0.2;
    if (ready) {
      ctx.globalAlpha = dayFade;
      ctx.drawImage(art, 0, 0, 2048 * unit, 560 * unit, (w - landW) / 2 + view.x * 7, landY + view.y * 2, landW, landH);
      // Shadows of the clouds cross the valley at the clouds' own pace.
      for (var i = 0; i < 4; i++) {
        var r = landH * (0.34 + i % 3 * 0.11);
        var sx = (i * 0.29 * (w + 4 * r) + t * 0.05) % (w + 4 * r) - 2 * r;
        ctx.save();
        ctx.translate(sx + view.x * 8, landY + landH * (0.5 + i * 0.37 % 0.45));
        ctx.scale(2, 0.24);
        glow(0, 0, r, '18,44,66', 0.42);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    var haze = ctx.createLinearGradient(0, skyline - h * 0.1, 0, skyline + h * 0.16);
    var mist = night ? 'rgba(112,146,208,' : 'rgba(238,243,240,';
    haze.addColorStop(0, mist + '0)');
    haze.addColorStop(0.4, mist + (night ? '.2)' : '.42)'));
    haze.addColorStop(1, mist + '0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, skyline - h * 0.1, w, h * 0.26);
    if (night && ready) villages((w - landW) / 2 + view.x * 7, landY + view.y * 2, landW / 2048);
    dayVeil(skyline, night);
  }

  // Day for night: drain the colour, then tint. Moonlit clouds stay silver, the land goes deep blue.
  var nightAtlas, nightScale = 1;
  function nightArt() {
    if (nightAtlas) return nightAtlas;
    nightScale = Math.max(w, h) > 1100 ? 1 : 0.5;
    nightAtlas = document.createElement('canvas');
    var W = nightAtlas.width = 2048 * nightScale, H = nightAtlas.height = 1904 * nightScale;
    var c = nightAtlas.getContext('2d'), land = 560 * nightScale;
    c.drawImage(dayArt, 0, 0, W, H);
    c.globalCompositeOperation = 'saturation';
    c.globalAlpha = 0.75;
    c.fillStyle = '#808080';
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'multiply';
    // Moonlight is one hard source, so shade runs deeper: multiply the picture by itself, clouds most.
    c.drawImage(dayArt, 0, 0, W, H);
    for (var pass = 0; pass < 3; pass++) c.drawImage(dayArt, 0, 560, 2048, 1344, 0, land, W, H - land);
    var ground = c.createLinearGradient(0, 0, 0, land);
    ground.addColorStop(0.1, '#3c5690');
    ground.addColorStop(0.45, '#4a6aa8');
    ground.addColorStop(1, '#4f74ae');
    c.fillStyle = ground;
    c.fillRect(0, 0, W, land);
    c.fillStyle = '#8ea4da';
    c.fillRect(0, land, W, H - land);
    // Blends paint the clear areas too; cut the pictures back out.
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(dayArt, 0, 0, W, H);
    return nightAtlas;
  }

  // Lit windows in the open fields: x, y, lights. Places are in the valley picture's own pixels.
  var VILLAGES = [[250, 330, 9], [610, 372, 11], [1180, 300, 8], [1500, 262, 7], [1790, 355, 12], [1960, 415, 8], [90, 372, 7], [420, 245, 5], [1640, 225, 5], [860, 232, 5]];
  function villages(x0, y0, s) {
    VILLAGES.forEach(function (v, i) {
      var near = v[1] / 400, x = x0 + v[0] * s, y = y0 + v[1] * s;
      if (x < -80 || x > w + 80) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.4);
      glow(0, 0, 80 * s * near, '255,178,92', 0.34);
      ctx.restore();
      var size = Math.max(0.7, 1.9 * s * near);
      for (var k = 0; k < v[2]; k++) {
        var a = (k * 0.618 + i * 0.37) % 1 - 0.5, b = (k * 0.414 + i * 0.71) % 1 - 0.5;
        ctx.globalAlpha = 0.72 + 0.22 * Math.sin(t * 0.02 + k * 5 + i * 11);
        ctx.fillStyle = k % 4 ? '#ffd08a' : '#fff0cf';
        ctx.fillRect(x + a * 92 * s * near, y + b * 22 * s * near, size, size);
      }
    });
    ctx.globalAlpha = 1;
  }

  // The sky and sun hold still, so paint them once per window size. It is all soft gradient,
  // so half resolution looks the same.
  var daySkyArt, daySkyKey = '';
  function daySky(skyline, night) {
    var key = [w, h, !!night].join();
    if (daySkyKey === key) return daySkyArt;
    daySkyKey = key;
    daySkyArt = daySkyArt || document.createElement('canvas');
    daySkyArt.width = Math.ceil(w / 2);
    daySkyArt.height = Math.ceil(h / 2);
    var page = ctx;
    ctx = daySkyArt.getContext('2d');
    ctx.scale(0.5, 0.5);
    // Short wavelengths scatter most overhead; the long path at the horizon washes out to white.
    var sky = ctx.createLinearGradient(0, 0, 0, skyline);
    (night ? ['#060b1f', '#0f1c44', '#22396f', '#4a6299'] : ['#2f83d6', '#6fb1ea', '#b4d8f4', '#e6eff0']).forEach(function (color, i) {
      sky.addColorStop([0, 0.4, 0.78, 1][i], color);
    });
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    var sunX = w * 0.93, sunY = h * 0.13, size = Math.min(w, h);
    if (night) {
      moon(sunX, sunY, size);
      ctx = page;
      return daySkyArt;
    }
    glow(sunX, sunY, size * 0.95, '255,246,218', 0.62);
    glow(sunX, sunY, size * 0.34, '255,251,232', 0.85);
    glow(sunX, sunY, size * 0.09, '255,255,255', 1);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(sunX, sunY, size * 0.024, 0, 2 * Math.PI);
    ctx.fill();
    ctx = page;
    return daySkyArt;
  }

  // Bright air behind the reading column. Page text sits straight on this canvas, so keep the
  // column light enough for muted text and links: thin over the sky, dense over the dark woods.
  var dayVeilArt, dayMargin = null, dayMarginAim = 0, dayMeasured = -Infinity, dayVeilKey = '';
  function measureMargin() {
    if (!document.querySelectorAll) return Math.max(0, w / 2 - 590);
    var left = Math.max(0, w / 2 - 590);
    document.querySelectorAll('main :is(h1, h2, h3, p, a), .site-footer :is(p, a)').forEach(function (node, i) {
      if (i > 160) return;
      var box = node.getBoundingClientRect();
      if (box.width > 0 && box.left >= 0 && box.left < left) left = box.left;
    });
    return left;
  }

  function dayVeil(skyline, night) {
    if (t - dayMeasured > 240 || t < dayMeasured) {
      dayMeasured = t;
      dayMarginAim = measureMargin();
      if (dayMargin === null) dayMargin = dayMarginAim;
    }
    dayMargin += (dayMarginAim - dayMargin) * 0.12;
    if (Math.abs(dayMarginAim - dayMargin) < 1) dayMargin = dayMarginAim;
    // A small alpha map, scaled up. Rebuilt only when the column or window changes.
    var cols = 160, rows = 48, key = [w, h, Math.round(dayMargin), !!night].join();
    if (key !== dayVeilKey) {
      dayVeilKey = key;
      dayVeilArt = dayVeilArt || document.createElement('canvas');
      dayVeilArt.width = cols;
      dayVeilArt.height = rows;
      var map = dayVeilArt.getContext('2d'), image = map.createImageData(cols, rows);
      for (var y = 0; y < rows; y++) {
        var land = Math.max(0, Math.min(1, ((y + 0.5) / rows * h - skyline + h * 0.08) / (h * 0.12)));
        for (var x = 0; x < cols; x++) {
          var inset = Math.min(x + 0.5, cols - x - 0.5) / cols * w;
          var u = dayMargin < 24 ? 1 : Math.max(0, Math.min(1, inset / dayMargin * 1.55 - 0.55));
          var k = (y * cols + x) * 4;
          image.data[k] = night ? 17 : 241; image.data[k + 1] = night ? 26 : 247; image.data[k + 2] = night ? 43 : 252;
          image.data[k + 3] = 255 * (0.1 + 0.9 * u * u * (3 - 2 * u)) * (night ? 0.78 : 0.87 + 0.09 * land);
        }
      }
      map.putImageData(image, 0, 0);
    }
    ctx.drawImage(dayVeilArt, 0, 0, w, h);
  }

  // Like wash(), but fades to the same hue. 'transparent' is black, which dirties a bright sky.
  function glow(x, y, radius, rgb, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    for (var i = 0; i <= 6; i++) g.addColorStop(i / 6, 'rgba(' + rgb + ',' + alpha * Math.pow(1 - i / 6, 2.2) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }

  // A full moon hangs where the sun was, with the dark lava plains we can see from Earth.
  function moon(x, y, size) {
    var r = size * 0.043;
    glow(x, y, size * 0.95, '132,168,240', 0.34);
    glow(x, y, size * 0.3, '186,210,255', 0.5);
    glow(x, y, size * 0.1, '232,240,255', 0.75);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = '#f4f2e6';
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = 0.5;
    // Imbrium, Serenitatis, Tranquillitatis, Procellarum, Humorum and Nubium, Fecunditatis, Crisium.
    [[-0.3, -0.42, 0.34, 0.28], [0.2, -0.36, 0.22, 0.2], [0.38, -0.06, 0.27, 0.22], [-0.6, -0.02, 0.26, 0.46], [-0.28, 0.36, 0.34, 0.18], [0.6, 0.16, 0.17, 0.22], [0.7, -0.3, 0.12, 0.15]].forEach(function (m) {
      for (var ring = 0; ring < 4; ring++) {
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#5c6884';
        ctx.beginPath();
        ctx.ellipse(x + m[0] * r, y + m[1] * r, m[2] * r * (1.15 - ring * 0.13), m[3] * r * (1.15 - ring * 0.13), m[0], 0, 2 * Math.PI);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    glow(x - 0.1 * r, y + 0.68 * r, r * 0.22, '255,255,250', 0.9);
    ctx.restore();
  }

  // Stars, thinned near the skyline and washed out around the moon. Stable coordinates prevent flicker on resize.
  // A soft band leaning over the valley, away from the moon.
  function milkyWay(skyline) {
    ctx.save();
    ctx.translate(w * 0.3, skyline * 0.4);
    ctx.rotate(-0.95);
    // Overlapping clouds of unresolved stars, thicker toward the core, so it never reads as a beam.
    var arm = Math.max(w, h) * 0.5;
    for (var c = 0; c < 16; c++) {
      var along = ((c * 0.618034) % 1 - 0.5) * 2, core = 1 - along * along;
      glow(along * arm, Math.sin(c * 2.4) * arm * 0.07, arm * (0.12 + 0.12 * core), c % 3 ? '128,146,214' : '206,186,214', 0.05 + 0.07 * core);
    }
    ctx.fillStyle = '#d8e2ff';
    for (var dust = 1; dust < (economy ? 120 : 300); dust++) {
      var off = (dust * 0.754877666 % 1) - 0.5;
      ctx.globalAlpha = 0.16 + 0.3 * (dust * 0.317 % 1);
      ctx.fillRect(((dust * 0.569840291 % 1) - 0.5) * 2 * arm, off * Math.abs(off) * arm * 0.9, 1, 1);
    }
    ctx.restore();
  }

  // With a skyline: Night's sky above the valley, stars thinning near the moon and the horizon haze.
  // Without one: Cosmos's open space, edge to edge.
  function starlight(skyline) {
    if (skyline) milkyWay(skyline);
    ctx.save();
    if (!skyline) {
      var band = ctx.createLinearGradient(w * 0.25, h * 0.25, w * 0.75, h * 0.75);
      band.addColorStop(0, 'rgba(66,95,199,0)');
      band.addColorStop(0.42, 'rgba(128,118,209,.38)');
      band.addColorStop(0.56, 'rgba(108,167,234,.23)');
      band.addColorStop(1, 'rgba(66,95,199,0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, h);
    }
    var count = Math.min(economy ? 130 : 320, 90 + w * h / 8000);
    for (var i = 1; i <= count; i++) {
      var bright = i % 13 === 0;
      var x = (i * 0.754877666 % 1) * w + view.x * (bright ? 6 : 2);
      var y = (i * 0.569840291 % 1) * (skyline || h) + view.y * 3;
      ctx.globalAlpha = 0.74 + 0.24 * Math.sin(i * 23 + t * (0.008 + i % 7 * 0.002));
      if (skyline) {
        var moonlit = Math.hypot(x - w * 0.93, y - h * 0.13) / (Math.min(w, h) * 0.4);
        ctx.globalAlpha *= Math.min(1, moonlit * moonlit) * Math.max(0, Math.min(1, (skyline - y) / (skyline * 0.3) + 0.15));
      }
      ctx.fillStyle = i % 5 ? '#deefff' : '#ffe1b8';
      ctx.beginPath();
      ctx.arc(x, y, bright ? 1.8 : 0.55 + (i % 6) * 0.13, 0, 2 * Math.PI);
      ctx.fill();
      if (bright) wash(x, y, 8, '#a4caff');
    }
    var phase = (t + 1680) % 2700 / 62;
    if (phase < 1) {
      ctx.globalAlpha = Math.sin(Math.PI * phase);
      var mx = w * (0.84 - 0.43 * phase), my = h * (0.06 + 0.29 * phase);
      ctx.translate(mx, my);
      ctx.rotate(Math.atan2(-0.29 * h, 0.43 * w));
      var tail = ctx.createLinearGradient(0, 0, 100, 0);
      tail.addColorStop(0, '#fff');
      tail.addColorStop(1, 'rgba(167,224,255,0)');
      facet(0, -1, 100, 0, 0, 1, tail);
      wash(0, 0, 6, '#fff');
    }
    ctx.restore();
  }

  function springHills() {
    ctx.drawImage(scenery('sakura',paintSpring).plate,0,0,w,h);
  }

  function paintSpring(g, random) {
    var unit=Math.min(w,h), sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#98baba');
    sky.addColorStop(.36,'#fff0d9');
    sky.addColorStop(.7,'#f5c9bc');
    sky.addColorStop(1,'#ffebda');
    g.fillStyle=sky;
    g.fillRect(0,0,w,h);
    g.fillStyle='#d84b39';
    g.beginPath();
    g.arc(.825*w,.23*h,.072*unit,0,Math.PI*2);
    g.fill();
    // A low snow line broken by channels of exposed rock.
    g.save();
    g.translate(.69*w,.37*h);
    g.scale(unit,unit);
    g.fillStyle='#48627d';
    g.beginPath();
    g.moveTo(-.49,.3);
    g.quadraticCurveTo(-.19,.21,-.033,0);
    g.lineTo(.035,.003);
    g.quadraticCurveTo(.18,.21,.49,.3);
    g.fill();
    g.clip();
    g.fillStyle='#fff5de';
    g.beginPath();
    g.moveTo(-.25,-.01);
    g.lineTo(.25,-.01);
    for(var i=24;i>=-24;i--) g.lineTo(i*.01,.03+Math.abs(i)*.004+random()*.06);
    g.fill();
    g.restore();
    for(var layer=0;layer<4;layer++){
      var base=h*(.63+layer*.117);
      var ink=g.createLinearGradient(0,base-h*.12,0,base+h*.1);
      ink.addColorStop(0,['#89989c','#537988','#305268','#142e42'][layer]);
      ink.addColorStop(1,layer===3?'#23384a':'#fae5d2');
      g.fillStyle=ink;
      g.beginPath();
      g.moveTo(0,h);
      for(var x=0;x<=w+2;x+=2){
        var u=x/w*9+layer*4;
        g.lineTo(x,base+h*(.074*Math.sin(u)+.023*Math.sin(2.3*u)+.006*Math.cos(12*u))-random()*(2+layer));
      }
      g.lineTo(w,h);
      g.fill();
    }
    // Tapered ink strokes with individually folded, veined cherry leaves.
    function twig(x,y,angle,length,depth){
      g.save();
      g.translate(x,y);
      g.rotate(angle);
      var b=length*.07;
      g.fillStyle='#392934';
      g.beginPath();
      g.moveTo(0,-b);
      g.quadraticCurveTo(length*.53,b,length,-b*.55);
      g.quadraticCurveTo(length*.56,b*2,0,b);
      g.fill();
      if(depth){
        twig(length,-b*.48,random()*.65-.34,length*.78,depth-1);
        twig(length*.7,b*.43,(random()<.5?-1:1)*(.5+random()*.7),length*.62,depth-1);
      } else {
        g.translate(length,0);
        for(var j=0;j<3;j++){
          g.rotate(2+random());
          var l=unit*(.019+random()*.022);
          g.fillStyle=j===1?'#77824c':'#37584a';
          g.beginPath();
          g.moveTo(0,0);
          g.bezierCurveTo(.24*l,-.3*l,.61*l,-.16*l,l,-.12*l);
          g.quadraticCurveTo(.5*l,.32*l,0,0);
          g.fill();
          g.strokeStyle='#e0c582aa';
          g.lineWidth=.55;
          g.beginPath();
          g.moveTo(0,0);
          g.quadraticCurveTo(.49*l,.04*l,l,-.12*l);
          g.stroke();
        }
        for(var f=0;f<4;f++){
          g.save();
          g.translate((random()-.5)*unit*.058,(random()-.5)*unit*.05);
          var r=unit*(.004+random()*.005);
          g.fillStyle=['#ffd4d5','#fff2ea','#f49da9','#ffe1dd'][f];
          for(var n=0;n<5;n++){
            g.rotate(2*Math.PI/5);
            g.beginPath();
            g.ellipse(r,0,r,r*.66,0,0,Math.PI*2);
            g.fill();
          }
          g.fillStyle='#b33c51';
          g.fillRect(-1,-1,2,2);
          g.restore();
        }
      }
      g.restore();
    }
    twig(-unit*.05,h*.26,-.37,unit*.19,5);
    twig(-unit*.04,h*.22,.48,unit*.135,4);
    twig(w+unit*.04,h*.89,3.76,unit*.145,5);
    for(var m=0;m<Math.min(45000,w*h/23);m++){
      g.fillStyle=m%2?'#fff6db30':'#51291b16';
      g.fillRect(random()*w,random()*h,1+random()*4,.7);
    }
  }

  function amberCells() {
    var r = Math.min(46, w / 11, h / 9);
    ctx.save();
    wash(w * 0.1, h * 0.12, r * 8, '#ffad16');
    for (var i = 0; i < 12; i++) {
      var col = i % 4, row = Math.floor(i / 4);
      var x = col * r * 1.5, y = (row + col % 2 / 2) * r * Math.sqrt(3);
      if (col + row > 3) continue;
      var wax = ctx.createLinearGradient(x, y - r, x, y + r);
      wax.addColorStop(0, '#b95300');
      wax.addColorStop(0.38, '#f59800');
      wax.addColorStop(1, '#ffe579');
      ctx.globalAlpha = 0.66 - 0.11 * (row + col);
      ctx.fillStyle = wax;
      ctx.strokeStyle = '#fff6ad';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var a = k * Math.PI / 3;
        ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      wash(x + r * 0.36 * Math.sin(t / 110 + i), y - r * 0.45, r * 0.3, '#fffde3');
    }
    ctx.restore();
  }


  function drawSky() {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    daylight(currentBg === 'starlight');
    ctx.restore();
  }

  // The cut surfaces are baked by scripts/build-{diamond,emerald}.mjs.
  // Sample once at load so highlights stay attached to strong facet edges.
  var gemImages = {};
  function gemEdges(image) {
    var sample = document.createElement('canvas');
    sample.width = 480;
    sample.height = 320;
    var g = sample.getContext('2d');
    if (!g.getImageData) return [];
    g.drawImage(image, 0, 0, 480, 320);
    var pixels = g.getImageData(0, 0, 480, 320).data;
    var edges = [];
    for (var y = 1; y < 319; y += 24) {
      for (var x = 1; x < 479; x += 24) {
        var best = 0, point;
        for (var j = y; j < Math.min(y + 24, 319); j++) {
          for (var i = x; i < Math.min(x + 24, 479); i++) {
            var p = (j * 480 + i) * 4 + 1;
            var dx = pixels[p + 4] - pixels[p - 4];
            var dy = pixels[p + 1920] - pixels[p - 1920];
            var score = dx * dx + dy * dy;
            if (score > best) {
              best = score;
              point = [(i + .5) / 480, (j + .5) / 320, Math.atan2(dy, dx)];
            }
          }
        }
        if (best > 2500) edges.push(point);
      }
    }
    return edges;
  }

  function drawGem() {
    var mode = currentBg, diamond = mode === 'prism';
    var gem = gemImages[mode];
    if (!gem) {
      gem = gemImages[mode] = { image: new Image(), edges: [] };
      gem.image.onload = function () {
        gem.edges = gemEdges(gem.image);
        if (currentBg === mode && canvas && canAnimate()) {
          drawGem();
          mirror();
        }
      };
      gem.image.src = scriptBase + 'assets/images/theme-patterns/' + (diamond ? 'diamond' : 'emerald') + '.webp';
    }
    ctx.clearRect(0, 0, w, h);
    var image = gem.image;
    if (!image.naturalWidth) return;
    var time = motionClock / 1000;
    // Keep the facets anchored while light breathes across their edges.
    var scale = 1.055 * Math.max(w / image.naturalWidth, h / image.naturalHeight);
    var dw = image.naturalWidth * scale, dh = image.naturalHeight * scale;
    var ox = (w - dw) / 2, oy = (h - dh) / 2;
    ctx.drawImage(image, ox, oy, dw, dh);

    var veil = ctx.createLinearGradient(0, 0, w, 0);
    var margin = w < 640 ? .08 : .18;
    var tint = diamond ? '#effaff' : '#eaffef';
    veil.addColorStop(0, tint + '0d');
    veil.addColorStop(margin, tint + 'ae');
    veil.addColorStop(.5, tint + 'd9');
    veil.addColorStop(1 - margin, tint + 'ae');
    veil.addColorStop(1, tint + '0d');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);
    wash(w * (.5 + .025 * Math.sin(time * .65)), h * (.43 + .012 * Math.cos(time * .65)),
      Math.min(w, h) * .62, diamond ? '#ffffff96' : '#afffdc88');

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var n = 0; n < gem.edges.length; n += economy ? 2 : 1) {
      var edge = gem.edges[n];
      var x = ox + dw * edge[0], y = oy + dh * edge[1];
      if (x < 0 || x > w || y < 0 || y > h) continue;
      var pulse = Math.cos(time * (.63 + (n % 7) * .064) + n * 2.39996);
      if (pulse < .8) continue;
      var strength = Math.pow(pulse, 19) * .65;
      var border = Math.pow(Math.abs(2 * x / w - 1), 3);
      var size = (n % 3 ? 7 : 19) * (.55 + strength * .65) * (w < 640 ? .7 : 1);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(edge[2]);
      ctx.globalAlpha = strength * (.38 + .62 * border);
      wash(0, 0, size * 2.6, diamond ? '#c4eaffec' : '#a5ffddee');
      wash(0, 0, size * .42, '#ffffff');
      for (var k = 0; k < 4; k++) {
        facet(-1.2, 0, 1.2, 0, 0, k % 2 ? size * .56 : size, '#ffffff');
        ctx.rotate(Math.PI / 2);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawEnvironment() {
    var clock = t / 100;
    var scale = Math.min(1.65, w / 660, h / 500);
    var leaf = currentBg === 'canopy', wood = currentBg === 'study';
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    wash(w * (0.22 + 0.06 * Math.sin(clock * 0.5)), 0, Math.max(w, h) * 0.65,
      wood ? '#ffa237' : '#fffbb1');
    for (var corner = 0; corner < 2; corner++) {
      ctx.save();
      if (corner) { ctx.translate(w, h); ctx.rotate(Math.PI); }
      ctx.scale(scale, scale);
      ctx.translate(view.x * 5, view.y * 5);
      ctx.globalAlpha = corner ? 0.52 : 0.78;
      if (leaf) {
        ctx.save();
        ctx.rotate(0.68);
        ctx.scale(1.25, 1.25);
        ctx.globalAlpha *= 0.46;
        frond(clock + 2, false);
        ctx.restore();
        frond(clock + corner, false);
      } else if (wood) compass(clock);
      ctx.restore();
    }
    if (leaf || wood) {
      ctx.fillStyle = wood ? '#ffd387' : '#a79416';
      for (var i = 0; i < (economy ? 12 : 28); i++) {
        var phase = (i * 0.618 + clock * (0.009 + i % 3 * 0.003)) % 1;
        ctx.globalAlpha = 0.75 * Math.sin(phase * Math.PI);
        ctx.beginPath();
        ctx.arc((i * 0.337 % 1) * w + 22 * Math.sin(clock + i), h * (1 - phase), 1 + i % 3 * 0.65, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Draw the far side of the rings and the moon before the planet so
  // their near-side passes can cross the illuminated limb.
  // Artwork credits and projection details in assets/textures/solar-system/README.md.
  var orbitImages = {};
  function orbitImage(file) {
    if (!orbitImages[file]) {
      var image = orbitImages[file] = new Image();
      image.onload = function () {
        if (currentBg === 'orbit' && canvas && env.motion === 'still' && env.intensity && canAnimate()) {
          drawStudy();
          mirror();
        }
      };
      image.src = scriptBase + 'assets/textures/solar-system/' + file + '.webp';
    }
    var loaded = orbitImages[file];
    return loaded.complete && loaded.naturalWidth ? loaded : null;
  }

  // Local east-left projections from lessons/constellations.js. Positions on the
  // canvas are composed independently, not a sky chart for a particular date.
  var orbitFigures = [
    // Orion, Big Dipper, Cassiopeia. Each point stores x, y and visual magnitude.
    [[[-5, -8,.42],[2.5,-7,1.64],[-1.4,1,1.74],[0,.5,1.69],[1,-.4,2.23],[-3,9,2.06],[5,7,.13]], [[0,2,3,4,1],[2,5,6,4]]],
    [[[11,-6,1.79],[11,0,2.37],[4,2,2.44],[1,-2,3.31],[-4,-1,1.77],[-8,0,2.23],[-12,6,1.86]], [[0,1,2,3,0],[3,4,5,6]]],
    [[[7,1,2.28],[3,3.5,2.24],[1,-.7,2.15],[-2.6,-.2,2.68],[-6,-3.7,3.35]], [[0,1,2,3,4]]]
  ];
  function orbitFigure(index, x, y, scale) {
    var points = orbitFigures[index][0];
    ctx.save();
    ctx.translate(x + view.x * 3, y + view.y * 3);
    ctx.strokeStyle = 'rgba(162,206,255,.42)';
    ctx.lineWidth = .85;
    ctx.beginPath();
    orbitFigures[index][1].forEach(function (path) {
      path.forEach(function (id, i) {
        var p = points[id];
        if (i) ctx.lineTo(p[0]*scale, p[1]*scale);
        else ctx.moveTo(p[0]*scale, p[1]*scale);
      });
    });
    ctx.stroke();
    points.forEach(function (p, i) {
      var px = p[0]*scale, py = p[1]*scale, r = 2.6 - p[2]*.36;
      var warm = i === 0 && index !== 2;
      ctx.globalAlpha = .58 + .15*Math.sin(t*.014 + i*7 + index);
      wash(px, py, r*5, warm ? '#ff9454' : '#7bbaff');
      ctx.globalAlpha = 1;
      ctx.fillStyle = warm ? '#ffdcaa' : '#f5fbff';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI*2);
      ctx.fill();
    });
    ctx.restore();
  }

  function orbitGalaxies() {
    var galaxy = orbitImage('orbit-andromeda');
    var field = !economy && orbitImage('orbit-deep-field');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (field) {
      var span = Math.min(w*.78,h*.86);
      ctx.globalAlpha = .37;
      ctx.drawImage(field,w*.73-span/2,h*.73-span/2,span,span);
    }
    if (galaxy) {
      var width = Math.min(w*.39,h*.5);
      ctx.globalAlpha = .72;
      ctx.translate(w*.39+view.x,h*.16+view.y);
      ctx.rotate(-.34);
      ctx.drawImage(galaxy,-width/2,-width*.25,width,width*galaxy.naturalHeight/galaxy.naturalWidth);
    }
    ctx.restore();
  }

  // Compressed circular orbits. One axis follows the same light as the globe.
  // Intersect the moon's shadow ray with the visible hemisphere in planet radii.
  function orbitSatellites(world,seconds,radius,front) {
    if (world==='mars') return;
    var count = world==='jupiter' ? 2 : 1;
    var sx=-.81, sy=-.39, sz=Math.sqrt(1-sx*sx-sy*sy);
    var bx=.565, by=-.35, bz=-(sx*bx+sy*by)/sz;
    var norm=Math.hypot(bx,by,bz);
    var alignment={earth:51,jupiter:91,saturn:9}[world];
    for (var i=0;i<count;i++) {
      var phase=(seconds-alignment)*Math.PI*2/(i ? 31 : 24)+i*2;
      var distance=world==='saturn' ? 2.56 : i ? 2.15 : 1.72;
      var a=distance*Math.cos(phase), b=distance*Math.sin(phase);
      var x=a*sx+b*bx/norm, y=a*sy+b*by/norm, z=a*sz+b*bz/norm;
      if ((z>=0)!==front) continue;
      var size=world==='earth' ? .19 : i ? .067 : .103;
      var moon=world==='earth' && orbitImage('orbit-moon');
      if (world==='earth' && !moon) continue;
      ctx.save();
      ctx.scale(radius,radius);
      if (front && a>0 && Math.abs(b)<1) {
        var depth=a-Math.sqrt(1-b*b);
        if (z-depth*sz>0) {
          ctx.save();
          ctx.beginPath(); ctx.arc(0,0,1,0,Math.PI*2); ctx.clip();
          ctx.translate(x-depth*sx,y-depth*sy);
          ctx.rotate(.45);
          ctx.scale(1.3,1);
          var shadow=ctx.createRadialGradient(0,0,0,0,0,size*1.45);
          shadow.addColorStop(0,'rgba(0,2,15,.94)');
          shadow.addColorStop(.48,'rgba(0,2,15,.78)');
          shadow.addColorStop(1,'rgba(0,2,15,0)');
          ctx.fillStyle=shadow; ctx.fillRect(-2,-2,4,4);
          ctx.restore();
        }
      }
      ctx.translate(x,y);
      if (moon) ctx.drawImage(moon,-size,-size,size*2,size*2);
      else {
        var surface=ctx.createRadialGradient(-size*.57,-size*.38,0,0,0,size);
        surface.addColorStop(0,i ? '#fff7de' : '#ffdf99');
        surface.addColorStop(.55,i ? '#aaa29a' : '#b07946');
        surface.addColorStop(1,'#141324');
        ctx.fillStyle=surface;
        ctx.beginPath(); ctx.arc(0,0,size,0,Math.PI*2); ctx.fill();
      }
      if (a<0 && Math.abs(b)<1) {
        ctx.globalAlpha*=Math.min(1,(1-Math.abs(b))*5)*.93;
        ctx.fillStyle='#080b18';
        ctx.beginPath(); ctx.arc(0,0,size,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function orbitFlyby(seconds) {
    var elapsed = (seconds + 23) % 70;
    var probe = elapsed < 35;
    var u = (elapsed % 35) / (probe ? 19 : 9);
    if (u >= 1 || env.motion === 'still') return;
    ctx.save();
    if (probe) {
      var body = orbitImage('orbit-voyager');
      var size = Math.min(w,h)*(.22+.15*Math.sin(Math.PI*u));
      if (body) {
        ctx.translate((w+size)*u-size/2,h*(.76-.32*u));
        ctx.rotate(-.23+.38*u);
        ctx.drawImage(body,-size*.43,-size*.41,size,size*596/720);
      }
    } else {
      ctx.translate(w*(1.08-1.35*u), h*(.06+.4*u));
      ctx.rotate(Math.atan2(-.4*h,1.35*w));
      var length = Math.min(220,w*.27);
      for (var i=0; i<2; i++) {
        var tail = ctx.createLinearGradient(0,0,length,0);
        tail.addColorStop(0, i ? '#fce6ba' : '#a1dfff');
        tail.addColorStop(.28, i ? 'rgba(255,213,159,.14)' : 'rgba(107,198,255,.38)');
        tail.addColorStop(1,'transparent');
        facet(0,0,length,-5,length,i ? 26 : 5,tail);
        ctx.rotate(.06);
      }
      wash(0,0,14,'#9cdeff');
      wash(0,0,5,'#fff');
    }
    ctx.restore();
  }

  // Cache the inverse projection. Only longitude changes as a world turns.
  // The terminator, atmosphere and ring shadow stay fixed relative to the sun.
  var orbitGlobes = {};
  function makeOrbitGlobe(world, map, clouds) {
    var sheet = document.createElement('canvas');
    sheet.width = 1024;
    sheet.height = 512;
    var g = sheet.getContext('2d');
    g.drawImage(map,0,0,1024,512);
    var source = g.getImageData(0,0,1024,512).data;
    if (clouds) {
      g.drawImage(clouds,0,0,1024,512);
      var cloud = g.getImageData(0,0,1024,512).data;
      for (var k=0; k<source.length; k+=4) {
        var opacity = cloud[k]/255;
        for (var channel=0; channel<3; channel++) source[k+channel] += (255-source[k+channel])*opacity;
      }
    }
    var size = 320, sat = world === 'saturn';
    sheet.width = sheet.height = size;
    var frame = g.createImageData(size,size), pixels = frame.data;
    var offset = new Uint32Array(size*size), light = new Float32Array(size*size);
    var haze = new Uint8ClampedArray(pixels.length);
    var tilt = sat ? .32 : .12, sin = Math.sin(tilt), cos = Math.cos(tilt);
    var tint = {earth:[65,168,255], mars:[215,89,39], jupiter:[130,99,76], saturn:[154,131,89]}[world];
    for (var j=0; j<size; j++) for (var i=0; i<size; i++) {
      var x=(i+.5)*2/size-1, y=(j+.5)*2/size-1, z2=1-x*x-y*y;
      if (z2<=0) continue;
      var z=Math.sqrt(z2), lat=y*cos-z*sin, n=j*size+i;
      var u=.5+Math.atan2(x,y*sin+z*cos)/(2*Math.PI);
      var v=.5+Math.asin(lat)/Math.PI;
      offset[n]=Math.floor(v*512)*1024+Math.floor(u*1024);
      var dot=-.81*x-.39*y+.438*z;
      light[n]=.065+1.21*Math.sqrt(Math.max(0,dot));
      if (sat && lat>0) {
        var d=lat/(.438*sin+.39*cos), hit=Math.hypot(x-.81*d,(y-.39*d)/sin);
        if (hit>1.171 && hit<2.331 && Math.abs(hit-1.95)>.038) light[n]*=.49;
      }
      var scatter=Math.pow(1-z,3)*Math.sqrt(Math.max(0,dot+.09));
      for (var c=0;c<3;c++) haze[4*n+c]=[3,5,13][c]+scatter*tint[c];
      pixels[4*n+3]=Math.min(255,z2*size*64);
    }
    var last=-1;
    return function (seconds) {
      var speed={earth:5,mars:4.8,jupiter:12,saturn:11}[world];
      var longitude=Math.floor(seconds*15)*speed/15;
      var shift=Math.floor(longitude), fraction=longitude-shift;
      if (longitude!==last) {
        last=longitude;
        for (var a=0; a<offset.length; a++) {
          if (!light[a]) continue;
          var p=a*4, b=4*((offset[a]&~1023) | ((offset[a]-shift)&1023));
          var left=(b&4095)===0 ? b+4092 : b-4;
          for (var ch=0;ch<3;ch++) {
            var value=source[b+ch]+fraction*(source[left+ch]-source[b+ch]);
            pixels[p+ch]=value*light[a]+haze[p+ch];
          }
        }
        g.putImageData(frame,0,0);
      }
      return sheet;
    };
  }

  function turningWorld(world,seconds) {
    if (economy || env.motion==='still' || (window.location && window.location.protocol==='file:')) return null;
    if (!orbitGlobes[world]) {
      var surface=orbitImage(world==='earth' ? 'earth-day-1k' : world+'-1k');
      var clouds=world==='earth' && orbitImage('earth-clouds-1k');
      if (!surface || (world==='earth' && !clouds) || (world==='saturn' && !orbitImage('orbit-rings'))) return null;
      orbitGlobes[world]=makeOrbitGlobe(world,surface,clouds);
    }
    return orbitGlobes[world](seconds);
  }

  function orbitRocks(seconds) {
    var phase=(seconds+51)%70;
    if (phase>13 || env.motion==='still' || economy) return;
    // Irregular rotating latitude rings, shaded per triangle in camera space.
    for (var rock=0;rock<3;rock++) {
      var u=(phase-rock*1.3)/(8+rock);
      if (u<0 || u>1) continue;
      var radius=Math.min(w,h)*[.041,.015,.009][rock];
      ctx.save();
      ctx.translate((w+radius*4)*u-radius*2,h*(.68-.31*u+.055*rock));
      ctx.rotate(-.46);
      ctx.scale(radius*1.24,radius*.87);
      var prev=[], faces=[];
      var rows=rock ? 9 : 16, cols=rock ? 15 : 27;
      for (var row=0;row<=rows;row++) {
        var ring=[], lat=Math.PI*(row/rows-.5);
        for (var col=0;col<cols;col++) {
          var az=col*Math.PI*2/cols, angle=az+seconds*(.53+rock*.22);
          var rough=Math.sin((row*47+col*23+rock)*12.9898)*43758.545;
          var r=1+(.11*Math.sin(3*az+lat*4)+.06*Math.cos(5*az-lat)+.095*(rough-Math.floor(rough)-.5))*Math.cos(lat);
          ring.push([r*Math.cos(lat)*Math.sin(angle),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(angle)]);
        }
        if (row) for (var i=0;i<cols;i++) {
          var next=(i+1)%cols;
          faces.push([prev[i],prev[next],ring[i]],[ring[i],prev[next],ring[next]]);
        }
        prev=ring;
      }
      faces.forEach(function (face) {
        var a=face[0], b=face[1], c=face[2];
        var x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
        var dx=c[0]-a[0], dy=c[1]-a[1], dz=c[2]-a[2];
        var nx=y*dz-z*dy, ny=z*dx-x*dz, nz=x*dy-y*dx;
        if (nz<=0) return;
        var l=16+157*Math.max(0,(-.54*nx-.74*ny+.4*nz)/Math.hypot(nx,ny,nz));
        ctx.fillStyle=ctx.strokeStyle='rgb('+Math.round(l*1.08)+','+Math.round(l)+','+Math.round(l*.88+6)+')';
        ctx.lineWidth=.65/radius;
        ctx.beginPath();
        ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
    }
  }

  function orbitalStudy() {
    var seconds = t / 60;
    var sky = orbitImage('milky-way-1k');
    ctx.save();
    if (sky) {
      var width = Math.max(w,2*h);
      ctx.globalAlpha = .57;
      ctx.drawImage(sky,(w-width)/2,(h-width/2)/2,width,width/2);
    }
    orbitGalaxies();
    var dust = orbitImage('orbit-orion');
    if (dust) {
      var span = Math.min(w*.94,h*1.18);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = .46;
      ctx.translate(w*.24+view.x*5,h*.51+view.y*4);
      ctx.rotate(-.48);
      ctx.drawImage(dust,-span/2,-span*.37,span,span*.74);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    starlight();
    ctx.restore();
    var unit = Math.min(w/120,h/82);
    orbitFigure(0,.105*w,.31*h,unit);
    orbitFigure(1,.22*w,.81*h,unit*1.16);
    orbitFigure(2,.87*w,.78*h,unit);
    var worlds = ['saturn','earth','jupiter','mars'];
    var slot = Math.floor(seconds/40), progress = seconds%40;
    // Release the previous globe's pixel buffers after each transition.
    if (progress < 34 && Object.keys(orbitGlobes).length > 1) {
      Object.keys(orbitGlobes).forEach(function (key) {
        if (key !== worlds[slot%worlds.length]) delete orbitGlobes[key];
      });
    }
    var r = Math.min(w*.105,h*.147);
    for (var i=0; i<2; i++) {
      if (i && progress < 34) break;
      var world = worlds[(slot+i)%worlds.length];
      var rotating = turningWorld(world,seconds);
      var globe = rotating || orbitImage('orbit-'+world);
      if (!globe) continue;
      var fade = Math.max(0,(progress-35)/5);
      ctx.save();
      ctx.globalAlpha = i ? fade : 1-fade;
      ctx.translate(Math.min(w*.79,w-r*2.4-8)+view.x*6, h*.265+view.y*5+Math.sin(seconds*.08)*h*.012);
      ctx.rotate(world === 'saturn' ? -.31 : -.18);
      var radius = world === 'mars' ? r*.73 : r;
      var half = rotating ? radius : radius*globe.naturalWidth/globe.naturalHeight;
      orbitSatellites(world,seconds,radius,false);
      var halo = ctx.createRadialGradient(-radius*.09,-radius*.06,radius*.78,0,0,radius*1.2);
      halo.addColorStop(0,world==='earth' ? '#67caff' : world==='mars' ? '#e37848' : '#f7cf95');
      halo.addColorStop(.62,'rgba(95,151,221,.08)');
      halo.addColorStop(1,'transparent');
      ctx.fillStyle=halo;
      ctx.fillRect(-radius*1.2,-radius*1.2,radius*2.4,radius*2.4);
      ctx.drawImage(globe,-half,-radius,half*2,radius*2);
      if (rotating && world==='saturn') {
        ctx.drawImage(orbitImages['orbit-rings'],-radius*2.4,-radius,radius*4.8,radius*2);
      }
      orbitSatellites(world,seconds,radius,true);
      ctx.restore();
    }
    orbitFlyby(seconds);
    orbitRocks(seconds);
  }

  // Detailed fern plates are built offline by scripts/build-naturalist.mjs.
  var herbariumArt = [];
  function fernPlate(index) {
    if (!herbariumArt[index]) {
      var plate=herbariumArt[index]=new Image();
      plate.onload=function () {
        if (currentBg==='herbarium' && canvas && canAnimate() && env.motion==='still') {
          drawStudy();
          mirror();
        }
      };
      var name=typeof index==='number' ? 'fern-'+index : index;
      plate.src=scriptBase+'assets/images/theme-patterns/naturalist-'+name+'.webp';
    }
    return herbariumArt[index];
  }

  function herbariumLight(clock) {
    var shade=fernPlate('canopy');
    if (!shade.complete || !shade.naturalWidth) return;
    var width=Math.min(w*.75,h*1.14);
    ctx.save();
    ctx.globalAlpha=.44;
    ctx.drawImage(shade,-width*.09,-width*.07+Math.cos(clock*.31)*width*.016,width,width*.715);
    ctx.translate(w,h);
    ctx.rotate(Math.PI);
    ctx.globalAlpha=.32;
    ctx.drawImage(shade,-width*.12,-width*.08+Math.sin(clock*.27)*width*.018,width,width*.715);
    ctx.restore();
  }

  // Botanical ink study of a nodding grass panicle.
  function herbariumGrass() {
    var size=Math.min(w*.37,h*.49);
    ctx.save();
    ctx.translate(-size*.06,size*.025);
    ctx.scale(size/300,size/300);
    ctx.rotate(.21);
    ctx.strokeStyle='#615631';
    ctx.globalAlpha=.64;
    ctx.lineWidth=1.35;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(170,-14,287,35); ctx.stroke();
    for (var j=0;j<13;j++) {
      var u=.19+.059*j;
      ctx.save();
      ctx.translate(340*u-53*u*u,63*u*u-28*u);
      ctx.rotate(.33*u+(j%2 ? .66 : -.57));
      var stem=97-58*u;
      ctx.lineWidth=.85;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(stem*.64,-5,stem,9); ctx.stroke();
      for (var k=0;k<5;k++) {
        var f=.36+.155*k;
        ctx.save();
        ctx.translate(stem*(1.28*f-.28*f*f),19*f*f-10*f);
        ctx.rotate(f*.43+(k%2 ? -.44 : .47));
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(9,-8,24,-2);
        ctx.quadraticCurveTo(8,5,0,0);ctx.moveTo(0,0);ctx.lineTo(34,-4);ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function meadowButterfly(clock,scale) {
    if (economy || env.motion==='still') return;
    var u=((clock+37)%42)/15;
    if (u>=1) return;
    var glide=Math.sin(Math.PI*u);
    var flap=.23+.77*Math.abs(Math.cos(clock*9+.8*Math.sin(clock*4)));
    ctx.save();
    ctx.translate(w+scale*(.2-.72*glide+.055*Math.sin(clock*1.75)),
      h-scale*(.25+.69*glide+.06*Math.sin(clock*2.4)));
    ctx.rotate((u-.5)*4+.29*Math.sin(clock*2));
    var size=Math.max(15,scale*.063);
    ctx.scale(size,size);
    for (var side=-1;side<=1;side+=2) {
      ctx.save();ctx.scale(side*flap,1);
      ctx.fillStyle='#d67821';ctx.strokeStyle='#2d2019';ctx.lineWidth=.095;
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(.33,-.65,1.15,-1.02,1,-.5);
      ctx.bezierCurveTo(.91,-.17,.84,.03,.56,.1);
      ctx.bezierCurveTo(1,.47,.44,1,.07,.33);
      ctx.closePath();ctx.fill();ctx.stroke();
      ctx.lineWidth=.036;
      ctx.beginPath();
      for (var i=0;i<5;i++) {
        ctx.moveTo(.04,.03);ctx.quadraticCurveTo(.38,-.19,.97-.069*i,-.59+.15*i);
        ctx.moveTo(.09,.11);ctx.lineTo(.64-.078*i,.21+.096*i);
      }
      ctx.stroke();
      ctx.fillStyle='#ffefcf';
      for(var j=0;j<5;j++){
        ctx.beginPath();ctx.arc(.989-.045*j,-.56+.114*j,.034,0,2*Math.PI);ctx.fill();
      }
      ctx.beginPath();ctx.moveTo(0,-.17);ctx.quadraticCurveTo(.07,-.45,.25,-.54);ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle='#30271d';
    ctx.beginPath();ctx.ellipse(0,.06,.075,.43,0,0,2*Math.PI);ctx.fill();
    ctx.restore();
  }

  function fernStudy() {
    var clock=t/60;
    herbariumLight(clock);
    herbariumGrass();
    for (var i=0;i<2;i++) {
      var art=fernPlate(i);
      if (!art.complete || !art.naturalWidth) continue;
      var height=Math.min(h*.83,w*.98)*(i ? .75 : 1);
      var scale=height/art.height;
      ctx.save();
      if (i) { ctx.translate(w,h); ctx.rotate(Math.PI); }
      ctx.translate(w*.025,h+height*.04);
      ctx.rotate((i ? .17 : -.04)+.005*Math.sin(t/240+i));
      ctx.globalAlpha=i ? .77 : 1;
      ctx.drawImage(art,-320*scale,-height,art.width*scale,height);
      ctx.restore();
    }
    var bouquet=fernPlate('meadow');
    var span=Math.min(w*.53,h*.54);
    if (bouquet.complete && bouquet.naturalWidth) {
      ctx.drawImage(bouquet,w-span*.65,h-span*.97,span*640/940,span);
      meadowButterfly(clock,span);
    }
  }

  function rosetteStudy() {
    var r = Math.min(w * 0.19, h * 0.2);
    ctx.translate(w - r * 0.94, h - r * 1.1);
    ctx.strokeStyle = '#844427';
    ctx.lineWidth = 1;
    var turn = Math.PI * 2;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * [1, 2, 2.06][i], 0, turn);
      ctx.stroke();
    }
    var sweep = (t / 210) % 6;
    for (var j = 0; j < 6; j++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(2.2 * r, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r, 0, r, 0, turn);
      ctx.strokeStyle = '#ad6949';
      ctx.stroke();
      if (j === Math.floor(sweep)) {
        var a = turn * (sweep - j);
        ctx.beginPath();
        ctx.arc(r, 0, r, 0, a);
        ctx.lineTo(r, 0);
        ctx.strokeStyle = '#692410';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.lineWidth = 1;
        wash(r + r * Math.cos(a), r * Math.sin(a), 9, '#b24312');
      }
      ctx.rotate(turn / 6);
    }
  }

  function circle(x, y, radius, fill) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.stroke();
  }

  // Cache the cabinet and dial engraving. Only the flanges and needles move.
  var studioPlate;
  function tapeDeck() {
    var radius = Math.min(w * .174, h * .184, Math.max(106, w * .104));
    var inset = radius * 1.09, axis = h * .39, meter = h * .79;
    var tau = Math.PI * 2;
    var c = ctx;
    function metal(x, y, dx, dy, colors) {
      var g = c.createLinearGradient(x, y, x + dx, y + dy);
      colors.forEach(function (color, i) { g.addColorStop(i / (colors.length - 1), color); });
      return g;
    }
    function disk(x, y, r, color) {
      c.beginPath(); c.arc(x, y, r, 0, tau); c.fillStyle = color; c.fill();
    }
    function line(x, y, endX, endY, width, color) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(endX, endY);
      c.strokeStyle = color; c.lineWidth = width; c.stroke();
    }
    function station(side, y) {
      c.save();
      c.translate(side ? w - inset : inset, y);
      c.scale(radius / 100, radius / 100);
    }
    var steel = ['#403932', '#e4daca', '#857f76', '#fff2d8', '#57534f'];
    if (!studioPlate || studioPlate.width !== w || studioPlate.height !== h) {
      studioPlate = document.createElement('canvas');
      studioPlate.width = w; studioPlate.height = h;
      c = studioPlate.getContext('2d');
      var seed = 73;
      function noise() {
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      }
      c.fillStyle = metal(0, 0, w, 0, ['#39190f', '#99512b', '#422318', '#281813', '#422318', '#99512b', '#39190f']);
      c.fillRect(0, 0, w, h);
      // Long, uneven walnut fibres around the recessed transport.
      for (var i = 0; i < w * 1.45; i++) {
        var x = noise() * w, bend = 9 * Math.sin(x / 38);
        c.beginPath(); c.moveTo(x, 0);
        c.bezierCurveTo(x + bend, h * .28, x - 2 * bend, h * .67, x + bend, h);
        c.lineWidth = .3 + noise() * 2;
        c.strokeStyle = noise() < .6 ? 'rgba(22,6,2,.19)' : 'rgba(255,173,93,.12)';
        c.stroke();
      }
      var top = axis - radius * 1.14, height = radius * 2.62;
      c.fillStyle = '#100d0b'; c.fillRect(0, top - 4, w, height + 10);
      c.fillStyle = metal(0, top, 0, height, ['#c8baa4', '#5a554f', '#252220', '#48413b', '#191715']);
      c.fillRect(0, top, w, height);
      for (i = 0; i < height * 3; i++) {
        x = noise() * w;
        line(x, top + i / 3, x + noise() * w * .4, top + i / 3, .6, noise() < .5 ? '#ffffff15' : '#00000026');
      }
      var tapeY = axis + radius * 1.23;
      line(inset, tapeY, w - inset, tapeY, 3, '#120a06');
      for (var side = 0; side < 2; side++) {
        station(side, axis);
        disk(0, 4, 102, '#100c0a');
        disk(0, 0, 97, '#26201c');
        var roll = side ? 58 : 76;
        for (i = roll; i > 24; i -= 1.4) disk(0, 0, i, noise() < .5 ? '#512d1d' : '#432215');
        var sign = side ? 1 : -1;
        var angle = Math.acos((roll + 9) / 114);
        line(sign * roll * Math.sin(angle), roll * Math.cos(angle), -sign * 9 * Math.sin(angle), 114 - 9 * Math.cos(angle), 3, '#21120b');
        disk(0, 114, 10, '#0c0908');
        disk(0, 114, 7, metal(-7, 107, 14, 14, steel));
        disk(0, 114, 3, '#191613');
        c.restore();

        station(side, meter);
        var glow = c.createRadialGradient(0, 0, 10, 0, 0, 114);
        glow.addColorStop(0, '#ffc26099'); glow.addColorStop(1, '#ff9c2300');
        c.fillStyle = glow; c.fillRect(-115, -115, 230, 230);
        c.fillStyle = metal(0, -42, 0, 84, steel); c.fillRect(-79, -42, 158, 84);
        c.fillStyle = '#100f0d'; c.fillRect(-77, -40, 154, 80);
        c.fillStyle = metal(0, -32, 0, 64, ['#965022', '#ffcd78', '#ffe7a5', '#cb782e']);
        c.fillRect(-69, -32, 138, 64);
        for (i = -12; i <= 12; i++) {
          var a = i * .061, length = i % 3 ? 4 : 9;
          line(80 * Math.sin(a), 60 - 80 * Math.cos(a), (80 + length) * Math.sin(a),
            60 - (80 + length) * Math.cos(a), i % 3 ? 1 : 2, i >= 6 ? '#ad2917' : '#392418');
        }
        c.fillStyle = '#412412'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center';
        c.fillText('VU', 0, 13);
        c.font = 'bold 8px sans-serif';
        c.fillText('−20', -54, 12); c.fillText('0', 25, -5); c.fillText('+3', 52, 12);
        c.restore();
      }
      var shade = metal(0, 0, w, 0, ['#140f0a00', '#19130fbb', '#19130fee', '#19130fbb', '#140f0a00']);
      c.fillStyle = shade; c.fillRect(0, 0, w, h);
      c = ctx;
    }
    c.drawImage(studioPlate, 0, 0);
    for (var channel = 0; channel < 2; channel++) {
      station(channel, axis);
      // Both reels pull at the same tape speed, with different pack radii.
      var finish = metal(-90, -70, 180, 140, steel);
      c.rotate(-t * .00095 * 76 / (channel ? 58 : 76) + channel);
      c.beginPath(); c.arc(0, 0, 97, 0, tau);
      c.arc(0, 0, 88, 0, tau, true);
      c.fillStyle = finish; c.fill();
      for (var spoke = 0; spoke < 3; spoke++) {
        c.rotate(tau / 3);
        c.beginPath(); c.moveTo(10, -17); c.lineTo(91, -9);
        c.lineTo(91, 9); c.lineTo(10, 17); c.closePath(); c.fill();
        disk(72, 0, 3, '#463932');
      }
      disk(0, 0, 26, '#201c18'); disk(0, 0, 22, finish);
      disk(0, 0, 13, '#151312'); disk(0, 0, 6, finish);
      c.restore();
      station(channel, meter);
      var swing = .28 * Math.sin(t / 33) + .14 * Math.sin(t / 14 + channel * .55);
      line(30 * Math.sin(swing), 30, 83 * Math.sin(swing), 60 - 83 * Math.cos(swing), 1.7, '#41180f');
      c.restore();
    }
  }

  function mechanism() {
    var unit = Math.min(w / 5, h / 4);
    ctx.translate(w - unit * 3.1, h - unit * 1.2);
    ctx.scale(unit, unit);
    ctx.strokeStyle = '#b4f6ff';
    ctx.lineWidth = 0.013;
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 0.005;
    ctx.beginPath();
    for (var n = -20; n <= 16; n++) {
      ctx.moveTo(-4, n / 5); ctx.lineTo(4, n / 5);
      ctx.moveTo(n / 5, -4); ctx.lineTo(n / 5, 2);
    }
    ctx.stroke();
    ctx.restore();
    for (var i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(i * 2, 0);
      ctx.rotate((i ? -1 : 1) * t / 270 + i * Math.PI / 20);
      circle(0, 0, 0.9);
      circle(0, 0, 0.16, null);
      circle(0, 0, 0.78);
      ctx.beginPath();
      for (var j = 0; j < 20; j++) {
        ctx.moveTo(0.89, -0.092); ctx.lineTo(1.08, -0.058);
        ctx.lineTo(1.08, 0.058); ctx.lineTo(0.89, 0.092);
        ctx.rotate(Math.PI / 10);
      }
      ctx.stroke();
      for (var m = 0; m < 6; m++) {
        circle(0.49, 0, 0.16);
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    }
  }

  function lightTheme() {
    var registry = window.ClassroomOSThemeRegistry;
    return registry ? !registry.isDark(currentTheme()) : document.documentElement.dataset.lighting !== 'night';
  }

  function ocean() {
    var day = lightTheme();
    if (oceanRenderer && oceanRenderer.draw(ctx, w, h, t / 60, {
      day: day, economy: economy, still: env.motion === 'still', scroll: 0,
      view: view, aim: { x: view.aimX, y: view.aimY }
    })) return;
    if (oceanState === 'loading') {
      // Open water until the scene arrives, so nothing flashes past first.
      var water = ctx.createLinearGradient(0, 0, 0, h);
      water.addColorStop(0, day ? '#b8f0f6' : '#031e30');
      water.addColorStop(1, day ? '#45adc8' : '#010308');
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, w, h);
    } else medusae();
  }

  function medusae() {
    ctx.save();
    for (var i = 0; i < 5; i++) {
      var x = w * (0.1 + i * 0.17) + 30 * Math.sin(t / 260 + i);
      facet(x, 0, x + 40, 0, x - h * 0.35, h, 'rgba(122,255,244,.19)');
    }
    for (var j = 0; j < 4; j++) {
      ctx.save();
      var u = (j * 0.29 + t * (0.00012 + j * 0.00002)) % 1;
      ctx.translate(w * [0.1, 0.88, 0.21, 0.77][j] + 14 * Math.sin(t / 93 + j), h + 220 - (h + 440) * u);
      var r = Math.min(w / 12, 44) * (0.68 + j * 0.14);
      ctx.scale(r, r);
      var beat = Math.sin(t / 26 + j);
      wash(0, 0, 2.1, '#1ca7cb');
      ctx.strokeStyle = '#9dfff5';
      ctx.lineWidth = 0.032;
      for (var k = -3; k <= 3; k++) {
        var a = k / 5, drift = Math.sin(t / 47 + k) * 0.53;
        ctx.beginPath(); ctx.moveTo(a, 0);
        ctx.bezierCurveTo(a + drift, 1, a - drift, 1.6, a + drift, 2.9 - Math.abs(a));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, 1 + beat * 0.12, 0.84 - beat * 0.13, 0, Math.PI, 2 * Math.PI);
      ctx.quadraticCurveTo(0, 0.32, -1 - beat * 0.12, 0);
      ctx.fillStyle = '#63cfd5'; ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Northern patterns from lessons/constellations.js, rounded to 0.01°.
  // [name, [right ascension in degrees, declination, magnitude, spectral type][], edges]
  var northPatterns = [
    ["Ursa Major",[[165.93,61.75,1.79,"K"],[165.46,56.38,2.37,"A"],[178.46,53.69,2.44,"A"],[183.86,57.03,3.31,"A"],[193.51,55.96,1.77,"A"],[200.98,54.93,2.23,"A"],[206.89,49.31,1.86,"B"]],[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]],
    ["Cassiopeia",[[10.13,56.54,2.24,"K"],[2.29,59.15,2.28,"F"],[14.18,60.72,2.15,"B"],[21.45,60.24,2.68,"A"],[28.6,63.67,3.35,"B"]],[[1,0],[0,2],[2,3],[3,4]]],
    ["Cygnus",[[310.36,45.28,1.25,"A"],[305.56,40.26,2.23,"F"],[311.55,33.97,2.48,"K"],[296.24,45.13,2.86,"B"],[292.68,27.96,3.05,"K"]],[[0,1],[1,2],[1,3],[1,4]]],
    ["Aries",[[31.79,23.46,2.01,"K"],[28.66,20.81,2.65,"A"],[28.38,19.29,3.86,"A"],[47.91,19.73,4.37,"G"]],[[2,1],[1,0],[0,3]]],
    ["Taurus",[[68.98,16.51,0.86,"K"],[81.57,28.61,1.65,"B"],[84.41,21.14,3.03,"B"],[67.15,19.18,3.53,"G"],[64.95,15.63,3.65,"G"],[65.73,17.54,3.76,"G"]],[[0,1],[0,2],[0,3],[3,5],[5,4]]],
    ["Gemini",[[113.65,31.89,1.58,"A"],[116.33,28.03,1.14,"K"],[99.43,16.4,1.92,"A"],[110.03,21.98,3.53,"F"],[100.98,25.13,2.98,"G"],[106.03,20.57,3.79,"G"],[95.74,22.51,2.87,"M"],[93.72,22.51,3.28,"M"]],[[0,1],[0,4],[4,6],[6,7],[1,3],[3,2],[3,5],[5,4]]],
    ["Cancer",[[124.13,9.19,3.52,"K"],[134.62,11.86,4.25,"A"],[130.82,21.47,4.65,"A"],[131.17,18.15,3.94,"K"],[131.67,28.76,4.02,"G"]],[[0,3],[3,1],[3,2],[2,4]]],
    ["Pisces",[[15.7,31.8,5.5,"B"],[18.44,24.58,4.66,"K"],[19.87,27.26,4.75,"A"],[22.87,15.35,3.62,"G"],[26.35,9.16,4.26,"G"],[30.51,2.76,3.82,"A"],[28.39,3.19,4.6,"G"],[25.36,5.49,4.44,"K"],[22.55,6.14,4.84,"K"],[15.74,7.89,4.28,"G"],[12.07,7.3,5.91,"G"],[5.15,8.19,5.37,"K"],[359.83,6.86,4.03,"F"],[354.99,5.63,4.12,"F"],[356.6,3.49,5.02,"M"],[355.51,1.78,4.51,"A"],[351.73,1.26,4.94,"A"],[349.29,3.28,3.7,"G"],[350.09,5.38,5.07,"K"],[351.99,6.38,4.3,"K"]],[[0,1],[0,2],[2,1],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,13]]],
    ["Leo",[[152.09,11.97,1.35,"B"],[154.99,19.84,2.01,"K"],[154.17,23.42,3.43,"F"],[146.46,23.77,2.98,"K"],[177.26,14.57,2.14,"A"],[168.53,20.52,2.56,"A"],[168.56,15.43,3.34,"A"]],[[3,2],[2,1],[1,0],[0,6],[6,5],[5,4],[1,5]]]
  ];
  var atlasPlate;
  function engraveAtlas(size) {
    var plate = document.createElement('canvas');
    plate.width = plate.height = size;
    var pen = plate.getContext('2d'), tau = Math.PI * 2;
    pen.translate(size / 2, size / 2);
    pen.scale(size / 1000, size / 1000);
    function ring(r, ink, weight) {
      pen.beginPath(); pen.arc(0, 0, r, 0, tau);
      pen.strokeStyle = ink; pen.lineWidth = weight; pen.stroke();
    }
    // Polar equidistant map, increasing right ascension clockwise around the north pole.
    function project(star) {
      var a = star[0] * Math.PI / 180, distance = (90 - star[1]) * 5;
      return [distance * Math.sin(a), -distance * Math.cos(a)];
    }
    var enamel = pen.createRadialGradient(0, 0, 0, 0, 0, 498);
    enamel.addColorStop(0, '#15435a'); enamel.addColorStop(.75, '#0b293f'); enamel.addColorStop(1, '#031322');
    pen.beginPath(); pen.arc(0, 0, 498, 0, tau); pen.fillStyle = enamel; pen.fill();
    pen.textAlign = 'center';
    for (var i = 1; i <= 6; i++) ring(75 * i, i === 6 ? '#f4cb88' : '#8cd5dc66', 1.4);
    for (var hour = 0; hour < 24; hour++) {
      pen.save(); pen.rotate(hour * tau / 24);
      pen.beginPath(); pen.moveTo(0, -12); pen.lineTo(0, -450);
      pen.strokeStyle = hour % 6 ? '#85cacf55' : '#f4cb8899'; pen.stroke();
      pen.fillStyle = '#f9dda2'; pen.font = '22px Georgia, serif';
      pen.fillText(hour + 'h', 0, -461);
      pen.restore();
    }
    // Northern half of the ecliptic, sampled by ecliptic longitude.
    pen.beginPath();
    var tilt = 23.44 * Math.PI / 180;
    for (var degree = 0; degree <= 180; degree++) {
      var lon = degree * Math.PI / 180;
      var point = project([Math.atan2(Math.sin(lon) * Math.cos(tilt), Math.cos(lon)) * 180 / Math.PI,
        Math.asin(Math.sin(lon) * Math.sin(tilt)) * 180 / Math.PI]);
      if (degree) pen.lineTo(point[0], point[1]);
      else pen.moveTo(point[0], point[1]);
    }
    pen.strokeStyle = '#e49552aa'; pen.lineWidth = 3; pen.stroke();
    var colors = { O: '#b0c4ff', B: '#ccd9ff', A: '#eaf0ff', F: '#fff6ee', G: '#ffe8c4', K: '#ffcc88', M: '#ff9966' };
    northPatterns.forEach(function (group) {
      var points = group[1].map(project);
      pen.beginPath();
      group[2].forEach(function (pair) {
        var from = points[pair[0]], to = points[pair[1]];
        pen.moveTo(from[0], from[1]); pen.lineTo(to[0], to[1]);
      });
      pen.strokeStyle = '#aedff5ce'; pen.lineWidth = 2; pen.stroke();
      points.forEach(function (p, j) {
        var star = group[1][j], r = Math.max(2.6, 8 - star[2]);
        pen.fillStyle = colors[star[3]] || '#fff6ee';
        pen.beginPath(); pen.arc(p[0], p[1], r, 0, tau); pen.fill();
      });
    });
    ring(490, '#d8a760', 3);
    return plate;
  }

  function starAtlas() {
    var tau = Math.PI * 2, r = Math.min(w * .32, h * .41);
    var x = w - r * 1.04, y = Math.max(r * 1.08, h * .36);
    // Dome ribs and an engraved horizon rail frame the open reading area.
    var vault = ctx.createRadialGradient(x, y, r, x, y, Math.max(w, h));
    vault.addColorStop(0, '#265773'); vault.addColorStop(.54, '#0a2235'); vault.addColorStop(1, '#030e1b');
    ctx.fillStyle = vault; ctx.fillRect(0, 0, w, h);
    for (var rib = 0; rib < 5; rib++) {
      ctx.beginPath(); ctx.ellipse(w / 2, h * .96, w * (.12 + rib * .112), h * 1.03, 0, Math.PI, tau);
      ctx.lineWidth = 9; ctx.strokeStyle = '#020e1a77'; ctx.stroke();
      ctx.lineWidth = 1.4; ctx.strokeStyle = '#f8d59a55'; ctx.stroke();
    }
    ctx.fillStyle = '#d7a65c88'; ctx.fillRect(0, h * .96, w, 2);
    for (var tick = 0; tick < w; tick += 6) ctx.fillRect(tick, h * .96, 1, tick % 30 ? 5 : 12);
    ctx.translate(x, y);
    ctx.scale(r / 500, r / 500);
    var brass = ctx.createLinearGradient(-300, -400, 300, 400);
    ['#66401f', '#ffe5a4', '#986030', '#e2b36a', '#73502d', '#ffdf94', '#633f22'].forEach(function (color, i) {
      brass.addColorStop(i / 6, color);
    });
    ctx.strokeStyle = '#020d19'; ctx.lineWidth = 14; circle(0, 5, 492, brass);
    ctx.lineWidth = 3; circle(0, 0, 484); circle(0, 0, 444);
    ctx.save();
    for (var mark = 0; mark < 180; mark++) {
      ctx.fillStyle = '#39200e'; ctx.fillRect(-1, -483, mark % 5 ? 2 : 4, mark % 5 ? 11 : 24);
      ctx.rotate(tau / 180);
    }
    ctx.restore();
    var size = Math.min(economy ? 768 : 1440, Math.ceil(r * 3));
    if (!atlasPlate || atlasPlate.width !== size) atlasPlate = engraveAtlas(size);
    ctx.save();
    ctx.rotate(.36 - t / 3200);
    ctx.drawImage(atlasPlate, -445, -445, 890, 890);
    ctx.restore();
    // Stationary brass meridian and sighting index above the rotating plate.
    ctx.strokeStyle = brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, 156, 488, -.41, 0, tau); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-17, -450); ctx.lineTo(17, -450); ctx.lineTo(0, -408);
    ctx.closePath(); ctx.fillStyle = brass; ctx.fill();
    ctx.strokeStyle = '#38210f'; circle(0, 0, 12, brass);
  }

  function paintedRose() {
    var r = Math.min(w * 0.31, h * 0.38);
    ctx.translate(w - r * 0.87, r * 0.89);
    ctx.scale(r, r);
    ctx.strokeStyle = '#f5d595';
    ctx.lineWidth = 0.008;
    circle(0, 0, 1);
    circle(0, 0, 0.94);
    wash(0, 0, 1.45, 'rgba(255,189,108,' + (0.38 + 0.1 * Math.sin(t / 150)) + ')');
    for (var j = 0; j < 12; j++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.58, -0.27, 0.76, -0.15, 0.93, 0);
      ctx.bezierCurveTo(0.76, 0.15, 0.58, 0.27, 0, 0);
      ctx.fillStyle = j % 2 ? '#d82a66' : '#456fff'; ctx.fill(); ctx.stroke();
      circle(0.6, 0, 0.085, '#55c5bf');
      ctx.rotate(Math.PI / 6);
    }
    circle(0, 0, 0.21, '#ffb343');
    circle(0, 0, 0.13, '#922456');
  }

  function seasons(snow) {
    if (snow) {
      for (var j = 0; j < 26; j++) {
        var x = j * w / 25, height = Math.min(h / 4, 145) * (0.55 + 0.35 * Math.cos(j * 7.2));
        for (var k = 0; k < 4; k++) {
          var top = h - height + k * height * 0.2, width = height * (0.13 + k * 0.05);
          facet(x, top, x - width, top + height * 0.42, x + width, top + height * 0.42, j % 2 ? '#436884' : '#7499ac');
        }
      }
    }
    var count = (snow ? 110 : 24) * (economy ? 0.5 : 1);
    for (var i = 1; i <= count; i++) {
      var p = (i * 0.618 + t * (0.00018 + i % 5 * 0.000053)) % 1;
      var wind = Math.sin(t / 107 + i);
      ctx.save();
      ctx.translate((i * 0.75487 % 1) * w + wind * 36, (h + 60) * p - 30);
      if (snow) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 1 + i % 4, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.rotate(wind + t / 165 + i);
        ctx.scale(0.5 + i % 4 * 0.21, 1);
        ctx.beginPath(); ctx.moveTo(0, 11);
        var edge = [12, 9, 9, 6, 17, -2, 12, -3, 12, -9, 5, -5, 5, -13, 3, -11, 0, -19];
        for (var a = 0; a < edge.length; a += 2) ctx.lineTo(edge[a], edge[a + 1]);
        for (var b = edge.length - 4; b >= 0; b -= 2) ctx.lineTo(-edge[b], edge[b + 1]);
        ctx.fillStyle = ['#ab3015', '#d68b15', '#923227'][i % 3]; ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 17); ctx.lineTo(0, -13);
        ctx.strokeStyle = '#754024'; ctx.stroke();
      }
      ctx.restore();
    }
  }

  // The same window by day and by night: any dark theme gets the moon and candles.
  // Text sits straight on this canvas, so the reading column is eased back to --bg.
  var glassMargin = null, glassMeasured = -Infinity, glassKey = '', glassPage = null;
  function roseWindow() {
    loadGlassRenderer();
    var key = [document.documentElement.dataset.theme, w, h].join();
    if (key !== glassKey || t - glassMeasured > 240 || t < glassMeasured) {
      glassMeasured = t;
      var margin = document.querySelectorAll ? measureMargin() : Math.max(0, w / 2 - 590);
      // Rebuilding the window costs a frame, so ignore small shifts from late content.
      if (key !== glassKey || Math.abs(margin - glassMargin) > 40) glassMargin = margin;
      glassKey = key;
      var bg = window.getComputedStyle ? window.getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() : '';
      glassPage = (/^#[0-9a-f]{6}$/i.test(bg) ? hexToRgb(bg) : [33, 22, 51]).map(function (v) { return v / 255; });
    }
    var night = document.documentElement.dataset.lighting === 'night';
    if (glassRenderer && glassRenderer.draw(ctx, w, h, t / 60, {
      night: night, margin: glassMargin, page: glassPage, veil: night ? 0.8 : 0.82, x: view.x, y: view.y, economy: economy
    })) return;
    // No WebGL: the plain painted rose. While the script is on its way, only a wash of its colours.
    if (glassLoaded) paintedRose();
    else { wash(w * 0.85, h * 0.2, h * 0.7, 'rgba(255,189,108,.25)'); wash(w * 0.1, h * 0.8, h * 0.7, 'rgba(69,111,255,.2)'); }
  }

  var gallery = {
    schematic: mechanism,
    meters: tapeDeck,
    abyss: ocean,
    atlas: starAtlas,
    rosewindow: roseWindow,
    maples: function () { seasons(false); },
    flurries: function () { seasons(true); }
  };
  Object.keys(gallery).forEach(function (id) { PACED[id] = true; });

  function drawStudy() {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (Object.prototype.hasOwnProperty.call(gallery, currentBg)) gallery[currentBg]();
    else if (currentBg === 'orbit') orbitalStudy();
    else if (currentBg === 'herbarium') fernStudy();
    else rosetteStudy();
    ctx.restore();
  }

  Object.assign(PACED, environments, { orbit: true, herbarium: true, drafting: true, daylight: true, starlight: true, harbor: true, facets: true, prism: true });

  // Appearance Studio. The page renderer supplies a small, throttled mirror.
  var ENV_KEY = 'classroomos-environment-v1';
  var preview = null, previewAt = -Infinity;
  var env = readEnvironment();
  var motionClock = 0, motionLast = null, physicsLast = null;
  function readEnvironment() {
    var value;
    try { value = JSON.parse(localStorage.getItem(ENV_KEY)); } catch (_) {}
    return normalizeEnvironment(value);
  }

  function normalizeEnvironment(value) {
    value = value || {};
    return {
      intensity: Number.isFinite(value.intensity) ? Math.max(0, Math.min(100, value.intensity)) : null,
      motion: ['still', 'gentle', 'normal'].includes(value.motion) ? value.motion : 'normal',
      interactive: value.interactive !== false,
      economy: value.economy === true
    };
  }

  function mirror() {
    if (!preview) return;
    var target = preview.getContext('2d');
    if (!target) return;
    target.clearRect(0, 0, preview.width, preview.height);
    if (!canvas || !canAnimate() || env.intensity === 0) return;
    target.drawImage(canvas, 0, 0, preview.width, preview.height);
    preview.style.opacity = window.getComputedStyle(canvas).opacity;
  }

  // Percent of the theme's designed opacity. Never scale a manual slider value.
  function activityLevel() {
    var path = window.location ? window.location.pathname : '';
    // The homepage's only simulation is in its Sandbox tab, so it keeps the full designed strength.
    if (document.querySelector('main .home-tab-panel, main #home-puzzles')) return 1;
    // So does the stained glass window.
    if (currentBg === 'rosewindow' && !/\/lessons\/|practice-room|quiz|exam|assessment/.test(path)) return 1;
    if (/\/showcase\.html$/.test(path)) return 0.9;
    if (/\/library\.html$/.test(path)) return 0.75;
    if (/\/steam-lessons\.html$/.test(path)) return 0.65;
    if (/(?:^|[-/])(quiz|exam|assessment|test)(?:[-.]|$)/.test(path) ||
        document.querySelector('main[data-quiz], main[data-assessment]')) return 0.05;
    if (/\/practice-room\.html$|\/music\/(instruments\/|theory\/(fake-book|sheet-music-trainer|rhythm-values))/.test(path)) return 0.1;
    if (document.querySelector('main [data-creation-app], main .sim-panel, main .simulation-controls, main [data-simulation]')) return 0.2;
    return path.includes('/lessons/') ? 0.35 : 1;
  }

  function paintIntensity() {
    if (!canvas) return;
    if (env.intensity !== null) {
      canvas.style.opacity = String(env.intensity / 100);
      return;
    }
    canvas.style.opacity = '';
    if (!document.querySelector || !window.getComputedStyle) return;
    var level = activityLevel();
    if (level !== 1) {
      var opacity = parseFloat(window.getComputedStyle(canvas).opacity);
      canvas.style.opacity = String((Number.isFinite(opacity) ? opacity : 0.42) * level);
    }
  }

  function configure(value) {
    var old = env;
    env = normalizeEnvironment(value);
    if (!env.interactive) {
      view.x = view.y = view.aimX = view.aimY = 0;
      [petalMouse, pondMouse, lavaMouse].forEach(function (mouse) {
        mouse.active = false;
        mouse.x = mouse.y = -1000;
        mouse.vx = mouse.vy = 0;
      });
    }
    paintIntensity();
    if (old.economy !== env.economy) {
      economy = env.economy;
      if (canvas) resize();
    }
    if (env.intensity === 0) stop();
    else if (canAnimate() && (old.intensity === 0 || old.motion !== env.motion || old.economy !== env.economy || (!raf && !idle && env.motion !== 'still'))) {
      stop();
      if (canvas && canvas.dataset.bg === currentBg) {
        idle = false;
        lastInput = Date.now();
        scheduleIdle();
        raf = requestAnimationFrame(tick);
      } else start(currentBg);
    }
    mirror();
  }

  function tick(now) {
    if (motionLast === null) syncTextureMotion();
    raf = env.motion === 'still' || currentBg === 'cloister' || currentBg === 'ivy' ? null : requestAnimationFrame(tick);
    if (env.economy && !PACED[currentBg] && motionLast !== null && now - motionLast < 48) return;
    // Keep ambient speed independent of display refresh and render throttling.
    var rate = env.motion === 'still' ? 0 : env.motion === 'gentle' ? .2 : .4;
    var elapsed = motionLast === null ? 1000 / 60 : Math.min(100, now - motionLast);
    motionClock += elapsed * rate;
    motionLast = now;
    var steps = elapsed * .06;
    if (PACED[currentBg]) {
      advanceView(now, lastFrame ? Math.min(4, (now - lastFrame) * 0.06) : 1);
      // Clouds cover a few pixels a second, so Day idles at 12 fps until the pointer moves the view.
      var resting = (currentBg === 'daylight' || (currentBg === 'starlight' && (t + 1680) % 2700 > 64)) && dayFade >= 1 && Math.abs(view.aimX - view.x) + Math.abs(view.aimY - view.y) < 0.03;
      if (lastPaced && now - lastPaced < (resting ? 83 : economy ? 50 : PACED_MS) - 2) return;
      steps = lastPaced ? Math.min(5, (now - lastPaced) * 0.06) : 1;
      lastPaced = now;
    }
    if (currentBg === 'petals' || currentBg === 'hive' || currentBg === 'goldfish') {
      // One integration step per simulated 60 Hz interval, including on 120 Hz displays.
      if (physicsLast !== null && motionClock - physicsLast < 16) return;
      physicsLast = physicsLast === null ? motionClock : physicsLast + 1000 / 60;
      if (motionClock - physicsLast > 17) physicsLast = motionClock;
    } else steps *= rate;
    if (currentBg !== 'lavalamp') t += steps;
    if (Object.prototype.hasOwnProperty.call(gallery, currentBg) || currentBg === 'orbit' || currentBg === 'herbarium' || currentBg === 'drafting') drawStudy();
    else if (currentBg === 'harbor') drawHarbor();
    else if (currentBg === 'daylight' || currentBg === 'starlight') drawSky();
    else if (currentBg === 'facets' || currentBg === 'prism') drawGem();
    else if (currentBg === 'ivy') drawIvy();
    else if (currentBg === 'cloister') drawCloister();
    else if (environments[currentBg]) drawEnvironment();
    else if (currentBg === 'mesh')      drawMesh();
    else if (currentBg === 'particles') drawParticles(steps);
    else if (currentBg === 'aurora')    drawAurora();
    else if (currentBg === 'petals')    drawPetals();
    else if (currentBg === 'hive')      drawHive();
    else if (currentBg === 'goldfish')  drawGoldfish();
    else if (currentBg === 'mandelbrot') drawMandelbrot(now);
    else if (currentBg === 'lavalamp') {
      if (!lavaRenderer || !lavaRenderer.draw(ctx, w, h, motionClock, lavaMouse)) {
        if (lavaLast === null) lavaLast = motionClock - 17;
        lavaAccumulator += Math.min(100, motionClock - lavaLast); lavaLast = motionClock;
        while (lavaAccumulator >= 1000 / 60) { t++; drawLavaLamp(); lavaAccumulator -= 1000 / 60; }
      }
    }
    if (preview && (env.motion === 'still' || now - previewAt >= 100)) {
      mirror();
      previewAt = now;
    }
  }

  function syncTextureMotion() {
    var active = canAnimate() && env.motion !== 'still';
    if (active) document.documentElement.dataset.textureMotion = env.motion;
    else document.documentElement.removeAttribute('data-texture-motion');
  }

  function stop() {
    document.documentElement.removeAttribute('data-texture-motion');
    motionLast = physicsLast = null;
    previewAt = -Infinity;
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    pressure = lastFrame = 0;
    lavaLast = null; lavaAccumulator = 0; lastPaced = 0;
    if (lavaRenderer) lavaRenderer.pause();
    if (mandelRenderer) mandelRenderer.pause();
    if (oceanRenderer) oceanRenderer.pause();
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  function start(bg) {
    stop();
    if (bg !== 'atlas') atlasPlate = null;
    if (bg !== 'meters') studioPlate = null;
    if (currentBg === 'orbit' && bg !== 'orbit') orbitGlobes = {};
    currentBg = bg;
    if (reducedMotionOverride() || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) {
      if (canvas) ctx.clearRect(0, 0, w, h);
      return;
    }

    if (bg === 'none') {
      if (canvas) { ctx.clearRect(0, 0, w, h); canvas.style.display = 'none'; }
      return;
    }

    if (!canvas) { if (!mount()) return; }
    else if (canvas.dataset.bg !== bg) resize();
    canvas.style.display = '';
    canvas.dataset.bg = bg;
    paintIntensity();

    // Re-init data if switching modes
    if (bg === 'mesh')      { blobs  = null; makeBlobs();     }
    if (bg === 'particles') { pts    = null; makeParticles(); }
    if (bg === 'petals')    { petals = null; makePetals();    }
    if (bg === 'hive')      { bees   = null; makeHive();      }
    if (bg === 'goldfish')  { goldfishSchool = null; goldfishRipples = null; goldfishBubbles = null; makeGoldfish(); }
    if (bg === 'mandelbrot') { loadMandelRenderer(); mandel = null; makeMandelbrot(); }
    if (bg === 'abyss') loadOceanRenderer();
    if (bg === 'lavalamp')  { loadLavaRenderer(); lavaBlobs = null; lavaBubbles = null; makeLavaLamp(); }

    if (env.intensity === 0) { ctx.clearRect(0, 0, w, h); return; }
    idle = false;
    lastInput = Date.now();
    scheduleIdle();
    raf = requestAnimationFrame(tick);
  }

  function canAnimate() {
    return env.intensity !== 0 && currentBg !== 'none' && !document.hidden && !reducedMotionOverride() &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  }

  function scheduleIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      idleTimer = null;
      var quiet = Date.now() - lastInput;
      if (quiet < IDLE_MS) { scheduleIdle(); return; }
      if (raf) { idle = true; stop(); }
    }, Math.max(1000, IDLE_MS - (Date.now() - lastInput)));
  }

  function noteInput(e) {
    if (env.interactive && e && e.type === 'pointermove' && PACED[currentBg] && w && h) {
      view.aimX = (e.clientX / w * 2 - 1) * .15;
      view.aimY = (e.clientY / h * 2 - 1) * .15;
    }
    lastInput = Date.now();
    if (!idle) return;
    idle = false;
    if (!raf && canvas && canAnimate()) raf = requestAnimationFrame(tick);
    scheduleIdle();
  }

  /* ── Public API (called by nav-mobile.js settings panel) ─────── */
  window.ClassroomOSCanvasBg = {
    set:  function (bg) { start(bg); },
    get:  function ()   { return currentBg; },
    stop: stop,
    environment: function () { return Object.assign({}, env); },
    configure: configure,
    preview: function (node) { preview = node; mirror(); },
    lavaStats: function () { return lavaRenderer ? lavaRenderer.stats() : { fallback: true }; },
    mandelStats: function () { return mandelRenderer ? mandelRenderer.stats() : { fallback: true }; },
    oceanStats: function () { return oceanRenderer ? oceanRenderer.stats() : { fallback: true }; },
    __ready: true
  };

  /* ── Init ────────────────────────────────────────────────────── */
  function init() {
    economy = env.economy;
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function () { start(bgForTheme(currentTheme())); });

    // Skip on weak hardware (Chromebooks, older tablets)
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return;

    // Mount lazily in start(), after motion and visibility checks.
    var stored = bgForTheme(currentTheme());
    if (stored && stored !== 'none' && !reducedMotionOverride()) start(stored);
    if (window.dispatchEvent) window.dispatchEvent(new CustomEvent('classroomos:canvasready'));

    // Settings panel fired a change on this same page
    window.addEventListener(CHANGE_EVENT, function (e) {
      if (e && e.detail && e.detail.bg && !reducedMotionOverride()) start(e.detail.bg);
    });

    // "Reduce motion" toggle flipped in the settings panel this session
    window.addEventListener('classroomos:reducedmotionchange', function (e) {
      var on = e && e.detail ? !!e.detail.reducedMotion : reducedMotionOverride();
      if (on) stop();
      else start(bgForTheme(currentTheme()));
    });

    window.addEventListener('classroomos:focuschange', function () {
      if (reducedMotionOverride()) stop();
      else start(bgForTheme(currentTheme()));
    });

    window.addEventListener('classroomos:presentationchange', function () {
      if (reducedMotionOverride()) stop();
      else start(bgForTheme(currentTheme()));
    });

    // Preference changed from another tab
    window.addEventListener('storage', function (e) {
      if (e && e.key === ENV_KEY) configure(readEnvironment());
      if (e && e.key === STORAGE_KEY && !reducedMotionOverride()) start(bgForTheme(currentTheme()));
      if (e && e.key === 'classroomos-reduced-motion') {
        if (reducedMotionOverride()) stop();
        else start(bgForTheme(currentTheme()));
      }
    });

    // Repaint on resize
    var resizeFrame = null;
    window.addEventListener('resize', function () {
      if (!canvas || resizeFrame !== null) return;
      resizeFrame = requestAnimationFrame(function () {
        resizeFrame = null;
        if (env.motion === 'still' || currentBg === 'cloister' || currentBg === 'ivy') { resize(); start(currentBg); return; }
        resize();
        if (currentBg === 'mesh')      { blobs  = null; makeBlobs();     }
        if (currentBg === 'particles') { pts    = null; makeParticles(); }
        if (currentBg === 'petals')    { petals = null; makePetals();    }
        if (currentBg === 'hive')      { bees   = null; makeHive();      }
        if (currentBg === 'goldfish')  { goldfishSchool = null; goldfishRipples = null; goldfishBubbles = null; makeGoldfish(); }
        if (currentBg === 'mandelbrot') { mandel = null; makeMandelbrot(); }
        if (currentBg === 'lavalamp' && lavaBlobs) {
          lavaBlobs.forEach(function (b) { b.x *= w / (b._width || w); b.y *= h / (b._height || h); b._width = w; b._height = h; });
        }
      });
    }, { passive: true });

    // Pause when tab is backgrounded (battery / CPU)
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (canAnimate() && (!canvas || canvas.dataset.bg !== currentBg)) start(currentBg);
      else if (canAnimate()) { stop(); idle = false; lastInput = Date.now(); scheduleIdle(); raf = requestAnimationFrame(tick); }
    });

    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach(function (type) {
      window.addEventListener(type, noteInput, { passive: true, capture: true });
    });

    // Theme changed (live, no reload): switch to that theme's pick/default
    // — e.g. hive debuts with honey, petals with sakura — and re-colour.
    window.addEventListener('classroomos:lightingchange', function (e) {
      if (reducedMotionOverride()) return;
      var theme = (e && e.detail && e.detail.theme) || currentTheme();
      var bg = bgForTheme(theme);
      if (bg !== currentBg || env.motion === 'still') { start(bg); return; }
      paintIntensity();
      if (currentBg === 'mesh') makeBlobs();
      if (currentBg === 'petals') { petals = null; makePetals(); }
      if (currentBg === 'goldfish') { goldfishSchool = null; goldfishRipples = null; goldfishBubbles = null; makeGoldfish(); }
      if (currentBg === 'mandelbrot') { mandel = null; makeMandelbrot(); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
