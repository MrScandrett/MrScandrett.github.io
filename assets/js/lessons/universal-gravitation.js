// Universal Gravitation: a planet in orbit around a star.
// Loaded by lessons/physics/mechanics/universal-gravitation.html
(() => {
  /* ══════════════════════════════════════════════════════
     Orbit Simulator
  ══════════════════════════════════════════════════════ */
  const canvas = document.getElementById('ug-orbit-canvas');
  const ctx    = canvas.getContext('2d');

  // Logical simulation space
  const CX = canvas.width  / 2;
  const CY = canvas.height / 2;

  const BASE_DIST   = 75;   // baseline radius in px (slider default)
  const BASE_SPEED  = 100;  // baseline speed (slider default)
  const G_SIM       = 1;    // sim gravitational constant
  const STAR_MASS   = 5000;
  const STAR_RADIUS = 14;

  let distSlider  = document.getElementById('ug-dist-slider');
  let speedSlider = document.getElementById('ug-speed-slider');
  let distVal     = document.getElementById('ug-dist-val');
  let speedVal    = document.getElementById('ug-speed-val');

  let planet = null;
  let trail  = [];
  let raf    = null;
  let running = false;

  function getParams() {
    return {
      r: parseFloat(distSlider.value),
      v: parseFloat(speedSlider.value)
    };
  }

  // Circular orbital speed at radius r: v = sqrt(G*M/r)
  function circularSpeed(r) {
    return Math.sqrt(G_SIM * STAR_MASS / r);
  }

  function initPlanet() {
    const { r, v } = getParams();
    const vc = circularSpeed(r);
    // Place planet to the right of star, launch upward
    const vScale = v / BASE_SPEED;
    return {
      x:  CX + r,
      y:  CY,
      vx: 0,
      vy: -vc * vScale,
      r:  r,
      unbound: vScale >= Math.SQRT2 - 1e-4
    };
  }

  function updateReadout(liveDist) {
    const { r, v } = getParams();
    const rNow    = (typeof liveDist === 'number' && liveDist > 0) ? liveDist : r;
    const rNowRel = rNow / BASE_DIST;
    const rRel    = r / BASE_DIST;
    const vRel    = v / BASE_SPEED;
    const forceRel = (1 / (rNowRel * rNowRel)).toFixed(2);

    // Vis-viva equation at tangential launch: a = r / (2 - v_rel^2)
    let orbitType = 'Circular';
    let periodRel = '1.00';

    if (vRel >= Math.SQRT2 - 1e-4) {
      orbitType = 'Escaping';
      periodRel = '— (Unbound)';
    } else {
      const denom = 2 - vRel * vRel;
      const aPx = r / denom;
      const aRel = rRel / denom;
      // Periapsis distance for tangential launch at r
      const rPeri = vRel < 1 ? r * (vRel * vRel) / denom : r;
      if (rPeri <= STAR_RADIUS) {
        orbitType = 'Falls In';
        periodRel = '— (Impact)';
      } else {
        if (Math.abs(vRel - 1) >= 0.02) {
          orbitType = 'Elliptical';
        }
        // Kepler's Third Law: T ∝ a^(3/2)
        periodRel = Math.pow(aRel, 1.5).toFixed(2);
      }
    }

    document.getElementById('ug-r-type').textContent   = orbitType;
    document.getElementById('ug-r-force').textContent  = forceRel;
    document.getElementById('ug-r-period').textContent = periodRel;

    const pType = document.getElementById('ug-p-type');
    if (pType) pType.textContent = orbitType;
    const pForce = document.getElementById('ug-p-force');
    if (pForce) pForce.textContent = forceRel;
    const pPeriod = document.getElementById('ug-p-period');
    if (pPeriod) pPeriod.textContent = periodRel;
  }

  function drawStatic() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Background stars
    ctx.fillStyle = '#08091a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 80; i++) {
      const sx = (i * 137.508) % canvas.width;
      const sy = (i * 93.7)   % canvas.height;
      const alpha = 0.2 + (i % 5) * 0.1;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fill();
    }
    // Star
    const grad = ctx.createRadialGradient(CX, CY, 2, CX, CY, 18);
    grad.addColorStop(0,   '#fff7aa');
    grad.addColorStop(0.4, '#ffcc00');
    grad.addColorStop(1,   'rgba(255,180,0,0)');
    ctx.beginPath();
    ctx.arc(CX, CY, STAR_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Ghost orbit ring
    const r = parseFloat(distSlider.value);
    ctx.beginPath();
    ctx.arc(CX, CY, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(88,86,214,0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Planet preview
    const px = CX + r;
    const py = CY;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#5ac8fa';
    ctx.fill();
  }

  function drawFrame() {
    if (!planet) return;

    // Symplectic Velocity Verlet integration to conserve orbital energy & prevent artificial precession
    const STEPS = 12;
    const dt = 0.4 / STEPS;
    for (let s = 0; s < STEPS; s++) {
      const dx0 = CX - planet.x;
      const dy0 = CY - planet.y;
      const distSq0 = dx0 * dx0 + dy0 * dy0;
      const dist0   = Math.sqrt(distSq0);
      if (dist0 <= STAR_RADIUS) { running = false; break; }
      const f0  = G_SIM * STAR_MASS / distSq0;
      const ax0 = (dx0 / dist0) * f0;
      const ay0 = (dy0 / dist0) * f0;

      planet.x += planet.vx * dt + 0.5 * ax0 * dt * dt;
      planet.y += planet.vy * dt + 0.5 * ay0 * dt * dt;

      const dx1 = CX - planet.x;
      const dy1 = CY - planet.y;
      const distSq1 = dx1 * dx1 + dy1 * dy1;
      const dist1   = Math.sqrt(distSq1);
      if (dist1 <= STAR_RADIUS) { running = false; break; }
      const f1  = G_SIM * STAR_MASS / distSq1;
      const ax1 = (dx1 / dist1) * f1;
      const ay1 = (dy1 / dist1) * f1;

      planet.vx += 0.5 * (ax0 + ax1) * dt;
      planet.vy += 0.5 * (ay0 + ay1) * dt;

      trail.push({ x: planet.x, y: planet.y });
      if (trail.length > 900) trail.shift();

      // Only halt when genuinely escaping beyond the viewport
      if (planet.unbound && dist1 > Math.max(canvas.width, canvas.height) * 1.1) {
        running = false;
        break;
      }
    }

    // Draw
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#08091a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Background stars
    for (let i = 0; i < 80; i++) {
      const sx = (i * 137.508) % canvas.width;
      const sy = (i * 93.7)   % canvas.height;
      const alpha = 0.2 + (i % 5) * 0.1;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fill();
    }

    // Trail
    if (trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i++) {
        ctx.lineTo(trail[i].x, trail[i].y);
      }
      ctx.strokeStyle = 'rgba(90,200,250,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Star
    const grad = ctx.createRadialGradient(CX, CY, 2, CX, CY, 18);
    grad.addColorStop(0,   '#fff7aa');
    grad.addColorStop(0.4, '#ffcc00');
    grad.addColorStop(1,   'rgba(255,180,0,0)');
    ctx.beginPath();
    ctx.arc(CX, CY, STAR_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Gravity force vector (scaled by inverse-square 1/r^2)
    if (planet) {
      const dx   = CX - planet.x;
      const dy   = CY - planet.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      updateReadout(dist);
      const fLen = Math.max(8, Math.min(55, 22 * Math.pow(BASE_DIST / Math.max(dist, STAR_RADIUS), 2)));
      ctx.beginPath();
      ctx.moveTo(planet.x, planet.y);
      ctx.lineTo(planet.x + (dx / dist) * fLen, planet.y + (dy / dist) * fLen);
      ctx.strokeStyle = 'rgba(255,149,0,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Arrowhead
      const ang = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(planet.x + (dx / dist) * fLen, planet.y + (dy / dist) * fLen);
      ctx.lineTo(planet.x + (dx / dist) * fLen - 7 * Math.cos(ang - 0.4),
                 planet.y + (dy / dist) * fLen - 7 * Math.sin(ang - 0.4));
      ctx.lineTo(planet.x + (dx / dist) * fLen - 7 * Math.cos(ang + 0.4),
                 planet.y + (dy / dist) * fLen - 7 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,149,0,0.85)';
      ctx.fill();
    }

    // Planet
    if (planet) {
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#5ac8fa';
      ctx.fill();
    }

    if (running) {
      raf = SimKit.frame('#ug-orbit-canvas', drawFrame);
    }
  }

  // Slider updates
  distSlider.addEventListener('input', () => {
    const rRel = parseFloat(distSlider.value) / BASE_DIST;
    distVal.textContent = rRel.toFixed(2) + '×';
    updateReadout();
    if (!running) drawStatic();
  });
  speedSlider.addEventListener('input', () => {
    const vRel = parseFloat(speedSlider.value) / BASE_SPEED;
    speedVal.textContent = vRel.toFixed(2) + '×';
    updateReadout();
  });

  document.getElementById('ug-launch-btn').addEventListener('click', () => {
    if (raf) SimKit.frame.cancel('#ug-orbit-canvas', raf);
    trail = [];
    planet = initPlanet();
    running = true;
    updateReadout();
    raf = SimKit.frame('#ug-orbit-canvas', drawFrame);
  });

  document.getElementById('ug-reset-btn').addEventListener('click', () => {
    if (raf) { SimKit.frame.cancel('#ug-orbit-canvas', raf); raf = null; }
    running = false;
    planet  = null;
    trail   = [];
    distSlider.value  = BASE_DIST;
    speedSlider.value = BASE_SPEED;
    distVal.textContent  = '1.00×';
    speedVal.textContent = '1.00×';
    updateReadout();
    drawStatic();
  });

  // Panel controls & presets
  const pLaunch = document.getElementById('ug-panel-launch-btn');
  if (pLaunch) {
    pLaunch.addEventListener('click', () => {
      document.getElementById('ug-launch-btn').click();
    });
  }
  const pReset = document.getElementById('ug-panel-reset-btn');
  if (pReset) {
    pReset.addEventListener('click', () => {
      document.getElementById('ug-reset-btn').click();
    });
  }

  document.querySelectorAll('.ug-panel-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = parseFloat(btn.getAttribute('data-dist'));
      const s = parseFloat(btn.getAttribute('data-speed'));
      if (!isNaN(d)) distSlider.value = d;
      if (!isNaN(s)) speedSlider.value = s;
      distSlider.dispatchEvent(new Event('input'));
      speedSlider.dispatchEvent(new Event('input'));
      document.getElementById('ug-launch-btn').click();
    });
  });

  // Init
  updateReadout();
  drawStatic();

  /* ── Practice checker ─────────────────────────────── */
  window.ugCheck = function (num, correct, tol) {
    const input = document.getElementById('ugans-' + num);
    const fb    = document.getElementById('ugfb-' + num);
    const hint  = document.getElementById('ughint-' + num);
    const val   = parseFloat(input.value);

    fb.className = 'ug-feedback';
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.classList.add('wrong'); return; }

    if (Math.abs(val - correct) <= tol) {
      fb.textContent = '✓ Correct!';
      fb.classList.add('correct');
      hint.classList.remove('visible');
      input.style.borderColor = '#34c759';
    } else {
      fb.textContent = '✗ Try again';
      fb.classList.add('wrong');
      hint.classList.add('visible');
      input.style.borderColor = '#ff3b30';
    }
  };

})();
