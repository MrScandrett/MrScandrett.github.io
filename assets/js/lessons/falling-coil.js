// Falling Coil: a magnet falling through a tube, the current it makes and the braking force.
// Loaded by lessons/physics/electricity-and-magnetism/falling-coil.html
(function () {
  const canvas = document.getElementById('fc-canvas');
  const ctx = canvas.getContext('2d');
  const graphCanvas = document.getElementById('fc-graph-canvas');
  const graphCtx = graphCanvas.getContext('2d');

  const g = 9.81;
  const magnetMass = 0.0118;
  const tubeHeightPx = 210;
  const magnetHeightPx = 26;
  const startY = 20;
  const scalePxPerMeter = 240;

  let magnetY = startY;
  let magnetVel = 0;
  let running = false;
  let raf = null;
  let lastTime = null;
  let currentA = 0;
  let simTime = 0;
  let graphPoints = [];

  const materialMap = {
    none: { label: "None", conductivity: 0.00, muFactor: 1.0, color: "rgba(220,220,225,0.18)", stroke: "rgba(160,160,170,0.8)" },
    copper: { label: "Copper", conductivity: 1.00, muFactor: 1.0, color: "rgba(255,128,0,0.34)", stroke: "rgba(194,106,33,0.95)" },
    aluminum: { label: "Aluminum", conductivity: 0.62, muFactor: 1.0, color: "rgba(180,180,185,0.34)", stroke: "rgba(130,130,140,0.95)" },
    plastic: { label: "Plastic", conductivity: 0.02, muFactor: 1.0, color: "rgba(120,120,130,0.22)", stroke: "rgba(120,120,130,0.85)" },
    iron: { label: "Iron", conductivity: 0.35, muFactor: 2.0, color: "rgba(40,40,46,0.4)", stroke: "rgba(15,15,18,0.95)" }
  };

  function getMagnetStrength() {
    return parseInt(document.getElementById('fc-b-slider').value, 10) / 10;
  }

  function getLoopCount() {
    return parseInt(document.getElementById('fc-n-slider').value, 10);
  }

  function getMaterial() {
    return materialMap[document.getElementById('fc-material').value] || materialMap.copper;
  }

  function tubeRegion() {
    return { top: 54, bottom: 54 + tubeHeightPx };
  }

  function fieldProfile(centerY) {
    const region = tubeRegion();
    const normalized = (centerY - region.top) / (region.bottom - region.top);
    const shaped = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, normalized))));
    return shaped;
  }

  function computeCurrent() {
    const material = getMaterial();
    const centerY = magnetY + magnetHeightPx / 2;
    const inTube = centerY >= tubeRegion().top && centerY <= tubeRegion().bottom;
    if (!inTube || material.conductivity <= 0) return 0;
    const loops = getLoopCount();
    const strength = getMagnetStrength();
    const profile = fieldProfile(centerY);
    return magnetVel * loops * strength * material.conductivity * material.muFactor * profile * 0.055;
  }

  function computeBrakeForce() {
    const material = getMaterial();
    const loops = getLoopCount();
    const strength = getMagnetStrength();
    return Math.abs(currentA) * strength * loops * material.muFactor * 0.0018;
  }

  function resizeGraphCanvas() {
    const W = graphCanvas.offsetWidth || 320;
    graphCanvas.width = W;
    graphCanvas.height = 320;
  }

  function pushGraphPoint() {
    graphPoints.push({
      t: simTime,
      velocity: magnetVel,
      current: currentA
    });

    const cutoff = Math.max(6, simTime - 8);
    while (graphPoints.length > 2 && graphPoints[1].t < cutoff) {
      graphPoints.shift();
    }
  }

  function drawGraph() {
    resizeGraphCanvas();

    const W = graphCanvas.width;
    const H = graphCanvas.height;
    const pad = { left: 46, right: 14, top: 20, bottom: 34 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const maxTime = Math.max(6, simTime, graphPoints.length ? graphPoints[graphPoints.length - 1].t : 0);
    const maxVel = Math.max(1, ...graphPoints.map((point) => Math.abs(point.velocity)), Math.abs(magnetVel));
    const maxCur = Math.max(0.4, ...graphPoints.map((point) => Math.abs(point.current)), Math.abs(currentA));

    graphCtx.clearRect(0, 0, W, H);
    graphCtx.fillStyle = '#f7f8fa';
    graphCtx.fillRect(0, 0, W, H);

    graphCtx.strokeStyle = 'rgba(88,86,214,0.12)';
    graphCtx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const y = pad.top + (plotH / 4) * i;
      graphCtx.beginPath();
      graphCtx.moveTo(pad.left, y);
      graphCtx.lineTo(W - pad.right, y);
      graphCtx.stroke();
    }

    graphCtx.strokeStyle = 'rgba(31,41,55,0.22)';
    graphCtx.lineWidth = 1.4;
    graphCtx.beginPath();
    graphCtx.moveTo(pad.left, pad.top);
    graphCtx.lineTo(pad.left, H - pad.bottom);
    graphCtx.lineTo(W - pad.right, H - pad.bottom);
    graphCtx.stroke();

    graphCtx.font = '11px Inter,sans-serif';
    graphCtx.fillStyle = '#64748b';
    graphCtx.textAlign = 'center';
    graphCtx.fillText('Time (s)', pad.left + plotW / 2, H - 10);

    graphCtx.save();
    graphCtx.translate(14, pad.top + plotH / 2);
    graphCtx.rotate(-Math.PI / 2);
    graphCtx.fillText('Velocity / Current', 0, 0);
    graphCtx.restore();

    graphCtx.textAlign = 'right';
    graphCtx.fillText(maxVel.toFixed(1) + ' v', pad.left - 8, pad.top + 10);
    graphCtx.fillText('0', pad.left - 8, H - pad.bottom + 4);

    graphCtx.textAlign = 'left';
    graphCtx.fillStyle = '#ff9500';
    graphCtx.fillText(maxCur.toFixed(1) + ' A', W - pad.right - 32, pad.top + 10);

    graphCtx.fillStyle = '#64748b';
    graphCtx.textAlign = 'center';
    for (let i = 0; i <= 3; i += 1) {
      const t = (maxTime / 3) * i;
      const x = pad.left + (plotW / 3) * i;
      graphCtx.fillText(t.toFixed(1), x, H - pad.bottom + 18);
    }

    const xForTime = (t) => pad.left + (t / maxTime) * plotW;
    const yForVelocity = (v) => H - pad.bottom - (Math.max(0, v) / maxVel) * plotH;
    const yForCurrent = (i) => H - pad.bottom - (Math.abs(i) / maxCur) * plotH;

    if (graphPoints.length > 1) {
      graphCtx.lineWidth = 2.4;

      graphCtx.strokeStyle = '#5856d6';
      graphCtx.beginPath();
      graphPoints.forEach((point, index) => {
        const x = xForTime(point.t);
        const y = yForVelocity(point.velocity);
        if (index === 0) graphCtx.moveTo(x, y);
        else graphCtx.lineTo(x, y);
      });
      graphCtx.stroke();

      graphCtx.strokeStyle = '#ff9500';
      graphCtx.beginPath();
      graphPoints.forEach((point, index) => {
        const x = xForTime(point.t);
        const y = yForCurrent(point.current);
        if (index === 0) graphCtx.moveTo(x, y);
        else graphCtx.lineTo(x, y);
      });
      graphCtx.stroke();
    }

    graphCtx.fillStyle = '#5856d6';
    graphCtx.fillRect(pad.left + 4, pad.top + 4, 10, 3);
    graphCtx.fillStyle = '#1d1d1f';
    graphCtx.textAlign = 'left';
    graphCtx.fillText('Velocity', pad.left + 20, pad.top + 10);

    graphCtx.fillStyle = '#ff9500';
    graphCtx.fillRect(pad.left + 92, pad.top + 4, 10, 3);
    graphCtx.fillStyle = '#1d1d1f';
    graphCtx.fillText('Current', pad.left + 108, pad.top + 10);
  }

  function drawArrowV(x, y, len, color, label) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
    const dir = len < 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y + len);
    ctx.lineTo(x - 6, y + len - dir * 10);
    ctx.lineTo(x + 6, y + len - dir * 10);
    ctx.closePath();
    ctx.fill();
    ctx.font = '11px Inter,sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + len + (dir < 0 ? 2 : 4));
  }

  function drawTube(x, y, w, h, material) {
    if (material.label === "None") return;
    ctx.fillStyle = material.color;
    ctx.strokeStyle = material.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();

    const loops = getLoopCount();
    ctx.strokeStyle = 'rgba(88,86,214,0.18)';
    ctx.lineWidth = 1;
    for (let i = 1; i < loops; i += 1) {
      const yy = y + (h / loops) * i;
      ctx.beginPath();
      ctx.moveTo(x + 8, yy);
      ctx.lineTo(x + w - 8, yy);
      ctx.stroke();
    }
  }

  function drawMagnet(x, y, w, h) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#ff3b30');
    grad.addColorStop(0.5, '#c0392b');
    grad.addColorStop(1, '#007aff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    ctx.font = 'bold 12px Inter,sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', x + w * 0.2, y + h / 2);
    ctx.fillText('S', x + w * 0.8, y + h / 2);
    ctx.textBaseline = 'alphabetic';
  }

  function drawScene(brakeForce) {
    const W = canvas.offsetWidth || 500;
    const H = 320;
    canvas.width = W;
    canvas.height = H;

    const tube = tubeRegion();
    const tubeW = Math.min(110, W * 0.24);
    const tubeX = (W - tubeW) / 2;
    const magnetW = tubeW * 0.82;
    const magnetX = (W - magnetW) / 2;
    const material = getMaterial();

    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#f7f4ee';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(88,86,214,0.08)';
    ctx.fillRect(tubeX - 28, tube.top, tubeW + 56, tube.bottom - tube.top);

    drawTube(tubeX, tube.top, tubeW, tube.bottom - tube.top, material);
    drawMagnet(magnetX, magnetY, magnetW, magnetHeightPx);

    ctx.font = '600 12px Inter,sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5856d6';
    ctx.fillText('v = ' + magnetVel.toFixed(2) + ' m/s', 12, 22);
    ctx.fillText('I = ' + currentA.toFixed(2) + ' A', 12, 40);
    ctx.fillText('Tube: ' + material.label, 12, 58);

    if (Math.abs(currentA) > 0.01) {
      drawArrowV(W * 0.83, magnetY + magnetHeightPx / 2, -Math.min(44, brakeForce * 2500), '#ff9500', 'Brake');
    }
    drawArrowV(W * 0.14, magnetY + magnetHeightPx / 2, 28, '#5856d6', 'Gravity');

    document.getElementById('fc-vel').textContent = magnetVel.toFixed(2) + ' m/s';
    document.getElementById('fc-cur').textContent = currentA.toFixed(2) + ' A';
    drawGraph();
  }

  function step(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min((ts - lastTime) / 1000, 0.03);
    lastTime = ts;
    simTime += dt;

    currentA = computeCurrent();
    const brakeForce = computeBrakeForce();
    const accel = g - (brakeForce / magnetMass) * (magnetVel >= 0 ? 1 : -1);

    magnetVel += accel * dt;
    magnetY += magnetVel * dt * scalePxPerMeter;
    pushGraphPoint();

    if (magnetY > canvas.height + 30) {
      running = false;
      document.getElementById('fc-drop-btn').disabled = false;
    }

    drawScene(brakeForce);
    if (running) raf = SimKit.frame(SimKit.stage('#fc-graph-canvas', '#fc-canvas'), step);
  }

  window.fcDrop = function () {
    fcReset();
    running = true;
    lastTime = null;
    document.getElementById('fc-drop-btn').disabled = true;
    raf = SimKit.frame(SimKit.stage('#fc-graph-canvas', '#fc-canvas'), step);
  };

  window.fcReset = function () {
    running = false;
    if (raf) SimKit.frame.cancel(SimKit.stage('#fc-graph-canvas', '#fc-canvas'), raf);
    magnetY = startY;
    magnetVel = 0;
    currentA = 0;
    simTime = 0;
    graphPoints = [{ t: 0, velocity: 0, current: 0 }];
    lastTime = null;
    document.getElementById('fc-drop-btn').disabled = false;
    drawScene(0);
  };

  document.getElementById('fc-b-slider').addEventListener('input', function (e) {
    document.getElementById('fc-b-val').textContent = (parseInt(e.target.value, 10) / 10).toFixed(1) + ' A·m²';
    if (!running) drawScene(0);
  });

  document.getElementById('fc-n-slider').addEventListener('input', function (e) {
    document.getElementById('fc-n-val').textContent = e.target.value;
    if (!running) drawScene(0);
  });

  document.getElementById('fc-material').addEventListener('input', function (e) {
    document.getElementById('fc-r-val').textContent = materialMap[e.target.value].label;
    if (!running) drawScene(0);
  });

  window.addEventListener('resize', function () {
    if (!running) fcReset();
  });

  fcReset();

  window.fcCheck = function (n, ans, tol) {
    const val = parseFloat(document.getElementById('fcans-' + n).value);
    const fb = document.getElementById('fcfb-' + n);
    const hint = document.getElementById('fchint-' + n);
    if (isNaN(val)) {
      fb.textContent = 'Enter a number.';
      fb.className = 'fc-feedback err';
      return;
    }
    if (Math.abs(val - ans) <= tol) {
      fb.textContent = '✓ Correct!';
      fb.className = 'fc-feedback ok';
    } else {
      fb.textContent = '✗ Try again.';
      fb.className = 'fc-feedback err';
      hint.style.display = 'block';
    }
  };

  window.fcCheckText = function (n, ans) {
    const el = document.getElementById('fcans-' + n);
    const fb = document.getElementById('fcfb-' + n);
    const hint = document.getElementById('fchint-' + n);
    if (el.value === ans) {
      fb.textContent = '✓ Correct!';
      fb.className = 'fc-feedback ok';
    } else {
      fb.textContent = '✗ Try again.';
      fb.className = 'fc-feedback err';
      hint.style.display = 'block';
    }
  };
})();
