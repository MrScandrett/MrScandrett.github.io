/**
 * Phase 3 Ocean Pipeline comparison lab for CGI Water.
 *
 * Draws four synchronized 2D canvases illustrating the four stages of a CG
 * water pipeline:
 *   1. mesh   — displaced vertex silhouette and wireframe lines
 *   2. normal — normal-map perturbation grid (RGB encoded ripples)
 *   3. light  — Fresnel/specular crest highlights
 *   4. final  — time-animated phase progression
 */

import {
  DEFAULT_MAX_DT,
  pipelineNormalRgb,
  pipelineWave,
  stepPipelinePhase,
} from './cgi-water-math.mjs';

const PANEL_IDS = ['mesh', 'normal', 'light', 'final'];

function initPipelineLab() {
  const canvases = PANEL_IDS.map((id) => document.getElementById(`water-p3-${id}`));
  if (canvases.some((el) => !el)) return;

  const heightInput = document.getElementById('water-p3-height');
  const detailInput = document.getElementById('water-p3-detail');
  const toggleBtn = document.getElementById('water-p3-motion');
  const statusEl = document.getElementById('water-p3-status');
  if (!heightInput || !detailInput || !toggleBtn || !statusEl) return;

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const prefersReducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  let phase = 0;
  let running = !prefersReducedMotion;
  let loopHandle = null;

  /**
   * Render a single stage canvas (`mesh`, `normal`, `light`, or `final`).
   * @param {HTMLCanvasElement} canvas
   * @param {string} kind
   */
  function drawCanvas(canvas, kind) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const amp = Number(heightInput.value);
    const detail = Number(detailInput.value);

    ctx.clearRect(0, 0, w, h);

    // Sky backdrop gradient shared across all four panels
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#08233a');
    sky.addColorStop(1, '#0a5068');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Panel 2: Normal-map RGB tile grid (ripples encoded without moving vertices)
    if (kind === 'normal') {
      for (let y = 0; y < h; y += 8) {
        for (let x = 0; x < w; x += 8) {
          const [r, g, b] = pipelineNormalRgb(x, y, detail, phase);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x, y, 8, 8);
        }
      }
      return;
    }

    // Panels 1, 3, and 4: displaced water silhouette
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 3) {
      const y = h * 0.52 - pipelineWave(x, phase) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    const water = ctx.createLinearGradient(0, h * 0.3, 0, h);
    water.addColorStop(0, kind === 'mesh' ? '#166c86' : '#168aad');
    water.addColorStop(1, '#032838');
    ctx.fillStyle = water;
    ctx.fill();

    if (kind === 'mesh') {
      // Wireframe perspective rib lines showing displaced mesh columns
      ctx.strokeStyle = 'rgba(210,247,255,.45)';
      for (let x = 0; x < w; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, h * 0.45);
        ctx.lineTo(x + 18, h);
        ctx.stroke();
      }
      return;
    }

    // Lit surface crest and specular glints
    ctx.strokeStyle = '#d8fbff';
    ctx.lineWidth = kind === 'final' ? 3 : 2;
    ctx.stroke();

    const glintAlpha = kind === 'light' ? 0.55 : 0.28;
    ctx.fillStyle = `rgba(255,255,255,${glintAlpha})`;
    for (let x = 0; x < w; x += 28) {
      const y = h * 0.52 - pipelineWave(x, phase) * amp;
      ctx.fillRect(x, y - 2, 14, 3);
    }
  }

  function drawAll() {
    for (let i = 0; i < canvases.length; i += 1) {
      drawCanvas(canvases[i], PANEL_IDS[i]);
    }
  }

  function syncMotionUi(mode) {
    toggleBtn.setAttribute('aria-pressed', String(running));
    if (mode === 'reduced-init') {
      toggleBtn.textContent = 'Play motion';
      statusEl.textContent =
        'Motion starts paused (reduced motion). Press Play motion to animate the wave phase.';
    } else if (running) {
      toggleBtn.textContent = 'Pause motion';
      statusEl.textContent =
        mode === 'resume'
          ? 'Motion resumed. Phase now advances in the final render.'
          : 'Motion is running. Watch the final panel advance while the underlying jobs remain distinct.';
    } else {
      toggleBtn.textContent = 'Resume motion';
      statusEl.textContent =
        'Motion paused. Compare geometry with the normal-map illusion frame by frame.';
    }
  }

  function stepFrame(dt) {
    if (running) {
      phase = stepPipelinePhase(phase, dt, true, DEFAULT_MAX_DT);
    }
    drawAll();
  }

  function onSliderInput() {
    statusEl.textContent =
      `All four panels now use wave height ${heightInput.value} and detail level ${detailInput.value}. Compare which silhouettes actually moved.`;
    drawAll();
  }

  heightInput.addEventListener('input', onSliderInput);
  detailInput.addEventListener('input', onSliderInput);

  toggleBtn.addEventListener('click', () => {
    running = !running;
    if (running) {
      syncMotionUi('resume');
      if (loopHandle) loopHandle.resume();
    } else {
      if (loopHandle) loopHandle.pause();
      syncMotionUi('pause');
      drawAll();
    }
  });

  if (window.SimKit && window.SimKit.loop) {
    const stageEl = window.SimKit.stage(...canvases);
    loopHandle = window.SimKit.loop(stepFrame, { el: stageEl, maxDt: DEFAULT_MAX_DT });
    if (!running) {
      loopHandle.pause();
      drawAll();
    }
  } else {
    drawAll();
  }

  syncMotionUi(prefersReducedMotion ? 'reduced-init' : 'init');

  window.__cgiWaterPipeline = {
    getPhase: () => phase,
    setPhase: (nextPhase) => {
      phase = Number.isFinite(nextPhase) ? nextPhase : 0;
      drawAll();
    },
    isRunning: () => running,
    drawAll,
  };
}

initPipelineLab();
