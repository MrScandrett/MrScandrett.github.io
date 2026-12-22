/* hot-and-cold.js: the particle chamber and practice checks for the Hot & Cold lesson. */
(function () {
  'use strict';
  const canvas = document.getElementById('hc-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const tempSlider = document.getElementById('hc-temp-slider');
  const countSlider = document.getElementById('hc-count-slider');
  const splitCheckbox = document.getElementById('hc-split-chamber');
  const barrierCheckbox = document.getElementById('hc-conduction-barrier');
  const modeToggleBtn = document.getElementById('hc-mode-toggle');
  const resetBtn = document.getElementById('hc-side-reset');

  const rKelvin = document.getElementById('hc-r-kelvin');
  const rCelsius = document.getElementById('hc-r-celsius');
  const rKe = document.getElementById('hc-r-ke');
  const rVrms = document.getElementById('hc-r-vrms');
  const sideTemp = document.getElementById('hc-side-temp-val');
  const sideCount = document.getElementById('hc-side-count-val');

  let T = 293.15;
  let particleCount = 90;
  let isDualChamber = false;
  let hasBarrier = true;
  let particles = [];
  let dpr = 1;

  const KB = 1.380649e-23; // J/K
  const M_HE = 6.646e-27;  // Mass of Helium atom in kg

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 340;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Speed on screen for a temperature: v grows with the square root of T.
  const SPEED_300 = 2.2;
  const speedFor = temp => Math.sqrt(Math.max(0, temp) / 300) * SPEED_300;
  const tempFor = speedSquared => speedSquared / (SPEED_300 * SPEED_300) * 300;
  const sideTemps = { left: null, right: null };

  function initParticles() {
    resize();
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 340;
    const frozen = T <= 2;
    const cols = Math.ceil(Math.sqrt(particleCount * w / h));
    const rows = Math.ceil(particleCount / cols);
    const half = Math.floor(particleCount / 2);
    sideTemps.left = sideTemps.right = null;
    particles = Array.from({ length: particleCount }, (_, i) => {
      const side = !isDualChamber ? 'single' : i < half ? 'left' : 'right';
      // The two sides average to the temperature on the slider.
      const temp = side === 'left' ? T * 1.6 : side === 'right' ? T * 0.4 : T;
      const x0 = side === 'right' ? w * 0.5 : 0;
      const span = side === 'single' ? w : w * 0.5;
      const angle = Math.random() * Math.PI * 2;
      const speed = speedFor(temp);
      return {
        x: frozen ? (i % cols + 0.5) * w / cols : x0 + 15 + Math.random() * (span - 30),
        y: frozen ? (Math.floor(i / cols) + 0.5) * h / rows : 15 + Math.random() * (h - 30),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 5, side
      };
    });
    updateReadouts();
  }

  const colorFor = temp => temp < 100 ? '#67e8f9' : temp < 350 ? '#38bdf8' : temp < 600 ? '#f59e0b' : '#f87171';

  /** Average temperature of each half, smoothed so the number can be read. */
  function measureSides(w) {
    const sum = { left: [0, 0], right: [0, 0] };
    for (const p of particles) {
      const s = sum[p.x < w * 0.5 ? 'left' : 'right'];
      s[0] += p.vx * p.vx + p.vy * p.vy; s[1]++;
    }
    for (const side of ['left', 'right']) {
      if (!sum[side][1]) continue;
      const now = tempFor(sum[side][0] / sum[side][1]);
      sideTemps[side] = sideTemps[side] === null ? now : sideTemps[side] + (now - sideTemps[side]) * 0.02;
    }
  }

  function updateReadouts() {
    const c = T - 273.15;
    const f = (c * 9 / 5) + 32;
    const ke = 1.5 * KB * T;
    const vrms = Math.sqrt((3 * KB * Math.max(0.1, T)) / M_HE);

    rKelvin.textContent = T.toFixed(1) + ' K';
    rCelsius.textContent = c.toFixed(1) + '°C / ' + f.toFixed(1) + '°F';
    rKe.textContent = (ke * 1e21).toFixed(2) + ' × 10⁻²¹ J';
    rVrms.textContent = Math.round(vrms).toLocaleString() + ' m/s';

    sideTemp.textContent = Math.round(T) + ' K';
    sideCount.textContent = particleCount;
  }

  function step() {
    resize();
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 340;

    ctx.clearRect(0, 0, w, h);

    // Background grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    if (isDualChamber && T > 2) {
      const midX = w * 0.5;
      measureSides(w);
      if (hasBarrier) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(midX - 3, 0, 6, h);
      } else {
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.5)';
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(midX, 0); ctx.lineTo(midX, h); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Absolute Zero lattice simulation vs normal kinetic flight
    if (T <= 2) {
      ctx.fillStyle = '#60a5fa';
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#bfdbfe';
      ctx.font = '700 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('As still as particles can ever be', w * 0.5, h - 14);
    } else {
      // Particle update & collision
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        // Wall bounces
        if (p.x - p.r < 0) { p.x = p.r; p.vx = Math.abs(p.vx); }
        if (p.x + p.r > w) { p.x = w - p.r; p.vx = -Math.abs(p.vx); }
        if (p.y - p.r < 0) { p.y = p.r; p.vy = Math.abs(p.vy); }
        if (p.y + p.r > h) { p.y = h - p.r; p.vy = -Math.abs(p.vy); }

        // Barrier bounce in dual chamber
        if (isDualChamber && hasBarrier) {
          const midX = w * 0.5;
          if (p.side === 'left' && p.x + p.r >= midX - 3) {
            p.x = midX - 3 - p.r;
            p.vx = -Math.abs(p.vx);
          } else if (p.side === 'right' && p.x - p.r <= midX + 3) {
            p.x = midX + 3 + p.r;
            p.vx = Math.abs(p.vx);
          }
        }

        // Inter-particle elastic collisions (simple spatial approximation)
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p2.x - p.x;
          const dy = p2.y - p.y;
          const distSq = dx * dx + dy * dy;
          const minDist = p.r + p2.r;

          if (distSq < minDist * minDist && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;

            // Separate
            const overlap = minDist - dist;
            p.x -= nx * overlap * 0.5;
            p.y -= ny * overlap * 0.5;
            p2.x += nx * overlap * 0.5;
            p2.y += ny * overlap * 0.5;

            // Elastic velocity exchange
            const kx = p.vx - p2.vx;
            const ky = p.vy - p2.vy;
            const p_val = 2 * (nx * kx + ny * ky) / 2;

            p.vx -= p_val * nx;
            p.vy -= p_val * ny;
            p2.vx += p_val * nx;
            p2.vy += p_val * ny;
          }
        }

        // Draw particle, colored by its own energy
        const color = colorFor(isDualChamber ? tempFor(p.vx * p.vx + p.vy * p.vy) : T);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        // Subtle velocity vector
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 3, p.y + p.vy * 3);
        ctx.stroke();
      }
    }

    if (isDualChamber && T > 2 && sideTemps.left !== null) {
      ctx.font = '700 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      for (const [side, x] of [['left', w * 0.25], ['right', w * 0.75]]) {
        ctx.fillStyle = 'rgba(8, 14, 26, 0.85)';
        ctx.fillRect(x - 62, 8, 124, 26);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('average ' + Math.round(sideTemps[side]) + ' K', x, 26);
      }
    }

    SimKit.frame('#hc-canvas', step);
  }

  // Controls listeners
  const barrierBtn = document.getElementById('hc-barrier-btn');
  function setBarrier(on) {
    // Putting it back sorts particles by where they are now.
    if (on) for (const p of particles) p.side = p.x < canvas.clientWidth * 0.5 ? 'left' : 'right';
    hasBarrier = on;
    barrierCheckbox.checked = on;
    barrierBtn.textContent = on ? 'Take the barrier out' : 'Put the barrier back';
  }
  function setDual(on) {
    isDualChamber = on;
    splitCheckbox.checked = on;
    modeToggleBtn.classList.toggle('is-active', on);
    modeToggleBtn.setAttribute('aria-pressed', String(on));
    barrierBtn.hidden = !on;
    setBarrier(true);
    initParticles();
  }
  barrierBtn.addEventListener('click', () => setBarrier(!hasBarrier));

  tempSlider.addEventListener('input', function () {
    T = parseFloat(this.value);
    initParticles();
  });

  countSlider.addEventListener('input', function () {
    particleCount = parseInt(this.value, 10);
    initParticles();
  });

  splitCheckbox.addEventListener('change', function () {
    setDual(this.checked);
  });

  barrierCheckbox.addEventListener('change', function () {
    setBarrier(this.checked);
  });

  modeToggleBtn.addEventListener('click', function () {
    setDual(!isDualChamber);
  });

  resetBtn.addEventListener('click', initParticles);

  // Presets
  const presets = [
    { id: 'hc-preset-0', temp: 0 },
    { id: 'hc-preset-77', temp: 77.36 },
    { id: 'hc-preset-273', temp: 273.15 },
    { id: 'hc-preset-300', temp: 293.15 },
    { id: 'hc-preset-373', temp: 373.15 },
    { id: 'hc-preset-flame', temp: 1400 }
  ];

  presets.forEach(p => {
    const btn = document.getElementById(p.id);
    if (!btn) return;
    btn.addEventListener('click', () => {
      presets.forEach(other => {
        const ob = document.getElementById(other.id);
        if (ob) ob.classList.remove('is-active');
      });
      btn.classList.add('is-active');
      T = p.temp;
      tempSlider.value = T;
      initParticles();
    });
  });

  window.addEventListener('resize', resize);

  initParticles();
  step();

  // Practice problem checkers
  window.hcCheckText = function (num, correct) {
    const sel = document.getElementById('hcans-' + num);
    const fb = document.getElementById('hcfb-' + num);
    const hint = document.getElementById('hchint-' + num);
    if (!sel || !fb) return;

    if (sel.value === correct) {
      fb.textContent = '✓ Correct!';
      fb.className = 'hc-feedback ok';
      if (hint) hint.style.display = 'none';
    } else {
      fb.textContent = '✗ Try again.';
      fb.className = 'hc-feedback err';
      if (hint) hint.style.display = 'block';
    }
  };

  window.hcCheckNumber = function (num, correct, tolerance) {
    const input = document.getElementById('hcans-' + num);
    const fb = document.getElementById('hcfb-' + num);
    const hint = document.getElementById('hchint-' + num);
    if (!input || !fb) return;

    const val = parseFloat(input.value);
    if (isNaN(val)) {
      fb.textContent = 'Enter a number.';
      fb.className = 'hc-feedback err';
      return;
    }

    if (Math.abs(val - correct) <= tolerance) {
      fb.textContent = '✓ Correct!';
      fb.className = 'hc-feedback ok';
      if (hint) hint.style.display = 'none';
    } else {
      fb.textContent = '✗ Try again.';
      fb.className = 'hc-feedback err';
      if (hint) hint.style.display = 'block';
    }
  };
})();
