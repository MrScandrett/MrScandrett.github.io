/* sound-and-vibration.js: particle field, pressure graph and tone for the Sound & Vibration lesson. */
(function () {
  'use strict';
  const canvas = document.getElementById('sv-canvas');
  const graphCanvas = document.getElementById('sv-graph');
  if (!canvas || !graphCanvas) return;

  const ctx = canvas.getContext('2d');
  const gctx = graphCanvas.getContext('2d');

  const fSlider = document.getElementById('sv-f-slider');
  const aSlider = document.getElementById('sv-a-slider');
  const pauseBtn = document.getElementById('sv-pause-btn');
  const audioBtn = document.getElementById('sv-audio-btn');
  const trackBox = document.getElementById('sv-track-box');

  let freq = 440;
  let ampScale = 0.6;
  let waveSpeed = 343; // m/s
  let paused = false;
  let t = 0;
  let audioCtx = null;
  let oscNode = null;
  let gainNode = null;
  let isPlayingAudio = false;

  // The canvas shows a window this wide, slowed so that 440 Hz swings at a watchable pace.
  const WINDOW_M = 3;
  const SLOWDOWN = 770;
  const COLS = 72;
  const ROWS = 14;
  const particles = [];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      particles.push({
        col: c,
        row: r,
        x0Frac: (c + 0.5) / COLS,
        y0Frac: (r + 0.5) / ROWS,
        jitterY: (Math.random() - 0.5) * 0.03
      });
    }
  }
  const trackedParticle = particles[Math.floor(particles.length / 2) + 1];

  function updateReadouts() {
    const wl = waveSpeed / freq;
    const periodMs = (1000 / freq).toFixed(2);
    document.getElementById('sv-r-f').textContent = freq + ' Hz';
    document.getElementById('sv-r-v').textContent = waveSpeed + ' m/s';
    document.getElementById('sv-r-wl').textContent = wl.toFixed(2) + ' m';
    document.getElementById('sv-r-t').textContent = periodMs + ' ms';
    document.getElementById('sv-side-f-val').textContent = freq + ' Hz';
    document.getElementById('sv-side-a-val').textContent = Math.round(ampScale * 100) + '%';

    if (oscNode && audioCtx && isPlayingAudio) {
      oscNode.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.02);
    }
  }

  function fit(c, context, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = c.clientWidth || 600;
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    return width;
  }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function draw(dt) {
    const H = 260, GH = 80;
    const W = fit(canvas, ctx, H);
    const GW = fit(graphCanvas, gctx, GH);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#070e17';
    ctx.fillRect(0, 0, W, H);

    const wavelength = waveSpeed / freq;
    const k = 2 * Math.PI * WINDOW_M / wavelength; // phase across the window
    const phase = 2 * Math.PI * freq * t / SLOWDOWN;

    // Draw particle lattice
    // Exaggerated, but never so far that particles would pass each other.
    const maxDisp = Math.min(26, 0.75 * W / k) * ampScale;

    particles.forEach((p) => {
      const eqX = p.x0Frac * W;
      const eqY = (p.y0Frac + p.jitterY) * H;
      const disp = maxDisp * Math.cos(k * p.x0Frac - phase);
      const curX = eqX + disp;

      const isTracked = trackBox.checked && p === trackedParticle;
      ctx.beginPath();
      ctx.arc(curX, eqY, isTracked ? 5.5 : 2, 0, Math.PI * 2);

      if (isTracked) {
        ctx.fillStyle = '#f59e0b';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw equilibrium home marker
        ctx.strokeStyle = 'rgba(245,158,11,0.5)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(eqX, eqY - 14);
        ctx.lineTo(eqX, eqY + 14);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(125,211,252,0.72)';
        ctx.fill();
      }
    });

    // Pressure wave graph below
    gctx.clearRect(0, 0, GW, GH);
    gctx.fillStyle = '#040910';
    gctx.fillRect(0, 0, GW, GH);

    // Zero-pressure axis
    gctx.strokeStyle = 'rgba(255,255,255,0.15)';
    gctx.beginPath();
    gctx.moveTo(0, GH / 2);
    gctx.lineTo(GW, GH / 2);
    gctx.stroke();

    // Plot gauge pressure wave (90 deg out of phase with displacement: d(disp)/dx)
    gctx.beginPath();
    gctx.strokeStyle = '#38bdf8';
    gctx.lineWidth = 2;
    for (let px = 0; px <= GW; px += 2) {
      const xFrac = px / GW;
      const pressure = Math.sin(k * xFrac - phase) * ampScale;
      const py = GH / 2 - pressure * (GH / 2 - 8);
      if (px === 0) gctx.moveTo(px, py); else gctx.lineTo(px, py);
    }
    gctx.stroke();

    // Graph labels
    gctx.font = '12px Inter, sans-serif';
    gctx.fillStyle = 'rgba(255,255,255,0.75)';
    gctx.fillText('+P (compression)', 8, 14);
    gctx.fillText('-P (rarefaction)', 8, GH - 6);

    gctx.textAlign = 'right';
    gctx.fillText('window: ' + WINDOW_M + ' m', GW - 8, 14);
    gctx.textAlign = 'left';

    if (!calm.matches && !paused) t += Math.min(dt || 0, 0.05);
  }

  // Controls
  fSlider.addEventListener('input', (e) => {
    freq = parseInt(e.target.value);
    updateReadouts();
    if (paused) draw(0);
  });

  aSlider.addEventListener('input', (e) => {
    ampScale = parseInt(e.target.value) / 100;
    updateReadouts();
    if (paused) draw(0);
  });

  document.querySelectorAll('[data-medium]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-medium]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const med = btn.dataset.medium;
      waveSpeed = med === 'steel' ? 5960 : med === 'water' ? 1482 : 343;
      updateReadouts();
      if (paused) draw(0);
    });
  });

  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? '▶ Play' : '⏸ Pause';
    pauseBtn.setAttribute('aria-pressed', String(paused));
    if (!paused) draw(0);
  });

  trackBox.addEventListener('change', () => { if (paused) draw(0); });

  // Keyboard support on canvas
  canvas.parentElement.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      pauseBtn.click();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      freq = Math.min(1000, freq + 20);
      fSlider.value = freq;
      updateReadouts();
      if (paused) draw(0);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      freq = Math.max(100, freq - 20);
      fSlider.value = freq;
      updateReadouts();
      if (paused) draw(0);
    }
  });

  // Web Audio synthesizer
  audioBtn.addEventListener('click', async () => {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();
      oscNode = audioCtx.createOscillator();
      gainNode = audioCtx.createGain();
      oscNode.type = 'sine';
      oscNode.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      oscNode.connect(gainNode).connect(audioCtx.destination);
      oscNode.start();
    }
    if (audioCtx.state === 'suspended') await audioCtx.resume();

    isPlayingAudio = !isPlayingAudio;
    audioBtn.setAttribute('aria-pressed', String(isPlayingAudio));
    if (isPlayingAudio) {
      audioBtn.textContent = '🔇 Stop Tone';
      audioBtn.classList.add('is-active');
      gainNode.gain.setTargetAtTime(0.08, audioCtx.currentTime, 0.03);
    } else {
      audioBtn.textContent = '🔊 Hear Tone';
      audioBtn.classList.remove('is-active');
      gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03);
    }
  });

  window.addEventListener('resize', () => draw(0));
  updateReadouts();
  SimKit.loop(draw, { el: SimKit.stage('#sv-canvas', '#sv-graph') });

  window.svCheck = function(n, ans, tol) {
    const val = parseFloat(document.getElementById('svans-' + n).value);
    const fb = document.getElementById('svfb-' + n);
    const hint = document.getElementById('svhint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'sv-feedback err'; return; }
    if (Math.abs(val - ans) <= tol) { fb.textContent = '✓ Correct!'; fb.className = 'sv-feedback ok'; }
    else { fb.textContent = '✗ Try again.'; fb.className = 'sv-feedback err'; hint.style.display = 'block'; }
  };

  window.svCheckText = function(n, ans) {
    const el = document.getElementById('svans-' + n);
    const fb = document.getElementById('svfb-' + n);
    const hint = document.getElementById('svhint-' + n);
    if (el.value === ans) { fb.textContent = '✓ Correct!'; fb.className = 'sv-feedback ok'; }
    else { fb.textContent = '✗ Try again.'; fb.className = 'sv-feedback err'; hint.style.display = 'block'; }
  };
})();
