/* Demoscene Effects Engine: 24 real-time effects spanning six eras of hardware
   and software constraints, from 1980s beam-racing to modern SDF raymarching.
   Each effect writes palette indices (0-255) into L.px (Uint8Array of W*H),
   then renderLayer maps L.px through a 256-entry RGB palette into L.rgba. */
(function (global) {
  'use strict';
  if (global.DemoEffects) return;

  var ERAS = [
    { id: '8bit', short: '8-Bit', label: '1. 8-Bit Beam-Racing & Tile Tricks', years: '1982–1989', accent: '#15803d', fxIds: ['raster', 'scroller', 'techtech', 'petscii'] },
    { id: '16bit', short: '16-Bit', label: '2. 16-Bit Custom Chips & Blitter Magic', years: '1986–1993', accent: '#0369a1', fxIds: ['kefrens', 'vecballs', 'glenz', 'stars'] },
    { id: 'vga', short: 'VGA 32-Bit', label: '3. 32-Bit CPU & VGA Mode 13h', years: '1992–1997', accent: '#be185d', fxIds: ['plasma', 'tunnel', 'rotozoom', 'fire'] },
    { id: 'soft3d', short: 'Soft-3D', label: '4. Software 3D, Voxels & Fake Physics', years: '1994–1999', accent: '#b45309', fxIds: ['metaballs', 'voxel', 'bumpmap', 'water'] },
    { id: 'shaders', short: '64k / Shaders', label: '5. 64k Procedural Worlds & Early Shaders', years: '2000–2010', accent: '#6d28d9', fxIds: ['julia', 'voronoi', 'warp', 'torus3d'] },
    { id: 'modern', short: 'Raymarching', label: '6. Raymarching, SDFs & Modern Sizecoding', years: '2010–Present', accent: '#0e7490', fxIds: ['raymarch', 'infrepeat', 'bitwise', 'reaction'] }
  ];

  var C64 = [[0,0,0],[255,255,255],[136,57,50],[103,182,189],[139,63,150],[85,160,73],[64,49,141],[191,206,114],
             [139,84,41],[87,66,0],[184,105,98],[80,80,80],[120,120,120],[148,224,137],[120,105,196],[159,159,159]];

  function hsv(h, s, v) {
    var i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    var m = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][((i % 6) + 6) % 6];
    return [m[0] * 255, m[1] * 255, m[2] * 255];
  }

  function ramp(stops, u) {
    var x = Math.max(0, Math.min(1, u)) * (stops.length - 1);
    var i = Math.min(stops.length - 2, x | 0), f = x - i;
    var a = stops[i], b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  var PALETTES = {
    rainbow: function (i) { return hsv(i / 256, 0.85, 1); },
    amiga: function (i) {
      var a = i / 255 * Math.PI * 2;
      return [128 + 127 * Math.sin(a), 128 + 127 * Math.sin(a + 2.1), 128 + 127 * Math.sin(a + 4.2)];
    },
    c64: function (i) { return C64[[6, 14, 3, 1, 7, 8, 2, 4, 6, 11, 12, 15, 1, 13, 5, 0][i >> 4]]; },
    mono: function (i) { var v = Math.abs(128 - i) * 2; return [v * 0.2, v, v * 0.35]; },
    fire: function (i) { return [Math.min(255, i * 3), Math.max(0, Math.min(255, i * 3 - 255)), Math.max(0, i * 3 - 510)]; },
    terrain: function (i) {
      return ramp([[8, 18, 42], [20, 75, 145], [52, 130, 185], [206, 188, 128], [64, 140, 68], [116, 112, 98], [242, 248, 255]], i / 255);
    },
    cyber: function (i) {
      return ramp([[10, 6, 28], [58, 14, 118], [0, 180, 235], [236, 48, 185], [255, 238, 255]], i / 255);
    },
    ice: function (i) {
      return ramp([[5, 12, 34], [18, 56, 128], [45, 152, 224], [148, 225, 250], [250, 254, 255]], i / 255);
    },
    amber: function (i) {
      return ramp([[18, 8, 2], [96, 36, 6], [198, 92, 12], [248, 178, 44], [255, 244, 206]], i / 255);
    }
  };

  var palCache = {};
  function getPalette(key) {
    var k = PALETTES[key] ? key : 'rainbow';
    if (palCache[k]) return palCache[k];
    var fn = PALETTES[k], pal = new Uint8Array(256 * 3);
    for (var i = 0; i < 256; i++) {
      var c = fn(i);
      pal[i * 3] = c[0] | 0;
      pal[i * 3 + 1] = c[1] | 0;
      pal[i * 3 + 2] = c[2] | 0;
    }
    pal[0] = pal[1] = pal[2] = 0;
    return (palCache[k] = pal);
  }

  function makeLayer(W, H) {
    W = W || 320;
    H = H || 200;
    return {
      W: W,
      H: H,
      N: W * H,
      px: new Uint8Array(W * H),
      rgba: new Uint8ClampedArray(W * H * 4),
      state: {}
    };
  }

  function upscale2(px, W, H, half) {
    var hw = W >> 1;
    for (var y = 0; y < H; y++) {
      var row = y * W, hrow = (y >> 1) * hw;
      for (var x = 0; x < W; x++) px[row + x] = half[hrow + (x >> 1)];
    }
  }

  /* ── Era 1: 8-Bit Beam-Racing & Tile Tricks ── */
  function raster(L, t, dt, W, H) {
    var px = L.px, order = [];
    for (var b = 0; b < 7; b++) {
      var ph = t * 1.9 + b * 0.9;
      order.push({ b: b, y: H * (0.5 + 0.37 * Math.sin(ph)), z: Math.cos(ph) });
    }
    order.sort(function (a, c) { return a.z - c.z; });
    px.fill(0);
    var half = Math.max(4, H * 0.065);
    for (var i = 0; i < order.length; i++) {
      var bar = order[i], y0 = Math.max(0, (bar.y - half) | 0), y1 = Math.min(H - 1, (bar.y + half) | 0);
      for (var y = y0; y <= y1; y++) {
        var shade = 1 - Math.abs(y - bar.y) / half;
        var c = Math.max(1, (40 + shade * 180 + bar.b * 26) & 255);
        px.fill(c, y * W, y * W + W);
      }
    }
  }

  function bars(L, t, dt, W, H) {
    var px = L.px, half = Math.max(4, H * 0.045);
    for (var y = 0; y < H; y++) {
      var c = 0;
      for (var b = 0; b < 5; b++) {
        var d = Math.abs(y - (H * 0.5 + Math.sin(t * 1.5 + b * 0.8) * (H * 0.35)));
        if (d < half) c = Math.max(c, ((half - d) / half * 210 + b * 24) & 255);
      }
      px.fill(c, y * W, y * W + W);
    }
  }

  function techtech(L, t, dt, W, H) {
    var st = L.state, px = L.px;
    if (!st.emblem || st.ew !== W || st.eh !== H) {
      st.ew = W; st.eh = H;
      var src = new Uint8Array(W * H);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var dx = (x - W * 0.5) / (W * 0.28), dy = (y - H * 0.5) / (H * 0.38);
        var r2 = dx * dx + dy * dy;
        var band = (((x / (W * 0.05)) | 0) + ((y / (H * 0.08)) | 0)) & 1;
        src[y * W + x] = r2 < 1 ? (band ? 220 : 120) : (Math.abs(dy) < 0.72 && (y % Math.max(4, (H / 20) | 0) < 2) ? 72 : 0);
      }
      st.emblem = src;
    }
    var img = st.emblem, amp = W * 0.16;
    for (var y2 = 0; y2 < H; y2++) {
      var sh = Math.round(amp * Math.sin(y2 / (H * 0.14) + t * 3.2) + amp * 0.45 * Math.cos(y2 / (H * 0.07) - t * 2.1));
      var dst = y2 * W;
      for (var x2 = 0; x2 < W; x2++) {
        var sx = ((x2 - sh) % W + W) % W;
        px[dst + x2] = img[dst + sx];
      }
    }
  }

  function petscii(L, t, dt, W, H) {
    var px = L.px, cols = 40, rows = 25, cw = W / cols, ch = H / rows;
    for (var gy = 0; gy < rows; gy++) for (var gx = 0; gx < cols; gx++) {
      var v = 0.5 + 0.25 * Math.sin(gx * 0.26 + t * 2.1) + 0.25 * Math.cos(gy * 0.34 - t * 1.6 + Math.hypot(gx - 20, gy - 12.5) * 0.35);
      var lv = Math.max(0, Math.min(4, (v * 5) | 0));
      var col = Math.max(16, Math.min(255, ((gx + gy * 0.7 + t * 4) * 12) & 255));
      var x0 = (gx * cw) | 0, x1 = ((gx + 1) * cw) | 0, y0 = (gy * ch) | 0, y1 = ((gy + 1) * ch) | 0;
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
        var lx = x - x0, ly = y - y0, on = false;
        if (lv === 4) on = true;
        else if (lv === 3) on = ((lx ^ ly) & 1) === 0 || (lx & 1) === 0;
        else if (lv === 2) on = ((lx + ly) & 1) === 0;
        else if (lv === 1) on = lx === ((cw * 0.5) | 0) && ly === ((ch * 0.5) | 0);
        px[y * W + x] = on ? col : 0;
      }
    }
  }

  /* ── Era 2: 16-Bit Custom Chips & Blitter Magic ── */
  function kefrens(L, t, dt, W, H) {
    var px = L.px, row = new Uint8Array(W), bw = Math.max(8, (W * 0.08) | 0);
    px.fill(0);
    for (var y = 0; y < H; y++) {
      var u = y / H;
      for (var b = 0; b < 2; b++) {
        var cx = W * (0.5 + 0.34 * Math.sin(u * 4.5 + t * (1.8 + b * 0.7) + b * 2.1));
        var x0 = Math.max(0, (cx - bw) | 0), x1 = Math.min(W - 1, (cx + bw) | 0);
        for (var x = x0; x <= x1; x++) {
          var d = Math.abs(x - cx) / bw;
          row[x] = Math.max(20, ((1 - d) * 195 + b * 48 + Math.sin(u * 12 + t * 3) * 20) & 255);
        }
      }
      px.set(row, y * W);
    }
  }

  function vecballs(L, t, dt, W, H) {
    var px = L.px, pts = [], ca = Math.cos(t * 0.9), sa = Math.sin(t * 0.9), cb = Math.cos(t * 0.65), sb = Math.sin(t * 0.65);
    px.fill(0);
    for (var gx = -1; gx <= 1; gx++) for (var gy = -1; gy <= 1; gy++) for (var gz = -1; gz <= 1; gz++) {
      var x1 = gx * ca - gz * sa, z1 = gx * sa + gz * ca;
      var y2 = gy * cb - z1 * sb, z2 = gy * sb + z1 * cb + 4.1;
      pts.push({ sx: W * 0.5 + x1 / z2 * H * 0.68, sy: H * 0.5 + y2 / z2 * H * 0.68, z: z2 });
    }
    pts.sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], r = Math.max(3, (H * 0.19 / p.z) | 0), r2 = r * r;
      var x0 = Math.max(0, (p.sx - r) | 0), x1b = Math.min(W - 1, (p.sx + r) | 0);
      var y0 = Math.max(0, (p.sy - r) | 0), y1b = Math.min(H - 1, (p.sy + r) | 0);
      for (var y = y0; y <= y1b; y++) for (var x = x0; x <= x1b; x++) {
        var dx = x - p.sx, dy = y - p.sy, d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          var nz = Math.sqrt(Math.max(0, r2 - d2)) / r;
          var lit = Math.max(0.15, (-dx * 0.45 - dy * 0.55) / r + nz * 0.8);
          px[y * W + x] = Math.min(255, (35 + lit * 215) | 0);
        }
      }
    }
  }

  function glenz(L, t, dt, W, H) {
    var px = L.px, ca = Math.cos(t * 0.9), sa = Math.sin(t * 0.9), cb = Math.cos(t * 0.7), sb = Math.sin(t * 0.7);
    px.fill(0);
    var v0 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], proj = [];
    for (var i = 0; i < 6; i++) {
      var x = v0[i][0], y = v0[i][1], z = v0[i][2];
      var x1 = x * ca - z * sa, z1 = x * sa + z * ca;
      var y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb + 3.2;
      proj.push([W * 0.5 + x1 / z2 * H * 1.15, H * 0.5 + y2 / z2 * H * 1.15, z2]);
    }
    var faces = [[0, 2, 4, 58], [2, 1, 4, 88], [1, 3, 4, 58], [3, 0, 4, 88], [2, 0, 5, 118], [1, 2, 5, 72], [3, 1, 5, 118], [0, 3, 5, 72]];
    for (var f = 0; f < 8; f++) {
      var tri = [proj[faces[f][0]], proj[faces[f][1]], proj[faces[f][2]]].sort(function (a, b) { return a[1] - b[1]; });
      var shade = faces[f][3], yA = tri[0][1], yB = tri[1][1], yC = tri[2][1];
      var ys = Math.max(0, Math.ceil(yA)), ye = Math.min(H - 1, Math.floor(yC));
      for (var py = ys; py <= ye; py++) {
        var xa = tri[0][0] + (tri[2][0] - tri[0][0]) * ((py - yA) / (yC - yA || 1));
        var xb = py < yB ? tri[0][0] + (tri[1][0] - tri[0][0]) * ((py - yA) / (yB - yA || 1)) : tri[1][0] + (tri[2][0] - tri[1][0]) * ((py - yB) / (yC - yB || 1));
        var xL = Math.max(0, Math.ceil(Math.min(xa, xb))), xR = Math.min(W - 1, Math.floor(Math.max(xa, xb)));
        for (var qx = xL; qx <= xR; qx++) px[py * W + qx] = (px[py * W + qx] + shade) & 255;
      }
    }
  }

  function starfield(L, t, dt, W, H) {
    var st = L.state, px = L.px;
    if (!st.stars) {
      st.stars = [];
      for (var s = 0; s < 360; s++) st.stars.push([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()]);
    }
    var stars = st.stars, cx = W * 0.5, cy = H * 0.5, scale = H * 0.5;
    px.fill(0);
    for (var i = 0; i < stars.length; i++) {
      var star = stars[i];
      star[2] -= dt * 0.42;
      if (star[2] <= 0.01) { star[0] = Math.random() * 2 - 1; star[1] = Math.random() * 2 - 1; star[2] = 1; }
      var sx = cx + star[0] / star[2] * scale | 0, sy = cy + star[1] / star[2] * scale | 0;
      if (sx >= 0 && sx < W - 1 && sy >= 0 && sy < H - 1) {
        var c = 255 - star[2] * 200 | 0, k = sy * W + sx;
        px[k] = c;
        if (star[2] < 0.4) px[k + 1] = px[k + W] = px[k + W + 1] = c;
      }
    }
  }

  /* ── Era 3: 32-Bit CPU & VGA Mode 13h ── */
  function plasma(L, t, dt, W, H) {
    var px = L.px, sx = 320 / W, sy = 200 / H;
    for (var y = 0; y < H; y++) {
      var yy = y * sy;
      for (var x = 0; x < W; x++) {
        var xx = x * sx;
        var v = Math.sin(xx / 16 + t) + Math.sin(yy / 8 + t * 0.7)
              + Math.sin((xx + yy) / 16 + t * 1.3) + Math.sin(Math.hypot(xx - 160, yy - 100) / 8 - t);
        px[y * W + x] = (v + 4) * 32 & 255;
      }
    }
  }

  function tunnel(L, t, dt, W, H) {
    var st = L.state, px = L.px, N = W * H;
    if (!st.angleT || st.tw !== W || st.th !== H) {
      st.tw = W; st.th = H;
      st.angleT = new Float32Array(N);
      st.distT = new Float32Array(N);
      var k = 4096 * (H / 200);
      for (var ty = 0; ty < H; ty++) for (var tx = 0; tx < W; tx++) {
        var dx = tx - W * 0.5, dy = ty - H * 0.5;
        st.angleT[ty * W + tx] = Math.atan2(dy, dx) / Math.PI * 128;
        st.distT[ty * W + tx] = k / (Math.hypot(dx, dy) + 1);
      }
    }
    var aT = st.angleT, dT = st.distT;
    for (var i = 0; i < N; i++) {
      var u = aT[i] + t * 20 + Math.sin(t) * 30 & 255, v = dT[i] + t * 60 & 255;
      px[i] = ((u ^ v) & 255) * Math.min(1, 40 / dT[i]);
    }
  }

  function rotozoom(L, t, dt, W, H) {
    var px = L.px, ang = t * 0.7, sc = (1.6 + Math.sin(t * 1.1) * 0.9) * (160 / W);
    var dux = Math.cos(ang) * sc, dvx = Math.sin(ang) * sc, duy = -dvx, dvy = dux;
    var u0 = 128 + Math.sin(t * 0.8) * 60 - (W * 0.5 * dux + H * 0.5 * duy);
    var v0 = 128 + Math.cos(t * 0.6) * 60 - (W * 0.5 * dvx + H * 0.5 * dvy);
    for (var y = 0; y < H; y++) {
      var u = u0 + y * duy, v = v0 + y * dvy, row = y * W;
      for (var x = 0; x < W; x++) {
        var tu = u & 63, tv = v & 63, d = Math.abs(tu - 32) + Math.abs(tv - 32);
        px[row + x] = d < 28 ? (255 - d * 6) : ((tu ^ tv) << 2 & 255);
        u += dux; v += dvx;
      }
    }
  }

  function fire(L, t, dt, W, H) {
    var st = L.state;
    if (!st.heat || st.fw !== W || st.fh !== H) {
      st.fw = W; st.fh = H;
      st.heat = new Uint8Array(W * H + W);
    }
    var heat = st.heat, step = Math.max(4, (W / 40) | 0);
    for (var x = 0; x < W; x += step) heat.fill(Math.random() < 0.5 ? 255 : 0, (H - 1) * W + x, Math.min(W * H, (H - 1) * W + x + step));
    for (var i = 0; i < (H - 1) * W; i++) {
      var sum = heat[i + W] + heat[i + W - 1] + heat[i + W + 1] + heat[i + W + W];
      heat[i] = Math.max(0, sum / 4.02 - 0.25);
    }
    L.px.set(heat.subarray(0, W * H));
  }

  /* ── Era 4: Software 3D, Voxels & Fake Physics ── */
  function metaballs(L, t, dt, W, H) {
    var st = L.state, px = L.px, hi = W > 200, w = hi ? W >> 1 : W, h = hi ? H >> 1 : H;
    var out = hi ? (st.half && st.half.length === w * h ? st.half : (st.half = new Uint8Array(w * h))) : px;
    var bx = [], by = [], r2 = (h * 0.22) * (h * 0.22);
    for (var b = 0; b < 5; b++) {
      bx[b] = w * (0.5 + 0.34 * Math.sin(t * (1.1 + b * 0.23) + b * 1.4));
      by[b] = h * (0.5 + 0.34 * Math.cos(t * (0.9 + b * 0.19) + b * 2.1));
    }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var sum = 0;
      for (var k = 0; k < 5; k++) {
        var dx = x - bx[k], dy = y - by[k];
        sum += r2 / (dx * dx + dy * dy + 1);
      }
      out[y * w + x] = sum < 1 ? (sum * 48) | 0 : Math.min(255, (70 + (sum - 1) * 145) | 0);
    }
    if (hi) upscale2(px, W, H, out);
  }

  function voxel(L, t, dt, W, H) {
    var st = L.state, px = L.px;
    if (!st.vH) {
      var S = 128, hm = new Uint8Array(S * S), cm = new Uint8Array(S * S);
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var a = x / S * Math.PI * 2, b = y / S * Math.PI * 2;
        var e = 0.5 + 0.26 * Math.sin(a * 2 + Math.cos(b)) + 0.16 * Math.cos(b * 3 - a) + 0.1 * Math.sin(a * 5 + b * 4);
        var h = Math.max(0, Math.min(255, (e * 235) | 0));
        hm[y * S + x] = h;
        cm[y * S + x] = h < 72 ? 52 : Math.min(255, (72 + (h - 72) * 1.1) | 0);
      }
      st.vH = hm; st.vC = cm;
    }
    var hmap = st.vH, cmap = st.vC, cx = t * 18, cy = Math.sin(t * 0.4) * 28, yaw = Math.sin(t * 0.35) * 0.45;
    var cs = Math.cos(yaw), sn = Math.sin(yaw), camH = 148, hor = H * 0.42;
    px.fill(0);
    for (var sx = 0; sx < W; sx++) {
      var ray = (sx / W - 0.5) * 1.15, dx = cs * 1 - sn * ray, dy = sn * 1 + cs * ray;
      var yMax = H;
      for (var d = 2; d < 76; d += 1.2) {
        var mx = (cx + dx * d) & 127, my = (cy + dy * d) & 127, idx = (my << 7) + mx;
        var sy = Math.max(0, ((camH - hmap[idx]) / d * (H * 0.48) + hor) | 0);
        if (sy < yMax) {
          var fog = Math.max(0.25, 1 - d / 82), col = Math.max(16, (cmap[idx] * fog) | 0);
          for (var py = sy; py < yMax; py++) px[py * W + sx] = col;
          yMax = sy;
          if (yMax <= 0) break;
        }
      }
    }
  }

  function bumpmap(L, t, dt, W, H) {
    var st = L.state, px = L.px;
    if (!st.bump || st.bw !== W || st.bh !== H) {
      st.bw = W; st.bh = H;
      var bm = new Float32Array(W * H);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var r = Math.hypot(x - W * 0.5, y - H * 0.5) * (200 / H);
        bm[y * W + x] = Math.sin(r * 0.28) * 18 + Math.cos(x * (320 / W) * 0.14) * Math.sin(y * (200 / H) * 0.14) * 14;
      }
      st.bump = bm;
    }
    var bm2 = st.bump, lx = W * (0.5 + 0.36 * Math.cos(t * 1.2)), ly = H * (0.5 + 0.34 * Math.sin(t * 0.9));
    for (var y2 = 1; y2 < H - 1; y2++) for (var x2 = 1; x2 < W - 1; x2++) {
      var i = y2 * W + x2;
      var nx = (bm2[i - 1] - bm2[i + 1]) * 0.12, ny = (bm2[i - W] - bm2[i + W]) * 0.12;
      var dx = (lx - x2) / (W * 0.32), dy = (ly - y2) / (W * 0.32);
      var dist = Math.hypot(dx, dy) + 0.25;
      var ndotl = Math.max(0, (nx * dx + ny * dy + 0.7) / dist);
      px[i] = Math.min(255, (18 + Math.pow(ndotl, 1.8) * 195) | 0);
    }
  }

  function water(L, t, dt, W, H) {
    var st = L.state, px = L.px, rw = 80, rh = 50, RN = rw * rh;
    if (!st.wa) { st.wa = new Float32Array(RN); st.wb = new Float32Array(RN); st.drop = 0; }
    st.drop += dt;
    if (st.drop > 0.28) {
      st.drop = 0;
      var rx = 4 + ((Math.random() * (rw - 8)) | 0), ry = 4 + ((Math.random() * (rh - 8)) | 0);
      st.wa[ry * rw + rx] = 240;
    }
    var a = st.wa, b = st.wb;
    for (var y = 1; y < rh - 1; y++) for (var x = 1; x < rw - 1; x++) {
      var i = y * rw + x;
      b[i] = ((a[i - 1] + a[i + 1] + a[i - rw] + a[i + rw]) * 0.5 - b[i]) * 0.965;
    }
    st.wa = b; st.wb = a;
    for (var py = 0; py < H; py++) {
      var sy = Math.min(rh - 2, Math.max(1, ((py / H) * rh) | 0));
      for (var px2 = 0; px2 < W; px2++) {
        var sx = Math.min(rw - 2, Math.max(1, ((px2 / W) * rw) | 0)), idx = sy * rw + sx;
        var dx = b[idx + 1] - b[idx - 1], dy = b[idx + rw] - b[idx - rw];
        var tx = ((px2 + dx * 0.8) / 14) | 0, ty = ((py + dy * 0.8) / 14) | 0;
        var checker = ((tx ^ ty) & 1) ? 145 : 70;
        px[py * W + px2] = Math.max(12, Math.min(255, (checker + (dx + dy) * 1.4) | 0));
      }
    }
  }

  /* ── Era 5: 64k Procedural Worlds & Early Shaders ── */
  function julia(L, t, dt, W, H) {
    var st = L.state, px = L.px, hi = W > 200, w = hi ? W >> 1 : W, h = hi ? H >> 1 : H;
    var out = hi ? (st.half && st.half.length === w * h ? st.half : (st.half = new Uint8Array(w * h))) : px;
    var cr = 0.7885 * Math.cos(t * 0.55), ci = 0.7885 * Math.sin(t * 0.55), maxIt = 24;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var zr = (x - w * 0.5) / (h * 0.42), zi = (y - h * 0.5) / (h * 0.42), it = 0;
      while (zr * zr + zi * zi < 4 && it < maxIt) {
        var nr = zr * zr - zi * zi + cr;
        zi = 2 * zr * zi + ci;
        zr = nr;
        it++;
      }
      out[y * w + x] = it === maxIt ? 0 : ((it * 11 + t * 24) & 255) || 1;
    }
    if (hi) upscale2(px, W, H, out);
  }

  function voronoi(L, t, dt, W, H) {
    var st = L.state, px = L.px, hi = W > 200, w = hi ? W >> 1 : W, h = hi ? H >> 1 : H;
    var out = hi ? (st.half && st.half.length === w * h ? st.half : (st.half = new Uint8Array(w * h))) : px;
    var sx = [], sy = [];
    for (var k = 0; k < 12; k++) {
      sx[k] = 0.5 + 0.42 * Math.sin(t * (0.5 + k * 0.09) + k * 1.7);
      sy[k] = 0.5 + 0.42 * Math.cos(t * (0.4 + k * 0.11) + k * 2.3);
    }
    for (var y = 0; y < h; y++) {
      var ny = y / h;
      for (var x = 0; x < w; x++) {
        var nx = x / w, d1 = 9, d2 = 9;
        for (var j = 0; j < 12; j++) {
          var dx = nx - sx[j], dy = ny - sy[j], d = dx * dx + dy * dy;
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        var edge = Math.sqrt(d2) - Math.sqrt(d1);
        out[y * w + x] = Math.max(8, Math.min(255, (255 - edge * 750) | 0));
      }
    }
    if (hi) upscale2(px, W, H, out);
  }

  function warp(L, t, dt, W, H) {
    var st = L.state, px = L.px, hi = W > 200, w = hi ? W >> 1 : W, h = hi ? H >> 1 : H;
    var out = hi ? (st.half && st.half.length === w * h ? st.half : (st.half = new Uint8Array(w * h))) : px;
    function f(u, v) { return Math.sin(u * 2.1 + Math.cos(v * 2.3 + t * 0.6)) + 0.5 * Math.cos(v * 4.2 - Math.sin(u * 3.7 - t * 0.5)); }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var u = (x / w - 0.5) * 3.4, v = (y / h - 0.5) * 2.2;
      var qx = f(u + 0.1 * t, v), qy = f(u + 2.4, v - 0.12 * t);
      var val = f(u + qx * 1.15, v + qy * 1.15);
      out[y * w + x] = Math.max(12, Math.min(255, (128 + val * 85) | 0));
    }
    if (hi) upscale2(px, W, H, out);
  }

  function torus3d(L, t, dt, W, H) {
    var px = L.px, maj = 16, min = 10, R = 1.45, r = 0.58;
    var ca = Math.cos(t * 0.8), sa = Math.sin(t * 0.8), cb = Math.cos(t * 0.55), sb = Math.sin(t * 0.55);
    var grid = [];
    px.fill(0);
    for (var i = 0; i < maj; i++) {
      var u = i / maj * Math.PI * 2, cu = Math.cos(u), su = Math.sin(u);
      grid[i] = [];
      for (var j = 0; j < min; j++) {
        var v = j / min * Math.PI * 2, rad = R + r * Math.cos(v);
        var x = rad * cu, y = rad * su, z = r * Math.sin(v);
        var x1 = x * ca - z * sa, z1 = x * sa + z * ca;
        var y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb + 3.9;
        grid[i][j] = [W * 0.5 + x1 / z2 * H * 1.15, H * 0.5 + y2 / z2 * H * 1.15, Math.max(40, (255 - (z2 - 1.8) * 55) | 0)];
      }
    }
    function line(a, b) {
      var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
      var col = Math.min(255, ((a[2] + b[2]) >> 1));
      for (var s = 0; s <= steps; s++) {
        var x = (a[0] + (b[0] - a[0]) * s / steps) | 0, y = (a[1] + (b[1] - a[1]) * s / steps) | 0;
        if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = Math.max(px[y * W + x], col);
      }
    }
    for (var a = 0; a < maj; a++) for (var b2 = 0; b2 < min; b2++) {
      line(grid[a][b2], grid[(a + 1) % maj][b2]);
      line(grid[a][b2], grid[a][(b2 + 1) % min]);
    }
  }

  /* ── Era 6: Raymarching, SDFs & Modern Sizecoding ── */
  function raymarch(L, t, dt, W, H) {
    var st = L.state, px = L.px, hi = W > 200, w = hi ? W >> 1 : W, h = hi ? H >> 1 : H;
    var out = hi ? (st.half && st.half.length === w * h ? st.half : (st.half = new Uint8Array(w * h))) : px;
    var sx1 = Math.sin(t * 1.2) * 1.15, sz1 = Math.cos(t * 1.2) * 1.15;
    function map(x, y, z) {
      var dPlane = y + 1.05;
      var dS1 = Math.hypot(x - sx1, y - Math.sin(t * 1.7) * 0.35, z - sz1) - 0.65;
      var dS2 = Math.hypot(x + sx1 * 0.85, y + 0.15, z + sz1 * 0.85) - 0.55;
      var qx = Math.hypot(x, z) - 1.0, dTor = Math.hypot(qx, y - 0.15) - 0.24;
      var h2 = Math.max(0, 0.5 - Math.abs(dS1 - dS2)) / 0.5;
      var dBlob = Math.min(dS1, dS2) - h2 * h2 * 0.125;
      return Math.min(dPlane, Math.min(dBlob, dTor));
    }
    for (var y = 0; y < h; y++) {
      var v = (h * 0.5 - y) / h * 1.45;
      for (var x = 0; x < w; x++) {
        var u = (x - w * 0.5) / h * 1.45, inv = 1 / Math.hypot(u, v, 1.4);
        var rx = u * inv, ry = v * inv, rz = 1.4 * inv, td = 0, hit = false;
        for (var s = 0; s < 22; s++) {
          var d = map(rx * td, ry * td + 0.15, rz * td - 3.3);
          if (d < 0.02) { hit = true; break; }
          td += d;
          if (td > 10) break;
        }
        if (!hit) { out[y * w + x] = 10; continue; }
        var pxp = rx * td, pyp = ry * td + 0.15, pzp = rz * td - 3.3, eps = 0.02, dc = map(pxp, pyp, pzp);
        var nx = map(pxp + eps, pyp, pzp) - dc, ny = map(pxp, pyp + eps, pzp) - dc, nz = map(pxp, pyp, pzp + eps) - dc;
        var nl = Math.hypot(nx, ny, nz) || 1;
        var diff = Math.max(0.12, (nx * 0.5 + ny * 0.8 - nz * 0.3) / nl);
        var fog = Math.max(0.15, 1 - td / 10);
        out[y * w + x] = Math.min(255, (diff * fog * 245) | 0);
      }
    }
    if (hi) upscale2(px, W, H, out);
  }

  function infrepeat(L, t, dt, W, H) {
    var st = L.state, px = L.px, hi = W > 200, w = hi ? W >> 1 : W, h = hi ? H >> 1 : H;
    var out = hi ? (st.half && st.half.length === w * h ? st.half : (st.half = new Uint8Array(w * h))) : px;
    var cz = t * 2.2, cx = Math.sin(t * 0.45) * 0.7, cy = Math.cos(t * 0.35) * 0.5;
    for (var y = 0; y < h; y++) {
      var v = (h * 0.5 - y) / h * 1.5;
      for (var x = 0; x < w; x++) {
        var u = (x - w * 0.5) / h * 1.5, inv = 1 / Math.hypot(u, v, 1.1);
        var rx = u * inv, ry = v * inv, rz = 1.1 * inv, td = 0.2, steps = 0;
        for (var s = 0; s < 22; s++) {
          steps = s;
          var qx = (((cx + rx * td) % 2) + 3) % 2 - 1;
          var qy = (((cy + ry * td) % 2) + 3) % 2 - 1;
          var qz = (((cz + rz * td) % 2) + 3) % 2 - 1;
          var d = Math.min(Math.hypot(qx, qy) - 0.24, Math.hypot(qx, qz) - 0.24);
          if (d < 0.015) break;
          td += d;
          if (td > 14) break;
        }
        out[y * w + x] = td > 14 ? 8 : Math.max(14, Math.min(255, ((255 - steps * 9) * Math.max(0.2, 1 - td / 14)) | 0));
      }
    }
    if (hi) upscale2(px, W, H, out);
  }

  function bitwise(L, t, dt, W, H) {
    var px = L.px, tt = (t * 28) | 0;
    for (var y = 0; y < H; y++) {
      var dy = Math.abs(y - H * 0.5) + 4, z = ((H * 24) / dy) | 0;
      for (var x = 0; x < W; x++) {
        var u = (((x - W * 0.5) * z / H) + tt) | 0, v = (z + tt * 2) | 0;
        var sier = ((u & v) === 0) ? 110 : 0;
        px[y * W + x] = Math.min(255, (((u ^ v) & 63) * 3 + sier) * Math.min(1, dy / (H * 0.25)) | 0);
      }
    }
  }

  function reaction(L, t, dt, W, H) {
    var st = L.state, px = L.px, rw = 80, rh = 50, RN = rw * rh;
    if (!st.ru) {
      st.ru = new Float32Array(RN); st.rv = new Float32Array(RN);
      st.ru2 = new Float32Array(RN); st.rv2 = new Float32Array(RN);
      st.ru.fill(1);
      for (var sy = 19; sy < 31; sy++) for (var sx = 32; sx < 48; sx++) {
        st.ru[sy * rw + sx] = 0.5; st.rv[sy * rw + sx] = 0.25 + 0.08 * Math.sin(sx * 0.9 + sy * 1.1);
      }
    }
    var u = st.ru, v = st.rv, u2 = st.ru2, v2 = st.rv2, f = 0.037, k = 0.06, sumV = 0;
    for (var step = 0; step < 4; step++) {
      sumV = 0;
      for (var y = 0; y < rh; y++) {
        var ym = (y - 1 + rh) % rh, yp = (y + 1) % rh;
        for (var x = 0; x < rw; x++) {
          var xm = (x - 1 + rw) % rw, xp = (x + 1) % rw, i = y * rw + x;
          var cu = u[i], cv = v[i];
          var lu = u[y * rw + xm] + u[y * rw + xp] + u[ym * rw + x] + u[yp * rw + x] - 4 * cu;
          var lv = v[y * rw + xm] + v[y * rw + xp] + v[ym * rw + x] + v[yp * rw + x] - 4 * cv;
          var uvv = cu * cv * cv;
          u2[i] = Math.max(0, Math.min(1, cu + (0.21 * lu - uvv + f * (1 - cu))));
          v2[i] = Math.max(0, Math.min(1, cv + (0.105 * lv + uvv - (f + k) * cv)));
          sumV += v2[i];
        }
      }
      var tu = u; u = u2; u2 = tu;
      var tv = v; v = v2; v2 = tv;
    }
    if (sumV / RN < 0.02) {
      var rx = 12 + ((Math.random() * (rw - 24)) | 0), ry = 10 + ((Math.random() * (rh - 20)) | 0);
      for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) v[(ry + dy) * rw + rx + dx] = 0.35;
    }
    st.ru = u; st.rv = v; st.ru2 = u2; st.rv2 = v2;
    for (var py = 0; py < H; py++) {
      var gy = ((py / H) * rh) | 0;
      for (var px2 = 0; px2 < W; px2++) {
        var gx = ((px2 / W) * rw) | 0;
        px[py * W + px2] = Math.min(255, (v[gy * rw + gx] * 580) | 0);
      }
    }
  }

  var textCanvas = null, tctx = null, textImg = null, textW = 0, textH = 0;
  function drawScrollText(L, t, W, H, msg) {
    if (!textCanvas || textW !== W || textH !== H) {
      textCanvas = document.createElement('canvas');
      textCanvas.width = W; textCanvas.height = H;
      tctx = textCanvas.getContext('2d', { willReadFrequently: true });
      textImg = tctx.createImageData(W, H);
      textW = W; textH = H;
    }
    textImg.data.set(L.rgba);
    tctx.putImageData(textImg, 0, 0);
    var txt = msg || ' ', fs = Math.max(12, Math.round(H * 0.12));
    tctx.font = 'bold ' + fs + 'px "Courier New", monospace';
    tctx.textBaseline = 'middle';
    var cw = fs * 0.67, off = (t * W * 0.28) % (txt.length * cw);
    for (var k = 0; k < txt.length; k++) {
      var x0 = W - off + k * cw;
      if (x0 < -cw) x0 += txt.length * cw;
      if (x0 > W) continue;
      var y0 = H * 0.5 + Math.sin(x0 / (W * 0.095) + t * 3) * (H * 0.2);
      tctx.fillStyle = '#000';
      tctx.fillText(txt[k], x0 + 2, y0 + 2);
      tctx.fillStyle = '#fff';
      tctx.fillText(txt[k], x0, y0);
    }
    L.rgba.set(tctx.getImageData(0, 0, W, H).data);
  }

  var FX = {
    raster: { era: '8bit', label: 'Raster Bars', cardPal: 'amiga', fn: raster, info: '<strong>Raster Bars (C64 / Atari ST, ~1985):</strong> Update the background color register during every horizontal blanking interval so one palette slot paints dozens of glowing metallic stripes that weave over and under each other by z-depth.' },
    scroller: { era: '8bit', label: 'Sine Scroller', cardPal: 'amiga', text: true, fn: bars, info: '<strong>Sine Scroller &amp; Copper Bars (1987):</strong> Each letter\'s vertical position follows <code>sin(x &divide; width + time)</code> over scanline raster stripes. Edit the greeting below to make it yours.' },
    techtech: { era: '8bit', label: 'Tech-Tech Split', cardPal: 'c64', fn: techtech, info: '<strong>Tech-Tech Scanline Split (C64, 1988):</strong> The Commodore 64 hardware horizontal fine-scroll register (<code>$D016</code>) only shifts 0&ndash;7 pixels, but updating it mid-frame on every scanline bends a static bitmap like rubber.' },
    petscii: { era: '8bit', label: 'PETSCII Plasma', cardPal: 'c64', fn: petscii, info: '<strong>PETSCII Text-Mode Art (1983&ndash;present):</strong> When pixel framebuffers are too slow or too big, treat the 40&times;25 character grid as coarse pixels and pick block-dither glyphs to fake smooth gradients.' },

    kefrens: { era: '16bit', label: 'Kefrens Bars', cardPal: 'amiga', fn: kefrens, info: '<strong>Kefrens Bars (Amiga Copper, 1988):</strong> By forcing the Amiga Copper coprocessor to rewrite a horizontal line buffer mid-scanline without clearing it, thin vertical slices smear downward into woven 3D ribbons.' },
    vecballs: { era: '16bit', label: 'Vector Balls', cardPal: 'ice', fn: vecballs, info: '<strong>Vector Balls (Amiga Blitter, 1990):</strong> Instead of filling slow polygons, rotate 27 3D points, sort them back-to-front by <code>z</code>, and stamp pre-shaded sphere sprites with hardware blitting.' },
    glenz: { era: '16bit', label: 'Glenz Vectors', cardPal: 'cyber', fn: glenz, info: '<strong>Glenz Vectors (Amiga / ST, 1991):</strong> Draw all faces of a convex 3D crystal using bitplane-indexed additive fills so overlapping faces shift palette colors and look like translucent glass.' },
    stars: { era: '16bit', label: '3D Starfield', cardPal: 'ice', fn: starfield, info: '<strong>3D Perspective Starfield (1987):</strong> Each star stores <code>(x, y, z)</code>. Dividing <code>x &divide; z</code> and <code>y &divide; z</code> rushes points outward from the center as <code>z</code> shrinks—the core equation of 3D projection.' },

    plasma: { era: 'vga', label: 'Plasma', cardPal: 'rainbow', fn: plasma, info: '<strong>VGA Mode 13h Plasma (1992):</strong> For every pixel, add four sine waves—horizontal, vertical, diagonal, and radial rings—and look up the sum in a 256-color palette.' },
    tunnel: { era: 'vga', label: 'Lookup Tunnel', cardPal: 'rainbow', fn: tunnel, info: '<strong>Polar Lookup Tunnel (1993):</strong> Precompute each pixel\'s angle (<code>atan2</code>) and inverse radius (<code>1 &divide; r</code>) once into tables, then scroll <code>u XOR v</code> through them in real time with zero 3D math per frame.' },
    rotozoom: { era: 'vga', label: 'Rotozoomer', cardPal: 'amber', fn: rotozoom, info: '<strong>Fixed-Point Rotozoomer (1994):</strong> Compute two step vectors <code>(du, dv)</code> once per frame from <code>cos(a)</code> and <code>sin(a)</code>, then rotate and scale an entire texture using only integer additions.' },
    fire: { era: 'vga', label: 'Doom Fire', cardPal: 'fire', fn: fire, info: '<strong>Cellular Flame Buffer (1993):</strong> Seed the bottom row with random hot pixels, then let each cell average the four neighbors below it and cool slightly—an early procedural pixel effect famous from <em>Doom</em> and 90s demos.' },

    metaballs: { era: 'soft3d', label: 'Metaballs', cardPal: 'cyber', fn: metaballs, info: '<strong>2D Metaballs / Isosurfaces (1995):</strong> Sum <code>R&sup2; &divide; distance&sup2;</code> from five orbiting attractors and threshold the field into liquid-mercury blobs that merge smoothly as they pass.' },
    voxel: { era: 'soft3d', label: 'Voxel Landscape', cardPal: 'terrain', fn: voxel, info: '<strong>Voxel Space Terrain (1994):</strong> March rays column-by-column across a heightmap and color map, keeping a <code>yBuffer</code> horizon per screen column so distant hills never overdraw closer peaks.' },
    bumpmap: { era: 'soft3d', label: '2D Bump Map', cardPal: 'amber', fn: bumpmap, info: '<strong>2D Software Bump Mapping (1996):</strong> Approximate surface slope from neighboring height pixels <code>(h[x-1]-h[x+1], h[y-1]-h[y+1])</code> and dot with a moving spotlight vector for metallic relief without 3D geometry.' },
    water: { era: 'soft3d', label: 'Ripple Water', cardPal: 'ice', fn: water, info: '<strong>2D Heightfield Water (1996):</strong> A fast finite-difference wave grid (<code>next = avg(neighbors) - prev</code>) bends background texture lookups by wave slope to simulate refracted ripples.' },

    julia: { era: 'shaders', label: 'Julia Fractal', cardPal: 'rainbow', fn: julia, info: '<strong>Real-Time Julia Fractal (2001):</strong> Iterate <code>z = z&sup2; + c</code> for every pixel while orbiting <code>c</code> around the complex plane, turning escape counts into morphing biological fractals.' },
    voronoi: { era: 'shaders', label: 'Voronoi Caustics', cardPal: 'ice', fn: voronoi, info: '<strong>Procedural Voronoi Cells (64k Textures, 2003):</strong> Measure <code>F2 &minus; F1</code> (difference between the two closest feature points) to synthesize organic stone cracks, stained glass, and water caustics in a few lines of math.' },
    warp: { era: 'shaders', label: 'Domain Warp', cardPal: 'cyber', fn: warp, info: '<strong>fBm Domain Warping (2004):</strong> Feed procedural wave noise back into its own coordinates—<code>f(p + f(p + t))</code>—to synthesize swirling cosmic nebulae inside 64k intros with zero stored bitmaps.' },
    torus3d: { era: 'shaders', label: '3D Wireframe', cardPal: 'cyber', fn: torus3d, info: '<strong>Parametric 3D Mesh Generator (2002):</strong> Store just two radii <code>(R, r)</code> and loop over angles <code>(u, v)</code> to generate a 320-edge 3D torus on startup instead of shipping mesh files.' },

    raymarch: { era: 'modern', label: 'SDF Raymarcher', cardPal: 'cyber', fn: raymarch, info: '<strong>Sphere-Traced SDF Scene (2010+):</strong> Represent spheres, tori, and ground planes as signed distance functions blended with smooth-minimum (<code>smin</code>), stepping rays safely by the nearest surface distance.' },
    infrepeat: { era: 'modern', label: 'Infinite Space Fold', cardPal: 'amber', fn: infrepeat, info: '<strong>Modulo Domain Repetition (4k Intros):</strong> Wrapping ray coordinates with <code>mod(p, 2) &minus; 1</code> turns a single pillar SDF into an infinite glowing megastructure at almost zero byte cost.' },
    bitwise: { era: 'modern', label: '256B Bitwise Art', cardPal: 'mono', fn: bitwise, info: '<strong>256-Byte Bitwise Interference (2016+):</strong> Combine perspective floor division with Sierpinski triangles <code>(u &amp; v) === 0</code> and <code>u XOR v</code>—pure integer bit-twiddling small enough for bootsectors and tiny intros.' },
    reaction: { era: 'modern', label: 'Reaction-Diffusion', cardPal: 'rainbow', fn: reaction, info: '<strong>Gray-Scott Reaction-Diffusion:</strong> Simulate two virtual chemicals diffusing and reacting on a grid to grow self-organizing coral stripes and spots straight out of differential equations.' }
  };

  function effectBytes(name) {
    var fx = FX[name];
    return fx ? fx.fn.toString().length : 0;
  }

  function renderLayer(L, name, t, dt, paletteChoice, scrollText) {
    var fx = FX[name] || FX.plasma;
    var palKey = !paletteChoice || paletteChoice === 'auto' ? fx.cardPal : paletteChoice;
    var pal = getPalette(palKey), px = L.px, d = L.rgba, N = L.N;
    fx.fn(L, t, dt, L.W, L.H);
    for (var i = 0, j = 0; i < N; i++, j += 4) {
      var c = px[i] * 3;
      d[j] = pal[c]; d[j + 1] = pal[c + 1]; d[j + 2] = pal[c + 2]; d[j + 3] = 255;
    }
    if (fx.text) drawScrollText(L, t, L.W, L.H, scrollText);
    return d;
  }

  global.DemoEffects = {
    ERAS: ERAS,
    FX: FX,
    PALETTES: PALETTES,
    makeLayer: makeLayer,
    renderLayer: renderLayer,
    effectBytes: effectBytes
  };
})(window);
