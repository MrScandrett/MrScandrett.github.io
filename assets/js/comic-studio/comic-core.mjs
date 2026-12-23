/*
 * comic-core.mjs — the pure half of the Comics & Manga Studio (no DOM, no canvas).
 *
 * Page geometry is in "units": 100 per inch for print formats (so 1 pt = 100/72 units)
 * and plain pixels for screen formats (webtoon, square post). A panel is a quad
 * [[x,y] × 4] in clockwise order from the top-left, so manga's slanted gutters are
 * the same shape as a plain grid. Balloons, captions and sound effects ("items") sit
 * on the page, not inside a panel, the way a letterer works on a finished page.
 *
 * Tests: node --test tests/comic-studio.test.mjs
 */

export const FORMATS = {
  us: {
    id: 'us', label: 'US comic book', note: '6.625 × 10.1875 in trim · 300 dpi',
    w: 663, h: 1019, print: true, exportScale: 3, bleed: 12.5, safe: 37.5, margin: 50, gutter: 18,
    text: 12.5, minText: 9.7, line: 2.2, dir: 'ltr',
  },
  manga: {
    id: 'manga', label: 'Manga tankōbon (B6)', note: '128 × 182 mm trim · 300 dpi',
    w: 504, h: 717, print: true, exportScale: 3, bleed: 12.5, safe: 31, margin: 38, gutter: 14,
    text: 11, minText: 9.7, line: 1.8, dir: 'rtl',
  },
  letter: {
    id: 'letter', label: 'Letter page (school printer)', note: '8.5 × 11 in · 300 dpi',
    w: 850, h: 1100, print: true, exportScale: 3, bleed: 0, safe: 50, margin: 55, gutter: 20,
    text: 14, minText: 9.7, line: 2.4, dir: 'ltr',
  },
  strip: {
    id: 'strip', label: 'Newspaper strip', note: '4-panel daily strip · 1950 px wide',
    w: 1300, h: 420, print: false, exportScale: 1.5, bleed: 0, safe: 16, margin: 20, gutter: 18,
    text: 19, minText: 14, line: 2.6, dir: 'ltr',
  },
  webtoon: {
    id: 'webtoon', label: 'Webtoon (vertical scroll)', note: '800 px wide · read on a phone',
    w: 800, h: 2560, print: false, exportScale: 1, bleed: 0, safe: 40, margin: 40, gutter: 120,
    text: 26, minText: 22, line: 3, dir: 'ltr',
  },
  square: {
    id: 'square', label: 'Square post', note: '1080 × 1080 px',
    w: 1080, h: 1080, print: false, exportScale: 1, bleed: 0, safe: 54, margin: 40, gutter: 22,
    text: 30, minText: 24, line: 3.4, dir: 'ltr',
  },
};

/* Layout templates. Each row is { h: weight, cols: [weights], slant?: k }.
   slant tilts the gutter under that row (fraction of the live height across its width);
   cut tilts the vertical gutters in the row. Manga layouts lean on both. */
export const LAYOUTS = {
  splash: { label: 'Splash page', rows: [{ h: 1, cols: [1] }] },
  tiers2: { label: 'Two tiers', rows: [{ h: 1, cols: [1] }, { h: 1, cols: [1] }] },
  tiers3: { label: 'Three tiers', rows: [{ h: 1, cols: [1] }, { h: 1, cols: [1] }, { h: 1, cols: [1] }] },
  grid4: { label: '2 × 2 grid', rows: [{ h: 1, cols: [1, 1] }, { h: 1, cols: [1, 1] }] },
  grid6: { label: '6-panel grid', rows: [{ h: 1, cols: [1, 1] }, { h: 1, cols: [1, 1] }, { h: 1, cols: [1, 1] }] },
  grid9: { label: '9-panel grid', rows: [{ h: 1, cols: [1, 1, 1] }, { h: 1, cols: [1, 1, 1] }, { h: 1, cols: [1, 1, 1] }] },
  establish: { label: 'Establishing shot', rows: [{ h: 1.35, cols: [1] }, { h: 1, cols: [1, 1] }, { h: 1, cols: [1.4, 1] }] },
  widescreen: { label: 'Widescreen', rows: [{ h: 1, cols: [1] }, { h: 1, cols: [1] }, { h: 1, cols: [1] }, { h: 1, cols: [1] }] },
  action: { label: 'Manga action', rows: [{ h: 1, cols: [1.3, 1], slant: 0.05, cut: 0.12 }, { h: 1.3, cols: [1], slant: -0.06 }, { h: 1, cols: [1, 1, 1], cut: -0.1 }] },
  impact: { label: 'Manga impact', rows: [{ h: 0.8, cols: [1, 1], slant: -0.07, cut: 0.15 }, { h: 1.6, cols: [1] , slant: 0.05 }, { h: 0.8, cols: [1, 1], cut: -0.15 }] },
  strip3: { label: '3-panel strip', rows: [{ h: 1, cols: [1, 1, 1] }] },
  strip4: { label: '4-panel strip', rows: [{ h: 1, cols: [1, 1, 1, 1] }] },
  yonkoma: { label: 'Yonkoma (4 down)', rows: [{ h: 1, cols: [1] }, { h: 1, cols: [1] }, { h: 1, cols: [1] }, { h: 1, cols: [1] }] },
  scroll: { label: 'Webtoon scroll', rows: [{ h: 1.2, cols: [1] }, { h: 0.8, cols: [1] }, { h: 1.1, cols: [1] }] },
};

/* Which templates suit which format (first one is the default for a new page). */
export const FORMAT_LAYOUTS = {
  us: ['establish', 'grid6', 'grid4', 'tiers3', 'widescreen', 'grid9', 'splash', 'action', 'impact'],
  manga: ['action', 'impact', 'establish', 'grid4', 'tiers3', 'yonkoma', 'splash', 'grid6'],
  letter: ['establish', 'grid6', 'grid4', 'tiers3', 'grid9', 'splash', 'action', 'impact'],
  strip: ['strip4', 'strip3', 'splash'],
  webtoon: ['scroll', 'tiers2', 'splash', 'tiers3'],
  square: ['grid4', 'splash', 'tiers2', 'strip3'],
};

export const ITEM_KINDS = ['speech', 'thought', 'whisper', 'shout', 'caption', 'sfx'];

export const FONTS = {
  letter: { family: 'Comic Letter', label: 'Hand lettering', caps: true },
  marker: { family: 'Comic Marker', label: 'Marker', caps: false },
  block: { family: 'Comic Block', label: 'Block (SFX)', caps: true },
  bubble: { family: 'Comic Bubble', label: 'Bubble (SFX)', caps: false },
  narrow: { family: 'Comic Narrow', label: 'Narrow caption', caps: true },
};

/* ---------- small geometry ---------- */

export const lerp = (a, b, t) => a + (b - a) * t;
export const lerpPt = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

export function centroid(pts) {
  let x = 0, y = 0;
  for (const p of pts) { x += p[0]; y += p[1]; }
  return [x / pts.length, y / pts.length];
}

export function bbox(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function pointInPolygon(pt, pts) {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* Deterministic PRNG so speed lines and shout spikes don't shimmer on redraw. */
export function rng(seed) {
  let s = 2166136261 >>> 0;
  for (const ch of String(seed)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let idCounter = 0;
export function uid(prefix = 'x') {
  idCounter = (idCounter + 1) % 1e6;
  return `${prefix}${Date.now().toString(36).slice(-5)}${idCounter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/* ---------- page areas ---------- */

export function liveArea(fmt) {
  return { x: fmt.margin, y: fmt.margin, w: fmt.w - 2 * fmt.margin, h: fmt.h - 2 * fmt.margin };
}
export function safeArea(fmt) {
  return { x: fmt.safe, y: fmt.safe, w: fmt.w - 2 * fmt.safe, h: fmt.h - 2 * fmt.safe };
}

/* ---------- panel layout ---------- */

/* Lines: "horizontal-ish" y = a + b·x, "vertical-ish" x = c + d·y. */
function meet(h, v) {
  const x = (v.c + v.d * h.a) / (1 - v.d * h.b);
  return [x, h.a + h.b * x];
}

/**
 * Build the panels of a template inside the format's live area.
 * Gutters are kept a constant width even where they slant.
 */
export function layoutPanels(layoutId, fmt, { gutter = fmt.gutter, mirror = false } = {}) {
  const L = LAYOUTS[layoutId] || LAYOUTS.grid6;
  const A = liveArea(fmt);
  const rows = L.rows;
  const total = rows.reduce((s, r) => s + r.h, 0);
  const usableH = A.h - gutter * (rows.length - 1);
  const cx = A.x + A.w / 2;
  // Row boundaries (centre lines of the horizontal gutters).
  const bounds = [];
  let y = A.y;
  rows.forEach((row, i) => {
    y += (usableH * row.h) / total;
    if (i < rows.length - 1) {
      const b = ((row.slant || 0) * A.h) / A.w; // slope
      bounds.push({ mid: y + gutter / 2, b });
      y += gutter;
    }
  });
  const hLine = (mid, b, off) => {
    // Offsetting a sloped line by `off` perpendicular moves its intercept by off·√(1+b²).
    const a = mid - b * cx + off * Math.sqrt(1 + b * b);
    return { a, b };
  };
  const panels = [];
  rows.forEach((row, ri) => {
    const top = ri === 0 ? { a: A.y, b: 0 } : hLine(bounds[ri - 1].mid, bounds[ri - 1].b, gutter / 2);
    const bot = ri === rows.length - 1 ? { a: A.y + A.h, b: 0 } : hLine(bounds[ri].mid, bounds[ri].b, -gutter / 2);
    const colTotal = row.cols.reduce((s, c) => s + c, 0);
    const usableW = A.w - gutter * (row.cols.length - 1);
    // Row's vertical middle, at the page centre, for tilting the vertical gutters.
    const rowMidY = ((top.a + top.b * cx) + (bot.a + bot.b * cx)) / 2;
    const rowH = (bot.a + bot.b * cx) - (top.a + top.b * cx);
    const d = row.cut ? (row.cut * A.w) / Math.max(1, rowH) / Math.max(1, row.cols.length) : 0;
    let x = A.x;
    const verts = [];
    row.cols.forEach((c, ci) => {
      x += (usableW * c) / colTotal;
      if (ci < row.cols.length - 1) { verts.push(x + gutter / 2); x += gutter; }
    });
    const vLine = (mid, off) => {
      const k = Math.sqrt(1 + d * d);
      return { c: mid - d * rowMidY + off * k, d };
    };
    row.cols.forEach((_, ci) => {
      const left = ci === 0 ? { c: A.x, d: 0 } : vLine(verts[ci - 1], gutter / 2);
      const right = ci === row.cols.length - 1 ? { c: A.x + A.w, d: 0 } : vLine(verts[ci], -gutter / 2);
      panels.push({
        id: uid('p'),
        pts: [meet(top, left), meet(top, right), meet(bot, right), meet(bot, left)].map(roundPt),
      });
    });
  });
  if (mirror) return panels.map((p) => ({ ...p, pts: mirrorPts(p.pts, fmt.w) }));
  return panels;
}

const roundPt = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];

/* Mirror a quad left-right and keep it clockwise from the top-left. */
export function mirrorPts(pts, pageW) {
  const m = pts.map(([x, y]) => [pageW - x, y]);
  return [m[1], m[0], m[3], m[2]];
}

/**
 * Split a quad panel in two with a gutter. dir 'h' cuts across (top/bottom halves),
 * 'v' cuts down (left/right). t is where along the panel; tilt slants the cut
 * (in units of panel size, e.g. 0.1).
 */
export function splitPanel(pts, dir, gutter, t = 0.5, tilt = 0) {
  const [tl, tr, br, bl] = pts;
  const g = gutter / 2;
  if (dir === 'h') {
    const L = lerpPt(tl, bl, clamp(t - tilt, 0.08, 0.92));
    const R = lerpPt(tr, br, clamp(t + tilt, 0.08, 0.92));
    return [
      [tl, tr, toward(R, tr, g), toward(L, tl, g)].map(roundPt),
      [toward(L, bl, g), toward(R, br, g), br, bl].map(roundPt),
    ];
  }
  const T = lerpPt(tl, tr, clamp(t + tilt, 0.08, 0.92));
  const B = lerpPt(bl, br, clamp(t - tilt, 0.08, 0.92));
  return [
    [tl, toward(T, tl, g), toward(B, bl, g), bl].map(roundPt),
    [toward(T, tr, g), tr, br, toward(B, br, g)].map(roundPt),
  ];
}

/* Move p by `dist` toward q (keeps a cut point on its panel edge). */
function toward(p, q, dist) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const len = Math.hypot(dx, dy) || 1;
  const s = Math.min(1, dist / len);
  return [p[0] + dx * s, p[1] + dy * s];
}

/* ---------- reading order ---------- */

/**
 * Recursive XY-cut, the way a reader's eye moves: take the topmost tier first
 * (a horizontal cut no box crosses), else split into columns, read left→right
 * or right→left for manga. Boxes may overlap a cut by a quarter of their size,
 * so slanted manga gutters still read as tiers.
 */
export function readingOrder(boxes, dir = 'ltr') {
  const idx = boxes.map((_, i) => i);
  const out = [];
  const crosses = (lo, hi, at) => lo + (hi - lo) * 0.25 < at && at < hi - (hi - lo) * 0.25;
  const walk = (set) => {
    if (set.length <= 1) { out.push(...set); return; }
    // Horizontal cut: candidate lines at each box's bottom, topmost first.
    const ys = [...new Set(set.map((i) => boxes[i].y + boxes[i].h))].sort((a, b) => a - b);
    for (const y of ys) {
      if (set.some((i) => crosses(boxes[i].y, boxes[i].y + boxes[i].h, y))) continue;
      const top = set.filter((i) => boxes[i].y + boxes[i].h / 2 < y);
      const bot = set.filter((i) => boxes[i].y + boxes[i].h / 2 >= y);
      if (top.length && bot.length) { walk(top); walk(bot); return; }
    }
    // Vertical cut.
    const xs = [...new Set(set.map((i) => boxes[i].x + boxes[i].w))].sort((a, b) => a - b);
    for (const x of xs) {
      if (set.some((i) => crosses(boxes[i].x, boxes[i].x + boxes[i].w, x))) continue;
      const left = set.filter((i) => boxes[i].x + boxes[i].w / 2 < x);
      const right = set.filter((i) => boxes[i].x + boxes[i].w / 2 >= x);
      if (left.length && right.length) {
        if (dir === 'rtl') { walk(right); walk(left); } else { walk(left); walk(right); }
        return;
      }
    }
    // No clean cut: top to bottom, then across.
    const sorted = [...set].sort((a, b) => {
      const A = boxes[a], B = boxes[b];
      const dy = (A.y + A.h / 2) - (B.y + B.h / 2);
      if (Math.abs(dy) > Math.min(A.h, B.h) / 2) return dy;
      return dir === 'rtl' ? (B.x - A.x) : (A.x - B.x);
    });
    out.push(...sorted);
  };
  walk(idx);
  return out;
}

export function panelOrder(panels, dir) {
  return readingOrder(panels.map((p) => bbox(p.pts)), dir).map((i) => panels[i]);
}

/* Which panel an item belongs to: the one under its centre, else the nearest. */
export function panelOf(item, panels) {
  const c = [item.x, item.y];
  const hit = panels.find((p) => pointInPolygon(c, p.pts));
  if (hit) return hit;
  let best = null, bd = Infinity;
  for (const p of panels) {
    const [px, py] = centroid(p.pts);
    const d = Math.hypot(px - c[0], py - c[1]);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

/* Lettering order: panel by panel in reading order, then within the panel the same way. */
export function itemOrder(page, dir) {
  const words = page.items.filter((it) => it.kind !== 'sfx');
  const order = panelOrder(page.panels, dir);
  const rank = new Map(order.map((p, i) => [p.id, i]));
  const groups = new Map();
  for (const it of words) {
    const p = panelOf(it, page.panels);
    const k = p ? rank.get(p.id) : 1e9;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  const out = [];
  for (const k of [...groups.keys()].sort((a, b) => a - b)) {
    const g = groups.get(k);
    out.push(...readingOrder(g.map(itemBox), dir).map((i) => g[i]));
  }
  return out;
}

export function itemBox(it) {
  return { x: it.x - it.w / 2, y: it.y - it.h / 2, w: it.w, h: it.h };
}

/* ---------- text ---------- */

/* Split into words; *word* marks emphasis (lettered bold). */
export function tokenize(text) {
  const lines = String(text || '').split(/\r?\n/);
  return lines.map((line) => line.split(/\s+/).filter(Boolean).map((w) => {
    const bold = /^\*.+\*[.,!?…'"]*$/.test(w) || /^\*[^*]+\*$/.test(w);
    return { text: w.replace(/\*/g, ''), bold };
  }));
}

/**
 * Greedy wrap. measure(str, bold) returns a width in units. Hard newlines are kept.
 * Returns [{ words:[{text,bold}], width }].
 */
export function wrapText(text, maxWidth, measure) {
  const space = measure(' ', false);
  const out = [];
  for (const para of tokenize(text)) {
    if (!para.length) { out.push({ words: [], width: 0 }); continue; }
    let line = [], width = 0;
    for (const w of para) {
      const ww = measure(w.text, w.bold);
      const next = line.length ? width + space + ww : ww;
      if (line.length && next > maxWidth) {
        out.push({ words: line, width });
        line = [w]; width = ww;
      } else { line.push(w); width = next; }
    }
    out.push({ words: line, width });
  }
  return out;
}

/* How much bigger than its text block each balloon shape must be. */
const SHAPE_PAD = {
  speech: { kx: 1.32, ky: 1.42 },
  whisper: { kx: 1.32, ky: 1.42 },
  thought: { kx: 1.48, ky: 1.6 },
  shout: { kx: 1.62, ky: 1.78 },
  caption: { kx: 1, ky: 1 },
  sfx: { kx: 1, ky: 1 },
};

/* The text block that fits inside an item's shape (the inverse of fitBalloon). */
export function textArea(it) {
  const pad = SHAPE_PAD[it.kind] || SHAPE_PAD.speech;
  const padAbs = it.kind === 'caption' ? it.size * 0.7 : it.size * 0.6;
  return { w: Math.max(it.size * 2, (it.w - padAbs * 2) / pad.kx), h: Math.max(it.size, (it.h - padAbs * 1.6) / pad.ky) };
}

/**
 * Find a balloon size that hugs its text. Comic balloons read best a little wider
 * than tall (about 1.5 : 1), so try every wrap width and keep the one closest to that.
 */
export function fitBalloon(text, kind, size, measure) {
  const lh = size * 1.18;
  const pad = SHAPE_PAD[kind] || SHAPE_PAD.speech;
  const padAbs = kind === 'caption' ? size * 0.7 : size * 0.6;
  const words = tokenize(text).flat();
  const longest = words.reduce((m, w) => Math.max(m, measure(w.text, w.bold)), size * 2);
  let best = null;
  for (let mw = longest; mw <= size * 34; mw += size * 0.75) {
    const lines = wrapText(text, mw, measure);
    const tw = Math.max(...lines.map((l) => l.width), size * 2);
    const th = lines.length * lh;
    const w = tw * pad.kx + padAbs * 2;
    const h = th * pad.ky + padAbs * 1.6;
    const target = kind === 'caption' ? 3 : 1.5;
    const score = Math.abs(Math.log(w / h / target)) + (w * h) / (size * size * 4000);
    if (!best || score < best.score) best = { w, h, lines, score, tw, th };
    if (lines.length === 1) break;
  }
  return { w: Math.ceil(best.w) + 1, h: Math.ceil(best.h) + 1, lines: best.lines, lineHeight: lh };
}

/* ---------- balloon outlines ---------- */

/**
 * Outline of an item as page-unit points (closed), plus extra circles (thought
 * trail) and a dashed flag (whisper). The tail is a curved wedge pointing at
 * item.tail, built into the same outline so fill and stroke are one shape.
 */
export function balloonShape(it) {
  const cx = it.x, cy = it.y, rx = it.w / 2, ry = it.h / 2;
  const kind = it.kind;
  if (kind === 'caption' || kind === 'sfx') {
    return {
      pts: [[cx - rx, cy - ry], [cx + rx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry]],
      circles: [], dashed: false,
    };
  }
  const tail = it.tail && kind !== 'thought' ? it.tail : null;
  const N = 72;
  const rand = rng(it.id || 'balloon');
  const radiusAt = (() => {
    if (kind === 'shout') {
      const spikes = clamp(Math.round((rx + ry) / 9), 12, 22);
      const jit = Array.from({ length: spikes * 2 }, () => rand());
      return (i, n) => {
        const k = Math.floor((i / n) * spikes * 2);
        return k % 2 === 0 ? 1.08 + jit[k] * 0.1 : 0.8 + jit[k] * 0.06;
      };
    }
    return () => 1;
  })();
  const n = kind === 'shout' ? clamp(Math.round((rx + ry) / 9), 12, 22) * 2 : N;
  let ang0 = 0, half = 0, tip = null;
  if (tail) {
    const nx = (tail.x - cx) / rx, ny = (tail.y - cy) / ry;
    if (nx * nx + ny * ny > 1.05) {
      tip = [tail.x, tail.y];
      ang0 = Math.atan2(ny, nx);
      half = clamp(0.2 * (60 / Math.max(40, Math.min(rx, ry) * 2)) + 0.1, 0.13, 0.32);
    }
  }
  const pts = [];
  const at = (a, r = 1) => [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  if (kind === 'thought') {
    // Cloud: bumps between points on a slightly smaller ellipse.
    const bumps = clamp(Math.round((Math.PI * (rx + ry)) / (Math.min(rx, ry) * 0.62)), 8, 18);
    for (let b = 0; b < bumps; b++) {
      const a1 = (b / bumps) * Math.PI * 2, a2 = ((b + 1) / bumps) * Math.PI * 2;
      const p1 = at(a1, 0.9), p2 = at(a2, 0.9), c = at((a1 + a2) / 2, 1.16 + rand() * 0.05);
      for (let s = 0; s < 8; s++) {
        const t = s / 8;
        pts.push([
          (1 - t) * (1 - t) * p1[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0],
          (1 - t) * (1 - t) * p1[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1],
        ]);
      }
    }
    const circles = [];
    if (it.tail) {
      const nx = (it.tail.x - cx) / rx, ny = (it.tail.y - cy) / ry;
      const a = Math.atan2(ny, nx);
      const edge = at(a, 1.12);
      const r0 = Math.min(rx, ry) * 0.2;
      for (let k = 0; k < 3; k++) {
        const t = (k + 0.6) / 3.2;
        circles.push({ x: lerp(edge[0], it.tail.x, t), y: lerp(edge[1], it.tail.y, t), r: r0 * (1 - k * 0.3) });
      }
    }
    return { pts, circles, dashed: false };
  }
  if (!tip) {
    for (let i = 0; i < n; i++) pts.push(at((i / n) * Math.PI * 2, radiusAt(i, n)));
    return { pts, circles: [], dashed: kind === 'whisper' };
  }
  const start = ang0 + half, span = Math.PI * 2 - 2 * half;
  for (let i = 0; i <= n; i++) {
    const a = start + (span * i) / n;
    const k = Math.round((((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * n) % n;
    pts.push(at(a, radiusAt(k, n)));
  }
  // Curved tail: both sides bow the same way, like a lettered tail.
  const b1 = pts[pts.length - 1], b2 = pts[0];
  const mid = [(b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2];
  const len = Math.hypot(tip[0] - mid[0], tip[1] - mid[1]) || 1;
  const nrm = [-(tip[1] - mid[1]) / len, (tip[0] - mid[0]) / len];
  const bend = (it.tailBend ?? 0.18) * len;
  const curve = (p, q, c, rev) => {
    for (let s = 1; s < 10; s++) {
      const t = rev ? 1 - s / 10 : s / 10;
      pts.push([
        (1 - t) * (1 - t) * p[0] + 2 * (1 - t) * t * c[0] + t * t * q[0],
        (1 - t) * (1 - t) * p[1] + 2 * (1 - t) * t * c[1] + t * t * q[1],
      ]);
    }
  };
  if (kind === 'shout') {
    pts.push(tip);
  } else {
    const c1 = [lerp(b1[0], tip[0], 0.5) + nrm[0] * bend, lerp(b1[1], tip[1], 0.5) + nrm[1] * bend];
    const c2 = [lerp(b2[0], tip[0], 0.5) + nrm[0] * bend, lerp(b2[1], tip[1], 0.5) + nrm[1] * bend];
    curve(b1, tip, c1, false);
    pts.push(tip);
    curve(b2, tip, c2, true);
  }
  return { pts, circles: [], dashed: kind === 'whisper' };
}

/* ---------- panel effects (drawn over the art) ---------- */

/**
 * Manga focus lines (集中線) or speed lines, as line segments clipped later to the panel.
 * focus: wedges from the panel edge toward a calm centre. speed: horizontal streaks.
 */
export function effectLines(panel, kind, seed = panel.id) {
  const r = rng(seed + kind);
  const b = bbox(panel.pts);
  const out = [];
  if (kind === 'focus') {
    const [cx, cy] = panel.focus || centroid(panel.pts);
    const R = Math.hypot(b.w, b.h);
    const inner = Math.min(b.w, b.h) * 0.28;
    const n = Math.round(clamp((b.w + b.h) / 3, 60, 220));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.05;
      const r0 = inner * (0.8 + r() * 0.9);
      out.push({ x1: cx + Math.cos(a) * R, y1: cy + Math.sin(a) * R, x2: cx + Math.cos(a) * r0, y2: cy + Math.sin(a) * r0, w: 0.6 + r() * 2.2 });
    }
  } else if (kind === 'speed') {
    const n = Math.round(clamp(b.h / 4, 20, 160));
    for (let i = 0; i < n; i++) {
      const y = b.y + r() * b.h;
      const len = b.w * (0.25 + r() * 0.6);
      const x1 = r() < 0.5 ? b.x - 4 : b.x + b.w + 4;
      const x2 = x1 < b.x ? x1 + len : x1 - len;
      out.push({ x1, y1: y, x2, y2: y, w: 0.5 + r() * 1.8 });
    }
  }
  return out;
}

/* ---------- art: photo flattening, cleanup, screentone ---------- */

export const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export function histogramPercentiles(data, ps) {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    hist[Math.round(luma(data[i], data[i + 1], data[i + 2]))]++;
    n++;
  }
  return ps.map((p) => {
    const want = p * n;
    let acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= want) return v; }
    return 255;
  });
}

/* Ink and paper levels for a scanned or photographed drawing: almost all of a
   drawing is paper, so the median is paper and the darkest 1% is ink. */
export function autoLevels(data) {
  const [black, median] = histogramPercentiles(data, [0.01, 0.5]);
  const white = clamp(Math.round(median * 0.94), 60, 255);
  return { black: clamp(Math.min(black + 10, white - 40), 0, 200), white };
}

/**
 * Even out a phone photo's lighting: estimate the paper's brightness everywhere
 * (blurred grid of block maxima) and divide it out, so a shadowed corner turns
 * as white as the lit one. Works in place on RGBA.
 */
export function flattenLighting(data, w, h) {
  const B = Math.max(12, Math.round(Math.max(w, h) / 40));
  const gw = Math.ceil(w / B), gh = Math.ceil(h / B);
  let grid = new Float32Array(gw * gh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const v = luma(data[i], data[i + 1], data[i + 2]);
      const g = ((y / B) | 0) * gw + ((x / B) | 0);
      if (v > grid[g]) grid[g] = v;
    }
  }
  for (let pass = 0; pass < 1; pass++) {
    const next = new Float32Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = gx + dx, y = gy + dy;
          if (x >= 0 && y >= 0 && x < gw && y < gh) { s += grid[y * gw + x]; c++; }
        }
        next[gy * gw + gx] = s / c;
      }
    }
    grid = next;
  }
  for (let y = 0; y < h; y++) {
    const fy = clamp(y / B - 0.5, 0, gh - 1), y0 = fy | 0, y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = clamp(x / B - 0.5, 0, gw - 1), x0 = fx | 0, x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
      const p = lerp(lerp(grid[y0 * gw + x0], grid[y0 * gw + x1], tx), lerp(grid[y1 * gw + x0], grid[y1 * gw + x1], tx), ty);
      const k = 255 / Math.max(p, 40);
      const i = (y * w + x) * 4;
      data[i] = Math.min(255, data[i] * k);
      data[i + 1] = Math.min(255, data[i + 1] * k);
      data[i + 2] = Math.min(255, data[i + 2] * k);
    }
  }
  return data;
}

export const ART_MODES = {
  original: 'Original photo',
  clean: 'Clean scan (keep colour)',
  gray: 'Pencils (grey)',
  ink: 'Inks (pure black & white)',
  tone: 'Manga screentone',
};

/**
 * Turn a photo of a drawing into print-ready art, in place on RGBA.
 * opts: { mode, flatten, black, white, threshold (0-255, ink mode), dot (tone cell, px) }
 */
export function processArt(data, w, h, opts = {}) {
  const mode = opts.mode || 'clean';
  if (mode === 'original') return data;
  if (opts.flatten) flattenLighting(data, w, h);
  const lv = opts.black == null || opts.white == null ? autoLevels(data) : opts;
  const black = lv.black, white = Math.max(lv.white, black + 8);
  const span = white - black;
  const level = (v) => clamp(((v - black) / span) * 255, 0, 255);
  const thr = opts.threshold ?? 150;
  const cell = Math.max(3, opts.dot || 6);
  const cos = Math.cos(Math.PI / 4), sin = Math.sin(Math.PI / 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (mode === 'clean') {
        data[i] = level(data[i]); data[i + 1] = level(data[i + 1]); data[i + 2] = level(data[i + 2]);
        continue;
      }
      const v = level(luma(data[i], data[i + 1], data[i + 2]));
      let out;
      if (mode === 'gray') out = v;
      else if (mode === 'ink') out = clamp((v - thr) * 6 + 128, 0, 255); // a 40-level soft edge, no jaggies
      else {
        // Screentone: line art (dark) stays solid, paper stays white, the greys become dots.
        if (v < 50) out = 0;
        else if (v > 232) out = 255;
        else {
          const d = 1 - v / 255; // ink coverage wanted
          const u = (x * cos + y * sin) / cell, t = (-x * sin + y * cos) / cell;
          const du = u - Math.round(u), dt = t - Math.round(t);
          const dist = Math.hypot(du, dt);
          const r = Math.sqrt(d / Math.PI);
          out = clamp((dist - r) * cell * 255 / 1.2 + 128, 0, 255);
        }
      }
      data[i] = data[i + 1] = data[i + 2] = out;
    }
  }
  return data;
}

/* ---------- straightening a photographed page (homography) ---------- */

function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/* 3×3 homography (row-major, h33 = 1) mapping src[i] → dst[i] for four points. */
export function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  const h = solve(A, b);
  return h ? [...h, 1] : null;
}

export function applyH(H, x, y) {
  const d = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / d, (H[3] * x + H[4] * y + H[5]) / d];
}

/* Output size for a straightened quad: its average edge lengths, capped. */
export function rectifiedSize(quad, maxSide = 2400) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let w = (d(quad[0], quad[1]) + d(quad[3], quad[2])) / 2;
  let h = (d(quad[0], quad[3]) + d(quad[1], quad[2])) / 2;
  const k = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/**
 * Cut the quad (tl, tr, br, bl in source pixels) out of a photo and flatten it into
 * an outW × outH rectangle, bilinear sampled. Returns a new RGBA array.
 */
export function warpQuad(src, sw, sh, quad, outW, outH) {
  const H = homography([[0, 0], [outW, 0], [outW, outH], [0, outH]], quad);
  const out = new Uint8ClampedArray(outW * outH * 4);
  if (!H) return out;
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      let [sx, sy] = applyH(H, x + 0.5, y + 0.5);
      sx = clamp(sx - 0.5, 0, sw - 1); sy = clamp(sy - 0.5, 0, sh - 1);
      const x0 = sx | 0, y0 = sy | 0, x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1);
      const tx = sx - x0, ty = sy - y0;
      const o = (y * outW + x) * 4;
      for (let c = 0; c < 4; c++) {
        const a = src[(y0 * sw + x0) * 4 + c], b = src[(y0 * sw + x1) * 4 + c];
        const cc = src[(y1 * sw + x0) * 4 + c], d = src[(y1 * sw + x1) * 4 + c];
        out[o + c] = lerp(lerp(a, b, tx), lerp(cc, d, tx), ty);
      }
    }
  }
  return out;
}

/**
 * Find a sheet of paper in a photo: Otsu-threshold the brightness, keep the biggest
 * bright blob, and take its extreme points along the two diagonals as the corners.
 * Returns [tl, tr, br, bl] in pixels, or null if no sheet fills a sixth of the frame.
 */
export function detectPaper(data, w, h) {
  const hist = new Float64Array(256);
  const lum = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const v = Math.round(luma(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]));
    lum[i] = v; hist[v]++;
  }
  // Otsu: the threshold that best separates two brightness groups.
  let sum = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  let wB = 0, sB = 0, best = 0, thr = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist[v]; if (!wB) continue;
    const wF = w * h - wB; if (!wF) break;
    sB += v * hist[v];
    const mB = sB / wB, mF = (sum - sB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; thr = v; }
  }
  const seen = new Uint8Array(w * h);
  let bestPix = null;
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || lum[start] <= thr) continue;
    const pix = [];
    stack.push(start); seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      pix.push(i);
      const x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && !seen[j] && lum[j] > thr) { seen[j] = 1; stack.push(j); }
      }
    }
    if (!bestPix || pix.length > bestPix.length) bestPix = pix;
  }
  if (!bestPix || bestPix.length < (w * h) / 6) return null;
  let tl, tr, br, bl;
  let a = Infinity, b = -Infinity, c = -Infinity, d = -Infinity;
  for (const i of bestPix) {
    const x = i % w, y = (i / w) | 0;
    if (x + y < a) { a = x + y; tl = [x, y]; }
    if (x - y > b) { b = x - y; tr = [x + 1, y]; }
    if (x + y > c) { c = x + y; br = [x + 1, y + 1]; }
    if (y - x > d) { d = y - x; bl = [x, y + 1]; }
  }
  return [tl, tr, br, bl];
}

/* ---------- art placement ---------- */

/* Scale and centre an image so it covers the whole panel (no gaps). */
export function coverFit(imgW, imgH, pts) {
  const b = bbox(pts);
  const s = Math.max(b.w / imgW, b.h / imgH) * 1.02;
  return { x: b.x + b.w / 2, y: b.y + b.h / 2, scale: s, rot: 0 };
}

/* Corners of a placed image in page units. */
export function artCorners(art, imgW, imgH) {
  const a = ((art.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const hw = (imgW * art.scale) / 2, hh = (imgH * art.scale) / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [art.x + x * c - y * s, art.y + x * s + y * c]);
}

/* Does the placed art cover every corner of the panel? */
export function artCovers(art, imgW, imgH, pts) {
  const quad = artCorners(art, imgW, imgH);
  return pts.every((p) => pointInPolygon(p, quad) || quad.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.5));
}

/* ---------- project ---------- */

export function newPage(fmtId, layoutId, dir) {
  const fmt = FORMATS[fmtId] || FORMATS.us;
  const lay = layoutId || FORMAT_LAYOUTS[fmt.id][0];
  return { id: uid('pg'), layout: lay, panels: layoutPanels(lay, fmt, { mirror: dir === 'rtl' }), items: [] };
}

export function newProject(fmtId = 'us', dir) {
  const fmt = FORMATS[fmtId] || FORMATS.us;
  const d = dir || fmt.dir;
  return { app: 'classroomos-comic', v: 1, title: 'My Comic', format: fmt.id, dir: d, gutter: fmt.gutter, border: 1, paper: '#ffffff', pages: [newPage(fmt.id, null, d)], assets: {} };
}

export function newItem(kind, x, y, fmt, text) {
  const size = kind === 'sfx' ? fmt.text * 3.2 : fmt.text;
  const defaults = {
    speech: 'Type what they say.', thought: 'Hmm…', whisper: 'psst… over here', shout: 'LOOK OUT!',
    caption: 'Meanwhile…', sfx: 'BOOM!',
  };
  const it = {
    id: uid('i'), kind, x, y, w: size * 8, h: size * 4, text: text ?? defaults[kind] ?? '',
    size, font: kind === 'sfx' ? 'block' : kind === 'caption' ? 'narrow' : 'letter',
    caps: true, auto: true,
    fill: kind === 'caption' ? '#fff3b0' : kind === 'sfx' ? '#ffd23f' : '#ffffff',
    ink: '#111111', rot: kind === 'sfx' ? -8 : 0,
  };
  if (kind !== 'caption' && kind !== 'sfx') it.tail = { x: x - size * 3, y: y + size * 6 };
  return it;
}

/* Editor's checklist: what a comics editor would flag before the page goes to print. */
export function preflight(project, page, { measureFits, imageSize } = {}) {
  const fmt = FORMATS[project.format] || FORMATS.us;
  const notes = [];
  const S = safeArea(fmt);
  const pt = (u) => (fmt.print ? `${(u * 0.72).toFixed(1)} pt` : `${Math.round(u)} px`);
  const order = panelOrder(page.panels, project.dir);
  const num = new Map(order.map((p, i) => [p.id, i + 1]));
  page.panels.forEach((p) => {
    const art = p.art;
    if (!art) {
      notes.push({ level: 'todo', target: { type: 'panel', id: p.id }, msg: `Panel ${num.get(p.id)} has no art yet.` });
      return;
    }
    const size = imageSize?.(art.asset);
    if (size && !artCovers(art, size.w, size.h, p.pts)) {
      notes.push({ level: 'warn', target: { type: 'panel', id: p.id }, msg: `Panel ${num.get(p.id)}: the art doesn't fill the panel, so paper shows at the edge. Zoom the art in a little.` });
    }
  });
  for (const it of page.items) {
    const name = it.kind === 'sfx' ? `Sound effect “${short(it.text)}”` : `“${short(it.text)}”`;
    if (!String(it.text || '').trim()) {
      notes.push({ level: 'warn', target: { type: 'item', id: it.id }, msg: `An empty ${it.kind} balloon. Type in it or delete it.` });
      continue;
    }
    if (it.kind !== 'sfx' && it.size < fmt.minText) {
      notes.push({ level: 'warn', target: { type: 'item', id: it.id }, msg: `${name} is lettered at ${pt(it.size)}: too small to read ${fmt.print ? 'in print' : 'on a phone'} (aim for ${pt(fmt.text)}).` });
    }
    const b = itemBox(it);
    if (b.x < S.x || b.y < S.y || b.x + b.w > S.x + S.w || b.y + b.h > S.y + S.h) {
      notes.push({ level: 'warn', target: { type: 'item', id: it.id }, msg: `${name} crosses the safe line; the printer may trim it off.` });
    }
    const words = tokenize(it.text).flat().length;
    if (it.kind !== 'sfx' && words > 28) {
      notes.push({ level: 'tip', target: { type: 'item', id: it.id }, msg: `${name} has ${words} words. Over ~25 words, split it into two balloons.` });
    }
    if (['speech', 'whisper', 'shout'].includes(it.kind) && !it.tail) {
      notes.push({ level: 'tip', target: { type: 'item', id: it.id }, msg: `${name} has no tail. Readers need to see who is talking (or make it a caption).` });
    }
    if (measureFits && it.kind !== 'sfx' && !measureFits(it)) {
      notes.push({ level: 'warn', target: { type: 'item', id: it.id }, msg: `${name}: the words spill out of the balloon. Press “Fit to words”.` });
    }
  }
  return notes;
}

const short = (t) => {
  const s = String(t || '').replace(/\s+/g, ' ').replace(/\*/g, '').trim();
  return s.length > 22 ? `${s.slice(0, 21)}…` : s;
};

/* ---------- untrusted project files ---------- */

const num = (v, lo, hi, d) => (Number.isFinite(+v) ? clamp(+v, lo, hi) : d);
const str = (v, max, d = '') => (typeof v === 'string' ? v.slice(0, max) : d);
const color = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const ART_DATA = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i;

/** Rebuild a .comic.json field by field. Throws with a reason if it isn't one. */
export function validateProject(raw) {
  if (!raw || typeof raw !== 'object' || raw.app !== 'classroomos-comic') throw new Error('This is not a comic project file.');
  const format = FORMATS[raw.format] ? raw.format : 'us';
  const fmt = FORMATS[format];
  const lim = Math.max(fmt.w, fmt.h) * 3;
  const assets = {};
  for (const [id, a] of Object.entries(raw.assets || {})) {
    if (!/^[a-z0-9_-]{1,40}$/i.test(id) || !a || typeof a.src !== 'string' || !ART_DATA.test(a.src)) continue;
    assets[id] = { src: a.src, w: num(a.w, 1, 10000, 1), h: num(a.h, 1, 10000, 1), name: str(a.name, 80) };
  }
  const pt = (p) => [num(p?.[0], -lim, lim, 0), num(p?.[1], -lim, lim, 0)];
  const pages = (Array.isArray(raw.pages) ? raw.pages : []).slice(0, 60).map((pg) => ({
    id: str(pg?.id, 40) || uid('pg'),
    layout: str(pg?.layout, 20),
    panels: (Array.isArray(pg?.panels) ? pg.panels : []).slice(0, 40).filter((p) => Array.isArray(p?.pts) && p.pts.length === 4).map((p) => {
      const out = { id: str(p.id, 40) || uid('p'), pts: p.pts.map(pt) };
      if (p.border === false) out.border = false;
      if (['focus', 'speed'].includes(p.fx)) out.fx = p.fx;
      if (typeof p.fxColor === 'string') out.fxColor = color(p.fxColor, '#111111');
      if (typeof p.fill === 'string') out.fill = color(p.fill, '#ffffff');
      if (p.art && assets[p.art.asset]) {
        out.art = {
          asset: p.art.asset, x: num(p.art.x, -lim, lim, 0), y: num(p.art.y, -lim, lim, 0),
          scale: num(p.art.scale, 0.001, 100, 1), rot: num(p.art.rot, -360, 360, 0),
        };
      }
      return out;
    }),
    items: (Array.isArray(pg?.items) ? pg.items : []).slice(0, 120).filter((it) => ITEM_KINDS.includes(it?.kind)).map((it) => {
      const o = {
        id: str(it.id, 40) || uid('i'), kind: it.kind,
        x: num(it.x, -lim, lim, 0), y: num(it.y, -lim, lim, 0),
        w: num(it.w, 4, lim, 100), h: num(it.h, 4, lim, 60),
        text: str(it.text, 2000), size: num(it.size, 2, 400, fmt.text),
        font: FONTS[it.font] ? it.font : 'letter', caps: it.caps !== false, auto: it.auto === true,
        fill: color(it.fill, '#ffffff'), ink: color(it.ink, '#111111'), rot: num(it.rot, -180, 180, 0),
      };
      if (it.tail && typeof it.tail === 'object') o.tail = { x: num(it.tail.x, -lim, lim, o.x), y: num(it.tail.y, -lim, lim, o.y) };
      if (it.outline != null) o.outline = color(it.outline, '#111111');
      return o;
    }),
  }));
  if (!pages.length) throw new Error('The file has no pages.');
  return {
    app: 'classroomos-comic', v: 1, title: str(raw.title, 120, 'My Comic') || 'My Comic', format, dir: raw.dir === 'rtl' ? 'rtl' : 'ltr',
    gutter: num(raw.gutter, 0, 300, fmt.gutter), border: num(raw.border, 0, 4, 1), paper: color(raw.paper, '#ffffff'), pages, assets,
  };
}

/* ---------- PDF (one JPEG per page) ---------- */

/**
 * pages: [{ jpeg: Uint8Array, pxW, pxH, ptW, ptH }]. Returns the bytes of a PDF
 * with one full-page image per page: what a print shop or a school printer wants.
 */
export function buildPdf(pages, title = 'Comic') {
  const chunks = [];
  let length = 0;
  const offsets = [];
  const enc = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
  const push = (bytes) => { chunks.push(bytes); length += bytes.length; };
  const obj = (n, body, stream) => {
    offsets[n] = length;
    push(enc(`${n} 0 obj\n${body}\n`));
    if (stream) { push(enc('stream\n')); push(stream); push(enc('\nendstream\n')); }
    push(enc('endobj\n'));
  };
  const safeTitle = String(title).replace(/[^\x20-\x7e]/g, '').replace(/[()\\]/g, '');
  push(enc('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'));
  const n = pages.length;
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
  obj(3, `<< /Title (${safeTitle}) /Producer (ClassroomOS Comic Studio) >>`);
  pages.forEach((p, i) => {
    const pageN = 4 + i * 3, contentN = pageN + 1, imgN = pageN + 2;
    const w = +p.ptW.toFixed(2), h = +p.ptH.toFixed(2);
    obj(pageN, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${imgN} 0 R >> >> /Contents ${contentN} 0 R >>`);
    const content = enc(`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`);
    obj(contentN, `<< /Length ${content.length} >>`, content);
    obj(imgN, `<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`, p.jpeg);
  });
  const total = 4 + n * 3;
  const xref = length;
  let table = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) table += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(enc(table));
  push(enc(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  const out = new Uint8Array(length);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

/* Page size in PDF points (1/72 in). Screen formats print at 150 dpi. */
export function pagePoints(fmt) {
  const k = fmt.print ? 0.72 : 72 / 150;
  return { ptW: fmt.w * k, ptH: fmt.h * k };
}
