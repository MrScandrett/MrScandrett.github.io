  (() => {
    /* ════════════════════════════════════════════════════════
       Physical Objects Database
    ════════════════════════════════════════════════════════ */
    const OBJECT_PROFILES = {
      hammer: {
        name: 'Geological Hammer',
        mass: 1.32,       // kg
        cd: 1.10,         // drag coefficient
        area: 0.015,      // cross sectional area (m^2)
        color: '#94a3b8',
        accentColor: '#38bdf8',
        label: 'Hammer (1.32 kg)'
      },
      feather: {
        name: 'Falcon Feather',
        mass: 0.003,      // 3 grams
        cd: 1.30,
        area: 0.008,
        color: '#f8fafc',
        accentColor: '#fb7185',
        label: 'Feather (3 g)'
      },
      bowling: {
        name: 'Bowling Ball',
        mass: 6.0,
        cd: 0.47,
        area: 0.038,
        color: '#38bdf8',
        accentColor: '#0284c7',
        label: 'Bowling Ball (6 kg)'
      },
      basketball: {
        name: 'Basketball',
        mass: 0.62,
        cd: 0.50,
        area: 0.045,
        color: '#fb923c',
        accentColor: '#ea580c',
        label: 'Basketball (0.62 kg)'
      },
      skydiver: {
        name: 'Skydiver (Belly)',
        mass: 75.0,
        cd: 0.60,
        area: 0.70,        // about 54 m/s belly-down
        color: '#e11d48',
        accentColor: '#fda4af',
        label: 'Skydiver (75 kg)'
      },
      parachute: {
        name: 'Parachutist (Open)',
        mass: 80.0,
        cd: 1.40,
        area: 28.0,        // about 6 m/s
        color: '#a855f7',
        accentColor: '#c084fc',
        label: 'Parachute (80 kg)'
      }
    };

    const ENVIRONMENTS = {
      'earth-air': { name: 'Earth (Air)',    g: 9.81,  rho: 1.225, label: 'Earth (1 atm)' },
      'earth-vac': { name: 'Earth (Vacuum)', g: 9.81,  rho: 0.000, label: 'Earth (Vacuum)' },
      'moon':      { name: 'Moon (Vacuum)',  g: 1.62,  rho: 0.000, label: 'Moon (Vacuum)' },
      'mars':      { name: 'Mars (Thin Air)',g: 3.72,  rho: 0.020, label: 'Mars (0.02 kg/m³)' },
      'jupiter':   { name: 'Jupiter (Cloud tops)',g: 24.79, rho: 0.160, label: 'Jupiter (Cloud tops)' }
    };

    /* ════════════════════════════════════════════════════════
       Simulation State
    ════════════════════════════════════════════════════════ */
    let currentEnvKey = 'earth-air';
    let dropHeight = 50.0; // meters

    let objA = createDropObject('hammer');
    let objB = createDropObject('feather');

    let isRunning = false;
    let isSlowMo = false;
    let simTime = 0.0;
    let lastTimestamp = 0;
    let animFrame = null;

    let strobeTrailA = [];
    let strobeTrailB = [];
    let nextStrobeTimeA = 0.20;
    let nextStrobeTimeB = 0.20;

    function createDropObject(typeKey) {
      const proto = OBJECT_PROFILES[typeKey] || OBJECT_PROFILES.hammer;
      const env = ENVIRONMENTS[currentEnvKey];
      return {
        type: typeKey,
        ...proto,
        y: dropHeight,     // current height above ground in meters
        v: 0.0,            // downward speed in m/s
        a: env ? env.g : 9.81, // downward net acceleration in m/s^2
        drag: 0.0,         // upward drag force in N
        landed: false,
        impactTime: 0.0,
        impactV: 0.0
      };
    }

    /* ════════════════════════════════════════════════════════
       Canvas Setup
    ════════════════════════════════════════════════════════ */
    const canvas = document.getElementById('fg-canvas');
    let ctx = canvas.getContext('2d');

    function resizeCanvas() {
      const wrap = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene();
    }

    // The side panel can change the width without a window resize.
    if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
    else window.addEventListener('resize', resizeCanvas);

    /* ════════════════════════════════════════════════════════
       Drawing Functions
    ════════════════════════════════════════════════════════ */
    function meterToPx(yMeters, viewH) {
      // Map 0 to dropHeight => bottom to top margins
      const topPad = 55;
      const botPad = 45;
      const usableH = viewH - topPad - botPad;
      const frac = Math.max(0, Math.min(1, yMeters / dropHeight));
      return (viewH - botPad) - (frac * usableH);
    }

    function drawScene() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // 1. High-tech laboratory backdrop
      const env = ENVIRONMENTS[currentEnvKey];
      let bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (currentEnvKey === 'moon') {
        bgGrad.addColorStop(0, '#040711');
        bgGrad.addColorStop(1, '#0b1120');
      } else if (currentEnvKey === 'mars') {
        bgGrad.addColorStop(0, '#1c0f0f');
        bgGrad.addColorStop(1, '#0a0606');
      } else {
        bgGrad.addColorStop(0, '#070b14');
        bgGrad.addColorStop(1, '#0e1726');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle background grid
      ctx.strokeStyle = 'rgba(148,163,184,0.06)';
      ctx.lineWidth = 1;
      for (let x = 30; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // 2. Drop Tower Lanes
      const laneAX = w * 0.30;
      const laneBX = w * 0.70;

      // Vertical guide wires / lane markers
      ctx.strokeStyle = 'rgba(148,163,184,0.18)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(laneAX, 45);
      ctx.lineTo(laneAX, h - 45);
      ctx.moveTo(laneBX, 45);
      ctx.lineTo(laneBX, h - 45);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Central Altitude Ruler
      const rulerX = w * 0.50;
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rulerX, 45);
      ctx.lineTo(rulerX, h - 45);
      ctx.stroke();

      const numTicks = 10;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(148,163,184,0.7)';

      for (let i = 0; i <= numTicks; i++) {
        const valMeters = (dropHeight / numTicks) * i;
        const yPx = meterToPx(valMeters, h);
        const isMajor = (i % 2 === 0);
        const tickW = isMajor ? 12 : 6;

        ctx.beginPath();
        ctx.moveTo(rulerX - tickW, yPx);
        ctx.lineTo(rulerX + tickW, yPx);
        ctx.strokeStyle = isMajor ? 'rgba(56,189,248,0.6)' : 'rgba(148,163,184,0.3)';
        ctx.stroke();

        if (isMajor) {
          ctx.fillText(`${valMeters.toFixed(0)}m`, rulerX, yPx - 9);
        }
      }

      // Ground landing platform
      const groundY = meterToPx(0, h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(15, groundY, w - 30, 8);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(15, groundY, w - 30, 8);

      // Hazard stripes on landing pad
      ctx.save();
      ctx.beginPath();
      ctx.rect(15, groundY, w - 30, 8);
      ctx.clip();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 4;
      for (let x = 10; x < w; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x + 10, groundY + 8);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Strobe Ghost Trails
      const showStrobe = document.getElementById('fg-strobe-toggle').checked;
      if (showStrobe) {
        ctx.textAlign = 'center';
        ctx.font = '500 9px "JetBrains Mono", monospace';

        strobeTrailA.forEach((pt) => {
          const yPx = meterToPx(pt.y, h);
          ctx.beginPath();
          ctx.arc(laneAX, yPx, 4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56,189,248,0.35)';
          ctx.fill();
          ctx.fillStyle = 'rgba(148,163,184,0.55)';
          ctx.fillText(`${pt.t.toFixed(1)}s`, laneAX - 18, yPx);
        });

        strobeTrailB.forEach((pt) => {
          const yPx = meterToPx(pt.y, h);
          ctx.beginPath();
          ctx.arc(laneBX, yPx, 4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251,113,133,0.35)';
          ctx.fill();
          ctx.fillStyle = 'rgba(148,163,184,0.55)';
          ctx.fillText(`${pt.t.toFixed(1)}s`, laneBX + 18, yPx);
        });
      }

      // 5. Draw Objects
      drawPhysicalObject(ctx, objA, laneAX, meterToPx(objA.y, h));
      drawPhysicalObject(ctx, objB, laneBX, meterToPx(objB.y, h));

      // 6. Force Vectors
      const showVectors = document.getElementById('fg-vectors-toggle').checked;
      if (showVectors) {
        drawVectors(ctx, objA, laneAX, meterToPx(objA.y, h));
        drawVectors(ctx, objB, laneBX, meterToPx(objB.y, h));
      }

      // 7. Lane Header Banners
      ctx.font = '700 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`A: ${objA.name}`, laneAX, 25, w * (w < 500 ? 0.3 : 0.36));
      ctx.fillStyle = '#fb7185';
      ctx.fillText(`B: ${objB.name}`, laneBX, 25, w * (w < 500 ? 0.3 : 0.36));

      // Environmental Badge in top-center
      ctx.font = '600 11px Inter, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${env.name} · g = ${env.g.toFixed(2)} m/s² · air ${env.rho.toFixed(3)} kg/m³`, w * 0.5, h - 16);

      // Landing Badges if completed
      if (objA.landed) {
        drawImpactBadge(ctx, laneAX, groundY - 14, objA.impactTime, objA.impactV, '#38bdf8');
      }
      if (objB.landed) {
        drawImpactBadge(ctx, laneBX, groundY - 14, objB.impactTime, objB.impactV, '#fb7185');
      }
    }

    function drawPhysicalObject(c, obj, cx, cy) {
      c.save();
      c.translate(cx, cy);

      switch (obj.type) {
        case 'hammer': {
          // Hammer head
          c.fillStyle = '#94a3b8';
          c.fillRect(-12, -18, 24, 9);
          // Hammer claw / bevel
          c.fillStyle = '#cbd5e1';
          c.beginPath();
          c.moveTo(-12, -18);
          c.lineTo(-17, -13);
          c.lineTo(-12, -9);
          c.closePath();
          c.fill();
          // Wooden handle
          c.fillStyle = '#b45309';
          c.fillRect(-3, -9, 6, 26);
          // Rubber grip
          c.fillStyle = '#1e293b';
          c.fillRect(-3.5, 8, 7, 10);
          break;
        }
        case 'feather': {
          // Feather quill spine
          c.strokeStyle = '#cbd5e1';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(0, -20);
          c.quadraticCurveTo(3, 0, 0, 20);
          c.stroke();
          // Feather vanes
          c.fillStyle = 'rgba(248,250,252,0.85)';
          c.beginPath();
          c.moveTo(0, -18);
          c.quadraticCurveTo(-14, -8, -10, 8);
          c.lineTo(0, 14);
          c.closePath();
          c.fill();
          c.beginPath();
          c.moveTo(0, -18);
          c.quadraticCurveTo(14, -8, 10, 8);
          c.lineTo(0, 14);
          c.closePath();
          c.fill();
          break;
        }
        case 'bowling': {
          // Shiny dark bowling ball
          c.beginPath();
          c.arc(0, 0, 16, 0, Math.PI * 2);
          const bg = c.createRadialGradient(-5, -5, 2, 0, 0, 16);
          bg.addColorStop(0, '#38bdf8');
          bg.addColorStop(0.5, '#0284c7');
          bg.addColorStop(1, '#082f49');
          c.fillStyle = bg;
          c.fill();
          // 3 finger holes
          c.fillStyle = '#020617';
          c.beginPath();
          c.arc(-4, -4, 2, 0, Math.PI * 2);
          c.arc(4, -4, 2, 0, Math.PI * 2);
          c.arc(0, 4, 2.5, 0, Math.PI * 2);
          c.fill();
          break;
        }
        case 'basketball': {
          // Orange sphere with black seams
          c.beginPath();
          c.arc(0, 0, 15, 0, Math.PI * 2);
          const bg = c.createRadialGradient(-4, -4, 2, 0, 0, 15);
          bg.addColorStop(0, '#fb923c');
          bg.addColorStop(1, '#c2410c');
          c.fillStyle = bg;
          c.fill();
          // Black seams
          c.strokeStyle = '#18181b';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(-15, 0); c.lineTo(15, 0);
          c.moveTo(0, -15); c.lineTo(0, 15);
          c.stroke();
          c.beginPath();
          c.arc(-7, 0, 10, -Math.PI / 2, Math.PI / 2);
          c.stroke();
          c.beginPath();
          c.arc(7, 0, 10, Math.PI / 2, -Math.PI / 2);
          c.stroke();
          break;
        }
        case 'skydiver': {
          // Jumpsuit body in spread-eagle position
          c.fillStyle = '#e11d48';
          c.beginPath();
          c.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
          c.fill();
          // Helmet
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(0, -9, 4.5, 0, Math.PI * 2);
          c.fill();
          // Limbs
          c.strokeStyle = '#be123c';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(-10, -3); c.lineTo(-18, -8);
          c.moveTo(10, -3); c.lineTo(18, -8);
          c.moveTo(-6, 3); c.lineTo(-14, 12);
          c.moveTo(6, 3); c.lineTo(14, 12);
          c.stroke();
          break;
        }
        case 'parachute': {
          // Open parachute canopy
          c.fillStyle = '#a855f7';
          c.beginPath();
          c.arc(0, -22, 22, Math.PI, 0, false);
          c.closePath();
          c.fill();
          // Shroud lines
          c.strokeStyle = 'rgba(255,255,255,0.4)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(-20, -22); c.lineTo(0, 2);
          c.moveTo(-7, -22); c.lineTo(0, 2);
          c.moveTo(7, -22); c.lineTo(0, 2);
          c.moveTo(20, -22); c.lineTo(0, 2);
          c.stroke();
          // Jumper figure
          c.fillStyle = '#f8fafc';
          c.beginPath();
          c.arc(0, 4, 3, 0, Math.PI * 2);
          c.fill();
          c.fillRect(-2, 7, 4, 6);
          break;
        }
      }

      c.restore();
    }

    function drawVectors(c, obj, cx, cy) {
      if (obj.landed) return;
      const env = ENVIRONMENTS[currentEnvKey];
      const Fg = obj.mass * env.g;
      const Fd = obj.drag;

      // Downward gravity vector (Green)
      const maxVecLen = 42;
      const gLen = Math.min(maxVecLen, Math.max(12, Fg * 1.5));
      drawArrow(c, cx, cy, cx, cy + gLen, '#34c759', 'Fg');

      // Upward drag vector (Orange/Red) — scale relative to Fg so balanced forces (Fd = Fg) have equal arrow length
      if (Fg > 0 && Fd / Fg > 0.01) {
        const dLen = Math.min(maxVecLen, Math.max(8, (Fd / Fg) * gLen));
        drawArrow(c, cx, cy, cx, cy - dLen, '#f97316', 'Fd');
      }
    }

    function drawArrow(c, x1, y1, x2, y2, color, label) {
      const headLen = 6;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      c.save();
      c.strokeStyle = color;
      c.fillStyle = color;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();

      c.beginPath();
      c.moveTo(x2, y2);
      c.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      c.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      c.closePath();
      c.fill();

      if (label) {
        c.font = '700 9px "JetBrains Mono", monospace';
        c.fillText(label, x2 + (angle > 0 ? 8 : 8), y2);
      }
      c.restore();
    }

    function drawImpactBadge(c, cx, cy, t, v, color) {
      c.save();
      c.font = '700 10px "JetBrains Mono", monospace';
      const text = `${t.toFixed(2)}s | ${v.toFixed(1)} m/s`;
      const m = c.measureText(text);
      const pad = 6;
      const bw = m.width + pad * 2;
      const bh = 18;

      c.fillStyle = 'rgba(15,23,42,0.92)';
      c.strokeStyle = color;
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 6);
      c.fill();
      c.stroke();

      c.fillStyle = '#f8fafc';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, cx, cy);
      c.restore();
    }

    /* ════════════════════════════════════════════════════════
       Physics Simulation Loop
    ════════════════════════════════════════════════════════ */
    function stepDropObject(obj, tStart, dt, g, rho, badgeId, strobeTrail, getNextStrobe, setNextStrobe) {
      if (obj.landed) return;
      const k = 0.5 * rho * obj.cd * obj.area;
      const m = obj.mass;
      const accel = (v) => Math.max(0, g - (k / m) * v * v);
      const SUBSTEPS = 10;
      const h = dt / SUBSTEPS;

      for (let i = 0; i < SUBSTEPS; i++) {
        const t0 = tStart + i * h;
        const t1 = t0 + h;
        const y0 = obj.y;
        const v0 = obj.v;
        const a0 = accel(v0);

        // RK4 integration for dy/dt = -v, dv/dt = accel(v)
        const kv1 = a0;
        const ky1 = -v0;

        const v2 = v0 + 0.5 * h * kv1;
        const kv2 = accel(v2);
        const ky2 = -v2;

        const v3 = v0 + 0.5 * h * kv2;
        const kv3 = accel(v3);
        const ky3 = -v3;

        const v4 = v0 + h * kv3;
        const kv4 = accel(v4);
        const ky4 = -v4;

        const y1 = y0 + (h / 6) * (ky1 + 2 * ky2 + 2 * ky3 + ky4);
        const v1 = v0 + (h / 6) * (kv1 + 2 * kv2 + 2 * kv3 + kv4);

        // Record any strobe timestamps that fall within [t0, t1] before ground impact
        while (getNextStrobe() <= t1 + 1e-9) {
          const ts = getNextStrobe();
          const dtS = Math.max(0, ts - t0);
          const yS = y0 - v0 * dtS - 0.5 * a0 * dtS * dtS;
          if (yS > 0) {
            strobeTrail.push({ y: yS, t: Number(ts.toFixed(2)) });
          }
          setNextStrobe(Number((ts + 0.20).toFixed(4)));
        }

        if (y1 <= 0) {
          // Exact kinematic interpolation of ground impact within substep
          let dtHit = h;
          if (a0 > 1e-8) {
            dtHit = (-v0 + Math.sqrt(Math.max(0, v0 * v0 + 2 * a0 * y0))) / a0;
          } else if (v0 > 1e-8) {
            dtHit = y0 / v0;
          }
          dtHit = Math.max(0, Math.min(h, dtHit));
          obj.y = 0;
          obj.v = v0 + a0 * dtHit;
          obj.a = 0;
          obj.drag = k * obj.v * obj.v;
          obj.landed = true;
          obj.impactTime = t0 + dtHit;
          obj.impactV = obj.v;
          const badge = document.getElementById(badgeId);
          if (badge) {
            badge.textContent = `Landed (${obj.impactTime.toFixed(2)}s)`;
            badge.style.background = 'rgba(52,199,89,0.2)';
            badge.style.color = '#34c759';
          }
          return;
        }

        obj.y = y1;
        obj.v = v1;
        obj.a = accel(v1);
        obj.drag = k * v1 * v1;
      }
    }

    function updatePhysics(dt) {
      const env = ENVIRONMENTS[currentEnvKey];
      const g = env.g;
      const rho = env.rho;
      const tStart = simTime - dt;

      stepDropObject(
        objA, tStart, dt, g, rho, 'fg-badge-a', strobeTrailA,
        () => nextStrobeTimeA, (val) => { nextStrobeTimeA = val; }
      );
      stepDropObject(
        objB, tStart, dt, g, rho, 'fg-badge-b', strobeTrailB,
        () => nextStrobeTimeB, (val) => { nextStrobeTimeB = val; }
      );

      // Stop if both landed
      if (objA.landed && objB.landed) {
        simTime = Math.max(objA.impactTime, objB.impactTime);
        isRunning = false;
        document.getElementById('fg-pause-btn').textContent = 'Completed';
      }
    }

    function loop(timestamp) {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const rawDt = Math.min(0.04, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;

      if (isRunning) {
        const timeScale = isSlowMo ? 0.25 : 1.0;
        const dt = rawDt * timeScale;
        simTime += dt;
        updatePhysics(dt);
        syncReadouts();
      }

      drawScene();
      animFrame = SimKit.frame('#fg-canvas', loop);
    }

    function syncReadouts() {
      const fmtDrag = (d) => (d > 0 && d < 0.1) ? d.toFixed(3) : d.toFixed(1);
      document.getElementById('fg-stat-y-a').innerHTML = `${objA.y.toFixed(1)}<span class="fg-stat-unit">m</span>`;
      document.getElementById('fg-stat-v-a').innerHTML = `${objA.v.toFixed(1)}<span class="fg-stat-unit">m/s</span>`;
      document.getElementById('fg-stat-a-a').innerHTML = `${objA.a.toFixed(2)}<span class="fg-stat-unit">m/s²</span>`;
      document.getElementById('fg-stat-drag-a').innerHTML = `${fmtDrag(objA.drag)}<span class="fg-stat-unit">N</span>`;

      document.getElementById('fg-stat-y-b').innerHTML = `${objB.y.toFixed(1)}<span class="fg-stat-unit">m</span>`;
      document.getElementById('fg-stat-v-b').innerHTML = `${objB.v.toFixed(1)}<span class="fg-stat-unit">m/s</span>`;
      document.getElementById('fg-stat-a-b').innerHTML = `${objB.a.toFixed(2)}<span class="fg-stat-unit">m/s²</span>`;
      document.getElementById('fg-stat-drag-b').innerHTML = `${fmtDrag(objB.drag)}<span class="fg-stat-unit">N</span>`;

      const pTime = document.getElementById('fg-p-time');
      if (pTime) pTime.textContent = `${simTime.toFixed(2)} s`;
    }

    function resetSimulation() {
      isRunning = false;
      simTime = 0.0;
      lastTimestamp = 0;
      nextStrobeTimeA = 0.20;
      nextStrobeTimeB = 0.20;
      strobeTrailA = [{ y: dropHeight, t: 0.0 }];
      strobeTrailB = [{ y: dropHeight, t: 0.0 }];

      const typeA = document.getElementById('fg-lane-a-sel').value;
      const typeB = document.getElementById('fg-lane-b-sel').value;
      objA = createDropObject(typeA);
      objB = createDropObject(typeB);

      const bA = document.getElementById('fg-badge-a');
      const bB = document.getElementById('fg-badge-b');
      bA.textContent = 'Ready';
      bA.style.background = 'rgba(0,113,227,0.2)';
      bA.style.color = '#38bdf8';
      bB.textContent = 'Ready';
      bB.style.background = 'rgba(0,113,227,0.2)';
      bB.style.color = '#38bdf8';

      document.getElementById('fg-pause-btn').textContent = 'Pause';
      syncReadouts();
      drawScene();
    }

    function dropObjects() {
      resetSimulation();
      isRunning = true;
      for (const id of ['fg-badge-a', 'fg-badge-b']) document.getElementById(id).textContent = 'Falling';
    }

    /* ════════════════════════════════════════════════════════
       UI Event Bindings
    ════════════════════════════════════════════════════════ */
    document.getElementById('fg-drop-btn').addEventListener('click', dropObjects);
    const pDrop = document.getElementById('fg-panel-drop-btn');
    if (pDrop) pDrop.addEventListener('click', dropObjects);

    document.getElementById('fg-pause-btn').addEventListener('click', function () {
      if (objA.landed && objB.landed) return;
      isRunning = !isRunning;
      this.textContent = isRunning ? 'Pause' : 'Resume';
    });

    document.getElementById('fg-reset-btn').addEventListener('click', resetSimulation);
    const pReset = document.getElementById('fg-panel-reset-btn');
    if (pReset) pReset.addEventListener('click', resetSimulation);

    document.getElementById('fg-slow-btn').addEventListener('click', function () {
      isSlowMo = !isSlowMo;
      this.classList.toggle('active-toggle', isSlowMo);
    });

    document.getElementById('fg-lane-a-sel').addEventListener('change', resetSimulation);
    document.getElementById('fg-lane-b-sel').addEventListener('change', resetSimulation);

    // Height Sliders
    const hSlider = document.getElementById('fg-height-slider');
    const hVal = document.getElementById('fg-height-val');
    const pHSlider = document.getElementById('fg-panel-h-slider');
    const pHVal = document.getElementById('fg-panel-h-val');

    function updateHeight(newH) {
      dropHeight = parseFloat(newH);
      hSlider.value = dropHeight;
      hVal.textContent = `${dropHeight.toFixed(0)} m`;
      if (pHSlider) pHSlider.value = dropHeight;
      if (pHVal) pHVal.textContent = `${dropHeight.toFixed(0)} m`;
      resetSimulation();
    }

    hSlider.addEventListener('input', (e) => updateHeight(e.target.value));
    if (pHSlider) pHSlider.addEventListener('input', (e) => updateHeight(e.target.value));

    // Environment Buttons
    function setEnvironment(key) {
      if (!ENVIRONMENTS[key]) return;
      currentEnvKey = key;
      document.querySelectorAll('.fg-env-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-env') === key);
      });
      const env = ENVIRONMENTS[key];
      const pG = document.getElementById('fg-p-g');
      if (pG) pG.textContent = `${env.g.toFixed(2)} m/s²`;
      const pRho = document.getElementById('fg-p-rho');
      if (pRho) pRho.textContent = `${env.rho.toFixed(3)} kg/m³`;
      resetSimulation();
    }

    document.querySelectorAll('.fg-env-btn').forEach(btn => {
      btn.addEventListener('click', () => setEnvironment(btn.getAttribute('data-env')));
    });

    // Checkboxes
    document.getElementById('fg-vectors-toggle').addEventListener('change', drawScene);
    document.getElementById('fg-strobe-toggle').addEventListener('change', drawScene);

    // Side panel presets
    const PRESETS = {
      apollo15: { env: 'moon',      h: 30,  laneA: 'hammer',   laneB: 'feather' },
      earthvac: { env: 'earth-vac',  h: 50,  laneA: 'hammer',   laneB: 'feather' },
      earthair: { env: 'earth-air',  h: 50,  laneA: 'hammer',   laneB: 'feather' },
      skydive:  { env: 'earth-air',  h: 100, laneA: 'skydiver', laneB: 'parachute' },
      mars:     { env: 'mars',       h: 40,  laneA: 'bowling',  laneB: 'basketball' },
      jupiter:  { env: 'jupiter',    h: 60,  laneA: 'bowling',  laneB: 'feather' }
    };

    document.querySelectorAll('.fg-panel-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const pKey = btn.getAttribute('data-preset');
        const p = PRESETS[pKey];
        if (!p) return;
        setEnvironment(p.env);
        updateHeight(p.h);
        document.getElementById('fg-lane-a-sel').value = p.laneA;
        document.getElementById('fg-lane-b-sel').value = p.laneB;
        dropObjects();
      });
    });

    /* ════════════════════════════════════════════════════════
       Kinematics Calculator
    ════════════════════════════════════════════════════════ */
    function calcKinematics() {
      const h = parseFloat(document.getElementById('fg-calc-h').value);
      const g = parseFloat(document.getElementById('fg-calc-g-preset').value);
      if (isNaN(h) || isNaN(g) || h <= 0 || g <= 0) return;

      const t = Math.sqrt((2 * h) / g);
      const v = g * t;
      const kmh = v * 3.6;

      document.getElementById('fg-calc-res-t').textContent = `${t.toFixed(2)} s`;
      document.getElementById('fg-calc-res-v').textContent = `${v.toFixed(1)} m/s`;
      document.getElementById('fg-calc-res-kmh').textContent = `${kmh.toFixed(1)} km/h`;
    }

    document.getElementById('fg-calc-h').addEventListener('input', calcKinematics);
    document.getElementById('fg-calc-g-preset').addEventListener('change', calcKinematics);

    /* ════════════════════════════════════════════════════════
       Practice Checkers
    ════════════════════════════════════════════════════════ */
    window.fgCheckNum = function (num, correct, tol) {
      const input = document.getElementById('fgans-' + num);
      const fb    = document.getElementById('fgfb-' + num);
      const hint  = document.getElementById('fghint-' + num);
      const val   = parseFloat(input.value);

      fb.className = 'fg-feedback';
      if (isNaN(val)) {
        fb.textContent = 'Enter a valid number.';
        fb.classList.add('wrong');
        return;
      }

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

    window.fgCheckText = function (num, correct) {
      const select = document.getElementById('fgans-' + num);
      const fb     = document.getElementById('fgfb-' + num);
      const hint   = document.getElementById('fghint-' + num);
      const val    = select.value;

      fb.className = 'fg-feedback';
      if (!val) {
        fb.textContent = 'Please make a selection.';
        fb.classList.add('wrong');
        return;
      }

      if (val === correct) {
        fb.textContent = '✓ Correct!';
        fb.classList.add('correct');
        hint.classList.remove('visible');
        select.style.borderColor = '#34c759';
      } else {
        fb.textContent = '✗ Try again';
        fb.classList.add('wrong');
        hint.classList.add('visible');
        select.style.borderColor = '#ff3b30';
      }
    };

    /* ════════════════════════════════════════════════════════
       Init
    ════════════════════════════════════════════════════════ */
    resizeCanvas();
    resetSimulation();
    calcKinematics();
    animFrame = SimKit.frame('#fg-canvas', loop);
  })();
