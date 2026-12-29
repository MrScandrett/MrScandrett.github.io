/* Impedance lesson: the lab (impedance curve + phasor/speaker cutaway/crossover schematic + V/I/P waves,
 * speaker loads with Kirchhoff-scaled current + damping factor + kick hit audio, source → cable → input
 * with shunt-C + harmonic waveforms + looping live A/B audio, guided challenges) and quiz.
 * Maths lives in impedance-model.js (tested in tests/impedance-model.test.mjs). */
(function () {
  'use strict';
  var M = window.ImpedanceModel;
  var root = document.getElementById('imp-workbench');
  if (!M || !root) return;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('imp-canvas');
  var COL = {
    bg: '#060a12', grid: 'rgba(255,255,255,0.07)', grid2: 'rgba(255,255,255,0.14)', text: '#dce2ea', muted: '#9aa6b8',
    amber: '#f0b448', cyan: '#59c8d8', green: '#66d28a', red: '#ff766c', violet: '#b79cff'
  };
  var F_MIN = 20, F_MAX = 20000;

  var DEFAULTS = {
    view: 'cable',
    device: 'speaker', R: 8, L: 1, C: 100, speaker: 'woofer8', f: 1000,
    cab: 'woofer8', n: 2, wiring: 'parallel', ampMin: 4, spkCable: 'awg12',
    source: 'pickup', input: 'mic', cableType: 'std', cableM: 6,
    mission: 'sandbox',
    loadProbeF: null,
    cableProbeF: null,
    loop: false,
    xoverMode: null
  };
  var state = Object.assign({}, DEFAULTS);
  var RATED_W8 = 500;
  var pinnedCurve = null;
  var pinnedCable = null;
  var solvedMissions = {};
  var W_NOW = 680, H_NOW = 320;

  var view = SimKit.canvas2d(canvas, { onResize: function () { draw(); } });
  var t = 0;

  function fs(base, W, H) {
    var w = W || W_NOW, h = H || H_NOW;
    var scale = (w > 900 || h > 420) ? 1.18 : 1;
    return Math.round(Math.max(10.5, base) * scale);
  }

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
  function spkCableInfo() { return M.SPEAKER_CABLES[state.spkCable] || M.SPEAKER_CABLES.awg12; }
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
    ctx.font = '600 ' + fs(10.5) + 'px system-ui, sans-serif';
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
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.strokeRect(P.x + 0.5, P.y + 0.5, P.w, P.h);
  }
  function label(ctx, text, x, y, color, align, size, weight) {
    ctx.font = (weight || 700) + ' ' + fs(size || 11) + 'px system-ui, sans-serif';
    ctx.fillStyle = color || COL.text;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }
  function pillLabel(ctx, text, x, y, color, align, size, weight) {
    ctx.save();
    var sz = fs(size || 10.5);
    ctx.font = (weight || 750) + ' ' + sz + 'px system-ui, sans-serif';
    var tw = ctx.measureText(text).width;
    var padX = 5, h = sz + 6;
    var bx = align === 'center' ? x - tw / 2 - padX : align === 'right' ? x - tw - padX : x - padX;
    var by = y - h / 2;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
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
  function panel(ctx, x, y, w, h, title) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 8);
    else ctx.rect(x, y, w, h);
    ctx.fill(); ctx.stroke();
    label(ctx, title, x + 8, y + 11, COL.muted, 'left', 10.5, 750);
  }

  /* ── View 1: impedance curve + adaptive side panel + V/I/P waves ──────── */
  var Z_MIN = 0.5, Z_MAX = 2000;
  function zy(P, z) {
    var c = Math.min(Z_MAX, Math.max(Z_MIN, z));
    return P.y + P.h * (1 - Math.log(c / Z_MIN) / Math.log(Z_MAX / Z_MIN));
  }
  function py(P, deg) { return P.y + P.h * (0.5 - deg / 180); }

  var curveP = null, loadP = null, cableP = null;

  function drawCurve(ctx, W, H) {
    var narrow = W < 620;
    var plotW = narrow ? W - 56 : Math.round(W * 0.58);
    var plotH = narrow ? Math.round(H * 0.54) : H - 42;
    var P = plotBox(48, 14, plotW - 48 - (narrow ? 0 : 32), plotH - 14);
    curveP = P;
    freqGrid(ctx, P);

    // ohm grid
    ctx.font = '600 ' + fs(10.5, W, H) + 'px system-ui, sans-serif';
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

    // frequency band labels inside bottom of plot
    var bands = [[20, 60, 'sub'], [60, 250, 'bass'], [250, 4000, 'mids'], [4000, 20000, 'treble']];
    bands.forEach(function (b) {
      label(ctx, b[2], (P.fx(b[0]) + P.fx(b[1])) / 2, P.y + P.h - 10, 'rgba(220,226,234,0.62)', 'center', 10.5, 680);
    });
    frame(ctx, P);

    var pts = M.sweep(devZ, F_MIN, F_MAX, Math.max(140, Math.round(P.w / 2)));

    // helper reactance / branch curves
    if (state.device === 'rlc' || state.device === 'inductor' || state.device === 'capacitor') {
      ctx.save(); ctx.setLineDash([2, 4]); ctx.lineWidth = 1.3;
      if (state.device !== 'capacitor') {
        ctx.strokeStyle = 'rgba(183,156,255,0.78)'; ctx.beginPath();
        pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, M.xL(state.L / 1000, p.f)); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
        ctx.stroke();
        pillLabel(ctx, 'XL = 2πfL', P.x + P.w - 6, Math.max(P.y + 14, zy(P, M.xL(state.L / 1000, F_MAX)) + 12), COL.violet, 'right', 10.5);
      }
      if (state.device !== 'inductor') {
        ctx.strokeStyle = 'rgba(102,210,138,0.78)'; ctx.beginPath();
        pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, M.xC(state.C / 1e6, p.f)); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
        ctx.stroke();
        pillLabel(ctx, 'XC = 1 ÷ 2πfC', P.x + 8, Math.max(P.y + 14, zy(P, M.xC(state.C / 1e6, F_MIN)) + 12), COL.green, 'left', 10.5);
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
      pillLabel(ctx, 'woofer (R+L)', P.x + P.w - 6, Math.max(P.y + 24, zy(P, M.abs(M.crossoverBranches(dp, F_MAX).woofer)) + 12), COL.violet, 'right', 10.5);
      pillLabel(ctx, 'tweeter (R+C)', P.x + 8, Math.max(P.y + 24, zy(P, M.abs(M.crossoverBranches(dp, F_MIN).tweeter)) + 12), COL.green, 'left', 10.5);
    }

    if (state.device === 'speaker') {
      var sp = M.SPEAKERS[state.speaker];
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(240,180,72,0.5)';
      var Yn = zy(P, sp.nominal);
      ctx.beginPath(); ctx.moveTo(P.x, Yn); ctx.lineTo(P.x + P.w, Yn); ctx.stroke(); ctx.restore();
      var nomOnLeft = state.f > 800;
      pillLabel(ctx, 'nominal: ' + sp.nominal + ' Ω', nomOnLeft ? P.x + 8 : P.x + P.w - 8, Yn + 14, COL.amber, nomOnLeft ? 'left' : 'right', 10.5, 680);
      if (sp.fb) {
        var lowPts = pts.filter(function (p) { return p.f < 160; });
        var valley = lowPts.reduce(function (m, p) { return p.mag < m.mag ? p : m; }, lowPts[0]);
        var p1 = lowPts.filter(function (p) { return p.f < valley.f; }).reduce(function (m, p) { return p.mag > m.mag ? p : m; }, lowPts[0]);
        var p2 = lowPts.filter(function (p) { return p.f > valley.f; }).reduce(function (m, p) { return p.mag > m.mag ? p : m; }, valley);
        var x1p = P.fx(p1.f), y1p = zy(P, p1.mag);
        var xvp = P.fx(valley.f), yvp = zy(P, valley.mag);
        var x2p = P.fx(p2.f), y2p = zy(P, p2.mag);
        var l1y = Math.max(P.y + 22, y1p - 16);
        var l2y = Math.max(P.y + 22, y2p - 16);
        ctx.save(); ctx.strokeStyle = 'rgba(220,226,234,0.38)'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1p, y1p - 2); ctx.lineTo(x1p, l1y + 6);
        ctx.moveTo(x2p, y2p - 2); ctx.lineTo(x2p + 12, l2y + 6);
        ctx.stroke(); ctx.restore();
        pillLabel(ctx, 'fL ' + Math.round(p1.f) + ' Hz', Math.max(P.x + 30, x1p - 4), l1y, COL.text, 'center', 10.5, 700);
        pillLabel(ctx, 'port fb ' + sp.fb + ' Hz', xvp, Math.min(P.y + P.h - 24, yvp + 16), COL.cyan, 'center', 10.5, 750);
        pillLabel(ctx, 'fH ' + Math.round(p2.f) + ' Hz', x2p + 14, l2y, COL.text, 'left', 10.5, 700);
      } else {
        pillLabel(ctx, 'resonance fs ' + sp.fs + ' Hz', P.fx(sp.fs) + 8, Math.max(P.y + 22, zy(P, sp.Re + M.speakerParts(sp).Res) - 2), COL.text, 'left', 10.5, 680);
      }
    }

    // pinned comparison curve
    if (pinnedCurve) {
      ctx.save(); ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(220,226,234,0.62)'; ctx.setLineDash([2, 3]);
      ctx.beginPath();
      pinnedCurve.pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, p.mag); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.stroke(); ctx.restore();
    }

    // gradient fill under |Z| curve
    ctx.save();
    var grad = ctx.createLinearGradient(0, P.y, 0, P.y + P.h);
    grad.addColorStop(0, 'rgba(240,180,72,0.18)');
    grad.addColorStop(1, 'rgba(240,180,72,0.01)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    pts.forEach(function (p, i) { var X = P.fx(p.f), Y = zy(P, p.mag); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.lineTo(P.fx(pts[pts.length - 1].f), P.y + P.h);
    ctx.lineTo(P.fx(pts[0].f), P.y + P.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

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
    ctx.font = '800 ' + fs(11, W, H) + 'px system-ui, sans-serif';
    var tw = ctx.measureText(tag).width + 10;
    var tx = Math.min(P.x + P.w - tw - 2, Math.max(P.x + 2, MX - tw / 2));
    ctx.fillStyle = 'rgba(6,10,18,0.9)'; ctx.fillRect(tx, P.y + 2, tw, 18);
    label(ctx, tag, tx + 5, P.y + 11, COL.text, 'left', 11, 800);

    // legend with subtle backdrop (raised above band labels)
    var legLines = pinnedCurve ? 3 : 2;
    var legY = P.y + P.h - 20 - legLines * 14;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.82)';
    ctx.fillRect(P.x + 3, legY - 4, pinnedCurve ? 138 : 90, legLines * 14 + 4);
    if (pinnedCurve) label(ctx, '·· pin: ' + pinnedCurve.label, P.x + 6, legY + 3, 'rgba(220,226,234,0.88)', 'left', 10.5);
    label(ctx, '— |Z| (ohms)', P.x + 6, legY + (pinnedCurve ? 17 : 3), COL.amber, 'left', 10.5);
    label(ctx, '- - phase', P.x + 6, legY + (pinnedCurve ? 31 : 17), COL.cyan, 'left', 10.5);

    // adaptive side panels
    var sx, sy, sw, sh1, sh2;
    if (narrow) { sx = 10; sy = plotH + 22; sw = (W - 30) / 2; sh1 = sh2 = H - sy - 8; }
    else { sx = plotW + 8; sy = 14; sw = W - sx - 10; sh1 = Math.round((H - 28) * 0.56); sh2 = H - 28 - sh1 - 10; }
    if (state.device === 'speaker') drawSpeakerCutaway(ctx, sx, sy, sw, sh1, M.SPEAKERS[state.speaker], state.f);
    else if (state.device === 'crossover') drawCrossoverSchematic(ctx, sx, sy, sw, sh1, devParams(), state.f);
    else drawPhasor(ctx, sx, sy, sw, sh1, z);

    if (narrow) drawWaves(ctx, sx + sw + 10, sy, sw, sh2, z);
    else drawWaves(ctx, sx, sy + sh1 + 10, sw, sh2, z);
  }

  function drawPhasor(ctx, x, y, w, h, z) {
    panel(ctx, x, y, w, h, 'IMPEDANCE TRIANGLE');
    var cx0 = x + 22, cy0 = y + h / 2 + 6;
    var maxW = w - 44, maxH = h / 2 - 22;
    var R = z.re, X = z.im;
    var xl = state.device === 'rlc' ? M.xL(state.L / 1000, state.f) : 0;
    var xc = state.device === 'rlc' ? M.xC(state.C / 1e6, state.f) : 0;
    var scaleY = state.device === 'rlc' ? Math.max(Math.abs(X), Math.min(Math.max(xl, xc), Math.max(R * 3.5, Math.abs(X) * 1.3))) : Math.abs(X);
    var s = Math.min(maxW / Math.max(Math.abs(R), 1e-9), maxH / Math.max(scaleY, 1e-9));
    var ex = cx0 + R * s, ey = cy0 - X * s;

    // axes
    ctx.strokeStyle = COL.grid2;
    ctx.beginPath(); ctx.moveTo(x + 10, cy0); ctx.lineTo(x + w - 8, cy0); ctx.moveTo(cx0, y + 22); ctx.lineTo(cx0, y + h - 8); ctx.stroke();
    label(ctx, '+X coil', cx0 + 4, y + 28, COL.violet, 'left', 10.5, 650);
    label(ctx, '−X capacitor', cx0 + 4, y + h - 14, COL.green, 'left', 10.5, 650);

    // For R + L + C, show opposing +XL and -XC vectors so cancellation at f0 is unmistakable
    if (state.device === 'rlc') {
      var upY = Math.max(y + 24, cy0 - xl * s);
      var dnY = Math.min(y + h - 10, cy0 + xc * s);
      ctx.save();
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(183,156,255,0.62)';
      ctx.beginPath(); ctx.moveTo(ex - 5, cy0); ctx.lineTo(ex - 5, upY); ctx.stroke();
      ctx.strokeStyle = 'rgba(102,210,138,0.62)';
      ctx.beginPath(); ctx.moveTo(ex + 5, cy0); ctx.lineTo(ex + 5, dnY); ctx.stroke();
      ctx.setLineDash([]);
      // arrowheads
      ctx.fillStyle = 'rgba(183,156,255,0.75)';
      ctx.beginPath(); ctx.moveTo(ex - 5, upY - 2); ctx.lineTo(ex - 8, upY + 4); ctx.lineTo(ex - 2, upY + 4); ctx.fill();
      ctx.fillStyle = 'rgba(102,210,138,0.75)';
      ctx.beginPath(); ctx.moveTo(ex + 5, dnY + 2); ctx.lineTo(ex + 2, dnY - 4); ctx.lineTo(ex + 8, dnY - 4); ctx.fill();
      ctx.restore();
    }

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
    var xNegligible = Math.abs(X) < Math.max(0.02, Math.abs(R) * 0.015);
    var rNegligible = Math.abs(R) < Math.max(0.02, Math.abs(X) * 0.015);

    if (!rNegligible) {
      label(ctx, 'R ' + fmtOhm(R), Math.max(cx0 + 26, (cx0 + ex) / 2), cy0 + (X >= 0 ? 12 : -12), COL.text, 'center', 10.5);
    } else {
      label(ctx, 'R 0 Ω', cx0 + 4, cy0 + (X >= 0 ? 12 : -12), COL.muted, 'left', 10.5);
    }

    if (xNegligible) {
      pillLabel(ctx, state.device === 'rlc' ? 'XL = XC (canceled!)' : 'X = 0 Ω (in phase)', cx0 + maxW * 0.52, cy0 - 14, COL.green, 'center', 10.5);
    } else {
      var xLabelX = Math.min(ex + 8, x + w - 62);
      var xLabelY = (cy0 + ey) / 2;
      if (Math.abs(xLabelY - cy0) < 12) xLabelY = cy0 + (X >= 0 ? -14 : 14);
      label(ctx, 'X ' + fmtOhm(Math.abs(X)), xLabelX, xLabelY, X >= 0 ? COL.violet : COL.green, 'left', 10.5);
    }
    label(ctx, '|Z| ' + fmtOhm(M.abs(z)), x + w - 8, y + h - 10, COL.amber, 'right', 10.5, 800);
    label(ctx, 'φ ' + fmtDeg(M.phaseDeg(z)), cx0 + 22, cy0 + (ang >= 0 ? -10 : 10), COL.cyan, 'left', 10.5, 800);
  }

  function drawSpeakerCutaway(ctx, x, y, w, h, sp, f) {
    panel(ctx, x, y, w, h, sp.fb ? 'PORTED BOX MOTION' : 'CONE MOTION & BACK-EMF');
    var motion = M.speakerMotion(sp, f);
    var osc = reduced ? 0.65 : Math.sin(t * 7);
    var coneDx = osc * motion.cone * 9;

    // Enclosure cross-section
    var boxX = x + 12, boxY = y + 26, boxW = Math.min(116, w * 0.44), boxH = h - 46;
    ctx.save();
    ctx.fillStyle = '#0d131f';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Acoustic stuffing / internal space hint
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(boxX + 3, boxY + 3, boxW - 6, boxH - 6);

    // Driver cutout on right wall of enclosure
    var cy = boxY + (sp.fb ? boxH * 0.39 : boxH * 0.5);
    var rimR = Math.min(28, boxH * (sp.fb ? 0.25 : 0.34));
    var frontX = boxX + boxW;
    // Clear baffle opening
    ctx.fillStyle = COL.bg;
    ctx.fillRect(frontX - 3, cy - rimR, 6, rimR * 2);

    // Magnet + pole piece inside box
    var magX = frontX - 34;
    ctx.fillStyle = '#253042';
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(magX, cy - 12, 14, 24);
    ctx.strokeRect(magX, cy - 12, 14, 24);

    // Voice coil (amber glow proportional to current, cyan halo proportional to back-EMF)
    var coilX = magX + 10 + coneDx;
    ctx.strokeStyle = motion.backEmf > 0.55 ? COL.cyan : COL.amber;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(coilX, cy - 8, 8, 16);

    // Spider / suspension + cone moving with coneDx
    var apexX = coilX + 8;
    var coneFrontX = frontX + 6 + coneDx;
    ctx.strokeStyle = COL.amber;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(frontX, cy - rimR);
    ctx.lineTo(coneFrontX, cy - rimR + 3);
    ctx.lineTo(apexX, cy - 7);
    ctx.lineTo(apexX, cy + 7);
    ctx.lineTo(coneFrontX, cy + rimR - 3);
    ctx.lineTo(frontX, cy + rimR);
    ctx.stroke();

    // Dust cap
    ctx.fillStyle = 'rgba(240,180,72,0.22)';
    ctx.beginPath();
    ctx.arc(apexX + 2, cy, 7, -Math.PI / 2, Math.PI / 2);
    ctx.fill();

    // Ported bass-reflex tube at bottom of box
    if (sp.fb) {
      var portH = 14, portY = boxY + boxH - portH - 6, portLen = Math.min(48, boxW * 0.48);
      var portX = frontX - portLen;
      ctx.fillStyle = '#060a12';
      ctx.fillRect(portX, portY, portLen + 4, portH);
      ctx.strokeStyle = 'rgba(89,200,216,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(portX, portY); ctx.lineTo(frontX, portY);
      ctx.moveTo(portX, portY + portH); ctx.lineTo(frontX, portY + portH);
      ctx.stroke();
      // Oscillating port air plug
      var portOsc = reduced ? 0.7 : Math.sin(t * 7 + Math.PI * 0.5);
      var plugX = portX + portLen * 0.5 + portOsc * motion.port * 11;
      var plugAlpha = 0.25 + motion.port * 0.75;
      ctx.fillStyle = 'rgba(89,200,216,' + plugAlpha.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(plugX, portY + portH / 2, 4.5, 0, 7); ctx.fill();
      if (motion.port > 0.25) {
        ctx.strokeStyle = COL.cyan;
        ctx.lineWidth = 1.6;
        var dir = portOsc >= 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(plugX - dir * 8, portY + portH / 2);
        ctx.lineTo(plugX + dir * 10, portY + portH / 2);
        ctx.lineTo(plugX + dir * 5, portY + portH / 2 - 3);
        ctx.moveTo(plugX + dir * 10, portY + portH / 2);
        ctx.lineTo(plugX + dir * 5, portY + portH / 2 + 3);
        ctx.stroke();
      }
      label(ctx, 'PORT', portX - 4, portY + portH / 2, COL.cyan, 'right', 10.5, 750);
    }
    ctx.restore();

    // Right column meters
    var mx = boxX + boxW + 18, mw = Math.max(40, x + w - mx - 12);
    function bar(by, lbl, val, color) {
      label(ctx, lbl, mx, by, COL.text, 'left', 10.5, 700);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(mx, by + 9, mw, 7);
      ctx.fillStyle = color;
      ctx.fillRect(mx, by + 9, Math.max(2, mw * Math.min(1, val)), 7);
    }
    bar(y + 34, 'Cone excursion', motion.cone, COL.amber);
    bar(y + 62, 'Back-EMF (|Z| peak)', motion.backEmf, COL.violet);
    if (sp.fb) {
      bar(y + 90, 'Port air motion', motion.port, COL.cyan);
    } else {
      label(ctx, 'Sealed box: no port', mx, y + 95, COL.muted, 'left', 10.5);
    }
    var stateNote = sp.fb && Math.abs(f - sp.fb) < 8
      ? 'At fb: port carries bass, cone pauses'
      : Math.abs(f - sp.fs) < 10 && !sp.fb
        ? 'At fs: cone swings free → high Z'
        : 'Phase φ ' + fmtDeg(M.phaseDeg(M.speakerZ(sp, f)));
    label(ctx, stateNote, x + w - 8, y + h - 10, COL.cyan, 'right', 10.5, 750);
  }

  function drawCrossoverSchematic(ctx, x, y, w, h, dp, f) {
    panel(ctx, x, y, w, h, '2-WAY CROSSOVER SPLIT');
    var sp = M.crossoverSplit(dp, f);
    var ay = y + h * 0.44, ax = x + 16, splitX = x + 56, compX = splitX + 22;
    var wy = y + 38, ty = y + h - 50, drvX = x + w - 58;

    // Amp node
    ctx.fillStyle = '#141b28'; ctx.strokeStyle = COL.amber; ctx.lineWidth = 1.5;
    ctx.fillRect(ax, ay - 13, 30, 26); ctx.strokeRect(ax, ay - 13, 30, 26);
    label(ctx, 'AMP', ax + 15, ay, COL.text, 'center', 10.5, 800);

    // Split bus + branches
    ctx.strokeStyle = COL.amber; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax + 30, ay); ctx.lineTo(splitX, ay); ctx.stroke();

    function drawBranch(by, frac, color, isCoil, name) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28 + 0.72 * frac;
      ctx.lineWidth = 1.4 + 1.8 * frac;
      ctx.beginPath();
      ctx.moveTo(splitX, ay); ctx.lineTo(splitX, by); ctx.lineTo(compX, by);
      ctx.stroke();

      // Coil or Capacitor symbol
      if (isCoil) {
        ctx.beginPath();
        for (var c = 0; c < 3; c++) {
          var cx = compX + c * 10;
          ctx.arc(cx + 5, by, 5, Math.PI, 0, false);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(compX, by); ctx.lineTo(compX + 11, by);
        ctx.moveTo(compX + 11, by - 8); ctx.lineTo(compX + 11, by + 8);
        ctx.moveTo(compX + 19, by - 8); ctx.lineTo(compX + 19, by + 8);
        ctx.moveTo(compX + 19, by); ctx.lineTo(compX + 30, by);
        ctx.stroke();
      }

      // Wire to driver + moving current pulse
      ctx.beginPath(); ctx.moveTo(compX + 30, by); ctx.lineTo(drvX, by); ctx.stroke();
      if (!reduced && frac > 0.04) {
        var span = drvX - (compX + 30);
        var u = ((t * (0.6 + frac * 1.4)) % 1);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(compX + 30 + span * u, by, 3, 0, 7); ctx.fill();
      }

      // Driver circle
      ctx.fillStyle = '#1b2230';
      ctx.beginPath(); ctx.arc(drvX + 14, by, isCoil ? 14 : 10, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
      label(ctx, name, drvX + 32, by, color, 'left', 10.5, 750);
    }

    drawBranch(wy, sp.wooferFrac, COL.violet, true, Math.round(sp.wooferFrac * 100) + '%');
    drawBranch(ty, sp.tweeterFrac, COL.green, false, Math.round(sp.tweeterFrac * 100) + '%');

    // Bottom horizontal split bars
    var bx = x + 12, bw = w - 24, barY = y + h - 18;
    var wW = Math.round(bw * sp.wooferFrac);
    ctx.fillStyle = 'rgba(183,156,255,0.65)';
    ctx.fillRect(bx, barY, wW, 8);
    ctx.fillStyle = 'rgba(102,210,138,0.65)';
    ctx.fillRect(bx + wW, barY, bw - wW, 8);
    label(ctx, 'Woofer ' + Math.round(sp.wooferFrac * 100) + '%', bx, barY - 9, COL.violet, 'left', 10.5, 750);
    label(ctx, 'Tweeter ' + Math.round(sp.tweeterFrac * 100) + '%', bx + bw, barY - 9, COL.green, 'right', 10.5, 750);
  }

  function currentWaveScale(zMag) {
    var refZ = state.device === 'speaker'
      ? M.SPEAKERS[state.speaker].nominal
      : (state.device === 'capacitor' ? 16 : Math.max(1, state.R));
    return Math.max(0.24, Math.min(0.95, 0.72 * Math.pow(refZ / Math.max(0.1, zMag), 0.42)));
  }

  function drawWaves(ctx, x, y, w, h, z) {
    panel(ctx, x, y, w, h, 'VOLTAGE, CURRENT & POWER');
    var ph = Math.atan2(z.im, z.re); // current lags voltage by φ
    var mid = y + h * 0.52, amp = Math.max(10, h * 0.50 - 24);
    var iAmp = amp * currentWaveScale(M.abs(z));
    var x0 = x + 8, x1 = x + w - 8;
    ctx.strokeStyle = COL.grid2; ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1, mid); ctx.stroke();

    // Instantaneous power p(t) = v(t) * i(t) shaded: green > 0 (dissipated), violet < 0 (returned to source)
    ctx.save();
    for (var px = x0; px < x1; px += 2) {
      var th = (px - x0) / (x1 - x0) * Math.PI * 4 - t * 2.2;
      var vNorm = Math.sin(th);
      var iNorm = Math.sin(th - ph) * (iAmp / amp);
      var pVal = vNorm * iNorm;
      var barH = Math.abs(pVal) * amp * 0.9;
      ctx.fillStyle = pVal >= 0 ? 'rgba(102,210,138,0.22)' : 'rgba(183,156,255,0.28)';
      ctx.fillRect(px, pVal >= 0 ? mid - barH : mid, 2, barH);
    }
    ctx.restore();

    function wave(color, shift, a, dash) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      for (var pxx = x0; pxx <= x1; pxx += 2) {
        var thw = (pxx - x0) / (x1 - x0) * Math.PI * 4 - t * 2.2;
        var Y = mid - a * Math.sin(thw - shift);
        if (pxx === x0) ctx.moveTo(pxx, Y); else ctx.lineTo(pxx, Y);
      }
      ctx.stroke(); ctx.restore();
    }
    wave(COL.amber, 0, amp);
    wave(COL.cyan, ph, iAmp, [5, 3]);

    // Phase-gap bracket between a V crest and nearest I crest when |φ| >= 8°
    var deg = Math.round(M.phaseDeg(z));
    if (Math.abs(deg) >= 8) {
      var span = x1 - x0;
      var phaseShift = t * 2.2;
      var k = Math.ceil((Math.PI * 0.5 + phaseShift) / (Math.PI * 2));
      var thPeak = k * Math.PI * 2 + Math.PI * 0.5;
      var xV = x0 + ((thPeak - phaseShift) / (Math.PI * 4)) * span;
      var xI = x0 + ((thPeak + ph - phaseShift) / (Math.PI * 4)) * span;
      if (xI < x0 + 6 || xI > x1 - 6 || xV < x0 + 6 || xV > x1 - 6) {
        k -= 1;
        thPeak = k * Math.PI * 2 + Math.PI * 0.5;
        xV = x0 + ((thPeak - phaseShift) / (Math.PI * 4)) * span;
        xI = x0 + ((thPeak + ph - phaseShift) / (Math.PI * 4)) * span;
      }
      if (xV >= x0 + 4 && xV <= x1 - 4 && xI >= x0 + 4 && xI <= x1 - 4) {
        var by = mid - amp - 5;
        ctx.save();
        ctx.strokeStyle = COL.cyan; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xV, by + 4); ctx.lineTo(xV, by); ctx.lineTo(xI, by); ctx.lineTo(xI, by + 4);
        ctx.stroke();
        ctx.restore();
        label(ctx, 'φ', (xV + xI) / 2, by - 5, COL.cyan, 'center', 10.5, 800);
      }
    }

    label(ctx, '— V', x1 - 56, y + 11, COL.amber, 'right', 10.5, 800);
    label(ctx, '- - I', x1 - 28, y + 11, COL.cyan, 'right', 10.5, 800);
    label(ctx, '■ P', x1 - 3, y + 11, COL.green, 'right', 10.5, 800);
    var txt = Math.abs(deg) < 2 ? 'I in step (all power absorbed)' : deg > 0 ? 'I lags ' + deg + '° (purple = returned)' : 'I leads ' + (-deg) + '° (purple = returned)';
    pillLabel(ctx, txt, x + 8, y + h - 10, COL.cyan, 'left', 10.5, 750);
  }

  /* ── View 2: speaker loads ─────────────────────────────────────────────── */
  function drawLoad(ctx, W, H) {
    var sp = M.SPEAKERS[state.cab];
    var top = Math.round(H * 0.43);
    drawWiring(ctx, 10, 8, W - 20, top - 12, sp);
    var P = plotBox(48, top + 6, W - 92, H - top - 28);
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
    pillLabel(ctx, floorMsg, P.x + P.w - 6, Math.min(P.y + P.h - 10, y(iecFloor) + 12), COL.red, 'right', 10.5);

    ctx.font = '600 ' + fs(10.5, W, H) + 'px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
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
    pillLabel(ctx, 'nominal load ' + fmtOhm(nominal), P.x + 6, y(nominal) - 10, COL.text, 'left', 10.5);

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
    pillLabel(ctx, 'lowest ' + fmtOhm(minPt.z) + ' at ' + fmtHz(minPt.f), P.fx(minPt.f) + minOx, minLabelY, minCol, minAlign, 10.5, 800);
    pillLabel(ctx, '— what the amp really sees, note by note', P.x + 6, P.y + 11, COL.amber, 'left', 10.5);

    if (state.loadProbeF) {
      var pf = state.loadProbeF;
      var pz = M.abs(M.loadZc(state.n, M.speakerZ(sp, pf), state.wiring));
      var cab = spkCableInfo();
      var V = Math.sqrt(RATED_W8 * 8);
      var pI = V / (pz + cab.rCable);
      var PX = P.fx(pf), PY = y(pz);
      ctx.strokeStyle = 'rgba(89,200,216,0.65)';
      ctx.beginPath(); ctx.moveTo(PX, P.y); ctx.lineTo(PX, P.y + P.h); ctx.stroke();
      ctx.fillStyle = COL.cyan; ctx.beginPath(); ctx.arc(PX, PY, 4.5, 0, 7); ctx.fill();
      var pAlign = pf > 4000 ? 'right' : 'left';
      var pOx = pf > 4000 ? -8 : 8;
      pillLabel(ctx, fmtOhm(pz) + ' · ' + pI.toFixed(1) + ' A @ ' + fmtHz(pf), PX + pOx, Math.max(P.y + 24, PY - 12), COL.cyan, pAlign, 10.5, 800);
    }
  }

  function drawWiring(ctx, x, y, w, h, sp) {
    var n = state.n;
    var cab = spkCableInfo();
    var amp = { x: x + 4, y: y + h / 2 - 33, w: 92, h: 66 };
    var invalidSp = state.wiring === 'sp' && n % 2;
    var res = invalidSp ? null : M.ampLoadCable({ n: n, z: sp.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin, rCable: cab.rCable });

    // Coupled probed frequency impedance/current for live amp meter
    var activeZ = res ? res.Z : NaN;
    var activeI = res ? res.I : NaN;
    if (!invalidSp && state.loadProbeF) {
      activeZ = M.abs(M.loadZc(n, M.speakerZ(sp, state.loadProbeF), state.wiring));
      activeI = res.V / (activeZ + cab.rCable);
    }
    var maxSafeI = res ? res.V / state.ampMin : 1;
    var hot = res && (res.status === 'danger' || (state.loadProbeF && activeZ < state.ampMin * 0.8));

    // Amplifier front panel
    ctx.fillStyle = '#141b28'; ctx.strokeStyle = hot ? COL.red : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = hot ? 2 : 1;
    ctx.fillRect(amp.x, amp.y, amp.w, amp.h); ctx.strokeRect(amp.x + 0.5, amp.y + 0.5, amp.w, amp.h);
    label(ctx, 'AMP', amp.x + 10, amp.y + 13, COL.text, 'left', 11, 800);
    // Protect / OK LED
    ctx.fillStyle = hot ? COL.red : COL.green;
    ctx.beginPath(); ctx.arc(amp.x + amp.w - 14, amp.y + 13, 4, 0, 7); ctx.fill();
    label(ctx, hot ? 'PROT' : 'OK', amp.x + amp.w - 22, amp.y + 13, hot ? COL.red : COL.green, 'right', 9.5, 800);

    label(ctx, RATED_W8 + 'W@8Ω · min ' + state.ampMin + 'Ω', amp.x + amp.w / 2, amp.y + 29, COL.muted, 'center', 9.5, 650);

    // Live current vs safe ceiling bar
    var barX = amp.x + 8, barY = amp.y + 41, barW = amp.w - 16;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(barX, barY, barW, 7);
    if (isFinite(activeI)) {
      var ratio = Math.min(1.2, activeI / maxSafeI);
      ctx.fillStyle = ratio > 1 ? COL.red : ratio > 0.8 ? COL.amber : COL.green;
      ctx.fillRect(barX, barY, Math.min(barW, barW * (ratio / 1.2)), 7);
    }
    label(ctx, isFinite(activeI) ? activeI.toFixed(1) + ' A / ' + maxSafeI.toFixed(0) + ' A max' : '–', amp.x + amp.w / 2, amp.y + 56, COL.text, 'center', 9.5, 750);

    if (state.loadProbeF) {
      pillLabel(ctx, 'probing ' + fmtHz(state.loadProbeF), amp.x + amp.w / 2, amp.y - 9, COL.cyan, 'center', 10, 750);
    } else if (hot) {
      ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8);
      ctx.strokeStyle = COL.red; ctx.lineWidth = 2.5; ctx.strokeRect(amp.x - 2, amp.y - 2, amp.w + 4, amp.h + 4); ctx.restore();
      pillLabel(ctx, 'OVERLOAD!', amp.x + amp.w / 2, amp.y - 9, COL.red, 'center', 10.5, 900);
    }

    // Amp output terminals + / -
    var red = '#e2574c', blk = '#c9d1de';
    var plusY = amp.y + 18, minusY = amp.y + amp.h - 18;
    ctx.fillStyle = red; ctx.beginPath(); ctx.arc(amp.x + amp.w, plusY, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = blk; ctx.beginPath(); ctx.arc(amp.x + amp.w, minusY, 3.5, 0, 7); ctx.fill();
    label(ctx, '+', amp.x + amp.w + 6, plusY - 7, red, 'center', 10.5, 900);
    label(ctx, '−', amp.x + amp.w + 6, minusY + 7, blk, 'center', 10.5, 900);

    var bx0 = amp.x + amp.w + 26, avail = x + w - bx0 - 12;
    var flow = (t * 36) % 16;
    var currents = isFinite(activeI) ? M.branchCurrents(n, activeI, state.wiring) : { trunkI: 0, boxI: 0 };

    function wire(color, pts, amps, width) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
      if (res && isFinite(amps) && amps > 0) {
        ctx.strokeStyle = hot ? 'rgba(255,118,108,0.92)' : 'rgba(255,255,255,0.52)';
        ctx.setLineDash([3, 13]); ctx.lineDashOffset = -flow * Math.min(3.5, Math.max(0.4, amps / 4));
        ctx.stroke();
      }
      ctx.restore();
    }

    var boxes = [];
    function tp(b) { return [b.x + 7, b.y + 10]; }
    function tm(b) { return [b.x + 7, b.y + b.h - 10]; }

    if (state.wiring === 'sp' && !(n % 2)) {
      // Clean 2-column × (n/2)-row grid: each row is a series pair, rows are in parallel
      var rows = n / 2;
      var rowGap = rows > 2 ? 6 : 10;
      var colGap = Math.max(20, Math.min(38, avail * 0.08));
      var bh = Math.min(48, Math.max(30, (h - 14 - (rows - 1) * rowGap) / rows));
      var bw = Math.min(72, Math.max(46, (avail - 24 - colGap) / 2));
      var gridW = bw * 2 + colGap;
      var startX = bx0 + Math.max(12, (avail - gridW) * 0.35);
      var gridH = rows * bh + (rows - 1) * rowGap;
      var startY = y + (h - gridH) / 2;
      for (var rIdx = 0; rIdx < rows; rIdx++) {
        var ry = startY + rIdx * (bh + rowGap);
        boxes.push({ x: startX, y: ry, w: bw, h: bh });
        boxes.push({ x: startX + bw + colGap, y: ry, w: bw, h: bh });
      }
      var busL = startX - 12, busR = startX + gridW + 12;
      var firstTop = tp(boxes[0])[1], lastTop = tp(boxes[n - 2])[1];
      var firstBot = tm(boxes[1])[1], lastBot = tm(boxes[n - 1])[1];
      wire(red, [[amp.x + amp.w, plusY], [busL, plusY], [busL, firstTop], [busL, lastTop]], currents.trunkI, 2.5);
      wire(blk, [[amp.x + amp.w, minusY], [amp.x + amp.w + 14, minusY], [amp.x + amp.w + 14, y + h - 4], [busR, y + h - 4], [busR, firstBot]], currents.trunkI, 2.5);
      for (var p = 0; p < n; p += 2) {
        var A = boxes[p], B = boxes[p + 1], midX = A.x + A.w + colGap / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(89,200,216,0.3)';
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(A.x - 3, A.y - 3, (B.x + B.w) - A.x + 6, A.h + 6);
        ctx.restore();
        wire(red, [[busL, tp(A)[1]], tp(A)], currents.boxI, 1.8);
        wire(blk, [tm(A), [midX, tm(A)[1]], [midX, tp(B)[1]], tp(B)], currents.boxI, 1.8);
        wire(blk, [tm(B), [busR, tm(B)[1]]], currents.boxI, 1.8);
      }
    } else {
      var gap = n > 1 ? Math.max(16, Math.min(34, avail * 0.06)) : 0;
      var bw2 = Math.min(64, (avail - (n - 1) * gap) / n);
      var bh2 = Math.max(46, Math.min(h - 32, bw2 * 1.25));
      var by2 = y + h / 2 - bh2 / 2;
      var topBusY = Math.max(y + 5, by2 - 9);
      var botBusY = Math.min(y + h - 5, by2 + bh2 + 9);
      for (var i = 0; i < n; i++) boxes.push({ x: bx0 + i * (bw2 + gap), y: by2, w: bw2, h: bh2 });
      if (state.wiring === 'parallel') {
        var lastP = tp(boxes[n - 1])[0], lastM = tm(boxes[n - 1])[0];
        wire(red, [[amp.x + amp.w, plusY], [amp.x + amp.w + 14, plusY], [amp.x + amp.w + 14, topBusY], [lastP, topBusY]], currents.trunkI, 2.5);
        wire(blk, [[amp.x + amp.w, minusY], [amp.x + amp.w + 14, minusY], [amp.x + amp.w + 14, botBusY], [lastM, botBusY]], currents.trunkI, 2.5);
        boxes.forEach(function (b) {
          wire(red, [[tp(b)[0], topBusY], tp(b)], currents.boxI, 1.8);
          wire(blk, [[tm(b)[0], botBusY], tm(b)], currents.boxI, 1.8);
        });
      } else if (state.wiring === 'series') {
        wire(red, [[amp.x + amp.w, plusY], [amp.x + amp.w + 14, plusY], [amp.x + amp.w + 14, topBusY], [tp(boxes[0])[0], topBusY], tp(boxes[0])], currents.trunkI, 2.2);
        for (var k = 0; k < n - 1; k++) {
          var a = boxes[k], b2 = boxes[k + 1], midGapX = a.x + a.w + gap / 2;
          wire(blk, [tm(a), [tm(a)[0], botBusY], [midGapX, botBusY], [midGapX, topBusY], [tp(b2)[0], topBusY], tp(b2)], currents.boxI, 2.2);
        }
        var last = boxes[n - 1];
        wire(blk, [tm(last), [tm(last)[0], botBusY], [amp.x + amp.w + 14, botBusY], [amp.x + amp.w + 14, minusY], [amp.x + amp.w, minusY]], currents.trunkI, 2.2);
      }
    }

    // Speaker cable heat badge on trunk when cable resistance is significant
    if (res && cab.rCable >= 0.35) {
      pillLabel(ctx, cab.label + ' +' + cab.rCable.toFixed(2) + ' Ω (' + Math.round(res.Pcable) + ' W heat)', amp.x + amp.w + 18, y + h - 8, res.cableWarn ? COL.red : COL.amber, 'left', 10, 750);
    }

    boxes.forEach(function (b) {
      ctx.fillStyle = '#1b2230'; ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
      ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h);
      var r = Math.min(b.w, b.h) * 0.25;
      ctx.fillStyle = '#0b0f17'; ctx.beginPath(); ctx.arc(b.x + b.w / 2 + 5, b.y + b.h * 0.62, r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
      ctx.fillStyle = '#2a3242'; ctx.beginPath(); ctx.arc(b.x + b.w / 2 + 5, b.y + b.h * 0.62, r * 0.35, 0, 7); ctx.fill();
      label(ctx, sp.nominal + ' Ω', b.x + b.w / 2 + 5, b.y + 11, COL.amber, 'center', 10, 800);
      var pPt = tp(b), mPt = tm(b);
      ctx.fillStyle = red; ctx.beginPath(); ctx.arc(pPt[0], pPt[1], 3, 0, 7); ctx.fill();
      ctx.fillStyle = blk; ctx.beginPath(); ctx.arc(mPt[0], mPt[1], 3, 0, 7); ctx.fill();
      label(ctx, '+', pPt[0] + 7, pPt[1], red, 'center', 10, 900);
      label(ctx, '−', mPt[0] + 7, mPt[1], blk, 'center', 10, 900);
    });
  }

  /* ── View 3: source → cable → input ───────────────────────────────────── */
  var DB_TOP = 12, DB_BOT = -48;
  function drawCable(ctx, W, H) {
    var top = Math.round(Math.min(110, H * 0.33));
    drawChain(ctx, 10, 6, W - 20, top - 10);
    var P = plotBox(48, top + 8, W - 64, H - top - 30);
    cableP = P;
    freqGrid(ctx, P);

    function y(db) { var c = Math.min(DB_TOP, Math.max(DB_BOT, db)); return P.y + P.h * (DB_TOP - c) / (DB_TOP - DB_BOT); }
    ctx.font = '600 ' + fs(10.5, W, H) + 'px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var d = DB_TOP; d >= DB_BOT; d -= 12) {
      ctx.strokeStyle = d === 0 ? 'rgba(255,255,255,0.4)' : COL.grid;
      ctx.beginPath(); ctx.moveTo(P.x, y(d)); ctx.lineTo(P.x + P.w, y(d)); ctx.stroke();
      ctx.fillStyle = COL.amber; ctx.fillText((d > 0 ? '+' : '') + String(d).replace('-', '−'), P.x - 4, y(d));
    }
    pillLabel(ctx, '0 dB = everything the source makes', P.x + 6, y(0) - 10, COL.muted, 'left', 10.5, 650);

    // hearing bands
    var bands = [[20, 250, 'bass'], [250, 4000, 'mids'], [4000, 20000, 'treble · "sparkle"']];
    bands.forEach(function (b) { label(ctx, b[2], (P.fx(b[0]) + P.fx(b[1])) / 2, P.y + P.h - 10, 'rgba(220,226,234,0.62)', 'center', 10.5, 700); });
    frame(ctx, P);

    // compare: same source straight into a 1 MΩ input with 1 m of cable (ideal)
    var ideal = M.chainSweep({ source: state.source, input: 'hiz', cableM: 1, cablePfPerM: 100 }, F_MIN, F_MAX, 200);
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.4; ctx.beginPath();
    ideal.forEach(function (p, i) { var X = P.fx(p.f), Y = y(p.db); if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
    ctx.stroke(); ctx.restore();

    // pinned curve
    if (pinnedCable) {
      ctx.save(); ctx.setLineDash([2, 3]); ctx.strokeStyle = 'rgba(89,200,216,0.72)'; ctx.lineWidth = 1.8; ctx.beginPath();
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
      pillLabel(ctx, 'resonance ' + fmtHz(st.peakHz), px, pyy - 12, COL.cyan, 'center', 10.5, 800);
    }

    // Level & stereo-cancellation warning overlay on flat-looking mic mismatches
    if (state.input === 'mic' && (state.source === 'phone' || state.source === 'keys')) {
      var warnTxt = state.source === 'phone'
        ? '⚠ +25 dB overload & L−R stereo vocal cancellation'
        : '⚠ +30 dB line level overloads mic preamp — use Line or DI pad';
      pillLabel(ctx, warnTxt, P.x + 8, P.y + 14, COL.amber, 'left', 10.5, 800);
    }

    if (state.cableProbeF) {
      var cpf = state.cableProbeF;
      var cdb = M.chainDb(chainOpts(), cpf);
      var CPX = P.fx(cpf), CPY = y(cdb);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(CPX, P.y); ctx.lineTo(CPX, P.y + P.h); ctx.stroke();
      ctx.fillStyle = COL.text; ctx.beginPath(); ctx.arc(CPX, CPY, 4.5, 0, 7); ctx.fill();
      pillLabel(ctx, fmtDb(cdb, true) + ' @ ' + fmtHz(cpf), CPX + (cpf > 4000 ? -8 : 8), Math.max(P.y + 18, CPY - 12), COL.text, cpf > 4000 ? 'right' : 'left', 10.5, 800);
    }

    pillLabel(ctx, '— at the desk', P.x + P.w - 6, P.y + 11, COL.amber, 'right', 10.5);
    pillLabel(ctx, '- - ideal (1 m into 1 MΩ)', P.x + P.w - 6, P.y + 26, 'rgba(255,255,255,0.68)', 'right', 10.5);
    if (pinnedCable) pillLabel(ctx, '·· pin: ' + pinnedCable.label, P.x + P.w - 6, P.y + 41, COL.cyan, 'right', 10.5);
  }

  function drawChain(ctx, x, y, w, h) {
    var src = M.SOURCES[state.source], inp = M.INPUTS[state.input];
    var opts = chainOpts();
    var st = M.chainStats(opts);
    var bw = Math.min(168, w * 0.27), bh = Math.min(58, h - 8), cy = y + h / 2 - 4;

    function miniWave(wx, wy, ww, wh, color, isAfter) {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 1.5;
      ctx.beginPath();
      var har = [1, 3, 5, 9, 13];
      var gains = har.map(function (hk) {
        if (!isAfter) return 1 / Math.pow(hk, 0.75);
        return M.abs(M.chain(opts, hk * 440)) / Math.pow(hk, 0.75);
      });
      for (var px = 0; px <= ww; px += 2) {
        var ph0 = (px / ww) * Math.PI * 2 - t * 3.2;
        var val = 0;
        for (var j = 0; j < har.length; j++) val += gains[j] * Math.sin(har[j] * ph0);
        var pyy = wy + wh / 2 - Math.max(-1, Math.min(1, val * 0.68)) * (wh * 0.45);
        if (px === 0) ctx.moveTo(wx + px, pyy); else ctx.lineTo(wx + px, pyy);
      }
      ctx.stroke();
      ctx.restore();
    }

    function box(bx, title, sub, color, isSrc) {
      ctx.fillStyle = '#141b28'; ctx.strokeStyle = color; ctx.lineWidth = 1.4;
      ctx.fillRect(bx, cy - bh / 2, bw, bh); ctx.strokeRect(bx + 0.5, cy - bh / 2 + 0.5, bw, bh);
      label(ctx, title, bx + bw / 2, cy - 15, COL.text, 'center', w < 520 ? 10 : 11, 800);
      label(ctx, sub, bx + bw / 2, cy + 1, color, 'center', 10, 750);
      if (isSrc && src.L) {
        ctx.save(); ctx.strokeStyle = COL.violet; ctx.lineWidth = 1.4; ctx.beginPath();
        for (var c = 0; c < 3; c++) ctx.arc(bx + 14 + c * 6, cy + 16, 3, Math.PI, 0, false);
        ctx.stroke(); ctx.restore();
      }
      miniWave(bx + (isSrc && src.L ? 38 : 14), cy + 9, bw - (isSrc && src.L ? 48 : 28), 16, color, !isSrc);
    }

    var srcZ = src.L ? fmtOhm(src.R) + ' + ' + src.L + ' H' : fmtOhm(src.R);
    box(x, src.label, 'Z out ' + srcZ, COL.amber, true);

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
      label(ctx, '1 MΩ→150 Ω', diX + diW / 2, cy + 8, COL.text, 'center', 9.5, 700);
    }

    var pfPerM = cablePfPerM();
    var turns = Math.min(20, Math.max(1, Math.round(state.cableM / 3 * (pfPerM / 100))));
    ctx.save(); ctx.strokeStyle = state.cableType === 'coiled' ? '#9ea8ba' : '#7c8799'; ctx.lineWidth = state.cableType === 'low' ? 2.4 : 3; ctx.beginPath();
    var span = cableTo - cableFrom;
    for (var i = 0; i <= 120; i++) {
      var u = i / 120, X = cableFrom + span * u;
      var Y = cy + Math.sin(u * Math.PI * 2 * turns) * Math.min(13, 3 + state.cableM / 4.5) * Math.sin(u * Math.PI);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
    // Moving signal pulse along cable
    if (!reduced) {
      var su = (t * 0.85) % 1;
      var SX = cableFrom + span * su;
      var SY = cy + Math.sin(su * Math.PI * 2 * turns) * Math.min(13, 3 + state.cableM / 4.5) * Math.sin(su * Math.PI);
      ctx.fillStyle = COL.amber; ctx.beginPath(); ctx.arc(SX, SY, 3.2, 0, 7); ctx.fill();
    }
    ctx.restore();

    // Shunt capacitance to ground symbol under cable
    var pf = state.cableM * (di ? M.CABLE_PF_PER_M : pfPerM);
    var capX = cableFrom + span * 0.5;
    var plateW = Math.min(18, 7 + Math.sqrt(pf / 120));
    var capCol = st.treble5k < -3 && !di ? COL.red : COL.green;
    ctx.save();
    ctx.strokeStyle = capCol; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(capX, cy); ctx.lineTo(capX, cy + 12);
    ctx.moveTo(capX - plateW / 2, cy + 12); ctx.lineTo(capX + plateW / 2, cy + 12);
    ctx.moveTo(capX - plateW / 2, cy + 16); ctx.lineTo(capX + plateW / 2, cy + 16);
    ctx.moveTo(capX, cy + 16); ctx.lineTo(capX, cy + 23);
    ctx.moveTo(capX - 5, cy + 23); ctx.lineTo(capX + 5, cy + 23);
    ctx.stroke();
    if (st.treble5k < -3 && !di) {
      label(ctx, '↓ treble shunt', capX + plateW / 2 + 5, cy + 15, COL.red, 'left', 9.5, 750);
    }
    ctx.restore();

    label(ctx, state.cableM + ' m ' + (di ? 'snake' : (M.CABLE_TYPES[state.cableType].label.toLowerCase() + ' cable')) + ' ≈ ' + (pf >= 1000 ? (pf / 1000).toFixed(1) + ' nF' : pf + ' pF'), cableFrom + span / 2, cy + bh / 2 + 7, COL.muted, 'center', 10, 700);
    var inZ = di ? fmtOhm(inp.then) + ' preamp' : 'Z in ' + fmtOhm(inp.Z);
    box(endX, di ? 'Mic preamp' : inp.label, inZ, COL.cyan, false);
  }

  /* ── Draw + animate ───────────────────────────────────────────────────── */
  function draw() {
    if (!view) return;
    var ctx = view.ctx, W = view.width, H = view.height;
    if (!W || !H) return;
    W_NOW = W; H_NOW = H;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
    if (state.view === 'curve') drawCurve(ctx, W, H);
    else if (state.view === 'load') drawLoad(ctx, W, H);
    else drawCable(ctx, W, H);
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var loop = SimKit.loop(function (dt) {
    if (!reduced) t += Math.min(dt, 0.05);
    draw();
  }, { el: SimKit.stage(canvas) });
  void loop;

  /* ── Guided Challenges (6 Missions) ────────────────────────────────────── */
  var MISSION_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
  var MISSIONS = {
    m1: {
      view: 'curve',
      prompt: 'Drag Frequency onto the lowest point of the curve where XL and XC cancel.',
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
      view: 'curve',
      prompt: 'Tune L and C for an 8 Ω 2-way crossover at 2 kHz so |Z| stays flat at 8 Ω.',
      setup: function () { state.view = 'curve'; state.device = 'crossover'; state.R = 8; state.L = 2.5; state.C = 25; state.f = 2000; },
      checks: function () {
        var sp = M.crossoverSplit(devParams(), 2000);
        var z = M.abs(M.deviceZ('crossover', devParams(), 2000));
        return [
          { label: '2-way crossover (R = 8 Ω)', pass: state.device === 'crossover' && state.R === 8 },
          { label: '50/50 split @ 2 kHz', pass: state.device === 'crossover' && Math.abs(sp.wooferFrac - 0.5) < 0.06 },
          { label: 'Flat 8 Ω load', pass: state.device === 'crossover' && Math.abs(z - 8) < 0.6 }
        ];
      }
    },
    m3: {
      view: 'curve',
      prompt: 'Find the ported PA box’s port tuning frequency fb where the cone pauses and |Z| dips.',
      setup: function () { state.view = 'curve'; state.device = 'speaker'; state.speaker = 'ported8'; state.f = 200; },
      checks: function () {
        return [
          { label: 'Ported 8 Ω PA box', pass: state.device === 'speaker' && state.speaker === 'ported8' },
          { label: 'Probe at fb (45 Hz)', pass: state.device === 'speaker' && state.speaker === 'ported8' && Math.abs(state.f - 45) <= 4 }
        ];
      }
    },
    m4: {
      view: 'load',
      prompt: 'Rewire four 8 Ω cabinets so an amp with a 4 Ω minimum sees 4–8 Ω safely.',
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
    m5: {
      view: 'load',
      prompt: 'Connect two 4 Ω subwoofers to a 4 Ω-minimum amp without dipping into overload.',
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
    m6: {
      view: 'cable',
      prompt: 'Keep the 30 m stage run and rescue the pickup’s missing level and treble.',
      setup: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'mic'; state.cableType = 'coiled'; state.cableM = 30; },
      checks: function () {
        var st = M.chainStats(chainOpts());
        return [
          { label: 'Guitar pickup', pass: state.source === 'pickup' || state.source === 'humbucker' },
          { label: '30 m stage run', pass: state.cableM >= 30 },
          { label: 'Treble ≥ −3 dB @ 5k', pass: st.treble5k >= -3 },
          { label: 'Bridged (≥ 10×)', pass: st.bridged }
        ];
      }
    }
  };

  function updateMissionUI() {
    var bar = $('imp-mission-bar'), pills = $('imp-mission-pills'), promptEl = $('imp-mission-prompt'), nextBtn = $('imp-mission-next'), progEl = $('imp-mission-prog');
    if (progEl) progEl.textContent = Object.keys(solvedMissions).length + ' / ' + MISSION_ORDER.length + ' solved';
    if (!bar || !pills) return;
    var m = MISSIONS[state.mission];
    if (!m) { bar.hidden = true; pills.innerHTML = ''; if (nextBtn) nextBtn.hidden = true; return; }
    bar.hidden = false;
    if (promptEl) promptEl.textContent = m.prompt;
    var list = m.checks();
    var allPass = list.every(function (c) { return c.pass; });
    if (allPass) {
      solvedMissions[state.mission] = true;
      if (progEl) progEl.textContent = Object.keys(solvedMissions).length + ' / ' + MISSION_ORDER.length + ' solved';
    }
    pills.innerHTML = list.map(function (c) {
      return '<span class="imp-pill ' + (c.pass ? 'pass' : 'fail') + '">' + (c.pass ? '✓ ' : '• ') + c.label + '</span>';
    }).join('') + (allPass ? '<span class="imp-pill is-win">✓ Solved!</span>' : '');
    if (nextBtn) {
      var nextId = MISSION_ORDER.find(function (id) { return id !== state.mission && !solvedMissions[id]; });
      nextBtn.hidden = !(allPass && nextId);
      nextBtn.dataset.nextMission = nextId || '';
    }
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
    updateMissionUI();
    if (state.view === 'curve') {
      var z = devZ(state.f), mag = M.abs(z), ph = M.phaseDeg(z);
      stat(1, 'Impedance |Z|', fmtOhm(mag));
      stat(2, 'Resistance R', fmtOhm(z.re));
      stat(3, 'Reactance X', fmtSignedOhm(z.im));
      stat(4, 'Phase φ', fmtDeg(ph));
      var msg;
      switch (state.device) {
        case 'resistor':
          msg = '<strong>A resistor is flat.</strong> ' + fmtOhm(state.R) + ' at 20 Hz, ' + fmtOhm(state.R) + ' at 20 kHz, and current rises and falls in step with voltage.'; break;
        case 'inductor':
          msg = '<strong>A coil fights change.</strong> Its reactance X<sub>L</sub> = 2πfL climbs with frequency: at ' + fmtHz(state.f) + ' this ' + fmtL(state.L) + ' coil is ' + fmtOhm(mag) + '. Bass passes; treble is held back.'; break;
        case 'capacitor':
          msg = '<strong>A capacitor is the opposite.</strong> X<sub>C</sub> = 1 ÷ 2πfC falls as frequency rises: at ' + fmtHz(state.f) + ' this ' + fmtC(state.C) + ' capacitor is ' + fmtOhm(mag) + '. It blocks bass and passes treble.'; break;
        case 'rlc':
          var f0 = M.resonance(state.L / 1000, state.C / 1e6);
          msg = '<strong>Coil + capacitor = resonance.</strong> Below ' + fmtHz(f0) + ' the capacitor wins, above it the coil wins, and at ' + fmtHz(f0) + ' their opposing arrows cancel so only ' + fmtOhm(state.R) + ' remains.'; break;
        case 'crossover':
          var sp = M.crossoverSplit(devParams(), state.f);
          msg = '<strong>2-way crossover at ' + fmtHz(state.f) + '.</strong> Woofer gets <strong>' + Math.round(sp.wooferFrac * 100) + '%</strong> of power, tweeter gets <strong>' + Math.round(sp.tweeterFrac * 100) + '%</strong>. Match L and C at 2 kHz so |Z| stays flat at ' + fmtOhm(state.R) + '.'; break;
        default:
          var spk = M.SPEAKERS[state.speaker], parts = M.speakerParts(spk);
          if (spk.fb) {
            msg = '<strong>Ported (bass-reflex) double hump.</strong> At ' + spk.fb + ' Hz, port air oscillates instead of the cone, dropping back-EMF into a saddle between two peaks. Above it, ' + spk.label + ' settles near ' + fmtOhm(spk.Re) + '.';
          } else {
            msg = '<strong>"' + spk.nominal + ' Ω" is a nickname.</strong> Cone motion peaks at ' + spk.fs + ' Hz (reaching ' + fmtOhm(spk.Re + parts.Res) + '), settles near ' + fmtOhm(spk.Re) + ', then climbs in the treble. Right now it is ' + fmtOhm(mag) + '.';
          }
      }
      readout(msg, 'good');
    } else if (state.view === 'load') {
      var sp2 = M.SPEAKERS[state.cab];
      var cab = spkCableInfo();
      if (state.wiring === 'sp' && state.n % 2) {
        stat(1, 'Load on amp', '–'); stat(2, 'Speakers / heat', '–'); stat(3, 'Damping factor', '–'); stat(4, 'Status', 'Check wiring', 'warn');
        readout('Series-parallel wires boxes in <strong>pairs</strong> (two in series), then puts the pairs in parallel. Pick 2, 4 or 6 boxes.', 'warn');
        return;
      }
      var r = M.ampLoadCable({ n: state.n, z: sp2.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin, rCable: cab.rCable });
      stat(1, 'Load on amp', fmtOhm(r.Z), r.status === 'danger' ? 'bad' : 'good');
      stat(2, 'Speakers / heat', Math.round(r.Pspeakers) + ' W / ' + Math.round(r.Pcable) + ' W', r.cableWarn ? 'warn' : '');
      stat(3, 'Damping factor', r.damping >= 100 ? String(Math.round(r.damping)) : r.damping.toFixed(1), r.damping < 15 ? 'bad' : r.damping < 30 ? 'warn' : 'good');
      stat(4, 'Status', r.status === 'danger' ? 'Too low!' : r.cableWarn ? 'Cable loss!' : r.status === 'quiet' ? 'Safe, quiet' : 'Safe', r.status === 'danger' ? 'bad' : (r.status === 'quiet' || r.cableWarn) ? 'warn' : 'good');
      var pairs = state.n / 2;
      var how = state.wiring === 'parallel' ? state.n + ' × ' + sp2.nominal + ' Ω in parallel = ' + fmtOhm(r.Z)
        : state.wiring === 'series' ? state.n + ' × ' + sp2.nominal + ' Ω in series = ' + fmtOhm(r.Z)
          : pairs + (pairs === 1 ? ' pair of ' : ' pairs of ') + (2 * sp2.nominal) + ' Ω in parallel = ' + fmtOhm(r.Z);
      if (r.status === 'danger') readout('<strong>' + how + '.</strong> Below the amp\'s ' + state.ampMin + ' Ω minimum: it tries to push ' + r.I.toFixed(0) + ' A and triggers protect. Use fewer boxes per channel or wire series-parallel.', 'bad');
      else if (r.cableWarn) readout('<strong>' + how + ', but thin ' + cab.label + ' wastes ' + Math.round(r.Pcable) + ' W (' + r.cableLossPct.toFixed(0) + '%) as wire heat!</strong> Damping factor drops to ' + r.damping.toFixed(1) + ' — press <em>Kick hit</em> to hear the woofer ring.', 'warn');
      else if (r.status === 'quiet') readout('<strong>' + how + '.</strong> Safe, but a higher load draws less current (' + Math.round(r.Pspeakers) + ' W total from a ' + RATED_W8 + ' W @ 8 Ω amp).', 'warn');
      else readout('<strong>' + how + '.</strong> Safe above ' + state.ampMin + ' Ω (~' + Math.round(r.perBox) + ' W per box, damping factor ' + Math.round(r.damping) + '). Press <em>Kick hit</em> or drag the graph.', 'good');
    } else {
      var st = M.chainStats(chainOpts()), src = M.SOURCES[state.source], inp = M.INPUTS[state.input];
      stat(1, 'Level at 1 kHz', fmtDb(st.at1k, true), st.at1k < -6 ? 'bad' : st.at1k < -1.5 ? 'warn' : 'good');
      stat(2, 'Treble (5k vs 1k)', fmtDb(st.treble5k, true), st.treble5k < -10 ? 'bad' : st.treble5k < -4 ? 'warn' : 'good');
      stat(3, 'Resonance', st.peakHz ? fmtHz(st.peakHz) : 'none');
      stat(4, 'Z in ÷ Z out', (st.bridgeRatio >= 100 ? Math.round(st.bridgeRatio) : st.bridgeRatio.toFixed(st.bridgeRatio < 10 ? 2 : 0)) + ' ×', st.bridged ? 'good' : 'bad');
      var m;
      if ((state.source === 'pickup' || state.source === 'humbucker') && (state.input === 'mic' || state.input === 'line')) {
        m = '<strong>Mismatch.</strong> The ' + src.label.toLowerCase() + ' (' + fmtOhm(src.R) + ' + ' + src.L + ' H coil) feeds only ' + fmtOhm(inp.Z) + ': ' + fmtDb(st.at1k) + ' at 1 kHz and treble rolls off. Use a Hi-Z input or a DI.';
        readout(m, 'bad');
      } else if ((state.source === 'pickup' || state.source === 'humbucker') && state.input === 'hiz') {
        var dark = !st.peakHz || st.peakHz < 2700;
        m = dark
          ? '<strong>Long or high-cap cable, dark tone.</strong> ' + state.cableM + ' m of ' + M.CABLE_TYPES[state.cableType].label.toLowerCase() + ' cable adds ' + (st.totalPf / 1000).toFixed(1) + ' nF, pulling resonance down to ' + fmtHz(st.peakHz) + '. Put a DI on stage.'
          : '<strong>Bridged.</strong> 1 MΩ barely loads the ' + src.label.toLowerCase() + ', keeping its resonant sparkle at ' + fmtHz(st.peakHz) + '. Compare Single-coil vs Humbucker or stretch the cable.';
        readout(m, dark ? 'warn' : 'good');
      } else if (state.input === 'di') {
        readout('<strong>The DI does the matching.</strong> Short 3 m lead into 1 MΩ preserves the ' + src.label.toLowerCase() + '; its 150 Ω output drives ' + state.cableM + ' m of snake with zero treble loss.', 'good');
      } else if (state.source === 'keys' && state.input === 'mic') {
        readout('<strong>Impedance is bridged (' + st.bridgeRatio.toFixed(0) + '×), but level is +30 dB too hot!</strong> A keyboard line output will clip a mic preamp. Use a Line input or a DI with its pad on.', 'warn');
      } else if (state.source === 'phone' && state.input === 'mic') {
        readout('<strong>Level &amp; stereo cancellation hazard!</strong> Impedance is bridged (' + Math.round(st.bridgeRatio) + '×), but a phone out is ~25 dB hotter than a mic and unbalanced stereo TRS into balanced mono XLR cancels center vocals.', 'warn');
      } else {
        readout('<strong>Low Z out, higher Z in.</strong> ' + src.label + ' (' + fmtOhm(src.R) + ') into ' + fmtOhm(inp.Z) + ' is ' + Math.round(st.bridgeRatio) + '× bridged (' + fmtDb(-st.at1k) + ' loss), shrugging off ' + state.cableM + ' m of cable capacitance.', 'good');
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
    press('[data-spkcable]', 'spkcable', state.spkCable);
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

    $('imp-load-f').value = state.loadProbeF ? toLog(state.loadProbeF, F_MIN, F_MAX) : 0;
    $('imp-load-f-out').textContent = state.loadProbeF ? fmtHz(state.loadProbeF) : 'Nominal';
    $('imp-cable-f').value = state.cableProbeF ? toLog(state.cableProbeF, F_MIN, F_MAX) : 0;
    $('imp-cable-f-out').textContent = state.cableProbeF ? fmtHz(state.cableProbeF) : 'Off';

    var pinBtn = $('imp-pin');
    if (pinBtn) {
      pinBtn.hidden = state.view === 'load';
      var hasPin = (state.view === 'curve' && !!pinnedCurve) || (state.view === 'cable' && !!pinnedCable);
      pinBtn.setAttribute('aria-pressed', String(hasPin));
      pinBtn.textContent = hasPin ? 'Clear pin' : 'Pin A/B';
    }
    var isXover = state.view === 'curve' && state.device === 'crossover';
    $('imp-tone').hidden = state.view !== 'curve' || isXover;
    $('imp-tone').textContent = state.device === 'speaker' ? '▶ Tone' : '▶ Tone (I)';
    var xAudio = $('imp-xover-audio');
    if (xAudio) {
      xAudio.hidden = !isXover;
      xAudio.querySelectorAll('[data-xover-play]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.xoverPlay === state.xoverMode));
      });
    }
    var loopBtn = $('imp-loop');
    if (loopBtn) loopBtn.setAttribute('aria-pressed', String(state.loop));
  }

  function changed() {
    updateToneFreq();
    refreshXoverAudio();
    refreshCableAudio();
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
      if (d.view !== state.view) stopAudioAll();
      state.view = d.view;
    } else if (d.device) {
      if (d.device !== state.device) stopXoverAudio();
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
    else if (d.spkcable) state.spkCable = d.spkcable;
    else if (d.source) {
      var srcChanged = d.source !== state.source;
      state.source = d.source;
      if (srcChanged && playing && state.loop) {
        var wasIdeal = playingIdeal;
        stopListen();
        listen(wasIdeal);
        changed();
        return;
      }
    } else if (d.input) state.input = d.input;
    else if (d.cabletype) state.cableType = d.cabletype;
    else if (d.xoverPlay) { toggleXoverPlay(d.xoverPlay); return; }
    else if (b.id === 'imp-mission-next') {
      var nid = b.dataset.nextMission;
      if (nid && MISSIONS[nid]) {
        stopAudioAll();
        state.mission = nid;
        MISSIONS[nid].setup();
      }
    } else if (b.id === 'imp-pin') {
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
    else if (b.id === 'imp-kick') { playKick(); return; }
    else if (b.id === 'imp-listen') { listen(false); return; }
    else if (b.id === 'imp-listen-ideal') { listen(true); return; }
    else if (b.id === 'imp-loop') {
      state.loop = !state.loop;
      if (playing) { playing.loop = state.loop; }
      syncControls();
      return;
    } else return;
    changed();
  });

  $('imp-mission').addEventListener('change', function (e) {
    var val = e.target.value;
    stopAudioAll();
    state.mission = val;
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
  $('imp-load-f').addEventListener('input', function (e) {
    var v = +e.target.value;
    state.loadProbeF = v === 0 ? null : Math.round(fromLog(v, F_MIN, F_MAX));
    syncControls();
    draw();
  });
  $('imp-cable-f').addEventListener('input', function (e) {
    var v = +e.target.value;
    state.cableProbeF = v === 0 ? null : Math.round(fromLog(v, F_MIN, F_MAX));
    syncControls();
    draw();
  });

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
        syncControls();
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
      syncControls();
      draw();
    } else {
      state.cableProbeF = freq;
      syncControls();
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
      syncControls();
      draw();
    }
  });
  canvas.addEventListener('pointerup', function () { dragging = false; });
  canvas.addEventListener('pointercancel', function () { dragging = false; });

  /* ── Web Audio: Tone (I), Crossover audition, Kick hit, Looping Listen/Ideal ── */
  var audio = null;
  var toneOsc = null, toneGain = null;
  var xoverSrc = null, xoverConv = null, xoverGain = null;
  var playing = null, playingIdeal = false, cableConv = null, cableOutGain = null;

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
    var gain = state.device === 'speaker'
      ? 0.055
      : Math.max(0.025, Math.min(0.11, 0.065 * currentWaveScale(M.abs(devZ(state.f)))));
    toneGain.gain.setTargetAtTime(gain, audio.currentTime, 0.025);
  }

  function toggleTone() {
    if (toneOsc) { stopTone(); return; }
    stopListen();
    stopXoverAudio();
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

  function firForMag(ac, magFn) {
    var N = 512, sr = ac.sampleRate, H = new Float64Array(N / 2 + 1);
    for (var k = 0; k <= N / 2; k++) {
      var f = Math.max(5, Math.min(22000, k * sr / N));
      H[k] = magFn(f);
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

  function synthBroadband(ac) {
    var sr = ac.sampleRate, len = Math.round(sr * 1.8), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    var seed = 4321;
    var freqs = [65.41, 130.81, 261.63, 523.25, 1046.5, 2093, 4186];
    for (var i = 0; i < len; i++) {
      var sec = i / sr, beat = (sec % 0.45) / 0.45;
      var env = Math.exp(-beat * 5.5);
      seed = (seed * 16807) % 2147483647;
      var hat = ((seed / 2147483647) * 2 - 1) * Math.exp(-beat * 26) * 0.28;
      var tone = 0;
      for (var k = 0; k < freqs.length; k++) tone += Math.sin(2 * Math.PI * freqs[k] * sec) / (1 + k * 0.4);
      d[i] = (tone * 0.14 * env + hat) * 0.85;
    }
    return buf;
  }

  function xoverMagFn(mode) {
    var dp = devParams();
    return function (f) {
      var s = M.crossoverSplit(dp, f);
      if (mode === 'woofer') return s.wooferGain;
      if (mode === 'tweeter') return s.tweeterGain;
      return Math.min(1.5, Math.hypot(s.wooferGain, s.tweeterGain) / Math.SQRT2);
    };
  }

  function stopXoverAudio() {
    if (xoverSrc) { try { xoverSrc.stop(); } catch (err) { /* stopped */ } xoverSrc = null; }
    if (xoverConv) { try { xoverConv.disconnect(); } catch (err) { /* ok */ } xoverConv = null; }
    if (xoverGain) { try { xoverGain.disconnect(); } catch (err) { /* ok */ } xoverGain = null; }
    state.xoverMode = null;
    var xAudio = $('imp-xover-audio');
    if (xAudio) {
      xAudio.querySelectorAll('[data-xover-play]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    }
  }

  function refreshXoverAudio() {
    if (!xoverSrc || !audio || !state.xoverMode || state.device !== 'crossover' || state.view !== 'curve') return;
    var nextConv = audio.createConvolver();
    nextConv.normalize = false;
    nextConv.buffer = firForMag(audio, xoverMagFn(state.xoverMode));
    xoverSrc.connect(nextConv);
    nextConv.connect(xoverGain);
    var oldConv = xoverConv;
    xoverConv = nextConv;
    if (oldConv) { try { xoverSrc.disconnect(oldConv); oldConv.disconnect(); } catch (err) { /* ok */ } }
  }

  function toggleXoverPlay(mode) {
    if (state.xoverMode === mode && xoverSrc) { stopXoverAudio(); return; }
    stopTone(); stopListen();
    var ac = ensureAC();
    if (!ac) return;
    state.xoverMode = mode;
    if (!xoverSrc) {
      xoverSrc = ac.createBufferSource();
      xoverSrc.buffer = synthBroadband(ac);
      xoverSrc.loop = true;
      xoverGain = ac.createGain();
      xoverGain.gain.value = 0.6;
      xoverConv = ac.createConvolver();
      xoverConv.normalize = false;
      xoverConv.buffer = firForMag(ac, xoverMagFn(mode));
      xoverSrc.connect(xoverConv);
      xoverConv.connect(xoverGain);
      xoverGain.connect(ac.destination);
      xoverSrc.start();
    } else {
      refreshXoverAudio();
    }
    syncControls();
  }

  function playKick() {
    if (state.wiring === 'sp' && state.n % 2) return;
    stopAudioAll();
    var ac = ensureAC();
    if (!ac) return;
    var sp = M.SPEAKERS[state.cab], cab = spkCableInfo();
    var r = M.ampLoadCable({ n: state.n, z: sp.nominal, wiring: state.wiring, ratedW8: RATED_W8, ampMin: state.ampMin, rCable: cab.rCable });
    var now = ac.currentTime;
    var decay = Math.min(0.32, Math.max(0.085, 0.08 + 1.8 / Math.max(4, r.damping)));
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.065);
    var ampLevel = Math.min(0.45, 0.22 * Math.sqrt(Math.max(40, r.Pspeakers) / 500));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(ampLevel, now + 0.008);
    if (r.status === 'danger') {
      // Simulate brief protect-mode clip/cutoff
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.11);
    } else {
      g.gain.exponentialRampToValueAtTime(0.001, now + decay);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + decay + 0.03);
    }
  }

  function stopListen() {
    if (playing) { try { playing.stop(); } catch (err) { /* already stopped */ } playing = null; }
    if (cableConv) { try { cableConv.disconnect(); } catch (err) { /* ok */ } cableConv = null; }
    if (cableOutGain) { try { cableOutGain.disconnect(); } catch (err) { /* ok */ } cableOutGain = null; }
    playingIdeal = false;
    var b1 = $('imp-listen'); if (b1) b1.setAttribute('aria-pressed', 'false');
    var b2 = $('imp-listen-ideal'); if (b2) b2.setAttribute('aria-pressed', 'false');
  }

  function stopAudioAll() {
    stopTone();
    stopXoverAudio();
    stopListen();
  }

  function synthSource(ac, sourceKey) {
    var sr = ac.sampleRate, len = Math.round(sr * 2.2), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    if (sourceKey === 'pickup' || sourceKey === 'humbucker') {
      var notes = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]; // E major strum
      var damp = sourceKey === 'humbucker' ? 0.494 : 0.4985;
      var bright = sourceKey === 'humbucker' ? 0.006 : 0.0015;
      notes.forEach(function (f, k) {
        var start = Math.round(sr * 0.018 * k), N = Math.round(sr / f), ring = new Float32Array(N);
        var seed = 1234 + k * 77;
        for (var i = 0; i < N; i++) { seed = (seed * 16807) % 2147483647; ring[i] = (seed / 2147483647) * 2 - 1; }
        var idx = 0, prev = 0;
        for (var s = start; s < len; s++) {
          var cur = ring[idx];
          var next = damp * (cur + prev) + bright * cur;
          prev = cur; ring[idx] = next; idx = (idx + 1) % N;
          d[s] += cur * 0.16;
        }
      });
    } else if (sourceKey === 'dynamic') {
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
    return firForMag(ac, function (f) { return M.abs(M.chain(opts, f)); });
  }

  function refreshCableAudio() {
    if (!playing || !audio || !cableConv || !cableOutGain || state.view !== 'cable') return;
    var opts = playingIdeal ? { source: state.source, input: 'hiz', cableM: 1, cablePfPerM: 100 } : chainOpts();
    var nextConv = audio.createConvolver();
    nextConv.normalize = false;
    nextConv.buffer = firFor(audio, opts);
    var nextG = audio.createGain(); nextG.gain.value = 0.0001;
    playing.connect(nextConv); nextConv.connect(nextG); nextG.connect(audio.destination);
    var now = audio.currentTime;
    nextG.gain.setTargetAtTime(0.8, now, 0.012);
    var oldConv = cableConv, oldG = cableOutGain;
    oldG.gain.setTargetAtTime(0, now, 0.012);
    cableConv = nextConv; cableOutGain = nextG;
    setTimeout(function () {
      try { if (playing) playing.disconnect(oldConv); oldConv.disconnect(); oldG.disconnect(); } catch (err) { /* ok */ }
    }, 80);
  }

  function listen(useIdeal) {
    var wasSame = playing && (playingIdeal === !!useIdeal);
    if (wasSame) { stopListen(); return; }
    // If already looping, crossfade seamlessly between Listen and Ideal
    if (playing && state.loop && state.view === 'cable') {
      playingIdeal = !!useIdeal;
      $('imp-listen').setAttribute('aria-pressed', String(!playingIdeal));
      $('imp-listen-ideal').setAttribute('aria-pressed', String(playingIdeal));
      refreshCableAudio();
      return;
    }
    stopListen();
    stopTone();
    stopXoverAudio();
    var ac = ensureAC();
    if (!ac) return;
    var opts = useIdeal ? { source: state.source, input: 'hiz', cableM: 1, cablePfPerM: 100 } : chainOpts();
    var src = ac.createBufferSource();
    src.buffer = synthSource(ac, state.source);
    src.loop = !!state.loop;
    var conv = ac.createConvolver();
    conv.normalize = false;
    conv.buffer = firFor(ac, opts);
    var g = ac.createGain(); g.gain.value = 0.8;
    src.connect(conv); conv.connect(g); g.connect(ac.destination);
    src.onended = function () { if (playing === src) stopListen(); };
    src.start();
    playing = src;
    cableConv = conv;
    cableOutGain = g;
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
    threeBoxes: function () { state.view = 'load'; state.cab = 'woofer8'; state.n = 3; state.wiring = 'parallel'; state.ampMin = 4; state.spkCable = 'awg12'; },
    fourSP: function () { state.view = 'load'; state.cab = 'woofer8'; state.n = 4; state.wiring = 'sp'; state.ampMin = 4; state.spkCable = 'awg12'; },
    thinCable: function () { state.view = 'load'; state.cab = 'woofer8'; state.n = 2; state.wiring = 'parallel'; state.ampMin = 4; state.spkCable = 'awg22'; },
    micSnake: function () { state.view = 'cable'; state.source = 'dynamic'; state.input = 'mic'; state.cableType = 'std'; state.cableM = 50; },
    guitarMic: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'mic'; state.cableType = 'std'; state.cableM = 6; },
    longCable: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'hiz'; state.cableType = 'std'; state.cableM = 25; },
    diFix: function () { state.view = 'cable'; state.source = 'pickup'; state.input = 'di'; state.cableType = 'std'; state.cableM = 30; },
    humbucker: function () { state.view = 'cable'; state.source = 'humbucker'; state.input = 'hiz'; state.cableType = 'std'; state.cableM = 6; }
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

  /* ── Progressive level integration (LessonLevels) ─────────────────────── */
  var IMP_LEVEL_VIEWS = {
    discover: ['cable'],
    explore: ['cable', 'load'],
    understand: ['cable', 'load', 'curve'],
    engineer: ['cable', 'load', 'curve']
  };
  var impUnlockChip = $('imp-unlock-engineer');

  function applyImpLevel(lvl) {
    var allowed = IMP_LEVEL_VIEWS[lvl] || IMP_LEVEL_VIEWS.understand;
    root.querySelectorAll('.te-wb-tab[data-view]').forEach(function (b) {
      b.hidden = allowed.indexOf(b.dataset.view) === -1;
    });
    if (impUnlockChip) impUnlockChip.hidden = lvl === 'engineer';
    if (allowed.indexOf(state.view) === -1) {
      stopAudioAll();
      state.view = allowed[0];
    }
    changed();
  }

  document.addEventListener('lesson-level-change', function (ev) {
    var lvl = ev.detail && ev.detail.level;
    if (lvl) applyImpLevel(lvl);
  });

  if (window.LessonLevels && document.querySelector('[data-llv-ready="1"]')) {
    applyImpLevel(window.LessonLevels.get());
  } else {
    changed();
  }
  SimKit.theme.onChange(function () { draw(); });

  /* ── Check your understanding ──────────────────────────────────────────── */
  var quiz = Array.prototype.slice.call(document.querySelectorAll('.imp-q'));
  function score() {
    var visible = quiz.filter(function (q) { return !q.hidden; });
    var right = visible.filter(function (q) { return q.classList.contains('is-right'); }).length;
    var s = $('imp-quiz-score');
    if (s) s.textContent = right + ' / ' + visible.length + ' right';
  }
  document.addEventListener('lesson-level-change', score);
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
