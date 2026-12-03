/* Pale Blue Dot: the opening zoom, from your desk out to your metro area.

   One top-down world drawn at true scale in metres, so each scene sits exactly inside the
   next: the desk is one desk in the classroom, the classroom is one room of the school, the
   school lot is one lot between the neighbourhood's streets, the neighbourhood is one square
   of the town's arterial grid, and the town sits inside the metro area. Nothing crossfades;
   zooming out simply reveals more of the same place.

   Levels are drawn coarse to fine. Each has a rectangle (metres; origin = the centre of your
   notebook, y down); a finer level fills its rectangle opaquely, so the coarser one under it
   never shows through. A level is skipped when a finer one already covers the view, and
   detail smaller than about half a pixel is skipped inside each level, so a frame only pays
   for what can be seen.

   PbdIntro.draw(ctx, W, H, viewM) paints the whole canvas for a view viewM metres wide.
   PbdIntro.LEVELS lists the levels (tests and the lesson read their rectangles). */
(function (root) {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(i, j, seed) {
    var h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(seed | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function pick(arr, r) { return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))]; }

  /* ── Palette (daylight, top-down illustration) ── */
  var C = {
    grass: '#86a95f',
    grassLight: '#93b56a',
    grassDark: '#6e9450',
    field: '#7fa858',
    asphalt: '#50545c',
    asphaltLight: '#62666e',
    concrete: '#c9c4b8',
    sidewalk: '#cfcabe',
    line: 'rgba(255,255,255,0.85)',
    yellowLine: '#e8c34a',
    water: '#4b84b6',
    waterDeep: '#3f74a6',
    shore: '#9fbf74',
    tree: '#3f6e3a',
    treeLight: '#55884a',
    shadow: 'rgba(20,28,20,0.22)',
    floor: '#e2dacb',
    wall: '#454a57',
    wood: '#c99d66',
    woodDark: '#a87d4a'
  };
  var ROOFS = ['#b4553f', '#8f4b3b', '#6b707a', '#565b66', '#a8724d', '#7e8691', '#c26a42', '#8a7b6a'];
  var CAR_COLORS = ['#d8dade', '#2f3440', '#9aa3ad', '#b8352e', '#2e5c9a', '#f2f2ee', '#46505e', '#7d2a2a', '#c9a64a'];
  var CHAIRS = ['#3f78c2', '#2f9a8a', '#e27d3c', '#3f78c2', '#7a5cc2'];

  /* ── Shared street grid (neighbourhood and town use the same one, so they line up) ── */
  var GRID = { x0: -130, dx: 135, y0: -100, dy: 97.5, street: 10 };
  var ART = { x0: -1615, dx: 3240, y0: -1075, dy: 2145, w: 18 };

  function riverX(y) {
    var x = 3200 + 700 * Math.sin(y / 2600) + 250 * Math.sin(y / 900 + 1);
    if (y > 8000) x += (y - 8000) * (y - 8000) * 5.1e-5;
    if (y < -6000) x += 6000 * Math.sin((y + 6000) / 20000);
    return x;
  }
  var METRO = { x: 2000, y: 0 };
  function coastX(y) { return 58000 + 5000 * Math.sin(y / 14000) + 2500 * Math.sin(y / 5000 + 2); }

  /* ── View state for the frame being drawn ── */
  var V = { s: 1, x0: 0, y0: 0, x1: 0, y1: 0, px: 1 };
  function vis(x0, y0, x1, y1) { return x1 >= V.x0 && x0 <= V.x1 && y1 >= V.y0 && y0 <= V.y1; }
  function seen(sizeM, minPx) { return sizeM * V.s >= (minPx || 0.6); }
  function hair(px) { return (px || 1) / V.s; }

  function rect(ctx, x0, y0, x1, y1, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(ctx, x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  /* Sun from the upper left: shadows fall down and to the right, longer for taller things. */
  function shadowOff(h) { return [h * 0.55, h * 0.75]; }

  /* Trees as two-tone canopies with a soft shadow; batched by layer. Tiny ones are squares
     (an arc costs far more than a rect and nobody can tell at two pixels). `runs` limits the
     work to [start, end) ranges of tree indices. */
  function drawTrees(ctx, trees, minPx, runs) {
    var lo = minPx || 0.7;
    if (!runs) runs = [0, trees.length / 3];
    function pass(fn) {
      var any = false;
      ctx.beginPath();
      for (var q = 0; q < runs.length; q += 2) {
        for (var i = runs[q]; i < runs[q + 1]; i++) {
          var x = trees[i * 3], y = trees[i * 3 + 1], r = trees[i * 3 + 2];
          var rp = r * V.s;
          if (rp < lo || x + r < V.x0 || x - r > V.x1 || y + r < V.y0 || y - r > V.y1) continue;
          if (fn(x, y, r, rp)) any = true;
        }
      }
      return any;
    }
    if (pass(function (x, y, r, rp) {
      if (rp < 1.5) return false;
      if (rp < 2.5) ctx.rect(x - r * 0.4, y - r * 0.2, r * 1.8, r * 1.8); else circle(ctx, x + r * 0.45, y + r * 0.6, r);
      return true;
    })) { ctx.fillStyle = C.shadow; ctx.fill(); }
    if (pass(function (x, y, r, rp) {
      if (rp < 2.5) ctx.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76); else circle(ctx, x, y, r);
      return true;
    })) { ctx.fillStyle = C.tree; ctx.fill(); }
    if (pass(function (x, y, r, rp) {
      if (rp < 3) return false;
      circle(ctx, x - r * 0.22, y - r * 0.25, r * 0.62);
      return true;
    })) { ctx.fillStyle = C.treeLight; ctx.fill(); }
  }

  /* ════════════════════════════════════════════════════════════════════
     Level 5: your classroom (and your desk, at full detail)
     ════════════════════════════════════════════════════════════════════ */
  var ROOM = { x0: -4.7, y0: -4.4, x1: 4.7, y1: 3.5 };
  var DESK_COLS = [-3, -1.5, 0, 1.5, 3];
  var DESK_ROWS = [-2.2, -1.1, 0, 1.1];
  var roomItems = null;

  function buildRoom() {
    var r = mulberry32(4242);
    var desks = [];
    DESK_ROWS.forEach(function (y, j) {
      DESK_COLS.forEach(function (x, i) {
        if (x === 0 && y === 0) return;
        desks.push({
          x: x, y: y,
          chair: CHAIRS[(i + j * 2) % CHAIRS.length],
          book: r() < 0.7 ? pick(['#3f78c2', '#c2413f', '#3a9a5a', '#e0a93a', '#7a5cc2'], r()) : null,
          tilt: (r() - 0.5) * 0.4,
          pencil: r() < 0.5
        });
      });
    });
    roomItems = { desks: desks };
  }

  function drawDeskTop(ctx, x, y, w, h) {
    var o = shadowOff(0.06);
    ctx.fillStyle = 'rgba(40,30,20,0.18)';
    ctx.fillRect(x - w / 2 + o[0], y - h / 2 + o[1], w, h);
    ctx.fillStyle = C.wood;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    if (seen(w, 30)) {
      ctx.strokeStyle = C.woodDark;
      ctx.lineWidth = hair(1);
      ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    }
  }
  function drawChair(ctx, x, y, color) {
    var o = shadowOff(0.04);
    ctx.fillStyle = 'rgba(40,30,20,0.16)';
    ctx.fillRect(x - 0.19 + o[0], y - 0.17 + o[1], 0.38, 0.34);
    ctx.fillStyle = color;
    ctx.beginPath();
    rrect(ctx, x - 0.19, y - 0.17, 0.38, 0.34, 0.05);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    rrect(ctx, x - 0.19, y + 0.17, 0.38, 0.06, 0.03);
    ctx.fill();
  }

  /* Your own desk, seen from above: open notebook, pencil, apple, ruler, eraser, water bottle. */
  function drawMyDesk(ctx) {
    var detail = seen(0.64, 120);
    /* chair and backpack */
    drawChair(ctx, 0, 0.45, '#3f78c2');
    if (seen(0.3, 8)) {
      ctx.fillStyle = 'rgba(40,30,20,0.18)';
      ctx.beginPath(); rrect(ctx, -0.13 + 0.03, 0.66 + 0.04, 0.26, 0.17, 0.05); ctx.fill();
      ctx.fillStyle = '#e07a35';
      ctx.beginPath(); rrect(ctx, -0.13, 0.66, 0.26, 0.17, 0.05); ctx.fill();
      ctx.fillStyle = '#c4602a';
      ctx.beginPath(); rrect(ctx, -0.09, 0.74, 0.18, 0.07, 0.025); ctx.fill();
      if (detail) {
        ctx.strokeStyle = '#2d3442';
        ctx.lineWidth = 0.012;
        ctx.beginPath(); ctx.moveTo(-0.07, 0.64); ctx.lineTo(-0.07, 0.6); ctx.moveTo(0.07, 0.64); ctx.lineTo(0.07, 0.6); ctx.stroke();
      }
    }

    /* desk top with grain */
    var dx0 = -0.32, dy0 = -0.205, dw = 0.64, dh = 0.47;
    ctx.fillStyle = 'rgba(40,30,20,0.2)';
    ctx.fillRect(dx0 + 0.035, dy0 + 0.05, dw, dh);
    var g = ctx.createLinearGradient(dx0, dy0, dx0 + dw, dy0 + dh);
    g.addColorStop(0, '#d8ad74');
    g.addColorStop(1, '#bf915a');
    ctx.fillStyle = g;
    ctx.fillRect(dx0, dy0, dw, dh);
    if (detail) {
      ctx.strokeStyle = 'rgba(140,95,50,0.28)';
      ctx.lineWidth = 0.0025;
      var gr = mulberry32(77);
      for (var k = 0; k < 16; k++) {
        var gy = dy0 + 0.02 + k * 0.028 + gr() * 0.01;
        var amp = 0.003 + gr() * 0.006;
        var ph = gr() * 6;
        ctx.beginPath();
        for (var gx = dx0; gx <= dx0 + dw + 0.001; gx += 0.02) {
          var yy = gy + amp * Math.sin(gx * 9 + ph) + 0.002 * Math.sin(gx * 31 + ph);
          if (gx === dx0) ctx.moveTo(gx, yy); else ctx.lineTo(gx, yy);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(120,80,40,0.5)';
      ctx.lineWidth = 0.004;
      ctx.strokeRect(dx0, dy0, dw, dh);
    }

    /* ruler along the top edge */
    ctx.fillStyle = 'rgba(244,226,150,0.92)';
    ctx.fillRect(-0.28, -0.198, 0.3, 0.026);
    if (detail) {
      ctx.strokeStyle = 'rgba(80,60,30,0.75)';
      ctx.lineWidth = 0.0012;
      ctx.beginPath();
      for (var t = 0; t <= 30; t++) {
        var tx = -0.275 + t * 0.0096;
        ctx.moveTo(tx, -0.198);
        ctx.lineTo(tx, -0.198 + (t % 5 === 0 ? 0.011 : 0.006));
      }
      ctx.stroke();
    }

    /* open notebook, tilted a little */
    ctx.save();
    ctx.rotate(-0.06);
    ctx.fillStyle = 'rgba(40,30,20,0.22)';
    ctx.fillRect(-0.155 + 0.008, -0.108 + 0.011, 0.31, 0.216);
    ctx.fillStyle = '#2f5f9e';
    ctx.fillRect(-0.16, -0.112, 0.32, 0.224);
    ctx.fillStyle = '#fbf6e8';
    ctx.fillRect(-0.155, -0.106, 0.149, 0.212);
    ctx.fillRect(0.006, -0.106, 0.149, 0.212);
    if (seen(0.3, 40)) {
      ctx.strokeStyle = 'rgba(90,140,210,0.45)';
      ctx.lineWidth = hair(0.8);
      ctx.beginPath();
      for (var ly = -0.088; ly < 0.1; ly += 0.0085) {
        ctx.moveTo(-0.152, ly); ctx.lineTo(-0.009, ly);
        ctx.moveTo(0.009, ly); ctx.lineTo(0.152, ly);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(214,80,80,0.55)';
      ctx.beginPath(); ctx.moveTo(-0.132, -0.106); ctx.lineTo(-0.132, 0.106); ctx.stroke();
      /* spine shading */
      var sg = ctx.createLinearGradient(-0.02, 0, 0.02, 0);
      sg.addColorStop(0, 'rgba(0,0,0,0)');
      sg.addColorStop(0.5, 'rgba(60,50,30,0.25)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(-0.02, -0.106, 0.04, 0.212);
    }
    if (detail) {
      /* handwriting on the left page */
      ctx.strokeStyle = 'rgba(55,60,80,0.7)';
      ctx.lineWidth = 0.0011;
      var hr = mulberry32(9);
      for (var line = 0; line < 14; line++) {
        var by = -0.091 + line * 0.0085 * 1.5;
        if (by > 0.095) break;
        var x = -0.126;
        var end = -0.015 - hr() * 0.04;
        ctx.beginPath();
        ctx.moveTo(x, by);
        while (x < end) {
          var wl = 0.006 + hr() * 0.014;
          for (var q = 0; q < wl; q += 0.0016) {
            ctx.lineTo(x + q, by - 0.0018 - 0.0018 * Math.sin((x + q) * 2600 + line));
          }
          x += wl + 0.004;
          ctx.moveTo(x, by);
        }
        ctx.stroke();
      }
      /* a doodle on the right page: Earth, the Moon, and a dotted orbit */
      ctx.fillStyle = '#4c8fd6';
      ctx.beginPath(); ctx.arc(0.06, -0.02, 0.022, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5aa260';
      ctx.beginPath(); ctx.ellipse(0.053, -0.027, 0.009, 0.006, 0.5, 0, Math.PI * 2); ctx.ellipse(0.068, -0.01, 0.007, 0.005, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(55,60,80,0.6)';
      ctx.setLineDash([0.003, 0.003]);
      ctx.lineWidth = 0.001;
      ctx.beginPath(); ctx.ellipse(0.06, -0.02, 0.07, 0.04, -0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#b9b9b9';
      ctx.beginPath(); ctx.arc(0.125, -0.038, 0.006, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.scale(0.001, 0.001);
      ctx.fillStyle = 'rgba(55,60,80,0.75)';
      ctx.font = 'italic 11px "Comic Sans MS", "Chalkboard SE", sans-serif';
      ctx.fillText('home', 45, 26);
      ctx.restore();
    }
    ctx.restore();

    /* pencil */
    ctx.save();
    ctx.translate(0.2, -0.04);
    ctx.rotate(1.1);
    ctx.fillStyle = 'rgba(40,30,20,0.22)';
    ctx.fillRect(-0.085 + 0.004, -0.0035 + 0.006, 0.17, 0.007);
    ctx.fillStyle = '#f2c23c';
    ctx.fillRect(-0.07, -0.0036, 0.135, 0.0072);
    if (detail) {
      ctx.fillStyle = '#dca42a';
      ctx.fillRect(-0.07, 0.0008, 0.135, 0.0028);
    }
    ctx.fillStyle = '#e8c79a';
    ctx.beginPath(); ctx.moveTo(0.065, -0.0036); ctx.lineTo(0.083, 0); ctx.lineTo(0.065, 0.0036); ctx.fill();
    ctx.fillStyle = '#3b3b40';
    ctx.beginPath(); ctx.moveTo(0.078, -0.001); ctx.lineTo(0.0845, 0); ctx.lineTo(0.078, 0.001); ctx.fill();
    ctx.fillStyle = '#b9bcc4';
    ctx.fillRect(-0.079, -0.0038, 0.009, 0.0076);
    ctx.fillStyle = '#ee8c9a';
    ctx.beginPath(); rrect(ctx, -0.088, -0.0038, 0.0095, 0.0076, 0.0025); ctx.fill();
    ctx.restore();

    /* apple */
    ctx.fillStyle = 'rgba(40,30,20,0.22)';
    ctx.beginPath(); ctx.arc(-0.235 + 0.018, -0.085 + 0.024, 0.041, 0, Math.PI * 2); ctx.fill();
    var ag = ctx.createRadialGradient(-0.25, -0.1, 0.004, -0.235, -0.085, 0.045);
    ag.addColorStop(0, '#ff8a6a');
    ag.addColorStop(0.55, '#d9412f');
    ag.addColorStop(1, '#9c2420');
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.arc(-0.235, -0.085, 0.041, 0, Math.PI * 2); ctx.fill();
    if (detail) {
      ctx.fillStyle = 'rgba(120,30,20,0.6)';
      ctx.beginPath(); ctx.arc(-0.235, -0.085, 0.006, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5b3a1e';
      ctx.lineWidth = 0.003;
      ctx.beginPath(); ctx.moveTo(-0.235, -0.085); ctx.lineTo(-0.228, -0.097); ctx.stroke();
      ctx.fillStyle = '#5c9a3c';
      ctx.beginPath(); ctx.ellipse(-0.217, -0.1, 0.013, 0.006, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(-0.252, -0.104, 0.009, 0.005, -0.7, 0, Math.PI * 2); ctx.fill();
    }

    /* eraser and water bottle */
    ctx.save();
    ctx.translate(0.235, 0.13);
    ctx.rotate(0.3);
    ctx.fillStyle = 'rgba(40,30,20,0.2)';
    ctx.fillRect(-0.025 + 0.004, -0.012 + 0.006, 0.05, 0.024);
    ctx.fillStyle = '#f4b6c2';
    ctx.fillRect(-0.025, -0.012, 0.05, 0.024);
    ctx.fillStyle = '#3f78c2';
    ctx.fillRect(-0.008, -0.012, 0.03, 0.024);
    ctx.restore();
    ctx.fillStyle = 'rgba(40,30,20,0.22)';
    ctx.beginPath(); ctx.arc(-0.24 + 0.02, 0.13 + 0.03, 0.036, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2fa59a';
    ctx.beginPath(); ctx.arc(-0.24, 0.13, 0.036, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9eef0';
    ctx.beginPath(); ctx.arc(-0.24, 0.13, 0.019, 0, Math.PI * 2); ctx.fill();
    if (detail) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(-0.252, 0.117, 0.008, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawRoom(ctx) {
    if (!roomItems) buildRoom();
    var fx0 = -4.5, fy0 = -4.2, fx1 = 4.5, fy1 = 3.3;
    rect(ctx, fx0, fy0, fx1, fy1, C.floor);
    /* vinyl tiles */
    if (seen(0.3, 5)) {
      ctx.strokeStyle = 'rgba(120,100,80,0.13)';
      ctx.lineWidth = hair(1);
      ctx.beginPath();
      for (var tx = fx0; tx <= fx1 + 0.01; tx += 0.3) { if (tx >= V.x0 - 0.3 && tx <= V.x1 + 0.3) { ctx.moveTo(tx, fy0); ctx.lineTo(tx, fy1); } }
      for (var ty = fy0; ty <= fy1 + 0.01; ty += 0.3) { if (ty >= V.y0 - 0.3 && ty <= V.y1 + 0.3) { ctx.moveTo(fx0, ty); ctx.lineTo(fx1, ty); } }
      ctx.stroke();
    }
    /* sunlight through the windows on the left wall */
    ctx.fillStyle = 'rgba(255,238,185,0.32)';
    ctx.beginPath();
    [-2.9, -0.5, 1.9].forEach(function (wy) {
      ctx.moveTo(fx0, wy - 0.8); ctx.lineTo(fx0, wy + 0.8); ctx.lineTo(fx0 + 2.4, wy + 2.0); ctx.lineTo(fx0 + 2.4, wy + 0.4); ctx.closePath();
    });
    ctx.fill();

    /* reading rug and cubbies at the back */
    ctx.fillStyle = '#4d6fa8';
    ctx.beginPath(); rrect(ctx, 1.7, 2.05, 2.6, 0.95, 0.12); ctx.fill();
    if (seen(0.2, 4)) {
      ctx.strokeStyle = 'rgba(255,220,140,0.6)';
      ctx.lineWidth = 0.05;
      ctx.beginPath(); rrect(ctx, 1.82, 2.17, 2.36, 0.71, 0.08); ctx.stroke();
    }
    var bins = ['#e05d4f', '#f0b43c', '#4caf6a', '#3f8fd0', '#9a6cc8'];
    for (var b = 0; b < 12; b++) {
      var bx = -4.35 + b * 0.47;
      rect(ctx, bx, 2.98, bx + 0.43, 3.28, '#f3ede0');
      rect(ctx, bx + 0.05, 3.02, bx + 0.38, 3.24, bins[b % bins.length]);
    }
    /* teacher's desk, laptop and mug */
    drawDeskTop(ctx, -3.3, -3.45, 1.5, 0.72);
    rect(ctx, -3.6, -3.62, -3.15, -3.32, '#3a3e48');
    rect(ctx, -3.57, -3.6, -3.18, -3.43, '#8fb8e0');
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(-2.75, -3.6, 0.045, 0, Math.PI * 2); ctx.fill();
    rect(ctx, -3.05, -3.4, -2.75, -3.2, '#fbf8f0');
    drawChair(ctx, -3.3, -2.9, '#4a4f5a');
    /* whiteboard on the front wall */
    rect(ctx, -2.4, -4.2, 2.4, -4.1, '#f7f8fa');
    rect(ctx, -2.4, -4.1, 2.4, -4.06, '#b9bec8');
    ['#2c5fb0', '#c2413f', '#2f8a50'].forEach(function (c, i) { rect(ctx, -0.4 + i * 0.16, -4.1, -0.3 + i * 0.16, -4.075, c); });
    /* plants and bin */
    drawTrees(ctx, [4.15, -3.85, 0.26, 4.15, 1.55, 0.24, -4.15, 2.55, 0.22], 2);
    ctx.fillStyle = '#7d8590'; ctx.beginPath(); ctx.arc(4.2, -2.1, 0.16, 0, Math.PI * 2); ctx.fill();

    /* the other desks */
    roomItems.desks.forEach(function (d) {
      if (!vis(d.x - 0.4, d.y - 0.3, d.x + 0.4, d.y + 0.7)) return;
      drawChair(ctx, d.x, d.y + 0.45, d.chair);
      drawDeskTop(ctx, d.x, d.y + 0.03, 0.64, 0.47);
      if (d.book && seen(0.2, 3)) {
        ctx.save();
        ctx.translate(d.x - 0.05, d.y);
        ctx.rotate(d.tilt);
        ctx.fillStyle = d.book;
        ctx.fillRect(-0.11, -0.14, 0.22, 0.28);
        ctx.restore();
      }
      if (d.pencil && seen(0.15, 6)) rect(ctx, d.x + 0.14, d.y - 0.12, d.x + 0.152, d.y + 0.04, '#f2c23c');
    });
    drawMyDesk(ctx);

    /* walls, windows and the door */
    ctx.fillStyle = C.wall;
    ctx.fillRect(ROOM.x0, ROOM.y0, ROOM.x1 - ROOM.x0, 0.2);
    ctx.fillRect(ROOM.x0, ROOM.y1 - 0.2, ROOM.x1 - ROOM.x0, 0.2);
    ctx.fillRect(ROOM.x0, ROOM.y0, 0.2, ROOM.y1 - ROOM.y0);
    ctx.fillRect(ROOM.x1 - 0.2, ROOM.y0, 0.2, ROOM.y1 - ROOM.y0);
    ctx.fillStyle = '#a9d2f0';
    [-2.9, -0.5, 1.9].forEach(function (wy) { ctx.fillRect(ROOM.x0 + 0.06, wy - 0.8, 0.08, 1.6); });
    rect(ctx, 4.5, -3.55, 4.7, -2.65, C.floor);
    if (seen(0.9, 6)) {
      ctx.strokeStyle = 'rgba(69,74,87,0.6)';
      ctx.lineWidth = hair(1.2);
      ctx.beginPath(); ctx.moveTo(4.5, -3.55); ctx.lineTo(3.62, -3.55); ctx.arc(4.5, -3.55, 0.88, Math.PI, Math.PI / 2, true); ctx.stroke();
    }
  }

  /* ════════════════════════════════════════════════════════════════════
     Level 4: the school lot (a floor-plan cutaway, so you can see in)
     ════════════════════════════════════════════════════════════════════ */
  var SCHOOL = { x0: -125, y0: -95, x1: 135, y1: 90 };
  var BLD = { x0: -42.3, y0: -4.4, x1: 51.7, y1: 15 };
  var school = null;

  function buildSchool() {
    var r = mulberry32(1903);
    var cars = [];
    function stallRow(y0, facingDown) {
      for (var x = -38; x < 68; x += 2.7) {
        if (r() < 0.32) continue;
        cars.push(x + 1.35, y0 + 2.75, pick(CAR_COLORS, r()), facingDown ? 1 : -1);
      }
    }
    stallRow(26, true); stallRow(38.5, false); stallRow(44, true); stallRow(56.5, false);
    var trees = [];
    function addTree(x, y, rad) { trees.push(x, y, rad); }
    for (var x = -118; x < 130; x += 9 + r() * 7) { addTree(x, -90 + r() * 2, 3.5 + r() * 2.5); addTree(x + 3, 85 - r() * 2, 3.5 + r() * 2.5); }
    for (var y = -80; y < 80; y += 10 + r() * 8) { addTree(-120 + r() * 2, y, 3.5 + r() * 2.5); addTree(130 - r() * 2, y, 3.5 + r() * 2.5); }
    for (var k = 0; k < 14; k++) addTree(-50 + r() * 100, 66 + r() * 14, 3 + r() * 3);
    for (k = 0; k < 10; k++) addTree(-118 + r() * 60, 50 + r() * 30, 3 + r() * 3);
    school = { cars: cars, trees: trees };
  }

  function drawDeskDots(ctx, cx, cy) {
    if (!seen(0.6, 1)) return;
    ctx.beginPath();
    DESK_ROWS.forEach(function (y) {
      DESK_COLS.forEach(function (x) { ctx.rect(cx + x - 0.32, cy + y - 0.2, 0.64, 0.47); });
    });
    ctx.rect(cx - 4.05, cy - 3.81, 1.5, 0.72);
    ctx.fillStyle = C.wood;
    ctx.fill();
  }

  function drawSchool(ctx) {
    if (!school) buildSchool();
    var o, i, x;
    /* playing field and track */
    var tcx = 40, tcy = -48, half = 42, rin = 30, band = 7;
    function stadium(rad) {
      ctx.beginPath();
      ctx.moveTo(tcx - half, tcy - rad);
      ctx.lineTo(tcx + half, tcy - rad);
      ctx.arc(tcx + half, tcy, rad, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(tcx - half, tcy + rad);
      ctx.arc(tcx - half, tcy, rad, Math.PI / 2, Math.PI * 1.5);
      ctx.closePath();
    }
    stadium(rin + band); ctx.fillStyle = '#b6553d'; ctx.fill();
    stadium(rin); ctx.fillStyle = '#79a956'; ctx.fill();
    if (seen(1.2, 1)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(0.08, hair(0.6));
      for (var lane = 1; lane < 6; lane++) { stadium(rin + lane * 1.2); ctx.stroke(); }
      /* mowing stripes and soccer lines */
      ctx.save(); stadium(rin); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (x = tcx - 75; x < tcx + 75; x += 10) ctx.fillRect(x, tcy - rin, 5, rin * 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = Math.max(0.12, hair(0.7));
      ctx.strokeRect(tcx - 50, tcy - 27, 100, 54);
      ctx.beginPath(); ctx.moveTo(tcx, tcy - 27); ctx.lineTo(tcx, tcy + 27); ctx.stroke();
      ctx.beginPath(); ctx.arc(tcx, tcy, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(tcx - 50, tcy - 12, 14, 24); ctx.strokeRect(tcx + 36, tcy - 12, 14, 24);
    }

    /* playground, court and garden */
    ctx.fillStyle = '#cfa874';
    ctx.beginPath(); rrect(ctx, -115, -84, 58, 62, 10); ctx.fill();
    [[-104, -72, 14, 9, '#d9534a'], [-86, -70, 9, 16, '#3f8fd0'], [-100, -50, 18, 6, '#f0b43c'], [-78, -46, 7, 7, '#4caf6a']].forEach(function (p) {
      o = shadowOff(1.5);
      rect(ctx, p[0] + o[0], p[1] + o[1], p[0] + p[2] + o[0], p[1] + p[3] + o[1], C.shadow);
      rect(ctx, p[0], p[1], p[0] + p[2], p[1] + p[3], p[4]);
    });
    if (seen(0.3, 1)) {
      ctx.strokeStyle = '#5b5f6b';
      ctx.lineWidth = 0.25;
      ctx.strokeRect(-110, -38, 16, 6);
      ctx.fillStyle = '#2f3440';
      for (i = 0; i < 4; i++) ctx.fillRect(-108 + i * 3.8, -35.6, 1.1, 0.6);
    }
    rect(ctx, -112, -12, -84, 22, C.asphaltLight);
    if (seen(0.2, 1)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = Math.max(0.08, hair(0.6));
      ctx.strokeRect(-105.5, -9, 15, 28);
      ctx.beginPath(); ctx.moveTo(-105.5, 5); ctx.lineTo(-90.5, 5); ctx.stroke();
      ctx.beginPath(); ctx.arc(-98, 5, 1.8, 0, Math.PI * 2); ctx.stroke();
    }
    for (i = 0; i < 4; i++) {
      rect(ctx, -76, 28 + i * 5, -58, 31 + i * 5, '#7a5a3a');
      if (seen(0.5, 1)) rect(ctx, -75, 29 + i * 5, -59, 30 + i * 5, '#5c9a3c');
    }

    /* bus lane, walkway, parking */
    rect(ctx, -46, 18.5, 72, 25, C.asphalt);
    rect(ctx, -40, 26, 70, 62.5, C.asphalt);
    rect(ctx, 60, 25, 70, 90, C.asphalt);
    rect(ctx, -3, 15, 3, 26, C.concrete);
    if (seen(0.3, 1)) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (i = 0; i < 5; i++) ctx.fillRect(-2.5 + i * 1.2, 18.7, 0.6, 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = Math.max(0.1, hair(0.6));
      ctx.beginPath();
      [26, 38.5, 44, 56.5].forEach(function (y0, row) {
        var y1 = row % 2 ? y0 - 5.5 : y0 + 5.5;
        for (x = -38; x <= 68; x += 2.7) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
      });
      ctx.stroke();
    }
    /* buses */
    [[-36, 19.6], [-21, 19.6]].forEach(function (b) {
      o = shadowOff(2.8);
      rect(ctx, b[0] + o[0], b[1] + o[1], b[0] + 12 + o[0], b[1] + 2.5 + o[1], C.shadow);
      ctx.fillStyle = '#f2b81f'; ctx.beginPath(); rrect(ctx, b[0], b[1], 12, 2.5, 0.5); ctx.fill();
      if (seen(1, 2)) { rect(ctx, b[0] + 0.6, b[1] + 0.4, b[0] + 11.4, b[1] + 2.1, '#e3a512'); }
    });
    /* cars */
    var cars = school.cars;
    if (seen(1.9, 0.8)) {
      for (i = 0; i < cars.length; i += 4) {
        var cx = cars[i], cy = cars[i + 1];
        if (!vis(cx - 3, cy - 3, cx + 3, cy + 3)) continue;
        o = shadowOff(1.4);
        ctx.fillStyle = C.shadow;
        ctx.fillRect(cx - 0.95 + o[0], cy - 2.25 + o[1], 1.9, 4.5);
        ctx.fillStyle = cars[i + 2];
        ctx.beginPath(); rrect(ctx, cx - 0.95, cy - 2.25, 1.9, 4.5, 0.45); ctx.fill();
        if (seen(1.9, 6)) {
          ctx.fillStyle = 'rgba(30,40,55,0.75)';
          var wy = cars[i + 3] > 0 ? cy + 0.6 : cy - 1.4;
          ctx.fillRect(cx - 0.75, wy, 1.5, 0.8);
        }
      }
    }

    /* the building: shadow, then a cut-away plan */
    o = shadowOff(4);
    rect(ctx, BLD.x0 + o[0], BLD.y0 + o[1], BLD.x1 + o[0], BLD.y1 + o[1], 'rgba(20,28,20,0.28)');
    rect(ctx, -6, 15, 6, 18.5, '#9aa0aa');
    rect(ctx, BLD.x0, BLD.y0, BLD.x1, BLD.y1, '#e6e0d2');
    rect(ctx, BLD.x0, 3.5, BLD.x1, 6.5, '#d4cdbd');
    for (i = -4; i <= 5; i++) {
      x = -4.7 + 9.4 * i;
      if (i !== 0) {
        rect(ctx, x + 0.2, -4.2, x + 9.2, 3.3, i % 2 ? '#e9e2d2' : '#e2dacb');
        drawDeskDots(ctx, x + 4.7, 0);
      }
    }
    /* lockers along the corridor */
    if (seen(0.4, 1)) {
      var lc = ['#3f78c2', '#2f9a8a', '#3f78c2', '#c2413f'];
      for (x = BLD.x0 + 1; x < BLD.x1 - 1; x += 0.45) {
        if (Math.abs(x - 4) < 1) continue;
        rect(ctx, x, 3.5, x + 0.4, 3.9, lc[Math.floor((x + 100) / 9.4) % lc.length]);
      }
    }
    /* gym, cafeteria, library, office */
    rect(ctx, -42.1, 6.7, -14.2, 14.8, '#d9ab70');
    if (seen(0.3, 1)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = Math.max(0.06, hair(0.6));
      ctx.strokeRect(-40.2, 7.3, 24.2, 6.9);
      ctx.beginPath(); ctx.moveTo(-28.1, 7.3); ctx.lineTo(-28.1, 14.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(-28.1, 10.75, 1.6, 0, Math.PI * 2); ctx.stroke();
    }
    rect(ctx, -13.8, 6.7, 9.8, 14.8, '#ece6d8');
    if (seen(0.8, 1)) {
      ctx.fillStyle = '#c4a57c';
      for (var ty2 = 7.8; ty2 < 14; ty2 += 2.2) ctx.fillRect(-12, ty2, 19.5, 0.8);
    }
    rect(ctx, 10.2, 6.7, 29.8, 14.8, '#e4dccb');
    if (seen(0.5, 1)) {
      ctx.fillStyle = '#8a5a3a';
      for (x = 11.2; x < 20; x += 1.6) ctx.fillRect(x, 7.4, 0.5, 4.2);
      ctx.fillStyle = C.wood;
      ctx.beginPath(); circle(ctx, 24, 9.5, 1.1); circle(ctx, 24, 13, 1.1); circle(ctx, 27.5, 11.2, 1.1); ctx.fill();
    }
    rect(ctx, 30.2, 6.7, 51.5, 14.8, '#e9e3d6');
    /* walls */
    ctx.strokeStyle = C.wall;
    ctx.lineWidth = Math.max(0.2, hair(0.7));
    ctx.beginPath();
    for (i = -4; i <= 6; i++) { x = -4.7 + 9.4 * i; ctx.moveTo(x, BLD.y0); ctx.lineTo(x, 3.5); }
    ctx.moveTo(BLD.x0, 3.5); ctx.lineTo(BLD.x1, 3.5);
    ctx.moveTo(BLD.x0, 6.5); ctx.lineTo(BLD.x1, 6.5);
    [-14, 10, 30].forEach(function (wx) { ctx.moveTo(wx, 6.5); ctx.lineTo(wx, BLD.y1); });
    for (x = 35.5; x < 51; x += 5.3) { ctx.moveTo(x, 6.5); ctx.lineTo(x, 10.5); }
    ctx.stroke();
    ctx.lineWidth = Math.max(0.4, hair(1));
    ctx.strokeRect(BLD.x0, BLD.y0, BLD.x1 - BLD.x0, BLD.y1 - BLD.y0);

    /* trees, flagpole, fence */
    drawTrees(ctx, school.trees);
    if (seen(0.3, 1)) {
      ctx.fillStyle = '#c9ccd2'; ctx.beginPath(); ctx.arc(10, 21.5, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,30,30,0.25)'; ctx.lineWidth = 0.2;
      ctx.beginPath(); ctx.moveTo(10, 21.5); ctx.lineTo(18, 32); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(70,74,80,0.55)';
    ctx.lineWidth = Math.max(0.15, hair(0.6));
    ctx.strokeRect(SCHOOL.x0 + 1, SCHOOL.y0 + 1, SCHOOL.x1 - SCHOOL.x0 - 2, SCHOOL.y1 - SCHOOL.y0 - 2);
  }

  /* ════════════════════════════════════════════════════════════════════
     Level 3: the neighbourhood (24 × 22 blocks between four arterials)
     ════════════════════════════════════════════════════════════════════ */
  var HOOD = { x0: ART.x0, y0: ART.y0, x1: ART.x0 + ART.dx, y1: ART.y0 + ART.dy };
  var hood = null;

  /* One block of houses, in block-local metres (block is 125 × 87.5, streets outside it).
     Shared by the neighbourhood (drawn per house) and the town (as a pattern tile). */
  function blockHouses(r, out, ox, oy) {
    for (var row = 0; row < 2; row++) {
      for (var lot = 0; lot < 8; lot++) {
        var lx = ox + lot * 15.625;
        var w = 9 + r() * 3.5;
        var d = 8.5 + r() * 3;
        var x = lx + (15.625 - w) / 2 + (r() - 0.5) * 2;
        var y = row === 0 ? oy + 7 + r() * 2 : oy + 87.5 - 7 - r() * 2 - d;
        var roof = Math.floor(r() * ROOFS.length);
        var drive = r() < 0.5 ? x - 3.4 : x + w;
        out.houses.push(x, y, w, d, roof, drive, row);
        var nt = r() < 0.75 ? 1 + Math.floor(r() * 2) : 0;
        for (var t = 0; t < nt; t++) {
          var ty = row === 0 ? oy + 22 + r() * 18 : oy + 47 + r() * 18;
          out.trees.push(lx + 3 + r() * 10, ty, 2.2 + r() * 2.4);
        }
        if (r() < 0.04) out.pools.push(lx + 4 + r() * 4, row === 0 ? oy + 24 : oy + 56);
      }
    }
  }

  function buildHood() {
    var out = { houses: [], trees: [], pools: [], parks: [], big: [], index: new Int32Array(24 * 22 * 4) };
    for (var i = -11; i <= 12; i++) {
      for (var j = -10; j <= 11; j++) {
        var cell = ((i + 11) * 22 + (j + 10)) << 2;
        out.index[cell] = out.houses.length / 7;
        out.index[cell + 2] = out.trees.length / 3;
        fillBlock(i, j);
        out.index[cell + 1] = out.houses.length / 7;
        out.index[cell + 3] = out.trees.length / 3;
      }
    }
    function fillBlock(i, j) {
        if ((i === 0 || i === 1) && (j === 0 || j === 1)) return; // the school lot
        var bx = GRID.x0 + i * GRID.dx + 5;
        var by = GRID.y0 + j * GRID.dy + 5;
        if (bx < HOOD.x0 || bx + 125 > HOOD.x1 || by < HOOD.y0 || by + 87.5 > HOOD.y1) return;
        var h = hash2(i, j, 31);
        var r = mulberry32((i * 7919) ^ (j * 104729) ^ 0x5bd1);
        if (h < 0.055) {
          out.parks.push(bx, by);
          for (var t = 0; t < 14; t++) out.trees.push(bx + 8 + r() * 109, by + 8 + r() * 71, 3 + r() * 3);
        } else if (h < 0.075) {
          out.big.push(bx, by, r());
        } else {
          blockHouses(r, out, bx, by);
        }
    }
    var houses = out.houses;
    out.houses = new Float32Array(houses);
    out.trees = new Float32Array(out.trees);
    hood = out;
  }

  function drawStreets(ctx, X0, Y0, X1, Y1, withSidewalk) {
    var i0 = Math.ceil((Math.max(X0, V.x0 - 10) - GRID.x0) / GRID.dx);
    var i1 = Math.floor((Math.min(X1, V.x1 + 10) - GRID.x0) / GRID.dx);
    var j0 = Math.ceil((Math.max(Y0, V.y0 - 10) - GRID.y0) / GRID.dy);
    var j1 = Math.floor((Math.min(Y1, V.y1 + 10) - GRID.y0) / GRID.dy);
    var ya = Math.max(Y0, V.y0 - 10), yb = Math.min(Y1, V.y1 + 10);
    var xa = Math.max(X0, V.x0 - 10), xb = Math.min(X1, V.x1 + 10);
    var i, j, x, y;
    if (withSidewalk && seen(2, 1.2)) {
      ctx.fillStyle = C.sidewalk;
      ctx.beginPath();
      for (i = i0; i <= i1; i++) { x = GRID.x0 + i * GRID.dx; ctx.rect(x - 5, ya, 10, yb - ya); }
      for (j = j0; j <= j1; j++) { y = GRID.y0 + j * GRID.dy; ctx.rect(xa, y - 5, xb - xa, 10); }
      ctx.fill();
    }
    var hw = withSidewalk && seen(2, 1.2) ? 3.2 : 4.2;
    ctx.fillStyle = C.asphalt;
    ctx.beginPath();
    for (i = i0; i <= i1; i++) { x = GRID.x0 + i * GRID.dx; ctx.rect(x - hw, ya, hw * 2, yb - ya); }
    for (j = j0; j <= j1; j++) { y = GRID.y0 + j * GRID.dy; ctx.rect(xa, y - hw, xb - xa, hw * 2); }
    ctx.fill();
    drawCollectors(ctx, xa, ya, xb, yb);
  }

  /* Every sixth street is a wider collector road. The town draws the same ones over its
     pattern, so the grid still reads from kilometres up and the two levels agree. */
  var COLLECTOR = 6;
  function drawCollectors(ctx, xa, ya, xb, yb) {
    /* fade out as they crowd together, so far views don't turn into graph paper */
    var a = Math.max(0, Math.min(1, (GRID.dy * COLLECTOR * V.s - 10) / 30));
    if (a <= 0) return;
    var hw = Math.max(6, hair(0.8));
    var i0 = Math.ceil((xa - GRID.x0) / (GRID.dx * COLLECTOR));
    var i1 = Math.floor((xb - GRID.x0) / (GRID.dx * COLLECTOR));
    var j0 = Math.ceil((ya - GRID.y0) / (GRID.dy * COLLECTOR));
    var j1 = Math.floor((yb - GRID.y0) / (GRID.dy * COLLECTOR));
    ctx.fillStyle = 'rgba(93,97,105,' + a + ')';
    ctx.beginPath();
    for (var i = i0; i <= i1; i++) { var x = GRID.x0 + i * GRID.dx * COLLECTOR; ctx.rect(x - hw, ya, hw * 2, yb - ya); }
    for (var j = j0; j <= j1; j++) { var y = GRID.y0 + j * GRID.dy * COLLECTOR; ctx.rect(xa, y - hw, xb - xa, hw * 2); }
    ctx.fill();
  }

  function drawArterial(ctx, vertical, at, from, to) {
    var hw = ART.w / 2;
    if (vertical) {
      if (at + hw < V.x0 || at - hw > V.x1) return;
      from = Math.max(from, V.y0 - 20); to = Math.min(to, V.y1 + 20);
      rect(ctx, at - hw - 2, from, at + hw + 2, to, C.sidewalk);
      rect(ctx, at - hw, from, at + hw, to, C.asphalt);
      if (seen(0.3, 0.6)) rect(ctx, at - 0.25, from, at + 0.25, to, C.yellowLine);
    } else {
      if (at + hw < V.y0 || at - hw > V.y1) return;
      from = Math.max(from, V.x0 - 20); to = Math.min(to, V.x1 + 20);
      rect(ctx, from, at - hw - 2, to, at + hw + 2, C.sidewalk);
      rect(ctx, from, at - hw, to, at + hw, C.asphalt);
      if (seen(0.3, 0.6)) rect(ctx, from, at - 0.25, to, at + 0.25, C.yellowLine);
    }
  }

  function drawHood(ctx) {
    if (!hood) buildHood();
    var i, n, x, y, o;
    /* From far away the houses are a pixel or two: show the town's block pattern (the same
       grid), fading into individual houses as you come closer, so the square never shows. */
    var vec = Math.max(0, Math.min(1, (V.s - 0.3) / 0.2));
    if (vec < 1) {
      ctx.fillStyle = blockPattern(ctx);
      ctx.fillRect(Math.max(HOOD.x0, V.x0), Math.max(HOOD.y0, V.y0), Math.min(HOOD.x1, V.x1) - Math.max(HOOD.x0, V.x0), Math.min(HOOD.y1, V.y1) - Math.max(HOOD.y0, V.y0));
      drawCollectors(ctx, Math.max(HOOD.x0, V.x0), Math.max(HOOD.y0, V.y0), Math.min(HOOD.x1, V.x1), Math.min(HOOD.y1, V.y1));
    }
    if (vec <= 0) { drawHoodSpecials(ctx); drawHoodEdges(ctx); return; }
    ctx.save();
    ctx.globalAlpha = vec;
    drawStreets(ctx, HOOD.x0, HOOD.y0, HOOD.x1, HOOD.y1, true);
    drawHoodSpecials(ctx);
    drawHoodHouses(ctx);
    ctx.restore();
    drawHoodEdges(ctx);
  }

  function drawHoodSpecials(ctx) {
    var i, x, y, o;

    /* parks and the odd church / corner store */
    for (i = 0; i < hood.parks.length; i += 2) {
      x = hood.parks[i]; y = hood.parks[i + 1];
      if (!vis(x, y, x + 125, y + 87.5)) continue;
      rect(ctx, x, y, x + 125, y + 87.5, C.grassLight);
      if (seen(2, 1)) {
        ctx.strokeStyle = '#d8cfb8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x + 62.5, y + 43.75, 45, 30, 0, 0, Math.PI * 2); ctx.stroke();
        rect(ctx, x + 55, y + 36, x + 70, y + 51, '#cfa874');
      }
    }
    for (i = 0; i < hood.big.length; i += 3) {
      x = hood.big[i]; y = hood.big[i + 1];
      if (!vis(x, y, x + 125, y + 87.5)) continue;
      rect(ctx, x + 6, y + 40, x + 119, y + 82, C.asphaltLight);
      o = shadowOff(7);
      rect(ctx, x + 20 + o[0], y + 8 + o[1], x + 70 + o[0], y + 36 + o[1], C.shadow);
      rect(ctx, x + 20, y + 8, x + 70, y + 36, hood.big[i + 2] < 0.5 ? '#9c9a94' : '#b07a5a');
    }
  }

  /* Houses and trees are stored block by block, column by column, so the blocks in view
     are a handful of contiguous runs; only those are touched each frame. */
  function hoodRuns(kind) {
    var i0 = Math.max(-11, Math.floor((V.x0 - 20 - GRID.x0) / GRID.dx));
    var i1 = Math.min(12, Math.floor((V.x1 + 20 - GRID.x0) / GRID.dx));
    var j0 = Math.max(-10, Math.floor((V.y0 - 20 - GRID.y0) / GRID.dy));
    var j1 = Math.min(11, Math.floor((V.y1 + 20 - GRID.y0) / GRID.dy));
    var runs = [];
    for (var i = i0; i <= i1; i++) {
      var a = hood.index[(((i + 11) * 22 + (j0 + 10)) << 2) + kind * 2];
      var b = hood.index[(((i + 11) * 22 + (j1 + 10)) << 2) + kind * 2 + 1];
      if (b > a) runs.push(a, b);
    }
    return runs;
  }

  function drawHoodHouses(ctx) {
    var r, i, x, y, o, k, a, b;
    /* houses: driveways, shadows, roofs (batched by colour), ridges */
    var H = hood.houses;
    var runs = hoodRuns(0);
    var detail = seen(10, 7);
    if (seen(3.4, 1.4)) {
      ctx.fillStyle = C.concrete;
      ctx.beginPath();
      for (r = 0; r < runs.length; r += 2) {
        for (i = runs[r], b = runs[r + 1]; i < b; i++) {
          k = i * 7; y = H[k + 1];
          if (H[k + 6] === 0) ctx.rect(H[k + 5], y - 7.5, 3.4, 7.5 + H[k + 3] * 0.7);
          else ctx.rect(H[k + 5], y + H[k + 3] * 0.3, 3.4, 9.5 + H[k + 3] * 0.7);
        }
      }
      ctx.fill();
    }
    if (seen(4, 1.4)) {
      ctx.fillStyle = C.shadow;
      ctx.beginPath();
      o = shadowOff(4);
      for (r = 0; r < runs.length; r += 2) {
        for (i = runs[r], b = runs[r + 1]; i < b; i++) { k = i * 7; ctx.rect(H[k] + o[0], H[k + 1] + o[1], H[k + 2], H[k + 3]); }
      }
      ctx.fill();
    }
    for (var c = 0; c < ROOFS.length; c++) {
      ctx.fillStyle = ROOFS[c];
      ctx.beginPath();
      for (r = 0; r < runs.length; r += 2) {
        for (i = runs[r], b = runs[r + 1]; i < b; i++) { k = i * 7; if (H[k + 4] === c) ctx.rect(H[k], H[k + 1], H[k + 2], H[k + 3]); }
      }
      ctx.fill();
    }
    if (detail) {
      /* the sunny half of each roof is lighter; ridge down the middle */
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      for (r = 0; r < runs.length; r += 2) {
        for (i = runs[r], b = runs[r + 1]; i < b; i++) { k = i * 7; ctx.rect(H[k], H[k + 1], H[k + 2], H[k + 3] / 2); }
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = hair(1);
      ctx.beginPath();
      for (r = 0; r < runs.length; r += 2) {
        for (i = runs[r], b = runs[r + 1]; i < b; i++) {
          k = i * 7; x = H[k]; y = H[k + 1] + H[k + 3] / 2;
          ctx.moveTo(x + 1, y); ctx.lineTo(x + H[k + 2] - 1, y);
        }
      }
      ctx.stroke();
    }
    if (seen(3, 1.5)) {
      ctx.fillStyle = '#6cc3df';
      ctx.beginPath();
      for (i = 0; i < hood.pools.length; i += 2) { x = hood.pools[i]; y = hood.pools[i + 1]; if (vis(x, y, x + 8, y + 4)) rrect(ctx, x, y, 7, 3.6, 1); }
      ctx.fill();
    }
    drawTrees(ctx, hood.trees, 0.9, hoodRuns(1));
  }

  function drawHoodEdges(ctx) {
    /* the arterials around the edge */
    drawArterial(ctx, true, HOOD.x0, HOOD.y0, HOOD.y1);
    drawArterial(ctx, true, HOOD.x1, HOOD.y0, HOOD.y1);
    drawArterial(ctx, false, HOOD.y0, HOOD.x0, HOOD.x1);
    drawArterial(ctx, false, HOOD.y1, HOOD.x0, HOOD.x1);
  }

  /* ════════════════════════════════════════════════════════════════════
     Level 2: the town (5 × 5 arterial squares, river, downtown, lake)
     ════════════════════════════════════════════════════════════════════ */
  var TOWN = { x0: ART.x0 - 2 * ART.dx, y0: ART.y0 - 2 * ART.dy, x1: ART.x0 + 3 * ART.dx, y1: ART.y0 + 3 * ART.dy };
  var LAKE = { x: -3235, y: 2140, rx: 1200, ry: 780 };
  var RAIL_Y = -4300;
  var FREEWAY_Y = 4300;
  var town = null;
  var blockTiles = null;

  /* The residential block as a repeating tile, aligned to the same street grid as the
     neighbourhood so streets run on without a seam. Three resolutions, because patterns
     don't mipmap and a 1 m/px tile shimmers when drawn at 8 m/px. */
  function getBlockTiles() {
    if (blockTiles) return blockTiles;
    var PPM = 2;
    var tw = Math.round(GRID.dx * PPM), th = Math.round(GRID.dy * PPM);
    var c = document.createElement('canvas');
    c.width = tw; c.height = th;
    var g = c.getContext('2d');
    g.scale(PPM, PPM);
    g.fillStyle = C.grass; g.fillRect(0, 0, GRID.dx, GRID.dy);
    var out = { houses: [], trees: [], pools: [] };
    blockHouses(mulberry32(808), out, 5, 5);
    g.fillStyle = C.concrete;
    for (var i = 0; i < out.houses.length; i += 7) {
      var h = out.houses;
      if (h[i + 6] === 0) g.fillRect(h[i + 5], h[i + 1] - 7.5, 3.4, 7.5 + h[i + 3] * 0.7);
      else g.fillRect(h[i + 5], h[i + 1] + h[i + 3] * 0.3, 3.4, 9.5 + h[i + 3] * 0.7);
    }
    for (i = 0; i < out.houses.length; i += 7) {
      h = out.houses;
      g.fillStyle = C.shadow; g.fillRect(h[i] + 2.2, h[i + 1] + 3, h[i + 2], h[i + 3]);
      g.fillStyle = ROOFS[h[i + 4]]; g.fillRect(h[i], h[i + 1], h[i + 2], h[i + 3]);
    }
    for (i = 0; i < out.trees.length; i += 3) {
      g.fillStyle = C.tree;
      g.beginPath(); g.arc(out.trees[i], out.trees[i + 1], out.trees[i + 2], 0, Math.PI * 2); g.fill();
    }
    /* streets on the tile's top and left edges, wrapping onto the bottom and right */
    g.fillStyle = C.sidewalk;
    g.fillRect(0, 0, GRID.dx, 5); g.fillRect(0, GRID.dy - 5, GRID.dx, 5);
    g.fillRect(0, 0, 5, GRID.dy); g.fillRect(GRID.dx - 5, 0, 5, GRID.dy);
    g.fillStyle = C.asphalt;
    g.fillRect(0, 0, GRID.dx, 3.2); g.fillRect(0, GRID.dy - 3.2, GRID.dx, 3.2);
    g.fillRect(0, 0, 3.2, GRID.dy); g.fillRect(GRID.dx - 3.2, 0, 3.2, GRID.dy);
    function down(src, f) {
      var d = document.createElement('canvas');
      d.width = Math.max(2, Math.round(src.width / f)); d.height = Math.max(2, Math.round(src.height / f));
      var dg = d.getContext('2d');
      dg.imageSmoothingQuality = 'high';
      dg.drawImage(src, 0, 0, d.width, d.height);
      return d;
    }
    var mid = down(c, 4);
    var low = down(mid, 4);
    /* average colour, for the metro area's suburbs so they match from far away */
    var lg = low.getContext('2d').getImageData(0, 0, low.width, low.height).data;
    var sum = [0, 0, 0];
    for (i = 0; i < lg.length; i += 4) { sum[0] += lg[i]; sum[1] += lg[i + 1]; sum[2] += lg[i + 2]; }
    var npx = lg.length / 4;
    blockTiles = { hi: c, mid: mid, low: low, avg: 'rgb(' + Math.round(sum[0] / npx) + ',' + Math.round(sum[1] / npx) + ',' + Math.round(sum[2] / npx) + ')' };
    return blockTiles;
  }

  function blockPattern(ctx) {
    var t = getBlockTiles();
    var pxPerM = V.px;
    var tile = pxPerM > 0.9 ? t.hi : pxPerM > 0.22 ? t.mid : t.low;
    var pat = ctx.createPattern(tile, 'repeat');
    if (pat && pat.setTransform) {
      pat.setTransform(new DOMMatrix().translate(GRID.x0, GRID.y0).scale(GRID.dx / tile.width, GRID.dy / tile.height));
    }
    return pat || t.avg;
  }

  function buildTown() {
    var r = mulberry32(5150);
    var dt = [];
    /* downtown: blocks of towers east of the river, taller toward the middle */
    var DX0 = 4300, DX1 = 7700, DY0 = -3150, DY1 = -1150;
    for (var bx = DX0; bx < DX1; bx += 105) {
      for (var by = DY0; by < DY1; by += 105) {
        var ccx = bx + 45, ccy = by + 45;
        if (Math.abs(riverX(ccy) - ccx) < 260) continue;
        var core = Math.exp(-(Math.pow((ccx - 6000) / 1300, 2) + Math.pow((ccy + 2150) / 800, 2)));
        if (r() < 0.06) { dt.push(bx, by, 90, 90, 0, -1); continue; }
        var nb = 1 + Math.floor(r() * 3);
        for (var k = 0; k < nb; k++) {
          var w = 25 + r() * 40, d = 25 + r() * 40;
          var x = bx + r() * (90 - w), y = by + r() * (90 - d);
          dt.push(x, y, w, d, 10 + core * (60 + r() * 180) + r() * 20, Math.floor(r() * 4));
        }
      }
    }
    var parks = [
      [-7800, -3100, 1800, 1250, 'golf'],
      [5400, 1700, 1200, 900, 'park'],
      [-7200, -900, 900, 1300, 'park'],
      [-900, 3500, 1600, 600, 'park']
    ];
    var schools = [];
    for (var i = -2; i <= 2; i++) {
      for (var j = -2; j <= 2; j++) {
        if (i === 0 && j === 0) continue;
        if (hash2(i, j, 7) < 0.55) {
          var sx = ART.x0 + i * ART.dx + 600 + hash2(i, j, 8) * 1800;
          var sy = ART.y0 + j * ART.dy + 400 + hash2(i, j, 9) * 1200;
          if (Math.abs(riverX(sy) - sx) > 500) schools.push(sx, sy);
        }
      }
    }
    var trees = [];
    parks.forEach(function (p) { for (var t = 0; t < (p[2] * p[3]) / 9000; t++) trees.push(p[0] + r() * p[2], p[1] + r() * p[3], 6 + r() * 10); });
    /* river banks */
    for (var ry = TOWN.y0; ry < TOWN.y1; ry += 40) { trees.push(riverX(ry) - 130 - r() * 40, ry, 6 + r() * 6); trees.push(riverX(ry) + 130 + r() * 40, ry, 6 + r() * 6); }
    var sp = new Path2D(), sl = new Path2D(), sb = new Path2D();
    var bi0 = Math.ceil((TOWN.x0 - GRID.x0) / GRID.dx), bi1 = Math.floor((TOWN.x1 - GRID.x0) / GRID.dx) - 1;
    var bj0 = Math.ceil((TOWN.y0 - GRID.y0) / GRID.dy), bj1 = Math.floor((TOWN.y1 - GRID.y0) / GRID.dy) - 1;
    for (var bi = bi0; bi <= bi1; bi++) {
      for (var bj = bj0; bj <= bj1; bj++) {
        var bx = GRID.x0 + bi * GRID.dx + 5, by = GRID.y0 + bj * GRID.dy + 5;
        if (bx >= HOOD.x0 && bx + 125 <= HOOD.x1 && by >= HOOD.y0 && by + 87.5 <= HOOD.y1) continue;
        var bh = hash2(bi, bj, 31);
        if (bh < 0.055) sp.rect(bx, by, 125, 87.5);
        else if (bh < 0.075) { sl.rect(bx + 6, by + 40, 113, 42); sb.rect(bx + 20, by + 8, 50, 28); }
      }
    }
    town = { downtown: dt, parks: parks, schools: schools, trees: new Float32Array(trees), specialParks: sp, specialLots: sl, specialBuildings: sb };
  }

  function riverPath(ctx, y0, y1, step) {
    ctx.beginPath();
    for (var y = y0; y <= y1; y += step) { if (y === y0) ctx.moveTo(riverX(y), y); else ctx.lineTo(riverX(y), y); }
    ctx.lineTo(riverX(y1), y1);
  }

  function drawTown(ctx) {
    if (!town) buildTown();
    var i, x, y, o;
    /* suburbs everywhere, then everything that isn't houses on top */
    ctx.fillStyle = blockPattern(ctx);
    ctx.fillRect(Math.max(TOWN.x0, V.x0), Math.max(TOWN.y0, V.y0), Math.min(TOWN.x1, V.x1) - Math.max(TOWN.x0, V.x0), Math.min(TOWN.y1, V.y1) - Math.max(TOWN.y0, V.y0));
    drawCollectors(ctx, Math.max(TOWN.x0, V.x0), Math.max(TOWN.y0, V.y0), Math.min(TOWN.x1, V.x1), Math.min(TOWN.y1, V.y1));
    /* the same scattering of park and corner-store blocks the neighbourhood has (same hash) */
    if (seen(125, 1.5)) {
      ctx.fillStyle = C.grassLight; ctx.fill(town.specialParks);
      ctx.fillStyle = C.asphaltLight; ctx.fill(town.specialLots);
      ctx.fillStyle = '#a19c94'; ctx.fill(town.specialBuildings);
    }

    town.parks.forEach(function (p) {
      if (!vis(p[0], p[1], p[0] + p[2], p[1] + p[3])) return;
      ctx.fillStyle = p[4] === 'golf' ? '#8cb866' : C.grassLight;
      ctx.beginPath(); rrect(ctx, p[0], p[1], p[2], p[3], 160); ctx.fill();
      if (p[4] === 'golf' && seen(30, 2)) {
        ctx.fillStyle = '#a6cc7c';
        for (var f = 0; f < 6; f++) { ctx.beginPath(); ctx.ellipse(p[0] + 250 + f * 260, p[1] + 300 + (f % 2) * 600, 90, 260, 0.3, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#e4d6a4';
        for (f = 0; f < 6; f++) { ctx.beginPath(); ctx.arc(p[0] + 320 + f * 260, p[1] + 520 + (f % 2) * 450, 22, 0, Math.PI * 2); ctx.fill(); }
      }
    });
    /* other schools: a building and a red track */
    for (i = 0; i < town.schools.length; i += 2) {
      x = town.schools[i]; y = town.schools[i + 1];
      if (!vis(x - 130, y - 95, x + 130, y + 90)) continue;
      rect(ctx, x - 125, y - 90, x + 135, y + 90, C.grassLight);
      rect(ctx, x - 40, y - 5, x + 50, y + 15, '#b8b2a6');
      ctx.fillStyle = '#b6553d'; ctx.beginPath(); ctx.ellipse(x + 40, y - 48, 78, 37, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#79a956'; ctx.beginPath(); ctx.ellipse(x + 40, y - 48, 70, 30, 0, 0, Math.PI * 2); ctx.fill();
    }
    /* lake */
    if (vis(LAKE.x - LAKE.rx - 150, LAKE.y - LAKE.ry - 150, LAKE.x + LAKE.rx + 150, LAKE.y + LAKE.ry + 150)) {
      ctx.fillStyle = C.grassLight;
      ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 130, LAKE.ry + 130, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.water;
      ctx.beginPath();
      for (var a = 0; a <= 64; a++) {
        var th = (a / 64) * Math.PI * 2;
        var rr = 1 + 0.08 * Math.sin(3 * th + 1) + 0.05 * Math.sin(7 * th);
        var lx = LAKE.x + Math.cos(th) * LAKE.rx * rr, ly = LAKE.y + Math.sin(th) * LAKE.ry * rr;
        if (a) ctx.lineTo(lx, ly); else ctx.moveTo(lx, ly);
      }
      ctx.fill();
    }
    /* downtown towers with shadows, tallest last */
    var D = town.downtown;
    if (vis(4200, -3250, 7800, -1050)) {
      rect(ctx, 4300, -3150, 7700, -1150, '#8f9196');
      if (seen(10, 0.8)) {
        ctx.fillStyle = 'rgba(25,30,40,0.3)';
        ctx.beginPath();
        for (i = 0; i < D.length; i += 6) {
          if (D[i + 5] < 0) continue;
          o = shadowOff(D[i + 4] * 0.5);
          ctx.rect(D[i] + o[0], D[i + 1] + o[1], D[i + 2], D[i + 3]);
        }
        ctx.fill();
      }
      var tones = ['#bdbbb6', '#a6acb5', '#c6c0b4', '#9aa1ac'];
      for (var tn = -1; tn < 4; tn++) {
        ctx.fillStyle = tn < 0 ? C.grassLight : tones[tn];
        ctx.beginPath();
        for (i = 0; i < D.length; i += 6) if (D[i + 5] === tn) ctx.rect(D[i], D[i + 1], D[i + 2], D[i + 3]);
        ctx.fill();
      }
      if (seen(10, 4)) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        for (i = 0; i < D.length; i += 6) if (D[i + 5] >= 0 && D[i + 4] > 80) ctx.rect(D[i] + 3, D[i + 1] + 3, D[i + 2] * 0.45, D[i + 3] - 6);
        ctx.fill();
      }
    }
    /* river with green banks */
    var ry0 = Math.max(TOWN.y0, V.y0 - 300), ry1 = Math.min(TOWN.y1, V.y1 + 300);
    if (ry1 > ry0) {
      var step = Math.max(10, 4 / V.s);
      ctx.lineJoin = 'round';
      riverPath(ctx, ry0, ry1, step);
      ctx.strokeStyle = C.shore; ctx.lineWidth = Math.max(260, hair(3)); ctx.stroke();
      ctx.strokeStyle = C.water; ctx.lineWidth = Math.max(170, hair(2)); ctx.stroke();
    }
    drawTrees(ctx, town.trees, 0.8);
    /* railway */
    if (RAIL_Y + 6 > V.y0 && RAIL_Y - 6 < V.y1) {
      rect(ctx, TOWN.x0, RAIL_Y - 6, TOWN.x1, RAIL_Y + 6, '#9b8f7d');
      if (seen(3, 1.5)) {
        ctx.strokeStyle = '#5e5446';
        ctx.lineWidth = Math.max(0.3, hair(0.8));
        ctx.beginPath(); ctx.moveTo(TOWN.x0, RAIL_Y - 2); ctx.lineTo(TOWN.x1, RAIL_Y - 2); ctx.moveTo(TOWN.x0, RAIL_Y + 2); ctx.lineTo(TOWN.x1, RAIL_Y + 2); ctx.stroke();
      }
    }
    /* arterials (skipping the square the neighbourhood draws itself) */
    for (i = -2; i <= 3; i++) {
      x = ART.x0 + i * ART.dx;
      drawArterial(ctx, true, x, TOWN.y0, TOWN.y1);
    }
    for (i = -2; i <= 3; i++) {
      y = ART.y0 + i * ART.dy;
      drawArterial(ctx, false, y, TOWN.x0, TOWN.x1);
    }
    /* bridges where arterials cross the river */
    for (i = -2; i <= 3; i++) {
      y = ART.y0 + i * ART.dy;
      x = riverX(y);
      if (vis(x - 150, y - 20, x + 150, y + 20)) rect(ctx, x - 140, y - ART.w / 2 - 3, x + 140, y + ART.w / 2 + 3, '#b9b4aa');
    }
    drawFreeway(ctx, TOWN.x0, TOWN.x1);
  }

  function drawFreeway(ctx, xa, xb) {
    var y = FREEWAY_Y;
    if (y + 40 < V.y0 || y - 40 > V.y1) return;
    xa = Math.max(xa, V.x0 - 100); xb = Math.min(xb, V.x1 + 100);
    var hw = Math.max(24, hair(2.2));
    rect(ctx, xa, y - hw, xb, y + hw, '#a9a69e');
    if (seen(48, 4)) {
      rect(ctx, xa, y - 1.5, xb, y + 1.5, '#7b7a75');
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = Math.max(0.3, hair(0.6));
      ctx.setLineDash([3, 9]);
      ctx.beginPath();
      [-15, -8, 8, 15].forEach(function (d) { ctx.moveTo(xa, y + d); ctx.lineTo(xb, y + d); });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    /* cloverleaf interchanges at each arterial */
    if (seen(200, 4)) {
      ctx.strokeStyle = '#a9a69e';
      ctx.lineWidth = 12;
      for (var i = -2; i <= 3; i++) {
        var x = ART.x0 + i * ART.dx;
        if (x < xa || x > xb) continue;
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
          ctx.beginPath(); ctx.arc(x + q[0] * 95, y + q[1] * 95, 75, 0, Math.PI * 2); ctx.stroke();
        });
      }
    }
    var ra = riverX(y);
    if (ra > xa && ra < xb) rect(ctx, ra - 150, y - hw - 2, ra + 150, y + hw + 2, '#bdb8ae');
  }

  /* ════════════════════════════════════════════════════════════════════
     Level 1: the metro area (160 × 110 km of suburbs, farms, forest and coast)
     ════════════════════════════════════════════════════════════════════ */
  var METRO_RECT = { x0: -80000, y0: -55000, x1: 80000, y1: 55000 };
  var metro = null;
  var farmTile = null;

  function getFarmTile() {
    if (farmTile) return farmTile;
    var M = 6000, N = 300;
    var c = document.createElement('canvas');
    c.width = c.height = N;
    var g = c.getContext('2d');
    g.scale(N / M, N / M);
    var r = mulberry32(2718);
    var crops = ['#8fae5d', '#a3b867', '#c9bb72', '#a68e62', '#7fa055', '#b5bf78', '#93a65a'];
    g.fillStyle = '#88a75c'; g.fillRect(0, 0, M, M);
    for (var x = 0; x < M; x += 750) {
      for (var y = 0; y < M; y += 750) {
        var split = r() < 0.5;
        var parts = 1 + Math.floor(r() * 3);
        for (var p = 0; p < parts; p++) {
          g.fillStyle = pick(crops, r());
          if (split) g.fillRect(x + (p * 750) / parts + 8, y + 8, 750 / parts - 16, 734);
          else g.fillRect(x + 8, y + (p * 750) / parts + 8, 734, 750 / parts - 16);
        }
        if (r() < 0.25) { g.fillStyle = '#4f7a42'; g.beginPath(); g.ellipse(x + 200 + r() * 350, y + 200 + r() * 350, 120 + r() * 160, 80 + r() * 120, r() * 3, 0, Math.PI * 2); g.fill(); }
        if (r() < 0.3) { g.fillStyle = '#d8d1c0'; g.fillRect(x + 300 + r() * 300, y + 300 + r() * 300, 40, 30); }
      }
    }
    g.strokeStyle = '#b3ab98';
    g.lineWidth = 14;
    g.beginPath();
    for (x = 0; x <= M; x += 1500) { g.moveTo(x, 0); g.lineTo(x, M); g.moveTo(0, x); g.lineTo(M, x); }
    g.stroke();
    farmTile = c;
    return c;
  }

  /* Park and corner-store blocks for the suburbs, as a 16 × 16-block tile (the town has
     the same blocks individually, so both look alike from a distance). */
  var specialsTile = null;
  function getSpecialsTile() {
    if (specialsTile) return specialsTile;
    var N = 16, PPM = 0.25;
    var c = document.createElement('canvas');
    c.width = Math.round(N * GRID.dx * PPM); c.height = Math.round(N * GRID.dy * PPM);
    var g = c.getContext('2d');
    g.scale(PPM, PPM);
    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        var bx = i * GRID.dx + 5, by = j * GRID.dy + 5, h = hash2(i + 400, j + 400, 31);
        if (h < 0.055) { g.fillStyle = C.grassLight; g.fillRect(bx, by, 125, 87.5); }
        else if (h < 0.075) { g.fillStyle = C.asphaltLight; g.fillRect(bx + 6, by + 40, 113, 42); g.fillStyle = '#a19c94'; g.fillRect(bx + 20, by + 8, 50, 28); }
      }
    }
    specialsTile = c;
    return c;
  }

  function metroRadius(th) { return 24000 * (1 + 0.2 * Math.sin(3 * th + 1) + 0.1 * Math.sin(5 * th + 2) + 0.06 * Math.sin(11 * th)); }

  function buildMetro() {
    var r = mulberry32(31415);
    var towns = [];
    for (var i = 0; i < 16; i++) {
      var a = r() * Math.PI * 2, d = 36000 + r() * 34000;
      var tx = METRO.x + Math.cos(a) * d, ty = METRO.y + Math.sin(a) * d * 0.75;
      if (tx > coastX(ty) - 3000) continue;
      towns.push(tx, ty, 1800 + r() * 3500);
    }
    var forests = [];
    for (i = 0; i < 70; i++) {
      var fx = -80000 + r() * 70000, fy = -55000 + r() * 45000;
      if (Math.hypot(fx - METRO.x, fy - METRO.y) < 30000) continue;
      forests.push(fx, fy, 2500 + r() * 6000, 1500 + r() * 4000, r() * 3);
    }
    var lakes = [[-42000, 26000, 5200, 2600], [30000, -38000, 3800, 2200], [-58000, -20000, 2600, 4000]];
    var radials = [0.35, 1.3, 2.25, 3.1, 3.95, 4.9, 5.6];
    metro = { towns: towns, forests: forests, lakes: lakes, radials: radials };
  }

  function drawMetro(ctx) {
    if (!metro) buildMetro();
    var i, a;
    /* farmland covers everything, including beyond the metro rectangle */
    var pat = ctx.createPattern(getFarmTile(), 'repeat');
    if (pat && pat.setTransform) pat.setTransform(new DOMMatrix().scale(6000 / farmTile.width));
    ctx.fillStyle = pat || '#8aa95e';
    ctx.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    for (i = 0; i < metro.forests.length; i += 5) {
      var f = metro.forests;
      ctx.fillStyle = '#4f7a42';
      ctx.beginPath(); ctx.ellipse(f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 4], 0, Math.PI * 2); ctx.fill();
    }
    /* suburbs: the metro blob and its satellite towns, in the average colour of a block */
    var avg = getBlockTiles().avg;
    ctx.fillStyle = avg;
    ctx.beginPath();
    for (a = 0; a <= 120; a++) {
      var th = (a / 120) * Math.PI * 2, rr = metroRadius(th);
      var mx = METRO.x + Math.cos(th) * rr, my = METRO.y + Math.sin(th) * rr * 0.8;
      if (a) ctx.lineTo(mx, my); else ctx.moveTo(mx, my);
    }
    for (i = 0; i < metro.towns.length; i += 3) { var t = metro.towns; circle(ctx, t[i], t[i + 1], t[i + 2]); }
    ctx.fill();
    if (seen(135, 4)) {
      ctx.fillStyle = blockPattern(ctx);
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (seen(125, 1.5)) {
      var st = getSpecialsTile();
      var spat = ctx.createPattern(st, 'repeat');
      if (spat && spat.setTransform) {
        spat.setTransform(new DOMMatrix().translate(GRID.x0, GRID.y0).scale((16 * GRID.dx) / st.width, (16 * GRID.dy) / st.height));
        ctx.fillStyle = spat;
        ctx.fill();
      }
    }
    /* the town's arterial grid carries on through the suburbs */
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#7d7f80';
    var aw = Math.max(ART.w / 2, hair(0.5));
    ctx.beginPath();
    for (i = -14; i <= 16; i++) { var ax0 = ART.x0 + i * ART.dx; if (ax0 > V.x0 && ax0 < V.x1) ctx.rect(ax0 - aw, V.y0, aw * 2, V.y1 - V.y0); }
    for (i = -14; i <= 16; i++) { var ay0 = ART.y0 + i * ART.dy; if (ay0 > V.y0 && ay0 < V.y1) ctx.rect(V.x0, ay0 - aw, V.x1 - V.x0, aw * 2); }
    ctx.fill();
    drawCollectors(ctx, V.x0, V.y0, V.x1, V.y1);
    ctx.restore();
    /* lakes */
    ctx.fillStyle = C.water;
    ctx.beginPath();
    metro.lakes.forEach(function (l) { ctx.moveTo(l[0] + l[2], l[1]); ctx.ellipse(l[0], l[1], l[2], l[3], 0.4, 0, Math.PI * 2); });
    ctx.fill();
    /* the coast and the sea */
    ctx.fillStyle = '#e2d6a8';
    ctx.beginPath();
    var cy;
    for (cy = METRO_RECT.y0 - 20000; cy <= METRO_RECT.y1 + 20000; cy += 1000) { if (cy === METRO_RECT.y0 - 20000) ctx.moveTo(coastX(cy) - 500, cy); else ctx.lineTo(coastX(cy) - 500, cy); }
    ctx.lineTo(V.x1 + 1e6, METRO_RECT.y1 + 20000); ctx.lineTo(V.x1 + 1e6, METRO_RECT.y0 - 20000); ctx.fill();
    ctx.fillStyle = '#3f78ab';
    ctx.beginPath();
    for (cy = METRO_RECT.y0 - 20000; cy <= METRO_RECT.y1 + 20000; cy += 1000) { if (cy === METRO_RECT.y0 - 20000) ctx.moveTo(coastX(cy), cy); else ctx.lineTo(coastX(cy), cy); }
    ctx.lineTo(V.x1 + 1e6, METRO_RECT.y1 + 20000); ctx.lineTo(V.x1 + 1e6, METRO_RECT.y0 - 20000); ctx.fill();
    /* river, bending east to the sea */
    riverPath(ctx, METRO_RECT.y0 - 20000, 41000, Math.max(200, 3 / V.s));
    ctx.strokeStyle = C.water; ctx.lineWidth = Math.max(170, hair(1.6)); ctx.lineJoin = 'round'; ctx.stroke();
    /* airport */
    var ax = -24000, ay = 9000;
    if (vis(ax - 2500, ay - 1600, ax + 2500, ay + 1600)) {
      ctx.fillStyle = '#c2bfb6';
      ctx.beginPath(); rrect(ctx, ax - 2300, ay - 1400, 4600, 2800, 300); ctx.fill();
      ctx.fillStyle = '#5f636b';
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(-0.35);
      ctx.fillRect(-1900, -700, 3800, 60); ctx.fillRect(-1700, 600, 3400, 60); ctx.fillRect(-1700, -320, 3400, 25);
      ctx.fillStyle = '#e9e6de'; ctx.fillRect(-500, -150, 1000, 280);
      ctx.restore();
    }
    /* highways: a ring and spokes, plus the east–west freeway through the town */
    ctx.strokeStyle = '#c9c4b6';
    ctx.lineWidth = Math.max(45, hair(2));
    ctx.beginPath(); ctx.ellipse(METRO.x, METRO.y, 15000, 12000, 0, 0, Math.PI * 2);
    metro.radials.forEach(function (ang) {
      ctx.moveTo(METRO.x + Math.cos(ang) * 15000, METRO.y + Math.sin(ang) * 12000);
      ctx.lineTo(METRO.x + Math.cos(ang) * 120000, METRO.y + Math.sin(ang) * 96000);
    });
    ctx.stroke();
    drawFreeway(ctx, -200000, coastX(FREEWAY_Y));
  }

  /* ════════════════════════════════════════════════════════════════════ */

  var LEVELS = [
    { name: 'metro', rect: METRO_RECT, ground: null, draw: drawMetro },
    { name: 'town', rect: TOWN, ground: C.grass, draw: drawTown },
    { name: 'neighbourhood', rect: HOOD, ground: C.grass, draw: drawHood },
    { name: 'school', rect: SCHOOL, ground: C.grass, draw: drawSchool },
    { name: 'classroom', rect: ROOM, ground: C.floor, draw: drawRoom }
  ];

  function covers(r) { return r.x0 <= V.x0 && r.x1 >= V.x1 && r.y0 <= V.y0 && r.y1 >= V.y1; }

  function draw(ctx, W, H, viewM) {
    var s = W / viewM;
    V.s = s;
    V.px = s;
    V.x0 = -W / 2 / s; V.x1 = W / 2 / s;
    V.y0 = -H / 2 / s; V.y1 = H / 2 / s;
    var first = 0;
    for (var i = LEVELS.length - 1; i > 0; i--) { if (covers(LEVELS[i].rect)) { first = i; break; } }
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    for (i = first; i < LEVELS.length; i++) {
      var L = LEVELS[i], r = L.rect;
      if ((r.x1 - r.x0) * s < 1.5 || !vis(r.x0, r.y0, r.x1, r.y1)) continue;
      ctx.save();
      ctx.beginPath();
      if (i > 0) ctx.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      else ctx.rect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
      /* Leave a hole where the next level will paint opaquely: each pixel is filled once. */
      var nr = i + 1 < LEVELS.length ? LEVELS[i + 1].rect : null;
      if (nr && (nr.x1 - nr.x0) * (nr.y1 - nr.y0) * s * s > W * H * 0.02) {
        ctx.rect(nr.x0 + hair(1), nr.y0 + hair(1), nr.x1 - nr.x0 - hair(2), nr.y1 - nr.y0 - hair(2));
        ctx.clip('evenodd');
      } else {
        ctx.clip();
      }
      if (i > 0) rect(ctx, Math.max(r.x0, V.x0), Math.max(r.y0, V.y0), Math.min(r.x1, V.x1), Math.min(r.y1, V.y1), L.ground);
      L.draw(ctx);
      ctx.restore();
    }
    ctx.restore();
  }

  /* Build the heavy pieces before they are needed, so the first zoom out doesn't stall. */
  function prepare(viewM) {
    if (viewM > 60 && !hood) buildHood();
    if (viewM > 600) getBlockTiles();
    if (viewM > 3000 && !town) buildTown();
    if (viewM > 15000) { if (!metro) buildMetro(); getFarmTile(); }
  }

  root.PbdIntro = {
    draw: draw,
    prepare: prepare,
    LEVELS: LEVELS.map(function (l) { return { name: l.name, rect: l.rect }; }),
    riverX: riverX
  };
})(typeof window !== 'undefined' ? window : globalThis);
