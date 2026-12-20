(function () {
  'use strict';

  const R = 8.314; // J / (mol·K)
  const LOG10_A = 12; // A = 1e12 s^-1
  const LOG10_LN2 = Math.log10(Math.LN2);

  const PRESETS = {
    model: {
      id: 'model',
      name: 'Model reaction',
      temp: 300,
      ea: 80,
      deltaEa: 30,
      dh: -20,
      catalystName: 'Generic catalyst',
      showIntermediate: true,
      note: 'Default classroom model (matches Section 4 & Quiz Q5).'
    },
    catalase: {
      id: 'catalase',
      name: 'H₂O₂ + catalase',
      temp: 310,
      ea: 75,
      deltaEa: 46,
      dh: -98,
      catalystName: 'Catalase enzyme',
      showIntermediate: true,
      note: '2 H₂O₂ → 2 H₂O + O₂ at body temperature (37 °C). Textbook model: 75 → 29 kJ/mol.'
    },
    endo: {
      id: 'endo',
      name: 'Endothermic step',
      temp: 350,
      ea: 90,
      deltaEa: 30,
      dh: 30,
      catalystName: 'Surface catalyst',
      showIntermediate: true,
      note: 'Endothermic reactions absorb heat (ΔH > 0) and still rely on catalysts to lower Eₐ.'
    },
    haber: {
      id: 'haber',
      name: 'Haber–Bosch (N₂ + H₂)',
      temp: 720,
      ea: 230,
      deltaEa: 140,
      dh: -92,
      catalystName: 'Promoted iron (Fe)',
      showIntermediate: true,
      note: 'N₂ + 3 H₂ ⇌ 2 NH₃ near industrial temperature (~447 °C). Strong N≡N triple bond requires high Eₐ.'
    }
  };

  const CYCLE_STEPS = [
    {
      title: '1. Free catalyst ready',
      badge: 'Cycle start',
      body: 'The enzyme’s active site is open and available. The incoming reactant (substrate) has not yet docked, so bond rearrangement still faces the full uncatalyzed barrier.'
    },
    {
      title: '2. Binding & induced fit',
      badge: 'Intermediate forms',
      body: 'The substrate enters the active site. Both the enzyme pocket and the substrate subtly adjust shape (induced fit), aligning reactive atoms and weakening target bonds.'
    },
    {
      title: '3. Transition state stabilized',
      badge: 'Lower peak (‡)',
      body: 'Charge interactions and geometry inside the pocket stabilize the unstable transition state. This creates a new, lower-energy pathway without heating the whole cell.'
    },
    {
      title: '4. Products leave, catalyst returns',
      badge: 'Regenerated',
      body: 'Products release from the active site and the enzyme snaps back to its original shape, ready to catalyze another molecule — often millions of times per second.'
    }
  ];

  const state = {
    preset: 'model',
    temp: 300,
    ea: 80,
    deltaEa: 30,
    dh: -20,
    catalystOn: false,
    showIntermediate: true,
    view: 'energy', // 'energy' | 'mb' | 'arrhenius'
    playing: true,
    cycleStep: 0,
    cycleCount: 0,
    cycleAuto: null,
    draggingArrhenius: false
  };

  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (reducedMotionQuery && reducedMotionQuery.matches) {
    state.playing = false;
  }

  const $ = id => document.getElementById(id);
  const canvas = $('cat-canvas');
  if (!canvas || !window.SimKit) return;

  // Store canvas layout bounds for Arrhenius click/drag scrubbing
  let arrBounds = null;

  // Kinetic particle system for Energy Profile view
  const particles = [];
  const MAX_PARTICLES = 18;
  let spawnTimer = 0;

  // ── Numeric helpers (log-space safe so nothing underflows to 0 or Infinity) ──
  function clampParams() {
    state.temp = Math.max(200, Math.min(800, Math.round(state.temp / 10) * 10 || 300));
    state.ea = Math.max(40, Math.min(240, state.ea));
    state.dh = Math.max(-110, Math.min(50, state.dh));
    const minCatEa = state.dh > 0 ? state.dh + 8 : 8;
    if (state.ea < minCatEa + 5) {
      state.ea = Math.min(240, minCatEa + 5);
    }
    const maxDelta = Math.max(5, state.ea - minCatEa);
    state.deltaEa = Math.max(5, Math.min(maxDelta, state.deltaEa));
    return { maxDelta, minCatEa };
  }

  function eaCat() {
    return state.ea - state.deltaEa;
  }

  function log10K(eaKj, tempK) {
    return LOG10_A - (eaKj * 1000) / (R * tempK * Math.LN10);
  }

  function log10Ratio(deltaEaKj, tempK) {
    return (deltaEaKj * 1000) / (R * tempK * Math.LN10);
  }

  function formatSciLog10(logVal) {
    if (!Number.isFinite(logVal)) return '—';
    const exp = Math.floor(logVal);
    const mant = Math.pow(10, logVal - exp);
    const mStr = mant >= 9.995 ? '1.00' : mant.toFixed(2);
    const adjExp = mant >= 9.995 ? exp + 1 : exp;
    if (adjExp >= -2 && adjExp <= 3) {
      const val = Math.pow(10, logVal);
      if (val >= 100) return Math.round(val).toLocaleString('en-US');
      if (val >= 1) return val.toPrecision(3);
      return val.toPrecision(3);
    }
    return `${mStr} × 10${toSuperscript(adjExp)}`;
  }

  function toSuperscript(n) {
    const map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
    return String(n).replace(/[0-9-]/g, ch => map[ch] || ch);
  }

  function formatRatio(logR) {
    if (logR < 0.005) return '1×';
    if (logR < 6) {
      const val = Math.pow(10, logR);
      if (val < 10) return val.toFixed(2) + '×';
      if (val < 1000) return Math.round(val).toLocaleString('en-US') + '×';
      return val.toLocaleString('en-US', { maximumSignificantDigits: 3 }) + '×';
    }
    const exp = Math.floor(logR);
    const mant = Math.pow(10, logR - exp);
    return `${mant.toFixed(2)} × 10${toSuperscript(exp)}×`;
  }

  function formatDurationFromLog10(logSec) {
    if (!Number.isFinite(logSec)) return '—';
    const sec = logSec < 300 && logSec > -300 ? Math.pow(10, logSec) : null;
    if (sec !== null) {
      if (sec < 1e-6) return (sec * 1e9).toPrecision(3) + ' ns';
      if (sec < 1e-3) return (sec * 1e6).toPrecision(3) + ' µs';
      if (sec < 1) return (sec * 1e3).toPrecision(3) + ' ms';
      if (sec < 120) return sec.toPrecision(3) + ' s';
      if (sec < 7200) return (sec / 60).toPrecision(3) + ' min';
      if (sec < 172800) return (sec / 3600).toPrecision(3) + ' h';
      if (sec < 31557600 * 2) return (sec / 86400).toPrecision(3) + ' days';
      const yr = sec / 31557600;
      if (yr < 1000) return yr.toPrecision(3) + ' yr';
      if (yr < 1e6) return (yr / 1e3).toPrecision(3) + 'k yr';
      if (yr < 1e9) return (yr / 1e6).toPrecision(3) + 'M yr';
      if (yr < 1e12) return (yr / 1e9).toPrecision(3) + 'B yr';
    }
    const logYr = logSec - Math.log10(31557600);
    const exp = Math.floor(logYr);
    const mant = Math.pow(10, logYr - exp);
    return `${mant.toFixed(1)} × 10${toSuperscript(exp)} yr`;
  }

  // Complementary error function approximation (Abramowitz & Stegun 7.1.26, max err ~1.5e-7)
  function erfc(x) {
    const z = Math.abs(x);
    const t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(
      -z * z - 1.26551223 +
      t * (1.00002368 +
      t * (0.37409196 +
      t * (0.09678418 +
      t * (-0.18628806 +
      t * (0.27886807 +
      t * (-1.13520398 +
      t * (1.48851587 +
      t * (-0.82215223 +
      t * 0.17087277))))))))
    );
    return x >= 0 ? r : 2 - r;
  }

  // Exact 3D Maxwell-Boltzmann tail fraction P(E >= Ea)
  function mbTailFraction(eaKj, tempK) {
    const rt = (R * tempK) / 1000;
    const x = eaKj / rt;
    if (x > 650) return 0;
    return erfc(Math.sqrt(x)) + 2 * Math.sqrt(x / Math.PI) * Math.exp(-x);
  }

  function formatPercent(frac) {
    if (frac <= 0) return '< 10⁻²⁰%';
    const pct = frac * 100;
    if (pct >= 1) return pct.toFixed(1) + '%';
    if (pct >= 0.01) return pct.toFixed(3) + '%';
    const logP = Math.log10(pct);
    const exp = Math.floor(logP);
    const mant = Math.pow(10, logP - exp);
    return `${mant.toFixed(2)} × 10${toSuperscript(exp)}%`;
  }

  // ── Theme palette helper ──
  function palette() {
    const root = document.documentElement;
    const lighting = root.getAttribute('data-lighting');
    const theme = root.getAttribute('data-theme');
    const base = SimKit.theme.colors();
    const isDark =
      lighting === 'night' ||
      theme === 'night' ||
      theme === 'vaporwave' ||
      theme === 'bark' ||
      isColorDark(base.bg);

    if (isDark) {
      return {
        isDark: true,
        bg: '#161b22',
        plotBg: '#0f141b',
        grid: 'rgba(226, 232, 240, 0.10)',
        axis: 'rgba(226, 232, 240, 0.45)',
        text: '#f1f5f9',
        muted: '#94a3b8',
        uncat: '#fb7185',
        uncatSoft: 'rgba(251, 113, 133, 0.22)',
        cat: '#34d399',
        catSoft: 'rgba(52, 211, 153, 0.22)',
        amber: '#fbbf24',
        amberSoft: 'rgba(251, 191, 36, 0.18)',
        dh: '#60a5fa',
        badgeBg: 'rgba(15, 20, 27, 0.90)',
        border: 'rgba(148, 163, 184, 0.25)'
      };
    }
    return {
      isDark: false,
      bg: '#fbfcfe',
      plotBg: '#f4f7fb',
      grid: 'rgba(15, 23, 42, 0.08)',
      axis: 'rgba(15, 23, 42, 0.45)',
      text: '#0f172a',
      muted: '#475569',
      uncat: '#be123c',
      uncatSoft: 'rgba(190, 18, 60, 0.14)',
      cat: '#047857',
      catSoft: 'rgba(4, 120, 87, 0.15)',
      amber: '#b45309',
      amberSoft: 'rgba(180, 83, 9, 0.14)',
      dh: '#1d4ed8',
      badgeBg: 'rgba(255, 255, 255, 0.94)',
      border: 'rgba(15, 23, 42, 0.12)'
    };
  }

  function isColorDark(str) {
    if (!str) return false;
    const hex = str.match(/^#([0-9a-f]{6})$/i);
    if (hex) {
      const n = parseInt(hex[1], 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
    }
    const rgb = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (rgb) {
      return (0.299 * +rgb[1] + 0.587 * +rgb[2] + 0.114 * +rgb[3]) < 128;
    }
    return false;
  }

  // ── Energy profile geometry ──
  function cubicBezierY(t, p0, p1, p2, p3) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }

  function energyAt(u, barrier, dh, twoStep) {
    // Reactants plateau: [0, 0.14], Products plateau: [0.86, 1.0]
    if (u <= 0.14) return 0;
    if (u >= 0.86) return dh;
    const s = (u - 0.14) / 0.72; // 0..1

    if (!twoStep) {
      if (s <= 0.5) {
        const t = s * 2;
        return cubicBezierY(t, 0, 0, barrier, barrier);
      }
      const t = (s - 0.5) * 2;
      return cubicBezierY(t, barrier, barrier, dh, dh);
    }

    // Two-step catalyzed pathway with intermediate valley
    const dip = Math.max(dh + 6, Math.min(barrier * 0.56, barrier - 10));
    const peak2 = Math.max(dip + 6, barrier * 0.86);
    if (s <= 0.34) {
      const t = s / 0.34;
      return cubicBezierY(t, 0, 0, barrier, barrier);
    }
    if (s <= 0.50) {
      const t = (s - 0.34) / 0.16;
      return cubicBezierY(t, barrier, barrier, dip, dip);
    }
    if (s <= 0.66) {
      const t = (s - 0.50) / 0.16;
      return cubicBezierY(t, dip, dip, peak2, peak2);
    }
    const t = (s - 0.66) / 0.34;
    return cubicBezierY(t, peak2, peak2, dh, dh);
  }

  function niceGridStep(span) {
    const rough = span / 5;
    const choices = [10, 20, 25, 40, 50, 100];
    for (const c of choices) {
      if (rough <= c) return c;
    }
    return 100;
  }

  function drawPill(ctx, text, cx, cy, bg, fg, border, align = 'center', font = '700 11.5px system-ui, -apple-system, sans-serif') {
    ctx.save();
    ctx.font = font;
    const padX = 7;
    const w = ctx.measureText(text).width + padX * 2;
    const h = 21;
    let x = cx - w / 2;
    if (align === 'left') x = cx;
    if (align === 'right') x = cx - w;
    const y = cy - h / 2;

    ctx.beginPath();
    roundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawDoubleArrow(ctx, x, y1, y2, color, dash = []) {
    const top = Math.min(y1, y2);
    const bot = Math.max(y1, y2);
    if (bot - top < 8) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.75;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x, top + 5);
    ctx.lineTo(x, bot - 5);
    ctx.stroke();
    ctx.setLineDash([]);
    // Top arrowhead
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x - 4, top + 7);
    ctx.lineTo(x + 4, top + 7);
    ctx.closePath();
    ctx.fill();
    // Bottom arrowhead
    ctx.beginPath();
    ctx.moveTo(x, bot);
    ctx.lineTo(x - 4, bot - 7);
    ctx.lineTo(x + 4, bot - 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ── Particle system (visually illustrates crossing vs bouncing) ──
  function spawnParticle() {
    if (particles.length >= MAX_PARTICLES) return;
    const cat = state.catalystOn;
    // Choose a lane: when catalyst is ON, mix catalyzed and uncatalyzed particles so both are visible
    const lane = cat ? (Math.random() < 0.65 ? 'cat' : 'uncat') : 'uncat';
    const barrier = lane === 'cat' ? eaCat() : state.ea;
    const temp = state.temp;
    // Log-compressed probability for visual pedagogy (keeps high-barrier particles mostly bouncing while lower barrier crosses briskly)
    const rt = (R * temp) / 1000;
    const pCrossRaw = Math.exp(-barrier / (rt * 9.5)); // compressed visual scale
    const pCross = Math.max(lane === 'cat' ? 0.42 : 0.08, Math.min(0.95, pCrossRaw));
    const willCross = Math.random() < pCross;

    particles.push({
      lane,
      u: 0.03,
      dir: 1,
      speed: 0.24 + (temp / 800) * 0.24 + Math.random() * 0.06,
      willCross,
      turnU: lane === 'cat' && state.showIntermediate ? 0.28 + Math.random() * 0.08 : 0.36 + Math.random() * 0.09,
      flash: 0,
      radius: 4.2 + Math.random() * 1.1
    });
  }

  function stepParticles(dt) {
    if (!state.playing || state.view !== 'energy') return;
    spawnTimer -= dt;
    const rate = state.catalystOn ? 0.32 : 0.48;
    if (spawnTimer <= 0) {
      spawnParticle();
      spawnTimer = rate * (0.75 + Math.random() * 0.5);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.u += p.dir * p.speed * dt;
      if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 2.2);

      if (!p.willCross && p.dir === 1 && p.u >= p.turnU) {
        p.dir = -1;
        p.flash = 0.7;
      }

      const peakU = p.lane === 'cat' && state.showIntermediate ? 0.385 : 0.5;
      if (p.willCross && Math.abs(p.u - peakU) < 0.025 && p.flash === 0) {
        p.flash = 1;
      }

      if (p.u > 0.99 || p.u < 0.01) {
        particles.splice(i, 1);
      }
    }
  }

  // ── Draw Tab 1: Energy Profile ──
  function drawEnergyProfile(ctx, w, h, p) {
    const isNarrow = w < 560;
    const padL = isNarrow ? 44 : 58, padR = isNarrow ? 16 : 26, padT = isNarrow ? 56 : 42, padB = 46;
    const plotW = Math.max(100, w - padL - padR);
    const plotH = Math.max(100, h - padT - padB);

    const ea = state.ea;
    const catEa = eaCat();
    const dh = state.dh;
    const minE = Math.min(0, dh) - 18;
    const maxE = Math.max(ea, dh + 20, 40) + 26;
    const span = maxE - minE;

    const xOf = u => padL + u * plotW;
    const yOf = e => padT + ((maxE - e) / span) * plotH;

    // Plot background panel
    ctx.fillStyle = p.plotBg;
    ctx.beginPath();
    roundRect(ctx, padL, padT, plotW, plotH, 8);
    ctx.fill();

    // Horizontal gridlines
    const step = niceGridStep(span);
    const startTick = Math.ceil(minE / step) * step;
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let e = startTick; e <= maxE; e += step) {
      const yy = yOf(e);
      ctx.strokeStyle = e === 0 ? p.axis : p.grid;
      ctx.lineWidth = e === 0 ? 1.2 : 1;
      ctx.setLineDash(e === 0 ? [4, 4] : []);
      ctx.beginPath();
      ctx.moveTo(padL, yy);
      ctx.lineTo(padL + plotW, yy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = p.muted;
      ctx.fillText(String(e), padL - 9, yy);
    }

    // Reference level dashes for Reactants (0) and Products (ΔH)
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(xOf(0.14), yOf(0));
    ctx.lineTo(xOf(0.92), yOf(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xOf(0.08), yOf(dh));
    ctx.lineTo(xOf(0.86), yOf(dh));
    ctx.stroke();
    ctx.setLineDash([]);

    // Axes
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = p.text;
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(isNarrow ? 'Energy (kJ/mol)' : 'Potential Energy (kJ/mol)', padL, 18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(isNarrow ? 'Reaction Coordinate →' : 'Reaction Coordinate  →  (progress, not time)', padL + plotW / 2, h - 14);

    // Legend (offset left on desktop so floating fullscreen button never overlaps it)
    ctx.save();
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    const legY = isNarrow ? 39 : 18;
    const legRight = isNarrow ? padL + 225 : padL + plotW - 44;
    if (isNarrow) {
      ctx.textAlign = 'left';
      // Uncatalyzed
      ctx.strokeStyle = p.uncat;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, legY);
      ctx.lineTo(padL + 20, legY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = p.uncat;
      ctx.fillText('Uncatalyzed', padL + 25, legY);

      if (state.catalystOn) {
        const x2 = padL + 108;
        ctx.strokeStyle = p.cat;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x2, legY);
        ctx.lineTo(x2 + 20, legY);
        ctx.stroke();
        ctx.fillStyle = p.cat;
        ctx.fillText('Catalyzed', x2 + 25, legY);
      }
    } else {
      ctx.textAlign = 'right';
      if (state.catalystOn) {
        // Catalyzed legend
        ctx.fillStyle = p.cat;
        ctx.fillText('Catalyzed', legRight, legY);
        ctx.strokeStyle = p.cat;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(legRight - 60, legY);
        ctx.lineTo(legRight - 82, legY);
        ctx.stroke();

        // Uncatalyzed legend
        ctx.fillStyle = p.uncat;
        ctx.fillText('Uncatalyzed', legRight - 96, legY);
        ctx.strokeStyle = p.uncat;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(legRight - 168, legY);
        ctx.lineTo(legRight - 190, legY);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = p.uncat;
        ctx.fillText('Uncatalyzed route', legRight, legY);
        ctx.strokeStyle = p.uncat;
        ctx.lineWidth = 2.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(legRight - 106, legY);
        ctx.lineTo(legRight - 130, legY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();

    // Sample & draw curve helper
    function drawCurve(barrier, twoStep, color, lineWidth, dash) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      const samples = 140;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const yy = yOf(energyAt(u, barrier, dh, twoStep));
        const xx = xOf(u);
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Soft shaded gap between curves when catalyst ON
    if (state.catalystOn) {
      ctx.save();
      ctx.fillStyle = p.catSoft;
      ctx.beginPath();
      const samples = 100;
      for (let i = 0; i <= samples; i++) {
        const u = 0.14 + (i / samples) * 0.72;
        const xx = xOf(u);
        const yy = yOf(energyAt(u, ea, dh, false));
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      for (let i = samples; i >= 0; i--) {
        const u = 0.14 + (i / samples) * 0.72;
        const xx = xOf(u);
        const yy = yOf(energyAt(u, catEa, dh, state.showIntermediate));
        ctx.lineTo(xx, yy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Uncatalyzed curve
    drawCurve(ea, false, p.uncat, 3, [7, 5]);

    // Catalyzed curve
    if (state.catalystOn) {
      drawCurve(catEa, state.showIntermediate, p.cat, 3.6, []);
    }

    // Animated molecules moving along curves
    if (state.playing || particles.length > 0) {
      for (const pt of particles) {
        if (pt.lane === 'cat' && !state.catalystOn) continue;
        const barrier = pt.lane === 'cat' ? catEa : ea;
        const twoStep = pt.lane === 'cat' && state.showIntermediate;
        const px = xOf(pt.u);
        const py = yOf(energyAt(pt.u, barrier, dh, twoStep)) - 6;

        ctx.save();
        if (pt.flash > 0) {
          ctx.beginPath();
          ctx.arc(px, py, pt.radius + 7 * pt.flash, 0, Math.PI * 2);
          ctx.fillStyle = pt.willCross
            ? (pt.lane === 'cat' ? p.catSoft : p.amberSoft)
            : p.uncatSoft;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px, py, pt.radius, 0, Math.PI * 2);
        ctx.fillStyle = pt.lane === 'cat' ? p.cat : p.uncat;
        ctx.fill();
        ctx.strokeStyle = p.isDark ? '#0f141b' : '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Transition state markers (‡)
    const peakUncatX = xOf(0.5);
    const peakUncatY = yOf(ea);
    ctx.beginPath();
    ctx.arc(peakUncatX, peakUncatY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = p.uncat;
    ctx.fill();
    drawPill(ctx, `‡ Uncatalyzed: ${ea} kJ/mol`, peakUncatX, Math.max(padT + 14, peakUncatY - 18), p.badgeBg, p.uncat, p.uncat);

    // Uncatalyzed Ea vertical arrow
    drawDoubleArrow(ctx, xOf(0.30), yOf(0), yOf(ea), p.uncat, []);
    drawPill(ctx, `Eₐ = ${ea}`, xOf(0.285), (yOf(0) + yOf(ea)) / 2, p.badgeBg, p.uncat, p.border, 'right', '700 11px system-ui, -apple-system, sans-serif');

    // Catalyzed markers & arrows
    if (state.catalystOn) {
      const cPeakU = state.showIntermediate ? 0.385 : 0.5;
      const cPeakX = xOf(cPeakU);
      const cPeakY = yOf(catEa);
      ctx.beginPath();
      ctx.arc(cPeakX, cPeakY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = p.cat;
      ctx.fill();

      // Arrow for Ea,cat
      drawDoubleArrow(ctx, xOf(0.415), yOf(0), yOf(catEa), p.cat, []);
      if (state.showIntermediate) {
        const dipVal = Math.max(dh + 6, Math.min(catEa * 0.56, catEa - 10));
        // Put Ea,cat pill above the catalyzed peak (clear of intermediate dip & curve)
        drawPill(
          ctx,
          isNarrow ? `cat: ${catEa}` : `Eₐ,cat = ${catEa} kJ/mol`,
          isNarrow ? cPeakX - 4 : cPeakX,
          Math.max(padT + 14, cPeakY - 19),
          p.badgeBg,
          p.cat,
          p.cat,
          isNarrow ? 'right' : 'center',
          '700 11px system-ui, -apple-system, sans-serif'
        );
        // Put intermediate label cleanly inside/below valley
        const interY = yOf(dipVal) + 15;
        drawPill(ctx, 'intermediate', xOf(0.5), interY, p.badgeBg, p.cat, null, 'center', '700 10.5px system-ui, -apple-system, sans-serif');
      } else {
        drawPill(
          ctx,
          isNarrow ? `cat: ${catEa}` : `Eₐ,cat = ${catEa} kJ/mol`,
          xOf(0.5),
          Math.min(yOf(0) - 16, yOf(catEa) + 22),
          p.badgeBg,
          p.cat,
          p.cat,
          'center',
          '700 11px system-ui, -apple-system, sans-serif'
        );
      }

      // ΔEa reduction arrow between peaks
      drawDoubleArrow(ctx, xOf(0.59), yOf(ea), yOf(catEa), p.amber, [2, 2]);
      drawPill(
        ctx,
        isNarrow ? `−${state.deltaEa}` : `−${state.deltaEa} kJ/mol`,
        xOf(0.605),
        (yOf(ea) + yOf(catEa)) / 2,
        p.badgeBg,
        p.amber,
        p.amber,
        'left',
        '700 11px system-ui, -apple-system, sans-serif'
      );
    }

    // ΔH double-headed arrow (unchanged!)
    if (Math.abs(dh) >= 8) {
      const dhX = xOf(0.905);
      drawDoubleArrow(ctx, dhX, yOf(0), yOf(dh), p.dh, []);
      const sign = dh > 0 ? '+' : '−';
      const label = state.catalystOn
        ? `ΔH = ${sign}${Math.abs(dh)} (same)`
        : `ΔH = ${sign}${Math.abs(dh)} kJ/mol`;
      drawPill(ctx, label, dhX - 8, (yOf(0) + yOf(dh)) / 2, p.badgeBg, p.dh, p.dh, 'right', '700 11px system-ui, -apple-system, sans-serif');
    }

    // Reactants / Products plateau labels (carefully kept inside the plot)
    const rLabelY = yOf(0) + 16 > padT + plotH - 12 ? yOf(0) - 16 : yOf(0) + 16;
    const pLabelY = yOf(dh) + 16 > padT + plotH - 12 ? yOf(dh) - 16 : yOf(dh) + 16;
    ctx.font = '700 11.5px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = p.text;
    ctx.textAlign = 'left';
    ctx.fillText('Reactants (0)', xOf(0.02), rLabelY);
    ctx.textAlign = 'right';
    ctx.fillText(`Products (${dh > 0 ? '+' : ''}${dh})`, xOf(0.98), pLabelY);

    // Honest visual note inside bottom-left (desktop only — full note is right below on mobile)
    if (state.playing && !isNarrow) {
      ctx.font = '500 10px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = p.muted;
      ctx.textAlign = 'left';
      ctx.fillText('Particle flux is log-scaled for clarity; table shows exact Arrhenius rates.', padL + 8, padT + plotH - 10);
    }
  }

  // ── Draw Tab 2: Maxwell-Boltzmann Thermal Energy Distribution ──
  function drawMaxwellBoltzmann(ctx, w, h, p) {
    const isNarrow = w < 560;
    const padL = isNarrow ? 44 : 58, padR = isNarrow ? 16 : 26, padT = isNarrow ? 56 : 42, padB = 46;
    const plotW = Math.max(100, w - padL - padR);
    const plotH = Math.max(100, h - padT - padB);

    const rt = (R * state.temp) / 1000; // kJ/mol
    const ea = state.ea;
    const catEa = eaCat();
    // Show enough range so Ea sits clearly on the chart while keeping the thermal hump readable
    const maxE = Math.max(ea * 1.25, rt * 7.5, 45);

    const xOf = e => padL + (e / maxE) * plotW;

    // Peak occurs at E = 0.5 * RT
    function f(e) {
      if (e <= 0) return 0;
      return 2 * Math.sqrt(e / Math.PI) * Math.pow(rt, -1.5) * Math.exp(-e / rt);
    }
    const peakVal = f(0.5 * rt);
    const maxF = peakVal * 1.18;
    const yOf = val => padT + plotH - (val / maxF) * (plotH - 16);

    // Plot background
    ctx.fillStyle = p.plotBg;
    ctx.beginPath();
    roundRect(ctx, padL, padT, plotW, plotH, 8);
    ctx.fill();

    // Vertical gridlines
    const step = niceGridStep(maxE);
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let e = 0; e <= maxE; e += step) {
      const xx = xOf(e);
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xx, padT);
      ctx.lineTo(xx, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.fillText(String(e), xx, padT + plotH + 7);
    }

    // Shaded region: E >= Ea,cat (when catalyst ON)
    function fillTail(startE, fillColor) {
      const sE = Math.max(0, Math.min(maxE, startE));
      ctx.save();
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(xOf(sE), padT + plotH);
      const samples = 120;
      for (let i = 0; i <= samples; i++) {
        const e = sE + (i / samples) * (maxE - sE);
        ctx.lineTo(xOf(e), yOf(f(e)));
      }
      ctx.lineTo(xOf(maxE), padT + plotH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (state.catalystOn) {
      fillTail(catEa, p.catSoft);
    }
    fillTail(ea, p.uncatSoft);

    // Distribution curve
    ctx.save();
    ctx.strokeStyle = p.dh;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const samples = 200;
    for (let i = 0; i <= samples; i++) {
      const e = (i / samples) * maxE;
      const xx = xOf(e);
      const yy = yOf(f(e));
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    // Threshold line: Uncatalyzed Ea
    const eaX = xOf(ea);
    ctx.save();
    ctx.strokeStyle = p.uncat;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(eaX, padT + 6);
    ctx.lineTo(eaX, padT + plotH);
    ctx.stroke();
    ctx.restore();

    // Threshold line: Catalyzed Ea,cat
    if (state.catalystOn) {
      const cX = xOf(catEa);
      ctx.save();
      ctx.strokeStyle = p.cat;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cX, padT + 6);
      ctx.lineTo(cX, padT + plotH);
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, `Eₐ,cat = ${catEa}`, cX, padT + 48, p.badgeBg, p.cat, p.cat, 'center', '700 11px system-ui, -apple-system, sans-serif');
    }

    drawPill(ctx, `Eₐ = ${ea}`, eaX, padT + 22, p.badgeBg, p.uncat, p.uncat, 'center', '700 11px system-ui, -apple-system, sans-serif');

    // Fraction readout box top-right
    const fracUncat = mbTailFraction(ea, state.temp);
    const fracCat = mbTailFraction(catEa, state.temp);
    const boxW = 228;
    const boxH = state.catalystOn ? 62 : 42;
    const boxX = padL + plotW - boxW - 10;
    const boxY = padT + 74;
    ctx.save();
    ctx.fillStyle = p.badgeBg;
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    roundRect(ctx, boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.uncat;
    ctx.fillText(`Molecules ≥ Eₐ:  ${formatPercent(fracUncat)}`, boxX + 10, boxY + 20);
    if (state.catalystOn) {
      ctx.fillStyle = p.cat;
      ctx.fillText(`Molecules ≥ Eₐ,cat:  ${formatPercent(fracCat)}`, boxX + 10, boxY + 42);
    }
    ctx.restore();

    // Average thermal energy marker (1.5 RT)
    const avgE = 1.5 * rt;
    if (avgE < maxE - 2) {
      ctx.save();
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(xOf(avgE), yOf(f(avgE)));
      ctx.lineTo(xOf(avgE), padT + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      drawPill(ctx, `Avg = ${avgE.toFixed(1)} kJ/mol`, xOf(avgE) + 8, padT + plotH - 22, p.badgeBg, p.amber, p.border, 'left', '700 10.5px system-ui, -apple-system, sans-serif');
    }

    // Axes
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Titles
    ctx.fillStyle = p.text;
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`Maxwell–Boltzmann Energy Distribution at T = ${state.temp} K (${Math.round(state.temp - 273.15)} °C)`, padL, 22);
    ctx.textAlign = 'center';
    ctx.fillText('Molecular Kinetic Energy E (kJ/mol)', padL + plotW / 2, h - 10);
    ctx.save();
    ctx.translate(18, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Fraction of molecules', 0, 0);
    ctx.restore();
  }

  // ── Draw Tab 3: Arrhenius Plot (ln k vs 1000/T) ──
  function drawArrheniusPlot(ctx, w, h, p) {
    const padL = 62, padR = 26, padT = 38, padB = 46;
    const plotW = Math.max(100, w - padL - padR);
    const plotH = Math.max(100, h - padT - padB);

    const minInvT = 1000 / 800; // 1.25 K^-1
    const maxInvT = 1000 / 200; // 5.00 K^-1
    arrBounds = { padL, plotW, minInvT, maxInvT };

    const ea = state.ea;
    const catEa = eaCat();
    const lnA = Math.log(1e12);
    const lnK = (eKj, invT) => lnA - (eKj * invT) / R;

    const minY = Math.min(lnK(ea, maxInvT), -10) - 3;
    const maxY = lnA + 2;
    const xOf = invT => padL + ((invT - minInvT) / (maxInvT - minInvT)) * plotW;
    const yOf = val => padT + ((maxY - val) / (maxY - minY)) * plotH;

    // Background
    ctx.fillStyle = p.plotBg;
    ctx.beginPath();
    roundRect(ctx, padL, padT, plotW, plotH, 8);
    ctx.fill();

    // Horizontal grid
    const yStep = niceGridStep(maxY - minY);
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let yv = Math.ceil(minY / yStep) * yStep; yv <= maxY; yv += yStep) {
      const yy = yOf(yv);
      ctx.strokeStyle = yv === 0 ? p.axis : p.grid;
      ctx.lineWidth = yv === 0 ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(padL, yy);
      ctx.lineTo(padL + plotW, yy);
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.fillText(String(yv), padL - 9, yy);
    }

    // Vertical grid at reference temperatures
    const refTemps = [800, 600, 450, 350, 300, 250, 200];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const T of refTemps) {
      const xx = xOf(1000 / T);
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xx, padT);
      ctx.lineTo(xx, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.fillText(`${T}K`, xx, padT + plotH + 6);
    }

    // Plot lines
    ctx.save();
    ctx.strokeStyle = p.uncat;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(xOf(minInvT), yOf(lnK(ea, minInvT)));
    ctx.lineTo(xOf(maxInvT), yOf(lnK(ea, maxInvT)));
    ctx.stroke();
    ctx.restore();

    if (state.catalystOn) {
      ctx.save();
      ctx.strokeStyle = p.cat;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(xOf(minInvT), yOf(lnK(catEa, minInvT)));
      ctx.lineTo(xOf(maxInvT), yOf(lnK(catEa, maxInvT)));
      ctx.stroke();
      ctx.restore();
    }

    // Current T vertical guide + markers
    const curInvT = 1000 / state.temp;
    const cx = xOf(curInvT);
    const yUncat = yOf(lnK(ea, curInvT));
    const yCat = yOf(lnK(catEa, curInvT));

    ctx.save();
    ctx.strokeStyle = p.amber;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, padT);
    ctx.lineTo(cx, padT + plotH);
    ctx.stroke();
    ctx.restore();

    if (state.catalystOn) {
      drawDoubleArrow(ctx, cx, yCat, yUncat, p.amber, []);
      const gap = lnK(catEa, curInvT) - lnK(ea, curInvT);
      const pillAlign = cx > padL + plotW * 0.65 ? 'right' : 'left';
      const offset = pillAlign === 'left' ? 10 : -10;
      drawPill(ctx, `Δln k = +${gap.toFixed(1)}`, cx + offset, (yCat + yUncat) / 2, p.badgeBg, p.amber, p.amber, pillAlign, '700 11px system-ui, -apple-system, sans-serif');

      ctx.beginPath();
      ctx.arc(cx, yCat, 6, 0, Math.PI * 2);
      ctx.fillStyle = p.cat;
      ctx.fill();
      ctx.strokeStyle = p.isDark ? '#0f141b' : '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, yUncat, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.uncat;
    ctx.fill();
    ctx.strokeStyle = p.isDark ? '#0f141b' : '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Axes
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Titles
    ctx.fillStyle = p.text;
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Arrhenius Plot:  ln(k) = ln(A) − Eₐ / RT   (drag to scrub T)', padL, 22);
    ctx.textAlign = 'center';
    ctx.fillText('1000 / T  (K⁻¹)   ← hotter left · colder right →', padL + plotW / 2, h - 10);
    ctx.save();
    ctx.translate(18, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('ln(k / s⁻¹)', 0, 0);
    ctx.restore();
  }

  function draw() {
    const ctx = sim.ctx;
    const w = sim.width;
    const h = sim.height;
    const p = palette();

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    if (state.view === 'mb') {
      drawMaxwellBoltzmann(ctx, w, h, p);
    } else if (state.view === 'arrhenius') {
      drawArrheniusPlot(ctx, w, h, p);
    } else {
      drawEnergyProfile(ctx, w, h, p);
    }
  }

  // ── Canvas setup & loop ──
  let ready = false;
  const sim = SimKit.canvas2d(canvas, {
    height: 360,
    onResize: () => {
      if (ready) draw();
    }
  });
  ready = true;

  // Interactive scrub on Arrhenius plot
  function scrubArrhenius(evt) {
    if (state.view !== 'arrhenius' || !arrBounds) return;
    const rect = canvas.getBoundingClientRect();
    const x = evt.clientX - rect.left;
    const frac = Math.max(0, Math.min(1, (x - arrBounds.padL) / arrBounds.plotW));
    const invT = arrBounds.minInvT + frac * (arrBounds.maxInvT - arrBounds.minInvT);
    const t = Math.round((1000 / invT) / 10) * 10;
    state.temp = Math.max(200, Math.min(800, t));
    updateUI();
  }

  canvas.addEventListener('pointerdown', evt => {
    if (state.view !== 'arrhenius') return;
    state.draggingArrhenius = true;
    canvas.setPointerCapture && canvas.setPointerCapture(evt.pointerId);
    scrubArrhenius(evt);
  });
  canvas.addEventListener('pointermove', evt => {
    if (state.view === 'arrhenius') {
      canvas.style.cursor = state.draggingArrhenius ? 'grabbing' : 'ew-resize';
    } else {
      canvas.style.cursor = 'default';
    }
    if (state.draggingArrhenius) scrubArrhenius(evt);
  });
  const endDrag = () => { state.draggingArrhenius = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // ── Sync DOM controls and readouts ──
  function setVal(id, val) {
    const el = $(id);
    if (el) el.value = String(val);
  }
  function setText(id, txt) {
    const el = $(id);
    if (el) el.textContent = txt;
  }

  function updateUI() {
    const { maxDelta } = clampParams();
    const cEa = eaCat();
    const tempC = Math.round(state.temp - 273.15);

    const logKNo = log10K(state.ea, state.temp);
    const logKYes = log10K(cEa, state.temp);
    const logRatio = log10Ratio(state.deltaEa, state.temp);
    const logHalfNo = LOG10_LN2 - logKNo;
    const logHalfYes = LOG10_LN2 - logKYes;

    // Update slider bounds and values (both inline & sidebar panel)
    for (const prefix of ['cat-inline-', 'cat-']) {
      setVal(prefix + 't-slider', state.temp);
      setVal(prefix + 'ea-slider', state.ea);
      const dSlider = $(prefix + 'delta-slider');
      if (dSlider) {
        dSlider.max = String(maxDelta);
        dSlider.value = String(state.deltaEa);
      }
      setVal(prefix + 'dh-slider', state.dh);
    }

    const tLabel = `${state.temp} K (${tempC} °C)`;
    setText('cat-t-val', tLabel);
    setText('cat-inline-t-val', tLabel);
    setText('cat-ea-val', `${state.ea} kJ/mol`);
    setText('cat-inline-ea-val', `${state.ea} kJ/mol`);
    setText('cat-delta-val', `−${state.deltaEa} kJ/mol`);
    setText('cat-inline-delta-val', `−${state.deltaEa} kJ/mol`);
    setText('cat-dh-val', `${state.dh > 0 ? '+' : ''}${state.dh} kJ/mol`);

    // Toggle buttons
    for (const id of ['cat-toggle-btn', 'cat-local-toggle']) {
      const btn = $(id);
      if (!btn) continue;
      btn.textContent = state.catalystOn ? 'Catalyst: ON (turn off)' : 'Turn catalyst ON';
      btn.setAttribute('aria-pressed', String(state.catalystOn));
      btn.classList.toggle('is-on', state.catalystOn);
    }

    const interCb = $('cat-intermediate-toggle');
    if (interCb) interCb.checked = state.showIntermediate;
    const interPanel = $('cat-panel-intermediate-toggle');
    if (interPanel) interPanel.checked = state.showIntermediate;

    const playBtn = $('cat-play-btn');
    if (playBtn) {
      playBtn.textContent = state.playing ? 'Pause motion' : 'Play motion';
      playBtn.setAttribute('aria-pressed', String(state.playing));
    }

    // Active preset pills
    document.querySelectorAll('[data-cat-preset]').forEach(btn => {
      const active = btn.dataset.catPreset === state.preset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Active view tabs
    document.querySelectorAll('[data-cat-view]').forEach(tab => {
      const active = tab.dataset.catView === state.view;
      tab.setAttribute('aria-selected', String(active));
    });

    // Preset caption
    const presetObj = PRESETS[state.preset];
    setText('cat-preset-note', presetObj ? `${presetObj.name} (${presetObj.catalystName}): ${presetObj.note}` : '');

    // Readouts
    setText('cat-r-rate', state.catalystOn ? formatRatio(logRatio) : '1×');
    setText('cat-r-ea', state.catalystOn ? `${cEa} kJ/mol` : `${state.ea} kJ/mol`);
    setText('cat-r-cat', state.catalystOn ? 'ON' : 'OFF');
    setText('cat-r-dh', `${state.dh > 0 ? '+' : ''}${state.dh} kJ/mol`);

    // Table values
    setText('cat-ea-no', `${state.ea} kJ/mol`);
    setText('cat-ea-yes', `${cEa} kJ/mol`);
    setText('cat-k-no', formatSciLog10(logKNo));
    setText('cat-k-yes', formatSciLog10(logKYes));
    setText('cat-half-no', formatDurationFromLog10(logHalfNo));
    setText('cat-half-yes', formatDurationFromLog10(logHalfYes));

    // Visual log-scale speed bar (relative to max displayed range)
    const barNo = $('cat-bar-no');
    const barYes = $('cat-bar-yes');
    if (barNo && barYes) {
      const minRef = -20;
      const maxRef = 12;
      const pctNo = Math.max(4, Math.min(100, ((logKNo - minRef) / (maxRef - minRef)) * 100));
      const pctYes = Math.max(4, Math.min(100, ((logKYes - minRef) / (maxRef - minRef)) * 100));
      barNo.style.width = pctNo.toFixed(1) + '%';
      barYes.style.width = pctYes.toFixed(1) + '%';
    }

    // Screen-reader / summary description
    const viewNote = state.view === 'energy'
      ? (state.catalystOn
          ? `The catalyst lowers the barrier from ${state.ea} to ${cEa} kJ/mol while ΔH stays ${state.dh > 0 ? '+' : ''}${state.dh} kJ/mol.`
          : 'Turn the catalyst on to compare the lower alternative pathway.')
      : state.view === 'mb'
        ? `At ${state.temp} K, ${formatPercent(mbTailFraction(state.ea, state.temp))} of molecules exceed ${state.ea} kJ/mol` +
          (state.catalystOn ? `, compared with ${formatPercent(mbTailFraction(cEa, state.temp))} exceeding ${cEa} kJ/mol.` : '.')
        : `On the Arrhenius plot, ln(k) drops more steeply for the uncatalyzed slope (−${state.ea}/R) than the catalyzed slope (−${cEa}/R).`;

    setText(
      'cat-description',
      `At ${state.temp} K (${tempC} °C), the rate multiplier is ${formatRatio(logRatio)}. ${viewNote}`
    );

    // Live formula substitution in Section 2
    const activeEa = state.catalystOn ? cEa : state.ea;
    const liveFormula = $('cat-live-formula');
    if (liveFormula) {
      const expTerm = (-(activeEa * 1000) / (R * state.temp)).toFixed(2);
      const activeK = state.catalystOn ? logKYes : logKNo;
      liveFormula.textContent =
        `Current setting (${state.catalystOn ? 'catalyzed' : 'uncatalyzed'}): ` +
        `k = 10¹² · e^(−${(activeEa * 1000).toLocaleString('en-US')} / (8.314 × ${state.temp})) ` +
        `= 10¹² · e^(${expTerm}) ≈ ${formatSciLog10(activeK)} s⁻¹`;
    }

    draw();
  }

  // ── Presets & Actions ──
  function applyPreset(id) {
    const preset = PRESETS[id];
    if (!preset) return;
    state.preset = id;
    state.temp = preset.temp;
    state.ea = preset.ea;
    state.deltaEa = preset.deltaEa;
    state.dh = preset.dh;
    state.showIntermediate = preset.showIntermediate;
    particles.length = 0;
    updateUI();
  }

  window.catToggleCatalyst = function () {
    state.catalystOn = !state.catalystOn;
    updateUI();
  };

  window.catReset = function () {
    state.catalystOn = false;
    state.view = 'energy';
    applyPreset('model');
  };

  window.catLoadCase = function (temp, catalystOn, presetId) {
    if (presetId && PRESETS[presetId]) {
      applyPreset(presetId);
    }
    state.temp = temp;
    state.catalystOn = catalystOn;
    updateUI();
    const labEl = $('catalyst-lab');
    if (labEl) labEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Wire slider pairs (inline + sidebar panel stay in sync)
  function bindSlider(ids, setter) {
    ids.forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        setter(Number(el.value));
        updateUI();
      });
    });
  }

  bindSlider(['cat-t-slider', 'cat-inline-t-slider'], v => { state.temp = v; });
  bindSlider(['cat-ea-slider', 'cat-inline-ea-slider'], v => { state.ea = v; state.preset = 'custom'; });
  bindSlider(['cat-delta-slider', 'cat-inline-delta-slider'], v => { state.deltaEa = v; state.preset = 'custom'; });
  bindSlider(['cat-dh-slider'], v => { state.dh = v; state.preset = 'custom'; });

  // Intermediate toggle checkboxes
  ['cat-intermediate-toggle', 'cat-panel-intermediate-toggle'].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('change', () => {
      state.showIntermediate = el.checked;
      updateUI();
    });
  });

  // Play / Pause particle motion
  const playBtn = $('cat-play-btn');
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      state.playing = !state.playing;
      updateUI();
    });
  }

  // Presets
  document.querySelectorAll('[data-cat-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyPreset(btn.dataset.catPreset);
    });
  });

  // View tabs
  document.querySelectorAll('[data-cat-view]').forEach(tab => {
    tab.addEventListener('click', () => {
      state.view = tab.dataset.catView;
      updateUI();
    });
  });

  // ── Interactive 4-Step Catalytic Cycle ──
  function renderCycle() {
    const step = CYCLE_STEPS[state.cycleStep];
    if (!step) return;
    setText('cat-cycle-title', step.title);
    setText('cat-cycle-badge', step.badge);
    setText('cat-cycle-body', step.body);
    setText('cat-cycle-count', String(state.cycleCount));

    document.querySelectorAll('[data-cycle-step]').forEach(btn => {
      const idx = Number(btn.dataset.cycleStep);
      btn.classList.toggle('is-active', idx === state.cycleStep);
      btn.setAttribute('aria-pressed', String(idx === state.cycleStep));
    });

    const stage = $('cat-cycle-stage');
    if (stage) stage.setAttribute('data-step', String(state.cycleStep));
  }

  function advanceCycle() {
    const next = (state.cycleStep + 1) % CYCLE_STEPS.length;
    if (next === 0) state.cycleCount += 1;
    state.cycleStep = next;
    renderCycle();
  }

  document.querySelectorAll('[data-cycle-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.cycleStep = Number(btn.dataset.cycleStep);
      renderCycle();
    });
  });

  const cycleNext = $('cat-cycle-next');
  if (cycleNext) cycleNext.addEventListener('click', advanceCycle);
  const cyclePrev = $('cat-cycle-prev');
  if (cyclePrev) {
    cyclePrev.addEventListener('click', () => {
      state.cycleStep = (state.cycleStep - 1 + CYCLE_STEPS.length) % CYCLE_STEPS.length;
      renderCycle();
    });
  }
  const cycleAutoBtn = $('cat-cycle-auto');
  if (cycleAutoBtn) {
    cycleAutoBtn.addEventListener('click', () => {
      if (state.cycleAuto) {
        clearInterval(state.cycleAuto);
        state.cycleAuto = null;
        cycleAutoBtn.textContent = 'Auto-run cycle';
        cycleAutoBtn.setAttribute('aria-pressed', 'false');
      } else {
        advanceCycle();
        state.cycleAuto = setInterval(advanceCycle, 2200);
        cycleAutoBtn.textContent = 'Stop cycle';
        cycleAutoBtn.setAttribute('aria-pressed', 'true');
      }
    });
  }

  // ── Quiz scoring & enhanced feedback ──
  const solved = new Set();
  const TOTAL_QUESTIONS = 6;
  const explanations = {
    1: 'The catalyst participates in intermediate steps and is regenerated in the net reaction.',
    2: 'A lower activation energy barrier lets a much larger fraction of collisions succeed.',
    3: 'A smaller Ea makes −Ea/RT less negative, so e^(−Ea/RT) and k increase exponentially.',
    4: 'Substrates bind in the active site, which subtly adapts shape via induced fit.',
    5: 'ΔEa = 30,000 J/mol. exp(30,000 / (8.314 × 300)) = exp(12.03) ≈ 167,000×.',
    6: 'At higher temperature, both routes gain energy so the uncatalyzed route catches up relatively — the catalyst’s ratio drops from ~167,000× to ~409×.'
  };

  function updateScore() {
    setText('cat-quiz-score', `Score: ${solved.size} / ${TOTAL_QUESTIONS}`);
  }

  function feedback(n, correct, empty) {
    const fb = $('catfb-' + n);
    const hint = $('cathint-' + n);
    if (!fb) return;
    if (empty) {
      fb.className = 'cl-feedback err';
      fb.textContent = 'Choose or enter an answer first.';
      if (hint) hint.style.display = 'none';
      return;
    }
    if (correct) {
      solved.add(n);
      fb.className = 'cl-feedback ok';
      fb.textContent = '✓ Correct! ' + (explanations[n] || '');
      if (hint) hint.style.display = 'none';
    } else {
      solved.delete(n);
      fb.className = 'cl-feedback err';
      fb.textContent = 'Not quite — check the hint below and try again.';
      if (hint) hint.style.display = 'block';
    }
    updateScore();
  }

  function parseNumericAnswer(raw) {
    const cleaned = String(raw || '').replace(/,/g, '').replace(/×/g, '').trim();
    if (!cleaned) return NaN;
    return Number(cleaned);
  }

  window.catCheckText = (n, ans) => {
    const el = $('catans-' + n);
    const val = el ? el.value : '';
    feedback(n, val === ans, !val);
  };

  window.catCheck = (n, ans, tol) => {
    const el = $('catans-' + n);
    const raw = el ? el.value.trim() : '';
    const value = parseNumericAnswer(raw);
    feedback(n, Number.isFinite(value) && Math.abs(value - ans) <= tol, !raw);
  };

  // Allow Enter key on Q5 input
  const q5 = $('catans-5');
  if (q5) {
    q5.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        window.catCheck(5, Math.exp(30000 / (8.314 * 300)), 10000);
      }
    });
  }

  const quizReset = $('cat-quiz-reset');
  if (quizReset) {
    quizReset.addEventListener('click', () => {
      solved.clear();
      for (let i = 1; i <= TOTAL_QUESTIONS; i++) {
        const inp = $('catans-' + i);
        const fb = $('catfb-' + i);
        const hint = $('cathint-' + i);
        if (inp) inp.value = '';
        if (fb) { fb.textContent = ''; fb.className = 'cl-feedback'; }
        if (hint) hint.style.display = 'none';
      }
      updateScore();
    });
  }

  // ── Animation loop (offscreen + tab-hidden paused via SimKit.loop) ──
  SimKit.loop(
    dt => {
      if (state.view === 'energy' && state.playing) {
        stepParticles(dt);
        draw();
      }
    },
    { el: canvas, maxDt: 0.05 }
  );

  // Theme & lighting listeners
  SimKit.theme.onChange(() => draw());
  new MutationObserver(() => draw()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-lighting', 'data-theme']
  });

  // Initial render
  renderCycle();
  updateScore();
  updateUI();
})();
