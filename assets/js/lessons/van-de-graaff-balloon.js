// Van de Graaff Balloon: the charged balloon, its force and swing.
// Loaded by lessons/physics/electricity-and-magnetism/van-de-graaff-balloon.html
(function () {
  const canvas = document.getElementById('vgb-canvas');
  const surface = SimKit.canvas2d(canvas, { box: canvas.parentElement, dpr: 2 });
  const ctx = surface.ctx;

  let balloonCharge = -1; // -1 negative, 0 neutral, 1 positive
  let domeQ = 5;          // μC (always positive)
  let balloonAngle = 0;   // current string angle (radians from vertical)
  let transferPulse = 0;
  let simTheme = SimKit.theme.colors();

  const MAX_ANGLE = 0.46;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  SimKit.theme.onChange(colors => { simTheme = colors; });

  function balloonQ() {
    return balloonCharge === 0 ? 0 : balloonCharge * 2;
  }

  function forceMagnitude() {
    if (balloonCharge === 0) return 0.18 * (domeQ / 5);
    return 9e9 * Math.abs(domeQ * 1e-6) * Math.abs(balloonQ() * 1e-6) / (0.3 * 0.3);
  }

  function calcTargetAngle() {
    const direction = balloonCharge > 0 ? 1 : -1;
    const norm = Math.min(forceMagnitude() / 1.65, 1);
    return direction * Math.max(balloonCharge === 0 ? 0.065 : 0.14, norm * MAX_ANGLE);
  }

  function isDarkColor(color) {
    let values;
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      values = hex.length === 3
        ? [...hex].map(v => parseInt(v + v, 16))
        : [hex.slice(0,2), hex.slice(2,4), hex.slice(4,6)].map(v => parseInt(v, 16));
    } else {
      values = (color.match(/[\d.]+/g) || [245,245,247]).slice(0,3).map(Number);
    }
    return (values[0] * 0.299 + values[1] * 0.587 + values[2] * 0.114) < 120;
  }

  function roundedRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawBadge(text, x, y, fill, ink) {
    ctx.font = '700 10px Inter, sans-serif';
    const width = ctx.measureText(text).width + 16;
    roundedRect(x - width / 2, y - 10, width, 20, 10);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    return width;
  }

  function drawArrow(x1, y1, x2, y2, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(angle - 0.5) * 11, y2 - Math.sin(angle - 0.5) * 11);
    ctx.lineTo(x2 - Math.cos(angle + 0.5) * 11, y2 - Math.sin(angle + 0.5) * 11);
    ctx.closePath();
    ctx.fill();
  }

  function drawBackground(W, H, dark) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, dark ? '#111827' : '#f8fbff');
    bg.addColorStop(1, dark ? '#0b1220' : '#edf3f8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = dark ? 'rgba(148,163,184,0.08)' : 'rgba(71,85,105,0.07)';
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 22; y < H; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  }

  function drawField(domeX, domeY, domeR, time, dark) {
    const reach = domeR + 72 + domeQ * 2.4;
    ctx.save();
    ctx.strokeStyle = dark ? 'rgba(251,146,60,0.27)' : 'rgba(234,88,12,0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 7]);
    ctx.lineDashOffset = reducedMotion ? 0 : -time * 16;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const start = domeR + 5;
      ctx.beginPath();
      ctx.moveTo(domeX + Math.cos(a) * start, domeY + Math.sin(a) * start);
      ctx.quadraticCurveTo(
        domeX + Math.cos(a + 0.08) * (reach * 0.74),
        domeY + Math.sin(a + 0.08) * (reach * 0.74),
        domeX + Math.cos(a) * reach,
        domeY + Math.sin(a) * reach
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGenerator(domeX, domeY, domeR, baseY, time, dark) {
    const columnTop = domeY + domeR - 8;
    const columnBottom = baseY - 20;

    const tube = ctx.createLinearGradient(domeX - 28, 0, domeX + 28, 0);
    tube.addColorStop(0, dark ? 'rgba(125,211,252,0.18)' : 'rgba(186,230,253,0.42)');
    tube.addColorStop(0.5, dark ? 'rgba(224,242,254,0.08)' : 'rgba(255,255,255,0.8)');
    tube.addColorStop(1, dark ? 'rgba(56,189,248,0.2)' : 'rgba(125,211,252,0.38)');
    roundedRect(domeX - 27, columnTop, 54, columnBottom - columnTop, 9);
    ctx.fillStyle = tube;
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(125,211,252,0.45)' : 'rgba(14,116,144,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = dark ? '#334155' : '#64748b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(domeX, columnTop + 5);
    ctx.lineTo(domeX, columnBottom - 4);
    ctx.stroke();

    [columnTop + 12, columnBottom - 10].forEach(y => {
      ctx.beginPath(); ctx.arc(domeX, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#64748b' : '#94a3b8'; ctx.fill();
      ctx.strokeStyle = dark ? '#cbd5e1' : '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
    });

    const beltTravel = reducedMotion ? 0.3 : (time * (0.38 + domeQ * 0.025)) % 1;
    ctx.font = '800 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) {
      const progress = (i / 6 + beltTravel) % 1;
      const y = columnBottom - 8 - progress * (columnBottom - columnTop - 20);
      ctx.beginPath(); ctx.arc(domeX - 7, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#fff7ed'; ctx.fill();
      ctx.fillStyle = '#ea580c'; ctx.fillText('+', domeX - 7, y + 0.5);
    }

    roundedRect(domeX - 52, baseY - 22, 104, 31, 7);
    const baseGradient = ctx.createLinearGradient(0, baseY - 22, 0, baseY + 9);
    baseGradient.addColorStop(0, dark ? '#475569' : '#64748b');
    baseGradient.addColorStop(1, dark ? '#1e293b' : '#334155');
    ctx.fillStyle = baseGradient; ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 7.5px Inter, sans-serif';
    ctx.fillText('CHARGE BELT', domeX, baseY - 6);

    ctx.save();
    ctx.shadowColor = dark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.2)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    const metal = ctx.createRadialGradient(domeX - domeR * 0.38, domeY - domeR * 0.42, domeR * 0.08, domeX, domeY, domeR);
    metal.addColorStop(0, '#ffffff');
    metal.addColorStop(0.24, '#dbe4ec');
    metal.addColorStop(0.58, '#94a3b8');
    metal.addColorStop(0.82, '#475569');
    metal.addColorStop(1, '#cbd5e1');
    ctx.beginPath(); ctx.arc(domeX, domeY, domeR, 0, Math.PI * 2);
    ctx.fillStyle = metal; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = dark ? '#e2e8f0' : '#64748b'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();

    ctx.font = '800 12px Inter, sans-serif';
    ctx.fillStyle = '#fff7ed';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI + (i / 9) * Math.PI * 2;
      const px = domeX + Math.cos(a) * domeR * 0.77;
      const py = domeY + Math.sin(a) * domeR * 0.77;
      ctx.textAlign = 'center';
      ctx.fillText('+', px, py);
    }
    drawBadge('+' + domeQ + ' μC DOME', domeX, domeY, 'rgba(15,23,42,0.78)', '#fff');
  }

  function drawBalloon(bx, by, angle, dark) {
    const color = balloonCharge > 0 ? '#ef4444' : (balloonCharge < 0 ? '#2563eb' : '#94a3b8');
    const light = balloonCharge > 0 ? '#fecaca' : (balloonCharge < 0 ? '#bfdbfe' : '#e2e8f0');

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-angle * 0.12);
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.5)' : 'rgba(15,23,42,0.18)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.bezierCurveTo(29, -36, 34, -5, 25, 19);
    ctx.bezierCurveTo(18, 38, 7, 43, 0, 46);
    ctx.bezierCurveTo(-7, 43, -18, 38, -25, 19);
    ctx.bezierCurveTo(-34, -5, -29, -36, 0, -38);
    const balloonGradient = ctx.createRadialGradient(-11, -17, 2, 0, 4, 44);
    balloonGradient.addColorStop(0, light);
    balloonGradient.addColorStop(0.25, color);
    balloonGradient.addColorStop(1, balloonCharge === 0 ? '#64748b' : (balloonCharge > 0 ? '#b91c1c' : '#1d4ed8'));
    ctx.fillStyle = balloonGradient; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, 45); ctx.lineTo(0, 54); ctx.lineTo(6, 45); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();

    ctx.font = '800 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (balloonCharge === 0) {
      ctx.fillStyle = '#dbeafe';
      [['−',-14,-15],['−',-13,3],['−',-10,20],['+',14,-15],['+',15,3],['+',11,20]].forEach(([s,x,y]) => ctx.fillText(s,x,y));
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      const symbol = balloonCharge > 0 ? '+' : '−';
      [[-12,-15],[11,-14],[-15,6],[12,8],[0,25]].forEach(([x,y]) => ctx.fillText(symbol,x,y));
    }
    ctx.restore();

    if (transferPulse > 0) {
      ctx.beginPath();
      ctx.arc(bx, by, 48 + (1 - transferPulse) * 18, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(249,115,22,${transferPulse * 0.65})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawDistance(domeX, domeR, bx, by, dark) {
    const x1 = domeX + domeR + 10;
    const x2 = bx - 37;
    if (x2 - x1 < 55) return;
    const y = Math.min(by + 67, surface.height - 18);
    ctx.strokeStyle = dark ? 'rgba(203,213,225,0.55)' : 'rgba(71,85,105,0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3,4]);
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    ctx.setLineDash([]);
    [x1,x2].forEach(x => { ctx.beginPath(); ctx.moveTo(x,y-5); ctx.lineTo(x,y+5); ctx.stroke(); });
    drawBadge('r = 0.30 m', (x1 + x2) / 2, y, dark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)', dark ? '#cbd5e1' : '#475569');
  }

  function updateReadouts() {
    const bq = balloonQ();
    const direction = balloonCharge > 0 ? 'repel' : 'attract';
    document.getElementById('vgb-r-dome').textContent = '+' + domeQ + ' μC';
    document.getElementById('vgb-r-ball').textContent = balloonCharge === 0 ? '0 · polarized' : (balloonCharge > 0 ? '+2 μC' : '−2 μC');
    document.getElementById('vgb-r-force').textContent = forceMagnitude().toFixed(2) + ' N · ' + direction;
    document.getElementById('vgb-r-force').style.color = direction === 'repel' ? '#ef4444' : '#16a34a';
    document.querySelectorAll('[id^="vgb-btn-"]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    document.getElementById(balloonCharge > 0 ? 'vgb-btn-pos' : balloonCharge < 0 ? 'vgb-btn-neg' : 'vgb-btn-neu').setAttribute('aria-pressed', 'true');
  }

  function draw(dt, timestamp) {
    const W = surface.width;
    const H = surface.height;
    if (!W || !H) return;
    const dark = isDarkColor(simTheme.bg);
    const time = timestamp / 1000;
    const stageW = Math.min(W, 820);
    const stageLeft = (W - stageW) / 2;
    const compact = stageW < 430;
    const domeX = stageLeft + stageW * 0.25;
    const domeY = compact ? 116 : 112;
    const domeR = compact ? 48 : 56;
    const baseY = H - 26;
    const anchorX = stageLeft + stageW * (compact ? 0.68 : 0.76);
    const anchorY = 38;
    const stringLen = compact ? 158 : 178;

    const targetAngle = calcTargetAngle();
    if (reducedMotion) balloonAngle = targetAngle;
    else balloonAngle += (targetAngle - balloonAngle) * Math.min(1, dt * 5.8);
    transferPulse = Math.max(0, transferPulse - dt * 1.25);

    const bx = anchorX + Math.sin(balloonAngle) * stringLen;
    const by = anchorY + Math.cos(balloonAngle) * stringLen;

    ctx.clearRect(0, 0, W, H);
    drawBackground(W, H, dark);
    drawField(domeX, domeY, domeR, time, dark);

    ctx.strokeStyle = dark ? '#94a3b8' : '#64748b';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(bx, by - 37);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(anchorX, anchorY, 4, 0, Math.PI * 2);
    ctx.fillStyle = dark ? '#cbd5e1' : '#475569'; ctx.fill();

    drawGenerator(domeX, domeY, domeR, baseY, time, dark);
    drawBalloon(bx, by, balloonAngle, dark);

    const direction = balloonCharge > 0 ? 1 : -1;
    const desiredArrowLength = 42 + Math.min(forceMagnitude() / 1.65, 1) * 40;
    const arrowColor = direction > 0 ? '#ef4444' : '#16a34a';
    const arrowStart = bx + direction * (compact ? 8 : 35);
    const availableArrowLength = direction > 0 ? W - 12 - arrowStart : arrowStart - 12;
    const arrowLength = Math.max(22, Math.min(desiredArrowLength, availableArrowLength));
    const arrowEnd = arrowStart + direction * arrowLength;
    drawArrow(arrowStart, by - 4, arrowEnd, by - 4, arrowColor);
    drawBadge(
      (direction > 0 ? 'REPULSION  ' : 'ATTRACTION  ') + forceMagnitude().toFixed(2) + ' N',
      Math.max(72, Math.min(W - 72, (arrowStart + arrowEnd) / 2)),
      by - 24,
      direction > 0 ? 'rgba(254,226,226,0.95)' : 'rgba(220,252,231,0.95)',
      direction > 0 ? '#b91c1c' : '#166534'
    );

    drawDistance(domeX, domeR, bx, by, dark);
    drawBadge(balloonCharge === 0 ? 'POLARIZED BALLOON' : (balloonCharge > 0 ? '+2 μC BALLOON' : '−2 μC BALLOON'), bx, by + 72, dark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.94)', dark ? '#e2e8f0' : '#334155');
  }

  document.getElementById('vgb-dome-slider').addEventListener('input', e => {
    domeQ = parseInt(e.target.value);
    document.getElementById('vgb-dome-val').textContent = domeQ + ' μC';
    updateReadouts();
  });

  window.vgbSetBalloon = function (charge) {
    balloonCharge = charge;
    updateReadouts();
  };

  window.vgbTouchDome = function () {
    balloonCharge = 1;
    transferPulse = 1;
    updateReadouts();
  };

  window.vgbReset = function () {
    balloonCharge = -1;
    domeQ = 5;
    document.getElementById('vgb-dome-slider').value = 5;
    document.getElementById('vgb-dome-val').textContent = '5 μC';
    balloonAngle = 0;
    transferPulse = 0;
    updateReadouts();
  };

  updateReadouts();
  SimKit.loop(draw, { el: SimKit.stage('#vgb-canvas') });

  // Practice
  window.vgbCheck = function (n, ans, tol) {
    const val  = parseFloat(document.getElementById('vgbans-' + n).value);
    const fb   = document.getElementById('vgbfb-' + n);
    const hint = document.getElementById('vgbhint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'vgb-feedback err'; return; }
    if (Math.abs(val - ans) <= tol) {
      fb.textContent = '✓ Correct!'; fb.className = 'vgb-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'vgb-feedback err';
      hint.style.display = 'block';
    }
  };
  window.vgbCheckText = function (n, ans) {
    const el   = document.getElementById('vgbans-' + n);
    const fb   = document.getElementById('vgbfb-' + n);
    const hint = document.getElementById('vgbhint-' + n);
    if (el.value === ans) {
      fb.textContent = '✓ Correct!'; fb.className = 'vgb-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'vgb-feedback err';
      hint.style.display = 'block';
    }
  };
})();
