// Sizes the row of chord diagrams under each bar (pure: no DOM, all lengths in px).
// The sheet asks for a size first and engraves around the answer, so a diagram can never run into its
// label, its neighbour or the next line of music, whatever the Music size and Diagram size are.
// A cell is { w, h, label }: the drawing's own width and height, and the width its caption needs.

// Space between two diagrams, and the smallest text any aid on the screen may use.
export const GAP = 10, MIN_LABEL = 11;

const sum = list => list.reduce((a, b) => a + b, 0);
const cellWidth = (cell, scale) => Math.max(cell.w * scale, cell.label || 0);
const lines = (cells, tiers) => Array.from({ length: tiers }, (_, t) => cells.filter((c, i) => i % tiers === t));
const lineWidth = (cells, scale) => sum(cells.map(c => cellWidth(c, scale))) + GAP * Math.max(0, cells.length - 1);

/* Caption type: `unit` is the staff space, `size` the Diagram size (1 = 100 %). */
export function captionMetrics(unit, size, oneLine) {
  const font = Math.max(MIN_LABEL, Math.min(18, unit * 1.1, unit * Math.sqrt(size)));
  return { font, head: oneLine ? font * 1.35 + 3 : font * 2.6 + 4 };
}

/* One scale for the whole tune. Past 100 % it stops growing where a bar that fits on one row would have to
   break onto two, so a bigger setting never scrambles the page. */
export function diagramScaleFor(rows, line, base, size) {
  const oneRow = cells => (line - GAP * (cells.length - 1)) / sum(cells.map(c => c.w));
  const full = rows.filter(cells => cells.length);
  let scale = base * size;
  if (size > 1) scale = Math.max(base, Math.min(scale, ...full.map(oneRow).filter(s => s >= base)));
  return Math.min(scale, ...full.map(cells => line / Math.max(...cells.map(c => c.w))));
}

/* Fits a bar's diagrams into `width`: one row if possible, else up to `maxTiers` stacked rows (every
   tiers-th chord on each), else smaller drawings. */
export function fitRow(cells, width, scale, head, maxTiers = 3) {
  const tiersMax = Math.max(1, Math.min(maxTiers, cells.length));
  let tiers = 0, fitted = scale, squeezed = false;
  for (let t = 1; t <= tiersMax && !tiers; t++) {
    if (lines(cells, t).every(l => lineWidth(l, scale) <= width + 0.01)) tiers = t;
  }
  if (!tiers) {
    squeezed = true; fitted = 0;
    for (let t = 1; t <= tiersMax; t++) {
      const s = Math.min(scale, ...lines(cells, t).map(l => Math.max(1, width - GAP * (l.length - 1)) / sum(l.map(c => c.w))));
      if (s > fitted * 1.05) { fitted = s; tiers = t; }
    }
  }
  const tall = Math.max(0, ...cells.map(c => c.h)) * fitted, lineH = head + tall + (tiers > 1 ? GAP : 2);
  return { scale: fitted, tiers, lineH, height: lineH * tiers,
    widths: cells.map(c => squeezed ? c.w * fitted : cellWidth(c, fitted)) };
}

/* The bar width that lets fitRow() keep `scale`, never asking for more than one full line. */
export function roomFor(cells, line, scale) {
  if (!cells.length) return 0;
  for (let t = 1; t <= Math.min(3, cells.length); t++) {
    const need = Math.max(...lines(cells, t).map(l => lineWidth(l, scale)));
    if (need <= line) return need;
  }
  return line;
}

/* Left edges: each diagram starts at its chord's x, nudged right only to clear the one before it, then
   pulled back so the last one ends inside the bar. */
export function placeRow(xs, widths, tiers, width) {
  const left = [];
  xs.forEach((x, i) => { left[i] = Math.max(0, x, i >= tiers ? left[i - tiers] + widths[i - tiers] + GAP : 0); });
  for (let i = xs.length - 1; i >= 0; i--) {
    const end = i + tiers < xs.length ? left[i + tiers] - GAP : width;
    left[i] = Math.max(0, Math.min(left[i], end - widths[i]));
  }
  return left;
}
