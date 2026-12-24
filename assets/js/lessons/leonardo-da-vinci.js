// Leonardo da Vinci: the codex pages and the practice checks.
// Loaded by lessons/leonardo-da-vinci.html
(function () {
  // Panel tabs and the phone drawer (close / open) are handled by lesson-layout.js.

  // ── Practice check functions ──────────────────────────────────────────────
  window.ldvCheck = function (n, correct, tol) {
    const val  = parseFloat(document.getElementById('ldvans-' + n).value);
    const fb   = document.getElementById('ldvfb-' + n);
    const hint = document.getElementById('ldvhint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'ldv-feedback err'; return; }
    if (Math.abs(val - correct) <= tol) {
      fb.textContent = '✓ Correct!'; fb.className = 'ldv-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'ldv-feedback err';
      if (hint) hint.style.display = 'block';
    }
  };

  window.ldvCheckText = function (n, correct) {
    const val  = document.getElementById('ldvans-' + n).value.toString().toLowerCase().trim();
    const fb   = document.getElementById('ldvfb-' + n);
    const hint = document.getElementById('ldvhint-' + n);
    if (val === correct.toLowerCase()) {
      fb.textContent = '✓ Correct!'; fb.className = 'ldv-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'ldv-feedback err';
      if (hint) hint.style.display = 'block';
    }
  };

  // ── Codex Canvas Simulator ────────────────────────────────────────────────
  (function() {
    const canvas = document.getElementById('ldv-canvas');
    const ctx    = canvas.getContext('2d');
    let phase    = 0;
    let currentPage = 0;
    let paused   = false;
    let speed    = 3;

    const PAGE_META = [
      { codex: 'Codex on Flight of Birds', year: 'c. 1505', field: 'Engineering · Biology' },
      { codex: 'Codex Atlanticus',         year: 'c. 1487', field: 'Engineering · Physics' },
      { codex: 'Gallerie dell\'Accademia', year: 'c. 1490', field: 'Art · Mathematics' },
      { codex: 'Codex Atlanticus',         year: 'c. 1500', field: 'Engineering · Hydraulics' },
      { codex: 'Codex Atlanticus',         year: 'c. 1485', field: 'Military Engineering' }
    ];

    window.ldvSetPage = function(n) {
      currentPage = n;
      document.querySelectorAll('.ldv-tab').forEach((t, i) => {
        t.classList.toggle('ldv-tab-active', i === n);
      });
      const m = PAGE_META[n];
      document.getElementById('ldv-r-codex').textContent = m.codex;
      document.getElementById('ldv-r-year').textContent  = m.year;
      document.getElementById('ldv-r-field').textContent = m.field;
    };

    document.getElementById('ldv-speed-slider').addEventListener('input', function() {
      speed = parseInt(this.value);
      document.getElementById('ldv-speed-val').textContent = this.value;
    });

    function drawParchment(W, H) {
      // Warm parchment background
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0,   '#fef9ef');
      grad.addColorStop(0.4, '#fef3c7');
      grad.addColorStop(1,   '#fde68a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Subtle age spots
      ctx.fillStyle = 'rgba(120,80,20,0.04)';
      for (let i = 0; i < 12; i++) {
        const sx = (i * 137.5) % W;
        const sy = (i * 89.3)  % H;
        ctx.beginPath();
        ctx.arc(sx, sy, 20 + (i % 4) * 15, 0, Math.PI * 2);
        ctx.fill();
      }
      // Page border
      ctx.strokeStyle = 'rgba(120,70,20,0.35)';
      ctx.lineWidth   = 2;
      ctx.strokeRect(8, 8, W - 16, H - 16);
    }

    function inkStyle(alpha) {
      ctx.strokeStyle = `rgba(68,32,10,${alpha ?? 1})`;
      ctx.fillStyle   = `rgba(68,32,10,${alpha ?? 1})`;
      ctx.lineWidth   = 1.5;
    }

    function drawAnnotation(text, x, y, small) {
      ctx.save();
      ctx.font      = small ? 'italic 9px serif' : 'italic 11px serif';
      ctx.fillStyle = 'rgba(100,50,10,0.75)';
      ctx.textAlign = 'left';
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    function drawTitle(title, date, W) {
      ctx.save();
      ctx.font      = 'bold 14px serif';
      ctx.fillStyle = 'rgba(68,32,10,0.9)';
      ctx.textAlign = 'left';
      ctx.fillText(title, 18, 28);
      ctx.font      = '10px serif';
      ctx.fillStyle = 'rgba(100,50,10,0.6)';
      ctx.textAlign = 'right';
      ctx.fillText(date, W - 18, 28);
      ctx.restore();
    }

    function drawPage0(W, H) { // Ornithopter
      drawTitle('Ornithopter — Macchina Volante', 'Codex on Flight of Birds, c. 1505', W);
      const CX = W / 2, CY = H / 2 + 10;
      const wingFlap = Math.sin(phase * 0.5) * 28; // flap angle in pixels

      inkStyle();
      // Central pilot harness
      ctx.beginPath();
      ctx.roundRect(CX - 18, CY - 14, 36, 28, 4);
      ctx.stroke();
      ctx.font = '9px serif'; ctx.fillStyle = 'rgba(68,32,10,0.7)'; ctx.textAlign = 'center';
      ctx.fillText('Pilota', CX, CY + 5);

      // Left wing
      ctx.beginPath();
      ctx.moveTo(CX - 18, CY - 5);
      ctx.bezierCurveTo(CX - 70, CY - 20 - wingFlap, CX - 130, CY - 35 - wingFlap, CX - 160, CY - 15 - wingFlap);
      ctx.bezierCurveTo(CX - 140, CY + 20, CX - 80, CY + 25, CX - 18, CY + 12);
      ctx.strokeStyle = 'rgba(68,32,10,0.85)';
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      // Wing ribs (left)
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        const wx = CX - 18 - t * 140;
        const wy = CY - 5 - t * 10 - wingFlap * t;
        ctx.beginPath();
        ctx.moveTo(wx, wy - 10);
        ctx.lineTo(wx - 5, wy + 20);
        ctx.strokeStyle = 'rgba(68,32,10,0.5)';
        ctx.lineWidth   = 1;
        ctx.stroke();
      }

      // Right wing (mirror)
      ctx.beginPath();
      ctx.moveTo(CX + 18, CY - 5);
      ctx.bezierCurveTo(CX + 70, CY - 20 - wingFlap, CX + 130, CY - 35 - wingFlap, CX + 160, CY - 15 - wingFlap);
      ctx.bezierCurveTo(CX + 140, CY + 20, CX + 80, CY + 25, CX + 18, CY + 12);
      ctx.strokeStyle = 'rgba(68,32,10,0.85)';
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      // Wing ribs (right)
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        const wx = CX + 18 + t * 140;
        const wy = CY - 5 - t * 10 - wingFlap * t;
        ctx.beginPath();
        ctx.moveTo(wx, wy - 10);
        ctx.lineTo(wx + 5, wy + 20);
        ctx.strokeStyle = 'rgba(68,32,10,0.5)';
        ctx.lineWidth   = 1;
        ctx.stroke();
      }

      // Drive cables
      inkStyle(0.45);
      ctx.beginPath(); ctx.moveTo(CX - 18, CY - 5); ctx.lineTo(CX - 80, CY - 30 - wingFlap * 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX + 18, CY - 5); ctx.lineTo(CX + 80, CY - 30 - wingFlap * 0.6); ctx.stroke();

      drawAnnotation('Ala principale', CX - 155, CY - 30 - wingFlap);
      drawAnnotation('Cavo di trasmissione', CX - 95, CY - 45 - wingFlap * 0.6);
      drawAnnotation('Ala principale', CX + 105, CY - 30 - wingFlap);

      // Description
      ctx.save();
      ctx.font = '10px serif'; ctx.fillStyle = 'rgba(68,32,10,0.7)'; ctx.textAlign = 'center';
      ctx.fillText('Leonardo studied bird anatomy for 20 years before designing this ornithopter.', CX, H - 20);
      ctx.restore();
    }

    function drawPage1(W, H) { // Aerial Screw
      drawTitle('Vite Aerea — Aerial Screw', 'Codex Atlanticus, c. 1487', W);
      const CX = W / 2, CY = H / 2 + 15;
      const rot = phase * 0.3;

      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(rot);

      inkStyle(0.85);
      // Central shaft
      ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, 80); ctx.lineWidth = 3; ctx.stroke();

      // Spiral blade (4 arms at 90° each)
      for (let arm = 0; arm < 4; arm++) {
        ctx.save();
        ctx.rotate((arm / 4) * Math.PI * 2);
        // Blade: wide flat curve extending outward
        ctx.beginPath();
        ctx.moveTo(0, -90);
        ctx.bezierCurveTo(20, -75, 80, -55, 100, -30);
        ctx.bezierCurveTo(95, -10, 60, 5, 0, 10);
        ctx.strokeStyle = 'rgba(68,32,10,0.75)';
        ctx.lineWidth   = 1.5;
        ctx.stroke();
        // Fill blade lightly
        ctx.fillStyle = 'rgba(68,32,10,0.08)';
        ctx.fill();
        ctx.restore();
      }

      // Support struts
      inkStyle(0.4);
      ctx.lineWidth = 1;
      for (let s = 0; s < 4; s++) {
        ctx.save();
        ctx.rotate((s / 4) * Math.PI * 2 + Math.PI / 8);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(95, -25); ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // end rotation

      // Axis label (fixed)
      drawAnnotation('Asse rotante', CX + 8, CY - 95);
      drawAnnotation('Tela cerata', CX + 60, CY - 55);
      drawAnnotation('Vite aerea', CX - 100, CY - 80);

      ctx.save();
      ctx.font = '10px serif'; ctx.fillStyle = 'rgba(68,32,10,0.7)'; ctx.textAlign = 'center';
      ctx.fillText('"If rotated rapidly, it will rise high." — Leonardo, c. 1487', CX, H - 20);
      ctx.restore();
    }

    function drawPage2(W, H) { // Vitruvian Man
      drawTitle('L\'Uomo Vitruviano — Proportions of Man', 'Gallerie dell\'Accademia, c. 1490', W);
      const CX = W / 2, CY = H / 2 + 15;
      const armAngle = Math.sin(phase * 0.2) * 0.22 + 0.22; // oscillate arm angle 0–0.44 rad (0–25°)

      inkStyle(0.8);
      const bodyH = 140, headR = 16;
      const shoulderY = CY - bodyH * 0.35;
      const hipY      = CY + bodyH * 0.15;
      const footY     = CY + bodyH * 0.6;
      const armLen    = 120;

      // Circle (centred on navel)
      const navelY = CY - bodyH * 0.05;
      ctx.beginPath();
      ctx.arc(CX, navelY, armLen, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(68,32,10,0.5)';
      ctx.lineWidth   = 1;
      ctx.stroke();

      // Square
      const sqH = bodyH * 1.05, sqW = sqH;
      ctx.beginPath();
      ctx.rect(CX - sqW / 2, footY - sqH, sqW, sqH);
      ctx.stroke();

      // Body (simplified human figure)
      inkStyle(0.9);
      ctx.lineWidth = 1.5;
      // Head
      ctx.beginPath(); ctx.arc(CX, shoulderY - headR * 1.6, headR, 0, Math.PI * 2); ctx.stroke();
      // Torso
      ctx.beginPath(); ctx.moveTo(CX, shoulderY - headR); ctx.lineTo(CX, hipY); ctx.stroke();
      // Legs (two positions — straight for square)
      ctx.beginPath(); ctx.moveTo(CX, hipY); ctx.lineTo(CX - 28, footY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX, hipY); ctx.lineTo(CX + 28, footY); ctx.stroke();

      // Arms — animated angle (horizontal for square, raised for circle)
      const ax = Math.cos(armAngle) * armLen;
      const ay = -Math.sin(armAngle) * armLen;
      // Primary arms (horizontal)
      ctx.beginPath(); ctx.moveTo(CX, shoulderY); ctx.lineTo(CX - armLen, shoulderY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX, shoulderY); ctx.lineTo(CX + armLen, shoulderY); ctx.stroke();
      // Raised arms (for circle)
      ctx.strokeStyle = 'rgba(68,32,10,0.4)';
      ctx.beginPath(); ctx.moveTo(CX, shoulderY); ctx.lineTo(CX - ax, shoulderY + ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX, shoulderY); ctx.lineTo(CX + ax, shoulderY + ay); ctx.stroke();

      // Proportion line: arm span = height
      ctx.strokeStyle = 'rgba(180,30,30,0.3)'; ctx.lineWidth = 1; ctx.setLineDash([3,4]);
      ctx.beginPath(); ctx.moveTo(CX - armLen, navelY); ctx.lineTo(CX + armLen, navelY); ctx.stroke();
      ctx.setLineDash([]);

      // Golden ratio label
      ctx.save();
      ctx.font = 'bold 11px serif'; ctx.fillStyle = 'rgba(140,40,10,0.8)'; ctx.textAlign = 'center';
      ctx.fillText('φ ≈ 1.618', CX + armLen + 18, navelY + 4);
      ctx.restore();

      drawAnnotation('Il Cerchio', CX - armLen - 28, navelY - armLen + 10);
      drawAnnotation('Il Quadrato', CX - sqW / 2, footY - sqH - 6);
      drawAnnotation('Braccio = Altezza', CX - 60, navelY - 6, true);

      ctx.save();
      ctx.font = '10px serif'; ctx.fillStyle = 'rgba(68,32,10,0.7)'; ctx.textAlign = 'center';
      ctx.fillText('A person\'s arm span equals their height — circle and square share the same perimeter.', CX, H - 20);
      ctx.restore();
    }

    function drawPage3(W, H) { // Hydraulic Screw
      drawTitle('Vite Idraulica — Hydraulic Screw', 'Codex Atlanticus, c. 1500', W);
      const angle = -0.5; // 30° tilt
      const CX = W * 0.45, CY = H * 0.5;
      const tubeLen = 230, tubeR = 32;
      const rot = phase * 0.4;

      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(angle);

      // Tube outline
      inkStyle(0.8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(-tubeR, -tubeLen / 2, tubeR * 2, tubeLen);
      ctx.stroke();

      // Helical screw inside tube (simplified as overlapping ellipses)
      for (let i = 0; i < 6; i++) {
        const t   = (i / 6 + (rot / (Math.PI * 2))) % 1;
        const y   = -tubeLen / 2 + t * tubeLen;
        const alpha = 0.3 + 0.4 * Math.abs(Math.sin(t * Math.PI));
        ctx.beginPath();
        ctx.ellipse(0, y, tubeR - 4, 8, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(68,32,10,${alpha})`;
        ctx.lineWidth   = 1.5;
        ctx.stroke();
      }

      // Water particles (blue dots moving upward)
      for (let i = 0; i < 8; i++) {
        const t = ((i / 8) + rot * 0.08) % 1;
        const wy = -tubeLen / 2 + t * tubeLen;
        if (Math.abs(wy) < tubeLen / 2 - 5) {
          ctx.beginPath();
          ctx.arc((i % 3 - 1) * 8, wy, 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(37,99,235,0.55)';
          ctx.fill();
        }
      }

      // Crank at top
      const crankR = 14;
      ctx.save(); ctx.rotate(-rot);
      ctx.beginPath(); ctx.arc(0, -tubeLen / 2 - crankR, crankR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(68,32,10,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      const hx = Math.cos(-rot) * crankR, hy = Math.sin(-rot) * crankR;
      ctx.beginPath(); ctx.moveTo(-hx, -tubeLen / 2 - crankR - hy); ctx.lineTo(hx, -tubeLen / 2 - crankR + hy);
      ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();

      ctx.restore(); // end tilt

      // Annotations (in page space, not rotated)
      drawAnnotation('Manovella (crank)', W * 0.18, H * 0.12);
      drawAnnotation('Flusso d\'acqua ↑', W * 0.62, H * 0.35);
      drawAnnotation('Vite idraulica', W * 0.62, H * 0.55);

      ctx.save();
      ctx.font = '10px serif'; ctx.fillStyle = 'rgba(68,32,10,0.7)'; ctx.textAlign = 'center';
      ctx.fillText('Designed for Milan\'s canal network — Leonardo improved on Archimedes\' original design.', W / 2, H - 20);
      ctx.restore();
    }

    function drawPage4(W, H) { // Armoured Vehicle
      drawTitle('Carro Armato — Armoured Vehicle', 'Codex Atlanticus, c. 1485', W);
      const CX = W / 2, CY = H / 2 + 10;
      const rot = phase * 0.15;

      inkStyle(0.85);
      // Outer conical shell (top-down ellipse)
      ctx.beginPath();
      ctx.ellipse(CX, CY, 130, 80, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(68,32,10,0.06)'; ctx.fill();

      // Inner shell
      ctx.beginPath();
      ctx.ellipse(CX, CY, 95, 58, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(68,32,10,0.6)'; ctx.stroke();

      // Gun ports (8 around perimeter)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const gx = CX + Math.cos(a) * 113;
        const gy = CY + Math.sin(a) * 69;
        ctx.beginPath();
        ctx.rect(gx - 5, gy - 3, 10, 6);
        ctx.strokeStyle = 'rgba(68,32,10,0.75)';
        ctx.lineWidth   = 1;
        ctx.stroke();
      }

      // Central gear (rotating)
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(68,32,10,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      // Gear teeth
      for (let t = 0; t < 12; t++) {
        const ta = (t / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * 22, Math.sin(ta) * 22);
        ctx.lineTo(Math.cos(ta) * 30, Math.sin(ta) * 30);
        ctx.lineWidth = 2; ctx.stroke();
      }
      // Axle spokes
      for (let s = 0; s < 4; s++) {
        const sa = (s / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sa) * 22, Math.sin(sa) * 22);
        ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.restore();

      // Wheel positions (4 wheels, faint)
      for (let w = 0; w < 4; w++) {
        const wa  = (w / 4) * Math.PI * 2 + Math.PI / 4;
        const wx  = CX + Math.cos(wa) * 75;
        const wy  = CY + Math.sin(wa) * 45;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 12, 7, wa, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(68,32,10,0.45)'; ctx.lineWidth = 1; ctx.stroke();
      }

      drawAnnotation('Cannoni (8)', CX + 100, CY - 85);
      drawAnnotation('Ingranaggio centrale', CX + 28, CY - 8);
      drawAnnotation('Scudo esterno', CX - 145, CY - 30);

      ctx.save();
      ctx.font = '10px serif'; ctx.fillStyle = 'rgba(68,32,10,0.7)'; ctx.textAlign = 'center';
      ctx.fillText('Proposed to Ludovico Sforza, 1485. Contains a deliberate gear flaw — possibly intentional.', CX, H - 20);
      ctx.restore();
    }

    const DRAW_FNS = [drawPage0, drawPage1, drawPage2, drawPage3, drawPage4];

    function draw() {
      const W = canvas.offsetWidth || 600;
      canvas.width  = W;
      canvas.height = 360;
      const H = 360;

      drawParchment(W, H);
      DRAW_FNS[currentPage](W, H);

      if (!paused) phase += 0.025 * speed;
      SimKit.frame('#ldv-canvas', draw);
    }

    // Init readouts
    ldvSetPage(0);

    // Pause button
    window.ldvTogglePause = function() {
      paused = !paused;
      const btn = document.getElementById('ldv-pause-btn');
      if (btn) btn.textContent = paused ? 'Resume' : 'Pause';
    };

    draw();
  })();

})();
