/* Optical Illusions Lab: brightness, color, fading and still-image motion illusions. */
(function () {
  'use strict';
  var OI = window.OI, S = OI.s, G = OI.GUIDE;
  var RAD = Math.PI / 180;
  function f(n) { return Math.round(n * 10) / 10; }
  function pol(cx, cy, r, deg) { return [f(cx + r * Math.cos(deg * RAD)), f(cy + r * Math.sin(deg * RAD))]; }
  function gray(v) { return OI.hex(v, v, v); }

  /* ================= BRIGHTNESS ================= */

  OI.add({
    id: 'checker-shadow', sec: 'brightness', kind: 'canvas', pixel: true, w: 600, h: 440, states: 3,
    stateLabels: ['Show the bridge', 'Isolate A & B', 'Back to full scene'],
    title: 'Checker shadow',
    q: 'Square A and square B: which one is the lighter gray? (If measuring, click beside the letter.)',
    a: 'A and B are exactly the same gray (#787878). The green cylinder\'s shadow fools your brain into brightening B. The bridge joins them with one gray; isolating them removes the shadow context.',
    credit: 'After Edward H. Adelson, 1995 (redrawn for this lesson)',
    why: '<p>Your brain knows that a surface in shadow reflects less light than one in the sun, so it <em>subtracts the shadow</em> before judging the color of the square. B is in shadow, so B must really be a lighter square; A is in the open, so A must be dark. The soft shadow edge and the checker pattern (a light square next to a dark one) make this correction strong. The computation is sensible, but it means you cannot trust your brain as a light meter.</p>',
    draw: function (ctx, w, h, st) {
      var TL = [190, 100], TR = [420, 100], BR = [570, 370], BL = [40, 370], N = 8, i, j;
      function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      function P(u, v) { return lerp(lerp(TL, TR, u), lerp(BL, BR, u), v); }
      ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, w, h);
      var cells = [];
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        var q = [P(i / N, j / N), P((i + 1) / N, j / N), P((i + 1) / N, (j + 1) / N), P(i / N, (j + 1) / N)];
        var light = (i + j) % 2 === 0;
        ctx.fillStyle = light ? gray(200) : gray(120);
        ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (var k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]); ctx.closePath(); ctx.fill();
        var c = P((i + 0.5) / N, (j + 0.5) / N);
        cells.push({ i: i, j: j, light: light, c: c, q: q });
      }
      // soft shadow: multiply pixels by 0.6 inside a rotated ellipse (exact, per pixel)
      var sx = 380, sy = 292, rx = 150, ry = 52, rot = 14 * RAD, cr = Math.cos(rot), sr = Math.sin(rot);
      function factor(x, y) {
        var dx = x - sx, dy = y - sy, u = (dx * cr + dy * sr) / rx, v = (-dx * sr + dy * cr) / ry, d = Math.sqrt(u * u + v * v);
        if (d <= 0.82) return 0.6;
        if (d >= 1.08) return 1;
        var t = (d - 0.82) / 0.26; t = t * t * (3 - 2 * t); return 0.6 + 0.4 * t;
      }
      var img = ctx.getImageData(0, 0, w, h), data = img.data, x, y, idx;
      for (y = 90; y < 380; y++) for (x = 30; x < 580; x++) {
        idx = (y * w + x) * 4;
        if (data[idx] === 241) continue; // untouched page background
        var fct = factor(x, y);
        if (fct < 1) { data[idx] = Math.round(data[idx] * fct); data[idx + 1] = Math.round(data[idx + 1] * fct); data[idx + 2] = Math.round(data[idx + 2] * fct); }
      }
      ctx.putImageData(img, 0, 0);
      // choose A (dark, fully lit) and B (light, fully shadowed) neighbours
      var A = null, B = null, best = 1e9;
      function inside(cell, lo, hi) {
        var m = true;
        cell.q.concat([cell.c]).forEach(function (p) { var fv = factor(p[0], p[1]); if (fv < lo || fv > hi) m = false; });
        return m;
      }
      cells.forEach(function (a) {
        if (a.light || !inside(a, 1, 1)) return;
        cells.forEach(function (b) {
          if (!b.light || !inside(b, 0.6, 0.6)) return;
          var d = Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]);
          var cylinderHit = function (cc) { return Math.hypot(cc.c[0] - 290, cc.c[1] - 250) < 70; };
          if (d > 30 && d < best && !cylinderHit(a) && !cylinderHit(b)) { best = d; A = a; B = b; }
        });
      });
      // cylinder
      if (st === 2) {
        ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, w, h);
        if (A && B) {
          [[A, 'A'], [B, 'B']].forEach(function (e) {
            var q = e[0].q;
            ctx.fillStyle = gray(120);
            ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (var k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]); ctx.closePath(); ctx.fill();
            ctx.font = '700 22px system-ui,Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(e[1], e[0].c[0], e[0].c[1]); ctx.fillStyle = '#fff'; ctx.fillText(e[1], e[0].c[0], e[0].c[1]);
          });
          ctx.fillStyle = '#be123c'; ctx.font = '700 18px system-ui,Arial,sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Both squares isolated: exact same #787878', w / 2, 390);
        }
        return;
      }
      ctx.fillStyle = '#2f855a'; ctx.strokeStyle = '#1c4d36'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(252, 150); ctx.lineTo(252, 250); ctx.ellipse(290, 250, 38, 14, 0, Math.PI, 0, true); ctx.lineTo(328, 150); ctx.fill();
      ctx.fillStyle = '#48bb78'; ctx.beginPath(); ctx.ellipse(290, 150, 38, 14, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      if (A && B) {
        if (st === 1) {
          ctx.strokeStyle = gray(120); ctx.lineCap = 'round'; ctx.lineWidth = 16;
          ctx.beginPath(); ctx.moveTo(A.c[0], A.c[1]); ctx.lineTo(B.c[0], B.c[1]); ctx.stroke();
        }
        ctx.font = '700 22px system-ui,Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        [[A, 'A'], [B, 'B']].forEach(function (e) {
          ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(e[1], e[0].c[0], e[0].c[1] - 0); ctx.fillStyle = '#fff'; ctx.fillText(e[1], e[0].c[0], e[0].c[1] - 0);
        });
        // redraw bar under the labels' neighbours when revealed so labels stay readable
      }
    }
  });

  OI.add({
    id: 'simultaneous-contrast', sec: 'brightness', kind: 'svg', w: 600, h: 260, states: 2,
    title: 'Simultaneous contrast',
    q: 'The two small squares: is one lighter than the other?',
    a: 'Both squares are the same medium gray (#808080). The bar joining them is that gray too.',
    credit: 'Michel-Eugène Chevreul, 1839',
    why: '<p>A gray patch on a dark background looks lighter than the same patch on a light background. Cells in the retina compare each spot with its surroundings and exaggerate the difference. It is why a gray logo looks different on a black slide and a white slide, and why designers mock up colors on the real background.</p>',
    draw: function (st) {
      return S.rect(0, 0, 300, 260, '#1f2937') + S.rect(300, 0, 300, 260, '#e5e7eb')
        + (st ? S.rect(160, 120, 280, 20, gray(128)) : '')
        + S.rect(110, 90, 80, 80, gray(128)) + S.rect(410, 90, 80, 80, gray(128));
    }
  });

  OI.add({
    id: 'gradient-bars', sec: 'brightness', kind: 'svg', w: 600, h: 280, states: 2,
    title: 'Gray bars on a gradient',
    q: 'Nine gray bars sit in front of a black-to-white gradient. Do they get lighter or darker from left to right?',
    a: 'All nine bars are the same gray (#808080). Only the gradient behind them changes.',
    credit: 'Classic contrast demonstration',
    why: '<p>Each bar is compared with the background next to it. On the left the surround is dark, so the bar looks relatively light; on the right the surround is bright, so the identical bar looks dark. It is simultaneous contrast again, but now spread smoothly so you can feel it change bar by bar.</p>',
    draw: function (st) {
      var s = '<defs><linearGradient id="gb" x1="0" x2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>';
      s += S.rect(0, 0, 600, 280, st ? '#ffffff' : 'url(#gb)');
      for (var i = 0; i < 9; i++) s += S.rect(26 + i * 62, 60, 46, 160, gray(128));
      if (st) s += S.text(300, 262, 'the same nine bars on plain white', 16, G);
      return s;
    }
  });

  OI.add({
    id: 'whites', sec: 'brightness', kind: 'svg', w: 560, h: 320, states: 2,
    title: "White's illusion",
    q: 'The gray bars on the left sit inside the black stripes; those on the right sit inside the white stripes. Which group looks lighter?',
    a: 'All gray bars are the exact same neutral gray (#808080). Removing the stripes leaves them unchanged.',
    credit: 'Michael White, 1979',
    why: '<p>Most people see the bars in the <em>black</em> stripes as noticeably lighter. That is a puzzle for simple edge contrast: those bars touch white along their long top and bottom edges and black only at their short ends, so border contrast predicts they should look <em>darker</em>. The brain seems instead to treat each bar as part of the stripe it sits inside, and judges it against that stripe: a patch belonging to a black stripe looks light. Because grouping beats raw border length here, White\'s illusion is a favorite test for computer models of vision.</p>',
    draw: function (st) {
      var s = '', i, sh = 20, rows = 16;
      if (!st) {
        for (i = 0; i < rows; i++) s += S.rect(0, i * sh, 560, sh, i % 2 ? '#fff' : '#000');
      } else {
        s += S.rect(0, 0, 560, 320, '#f1f5f9');
      }
      // Left group sits on black (even) rows; right group sits on white (odd) rows
      for (i = 2; i < rows - 2; i += 2) s += S.rect(68, i * sh, 152, sh, gray(128));
      for (i = 3; i < rows - 2; i += 2) s += S.rect(340, i * sh, 152, sh, gray(128));
      return s;
    }
  });

  OI.add({
    id: 'cornsweet', sec: 'brightness', kind: 'canvas', pixel: true, w: 560, h: 260, states: 2,
    title: 'Cornsweet edge',
    q: 'The left half and the right half of the rectangle: which side is darker overall?',
    a: 'Outside the central 140 drawing units, both sides are exactly RGB (120, 120, 120). Only the central edge zone varies. The reveal covers that zone without changing the outer patches.',
    credit: 'Tom Cornsweet, 1970',
    why: '<p>The brain pays far more attention to edges than to smooth areas, and it assumes that a smooth region keeps the brightness it has at its nearest edge. A sharp edge with a faint gradient fading away on each side tells the brain "this side is darker, this side is lighter", and it fills the whole side with that shade. The real brightness changes only in the narrow zone near the edge.</p>',
    draw: function (ctx, w, h, st) {
      var img = ctx.createImageData(w, h), x, y, cx = w / 2;
      for (x = 0; x < w; x++) {
        var d = x - cx, radius = 70;
        var taper = Math.abs(d) < radius ? Math.pow(1 - Math.abs(d) / radius, 3) : 0;
        var v = 120 + (d < 0 ? -34 : 34) * taper;
        for (y = 0; y < h; y++) { var p = (y * w + x) * 4; img.data[p] = img.data[p + 1] = img.data[p + 2] = Math.round(v); img.data[p + 3] = 255; }
      }
      ctx.putImageData(img, 0, 0);
      if (st) { ctx.fillStyle = '#000'; ctx.fillRect(cx - 70, 0, 140, h); ctx.fillStyle = '#fff'; ctx.font = '700 16px system-ui,Arial'; ctx.textAlign = 'center'; ctx.fillText('edge hidden', cx, h / 2); }
    }
  });

  OI.add({
    id: 'mach-bands', sec: 'brightness', kind: 'svg', w: 600, h: 360, states: 2,
    title: 'Staircase edges (Chevreul illusion)',
    q: 'Each stripe is one flat gray. Does each stripe look slightly lighter at one edge and darker at the other?',
    a: 'Every stripe is a single flat shade. The graph shows the encoded gray-channel values: a staircase with no bumps. It is not a measurement of display luminance or perceived brightness.',
    credit: 'Michel-Eugène Chevreul, 1839. The related Mach bands (Ernst Mach, 1865) appear where a smooth ramp meets a flat shade.',
    why: '<p>The classic explanation is <span data-glossary="lateral inhibition">lateral inhibition</span>: active cells quiet their neighbors. A cell just on the bright side of an edge has some dark neighbors, so it is quieted <em>less</em> than cells deeper in the bright stripe and signals "extra bright". A cell just on the dark side has bright neighbors, is quieted <em>more</em>, and signals "extra dark". The scalloped look is not in the picture. Lateral inhibition is a good first explanation, but not a complete one: it also predicts strong bands at sharp single edges, where people see only weak ones.</p>',
    draw: function (st) {
      var s = '', i, vals = [40, 68, 96, 124, 152, 180, 208, 236];
      for (i = 0; i < 8; i++) s += S.rect(60 + i * 60, 20, 60, st ? 200 : 320, gray(vals[i]));
      if (st) {
        s += S.rect(40, 232, 520, 116, '#f1f5f9', 'rx="8"');
        var pts = 'M60,' + (338 - vals[0] / 255 * 90);
        for (i = 0; i < 8; i++) { var yy = f(338 - vals[i] / 255 * 90); pts += ' L' + (60 + i * 60) + ',' + yy + ' L' + (120 + i * 60) + ',' + yy; }
        s += S.path(pts, 'none', G, 3);
        s += S.text(300, 250, 'encoded gray values (0–255)', 15, G);
      }
      return s;
    }
  });

  OI.add({
    id: 'koffka', sec: 'brightness', kind: 'svg', w: 560, h: 300, states: 2,
    slider: { label: 'Split the ring:', min: 0, max: 30, value: 0, step: 1, unit: ' px' },
    title: 'Koffka ring',
    q: 'A gray ring lies across a light and a dark background. Drag the slider to split it. Does one half now look different from the other?',
    a: 'Both halves are the same gray (#808080) the whole time. The swatches below show the ring color on its own.',
    credit: 'Kurt Koffka, 1935',
    why: '<p>While the ring is whole, your brain groups it as one object with one surface color. Split it and the two halves stop being one object: each is now judged against its own background, so contrast takes over and the half on the dark side looks lighter. Whether things are grouped or separate changes the apparent color of identical pixels.</p>',
    draw: function (st, g) {
      var s = S.rect(0, 0, 280, 300, '#f3f4f6') + S.rect(280, 0, 280, 300, '#2b2b2b');
      var cx = 280, cy = 150, R = 80;
      s += S.path('M' + (cx - g / 2) + ',' + (cy - R) + ' A' + R + ',' + R + ' 0 0 0 ' + (cx - g / 2) + ',' + (cy + R), 'none', gray(128), 40, 'stroke-linecap="butt"');
      s += S.path('M' + (cx + g / 2) + ',' + (cy - R) + ' A' + R + ',' + R + ' 0 0 1 ' + (cx + g / 2) + ',' + (cy + R), 'none', gray(128), 40, 'stroke-linecap="butt"');
      if (st) {
        s += S.rect(150, 248, 260, 36, '#fff', 'rx="6"');
        s += S.rect(158, 254, 116, 24, gray(128)) + S.rect(286, 254, 116, 24, gray(128));
      }
      return s;
    }
  });

  OI.add({
    id: 'hermann', sec: 'brightness', kind: 'svg', w: 520, h: 520, states: 3,
    stateLabels: ['Mark the crossings', 'Make the lanes wavy', 'Back to straight grid'],
    title: 'Hermann grid',
    q: 'Look at the white crossings between the black squares. Do you see gray ghost dots appear? Try making the lanes wavy.',
    a: 'Every crossing is plain white. Making the lanes wavy weakens or removes the ghost dots for many viewers, challenging the simple lateral-inhibition story (Geier et al., 2008).',
    credit: 'Ludimar Hermann, 1870',
    why: '<p>The textbook explanation: at a crossing, a retinal cell has bright lanes on four sides, so it is inhibited by more bright neighbors than a cell in the middle of a lane, and it signals "darker". The ghost vanishes where you look because cells at the center of gaze have much smaller receptive fields. This story has a problem, though: make the lanes slightly wavy and the dots disappear, even though the inhibition should be about the same (Geier and colleagues, 2008). So the real cause probably also involves orientation-tuned cells in the brain. Science is still sorting it out.</p>',
    draw: function (st) {
      var s = '', i, j;
      if (st === 2) {
        function wavyTile(x, y, sz) {
          var w = 6, m = sz / 2;
          return 'M' + x + ',' + y
            + ' Q' + (x + m / 2) + ',' + (y - w) + ' ' + (x + m) + ',' + y
            + ' T' + (x + sz) + ',' + y
            + ' Q' + (x + sz + w) + ',' + (y + m / 2) + ' ' + (x + sz) + ',' + (y + m)
            + ' T' + (x + sz) + ',' + (y + sz)
            + ' Q' + (x + m * 1.5) + ',' + (y + sz + w) + ' ' + (x + m) + ',' + (y + sz)
            + ' T' + x + ',' + (y + sz)
            + ' Q' + (x - w) + ',' + (y + m * 1.5) + ' ' + x + ',' + (y + m)
            + ' T' + x + ',' + y + ' Z';
        }
        for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) s += S.path(wavyTile(20 + i * 100, 20 + j * 100, 80), '#111');
      } else {
        for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) s += S.rect(20 + i * 100, 20 + j * 100, 80, 80, '#111', 'rx="6"');
        if (st === 1) for (j = 1; j < 5; j++) for (i = 1; i < 5; i++) s += S.circle(10 + i * 100, 10 + j * 100, 13, 'none', G, 3);
      }
      return s;
    }
  });

  OI.add({
    id: 'scintillating', sec: 'brightness', kind: 'svg', w: 520, h: 520, states: 2,
    stateLabels: ['Remove the white discs', 'Restore the white discs'],
    title: 'Scintillating grid',
    q: 'Let your eyes drift across the grid. Do black dots flicker in and out of the white discs?',
    a: 'There are no black dots anywhere. Every disc is solid white. Removing the discs turns it into a plain gray grid so you can compare.',
    credit: 'Elke Lingelbach and Rudolf Schrauf, 1994',
    why: '<p>The scintillating grid is the Hermann grid with white discs added at the crossings. The dark dots appear in discs away from where you are looking and flash as your eyes jump around: the effect depends on eye movements and almost vanishes if the picture is held perfectly still on the retina. It is related to the Hermann grid, but its full explanation is still an open research question.</p>',
    draw: function (st) {
      var s = '', i, j;
      for (i = 0; i < 5; i++) { s += S.rect(0, 20 + i * 120, 520, 18, '#808080') + S.rect(20 + i * 120, 0, 18, 520, '#808080'); }
      if (!st) for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) s += S.circle(29 + i * 120, 29 + j * 120, 11, '#fff');
      return S.rect(0, 0, 520, 520, '#000') + s;
    }
  });

  /* ================= COLOR ================= */

  OI.add({
    id: 'strawberries', sec: 'color', kind: 'canvas', pixel: true, w: 600, h: 400, states: 2,
    stateLabels: ['Remove the cyan lighting', 'Restore the cyan lighting'],
    title: 'Gray strawberries on cyan (a color-context model)',
    q: 'Do the shaded strawberries look reddish or pinkish under the cyan light? Measure any spot on a berry body, then remove the cyan lighting.',
    a: 'Every pixel of every strawberry body is strictly neutral gray (R = G = B, zero red bias). Removing the cyan wash reveals plain black-and-white shading.',
    credit: 'ClassroomOS color-constancy model inspired by Akiyoshi Kitaoka\'s strawberry photograph (2017); not a copy of the original',
    why: '<p>Your brain treats the whole scene as bathed in cyan light and automatically <em>subtracts cyan</em> (adding its opposite, red) to guess the true color of familiar objects. Here, 3D shading, specular highlights, cast shadows, and a cyan-tinted dish build a stronger illuminant cue than flat gray cutouts — yet every pixel on every berry has equal red, green, and blue channels (<code>R = G = B</code>). Because memory and display calibration also matter, perceived strength varies across viewers.</p>',
    draw: function (ctx, w, h, st) {
      // Background scene: rich cyan-cast table & dish (or pure neutral gray when st === 1)
      if (!st) {
        var bg = ctx.createRadialGradient(260, 180, 40, 300, 200, 420);
        bg.addColorStop(0, '#c8f8fb');
        bg.addColorStop(0.55, '#6ec8d4');
        bg.addColorStop(1, '#266b78');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        // Subtle cyan-tinted tabletop dish rim for strong global illuminant cue
        ctx.fillStyle = 'rgba(210, 252, 255, 0.35)';
        ctx.beginPath(); ctx.ellipse(300, 222, 278, 166, 0, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(300, 222, 260, 150, 0, 0, 2 * Math.PI); ctx.stroke();
        // Diagonal cyan haze bands mimicking tinted light
        ctx.fillStyle = 'rgba(0, 220, 235, 0.08)';
        for (var b = 0; b < 5; b++) {
          ctx.beginPath(); ctx.moveTo(-40 + b * 140, 0); ctx.lineTo(40 + b * 140, 0);
          ctx.lineTo(-100 + b * 140, h); ctx.lineTo(-180 + b * 140, h); ctx.closePath(); ctx.fill();
        }
      } else {
        var nbg = ctx.createRadialGradient(260, 180, 40, 300, 200, 420);
        nbg.addColorStop(0, '#e5e5e5');
        nbg.addColorStop(0.55, '#bdbdbd');
        nbg.addColorStop(1, '#858585');
        ctx.fillStyle = nbg; ctx.fillRect(0, 0, w, h);
      }

      var berries = [
        { x: 162, y: 185, s: 1.48, rot: -0.18 },
        { x: 356, y: 158, s: 1.22, rot: 0.2 },
        { x: 452, y: 268, s: 1.32, rot: -0.1 },
        { x: 262, y: 286, s: 1.08, rot: 0.12 }
      ];

      function berryPath(c) {
        c.beginPath();
        c.moveTo(0, -42);
        c.bezierCurveTo(36, -48, 52, -16, 43, 16);
        c.bezierCurveTo(34, 46, 12, 65, 0, 70);
        c.bezierCurveTo(-12, 65, -34, 46, -43, 16);
        c.bezierCurveTo(-52, -16, -36, -48, 0, -42);
        c.closePath();
      }

      // Draw each berry: body pixels are strictly neutral gray (R === G === B)
      berries.forEach(function (b) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.scale(b.s, b.s);

        // Soft cast shadow on dish
        ctx.fillStyle = st ? 'rgba(60, 60, 60, 0.32)' : 'rgba(10, 68, 78, 0.38)';
        ctx.beginPath(); ctx.ellipse(10, 26, 42, 48, 0.12, 0, 2 * Math.PI); ctx.fill();

        // Neutral gray 3D shaded body (R = G = B everywhere)
        berryPath(ctx);
        var grad = ctx.createRadialGradient(-16, -12, 6, 4, 10, 62);
        grad.addColorStop(0, '#c8c8c8');
        grad.addColorStop(0.28, '#989898');
        grad.addColorStop(0.7, '#686868');
        grad.addColorStop(1, '#3d3d3d');
        ctx.fillStyle = grad; ctx.fill();

        // Subtle pure-gray specular highlight spots
        ctx.fillStyle = 'rgba(245, 245, 245, 0.55)';
        ctx.beginPath(); ctx.ellipse(-18, -14, 11, 5.5, -0.55, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath(); ctx.ellipse(-20, -2, 4, 2.2, -0.45, 0, 2 * Math.PI); ctx.fill();

        // Dimpled seeds (strictly neutral gray too)
        var seeds = [
          [-24, -12], [-4, -18], [16, -12], [30, -2],
          [-30, 8], [-12, 4], [8, 4], [24, 12],
          [-22, 26], [-4, 22], [14, 28], [-14, 42], [4, 44], [0, 56]
        ];
        seeds.forEach(function (p) {
          ctx.fillStyle = '#303030';
          ctx.beginPath(); ctx.ellipse(p[0], p[1] + 1, 3.2, 4.6, 0, 0, 2 * Math.PI); ctx.fill();
          ctx.fillStyle = '#c4c4c4';
          ctx.beginPath(); ctx.ellipse(p[0], p[1], 2.0, 3.4, 0, 0, 2 * Math.PI); ctx.fill();
        });

        // Leaves / calyx (teal-shifted in cyan lighting, neutral gray without)
        ctx.fillStyle = st ? '#555555' : '#187c76';
        ctx.strokeStyle = st ? '#2f2f2f' : '#0e4f4c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -38);
        ctx.lineTo(-28, -50); ctx.lineTo(-14, -40);
        ctx.lineTo(-20, -64); ctx.lineTo(-4, -44);
        ctx.lineTo(4, -68); ctx.lineTo(10, -44);
        ctx.lineTo(28, -60); ctx.lineTo(16, -40);
        ctx.lineTo(36, -46); ctx.lineTo(12, -34);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Stem highlight
        ctx.strokeStyle = st ? '#969696' : '#5fd4cc';
        ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(2, -46); ctx.quadraticCurveTo(6, -60, 14, -64); ctx.stroke();

        ctx.restore();
      });

      // Tiny pure-gray reference badge when cyan lighting is removed
      if (st) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(190, 356, 220, 32);
        ctx.fillStyle = '#111827';
        ctx.font = '700 13px system-ui, Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Pure neutral gray (R = G = B)', 300, 372);
      }
    }
  });

  OI.add({
    id: 'albers', sec: 'color', kind: 'svg', w: 600, h: 260, states: 2,
    title: 'Albers: one color, two faces',
    q: 'The small squares are cut from the same paint. Do they look the same color?',
    a: 'Both squares are the same beige-gray (#a89f91). The bar between them is that exact color.',
    credit: 'After Josef Albers, Interaction of Color, 1963',
    why: '<p>Colors are judged against their surroundings. Against warm orange, the neutral square picks up the opposite, cool tint; against blue, it takes a warm one. Josef Albers taught art students for decades that "color is the most relative medium in art", with exactly this kind of exercise using paper squares.</p>',
    draw: function (st) {
      var tan = '#a89f91';
      return S.rect(0, 0, 300, 260, '#f59e0b') + S.rect(300, 0, 300, 260, '#1e6fa8') + (st ? S.rect(180, 112, 240, 36, tan) : '') + S.rect(110, 80, 80, 100, tan) + S.rect(410, 80, 80, 100, tan);
    }
  });

  OI.add({
    id: 'bezold', sec: 'color', kind: 'svg', w: 600, h: 280, states: 2,
    title: 'Bezold color spreading',
    q: 'The left rug has white lines and the right rug has black lines, over the same red. Is the red the same?',
    a: 'The red is identical on both sides (#c8203a). The bar across the middle is a solid swatch of that same red.',
    credit: 'Wilhelm von Bezold, 1874 (found while designing rug patterns)',
    why: '<p>This is <em>assimilation</em>, the opposite of contrast: the red moves <em>toward</em> the color of the lines instead of away from it. Part of the reason is that your eye blurs fine lines together with the background. White lines wash the red out; black lines darken it. This spreading of a thin line\'s color into its neighbors is why a pattern of fine lines is a way to weave a darker or lighter version of the same dye.</p>',
    draw: function (st) {
      var s = S.rect(0, 0, 300, 280, '#c8203a') + S.rect(300, 0, 300, 280, '#c8203a'), x;
      for (x = 10; x < 300; x += 16) s += S.rect(x, 0, 4, 280, '#fff') + S.rect(300 + x, 0, 4, 280, '#000');
      if (st) s += S.rect(0, 120, 600, 40, '#c8203a');
      return s;
    }
  });

  /* ================= NEGATIVE / FADING ================= */

  OI.add({
    id: 'troxler', sec: 'negative', kind: 'svg', w: 560, h: 460,
    title: 'Troxler fading',
    q: 'Stare at the black cross for 20 seconds without moving your eyes. What happens to the soft colored blobs around it?',
    a: 'The picture never changes, but the blobs in your peripheral vision fade to nothing, then pop back when you move your eyes.',
    credit: 'Ignaz Paul Vital Troxler, 1804',
    why: '<p>Your visual system responds mostly to <em>change</em>. A steady, blurry patch in peripheral vision stops sending a signal as the neurons adapt, and the brain fills the missing patch with the background around it. Normally tiny eye movements (microsaccades) keep your cells from fading, which is why the effect shows up when you stare. It is a cousin of the afterimage: both come from adaptation.</p>',
    draw: function () {
      var s = '<defs><filter id="tb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter></defs>';
      s += S.rect(0, 0, 560, 460, '#e5e7eb');
      var cols = ['#f9a8d4', '#a5b4fc', '#fcd34d', '#86efac', '#fda4af', '#93c5fd', '#c4b5fd', '#fdba74'];
      for (var i = 0; i < 8; i++) { var p = pol(280, 230, 165, i * 45 - 90); s += S.circle(p[0], p[1], 42, cols[i], null, 0, 'filter="url(#tb)"'); }
      s += S.line(262, 230, 298, 230, '#111', 4) + S.line(280, 212, 280, 248, '#111', 4);
      return s;
    }
  });

  /* ================= MOTION FROM STILL IMAGES ================= */

  OI.add({
    id: 'rotating-snakes', sec: 'motion', kind: 'canvas', w: 640, h: 420, states: 2,
    stateLabels: ['Test in grayscale', 'Back to color'],
    title: 'Rotating snakes',
    q: 'Let your eyes drift gently between the discs, not straight at one. Do the rings seem to creep in opposite directions? Then test grayscale.',
    a: 'Nothing moves. Even with all color removed, the asymmetric dark-to-light luminance steps can still trigger peripheral drift.',
    credit: 'Principle by Akiyoshi Kitaoka (2003); original rendering for this lesson',
    why: '<p>Each ring repeats an <em>asymmetric</em> sequence of black, dark blue, white, and yellow (wide dark and light anchors separated by narrower mid-tone steps). The leading explanation is that dark and light steps are processed at slightly different speeds, so every step edge leaves a tiny motion signal pointing the same way around the ring. Because the sequence reverses between neighboring discs, they appear to turn in opposite directions. Fast eye movements (saccades and blinks) restart the effect.</p>',
    draw: function (ctx, w, h, st) {
      ctx.fillStyle = st ? '#dedede' : '#e6dfb8'; ctx.fillRect(0, 0, w, h);
      // Asymmetric luminance-step fractions amplify the peripheral drift signal.
      var cols = st ? ['#000000', '#585858', '#ffffff', '#c2c2c2'] : ['#000000', '#1638b8', '#ffffff', '#f5cb00'];
      var fracs = [0.34, 0.16, 0.34, 0.16];
      var discs = [[110, 108], [320, 108], [530, 108], [215, 310], [425, 310], [5, 310], [635, 310]];
      discs.forEach(function (d, discIndex) {
        var dir = (discIndex % 2 === 0) ? 1 : -1;
        var ring, k, j;
        for (ring = 0; ring < 5; ring++) {
          var r0 = 12 + ring * 18, r1 = r0 + 18, units = 10 + ring * 2;
          var unitAng = 2 * Math.PI / units;
          var phase = ring * 0.25;
          for (k = 0; k < units; k++) {
            var a = phase + k * unitAng;
            for (j = 0; j < 4; j++) {
              var idx = dir > 0 ? j : (3 - j);
              var a0 = a, a1 = a + unitAng * fracs[idx];
              ctx.fillStyle = cols[idx];
              ctx.beginPath();
              ctx.arc(d[0], d[1], r1, a0, a1 + 0.008);
              ctx.arc(d[0], d[1], r0, a1 + 0.008, a0, true);
              ctx.closePath(); ctx.fill();
              a = a1;
            }
          }
          // Thin crisp ring separator
          ctx.strokeStyle = st ? '#dedede' : '#e6dfb8'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(d[0], d[1], r1, 0, 2 * Math.PI); ctx.stroke();
        }
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(d[0], d[1], 10, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(d[0], d[1], 4.5, 0, 2 * Math.PI); ctx.fill();
      });
    }
  });

  OI.add({
    id: 'enigma', sec: 'motion', kind: 'canvas', w: 520, h: 520, states: 2,
    stateLabels: ['Compare: show spokes through', 'Back to opaque rings'],
    title: 'Enigma (Leviant)',
    q: 'Stare at the center dot and let your gaze relax. Do the solid purple rings appear to shimmer or flow around in circles?',
    a: 'Nothing is moving. The rings are completely flat, solid, opaque bands. Showing the spokes behind them shows why blocking the spokes creates the flow illusion.',
    credit: 'Isia Leviant, 1981 (redrawn for this lesson)',
    why: '<p>Your eyes are never perfectly still: they make tiny involuntary jumps called microsaccades. High-contrast radial spokes slide across your retina with each jump, creating a noisy motion signal. When <em>opaque</em> solid rings interrupt those spokes, the brain assigns that motion to the plain rings as if fluid were circulating inside them. Switch to the semi-transparent view to see how letting the spokes show through weakens the effect.</p>',
    draw: function (ctx, w, h, st) {
      var cx = w / 2, cy = h / 2, n = 120, k;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      for (k = 0; k < n; k++) {
        if (k % 2) continue;
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 254, k * 2 * Math.PI / n, (k + 1) * 2 * Math.PI / n); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#be123c'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 2 * Math.PI); ctx.fill();
      // Classic Leviant Enigma uses solid opaque mauve/purple bands interrupting the spokes.
      var rings = [[80, 110, '#a855f7'], [148, 178, '#9333ea'], [216, 242, '#a855f7']];
      rings.forEach(function (r) {
        ctx.save();
        ctx.globalAlpha = st ? 0.5 : 1;
        ctx.fillStyle = r[2];
        ctx.beginPath(); ctx.arc(cx, cy, r[1], 0, 2 * Math.PI); ctx.arc(cx, cy, r[0], 0, 2 * Math.PI, true); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
    }
  });

  OI.add({
    id: 'ouchi', sec: 'motion', kind: 'canvas', pixel: true, w: 600, h: 400,
    title: 'Ouchi illusion',
    q: 'Move your head or the screen back and forth a little. Does the oval in the middle seem to float or wobble?',
    a: 'It is a still picture. The oval has bricks lying sideways and the surround has bricks standing up; that is the only difference.',
    credit: 'Hajime Ouchi, 1977',
    why: '<p>When your eyes jitter, the two patches of differently oriented checks give conflicting local motion signals. The brain cannot decide how the patterns move relative to each other and settles on one moving independently of the other, which looks like a floating, slipping disc. It helps that the checks are sharp and high-contrast.</p>',
    draw: function (ctx, w, h) {
      var img = ctx.createImageData(w, h), x, y, cx = w / 2, cy = h / 2;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var ex = (x - cx) / 150, ey = (y - cy) / 95, inside = ex * ex + ey * ey < 1;
        var v = inside ? ((Math.floor(x / 24) + Math.floor(y / 8)) & 1) : ((Math.floor(x / 8) + Math.floor(y / 24)) & 1);
        var p = (y * w + x) * 4; img.data[p] = img.data[p + 1] = img.data[p + 2] = v ? 255 : 0; img.data[p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
  });
})();
