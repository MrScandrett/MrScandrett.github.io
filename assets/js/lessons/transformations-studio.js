/* transformations-studio.js — interactive coordinate-plane transformations studio. */
import {
  CHALLENGES,
  PRESET_SHAPES,
  applyPipeline,
  classifyRelation,
  describeStepRule,
  shapesMatch,
} from './transformations-core.mjs';

(function () {
  'use strict';

  const canvas = document.getElementById('ts-canvas');
  if (!canvas || !window.SimKit) return;

  const RANGE = 10; // -10 .. 10 grid

  const state = {
    mode: 'reflect',
    shapeId: 'flag',
    challengeId: 'none',
    translate: { type: 'translate', dx: 3, dy: 2 },
    reflect: { type: 'reflect', axis: 'y' },
    rotate: { type: 'rotate', deg: 90 },
    dilate: { type: 'dilate', k: 1.5 },
    chain1: { type: 'reflect', axis: 'x' },
    chain2: { type: 'translate', dx: 2, dy: 0 },
  };

  const els = {
    tabs: Array.from(document.querySelectorAll('#ts-mode-tabs [role="tab"]')),
    panels: Array.from(document.querySelectorAll('[data-ts-controls]')),
    shape: document.getElementById('ts-shape'),
    challenge: document.getElementById('ts-challenge'),
    challengeStatus: document.getElementById('ts-challenge-status'),
    dx: document.getElementById('ts-dx'),
    dy: document.getElementById('ts-dy'),
    dxOut: document.getElementById('ts-dx-out'),
    dyOut: document.getElementById('ts-dy-out'),
    axisBtns: Array.from(document.querySelectorAll('[data-ts-axis]')),
    degBtns: Array.from(document.querySelectorAll('[data-ts-deg]')),
    kSlider: document.getElementById('ts-k'),
    kOut: document.getElementById('ts-k-out'),
    chain1: document.getElementById('ts-chain-1'),
    chain2: document.getElementById('ts-chain-2'),
    rule: document.getElementById('ts-rule'),
    relation: document.getElementById('ts-relation'),
    scale: document.getElementById('ts-scale'),
    orient: document.getElementById('ts-orient'),
    tableBody: document.getElementById('ts-coords-body'),
    reset: document.getElementById('ts-reset'),
  };

  const completedChallenges = new Set();

  function activeSteps() {
    if (state.mode === 'chain') return [state.chain1, state.chain2];
    return [state[state.mode]];
  }

  function stepRuleFor(selValue) {
    if (selValue === 'reflect-x') return { type: 'reflect', axis: 'x' };
    if (selValue === 'reflect-y') return { type: 'reflect', axis: 'y' };
    if (selValue === 'reflect-yx') return { type: 'reflect', axis: 'y=x' };
    if (selValue === 'rotate-90') return { type: 'rotate', deg: 90 };
    if (selValue === 'rotate-180') return { type: 'rotate', deg: 180 };
    if (selValue === 'rotate-270') return { type: 'rotate', deg: 270 };
    if (selValue === 'translate-r1') return { type: 'translate', dx: 1, dy: 0 };
    if (selValue === 'translate-u2') return { type: 'translate', dx: 0, dy: 2 };
    if (selValue === 'dilate-2') return { type: 'dilate', k: 2 };
    return { type: 'translate', dx: 2, dy: 0 };
  }

  function activeChallenge() {
    if (state.challengeId === 'none') return null;
    return CHALLENGES.find((c) => c.id === state.challengeId) || null;
  }

  let viewColors = window.SimKit.theme.colors();

  function drawShapePoly(ctx, pts, toPx, { fill, stroke, lineWidth = 2.4, dash = null, vertexPrefix = '' }) {
    if (!pts.length) return;
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const [px, py] = toPx(p.x, p.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    pts.forEach((p) => {
      const [px, py] = toPx(p.x, p.y);
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = stroke;
      ctx.fill();
      if (vertexPrefix !== null) {
        ctx.fillStyle = viewColors.text || '#111827';
        ctx.fillText(p.label + vertexPrefix, px + 6, py - 5);
      }
    });
    ctx.restore();
  }

  function renderFrame(ctx, w, h) {
    if (!ctx || !w || !h) return;

    const pad = 26;
    const size = Math.min(w - pad * 2, h - pad * 2);
    const ox = w / 2;
    const oy = h / 2;
    const scale = size / (RANGE * 2);
    const toPx = (x, y) => [ox + x * scale, oy - y * scale];

    ctx.clearRect(0, 0, w, h);

    // Subtle paper backing
    ctx.fillStyle = viewColors.bg || '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    for (let g = -RANGE; g <= RANGE; g++) {
      const [gx] = toPx(g, 0);
      const [, gy] = toPx(0, g);
      const major = g === 0;
      const mid = g !== 0 && g % 5 === 0;
      ctx.strokeStyle = major
        ? (viewColors.text || '#1f2937')
        : mid
          ? 'rgba(100,116,139,0.42)'
          : 'rgba(148,163,184,0.22)';
      ctx.lineWidth = major ? 1.8 : 1;

      ctx.beginPath();
      ctx.moveTo(gx, oy - RANGE * scale);
      ctx.lineTo(gx, oy + RANGE * scale);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ox - RANGE * scale, gy);
      ctx.lineTo(ox + RANGE * scale, gy);
      ctx.stroke();

      if (g !== 0 && g % 5 === 0) {
        ctx.fillStyle = viewColors.textMuted || '#64748b';
        ctx.font = '600 10px ui-monospace, monospace';
        ctx.fillText(String(g), gx + 2, oy + 12);
        ctx.fillText(String(g), ox + 4, gy - 3);
      }
    }

    const baseShape = PRESET_SHAPES[state.shapeId].points;
    const steps = activeSteps();
    const { result, stages } = applyPipeline(baseShape, steps);

    // Visual guides for active transformation
    const primaryStep = steps[0];
    ctx.save();
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    if (primaryStep.type === 'reflect') {
      const axis = primaryStep.axis;
      let a = [-RANGE, 0], b = [RANGE, 0];
      if (axis === 'y') { a = [0, -RANGE]; b = [0, RANGE]; }
      else if (axis === 'y=x') { a = [-RANGE, -RANGE]; b = [RANGE, RANGE]; }
      else if (axis === 'y=-x') { a = [-RANGE, RANGE]; b = [RANGE, -RANGE]; }
      const [x1, y1] = toPx(a[0], a[1]);
      const [x2, y2] = toPx(b[0], b[1]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    } else if (primaryStep.type === 'dilate') {
      baseShape.forEach((p, i) => {
        const q = result[i];
        const maxPt = Math.hypot(q.x, q.y) >= Math.hypot(p.x, p.y) ? q : p;
        const [x2, y2] = toPx(maxPt.x, maxPt.y);
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x2, y2); ctx.stroke();
      });
    } else if (primaryStep.type === 'rotate') {
      const p0 = baseShape[0];
      const rPx = Math.hypot(p0.x, p0.y) * scale;
      const startAng = Math.atan2(-p0.y, p0.x);
      const rad = (Number(primaryStep.deg || 0) * Math.PI) / 180;
      if (rPx > 2 && Math.abs(rad) > 0.01) {
        ctx.beginPath();
        ctx.arc(ox, oy, rPx, startAng, startAng - rad, rad > 0);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Target challenge ghost if active
    const chal = activeChallenge();
    if (chal) {
      const targetPts = applyPipeline(PRESET_SHAPES[chal.shape].points, chal.steps).result;
      drawShapePoly(ctx, targetPts, toPx, {
        fill: 'rgba(22, 163, 74, 0.14)',
        stroke: '#15803d',
        lineWidth: 2,
        dash: [6, 4],
        vertexPrefix: null,
      });
    }

    // Pre-image
    drawShapePoly(ctx, baseShape, toPx, {
      fill: 'rgba(37, 99, 235, 0.16)',
      stroke: '#2563eb',
      lineWidth: 2.2,
      vertexPrefix: '',
    });

    // Intermediate step in Chain mode
    if (state.mode === 'chain' && stages.length === 2) {
      drawShapePoly(ctx, stages[0], toPx, {
        fill: 'rgba(148, 163, 184, 0.14)',
        stroke: '#64748b',
        lineWidth: 1.6,
        dash: [4, 4],
        vertexPrefix: '₁',
      });
    }

    // Final image
    drawShapePoly(ctx, result, toPx, {
      fill: 'rgba(234, 88, 12, 0.2)',
      stroke: '#ea580c',
      lineWidth: 2.5,
      vertexPrefix: '′',
    });
  }

  const surface = window.SimKit.canvas2d(canvas, {
    onResize(ctx, w, h) { renderFrame(ctx, w, h); },
  });

  function renderCanvas() {
    renderFrame(surface.ctx, surface.width, surface.height);
  }

  function updateReadouts() {
    const baseShape = PRESET_SHAPES[state.shapeId].points;
    const steps = activeSteps();
    const { result } = applyPipeline(baseShape, steps);
    const rel = classifyRelation(baseShape, result);

    if (els.rule) {
      els.rule.textContent = steps.map(describeStepRule).join('  →  ');
    }
    if (els.relation) els.relation.textContent = rel.label;
    if (els.scale) els.scale.textContent = `k = ${rel.scaleFactor} (Area ×${rel.areaRatio})`;
    if (els.orient) els.orient.textContent = rel.orientationFlipped ? 'Flipped (Mirror)' : 'Preserved';

    if (els.tableBody) {
      els.tableBody.textContent = '';
      baseShape.forEach((p, i) => {
        const q = result[i];
        const tr = document.createElement('tr');
        const td1 = document.createElement('td'); td1.textContent = p.label;
        const td2 = document.createElement('td'); td2.textContent = `(${p.x}, ${p.y})`;
        const td3 = document.createElement('td'); td3.textContent = `(${q.x}, ${q.y})`;
        tr.append(td1, td2, td3);
        els.tableBody.appendChild(tr);
      });
    }

    const chal = activeChallenge();
    if (els.challengeStatus) {
      if (!chal) {
        els.challengeStatus.textContent = `Free Explore · ${completedChallenges.size} of ${CHALLENGES.length} challenges solved`;
        els.challengeStatus.dataset.done = 'false';
      } else {
        const expected = applyPipeline(PRESET_SHAPES[chal.shape].points, chal.steps).result;
        const hit = state.shapeId === chal.shape && shapesMatch(result, expected);
        if (hit) completedChallenges.add(chal.id);
        els.challengeStatus.dataset.done = hit ? 'true' : 'false';
        els.challengeStatus.textContent = hit
          ? `Matched! ${completedChallenges.size} of ${CHALLENGES.length} solved.`
          : `${chal.hint} (${completedChallenges.size} of ${CHALLENGES.length} solved)`;
      }
    }

    renderCanvas();
  }

  function setMode(mode) {
    state.mode = mode;
    els.tabs.forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.tsMode === mode));
    });
    els.panels.forEach((panel) => {
      panel.hidden = panel.dataset.tsControls !== mode;
    });
    updateReadouts();
  }

  els.tabs.forEach((tab) => {
    tab.addEventListener('click', () => setMode(tab.dataset.tsMode));
  });

  if (els.shape) {
    els.shape.addEventListener('change', () => {
      state.shapeId = els.shape.value;
      updateReadouts();
    });
  }

  if (els.challenge) {
    els.challenge.addEventListener('change', () => {
      state.challengeId = els.challenge.value;
      const chal = activeChallenge();
      if (chal) {
        state.shapeId = chal.shape;
        if (els.shape) els.shape.value = chal.shape;
      }
      updateReadouts();
    });
  }

  function bindRange(input, outEl, key) {
    if (!input) return;
    input.addEventListener('input', () => {
      const val = Number(input.value);
      state.translate[key] = val;
      if (outEl) outEl.textContent = String(val);
      updateReadouts();
    });
  }
  bindRange(els.dx, els.dxOut, 'dx');
  bindRange(els.dy, els.dyOut, 'dy');

  els.axisBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.reflect.axis = btn.dataset.tsAxis;
      els.axisBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      updateReadouts();
    });
  });

  els.degBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.rotate.deg = Number(btn.dataset.tsDeg);
      els.degBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      updateReadouts();
    });
  });

  if (els.kSlider) {
    els.kSlider.addEventListener('input', () => {
      state.dilate.k = Number(els.kSlider.value);
      if (els.kOut) els.kOut.textContent = String(state.dilate.k);
      updateReadouts();
    });
  }

  if (els.chain1) {
    els.chain1.addEventListener('change', () => {
      state.chain1 = stepRuleFor(els.chain1.value);
      updateReadouts();
    });
  }
  if (els.chain2) {
    els.chain2.addEventListener('change', () => {
      state.chain2 = stepRuleFor(els.chain2.value);
      updateReadouts();
    });
  }

  if (els.reset) {
    els.reset.addEventListener('click', () => {
      state.translate = { type: 'translate', dx: 3, dy: 2 };
      state.reflect = { type: 'reflect', axis: 'y' };
      state.rotate = { type: 'rotate', deg: 90 };
      state.dilate = { type: 'dilate', k: 1.5 };
      if (els.dx) els.dx.value = '3';
      if (els.dy) els.dy.value = '2';
      if (els.dxOut) els.dxOut.textContent = '3';
      if (els.dyOut) els.dyOut.textContent = '2';
      if (els.kSlider) els.kSlider.value = '1.5';
      if (els.kOut) els.kOut.textContent = '1.5';
      els.axisBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tsAxis === 'y')));
      els.degBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tsDeg === '90')));
      updateReadouts();
    });
  }

  // Practice checks
  document.querySelectorAll('.ts-practice-item').forEach((item) => {
    const input = item.querySelector('input');
    const btn = item.querySelector('button');
    const fb = item.querySelector('.ts-fb');
    const check = () => {
      const ans = String(item.dataset.answer || '').trim().toLowerCase();
      const got = String(input.value || '').trim().toLowerCase().replace(/\s+/g, '');
      const ok = got === ans.replace(/\s+/g, '');
      fb.textContent = ok ? 'Correct!' : 'Try again: ' + item.dataset.hint;
      fb.dataset.state = ok ? 'ok' : 'no';
    };
    btn?.addEventListener('click', check);
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
  });

  window.SimKit.theme.onChange(() => {
    viewColors = window.SimKit.theme.colors();
    renderCanvas();
  });

  setMode('reflect');
})();
