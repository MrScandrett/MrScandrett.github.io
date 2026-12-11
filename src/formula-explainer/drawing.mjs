import { SUB_MAP } from "./symbols.mjs";
import { fmtNum } from "./format.mjs";
import { flowRegime, formatSpeed, computeStokes } from "./stokes.mjs";

var CANVAS_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function canvasFont(size, bold) {
  return (bold ? '600 ' : '') + size + 'px ' + CANVAS_SANS;
}

// fillText that draws "v_t" / "ρₛ" with a lowered, smaller subscript. Returns the drawn width.
function drawMathText(ctx, text, x, y) {
  var src = String(text).replace(/[₀₁₂₃₄₅₆₇₈₉ₛᵢₒᵣₜₓᵧₙₐₑₖₘₚₕₗ]/g, function (c) { return '_' + (SUB_MAP[c] || c); });
  var parts = src.split(/_([a-z]{3,}|[A-Za-z0-9])/);
  var font = ctx.font;
  var m = font.match(/(\d+(?:\.\d+)?)px/);
  var size = m ? parseFloat(m[1]) : 12;
  var subFont = font.replace(/(\d+(?:\.\d+)?)px/, (size * 0.74).toFixed(1) + 'px');
  var widths = parts.map(function (part, i) {
    ctx.font = i % 2 ? subFont : font;
    return part ? ctx.measureText(part).width : 0;
  });
  var total = widths.reduce(function (a, b) { return a + b; }, 0);
  var align = ctx.textAlign;
  var cx = align === 'right' || align === 'end' ? x - total : align === 'center' ? x - total / 2 : x;
  ctx.textAlign = 'left';
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    ctx.font = i % 2 ? subFont : font;
    ctx.fillText(parts[i], cx, i % 2 ? y + size * 0.28 : y);
    cx += widths[i];
  }
  ctx.font = font;
  ctx.textAlign = align;
  return total;
}

// The graph for a physics-pack symbol: the formula itself, worked out across the slider's range.
function drawCalcCurve(ctx, w, h, plot, st, accent, ghosts) {
  var padL = 40, padR = 22, padT = 36, padB = 30;
  var pw = w - padL - padR, ph = h - padT - padB;
  var N = 64, ys = [], lo = 0, hi = 0, i, x;
  var probe = {};
  Object.keys(st).forEach(function (k) { probe[k] = st[k]; });
  for (i = 0; i <= N; i++) {
    probe[plot.param] = plot.min + (i / N) * (plot.max - plot.min);
    var y = plot.f(probe);
    ys.push(y);
    if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  if (hi - lo < 1e-12) hi = lo + 1;
  function px(v) { return padL + ((v - plot.min) / (plot.max - plot.min)) * pw; }
  function py(v) { return padT + ph - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (ph - 8); }

  plotTitle(ctx, 'How ' + plot.y + ' changes with ' + plot.x, padL);
  plotAxes(ctx, padL, padT, pw, ph, plot.x + (plot.xu ? ' (' + plot.xu + ')' : '') + ' →', plot.y + (plot.yu ? ' (' + plot.yu + ')' : '') + ' →');
  if (lo < 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
    ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(padL, py(0)); ctx.lineTo(padL + pw, py(0)); ctx.stroke();
    ctx.restore();
    plotNote(ctx, '0', padL + 4, py(0) - 4, 'rgba(203, 213, 225, 0.8)');
  }
  ctx.beginPath();
  var started = false;
  for (i = 0; i <= N; i++) {
    if (!isFinite(ys[i])) { started = false; continue; }
    x = plot.min + (i / N) * (plot.max - plot.min);
    if (started) ctx.lineTo(px(x), py(ys[i])); else ctx.moveTo(px(x), py(ys[i]));
    started = true;
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  (ghosts || []).forEach(function (g) {
    probe[plot.param] = g.v;
    var gy = plot.f(probe);
    if (!isFinite(gy)) return;
    ctx.beginPath();
    ctx.arc(px(g.v), py(gy), 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // right beside the dot the ring is enough; a mark there would sit on the label
    if (Math.abs(px(g.v) - px(Math.min(plot.max, Math.max(plot.min, st[plot.param])))) < 18) return;
    ctx.font = canvasFont(10.5);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText(g.mark, px(g.v), Math.max(padT + 10, py(gy) - 9));
  });
  var cur = Math.min(plot.max, Math.max(plot.min, st[plot.param]));
  probe[plot.param] = cur;
  var yc = plot.f(probe);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(px(cur), padT + ph);
  ctx.lineTo(px(cur), py(yc));
  ctx.lineTo(padL, py(yc));
  ctx.stroke();
  ctx.setLineDash([]);
  plotDot(ctx, px(cur), py(yc));
  var label = plot.y + ' = ' + fmtNum(yc) + (plot.yu ? ' ' + plot.yu : '');
  ctx.font = canvasFont(12, true);
  var lw = ctx.measureText(label).width;
  plotNote(ctx, label, Math.max(padL + 6, Math.min(px(cur) + 10, padL + pw - lw)), Math.max(padT + 12, py(yc) - 10), '#f8fafc');
}

/* ------------------------------------------------------------------------
   Interactive Software-Projected 3D + 2D Canvas Renderer
   ------------------------------------------------------------------------ */
function project3D(x, y, z, yaw, pitch, cx, cy, scale) {
  var cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  var x1 = x * cosY + z * sinY;
  var z1 = -x * sinY + z * cosY;
  var cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  var y2 = y * cosP - z1 * sinP;
  var z2 = y * sinP + z1 * cosP;
  var dist = 5.4;
  var f = dist / Math.max(1.2, dist + z2);
  return { x: cx + x1 * scale * f, y: cy + y2 * scale * f, z: z2, s: f };
}

function drawArrow2D(ctx, x1, y1, x2, y2, color, width, label, labelSide) {
  var dx = x2 - x1, dy = y2 - y1;
  var len = Math.hypot(dx, dy);
  if (len < 4) return;
  var ux = dx / len, uy = dy / len;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width || 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  var head = Math.min(11, len * 0.35);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - ux * head - uy * head * 0.48, y2 - uy * head + ux * head * 0.48);
  ctx.lineTo(x2 - ux * head + uy * head * 0.48, y2 - uy * head - ux * head * 0.48);
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = canvasFont(12, true);
    ctx.textAlign = labelSide === 'left' ? 'right' : 'left';
    drawMathText(ctx, label, labelSide === 'left' ? x2 - 8 : x2 + 8, y2 + 4);
  }
  ctx.restore();
}

function drawShadedSphere(ctx, cx, cy, rad, baseColor, highlightColor) {
  var grad = ctx.createRadialGradient(cx - rad * 0.34, cy - rad * 0.34, rad * 0.12, cx, cy, rad);
  grad.addColorStop(0, highlightColor || '#f8fafc');
  grad.addColorStop(0.45, baseColor);
  grad.addColorStop(1, '#0f172a');
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
}

function drawStokes3D(ctx, w, h, t, yaw, pitch, vType, st, accent) {
  // The drag-law formula sets the speed directly and has no densities or gravity.
  var dragOnly = st.v !== undefined;
  if (dragOnly) st = { r: st.r, eta: st.eta, v: st.v, rhoS: 2500, rhoF: 1260, g: 9.81 };
  var res = computeStokes(st);
  if (dragOnly) res.vt = st.v;
  var cx = w * 0.5;
  var cy = h * 0.52;
  var scale = Math.min(w, h) * 0.3;

  // Fluid glass column rings in 3D
  var ringsY = [-1.35, -0.45, 0.45, 1.35];
  var fluidHex = st.eta > 5 ? 'rgba(245, 158, 11, 0.22)' : st.eta > 0.5 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(147, 197, 253, 0.22)';
  ctx.lineWidth = 1.3;
  for (var ri = 0; ri < ringsY.length; ri++) {
    ctx.beginPath();
    for (var a = 0; a <= 32; a++) {
      var ang = (a / 32) * Math.PI * 2;
      var p = project3D(Math.cos(ang) * 0.95, ringsY[ri], Math.sin(ang) * 0.95, yaw, pitch, cx, cy, scale);
      if (a === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = vType === 'stokes-buoyancy' && (ri === 1 || ri === 2) ? '#fbbf24' : 'rgba(148, 163, 184, 0.35)';
    ctx.stroke();
  }

  // Vertical column rails
  var railAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  for (var ra = 0; ra < railAngles.length; ra++) {
    var pTop = project3D(Math.cos(railAngles[ra]) * 0.95, -1.35, Math.sin(railAngles[ra]) * 0.95, yaw, pitch, cx, cy, scale);
    var pBot = project3D(Math.cos(railAngles[ra]) * 0.95, 1.35, Math.sin(railAngles[ra]) * 0.95, yaw, pitch, cx, cy, scale);
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.stroke();
  }

  // Concentric viscous shear shells when inspecting 9 or eta or drag
  var sphereY = 0;
  var normR = 0.26 + ((st.r - 0.5) / 5.5) * 0.32;
  var spCenter = project3D(0, sphereY, 0, yaw, pitch, cx, cy, scale);
  var spRad = normR * scale * spCenter.s;

  if (vType === 'stokes-viscosity' || vType === 'stokes-geometry' || vType === 'stokes-drag') {
    var layers = 3;
    for (var l = 1; l <= layers; l++) {
      ctx.beginPath();
      var lRad = normR + l * 0.16;
      for (var k = 0; k <= 32; k++) {
        var th = (k / 32) * Math.PI * 2 + t * (0.6 / Math.max(0.2, st.eta));
        var lp = project3D(Math.cos(th) * lRad, sphereY + Math.sin(th * 2) * 0.04, Math.sin(th) * lRad, yaw, pitch, cx, cy, scale);
        if (k === 0) ctx.moveTo(lp.x, lp.y); else ctx.lineTo(lp.x, lp.y);
      }
      ctx.strokeStyle = vType === 'stokes-viscosity' ? 'rgba(244, 114, 182, ' + (0.75 - l * 0.16) + ')' : 'rgba(52, 211, 153, ' + (0.65 - l * 0.15) + ')';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Displaced buoyancy volume halo if highlighting ρ_f or −
  if (vType === 'stokes-buoyancy') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(spCenter.x, spCenter.y, spRad * 1.38, 0, Math.PI * 2);
    ctx.fillStyle = fluidHex;
    ctx.strokeStyle = '#fbbf24';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Motion streamlines flowing past sphere (direction flips if rhoS < rhoF!)
  var dir = res.dRho >= 0 ? -1 : 1; // Fluid flows opposite sphere direction
  var speed = Math.min(2.2, Math.max(0.18, Math.log1p(Math.abs(res.vt) * 80) * 0.5));
  for (var fl = -2; fl <= 2; fl++) {
    if (fl === 0) continue;
    var offset = ((t * speed * dir + fl * 0.37) % 2.4 + 2.4) % 2.4 - 1.2;
    var xOff = fl * 0.28;
    var bend = Math.exp(-offset * offset * 2.5) * (fl > 0 ? 0.22 : -0.22);
    var fp1 = project3D(xOff + bend, offset, 0, yaw, pitch, cx, cy, scale);
    var fp2 = project3D(xOff + bend * 0.7, offset + 0.18 * dir, 0, yaw, pitch, cx, cy, scale);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fp1.x, fp1.y);
    ctx.lineTo(fp2.x, fp2.y);
    ctx.stroke();
  }

  // Core sphere
  var denseNorm = Math.min(1, Math.max(0, (st.rhoS - 700) / 7300));
  var spColor = vType === 'stokes-radius' ? '#a78bfa' : vType === 'stokes-density-sphere' ? '#fbbf24' : 'rgb(' + Math.round(96 + denseNorm * 140) + ',' + Math.round(165 - denseNorm * 50) + ',240)';
  drawShadedSphere(ctx, spCenter.x, spCenter.y, spRad, spColor, '#f8fafc');

  // Radius caliper when r is the active symbol
  if (vType === 'stokes-radius') {
    drawArrow2D(ctx, spCenter.x, spCenter.y, spCenter.x + spRad, spCenter.y, '#ede9fe', 2.2);
  }

  if (dragOnly) {
    var dragMn = 6 * Math.PI * st.eta * (st.r * 1e-3) * st.v * 1000;
    var fLen = Math.min(h * 0.34, 10 + Math.sqrt(dragMn) * h * 0.035);
    drawArrow2D(ctx, spCenter.x + spRad + 14, spCenter.y - 18, spCenter.x + spRad + 14, spCenter.y + 18, '#cbd5e1', 2.2, 'Motion');
    drawArrow2D(ctx, spCenter.x, spCenter.y - spRad, spCenter.x, spCenter.y - spRad - fLen, '#f472b6', 4, 'Drag', 'left');
    ctx.textAlign = 'left';
    ctx.font = canvasFont(13, true);
    ctx.fillStyle = '#f8fafc';
    drawMathText(ctx, 'Drag = ' + dragMn.toFixed(2) + ' mN', 12, 22);
    ctx.font = canvasFont(12);
    ctx.fillStyle = '#cbd5e1';
    drawMathText(ctx, 'r = ' + st.r.toFixed(1) + ' mm    η = ' + st.eta.toFixed(2) + ' Pa·s    v = ' + st.v.toFixed(2) + ' m/s', 12, h - 12);
    return;
  }

  // Force arrows drawn to scale with each other: at a steady speed, weight = buoyancy + drag.
  var wLen = st.g > 0 ? h * 0.24 * (0.25 + 0.75 * Math.min(1, st.g / 15)) : 0;
  var bLen = wLen * Math.min(1.35, st.rhoF / st.rhoS);
  var dLen = wLen - bLen; // negative when the sphere rises: drag then points down
  var gap = Math.max(12, spRad * 0.55);
  var emph = vType === 'stokes-gravity' || vType === 'stokes-density-sphere' ? 'w'
    : vType === 'stokes-buoyancy' ? 'b'
      : vType === 'stokes-viscosity' || vType === 'stokes-drag' ? 'd' : '';
  drawArrow2D(ctx, spCenter.x, spCenter.y + spRad, spCenter.x, spCenter.y + spRad + wLen, '#fbbf24', emph === 'w' ? 4.2 : 2.6, 'Weight', 'left');
  drawArrow2D(ctx, spCenter.x - gap, spCenter.y - spRad * 0.8, spCenter.x - gap, spCenter.y - spRad * 0.8 - bLen, '#38bdf8', emph === 'b' ? 4.2 : 2.6, 'Buoyancy', 'left');
  if (dLen >= 0) {
    drawArrow2D(ctx, spCenter.x + gap, spCenter.y - spRad * 0.8, spCenter.x + gap, spCenter.y - spRad * 0.8 - dLen, '#f472b6', emph === 'd' ? 4.2 : 2.6, 'Drag');
  } else {
    drawArrow2D(ctx, spCenter.x + gap, spCenter.y + spRad * 0.8, spCenter.x + gap, spCenter.y + spRad * 0.8 - dLen, '#f472b6', emph === 'd' ? 4.2 : 2.6, 'Drag');
  }

  // Read-out
  ctx.textAlign = 'left';
  ctx.font = canvasFont(13, true);
  ctx.fillStyle = '#f8fafc';
  drawMathText(ctx, res.dRho === 0 || st.g <= 0
    ? 'Floating in place'
    : (res.dRho > 0 ? 'Sinking' : 'Rising') + ' at ' + formatSpeed(Math.abs(res.vt)), 12, 22);
  ctx.font = canvasFont(12);
  ctx.fillStyle = '#cbd5e1';
  drawMathText(ctx, 'r = ' + st.r.toFixed(1) + ' mm    η = ' + st.eta.toFixed(2) + ' Pa·s', 12, h - 12);
}

function plotAxes(ctx, padL, padT, pw, ph, xLabel, yLabel) {
  ctx.save();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + ph);
  ctx.lineTo(padL + pw, padT + ph);
  ctx.stroke();
  ctx.font = canvasFont(12);
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'right';
  if (xLabel) drawMathText(ctx, xLabel, padL + pw, padT + ph + 19);
  if (yLabel) {
    ctx.translate(padL - 10, padT);
    ctx.rotate(-Math.PI / 2);
    drawMathText(ctx, yLabel, 0, 0);
  }
  ctx.restore();
}

function plotTitle(ctx, text, x) {
  ctx.save();
  ctx.font = canvasFont(13, true);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  drawMathText(ctx, text, x, 21);
  ctx.restore();
}

function plotDot(ctx, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0b1220';
  ctx.stroke();
  ctx.restore();
}

function plotNote(ctx, text, x, y, color) {
  ctx.save();
  ctx.font = canvasFont(12, true);
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  drawMathText(ctx, text, x, y);
  ctx.restore();
}

function drawStokes2D(ctx, w, h, vType, st) {
  var padL = 40, padR = 18, padT = 36, padB = 30;
  var pw = w - padL - padR, ph = h - padT - padB;

  if (st.v !== undefined) {
    // Drag law: every factor is to the first power, so each graph is a straight line.
    var axis = vType === 'stokes-viscosity' ? { name: 'viscosity η', val: st.eta, max: 12 }
      : vType === 'stokes-radius' ? { name: 'radius r', val: st.r, max: 6 }
        : { name: 'speed v', val: st.v, max: 0.5 };
    plotTitle(ctx, 'Drag against ' + axis.name, padL);
    plotAxes(ctx, padL, padT, pw, ph, axis.name + ' →', 'drag F_d →');
    ctx.beginPath();
    ctx.moveTo(padL, padT + ph);
    ctx.lineTo(padL + pw, padT + 8);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    var fr = Math.min(1, Math.max(0, axis.val / axis.max));
    plotDot(ctx, padL + fr * pw, padT + ph - fr * (ph - 8));
    plotNote(ctx, 'A straight line: double it, double the drag', padL + 12, padT + 18, '#f9a8d4');
    return;
  }
  var res = computeStokes(st);

  if (vType === 'stokes-radius') {
    plotTitle(ctx, 'Fall speed against radius', padL);
    plotAxes(ctx, padL, padT, pw, ph, 'radius r →', 'speed v_t →');
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var rVal = 0.5 + (i / 40) * 5.5;
      var px = padL + (i / 40) * pw;
      var py = padT + ph - ((rVal * rVal) / 36.0) * ph;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    plotDot(ctx, padL + ((st.r - 0.5) / 5.5) * pw, padT + ph - ((st.r * st.r) / 36.0) * ph);
    plotNote(ctx, '2 × r gives 4 × v_t', padL + 12, padT + 18, '#d8b4fe');
  } else if (vType === 'stokes-viscosity') {
    plotTitle(ctx, 'Fall speed against viscosity', padL);
    plotAxes(ctx, padL, padT, pw, ph, 'viscosity η →', 'speed v_t →');
    ctx.beginPath();
    for (var e = 0; e <= 48; e++) {
      var etaVal = 0.25 + (e / 48) * 11.75;
      var ex = padL + (e / 48) * pw;
      var ey = padT + ph - Math.min(1, 0.25 / etaVal) * ph;
      if (e === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
    }
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    var etaC = Math.max(0.25, st.eta);
    plotDot(ctx, padL + ((etaC - 0.25) / 11.75) * pw, padT + ph - Math.min(1, 0.25 / etaC) * ph);
    plotNote(ctx, '2 × η gives ½ × v_t', padL + pw * 0.3, padT + 18, '#f9a8d4');
  } else if (vType === 'stokes-buoyancy' || vType === 'stokes-density-sphere') {
    plotTitle(ctx, 'Sink or float?', padL);
    plotAxes(ctx, padL, padT, pw, ph, 'ρ_s − ρ_f →', 'speed v_t →');
    var zeroY = padT + ph * 0.5, zeroX = padL + pw * 0.5;
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, zeroY);
    ctx.lineTo(padL + pw, zeroY);
    ctx.moveTo(zeroX, padT);
    ctx.lineTo(zeroX, padT + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(padL, padT + ph - 8);
    ctx.lineTo(padL + pw, padT + 8);
    ctx.stroke();
    var frac = Math.min(1, Math.max(0, (res.dRho + 3000) / 6000));
    plotDot(ctx, padL + frac * pw, padT + ph - 8 - frac * (ph - 16));
    plotNote(ctx, 'rises', padL + 10, zeroY + 18, '#7dd3fc');
    plotNote(ctx, 'sinks', zeroX + 10, zeroY - 8, '#fcd34d');
  } else if (vType === 'stokes-geometry') {
    var x0 = 16;
    var size = w < 330 ? 11 : 12.5;
    var step = Math.max(24, (h - 60) / 5);
    plotTitle(ctx, 'Where 2/9 comes from', x0);
    ctx.textAlign = 'left';
    ctx.font = canvasFont(size);
    ctx.fillStyle = '#7dd3fc';
    drawMathText(ctx, 'Pull down = (4/3) π r³ (ρ_s − ρ_f) g', x0, 34 + step);
    ctx.fillStyle = '#f9a8d4';
    drawMathText(ctx, 'Drag up = 6 π η r v_t', x0, 34 + step * 2);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, 34 + step * 2.5);
    ctx.lineTo(w - x0, 34 + step * 2.5);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    drawMathText(ctx, 'Set them equal and solve for v_t. The numbers give:', x0, 34 + step * 3.2);
    ctx.font = canvasFont(size + 3, true);
    ctx.fillStyle = '#6ee7b7';
    drawMathText(ctx, '(4/3) ÷ 6 = 4/18 = 2/9', x0, 34 + step * 4.2);
  } else {
    plotTitle(ctx, 'Speed levels off at v_t', padL);
    plotAxes(ctx, padL, padT, pw, ph, 'time →', 'speed →');
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, padT + 18);
    ctx.lineTo(padL + pw, padT + 18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    for (var k = 0; k <= 40; k++) {
      var xk = padL + (k / 40) * pw;
      var yk = padT + ph - (1 - Math.exp(-(k / 40) * 5)) * (ph - 18);
      if (k === 0) ctx.moveTo(xk, yk); else ctx.lineTo(xk, yk);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    plotNote(ctx, 'v_t = ' + formatSpeed(res.vt), padL + pw * 0.45, padT + 12, '#7dd3fc');
  }
}

function drawPipeFlow(ctx, w, h, t, yaw, pitch, is3D, st, accent) {
  var re = (st.rho * st.v * st.L) / Math.max(st.mu, 1e-5);
  var turb = Math.min(1, Math.max(0, (re - 1800) / 3000));
  if (!is3D) {
    var pad = 34;
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    plotTitle(ctx, 'Re = ' + Math.round(re) + ': ' + flowRegime(re), pad);
    ctx.font = canvasFont(12);
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'left';
    ctx.fillText('speed across the pipe: fastest in the middle, zero at the walls', pad, h - 12);
    var rows = 7;
    for (var r = 0; r < rows; r++) {
      var frac = (r / (rows - 1)) * 2 - 1;
      var y = pad + 14 + (r / (rows - 1)) * (h - pad * 2 - 28);
      var prof = (1 - frac * frac) * (1 - turb * 0.5) + (1 - Math.pow(Math.abs(frac), 6)) * (turb * 0.5);
      var arrowLen = Math.max(14, prof * (w - pad * 2 - 36));
      drawArrow2D(ctx, pad + 10, y, pad + 10 + arrowLen, y, turb > 0.5 ? '#f472b6' : '#38bdf8', 2.2);
    }
    return;
  }

  var cx = w * 0.5, cy = h * 0.55, sc = Math.min(w, h) * 0.32;
  // 3D Pipe rings along X (-1.4 .. +1.4)
  for (var rx = -1.3; rx <= 1.31; rx += 0.65) {
    ctx.beginPath();
    for (var a = 0; a <= 28; a++) {
      var ang = (a / 28) * Math.PI * 2;
      var rp = project3D(rx, Math.cos(ang) * 0.85, Math.sin(ang) * 0.85, yaw, pitch, cx, cy, sc);
      if (a === 0) ctx.moveTo(rp.x, rp.y); else ctx.lineTo(rp.x, rp.y);
    }
    ctx.strokeStyle = 'rgba(148,163,184,0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // Streamlines inside pipe
  for (var ly = -0.6; ly <= 0.61; ly += 0.3) {
    ctx.beginPath();
    for (var s = 0; s <= 24; s++) {
      var px = -1.35 + (s / 24) * 2.7;
      var wig = turb * Math.sin(px * 4.5 - t * 3 + ly * 7) * 0.22;
      var sp = project3D(px, ly + wig, wig * 0.6, yaw, pitch, cx, cy, sc);
      if (s === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
    }
    ctx.strokeStyle = turb > 0.45 ? '#f472b6' : accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  plotTitle(ctx, 'Re = ' + Math.round(re) + ': ' + flowRegime(re), 12);
}

function drawInverseSquare(ctx, w, h, yaw, pitch, is3D, st, accent) {
  var r = st.r || st.scale || 1.5;
  if (!is3D) {
    var pL = 40, pB = 30, pT = 36, pR = 18;
    var pw = w - pL - pR, ph = h - pT - pB;
    plotAxes(ctx, pL, pT, pw, ph, 'distance r →', 'strength →');
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var rv = 0.7 + (i / 40) * 3.3;
      var yv = Math.min(1, 0.49 / (rv * rv));
      var px = pL + (i / 40) * pw;
      var py = pT + ph - yv * ph;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = accent; ctx.lineWidth = 2.6; ctx.stroke();
    var rc = Math.min(4.0, Math.max(0.7, r));
    plotDot(ctx, pL + ((rc - 0.7) / 3.3) * pw, pT + ph - Math.min(1, 0.49 / (rc * rc)) * ph);
    plotTitle(ctx, 'Twice as far, a quarter as strong', pL);
    return;
  }
  var cx = w * 0.48, cy = h * 0.52, sc = Math.min(w, h) * 0.25;
  var shells = [0.65, Math.min(1.5, r * 0.75)];
  for (var sh = 0; sh < shells.length; sh++) {
    ctx.beginPath();
    for (var k = 0; k <= 32; k++) {
      var ang = (k / 32) * Math.PI * 2;
      var p = project3D(Math.cos(ang) * shells[sh], Math.sin(ang) * shells[sh] * 0.5, Math.sin(ang) * shells[sh] * 0.8, yaw, pitch, cx, cy, sc);
      if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = sh === 1 ? accent : 'rgba(148,163,184,0.5)';
    ctx.lineWidth = sh === 1 ? 2.2 : 1.4;
    ctx.stroke();
  }
  var c0 = project3D(0, 0, 0, yaw, pitch, cx, cy, sc);
  drawShadedSphere(ctx, c0.x, c0.y, 16, '#fbbf24', '#fef3c7');
  plotTitle(ctx, 'The same pull spread over a bigger sphere', 12);
}

function drawWaveOptics(ctx, w, h, yaw, pitch, is3D, st, accent) {
  var n1 = st.n1 || 1.0, n2 = st.n2 || 1.5, deg = st.deg || 38;
  var th1 = (deg * Math.PI) / 180;
  var sin2 = (n1 * Math.sin(th1)) / n2;
  var tir = sin2 > 1;
  var th2 = tir ? -th1 : Math.asin(sin2);

  if (!is3D) {
    var midY = h * 0.5, midX = w * 0.5;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(0, midY, w, midY);
    ctx.strokeStyle = 'rgba(148,163,184,0.5)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(midX, 16); ctx.lineTo(midX, h - 16); ctx.stroke();
    ctx.setLineDash([]);
    var L = Math.min(w, h) * 0.42;
    drawArrow2D(ctx, midX - Math.sin(th1) * L, midY - Math.cos(th1) * L, midX, midY, '#fbbf24', 2.5, 'θ₁=' + deg + '°');
    if (tir) {
      drawArrow2D(ctx, midX, midY, midX + Math.sin(th1) * L, midY - Math.cos(th1) * L, '#f472b6', 2.5, 'TIR!');
    } else {
      drawArrow2D(ctx, midX, midY, midX + Math.sin(th2) * L, midY + Math.cos(th2) * L, accent, 2.5, 'θ₂=' + (th2 * 180 / Math.PI).toFixed(1) + '°');
    }
    return;
  }

  var cx = w * 0.48, cy = h * 0.52, sc = Math.min(w, h) * 0.27;
  var corners = [[-1.3, 0, -0.9], [1.3, 0, -0.9], [1.3, 0, 0.9], [-1.3, 0, 0.9]].map(function (c) {
    return project3D(c[0], c[1], c[2], yaw, pitch, cx, cy, sc);
  });
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (var i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56,189,248,0.18)';
  ctx.strokeStyle = 'rgba(56,189,248,0.65)';
  ctx.fill(); ctx.stroke();
  var hit = project3D(0, 0, 0, yaw, pitch, cx, cy, sc);
  var src = project3D(-Math.sin(th1) * 1.2, -Math.cos(th1) * 1.2, 0, yaw, pitch, cx, cy, sc);
  var dst = tir
    ? project3D(Math.sin(th1) * 1.2, -Math.cos(th1) * 1.2, 0, yaw, pitch, cx, cy, sc)
    : project3D(Math.sin(th2) * 1.2, Math.cos(th2) * 1.2, 0, yaw, pitch, cx, cy, sc);
  drawArrow2D(ctx, src.x, src.y, hit.x, hit.y, '#fbbf24', 2.6, 'n₁=' + n1.toFixed(2));
  drawArrow2D(ctx, hit.x, hit.y, dst.x, dst.y, tir ? '#f472b6' : accent, 2.6, tir ? 'TIR!' : 'n₂=' + n2.toFixed(2));
}

function genericResponse(vType, k) {
  return vType === 'role-quadratic' ? k * k
    : vType === 'role-cubic' ? k * k * k
      : vType === 'role-inverse' ? 1 / k
        : vType === 'role-sqrt' ? Math.sqrt(k)
          : k;
}

var GENERIC_TITLES = {
  'role-quadratic': 'Squared: a strong effect',
  'role-cubic': 'Cubed: a very strong effect',
  'role-inverse': 'On the bottom: more means less',
  'role-sqrt': 'Square root: the effect tails off',
  'role-linear': 'In step with the result'
};

function drawBalance(ctx, w, h) {
  var bw = Math.min(110, w * 0.3), bh = Math.min(70, h * 0.36);
  var cy = h * 0.52, gap = 34;
  plotTitle(ctx, 'Both sides are always the same size', 16);
  ctx.save();
  ctx.lineWidth = 2;
  [[w / 2 - gap - bw, '#38bdf8', 'left side'], [w / 2 + gap, '#fbbf24', 'right side']].forEach(function (b) {
    ctx.strokeStyle = b[1];
    ctx.fillStyle = b[1] + '33';
    ctx.beginPath();
    ctx.rect(b[0], cy - bh / 2, bw, bh);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = canvasFont(12.5, true);
    ctx.textAlign = 'center';
    ctx.fillText(b[2], b[0] + bw / 2, cy + 4);
  });
  ctx.fillStyle = '#f8fafc';
  ctx.font = canvasFont(26, true);
  ctx.textAlign = 'center';
  ctx.fillText('=', w / 2, cy + 9);
  ctx.restore();
}

// 2D response curve for formulas outside the catalog: how the result reacts when one symbol is scaled.
function drawGenericScaling(ctx, w, h, vType, st, accent) {
  if (vType === 'role-balance') { drawBalance(ctx, w, h); return; }
  var k = st.scale || 1.0;
  var padL = 40, padR = 22, padT = 36, padB = 30;
  var pw = w - padL - padR, ph = h - padT - padB;
  var xMin = 0.25, xMax = 3.0;
  var yMax = Math.max(genericResponse(vType, xMin), genericResponse(vType, xMax));
  function px(x) { return padL + ((x - xMin) / (xMax - xMin)) * pw; }
  function py(x) { return padT + ph - Math.min(1, genericResponse(vType, x) / yMax) * (ph - 6); }

  plotTitle(ctx, GENERIC_TITLES[vType] || GENERIC_TITLES['role-linear'], padL);
  plotAxes(ctx, padL, padT, pw, ph, 'this symbol →', 'result →');
  ctx.beginPath();
  for (var i = 0; i <= 48; i++) {
    var x = xMin + (i / 48) * (xMax - xMin);
    if (i === 0) ctx.moveTo(px(x), py(x)); else ctx.lineTo(px(x), py(x));
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Hollow ring marks the starting point (× 1); the white dot follows the slider.
  ctx.beginPath();
  ctx.arc(px(1), py(1), 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  var kc = Math.min(xMax, Math.max(xMin, k));
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(px(kc), padT + ph);
  ctx.lineTo(px(kc), py(kc));
  ctx.lineTo(padL, py(kc));
  ctx.stroke();
  ctx.setLineDash([]);
  plotDot(ctx, px(kc), py(kc));
  var label = 'result × ' + genericResponse(vType, k).toFixed(2);
  ctx.font = canvasFont(12, true);
  var lw = ctx.measureText(label).width;
  var lx = Math.min(px(kc) + 10, padL + pw - lw);
  var ly = Math.max(padT + 12, py(kc) - 10);
  plotNote(ctx, label, lx, ly, '#f8fafc');
}

export {
  canvasFont, drawMathText, drawCalcCurve, drawArrow2D, plotAxes, plotTitle, plotDot,
  plotNote, drawStokes3D, drawStokes2D, drawPipeFlow, drawInverseSquare, drawWaveOptics,
  drawGenericScaling,
};
