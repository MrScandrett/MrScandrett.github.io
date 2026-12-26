// Linear Equations and Slope: the graph explorer, real-world lines and practice.
// Loaded by lessons/mathematics/algebra/linear-equations-slope.html
(function () {
  var svgns = 'http://www.w3.org/2000/svg';
  function el(tag, attrs) {
    var node = document.createElementNS(svgns, tag);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  function fmt(n) {
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    return n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  }

  function fmtSigned(n) {
    var s = fmt(n);
    return n > 0 ? '+' + s : s;
  }

  function formatEquation(m, b) {
    if (Math.abs(m) < 1e-9) {
      return 'y = ' + fmt(b);
    }
    var mText = Math.abs(m - 1) < 1e-9 ? 'x' : (Math.abs(m + 1) < 1e-9 ? '-x' : fmt(m) + 'x');
    var bText = Math.abs(b) < 1e-9 ? '' : (b > 0 ? ' + ' + fmt(b) : ' - ' + fmt(Math.abs(b)));
    return 'y = ' + mText + bText;
  }

  function buildCoordinateGrid(svgNode, size, range) {
    var scale = size / (range * 2);
    function sx(x) { return size / 2 + x * scale; }
    function sy(y) { return size / 2 - y * scale; }

    var gridGroup = el('g', {});
    svgNode.appendChild(gridGroup);

    for (var i = -range; i <= range; i++) {
      var isMajor = (i % 5 === 0) && (i !== 0);
      var cls = isMajor ? 'grid-line grid-line-major' : 'grid-line';
      gridGroup.appendChild(el('line', { class: cls, x1: sx(i), y1: 0, x2: sx(i), y2: size }));
      gridGroup.appendChild(el('line', { class: cls, x1: 0, y1: sy(i), x2: size, y2: sy(i) }));
    }

    // Axes
    gridGroup.appendChild(el('line', { class: 'axis-line', x1: 0, y1: sy(0), x2: size, y2: sy(0) }));
    gridGroup.appendChild(el('line', { class: 'axis-line', x1: sx(0), y1: 0, x2: sx(0), y2: size }));

    // Crisp axis numbers (-10, -5, 5, 10)
    var ticks = [-10, -5, 5, 10];
    ticks.forEach(function (t) {
      if (Math.abs(t) > range) return;
      // X-axis tick label
      var tx = el('text', {
        class: 'axis-tick-text',
        x: sx(t),
        y: sy(0) + 13,
        'text-anchor': 'middle'
      });
      tx.textContent = String(t);
      gridGroup.appendChild(tx);

      // Y-axis tick label
      var ty = el('text', {
        class: 'axis-tick-text',
        x: sx(0) - 6,
        y: sy(t) + 3,
        'text-anchor': 'end'
      });
      ty.textContent = String(t);
      gridGroup.appendChild(ty);
    });

    // Axis names
    var xLabel = el('text', { class: 'axis-name', x: size - 8, y: sy(0) - 6, 'text-anchor': 'end' });
    xLabel.textContent = 'x';
    gridGroup.appendChild(xLabel);

    var yLabel = el('text', { class: 'axis-name', x: sx(0) + 8, y: 13, 'text-anchor': 'start' });
    yLabel.textContent = 'y';
    gridGroup.appendChild(yLabel);

    return { sx: sx, sy: sy, scale: scale };
  }

  function drawBadge(group, x, y, text, bgClass) {
    var width = Math.max(44, text.length * 6.5 + 12);
    var height = 18;
    var bx = Math.max(4, Math.min(400 - width - 4, x - width / 2));
    var by = Math.max(4, Math.min(400 - height - 4, y - height / 2));
    var rect = el('rect', { class: bgClass || 'coord-badge-bg', x: bx, y: by, width: width, height: height });
    var label = el('text', {
      class: 'coord-badge-text',
      x: bx + width / 2,
      y: by + 12.5,
      'text-anchor': 'middle'
    });
    label.textContent = text;
    group.appendChild(rect);
    group.appendChild(label);
  }

  // ================================================================
  // LAB 1: Drag the Points & Rise/Run Triangle (#lin-plane)
  // ================================================================
  var svg = document.getElementById('lin-plane');
  var SIZE = 400;
  var RANGE = 10;
  var plane1 = buildCoordinateGrid(svg, SIZE, RANGE);
  var toScreenX = plane1.sx;
  var toScreenY = plane1.sy;
  var SCALE = plane1.scale;

  function toGraphX(sx) { return Math.round((sx - SIZE / 2) / SCALE); }
  function toGraphY(sy) { return Math.round((SIZE / 2 - sy) / SCALE); }

  var points = [ { x: -2, y: -1 }, { x: 1, y: 5 } ];

  var triangleGroup = el('g', {});
  svg.appendChild(triangleGroup);

  var segment = el('line', { class: 'lin-segment' });
  svg.appendChild(segment);

  var interceptGroup = el('g', {});
  svg.appendChild(interceptGroup);

  var pointEls = points.map(function (p) {
    var circle = el('circle', { class: 'lin-point', r: 8.5, cx: toScreenX(p.x), cy: toScreenY(p.y) });
    svg.appendChild(circle);
    return circle;
  });

  var badgeGroup = el('g', {});
  svg.appendChild(badgeGroup);

  var riseRunEl = document.getElementById('lin-rise-run');
  var slopeEl = document.getElementById('lin-slope');
  var bReadoutEl = document.getElementById('lin-b-readout');
  var equationEl = document.getElementById('lin-equation');
  var stepPointsEl = document.getElementById('lin-step-points');
  var stepDiffEl = document.getElementById('lin-step-diff');
  var stepSlopeEl = document.getElementById('lin-step-slope');
  var stepInterceptEl = document.getElementById('lin-step-intercept');
  var stepTypeEl = document.getElementById('lin-step-type');

  function render() {
    var p1 = points[0], p2 = points[1];
    pointEls[0].setAttribute('cx', toScreenX(p1.x));
    pointEls[0].setAttribute('cy', toScreenY(p1.y));
    pointEls[1].setAttribute('cx', toScreenX(p2.x));
    pointEls[1].setAttribute('cy', toScreenY(p2.y));

    triangleGroup.innerHTML = '';
    interceptGroup.innerHTML = '';
    badgeGroup.innerHTML = '';

    var dx = p2.x - p1.x;
    var dy = p2.y - p1.y;

    // Draw Rise/Run right triangle between P1(x1, y1) and P2(x2, y2) via corner (x2, y1)
    var cornerX = toScreenX(p2.x);
    var cornerY = toScreenY(p1.y);
    if (dx !== 0) {
      triangleGroup.appendChild(el('line', {
        class: 'run-step',
        x1: toScreenX(p1.x), y1: cornerY,
        x2: cornerX, y2: cornerY
      }));
      var runMidX = (toScreenX(p1.x) + cornerX) / 2;
      var runOffsetY = dy >= 0 ? cornerY + 14 : cornerY - 14;
      drawBadge(triangleGroup, runMidX, runOffsetY, 'run = ' + fmtSigned(dx), 'step-badge-run');
    }
    if (dy !== 0) {
      triangleGroup.appendChild(el('line', {
        class: 'rise-step',
        x1: cornerX, y1: cornerY,
        x2: cornerX, y2: toScreenY(p2.y)
      }));
      var riseMidY = (cornerY + toScreenY(p2.y)) / 2;
      var riseOffsetX = dx >= 0 ? cornerX + 34 : cornerX - 34;
      drawBadge(triangleGroup, riseOffsetX, riseMidY, 'rise = ' + fmtSigned(dy), 'step-badge-rise');
    }
    if (dx !== 0 && dy !== 0) {
      var boxSize = 8;
      var bx = dx > 0 ? cornerX - boxSize : cornerX;
      var by = dy > 0 ? cornerY - boxSize : cornerY;
      triangleGroup.appendChild(el('rect', {
        class: 'right-angle-box',
        x: bx, y: by, width: boxSize, height: boxSize
      }));
    }

    // Draw coordinate badges next to P1 and P2
    drawBadge(badgeGroup, toScreenX(p1.x) - 26, toScreenY(p1.y) - 18, 'P₁(' + p1.x + ', ' + p1.y + ')');
    drawBadge(badgeGroup, toScreenX(p2.x) + 26, toScreenY(p2.y) - 18, 'P₂(' + p2.x + ', ' + p2.y + ')');

    stepPointsEl.textContent = 'P₁(' + p1.x + ', ' + p1.y + '), P₂(' + p2.x + ', ' + p2.y + ')';
    stepDiffEl.textContent = 'Δy = ' + p2.y + ' - (' + p1.y + ') = ' + fmtSigned(dy) + ', Δx = ' + p2.x + ' - (' + p1.x + ') = ' + fmtSigned(dx);

    if (dx === 0) {
      segment.setAttribute('x1', toScreenX(p1.x));
      segment.setAttribute('y1', 0);
      segment.setAttribute('x2', toScreenX(p1.x));
      segment.setAttribute('y2', SIZE);
      riseRunEl.textContent = fmt(dy) + ' / 0';
      slopeEl.textContent = 'undefined';
      bReadoutEl.textContent = p1.x === 0 ? 'All (0, y)' : 'None';
      equationEl.textContent = 'x = ' + fmt(p1.x);
      stepSlopeEl.textContent = 'm = ' + fmt(dy) + ' / 0 = undefined';
      stepInterceptEl.textContent = p1.x === 0 ? 'Line lies on the y-axis' : 'Parallel to y-axis (no y-intercept)';
      stepTypeEl.textContent = 'Undefined slope (vertical line)';
      return;
    }

    var m = dy / dx;
    var b = p1.y - m * p1.x;
    var extended1x = -RANGE, extended2x = RANGE;
    segment.setAttribute('x1', toScreenX(extended1x));
    segment.setAttribute('y1', toScreenY(m * extended1x + b));
    segment.setAttribute('x2', toScreenX(extended2x));
    segment.setAttribute('y2', toScreenY(m * extended2x + b));

    // Draw highlighted y-intercept dot (0, b) on the vertical axis
    if (Math.abs(b) <= RANGE) {
      var bCircle = el('circle', {
        class: 'y-intercept-dot',
        r: 6.5,
        cx: toScreenX(0),
        cy: toScreenY(b)
      });
      interceptGroup.appendChild(bCircle);
      drawBadge(interceptGroup, toScreenX(0) - 38, toScreenY(b) + 15, 'b: (0, ' + fmt(b) + ')', 'step-badge-b');
    }

    riseRunEl.textContent = fmt(dy) + ' / ' + fmt(dx);
    slopeEl.textContent = fmt(m);
    bReadoutEl.textContent = '(0, ' + fmt(b) + ')';
    equationEl.textContent = formatEquation(m, b);

    stepSlopeEl.textContent = 'm = ' + fmt(dy) + ' / ' + fmt(dx) + ' = ' + fmt(m);
    stepInterceptEl.textContent = 'b = ' + p1.y + ' - (' + fmt(m) + ')(' + p1.x + ') = ' + fmt(b);
    if (m > 0) {
      stepTypeEl.textContent = 'Positive slope (rises left to right)';
    } else if (m < 0) {
      stepTypeEl.textContent = 'Negative slope (falls left to right)';
    } else {
      stepTypeEl.textContent = 'Zero slope (horizontal line)';
    }
  }

  function screenPointFromEvent(evt) {
    var rect = svg.getBoundingClientRect();
    var clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    var clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    var sx = (clientX - rect.left) * (SIZE / rect.width);
    var sy = (clientY - rect.top) * (SIZE / rect.height);
    return { x: sx, y: sy };
  }

  pointEls.forEach(function (circle, idx) {
    var dragging = false;
    function start(evt) { dragging = true; evt.preventDefault(); }
    function move(evt) {
      if (!dragging) return;
      var sp = screenPointFromEvent(evt);
      var gxv = Math.max(-RANGE, Math.min(RANGE, toGraphX(sp.x)));
      var gyv = Math.max(-RANGE, Math.min(RANGE, toGraphY(sp.y)));
      var other = points[1 - idx];
      if (gxv === other.x && gyv === other.y) return;
      points[idx] = { x: gxv, y: gyv };
      render();
    }
    function end() { dragging = false; }
    circle.addEventListener('mousedown', start);
    circle.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mouseup', end);
    window.addEventListener('touchend', end);
  });

  var presets = {
    positive: [ { x: -2, y: -1 }, { x: 1, y: 5 } ],
    negative: [ { x: -3, y: 7 }, { x: 3, y: -5 } ],
    zero: [ { x: -5, y: 4 }, { x: 5, y: 4 } ],
    undefined: [ { x: 4, y: -4 }, { x: 4, y: 6 } ],
    proportional: [ { x: -3, y: -6 }, { x: 3, y: 6 } ]
  };

  var presetButtons = document.querySelectorAll('[data-preset]');
  presetButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-preset');
      if (!presets[key]) return;
      presetButtons.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      points[0] = { x: presets[key][0].x, y: presets[key][0].y };
      points[1] = { x: presets[key][1].x, y: presets[key][1].y };
      render();
    });
  });

  render();

  // ================================================================
  // LAB 2: Slope-Intercept & Parallel/Perpendicular Explorer
  // ================================================================
  var expSvg = document.getElementById('lin-explorer-plane');
  var expPlane = buildCoordinateGrid(expSvg, SIZE, RANGE);
  var expOverlay = el('g', {});
  expSvg.appendChild(expOverlay);

  var mSlider = document.getElementById('exp-m-slider');
  var bSlider = document.getElementById('exp-b-slider');
  var mValEl = document.getElementById('exp-m-val');
  var bValEl = document.getElementById('exp-b-val');
  var eqPrimaryEl = document.getElementById('exp-eq-primary');
  var eqCompEl = document.getElementById('exp-eq-comp');
  var slopeRelEl = document.getElementById('exp-slope-rel');
  var expInsightEl = document.getElementById('exp-insight');
  var compMode = 'none';

  function renderExplorer() {
    var m = parseFloat(mSlider.value);
    var b = parseFloat(bSlider.value);
    mValEl.textContent = fmt(m);
    bValEl.textContent = fmt(b);
    expOverlay.innerHTML = '';

    // Primary line
    expOverlay.appendChild(el('line', {
      class: 'lin-segment',
      x1: expPlane.sx(-RANGE),
      y1: expPlane.sy(m * (-RANGE) + b),
      x2: expPlane.sx(RANGE),
      y2: expPlane.sy(m * RANGE + b)
    }));

    // Unit step triangle from (0, b) to (1, b + m)
    var stepRunX = expPlane.sx(2);
    var stepBaseY = expPlane.sy(b);
    var stepTopY = expPlane.sy(b + 2 * m);
    expOverlay.appendChild(el('line', {
      class: 'run-step',
      x1: expPlane.sx(0), y1: stepBaseY,
      x2: stepRunX, y2: stepBaseY
    }));
    expOverlay.appendChild(el('line', {
      class: 'rise-step',
      x1: stepRunX, y1: stepBaseY,
      x2: stepRunX, y2: stepTopY
    }));

    // Y-intercept dot on primary line
    expOverlay.appendChild(el('circle', {
      class: 'y-intercept-dot',
      r: 6.5,
      cx: expPlane.sx(0),
      cy: expPlane.sy(b)
    }));
    drawBadge(expOverlay, expPlane.sx(0) - 38, expPlane.sy(b) - 14, '(0, ' + fmt(b) + ')', 'step-badge-b');

    eqPrimaryEl.textContent = formatEquation(m, b);

    if (compMode === 'none') {
      eqCompEl.textContent = 'None';
      slopeRelEl.textContent = 'm = ' + fmt(m) + ', b = ' + fmt(b);
      expInsightEl.textContent = 'Adjust m to tilt the line; adjust b to slide the line vertically along the y-axis.';
    } else if (compMode === 'parallel') {
      var b2 = b >= 0 ? b - 4 : b + 4;
      expOverlay.appendChild(el('line', {
        class: 'comp-segment',
        x1: expPlane.sx(-RANGE),
        y1: expPlane.sy(m * (-RANGE) + b2),
        x2: expPlane.sx(RANGE),
        y2: expPlane.sy(m * RANGE + b2)
      }));
      eqCompEl.textContent = formatEquation(m, b2);
      slopeRelEl.textContent = 'm₁ = m₂ = ' + fmt(m);
      expInsightEl.textContent = 'Parallel lines have the exact same slope (m₁ = m₂ = ' + fmt(m) + ') and different y-intercepts, so they never intersect.';
    } else if (compMode === 'perpendicular') {
      if (Math.abs(m) < 1e-9) {
        // Perpendicular to horizontal y = b is vertical line x = 0
        expOverlay.appendChild(el('line', {
          class: 'comp-segment',
          x1: expPlane.sx(0), y1: 0,
          x2: expPlane.sx(0), y2: SIZE
        }));
        drawBadge(expOverlay, expPlane.sx(0) + 34, expPlane.sy(b) - 14, '90° ⊥', 'step-badge-rise');
        eqCompEl.textContent = 'x = 0';
        slopeRelEl.textContent = 'm₁ = 0, m₂ = undefined';
        expInsightEl.textContent = 'A horizontal line (m = 0) and a vertical line (undefined slope) meet at a 90° right angle.';
      } else {
        var m2 = -1 / m;
        expOverlay.appendChild(el('line', {
          class: 'comp-segment',
          x1: expPlane.sx(-RANGE),
          y1: expPlane.sy(m2 * (-RANGE) + b),
          x2: expPlane.sx(RANGE),
          y2: expPlane.sy(m2 * RANGE + b)
        }));
        drawBadge(expOverlay, expPlane.sx(0) + 34, expPlane.sy(b) - 14, '90° ⊥', 'step-badge-rise');
        eqCompEl.textContent = formatEquation(m2, b);
        slopeRelEl.textContent = 'm₁·m₂ = (' + fmt(m) + ')(' + fmt(m2) + ') = -1';
        expInsightEl.textContent = 'Perpendicular lines have negative reciprocal slopes: m₂ = -1 / m₁ = ' + fmt(m2) + ', forming a 90° angle at (0, ' + fmt(b) + ').';
      }
    }
  }

  mSlider.addEventListener('input', renderExplorer);
  bSlider.addEventListener('input', renderExplorer);

  var compButtons = document.querySelectorAll('[data-comp]');
  compButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      compMode = btn.getAttribute('data-comp');
      compButtons.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      renderExplorer();
    });
  });

  renderExplorer();

  // ================================================================
  // LAB 3: Real-World Rate of Change (y = mx + b in Action)
  // ================================================================
  var scenarios = {
    fill: {
      m: 15, b: 40, xUnit: 'min', yUnit: 'L', yLabel: 'Liters',
      maxY: 150,
      desc: 'At x = 0 min, the water tank starts with 40 L (y-intercept b). Every 1 minute, +15 L is added (slope m = +15 L/min).'
    },
    drain: {
      m: -12, b: 120, xUnit: 'min', yUnit: 'L', yLabel: 'Liters',
      maxY: 150,
      desc: 'At x = 0 min, the tank starts full at 120 L (y-intercept b). Every 1 minute, 12 L drains out (negative slope m = -12 L/min).'
    },
    trip: {
      m: 55, b: 25, xUnit: 'hr', yUnit: 'mi', yLabel: 'Miles',
      maxY: 400,
      desc: 'At x = 0 hr, the car starts 25 miles from home (y-intercept b). Every 1 hour, distance increases by 55 miles (slope m = +55 mi/hr).'
    },
    battery: {
      m: 8, b: 20, xUnit: 'min', yUnit: '%', yLabel: 'Battery %',
      maxY: 100,
      desc: 'At x = 0 min, the phone battery is at 20% (y-intercept b). Every 1 minute on fast-charge adds +8% (slope m = +8 %/min).'
    }
  };

  var activeScenarioKey = 'fill';
  var rwSvg = document.getElementById('lin-rw-plane');
  var rwXSlider = document.getElementById('rw-x-slider');
  var rwXLabel = document.getElementById('rw-x-label');
  var rwPointReadout = document.getElementById('rw-point-readout');
  var rwBCard = document.getElementById('rw-b-card');
  var rwMCard = document.getElementById('rw-m-card');
  var rwEqCard = document.getElementById('rw-eq-card');
  var rwThX = document.getElementById('rw-th-x');
  var rwThY = document.getElementById('rw-th-y');
  var rwTableBody = document.getElementById('rw-table-body');
  var rwMeaning = document.getElementById('rw-meaning');

  function renderRealWorld() {
    var sc = scenarios[activeScenarioKey];
    var xVal = parseInt(rwXSlider.value, 10);
    var yVal = sc.m * xVal + sc.b;

    rwXLabel.textContent = 'Input (' + 'x = ' + xVal + ' ' + sc.xUnit + ')';
    rwPointReadout.textContent = '(' + xVal + ', ' + yVal + ' ' + sc.yUnit + ')';
    rwBCard.textContent = sc.b + ' ' + sc.yUnit;
    rwMCard.textContent = fmtSigned(sc.m) + ' ' + sc.yUnit + '/' + sc.xUnit;
    rwEqCard.textContent = formatEquation(sc.m, sc.b);
    rwThX.textContent = 'x (' + sc.xUnit + ')';
    rwThY.textContent = 'y (' + sc.yLabel + ')';
    rwMeaning.textContent = sc.desc;

    // Populate Table of Values
    rwTableBody.innerHTML = '';
    for (var xi = 0; xi <= 6; xi++) {
      var yi = sc.m * xi + sc.b;
      var tr = document.createElement('tr');
      if (xi === xVal) tr.className = 'active-row';
      if (xi === 0) tr.classList.add('intercept-row');
      var deltaCell = xi === 0
        ? '<span class="lin-delta-pill">Start (b = ' + sc.b + ')</span>'
        : '<span class="lin-delta-pill">Δy = ' + fmtSigned(sc.m) + '</span>';
      tr.innerHTML = '<td>' + xi + '</td><td>' + yi + ' ' + sc.yUnit + '</td><td>' + deltaCell + '</td>';
      rwTableBody.appendChild(tr);
    }

    // Draw First-Quadrant Graph in #lin-rw-plane (400 x 300)
    rwSvg.innerHTML = '';
    var padL = 46, padR = 24, padT = 22, padB = 34;
    var plotW = 400 - padL - padR;
    var plotH = 300 - padT - padB;
    function rx(x) { return padL + (x / 6) * plotW; }
    function ry(y) { return padT + plotH - (y / sc.maxY) * plotH; }

    // Horizontal grid lines
    for (var g = 0; g <= 5; g++) {
      var yTickVal = Math.round((sc.maxY / 5) * g);
      var yPos = ry(yTickVal);
      rwSvg.appendChild(el('line', { class: 'grid-line', x1: padL, y1: yPos, x2: padL + plotW, y2: yPos }));
      var yTxt = el('text', { class: 'axis-tick-text', x: padL - 6, y: yPos + 3, 'text-anchor': 'end' });
      yTxt.textContent = String(yTickVal);
      rwSvg.appendChild(yTxt);
    }

    // Vertical grid lines for x = 0..6
    for (var xg = 0; xg <= 6; xg++) {
      var xPos = rx(xg);
      rwSvg.appendChild(el('line', { class: 'grid-line', x1: xPos, y1: padT, x2: xPos, y2: padT + plotH }));
      var xTxt = el('text', { class: 'axis-tick-text', x: xPos, y: padT + plotH + 15, 'text-anchor': 'middle' });
      xTxt.textContent = String(xg);
      rwSvg.appendChild(xTxt);
    }

    // Axes
    rwSvg.appendChild(el('line', { class: 'axis-line', x1: padL, y1: padT, x2: padL, y2: padT + plotH }));
    rwSvg.appendChild(el('line', { class: 'axis-line', x1: padL, y1: padT + plotH, x2: padL + plotW, y2: padT + plotH }));

    // Model line from x=0 to x=6
    rwSvg.appendChild(el('line', {
      class: 'lin-segment',
      x1: rx(0), y1: ry(sc.b),
      x2: rx(6), y2: ry(sc.m * 6 + sc.b)
    }));

    // All integer points along the line
    for (var xp = 0; xp <= 6; xp++) {
      var yp = sc.m * xp + sc.b;
      rwSvg.appendChild(el('circle', {
        r: xp === 0 ? 6 : 4,
        cx: rx(xp),
        cy: ry(yp),
        fill: xp === 0 ? '#10b981' : '#6366f1'
      }));
    }

    // Highlight active point (xVal, yVal)
    rwSvg.appendChild(el('circle', {
      class: 'lin-point',
      r: 8,
      cx: rx(xVal),
      cy: ry(yVal)
    }));
    drawBadge(rwSvg, rx(xVal), ry(yVal) - 18, '(' + xVal + ', ' + yVal + ' ' + sc.yUnit + ')');
  }

  rwXSlider.addEventListener('input', renderRealWorld);
  var scenarioBtns = document.querySelectorAll('[data-scenario]');
  scenarioBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeScenarioKey = btn.getAttribute('data-scenario');
      scenarioBtns.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      renderRealWorld();
    });
  });

  renderRealWorld();

  // ================================================================
  // Interactive Check
  // ================================================================
  var questions = [
    { q: 'What is the slope of the line through (0, 1) and (2, 5)?', answer: 2, choices: [2, 4, 0.5, -2], feedback: 'Slope = (5 - 1) / (2 - 0) = 4 / 2 = 2.' },
    { q: 'What is the slope of the line through (1, 6) and (4, 0)?', answer: -2, choices: [2, -2, -3, 3], feedback: 'Slope = (0 - 6) / (4 - 1) = -6 / 3 = -2.' },
    { q: 'What is the y-intercept of y = 4x - 7?', answer: -7, choices: [4, -7, 7, -4], feedback: 'In y = mx + b, b is the y-intercept, which is -7 here.' },
    { q: 'A line passes through (0, 3) and (2, 3). What is its slope?', answer: 0, choices: [0, 1, 3, 'undefined'], feedback: 'The y-values do not change, so rise = 0, and slope = 0 / run = 0.' },
    { q: 'What is the slope of the line through (2, 2) and (2, 9)?', answer: 'undefined', choices: [0, 1, 7, 'undefined'], feedback: 'The x-values are the same, so run = 0, making the slope undefined (a vertical line).' },
    { q: 'Which slope is perpendicular to a line with slope m = 2/3?', answer: '-3/2', choices: ['2/3', '-2/3', '3/2', '-3/2'], feedback: 'Perpendicular lines have negative reciprocal slopes: flip 2/3 and change the sign to get -3/2.' },
    { q: 'A water tank starts with 50 L and fills at 10 L per minute. What is its equation?', answer: 'y = 10x + 50', choices: ['y = 10x + 50', 'y = 50x + 10', 'y = -10x + 50', 'y = 60x'], feedback: 'The rate of change m is 10 L/min and the starting volume b at x = 0 is 50 L, giving y = 10x + 50.' }
  ];

  var questionEl = document.getElementById('lin-question');
  var options = document.getElementById('lin-options');
  var feedback = document.getElementById('lin-feedback');
  var score = document.getElementById('lin-score');
  var next = document.getElementById('lin-next');
  var qIndex = 0;
  var correct = 0;
  var attempted = 0;
  var locked = false;

  function renderQuestion() {
    var item = questions[qIndex % questions.length];
    locked = false;
    questionEl.textContent = item.q;
    options.innerHTML = '';
    feedback.textContent = 'Compute rise over run or inspect y = mx + b.';
    item.choices.forEach(function (choice) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'lin-choice';
      button.textContent = choice;
      button.addEventListener('click', function () {
        if (locked) return;
        locked = true;
        attempted += 1;
        if (choice === item.answer) {
          correct += 1;
          button.classList.add('correct');
          feedback.textContent = 'Correct. ' + item.feedback;
        } else {
          button.classList.add('wrong');
          Array.prototype.forEach.call(options.children, function (option) {
            if (String(option.textContent) === String(item.answer)) option.classList.add('correct');
          });
          feedback.textContent = 'Not quite. ' + item.feedback;
        }
        score.textContent = correct + '/' + attempted;
      });
      options.appendChild(button);
    });
    score.textContent = correct + '/' + attempted;
  }

  next.addEventListener('click', function () {
    qIndex += 1;
    renderQuestion();
  });
  renderQuestion();

  document.querySelectorAll('.lin-practice-item').forEach(function (item) {
    var input = item.querySelector('input');
    var button = item.querySelector('.lin-check');
    var feedbackNode = item.querySelector('.lin-mini-feedback');
    button.addEventListener('click', function () {
      var expected = Number(item.getAttribute('data-answer'));
      var actual = Number(input.value);
      feedbackNode.className = 'lin-mini-feedback';
      if (input.value.trim() !== '' && Math.abs(actual - expected) < 1e-6) {
        feedbackNode.textContent = 'Correct';
        feedbackNode.classList.add('ok');
      } else {
        feedbackNode.textContent = 'Try again';
        feedbackNode.classList.add('no');
      }
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') button.click();
    });
  });
})();
