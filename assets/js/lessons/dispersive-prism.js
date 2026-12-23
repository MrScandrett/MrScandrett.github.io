    // ── Prism Simulator ──
    (function () {
      var canvas = document.getElementById('prism-canvas');
      var ctx    = canvas.getContext('2d');
      var W = canvas.width, H = canvas.height;

      var beamAngleEl    = document.getElementById('beam-angle');
      var prismRotEl     = document.getElementById('prism-rotation');
      var beamWidthEl    = document.getElementById('beam-width');
      var secondPrismEl  = document.getElementById('second-prism');
      var beamAngleVal   = document.getElementById('beam-angle-val');
      var prismRotVal    = document.getElementById('prism-rotation-val');
      var beamWidthVal   = document.getElementById('beam-width-val');
      var secondPrismVal = document.getElementById('second-prism-val');
      var materialEl     = document.getElementById('prism-material');
      var materialValEl  = document.getElementById('material-val');
      var laserModeEl    = document.getElementById('laser-mode');
      var laserModeValEl = document.getElementById('laser-mode-val');
      var laserWlEl      = document.getElementById('laser-wavelength');
      var laserWlValEl   = document.getElementById('wavelength-val');
      var wavelengthParamEl = document.getElementById('wavelength-param');
      var showNormalsEl  = document.getElementById('show-normals');
      var showNormalsValEl = document.getElementById('show-normals-val');
      var resetBtn       = document.getElementById('prism-reset');

      function nmToRGB(wavelength) {
        var r, g, b, factor;
        if (wavelength >= 380 && wavelength < 440) {
          r = -(wavelength - 440) / (440 - 380); g = 0.0; b = 1.0;
        } else if (wavelength >= 440 && wavelength < 490) {
          r = 0.0; g = (wavelength - 440) / (490 - 440); b = 1.0;
        } else if (wavelength >= 490 && wavelength < 510) {
          r = 0.0; g = 1.0; b = -(wavelength - 510) / (510 - 490);
        } else if (wavelength >= 510 && wavelength < 580) {
          r = (wavelength - 510) / (580 - 510); g = 1.0; b = 0.0;
        } else if (wavelength >= 580 && wavelength < 645) {
          r = 1.0; g = -(wavelength - 645) / (645 - 580); b = 0.0;
        } else if (wavelength >= 645 && wavelength <= 780) {
          r = 1.0; g = 0.0; b = 0.0;
        } else {
          r = 0.0; g = 0.0; b = 0.0;
        }
        factor = (wavelength >= 380 && wavelength < 420) ? 0.3 + 0.7 * (wavelength - 380) / (420 - 380) :
                 (wavelength >= 420 && wavelength < 701) ? 1.0 :
                 (wavelength >= 701 && wavelength <= 780) ? 0.3 + 0.7 * (780 - wavelength) / (780 - 700) : 0.0;
        return { r: Math.round(255 * r * factor), g: Math.round(255 * g * factor), b: Math.round(255 * b * factor) };
      }

      var SPECTRUM = [];
      for (var w = 390; w <= 700; w += 6) {
        var c = nmToRGB(w);
        SPECTRUM.push({ nm: w, r: c.r, g: c.g, b: c.b, label: w + 'nm' });
      }

      var dust = Array.from({length: 80}, function() {
        return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r: Math.random() * 1.2 + 0.4 };
      });

      function toRad(d) { return d * Math.PI / 180; }
      function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
      function vec(x, y) { return { x: x, y: y }; }
      function add(a, b) { return vec(a.x + b.x, a.y + b.y); }
      function sub(a, b) { return vec(a.x - b.x, a.y - b.y); }
      function scale(a, s) { return vec(a.x * s, a.y * s); }
      function dot(a, b) { return a.x * b.x + a.y * b.y; }
      function len(a) { return Math.hypot(a.x, a.y); }
      function norm(a) {
        var l = len(a);
        if (!l) return vec(0, 0);
        return vec(a.x / l, a.y / l);
      }

      var MATERIALS = {
        crown: { A: 1.5046, B: 0.00420 },
        flint: { A: 1.6200, B: 0.0120 },
        diamond: { A: 2.417, B: 0.0114 }
      };

      var MAT_KEYS  = ['crown', 'flint', 'diamond'];
      var MAT_NAMES = ['Crown Glass', 'Flint Glass', 'Diamond'];

      function currentMat() {
        var idx = materialEl ? clamp(parseInt(materialEl.value), 0, 2) : 0;
        return MATERIALS[MAT_KEYS[idx]] || MATERIALS.crown;
      }

      function refractiveIndex(nm) {
        var um = nm / 1000;
        var mat = currentMat();
        return mat.A + (mat.B / (um * um));
      }

      // Vector refraction. Returns null if total internal reflection.
      function refract(I, N, n1, n2) {
        var eta = n1 / n2;
        var cosi = clamp(dot(I, N), -1, 1);
        var n = N;
        if (cosi < 0) {
          cosi = -cosi;
        } else {
          n = vec(-N.x, -N.y);
        }
        var k = 1 - eta * eta * (1 - cosi * cosi);
        if (k < 0) return null;
        return norm(add(scale(I, eta), scale(n, eta * cosi - Math.sqrt(k))));
      }

      function reflect(I, N) {
        var d = dot(I, N);
        return norm(sub(I, scale(N, 2 * d)));
      }

      // Draw a filled triangle prism given three points
      function drawPrism(pts, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        // glass fill
        var grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[2].x, pts[2].y);
        grad.addColorStop(0,   'rgba(170,205,255,0.25)');
        grad.addColorStop(0.5, 'rgba(220,240,255,0.30)');
        grad.addColorStop(1,   'rgba(160,195,245,0.20)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.closePath();
        ctx.fill();
        // inner highlight
        ctx.globalCompositeOperation = 'screen';
        var hi = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[2].x, pts[2].y);
        hi.addColorStop(0, 'rgba(255,255,255,0.25)');
        hi.addColorStop(0.45, 'rgba(255,255,255,0.08)');
        hi.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hi;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        // outline
        ctx.strokeStyle = 'rgba(170,210,255,0.75)';
        ctx.lineWidth = 1.6;
        ctx.shadowColor = 'rgba(120,170,255,0.28)';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }

      function polygonIsCCW(pts) {
        var sum = 0;
        for (var i = 0; i < pts.length; i++) {
          var p1 = pts[i];
          var p2 = pts[(i + 1) % pts.length];
          sum += (p2.x - p1.x) * (p2.y + p1.y);
        }
        return sum < 0;
      }

      function buildEdges(pts) {
        var isCCW = polygonIsCCW(pts);
        var edges = [];
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i];
          var b = pts[(i + 1) % pts.length];
          var e = sub(b, a);
          var nOut = isCCW ? vec(e.y, -e.x) : vec(-e.y, e.x);
          edges.push({ a: a, b: b, nOut: norm(nOut) });
        }
        return edges;
      }

      function raySegIntersect(o, d, a, b) {
        var v = sub(b, a);
        var w = sub(a, o);
        var denom = d.x * v.y - d.y * v.x;
        if (Math.abs(denom) < 1e-9) return null;
        var t = (w.x * v.y - w.y * v.x) / denom;
        var u = (w.x * d.y - w.y * d.x) / denom;
        if (t >= 0 && u >= 0 && u <= 1) {
          return { t: t, point: add(o, scale(d, t)) };
        }
        return null;
      }

      function intersectRayPolygon(o, d, edges, skipEdge) {
        var best = null;
        for (var i = 0; i < edges.length; i++) {
          if (i === skipEdge) continue;
          var hit = raySegIntersect(o, d, edges[i].a, edges[i].b);
          if (!hit) continue;
          if (!best || hit.t < best.t) {
            best = { edge: i, point: hit.point, t: hit.t };
          }
        }
        return best;
      }

      function offsetPoint(p, d) {
        return add(p, scale(d, 0.6));
      }

      function traceInside(origin, dir, edges, skipEdge, nInside, nOutside) {
        var segments = [];
        var hit = intersectRayPolygon(offsetPoint(origin, dir), dir, edges, skipEdge);
        if (!hit) return { segments: segments, exit: null };
        segments.push({ from: origin, to: hit.point });
        var exitDir = refract(dir, edges[hit.edge].nOut, nInside, nOutside);
        if (exitDir) {
          return { segments: segments, exit: { point: hit.point, dir: exitDir } };
        }
        // single internal reflection
        var refl = reflect(dir, edges[hit.edge].nOut);
        var hit2 = intersectRayPolygon(offsetPoint(hit.point, refl), refl, edges, hit.edge);
        if (!hit2) return { segments: segments, exit: null };
        segments.push({ from: hit.point, to: hit2.point });
        var exitDir2 = refract(refl, edges[hit2.edge].nOut, nInside, nOutside);
        if (!exitDir2) return { segments: segments, exit: null };
        return { segments: segments, exit: { point: hit2.point, dir: exitDir2 } };
      }

      function drawRay(a, b, color, width, alpha, glow) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        ctx.shadowColor = color;
        ctx.shadowBlur = glow || 0;
        ctx.stroke();
        ctx.restore();
      }

      function drawNormals(hitPt, edgeNormal, inDir, refractedDir, exitPt, exitEdgeNormal, exitInDir, exitOutDir) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';

        // entry normal line
        var nLen = 55;
        ctx.beginPath();
        ctx.moveTo(hitPt.x + edgeNormal.x * nLen,  hitPt.y + edgeNormal.y * nLen);
        ctx.lineTo(hitPt.x - edgeNormal.x * nLen,  hitPt.y - edgeNormal.y * nLen);
        ctx.stroke();

        // exit normal line
        if (exitPt) {
          ctx.beginPath();
          ctx.moveTo(exitPt.x + exitEdgeNormal.x * nLen, exitPt.y + exitEdgeNormal.y * nLen);
          ctx.lineTo(exitPt.x - exitEdgeNormal.x * nLen, exitPt.y - exitEdgeNormal.y * nLen);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // angle of incidence at entry
        var cosI = clamp(dot(scale(inDir, -1), edgeNormal), -1, 1);
        var thetaI = (Math.acos(cosI) * 180 / Math.PI).toFixed(1);

        // angle of refraction at entry
        var cosR = refractedDir ? clamp(dot(refractedDir, scale(edgeNormal, -1)), -1, 1) : 1;
        var thetaR = refractedDir ? (Math.acos(cosR) * 180 / Math.PI).toFixed(1) : '—';

        ctx.font = '500 10px Inter, sans-serif';
        ctx.fillStyle = 'rgba(200,230,255,0.75)';
        var lx = hitPt.x + 7, ly = hitPt.y - 16;
        ctx.fillText('θᵢ = ' + thetaI + '°', lx, ly);
        ctx.fillText('θᵣ = ' + thetaR + '°', lx, ly + 13);

        // angle labels at exit face
        if (exitPt && exitOutDir) {
          var cosE1 = clamp(dot(scale(exitInDir, -1), exitEdgeNormal), -1, 1);
          var cosE2 = clamp(dot(exitOutDir, exitEdgeNormal), -1, 1);
          var tE1 = (Math.acos(cosE1) * 180 / Math.PI).toFixed(1);
          var tE2 = (Math.acos(cosE2) * 180 / Math.PI).toFixed(1);
          ctx.fillText('θᵢ = ' + tE1 + '°', exitPt.x + 7, exitPt.y - 16);
          ctx.fillText('θᵣ = ' + tE2 + '°', exitPt.x + 7, exitPt.y - 3);
        }
        ctx.restore();
      }

      function drawDeviationArc(beamDir, exitDir, exitPt) {
        // Draw an arc from exit point showing angular deviation δ
        var aIn  = Math.atan2(beamDir.y, beamDir.x);
        var aOut = Math.atan2(exitDir.y, exitDir.x);
        var delta = Math.abs(aOut - aIn) * 180 / Math.PI;
        if (delta > 180) delta = 360 - delta;

        var arcR = 38;
        var arcCx = exitPt.x, arcCy = exitPt.y;

        ctx.save();
        ctx.strokeStyle = 'rgba(255,200,80,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        // draw arc between incoming and outgoing ray angles
        var a1 = Math.min(aIn, aOut), a2 = Math.max(aIn, aOut);
        ctx.arc(arcCx, arcCy, arcR, a1, a2);
        ctx.stroke();

        // delta label
        var midA = (a1 + a2) / 2;
        ctx.fillStyle = 'rgba(255,200,80,0.85)';
        ctx.font = '600 10px Inter, sans-serif';
        ctx.fillText('δ = ' + delta.toFixed(1) + '°',
          arcCx + (arcR + 6) * Math.cos(midA) - 10,
          arcCy + (arcR + 6) * Math.sin(midA) + 4);
        ctx.restore();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);

        // background
        var bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#0c0a14');
        bg.addColorStop(1, '#120a20');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // dust particles
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        dust.forEach(function(d) {
          d.x += d.vx; d.y += d.vy;
          if (d.x < 0) d.x = W; else if (d.x > W) d.x = 0;
          if (d.y < 0) d.y = H; else if (d.y > H) d.y = 0;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        });

        var beamAngle  = parseInt(beamAngleEl.value);
        var prismRot   = parseInt(prismRotEl.value);
        var beamW      = parseInt(beamWidthEl.value);
        var hasSecond  = parseInt(secondPrismEl.value) === 1;
        var matIdx     = materialEl ? clamp(parseInt(materialEl.value), 0, 2) : 0;
        var laserMode  = laserModeEl ? parseInt(laserModeEl.value) === 1 : false;
        var laserNm    = laserWlEl   ? parseInt(laserWlEl.value) : 550;
        var showNorms  = showNormalsEl ? parseInt(showNormalsEl.value) === 1 : false;

        // update labels
        beamAngleVal.textContent   = beamAngle + '°';
        prismRotVal.textContent    = (prismRot >= 0 ? '+' : '') + prismRot + '°';
        beamWidthVal.textContent   = beamW === 1 ? 'narrow' : beamW === 2 ? 'medium' : 'wide';
        secondPrismVal.textContent = hasSecond ? 'on' : 'off';
        if (materialValEl) materialValEl.textContent = MAT_NAMES[matIdx];
        if (laserModeValEl) laserModeValEl.textContent = laserMode ? 'on' : 'off';
        if (laserWlValEl)   laserWlValEl.textContent   = laserNm + ' nm';
        if (showNormalsValEl) showNormalsValEl.textContent = showNorms ? 'on' : 'off';
        if (wavelengthParamEl) {
          wavelengthParamEl.style.opacity = laserMode ? '1' : '0.35';
          wavelengthParamEl.style.pointerEvents = laserMode ? '' : 'none';
        }

        var beamWidthPx = [2, 5, 10][beamW - 1];

        // ── Prism geometry (equilateral, apex 60°) ──
        var cx1 = W * 0.36, cy1 = H * 0.5;
        var prismSize = H * 0.38;
        var rotR = toRad(prismRot);

        function rotPt(px, py, cx, cy, a) {
          var dx = px - cx, dy = py - cy;
          return { x: cx + dx * Math.cos(a) - dy * Math.sin(a),
                   y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
        }

        var apexBase = { x: cx1, y: cy1 - prismSize * 0.6 };
        var botLeft  = { x: cx1 - prismSize * 0.5, y: cy1 + prismSize * 0.4 };
        var botRight = { x: cx1 + prismSize * 0.5, y: cy1 + prismSize * 0.4 };
        var p1 = [
          rotPt(apexBase.x, apexBase.y, cx1, cy1, rotR),
          rotPt(botLeft.x,  botLeft.y,  cx1, cy1, rotR),
          rotPt(botRight.x, botRight.y, cx1, cy1, rotR)
        ];

        drawPrism(p1, 1);
        var edges1 = buildEdges(p1);

        // ── Incoming beam ──
        var beamRad = toRad(beamAngle);
        var beamDir = norm(vec(Math.cos(beamRad), Math.sin(beamRad)));
        var beamOrigin = vec(0, cy1 - (prismSize * 0.05));

        function toBounds(p, d) {
          var tVals = [];
          if (d.x !== 0) tVals.push((d.x > 0 ? (W - p.x) : (0 - p.x)) / d.x);
          if (d.y !== 0) tVals.push((d.y > 0 ? (H - p.y) : (0 - p.y)) / d.y);
          var t = null;
          for (var i = 0; i < tVals.length; i++) {
            if (tVals[i] > 0 && (t === null || tVals[i] < t)) t = tVals[i];
          }
          if (t === null) t = 0;
          return add(p, scale(d, t));
        }

        var hitLeft = intersectRayPolygon(beamOrigin, beamDir, edges1, -1);
        var beamEnd = hitLeft ? hitLeft.point : toBounds(beamOrigin, beamDir);

        // incoming beam — white or single colour in laser mode
        var incomingColor = laserMode
          ? (function(){ var c = nmToRGB(laserNm); return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',0.9)'; }())
          : 'rgba(255,255,255,0.9)';
        drawRay(beamOrigin, beamEnd, 'rgba(255,255,255,0.7)', beamWidthPx + 4, 0.15, 24);
        drawRay(beamOrigin, beamEnd, incomingColor, beamWidthPx + 1, 0.9, 12);

        ctx.fillStyle = 'rgba(200,200,220,0.5)';
        ctx.font = '500 11px Inter, sans-serif';
        ctx.fillText(laserMode ? laserNm + ' nm laser' : 'white light', 12, beamOrigin.y - 10);

        // ── Second prism ──
        var cx2 = W * 0.67, cy2 = H * 0.5;
        var p2, edges2;
        if (hasSecond) {
          var p2ApexBottom = { x: cx2, y: cy2 + prismSize * 0.6 };
          var p2TopLeft    = { x: cx2 - prismSize * 0.5, y: cy2 - prismSize * 0.4 };
          var p2TopRight   = { x: cx2 + prismSize * 0.5, y: cy2 - prismSize * 0.4 };
          p2 = [p2TopLeft, p2TopRight, p2ApexBottom];
          drawPrism(p2, 0.9);
          edges2 = buildEdges(p2);
          ctx.fillStyle = 'rgba(150,190,255,0.35)';
          ctx.font = '500 11px Inter, sans-serif';
          ctx.fillText('recombining prism', cx2 - 52, cy2 + prismSize * 0.6 + 20);
        }

        if (!hitLeft) {
          ctx.fillStyle = 'rgba(150,190,255,0.4)';
          ctx.font = '500 11px Inter, sans-serif';
          ctx.fillText('glass prism', cx1 - 28, cy1 + prismSize * 0.55);
          return;
        }

        var glow = ctx.createRadialGradient(hitLeft.point.x, hitLeft.point.y, 1, hitLeft.point.x, hitLeft.point.y, 14);
        glow.addColorStop(0, 'rgba(255,255,255,0.6)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(hitLeft.point.x - 14, hitLeft.point.y - 14, 28, 28);

        var whiteSum = vec(0, 0);
        var dirSum = vec(0, 0);
        var whiteCount = 0;

        // choose rays to render: full spectrum or single wavelength
        var toRender = laserMode
          ? (function(){ var c = nmToRGB(laserNm); return [{ nm: laserNm, r: c.r, g: c.g, b: c.b }]; }())
          : SPECTRUM;

        // for normals, capture data from the representative ray
        var normData = null;
        // for laser HUD
        var laserHUD = null;

        toRender.forEach(function(s, si) {
          var n = refractiveIndex(s.nm);
          var color = 'rgba(' + s.r + ',' + s.g + ',' + s.b + ',0.88)';
          var rayAlpha = laserMode ? 0.95 : 0.88;
          var rayWidth = laserMode ? beamWidthPx + 1 : beamWidthPx;
          var glowAmt  = laserMode ? 18 : 12;

          var insideDir = refract(beamDir, edges1[hitLeft.edge].nOut, 1.0, n);
          if (!insideDir) return;

          var insideTrace = traceInside(hitLeft.point, insideDir, edges1, hitLeft.edge, n, 1.0);
          insideTrace.segments.forEach(function(seg) {
            drawRay(seg.from, seg.to, color, Math.max(1, beamWidthPx * 0.55), 0.35, 4);
          });
          if (!insideTrace.exit) return;

          var exitPoint = insideTrace.exit.point;
          var exitDir = insideTrace.exit.dir;

          // capture normals data from middle spectrum ray or laser ray
          var isMidRay = laserMode || si === Math.floor(toRender.length / 2);
          if (isMidRay) {
            normData = {
              hitPt: hitLeft.point, entryNormal: edges1[hitLeft.edge].nOut,
              insideDir: insideDir,
              exitPt: exitPoint, exitNormal: insideTrace.exit ? edges1[insideTrace.exit && insideTrace.exit.edgeIdx !== undefined ? insideTrace.exit.edgeIdx : 0] : null,
              exitDir: exitDir
            };
          }

          if (hasSecond && edges2) {
            var hitP2 = intersectRayPolygon(offsetPoint(exitPoint, exitDir), exitDir, edges2, -1);
            var toP2 = hitP2 ? hitP2.point : toBounds(exitPoint, exitDir);
            drawRay(exitPoint, toP2, color, rayWidth, 0.8, 10);

            if (hitP2) {
              var insideDir2 = refract(exitDir, edges2[hitP2.edge].nOut, 1.0, n);
              if (insideDir2) {
                var insideTrace2 = traceInside(hitP2.point, insideDir2, edges2, hitP2.edge, n, 1.0);
                insideTrace2.segments.forEach(function(seg) {
                  drawRay(seg.from, seg.to, color, Math.max(1, beamWidthPx * 0.5), 0.35, 4);
                });
                if (insideTrace2.exit) {
                  var exitPoint2 = insideTrace2.exit.point;
                  var exitDir2   = insideTrace2.exit.dir;
                  var end2 = toBounds(exitPoint2, exitDir2);
                  drawRay(exitPoint2, end2, color, rayWidth, 0.6, 8);
                  whiteSum = add(whiteSum, exitPoint2);
                  dirSum   = add(dirSum, exitDir2);
                  whiteCount += 1;
                }
              }
            }
          } else {
            var rayEnd = toBounds(exitPoint, exitDir);
            drawRay(exitPoint, rayEnd, color, rayWidth, rayAlpha, glowAmt);

            // edge labels (spectrum mode)
            if (!laserMode && rayEnd.x > W - 80) {
              ctx.save();
              ctx.fillStyle = color;
              ctx.font = '600 10px Inter, sans-serif';
              if (si === 0 || si === toRender.length - 1) {
                ctx.globalAlpha = 0.9;
                var ang = Math.atan2(exitDir.y, exitDir.x) * 180 / Math.PI;
                ctx.fillText(s.nm + 'nm (' + ang.toFixed(1) + '°)', W - 78, rayEnd.y + 4);
              } else if (s.nm % 40 === 0) {
                ctx.globalAlpha = 0.2;
                ctx.fillText(s.nm + 'nm', W - 78, rayEnd.y + 4);
              }
              ctx.restore();
            }

            // laser mode: collect HUD data and draw deviation arc
            if (laserMode) {
              var devIn  = Math.atan2(beamDir.y,  beamDir.x)  * 180 / Math.PI;
              var devOut = Math.atan2(exitDir.y, exitDir.x) * 180 / Math.PI;
              var devDelta = Math.abs(devOut - devIn); if (devDelta > 180) devDelta = 360 - devDelta;
              laserHUD = { nm: s.nm, n: n.toFixed(4), delta: devDelta.toFixed(1) };
              drawDeviationArc(beamDir, exitDir, exitPoint);
            }
          }
        });

        // ── recombined white light ──
        if (hasSecond && whiteCount > 0) {
          var avgPoint = scale(whiteSum, 1 / whiteCount);
          var avgDir = norm(scale(dirSum, 1 / whiteCount));
          var whiteEnd = toBounds(avgPoint, avgDir);
          drawRay(avgPoint, whiteEnd, 'rgba(255,255,255,0.75)', Math.max(2, beamWidthPx * 1.1), 0.8, 18);
          var wg = ctx.createRadialGradient(whiteEnd.x - 40, whiteEnd.y, 2, whiteEnd.x - 40, whiteEnd.y, 28);
          wg.addColorStop(0, 'rgba(255,255,255,0.85)');
          wg.addColorStop(1, 'transparent');
          ctx.fillStyle = wg;
          ctx.fillRect(whiteEnd.x - 80, whiteEnd.y - 30, 120, 60);
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.font = '600 11px Inter, sans-serif';
          ctx.fillText('white light', whiteEnd.x - 64, whiteEnd.y + 4);
        }

        // ── normals overlay ──
        if (showNorms && normData) {
          // find the exit edge normal from the exit point by re-intersecting
          var exitEdgeNormalVec = null;
          var exitInsideDirForNorm = null;
          var testInsideDir = refract(beamDir, edges1[hitLeft.edge].nOut, 1.0, refractiveIndex(laserMode ? laserNm : 550));
          if (testInsideDir) {
            var testTrace = traceInside(hitLeft.point, testInsideDir, edges1, hitLeft.edge, refractiveIndex(laserMode ? laserNm : 550), 1.0);
            if (testTrace.exit) {
              // find which edge was exited
              var exitHit = intersectRayPolygon(offsetPoint(hitLeft.point, testInsideDir), testInsideDir, edges1, hitLeft.edge);
              if (exitHit) {
                exitEdgeNormalVec = edges1[exitHit.edge].nOut;
                exitInsideDirForNorm = testInsideDir;
              }
            }
          }
          drawNormals(
            normData.hitPt, normData.entryNormal, beamDir, normData.insideDir,
            normData.exitPt, exitEdgeNormalVec || normData.entryNormal,
            normData.insideDir, normData.exitDir
          );
        }

        // ── laser HUD ──
        if (laserMode && laserHUD && !hasSecond) {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.58)';
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(12, H - 66, 192, 56, 9) : (function(){ ctx.rect(12, H - 66, 192, 56); }());
          ctx.fill();

          var hudColor = (function(){ var c = nmToRGB(laserNm); return 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')'; }());
          ctx.fillStyle = hudColor;
          ctx.font = '700 11px Inter, sans-serif';
          ctx.fillText('λ = ' + laserHUD.nm + ' nm', 22, H - 47);
          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          ctx.font = '500 10px Inter, sans-serif';
          ctx.fillText('n(λ) = ' + laserHUD.n + '  (' + MAT_NAMES[matIdx] + ')', 22, H - 32);
          ctx.fillText('deviation δ = ' + laserHUD.delta + '°', 22, H - 18);
          ctx.restore();
        }

        ctx.fillStyle = 'rgba(150,190,255,0.4)';
        ctx.font = '500 11px Inter, sans-serif';
        ctx.fillText('glass prism', cx1 - 28, cy1 + prismSize * 0.55);
      }


      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          beamAngleEl.value = 30;
          prismRotEl.value = 0;
          beamWidthEl.value = 1;
          secondPrismEl.value = 0;
          if (materialEl) materialEl.value = 0;
          if (laserModeEl) laserModeEl.value = 0;
          if (laserWlEl)   laserWlEl.value = 550;
          if (showNormalsEl) showNormalsEl.value = 0;
        });
      }

      function loop() {
        draw();
        SimKit.frame('#prism-canvas', loop);
      }
      loop();
    })();

    // ── Quiz Logic ──
    var ANSWERS = {
      1: {
        correct: 'b',
        feedback: {
          b: 'Correct! The prevailing view since Aristotle was that a prism "stained" or modified pure white light, adding colour to it. Newton\'s experiment overturned 2,000 years of accepted wisdom.',
          default: 'Not quite. The accepted view before Newton was that white light was pure, and prisms modified it by adding colour — like a dye staining cloth. Newton showed the opposite was true.'
        }
      },
      2: {
        correct: 'c',
        feedback: {
          c: 'Correct! This was Newton\'s experimentum crucis — his crucial experiment. If the prism added colour, a second prism could not remove it. But if it only separated colours already present in white light, a second inverted prism would recombine them. It did — and white light came out the other side.',
          default: 'Not quite. The second prism was used to recombine the dispersed spectrum back into white light. This was Newton\'s proof that the colours were already inside the white light — the prism only separated them.'
        }
      },
      3: {
        correct: 'c',
        feedback: {
          c: 'Correct! Violet light has the shortest wavelength in the visible spectrum. Shorter wavelengths interact more strongly with the glass — the refractive index is higher for violet than red. This means violet slows down more, bends more (Snell\'s Law), and exits the prism at a steeper angle.',
          default: 'Not quite. Violet light bends the most. Shorter wavelengths have a higher refractive index in glass — they slow down more and therefore refract at a steeper angle. Red light (longest visible wavelength) bends the least.'
        }
      }
    };

    function checkQ(qNum, choice) {
      var opts = document.querySelectorAll('#q' + qNum + '-opts .prism-quiz-opt');
      var fb   = document.getElementById('q' + qNum + '-fb');
      var ans  = ANSWERS[qNum];
      opts.forEach(function(btn) { btn.disabled = true; });
      var letters = ['a','b','c','d'];
      opts.forEach(function(btn, i) {
        if (letters[i] === ans.correct) btn.classList.add('correct');
        else if (letters[i] === choice && choice !== ans.correct) btn.classList.add('incorrect');
      });
      fb.textContent = ans.feedback[choice] || ans.feedback['default'];
      fb.className = 'prism-quiz-fb show ' + (choice === ans.correct ? 'good' : 'bad');
    }

    // ── Preset handler for ll-panel preset chips ──
    document.addEventListener('ll:preset', function(e) {
      // beam-angle, prism-rotation, beam-width, second-prism, prism-material, laser-mode, laser-wavelength, show-normals
      var presets = {
        white:  { 'beam-angle': 30, 'prism-rotation':  0, 'beam-width': 2, 'second-prism': 0, 'prism-material': 0, 'laser-mode': 0, 'laser-wavelength': 550, 'show-normals': 0 },
        red:    { 'beam-angle': 45, 'prism-rotation': 10, 'beam-width': 1, 'second-prism': 0, 'prism-material': 0, 'laser-mode': 1, 'laser-wavelength': 660, 'show-normals': 0 },
        violet: { 'beam-angle': 15, 'prism-rotation': -8, 'beam-width': 1, 'second-prism': 0, 'prism-material': 0, 'laser-mode': 1, 'laser-wavelength': 410, 'show-normals': 0 },
        narrow: { 'beam-angle': 30, 'prism-rotation':  0, 'beam-width': 1, 'second-prism': 1, 'prism-material': 0, 'laser-mode': 0, 'laser-wavelength': 550, 'show-normals': 0 }
      };
      var p = presets[e.detail.name];
      if (!p) return;
      ['beam-angle', 'prism-rotation', 'beam-width', 'second-prism', 'prism-material', 'laser-mode', 'laser-wavelength', 'show-normals'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el && p[id] !== undefined) {
          el.value = p[id];
          el.dispatchEvent(new Event('input'));
        }
      });
    });
