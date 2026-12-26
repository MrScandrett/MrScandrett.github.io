// Pi: the rolling circle, polygons, slices and digit search.
// Loaded by lessons/mathematics/geometry-and-trigonometry/pi.html
(function () {
  const PI = Math.PI;
  const earthDiameterKm = 12742;
  const piDigits = window.PI_DIGITS_100K || '3.14159265358979323846264338327950288419716939937510';
  const digitString = piDigits.slice(2);

  const rollSlider = document.getElementById('pi-roll-slider');
  const diameterSlider = document.getElementById('pi-diameter-slider');
  const polySlider = document.getElementById('pi-poly-slider');
  const sliceSlider = document.getElementById('pi-slice-slider');
  const panelRoll = document.getElementById('pi-panel-roll');
  const panelDiameter = document.getElementById('pi-panel-diameter');
  const panelPoly = document.getElementById('pi-panel-poly');
  const panelSlices = document.getElementById('pi-panel-slices');

  const rollStage = document.querySelector('.pi-roll-stage');
  const ruler = document.getElementById('pi-ruler');
  const roller = document.getElementById('pi-roller');
  const rollerWrap = document.getElementById('pi-roller-wrap');
  const rollerLabel = document.getElementById('pi-roller-label');
  const rollLine = document.getElementById('pi-roll-line');
  const rollOrigin = document.getElementById('pi-roll-origin');
  const rollMarker = document.getElementById('pi-roll-marker');
  const ratioHud = document.getElementById('pi-ratio-hud');
  const autoRollButton = document.getElementById('pi-auto-roll');
  const motionState = document.getElementById('pi-motion-state');
  const contactStatus = document.getElementById('pi-contact-status');
  let rollAnimationFrame = null;
  let isAutoRolling = false;

  const polyCanvas = document.getElementById('pi-poly-canvas');
  let polyCtx, polyW = 480, polyH = 220;
  const polyStage = SimKit.canvas2d(polyCanvas, { height: 220, onResize: function (rCtx, w, h) {
    polyCtx = rCtx; polyW = w; polyH = h;
    drawPolygon();
  } });
  const sliceCanvas = document.getElementById('pi-slice-canvas');
  let sliceCtx, sliceW = 480, sliceCanvasH = 220;
  const sliceStage = SimKit.canvas2d(sliceCanvas, { height: 220, onResize: function (rCtx, w, h) {
    sliceCtx = rCtx; sliceW = w; sliceCanvasH = h;
    drawSlices();
  } });

  const digitsDisplay = document.getElementById('pi-digits-display');
  const digitQuery = document.getElementById('pi-digit-query');
  const digitResult = document.getElementById('pi-digit-result');

  function formatNumber(value, decimals = 5) {
    return Number(value).toFixed(decimals);
  }

  function escapeHtml(value) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function updateRolling() {
    const progress = Number(rollSlider.value) / 100;
    const diameter = Number(diameterSlider.value) / 100;
    const circumference = PI * diameter;
    const area = PI * Math.pow(diameter / 2, 2);
    const rulerWidth = Math.max(240, ruler.clientWidth);
    const horizontalScale = (rulerWidth - 28) / (PI * 2 + 1);
    const verticalScale = Math.max(28, (ruler.offsetTop - 18) / 2);
    const pxPerUnit = Math.max(28, Math.min(horizontalScale, verticalScale));
    const visualDiameter = diameter * pxPerUnit;
    const startPx = 12 + visualDiameter / 2;
    const fullDistancePx = circumference * pxPerUnit;
    const currentDistancePx = fullDistancePx * progress;
    const leftPx = startPx + currentDistancePx;
    const rotation = progress * 360;

    ruler.style.setProperty('--unit-px', `${pxPerUnit}px`);
    rollerWrap.style.setProperty('--wheel-d', `${visualDiameter}px`);
    roller.style.width = visualDiameter + 'px';
    roller.style.height = visualDiameter + 'px';
    roller.style.left = (-visualDiameter / 2) + 'px';
    roller.style.transform = `rotate(${rotation}deg)`;
    rollerWrap.style.left = leftPx + 'px';
    rollLine.style.left = startPx + 'px';
    rollLine.style.width = currentDistancePx + 'px';
    rollOrigin.style.left = startPx + 'px';
    rollMarker.style.left = (startPx + fullDistancePx) + 'px';
    rollerLabel.textContent = `d = ${formatNumber(diameter, 2)}`;
    rollSlider.setAttribute('aria-valuetext', `${Math.round(progress * 100)} percent of one revolution`);

    if (isAutoRolling) {
      rollStage.classList.add('is-rolling');
      contactStatus.textContent = '● ROLLING · NO SLIP';
      motionState.textContent = 'Rolling';
    } else if (progress >= 1) {
      rollStage.classList.remove('is-rolling');
      contactStatus.textContent = '● 1 TURN COMPLETE';
      motionState.textContent = 'Complete';
    } else if (progress > 0) {
      rollStage.classList.remove('is-rolling');
      contactStatus.textContent = '● MEASURING';
      motionState.textContent = 'Paused';
    } else {
      rollStage.classList.remove('is-rolling');
      contactStatus.textContent = '● AT REST';
      motionState.textContent = 'Ready';
    }

    document.getElementById('pi-roll-val').textContent = `${Math.round(progress * 100)}%`;
    document.getElementById('pi-diameter-val').textContent = formatNumber(diameter, 2);
    document.getElementById('pi-ratio-hud').textContent = formatNumber(circumference / diameter, 5);
    document.getElementById('pi-stat-d').textContent = formatNumber(diameter, 2);
    document.getElementById('pi-stat-c').textContent = formatNumber(circumference, 5);
    document.getElementById('pi-stat-turn').textContent = formatNumber(circumference * progress, 5);
    document.getElementById('pi-stat-a').textContent = formatNumber(area, 5);

    document.getElementById('pi-panel-roll-val').textContent = `${Math.round(progress * 100)}%`;
    document.getElementById('pi-panel-diameter-val').textContent = formatNumber(diameter, 2);
    document.getElementById('pi-panel-diam').textContent = formatNumber(diameter, 2);
    document.getElementById('pi-panel-circ').textContent = formatNumber(circumference, 5);
    document.getElementById('pi-panel-ratio').textContent = formatNumber(circumference / diameter, 5);
  }

  function drawPolygon() {
    const n = Number(polySlider.value);
    const width = polyW;
    const height = polyH;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.22;
    const innerPi = n * Math.sin(Math.PI / n);
    const outerPi = n * Math.tan(Math.PI / n);
    const outerRadius = radius / Math.cos(Math.PI / n);
    const gap = outerPi - innerPi;

    polyCtx.clearRect(0, 0, width, height);
    polyCtx.fillStyle = '#08101d';
    polyCtx.fillRect(0, 0, width, height);

    polyCtx.strokeStyle = '#d7c6a2';
    polyCtx.lineWidth = 1.4;
    polyCtx.beginPath();
    polyCtx.arc(cx, cy, radius, 0, PI * 2);
    polyCtx.stroke();

    polyCtx.strokeStyle = '#d69a4a';
    polyCtx.lineWidth = 1.7;
    polyCtx.beginPath();
    for (let i = 0; i <= n; i += 1) {
      const angle = -PI / 2 + Math.PI / n + (i / n) * PI * 2;
      const x = cx + Math.cos(angle) * outerRadius;
      const y = cy + Math.sin(angle) * outerRadius;
      if (i === 0) polyCtx.moveTo(x, y);
      else polyCtx.lineTo(x, y);
    }
    polyCtx.stroke();

    polyCtx.strokeStyle = '#10b981';
    polyCtx.lineWidth = 2.3;
    polyCtx.beginPath();
    for (let i = 0; i <= n; i += 1) {
      const angle = -PI / 2 + (i / n) * PI * 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) polyCtx.moveTo(x, y);
      else polyCtx.lineTo(x, y);
    }
    polyCtx.stroke();

    polyCtx.fillStyle = '#cbd5e1';
    polyCtx.font = '600 14px "IBM Plex Mono", monospace';
    polyCtx.fillText(`n = ${n}`, 18, 24);
    polyCtx.fillStyle = '#6ee7b7';
    polyCtx.fillText(`inner  ${innerPi.toFixed(5)}`, 18, 44);
    polyCtx.fillStyle = '#f6c477';
    polyCtx.fillText(`outer  ${outerPi.toFixed(5)}`, 18, 64);
    polyCtx.fillStyle = '#e2e8f0';
    polyCtx.fillText('inner < π < outer', 18, height - 18);

    document.getElementById('pi-poly-count').textContent = n;
    document.getElementById('pi-poly-approx').textContent = innerPi.toFixed(5);
    document.getElementById('pi-poly-upper').textContent = outerPi.toFixed(5);
    document.getElementById('pi-poly-error').textContent = gap.toFixed(5);
    document.getElementById('pi-panel-poly-val').textContent = n;
    document.getElementById('pi-panel-poly-approx').textContent = innerPi.toFixed(5);
  }

  function drawSlices() {
    const slices = Number(sliceSlider.value);
    const width = sliceW;
    const height = sliceCanvasH;
    const leftCx = width * 0.27;
    const leftCy = height * 0.54;
    const radius = Math.min(width, height) * 0.22;
    const rectX = width * 0.56;
    const rectY = height * 0.2;
    const rectW = width * 0.3;
    const rectH = height * 0.54;
    const sliceH = rectH / slices;

    sliceCtx.clearRect(0, 0, width, height);
    sliceCtx.fillStyle = '#08101d';
    sliceCtx.fillRect(0, 0, width, height);

    for (let i = 0; i < slices; i += 1) {
      const start = -PI / 2 + (i / slices) * PI * 2;
      const end = start + (PI * 2) / slices;
      sliceCtx.beginPath();
      sliceCtx.moveTo(leftCx, leftCy);
      sliceCtx.arc(leftCx, leftCy, radius, start, end);
      sliceCtx.closePath();
      sliceCtx.fillStyle = i % 2 === 0 ? 'rgba(249,115,22,0.82)' : 'rgba(250,204,21,0.82)';
      sliceCtx.fill();

      const y = rectY + i * sliceH;
      const direction = i % 2 === 0 ? 1 : -1;
      sliceCtx.beginPath();
      if (direction > 0) {
        sliceCtx.moveTo(rectX, y + sliceH);
        sliceCtx.lineTo(rectX + rectW, y + sliceH);
        sliceCtx.lineTo(rectX + rectW - radius * 0.18, y);
        sliceCtx.lineTo(rectX + radius * 0.18, y);
      } else {
        sliceCtx.moveTo(rectX + radius * 0.18, y + sliceH);
        sliceCtx.lineTo(rectX + rectW - radius * 0.18, y + sliceH);
        sliceCtx.lineTo(rectX + rectW, y);
        sliceCtx.lineTo(rectX, y);
      }
      sliceCtx.closePath();
      sliceCtx.fillStyle = i % 2 === 0 ? 'rgba(249,115,22,0.72)' : 'rgba(250,204,21,0.72)';
      sliceCtx.fill();
    }

    sliceCtx.strokeStyle = 'rgba(148,163,184,0.38)';
    sliceCtx.strokeRect(rectX, rectY, rectW, rectH);
    sliceCtx.fillStyle = '#cbd5e1';
    sliceCtx.font = '600 14px "IBM Plex Mono", monospace';
    sliceCtx.fillText('Circle', 34, 24);
    sliceCtx.fillText('Rearranged slices', rectX, 24);

    document.getElementById('pi-slice-count').textContent = slices;
    document.getElementById('pi-panel-slices-val').textContent = slices;
  }

  function renderDigits(matchIndex = -1, query = '') {
    let start = 0;
    let end = Math.min(digitString.length, 320);
    if (matchIndex >= 0) {
      start = Math.max(0, matchIndex - 30);
      end = Math.min(digitString.length, matchIndex + query.length + 150);
    }
    const segment = digitString.slice(start, end);
    let rendered = '';

    if (start === 0) {
      rendered += '<span class="pi-digit-pi">3</span><span style="color:#af52de;font-weight:800;">.</span>';
    } else {
      rendered += `<span style="color: var(--text-muted, #64748b);">…</span>`;
    }

    if (matchIndex >= 0 && query) {
      const localIndex = matchIndex - start;
      const before = escapeHtml(segment.slice(0, localIndex));
      const hit = escapeHtml(segment.slice(localIndex, localIndex + query.length));
      const after = escapeHtml(segment.slice(localIndex + query.length));
      rendered += `${before}<span class="pi-digit-hi">${hit}</span>${after}`;
    } else {
      rendered += escapeHtml(segment);
    }

    if (end < digitString.length) rendered += `<span style="color: var(--text-muted, #64748b);">…</span>`;
    digitsDisplay.innerHTML = rendered;
  }

  function searchDigits() {
    const query = (digitQuery.value || '').replace(/\D/g, '');
    if (!query) {
      digitResult.textContent = 'Showing the opening digits of π.';
      renderDigits();
      return;
    }
    const matchIndex = digitString.indexOf(query);
    if (matchIndex === -1) {
      digitResult.textContent = `No match for ${query} in the first 100,000 digits loaded here.`;
      renderDigits();
      return;
    }
    digitResult.textContent = `Found ${query} starting at decimal place ${matchIndex + 1}.`;
    renderDigits(matchIndex, query);
  }

  function syncSlider(target, value) {
    if (target && String(target.value) !== String(value)) target.value = value;
  }

  function stopAutoRoll() {
    if (rollAnimationFrame !== null) cancelAnimationFrame(rollAnimationFrame);
    rollAnimationFrame = null;
    isAutoRolling = false;
    const value = Number(rollSlider.value);
    autoRollButton.textContent = value >= 100 ? 'Roll again' : value <= 0 ? 'Roll one turn' : 'Continue roll';
  }

  function startAutoRoll() {
    if (isAutoRolling) {
      stopAutoRoll();
      updateAll();
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      rollSlider.value = 100;
      updateAll();
      autoRollButton.textContent = 'Roll again';
      return;
    }
    if (Number(rollSlider.value) >= 100) rollSlider.value = 0;
    const startValue = Number(rollSlider.value);
    const startTime = performance.now();
    const duration = Math.max(500, 2800 * (1 - startValue / 100));
    isAutoRolling = true;
    autoRollButton.textContent = 'Pause';

    function frame(now) {
      const elapsed = Math.min(1, (now - startTime) / duration);
      rollSlider.value = startValue + (100 - startValue) * elapsed;
      updateAll();
      if (elapsed < 1 && isAutoRolling) {
        rollAnimationFrame = requestAnimationFrame(frame);
      } else {
        rollAnimationFrame = null;
        isAutoRolling = false;
        autoRollButton.textContent = 'Roll again';
        updateAll();
      }
    }

    rollAnimationFrame = requestAnimationFrame(frame);
    updateAll();
  }

  function updateAll() {
    syncSlider(panelRoll, rollSlider.value);
    syncSlider(panelDiameter, diameterSlider.value);
    syncSlider(panelPoly, polySlider.value);
    syncSlider(panelSlices, sliceSlider.value);
    updateRolling();
    drawPolygon();
    drawSlices();
  }

  function resizeCanvases() {
    polyStage.resize();
    sliceStage.resize();
    updateAll();
  }

  document.getElementById('pi-earth-value').textContent =
    `${Math.round(PI * earthDiameterKm).toLocaleString()} km`;

  rollSlider.addEventListener('input', () => { stopAutoRoll(); updateAll(); });
  diameterSlider.addEventListener('input', updateAll);
  polySlider.addEventListener('input', updateAll);
  sliceSlider.addEventListener('input', updateAll);

  panelRoll.addEventListener('input', () => { stopAutoRoll(); rollSlider.value = panelRoll.value; updateAll(); });
  panelDiameter.addEventListener('input', () => { diameterSlider.value = panelDiameter.value; updateAll(); });
  panelPoly.addEventListener('input', () => { polySlider.value = panelPoly.value; updateAll(); });
  panelSlices.addEventListener('input', () => { sliceSlider.value = panelSlices.value; updateAll(); });

  autoRollButton.addEventListener('click', startAutoRoll);
  document.getElementById('pi-reset').addEventListener('click', () => {
    stopAutoRoll();
    rollSlider.value = 0;
    panelRoll.value = 0;
    autoRollButton.textContent = 'Roll one turn';
    updateAll();
  });

  document.getElementById('pi-digit-search').addEventListener('click', searchDigits);
  document.getElementById('pi-digit-clear').addEventListener('click', () => {
    digitQuery.value = '';
    digitResult.textContent = 'Showing the opening digits of π.';
    renderDigits();
  });
  digitQuery.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      searchDigits();
    }
  });

  window.piCheck = function (num, correct, tol) {
    const input = document.getElementById('pans-' + num);
    const fb = document.getElementById('pfb-' + num);
    const hint = document.getElementById('phint-' + num);
    const val = parseFloat(input.value);

    fb.className = 'pi-feedback';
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

  window.addEventListener('resize', resizeCanvases);
  renderDigits();
  resizeCanvases();
})();
