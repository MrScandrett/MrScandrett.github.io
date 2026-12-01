/* Engineering Design Process Studio: the rescue-drone rig studio.
 * Maths lives in drone-rig-model.js (DroneRigModel, tested in tests/drone-rig-model.test.mjs);
 * this file is the five-stage UI, the mission picture and the student's saved work.
 */
(function () {
  'use strict';

  var M = window.DroneRigModel;
  if (!M) return;

  var STORE = 'classroomos:design-studio:v1';
  var STAGES = ['define', 'model', 'prototype', 'test', 'iterate'];
  var LEVERS = {
    twr: 'Too heavy for the motors. A smaller battery, a thinner or lighter truss, or fewer extras on the pack all help.',
    battery: 'Not enough energy for the trip. A bigger battery adds energy and mass. A lighter rig, or a release that draws no power, saves energy.',
    drop: 'The truss cracks. Strength grows with wall thickness squared, so a little more wall goes a long way. A tougher material works too.',
    remote: 'Nobody is on the ridge to pull a pin. Choose a release you can trigger by radio.',
    failsafe: 'This release lets go when it loses power. Choose one that holds the strap mechanically.',
    reliability: 'This release fails too often. Choose a more dependable one.',
    clearance: 'Too low over the hiker. Raise the release height.',
    impact: 'The pack hits too hard. Foam raises what it survives; a parachute slows it but needs about 4 m to open.',
    landing: 'The wind carried it away. A parachute drifts with the wind for as long as it hangs in the air, so pad the pack and drop it instead, or release lower.',
    budget: 'Over budget. Look for the part that costs the most without buying you a requirement.'
  };

  var state = load();
  var anim = null;
  var lastTest = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtG(g) { return g >= 1000 ? (g / 1000).toFixed(2) + ' kg' : Math.round(g) + ' g'; }
  function fmtMin(s) { var m = Math.floor(s / 60); return m + ' min ' + Math.round(s - m * 60) + ' s'; }

  function load() {
    var base = { round: 1, unlocked: 1, stage: 'define', design: M.defaultDesign(), log: [], saved: [],
      weights: { cost: 3, mass: 2, reserve: 4, strength: 4, accuracy: 3 }, notes: {} };
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!raw || typeof raw !== 'object') return base;
      base.round = Math.min(3, Math.max(1, Number(raw.round) || 1));
      base.unlocked = Math.min(3, Math.max(base.round, Number(raw.unlocked) || 1));
      if (STAGES.indexOf(raw.stage) !== -1) base.stage = raw.stage;
      base.design = M.clampDesign(raw.design);
      if (Array.isArray(raw.log)) {
        base.log = raw.log.slice(-60).map(function (e) {
          return { round: Math.min(3, Math.max(1, Number(e.round) || 1)), design: M.clampDesign(e.design) };
        });
      }
      if (Array.isArray(raw.saved)) {
        base.saved = raw.saved.slice(-12).map(function (e) {
          return { name: String(e.name || 'Design').slice(0, 24), round: Math.min(3, Math.max(1, Number(e.round) || 1)), design: M.clampDesign(e.design) };
        });
      }
      if (raw.weights && typeof raw.weights === 'object') {
        M.CRITERIA.forEach(function (c) {
          var w = Number(raw.weights[c.id]);
          if (Number.isFinite(w)) base.weights[c.id] = Math.min(5, Math.max(0, Math.round(w)));
        });
      }
      if (raw.notes && typeof raw.notes === 'object') {
        Object.keys(raw.notes).forEach(function (k) {
          if (typeof raw.notes[k] === 'string') base.notes[k] = raw.notes[k].slice(0, 4000);
        });
      }
    } catch (e) { /* private mode or bad JSON: start fresh */ }
    return base;
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  function roundPassed(r) {
    return state.log.some(function (e) { return e.round === r && M.test(e.design, r).pass; });
  }

  /* ---------- Mission picture ---------- */

  var SVGNS = 'http://www.w3.org/2000/svg';
  var GROUND = 196, RIDGE_X = 560, RIDGE_TOP = 150, HOME_X = 70, PX_PER_M = 3.4, DRIFT_PX = 4;

  function s(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  function drawDrone(g, x, y, ev, opts) {
    var d = ev.design;
    var bat = ev.battery;
    var tw = 1.2 + (d.thickness - 1) * 1.1;
    var matColor = { carbon: '#94a3b8', aluminium: '#e2e8f0', petg: '#38bdf8', pla: '#fb923c', plywood: '#d6a76c' }[d.material];
    var relColor = ev.release.remote ? (ev.release.holdsUnpowered ? '#4ade80' : '#facc15') : '#f87171';
    var wob = opts && opts.wobble ? Math.sin(opts.wobble) * 4 : 0;
    var grp = s('g', { transform: 'translate(' + (x + wob) + ',' + y + ')' });
    grp.appendChild(s('line', { x1: -44, y1: 0, x2: 44, y2: 0, stroke: '#64748b', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    grp.appendChild(s('ellipse', { cx: -44, cy: -5, rx: 20, ry: 2.5, fill: '#7dd3fc', 'fill-opacity': 0.55 }));
    grp.appendChild(s('ellipse', { cx: 44, cy: -5, rx: 20, ry: 2.5, fill: '#7dd3fc', 'fill-opacity': 0.55 }));
    var bw = 14 + bat.wh / 6;
    grp.appendChild(s('rect', { x: -bw / 2, y: -9, width: bw, height: 9, rx: 2, fill: '#1e293b', stroke: '#facc15', 'stroke-width': 1.2 }));
    grp.appendChild(s('path', { d: 'M-14 2 L14 2 L9 16 L-9 16 Z', fill: 'none', stroke: matColor, 'stroke-width': tw, 'stroke-linejoin': 'round' }));
    grp.appendChild(s('rect', { x: -6, y: 15, width: 12, height: 6, rx: 1.5, fill: relColor }));
    if (!opts || !opts.released) drawPack(grp, 0, 21, d, false);
    return grp;
  }

  function drawPack(parent, x, y, d, chuteOpen) {
    if (chuteOpen) {
      parent.appendChild(s('path', { d: 'M' + (x - 16) + ' ' + (y - 18) + ' Q' + x + ' ' + (y - 34) + ' ' + (x + 16) + ' ' + (y - 18) + ' Z', fill: '#f472b6', 'fill-opacity': 0.85 }));
      parent.appendChild(s('path', { d: 'M' + (x - 16) + ' ' + (y - 18) + ' L' + x + ' ' + y + ' L' + (x + 16) + ' ' + (y - 18), fill: 'none', stroke: '#f9a8d4', 'stroke-width': 0.8 }));
    }
    if (d.foam) parent.appendChild(s('rect', { x: x - 10, y: y - 1, width: 20, height: 16, rx: 5, fill: '#fde68a', 'fill-opacity': 0.5 }));
    parent.appendChild(s('rect', { x: x - 7, y: y, width: 14, height: 13, rx: 2, fill: '#ea580c', stroke: '#fed7aa', 'stroke-width': 1 }));
    parent.appendChild(s('path', { d: 'M' + x + ' ' + (y + 3) + ' v7 M' + (x - 3.5) + ' ' + (y + 6.5) + ' h7', stroke: '#fff', 'stroke-width': 1.8 }));
  }

  function scene(ev, frame) {
    var svg = $('eds-svg');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var r = ev.round;
    svg.appendChild(s('rect', { x: 0, y: 0, width: 680, height: 230, fill: '#0b1220' }));
    svg.appendChild(s('path', { d: 'M0 ' + GROUND + ' L300 ' + GROUND + ' Q420 ' + (GROUND - 6) + ' 470 ' + (RIDGE_TOP + 18) + ' L' + RIDGE_X + ' ' + RIDGE_TOP + ' L640 ' + (RIDGE_TOP + 10) + ' L680 ' + (RIDGE_TOP + 30) + ' L680 230 L0 230 Z', fill: '#1e293b' }));
    svg.appendChild(s('text', { x: 14, y: 20, fill: '#94a3b8', 'font-size': 10.5, 'font-weight': 800, 'letter-spacing': '0.06em' },
      'ROUND ' + r.id + ' · ' + (r.distance / 1000).toFixed(1) + ' km · WIND ' + r.wind + ' m/s ← · PACK ' + r.payload + ' g'));
    svg.appendChild(s('text', { x: HOME_X, y: GROUND + 18, fill: '#64748b', 'font-size': 10, 'text-anchor': 'middle' }, 'trailhead'));
    // landing zone ±10 m around the hiker
    var zone = M.LIMITS.landing * DRIFT_PX;
    svg.appendChild(s('rect', { x: RIDGE_X - zone, y: RIDGE_TOP - 3, width: zone * 2, height: 4, fill: '#22c55e', 'fill-opacity': 0.35, rx: 2 }));
    svg.appendChild(s('text', { x: RIDGE_X, y: RIDGE_TOP + 24, fill: '#86efac', 'font-size': 9.5, 'text-anchor': 'middle' }, '±' + M.LIMITS.landing + ' m'));
    // hiker
    svg.appendChild(s('circle', { cx: RIDGE_X + 2, cy: RIDGE_TOP - 15, r: 3.2, fill: '#fde047' }));
    svg.appendChild(s('path', { d: 'M' + (RIDGE_X + 2) + ' ' + (RIDGE_TOP - 12) + ' v7 l-4 5 M' + (RIDGE_X + 2) + ' ' + (RIDGE_TOP - 5) + ' l4 5 M' + (RIDGE_X - 3) + ' ' + (RIDGE_TOP - 10) + ' l10 -3', stroke: '#fde047', 'stroke-width': 1.6, fill: 'none' }));
    // clearance line
    var clearY = RIDGE_TOP - M.LIMITS.clearance * PX_PER_M;
    svg.appendChild(s('line', { x1: RIDGE_X - 60, y1: clearY, x2: RIDGE_X + 60, y2: clearY, stroke: '#f59e0b', 'stroke-dasharray': '3 3', 'stroke-opacity': 0.6 }));
    svg.appendChild(s('text', { x: RIDGE_X + 64, y: clearY + 3, fill: '#fbbf24', 'font-size': 9 }, M.LIMITS.clearance + ' m'));

    var f = frame || { phase: 'idle' };
    var dropY = RIDGE_TOP - ev.design.height * PX_PER_M - 24;
    if (f.phase === 'idle') {
      svg.appendChild(drawDrone(svg, HOME_X + 40, GROUND - 40, ev));
      svg.appendChild(s('text', { x: 140, y: GROUND - 58, fill: '#cbd5e1', 'font-size': 10.5 }, fmtG(ev.mass.loaded) + ' loaded · T/W ' + ev.twr.toFixed(2)));
      svg.appendChild(s('text', { x: 140, y: GROUND - 44, fill: '#94a3b8', 'font-size': 10 }, 'release at ' + ev.design.height + ' m'));
      return;
    }
    if (f.phase === 'bench') {
      svg.appendChild(drawDrone(svg, HOME_X + 40, GROUND - 40, ev, { wobble: f.t * 30 }));
      svg.appendChild(s('text', { x: 140, y: GROUND - 50, fill: '#fca5a5', 'font-size': 11, 'font-weight': 700 }, f.label));
      return;
    }
    svg.appendChild(drawDrone(svg, f.x, f.y, ev, { released: f.released, wobble: f.wobble }));
    if (f.released && f.pack) {
      var pg = s('g', {});
      drawPack(pg, f.pack.x, f.pack.y, ev.design, f.pack.chute);
      svg.appendChild(pg);
      if (f.pack.burst) svg.appendChild(s('circle', { cx: f.pack.x, cy: f.pack.y + 6, r: 13, fill: 'none', stroke: '#f87171', 'stroke-width': 2 }));
    }
    if (f.label) svg.appendChild(s('text', { x: 340, y: 44, fill: f.bad ? '#fca5a5' : '#86efac', 'font-size': 12, 'font-weight': 800, 'text-anchor': 'middle' }, f.label));
    if (dropY && f.showDrop) svg.appendChild(s('line', { x1: RIDGE_X, y1: dropY + 24, x2: RIDGE_X, y2: RIDGE_TOP, stroke: '#475569', 'stroke-dasharray': '2 3' }));
  }

  /* The flight, as a function of time: what happens follows the test result. */
  function flightFrame(t, ev) {
    var fails = {};
    ev.checks.forEach(function (c) { if (!c.pass) fails[c.id] = true; });
    var dropY = RIDGE_TOP - ev.design.height * PX_PER_M - 24;
    var cruiseY = Math.min(dropY, 70);
    var startX = HOME_X + 40, startY = GROUND - 40;
    var lerp = function (a, b, u) { return a + (b - a) * Math.max(0, Math.min(1, u)); };
    var wob = fails.twr ? t * 14 : 0;
    if (t < 0.8) return { x: startX, y: lerp(startY, cruiseY, t / 0.8), wobble: wob };
    if (t < 3) return { x: lerp(startX, RIDGE_X, (t - 0.8) / 2.2), y: cruiseY, wobble: wob };
    if (t < 3.6) return { x: RIDGE_X, y: lerp(cruiseY, dropY, (t - 3) / 0.6), wobble: wob, showDrop: true };
    if (!ev.release.remote) {
      return { x: RIDGE_X, y: dropY, wobble: wob, showDrop: true, label: 'The pin needs a hand to pull it. Nothing releases.', bad: true, done: t > 4.6 };
    }
    var fall = ev.fall;
    var u = Math.min(1, (t - 3.6) / Math.max(0.6, Math.min(2.4, fall.time)));
    var packStartY = dropY + 21;
    var packEndY = RIDGE_TOP - 13;
    var py = fall.opened ? lerp(packStartY, packEndY, u) : lerp(packStartY, packEndY, u * u);
    var px = RIDGE_X - fall.drift * DRIFT_PX * u;
    var pack = { x: px, y: py, chute: fall.opened && u > 0.15, burst: u >= 1 && fails.impact };
    var frame = { x: RIDGE_X, y: dropY, released: true, pack: pack, wobble: wob, showDrop: true };
    if (u < 1) return frame;
    var tb = t - 3.6 - Math.max(0.6, Math.min(2.4, fall.time));
    frame.x = lerp(RIDGE_X, startX, tb / 2);
    frame.y = lerp(dropY, cruiseY, tb / 0.5);
    if (fails.battery && tb > 1.1) {
      frame.y = lerp(cruiseY, GROUND - 20, (tb - 1.1) / 0.9);
      frame.x = lerp(RIDGE_X, startX, 1.1 / 2) - (tb - 1.1) * 30;
    }
    if (tb > 2.2) {
      frame.done = true;
      var bad = ev.checks.filter(function (c) { return !c.pass; });
      frame.bad = bad.length > 0;
      frame.label = bad.length ? '✗ ' + bad.map(function (c) { return c.label.toLowerCase(); }).join(' · ') : '✓ Pack delivered, drone home with ' + Math.round(ev.batteryLeft * 100) + ' % battery';
    }
    return frame;
  }

  function stopAnim() {
    if (anim && anim.cancel) anim.cancel();
    anim = null;
  }

  function play(ev, onDone) {
    stopAnim();
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var svg = $('eds-svg');
    var dropFail = ev.checks.some(function (c) { return c.id === 'drop' && !c.pass; });
    var benchTime = dropFail ? 1.2 : 0;
    if (reduced) {
      if (dropFail) scene(ev, { phase: 'bench', t: 0, label: 'Drop test: the truss cracked on the rock. Flight cancelled.' });
      else scene(ev, flightFrame(99, ev));
      onDone();
      return;
    }
    var start = null;
    var cancelled = false;
    var id = null;
    var request = window.SimKit && window.SimKit.frame
      ? function (fn) { return window.SimKit.frame(svg, fn); }
      : function (fn) { return window.requestAnimationFrame(fn); };
    function tick(now) {
      if (cancelled) return;
      if (start == null) start = now;
      var t = (now - start) / 1000;
      if (t < benchTime) {
        scene(ev, { phase: 'bench', t: t, label: 'Drop test on the bench: 2 m onto rock…' });
      } else if (dropFail) {
        scene(ev, { phase: 'bench', t: 0, label: 'Drop test: the truss cracked on the rock. Flight cancelled.' });
        anim = null; onDone(); return;
      } else {
        var f = flightFrame(t - benchTime, ev);
        scene(ev, f);
        if (f.done) { anim = null; onDone(); return; }
      }
      id = request(tick);
    }
    anim = { cancel: function () {
      cancelled = true;
      if (id != null) {
        if (window.SimKit && window.SimKit.frame && window.SimKit.frame.cancel) window.SimKit.frame.cancel(svg, id);
        else window.cancelAnimationFrame(id);
      }
    } };
    id = request(tick);
  }

  /* ---------- Shared pieces ---------- */

  function checkTable(host, result, compact) {
    host.textContent = '';
    var table = el('table', 'eds-checks');
    var head = el('tr');
    ['Requirement', 'Needs', compact ? 'Model says' : 'Measured', 'Margin', ''].forEach(function (h) { head.appendChild(el('th', null, h)); });
    var thead = el('thead'); thead.appendChild(head); table.appendChild(thead);
    var body = el('tbody');
    result.checks.forEach(function (c) {
      var tr = el('tr', c.pass ? 'is-pass' : 'is-fail');
      var name = el('td');
      name.appendChild(el('span', 'eds-check-name', c.label));
      name.appendChild(el('span', 'eds-check-why', c.why));
      tr.appendChild(name);
      tr.appendChild(el('td', 'eds-num', c.need));
      tr.appendChild(el('td', 'eds-num', c.shown));
      var mt = el('td', 'eds-margin-cell');
      if (typeof c.value === 'number' && c.id !== 'clearance') {
        var pct = Math.round(c.margin * 100);
        var bar = el('span', 'eds-margin');
        var fill = el('span', 'eds-margin-fill');
        var w = Math.min(50, Math.abs(c.margin) * 100);
        fill.style.width = w + '%';
        fill.style.left = c.margin >= 0 ? '50%' : (50 - w) + '%';
        bar.appendChild(fill);
        mt.appendChild(bar);
        mt.appendChild(el('span', 'eds-margin-text', (pct > 0 ? '+' : '') + pct + ' %'));
        if (c.pass && c.margin < 0.05) mt.appendChild(el('span', 'eds-thin', 'thin'));
      } else {
        mt.appendChild(el('span', 'eds-margin-text', c.pass ? 'met' : 'not met'));
      }
      tr.appendChild(mt);
      tr.appendChild(el('td', 'eds-mark', c.pass ? '✓' : '✗'));
      body.appendChild(tr);
    });
    table.appendChild(body);
    host.appendChild(table);
  }

  function choiceCards(host, list, current, onPick, describe) {
    host.textContent = '';
    list.forEach(function (item) {
      var b = el('button', 'eds-choice');
      b.type = 'button';
      b.setAttribute('aria-pressed', item.id === current ? 'true' : 'false');
      b.appendChild(el('strong', null, item.label));
      b.appendChild(el('span', 'eds-choice-spec', describe(item)));
      if (item.note) b.appendChild(el('span', 'eds-choice-note', item.note));
      b.addEventListener('click', function () { onPick(item.id); });
      host.appendChild(b);
    });
  }

  function designSummary(d) {
    var bat = M.BATTERIES.find(function (b) { return b.id === d.battery; });
    var mat = M.MATERIALS.find(function (m) { return m.id === d.material; });
    var rel = M.RELEASES.find(function (r) { return r.id === d.release; });
    var extras = [d.foam ? 'foam' : '', d.chute ? 'parachute' : ''].filter(Boolean).join(' + ') || 'bare pack';
    return bat.label + ' · ' + mat.label + ' ' + d.thickness + ' mm · ' + rel.label + ' · ' + extras + ' · ' + d.height + ' m';
  }

  /* ---------- Stages ---------- */

  function renderRounds() {
    var host = $('eds-rounds');
    host.textContent = '';
    M.ROUNDS.forEach(function (r) {
      var b = el('button', 'eds-round');
      b.type = 'button';
      var locked = r.id > state.unlocked;
      b.disabled = locked;
      b.setAttribute('aria-pressed', r.id === state.round ? 'true' : 'false');
      b.textContent = (locked ? '🔒 ' : roundPassed(r.id) ? '✓ ' : '') + 'Round ' + r.id + ': ' + r.title;
      b.addEventListener('click', function () { state.round = r.id; state.stage = 'define'; lastTest = null; save(); render(); });
      host.appendChild(b);
    });
  }

  function renderStages() {
    document.querySelectorAll('.eds-stage-btn').forEach(function (b) {
      var on = b.getAttribute('data-stage') === state.stage;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    STAGES.forEach(function (st) {
      var pane = $('eds-step-' + st);
      if (pane) pane.hidden = st !== state.stage;
    });
  }

  function renderDefine() {
    var r = M.roundFor(state.round);
    $('eds-brief-title').textContent = 'Round ' + r.id + ': ' + r.title;
    $('eds-brief-text').textContent = r.report;
    var mission = $('eds-mission');
    mission.textContent = '';
    [['Distance to the hiker', (r.distance / 1000).toFixed(1) + ' km each way'],
      ['Wind', r.wind + ' m/s, headwind on the way out'],
      ['Pack (before padding)', r.payload + ' g'],
      ['Budget for your kit', '$' + r.budget],
      ['Stock drone', fmtG(M.DRONE.airframe) + ' without battery · ' + M.DRONE.motors + ' motors × ' + M.DRONE.thrustEach + ' g thrust · cruises at ' + M.DRONE.cruise + ' m/s']
    ].forEach(function (row) {
      var d = el('div');
      d.appendChild(el('dt', null, row[0]));
      d.appendChild(el('dd', null, row[1]));
      mission.appendChild(d);
    });
    var req = $('eds-req-list');
    req.textContent = '';
    M.checks(M.evaluate(state.design, r, false)).forEach(function (c) {
      var li = el('li');
      li.appendChild(el('strong', null, c.label + ' ' + c.need));
      li.appendChild(el('span', null, c.why));
      req.appendChild(li);
    });
  }

  function renderModel() {
    var d = state.design;
    var result = M.model(d, state.round);
    choiceCards($('eds-battery-choices'), M.BATTERIES, d.battery, function (id) { setDesign({ battery: id }); },
      function (b) { return b.wh + ' Wh · ' + b.mass + ' g · $' + b.cost; });
    choiceCards($('eds-material-choices'), M.MATERIALS, d.material, function (id) { setDesign({ material: id }); },
      function (m) { return m.mass2 + ' g and ' + m.capacity2 + ' J at 2 mm · $' + m.cost; });
    choiceCards($('eds-release-choices'), M.RELEASES, d.release, function (id) { setDesign({ release: id }); },
      function (r) { return r.mass + ' g · $' + r.cost + ' · ' + (r.reliability * 100).toFixed(1).replace(/\.0$/, '') + ' %' + (r.power ? ' · ' + r.power + ' W' : ''); });
    $('eds-thickness').value = d.thickness;
    $('eds-thickness-out').textContent = d.thickness.toFixed(2) + ' mm';
    $('eds-height').value = d.height;
    $('eds-height-out').textContent = d.height + ' m';
    $('eds-foam').checked = d.foam;
    $('eds-chute').checked = d.chute;
    checkTable($('eds-paper-checks'), result, true);
    var passN = result.checks.filter(function (c) { return c.pass; }).length;
    var sum = $('eds-model-sum');
    sum.textContent = 'Paper model: ' + passN + ' of ' + result.checks.length + ' requirements met · ' + fmtG(result.mass.loaded) +
      ' loaded · ' + Math.round(result.power.loaded) + ' W to hover · $' + Math.round(result.cost);
    sum.className = 'eds-model-sum ' + (result.pass ? 'is-pass' : 'is-fail');
  }

  function renderPrototype() {
    var paper = M.model(state.design, state.round);
    var built = M.test(state.design, state.round);
    var host = $('eds-bom');
    host.textContent = '';
    var table = el('table', 'eds-bom-table');
    var hr = el('tr');
    ['Part', 'On the drawing', 'As built', 'Cost'].forEach(function (h) { hr.appendChild(el('th', null, h)); });
    var th = el('thead'); th.appendChild(hr); table.appendChild(th);
    var body = el('tbody');
    built.parts.forEach(function (p) {
      var tr = el('tr', p.hidden ? 'is-hidden-mass' : '');
      tr.appendChild(el('td', null, p.label));
      tr.appendChild(el('td', 'eds-num', p.hidden ? '—' : fmtG(p.mass)));
      tr.appendChild(el('td', 'eds-num', fmtG(p.mass)));
      tr.appendChild(el('td', 'eds-num', p.cost ? '$' + p.cost : '—'));
      body.appendChild(tr);
    });
    var pack = el('tr');
    pack.appendChild(el('td', null, 'Supply pack (the brief)'));
    pack.appendChild(el('td', 'eds-num', fmtG(built.round.payload)));
    pack.appendChild(el('td', 'eds-num', fmtG(built.round.payload)));
    pack.appendChild(el('td', 'eds-num', '—'));
    body.appendChild(pack);
    table.appendChild(body);
    var tf = el('tfoot');
    var tot = el('tr');
    tot.appendChild(el('td', null, 'Take-off mass, with the ' + fmtG(M.DRONE.airframe) + ' drone'));
    tot.appendChild(el('td', 'eds-num', fmtG(paper.mass.loaded)));
    tot.appendChild(el('td', 'eds-num', fmtG(built.mass.loaded)));
    tot.appendChild(el('td', 'eds-num', '$' + Math.round(built.cost)));
    tf.appendChild(tot);
    table.appendChild(tf);
    host.appendChild(table);
    var extra = built.mass.loaded - paper.mass.loaded;
    $('eds-proto-sum').textContent = 'Building it added ' + Math.round(extra) + ' g the drawing never showed. Thrust-to-weight falls from ' +
      paper.twr.toFixed(2) + ' to ' + built.twr.toFixed(2) + ', and the battery would land with ' + Math.round(built.batteryLeft * 100) +
      ' % instead of ' + Math.round(paper.batteryLeft * 100) + ' %.';
  }

  function renderTest() {
    var host = $('eds-test-checks');
    var verdict = $('eds-verdict');
    var saveBtn = $('eds-save-candidate');
    if (!lastTest) {
      host.textContent = '';
      verdict.textContent = 'Press Run flight test. The test flies the prototype as built, not the drawing.';
      verdict.className = 'eds-verdict';
      saveBtn.hidden = true;
      return;
    }
    checkTable(host, lastTest, false);
    var failed = lastTest.checks.filter(function (c) { return !c.pass; });
    if (!failed.length) {
      var thin = lastTest.checks.filter(function (c) { return typeof c.value === 'number' && c.margin < 0.05 && c.id !== 'clearance'; });
      verdict.textContent = '✓ This prototype meets every requirement in round ' + lastTest.round.id + '.' +
        (thin.length ? ' Thin margins on: ' + thin.map(function (c) { return c.label.toLowerCase(); }).join(', ') + '. A heavier radio or a gust could tip it.' : '');
      verdict.className = 'eds-verdict is-pass';
    } else {
      verdict.textContent = '✗ Failed ' + failed.length + ' requirement' + (failed.length > 1 ? 's' : '') + ': ' +
        failed.map(function (c) { return c.label.toLowerCase(); }).join(', ') + '. Go to Iterate to see which levers move them.';
      verdict.className = 'eds-verdict is-fail';
    }
    saveBtn.hidden = false;
    var already = state.saved.some(function (x) { return x.round === state.round && JSON.stringify(x.design) === JSON.stringify(state.design); });
    saveBtn.disabled = already;
    saveBtn.textContent = already ? 'Saved as a candidate' : 'Save as a candidate for the decision matrix';
  }

  function renderIterate() {
    var r = state.round;
    var logHost = $('eds-log');
    logHost.textContent = '';
    var entries = state.log.filter(function (e) { return e.round === r; });
    if (!entries.length) {
      logHost.appendChild(el('p', 'eds-empty', 'No flight tests yet this round. Each test you run is written here, pass or fail.'));
    } else {
      var ol = el('ol', 'eds-log-list');
      entries.forEach(function (e, i) {
        var res = M.test(e.design, r);
        var li = el('li', res.pass ? 'is-pass' : 'is-fail');
        li.appendChild(el('strong', null, 'Test ' + (i + 1) + (res.pass ? ' ✓ passed' : ' ✗ failed')));
        li.appendChild(el('span', null, designSummary(e.design)));
        var bad = res.checks.filter(function (c) { return !c.pass; });
        if (bad.length) li.appendChild(el('span', 'eds-log-fail', 'Failed: ' + bad.map(function (c) { return c.label.toLowerCase() + ' (' + c.shown + ')'; }).join(', ')));
        ol.appendChild(li);
      });
      logHost.appendChild(ol);
    }

    var lev = $('eds-levers');
    lev.textContent = '';
    var current = M.test(state.design, r);
    var bad = current.checks.filter(function (c) { return !c.pass; });
    if (!bad.length) {
      lev.appendChild(el('p', null, 'Your current design meets this brief as built. Now make it better, not just passing: which margin is thinnest, and what would it cost to widen it?'));
    } else {
      var ul = el('ul', 'eds-lever-list');
      bad.forEach(function (c) {
        var li = el('li');
        li.appendChild(el('strong', null, c.label + ' (' + c.shown + ', needs ' + c.need + ')'));
        li.appendChild(el('span', null, LEVERS[c.id]));
        ul.appendChild(li);
      });
      lev.appendChild(ul);
    }

    renderMatrix();

    var next = $('eds-next-round');
    var passed = roundPassed(r);
    if (passed && r < M.ROUNDS.length) {
      next.hidden = false;
      next.textContent = 'Open the next field report: round ' + (r + 1) + ' →';
    } else {
      next.hidden = true;
    }
    var done = $('eds-finished');
    done.hidden = !(passed && r === M.ROUNDS.length);
  }

  function renderMatrix() {
    var host = $('eds-matrix');
    host.textContent = '';
    var cands = state.saved.filter(function (x) { return x.round === state.round; });
    var weights = $('eds-weights');
    weights.textContent = '';
    M.CRITERIA.forEach(function (c) {
      var lab = el('label', 'eds-weight');
      lab.appendChild(el('span', null, c.label));
      var inp = el('input');
      inp.type = 'range'; inp.min = 0; inp.max = 5; inp.step = 1; inp.value = state.weights[c.id];
      inp.setAttribute('aria-label', 'Weight for ' + c.label);
      var out = el('output', null, String(state.weights[c.id]));
      inp.addEventListener('input', function () {
        state.weights[c.id] = Number(inp.value);
        out.textContent = inp.value;
        save();
        renderMatrixTable();
      });
      lab.appendChild(inp);
      lab.appendChild(out);
      weights.appendChild(lab);
    });
    if (cands.length < 2) {
      host.appendChild(el('p', 'eds-empty', cands.length
        ? 'One candidate saved. Save at least one more passing design from the Test stage to compare them.'
        : 'Save two or more designs from the Test stage to compare them here.'));
    }
    renderMatrixTable();
  }

  function renderMatrixTable() {
    var host = $('eds-matrix');
    var cands = state.saved.filter(function (x) { return x.round === state.round; });
    var old = host.querySelector('table');
    if (old) old.remove();
    if (cands.length < 2) return;
    var tested = cands.map(function (c) { return M.test(c.design, state.round); });
    var rows = M.decisionMatrix(tested, state.weights);
    var best = rows.reduce(function (bi, row, i) { return row.total > rows[bi].total ? i : bi; }, 0);
    var table = el('table', 'eds-matrix-table');
    var hr = el('tr');
    hr.appendChild(el('th', null, 'Candidate'));
    M.CRITERIA.forEach(function (c) { hr.appendChild(el('th', null, c.label + ' ×' + state.weights[c.id])); });
    hr.appendChild(el('th', null, 'Weighted'));
    hr.appendChild(el('th', null, ''));
    var th = el('thead'); th.appendChild(hr); table.appendChild(th);
    var body = el('tbody');
    cands.forEach(function (c, i) {
      var tr = el('tr', (i === best && rows[i].total > 0 ? 'is-best ' : '') + (tested[i].pass ? '' : 'is-fail'));
      var name = el('td');
      name.appendChild(el('strong', null, c.name + (tested[i].pass ? '' : ' (fails)')));
      name.appendChild(el('span', 'eds-check-why', designSummary(c.design)));
      tr.appendChild(name);
      M.CRITERIA.forEach(function (cr) { tr.appendChild(el('td', 'eds-num', rows[i].scores[cr.id].toFixed(1))); });
      tr.appendChild(el('td', 'eds-num eds-total', rows[i].total.toFixed(2)));
      var act = el('td');
      var load = el('button', 'eds-mini', 'Load');
      load.type = 'button';
      load.addEventListener('click', function () { state.design = M.clampDesign(c.design); lastTest = null; save(); render(); });
      var del = el('button', 'eds-mini', 'Remove');
      del.type = 'button';
      del.addEventListener('click', function () { state.saved.splice(state.saved.indexOf(c), 1); save(); renderMatrix(); });
      act.appendChild(load); act.appendChild(del);
      tr.appendChild(act);
      body.appendChild(tr);
    });
    table.appendChild(body);
    host.appendChild(table);
  }

  function renderStrip() {
    var ev = M.model(state.design, state.round);
    $('eds-strip').textContent = designSummary(state.design) + '  ·  $' + Math.round(ev.cost) + ' of $' + ev.round.budget;
  }

  function render() {
    renderRounds();
    renderStages();
    renderStrip();
    if (state.stage === 'define') renderDefine();
    if (state.stage === 'model') renderModel();
    if (state.stage === 'prototype') renderPrototype();
    if (state.stage === 'test') renderTest();
    if (state.stage === 'iterate') renderIterate();
    if (!anim) scene(M.model(state.design, state.round));
    ['define', 'iterate'].forEach(function (k) {
      var ta = $('eds-note-' + k);
      if (ta && document.activeElement !== ta) ta.value = state.notes[k + state.round] || '';
    });
  }

  function setDesign(patch) {
    state.design = M.clampDesign(Object.assign({}, state.design, patch));
    lastTest = null;
    stopAnim();
    save();
    render();
  }

  function setStage(st) {
    if (STAGES.indexOf(st) === -1) return;
    state.stage = st;
    save();
    render();
  }

  function runTest() {
    var btn = $('eds-run-test');
    var result = M.test(state.design, state.round);
    btn.disabled = true;
    $('eds-test-status').textContent = 'Flying…';
    lastTest = null;
    renderTest();
    play(result, function () {
      btn.disabled = false;
      lastTest = result;
      state.log.push({ round: state.round, design: M.clampDesign(state.design) });
      if (state.log.length > 60) state.log.shift();
      if (result.pass && state.round < M.ROUNDS.length) state.unlocked = Math.max(state.unlocked, state.round + 1);
      save();
      $('eds-test-status').textContent = result.pass ? 'Test passed.' : 'Test failed.';
      renderRounds();
      renderTest();
    });
  }

  function init() {
    var root = document.querySelector('[data-eds-studio]');
    if (!root) return;
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.eds-stage-btn'));
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { setStage(b.getAttribute('data-stage')); });
      b.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        var nb = tabs[(i + k + tabs.length) % tabs.length];
        setStage(nb.getAttribute('data-stage'));
        nb.focus();
      });
    });
    document.querySelectorAll('[data-eds-go]').forEach(function (b) {
      b.addEventListener('click', function () { setStage(b.getAttribute('data-eds-go')); });
    });
    $('eds-thickness').addEventListener('input', function (e) { setDesign({ thickness: Number(e.target.value) }); });
    $('eds-height').addEventListener('input', function (e) { setDesign({ height: Number(e.target.value) }); });
    $('eds-foam').addEventListener('change', function (e) { setDesign({ foam: e.target.checked }); });
    $('eds-chute').addEventListener('change', function (e) { setDesign({ chute: e.target.checked }); });
    $('eds-run-test').addEventListener('click', runTest);
    $('eds-save-candidate').addEventListener('click', function () {
      var n = state.saved.filter(function (x) { return x.round === state.round; }).length;
      state.saved.push({ name: 'Design ' + String.fromCharCode(65 + n % 26), round: state.round, design: M.clampDesign(state.design) });
      if (state.saved.length > 12) state.saved.shift();
      save();
      renderTest();
    });
    $('eds-next-round').addEventListener('click', function () {
      state.round = Math.min(M.ROUNDS.length, state.round + 1);
      state.unlocked = Math.max(state.unlocked, state.round);
      state.stage = 'define';
      lastTest = null;
      save();
      render();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('eds-reset').addEventListener('click', function () {
      if (!window.confirm('Start the studio over? This clears your tests, candidates and notes on this computer.')) return;
      stopAnim();
      try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ }
      state = load();
      lastTest = null;
      render();
    });
    ['define', 'iterate'].forEach(function (k) {
      var ta = $('eds-note-' + k);
      if (ta) ta.addEventListener('input', function () { state.notes[k + state.round] = ta.value.slice(0, 4000); save(); });
    });
    render();
  }

  /* Practice problems: numeric answers with a rounding allowance. */
  function initPractice() {
    document.querySelectorAll('[data-eds-problem]').forEach(function (box) {
      var input = box.querySelector('.cl-ans-input');
      var btn = box.querySelector('.cl-check-btn');
      var fb = box.querySelector('.cl-feedback');
      var hint = box.querySelector('.cl-hint');
      var answer = Number(box.getAttribute('data-answer'));
      var tol = Number(box.getAttribute('data-tol')) || 0.01;
      function check() {
        var v = parseFloat(String(input.value).replace(',', '.').replace(/[^0-9.\-]/g, ''));
        if (!Number.isFinite(v)) { fb.textContent = 'Type a number first.'; fb.className = 'cl-feedback err'; return; }
        if (Math.abs(v - answer) <= tol) {
          fb.textContent = '✓ Correct (' + answer + ')';
          fb.className = 'cl-feedback ok';
          if (hint) hint.hidden = false;
        } else {
          fb.textContent = '✗ Not yet. Check the hint.';
          fb.className = 'cl-feedback err';
          if (hint) hint.hidden = false;
        }
      }
      btn.addEventListener('click', check);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
    });
  }

  function boot() { initPractice(); init(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
