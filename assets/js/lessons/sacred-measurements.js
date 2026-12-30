(function () {
  'use strict';

  /* ══ 1. Cubit state + synced converter ═══════════════════════════ */
  var CUBITS = { common: 44.5, royal: 52.4 };
  var state = {
    system: 'common',
    unit: 'imperial',
    mineCm: 45,
    stadionM: 185,
    waterCubits: 15,
    roofMode: 'flat',
    seaMode: 'inner',
    seaWallHb: 1.0,
    gemScript: 'hebrew',
    gemSofitHigh: false,
    scene: 'tent'
  };

  function cubitCm() {
    return state.system === 'mine' ? state.mineCm : CUBITS[state.system];
  }

  function handbreadthsPerCubit() {
    return state.system === 'royal' ? 7 : 6;
  }

  function fmt(c) {
    var cm = c * cubitCm();
    if (state.unit === 'metric') {
      if (cm < 100) return (cm < 10 ? cm.toFixed(1) : Math.round(cm)) + ' cm';
      var m = cm / 100;
      if (m >= 1000) return (m / 1000).toFixed(2) + ' km';
      return (m < 100 ? m.toFixed(1) : Math.round(m)) + ' m';
    }
    var inches = cm / 2.54;
    if (inches < 12) return inches.toFixed(1) + ' in';
    var ft = inches / 12;
    if (ft >= 5280) return (ft / 5280).toFixed(2) + ' mi';
    if (ft < 20) {
      var f = Math.floor(ft);
      var i = Math.round((ft - f) * 12);
      if (i === 12) { f++; i = 0; }
      return f + ' ft' + (i ? ' ' + i + ' in' : '');
    }
    return (ft < 100 ? ft.toFixed(1) : Math.round(ft)) + ' ft';
  }

  function fmtWeightKg(kg) {
    if (state.unit === 'metric') {
      if (kg >= 1000) return (kg / 1000).toFixed(2) + ' metric tons (' + Math.round(kg).toLocaleString() + ' kg)';
      return Math.round(kg).toLocaleString() + ' kg';
    }
    var lb = kg * 2.20462;
    if (lb >= 2000) return (lb / 2000).toFixed(2) + ' tons (' + Math.round(lb).toLocaleString() + ' lb)';
    return Math.round(lb).toLocaleString() + ' lb';
  }

  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function updateLadder() {
    var hb = handbreadthsPerCubit();
    var fingers = hb * 4;
    document.querySelectorAll('.sm-rung[data-part]').forEach(function (rung) {
      var part = rung.getAttribute('data-part');
      var factor = 1;
      var ratioTxt = '1 cubit';
      if (part === 'finger') { factor = 1 / fingers; ratioTxt = '1/' + fingers + ' cubit'; }
      else if (part === 'handbreadth') { factor = 1 / hb; ratioTxt = '1/' + hb + ' cubit'; }
      else if (part === 'span') { factor = 0.5; ratioTxt = '½ cubit'; }
      else if (part === 'cubit') { factor = 1; ratioTxt = hb + ' handbreadths'; }
      else if (part === 'reed') { factor = 6; ratioTxt = '6 cubits'; }
      var val = rung.querySelector('.cvx');
      if (val) val.textContent = '≈ ' + fmt(factor);
      var ratio = rung.querySelector('.ratio');
      if (ratio) ratio.textContent = ratioTxt;
    });
  }

  function drawRulerSvg() {
    var svg = document.getElementById('cubitRulerSvg');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var maxCm = Math.max(70, Math.ceil((state.mineCm + 4) / 10) * 10);
    var W = 760, padL = 135, padR = 26, barW = W - padL - padR;
    var toX = function (cm) { return padL + (cm / maxCm) * barW; };

    var rows = [
      { label: 'Common (6 palms)', cm: CUBITS.common, palms: 6, fill: '#b9934c', key: 'common' },
      { label: 'Royal (7 palms)', cm: CUBITS.royal, palms: 7, fill: '#6c8d55', key: 'royal' },
      { label: 'My cubit', cm: state.mineCm, palms: 6, fill: '#4e8398', key: 'mine' }
    ];

    // Grid lines every 10 cm
    for (var g = 0; g <= maxCm; g += 10) {
      var gx = toX(g);
      svgEl('line', { x1: gx, y1: 18, x2: gx, y2: 142, stroke: '#e2d7bd', 'stroke-width': 1 }, svg);
      var gt = svgEl('text', { x: gx, y: 158, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b5a3a', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
      gt.textContent = g + ' cm';
    }

    rows.forEach(function (r, idx) {
      var y = 26 + idx * 40;
      var active = state.system === r.key;
      var lbl = svgEl('text', {
        x: padL - 10, y: y + 17, 'text-anchor': 'end', 'font-size': 12.5,
        'font-weight': active ? '800' : '600', fill: active ? '#3a2a12' : '#5e4b2c',
        'font-family': 'Inter, system-ui, sans-serif'
      }, svg);
      lbl.textContent = r.label;

      var w = (r.cm / maxCm) * barW;
      svgEl('rect', {
        x: padL, y: y, width: w, height: 24, rx: 5,
        fill: r.fill, opacity: active ? '1' : '0.68',
        stroke: active ? '#2f210c' : '#6c5837', 'stroke-width': active ? 2 : 1
      }, svg);

      // Palm tick divisions
      for (var p = 1; p < r.palms; p++) {
        var px = padL + (p / r.palms) * w;
        svgEl('line', { x1: px, y1: y, x2: px, y2: y + 24, stroke: '#fff', 'stroke-opacity': '0.6', 'stroke-width': 1.2 }, svg);
      }

      var vt = svgEl('text', {
        x: padL + w + 6, y: y + 16, 'font-size': 11.5, 'font-weight': '700',
        fill: '#3a2a12', 'font-family': 'Inter, system-ui, sans-serif'
      }, svg);
      var txt = state.unit === 'metric' ? r.cm.toFixed(1) + ' cm' : (r.cm / 2.54).toFixed(1) + ' in';
      if (padL + w + 55 > W) {
        vt.setAttribute('x', padL + w - 8);
        vt.setAttribute('text-anchor', 'end');
        vt.setAttribute('fill', '#fff');
      }
      vt.textContent = txt;
    });

    var meta = document.getElementById('cubitRulerMeta');
    if (meta) {
      var diffPct = ((CUBITS.royal - CUBITS.common) / CUBITS.common) * 100;
      var myDiff = ((state.mineCm - CUBITS.common) / CUBITS.common) * 100;
      meta.innerHTML =
        '<div><strong>Royal vs. Common:</strong> +' + diffPct.toFixed(1) + '% longer</div>' +
        '<div><strong>Over 300 cubits (Ark):</strong> ' + (state.unit === 'metric'
          ? ((CUBITS.royal - CUBITS.common) * 3).toFixed(1) + ' m gap'
          : (((CUBITS.royal - CUBITS.common) * 300) / 30.48).toFixed(0) + ' ft gap') + '</div>' +
        '<div><strong>Your arm vs. Common:</strong> ' + (myDiff >= 0 ? '+' : '') + myDiff.toFixed(1) + '%</div>';
    }
  }

  function noahFigures() {
    var m = cubitCm() / 100;
    var deck = 3 * 300 * 50 * m * m;
    var vol = 300 * 50 * 30 * m * m * m;
    var imperial = state.unit === 'imperial';
    document.getElementById('noahDeck').textContent = imperial
      ? Math.round(deck * 10.7639).toLocaleString() + ' ft²'
      : Math.round(deck).toLocaleString() + ' m²';
    document.getElementById('noahVol').textContent = imperial
      ? (vol * 35.3147 / 1e6).toFixed(2) + ' million ft³'
      : Math.round(vol).toLocaleString() + ' m³';
    document.getElementById('noahField').textContent = (deck * 10.7639 / (360 * 160)).toFixed(1);
    drawNoahHydro();
    drawArkComparisonBars();
  }

  function drawNoahHydro() {
    var svg = document.getElementById('noahHydroSvg');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var d = state.waterCubits; // 0 to 30
    var W = 520, H = 225;
    // Left: Noah's Ark cross section (50 W x 30 H)
    var s = 2.9; // px per cubit
    var nx = 52, ny = 104;
    var nw = 50 * s, nh = 30 * s;

    // Sky/ground backdrop
    svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: '#f9f5ea' }, svg);

    // Water band across Noah section
    var waterH = d * s;
    if (d > 0) {
      svgEl('rect', { x: 20, y: ny + nh - waterH, width: 235, height: waterH + 14, fill: '#8cc2d4', opacity: '0.62' }, svg);
      svgEl('line', { x1: 20, y1: ny + nh - waterH, x2: 255, y2: ny + nh - waterH, stroke: '#2c6f85', 'stroke-width': 2.5 }, svg);
    }

    // Noah hull (50 x 30)
    svgEl('rect', { x: nx, y: ny, width: nw, height: nh, fill: '#d6b479', stroke: '#4a3418', 'stroke-width': 2.2 }, svg);
    // 3 decks
    [10, 20].forEach(function (dy) {
      svgEl('line', { x1: nx, y1: ny + nh - dy * s, x2: nx + nw, y2: ny + nh - dy * s, stroke: '#6c4d20', 'stroke-width': 1.5, 'stroke-dasharray': '5 3' }, svg);
    });
    // 1-cubit window strip
    svgEl('rect', { x: nx + 1, y: ny + 1, width: nw - 2, height: Math.max(3, s), fill: '#fff3ba', stroke: '#7a5a1f', 'stroke-width': 0.8 }, svg);

    var nTitle = svgEl('text', { x: nx + nw / 2, y: 30, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': '800', fill: '#3f2e15', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    nTitle.textContent = "Noah's Ark (50 × 30 end view)";
    var nSub = svgEl('text', { x: nx + nw / 2, y: ny + nh + 24, 'text-anchor': 'middle', 'font-size': 11, fill: '#5b4728', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    nSub.textContent = '3 decks · window 1 cubit from roof';

    // Waterline readout pill above the stroke
    var wlY = Math.max(ny + 12, ny + nh - waterH - 8);
    var wlX = nx + nw + 10;
    svgEl('rect', { x: wlX - 4, y: wlY - 11, width: 62, height: 16, rx: 4, fill: '#fffdf6', stroke: '#8cc2d4', 'stroke-width': 1 }, svg);
    var wlLbl = svgEl('text', { x: wlX, y: wlY + 1, 'font-size': 11, 'font-weight': '700', fill: '#1c566b', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    wlLbl.textContent = d + ' cubits';

    // Right: Gilgamesh's cube (120 x 120) scaled down cleanly with explicit scale label
    var gs = 1.05;
    var gw = 120 * gs, gh = 120 * gs;
    var gx = 328, gy = 65;
    // Water proportional to Gilgamesh draft
    var gWater = Math.min(gh, d * gs);
    svgEl('rect', { x: 292, y: gy + gh - gWater, width: 198, height: gWater + 14, fill: '#8cc2d4', opacity: '0.45' }, svg);
    // Slightly tilted cube to visualize instability!
    var tiltGroup = svgEl('g', { transform: 'rotate(11 ' + (gx + gw / 2) + ' ' + (gy + gh / 2) + ')' }, svg);
    svgEl('rect', { x: gx, y: gy, width: gw, height: gh, fill: '#b8c0c7', opacity: '0.78', stroke: '#3a4249', 'stroke-width': 2 }, tiltGroup);
    for (var i = 1; i <= 6; i++) {
      svgEl('line', { x1: gx, y1: gy + i * (gh / 7), x2: gx + gw, y2: gy + i * (gh / 7), stroke: '#4d5760', 'stroke-width': 0.9, 'stroke-dasharray': '3 3' }, tiltGroup);
    }
    var gTitle = svgEl('text', { x: gx + gw / 2, y: 30, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': '800', fill: '#353e45', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    gTitle.textContent = 'Gilgamesh Cube (120 × 120)';
    var gSub = svgEl('text', { x: gx + gw / 2, y: gy + gh + 24, 'text-anchor': 'middle', 'font-size': 11, fill: '#4e5860', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    gSub.textContent = 'Tends to roll · drawn at smaller scale';

    // Readouts
    var m = cubitCm() / 100;
    var dispM3 = 300 * 50 * d * m * m * m;
    var massKg = dispM3 * 1025; // seawater density ~1,025 kg/m³
    var freeboard = 30 - d;
    var draftEl = document.getElementById('hydroDraft');
    var dispEl = document.getElementById('hydroDisp');
    var freeEl = document.getElementById('hydroFree');
    var valEl = document.getElementById('hydroVal');
    if (draftEl) draftEl.textContent = fmt(d);
    if (dispEl) dispEl.textContent = state.unit === 'metric'
      ? Math.round(massKg / 1000).toLocaleString() + ' t'
      : Math.round((massKg * 2.20462) / 2000).toLocaleString() + ' tons';
    if (freeEl) freeEl.textContent = fmt(freeboard) + (d === 15 ? ' (half!)' : '');
    if (valEl) valEl.textContent = d + ' cubits';
  }

  function drawArkComparisonBars() {
    var box = document.getElementById('arkScaleBars');
    if (!box) return;
    var arkM = (300 * cubitCm()) / 100;
    var items = [
      { label: "Noah's Ark (300 cubits)", m: arkM, cls: '' },
      { label: 'American football field', m: 109.7, cls: 'green' },
      { label: 'Olympic swimming pool', m: 50, cls: 'alt' },
      { label: 'Tabernacle tent (30 cubits)', m: (30 * cubitCm()) / 100, cls: 'bronze' },
      { label: 'City transit bus', m: 12.2, cls: 'silver' }
    ];
    var maxM = Math.max.apply(null, items.map(function (it) { return it.m; }));
    box.innerHTML = '';
    items.forEach(function (it) {
      var valTxt = state.unit === 'metric' ? it.m.toFixed(1) + ' m' : Math.round(it.m * 3.28084) + ' ft';
      var row = document.createElement('div');
      row.className = 'sm-bar-row';
      row.innerHTML = '<span>' + it.label + '</span>' +
        '<div class="sm-bar-track"><div class="sm-bar-fill ' + it.cls + '" style="width:' + Math.max(2, (it.m / maxM) * 100).toFixed(1) + '%"></div></div>' +
        '<span class="sm-bar-val">' + valTxt + '</span>';
      box.appendChild(row);
    });
  }

  function drawCurtainSvg() {
    var svg = document.getElementById('curtainSvg');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var mode = state.roofMode;
    var s = 16; // px per cubit
    var cx = 290, groundY = 205;
    var halfW = 5 * s, wallH = 10 * s;

    // Ground line
    svgEl('line', { x1: 60, y1: groundY, x2: 520, y2: groundY, stroke: '#5a4426', 'stroke-width': 2.5 }, svg);
    var gLbl = svgEl('text', { x: 70, y: groundY + 18, 'font-size': 11, fill: '#5a4426', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    gLbl.textContent = 'Ground level (0 cubits)';

    // Boards: 10 cubits tall, 10 cubits wide
    svgEl('rect', { x: cx - halfW, y: groundY - wallH, width: 10, height: wallH, fill: '#b88c46', stroke: '#4a3418', 'stroke-width': 1.5 }, svg);
    svgEl('rect', { x: cx + halfW - 10, y: groundY - wallH, width: 10, height: wallH, fill: '#b88c46', stroke: '#4a3418', 'stroke-width': 1.5 }, svg);

    if (mode === 'flat') {
      // 28-cubit linen: 10 across roof + 9 down each side -> stops 1 cubit short!
      var linenPts = [
        [cx - halfW - 4, groundY - s],
        [cx - halfW - 4, groundY - wallH - 4],
        [cx + halfW + 4, groundY - wallH - 4],
        [cx + halfW + 4, groundY - s]
      ].map(function (p) { return p.join(','); }).join(' ');
      svgEl('polyline', { points: linenPts, fill: 'none', stroke: '#c9a13b', 'stroke-width': 4.5, 'stroke-linejoin': 'round' }, svg);

      // 30-cubit goat hair: 10 across roof + 10 down each side -> touches ground!
      var goatPts = [
        [cx - halfW - 11, groundY],
        [cx - halfW - 11, groundY - wallH - 11],
        [cx + halfW + 11, groundY - wallH - 11],
        [cx + halfW + 11, groundY]
      ].map(function (p) { return p.join(','); }).join(' ');
      svgEl('polyline', { points: goatPts, fill: 'none', stroke: '#544636', 'stroke-width': 4.5, 'stroke-linejoin': 'round' }, svg);

      // Highlight 1-cubit exposed gap
      svgEl('rect', { x: cx + halfW + 1, y: groundY - s, width: 7, height: s, fill: '#b4553f', opacity: '0.45' }, svg);
      var gapTxt = svgEl('text', { x: cx + halfW + 18, y: groundY - 4, 'font-size': 11, 'font-weight': '700', fill: '#8e2f1d', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
      gapTxt.textContent = '1-cubit linen gap';

      var topLbl = svgEl('text', { x: cx, y: groundY - wallH - 19, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': '700', fill: '#3a2a12', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
      topLbl.textContent = '10 cubits across · 28 = 9 + 10 + 9 · 30 = 10 + 10 + 10';
    } else {
      // Pitched roof model (ridge 5 cubits above frame top -> slant edge = sqrt(5²+5²) ≈ 7.07 -> 14.14 across roof!)
      var peakY = groundY - wallH - 5 * s;
      svgEl('line', { x1: cx - halfW, y1: groundY - wallH, x2: cx, y2: peakY, stroke: '#8c7244', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svg);
      svgEl('line', { x1: cx, y1: peakY, x2: cx + halfW, y2: groundY - wallH, stroke: '#8c7244', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svg);

      // Slant takes 14.14 cubits, leaving 6.93 down each side for linen, 7.93 for goat hair!
      var linenDrop = 6.93 * s;
      var goatDrop = 7.93 * s;
      var lPts = [
        [cx - halfW - 4, groundY - wallH + linenDrop],
        [cx - halfW - 4, groundY - wallH - 3],
        [cx, peakY - 4],
        [cx + halfW + 4, groundY - wallH - 3],
        [cx + halfW + 4, groundY - wallH + linenDrop]
      ].map(function (p) { return p.join(','); }).join(' ');
      svgEl('polyline', { points: lPts, fill: 'none', stroke: '#c9a13b', 'stroke-width': 4.5, 'stroke-linejoin': 'round' }, svg);

      var gPts = [
        [cx - halfW - 11, groundY - wallH + goatDrop],
        [cx - halfW - 11, groundY - wallH - 9],
        [cx, peakY - 11],
        [cx + halfW + 11, groundY - wallH - 9],
        [cx + halfW + 11, groundY - wallH + goatDrop]
      ].map(function (p) { return p.join(','); }).join(' ');
      svgEl('polyline', { points: gPts, fill: 'none', stroke: '#544636', 'stroke-width': 4.5, 'stroke-linejoin': 'round' }, svg);

      var pLbl = svgEl('text', { x: cx, y: peakY - 18, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': '700', fill: '#3a2a12', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
      pLbl.textContent = 'Pitched ridge (~14.1 across) · linen drops ~6.9 · goat hair ~7.9';
    }

    // Center dimension label
    var cw = svgEl('text', { x: cx, y: groundY - 42, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': '700', fill: '#4a3418', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    cw.textContent = '10 cubits wide × 10 tall';
    var note = document.getElementById('curtainNote');
    if (note) {
      note.textContent = mode === 'flat'
        ? 'Flat-roof model: 28-cubit linen covers 10 across + 9 down each side (leaving the bottom 1 cubit of frame visible — Exodus 26:1–2). The 30-cubit goat-hair layer covers 10 + 10 + 10 all the way to the ground.'
        : 'Pitched-roof model (45° ridge, 5 cubits above frame): the slant uses ~14.14 cubits, so both curtains hang shorter down the sides (~6.9 and ~7.9 cubits), exposing more of the gold-overlaid boards. Same text — different geometric model.';
    }
  }

  function drawMetalWeights() {
    var box = document.getElementById('metalWeightBars');
    if (!box) return;
    // 1 shekel ≈ 11.4 g; 1 talent = 3,000 shekels ≈ 34.2 kg
    var goldKg = (29 * 3000 + 730) * 0.0114;
    var silverKg = (100 * 3000 + 1775) * 0.0114;
    var bronzeKg = (70 * 3000 + 2400) * 0.0114;
    var rows = [
      { label: 'Silver (100 talents, 1,775 shekels)', kg: silverKg, cls: 'silver' },
      { label: 'Bronze (70 talents, 2,400 shekels)', kg: bronzeKg, cls: 'bronze' },
      { label: 'Gold (29 talents, 730 shekels)', kg: goldKg, cls: 'gold' }
    ];
    var maxKg = silverKg;
    box.innerHTML = '';
    rows.forEach(function (r) {
      var div = document.createElement('div');
      div.className = 'sm-bar-row';
      div.innerHTML = '<span>' + r.label + '</span>' +
        '<div class="sm-bar-track"><div class="sm-bar-fill ' + r.cls + '" style="width:' + ((r.kg / maxKg) * 100).toFixed(1) + '%"></div></div>' +
        '<span class="sm-bar-val">' + fmtWeightKg(r.kg) + '</span>';
      box.appendChild(div);
    });
  }

  function drawBronzeSeaLab() {
    var svg = document.getElementById('seaPiSvg');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var wallHb = state.seaWallHb;
    var wallCubits = wallHb / handbreadthsPerCubit();
    var innerD = Math.max(4, 10 - 2 * wallCubits);
    var activeD = state.seaMode === 'outer' ? 10 : innerD;
    var circ = activeD * Math.PI;
    var diff = circ - 30;

    // Top-down ring diagram
    var cx = 135, cy = 115, rOuter = 80;
    var rInner = rOuter * (innerD / 10);
    svgEl('circle', { cx: cx, cy: cy, r: rOuter, fill: '#b4693a', stroke: '#4a2912', 'stroke-width': 2 }, svg);
    svgEl('circle', { cx: cx, cy: cy, r: rInner, fill: '#8ec2d4', stroke: '#2c5c70', 'stroke-width': 1.8 }, svg);

    // Measurement line (outer vs inner highlight)
    var measR = state.seaMode === 'outer' ? rOuter : rInner;
    svgEl('circle', { cx: cx, cy: cy, r: measR, fill: 'none', stroke: '#ffe07d', 'stroke-width': 3.5, 'stroke-dasharray': '7 4' }, svg);
    svgEl('line', { x1: cx - measR, y1: cy, x2: cx + measR, y2: cy, stroke: '#1d160c', 'stroke-width': 2.2 }, svg);
    var dt = svgEl('text', { x: cx, y: cy - 8, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': '800', fill: '#1d160c', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    dt.textContent = 'd = ' + activeD.toFixed(2) + ' c';

    // Label below
    var bt = svgEl('text', { x: cx, y: 215, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': '700', fill: '#4a3418', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    bt.textContent = state.seaMode === 'outer' ? 'Measuring outer brim' : 'Measuring inner rim';

    var out = document.getElementById('seaPiReadout');
    if (out) {
      out.innerHTML =
        '<div class="sm-pi-row"><span>Biblical diameter (1 Kgs 7:23)</span><strong>10.00 cubits</strong></div>' +
        '<div class="sm-pi-row"><span>Wall thickness (×2 walls)</span><strong>' + wallHb.toFixed(1) + ' hb (' + (2 * wallCubits).toFixed(2) + ' c)</strong></div>' +
        '<div class="sm-pi-row"><span>Active diameter</span><strong>' + activeD.toFixed(2) + ' cubits (' + fmt(activeD) + ')</strong></div>' +
        '<div class="sm-pi-row highlight"><span>Exact π × d</span><strong>' + circ.toFixed(2) + ' cubits</strong></div>' +
        '<div class="sm-pi-row"><span>vs. biblical “30 cubits”</span><strong>' + (diff >= 0 ? '+' : '') + diff.toFixed(2) + ' cubits (' + ((diff / 30) * 100).toFixed(1) + '%)</strong></div>';
    }
    var hbLbl = document.getElementById('seaWallVal');
    if (hbLbl) hbLbl.textContent = wallHb.toFixed(1) + ' handbreadths';
  }

  function updateNewJerusalem() {
    var km = 12000 * (state.stadionM / 1000);
    var mi = km * 0.621371;
    var kmEl = document.getElementById('njKm');
    var miEl = document.getElementById('njMi');
    if (kmEl) kmEl.textContent = Math.round(km).toLocaleString() + ' km';
    if (miEl) miEl.textContent = Math.round(mi).toLocaleString() + ' mi';

    var box = document.getElementById('njScaleBars');
    if (!box) return;
    var items = [
      { label: 'Earth diameter', km: 12742, cls: 'alt' },
      { label: 'United States (coast to coast)', km: 4313, cls: 'green' },
      { label: 'Mediterranean Sea length', km: 3860, cls: 'silver' },
      { label: 'New Jerusalem edge (12,000 stadia)', km: km, cls: 'gold' }
    ];
    var maxKm = 12742;
    box.innerHTML = '';
    items.forEach(function (it) {
      var valTxt = state.unit === 'metric'
        ? Math.round(it.km).toLocaleString() + ' km'
        : Math.round(it.km * 0.621371).toLocaleString() + ' mi';
      var row = document.createElement('div');
      row.className = 'sm-bar-row';
      row.innerHTML = '<span>' + it.label + '</span>' +
        '<div class="sm-bar-track"><div class="sm-bar-fill ' + it.cls + '" style="width:' + Math.max(2, (it.km / maxKm) * 100).toFixed(1) + '%"></div></div>' +
        '<span class="sm-bar-val">' + valTxt + '</span>';
      box.appendChild(row);
    });
  }

  function renderAll() {
    document.querySelectorAll('.cvx[data-c]').forEach(function (el) {
      el.textContent = '≈ ' + fmt(parseFloat(el.getAttribute('data-c')));
    });
    document.querySelectorAll('.cvx3[data-c]').forEach(function (el) {
      el.textContent = '≈ ' + el.getAttribute('data-c').split(',').map(function (n) { return fmt(parseFloat(n)); }).join(' × ');
    });
    updateLadder();
    drawRulerSvg();

    var cm = cubitCm();
    var hb = handbreadthsPerCubit();
    var readText = '1 cubit = ' + cm.toFixed(1) + ' cm = ' + (cm / 2.54).toFixed(1) + ' in  ·  1 handbreadth = ' +
      (cm / hb).toFixed(1) + ' cm (' + hb + ' handbreadths)';
    var mainRead = document.getElementById('convRead');
    if (mainRead) mainRead.textContent = readText;
    var sideRead = document.getElementById('sideConvRead');
    if (sideRead) sideRead.textContent = (state.system === 'mine' ? 'My cubit: ' : state.system === 'royal' ? 'Royal: ' : 'Common: ') +
      (state.unit === 'metric' ? cm.toFixed(1) + ' cm' : (cm / 2.54).toFixed(1) + ' in');

    // Sync both main and sidebar converter buttons
    document.querySelectorAll('[data-cubit]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-cubit') === state.system));
    });
    document.querySelectorAll('[data-unit]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-unit') === state.unit));
    });
    var mineBox = document.getElementById('mineBox');
    if (mineBox) mineBox.classList.toggle('on', state.system === 'mine');

    noahFigures();
    drawCurtainSvg();
    drawMetalWeights();
    drawBronzeSeaLab();
    updateNewJerusalem();
    drawScene(state.scene);
  }

  document.querySelectorAll('[data-cubit]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.system = b.getAttribute('data-cubit');
      renderAll();
    });
  });
  document.querySelectorAll('[data-unit]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.unit = b.getAttribute('data-unit');
      renderAll();
    });
  });
  var mineInput = document.getElementById('mineCm');
  if (mineInput) {
    mineInput.addEventListener('input', function (e) {
      var v = parseFloat(e.target.value);
      if (v >= 25 && v <= 70) { state.mineCm = v; renderAll(); }
    });
  }

  // Hydrostatics controls
  var hydroSlider = document.getElementById('hydroSlider');
  if (hydroSlider) {
    hydroSlider.addEventListener('input', function () {
      state.waterCubits = parseInt(hydroSlider.value, 10);
      drawNoahHydro();
    });
  }
  var hydroHalfBtn = document.getElementById('hydroHalfBtn');
  if (hydroHalfBtn) {
    hydroHalfBtn.addEventListener('click', function () {
      state.waterCubits = 15;
      if (hydroSlider) hydroSlider.value = '15';
      drawNoahHydro();
    });
  }

  // Curtain roof toggle
  document.querySelectorAll('[data-roof]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.roofMode = b.getAttribute('data-roof');
      document.querySelectorAll('[data-roof]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      drawCurtainSvg();
    });
  });

  // Bronze sea π controls
  document.querySelectorAll('[data-sea-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.seaMode = b.getAttribute('data-sea-mode');
      document.querySelectorAll('[data-sea-mode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      drawBronzeSeaLab();
    });
  });
  var seaWallSlider = document.getElementById('seaWallSlider');
  if (seaWallSlider) {
    seaWallSlider.addEventListener('input', function () {
      state.seaWallHb = parseFloat(seaWallSlider.value);
      drawBronzeSeaLab();
    });
  }

  // Stadion selector
  document.querySelectorAll('[data-stadion]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.stadionM = parseInt(b.getAttribute('data-stadion'), 10);
      document.querySelectorAll('[data-stadion]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      updateNewJerusalem();
    });
  });

  /* ══ 2. Upgraded To-scale 2D plan viewer (6 scenes) ═════════════════ */
  var COLORS = { tent: '#d9c28e', holy: '#e8d7a8', hoh: '#f2e1a4', gold: '#d4a62a', wood: '#8a5a2b', bronze: '#b4693a', outline: '#4a3418', court: '#efe8d3', water: '#9ec7d6', stone: '#cdbfa5', cher: '#c2952f', dash: '#7a5a1f', slate: '#bcc4ca' };

  var SCENES = {
    tent: {
      w: 30, h: 10, scaleBar: 5,
      title: 'Inside the Tabernacle tent (floor plan, entrance on the right/east)',
      note: 'The veil at the 10-cubit line splits a 10 × 10 Most Holy Place from a 20 × 10 Holy Place. Furniture is drawn at its stated size; the lampstand has no printed size so it is drawn dashed. Placement (table north, lampstand south) follows Exodus 26:35.',
      items: [
        { x: 0, y: 0, w: 10, h: 10, fill: 'hoh', label: 'Most Holy Place · 10 × 10', short: 'Most Holy · 10 × 10', desc: 'Most Holy Place 10 × 10 cubits (derived)', lx: 5, ly: 9.1, lsz: 0.55, big: true },
        { x: 10, y: 0, w: 20, h: 10, fill: 'holy', label: 'Holy Place · 20 × 10', short: 'Holy Place · 20 × 10', desc: 'Holy Place 20 × 10 cubits (derived)', lx: 20, ly: 9.1, lsz: 0.58, big: true },
        { x: 3.75, y: 4.25, w: 2.5, h: 1.5, fill: 'gold', label: 'Ark of the Covenant 2½ × 1½', short: 'Ark 2½×1½', desc: 'Ark of the Covenant 2½ × 1½ cubits' },
        { x: 11.5, y: 4.5, w: 1, h: 1, fill: 'gold', label: 'Altar of incense 1 × 1', short: 'Incense 1×1', desc: 'Altar of incense 1 × 1 cubit' },
        { x: 19, y: 1.8, w: 2, h: 1, fill: 'wood', label: 'Table of the Presence 2 × 1', short: 'Table 2×1', desc: 'Table of the Presence 2 × 1 cubits' },
        { x: 19.25, y: 6.4, w: 1.5, h: 1.5, fill: 'cher', dashed: true, label: 'Lampstand (size not given)', short: 'Lampstand ?', desc: 'Lampstand, size not stated; drawn as a dashed 1½-cubit square' },
        { x: 9.85, y: 0, w: 0.3, h: 10, fill: 'outline', label: 'Veil', desc: 'The veil', noLabel2: true }
      ]
    },
    court: {
      w: 100, h: 50, scaleBar: 20,
      title: 'The Tabernacle court (floor plan, gate on the right/east)',
      note: 'The fence has 60 pillars set 5 cubits apart (20 + 20 along the long sides, 10 + 10 at the ends). The tent sits in the west half; the altar is the first thing a worshipper meets. Exact placement of the basin is not stated (Ex 30:18).',
      items: [
        { x: 0, y: 0, w: 100, h: 50, fill: 'court', label: 'Court · 100 × 50', short: 'Court · 100 × 50', desc: 'Court 100 × 50 cubits', lx: 50, ly: 46.8, lsz: 3.1, big: true },
        { x: 12, y: 20, w: 30, h: 10, fill: 'holy', label: 'Tent · 30 × 10', short: 'Tent · 30×10', desc: 'Tent 30 × 10 cubits', lx: 31, ly: 26, lsz: 1.8 },
        { x: 12, y: 20, w: 10, h: 10, fill: 'hoh', label: 'Most Holy Place · 10 × 10', desc: 'Most Holy Place', noLabel: true },
        { x: 54, y: 22.5, w: 5, h: 5, fill: 'bronze', label: 'Altar of burnt offering 5 × 5', short: 'Altar 5×5', desc: 'Altar of burnt offering 5 × 5 cubits' },
        { x: 46.3, y: 23.8, w: 2.4, h: 2.4, fill: 'bronze', dashed: true, label: 'Basin (size not given)', short: 'Basin ?', desc: 'Bronze basin, size not stated; drawn dashed' },
        { x: 97, y: 15, w: 3, h: 20, fill: 'outline', label: 'Gate · 20 cubits wide', short: 'Gate (20 c)', desc: 'Gate, 20 cubits wide hanging', gate: true, noLabel2: true }
      ],
      pillars: { w: 100, h: 50, step: 5 }
    },
    temple: {
      w: 70, h: 20, scaleBar: 10,
      title: "Solomon's Temple (floor plan, porch on the right/east)",
      note: 'Everything doubles: the Most Holy Place is a 20-cube, the hall 40 × 20, the porch 10 × 20. Two 10-cubit cherubim, wings of 5 + 5, span the whole 20 cubits of the inner room. Side chambers (5–7 cubits wide) wrapped the outside.',
      items: [
        { x: 0, y: 0, w: 20, h: 20, fill: 'hoh', label: 'Most Holy Place · 20 × 20', short: 'Most Holy · 20×20', desc: 'Inner sanctuary 20 × 20 cubits', lx: 10, ly: 18.6, lsz: 1.1, big: true },
        { x: 20, y: 0, w: 40, h: 20, fill: 'holy', label: 'Holy Place · 40 × 20', short: 'Holy Place · 40 × 20', desc: 'Main hall 40 × 20 cubits', lx: 40, ly: 18.6, lsz: 1.2, big: true },
        { x: 60, y: 0, w: 10, h: 20, fill: 'stone', label: 'Porch · 10 × 20', short: 'Porch · 10×20', desc: 'Porch 10 deep × 20 wide cubits', lx: 65, ly: 18.6, lsz: 1.05 },
        { x: 0, y: 4.5, w: 10, h: 4, fill: 'cher', label: 'Cherub, wingspan 10 (5 + 5)', short: 'Cherub (10 c)', desc: 'Cherub wingspan 10 cubits (5 + 5)' },
        { x: 10, y: 4.5, w: 10, h: 4, fill: 'cher', label: 'Second cherub, wingspan 10', short: 'Cherub (10 c)', desc: 'Second cherub, wingspan 10 cubits' },
        { x: 8.75, y: 12.2, w: 2.5, h: 1.5, fill: 'gold', label: 'Ark of the Covenant 2½ × 1½', short: 'Ark', desc: 'The Ark under the cherubim' },
        { x: 19.8, y: 0, w: 0.4, h: 20, fill: 'outline', label: 'Door/veil', desc: 'Door and veil', noLabel: true }
      ]
    },
    ark_gil: {
      w: 300, h: 132, scaleBar: 50,
      title: "Top-down footprints: Noah's Ark vs. Gilgamesh's Cube",
      note: 'Same cubit scale: Noah’s 300 × 50 elongated barge sits beside the Babylonian 120 × 120 cube (Gilgamesh XI). Noah’s footprint is slightly larger (15,000 vs. 14,400 cubits²), yet far better suited to stay upright in moving water.',
      items: [
        { x: 0, y: 8, w: 300, h: 50, fill: 'water', label: "Noah's Ark · 300 × 50 (15,000 c²)", short: "Noah's Ark · 300 × 50", desc: "Noah's Ark footprint 300 × 50 cubits", lx: 150, ly: 37, lsz: 11, big: true },
        { x: 0, y: 70, w: 120, h: 60, fill: 'slate', label: 'Gilgamesh Cube · 120 × 120 (shown half height in 2D plan)', short: 'Gilgamesh · 120×120 (½ H)', desc: 'Schematic Gilgamesh footprint reference', lx: 60, ly: 103, lsz: 7, big: true },
        { x: 135, y: 70, w: 100, h: 50, fill: 'court', label: 'Tabernacle court · 100 × 50', short: 'Tabernacle court · 100×50', desc: 'Tabernacle court 100 × 50 cubits', lx: 185, ly: 99, lsz: 6.5 }
      ]
    },
    scroll: {
      w: 40, h: 24, scaleBar: 5,
      title: "Zechariah's Flying Scroll vs. Sanctuary Rooms (20 × 10)",
      note: 'In Zechariah 5:2, the flying scroll of covenant judgment measures exactly 20 × 10 cubits — the exact same footprint as the Tabernacle’s Holy Place (Ex 26) and Solomon’s Temple porch (1 Kgs 6:3)!',
      items: [
        { x: 0, y: 1, w: 20, h: 10, fill: 'hoh', label: "Zechariah's flying scroll · 20 × 10", short: 'Flying scroll · 20 × 10', desc: 'Zechariah flying scroll 20 × 10 cubits', lx: 10, ly: 6.8, lsz: 1.05, big: true },
        { x: 0, y: 13, w: 20, h: 10, fill: 'holy', label: 'Tabernacle Holy Place · 20 × 10', short: 'Tabernacle Holy Place · 20×10', desc: 'Tabernacle Holy Place 20 × 10 cubits', lx: 10, ly: 18.8, lsz: 0.95 },
        { x: 24, y: 1, w: 10, h: 20, fill: 'stone', label: "Solomon's porch · 10 × 20", short: "Solomon's porch", desc: 'Solomon porch 10 × 20 cubits', lx: 29, ly: 11.5, lsz: 0.9 }
      ]
    },
    compare: {
      w: 300, h: 116, scaleBar: 50,
      title: 'Everything at once, same scale',
      note: "At this scale the Ark of the Covenant is a speck, Noah's boat is three tabernacle courts long, and Solomon's whole temple fits comfortably inside the Tabernacle court's footprint.",
      items: [
        { x: 0, y: 0, w: 300, h: 50, fill: 'water', label: "Noah's Ark · 300 × 50", short: "Noah's Ark · 300 × 50", desc: "Noah's Ark footprint 300 × 50 cubits", lx: 150, ly: 29, lsz: 11, big: true },
        { x: 0, y: 62, w: 100, h: 50, fill: 'court', label: 'Tabernacle court · 100 × 50', short: 'Tabernacle court · 100×50', desc: 'Tabernacle court 100 × 50 cubits', lx: 50, ly: 91, lsz: 8, big: true },
        { x: 114, y: 62, w: 60, h: 20, fill: 'holy', label: "Solomon's house · 60 × 20", short: "Solomon's house", desc: "Solomon's temple house 60 × 20 cubits", lx: 144, ly: 75, lsz: 6.5, big: true },
        { x: 114, y: 92, w: 30, h: 10, fill: 'tent', label: 'Tent · 30 × 10', short: 'Tent', desc: 'Tabernacle tent 30 × 10 cubits', lx: 132, ly: 99, lsz: 4.5 },
        { x: 117.75, y: 96.25, w: 2.5, h: 1.5, fill: 'gold', label: 'Ark of the Covenant 2½ × 1½ (a speck at this scale)', desc: 'Ark of the Covenant 2½ × 1½ cubits', noLabel: true },
        { x: 188, y: 62, w: 20, h: 20, fill: 'hoh', label: 'Most Holy Place · 20', short: '20-cube', desc: 'Solomon’s inner sanctuary 20 × 20 × 20', lx: 198, ly: 74, lsz: 5.5 }
      ]
    }
  };

  function drawScene(key) {
    var s = SCENES[key];
    if (!s) return;
    var svg = document.getElementById('sceneSvg');
    if (!svg) return;
    while (svg.lastChild && svg.lastChild.nodeName !== 'title' && svg.lastChild.nodeName !== 'desc') {
      svg.removeChild(svg.lastChild);
    }
    var W = 900, M = 26, bottomExtra = 34;
    var ppc = (W - 2 * M) / s.w;
    var H = Math.round(s.h * ppc + M + bottomExtra);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    document.getElementById('sceneTitle').textContent = s.title;
    document.getElementById('sceneDesc').textContent = s.items.map(function (i) { return i.desc; }).join('; ') + '.';

    svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: '#fffdf6' }, svg);

    s.items.forEach(function (it) {
      var x = M + it.x * ppc, y = M + it.y * ppc, w = it.w * ppc, h = it.h * ppc;
      svgEl('rect', {
        x: x, y: y, width: w, height: h, fill: COLORS[it.fill], stroke: COLORS.outline,
        'stroke-width': it.big ? 2.4 : 1.5, 'stroke-dasharray': it.dashed ? '6 4' : '', rx: it.gate ? 0 : 2
      }, svg);
    });
    if (s.pillars) {
      var p = s.pillars;
      var dot = function (cx, cy) {
        svgEl('circle', { cx: M + cx * ppc, cy: M + cy * ppc, r: 3.4, fill: COLORS.outline }, svg);
      };
      for (var px = 0; px <= p.w; px += p.step) { dot(px, 0); dot(px, p.h); }
      for (var py2 = p.step; py2 < p.h; py2 += p.step) { dot(0, py2); dot(p.w, py2); }
    }
    s.items.forEach(function (it) {
      if (it.noLabel) return;
      var name = it.short || it.label, t;
      if (it.lx !== undefined) {
        t = svgEl('text', {
          x: M + it.lx * ppc, y: M + it.ly * ppc, 'text-anchor': 'middle',
          'font-size': Math.max(12, Math.min(20, it.lsz * ppc * 0.78)),
          'font-family': 'Inter, system-ui, sans-serif', 'font-weight': 700, fill: COLORS.outline
        }, svg);
        t.textContent = name;
      } else if (!it.noLabel2) {
        t = svgEl('text', {
          x: M + (it.x + it.w / 2) * ppc, y: M + it.y * ppc - 7, 'text-anchor': 'middle',
          'font-size': 13, 'font-family': 'Inter, system-ui, sans-serif', 'font-weight': 600, fill: COLORS.outline
        }, svg);
        t.textContent = name;
      }
    });

    // Scale bar on bottom left
    var barPx = s.scaleBar * ppc;
    var by = H - 14;
    svgEl('line', { x1: M, y1: by, x2: M + barPx, y2: by, stroke: COLORS.outline, 'stroke-width': 3 }, svg);
    svgEl('line', { x1: M, y1: by - 4, x2: M, y2: by + 4, stroke: COLORS.outline, 'stroke-width': 2 }, svg);
    svgEl('line', { x1: M + barPx, y1: by - 4, x2: M + barPx, y2: by + 4, stroke: COLORS.outline, 'stroke-width': 2 }, svg);
    var sbTxt = svgEl('text', { x: M + barPx + 8, y: by + 4, 'font-size': 12.5, 'font-weight': 700, fill: '#5a4426', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    sbTxt.textContent = s.scaleBar + ' cubits ≈ ' + fmt(s.scaleBar);

    var cap = svgEl('text', { x: W - M, y: by + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#6b5a3a', 'font-family': 'Inter, system-ui, sans-serif' }, svg);
    cap.textContent = 'Overall: ' + s.w + ' × ' + s.h + ' cubits ≈ ' + fmt(s.w) + ' × ' + fmt(s.h);

    var lg = document.getElementById('sceneLegend');
    lg.innerHTML = '';
    s.items.forEach(function (it) {
      if (!it.label) return;
      var li = document.createElement('li');
      var sw = document.createElement('i');
      sw.style.background = COLORS[it.fill];
      if (it.dashed) sw.style.borderStyle = 'dashed';
      var txt = document.createElement('span');
      var skipSize = it.label === 'Veil' || it.label === 'Door/veil' || it.gate;
      var sizeTxt = (!skipSize && it.w && it.h && it.fill !== 'outline') ? ' — ' + fmt(it.w) + ' × ' + fmt(it.h) : '';
      txt.innerHTML = '<strong>' + it.label + '</strong>' + sizeTxt;
      li.appendChild(sw); li.appendChild(txt); lg.appendChild(li);
    });
    document.getElementById('sceneNote').textContent = s.note;
    var copy = svg.cloneNode(true);
    copy.removeAttribute('hidden');
    copy.setAttribute('width', W);
    copy.setAttribute('height', H);
    var image = document.getElementById('sceneImage');
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    image.alt = s.title + '. ' + document.getElementById('sceneDesc').textContent;
    document.getElementById('sceneCaption').textContent = s.title + ' — ' + s.note + ' Original classroom diagram based on the cited passages. Select to enlarge.';
  }

  document.querySelectorAll('.sm-tab').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.sm-tab').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      state.scene = b.getAttribute('data-scene');
      drawScene(state.scene);
    });
  });

  /* ══ 3. Numbers lab ══════════════════════════════════════════════ */
  var NUMS = [
    { n: 3, tag: 'emphasis', head: 'Three — emphasis, confirmation',
      pts: ['Three sons of Noah, three patriarchs, three feasts of pilgrimage (Ex 23:14–17)', '"Holy, holy, holy" (Isa 6:3; Rev 4:8) — the only attribute of God repeated three times', 'Jonah three days in the fish; Jesus raised "on the third day" (Matt 12:40; 1 Cor 15:4)', 'Three times Peter denies, three times Jesus restores (John 18; 21)'],
      hedge: 'Repetition by three is how Hebrew writes a superlative: it means "supremely."' },
    { n: 4, tag: 'the earth', head: 'Four — the world, in all directions',
      pts: ['Four corners of the earth, four winds (Isa 11:12; Rev 7:1)', 'Four rivers out of Eden (Gen 2:10)', 'Four living creatures of Ezekiel 1 and Revelation 4', 'Four Gospels; four empires in Daniel 2 and 7'],
      hedge: 'Four often points to "everywhere": all the compass, all the earth.' },
    { n: 6, tag: 'work & man', head: 'Six — the human number (a day of labour)',
      pts: ['Man is made on day six (Gen 1:26–31)', 'Six days of labour, a seventh of rest (Ex 20:9–10)', 'Goliath: 6 cubits, 600 shekels of spearhead, 6 pieces of armour (1 Sam 17)', '"The number of a man": 666 (Rev 13:18) — six repeated is "short of seven" again and again'],
      hedge: 'Interpreters link it to humanity and imperfection; the text itself only says "number of a man."' },
    { n: 7, tag: 'completeness', head: 'Seven — fullness, and promise',
      pts: ['Seven days of creation; the Sabbath (Gen 1–2)', 'Hebrew for "swear" (<em>shavaʿ</em>) and "seven" (<em>sheva</em>) share a root; Beersheba = "well of the oath / of seven" (Gen 21:28–31)', 'Seven priests, seven trumpets, seven circuits at Jericho (Josh 6)', 'Seven lamps on the menorah; seven feasts; the seven churches, seals, trumpets and bowls of Revelation', '"Seventy times seven" forgiveness (Matt 18:22)'],
      hedge: 'In Revelation, sevens are structural: they organise the whole book.' },
    { n: 10, tag: 'order', head: 'Ten — a complete set',
      pts: ['Ten Commandments (Ex 20); ten plagues (Ex 7–12)', 'The tithe: a tenth (Gen 14:20; Lev 27:30)', 'Tabernacle boards are 10 cubits tall; the Most Holy Place is a 10-cube', 'Ten virgins, ten servants, ten talents in parables'],
      hedge: 'Ten is the natural "full count" of a base-10 hand — a tidy set.' },
    { n: 12, tag: 'God’s people', head: 'Twelve — the people of God',
      pts: ['Twelve sons of Jacob → twelve tribes; twelve stones on the high priest\'s breastpiece (Ex 28:21)', 'Twelve loaves on the Tabernacle table (Lev 24:5)', 'Twelve apostles; twelve baskets left over after the feeding (Matt 14:20)', 'New Jerusalem: 12 gates, 12 foundations; 144 = 12 × 12 (Rev 21)'],
      hedge: 'A 12-fold structure signals "all of God\'s people, gathered."' },
    { n: 40, tag: 'testing', head: 'Forty — a time of testing, then a new beginning',
      pts: ['Flood: 40 days and nights of rain (Gen 7:12)', 'Moses on Sinai 40 days, twice (Ex 24:18; 34:28)', 'Israel in the wilderness 40 years (Num 14:33)', 'Elijah 40 days to Horeb (1 Kgs 19:8); Jesus fasts 40 days (Matt 4:2)'],
      hedge: 'Forty also was just how long a generation was thought to be. Test and generation fit together.' },
    { n: 50, tag: 'release', head: 'Fifty — jubilee, release',
      pts: ['Jubilee year: every 50th, debts cancelled and land returned (Lev 25:8–13)', 'Pentecost = "fiftieth day" after Passover week (Lev 23:15–16; Acts 2)', 'The Tabernacle court is 50 wide; curtain loops, clasps and boards come in 50s (Ex 26–27)'],
      hedge: '7 × 7 + 1 — "a sabbath of sabbaths," then release.' },
    { n: 70, tag: 'nations', head: 'Seventy — the nations, and a long wait',
      pts: ['70 nations in Genesis 10 (see the Table of Nations lesson)', '70 members of Jacob\'s family who went to Egypt (Ex 1:5)', '70 elders with Moses (Ex 24:1); 70 years of exile (Jer 25:11–12)', '"Seventy weeks" of Daniel 9; Jesus sends out 70 (Luke 10:1)'],
      hedge: '70 = 7 × 10: all the nations. (A reading, not a rule.)' },
    { n: 153, tag: 'a puzzle', head: '153 — a precise number with no agreed meaning',
      pts: ['The miraculous catch (John 21:11), counted and recorded', 'Triangular number: 1 + 2 + 3 + … + 17 = 153 — an observation, not a proven intention', 'Ancient guesses include "fish species in the sea" (Jerome) and a symbol of the Church from all nations'],
      hedge: 'A fine example of honest uncertainty: it is a number, it was recorded, and its meaning is debated.' }
  ];
  var numGrid = document.getElementById('numGrid'), numInfo = document.getElementById('numInfo');
  if (numGrid && numInfo) {
    var selectNum = function (d, btn) {
      numGrid.querySelectorAll('.sm-numbtn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
      numInfo.innerHTML = '<h3>' + d.head + '</h3><ul>' + d.pts.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul><p class="sm-hedge">' + d.hedge + '</p>';
    };
    NUMS.forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sm-numbtn'; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<strong>' + d.n + '</strong><span>' + d.tag + '</span>';
      b.addEventListener('click', function () { selectNum(d, b); });
      numGrid.appendChild(b);
      if (d.n === 7) selectNum(d, b);
    });
  }

  /* ══ 4. Hebrew Gematria & Greek Isopsephy lab ════════════════════ */
  var HEB_STD = { 'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400 };
  var HEB_SOFIT_HIGH = { 'ך':500,'ם':600,'ן':700,'ף':800,'ץ':900 };
  var HEB_NAMES = { 'א':'aleph','ב':'bet','ג':'gimel','ד':'dalet','ה':'he','ו':'vav','ז':'zayin','ח':'chet','ט':'tet','י':'yod','כ':'kaf','ך':'kaf*','ל':'lamed','מ':'mem','ם':'mem*','נ':'nun','ן':'nun*','ס':'samekh','ע':'ayin','פ':'pe','ף':'pe*','צ':'tsade','ץ':'tsade*','ק':'qof','ר':'resh','ש':'shin','ת':'tav' };
  var HEB_KEYS = ['א','ב','ג','ד','ה','ו','ז','ח','ט','י','כ','ך','ל','מ','ם','נ','ן','ס','ע','פ','ף','צ','ץ','ק','ר','ש','ת'];
  var HEB_PRESETS = [
    ['דוד', 'David → 14 (Matt 1:17)'],
    ['אחד', 'echad "one" → 13'],
    ['אהבה', 'ahavah "love" → 13'],
    ['נרון קסר', 'Nero Caesar → 666'],
    ['נרו קסר', 'Nero (Latin) → 616'],
    ['אדם', 'Adam → 45'],
    ['שלום', 'shalom → 376']
  ];

  var GRK_VAL = {
    'Α':1,'Β':2,'Γ':3,'Δ':4,'Ε':5,'Ϛ':6,'Ζ':7,'Η':8,'Θ':9,
    'Ι':10,'Κ':20,'Λ':30,'Μ':40,'Ν':50,'Ξ':60,'Ο':70,'Π':80,'Ϟ':90,
    'Ρ':100,'Σ':200,'Τ':300,'Υ':400,'Φ':500,'Χ':600,'Ψ':700,'Ω':800,'Ϡ':900
  };
  var GRK_NAMES = {
    'Α':'alpha','Β':'beta','Γ':'gamma','Δ':'delta','Ε':'epsilon','Ϛ':'stigma','Ζ':'zeta','Η':'eta','Θ':'theta',
    'Ι':'iota','Κ':'kappa','Λ':'lambda','Μ':'mu','Ν':'nu','Ξ':'xi','Ο':'omicron','Π':'pi','Ϟ':'koppa',
    'Ρ':'rho','Σ':'sigma','Τ':'tau','Υ':'upsilon','Φ':'phi','Χ':'chi','Ψ':'psi','Ω':'omega','Ϡ':'sampi'
  };
  var GRK_KEYS = Object.keys(GRK_VAL);
  var GRK_PRESETS = [
    ['ΧΞϚ', 'χξϛ (Rev 13:18) → 666'],
    ['ΧΙϚ', 'χιϛ (early variant) → 616'],
    ['ΙΗΣΟΥΣ', 'Jesus (ΙΗΣΟΥΣ) → 888'],
    ['ΑΩ', 'Alpha & Omega → 801'],
    ['ΙΧΘΥΣ', 'Ichthys "fish" → 1219'],
    ['ΑΓΑΠΗ', 'Agape "love" → 93']
  ];

  var gemIn = document.getElementById('gemInput');
  var gemOut = document.getElementById('gemOut');
  var gemEq = document.getElementById('gemEq');
  var gemLetters = document.getElementById('gemLetters');
  var presetBox = document.getElementById('gemPresets');
  var kbdBox = document.getElementById('gemKbd');
  var sofitWrap = document.getElementById('gemSofitWrap');

  function hebValue(ch) {
    if (state.gemSofitHigh && HEB_SOFIT_HIGH[ch]) return HEB_SOFIT_HIGH[ch];
    return HEB_STD[ch] || 0;
  }

  function normalizeGreek(ch) {
    if (ch === 'ς' || ch === 'σ') return 'Σ';
    if (ch === 'ϛ') return 'Ϛ';
    if (ch === 'ϙ') return 'Ϟ';
    if (ch === 'ϡ') return 'Ϡ';
    return ch.toUpperCase();
  }

  function gemCount() {
    if (!gemIn || !gemOut || !gemLetters) return;
    var isHeb = state.gemScript === 'hebrew';
    var chars = Array.from(gemIn.value);
    var total = 0, parts = [];
    chars.forEach(function (ch) {
      if (isHeb) {
        var hv = hebValue(ch);
        if (hv) { total += hv; parts.push({ ch: ch, name: HEB_NAMES[ch], val: hv }); }
      } else {
        var g = normalizeGreek(ch);
        var gv = GRK_VAL[g] || 0;
        if (gv) { total += gv; parts.push({ ch: g, name: GRK_NAMES[g], val: gv }); }
      }
    });
    gemLetters.innerHTML = '';
    gemLetters.className = 'sm-gem-letters' + (isHeb ? '' : ' ltr');
    if (!parts.length) {
      gemOut.textContent = isHeb ? 'Type Hebrew letters, tap the palette, or pick a preset.' : 'Type Greek letters, tap the palette, or pick a preset.';
      if (gemEq) gemEq.textContent = '';
      return;
    }
    var note = '';
    if (total === 666) note = ' — main reading of Revelation 13:18.';
    else if (total === 616) note = ' — early manuscript variant of Revelation 13:18.';
    else if (!isHeb && total === 888) note = ' — note how early Christians contrasted 888 (Jesus) with 666!';
    gemOut.innerHTML = 'Value: <strong>' + total + '</strong>' + note;
    if (gemEq) {
      gemEq.textContent = parts.map(function (p) { return p.val; }).join(' + ') + ' = ' + total;
    }
    parts.forEach(function (p) {
      var s = document.createElement('span');
      s.innerHTML = p.ch + '<small>' + p.name + ' ' + p.val + '</small>';
      gemLetters.appendChild(s);
    });
  }

  function renderGemMode() {
    if (!gemIn || !presetBox || !kbdBox) return;
    var isHeb = state.gemScript === 'hebrew';
    gemIn.setAttribute('dir', isHeb ? 'rtl' : 'ltr');
    gemIn.setAttribute('lang', isHeb ? 'he' : 'el');
    gemIn.classList.toggle('ltr', !isHeb);
    gemIn.placeholder = isHeb ? 'דוד' : 'ΙΗΣΟΥΣ';
    if (sofitWrap) sofitWrap.hidden = !isHeb;

    presetBox.innerHTML = '';
    (isHeb ? HEB_PRESETS : GRK_PRESETS).forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = p[1];
      b.addEventListener('click', function () { gemIn.value = p[0]; gemCount(); });
      presetBox.appendChild(b);
    });

    kbdBox.innerHTML = '';
    kbdBox.className = 'sm-gem-kbd' + (isHeb ? ' rtl' : '');
    (isHeb ? HEB_KEYS : GRK_KEYS).forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      var val = isHeb ? hebValue(ch) : GRK_VAL[ch];
      b.innerHTML = ch + '<small>' + val + '</small>';
      b.setAttribute('aria-label', (isHeb ? HEB_NAMES[ch] : GRK_NAMES[ch]) + ' (' + val + ')');
      b.addEventListener('click', function () { gemIn.value += ch; gemCount(); });
      kbdBox.appendChild(b);
    });

    gemCount();
  }

  document.querySelectorAll('[data-gem-script]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.gemScript = b.getAttribute('data-gem-script');
      document.querySelectorAll('[data-gem-script]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      gemIn.value = state.gemScript === 'hebrew' ? 'דוד' : 'ΧΞϚ';
      renderGemMode();
    });
  });
  var sofitBtn = document.getElementById('gemSofitToggle');
  if (sofitBtn) {
    sofitBtn.addEventListener('click', function () {
      state.gemSofitHigh = !state.gemSofitHigh;
      sofitBtn.setAttribute('aria-pressed', String(state.gemSofitHigh));
      sofitBtn.textContent = state.gemSofitHigh ? 'Final forms: 500–900' : 'Final forms: standard';
      renderGemMode();
    });
  }
  var gemClear = document.getElementById('gemClear');
  if (gemClear) gemClear.addEventListener('click', function () { gemIn.value = ''; gemCount(); gemIn.focus(); });
  var gemBack = document.getElementById('gemBack');
  if (gemBack) gemBack.addEventListener('click', function () {
    var arr = Array.from(gemIn.value); arr.pop(); gemIn.value = arr.join(''); gemCount();
  });
  if (gemIn) gemIn.addEventListener('input', gemCount);

  /* ══ 5. Scale-model workshop + live foldable SVG net ════════════ */
  var modelSizes = {
    ark: [300, 50, 30],
    gil: [120, 120, 120],
    chest: [2.5, 1.5, 1.5],
    altar: [5, 5, 3],
    tent: [30, 10, 10],
    court: [100, 50, 5],
    room: [20, 20, 20],
    temple: [60, 20, 30]
  };

  function updateModel() {
    var input = document.getElementById('modelScale');
    var out = document.getElementById('modelResult');
    var fitBadge = document.getElementById('modelFitBadge');
    var netSvg = document.getElementById('modelNetSvg');
    if (!input || !out) return;
    var scale = input.valueAsNumber;
    if (!Number.isFinite(scale) || scale < 0.05 || scale > 10) {
      out.textContent = 'Enter a scale between 0.05 and 10 cm per cubit.';
      return;
    }
    var d = modelSizes[document.getElementById('modelObject').value];
    var L = d[0] * scale, W = d[1] * scale, H = d[2] * scale;
    var n = function (v) { return Number(v.toFixed(2)).toLocaleString(); };
    out.textContent = 'Footprint: ' + n(L) + ' × ' + n(W) + ' cm · Height: ' + n(H) + ' cm. Floor area: ' +
      n(L * W) + ' cm². Bounding-box volume: ' + n(L * W * H) + ' cm³.';

    // Flat cross-net total dimensions (base + 2 height flaps each way)
    var netW = L + 2 * H;
    var netH = W + 2 * H;
    if (fitBadge) {
      var fitsLetter = (netW <= 27.9 && netH <= 21.6) || (netW <= 21.6 && netH <= 27.9);
      fitBadge.className = 'sm-fit-pill ' + (fitsLetter ? 'yes' : 'no');
      fitBadge.textContent = 'Flat cross-net: ' + n(netW) + ' × ' + n(netH) + ' cm — ' +
        (fitsLetter ? '✓ fits on US Letter paper (21.6 × 27.9 cm)' : 'needs poster board or a smaller scale');
    }

    if (netSvg) {
      while (netSvg.firstChild) netSvg.removeChild(netSvg.firstChild);
      var vw = 460, vh = 230, pad = 28;
      var sc = Math.min((vw - 2 * pad) / netW, (vh - 2 * pad) / netH);
      var rw = L * sc, rh = W * sc, fh = H * sc;
      var ox = (vw - (rw + 2 * fh)) / 2 + fh;
      var oy = (vh - (rh + 2 * fh)) / 2 + fh;

      // Subtle dashed sheet frame
      svgEl('rect', { x: ox - fh, y: oy - fh, width: netW * sc, height: netH * sc, fill: '#f6efe0', stroke: '#cbb88f', 'stroke-dasharray': '4 3' }, netSvg);
      // Center base
      svgEl('rect', { x: ox, y: oy, width: rw, height: rh, fill: '#e8d49c', stroke: '#4a3418', 'stroke-width': 2 }, netSvg);
      // Side flaps (fold up!)
      svgEl('rect', { x: ox, y: oy - fh, width: rw, height: fh, fill: '#f2e5bd', stroke: '#4a3418', 'stroke-width': 1.5, 'stroke-dasharray': '5 2' }, netSvg);
      svgEl('rect', { x: ox, y: oy + rh, width: rw, height: fh, fill: '#f2e5bd', stroke: '#4a3418', 'stroke-width': 1.5, 'stroke-dasharray': '5 2' }, netSvg);
      svgEl('rect', { x: ox - fh, y: oy, width: fh, height: rh, fill: '#f2e5bd', stroke: '#4a3418', 'stroke-width': 1.5, 'stroke-dasharray': '5 2' }, netSvg);
      svgEl('rect', { x: ox + rw, y: oy, width: fh, height: rh, fill: '#f2e5bd', stroke: '#4a3418', 'stroke-width': 1.5, 'stroke-dasharray': '5 2' }, netSvg);

      var bLbl = svgEl('text', { x: ox + rw / 2, y: oy + rh / 2 + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#3a2a12', 'font-family': 'Inter, system-ui, sans-serif' }, netSvg);
      if (rw > 42 && rh > 16) bLbl.textContent = n(L) + '×' + n(W) + ' cm';
      var tLbl = svgEl('text', { x: vw / 2, y: vh - 6, 'text-anchor': 'middle', 'font-size': 11, fill: '#5b4728', 'font-family': 'Inter, system-ui, sans-serif' }, netSvg);
      tLbl.textContent = 'Fold flaps up ' + n(H) + ' cm · dashed outer frame = ' + n(netW) + ' × ' + n(netH) + ' cm';
    }
  }
  var mObj = document.getElementById('modelObject');
  var mScale = document.getElementById('modelScale');
  if (mObj) mObj.addEventListener('change', updateModel);
  if (mScale) mScale.addEventListener('input', updateModel);

  /* ══ 6. Text / Model / Interpretation Classifier ════════════════ */
  var CLAIMS = [
    { c: 'Noah’s Ark is 300 cubits long, 50 wide, and 30 high (Genesis 6:15).', a: 'text', why: 'All three dimensions are explicitly stated in the passage.' },
    { c: 'At 44.5 cm per cubit, Noah’s Ark is about 133.5 m long with a flat roof.', a: 'model', why: 'Converting cubits requires assuming a cubit length and hull geometry not specified in the text.' },
    { c: 'The New Jerusalem cube signals that the entire city functions as the Holy of Holies.', a: 'interp', why: 'That explains the theological and literary meaning of the equal dimensions.' },
    { c: 'The Tabernacle’s Most Holy Place is a 10 × 10 × 10 cube.', a: 'model', why: 'Exodus never prints "10 × 10 × 10" — we derive it from board count, board height, and the veil.' },
    { c: 'Solomon’s inner sanctuary is 20 cubits long, 20 wide, and 20 high (1 Kings 6:20).', a: 'text', why: '1 Kings 6:20 explicitly states all three 20-cubit measurements.' },
    { c: 'Matthew groups 14 generations to echo the numerical value of David’s name (4 + 6 + 4).', a: 'interp', why: 'Matthew explicitly highlights 14 (1:17), but connecting it to David’s gematria is an interpretation.' }
  ];
  var sortBox = document.getElementById('sortBox');
  if (sortBox) {
    CLAIMS.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'sm-sort-card';
      card.innerHTML = '<p class="claim">' + item.c + '</p>' +
        '<div class="sm-sort-btns">' +
        '<button type="button" data-pick="text">Text</button>' +
        '<button type="button" data-pick="model">Model</button>' +
        '<button type="button" data-pick="interp">Interpretation</button>' +
        '</div><p class="sm-sort-why" hidden></p>';
      var why = card.querySelector('.sm-sort-why');
      card.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (card.dataset.done) return;
          card.dataset.done = '1';
          var pick = btn.getAttribute('data-pick');
          card.querySelectorAll('button').forEach(function (x) {
            x.disabled = true;
            if (x.getAttribute('data-pick') === item.a) x.classList.add('right');
            else if (x === btn) x.classList.add('wrong');
          });
          var label = item.a === 'text' ? 'Text' : item.a === 'model' ? 'Model' : 'Interpretation';
          why.hidden = false;
          why.textContent = (pick === item.a ? 'Correct (' + label + '). ' : 'Best label: ' + label + '. ') + item.why;
        });
      });
      sortBox.appendChild(card);
    });
  }

  /* ══ 7. Quiz (with progress dots & reset) ═══════════════════════ */
  var QUIZ = [
    { q: "What are the stated dimensions of Noah's Ark (Gen 6:15)?", o: ['100 × 50 × 20 cubits', '300 × 50 × 30 cubits', '120 × 120 × 120 cubits', '500 × 100 × 50 cubits'], a: 1, why: 'Three hundred by fifty by thirty cubits — a 6 : 1 hull. The cube-shaped boat belongs to the Babylonian Gilgamesh story.' },
    { q: 'How big is the Ark of the Covenant (Ex 25:10)?', o: ['2½ × 1½ × 1½ cubits', '5 × 5 × 3 cubits', '10 × 10 × 10 cubits', '20 × 10 cubits'], a: 0, why: '2½ by 1½ by 1½. (5 × 5 × 3 is the altar of burnt offering; 10 × 10 × 10 is the Tabernacle\'s Most Holy Place.)' },
    { q: 'The Tabernacle\'s court measured…', o: ['50 × 25 cubits', '100 × 50 cubits', '300 × 50 cubits', '60 × 20 cubits'], a: 1, why: 'A rectangle 100 cubits long and 50 wide, fenced by 60 pillars (Ex 27:9–18).' },
    { q: "Solomon's Holy of Holies was…", o: ['A 20 × 20 × 20 cube', '10 × 20 × 30', '40 × 20 × 30', '12 × 12 × 12'], a: 0, why: '1 Kings 6:20 — a perfect 20-cubit cube. Revelation 21:16 also explicitly gives equal length, width, and height for the New Jerusalem.' },
    { q: 'Which is the other perfect cube in Scripture?', o: ['The Ark of the Covenant', 'Nebuchadnezzar\'s statue', 'The New Jerusalem (Rev 21:16)', 'The Bronze Sea'], a: 2, why: '"The length and the breadth and the height of it are equal." John\'s picture: the whole city is the Holy of Holies.' },
    { q: 'What do the common and royal cubits differ by?', o: ['6 vs. 7 handbreadths', '4 vs. 5 spans', 'Wood vs. stone rods', 'Nothing — it\'s the same unit'], a: 0, why: 'The common cubit is 6 handbreadths (~17.5 in); the royal (Ezekiel\'s) cubit is 7 (~20.6 in).' },
    { q: 'Which proposed explanation connects Matthew\'s groups of 14 with David?', o: ['Because there were exactly 42 generations', 'The Hebrew name David adds to 14, suggesting a Davidic pattern', 'It\'s a transcription error', 'Because Luke does it too'], a: 1, why: 'Matthew explicitly highlights fourteen in 1:17. A common interpretation connects this with David (4 + 6 + 4 = 14); Matthew does not explicitly explain the number that way.' },
    { q: 'A good rule for reading biblical numbers is…', o: ['Every number hides a code about our future', 'Ask what the number does in the story, and check whether the author points to it', 'Ignore numbers: they\'re only decoration', 'Add up any verse until you find a pattern'], a: 1, why: 'Look at genre and at what the author highlights. Pattern isn\'t proof; Jesus warns that no one knows the day or hour (Matt 24:36).' }
  ];

  var quizBox = document.getElementById('quizBox');
  var scoreEl = document.getElementById('quizScore');
  var dotsEl = document.getElementById('quizDots');
  var resetBtn = document.getElementById('quizReset');

  function buildQuiz() {
    if (!quizBox || !scoreEl) return;
    quizBox.innerHTML = '';
    if (dotsEl) dotsEl.innerHTML = '';
    var score = 0, answered = 0;
    var dots = [];
    QUIZ.forEach(function (item, qi) {
      if (dotsEl) {
        var dot = document.createElement('span');
        dot.className = 'sm-quiz-dot';
        dot.title = 'Question ' + (qi + 1);
        dotsEl.appendChild(dot);
        dots.push(dot);
      }
      var wrap = document.createElement('div');
      wrap.className = 'sm-q';
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-labelledby', 'question-' + qi);
      wrap.innerHTML = '<p class="q" id="question-' + qi + '">' + (qi + 1) + '. ' + item.q + '</p><div class="sm-opts"></div><p class="sm-why" tabindex="-1" hidden></p>';
      var opts = wrap.querySelector('.sm-opts'), why = wrap.querySelector('.sm-why');
      item.o.forEach(function (text, oi) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'sm-opt'; b.textContent = text;
        b.addEventListener('click', function () {
          if (wrap.dataset.done) return;
          wrap.dataset.done = '1'; answered++;
          opts.querySelectorAll('button').forEach(function (x, xi) {
            x.disabled = true;
            if (xi === item.a) x.classList.add('right');
            else if (x === b) x.classList.add('wrong');
          });
          var isRight = oi === item.a;
          if (isRight) score++;
          if (dots[qi]) dots[qi].classList.add(isRight ? 'right' : 'wrong');
          why.hidden = false;
          why.textContent = (isRight ? 'Correct. ' : 'Not quite. Correct answer: ' + item.o[item.a] + '. ') + item.why;
          why.focus();
          scoreEl.textContent = 'Score: ' + score + ' / ' + QUIZ.length + (answered === QUIZ.length ? (score === QUIZ.length ? ' — perfect measure!' : ' — done. Revisit the sections above for the ones you missed.') : '');
        });
        opts.appendChild(b);
      });
      quizBox.appendChild(wrap);
    });
    scoreEl.textContent = 'Score: 0 / ' + QUIZ.length;
  }
  if (resetBtn) resetBtn.addEventListener('click', buildQuiz);
  buildQuiz();

  /* ══ 8. Init & Scroll tracking ══════════════════════════════════ */
  if (gemIn) { gemIn.value = 'דוד'; renderGemMode(); }
  updateModel();
  renderAll();

  var scrollArea = document.querySelector('.ll-sim');
  var sectionLinks = Array.from(document.querySelectorAll('.sm-jump a[href^="#"]'));
  var destinations = sectionLinks.map(function (link) {
    var target = document.querySelector(link.getAttribute('href'));
    if (target) target.setAttribute('tabindex', '-1');
    link.addEventListener('click', function () {
      if (target) target.focus({ preventScroll: true });
    });
    return target;
  });
  var topLink = document.querySelector('.sm-top');
  if (topLink) {
    topLink.addEventListener('click', function () {
      document.getElementById('main-content').focus({ preventScroll: true });
    });
  }
  document.querySelectorAll('.sm-table-wrap').forEach(function (tableWrap) {
    tableWrap.setAttribute('tabindex', '0');
    tableWrap.setAttribute('role', 'region');
    var section = tableWrap.closest('section');
    tableWrap.setAttribute('aria-label', (section ? section.querySelector('h2').textContent : 'Measurements') + ' table');
  });
  var pending = false;
  function markSection() {
    pending = false;
    var inner = /auto|scroll/.test(getComputedStyle(scrollArea).overflowY); // phones scroll the page
    var edge = (inner ? scrollArea.getBoundingClientRect().top : 0) + 100;
    var active = 0;
    destinations.forEach(function (target, index) {
      if (target && target.getBoundingClientRect().top <= edge) active = index;
    });
    sectionLinks.forEach(function (link, index) {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  if (scrollArea) {
    [scrollArea, window].forEach(function (box) {
      box.addEventListener('scroll', function () {
        if (!pending) { pending = true; requestAnimationFrame(markSection); }
      }, { passive: true });
    });
    markSection();
  }
})();
