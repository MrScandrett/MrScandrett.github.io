// James Clerk Maxwell: the field explorer, color photograph and gas and wave labs.
// Loaded by lessons/physics/pioneers/james-clerk-maxwell.html
(function () {
  // ── Panel tab logic ───────────────────────────────────────────────────────
  document.querySelectorAll('.ll-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const pane = btn.dataset.pane;
      document.querySelectorAll('.ll-tab').forEach(b => b.setAttribute('aria-selected','false'));
      btn.setAttribute('aria-selected','true');
      document.querySelectorAll('.ll-pane').forEach(p => p.classList.remove('ll-active'));
      document.getElementById(pane).classList.add('ll-active');
    });
  });

  // ── Practice check functions ──────────────────────────────────────────────
  window.jcmCheck = function (n, correct, tol) {
    const val  = parseFloat(document.getElementById('jcmans-' + n).value);
    const fb   = document.getElementById('jcmfb-' + n);
    const hint = document.getElementById('jcmhint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'jcm-feedback err'; return; }
    if (Math.abs(val - correct) <= tol) {
      fb.textContent = '✓ Correct!'; fb.className = 'jcm-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'jcm-feedback err';
      if (hint) hint.style.display = 'block';
    }
  };

  window.jcmCheckText = function (n, correct) {
    const val  = document.getElementById('jcmans-' + n).value.toString().toLowerCase().trim();
    const fb   = document.getElementById('jcmfb-' + n);
    const hint = document.getElementById('jcmhint-' + n);
    if (val === correct.toLowerCase()) {
      fb.textContent = '✓ Correct!'; fb.className = 'jcm-feedback ok';
    } else {
      fb.textContent = '✗ Try again.'; fb.className = 'jcm-feedback err';
      if (hint) hint.style.display = 'block';
    }
  };

  const jcmReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Maxwell Equation Field Explorer ──────────────────────────────────────
  (function() {
    const canvas = document.getElementById('jcm-field-canvas');
    const ctx = canvas.getContext('2d');
    const strengthInput = document.getElementById('jcm-field-strength');
    const strengthValue = document.getElementById('jcm-field-strength-val');
    const directionButton = document.getElementById('jcm-field-direction');
    const note = document.getElementById('jcm-field-note');
    let mode = 'electric';
    let direction = 1;
    let phase = 0;

    const descriptions = {
      electric: ['∇·E = ρ/ε₀', 'Positive charge is a source: electric field arrows point outward.'],
      magnetic: ['∇·B = 0', 'Magnetic field lines never begin or end—they close into continuous loops.'],
      faraday: ['∇×E = −∂B/∂t', 'A changing magnetic field creates a circulating electric field.'],
      ampere: ['∇×B = μ₀J + μ₀ε₀∂E/∂t', 'Current—or a changing electric field—creates a curling magnetic field.']
    };

    function fitCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(320, Math.round(rect.width));
      const height = Math.max(280, Math.round(rect.height));
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    }

    function arrow(x, y, angle, color, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(7 * scale, 0);
      ctx.lineTo(-5 * scale, -4 * scale);
      ctx.lineTo(-5 * scale, 4 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function backdrop(width, height, title, equation) {
      const glow = ctx.createRadialGradient(width * .5, height * .5, 5, width * .5, height * .5, width * .65);
      glow.addColorStop(0, 'rgba(37,99,235,.13)');
      glow.addColorStop(1, 'rgba(2,6,23,0)');
      ctx.fillStyle = '#06101f';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(148,163,184,.075)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 0; y < height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(226,232,240,.55)';
      ctx.font = '700 10px sans-serif';
      ctx.fillText(title.toUpperCase(), 14, 21);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 16px ui-monospace, monospace';
      ctx.fillText(equation, 14, 43);
    }

    function drawElectric(width, height, power) {
      const cx = width * .5, cy = height * .54;
      const maxR = Math.min(width, height) * .48;
      const color = direction > 0 ? '#60a5fa' : '#fb7185';
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        const x1 = cx + Math.cos(a) * 27, y1 = cy + Math.sin(a) * 27;
        const x2 = cx + Math.cos(a) * maxR, y2 = cy + Math.sin(a) * maxR;
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(96,165,250,.08)');
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1 + power * 1.6;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        const travel = ((phase * .18 + i * .071) % 1);
        const t = direction > 0 ? .18 + travel * .7 : .88 - travel * .7;
        const ax = cx + Math.cos(a) * maxR * t, ay = cy + Math.sin(a) * maxR * t;
        arrow(ax, ay, a + (direction < 0 ? Math.PI : 0), color, .7 + power * .25);
      }
      ctx.shadowColor = color; ctx.shadowBlur = 22;
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, 23 + power * 5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = '800 25px sans-serif'; ctx.fillText(direction > 0 ? '+' : '−', cx, cy + 8);
      ctx.fillStyle = 'rgba(226,232,240,.65)'; ctx.font = '700 10px sans-serif'; ctx.fillText('ELECTRIC CHARGE', cx, cy + 50);
    }

    function drawMagnetic(width, height, power) {
      const cx = width * .5, cy = height * .54;
      for (let i = 0; i < 7; i++) {
        const spread = 45 + i * 24;
        ctx.strokeStyle = `rgba(74,222,128,${.72 - i * .065})`;
        ctx.lineWidth = 1 + power;
        ctx.beginPath();
        ctx.moveTo(cx - 48, cy);
        ctx.bezierCurveTo(cx - spread, cy - spread * .9, cx + spread, cy - spread * .9, cx + 48, cy);
        ctx.bezierCurveTo(cx + spread, cy + spread * .9, cx - spread, cy + spread * .9, cx - 48, cy);
        ctx.stroke();
        const a = phase * .03 * direction + i * .65;
        const ax = cx + Math.cos(a) * spread * .82;
        const ay = cy + Math.sin(a) * spread * .44;
        arrow(ax, ay, a + Math.PI / 2 * direction, '#4ade80', .65);
      }
      ctx.fillStyle = direction > 0 ? '#ef4444' : '#3b82f6'; ctx.fillRect(cx - 56, cy - 24, 56, 48);
      ctx.fillStyle = direction > 0 ? '#3b82f6' : '#ef4444'; ctx.fillRect(cx, cy - 24, 56, 48);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.strokeRect(cx - 56, cy - 24, 112, 48);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '800 17px sans-serif';
      ctx.fillText(direction > 0 ? 'N' : 'S', cx - 28, cy + 6); ctx.fillText(direction > 0 ? 'S' : 'N', cx + 28, cy + 6);
    }

    function drawFaraday(width, height, power) {
      const cx = width * .56, cy = height * .54;
      const magnetX = width * .23 + Math.sin(phase * .025) * 22 * power * direction;
      ctx.strokeStyle = 'rgba(251,191,36,.8)'; ctx.lineWidth = 3;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath(); ctx.ellipse(cx + i * 8, cy, 22, 78, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#ef4444'; ctx.fillRect(magnetX - 42, cy - 20, 42, 40);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(magnetX, cy - 20, 42, 40);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '800 14px sans-serif';
      ctx.fillText('N', magnetX - 21, cy + 5); ctx.fillText('S', magnetX + 21, cy + 5);
      ctx.strokeStyle = 'rgba(96,165,250,.75)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const r = 38 + i * 23;
        ctx.beginPath(); ctx.ellipse(cx, cy, r * .35, r, 0, 0, Math.PI * 2); ctx.stroke();
        const a = phase * .035 * direction + i;
        arrow(cx + Math.cos(a) * r * .35, cy + Math.sin(a) * r, a + Math.PI / 2, '#60a5fa', .62);
      }
      ctx.fillStyle = 'rgba(226,232,240,.65)'; ctx.font = '700 10px sans-serif';
      ctx.fillText('CHANGING B', magnetX, cy + 43); ctx.fillText('INDUCED E', cx, cy + 103);
    }

    function drawAmpere(width, height, power) {
      const cx = width * .5, cy = height * .55;
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(cx, 68); ctx.lineTo(cx, height - 45); ctx.stroke();
      ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2;
      for (let i = 1; i <= 5; i++) {
        const r = 23 + i * 24;
        ctx.globalAlpha = 1 - i * .11;
        ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .42, 0, 0, Math.PI * 2); ctx.stroke();
        const a = phase * .04 * direction + i * .8;
        arrow(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .42, a + Math.PI / 2 * direction, '#7dd3fc', .7);
      }
      ctx.globalAlpha = 1;
      const currentDir = direction > 0 ? -1 : 1;
      arrow(cx, cy + currentDir * 78, currentDir < 0 ? -Math.PI / 2 : Math.PI / 2, '#fbbf24', 1.1);
      ctx.fillStyle = '#fbbf24'; ctx.textAlign = 'center'; ctx.font = '800 11px sans-serif';
      ctx.fillText(direction > 0 ? 'CURRENT ↑' : 'CURRENT ↓', cx, height - 20);
    }

    function draw() {
      const { width, height } = fitCanvas();
      const power = Number(strengthInput.value) / 100;
      const [equation, explanation] = descriptions[mode];
      backdrop(width, height, mode === 'electric' ? 'Electric flux' : mode === 'magnetic' ? 'Closed magnetic loops' : mode === 'faraday' ? 'Electromagnetic induction' : 'Current curls the field', equation);
      if (mode === 'electric') drawElectric(width, height, power);
      if (mode === 'magnetic') drawMagnetic(width, height, power);
      if (mode === 'faraday') drawFaraday(width, height, power);
      if (mode === 'ampere') drawAmpere(width, height, power);
      note.innerHTML = '<strong>' + equation + '</strong><br>' + explanation;
      if (!jcmReducedMotion) phase += .8;
      SimKit.frame('#jcm-field-canvas', draw);
    }

    document.querySelectorAll('[data-field-mode]').forEach(button => {
      button.addEventListener('click', () => {
        mode = button.dataset.fieldMode;
        document.querySelectorAll('[data-field-mode]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      });
    });
    strengthInput.addEventListener('input', () => { strengthValue.textContent = strengthInput.value + '%'; });
    directionButton.addEventListener('click', () => {
      direction *= -1;
      directionButton.textContent = direction > 0 ? 'Reverse source' : 'Restore direction';
    });
    draw();
  })();

  // ── RGB Colour Reconstruction ─────────────────────────────────────────────
  (function() {
    const lab = document.getElementById('jcm-rgb-lab');
    const channels = ['red', 'green', 'blue'];
    function update() {
      const values = channels.map(channel => Number(document.getElementById('jcm-' + channel).value));
      lab.style.setProperty('--mix-r', values[0]);
      lab.style.setProperty('--mix-g', values[1]);
      lab.style.setProperty('--mix-b', values[2]);
      channels.forEach((channel, i) => { document.getElementById('jcm-' + channel + '-val').textContent = values[i]; });
      document.getElementById('jcm-rgb-hex').textContent = '#' + values.map(value => value.toString(16).padStart(2, '0')).join('').toUpperCase();
    }
    channels.forEach(channel => document.getElementById('jcm-' + channel).addEventListener('input', update));
    document.querySelectorAll('[data-rgb]').forEach(button => {
      button.addEventListener('click', () => {
        button.dataset.rgb.split(',').forEach((value, i) => { document.getElementById('jcm-' + channels[i]).value = value; });
        update();
      });
    });
    update();
  })();

  // ── Maxwell–Boltzmann Molecular Lab ───────────────────────────────────────
  (function() {
    const canvas = document.getElementById('jcm-gas-canvas');
    const ctx = canvas.getContext('2d');
    const tempInput = document.getElementById('jcm-temp');
    const countInput = document.getElementById('jcm-particles');
    const toggle = document.getElementById('jcm-gas-toggle');
    let particles = [];
    let paused = jcmReducedMotion;

    function newParticle(width, height) {
      const angle = Math.random() * Math.PI * 2;
      const speedFactor = .35 + Math.sqrt(-2 * Math.log(Math.max(.01, Math.random()))) * .48;
      return { x: 12 + Math.random() * Math.max(20, width - 24), y: 60 + Math.random() * Math.max(20, height - 84), angle, speedFactor };
    }
    function syncParticles(width, height) {
      const wanted = Number(countInput.value);
      while (particles.length < wanted) particles.push(newParticle(width * .68, height));
      if (particles.length > wanted) particles.length = wanted;
    }
    function fitCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(320, Math.round(rect.width));
      const height = Math.max(280, Math.round(rect.height));
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr; canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    }
    function speedColor(speed) {
      if (speed < .85) return '#38bdf8';
      if (speed < 1.45) return '#fbbf24';
      return '#fb7185';
    }
    function draw() {
      const { width, height } = fitCanvas();
      const chamberW = width * .68;
      const temp = Number(tempInput.value);
      const tempScale = Math.sqrt(temp / 300);
      syncParticles(chamberW, height);
      ctx.fillStyle = '#06101f'; ctx.fillRect(0, 0, width, height);
      const heatGlow = ctx.createRadialGradient(chamberW * .45, height * .55, 0, chamberW * .45, height * .55, chamberW * .65);
      heatGlow.addColorStop(0, `rgba(249,115,22,${.04 + temp / 12000})`);
      heatGlow.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = heatGlow; ctx.fillRect(0, 0, chamberW, height);
      ctx.strokeStyle = 'rgba(148,163,184,.25)'; ctx.strokeRect(8, 54, chamberW - 16, height - 76);
      ctx.fillStyle = 'rgba(226,232,240,.55)'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('MOLECULAR CHAMBER', 12, 24); ctx.fillText('LIVE SPEED DISTRIBUTION', chamberW + 12, 24);

      particles.forEach(particle => {
        const speed = particle.speedFactor * tempScale;
        if (!paused) {
          particle.x += Math.cos(particle.angle) * speed * 1.18;
          particle.y += Math.sin(particle.angle) * speed * 1.18;
          if (particle.x < 13 || particle.x > chamberW - 13) { particle.angle = Math.PI - particle.angle; particle.x = Math.max(13, Math.min(chamberW - 13, particle.x)); }
          if (particle.y < 59 || particle.y > height - 27) { particle.angle = -particle.angle; particle.y = Math.max(59, Math.min(height - 27, particle.y)); }
        }
        const color = speedColor(speed);
        ctx.shadowColor = color; ctx.shadowBlur = 7;
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(particle.x, particle.y, 2.4 + Math.min(speed, 2), 0, Math.PI * 2); ctx.fill();
      });
      ctx.shadowBlur = 0;

      const bins = Array(10).fill(0);
      particles.forEach(particle => { bins[Math.min(9, Math.floor(particle.speedFactor * tempScale / 2.8 * 10))]++; });
      const plotX = chamberW + 13, plotY = 55, plotW = width - plotX - 12, plotH = height - 83;
      const maxBin = Math.max(...bins, 1);
      bins.forEach((count, i) => {
        const barW = plotW / bins.length - 2;
        const barH = count / maxBin * (plotH - 24);
        const speed = (i + .5) / bins.length * 2.8;
        ctx.fillStyle = speedColor(speed);
        ctx.globalAlpha = .78;
        ctx.fillRect(plotX + i * plotW / bins.length, plotY + plotH - barH, barW, barH);
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(148,163,184,.35)'; ctx.beginPath(); ctx.moveTo(plotX, plotY + plotH); ctx.lineTo(width - 10, plotY + plotH); ctx.stroke();
      ctx.fillStyle = 'rgba(226,232,240,.5)'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('molecular speed →', plotX + plotW / 2, height - 10);
      SimKit.frame('#jcm-gas-canvas', draw);
    }
    function updateReadouts() {
      const temp = Number(tempInput.value);
      document.getElementById('jcm-temp-val').textContent = temp + ' K';
      document.getElementById('jcm-temp-stat').textContent = temp + ' K';
      document.getElementById('jcm-speed-stat').textContent = Math.sqrt(temp / 300).toFixed(2) + '×';
      document.getElementById('jcm-particles-val').textContent = countInput.value;
    }
    tempInput.addEventListener('input', updateReadouts);
    countInput.addEventListener('input', updateReadouts);
    toggle.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.textContent = paused ? 'Resume molecules' : 'Pause molecules';
    });
    if (paused) { toggle.setAttribute('aria-pressed', 'true'); toggle.textContent = 'Resume molecules'; }
    updateReadouts();
    draw();
  })();

  // ── EM Wave Canvas Simulator ──────────────────────────────────────────────
  (function() {
    const canvas = document.getElementById('jcm-canvas');
    const ctx    = canvas.getContext('2d');
    let phase    = 0;

    const BANDS = [
      { min: 0,  max: 15,  name: 'Radio Waves',   color: '#ef4444', f0: 3e3,    f1: 3e9 },
      { min: 15, max: 30,  name: 'Microwaves',    color: '#f97316', f0: 3e9,    f1: 3e11 },
      { min: 30, max: 45,  name: 'Infrared',      color: '#f59e0b', f0: 3e11,   f1: 4.3e14 },
      { min: 45, max: 55,  name: 'Visible Light', color: '#ffffff', f0: 4.3e14, f1: 7.5e14 },
      { min: 55, max: 70,  name: 'Ultraviolet',   color: '#a78bfa', f0: 7.5e14, f1: 3e16 },
      { min: 70, max: 85,  name: 'X-Rays',        color: '#22d3ee', f0: 3e16,   f1: 3e19 },
      { min: 85, max: 101, name: 'Gamma Rays',    color: '#4ade80', f0: 3e19,   f1: 3e22 }
    ];

    function getSlider()  { return parseInt(document.getElementById('jcm-freq-slider').value); }
    function getAmp()     { return parseInt(document.getElementById('jcm-amp-slider').value) / 10; }

    function getBand() {
      const s = getSlider();
      return BANDS.find(b => s >= b.min && s < b.max) || BANDS[BANDS.length - 1];
    }

    function getFreqHz() {
      const band = getBand();
      const t = Math.max(0, Math.min(1, (getSlider() - band.min) / (band.max - band.min)));
      return Math.pow(10, Math.log10(band.f0) + t * (Math.log10(band.f1) - Math.log10(band.f0)));
    }
    function formatFrequency(hz) {
      if (hz >= 1e18) return (hz / 1e18).toFixed(hz < 1e19 ? 1 : 0) + ' EHz';
      if (hz >= 1e15) return (hz / 1e15).toFixed(hz < 1e16 ? 1 : 0) + ' PHz';
      if (hz >= 1e12) return (hz / 1e12).toFixed(hz < 1e13 ? 1 : 0) + ' THz';
      if (hz >= 1e9) return (hz / 1e9).toFixed(hz < 1e10 ? 1 : 0) + ' GHz';
      if (hz >= 1e6) return (hz / 1e6).toFixed(hz < 1e7 ? 1 : 0) + ' MHz';
      return (hz / 1e3).toFixed(hz < 1e4 ? 1 : 0) + ' kHz';
    }
    function formatWavelength(metres) {
      if (metres >= 1e3) return (metres / 1e3).toFixed(metres < 1e4 ? 1 : 0) + ' km';
      if (metres >= 1) return metres.toFixed(metres < 10 ? 2 : 0) + ' m';
      if (metres >= 1e-3) return (metres * 1e3).toFixed(metres < 1e-2 ? 2 : 0) + ' mm';
      if (metres >= 1e-6) return (metres * 1e6).toFixed(metres < 1e-5 ? 1 : 0) + ' μm';
      if (metres >= 1e-9) return Math.round(metres * 1e9) + ' nm';
      return (metres * 1e12).toFixed(metres < 1e-11 ? 2 : 1) + ' pm';
    }

    function visualCycles() { return 1 + (getSlider() / 100) * 7; }

    function draw() {
      const W  = canvas.offsetWidth || 600;
      canvas.width  = W;
      canvas.height = 320;
      const H  = 320;
      const CY = H / 2;
      const amp   = getAmp() * (H * 0.28);
      const band  = getBand();
      const cycles = visualCycles();

      // Background
      ctx.fillStyle = '#060d1f';
      ctx.fillRect(0, 0, W, H);

      // Visible light tint
      if (getSlider() >= 45 && getSlider() < 55) {
        const t = (getSlider() - 45) / 10;
        const hue = 0 + t * 270;
        ctx.fillStyle = `hsla(${hue}, 80%, 40%, 0.12)`;
        ctx.fillRect(0, 0, W, H);
      }

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Propagation axis
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.moveTo(0, CY); ctx.lineTo(W, CY); ctx.stroke();
      ctx.setLineDash([]);

      const eColor = (getSlider() >= 45 && getSlider() < 55)
        ? `hsl(${0 + ((getSlider() - 45) / 10) * 270}, 90%, 65%)`
        : '#60a5fa';

      // E field wave (vertical plane)
      ctx.beginPath();
      ctx.strokeStyle = eColor;
      ctx.lineWidth = 2.5;
      for (let px = 0; px <= W; px += 2) {
        const angle = (px / W) * cycles * Math.PI * 2 - phase;
        const y = CY - Math.sin(angle) * amp;
        if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
      }
      ctx.stroke();

      // E field arrowheads (every half wavelength)
      const halfWaveW = W / (cycles * 2);
      ctx.fillStyle = eColor;
      for (let i = 0; i < cycles * 2; i++) {
        const px    = (i + 0.5) * halfWaveW;
        const angle = (px / W) * cycles * Math.PI * 2 - phase;
        const y     = CY - Math.sin(angle) * amp;
        const dy    = -Math.cos(angle) * amp * 0.25;
        ctx.beginPath();
        const dir = dy > 0 ? 1 : -1;
        ctx.moveTo(px, y);
        ctx.lineTo(px - 5, y - dir * 8);
        ctx.lineTo(px + 5, y - dir * 8);
        ctx.closePath();
        ctx.fill();
      }

      // B field wave (horizontal plane, compressed to simulate depth)
      ctx.beginPath();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      const bScale = 0.45;
      for (let px = 0; px <= W; px += 2) {
        const angle = (px / W) * cycles * Math.PI * 2 - phase;
        const y = CY - Math.sin(angle) * amp * bScale;
        if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
      }
      ctx.stroke();

      // Crest dotted lines
      ctx.strokeStyle = 'rgba(96,165,250,0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      const waveW = W / cycles;
      for (let i = 0; i <= cycles; i++) {
        const crestX = ((i - phase / (Math.PI * 2)) * waveW + W * 2) % W;
        if (crestX > 0 && crestX < W) {
          ctx.beginPath(); ctx.moveTo(crestX, CY - amp); ctx.lineTo(crestX, CY + amp); ctx.stroke();
        }
      }
      ctx.setLineDash([]);

      // Legend
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = eColor;
      ctx.textAlign = 'left';
      ctx.fillText('E field (electric)', 12, 20);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('B field (magnetic)', 12, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '10px sans-serif';
      ctx.fillText('→ propagation direction', 12, 52);

      // Band name (top right)
      ctx.textAlign = 'right';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = band.color;
      ctx.shadowColor = band.color;
      ctx.shadowBlur = 10;
      ctx.fillText(band.name, W - 14, 28);
      ctx.shadowBlur = 0;

      // Speed label (bottom right)
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText('c = 3×10⁸ m/s', W - 14, H - 12);

      // Update readouts
      document.getElementById('jcm-r-band').textContent   = band.name;
      document.getElementById('jcm-r-lambda').textContent = formatWavelength(299792458 / getFreqHz());
      document.getElementById('jcm-r-freq').textContent   = formatFrequency(getFreqHz());

      if (!jcmReducedMotion) phase += 0.04;
      SimKit.frame('#jcm-canvas', draw);
    }

    // Slider listeners
    document.getElementById('jcm-freq-slider').addEventListener('input', function() {
      document.getElementById('jcm-freq-val').textContent = getBand().name;
    });
    document.getElementById('jcm-amp-slider').addEventListener('input', function() {
      document.getElementById('jcm-amp-val').textContent = this.value;
    });

    // Presets
    window.jcmPreset = function(val) {
      document.getElementById('jcm-freq-slider').value = val;
      document.getElementById('jcm-freq-val').textContent = getBand().name;
    };

    draw();
  })();

})();
