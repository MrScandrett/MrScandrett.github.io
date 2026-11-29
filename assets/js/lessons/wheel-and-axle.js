/* Wheel & Axle lesson (lessons/physics/mechanics/wheel-and-axle.html).
 *
 * The prediction check, and the two labs' state, readouts and flat 2D diagrams. The 3D views
 * (wheel-axle-yard.mjs) draw the same state through window.WheelAxle; when WebGL is missing the
 * 2D canvases below are what students see, so both views always agree on every number.
 *
 *   WheelAxle.ma     { R, r, F, load, MA, onChange(fn) }   radii in cm, forces in N
 *   WheelAxle.winch  { R, r, W, angle, rope, maxRope, turn(dRad), reset(), onChange(fn) }
 *                    rope = cm of rope wound onto the drum (0 … maxRope = the well's depth)
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function emitter() {
    var fns = [];
    return { on: function (fn) { fns.push(fn); }, fire: function () { for (var i = 0; i < fns.length; i++) fns[i](); } };
  }

  $('checkPrediction').addEventListener('click', function () {
    var chosen = document.querySelector('input[name="prediction"]:checked');
    var feedback = $('predictionFeedback');
    if (!chosen) { feedback.textContent = 'Choose a prediction first, then test it.'; return; }
    feedback.textContent = chosen.value === 'large-wheel'
      ? 'Good prediction. A larger wheel increases R ÷ r, so the same hand force produces more axle force. Verify it in the lab.'
      : 'Test that idea in the lab. To reduce hand force, the ratio R ÷ r must increase—which change does that?';
  });

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ═══════════ Lab 1: Mechanical Advantage ═══════════ */
  var rWSl = $('rWheelSlider'), rASl = $('rAxleSlider'), effSl = $('effortSlider');
  var maEvents = emitter();
  var ma = {
    get R() { return +rWSl.value; },
    get r() { return +rASl.value; },
    get F() { return +effSl.value; },
    get MA() { return this.R / this.r; },
    get load() { return this.F * this.R / this.r; },
    onChange: maEvents.on
  };

  function maReadout() {
    var R = ma.R, r = ma.r;
    $('rWheelLabel').textContent = R + '';
    $('rAxleLabel').textContent = r + '';
    $('effortLabel').textContent = ma.F + ' N';
    $('maVal').textContent = ma.MA.toFixed(2) + '×';
    $('loadVal').textContent = ma.load.toFixed(1) + ' N';
    $('rimTravelVal').textContent = (2 * Math.PI * R).toFixed(0) + ' cm';
    $('axleTravelVal').textContent = (2 * Math.PI * r).toFixed(0) + ' cm';
    maEvents.fire();
  }
  function clampAxle() { if (+rASl.value >= +rWSl.value - 12) rASl.value = +rWSl.value - 12; maReadout(); }
  rWSl.addEventListener('input', clampAxle);
  rASl.addEventListener('input', clampAxle);
  effSl.addEventListener('input', maReadout);
  maReadout();

  (function () {
    var cv = $('maCanvas'), ctx = cv.getContext('2d'), angle = 0;
    function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 320; }
    resize();
    window.addEventListener('resize', resize);

    function arrowHead(x, y, rot, color) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, 4); ctx.lineTo(-10, -4); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.restore();
    }
    function draw() {
      var W = cv.width, H = cv.height, R = ma.R, r = ma.r, F = ma.F;
      var cx = W / 2, cy = H / 2 + 8, i, a;
      ctx.clearRect(0, 0, W, H);
      var grd = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, R * 1.1);
      grd.addColorStop(0, 'rgba(45,212,191,0.06)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(cx, cy, R * 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245,158,11,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
      for (i = 0; i < 8; i++) {
        a = angle + i * Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a));
        ctx.strokeStyle = 'rgba(245,158,11,0.28)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(45,212,191,0.12)'; ctx.strokeStyle = 'rgba(45,212,191,0.82)'; ctx.lineWidth = 2.5; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
      // effort: tangential at the top of the rim; load: down from the left of the axle
      var aLen = Math.min(F * 0.85, 65), load = ma.load, lLen = Math.min(load * 0.45, 72);
      ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx + aLen, cy - R);
      ctx.strokeStyle = 'rgba(245,158,11,0.95)'; ctx.lineWidth = 2.5; ctx.stroke();
      arrowHead(cx + aLen, cy - R, 0, 'rgba(245,158,11,0.95)');
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx - r, cy + lLen);
      ctx.strokeStyle = 'rgba(45,212,191,0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
      arrowHead(cx - r, cy + lLen, Math.PI / 2, 'rgba(45,212,191,0.9)');
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(245,158,11,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - R); ctx.stroke();
      ctx.strokeStyle = 'rgba(45,212,191,0.6)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '600 10px Inter,sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(245,158,11,0.82)'; ctx.fillText('R = ' + R + ' cm', cx - 32, cy - R * 0.5);
      ctx.fillStyle = 'rgba(45,212,191,0.82)'; ctx.fillText('r = ' + r + ' cm', cx + r + 26, cy + 4);
      ctx.font = '700 10px Inter,sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(245,158,11,0.85)'; ctx.fillText(F + ' N effort', cx + aLen + 6, cy - R + 4);
      ctx.fillStyle = 'rgba(45,212,191,0.85)'; ctx.textAlign = 'right';
      ctx.fillText(load.toFixed(1) + ' N load', cx - r - 8, cy + lLen * 0.6);
      ctx.font = '800 15px "JetBrains Mono",monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('MA = ' + ma.MA.toFixed(2) + '×', cx, H - 10);
      if (!still.matches) angle += 0.011;
    }
    SimKit.loop(draw, { el: SimKit.stage('#maCanvas') });
    window.addEventListener('beforeprint', function () { resize(); draw(); });
  })();

  /* ═══════════ Lab 2: Well winch ═══════════ */
  var wWSl = $('wWheelSlider'), wASl = $('wAxleSlider'), wWtSl = $('wWeightSlider');
  var winchEvents = emitter();
  var winch = {
    angle: -Math.PI / 2,   // crank handle angle; the 2D view starts it pointing up
    rope: 0,               // cm wound onto the drum
    maxRope: 300,          // the well is 3 m deep from the bucket's lowest point to the top
    get R() { return +wWSl.value; },
    get r() { return +wASl.value; },
    get W() { return +wWtSl.value; },
    get MA() { return this.R / this.r; },
    get crankForce() { return this.W * this.r / this.R; },
    turn: function (d) {
      // the handle can't turn past the bucket touching the drum, or unwind below the water
      var rope = Math.max(0, Math.min(this.rope + d * this.r, this.maxRope));
      if (rope === this.rope && d !== 0 && (rope === 0 || rope === this.maxRope)) return;
      this.angle += (rope - this.rope) / this.r;
      this.rope = rope;
      winchReadout();
    },
    reset: function () { this.rope = 0; this.angle = -Math.PI / 2; winchReadout(); },
    onChange: winchEvents.on
  };
  function winchReadout() {
    $('wWheelLabel').textContent = winch.R + '';
    $('wAxleLabel').textContent = winch.r + '';
    $('wWeightLabel').textContent = winch.W + ' N';
    $('wMaVal').textContent = winch.MA.toFixed(2) + '×';
    $('wCrankVal').textContent = winch.crankForce.toFixed(1) + ' N';
    $('wHeightVal').textContent = (winch.rope / 100).toFixed(2) + ' m';
    $('wRopeVal').textContent = winch.rope.toFixed(0) + ' cm';
    var goal = $('winchGoal');
    if (goal) {
      var met = winch.W >= 60 && winch.crankForce <= 10 + 1e-9;
      var top = winch.rope >= winch.maxRope - 0.5;
      goal.dataset.state = met ? (top ? 'done' : 'ready') : 'off';
      goal.textContent = met
        ? (top ? '✓ Challenge met: ' + winch.W + ' N lifted 3 m with ' + winch.crankForce.toFixed(1) + ' N on the handle.' : 'Design works on paper (' + winch.crankForce.toFixed(1) + ' N ≤ 10 N). Now crank the bucket all the way up.')
        : 'Challenge: set the bucket to 60 N and get the crank force to 10 N or less.';
    }
    winchEvents.fire();
  }
  function clampWinchRadii() { if (+wASl.value >= +wWSl.value - 4) wASl.value = Math.max(6, +wWSl.value - 4); winchReadout(); }
  wWSl.addEventListener('input', clampWinchRadii);
  wASl.addEventListener('input', clampWinchRadii);
  wWtSl.addEventListener('input', winchReadout);
  $('winchReset').addEventListener('click', function () { winch.reset(); });
  winchReadout();

  (function () {
    var cv = $('winchCanvas'), ctx = cv.getContext('2d'), dragging = false, prev = 0;
    function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 360; }
    resize(); window.addEventListener('resize', resize);
    function centre() { return { x: cv.width * 0.35, y: cv.height * 0.32 }; }
    function at(e) {
      var rect = cv.getBoundingClientRect(), src = e.touches ? e.touches[0] : e;
      return { x: src.clientX - rect.left, y: src.clientY - rect.top };
    }
    function pointerAngle(e) { var p = at(e), c = centre(); return Math.atan2(p.y - c.y, p.x - c.x); }
    function down(e) {
      var p = at(e), c = centre(), R = winch.R;
      if (Math.hypot(p.x - (c.x + R * Math.cos(winch.angle)), p.y - (c.y + R * Math.sin(winch.angle))) < 22) {
        dragging = true; prev = pointerAngle(e); e.preventDefault();
      }
    }
    function move(e) {
      if (!dragging) return;
      e.preventDefault();
      var a = pointerAngle(e), d = a - prev;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      prev = a; winch.turn(d);
    }
    function up() { dragging = false; }
    cv.addEventListener('mousedown', down, { passive: false });
    cv.addEventListener('touchstart', down, { passive: false });
    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mouseup', up);
    window.addEventListener('touchend', up);
    cv.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); winch.turn(e.key === 'ArrowRight' ? 0.18 : -0.18);
    });

    function draw() {
      var W = cv.width, H = cv.height, R = winch.R, r = winch.r, Wt = winch.W, i, a;
      var MA = winch.MA.toFixed(2), crankForce = winch.crankForce.toFixed(1);
      var maxRise = H * 0.52, rise = (winch.rope / winch.maxRope) * maxRise;
      ctx.clearRect(0, 0, W, H);
      var c = centre(), wellCX = W * 0.65, wellTop = H * 0.22, wellW = 82, wellDepth = H * 0.68;
      ctx.fillStyle = 'rgba(90,65,35,0.35)'; ctx.fillRect(wellCX - wellW / 2, wellTop, wellW, wellDepth);
      ctx.strokeStyle = 'rgba(160,120,60,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(wellCX - wellW / 2, wellTop, wellW, wellDepth);
      var waterY = wellTop + wellDepth * 0.72;
      ctx.fillStyle = 'rgba(56,189,248,0.18)'; ctx.fillRect(wellCX - wellW / 2 + 2, waterY, wellW - 4, wellDepth * 0.27);
      ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(wellCX - wellW / 2 + 2, waterY); ctx.lineTo(wellCX + wellW / 2 - 2, waterY); ctx.stroke();
      var drumX = wellCX - r, drumY = wellTop - r - 2;
      ctx.beginPath(); ctx.arc(drumX, drumY, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(45,212,191,0.14)'; ctx.strokeStyle = 'rgba(45,212,191,0.75)'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
      for (i = 0; i < 4; i++) {
        a = winch.angle + i * Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(drumX, drumY); ctx.lineTo(drumX + r * Math.cos(a), drumY + r * Math.sin(a));
        ctx.strokeStyle = 'rgba(45,212,191,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      var bucketTopY = (drumY + r) + (maxRise - rise);
      ctx.beginPath(); ctx.moveTo(wellCX, drumY); ctx.lineTo(wellCX, bucketTopY);
      ctx.strokeStyle = 'rgba(200,165,90,0.85)'; ctx.lineWidth = 2; ctx.stroke();
      var bW = 28, bH = 22;
      ctx.fillStyle = 'rgba(90,60,25,0.7)'; ctx.strokeStyle = 'rgba(180,130,55,0.85)'; ctx.lineWidth = 1.5;
      ctx.fillRect(wellCX - bW / 2, bucketTopY, bW, bH); ctx.strokeRect(wellCX - bW / 2, bucketTopY, bW, bH);
      if (rise > maxRise * 0.65) { ctx.fillStyle = 'rgba(56,189,248,0.5)'; ctx.fillRect(wellCX - bW / 2 + 2, bucketTopY + bH * 0.45, bW - 4, bH * 0.48); }
      ctx.font = 'bold 9px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(220,210,248,0.7)';
      ctx.fillText(Wt + ' N', wellCX, bucketTopY + bH + 12);
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(drumX, drumY);
      ctx.strokeStyle = 'rgba(200,165,90,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(245,158,11,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
      for (i = 0; i < 4; i++) {
        a = winch.angle + i * Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(c.x + r * Math.cos(a), c.y + r * Math.sin(a)); ctx.lineTo(c.x + R * Math.cos(a), c.y + R * Math.sin(a));
        ctx.strokeStyle = 'rgba(245,158,11,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(45,212,191,0.12)'; ctx.strokeStyle = 'rgba(45,212,191,0.7)'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x, c.y, 3.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
      var hx = c.x + R * Math.cos(winch.angle), hy = c.y + R * Math.sin(winch.angle);
      ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2);
      ctx.fillStyle = dragging ? '#f59e0b' : 'rgba(245,158,11,0.55)'; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.8; ctx.fill(); ctx.stroke();
      if (!dragging && winch.rope < 3) {
        ctx.font = 'bold 12px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(245,158,11,0.65)';
        ctx.fillText('Grab the handle — drag to crank!', c.x, c.y + R + 22);
      }
      ctx.font = '600 10px Inter,sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(245,158,11,0.78)'; ctx.fillText('R = ' + R, c.x, c.y - R - 10);
      ctx.fillStyle = 'rgba(45,212,191,0.78)'; ctx.fillText('r = ' + r, c.x + r + 18, c.y - 4);
      ctx.fillStyle = 'rgba(200,195,240,0.55)';
      ctx.fillText('MA = ' + MA + '  →  push ' + crankForce + ' N to lift ' + Wt + ' N', W / 2, H - 8);
    }
    SimKit.loop(draw, { el: SimKit.stage('#winchCanvas') });
    window.addEventListener('beforeprint', function () { resize(); draw(); });
  })();

  window.WheelAxle = { ma: ma, winch: winch };
})();
