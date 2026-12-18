/**
 * canvas-bg.js — Animated site canvas backgrounds
 * Settings panel (nav-mobile.js) writes the preference; this file reads it
 * and renders the selected background behind shared ClassroomOS pages.
 *
 * Modes: 'orbit' | 'herbarium' | 'drafting' | 'harbor' | 'daylight' | 'starlight' | 'canopy' | 'prism' | 'study' | 'cloister' | 'none' | 'mesh' | 'particles' | 'aurora' | 'petals' | 'hive' | 'goldfish' | 'mandelbrot' | 'lavalamp'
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
  var w = 0, h = 0, t = 0;
  var currentBg = 'none';
  var blobs = null, pts = null, petals = null, bees = null, goldfishSchool = null, goldfishRipples = null, goldfishBubbles = null, koiPetals = null, mandel = null, lavaBlobs = null, lavaBubbles = null;
  var lavaMouse = { x: -1000, y: -1000, vx: 0, vy: 0, lastX: -1000, lastY: -1000, active: false };
  var beeImg = null, beeImgReady = false;

  /* Theme → the falling/crawling background it debuts with, until a
   * visitor picks their own from the settings panel (for that theme). */
  var THEME_DEFAULT_BG = { cosmos: 'orbit', naturalist: 'herbarium', renaissance: 'drafting', 
    day: 'daylight', night: 'starlight', vaporwave: 'harbor', emerald: 'canopy', diamond: 'prism', bark: 'study', cobblestone: 'cloister', sakura: 'petals', topaz: 'hive', goldfish: 'goldfish', mandelbrot: 'mandelbrot', lavalamp: 'lavalamp' };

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
    if (document.documentElement.hasAttribute('data-classroom-presentation')) return true;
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

  /* ── Texture scroll equilibrium ──────────────────────────────── */
  function bindTextureScrollSync() {
    if (window.__classroomosTextureScrollBound) return;
    var queued = false;

    function sync() {
      queued = false;
      var offset = -(window.scrollY || document.documentElement.scrollTop || 0) + 'px';
      document.documentElement.style.setProperty('--theme-texture-scroll-y', offset);
      if (document.body) document.body.style.setProperty('--theme-texture-scroll-y', offset);
    }

    function requestSync() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(sync);
    }

    window.__classroomosTextureScrollBound = true;
    sync();
    window.addEventListener('scroll', requestSync, { passive: true });
    window.addEventListener('resize', requestSync, { passive: true });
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
    var ease = 1 - Math.exp(-steps / 18);
    view.x += (view.aimX - view.x) * ease;
    view.y += (view.aimY - view.y) * ease;
    // Sample native rAF intervals before pacing. Ignore long interruptions.
    var dt = now - lastFrame;
    lastFrame = now;
    if (dt <= 0 || dt > 150) return;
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
    // Limit fill cost on high-density and projector displays.
    if (PACED[currentBg]) {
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
    beeImg.onload = function () { beeImgReady = true; };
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

  // Match the sun on the Vaporwave city backdrop. Other themes get a
  // complete sunset when the visitor pins this background independently.
  function drawHarbor() {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    var horizon = h * 0.65, sun = w * 0.88, r = Math.min(w, h) * 0.046;
    if (currentTheme() !== 'vaporwave') {
      var sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#251840');
      sky.addColorStop(0.63, '#ff80ac');
      sky.addColorStop(1, '#132556');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
    }
    wash(sun, h * 0.42, 5 * r, '#ff916e');
    ctx.fillStyle = '#fff3af';
    for (var stripe = -9; stripe <= 9; stripe++) {
      var half = r * Math.sqrt(1 - stripe * stripe / 100);
      ctx.fillRect(sun - half, h * 0.42 + stripe * r / 10, half * 2, r * (stripe < 0 ? 0.103 : 0.07));
    }
    var sea = ctx.createLinearGradient(0, horizon, 0, h);
    sea.addColorStop(0, '#ff9cb0');
    sea.addColorStop(0.025, '#794993');
    sea.addColorStop(1, 'rgba(22,17,65,0)');
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, w, h - horizon);
    for (var i = 1; i <= (economy ? 80 : 160); i++) {
      var d = (i * 0.618034 + t * 0.00035) % 1;
      var wave = Math.sin(i * 31 + t * 0.016);
      var x = i % 3 ? w * (i * 0.754878 % 1) : sun + r * Math.sin(i) * (1 + d);
      ctx.globalAlpha = (1 - d) * (0.55 + wave * 0.32);
      ctx.fillStyle = i % 3 ? (i % 2 ? '#6efbff' : '#ff87de') : '#ffeaab';
      ctx.fillRect(x + wave * 5, horizon + d * d * (h - horizon), (6 + 32 * d) * (1 + wave * 0.45), 1 + d);
    }
    ctx.restore();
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
    if (mandelRenderer && mandelRenderer.draw(ctx, w, h, now)) return;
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
  var environments = { canopy: true, prism: true, study: true, cloister: true };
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

  function crystals(clock) {
    for (var i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(10 + i * 22, -12);
      ctx.rotate(0.22 - i * 0.21);
      var tip = 116 + 62 * Math.sin(i * 4.5 + 1);
      var ridge = tip * 0.65;
      facet(-32, 0, 31, 0, 0, tip, '#63c6dd');
      facet(-32, 0, -29, ridge, 0, tip, '#167da2');
      facet(31, 0, 30, ridge, 0, tip, '#e6ffff');
      facet(-29, ridge, 30, ridge, 0, tip, 'rgba(255,255,255,.5)');
      facet(0, tip, 30, ridge, 8, ridge - 28, 'rgba(99,107,209,.42)');
      var shine = Math.pow(Math.max(0, Math.cos(clock + i * 2.4)), 12);
      ctx.globalAlpha *= shine;
      wash(0, tip, 34, '#fff');
      facet(-2, tip, 2, tip, 0, tip + 27, '#fff');
      facet(-17, tip, 17, tip, 0, tip - 3, '#fff');
      ctx.restore();
    }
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

  function cloister(clock) {
    // Recessed, pointed arch moulding with a carved quatrefoil.
    for (var i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(22 + i * 9, 390);
      ctx.lineTo(22 + i * 9, 213);
      ctx.quadraticCurveTo(22 + i * 9, 95 + i * 8, 205, 10 + i * 9);
      ctx.strokeStyle = i % 2 ? '#fff9df' : '#494b47';
      ctx.lineWidth = i % 2 ? 3 : 8;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(59, 54);
    ctx.strokeStyle = '#50554c';
    for (var j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.arc(0, 16, 13, -0.52, Math.PI + 0.52);
      ctx.stroke();
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
    ctx.translate(0, 83);
    ctx.rotate(0.91);
    ctx.scale(0.68, 0.68);
    frond(clock, true);
  }

  function daylight() {
    var size = Math.min(w, h);
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#66b6ef');
    sky.addColorStop(0.68, 'rgba(175,222,255,.08)');
    sky.addColorStop(1, '#ffe1a9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    wash(w * 0.8, h * 0.14, size * 0.48, '#fff7bc');
    wash(w * 0.8, h * 0.14, size * 0.115, '#fff');
    for (var i = 0; i < 7; i++) {
      var near = i % 2;
      var r = size * (near ? 0.115 : 0.066);
      var x = (i * 0.371 + t * (near ? 0.000075 : 0.00004)) % 1;
      ctx.save();
      ctx.translate(x * (w + 8 * r) - 4 * r + view.x * (near ? 13 : 5),
        h * (0.09 + (i * 0.233 % 0.55)) + view.y * 6);
      ctx.scale(r, r * 0.65);
      ctx.globalAlpha = near ? 0.88 : 0.57;
      var cloud = ctx.createLinearGradient(0, -1.4, 0, 0.55);
      cloud.addColorStop(0, '#fffef0');
      cloud.addColorStop(0.65, '#ffffff');
      cloud.addColorStop(1, 'rgba(219,237,251,0)');
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.moveTo(-3, 0.4);
      ctx.bezierCurveTo(-2.8, -0.14, -2, -0.5, -1.5, -0.35);
      ctx.bezierCurveTo(-1.25, -1.8, 0.55, -1.9 + 0.45 * Math.sin(i), 0.85, -0.55);
      ctx.bezierCurveTo(1.6, -0.92, 2.1, -0.25, 2.12, 0);
      ctx.quadraticCurveTo(2.8, -0.05, 3, 0.5);
      ctx.fill();
      ctx.restore();
    }
  }

  // Decorative star field. Stable coordinates prevent flicker on resize.
  function starlight() {
    var band = ctx.createLinearGradient(w * 0.25, h * 0.25, w * 0.75, h * 0.75);
    band.addColorStop(0, 'rgba(66,95,199,0)');
    band.addColorStop(0.42, 'rgba(128,118,209,.38)');
    band.addColorStop(0.56, 'rgba(108,167,234,.23)');
    band.addColorStop(1, 'rgba(66,95,199,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, w, h);
    var count = Math.min(economy ? 130 : 320, 90 + w * h / 8000);
    for (var i = 1; i <= count; i++) {
      var bright = i % 13 === 0;
      var x = (i * 0.754877666 % 1) * w + view.x * (bright ? 6 : 2);
      var y = (i * 0.569840291 % 1) * h + view.y * 3;
      ctx.globalAlpha = 0.74 + 0.24 * Math.sin(i * 23 + t * (0.008 + i % 7 * 0.002));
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
  }

  function springHills() {
    ctx.save();
    var sun = Math.min(w, h) * 0.068;
    wash(w * 0.8, h * 0.22, sun * 2.5, '#ffbc9e');
    ctx.fillStyle = '#ec887f';
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.22, sun, 0, Math.PI * 2);
    ctx.fill();
    for (var layer = 0; layer < 3; layer++) {
      var base = h * (0.71 + layer * 0.11);
      var ink = ctx.createLinearGradient(0, base - h * 0.15, 0, base + h * 0.1);
      ink.addColorStop(0, ['#a18ab4', '#967b99', '#706780'][layer]);
      ink.addColorStop(1, 'rgba(255,221,234,.3)');
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w + 8; x += 8) {
        var u = x / w * 9 + layer * 4 + 0.04 * Math.sin(t / 380 + layer);
        ctx.lineTo(x, base + h * (0.074 * Math.sin(u) + 0.023 * Math.sin(2.3 * u) + 0.006 * Math.cos(12 * u)));
      }
      ctx.lineTo(w, h);
      ctx.fill();
    }
    ctx.restore();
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
    if (currentBg === 'daylight') daylight();
    else starlight();
    ctx.restore();
  }

  function drawEnvironment() {
    var clock = t / 100;
    var scale = Math.min(1.65, w / 660, h / 500);
    var leaf = currentBg === 'canopy', wood = currentBg === 'study';
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    wash(w * (0.22 + 0.06 * Math.sin(clock * 0.5)), 0, Math.max(w, h) * 0.65,
      wood ? '#ffa237' : leaf ? '#fffbb1' : currentBg === 'prism' ? '#96edff' : '#fff3bf');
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
      else if (currentBg === 'prism') crystals(clock + corner);
      else cloister(clock + corner);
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
  function orbitalStudy() {
    ctx.save();
    starlight();
    ctx.restore();
    var r = Math.min(w * 0.18, h * 0.16);
    ctx.translate(w - r * 1.38 + view.x * 6, h * 0.25 + view.y * 4);
    ctx.rotate(-0.34);
    ctx.scale(r, r);
    wash(0, 0, 2.25, '#6762eb');
    var phase = t * 0.0016;
    function moon() {
      var x = 2.38 * Math.cos(phase), y = 0.65 * Math.sin(phase);
      var light = ctx.createRadialGradient(x - 0.045, y - 0.04, 0, x, y, 0.115);
      light.addColorStop(0, '#fff9de');
      light.addColorStop(1, '#565587');
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(x, y, 0.115, 0, 2 * Math.PI);
      ctx.fill();
    }
    function rings(start) {
      for (var i = 0; i < 16; i++) {
        if (i === 10 || i === 11) continue;
        var radius = 1.2 + i * 0.06;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.24, 0, start, start + Math.PI);
        ctx.strokeStyle = i % 3 ? '#ffdb9b' : '#dbc7f6';
        ctx.lineWidth = i % 3 ? 0.041 : 0.018;
        ctx.stroke();
      }
    }
    rings(Math.PI);
    if (Math.sin(phase) < 0) moon();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.clip();
    var globe = ctx.createRadialGradient(-0.48, -0.55, 0.08, 0, 0, 1);
    globe.addColorStop(0, '#fff4ce');
    globe.addColorStop(0.54, '#de9273');
    globe.addColorStop(0.95, '#342b66');
    globe.addColorStop(1, '#9eeaff');
    ctx.fillStyle = globe;
    ctx.fillRect(-1, -1, 2, 2);
    for (var j = -8; j <= 8; j++) {
      ctx.beginPath();
      ctx.moveTo(-1, j / 9);
      ctx.quadraticCurveTo(0, j / 9 + 0.24, 1, j / 9);
      ctx.strokeStyle = j % 2 ? 'rgba(255,240,202,.3)' : 'rgba(81,45,96,.22)';
      ctx.lineWidth = 0.035 + 0.025 * Math.cos(j * 4);
      ctx.stroke();
    }
    ctx.restore();
    rings(0);
    if (Math.sin(phase) >= 0) moon();
  }

  function fernStudy() {
    ctx.translate(0, h);
    var size = Math.min(w * 0.52, h * 0.74);
    ctx.scale(size, -size);
    ctx.rotate(0.009 * Math.sin(t / 180));
    ctx.strokeStyle = '#385834';
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    ctx.moveTo(0.02, 0);
    ctx.quadraticCurveTo(0.02, 0.6, 0.53, 0.96);
    ctx.stroke();
    for (var j = 0; j < 30; j++) {
      var u = 0.14 + j * 0.029;
      var length = (0.035 + 0.23 * Math.sin(Math.PI * Math.pow(u, 0.68)));
      ctx.save();
      ctx.translate(0.02 + 0.51 * u * u, 1.2 * u - 0.24 * u * u);
      ctx.rotate(Math.atan2(1.2 - 0.48 * u, 1.02 * u) + (j % 2 ? 1 : -1) * (1.38 - 0.75 * u));
      ctx.scale(length, length);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.28, 0.22, 0.73, 0.06, 1, 0.17);
      ctx.bezierCurveTo(0.75, -0.04, 0.3, -0.15, 0, 0);
      ctx.fillStyle = j % 3 ? '#548054' : '#819144';
      ctx.fill();
      ctx.lineWidth = 0.009;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0.56, 0, 1, 0.17);
      for (var k = 1; k <= (economy ? 4 : 8); k++) {
        var x = k * (economy ? 0.16 : 0.08);
        ctx.moveTo(x, x * x * 0.16);
        ctx.lineTo(x + 0.13, x * x * 0.16 + 0.09);
      }
      ctx.strokeStyle = '#f6f0b2';
      ctx.stroke();
      ctx.restore();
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

  function drawStudy() {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (currentBg === 'orbit') orbitalStudy();
    else if (currentBg === 'herbarium') fernStudy();
    else rosetteStudy();
    ctx.restore();
  }

  Object.assign(PACED, environments, { orbit: true, herbarium: true, drafting: true, daylight: true, starlight: true, harbor: true });

  function tick(now) {
    raf = requestAnimationFrame(tick);
    var steps = 1;
    if (PACED[currentBg]) {
      advanceView(now, lastFrame ? Math.min(4, (now - lastFrame) * 0.06) : 1);
      if (lastPaced && now - lastPaced < (economy ? 50 : PACED_MS) - 2) return;
      steps = lastPaced ? Math.min(5, (now - lastPaced) * 0.06) : 1;
      lastPaced = now;
    }
    if (currentBg !== 'lavalamp') t += steps;
    if (currentBg === 'orbit' || currentBg === 'herbarium' || currentBg === 'drafting') drawStudy();
    else if (currentBg === 'harbor') drawHarbor();
    else if (currentBg === 'daylight' || currentBg === 'starlight') drawSky();
    else if (environments[currentBg]) drawEnvironment();
    else if (currentBg === 'mesh')      drawMesh();
    else if (currentBg === 'particles') drawParticles(steps);
    else if (currentBg === 'aurora')    drawAurora();
    else if (currentBg === 'petals')    drawPetals();
    else if (currentBg === 'hive')      drawHive();
    else if (currentBg === 'goldfish')  drawGoldfish();
    else if (currentBg === 'mandelbrot') drawMandelbrot(now);
    else if (currentBg === 'lavalamp') {
      if (!lavaRenderer || !lavaRenderer.draw(ctx, w, h, now, lavaMouse)) {
        if (lavaLast === null) lavaLast = now;
        lavaAccumulator += Math.min(100, now - lavaLast); lavaLast = now;
        while (lavaAccumulator >= 1000 / 60) { t++; drawLavaLamp(); lavaAccumulator -= 1000 / 60; }
      }
    }
  }

  function stop() {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    pressure = lastFrame = 0;
    lavaLast = null; lavaAccumulator = 0; lastPaced = 0;
    if (lavaRenderer) lavaRenderer.pause();
    if (mandelRenderer) mandelRenderer.pause();
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  function start(bg) {
    stop();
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

    // Re-init data if switching modes
    if (bg === 'mesh')      { blobs  = null; makeBlobs();     }
    if (bg === 'particles') { pts    = null; makeParticles(); }
    if (bg === 'petals')    { petals = null; makePetals();    }
    if (bg === 'hive')      { bees   = null; makeHive();      }
    if (bg === 'goldfish')  { goldfishSchool = null; goldfishRipples = null; goldfishBubbles = null; makeGoldfish(); }
    if (bg === 'mandelbrot') { loadMandelRenderer(); mandel = null; makeMandelbrot(); }
    if (bg === 'lavalamp')  { loadLavaRenderer(); lavaBlobs = null; lavaBubbles = null; makeLavaLamp(); }

    idle = false;
    lastInput = Date.now();
    scheduleIdle();
    raf = requestAnimationFrame(tick);
  }

  function canAnimate() {
    return currentBg !== 'none' && !document.hidden && !reducedMotionOverride() &&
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
    if (e && e.type === 'pointermove' && PACED[currentBg] && w && h) {
      view.aimX = e.clientX / w * 2 - 1;
      view.aimY = e.clientY / h * 2 - 1;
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
    lavaStats: function () { return lavaRenderer ? lavaRenderer.stats() : { fallback: true }; },
    mandelStats: function () { return mandelRenderer ? mandelRenderer.stats() : { fallback: true }; },
    __ready: true
  };

  /* ── Init ────────────────────────────────────────────────────── */
  function init() {
    bindTextureScrollSync();
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function () { start(bgForTheme(currentTheme())); });

    // Skip on weak hardware (Chromebooks, older tablets)
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return;

    // Mount lazily in start(), after motion and visibility checks.
    var stored = bgForTheme(currentTheme());
    if (stored && stored !== 'none' && !reducedMotionOverride()) start(stored);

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

    window.addEventListener('classroomos:presentationchange', function () {
      if (reducedMotionOverride()) stop();
      else start(bgForTheme(currentTheme()));
    });

    // Preference changed from another tab
    window.addEventListener('storage', function (e) {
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
      if (bg !== currentBg) start(bg);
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
