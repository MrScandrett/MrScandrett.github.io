import {boxStats,linearRegression,tileLayout} from './data-studio-statistics.mjs';
export {linearRegression};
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
  showTrendline = true, showBand = false, groupBoxes = false, binCount = null,
  zCol = 2, openCol = 1, highCol = 2, lowCol = 3, map = null,
  width = 760,
  height = 340
} = {}) {
  if (!headers.length || !rows.length) {
    return { svg: '', summary: '', error: 'No rows available to chart.' };
  }

  const pad = { top: title ? 44 : 26, right: 24, bottom: 58, left: 64 };
  if (['scatter','bubble','heatmap'].includes(type) && title) pad.top += 15;
  const plotW = Math.max(120, width - pad.left - pad.right);
  const plotH = Math.max(60, height - pad.top - pad.bottom);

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

  const label = (x,y,text,size=11,anchor='middle',color='currentColor') =>
    pieces.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${esc(text)}</text>`);
  const fail = error => ({svg:'',summary:'',error});
  const color = ['#087967','#235bb5','#8843ac','#ad5510','#136785','#b73856'];
  const bottom = pad.top + plotH;
  const short = (str,n=12) => String(str).length > n ? String(str).slice(0,n-1)+'…' : String(str);
  if (type === 'map') {
    if (!map) return fail('Loading Natural Earth geography…');
    pieces.push(`<path d="${map.ocean}" fill="#dcecf7"/><path d="${map.land}" fill="#7baaa1" />`);
    let count = 0;
    for (const r of rows) {
      const lon = toNum(r[xCol]), lat = toNum(r[yCol]);
      if (lon === null || lat === null || Math.abs(lon)>180 || Math.abs(lat)>90) continue;
      const [x,y] = map.project([lon,lat]);
      const tip = `${r[zCol] ?? ''} · ${lat}° latitude, ${lon}° longitude`;
      pieces.push(`<circle cx="${x}" cy="${y}" r="4" fill="#b92748" stroke="white" data-tip="${esc(tip)}"/>`);
      count++;
    }
    if (!count) return fail('Select longitude (−180 to 180) and latitude (−90 to 90) in decimal degrees.');
    label(width/2,height-7,'Natural Earth 5.1.2 · 1:50M · Public domain · Generalized coastlines',width<500?8:10);
    summary = `${count} mapped · ${rows.length-count} invalid or missing coordinates`;
  } else if (type === 'kpi' || type === 'treemap') {
    const values = rows.map(r => toNum(r[yCol])).filter(v => v!==null);
    if (!values.length) return fail('Choose a numeric measure.');
    const total = values.reduce((a,b)=>a+b,0);
    if (type === 'kpi') {
      const metrics = [['Sum',total],['Mean',total/values.length],['Minimum',Math.min(...values)],['Maximum',Math.max(...values)]];
      metrics.forEach(([name,value],i) => {
        const x = 12+(i%2)*(width/2-6), y=pad.top+Math.floor(i/2)*(height-pad.top-24)/2;
        const w = width/2-18, h=(height-pad.top-24)/2-8;
        pieces.push(`<g data-tip="${esc(name+' · '+yName+' = '+value)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${color[i]}" fill-opacity=".13"/><rect x="${x}" y="${y+6}" width="4" height="${h-12}" fill="${color[i]}"/>`);
        label(x+14,y+h*.32,name,width<500?11:15,'start');
        label(x+14,y+h*.79,fmtNum(value),Math.min(34,h*.36),'start');
        pieces.push('</g>');
      });
      label(width/2,height-9,short(yName,35)+' · '+values.length+' values');
      summary = `${yName} · ${values.length} numeric values`;
    } else {
      if (values.some(v => v<0) || !total) return fail('Treemaps need nonnegative values with a positive total.');
      const groups = new Map();
      for (const row of rows) {
        const key = String(row[xCol] || (row[xCol] === 0 ? '0' : '(blank)'));
        const v = toNum(row[yCol]);
        if (v>0) groups.set(key,(groups.get(key)||0)+v);
      }
      const items = Array.from(groups,([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
      if (items.length>100) return fail('Group or filter to 100 categories or fewer for a readable treemap.');
      tileLayout(items,8,pad.top,width-16,height-pad.top-28).forEach(({x,y,w,h,name,value},i)=>{
        const share = fmtNum(100*value/total)+'%';
        pieces.push(`<g data-tip="${esc(name+': '+value+' · '+share)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color[i%6]}" stroke="var(--bg,#fff)" stroke-width="2"/>`);
        if (w>40 && h>22) label(x+7,y+16,short(name,Math.floor((w-14)/8)),12,'start','white');
        if (w>64 && h>44) label(x+7,y+34,share,11,'start','white');
        pieces.push('</g>');
      });
      summary = `Area = sum of ${yName} by ${xName} · Total ${fmtNum(total)}`;
      label(width/2,height-9,short(summary,Math.floor(width/7)));
    }
  } else if (['box','waterfall','candle'].includes(type)) {
    const items = [];
    let total = 0;
    const groups = new Map();
    for (const row of rows) {
      const v = toNum(row[yCol]);
      if (v === null) continue;
      const name = String(row[xCol] ?? '');
      if (type === 'box') {
        const group = groupBoxes ? name || '(blank)' : yName;
        if (!groups.has(group)) groups.set(group,[]);
        groups.get(group).push(v);
      } else if (type === 'waterfall') {
        items.push({name,from:total,to:total+v,value:v});
        total += v;
      } else {
        const [open,high,low] = [openCol,highCol,lowCol].map(i=>toNum(row[i]));
        if ([open,high,low].includes(null) || low>Math.min(open,v) || high<Math.max(open,v))
          return fail('Choose Open, High, Low and Close. Each high and low must enclose the open and close.');
        items.push({name,from:open,to:v,high,low});
      }
    }
    for (const [name,values] of groups) items.push({name,...boxStats(values),n:values.length});
    if (!items.length) return fail('Choose a column containing numeric values.');
    if (items.length > (type==='box'?20:150)) return fail('Too many marks. Filter the sheet or group records in Analyze first.');
    if (type==='waterfall') items.push({name:'Total',from:0,to:total,value:total});
    const ends = items.flatMap(d=>type==='box'?[d.low,d.high,...d.outliers]:[d.low??d.from,d.high??d.to]);
    const ticks = niceTicks(Math.min(...ends),Math.max(...ends));
    const sy = drawFrame(ticks,ticks[0],ticks.at(-1));
    const step = plotW/items.length, w = Math.min(84,step*.62);
    items.forEach((d,i)=>{
      const x = pad.left+(i+.5)*step;
      if (i%Math.ceil(items.length/Math.max(2,Math.floor(plotW/82)))===0) label(x,bottom+16,short(d.name,10));
      if (type==='box') {
        const tip = `${d.name} · n=${d.n} · Whiskers ${fmtNum(d.low)}–${fmtNum(d.high)} · Q1 ${fmtNum(d.q1)} · Median ${fmtNum(d.median)} · Q3 ${fmtNum(d.q3)}`;
        pieces.push(`<g data-tip="${esc(tip)}" stroke="currentColor"><path d="M${x} ${sy(d.high)}V${sy(d.low)} M${x-w/4} ${sy(d.high)}h${w/2} M${x-w/4} ${sy(d.low)}h${w/2}"/><rect x="${x-w/2}" y="${sy(d.q3)}" width="${w}" height="${Math.max(1,sy(d.q1)-sy(d.q3))}" fill="#55bca9"/><path d="M${x-w/2} ${sy(d.median)}h${w}" stroke="#122d44" stroke-width="3"/></g>`);
        for (const out of d.outliers) pieces.push(`<circle cx="${x}" cy="${sy(out)}" r="3.5" fill="#dc6343" data-tip="${esc(d.name+' · Outlier '+out)}"/>`);
      } else {
        const candle = type==='candle';
        const fill = !candle && i===items.length-1 ? color[1] : d.to>=d.from ? color[0] : color[5];
        const tip = candle ? `${d.name} · Open ${d.from} · High ${d.high} · Low ${d.low} · Close ${d.to}` :
          `${d.name} · ${fmtNum(d.value)} · Balance ${fmtNum(d.to)}`;
        if (candle) pieces.push(`<path d="M${x} ${sy(d.high)}V${sy(d.low)}" stroke="currentColor"/>`);
        else if (i<items.length-1) pieces.push(`<path d="M${x+w/2} ${sy(d.to)}h${step-w}" stroke="currentColor" stroke-dasharray="3 2"/>`);
        pieces.push(`<rect x="${x-w/2}" y="${Math.min(sy(d.from),sy(d.to))}" width="${w}" height="${Math.max(1.6,Math.abs(sy(d.from)-sy(d.to)))}" fill="${fill}" data-tip="${esc(tip)}"/>`);
      }
    });
    summary = type==='box' ? `${yName} · Box: middle 50% · Line: median · Dots: outliers beyond 1.5 × IQR` :
      type==='waterfall' ? `${yName} · Net change ${fmtNum(total)} · Blue shows total` : 'Open to close · Teal rises, red falls · Wick shows low to high';
    label(width/2,height-9,short(summary,Math.floor(width/7)));
  } else if (type === 'histogram') {

    const vals = rows.map((r) => r[yCol]).filter((v) => toNum(v) !== null);
    if (!vals.length) {
      return { svg: '', summary: '', error: `Column "${yName}" has no numeric values for a histogram.` };
    }
    const bins = buildHistogram(vals,binCount);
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
  } else if (['scatter','bubble','heatmap'].includes(type)) {
    const pts = [];
    for (const r of rows) {
      const xv = toNum(r[xCol]);
      const yv = toNum(r[yCol]);
      const size = type==='bubble' ? toNum(r[zCol]) : 1;
      if (xv !== null && yv !== null && size>0) pts.push([xv,yv,size]);
    }
    if (!pts.length) {
      return { svg: '', summary: '', error: 'Choose numeric X and Y fields.'+(type==='bubble'?' Bubble sizes must be positive.':'') };
    }
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const xLo=Math.min(...xs), xHi=Math.max(...xs), yLo=Math.min(...ys), yHi=Math.max(...ys);
    const inset = type==='bubble' ? .15 : 0;
    const xTicks = niceTicks(xLo-inset*(xHi-xLo), xHi+inset*(xHi-xLo), 6);
    const yTicks = niceTicks(yLo-inset*(yHi-yLo), yHi+inset*(yHi-yLo), 5);
    const xMin = xTicks[0], xMax = xTicks[xTicks.length - 1];
    const yMin = yTicks[0], yMax = yTicks[yTicks.length - 1];
    const yScale = drawFrame(yTicks, yMin, yMax);
    const xScale = (val) => pad.left + ((val - xMin) / (xMax - xMin || 1)) * plotW;

    for (const xt of xTicks) {
      const x = xScale(xt);
      pieces.push(`<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" stroke="currentColor" stroke-opacity="0.1" />`);
      pieces.push(`<text x="${x.toFixed(1)}" y="${pad.top + plotH + 16}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.8">${esc(fmtNum(xt))}</text>`);
    }

    if (type === 'heatmap') {
      const cols = binCount || 12, bands = Math.max(3,Math.round(cols*.64));
      const dx = (xMax-xMin)/cols, dy = (yMax-yMin)/bands;
      const cells = Array(cols*bands).fill(0);
      for (const [x,y] of pts) {
        const i = Math.max(0,Math.min(cols-1,Math.floor((x-xMin)/dx)));
        const j = Math.max(0,Math.min(bands-1,Math.floor((y-yMin)/dy)));
        cells[j*cols+i]++;
      }
      const max = Math.max(...cells);
      cells.forEach((count,k)=>{
        if (!count) return;
        const i = k%cols, j = Math.floor(k/cols);
        const a=xMin+i*dx,b=yMin+j*dy;
        const tip = `${xName} ${fmtNum(a)}–${fmtNum(a+dx)} · ${yName} ${fmtNum(b)}–${fmtNum(b+dy)} · ${count} records`;
        pieces.push(`<rect x="${xScale(a)+.5}" y="${yScale(b+dy)+.5}" width="${plotW/cols-1}" height="${plotH/bands-1}" fill="#168fc4" fill-opacity="${.16+.84*count/max}" data-tip="${esc(tip)}"/>`);
        if (plotW/cols>32 && plotH/bands>17) label(xScale(a+dx/2),yScale(b+dy/2)+4,count);
      });
      summary = `${pts.length} points · Stronger blue indicates more records · Maximum ${max} per cell`;
      label(pad.left+plotW,pad.top-7,'Count · 0 to '+max,11,'end');
    } else {
      const reg = showTrendline ? linearRegression(pts) : null;
      if (reg) {
        const left = Math.min(...xs), right = Math.max(...xs);
        const sign = reg.intercept >= 0 ? '+' : '−';
        const eq = `y = ${fmtNum(reg.slope)}x ${sign} ${fmtNum(Math.abs(reg.intercept))} · R² ${reg.r2 === null ? 'undefined' : reg.r2.toFixed(3)}`;
        const band = showBand && pts.length>2;
        pieces.push(`<svg x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" overflow="hidden"><g transform="translate(-${pad.left} -${pad.top})">`);
        if (band) {
          const samples = Array.from({length:65},(_,i)=>left+(right-left)*i/64);
          const edge = (x,sign)=>xScale(x)+','+yScale(reg.predict(x)+sign*reg.margin(x));
          const polygon = [...samples.map(x=>edge(x,1)),...samples.reverse().map(x=>edge(x,-1))];
          pieces.push(`<polygon points="${polygon.join(' ')}" fill="${PALETTE[2]}" opacity=".21"/>`);
        }
        pieces.push(`<line x1="${xScale(left)}" y1="${yScale(reg.predict(left))}" x2="${xScale(right)}" y2="${yScale(reg.predict(right))}" stroke="${PALETTE[2]}" stroke-width="2.5" stroke-dasharray="6 4"/></g></svg>`);
        label(pad.left+plotW,pad.top-8,eq,11,'end');
        summary = `${pts.length} points · ${eq}`+(band?' · 95% confidence band for the mean':'');
      } else summary = pts.length+' points'+(showTrendline?' · Fit needs two distinct X values':'');
      const maxSize = type==='bubble' ? Math.max(...pts.map(p=>p[2])) : 1;
      if (type==='bubble') {
        pts.sort((a,b)=>b[2]-a[2]);
        summary += ' · Area represents '+headers[zCol];
        if (width>=600) label(pad.left,pad.top-8,'Area · '+short(headers[zCol],24),11,'start');
      }
      for (const [xv,yv,size] of pts) {
        const radius = type==='bubble' ? Math.sqrt(size/maxSize)*Math.min(23,plotH*.1) : 4.5;
        const tip = `${xName}: ${fmtNum(xv)}, ${yName}: ${fmtNum(yv)}`+(type==='bubble'?', '+headers[zCol]+': '+fmtNum(size):'');
        pieces.push(`<circle cx="${xScale(xv)}" cy="${yScale(yv)}" r="${radius}" fill="${PALETTE[1]}" fill-opacity="${type==='bubble'?.53:.82}" stroke="var(--bg,#fff)" data-tip="${esc(tip)}"/>`);
      }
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
    const dataMin = type !== 'line' ? Math.min(0, ...vals) : Math.min(...vals);
    const dataMax = type !== 'line' ? Math.max(0, ...vals) : Math.max(...vals);
    const yTicks = niceTicks(dataMin, dataMax, 5);
    const yMin = yTicks[0], yMax = yTicks[yTicks.length - 1];
    const yScale = drawFrame(yTicks, yMin, yMax);
    const zeroY = yScale(Math.max(yMin, Math.min(yMax, 0)));
    const step = Math.max(1, Math.ceil(items.length / 10));

    if (type === 'line' || type === 'area') {
      const xAt = (i) => (items.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (items.length - 1)) * plotW);
      const poly = items.map((d, i) => `${xAt(i).toFixed(1)},${yScale(d.value).toFixed(1)}`).join(' ');
      if (type==='area') pieces.push(`<polygon points="${xAt(0)},${zeroY} ${poly} ${xAt(items.length-1)},${zeroY}" fill="${PALETTE[1]}" opacity=".22"/>`);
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

  if (type==='bubble' || type==='heatmap' || type==='scatter') {
    const valid = rows.filter(r=>toNum(r[xCol])!==null && toNum(r[yCol])!==null && (type!=='bubble' || toNum(r[zCol])>0)).length;
    if (valid!==rows.length) summary+=' · '+(rows.length-valid)+' omitted';
  }
  const head = title
    ? `<text x="${pad.left}" y="22" font-size="14" font-weight="700" fill="currentColor">${esc(short(title,Math.floor((width-80)/9)))}</text>`
    : '';
  const aria = esc(title || `${type} chart of ${yName}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${aria}"><title>${aria}</title>${head}${pieces.join('')}</svg>`;
  return { svg, summary, error: '' };
}
