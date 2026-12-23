import { STROKE_HEX } from "./symbols.mjs";
import { fmtNum } from "./format.mjs";
import { rad } from "./constants.mjs";
import {
  canvasFont, drawMathText, drawCalcCurve, drawArrow2D, plotAxes, plotTitle, plotDot,
  plotNote,
} from "./drawing.mjs";
import { labWith, labUnit } from "./calculator.mjs";

/* Scenes. Each is { label, draw(ctx, w, h, env), caption(env) }.
   env: { calc, st, focus, color(param), low, high } where low/high are the values the
   Lower and Raise cards would set (or null at the end of the slider). */
var SCENES = {};
function registerScene(name, scene) {
  if (name && scene && typeof scene.draw === 'function') SCENES[name] = scene;
}

['sphere-area', 'sphere-volume', 'circle-area', 'circumference'].forEach(function (id) {
  var sphere = id.indexOf('sphere') === 0;
  var volume = id === 'sphere-volume';
  var formula = { 'sphere-area': '4πr²', 'sphere-volume': '⁴⁄₃πr³', 'circle-area': 'πr²', circumference: '2πr' }[id];
  registerScene(id, {
    label: sphere ? (volume ? 'Slices' : 'Shell') : 'Circle',
    caption: function () {
      if (volume) return 'Slice radii shrink toward the poles. Adding disk area × slice thickness approaches the enclosed volume.';
      if (sphere) return 'The symbols follow the curved outer skin. Doubling the radius quadruples the area to cover.';
      return id === 'circle-area' ? 'The filled disk shows the area inside the rim.' : 'One trip along the bright rim measures the circumference.';
    },
    draw: function (ctx, w, h, env) {
      var radius = Math.min(w * 0.42, h * 0.43) * env.st.r / env.focus.max;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = '#aadbdc';
      ctx.fillStyle = '#214552';
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      if (id === 'circumference') {
        // The rim is the answer here, so it is drawn thick and bright over a faint disk.
        ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
        ctx.lineWidth = 4; ctx.strokeStyle = '#7ff0f2';
      } else {
        ctx.fill();
        ctx.lineWidth = 2;
      }
      ctx.stroke();
      ctx.lineWidth = 2;
      if (sphere) {
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        for (var band = -5; band <= 5; band++) {
          var angle = band * Math.PI / 12;
          var ring = radius * Math.cos(angle);
          var y = radius * Math.sin(angle);
          if (volume) {
            // Orthographic view tilted 0.25 radians above the equator.
            ctx.beginPath();
            ctx.ellipse(0, y * Math.cos(0.25), ring, ring * Math.sin(0.25), 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else {
            var count = Math.floor(Math.PI * ring / 26);
            for (var j = 0; j < count; j++) {
              var lon = (j + 0.5) * Math.PI / count - Math.PI / 2;
              ctx.save();
              ctx.translate(ring * Math.sin(lon), y);
              ctx.scale(Math.cos(lon), Math.cos(angle));
              ctx.fillStyle = '#e1f3f3';
              ctx.fillText(formula, 0, 0);
              ctx.restore();
            }
          }
        }
      }
      ctx.strokeStyle = '#ffd485';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(radius, 0); ctx.stroke();
      ctx.fillStyle = '#ffd485';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, 2 * Math.PI); ctx.fill();
      ctx.restore();
      plotNote(ctx, 'r = ' + fmtNum(env.st.r) + ' ' + env.focus.unit, 12, h - 8, '#ffd485');
      if (id === 'circumference') plotNote(ctx, 'rim: C = ' + labUnit(fmtNum(env.calc.f(env.st)), env.calc.out[1]), 12, 20, '#7ff0f2');
    }
  });
});

// Sample the actual slider lattice. Isolated symbols preserve gaps and discrete domains.
registerScene('samples', {
  label: 'Equation map',
  caption: function (env) {
    return 'Each ' + env.calc.out[0] + ' marks one calculated result. Read left to right as ' + env.focus.sym + ' increases. The bright point uses your settings.';
  },
  draw: function (ctx, w, h, env) {
    var v = env.focus, calc = env.calc, probe = Object.assign({}, env.st);
    var steps = Math.round((v.max - v.min) / v.step);
    var count = Math.min(steps, Math.max(8, Math.floor((w - 70) / 13)));
    var points = [], current = calc.f(probe);
    function sample(input) {
      probe[v.param] = input;
      var output = calc.f(probe);
      if (Number.isFinite(output)) points.push({ input: input, output: output });
    }
    for (var i = 0; i <= count; i++) sample(Math.min(v.max, v.min + Math.round(i * steps / count) * v.step));
    sample(env.st[v.param]);
    var values = points.map(function (p) { return p.output; });
    var low = Math.min.apply(null, values), high = Math.max.apply(null, values);
    plotTitle(ctx, calc.out.join(' ').trim() + ' versus ' + v.sym, 12);
    plotAxes(ctx, 52, 33, w - 76, h - 64, v.sym + ' ' + v.unit, calc.out[0]);
    ctx.font = canvasFont(10);
    ctx.textAlign = 'center';
    points.forEach(function (p) {
      var x = 57 + (w - 90) * (p.input - v.min) / (v.max - v.min);
      var y = h - 40 - (h - 83) * (high === low ? 0.5 : (p.output - low) / (high - low));
      ctx.fillStyle = env.color(v.param);
      ctx.fillText(calc.out[0], x, y, 22);
      if (p.input === env.st[v.param] && Number.isFinite(current)) plotDot(ctx, x, y - 3);
    });
    ctx.textAlign = 'left';
    if (points.length) {
      plotNote(ctx, fmtNum(high), 3, high === low ? (h + 3) / 2 : 44, '#dbeafe');
      if (high !== low) plotNote(ctx, fmtNum(low), 3, h - 40, '#dbeafe');
    }
  }
});

// Draw in CSS pixels so labels retain their size as the lesson card reflows.
function modelScene(id, label, caption, moving, paint) {
  registerScene(id, { label: label, moving: moving, caption: function () { return caption; },
    draw: function (ctx, w, h, e) {
      var ink = '#95e3ef', gold = '#ffd291';
      function line(x, y, X, Y, color, width) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y);
        ctx.lineWidth = width || 2; ctx.strokeStyle = color; ctx.stroke();
      }
      function disk(x, y, r, color) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      }
      function note(text, x, y) { plotNote(ctx, text, x, y, '#eaf3ff'); }
      paint(ctx, w, h, e, { line: line, disk: disk, note: note, ink: ink, gold: gold });
    }
  });
}

modelScene('orbits', 'Orbits', 'Two circular orbits around one Sun share a clock. The blue planet takes one Earth year. The gold radius is its companion’s semi-major axis.', true,
  function (ctx, w, h, e, p) {
    var a = e.st.a, cx = w / 2, cy = h / 2;
    var scale = Math.min(w * 0.40, h * 0.35) / Math.max(1, a);
    [1, a].forEach(function (size, i) {
      var r = size * scale, color = i ? p.gold : p.ink;
      var angle = e.time * Math.PI / (2 * size ** 1.5) + i * Math.PI / 2;
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke();
      var x = cx + r * Math.cos(angle), y = cy - r * Math.sin(angle);
      if (i) p.line(cx, cy, x, y, color, 1);
      p.disk(x, y, 4, color);
    });
    p.disk(cx, cy, 3, '#fff');
    p.note('a = ' + fmtNum(a) + ' AU    T = ' + fmtNum(a ** 1.5) + ' yr', 10, h - 10);
  });

modelScene('lever', 'Lever', 'The dashed line follows the force. The blue segment is the shortest distance from the bolt to that line.', false,
  function (ctx, w, h, e, p) {
    var s = e.st, arm = s.r || s.d, angle = rad(s.th === undefined ? 90 : s.th);
    var x = w * 0.20, y = h * 0.59, length = w * 0.46 * arm / (arm + 0.35);
    var tip = x + length, ux = Math.cos(angle), uy = -Math.sin(angle);
    var reach = Math.min(h * 0.4, w * 0.23) * Math.sqrt(s.F / (s.F + 5));
    ctx.setLineDash([4, 4]); p.line(tip - w * ux, y - w * uy, tip + w * ux, y + w * uy, '#687a91', 1); ctx.setLineDash([]);
    p.line(x, y, tip, y, '#78899a', 9);
    p.line(x, y, tip - length * ux * ux, y - length * ux * uy, p.ink, 3);
    p.disk(x, y, 5, '#fff');
    drawArrow2D(ctx, tip, y, tip + reach * ux, y + reach * uy, p.gold, 3, 'F');
    p.note('Perpendicular arm = ' + fmtNum(arm * Math.sin(angle)) + ' m', 10, h - 10);
  });

modelScene('rays', 'Light rays', 'The gold ray enters parallel to the axis. The blue ray crosses the lens centre. Dashed extensions meet at a virtual image when the object moves inside the focal point.', false,
  function (ctx, w, h, e, p) {
    var s = e.st, di = e.calc.f(s), cx = w / 2, cy = h / 2;
    var scale = w * 0.42 / Math.max(s.do, s.f, Number.isFinite(di) ? Math.abs(di) : 0);
    var object = s.do * scale, focal = s.f * scale;
    var height = h * 0.30 / Math.max(1, Number.isFinite(di) ? Math.abs(di / s.do) : 1);
    var end = w * 0.47;
    p.line(4, cy, w - 4, cy, '#6b788b', 1); p.line(cx, 10, cx, h - 22, '#8298b1', 4);
    p.disk(cx + focal, cy, 3, '#fff'); p.disk(cx - focal, cy, 3, '#fff');
    p.note('F', cx + focal - 4, cy + 16);
    p.line(cx - object, cy, cx - object, cy - height, '#fff', 4);
    p.line(cx - object, cy - height, cx, cy - height, p.gold);
    p.line(cx, cy - height, cx + end, cy - height + end * height / focal, p.gold);
    p.line(cx - object, cy - height, cx + end, cy + end * height / object, p.ink);
    if (Number.isFinite(di)) {
      var ix = cx + di * scale, iy = cy + di * height / s.do;
      if (di < 0) {
        ctx.setLineDash([4, 4]);
        p.line(cx, cy - height, ix, iy, p.gold); p.line(cx, cy, ix, iy, p.ink); ctx.setLineDash([]);
      }
      p.line(ix, cy, ix, iy, '#edacdd', 3); p.disk(ix, iy, 3, '#fff');
    }
    p.note(di < 0 ? 'Virtual · upright' : Number.isFinite(di) ? 'Real · inverted' : 'Parallel rays · image at infinity', 10, h - 8);
  });

modelScene('pipe', 'Flow', 'Side view of a constant-depth duct. Tracers speed up at the contraction. Each gate passes the same volume per second.', true,
  function (ctx, w, h, e, p) {
    var s = e.st, ratio = s.area / 4, mid = h * 0.46, half = h * 0.25;
    var left = w * 0.37, right = w * 0.57;
    function widthAt(x) { return 1 - (1 - ratio) * Math.min(1, Math.max(0, (x - left) / (right - left))); }
    [-1, 1].forEach(function (sign) {
      [0, left, right].forEach(function (x, i) {
        var next = [left, right, w][i];
        p.line(x, mid + sign * half * widthAt(x), next, mid + sign * half * widthAt(next), p.ink);
      });
    });
    // Integrated cross section is proportional to travel time at fixed flow.
    var throat = (right - left) * (1 + ratio) / 2, total = left + throat + (w - right) * ratio;
    for (var i = 0; i < 18; i++) {
      var q = (i * total / 18 + e.time * s.u * w / 5) % total, x = q;
      if (q > left + throat) x = right + (q - left - throat) / ratio;
      else if (q > left) x = left + 2 * (q - left) / (1 + Math.sqrt(1 - 2 * (1 - ratio) * (q - left) / (right - left)));
      p.disk(x, mid + (i % 3 - 1) * half * 0.58 * widthAt(x), 2.8, p.gold);
    }
    [w * 0.18, w * 0.80].forEach(function (x) { p.line(x, mid - half * widthAt(x), x, mid + half * widthAt(x), '#d0dae9', 1); });
    p.note('Both gates: ' + fmtNum(400 * s.u) + ' cm³/s', 10, h - 10);
  });

modelScene('squares', 'Squares', 'Each side supports a square. At 3–4–5, count 9 and 16 unit squares on the legs and 25 on the hypotenuse.', false,
  function (ctx, w, h, e, p) {
    var a = e.st.a, b = e.st.b;
    var k = Math.min((w - 24) / (a + 2 * b), (h - 38) / (2 * a + b));
    ctx.save(); ctx.translate((w - (a + 2*b)*k)/2 + b*k, (h - 20 - (2*a+b)*k)/2 + (a+b)*k);
    // Counterclockwise triangle in screen space; each outward normal spans its square.
    var vertices = [[0,0],[a,0],[0,-b]];
    vertices.forEach(function (v, i) {
      var n = vertices[(i+1)%3], dx = n[0]-v[0], dy = n[1]-v[1], nx = -dy, ny = dx;
      var len = Math.hypot(dx,dy);
      ctx.save(); ctx.transform(k*dx,k*dy,k*nx,k*ny,k*v[0],k*v[1]);
      ctx.fillStyle = ['#805a33','#38576c','#305e5d'][i]; ctx.fillRect(0,0,1,1);
      ctx.strokeStyle = '#cedde5'; ctx.lineWidth = 1/(k*len); ctx.strokeRect(0,0,1,1);
      for (var j=1;j<len-1e-8;j++) {
        var t=j/len; ctx.beginPath(); ctx.moveTo(t,0); ctx.lineTo(t,1); ctx.moveTo(0,t); ctx.lineTo(1,t); ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore(); p.note(fmtNum(a*a)+' + '+fmtNum(b*b)+' = '+fmtNum(a*a+b*b)+' square units',10,h-8);
  });

modelScene('swings', 'Pendulums', 'Both bobs start at 10° under the same gravity. Compare a one-metre reference (blue) with the selected length (gold).', true,
  function (ctx, w, h, e, p) {
    var s = e.st, scale = h * 0.65 / Math.max(1,s.L);
    [1,s.L].forEach(function (length,i) {
      var x=w*(i ? 0.7 : 0.28), y=h*0.12, color=i?p.gold:p.ink;
      var angle=rad(10)*Math.cos(e.time*Math.sqrt(s.g/length));
      var bx=x+scale*length*Math.sin(angle), by=y+scale*length*Math.cos(angle);
      p.line(x-12,y,x+12,y,'#aab8c7',3); p.line(x,y,bx,by,color); p.disk(bx,by,6,color);
      p.note(fmtNum(length)+' m',x-12,h-10);
    });
  });

modelScene('crests', 'Wave', 'The gold mark follows one crest. The vertical detector stays fixed. The bracket spans one full wavelength. Motion is shown in slow time.', true,
  function (ctx,w,h,e,p) {
    var s=e.st, lambda=s.lam || e.calc.f(s), speed=s.v || lambda*s.f*1e6;
    var reference=e.calc.vars.find(function(v){return v.param==='f';});
    var span = s.lam ? 6 : speed / (reference.min * 1e6) * 1.1;
    var wavelength=w*lambda/span, mid=h*0.55, amp=h*0.19;
    var time=e.time*(s.lam ? 0.001 : 1e-9);
    var phase=(speed*time/span*w)%wavelength;
    ctx.beginPath();
    for(var x=0;x<=w;x++) {
      var y=mid-amp*Math.cos(2*Math.PI*(x-phase)/wavelength);
      if(x) ctx.lineTo(x,y); else ctx.moveTo(x,y);
    }
    ctx.strokeStyle=p.ink; ctx.lineWidth=2; ctx.stroke();
    p.line(w*0.78,h*0.25,w*0.78,h*0.88,'#97a6b6',1);
    p.disk((speed*time/span*w)% (Math.ceil(w/wavelength)*wavelength),mid-amp,4,p.gold);
    var bracket = phase + wavelength <= w ? phase : phase - wavelength;
    p.line(bracket,h*0.19,bracket+wavelength,h*0.19,p.gold);
    p.note('λ = '+fmtNum(lambda)+' m',10,h-8);
  });

registerScene('graph', {
  label: 'Graph',
  draw: function (ctx, w, h, env) {
    var v = env.focus, calc = env.calc;
    var ghosts = [];
    if (env.low !== null) ghosts.push({ v: env.low, mark: '▼' });
    if (env.high !== null) ghosts.push({ v: env.high, mark: '▲' });
    drawCalcCurve(ctx, w, h, { param: v.param, min: v.min, max: v.max, f: calc.f, x: v.sym, xu: v.unit, y: calc.out[0], yu: calc.out[1] },
      env.st, env.color(v.param), ghosts);
  },
  caption: function (env) {
    return 'The curve is the formula worked out for every value of ' + env.focus.sym + ', with everything else held still. The white dot is now; the rings are where Lower and Raise would land.';
  }
});

registerScene('bars', {
  label: 'Sizes',
  draw: function (ctx, w, h, env) {
    var calc = env.calc, st = env.st, vars = calc.vars;
    var rows = vars.length + 1;
    var padL = 16, padR = 16, top = 34;
    var rowH = Math.min(58, (h - top - 8) / rows);
    var barH = Math.max(6, Math.min(14, rowH - 30));
    var x0 = padL, bw = w - padL - padR;
    plotTitle(ctx, 'What goes in, and what comes out', padL);
    function track(y) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.fillRect(x0, y, bw, barH);
    }
    vars.forEach(function (v, i) {
      var y = top + i * rowH;
      var frac = (st[v.param] - v.min) / (v.max - v.min);
      var color = env.color(v.param);
      ctx.font = canvasFont(11.5, v === env.focus);
      ctx.fillStyle = v === env.focus ? '#f8fafc' : '#cbd5e1';
      ctx.textAlign = 'left';
      drawMathText(ctx, v.sym + ' = ' + labUnit(fmtNum(st[v.param]), v.unit), x0, y + 10);
      track(y + 15);
      ctx.fillStyle = color;
      ctx.fillRect(x0, y + 15, Math.max(2, bw * Math.max(0, Math.min(1, frac))), barH);
      if (v === env.focus) {
        [[env.low, '▼'], [env.high, '▲']].forEach(function (g) {
          if (g[0] === null) return;
          var gx = x0 + bw * (g[0] - v.min) / (v.max - v.min);
          ctx.fillStyle = '#f8fafc';
          ctx.font = canvasFont(10);
          ctx.textAlign = 'center';
          ctx.fillRect(gx - 0.75, y + 13, 1.5, barH + 4);
          ctx.fillText(g[1], Math.max(x0 + 5, Math.min(x0 + bw - 5, gx + (g[1] === '▼' ? -4 : 4))), y + barH + 27);
        });
      }
    });
    // The result bar is scaled so the Lower and Raise outcomes fit on it too.
    var now = calc.f(st);
    var outs = [[now, '']];
    if (env.low !== null) outs.push([calc.f(labWith(st, env.focus.param, env.low)), '▼']);
    if (env.high !== null) outs.push([calc.f(labWith(st, env.focus.param, env.high)), '▲']);
    var scale = 0;
    outs.forEach(function (o) { if (isFinite(o[0])) scale = Math.max(scale, Math.abs(o[0])); });
    if (!scale) scale = 1;
    var ry = top + vars.length * rowH;
    ctx.font = canvasFont(12, true);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    drawMathText(ctx, calc.out[0] + ' = ' + (isFinite(now) ? labUnit(fmtNum(now), calc.out[1]) : 'no answer'), x0, ry + 10);
    track(ry + 15);
    var usable = bw * 0.92;
    if (isFinite(now)) {
      ctx.fillStyle = STROKE_HEX.lhs;
      ctx.fillRect(x0, ry + 15, Math.max(2, usable * Math.abs(now) / scale), barH);
    }
    outs.slice(1).forEach(function (o) {
      if (!isFinite(o[0])) return;
      var gx = x0 + usable * Math.abs(o[0]) / scale;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(gx - 0.75, ry + 13, 1.5, barH + 4);
      ctx.font = canvasFont(10);
      ctx.textAlign = 'center';
      ctx.fillText(o[1], Math.max(x0 + 5, Math.min(x0 + bw - 5, gx + (o[1] === '▼' ? -4 : 4))), ry + barH + 27);
    });
  },
  caption: function (env) {
    return 'Each bar is one quantity on its own slider. The bottom bar is the result; ▼ and ▲ mark where it would go if you lowered or raised ' + env.focus.sym + '.';
  }
});

// |a − b| as a distance on a number line, and what that gap sounds like over one second.
registerScene('beats', {
  label: 'Picture',
  draw: function (ctx, w, h, env) {
    var vars = env.calc.vars, st = env.st;
    var a = st[vars[0].param], b = st[vars[1].param];
    var gap = Math.abs(a - b);
    var padL = 18, padR = 18, pw = w - padL - padR;
    plotTitle(ctx, 'The gap is the beat rate', padL);

    // Number line, zoomed so the gap is always readable
    var span = Math.max(24, gap * 2.4);
    var mid = (a + b) / 2;
    var lo = mid - span / 2, hi = mid + span / 2;
    var ly = 74;
    function fx(v) { return padL + ((v - lo) / (hi - lo)) * pw; }
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padL, ly); ctx.lineTo(padL + pw, ly); ctx.stroke();
    var tick = [1, 2, 5, 10, 20, 50, 100, 200].filter(function (s) { return span / s <= 8; })[0] || 200;
    ctx.font = canvasFont(10);
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.beginPath();
    for (var tv = Math.ceil(lo / tick) * tick; tv <= hi; tv += tick) {
      ctx.moveTo(fx(tv), ly - 3); ctx.lineTo(fx(tv), ly + 3);
      ctx.fillText(String(tv), fx(tv), ly + 15);
    }
    ctx.stroke();
    ctx.fillText('Hz', padL + pw - 6, ly - 8);
    if (gap > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.fillRect(fx(Math.min(a, b)), ly - 5, fx(Math.max(a, b)) - fx(Math.min(a, b)), 10);
    }
    [[a, vars[0]], [b, vars[1]]].forEach(function (pair, n) {
      var x = fx(pair[0]);
      ctx.beginPath();
      ctx.arc(x, ly, 6, 0, Math.PI * 2);
      ctx.fillStyle = env.color(pair[1].param);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0b1220';
      ctx.stroke();
      ctx.font = canvasFont(11.5, true);
      ctx.fillStyle = env.color(pair[1].param);
      var right = gap === 0 ? n === 0 : pair[0] >= (n === 0 ? b : a);
      ctx.textAlign = right ? 'left' : 'right';
      if (gap < span * 0.3) drawMathText(ctx, pair[1].sym + ' ' + fmtNum(pair[0]), x + (right ? 9 : -9), ly - 26 + n * 0);
      else { ctx.textAlign = 'center'; drawMathText(ctx, pair[1].sym + ' ' + fmtNum(pair[0]), x, ly - 26); }
    });
    ctx.font = canvasFont(11.5, true);
    ctx.fillStyle = STROKE_HEX.lhs;
    ctx.textAlign = 'center';
    ctx.fillText(gap > 0 ? 'gap ' + fmtNum(gap) + ' Hz' : 'no gap', fx(mid), ly - 10);

    // One second of the two tones added together: the loudness swells once per hertz of gap
    var top = 110, bottom = h - 26;
    var cy = (top + bottom) / 2, amp = (bottom - top) / 2 - 2;
    function env1(t) { return gap === 0 ? 1 : Math.abs(Math.sin(Math.PI * gap * t)); }
    ctx.beginPath();
    var N = Math.max(120, Math.round(pw));
    for (var i = 0; i <= N; i++) { var e1 = env1(i / N) * amp; if (i) ctx.lineTo(padL + (i / N) * pw, cy - e1); else ctx.moveTo(padL, cy - e1); }
    for (i = N; i >= 0; i--) ctx.lineTo(padL + (i / N) * pw, cy + env1(i / N) * amp);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fill();
    ctx.strokeStyle = STROKE_HEX.lhs;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // the tone itself, drawn far slower than it really is so the eye can follow it
    ctx.beginPath();
    for (i = 0; i <= N * 2; i++) {
      var tt = i / (N * 2);
      var yy = cy - Math.sin(tt * Math.PI * 2 * 46) * env1(tt) * amp * 0.94;
      if (i) ctx.lineTo(padL + tt * pw, yy); else ctx.moveTo(padL, yy);
    }
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.font = canvasFont(10.5, true);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    if (gap > 0 && gap <= 12) for (var k = 0; k < gap; k++) ctx.fillText(String(k + 1), padL + ((k + 0.5) / gap) * pw, top - 2 + 9);
    ctx.font = canvasFont(11);
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'left';
    ctx.fillText('0 s', padL, h - 8);
    ctx.textAlign = 'right';
    ctx.fillText('1 s', padL + pw, h - 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(gap === 0 ? 'Same tone: steady, no beat' : fmtNum(gap) + (gap === 1 ? ' swell' : ' swells') + ' of loudness in one second', padL + pw / 2, h - 8);
  },
  caption: function () {
    return 'Top: the two tones on a frequency line; the shaded gap is the answer whichever tone is higher. Bottom: the two tones added together for one second. The fine wiggle is slowed down so you can see it.';
  }
});

/* ------------------------------------------------------------------------
   Controller per Formula Container
   ------------------------------------------------------------------------ */

export { SCENES, registerScene };
