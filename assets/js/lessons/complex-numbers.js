/* Complex Numbers & the Complex Plane: interactive canvas labs and practice checker.
 * Expects window.ComplexNumbersMath and window.SimKit.
 */
(function () {
  'use strict';
  var M = window.ComplexNumbersMath;
  var SK = window.SimKit;
  if (!M || !SK) return;

  var TAU = Math.PI * 2;
  var MINUS = M.MINUS;
  var page = document.querySelector('.cn-page');

  function $(id) { return document.getElementById(id); }

  function cssVar(name, fallback) {
    var v = page ? getComputedStyle(page).getPropertyValue(name).trim() : '';
    return v || fallback;
  }

  function pal() {
    var c = SK.theme.colors();
    return {
      text: c.text,
      muted: c.textMuted,
      accent: c.accent,
      blue: cssVar('--cn-re', '#2563eb'),
      orange: cssVar('--cn-orange', '#c84b0a'),
      green: cssVar('--cn-green', '#15803d'),
      violet: cssVar('--cn-im', '#7c3aed'),
      cyan: cssVar('--cn-cyan', '#0284c7')
    };
  }

  function line(ctx, x1, y1, x2, y2, color, w, dash) {
    ctx.beginPath();
    ctx.setLineDash(dash || []);
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function arrow(ctx, x1, y1, x2, y2, color, w, dash) {
    line(ctx, x1, y1, x2, y2, color, w, dash);
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 8) return;
    var ang = Math.atan2(dy, dx);
    var head = 8;
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  }

  function dot(ctx, x, y, r, color, stroke) {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function label(ctx, text, x, y, color, align, size, base) {
    ctx.fillStyle = color;
    ctx.font = '600 ' + (size || 11) + "px 'IBM Plex Mono', ui-monospace, monospace";
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'middle';
    ctx.fillText(text, x, y);
  }

  function drawPlane(ctx, w, h, c, opt) {
    opt = opt || {};
    var span = opt.span || 6;
    var sc = Math.min(w, h) / (2 * span + 2);
    function X(x) { return w / 2 + x * sc; }
    function Y(y) { return h / 2 - y * sc; }
    var x0 = -(w / 2) / sc;
    var x1 = (w / 2) / sc;
    var y0 = -(h / 2) / sc;
    var y1 = (h / 2) / sc;

    ctx.save();
    ctx.globalAlpha = 0.25;
    for (var gx = Math.ceil(x0); gx <= x1; gx++) line(ctx, X(gx), 0, X(gx), h, c.muted, 1);
    for (var gy = Math.ceil(y0); gy <= y1; gy++) line(ctx, 0, Y(gy), w, Y(gy), c.muted, 1);
    ctx.restore();

    line(ctx, 0, Y(0), w, Y(0), c.text, 1.4);
    line(ctx, X(0), 0, X(0), h, c.text, 1.4);

    var step = opt.step || 2;
    for (var t = Math.ceil(x0 / step) * step; t <= x1; t += step) {
      if (t !== 0) label(ctx, M.fmtNum(t, 0), X(t), Y(0) + 12, c.muted, 'center', 10);
    }
    for (var u = Math.ceil(y0 / step) * step; u <= y1; u += step) {
      if (u !== 0) label(ctx, M.fmtNum(u, 0) + 'i', X(0) - 6, Y(u), c.muted, 'right', 10);
    }
    label(ctx, 'Real (a)', w - 8, Y(0) - 11, c.blue, 'right', 10);
    label(ctx, 'Imaginary (bi)', X(0) + 8, 12, c.violet, 'left', 10);

    return { X: X, Y: Y, sc: sc };
  }

  function kit(canvasId, boxId, draw) {
    return SK.canvas2d($(canvasId), {
      box: $(boxId),
      onResize: function () { draw(); }
    });
  }

  function pointer(e, canvas, k) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (k.width / r.width),
      y: (e.clientY - r.top) * (k.height / r.height)
    };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /* ── Lab 1: Meet the Complex Plane ────────────────────────────── */
  var lab1 = { a: 3, b: 4, showTri: true, showConj: false, dragging: false };
  var lab1Kit;

  function drawLab1() {
    if (!lab1Kit) return;
    var c = pal();
    var ctx = lab1Kit.ctx;
    var w = lab1Kit.width;
    var h = lab1Kit.height;
    ctx.clearRect(0, 0, w, h);

    var P = drawPlane(ctx, w, h, c, { span: 6, step: 2 });
    var px = P.X(lab1.a);
    var py = P.Y(lab1.b);
    var ox = P.X(0);
    var oy = P.Y(0);

    if (lab1.showTri) {
      line(ctx, ox, oy, px, oy, c.blue, 2.5);
      line(ctx, px, oy, px, py, c.violet, 2.5);
      if (Math.abs(lab1.a) >= 0.4) {
        label(ctx, 'a = ' + M.fmtNum(lab1.a), (ox + px) / 2, oy + (lab1.b >= 0 ? 14 : -14), c.blue, 'center', 11);
      }
      if (Math.abs(lab1.b) >= 0.4) {
        label(ctx, 'b = ' + M.fmtNum(lab1.b) + 'i', px + (lab1.a >= 0 ? 8 : -8), (oy + py) / 2, c.violet, lab1.a >= 0 ? 'left' : 'right', 11);
      }
    }

    if (lab1.showConj && Math.abs(lab1.b) > 0.01) {
      var cy = P.Y(-lab1.b);
      line(ctx, px, py, px, cy, c.muted, 1.4, [4, 4]);
      arrow(ctx, ox, oy, px, cy, c.orange, 2, [5, 4]);
      dot(ctx, px, cy, 6, c.orange);
      label(ctx, 'z̄ = ' + M.formatComplex(lab1.a, -lab1.b), px + (lab1.a >= 0 ? 10 : -10), cy + (lab1.b >= 0 ? 12 : -12), c.orange, lab1.a >= 0 ? 'left' : 'right', 11);
    }

    arrow(ctx, ox, oy, px, py, c.accent, 2.5);
    dot(ctx, px, py, 7.5, c.accent, '#ffffff');
    var lblAlign = lab1.a >= 0 ? 'left' : 'right';
    var lblDx = lab1.a >= 0 ? 11 : -11;
    var lblDy = lab1.b >= 0 ? -11 : 12;
    label(ctx, M.formatComplex(lab1.a, lab1.b), px + lblDx, py + lblDy, c.text, lblAlign, 12);
  }

  function updateLab1() {
    $('cn-a').value = lab1.a;
    $('cn-b').value = lab1.b;
    $('cn-av').textContent = M.fmtNum(lab1.a);
    $('cn-bv').textContent = M.fmtNum(lab1.b) + 'i';

    var z = { a: lab1.a, b: lab1.b };
    var mod = M.formatExactModulus(lab1.a, lab1.b);
    $('cn-z-form').textContent = M.formatComplex(lab1.a, lab1.b);
    $('cn-re-val').textContent = M.fmtNum(lab1.a);
    $('cn-im-val').textContent = M.fmtNum(lab1.b) + ' (part ' + M.fmtNum(lab1.b) + 'i)';
    $('cn-mod-val').textContent = mod.exact + (mod.exact !== M.fmtNum(mod.value, 2) ? ' ≈ ' + M.fmtNum(mod.value, 2) : '');
    $('cn-ang-val').textContent = M.fmtNum(M.angleDeg(z), 1) + '°';

    drawLab1();
  }

  lab1Kit = kit('cn-plane-canvas', 'cn-plane-box', drawLab1);
  $('cn-a').addEventListener('input', function () { lab1.a = +this.value; updateLab1(); });
  $('cn-b').addEventListener('input', function () { lab1.b = +this.value; updateLab1(); });
  $('cn-show-tri').addEventListener('change', function () { lab1.showTri = this.checked; drawLab1(); });
  $('cn-show-conj').addEventListener('change', function () { lab1.showConj = this.checked; drawLab1(); });

  document.querySelectorAll('[data-cn-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab1.a = +btn.dataset.a;
      lab1.b = +btn.dataset.b;
      updateLab1();
    });
  });

  var lab1Canvas = $('cn-plane-canvas');
  lab1Canvas.addEventListener('pointerdown', function (e) {
    var pt = pointer(e, lab1Canvas, lab1Kit);
    var sc = Math.min(lab1Kit.width, lab1Kit.height) / (2 * 6 + 2);
    var zx = lab1Kit.width / 2 + lab1.a * sc;
    var zy = lab1Kit.height / 2 - lab1.b * sc;
    if (Math.hypot(pt.x - zx, pt.y - zy) < 28) {
      lab1.dragging = true;
      lab1Canvas.setPointerCapture(e.pointerId);
    } else {
      lab1.a = clamp(Math.round(((pt.x - lab1Kit.width / 2) / sc) * 2) / 2, -6, 6);
      lab1.b = clamp(Math.round(((lab1Kit.height / 2 - pt.y) / sc) * 2) / 2, -6, 6);
      lab1.dragging = true;
      lab1Canvas.setPointerCapture(e.pointerId);
      updateLab1();
    }
  });
  lab1Canvas.addEventListener('pointermove', function (e) {
    if (!lab1.dragging) return;
    var pt = pointer(e, lab1Canvas, lab1Kit);
    var sc = Math.min(lab1Kit.width, lab1Kit.height) / (2 * 6 + 2);
    lab1.a = clamp(Math.round(((pt.x - lab1Kit.width / 2) / sc) * 2) / 2, -6, 6);
    lab1.b = clamp(Math.round(((lab1Kit.height / 2 - pt.y) / sc) * 2) / 2, -6, 6);
    updateLab1();
  });
  lab1Canvas.addEventListener('pointerup', function () { lab1.dragging = false; });
  lab1Canvas.addEventListener('pointercancel', function () { lab1.dragging = false; });

  /* ── Lab 2: Powers of i (90° Rotations) ───────────────────────── */
  var lab2 = { base: { a: 1, b: 0 }, n: 1, anyN: 23 };
  var lab2Kit;

  function drawLab2() {
    if (!lab2Kit) return;
    var c = pal();
    var ctx = lab2Kit.ctx;
    var w = lab2Kit.width;
    var h = lab2Kit.height;
    ctx.clearRect(0, 0, w, h);

    var span = Math.max(2, Math.ceil(M.modulus(lab2.base)) + 1);
    var P = drawPlane(ctx, w, h, c, { span: span, step: span > 4 ? 2 : 1 });
    var ox = P.X(0);
    var oy = P.Y(0);
    var rPx = M.modulus(lab2.base) * P.sc;

    if (rPx > 4) {
      ctx.beginPath();
      ctx.strokeStyle = c.muted;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.arc(ox, oy, rPx, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Draw trail from k = 0 .. n
    for (var k = 0; k <= lab2.n; k++) {
      var zk = M.multiplyByIPower(lab2.base, k);
      var isCurrent = k === lab2.n;
      var kx = P.X(zk.a);
      var ky = P.Y(zk.b);
      if (k > 0) {
        var prev = M.multiplyByIPower(lab2.base, k - 1);
        var a0 = -Math.atan2(prev.b, prev.a);
        var a1 = -Math.atan2(zk.b, zk.a);
        ctx.beginPath();
        ctx.strokeStyle = isCurrent ? c.violet : c.muted;
        ctx.globalAlpha = isCurrent ? 0.9 : 0.35;
        ctx.lineWidth = isCurrent ? 2.5 : 1.5;
        ctx.arc(ox, oy, Math.max(18, rPx * 0.45), a0, a1, true);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (isCurrent) {
        arrow(ctx, ox, oy, kx, ky, c.violet, 3);
        dot(ctx, kx, ky, 7.5, c.violet, '#ffffff');
        var dx = zk.a >= 0 ? 10 : -10;
        var dy = zk.b >= 0 ? -12 : 12;
        label(ctx, M.formatComplex(zk.a, zk.b), kx + dx, ky + dy, c.text, zk.a >= 0 ? 'left' : 'right', 12);
      } else {
        dot(ctx, kx, ky, 4.5, c.blue);
      }
    }
  }

  function updateLab2() {
    $('cn-n').value = lab2.n;
    $('cn-nv').textContent = String(lab2.n);
    var pow = M.powerOfI(lab2.n);
    var cur = M.multiplyByIPower(lab2.base, lab2.n);
    $('cn-pow-i').textContent = 'i^' + lab2.n + ' = ' + pow.label;
    $('cn-pow-res').textContent = '(' + M.formatComplex(lab2.base.a, lab2.base.b) + ') · i^' + lab2.n + ' = ' + M.formatComplex(cur.a, cur.b);
    $('cn-pow-turn').textContent = (lab2.n * 90) + '° (' + (lab2.n % 4) + ' quarter-turn' + (lab2.n % 4 === 1 ? '' : 's') + ' past full cycles)';

    var k = Math.trunc(lab2.anyN);
    var pAny = M.powerOfI(k);
    var q = Math.floor(k / 4);
    $('cn-any-out').textContent = 'i^' + k + ' = ' + pAny.label + '  (since ' + k + ' = 4×' + q + ' + ' + pAny.mod4 + ', cycle step ' + pAny.mod4 + ')';
    drawLab2();
  }

  lab2Kit = kit('cn-powers-canvas', 'cn-powers-box', drawLab2);
  $('cn-turn-i').addEventListener('click', function () {
    lab2.n = (lab2.n + 1) % 9;
    updateLab2();
  });
  $('cn-turn-reset').addEventListener('click', function () {
    lab2.n = 0;
    updateLab2();
  });
  $('cn-n').addEventListener('input', function () {
    lab2.n = +this.value;
    updateLab2();
  });
  $('cn-any-n').addEventListener('input', function () {
    var val = parseInt(this.value, 10);
    if (Number.isFinite(val)) {
      lab2.anyN = val;
      updateLab2();
    }
  });
  document.querySelectorAll('[data-cn-base]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-cn-base]').forEach(function (o) {
        o.setAttribute('aria-pressed', o === btn ? 'true' : 'false');
      });
      lab2.base = { a: +btn.dataset.a, b: +btn.dataset.b };
      updateLab2();
    });
  });

  /* ── Lab 3: Adding & Multiplying Complex Numbers ──────────────── */
  var lab3 = { z1: { a: 3, b: 2 }, z2: { a: 1, b: 2 }, mode: 'add', dragging: null };
  var lab3Kit;

  function drawLab3() {
    if (!lab3Kit) return;
    var c = pal();
    var ctx = lab3Kit.ctx;
    var w = lab3Kit.width;
    var h = lab3Kit.height;
    ctx.clearRect(0, 0, w, h);

    var res = lab3.mode === 'add' ? M.add(lab3.z1, lab3.z2) : M.multiply(lab3.z1, lab3.z2);
    var maxCoord = Math.max(6, Math.abs(res.a), Math.abs(res.b), Math.abs(lab3.z1.a), Math.abs(lab3.z1.b), Math.abs(lab3.z2.a), Math.abs(lab3.z2.b));
    var span = Math.min(28, Math.max(6, Math.ceil(maxCoord + 1)));
    var step = span > 14 ? 5 : (span > 8 ? 2 : 2);
    var P = drawPlane(ctx, w, h, c, { span: span, step: step });
    var ox = P.X(0);
    var oy = P.Y(0);

    var x1 = P.X(lab3.z1.a), y1 = P.Y(lab3.z1.b);
    var x2 = P.X(lab3.z2.a), y2 = P.Y(lab3.z2.b);
    var xr = P.X(res.a), yr = P.Y(res.b);

    if (lab3.mode === 'add') {
      // Tip-to-tail parallelogram guide lines
      line(ctx, x1, y1, xr, yr, c.orange, 1.5, [5, 4]);
      line(ctx, x2, y2, xr, yr, c.blue, 1.5, [5, 4]);
    } else {
      // Angle arcs to show angles add
      var ang1 = -Math.atan2(lab3.z1.b, lab3.z1.a);
      var ang2 = -Math.atan2(lab3.z2.b, lab3.z2.a);
      var angr = -Math.atan2(res.b, res.a);
      if (M.modulus(lab3.z1) > 0.1) {
        ctx.beginPath(); ctx.strokeStyle = c.blue; ctx.lineWidth = 1.6;
        ctx.arc(ox, oy, 22, 0, ang1, lab3.z1.b >= 0); ctx.stroke();
      }
      if (M.modulus(lab3.z2) > 0.1) {
        ctx.beginPath(); ctx.strokeStyle = c.orange; ctx.lineWidth = 1.6;
        ctx.arc(ox, oy, 30, 0, ang2, lab3.z2.b >= 0); ctx.stroke();
      }
      if (M.modulus(res) > 0.1) {
        ctx.beginPath(); ctx.strokeStyle = c.violet; ctx.lineWidth = 2;
        ctx.arc(ox, oy, 38, 0, angr, res.b >= 0); ctx.stroke();
      }
    }

    arrow(ctx, ox, oy, x1, y1, c.blue, 2.2);
    arrow(ctx, ox, oy, x2, y2, c.orange, 2.2);
    arrow(ctx, ox, oy, xr, yr, c.violet, 3);

    dot(ctx, x1, y1, 7, c.blue, '#ffffff');
    dot(ctx, x2, y2, 7, c.orange, '#ffffff');
    dot(ctx, xr, yr, 7.5, c.violet, '#ffffff');

    label(ctx, 'z₁ = ' + M.formatComplex(lab3.z1.a, lab3.z1.b), x1 + 9, y1 - 10, c.blue, 'left', 11);
    label(ctx, 'z₂ = ' + M.formatComplex(lab3.z2.a, lab3.z2.b), x2 + 9, y2 + 12, c.orange, 'left', 11);
    label(ctx, (lab3.mode === 'add' ? 'z₁+z₂ = ' : 'z₁·z₂ = ') + M.formatComplex(res.a, res.b), xr + 9, yr - 10, c.violet, 'left', 11);
  }

  function updateLab3() {
    var z1 = lab3.z1;
    var z2 = lab3.z2;
    var res = lab3.mode === 'add' ? M.add(z1, z2) : M.multiply(z1, z2);
    $('cn-ops-z1').textContent = M.formatComplex(z1.a, z1.b);
    $('cn-ops-z2').textContent = M.formatComplex(z2.a, z2.b);
    $('cn-ops-res').textContent = M.formatComplex(res.a, res.b);

    var breakdown = $('cn-ops-steps');
    if (lab3.mode === 'add') {
      breakdown.innerHTML =
        '<div><strong>Add parts separately:</strong> (' + M.fmtNum(z1.a) + ' + ' + M.fmtNum(z2.a) + ') + (' + M.fmtNum(z1.b) + ' + ' + M.fmtNum(z2.b) + ')i = <strong>' + M.formatComplex(res.a, res.b) + '</strong></div>' +
        '<div>Walk ' + M.formatComplex(z1.a, z1.b) + ', then walk ' + M.formatComplex(z2.a, z2.b) + ' from there.</div>';
    } else {
      var steps = M.foilSteps(z1, z2);
      var m1 = M.modulus(z1), m2 = M.modulus(z2), mr = M.modulus(res);
      breakdown.innerHTML =
        steps.map(function (lineText) { return '<div>' + lineText + '</div>'; }).join('') +
        '<div><strong>Geometry check:</strong> |z₁|·|z₂| = ' + M.fmtNum(m1) + ' × ' + M.fmtNum(m2) + ' = ' + M.fmtNum(mr) + ' = |z₁·z₂|</div>';
    }

    drawLab3();
  }

  lab3Kit = kit('cn-ops-canvas', 'cn-ops-box', drawLab3);
  document.querySelectorAll('[data-cn-op]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab3.mode = btn.dataset.cnOp;
      document.querySelectorAll('[data-cn-op]').forEach(function (o) {
        o.setAttribute('aria-pressed', o === btn ? 'true' : 'false');
      });
      updateLab3();
    });
  });

  document.querySelectorAll('[data-cn-op-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab3.z1 = { a: +btn.dataset.a1, b: +btn.dataset.b1 };
      lab3.z2 = { a: +btn.dataset.a2, b: +btn.dataset.b2 };
      lab3.mode = btn.dataset.mode;
      document.querySelectorAll('[data-cn-op]').forEach(function (o) {
        o.setAttribute('aria-pressed', o.dataset.cnOp === lab3.mode ? 'true' : 'false');
      });
      updateLab3();
    });
  });

  function lab3Span() {
    var res = lab3.mode === 'add' ? M.add(lab3.z1, lab3.z2) : M.multiply(lab3.z1, lab3.z2);
    var maxCoord = Math.max(6, Math.abs(res.a), Math.abs(res.b), Math.abs(lab3.z1.a), Math.abs(lab3.z1.b), Math.abs(lab3.z2.a), Math.abs(lab3.z2.b));
    return Math.min(28, Math.max(6, Math.ceil(maxCoord + 1)));
  }

  var lab3Canvas = $('cn-ops-canvas');
  lab3Canvas.addEventListener('pointerdown', function (e) {
    var pt = pointer(e, lab3Canvas, lab3Kit);
    var span = lab3Span();
    var sc = Math.min(lab3Kit.width, lab3Kit.height) / (2 * span + 2);
    var x1 = lab3Kit.width / 2 + lab3.z1.a * sc;
    var y1 = lab3Kit.height / 2 - lab3.z1.b * sc;
    var x2 = lab3Kit.width / 2 + lab3.z2.a * sc;
    var y2 = lab3Kit.height / 2 - lab3.z2.b * sc;
    var d1 = Math.hypot(pt.x - x1, pt.y - y1);
    var d2 = Math.hypot(pt.x - x2, pt.y - y2);
    if (d1 < 30 || d2 < 30) {
      lab3.dragging = d1 <= d2 ? 'z1' : 'z2';
      lab3Canvas.setPointerCapture(e.pointerId);
    }
  });
  lab3Canvas.addEventListener('pointermove', function (e) {
    if (!lab3.dragging) return;
    var pt = pointer(e, lab3Canvas, lab3Kit);
    var span = lab3Span();
    var sc = Math.min(lab3Kit.width, lab3Kit.height) / (2 * span + 2);
    var a = clamp(Math.round(((pt.x - lab3Kit.width / 2) / sc) * 2) / 2, -6, 6);
    var b = clamp(Math.round(((lab3Kit.height / 2 - pt.y) / sc) * 2) / 2, -6, 6);
    lab3[lab3.dragging] = { a: a, b: b };
    updateLab3();
  });
  lab3Canvas.addEventListener('pointerup', function () { lab3.dragging = null; });
  lab3Canvas.addEventListener('pointercancel', function () { lab3.dragging = null; });

  /* ── Lab 4: Vertical Line at Re(s) = 1/2 (Riemann Connection) ─── */
  var lab4 = { a: 0.5, b: 14.13, lockHalf: true, dragging: false };
  var lab4Kit;

  function lab4Proj(w, h) {
    var padL = 48, padR = 24, padT = 24, padB = 34;
    var reMin = -0.6, reMax = 1.8;
    var imMin = -2, imMax = 35;
    function X(re) { return padL + ((re - reMin) / (reMax - reMin)) * (w - padL - padR); }
    function Y(im) { return h - padB - ((im - imMin) / (imMax - imMin)) * (h - padT - padB); }
    function invX(px) { return reMin + ((px - padL) / (w - padL - padR)) * (reMax - reMin); }
    function invY(py) { return imMin + ((h - padB - py) / (h - padT - padB)) * (imMax - imMin); }
    return { X: X, Y: Y, invX: invX, invY: invY, padL: padL, padR: padR, padT: padT, padB: padB };
  }

  function drawLab4() {
    if (!lab4Kit) return;
    var c = pal();
    var ctx = lab4Kit.ctx;
    var w = lab4Kit.width;
    var h = lab4Kit.height;
    ctx.clearRect(0, 0, w, h);

    var P = lab4Proj(w, h);
    // Shaded critical strip 0 < Re(s) < 1
    ctx.fillStyle = c.cyan;
    ctx.globalAlpha = 0.09;
    ctx.fillRect(P.X(0), P.padT, P.X(1) - P.X(0), h - P.padT - P.padB);
    ctx.globalAlpha = 1;

    // Grid lines
    ctx.save();
    ctx.globalAlpha = 0.22;
    [-0.5, 0.5, 1, 1.5].forEach(function (rx) { line(ctx, P.X(rx), P.padT, P.X(rx), h - P.padB, c.muted, 1); });
    [5, 10, 15, 20, 25, 30].forEach(function (iy) { line(ctx, P.padL, P.Y(iy), w - P.padR, P.Y(iy), c.muted, 1); });
    ctx.restore();

    // Axes: Re(s) = 0 and Im(s) = 0
    line(ctx, P.padL, P.Y(0), w - P.padR, P.Y(0), c.text, 1.4);
    line(ctx, P.X(0), P.padT, P.X(0), h - P.padB, c.text, 1.4);

    // Critical line Re(s) = 1/2
    line(ctx, P.X(0.5), P.padT, P.X(0.5), h - P.padB, c.cyan, 2.5);
    label(ctx, 'Re(s) = ½ (vertical line)', P.X(0.5) + 6, P.padT + 10, c.cyan, 'left', 10);

    // Axis tick labels
    [0, 0.5, 1, 1.5].forEach(function (rx) {
      label(ctx, rx === 0.5 ? '½' : String(rx), P.X(rx), P.Y(0) + 14, rx === 0.5 ? c.cyan : c.muted, 'center', 10);
    });
    [10, 20, 30].forEach(function (iy) {
      label(ctx, iy + 'i', P.X(0) - 6, P.Y(iy), c.muted, 'right', 10);
    });
    label(ctx, 'Real part Re(s)', w - P.padR, P.Y(0) - 10, c.blue, 'right', 10);
    label(ctx, 'Imaginary Im(s)', P.X(0) + 6, P.padT + 10, c.violet, 'left', 10);

    // Known non-trivial zeros
    M.RIEMANN_ZEROS.forEach(function (t, idx) {
      var zx = P.X(0.5);
      var zy = P.Y(t);
      dot(ctx, zx, zy, 5, c.violet);
      if (idx < 4) {
        label(ctx, '½ + ' + t.toFixed(2) + 'i', zx - 8, zy, c.muted, 'right', 9.5);
      }
    });

    // Current explored point s = a + bi
    var sx = P.X(lab4.a);
    var sy = P.Y(lab4.b);
    line(ctx, sx, P.Y(0), sx, sy, c.orange, 1.4, [4, 4]);
    line(ctx, P.X(0), sy, sx, sy, c.orange, 1.4, [4, 4]);
    dot(ctx, sx, sy, 8, Math.abs(lab4.a - 0.5) < 0.02 ? c.cyan : c.orange, '#ffffff');
    label(ctx, 's = ' + M.formatComplex(lab4.a, lab4.b, 2), sx + 10, sy - 10, c.text, 'left', 11);
  }

  function updateLab4() {
    $('cn-rh-re').value = lab4.a;
    $('cn-rh-im').value = lab4.b;
    $('cn-rh-rev').textContent = M.fmtNum(lab4.a, 2);
    $('cn-rh-imv').textContent = M.fmtNum(lab4.b, 2) + 'i';
    $('cn-rh-s').textContent = M.formatComplex(lab4.a, lab4.b, 2);

    var nearest = M.RIEMANN_ZEROS.reduce(function (best, z) {
      return Math.abs(z - lab4.b) < Math.abs(best - lab4.b) ? z : best;
    }, M.RIEMANN_ZEROS[0]);
    var onLine = Math.abs(lab4.a - 0.5) < 0.02;
    var atZero = onLine && Math.abs(lab4.b - nearest) < 0.15;
    $('cn-rh-note').textContent = atZero
      ? 'Right on a Riemann zero! Re(s) = ½ and Im(s) ≈ ' + nearest.toFixed(2) + ', so ζ(s) = 0.'
      : (onLine
          ? 'On the vertical line Re(s) = ½. Every point here has real part ½; only the imaginary height changes.'
          : 'Off the critical line (Re(s) = ' + M.fmtNum(lab4.a, 2) + '). The Riemann Hypothesis states no non-trivial zero can sit off Re(s) = ½.');

    drawLab4();
  }

  lab4Kit = kit('cn-rh-canvas', 'cn-rh-box', drawLab4);
  $('cn-rh-lock').addEventListener('change', function () {
    lab4.lockHalf = this.checked;
    if (lab4.lockHalf) lab4.a = 0.5;
    $('cn-rh-re').disabled = lab4.lockHalf;
    updateLab4();
  });
  $('cn-rh-re').disabled = lab4.lockHalf;
  $('cn-rh-re').addEventListener('input', function () {
    lab4.a = +this.value;
    if (Math.abs(lab4.a - 0.5) >= 0.02) {
      lab4.lockHalf = false;
      $('cn-rh-lock').checked = false;
    }
    updateLab4();
  });
  $('cn-rh-im').addEventListener('input', function () {
    lab4.b = +this.value;
    updateLab4();
  });
  document.querySelectorAll('[data-cn-rh-zero]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lab4.a = +btn.dataset.re;
      lab4.b = +btn.dataset.im;
      lab4.lockHalf = Math.abs(lab4.a - 0.5) < 0.01;
      $('cn-rh-lock').checked = lab4.lockHalf;
      $('cn-rh-re').disabled = lab4.lockHalf;
      updateLab4();
    });
  });

  var lab4Canvas = $('cn-rh-canvas');
  lab4Canvas.addEventListener('pointerdown', function (e) {
    lab4.dragging = true;
    lab4Canvas.setPointerCapture(e.pointerId);
    var pt = pointer(e, lab4Canvas, lab4Kit);
    var P = lab4Proj(lab4Kit.width, lab4Kit.height);
    if (!lab4.lockHalf) lab4.a = clamp(Math.round(P.invX(pt.x) * 20) / 20, -0.5, 1.5);
    lab4.b = clamp(Math.round(P.invY(pt.y) * 10) / 10, 0, 34);
    updateLab4();
  });
  lab4Canvas.addEventListener('pointermove', function (e) {
    if (!lab4.dragging) return;
    var pt = pointer(e, lab4Canvas, lab4Kit);
    var P = lab4Proj(lab4Kit.width, lab4Kit.height);
    if (!lab4.lockHalf) lab4.a = clamp(Math.round(P.invX(pt.x) * 20) / 20, -0.5, 1.5);
    lab4.b = clamp(Math.round(P.invY(pt.y) * 10) / 10, 0, 34);
    updateLab4();
  });
  lab4Canvas.addEventListener('pointerup', function () { lab4.dragging = false; });
  lab4Canvas.addEventListener('pointercancel', function () { lab4.dragging = false; });

  /* ── Practice Checker ─────────────────────────────────────────── */
  document.querySelectorAll('.cn-practice .tc-practice-item').forEach(function (item) {
    var input = item.querySelector('input');
    var fb = item.querySelector('.fb');
    function check() {
      var parsed = M.parseComplex(input.value);
      var target = M.parseComplex(item.dataset.answer);
      if (!parsed) {
        fb.textContent = 'Enter a number or complex number like 3 + 4i, −1, or 1/2.';
        fb.className = 'fb no';
        return;
      }
      var ok = M.complexEqual(parsed, target, 0.015);
      fb.textContent = ok ? '✔ Correct!' : 'Not yet. Hint: ' + item.dataset.hint;
      fb.className = 'fb ' + (ok ? 'ok' : 'no');
    }
    item.querySelector('button').addEventListener('click', check);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
  });

  SK.theme.onChange(function () {
    drawLab1();
    drawLab2();
    drawLab3();
    drawLab4();
  });

  updateLab1();
  updateLab2();
  updateLab3();
  updateLab4();
})();
