/* Stage Mapper pattern generators: grids, checkerboards, colour bars, numbered tiles,
 * gradients and a formula plotter. They are for aligning and for teaching: a grid shows a
 * curve bending, numbered tiles show which way is up and which tile is which, a plotted
 * formula shows maths landing on a real surface.
 *
 * Each look has the same shape as the others in sources.mjs ({ label, group, icon, params,
 * draw(ctx, w, h, t, params) }). The layout helpers are pure and exported for tests. */

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const int = (v, lo, hi) => clamp(Math.round(+v || 0), lo, hi);

/* ── Pure helpers ─────────────────────────────────────────────── */

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixColors(a, b, k) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
}

/* Positions of the n + 1 lines that divide `size` into n cells, inset by half a line so the
   outer lines are drawn whole instead of half off the edge. */
export function gridLines(divisions, size, thickness = 0) {
  const n = int(divisions, 1, 200), inset = thickness / 2;
  return Array.from({ length: n + 1 }, (_, i) => inset + (i * (size - thickness)) / n);
}

/* How many rows keep checkerboard squares square for a w × h picture. */
export function squareRows(cols, w, h) {
  return Math.max(1, Math.round((int(cols, 1, 200) * h) / w));
}

export const BAR_SETS = ['smpte', 'rainbow', 'gray', 'primaries'];
export function barColors(set, count = 8) {
  const n = int(count, 2, 32);
  if (set === 'smpte') return ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
  if (set === 'primaries') return ['#ff0000', '#00ff00', '#0000ff', '#00ffff', '#ff00ff', '#ffff00', '#ffffff', '#000000'];
  if (set === 'gray') return Array.from({ length: n }, (_, i) => { const v = Math.round((i / (n - 1)) * 255); return `rgb(${v},${v},${v})`; });
  return Array.from({ length: n }, (_, i) => `hsl(${Math.round((i / n) * 360)} 90% 50%)`);
}

/* "1".."N" row by row, or spreadsheet style: column letter then row number (A1, B1 …). */
export function tileLabel(i, cols, mode) {
  if (mode === 'none') return '';
  if (mode === 'ref') {
    const c = i % cols, r = Math.floor(i / cols);
    let letters = '', k = c;
    do { letters = String.fromCharCode(65 + (k % 26)) + letters; k = Math.floor(k / 26) - 1; } while (k >= 0);
    return `${letters}${r + 1}`;
  }
  return String(i + 1);
}

/* Colour stops for a gradient that is either smooth (bands = 0) or in hard steps. */
export function gradientStops(a, b, bands) {
  const n = int(bands, 0, 16);
  if (n < 2) return [[0, mixColors(a, b, 0)], [1, mixColors(a, b, 1)]];
  const stops = [];
  for (let k = 0; k < n; k++) {
    const c = mixColors(a, b, k / (n - 1));
    stops.push([k / n, c], [(k + 1) / n, c]);
  }
  return stops;
}

/* Samples of y = f(x) across the view, with breaks (null) where the curve is undefined or leaps
   off the picture (tan x near its asymptotes), so no line is drawn across the gap. */
export function plotSamples(evaluate, expr, xmin, xmax, ymin, ymax, count = 512) {
  const out = [], span = ymax - ymin;
  let prev = null;
  for (let i = 0; i <= count; i++) {
    const x = xmin + ((xmax - xmin) * i) / count;
    const y = evaluate(expr, x);
    if (!Number.isFinite(y) || Math.abs(y - (ymin + ymax) / 2) > span * 20) { out.push(null); prev = null; continue; }
    if (prev !== null && Math.abs(y - prev) > span * 1.5) out.push(null);
    out.push([x, y]); prev = y;
  }
  return out;
}

/* ── Looks ────────────────────────────────────────────────────── */

const G = 'Generators';
const color = (key, label, def) => ({ key, label, type: 'color', def });
const range = (key, label, min, max, step, def, format) => ({ key, label, type: 'range', min, max, step, def, ...(format ? { format } : {}) });
const select = (key, label, options, def) => ({ key, label, type: 'select', options, def });
const toggle = (key, label, def) => ({ key, label, type: 'toggle', def });

export const patternLooks = {
  'pat-grid': {
    label: 'Grid (adjustable)', group: G, icon: '▦', still: true,
    params: [
      range('divX', 'Columns', 1, 48, 1, 12), range('divY', 'Rows', 1, 48, 1, 8),
      range('thick', 'Line thickness', 1, 24, 1, 3, (v) => `${v} px`),
      toggle('dots', 'Dots where lines cross', 0), toggle('diag', 'Corner-to-corner diagonals', 0),
      color('fg', 'Line colour', '#ffffff'), color('bg', 'Background', '#000000'),
    ],
    draw(ctx, w, h, t, p) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const th = +p.thick, xs = gridLines(p.divX, w, th), ys = gridLines(p.divY, h, th);
      ctx.strokeStyle = p.fg; ctx.fillStyle = p.fg; ctx.lineWidth = th;
      ctx.beginPath();
      for (const x of xs) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (const y of ys) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      if (+p.diag) { ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.moveTo(w, 0); ctx.lineTo(0, h); }
      ctx.stroke();
      if (+p.dots) for (const x of xs) for (const y of ys) { ctx.beginPath(); ctx.arc(x, y, th * 1.8, 0, TAU); ctx.fill(); }
    },
  },

  'pat-checker': {
    label: 'Checkerboard', group: G, icon: '▚',
    params: [
      range('cols', 'Columns', 1, 64, 1, 12), toggle('square', 'Square cells', 1), range('rows', 'Rows (if not square)', 1, 36, 1, 6),
      range('speed', 'Scroll speed', 0, 4, 0.1, 0, (v) => (+v ? `${v} cells/s` : 'still')),
      color('a', 'Colour A', '#ffffff'), color('b', 'Colour B', '#000000'),
    ],
    draw(ctx, w, h, t, p) {
      const cols = int(p.cols, 1, 64), rows = +p.square ? squareRows(cols, w, h) : int(p.rows, 1, 36);
      const cw = w / cols, ch = h / rows, shift = ((+p.speed || 0) * t) % 2;
      ctx.fillStyle = p.b; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = p.a;
      for (let j = 0; j < rows; j++) for (let i = -2; i < cols + 2; i++) {
        if ((((i + j) % 2) + 2) % 2) continue;
        ctx.fillRect((i + shift) * cw, j * ch, cw + 0.5, ch + 0.5);
      }
    },
  },

  'pat-bars': {
    label: 'Colour bars', group: G, icon: '▥', still: true,
    params: [
      select('set', 'Bars', [['smpte', 'Broadcast (SMPTE)'], ['rainbow', 'Rainbow'], ['gray', 'Grey steps'], ['primaries', 'Primaries + black']], 'smpte'),
      range('count', 'Bars (rainbow and grey)', 2, 32, 1, 8),
      select('dir', 'Direction', [['v', 'Vertical bars'], ['h', 'Horizontal bars']], 'v'),
    ],
    draw(ctx, w, h, t, p) {
      const cs = barColors(p.set, p.count), vertical = p.dir !== 'h';
      cs.forEach((c, i) => {
        ctx.fillStyle = c;
        if (vertical) ctx.fillRect((i * w) / cs.length, 0, w / cs.length + 0.5, h);
        else ctx.fillRect(0, (i * h) / cs.length, w, h / cs.length + 0.5);
      });
    },
  },

  'pat-tiles': {
    label: 'Numbered tiles', group: G, icon: '№', still: true,
    params: [
      range('cols', 'Columns', 1, 16, 1, 6), range('rows', 'Rows', 1, 12, 1, 4),
      select('labels', 'Labels', [['number', '1, 2, 3 …'], ['ref', 'A1, B1, C1 …'], ['none', 'None']], 'number'),
      toggle('up', 'Show which way is up', 1),
    ],
    draw(ctx, w, h, t, p) {
      const cols = int(p.cols, 1, 16), rows = int(p.rows, 1, 12), cw = w / cols, ch = h / rows;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const n = j * cols + i, x = i * cw, y = j * ch;
        ctx.fillStyle = `hsl(${(n * 47) % 360} 55% 36%)`; ctx.fillRect(x, y, cw + 0.5, ch + 0.5);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
        const label = tileLabel(n, cols, p.labels);
        if (label) {
          ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.min(cw / Math.max(2, label.length * 0.75), ch * 0.45)}px system-ui, sans-serif`;
          ctx.fillText(label, x + cw / 2, y + ch / 2 + (+p.up ? ch * 0.08 : 0));
        }
        if (+p.up) {
          const s = Math.min(cw, ch) * 0.14;
          ctx.fillStyle = '#ffe28a'; ctx.beginPath();
          ctx.moveTo(x + cw / 2, y + ch * 0.07); ctx.lineTo(x + cw / 2 + s, y + ch * 0.07 + s * 1.6); ctx.lineTo(x + cw / 2 - s, y + ch * 0.07 + s * 1.6); ctx.closePath(); ctx.fill();
        }
      }
    },
  },

  'pat-gradient': {
    label: 'Gradient', group: G, icon: '◐',
    params: [
      select('type', 'Shape', [['linear', 'Linear'], ['radial', 'Radial'], ['sweep', 'Sweep (around)']], 'linear'),
      range('angle', 'Angle', 0, 360, 1, 0, (v) => `${v}°`),
      range('spin', 'Spin', 0, 90, 1, 0, (v) => (+v ? `${v}°/s` : 'still')),
      range('bands', 'Hard bands (0 = smooth)', 0, 16, 1, 0),
      color('a', 'From', '#000000'), color('b', 'To', '#ffffff'),
    ],
    draw(ctx, w, h, t, p) {
      const deg = (+p.angle + (+p.spin || 0) * t) % 360, th = (deg * Math.PI) / 180, cx = w / 2, cy = h / 2;
      let g;
      if (p.type === 'radial') g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) / 2);
      else if (p.type === 'sweep' && ctx.createConicGradient) g = ctx.createConicGradient(th, cx, cy);
      else {
        const dx = Math.cos(th), dy = Math.sin(th), len = Math.abs(w * dx) + Math.abs(h * dy);
        g = ctx.createLinearGradient(cx - (dx * len) / 2, cy - (dy * len) / 2, cx + (dx * len) / 2, cy + (dy * len) / 2);
      }
      for (const [at, c] of gradientStops(p.a, p.b, p.bands)) g.addColorStop(at, c);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    },
  },

  'pat-formula': {
    label: 'Plot a formula', group: G, icon: 'ƒ', still: true,
    params: [
      { key: 'expr', label: 'y = f(x)', type: 'text', def: 'sin(x)' },
      range('half', 'Half-width of the view', 1, 50, 1, 10, (v) => `x from −${v} to ${v}`),
      range('thick', 'Curve thickness', 1, 20, 1, 5, (v) => `${v} px`),
      toggle('axes', 'Axes and grid', 1),
      color('fg', 'Curve colour', '#ffe28a'), color('bg', 'Background', '#050a14'),
    ],
    draw(ctx, w, h, t, p) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const ge = globalThis.GraphExpr, half = clamp(+p.half || 10, 1, 50), halfY = (half * h) / w;
      const X = (x) => ((x + half) / (2 * half)) * w, Y = (y) => h / 2 - (y / (2 * halfY)) * h;
      if (+p.axes) {
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let k = Math.ceil(-half); k <= half; k++) { ctx.moveTo(X(k), 0); ctx.lineTo(X(k), h); }
        for (let k = Math.ceil(-halfY); k <= halfY; k++) { ctx.moveTo(0, Y(k)); ctx.lineTo(w, Y(k)); }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(X(0), 0); ctx.lineTo(X(0), h); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke();
      }
      ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = `600 ${h * 0.045}px ui-monospace, monospace`; ctx.fillStyle = '#fff';
      if (!ge) { ctx.fillText('The formula plotter needs graph-expr.js on this page.', 12, 10); return; }
      const expr = String(p.expr || '');
      const pts = plotSamples((e, x) => ge.evaluate(e, x), expr, -half, half, -halfY, halfY, 600);
      ctx.fillText(`y = ${expr.replace(/^\s*(y|f\(x\))\s*=\s*/i, '')}`, 12, 10);
      ctx.strokeStyle = p.fg; ctx.lineWidth = +p.thick || 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      let pen = false;
      for (const pt of pts) {
        if (!pt) { pen = false; continue; }
        const px = X(pt[0]), py = Y(pt[1]);
        if (pen) ctx.lineTo(px, py); else { ctx.moveTo(px, py); pen = true; }
      }
      ctx.stroke();
    },
  },
};
