/* light-and-shadows.js: the shadow bench and practice checks for the Light & Shadows lesson.
 * LightShadows.geometry() is pure; tests: node --test tests/physics-foundations.test.mjs */
(function () {
  'use strict';

  /**
   * A light of radius R, a ball of radius r at distance D from it, and a screen d beyond the ball.
   * inner: half-width of the umbra on the screen; negative once the umbra has ended (then the antumbra is -inner).
   * outer: half-width of the whole shadow. cone: length of the umbra behind the ball.
   */
  function geometry(R, r, D, d) {
    const inner = r - (R - r) * d / D;
    const outer = r + (R + r) * d / D;
    return {
      inner, outer,
      cone: R > r ? r * D / (R - r) : Infinity,
      penumbra: outer - Math.abs(inner),
      view: Math.abs(inner) < 0.5 ? 'Just covered' : inner > 0 ? 'Total eclipse' : 'Ring (annular)'
    };
  }
  window.LightShadows = { geometry };

  const canvas = document.getElementById('ls-canvas');
  const ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  // The bench is 640 × 320 units (1 unit = 1 cm), scaled to whatever width there is.
  const WORLD_W = 640, WORLD_H = 320, SOURCE_X = 60, GAP = 40;
  const $ = id => document.getElementById(id);
  const sliders = { R: $('ls-sr-slider'), r: $('ls-or-slider'), ball: $('ls-ox-slider'), screen: $('ls-sx-slider') };
  const PRESETS = {
    'ls-reset-btn': { R: 40, r: 28, ball: 230, screen: 480 },
    'ls-preset-sun': { R: 56, r: 20, ball: 210, screen: 420 },
    'ls-preset-point': { R: 2, r: 26, ball: 220, screen: 460 }
  };
  const state = { ...PRESETS['ls-reset-btn'] };
  let scale = 1, offsetX = 0, dragging = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.parentElement.clientWidth || WORLD_W;
    scale = Math.min(width / WORLD_W, 1.35);
    offsetX = (width - WORLD_W * scale) / 2;
    const height = Math.round(WORLD_H * scale);
    canvas.style.height = height + 'px';
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, 0);
    draw();
  }

  function polygon(points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, dash) {
    ctx.beginPath();
    ctx.setLineDash(dash || []);
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function disc(x, y, radius, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }

  function draw() {
    const { R, r, ball, screen } = state;
    const g = geometry(R, r, ball - SOURCE_X, screen - ball);
    const cy = WORLD_H / 2;
    ctx.fillStyle = '#273449';
    ctx.fillRect(-offsetX / scale, 0, WORLD_W + 2 * offsetX / scale, WORLD_H);
    ctx.save();
    ctx.beginPath(); ctx.rect(-offsetX / scale, 0, screen + offsetX / scale, WORLD_H); ctx.clip();

    polygon([[ball, cy - r], [screen, cy - g.outer], [screen, cy + g.outer], [ball, cy + r]], 'rgba(8, 14, 26, 0.55)');
    if (g.inner >= 0) {
      polygon([[ball, cy - r], [screen, cy - g.inner], [screen, cy + g.inner], [ball, cy + r]], '#000');
    } else {
      const tip = ball + g.cone;
      polygon([[ball, cy - r], [tip, cy], [ball, cy + r]], '#000');
      polygon([[tip, cy], [screen, cy + g.inner], [screen, cy - g.inner]], 'rgba(251, 191, 36, 0.35)');
    }
    // Same-side rays close in on the umbra; opposite-side rays spread out to the edge of the penumbra.
    line(SOURCE_X, cy - R, screen, cy - g.inner, '#fde047');
    line(SOURCE_X, cy + R, screen, cy + g.inner, '#fde047');
    line(SOURCE_X, cy + R, screen, cy - g.outer, '#7dd3fc', [6, 4]);
    line(SOURCE_X, cy - R, screen, cy + g.outer, '#7dd3fc', [6, 4]);
    ctx.restore();

    disc(SOURCE_X, cy, R, '#fde047');
    disc(ball, cy, r, '#475569', '#cbd5e1');

    // The screen, shaded by how much light reaches each height.
    const shade = ctx.createLinearGradient(0, cy - g.outer, 0, cy + g.outer);
    const edge = Math.min(0.499, (g.outer - Math.abs(g.inner)) / (2 * g.outer));
    const core = g.inner >= 0 ? '#000000' : '#6b7280';
    shade.addColorStop(0, '#f8fafc'); shade.addColorStop(edge, core);
    shade.addColorStop(1 - edge, core); shade.addColorStop(1, '#f8fafc');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(screen, 8, 9, WORLD_H - 32);
    ctx.fillStyle = shade;
    const top = Math.max(8, cy - g.outer);
    ctx.fillRect(screen, top, 9, Math.min(WORLD_H - 24, cy + g.outer) - top);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `600 ${Math.max(12, 12 / scale)}px "IBM Plex Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Light', SOURCE_X, WORLD_H - 8);
    ctx.fillText('Ball', ball, WORLD_H - 8);
    ctx.fillText('Screen', screen, WORLD_H - 8);

    // What an eye at the middle of the screen sees, both discs at their true relative size.
    ctx.save();
    ctx.beginPath(); ctx.rect(8, 8, 76, 60); ctx.fillStyle = '#0b1220'; ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.stroke(); ctx.clip();
    const light = R / (screen - SOURCE_X), block = r / (screen - ball);
    const fit = 24 / Math.max(light, block);
    disc(46, 38, light * fit, '#fde047');
    disc(46, 38, block * fit, '#475569');
    ctx.restore();

    const cm = value => Math.round(value) + ' cm';
    $('ls-r-ul').textContent = g.cone === Infinity ? 'Never ends' : cm(g.cone);
    $('ls-r-uh').textContent = cm(Math.max(0, g.inner * 2));
    $('ls-r-ph').textContent = cm(g.penumbra);
    $('ls-r-view').textContent = g.view;
    $('ls-side-sr-val').textContent = cm(R);
    $('ls-side-or-val').textContent = cm(r);
    $('ls-side-ox-val').textContent = cm(ball - SOURCE_X);
    $('ls-side-sx-val').textContent = cm(screen - SOURCE_X);
  }

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  function set(change) {
    Object.assign(state, change);
    // Whichever of the two was moved stops at the other.
    if ('screen' in change && !('ball' in change)) state.screen = clamp(state.screen, state.ball + GAP, 620);
    else state.ball = clamp(state.ball, 120, Math.min(420, state.screen - GAP));
    for (const key in sliders) sliders[key].value = state[key];
    draw();
  }

  for (const key in sliders) sliders[key].addEventListener('input', () => set({ [key]: Number(sliders[key].value) }));
  for (const id in PRESETS) $(id).addEventListener('click', () => set(PRESETS[id]));

  const worldX = event => {
    const box = canvas.getBoundingClientRect();
    return ((event.clientX - box.left) * canvas.clientWidth / box.width - offsetX) / scale;
  };
  canvas.addEventListener('pointerdown', event => {
    const x = worldX(event);
    if (Math.abs(x - state.ball) <= state.r + 14) dragging = 'ball';
    else if (Math.abs(x - state.screen) <= 26) dragging = 'screen';
    if (dragging) canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => { if (dragging) set({ [dragging]: Math.round(worldX(event)) }); });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { dragging = null; });
  canvas.parentElement.addEventListener('keydown', event => {
    const change = {
      ArrowRight: { ball: state.ball + 10 }, ArrowLeft: { ball: state.ball - 10 },
      '+': { r: Math.min(50, state.r + 2) }, '=': { r: Math.min(50, state.r + 2) }, '-': { r: Math.max(6, state.r - 2) }
    }[event.key];
    if (change) { event.preventDefault(); set(change); }
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  else window.addEventListener('resize', resize);
  resize();

  function mark(n, right, empty) {
    const feedback = $('lsfb-' + n);
    feedback.textContent = empty || (right ? '✓ Correct!' : '✗ Try again.');
    feedback.className = 'ls-feedback ' + (right ? 'ok' : 'err');
    if (!right && !empty) $('lshint-' + n).style.display = 'block';
  }
  window.lsCheck = (n, answer, tolerance) => {
    const value = parseFloat($('lsans-' + n).value);
    mark(n, Math.abs(value - answer) <= tolerance, isNaN(value) ? 'Enter a number.' : '');
  };
  window.lsCheckText = (n, answer) => mark(n, $('lsans-' + n).value === answer, $('lsans-' + n).value ? '' : 'Choose an answer.');
})();
