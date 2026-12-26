// Euler's Number: compound interest, slope and area labs.
// Loaded by lessons/mathematics/advanced-and-calculus/eulers-number.html
(function () {
  const E = Math.E;

  function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width, 240);
    const h = Math.max(rect.height, 200);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // ── Lab 1: compound interest ─────────────────────────────────
  const compoundCanvas = document.getElementById('en-compound-canvas');
  const compoundSlider = document.getElementById('en-compound-slider');
  const compoundNLabel = document.getElementById('en-compound-n-label');
  const compoundValue = document.getElementById('en-compound-value');
  const compoundDiff = document.getElementById('en-compound-diff');
  const compoundBadge = document.getElementById('en-compound-badge');
  const compoundSteps = [
    { n: 1, label: '1 (yearly)' },
    { n: 2, label: '2 (half-yearly)' },
    { n: 4, label: '4 (quarterly)' },
    { n: 12, label: '12 (monthly)' },
    { n: 52, label: '52 (weekly)' },
    { n: 365, label: '365 (daily)' },
    { n: 8760, label: '8,760 (hourly)' },
    { n: 1000000, label: '1,000,000 (near-continuous)' }
  ];

  function drawCompound(activeIndex) {
    const { ctx, w, h } = setupCanvas(compoundCanvas);
    ctx.clearRect(0, 0, w, h);
    const pad = { l: 34, r: 12, t: 14, b: 30 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const maxVal = E * 1.06;
    const baseline = pad.t + plotH;

    function yFor(v) { return baseline - (v / maxVal) * plotH; }

    // gridlines
    ctx.strokeStyle = 'rgba(234,243,255,0.12)';
    ctx.lineWidth = 1;
    [2.0, 2.2, 2.4, 2.6, 2.71828].forEach((v) => {
      const y = yFor(v);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
    });

    // e reference line
    ctx.strokeStyle = '#ff9f0a';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    const eY = yFor(E);
    ctx.beginPath(); ctx.moveTo(pad.l, eY); ctx.lineTo(w - pad.r, eY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff9f0a';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText('e ≈ 2.71828', pad.l + 4, eY - 5);

    // bars up to and including activeIndex
    const barCount = activeIndex + 1;
    const barGap = 8;
    const barW = (plotW - barGap * (barCount - 1 || 0)) / Math.max(barCount, 1) * (compoundSteps.length / barCount > 3 ? 1 : 1);
    const slotW = plotW / compoundSteps.length;

    for (let i = 0; i < barCount; i++) {
      const n = compoundSteps[i].n;
      const v = Math.pow(1 + 1 / n, n);
      const x = pad.l + i * slotW + slotW * 0.18;
      const bw = slotW * 0.64;
      const y = yFor(v);
      const isActive = i === activeIndex;
      ctx.fillStyle = isActive ? '#7ac4ff' : 'rgba(122,196,255,0.45)';
      ctx.fillRect(x, y, bw, baseline - y);
    }

    // axis
    ctx.strokeStyle = 'rgba(234,243,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, baseline); ctx.lineTo(w - pad.r, baseline); ctx.stroke();
  }

  function updateCompound() {
    const idx = parseInt(compoundSlider.value, 10);
    const step = compoundSteps[idx];
    const v = Math.pow(1 + 1 / step.n, step.n);
    compoundNLabel.textContent = step.label;
    compoundValue.textContent = v.toFixed(5);
    compoundDiff.textContent = (E - v).toFixed(5);
    compoundBadge.classList.toggle('visible', idx === compoundSteps.length - 1);
    drawCompound(idx);

    const pVal = document.getElementById('en-p-val');
    if (pVal) pVal.textContent = v.toFixed(4);
    const pDiff = document.getElementById('en-p-diff');
    if (pDiff) pDiff.textContent = (E - v).toFixed(4);
    const pN = document.getElementById('en-p-n');
    if (pN) pN.textContent = step.label;
  }
  compoundSlider.addEventListener('input', updateCompound);

  document.querySelectorAll('.en-panel-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const stepIdx = parseInt(btn.getAttribute('data-step'), 10);
      if (!isNaN(stepIdx)) {
        compoundSlider.value = stepIdx;
        updateCompound();
      }
    });
  });

  // ── Lab 2: tangent slope matcher ─────────────────────────────
  const slopeCanvas = document.getElementById('en-slope-canvas');
  const slopeSlider = document.getElementById('en-slope-slider');
  const slopeBLabel = document.getElementById('en-slope-b-label');
  const slopeValue = document.getElementById('en-slope-value');
  const slopeFn = document.getElementById('en-slope-fn');
  const slopeBadge = document.getElementById('en-slope-badge');

  function drawSlope(b) {
    const { ctx, w, h } = setupCanvas(slopeCanvas);
    ctx.clearRect(0, 0, w, h);
    const pad = { l: 30, r: 12, t: 14, b: 24 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const xMin = -2, xMax = 2;
    const yMin = 0, yMax = Math.pow(4, 2) * 1.05;

    function xFor(x) { return pad.l + ((x - xMin) / (xMax - xMin)) * plotW; }
    function yFor(y) { return pad.t + plotH - ((y - yMin) / (yMax - yMin)) * plotH; }

    // gridlines
    ctx.strokeStyle = 'rgba(234,243,255,0.1)';
    ctx.lineWidth = 1;
    for (let gx = -2; gx <= 2; gx++) {
      const x = xFor(gx);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + plotH); ctx.stroke();
    }
    // x axis at y=0
    ctx.strokeStyle = 'rgba(234,243,255,0.3)';
    ctx.beginPath(); ctx.moveTo(pad.l, yFor(0)); ctx.lineTo(pad.l + plotW, yFor(0)); ctx.stroke();

    // curve
    ctx.strokeStyle = '#7ac4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = xMin + (i / 200) * (xMax - xMin);
      const y = Math.min(Math.pow(b, x), yMax);
      const px = xFor(x), py = yFor(y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // point at x=0
    const slope = Math.log(b);
    const y0 = 1;
    const p0x = xFor(0), p0y = yFor(y0);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p0x, p0y, 3.5, 0, Math.PI * 2); ctx.fill();

    // tangent line: y = 1 + slope*(x-0)
    ctx.strokeStyle = '#ff375f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const tx1 = -1.4, tx2 = 1.4;
    ctx.moveTo(xFor(tx1), yFor(Math.max(0, 1 + slope * tx1)));
    ctx.lineTo(xFor(tx2), yFor(Math.max(0, 1 + slope * tx2)));
    ctx.stroke();
  }

  function updateSlope() {
    const b = parseFloat(slopeSlider.value);
    slopeBLabel.textContent = b.toFixed(2);
    const slope = Math.log(b);
    slopeValue.textContent = 'ln(' + b.toFixed(2) + ') = ' + slope.toFixed(3);
    slopeFn.textContent = 'y = ' + b.toFixed(2) + 'ˣ';
    slopeBadge.classList.toggle('visible', Math.abs(b - E) < 0.03);
    drawSlope(b);
  }
  slopeSlider.addEventListener('input', updateSlope);

  // ── Lab 3: area under 1/x ────────────────────────────────────
  const areaCanvas = document.getElementById('en-area-canvas');
  const areaSlider = document.getElementById('en-area-slider');
  const areaBLabel = document.getElementById('en-area-b-label');
  const areaValue = document.getElementById('en-area-value');
  const areaBadge = document.getElementById('en-area-badge');

  function integralOneOverX(b) {
    if (b <= 1) return 0;
    const steps = 800;
    const dx = (b - 1) / steps;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      const x0 = 1 + i * dx;
      const x1 = x0 + dx;
      sum += 0.5 * (1 / x0 + 1 / x1) * dx;
    }
    return sum;
  }

  function drawArea(b) {
    const { ctx, w, h } = setupCanvas(areaCanvas);
    ctx.clearRect(0, 0, w, h);
    const pad = { l: 30, r: 12, t: 14, b: 24 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const xMin = 0.4, xMax = 4.2;
    const yMin = 0, yMax = 1 / xMin;

    function xFor(x) { return pad.l + ((x - xMin) / (xMax - xMin)) * plotW; }
    function yFor(y) { return pad.t + plotH - ((y - yMin) / (yMax - yMin)) * plotH; }

    // shaded area from 1 to b
    ctx.fillStyle = 'rgba(122,196,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(xFor(1), yFor(0));
    for (let i = 0; i <= 100; i++) {
      const x = 1 + (i / 100) * (b - 1);
      ctx.lineTo(xFor(x), yFor(1 / x));
    }
    ctx.lineTo(xFor(b), yFor(0));
    ctx.closePath();
    ctx.fill();

    // curve
    ctx.strokeStyle = '#7ac4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = xMin + (i / 200) * (xMax - xMin);
      const px = xFor(x), py = yFor(1 / x);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // x axis
    ctx.strokeStyle = 'rgba(234,243,255,0.3)';
    ctx.beginPath(); ctx.moveTo(pad.l, yFor(0)); ctx.lineTo(pad.l + plotW, yFor(0)); ctx.stroke();
  }

  function updateArea() {
    const b = parseFloat(areaSlider.value);
    areaBLabel.textContent = b.toFixed(2);
    const area = integralOneOverX(b);
    areaValue.textContent = area.toFixed(3);
    areaBadge.classList.toggle('visible', Math.abs(b - E) < 0.03);
    drawArea(b);
  }
  areaSlider.addEventListener('input', updateArea);

  // ── Quick check ───────────────────────────────────────────────
  document.querySelectorAll('.en-quiz-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const correct = btn.dataset.correct === 'true';
      document.querySelectorAll('.en-quiz-btn').forEach((b) => b.classList.remove('right', 'wrong'));
      const feedback = document.getElementById('en-quiz-feedback');
      if (correct) {
        btn.classList.add('right');
        feedback.textContent = '✓ Correct — 𝑒 is the only base where the curve’s slope matches its height at every point.';
        feedback.style.color = '#1a7a2e';
      } else {
        btn.classList.add('wrong');
        feedback.textContent = '✗ Not quite — try again.';
        feedback.style.color = '#c0392b';
      }
    });
  });

  // ── Practice problems ────────────────────────────────────────
  window.enCheck = function (num, correct, tol) {
    const input = document.getElementById('eans-' + num);
    const fb = document.getElementById('efb-' + num);
    const hint = document.getElementById('ehint-' + num);
    const val = parseFloat(input.value);

    fb.className = 'en-feedback';
    if (isNaN(val)) {
      fb.textContent = 'Enter a number.';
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

  function resizeAll() {
    updateCompound();
    updateSlope();
    updateArea();
  }
  window.addEventListener('resize', resizeAll);
  resizeAll();
})();
