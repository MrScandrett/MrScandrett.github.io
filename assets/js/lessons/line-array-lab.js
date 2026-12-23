/* Line Array PA lesson: the coverage lab (side-section heat map, moving wavefronts,
 * drop-off graph, A/B snapshot, 4-band measurement mic, live audition, missions)
 * and the check-your-understanding questions.
 * Physics lives in line-array-model.js (tested in tests/line-array-model.test.mjs). */
(function () {
  'use strict';
  var M = window.LineArrayModel;
  var root = document.getElementById('la-workbench');
  if (!M || !root) return;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('la-canvas');
  var SECTION_GAP = 8, STRIP_H = 84;
  var BANDS = { 63: '63 Hz', 250: '250 Hz', 1000: '1 kHz', 4000: '4 kHz' };
  var BAND_KEYS = [63, 250, 1000, 4000];
  var BAND_LABELS = ['63', '250', '1k', '4k'];

  var state = {
    venue: 'theatre', system: 'flown', boxes: 10, trim: 12, tilt: -7, curve: 'j', splay: 44,
    band: 1000, view: 'map', mission: 'sandbox',
    frontFill: false, delay: false, rays: false,
    pin: null, hoverProbe: null, pinnedProbe: null, listen: false
  };

  var view = SimKit.canvas2d(canvas, { onResize: function () { schedule(true); } });
  var built = null, aud = null, ceil = 0, fieldCache = null, waveCache = null, dropCache = null;
  var pending = 0, fullTimer = 0, phase = 0, hoverNearPA = false;

  /* ── Colour map: deep blue (quiet) → teal → green → yellow → red → white (hot) ── */
  var STOPS = [[0, [8, 12, 28]], [0.18, [22, 42, 110]], [0.36, [20, 120, 170]], [0.52, [40, 180, 120]],
    [0.68, [200, 210, 60]], [0.82, [245, 140, 40]], [0.94, [235, 60, 50]], [1, [255, 235, 225]]];
  var LUT = new Uint8ClampedArray(256 * 3);
  (function () {
    for (var i = 0; i < 256; i++) {
      var t = i / 255, j = 1;
      while (j < STOPS.length - 1 && STOPS[j][0] < t) j++;
      var a = STOPS[j - 1], b = STOPS[j], u = (t - a[0]) / (b[0] - a[0]);
      for (var k = 0; k < 3; k++) LUT[i * 3 + k] = a[1][k] + (b[1][k] - a[1][k]) * u;
    }
  })();
  var RANGE_TOP = 12, RANGE_BOT = -24; // dB relative to the loudest seat

  function venue() { return M.VENUES[state.venue]; }
  function isArray() { return state.system === 'flown' || state.system === 'ground'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function cfg() {
    return {
      system: state.system, boxes: state.boxes, trim: state.trim,
      tilt: state.tilt, curve: state.curve, splay: state.splay,
      frontFill: state.frontFill, delay: state.delay && venue().depth >= 28, venue: state.venue
    };
  }

  /* ── Geometry: world (m) → canvas (CSS px) ─────────────────────────────── */
  function layout() {
    var W = view.width, H = view.height, v = venue();
    var secH = state.view === 'drop' ? H : H - STRIP_H - SECTION_GAP;
    var x0 = -4, x1 = v.depth, y0 = 0, y1 = v.height * 1.06;
    var pad = 8;
    var s = Math.min((W - pad * 2) / (x1 - x0), (secH - pad * 2) / (y1 - y0));
    var wpx = (x1 - x0) * s, hpx = (y1 - y0) * s;
    var ox = (W - wpx) / 2, oy = pad + (secH - pad * 2 - hpx) + hpx; // floor line, bottom aligned
    return {
      W: W, H: H, secH: secH, s: s, x0: x0, x1: x1, y0: y0, y1: y1, left: ox, right: ox + wpx, top: oy - hpx, floor: oy,
      X: function (x) { return ox + (x - x0) * s; },
      Y: function (y) { return oy - (y - y0) * s; },
      wx: function (px) { return x0 + (px - ox) / s; },
      wy: function (py) { return y0 + (oy - py) / s; }
    };
  }

  /* ── Computation ───────────────────────────────────────────────────────── */
  function compute(fast) {
    var v = venue();
    built = M.build(cfg());
    aud = M.audience(built.sources, v, state.band, 60);
    ceil = M.ceilingHit(built.sources, v, state.band, aud);
    var L = layout();
    if (state.view === 'drop') {
      dropCache = M.dropOff(built, state.band);
      return;
    }
    var cols = Math.max(40, Math.round((L.right - L.left) / (fast ? 7 : 3)));
    var rows = Math.max(16, Math.round(cols * (L.y1 - L.y0) / (L.x1 - L.x0)));
    var grid = { x0: L.x0, x1: L.x1, y0: L.y0, y1: L.y1, cols: cols, rows: rows };
    if (state.view === 'map') {
      fieldCache = { grid: grid, db: M.field(built.sources, state.band, grid) };
    } else {
      var cell = (L.x1 - L.x0) / cols;
      var fShow = Math.min(state.band, M.C / (6 * cell));
      waveCache = { grid: grid, f: fShow, w: M.waveField(built.sources, fShow, state.band, grid) };
    }
  }

  function schedule(full) {
    if (pending) return;
    pending = requestAnimationFrame(function () {
      pending = 0;
      compute(!full);
      draw();
      updatePanel();
      updateAudioGains();
      if (!full) {
        clearTimeout(fullTimer);
        fullTimer = setTimeout(function () { schedule(true); }, 220);
      }
    });
  }

  /* ── Drawing ───────────────────────────────────────────────────────────── */
  var off = document.createElement('canvas');
  var offCtx = off.getContext('2d');

  function paintGrid(grid, fill) {
    if (off.width !== grid.cols || off.height !== grid.rows) { off.width = grid.cols; off.height = grid.rows; }
    var img = offCtx.createImageData(grid.cols, grid.rows);
    var d = img.data;
    for (var i = 0, n = grid.cols * grid.rows; i < n; i++) {
      var c = fill(i);
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    offCtx.putImageData(img, 0, 0);
  }

  var rgb = [0, 0, 0];
  function heat(dbRel) {
    var t = (dbRel - RANGE_BOT) / (RANGE_TOP - RANGE_BOT);
    var i = Math.max(0, Math.min(255, Math.round(t * 255))) * 3;
    rgb[0] = LUT[i]; rgb[1] = LUT[i + 1]; rgb[2] = LUT[i + 2];
    return rgb;
  }

  function draw() {
    var ctx = view.ctx, L = layout();
    ctx.clearRect(0, 0, L.W, L.H);
    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, L.W, L.H);
    if (state.view === 'drop') { drawDrop(ctx, L); return; }
    var ref = aud.stats.max;

    if (state.view === 'map' && fieldCache) {
      var db = fieldCache.db;
      paintGrid(fieldCache.grid, function (i) { return heat(db[i] - ref); });
    } else if (waveCache) {
      paintWave();
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, L.left, L.top, L.right - L.left, L.floor - L.top);
    ctx.restore();
    drawRoom(ctx, L);
    if (state.rays) drawAimRays(ctx, L);
    drawPA(ctx, L);
    drawListenSeat(ctx, L);
    drawProbe(ctx, L, ref);
    drawStrip(ctx, L, ref);
    if (state.view === 'wave' && waveCache) {
      drawWaveBadge(ctx, L);
    }
  }

  function drawWaveBadge(ctx, L) {
    var v = venue();
    var msg = waveCache.f < state.band - 1
      ? 'Waves drawn at ' + fmtHz(waveCache.f) + ' (' + BANDS[state.band] + ' waves are too small to see at this scale)'
      : 'Waves at ' + fmtHz(waveCache.f) + ', slowed down about a thousand times';
    ctx.save();
    ctx.font = '700 10.5px system-ui, sans-serif';
    var tw = ctx.measureText(msg).width + 16;
    var bx = L.left + 8;
    var by = (state.venue === 'festival' ? L.top : L.Y(v.height)) + 8;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.84)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    roundRect(ctx, bx, by, tw, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(235, 240, 248, 0.92)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, bx + 8, by + 10);
    ctx.restore();
  }

  function paintWave() {
    var w = waveCache.w, ref = aud.stats.max;
    var c = Math.cos(phase), s = Math.sin(phase);
    paintGrid(waveCache.grid, function (i) {
      var re = w.re[i], im = w.im[i];
      var mag = Math.sqrt(re * re + im * im) + 1e-9;
      var v = (re * c - im * s) / mag; // −1 … 1, the wave's phase at this instant
      var lvl = 20 * Math.log10(mag) - ref;
      var b = Math.max(0, Math.min(1, (lvl + 34) / 34));
      b = b * b;
      if (v >= 0) { rgb[0] = 12 + 243 * v * b; rgb[1] = 14 + 170 * v * b; rgb[2] = 30 + 40 * v * b; }
      else { rgb[0] = 12; rgb[1] = 14 - 2 * v * b * 80; rgb[2] = 30 - v * b * 200; }
      return rgb;
    });
  }

  function drawRoom(ctx, L) {
    var v = venue();
    ctx.save();
    // Mask everything outside the room box.
    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, L.left, L.secH);
    ctx.fillRect(L.right, 0, L.W - L.right, L.secH);
    if (state.venue !== 'festival') ctx.fillRect(L.left, 0, L.right - L.left, L.Y(v.height));
    // Ceiling or sky.
    ctx.strokeStyle = 'rgba(220,228,240,0.55)';
    ctx.lineWidth = 2;
    if (state.venue !== 'festival') {
      ctx.beginPath(); ctx.moveTo(L.left, L.Y(v.height)); ctx.lineTo(L.right, L.Y(v.height)); ctx.stroke();
      if (state.view === 'map') label(ctx, L.X(v.audStart), L.Y(v.height) - 5, 'ceiling', 'rgba(220,228,240,0.7)', 'left');
    } else {
      ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(L.left, L.Y(v.height)); ctx.lineTo(L.right, L.Y(v.height)); ctx.stroke();
      ctx.setLineDash([]);
      if (state.view === 'map') label(ctx, L.X(v.audStart), L.Y(v.height) - 5, 'sky (wasted, and it carries to the neighbours)', 'rgba(220,228,240,0.7)', 'left');
    }
    // Stage deck + performer scale figure.
    ctx.fillStyle = '#2b2116';
    ctx.fillRect(L.X(-4), L.Y(v.stageH), L.X(-0.6) - L.X(-4), L.Y(0) - L.Y(v.stageH));
    ctx.strokeStyle = 'rgba(240,180,72,0.55)'; ctx.lineWidth = 1;
    ctx.strokeRect(L.X(-4), L.Y(v.stageH), L.X(-0.6) - L.X(-4), L.Y(0) - L.Y(v.stageH));
    if ((L.X(-0.6) - L.X(-4)) > 36) {
      label(ctx, L.X(-3.1), L.Y(v.stageH * 0.35) + 3, 'STAGE', 'rgba(240,180,72,0.55)', 'center', 8);
    }
    drawPerformer(ctx, L, v);

    // Raked floor.
    ctx.fillStyle = '#151b26';
    ctx.beginPath();
    ctx.moveTo(L.X(v.audStart - 1), L.floor);
    for (var x = v.audStart - 1; x <= v.depth; x += 0.5) ctx.lineTo(L.X(x), L.Y(Math.max(0, v.ear(x) - (v.crowd === 'seated' ? 1.15 : 1.65))));
    ctx.lineTo(L.right, L.floor);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0c1018';
    ctx.fillRect(L.left, L.floor, L.right - L.left, 2);

    // Distance ruler ticks along the floor.
    var tickStep = v.depth >= 60 ? 10 : 5;
    ctx.strokeStyle = 'rgba(220,228,240,0.35)';
    ctx.lineWidth = 1;
    for (var m = tickStep; m <= v.depth - 2; m += tickStep) {
      var tx = L.X(m);
      ctx.beginPath(); ctx.moveTo(tx, L.floor); ctx.lineTo(tx, L.floor + 4); ctx.stroke();
      label(ctx, tx, L.floor - 3, m + 'm', 'rgba(200,210,225,0.5)', 'center', 8.5);
    }

    // Audience heads.
    var step = Math.max(0.8, 7 / L.s);
    ctx.fillStyle = 'rgba(235,225,205,0.85)';
    for (var a = v.audStart; a <= v.audEnd + 1e-6; a += step) {
      var ey = v.ear(a);
      var hr = Math.max(1.6, Math.min(4, 0.12 * L.s));
      ctx.beginPath(); ctx.arc(L.X(a), L.Y(ey + 0.08), hr, 0, Math.PI * 2); ctx.fill();
    }
    // Ear line.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    for (var e = v.audStart; e <= v.audEnd; e += 0.5) {
      if (e === v.audStart) ctx.moveTo(L.X(e), L.Y(v.ear(e))); else ctx.lineTo(L.X(e), L.Y(v.ear(e)));
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  function drawPerformer(ctx, L, v) {
    var px = L.X(-2.2);
    var footY = L.Y(v.stageH);
    var headY = L.Y(v.stageH + 1.65);
    var hPx = footY - headY;
    if (hPx < 6) return;
    ctx.save();
    ctx.fillStyle = 'rgba(235, 225, 205, 0.36)';
    ctx.strokeStyle = 'rgba(235, 225, 205, 0.36)';
    ctx.lineWidth = Math.max(1.2, hPx * 0.08);
    var hr = Math.max(1.6, hPx * 0.1);
    ctx.beginPath(); ctx.arc(px, headY + hr, hr, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px, headY + hr * 2); ctx.lineTo(px, footY); ctx.stroke();
    ctx.restore();
  }

  function poly(ctx, pts) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
  }

  function rayEnd(ox, oy, aim, v) {
    var dx = Math.cos(aim), dy = Math.sin(aim);
    var tMax = v.depth + 2;
    if (dx > 1e-4) tMax = Math.min(tMax, (v.depth - ox) / dx);
    else if (dx < -1e-4) tMax = Math.min(tMax, (-4 - ox) / dx);
    if (dy > 1e-4) tMax = Math.min(tMax, (v.height - oy) / dy);
    else if (dy < -1e-4) tMax = Math.min(tMax, -oy / dy);
    // Stop on the audience ear/floor line if it hits sooner.
    for (var step = 0.5; step <= tMax; step += 0.5) {
      var rx = ox + dx * step, ry = oy + dy * step;
      if (rx >= v.audStart - 0.5 && ry <= v.ear(Math.min(v.audEnd, Math.max(v.audStart, rx))) - 0.1) {
        return [rx, ry];
      }
    }
    return [ox + dx * Math.max(0, tMax), oy + dy * Math.max(0, tMax)];
  }

  function drawAimRays(ctx, L) {
    var v = venue();
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.3;
    var mainCabs = built.cabinets.filter(function (c) { return c.kind === 'box' || c.kind === 'point'; });
    mainCabs.forEach(function (b, idx) {
      var ox = b.fx + Math.sin(b.aim) * b.h / 2;
      var oy = b.fy - Math.cos(b.aim) * b.h / 2;
      var end = rayEnd(ox, oy, b.aim, v);
      var frac = mainCabs.length > 1 ? idx / (mainCabs.length - 1) : 0;
      ctx.strokeStyle = frac < 0.34 ? 'rgba(89, 200, 216, 0.72)' : frac < 0.68 ? 'rgba(102, 210, 138, 0.72)' : 'rgba(255, 141, 107, 0.75)';
      ctx.beginPath(); ctx.moveTo(L.X(ox), L.Y(oy)); ctx.lineTo(L.X(end[0]), L.Y(end[1])); ctx.stroke();
    });
    if (state.system === 'column') {
      var col = built.cabinets.find(function (c) { return c.kind === 'column'; });
      if (col) {
        var cy = (col.y0 + col.y1) / 2;
        var endC = rayEnd(col.x, cy, col.aim, v);
        ctx.strokeStyle = 'rgba(89, 200, 216, 0.72)';
        ctx.beginPath(); ctx.moveTo(L.X(col.x), L.Y(cy)); ctx.lineTo(L.X(endC[0]), L.Y(endC[1])); ctx.stroke();
      }
    }
    built.cabinets.filter(function (c) { return c.kind === 'fill' || c.kind === 'delay'; }).forEach(function (b) {
      var ox = b.fx + Math.sin(b.aim) * b.h / 2;
      var oy = b.fy - Math.cos(b.aim) * b.h / 2;
      var end = rayEnd(ox, oy, b.aim, v);
      ctx.strokeStyle = b.kind === 'fill' ? 'rgba(255, 180, 90, 0.65)' : 'rgba(89, 200, 216, 0.65)';
      ctx.beginPath(); ctx.moveTo(L.X(ox), L.Y(oy)); ctx.lineTo(L.X(end[0]), L.Y(end[1])); ctx.stroke();
    });
    ctx.restore();
  }

  function aimHandlePos(L) {
    if (state.system === 'column' || state.view === 'drop') return null;
    var first = built.cabinets.find(function (c) { return c.kind === 'box' || c.kind === 'point'; });
    if (!first) return null;
    var ox = first.fx + Math.sin(first.aim) * first.h / 2;
    var oy = first.fy - Math.cos(first.aim) * first.h / 2;
    var distM = Math.max(1.2, 24 / L.s);
    return { ox: ox, oy: oy, x: ox + Math.cos(first.aim) * distM, y: oy + Math.sin(first.aim) * distM };
  }

  function drawPA(ctx, L) {
    var v = venue();
    var subActive = state.band === 63;
    var topActive = state.band !== 63 || state.system === 'point';
    var topCol = topActive ? '#f0b448' : '#647082';
    var subCol = subActive ? '#f0b448' : '#4b5563';
    ctx.save();
    ctx.lineWidth = 1;
    built.subs.forEach(function (s) {
      var sx = L.X(s.x - s.w), sy = L.Y(s.h), sw = s.w * L.s, sh = s.h * L.s;
      ctx.fillStyle = '#1d222b';
      ctx.strokeStyle = subActive ? 'rgba(240,180,72,0.85)' : 'rgba(255,255,255,0.45)';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.strokeStyle = subCol; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx + sw, sy + 2); ctx.lineTo(sx + sw, sy + sh - 2); ctx.stroke();
      ctx.lineWidth = 1;
    });
    var boxes = built.cabinets.filter(function (c) { return c.kind === 'box' || c.kind === 'point'; });
    if (state.system === 'flown' && boxes.length) {
      // Bumper and motor chain to the roof.
      var t = boxes[0];
      var bx0 = t.fx - Math.cos(t.aim) * t.d - 0.1, bx1 = t.fx + 0.1;
      ctx.strokeStyle = 'rgba(200,205,215,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L.X(bx0), L.Y(t.fy + 0.08)); ctx.lineTo(L.X(bx1), L.Y(t.fy + 0.08)); ctx.stroke();
      ctx.setLineDash([2, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(L.X(bx0 + 0.1), L.Y(t.fy + 0.08)); ctx.lineTo(L.X(bx0 + 0.1), L.Y(v.height));
      ctx.moveTo(L.X(bx1 - 0.15), L.Y(t.fy + 0.08)); ctx.lineTo(L.X(bx1 - 0.15), L.Y(v.height)); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.system === 'point' && boxes.length) {
      var p = boxes[0];
      ctx.strokeStyle = 'rgba(200,205,215,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L.X(p.fx - p.d / 2), L.Y(p.fy - p.h)); ctx.lineTo(L.X(p.fx - p.d / 2), L.Y(0)); ctx.stroke();
    }
    boxes.forEach(function (b, i) {
      drawCabinet(ctx, L, b, state.system === 'point' ? 0 : 0.18, topCol);
      if (i < built.splays.length && b.h * L.s >= 9 && isArray()) {
        label(ctx, L.X(b.fx + Math.sin(b.aim) * b.h) + 5, L.Y(b.fy - Math.cos(b.aim) * b.h) + 3, built.splays[i] + '°', 'rgba(255,224,160,0.95)', 'left', 9);
      }
    });
    // Front fill on stage lip.
    built.cabinets.filter(function (c) { return c.kind === 'fill'; }).forEach(function (b) {
      drawCabinet(ctx, L, b, 0, topCol);
      label(ctx, L.X(b.fx) + 4, L.Y(b.fy) - 3, 'FF', 'rgba(255,224,160,0.92)', 'left', 8.5);
    });
    // Delay tower boxes + support pole/rigging + ms badge.
    var delayCabs = built.cabinets.filter(function (c) { return c.kind === 'delay'; });
    if (delayCabs.length && built.delayInfo) {
      var dTop = delayCabs[0], dBot = delayCabs[delayCabs.length - 1];
      var px = L.X(dTop.fx - dTop.d * 0.5);
      ctx.strokeStyle = 'rgba(180,195,210,0.65)'; ctx.lineWidth = 1.6;
      if (state.venue === 'festival') {
        var groundY = L.Y(Math.max(0, v.ear(built.delayInfo.x) - 1.65));
        ctx.beginPath(); ctx.moveTo(px, L.Y(dBot.fy - dBot.h)); ctx.lineTo(px, groundY); ctx.stroke();
      } else {
        ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.moveTo(px, L.Y(dTop.fy)); ctx.lineTo(px, L.Y(v.height)); ctx.stroke();
        ctx.setLineDash([]);
      }
      delayCabs.forEach(function (b) { drawCabinet(ctx, L, b, 0.15, topCol); });
      label(ctx, L.X(dTop.fx) + 5, L.Y(dTop.fy) - 2, 'delay ' + Math.round(built.delayInfo.ms) + ' ms', '#8fe3ee', 'left', 9);
    }

    built.cabinets.filter(function (c) { return c.kind === 'column'; }).forEach(function (c) {
      var x = L.X(c.x), w = Math.max(4, c.w * L.s);
      ctx.strokeStyle = 'rgba(200,205,215,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - w / 2, L.Y(c.pole[0])); ctx.lineTo(x - w / 2, L.Y(c.pole[1])); ctx.stroke();
      ctx.save();
      ctx.translate(x - w / 2, L.Y(c.y0));
      ctx.rotate(-c.aim);
      var h = (c.y1 - c.y0) * L.s;
      ctx.fillStyle = '#1b2029'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
      ctx.fillRect(-w / 2, -h, w, h); ctx.strokeRect(-w / 2, -h, w, h);
      ctx.fillStyle = topCol;
      var dots = Math.round((c.y1 - c.y0) / 0.07);
      for (var k = 0; k < dots; k++) {
        if (h / dots < 2.5 && k % 2) continue;
        ctx.fillRect(w / 2 - 2, -h + (k + 0.25) * h / dots, 2, Math.max(1, h / dots * 0.5));
      }
      ctx.restore();
    });

    // Aim drag handle for top box tilt / point-source tilt when hovering near PA or dragging.
    var handle = aimHandlePos(L);
    if (handle && (hoverNearPA || drag)) {
      ctx.strokeStyle = 'rgba(240,180,72,0.7)'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(L.X(handle.ox), L.Y(handle.oy)); ctx.lineTo(L.X(handle.x), L.Y(handle.y)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f0b448'; ctx.strokeStyle = '#060a12'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(L.X(handle.x), L.Y(handle.y), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawCabinet(ctx, L, b, nb, grilleColor) {
    var ca = Math.cos(b.aim), sa = Math.sin(b.aim);
    var ft = [b.fx, b.fy], fb = [b.fx + sa * b.h, b.fy - ca * b.h];
    var bt = [ft[0] - ca * b.d, ft[1] - sa * b.d], bb = [fb[0] - ca * b.d, fb[1] - sa * b.d];
    if (nb) {
      bt = [bt[0] + sa * b.h * nb * 0.5, bt[1] - ca * b.h * nb * 0.5];
      bb = [bb[0] - sa * b.h * nb * 0.5, bb[1] + ca * b.h * nb * 0.5];
    }
    ctx.fillStyle = '#1b2029'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    poly(ctx, [ft, fb, bb, bt].map(function (q) { return [L.X(q[0]), L.Y(q[1])]; }));
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = grilleColor; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L.X(ft[0]), L.Y(ft[1])); ctx.lineTo(L.X(fb[0]), L.Y(fb[1])); ctx.stroke();
  }

  function activeProbe() {
    if (drag) return null;
    if (state.hoverProbe) return { p: state.hoverProbe, pinned: false };
    if (state.pinnedProbe) return { p: state.pinnedProbe, pinned: true };
    return null;
  }

  function drawListenSeat(ctx, L) {
    if (!state.listen) return;
    var pt = listenPoint();
    var px = L.X(pt.x), py = L.Y(pt.y);
    ctx.save();
    ctx.strokeStyle = '#59c8d8'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.stroke();
    label(ctx, px, py - 12, 'Listening', '#8fe3ee', 'center', 9);
    ctx.restore();
  }

  function drawProbe(ctx, L, ref) {
    var ap = activeProbe();
    if (!ap) return;
    var p = ap.p;
    var bands = M.splBandsAt(built.sources, p.x, p.y);
    var db = bands[state.band];
    var px = L.X(p.x), py = L.Y(p.y);
    ctx.save();
    ctx.strokeStyle = ap.pinned ? '#59c8d8' : '#fff';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.stroke();
    if (ap.pinned) {
      ctx.fillStyle = '#59c8d8';
      ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill();
    }

    var text = (ap.pinned ? 'MIC · ' : '') + Math.round(db) + ' dB (' + fmtSigned(db - ref) + ') · ' + p.x.toFixed(1) + ' m, ' + p.y.toFixed(1) + ' m';
    ctx.font = '700 10.5px system-ui, sans-serif';
    var cardW = Math.max(150, ctx.measureText(text).width + 14);
    var cardH = 48;
    var tx = Math.min(L.W - cardW - 4, Math.max(4, px + 10));
    var ty = Math.max(4, py - cardH - 8);
    ctx.fillStyle = 'rgba(6,10,18,0.92)';
    ctx.strokeStyle = ap.pinned ? 'rgba(89,200,216,0.65)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    roundRect(ctx, tx, ty, cardW, cardH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(text, tx + 7, ty + 5);

    // 4-band mini RTA bar chart normalized against this seat's peak band.
    var peakBand = Math.max(bands[63], bands[250], bands[1000], bands[4000], 80);
    var barAreaW = cardW - 14;
    var slotW = barAreaW / 4;
    var barMaxH = 15;
    var baseLineY = ty + 37;
    for (var i = 0; i < 4; i++) {
      var k = BAND_KEYS[i];
      var frac = clamp((bands[k] - (peakBand - 24)) / 24, 0.08, 1);
      var bh = frac * barMaxH;
      var bx = tx + 7 + i * slotW + 2;
      var bw = slotW - 6;
      ctx.fillStyle = k === state.band ? '#f0b448' : 'rgba(130, 195, 220, 0.6)';
      ctx.fillRect(bx, baseLineY - bh, bw, bh);
      ctx.fillStyle = k === state.band ? '#ffe0a0' : 'rgba(200,210,225,0.75)';
      ctx.font = '700 8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(BAND_LABELS[i], bx + bw / 2, baseLineY + 1);
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* Level along the audience, front to back, lined up under the section. */
  function drawStrip(ctx, L, ref) {
    var v = venue();
    var top = L.secH + SECTION_GAP, bot = L.H - 16;
    var lo = ref - 24, hi = ref + 5.5;
    var Y = function (db) { return bot - (Math.max(lo, Math.min(hi, db)) - lo) / (hi - lo) * (bot - top); };
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(L.left, top, L.right - L.left, bot - top);
    // "Even" band: within 6 dB of the loudest seat.
    ctx.fillStyle = 'rgba(102,210,138,0.12)';
    ctx.fillRect(L.X(v.audStart), Y(ref), L.X(v.audEnd) - L.X(v.audStart), Y(ref - 6) - Y(ref));
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    [0, -6, -12, -18, -24].forEach(function (d) {
      ctx.beginPath(); ctx.moveTo(L.left, Y(ref + d)); ctx.lineTo(L.right, Y(ref + d)); ctx.stroke();
      label(ctx, L.left + 3, Y(ref + d) - 2, (d ? d : '0') + ' dB', 'rgba(200,210,225,0.6)', 'left', 9);
    });
    // Near-field limit marker inside audience strip.
    if (state.system !== 'point' && state.band >= 250) {
      var nf = M.nearField(built.lineHeight, state.band);
      if (nf >= v.audStart && nf <= v.audEnd) {
        var nfx = L.X(nf);
        ctx.strokeStyle = 'rgba(89, 200, 216, 0.6)';
        ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.moveTo(nfx, top); ctx.lineTo(nfx, bot); ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, nfx + 3, top + 10, 'NF ' + Math.round(nf) + ' m', '#8fe3ee', 'left', 8.5);
      }
    }
    // Inverse-square reference from the front row.
    var c = built.centre, x0 = aud.x[0];
    var r0 = Math.hypot(x0, v.ear(x0) - c);
    ctx.strokeStyle = 'rgba(255,118,108,0.75)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
    ctx.beginPath();
    aud.x.forEach(function (x, i) {
      var r = Math.hypot(x, v.ear(x) - c);
      var db = aud.db[0] - 20 * Math.log10(r / r0);
      if (i) ctx.lineTo(L.X(x), Y(db)); else ctx.moveTo(L.X(x), Y(db));
    });
    ctx.stroke(); ctx.setLineDash([]);

    // Pinned A/B curve (if pinned for this venue).
    if (state.pin && state.pin.venue === state.venue) {
      ctx.strokeStyle = '#59c8d8'; ctx.setLineDash([5, 3]); ctx.lineWidth = 2;
      ctx.beginPath();
      state.pin.x.forEach(function (x, i) {
        if (i) ctx.lineTo(L.X(x), Y(state.pin.db[i]));
        else ctx.moveTo(L.X(x), Y(state.pin.db[i]));
      });
      ctx.stroke(); ctx.setLineDash([]);
    }

    // This PA.
    ctx.strokeStyle = '#f0b448'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    aud.x.forEach(function (x, i) { if (i) ctx.lineTo(L.X(x), Y(aud.db[i])); else ctx.moveTo(L.X(x), Y(aud.db[i])); });
    ctx.stroke();
    var narrow = L.W < 560;
    label(ctx, L.right - 4, top + 10, (narrow ? 'Audience ears · ' : 'Level at the audience’s ears · ') + BANDS[state.band], 'rgba(240,230,210,0.9)', 'right', 9.5);
    var legendText = state.pin && state.pin.venue === state.venue
      ? 'cyan: pinned (' + state.pin.label + ')   red: −6 dB/doubling   green: within 6 dB'
      : narrow ? 'red: one box · green: within 6 dB' : 'red dashes: one box (−6 dB per doubling)   green: within 6 dB';
    label(ctx, L.right - 4, bot + 12, legendText, 'rgba(200,210,225,0.72)', 'right', 9);
    if (!narrow) label(ctx, L.X(v.audStart), bot + 12, 'front row', 'rgba(200,210,225,0.7)', 'left', 9);
    ctx.restore();
  }

  function drawDrop(ctx, L) {
    var d = dropCache; if (!d) return;
    var padL = 46, padR = 20, padT = 46, padB = 44;
    var x0 = padL, x1 = L.W - padR, y0 = padT, y1 = L.H - padB;
    var X = function (r) { return x0 + Math.log2(r) / 7 * (x1 - x0); };
    var lo = -42, hi = 6;
    var Y = function (db) { return y1 - (Math.max(lo, Math.min(hi, db)) - lo) / (hi - lo) * (y1 - y0); };
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1;
    for (var k = 0; k <= 7; k++) {
      var r = Math.pow(2, k);
      ctx.beginPath(); ctx.moveTo(X(r), y0); ctx.lineTo(X(r), y1); ctx.stroke();
      label(ctx, X(r), y1 + 14, r + ' m', 'rgba(210,218,230,0.8)', 'center', 10);
    }
    for (var db = hi; db >= lo; db -= 6) {
      ctx.beginPath(); ctx.moveTo(x0, Y(db)); ctx.lineTo(x1, Y(db)); ctx.stroke();
      label(ctx, x0 - 5, Y(db) + 3, db + ' dB', 'rgba(210,218,230,0.7)', 'right', 9);
    }
    label(ctx, (x0 + x1) / 2, L.H - 10, 'Distance from the speaker (each grid line is double the one before)', 'rgba(210,218,230,0.8)', 'center', 10);
    // Ideal slopes from 0 dB at 2 m.
    [[6, 'rgba(255,118,108,0.55)'], [3, 'rgba(240,180,72,0.55)']].forEach(function (pair) {
      ctx.strokeStyle = pair[1]; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(1), Y(pair[0])); ctx.lineTo(X(128), Y(-pair[0] * 6)); ctx.stroke();
    });
    ctx.setLineDash([]);
    // Near-field limit.
    if (state.system !== 'point' && d.nearField > 1 && d.nearField < 128) {
      ctx.strokeStyle = 'rgba(89,200,216,0.8)'; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(X(d.nearField), y0); ctx.lineTo(X(d.nearField), y1); ctx.stroke(); ctx.setLineDash([]);
      var nfRight = X(d.nearField) > (x0 + x1) / 2;
      label(ctx, X(d.nearField) + (nfRight ? -4 : 4), y0 + 12, 'near field ends ≈ ' + Math.round(d.nearField) + ' m', '#8fe3ee', nfRight ? 'right' : 'left', 10);
    } else if (state.system !== 'point' && d.nearField >= 128) {
      label(ctx, x1 - 4, y0 + 12, 'near field reaches past 128 m', '#8fe3ee', 'right', 10);
    }
    function curve(arr, col, w) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath();
      d.d.forEach(function (r, i) { if (i) ctx.lineTo(X(r), Y(arr[i])); else ctx.moveTo(X(r), Y(arr[i])); });
      ctx.stroke();
    }
    curve(d.one, '#ff766c', 2);
    if (state.system !== 'point') curve(d.array, '#f0b448', 3);
    // Loss per doubling for the whole line.
    if (state.system !== 'point') {
      d.perDoubling.forEach(function (p) {
        var mx = (X(p.from) + X(p.to)) / 2;
        label(ctx, mx, y1 - 8, '−' + p.loss.toFixed(1), '#ffd98a', 'center', 10);
      });
    }
    label(ctx, x0 + 6, y0 - 27, state.system === 'point'
      ? 'One box · ' + BANDS[state.band] + ' (falls 6 dB per doubling)'
      : 'Straightened ' + built.lineHeight.toFixed(1) + ' m line vs one ' + (state.system === 'column' ? 'driver' : 'box') + ' · ' + BANDS[state.band],
    'rgba(240,230,210,0.95)', 'left', 11);
    label(ctx, x0 + 6, y0 - 11, 'Guides: −6 dB (red) and −3 dB (amber) per doubling · Bottom: line loss per doubling', 'rgba(210,218,230,0.75)', 'left', 9.5);
    ctx.restore();
  }

  function label(ctx, x, y, text, color, align, size) {
    ctx.save();
    ctx.font = '700 ' + (size || 11) + 'px system-ui, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,18,0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function fmtHz(f) { return f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 0 : 1).replace(/\.0$/, '') + ' kHz' : Math.round(f) + ' Hz'; }
  function fmtSigned(v) { return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' dB'; }

  /* ── Wavefront animation (runs only in that view, and only while on screen) ── */
  var loop = SimKit.loop(function (dt) {
    if (state.view !== 'wave' || !waveCache) return;
    phase -= dt * Math.PI * 2 / 1.4;
    draw();
  }, { el: canvas });

  /* ── Web Audio Live Audition (procedural 4-band mix, silent until clicked) ── */
  var audio = null;
  function listenPoint() {
    var v = venue();
    if (state.hoverProbe) return state.hoverProbe;
    if (state.pinnedProbe) return state.pinnedProbe;
    var bx = v.audEnd - 1;
    return { x: bx, y: v.ear(bx) };
  }

  function ensureAudio() {
    if (audio) return audio;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    var ctx = new Ctx();
    var master = ctx.createGain();
    master.gain.value = 0;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    comp.connect(master);
    master.connect(ctx.destination);

    // Band gains (63, 250, 1k, 4k)
    var gains = {};
    BAND_KEYS.forEach(function (k) {
      var g = ctx.createGain();
      g.gain.value = 0.25;
      g.connect(comp);
      gains[k] = g;
    });

    // Shared pink-ish noise buffer (2 s loop)
    var bufLen = ctx.sampleRate * 2;
    var noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    var ch = noiseBuf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < bufLen; i++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      ch[i] = (b0 + b1 + b2 + w * 0.18) * 0.6;
    }

    // 63 Hz band: warm sub drone + soft 80 BPM kick pulse
    var subOsc = ctx.createOscillator();
    subOsc.type = 'sine'; subOsc.frequency.value = 63;
    var subDroneG = ctx.createGain(); subDroneG.gain.value = 0.55;
    subOsc.connect(subDroneG); subDroneG.connect(gains[63]);
    subOsc.start();

    // 250 Hz band: warm chord triad
    [220, 277.18].forEach(function (freq) {
      var o = ctx.createOscillator();
      o.type = 'triangle'; o.frequency.value = freq;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
      var og = ctx.createGain(); og.gain.value = 0.28;
      o.connect(lp); lp.connect(og); og.connect(gains[250]);
      o.start();
    });

    // 1 kHz band: vocal-range bandpass pink noise + subtle formant tone
    var midNoise = ctx.createBufferSource();
    midNoise.buffer = noiseBuf; midNoise.loop = true;
    var midBp = ctx.createBiquadFilter(); midBp.type = 'bandpass'; midBp.frequency.value = 1000; midBp.Q.value = 1.2;
    var midG = ctx.createGain(); midG.gain.value = 0.45;
    midNoise.connect(midBp); midBp.connect(midG); midG.connect(gains[1000]);
    midNoise.start();

    var formOsc = ctx.createOscillator();
    formOsc.type = 'sine'; formOsc.frequency.value = 987;
    var formG = ctx.createGain(); formG.gain.value = 0.08;
    formOsc.connect(formG); formG.connect(gains[1000]);
    formOsc.start();

    // 4 kHz band: crisp high-hat/clarity air band
    var hiNoise = ctx.createBufferSource();
    hiNoise.buffer = noiseBuf; hiNoise.loop = true;
    var hiHp = ctx.createBiquadFilter(); hiHp.type = 'highpass'; hiHp.frequency.value = 3400;
    var hiG = ctx.createGain(); hiG.gain.value = 0.32;
    hiNoise.connect(hiHp); hiHp.connect(hiG); hiG.connect(gains[4000]);
    hiNoise.start();

    // Gentle 80 BPM pulse timer modulating the kick & hi shimmer
    var step = 0;
    var pulseTimer = setInterval(function () {
      if (!audio || !state.listen || ctx.state !== 'running') return;
      var now = ctx.currentTime;
      if (step % 2 === 0) {
        subOsc.frequency.setValueAtTime(92, now);
        subOsc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
        subDroneG.gain.setValueAtTime(0.85, now);
        subDroneG.gain.setTargetAtTime(0.32, now + 0.08, 0.12);
      }
      hiG.gain.setValueAtTime(0.45, now);
      hiG.gain.setTargetAtTime(0.18, now + 0.04, 0.06);
      step++;
    }, 375);

    audio = { ctx: ctx, master: master, gains: gains, pulseTimer: pulseTimer };
    return audio;
  }

  function updateAudioGains() {
    if (!audio) return;
    var now = audio.ctx.currentTime;
    if (!state.listen || document.hidden || !built) {
      audio.master.gain.setTargetAtTime(0, now, 0.04);
      return;
    }
    var pt = listenPoint();
    var bands = M.splBandsAt(built.sources, pt.x, pt.y);
    BAND_KEYS.forEach(function (k) {
      var lin = clamp(Math.pow(10, (bands[k] - 115) / 20), 0.002, 1.4);
      audio.gains[k].gain.setTargetAtTime(lin, now, 0.06);
    });
    audio.master.gain.setTargetAtTime(0.22, now, 0.05);
  }

  function toggleListen() {
    if (!state.listen) {
      var a = ensureAudio();
      if (!a) return;
      state.listen = true;
      if (a.ctx.state === 'suspended') a.ctx.resume();
    } else {
      state.listen = false;
    }
    $('la-listen').setAttribute('aria-pressed', String(state.listen));
    $('la-listen').textContent = state.listen ? 'Mute' : 'Listen';
    updateAudioGains();
    draw();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state.listen) {
      state.listen = false;
      $('la-listen').setAttribute('aria-pressed', 'false');
      $('la-listen').textContent = 'Listen';
      updateAudioGains();
    }
  });

  /* ── Panel ─────────────────────────────────────────────────────────────── */
  function setStat(id, text, cls) {
    var box = $(id);
    box.querySelector('strong').textContent = text;
    box.classList.remove('is-good', 'is-warn', 'is-bad');
    if (cls) box.classList.add(cls);
  }

  function updatePanel() {
    var st = aud.stats, v = venue();
    setStat('la-stat-front', Math.round(st.front) + ' dB');
    setStat('la-stat-back', Math.round(st.back) + ' dB');
    setStat('la-stat-spread', st.spread.toFixed(1) + ' dB', st.spread <= 6 ? 'is-good' : st.spread <= 10 ? 'is-warn' : 'is-bad');
    setStat('la-stat-ceil', fmtSigned(ceil), ceil <= -8 ? 'is-good' : ceil <= -4 ? 'is-warn' : 'is-bad');
    $('la-stat-ceil').querySelector('span').textContent = state.venue === 'festival' ? 'Sky hit' : 'Ceiling hit';

    var sp = built.splays;
    var extras = [];
    if (built.hasFrontFill) extras.push('Front fill');
    if (built.delayInfo) extras.push('Delay ' + Math.round(built.delayInfo.ms) + ' ms');
    var extraTxt = extras.length ? ' · ' + extras.join(' · ') : '';
    $('la-rig').innerHTML = isArray()
      ? '<b>Splays, top → bottom:</b> ' + sp.map(function (a) { return a + '°'; }).join(' · ') + ' · <b>Line</b> ' + built.lineHeight.toFixed(1) + ' m · <b>Weight</b> ≈ ' + built.weight + ' kg' + extraTxt
      : '<b>Line height</b> ' + built.lineHeight.toFixed(2) + ' m · <b>Weight</b> ≈ ' + built.weight + ' kg' + extraTxt + ' · ' + M.SYSTEMS[state.system].note;

    var msg = [], tone = 'good';
    if (state.band === 63) {
      msg.push('At 63 Hz the sound comes from the subwoofers, and a single sub spreads in every direction: line-array tricks need much taller lines at this wavelength (5.4 m). Big shows steer bass with sub arrays instead.');
      tone = 'warn';
    } else if (st.spread <= 6 && ceil <= -6) {
      msg.push('Even coverage: every seat is within ' + st.spread.toFixed(1) + ' dB of the loudest one, and the ' + (state.venue === 'festival' ? 'sky' : 'ceiling') + ' is getting little sound.');
    } else {
      if (st.frontBack > 6) {
        tone = st.spread > 10 ? 'bad' : 'warn';
        if (state.system === 'point') msg.push('The back is ' + st.frontBack.toFixed(0) + ' dB quieter than the front. That is the inverse-square law: one box loses 6 dB each time the distance doubles, and aiming it can’t fix that.');
        else if (state.system === 'column') msg.push('The back is ' + st.frontBack.toFixed(0) + ' dB quieter than the front. A taller column stays a line farther out: add a segment, or tilt it so its beam lands on the back rows.');
        else msg.push('The back is ' + st.frontBack.toFixed(0) + ' dB quieter than the front. Keep the top boxes nearly straight and aimed at the back rows so more of them couple for the long throw (smaller splays at the top, a J curve).');
      } else if (st.frontBack < -4) {
        tone = 'warn';
        msg.push('The front rows are ' + (-st.frontBack).toFixed(0) + ' dB quieter than the back. The bottom of the hang needs more splay to curl down onto them (a stronger J), or add a stage-lip Front fill.');
      } else if (st.spread > 6) {
        tone = st.spread > 10 ? 'bad' : 'warn';
        msg.push('Front and back match, but somewhere in the middle there is a ' + st.spread.toFixed(0) + ' dB dip or hot spot. Look at the strip under the drawing and adjust the splays aimed at that zone.');
      }
      if (ceil > -6) {
        tone = tone === 'good' ? 'warn' : tone;
        msg.push(state.venue === 'festival' ? 'A lot of sound is going over the crowd into the sky: aim down.' : 'The ceiling is getting nearly as much sound as the audience. Indoors that comes back as a muddy wash of reflections: aim down.');
      }
    }
    if (state.system === 'flown' && v.height < 6) msg.push('This room is too low to fly a large array; it is here so you can compare.');

    // Mission.
    var pills = $('la-mission-pills');
    if (state.mission !== 'sandbox') {
      var r = M.checkMission(state.mission, cfg());
      pills.hidden = false;
      pills.innerHTML = r.checks.map(function (c) {
        return '<span class="la-pill ' + (c.pass ? 'pass' : 'fail') + '">' + (c.pass ? '✓ ' : '✗ ') + c.label + '</span>';
      }).join('') + (r.pass ? '<span class="la-pill pass is-win">Gig ready ★</span>' : '');
      msg.unshift('<b>' + r.mission.label + '.</b> ' + r.mission.brief + ' Checked at 1 kHz and 4 kHz, where the voice lives.');
      if (r.pass) tone = 'good';
    } else {
      pills.hidden = true; pills.innerHTML = '';
    }
    var out = $('la-readout');
    out.className = 'te-readout ' + tone;
    out.innerHTML = msg.join(' ');
  }

  /* ── Controls ──────────────────────────────────────────────────────────── */
  var inputs = {
    venue: $('la-venue'), mission: $('la-mission'), boxes: $('la-boxes'), trim: $('la-trim'),
    tilt: $('la-tilt'), splay: $('la-splay')
  };

  function syncControls() {
    var sys = M.SYSTEMS[state.system], v = venue();
    inputs.venue.value = state.venue;
    inputs.mission.value = state.mission;
    pressed('[data-system]', 'system', state.system);
    pressed('[data-band]', 'band', String(state.band));
    pressed('[data-curve]', 'curve', state.curve);
    pressed('[data-view]', 'view', state.view, 'aria-selected');

    var boxRow = $('la-boxes-row');
    boxRow.hidden = state.system === 'point';
    inputs.boxes.min = sys.boxes[0]; inputs.boxes.max = sys.boxes[1];
    inputs.boxes.value = state.boxes;
    $('la-boxes-label').textContent = state.system === 'column' ? 'Column segments' : 'Boxes';
    $('la-boxes-out').textContent = state.system === 'column' ? state.boxes + ' × 0.7 m' : String(state.boxes);

    var tr = M.trimRange(state.system, v);
    $('la-trim-row').hidden = state.system === 'column';
    inputs.trim.min = tr[0]; inputs.trim.max = tr[1];
    inputs.trim.step = state.system === 'flown' ? 0.5 : 0.1;
    inputs.trim.value = state.trim;
    $('la-trim-label').textContent = state.system === 'flown' ? 'Trim height' : state.system === 'ground' ? 'Sub stack height' : 'Stand height';
    $('la-trim-out').textContent = state.trim.toFixed(1) + ' m';

    inputs.tilt.value = state.tilt;
    $('la-tilt-label').textContent = isArray() ? 'Top box angle' : 'Tilt';
    $('la-tilt-out').textContent = (state.tilt > 0 ? '+' : '') + state.tilt.toFixed(1) + '°';

    $('la-curve-row').hidden = !isArray();
    $('la-splay-row').hidden = !isArray();
    var maxSplay = Math.min(60, (state.boxes - 1) * M.MAX_SPLAY);
    inputs.splay.max = maxSplay;
    if (state.splay > maxSplay) state.splay = maxSplay;
    inputs.splay.value = state.splay;
    inputs.splay.disabled = state.curve === 'straight';
    $('la-splay-out').textContent = state.curve === 'straight' ? '0°' : state.splay + '°';
    $('la-auto').disabled = !isArray();

    $('la-frontfill').setAttribute('aria-pressed', String(state.frontFill));
    var canDelay = v.depth >= 28;
    if (!canDelay && state.delay) state.delay = false;
    $('la-delay').disabled = !canDelay;
    $('la-delay').title = canDelay ? 'Add a time-aligned delay tower' : 'Used in venues 30 m+';
    $('la-delay').setAttribute('aria-pressed', String(state.delay && canDelay));

    $('la-rays').setAttribute('aria-pressed', String(state.rays));
    $('la-rays').disabled = state.view === 'drop';
    var hasPin = !!(state.pin && state.pin.venue === state.venue);
    $('la-pin').setAttribute('aria-pressed', String(hasPin));
    $('la-pin').textContent = hasPin ? 'Clear A/B' : 'Pin A/B';
    $('la-listen').setAttribute('aria-pressed', String(state.listen));
  }

  function pressed(sel, key, val, attr) {
    root.querySelectorAll(sel).forEach(function (b) {
      b.setAttribute(attr || 'aria-pressed', String(b.dataset[key] === val));
    });
  }

  var DEFAULTS = {
    point: { boxes: 1, trim: 2.4, tilt: 0, curve: 'straight', splay: 0 },
    column: { boxes: 2, trim: 0, tilt: 0, curve: 'straight', splay: 0 },
    ground: { boxes: 4, trim: 1.4, tilt: 2, curve: 'j', splay: 8 },
    flown: { boxes: 10, trim: 9, tilt: -4, curve: 'j', splay: 34 }
  };

  function setSystem(sys) {
    state.system = sys;
    var d = DEFAULTS[sys];
    state.boxes = d.boxes; state.tilt = d.tilt; state.curve = d.curve; state.splay = d.splay;
    var tr = M.trimRange(sys, venue());
    state.trim = Math.max(tr[0], Math.min(tr[1], sys === 'flown' ? venue().height - 3 : d.trim));
  }

  function clampTrim() {
    var tr = M.trimRange(state.system, venue());
    state.trim = Math.max(tr[0], Math.min(tr[1], state.trim));
  }

  function changed(fast) { syncControls(); schedule(!fast); }

  inputs.venue.addEventListener('change', function () {
    state.venue = inputs.venue.value;
    if (state.mission !== 'sandbox' && M.MISSIONS[state.mission].venue !== state.venue) state.mission = 'sandbox';
    state.pin = null;
    state.hoverProbe = null;
    state.pinnedProbe = null;
    clampTrim();
    changed();
  });
  inputs.mission.addEventListener('change', function () {
    state.mission = inputs.mission.value;
    if (state.mission !== 'sandbox') {
      state.venue = M.MISSIONS[state.mission].venue;
      state.pin = null;
      state.hoverProbe = null;
      state.pinnedProbe = null;
      clampTrim();
      if (state.band === 63) state.band = 1000;
    }
    changed();
  });
  inputs.boxes.addEventListener('input', function () { state.boxes = +inputs.boxes.value; changed(true); });
  inputs.trim.addEventListener('input', function () { state.trim = +inputs.trim.value; changed(true); });
  inputs.tilt.addEventListener('input', function () { state.tilt = +inputs.tilt.value; changed(true); });
  inputs.splay.addEventListener('input', function () { state.splay = +inputs.splay.value; changed(true); });

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.system) { setSystem(b.dataset.system); changed(); }
    else if (b.dataset.band) { state.band = +b.dataset.band; changed(); }
    else if (b.dataset.curve) { state.curve = b.dataset.curve; changed(); }
    else if (b.dataset.view) { state.view = b.dataset.view; state.hoverProbe = null; changed(); }
  });

  $('la-frontfill').addEventListener('click', function () {
    state.frontFill = !state.frontFill;
    changed();
  });
  $('la-delay').addEventListener('click', function () {
    if (venue().depth < 28) return;
    state.delay = !state.delay;
    changed();
  });
  $('la-rays').addEventListener('click', function () {
    state.rays = !state.rays;
    syncControls();
    draw();
  });
  $('la-pin').addEventListener('click', function () {
    if (state.pin && state.pin.venue === state.venue) {
      state.pin = null;
    } else if (aud) {
      var shortSys = { point: 'Point', column: 'Column', ground: 'Ground', flown: 'Flown' }[state.system];
      state.pin = {
        venue: state.venue,
        label: shortSys + ' (' + (isArray() ? state.curve : state.boxes + ' seg') + ')',
        x: aud.x.slice(),
        db: aud.db.slice(),
        spread: aud.stats.spread,
        back: aud.stats.back
      };
    }
    syncControls();
    draw();
  });
  $('la-listen').addEventListener('click', toggleListen);

  $('la-auto').addEventListener('click', function () {
    var btn = $('la-auto');
    btn.textContent = 'Predicting…'; btn.disabled = true;
    setTimeout(function () {
      var best = M.autoSplay(cfg(), venue());
      btn.textContent = 'Auto-splay';
      if (best) { state.tilt = best.tilt; state.splay = best.splay; state.curve = 'j'; }
      changed();
    }, 30);
  });
  $('la-reset').addEventListener('click', function () {
    state.mission = 'sandbox'; state.venue = 'theatre'; state.band = 1000; state.view = 'map';
    state.frontFill = false; state.delay = false; state.rays = false;
    state.pin = null; state.hoverProbe = null; state.pinnedProbe = null;
    setSystem('flown');
    state.trim = 12; state.tilt = -7; state.splay = 44;
    changed();
  });

  /* ── Lesson "Try it" preset links ─────────────────────────────────────── */
  var PRESETS = {
    drop4k: function () {
      state.mission = 'sandbox'; state.venue = 'theatre'; state.view = 'drop'; state.band = 4000;
      setSystem('flown'); state.trim = 12; state.tilt = -7; state.splay = 44;
      state.frontFill = false; state.delay = false;
    },
    waveComp: function () {
      state.mission = 'sandbox'; state.venue = 'theatre'; state.view = 'wave'; state.band = 1000;
      setSystem('flown'); state.trim = 12; state.tilt = -7; state.splay = 44;
      state.frontFill = false; state.delay = false;
    },
    straightRays: function () {
      state.mission = 'sandbox'; state.venue = 'theatre'; state.view = 'map'; state.band = 1000;
      setSystem('flown'); state.trim = 12; state.tilt = -6; state.curve = 'straight'; state.splay = 0;
      state.rays = true; state.frontFill = false; state.delay = false;
    },
    gig1: function () {
      state.mission = 'm1'; state.venue = 'cafe'; state.view = 'map'; state.band = 1000;
      setSystem('point'); state.trim = 2.4; state.tilt = 0;
      state.frontFill = false; state.delay = false;
    },
    festFillDelay: function () {
      state.mission = 'sandbox'; state.venue = 'festival'; state.view = 'map'; state.band = 1000;
      setSystem('flown'); state.boxes = 12; state.trim = 16; state.tilt = -4; state.curve = 'j'; state.splay = 26;
      state.frontFill = true; state.delay = true; state.rays = true;
    }
  };

  var pulseTimer = 0;
  document.getElementById('main-content').addEventListener('click', function (e) {
    var btn = e.target.closest('.la-try-btn[data-preset]');
    if (!btn) return;
    var fn = PRESETS[btn.dataset.preset];
    if (!fn) return;
    state.pin = null; state.hoverProbe = null; state.pinnedProbe = null;
    fn();
    changed();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    root.classList.add('is-pulsed');
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(function () { root.classList.remove('is-pulsed'); }, 900);
  });

  /* ── Pointer: hover/click-to-pin mic + drag PA height or top-box tilt ── */
  var drag = null;
  function worldAt(e) {
    var r = canvas.getBoundingClientRect(), L = layout();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    return { L: L, px: px, py: py, x: L.wx(px), y: L.wy(py) };
  }
  function nearPA(w) {
    if (state.system === 'column' || state.view === 'drop') return false;
    return Math.abs(w.x) < Math.max(1.2, 14 / w.L.s) && w.y >= built.bottom - 0.6 && w.y <= built.top + 0.8;
  }
  function nearAimHandle(w) {
    var h = aimHandlePos(w.L);
    if (!h) return false;
    var dpx = Math.hypot(w.px - w.L.X(h.x), w.py - w.L.Y(h.y));
    return dpx <= 14 ? h : false;
  }
  function inRoom(w) {
    var v = venue();
    return w.y >= 0 && w.y <= v.height && w.x >= -4 && w.x <= v.depth && w.py <= w.L.secH;
  }

  canvas.addEventListener('pointerdown', function (e) {
    var w = worldAt(e);
    var aimH = nearAimHandle(w);
    if (aimH) {
      drag = { mode: 'aim', ox: aimH.ox, oy: aimH.oy };
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (nearPA(w)) {
      drag = { mode: 'trim', y: w.y, trim: state.trim, moved: false };
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (state.view !== 'drop' && inRoom(w)) {
      if (state.pinnedProbe) {
        var dpx = Math.hypot(w.px - w.L.X(state.pinnedProbe.x), w.py - w.L.Y(state.pinnedProbe.y));
        if (dpx <= 16) {
          state.pinnedProbe = null;
          draw();
          updateAudioGains();
          return;
        }
      }
      state.pinnedProbe = { x: w.x, y: w.y };
      if (state.view !== 'wave') draw();
      updateAudioGains();
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    var w = worldAt(e);
    if (drag) {
      if (drag.mode === 'aim') {
        var deg = Math.atan2(w.y - drag.oy, Math.max(0.25, w.x - drag.ox)) * 180 / Math.PI;
        state.tilt = clamp(Math.round(deg * 2) / 2, -15, 15);
        changed(true);
        return;
      }
      drag.moved = true;
      state.trim = drag.trim + (w.y - drag.y);
      clampTrim();
      state.trim = Math.round(state.trim * 10) / 10;
      changed(true);
      return;
    }
    if (state.view === 'drop') { canvas.style.cursor = 'default'; return; }
    var overAim = !!nearAimHandle(w);
    var overPA = nearPA(w);
    var wasNear = hoverNearPA;
    hoverNearPA = overAim || overPA;
    canvas.style.cursor = overAim ? 'grab' : overPA ? 'ns-resize' : 'crosshair';

    if (!inRoom(w)) {
      if (state.hoverProbe || wasNear !== hoverNearPA) {
        state.hoverProbe = null;
        if (state.view !== 'wave') draw();
        updateAudioGains();
      }
      return;
    }
    state.hoverProbe = { x: w.x, y: w.y };
    if (state.view !== 'wave') draw();
    updateAudioGains();
  });

  function endDrag() {
    if (drag) {
      drag = null;
      schedule(true);
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', function () {
    hoverNearPA = false;
    if (!drag && state.hoverProbe) {
      state.hoverProbe = null;
      if (state.view !== 'wave') draw();
      updateAudioGains();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.pinnedProbe) {
      state.pinnedProbe = null;
      if (state.view !== 'wave') draw();
      updateAudioGains();
    }
  });

  syncControls();
  schedule(true);
  void loop;

  /* ── Check your understanding ──────────────────────────────────────────── */
  var quiz = document.querySelectorAll('.la-q');
  function score() {
    var right = document.querySelectorAll('.la-q.is-right').length;
    var s = $('la-quiz-score');
    if (s) s.textContent = right + ' / ' + quiz.length + ' right';
  }
  quiz.forEach(function (q) {
    q.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-choice]');
      if (!b) return;
      q.querySelectorAll('button[data-choice]').forEach(function (x) { x.classList.remove('is-picked', 'is-wrong'); x.removeAttribute('aria-pressed'); });
      var ok = b.dataset.choice === q.dataset.answer;
      b.classList.add('is-picked'); b.setAttribute('aria-pressed', 'true');
      if (!ok) b.classList.add('is-wrong');
      q.classList.toggle('is-right', ok);
      q.classList.toggle('is-wrong', !ok);
      var why = q.querySelector('.la-why');
      if (why) {
        why.hidden = false;
        why.firstElementChild.textContent = ok ? 'Right. ' : 'Not quite. ';
      }
      score();
    });
  });
  score();
})();
