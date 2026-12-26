// Van de Graaff Generator: the belt, the charge on the dome and its voltage.
// Loaded by lessons/physics/electricity-and-magnetism/van-de-graaff-generator.html
(function () {
  const canvas = document.getElementById('vgg-canvas');
  const ctx    = canvas.getContext('2d');

  const K      = 9e9;
  const E_BREAK = 3e6; // V/m, air breakdown

  // State
  let charge    = 0;     // Coulombs on dome
  let sparking  = false;
  let sparkTimer = 0;
  let sparkX1 = 0, sparkY1 = 0, sparkX2 = 0, sparkY2 = 0;
  let groundEnabled = false;
  let beltPhase = 0;
  let chargeParticles = []; // belt charge markers

  function getSpeed()  { return parseInt(document.getElementById('vgg-spd-slider').value); }
  function getRadius() { return parseInt(document.getElementById('vgg-r-slider').value) / 100; } // metres

  function maxCharge() {
    const r = getRadius();
    return E_BREAK * r * r / K; // Q_max in Coulombs
  }

  function domeVoltage() {
    return K * charge / getRadius();
  }

  function initChargeParticles() {
    chargeParticles = [];
    for (let i = 0; i < 8; i++) {
      chargeParticles.push({ t: i / 8 }); // t: 0=bottom, 1=top, wraps
    }
  }

  function draw() {
    const W = canvas.offsetWidth || 600;
    canvas.width  = W;
    canvas.height = 300;
    const H = 300;
    ctx.clearRect(0, 0, W, H);

    const spd    = getSpeed();
    const r      = getRadius();
    const Qmax   = maxCharge();
    const Vmax   = K * Qmax / r;

    // Charge accumulation
    if (!sparking) {
      charge += spd * 0.00000008;
      if (charge >= Qmax || (groundEnabled && charge > Qmax * 0.3)) {
        vggDischarge();
      }
    } else {
      sparkTimer--;
      if (sparkTimer <= 0) {
        sparking = false;
        charge = 0;
      }
    }

    const V = domeVoltage();
    const chargeRatio = Math.min(charge / Qmax, 1);

    // Belt advance
    beltPhase += spd * 0.012;
    if (beltPhase > 1) beltPhase -= 1;
    chargeParticles.forEach(p => {
      p.t += spd * 0.0015;
      if (p.t > 1) p.t -= 1;
    });

    // Layout
    const CX   = W * 0.42;  // generator centre x
    const topY = H * 0.12;  // top of column / dome centre
    const botY = H * 0.88;  // bottom of column
    const colW = 22;
    const domeR = Math.max(24, Math.min(52, r * 220)); // visual dome radius

    // Column (insulating cylinder)
    const grad = ctx.createLinearGradient(CX - colW, 0, CX + colW, 0);
    grad.addColorStop(0,   'rgba(200,220,255,0.5)');
    grad.addColorStop(0.5, 'rgba(230,240,255,0.85)');
    grad.addColorStop(1,   'rgba(200,220,255,0.5)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(CX - colW, topY + domeR, colW * 2, botY - topY - domeR, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(88,86,214,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Base
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(CX - 30, botY, 60, 18, 5);
    ctx.fill();

    // Bottom roller
    ctx.beginPath();
    ctx.ellipse(CX, botY, 14, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#64748b';
    ctx.fill();

    // Belt (two lines)
    ctx.strokeStyle = 'rgba(180,140,80,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CX - 8, topY + domeR);
    ctx.lineTo(CX - 8, botY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(CX + 8, topY + domeR);
    ctx.lineTo(CX + 8, botY);
    ctx.stroke();

    // Charge markers on belt (moving upward)
    chargeParticles.forEach(p => {
      // t=0 is bottom, t=1 is top (going up on left side)
      const belty = botY - p.t * (botY - topY - domeR);
      ctx.beginPath();
      ctx.arc(CX - 8, belty, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9500';
      ctx.fill();
      ctx.font = 'bold 7px Inter,sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', CX - 8, belty);
      ctx.textBaseline = 'alphabetic';
    });

    // Dome
    const domeFill = ctx.createRadialGradient(CX - domeR * 0.3, topY - domeR * 0.3, domeR * 0.1, CX, topY, domeR);
    const hue = Math.round(chargeRatio * 30); // orange shift as charge builds
    domeFill.addColorStop(0, `hsl(${40 + hue}, 80%, 75%)`);
    domeFill.addColorStop(1, `hsl(${10 + hue}, 90%, 45%)`);
    ctx.beginPath();
    ctx.arc(CX, topY, domeR, 0, Math.PI * 2);
    ctx.fillStyle = sparking ? '#ffcc00' : domeFill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Charge symbols on dome
    if (!sparking) {
      const numSymbols = Math.max(2, Math.round(chargeRatio * 10));
      ctx.font = 'bold 9px Inter,sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < numSymbols; i++) {
        const a = (i / numSymbols) * Math.PI * 2;
        const px = CX + Math.cos(a) * (domeR - 10);
        const py = topY + Math.sin(a) * (domeR - 10);
        ctx.fillText('+', px, py);
      }
      ctx.textBaseline = 'alphabetic';
    }

    // Voltage label on dome
    ctx.font = 'bold 11px Inter,sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((V / 1000).toFixed(0) + ' kV', CX, topY);
    ctx.textBaseline = 'alphabetic';

    // Ground rod (optional)
    const groundX = CX + domeR + 50;
    if (groundEnabled) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(groundX, topY + 20);
      ctx.lineTo(groundX, botY);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.font = '9px Inter,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GND', groundX, topY + 14);
    }

    // Spark
    if (sparking) {
      ctx.shadowColor = '#ffcc00';
      ctx.shadowBlur  = 18;
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth   = 3;
      ctx.beginPath();
      // jagged lightning bolt
      const dx = sparkX2 - sparkX1;
      const dy = sparkY2 - sparkY1;
      const steps = 8;
      let px = sparkX1, py = sparkY1;
      ctx.moveTo(px, py);
      for (let i = 1; i <= steps; i++) {
        const nx = sparkX1 + (dx * i / steps) + (Math.random() - 0.5) * 18;
        const ny = sparkY1 + (dy * i / steps) + (Math.random() - 0.5) * 18;
        ctx.lineTo(nx, ny);
      }
      ctx.lineTo(sparkX2, sparkY2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Flash
      if (sparkTimer > 12) {
        ctx.fillStyle = 'rgba(255,220,80,0.12)';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // Voltage charge bar (right side)
    const barX = CX + domeR + (groundEnabled ? 90 : 30);
    const barH = H * 0.6;
    const barY = H * 0.2;
    const barW = 14;
    ctx.strokeStyle = 'rgba(100,116,139,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
    const fillH = barH * chargeRatio;
    const barGrad = ctx.createLinearGradient(0, barY + barH, 0, barY);
    barGrad.addColorStop(0, '#34c759');
    barGrad.addColorStop(0.7, '#ff9500');
    barGrad.addColorStop(1,   '#ff3b30');
    ctx.fillStyle = barGrad;
    ctx.fillRect(barX, barY + barH - fillH, barW, fillH);
    ctx.font = '9px Inter,sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText('V', barX + barW / 2, barY - 4);
    ctx.fillText('max', barX + barW / 2, barY + barH + 12);

    // Update readouts
    document.getElementById('vgg-r-v').textContent   = (V / 1000).toFixed(1) + ' kV';
    document.getElementById('vgg-r-q').textContent   = (charge * 1e6).toFixed(2) + ' μC';
    document.getElementById('vgg-r-spd').textContent = spd;

    SimKit.frame('#vgg-canvas', draw);
  }

  document.getElementById('vgg-spd-slider').addEventListener('input', e => {
    document.getElementById('vgg-spd-val').textContent = e.target.value;
  });
  document.getElementById('vgg-r-slider').addEventListener('input', e => {
    document.getElementById('vgg-r-val').textContent = e.target.value + ' cm';
  });

  window.vggToggleGround = function () {
    groundEnabled = !groundEnabled;
    const btn = document.getElementById('vgg-gnd-btn');
    btn.textContent = groundEnabled ? 'Disable Ground Rod' : 'Enable Ground Rod';
  };

  window.vggDischarge = function () {
    if (charge < 1e-7) return;
    sparking   = true;
    sparkTimer = 28;
    const W = canvas.offsetWidth || 600;
    const r = getRadius();
    const domeR = Math.max(24, Math.min(52, r * 220));
    const CX = W * 0.42;
    const topY = 300 * 0.12;
    // Spark from dome surface to either ground rod or thin air
    sparkX1 = CX + domeR;
    sparkY1 = topY;
    if (groundEnabled) {
      sparkX2 = CX + domeR + 50;
      sparkY2 = topY + 20;
    } else {
      sparkX2 = CX + domeR + 65 + Math.random() * 30;
      sparkY2 = topY + (Math.random() - 0.5) * 50;
    }
  };

  window.vggReset = function () {
    charge        = 0;
    sparking      = false;
    sparkTimer    = 0;
    groundEnabled = false;
    document.getElementById('vgg-gnd-btn').textContent = 'Enable Ground Rod';
    document.getElementById('vgg-spd-slider').value = 5;
    document.getElementById('vgg-spd-val').textContent = '5';
    document.getElementById('vgg-r-slider').value = 10;
    document.getElementById('vgg-r-val').textContent = '10 cm';
    initChargeParticles();
  };

  window.addEventListener('resize', () => {
    initChargeParticles();
  });

  initChargeParticles();
  draw();

  // Practice
  window.vggCheck = function (n, ans, tol) {
    const val  = parseFloat(document.getElementById('vggans-' + n).value);
    const fb   = document.getElementById('vggfb-' + n);
    const hint = document.getElementById('vgghint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'vgg-feedback err'; return; }
    if (Math.abs(val - ans) <= tol) {
      fb.textContent = '✓ Correct!'; fb.className = 'vgg-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'vgg-feedback err';
      hint.style.display = 'block';
    }
  };
  window.vggCheckText = function (n, ans) {
    const el   = document.getElementById('vggans-' + n);
    const fb   = document.getElementById('vggfb-' + n);
    const hint = document.getElementById('vgghint-' + n);
    if (el.value === ans) {
      fb.textContent = '✓ Correct!'; fb.className = 'vgg-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'vgg-feedback err';
      hint.style.display = 'block';
    }
  };
})();
