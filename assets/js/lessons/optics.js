// Optics: the reflection, refraction and lens diagrams.
// Loaded by lessons/applied-physics-materials/optics.html
(function () {
  let optMode = 'mirror';
  let incidentAngle = 40; // degrees from normal
  let n2 = 1.5;
  let objDist = 30; // cm
  let showNormal = true;
  const focalLen = 20; // cm, fixed focal length for lens

  const canvas = document.getElementById('opt-canvas');
  const ctx = canvas.getContext('2d');

  function toRad(d) { return d * Math.PI / 180; }
  function toDeg(r) { return r * 180 / Math.PI; }

  function draw() {
    const W = canvas.offsetWidth || 600;
    canvas.width = W;
    canvas.height = 260;
    const H = 260;

    ctx.clearRect(0, 0, W, H);

    const CX = W / 2;
    const CY = H / 2;
    const rayLen = Math.min(W * 0.38, 160);

    if (optMode === 'mirror') {
      // Draw mirror (vertical line at center)
      ctx.strokeStyle = '#adb5bd';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(CX, CY - 90);
      ctx.lineTo(CX, CY + 90);
      ctx.stroke();

      // Mirror hatching
      ctx.strokeStyle = '#ced4da';
      ctx.lineWidth = 1.5;
      for (let y = CY - 80; y < CY + 90; y += 16) {
        ctx.beginPath();
        ctx.moveTo(CX, y);
        ctx.lineTo(CX + 12, y + 12);
        ctx.stroke();
      }

      // Normal line (dashed)
      if (showNormal) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(100,116,139,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(CX - rayLen, CY);
        ctx.lineTo(CX + 40, CY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#64748b';
        ctx.font = '10px Inter,sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Normal', CX + 6, CY - 5);
      }

      // Incident ray (yellow) — comes from top-left
      const ang = toRad(incidentAngle);
      const ix = CX - rayLen * Math.sin(ang);
      const iy = CY - rayLen * Math.cos(ang);
      drawRay(ctx, ix, iy, CX, CY, '#ffd60a', 2.5);

      // Angle label for incident
      ctx.fillStyle = '#ffd60a';
      ctx.font = '11px Inter,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(incidentAngle + '°', CX - 28, CY - 16);

      // Reflected ray (orange) — symmetric, goes top-right (but to the left side since mirror reflects back)
      const rx = CX - rayLen * Math.sin(ang);
      const ry = CY + rayLen * Math.cos(ang);
      drawRay(ctx, CX, CY, rx, ry, '#ff9f0a', 2.5);

      ctx.fillStyle = '#ff9f0a';
      ctx.fillText(incidentAngle + '°', CX - 28, CY + 20);

      // Update readouts
      document.getElementById('opt-r-mode').textContent = 'Mirror';
      document.getElementById('opt-r-in').textContent = incidentAngle + '°';
      document.getElementById('opt-r-out').textContent = incidentAngle + '°';

    } else {
      // Lens mode
      // Draw lens symbol
      ctx.strokeStyle = '#32ade6';
      ctx.lineWidth = 3;
      const lensH = 80;

      if (optMode === 'convex') {
        // Convex: two arcs bowing outward
        drawLens(ctx, CX, CY, lensH, true);
      } else {
        // Concave: two arcs bowing inward
        drawLens(ctx, CX, CY, lensH, false);
      }

      // Optical axis
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(100,116,139,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX - rayLen - 20, CY);
      ctx.lineTo(CX + rayLen + 20, CY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Normal line
      if (showNormal) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(100,116,139,0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(CX, CY - 100);
        ctx.lineTo(CX, CY + 100);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Focal point
      const fScale = (focalLen / 100) * W * 0.3;
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.arc(CX + fScale, CY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px Inter,sans-serif';
      ctx.fillStyle = '#ffd60a';
      ctx.textAlign = 'center';
      ctx.fillText('F', CX + fScale, CY + 16);

      // Object arrow
      const doScale = (objDist / 100) * W * 0.3;
      const objH = 40;
      ctx.strokeStyle = '#34c759';
      ctx.fillStyle = '#34c759';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CX - doScale, CY);
      ctx.lineTo(CX - doScale, CY - objH);
      ctx.stroke();
      // arrowhead
      ctx.beginPath();
      ctx.moveTo(CX - doScale, CY - objH);
      ctx.lineTo(CX - doScale - 5, CY - objH + 8);
      ctx.lineTo(CX - doScale + 5, CY - objH + 8);
      ctx.closePath();
      ctx.fill();
      ctx.font = '10px Inter,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Object', CX - doScale, CY + 14);

      // Compute image distance using thin lens equation
      const f = focalLen;
      const dO = objDist;
      let dI = null;
      let imageReal = false;
      if (optMode === 'convex') {
        if (dO !== f) {
          dI = (f * dO) / (dO - f);
          imageReal = dI > 0;
        }
      } else {
        // concave: f is negative
        const fNeg = -f;
        dI = (fNeg * dO) / (dO - fNeg);
        imageReal = dI > 0;
      }

      // Incident ray (top ray, parallel to axis)
      const rayY = CY - objH;
      drawRay(ctx, CX - doScale, rayY, CX, rayY, '#ffd60a', 2);

      if (dI !== null) {
        const diScale = (Math.abs(dI) / 100) * W * 0.3;
        const diX = CX + (dI > 0 ? diScale : -diScale);

        if (optMode === 'convex') {
          // Ray goes through focal point after lens
          drawRay(ctx, CX, rayY, diX, CY, '#ff9f0a', 2);
        } else {
          // Diverging: ray appears to come from focal point on same side
          const fxNeg = CX - fScale;
          const extX = CX + 60;
          const slope = (CY - rayY) / (diX - CX);
          drawRay(ctx, CX, rayY, extX, rayY + slope * (extX - CX), '#ff9f0a', 2);
        }

        // Image arrow
        const imgH = imageReal ? -objH * (Math.abs(dI) / dO) : objH * 0.6;
        const imgColor = imageReal ? '#ff9f0a' : 'rgba(255,159,10,0.5)';
        ctx.strokeStyle = imgColor;
        ctx.fillStyle = imgColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(diX, CY);
        ctx.lineTo(diX, CY + imgH);
        ctx.stroke();
        ctx.beginPath();
        const tipY = CY + imgH;
        ctx.moveTo(diX, tipY);
        ctx.lineTo(diX - 5, tipY - (imgH > 0 ? 8 : -8));
        ctx.lineTo(diX + 5, tipY - (imgH > 0 ? 8 : -8));
        ctx.closePath();
        ctx.fill();
        ctx.font = '10px Inter,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(imageReal ? 'Real Image' : 'Virtual Image', diX, CY + 18);

        document.getElementById('opt-r-out').textContent = Math.abs(dI).toFixed(1) + ' cm';
      } else {
        document.getElementById('opt-r-out').textContent = '∞';
      }

      const modeLabel = optMode === 'convex' ? 'Convex Lens' : 'Concave Lens';
      document.getElementById('opt-r-mode').textContent = modeLabel;
      document.getElementById('opt-r-in').textContent = objDist + ' cm';
    }
  }

  function drawRay(ctx, x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // arrowhead at end
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 5) return;
    const angle = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(angle - 0.4), y2 - 9 * Math.sin(angle - 0.4));
    ctx.lineTo(x2 - 9 * Math.cos(angle + 0.4), y2 - 9 * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();
  }

  function drawLens(ctx, cx, cy, h, convex) {
    ctx.strokeStyle = '#32ade6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (convex) {
      // Left arc bows left
      ctx.moveTo(cx, cy - h);
      ctx.quadraticCurveTo(cx - 22, cy, cx, cy + h);
      // Right arc bows right
      ctx.moveTo(cx, cy - h);
      ctx.quadraticCurveTo(cx + 22, cy, cx, cy + h);
    } else {
      // Left arc bows right (inward)
      ctx.moveTo(cx, cy - h);
      ctx.quadraticCurveTo(cx + 18, cy, cx, cy + h);
      // Right arc bows left (inward)
      ctx.moveTo(cx, cy - h);
      ctx.quadraticCurveTo(cx - 18, cy, cx, cy + h);
    }
    ctx.stroke();
  }

  // Controls
  document.getElementById('opt-angle').addEventListener('input', e => {
    incidentAngle = parseInt(e.target.value);
    document.getElementById('opt-angle-val').textContent = incidentAngle + '°';
    draw();
  });
  document.getElementById('opt-n2').addEventListener('input', e => {
    n2 = parseInt(e.target.value) / 10;
    document.getElementById('opt-n2-val').textContent = n2.toFixed(1);
    draw();
  });
  document.getElementById('opt-do').addEventListener('input', e => {
    objDist = parseInt(e.target.value);
    document.getElementById('opt-do-val').textContent = objDist + ' cm';
    draw();
  });
  document.getElementById('opt-show-normal').addEventListener('change', e => {
    showNormal = e.target.checked;
    draw();
  });

  window.optSetMode = function(mode) {
    optMode = mode;
    draw();
  };

  window.addEventListener('resize', draw);
  draw();

  // Practice
  window.optCheck = function(n, ans, tol) {
    const val = parseFloat(document.getElementById('optans-' + n).value);
    const fb = document.getElementById('optfb-' + n);
    const hint = document.getElementById('opthint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'cl-feedback err'; return; }
    if (Math.abs(val - ans) <= tol) {
      fb.textContent = '✓ Correct!'; fb.className = 'cl-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'cl-feedback err';
      hint.style.display = 'block';
    }
  };
  window.optCheckText = function(n, ans) {
    const el = document.getElementById('optans-' + n);
    const fb = document.getElementById('optfb-' + n);
    const hint = document.getElementById('opthint-' + n);
    if (el.value === ans) {
      fb.textContent = '✓ Correct!'; fb.className = 'cl-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'cl-feedback err';
      hint.style.display = 'block';
    }
  };
})();
