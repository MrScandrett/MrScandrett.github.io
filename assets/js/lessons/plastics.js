/* Plastics: Polymer Chemistry & Materials — interactive labs & checks */
(function () {
  'use strict';

  /* ── Helpers ────────────────────────────────────────────────────── */
  function isDarkMode() {
    var root = document.documentElement;
    var lighting = root.getAttribute('data-lighting');
    var theme = root.getAttribute('data-theme');
    if (lighting === 'night' || theme === 'vaporwave' || theme === 'bark') return true;
    if (lighting === 'day') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function palette() {
    var dark = isDarkMode();
    return {
      dark: dark,
      bg: dark ? '#1b1d24' : '#f6f8fb',
      frame: dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)',
      text: dark ? 'rgba(241,245,249,0.92)' : '#1e293b',
      muted: dark ? 'rgba(203,213,225,0.72)' : '#526072',
      crosslink: dark ? 'rgba(255,122,112,0.75)' : 'rgba(192,57,43,0.72)',
      charBond: dark ? 'rgba(194,132,90,0.65)' : 'rgba(120,60,30,0.6)',
      crystalBand: dark ? 'rgba(92,176,255,0.12)' : 'rgba(0,119,237,0.09)',
      chains: dark
        ? ['#5cb0ff', '#ffbe55', '#5ee27f', '#ff7a70', '#b4afff']
        : ['#0066cc', '#d97706', '#15803d', '#c0392b', '#5046c6'],
      waterTop: dark ? 'rgba(56,189,248,0.22)' : 'rgba(56,189,248,0.24)',
      waterBot: dark ? 'rgba(3,105,161,0.34)' : 'rgba(2,132,199,0.22)',
      waterLine: dark ? '#7dd3fc' : '#0284c7'
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /* ── 1. Polymer Chain & Melt-Cycle Lab ──────────────────────────── */
  var plaCanvas = document.getElementById('pla-canvas');
  var plaSurface = null;
  var plaLoop = null;
  var plaPaused = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var PRESETS = {
    ldpe: {
      arch: 'branched', n: 26, temp: 25,
      note: 'Grocery bag (LDPE #4): side branches keep chains from packing tightly, giving low density (~0.92 g/cm³), high flexibility, and a low softening point.'
    },
    hdpe: {
      arch: 'linear', n: 45, temp: 25,
      note: 'Milk jug (HDPE #2): linear chains align into semi-crystalline bands, raising density (~0.95 g/cm³), stiffness, and softening temperature.'
    },
    pla: {
      arch: 'linear', n: 36, temp: 190,
      note: '3D-print filament (PLA #7): heated near its nozzle range (~180–210 °C), linear bioplastic chains slide past one another smoothly without crosslinks.'
    },
    bakelite: {
      arch: 'crosslinked', n: 32, temp: 25,
      note: 'Bakelite handle (thermoset): permanent covalent crosslinks lock all chains into one 3D network. Try heating past 250 °C to see decomposition instead of melting.'
    }
  };

  var state = {
    arch: 'linear',
    n: 45,
    temp: 25,
    cycles: 0,
    charred: false,
    polymerProgress: 1, // 0 = free monomers, 1 = fully linked
    polymerizing: false,
    activePreset: 'hdpe',
    chains: [],
    crosslinks: [],
    monomers: [],
    recycleTimer: 0,
    recyclePhase: null // null | 'heat' | 'cool'
  };

  var NUM_CHAINS = 5;
  var TOP_MARGIN = 26;
  var BOTTOM_MARGIN = 18;

  function softeningTemp(arch, n) {
    if (arch === 'crosslinked') return 255; // decomposition onset
    var base = arch === 'linear' ? 105 : 78;
    return Math.min(215, Math.round(base + n * 0.95));
  }

  function estimateDensity(arch, n) {
    if (arch === 'crosslinked') return '1.25–1.35 g/cm³';
    if (arch === 'linear') return (0.94 + Math.min(0.03, n / 2500)).toFixed(2) + ' g/cm³';
    return (0.91 + Math.min(0.02, n / 3500)).toFixed(2) + ' g/cm³';
  }

  function estimateStrength(arch, n, charred) {
    var raw = Math.round(n * 0.72 + (arch === 'linear' ? 18 : arch === 'branched' ? 8 : 34));
    if (charred) raw = Math.round(raw * 0.28);
    return clamp(raw, 5, 100);
  }

  function buildPolymerSystem(W, H) {
    var arch = state.arch;
    var n = state.n;
    var usableH = Math.max(120, H - TOP_MARGIN - BOTTOM_MARGIN);
    var usableW = Math.max(200, W - 44);
    state.chains = [];
    state.crosslinks = [];
    state.monomers = [];

    // Seed free-monomer positions for Polymerize animation
    var totalM = NUM_CHAINS * Math.min(n, 24);
    for (var m = 0; m < totalM; m++) {
      state.monomers.push({
        x: 24 + Math.random() * usableW,
        y: TOP_MARGIN + 18 + Math.random() * (usableH - 36),
        vx: (Math.random() - 0.5) * 0.9,
        vy: (Math.random() - 0.5) * 0.9,
        angle: Math.random() * Math.PI * 2,
        ci: m % NUM_CHAINS
      });
    }

    // Build chains with clean, non-escaping coordinates
    var rowStep = usableH / (NUM_CHAINS + 1);
    for (var c = 0; c < NUM_CHAINS; c++) {
      var pts = [];
      var branches = [];
      var segLen;
      if (arch === 'linear') {
        segLen = Math.min(18, (usableW - 40) / Math.max(1, n - 1));
        var totalLen = segLen * (n - 1);
        var startX = (W - totalLen) / 2;
        var baseY = TOP_MARGIN + rowStep * (c + 1);
        for (var i = 0; i < n; i++) {
          var wave = Math.sin(i * 0.42 + c * 1.3) * 5.5;
          pts.push({
            rx: startX + i * segLen,
            ry: baseY + wave,
            phase: Math.random() * Math.PI * 2
          });
        }
      } else {
        segLen = clamp(usableW / Math.max(10, n * 0.92), 6, 13.5);
        var cx = 56 + (c % 2) * (usableW * 0.16) + Math.random() * (usableW * 0.2);
        var cy = TOP_MARGIN + rowStep * (c + 1);
        var ang = (c % 2 === 0 ? 0.08 : -0.08) + (Math.random() - 0.5) * 0.35;
        for (var j = 0; j < n; j++) {
          pts.push({ rx: cx, ry: cy, phase: Math.random() * Math.PI * 2 });
          if (arch === 'branched' && j > 2 && j < n - 2 && j % Math.max(4, Math.floor(n / 6)) === 0) {
            var dir = Math.random() < 0.5 ? 1 : -1;
            var bAng = ang + dir * (0.9 + Math.random() * 0.5);
            var bLen = 2 + Math.floor(Math.random() * 2);
            var bPts = [];
            var bx = cx, by = cy;
            for (var k = 1; k <= bLen; k++) {
              bx += Math.cos(bAng) * (segLen * 1.15);
              by += Math.sin(bAng) * (segLen * 1.15);
              bPts.push({ dx: bx - cx, dy: by - cy });
            }
            branches.push({ idx: j, pts: bPts });
          }
          ang += (Math.random() - 0.5) * 0.72;
          var nx = cx + Math.cos(ang) * segLen;
          var ny = cy + Math.sin(ang) * segLen;
          if (nx < 26 || nx > W - 26) { ang = Math.PI - ang; nx = clamp(cx + Math.cos(ang) * segLen, 26, W - 26); }
          if (ny < TOP_MARGIN + 22 || ny > H - BOTTOM_MARGIN - 18) { ang = -ang; ny = clamp(cy + Math.sin(ang) * segLen, TOP_MARGIN + 22, H - BOTTOM_MARGIN - 18); }
          cx = nx; cy = ny;
        }
      }

      // Compute chain bounding center for whole-chain bounded drift
      var sumX = 0, sumY = 0;
      for (var p = 0; p < pts.length; p++) { sumX += pts[p].rx; sumY += pts[p].ry; }
      state.chains.push({
        pts: pts,
        branches: branches,
        ox: 0, oy: 0,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.4,
        cx: sumX / pts.length,
        cy: sumY / pts.length
      });
    }

    if (arch === 'crosslinked') {
      // Connect nearby monomer pairs between distinct chains so bonds stay short & realistic
      var candidates = [];
      for (var a = 0; a < state.chains.length; a++) {
        for (var b = a + 1; b < state.chains.length; b++) {
          var stepA = Math.max(2, Math.floor(n / 9));
          for (var ia = 1; ia < n - 1; ia += stepA) {
            var pa = state.chains[a].pts[ia];
            var bestIb = -1, bestD2 = Infinity;
            for (var ib = 1; ib < n - 1; ib += stepA) {
              var pb = state.chains[b].pts[ib];
              var dx = pa.rx - pb.rx, dy = pa.ry - pb.ry;
              var d2 = dx * dx + dy * dy;
              if (d2 < bestD2) { bestD2 = d2; bestIb = ib; }
            }
            if (bestIb >= 0 && bestD2 < 160 * 160) {
              candidates.push({ a: a, ia: ia, b: b, ib: bestIb, d2: bestD2, broken: false });
            }
          }
        }
      }
      candidates.sort(function (u, v) { return u.d2 - v.d2; });
      var targetCount = clamp(Math.round(n / 3), 7, 16);
      state.crosslinks = candidates.slice(0, targetCount);
    }
  }

  function updateControlsUI() {
    var archLabels = { linear: 'Linear (HDPE)', branched: 'Branched (LDPE)', crosslinked: 'Cross-linked' };
    document.querySelectorAll('[data-pla-arch]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-pla-arch') === state.arch ? 'true' : 'false');
    });
    document.querySelectorAll('[data-pla-preset]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-pla-preset') === state.activePreset ? 'true' : 'false');
    });

    var nSlider = document.getElementById('pla-n-slider');
    var nSide = document.getElementById('pla-n-side');
    if (nSlider) nSlider.value = String(state.n);
    if (nSide) nSide.value = String(state.n);
    var nVal = document.getElementById('pla-n-val');
    var nSideVal = document.getElementById('pla-n-side-val');
    if (nVal) nVal.textContent = state.n + ' units';
    if (nSideVal) nSideVal.textContent = String(state.n);

    var tSlider = document.getElementById('pla-t-slider');
    var tSide = document.getElementById('pla-t-side');
    if (tSlider) tSlider.value = String(state.temp);
    if (tSide) tSide.value = String(state.temp);
    var tVal = document.getElementById('pla-t-val');
    var tSideVal = document.getElementById('pla-t-side-val');
    if (tVal) tVal.textContent = state.temp + ' °C';
    if (tSideVal) tSideVal.textContent = state.temp + ' °C';

    var marker = document.getElementById('pla-thermal-marker');
    if (marker) {
      marker.style.left = (((state.temp - 20) / 280) * 100).toFixed(1) + '%';
    }

    var soft = softeningTemp(state.arch, state.n);
    var tNote = document.getElementById('pla-thermal-note');
    if (tNote) {
      if (state.arch === 'crosslinked') {
        tNote.textContent = 'Thermoset network: no melting point. Charring/decomposition starts around ' + soft + ' °C.';
      } else {
        tNote.textContent = 'Softens around ' + (soft - 20) + ' °C · Flows freely above ' + soft + ' °C.';
      }
    }

    var pauseBtn = document.getElementById('pla-pause-btn');
    if (pauseBtn) {
      pauseBtn.textContent = plaPaused ? '▶ Play' : '⏸ Pause';
      pauseBtn.setAttribute('aria-pressed', plaPaused ? 'true' : 'false');
    }

    // Readouts
    var rType = document.getElementById('pla-r-type');
    var rState = document.getElementById('pla-r-state');
    var rStrength = document.getElementById('pla-r-strength');
    var rDensity = document.getElementById('pla-r-density');
    var rCycles = document.getElementById('pla-r-cycles');
    var rTrans = document.getElementById('pla-r-trans');

    if (rType) rType.textContent = archLabels[state.arch];
    if (rDensity) rDensity.textContent = estimateDensity(state.arch, state.n);
    if (rCycles) rCycles.textContent = String(state.cycles);
    if (rStrength) rStrength.textContent = estimateStrength(state.arch, state.n, state.charred) + '/100';
    if (rTrans) rTrans.textContent = (state.arch === 'crosslinked' ? 'Chars ~' : 'Melts ~') + soft + ' °C';

    var stateText, stateColor;
    if (state.polymerizing) {
      stateText = 'Polymerizing (' + Math.round(state.polymerProgress * 100) + '%)';
      stateColor = '#0066cc';
    } else if (state.arch === 'crosslinked') {
      if (state.charred || state.temp >= soft) {
        stateText = 'Charring (irreversible)';
        stateColor = '#dc2626';
      } else {
        stateText = 'Rigid network';
        stateColor = '#15803d';
      }
    } else {
      if (state.temp >= soft) {
        stateText = 'Molten — flows';
        stateColor = '#d97706';
      } else if (state.temp >= soft - 22) {
        stateText = 'Softening (rubber-like)';
        stateColor = '#d97706';
      } else {
        stateText = state.arch === 'linear' ? 'Rigid (semi-crystalline)' : 'Flexible solid';
        stateColor = '#0066cc';
      }
    }
    if (rState) {
      rState.textContent = stateText;
      rState.style.color = isDarkMode()
        ? (stateColor === '#0066cc' ? '#5cb0ff' : stateColor === '#d97706' ? '#ffbe55' : stateColor === '#15803d' ? '#5ee27f' : '#ff7a70')
        : stateColor;
    }
  }

  function setStatus(msg) {
    var el = document.getElementById('pla-lab-status');
    if (el) el.textContent = msg;
  }

  function drawPolymerLab(dt, timestamp) {
    if (!plaSurface) return;
    var ctx = plaSurface.ctx;
    var W = plaSurface.width;
    var H = plaSurface.height;
    var p = palette();
    var t = (timestamp || performance.now()) * 0.001;
    var soft = softeningTemp(state.arch, state.n);
    var flowing = !state.polymerizing && state.arch !== 'crosslinked' && state.temp >= soft;
    var softening = !state.polymerizing && state.arch !== 'crosslinked' && state.temp >= soft - 22;
    var charringNow = state.arch === 'crosslinked' && state.temp >= soft;

    if (charringNow && !state.charred) {
      state.charred = true;
      state.crosslinks.forEach(function (lk, idx) { if (idx % 3 === 0) lk.broken = true; });
      setStatus('Temperature passed ' + soft + ' °C: covalent crosslinks are breaking! Unlike a thermoplastic, a thermoset decomposes and chars — cooling it back down will not undo the damage.');
      updateControlsUI();
    }

    // Handle Polymerize animation progress
    if (state.polymerizing && !plaPaused) {
      state.polymerProgress = Math.min(1, state.polymerProgress + dt * 0.38);
      if (state.polymerProgress >= 1) {
        state.polymerizing = false;
        setStatus('Polymerization complete: ' + state.n + ' repeat units linked per chain into a ' + (state.arch === 'crosslinked' ? 'cross-linked thermoset network.' : state.arch + ' thermoplastic.'));
        updateControlsUI();
      } else {
        var rState = document.getElementById('pla-r-state');
        if (rState) rState.textContent = 'Polymerizing (' + Math.round(state.polymerProgress * 100) + '%)';
      }
    }

    // Handle Recycle Pass visual animation
    if (state.recyclePhase && !plaPaused) {
      state.recycleTimer += dt;
      if (state.recyclePhase === 'heat' && state.recycleTimer > 1.15) {
        state.recyclePhase = 'cool';
        state.recycleTimer = 0;
        var nextN = Math.max(8, Math.round(state.n * 0.82));
        state.n = nextN;
        state.cycles += 1;
        state.temp = 25;
        buildPolymerSystem(W, H);
        updateControlsUI();
        setStatus('Cycle ' + state.cycles + ' complete: melting and mechanical shear shortened chains to ' + state.n + ' units (strength ' + estimateStrength(state.arch, state.n, false) + '/100). This is why mechanical recycling gradually downcycles plastic.');
      } else if (state.recyclePhase === 'cool' && state.recycleTimer > 0.6) {
        state.recyclePhase = null;
      }
    }

    // Background
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle hot-plate thermal gradient along the bottom
    var heatFrac = clamp((state.temp - 20) / 280, 0, 1);
    if (heatFrac > 0.08) {
      var grad = ctx.createLinearGradient(0, H, 0, H - 70);
      if (state.charred) {
        grad.addColorStop(0, 'rgba(180,35,24,' + (0.28 * heatFrac + 0.08) + ')');
        grad.addColorStop(1, 'rgba(180,35,24,0)');
      } else {
        grad.addColorStop(0, 'rgba(245,158,11,' + (0.26 * heatFrac) + ')');
        grad.addColorStop(1, 'rgba(245,158,11,0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, H - 70, W, 70);
    }

    // Hot-plate bar
    ctx.fillStyle = heatFrac > 0.55 ? 'rgba(220,38,38,0.65)' : heatFrac > 0.25 ? 'rgba(245,158,11,0.6)' : p.frame;
    ctx.fillRect(0, H - 6, W, 6);

    // Top status strip
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.muted;
    ctx.textAlign = 'left';
    var topLabel = (state.arch === 'linear' ? 'Linear (HDPE)' : state.arch === 'branched' ? 'Branched (LDPE)' : 'Cross-linked Thermoset') +
      '  ·  N = ' + state.n + ' units/chain  ·  T = ' + state.temp + ' °C';
    ctx.fillText(topLabel, 12, 17);

    // Draw semi-crystalline packing bands for linear HDPE below softening
    if (state.arch === 'linear' && !flowing && !state.polymerizing) {
      var orderAlpha = clamp(1 - (state.temp - 20) / Math.max(40, soft - 20), 0.15, 1);
      ctx.save();
      ctx.fillStyle = p.crystalBand;
      ctx.globalAlpha = orderAlpha;
      ctx.fillRect(W * 0.16, TOP_MARGIN + 22, W * 0.68, H - TOP_MARGIN - BOTTOM_MARGIN - 44);
      ctx.globalAlpha = 1;
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.muted;
      ctx.textAlign = 'right';
      ctx.fillText('Semi-crystalline aligned zone', W - 12, H - 14);
      ctx.restore();
    }

    // Free monomers mode during polymerization animation
    if (state.polymerizing) {
      var shownLinked = state.polymerProgress;
      ctx.lineWidth = 2;
      state.monomers.forEach(function (m, idx) {
        if (idx / state.monomers.length < shownLinked) return;
        if (!plaPaused) {
          m.x += m.vx * (1 + heatFrac * 1.4);
          m.y += m.vy * (1 + heatFrac * 1.4);
          m.angle += 0.03;
          if (m.x < 16 || m.x > W - 16) m.vx *= -1;
          if (m.y < TOP_MARGIN + 10 || m.y > H - BOTTOM_MARGIN - 10) m.vy *= -1;
        }
        var col = p.chains[m.ci % p.chains.length];
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(-5, -1.8); ctx.lineTo(5, -1.8);
        ctx.moveTo(-5, 1.8); ctx.lineTo(5, 1.8);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(-5.5, 0, 2.3, 0, Math.PI * 2);
        ctx.arc(5.5, 0, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Update chain positions with bounded elastic motion (zero wrap-around slashes!)
    var jitter = state.charred ? 1.8 : 0.35 + heatFrac * 3.1;
    var renderedPts = [];

    state.chains.forEach(function (chain, ci) {
      if (!plaPaused) {
        if (flowing) {
          chain.vx += (Math.random() - 0.5) * 0.16;
          chain.vy += (Math.random() - 0.5) * 0.12;
          chain.vx = clamp(chain.vx * 0.985, -1.5, 1.5);
          chain.vy = clamp(chain.vy * 0.985, -1.0, 1.0);
          chain.ox += chain.vx;
          chain.oy += chain.vy;
          var maxOx = W * 0.2;
          var maxOy = 32;
          if (chain.ox < -maxOx || chain.ox > maxOx) { chain.vx *= -0.9; chain.ox = clamp(chain.ox, -maxOx, maxOx); }
          if (chain.oy < -maxOy || chain.oy > maxOy) { chain.vy *= -0.9; chain.oy = clamp(chain.oy, -maxOy, maxOy); }
        } else if (softening) {
          chain.ox *= 0.98;
          chain.oy *= 0.98;
          chain.ox += Math.sin(t * 2.2 + ci) * 0.22;
          chain.oy += Math.cos(t * 1.9 + ci * 1.4) * 0.18;
        } else {
          // Cross-linked or cool solid relaxes smoothly near home position
          chain.ox *= 0.92;
          chain.oy *= 0.92;
        }
      }

      var maxIdx = state.polymerizing
        ? Math.max(1, Math.floor(chain.pts.length * state.polymerProgress))
        : chain.pts.length;

      var pts = [];
      for (var i = 0; i < maxIdx; i++) {
        var bp = chain.pts[i];
        var waveMul = state.arch === 'linear' && flowing ? 1.8 : 1;
        var px = bp.rx + chain.ox + Math.sin(t * 3.1 + bp.phase) * jitter * waveMul;
        var py = bp.ry + chain.oy + Math.cos(t * 2.7 + bp.phase * 1.2) * jitter * waveMul;
        px = clamp(px, 14, W - 14);
        py = clamp(py, TOP_MARGIN + 8, H - BOTTOM_MARGIN - 8);
        pts.push({ x: px, y: py });
      }
      renderedPts.push(pts);

      var col = state.charred ? (p.dark ? '#9c785f' : '#5e4332') : p.chains[ci % p.chains.length];
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = state.n > 50 ? 2.2 : 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var k = 0; k < pts.length; k++) {
        if (k === 0) ctx.moveTo(pts[k].x, pts[k].y);
        else ctx.lineTo(pts[k].x, pts[k].y);
      }
      ctx.stroke();

      // Side branches (LDPE)
      if (state.arch === 'branched' && chain.branches.length) {
        ctx.lineWidth = 2;
        chain.branches.forEach(function (br) {
          if (br.idx >= pts.length) return;
          var anchor = pts[br.idx];
          ctx.beginPath();
          ctx.moveTo(anchor.x, anchor.y);
          br.pts.forEach(function (bp2) {
            ctx.lineTo(clamp(anchor.x + bp2.dx, 14, W - 14), clamp(anchor.y + bp2.dy, TOP_MARGIN + 8, H - BOTTOM_MARGIN - 8));
          });
          ctx.stroke();
          var tip = br.pts[br.pts.length - 1];
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(clamp(anchor.x + tip.dx, 14, W - 14), clamp(anchor.y + tip.dy, TOP_MARGIN + 8, H - BOTTOM_MARGIN - 8), 2.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Monomer bead markers
      var beadR = state.n > 50 ? 1.8 : 2.6;
      var step = state.n > 55 ? 2 : 1;
      ctx.fillStyle = col;
      for (var b = 0; b < pts.length; b += step) {
        ctx.beginPath();
        ctx.arc(pts[b].x, pts[b].y, beadR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Draw covalent crosslinks for thermosets
    if (state.arch === 'crosslinked' && state.crosslinks.length && !state.polymerizing) {
      ctx.save();
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      state.crosslinks.forEach(function (lk) {
        var pa = renderedPts[lk.a] && renderedPts[lk.a][lk.ia];
        var pb = renderedPts[lk.b] && renderedPts[lk.b][lk.ib];
        if (!pa || !pb) return;
        if (lk.broken) {
          // Draw snapped bond stubs when charred
          var mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
          ctx.strokeStyle = p.charBond;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y); ctx.lineTo(pa.x + (mx - pa.x) * 0.45, pa.y + (my - pa.y) * 0.45);
          ctx.moveTo(pb.x, pb.y); ctx.lineTo(pb.x + (mx - pb.x) * 0.45, pb.y + (my - pb.y) * 0.45);
          ctx.stroke();
        } else {
          ctx.strokeStyle = state.charred ? p.charBond : p.crosslink;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
      });
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Subtle border
    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
  }

  function applyArch(arch, preservePreset) {
    state.arch = arch;
    state.charred = false;
    state.polymerizing = false;
    state.polymerProgress = 1;
    if (!preservePreset) state.activePreset = null;
    if (plaSurface) buildPolymerSystem(plaSurface.width, plaSurface.height);
    updateControlsUI();
    if (arch === 'linear') {
      setStatus('Linear chains (like HDPE) pack closely into semi-crystalline bands, making them stiffer and raising their softening temperature.');
    } else if (arch === 'branched') {
      setStatus('Branched chains (like LDPE) push each other apart. Less packing means lower density, more flexibility, and easier softening.');
    } else {
      setStatus('Cross-linked thermoset: permanent covalent bonds lock chains into one 3D network. Heat past 255 °C to observe irreversible charring.');
    }
    if (plaPaused) drawPolymerLab(0, performance.now());
  }

  function applyTemp(val) {
    state.temp = parseInt(val, 10);
    state.activePreset = null;
    updateControlsUI();
    if (plaPaused) drawPolymerLab(0, performance.now());
  }

  function applyN(val) {
    state.n = parseInt(val, 10);
    state.activePreset = null;
    state.charred = false;
    state.polymerizing = false;
    state.polymerProgress = 1;
    if (plaSurface) buildPolymerSystem(plaSurface.width, plaSurface.height);
    updateControlsUI();
    if (plaPaused) drawPolymerLab(0, performance.now());
  }

  function applyPreset(key) {
    var pr = PRESETS[key];
    if (!pr) return;
    state.arch = pr.arch;
    state.n = pr.n;
    state.temp = pr.temp;
    state.charred = false;
    state.cycles = 0;
    state.polymerizing = false;
    state.polymerProgress = 1;
    state.recyclePhase = null;
    state.activePreset = key;
    if (plaSurface) buildPolymerSystem(plaSurface.width, plaSurface.height);
    updateControlsUI();
    setStatus(pr.note);
    if (plaPaused) drawPolymerLab(0, performance.now());
  }

  function startPolymerize() {
    state.charred = false;
    state.polymerProgress = 0;
    state.polymerizing = true;
    if (plaPaused) { plaPaused = false; }
    if (plaSurface) buildPolymerSystem(plaSurface.width, plaSurface.height);
    setStatus('Watch free monomer units (with double bonds) link end-to-end into long polymer chains.');
    updateControlsUI();
  }

  function runRecyclePass() {
    if (state.arch === 'crosslinked') {
      setStatus('Cannot mechanically recycle: covalent crosslinks prevent this thermoset from melting and flowing into a new mold. Try a linear or branched thermoplastic instead.');
      return;
    }
    if (state.charred) {
      setStatus('Material is already thermally decomposed. Load fresh resin (Reset or pick a preset) to try again.');
      return;
    }
    if (state.n <= 8) {
      setStatus('Chains are now very short (' + state.n + ' units) — downcycled to low-strength plastic! At this point, chemical recycling (or replacement) is needed.');
      return;
    }
    if (plaPaused) plaPaused = false;
    state.temp = Math.min(280, softeningTemp(state.arch, state.n) + 30);
    state.recyclePhase = 'heat';
    state.recycleTimer = 0;
    setStatus('Melting thermoplastic at ' + state.temp + ' °C to remold… mechanical shear breaks some backbone bonds.');
    updateControlsUI();
  }

  if (plaCanvas && window.SimKit) {
    plaSurface = SimKit.canvas2d(plaCanvas, {
      height: 310,
      onResize: function (ctx, w, h) {
        if (!plaSurface) return;
        buildPolymerSystem(w, h);
        drawPolymerLab(0, performance.now());
      }
    });
    buildPolymerSystem(plaSurface.width, plaSurface.height);
    updateControlsUI();
    drawPolymerLab(0, performance.now());

    plaLoop = SimKit.loop(function (dt, ts) {
      drawPolymerLab(dt, ts);
    }, { el: plaCanvas, maxDt: 0.05 });

    SimKit.theme.onChange(function () {
      updateControlsUI();
      drawPolymerLab(0, performance.now());
    });

    // Wire inline + sidebar controls
    document.querySelectorAll('[data-pla-arch]').forEach(function (btn) {
      btn.addEventListener('click', function () { applyArch(btn.getAttribute('data-pla-arch')); });
    });
    document.querySelectorAll('[data-pla-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () { applyPreset(btn.getAttribute('data-pla-preset')); });
    });
    ['pla-n-slider', 'pla-n-side'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function (e) { applyN(e.target.value); });
    });
    ['pla-t-slider', 'pla-t-side'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function (e) { applyTemp(e.target.value); });
    });
    var polyBtn = document.getElementById('pla-poly-btn');
    if (polyBtn) polyBtn.addEventListener('click', startPolymerize);
    var recBtn = document.getElementById('pla-recycle-btn');
    if (recBtn) recBtn.addEventListener('click', runRecyclePass);
    var pauseBtn = document.getElementById('pla-pause-btn');
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      plaPaused = !plaPaused;
      updateControlsUI();
      if (plaPaused) drawPolymerLab(0, performance.now());
    });
    ['pla-reset-btn', 'pla-reset-side'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { applyPreset('hdpe'); state.activePreset = 'hdpe'; updateControlsUI(); });
    });

    // Predict-then-Test cards
    document.querySelectorAll('.pla-predict-card').forEach(function (card) {
      var correct = card.getAttribute('data-answer');
      var explain = card.getAttribute('data-explain');
      var fb = card.querySelector('.pla-predict-fb');
      var runBtn = card.querySelector('.pla-predict-run');
      var scenario = card.getAttribute('data-scenario');

      card.querySelectorAll('.pla-predict-opt').forEach(function (opt) {
        opt.addEventListener('click', function () {
          card.querySelectorAll('.pla-predict-opt').forEach(function (o) {
            o.classList.remove('chosen-ok', 'chosen-err');
          });
          var chosen = opt.getAttribute('data-val');
          if (chosen === correct) {
            opt.classList.add('chosen-ok');
            fb.textContent = 'Good prediction! ' + explain;
          } else {
            opt.classList.add('chosen-err');
            fb.textContent = 'Not quite — click "Test in Lab" to observe what happens, then compare: ' + explain;
          }
        });
      });

      if (runBtn) {
        runBtn.addEventListener('click', function () {
          plaPaused = false;
          if (scenario === 'branch-heat') {
            applyPreset('ldpe');
            applyTemp(125);
            setStatus('Predict-Test: Branched LDPE heated to 125 °C already softens and flows — linear HDPE at the same chain length stays solid longer.');
          } else if (scenario === 'thermoset-heat') {
            applyPreset('bakelite');
            applyTemp(280);
          } else if (scenario === 'recycle-drop') {
            applyPreset('hdpe');
            setTimeout(runRecyclePass, 200);
          }
          plaCanvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
    });
  }

  /* ── 2. Polymerization Mechanism Explorer ───────────────────────── */
  var MECH_DATA = {
    addition: {
      pe: {
        name: 'Ethylene → Polyethylene (PE #2/#4)',
        sideLabel: 'H', sideSub: 'H',
        monomerFormula: 'CH₂=CH₂',
        unitFormula: '[–CH₂–CH₂–]ₙ',
        mass: '28.0 g/mol (2×12 + 4×1)',
        byproduct: 'None (0 atoms lost)',
        economy: '100%',
        recycle: 'Strong C–C backbone resists microbes and chemical breakdown — mostly mechanically recycled.'
      },
      pp: {
        name: 'Propylene → Polypropylene (PP #5)',
        sideLabel: 'CH₃', sideSub: 'H',
        monomerFormula: 'CH₂=CH–CH₃',
        unitFormula: '[–CH₂–CH(CH₃)–]ₙ',
        mass: '42.1 g/mol (3×12 + 6×1)',
        byproduct: 'None (0 atoms lost)',
        economy: '100%',
        recycle: 'Lightest common resin (0.90 g/cm³); floats on water, letting MRFs separate #5 caps from #1 PET flakes.'
      },
      pvc: {
        name: 'Vinyl Chloride → PVC (#3)',
        sideLabel: 'Cl', sideSub: 'H',
        monomerFormula: 'CH₂=CH–Cl',
        unitFormula: '[–CH₂–CHCl–]ₙ',
        mass: '62.5 g/mol (2×12 + 3×1 + 35.5)',
        byproduct: 'None (0 atoms lost)',
        economy: '100%',
        recycle: 'Heavy chlorine atoms raise density (1.38 g/cm³) and release HCl gas if burned improperly.'
      },
      ps: {
        name: 'Styrene → Polystyrene (PS #6)',
        sideLabel: 'C₆H₅', sideSub: 'H',
        monomerFormula: 'CH₂=CH–C₆H₅',
        unitFormula: '[–CH₂–CH(C₆H₅)–]ₙ',
        mass: '104.1 g/mol (8×12 + 8×1)',
        byproduct: 'None (0 atoms lost)',
        economy: '100%',
        recycle: 'Bulky phenyl ring makes chains rigid and brittle, so PS easily snaps into persistent micro-fragments.'
      }
    },
    condensation: {
      pet: {
        name: 'Diacid + Diol → Polyester (PET #1)',
        leftLabel: 'HO–C(=O)–[Ar]–C(=O)–OH',
        rightLabel: 'HO–CH₂CH₂–OH',
        linkName: 'Ester bond (–C(=O)–O–)',
        byproduct: '1 H₂O per link',
        economy: 'Less than 100% (loses H₂O)',
        mass: '192.2 g/mol repeat unit',
        recycle: 'Ester links can be chemically cleaved (glycolysis/hydrolysis) back to pure monomers!'
      },
      nylon: {
        name: 'Diacid + Diamine → Nylon 6,6',
        leftLabel: 'HO–C(=O)–(CH₂)₄–C(=O)–OH',
        rightLabel: 'H₂N–(CH₂)₆–NH₂',
        linkName: 'Amide bond (–C(=O)–NH–)',
        byproduct: '1 H₂O per link',
        economy: 'Less than 100% (loses H₂O)',
        mass: '226.3 g/mol repeat unit',
        recycle: 'Strong hydrogen bonds between amide chains give nylon fiber exceptional toughness and stretch.'
      }
    }
  };

  var mechState = { mode: 'addition', variant: 'pe', step: 0 };

  function renderMech() {
    var svg = document.getElementById('pla-mech-svg');
    if (!svg) return;
    var p = palette();
    var bg = p.dark ? '#232630' : '#ffffff';
    var stroke = p.dark ? '#94a3b8' : '#334155';
    var txt = p.dark ? '#f1f5f9' : '#0f172a';
    var muted = p.dark ? '#cbd5e1' : '#475569';
    var accent = p.dark ? '#5cb0ff' : '#0066cc';
    var amber = p.dark ? '#ffbe55' : '#b45309';
    var green = p.dark ? '#5ee27f' : '#15803d';
    var red = p.dark ? '#ff7a70' : '#c0392b';

    var modeTabs = document.querySelectorAll('[data-mech-mode]');
    modeTabs.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-mech-mode') === mechState.mode ? 'true' : 'false');
    });

    var select = document.getElementById('pla-mech-variant');
    if (select) {
      var keys = Object.keys(MECH_DATA[mechState.mode]);
      if (keys.indexOf(mechState.variant) === -1) mechState.variant = keys[0];
      var expectedOpts = keys.join(',');
      if (select.getAttribute('data-opts') !== expectedOpts) {
        select.innerHTML = '';
        keys.forEach(function (k) {
          var opt = document.createElement('option');
          opt.value = k;
          opt.textContent = MECH_DATA[mechState.mode][k].name;
          select.appendChild(opt);
        });
        select.setAttribute('data-opts', expectedOpts);
      }
      select.value = mechState.variant;
    }

    var caption = document.getElementById('pla-mech-caption');
    var eqEl = document.getElementById('pla-m-eq');
    var byEl = document.getElementById('pla-m-by');
    var massEl = document.getElementById('pla-m-mass');
    var recEl = document.getElementById('pla-m-rec');
    var stepLabel = document.getElementById('pla-mech-step-label');

    var stepNames = mechState.mode === 'addition'
      ? ['Step 1 of 3 · Alkene Monomers', 'Step 2 of 3 · Double Bond Opens', 'Step 3 of 3 · Chain Links End-to-End']
      : ['Step 1 of 3 · Two Reactive End Groups', 'Step 2 of 3 · Water (H₂O) Leaves', 'Step 3 of 3 · New Link Joins Chain'];
    if (stepLabel) stepLabel.textContent = stepNames[mechState.step];

    var out = '<rect width="760" height="220" rx="14" fill="' + bg + '" stroke="' + p.frame + '" stroke-width="1.5"/>';

    if (mechState.mode === 'addition') {
      var d = MECH_DATA.addition[mechState.variant];
      if (eqEl) eqEl.textContent = 'n ' + d.monomerFormula + ' → ' + d.unitFormula;
      if (byEl) byEl.textContent = d.byproduct;
      if (massEl) massEl.textContent = d.mass;
      if (recEl) recEl.textContent = d.economy + ' atom economy';

      // Draw 3 monomer slots
      var centers = [196, 380, 564];
      centers.forEach(function (cx, idx) {
        var x1 = cx - 42, x2 = cx + 42, cy = 112;
        if (mechState.step === 0) {
          // Double bond C=C
          out += '<line x1="' + x1 + '" y1="' + (cy - 5) + '" x2="' + x2 + '" y2="' + (cy - 5) + '" stroke="' + amber + '" stroke-width="4.5"/>';
          out += '<line x1="' + x1 + '" y1="' + (cy + 5) + '" x2="' + x2 + '" y2="' + (cy + 5) + '" stroke="' + stroke + '" stroke-width="4.5"/>';
          out += '<text x="' + cx + '" y="' + (cy - 18) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + amber + '">C=C double bond</text>';
        } else if (mechState.step === 1) {
          // Opened single bond + radical half-bonds
          out += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" stroke="' + stroke + '" stroke-width="4.5"/>';
          out += '<line x1="' + (x1 - 36) + '" y1="' + cy + '" x2="' + x1 + '" y2="' + cy + '" stroke="' + accent + '" stroke-width="3.5" stroke-dasharray="5,4"/>';
          out += '<line x1="' + x2 + '" y1="' + cy + '" x2="' + (x2 + 36) + '" y2="' + cy + '" stroke="' + accent + '" stroke-width="3.5" stroke-dasharray="5,4"/>';
          out += '<circle cx="' + (x1 - 38) + '" cy="' + cy + '" r="4.5" fill="' + accent + '"/>';
          out += '<circle cx="' + (x2 + 38) + '" cy="' + cy + '" r="4.5" fill="' + accent + '"/>';
          out += '<text x="' + cx + '" y="' + (cy - 18) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + accent + '">reactive ends</text>';
        } else {
          // Full continuous polymer chain
          out += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" stroke="' + green + '" stroke-width="5"/>';
          if (idx < 2) {
            out += '<line x1="' + x2 + '" y1="' + cy + '" x2="' + (centers[idx + 1] - 42) + '" y2="' + cy + '" stroke="' + accent + '" stroke-width="5"/>';
          } else {
            out += '<line x1="' + x2 + '" y1="' + cy + '" x2="' + (x2 + 64) + '" y2="' + cy + '" stroke="' + accent + '" stroke-width="4" stroke-dasharray="6,4"/>';
          }
          if (idx === 0) {
            out += '<line x1="' + (x1 - 64) + '" y1="' + cy + '" x2="' + x1 + '" y2="' + cy + '" stroke="' + accent + '" stroke-width="4" stroke-dasharray="6,4"/>';
          }
        }
        // Side groups
        out += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x1 + '" y2="' + (cy + 36) + '" stroke="' + stroke + '" stroke-width="2.5"/>';
        out += '<text x="' + x1 + '" y="' + (cy + 52) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + muted + '">H</text>';
        out += '<line x1="' + x2 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + (cy + 36) + '" stroke="' + stroke + '" stroke-width="2.5"/>';
        out += '<text x="' + x2 + '" y="' + (cy + 52) + '" text-anchor="middle" font-size="12" font-weight="800" fill="' + (d.sideLabel === 'H' ? muted : red) + '">' + d.sideLabel + '</text>';
        out += '<text x="' + x1 + '" y="' + (cy - 44) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + muted + '">H</text>';
        out += '<text x="' + x2 + '" y="' + (cy - 44) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + muted + '">H</text>';
        out += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x1 + '" y2="' + (cy - 32) + '" stroke="' + stroke + '" stroke-width="2.5"/>';
        out += '<line x1="' + x2 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + (cy - 32) + '" stroke="' + stroke + '" stroke-width="2.5"/>';

        // Carbons
        out += '<circle cx="' + x1 + '" cy="' + cy + '" r="18" fill="' + accent + '"/>';
        out += '<text x="' + x1 + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#ffffff">C</text>';
        out += '<circle cx="' + x2 + '" cy="' + cy + '" r="18" fill="' + accent + '"/>';
        out += '<text x="' + x2 + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#ffffff">C</text>';
      });

      if (mechState.step === 2) {
        out += '<text x="380" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="' + green + '">Continuous C–C Backbone · Zero Byproduct Atoms Lost</text>';
        out += '<text x="380" y="198" text-anchor="middle" font-size="12" fill="' + muted + '">' + d.recycle + '</text>';
      } else if (mechState.step === 1) {
        out += '<text x="380" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="' + accent + '">One bond of C=C breaks open — creating reactive linking ends</text>';
        out += '<text x="380" y="198" text-anchor="middle" font-size="12" fill="' + muted + '">Notice every single H and ' + d.sideLabel + ' atom stays attached to the monomer.</text>';
      } else {
        out += '<text x="380" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="' + txt + '">Separate ' + d.monomerFormula + ' monomers before reaction</text>';
        out += '<text x="380" y="198" text-anchor="middle" font-size="12" fill="' + muted + '">Click Next Step to watch the double bond open and link into a polymer chain.</text>';
      }

      if (caption) {
        caption.textContent = mechState.step === 0
          ? 'Addition polymerization requires a C=C double bond. All atoms in the monomer end up inside the polymer chain.'
          : mechState.step === 1
          ? 'An initiator cracks open the weaker π bond inside C=C, turning each monomer into a two-handed connector.'
          : d.name + ': ' + d.recycle;
      }
    } else {
      var dc = MECH_DATA.condensation[mechState.variant];
      var isPet = mechState.variant === 'pet';
      var rightEnd = isPet ? 'O–H' : 'NH–H';
      var linkSym = isPet ? '–C(=O)–O–' : '–C(=O)–NH–';

      if (eqEl) eqEl.textContent = 'Monomer A + Monomer B → Chain + H₂O';
      if (byEl) byEl.textContent = dc.byproduct;
      if (massEl) massEl.textContent = dc.mass;
      if (recEl) recEl.textContent = dc.linkName;

      // Left monomer block
      var shift = mechState.step === 2 ? 48 : 0;
      out += '<rect x="' + (70 + shift) + '" y="86" width="175" height="52" rx="10" fill="' + accent + '" opacity="0.16" stroke="' + accent + '" stroke-width="2"/>';
      out += '<text x="' + (157 + shift) + '" y="117" text-anchor="middle" font-size="13" font-weight="800" fill="' + txt + '">' + (isPet ? 'HO–C(=O)–[Ar]–C=O' : 'HO–C(=O)–(CH₂)₄–C=O') + '</text>';

      // Right monomer block
      out += '<rect x="' + (485 - shift) + '" y="86" width="175" height="52" rx="10" fill="' + green + '" opacity="0.16" stroke="' + green + '" stroke-width="2"/>';
      out += '<text x="' + (572 - shift) + '" y="117" text-anchor="middle" font-size="13" font-weight="800" fill="' + txt + '">' + (isPet ? 'O–CH₂CH₂–OH' : 'NH–(CH₂)₆–NH₂') + '</text>';

      if (mechState.step === 0) {
        // Highlighted –OH and –H leaving groups
        out += '<rect x="252" y="92" width="56" height="40" rx="8" fill="' + red + '" opacity="0.18" stroke="' + red + '" stroke-width="2"/>';
        out += '<text x="280" y="117" text-anchor="middle" font-size="14" font-weight="800" fill="' + red + '">–OH</text>';
        out += '<rect x="422" y="92" width="56" height="40" rx="8" fill="' + red + '" opacity="0.18" stroke="' + red + '" stroke-width="2"/>';
        out += '<text x="450" y="117" text-anchor="middle" font-size="14" font-weight="800" fill="' + red + '">H–</text>';
        out += '<text x="365" y="117" text-anchor="middle" font-size="13" font-weight="800" fill="' + muted + '">+</text>';
        out += '<text x="380" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="' + txt + '">Two different bifunctional monomers face each other</text>';
        out += '<text x="380" y="196" text-anchor="middle" font-size="12" fill="' + muted + '">Outlined in red: the –OH and –H atoms that will leave together.</text>';
      } else if (mechState.step === 1) {
        // Water leaving upward
        out += '<line x1="252" y1="112" x2="478" y2="112" stroke="' + amber + '" stroke-width="3" stroke-dasharray="6,4"/>';
        out += '<circle cx="365" cy="60" r="24" fill="' + accent + '" opacity="0.2" stroke="' + accent + '" stroke-width="2"/>';
        out += '<text x="365" y="65" text-anchor="middle" font-size="13" font-weight="800" fill="' + accent + '">H₂O</text>';
        out += '<text x="365" y="30" text-anchor="middle" font-size="12" font-weight="800" fill="' + accent + '">↑ Small molecule released!</text>';
        out += '<text x="380" y="196" text-anchor="middle" font-size="12" fill="' + muted + '">Combining –OH + –H releases water, pulling the remaining ends together.</text>';
      } else {
        // Joined bond + H2O byproduct chip
        out += '<rect x="293" y="96" width="144" height="32" rx="8" fill="' + amber + '" opacity="0.2" stroke="' + amber + '" stroke-width="2.2"/>';
        out += '<text x="365" y="117" text-anchor="middle" font-size="12.5" font-weight="800" fill="' + amber + '">' + linkSym + '</text>';
        out += '<rect x="572" y="158" width="150" height="32" rx="99" fill="' + accent + '" opacity="0.16" stroke="' + accent + '" stroke-width="1.5"/>';
        out += '<text x="647" y="179" text-anchor="middle" font-size="12" font-weight="800" fill="' + accent + '">+ H₂O byproduct</text>';
        out += '<text x="380" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="' + green + '">Joined! Both outer ends stay reactive to grow the chain</text>';
        out += '<text x="310" y="196" text-anchor="middle" font-size="12" fill="' + muted + '">' + dc.recycle + '</text>';
      }

      if (caption) {
        caption.textContent = mechState.step === 0
          ? 'Condensation polymerization joins monomers with two different reactive ends (here ' + dc.leftLabel + ' and ' + dc.rightLabel + ').'
          : mechState.step === 1
          ? 'As the two ends meet, –OH and –H depart as a water molecule (H₂O). Notice the chain is NOT 100% of the starting atoms.'
          : dc.name + ': forms a ' + dc.linkName + '. ' + dc.recycle;
      }
    }

    svg.innerHTML = out;
  }

  if (document.getElementById('pla-mech-svg')) {
    document.querySelectorAll('[data-mech-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mechState.mode = btn.getAttribute('data-mech-mode');
        mechState.step = 0;
        renderMech();
      });
    });
    var mechSel = document.getElementById('pla-mech-variant');
    if (mechSel) mechSel.addEventListener('change', function (e) {
      mechState.variant = e.target.value;
      renderMech();
    });
    var prevBtn = document.getElementById('pla-mech-prev');
    var nextBtn = document.getElementById('pla-mech-next');
    if (prevBtn) prevBtn.addEventListener('click', function () {
      mechState.step = (mechState.step + 2) % 3;
      renderMech();
    });
    if (nextBtn) nextBtn.addEventListener('click', function () {
      mechState.step = (mechState.step + 1) % 3;
      renderMech();
    });
    if (window.SimKit) SimKit.theme.onChange(renderMech);
    renderMech();
  }

  /* ── 3. Accessible Toggle Cards (Resin Codes + Myths) ───────────── */
  document.querySelectorAll('.pla-resin-card, .pla-myth-card').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    });
  });

  /* ── 4. Density Float/Sink Recycling Sorter ─────────────────────── */
  var SORT_ITEMS = [
    { id: 'pet', name: 'Clear water bottle (PET #1)', density: 1.38, bulkDensity: 1.38, melts: true, stream: 'curbside', color: '#38bdf8',
      clue: 'Shatterproof, clear beverage bottle. Polyester chain made by condensation.',
      explain: 'PET resin (1.38 g/cm³) is denser than water, so shredded flakes sink cleanly to the bottom of the MRF sink-float tank — separating them from floating #5 caps!' },
    { id: 'pp', name: 'Soda bottle cap (PP #5)', density: 0.90, bulkDensity: 0.90, melts: true, stream: 'curbside', color: '#ef4444',
      clue: 'Tough, snap-on screw cap. Lightest widely used packaging resin.',
      explain: 'PP (0.90 g/cm³) floats on water. That is why recycling plants can shred bottles + caps together and skim caps off the surface.' },
    { id: 'hdpe', name: 'Milk jug (HDPE #2)', density: 0.95, bulkDensity: 0.95, melts: true, stream: 'curbside', color: '#e2e8f0',
      clue: 'Stiff, translucent jug with linear unbranched polyethylene chains.',
      explain: 'HDPE (0.95 g/cm³) floats on water and is one of the cleanest, easiest thermoplastics to recycle curbside.' },
    { id: 'ldpe', name: 'Grocery film bag (LDPE #4)', density: 0.92, bulkDensity: 0.92, melts: true, stream: 'film', color: '#facc15',
      clue: 'Thin, stretchy, branched polyethylene sheet — tangles spinning sorting gears.',
      explain: 'LDPE (0.92 g/cm³) floats on water, but film bags wrap around curbside sorting rollers! Bring them to special store drop-off bins instead.' },
    { id: 'pvc', name: 'White plumbing pipe (PVC #3)', density: 1.38, bulkDensity: 1.38, melts: true, stream: 'avoid', color: '#94a3b8',
      clue: 'Rigid pipe made from vinyl chloride monomers (contains heavy chlorine atoms).',
      explain: 'PVC (1.38 g/cm³) sinks right alongside PET, which makes contamination dangerous: chlorine ruins PET recycling streams and is rarely accepted curbside.' },
    { id: 'ps', name: 'Expanded foam cup (PS #6)', density: 1.05, bulkDensity: 0.06, melts: true, stream: 'avoid', color: '#f8fafc',
      clue: 'Ultralight foam cup — ~95% trapped air pockets! Solid PS resin density is 1.05 g/cm³.',
      explain: 'Trapped air makes foam float, even though solid PS resin (1.05 g/cm³) is slightly denser than water and sinks! Foam breaks into microplastics easily and is seldom recycled.' },
    { id: 'pla', name: '“Compostable” cold cup (PLA #7)', density: 1.24, bulkDensity: 1.24, melts: true, stream: 'special', color: '#22c55e',
      clue: 'Clear plant-based bioplastic cup stamped #7 OTHER / PLA.',
      explain: 'PLA (1.24 g/cm³) sinks in water. Never toss it in curbside recycling (it contaminates PET!). It needs ~58–60 °C industrial composting facilities to break down rapidly.' },
    { id: 'bakelite', name: 'Vintage kettle handle (Bakelite)', density: 1.30, bulkDensity: 1.30, melts: false, stream: 'avoid', color: '#78350f',
      clue: 'Hard, heat-resistant black handle from a stovetop kettle. Try the 200 °C heat test!',
      explain: 'Bakelite (1.30 g/cm³) sinks and is a covalently cross-linked thermoset: it stays rock-hard at 200 °C instead of melting, so it cannot be mechanically recycled.' }
  ];

  var tankCanvas = document.getElementById('pla-tank-canvas');
  var tankSurface = null;
  var tankLoop = null;
  var sorter = {
    itemIdx: 0,
    dropped: false,
    y: 26,
    vy: 0,
    heatTest: false,
    score: 0,
    answered: {}
  };

  function currentItem() { return SORT_ITEMS[sorter.itemIdx]; }

  function updateSorterUI(resetMsg) {
    var item = currentItem();
    var nameEl = document.getElementById('pla-sort-name');
    var clueEl = document.getElementById('pla-sort-clue');
    var scoreEl = document.getElementById('pla-sort-score');
    var heatBtn = document.getElementById('pla-sort-heat-btn');
    if (nameEl) nameEl.textContent = item.name;
    if (clueEl) clueEl.textContent = item.clue;
    if (scoreEl) scoreEl.textContent = sorter.score + ' / ' + SORT_ITEMS.length + ' sorted';
    if (heatBtn) {
      heatBtn.setAttribute('aria-pressed', sorter.heatTest ? 'true' : 'false');
      heatBtn.textContent = sorter.heatTest ? '🔥 Heat Test On (200 °C)' : '🔥 Test at 200 °C';
    }
    if (resetMsg) {
      var fb = document.getElementById('pla-sort-fb');
      if (fb) {
        fb.className = 'pla-sorter-fb';
        fb.textContent = 'Predict whether this sample floats or sinks in water (ρ = 1.00 g/cm³), choose its end-of-life stream, then drop it in the tank.';
      }
    }
  }

  function drawTank(dt) {
    if (!tankSurface) return;
    var ctx = tankSurface.ctx;
    var W = tankSurface.width;
    var H = tankSurface.height;
    var p = palette();
    var waterTopY = 74;
    var bottomY = H - 22;
    var item = currentItem();

    if (sorter.dropped) {
      var targetY = item.bulkDensity < 1.0
        ? waterTopY + (item.bulkDensity < 0.2 ? -6 : 6)
        : bottomY - 12;
      var k = 14, damp = 0.86;
      var force = (targetY - sorter.y) * k;
      sorter.vy = (sorter.vy + force * dt) * damp;
      sorter.y += sorter.vy * dt * 6;
      if (sorter.y > bottomY - 10) { sorter.y = bottomY - 10; sorter.vy *= -0.25; }
    } else {
      sorter.y = 32;
      sorter.vy = 0;
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    // Tank walls
    var tx = 28, tw = W - 56;
    var wg = ctx.createLinearGradient(0, waterTopY, 0, bottomY);
    wg.addColorStop(0, p.waterTop);
    wg.addColorStop(1, p.waterBot);
    ctx.fillStyle = wg;
    ctx.fillRect(tx, waterTopY, tw, bottomY - waterTopY);

    ctx.strokeStyle = p.waterLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, waterTopY);
    ctx.lineTo(tx + tw, waterTopY);
    ctx.stroke();

    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, 52); ctx.lineTo(tx, bottomY); ctx.lineTo(tx + tw, bottomY); ctx.lineTo(tx + tw, 52);
    ctx.stroke();

    // Water density label
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.muted;
    ctx.textAlign = 'left';
    ctx.fillText('Water: ρ = 1.00 g/cm³', tx + 8, waterTopY + 18);

    // Draw sample flake/piece
    var sx = W / 2, sy = sorter.y;
    ctx.save();
    ctx.translate(sx, sy);
    if (sorter.heatTest && item.melts) {
      // Softened/droopy thermoplastic blob
      ctx.fillStyle = item.color;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = item.color;
      ctx.strokeStyle = sorter.heatTest ? '#15803d' : (p.dark ? '#e2e8f0' : '#334155');
      ctx.lineWidth = sorter.heatTest ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.roundRect(-18, -11, 36, 22, 6);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // Status label
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.text;
    ctx.textAlign = 'center';
    if (sorter.dropped) {
      var resLabel = item.bulkDensity < 1.0 ? 'FLOATS' : 'SINKS';
      var extra = item.id === 'ps' ? ' (foam: air-filled! solid resin = 1.05)' : ' (ρ = ' + item.density.toFixed(2) + ' g/cm³)';
      ctx.fillText(resLabel + extra, W / 2, H - 6);
    } else {
      ctx.fillText('Ready to drop sample', W / 2, H - 6);
    }

    if (sorter.heatTest) {
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.fillStyle = item.melts ? '#d97706' : '#15803d';
      ctx.textAlign = 'right';
      ctx.fillText(item.melts ? '200 °C: softens/melts (thermoplastic)' : '200 °C: stays rigid (thermoset!)', W - 12, 20);
    }
  }

  if (tankCanvas && window.SimKit) {
    tankSurface = SimKit.canvas2d(tankCanvas, {
      height: 260,
      onResize: function () {
        if (!tankSurface) return;
        drawTank(0.016);
      }
    });
    updateSorterUI(true);
    drawTank(0.016);

    tankLoop = SimKit.loop(function (dt) { drawTank(dt); }, { el: tankCanvas, maxDt: 0.05 });
    SimKit.theme.onChange(function () { drawTank(0.016); });

    var dropBtn = document.getElementById('pla-sort-drop-btn');
    var nextSortBtn = document.getElementById('pla-sort-next-btn');
    var heatBtn = document.getElementById('pla-sort-heat-btn');
    var pickSel = document.getElementById('pla-sort-item');

    if (pickSel) {
      SORT_ITEMS.forEach(function (it, idx) {
        var opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = it.name;
        pickSel.appendChild(opt);
      });
      pickSel.addEventListener('change', function (e) {
        sorter.itemIdx = parseInt(e.target.value, 10);
        sorter.dropped = false;
        sorter.heatTest = false;
        updateSorterUI(true);
      });
    }

    if (heatBtn) {
      heatBtn.addEventListener('click', function () {
        sorter.heatTest = !sorter.heatTest;
        updateSorterUI(false);
      });
    }

    if (dropBtn) {
      dropBtn.addEventListener('click', function () {
        var fsSel = document.getElementById('pla-sort-float');
        var stSel = document.getElementById('pla-sort-stream');
        var fb = document.getElementById('pla-sort-fb');
        if (!fsSel || !stSel || !fb) return;
        var fsGuess = fsSel.value;
        var stGuess = stSel.value;
        if (!fsGuess || !stGuess) {
          fb.className = 'pla-sorter-fb err';
          fb.textContent = 'Make both predictions first (Float/Sink and best stream), then drop the sample.';
          return;
        }
        sorter.dropped = true;
        var item = currentItem();
        var actualFs = item.bulkDensity < 1.0 ? 'float' : 'sink';
        var fsOk = fsGuess === actualFs;
        var stOk = stGuess === item.stream;

        if (fsOk && stOk) {
          if (!sorter.answered[item.id]) {
            sorter.answered[item.id] = true;
            sorter.score += 1;
          }
          fb.className = 'pla-sorter-fb ok';
          fb.textContent = '✓ Spot on! ' + item.explain;
        } else {
          fb.className = 'pla-sorter-fb err';
          fb.textContent = 'Observation: it ' + actualFs.toUpperCase() + 'S! ' + item.explain;
        }
        updateSorterUI(false);
      });
    }

    if (nextSortBtn) {
      nextSortBtn.addEventListener('click', function () {
        sorter.itemIdx = (sorter.itemIdx + 1) % SORT_ITEMS.length;
        sorter.dropped = false;
        sorter.heatTest = false;
        if (pickSel) pickSel.value = String(sorter.itemIdx);
        updateSorterUI(true);
      });
    }
  }

  /* ── 5. Practice Problems with Full Explanations & Score ────────── */
  var solved = {};
  var totalProblems = document.querySelectorAll('.cl-problem[data-prob]').length;

  function updatePracticeScore() {
    var count = Object.keys(solved).length;
    var el = document.getElementById('pla-practice-score');
    if (el) el.textContent = count + ' / ' + totalProblems + ' mastered';
  }

  function revealFeedback(card, ok, msg, explain) {
    var fb = card.querySelector('.cl-feedback');
    var hint = card.querySelector('.cl-hint');
    var id = card.getAttribute('data-prob');
    if (fb) {
      fb.textContent = msg;
      fb.className = 'cl-feedback ' + (ok ? 'ok' : 'err');
    }
    if (hint) {
      hint.classList.add('show');
      if (ok && explain) {
        hint.textContent = 'Why this works: ' + explain;
      }
    }
    if (ok) {
      solved[id] = true;
      card.classList.add('is-ok');
      updatePracticeScore();
    }
  }

  document.querySelectorAll('.cl-problem[data-prob]').forEach(function (card) {
    var btn = card.querySelector('.cl-check-btn');
    var input = card.querySelector('.cl-ans-input');
    if (!btn || !input) return;

    function check() {
      var mode = card.getAttribute('data-kind');
      var ans = card.getAttribute('data-answer');
      var explain = card.getAttribute('data-explain') || '';
      if (mode === 'number') {
        var tol = parseFloat(card.getAttribute('data-tol') || '0');
        var raw = input.value.replace(/,/g, '').trim();
        var val = parseFloat(raw);
        if (isNaN(val)) {
          revealFeedback(card, false, 'Enter a number first.', explain);
          return;
        }
        var ok = Math.abs(val - parseFloat(ans)) <= tol;
        revealFeedback(card, ok, ok ? '✓ Correct!' : '✗ Check your multiplication and try again.', explain);
      } else {
        if (!input.value) {
          revealFeedback(card, false, 'Choose an answer first.', explain);
          return;
        }
        var isRight = input.value === ans;
        revealFeedback(card, isRight, isRight ? '✓ Correct!' : '✗ Not quite — read the hint below and try again.', explain);
      }
    }

    btn.addEventListener('click', check);
    if (input.tagName === 'INPUT') {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); check(); }
      });
    }
  });

  updatePracticeScore();
})();
