/* Matrix Transformations — Cartoon Character on Graph Paper → Basis Vectors → Determinants → Inverses.
 * Adapts labels and visible complexity to LessonLevels (discover / explore / understand / engineer).
 */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function $(id) { return document.getElementById(id); }
  function col() { return SimKit.theme.colors(); }

  var matCanvas = $('mat-canvas');
  var matBox = $('mat-box');
  if (!matCanvas || !matBox) return;

  var inA = $('mat-a'), inB = $('mat-b'), inC = $('mat-c'), inD = $('mat-d');
  var readI = $('read-i'), readJ = $('read-j'), readDet = $('read-det'), readOrient = $('read-orient');
  var invA = $('inv-a'), invB = $('inv-b'), invC = $('inv-c'), invD = $('inv-d');
  var invNote = $('inv-status-note');
  var shapeSel = $('shape-sel');
  var chkGrid = $('chk-grid');
  var storyEl = $('mat-story');

  // Target matrix and smoothly animated matrix
  var target = { a: 1, b: 0, c: 0, d: 1 };
  var A = { a: 1, b: 0, c: 0, d: 1 };
  var animRaf = null;
  var dragging = null; // 'i' or 'j'
  var currentLevel = 'understand';

  function getDet(m) {
    m = m || target;
    return m.a * m.d - m.b * m.c;
  }

  function applyPt(m, x, y) {
    return { x: x * m.a + y * m.b, y: x * m.c + y * m.d };
  }

  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(260, Math.round(matBox.clientWidth || 640));
    var h = Math.max(280, Math.round(matBox.clientHeight || 360));
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (matCanvas.width !== pw || matCanvas.height !== ph) {
      matCanvas.width = pw;
      matCanvas.height = ph;
      matCanvas.style.width = w + 'px';
      matCanvas.style.height = h + 'px';
    }
    var ctx = matCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function worldToScreen(wx, wy, w, h) {
    var sc = Math.min(w, h) / 7.2; // comfy framing (-3.6 to +3.6)
    var cx = w / 2, cy = h / 2 + 12;
    return { x: cx + wx * sc, y: cy - wy * sc, sc: sc };
  }

  function screenToWorld(sx, sy, w, h) {
    var sc = Math.min(w, h) / 7.2;
    var cx = w / 2, cy = h / 2 + 12;
    return { x: (sx - cx) / sc, y: (cy - sy) / sc };
  }

  function drawPoly(ctx, m, pts, w, h, fill, stroke, lw, dash) {
    if (!pts.length) return;
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var tp = applyPt(m, pts[i][0], pts[i][1]);
      var sp = worldToScreen(tp.x, tp.y, w, h);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
    ctx.restore();
  }

  function drawCirclePart(ctx, m, cx0, cy0, r, w, h, fill, stroke, lw) {
    ctx.save();
    ctx.beginPath();
    var segs = 24;
    for (var i = 0; i <= segs; i++) {
      var th = (i / segs) * TAU;
      var tp = applyPt(m, cx0 + Math.cos(th) * r, cy0 + Math.sin(th) * r);
      var sp = worldToScreen(tp.x, tp.y, w, h);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.6; ctx.stroke(); }
    ctx.restore();
  }

  /* Cartoon "Graph Bot" with an asymmetric waving flag on his right side
     so stretches, squashes, shears, rotations, and mirror flips are instantly obvious! */
  function drawMascot(ctx, m, w, h, ghost) {
    var det = getDet(m);
    var flipped = det < -0.001;
    var flat = Math.abs(det) < 0.02;

    if (ghost) {
      drawPoly(ctx, m, [[0, 0.2], [1, 0.2], [1, 1.35], [0, 1.35]], w, h, null, 'rgba(100,116,139,0.4)', 1.5, [4, 4]);
      drawPoly(ctx, m, [[0.15, 1.35], [0.85, 1.35], [0.85, 1.98], [0.15, 1.98]], w, h, null, 'rgba(100,116,139,0.4)', 1.3, [4, 4]);
      drawPoly(ctx, m, [[1.08, 1.2], [1.62, 1.4], [1.08, 1.6]], w, h, null, 'rgba(249,115,22,0.4)', 1.3, [3, 3]);
      return;
    }

    var bodyFill = flipped ? 'rgba(220,38,38,0.32)' : (flat ? 'rgba(234,179,8,0.5)' : 'rgba(59,130,246,0.34)');
    var bodyStroke = flipped ? '#dc2626' : (flat ? '#ca8a04' : '#2563eb');
    var headFill = flipped ? 'rgba(239,68,68,0.42)' : 'rgba(96,165,250,0.45)';

    // Feet
    drawPoly(ctx, m, [[0.12, 0], [0.42, 0], [0.42, 0.22], [0.12, 0.22]], w, h, '#334155', '#0f172a', 1.4);
    drawPoly(ctx, m, [[0.58, 0], [0.88, 0], [0.88, 0.22], [0.58, 0.22]], w, h, '#334155', '#0f172a', 1.4);

    // Body
    drawPoly(ctx, m, [[0.04, 0.22], [0.96, 0.22], [0.96, 1.3], [0.04, 1.3]], w, h, bodyFill, bodyStroke, 2.2);

    // Chest badge stripe
    drawPoly(ctx, m, [[0.22, 0.56], [0.78, 0.56], [0.78, 0.92], [0.22, 0.92]], w, h, 'rgba(255,255,255,0.55)', bodyStroke, 1.3);

    // Little arm holding flagpole on the RIGHT side (makes mirror flips unmistakable!)
    var pArm0 = applyPt(m, 0.96, 0.95);
    var pArm1 = applyPt(m, 1.24, 1.15);
    var pPoleTop = applyPt(m, 1.24, 1.98);
    var sA0 = worldToScreen(pArm0.x, pArm0.y, w, h);
    var sA1 = worldToScreen(pArm1.x, pArm1.y, w, h);
    var sPT = worldToScreen(pPoleTop.x, pPoleTop.y, w, h);
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sA0.x, sA0.y); ctx.lineTo(sA1.x, sA1.y); ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(sA1.x, sA1.y); ctx.lineTo(sPT.x, sPT.y); ctx.stroke();
    ctx.restore();

    // Bright orange asymmetric flag!
    drawPoly(ctx, m, [[1.24, 1.56], [1.82, 1.77], [1.24, 1.98]], w, h, '#f97316', '#c2410c', 1.6);

    // Head
    drawPoly(ctx, m, [[0.14, 1.3], [0.86, 1.3], [0.86, 1.96], [0.14, 1.96]], w, h, headFill, bodyStroke, 2.2);

    // Antenna on left of head
    var pAnt0 = applyPt(m, 0.34, 1.96);
    var pAnt1 = applyPt(m, 0.34, 2.28);
    var sAnt0 = worldToScreen(pAnt0.x, pAnt0.y, w, h);
    var sAnt1 = worldToScreen(pAnt1.x, pAnt1.y, w, h);
    ctx.save();
    ctx.strokeStyle = bodyStroke;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sAnt0.x, sAnt0.y); ctx.lineTo(sAnt1.x, sAnt1.y); ctx.stroke();
    ctx.restore();
    drawCirclePart(ctx, m, 0.34, 2.34, 0.09, w, h, '#facc15', '#a16207', 1.4);

    // Eyes (big cheerful dots)
    drawCirclePart(ctx, m, 0.34, 1.68, 0.085, w, h, '#0f172a', null);
    drawCirclePart(ctx, m, 0.66, 1.68, 0.085, w, h, '#0f172a', null);
    drawCirclePart(ctx, m, 0.36, 1.71, 0.028, w, h, '#ffffff', null);
    drawCirclePart(ctx, m, 0.68, 1.71, 0.028, w, h, '#ffffff', null);

    // Smile
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    var smPts = [[0.33, 1.48], [0.43, 1.42], [0.57, 1.42], [0.67, 1.48]];
    for (var s = 0; s < smPts.length; s++) {
      var tp = applyPt(m, smPts[s][0], smPts[s][1]);
      var sp = worldToScreen(tp.x, tp.y, w, h);
      if (s === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawArrow(ctx, x0, y0, x1, y1, color, width) {
    var dx = x1 - x0, dy = y1 - y0;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var angle = Math.atan2(dy, dx);
    var headLen = Math.min(13, len * 0.4);
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 3;
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - headLen * Math.cos(angle - Math.PI / 6), y1 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x1 - headLen * Math.cos(angle + Math.PI / 6), y1 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    var c = col();
    var sz = sizeCanvas();
    var ctx = sz.ctx, w = sz.w, h = sz.h;
    ctx.clearRect(0, 0, w, h);

    var p0 = worldToScreen(0, 0, w, h);

    // 1. Static background graph paper
    ctx.strokeStyle = 'rgba(100,116,139,0.16)';
    ctx.lineWidth = 1;
    for (var x = -5; x <= 5; x++) {
      var sp1 = worldToScreen(x, -5, w, h);
      var sp2 = worldToScreen(x, 5, w, h);
      ctx.beginPath(); ctx.moveTo(sp1.x, sp1.y); ctx.lineTo(sp2.x, sp2.y); ctx.stroke();
    }
    for (var y = -5; y <= 5; y++) {
      var sp3 = worldToScreen(-5, y, w, h);
      var sp4 = worldToScreen(5, y, w, h);
      ctx.beginPath(); ctx.moveTo(sp3.x, sp3.y); ctx.lineTo(sp4.x, sp4.y); ctx.stroke();
    }

    // 2. Warped grid lines (show in explore+)
    if (chkGrid && chkGrid.checked && currentLevel !== 'discover') {
      ctx.strokeStyle = 'rgba(37,99,235,0.2)';
      ctx.lineWidth = 1.1;
      for (var gx = -3; gx <= 3; gx++) {
        var t1 = applyPt(A, gx, -3), t2 = applyPt(A, gx, 3);
        var a1 = worldToScreen(t1.x, t1.y, w, h), a2 = worldToScreen(t2.x, t2.y, w, h);
        ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
      }
      for (var gy = -3; gy <= 3; gy++) {
        var u1 = applyPt(A, -3, gy), u2 = applyPt(A, 3, gy);
        var b1 = worldToScreen(u1.x, u1.y, w, h), b2 = worldToScreen(u2.x, u2.y, w, h);
        ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }
    }

    // 3. Axes
    ctx.strokeStyle = c.textMuted || '#64748b';
    ctx.lineWidth = 1.7;
    var axL = worldToScreen(-5, 0, w, h), axR = worldToScreen(5, 0, w, h);
    var ayB = worldToScreen(0, -5, w, h), ayT = worldToScreen(0, 5, w, h);
    ctx.beginPath();
    ctx.moveTo(axL.x, axL.y); ctx.lineTo(axR.x, axR.y);
    ctx.moveTo(ayB.x, ayB.y); ctx.lineTo(ayT.x, ayT.y);
    ctx.stroke();

    // 4. Unit tile shading (yellow/green in explore+ to visualize area scaling)
    var det = getDet(A);
    if (currentLevel !== 'discover') {
      drawPoly(ctx, A, [[0, 0], [1, 0], [1, 1], [0, 1]], w, h,
        det < 0 ? 'rgba(220,38,38,0.14)' : 'rgba(34,197,94,0.16)',
        det < 0 ? 'rgba(220,38,38,0.5)' : 'rgba(22,163,74,0.5)', 1.4);
    }

    // 5. Transformed shape
    var shape = shapeSel ? shapeSel.value : 'mascot';
    if (shape === 'mascot') {
      drawMascot(ctx, { a: 1, b: 0, c: 0, d: 1 }, w, h, true); // dashed ghost of starting pose
      drawMascot(ctx, A, w, h, false);
    } else if (shape === 'square') {
      drawPoly(ctx, A, [[0, 0], [1, 0], [1, 1], [0, 1]], w, h,
        det < 0 ? 'rgba(220,38,38,0.28)' : 'rgba(34,197,94,0.32)',
        det < 0 ? '#dc2626' : '#16a34a', 2.4);
    } else if (shape === 'f-glyph') {
      drawPoly(ctx, A, [[0, 0], [0, 2], [1.2, 2], [1.2, 1.6], [0.4, 1.6], [0.4, 1.2], [1.0, 1.2], [1.0, 0.8], [0.4, 0.8], [0.4, 0]], w, h,
        'rgba(124,58,237,0.3)', '#7c3aed', 2.2);
    } else if (shape === 'circle') {
      drawCirclePart(ctx, A, 0, 0, 1, w, h, 'rgba(234,88,12,0.25)', '#ea580c', 2.2);
    }

    // 6. Basis arrows (hidden in Discover so the cartoon stays pure play!)
    if (currentLevel !== 'discover') {
      var pi = worldToScreen(A.a, A.c, w, h);
      var pj = worldToScreen(A.b, A.d, w, h);
      drawArrow(ctx, p0.x, p0.y, pi.x, pi.y, '#2563eb', 3.4);
      drawArrow(ctx, p0.x, p0.y, pj.x, pj.y, '#ea580c', 3.4);

      ctx.beginPath(); ctx.fillStyle = '#2563eb'; ctx.arc(pi.x, pi.y, 7, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.fillStyle = '#ea580c'; ctx.arc(pj.x, pj.y, 7, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.stroke();

      ctx.font = 'bold 12px "IBM Plex Mono", monospace';
      var iLbl = currentLevel === 'explore' ? 'right arrow' : 'î (' + A.a.toFixed(1) + ', ' + A.c.toFixed(1) + ')';
      var jLbl = currentLevel === 'explore' ? 'up arrow' : 'ĵ (' + A.b.toFixed(1) + ', ' + A.d.toFixed(1) + ')';
      ctx.fillStyle = '#2563eb';
      ctx.fillText(iLbl, pi.x + 10, pi.y + 4);
      ctx.fillStyle = '#ea580c';
      ctx.fillText(jLbl, pj.x + 10, pj.y - 6);
    }
  }

  function describeTransform(m) {
    var det = getDet(m);
    if (Math.abs(det) < 0.02) return 'Squashed flat! The 2D character collapsed onto a single line (area = 0).';
    if (Math.abs(m.a - 1) < 0.02 && Math.abs(m.b) < 0.02 && Math.abs(m.c) < 0.02 && Math.abs(m.d - 1) < 0.02) {
      return 'Starting pose: nothing moved yet. Pick a button to stretch, lean, spin, or flip!';
    }
    if (det < 0) return 'Mirror flip! Watch the orange flag jump to the opposite side (area reversed).';
    if (Math.abs(m.b) > 0.1 && Math.abs(m.c) < 0.05) return 'Sheared (leaning)! The base stays planted while the top slides sideways — area stays the same.';
    if (Math.abs(m.a) > 1.3 && Math.abs(m.d) < 1.1 && Math.abs(m.b) < 0.05) return 'Stretched wider! The ground stretched out so the whole robot got wider.';
    if (Math.abs(m.d) > 1.3 && Math.abs(m.a) < 1.1 && Math.abs(m.c) < 0.05) return 'Stretched taller! Every vertical step grew longer.';
    if (Math.abs(det - 1) < 0.08 && Math.abs(m.b) > 0.1) return 'Rotated! The character spun without changing size or shape.';
    return 'Transformed! Area multiplied by ' + Math.abs(det).toFixed(2) + '×.';
  }

  function syncUI() {
    if (inA) inA.value = target.a.toFixed(1);
    if (inB) inB.value = target.b.toFixed(1);
    if (inC) inC.value = target.c.toFixed(1);
    if (inD) inD.value = target.d.toFixed(1);
    if (readI) readI.textContent = '(' + target.a.toFixed(2) + ', ' + target.c.toFixed(2) + ')';
    if (readJ) readJ.textContent = '(' + target.b.toFixed(2) + ', ' + target.d.toFixed(2) + ')';
    if (storyEl) storyEl.textContent = describeTransform(target);

    var det = getDet(target);
    if (readDet) readDet.textContent = det.toFixed(2) + (currentLevel === 'explore' ? '× area' : '');
    if (readOrient) {
      if (Math.abs(det) < 0.02) {
        readOrient.textContent = 'Squashed flat (det = 0)';
        readOrient.style.color = '#dc2626';
      } else if (det < 0) {
        readOrient.textContent = 'Mirror flipped';
        readOrient.style.color = '#dc2626';
      } else {
        readOrient.textContent = 'Standard';
        readOrient.style.color = '#15803d';
      }
    }

    if (invA && invB && invC && invD && invNote) {
      if (Math.abs(det) < 0.001) {
        invA.textContent = '—'; invB.textContent = '—'; invC.textContent = '—'; invD.textContent = '—';
        invNote.textContent = 'Determinant is 0. You cannot un-squash a pancake — information was lost!';
        if ($('btn-apply-inv')) $('btn-apply-inv').disabled = true;
      } else {
        var invDet = 1 / det;
        invA.textContent = (target.d * invDet).toFixed(2);
        invB.textContent = (-target.b * invDet).toFixed(2);
        invC.textContent = (-target.c * invDet).toFixed(2);
        invD.textContent = (target.a * invDet).toFixed(2);
        invNote.textContent = 'det(A) = ' + det.toFixed(2) + ' ≠ 0. This move is completely reversible!';
        if ($('btn-apply-inv')) $('btn-apply-inv').disabled = false;
      }
    }
    draw();
  }

  function animateTo(next, immediate) {
    target = { a: next.a, b: next.b, c: next.c, d: next.d };
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
    if (immediate || REDUCED) {
      A = { a: target.a, b: target.b, c: target.c, d: target.d };
      syncUI();
      return;
    }
    var start = { a: A.a, b: A.b, c: A.c, d: A.d };
    var t0 = performance.now(), dur = 380;
    function step(now) {
      var u = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - u, 3);
      A.a = start.a + (target.a - start.a) * e;
      A.b = start.b + (target.b - start.b) * e;
      A.c = start.c + (target.c - start.c) * e;
      A.d = start.d + (target.d - start.d) * e;
      draw();
      if (u < 1) animRaf = requestAnimationFrame(step);
      else animRaf = null;
    }
    syncUI();
    animRaf = requestAnimationFrame(step);
  }

  // Matrix number inputs
  [inA, inB, inC, inD].forEach(function (inp) {
    if (!inp) return;
    inp.addEventListener('input', function () {
      animateTo({
        a: parseFloat(inA.value) || 0,
        b: parseFloat(inB.value) || 0,
        c: parseFloat(inC.value) || 0,
        d: parseFloat(inD.value) || 0
      }, true);
    });
  });

  // Preset buttons (both playful and math names)
  function bindBtn(id, mat) {
    var b = $(id);
    if (b) b.addEventListener('click', function () { animateTo(mat, false); });
  }
  bindBtn('btn-ident', { a: 1, b: 0, c: 0, d: 1 });
  bindBtn('btn-wide', { a: 1.8, b: 0, c: 0, d: 1 });
  bindBtn('btn-tall', { a: 1, b: 0, c: 0, d: 1.6 });
  bindBtn('btn-rot90', { a: 0, b: -1, c: 1, d: 0 });
  bindBtn('btn-rot45', (function () { var v = Math.cos(Math.PI / 4); return { a: v, b: -v, c: v, d: v }; })());
  bindBtn('btn-shear', { a: 1, b: 1.0, c: 0, d: 1 });
  bindBtn('btn-scale2', { a: 1.5, b: 0, c: 0, d: 1.5 });
  bindBtn('btn-reflx', { a: -1, b: 0, c: 0, d: 1 });
  bindBtn('btn-flatten', { a: 1.4, b: 0.7, c: 0.7, d: 0.35 });

  var applyInvBtn = $('btn-apply-inv');
  if (applyInvBtn) applyInvBtn.addEventListener('click', function () {
    var det = getDet(target);
    if (Math.abs(det) < 0.001) return;
    var invDet = 1 / det;
    animateTo({ a: target.d * invDet, b: -target.b * invDet, c: -target.c * invDet, d: target.a * invDet }, false);
  });

  if (shapeSel) shapeSel.addEventListener('change', draw);
  if (chkGrid) chkGrid.addEventListener('change', draw);

  // Canvas dragging for basis vector tips
  function getPointerCss(e) {
    var rect = matCanvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height };
  }
  matCanvas.addEventListener('pointerdown', function (e) {
    if (currentLevel === 'discover') return;
    var p = getPointerCss(e);
    var pi = worldToScreen(A.a, A.c, p.w, p.h);
    var pj = worldToScreen(A.b, A.d, p.w, p.h);
    if (Math.hypot(p.x - pi.x, p.y - pi.y) < 22) {
      dragging = 'i'; matCanvas.setPointerCapture(e.pointerId);
    } else if (Math.hypot(p.x - pj.x, p.y - pj.y) < 22) {
      dragging = 'j'; matCanvas.setPointerCapture(e.pointerId);
    }
  });
  matCanvas.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var p = getPointerCss(e);
    var world = screenToWorld(p.x, p.y, p.w, p.h);
    var sx = Math.round(world.x * 10) / 10;
    var sy = Math.round(world.y * 10) / 10;
    var next = { a: target.a, b: target.b, c: target.c, d: target.d };
    if (dragging === 'i') { next.a = sx; next.c = sy; }
    else { next.b = sx; next.d = sy; }
    animateTo(next, true);
  });
  function endDrag(e) {
    if (dragging) {
      try { matCanvas.releasePointerCapture(e.pointerId); } catch (err) { /* ok */ }
      dragging = null;
    }
  }
  matCanvas.addEventListener('pointerup', endDrag);
  matCanvas.addEventListener('pointercancel', endDrag);

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(draw).observe(matBox);
  }
  window.addEventListener('resize', draw);
  SimKit.theme.onChange(draw);

  /* ── LessonLevels integration ── */
  function applyLevel(lvl) {
    currentLevel = lvl || 'understand';
    draw();
    syncUI();
  }
  document.addEventListener('lesson-level-change', function (ev) {
    if (ev.detail && ev.detail.level) applyLevel(ev.detail.level);
  });
  if (window.LessonLevels && document.querySelector('[data-llv-ready="1"]')) {
    applyLevel(window.LessonLevels.get());
  } else {
    syncUI();
  }

  /* ── Practice check ── */
  document.querySelectorAll('.tc-practice-item').forEach(function (item) {
    var input = item.querySelector('input'), fb = item.querySelector('.fb');
    function check() {
      var v = parseFloat(input.value.trim());
      if (isNaN(v)) { fb.textContent = 'Enter a valid number.'; fb.className = 'fb no'; return; }
      var ok = Math.abs(v - parseFloat(item.dataset.answer)) <= 0.05;
      fb.textContent = ok ? '✔ Correct!' : 'Not quite. Hint: ' + item.dataset.hint;
      fb.className = 'fb ' + (ok ? 'ok' : 'no');
    }
    item.querySelector('button').addEventListener('click', check);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
  });
})();
