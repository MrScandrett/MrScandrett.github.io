/* ─────────────────────────────────────────────────────────
   SHARED UTILITIES
───────────────────────────────────────────────────────── */
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(min, max) { return Math.random() * (max - min) + min; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* Crisp (DPR-aware) canvas at a fixed CSS height; falls back to 1:1 without SimKit.
   onResize runs on later resizes only: callers set up their own state after this returns. */
function atomCanvas(cv, height, onResize) {
  let ready = false;
  const later = (c, w, h) => { if (ready && onResize) onResize(c, w, h); };
  if (window.SimKit && SimKit.canvas2d) {
    const v = SimKit.canvas2d(cv, { height: height, onResize: later });
    ready = true;
    return v;
  }
  const ctx = cv.getContext('2d');
  const view = { ctx: ctx, width: 0, height: height };
  function resize() {
    view.width = cv.width = cv.parentElement.clientWidth;
    cv.height = height;
    later(ctx, view.width, height);
  }
  window.addEventListener('resize', resize);
  resize();
  ready = true;
  return view;
}

/* Gaussian sample (Box–Muller). */
function gauss() {
  const u = 1 - Math.random(), v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* ─────────────────────────────────────────────────────────
   SIM 1 · ATOM MODEL
───────────────────────────────────────────────────────── */
(function () {
  const cv = document.getElementById('atomCanvas');
  const protonSlider = document.getElementById('protonSlider');
  const speedSlider = document.getElementById('atomSpeed');
  const elementName = document.getElementById('elementName');
  const electronCount = document.getElementById('electronCount');
  const neutronCount = document.getElementById('neutronCount');
  const shellCount = document.getElementById('shellCount');
  const protonLabel = document.getElementById('protonLabel');
  const view = atomCanvas(cv, 320);
  const ctx = view.ctx;

  const ELEMENTS = ['H','He','Li','Be','B','C','N','O','F','Ne',
                    'Na','Mg','Al','Si','P','S','Cl','Ar'];
  const ENAMES = ['Hydrogen','Helium','Lithium','Beryllium','Boron','Carbon',
                  'Nitrogen','Oxygen','Fluorine','Neon','Sodium','Magnesium',
                  'Aluminum','Silicon','Phosphorus','Sulfur','Chlorine','Argon'];
  /* Neutrons in the most common isotope of each element. */
  const NEUTRONS = [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22];
  const SHELL_CAP = [2, 8, 8];
  const SHELL_COLORS = ['#67e8f9', '#a78bfa', '#34d399'];

  let electrons = [];
  let t = 0;

  function buildElectrons(protons) {
    electrons = [];
    let remaining = protons;
    for (let s = 0; s < SHELL_CAP.length && remaining > 0; s++) {
      const count = Math.min(remaining, SHELL_CAP[s]);
      for (let e = 0; e < count; e++) {
        electrons.push({
          shell: s,
          radius: 55 + s * 38,
          angleOffset: (e / count) * Math.PI * 2,
          speed: 0.8 / (s + 1),
          color: SHELL_COLORS[s]
        });
      }
      remaining -= count;
    }
  }

  function draw() {
    const protons = Number(protonSlider.value);
    const speed = Number(speedSlider.value);
    t += 0.016 * speed;

    const W = view.width, H = view.height;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;

    const grd = ctx.createRadialGradient(cx, cy, 4, cx, cy, 120);
    grd.addColorStop(0, 'rgba(124,58,237,0.12)');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);

    const shells = [...new Set(electrons.map(e => e.shell))];
    shells.forEach(s => {
      ctx.beginPath();
      ctx.arc(cx, cy, 55 + s * 38, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.stroke();
      ctx.setLineDash([]);
    });

    const nucleusR = 14 + protons * 0.6;
    const nGrd = ctx.createRadialGradient(cx, cy, 0, cx, cy, nucleusR);
    nGrd.addColorStop(0, '#fde68a'); nGrd.addColorStop(0.5, '#f59e0b');
    nGrd.addColorStop(1, '#d97706');
    ctx.beginPath(); ctx.arc(cx, cy, nucleusR, 0, Math.PI * 2);
    ctx.fillStyle = nGrd; ctx.fill();
    ctx.fillStyle = '#1c1917';
    ctx.font = `bold ${Math.max(9, nucleusR * 0.6)}px Inter,sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ELEMENTS[protons - 1], cx, cy);

    electrons.forEach(e => {
      const angle = t * e.speed + e.angleOffset;
      const ex = cx + Math.cos(angle) * e.radius;
      const ey = cy + Math.sin(angle) * e.radius;
      const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, 10);
      eg.addColorStop(0, e.color + '60'); eg.addColorStop(1, 'transparent');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(ex, ey, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2);
      ctx.fillStyle = e.color; ctx.fill();
    });

    ctx.fillStyle = 'rgba(224,234,248,0.6)';
    ctx.font = '11px Inter,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Shell picture: not to scale (the real nucleus would be far too small to see)', 12, H - 12);

    simRaf(draw, cv);
  }

  function update() {
    const protons = Number(protonSlider.value);
    buildElectrons(protons);
    protonLabel.textContent = protons;
    elementName.textContent = ENAMES[protons - 1];
    electronCount.textContent = protons;
    if (neutronCount) neutronCount.textContent = NEUTRONS[protons - 1];
    shellCount.textContent = Math.min(3, protons <= 2 ? 1 : protons <= 10 ? 2 : 3);
  }

  protonSlider.addEventListener('input', update);
  update();
  draw();
})();

/* ─────────────────────────────────────────────────────────
   SIM 2 · STATES OF MATTER
   Solid: atoms held to lattice sites, jiggling more as it warms.
   Liquid: atoms touch and attract but slide; they pool on the floor.
   Gas: atoms fly free, bouncing off the walls.
───────────────────────────────────────────────────────── */
(function () {
  const cv = document.getElementById('statesCanvas');
  const tempSlider = document.getElementById('tempSlider');
  const tempLabel = document.getElementById('tempLabel');
  const stateName = document.getElementById('stateName');
  const avgSpeedEl = document.getElementById('avgSpeed');
  const pressureEl = document.getElementById('pressure');

  const N = 64, R = 5.5, SPACING = 13;
  let particles = [];

  function lattice(W, H) {
    const cols = 8;
    const x0 = W / 2 - (cols - 1) * SPACING / 2;
    const yFloor = H - 14 - R;
    particles.forEach((p, i) => {
      p.hx = x0 + (i % cols) * SPACING;
      p.hy = yFloor - Math.floor(i / cols) * SPACING;
    });
  }

  const view = atomCanvas(cv, 280, (c, W, H) => lattice(W, H));
  const ctx = view.ctx;
  for (let i = 0; i < N; i++) particles.push({ x: 0, y: 0, vx: 0, vy: 0, hue: 180 + rand(-30, 30) });
  lattice(view.width, view.height);
  particles.forEach(p => { p.x = p.hx; p.y = p.hy; });

  let hitsAccum = 0, hitsPerSec = 0, windowStart = performance.now();

  function draw() {
    const temp = Number(tempSlider.value) / 100;
    const W = view.width, H = view.height;

    let state, stateColor;
    if (temp < 0.3) { state = 'Solid'; stateColor = '#67e8f9'; }
    else if (temp < 0.65) { state = 'Liquid'; stateColor = '#a78bfa'; }
    else { state = 'Gas'; stateColor = '#34d399'; }

    // Forces
    if (state === 'Solid') {
      particles.forEach(p => {
        p.vx += (p.hx - p.x) * 0.08 + gauss() * (0.08 + temp * 0.9);
        p.vy += (p.hy - p.y) * 0.08 + gauss() * (0.08 + temp * 0.9);
        p.vx *= 0.78; p.vy *= 0.78;
      });
    } else if (state === 'Liquid') {
      for (let i = 0; i < N; i++) {
        const a = particles[i];
        for (let j = i + 1; j < N; j++) {
          const b = particles[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 400 || d2 < 1e-6) continue;
          const d = Math.sqrt(d2);
          // Push apart when overlapping, pull together a little when near (cohesion).
          const f = d < 2 * R + 1 ? (2 * R + 1 - d) * 0.5 : -0.025;
          const fx = dx / d * f, fy = dy / d * f;
          a.vx -= fx; a.vy -= fy; b.vx += fx; b.vy += fy;
        }
      }
      particles.forEach(p => {
        p.vy += 0.12;                                  // gravity: liquids pool on the floor
        p.vx += gauss() * temp * 0.6; p.vy += gauss() * temp * 0.6;
        p.vx *= 0.9; p.vy *= 0.9;
      });
    } else {
      const target = 1.2 + (temp - 0.65) * 9;          // hotter gas, faster atoms
      particles.forEach(p => {
        let s = Math.hypot(p.vx, p.vy);
        if (s < 0.05) { const a = rand(0, Math.PI * 2); p.vx = Math.cos(a); p.vy = Math.sin(a); s = 1; }
        const k = lerp(1, target / s, 0.04);
        p.vx *= k; p.vy *= k;
      });
    }

    // Move + walls (count every wall hit: that is pressure)
    let totalSpeed = 0;
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 14) { p.x = 14; p.vx = Math.abs(p.vx); hitsAccum++; }
      if (p.x > W - 14) { p.x = W - 14; p.vx = -Math.abs(p.vx); hitsAccum++; }
      if (p.y < 14) { p.y = 14; p.vy = Math.abs(p.vy); hitsAccum++; }
      if (p.y > H - 14) { p.y = H - 14; p.vy = -Math.abs(p.vy); hitsAccum++; }
      totalSpeed += Math.hypot(p.vx, p.vy);
    });

    const now = performance.now();
    if (now - windowStart >= 1000) {
      hitsPerSec = Math.round(hitsAccum * 1000 / (now - windowStart));
      hitsAccum = 0; windowStart = now;
    }

    ctx.clearRect(0, 0, W, H);
    const bgGrd = ctx.createLinearGradient(0, 0, 0, H);
    bgGrd.addColorStop(0, 'rgba(12,20,40,0.95)'); bgGrd.addColorStop(1, 'rgba(4,8,20,0.98)');
    ctx.fillStyle = bgGrd; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue},80%,70%,0.9)`;
      ctx.fill();
    });

    tempLabel.textContent = Math.round(temp * 100) + '%';
    stateName.textContent = state;
    stateName.style.color = stateColor;
    avgSpeedEl.textContent = (totalSpeed / N).toFixed(2) + ' u/s';
    pressureEl.textContent = hitsPerSec + ' hits/s';

    simRaf(draw, cv);
  }

  draw();
})();

/* ─────────────────────────────────────────────────────────
   SIM 3 · ENERGY TRANSFORMER (Bouncing Ball)
   Exact constant-gravity kinematics between bounces, so
   potential + kinetic stays constant in flight; each bounce
   keeps e² of the energy (e = speed kept) and the rest is heat.
───────────────────────────────────────────────────────── */
(function () {
  const cv = document.getElementById('energyCanvas');
  const dropBtn = document.getElementById('dropBtn');
  const elastSlider = document.getElementById('elasticitySlider');
  const elasLabel = document.getElementById('elasLabel');
  const ePE = document.getElementById('ePE');
  const eKE = document.getElementById('eKE');
  const eHeat = document.getElementById('eHeat');
  const eTotal = document.getElementById('eTotal');

  const G = 0.35;
  const ball = { x: 0, y: 0, vy: 0, r: 16 };
  let dropped = false;
  let E0 = 1, E = 1;            // energy per unit mass: at the start, and mechanical now

  const view = atomCanvas(cv, 260, () => reset());
  const ctx = view.ctx;

  function geometry() {
    const H = view.height;
    const floor = H - 24;
    const top = 30;
    return { floor, top, maxH: floor - ball.r - top };
  }

  function reset() {
    const g = geometry();
    ball.x = view.width * 0.3; ball.y = g.top; ball.vy = 0;
    dropped = false;
    E0 = E = G * g.maxH;
  }

  dropBtn.addEventListener('click', () => { reset(); dropped = true; });
  elastSlider.addEventListener('input', () => {
    elasLabel.textContent = elastSlider.value + '%';
    reset();
  });

  reset();

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    if (h <= 0) return;
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }

  function drawBar(x, y, w, h, frac, label, color) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); roundRect(x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); roundRect(x, y + h - h * frac, w, h * frac, 6); ctx.fill();
    ctx.fillStyle = 'rgba(224,234,248,0.8)'; ctx.font = '11px Inter,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, x + w / 2, y + h + 15);
  }

  function draw() {
    const W = view.width, H = view.height;
    const g = geometry();
    const e = Number(elastSlider.value) / 100;
    const rest = g.floor - ball.r;

    if (dropped) {
      ball.y += ball.vy + G / 2;   // exact for constant acceleration
      ball.vy += G;
      if (ball.y >= rest) {
        // Energy at the floor is all kinetic; the bounce keeps e² of it.
        E *= e * e;
        ball.y = rest;
        ball.vy = -Math.sqrt(2 * E);
        if (E < E0 * 0.004) { E = 0; ball.vy = 0; dropped = false; }
      }
    }

    const h = clamp(rest - ball.y, 0, g.maxH);
    const pe = Math.round(100 * G * h / E0);
    const heat = Math.round(100 * (1 - E / E0));
    const ke = Math.max(0, 100 - pe - heat);
    const total = pe + ke + heat;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#030912'; ctx.fillRect(0, 0, W, H);

    const barX = W * 0.6, barW = W * 0.36, barY = 20, barH = H - 50;
    const bW = barW / 3 - 8;
    drawBar(barX, barY, bW, barH, pe / 100, 'Potential', 'rgba(124,58,237,0.85)');
    drawBar(barX + bW + 8, barY, bW, barH, ke / 100, 'Kinetic', 'rgba(6,182,212,0.85)');
    drawBar(barX + (bW + 8) * 2, barY, bW, barH, heat / 100, 'Heat', 'rgba(251,113,133,0.8)');

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, g.floor, W * 0.56, 2);

    const ballGrd = ctx.createRadialGradient(ball.x - 4, ball.y - 4, 2, ball.x, ball.y, ball.r);
    ballGrd.addColorStop(0, '#a78bfa'); ballGrd.addColorStop(1, '#4f46e5');
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = ballGrd; ctx.fill();

    if (h > 2) {
      ctx.beginPath(); ctx.setLineDash([3, 3]);
      ctx.moveTo(ball.x + ball.r + 6, ball.y);
      ctx.lineTo(ball.x + ball.r + 6, g.floor);
      ctx.strokeStyle = 'rgba(167,139,250,0.55)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([]);
    }

    if (!dropped) {
      ctx.fillStyle = 'rgba(224,234,248,0.7)'; ctx.font = '12px Inter,sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(E === 0 ? 'At rest: all the energy is now heat. Drop it again?' : 'Press Drop Ball', 14, H - 6);
    }

    ePE.textContent = pe + '%';
    eKE.textContent = ke + '%';
    eHeat.textContent = heat + '%';
    eTotal.textContent = total + '%';

    simRaf(draw, cv);
  }

  draw();
})();

/* ─────────────────────────────────────────────────────────
   SIM 4a · ORBITAL MECHANICS
   Leapfrog integration of inverse-square gravity. At 1.0× mass and
   1.0× speed the planet starts at exactly circular-orbit speed.
───────────────────────────────────────────────────────── */
(function () {
  const cv = document.getElementById('orbitCanvas');
  const massSlider = document.getElementById('massSlider');
  const velSlider = document.getElementById('velSlider');
  const massLabel = document.getElementById('massLabel');
  const velLabel = document.getElementById('velLabel');
  const resetBtn = document.getElementById('resetOrbit');

  const GM1 = 500;          // px³/frame² for a 1.0× star: r = 90 px orbit takes ~4 s
  const SUB = 8, DT = 1 / SUB;
  let planet, trail = [], stars = [];

  function placeStars(W, H) {
    stars = [];
    for (let i = 0; i < 50; i++) {
      stars.push({ x: hash(i * 2) * W, y: hash(i * 2 + 1) * H, r: 0.5 + hash(i + 99) * 0.8 });
    }
  }
  const view = atomCanvas(cv, 300, (c, W, H) => { placeStars(W, H); resetPlanet(); });
  const ctx = view.ctx;
  placeStars(view.width, view.height);

  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function r0() { return Math.min(90, view.height * 0.32); }

  function resetPlanet() {
    const cx = view.width / 2, cy = view.height / 2;
    const vel = Number(velSlider.value);
    const vCirc = Math.sqrt(GM1 / r0());   // circular speed around a 1.0× star
    planet = { x: cx + r0(), y: cy, vx: 0, vy: -vel * vCirc };
    trail = [];
  }

  function accel(px, py, GM) {
    const dx = view.width / 2 - px, dy = view.height / 2 - py;
    const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
    const a = GM / d2;
    return { ax: dx / d * a, ay: dy / d * a, d };
  }

  function draw() {
    const W = view.width, H = view.height;
    const mass = Number(massSlider.value);
    const vel = Number(velSlider.value);
    const GM = GM1 * mass;
    massLabel.textContent = mass.toFixed(1) + '×';
    velLabel.textContent = vel.toFixed(2) + '×';
    const starR = 10 + mass * 4;

    let d = 0;
    for (let s = 0; s < SUB; s++) {
      let a = accel(planet.x, planet.y, GM);
      planet.vx += a.ax * DT / 2; planet.vy += a.ay * DT / 2;
      planet.x += planet.vx * DT; planet.y += planet.vy * DT;
      a = accel(planet.x, planet.y, GM);
      planet.vx += a.ax * DT / 2; planet.vy += a.ay * DT / 2;
      d = a.d;
    }
    trail.push({ x: planet.x, y: planet.y });
    if (trail.length > 400) trail.shift();

    // Bound or escaping? (specific orbital energy)
    const energy = (planet.vx * planet.vx + planet.vy * planet.vy) / 2 - GM / d;
    const crashed = d < starR;
    const gone = d > Math.max(W, H) * 1.2;

    ctx.fillStyle = '#030912'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    stars.forEach(s => { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); });

    const cx = W / 2, cy = H / 2;
    const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, starR);
    sg.addColorStop(0, '#fde68a'); sg.addColorStop(0.6, '#f59e0b'); sg.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.beginPath(); ctx.arc(cx, cy, starR, 0, Math.PI * 2);
    ctx.fillStyle = sg; ctx.fill();

    if (trail.length > 2) {
      ctx.beginPath(); ctx.moveTo(trail[0].x, trail[0].y);
      trail.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = 'rgba(167,139,250,0.45)'; ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const pg = ctx.createRadialGradient(planet.x - 2, planet.y - 2, 0, planet.x, planet.y, 8);
    pg.addColorStop(0, '#67e8f9'); pg.addColorStop(1, '#0891b2');
    ctx.beginPath(); ctx.arc(planet.x, planet.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = pg; ctx.fill();

    ctx.font = 'bold 12px Inter,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = energy >= 0 ? '#fb7185' : 'rgba(167,139,250,0.9)';
    ctx.fillText(energy >= 0 ? 'Escaping: too fast for gravity to hold it' : 'Bound orbit: gravity holds it', 12, 22);

    if (crashed || gone) resetPlanet();
    simRaf(draw, cv);
  }

  resetBtn.addEventListener('click', resetPlanet);
  massSlider.addEventListener('input', resetPlanet);
  velSlider.addEventListener('input', resetPlanet);
  resetPlanet();
  draw();
})();

/* ─────────────────────────────────────────────────────────
   SIM 4b · BOHR ATOM
───────────────────────────────────────────────────────── */
(function () {
  const cv = document.getElementById('bohrCanvas');
  const slider = document.getElementById('bohrSlider');
  const labelEl = document.getElementById('bohrLabel');
  const radEl = document.getElementById('bohrRadius');
  const enEl = document.getElementById('bohrEnergy');
  const view = atomCanvas(cv, 300);
  const ctx = view.ctx;

  let t = 0;

  function draw() {
    const n = Number(slider.value);
    const r = n * n;
    const energy = (-13.6 / (n * n)).toFixed(2);
    labelEl.textContent = n; radEl.textContent = r; enEl.textContent = energy + ' eV';

    const W = view.width, H = view.height;
    ctx.fillStyle = '#030912'; ctx.fillRect(0, 0, W, H);

    const cx = W / 2, cy = H / 2 + 8;
    const scale = Math.min(W, H) * 0.36 / (n * n);

    for (let s = 1; s <= n; s++) {
      const sr = s * s * scale;
      ctx.beginPath(); ctx.arc(cx, cy, sr, 0, Math.PI * 2);
      ctx.strokeStyle = s === n ? 'rgba(167,139,250,0.55)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = s === n ? 1.5 : 1;
      ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    }

    const pg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14);
    pg.addColorStop(0, '#fde68a'); pg.addColorStop(1, '#d97706');
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fillStyle = pg; ctx.fill();
    ctx.fillStyle = '#1c1917'; ctx.font = 'bold 10px Inter,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('p+', cx, cy);

    // Bohr: the electron's angular speed falls as 1/n³ (slowed down here to watch).
    const orbR = r * scale;
    t += 0.05 / Math.pow(n, 1.5);
    const ex = cx + Math.cos(t) * orbR, ey = cy + Math.sin(t) * orbR;
    const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, 12);
    eg.addColorStop(0, 'rgba(103,232,249,0.7)'); eg.addColorStop(1, 'transparent');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#67e8f9'; ctx.fill();

    ctx.fillStyle = 'rgba(196,181,253,0.95)'; ctx.font = 'bold 12px Inter,sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(`n = ${n}   r = ${r} a₀   E = ${energy} eV`, 12, 20);
    ctx.fillStyle = 'rgba(224,234,248,0.6)'; ctx.font = '11px Inter,sans-serif';
    ctx.fillText(n > 1 ? `Zoomed out ${r}× so ring ${n} fits` : 'Ring 1: the ground state', 12, H - 10);

    simRaf(draw, cv);
  }

  draw();
})();

/* ─────────────────────────────────────────────────────────
   SIM 5 · GAS MOLECULE STATISTICS
   Real elastic collisions between equal discs. Start every
   molecule at the SAME speed and collisions alone spread them
   into the 2-D Maxwell–Boltzmann curve drawn over the histogram.
───────────────────────────────────────────────────────── */
(function () {
  const cv = document.getElementById('gasCanvas');
  const tempSlider = document.getElementById('gasTempSlider');
  const countSlider = document.getElementById('gasCountSlider');
  const resetBtn = document.getElementById('gasReset');
  const gasTempEl = document.getElementById('gasTemp');
  const gasCountEl = document.getElementById('gasCount');
  const gasAvgEl = document.getElementById('gasAvgSpd');
  const gasHitsEl = document.getElementById('gasHits');
  const gasPressEl = document.getElementById('gasPressure');

  const R = 4, HIST_H = 70;
  const V300 = 1.6;          // rms speed (px/frame) at 300 K
  let molecules = [];
  let currentT = Number(tempSlider.value);
  let hitsAccum = 0, hitsPerSec = 0, windowStart = performance.now();

  const view = atomCanvas(cv, 340, () => { if (molecules.length) clampInside(); });
  const ctx = view.ctx;

  function boxH() { return view.height - HIST_H - 8; }
  function vrms(T) { return V300 * Math.sqrt(T / 300); }

  function spawn(speed) {
    const a = Math.random() * Math.PI * 2;
    return {
      x: rand(14, view.width - 14), y: rand(14, boxH() - 14),
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      hue: 180 + rand(-60, 80)
    };
  }

  function rebuild() {
    molecules = [];
    const N = Number(countSlider.value);
    for (let i = 0; i < N; i++) molecules.push(spawn(vrms(currentT)));
  }

  function clampInside() {
    molecules.forEach(m => {
      m.x = clamp(m.x, 12, view.width - 12);
      m.y = clamp(m.y, 12, boxH() - 12);
    });
  }

  tempSlider.addEventListener('input', () => {
    // Heating scales every speed by √(T_new / T_old): the shape is kept, the curve stretches.
    const T = Number(tempSlider.value);
    const k = Math.sqrt(T / currentT);
    molecules.forEach(m => { m.vx *= k; m.vy *= k; });
    currentT = T;
  });
  countSlider.addEventListener('input', () => {
    const N = Number(countSlider.value);
    while (molecules.length < N) {
      const sample = molecules[Math.floor(Math.random() * molecules.length)];
      const s = sample ? Math.hypot(sample.vx, sample.vy) : vrms(currentT);
      molecules.push(spawn(s));
    }
    molecules.length = N;
  });
  if (resetBtn) resetBtn.addEventListener('click', rebuild);

  function stepPhysics() {
    const W = view.width, BH = boxH();
    const N = molecules.length;
    for (let i = 0; i < N; i++) {
      const m = molecules[i];
      m.x += m.vx; m.y += m.vy;
      if (m.x < 8 + R) { m.x = 8 + R; m.vx = Math.abs(m.vx); hitsAccum++; }
      if (m.x > W - 8 - R) { m.x = W - 8 - R; m.vx = -Math.abs(m.vx); hitsAccum++; }
      if (m.y < 8 + R) { m.y = 8 + R; m.vy = Math.abs(m.vy); hitsAccum++; }
      if (m.y > BH - R) { m.y = BH - R; m.vy = -Math.abs(m.vy); hitsAccum++; }
    }
    // Equal-mass elastic collisions: swap the velocity components along the line of centres.
    const D = 2 * R, D2 = D * D;
    for (let i = 0; i < N; i++) {
      const a = molecules[i];
      for (let j = i + 1; j < N; j++) {
        const b = molecules[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= D2 || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          a.vx -= rel * nx; a.vy -= rel * ny;
          b.vx += rel * nx; b.vy += rel * ny;
        }
        const push = (D - d) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }

  function draw() {
    const T = Number(tempSlider.value);
    const N = molecules.length;
    gasTempEl.textContent = T + ' K';
    gasCountEl.textContent = N;

    stepPhysics();

    const W = view.width, H = view.height, BH = boxH();
    ctx.fillStyle = '#030912'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 8, W - 16, BH - 8);

    let totalSpd = 0, sumV2 = 0;
    const speeds = [];
    molecules.forEach(m => {
      const s = Math.hypot(m.vx, m.vy);
      totalSpd += s; sumV2 += s * s; speeds.push(s);
      ctx.beginPath(); ctx.arc(m.x, m.y, R, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${m.hue},80%,70%,0.9)`; ctx.fill();
    });

    const now = performance.now();
    if (now - windowStart >= 1000) {
      hitsPerSec = Math.round(hitsAccum * 1000 / (now - windowStart));
      hitsAccum = 0; windowStart = now;
    }

    // Histogram of speeds, with the 2-D Maxwell–Boltzmann curve for the same temperature.
    const vmax = vrms(1200) * 2.6;
    const bins = 24, x0 = 12, histW = W - 24, binW = histW / bins;
    const top = BH + 18, hh = HIST_H - 24;
    const counts = new Array(bins).fill(0);
    speeds.forEach(s => { counts[clamp(Math.floor(s / vmax * bins), 0, bins - 1)]++; });
    const sigma2 = (sumV2 / Math.max(N, 1)) / 2;
    const theory = v => N * (vmax / bins) * (v / sigma2) * Math.exp(-v * v / (2 * sigma2));
    const peak = Math.max(...counts, theory(Math.sqrt(sigma2)), 1);

    counts.forEach((c, i) => {
      const fillH = (c / peak) * hh;
      ctx.fillStyle = 'rgba(124,58,237,0.75)';
      ctx.fillRect(x0 + i * binW, top + hh - fillH, binW - 2, fillH);
    });
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const v = vmax * i / 120;
      const y = top + hh - theory(v) / peak * hh;
      if (i) ctx.lineTo(x0 + histW * i / 120, y); else ctx.moveTo(x0, y);
    }
    ctx.strokeStyle = 'rgba(246,195,91,0.95)'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.font = '11px Inter,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(224,234,248,0.75)';
    ctx.fillText('Bars: speeds right now   ·   Gold curve: Maxwell–Boltzmann prediction', x0, top - 5);
    ctx.textAlign = 'right';
    ctx.fillText('faster →', W - 12, top - 5);

    const avg = N ? totalSpd / N : 0;
    gasAvgEl.textContent = avg.toFixed(2) + ' u/s';
    gasHitsEl.textContent = hitsPerSec;
    // Pressure ∝ (wall hits per second) × (momentum per hit); shown relative to 60 molecules at 300 K.
    const ref = 60 * V300 * V300;
    gasPressEl.textContent = (N * sumV2 / Math.max(N, 1) / ref).toFixed(2) + '×';

    simRaf(draw, cv);
  }

  rebuild();
  draw();
})();

/* ─────────────────────────────────────────────────────────
   FEYNMAN STEPS INTERACTIVE
───────────────────────────────────────────────────────── */
(function () {
  const steps = document.querySelectorAll('.feynman-step-card');
  const detail = document.getElementById('feynmanDetail');
  const details = [
    `<strong>Step 1: Guess (Form a Hypothesis)</strong><br><br>
    Feynman called this a "guess" deliberately — to cut through the pretense that scientists arrive
    at ideas through pure logic. Every scientific theory begins with imagination. Einstein imagined
    riding a beam of light. Darwin imagined a common ancestor. Newton guessed that the force pulling
    an apple also holds the moon. The guess has to be specific enough that you can test it. A guess
    that can explain anything explains nothing.`,

    `<strong>Step 2: Compute the Consequences</strong><br><br>
    Once you have a hypothesis, you ask: if this were true, what would we observe? You use mathematics
    to follow the logic of your guess all the way to predictions. "If atoms repel when compressed and
    attract when stretched, then gases under pressure should behave like this, and liquids should have
    surface tension like that." The math is not the guess — it's what your guess implies.`,

    `<strong>Step 3: Compare with Experiment</strong><br><br>
    This is where imagination meets reality. You run an experiment or make an observation, and you
    check: does the world behave the way your guess predicted? Not approximately — precisely. This is
    why measurement matters. "Nature cannot be fooled," as Feynman said after the Challenger disaster.
    The experiment is the final judge, not the scientist, not the institution, not the textbook.`,

    `<strong>Step 4: If Wrong — Discard</strong><br><br>
    This is the most important step and the one most people find hardest. If your beautiful, elegant,
    logically perfect theory disagrees with experiment — it's wrong. Period. Not "probably wrong" or
    "wrong in edge cases." Wrong. Throw it out and guess again. Feynman considered this willingness
    to discard beloved theories the core virtue of science — and the hardest one to practice.`
  ];

  steps.forEach(card => {
    card.setAttribute('aria-pressed', 'false');
    card.addEventListener('click', () => {
      steps.forEach(c => { c.classList.remove('active'); c.setAttribute('aria-pressed', 'false'); });
      card.classList.add('active');
      card.setAttribute('aria-pressed', 'true');
      detail.innerHTML = details[Number(card.dataset.step)];
    });
  });
})();
