// Vectors: adding vectors, the dot product and the cross product.
// Loaded by lessons/physics/mechanics/vectors.html
/* ── SHARED UTILS ─────────────────────────────────── */
function toRad(d) { return d * Math.PI / 180; }
function toDeg(r) { return r * 180 / Math.PI; }
function arrow(ctx, x1, y1, x2, y2, color, lw) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1e-3) return;
  ctx.strokeStyle = color; ctx.lineWidth = lw || 2.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = Math.min(10, len * 0.45);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - 0.4), y2 - head * Math.sin(angle - 0.4));
  ctx.lineTo(x2 - head * Math.cos(angle + 0.4), y2 - head * Math.sin(angle + 0.4));
  ctx.closePath(); ctx.fill();
}

function drawAngleArc(ctx, x, y, radius, deg1, deg2, strokeColor, textColor, thetaDeg) {
  const diff = ((deg2 - deg1 + 540) % 360) - 180;
  const startCanvas = -toRad(deg1);
  const endCanvas = -toRad(deg1 + diff);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, startCanvas, endCanvas, diff > 0);
  ctx.stroke();
  const midCanvas = -toRad(deg1 + diff * 0.5);
  const lx = x + (radius + 14) * Math.cos(midCanvas);
  const ly = y + (radius + 14) * Math.sin(midCanvas);
  ctx.fillStyle = textColor;
  ctx.font = '11px Inter,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(thetaDeg.toFixed(0) + '°', lx, ly);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/* ── SIM 1: Vector Addition ──────────────────────── */
(function () {
  const cv = document.getElementById('vecCanvas');
  const ctx = cv.getContext('2d');
  const ids = ['amag','aang','bmag','bang'];
  const lbls = ['amagLabel','aangLabel','bmagLabel','bangLabel'];
  const units = [' m','°',' m','°'];

  function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 320; }
  resize(); window.addEventListener('resize', resize);

  function getVals() {
    return {
      am: +document.getElementById('amagSl').value, aa: +document.getElementById('aangSl').value,
      bm: +document.getElementById('bmagSl').value, ba: +document.getElementById('bangSl').value
    };
  }

  function update() {
    ids.forEach((id, i) => {
      const v = document.getElementById(id + 'Sl').value;
      document.getElementById(lbls[i]).textContent = v + units[i];
    });
    draw();
  }
  const preset = document.getElementById('walkPreset');
  const routes = { corner: [3, 0, 4, 90], return: [4, 0, 4, 180], straight: [3, 0, 4, 0] };
  preset.onchange = () => {
    if (routes[preset.value]) ids.forEach((id, i) => {
      document.getElementById(id + 'Sl').value = routes[preset.value][i];
    });
    update();
  };
  ids.forEach(id => {
    document.getElementById(id + 'Sl').oninput = () => { preset.value = 'custom'; update(); };
  });
  window.addEventListener('resize', update);

  function draw() {
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const { am, aa, bm, ba } = getVals();
    const cx = W / 2, cy = H / 2;

    const ax = am * Math.cos(toRad(aa)), ay = -am * Math.sin(toRad(aa));
    const bx = bm * Math.cos(toRad(ba)), by = -bm * Math.sin(toRad(ba));
    const rx = ax + bx, ry = ay + by;

    const sc = Math.min((W / 2 - 24) / Math.max(6, Math.abs(ax), Math.abs(bx), Math.abs(rx)),
      (H / 2 - 24) / Math.max(6, Math.abs(ay), Math.abs(by), Math.abs(ry)));
    const sax = ax * sc, say = ay * sc;
    const sbx = bx * sc, sby = by * sc;
    const srx = rx * sc, sry = ry * sc;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();

    // Ghost parallelogram (origin -> B and B -> R)
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + sbx, cy + sby); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + sbx, cy + sby); ctx.lineTo(cx + srx, cy + sry); ctx.stroke();
    ctx.setLineDash([]);

    // Tip-to-tail
    arrow(ctx, cx, cy, cx + sax, cy + say, '#60a5fa', 3);
    ctx.fillStyle = '#bfdbfe'; ctx.font = 'bold 12px Inter,sans-serif';
    ctx.fillText('A', cx + sax * 0.5 + 6, cy + say * 0.5 - 4);

    arrow(ctx, cx + sax, cy + say, cx + srx, cy + sry, '#ec4899', 3);
    ctx.fillStyle = '#fbcfe8'; ctx.fillText('B', cx + sax + sbx * 0.5 + 6, cy + say + sby * 0.5 - 4);

    // Resultant
    const mag = Math.sqrt(rx * rx + ry * ry);
    if (mag > 1e-4) {
      arrow(ctx, cx, cy, cx + srx, cy + sry, '#a3e635', 3.5);
      ctx.fillStyle = '#d9f99d'; ctx.fillText('R', cx + srx * 0.5 - 10, cy + sry * 0.5 - 8);
    }

    const fmt = n => Number(n.toFixed(1)).toString();
    document.getElementById('walkMath').textContent =
      'Components (east, north) in metres: (' + fmt(ax) + ', ' + fmt(-ay) + ') + (' +
      fmt(bx) + ', ' + fmt(-by) + ') ≈ (' + fmt(rx) + ', ' + fmt(-ry) +
      '). Distance walked: ' + fmt(am + bm) + ' m.';
    const ang = ((toDeg(Math.atan2(-ry, rx)) + 360) % 360);
    document.getElementById('rmagVal').textContent = fmt(mag) + ' m';
    document.getElementById('rangVal').textContent = mag < 1e-4 ? 'Undefined' : ang.toFixed(1) + '°';
    document.getElementById('rxVal').textContent = fmt(rx) + ' m';
    document.getElementById('ryVal').textContent = fmt(-ry) + ' m';
  }
  update();
})();

/* ── SIM 2: Dot Product ──────────────────────────── */
(function () {
  const cv = document.getElementById('dotCanvas');
  const ctx = cv.getContext('2d');

  function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 280; }
  resize(); window.addEventListener('resize', resize);

  function getVals() {
    return {
      am: +document.getElementById('dotASl').value, aa: +document.getElementById('dotAAngSl').value,
      bm: +document.getElementById('dotBSl').value, ba: +document.getElementById('dotBAngSl').value
    };
  }

  function update() {
    const { am, aa, bm, ba } = getVals();
    document.getElementById('dotALabel').textContent = am;
    document.getElementById('dotAAngLabel').textContent = aa + '°';
    document.getElementById('dotBLabel').textContent = bm;
    document.getElementById('dotBAngLabel').textContent = ba + '°';

    const theta = ((aa - ba + 360) % 360);
    const thetaDisplay = theta > 180 ? 360 - theta : theta;
    const dot = am * bm * Math.cos(toRad(thetaDisplay));
    const proj = am * Math.cos(toRad(thetaDisplay));
    document.getElementById('dotThetaVal').textContent = thetaDisplay.toFixed(1) + '°';
    document.getElementById('dotProdVal').textContent = dot.toFixed(1);
    document.getElementById('projVal').textContent = proj.toFixed(1);
    draw(am, aa, bm, ba, thetaDisplay, proj);
  }

  ['dotASl','dotAAngSl','dotBSl','dotBAngSl'].forEach(id => {
    document.getElementById(id).oninput = update;
  });
  window.addEventListener('resize', update);

  function draw(am, aa, bm, ba, theta, proj) {
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;

    const ax = am * Math.cos(toRad(aa)), ay = -am * Math.sin(toRad(aa));
    const bx = bm * Math.cos(toRad(ba)), by = -bm * Math.sin(toRad(ba));

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // B vector
    arrow(ctx, cx, cy, cx + bx, cy + by, '#ec4899', 3);
    ctx.fillStyle = '#fbcfe8'; ctx.font = 'bold 12px Inter,sans-serif';
    ctx.fillText('B', cx + bx + 6, cy + by - 4);

    // Projection of A onto B direction
    const bUnit = { x: Math.cos(toRad(ba)), y: -Math.sin(toRad(ba)) };
    const pLen = proj;
    const px = cx + bUnit.x * pLen, py = cy + bUnit.y * pLen;

    // Dashed projection line
    ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(163,230,53,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + ax, cy + ay); ctx.lineTo(px, py); ctx.stroke();
    ctx.setLineDash([]);

    // Projection point arc
    ctx.strokeStyle = 'rgba(163,230,53,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.stroke();

    // A vector
    arrow(ctx, cx, cy, cx + ax, cy + ay, '#60a5fa', 3);
    ctx.fillStyle = '#bfdbfe'; ctx.font = 'bold 12px Inter,sans-serif';
    ctx.fillText('A', cx + ax + 6, cy + ay - 4);

    // Minor angle arc between B and A
    drawAngleArc(ctx, cx, cy, 32, ba, aa, 'rgba(245,158,11,0.55)', 'rgba(245,158,11,0.85)', theta);

    // Projection label
    ctx.fillStyle = 'rgba(163,230,53,0.8)'; ctx.font = '10px Inter,sans-serif';
    ctx.fillText('proj: ' + pLen.toFixed(1), (cx + px) / 2 - 12, (cy + py) / 2 + 14);
  }
  update();
})();

/* ── SIM 3: Cross Product / Torque Visualizer ──── */
(function () {
  const cv = document.getElementById('crossCanvas');
  const ctx = cv.getContext('2d');

  function resize() { cv.width = cv.parentElement.clientWidth; cv.height = 300; }
  resize(); window.addEventListener('resize', resize);

  function getVals() {
    return {
      rm: +document.getElementById('crSl').value, ra: +document.getElementById('crAngSl').value,
      fm: +document.getElementById('cfSl').value, fa: +document.getElementById('cfAngSl').value
    };
  }

  function update() {
    const { rm, ra, fm, fa } = getVals();
    document.getElementById('crLabel').textContent = rm + ' m';
    document.getElementById('crAngLabel').textContent = ra + '°';
    document.getElementById('cfLabel').textContent = fm + ' N';
    document.getElementById('cfAngLabel').textContent = fa + '°';

    let theta = ((fa - ra) + 360) % 360;
    const thetaDisplay = theta > 180 ? 360 - theta : theta;
    const sinVal = Math.sin(toRad(thetaDisplay));
    const torque = rm * fm * sinVal;
    const ccw = ((fa - ra + 360) % 360) < 180;

    document.getElementById('crossThetaVal').textContent = thetaDisplay.toFixed(1) + '°';
    document.getElementById('torqueVal').textContent = torque.toFixed(1) + ' N·m';
    document.getElementById('rotDir').textContent = Math.abs(sinVal) < 0.01 ? 'No rotation' : (ccw ? 'Counter-clockwise ↺' : 'Clockwise ↻');
    document.getElementById('sinEffVal').textContent = (sinVal * 100).toFixed(1) + '%';
    draw(rm, ra, fm, fa, thetaDisplay, torque, ccw, sinVal);
  }

  ['crSl','crAngSl','cfSl','cfAngSl'].forEach(id => {
    document.getElementById(id).oninput = update;
  });
  window.addEventListener('resize', update);

  function draw(rm, ra, fm, fa, theta, torque, ccw, sinVal) {
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.38, cy = H / 2;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const rx = rm * Math.cos(toRad(ra)), ry = -rm * Math.sin(toRad(ra));
    const fx = fm * Math.cos(toRad(fa)), fy = -fm * Math.sin(toRad(fa));

    // Torque ring (out-of-plane indicator)
    const ringSize = Math.min(H * 0.22, 66) + Math.abs(torque) * 0.004;
    const ringX = W * 0.78, ringY = H / 2;
    const ar = Math.max(24, Math.min(ringSize, H * 0.36));
    ctx.beginPath(); ctx.arc(ringX, ringY, ar, 0, Math.PI * 2);
    const alpha = Math.min(0.85, Math.abs(sinVal) * 0.9 + 0.08);
    ctx.strokeStyle = `rgba(167,139,250,${alpha})`; ctx.lineWidth = 3.5; ctx.stroke();
    // Tangential arrow at top of ring showing CCW (leftward at top) vs CW (rightward at top)
    if (Math.abs(sinVal) >= 0.01) {
      const topY = ringY - ar;
      if (ccw) {
        arrow(ctx, ringX + 9, topY, ringX - 9, topY, `rgba(167,139,250,${alpha})`, 2.5);
      } else {
        arrow(ctx, ringX - 9, topY, ringX + 9, topY, `rgba(167,139,250,${alpha})`, 2.5);
      }
    }
    ctx.fillStyle = `rgba(167,139,250,${Math.max(0.45, alpha * 0.85)})`; ctx.font = '700 11px Inter,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('τ = r × F', ringX, ringY - 8);
    ctx.fillText(`${Math.abs(torque).toFixed(1)} N·m`, ringX, ringY + 8);
    ctx.fillText(Math.abs(sinVal) < 0.01 ? '(zero)' : (ccw ? '⊙ Out (+z · CCW ↺)' : '⊗ In (−z · CW ↻)'), ringX, ringY + 24);
    ctx.textAlign = 'left';

    // Pivot dot
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();

    // Lever arm r
    arrow(ctx, cx, cy, cx + rx, cy + ry, '#a78bfa', 3);
    ctx.fillStyle = '#c4b5fd'; ctx.font = 'bold 13px Inter,sans-serif';
    ctx.fillText('r', cx + rx * 0.55 + 6, cy + ry * 0.55 - 6);

    // Force F (from tip of r)
    arrow(ctx, cx + rx, cy + ry, cx + rx + fx, cy + ry + fy, '#60a5fa', 3);
    ctx.fillStyle = '#bfdbfe'; ctx.fillText('F', cx + rx + fx * 0.5 + 6, cy + ry + fy * 0.5 - 6);

    // Minor angle arc between r direction and F direction at tip of r
    drawAngleArc(ctx, cx + rx, cy + ry, 28, ra, fa, 'rgba(245,158,11,0.55)', 'rgba(245,158,11,0.85)', theta);

    // sin(θ) efficiency bar label
    ctx.fillStyle = 'rgba(228,234,248,0.4)'; ctx.font = '10px Inter,sans-serif';
    ctx.fillText('sin(θ) = ' + sinVal.toFixed(2), cx + rx + fx * 0.5 + 6, cy + ry + fy * 0.5 + 10);
  }
  update();
})();
