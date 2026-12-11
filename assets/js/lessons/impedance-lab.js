/* Impedance lesson: the lab (impedance curve + phasor + V/I waves, speaker loads on an
 * amplifier, source → cable → input response with Listen/Ideal & Tone audio, guided challenges)
 * and the check-your-understanding questions.
 * Maths lives in impedance-model.js (tested in tests/impedance-model.test.mjs). */
(function () {
  'use strict';
  var M = window.ImpedanceModel;
  var root = document.getElementById('imp-workbench');
  if (!M || !root) return;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('imp-canvas');
  var COL = {
    bg: '#060a12', grid: 'rgba(255,255,255,0.07)', grid2: 'rgba(255,255,255,0.14)', text: '#dce2ea', muted: '#8d99ab',
    amber: '#f0b448', cyan: '#59c8d8', green: '#66d28a', red: '#ff766c', violet: '#b79cff'
  };
  var F_MIN = 20, F_MAX = 20000;

  var DEFAULTS = {
    view: 'curve',
    device: 'speaker', R: 8, L: 1, C: 100, speaker: 'woofer8', f: 1000,
    cab: 'woofer8', n: 2, wiring: 'parallel', ampMin: 4,
    source: 'pickup', input: 'hiz', cableType: 'std', cableM: 6,
    mission: 'sandbox',
    loadProbeF: null,
    cableProbeF: null
  };
  var state = Object.assign({}, DEFAULTS);
  var RATED_W8 = 500;
  var pinnedCurve = null;
  var pinnedCable = null;

  var view = SimKit.canvas2d(canvas, { onResize: function () { draw(); } });
  var t = 0;

  /* ── Formatting ────────────────────────────────────────────────────────── */
  function fmtOhm(z) {
    if (!isFinite(z)) return '–';
    if (z >= 1e6) return (z / 1e6).toFixed(z >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' MΩ';
    if (z >= 1000) return (z / 1000).toFixed(z >= 1e4 ? 0 : 1).replace(/\.0$/, '') + ' kΩ';
    if (z >= 100) return Math.round(z) + ' Ω';
    if (z >= 10) return z.toFixed(1).replace(/\.0$/, '') + ' Ω';
    return z.toFixed(2).replace(/0$/, '').replace(/\.$/, '') + ' Ω';
  }
  function fmtSignedOhm(x) {
    if (!isFinite(x)) return '–';
    if (Math.abs(x) < 0.005) return '0 Ω';
    return (x < 0 ? '−' : '+') + fmtOhm(Math.abs(x));
  }
  function fmtDeg(d) {
    var r = Math.round(d);
    if (r === 0) return '0°';
    return String(r).replace('-', '−') + '°';
  }
  function fmtHz(f) {
    if (f == null) return '–';
    if (f >= 1000) return (f / 1000).toFixed(f >= 10000 ? 1 : 2).replace(/\.?0+$/, '') + ' kHz';
    return Math.round(f) + ' Hz';
  }
  function fmtDb(d, sign) {
    if (!isFinite(d)) return '–';
    var s = d.toFixed(1);
    if (s === '-0.0') s = '0.0';
    return (sign && d > 0.05 ? '+' : '') + s.replace('-', '−') + ' dB';
  }
  function fmtL(mH) { return mH < 1 ? (mH * 1000).toFixed(0) + ' µH' : mH.toFixed(mH < 10 ? 2 : 1).replace(/\.?0+$/, '') + ' mH'; }
  function fmtC(uF) { return uF < 1 ? (uF * 1000).toFixed(0) + ' nF' : uF.toFixed(uF < 10 ? 1 : 0).replace(/\.0$/, '') + ' µF'; }

  /* log slider helpers: slider 0..1000 ↔ value between a and b */
  function fromLog(v, a, b) { return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * v / 1000); }
  function toLog(x, a, b) { return Math.round(1000 * (Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a))); }

  /* ── Model access ─────────────────────────────────────────────────────── */
  function devParams() { return { R: state.R, L: state.L / 1000, C: state.C / 1e6, speaker: state.speaker }; }
  function devZ(f) { return M.deviceZ(state.device, devParams(), f); }
  function cablePfPerM() { return (M.CABLE_TYPES[state.cableType] || M.CABLE_TYPES.std).pfPerM; }
  function chainOpts() { return { source: state.source, input: state.input, cableM: state.cableM, cablePfPerM: cablePfPerM() }; }

  /* ── Plot frame helpers ───────────────────────────────────────────────── */
  function plotBox(x, y, w, h) {
    return {
      x: x, y: y, w: w, h: h,
      fx: function (f) { return x + w * (Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN)); },
      xf: function (px) { return F_MIN * Math.pow(F_MAX / F_MIN, Math.min(1, Math.max(0, (px - x) / w))); }
    };
  }
  function freqGrid(ctx, P) {
    ctx.save();
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = COL.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    var decades = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
    decades.forEach(function (f) {
      var X = P.fx(f);
      ctx.strokeStyle = (f === 100 || f === 1000 || f === 10000) ? COL.grid2 : COL.grid;
      ctx.beginPath(); ctx.moveTo(X, P.y); ctx.lineTo(X, P.y + P.h); ctx.stroke();
      ctx.fillText(f >= 1000 ? (f / 1000) + 'k' : String(f), X, P.y + P.h + 3);
    });
    ctx.restore();
  }
  function frame(ctx, P) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.strokeRect(P.x + 0.5, P.y + 0.5, P.w, P.h);
  }
  function label(ctx, text, x, y, color, align, size, weight) {
    ctx.font = (weight || 700) + ' ' + (size || 11) + 'px system-ui, sans-serif';
    ctx.fillStyle = color || COL.text;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }
  function pillLabel(ctx, text, x, y, color, align, size, weight) {
    ctx.save();
    var sz = size || 10;
    ctx.font = (weight || 750) + ' ' + sz + 'px system-ui, sans-serif';
    var tw = ctx.measureText(text).width;
    var padX = 5, h = sz + 6;
    var bx = align === 'center' ? x - tw / 2 - padX : align === 'right' ? x - tw - padX : x - padX;
    var by = y - h / 2;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.84)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, tw + padX * 2, h, 4);
    else ctx.rect(bx, by, tw + padX * 2, h);
    ctx.fill();
    ctx.fillStyle = color || COL.text;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  /* ── View 1: impedance curve + phasor + waves ─────────────────────────── */
  var Z_MIN = 0.5, Z_MAX = 2000;
  function zy(P, z) {
    var c = Math.min(Z_MAX, Math.max(Z_MIN, z));
    return P.y + P.h * (1 - Math.log(c / Z_MIN) / Math.log(Z_MAX / Z_MIN));
  }
  function py(P, deg) { return P.y + P.h * (0.5 - deg / 180); }

  var curveP = null, loadP = null, cableP = null;

  function drawCurve(ctx, W, H) {
    var narrow = W < 620;
    var plotW = narrow ? W - 56 : Math.round(W * 0.6);
    var plotH = narrow ? Math.round(H * 0.55) : H - 44;
    var P = plotBox(44, 14, plotW - 44 - (narrow ? 0 : 30), plotH - 14);
    curveP = P;
    freqGrid(ctx, P);

    // ohm grid
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [1, 10, 100, 1000].forEach(function (z) {
      var Y = zy(P, z);
      ctx.strokeStyle = COL.grid2; ctx.beginPath(); ctx.moveTo(P.x, Y); ctx.lineTo(P.x + P.w, Y); ctx.stroke();
      ctx.fillStyle = COL.amber; ctx.fillText(z >= 1000 ? '1k Ω' : z + ' Ω', P.x - 4, Y);
    });
    [3, 30, 300].forEach(function (z) {
      var Y = zy(P, z);
      ctx.strokeStyle = COL.grid; ctx.beginPath(); ctx.moveTo(P.x, Y); ctx.lineTo(P.x + P.w, Y); ctx.stroke();
    });
    // phase axis on the right
    ctx.textAlign = 'left';
    ctx.fillStyle = COL.cyan;
    [-90, 0, 90].forEach(function (d) { ctx.fillText((d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + '°', P.x + P.w + 4, py(P, d)); });
    frame(ctx, P);

    var pts = M.sweep(devZ, F_MIN, F_MAX, Math.max(140, Math.round(P.w / 2)));

    // helper reactance / branch curves
    if (state.device === 'rlc' || state.device === 'inductor' || state.device === 'capacitor') {
      ctx.save(); ctx.setLineDash([2, 4]); ctx.lineWidth = 1.25;
      if (state.device !== 'capacitor') {
        ctx.strokeStyle = 'rgba(183,156,255,0.78)'; ctx.beginPath();
        pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, M.xL(state.L / 1000, p.f)); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
        ctx.stroke();
        pillLabel(ctx, 'XL = 2πfL', P.x + P.w - 6, Math.max(P.y + 12, zy(P, M.xL(state.L / 1000, F_MAX)) + 12), COL.violet, 'right', 10);
      }
      if (state.device !== 'inductor') {
        ctx.strokeStyle = 'rgba(102,210,138,0.78)'; ctx.beginPath();
        pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, M.xC(state.C / 1e6, p.f)); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
        ctx.stroke();
        pillLabel(ctx, 'XC = 1 ÷ 2πfC', P.x + 8, Math.max(P.y + 12, zy(P, M.xC(state.C / 1e6, F_MIN)) + 12), COL.green, 'left', 10);
      }
      ctx.restore();
    } else if (state.device === 'crossover') {
      var dp = devParams();
      ctx.save(); ctx.setLineDash([3, 4]); ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(183,156,255,0.85)'; ctx.beginPath();
      pts.forEach(function (p, i) {
        var X = P.fx(p.f), Y = zy(P, M.abs(M.crossoverBranches(dp, p.f).woofer));
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      });
      ctx.stroke();
      ctx.strokeStyle = 'rgba(102,210,138,0.85)'; ctx.beginPath();
      pts.forEach(function (p, i) {
        var X = P.fx(p.f), Y = zy(P, M.abs(M.crossoverBranches(dp, p.f).tweeter));
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      });
      ctx.stroke();
      ctx.restore();
      pillLabel(ctx, 'woofer (R+L)', P.x + P.w - 6, Math.max(P.y + 24, zy(P, M.abs(M.crossoverBranches(dp, F_MAX).woofer)) + 12), COL.violet, 'right', 10);
      pillLabel(ctx, 'tweeter (R+C)', P.x + 8, Math.max(P.y + 24, zy(P, M.abs(M.crossoverBranches(dp, F_MIN).tweeter)) + 12), COL.green, 'left', 10);
    }

    if (state.device === 'speaker') {
      var sp = M.SPEAKERS[state.speaker];
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(240,180,72,0.5)';
      var Yn = zy(P, sp.nominal);
      ctx.beginPath(); ctx.moveTo(P.x, Yn); ctx.lineTo(P.x + P.w, Yn); ctx.stroke(); ctx.restore();
      var nomOnLeft = state.f > 800;
      pillLabel(ctx, 'nominal: ' + sp.nominal + ' Ω', nomOnLeft ? P.x + 8 : P.x + P.w - 8, Yn + 12, COL.amber, nomOnLeft ? 'left' : 'right', 10, 680);
      if (sp.fb) {
        var lowPts = pts.filter(function (p) { return p.f < 160; });
        var valley = lowPts.reduce(function (m, p) { return p.mag < m.mag ? p : m; }, lowPts[0]);
        var p1 = lowPts.filter(function (p) { return p.f < valley.f; }).reduce(function (m, p) { return p.mag > m.mag ? p : m; }, lowPts[0]);
        var p2 = lowPts.filter(function (p) { return p.f > valley.f; }).reduce(function (m, p) { return p.mag > m.mag ? p : m; }, valley);
        pillLabel(ctx, 'fL ' + Math.round(p1.f) + ' Hz', Math.max(P.x + 26, P.fx(p1.f)), Math.max(P.y + 24, zy(P, p1.mag) - 10), COL.text, 'center', 9, 700);
        pillLabel(ctx, 'port fb ' + sp.fb + ' Hz', P.fx(valley.f), zy(P, valley.mag) + 15, COL.cyan, 'center', 9, 750);
        pillLabel(ctx, 'fH ' + Math.round(p2.f) + ' Hz', P.fx(p2.f) + 6, Math.max(P.y + 24, zy(P, p2.mag) - 10), COL.text, 'left', 9, 700);
      } else {
        pillLabel(ctx, 'resonance fs ' + sp.fs + ' Hz', P.fx(sp.fs) + 8, Math.max(P.y + 22, zy(P, sp.Re + M.speakerParts(sp).Res) - 2), COL.text, 'left', 10, 680);
      }
    }

    // pinned comparison curve
    if (pinnedCurve) {
      ctx.save(); ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(220,226,234,0.6)'; ctx.setLineDash([2, 3]);
      ctx.beginPath();
      pinnedCurve.pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, p.mag); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.stroke(); ctx.restore();
    }

    // phase curve
    ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(89,200,216,0.85)'; ctx.setLineDash([6, 3]);
    ctx.beginPath();
    pts.forEach(function (p, i) { var X = P.fx(p.f), Y = py(P, p.phase); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.stroke(); ctx.restore();

    // |Z| curve
    ctx.save(); ctx.lineWidth = 2.6; ctx.strokeStyle = COL.amber; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, p.mag); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.stroke(); ctx.restore();

    // frequency marker
    var z = devZ(state.f), mag = M.abs(z), ph = M.phaseDeg(z);
    var MX = P.fx(state.f);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(MX, P.y); ctx.lineTo(MX, P.y + P.h); ctx.stroke();
    ctx.fillStyle = COL.amber; ctx.beginPath(); ctx.arc(MX, zy(P, mag), 5, 0, 7); ctx.fill();
    ctx.fillStyle = COL.cyan; ctx.beginPath(); ctx.arc(MX, py(P, ph), 4, 0, 7); ctx.fill();
    var tag = fmtOhm(mag) + ' at ' + fmtHz(state.f);
    ctx.font = '800 11px system-ui, sans-serif';
    var tw = ctx.measureText(tag).width + 10;
    var tx = Math.min(P.x + P.w - tw - 2, Math.max(P.x + 2, MX - tw / 2));
    ctx.fillStyle = 'rgba(6,10,18,0.88)'; ctx.fillRect(tx, P.y + 2, tw, 17);
    label(ctx, tag, tx + 5, P.y + 11, COL.text, 'left', 11, 800);

    // legend with subtle backdrop
    var legLines = pinnedCurve ? 3 : 2;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.8)';
    ctx.fillRect(P.x + 2, P.y + P.h - legLines * 13 - 4, pinnedCurve ? 132 : 84, legLines * 13 + 2);
    if (pinnedCurve) label(ctx, '·· pin: ' + pinnedCurve.label, P.x + 5, P.y + P.h - 35, 'rgba(220,226,234,0.85)', 'left', 10);
    label(ctx, '— |Z| (ohms)', P.x + 5, P.y + P.h - 22, COL.amber, 'left', 10);
    label(ctx, '- - phase', P.x + 5, P.y + P.h - 9, COL.cyan, 'left', 10);

    // side panels
    var sx, sy, sw, sh1, sh2;
    if (narrow) { sx = 10; sy = plotH + 22; sw = (W - 30) / 2; sh1 = sh2 = H - sy - 8; }
    else { sx = plotW + 8; sy = 14; sw = W - sx - 10; sh1 = Math.round((H - 28) * 0.55); sh2 = H - 28 - sh1 - 10; }
    drawPhasor(ctx, sx, sy, sw, sh1, z);
    if (narrow) drawWaves(ctx, sx + sw + 10, sy, sw, sh2, z);
    else drawWaves(ctx, sx, sy + sh1 + 10, sw, sh2, z);
  }

  function panel(ctx, x, y, w, h, title) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 8) : ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
    label(ctx, title, x + 8, y + 11, COL.muted, 'left', 10, 750);
  }

  function drawPhasor(ctx, x, y, w, h, z) {
    panel(ctx, x, y, w, h, 'IMPEDANCE TRIANGLE');
    var cx0 = x + 22, cy0 = y + h / 2 + 6;
    var maxW = w - 44, maxH = h / 2 - 22;
    var R = z.re, X = z.im;
    var s = Math.min(maxW / Math.max(Math.abs(R), 1e-9), maxH / Math.max(Math.abs(X), 1e-9));
    var ex = cx0 + R * s, ey = cy0 - X * s;

    // axes
    ctx.strokeStyle = COL.grid2;
    ctx.beginPath(); ctx.moveTo(x + 10, cy0); ctx.lineTo(x + w - 8, cy0); ctx.moveTo(cx0, y + 22); ctx.lineTo(cx0, y + h - 8); ctx.stroke();
    label(ctx, '+X coil', cx0 + 4, y + 28, COL.violet, 'left', 9, 650);
    label(ctx, '−X capacitor', cx0 + 4, y + h - 14, COL.green, 'left', 9, 650);

    // right-angle mark when triangle has non-trivial legs
    if (Math.abs(ex - cx0) > 16 && Math.abs(ey - cy0) > 16) {
      var sq = 7, syDir = ey < cy0 ? -sq : sq;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ex - sq, cy0);
      ctx.lineTo(ex - sq, cy0 + syDir);
      ctx.lineTo(ex, cy0 + syDir);
      ctx.stroke();
    }

    // R leg, X leg, Z hypotenuse
    ctx.lineWidth = 3;
    ctx.strokeStyle = COL.text; ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(ex, cy0); ctx.stroke();
    ctx.strokeStyle = X >= 0 ? COL.violet : COL.green; ctx.beginPath(); ctx.moveTo(ex, cy0); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = COL.amber; ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(ex, ey); ctx.stroke();

    ctx.lineWidth = 1;
    var ang = Math.atan2(X, R);
    if (Math.abs(X) > 0.02) {
      ctx.strokeStyle = COL.cyan; ctx.beginPath(); ctx.arc(cx0, cy0, 18, 0, -ang, ang > 0); ctx.stroke();
    }
    var small = w < 200;
    var xNegligible = Math.abs(X) < Math.max(0.02, Math.abs(R) * 0.015);
    var rNegligible = Math.abs(R) < Math.max(0.02, Math.abs(X) * 0.015);

    if (!rNegligible) {
      label(ctx, 'R ' + fmtOhm(R), Math.max(cx0 + 26, (cx0 + ex) / 2), cy0 + (X >= 0 ? 11 : -11), COL.text, 'center', small ? 9 : 10);
    } else {
      label(ctx, 'R 0 Ω', cx0 + 4, cy0 + (X >= 0 ? 12 : -12), COL.muted, 'left', small ? 9 : 10);
    }

    if (xNegligible) {
      pillLabel(ctx, 'X = 0 Ω (in phase)', cx0 + maxW * 0.55, cy0 - 13, COL.green, 'center', small ? 9 : 10);
    } else {
      var xLabelX = Math.min(ex + 5, x + w - 58);
      var xLabelY = (cy0 + ey) / 2;
      if (Math.abs(xLabelY - cy0) < 12) xLabelY = cy0 + (X >= 0 ? -14 : 14);
      label(ctx, 'X ' + fmtOhm(Math.abs(X)), xLabelX, xLabelY, X >= 0 ? COL.violet : COL.green, 'left', small ? 9 : 10);
    }
    label(ctx, '|Z| ' + fmtOhm(M.abs(z)), x + w - 8, y + h - 10, COL.amber, 'right', 10, 800);
    label(ctx, 'φ ' + fmtDeg(M.phaseDeg(z)), cx0 + 22, cy0 + (ang >= 0 ? -9 : 9), COL.cyan, 'left', 10, 800);
  }

  function currentWaveScale(zMag) {
    var refZ = state.device === 'speaker'
      ? M.SPEAKERS[state.speaker].nominal
      : (state.device === 'capacitor' ? 16 : Math.max(1, state.R));
    return Math.max(0.24, Math.min(0.95, 0.72 * Math.pow(refZ / Math.max(0.1, zMag), 0.42)));
  }

  function drawWaves(ctx, x, y, w, h, z) {
    panel(ctx, x, y, w, h, 'VOLTAGE & CURRENT');
    var ph = Math.atan2(z.im, z.re); // current lags voltage by φ
    var mid = y + h * 0.50, amp = Math.max(10, h * 0.50 - 23);
    var x0 = x + 8, x1 = x + w - 8;
    ctx.strokeStyle = COL.grid2; ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1, mid); ctx.stroke();
    function wave(color, shift, a, dash) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      for (var px = x0; px <= x1; px += 2) {
        var th = (px - x0) / (x1 - x0) * Math.PI * 4 - t * 2.2;
        var Y = mid - a * Math.sin(th - shift);
        if (px === x0) ctx.moveTo(px, Y); else ctx.lineTo(px, Y);
      }
      ctx.stroke(); ctx.restore();
    }
    wave(COL.amber, 0, amp);
    wave(COL.cyan, ph, amp * currentWaveScale(M.abs(z)), [5, 3]);
    label(ctx, '— V', x1 - 28, y + 11, COL.amber, 'right', 10, 800);
    label(ctx, '- - I', x1 - 2, y + 11, COL.cyan, 'right', 10, 800);
    var lead = Math.round(M.phaseDeg(z));
    var txt = Math.abs(lead) < 2 ? 'I in step with V' : lead > 0 ? 'I lags V by ' + lead + '°' : 'I leads V by ' + (-lead) + '°';
    pillLabel(ctx, txt, x + 8, y + h - 10, COL.cyan, 'left', 10, 750);
  }

  /* ── View 2: speaker loads ─────────────────────────────────────────────── */
  function drawLoad(ctx, W, H) {
    var sp = M.SPEAKERS[state.cab];
    var top = Math.round(H * 0.42);
    drawWiring(ctx, 10, 8, W - 20, top - 14, sp);
    var P = plotBox(44, top + 6, W - 88, H - top - 28);
    loadP = P;
    freqGrid(ctx, P);

    // Fit the axis to the curve: 1 Ω up to the next power of two above its peak.
    var zmin = 1, zmax = 64;
    if (!(state.wiring === 'sp' && state.n % 2)) {
      M.logFreqs(F_MIN, F_MAX, 120).forEach(function (f) {
        var zz = M.abs(M.loadZc(state.n, M.speakerZ(sp, f), state.wiring));
        while (zz > zmax && zmax < 1024) zmax *= 2;
      });
    }
    function y(z) { var c = Math.min(zmax, Math.max(zmin, z)); return P.y + P.h * (1 - Math.log(c / zmin) / Math.log(zmax / zmin)); }

    // Danger zone: hard red below IEC 80% real-curve floor, soft amber band up to nominal ampMin
    var iecFloor = 0.8 * state.ampMin;
    ctx.fillStyle = 'rgba(240,180,72,0.08)';
    ctx.fillRect(P.x, y(state.ampMin), P.w, y(iecFloor) - y(state.ampMin));
    ctx.fillStyle = 'rgba(255,118,108,0.16)';
    ctx.fillRect(P.x, y(iecFloor), P.w, P.y + P.h - y(iecFloor));
    var floorMsg = W < 480 ? 'IEC floor ' + fmtOhm(iecFloor) : 'below ' + state.ampMin + ' Ω amp limit (IEC floor ' + fmtOhm(iecFloor) + ')';
    pillLabel(ctx, floorMsg, P.x + P.w - 6, Math.min(P.y + P.h - 10, y(iecFloor) + 12), COL.red, 'right', 10);

    ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024].filter(function (z) { return z <= zmax; }).forEach(function (z) {
      ctx.strokeStyle = COL.grid; ctx.beginPath(); ctx.moveTo(P.x, y(z)); ctx.lineTo(P.x + P.w, y(z)); ctx.stroke();
      ctx.fillStyle = COL.amber; ctx.fillText(z + ' Ω', P.x - 4, y(z));
    });
    frame(ctx, P);

    if (state.wiring === 'sp' && state.n % 2) {
      label(ctx, 'Series-parallel needs an even number of boxes.', P.x + P.w / 2, P.y + P.h / 2, COL.red, 'center', 13);
      return;
    }

    var nominal = M.loadZ(state.n, sp.nominal, state.wiring);
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.moveTo(P.x, y(nominal)); ctx.lineTo(P.x + P.w, y(nominal)); ctx.stroke(); ctx.restore();
    pillLabel(ctx, 'nominal load ' + fmtOhm(nominal), P.x + 6, y(nominal) - 10, COL.text, 'left', 10);

    var pts = M.logFreqs(F_MIN, F_MAX, 200);
    ctx.save(); ctx.lineWidth = 2.6; ctx.strokeStyle = COL.amber; ctx.beginPath();
    var minPt = null;
    pts.forEach(function (f, i) {
      var zz = M.abs(M.loadZc(state.n, M.speakerZ(sp, f), state.wiring));
      if (!minPt || zz < minPt.z) minPt = { f: f, z: zz };
      var X = P.fx(f), Y = y(zz);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    });
    ctx.stroke(); ctx.restore();

    var minBad = nominal < state.ampMin - 1e-9 || minPt.z < iecFloor - 0.05;
    var minCol = minBad ? COL.red : COL.green;
    ctx.fillStyle = minCol;
    ctx.beginPath(); ctx.arc(P.fx(minPt.f), y(minPt.z), 5, 0, 7); ctx.fill();
    var minAlign = P.fx(minPt.f) > P.x + P.w * 0.55 ? 'right' : 'left';
    var minOx = minAlign === 'right' ? -8 : 8;
    var minLabelY = W < 480 ? Math.max(P.y + 24, y(minPt.z) - 13) : Math.min(P.y + P.h - 24, y(minPt.z) + 13);
    pillLabel(ctx, 'lowest ' + fmtOhm(minPt.z) + ' at ' + fmtHz(minPt.f), P.fx(minPt.f) + minOx, minLabelY, minCol, minAlign, 10, 800);
    pillLabel(ctx, '— what the amp really sees, note by note', P.x + 6, P.y + 11, COL.amber, 'left', 10);

    // Interactive probe on Speaker Load graph
    if (state.loadProbeF) {
      var pf = state.loadProbeF;
      var pz = M.abs(M.loadZc(state.n, M.speakerZ(sp, pf), state.wiring));
      var V = Math.sqrt(RATED_W8 * 8);
      var pI = V / pz;
      var PX = P.fx(pf), PY = y(pz);
      ctx.strokeStyle = 'rgba(89,200,216,0.65)';
      ctx.beginPath(); ctx.moveTo(PX, P.y); ctx.lineTo(PX, P.y + P.h); ctx.stroke();
      ctx.fillStyle = COL.cyan; ctx.beginPath(); ctx.arc(PX, PY, 4.5, 0, 7); ctx.fill();
      var pAlign = pf > 4000 ? 'right' : 'left';
      var pOx = pf > 4000 ? -8 : 8;
      pillLabel(ctx, fmtOhm(pz) + ' · ' + pI.toFixed(1) + ' A @ ' + fmtHz(pf), PX + pOx, Math.max(P.y + 24, PY - 12), COL.cyan, pAlign, 10, 800);
    }
  }

  function drawWiring(ctx, x, y, w, h, sp) {
    var n = state.n;
    var amp = { x: x + 4, y: y + h / 2 - 26, w: 76, h: 52 };
    // amplifier
    ctx.fillStyle = '#141b28'; ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(amp.x, amp.y, amp.w, amp.h); ctx.strokeRect(amp.x + 0.5, amp.y + 0.5, amp.w, amp.h);
    label(ctx, 'AMP', amp.x + amp.w / 2, amp.y + 14, COL.text, 'center', 11, 800);
    label(ctx, RATED_W8 + ' W @ 8 Ω', amp.x + amp.w / 2, amp.y + 30, COL.muted, 'center', 9, 650);
    label(ctx, 'min ' + state.ampMin + ' Ω', amp.x + amp.w / 2, amp.y + 43, COL.muted, 'center', 9, 650);

    var res = state.wiring === 'sp' && n % 2 ? null : M.ampLoad({ n: n, z: sp.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin });
    var hot = res && res.status === 'danger';
    var plusY = amp.y + 14, minusY = amp.y + amp.h - 14;
    var bx0 = amp.x + amp.w + 30, avail = x + w - bx0 - 14;
    var gap = n > 1 ? Math.max(16, Math.min(34, avail * 0.06)) : 0;
    var bw = Math.min(64, (avail - (n - 1) * gap) / n);
    var bh = Math.max(46, Math.min(h - 34, bw * 1.25));
    var by = y + h / 2 - bh / 2;
    var topBusY = Math.max(y + 5, by - 9);
    var botBusY = Math.min(y + h - 5, by + bh + 9);
    var flow = (t * 40) % 16;

    function wire(color, pts) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
      if (res && isFinite(res.I)) { // moving dashes: current
        ctx.strokeStyle = hot ? 'rgba(255,118,108,0.9)' : 'rgba(255,255,255,0.45)';
        ctx.setLineDash([3, 13]); ctx.lineDashOffset = -flow * Math.min(3, res.I / 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    var boxes = [];
    for (var i = 0; i < n; i++) boxes.push({ x: bx0 + i * (bw + gap), y: by, w: bw, h: bh });
    var red = '#e2574c', blk = '#c9d1de';
    // terminals on each box: + top-left, − bottom-left
    function tp(b) { return [b.x + 7, b.y + 10]; }
    function tm(b) { return [b.x + 7, b.y + b.h - 10]; }

    if (state.wiring === 'parallel') {
      var lastP = tp(boxes[n - 1])[0], lastM = tm(boxes[n - 1])[0];
      wire(red, [[amp.x + amp.w, plusY], [amp.x + amp.w + 14, plusY], [amp.x + amp.w + 14, topBusY], [lastP, topBusY]]);
      wire(blk, [[amp.x + amp.w, minusY], [amp.x + amp.w + 14, minusY], [amp.x + amp.w + 14, botBusY], [lastM, botBusY]]);
      boxes.forEach(function (b) {
        wire(red, [[tp(b)[0], topBusY], tp(b)]);
        wire(blk, [[tm(b)[0], botBusY], tm(b)]);
      });
    } else if (state.wiring === 'series') {
      wire(red, [[amp.x + amp.w, plusY], [amp.x + amp.w + 14, plusY], [amp.x + amp.w + 14, topBusY], [tp(boxes[0])[0], topBusY], tp(boxes[0])]);
      for (var k = 0; k < n - 1; k++) {
        var a = boxes[k], b = boxes[k + 1], midGapX = a.x + a.w + gap / 2;
        wire(blk, [tm(a), [tm(a)[0], botBusY], [midGapX, botBusY], [midGapX, topBusY], [tp(b)[0], topBusY], tp(b)]);
      }
      var last = boxes[n - 1];
      wire(blk, [tm(last), [tm(last)[0], botBusY], [amp.x + amp.w + 14, botBusY], [amp.x + amp.w + 14, minusY], [amp.x + amp.w, minusY]]);
    } else if (!(n % 2)) {
      // Subtle pair frames + clean outer buses so zero wires cross cabinet faces
      var lastPair = boxes[n - 2];
      wire(red, [[amp.x + amp.w, plusY], [amp.x + amp.w + 14, plusY], [amp.x + amp.w + 14, topBusY], [tp(lastPair)[0], topBusY]]);
      wire(blk, [[amp.x + amp.w, minusY], [amp.x + amp.w + 14, minusY], [amp.x + amp.w + 14, botBusY], [tm(boxes[n - 1])[0], botBusY]]);
      for (var p = 0; p < n; p += 2) {
        var A = boxes[p], B = boxes[p + 1], pairGapX = A.x + A.w + gap / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(89,200,216,0.28)';
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(A.x - 4, A.y - 4, (B.x + B.w) - A.x + 8, A.h + 8);
        ctx.restore();
        wire(red, [[tp(A)[0], topBusY], tp(A)]);
        wire(blk, [tm(A), [tm(A)[0], botBusY - 4], [pairGapX, botBusY - 4], [pairGapX, topBusY + 4], [tp(B)[0], topBusY + 4], tp(B)]);
        wire(blk, [tm(B), [tm(B)[0], botBusY]]);
      }
    }

    boxes.forEach(function (b) {
      ctx.fillStyle = '#1b2230'; ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h);
      var r = Math.min(b.w, b.h) * 0.28;
      ctx.fillStyle = '#0b0f17'; ctx.beginPath(); ctx.arc(b.x + b.w / 2 + 3, b.y + b.h * 0.60, r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
      ctx.fillStyle = '#2a3242'; ctx.beginPath(); ctx.arc(b.x + b.w / 2 + 3, b.y + b.h * 0.60, r * 0.35, 0, 7); ctx.fill();
      label(ctx, sp.nominal + ' Ω', b.x + b.w / 2 + 3, b.y + 12, COL.amber, 'center', 10, 800);
      ctx.fillStyle = red; ctx.beginPath(); ctx.arc(tp(b)[0], tp(b)[1], 3, 0, 7); ctx.fill();
      ctx.fillStyle = blk; ctx.beginPath(); ctx.arc(tm(b)[0], tm(b)[1], 3, 0, 7); ctx.fill();
    });

    if (hot) {
      ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8);
      ctx.strokeStyle = COL.red; ctx.lineWidth = 3; ctx.strokeRect(amp.x - 2, amp.y - 2, amp.w + 4, amp.h + 4); ctx.restore();
      pillLabel(ctx, 'HOT!', amp.x + amp.w / 2, amp.y - 10, COL.red, 'center', 11, 900);
    }
  }

  /* ── View 3: source → cable → input ───────────────────────────────────── */
  var DB_TOP = 12, DB_BOT = -48;
  function drawCable(ctx, W, H) {
    var top = Math.round(Math.min(106, H * 0.31));
    drawChain(ctx, 10, 6, W - 20, top - 10);
    var P = plotBox(44, top + 8, W - 60, H - top - 30);
    cableP = P;
    freqGrid(ctx, P);

    function y(db) { var c = Math.min(DB_TOP, Math.max(DB_BOT, db)); return P.y + P.h * (DB_TOP - c) / (DB_TOP - DB_BOT); }
    ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var d = DB_TOP; d >= DB_BOT; d -= 12) {
      ctx.strokeStyle = d === 0 ? 'rgba(255,255,255,0.4)' : COL.grid;
      ctx.beginPath(); ctx.moveTo(P.x, y(d)); ctx.lineTo(P.x + P.w, y(d)); ctx.stroke();
      ctx.fillStyle = COL.amber; ctx.fillText((d > 0 ? '+' : '') + String(d).replace('-', '−'), P.x - 4, y(d));
    }
    pillLabel(ctx, '0 dB = everything the source makes', P.x + 6, y(0) - 10, COL.muted, 'left', 10, 650);

    // hearing bands
    var bands = [[20, 250, 'bass'], [250, 4000, 'mids'], [4000, 20000, 'treble · "sparkle"']];
    bands.forEach(function (b) { label(ctx, b[2], (P.fx(b[0]) + P.fx(b[1])) / 2, P.y + P.h - 10, 'rgba(220,226,234,0.42)', 'center', 10, 700); });
    frame(ctx, P);

    // compare: same source straight into a 1 MΩ input with 1 m of cable (ideal)
    var ideal = M.chainSweep({ source: state.source, input: 'hiz', cableM: 1, cablePfPerM: 100 }, F_MIN, F_MAX, 200);
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1.4; ctx.beginPath();
    ideal.forEach(function (p, i) { var X = P.fx(p.f), Y = y(p.db); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.stroke(); ctx.restore();

    // pinned curve
    if (pinnedCable) {
      ctx.save(); ctx.setLineDash([2, 3]); ctx.strokeStyle = 'rgba(89,200,216,0.7)'; ctx.lineWidth = 1.8; ctx.beginPath();
      pinnedCable.pts.forEach(function (p, i) { var X = P.fx(p.f), Y = y(p.db); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.stroke(); ctx.restore();
    }

    var pts = M.chainSweep(chainOpts(), F_MIN, F_MAX, 240);
    ctx.save(); ctx.lineWidth = 2.8; ctx.strokeStyle = COL.amber; ctx.beginPath();
    pts.forEach(function (p, i) { var X = P.fx(p.f), Y = y(p.db); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.stroke(); ctx.restore();

    var st = M.chainStats(chainOpts());
    if (st.peakHz) {
      var px = P.fx(st.peakHz), pyy = y(M.chainDb(chainOpts(), st.peakHz));
      ctx.fillStyle = COL.cyan; ctx.beginPath(); ctx.arc(px, pyy, 5, 0, 7); ctx.fill();
      pillLabel(ctx, 'resonance ' + fmtHz(st.peakHz), px, pyy - 12, COL.cyan, 'center', 10, 800);
    }

    if (state.cableProbeF) {
      var cpf = state.cableProbeF;
      var cdb = M.chainDb(chainOpts(), cpf);
      var CPX = P.fx(cpf), CPY = y(cdb);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(CPX, P.y); ctx.lineTo(CPX, P.y + P.h); ctx.stroke();
      ctx.fillStyle = COL.text; ctx.beginPath(); ctx.arc(CPX, CPY, 4.5, 0, 7); ctx.fill();
      pillLabel(ctx, fmtDb(cdb, true) + ' @ ' + fmtHz(cpf), CPX + (cpf > 4000 ? -8 : 8), Math.max(P.y + 18, CPY - 12), COL.text, cpf > 4000 ? 'right' : 'left', 10, 800);
    }

    pillLabel(ctx, '— at the desk', P.x + P.w - 6, P.y + 11, COL.amber, 'right', 10);
    pillLabel(ctx, '- - ideal (1 m into 1 MΩ)', P.x + P.w - 6, P.y + 26, 'rgba(255,255,255,0.6)', 'right', 10);
    if (pinnedCable) pillLabel(ctx, '·· pin: ' + pinnedCable.label, P.x + P.w - 6, P.y + 41, COL.cyan, 'right', 10);
  }

  function drawChain(ctx, x, y, w, h) {
    var src = M.SOURCES[state.source], inp = M.INPUTS[state.input];
    var bw = Math.min(156, w * 0.25), bh = Math.min(54, h - 8), cy = y + h / 2;
    function box(bx, title, sub, color) {
      ctx.fillStyle = '#141b28'; ctx.strokeStyle = color;
      ctx.fillRect(bx, cy - bh / 2, bw, bh); ctx.strokeRect(bx + 0.5, cy - bh / 2 + 0.5, bw, bh);
      label(ctx, title, bx + bw / 2, cy - 8, COL.text, 'center', w < 520 ? 10 : 11, 800);
      label(ctx, sub, bx + bw / 2, cy + 10, color, 'center', 10, 750);
    }
    var srcZ = src.L ? fmtOhm(src.R) + ' + ' + src.L + ' H coil' : fmtOhm(src.R);
    box(x, src.label, 'Z out ' + srcZ, COL.amber);
    var di = !!inp.out;
    var midX = x + bw, endX = x + w - bw;
    var diW = di ? Math.max(76, Math.min(92, w * 0.14)) : 0;
    var diX = di ? midX + 20 : 0;
    var cableFrom = di ? diX + diW : midX, cableTo = endX;
    if (di) {
      ctx.strokeStyle = '#7c8799'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(midX, cy); ctx.lineTo(diX, cy); ctx.stroke();
      ctx.fillStyle = '#26324a'; ctx.strokeStyle = COL.green; ctx.lineWidth = 1.5;
      ctx.fillRect(diX, cy - 19, diW, 38); ctx.strokeRect(diX + 0.5, cy - 19 + 0.5, diW, 38);
      label(ctx, 'DI', diX + diW / 2, cy - 7, COL.green, 'center', 11, 900);
      label(ctx, '1 MΩ→150 Ω', diX + diW / 2, cy + 8, COL.text, 'center', 9, 700);
    }
    var pfPerM = cablePfPerM();
    var turns = Math.min(20, Math.max(1, Math.round(state.cableM / 3 * (pfPerM / 100))));
    ctx.save(); ctx.strokeStyle = state.cableType === 'coiled' ? '#9ea8ba' : '#7c8799'; ctx.lineWidth = state.cableType === 'low' ? 2.4 : 3; ctx.beginPath();
    var span = cableTo - cableFrom;
    for (var i = 0; i <= 120; i++) {
      var u = i / 120, X = cableFrom + span * u;
      var Y = cy + Math.sin(u * Math.PI * 2 * turns) * Math.min(14, 3 + state.cableM / 4) * Math.sin(u * Math.PI);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke(); ctx.restore();
    var pf = state.cableM * (di ? M.CABLE_PF_PER_M : pfPerM);
    label(ctx, state.cableM + ' m ' + (di ? 'snake' : (M.CABLE_TYPES[state.cableType].label.toLowerCase() + ' cable')) + ' ≈ ' + (pf >= 1000 ? (pf / 1000).toFixed(1) + ' nF' : pf + ' pF'), cableFrom + span / 2, cy + bh / 2 + 2, COL.muted, 'center', 10, 700);
    var inZ = di ? fmtOhm(inp.then) + ' preamp' : 'Z in ' + fmtOhm(inp.Z);
    box(endX, di ? 'Mic preamp' : inp.label, inZ, COL.cyan);
  }

  /* ── Draw + animate ───────────────────────────────────────────────────── */
  function draw() {
    if (!view) return;
    var ctx = view.ctx, W = view.width, H = view.height;
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
    if (state.view === 'curve') drawCurve(ctx, W, H);
    else if (state.view === 'load') drawLoad(ctx, W, H);
    else drawCable(ctx, W, H);
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var loop = SimKit.loop(function (dt) {
    if (state.view === 'cable') return;
    if (!reduced) t += Math.min(dt, 0.05);
    draw();
  }, { el: SimKit.stage(canvas) });
  void loop;

  /* ── Guided Challenges (Missions) ──────────────────────────────────────── */
  var MISSIONS = {
    m1: {
      view: 'curve',
      setup: function () { state.view = 'curve'; state.device = 'rlc'; state.R = 6; state.L = 2; state.C = 50; state.f = 150; },
      checks: function () {
        var f0 = M.resonance(state.L / 1000, state.C / 1e6);
        var z = devZ(state.f), ph = Math.abs(M.phaseDeg(z));
        return [
          { label: 'R + L + C', pass: state.device === 'rlc' },
          { label: 'At resonance (' + fmtHz(f0) + ')', pass: state.device === 'rlc' && Math.abs(state.f - f0) / f0 < 0.08 },
          { label: 'Phase near 0°', pass: state.device === 'rlc' && ph < 6 }
        ];
      }
    },
    m2: {
      view: 'load',
      setup: function () { state.view = 'load'; state.cab = 'woofer8'; state.n = 4; state.wiring = 'parallel'; state.ampMin = 4; },
      checks: function () {
        var sp = M.SPEAKERS[state.cab];
        var r = state.wiring === 'sp' && state.n % 2 ? null : M.ampLoad({ n: state.n, z: sp.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin });
        return [
          { label: '4 boxes', pass: state.n === 4 },
          { label: '4 Ω amp limit', pass: state.ampMin === 4 },
          { label: 'Load ≥ 4 Ω & ≤ 8 Ω', pass: !!r && r.status === 'ok' && r.Z >= 4 && r.Z <= 8.01 }
        ];
      }
    },
    m3: {
      view: 'load',
      setup: function () { state.view = 'load'; state.cab = 'woofer4'; state.n = 2; state.wiring = 'parallel'; state.ampMin = 4; },
      checks: function () {
        var sp = M.SPEAKERS[state.cab];
        var r = state.wiring === 'sp' && state.n % 2 ? null : M.ampLoad({ n: state.n, z: sp.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin });
        return [
          { label: 'Two 4 Ω boxes', pass: state.cab === 'woofer4' && state.n === 2 },
          { label: 'Safe load', pass: !!r && r.status !== 'danger' }
        ];
      }
    },
    m4: {
      view: 'cable',
      setup: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'mic'; state.cableType = 'coiled'; state.cableM = 30; },
      checks: function () {
        var st = M.chainStats(chainOpts());
        return [
          { label: 'Guitar pickup', pass: state.source === 'pickup' },
          { label: '30 m stage run', pass: state.cableM >= 30 },
          { label: 'Treble ≥ −3 dB @ 5k', pass: st.treble5k >= -3 },
          { label: 'Bridged (≥ 10×)', pass: st.bridged }
        ];
      }
    }
  };

  function updateMissionPills() {
    var box = $('imp-mission-pills');
    if (!box) return;
    var m = MISSIONS[state.mission];
    if (!m) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    var list = m.checks();
    var allPass = list.every(function (c) { return c.pass; });
    box.innerHTML = list.map(function (c) {
      return '<span class="imp-pill ' + (c.pass ? 'pass' : 'fail') + '">' + (c.pass ? '✓ ' : '• ') + c.label + '</span>';
    }).join('') + (allPass ? '<span class="imp-pill is-win">✓ Challenge solved!</span>' : '');
  }

  /* ── Stats + readout ──────────────────────────────────────────────────── */
  function stat(i, name, value, cls) {
    var el = $('imp-stat-' + i);
    el.querySelector('span').textContent = name;
    el.querySelector('strong').textContent = value;
    el.className = 'te-stat' + (cls ? ' is-' + cls : '');
  }
  function readout(html, cls) {
    var el = $('imp-readout');
    el.innerHTML = html;
    el.className = 'te-readout ' + (cls || 'good');
  }

  function updateText() {
    updateMissionPills();
    if (state.view === 'curve') {
      var z = devZ(state.f), mag = M.abs(z), ph = M.phaseDeg(z);
      stat(1, 'Impedance |Z|', fmtOhm(mag));
      stat(2, 'Resistance R', fmtOhm(z.re));
      stat(3, 'Reactance X', fmtSignedOhm(z.im));
      stat(4, 'Phase φ', fmtDeg(ph));
      var msg;
      switch (state.device) {
        case 'resistor':
          msg = '<strong>A resistor is flat.</strong> ' + fmtOhm(state.R) + ' at 20 Hz, ' + fmtOhm(state.R) + ' at 20 kHz, and the current rises and falls in step with the voltage. Ohm\'s law works with no surprises.'; break;
        case 'inductor':
          msg = '<strong>A coil fights change.</strong> Its reactance X<sub>L</sub> = 2πfL climbs with frequency: double the pitch, double the ohms. At ' + fmtHz(state.f) + ' this ' + fmtL(state.L) + ' coil is ' + fmtOhm(mag) + '. Bass passes; treble is held back. That is how a crossover sends lows to a woofer.'; break;
        case 'capacitor':
          msg = '<strong>A capacitor is the opposite.</strong> X<sub>C</sub> = 1 ÷ 2πfC falls as frequency rises: at ' + fmtHz(state.f) + ' this ' + fmtC(state.C) + ' capacitor is ' + fmtOhm(mag) + '. It blocks bass (and DC) and lets treble through, so a crossover puts one in front of a tweeter.'; break;
        case 'rlc':
          var f0 = M.resonance(state.L / 1000, state.C / 1e6);
          msg = '<strong>Coil + capacitor = resonance.</strong> Below ' + fmtHz(f0) + ' the capacitor wins, above it the coil wins, and right at ' + fmtHz(f0) + ' their reactances cancel and only the ' + fmtOhm(state.R) + ' resistor is left. Drag the frequency onto the dip.'; break;
        case 'crossover':
          var fc = Math.sqrt((state.R / (M.TAU * (state.L / 1000))) * (1 / (M.TAU * (state.C / 1e6) * state.R)));
          msg = '<strong>2-way crossover.</strong> The coil feeds bass to the woofer; the capacitor feeds treble to the tweeter. Around ' + fmtHz(fc) + ' they hand off—when matched (L = R ÷ 2πf<sub>c</sub>, C = 1 ÷ 2πf<sub>c</sub>R), the amp sees a steady ' + fmtOhm(state.R) + ' across the band.'; break;
        default:
          var sp = M.SPEAKERS[state.speaker], parts = M.speakerParts(sp);
          if (sp.fb) {
            msg = '<strong>Ported (bass-reflex) double hump.</strong> At the port tuning (' + sp.fb + ' Hz), the air in the port moves instead of the cone, creating a deep saddle between two peaks. Above it, the ' + sp.label + ' settles near ' + fmtOhm(sp.Re) + ' before rising in the treble.';
          } else {
            msg = '<strong>"' + sp.nominal + ' Ω" is a nickname.</strong> This ' + sp.label + ' climbs to about ' + fmtOhm(sp.Re + parts.Res) + ' at its resonance (' + sp.fs + ' Hz), sits near ' + fmtOhm(sp.Re) + ' through the low mids, then rises again as the voice coil\'s inductance takes over. Right now it is ' + fmtOhm(mag) + '.';
          }
      }
      readout(msg, 'good');
    } else if (state.view === 'load') {
      var sp2 = M.SPEAKERS[state.cab];
      if (state.wiring === 'sp' && state.n % 2) {
        stat(1, 'Load on the amp', '–'); stat(2, 'Amp power', '–'); stat(3, 'Amp current', '–'); stat(4, 'Status', 'Check wiring', 'warn');
        readout('Series-parallel wires boxes in <strong>pairs</strong> (two in series), then puts the pairs in parallel. Pick 2, 4 or 6 boxes.', 'warn');
        return;
      }
      var r = M.ampLoad({ n: state.n, z: sp2.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin });
      stat(1, 'Load on the amp', fmtOhm(r.Z), r.status === 'danger' ? 'bad' : 'good');
      stat(2, state.n === 1 ? 'Amp power' : 'Total / per box', state.n === 1 ? Math.round(r.P) + ' W' : Math.round(r.P) + ' W (' + Math.round(r.perBox) + ')');
      stat(3, 'Amp current', r.I.toFixed(1) + ' A', r.status === 'danger' ? 'bad' : '');
      stat(4, 'Status', r.status === 'danger' ? 'Too low!' : r.status === 'quiet' ? 'Safe, quiet' : 'Safe', r.status === 'danger' ? 'bad' : r.status === 'quiet' ? 'warn' : 'good');
      var pairs = state.n / 2;
      var how = state.wiring === 'parallel' ? state.n + ' × ' + sp2.nominal + ' Ω in parallel = ' + sp2.nominal + ' ÷ ' + state.n + ' = ' + fmtOhm(r.Z)
        : state.wiring === 'series' ? state.n + ' × ' + sp2.nominal + ' Ω in series = ' + fmtOhm(r.Z)
          : pairs + (pairs === 1 ? ' pair of ' : ' pairs of ') + (2 * sp2.nominal) + ' Ω in parallel = ' + fmtOhm(r.Z);
      if (r.status === 'danger') readout('<strong>' + how + '.</strong> That is below the amp\'s ' + state.ampMin + ' Ω minimum: it would try to push ' + r.I.toFixed(0) + ' A, overheat and go into protect (or blow a fuse) in the middle of the show. Use fewer boxes per channel, or wire them series-parallel.', 'bad');
      else if (r.status === 'quiet') readout('<strong>' + how + '.</strong> Perfectly safe, but a higher load draws less current: only ' + Math.round(r.P) + ' W total from an amp that makes ' + RATED_W8 + ' W into 8 Ω. Series wiring trades loudness for safety.', 'warn');
      else readout('<strong>' + how + '.</strong> At or above the ' + state.ampMin + ' Ω minimum, so the amp is happy. Each box gets about ' + Math.round(r.perBox) + ' W. Notice on the graph that IEC allows real speakers to dip up to 20% under their nominal label.', 'good');
    } else {
      var st = M.chainStats(chainOpts()), src = M.SOURCES[state.source], inp = M.INPUTS[state.input];
      stat(1, 'Level at 1 kHz', fmtDb(st.at1k, true), st.at1k < -6 ? 'bad' : st.at1k < -1.5 ? 'warn' : 'good');
      stat(2, 'Treble (5 kHz vs 1 kHz)', fmtDb(st.treble5k, true), st.treble5k < -10 ? 'bad' : st.treble5k < -4 ? 'warn' : 'good');
      stat(3, 'Resonance', st.peakHz ? fmtHz(st.peakHz) : 'none');
      stat(4, 'Z in ÷ Z out', (st.bridgeRatio >= 100 ? Math.round(st.bridgeRatio) : st.bridgeRatio.toFixed(st.bridgeRatio < 10 ? 2 : 0)) + ' ×', st.bridged ? 'good' : 'bad');
      var m;
      if (state.source === 'pickup' && (state.input === 'mic' || state.input === 'line')) {
        m = '<strong>Mismatch.</strong> The pickup\'s coil (' + fmtOhm(src.R) + ' and rising with pitch) is plugged into only ' + fmtOhm(inp.Z) + ', so most of its signal is lost across its own coil: ' + fmtDb(st.at1k) + ' at 1 kHz and the treble drops away. It sounds thin, quiet and dull. Use a Hi-Z input or a DI.';
        readout(m, 'bad');
      } else if (state.source === 'pickup' && state.input === 'hiz') {
        var dark = !st.peakHz || st.peakHz < 2900;
        m = dark
          ? '<strong>Long or high-cap cable, dark tone.</strong> ' + state.cableM + ' m of ' + M.CABLE_TYPES[state.cableType].label.toLowerCase() + ' cable adds ' + (st.totalPf / 1000).toFixed(1) + ' nF across the pickup, pulling resonance down to ' + fmtHz(st.peakHz) + ' so upper presence rolls off. Put a DI near the player and run the long line from the DI.'
          : '<strong>Bridged.</strong> A 1 MΩ input barely loads the pickup, keeping its full level and classic resonant peak at ' + fmtHz(st.peakHz) + '. Stretch the cable (or switch to a coiled lead) and watch the peak slide down.';
        readout(m, dark ? 'warn' : 'good');
      } else if (state.input === 'di') {
        readout('<strong>The DI does the matching.</strong> A short lead into its 1 MΩ input keeps the ' + src.label.toLowerCase() + '\'s tone; its low 150 Ω output then drives ' + state.cableM + ' m of snake to the desk with nothing lost. (Its transformer steps the level down to mic level; the preamp\'s gain makes that back.)', 'good');
      } else if (state.source === 'keys' && state.input === 'mic') {
        readout('<strong>Impedance is fine here (' + st.bridgeRatio.toFixed(0) + '× bridged) but level is not.</strong> A keyboard\'s line level is about 30 dB hotter than a mic, so it will overload a mic preamp. Use a line input or a DI with its pad switched in.', 'warn');
      } else if (state.source === 'phone' && state.input === 'mic') {
        readout('<strong>Watch out: level &amp; stereo cancellation!</strong> Impedance is bridged (' + Math.round(st.bridgeRatio) + '×), but a phone\'s headphone output is ~25 dB hotter than a mic and outputs unbalanced stereo TRS—plugging that into one balanced mono XLR will cancel center vocals. Use a stereo DI or dual line inputs.', 'warn');
      } else {
        readout('<strong>Low impedance out, higher impedance in.</strong> ' + src.label + ' (' + fmtOhm(src.R) + ') into ' + fmtOhm(inp.Z) + ' is ' + Math.round(st.bridgeRatio) + '× bridged, so it loses ' + fmtDb(-st.at1k) + '. A low-impedance source shrugs off cable capacitance: even 60 m keeps the treble. That is why mics run on long snakes.', 'good');
      }
    }
  }

  /* ── Controls ─────────────────────────────────────────────────────────── */
  function press(sel, attr, val) {
    root.querySelectorAll(sel).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))); });
  }
  function syncControls() {
    root.querySelectorAll('.te-wb-tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.view === state.view)); });
    root.querySelectorAll('[data-for]').forEach(function (g) { g.hidden = g.dataset.for.split(' ').indexOf(state.view) < 0; });
    press('[data-device]', 'device', state.device);
    press('[data-wiring]', 'wiring', state.wiring);
    press('[data-ampmin]', 'ampmin', state.ampMin);
    press('[data-source]', 'source', state.source);
    press('[data-input]', 'input', state.input);
    press('[data-cabletype]', 'cabletype', state.cableType);
    var p = M.DEVICES[state.device].params;
    $('imp-r-row').hidden = state.view !== 'curve' || p.indexOf('R') < 0;
    $('imp-l-row').hidden = state.view !== 'curve' || p.indexOf('L') < 0;
    $('imp-c-row').hidden = state.view !== 'curve' || p.indexOf('C') < 0;
    $('imp-sp-row').hidden = state.view !== 'curve' || p.indexOf('speaker') < 0;
    $('imp-mission').value = state.mission;
    $('imp-f').value = toLog(state.f, F_MIN, F_MAX); $('imp-f-out').textContent = fmtHz(state.f);
    $('imp-r').value = state.R; $('imp-r-out').textContent = fmtOhm(state.R);
    $('imp-l').value = toLog(state.L, 0.1, 20); $('imp-l-out').textContent = fmtL(state.L);
    $('imp-c').value = toLog(state.C, 1, 1000); $('imp-c-out').textContent = fmtC(state.C);
    $('imp-speaker').value = state.speaker;
    $('imp-cab').value = state.cab;
    $('imp-n').value = state.n; $('imp-n-out').textContent = state.n;
    $('imp-cable').value = state.cableM; $('imp-cable-out').textContent = state.cableM + ' m';

    var pinBtn = $('imp-pin');
    if (pinBtn) {
      pinBtn.hidden = state.view === 'load';
      var hasPin = (state.view === 'curve' && !!pinnedCurve) || (state.view === 'cable' && !!pinnedCable);
      pinBtn.setAttribute('aria-pressed', String(hasPin));
      pinBtn.textContent = hasPin ? 'Clear pin' : 'Pin A/B';
    }
    $('imp-tone').hidden = state.view !== 'curve';
    $('imp-listen').hidden = state.view !== 'cable';
    $('imp-listen-ideal').hidden = state.view !== 'cable';
  }
  function changed() {
    updateToneFreq();
    syncControls();
    updateText();
    draw();
  }

  function pinLabelForCurve() {
    if (state.device === 'speaker') return M.SPEAKERS[state.speaker].nominal + ' Ω ' + (M.SPEAKERS[state.speaker].fb ? 'ported' : 'sealed');
    return M.DEVICES[state.device].label;
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    var d = b.dataset;
    if (d.view) {
      if (d.view !== state.view) { stopAudioAll(); }
      state.view = d.view;
    } else if (d.device) {
      state.device = d.device;
      if (d.device === 'rlc') state.f = Math.round(M.resonance(state.L / 1000, state.C / 1e6));
      if (d.device === 'crossover') {
        var cp = M.crossoverPreset(state.R, 2000);
        state.L = +(cp.L * 1000).toPrecision(2);
        state.C = +(cp.C * 1e6).toPrecision(2);
        state.f = 2000;
      }
    } else if (d.wiring) state.wiring = d.wiring;
    else if (d.ampmin) state.ampMin = +d.ampmin;
    else if (d.source) state.source = d.source;
    else if (d.input) state.input = d.input;
    else if (d.cabletype) state.cableType = d.cabletype;
    else if (b.id === 'imp-pin') {
      if (state.view === 'curve') {
        pinnedCurve = pinnedCurve ? null : { label: pinLabelForCurve(), pts: M.sweep(devZ, F_MIN, F_MAX, 200) };
      } else if (state.view === 'cable') {
        pinnedCable = pinnedCable ? null : { label: M.SOURCES[state.source].label.split(' ')[0] + ' → ' + M.INPUTS[state.input].label.split(' ')[0], pts: M.chainSweep(chainOpts(), F_MIN, F_MAX, 200) };
      }
    } else if (b.id === 'imp-reset') {
      stopAudioAll();
      pinnedCurve = null;
      pinnedCable = null;
      state = Object.assign({}, DEFAULTS, { view: state.view });
    } else if (b.id === 'imp-tone') { toggleTone(); return; }
    else if (b.id === 'imp-listen') { listen(false); return; }
    else if (b.id === 'imp-listen-ideal') { listen(true); return; }
    else return;
    changed();
  });

  $('imp-mission').addEventListener('change', function (e) {
    stopAudioAll();
    state.mission = e.target.value;
    if (MISSIONS[state.mission]) MISSIONS[state.mission].setup();
    changed();
  });
  $('imp-f').addEventListener('input', function (e) { state.f = Math.round(fromLog(+e.target.value, F_MIN, F_MAX)); changed(); });
  $('imp-r').addEventListener('input', function (e) { state.R = +e.target.value; changed(); });
  $('imp-l').addEventListener('input', function (e) { state.L = +fromLog(+e.target.value, 0.1, 20).toPrecision(2); changed(); });
  $('imp-c').addEventListener('input', function (e) { state.C = +fromLog(+e.target.value, 1, 1000).toPrecision(2); changed(); });
  $('imp-speaker').addEventListener('change', function (e) { state.speaker = e.target.value; changed(); });
  $('imp-cab').addEventListener('change', function (e) { state.cab = e.target.value; changed(); });
  $('imp-n').addEventListener('input', function (e) { state.n = +e.target.value; changed(); });
  $('imp-cable').addEventListener('input', function (e) { state.cableM = +e.target.value; changed(); });

  /* drag on any graph to sweep frequency or probe values */
  var dragging = false;
  function activePlot() {
    if (state.view === 'curve') return curveP;
    if (state.view === 'load') return loadP;
    return cableP;
  }
  function setFromPointer(e, isMove) {
    var P = activePlot();
    if (!P) return false;
    var r = canvas.getBoundingClientRect();
    var px = e.clientX - r.left, pyv = e.clientY - r.top;
    var inside = px >= P.x - 4 && px <= P.x + P.w + 4 && pyv >= P.y && pyv <= P.y + P.h;
    if (!dragging && !inside) {
      if (isMove && (state.loadProbeF || state.cableProbeF)) {
        state.loadProbeF = null;
        state.cableProbeF = null;
        draw();
      }
      return false;
    }
    var freq = Math.round(P.xf(px));
    if (state.view === 'curve') {
      state.f = freq;
      changed();
    } else if (state.view === 'load') {
      state.loadProbeF = freq;
      draw();
    } else {
      state.cableProbeF = freq;
      draw();
    }
    return true;
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (setFromPointer(e, false)) { dragging = true; canvas.setPointerCapture(e.pointerId); }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (dragging) setFromPointer(e, true);
    else {
      var P = activePlot();
      if (P) {
        var r = canvas.getBoundingClientRect(), px = e.clientX - r.left, pyv = e.clientY - r.top;
        var inside = px >= P.x && px <= P.x + P.w && pyv >= P.y && pyv <= P.y + P.h;
        canvas.style.cursor = inside ? 'ew-resize' : 'default';
        if (state.view !== 'curve') setFromPointer(e, true);
      } else canvas.style.cursor = 'default';
    }
  });
  canvas.addEventListener('pointerleave', function () {
    if (!dragging && (state.loadProbeF || state.cableProbeF)) {
      state.loadProbeF = null;
      state.cableProbeF = null;
      draw();
    }
  });
  canvas.addEventListener('pointerup', function () { dragging = false; });
  canvas.addEventListener('pointercancel', function () { dragging = false; });

  /* ── Web Audio: live Tone on Tab 1 + source-matched Listen / Ideal on Tab 3 ── */
  var audio = null, playing = null, playingIdeal = false;
  var toneOsc = null, toneGain = null;

  function ensureAC() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audio) audio = new AC();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }

  function stopTone() {
    if (toneOsc && audio) {
      var osc = toneOsc, g = toneGain;
      toneOsc = null; toneGain = null;
      try {
        g.gain.setTargetAtTime(0, audio.currentTime, 0.015);
        setTimeout(function () { try { osc.stop(); osc.disconnect(); } catch (err) { /* stopped */ } }, 70);
      } catch (err) { /* stopped */ }
    }
    var b = $('imp-tone'); if (b) b.setAttribute('aria-pressed', 'false');
  }

  function updateToneFreq() {
    if (!toneOsc || !audio || state.view !== 'curve') return;
    var f = Math.max(30, Math.min(12000, state.f));
    toneOsc.frequency.setTargetAtTime(f, audio.currentTime, 0.02);
    var zMag = M.abs(devZ(state.f));
    var gain = Math.max(0.025, Math.min(0.11, 0.065 * currentWaveScale(zMag)));
    toneGain.gain.setTargetAtTime(gain, audio.currentTime, 0.025);
  }

  function toggleTone() {
    if (toneOsc) { stopTone(); return; }
    stopListen();
    var ac = ensureAC();
    if (!ac) return;
    toneOsc = ac.createOscillator();
    toneGain = ac.createGain();
    toneOsc.type = 'sine';
    toneOsc.frequency.value = Math.max(30, Math.min(12000, state.f));
    toneGain.gain.value = 0.0001;
    toneOsc.connect(toneGain);
    toneGain.connect(ac.destination);
    toneOsc.start();
    updateToneFreq();
    var b = $('imp-tone'); if (b) b.setAttribute('aria-pressed', 'true');
  }

  function stopListen() {
    if (playing) { try { playing.stop(); } catch (err) { /* already stopped */ } playing = null; }
    playingIdeal = false;
    var b1 = $('imp-listen'); if (b1) b1.setAttribute('aria-pressed', 'false');
    var b2 = $('imp-listen-ideal'); if (b2) b2.setAttribute('aria-pressed', 'false');
  }

  function stopAudioAll() {
    stopTone();
    stopListen();
  }

  function synthSource(ac, sourceKey) {
    var sr = ac.sampleRate, len = Math.round(sr * 2.2), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    if (sourceKey === 'pickup') {
      var notes = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]; // E major strum
      notes.forEach(function (f, k) {
        var start = Math.round(sr * 0.018 * k), N = Math.round(sr / f), ring = new Float32Array(N);
        var seed = 1234 + k * 77;
        for (var i = 0; i < N; i++) { seed = (seed * 16807) % 2147483647; ring[i] = (seed / 2147483647) * 2 - 1; }
        var idx = 0, prev = 0;
        for (var s = start; s < len; s++) {
          var cur = ring[idx];
          var next = 0.4985 * (cur + prev) + 0.0015 * cur;
          prev = cur; ring[idx] = next; idx = (idx + 1) % N;
          d[s] += cur * 0.16;
        }
      });
    } else if (sourceKey === 'dynamic') {
      // Crisp broadband speech-like transients + harmonic vowel bursts
      var seed2 = 9182;
      for (var t0 = 0; t0 < 4; t0++) {
        var st = Math.round(sr * (0.04 + t0 * 0.48));
        var dur = Math.round(sr * 0.28);
        for (var j = 0; j < dur && st + j < len; j++) {
          var env = Math.sin(Math.PI * j / dur);
          seed2 = (seed2 * 16807) % 2147483647;
          var noise = ((seed2 / 2147483647) * 2 - 1) * Math.exp(-j / (sr * 0.025));
          var f0 = 140 + t0 * 24;
          var voice = 0;
          for (var h = 1; h <= 8; h++) voice += Math.sin(2 * Math.PI * f0 * h * j / sr) / h;
          d[st + j] += (noise * 0.35 + voice * 0.14) * env;
        }
      }
    } else {
      // Bright chord progression for keys / phone out
      var chord = sourceKey === 'keys' ? [261.63, 329.63, 392.0, 493.88] : [220, 277.18, 329.63, 440, 659.25];
      for (var s2 = 0; s2 < len; s2++) {
        var sec = s2 / sr;
        var env2 = Math.min(1, sec / 0.02) * Math.exp(-sec * 1.4);
        var val = 0;
        for (var c = 0; c < chord.length; c++) {
          val += Math.sin(2 * Math.PI * chord[c] * sec) * 0.22 + Math.sin(2 * Math.PI * chord[c] * 2 * sec) * 0.10 + Math.sin(2 * Math.PI * chord[c] * 4 * sec) * 0.05;
        }
        d[s2] = val * env2 * 0.45;
      }
    }
    return buf;
  }

  function firFor(ac, opts) {
    var N = 1024, sr = ac.sampleRate, H = new Float64Array(N / 2 + 1);
    for (var k = 0; k <= N / 2; k++) {
      var f = Math.max(5, k * sr / N);
      H[k] = M.abs(M.chain(opts, Math.min(f, 22000)));
    }
    var ir = ac.createBuffer(1, N, sr), h = ir.getChannelData(0);
    for (var n = 0; n < N; n++) {
      var m = n - N / 2, acc = H[0];
      for (var j = 1; j < N / 2; j++) acc += 2 * H[j] * Math.cos(2 * Math.PI * j * m / N);
      acc += H[N / 2] * Math.cos(Math.PI * m);
      h[n] = acc / N * (0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1)));
    }
    return ir;
  }

  function listen(useIdeal) {
    var wasSame = playing && (playingIdeal === !!useIdeal);
    stopListen();
    stopTone();
    if (wasSame) return;
    var ac = ensureAC();
    if (!ac) return;
    var opts = useIdeal ? { source: state.source, input: 'hiz', cableM: 1, cablePfPerM: 100 } : chainOpts();
    var src = ac.createBufferSource();
    src.buffer = synthSource(ac, state.source);
    var conv = ac.createConvolver();
    conv.normalize = false;
    conv.buffer = firFor(ac, opts);
    var g = ac.createGain(); g.gain.value = 0.8;
    src.connect(conv); conv.connect(g); g.connect(ac.destination);
    src.onended = function () { if (playing === src) stopListen(); };
    src.start();
    playing = src;
    playingIdeal = !!useIdeal;
    $(useIdeal ? 'imp-listen-ideal' : 'imp-listen').setAttribute('aria-pressed', 'true');
  }

  /* ── "Try it" presets from the lesson text ─────────────────────────────── */
  var PRESETS = {
    resistor: function () { state.view = 'curve'; state.device = 'resistor'; state.R = 8; state.f = 1000; },
    coil: function () { state.view = 'curve'; state.device = 'inductor'; state.R = 1; state.L = 1; state.f = 1000; },
    cap: function () { state.view = 'curve'; state.device = 'capacitor'; state.C = 10; state.f = 1000; },
    crossover: function () { var cp = M.crossoverPreset(8, 2000); state.view = 'curve'; state.device = 'crossover'; state.R = 8; state.L = +(cp.L * 1000).toPrecision(2); state.C = +(cp.C * 1e6).toPrecision(2); state.f = 2000; },
    resonance: function () { state.view = 'curve'; state.device = 'rlc'; state.R = 4; state.L = 2; state.C = 50; state.f = 200; },
    speaker: function () { state.view = 'curve'; state.device = 'speaker'; state.speaker = 'woofer8'; state.f = 48; },
    ported: function () { state.view = 'curve'; state.device = 'speaker'; state.speaker = 'ported8'; state.f = 45; },
    threeBoxes: function () { state.view = 'load'; state.cab = 'woofer8'; state.n = 3; state.wiring = 'parallel'; state.ampMin = 4; },
    fourSP: function () { state.view = 'load'; state.cab = 'woofer8'; state.n = 4; state.wiring = 'sp'; state.ampMin = 4; },
    micSnake: function () { state.view = 'cable'; state.source = 'dynamic'; state.input = 'mic'; state.cableType = 'std'; state.cableM = 50; },
    guitarMic: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'mic'; state.cableType = 'std'; state.cableM = 6; },
    longCable: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'hiz'; state.cableType = 'std'; state.cableM = 25; },
    diFix: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'di'; state.cableType = 'std'; state.cableM = 30; }
  };
  var pulseTimer = 0;
  document.getElementById('main-content').addEventListener('click', function (e) {
    var btn = e.target.closest('.imp-try-btn[data-preset]');
    if (!btn) return;
    var fn = PRESETS[btn.dataset.preset];
    if (!fn) return;
    stopAudioAll();
    state.mission = 'sandbox';
    fn();
    changed();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    root.classList.add('is-pulsed');
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(function () { root.classList.remove('is-pulsed'); }, 900);
  });

  changed();

  /* ── Check your understanding ──────────────────────────────────────────── */
  var quiz = document.querySelectorAll('.imp-q');
  function score() {
    var right = document.querySelectorAll('.imp-q.is-right').length;
    var s = $('imp-quiz-score');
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
      var why = q.querySelector('.imp-why');
      if (why) { why.hidden = false; why.firstElementChild.textContent = ok ? 'Right. ' : 'Not quite. '; }
      score();
    });
  });
  var quizReset = $('imp-quiz-reset');
  if (quizReset) {
    quizReset.addEventListener('click', function () {
      quiz.forEach(function (q) {
        q.classList.remove('is-right');
        q.querySelectorAll('button[data-choice]').forEach(function (x) { x.classList.remove('is-picked', 'is-wrong'); x.removeAttribute('aria-pressed'); });
        var why = q.querySelector('.imp-why');
        if (why) why.hidden = true;
      });
      score();
    });
  }
  score();
})();
