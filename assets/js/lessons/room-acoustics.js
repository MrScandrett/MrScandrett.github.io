/* Room Acoustics, 3D Modes & Reverb Lab + Physics-Driven Web Audio Auralization */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('room-canvas');
  var Model = window.RoomAcousticsModel;
  if (!canvas || !Model) return;

  var fit = window.SimKit ? SimKit.canvas2d(canvas, { box: canvas.parentElement }) : null;
  var ctx = fit ? fit.ctx : canvas.getContext('2d');
  var C = Model.SPEED_OF_SOUND;

  var pos = { sx: 0.22, sy: 0.34, lx: 0.72, ly: 0.68 };
  var activeView = 'travel'; // 'travel' | 'modes' | 'analysis'
  var simClock = 0;
  var clapStart = -10; // timestamp on simClock when user clicked Clap
  var cached = null;
  var lastLayout = null;
  var lastSpecRect = null;
  var hoverTarget = null;

  function readParams() {
    return {
      l: Number($('length').value),
      w: Number($('width').value),
      h: Number($('height').value),
      panels: Number($('panels').value),
      curtains: Number($('curtains').value),
      baffles: Number($('baffles').value),
      aud: Number($('audience').value),
      sx: pos.sx,
      sy: pos.sy,
      lx: pos.lx,
      ly: pos.ly
    };
  }

  function refreshState() {
    var m = Model.computeRoomMetrics(readParams());
    var target = Number($('frequency').value);
    var filter = $('mode-filter') ? $('mode-filter').value : 'all';
    var modes = Model.listModes(m, 20, 300, filter);
    var mode = Model.nearestMode(m, target, { filter: filter, modes: modes });
    var curve = Model.modalResponseCurve(m, pos, 20, 300, 140, { filter: filter });
    cached = {
      m: m,
      target: target,
      filter: filter,
      modes: modes,
      mode: mode,
      curve: curve
    };
    return cached;
  }

  function layoutRoom(m, W, H, topPad, bottomPad) {
    var padX = 44;
    var availW = Math.max(120, W - padX);
    var availH = Math.max(90, H - topPad - bottomPad);
    var scale = Math.min(availW / (m.l + 0.56 * m.w), availH / (m.h + 0.52 * m.w));
    var w = m.l * scale;
    var h = m.w * scale;
    var wall = m.h * scale;
    var x = (W - w - 0.56 * h) / 2;
    var y = topPad + (availH + wall + 0.52 * h) / 2;
    return {
      x: 0, y: 0, w: w, h: h, scale: scale, W: W, H: H, wall: wall,
      ear: m.earFrac,
      project: function (u, v, z) {
        return { x: x + w * u + 0.56 * h * v, y: y - 0.52 * h * v - wall * z };
      },
      unproject: function (pt, z) {
        var v = (y - wall * z - pt.y) / (0.52 * h);
        return { x: (pt.x - x - 0.56 * h * v) / w, y: v };
      }
    };
  }

  function drawBackground(W, H) {
    var g = ctx.createRadialGradient(W * 0.5, H * 0.44, 24, W * 0.5, H * 0.44, Math.max(W, H) * 0.65);
    g.addColorStop(0, '#172635');
    g.addColorStop(1, '#060a10');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function polyPath(points, stroke, fill, lineWidth) {
    ctx.beginPath();
    for (var i = 0; i < points.length; i++) {
      if (i) ctx.lineTo(points[i].x, points[i].y);
      else ctx.moveTo(points[i].x, points[i].y);
    }
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1;
      ctx.stroke();
    }
  }

  function drawTreatments(m, r) {
    var P = r.project;
    // Back-wall acoustic panels
    var panelCount = Math.round((m.panels / 100) * 8);
    for (var i = 0; i < panelCount; i++) {
      var u0 = 0.04 + (i / 8) * 0.92;
      polyPath(
        [P(u0, 1, 0.24), P(u0 + 0.08, 1, 0.24), P(u0 + 0.08, 1, 0.78), P(u0, 1, 0.78)],
        '#8ecacb', '#27626c', 1
      );
    }

    // Left-wall pleated curtains
    var curtainDepth = (m.curtains / 100) * 0.86;
    if (curtainDepth > 0.04) {
      var folds = Math.max(2, Math.round(curtainDepth * 10));
      for (var c = 0; c < folds; c++) {
        var v0 = 0.07 + (c / folds) * curtainDepth;
        var v1 = v0 + curtainDepth / folds;
        var velvet = ctx.createLinearGradient(P(0, v0, 0).x, 0, P(0, v1, 0).x, 0);
        velvet.addColorStop(0, '#632c37');
        velvet.addColorStop(0.38, '#da796b');
        velvet.addColorStop(1, '#502336');
        polyPath(
          [P(0, v0, 0.05), P(0, v1, 0.05), P(0, v1, 0.92), P(0, v0, 0.92)],
          null, velvet, 1
        );
      }
    }

    // Ceiling baffles & rear QRD diffuser strips
    var baffleCount = Math.round((m.baffles / 100) * 6);
    for (var b = 0; b < baffleCount; b++) {
      var bu = 0.14 + (b / 6) * 0.74;
      polyPath(
        [P(bu, 0.14, 0.94), P(bu, 0.86, 0.94), P(bu, 0.86, 0.84), P(bu, 0.14, 0.84)],
        'rgba(240, 180, 72, 0.55)', 'rgba(240, 180, 72, 0.16)', 1
      );
    }
  }

  function drawRoomShell(m, r) {
    var P = r.project;
    var back = P(0, 1, 0), front = P(0, 0, 0);
    function shade(a, b, colors) {
      var g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      colors.forEach(function (color, i) { g.addColorStop(i / (colors.length - 1), color); });
      return g;
    }
    var rim = '#7894a8';
    var base = Math.min(7, r.wall * 0.1);
    var lip = [front, P(1, 0, 0), P(1, 1, 0)];
    ctx.save();
    ctx.shadowColor = '#020710';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    polyPath(lip.concat(lip.slice().reverse().map(function (pt) {
      return { x: pt.x, y: pt.y + base };
    })), '#354c61', '#192c40');
    ctx.restore();
    polyPath([back, P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)], rim,
      shade(P(0, 1, 1), back, ['#688898', '#3b566b', '#192d40']));
    polyPath([front, back, P(0, 1, 1), P(0, 0, 1)], rim,
      shade(front, back, ['#405d72', '#162737']));
    polyPath([front, P(1, 0, 0), P(1, 1, 0), back], rim,
      shade(back, { x: back.x, y: front.y }, ['#101c29', '#304459', '#233548']));
    // Floor grid in metres, with coarser spacing in large halls.
    var step = Math.max(1, Math.ceil(18 / r.scale));
    for (var i = step; i < m.l; i += step) {
      polyPath([P(i / m.l, 0, 0), P(i / m.l, 1, 0)], '#c4deff22');
      polyPath([P(i / m.l, 1, 0), P(i / m.l, 1, 1)], '#08162433');
    }
    for (var j = step; j < m.w; j += step) {
      polyPath([P(0, j / m.w, 0), P(1, j / m.w, 0)], '#c4deff22');
    }
    polyPath([P(0, 0, 1), P(0, 1, 1), P(1, 1, 1)], '#bcd6e4', null, 2);
    polyPath(lip, '#7994aa', null, 1.5);
    ctx.save();
    ctx.shadowColor = '#031020aa';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    drawTreatments(m, r);
    ctx.restore();

    // Subtle front/ceiling cutaway wireframe so 3D height & right wall read clearly
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(140, 178, 198, 0.24)';
    ctx.lineWidth = 1;
    polyPath([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1)], 'rgba(140, 178, 198, 0.24)', null, 1);
    polyPath([P(1, 0, 0), P(1, 0, 1)], 'rgba(140, 178, 198, 0.24)', null, 1);
    ctx.restore();
  }

  function drawAudienceFloor(m, r) {
    var count = Math.round((m.aud / 100) * Math.min(48, Math.max(10, (m.l * m.w) / 8)));
    var cols = 8;
    ctx.fillStyle = 'rgba(220, 232, 240, 0.52)';
    for (var i = 0; i < count; i++) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var px = r.w * (0.54 + col * 0.048);
      var py = r.h * (0.18 + row * 0.09);
      if (px < r.w * 0.94 && py < r.h * 0.88) {
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawCriticalDistanceRing(m, r) {
    var origin = r.project(0, 0, 0);
    ctx.save();
    ctx.transform(1, 0, 0.56, -0.52, origin.x, origin.y);
    ctx.beginPath();
    ctx.rect(0, 0, r.w, r.h);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(pos.sx * r.w, pos.sy * r.h, m.criticalDistance * r.scale, 0, Math.PI * 2);
    ctx.fillStyle = '#56ecff22';
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#88efffbf';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  // Unit circle LUT for fast 3D wavefront slicing
  var circle = Array.from({ length: 73 }, function (_, i) {
    var angle = (2 * Math.PI * i) / 72;
    return [Math.cos(angle), Math.sin(angle)];
  });

  function drawTravel(m, r) {
    var x = pos.sx * m.l, y = pos.sy * m.w, z = m.earHeight;
    var reach = Math.max(Math.hypot(m.l, m.w, m.h), m.reflections.find(function (rf) { return rf.id === "ceiling"; }).dist);
    var sinceClap = simClock - clapStart;
    var activeClap = sinceClap >= 0 && sinceClap <= 2.2;
    var radius = activeClap
      ? (sinceClap / 2.2) * reach
      : ((simClock % 3.8) / 3.8) * reach;

    var centers = [
      [-x, y, z], [2 * m.l - x, y, z],
      [x, -y, z], [x, 2 * m.w - y, z],
      [x, y, -z], [x, y, 2 * m.h - z],
      [x, y, z]
    ];

    centers.forEach(function (center, index) {
      var cx = center[0], cy = center[1], cz = center[2];
      var low = Math.max(0, cz - radius);
      var high = Math.min(m.h, cz + radius);
      if (high <= low || cx + radius < 0 || cx - radius > m.l || cy + radius < 0 || cy - radius > m.w) return;
      var direct = index === centers.length - 1;
      ctx.strokeStyle = direct ? '#6be2f0' : '#ffc36c';
      var baseAlpha = direct ? (activeClap ? 0.95 : 0.82) : (activeClap ? 0.45 : 0.28) * (1 - 0.0068 * m.soft);
      ctx.globalAlpha = Math.max(0.05, baseAlpha * (1 - 0.58 * (radius / reach)));
      ctx.lineWidth = direct ? (activeClap ? 2 : 1.5) : 1;
      ctx.beginPath();

      function vertex(px, py, pz, connected) {
        if (px < 0 || px > m.l || py < 0 || py > m.w || pz < 0 || pz > m.h) return false;
        var point = r.project(px / m.l, py / m.w, pz / m.h);
        if (connected) ctx.lineTo(point.x, point.y);
        else ctx.moveTo(point.x, point.y);
        return true;
      }

      for (var layer = 0; layer < 3; layer++) {
        var lh = low + ((high - low) * (layer + 0.5)) / 3;
        var span = Math.sqrt(Math.max(0, radius * radius - (lh - cz) * (lh - cz)));
        var connected = false;
        for (var pIdx = 0; pIdx < circle.length; pIdx++) {
          var pair = circle[pIdx];
          connected = vertex(cx + span * pair[0], cy + span * pair[1], lh, connected);
        }
      }
      for (var i = 0; i < 36; i += 12) {
        var axis = circle[i], joined = false;
        for (var aIdx = 0; aIdx < circle.length; aIdx++) {
          var arc = circle[aIdx];
          joined = vertex(cx + radius * arc[0] * axis[0], cy + radius * arc[0] * axis[1], cz + radius * arc[1], joined);
        }
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    return radius;
  }

  // Advance each pulse in physical metres before projecting it onto the screen.
  function drawRay(m, r, radius, reflection) {
    var start = r.project(pos.sx, pos.sy, r.ear);
    var end = r.project(pos.lx, pos.ly, r.ear);
    var color = reflection ? (reflection.isEcho ? '#ff8276' : '#ffc068') : '#64efff';
    var side = reflection && reflection.id !== 'ceiling';
    var distance = reflection ? reflection.dist : m.directDist;
    var path = [start, end];
    ctx.save();
    if (reflection) {
      var b = reflection.bounce;
      var hit = r.project(b.u, b.v, b.z);
      path.splice(1, 0, hit);
      var first = Math.hypot((b.u - pos.sx) * m.l, (b.v - pos.sy) * m.w, b.z * m.h - m.earHeight);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (radius <= first) {
        end = hit;
        distance = first;
      } else {
        start = hit;
        radius -= first;
        distance -= first;
      }
    }
    if (side) ctx.setLineDash([4, 5]);
    polyPath(path, '#08142199', null, side ? 3 : 5);
    polyPath(path, color, null, side ? 1.4 : 2.2);
    if (distance > 0 && radius <= distance) {
      var t = radius / distance;
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Offscreen cached floor pressure buffer for 3D Modes view
  var modeBuf = document.createElement('canvas');
  var modeCtx = modeBuf.getContext('2d');
  var modeImg = null;
  var MW = 76, MH = 48;

  function drawModesHeatmap(m, r, mode, targetHz) {
    if (!modeImg) {
      modeBuf.width = MW; modeBuf.height = MH;
      modeImg = modeCtx.createImageData(MW, MH);
    }
    var osc = Math.sin(simClock * 2.4);
    var resGain = Model.resonanceGain(m, mode, targetHz);
    var d = modeImg.data;
    for (var row = 0; row < MH; row++) {
      var yf = (row + 0.5) / MH;
      for (var col = 0; col < MW; col++) {
        var xf = (col + 0.5) / MW;
        var p = Model.pressure3D(mode, xf, yf, m.earFrac);
        var amp = Math.abs(p);
        var positive = p * osc >= 0;
        var alpha = (0.05 + amp * 0.62 * resGain * (0.65 + 0.35 * Math.abs(osc))) * 255;
        var o = (row * MW + col) * 4;
        d[o] = positive ? 89 : 240;
        d[o + 1] = positive ? 200 : 180;
        d[o + 2] = positive ? 216 : 72;
        d[o + 3] = Math.min(255, alpha);
      }
    }
    modeCtx.putImageData(modeImg, 0, 0);

    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(modeBuf, r.x, r.y, r.w, r.h);
    ctx.restore();
  }

  function drawNodePlanes(r, mode) {
    var P = r.project;
    for (var kx = 0; kx < mode.nx; kx++) {
      var x = (kx + 0.5) / mode.nx;
      polyPath([P(x, 0, 0), P(x, 1, 0), P(x, 1, 1), P(x, 0, 1)], 'rgba(162, 216, 230, 0.42)', 'rgba(153, 222, 245, 0.08)', 1);
    }
    for (var ky = 0; ky < mode.ny; ky++) {
      var y = (ky + 0.5) / mode.ny;
      polyPath([P(0, y, 0), P(1, y, 0), P(1, y, 1), P(0, y, 1)], 'rgba(162, 216, 230, 0.42)', 'rgba(153, 222, 245, 0.08)', 1);
    }
    for (var kz = 0; kz < mode.nz; kz++) {
      var z = (kz + 0.5) / mode.nz;
      polyPath([P(0, 0, z), P(1, 0, z), P(1, 1, z), P(0, 1, z)], 'rgba(200, 165, 255, 0.52)', 'rgba(182, 148, 255, 0.08)', 1);
    }
  }

  function drawMarkers(m, r, mode, showPressure) {
    var items = [
      { key: 's', label: 'S', name: 'SOURCE', xf: pos.sx, yf: pos.sy, color: '#f0b448' },
      { key: 'l', label: 'L', name: 'LISTENER', xf: pos.lx, yf: pos.ly, color: '#66d28a' }
    ];
    items.forEach(function (item) {
      var point = r.project(item.xf, item.yf, r.ear);
      var x = point.x, y = point.y;
      var foot = r.project(item.xf, item.yf, 0);
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, 10, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#05101ccc';
      ctx.fill();
      polyPath([point, foot], item.color, null, 2);
      if (hoverTarget === item.key) {
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(x, y, 10.5, 0, Math.PI * 2);
      ctx.fillStyle = item.color; ctx.fill();
      ctx.strokeStyle = '#071018'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#071018'; ctx.font = '900 10.5px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(item.label, x, y + 0.5);

      var boxY = y > 60 ? y - 35 : y + 15;
      var labelX = Math.max(36, Math.min(r.W - 36, x));
      ctx.fillStyle = 'rgba(7, 11, 16, 0.85)';
      ctx.fillRect(labelX - 34, boxY, 68, 18);
      ctx.fillStyle = '#e8eef3'; ctx.font = '800 10px system-ui, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(item.name, labelX, boxY + 13);
      if (showPressure && mode) {
        var amp = Math.abs(Model.pressure3D(mode, item.xf, item.yf, m.earFrac));
        ctx.fillStyle = '#d3e1ec'; ctx.font = '700 8px ui-monospace, monospace';
        ctx.fillText(Math.round(amp * 100) + '% P', labelX, boxY + (boxY < y ? -3 : 28));
      }
    });
  }

  function drawModalSpectrum(state, W, H) {
    var m = state.m;
    var curve = state.curve;
    var target = state.target;
    var padL = 36, padR = 14, topY = Math.round(H * 0.71), botY = H - 16;
    var sw = W - padL - padR;
    var sh = Math.max(38, botY - topY);
    lastSpecRect = { x: padL, y: topY, w: sw, h: sh, minHz: 20, maxHz: 300 };

    // Panel backdrop
    ctx.fillStyle = 'rgba(5, 9, 15, 0.88)';
    ctx.fillRect(padL - 4, topY - 12, sw + 8, sh + 26);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, topY, sw, sh);

    function xForHz(hz) {
      return padL + ((hz - 20) / 280) * sw;
    }

    // Mode vertical ticks
    for (var i = 0; i < curve.modes.length; i++) {
      var md = curve.modes[i];
      if (md.frequency < 20 || md.frequency > 300) continue;
      var mx = xForHz(md.frequency);
      ctx.strokeStyle = md.kind === 'axial' ? 'rgba(240, 180, 72, 0.42)'
        : md.kind === 'tangential' ? 'rgba(89, 200, 216, 0.25)'
        : 'rgba(167, 139, 250, 0.16)';
      ctx.lineWidth = md.kind === 'axial' ? 1.2 : 0.8;
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(mx, topY + sh);
      ctx.stroke();
    }

    // Schroeder crossover marker
    if (m.schroederHz >= 20 && m.schroederHz <= 300) {
      var sx = xForHz(m.schroederHz);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(102, 210, 138, 0.75)';
      ctx.beginPath(); ctx.moveTo(sx, topY); ctx.lineTo(sx, topY + sh); ctx.stroke();
      ctx.fillStyle = '#66d28a';
      ctx.font = '700 8px ui-monospace, monospace';
      ctx.textAlign = sx > W - 75 ? 'right' : 'left';
      ctx.fillText('fs ' + Math.round(m.schroederHz) + 'Hz', sx + (sx > W - 75 ? -3 : 3), topY + 9);
      ctx.restore();
    }

    // Response curve (-18 to +18 dB)
    ctx.beginPath();
    for (var b = 0; b < curve.freqs.length; b++) {
      var cx = xForHz(curve.freqs[b]);
      var norm = (curve.db[b] + 18) / 36;
      var cy = topY + sh - Math.max(0.02, Math.min(0.98, norm)) * sh;
      if (b === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = '#59c8d8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Active target frequency cursor
    var tx = xForHz(target);
    ctx.strokeStyle = '#f0b448';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tx, topY - 2); ctx.lineTo(tx, topY + sh + 2); ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#9aa8b8';
    ctx.font = '700 8px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MODAL SPECTRUM AT L (click/drag to tune)', padL, topY - 3);
    [20, 60, 100, 150, 200, 250, 300].forEach(function (hz) {
      var ax = xForHz(hz);
      ctx.textAlign = hz === 300 ? 'right' : hz === 20 ? 'left' : 'center';
      ctx.fillText(hz + '', ax, botY + 11);
    });
    ctx.textAlign = 'right';
    ctx.fillText('+dB', padL - 4, topY + 8);
    ctx.fillText('−dB', padL - 4, topY + sh);
  }

  function drawAnalysis(state, W, H) {
    lastSpecRect = null;
    lastLayout = null;
    var m = state.m;
    var splitX = Math.round(W * 0.53);

    // Left panel: Reflectogram & -60 dB Energy Decay Curve
    var lBox = { x: 40, y: 34, w: splitX - 54, h: H - 62 };
    ctx.fillStyle = 'rgba(8, 13, 20, 0.72)';
    ctx.fillRect(lBox.x, lBox.y, lBox.w, lBox.h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.strokeRect(lBox.x, lBox.y, lBox.w, lBox.h);

    var maxT = Math.max(0.6, Math.min(4.5, m.rt * 1.15));
    // Haas 0..50 ms fusion zone highlight
    var haasW = Math.min(lBox.w, (0.05 / maxT) * lBox.w);
    ctx.fillStyle = 'rgba(102, 210, 138, 0.15)';
    ctx.fillRect(lBox.x, lBox.y, Math.max(4, haasW), lBox.h);

    // Grid lines (-20, -40, -60 dB)
    ctx.font = '700 8.5px ui-monospace, monospace';
    ctx.textAlign = 'right';
    [0, -20, -40, -60].forEach(function (db) {
      var gy = lBox.y + ((-db) / 65) * lBox.h;
      ctx.strokeStyle = db === -60 ? 'rgba(240, 180, 72, 0.35)' : 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath(); ctx.moveTo(lBox.x, gy); ctx.lineTo(lBox.x + lBox.w, gy); ctx.stroke();
      ctx.fillStyle = '#9aa8b8';
      ctx.fillText(db + ' dB', lBox.x - 4, gy + 3);
    });

    // Direct spike at t = 0
    ctx.strokeStyle = '#59c8d8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(lBox.x + 2, lBox.y + lBox.h);
    ctx.lineTo(lBox.x + 2, lBox.y + 6);
    ctx.stroke();

    // 6 First-order reflection spikes
    for (var i = 0; i < m.reflections.length; i++) {
      var ref = m.reflections[i];
      var relT = ref.delayMs / 1000;
      if (relT > maxT) continue;
      var rx = lBox.x + 2 + (relT / maxT) * (lBox.w - 4);
      var dbDrop = Math.max(-58, 20 * Math.log10(Math.max(0.01, ref.gain)));
      var ry = lBox.y + ((-dbDrop) / 65) * lBox.h;
      ctx.strokeStyle = ref.isEcho ? '#ff766c' : '#f0b448';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(rx, lBox.y + lBox.h); ctx.lineTo(rx, ry); ctx.stroke();
    }

    // Sabine solid line & Eyring dashed line
    function drawDecayLine(rtVal, color, dashed) {
      ctx.save();
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (var s = 0; s <= 40; s++) {
        var t = (s / 40) * maxT;
        var db = -(60 * t) / Math.max(0.08, rtVal);
        if (db < -64) db = -64;
        var px = lBox.x + (t / maxT) * lBox.w;
        var py = lBox.y + ((-db) / 65) * lBox.h;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    drawDecayLine(m.rt, '#59c8d8', false);
    drawDecayLine(m.rtEyring, '#f0b448', true);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e7eff4';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('Reflectogram & Decay Curve (Haas 50 ms)', lBox.x, lBox.y - 10);
    ctx.fillStyle = '#9aa8b8';
    ctx.font = '700 8.5px ui-monospace, monospace';
    ctx.fillText('0 s', lBox.x, lBox.y + lBox.h + 13);
    ctx.textAlign = 'right';
    ctx.fillText(maxT.toFixed(1) + ' s · Sabine ' + m.rt.toFixed(2) + 's / Eyring ' + m.rtEyring.toFixed(2) + 's', lBox.x + lBox.w, lBox.y + lBox.h + 13);

    // Right panel: 6-Band Octave RT60 Bar Chart
    var rBox = { x: splitX + 34, y: 34, w: W - splitX - 48, h: H - 62 };
    ctx.fillStyle = 'rgba(8, 13, 20, 0.72)';
    ctx.fillRect(rBox.x, rBox.y, rBox.w, rBox.h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.strokeRect(rBox.x, rBox.y, rBox.w, rBox.h);

    var maxBandRt = 0.5;
    for (var b = 0; b < m.octaveRt60.length; b++) {
      if (m.octaveRt60[b].rt > maxBandRt) maxBandRt = m.octaveRt60[b].rt;
    }
    var yCeil = Math.max(1.5, Math.ceil(maxBandRt * 2) / 2);

    // Target speech band (<= 1.2 s) & Studio band (0.25 - 0.45 s)
    var ySpeech = rBox.y + rBox.h - (Math.min(1.2, yCeil) / yCeil) * rBox.h;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(102, 210, 138, 0.6)';
    ctx.beginPath(); ctx.moveTo(rBox.x, ySpeech); ctx.lineTo(rBox.x + rBox.w, ySpeech); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#66d28a';
    ctx.font = '700 8px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('1.2s goal', rBox.x + rBox.w - 4, Math.max(rBox.y + 10, ySpeech - 3));

    var bands = m.octaveRt60;
    var slotW = rBox.w / bands.length;
    for (var j = 0; j < bands.length; j++) {
      var band = bands[j];
      var bh = Math.max(3, (Math.min(yCeil, band.rt) / yCeil) * (rBox.h - 16));
      var bx = rBox.x + j * slotW + slotW * 0.18;
      var bw = slotW * 0.64;
      var by = rBox.y + rBox.h - bh;
      ctx.fillStyle = band.hz <= 250 ? '#f0b448' : band.hz <= 1000 ? '#59c8d8' : '#66d28a';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#e7eff4';
      ctx.textAlign = 'center';
      ctx.font = '700 8.5px ui-monospace, monospace';
      ctx.fillText(band.rt.toFixed(2) + 's', bx + bw / 2, Math.max(rBox.y + 10, by - 4));
      ctx.fillStyle = '#9aa8b8';
      ctx.fillText(band.hz >= 1000 ? (band.hz / 1000) + 'k' : String(band.hz), bx + bw / 2, rBox.y + rBox.h + 13);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e7eff4';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('6-Band Octave RT60 (Bass Ratio ' + m.bassRatio.toFixed(2) + ')', rBox.x, rBox.y - 10);

    // Bottom footer summary
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillText(
      'C50 Clarity: ' + (m.c50Db >= 0 ? '+' : '') + m.c50Db.toFixed(1) + ' dB  ·  ITDG: ' + m.itdgMs.toFixed(1) + ' ms  ·  D/R: ' + (m.drDb >= 0 ? '+' : '') + m.drDb.toFixed(1) + ' dB',
      12, H - 6
    );
  }

  function draw() {
    var state = cached || refreshState();
    var m = state.m;
    var W = fit ? fit.width : canvas.width;
    var H = fit ? fit.height : canvas.height;
    drawBackground(W, H);

    if (activeView === 'analysis') {
      drawAnalysis(state, W, H);
      return;
    }

    var isModes = activeView === 'modes';
    var topPad = 24;
    var botPad = isModes ? Math.round(H * 0.31) + 12 : 24;
    var r = layoutRoom(m, W, H, topPad, botPad);
    lastLayout = r;
    if (!isModes) lastSpecRect = null;

    drawRoomShell(m, r);

    var origin = r.project(0, 0, 0);
    ctx.save();
    ctx.transform(1, 0, 0.56, -0.52, origin.x, origin.y);
    if (isModes) drawModesHeatmap(m, r, state.mode, state.target);
    else drawAudienceFloor(m, r);
    ctx.restore();

    var source = r.project(pos.sx, pos.sy, r.ear);
    var listener = r.project(pos.lx, pos.ly, r.ear);

    if (isModes) {
      drawNodePlanes(r, state.mode);
    } else {
      drawCriticalDistanceRing(m, r);
      var radius = drawTravel(m, r);
      var wall = m.reflections.find(function (rf) { return rf.id !== 'ceiling' && rf.id !== 'floor'; });
      if (wall) drawRay(m, r, radius, wall);
      drawRay(m, r, radius, m.reflections.find(function (rf) { return rf.id === 'ceiling'; }));
      drawRay(m, r, radius);
    }

    drawMarkers(m, r, state.mode, isModes);

    ctx.textAlign = 'left';
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.fillStyle = '#e7eff4';
    var hudText = isModes
      ? state.mode.frequency.toFixed(1) + ' Hz ' + state.mode.kind + ' (' + state.mode.nx + ',' + state.mode.ny + ',' + state.mode.nz + ') · translucent planes = nodes'
      : 'ITDG ' + m.itdgMs.toFixed(1) + ' ms · Ceiling +' + m.ceilingDelayMs.toFixed(1) + ' ms · ' + (m.slapEchoRisk ? '⚠ Slap echo risk (>50 ms)' : 'Smooth early fusion');
    ctx.textBaseline = 'alphabetic';
    if (W < 440) hudText = hudText.split(' · ')[0] + (isModes ? ' · Node planes' : ' · Ceiling +' + m.ceilingDelayMs.toFixed(1) + ' ms');
    ctx.fillText(hudText, 10, 16, W - 20);

    if (isModes) {
      drawModalSpectrum(state, W, H);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.fillText(m.l + ' × ' + m.w + ' × ' + m.h + ' m  ·  D=' + m.directDist.toFixed(1) + 'm / Dc=' + m.criticalDistance.toFixed(1) + 'm', 10, H - 7, W - 20);
    }
  }

  // Pointer interaction: 2D dragging for S/L + clicking/dragging on modal spectrum
  var dragging = null;
  function canvasPt(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function tuneFromSpectrum(pt) {
    if (!lastSpecRect) return;
    var hz = 20 + ((pt.x - lastSpecRect.x) / lastSpecRect.w) * 280;
    hz = Math.max(20, Math.min(300, hz));
    if (cached && cached.modes) {
      var near = Model.nearestMode(cached.m, hz, { filter: cached.filter, modes: cached.modes });
      if (near && near.difference < 2.8) hz = near.frequency;
    }
    $('frequency').value = hz.toFixed(1);
    update();
  }

  canvas.addEventListener('pointerdown', function (e) {
    var pt = canvasPt(e);
    if (activeView === 'modes' && lastSpecRect &&
        pt.x >= lastSpecRect.x && pt.x <= lastSpecRect.x + lastSpecRect.w &&
        pt.y >= lastSpecRect.y - 6 && pt.y <= lastSpecRect.y + lastSpecRect.h + 10) {
      dragging = 'spectrum';
      canvas.setPointerCapture(e.pointerId);
      tuneFromSpectrum(pt);
      return;
    }
    if (!lastLayout || activeView === 'analysis') return;
    var source = lastLayout.project(pos.sx, pos.sy, lastLayout.ear);
    var listener = lastLayout.project(pos.lx, pos.ly, lastLayout.ear);
    var ds = Math.hypot(pt.x - source.x, pt.y - source.y);
    var dl = Math.hypot(pt.x - listener.x, pt.y - listener.y);
    if (ds <= 26 || dl <= 26) {
      dragging = ds <= dl ? 's' : 'l';
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    var pt = canvasPt(e);
    if (dragging === 'spectrum') {
      tuneFromSpectrum(pt);
      return;
    }
    if (dragging && lastLayout) {
      var local = lastLayout.unproject(pt, lastLayout.ear);
      var xf = Math.max(0.03, Math.min(0.97, local.x));
      var yf = Math.max(0.03, Math.min(0.97, local.y));
      if (dragging === 's') {
        pos.sx = xf; pos.sy = yf;
        $('source-position').value = Math.round(xf * 100);
      } else {
        pos.lx = xf; pos.ly = yf;
        $('listener-position').value = Math.round(xf * 100);
      }
      update();
      return;
    }

    // Hover feedback
    if (activeView === 'modes' && lastSpecRect &&
        pt.x >= lastSpecRect.x && pt.x <= lastSpecRect.x + lastSpecRect.w &&
        pt.y >= lastSpecRect.y && pt.y <= lastSpecRect.y + lastSpecRect.h) {
      hoverTarget = null;
      canvas.style.cursor = 'crosshair';
      return;
    }
    if (lastLayout && activeView !== 'analysis') {
      var src = lastLayout.project(pos.sx, pos.sy, lastLayout.ear);
      var lis = lastLayout.project(pos.lx, pos.ly, lastLayout.ear);
      var ds = Math.hypot(pt.x - src.x, pt.y - src.y);
      var dl = Math.hypot(pt.x - lis.x, pt.y - lis.y);
      hoverTarget = (ds <= 22 || dl <= 22) ? (ds <= dl ? 's' : 'l') : null;
      canvas.style.cursor = hoverTarget ? 'grab' : 'default';
    } else {
      hoverTarget = null;
      canvas.style.cursor = 'default';
    }
  });

  function stopDrag() {
    dragging = null;
    canvas.style.cursor = hoverTarget ? 'grab' : 'default';
  }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  // Physics-Driven Web Audio Engine (Stereo 1st-order taps + Dual-Band Tail + D/R ratio + Mode Tone)
  var audioSys = null, convNode = null, wetGain = null, dryGain = null;
  var auditionNode = null, auditionGate = null, modeOsc = null, modeGate = null;
  var auditionBuffers = {};
  var auditionOn = false, modeToneOn = false, dryBypass = false, lastIrKey = '', lastIrBuildMs = 0;

  function buildPhysicsRoomIR(ctx, m) {
    var sr = ctx.sampleRate || 44100;
    var maxRt = Math.max(0.14, Math.min(5.2, Math.max(m.bassRt, m.rt)));
    var dur = Math.min(4.6, Math.max(0.28, maxRt * 1.15));
    var len = Math.floor(sr * dur);
    var buf = ctx.createBuffer(2, len, sr);
    var L = buf.getChannelData(0);
    var R = buf.getChannelData(1);

    // 6 true 1st-order image-source early taps panned by reflection direction
    for (var k = 0; k < m.reflections.length; k++) {
      var ref = m.reflections[k];
      var tTap = 0.002 + ref.delayMs / 1000;
      var idx = Math.floor(tTap * sr);
      if (idx > 0 && idx < len) {
        var g = Math.min(0.65, ref.gain * 0.45);
        var panNorm = (ref.pan + 1) * 0.5;
        L[idx] += g * Math.cos(panNorm * Math.PI * 0.5);
        R[idx] += g * Math.sin(panNorm * Math.PI * 0.5);
      }
    }

    // Dual-band diffuse tail: low band uses bassRt (125-250 Hz), high band uses trebleRt (2-4 kHz)
    var preDelay = Math.max(0.006, m.itdgMs / 1000);
    var rtLow = Math.max(0.12, Math.min(5.5, m.bassRt));
    var rtHigh = Math.max(0.10, Math.min(5.0, m.trebleRt));
    var seed = 9001;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    var lpL = 0, lpR = 0;
    var tailGain = Math.min(0.38, 0.14 + Math.min(2.4, m.rt) * 0.08);
    var startIdx = Math.floor(preDelay * sr);
    for (var i = startIdx; i < len; i++) {
      var t = i / sr;
      var fadeIn = Math.min(1, (t - preDelay) / 0.025);
      var envLow = Math.exp(-6.907755 * t / rtLow) * fadeIn;
      var envHigh = Math.exp(-6.907755 * t / rtHigh) * fadeIn;
      var wL = rand() * 2 - 1;
      var wR = rand() * 2 - 1;
      lpL = lpL * 0.86 + wL * 0.14;
      lpR = lpR * 0.86 + wR * 0.14;
      var hiL = wL - lpL;
      var hiR = wR - lpR;
      L[i] += (lpL * 1.45 * envLow + hiL * 0.55 * envHigh) * tailGain;
      R[i] += (lpR * 1.45 * envLow + hiR * 0.55 * envHigh) * tailGain;
    }
    return buf;
  }

  function startAuditionBuffer(kind) {
    if (!audioSys || !auditionGate) return;
    var ctx = audioSys.ctx;
    var synth = window.AudioLabSynth;
    if (!auditionBuffers[kind]) {
      if (kind === 'drums' && synth.createDrumLoopBuffer) auditionBuffers[kind] = synth.createDrumLoopBuffer(ctx);
      else if (kind === 'keys' && synth.createKeysPhraseBuffer) auditionBuffers[kind] = synth.createKeysPhraseBuffer(ctx);
      else auditionBuffers[kind] = synth.createVocalPhraseBuffer(ctx);
    }
    if (auditionNode) {
      try { auditionNode.stop(); auditionNode.disconnect(); } catch (_) {}
    }
    auditionNode = ctx.createBufferSource();
    auditionNode.buffer = auditionBuffers[kind];
    auditionNode.loop = true;
    auditionNode.connect(auditionGate);
    auditionNode.start();
  }

  function ensureAudio() {
    if (audioSys) return audioSys;
    var synth = window.AudioLabSynth;
    audioSys = synth ? synth.createContext({ gain: 0.48 }) : null;
    if (!audioSys) return null;
    var ac = audioSys.ctx;

    convNode = ac.createConvolver();
    dryGain = ac.createGain(); dryGain.gain.value = 0.65;
    wetGain = ac.createGain(); wetGain.gain.value = 0.55;
    convNode.connect(wetGain).connect(audioSys.input);
    dryGain.connect(audioSys.input);

    auditionGate = ac.createGain(); auditionGate.gain.value = 0;
    auditionGate.connect(dryGain);
    auditionGate.connect(convNode);
    startAuditionBuffer($('ra-audition-src') ? $('ra-audition-src').value : 'speech');

    modeOsc = ac.createOscillator();
    modeOsc.type = 'sine';
    modeOsc.frequency.value = 80;
    modeGate = ac.createGain(); modeGate.gain.value = 0;
    modeOsc.connect(modeGate).connect(audioSys.input);
    modeOsc.start();
    return audioSys;
  }

  function syncRoomAudio(state) {
    if (!audioSys) return;
    var m = state.m;
    var ac = audioSys.ctx;
    var sm = window.AudioLabSynth.smooth;
    var irKey = m.rt.toFixed(2) + ':' + m.bassRatio.toFixed(2) + ':' + Math.round(m.itdgMs / 3) + ':' + Math.round(m.soft / 8);
    var nowMs = performance.now();
    if (convNode && irKey !== lastIrKey && (nowMs - lastIrBuildMs > 120 || !dragging)) {
      lastIrKey = irKey;
      lastIrBuildMs = nowMs;
      convNode.buffer = buildPhysicsRoomIR(ac, m);
    }

    if (dryGain && wetGain) {
      // Scale dry vs wet from real Critical Distance ratio
      var revRatio = m.directDist / Math.max(0.25, m.criticalDistance);
      var dryLevel = dryBypass ? 0.85 : Math.max(0.26, Math.min(0.82, 0.78 / (1 + 0.35 * revRatio)));
      var wetLevel = dryBypass ? 0 : Math.max(0.14, Math.min(1.05, 0.25 + 0.42 * revRatio * Math.min(1.8, m.rt)));
      sm(dryGain.gain, dryLevel, ac, 0.025);
      sm(wetGain.gain, wetLevel, ac, 0.025);
    }
    if (auditionGate) {
      sm(auditionGate.gain, auditionOn && !document.hidden ? 0.62 : 0, ac, 0.02);
    }
    if (modeOsc && modeGate) {
      sm(modeOsc.frequency, state.target, ac, 0.02);
      var sAmp = Math.abs(Model.pressure3D(state.mode, pos.sx, pos.sy, m.earFrac));
      var lAmp = Math.abs(Model.pressure3D(state.mode, pos.lx, pos.ly, m.earFrac));
      var res = Model.resonanceGain(m, state.mode, state.target);
      var g = modeToneOn && !document.hidden ? (0.014 + 0.16 * sAmp * lAmp * res) : 0;
      sm(modeGate.gain, g, ac, 0.025);
    }
  }

  function playClap() {
    clapStart = simClock;
    ensureAudio();
    if (!audioSys) return;
    audioSys.resume();
    syncRoomAudio(cached || refreshState());
    var src = audioSys.ctx.createBufferSource();
    src.buffer = window.AudioLabSynth.createClapBuffer(audioSys.ctx);
    var g = audioSys.ctx.createGain();
    g.gain.value = 0.85;
    src.connect(g);
    g.connect(dryGain);
    g.connect(convNode);
    src.start();
  }

  function setView(view) {
    activeView = view;
    var tabs = document.querySelectorAll('.te-wb-tab[data-view]');
    tabs.forEach(function (tab) {
      var selected = tab.getAttribute('data-view') === view;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
    updateLegend();
    update();
  }

  function updateLegend() {
    var leg = $('acoustic-legend');
    if (!leg) return;
    if (activeView === 'analysis') {
      leg.innerHTML =
        '<span><i class="acoustic-key compression"></i>Sabine decay &amp; 125–4k bars</span>' +
        '<span><i class="acoustic-key reflection"></i>Eyring decay &amp; early spikes</span>' +
        '<span><i class="acoustic-key listener"></i>50 ms Haas fusion / 1.2s goal</span>';
    } else if (activeView === 'modes') {
      leg.innerHTML =
        '<span><i class="acoustic-key source"></i>Source (drag)</span>' +
        '<span><i class="acoustic-key listener"></i>Listener (drag)</span>' +
        '<span><i class="acoustic-key compression"></i>+ Phase lobe</span>' +
        '<span><i class="acoustic-key reflection"></i>− Phase lobe</span>' +
        '<span><i class="acoustic-key node"></i>3D Node plane</span>';
    } else {
      leg.innerHTML =
        '<span><i class="acoustic-key source"></i>Source (drag)</span>' +
        '<span><i class="acoustic-key listener"></i>Listener (drag)</span>' +
        '<span><i class="acoustic-key compression"></i>Direct &amp; D<sub>c</sub></span>' +
        '<span><i class="acoustic-key reflection"></i>Ceiling / Wall bounce</span>';
    }
  }

  function updateModeReadout(state) {
    var m = state.m, mode = state.mode;
    var sourceAmp = Math.abs(Model.pressure3D(mode, pos.sx, pos.sy, m.earFrac));
    var listenerAmp = Math.abs(Model.pressure3D(mode, pos.lx, pos.ly, m.earFrac));
    var o = $('mode-readout');
    if (!o) return;
    o.className = 'te-readout ' + (listenerAmp < 0.2 ? 'warn' : '');
    o.innerHTML = '<strong>' + mode.frequency.toFixed(1) + ' Hz ' + mode.kind + ' mode (' + mode.nx + ', ' + mode.ny + ', ' + mode.nz + ').</strong> ' +
      'Source excitation: ' + Math.round(sourceAmp * 100) + '%. Listener pressure: ' + Math.round(listenerAmp * 100) + '%. ' +
      (sourceAmp < 0.2 ? 'Source sits near a node. ' : sourceAmp > 0.8 ? 'Source sits near an antinode. ' : '') +
      (listenerAmp < 0.2 ? 'Listener is in a nodal null.' : listenerAmp > 0.8 ? 'Listener is in a pressure peak (corner/wall buildup).' : 'Click L → Node or L → Corner to compare.');
  }

  function update() {
    var state = refreshState();
    var m = state.m, mode = state.mode;

    $('length-out').value = m.l + ' m';
    $('width-out').value = m.w + ' m';
    $('height-out').value = m.h + ' m';
    $('panels-out').value = m.panels + '%';
    $('curtains-out').value = m.curtains + '%';
    $('baffles-out').value = m.baffles + '%';
    $('audience-out').value = m.aud + '%';
    $('frequency-out').value = state.target.toFixed(1).replace(/\.0$/, '') + ' Hz';
    $('source-position-out').value = Math.round(pos.sx * 100) + '%';
    $('listener-position-out').value = Math.round(pos.lx * 100) + '%';

    $('rt60').textContent = m.rt.toFixed(2) + ' s';
    if ($('critical-dist')) $('critical-dist').textContent = m.criticalDistance.toFixed(1) + ' m';
    $('volume').textContent = Math.round(m.V) + ' m³';
    if ($('ratio-badge')) {
      $('ratio-badge').textContent = m.roomRatio.label + ' (' + m.roomRatio.text + ')';
      $('ratio-badge').className = m.roomRatio.status === 'clustered' ? 'ra-warn-text' : 'ra-good-text';
    }
    if ($('schroeder-out')) $('schroeder-out').textContent = Math.round(m.schroederHz) + ' Hz';
    $('nearest-mode').textContent = mode.frequency.toFixed(1) + ' Hz (' + mode.nx + ',' + mode.ny + ',' + mode.nz + ')';

    var smallStudio = m.V < 200;
    var rating, cls, msg;
    if (smallStudio && m.rt >= 0.18 && m.rt <= 0.45) {
      rating = 'Studio (' + (m.c50Db >= 0 ? '+' : '') + m.c50Db.toFixed(0) + ' dB)';
      cls = 'good';
      msg = '<strong>Tight studio (' + m.rt.toFixed(2) + ' s, C50 ' + m.c50Db.toFixed(1) + ' dB).</strong> Controlled reflections; ' + (m.bassRatio > 1.35 ? 'add deep baffles to trim 125 Hz boom.' : 'balanced octave decay.');
    } else if (m.rt < 0.22) {
      rating = 'Very dry';
      cls = 'warn';
      msg = '<strong>Very dry (' + m.rt.toFixed(2) + ' s).</strong> Extremely dead room; speech can feel unnaturally close in large spaces.';
    } else if (m.rt <= 1.2) {
      rating = 'Clear (' + (m.c50Db >= 0 ? '+' : '') + m.c50Db.toFixed(0) + ' dB)';
      cls = 'good';
      msg = '<strong>Speech-friendly (' + m.rt.toFixed(2) + ' s, D/R ' + (m.drDb >= 0 ? '+' : '') + m.drDb.toFixed(1) + ' dB).</strong> ' + (m.directDist > m.criticalDistance ? 'Listener is past D<sub>c</sub> (' + m.criticalDistance.toFixed(1) + ' m)—move closer for drier speech.' : 'Listener sits inside D<sub>c</sub> for crisp articulation.');
    } else if (m.rt <= 2.2) {
      rating = 'Reverberant';
      cls = 'warn';
      msg = '<strong>Long decay (' + m.rt.toFixed(2) + ' s, Eyring ' + m.rtEyring.toFixed(2) + ' s).</strong> Symphonic warmth, but rapid speech syllables smear.';
    } else {
      rating = 'Too live';
      cls = 'bad';
      msg = '<strong>Intelligibility risk (' + m.rt.toFixed(2) + ' s).</strong> ' + (m.slapEchoRisk ? 'Slapback echo > 50 ms detected! ' : '') + 'Add audience, curtains, or panels.';
    }
    $('rating').textContent = rating;

    var o = $('acoustic-readout');
    if (o) {
      o.className = 'te-readout ra-readout ' + cls;
      o.innerHTML = msg;
    }

    var costText = '$' + m.cost.toLocaleString();
    $('budget').textContent = costText;
    if ($('wb-budget')) $('wb-budget').textContent = costText;

    updateModeReadout(state);
    syncRoomAudio(state);
    draw();
  }

  function applyPreset(name) {
    var vals = Model.PRESETS[name];
    if (!vals) return;
    ['length', 'width', 'height', 'panels', 'curtains', 'baffles', 'audience'].forEach(function (id, i) {
      $(id).value = vals[i];
    });
    update();
  }

  function stepMode(delta) {
    var state = cached || refreshState();
    var modes = state.modes.filter(function (md) { return md.frequency >= 20 && md.frequency <= 300; });
    if (!modes.length) return;
    var idx = 0;
    var bestDiff = Infinity;
    for (var i = 0; i < modes.length; i++) {
      var d = Math.abs(modes[i].frequency - state.target);
      if (d < bestDiff) { bestDiff = d; idx = i; }
    }
    var nextIdx = Math.max(0, Math.min(modes.length - 1, idx + delta));
    if (nextIdx === idx) nextIdx = Math.max(0, Math.min(modes.length - 1, idx + (delta > 0 ? 1 : -1)));
    $('frequency').value = modes[nextIdx].frequency.toFixed(1);
    if (activeView !== 'modes') setView('modes');
    else update();
  }

  // Event wiring
  document.querySelectorAll('.te-wb-tab[data-view]').forEach(function (tab, index, all) {
    tab.addEventListener('click', function () {
      setView(tab.getAttribute('data-view'));
    });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var next = all[(index + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
        next.focus();
        setView(next.getAttribute('data-view'));
      }
    });
  });

  $('preset').addEventListener('change', function (e) { applyPreset(e.target.value); });
  if ($('mode-filter')) $('mode-filter').addEventListener('change', update);
  ['length', 'width', 'height', 'panels', 'curtains', 'baffles', 'audience', 'frequency'].forEach(function (id) {
    $(id).addEventListener('input', update);
  });
  $('source-position').addEventListener('input', function (e) {
    pos.sx = Number(e.target.value) / 100;
    update();
  });
  $('listener-position').addEventListener('input', function (e) {
    pos.lx = Number(e.target.value) / 100;
    update();
  });

  if ($('ra-prev-mode')) $('ra-prev-mode').addEventListener('click', function () { stepMode(-1); });
  if ($('ra-next-mode')) $('ra-next-mode').addEventListener('click', function () { stepMode(1); });

  if ($('ra-clap-btn')) $('ra-clap-btn').addEventListener('click', playClap);
  if ($('ra-audition-src')) {
    $('ra-audition-src').addEventListener('change', function (e) {
      if (audioSys) startAuditionBuffer(e.target.value);
      update();
    });
  }
  if ($('ra-speech-btn')) {
    $('ra-speech-btn').addEventListener('click', function () {
      auditionOn = !auditionOn;
      if (auditionOn) { ensureAudio(); if (audioSys) audioSys.resume(); }
      $('ra-speech-btn').setAttribute('aria-pressed', auditionOn ? 'true' : 'false');
      $('ra-speech-btn').classList.toggle('audio-on', auditionOn);
      $('ra-speech-btn').textContent = auditionOn ? '🔇 Stop Audio' : '▶ Audition';
      update();
    });
  }
  if ($('ra-mode-tone-btn')) {
    $('ra-mode-tone-btn').addEventListener('click', function () {
      modeToneOn = !modeToneOn;
      if (modeToneOn) {
        ensureAudio();
        if (audioSys) audioSys.resume();
        if (activeView !== 'modes') setView('modes');
      }
      $('ra-mode-tone-btn').setAttribute('aria-pressed', modeToneOn ? 'true' : 'false');
      $('ra-mode-tone-btn').classList.toggle('audio-on', modeToneOn);
      $('ra-mode-tone-btn').textContent = modeToneOn ? '🔇 Stop Mode' : '🔊 Mode Tone';
      update();
    });
  }
  if ($('ra-dry-btn')) {
    $('ra-dry-btn').addEventListener('click', function () {
      dryBypass = !dryBypass;
      $('ra-dry-btn').setAttribute('aria-pressed', dryBypass ? 'true' : 'false');
      $('ra-dry-btn').textContent = dryBypass ? 'Dry Bypass: ON' : 'In-Room: ON';
      update();
    });
  }
  if ($('ra-corner-btn')) {
    $('ra-corner-btn').addEventListener('click', function () {
      pos.lx = 0.04; pos.ly = 0.04;
      $('listener-position').value = 4;
      if (activeView !== 'modes') setView('modes');
      else update();
    });
  }
  if ($('ra-node-btn')) {
    $('ra-node-btn').addEventListener('click', function () {
      var state = cached || refreshState();
      var pt = Model.findNodePoint(state.mode, pos);
      pos.lx = pt.lx; pos.ly = pt.ly;
      $('listener-position').value = Math.round(pos.lx * 100);
      if (activeView !== 'modes') setView('modes');
      else update();
    });
  }
  if ($('ra-sweet-btn')) {
    $('ra-sweet-btn').addEventListener('click', function () {
      pos.lx = 0.38; pos.ly = 0.50;
      $('listener-position').value = 38;
      update();
    });
  }

  function loadGym() {
    $('preset').value = 'gym';
    applyPreset('gym');
  }
  $('load-gym').addEventListener('click', loadGym);
  if ($('wb-load-gym')) $('wb-load-gym').addEventListener('click', loadGym);

  function checkDesign() {
    var m = (cached || refreshState()).m;
    var res = Model.evaluateGymChallenge(m);
    var o = $('design-readout');
    o.className = 'te-readout ' + (res.pass ? 'good' : 'bad');
    if (!res.gymSize) {
      o.innerHTML = '<strong>Keep the room gymnasium-sized (34 × 24 × 11 m).</strong> Shrinking the room cheats the volume problem!';
    } else if (res.pass) {
      o.innerHTML = '<strong>Design accepted!</strong> RT60 = ' + m.rt.toFixed(2) + ' s for $' + m.cost.toLocaleString() + '. Bass ratio: ' + m.bassRatio.toFixed(2) + ' · C50: ' + m.c50Db.toFixed(1) + ' dB.';
    } else {
      o.innerHTML = '<strong>Keep iterating.</strong> ' + (!res.rtOk ? 'RT60 (' + m.rt.toFixed(2) + ' s) exceeds 1.20 s. ' : '') + (!res.costOk ? 'Cost ($' + m.cost.toLocaleString() + ') exceeds $8,000.' : '');
    }
    if ($('wb-gym-status')) {
      $('wb-gym-status').textContent = res.pass ? '✓ Gym solved (' + m.rt.toFixed(2) + ' s)' : (!res.gymSize ? 'Reset gym size' : 'Goal: ≤1.2s / $8k');
    }
    if ($('gym-efficiency')) {
      var spk = res.sabinsPer1k;
      $('gym-efficiency').innerHTML = '<strong>Sabin value per $1,000 in this room:</strong> Audience (~' + spk.audience + ' sabins), Curtains (~' + spk.curtains + '), Wall panels (~' + spk.panels + '), Baffles (~' + spk.baffles + '). Open <strong>3. Decay &amp; Octave RT60</strong> to inspect bass vs. treble balance.';
    }
  }
  $('check-design').addEventListener('click', checkDesign);
  if ($('wb-check-gym')) $('wb-check-gym').addEventListener('click', checkDesign);

  // Diagnostics Quiz Wiring
  var quizNotes = [
    'Correct! Center room sits on odd-mode pressure nulls while corners sum every axial, tangential, and oblique mode.',
    'Correct! Thin curtains damp 2–4 kHz highs while leaving 125–250 Hz lows ringing—visible immediately in the Octave RT60 bars.',
    'Correct! Reflections arriving past ~50 ms stand apart as a slapback echo rather than fusing with direct sound.',
    'Correct! Seated audience absorption ($500 max) plus heavy curtains/panels lowers RT60 most per dollar while preserving full gym size.'
  ];
  document.querySelectorAll('.ra-quiz-item').forEach(function (item) {
    var idx = Number(item.getAttribute('data-quiz')) || 0;
    var buttons = item.querySelectorAll('.te-check button');
    var feedback = item.querySelector('.ra-quiz-feedback');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ok = btn.getAttribute('data-correct') === 'true';
        buttons.forEach(function (b) { b.classList.remove('correct', 'wrong'); });
        btn.classList.add(ok ? 'correct' : 'wrong');
        if (feedback) {
          feedback.className = 'ra-quiz-feedback ' + (ok ? 'is-good' : 'is-bad');
          feedback.textContent = ok ? quizNotes[idx] : 'Not quite—check the simulation view above and try another diagnosis.';
        }
      });
    });
  });

  if (window.SimKit && SimKit.loop) {
    SimKit.loop(function (dt) {
      simClock += dt;
      draw();
    }, { el: canvas, maxDt: 0.05 });
  }
  document.addEventListener('creation-app-resize', function () {
    if (fit) fit.resize();
    draw();
  });
  document.addEventListener('visibilitychange', function () { update(); });

  updateLegend();
  update();
})();
