(function () {
  'use strict';
  const canvas = document.getElementById('climate-p3-chart');
  if (!canvas || document.body.classList.contains('campaign')) return;
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('climate-p3-status');
  const hoverEl = document.getElementById('climate-p3-hover');

  const paths = {
    preindustrial: {
      name: 'Pre-industrial reference',
      color: '#9fb7c8',
      tau: 2.2,
      temp: { start: 0.0,  end: 0.15, unc: 0.15 },
      sea:  { start: 0.0,  end: 0.03, unc: 0.04 },
      ph:   { start: 8.18, end: 8.17, unc: 0.02 },
    },
    today: {
      name: 'Current trajectory',
      color: '#ffb454',
      tau: 2.0,
      temp: { start: 1.25, end: 2.7,  unc: 0.45 },
      sea:  { start: 0.22, end: 0.68, unc: 0.16 },
      ph:   { start: 8.06, end: 7.97, unc: 0.03 },
    },
    paris: {
      name: 'Paris-aligned',
      color: '#59d4ff',
      tau: 2.6,
      temp: { start: 1.25, end: 1.55, unc: 0.28 },
      sea:  { start: 0.22, end: 0.42, unc: 0.11 },
      ph:   { start: 8.06, end: 8.05, unc: 0.02 },
    },
    bau: {
      name: 'High emissions',
      color: '#ff667d',
      tau: 1.6,
      temp: { start: 1.25, end: 4.4,  unc: 0.70 },
      sea:  { start: 0.22, end: 1.25, unc: 0.34 },
      ph:   { start: 8.06, end: 7.82, unc: 0.05 },
    },
  };

  let selected = 'today';
  let metric = 'temp'; // 'temp' | 'sea' | 'ph'
  let customLive = null; // { anomaly, seaLevel, oceanPH, ocean, isCustom, label }
  let hoverT = null; // 0..1 across 2020..2100

  function curve(start, end, t, tau) {
    const rate = tau || 2.1;
    const lag = 1 - Math.exp(-t * rate);
    return start + (end - start) * lag;
  }

  function findCrossingYear(start, end, tau, targetVal) {
    if (start >= targetVal || end < targetVal) return null;
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      if (curve(start, end, t, tau) >= targetVal) return 2020 + i;
    }
    return null;
  }

  function getBounds() {
    if (metric === 'sea') {
      let minV = 0;
      let maxV = 1.6;
      if (customLive && customLive.isCustom) {
        if (customLive.seaLevel < 0) minV = Math.max(-15, Math.floor(customLive.seaLevel - 0.5));
        if (customLive.seaLevel > 1.4) maxV = Math.min(15, Math.ceil(customLive.seaLevel + 0.3));
      }
      return { minV, maxV };
    }
    if (metric === 'ph') {
      return { minV: 7.70, maxV: 8.25 };
    }
    let minV = 0;
    let maxV = 5;
    if (customLive && customLive.isCustom) {
      if (customLive.anomaly < 0) minV = Math.min(-3, Math.floor(customLive.anomaly - 0.5));
      if (customLive.anomaly > 4.6) maxV = Math.min(12, Math.ceil(customLive.anomaly + 0.8));
    }
    return { minV, maxV };
  }

  function yForVal(val, h, pad, minV, maxV) {
    return h - pad - ((val - minV) / (maxV - minV)) * (h - pad * 2);
  }

  function formatVal(val) {
    if (metric === 'sea') return `${val >= 0 ? '+' : ''}${val.toFixed(2)} m`;
    if (metric === 'ph') return `pH ${val.toFixed(2)}`;
    return `${val >= 0 ? '+' : ''}${val.toFixed(2)}°C`;
  }

  function updateDimensions() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width || 800));
    const cssH = 250;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: cssW, h: cssH };
  }

  function customCurveParams() {
    if (!customLive || !customLive.isCustom) return null;
    const customTau = 2.8 - (customLive.ocean / 100) * 1.4;
    if (metric === 'sea') {
      const end = Math.max(-15, Math.min(15, customLive.seaLevel));
      const start = end < 0 || selected === 'preindustrial' ? 0.0 : 0.22;
      return { start, end, tau: customTau };
    }
    if (metric === 'ph') {
      const end = Math.max(7.5, Math.min(8.5, customLive.oceanPH));
      const start = selected === 'preindustrial' ? 8.18 : 8.06;
      return { start, end, tau: customTau };
    }
    const end = Math.max(-10, Math.min(10, customLive.anomaly));
    const start = end < 0 || selected === 'preindustrial' ? 0.0 : 1.25;
    return { start, end, tau: customTau };
  }

  function drawPillLabel(text, rightX, y, color) {
    ctx.save();
    ctx.font = '700 10px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 10;
    const rx = rightX - w;
    const ry = y - 15;
    ctx.fillStyle = 'rgba(4, 11, 24, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(rx, ry, w, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, rx + 5, ry + 10.5);
    ctx.restore();
  }

  function draw() {
    const { w, h } = updateDimensions();
    const p = paths[selected];
    const mData = p[metric];
    const pad = 48;
    const { minV, maxV } = getBounds();

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#040b18';
    ctx.fillRect(0, 0, w, h);

    // Gridlines & Y axis
    ctx.strokeStyle = 'rgba(180,215,255,0.14)';
    ctx.fillStyle = '#b9ccdf';
    ctx.font = '11px system-ui, sans-serif';
    ctx.lineWidth = 1;

    if (metric === 'ph') {
      for (let v = 7.75; v <= 8.21; v += 0.1) {
        const y = yForVal(v, h, pad, minV, maxV);
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(w - pad, y);
        ctx.stroke();
        ctx.fillText(v.toFixed(1), 6, y + 4);
      }
    } else if (metric === 'sea') {
      const span = maxV - minV;
      const step = span > 6 ? 2 : span > 2.5 ? 0.5 : 0.4;
      for (let v = Math.ceil(minV / step) * step; v <= maxV + 1e-6; v += step) {
        const y = yForVal(v, h, pad, minV, maxV);
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(w - pad, y);
        ctx.stroke();
        ctx.fillText((v > 0 ? '+' : '') + v.toFixed(1) + 'm', 4, y + 4);
      }
    } else {
      const step = maxV - minV > 7 ? 2 : 1;
      for (let v = Math.ceil(minV); v <= Math.floor(maxV); v += step) {
        const y = yForVal(v, h, pad, minV, maxV);
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(w - pad, y);
        ctx.stroke();
        ctx.fillText((v > 0 ? '+' : '') + v + '°C', 4, y + 4);
      }
    }

    if (minV < 0 && maxV > 0) {
      const y0 = yForVal(0, h, pad, minV, maxV);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(pad, y0);
      ctx.lineTo(w - pad, y0);
      ctx.stroke();
      ctx.restore();
    }

    // Threshold reference guide lines with dark-pill labels
    const guides = metric === 'temp'
      ? [
          { val: 1.5, label: '1.5°C Paris goal', color: 'rgba(89, 212, 255, 0.85)' },
          { val: 2.0, label: '2.0°C guardband',  color: 'rgba(255, 209, 102, 0.85)' },
        ]
      : metric === 'sea'
      ? [
          { val: 0.5, label: '+0.5 m coastal risk', color: 'rgba(89, 212, 255, 0.85)' },
          { val: 1.0, label: '+1.0 m extreme',      color: 'rgba(255, 138, 92, 0.85)' },
        ]
      : [
          { val: 7.95, label: 'pH 7.95 coral stress', color: 'rgba(255, 156, 82, 0.88)' },
        ];

    guides.forEach(ref => {
      if (ref.val < minV || ref.val > maxV) return;
      const ry = yForVal(ref.val, h, pad, minV, maxV);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = ref.color;
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      ctx.moveTo(pad, ry);
      ctx.lineTo(w - pad, ry);
      ctx.stroke();
      ctx.restore();
      drawPillLabel(ref.label, w - pad - 4, ry, ref.color);
    });

    // Year labels (2020 - 2100)
    ctx.fillStyle = '#b9ccdf';
    ctx.font = '12px system-ui, sans-serif';
    for (let i = 0; i <= 4; i++) {
      ctx.fillText(String(2020 + i * 20), pad + (w - pad * 2) * i / 4 - 14, h - 12);
    }

    // Faint reference context lines for all non-selected paths
    Object.entries(paths).forEach(([key, path]) => {
      if (key === selected) return;
      const pm = path[metric];
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = path.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const x = pad + t * (w - pad * 2);
        const y = yForVal(curve(pm.start, pm.end, t, path.tau), h, pad, minV, maxV);
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    });

    // Shaded uncertainty plume for selected scenario
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const x = pad + t * (w - pad * 2);
      const val = curve(mData.start, mData.end, t, p.tau) + mData.unc * (0.35 + 0.65 * t);
      const y = yForVal(val, h, pad, minV, maxV);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    for (let i = 80; i >= 0; i--) {
      const t = i / 80;
      const x = pad + t * (w - pad * 2);
      const val = curve(mData.start, mData.end, t, p.tau) - mData.unc * (0.35 + 0.65 * t);
      const y = yForVal(val, h, pad, minV, maxV);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = p.color + '30';
    ctx.fill();

    // Central trajectory curve for selected scenario
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const x = pad + t * (w - pad * 2);
      const y = yForVal(curve(mData.start, mData.end, t, p.tau), h, pad, minV, maxV);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    const custom = customCurveParams();
    if (custom) {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const x = pad + t * (w - pad * 2);
        const y = yForVal(curve(custom.start, custom.end, t, custom.tau), h, pad, minV, maxV);
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      const customLabel = customLive.label || 'Live slider path';
      const crossTxt = metric === 'temp'
        ? (() => {
            const y15 = findCrossingYear(custom.start, custom.end, custom.tau, 1.5);
            return y15 ? ` Crosses +1.5°C near ${y15}.` : '';
          })()
        : '';
      status.textContent = `${p.name} (${formatVal(mData.end)}) vs. ${customLabel} (${formatVal(custom.end)}, dashed white).${crossTxt}`;
    } else {
      const cross15 = metric === 'temp' ? findCrossingYear(mData.start, mData.end, p.tau, 1.5) : null;
      const cross20 = metric === 'temp' ? findCrossingYear(mData.start, mData.end, p.tau, 2.0) : null;
      const crossMsg = cross20
        ? ` Crosses +1.5°C near ${cross15} and +2.0°C near ${cross20}.`
        : cross15
        ? ` Crosses +1.5°C near ${cross15}.`
        : '';
      status.textContent = `${p.name}: illustrative 2100 value ${formatVal(mData.end)} (±${mData.unc.toFixed(2)}).${crossMsg}`;
    }

    // Hover / keyboard crosshair marker
    if (hoverT !== null) {
      const hx = pad + hoverT * (w - pad * 2);
      const year = Math.round(2020 + hoverT * 80);
      const baseVal = curve(mData.start, mData.end, hoverT, p.tau);
      const hy = yForVal(baseVal, h, pad, minV, maxV);

      ctx.save();
      ctx.strokeStyle = 'rgba(220, 238, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad * 0.5);
      ctx.lineTo(hx, h - pad + 4);
      ctx.stroke();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      let hoverText = `Year ${year} · ${p.name}: ${formatVal(baseVal)} (±${(mData.unc * (0.35 + 0.65 * hoverT)).toFixed(2)})`;
      if (custom) {
        const cVal = curve(custom.start, custom.end, hoverT, custom.tau);
        const cy = yForVal(cVal, h, pad, minV, maxV);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        hoverText += ` · ${customLive.label || 'Live sliders'}: ${formatVal(cVal)}`;
      }
      ctx.restore();
      if (hoverEl) hoverEl.textContent = hoverText;
    } else if (hoverEl) {
      hoverEl.textContent = 'Hover or press ←/→ over the chart to inspect a year (2020–2100).';
    }
  }

  document.getElementById('climate-p3-actions').addEventListener('click', e => {
    const b = e.target.closest('[data-climate-path]');
    if (!b) return;
    selected = b.dataset.climatePath;
    document.querySelectorAll('[data-climate-path]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  });

  const metricActions = document.getElementById('climate-p3-metrics');
  if (metricActions) {
    metricActions.addEventListener('click', e => {
      const b = e.target.closest('[data-climate-metric]');
      if (!b) return;
      metric = b.dataset.climateMetric;
      metricActions.querySelectorAll('[data-climate-metric]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    });
  }

  function setHoverFromClientX(clientX) {
    const rect = canvas.getBoundingClientRect();
    const pad = 48;
    const x = clientX - rect.left;
    hoverT = Math.max(0, Math.min(1, (x - pad) / Math.max(1, rect.width - pad * 2)));
    draw();
  }

  canvas.addEventListener('pointermove', e => setHoverFromClientX(e.clientX));
  canvas.addEventListener('pointerdown', e => setHoverFromClientX(e.clientX));
  canvas.addEventListener('pointerleave', () => {
    hoverT = null;
    draw();
  });
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (hoverT === null) hoverT = 0.5;
      hoverT = Math.max(0, Math.min(1, hoverT + (e.key === 'ArrowRight' ? 0.05 : -0.05)));
      draw();
    } else if (e.key === 'Escape') {
      hoverT = null;
      draw();
    }
  });

  const CUSTOM_LABELS = {
    iceage: 'Ice Age (LGM)',
    pinatubo: 'Volcanic Pulse',
    petm: 'Hothouse (PETM)',
  };

  window.addEventListener('climate:update', e => {
    const d = e.detail;
    if (!d) return;
    if (d.preset && paths[d.preset]) {
      selected = d.preset;
      customLive = null;
      document.querySelectorAll('[data-climate-path]').forEach(x => {
        x.setAttribute('aria-pressed', String(x.dataset.climatePath === selected));
      });
    } else if (d.climate && d.state) {
      customLive = {
        anomaly: d.climate.tempAnomaly,
        seaLevel: d.climate.seaLevel,
        oceanPH: d.climate.oceanPH,
        ocean: d.state.ocean,
        isCustom: true,
        label: CUSTOM_LABELS[d.preset] || 'Live sliders'
      };
    }
    draw();
  });

  window.addEventListener('resize', draw);
  if (window.ResizeObserver && canvas.parentElement) {
    new ResizeObserver(() => draw()).observe(canvas.parentElement);
  }

  draw();
}());
