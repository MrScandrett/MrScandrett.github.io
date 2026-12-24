// Pendulum: the swing, its energy and its exact period.
// Loaded by lessons/physics/mechanics/pendulum.html
(function () {
  const canvas = document.getElementById('pd-canvas');
  const ctx = canvas.getContext('2d');
  const trailCanvas = document.createElement('canvas');
  const trailCtx = trailCanvas.getContext('2d');

  const controls = {
    length: document.getElementById('pd-l-slider'),
    mass: document.getElementById('pd-m-slider'),
    damping: document.getElementById('pd-d-slider'),
    gravity: document.getElementById('pd-g-slider'),
    strobe: document.getElementById('pd-strobe-toggle'),
    envButtons: Array.from(document.querySelectorAll('.pd-env-btn'))
  };

  const readouts = {
    length: document.getElementById('pd-l-val'),
    mass: document.getElementById('pd-m-val'),
    damping: document.getElementById('pd-d-val'),
    gravity: document.getElementById('pd-g-val'),
    period: document.getElementById('pd-r-period'),
    angle: document.getElementById('pd-r-angle'),
    speed: document.getElementById('pd-r-speed'),
    env: document.getElementById('pd-r-env'),
    totalEnergy: document.getElementById('pd-r-energy'),
    peFill: document.getElementById('pd-pe-fill'),
    keFill: document.getElementById('pd-ke-fill'),
    heatFill: document.getElementById('pd-heat-fill'),
    pePct: document.getElementById('pd-pe-pct'),
    kePct: document.getElementById('pd-ke-pct'),
    heatPct: document.getElementById('pd-heat-pct')
  };

  const environments = {
    earth: { name: 'Earth', gravity: 9.81 },
    moon: { name: 'The Moon', gravity: 1.62 },
    jupiter: { name: 'Jupiter', gravity: 24.79 },
    void: { name: 'Deep Space', gravity: 0.1 }
  };

  const state = {
    angle: Math.PI / 4,
    omega: 0,
    dragging: false,
    strobeOn: false,
    environment: 'earth',
    initialMechanicalEnergy: 0,
    heatEnergy: 0,
    lastTrailStamp: 0,
    dustParticles: [],
    prevAngle: null
  };

  function getLength() {
    return parseFloat(controls.length.value) / 100;
  }

  function getMass() {
    return parseFloat(controls.mass.value);
  }

  function getGravity() {
    return parseFloat(controls.gravity.value);
  }

  function getDamping() {
    return parseFloat(controls.damping.value);
  }

  function clampAngle(theta) {
    const limit = Math.PI * 0.92;
    return Math.max(-limit, Math.min(limit, theta));
  }

  function computeMechanicalEnergy() {
    const length = getLength();
    const mass = getMass();
    const gravity = getGravity();
    const height = length * (1 - Math.cos(state.angle));
    const pe = mass * gravity * height;
    const tangentialSpeed = state.omega * length;
    const ke = 0.5 * mass * tangentialSpeed * tangentialSpeed;
    return { pe, ke, total: pe + ke, tangentialSpeed };
  }

  function resetEnergyLedger() {
    const energy = computeMechanicalEnergy();
    state.initialMechanicalEnergy = Math.max(energy.total, 0.0001);
    state.heatEnergy = 0;
  }

  function syncReadouts() {
    const gravity = getGravity();
    readouts.length.textContent = getLength().toFixed(2) + ' m';
    readouts.mass.textContent = getMass().toFixed(1) + ' kg';
    readouts.gravity.textContent = gravity.toFixed(2) + ' m/s²';
    readouts.damping.textContent = getDamping() === 0 ? 'None' : (getDamping() * 100).toFixed(1) + '%';
    readouts.env.textContent = environments[state.environment] ? environments[state.environment].name : 'Custom';
  }

  function resizeCanvas() {
    const width = canvas.clientWidth || 720;
    const height = canvas.clientHeight || 460;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      trailCanvas.width = width;
      trailCanvas.height = height;
      trailCtx.clearRect(0, 0, width, height);
      state.lastTrailStamp = 0;
    }
  }

  function getGeometry() {
    const width = canvas.width;
    const height = canvas.height;
    const maxLength = Math.min(height - 96, width * 0.45);
    const minLength = 65;
    const frac = (getLength() - 0.5) / 3.0; // slider is 0.50m to 3.50m
    const lengthPx = minLength + Math.max(0, Math.min(1, frac)) * Math.max(40, maxLength - minLength);
    const pivot = { x: width / 2, y: 72 };
    const bob = {
      x: pivot.x + Math.sin(state.angle) * lengthPx,
      y: pivot.y + Math.cos(state.angle) * lengthPx
    };
    return { width, height, lengthPx, pivot, bob };
  }

  function setEnvironment(envKey) {
    const env = environments[envKey];
    if (!env) return;
    state.environment = envKey;
    controls.gravity.value = env.gravity.toFixed(2);
    controls.envButtons.forEach((button) => {
      button.classList.toggle('active', button.dataset.env === envKey);
    });
    syncReadouts();
  }

  function toggleStrobe(forceValue) {
    state.strobeOn = typeof forceValue === 'boolean' ? forceValue : !state.strobeOn;
    controls.strobe.classList.toggle('active', state.strobeOn);
    controls.strobe.setAttribute('aria-pressed', String(state.strobeOn));
    if (!state.strobeOn) {
      trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
      state.lastTrailStamp = 0;
    }
  }

  function computeExactPeriod(energy) {
    const length = getLength();
    const gravity = Math.max(getGravity(), 0.01);
    const mass = getMass();
    const T0 = 2 * Math.PI * Math.sqrt(length / gravity);
    // Effective amplitude theta_max from current mechanical energy: E = m*g*L*(1 - cos(theta_max))
    const cosThetaMax = Math.max(-0.999, Math.min(1, 1 - energy.total / Math.max(mass * gravity * length, 1e-6)));
    const cosHalf = Math.sqrt(Math.max(1e-6, 0.5 * (1 + cosThetaMax)));
    // Arithmetic-Geometric Mean (AGM) for exact complete elliptic integral K(sin(theta_max/2))
    let a = 1, b = cosHalf;
    for (let i = 0; i < 4; i++) {
      const nextA = 0.5 * (a + b);
      b = Math.sqrt(a * b);
      a = nextA;
    }
    return T0 / a;
  }

  function updateEnergyHud(energy) {
    const totalNow = state.initialMechanicalEnergy;
    const denominator = Math.max(totalNow, 0.0001);
    const heatPct = state. heatEnergy > 0 ? Math.max(0, Math.min(100, (state.heatEnergy / denominator) * 100)) : 0;
    const mechFraction = Math.max(0, 100 - heatPct);
    const mechDenom = Math.max(energy.total, 1e-8);
    const pePct = energy.total > 1e-7 ? Math.max(0, Math.min(100, (energy.pe / mechDenom) * mechFraction)) : 0;
    const kePct = energy.total > 1e-7 ? Math.max(0, Math.min(100, mechFraction - pePct)) : 0;

    readouts.peFill.style.height = pePct.toFixed(2) + '%';
    readouts.keFill.style.height = kePct.toFixed(2) + '%';
    readouts.heatFill.style.height = heatPct.toFixed(2) + '%';
    const peR = Math.round(pePct);
    const heatR = Math.round(heatPct);
    const keR = Math.max(0, 100 - peR - heatR);
    readouts.pePct.textContent = peR + '%';
    readouts.kePct.textContent = keR + '%';
    readouts.heatPct.textContent = heatR + '%';
    readouts.period.textContent = computeExactPeriod(energy).toFixed(2) + ' s';
    readouts.angle.textContent = Math.round((state.angle * 180) / Math.PI) + '°';
    readouts.speed.textContent = Math.abs(energy.tangentialSpeed).toFixed(2) + ' m/s';
    readouts.totalEnergy.textContent = state.initialMechanicalEnergy.toFixed(2) + ' J';
  }

  function spawnDust(bx, by, speed) {
    const count = Math.max(5, Math.min(12, Math.floor(Math.abs(speed) * 4)));
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * Math.PI * 0.9;
      const baseAngle = Math.PI * 0.5 + spread;
      const spd = 0.5 + Math.random() * 1.8;
      state.dustParticles.push({
        x: bx + (Math.random() - 0.5) * 18,
        y: by,
        vx: Math.cos(baseAngle) * spd,
        vy: -Math.abs(Math.sin(baseAngle) * spd) * 0.5,
        life: 1.0,
        r: 1.2 + Math.random() * 2.8
      });
    }
    if (state.dustParticles.length > 90) state.dustParticles.splice(0, state.dustParticles.length - 90);
  }

  function drawDust() {
    state.dustParticles.forEach(p => {
      const alpha = p.life * 0.55;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + p.life * 0.6), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(148,163,184,${alpha})`;
      ctx.fill();
    });
  }

  function drawBackdrop(geometry) {
    const { width, height, pivot } = geometry;
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.22, 20, width * 0.5, height * 0.22, width * 0.72);
    glow.addColorStop(0, 'rgba(59,130,246,0.16)');
    glow.addColorStop(0.45, 'rgba(15,23,42,0.10)');
    glow.addColorStop(1, 'rgba(2,6,23,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    for (let y = 72; y < height; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivot.x - 120, pivot.y - 18);
    ctx.lineTo(pivot.x + 120, pivot.y - 18);
    ctx.stroke();
  }

  function drawTrail(geometry, ts) {
    if (!state.strobeOn) return;
    if (ts - state.lastTrailStamp < 32) return;
    state.lastTrailStamp = ts;

    const { bob } = geometry;
    trailCtx.fillStyle = 'rgba(2, 6, 23, 0.045)';
    trailCtx.fillRect(0, 0, trailCanvas.width, trailCanvas.height);
    trailCtx.beginPath();
    trailCtx.arc(bob.x, bob.y, 4, 0, Math.PI * 2);
    trailCtx.fillStyle = 'rgba(96, 165, 250, 0.42)';
    trailCtx.shadowBlur = 18;
    trailCtx.shadowColor = 'rgba(96, 165, 250, 0.55)';
    trailCtx.fill();
    trailCtx.shadowBlur = 0;
  }

  function drawPendulum(geometry, energy) {
    const { width, pivot, bob, lengthPx } = geometry;
    ctx.drawImage(trailCanvas, 0, 0);

    ctx.strokeStyle = 'rgba(148,163,184,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(bob.x, bob.y);
    ctx.stroke();

    ctx.setLineDash([4, 8]);
    ctx.strokeStyle = 'rgba(148,163,184,0.2)';
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(pivot.x, pivot.y + lengthPx);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(226,232,240,0.35)';
    ctx.fill();
    ctx.shadowBlur = 0;

    const speedFactor = Math.min(1, Math.abs(energy.tangentialSpeed) / 3.5);
    const bobRadius = 14 + getMass() * 0.46;

    // Squash/stretch: stretch along tangential velocity direction (dx = cos(theta)*dir, dy = -sin(theta)*dir)
    const stretch = Math.min(0.26, speedFactor * 0.26);
    const dirSign = state.omega >= 0 ? 1 : -1;
    const velAngle = Math.atan2(
      -Math.sin(state.angle) * dirSign,
      Math.cos(state.angle) * dirSign
    );

    ctx.save();
    ctx.translate(bob.x, bob.y);
    ctx.rotate(velAngle);
    ctx.scale(1 + stretch * 0.6, 1 - stretch);

    const bobGradient = ctx.createRadialGradient(
      -bobRadius * 0.28, -bobRadius * 0.34, bobRadius * 0.24,
      0, 0, bobRadius
    );
    bobGradient.addColorStop(0, 'rgba(191,219,254,0.95)');
    bobGradient.addColorStop(0.35, speedFactor > 0.55 ? '#34d399' : '#38bdf8');
    bobGradient.addColorStop(1, '#1d4ed8');
    ctx.beginPath();
    ctx.arc(0, 0, bobRadius, 0, Math.PI * 2);
    ctx.fillStyle = bobGradient;
    ctx.shadowBlur = 28;
    ctx.shadowColor = speedFactor > 0.55 ? 'rgba(52,211,153,0.45)' : 'rgba(59,130,246,0.44)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(226,232,240,0.55)';
    ctx.stroke();
    ctx.restore();

    const velocityLength = Math.min(120, Math.abs(energy.tangentialSpeed) * 34);
    if (velocityLength > 6) {
      const dir = state.omega >= 0 ? 1 : -1;
      const vx = Math.cos(state.angle) * velocityLength * dir;
      const vy = -Math.sin(state.angle) * velocityLength * dir;
      const arrowX = bob.x + vx;
      const arrowY = bob.y + vy;
      ctx.strokeStyle = 'rgba(16,185,129,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bob.x, bob.y);
      ctx.lineTo(arrowX, arrowY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(16,185,129,0.92)';
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY);
      ctx.lineTo(arrowX - vx * 0.12 - vy * 0.06, arrowY - vy * 0.12 + vx * 0.06);
      ctx.lineTo(arrowX - vx * 0.12 + vy * 0.06, arrowY - vy * 0.12 - vx * 0.06);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(148,163,184,0.85)';
    ctx.font = '600 12px Inter, sans-serif';
    ctx.fillText('0°', width / 2 - 10, pivot.y + lengthPx + 24);
  }

  function render(ts) {
    resizeCanvas();
    const geometry = getGeometry();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackdrop(geometry);
    drawTrail(geometry, ts);
    const energy = computeMechanicalEnergy();

    // Detect bottom crossing → dust puff
    if (!state.dragging && state.prevAngle !== null && state.prevAngle * state.angle < 0) {
      if (Math.abs(energy.tangentialSpeed) > 0.5) {
        spawnDust(geometry.bob.x, geometry.bob.y, energy.tangentialSpeed);
      }
    }
    state.prevAngle = state.angle;

    drawDust();
    drawPendulum(geometry, energy);
    updateEnergyHud(energy);
  }

  let last = null;
  function loop(ts) {
    if (!last) last = ts;
    const dt = Math.min((ts - last) / 1000, 0.025);
    last = ts;

    if (!state.dragging) {
      const length = getLength();
      const gravity = getGravity();
      const damping = getDamping();
      const mass = getMass();

      // 4th-order Runge-Kutta (RK4) integration for high-accuracy nonlinear pendulum dynamics
      const substeps = 4;
      const h = dt / substeps;
      const accel = (th, om) => -(gravity / length) * Math.sin(th) - damping * om;
      for (let s = 0; s < substeps; s++) {
        const th0 = state.angle, om0 = state.omega;
        const k1_th = om0, k1_om = accel(th0, om0);
        const k2_th = om0 + 0.5 * h * k1_om, k2_om = accel(th0 + 0.5 * h * k1_th, om0 + 0.5 * h * k1_om);
        const k3_th = om0 + 0.5 * h * k2_om, k3_om = accel(th0 + 0.5 * h * k2_th, om0 + 0.5 * h * k2_om);
        const k4_th = om0 + h * k3_om, k4_om = accel(th0 + h * k3_th, om0 + h * k3_om);

        state.angle = clampAngle(th0 + (h / 6) * (k1_th + 2 * k2_th + 2 * k3_th + k4_th));
        state.omega = om0 + (h / 6) * (k1_om + 2 * k2_om + 2 * k3_om + k4_om);

        if (damping > 0) {
          const omMid = 0.5 * (om0 + state.omega);
          state.heatEnergy = Math.min(
            state.initialMechanicalEnergy,
            state.heatEnergy + mass * length * length * damping * omMid * omMid * h
          );
        }
      }
      if (damping === 0) {
        state.heatEnergy = 0;
      }
    }

    // Advance dust particles
    state.dustParticles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.vx *= 0.96; p.life -= 0.028; });
    state.dustParticles = state.dustParticles.filter(p => p.life > 0);

    render(ts);
    (window.SimKit ? SimKit.frame('#pd-canvas', loop) : requestAnimationFrame(loop));
  }

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const point = event.touches ? event.touches[0] : event;
    const x = (point.clientX - rect.left) * (canvas.width / rect.width);
    const y = (point.clientY - rect.top) * (canvas.height / rect.height);
    const pivot = { x: canvas.width / 2, y: 72 };
    return clampAngle(Math.atan2(x - pivot.x, y - pivot.y));
  }

  function beginDrag(event) {
    state.dragging = true;
    state.omega = 0;
    state.angle = pointerAngle(event);
    resetEnergyLedger();
    render(performance.now());
  }

  function moveDrag(event) {
    if (!state.dragging) return;
    state.angle = pointerAngle(event);
    resetEnergyLedger();
    render(performance.now());
  }

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    resetEnergyLedger();
  }

  canvas.addEventListener('mousedown', beginDrag);
  canvas.addEventListener('touchstart', beginDrag, { passive: true });
  canvas.addEventListener('mousemove', moveDrag);
  canvas.addEventListener('touchmove', moveDrag, { passive: true });
  window.addEventListener('mouseup', endDrag);
  window.addEventListener('touchend', endDrag);

  controls.length.addEventListener('input', () => {
    syncReadouts();
    trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
    resetEnergyLedger();
  });
  controls.mass.addEventListener('input', () => {
    syncReadouts();
    resetEnergyLedger();
  });
  controls.damping.addEventListener('input', () => {
    syncReadouts();
    resetEnergyLedger();
  });
  controls.gravity.addEventListener('input', () => {
    const customMatch = Object.entries(environments).find(([, env]) => Math.abs(env.gravity - getGravity()) < 0.005);
    state.environment = customMatch ? customMatch[0] : 'custom';
    controls.envButtons.forEach((button) => {
      button.classList.toggle('active', button.dataset.env === state.environment && !!customMatch);
    });
    syncReadouts();
    resetEnergyLedger();
  });
  controls.envButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setEnvironment(button.dataset.env);
      resetEnergyLedger();
    });
  });
  controls.strobe.addEventListener('click', () => toggleStrobe());

  syncReadouts();
  setEnvironment('earth');
  toggleStrobe(false);
  resetEnergyLedger();
  (window.SimKit ? SimKit.frame('#pd-canvas', loop) : requestAnimationFrame(loop));

  window.pdCheck = function(n,ans,tol) {
    const val = parseFloat(document.getElementById('pdans-'+n).value);
    const fb  = document.getElementById('pdfb-'+n);
    const hint = document.getElementById('pdhint-'+n);
    if (isNaN(val)) { fb.textContent='Enter a number.'; fb.className='pd-feedback err'; return; }
    if (Math.abs(val-ans)<=tol) { fb.textContent='✓ Correct!'; fb.className='pd-feedback ok'; }
    else { fb.textContent='✗ Try again.'; fb.className='pd-feedback err'; hint.style.display='block'; }
  };
  window.pdCheckText = function(n,ans) {
    const el = document.getElementById('pdans-'+n);
    const fb = document.getElementById('pdfb-'+n);
    const hint = document.getElementById('pdhint-'+n);
    if (el.value===ans) { fb.textContent='✓ Correct!'; fb.className='pd-feedback ok'; }
    else { fb.textContent='✗ Try again.'; fb.className='pd-feedback err'; hint.style.display='block'; }
  };
})();
