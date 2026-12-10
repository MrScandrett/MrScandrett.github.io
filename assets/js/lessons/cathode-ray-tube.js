/* Interactive labs, Thomson e/m bench, scope/raster sim, and quiz for cathode-ray-tube.html */
(function () {
  'use strict';

  var CRT = window.CRTModel;
  var SimKit = window.SimKit;
  if (!CRT || !SimKit) return;

  function $(id) {
    return document.getElementById(id);
  }

  function formatSci(val, decimals) {
    if (!Number.isFinite(val)) return '∞';
    if (val === 0) return '0.00';
    var exp = Math.floor(Math.log10(Math.abs(val)));
    var mant = val / Math.pow(10, exp);
    return mant.toFixed(decimals != null ? decimals : 2) + ' × 10^' + exp;
  }

  var SUP_DIGITS = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function toSup(num) {
    return String(num).split('').map(function (c) { return SUP_DIGITS[c] || c; }).join('');
  }
  function formatSciPretty(val, decimals) {
    if (!Number.isFinite(val)) return '∞';
    if (Math.abs(val) < 1e-30) return '0.00';
    var exp = Math.floor(Math.log10(Math.abs(val)));
    var mant = val / Math.pow(10, exp);
    return mant.toFixed(decimals != null ? decimals : 2) + ' × 10' + toSup(exp);
  }

  /* ── 1. Sticky Jump Nav Progress & Active Section ── */
  function initJumpNav() {
    var nav = document.querySelector('.crt-jump');
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var sections = links.map(function (a) {
      return document.querySelector(a.getAttribute('href'));
    }).filter(Boolean);

    function update() {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var progress = docH > 0 ? Math.max(0, Math.min(1, window.scrollY / docH)) : 0;
      nav.style.setProperty('--crt-progress', progress.toFixed(3));

      var activeIdx = 0;
      var threshold = window.scrollY + 140;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= threshold) activeIdx = i;
      }
      links.forEach(function (link, idx) {
        link.classList.toggle('is-active', idx === activeIdx);
      });
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ── 2. Five-Stage Anatomy Explorer ── */
  function initAnatomyTabs() {
    var STAGES = {
      cathode: {
        kicker: 'Stage 1 · Thermionic Emission',
        title: 'Heated Cathode Boils Off Electrons',
        body: 'A low-voltage tungsten filament heats a coated metal cathode above 1,000 K. Thermal energy lets conduction electrons overcome the metal surface barrier and escape into the vacuum as a cloud of free negative charges.'
      },
      grid: {
        kicker: 'Stage 2 · Beam Intensity & Focusing',
        title: 'Wehnelt Cylinder & Focusing Anodes',
        body: 'A negatively biased control cylinder squeezes the electron cloud through a tiny aperture—controlling beam brightness—while shaped electrostatic lens electrodes converge diverging electrons into a razor-sharp beam.'
      },
      anode: {
        kicker: 'Stage 3 · Electrostatic Acceleration',
        title: 'High-Voltage Anode Launches the Beam',
        body: 'A positive accelerating anode (typically 1 kV to 25 kV) pulls electrons forward. All electrical potential energy eV converts to kinetic energy ½mv², launching electrons at 6% to 30% of light speed.'
      },
      deflect: {
        kicker: 'Stage 4 · Electric or Magnetic Steering',
        title: 'Deflection Plates & Magnetic Coils',
        body: 'Perpendicular electric plates steer the beam quickly (used in oscilloscopes), while external magnetic yoke coils bend the beam through wider angles without needing giant internal plates (used in televisions).'
      },
      screen: {
        kicker: 'Stage 5 · Cathodoluminescence',
        title: 'Phosphor Screen & Vacuum Envelope',
        body: 'Electrons strike a thin phosphor coating inside the evacuated glass faceplate, exciting electrons in zinc-sulfide crystals that emit visible photons as they relax—leaving a brief glowing afterglow.'
      }
    };

    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
    var kicker = $('crt-stage-kicker');
    var title = $('crt-stage-title');
    var body = $('crt-stage-body');
    if (!tabs.length || !kicker || !title || !body) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-stage');
        var data = STAGES[key];
        if (!data) return;
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.classList.toggle('is-active', on);
        });
        kicker.textContent = data.kicker;
        title.textContent = data.title;
        body.textContent = data.body;
      });
    });
  }

  /* ── 3. Lab 1: Interactive CRT Beam Simulator ── */
  function initBeamSimulator() {
    var sideCanvas = $('crt-side-canvas');
    var frontCanvas = $('crt-front-canvas');
    if (!sideCanvas || !frontCanvas) return;

    var sideWrap = SimKit.canvas2d(sideCanvas, { height: 310 });
    var frontWrap = SimKit.canvas2d(frontCanvas, { height: 310 });

    var state = {
      Va_kV: 5.0,
      Vdef: 0,
      B_mT: 0,
      focus: 88,
      showForces: true,
      showFields: true,
      showLabels: true,
      slowMo: false,
      paused: false
    };

    var vaInput = $('crt-va');
    var vdefInput = $('crt-vdef');
    var bInput = $('crt-b');
    var focusInput = $('crt-focus');

    var vaOut = $('crt-va-out');
    var vdefOut = $('crt-vdef-out');
    var bOut = $('crt-b-out');
    var focusOut = $('crt-focus-out');

    var presetBtns = Array.prototype.slice.call(document.querySelectorAll('#crt-tube-presets [data-preset]'));
    var particles = [];
    var spotTrail = [];
    var simTime = 0;

    function syncInputs() {
      vaInput.value = String(state.Va_kV);
      vdefInput.value = String(state.Vdef);
      bInput.value = String(state.B_mT);
      focusInput.value = String(state.focus);
      vaOut.textContent = state.Va_kV.toFixed(1) + ' kV';
      vdefOut.textContent = (state.Vdef > 0 ? '+' : '') + state.Vdef + ' V';
      bOut.textContent = (state.B_mT > 0 ? '+' : '') + state.B_mT.toFixed(2) + ' mT';
      focusOut.textContent = state.focus + '%';
    }

    function clearActivePresets() {
      presetBtns.forEach(function (btn) { btn.setAttribute('aria-pressed', 'false'); });
    }

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-preset');
        clearActivePresets();
        btn.setAttribute('aria-pressed', 'true');
        if (name === 'neutral') {
          state.Va_kV = 5.0; state.Vdef = 0; state.B_mT = 0;
        } else if (name === 'electric-up') {
          state.Va_kV = 5.0; state.Vdef = 160; state.B_mT = 0;
        } else if (name === 'magnetic-down') {
          state.Va_kV = 5.0; state.Vdef = 0; state.B_mT = 0.35;
        } else if (name === 'stiff-beam') {
          state.Va_kV = 20.0; state.Vdef = 160; state.B_mT = 0;
        } else if (name === 'plate-hit') {
          state.Va_kV = 1.0; state.Vdef = 230; state.B_mT = 0;
        } else if (name === 'balanced') {
          state.Va_kV = 5.0;
          state.Vdef = 150;
          var vRel = CRT.electronSpeed(5000).vRel;
          var E = 150 / CRT.DEFAULT_GEOM.d;
          state.B_mT = Number(((E / vRel) * 1000).toFixed(2));
        }
        syncInputs();
      });
    });

    vaInput.addEventListener('input', function () {
      state.Va_kV = parseFloat(vaInput.value);
      clearActivePresets();
      syncInputs();
    });
    vdefInput.addEventListener('input', function () {
      state.Vdef = parseInt(vdefInput.value, 10);
      clearActivePresets();
      syncInputs();
    });
    bInput.addEventListener('input', function () {
      state.B_mT = parseFloat(bInput.value);
      clearActivePresets();
      syncInputs();
    });
    focusInput.addEventListener('input', function () {
      state.focus = parseInt(focusInput.value, 10);
      syncInputs();
    });

    function bindToggle(id, prop) {
      var btn = $(id);
      if (!btn) return;
      btn.addEventListener('click', function () {
        state[prop] = !state[prop];
        btn.setAttribute('aria-pressed', state[prop] ? 'true' : 'false');
      });
    }
    bindToggle('crt-tog-forces', 'showForces');
    bindToggle('crt-tog-fields', 'showFields');
    bindToggle('crt-tog-labels', 'showLabels');
    bindToggle('crt-tog-slow', 'slowMo');
    bindToggle('crt-tog-pause', 'paused');

    function updateReadouts(res) {
      $('crt-m-speed').textContent = formatSciPretty(res.v0, 2) + ' m/s';
      $('crt-m-beta').textContent = (res.speed.beta * 100).toFixed(1) + '% speed of light' + (res.speed.isRelativistic ? ' (rel.)' : '');
      $('crt-m-ke').textContent = res.speed.keKeV.toFixed(1) + ' keV';
      $('crt-m-gamma').textContent = 'γ = ' + res.speed.gamma.toFixed(3);
      $('crt-m-fe').textContent = (res.Fe >= 0 ? '+' : '') + formatSciPretty(res.Fe, 2) + ' N';
      $('crt-m-efield').textContent = 'E = ' + Math.round(res.E).toLocaleString() + ' V/m';
      $('crt-m-fb').textContent = (res.Fb >= 0 ? '+' : '') + formatSciPretty(res.Fb, 2) + ' N';
      $('crt-m-rc').textContent = Number.isFinite(res.cyclotronRadius) ? 'R_c = ' + (res.cyclotronRadius * 100).toFixed(1) + ' cm' : 'R_c = ∞';

      var yMm = res.yScreen * 1000;
      if (res.hitType === 'screen') {
        $('crt-m-y').textContent = (yMm >= 0 ? '+' : '') + yMm.toFixed(1) + ' mm';
        $('crt-m-hit').textContent = Math.abs(yMm) < 0.8 ? 'Centered on phosphor' : (yMm > 0 ? 'Deflected upward' : 'Deflected downward');
      } else if (res.hitType === 'top-plate' || res.hitType === 'bottom-plate') {
        $('crt-m-y').textContent = 'Clipped';
        $('crt-m-hit').textContent = res.hitType === 'top-plate' ? 'Hit top plate' : 'Hit bottom plate';
      } else {
        $('crt-m-y').textContent = 'Off screen';
        $('crt-m-hit').textContent = res.hitType === 'top-wall' ? 'Hit upper glass wall' : 'Hit lower glass wall';
      }

      var insightEl = $('crt-tube-insight');
      if (res.hitType === 'top-plate' || res.hitType === 'bottom-plate') {
        insightEl.innerHTML = '<strong>Plate collision!</strong> At ' + state.Va_kV.toFixed(1) + ' kV, electrons move slowly enough that the strong sideways force bends them straight into the ' + (res.hitType === 'top-plate' ? 'upper' : 'lower') + ' plate before escaping. Raise Vₐ or lower deflection to clear the plates.';
      } else if (res.balanced) {
        insightEl.innerHTML = '<strong>Forces balanced (eE ≈ evB)!</strong> The upward electric push and downward magnetic push cancel out, so only electrons at v = E/B ≈ ' + formatSciPretty(Math.abs(res.velocitySelectorSpeed), 2) + ' m/s reach the center.';
      } else if (Math.abs(state.Vdef) === 0 && Math.abs(state.B_mT) === 0) {
        insightEl.innerHTML = '<strong>Straight beam:</strong> With zero transverse E or B field, electrons coast straight from the anode aperture to the center of the phosphor screen at ' + (res.speed.beta * 100).toFixed(1) + '% of light speed.';
      } else if (state.Va_kV >= 15) {
        insightEl.innerHTML = '<strong>High-voltage beam stiffness:</strong> At ' + state.Va_kV.toFixed(1) + ' kV (γ = ' + res.speed.gamma.toFixed(3) + '), electrons race past the plates so quickly that the same steering field produces much smaller deflection.';
      } else {
        insightEl.innerHTML = '<strong>Curved trajectory:</strong> Electrons follow a parabola inside the electric plates (or a circular arc in B), then coast in a straight tangent line through the drift tube to hit ' + (yMm >= 0 ? '+' : '') + yMm.toFixed(1) + ' mm.';
      }
    }

    function drawArrow(ctx, x1, y1, x2, y2, color, label) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var len = Math.hypot(dx, dy);
      if (len < 6) return;
      var ux = dx / len;
      var uy = dy / len;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - ux * 8 - uy * 4.5, y2 - uy * 8 + ux * 4.5);
      ctx.lineTo(x2 - ux * 8 + uy * 4.5, y2 - uy * 8 - ux * 4.5);
      ctx.closePath();
      ctx.fill();
      if (label) {
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label, x2 + 5, y2 + 4);
      }
      ctx.restore();
    }

    function drawSideView(res, dt) {
      var ctx = sideWrap.ctx;
      var W = sideWrap.width;
      var H = sideWrap.height;
      var cy = H * 0.5;

      ctx.fillStyle = '#07101c';
      ctx.fillRect(0, 0, W, H);

      // Subtle background grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (var gx = 32; gx < W; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      for (var gy = 32; gy < H; gy += 32) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }

      var geom = res.geom;
      var gunStartX = W * 0.06;
      var cathodeX = W * 0.10;
      var gridX = W * 0.165;
      var anodeX = W * 0.235;
      var defL = W * 0.30;
      var screenX = W * 0.90;

      var pxPerMX = (screenX - defL) / (geom.L + geom.D);
      var defR = defL + geom.L * pxPerMX;
      var pxPerMY = (H * 0.34) / geom.screenRadius;
      var halfGapPx = (geom.d / 2) * pxPerMY;
      var screenHalfPx = geom.screenRadius * pxPerMY;
      var neckHalfPx = halfGapPx + 14;

      function mapX(mx) { return defL + mx * pxPerMX; }
      function mapY(my) { return cy - my * pxPerMY; } // +y is UP

      // Glass tube envelope
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(gunStartX, cy - neckHalfPx);
      ctx.lineTo(defR, cy - neckHalfPx);
      ctx.lineTo(screenX + 4, cy - screenHalfPx - 6);
      ctx.quadraticCurveTo(screenX + 16, cy, screenX + 4, cy + screenHalfPx + 6);
      ctx.lineTo(defR, cy + neckHalfPx);
      ctx.lineTo(gunStartX, cy + neckHalfPx);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.055)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      // Optical axis dashed line
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(cathodeX, cy);
      ctx.lineTo(screenX, cy);
      ctx.stroke();
      ctx.restore();

      // Heater & Cathode
      var heatGrad = ctx.createRadialGradient(cathodeX, cy, 2, cathodeX, cy, 22);
      heatGrad.addColorStop(0, 'rgba(251, 146, 60, 0.95)');
      heatGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.35)');
      heatGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = heatGrad;
      ctx.beginPath(); ctx.arc(cathodeX, cy, 22, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#f97316';
      ctx.fillRect(cathodeX - 6, cy - 10, 8, 20);
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cathodeX - 6, cy - 10, 8, 20);

      // Wehnelt control grid (focus cylinder)
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gridX, cy - 22); ctx.lineTo(gridX, cy - 5);
      ctx.moveTo(gridX, cy + 5); ctx.lineTo(gridX, cy + 22);
      ctx.stroke();

      // Accelerating anode aperture
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(anodeX, cy - 26); ctx.lineTo(anodeX, cy - 6);
      ctx.moveTo(anodeX, cy + 6); ctx.lineTo(anodeX, cy + 26);
      ctx.stroke();

      // Magnetic field zone indicator around plates
      if (Math.abs(state.B_mT) > 0.01) {
        ctx.save();
        ctx.fillStyle = 'rgba(167, 139, 250, 0.11)';
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
        ctx.setLineDash([4, 3]);
        ctx.fillRect(defL - 4, cy - halfGapPx - 14, (defR - defL) + 8, (halfGapPx + 14) * 2);
        ctx.strokeRect(defL - 4, cy - halfGapPx - 14, (defR - defL) + 8, (halfGapPx + 14) * 2);
        ctx.setLineDash([]);
        if (state.showFields) {
          ctx.fillStyle = 'rgba(196, 181, 253, 0.72)';
          ctx.strokeStyle = 'rgba(196, 181, 253, 0.68)';
          ctx.lineWidth = 1.3;
          var cols = 3;
          for (var c = 0; c < cols; c++) {
            var bx = defL + ((c + 0.5) / cols) * (defR - defL);
            for (var r = -1; r <= 1; r += 2) {
              var by = cy + r * (halfGapPx * 0.52);
              ctx.beginPath();
              ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
              ctx.stroke();
              if (state.B_mT > 0) {
                // Into page: X
                ctx.beginPath();
                ctx.moveTo(bx - 3, by - 3); ctx.lineTo(bx + 3, by + 3);
                ctx.moveTo(bx + 3, by - 3); ctx.lineTo(bx - 3, by + 3);
                ctx.stroke();
              } else {
                // Out of page: dot
                ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
        }
        ctx.restore();
      }

      // Electric deflection plates
      var topColor = state.Vdef > 0 ? '#ef4444' : state.Vdef < 0 ? '#38bdf8' : '#64748b';
      var botColor = state.Vdef < 0 ? '#ef4444' : state.Vdef > 0 ? '#38bdf8' : '#64748b';
      ctx.fillStyle = topColor;
      ctx.fillRect(defL, cy - halfGapPx - 8, defR - defL, 8);
      ctx.fillStyle = botColor;
      ctx.fillRect(defL, cy + halfGapPx, defR - defL, 8);

      // Electric field lines between plates
      if (state.showFields && Math.abs(state.Vdef) >= 5) {
        ctx.save();
        var eColor = 'rgba(251, 191, 36, 0.45)';
        ctx.strokeStyle = eColor;
        ctx.fillStyle = eColor;
        ctx.lineWidth = 1.2;
        for (var k = 0; k < 4; k++) {
          var fx = defL + ((k + 0.5) / 4) * (defR - defL);
          var yTop = cy - halfGapPx + 3;
          var yBot = cy + halfGapPx - 3;
          var startY = state.Vdef > 0 ? yTop : yBot;
          var endY = state.Vdef > 0 ? yBot : yTop;
          ctx.beginPath();
          ctx.moveTo(fx, startY);
          ctx.lineTo(fx, endY);
          ctx.stroke();
          var dir = state.Vdef > 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(fx, endY);
          ctx.lineTo(fx - 3, endY - dir * 5);
          ctx.lineTo(fx + 3, endY - dir * 5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Plate polarity signs
      if (Math.abs(state.Vdef) >= 5) {
        ctx.font = '800 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = state.Vdef > 0 ? '#fca5a5' : '#7dd3fc';
        ctx.fillText(state.Vdef > 0 ? '+' : '−', (defL + defR) / 2, cy - halfGapPx - 12);
        ctx.fillStyle = state.Vdef < 0 ? '#fca5a5' : '#7dd3fc';
        ctx.fillText(state.Vdef < 0 ? '+' : '−', (defL + defR) / 2, cy + halfGapPx + 19);
      }

      // Phosphor screen arc on right
      ctx.save();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(screenX, cy - screenHalfPx);
      ctx.quadraticCurveTo(screenX + 10, cy, screenX, cy + screenHalfPx);
      ctx.stroke();
      ctx.restore();

      // Build full canvas polyline for beam: cathode -> anode -> defL -> RK4 points
      var beamPts = [
        { x: cathodeX + 4, y: cy },
        { x: anodeX, y: cy }
      ];
      for (var p = 0; p < res.points.length; p++) {
        beamPts.push({
          x: mapX(res.points[p].x),
          y: mapY(res.points[p].y)
        });
      }

      // Glow intensity scales with Va & focus
      var vaNorm = Math.min(1, (state.Va_kV - 0.5) / 20);
      var blurPx = ((100 - state.focus) / 80) * 8 + 2;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(74, 222, 128, ' + (0.28 + 0.35 * vaNorm).toFixed(2) + ')';
      ctx.lineWidth = 4 + blurPx;
      ctx.beginPath();
      beamPts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.6 + (100 - state.focus) / 55;
      ctx.stroke();
      ctx.restore();

      // Animated electron beads along beam
      var speedFactor = (0.35 + 1.35 * (res.v0 / CRT.C_LIGHT)) * (state.slowMo ? 0.25 : 1);
      if (!state.paused) {
        simTime += dt * speedFactor;
        if (particles.length < 18 && Math.random() < 0.35) {
          particles.push({ s: 0 });
        }
        particles.forEach(function (pt) { pt.s += dt * speedFactor * 0.85; });
        particles = particles.filter(function (pt) { return pt.s <= 1; });
      }

      // Compute cumulative arc length to position beads smoothly
      var cumLen = [0];
      for (var i = 1; i < beamPts.length; i++) {
        cumLen.push(cumLen[i - 1] + Math.hypot(beamPts[i].x - beamPts[i - 1].x, beamPts[i].y - beamPts[i - 1].y));
      }
      var totalLen = cumLen[cumLen.length - 1] || 1;
      particles.forEach(function (bead) {
        var targetD = bead.s * totalLen;
        var seg = 0;
        while (seg < cumLen.length - 2 && cumLen[seg + 1] < targetD) seg++;
        var segLen = Math.max(0.001, cumLen[seg + 1] - cumLen[seg]);
        var t = (targetD - cumLen[seg]) / segLen;
        var bx = beamPts[seg].x + t * (beamPts[seg + 1].x - beamPts[seg].x);
        var by = beamPts[seg].y + t * (beamPts[seg + 1].y - beamPts[seg].y);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Terminal impact glow or collision spark
      var lastPt = beamPts[beamPts.length - 1];
      if (res.hitType === 'screen') {
        var spotR = 6 + (100 - state.focus) * 0.14;
        var sg = ctx.createRadialGradient(lastPt.x, lastPt.y, 1, lastPt.x, lastPt.y, spotR * 2);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.35, 'rgba(74, 222, 128, 0.85)');
        sg.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(lastPt.x, lastPt.y, spotR * 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Plate or wall collision spark
        var sparkR = 10 + 3 * Math.sin(simTime * 18);
        var spg = ctx.createRadialGradient(lastPt.x, lastPt.y, 1, lastPt.x, lastPt.y, sparkR);
        spg.addColorStop(0, '#fef08a');
        spg.addColorStop(0.45, 'rgba(248, 113, 113, 0.85)');
        spg.addColorStop(1, 'rgba(248, 113, 113, 0)');
        ctx.fillStyle = spg;
        ctx.beginPath();
        ctx.arc(lastPt.x, lastPt.y, sparkR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Force vectors at plate midpoint
      if (state.showForces && (Math.abs(res.Fe) > 1e-18 || Math.abs(res.Fb) > 1e-18)) {
        var midX = (defL + defR) / 2;
        var midY = mapY(res.yPlate * 0.35);
        var fScale = 36 / Math.max(Math.abs(res.Fe), Math.abs(res.Fb), 1e-16);
        if (Math.abs(res.Fe) > 1e-18) {
          var fePx = Math.max(-44, Math.min(44, -res.Fe * fScale));
          drawArrow(ctx, midX - 8, midY, midX - 8, midY + fePx, '#fbbf24', 'F_E');
        }
        if (Math.abs(res.Fb) > 1e-18) {
          var fbPx = Math.max(-44, Math.min(44, -res.Fb * fScale));
          drawArrow(ctx, midX + 8, midY, midX + 8, midY + fbPx, '#c084fc', 'F_B');
        }
      }

      // Component labels
      if (state.showLabels) {
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.fillText('Cathode', cathodeX, H - 14);
        ctx.fillText('Grid', gridX, H - 14);
        ctx.fillText('Anode', anodeX, H - 14);
        ctx.fillText('Deflection Plates', (defL + defR) / 2, H - 14);
        ctx.fillText('Phosphor Screen', screenX - 18, H - 14);
      }
    }

    function drawFrontScreen(res) {
      var ctx = frontWrap.ctx;
      var W = frontWrap.width;
      var H = frontWrap.height;
      var cx = W / 2;
      var cy = H / 2;
      var R = Math.min(W, H) * 0.4;

      ctx.fillStyle = '#07101c';
      ctx.fillRect(0, 0, W, H);

      // Outer CRT bezel ring
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx, cy, R + 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Phosphor face
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#05150d';
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // Graticule lines
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.16)';
      ctx.lineWidth = 1;
      var step = R / 4.5; // 10 mm steps (screenRadius = 45 mm)
      for (var n = -4; n <= 4; n++) {
        var offset = n * step;
        ctx.beginPath(); ctx.moveTo(cx - R, cy + offset); ctx.lineTo(cx + R, cy + offset); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + offset, cy - R); ctx.lineTo(cx + offset, cy + R); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.34)';
      ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();

      // Spot position
      if (res.hitType === 'screen') {
        var yPx = cy - (res.yScreen / res.geom.screenRadius) * R;
        if (!state.paused) {
          spotTrail.push({ x: cx, y: yPx });
          if (spotTrail.length > 22) spotTrail.shift();
        }
        for (var i = 0; i < spotTrail.length - 1; i++) {
          var a = (i / spotTrail.length) * 0.35;
          ctx.fillStyle = 'rgba(74, 222, 128, ' + a.toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(spotTrail[i].x, spotTrail[i].y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        var haloR = 7 + (100 - state.focus) * 0.22;
        var coreR = 2.4 + (100 - state.focus) * 0.08;
        var glow = ctx.createRadialGradient(cx, yPx, 1, cx, yPx, haloR * 1.8);
        glow.addColorStop(0, '#ffffff');
        glow.addColorStop(0.28, 'rgba(74, 222, 128, 0.92)');
        glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, yPx, haloR * 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, yPx, coreR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        spotTrail = [];
        ctx.fillStyle = 'rgba(248, 113, 113, 0.92)';
        ctx.font = '800 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BEAM CLIPPED', cx, cy - 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        ctx.fillText('Did not reach screen', cx, cy + 14);
      }
      ctx.restore();

      // Scale caption
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Grid: 10 mm / div · Ø 90 mm', cx, H - 10);
    }

    syncInputs();
    var lastSummaryKey = '';

    SimKit.loop(function (dt) {
      var res = CRT.traceBeam({
        Va: state.Va_kV * 1000,
        Vdef: state.Vdef,
        B_mT: state.B_mT,
        relativistic: true
      });
      drawSideView(res, dt);
      drawFrontScreen(res);

      var key = state.Va_kV + '|' + state.Vdef + '|' + state.B_mT;
      if (key !== lastSummaryKey) {
        lastSummaryKey = key;
        updateReadouts(res);
      }
    }, { el: sideCanvas, maxDt: 0.05 });
  }

  /* ── 4. Lab 2: J.J. Thomson 1897 e/m Virtual Bench ── */
  function initThomsonLab() {
    var canvas = $('crt-thomson-canvas');
    if (!canvas) return;
    var wrap = SimKit.canvas2d(canvas, { height: 290 });

    var Va = 3000;
    var Vdef = 120;
    var E = Vdef / CRT.DEFAULT_GEOM.d; // 6000 V/m

    var state = {
      particle: 'electron',
      B_mT: 0,
      step: 1, // 1 = tune B, 2 = velocity locked -> switch off B, 3 = measured
      lockedB_mT: 0,
      lockedV: 0,
      measuredY: 0,
      estimate: null
    };

    var tbInput = $('crt-tb');
    var tbOut = $('crt-tb-out');
    var lockBtn = $('crt-t-lock');
    var measureBtn = $('crt-t-measure');
    var resetBtn = $('crt-t-reset');
    var resultEl = $('crt-t-result');
    var beamReadout = $('crt-t-beam-readout');
    var balHint = $('crt-t-bal-hint');
    var particleBtns = Array.prototype.slice.call(document.querySelectorAll('[data-particle]'));

    function particleParams() {
      if (state.particle === 'proton') {
        return { mass: CRT.PROTON_MASS, charge: CRT.E_CHARGE, accepted: CRT.E_CHARGE / CRT.PROTON_MASS, label: 'Hydrogen Ion (H⁺)' };
      }
      return { mass: CRT.E_MASS, charge: -CRT.E_CHARGE, accepted: CRT.E_OVER_M, label: 'Electron' };
    }

    function configureSliderForParticle() {
      if (state.particle === 'proton') {
        tbInput.min = '0';
        tbInput.max = '12.0';
        tbInput.step = '0.02';
        balHint.textContent = 'H⁺ is heavy & slow — tune near ~7.9 mT';
      } else {
        tbInput.min = '0';
        tbInput.max = '1.0';
        tbInput.step = '0.005';
        balHint.textContent = 'Target: 0.0 ± 0.8 mm';
      }
    }

    function updateStepsUI() {
      $('crt-t-step1').className = 'crt-step-pill ' + (state.step === 1 ? 'is-active' : 'is-done');
      $('crt-t-step2').className = 'crt-step-pill ' + (state.step === 2 ? 'is-active' : (state.step > 2 ? 'is-done' : ''));
      $('crt-t-step3').className = 'crt-step-pill ' + (state.step === 3 ? 'is-active is-done' : '');
    }

    function currentTrace() {
      var p = particleParams();
      return CRT.traceBeam({
        Va: Va,
        Vdef: Vdef,
        B_mT: state.B_mT,
        mass: p.mass,
        charge: p.charge,
        relativistic: true
      });
    }

    function refreshControls() {
      tbOut.textContent = state.B_mT.toFixed(3) + ' mT';
      var res = currentTrace();
      var yMm = res.yScreen * 1000;
      beamReadout.textContent = 'Spot: ' + (yMm >= 0 ? '+' : '') + yMm.toFixed(1) + ' mm';

      var canLock = state.step === 1 && res.hitType === 'screen' && Math.abs(yMm) <= 0.8 && state.B_mT > 0.01;
      lockBtn.disabled = !canLock;
      measureBtn.disabled = state.step !== 2;
      tbInput.disabled = state.step !== 1;
      updateStepsUI();
    }

    particleBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.particle = btn.getAttribute('data-particle');
        particleBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        resetExperiment();
      });
    });

    tbInput.addEventListener('input', function () {
      state.B_mT = parseFloat(tbInput.value);
      refreshControls();
    });

    lockBtn.addEventListener('click', function () {
      state.lockedB_mT = state.B_mT;
      state.lockedV = E / (state.B_mT * 1e-3);
      state.step = 2;
      resultEl.innerHTML = '<strong>Step 1 complete!</strong> Balanced at B = ' + state.lockedB_mT.toFixed(3) + ' mT → particle speed <strong>v = E/B = ' + formatSciPretty(state.lockedV, 2) + ' m/s</strong>. Now click <em>Switch Off B &amp; Measure y_E</em>.';
      refreshControls();
    });

    measureBtn.addEventListener('click', function () {
      state.B_mT = 0;
      tbInput.value = '0';
      var res = currentTrace();
      state.measuredY = res.yScreen;
      var p = particleParams();
      state.estimate = CRT.thomsonEstimate({
        E: E,
        B: state.lockedB_mT * 1e-3,
        yE: state.measuredY,
        accepted: p.accepted
      });
      state.step = 3;

      var comparison = state.particle === 'electron'
        ? 'That is <strong>~1,836× larger</strong> than a hydrogen ion—proving cathode rays are subatomic particles far lighter than atoms!'
        : 'Compare this to the electron (~1.76 × 10¹¹ C/kg): the proton carries the same magnitude of charge, so it must be <strong>~1,836× more massive</strong>.';

      resultEl.innerHTML =
        '<strong>Step 3 · Measured ' + p.label + ' Charge-to-Mass Ratio</strong>' +
        '<span class="crt-thomson-big">e/m = ' + formatSciPretty(state.estimate.eOverM, 2) + ' C/kg</span>' +
        'With y_E = ' + (state.measuredY * 1000).toFixed(1) + ' mm and v = ' + formatSciPretty(state.estimate.v, 2) + ' m/s ' +
        '(accepted: ' + formatSciPretty(state.estimate.accepted, 2) + ' C/kg, error ' + state.estimate.percentError.toFixed(1) + '%).<br>' +
        comparison;
      refreshControls();
    });

    function resetExperiment() {
      state.B_mT = 0;
      state.step = 1;
      state.lockedB_mT = 0;
      state.lockedV = 0;
      state.estimate = null;
      configureSliderForParticle();
      tbInput.value = '0';
      var p = particleParams();
      resultEl.innerHTML = '<strong>Waiting for Step 1 (' + p.label + '):</strong> Plates are fixed at V_def = +120 V (E = 6,000 V/m). Tune B until the spot returns to 0.0 mm.';
      refreshControls();
    }

    resetBtn.addEventListener('click', resetExperiment);
    resetExperiment();

    SimKit.loop(function (dt) {
      var ctx = wrap.ctx;
      var W = wrap.width;
      var H = wrap.height;
      var cy = H * 0.5;
      var res = currentTrace();

      ctx.fillStyle = '#07101c';
      ctx.fillRect(0, 0, W, H);

      var cathodeX = W * 0.08;
      var anodeX = W * 0.21;
      var defL = W * 0.28;
      var screenX = W * 0.87;
      var pxPerMX = (screenX - defL) / (CRT.DEFAULT_GEOM.L + CRT.DEFAULT_GEOM.D);
      var defR = defL + CRT.DEFAULT_GEOM.L * pxPerMX;
      var scaleRadius = 0.024; // zoom vertical scale so ±24 mm fills screen height
      var pxPerMY = (H * 0.36) / scaleRadius;

      function mapX(mx) { return defL + mx * pxPerMX; }
      function mapY(my) { return cy - my * pxPerMY; }

      // Glass tube
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cathodeX - 12, cy - 42);
      ctx.lineTo(defR, cy - 42);
      ctx.lineTo(screenX + 4, cy - H * 0.39);
      ctx.lineTo(screenX + 4, cy + H * 0.39);
      ctx.lineTo(defR, cy + 42);
      ctx.lineTo(cathodeX - 12, cy + 42);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.fill();
      ctx.stroke();

      // Center axis
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.beginPath(); ctx.moveTo(cathodeX, cy); ctx.lineTo(screenX, cy); ctx.stroke();
      ctx.restore();

      // Cathode & anode
      ctx.fillStyle = state.particle === 'proton' ? '#38bdf8' : '#f97316';
      ctx.beginPath(); ctx.arc(cathodeX, cy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anodeX, cy - 22); ctx.lineTo(anodeX, cy - 5);
      ctx.moveTo(anodeX, cy + 5); ctx.lineTo(anodeX, cy + 22);
      ctx.stroke();

      // Helmholtz coils circle behind deflection zone
      var coilX = (defL + defR) / 2;
      var coilR = 54;
      ctx.save();
      ctx.strokeStyle = state.B_mT > 0.01 ? 'rgba(192, 132, 252, 0.78)' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(coilX, cy, coilR, 0, Math.PI * 2); ctx.stroke();
      if (state.B_mT > 0.01) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.1)';
        ctx.fill();
      }
      ctx.restore();

      // Fixed electric plates (+120 V)
      var halfGapPx = (CRT.DEFAULT_GEOM.d / 2) * pxPerMY;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(defL, cy - halfGapPx - 7, defR - defL, 7);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(defL, cy + halfGapPx, defR - defL, 7);

      // Millimeter ruler at screen
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(screenX, cy - H * 0.36);
      ctx.lineTo(screenX, cy + H * 0.36);
      ctx.stroke();

      ctx.font = '600 9.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      for (var mm = -20; mm <= 20; mm += 5) {
        var ty = mapY(mm / 1000);
        ctx.strokeStyle = mm === 0 ? '#4ade80' : 'rgba(148, 163, 184, 0.5)';
        ctx.lineWidth = mm === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(screenX - 4, ty);
        ctx.lineTo(screenX + (mm % 10 === 0 ? 9 : 5), ty);
        ctx.stroke();
        if (mm % 10 === 0) {
          ctx.fillText((mm > 0 ? '+' : '') + mm + ' mm', screenX + 12, ty + 3);
        }
      }

      // Beam path
      var beamColor = state.particle === 'proton' ? '#fbbf24' : '#4ade80';
      var glowColor = state.particle === 'proton' ? 'rgba(251, 191, 36, 0.35)' : 'rgba(74, 222, 128, 0.35)';
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cathodeX + 6, cy);
      ctx.lineTo(anodeX, cy);
      res.points.forEach(function (pt) {
        ctx.lineTo(mapX(pt.x), mapY(pt.y));
      });
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = beamColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();

      // Spot on scale
      var hitY = mapY(res.yScreen);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(screenX, hitY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Target balance ring at 0 mm
      var isBalanced = Math.abs(res.yScreen * 1000) <= 0.8;
      ctx.strokeStyle = isBalanced ? '#4ade80' : 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(screenX, cy, 7, 0, Math.PI * 2);
      ctx.stroke();

      // Labels
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('E = 6,000 V/m', coilX, cy - coilR - 10);
      ctx.fillText('Helmholtz Coil (B)', coilX, cy + coilR + 16);
      ctx.fillText(state.particle === 'proton' ? 'H⁺ Ion Source' : 'Electron Gun', (cathodeX + anodeX) / 2, H - 12);
    }, { el: canvas, maxDt: 0.05 });
  }

  /* ── 5. Lab 3: Oscilloscope, Lissajous & TV Raster ── */
  function initScopeLab() {
    var canvas = $('crt-scope-canvas');
    if (!canvas) return;
    var wrap = SimKit.canvas2d(canvas, { height: 320 });

    var PHOSPHORS = {
      p31: { core: '#ecfdf5', glow: '#22c55e', dim: 'rgba(34, 197, 94, 0.16)', bg: '#04140b' },
      p11: { core: '#f0f9ff', glow: '#38bdf8', dim: 'rgba(56, 189, 248, 0.16)', bg: '#05111e' },
      p1:  { core: '#fffbeb', glow: '#f59e0b', dim: 'rgba(245, 158, 11, 0.16)', bg: '#160f04' }
    };

    var state = {
      mode: 'scope',
      phosphor: 'p31',
      waveType: 'sine',
      freq: 2.0,
      amp: 75,
      sweep: 1.0,
      lisFx: 3,
      lisFy: 2,
      lisPhaseDeg: 90,
      rasterPattern: 'bars',
      rasterSpeed: 2,
      showMask: true
    };

    var modeTabs = Array.prototype.slice.call(document.querySelectorAll('[data-scope-mode]'));
    var phosphorBtns = Array.prototype.slice.call(document.querySelectorAll('[data-phosphor]'));
    var lisBtns = Array.prototype.slice.call(document.querySelectorAll('[data-lis]'));
    var scopeTag = $('crt-scope-tag');
    var scopeCaption = $('crt-scope-caption');

    var sweepPos = 0;
    var scopeTrail = [];
    var lisTrail = [];
    var lisT = 0;
    var rasterCols = 40;
    var rasterRows = 24;
    var rasterCells = new Float32Array(rasterCols * rasterRows); // age/brightness 0..1
    var rasterHead = 0;

    function syncModePanels() {
      $('crt-panel-scope').hidden = state.mode !== 'scope';
      $('crt-panel-lissajous').hidden = state.mode !== 'lissajous';
      $('crt-panel-raster').hidden = state.mode !== 'raster';
      if (state.mode === 'scope') {
        scopeTag.textContent = 'CRT Front Bezel · Timebase Sweep';
        scopeCaption.innerHTML = '<strong>Timebase mode:</strong> A sawtooth voltage sweeps the beam left-to-right while your input signal moves it up and down.';
      } else if (state.mode === 'lissajous') {
        scopeTag.textContent = 'CRT Front Bezel · X–Y Lissajous';
        scopeCaption.innerHTML = '<strong>X–Y mode:</strong> Two sine signals drive the horizontal and vertical plates at once. Closed loops appear whenever f_x : f_y is a simple ratio.';
      } else {
        scopeTag.textContent = 'CRT Front Bezel · Color TV Raster Scan';
        scopeCaption.innerHTML = '<strong>Raster mode:</strong> Slow the scan speed down to watch one electron beam sweep row by row across RGB phosphor triads.';
      }
    }

    modeTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.mode = tab.getAttribute('data-scope-mode');
        modeTabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.classList.toggle('is-active', on);
        });
        scopeTrail = [];
        lisTrail = [];
        rasterCells.fill(0);
        rasterHead = 0;
        syncModePanels();
      });
    });

    phosphorBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.phosphor = btn.getAttribute('data-phosphor');
        phosphorBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      });
    });

    $('crt-wave-type').addEventListener('change', function (e) { state.waveType = e.target.value; scopeTrail = []; });
    $('crt-scope-freq').addEventListener('input', function (e) {
      state.freq = parseFloat(e.target.value);
      $('crt-scope-freq-out').textContent = state.freq.toFixed(1) + ' Hz';
    });
    $('crt-scope-amp').addEventListener('input', function (e) {
      state.amp = parseInt(e.target.value, 10);
      $('crt-scope-amp-out').textContent = state.amp + '%';
    });
    $('crt-scope-sweep').addEventListener('input', function (e) {
      state.sweep = parseFloat(e.target.value);
      $('crt-scope-sweep-out').textContent = state.sweep.toFixed(2).replace(/\.00$/, '.0') + '×';
    });

    function syncLisInputs() {
      $('crt-lis-fx').value = String(state.lisFx);
      $('crt-lis-fy').value = String(state.lisFy);
      $('crt-lis-phase').value = String(state.lisPhaseDeg);
      $('crt-lis-fx-out').textContent = String(state.lisFx);
      $('crt-lis-fy-out').textContent = String(state.lisFy);
      $('crt-lis-phase-out').textContent = state.lisPhaseDeg + '°';
      lisTrail = [];
    }

    lisBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-lis').split(':');
        state.lisFx = parseInt(parts[0], 10);
        state.lisFy = parseInt(parts[1], 10);
        syncLisInputs();
      });
    });

    $('crt-lis-fx').addEventListener('input', function (e) { state.lisFx = parseInt(e.target.value, 10); syncLisInputs(); });
    $('crt-lis-fy').addEventListener('input', function (e) { state.lisFy = parseInt(e.target.value, 10); syncLisInputs(); });
    $('crt-lis-phase').addEventListener('input', function (e) { state.lisPhaseDeg = parseInt(e.target.value, 10); syncLisInputs(); });

    var RASTER_SPEED_LABELS = ['', 'Ultra-slow dot', 'Slow-mo (see beam)', 'Medium scan', 'Fast scan', '60 Hz broadcast'];
    $('crt-raster-pattern').addEventListener('change', function (e) { state.rasterPattern = e.target.value; });
    $('crt-raster-speed').addEventListener('input', function (e) {
      state.rasterSpeed = parseInt(e.target.value, 10);
      $('crt-raster-speed-out').textContent = RASTER_SPEED_LABELS[state.rasterSpeed];
    });
    $('crt-raster-mask').addEventListener('click', function (e) {
      state.showMask = !state.showMask;
      e.target.setAttribute('aria-pressed', state.showMask ? 'true' : 'false');
    });

    syncModePanels();

    function drawScreenFrame(ctx, W, H, ph) {
      ctx.fillStyle = '#090f19';
      ctx.fillRect(0, 0, W, H);

      var padX = 24;
      var padTop = 32;
      var padBot = 30;
      var availW = W - padX * 2;
      var availH = H - padTop - padBot;
      var screenW = Math.min(availW, availH * 1.45);
      var screenH = screenW / 1.45;
      var sx = (W - screenW) / 2;
      var sy = padTop + (availH - screenH) / 2;

      // Bezel
      ctx.fillStyle = '#141e2e';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx - 10, sy - 10, screenW + 20, screenH + 20, 16);
      ctx.fill();
      ctx.stroke();

      // Screen surface
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(sx, sy, screenW, screenH, 10);
      ctx.clip();
      ctx.fillStyle = state.mode === 'raster' ? '#05080d' : ph.bg;
      ctx.fillRect(sx, sy, screenW, screenH);

      // Graticule for scope/lissajous
      if (state.mode !== 'raster') {
        ctx.strokeStyle = ph.dim;
        ctx.lineWidth = 1;
        for (var i = 1; i < 8; i++) {
          var gx = sx + (i / 8) * screenW;
          ctx.beginPath(); ctx.moveTo(gx, sy); ctx.lineTo(gx, sy + screenH); ctx.stroke();
        }
        for (var j = 1; j < 6; j++) {
          var gy = sy + (j / 6) * screenH;
          ctx.beginPath(); ctx.moveTo(sx, gy); ctx.lineTo(sx + screenW, gy); ctx.stroke();
        }
        ctx.strokeStyle = ph.glow;
        ctx.globalAlpha = 0.28;
        ctx.beginPath(); ctx.moveTo(sx, sy + screenH / 2); ctx.lineTo(sx + screenW, sy + screenH / 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + screenW / 2, sy); ctx.lineTo(sx + screenW / 2, sy + screenH); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      return { sx: sx, sy: sy, sw: screenW, sh: screenH };
    }

    function drawBeamDot(ctx, x, y, ph) {
      var g = ctx.createRadialGradient(x, y, 1, x, y, 14);
      g.addColorStop(0, ph.core);
      g.addColorStop(0.35, ph.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    SimKit.loop(function (dt) {
      var ctx = wrap.ctx;
      var W = wrap.width;
      var H = wrap.height;
      var ph = PHOSPHORS[state.phosphor] || PHOSPHORS.p31;
      var box = drawScreenFrame(ctx, W, H, ph);
      var dotX = box.sx + box.sw / 2;
      var dotY = box.sy + box.sh / 2;
      var xNorm = 0;
      var yNorm = 0;

      if (state.mode === 'scope') {
        var prevSweep = sweepPos;
        sweepPos = (sweepPos + dt * 0.45 * state.sweep) % 1;
        if (sweepPos < prevSweep) {
          // Flyback clear older jump flag
          scopeTrail.push({ break: true });
        }
        var phase = sweepPos * state.freq * Math.PI * 2;
        yNorm = CRT.sampleWave(state.waveType, phase) * (state.amp / 100);
        xNorm = sweepPos * 2 - 1;
        scopeTrail.push({ u: sweepPos, y: yNorm, age: 0 });
        if (scopeTrail.length > 260) scopeTrail.shift();

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var i = 1; i < scopeTrail.length; i++) {
          var p0 = scopeTrail[i - 1];
          var p1 = scopeTrail[i];
          if (p0.break || p1.break || p1.u < p0.u) continue;
          p1.age += dt;
          var alpha = Math.max(0.05, 1 - p1.age * 0.48);
          ctx.strokeStyle = ph.glow;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(box.sx + p0.u * box.sw, box.sy + box.sh * 0.5 - p0.y * box.sh * 0.42);
          ctx.lineTo(box.sx + p1.u * box.sw, box.sy + box.sh * 0.5 - p1.y * box.sh * 0.42);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        dotX = box.sx + sweepPos * box.sw;
        dotY = box.sy + box.sh * 0.5 - yNorm * box.sh * 0.42;
        drawBeamDot(ctx, dotX, dotY, ph);
      } else if (state.mode === 'lissajous') {
        var stepsPerFrame = 4;
        var phaseRad = (state.lisPhaseDeg * Math.PI) / 180;
        for (var s = 0; s < stepsPerFrame; s++) {
          lisT += (dt / stepsPerFrame) * 3.1;
          var lp = CRT.lissajousPoint(lisT, state.lisFx, state.lisFy, phaseRad);
          lisTrail.push({ x: lp.x, y: lp.y, age: 0 });
          if (lisTrail.length > 340) lisTrail.shift();
          xNorm = lp.x;
          yNorm = lp.y;
        }
        ctx.lineCap = 'round';
        for (var k = 1; k < lisTrail.length; k++) {
          var q0 = lisTrail[k - 1];
          var q1 = lisTrail[k];
          q1.age += dt;
          var la = Math.max(0.04, 1 - q1.age * 0.34);
          ctx.strokeStyle = ph.glow;
          ctx.globalAlpha = la;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(box.sx + box.sw * 0.5 + q0.x * box.sw * 0.41, box.sy + box.sh * 0.5 - q0.y * box.sh * 0.41);
          ctx.lineTo(box.sx + box.sw * 0.5 + q1.x * box.sw * 0.41, box.sy + box.sh * 0.5 - q1.y * box.sh * 0.41);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        dotX = box.sx + box.sw * 0.5 + xNorm * box.sw * 0.41;
        dotY = box.sy + box.sh * 0.5 - yNorm * box.sh * 0.41;
        drawBeamDot(ctx, dotX, dotY, ph);
      } else {
        // CRT TV Raster
        var totalCells = rasterCols * rasterRows;
        var RATES = [0, 28, 95, 280, 680, 1800];
        var advance = RATES[state.rasterSpeed] * dt;
        var decay = state.rasterSpeed >= 5 ? 0.12 : state.rasterSpeed >= 3 ? 0.55 : 0.72;

        for (var m = 0; m < totalCells; m++) {
          rasterCells[m] = Math.max(0, rasterCells[m] - dt * decay);
        }
        var steps = Math.max(1, Math.floor(advance));
        for (var st = 0; st < steps; st++) {
          rasterHead = (rasterHead + 1) % totalCells;
          rasterCells[rasterHead] = 1.0;
        }

        var cellW = box.sw / rasterCols;
        var cellH = box.sh / rasterRows;
        for (var r = 0; r < rasterRows; r++) {
          for (var c = 0; c < rasterCols; c++) {
            var idx = r * rasterCols + c;
            var bright = rasterCells[idx];
            if (bright <= 0.02) continue;
            var u = (c + 0.5) / rasterCols;
            var v = (r + 0.5) / rasterRows;
            var rgb = CRT.rasterSample(u, v, state.rasterPattern);
            var cxCell = box.sx + c * cellW;
            var cyCell = box.sy + r * cellH;

            if (state.showMask) {
              var subW = cellW / 3;
              ctx.fillStyle = 'rgba(' + Math.round(rgb.r * 255 * bright) + ',0,0,0.95)';
              ctx.fillRect(cxCell + 0.3, cyCell + 0.4, Math.max(1, subW - 0.5), cellH - 1.2);
              ctx.fillStyle = 'rgba(0,' + Math.round(rgb.g * 255 * bright) + ',0,0.95)';
              ctx.fillRect(cxCell + subW + 0.3, cyCell + 0.4, Math.max(1, subW - 0.5), cellH - 1.2);
              ctx.fillStyle = 'rgba(0,0,' + Math.round(rgb.b * 255 * bright) + ',0.95)';
              ctx.fillRect(cxCell + subW * 2 + 0.3, cyCell + 0.4, Math.max(1, subW - 0.5), cellH - 1.2);
            } else {
              ctx.fillStyle = 'rgb(' + Math.round(rgb.r * 255 * bright) + ',' + Math.round(rgb.g * 255 * bright) + ',' + Math.round(rgb.b * 255 * bright) + ')';
              ctx.fillRect(cxCell, cyCell, cellW + 0.4, cellH + 0.4);
            }
          }
        }

        var headRow = Math.floor(rasterHead / rasterCols);
        var headCol = rasterHead % rasterCols;
        xNorm = (headCol / rasterCols) * 2 - 1;
        yNorm = 1 - (headRow / rasterRows) * 2;
        dotX = box.sx + (headCol + 0.5) * cellW;
        dotY = box.sy + (headRow + 0.5) * cellH;
        if (state.rasterSpeed < 5) {
          drawBeamDot(ctx, dotX, dotY, { core: '#ffffff', glow: 'rgba(255,255,255,0.75)' });
        }
      }

      ctx.restore();

      // Bottom bezel live X/Y plate deflection readout
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'X-Plate: ' + (xNorm >= 0 ? '+' : '') + (xNorm * 100).toFixed(0) + '%   ·   Y-Plate: ' + (yNorm >= 0 ? '+' : '') + (yNorm * 100).toFixed(0) + '%',
        W / 2,
        H - 9
      );
    }, { el: canvas, maxDt: 0.05 });
  }

  /* ── 6. Practice Quiz (Part A + Part B) ── */
  function initPractice() {
    var mcItems = Array.prototype.slice.call(document.querySelectorAll('#crt-mc-list .crt-q-item'));
    var scoreBadge = $('crt-quiz-score');
    var correctCount = 0;

    function updateScore() {
      if (scoreBadge) scoreBadge.textContent = correctCount + ' / ' + mcItems.length + ' concept checks';
    }

    mcItems.forEach(function (item) {
      var correctIdx = parseInt(item.getAttribute('data-correct'), 10);
      var explain = item.getAttribute('data-explain') || '';
      var explainEl = item.querySelector('.crt-q-explain');
      var opts = Array.prototype.slice.call(item.querySelectorAll('.crt-q-opt'));

      opts.forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (item.dataset.answered === '1') return;
          item.dataset.answered = '1';
          var chosen = parseInt(btn.getAttribute('data-idx'), 10);
          var isRight = chosen === correctIdx;
          if (isRight) correctCount++;

          btn.classList.add(isRight ? 'is-right' : 'is-wrong');
          if (!isRight && opts[correctIdx]) {
            opts[correctIdx].classList.add('is-right');
          }
          opts.forEach(function (o) { o.disabled = true; });

          if (explainEl) {
            explainEl.textContent = (isRight ? '✓ Correct! ' : '✗ Not quite. ') + explain;
            explainEl.hidden = false;
          }
          updateScore();
        });
      });
    });

    var calcProblems = Array.prototype.slice.call(document.querySelectorAll('.crt-calc-problem'));
    calcProblems.forEach(function (prob) {
      var ans = parseFloat(prob.getAttribute('data-ans'));
      var tol = parseFloat(prob.getAttribute('data-tol'));
      var input = prob.querySelector('.crt-ans-input');
      var checkBtn = prob.querySelector('.crt-check-btn');
      var hintBtn = prob.querySelector('.crt-hint-btn');
      var fb = prob.querySelector('.crt-feedback');
      var hint = prob.querySelector('.crt-hint');

      function check() {
        var val = parseFloat(input.value);
        if (isNaN(val)) {
          fb.textContent = 'Enter a number.';
          fb.className = 'crt-feedback err';
          return;
        }
        if (Math.abs(val - ans) <= tol) {
          fb.textContent = '✓ Correct!';
          fb.className = 'crt-feedback ok';
        } else {
          fb.textContent = '✗ Try again.';
          fb.className = 'crt-feedback err';
          if (hint) hint.hidden = false;
        }
      }

      checkBtn.addEventListener('click', check);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') check();
      });
      if (hintBtn && hint) {
        hintBtn.addEventListener('click', function () {
          hint.hidden = !hint.hidden;
        });
      }
    });

    var resetBtn = $('crt-quiz-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        correctCount = 0;
        mcItems.forEach(function (item) {
          delete item.dataset.answered;
          item.querySelectorAll('.crt-q-opt').forEach(function (btn) {
            btn.disabled = false;
            btn.classList.remove('is-right', 'is-wrong');
          });
          var explainEl = item.querySelector('.crt-q-explain');
          if (explainEl) { explainEl.hidden = true; explainEl.textContent = ''; }
        });
        calcProblems.forEach(function (prob) {
          prob.querySelector('.crt-ans-input').value = '';
          var fb = prob.querySelector('.crt-feedback');
          fb.textContent = '';
          fb.className = 'crt-feedback';
          var hint = prob.querySelector('.crt-hint');
          if (hint) hint.hidden = true;
        });
        updateScore();
      });
    }
  }

  initJumpNav();
  initAnatomyTabs();
  initBeamSimulator();
  initThomsonLab();
  initScopeLab();
  initPractice();
})();
