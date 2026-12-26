// Riemann Hypothesis: the zeros on the critical strip, and hearing the primes as waves.
// Loaded by lessons/mathematics/advanced-and-calculus/riemann-hypothesis.html
/* ════════════════════════════════════════════════════
   COMPLEX PLANE VISUALIZER
════════════════════════════════════════════════════ */
(function () {
  const canvas  = document.getElementById('rh-plane');
  const ctx     = SimKit.canvas2d(canvas, { dpr: false }).ctx;
  const slider  = document.getElementById('rh-t-slider');
  const offBox  = document.getElementById('rh-off-line');
  const tDisp   = document.getElementById('rh-t-display');
  const nearEl  = document.getElementById('rh-nearby-zero');
  const obsEl   = document.getElementById('rh-observe-text');
  const soundBtn = document.getElementById('rh-sound-toggle');
  const sweepBtn = document.getElementById('rh-sweep-toggle');

  /* Known non-trivial zeros (imaginary parts) */
  const zeros = [14.134, 21.022, 25.010, 30.424, 32.935, 37.586, 40.918, 43.327, 48.005, 49.773];
  /* Deterministic off-line scatter offsets per zero */
  const scatterRe = [0.14, -0.09, 0.18, -0.12, 0.10, -0.16, 0.08, 0.20, -0.07, 0.15];

  /* Coordinate mapping ─ real axis: -0.6 to 1.6, imaginary: -3 to 55 */
  const RE_MIN = -0.6, RE_MAX = 1.6, IM_MIN = -3, IM_MAX = 55;

  function px(re) {
    return ((re - RE_MIN) / (RE_MAX - RE_MIN)) * canvas.width;
  }
  function py(im) {
    return canvas.height - ((im - IM_MIN) / (IM_MAX - IM_MIN)) * canvas.height;
  }

  function nearestZero(t) {
    let best = zeros[0], bestDist = Math.abs(t - zeros[0]);
    zeros.forEach(z => { const d = Math.abs(t - z); if (d < bestDist) { bestDist = d; best = z; } });
    return { z: best, dist: bestDist };
  }

  /* ── Live state driven by the animation loop ── */
  let currentT = parseFloat(slider.value);
  let offLine = offBox.checked;
  let elapsed = 0;
  let sweeping = false;
  const SWEEP_SPEED = 7; /* units of t per second */
  let flashZero = -1, flashAt = -10;   /* ring-pulse fired when a zero is crossed */
  const trail = [];                    /* fading comet-tail of recent t positions */

  function draw(t, offLineNow, time) {
    const dark = document.documentElement.dataset.lighting === 'night';
    const W = canvas.width, H = canvas.height;

    const BG        = dark ? '#1c1c1e' : '#f6f4fb';
    const GRID      = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    const AXIS_CLR  = dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.3)';
    const TXT_CLR   = dark ? 'rgba(255,255,255,0.45)' : '#8898aa';
    const STRIP_CLR = dark ? 'rgba(124,58,237,0.11)' : 'rgba(124,58,237,0.07)';
    const STRIP_BD  = dark ? 'rgba(124,58,237,0.3)' : 'rgba(124,58,237,0.3)';
    const LINE_CLR  = '#0ea5e9';
    const ZERO_CLR  = offLineNow ? '#ef4444' : (dark ? '#e8d8ff' : '#1d1d1f');
    const ZERO_BD   = dark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.9)';
    const cursorRe  = offLineNow ? 0.75 : 0.5;

    /* Gentle animated gradient backdrop so the canvas never looks inert */
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (dark) {
      grad.addColorStop(0, '#201830');
      grad.addColorStop(1, '#1c1c1e');
    } else {
      grad.addColorStop(0, '#f2ecfd');
      grad.addColorStop(1, BG);
    }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* Critical strip fill, subtly pulsing */
    ctx.fillStyle = STRIP_CLR;
    ctx.fillRect(px(0), 0, px(1) - px(0), H);

    /* Grid — imaginary axis labels */
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = TXT_CLR;
    for (let im = 0; im <= 50; im += 10) {
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, py(im)); ctx.lineTo(W, py(im)); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillText(im === 0 ? '0' : im + 'i', px(RE_MIN) + 3, py(im) - 3);
    }

    /* Grid — real axis labels */
    [-0.5, 0, 0.5, 1, 1.5].forEach(re => {
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px(re), 0); ctx.lineTo(px(re), H); ctx.stroke();
      ctx.fillStyle = TXT_CLR;
      ctx.textAlign = 'center';
      ctx.fillText(re.toFixed(1), px(re), H - 4);
    });

    /* Axes */
    ctx.strokeStyle = AXIS_CLR;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(W, py(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();

    /* Strip borders */
    ctx.strokeStyle = STRIP_BD;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(1), 0); ctx.lineTo(px(1), H); ctx.stroke();
    ctx.setLineDash([]);

    /* Critical line, glowing softly */
    ctx.save();
    ctx.shadowColor = LINE_CLR;
    ctx.shadowBlur = 6 + 3 * Math.sin(time * 1.5);
    ctx.strokeStyle = LINE_CLR;
    ctx.lineWidth = offLineNow ? 1.5 : 2.5;
    if (offLineNow) ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(px(0.5), 0); ctx.lineTo(px(0.5), H); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    /* Off-line position */
    if (offLineNow) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(px(cursorRe), 0); ctx.lineTo(px(cursorRe), H); ctx.stroke();

      /* Label */
      ctx.fillStyle = '#ef4444';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Re(s) = 0.75', px(cursorRe), 13);
    }

    /* Critical line label */
    ctx.fillStyle = LINE_CLR;
    ctx.font = '700 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Re(s) = ½', px(0.5), offLineNow ? 24 : 13);

    /* Zeros — each one breathes gently so the plane never looks frozen */
    zeros.forEach((z, i) => {
      const zRe = offLineNow ? (0.5 + scatterRe[i]) : 0.5;
      const xPos = px(zRe), yPos = py(z);
      const pulse = 1 + 0.18 * Math.sin(time * 1.8 + i * 0.9);
      ctx.save();
      ctx.shadowColor = ZERO_CLR;
      ctx.shadowBlur = 4 * pulse;
      ctx.beginPath();
      ctx.arc(xPos, yPos, 5 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = ZERO_CLR;
      ctx.fill();
      ctx.strokeStyle = ZERO_BD;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      /* Ring pulse fired the instant the cursor crosses this zero */
      if (i === flashZero) {
        const age = time - flashAt;
        if (age >= 0 && age < 0.7) {
          const r = 6 + age * 90;
          const alpha = 1 - age / 0.7;
          ctx.beginPath();
          ctx.arc(xPos, yPos, r, 0, Math.PI * 2);
          ctx.strokeStyle = offLineNow
            ? `rgba(239,68,68,${alpha})`
            : `rgba(245,158,11,${alpha})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
    });

    /* Comet trail behind the moving cursor */
    trail.forEach((pt, i) => {
      const age = (trail.length - i) / trail.length;
      ctx.beginPath();
      ctx.arc(px(cursorRe), py(pt), 6 * (1 - age * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = offLineNow
        ? `rgba(239,68,68,${0.22 * (1 - age)})`
        : `rgba(14,165,233,${0.22 * (1 - age)})`;
      ctx.fill();
    });

    /* Moving cursor, glowing */
    ctx.save();
    ctx.shadowColor = offLineNow ? '#ef4444' : LINE_CLR;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(px(cursorRe), py(t), 8, 0, Math.PI * 2);
    ctx.fillStyle = offLineNow ? '#ef4444' : LINE_CLR;
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.7)' : '#fff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    /* Axis labels */
    ctx.fillStyle = TXT_CLR;
    ctx.font = '700 10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Im(s)', px(-0.1), 18);
    ctx.textAlign = 'left';
    ctx.fillText('Re(s) →', W - 5, py(0) - 6);

    /* Strip label */
    ctx.fillStyle = dark ? 'rgba(167,139,250,0.55)' : 'rgba(124,58,237,0.4)';
    ctx.font = '600 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('critical strip', px(0.5), py(-1.5));
  }

  function refreshText() {
    const reStr = offLine ? '0.75' : '½';
    tDisp.textContent = `s = ${reStr} + ${currentT.toFixed(1)}i`;

    const { z, dist } = nearestZero(currentT);
    const proximity = dist < 0.5 ? 'very close!' : dist < 2 ? 'nearby' : 'far away';
    nearEl.innerHTML = `Nearest zero: t ≈ ${z.toFixed(3)} &nbsp;|&nbsp; Distance: ${dist.toFixed(2)} &nbsp;(${proximity})`;

    if (offLine) {
      obsEl.innerHTML = '<strong style="color:#ef4444;">Hypothesis broken!</strong> The zeros have scattered off the critical line. In reality, if even one zero lay off this line, the error in our prime predictions would grow much faster — prime number theory would become far less precise. No such rogue zero has ever been found.';
    } else {
      obsEl.innerHTML = '<strong>What to notice:</strong> The marked sample dots sit on the cyan critical line at Re(s) = ½. The light ring shows when the cursor reaches a marked location. The display illustrates the hypothesis; it is not a proof or a numerical evaluation of ζ(s).';
    }
  }

  function setT(newT, opts) {
    newT = Math.min(52, Math.max(0, newT));
    const crossed = zeros.findIndex(z => (currentT < z && newT >= z) || (currentT > z && newT <= z));
    if (crossed !== -1 && !offLine) { flashZero = crossed; flashAt = elapsed; }
    currentT = newT;
    trail.push(currentT);
    if (trail.length > 14) trail.shift();
    if (!(opts && opts.silent)) slider.value = currentT.toFixed(1);
    refreshText();
    updateAudio(currentT, offLine);
  }

  offBox.addEventListener('change', () => { offLine = offBox.checked; setT(currentT); });
  slider.addEventListener('input', () => {
    stopSweep();
    setT(parseFloat(slider.value));
  });

  /* ── Drag directly on the canvas ── */
  let dragging = false;

  function tFromClientY(clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleY = canvas.height / rect.height;
    const yCanvas = (clientY - rect.top) * scaleY;
    return IM_MIN + (1 - yCanvas / canvas.height) * (IM_MAX - IM_MIN);
  }

  canvas.addEventListener('pointerdown', (e) => {
    stopSweep();
    dragging = true;
    canvas.classList.add('rh-dragging');
    canvas.setPointerCapture(e.pointerId);
    setT(tFromClientY(e.clientY));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    setT(tFromClientY(e.clientY));
  });
  function stopDrag() { dragging = false; canvas.classList.remove('rh-dragging'); }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  /* ── Auto-sweep: watch the cursor travel the line on its own ── */
  function stopSweep() {
    if (!sweeping) return;
    sweeping = false;
    sweepBtn.setAttribute('aria-pressed', 'false');
    sweepBtn.innerHTML = '<span aria-hidden="true">▶</span> Auto-sweep';
  }
  sweepBtn.addEventListener('click', () => {
    sweeping = !sweeping;
    sweepBtn.setAttribute('aria-pressed', String(sweeping));
    sweepBtn.innerHTML = sweeping
      ? '<span aria-hidden="true">⏸</span> Pause sweep'
      : '<span aria-hidden="true">▶</span> Auto-sweep';
  });

  /* ── Sound: hear the zeros ──
     A tone whose pitch tracks t, and whose volume drops to near-silence
     exactly at a zero — a literal version of the "points of silence" idea.
     Off-line mode removes that clean silence: the tone stays audible and
     detuned, since a rogue zero would mean nothing cancels cleanly. */
  let audioCtx = null, osc = null, gainNode = null, soundOn = false;

  function ensureAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    osc = audioCtx.createOscillator();
    gainNode = audioCtx.createGain();
    osc.type = 'sine';
    gainNode.gain.value = 0;
    osc.connect(gainNode).connect(audioCtx.destination);
    osc.start();
  }

  function updateAudio(t, offLineNow) {
    if (!soundOn || !audioCtx) return;
    const { dist } = nearestZero(t);
    const freq = 220 + t * 8;
    const now = audioCtx.currentTime;
    osc.frequency.setTargetAtTime(offLineNow ? freq * 1.015 : freq, now, 0.03);
    let vol;
    if (offLineNow) {
      /* never truly silences — the "hypothesis broken" sound stays present */
      vol = 0.12 + 0.03 * Math.sin(t * 3);
    } else {
      /* dips to near-zero right at a zero, like a tuning fork going silent */
      vol = 0.16 * Math.min(1, dist / 1.2);
    }
    gainNode.gain.setTargetAtTime(vol, now, 0.04);
  }

  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.innerHTML = soundOn
      ? '<span aria-hidden="true">🔊</span> Sound'
      : '<span aria-hidden="true">🔈</span> Sound';
    if (soundOn) {
      ensureAudio();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      updateAudio(currentT, offLine);
    } else if (gainNode) {
      gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
    }
  });

  /* ── Animation loop: always running so the plane keeps breathing,
     and drives auto-sweep + flash/trail decay when active ── */
  SimKit.loop((dt) => {
    elapsed += dt;
    if (sweeping) {
      let next = currentT + SWEEP_SPEED * dt;
      if (next > 52) { next = 0; trail.length = 0; }
      setT(next);
    }
    draw(currentT, offLine, elapsed);
  }, { el: document.getElementById('rh-plane') });

  refreshText();
})();

/* ════════════════════════════════════════════════════
   WAVE COMPOSITION VISUALIZER
════════════════════════════════════════════════════ */
(function () {
  const canvas  = document.getElementById('rh-wave');
  const ctx     = SimKit.canvas2d(canvas, { dpr: false }).ctx;
  const slider  = document.getElementById('rh-wave-slider');
  const countEl = document.getElementById('rh-wave-count-val');

  /* First 10 zero imaginary values */
  const zeros = [14.134, 21.022, 25.010, 30.424, 32.935, 37.586, 40.918, 43.327, 48.005, 49.773];
  const colors = ['#7c3aed','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316','#84cc16','#ec4899'];

  let n = parseInt(slider.value);
  let elapsed = 0;

  function drawWaves(time) {
    const dark = document.documentElement.dataset.lighting === 'night';
    const W = canvas.width, H = canvas.height;
    const MID = H / 2;
    const AMP = H / 4;

    const grad = ctx.createLinearGradient(0, 0, W, 0);
    if (dark) { grad.addColorStop(0, '#201830'); grad.addColorStop(1, '#1c1c1e'); }
    else { grad.addColorStop(0, '#eef2ff'); grad.addColorStop(1, '#f8f8ff'); }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* Baseline */
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(0, MID); ctx.lineTo(W, MID); ctx.stroke();
    ctx.setLineDash([]);

    /* Individual waves — actually traveling, like real propagating sound,
       each at a speed tied to its own zero's frequency */
    for (let wi = 0; wi < n; wi++) {
      const freq = zeros[wi] / 50;
      const amp  = AMP / Math.sqrt(wi + 1);
      const phase = time * (0.6 + wi * 0.12);

      ctx.strokeStyle = colors[wi] + '77';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 2) {
        const y = MID - amp * Math.sin(freq * (x / W) * Math.PI * 2 * 3 - phase);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    /* Composite sum, glowing to read as the "hero" signal */
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(245,245,247,0.5)' : 'rgba(124,58,237,0.4)';
    ctx.shadowBlur = 6;
    ctx.strokeStyle = dark ? 'rgba(245,245,247,0.92)' : '#1d1d1f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 2) {
      let sumY = 0;
      for (let wi = 0; wi < n; wi++) {
        const freq = zeros[wi] / 50;
        const amp  = AMP / Math.sqrt(wi + 1);
        const phase = time * (0.6 + wi * 0.12);
        sumY += amp * Math.sin(freq * (x / W) * Math.PI * 2 * 3 - phase);
      }
      const y = MID - sumY;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    /* Legend */
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.55)' : '#8898aa';
    ctx.textAlign = 'left';
    ctx.fillText(`${n} zero${n > 1 ? 's' : ''} combined — waves are actually traveling`, 10, H - 8);

    ctx.fillStyle = dark ? 'rgba(245,245,247,0.8)' : '#1d1d1f';
    ctx.textAlign = 'right';
    ctx.fillText('— composite signal', W - 10, H - 8);
  }

  slider.addEventListener('input', () => {
    n = parseInt(slider.value);
    countEl.textContent = n;
  });

  SimKit.loop((dt) => {
    elapsed += dt;
    drawWaves(elapsed);
  }, { el: SimKit.stage('#rh-wave') });
})();

/* ════════════════════════════════════════════════════
   REAL PRIME-COUNTING CHART (actual computed data)
════════════════════════════════════════════════════ */
(function () {
  const canvas  = document.getElementById('rh-real-primes');
  const ctx     = SimKit.canvas2d(canvas, { dpr: false }).ctx;
  const caption = document.getElementById('rh-real-primes-caption');
  const MAX_X = 100;

  /* Sieve of Eratosthenes — these are genuinely computed, not decorative */
  const isPrime = new Array(MAX_X + 1).fill(true);
  isPrime[0] = isPrime[1] = false;
  for (let i = 2; i * i <= MAX_X; i++) {
    if (isPrime[i]) for (let j = i * i; j <= MAX_X; j += i) isPrime[j] = false;
  }
  const piActual = new Array(MAX_X + 1).fill(0);
  for (let x = 1; x <= MAX_X; x++) piActual[x] = piActual[x - 1] + (isPrime[x] ? 1 : 0);
  const estimate = x => x < 2 ? 0 : x / Math.log(x);

  const padL = 30, padB = 18, padT = 10, padR = 10;
  const plotW = () => canvas.width - padL - padR, plotH = () => canvas.height - padT - padB;
  const maxY = piActual[MAX_X] + 4;
  const px = x => padL + (x / MAX_X) * plotW();
  const py = y => padT + plotH() - (y / maxY) * plotH();

  let reveal = 0;      /* 0→1 draw-in animation on first paint */
  let hoverX = null;   /* live hover crosshair */

  function draw() {
    const dark = document.documentElement.dataset.lighting === 'night';
    const W = canvas.width, H = canvas.height;
    const revealX = reveal * MAX_X;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = dark ? '#1c1c1e' : '#f8f8ff';
    ctx.fillRect(0, 0, W, H);

    /* Gridlines */
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.font = '9px Inter, sans-serif';
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.45)' : '#8898aa';
    for (let y = 0; y <= maxY; y += 5) {
      ctx.beginPath(); ctx.moveTo(padL, py(y)); ctx.lineTo(W - padR, py(y)); ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(String(y), padL - 4, py(y) + 3);
    }
    [0, 25, 50, 75, 100].forEach(x => {
      ctx.textAlign = 'center';
      ctx.fillText(String(x), px(x), H - 4);
    });

    /* Real π(x) — actual step function, glowing, drawing itself in */
    ctx.save();
    ctx.shadowColor = 'rgba(124,58,237,0.5)';
    ctx.shadowBlur = 4;
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    for (let x = 1; x <= MAX_X && x <= revealX; x++) {
      ctx.lineTo(px(x), py(piActual[x - 1]));
      ctx.lineTo(px(x), py(piActual[x]));
    }
    ctx.stroke();
    ctx.restore();

    /* Smooth estimate x/ln(x) */
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let x = 2; x <= MAX_X && x <= revealX; x++) {
      const yy = py(estimate(x));
      if (x === 2) ctx.moveTo(px(x), yy); else ctx.lineTo(px(x), yy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    /* Legend */
    ctx.textAlign = 'left';
    ctx.font = '700 10px Inter, sans-serif';
    ctx.fillStyle = '#7c3aed';
    ctx.fillText('— actual π(x): real primes counted', padL + 4, padT + 12);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText('- - estimate x/ln(x)', padL + 4, padT + 26);

    /* Hover crosshair + tooltip: read the exact numbers at any x */
    if (hoverX !== null && reveal >= 1) {
      const xi = Math.max(1, Math.min(MAX_X, Math.round(hoverX)));
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(px(xi), padT); ctx.lineTo(px(xi), H - padB); ctx.stroke();
      ctx.setLineDash([]);

      [['#7c3aed', piActual[xi]], ['#0ea5e9', estimate(xi)]].forEach(([color, val]) => {
        ctx.beginPath();
        ctx.arc(px(xi), py(val), 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = dark ? '#1c1c1e' : '#f8f8ff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      const label = `x=${xi} · π(x)=${piActual[xi]} · est.=${estimate(xi).toFixed(1)}`;
      ctx.font = '700 10px Inter, sans-serif';
      const tw = ctx.measureText(label).width + 12;
      let tx = px(xi) + 8;
      if (tx + tw > W - 4) tx = px(xi) - tw - 8;
      const ty = padT + 2;
      ctx.fillStyle = dark ? 'rgba(28,28,30,0.92)' : 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(tx, ty, tw, 18, 5) : ctx.rect(tx, ty, tw, 18);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark ? '#f5f5f7' : '#1d1d1f';
      ctx.textAlign = 'left';
      ctx.fillText(label, tx + 6, ty + 13);
    }
  }

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const xCanvas = (e.clientX - rect.left) * scaleX;
    hoverX = ((xCanvas - padL) / plotW()) * MAX_X;
    draw();
  });
  canvas.addEventListener('pointerleave', () => { hoverX = null; draw(); });

  const trueCount = piActual[MAX_X];
  const est100 = estimate(MAX_X);
  caption.textContent = `There are exactly ${trueCount} primes below 100 (computed live in your browser). The smooth estimate 100/ln(100) predicts ${est100.toFixed(1)} — an error of ${(trueCount - est100).toFixed(1)}. That gap is precisely what Riemann's zero-waves correct for. Hover the chart to read exact values.`;

  let revealLoop = SimKit.loop((dt) => {
    reveal = Math.min(1, reveal + dt / 1.1);
    draw();
    if (reveal >= 1) revealLoop.stop();
  }, { el: SimKit.stage('#rh-real-primes') });

  const obs = new MutationObserver(draw);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-lighting'] });
})();
