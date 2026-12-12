// Pure SVG chart renderer for Data Studio. Zero external dependencies, works in Node & browser.

const PALETTE = ['#0e8a6b', '#2563eb', '#d97706', '#9333ea'];

const esc = (text) => String(text ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const toNum = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const fmtNum = (n) => {
  if (!Number.isFinite(n)) return '';
  const abs = Math.abs(n);
  if (abs >= 1e6 || (abs > 0 && abs < 1e-3)) return n.toExponential(2);
  return String(Number(n.toPrecision(5)));
};

export function niceTicks(min, max, targetCount = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    const pad = min === 0 ? 1 : Math.abs(min) * 0.2;
    min -= pad;
    max += pad;
  }
  if (min > max) [min, max] = [max, min];
  const span = max - min;
  const rawStep = span / Math.max(2, targetCount - 1);
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = start; v <= end + step * 0.25; v += step) {
    ticks.push(Number(v.toPrecision(10)));
    if (ticks.length > 20) break;
  }
  return ticks;
}

export function buildHistogram(values, binCount = null) {
  const nums = values.map(toNum).filter((v) => v !== null);
  if (!nums.length) return [];
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const count = binCount ?? Math.max(4, Math.min(12, Math.ceil(Math.log2(nums.length) + 1)));
  if (min === max) {
    return [{ x0: min, x1: max, label: fmtNum(min), count: nums.length }];
  }
  const width = (max - min) / count;
  const bins = Array.from({ length: count }, (_, i) => {
    const x0 = min + i * width;
    const x1 = i === count - 1 ? max : min + (i + 1) * width;
    return { x0, x1, label: `${fmtNum(x0)}–${fmtNum(x1)}`, count: 0 };
  });
  for (const v of nums) {
    const idx = Math.min(count - 1, Math.max(0, Math.floor((v - min) / width)));
    bins[idx].count++;
  }
  return bins;
}

export function linearRegression(points) {
  if (points.length < 2) return null;
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  const n = points.length;
  for (const [x, y] of points) {
    sx += x; sy += y;
    sxx += x * x; syy += y * y;
    sxy += x * y;
  }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-12) return null;
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  const yMean = sy / n;
  let ssTot = 0, ssRes = 0;
  for (const [x, y] of points) {
    const pred = slope * x + intercept;
    ssTot += (y - yMean) ** 2;
    ssRes += (y - pred) ** 2;
  }
  const r2 = ssTot < 1e-12 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  return { slope, intercept, r2 };
}

export function extractChartDataset(headers, rows) {
  const cols = headers.map((name, index) => {
    let numericCount = 0;
    let totalCount = 0;
    for (const row of rows) {
      const v = row[index];
      if (v === '' || v === null || v === undefined) continue;
      totalCount++;
      if (toNum(v) !== null) numericCount++;
    }
    return {
      index,
      name: String(name || `Col ${index + 1}`),
      numericCount,
      totalCount,
      isNumeric: totalCount > 0 && numericCount / totalCount >= 0.6
    };
  });
  return { columns: cols, rows };
}

export function renderChartSvg({
  type = 'bar',
  title = '',
  xLabel = '',
  yLabel = '',
  headers = [],
  rows = [],
  xCol = 0,
  yCol = 1,
  showTrendline = true,
  width = 760,
  height = 340
} = {}) {
  if (!headers.length || !rows.length) {
    return { svg: '', summary: '', error: 'No rows available to chart.' };
  }

  const pad = { top: title ? 44 : 26, right: 24, bottom: 58, left: 64 };
  const plotW = Math.max(120, width - pad.left - pad.right);
  const plotH = Math.max(100, height - pad.top - pad.bottom);

  const xName = xLabel || String(headers[xCol] ?? '');
  const yName = yLabel || String(headers[yCol] ?? '');
  const pieces = [];
  let summary = '';

  const drawFrame = (yTicks, yMin, yMax) => {
    const yScale = (val) => pad.top + plotH - ((val - yMin) / (yMax - yMin || 1)) * plotH;
    for (const t of yTicks) {
      const y = yScale(t);
      pieces.push(`<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${pad.left + plotW}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.14" />`);
      pieces.push(`<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity="0.78">${esc(fmtNum(t))}</text>`);
    }
    pieces.push(`<line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="currentColor" stroke-opacity="0.45" />`);
    pieces.push(`<line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="currentColor" stroke-opacity="0.45" />`);
    return yScale;
  };

  if (type === 'histogram') {
    const vals = rows.map((r) => r[yCol]).filter((v) => toNum(v) !== null);
    if (!vals.length) {
      return { svg: '', summary: '', error: `Column "${yName}" has no numeric values for a histogram.` };
    }
    const bins = buildHistogram(vals);
    const maxCount = Math.max(1, ...bins.map((b) => b.count));
    const yTicks = niceTicks(0, maxCount, 5);
    const yMin = 0;
    const yMax = yTicks[yTicks.length - 1];
    const yScale = drawFrame(yTicks, yMin, yMax);
    const barW = plotW / bins.length;
    const labelStep = Math.max(1, Math.ceil(bins.length / 8));
    bins.forEach((b, i) => {
      const x = pad.left + i * barW + 2;
      const w = Math.max(2, barW - 4);
      const y = yScale(b.count);
      const h = Math.max(0, pad.top + plotH - y);
      const tip = `${yName} (${b.label}): ${b.count} row(s)`;
      pieces.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${PALETTE[0]}" fill-opacity="0.88" data-tip="${esc(tip)}" />`);
      if (i % labelStep === 0) {
        const lbl = b.label.length > 13 ? `${b.label.slice(0, 12)}…` : b.label;
        pieces.push(`<text x="${(x + w / 2).toFixed(1)}" y="${pad.top + plotH + 16}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity="0.82">${esc(lbl)}</text>`);
      }
    });
    summary = `${vals.length} values across ${bins.length} bins`;
    if (yName) {
      pieces.push(`<text x="${pad.left + plotW / 2}" y="${height - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor">${esc(yName)}</text>`);
    }
    pieces.push(`<text x="16" y="${pad.top + plotH / 2}" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor" transform="rotate(-90 16 ${pad.top + plotH / 2})">Count</text>`);
  } else if (type === 'scatter') {
    const pts = [];
    for (const r of rows) {
      const xv = toNum(r[xCol]);
      const yv = toNum(r[yCol]);
      if (xv !== null && yv !== null) pts.push([xv, yv]);
    }
    if (!pts.length) {
      return { svg: '', summary: '', error: `Scatter plots need numeric values in both "${xName}" and "${yName}".` };
    }
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const xTicks = niceTicks(Math.min(...xs), Math.max(...xs), 6);
    const yTicks = niceTicks(Math.min(...ys), Math.max(...ys), 5);
    const xMin = xTicks[0], xMax = xTicks[xTicks.length - 1];
    const yMin = yTicks[0], yMax = yTicks[yTicks.length - 1];
    const yScale = drawFrame(yTicks, yMin, yMax);
    const xScale = (val) => pad.left + ((val - xMin) / (xMax - xMin || 1)) * plotW;

    for (const xt of xTicks) {
      const x = xScale(xt);
      pieces.push(`<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" stroke="currentColor" stroke-opacity="0.1" />`);
      pieces.push(`<text x="${x.toFixed(1)}" y="${pad.top + plotH + 16}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.8">${esc(fmtNum(xt))}</text>`);
    }

    const reg = showTrendline ? linearRegression(pts) : null;
    if (reg) {
      const y1 = reg.slope * xMin + reg.intercept;
      const y2 = reg.slope * xMax + reg.intercept;
      pieces.push(`<line x1="${xScale(xMin).toFixed(1)}" y1="${yScale(y1).toFixed(1)}" x2="${xScale(xMax).toFixed(1)}" y2="${yScale(y2).toFixed(1)}" stroke="${PALETTE[2]}" stroke-width="2" stroke-dasharray="6 4" />`);
      const sign = reg.intercept >= 0 ? '+' : '−';
      const eq = `y = ${fmtNum(reg.slope)}x ${sign} ${fmtNum(Math.abs(reg.intercept))} (R² = ${reg.r2.toFixed(3)})`;
      pieces.push(`<text x="${pad.left + plotW}" y="${pad.top - 10}" text-anchor="end" font-size="11" font-weight="600" fill="${PALETTE[2]}">${esc(eq)}</text>`);
      summary = `${pts.length} points · ${eq}`;
    } else {
      summary = `${pts.length} points`;
    }

    for (const [xv, yv] of pts) {
      const cx = xScale(xv).toFixed(1);
      const cy = yScale(yv).toFixed(1);
      const tip = `${xName}: ${fmtNum(xv)}, ${yName}: ${fmtNum(yv)}`;
      pieces.push(`<circle cx="${cx}" cy="${cy}" r="4.5" fill="${PALETTE[1]}" fill-opacity="0.85" stroke="var(--bg, #fff)" stroke-width="1" data-tip="${esc(tip)}" />`);
    }
    if (xName) pieces.push(`<text x="${pad.left + plotW / 2}" y="${height - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor">${esc(xName)}</text>`);
    if (yName) pieces.push(`<text x="16" y="${pad.top + plotH / 2}" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor" transform="rotate(-90 16 ${pad.top + plotH / 2})">${esc(yName)}</text>`);
  } else {
    // Bar or Line
    const items = [];
    for (const r of rows) {
      const yv = toNum(r[yCol]);
      if (yv === null) continue;
      const rawX = r[xCol];
      const lbl = rawX === null || rawX === undefined || rawX === '' ? `#${items.length + 1}` : String(rawX);
      items.push({ label: lbl, value: yv });
    }
    if (!items.length) {
      return { svg: '', summary: '', error: `Column "${yName}" has no numeric values to plot.` };
    }
    const vals = items.map((d) => d.value);
    const dataMin = type === 'bar' ? Math.min(0, ...vals) : Math.min(...vals);
    const dataMax = type === 'bar' ? Math.max(0, ...vals) : Math.max(...vals);
    const yTicks = niceTicks(dataMin, dataMax, 5);
    const yMin = yTicks[0], yMax = yTicks[yTicks.length - 1];
    const yScale = drawFrame(yTicks, yMin, yMax);
    const zeroY = yScale(Math.max(yMin, Math.min(yMax, 0)));
    const step = Math.max(1, Math.ceil(items.length / 10));

    if (type === 'line') {
      const xAt = (i) => (items.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (items.length - 1)) * plotW);
      const poly = items.map((d, i) => `${xAt(i).toFixed(1)},${yScale(d.value).toFixed(1)}`).join(' ');
      pieces.push(`<polyline fill="none" stroke="${PALETTE[1]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${poly}" />`);
      items.forEach((d, i) => {
        const cx = xAt(i), cy = yScale(d.value);
        const tip = `${d.label}: ${fmtNum(d.value)}`;
        pieces.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${items.length > 50 ? 2.8 : 4}" fill="${PALETTE[1]}" data-tip="${esc(tip)}" />`);
        if (i % step === 0) {
          const short = d.label.length > 12 ? `${d.label.slice(0, 11)}…` : d.label;
          pieces.push(`<text x="${cx.toFixed(1)}" y="${pad.top + plotH + 16}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity="0.82">${esc(short)}</text>`);
        }
      });
    } else {
      const slot = plotW / items.length;
      const barW = Math.max(2, Math.min(54, slot * 0.72));
      items.forEach((d, i) => {
        const cx = pad.left + (i + 0.5) * slot;
        const x = cx - barW / 2;
        const yVal = yScale(d.value);
        const topY = Math.min(yVal, zeroY);
        const h = Math.max(1, Math.abs(zeroY - yVal));
        const tip = `${d.label}: ${fmtNum(d.value)}`;
        pieces.push(`<rect x="${x.toFixed(1)}" y="${topY.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${PALETTE[0]}" fill-opacity="0.9" data-tip="${esc(tip)}" />`);
        if (i % step === 0) {
          const short = d.label.length > 12 ? `${d.label.slice(0, 11)}…` : d.label;
          pieces.push(`<text x="${cx.toFixed(1)}" y="${pad.top + plotH + 16}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity="0.82">${esc(short)}</text>`);
        }
      });
    }
    summary = `${items.length} point(s) · ${yName} by ${xName}`;
    if (xName) pieces.push(`<text x="${pad.left + plotW / 2}" y="${height - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor">${esc(xName)}</text>`);
    if (yName) pieces.push(`<text x="16" y="${pad.top + plotH / 2}" text-anchor="middle" font-size="11.5" font-weight="600" fill="currentColor" transform="rotate(-90 16 ${pad.top + plotH / 2})">${esc(yName)}</text>`);
  }

  const head = title
    ? `<text x="${pad.left}" y="22" font-size="14" font-weight="700" fill="currentColor">${esc(title)}</text>`
    : '';
  const aria = esc(title || `${type} chart of ${yName}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${aria}"><title>${aria}</title>${head}${pieces.join('')}</svg>`;
  return { svg, summary, error: '' };
}
