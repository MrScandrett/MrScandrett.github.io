/* jam-scenes.js: draws the instrument in each lesson's opening sandbox and makes it move when it is played.
 *
 * Canvas only: instrument-jam.js owns the buttons, sound and input, and tells the scene what just happened.
 *   var scene = JamScenes.create(board);
 *   scene.set({ surface, art, strings, frets, gauges });   // what to draw; call again when the layout changes
 *   scene.pluck(lane, loudness, semis) / hold(lane, semis, effort) / release(lane) / bend(lane, px) / damp()
 *   scene.grip(frets) · pick(x, y) · press(keyIds, effort) · tine(element, on) · drum(element, loudness, dx, dy) · step(n)
 * neck() is the pure geometry, shared with instrument-jam.js so a drawn fret and a touched fret are the same place:
 * frets sit where a real maker puts them, each 1 - 2^(-n/12) of the way from nut to bridge.
 * The still picture is painted once per size; frames only run while something is moving.
 * Tests: tests/instrument-jam.test.mjs
 */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ geometry, as fractions of the picture */
  function neck(kind, lanes, narrow) {
    var G = {
      strum: { nut: .05, length: .87, top: .40, end: .50 },
      solo: { nut: .05, length: narrow ? 2.7 : 1.86, top: .74, end: .86 },
      bow: narrow ? { nut: .1, length: 2, top: .62, end: .74 } : { nut: .075, length: .86, top: .5, end: .6 }
    }[kind];
    var g = { nut: G.nut, length: G.length, bridge: G.nut + G.length, lanes: lanes };
    g.x = function (semis) { return g.nut + g.length * (1 - Math.pow(2, -semis / 12)); };
    g.semis = function (x) { return -12 * Math.log2(Math.max(.05, 1 - (x - g.nut) / g.length)); };
    g.gap = function (x) { return (G.top + (G.end - G.top) * Math.max(0, Math.min(1, (x - g.nut) / g.length))) / Math.max(1, lanes - 1); };
    g.y = function (lane, x) { return .5 + (lane - (lanes - 1) / 2) * g.gap(x); };
    g.lane = function (x, y) { return (y - .5) / g.gap(x) + (lanes - 1) / 2; };   // 1.5 is halfway between the second and third strings
    return g;
  }

  /* ------------------------------------------------------------------ paint helpers */
  var TAU = Math.PI * 2;
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function linear(g, x0, y0, x1, y1, colors) {
    var l = g.createLinearGradient(x0, y0, x1, y1);
    colors.forEach(function (c, i) { l.addColorStop(Array.isArray(c) ? c[0] : i / (colors.length - 1), Array.isArray(c) ? c[1] : c); });
    return l;
  }
  function radial(g, x, y, r0, r1, colors) {
    var l = g.createRadialGradient(x, y, r0, x, y, r1);
    colors.forEach(function (c, i) { l.addColorStop(Array.isArray(c) ? c[0] : i / (colors.length - 1), Array.isArray(c) ? c[1] : c); });
    return l;
  }
  function disc(g, x, y, r, fill, ry) { g.beginPath(); g.ellipse(x, y, r, ry == null ? r : ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); }
  function ring(g, x, y, r, stroke, width, ry) { g.beginPath(); g.ellipse(x, y, r, ry == null ? r : ry, 0, 0, TAU); g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  function line(g, x0, y0, x1, y1, stroke, width) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  function box(g, x, y, w, h, r, fill) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); }
  function shadowed(g, blur, dy, draw) { g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = blur; g.shadowOffsetY = dy; draw(); g.restore(); }
  /** Wood grain over a rectangle (clip first). `tight` is how many lines per 100 px; `wave` how far they wander. */
  function wood(g, x, y, w, h, colors, o) {
    o = o || {};
    var r = rng(o.seed || 7), across = o.upright ? w : h, along = o.upright ? h : w;
    g.fillStyle = o.upright ? linear(g, x, y, x + w, y, colors) : linear(g, x, y, x, y + h, colors);
    g.fillRect(x, y, w, h);
    var n = Math.round(across / 100 * (o.tight || 28)), dark = o.line || '60,30,10';
    for (var i = 0; i < n; i++) {
      var at = (i + r()) / n * across, phase = r() * TAU, bend = (o.wave == null ? 2 : o.wave) * (.4 + r()), k = 1 + r() * 1.6;
      g.beginPath();
      for (var s = 0; s <= 12; s++) {
        var a = s / 12 * along, b = at + Math.sin(phase + s / 12 * k * 3 + at / across * 4) * bend;
        if (o.upright) g[s ? 'lineTo' : 'moveTo'](x + b, y + a); else g[s ? 'lineTo' : 'moveTo'](x + a, y + b);
      }
      g.strokeStyle = 'rgba(' + dark + ',' + (.04 + r() * (o.strong || .16)).toFixed(3) + ')';
      g.lineWidth = .5 + r() * 1.3;
      g.stroke();
    }
  }
  function backdrop(g, w, h, warm) {
    g.fillStyle = radial(g, w * .5, h * .35, 0, Math.max(w, h) * .75, warm || ['#4a3a30', '#241b17', '#0e0b0a']);
    g.fillRect(0, 0, w, h);
  }
  function clipped(g, path, draw) { g.save(); path(); g.clip(); draw(); g.restore(); }

  /* ------------------------------------------------------------------ guitars and ukuleles */
  var LUTHIER = {
    steel: { top: ['#e2b878', '#f0cf96', '#dcae6c'], line: '130,70,20', board: ['#2d1a12', '#46291b', '#25150e'], join: 14, guard: '#2a1410', dots: true, bindings: ['#2b140b', '#f2e6cd'] },
    nylon: { top: ['#b9682f', '#d08545', '#a85a27'], line: '80,30,10', board: ['#17110f', '#2a201c', '#120d0b'], join: 12, mosaic: true, bindings: ['#2b140b', '#7a3a1c'] },
    uke: { top: ['#8d4a1f', '#b9702f', '#7c3e18'], line: '60,22,6', board: ['#3a2115', '#543222', '#2c180f'], join: 12, frets: 15, hole: .8, wild: true, dots: true, bindings: ['#2b140b', '#ead9b5'] },
    electric: { solid: ['#8fd4c8', '#5fb0a6', '#3a857e'], board: ['#a8713c', '#c99250', '#9b6531'], join: 17, frets: 21, guard: '#f4f1e8', dots: true },
    rock: { solid: ['#d8352a', '#9c1512', '#4d0706'], board: ['#2d1a12', '#46291b', '#25150e'], join: 17, frets: 22, guard: '#151515', dots: true, hum: true }
  };
  LUTHIER.twelve = LUTHIER.steel; LUTHIER.baritone = LUTHIER.uke;

  function drawFretboard(g, w, h, geo, K, from, to, span) {
    var x0 = geo.nut * w, xEnd = Math.min(w + 4, geo.x(to) * w);
    function edge(x, side) { return (geo.y(side < 0 ? 0 : geo.lanes - 1, x / w) + side * span) * h; }
    function path() { g.beginPath(); g.moveTo(x0, edge(x0, -1)); g.lineTo(xEnd, edge(xEnd, -1)); g.lineTo(xEnd, edge(xEnd, 1)); g.lineTo(x0, edge(x0, 1)); g.closePath(); }
    shadowed(g, 14, 5, function () { path(); g.fillStyle = K.board[0]; g.fill(); });
    clipped(g, path, function () { wood(g, x0, edge(xEnd, -1), xEnd - x0, edge(xEnd, 1) - edge(xEnd, -1), K.board, { seed: 31, tight: 34, line: '0,0,0', strong: .3 }); });
    if (K.dots) [3, 5, 7, 9, 12, 15, 17, 19].forEach(function (f) {
      if (f > to) return;
      var x = (geo.x(f - 1) + geo.x(f)) / 2 * w, r = Math.min(h * .022, (geo.x(f) - geo.x(f - 1)) * w * .22);
      (f === 12 ? [-.14, .14] : [0]).forEach(function (o) { disc(g, x, h * (.5 + o * (edge(x, 1) - edge(x, -1)) / h), r, radial(g, x - r * .3, h * .5 - r * .3, 0, r * 1.3, ['#fffdf4', '#d9dbd0', '#b9c4bd'])); });
    });
    for (var f = 1; f <= to; f++) {
      var x = geo.x(f) * w, t = Math.max(1.6, Math.min(4, (geo.x(f) - geo.x(f - 1)) * w * .07));
      line(g, x + t * .8, edge(x, -1), x + t * .8, edge(x, 1), 'rgba(0,0,0,.45)', t);
      line(g, x, edge(x, -1), x, edge(x, 1), linear(g, 0, edge(x, -1), 0, edge(x, 1), ['#b7b2a6', '#fffef6', '#a59f92', '#efeadc', '#8f897c']), t);
    }
    var nut = Math.max(5, w * .008);
    box(g, x0 - nut, edge(x0, -1) - 1, nut, edge(x0, 1) - edge(x0, -1) + 2, 2, linear(g, x0 - nut, 0, x0, 0, ['#cfc4a8', '#fff9e8', '#d8ccb0']));
    // the start of the headstock
    clipped(g, function () { g.beginPath(); g.moveTo(0, edge(x0, -1) - h * .05); g.lineTo(x0 - nut, edge(x0, -1)); g.lineTo(x0 - nut, edge(x0, 1)); g.lineTo(0, edge(x0, 1) + h * .05); g.closePath(); }, function () {
      wood(g, 0, 0, x0, h, K.solid ? ['#c99250', '#dcab69', '#b57d3f'] : ['#4a2614', '#69381d', '#3c1e0f'], { seed: 5, tight: 24 });
    });
  }

  function drawGuitar(g, w, h, geo, art) {
    var K = LUTHIER[art] || LUTHIER.steel, frets = K.frets || (art === 'nylon' ? 19 : 20), cy = h / 2;
    var join = geo.x(K.join) * w, end = geo.x(frets) * w, bridge = geo.bridge * w, r = rng(3);
    backdrop(g, w, h);
    function body() {
      g.beginPath();
      if (K.solid) {                                    // two horns reach past the join
        g.moveTo(w + 20, -20); g.lineTo(join + w * .1, -20);
        g.bezierCurveTo(join - w * .12, h * .03, join - w * .07, h * .23, join + w * .02, h * .24);
        g.lineTo(join + w * .03, h * .76);
        g.bezierCurveTo(join - w * .02, h * .78, join - w * .05, h * .97, join + w * .12, h + 20);
        g.lineTo(w + 20, h + 20);
      } else {                                          // the shoulders run down to the neck
        g.moveTo(w + 20, -20); g.lineTo(join + w * .1, -20);
        g.bezierCurveTo(join + w * .03, h * .02, join, h * .12, join, h * .26);
        g.lineTo(join, h * .74);
        g.bezierCurveTo(join, h * .88, join + w * .03, h * .98, join + w * .1, h + 20);
        g.lineTo(w + 20, h + 20);
      }
      g.closePath();
    }
    shadowed(g, 24, 8, function () { body(); g.fillStyle = '#1b0d06'; g.fill(); });
    clipped(g, body, function () {
      if (K.solid) {
        g.fillStyle = radial(g, w * .78, h * .42, 0, w * .42, K.solid); g.fillRect(0, 0, w, h);
      } else {
        wood(g, join - 10, 0, w - join + 20, h, K.top, { seed: 11, tight: K.wild ? 22 : 46, wave: K.wild ? 9 : 1.2, line: K.line, strong: K.wild ? .3 : .17 });
        g.fillStyle = radial(g, w * .8, h * .4, h * .2, w * .4, ['rgba(255,240,200,.16)', 'rgba(255,220,160,0)', 'rgba(60,20,0,.3)']); g.fillRect(0, 0, w, h);
      }
      // lacquer: one soft window reflection
      g.globalAlpha = .13; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * .83, 0); g.lineTo(w * .9, 0); g.lineTo(w * .74, h); g.lineTo(w * .67, h); g.fill(); g.globalAlpha = 1;
    });
    if (K.bindings) { body(); g.strokeStyle = K.bindings[1]; g.lineWidth = 7; g.stroke(); g.strokeStyle = K.bindings[0]; g.lineWidth = 2.5; g.stroke(); }

    if (K.solid) {
      shadowed(g, 8, 3, function () {
        g.beginPath(); g.moveTo(end - w * .02, h * .24); g.lineTo(bridge - w * .05, h * .2);
        g.bezierCurveTo(bridge - w * .02, h * .5, bridge - w * .04, h * .8, bridge - w * .09, h * .96);
        g.bezierCurveTo(end + w * .06, h * .9, end + w * .02, h * .86, end - w * .02, h * .78); g.closePath();
        g.fillStyle = K.guard; g.fill();
      });
      (K.hum ? [[.12, 2], [.62, 2]] : [[.1, 1], [.4, 1], [.72, 1]]).forEach(function (p) {
        var px = end + (bridge - end) * p[0] + w * .012, pw = w * (K.hum ? .042 : .022), top = geo.y(0, px / w) * h - h * .045, ph = h - 2 * top;
        shadowed(g, 5, 2, function () { box(g, px, top, pw, ph, K.hum ? 4 : pw / 2, K.hum ? linear(g, px, 0, px + pw, 0, ['#777', '#f1f1ef', '#a5a5a2', '#e2e2df']) : '#fbf8ee'); });
        for (var q = 0; q < p[1]; q++) for (var s = 0; s < geo.lanes; s++) {
          var qx = px + pw * (p[1] === 1 ? .5 : .28 + q * .44), qy = geo.y(s, qx / w) * h;
          disc(g, qx, qy, Math.max(2, w * .0042), radial(g, qx - 1, qy - 1, 0, w * .005, ['#fff', '#9a9a96', '#555']));
        }
      });
      for (var k = 0; k < 2; k++) { var kx = bridge + w * .005 + k * w * .035, ky = h * (.87 + k * .03); shadowed(g, 6, 3, function () { disc(g, kx, ky, h * .045, radial(g, kx - 4, ky - 4, 1, h * .05, ['#fff', '#cfcabb', '#8f8a7d'])); }); line(g, kx, ky, kx + h * .02, ky - h * .035, '#333', 2); }
    } else {
      var hr = Math.min(h * .29, geo.length * w * .105) * (K.hole || 1), hx = end + hr * .86;
      if (K.guard) {
        shadowed(g, 4, 2, function () { g.beginPath(); g.moveTo(hx - hr * .6, cy + hr * 1.12); g.bezierCurveTo(hx + hr * .2, cy + hr * 1.5, hx + hr * 1.1, cy + hr * .9, hx + hr * 1.26, cy + hr * .25); g.bezierCurveTo(hx + hr * 2.2, cy + hr * 1.2, hx + hr * 1.5, h * .97, hx + hr * .4, h * .96); g.bezierCurveTo(hx - hr * .3, h * .94, hx - hr * .7, cy + hr * 1.5, hx - hr * .6, cy + hr * 1.12); g.fillStyle = linear(g, hx, cy, hx + hr, h, ['#3b1c12', '#160a07', '#4a2416']); g.fill(); });
      }
      // rosette, then the hole itself: you can just see the far side of the body
      for (var q2 = 0; q2 < 5; q2++) ring(g, hx, cy, hr * (1.08 + q2 * .045), ['#1b0f09', '#e9dcc0', K.mosaic ? '#7d2a1a' : '#1b0f09', '#e9dcc0', '#1b0f09'][q2], hr * .04);
      if (K.mosaic) for (var m = 0; m < 72; m++) { var an = m / 72 * TAU; disc(g, hx + Math.cos(an) * hr * 1.17, cy + Math.sin(an) * hr * 1.17, hr * .018, ['#e9c46a', '#2f6f4f', '#f1ead6'][m % 3]); }
      disc(g, hx, cy, hr, radial(g, hx - hr * .25, cy + hr * .35, hr * .1, hr, ['#4a2b18', '#24130b', '#080403']));
      g.save(); g.beginPath(); g.arc(hx, cy, hr, 0, TAU); g.clip(); g.shadowColor = '#000'; g.shadowBlur = hr * .3; g.shadowOffsetX = hr * .08; g.shadowOffsetY = hr * .12; ring(g, hx, cy, hr + 3, '#2a1509', 8); g.restore();
    }
    drawFretboard(g, w, h, geo, K, 0, frets, .045);

    // bridge
    var top = geo.y(0, geo.bridge) * h, bot = h - top, bw = Math.max(10, w * .026);
    if (K.solid) {
      shadowed(g, 6, 3, function () { box(g, bridge - bw * .5, top - h * .04, bw * 1.5, bot - top + h * .08, 4, linear(g, bridge - bw, 0, bridge + bw, 0, ['#8c8c88', '#f6f6f3', '#b8b8b4', '#e7e7e3'])); });
      for (var s2 = 0; s2 < geo.lanes; s2++) box(g, bridge - bw * .3, geo.y(s2, geo.bridge) * h - h * .025, bw * .9, h * .05, 2, linear(g, 0, geo.y(s2, geo.bridge) * h - h * .025, 0, geo.y(s2, geo.bridge) * h + h * .025, ['#fff', '#8d8d88', '#c9c9c4']));
    } else {
      shadowed(g, 8, 3, function () {
        g.beginPath(); g.moveTo(bridge - bw * .6, top - h * .06); g.quadraticCurveTo(bridge + bw * .5, top - h * .16, bridge + bw * 1.2, top - h * .06);
        g.lineTo(bridge + bw * 1.2, bot + h * .06); g.quadraticCurveTo(bridge + bw * .5, bot + h * .16, bridge - bw * .6, bot + h * .06); g.closePath();
        g.fillStyle = linear(g, bridge - bw, 0, bridge + bw, 0, ['#1d100b', '#4b2c1c', '#24140d']); g.fill();
      });
      box(g, bridge - bw * .12, top - h * .03, Math.max(3, bw * .22), bot - top + h * .06, 2, '#fbf4df');
      for (var s3 = 0; s3 < geo.lanes; s3++) {
        var by = geo.y(s3, geo.bridge) * h;
        if (art === 'nylon' || art === 'uke' || art === 'baritone') box(g, bridge + bw * .45, by - 3, bw * .45, 6, 2, '#efe6cf');
        else disc(g, bridge + bw * .7, by, Math.max(2.5, bw * .18), radial(g, bridge + bw * .65, by - 1, 0, bw * .2, ['#fffdf2', '#c9bfa5']));
      }
    }
  }

  function drawSoloNeck(g, w, h, geo, art, frets) {
    var K = LUTHIER[art] || LUTHIER.steel;
    backdrop(g, w, h);
    drawFretboard(g, w, h, geo, K, 0, frets + 1, .055);
  }

  /* ------------------------------------------------------------------ violin, viola, cello */
  var VARNISH = { violin: ['#8e3d12', '#c8692a', '#7d3410'], viola: ['#6f2c0f', '#a9521f', '#5f250c'], cello: ['#7c3414', '#b55b22', '#54200b'] };
  function drawViolin(g, w, h, geo, art, narrow) {
    var V = VARNISH[art] || VARNISH.violin, join = narrow ? w * .74 : geo.x(8.6) * w, cy = h / 2;
    backdrop(g, w, h, ['#43322c', '#1e1614', '#0b0808']);
    function body() {
      g.beginPath(); g.moveTo(w + 30, -30); g.lineTo(join + w * .09, -30);
      g.bezierCurveTo(join + w * .02, h * .03, join, h * .2, join, h * .34); g.lineTo(join, h * .66);
      g.bezierCurveTo(join, h * .8, join + w * .02, h * .97, join + w * .09, h + 30); g.lineTo(w + 30, h + 30); g.closePath();
    }
    shadowed(g, 24, 8, function () { body(); g.fillStyle = '#1b0d06'; g.fill(); });
    clipped(g, body, function () {
      wood(g, join, 0, w - join, h, V, { seed: 19, tight: 40, wave: 1.5, line: '70,20,0', strong: .22 });
      g.fillStyle = linear(g, 0, 0, 0, h, ['rgba(30,5,0,.5)', 'rgba(255,190,110,.28)', 'rgba(255,170,90,.1)', 'rgba(30,5,0,.55)']); g.fillRect(0, 0, w, h);
    });
    body(); g.strokeStyle = '#3a1406'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#e0a868'; g.lineWidth = 1.5; g.stroke();   // the black and white purfling line
    // f-holes: both curl toward the bridge feet
    if (!narrow) [-1, 1].forEach(function (side) {
      var fx = geo.x(37) * w, fy = cy + side * h * .39, s = h * .0085;
      g.save(); g.translate(fx, fy); g.scale(s * 1.35, s * side * .62); g.fillStyle = '#150703'; g.strokeStyle = '#150703'; g.lineWidth = 3.4; g.lineCap = 'round';
      g.beginPath(); g.arc(-21, 7, 4.6, 0, TAU); g.arc(21, -7, 5.4, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(-21, 2.5); g.bezierCurveTo(-31, -2, -27, -13, -12, -9); g.bezierCurveTo(2, -5, -2, 5, 12, 9); g.bezierCurveTo(27, 13, 31, 2, 21, -2.5); g.stroke(); g.restore();
    });
    // ebony fingerboard, rounded so it catches a line of light
    var x0 = geo.nut * w, xEnd = narrow ? w * .86 : geo.x(30) * w;
    function board() { var a = geo.y(0, geo.nut) * h - h * .085, b = geo.y(0, xEnd / w) * h - h * .085; g.beginPath(); g.moveTo(x0, a); g.lineTo(xEnd, b); g.quadraticCurveTo(xEnd + h * .05, cy, xEnd, h - b); g.lineTo(x0, h - a); g.closePath(); }
    shadowed(g, 18, 9, function () { board(); g.fillStyle = '#0c0a0a'; g.fill(); });
    clipped(g, board, function () {
      wood(g, x0, 0, xEnd - x0 + h * .05, h, ['#0d0b0b', '#2b2626', '#100d0d'], { seed: 23, tight: 40, line: '0,0,0', strong: .4 });
      g.fillStyle = linear(g, 0, h * .2, 0, h * .8, ['rgba(255,255,255,0)', 'rgba(255,255,255,.12)', 'rgba(255,255,255,0)']); g.fillRect(x0, 0, xEnd, h);
    });
    var na = geo.y(0, geo.nut) * h - h * .085;
    clipped(g, function () { g.beginPath(); g.moveTo(0, na - h * .03); g.lineTo(x0, na); g.lineTo(x0, h - na); g.lineTo(0, h - na + h * .03); g.closePath(); }, function () { wood(g, 0, 0, x0, h, V, { seed: 9, tight: 26 }); });
    box(g, x0 - 6, na - 1, 7, h - 2 * na + 2, 2, linear(g, x0 - 6, 0, x0, 0, ['#000', '#4a4444', '#111']));
    if (narrow) return;
    // maple bridge, then the tailpiece
    var bx = geo.bridge * w, t = geo.y(0, geo.bridge) * h;
    shadowed(g, 8, 4, function () { box(g, bx + w * .035, t - h * .03, w * .05, h - 2 * t + h * .06, 10, linear(g, 0, t, 0, h - t, ['#0b0909', '#3d3635', '#0b0909'])); });
    shadowed(g, 7, 4, function () { box(g, bx - 5, t - h * .055, 11, h - 2 * t + h * .11, 4, linear(g, bx - 5, 0, bx + 6, 0, ['#b98747', '#f0cf98', '#a06f33'])); });
  }
  /** The bow crosses every string but leans onto one. `at` -1 (frog) to 1 (tip) is how much hair has gone by. */
  function drawBow(g, w, h, geo, at, lane, narrow, lifted) {
    var x = narrow ? w * .9 : (geo.x(30) * .42 + geo.bridge * .58) * w, y = geo.y(lane, x / w) * h, long = h * 1.9;
    g.save(); g.translate(x, y); g.rotate((lane - (geo.lanes - 1) / 2) * .05); g.translate(lifted ? 10 : 0, at * h * .55);
    g.globalAlpha = lifted ? .55 : 1;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.shadowOffsetX = lifted ? 14 : 6; g.shadowOffsetY = 4;
    g.fillStyle = linear(g, -5, 0, 5, 0, ['#d9d1bb', '#fffef6', '#e6dfca']); g.fillRect(-5, -long / 2, 10, long); g.restore();
    for (var i = -2; i <= 2; i++) line(g, i * 2, -long / 2, i * 2, long / 2, 'rgba(120,105,75,.35)', .6);
    g.beginPath(); g.moveTo(15, -long / 2); g.quadraticCurveTo(8, 0, 15, long / 2); g.strokeStyle = linear(g, 9, 0, 18, 0, ['#4a1606', '#b1521f', '#57190a']); g.lineWidth = 7; g.stroke();
    g.restore();
  }

  /* ------------------------------------------------------------------ strings */
  function stringColor(lane, lanes, art) {
    if (/uke|baritone/.test(art)) return { body: '#f5f1e6', shade: 'rgba(160,150,130,.8)', wound: false };
    if (/violin|viola|cello/.test(art)) return { body: '#e6e2da', shade: '#8d8880', wound: lane < 3 };
    if (art === 'nylon') return lane < 3 ? { body: '#d7d3c8', shade: '#807b70', wound: true } : { body: '#fbf7ea', shade: 'rgba(170,160,140,.8)', wound: false };
    return lane < 4 && lanes === 6 ? { body: /electric|rock/.test(art) ? '#dfe1e2' : '#dfae6a', shade: /electric|rock/.test(art) ? '#74797d' : '#7e4f1f', wound: true } : { body: '#f4f5f5', shade: '#83898d', wound: false };
  }

  /* ------------------------------------------------------------------ horns. Everything in a 1000 × 380 box. */
  function tube(g, pts, palette) {
    for (var k = 0; k < palette.length; k++) {
      var f = 1 - k / palette.length, left = [], right = [];
      for (var i = 0; i < pts.length; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, p = pts[i];
        var nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = p[2] * f, oy = -p[2] * .34 * (1 - f), ox = -p[2] * .12 * (1 - f);
        left.push([p[0] + nx * r + ox, p[1] + ny * r + oy]); right.unshift([p[0] - nx * r + ox, p[1] - ny * r + oy]);
      }
      g.beginPath(); left.concat(right).forEach(function (q, n) { g[n ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath();
      if (!k) { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 9; }
      g.fillStyle = palette[k]; g.fill();
      if (!k) g.restore();
    }
  }
  /** Smooth points through [x, y, radius] stops (Catmull–Rom). */
  function path(stops) {
    var out = [];
    for (var i = 0; i < stops.length - 1; i++) {
      var p = [stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(stops.length - 1, i + 2)]];
      for (var t = 0; t < 1; t += 1 / 18) out.push([0, 1, 2].map(function (d) {
        var a = p[0][d], b = p[1][d], c = p[2][d], e = p[3][d];
        return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t);
      }));
    }
    out.push(stops[stops.length - 1]);
    return out;
  }
  var BRASS = ['#5d3906', '#85560f', '#a8731a', '#c48d28', '#d9a63c', '#e9be5c', '#f6d889', '#fff0bd'];
  var SILVER = ['#4b5157', '#747b82', '#979ea5', '#b4bac0', '#cdd2d6', '#e1e5e8', '#f2f4f5', '#ffffff'];
  var BLACKWOOD = ['#050505', '#101010', '#1a1a1b', '#252527', '#313134', '#424246', '#5d5d63', '#85858c'];
  function bell(g, x, y, rx, ry, colors) {
    disc(g, x, y, rx, linear(g, x, y - ry, x, y + ry, [colors[6], colors[3], colors[0]]), ry);
    disc(g, x, y, rx * .86, radial(g, x + rx * .2, y, 2, ry, ['#0b0602', colors[0], colors[2], colors[4]]), ry * .93);
    ring(g, x, y, rx, colors[7], 2.5, ry);
  }
  var HORNS = {
    // `keys` runs along the body: [start x, end x, centre y]
    alto: { neck: [[42, 222, 9], [90, 205, 10], [150, 150, 12], [196, 104, 14], [248, 100, 17]], body: [[256, 104, 19], [420, 108, 25], [620, 112, 33], [800, 118, 42], [880, 142, 48], [905, 200, 52], [868, 258, 55], [770, 280, 58], [660, 272, 63], [580, 252, 74], [520, 232, 96]], bell: [514, 230, 25, 104], keys: [300, 772, 107], mouth: [34, 226, .3] },
    tenor: { neck: [[30, 190, 10], [78, 196, 11], [118, 166, 12], [142, 112, 14], [186, 84, 16], [236, 92, 19]], body: [[244, 96, 21], [420, 102, 28], [630, 108, 37], [820, 116, 47], [905, 144, 53], [930, 206, 57], [890, 268, 60], [780, 290, 63], [660, 280, 69], [576, 258, 81], [510, 234, 104]], bell: [504, 232, 27, 112], keys: [290, 790, 102], mouth: [22, 188, -.1] },
    soprano: { neck: [[60, 190, 8], [130, 190, 9], [200, 190, 11]], body: [[200, 190, 13], [420, 190, 21], [640, 190, 30], [800, 190, 38], [880, 190, 52], [935, 190, 86]], bell: [938, 190, 22, 92], keys: [240, 770, 190], mouth: [50, 190, 0] },
    clarinet: { body: [[150, 190, 21], [400, 190, 22], [700, 190, 23], [820, 190, 30], [900, 190, 46], [940, 190, 62]], bell: [942, 190, 15, 66], mouth: [140, 190, 0], skin: BLACKWOOD },
    flute: { body: [[70, 190, 20], [400, 190, 20], [940, 190, 20]], skin: SILVER },
    trumpet: {}
  };
  var LAYOUT = {   // where each fingering key sits: along the keys line 0..1, sideways px, size
    octave: [.0, 52, 11], L1: [.1, 0, 15], bis: [.165, 0, 8], L2: [.23, 0, 15], L3: [.36, 0, 15], Gsharp: [.43, 34, 10], lowCsharp: [.47, 50, 9], lowB: [.51, 38, 9], lowBflat: [.515, 60, 9],
    palmD: [.06, -42, 10], palmEflat: [.12, -50, 10], palmF: [.18, -42, 10], highE: [.5, -48, 9], sideBflat: [.62, -50, 9],
    R1: [.6, 0, 15], R2: [.73, 0, 15], R3: [.86, 0, 15], Eflat: [.95, 36, 10], lowC: [.985, 56, 10]
  };
  function mouthpiece(g, m, long) {
    g.save(); g.translate(m[0], m[1]); g.rotate(-m[2]);
    g.beginPath(); g.moveTo(-34, 5); g.lineTo(34, -15); g.lineTo(34, 15); g.lineTo(-30, 10); g.closePath(); g.fillStyle = linear(g, 0, -14, 0, 14, ['#66666b', '#1a1a1c', '#000']); g.fill();
    g.beginPath(); g.moveTo(-32, 9); g.lineTo(26, 17); g.lineTo(26, 12); g.lineTo(-30, 8); g.closePath(); g.fillStyle = '#e8cf8c'; g.fill();   // the reed
    box(g, 4, -14, 20, 31, 3, linear(g, 0, -14, 0, 16, SILVER.slice().reverse()));
    if (long) box(g, 34, -17, 16, 34, 2, '#c9a06a');
    g.restore();
  }
  function keySpot(H, id) { var l = LAYOUT[id]; return [H.keys[0] + (H.keys[1] - H.keys[0]) * l[0], H.keys[2] + l[1], l[2]]; }
  function pearl(g, x, y, r, down, main) {
    g.save(); if (!down) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.shadowOffsetY = 4; }
    disc(g, x, y, r + 4, radial(g, x - r * .4, y - r * .5, 1, r * 1.7, down ? ['#b98a2b', '#7a5210', '#4e3206'] : ['#fff0bd', '#d9a63c', '#7d530f'])); g.restore();
    if (down) { ring(g, x, y, r + 8, 'rgba(90,190,255,.95)', 4); disc(g, x, y, r, radial(g, x, y, 0, r, ['#d4f0ff', '#8fd0f5', '#4b9fd6'])); }
    else disc(g, x, y, r, main ? radial(g, x - r * .3, y - r * .4, 0, r * 1.3, ['#ffffff', '#f1ebe6', '#dfe6ea', '#b9b3b4']) : radial(g, x - r * .3, y - r * .4, 0, r * 1.4, BRASS.slice(3).reverse()));
  }
  function drawHorn(g, art) {
    var H = HORNS[art] || HORNS.alto, skin = H.skin || BRASS, i;
    if (art === 'trumpet') {
      tube(g, path([[70, 150, 8], [300, 150, 8], [640, 150, 9], [735, 152, 9], [775, 195, 10], [735, 238, 10], [620, 240, 10], [560, 240, 10]]), BRASS);
      tube(g, path([[420, 240, 11], [300, 240, 11], [225, 236, 12], [190, 195, 12], [225, 152, 13], [300, 120, 13], [520, 112, 14], [740, 112, 17], [850, 112, 34], [905, 112, 62], [935, 112, 96]]), BRASS);
      bell(g, 938, 112 + 6, 22, 100, BRASS);
      tube(g, path([[34, 150, 19], [46, 150, 14], [70, 150, 8], [100, 150, 7]]), SILVER);
      for (i = 0; i < 3; i++) tube(g, [[438 + i * 58, 96, 23], [438 + i * 58, 180, 23], [438 + i * 58, 296, 23]], SILVER);
      for (i = 0; i < 3; i++) { box(g, 411 + i * 58, 88, 54, 14, 4, linear(g, 411 + i * 58, 0, 465 + i * 58, 0, BRASS)); box(g, 413 + i * 58, 290, 50, 16, 6, linear(g, 413 + i * 58, 0, 463 + i * 58, 0, BRASS)); }
      return;
    }
    if (H.neck) tube(g, path(H.neck), skin);
    if (H.neck) { var c = H.neck[1]; box(g, c[0] - 22, c[1] - 13, 24, 26, 4, '#b98f5c'); }
    tube(g, path(H.body), skin);
    if (H.bell) bell(g, H.bell[0], H.bell[1], H.bell[2], H.bell[3], skin);
    if (H.mouth) mouthpiece(g, H.mouth, art === 'clarinet');
    if (H.keys) {
      var x0 = H.keys[0], x1 = H.keys[1], y = H.keys[2];
      line(g, x0 - 10, y - 24, x1 + 60, y - 28, BRASS[1], 7); line(g, x0 - 10, y - 25, x1 + 60, y - 29, BRASS[6], 3);                // the long rod the keys turn on
      for (i = 0; i < 9; i++) { var px = x0 + (x1 - x0) * (i + .4) / 8.6, pr = 12 + i * 2.1; disc(g, px, y + 3, pr, radial(g, px - 5, y - 6, 1, pr * 1.2, [BRASS[6], BRASS[4], BRASS[1]])); ring(g, px, y + 3, pr * .72, 'rgba(90,55,5,.5)', 1.5); line(g, px, y - 22, px, y - pr * .3, BRASS[2], 5); }
      if (art !== 'soprano') { [[845, 150], [700, 276], [610, 262]].forEach(function (p) { disc(g, p[0], p[1], 34, radial(g, p[0] - 10, p[1] - 14, 2, 42, [BRASS[7], BRASS[4], BRASS[1]])); ring(g, p[0], p[1], 22, 'rgba(90,55,5,.45)', 2); }); }
    } else if (art === 'clarinet') {
      for (i = 0; i < 7; i++) { var hx = 280 + i * 62 + (i > 2 ? 40 : 0); ring(g, hx, 186, 14, SILVER[5], 4.5); disc(g, hx, 186, 10, '#000'); }
      [[235, 174, 60], [300, 168, 120], [520, 168, 150], [690, 206, 90]].forEach(function (k) { line(g, k[0], k[1], k[0] + k[2], k[1], SILVER[2], 6); line(g, k[0], k[1] - 1, k[0] + k[2], k[1] - 1, SILVER[7], 2); disc(g, k[0] + k[2], k[1], 11, radial(g, k[0] + k[2] - 3, k[1] - 4, 0, 13, ['#fff', SILVER[4], SILVER[1]])); });
      [250, 470, 760].forEach(function (x) { box(g, x, 165, 9, 50, 2, linear(g, 0, 165, 0, 215, SILVER.slice().reverse())); });
    } else if (art === 'flute') {
      disc(g, 180, 184, 46, radial(g, 168, 174, 2, 52, ['#fff', SILVER[4], SILVER[2]]), 18); disc(g, 180, 183, 14, '#14161a', 8);
      line(g, 360, 168, 900, 168, SILVER[1], 5); line(g, 360, 167, 900, 167, SILVER[7], 2);
      for (i = 0; i < 13; i++) { var fx = 385 + i * 41, fr = i % 4 === 3 ? 13 : 17; disc(g, fx, 188, fr, radial(g, fx - 5, 180, 1, fr * 1.4, ['#fff', SILVER[4], SILVER[0]])); ring(g, fx, 188, fr * .55, 'rgba(60,70,80,.5)', 1.5); }
      [300, 800].forEach(function (x) { box(g, x, 168, 12, 44, 3, linear(g, 0, 168, 0, 212, SILVER.slice().reverse())); });
    }
  }

  /* ------------------------------------------------------------------ drums */
  function cymbal(size) {                // seen from straight above; drawing it flattened gives the tilt
    var c = document.createElement('canvas'), g, r = size / 2, i;
    c.width = c.height = size; g = c.getContext('2d');
    disc(g, r, r, r - 1, radial(g, r, r, 0, r, ['#f7dc8c', '#d9a83e', '#c48f2a', '#e0b550', '#a87518']));
    for (i = 8; i < r; i += 2.6) ring(g, r, r, i, i % 3 < 1.5 ? 'rgba(95,58,5,.2)' : 'rgba(255,240,180,.16)', .9);
    if (g.createConicGradient) {         // light fans out from the middle because the metal is turned on a lathe
      var s = g.createConicGradient(.5, r, r);
      [[0, 0], [.07, .5], [.14, 0], [.3, 0], [.36, .28], [.42, 0], [.5, 0], [.57, .5], [.64, 0], [.82, 0], [.87, .25], [.93, 0], [1, 0]].forEach(function (p) { s.addColorStop(p[0], 'rgba(255,252,225,' + p[1] + ')'); });
      disc(g, r, r, r - 1, s);
    }
    disc(g, r, r, r * .2, radial(g, r * .95, r * .9, 1, r * .22, ['#fff3c2', '#dcae48', '#94640f'])); ring(g, r, r, r * .2, 'rgba(90,55,5,.5)', 1.5);
    disc(g, r, r, r * .035, '#2b2b2b');
    return c;
  }
  function shell(g, x, y, rx, ry, depth, colors, lugs) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16; g.shadowOffsetY = 10;
    g.beginPath(); g.ellipse(x, y + depth, rx, ry, 0, 0, Math.PI); g.lineTo(x - rx, y); g.lineTo(x + rx, y); g.closePath(); g.fillStyle = linear(g, x - rx, 0, x + rx, 0, colors); g.fill(); g.restore();
    var chrome = linear(g, x - rx, 0, x + rx, 0, ['#70757a', '#f7f9fa', '#8b9196', '#e9edef', '#5f6468']);
    for (var i = 1; i < lugs; i++) {
      var a = Math.PI * i / lugs, lx = x - Math.cos(a) * rx * .985, ly = y + Math.sin(a) * ry;
      box(g, lx - rx * .022, ly + depth * .25, rx * .044, depth * .5, 2, chrome); line(g, lx, ly, lx, ly + depth, 'rgba(235,240,242,.7)', 1.4);
    }
    g.beginPath(); g.ellipse(x, y + depth, rx, ry, 0, 0, Math.PI); g.strokeStyle = chrome; g.lineWidth = Math.max(3, rx * .055); g.stroke();
  }
  function head(g, x, y, rx, ry, hit, skin) {
    var chrome = linear(g, x - rx, 0, x + rx, 0, ['#70757a', '#ffffff', '#8b9196', '#eef1f3', '#5f6468']);
    disc(g, x, y + 2, rx + 1, '#22262a', ry + 2); disc(g, x, y, rx, chrome, ry);
    var dip = hit * ry * .14;
    disc(g, x, y + dip * .3, rx * .93, skin ? radial(g, x, y, rx * .1, rx, skin) : radial(g, x - rx * .2, y - ry * .2, rx * .05, rx, hit > .05 ? ['#e8e2d4', '#fffdf7', '#e3ddcf'] : ['#fffefa', '#f4f0e6', '#d9d3c5']), ry * .9);
    if (hit > .03) for (var i = 1; i <= 3; i++) ring(g, x, y + dip * .3, rx * .93 * i / 3.4, 'rgba(90,75,50,' + (hit * .5 / i).toFixed(2) + ')', 1.5 + hit * 2, ry * .9 * i / 3.4);
  }
  var SHELLS = { tom: ['#0c2436', '#2f7fb3', '#123c58', '#3f93c8', '#0a1e2d'], snare: ['#6d7276', '#f2f5f6', '#8b9195', '#dfe4e6', '#5b6064'], conga: ['#4a1d08', '#b3622a', '#6f3110', '#c47436', '#3d1706'], bongo: ['#3c1a08', '#9a5426', '#5c2a0f', '#a9602d', '#321405'] };

  function create(board) {
    var canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.className = 'jam-scene'; canvas.setAttribute('aria-hidden', 'true');
    var still = document.createElement('canvas'), cfg = {}, geo = null, w = 0, h = 0, dpr = 1, frame = 0, dirty = true;
    var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)');
    var strings = [], hits = [], keys = [], effort = 0, hand = null, grip = null, pickAt = null, lit = new Map(), step = -1, bow = { at: -.5, dir: 1, lane: 1.5, on: false }, last = 0, cymbals = {}, covered = false;
    function clock() { return performance.now() / 1000; }

    function set(next) {
      cfg = next; lit.clear(); hits = []; keys = []; effort = 0; pickAt = null; grip = next.grip || null; bow.on = false; covered = false;
      strings = []; for (var i = 0; i < (next.lanes || 0); i++) strings.push({ amp: 0, at: 0, stop: 0, held: false, bend: 0 });
      geo = next.geo || null; dirty = true; size();
    }
    function size() {
      var H = board.clientHeight, W = board.clientWidth, ratio = Math.min(2, root.devicePixelRatio || 1);
      if (!W || !H) return;
      if (W !== w || H !== h || ratio !== dpr) {
        w = W; h = H; dpr = ratio; dirty = true;
        [canvas, still].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
      }
      wake();
    }
    function area() {                    // the part of the board under the chord names or above the note keys
      var a = cfg.area && cfg.area.offsetParent ? cfg.area : null;
      return a ? { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight } : { x: 0, y: 0, w: w, h: h };
    }
    function spot(node) {                // a button's place in board pixels, whatever it is nested in
      var b = board.getBoundingClientRect(), r = node.getBoundingClientRect(), s = b.width / board.offsetWidth || 1;
      return { x: (r.left - b.left) / s, y: (r.top - b.top) / s, w: r.width / s, h: r.height / s };
    }
    function horn(fn, c) { var a = area(), s = Math.min(a.w / 1000, a.h / 372); c.save(); c.translate(a.x + (a.w - 1000 * s) / 2, a.y + (a.h - 372 * s) / 2); c.scale(s, s); fn(); c.restore(); }

    function paintStill() {
      var s = still.getContext('2d'), a = area(), narrow = cfg.narrow;
      dirty = false; s.setTransform(dpr, 0, 0, dpr, 0, 0); s.clearRect(0, 0, w, h); s.lineCap = 'butt';
      s.save();
      if (cfg.surface === 'strum' || cfg.surface === 'neck') {
        s.translate(a.x, a.y); s.beginPath(); s.rect(0, 0, a.w, a.h); s.clip();
        if (cfg.surface === 'strum') drawGuitar(s, a.w, a.h, geo, cfg.art);
        else if (cfg.bowed) drawViolin(s, a.w, a.h, geo, cfg.art, narrow);
        else drawSoloNeck(s, a.w, a.h, geo, cfg.art, cfg.frets);
      } else if (cfg.surface === 'horn') { backdrop(s, w, h, ['#54463a', '#2a1f1b', '#0f0b0c']); horn(function () { drawHorn(s, cfg.art); }, s); }
      else if (cfg.surface === 'tines') paintKalimba(s);
      else paintStage(s);
      s.restore();
    }
    function paintKalimba(s) {
      var art = cfg.art;
      if (art === 'musicbox') { s.fillStyle = linear(s, 0, 0, w, h, ['#b98a35', '#f1d58c', '#a87a28', '#e0bc68']); s.fillRect(0, 0, w, h); box(s, 0, 0, w, h * .12, 0, linear(s, 0, 0, 0, h * .12, ['#8c949c', '#f2f5f7', '#78808a'])); }
      else if (art === 'xylophone') { backdrop(s, w, h); box(s, 0, h * .1, w, h * .07, 0, linear(s, 0, h * .1, 0, h * .17, ['#c99a5c', '#7c4c22'])); }
      else {
        wood(s, 0, 0, w, h, art === 'mbira' ? ['#5c3115', '#8a4f24', '#4a260f'] : ['#b86f30', '#d89050', '#a05a22'], { seed: 13, upright: true, tight: 30, wave: 7, line: '70,28,6', strong: .24 });
        s.fillStyle = radial(s, w * .5, h * .4, h * .3, w * .62, ['rgba(255,230,180,.16)', 'rgba(60,20,0,.12)', 'rgba(30,8,0,.6)']); s.fillRect(0, 0, w, h);
      }
      if (cfg.hole && cfg.hole.offsetParent) {
        var p = spot(cfg.hole), x = p.x + p.w / 2, y = p.y + p.h / 2, r = p.w / 2;
        ring(s, x, y, r * 1.14, '#3a1806', r * .06); ring(s, x, y, r * 1.06, '#e7c48d', r * .04); disc(s, x, y, r, radial(s, x, y + r * .3, r * .1, r, ['#3a1c0c', '#180a04', '#050201']));
      }
      if (art === 'mbira') for (var i = 0; i < 4; i++) [0, 1].forEach(function (side) {
        var bx = w * (side ? .72 + i * .065 : .085 + i * .065), by = h * .91, br = Math.min(h * .05, w * .025);
        s.save(); s.shadowColor = 'rgba(0,0,0,.6)'; s.shadowBlur = 5; s.shadowOffsetY = 3; s.beginPath();
        for (var t = 0; t <= 42; t++) { var rr = br * (t % 2 ? 1 : .88), an = t / 42 * TAU; s[t ? 'lineTo' : 'moveTo'](bx + Math.cos(an) * rr, by + Math.sin(an) * rr); }
        s.fillStyle = radial(s, bx - br * .3, by - br * .3, 0, br * 1.2, [['#f6d9a0', '#c98a2c', '#70430c'], ['#f2f2f0', '#b5b9bc', '#62676b'], ['#f2a08f', '#bd3b2a', '#5f130a']][(i + side) % 3]); s.fill(); s.restore(); disc(s, bx, by, br * .12, '#222');
      });
    }
    function paintStage(s) {
      if (cfg.art === 'machine') {
        s.fillStyle = linear(s, 0, 0, 0, h, ['#3b3e44', '#26282d', '#17181b']); s.fillRect(0, 0, w, h);
        var r = rng(5); s.fillStyle = 'rgba(255,255,255,.035)'; for (var i = 0; i < 900; i++) s.fillRect(r() * w, r() * h, 1, 1);
        box(s, w * .04, h * .07, w * .92, 3, 1, '#e0682c');
        return;
      }
      // a stage: boards underfoot, a rug, and one warm light
      wood(s, 0, 0, w, h, ['#1d120c', '#4d3120', '#5d3b26'], { seed: 17, tight: 9, wave: .5, line: '0,0,0', strong: .5 });
      var a = area(); s.save(); s.globalAlpha = .9;
      disc(s, w / 2, a.y + a.h * .72, Math.min(w * .5, a.w * .62), radial(s, w / 2, a.y + a.h * .7, 0, a.w * .6, ['#7a2624', '#571817', '#3a0f10']), a.h * .4);
      ring(s, w / 2, a.y + a.h * .72, Math.min(w * .47, a.w * .58), 'rgba(230,190,120,.5)', 3, a.h * .37); s.restore();
      s.fillStyle = radial(s, w / 2, h * .4, 0, w * .62, ['rgba(255,214,150,.22)', 'rgba(0,0,0,.05)', 'rgba(0,0,0,.72)']); s.fillRect(0, 0, w, h);
    }

    /* ---- one frame */
    function hitOf(node) { for (var i = hits.length - 1; i >= 0; i--) if (hits[i].node === node) return hits[i]; return null; }
    function draw(t) {
      var busy = false, dt = Math.min(.05, t - last); last = t;
      if (dirty) paintStill();
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var still1 = calm && calm.matches;
      if (cfg.surface === 'strum' || cfg.surface === 'neck') busy = drawStrings(t, dt, still1);
      else if (cfg.surface === 'horn') busy = drawFingers(t, still1);
      else if (cfg.surface === 'tines') busy = drawTines(t, still1);
      else if (cfg.surface === 'pads') busy = drawDrums(t, still1);
      return busy;
    }
    function drawStrings(t, dt, quiet) {
      var a = area(), busy = false, n = strings.length;
      g.save(); g.translate(a.x, a.y); g.beginPath(); g.rect(0, 0, a.w, a.h); g.clip();
      strings.forEach(function (s, i) {
        var c = stringColor(i, n, cfg.art), thick = cfg.gauges[i], open = s.stop <= 0, x0 = geo.nut * a.w, x1 = Math.min(geo.bridge, 1.6) * a.w;
        var xs = open ? x0 : geo.x(s.stop) * a.w, y0 = geo.y(i, geo.nut) * a.h, y1 = geo.y(i, geo.bridge) * a.h;
        var ys = y0 + (y1 - y0) * (xs - x0) / (geo.bridge * a.w - x0) + (open ? 0 : s.bend), yEnd = y0 + (y1 - y0) * (x1 - x0) / (geo.bridge * a.w - x0);
        var amp = s.held ? s.amp : s.amp * Math.exp(-(t - s.at) * (cfg.short ? 14 : 2.1)), swing = 0;
        if (amp > .25) { busy = true; swing = quiet ? 0 : Math.sin((t - s.at) * (150 + i * 23)) * amp; } else amp = 0;
        var pair = cfg.art === 'twelve' ? [-.011, .011] : [0];
        pair.forEach(function (off, half) {
          var o = off * a.h, wide = pair.length > 1 && half && i < 4 ? thick * .5 : thick;
          g.save(); g.translate(0, o);
          line(g, 0, y0 + 5, xs, ys + 5, 'rgba(0,0,0,.28)', wide); line(g, xs, ys + 5, x1, yEnd + 5, 'rgba(0,0,0,.28)', wide);
          if (amp) {                       // a moving string is a blur between its two furthest positions
            g.beginPath(); g.moveTo(xs, ys); g.quadraticCurveTo((xs + x1) / 2, (ys + yEnd) / 2 - amp * 2, x1, yEnd); g.quadraticCurveTo((xs + x1) / 2, (ys + yEnd) / 2 + amp * 2, xs, ys);
            g.globalAlpha = .34; g.fillStyle = c.body; g.fill(); g.globalAlpha = 1;
          }
          [[c.shade, wide, 0], [c.body, wide * .55, -wide * .16]].forEach(function (p) {
            g.beginPath(); g.moveTo(0, y0 + p[2]); g.lineTo(xs, ys + p[2]); g.quadraticCurveTo((xs + x1) / 2, (ys + yEnd) / 2 + swing * 2 + p[2], x1, yEnd + p[2]);
            g.strokeStyle = p[0]; g.lineWidth = p[1]; g.stroke();
          });
          if (c.wound && wide > 2) { g.setLineDash([1, 1.7]); g.beginPath(); g.moveTo(0, y0); g.lineTo(xs, ys); g.quadraticCurveTo((xs + x1) / 2, (ys + yEnd) / 2 + swing * 2, x1, yEnd); g.strokeStyle = 'rgba(50,30,10,.45)'; g.lineWidth = wide; g.stroke(); g.setLineDash([]); }
          g.restore();
        });
      });
      if (grip) grip.forEach(function (f, i) {                // the fretting hand, marked the way chord charts mark it
        var r = Math.min(a.h * .042, 13), x, y;
        if (f == null || f === 0) {
          x = geo.nut * a.w * .42; y = geo.y(i, geo.nut) * a.h;
          if (f === 0) ring(g, x, y, r * .62, '#f6ecd2', 2); else { line(g, x - r * .5, y - r * .5, x + r * .5, y + r * .5, '#f6ecd2', 2.2); line(g, x + r * .5, y - r * .5, x - r * .5, y + r * .5, '#f6ecd2', 2.2); }
          return;
        }
        var room = (geo.x(f) - geo.x(f - 1)) * a.w; r = Math.min(r, room * .42);
        x = geo.x(f) * a.w - room * .42; y = geo.y(i, x / a.w) * a.h;
        g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 5; g.shadowOffsetY = 3; disc(g, x, y, r, radial(g, x - r * .35, y - r * .45, 0, r * 1.3, ['#fff3cf', '#f6c24b', '#b87a12'])); g.restore();
      });
      if (pickAt && t < pickAt.until) {
        busy = true; var p = pickAt, at = p.to ? Math.max(0, Math.min(1, (t - p.from) / p.time)) : 0, py = p.to ? (p.y + (p.to - p.y) * at) * a.h : p.y * a.h;
        g.save(); g.translate(p.x * a.w, py); g.rotate(.18); g.globalAlpha = Math.min(1, (p.until - t) * 8); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 7; g.shadowOffsetY = 5;
        var q = Math.min(24, a.h * .085); g.beginPath(); g.moveTo(-q, -q * 1.5); g.quadraticCurveTo(0, -q * 1.9, q, -q * 1.5); g.quadraticCurveTo(q * .9, -q * .5, 0, q * .2); g.quadraticCurveTo(-q * .9, -q * .5, -q, -q * 1.5);
        g.fillStyle = radial(g, -q * .3, -q * 1.2, 1, q * 2, ['#f0a64a', '#8c3d10', '#3d1404']); g.fill(); g.restore();
      }
      if (cfg.bowed && cfg.bow) {
        var lane = -1, push = 0; strings.forEach(function (s, i) { if (s.held) { lane = i; push = s.amp / 7; } });
        if (lane >= 0) { busy = true; bow.lane += (lane - bow.lane) * Math.min(1, dt * 18); if (!quiet) bow.at += bow.dir * dt * (.35 + push * .9); if (Math.abs(bow.at) > .9) bow.dir = bow.at > 0 ? -1 : 1; }
        drawBow(g, a.w, a.h, geo, bow.at, bow.lane, cfg.narrow, lane < 0);
      }
      g.restore();
      return busy;
    }
    function drawFingers(t, quiet) {
      var blowing = effort > 0;
      horn(function () {
        var H = HORNS[cfg.art] || HORNS.alto, shake = blowing && !quiet ? Math.sin(t * 60) * effort * .8 : 0;
        if (H.keys) {
          Object.keys(LAYOUT).forEach(function (id) { var p = keySpot(H, id); pearl(g, p[0], p[1], p[2], keys.indexOf(id) >= 0, /^[LR]\d$/.test(id)); });
          g.font = '800 17px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'].forEach(function (id) { var p = keySpot(H, id); g.fillStyle = '#221a12'; g.fillText(id[1], p[0], p[1] + 1); });
        }
        if (cfg.art === 'trumpet') for (var i = 0; i < 3; i++) {
          var down = keys.indexOf(String(i + 1)) >= 0, x = 438 + i * 58, top = down ? 66 : 38;
          box(g, x - 5, top + 8, 10, 90 - top - 8, 2, linear(g, x - 5, 0, x + 5, 0, SILVER)); pearl(g, x, top, 15, down, true);
          g.font = '800 17px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#221a12'; g.fillText(String(i + 1), x, top + 1);
        }
        if (blowing) {                       // sound leaving the bell
          var B = H.bell || (cfg.art === 'trumpet' ? [940, 118, 22, 100] : [180, 180, 10, 14]), dir = B[0] < 700 ? -1 : 1;
          for (var k = 0; k < 4; k++) {
            var go = quiet ? k / 4 : (t * 1.5 + k / 4) % 1;
            g.beginPath(); g.ellipse(B[0] + dir * (14 + go * 62), B[1] + shake, B[2] * (.6 + go), B[3] * (.82 + go * .25), 0, dir > 0 ? -1.2 : Math.PI - 1.2, dir > 0 ? 1.2 : Math.PI + 1.2);
            g.strokeStyle = 'rgba(255,226,150,' + ((1 - go) * effort * .75).toFixed(2) + ')'; g.lineWidth = 3 + effort * 4; g.stroke();
          }
        }
      }, g);
      return blowing;
    }
    function drawTines(t, quiet) {
      var busy = false, art = cfg.art;
      cfg.cells.forEach(function (node) {
        var p = spot(node); if (!p.w) return;
        var s = lit.get(node), bend = 0, glow = 0;
        if (s) {
          var since = t - s.at, amp = s.down ? 1 : Math.exp(-(t - s.up) * 5);
          glow = amp;
          bend = quiet ? 0 : s.down && since < .04 ? since / .04 : Math.sin(since * 95) * Math.exp(-since * (art === 'xylophone' ? 14 : 4.5)) * .8 + (s.down ? .25 * Math.exp(-since * 3) : 0);
          if (!s.down && t - s.up > 1.1) lit.delete(node); else busy = true;
        }
        var x = p.x, y = p.y, W = p.w, H = p.h + bend * Math.min(7, h * .02), r = W / 2;
        if (art === 'xylophone') {
          g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 5 - bend * 3; box(g, x, y + bend * 3, W, p.h, 4, '#5d2a12'); g.restore();
          clipped(g, function () { g.beginPath(); g.rect(x, y + bend * 3, W, p.h); }, function () { wood(g, x, y + bend * 3, W, p.h, ['#7c3a1b', '#b8622f', '#6d3015'], { seed: 40 + Math.round(x), upright: true, tight: 40, line: '40,10,0' }); });
          disc(g, x + r, y + h * .05 + bend * 3, 3.5, '#1a0a04'); line(g, x - 4, y + h * .05, x + W + 4, y + h * .05, 'rgba(240,230,200,.8)', 2);
        } else {
          var tip = art === 'musicbox' ? 2 : r;
          g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.shadowOffsetX = 2; g.shadowOffsetY = 7 - bend * 4;
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W, 0); g.lineTo(x + W, y + H - tip); g.quadraticCurveTo(x + W, y + H, x + W / 2 + (tip === 2 ? r : 0), y + H); if (tip === 2) g.lineTo(x, y + H); else g.quadraticCurveTo(x, y + H, x, y + H - tip); g.closePath();
          g.fillStyle = linear(g, x, 0, x + W, 0, ['#6d757d', [.14, '#e9eef1'], [.36, '#ffffff'], [.6, '#b9c1c8'], [.88, '#8b949c'], '#4e565d']); g.fill(); g.restore();
          // hammered flat and lifted at the tip, where a thumb goes
          g.fillStyle = linear(g, 0, y + H - r * 2.6, 0, y + H, ['rgba(255,255,255,0)', 'rgba(255,255,255,.5)', 'rgba(70,80,90,.45)']); g.fillRect(x + 2, y + H - r * 2.6, W - 4, r * 1.9);
        }
        if (glow > .04) { g.globalAlpha = glow * .5; box(g, x, y + p.h * .35, W, p.h * .62, [0, 0, r, r], linear(g, 0, y + p.h * .3, 0, y + p.h, ['rgba(255,214,110,0)', '#ffd66e'])); g.globalAlpha = 1; }
      });
      if (art === 'kalimba' || art === 'mbira') {   // two wooden rests under, one steel bar over: that is what clamps the tines
        g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 5;
        box(g, w * .01, h * .035, w * .98, h * .035, 3, linear(g, 0, h * .035, 0, h * .07, ['#8d5a2c', '#5a3013'])); box(g, 0, h * .085, w, h * .042, 6, linear(g, 0, h * .085, 0, h * .127, ['#5d656c', '#fbfdfe', '#828b93', '#4c545b'])); g.restore();
        for (var i = 0; i < 5; i++) { var sx = w * (.04 + i * .23), sy = h * .106, sr = Math.max(4, h * .016); disc(g, sx, sy, sr, radial(g, sx - 1, sy - 2, 0, sr, ['#fff', '#8a9299', '#3c4349'])); line(g, sx - sr * .6, sy, sx + sr * .6, sy, '#2b3136', 1.6); }
      } else if (art === 'musicbox') for (var b = 0; b < 4; b++) { var mx = w * (.08 + b * .28), my = h * .06; disc(g, mx, my, h * .025, radial(g, mx - 2, my - 2, 0, h * .03, ['#fff3c9', '#b98a35', '#6c4a10'])); line(g, mx - h * .016, my, mx + h * .016, my, '#4b320a', 2); }
      if (covered && cfg.hole) { var c = spot(cfg.hole), r2 = c.w / 2; disc(g, c.x + r2, c.y + r2, r2 * 1.05, radial(g, c.x + r2 * .7, c.y + r2 * .5, 0, r2 * 1.4, ['rgba(255,214,170,.95)', 'rgba(214,150,105,.95)', 'rgba(130,75,45,.95)'])); }
      return busy;
    }

    function drawDrums(t, quiet) {
      var busy = false, a = area(), u = a.w / 100;
      hits = hits.filter(function (x) { return t - x.at < 2.6; });
      if (hits.length) busy = true;
      function state(node) { var x = hitOf(node), since = x ? t - x.at : 9; return { x: x, since: since, head: x ? x.loud * Math.exp(-since * 11) : 0, sway: x && !quiet ? Math.exp(-since * 1.9) * Math.sin(since * 10) * x.loud : 0 }; }
      var parts = cfg.cells.filter(function (c) { return c.look; }).map(function (c) { var p = spot(c.el); return { c: c, x: p.x + p.w / 2, y: p.y + p.h / 2, rx: p.w / 2, ry: p.w / 2 * c.ratio, s: state(c.el) }; });
      function stand(x, y, base) { line(g, x, y, x, base, linear(g, x - 3, 0, x + 3, 0, ['#5f6468', '#f3f5f6', '#6d7276']), Math.max(3, u * .7)); [-1, 0, 1].forEach(function (k) { line(g, x, base - u * 4, x + k * u * 4.5, base + u * .6, '#8c9297', Math.max(2, u * .5)); }); }
      var floor = a.y + a.h * .98;
      parts.forEach(function (p) { if (p.c.look === 'cymbal') stand(p.x, p.y, floor - u * 3); if (p.c.look === 'hat') stand(p.x, p.y - u * 4, floor - u * 1); });
      parts.forEach(function (p) {
        var x = p.x, y = p.y, rx = p.rx, ry = p.ry, s = p.s, hit = s.head, look = p.c.look, i;
        if (look === 'kick') {
          y += hit * 2;
          [-1, 1].forEach(function (k) { line(g, x + k * rx * .8, y + ry * .55, x + k * rx * 1.18, floor, '#b7bcc0', u * .6); });
          shadowed(g, 18, 10, function () { disc(g, x, y, rx, linear(g, x - rx, y - ry, x + rx, y + ry, ['#2f7fb3', '#0c2436', '#3f93c8', '#0a1e2d']), ry); });
          for (i = 0; i < 10; i++) { var an = i / 10 * TAU + .31, lx = x + Math.cos(an) * rx * .97, ly = y + Math.sin(an) * ry * .97; disc(g, lx, ly, u * .75, radial(g, lx - 1, ly - 1, 0, u, ['#fff', '#9aa0a5', '#4c5156'])); }
          ring(g, x, y, rx * .9, linear(g, x - rx, 0, x + rx, 0, ['#71767b', '#fff', '#7b8085', '#e8ebed']), u * .55, ry * .9);
          disc(g, x, y, rx * .86, radial(g, x - rx * .2, y - ry * .25, 2, rx, hit > .05 ? ['#e4dccb', '#fbf7ee', '#cfc7b6'] : ['#fffdf6', '#efe9dc', '#cdc5b4']), ry * .86);
          if (hit > .03) for (i = 1; i < 4; i++) ring(g, x, y, rx * .28 * i, 'rgba(90,75,50,' + (hit * .5 / i).toFixed(2) + ')', 3);
          disc(g, x, y + ry * .06, rx * .13, 'rgba(60,50,40,.28)');                        // where the beater has worn the skin
          // pedal and beater
          var swing = quiet ? 0 : Math.max(0, Math.exp(-s.since * 9)) * (s.x ? 1 : 0), bx = x + (1 - swing) * rx * .16, by = y + ry * .06 + (1 - swing) * ry * .42;
          line(g, x, floor - u * 1.4, bx, by, '#d5d9dc', u * .5); disc(g, bx, by, u * 1.6, radial(g, bx - 2, by - 2, 0, u * 1.8, ['#fff', '#d8d0c0', '#8a8172']));
          g.beginPath(); g.moveTo(x - u * 2.2, floor - u * 1.6); g.lineTo(x + u * 2.2, floor - u * 1.6); g.lineTo(x + u * 2.9, floor + u * 1.4); g.lineTo(x - u * 2.9, floor + u * 1.4); g.closePath(); g.fillStyle = linear(g, 0, floor - u * 2, 0, floor + u, ['#f1f3f4', '#7e858b']); g.fill();
        } else if (/^(tom|snare|floor|conga|bongo)$/.test(look)) {
          var depth = { tom: rx * .62, snare: rx * .36, floor: rx * .6, conga: rx * 1.35, bongo: rx * .75 }[look];
          if (look === 'floor') [-.96, 0, .96].forEach(function (k) { line(g, x + k * rx, y + (k ? 0 : ry), x + k * rx, floor + u * .4, '#c5cace', u * .55); });
          if (look === 'snare') [-.5, .5].forEach(function (k) { line(g, x, y + depth, x + k * rx * 1.5, floor, '#a4aaaf', u * .6); });
          if (look === 'tom') line(g, x, y + depth, 50 * u + a.x + (x - (50 * u + a.x)) * .3, y + depth + u * 6, '#b5babf', u * .9);
          depth = Math.min(depth, floor - y - ry * .6);
          shell(g, x, y, rx, ry, depth, SHELLS[look === 'floor' ? 'tom' : look], look === 'conga' || look === 'bongo' ? 4 : 6);
          head(g, x, y + hit * 1.5, rx, ry, hit, look === 'conga' || look === 'bongo' ? ['#f2dcb4', '#e6c894', '#b98c52'] : null);
        } else if (look === 'cymbal' || look === 'hat') {
          var size = Math.max(32, Math.round(rx * 2 * dpr)), img = cymbals[size] || (cymbals[size] = cymbal(size));
          var opened = 0; if (look === 'hat') { var o = parts.filter(function (q) { return q.c.look === 'pedal'; })[0], hx = s.since; if (o && o.s.since < 1 && o.s.since < hx) opened = Math.min(1, (1 - o.s.since) * 3); if (o && o.s.since < s.since) s = o.s; }
          if (look === 'hat') { g.save(); g.translate(x, y + ry * .42); g.scale(1, ry / rx); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12; g.shadowOffsetY = 8; g.drawImage(img, -rx, -rx, rx * 2, rx * 2); g.restore(); }
          g.save(); g.translate(x, y - opened * ry * .45); g.rotate((look === 'hat' ? .03 : x < w / 2 ? .07 : -.07) + s.sway * (look === 'hat' ? .05 : .16) * (s.x && s.x.dx < 0 ? -1 : 1));
          g.scale(1, ry / rx * (1 + s.sway * .25)); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.shadowOffsetY = look === 'hat' ? 4 : 14; g.drawImage(img, -rx, -rx, rx * 2, rx * 2); g.restore();
          if (hit > .05) { g.globalAlpha = hit * .4; disc(g, x, y, rx * .96, '#fff6cf', ry * .96); g.globalAlpha = 1; }
          line(g, x, y - ry * .2 - opened * ry * .45, x, y - ry * .95, '#c9ced2', u * .45);
        } else if (look === 'pedal') {
          var press = s.since < .5 ? 0 : 1;
          g.beginPath(); g.moveTo(x - rx * .55, y - ry + (1 - press) * 2); g.lineTo(x + rx * .55, y - ry + (1 - press) * 2); g.lineTo(x + rx * .8, y + ry); g.lineTo(x - rx * .8, y + ry); g.closePath(); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.shadowOffsetY = press ? 2 : 8; g.fillStyle = linear(g, x - rx, y - ry, x + rx, y + ry, ['#f3f5f6', '#8d949a', '#d5dadd']); g.fill(); g.restore();
          for (i = 0; i < 4; i++) line(g, x - rx * .5, y - ry * .6 + i * ry * .42, x + rx * .5, y - ry * .6 + i * ry * .42, 'rgba(40,45,50,.35)', 2);
        } else if (look === 'button') {
          var on = hit > .05;
          box(g, x - rx, y - ry + 3, rx * 2, ry * 2, rx * .16, '#0b0b0d');
          box(g, x - rx, y - ry + (on ? 3 : 0), rx * 2, ry * 2 - 4, rx * .16, on ? radial(g, x, y, 2, rx * 1.5, ['#fff1cd', '#ff9d3d', '#c4501a']) : linear(g, 0, y - ry, 0, y + ry, ['#7b7f87', '#5b5f67', '#484b52']));
        } else if (look === 'tambourine') {
          g.save(); g.translate(x, y); g.rotate(s.sway * .25); ring(g, 0, 0, rx * .88, '#8a4f22', rx * .2, ry * .88); ring(g, 0, 0, rx * .95, '#d49a5c', 2, ry * .95); disc(g, 0, 0, rx * .78, radial(g, -rx * .2, -ry * .2, 1, rx, ['#f7e8c8', '#e8d2a4', '#c9a871']), ry * .78);
          for (i = 0; i < 8; i++) { var ta = i / 8 * TAU + .2, jx = Math.cos(ta) * rx * .88, jy = Math.sin(ta) * ry * .88 + (s.x && !quiet ? Math.sin(t * 70 + i) * hit * 4 : 0); disc(g, jx, jy, rx * .1, radial(g, jx - 1, jy - 1, 0, rx * .11, ['#fffdf0', '#d6c489', '#7c6a35']), rx * .07); } g.restore();
        } else if (look === 'shaker') {
          g.save(); g.translate(x, y); g.rotate(-.5 + s.sway * .5); g.translate(0, quiet ? 0 : Math.sin(t * 60) * hit * 8); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.shadowOffsetY = 8; disc(g, 0, 0, rx * .9, radial(g, -rx * .3, -ry * .4, 1, rx, ['#ffd08a', '#d8752a', '#7c2f0c']), ry * .85); g.restore();
        } else if (look === 'cajon') {
          shadowed(g, 14, 8, function () { box(g, x - rx, y - ry, rx * 2, ry * 2, 4, '#4d270f'); });
          clipped(g, function () { g.beginPath(); g.rect(x - rx + 3, y - ry + 3, rx * 2 - 6, ry * 2 - 6); }, function () { wood(g, x - rx, y - ry, rx * 2, ry * 2, hit > .05 ? ['#e0ab66', '#f2c682', '#d79d56'] : ['#c88f4b', '#e0ab66', '#b97f3c'], { seed: 8, upright: true, wave: 6, tight: 26 }); });
          for (i = 0; i < 8; i++) disc(g, x - rx * .88 + (i % 4) * rx * .587, y + (i < 4 ? -1 : 1) * ry * .92, 2, '#4c2a10');
        } else if (look === 'block') {
          shadowed(g, 10, 6, function () { box(g, x - rx, y - ry + hit * 2, rx * 2, ry * 2, 6, linear(g, 0, y - ry, 0, y + ry, hit > .05 ? ['#f4c98a', '#c17a35', '#7a4014'] : ['#d79a55', '#9a5722', '#5c2c0c'])); });
          box(g, x - rx * .8, y + ry * .3, rx * 1.6, ry * .28, 3, '#1d0c03');
        }
      });
      if (cfg.art === 'machine') for (var k = 0; k < 16; k++) { var on16 = k === step, ex = a.x + a.w * (.115 + k * .0513), ey = a.y + a.h * .13; disc(g, ex, ey, u * .9, on16 ? '#ff5a36' : '#4a1b14'); if (on16) { g.globalAlpha = .35; disc(g, ex, ey, u * 2, '#ff5a36'); g.globalAlpha = 1; } }
      if (!quiet && (cfg.art === 'kit' || cfg.art === 'brushes')) hits.slice(-3).forEach(function (x) {   // the stick that did it
        var since = t - x.at, p = parts.filter(function (q) { return q.c.el === x.node; })[0];
        if (!p || since > .2 || /kick|pedal/.test(p.c.look)) return;
        var tx = p.x + x.dx * p.rx * 1.6, ty = p.y + x.dy * p.ry * 1.6, up = since < .045 ? 0 : (since - .045) / .155, side = x.hand ? 1 : -1;
        g.save(); g.globalAlpha = 1 - up * .9; g.translate(tx + side * up * u * 2, ty - up * u * 5); g.rotate(side * (-.42 - up * .25)); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.shadowOffsetY = 8;
        if (cfg.art === 'brushes') { for (var b = -6; b <= 6; b++) line(g, b * u * .28, 0, 0, u * 9, 'rgba(230,234,236,.8)', 1); box(g, -u * .5, u * 9, u, u * 16, u * .4, '#1c1c1e'); }
        else { g.beginPath(); g.ellipse(0, 0, u * .55, u * .85, 0, 0, TAU); g.moveTo(-u * .28, 0); g.lineTo(u * .28, 0); g.lineTo(u * .62, u * 8); g.lineTo(u * .62, u * 26); g.lineTo(-u * .62, u * 26); g.lineTo(-u * .62, u * 8); g.closePath(); g.fillStyle = linear(g, -u * .6, 0, u * .6, 0, ['#b98548', '#f6dcae', '#c2925a']); g.fill(); }
        g.restore();
      });
      return busy;
    }

    function tick() { frame = 0; if (!canvas.isConnected) return; if (draw(clock())) frame = requestAnimationFrame(tick); }
    function wake() { if (!frame) { last = clock(); frame = requestAnimationFrame(tick); } }
    if (root.ResizeObserver) new ResizeObserver(size).observe(board);

    return {
      canvas: canvas, set: set, size: size, wake: wake,
      grip: function (frets) { grip = frets; strings.forEach(function (s, i) { s.stop = frets && frets[i] || 0; if (!frets || frets[i] == null) s.amp = 0; }); wake(); },
      pluck: function (lane, loud, semis) { var s = strings[lane]; if (!s) return; s.amp = 3 + loud * 8 * (1 - lane / strings.length * .4); s.at = clock(); s.stop = semis || 0; s.held = false; s.bend = 0; wake(); },
      hold: function (lane, semis, push) { var s = strings[lane]; if (!s) return; if (!s.held) { s.at = clock(); bow.dir = -bow.dir; } s.held = true; s.amp = 7 * push; s.stop = semis; s.bend = 0; wake(); },
      move: function (lane, semis, bend) { var s = strings[lane]; if (s) { s.stop = semis; s.bend = bend || 0; wake(); } },
      release: function (lane) { var s = strings[lane]; if (s && s.held) { s.held = false; s.at = clock(); wake(); } },
      damp: function () { strings.forEach(function (s) { s.amp = 0; s.held = false; s.bend = 0; }); wake(); },
      pick: function (x, y, to, time) { var t = clock(); pickAt = { x: x, y: y, to: to, from: t, time: time || .1, until: t + (time || 0) + .22 }; wake(); },
      press: function (ids, push) { keys = ids || []; effort = push; wake(); },
      tine: function (node, on) { var t = clock(), s = lit.get(node); if (on) lit.set(node, { at: t, down: true, up: 0 }); else if (s) { s.down = false; s.up = t; } wake(); },
      cover: function (on) { covered = on; wake(); },
      drum: function (node, loud, dx, dy) { hand = !hand; hits.push({ node: node, at: clock(), loud: loud, dx: dx || 0, dy: dy || 0, hand: hand }); if (hits.length > 24) hits.shift(); wake(); },
      step: function (n) { if (cfg.art === 'machine' && n !== step) { step = n; wake(); } }
    };
  }

  root.JamScenes = { create: create, neck: neck, KEYS: Object.keys(LAYOUT) };
  if (typeof module === 'object' && module.exports) module.exports = root.JamScenes;
})(typeof window !== 'undefined' ? window : globalThis);
