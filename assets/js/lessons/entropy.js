/* entropy.js: interactive statistical mixing/expansion lab, microstate counter,
   Clausius heat-flow explorer, Shannon entropy mini-lab, and practice checks. */
(function () {
  'use strict';

  /* ── Shared math helpers ─────────────────────────────────────── */
  const logFactCache = [0];
  function logFact(n) {
    if (n <= 0) return 0;
    for (let i = logFactCache.length; i <= n; i++) {
      logFactCache[i] = logFactCache[i - 1] + Math.log(i);
    }
    return logFactCache[n];
  }

  function logBinom(n, k) {
    if (k < 0 || k > n) return -Infinity;
    return logFact(n) - logFact(k) - logFact(n - k);
  }

  function formatCountHtml(logVal) {
    if (!Number.isFinite(logVal) || logVal < -500) return '0';
    if (logVal < Math.log(1e6)) {
      return Math.round(Math.exp(logVal)).toLocaleString('en-US');
    }
    const log10 = logVal / Math.LN10;
    const exp = Math.floor(log10);
    const mant = Math.pow(10, log10 - exp);
    return mant.toFixed(2) + ' &times; 10<sup>' + exp + '</sup>';
  }

  function formatOneInHtml(logProb) {
    if (!Number.isFinite(logProb)) return '1 in &infin;';
    const invLog = -logProb;
    if (invLog <= 0.005) return 'about 1 in 1';
    if (invLog < Math.log(1000)) {
      const val = Math.exp(invLog);
      return '1 in ' + (val < 10 ? val.toFixed(1) : Math.round(val).toLocaleString('en-US'));
    }
    if (invLog < Math.log(1e6)) {
      return '1 in ' + Math.round(Math.exp(invLog)).toLocaleString('en-US');
    }
    if (invLog < Math.log(1e9)) {
      return '1 in ' + (Math.exp(invLog) / 1e6).toFixed(2) + ' million';
    }
    const log10 = invLog / Math.LN10;
    const exp = Math.floor(log10);
    const mant = Math.pow(10, log10 - exp);
    return '1 in ' + mant.toFixed(2) + ' &times; 10<sup>' + exp + '</sup>';
  }

  /* ── 1. Interactive Mixing & Expansion Lab ───────────────────── */
  (function initMixingLab() {
    const canvas = document.getElementById('entropy-canvas');
    const chartCanvas = document.getElementById('entropy-chart-canvas');
    if (!canvas || !chartCanvas) return;

    const ctx = canvas.getContext('2d');
    const chartCtx = chartCanvas.getContext('2d');

    const tempSliders = [
      document.getElementById('en-temp-slider-inline'),
      document.getElementById('en-temp-slider')
    ].filter(Boolean);
    const particleSliders = [
      document.getElementById('en-particles-slider-inline'),
      document.getElementById('en-particles-slider')
    ].filter(Boolean);
    const tempOuts = [
      document.getElementById('en-temp-val-inline'),
      document.getElementById('en-temp-val')
    ].filter(Boolean);
    const particleOuts = [
      document.getElementById('en-particles-val-inline'),
      document.getElementById('en-particles-val')
    ].filter(Boolean);

    const barrierBtns = [
      document.getElementById('en-barrier-btn'),
      document.getElementById('en-barrier-side-btn')
    ].filter(Boolean);
    const runBtns = [
      document.getElementById('en-run-inline'),
      document.getElementById('en-run')
    ].filter(Boolean);
    const resetBtns = [
      document.getElementById('en-reset-inline'),
      document.getElementById('en-reset')
    ].filter(Boolean);
    const randomBtns = [
      document.getElementById('en-random-inline'),
      document.getElementById('en-random')
    ].filter(Boolean);
    const modeBtns = Array.from(document.querySelectorAll('[data-en-mode]'));

    const scoreEl = document.getElementById('en-score');
    const scorePctEl = document.getElementById('en-score-pct');
    const wEl = document.getElementById('en-w');
    const countsEl = document.getElementById('en-counts');
    const stateEl = document.getElementById('en-state');
    const modeNoteEl = document.getElementById('en-mode-note');
    const dipBadgeEl = document.getElementById('en-dip-badge');
    const chartMaxEl = document.getElementById('en-chart-max');

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let mode = 'mix'; // 'mix' | 'expand' | 'fluctuate'
    let barrierClosed = true;
    let running = !prefersReduced;
    let tempFactor = 1.0;
    let particleCount = 60;
    let particles = [];
    let history = [];
    let barrierOpenIdx = -1;
    let maxHistory = 260;
    let sampleTick = 0;
    let dipCount = 0;
    let wasSeparated = true;

    let logicalW = 640;
    let logicalH = 310;
    let chartW = 640;
    let chartH = 128;

    const BASE_SPEED = 2.0; // px/frame at T = 1.0x

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const wrapW = canvas.parentElement.clientWidth || 640;
      const targetH = window.matchMedia('(max-width: 720px)').matches ? 260 : 310;
      logicalW = Math.max(240, wrapW);
      logicalH = targetH;
      if (canvas.width !== Math.round(logicalW * dpr) || canvas.height !== Math.round(logicalH * dpr)) {
        canvas.width = Math.round(logicalW * dpr);
        canvas.height = Math.round(logicalH * dpr);
        canvas.style.width = logicalW + 'px';
        canvas.style.height = logicalH + 'px';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cw = chartCanvas.parentElement.clientWidth || logicalW;
      const ch = window.matchMedia('(max-width: 720px)').matches ? 112 : 128;
      chartW = Math.max(240, cw);
      chartH = ch;
      if (chartCanvas.width !== Math.round(chartW * dpr) || chartCanvas.height !== Math.round(chartH * dpr)) {
        chartCanvas.width = Math.round(chartW * dpr);
        chartCanvas.height = Math.round(chartH * dpr);
        chartCanvas.style.width = chartW + 'px';
        chartCanvas.style.height = chartH + 'px';
      }
      chartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function speedForTemp(t) {
      return Math.sqrt(Math.max(0, t)) * BASE_SPEED;
    }

    function radiusForCount(n) {
      if (n <= 12) return 9.5;
      if (n <= 40) return 6.5;
      if (n <= 80) return 5.2;
      return 4.3;
    }

    function syncControlsUI() {
      tempSliders.forEach(s => { s.value = Math.round(tempFactor * 10); });
      tempOuts.forEach(o => { o.textContent = tempFactor.toFixed(1) + '×'; });
      particleSliders.forEach(s => { s.value = particleCount; });
      particleOuts.forEach(o => { o.textContent = particleCount; });
      runBtns.forEach(b => {
        b.textContent = running ? 'Pause' : 'Play';
        b.setAttribute('aria-pressed', running ? 'true' : 'false');
      });
      barrierBtns.forEach(b => {
        b.textContent = barrierClosed ? 'Remove Barrier' : 'Close Barrier';
        b.classList.toggle('is-primary', barrierClosed);
        b.setAttribute('aria-pressed', barrierClosed ? 'false' : 'true');
      });
      modeBtns.forEach(b => {
        const active = b.dataset.enMode === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (dipBadgeEl) {
        dipBadgeEl.hidden = mode !== 'fluctuate';
        dipBadgeEl.textContent = 'Full re-separations: ' + dipCount;
      }
      if (modeNoteEl) {
        if (mode === 'mix') {
          modeNoteEl.innerHTML = '<strong>Two-Color Mixing:</strong> Start with blue on the left and coral on the right. Predict what the <em>S(t)</em> curve will do before clicking <strong>Remove Barrier</strong>.';
        } else if (mode === 'expand') {
          const deltaS = (particleCount * Math.LN2).toFixed(1);
          modeNoteEl.innerHTML = '<strong>Free Expansion:</strong> All ' + particleCount + ' particles begin trapped on the left. Removing the wall multiplies accessible positions by 2<sup>' + particleCount + '</sup> (&Delta;<em>S</em>/<em>k</em><sub>B</sub> &asymp; +' + deltaS + ').';
        } else {
          modeNoteEl.innerHTML = '<strong>Small-N Fluctuation Watch:</strong> Only ' + particleCount + ' particles! Watch the <em>S(t)</em> graph closely — random motion can actually dip back down to <em>S</em> = 0 (all separated) by pure chance.';
        }
      }
    }

    function placeNonOverlapping(xMin, xMax, yMin, yMax, r, existing) {
      for (let attempt = 0; attempt < 80; attempt++) {
        const x = xMin + Math.random() * Math.max(4, xMax - xMin);
        const y = yMin + Math.random() * Math.max(4, yMax - yMin);
        let ok = true;
        for (let j = 0; j < existing.length; j++) {
          const dx = x - existing[j].x;
          const dy = y - existing[j].y;
          if (dx * dx + dy * dy < (r * 2.1) * (r * 2.1)) {
            ok = false;
            break;
          }
        }
        if (ok) return { x, y };
      }
      return {
        x: xMin + Math.random() * Math.max(4, xMax - xMin),
        y: yMin + Math.random() * Math.max(4, yMax - yMin)
      };
    }

    function makeParticles(randomize, opts) {
      resize();
      const options = opts || {};
      const r = radiusForCount(particleCount);
      const mid = logicalW / 2;
      const wallGap = r + 5;
      particles = [];
      history = [];
      barrierOpenIdx = -1;
      sampleTick = 0;
      dipCount = 0;
      wasSeparated = !randomize;

      if (typeof options.barrierClosed === 'boolean') {
        barrierClosed = options.barrierClosed;
      } else {
        barrierClosed = !randomize;
      }

      const spd = speedForTemp(tempFactor);
      const half = Math.floor(particleCount / 2);

      for (let i = 0; i < particleCount; i++) {
        const isExpand = mode === 'expand';
        const kind = isExpand ? 'blue' : (i < half ? 'blue' : 'red');
        const color = kind === 'blue' ? '#38bdf8' : '#fb7185';
        let pos;
        if (randomize) {
          pos = placeNonOverlapping(wallGap, logicalW - wallGap, wallGap, logicalH - wallGap, r, particles);
        } else if (isExpand) {
          pos = placeNonOverlapping(wallGap, mid - wallGap - 4, wallGap, logicalH - wallGap, r, particles);
        } else if (kind === 'blue') {
          pos = placeNonOverlapping(wallGap, mid - wallGap - 4, wallGap, logicalH - wallGap, r, particles);
        } else {
          pos = placeNonOverlapping(mid + wallGap + 4, logicalW - wallGap, wallGap, logicalH - wallGap, r, particles);
        }
        const angle = Math.random() * Math.PI * 2;
        const speedMag = spd * (0.72 + Math.random() * 0.56);
        particles.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(angle) * speedMag,
          vy: Math.sin(angle) * speedMag,
          dirAngle: angle,
          speedScale: 0.72 + Math.random() * 0.56,
          r,
          color,
          kind
        });
      }
      syncControlsUI();
      recordSample(true);
      drawChamber();
      drawChart();
    }

    function rescaleSpeeds() {
      const spd = speedForTemp(tempFactor);
      particles.forEach(p => {
        const cur = Math.hypot(p.vx, p.vy);
        if (spd === 0) {
          p.vx = 0;
          p.vy = 0;
        } else if (cur > 1e-6) {
          const factor = (spd * p.speedScale) / cur;
          p.vx *= factor;
          p.vy *= factor;
        } else {
          p.vx = Math.cos(p.dirAngle) * spd * p.speedScale;
          p.vy = Math.sin(p.dirAngle) * spd * p.speedScale;
        }
      });
    }

    function measure() {
      const mid = logicalW / 2;
      let bL = 0, bR = 0, rL = 0, rR = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const left = p.x < mid;
        if (p.kind === 'blue') {
          if (left) bL++; else bR++;
        } else {
          if (left) rL++; else rR++;
        }
      }
      const nB = bL + bR;
      const nR = rL + rR;
      let logW, logWMax;
      if (mode === 'expand') {
        logW = logBinom(nB, bL);
        logWMax = logBinom(nB, Math.floor(nB / 2));
      } else {
        logW = logBinom(nB, bL) + logBinom(nR, rL);
        logWMax = logBinom(nB, Math.floor(nB / 2)) + logBinom(nR, Math.floor(nR / 2));
      }
      const ratio = logWMax > 0 ? Math.max(0, Math.min(1, logW / logWMax)) : 0;
      const isSeparated = logW < 0.001;
      return { bL, bR, rL, rR, nB, nR, logW, logWMax, ratio, isSeparated };
    }

    function recordSample(force) {
      const m = measure();
      if (mode === 'fluctuate' && !barrierClosed) {
        if (m.isSeparated && !wasSeparated) {
          dipCount++;
          if (dipBadgeEl) dipBadgeEl.textContent = 'Full re-separations: ' + dipCount;
        }
        wasSeparated = m.isSeparated;
      }
      if (force || sampleTick % 4 === 0) {
        history.push(m.logW);
        if (history.length > maxHistory) {
          history.shift();
          if (barrierOpenIdx > 0) barrierOpenIdx--;
          else if (barrierOpenIdx === 0) barrierOpenIdx = -2;
        }
      }
      updateReadouts(m);
    }

    function updateReadouts(m) {
      if (scoreEl) scoreEl.textContent = m.logW.toFixed(2);
      if (scorePctEl) scorePctEl.textContent = Math.round(m.ratio * 100) + '% of max';
      if (wEl) wEl.innerHTML = formatCountHtml(m.logW);
      if (countsEl) {
        if (mode === 'expand') {
          countsEl.textContent = 'L: ' + m.bL + ' · R: ' + m.bR;
        } else {
          countsEl.textContent = 'L ' + m.bL + 'B/' + m.rL + 'R · R ' + m.bR + 'B/' + m.rR + 'R';
        }
      }
      if (stateEl) {
        if (barrierClosed) {
          stateEl.textContent = 'Barrier Closed';
        } else if (m.isSeparated) {
          stateEl.textContent = mode === 'fluctuate' ? 'Fluctuated to 0!' : 'Ordered (rare)';
        } else if (m.ratio >= 0.88) {
          stateEl.textContent = 'Equilibrium';
        } else if (m.ratio >= 0.45) {
          stateEl.textContent = 'Spreading';
        } else {
          stateEl.textContent = 'Low Entropy';
        }
      }
      if (chartMaxEl) {
        chartMaxEl.innerHTML = 'Max <em>S</em>/<em>k</em><sub>B</sub> = ' + m.logWMax.toFixed(2);
      }
    }

    function stepPhysics() {
      if (!running || tempFactor <= 0.001) return;
      const mid = logicalW / 2;
      const wallHalf = 3;
      const n = particles.length;

      // Move and bounce off outer walls & barrier
      for (let i = 0; i < n; i++) {
        const p = particles[i];
        const prevX = p.x;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < p.r + 3) { p.x = p.r + 3; p.vx = Math.abs(p.vx); }
        if (p.x > logicalW - p.r - 3) { p.x = logicalW - p.r - 3; p.vx = -Math.abs(p.vx); }
        if (p.y < p.r + 3) { p.y = p.r + 3; p.vy = Math.abs(p.vy); }
        if (p.y > logicalH - p.r - 3) { p.y = logicalH - p.r - 3; p.vy = -Math.abs(p.vy); }

        if (barrierClosed) {
          if (prevX <= mid && p.x > mid - wallHalf - p.r) {
            p.x = mid - wallHalf - p.r;
            p.vx = -Math.abs(p.vx);
          } else if (prevX >= mid && p.x < mid + wallHalf + p.r) {
            p.x = mid + wallHalf + p.r;
            p.vx = Math.abs(p.vx);
          }
        }
      }

      // Elastic equal-mass particle collisions
      for (let i = 0; i < n; i++) {
        const a = particles[i];
        for (let j = i + 1; j < n; j++) {
          const b = particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = a.r + b.r;
          const dist2 = dx * dx + dy * dy;
          if (dist2 > 0.0001 && dist2 < minD * minD) {
            const dist = Math.sqrt(dist2);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minD - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const relVel = dvx * nx + dvy * ny;
            if (relVel > 0) {
              a.vx -= relVel * nx;
              a.vy -= relVel * ny;
              b.vx += relVel * nx;
              b.vy += relVel * ny;
            }
          }
        }
      }

      // Keep direction cached when rescaling from zero
      for (let i = 0; i < n; i++) {
        const p = particles[i];
        if (Math.abs(p.vx) + Math.abs(p.vy) > 1e-4) {
          p.dirAngle = Math.atan2(p.vy, p.vx);
        }
      }
      sampleTick++;
    }

    function drawChamber() {
      ctx.clearRect(0, 0, logicalW, logicalH);
      ctx.fillStyle = '#07111f';
      ctx.fillRect(0, 0, logicalW, logicalH);

      // Subtle background grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 40; x < logicalW; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, logicalH);
        ctx.stroke();
      }
      for (let y = 40; y < logicalH; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(logicalW, y);
        ctx.stroke();
      }

      const mid = logicalW / 2;

      // Subtle left/right labels (centered per half so corner controls never overlap)
      ctx.fillStyle = 'rgba(203, 213, 225, 0.48)';
      ctx.font = '700 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LEFT HALF', mid * 0.5, 18);
      ctx.fillText('RIGHT HALF', mid * 1.5, 18);

      // Center wall (solid if barrier closed, dashed reference if open)
      if (barrierClosed) {
        ctx.fillStyle = 'rgba(255, 167, 89, 0.9)';
        ctx.fillRect(mid - 3, 2, 6, logicalH - 4);
        ctx.save();
        ctx.translate(mid, logicalH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = '#07111f';
        ctx.strokeStyle = 'rgba(255, 167, 89, 0.85)';
        ctx.lineWidth = 1;
        ctx.fillRect(-52, -9, 104, 18);
        ctx.strokeRect(-52, -9, 104, 18);
        ctx.fillStyle = '#fff7ed';
        ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BARRIER CLOSED', 0, 0.5);
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(mid, 6);
        ctx.lineTo(mid, logicalH - 6);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.28, p.y - p.r * 0.28, p.r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fill();
      }

      if (tempFactor <= 0.001) {
        ctx.fillStyle = 'rgba(147, 197, 253, 0.9)';
        ctx.font = '700 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('T = 0.0× (motion halted)', mid, logicalH - 12);
      }
    }

    function drawChart() {
      const m = measure();
      const sMax = Math.max(0.5, m.logWMax);
      const padL = 44, padR = 14, padT = 18, padB = 22;
      const plotW = Math.max(10, chartW - padL - padR);
      const plotH = Math.max(10, chartH - padT - padB);

      chartCtx.clearRect(0, 0, chartW, chartH);
      chartCtx.fillStyle = '#050c17';
      chartCtx.fillRect(0, 0, chartW, chartH);

      // Axes
      chartCtx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      chartCtx.lineWidth = 1;
      chartCtx.beginPath();
      chartCtx.moveTo(padL, padT);
      chartCtx.lineTo(padL, padT + plotH);
      chartCtx.lineTo(padL + plotW, padT + plotH);
      chartCtx.stroke();

      // Max entropy dashed line
      const yMax = padT;
      chartCtx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      chartCtx.setLineDash([5, 5]);
      chartCtx.beginPath();
      chartCtx.moveTo(padL, yMax);
      chartCtx.lineTo(padL + plotW, yMax);
      chartCtx.stroke();
      chartCtx.setLineDash([]);

      // Y labels
      chartCtx.fillStyle = '#94a3b8';
      chartCtx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
      chartCtx.textAlign = 'right';
      chartCtx.fillText(m.logWMax.toFixed(1), padL - 6, padT + 4);
      chartCtx.fillText('0.0', padL - 6, padT + plotH + 3);

      chartCtx.textAlign = 'left';
      chartCtx.fillStyle = '#6ee7b7';
      chartCtx.fillText('Max S/kB (most probable)', padL + 6, padT + 11);

      chartCtx.fillStyle = '#94a3b8';
      chartCtx.textAlign = 'center';
      chartCtx.fillText('Time →', padL + plotW / 2, chartH - 6);

      // Barrier removed marker
      if (barrierOpenIdx >= 0 && history.length > 1) {
        const bx = padL + (barrierOpenIdx / Math.max(1, maxHistory - 1)) * plotW;
        chartCtx.strokeStyle = 'rgba(255, 167, 89, 0.55)';
        chartCtx.setLineDash([3, 3]);
        chartCtx.beginPath();
        chartCtx.moveTo(bx, padT);
        chartCtx.lineTo(bx, padT + plotH);
        chartCtx.stroke();
        chartCtx.setLineDash([]);
        chartCtx.fillStyle = '#fdba74';
        chartCtx.font = '600 9px system-ui, -apple-system, sans-serif';
        chartCtx.textAlign = 'left';
        chartCtx.fillText('barrier out', Math.min(bx + 4, padL + plotW - 56), padT + plotH - 5);
      }

      // Entropy curve S(t) / k_B
      if (history.length > 0) {
        chartCtx.strokeStyle = '#ff8a4c';
        chartCtx.lineWidth = 2.2;
        chartCtx.beginPath();
        for (let i = 0; i < history.length; i++) {
          const x = padL + (i / Math.max(1, maxHistory - 1)) * plotW;
          const y = padT + plotH - Math.max(0, Math.min(1, history[i] / sMax)) * plotH;
          if (i === 0) chartCtx.moveTo(x, y);
          else chartCtx.lineTo(x, y);
        }
        chartCtx.stroke();

        // Current point dot
        const last = history[history.length - 1];
        const lx = padL + ((history.length - 1) / Math.max(1, maxHistory - 1)) * plotW;
        const ly = padT + plotH - Math.max(0, Math.min(1, last / sMax)) * plotH;
        chartCtx.beginPath();
        chartCtx.arc(lx, ly, 3.6, 0, Math.PI * 2);
        chartCtx.fillStyle = '#fff7ed';
        chartCtx.fill();
        chartCtx.strokeStyle = '#ff6b35';
        chartCtx.lineWidth = 1.5;
        chartCtx.stroke();
      }
    }

    function setMode(newMode) {
      mode = newMode;
      if (mode === 'fluctuate') {
        particleCount = 6;
        tempFactor = 1.6;
        barrierClosed = false;
        running = true;
        makeParticles(false, { barrierClosed: false });
        barrierOpenIdx = 0;
      } else if (mode === 'expand') {
        if (particleCount < 20) particleCount = 40;
        if (tempFactor < 0.5) tempFactor = 1.0;
        makeParticles(false, { barrierClosed: true });
      } else {
        if (particleCount < 20) particleCount = 60;
        if (tempFactor < 0.5) tempFactor = 1.0;
        makeParticles(false, { barrierClosed: true });
      }
    }

    function toggleBarrier() {
      barrierClosed = !barrierClosed;
      if (!barrierClosed) {
        if (barrierOpenIdx < 0) barrierOpenIdx = Math.max(0, history.length - 1);
        if (!running) {
          running = true;
        }
      }
      syncControlsUI();
      drawChamber();
    }

    // Bind controls
    tempSliders.forEach(s => {
      s.addEventListener('input', () => {
        tempFactor = Number(s.value) / 10;
        rescaleSpeeds();
        syncControlsUI();
      });
    });

    particleSliders.forEach(s => {
      s.addEventListener('input', () => {
        particleCount = Number(s.value);
        if (mode === 'fluctuate' && particleCount > 12) mode = 'mix';
        makeParticles(false, { barrierClosed: mode === 'fluctuate' ? false : true });
      });
    });

    barrierBtns.forEach(b => b.addEventListener('click', toggleBarrier));
    runBtns.forEach(b => b.addEventListener('click', () => {
      running = !running;
      syncControlsUI();
    }));
    resetBtns.forEach(b => b.addEventListener('click', () => {
      makeParticles(false, { barrierClosed: mode !== 'fluctuate' });
    }));
    randomBtns.forEach(b => b.addEventListener('click', () => {
      makeParticles(true, { barrierClosed: false });
      barrierOpenIdx = 0;
      syncControlsUI();
    }));
    modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.enMode)));

    window.addEventListener('resize', () => {
      const oldW = logicalW;
      const oldH = logicalH;
      resize();
      if (oldW > 0 && oldH > 0 && (oldW !== logicalW || oldH !== logicalH)) {
        particles.forEach(p => {
          p.x = (p.x / oldW) * logicalW;
          p.y = (p.y / oldH) * logicalH;
        });
      }
      drawChamber();
      drawChart();
    });

    function tick() {
      stepPhysics();
      drawChamber();
      recordSample(false);
      drawChart();
    }

    makeParticles(false, { barrierClosed: true });

    if (window.SimKit && typeof window.SimKit.loop === 'function') {
      window.SimKit.loop(tick);
    } else {
      function fallback() {
        tick();
        requestAnimationFrame(fallback);
      }
      requestAnimationFrame(fallback);
    }
  })();

  /* ── 2. Interactive Microstate Counting Explorer ─────────────── */
  (function initMicrostateExplorer() {
    const nSlider = document.getElementById('en-micro-n');
    const nVal = document.getElementById('en-micro-n-val');
    const barsWrap = document.getElementById('en-micro-bars');
    const dotsWrap = document.getElementById('en-micro-dots');
    const selLabel = document.getElementById('en-micro-sel');
    const wEl = document.getElementById('en-micro-w');
    const pEl = document.getElementById('en-micro-p');
    const sEl = document.getElementById('en-micro-s');
    const totalEl = document.getElementById('en-micro-total');
    const sample1Btn = document.getElementById('en-micro-sample1');
    const sample200Btn = document.getElementById('en-micro-sample200');
    const clearBtn = document.getElementById('en-micro-clear');
    const sampleSummary = document.getElementById('en-micro-sample-summary');
    if (!nSlider || !barsWrap) return;

    let N = Number(nSlider.value) || 8;
    let selectedK = Math.floor(N / 2);
    let trials = [];
    let totalTrials = 0;

    function resetTrials() {
      trials = new Array(N + 1).fill(0);
      totalTrials = 0;
      if (sampleSummary) sampleSummary.textContent = 'Click "Sample" to watch random flips pile up near the peak.';
    }

    function renderDots(k) {
      if (!dotsWrap) return;
      const cap = Math.min(N, 40);
      const showLeft = Math.round((k / N) * cap);
      let leftHtml = '';
      let rightHtml = '';
      for (let i = 0; i < cap; i++) {
        if (i < showLeft) leftHtml += '<span class="en-dot-chip" aria-hidden="true"></span>';
        else rightHtml += '<span class="en-dot-chip is-right" aria-hidden="true"></span>';
      }
      dotsWrap.innerHTML =
        '<div class="en-box-half"><span>Left (' + k + ')</span><div class="en-dot-grid">' + (leftHtml || '<em>empty</em>') + '</div></div>' +
        '<div class="en-box-half"><span>Right (' + (N - k) + ')</span><div class="en-dot-grid">' + (rightHtml || '<em>empty</em>') + '</div></div>';
    }

    function updateInspector() {
      const logW = logBinom(N, selectedK);
      const logTotal = N * Math.LN2;
      const logP = logW - logTotal;
      if (selLabel) selLabel.textContent = selectedK + ' left, ' + (N - selectedK) + ' right';
      if (wEl) wEl.innerHTML = formatCountHtml(logW);
      if (pEl) pEl.innerHTML = (Math.exp(logP) * 100 >= 0.01 ? (Math.exp(logP) * 100).toFixed(2) + '% ' : '&lt;0.01% ') + '<small>(' + formatOneInHtml(logP) + ')</small>';
      if (sEl) sEl.textContent = logW.toFixed(2);
      if (totalEl) totalEl.innerHTML = formatCountHtml(logTotal);
      renderDots(selectedK);
    }

    function renderBars() {
      nVal.textContent = N;
      const logTotal = N * Math.LN2;
      const maxLogP = logBinom(N, Math.floor(N / 2)) - logTotal;
      const maxP = Math.exp(maxLogP);

      // Compute max observed empirical frequency for fair overlay scaling
      let maxEmp = 0;
      if (totalTrials > 0) {
        for (let k = 0; k <= N; k++) {
          const f = trials[k] / totalTrials;
          if (f > maxEmp) maxEmp = f;
        }
      }
      const scaleMax = Math.max(maxP, maxEmp, 0.01);

      barsWrap.innerHTML = '';
      const compact = N > 22;
      barsWrap.classList.toggle('is-compact', compact);

      for (let k = 0; k <= N; k++) {
        const logP = logBinom(N, k) - logTotal;
        const p = Math.exp(logP);
        const hPct = Math.max(1.5, (p / scaleMax) * 100);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'en-bar-btn' + (k === selectedK ? ' is-selected' : '');
        btn.setAttribute('aria-label', k + ' left, ' + (N - k) + ' right: probability ' + (p * 100).toFixed(2) + '%');
        btn.title = k + ' L / ' + (N - k) + ' R · P = ' + (p * 100).toFixed(2) + '%';

        let empHtml = '';
        if (totalTrials > 0 && trials[k] > 0) {
          const eh = Math.max(2, ((trials[k] / totalTrials) / scaleMax) * 100);
          empHtml = '<span class="en-bar-emp" style="height:' + eh.toFixed(1) + '%"></span>';
        }

        const label = (!compact || k === 0 || k === N || k === Math.floor(N / 2) || k % 5 === 0)
          ? '<span class="en-bar-x">' + k + '</span>'
          : '<span class="en-bar-x"></span>';

        btn.innerHTML =
          '<span class="en-bar-track">' +
            '<span class="en-bar-fill" style="height:' + hPct.toFixed(1) + '%"></span>' +
            empHtml +
          '</span>' +
          label;

        btn.addEventListener('click', () => {
          selectedK = k;
          renderBars();
          updateInspector();
        });
        barsWrap.appendChild(btn);
      }
    }

    function runTrials(count) {
      let lastK = selectedK;
      for (let t = 0; t < count; t++) {
        let left = 0;
        for (let i = 0; i < N; i++) {
          if (Math.random() < 0.5) left++;
        }
        trials[left]++;
        lastK = left;
      }
      totalTrials += count;
      selectedK = lastK;
      if (sampleSummary) {
        const edgeHits = trials[0] + trials[N];
        sampleSummary.textContent =
          totalTrials.toLocaleString('en-US') + ' random trials · Last draw: ' + lastK + ' L / ' + (N - lastK) + ' R · All-one-side hits: ' + edgeHits;
      }
      renderBars();
      updateInspector();
    }

    nSlider.addEventListener('input', () => {
      N = Number(nSlider.value);
      selectedK = Math.floor(N / 2);
      resetTrials();
      renderBars();
      updateInspector();
    });
    if (sample1Btn) sample1Btn.addEventListener('click', () => runTrials(1));
    if (sample200Btn) sample200Btn.addEventListener('click', () => runTrials(200));
    if (clearBtn) clearBtn.addEventListener('click', () => {
      resetTrials();
      renderBars();
    });

    resetTrials();
    renderBars();
    updateInspector();
  })();

  /* ── 3. Clausius Heat-Flow Reservoir Explorer ────────────────── */
  (function initHeatFlowExplorer() {
    const thSlider = document.getElementById('en-hf-th');
    const tcSlider = document.getElementById('en-hf-tc');
    const qSlider = document.getElementById('en-hf-q');
    const thVal = document.getElementById('en-hf-th-val');
    const tcVal = document.getElementById('en-hf-tc-val');
    const qVal = document.getElementById('en-hf-q-val');
    const dirBtn = document.getElementById('en-hf-reverse');
    const dHotEl = document.getElementById('en-hf-dhot');
    const dColdEl = document.getElementById('en-hf-dcold');
    const dTotEl = document.getElementById('en-hf-dtot');
    const barHot = document.getElementById('en-hf-bar-hot');
    const barCold = document.getElementById('en-hf-bar-cold');
    const verdictEl = document.getElementById('en-hf-verdict');
    if (!thSlider || !tcSlider || !qSlider) return;

    let reversed = false;

    function update() {
      const TH = Number(thSlider.value);
      const TC = Number(tcSlider.value);
      const Q = Number(qSlider.value);
      thVal.textContent = TH + ' K';
      tcVal.textContent = TC + ' K';
      qVal.textContent = Q + ' J';

      const dHot = (reversed ? +Q : -Q) / TH;
      const dCold = (reversed ? -Q : +Q) / TC;
      const dTot = dHot + dCold;

      dHotEl.textContent = (dHot >= 0 ? '+' : '') + dHot.toFixed(2) + ' J/K';
      dColdEl.textContent = (dCold >= 0 ? '+' : '') + dCold.toFixed(2) + ' J/K';
      dTotEl.textContent = (dTot >= 0 ? '+' : '') + dTot.toFixed(2) + ' J/K';

      const maxMag = Math.max(Math.abs(dHot), Math.abs(dCold), 0.1);
      barHot.style.width = Math.min(100, (Math.abs(dHot) / maxMag) * 100).toFixed(1) + '%';
      barCold.style.width = Math.min(100, (Math.abs(dCold) / maxMag) * 100).toFixed(1) + '%';
      barHot.classList.toggle('is-gain', dHot > 0);
      barCold.classList.toggle('is-gain', dCold > 0);

      if (dirBtn) {
        dirBtn.textContent = reversed ? 'Restore Natural Flow (Hot → Cold)' : 'Test Reverse Flow (Cold → Hot)';
        dirBtn.classList.toggle('is-warning', reversed);
      }

      if (Math.abs(dTot) < 0.005) {
        verdictEl.className = 'en-hf-verdict is-eq';
        verdictEl.innerHTML = '<strong>Reversible Equilibrium:</strong> Both reservoirs are at the same temperature, so &Delta;<em>S</em><sub>total</sub> = 0.00 J/K. No net spontaneous heat flow occurs.';
      } else if (dTot > 0) {
        verdictEl.className = 'en-hf-verdict is-ok';
        verdictEl.innerHTML = '<strong>Spontaneous! (&Delta;<em>S</em><sub>total</sub> &gt; 0):</strong> Adding ' + Q + ' J to the colder side creates more entropy than removing it from the hotter side loses.';
      } else {
        verdictEl.className = 'en-hf-verdict is-err';
        verdictEl.innerHTML = '<strong>Forbidden without work! (&Delta;<em>S</em><sub>total</sub> &lt; 0):</strong> Heat cannot spontaneously jump from cold to hot because the universe would lose entropy. A refrigerator needs electrical work to make up the difference.';
      }
    }

    thSlider.addEventListener('input', update);
    tcSlider.addEventListener('input', update);
    qSlider.addEventListener('input', update);
    if (dirBtn) {
      dirBtn.addEventListener('click', () => {
        reversed = !reversed;
        update();
      });
    }
    update();
  })();

  /* ── 4. Shannon Information Entropy Mini-Lab ─────────────────── */
  (function initShannonLab() {
    const input = document.getElementById('en-shannon-input');
    const hEl = document.getElementById('en-sh-h');
    const bitsEl = document.getElementById('en-sh-bits');
    const uniqEl = document.getElementById('en-sh-uniq');
    const compEl = document.getElementById('en-sh-comp');
    const freqWrap = document.getElementById('en-sh-freqs');
    const presetBtns = Array.from(document.querySelectorAll('[data-sh-preset]'));
    const randBtn = document.getElementById('en-sh-random');
    if (!input) return;

    function computeAndRender() {
      const str = input.value;
      const len = str.length;
      if (len === 0) {
        hEl.textContent = '0.00 bits/char';
        bitsEl.textContent = '0 bits';
        uniqEl.textContent = '0';
        compEl.textContent = '—';
        if (freqWrap) freqWrap.innerHTML = '<small style="color:var(--text-muted,#64748b);">Type any characters above to measure uncertainty.</small>';
        return;
      }
      const counts = new Map();
      for (const ch of str) {
        counts.set(ch, (counts.get(ch) || 0) + 1);
      }
      let H = 0;
      const entries = [];
      counts.forEach((c, ch) => {
        const p = c / len;
        H -= p * Math.log2(p);
        entries.push({ ch, c, p });
      });
      entries.sort((a, b) => b.c - a.c);
      const totalBits = H * len;
      const maxFixed = len * 8;
      const saving = Math.max(0, Math.round((1 - H / 8) * 100));

      hEl.textContent = H.toFixed(2) + ' bits/char';
      bitsEl.textContent = totalBits.toFixed(1) + ' / ' + maxFixed + ' bits';
      uniqEl.textContent = counts.size + (counts.size > 1 ? ' (max ' + Math.log2(counts.size).toFixed(2) + ' b)' : '');
      compEl.textContent = saving + '% smaller than 8-bit';

      if (freqWrap) {
        const top = entries.slice(0, 8);
        freqWrap.innerHTML = top.map(e => {
          const disp = e.ch === ' ' ? '␣' : e.ch.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const pct = Math.round(e.p * 100);
          return '<div class="en-freq-row">' +
            '<code class="en-freq-ch">' + disp + '</code>' +
            '<span class="en-freq-track"><span class="en-freq-fill" style="width:' + pct + '%"></span></span>' +
            '<span class="en-freq-pct">' + pct + '%</span>' +
          '</div>';
        }).join('') + (entries.length > 8 ? '<small class="en-freq-more">+ ' + (entries.length - 8) + ' more symbols</small>' : '');
      }
    }

    input.addEventListener('input', computeAndRender);
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.shPreset;
        computeAndRender();
      });
    });
    if (randBtn) {
      randBtn.addEventListener('click', () => {
        const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?';
        let out = '';
        for (let i = 0; i < 20; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
        input.value = out;
        computeAndRender();
      });
    }
    computeAndRender();
  })();

  /* ── 5. Scaffolded Practice Problems ─────────────────────────── */
  (function initPractice() {
    const scoreBadge = document.getElementById('en-practice-score');
    const solved = new Set();
    const TOTAL = 6;

    const feedbackCopy = {
      1: {
        ok: 'Correct! There are vastly more ways to arrange particles mixed across both halves than neatly sorted by color.',
        separated: 'Not quite — separated states have very few matching microstates (W is tiny), so their entropy is low.',
        '': 'Choose an answer first.'
      },
      2: {
        ok: 'Correct! ΔS = Q / T = 600 J ÷ 300 K = +2.0 J/K.',
        err: 'Remember ΔS = Q / T, where Q is in joules and T is in kelvin (not Celsius!).'
      },
      3: {
        ok: 'Correct! S = k_B ln W. A 100× jump in W adds k_B ln(100) ≈ 4.61 k_B of entropy.',
        a: 'Wait — system A has only 10 microstates, while B has 1,000. More microstates means higher entropy.',
        same: 'They do not have the same entropy: W = 1,000 is much larger than W = 10, so ln(1,000) > ln(10).',
        '': 'Choose an answer first.'
      },
      4: {
        ok: 'Correct! Making ice lowers the water’s entropy, while the freezer dumps even more heat-driven entropy into the kitchen.',
        impossible: 'Not quite — the Second Law applies to isolated systems (system + surroundings), not an open freezer plugged into a wall.',
        never: 'Actually, water molecules lose freedom when freezing into a crystal, so the water itself decreases in entropy.',
        '': 'Choose an answer first.'
      },
      5: {
        ok: 'Correct! −200/400 = −0.50 J/K on the hot side and +200/200 = +1.00 J/K on the cold side, for a net +0.50 J/K.',
        err: 'Compute both sides separately: ΔS_hot = −200 / 400 and ΔS_cold = +200 / 200, then add them.'
      },
      6: {
        ok: 'Correct! A small system can fluctuate back to low entropy briefly; with N ~ 10²³ particles, the chance drops essentially to zero.',
        never: 'With only 6 particles (3 blue, 3 red), the chance of all blue on the left and all red on the right is 1 in 64 (1 in 32 counting either side) — totally observable!',
        always: 'Re-separation happens fairly often for N = 6, but becomes astronomically impossible for a room full of air molecules.',
        '': 'Choose an answer first.'
      }
    };

    function updateScore() {
      if (scoreBadge) {
        scoreBadge.textContent = solved.size + ' / ' + TOTAL + ' solved';
        scoreBadge.classList.toggle('is-complete', solved.size === TOTAL);
      }
    }

    function setFeedback(n, ok, msg) {
      const fb = document.getElementById('enfb-' + n);
      const hint = document.getElementById('enhint-' + n);
      if (!fb) return;
      fb.textContent = msg;
      fb.className = 'en-feedback ' + (ok ? 'ok' : 'err');
      if (ok) {
        solved.add(n);
        updateScore();
      } else if (hint) {
        hint.style.display = 'block';
      }
    }

    window.enCheckText = function (n, ans) {
      const el = document.getElementById('enans-' + n);
      if (!el) return;
      const val = el.value;
      const copy = feedbackCopy[n] || {};
      if (val === ans) {
        setFeedback(n, true, copy.ok || 'Correct!');
      } else {
        setFeedback(n, false, copy[val] || 'Try again — read the hint below.');
      }
    };

    window.enCheckNumber = function (n, ans, tol) {
      const el = document.getElementById('enans-' + n);
      if (!el) return;
      const val = parseFloat(el.value);
      const copy = feedbackCopy[n] || {};
      if (Number.isNaN(val)) {
        setFeedback(n, false, 'Enter a number first.');
        return;
      }
      if (Math.abs(val - ans) <= tol) {
        setFeedback(n, true, copy.ok || 'Correct!');
      } else {
        setFeedback(n, false, copy.err || 'Try again — check the units and hint.');
      }
    };

    // Allow pressing Enter inside numeric inputs to check
    [2, 5].forEach(n => {
      const el = document.getElementById('enans-' + n);
      if (!el) return;
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          if (n === 2) window.enCheckNumber(2, 2, 0.05);
          if (n === 5) window.enCheckNumber(5, 0.5, 0.03);
        }
      });
    });

    // Hint toggle buttons
    document.querySelectorAll('[data-hint-target]').forEach(btn => {
      btn.addEventListener('click', () => {
        const hint = document.getElementById(btn.dataset.hintTarget);
        if (!hint) return;
        const showing = hint.style.display === 'block';
        hint.style.display = showing ? 'none' : 'block';
        btn.textContent = showing ? 'Show hint' : 'Hide hint';
      });
    });

    updateScore();
  })();
})();
