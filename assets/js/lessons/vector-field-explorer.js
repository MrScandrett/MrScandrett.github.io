/* Vectors lesson, Sim 4: Vector Field Explorer. Uses arrow()/toRad() from the page's inline script. */
/* ── SIM 4: Vector Field Explorer ───────────────── */
(function () {
  const cv = document.getElementById('fieldCanvas');
  const ctx = cv.getContext('2d');
  const TYPES = ['Gravity / Electric (1/r²)', 'Magnetic Dipole', 'Uniform Field'];
  const LAWS  = ['F ∝ 1/r²  (inverse-square)', 'B ∝ (3(m̂·r̂)r̂ − m̂)/r³', 'F = constant'];

  let sourceX = 0.5, sourceY = 0.5;
  let fieldType = 0, strength = 1.0;
  let mouseX = -1, mouseY = -1;
  let rafId = null;

  function resize() {
    cv.width = cv.parentElement.clientWidth;
    cv.height = 360;
    sourceX = cv.width * 0.5;
    sourceY = cv.height * 0.5;
    schedDraw();
  }

  function fieldVec(px, py) {
    const dx = px - sourceX, dy = py - sourceY;
    const r2 = dx * dx + dy * dy;
    const r = Math.sqrt(r2) || 0.001;

    if (fieldType === 0) {
      // Radial inverse-square (attractive gravity / negative point charge)
      const mag = strength * 2200 / Math.max(r2, 64);
      return { x: -dx / r * mag, y: -dy / r * mag };
    }
    if (fieldType === 1) {
      // Magnetic dipole (north pole pointing up on screen, i.e. -y in canvas coords)
      const rSafe2 = Math.max(r2, 144);
      const rSafe = Math.sqrt(rSafe2);
      const cosT = -dy / rSafe;
      const sinT = dx / rSafe;
      const bx = strength * 18000 * (3 * cosT * sinT) / (rSafe2 * rSafe);
      // In math (+y up), B_y = (3 cos^2(theta) - 1)/r^3; negate for canvas (+y down)
      const by = -strength * 18000 * (3 * cosT * cosT - 1) / (rSafe2 * rSafe);
      return { x: bx, y: by };
    }
    // Uniform field rightward
    return { x: strength * 40, y: 0 };
  }

  function schedDraw() {
    if (rafId) SimKit.frame.cancel('#fieldCanvas', rafId);
    rafId = SimKit.frame('#fieldCanvas', draw);
  }

  function draw() {
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);

    const SPACING = 44;
    const cols = Math.floor(W / SPACING) + 1;
    const rows = Math.floor(H / SPACING) + 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = c * SPACING + SPACING * 0.5;
        const py = r * SPACING + SPACING * 0.5;
        if (fieldType !== 2 && Math.hypot(px - sourceX, py - sourceY) < 16) continue;
        const fv = fieldVec(px, py);
        const mag = Math.sqrt(fv.x * fv.x + fv.y * fv.y);
        if (!isFinite(mag) || mag < 0.01) continue;

        const maxLen = SPACING * 0.42;
        const len = Math.min(maxLen, Math.log1p(mag) * 5.5);
        const ux = fv.x / mag, uy = fv.y / mag;
        const intensity = Math.min(1, len / maxLen);

        const r1 = Math.round(34 + intensity * 188);
        const g1 = Math.round(211 + intensity * 24);
        const b1 = Math.round(238 - intensity * 50);
        const alpha = 0.28 + intensity * 0.58;

        ctx.strokeStyle = `rgba(${r1},${g1},${b1},${alpha})`;
        ctx.lineWidth = 1 + intensity * 1.5;
        ctx.beginPath();
        ctx.moveTo(px - ux * len * 0.4, py - uy * len * 0.4);
        ctx.lineTo(px + ux * len * 0.6, py + uy * len * 0.6);
        ctx.stroke();

        // Arrowhead
        const ex = px + ux * len * 0.6, ey = py + uy * len * 0.6;
        const hs = 4 + intensity * 4;
        const angle = Math.atan2(uy, ux);
        ctx.fillStyle = `rgba(${r1},${g1},${b1},${alpha})`;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - hs * Math.cos(angle - 0.42), ey - hs * Math.sin(angle - 0.42));
        ctx.lineTo(ex - hs * Math.cos(angle + 0.42), ey - hs * Math.sin(angle + 0.42));
        ctx.closePath(); ctx.fill();
      }
    }

    // Source glow (only for point/dipole sources, not uniform field)
    if (fieldType !== 2) {
      const grad = ctx.createRadialGradient(sourceX, sourceY, 2, sourceX, sourceY, 32);
      grad.addColorStop(0, 'rgba(34,211,238,0.8)');
      grad.addColorStop(1, 'rgba(34,211,238,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(sourceX, sourceY, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(sourceX, sourceY, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = 'bold 10px Inter,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(fieldType === 1 ? 'DIPOLE (N↑ S↓)' : 'SOURCE', sourceX, sourceY + 20);
      ctx.textAlign = 'left';
    }

    // Cursor readout (standard math angle: 0° = +x right, 90° = +y up)
    if (mouseX >= 0) {
      const fv = fieldVec(mouseX, mouseY);
      const mag = Math.sqrt(fv.x * fv.x + fv.y * fv.y);
      const dirDeg = ((toDeg(Math.atan2(-fv.y, fv.x)) + 360) % 360).toFixed(1);
      document.getElementById('fCursorMag').textContent = isFinite(mag) ? mag.toFixed(1) : '∞';
      document.getElementById('fCursorDir').textContent = isFinite(mag) && mag > 1e-4 ? dirDeg + '°' : '—';
    }
  }

  function onMove(cx, cy) {
    sourceX = cx; sourceY = cy;
    schedDraw();
  }

  cv.addEventListener('mousemove', e => {
    const r = cv.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (cv.width / r.width);
    mouseY = (e.clientY - r.top) * (cv.height / r.height);
    if (e.buttons & 1) onMove(mouseX, mouseY);
    schedDraw();
  });
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect();
    onMove((e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height));
  });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect(); const t = e.touches[0];
    onMove((t.clientX - r.left) * (cv.width / r.width), (t.clientY - r.top) * (cv.height / r.height));
  }, { passive: false });

  document.getElementById('ftSl').oninput = function() {
    fieldType = +this.value;
    document.getElementById('ftLabel').textContent = TYPES[fieldType];
    document.getElementById('fLaw').textContent = LAWS[fieldType];
    schedDraw();
  };
  document.getElementById('fsSl').oninput = function() {
    strength = +this.value;
    document.getElementById('fsLabel').textContent = strength.toFixed(1) + '×';
    schedDraw();
  };

  resize();
  window.addEventListener('resize', resize);
  draw();
})();
