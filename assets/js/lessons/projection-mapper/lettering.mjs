/* Stage Mapper lettering: type a title, pick a typeface and a finish, and it is drawn as a
 * show-poster title card (gilded red-and-gold, gold leaf, frost, candy cane, neon, storybook)
 * with an optional ornament (pine garland with a bow, gold flourish, stars, snowflakes),
 * a background, falling snow and a slow gold shimmer.
 *
 * The lettering is drawn once into a cached layer whenever the words, fonts or size change,
 * so each frame only composites the layer, the sheen and the glints.
 * Fonts are self-hosted (assets/fonts/stage-lettering/ and assets/fonts/reader/), loaded on first use. */

const TAU = Math.PI * 2;
const FONT_DIR = new URL('../../../fonts/', import.meta.url);

/* id → face. `family` is the name registered with document.fonts (prefixed so it can't clash). */
export const FONTS = {
  victorian: { label: 'Victorian display', family: 'SM Cinzel Decorative', file: 'stage-lettering/cinzel-decorative-latin-700-normal.woff2', weight: 700 },
  christmas: { label: 'Candy-cane hand (Mountains of Christmas)', family: 'SM Mountains of Christmas', file: 'stage-lettering/mountains-of-christmas-latin-700-normal.woff2', weight: 700 },
  swash: { label: 'Swash storybook (Berkshire Swash)', family: 'SM Berkshire Swash', file: 'stage-lettering/berkshire-swash-latin-400-normal.woff2', weight: 400 },
  script: { label: 'Copperplate script (Great Vibes)', family: 'SM Great Vibes', file: 'stage-lettering/great-vibes-latin-400-normal.woff2', weight: 400 },
  blackletter: { label: 'Old English blackletter', family: 'SM UnifrakturMaguntia', file: 'stage-lettering/unifrakturmaguntia-latin-400-normal.woff2', weight: 400 },
  roman: { label: 'Roman capitals (Cinzel)', family: 'SM Cinzel', file: 'reader/cinzel/Cinzel-Bold.woff2', weight: 700 },
  uncial: { label: 'Celtic uncial', family: 'SM Uncial Antiqua', file: 'reader/uncial-antiqua/UncialAntiqua-Regular.woff2', weight: 400 },
  fell: { label: 'Old book (IM Fell English)', family: 'SM IM Fell English', file: 'reader/im-fell-english/IMFellEnglish-Regular.woff2', weight: 400 },
  fellItalic: { label: 'Old book italic', family: 'SM IM Fell English', file: 'reader/im-fell-english/IMFellEnglish-Italic.woff2', weight: 400, style: 'italic' },
  georgia: { label: 'Georgia (built in)', family: 'Georgia', weight: 700 },
};

export const STYLES = {
  gilded: 'Gilded (red with gold edge)',
  goldleaf: 'Gold leaf',
  frost: 'Frost and ice',
  candy: 'Candy cane stripes',
  neon: 'Neon glow',
  storybook: 'Storybook (flat with outline)',
};

export const BACKGROUNDS = {
  black: 'Black (use Screen blend to lay over another look)',
  midnight: 'Midnight blue with stars',
  velvet: 'Red velvet',
  evergreen: 'Evergreen',
  plum: 'Sugar plum',
  parchment: 'Parchment',
};

export const ORNAMENTS = {
  garland: 'Pine garland with a bow',
  holly: 'Holly sprigs',
  flourish: 'Gold flourish',
  star: 'Shining star above',
  snowflakes: 'Snowflakes either side',
  none: 'None',
};

export const CREDITS = {
  off: 'Off',
  stack: 'On: logo above the words',
  row: 'On: logo beside the words',
  words: 'On: words only (no logo)',
};

/* ── School credit ("… Proudly Presents") ─────────────────────────
 * One per show, shared by every title card: a logo (a canvas or image, background already
 * taken off) and the words. Each card chooses whether to show it with its `credit` setting. */
export const DEFAULT_LOGO = new URL('../../../images/lessons/projection-mapping/champion-prep-seal.png', import.meta.url).href;
export const DEFAULT_CREDIT_LINE = 'Champion Preparatory Academy|Proudly Presents…';
const credit = { logo: null, line: DEFAULT_CREDIT_LINE };
let creditEpoch = 0;
export function setShowCredit({ logo, line } = {}) {
  if (logo !== undefined) credit.logo = logo;
  if (line !== undefined) credit.line = String(line || '');
  creditEpoch++;
}
export const showCredit = () => ({ ...credit });

const opts = (o) => Object.entries(o).map(([v, l]) => [v, typeof l === 'string' ? l : l.label]);

/* ── Fonts ──────────────────────────────────────────────────────── */
const fontState = new Map(); // id → 'loading' | 'ready' | 'failed'
let fontEpoch = 0;           // bumps when any font finishes, so cached layers redraw

export function ensureFont(id) {
  const f = FONTS[id];
  if (!f?.file) return true;
  const s = fontState.get(id);
  if (s) return s !== 'loading';
  if (typeof FontFace !== 'function' || typeof document === 'undefined' || !document.fonts) { fontState.set(id, 'failed'); return true; }
  fontState.set(id, 'loading');
  const face = new FontFace(f.family, `url("${new URL(f.file, FONT_DIR).href}")`, { weight: String(f.weight), style: f.style || 'normal' });
  face.load().then((loaded) => { document.fonts.add(loaded); fontState.set(id, 'ready'); fontEpoch++; })
    .catch(() => { fontState.set(id, 'failed'); fontEpoch++; });
  return false;
}

function fontCss(id, px) {
  const f = FONTS[id] || FONTS.victorian;
  return `${f.style || 'normal'} ${f.weight} ${Math.max(1, px).toFixed(1)}px "${f.family}", Georgia, 'Times New Roman', serif`;
}

/* ── Layout ─────────────────────────────────────────────────────── */
/* Split "Before|Christmas" into lines; a line may be empty. */
export function titleLines(s) {
  return String(s || '').split('|').map((x) => x.trim()).filter(Boolean).slice(0, 4);
}

/* Measure a line as runs: with `initial`, the first letter of each word longer than one letter
 * is drawn larger, like the swash capitals on a show poster. */
function runsFor(ctx, text, font, px, initial, spacing) {
  const runs = [];
  const words = text.split(/(\s+)/);
  for (const w of words) {
    if (!w) continue;
    if (initial && /\S{2,}/.test(w)) {
      runs.push({ s: w[0], px: px * 1.32 }, { s: w.slice(1), px });
    } else runs.push({ s: w, px });
  }
  let width = 0;
  for (const r of runs) {
    ctx.font = fontCss(font, r.px);
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(spacing * r.px).toFixed(2)}px`;
    r.w = ctx.measureText(r.s).width;
    width += r.w;
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  return { runs, width, px: Math.max(...runs.map((r) => r.px), px) };
}

function layout(ctx, p, S, w) {
  const items = [];
  const ornament = ORNAMENTS[p.ornament] ? p.ornament : 'none';
  const sp = (p.spacing ?? 0.04);
  creditItems(ctx, p, S, w).forEach((i) => items.push(i));
  if (ornament === 'star') items.push({ kind: 'star', h: S * 0.75 });
  if (p.top) items.push({ kind: 'text', font: p.font, ...runsFor(ctx, p.top, p.font, S * 0.55, false, sp), h: S * 0.62, size: S * 0.55 });
  for (const line of titleLines(p.title)) {
    const m = runsFor(ctx, line, p.font, S, !!p.initial, sp);
    items.push({ kind: 'text', font: p.font, ...m, h: S * (p.initial ? 1.12 : 0.98), size: S });
  }
  if (ornament === 'flourish' && p.sub) items.push({ kind: 'flourish', h: S * 0.34 });
  if (p.sub) items.push({ kind: 'text', font: p.subFont, ...runsFor(ctx, p.sub, p.subFont, S * 0.5, false, 0), h: S * 0.68, size: S * 0.5, sub: true });
  if (ornament === 'flourish' && !p.sub) items.push({ kind: 'flourish', h: S * 0.34 });
  if (ornament === 'garland') items.push({ kind: 'garland', h: S * 0.9, w: Math.min(w * 0.66, S * 3.8) });
  if (ornament === 'holly') items.push({ kind: 'holly', h: S * 0.5 });
  const width = Math.max(1, ...items.map((i) => i.width || i.w || 0));
  const height = items.reduce((a, i) => a + i.h, 0);
  return { items, width, height, ornament };
}

/* The credit block: the school's words (all but the last line in Roman capitals, the last in
 * script, like "Champion Preparatory Academy / Proudly Presents…") with the logo above or beside. */
function creditItems(ctx, p, S, w) {
  const mode = CREDITS[p.credit] ? p.credit : 'off';
  if (mode === 'off') return [];
  const lines = titleLines(credit.line);
  const logo = mode !== 'words' && credit.logo && (credit.logo.width || credit.logo.naturalWidth) ? credit.logo : null;
  if (!lines.length && !logo) return [];
  const texts = lines.map((line, i) => {
    const last = i === lines.length - 1 && lines.length > 1;
    const font = last ? 'script' : 'roman', size = S * (last ? 0.46 : 0.3);
    const spacing = last ? 0 : 0.08;
    return { kind: 'text', font, ...runsFor(ctx, last ? line : line.toUpperCase(), font, size, false, spacing), spacing, h: S * (last ? 0.6 : 0.42), size, sub: true, credit: true };
  });
  const aspect = logo ? (logo.width || logo.naturalWidth) / (logo.height || logo.naturalHeight) : 1;
  const k = p.logoSize ?? 1;
  const gap = { kind: 'gap', h: S * 0.22 };
  if (!logo || k <= 0) return [...texts, gap];
  if (mode === 'row' && texts.length) {
    const textH = texts.reduce((a, t) => a + t.h, 0), lh = Math.max(S * 0.5, textH * 1.15 * k);
    const textW = Math.max(...texts.map((t) => t.width)), lw = lh * aspect, pad = S * 0.3;
    return [{ kind: 'credit-row', logo, lw, lh, texts, textH, width: lw + pad + textW, pad, h: Math.max(lh, textH) + S * 0.05 }, gap];
  }
  const lh = S * 1.4 * k;
  return [{ kind: 'logo', logo, w: lh * aspect, width: lh * aspect, lh, h: lh + S * 0.12 }, ...texts, gap];
}

/* ── Paint ──────────────────────────────────────────────────────── */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function hexRgb(hex) {
  const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex, k, toward = 255) {
  const [r, g, b] = hexRgb(hex);
  const f = (c) => Math.round(c + (toward - c) * k);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const rgba = (hex, a) => { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };

let stripeCache = null;
function candyPattern(ctx, fill, px) {
  const n = Math.max(8, Math.round(px * 0.22));
  if (!stripeCache || stripeCache.n !== n || stripeCache.fill !== fill) {
    const c = makeCanvas(n * 2, n * 2), x = c.getContext('2d');
    x.fillStyle = '#fffaf2'; x.fillRect(0, 0, n * 2, n * 2);
    x.fillStyle = fill;
    for (let k = -2; k <= 2; k++) {
      x.beginPath(); x.moveTo(k * n * 2, n * 2); x.lineTo(k * n * 2 + n, n * 2); x.lineTo(k * n * 2 + n * 3, 0); x.lineTo(k * n * 2 + n * 2, 0); x.closePath(); x.fill();
    }
    stripeCache = { n, fill, pat: null, c };
  }
  return ctx.createPattern(stripeCache.c, 'repeat');
}

function drawTextItem(ctx, item, cx, baseline, p, S) {
  const style = STYLES[p.style] ? p.style : 'gilded';
  const fill = p.fill || '#c8102e', trim = p.trim || '#f2c14e';
  const sub = item.sub;
  let x = cx - item.width / 2;
  const sp = item.spacing ?? (sub ? 0 : (p.spacing ?? 0.04));
  for (const r of item.runs) {
    ctx.font = fontCss(item.font, r.px);
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(sp * r.px).toFixed(2)}px`;
    paintRun(ctx, r.s, x, baseline, r.px, style, sub ? (p.subColor || trim) : fill, trim, sub);
    x += r.w;
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function paintRun(ctx, s, x, y, px, style, fill, trim, sub) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const top = y - px * 0.78, bot = y + px * 0.12;
  const vgrad = (stops) => { const g = ctx.createLinearGradient(0, top, 0, bot); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const gold = (base) => vgrad([[0, mix(base, 0.75)], [0.35, base], [0.62, mix(base, 0.45, 0)], [0.85, mix(base, 0.5)], [1, mix(base, 0.3, 0)]]);
  const shadow = (blur, color, dy = 0) => { ctx.shadowBlur = blur; ctx.shadowColor = color; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = dy; };
  const clear = () => shadow(0, 'transparent');
  const sw = (k) => Math.max(1, px * k);

  if (sub && style !== 'neon') {
    // Subtitles stay readable: solid trim colour, dark keyline, soft shadow.
    shadow(px * 0.25, 'rgba(0,0,0,0.75)', px * 0.04);
    ctx.lineWidth = sw(0.08); ctx.strokeStyle = 'rgba(30,12,4,0.85)'; ctx.strokeText(s, x, y);
    clear(); ctx.fillStyle = style === 'gilded' || style === 'goldleaf' ? gold(fill) : fill; ctx.fillText(s, x, y);
    return;
  }
  switch (style) {
    case 'goldleaf':
      shadow(px * 0.35, rgba(trim, 0.55)); ctx.fillStyle = gold(trim); ctx.fillText(s, x, y);
      clear(); ctx.lineWidth = sw(0.025); ctx.strokeStyle = mix(trim, 0.6, 0); ctx.strokeText(s, x, y);
      shadow(px * 0.05, 'rgba(0,0,0,0.5)', px * 0.03); ctx.fillStyle = gold(trim); ctx.fillText(s, x, y);
      break;
    case 'frost': {
      shadow(px * 0.4, 'rgba(150,210,255,0.85)');
      ctx.lineWidth = sw(0.07); ctx.strokeStyle = 'rgba(200,235,255,0.9)'; ctx.strokeText(s, x, y);
      clear();
      ctx.fillStyle = vgrad([[0, '#ffffff'], [0.5, mix(fill, 0.85)], [1, mix(fill, 0.55)]]);
      ctx.fillText(s, x, y);
      ctx.lineWidth = sw(0.015); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.strokeText(s, x, y);
      break;
    }
    case 'candy':
      shadow(px * 0.12, 'rgba(0,0,0,0.6)', px * 0.04);
      ctx.lineWidth = sw(0.13); ctx.strokeStyle = mix(fill, 0.35, 0); ctx.strokeText(s, x, y);
      clear(); ctx.lineWidth = sw(0.07); ctx.strokeStyle = '#fffaf2'; ctx.strokeText(s, x, y);
      ctx.fillStyle = candyPattern(ctx, fill, px); ctx.fillText(s, x, y);
      break;
    case 'neon':
      shadow(px * 0.5, fill); ctx.lineWidth = sw(0.06); ctx.strokeStyle = fill; ctx.strokeText(s, x, y);
      shadow(px * 0.18, fill); ctx.strokeText(s, x, y);
      clear(); ctx.lineWidth = sw(0.018); ctx.strokeStyle = mix(fill, 0.8); ctx.strokeText(s, x, y);
      break;
    case 'storybook':
      shadow(px * 0.06, 'rgba(0,0,0,0.55)', px * 0.05);
      ctx.lineWidth = sw(0.08); ctx.strokeStyle = trim; ctx.strokeText(s, x, y);
      clear(); ctx.fillStyle = fill; ctx.fillText(s, x, y);
      break;
    default: { // gilded: the red-and-gold show-poster finish
      shadow(px * 0.45, rgba(trim, 0.55));                       // warm halo
      ctx.lineWidth = sw(0.13); ctx.strokeStyle = mix(trim, 0.55, 0); ctx.strokeText(s, x, y);
      shadow(px * 0.04, 'rgba(0,0,0,0.6)', px * 0.03);
      ctx.lineWidth = sw(0.085); ctx.strokeStyle = gold(trim); ctx.strokeText(s, x, y);
      clear();
      ctx.fillStyle = vgrad([[0, mix(fill, 0.28)], [0.45, fill], [1, mix(fill, 0.4, 0)]]);
      ctx.fillText(s, x, y);
      ctx.lineWidth = sw(0.012); ctx.strokeStyle = rgba('#fff3c4', 0.7); ctx.strokeText(s, x, y);
    }
  }
  clear();
}

/* ── Ornaments ─────────────────────────────────────────────────── */
function goldStroke(ctx, y0, y1, trim) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, mix(trim, 0.7)); g.addColorStop(0.5, trim); g.addColorStop(1, mix(trim, 0.45, 0));
  return g;
}

export function drawGarland(ctx, cx, cy, width, S, seed = 7) {
  const R = rng(seed), half = width / 2;
  const spine = (side, u) => [cx + side * u * half, cy + Math.sin(u * Math.PI) * S * 0.08 - u * u * S * 0.02];
  // Pine boughs: layered needles along a drooping spine, darkest first.
  for (const shade of ['#08261a', '#0f3a1f', '#1b5a2e', '#2f7d3e', '#4a8f4c']) {
    ctx.strokeStyle = shade; ctx.lineWidth = Math.max(1, S * 0.016); ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 300; i++) {
        const u = 0.05 + R() * 0.95, [x, y] = spine(side, u);
        const spread = S * (0.3 + 0.16 * (1 - u)), a = side > 0 ? R() * TAU : R() * TAU, len = S * (0.1 + R() * 0.12);
        const ox = (R() - 0.5) * spread * 0.9, oy = (R() - 0.5) * spread * 0.55;
        ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len * 0.6);
      }
    }
    ctx.stroke();
  }
  // Holly leaves, pine cones and berries along the bough.
  for (const side of [-1, 1]) {
    for (const u of [0.22, 0.48, 0.74]) {
      const [x, y] = spine(side, u);
      hollyLeaf(ctx, x, y - S * 0.05, S * 0.28, side * (0.5 + R() * 0.6));
      hollyLeaf(ctx, x + side * S * 0.06, y + S * 0.07, S * 0.24, side * (2.3 + R() * 0.5));
    }
    for (const u of [0.35, 0.62]) { const [x, y] = spine(side, u); pineCone(ctx, x, y + S * 0.05, S * 0.08, side * 0.5); }
    for (const u of [0.3, 0.55, 0.82]) { const [x, y] = spine(side, u); berries(ctx, x, y, S * 0.045, R); }
  }
  bow(ctx, cx, cy - S * 0.03, S * 0.62);
}

function hollyLeaf(ctx, x, y, len, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(0, 0);
  const n = 4, wd = len * 0.32;
  for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(len * (i - 0.5) / n, -wd * 0.45, len * i / n, i === n ? 0 : -wd);
  for (let i = n - 1; i >= 0; i--) ctx.quadraticCurveTo(len * (i + 0.5) / n, wd * 0.45, len * i / n, i === 0 ? 0 : wd);
  const g = ctx.createLinearGradient(0, -wd, 0, wd); g.addColorStop(0, '#2f8a43'); g.addColorStop(1, '#0d3a1c');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(180,230,170,0.55)'; ctx.lineWidth = Math.max(1, len * 0.03);
  ctx.beginPath(); ctx.moveTo(len * 0.05, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
  ctx.restore();
}

function berries(ctx, x, y, r, R) {
  for (let i = 0; i < 3; i++) {
    const bx = x + (R() - 0.5) * r * 2.6, by = y + (R() - 0.5) * r * 2;
    const g = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r);
    g.addColorStop(0, '#ff8a80'); g.addColorStop(0.4, '#d3122a'); g.addColorStop(1, '#6b0612');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
  }
}

function pineCone(ctx, x, y, r, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.65, r, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a0683a'; ctx.lineWidth = Math.max(1, r * 0.12);
  for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.arc(0, j * r * 0.35, r * 0.5, 0.2, Math.PI - 0.2); ctx.stroke(); }
  ctx.restore();
}

function bow(ctx, x, y, s) {
  const red = (y0, y1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ff3b4a'); g.addColorStop(0.5, '#c4081e'); g.addColorStop(1, '#6e0410'); return g; };
  ctx.save(); ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = s * 0.08; ctx.shadowOffsetY = s * 0.03;
  // Tails.
  ctx.fillStyle = red(0, s);
  for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, s * 0.05);
    ctx.bezierCurveTo(k * s * 0.15, s * 0.35, k * s * 0.05, s * 0.6, k * s * 0.28, s * 0.95);
    ctx.lineTo(k * s * 0.17, s * 0.82); ctx.lineTo(k * s * 0.1, s * 0.98);
    ctx.bezierCurveTo(k * -s * 0.05, s * 0.6, k * s * 0.02, s * 0.3, 0, s * 0.05); ctx.fill();
  }
  // Loops.
  ctx.fillStyle = red(-s * 0.35, s * 0.3);
  for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(k * s * 0.25, -s * 0.45, k * s * 0.62, -s * 0.25, k * s * 0.5, s * 0.02);
    ctx.bezierCurveTo(k * s * 0.42, s * 0.22, k * s * 0.15, s * 0.14, 0, 0); ctx.fill();
  }
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,190,190,0.45)'; ctx.lineWidth = Math.max(1, s * 0.025);
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * s * 0.08, -s * 0.06); ctx.quadraticCurveTo(k * s * 0.3, -s * 0.3, k * s * 0.45, -s * 0.08); ctx.stroke(); }
  ctx.fillStyle = red(-s * 0.1, s * 0.12);
  ctx.beginPath(); ctx.ellipse(0, s * 0.02, s * 0.09, s * 0.11, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function flourish(ctx, cx, cy, width, S, trim) {
  ctx.save();
  ctx.strokeStyle = goldStroke(ctx, cy - S * 0.1, cy + S * 0.1, trim);
  ctx.lineWidth = Math.max(1.5, S * 0.03); ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = S * 0.04;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + k * S * 0.14, cy);
    ctx.bezierCurveTo(cx + k * width * 0.18, cy - S * 0.1, cx + k * width * 0.3, cy + S * 0.1, cx + k * width * 0.42, cy);
    ctx.bezierCurveTo(cx + k * width * 0.47, cy - S * 0.06, cx + k * width * 0.44, cy - S * 0.13, cx + k * width * 0.4, cy - S * 0.08);
    ctx.stroke();
  }
  ctx.fillStyle = goldStroke(ctx, cy - S * 0.1, cy + S * 0.1, trim);
  ctx.beginPath(); ctx.moveTo(cx, cy - S * 0.09); ctx.lineTo(cx + S * 0.09, cy); ctx.lineTo(cx, cy + S * 0.09); ctx.lineTo(cx - S * 0.09, cy); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function shiningStar(ctx, x, y, r, t = 0, color = '#fff6d8') {
  const pulse = 0.9 + 0.1 * Math.sin(t * 1.3);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4 * pulse);
  halo.addColorStop(0, 'rgba(255,250,225,0.9)'); halo.addColorStop(0.15, 'rgba(255,236,170,0.45)'); halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 4 * pulse, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.2) * 0.04);
  ctx.fillStyle = color;
  for (const [len, wd, rot] of [[r * 3.2 * pulse, r * 0.16, 0], [r * 1.6, r * 0.11, Math.PI / 4]]) {
    ctx.save(); ctx.rotate(rot);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, -wd); ctx.lineTo(len, 0); ctx.lineTo(0, wd); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, TAU); ctx.fill();
  ctx.restore();
}

export function snowflakeIcon(ctx, x, y, r, color = 'rgba(235,245,255,0.95)', rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    ctx.moveTo(0, 0); ctx.lineTo(c * r, s * r);
    for (const k of [0.45, 0.72]) {
      const bx = c * r * k, by = s * r * k, l = r * (0.32 - k * 0.15);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.8) * l, by + Math.sin(a + 0.8) * l);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.8) * l, by + Math.sin(a - 0.8) * l);
    }
  }
  ctx.stroke(); ctx.restore();
}

/* ── Backgrounds and snow (shared with holiday.mjs) ─────────────── */
export function paintBackdrop(ctx, w, h, kind, t, st) {
  const radial = (inner, outer) => {
    const g = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.05, w / 2, h * 0.5, w * 0.7);
    g.addColorStop(0, inner); g.addColorStop(1, outer); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  };
  switch (kind) {
    case 'midnight': {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#030616'); g.addColorStop(0.65, '#0c1a42'); g.addColorStop(1, '#1c2d5c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      starField(ctx, w, h, t, st, 220, 0.9);
      break;
    }
    case 'velvet': radial('#7a0f1c', '#1c0206'); break;
    case 'evergreen': radial('#14512c', '#020d06'); break;
    case 'plum': radial('#6a2f7e', '#150621'); break;
    case 'parchment': {
      radial('#f3e6c4', '#b58f58');
      break;
    }
    default: ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  }
}

export function starField(ctx, w, h, t, st, n = 220, maxY = 0.85) {
  st.starf ||= Array.from({ length: n }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, 0.6 + ((i * 31) % 10) / 6, i]);
  for (const [x, y, r, i] of st.starf) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + (i % 7) * 0.12) + i));
    ctx.fillStyle = `rgba(255,252,235,${a * (1 - y * 0.5)})`;
    ctx.fillRect(x * w, y * h * maxY, r * w / 1024, r * w / 1024);
  }
}

/* Three depths of snow: far flakes are small and slow, near ones big, soft and quicker.
 * `amount` 0–1 scales how many fall; `wind` pushes them sideways (−1 … 1). */
export function snowfall(ctx, w, h, t, st, amount = 0.6, wind = 0.15, swirl = 0) {
  if (amount <= 0) return;
  const k = w / 1024;
  st.snow ||= Array.from({ length: 420 }, (_, i) => {
    const depth = i % 3; // 0 far, 1 mid, 2 near
    return { x: ((i * 7919) % 997) / 997, y: ((i * 104729) % 991) / 991, d: depth, r: [1.1, 2.0, 3.4][depth] * (0.75 + ((i * 17) % 10) / 20), ph: (i * 1.618) % TAU, crystal: depth === 2 && i % 7 === 0 };
  });
  const count = Math.round(st.snow.length * Math.min(1, amount));
  for (let i = 0; i < count; i++) {
    const f = st.snow[i];
    const speed = [0.035, 0.055, 0.085][f.d];
    const y = ((f.y + t * speed) % 1) * (h + 40) - 20;
    let x = f.x * w + Math.sin(t * (0.5 + f.d * 0.2) + f.ph) * 18 * k * (1 + f.d) + t * wind * 30 * k * (1 + f.d);
    if (swirl) { const a = t * 0.6 + f.ph; x += Math.cos(a) * swirl * 40 * k * (1 + f.d); }
    x = ((x % w) + w) % w;
    const r = f.r * k;
    if (f.crystal) { snowflakeIcon(ctx, x, y, r * 2.2, 'rgba(240,248,255,0.9)', t * 0.4 + f.ph); continue; }
    ctx.fillStyle = `rgba(255,255,255,${[0.5, 0.75, 0.92][f.d]})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

/* ── The look ───────────────────────────────────────────────────── */
function buildLayer(w, h, p) {
  const layer = makeCanvas(w, h), ctx = layer.getContext('2d');
  const S0 = h * (p.size ?? 0.22);
  let L = layout(ctx, p, S0, w);
  const k = Math.min(1, (w * 0.9) / L.width, (h * 0.9) / L.height);
  const S = S0 * k;
  if (k < 1) L = layout(ctx, p, S, w);
  let y = (h - L.height) / 2 + (p.offsetY || 0) * h;
  const cx = w / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const titleWidth = Math.max(S * 2, ...L.items.filter((i) => i.kind === 'text' && !i.credit).map((i) => i.width));
  const logos = [];
  let starAt = null;
  for (const it of L.items) {
    if (it.kind === 'star') starAt = y + it.h * 0.55;
    if (it.kind === 'text') drawTextItem(ctx, it, cx, y + it.h * 0.8, p, S);
    else if (it.kind === 'logo') logos.push([it.logo, cx - it.w / 2, y, it.w, it.lh]);
    else if (it.kind === 'credit-row') {
      const left = cx - it.width / 2, top = y + (it.h - it.lh) / 2;
      logos.push([it.logo, left, top, it.lw, it.lh]);
      let ty = y + (it.h - it.textH) / 2;
      const tx = left + it.lw + it.pad + (it.width - it.lw - it.pad) / 2;
      for (const t of it.texts) { drawTextItem(ctx, t, tx, ty + t.h * 0.8, p, S); ty += t.h; }
    }
    else if (it.kind === 'garland') drawGarland(ctx, cx, y + it.h * 0.32, it.w, S);
    else if (it.kind === 'flourish') flourish(ctx, cx, y + it.h * 0.5, Math.min(w * 0.8, titleWidth * 0.9), S, p.trim || '#f2c14e');
    else if (it.kind === 'holly') {
      for (const k2 of [-1, 1]) {
        const x = cx + k2 * S * 0.35, yy = y + it.h * 0.4;
        hollyLeaf(ctx, x, yy, S * 0.38, k2 > 0 ? -0.25 : Math.PI + 0.25);
        hollyLeaf(ctx, x - k2 * S * 0.05, yy + S * 0.04, S * 0.32, k2 > 0 ? 0.6 : Math.PI - 0.6);
      }
      berries(ctx, cx, y + it.h * 0.42, S * 0.06, rng(3));
    }
    y += it.h;
  }
  if (L.ornament === 'snowflakes') {
    const tw = Math.min(w * 0.9, titleWidth);
    for (const k2 of [-1, 1]) {
      snowflakeIcon(ctx, cx + k2 * (tw / 2 + S * 0.45), h / 2, S * 0.38, 'rgba(225,240,255,0.95)');
      snowflakeIcon(ctx, cx + k2 * (tw / 2 + S * 0.25), h / 2 - S * 0.6, S * 0.16, 'rgba(225,240,255,0.8)', 0.3);
    }
  }
  // Glint sites: points on the lettering where little stars may twinkle.
  const glints = [];
  try {
    const step = 6, img = ctx.getImageData(0, 0, w, h).data, R = rng(11);
    for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) if (img[(yy * w + xx) * 4 + 3] > 200 && R() < 0.06) glints.push([xx, yy, R() * TAU]);
  } catch { /* tainted or unsupported: no glints */ }
  // Logos go on after the glints are picked, so no stars twinkle on the school seal.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = S * 0.12; ctx.shadowOffsetY = S * 0.03;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  for (const [img, x, yy, lw, lh] of logos) { try { ctx.drawImage(img, x, yy, lw, lh); } catch { /* not decoded yet */ } }
  ctx.restore();
  return { layer, S, glints: glints.slice(0, 120), starAt };
}

/* Shared draw for every lettering source. */
export function drawLettering(ctx, w, h, t, p, st) {
  const withCredit = CREDITS[p.credit] && p.credit !== 'off';
  const ready = ensureFont(p.font) & ensureFont(p.subFont) & (withCredit ? ensureFont('roman') & ensureFont('script') : 1);
  const key = JSON.stringify([w, h, p.top, p.title, p.sub, p.font, p.subFont, p.style, p.fill, p.trim, p.ornament, p.size, p.initial, p.spacing, fontEpoch, !!ready,
    withCredit ? [p.credit, p.logoSize, creditEpoch] : 0]);
  if (st.key !== key) { st.key = key; st.L = buildLayer(w, h, p); st.sheen = null; }
  const L = st.L;
  paintBackdrop(ctx, w, h, p.bg, t, st);
  if (p.snow > 0) snowfall(ctx, w, h, t, st, p.snow * 0.7, 0.1);
  if (L.starAt != null) shiningStar(ctx, w / 2, L.starAt, L.S * 0.12, t);
  ctx.drawImage(L.layer, 0, 0);

  const shimmer = p.shimmer ?? 0.6;
  if (shimmer > 0) {
    // A slow band of light crosses the lettering every 7 s.
    st.sheen ||= makeCanvas(w, h);
    const sc = st.sheen.getContext('2d');
    const u = (t % 7) / 7, x = -0.3 * w + u * 1.6 * w;
    sc.globalCompositeOperation = 'copy'; sc.drawImage(L.layer, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    const g = sc.createLinearGradient(x - w * 0.12, 0, x + w * 0.12, h * 0.3);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,250,220,${0.55 * shimmer})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    sc.fillStyle = g; sc.fillRect(0, 0, w, h);
    sc.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(st.sheen, 0, 0); ctx.restore();
    for (const [gx, gy, ph] of L.glints) {
      const a = Math.max(0, Math.sin(t * 0.9 + ph * 3)) ** 12 * shimmer;
      if (a < 0.05) continue;
      ctx.globalAlpha = a; shiningStar(ctx, gx, gy, L.S * 0.025, t, '#fffbe8'); ctx.globalAlpha = 1;
    }
  }
  if (p.snow > 0) snowfall(ctx, w, h, t + 100, st.front ||= {}, p.snow * 0.25, 0.1);
}

/* Build a lettering source kind with its own defaults. */
export function letteringKind(label, defaults = {}, group = 'Lettering') {
  const d = {
    top: '', title: 'Title|Here', sub: '', font: 'victorian', subFont: 'script', style: 'gilded',
    fill: '#c8102e', trim: '#f2c14e', bg: 'black', ornament: 'garland', size: 0.22, initial: 1, shimmer: 0.6, snow: 0, credit: 'off', logoSize: 1, ...defaults,
  };
  return {
    label, group, icon: 'Aa',
    params: [
      { key: 'credit', label: 'School credit above the title (logo and words are set once for the show)', type: 'select', options: opts(CREDITS), def: d.credit },
      { key: 'logoSize', label: 'Logo size', type: 'range', min: 0.3, max: 2.5, step: 0.05, def: d.logoSize },
      { key: 'top', label: 'Small top line', type: 'text', def: d.top },
      { key: 'title', label: 'Title (| starts a new line)', type: 'text', def: d.title },
      { key: 'sub', label: 'Subtitle', type: 'text', def: d.sub },
      { key: 'font', label: 'Title typeface', type: 'select', options: opts(FONTS), def: d.font },
      { key: 'subFont', label: 'Subtitle typeface', type: 'select', options: opts(FONTS), def: d.subFont },
      { key: 'style', label: 'Finish', type: 'select', options: opts(STYLES), def: d.style },
      { key: 'fill', label: 'Letter color', type: 'color', def: d.fill },
      { key: 'trim', label: 'Edge / accent color', type: 'color', def: d.trim },
      { key: 'ornament', label: 'Ornament', type: 'select', options: opts(ORNAMENTS), def: d.ornament },
      { key: 'bg', label: 'Background', type: 'select', options: opts(BACKGROUNDS), def: d.bg },
      { key: 'size', label: 'Size', type: 'range', min: 0.08, max: 0.4, step: 0.01, def: d.size },
      { key: 'initial', label: 'Big first letters (0 off, 1 on)', type: 'range', min: 0, max: 1, step: 1, def: d.initial },
      { key: 'shimmer', label: 'Gold shimmer', type: 'range', min: 0, max: 1, step: 0.05, def: d.shimmer },
      { key: 'snow', label: 'Falling snow', type: 'range', min: 0, max: 1, step: 0.05, def: d.snow },
    ],
    draw: drawLettering,
  };
}
