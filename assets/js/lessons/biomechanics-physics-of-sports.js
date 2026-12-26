// Biomechanics: the launch lab and the spinning athlete.
// Loaded by lessons/physics/mechanics/biomechanics-physics-of-sports.html
/* ── SIM 1: Sport projectile launch lab ─────────────────────────────── */
(function () {
  const cv = document.getElementById('launchCanvas');
  const ctx = cv.getContext('2d');
  const heightSl = document.getElementById('heightSlider');
  const angleSl = document.getElementById('angleSlider');
  const speedSl = document.getElementById('speedSlider');
  const heightLbl = document.getElementById('heightLabel');
  const angleLbl = document.getElementById('angleLabel');
  const speedLbl = document.getElementById('speedLabel');
  const rangeLbl = document.getElementById('rangeVal');
  const heightVal = document.getElementById('heightVal');
  const timeLbl = document.getElementById('timeVal');
  const g = 9.8;

  const presets = {
    basketball: { h0: 2.2, angle: 50, speed: 7.5 },
    shotput:    { h0: 2.1, angle: 40, speed: 13 },
    javelin:    { h0: 1.9, angle: 34, speed: 26 },
    longjump:   { h0: 1.0, angle: 20, speed: 9.5 }
  };

  let proj = null, trail = [], launched = false, lastLaunchTs = null;

  function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 300; }
  resize(); window.addEventListener('resize', resize);

  function getParams() {
    const h0 = +heightSl.value, deg = +angleSl.value, spd = +speedSl.value;
    const rad = deg * Math.PI / 180;
    return { h0, deg, spd, rad, vx: spd * Math.cos(rad), vy: spd * Math.sin(rad) };
  }

  function flightTime(h0, vy) {
    // positive root of: -1/2 g t^2 + vy t + h0 = 0
    const disc = vy * vy + 2 * g * h0;
    return (vy + Math.sqrt(Math.max(disc, 0))) / g;
  }

  // Isotropic scale (px/m) based on max possible range and height for the current speed & h0
  // so changing angle preserves scale (showing true range differences) and never clips vertically.
  function computeScale(W, H, h0, spd) {
    const maxRange = Math.max(12, (spd / g) * Math.sqrt(spd * spd + 2 * g * h0) * 1.06);
    const maxHeight = Math.max(5.5, (h0 + (spd * spd) / (2 * g)) * 1.12);
    return Math.min((W - 60) / maxRange, (H - 42) / maxHeight);
  }

  function updateStats() {
    const { h0, deg, vx, vy } = getParams();
    angleLbl.textContent = deg.toFixed(1) + '°';
    const t = flightTime(h0, vy);
    const range = vx * t;
    const hMax = h0 + (vy * vy) / (2 * g);
    rangeLbl.textContent = range.toFixed(1) + ' m';
    heightVal.textContent = hMax.toFixed(1) + ' m';
    timeLbl.textContent = t.toFixed(2) + ' s';
  }

  heightSl.oninput = () => { heightLbl.textContent = (+heightSl.value).toFixed(1) + ' m'; updateStats(); };
  angleSl.oninput = () => { updateStats(); };
  speedSl.oninput = () => { speedLbl.textContent = (+speedSl.value).toFixed(1) + ' m/s'; updateStats(); };
  updateStats();

  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = presets[btn.dataset.preset];
      if (!p) return;
      heightSl.value = p.h0; angleSl.value = p.angle; speedSl.value = p.speed;
      heightLbl.textContent = p.h0.toFixed(1) + ' m';
      angleLbl.textContent = p.angle.toFixed(1) + '°';
      speedLbl.textContent = p.speed.toFixed(1) + ' m/s';
      proj = null; trail = []; launched = false;
      updateStats();
    });
  });

  document.getElementById('findOptimalBtn').onclick = () => {
    const h0 = +heightSl.value, spd = +speedSl.value;
    // Exact analytical optimal angle for launch height h0: tan(theta_opt) = v0 / sqrt(v0^2 + 2*g*h0)
    const exactRad = Math.atan2(spd, Math.sqrt(spd * spd + 2 * g * h0));
    const exactDeg = exactRad * 180 / Math.PI;
    const snapped = Math.round(exactDeg * 2) / 2;
    angleSl.value = snapped;
    angleLbl.textContent = snapped.toFixed(1) + '°';
    updateStats();
  };

  document.getElementById('launchBtn').onclick = () => {
    const { h0, spd, vx, vy } = getParams();
    const tFlight = flightTime(h0, vy);
    proj = { vx, vy, h0, spd, t: 0, tFlight, landed: false };
    trail = [];
    launched = true;
    lastLaunchTs = null;
  };

  function draw(ts) {
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const groundY = H - 26;

    // Ground
    ctx.fillStyle = 'rgba(251,146,60,0.12)';
    ctx.fillRect(0, groundY, W, 26);
    ctx.strokeStyle = 'rgba(251,146,60,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();

    const live = getParams();
    const activeH0 = (proj && !proj.landed) ? proj.h0 : live.h0;
    const activeSpd = (proj && !proj.landed) ? proj.spd : live.spd;
    const scale = computeScale(W, H, activeH0, activeSpd);

    // Distance ticks on ground
    const maxM = (W - 45) / scale;
    const stepM = maxM > 60 ? 10 : maxM > 25 ? 5 : 2;
    ctx.fillStyle = 'rgba(240,222,206,0.42)';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let m = 0; m <= maxM; m += stepM) {
      const gx = 30 + m * scale;
      ctx.beginPath(); ctx.moveTo(gx, groundY); ctx.lineTo(gx, groundY + 4); ctx.stroke();
      ctx.fillText(m + 'm', gx, groundY + 15);
    }
    ctx.textAlign = 'left';

    // Live preview arc
    const prevT = flightTime(live.h0, live.vy);
    ctx.strokeStyle = 'rgba(34,211,238,0.28)'; ctx.lineWidth = 1.2; ctx.setLineDash([3,3]);
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const tt = (i / 80) * prevT;
      const px = 30 + live.vx * tt * scale;
      const py = groundY - (live.h0 + live.vy * tt - 0.5 * g * tt * tt) * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke(); ctx.setLineDash([]);

    if (!launched || (proj && proj.landed)) {
      const { h0, deg, rad } = live;
      const releaseY = groundY - h0 * scale;
      // Release point + angle guide
      ctx.strokeStyle = 'rgba(34,211,238,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.moveTo(30, groundY); ctx.lineTo(30, releaseY); ctx.stroke(); ctx.setLineDash([]);
      const len = 52;
      ctx.strokeStyle = 'rgba(251,191,36,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([4,3]);
      ctx.beginPath(); ctx.moveTo(30, releaseY); ctx.lineTo(30 + len * Math.cos(rad), releaseY - len * Math.sin(rad)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(251,191,36,0.78)'; ctx.font = 'bold 11px Inter,sans-serif';
      ctx.fillText(deg.toFixed(1) + '°', 38 + len * Math.cos(rad * 0.6), releaseY - len * Math.sin(rad * 0.6) - 4);
      ctx.fillStyle = 'rgba(34,211,238,0.85)';
      ctx.beginPath(); ctx.arc(30, releaseY, 5, 0, Math.PI * 2); ctx.fill();
    }

    if (proj) {
      if (typeof ts === 'number' && !proj.landed) {
        const dt = lastLaunchTs === null ? 0 : Math.min((ts - lastLaunchTs) / 1000, 0.04);
        lastLaunchTs = ts;
        proj.t += dt;
        if (proj.t >= proj.tFlight) {
          proj.t = proj.tFlight;
          proj.landed = true;
          launched = false;
        }
      }

      const { h0, vx, vy } = proj;
      const bx = 30 + vx * proj.t * scale;
      const by = groundY - Math.max(0, h0 + vy * proj.t - 0.5 * g * proj.t * proj.t) * scale;
      if (!proj.landed || trail.length === 0 || trail[trail.length - 1].t !== proj.t) {
        trail.push({ x: bx, y: by, t: proj.t });
        if (trail.length > 140) trail.shift();
      }

      // Trail
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const tt = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(trail[i-1].x, trail[i-1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.strokeStyle = `rgba(251,146,60,${0.1 + 0.58 * tt})`;
          ctx.lineWidth = 1.2 + tt * 4.5;
          ctx.shadowBlur = tt * 14;
          ctx.shadowColor = '#fb923c';
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }

      ctx.shadowBlur = 22; ctx.shadowColor = '#fb923c';
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2);
      const grd = ctx.createRadialGradient(bx - 2, by - 2, 0, bx, by, 7);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.35, '#fed7aa'); grd.addColorStop(1, '#fb923c');
      ctx.fillStyle = grd; ctx.fill();
      ctx.shadowBlur = 0;
    }

    SimKit.frame('#launchCanvas', draw);
  }
  SimKit.frame('#launchCanvas', draw);
})();

/* ── SIM 2: Angular momentum spin lab ──────────────────────────────── */
(function () {
  const cv = document.getElementById('spinCanvas');
  const ctx = cv.getContext('2d');
  const armSl = document.getElementById('armSlider');
  const armLbl = document.getElementById('armLabel');
  const iLbl = document.getElementById('iVal');
  const omegaLbl = document.getElementById('omegaVal');
  const lLbl = document.getElementById('lVal');

  const I0 = 0.4; // torso + legs, constant baseline moment of inertia (relative units)
  let angle = 0, spinning = false, L = 0, lastSpinTs = null;
  let trail = [];

  function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 300; }
  resize(); window.addEventListener('resize', resize);

  function momentOfInertia(r) { return I0 + r * r; }

  function updateReadouts() {
    const r = +armSl.value;
    const I = momentOfInertia(r);
    armLbl.textContent = r.toFixed(2);
    iLbl.textContent = I.toFixed(2);
    if (spinning) {
      const omega = L / I;
      omegaLbl.textContent = omega.toFixed(2);
      lLbl.textContent = L.toFixed(2);
    } else {
      omegaLbl.textContent = '—';
      lLbl.textContent = '—';
    }
  }
  armSl.oninput = updateReadouts;
  updateReadouts();

  document.getElementById('spinStartBtn').onclick = () => {
    const omega0 = 2.0; // rad/s at full arm extension (r = 1.0)
    L = momentOfInertia(1.0) * omega0; // Constant conserved angular momentum L = 2.80
    spinning = true;
    lastSpinTs = null;
    trail = [];
    updateReadouts();
  };
  document.getElementById('spinResetBtn').onclick = () => {
    spinning = false; angle = 0; trail = []; lastSpinTs = null;
    armSl.value = 1;
    updateReadouts();
  };

  function draw(ts) {
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    const pxPerUnit = Math.min(W, H) * 0.34;

    const r = +armSl.value;
    const I = momentOfInertia(r);
    const omega = spinning ? L / I : 0;

    // Ice rink floor glow
    const floorGrd = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(W, H) * 0.5);
    floorGrd.addColorStop(0, 'rgba(34,211,238,0.12)');
    floorGrd.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = floorGrd;
    ctx.beginPath(); ctx.arc(cx, cy, Math.min(W, H) * 0.5, 0, Math.PI * 2); ctx.fill();

    // Guide rings
    [0.3, 0.65, 1.0].forEach(rr => {
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, rr * pxPerUnit, 0, Math.PI * 2); ctx.stroke();
    });

    if (spinning && typeof ts === 'number') {
      const dt = lastSpinTs === null ? 0 : Math.min((ts - lastSpinTs) / 1000, 0.04);
      lastSpinTs = ts;
      angle += omega * dt;
    }

    // Arm mass trail (motion blur ring)
    const armR = r * pxPerUnit;
    const a1 = angle, a2 = angle + Math.PI;
    if (spinning) {
      trail.push({ a: angle, r: armR });
      if (trail.length > 40) trail.shift();
      trail.forEach((pt, i) => {
        const tt = i / trail.length;
        [pt.a, pt.a + Math.PI].forEach(aa => {
          const px = cx + Math.cos(aa) * pt.r, py = cy + Math.sin(aa) * pt.r;
          ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(34,211,238,${0.04 + 0.2 * tt})`;
          ctx.fill();
        });
      });
    }

    // Rod (arms)
    ctx.strokeStyle = 'rgba(240,225,208,0.6)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a1) * armR, cy + Math.sin(a1) * armR);
    ctx.lineTo(cx + Math.cos(a2) * armR, cy + Math.sin(a2) * armR);
    ctx.stroke();

    // Torso
    ctx.shadowBlur = 18; ctx.shadowColor = '#fb923c';
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    const bodyGrd = ctx.createRadialGradient(cx - 4, cy - 4, 0, cx, cy, 16);
    bodyGrd.addColorStop(0, '#ffffff'); bodyGrd.addColorStop(0.4, '#fed7aa'); bodyGrd.addColorStop(1, '#fb923c');
    ctx.fillStyle = bodyGrd; ctx.fill();
    ctx.shadowBlur = 0;

    // Arm masses (hands)
    [a1, a2].forEach(aa => {
      const px = cx + Math.cos(aa) * armR, py = cy + Math.sin(aa) * armR;
      ctx.shadowBlur = 14; ctx.shadowColor = '#22d3ee';
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2);
      const g2 = ctx.createRadialGradient(px - 2, py - 2, 0, px, py, 7);
      g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.4, '#a8f0fb'); g2.addColorStop(1, '#22d3ee');
      ctx.fillStyle = g2; ctx.fill();
      ctx.shadowBlur = 0;
    });

    updateReadouts();
    SimKit.frame('#spinCanvas', draw);
  }
  SimKit.frame('#spinCanvas', draw);
})();
