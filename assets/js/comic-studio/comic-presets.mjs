/*
 * comic-presets.mjs — curated classic comic & manga style presets (1940s–present).
 * Every panel is authored as print-authentic procedural SVG matching the exact
 * aspect ratio of its target panel quad so coverFit() never crops focal art.
 * Zero external image dependencies: everything renders offline and exports cleanly.
 */
import * as C from './comic-core.mjs';

export const PRESET_META = [
  {
    id: 'golden-1940s',
    era: '1940s',
    label: 'Golden Age Pulp',
    title: 'The Clockwork Courier',
    format: 'us',
    dir: 'ltr',
    swatches: ['#f3e7c8', '#c8372d', '#e6b43c', '#2f6d78', '#141210'],
    note: '1940s Golden Age style: warm aged newsprint, Ben-Day halftone skies, Art Deco spires, bold ink shadows, and four-color printing.',
  },
  {
    id: 'noir-1950s',
    era: '1950s',
    label: 'Crime & Noir Ink',
    title: 'Rain on Fifth',
    format: 'us',
    dir: 'ltr',
    swatches: ['#ede8db', '#101216', '#5c84a3', '#e8a848', '#2a333d'],
    note: '1950s Noir style: chiaroscuro black ink blocks, Venetian-blind shadows, slanted rain, and a cool-blue / streetlamp-amber duotone.',
  },
  {
    id: 'strip-1950s',
    era: '1950s',
    label: 'Sunday Strip',
    title: 'Studio Cat',
    format: 'strip',
    dir: 'ltr',
    swatches: ['#f6ebd0', '#d96b43', '#6d9e89', '#e5b24a', '#241e1a'],
    note: '1950s–60s newspaper strip: 4-beat visual gag rhythm, warm flat gouache washes, expressive brush ink, and soft newsprint stock.',
  },
  {
    id: 'silver-1960s',
    era: '1960s',
    label: 'Silver Age Pop',
    title: 'Nova & the Comet Gate',
    format: 'us',
    dir: 'ltr',
    swatches: ['#fbf4e2', '#1d4ed8', '#e11d74', '#ffd426', '#08c5e3'],
    note: '1960s Silver Age cosmic style: explosive primary colors, Ben-Day dot fields, starburst bursts, and Kirby Krackle energy spheres.',
  },
  {
    id: 'manga-1970s',
    era: '1970s–80s',
    label: 'Classic Manga',
    title: 'Moonlit Rooftop',
    format: 'manga',
    dir: 'rtl',
    swatches: ['#f5efe2', '#111111', '#6b6b6b', '#d4d0c5', '#ffffff'],
    note: '1970s–80s tankōbon manga: right-to-left reading order, slanted gutters, crisp G-pen ink, 45° screentone shading, and delicate starlight.',
  },
  {
    id: 'shonen-1990s',
    era: '1990s–2000s',
    label: 'Shōnen Action',
    title: 'Storm Blade',
    format: 'manga',
    dir: 'rtl',
    swatches: ['#fcfcfc', '#0e0e10', '#e11d48', '#8a8a92', '#ffffff'],
    note: '1990s–2000s shōnen lead page: right-to-left impact framing, blazing focus lines, sharp brush ink, and a fiery crimson spot color.',
  },
  {
    id: 'webtoon-modern',
    era: 'Modern',
    label: 'Digital Webtoon',
    title: 'Neon Lanterns',
    format: 'webtoon',
    dir: 'ltr',
    swatches: ['#070b16', '#0ea5e9', '#fbbf24', '#f43f5e', '#1e293b'],
    note: '2010s–present webtoon: deep midnight vertical scroll gutters, borderless cinematic frames, glowing rim light, and floating bokeh.',
  },
];

export const DEFAULT_PRESET_ID = 'silver-1960s';

/* ---------- deterministic SVG helpers ---------- */

function svgWrap(w, h, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs>${body}</svg>`;
}

function dotPattern(id, color, spacing = 10, r = 2.1, bg = 'none', angle = 45) {
  const fillBg = bg !== 'none' ? `<rect width="${spacing}" height="${spacing}" fill="${bg}"/>` : '';
  return `<pattern id="${id}" width="${spacing}" height="${spacing}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">${fillBg}<circle cx="${spacing / 2}" cy="${spacing / 2}" r="${r}" fill="${color}"/></pattern>`;
}

function hatchPattern(id, color, spacing = 8, strokeW = 1.2, angle = 45, cross = false) {
  const lines = cross
    ? `<path d="M0 0 L${spacing} ${spacing} M${spacing} 0 L0 ${spacing}" stroke="${color}" stroke-width="${strokeW}"/>`
    : `<path d="M0 0 L0 ${spacing}" stroke="${color}" stroke-width="${strokeW}"/>`;
  return `<pattern id="${id}" width="${spacing}" height="${spacing}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">${lines}</pattern>`;
}

function fencePattern(id, color = '#121212', size = 22, sw = 1.6) {
  return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><path d="M0 ${size / 2} L${size / 2} 0 L${size} ${size / 2} L${size / 2} ${size} Z" fill="none" stroke="${color}" stroke-width="${sw}"/></pattern>`;
}

function grainDots(w, h, count, seed, color = '#1c150c', opacity = 0.08) {
  const r = C.rng(seed);
  let out = `<g fill="${color}" opacity="${opacity}">`;
  for (let i = 0; i < count; i++) {
    out += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(0.5 + r() * 1.1).toFixed(2)}"/>`;
  }
  return out + '</g>';
}

function starField(w, h, count, seed, color = '#fff', maxR = 2.4, sparkles = 4) {
  const r = C.rng(seed);
  let out = `<g fill="${color}">`;
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h;
    const rad = 0.6 + r() * maxR;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(2)}" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
  }
  for (let i = 0; i < sparkles; i++) {
    const x = w * (0.08 + r() * 0.84), y = h * (0.08 + r() * 0.72);
    const s = 7 + r() * 13;
    out += `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" opacity="${(0.65 + r() * 0.35).toFixed(2)}"/>`;
  }
  return out + '</g>';
}

function starburst(cx, cy, innerR, outerR, rays, fill, rot = 0, opacity = 1) {
  let d = '';
  for (let i = 0; i < rays * 2; i++) {
    const a = rot + (i * Math.PI) / rays;
    const rad = i % 2 === 0 ? outerR : innerR;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)} `;
  }
  return `<path d="${d}Z" fill="${fill}" opacity="${opacity}"/>`;
}

function kirbyKrackle(cx, cy, radius, count, seed, core = '#0c0f1d', halo = '#ffd426') {
  const r = C.rng(seed);
  let halos = '';
  let cores = '';
  for (let i = 0; i < count; i++) {
    const ang = r() * Math.PI * 2;
    const dist = radius * (0.28 + Math.pow(r(), 0.75) * 0.92);
    const cr = 4 + r() * (radius * 0.13);
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist;
    halos += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(cr + 2.8 + r() * 1.8).toFixed(1)}" fill="${halo}"/>`;
    cores += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cr.toFixed(1)}" fill="${core}"/>`;
  }
  return `<g>${halos}${cores}</g>`;
}

function rainStreaks(w, h, count, seed, color = '#c9e0f2', slant = 0.25, opacity = 0.42) {
  const r = C.rng(seed);
  let out = `<g stroke="${color}" stroke-linecap="round" opacity="${opacity}">`;
  for (let i = 0; i < count; i++) {
    const x = r() * (w + h * slant) - h * slant * 0.4;
    const y = r() * h;
    const len = 18 + r() * 58;
    const sw = 0.7 + r() * 1.4;
    out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - len * slant).toFixed(1)}" y2="${(y + len).toFixed(1)}" stroke-width="${sw.toFixed(2)}"/>`;
  }
  return out + '</g>';
}

function focusWedges(cx, cy, innerR, outerR, count, seed, color = '#111', maxW = 0.04, opacity = 1) {
  const r = C.rng(seed);
  let out = `<g fill="${color}" opacity="${opacity}">`;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.04;
    const hw = 0.008 + r() * maxW;
    const r0 = innerR * (0.76 + r() * 0.55);
    const x1 = cx + Math.cos(a - hw) * outerR;
    const y1 = cy + Math.sin(a - hw) * outerR;
    const x2 = cx + Math.cos(a + hw) * outerR;
    const y2 = cy + Math.sin(a + hw) * outerR;
    const xm = cx + Math.cos(a) * r0;
    const ym = cy + Math.sin(a) * r0;
    out += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${xm.toFixed(1)} ${ym.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>`;
  }
  return out + '</g>';
}

/* ---------- rasterize SVG ---------- */

async function svgAsset(svg, w, h) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return { src: c.toDataURL('image/png'), w, h };
}

function panelSize(pts, target = 1100) {
  const b = C.bbox(pts);
  const k = target / Math.max(b.w, b.h);
  return { w: Math.max(240, Math.round(b.w * k)), h: Math.max(240, Math.round(b.h * k)), b };
}

function addItem(pg, F, kind, x, y, text, extra = {}) {
  const it = { ...C.newItem(kind, x, y, F, text), ...extra };
  pg.items.push(it);
  return it;
}

/* ---------- 1. 1940s Golden Age Pulp: "The Clockwork Courier" ---------- */

async function buildGolden1940s() {
  const F = C.FORMATS.us;
  const p = C.newProject('us', 'ltr');
  p.title = 'The Clockwork Courier';
  p.paper = '#f3e7c8';
  p.gutter = 16;
  p.border = 1.3;
  const pg = p.pages[0];
  pg.layout = 'establish';
  pg.panels = C.layoutPanels('establish', F, { gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'ltr');

  // Panel 1: Establishing Art Deco skyline at burning amber sunset
  const { w: w0, h: h0 } = panelSize(order[0].pts, 1200);
  const r0 = C.rng('g40-p0');
  const bldgs = [
    [0.00, 0.44, 0.11], [0.09, 0.28, 0.09], [0.16, 0.49, 0.10],
    [0.24, 0.18, 0.11], [0.34, 0.38, 0.09], [0.42, 0.09, 0.15],
    [0.56, 0.32, 0.10], [0.64, 0.46, 0.09], [0.71, 0.24, 0.11],
    [0.80, 0.39, 0.09], [0.87, 0.22, 0.14],
  ];
  let backBldgs = '';
  for (let i = 0; i < 14; i++) {
    const bx = (i / 14) * w0 - 15;
    const bw = w0 / 11;
    const bh = h0 * (0.38 + r0() * 0.32);
    backBldgs += `<rect x="${bx.toFixed(1)}" y="${(h0 * 0.80 - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="#5c362e"/>`;
  }
  let frontBldgs = '';
  let windows = '';
  bldgs.forEach(([fx, fy, fw], idx) => {
    const x = fx * w0, y = fy * h0, bw = fw * w0, bh = h0 - y;
    const isTower = idx === 5;
    if (isTower) {
      frontBldgs += `<path d="M${x} ${h0} V${y + 52} H${x + bw * 0.12} V${y + 24} H${x + bw * 0.24} V${y} H${x + bw * 0.76} V${y + 24} H${x + bw * 0.88} V${y + 52} H${x + bw} V${h0}Z" fill="#182730" stroke="#120f0d" stroke-width="5"/>`;
      frontBldgs += `<line x1="${x + bw / 2}" y1="${y}" x2="${x + bw / 2}" y2="${y - 44}" stroke="#120f0d" stroke-width="6"/>`;
      frontBldgs += `<circle cx="${x + bw / 2}" cy="${y - 46}" r="5.5" fill="#e6b43c"/>`;
      const ckx = x + bw / 2, cky = y + bh * 0.28, ckr = bw * 0.29;
      frontBldgs += `<circle cx="${ckx}" cy="${cky}" r="${ckr}" fill="#f7e29a" stroke="#120f0d" stroke-width="5"/>`;
      frontBldgs += `<circle cx="${ckx}" cy="${cky}" r="${ckr * 0.8}" fill="none" stroke="#8e3a21" stroke-width="2.5" stroke-dasharray="4 7"/>`;
      frontBldgs += `<line x1="${ckx}" y1="${cky}" x2="${ckx}" y2="${cky - ckr * 0.62}" stroke="#120f0d" stroke-width="4.5" stroke-linecap="round"/>`;
      frontBldgs += `<line x1="${ckx}" y1="${cky}" x2="${ckx - ckr * 0.36}" y2="${cky - ckr * 0.32}" stroke="#120f0d" stroke-width="5.5" stroke-linecap="round"/>`;
      frontBldgs += `<circle cx="${ckx}" cy="${cky}" r="4.5" fill="#120f0d"/>`;
    } else {
      frontBldgs += `<path d="M${x} ${h0} V${y + 18} H${x + bw * 0.16} V${y} H${x + bw * 0.84} V${y + 18} H${x + bw} V${h0}Z" fill="${idx % 2 ? '#162129' : '#202b32'}" stroke="#120f0d" stroke-width="4.5"/>`;
    }
    const cols = Math.max(2, Math.floor((bw - 24) / 22));
    const startY = isTower ? y + bh * 0.48 : y + 34;
    for (let wy = startY; wy < h0 * 0.82; wy += 24) {
      for (let c = 0; c < cols; c++) {
        if (r0() < 0.42) continue;
        const wx = x + 14 + c * ((bw - 28) / Math.max(1, cols));
        windows += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="11" height="14" fill="${r0() < 0.56 ? '#f5cb5c' : '#2d4c59'}"/>`;
      }
    }
    frontBldgs += `<rect x="${x + bw - 6}" y="${y + 20}" width="4" height="${bh}" fill="#e29a3b" opacity="0.42"/>`;
  });
  const citySvg = svgWrap(w0, h0,
    `<linearGradient id="g40sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1d4452"/><stop offset="46%" stop-color="#c85332"/><stop offset="82%" stop-color="#efb84b"/><stop offset="100%" stop-color="#f7dfb0"/>
    </linearGradient>
    <linearGradient id="g40beam" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#fff0bc" stop-opacity="0.62"/><stop offset="100%" stop-color="#fff0bc" stop-opacity="0"/>
    </linearGradient>
    ${dotPattern('g40dots', '#7e2518', 11, 2.2, 'none', 45)}
    ${hatchPattern('g40hatch', '#120f0d', 10, 1.3, 45)}`,
    `<rect width="${w0}" height="${h0}" fill="url(#g40sky)"/>
    <rect width="${w0}" height="${h0 * 0.52}" fill="url(#g40dots)" opacity="0.34"/>
    <circle cx="${w0 * 0.77}" cy="${h0 * 0.31}" r="${h0 * 0.24}" fill="#fce59d" opacity="0.94"/>
    <circle cx="${w0 * 0.77}" cy="${h0 * 0.31}" r="${h0 * 0.28}" fill="none" stroke="#fff3c9" stroke-width="4" opacity="0.5"/>
    <!-- Graphic cloud strata -->
    <path d="M0 ${h0 * 0.34} Q${w0 * 0.14} ${h0 * 0.28} ${w0 * 0.28} ${h0 * 0.34} T${w0 * 0.56} ${h0 * 0.32} V${h0 * 0.42} H0Z" fill="#e89143" opacity="0.36"/>
    <!-- Searchlights -->
    <polygon points="${w0 * 0.18},${h0 * 0.85} ${w0 * 0.02},0 ${w0 * 0.22},0" fill="url(#g40beam)"/>
    <polygon points="${w0 * 0.73},${h0 * 0.85} ${w0 * 0.54},0 ${w0 * 0.72},0" fill="url(#g40beam)"/>
    <!-- Zeppelin -->
    <g transform="translate(${w0 * 0.67}, ${h0 * 0.16}) rotate(-4)">
      <ellipse cx="0" cy="0" rx="68" ry="20" fill="#2c3e47" stroke="#120f0d" stroke-width="3.5"/>
      <path d="M-64 0 Q0 -11 64 0 M-58 9 Q0 2 58 9" fill="none" stroke="#e6b43c" stroke-width="1.8" opacity="0.7"/>
      <polygon points="-58,-4 -82,-18 -76,-1" fill="#182730" stroke="#120f0d" stroke-width="2.5"/>
      <polygon points="-58,5 -80,17 -74,3" fill="#182730" stroke="#120f0d" stroke-width="2.5"/>
      <rect x="-12" y="18" width="28" height="9" rx="2" fill="#182730" stroke="#120f0d" stroke-width="2"/>
    </g>
    ${backBldgs}${frontBldgs}${windows}
    <rect y="${h0 * 0.84}" width="${w0}" height="${h0 * 0.16}" fill="#1b3a44"/>
    <path d="M0 ${h0 * 0.88} Q${w0 * 0.25} ${h0 * 0.85} ${w0 * 0.5} ${h0 * 0.88} T${w0} ${h0 * 0.88} V${h0} H0Z" fill="#0f2128"/>
    <path d="M0 ${h0 * 0.90} H${w0}" stroke="#e6b43c" stroke-width="3" opacity="0.75" stroke-dasharray="18 22"/>
    <rect y="${h0 * 0.92}" width="${w0}" height="${h0 * 0.08}" fill="url(#g40hatch)" opacity="0.45"/>
    ${grainDots(w0, h0, 180, 'g40grain0', '#1c1208', 0.12)}`
  );

  // Panel 2: Expressive 1940s pulp courier in sculpted 3/4 profile with fedora & billowing crimson scarf
  const { w: w1, h: h1 } = panelSize(order[1].pts, 900);
  const heroSvg = svgWrap(w1, h1,
    `<linearGradient id="g40p1sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#224f5e"/><stop offset="56%" stop-color="#c95631"/><stop offset="100%" stop-color="#f2c159"/>
    </linearGradient>
    ${dotPattern('g40p1d', '#1d3640', 10, 2.2, 'none', 45)}`,
    `<rect width="${w1}" height="${h1}" fill="url(#g40p1sky)"/>
    <rect width="${w1}" height="${h1}" fill="url(#g40p1d)" opacity="0.22"/>
    <circle cx="${w1 * 0.80}" cy="${h1 * 0.30}" r="${w1 * 0.24}" fill="#fce29a" opacity="0.58"/>
    <!-- Distant Deco tower -->
    <path d="M${w1 * 0.72} ${h1} V${h1 * 0.44} H${w1 * 0.76} V${h1 * 0.38} H${w1 * 0.92} V${h1 * 0.44} H${w1} V${h1}Z" fill="#182a33"/>
    <rect x="${w1 * 0.79}" y="${h1 * 0.48}" width="12" height="16" fill="#f5cb5c"/>
    <rect x="${w1 * 0.87}" y="${h1 * 0.48}" width="12" height="16" fill="#f5cb5c"/>
    <rect x="${w1 * 0.79}" y="${h1 * 0.56}" width="12" height="16" fill="#f5cb5c"/>
    <!-- Billowing crimson scarf streaming behind -->
    <path d="M${w1 * 0.42} ${h1 * 0.70} C${w1 * 0.22} ${h1 * 0.62}, ${w1 * 0.12} ${h1 * 0.72}, ${w1 * -0.05} ${h1 * 0.66} L${w1 * -0.05} ${h1 * 0.84} C${w1 * 0.14} ${h1 * 0.84}, ${w1 * 0.26} ${h1 * 0.74}, ${w1 * 0.44} ${h1 * 0.80}Z" fill="#c8372d" stroke="#120f0d" stroke-width="5"/>
    <path d="M${w1 * 0.38} ${h1 * 0.72} C${w1 * 0.22} ${h1 * 0.66}, ${w1 * 0.12} ${h1 * 0.76}, ${w1 * 0.0} ${h1 * 0.72}" fill="none" stroke="#f0b649" stroke-width="4" opacity="0.68"/>
    <!-- Trenchcoat torso & sculpted lapel shoulders -->
    <path d="M${w1 * 0.05} ${h1} C${w1 * 0.12} ${h1 * 0.78}, ${w1 * 0.26} ${h1 * 0.71}, ${w1 * 0.44} ${h1 * 0.69} L${w1 * 0.69} ${h1 * 0.75} C${w1 * 0.80} ${h1 * 0.80}, ${w1 * 0.86} ${h1 * 0.90}, ${w1 * 0.89} ${h1}Z" fill="#253e47" stroke="#120f0d" stroke-width="6"/>
    <!-- Dramatic dark coat shadow fold -->
    <path d="M${w1 * 0.05} ${h1} C${w1 * 0.12} ${h1 * 0.78}, ${w1 * 0.26} ${h1 * 0.71}, ${w1 * 0.44} ${h1 * 0.69} L${w1 * 0.46} ${h1}Z" fill="#16262e"/>
    <!-- Neck -->
    <path d="M${w1 * 0.45} ${h1 * 0.62} L${w1 * 0.44} ${h1 * 0.75} L${w1 * 0.60} ${h1 * 0.75} L${w1 * 0.59} ${h1 * 0.62}Z" fill="#dba87d" stroke="#120f0d" stroke-width="4.5"/>
    <!-- Upturned collar framing jaw -->
    <path d="M${w1 * 0.30} ${h1 * 0.70} L${w1 * 0.44} ${h1 * 0.58} L${w1 * 0.48} ${h1 * 0.76} L${w1 * 0.35} ${h1 * 0.83}Z" fill="#182a32" stroke="#120f0d" stroke-width="5"/>
    <path d="M${w1 * 0.58} ${h1 * 0.75} L${w1 * 0.70} ${h1 * 0.63} L${w1 * 0.73} ${h1 * 0.78} L${w1 * 0.62} ${h1 * 0.86}Z" fill="#3a5e6b" stroke="#120f0d" stroke-width="5"/>
    <!-- Sculpted classic 3/4 profile head facing right -->
    <path d="M${w1 * 0.41} ${h1 * 0.46} C${w1 * 0.40} ${h1 * 0.56}, ${w1 * 0.43} ${h1 * 0.64}, ${w1 * 0.49} ${h1 * 0.67} L${w1 * 0.59} ${h1 * 0.69} C${w1 * 0.63} ${h1 * 0.69}, ${w1 * 0.65} ${h1 * 0.65}, ${w1 * 0.65} ${h1 * 0.62} L${w1 * 0.66} ${h1 * 0.59} L${w1 * 0.68} ${h1 * 0.56} L${w1 * 0.64} ${h1 * 0.50} L${w1 * 0.65} ${h1 * 0.46}Z" fill="#f3c9a0" stroke="#120f0d" stroke-width="5" stroke-linejoin="round"/>
    <!-- Chiaroscuro shadow plane along left cheek & jaw -->
    <path d="M${w1 * 0.41} ${h1 * 0.46} C${w1 * 0.40} ${h1 * 0.57}, ${w1 * 0.43} ${h1 * 0.64}, ${w1 * 0.49} ${h1 * 0.67} L${w1 * 0.59} ${h1 * 0.69} L${w1 * 0.52} ${h1 * 0.61} L${w1 * 0.50} ${h1 * 0.49}Z" fill="#182126" opacity="0.82"/>
    <!-- Warm amber rim glow on nose & chin -->
    <path d="M${w1 * 0.64} ${h1 * 0.50} L${w1 * 0.68} ${h1 * 0.56} L${w1 * 0.65} ${h1 * 0.60} L${w1 * 0.64} ${h1 * 0.66} L${w1 * 0.59} ${h1 * 0.69}" fill="none" stroke="#ffe7a6" stroke-width="3.5" opacity="0.88"/>
    <!-- Sharp swept dark hair under hat -->
    <path d="M${w1 * 0.39} ${h1 * 0.47} C${w1 * 0.37} ${h1 * 0.54}, ${w1 * 0.39} ${h1 * 0.60}, ${w1 * 0.45} ${h1 * 0.62} L${w1 * 0.47} ${h1 * 0.50}Z" fill="#141417"/>
    <!-- Defined eye & confident brow -->
    <path d="M${w1 * 0.53} ${h1 * 0.515} Q${w1 * 0.59} ${h1 * 0.495} ${w1 * 0.645} ${h1 * 0.51}" fill="none" stroke="#120f0d" stroke-width="5" stroke-linecap="round"/>
    <path d="M${w1 * 0.55} ${h1 * 0.545} Q${w1 * 0.60} ${h1 * 0.525} ${w1 * 0.635} ${h1 * 0.545} Q${w1 * 0.60} ${h1 * 0.56} ${w1 * 0.55} ${h1 * 0.545}Z" fill="#fff" stroke="#120f0d" stroke-width="2.5"/>
    <circle cx="${w1 * 0.61}" cy="${h1 * 0.545}" r="3.4" fill="#120f0d"/>
    <circle cx="${w1 * 0.618}" cy="${h1 * 0.536}" r="1.3" fill="#fff"/>
    <!-- Sculpted lips -->
    <path d="M${w1 * 0.58} ${h1 * 0.63} Q${w1 * 0.62} ${h1 * 0.622} ${w1 * 0.65} ${h1 * 0.625}" fill="none" stroke="#120f0d" stroke-width="3.6" stroke-linecap="round"/>
    <!-- Classic tilted Fedora with crown crease & crimson band -->
    <path d="M${w1 * 0.21} ${h1 * 0.49} C${w1 * 0.36} ${h1 * 0.39}, ${w1 * 0.60} ${h1 * 0.38}, ${w1 * 0.78} ${h1 * 0.45} C${w1 * 0.60} ${h1 * 0.52}, ${w1 * 0.38} ${h1 * 0.52}, ${w1 * 0.21} ${h1 * 0.49}Z" fill="#111519" stroke="#120f0d" stroke-width="4.5"/>
    <path d="M${w1 * 0.33} ${h1 * 0.46} C${w1 * 0.36} ${h1 * 0.28}, ${w1 * 0.47} ${h1 * 0.24}, ${w1 * 0.53} ${h1 * 0.30} C${w1 * 0.59} ${h1 * 0.25}, ${w1 * 0.66} ${h1 * 0.28}, ${w1 * 0.67} ${h1 * 0.45}Z" fill="#23333b" stroke="#120f0d" stroke-width="5"/>
    <path d="M${w1 * 0.34} ${h1 * 0.41} Q${w1 * 0.51} ${h1 * 0.36} ${w1 * 0.66} ${h1 * 0.40} L${w1 * 0.67} ${h1 * 0.45} Q${w1 * 0.51} ${h1 * 0.41} ${w1 * 0.33} ${h1 * 0.46}Z" fill="#c8372d" stroke="#120f0d" stroke-width="3.2"/>
    <!-- Crimson scarf knot -->
    <path d="M${w1 * 0.41} ${h1 * 0.71} Q${w1 * 0.54} ${h1 * 0.78} ${w1 * 0.67} ${h1 * 0.71} L${w1 * 0.63} ${h1 * 0.87} Q${w1 * 0.52} ${h1 * 0.91} ${w1 * 0.40} ${h1 * 0.83}Z" fill="#c8372d" stroke="#120f0d" stroke-width="4.8"/>
    <path d="M${w1 * 0.45} ${h1 * 0.78} Q${w1 * 0.54} ${h1 * 0.82} ${w1 * 0.63} ${h1 * 0.78}" fill="none" stroke="#851d16" stroke-width="3.5"/>
    ${grainDots(w1, h1, 130, 'g40grain1', '#1c1208', 0.1)}`
  );

  // Panel 3: Intricate brass clockwork lockbox & gloved hand turning key
  const { w: w2, h: h2 } = panelSize(order[2].pts, 900);
  const gearPath = (cx, cy, rOut, rIn, teeth) => {
    let d = '';
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (i / (teeth * 2)) * Math.PI * 2;
      const a1 = ((i + 0.68) / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? rOut : rIn;
      d += `${i ? 'L' : 'M'}${(cx + Math.cos(a0) * rad).toFixed(1)} ${(cy + Math.sin(a0) * rad).toFixed(1)} L${(cx + Math.cos(a1) * rad).toFixed(1)} ${(cy + Math.sin(a1) * rad).toFixed(1)} `;
    }
    return d + 'Z';
  };
  const lockSvg = svgWrap(w2, h2,
    `<radialGradient id="g40glow" cx="56%" cy="56%" r="55%">
      <stop offset="0%" stop-color="#ffe9a6"/><stop offset="40%" stop-color="#e39c35"/><stop offset="100%" stop-color="#192329"/>
    </radialGradient>
    ${hatchPattern('g40p2h', '#120f0d', 8, 1.4, -45, true)}`,
    `<rect width="${w2}" height="${h2}" fill="url(#g40glow)"/>
    <rect width="${w2}" height="${h2}" fill="url(#g40p2h)" opacity="0.24"/>
    <!-- Leather vault satchel -->
    <rect x="${w2 * 0.09}" y="${h2 * 0.30}" width="${w2 * 0.82}" height="${h2 * 0.76}" rx="18" fill="#5e3222" stroke="#120f0d" stroke-width="6"/>
    <rect x="${w2 * 0.13}" y="${h2 * 0.34}" width="${w2 * 0.74}" height="${h2 * 0.68}" rx="12" fill="none" stroke="#d9a132" stroke-width="3" stroke-dasharray="10 8"/>
    <!-- Corner brass plates with rivets -->
    <path d="M${w2 * 0.09} ${h2 * 0.42} V${h2 * 0.33} A14 14 0 0 1 ${w2 * 0.15} ${h2 * 0.30} H${w2 * 0.23} L${w2 * 0.09} ${h2 * 0.42}Z" fill="#d9a132" stroke="#120f0d" stroke-width="4"/>
    <path d="M${w2 * 0.91} ${h2 * 0.42} V${h2 * 0.33} A14 14 0 0 0 ${w2 * 0.85} ${h2 * 0.30} H${w2 * 0.77} L${w2 * 0.91} ${h2 * 0.42}Z" fill="#d9a132" stroke="#120f0d" stroke-width="4"/>
    <!-- Golden spoked gears -->
    <path d="${gearPath(w2 * 0.33, h2 * 0.56, w2 * 0.16, w2 * 0.125, 10)}" fill="#e6b43c" stroke="#120f0d" stroke-width="4.5"/>
    <circle cx="${w2 * 0.33}" cy="${h2 * 0.56}" r="${w2 * 0.085}" fill="#3b2016" stroke="#120f0d" stroke-width="3.5"/>
    <path d="M${w2 * 0.25} ${h2 * 0.56} H${w2 * 0.41} M${w2 * 0.33} ${h2 * 0.48} V${h2 * 0.64}" stroke="#e6b43c" stroke-width="10"/>
    <circle cx="${w2 * 0.33}" cy="${h2 * 0.56}" r="${w2 * 0.032}" fill="#f7e29a" stroke="#120f0d" stroke-width="3"/>
    <path d="${gearPath(w2 * 0.60, h2 * 0.60, w2 * 0.21, w2 * 0.17, 12)}" fill="#f2cf66" stroke="#120f0d" stroke-width="5"/>
    <circle cx="${w2 * 0.60}" cy="${h2 * 0.60}" r="${w2 * 0.092}" fill="#2b2118" stroke="#120f0d" stroke-width="4"/>
    <circle cx="${w2 * 0.60}" cy="${h2 * 0.60}" r="${w2 * 0.042}" fill="#fceca6"/>
    ${starburst(w2 * 0.60, h2 * 0.60, w2 * 0.12, w2 * 0.32, 10, '#fff3b8', 0.2, 0.48)}
    <!-- Ornate brass key entering lock -->
    <g transform="translate(${w2 * 0.60}, ${h2 * 0.60}) rotate(-32)">
      <rect x="-12" y="-11" width="122" height="22" rx="6" fill="#d9a132" stroke="#120f0d" stroke-width="4.5"/>
      <circle cx="118" cy="0" r="32" fill="#e8ba4d" stroke="#120f0d" stroke-width="5"/>
      <circle cx="118" cy="0" r="14" fill="#3a2518" stroke="#120f0d" stroke-width="4"/>
      <rect x="10" y="-6" width="82" height="4" rx="2" fill="#fff3b8" opacity="0.7"/>
    </g>
    ${grainDots(w2, h2, 120, 'g40grain2', '#1c1208', 0.12)}`
  );

  // Panel 4: Dramatic pulp eyes close-up beneath tilted fedora brim
  const { w: w3, h: h3 } = panelSize(order[3].pts, 1000);
  const eyesSvg = svgWrap(w3, h3,
    `<linearGradient id="g40p3bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#c8372d"/><stop offset="56%" stop-color="#e69e37"/><stop offset="100%" stop-color="#f7de91"/>
    </linearGradient>
    ${dotPattern('g40p3d', '#8e2017', 9, 2.0, 'none', 45)}`,
    `<rect width="${w3}" height="${h3}" fill="url(#g40p3bg)"/>
    <rect width="${w3}" height="${h3}" fill="url(#g40p3d)" opacity="0.32"/>
    ${focusWedges(w3 * 0.5, h3 * 0.60, w3 * 0.28, w3 * 0.85, 60, 'g40fw', '#141210', 0.025, 0.72)}
    <g transform="rotate(-6 ${w3 * 0.5} ${h3 * 0.62})">
      <!-- Contoured jaw/cheek silhouette filling panel naturally -->
      <path d="M${w3 * -0.05} ${h3 * 0.36} H${w3 * 1.05} V${h3 * 1.15} H${w3 * -0.05}Z" fill="#eec096"/>
      <!-- Soft cheekbone halftone shading -->
      <path d="M${w3 * -0.05} ${h3 * 0.76} Q${w3 * 0.24} ${h3 * 0.70} ${w3 * 0.44} ${h3 * 0.90} V${h3 * 1.15} H${w3 * -0.05}Z" fill="#c98d63" opacity="0.55"/>
      <path d="M${w3 * 1.05} ${h3 * 0.74} Q${w3 * 0.76} ${h3 * 0.70} ${w3 * 0.58} ${h3 * 0.92} V${h3 * 1.15} H${w3 * 1.05}Z" fill="#182126" opacity="0.22"/>
      <!-- Sculpted deep brow shadow under curved fedora brim -->
      <path d="M${w3 * -0.08} ${h3 * -0.06} H${w3 * 1.08} V${h3 * 0.48} C${w3 * 0.72} ${h3 * 0.40}, ${w3 * 0.28} ${h3 * 0.42}, ${w3 * -0.08} ${h3 * 0.50}Z" fill="#14171a"/>
      <path d="M${w3 * -0.08} ${h3 * 0.50} C${w3 * 0.28} ${h3 * 0.42}, ${w3 * 0.72} ${h3 * 0.40}, ${w3 * 1.08} ${h3 * 0.48}" fill="none" stroke="#c8372d" stroke-width="7"/>
      <!-- Sharp dramatic cast shadow from brim across upper bridge -->
      <path d="M${w3 * -0.08} ${h3 * 0.50} C${w3 * 0.28} ${h3 * 0.42}, ${w3 * 0.72} ${h3 * 0.40}, ${w3 * 1.08} ${h3 * 0.48} L${w3 * 1.08} ${h3 * 0.58} C${w3 * 0.72} ${h3 * 0.50}, ${w3 * 0.28} ${h3 * 0.52}, ${w3 * -0.08} ${h3 * 0.60}Z" fill="#182126" opacity="0.45"/>
      <!-- Expressive eyes -->
      <path d="M${w3 * 0.16} ${h3 * 0.63} C${w3 * 0.26} ${h3 * 0.53}, ${w3 * 0.39} ${h3 * 0.53}, ${w3 * 0.45} ${h3 * 0.64} C${w3 * 0.38} ${h3 * 0.69}, ${w3 * 0.24} ${h3 * 0.69}, ${w3 * 0.16} ${h3 * 0.63}Z" fill="#fff" stroke="#120f0d" stroke-width="6"/>
      <path d="M${w3 * 0.84} ${h3 * 0.63} C${w3 * 0.74} ${h3 * 0.53}, ${w3 * 0.61} ${h3 * 0.53}, ${w3 * 0.55} ${h3 * 0.64} C${w3 * 0.62} ${h3 * 0.69}, ${w3 * 0.76} ${h3 * 0.69}, ${w3 * 0.84} ${h3 * 0.63}Z" fill="#fff" stroke="#120f0d" stroke-width="6"/>
      <circle cx="${w3 * 0.32}" cy="${h3 * 0.62}" r="21" fill="#1f4d5e" stroke="#120f0d" stroke-width="3.5"/>
      <circle cx="${w3 * 0.32}" cy="${h3 * 0.62}" r="10.5" fill="#120f0d"/>
      <circle cx="${w3 * 0.345}" cy="${h3 * 0.59}" r="6.5" fill="#fff"/>
      <circle cx="${w3 * 0.68}" cy="${h3 * 0.62}" r="21" fill="#1f4d5e" stroke="#120f0d" stroke-width="3.5"/>
      <circle cx="${w3 * 0.68}" cy="${h3 * 0.62}" r="10.5" fill="#120f0d"/>
      <circle cx="${w3 * 0.705}" cy="${h3 * 0.59}" r="6.5" fill="#fff"/>
      <!-- Fierce upper lash strokes & eyebrows -->
      <path d="M${w3 * 0.15} ${h3 * 0.62} C${w3 * 0.25} ${h3 * 0.52}, ${w3 * 0.39} ${h3 * 0.52}, ${w3 * 0.455} ${h3 * 0.635}" fill="none" stroke="#120f0d" stroke-width="11" stroke-linecap="round"/>
      <path d="M${w3 * 0.85} ${h3 * 0.62} C${w3 * 0.75} ${h3 * 0.52}, ${w3 * 0.61} ${h3 * 0.52}, ${w3 * 0.545} ${h3 * 0.635}" fill="none" stroke="#120f0d" stroke-width="11" stroke-linecap="round"/>
      <path d="M${w3 * 0.13} ${h3 * 0.54} Q${w3 * 0.30} ${h3 * 0.51} ${w3 * 0.46} ${h3 * 0.57}" fill="none" stroke="#120f0d" stroke-width="12" stroke-linecap="round"/>
      <path d="M${w3 * 0.87} ${h3 * 0.54} Q${w3 * 0.70} ${h3 * 0.51} ${w3 * 0.54} ${h3 * 0.57}" fill="none" stroke="#120f0d" stroke-width="12" stroke-linecap="round"/>
      <!-- Nose bridge shadow -->
      <path d="M${w3 * 0.49} ${h3 * 0.63} L${w3 * 0.465} ${h3 * 0.84} L${w3 * 0.54} ${h3 * 0.87}" fill="none" stroke="#120f0d" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M${w3 * 0.45} ${h3 * 0.68} L${w3 * 0.465} ${h3 * 0.84} L${w3 * 0.40} ${h3 * 0.86}Z" fill="#231c18" opacity="0.16"/>
    </g>
    ${grainDots(w3, h3, 120, 'g40grain3', '#1c1208', 0.1)}`
  );

  // Panel 5: Eisner-style heroic leaping silhouette against giant harvest moon
  const { w: w4, h: h4 } = panelSize(order[4].pts, 900);
  const leapSvg = svgWrap(w4, h4,
    `<linearGradient id="g40p4sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#142d3a"/><stop offset="68%" stop-color="#2c6371"/><stop offset="100%" stop-color="#d46c3a"/>
    </linearGradient>
    ${dotPattern('g40p4d', '#0e2029', 9, 2.0, 'none', 45)}`,
    `<rect width="${w4}" height="${h4}" fill="url(#g40p4sky)"/>
    <rect width="${w4}" height="${h4}" fill="url(#g40p4d)" opacity="0.34"/>
    <circle cx="${w4 * 0.52}" cy="${h4 * 0.44}" r="${w4 * 0.36}" fill="#fae19c"/>
    <circle cx="${w4 * 0.52}" cy="${h4 * 0.44}" r="${w4 * 0.41}" fill="none" stroke="#fff3c9" stroke-width="4" opacity="0.45"/>
    <!-- Dynamic wind lines -->
    <g stroke="#fff3cf" stroke-width="3" opacity="0.55" stroke-linecap="round">
      <line x1="0" y1="${h4 * 0.25}" x2="${w4 * 0.52}" y2="${h4 * 0.14}"/>
      <line x1="0" y1="${h4 * 0.49}" x2="${w4 * 0.38}" y2="${h4 * 0.40}"/>
      <line x1="${w4 * 0.45}" y1="${h4 * 0.72}" x2="${w4}" y2="${h4 * 0.56}"/>
    </g>
    <!-- Sweeping crimson scarf -->
    <path d="M${w4 * 0.51} ${h4 * 0.35} C${w4 * 0.30} ${h4 * 0.26}, ${w4 * 0.14} ${h4 * 0.42}, ${w4 * -0.05} ${h4 * 0.36} L${w4 * -0.05} ${h4 * 0.52} C${w4 * 0.16} ${h4 * 0.52}, ${w4 * 0.34} ${h4 * 0.36}, ${w4 * 0.53} ${h4 * 0.43}Z" fill="#c8372d" stroke="#120f0d" stroke-width="4"/>
    <!-- Connected athletic leaping silhouette with flaring trenchcoat & briefcase -->
    <g fill="#121417" stroke="#f7e2a8" stroke-width="2" stroke-linejoin="round">
      <circle cx="${w4 * 0.56}" cy="${h4 * 0.315}" r="22"/>
      <path d="M${w4 * 0.50} ${h4 * 0.36}
        L${w4 * 0.64} ${h4 * 0.38}
        L${w4 * 0.78} ${h4 * 0.31} L${w4 * 0.81} ${h4 * 0.36} L${w4 * 0.67} ${h4 * 0.46}
        L${w4 * 0.63} ${h4 * 0.54}
        L${w4 * 0.76} ${h4 * 0.62} L${w4 * 0.70} ${h4 * 0.76} L${w4 * 0.63} ${h4 * 0.74} L${w4 * 0.67} ${h4 * 0.63} L${w4 * 0.54} ${h4 * 0.59}
        L${w4 * 0.40} ${h4 * 0.71} L${w4 * 0.29} ${h4 * 0.78} L${w4 * 0.24} ${h4 * 0.72} L${w4 * 0.36} ${h4 * 0.65}
        L${w4 * 0.44} ${h4 * 0.58}
        C${w4 * 0.28} ${h4 * 0.60}, ${w4 * 0.18} ${h4 * 0.56}, ${w4 * 0.12} ${h4 * 0.49}
        C${w4 * 0.26} ${h4 * 0.48}, ${w4 * 0.38} ${h4 * 0.44}, ${w4 * 0.46} ${h4 * 0.37}Z"/>
      <ellipse cx="${w4 * 0.57}" cy="${h4 * 0.295}" rx="34" ry="8" transform="rotate(-14 ${w4 * 0.57} ${h4 * 0.295})"/>
      <path d="M${w4 * 0.52} ${h4 * 0.295} Q${w4 * 0.56} ${h4 * 0.195} ${w4 * 0.62} ${h4 * 0.265}Z"/>
      <rect x="${w4 * 0.78}" y="${h4 * 0.33}" width="44" height="32" rx="4" transform="rotate(-14 ${w4 * 0.78} ${h4 * 0.33})"/>
    </g>
    <!-- Rooftop skyline -->
    <path d="M0 ${h4 * 0.86} H${w4 * 0.26} V${h4 * 0.92} H${w4 * 0.58} V${h4 * 0.82} H${w4 * 0.82} V${h4 * 0.88} H${w4} V${h4} H0Z" fill="#0d1418"/>
    <rect x="${w4 * 0.62}" y="${h4 * 0.86}" width="10" height="14" fill="#f5cb5c"/>
    <rect x="${w4 * 0.68}" y="${h4 * 0.86}" width="10" height="14" fill="#f5cb5c"/>
    ${grainDots(w4, h4, 110, 'g40grain4', '#1c1208', 0.1)}`
  );

  const assets = await Promise.all([
    svgAsset(citySvg, w0, h0), svgAsset(heroSvg, w1, h1), svgAsset(lockSvg, w2, h2),
    svgAsset(eyesSvg, w3, h3), svgAsset(leapSvg, w4, h4),
  ]);
  assets.forEach((a, i) => {
    const id = `g40_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'caption', c(0).x + 150, c(0).y + 34, 'Harbor City, 1946. Midnight trains *never* wait.', { fill: '#f6d467', ink: '#141210', size: 11.2 });
  addItem(pg, F, 'speech', c(1).x + c(1).w * 0.34, c(1).y + 46, 'The blueprint is inside—*before* the ferry sails!', { fill: '#fff8e2', ink: '#141210', size: 10.8, tail: { x: c(1).x + c(1).w * 0.52, y: c(1).y + c(1).h * 0.38 } });
  addItem(pg, F, 'thought', c(2).x + 92, c(2).y + 42, 'One turn left…', { fill: '#fff8e2', ink: '#141210', size: 11, tail: { x: c(2).x + c(2).w * 0.54, y: c(2).y + c(2).h * 0.48 } });
  addItem(pg, F, 'sfx', c(2).x + c(2).w * 0.72, c(2).y + c(2).h * 0.84, 'CLANK!', { rot: -7, fill: '#f6d467', ink: '#141210', size: 28 });
  addItem(pg, F, 'shout', c(3).x + c(3).w * 0.50, c(3).y + 42, 'HOLD THAT BOAT!', { fill: '#fff4c2', ink: '#141210', size: 11.2, tail: { x: c(3).x + c(3).w * 0.50, y: c(3).y + c(3).h * 0.34 } });
  addItem(pg, F, 'sfx', c(4).x + c(4).w * 0.50, c(4).y + c(4).h * 0.82, 'WHOOSH!', { rot: -10, fill: '#e6b43c', ink: '#141210', size: 30 });
  return p;
}

/* ---------- 2. 1950s Crime & Noir Ink: "Rain on Fifth" ---------- */

async function buildNoir1950s() {
  const F = C.FORMATS.us;
  const p = C.newProject('us', 'ltr');
  p.title = 'Rain on Fifth';
  p.paper = '#ede8db';
  p.gutter = 15;
  p.border = 1.4;
  const pg = p.pages[0];
  pg.layout = 'grid6';
  pg.panels = C.layoutPanels('grid6', F, { gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'ltr');

  // Panel 1: Atmospheric perspective rain alley + fire escapes + full detective silhouette
  const { w: w0, h: h0 } = panelSize(order[0].pts, 900);
  const p0 = svgWrap(w0, h0,
    `<linearGradient id="n50sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0d131a"/><stop offset="100%" stop-color="#2c4861"/></linearGradient>
    <radialGradient id="n50lamp" cx="62%" cy="32%" r="48%"><stop offset="0%" stop-color="#ffd585" stop-opacity="0.92"/><stop offset="45%" stop-color="#e8a848" stop-opacity="0.28"/><stop offset="100%" stop-color="#0d131a" stop-opacity="0"/></radialGradient>`,
    `<rect width="${w0}" height="${h0}" fill="url(#n50sky)"/>
    <rect width="${w0}" height="${h0}" fill="url(#n50lamp)"/>
    <polygon points="0,0 ${w0 * 0.42},${h0 * 0.28} ${w0 * 0.42},${h0 * 0.72} 0,${h0 * 0.94}" fill="#141a21"/>
    <polygon points="${w0},0 ${w0 * 0.58},${h0 * 0.28} ${w0 * 0.58},${h0 * 0.72} ${w0},${h0 * 0.94}" fill="#10151b"/>
    <!-- Fire escape ironwork -->
    <g stroke="#263340" stroke-width="4" fill="none">
      <line x1="${w0 * 0.08}" y1="${h0 * 0.40}" x2="${w0 * 0.30}" y2="${h0 * 0.47}"/>
      <line x1="${w0 * 0.08}" y1="${h0 * 0.62}" x2="${w0 * 0.30}" y2="${h0 * 0.65}"/>
      <line x1="${w0 * 0.14}" y1="${h0 * 0.42}" x2="${w0 * 0.24}" y2="${h0 * 0.64}"/>
    </g>
    <!-- Wet street floor -->
    <polygon points="0,${h0 * 0.94} ${w0 * 0.42},${h0 * 0.72} ${w0 * 0.58},${h0 * 0.72} ${w0},${h0 * 0.94} ${w0},${h0} 0,${h0}" fill="#1b2633"/>
    <polygon points="${w0 * 0.48},${h0 * 0.73} ${w0 * 0.54},${h0 * 0.73} ${w0 * 0.68},${h0} ${w0 * 0.34},${h0}" fill="#e8a848" opacity="0.28"/>
    <rect x="${w0 * 0.44}" y="${h0 * 0.79}" width="${w0 * 0.16}" height="8" rx="4" fill="#f5c976" opacity="0.48"/>
    <rect x="${w0 * 0.40}" y="${h0 * 0.87}" width="${w0 * 0.25}" height="10" rx="5" fill="#f5c976" opacity="0.34"/>
    <!-- Glowing 4B neon sign -->
    <g transform="translate(${w0 * 0.69}, ${h0 * 0.29}) rotate(-6)">
      <rect x="-46" y="-20" width="92" height="40" rx="4" fill="#171b20" stroke="#e8a848" stroke-width="4"/>
      <text x="0" y="9" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="24" fill="#ffd98a" letter-spacing="3">4B</text>
    </g>
    <!-- Streetlamp -->
    <path d="M${w0 * 0.62} ${h0 * 0.76} V${h0 * 0.22} Q${w0 * 0.62} ${h0 * 0.18} ${w0 * 0.57} ${h0 * 0.18}" fill="none" stroke="#0a0c10" stroke-width="8"/>
    <circle cx="${w0 * 0.57}" cy="${h0 * 0.20}" r="13" fill="#fff0c9"/>
    <!-- Connected detective silhouette walking away into mist -->
    <g fill="#07090d" stroke="#f5cb85" stroke-width="1.8" stroke-opacity="0.35">
      <path d="M${w0 * 0.455} ${h0 * 0.50} Q${w0 * 0.50} ${h0 * 0.47} ${w0 * 0.545} ${h0 * 0.50} Q${w0 * 0.50} ${h0 * 0.525} ${w0 * 0.455} ${h0 * 0.50}Z"/>
      <path d="M${w0 * 0.475} ${h0 * 0.49} Q${w0 * 0.50} ${h0 * 0.44} ${w0 * 0.525} ${h0 * 0.49}Z"/>
      <path d="M${w0 * 0.47} ${h0 * 0.515} H${w0 * 0.53} L${w0 * 0.57} ${h0 * 0.56} L${w0 * 0.60} ${h0 * 0.78} L${w0 * 0.53} ${h0 * 0.77} L${w0 * 0.535} ${h0 * 0.89} H${w0 * 0.505} L${w0 * 0.50} ${h0 * 0.77} L${w0 * 0.48} ${h0 * 0.89} H${w0 * 0.45} L${w0 * 0.46} ${h0 * 0.78} L${w0 * 0.405} ${h0 * 0.76} L${w0 * 0.435} ${h0 * 0.56}Z"/>
    </g>
    ${rainStreaks(w0, h0, 78, 'n50r0', '#b7d4ec', 0.24, 0.46)}`
  );

  // Panel 2: Gloved hand firmly gripping ornate brass key + crisp centered 4B tag
  const { w: w1, h: h1 } = panelSize(order[1].pts, 900);
  let blinds = '';
  for (let i = 0; i < 6; i++) {
    blinds += `<polygon points="0,${h1 * (0.08 + i * 0.15)} ${w1},${h1 * (0.28 + i * 0.15)} ${w1},${h1 * (0.36 + i * 0.15)} 0,${h1 * (0.16 + i * 0.15)}" fill="#5c84a3" opacity="0.28"/>`;
  }
  const p1 = svgWrap(w1, h1, '',
    `<rect width="${w1}" height="${h1}" fill="#0c1015"/>
    ${blinds}
    <!-- Brass key ring + string to 4B tag -->
    <path d="M${w1 * 0.30} ${h1 * 0.62} Q${w1 * 0.50} ${h1 * 0.86} ${w1 * 0.64} ${h1 * 0.76}" fill="none" stroke="#c8b99a" stroke-width="4"/>
    <!-- Key -->
    <g transform="translate(${w1 * 0.49}, ${h1 * 0.57}) rotate(-26)">
      <ellipse cx="-116" cy="0" rx="56" ry="44" fill="#e8a848" stroke="#0b0c0e" stroke-width="8"/>
      <ellipse cx="-116" cy="0" rx="22" ry="18" fill="#18212b" stroke="#0b0c0e" stroke-width="5"/>
      <rect x="-60" y="-13" width="224" height="26" rx="5" fill="#e8a848" stroke="#0b0c0e" stroke-width="7"/>
      <path d="M106 13 V48 H128 V28 H145 V52 H166 V13Z" fill="#e8a848" stroke="#0b0c0e" stroke-width="6"/>
    </g>
    <!-- Articulated gloved hand wrapping shaft -->
    <g stroke="#0a0c10" stroke-width="6.5" stroke-linejoin="round">
      <path d="M${w1 * 0.24} ${h1 * 1.02} L${w1 * 0.36} ${h1 * 0.66} Q${w1 * 0.46} ${h1 * 0.59} ${w1 * 0.54} ${h1 * 0.70} L${w1 * 0.46} ${h1 * 1.02}Z" fill="#232c36"/>
      <rect x="${w1 * 0.37}" y="${h1 * 0.58}" width="32" height="58" rx="14" transform="rotate(-24 ${w1 * 0.37} ${h1 * 0.58})" fill="#2f3c4a"/>
      <rect x="${w1 * 0.43}" y="${h1 * 0.56}" width="32" height="60" rx="14" transform="rotate(-24 ${w1 * 0.43} ${h1 * 0.56})" fill="#2f3c4a"/>
      <rect x="${w1 * 0.49}" y="${h1 * 0.55}" width="30" height="54" rx="13" transform="rotate(-24 ${w1 * 0.49} ${h1 * 0.55})" fill="#25303c"/>
    </g>
    <!-- Crisp centered 4B hotel tag -->
    <g transform="translate(${w1 * 0.72}, ${h1 * 0.75}) rotate(-10)">
      <rect x="-58" y="-26" width="116" height="52" rx="8" fill="#f3ebd8" stroke="#0b0c0e" stroke-width="5"/>
      <circle cx="-40" cy="0" r="6" fill="#0b0c0e"/>
      <text x="10" y="9" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="28" fill="#101216">4B</text>
    </g>`
  );

  // Panel 3: Chiaroscuro 3/4 noir detective portrait by rainy window
  const { w: w2, h: h2 } = panelSize(order[2].pts, 900);
  const p2 = svgWrap(w2, h2, '',
    `<rect width="${w2}" height="${h2}" fill="#141c24"/>
    <rect x="${w2 * 0.08}" y="${h2 * 0.08}" width="${w2 * 0.44}" height="${h2 * 0.80}" fill="#49708e"/>
    <line x1="${w2 * 0.30}" y1="${h2 * 0.08}" x2="${w2 * 0.30}" y2="${h2 * 0.88}" stroke="#10151b" stroke-width="8"/>
    <line x1="${w2 * 0.08}" y1="${h2 * 0.48}" x2="${w2 * 0.52}" y2="${h2 * 0.48}" stroke="#10151b" stroke-width="8"/>
    ${rainStreaks(w2 * 0.5, h2, 28, 'n50r2', '#cfe5f5', 0.25, 0.5)}
    <!-- Coat silhouette & upturned lapels -->
    <path d="M${w2 * 0.14} ${h2} C${w2 * 0.22} ${h2 * 0.78}, ${w2 * 0.34} ${h2 * 0.70}, ${w2 * 0.50} ${h2 * 0.68} H${w2 * 0.84} C${w2 * 0.92} ${h2 * 0.78}, ${w2 * 0.96} ${h2 * 0.90}, ${w2 * 0.98} ${h2}Z" fill="#0b0d11"/>
    <path d="M${w2 * 0.38} ${h2 * 0.68} L${w2 * 0.48} ${h2 * 0.56} L${w2 * 0.54} ${h2 * 0.78} L${w2 * 0.42} ${h2 * 0.80}Z" fill="#2c3a48" stroke="#0b0d11" stroke-width="5"/>
    <!-- Sculpted face with razor noir half-shadow -->
    <path d="M${w2 * 0.47} ${h2 * 0.38} C${w2 * 0.45} ${h2 * 0.54}, ${w2 * 0.49} ${h2 * 0.66}, ${w2 * 0.63} ${h2 * 0.70} C${w2 * 0.77} ${h2 * 0.66}, ${w2 * 0.80} ${h2 * 0.54}, ${w2 * 0.78} ${h2 * 0.38}Z" fill="#e8dac0" stroke="#0b0d11" stroke-width="5"/>
    <!-- Stark ink right half -->
    <path d="M${w2 * 0.62} ${h2 * 0.38} H${w2 * 0.80} C${w2 * 0.81} ${h2 * 0.58}, ${w2 * 0.77} ${h2 * 0.67}, ${w2 * 0.63} ${h2 * 0.70} L${w2 * 0.60} ${h2 * 0.57} L${w2 * 0.63} ${h2 * 0.49}Z" fill="#0b0d11"/>
    <!-- Cool window rim glow on cheek -->
    <path d="M${w2 * 0.47} ${h2 * 0.40} C${w2 * 0.46} ${h2 * 0.55}, ${w2 * 0.50} ${h2 * 0.65}, ${w2 * 0.62} ${h2 * 0.69}" fill="none" stroke="#8cb6d4" stroke-width="4" opacity="0.68"/>
    <!-- Tilted brim Fedora -->
    <path d="M${w2 * 0.25} ${h2 * 0.41} C${w2 * 0.44} ${h2 * 0.30}, ${w2 * 0.74} ${h2 * 0.31}, ${w2 * 0.93} ${h2 * 0.39} C${w2 * 0.74} ${h2 * 0.45}, ${w2 * 0.44} ${h2 * 0.45}, ${w2 * 0.25} ${h2 * 0.41}Z" fill="#0b0d11"/>
    <path d="M${w2 * 0.41} ${h2 * 0.37} C${w2 * 0.43} ${h2 * 0.17}, ${w2 * 0.56} ${h2 * 0.16}, ${w2 * 0.62} ${h2 * 0.20} C${w2 * 0.70} ${h2 * 0.16}, ${w2 * 0.78} ${h2 * 0.18}, ${w2 * 0.80} ${h2 * 0.37}Z" fill="#182028" stroke="#0b0d11" stroke-width="5"/>
    <path d="M${w2 * 0.42} ${h2 * 0.32} Q${w2 * 0.61} ${h2 * 0.28} ${w2 * 0.79} ${h2 * 0.32}" fill="none" stroke="#e8a848" stroke-width="5.5"/>
    <!-- Lit left eye & furrowed brow -->
    <path d="M${w2 * 0.49} ${h2 * 0.45} L${w2 * 0.61} ${h2 * 0.465}" stroke="#0b0d11" stroke-width="7" stroke-linecap="round"/>
    <path d="M${w2 * 0.50} ${h2 * 0.495} Q${w2 * 0.55} ${h2 * 0.468} ${w2 * 0.60} ${h2 * 0.495} Q${w2 * 0.55} ${h2 * 0.515} ${w2 * 0.50} ${h2 * 0.495}Z" fill="#fff" stroke="#0b0d11" stroke-width="3"/>
    <circle cx="${w2 * 0.545}" cy="${h2 * 0.495}" r="4.2" fill="#0b0d11"/>
    <path d="M${w2 * 0.56} ${h2 * 0.60} Q${w2 * 0.60} ${h2 * 0.595} ${w2 * 0.63} ${h2 * 0.605}" fill="none" stroke="#0b0d11" stroke-width="4.5" stroke-linecap="round"/>`
  );

  // Panel 4: Door ajar with amber wedge + dust motes
  const { w: w3, h: h3 } = panelSize(order[3].pts, 900);
  const p3 = svgWrap(w3, h3,
    `<linearGradient id="n50wedge" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#ffd585"/><stop offset="100%" stop-color="#e8a848" stop-opacity="0.18"/></linearGradient>`,
    `<rect width="${w3}" height="${h3}" fill="#0a0c10"/>
    <polygon points="${w3 * 0.54},${h3 * 0.08} ${w3 * 0.65},${h3 * 0.08} ${w3 * 0.65},${h3 * 0.76} ${w3 * 0.12},${h3} ${w3 * 0.54},${h3 * 0.76}" fill="url(#n50wedge)"/>
    <rect x="${w3 * 0.54}" y="${h3 * 0.08}" width="${w3 * 0.11}" height="${h3 * 0.68}" fill="#ffdfa0"/>
    <polygon points="${w3 * 0.24},${h3 * 0.08} ${w3 * 0.54},${h3 * 0.08} ${w3 * 0.54},${h3 * 0.76} ${w3 * 0.24},${h3 * 0.80}" fill="#1a222b" stroke="#0a0c10" stroke-width="6"/>
    <rect x="${w3 * 0.30}" y="${h3 * 0.16}" width="${w3 * 0.18}" height="${h3 * 0.22}" fill="none" stroke="#5c84a3" stroke-width="3" opacity="0.45"/>
    <rect x="${w3 * 0.30}" y="${h3 * 0.44}" width="${w3 * 0.18}" height="${h3 * 0.26}" fill="none" stroke="#5c84a3" stroke-width="3" opacity="0.45"/>
    <circle cx="${w3 * 0.49}" cy="${h3 * 0.46}" r="10" fill="#e8a848" stroke="#0a0c10" stroke-width="3"/>
    <circle cx="${w3 * 0.57}" cy="${h3 * 0.32}" r="3" fill="#fff6d6" opacity="0.8"/>
    <circle cx="${w3 * 0.61}" cy="${h3 * 0.50}" r="2.2" fill="#fff6d6" opacity="0.7"/>
    <circle cx="${w3 * 0.48}" cy="${h3 * 0.72}" r="2.8" fill="#fff6d6" opacity="0.6"/>
    <g stroke="#0a0c10" stroke-width="3.5" opacity="0.7">
      <line x1="0" y1="${h3 * 0.86}" x2="${w3}" y2="${h3 * 0.82}"/>
      <line x1="0" y1="${h3 * 0.94}" x2="${w3}" y2="${h3 * 0.90}"/>
    </g>`
  );

  // Panel 5: Extreme close-up tense eyes inside horizontal Venetian blind bar
  const { w: w4, h: h4 } = panelSize(order[4].pts, 900);
  const p4 = svgWrap(w4, h4, '',
    `<rect width="${w4}" height="${h4}" fill="#0a0c10"/>
    <rect y="${h4 * 0.36}" width="${w4}" height="${h4 * 0.28}" fill="#e8cfa0"/>
    <rect y="${h4 * 0.36}" width="${w4}" height="${h4 * 0.28}" fill="#e8a848" opacity="0.22"/>
    <!-- Furrowed brows -->
    <path d="M${w4 * 0.12} ${h4 * 0.43} Q${w4 * 0.28} ${h4 * 0.39} ${w4 * 0.45} ${h4 * 0.45}" fill="none" stroke="#0a0c10" stroke-width="11" stroke-linecap="round"/>
    <path d="M${w4 * 0.88} ${h4 * 0.43} Q${w4 * 0.72} ${h4 * 0.39} ${w4 * 0.55} ${h4 * 0.45}" fill="none" stroke="#0a0c10" stroke-width="11" stroke-linecap="round"/>
    <!-- Sharp narrow eyes -->
    <path d="M${w4 * 0.14} ${h4 * 0.51} C${w4 * 0.24} ${h4 * 0.43}, ${w4 * 0.37} ${h4 * 0.43}, ${w4 * 0.44} ${h4 * 0.51} C${w4 * 0.37} ${h4 * 0.57}, ${w4 * 0.24} ${h4 * 0.57}, ${w4 * 0.14} ${h4 * 0.51}Z" fill="#fff" stroke="#0a0c10" stroke-width="6"/>
    <path d="M${w4 * 0.56} ${h4 * 0.51} C${w4 * 0.63} ${h4 * 0.43}, ${w4 * 0.76} ${h4 * 0.43}, ${w4 * 0.86} ${h4 * 0.51} C${w4 * 0.76} ${h4 * 0.57}, ${w4 * 0.63} ${h4 * 0.57}, ${w4 * 0.56} ${h4 * 0.51}Z" fill="#fff" stroke="#0a0c10" stroke-width="6"/>
    <circle cx="${w4 * 0.30}" cy="${h4 * 0.505}" r="16" fill="#3a607a" stroke="#0a0c10" stroke-width="3"/>
    <circle cx="${w4 * 0.30}" cy="${h4 * 0.505}" r="7.5" fill="#0a0c10"/>
    <circle cx="${w4 * 0.33}" cy="${h4 * 0.478}" r="4.8" fill="#ffd98a"/>
    <circle cx="${w4 * 0.70}" cy="${h4 * 0.505}" r="16" fill="#3a607a" stroke="#0a0c10" stroke-width="3"/>
    <circle cx="${w4 * 0.70}" cy="${h4 * 0.505}" r="7.5" fill="#0a0c10"/>
    <circle cx="${w4 * 0.73}" cy="${h4 * 0.478}" r="4.8" fill="#ffd98a"/>
    <!-- Nose bridge shadow line -->
    <path d="M${w4 * 0.50} ${h4 * 0.48} L${w4 * 0.48} ${h4 * 0.64}" stroke="#0a0c10" stroke-width="4" opacity="0.5"/>
    <!-- Sweat drop -->
    <path d="M${w4 * 0.88} ${h4 * 0.42} Q${w4 * 0.92} ${h4 * 0.50} ${w4 * 0.88} ${h4 * 0.54} Q${w4 * 0.84} ${h4 * 0.50} ${w4 * 0.88} ${h4 * 0.42}Z" fill="#8fb6d1" stroke="#0a0c10" stroke-width="2.5"/>`
  );

  // Panel 6: Cliffhanger — graceful CONNECTED sitting cat beside open glowing sketchbook
  const { w: w5, h: h5 } = panelSize(order[5].pts, 900);
  const p5 = svgWrap(w5, h5,
    `<radialGradient id="n50sk" cx="52%" cy="22%" r="65%"><stop offset="0%" stop-color="#ffd98a"/><stop offset="55%" stop-color="#5c84a3" stop-opacity="0.35"/><stop offset="100%" stop-color="#0b0e13"/></radialGradient>`,
    `<rect width="${w5}" height="${h5}" fill="url(#n50sk)"/>
    <!-- Arched rainy skylight window -->
    <path d="M${w5 * 0.24} ${h5 * 0.56} V${h5 * 0.28} A${w5 * 0.28} ${h5 * 0.22} 0 0 1 ${w5 * 0.80} ${h5 * 0.28} V${h5 * 0.56}Z" fill="#4e7491" opacity="0.55" stroke="#0b0d11" stroke-width="8"/>
    <line x1="${w5 * 0.52}" y1="${h5 * 0.06}" x2="${w5 * 0.52}" y2="${h5 * 0.56}" stroke="#0b0d11" stroke-width="6"/>
    ${rainStreaks(w5, h5 * 0.56, 22, 'n50r5', '#dcecf7', 0.24, 0.35)}
    <!-- Oak table -->
    <polygon points="0,${h5 * 0.65} ${w5},${h5 * 0.61} ${w5},${h5} 0,${h5}" fill="#1a1f26" stroke="#0b0d11" stroke-width="5"/>
    <!-- Open glowing sketchbook with ink drawing marks -->
    <polygon points="${w5 * 0.10},${h5 * 0.76} ${w5 * 0.42},${h5 * 0.70} ${w5 * 0.50},${h5 * 0.86} ${w5 * 0.16},${h5 * 0.92}" fill="#f2e4c7" stroke="#0b0d11" stroke-width="4"/>
    <polygon points="${w5 * 0.42},${h5 * 0.70} ${w5 * 0.72},${h5 * 0.72} ${w5 * 0.76},${h5 * 0.88} ${w5 * 0.50},${h5 * 0.86}" fill="#fff6df" stroke="#0b0d11" stroke-width="4"/>
    <path d="M${w5 * 0.22} ${h5 * 0.82} L${w5 * 0.38} ${h5 * 0.79} M${w5 * 0.26} ${h5 * 0.86} L${w5 * 0.42} ${h5 * 0.83}" stroke="#5c4932" stroke-width="2.5" opacity="0.5"/>
    <!-- Sculpted CONNECTED sitting cat silhouette with soft amber rim light -->
    <g fill="#080a0e" stroke="#ffd98a" stroke-width="2.2" stroke-opacity="0.55" stroke-linejoin="round">
      <path d="M${w5 * 0.55} ${h5 * 0.74}
        C${w5 * 0.52} ${h5 * 0.60}, ${w5 * 0.55} ${h5 * 0.48}, ${w5 * 0.58} ${h5 * 0.42}
        C${w5 * 0.54} ${h5 * 0.39}, ${w5 * 0.53} ${h5 * 0.34}, ${w5 * 0.55} ${h5 * 0.26}
        L${w5 * 0.60} ${h5 * 0.33}
        Q${w5 * 0.64} ${h5 * 0.31} ${w5 * 0.68} ${h5 * 0.33}
        L${w5 * 0.73} ${h5 * 0.26}
        C${w5 * 0.75} ${h5 * 0.34}, ${w5 * 0.74} ${h5 * 0.39}, ${w5 * 0.70} ${h5 * 0.42}
        C${w5 * 0.75} ${h5 * 0.49}, ${w5 * 0.78} ${h5 * 0.61}, ${w5 * 0.74} ${h5 * 0.74}Z"/>
      <path d="M${w5 * 0.74} ${h5 * 0.71} C${w5 * 0.89} ${h5 * 0.69}, ${w5 * 0.92} ${h5 * 0.52}, ${w5 * 0.86} ${h5 * 0.43}" fill="none" stroke="#080a0e" stroke-width="14" stroke-linecap="round"/>
    </g>
    <!-- Glowing slit cat eyes -->
    <ellipse cx="${w5 * 0.60}" cy="${h5 * 0.37}" rx="6.5" ry="4.5" fill="#ffd98a"/>
    <ellipse cx="${w5 * 0.68}" cy="${h5 * 0.37}" rx="6.5" ry="4.5" fill="#ffd98a"/>
    <ellipse cx="${w5 * 0.60}" cy="${h5 * 0.37}" rx="1.6" ry="3.8" fill="#080a0e"/>
    <ellipse cx="${w5 * 0.68}" cy="${h5 * 0.37}" rx="1.6" ry="3.8" fill="#080a0e"/>`
  );

  const assets = await Promise.all([
    svgAsset(p0, w0, h0), svgAsset(p1, w1, h1), svgAsset(p2, w2, h2),
    svgAsset(p3, w3, h3), svgAsset(p4, w4, h4), svgAsset(p5, w5, h5),
  ]);
  assets.forEach((a, i) => {
    const id = `n50_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'caption', c(0).x + 120, c(0).y + 32, 'Fifth St. Rain never washes away a clue.', { fill: '#f2e8cf', ink: '#101216', size: 10.5 });
  addItem(pg, F, 'thought', c(1).x + 108, c(1).y + 42, 'Room 4B. Why leave it here?', { fill: '#ede8db', ink: '#101216', size: 10.5, tail: { x: c(1).x + c(1).w * 0.42, y: c(1).y + c(1).h * 0.56 } });
  addItem(pg, F, 'speech', c(2).x + c(2).w * 0.34, c(2).y + 44, 'Someone got here *before* me.', { fill: '#f7f3e8', ink: '#101216', size: 10.5, tail: { x: c(2).x + c(2).w * 0.54, y: c(2).y + c(2).h * 0.45 } });
  addItem(pg, F, 'sfx', c(3).x + c(3).w * 0.56, c(3).y + c(3).h * 0.80, 'CREAAAK', { rot: -5, fill: '#e8a848', ink: '#101216', size: 22 });
  addItem(pg, F, 'whisper', c(4).x + c(4).w * 0.50, c(4).y + 42, 'That music box is *still* turning…', { fill: '#dce5ec', ink: '#101216', size: 10.5, tail: { x: c(4).x + c(4).w * 0.50, y: c(4).y + c(4).h * 0.40 } });
  addItem(pg, F, 'caption', c(5).x + c(5).w * 0.50, c(5).y + c(5).h - 28, 'Not a thief. *A witness.*', { fill: '#e8a848', ink: '#101216', size: 11 });
  return p;
}

/* ---------- 3. 1950s–60s Sunday Strip: "Studio Cat" ---------- */

async function buildStrip1950s() {
  const F = C.FORMATS.strip;
  const p = C.newProject('strip', 'ltr');
  p.title = 'Studio Cat';
  p.paper = '#f6ebd0';
  p.gutter = 18;
  p.border = 1.05;
  const pg = p.pages[0];
  pg.layout = 'strip4';
  pg.panels = C.layoutPanels('strip4', F, { gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'ltr');
  const ink = '#241e1a';
  const fur = '#d96b43';

  const catHead = (cx, cy, s, expr = 'sly') => {
    const eyes = expr === 'sly'
      ? `<path d="M${cx - 26 * s} ${cy - 8 * s} H${cx - 8 * s} M${cx + 8 * s} ${cy - 8 * s} H${cx + 26 * s}" stroke="${ink}" stroke-width="${5 * s}" stroke-linecap="round"/>
         <circle cx="${cx - 17 * s}" cy="${cy - 3 * s}" r="${4 * s}" fill="${ink}"/><circle cx="${cx + 17 * s}" cy="${cy - 3 * s}" r="${4 * s}" fill="${ink}"/>`
      : expr === 'shock'
        ? `<circle cx="${cx - 17 * s}" cy="${cy - 6 * s}" r="${12 * s}" fill="#fff" stroke="${ink}" stroke-width="${3.5 * s}"/>
           <circle cx="${cx + 17 * s}" cy="${cy - 6 * s}" r="${12 * s}" fill="#fff" stroke="${ink}" stroke-width="${3.5 * s}"/>
           <circle cx="${cx - 15 * s}" cy="${cy - 6 * s}" r="${4 * s}" fill="${ink}"/><circle cx="${cx + 19 * s}" cy="${cy - 6 * s}" r="${4 * s}" fill="${ink}"/>`
        : `<ellipse cx="${cx - 17 * s}" cy="${cy - 6 * s}" rx="${11 * s}" ry="${10 * s}" fill="#fff" stroke="${ink}" stroke-width="${3.5 * s}"/>
           <ellipse cx="${cx + 17 * s}" cy="${cy - 6 * s}" rx="${11 * s}" ry="${10 * s}" fill="#fff" stroke="${ink}" stroke-width="${3.5 * s}"/>
           <circle cx="${cx - 17 * s}" cy="${cy - 5 * s}" r="${4.8 * s}" fill="${ink}"/><circle cx="${cx + 17 * s}" cy="${cy - 5 * s}" r="${4.8 * s}" fill="${ink}"/>`;
    return `<g>
      <path d="M${cx - 42 * s} ${cy + 16 * s} L${cx - 38 * s} ${cy - 44 * s} L${cx - 12 * s} ${cy - 24 * s} Q${cx} ${cy - 28 * s} ${cx + 12 * s} ${cy - 24 * s} L${cx + 38 * s} ${cy - 44 * s} L${cx + 42 * s} ${cy + 16 * s} Q${cx} ${cy + 40 * s} ${cx - 42 * s} ${cy + 16 * s}Z" fill="${fur}" stroke="${ink}" stroke-width="${4.5 * s}" stroke-linejoin="round"/>
      <path d="M${cx - 10 * s} ${cy - 24 * s} L${cx - 6 * s} ${cy - 10 * s} M${cx} ${cy - 26 * s} V${cy - 9 * s} M${cx + 10 * s} ${cy - 24 * s} L${cx + 6 * s} ${cy - 10 * s}" stroke="#9b4122" stroke-width="${4 * s}" stroke-linecap="round"/>
      ${eyes}
      <polygon points="${cx - 6 * s},${cy + 4 * s} ${cx + 6 * s},${cy + 4 * s} ${cx},${cy + 11 * s}" fill="${ink}"/>
      <path d="M${cx - 12 * s} ${cy + 14 * s} Q${cx} ${cy + (expr === 'shock' ? 28 : 20) * s} ${cx + 12 * s} ${cy + 14 * s}" fill="none" stroke="${ink}" stroke-width="${3.2 * s}" stroke-linecap="round"/>
      <path d="M${cx - 34 * s} ${cy + 6 * s} L${cx - 58 * s} ${cy + 2 * s} M${cx - 34 * s} ${cy + 13 * s} L${cx - 56 * s} ${cy + 17 * s} M${cx + 34 * s} ${cy + 6 * s} L${cx + 58 * s} ${cy + 2 * s} M${cx + 34 * s} ${cy + 13 * s} L${cx + 56 * s} ${cy + 17 * s}" stroke="${ink}" stroke-width="${2.4 * s}" stroke-linecap="round"/>
    </g>`;
  };

  const { w, h } = panelSize(order[0].pts, 900);

  // Panel 1: Cozy studio desk, sketchbooks, brush jar, sly tabby peeking with paws
  const p0 = svgWrap(w, h, dotPattern('st0', '#d1c19b', 12, 1.8),
    `<rect width="${w}" height="${h}" fill="#f9f2e1"/>
    <rect width="${w}" height="${h}" fill="url(#st0)" opacity="0.5"/>
    <polygon points="${w * 0.56},0 ${w * 0.94},0 ${w * 0.78},${h * 0.78} ${w * 0.42},${h * 0.78}" fill="#e5b24a" opacity="0.24"/>
    <rect y="${h * 0.70}" width="${w}" height="${h * 0.30}" fill="#c6a273" stroke="${ink}" stroke-width="7"/>
    <!-- Brush jar in background -->
    <line x1="${w * 0.84}" y1="${h * 0.36}" x2="${w * 0.88}" y2="${h * 0.56}" stroke="#d96b43" stroke-width="9" stroke-linecap="round"/>
    <line x1="${w * 0.90}" y1="${h * 0.34}" x2="${w * 0.89}" y2="${h * 0.56}" stroke="#6d9e89" stroke-width="9" stroke-linecap="round"/>
    <rect x="${w * 0.82}" y="${h * 0.52}" width="${w * 0.12}" height="${h * 0.18}" rx="8" fill="#e8e2d0" stroke="${ink}" stroke-width="5"/>
    <!-- Stack of sketchbooks -->
    <rect x="${w * 0.12}" y="${h * 0.58}" width="${w * 0.30}" height="${h * 0.12}" rx="4" fill="#6d9e89" stroke="${ink}" stroke-width="5"/>
    <rect x="${w * 0.15}" y="${h * 0.48}" width="${w * 0.26}" height="${h * 0.10}" rx="4" fill="#e5b24a" stroke="${ink}" stroke-width="5"/>
    <!-- Steaming mug -->
    <rect x="${w * 0.60}" y="${h * 0.47}" width="${w * 0.16}" height="${h * 0.23}" rx="8" fill="#5e8c9e" stroke="${ink}" stroke-width="6"/>
    <path d="M${w * 0.76} ${h * 0.52} Q${w * 0.84} ${h * 0.57} ${w * 0.76} ${h * 0.64}" fill="none" stroke="${ink}" stroke-width="6"/>
    <path d="M${w * 0.65} ${h * 0.42} Q${w * 0.61} ${h * 0.34} ${w * 0.68} ${h * 0.28} M${w * 0.72} ${h * 0.41} Q${w * 0.76} ${h * 0.33} ${w * 0.70} ${h * 0.26}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" opacity="0.55"/>
    ${catHead(w * 0.28, h * 0.44, 1.45, 'sly')}
    <!-- Little paws gripping sketchbook rim -->
    <ellipse cx="${w * 0.22}" cy="${h * 0.49}" rx="18" ry="11" fill="#fff8ec" stroke="${ink}" stroke-width="4.5"/>
    <ellipse cx="${w * 0.34}" cy="${h * 0.49}" rx="18" ry="11" fill="#fff8ec" stroke="${ink}" stroke-width="4.5"/>
    ${grainDots(w, h, 90, 'stgr0', ink, 0.08)}`
  );

  // Panel 2: Connected sitting tabby delicately reaching paw toward mug
  const p1 = svgWrap(w, h, '',
    `<rect width="${w}" height="${h}" fill="#f0f4ea"/>
    <rect y="${h * 0.70}" width="${w}" height="${h * 0.30}" fill="#c6a273" stroke="${ink}" stroke-width="7"/>
    <!-- Curled striped tail -->
    <path d="M${w * 0.23} ${h * 0.68} C${w * 0.08} ${h * 0.64}, ${w * 0.05} ${h * 0.48}, ${w * 0.14} ${h * 0.42}" fill="none" stroke="${ink}" stroke-width="26" stroke-linecap="round"/>
    <path d="M${w * 0.23} ${h * 0.68} C${w * 0.08} ${h * 0.64}, ${w * 0.05} ${h * 0.48}, ${w * 0.14} ${h * 0.42}" fill="none" stroke="${fur}" stroke-width="17" stroke-linecap="round"/>
    <!-- Connected sitting body + legs -->
    <path d="M${w * 0.24} ${h * 0.72} C${w * 0.21} ${h * 0.56}, ${w * 0.28} ${h * 0.46}, ${w * 0.36} ${h * 0.46} C${w * 0.45} ${h * 0.46}, ${w * 0.50} ${h * 0.56}, ${w * 0.47} ${h * 0.72}Z" fill="${fur}" stroke="${ink}" stroke-width="6"/>
    <!-- Cream belly patch -->
    <ellipse cx="${w * 0.38}" cy="${h * 0.63}" rx="28" ry="44" fill="#fff8ec"/>
    <!-- Planted left paw -->
    <ellipse cx="${w * 0.34}" cy="${h * 0.72}" rx="22" ry="12" fill="#fff8ec" stroke="${ink}" stroke-width="5"/>
    <!-- Reaching right paw -->
    <path d="M${w * 0.43} ${h * 0.58} Q${w * 0.54} ${h * 0.55} ${w * 0.58} ${h * 0.50}" fill="none" stroke="${ink}" stroke-width="25" stroke-linecap="round"/>
    <path d="M${w * 0.43} ${h * 0.58} Q${w * 0.54} ${h * 0.55} ${w * 0.58} ${h * 0.50}" fill="none" stroke="${fur}" stroke-width="16" stroke-linecap="round"/>
    <circle cx="${w * 0.59}" cy="${h * 0.49}" r="14" fill="#fff8ec" stroke="${ink}" stroke-width="5"/>
    ${catHead(w * 0.36, h * 0.42, 1.5, 'innocent')}
    <!-- Mug trembling right next to paw -->
    <rect x="${w * 0.64}" y="${h * 0.47}" width="${w * 0.16}" height="${h * 0.23}" rx="8" fill="#5e8c9e" stroke="${ink}" stroke-width="6"/>
    <path d="M${w * 0.80} ${h * 0.52} Q${w * 0.88} ${h * 0.57} ${w * 0.80} ${h * 0.64}" fill="none" stroke="${ink}" stroke-width="6"/>
    <path d="M${w * 0.61} ${h * 0.43} L${w * 0.57} ${h * 0.39} M${w * 0.84} ${h * 0.43} L${w * 0.88} ${h * 0.39}" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`
  );

  // Panel 3: CONNECTED airborne startled tabby leaping away from tumbling mug!
  const p2 = svgWrap(w, h, '',
    `<rect width="${w}" height="${h}" fill="#f7e3b7"/>
    ${starburst(w * 0.54, h * 0.50, w * 0.16, w * 0.60, 12, '#fff5da', 0.2)}
    <rect y="${h * 0.72}" width="${w}" height="${h * 0.28}" fill="#c6a273" stroke="${ink}" stroke-width="7"/>
    <!-- Flying tipping mug & splashing coffee arc -->
    <g transform="translate(${w * 0.71}, ${h * 0.36}) rotate(52)">
      <rect x="-50" y="-75" width="100" height="150" rx="12" fill="#5e8c9e" stroke="${ink}" stroke-width="7"/>
      <path d="M50 -35 Q92 0 50 38" fill="none" stroke="${ink}" stroke-width="7"/>
    </g>
    <path d="M${w * 0.58} ${h * 0.36} Q${w * 0.50} ${h * 0.22} ${w * 0.42} ${h * 0.32}" fill="none" stroke="#6b4423" stroke-width="11" stroke-linecap="round"/>
    <circle cx="${w * 0.40}" cy="${h * 0.38}" r="7" fill="#6b4423"/>
    <!-- CONNECTED airborne arched cat body + splayed limbs + puffed tail -->
    <g>
      <path d="M${w * 0.16} ${h * 0.54} Q${w * 0.06} ${h * 0.42} ${w * 0.12} ${h * 0.30}" fill="none" stroke="${ink}" stroke-width="30" stroke-linecap="round"/>
      <path d="M${w * 0.16} ${h * 0.54} Q${w * 0.06} ${h * 0.42} ${w * 0.12} ${h * 0.30}" fill="none" stroke="${fur}" stroke-width="20" stroke-linecap="round"/>
      <!-- Legs -->
      <line x1="${w * 0.20}" y1="${h * 0.56}" x2="${w * 0.13}" y2="${h * 0.68}" stroke="${ink}" stroke-width="22" stroke-linecap="round"/>
      <line x1="${w * 0.20}" y1="${h * 0.56}" x2="${w * 0.13}" y2="${h * 0.68}" stroke="${fur}" stroke-width="13" stroke-linecap="round"/>
      <line x1="${w * 0.35}" y1="${h * 0.56}" x2="${w * 0.43}" y2="${h * 0.66}" stroke="${ink}" stroke-width="22" stroke-linecap="round"/>
      <line x1="${w * 0.35}" y1="${h * 0.56}" x2="${w * 0.43}" y2="${h * 0.66}" stroke="${fur}" stroke-width="13" stroke-linecap="round"/>
      <!-- Arched torso -->
      <ellipse cx="${w * 0.28}" cy="${h * 0.52}" rx="${w * 0.11}" ry="${h * 0.09}" transform="rotate(-14 ${w * 0.28} ${h * 0.52})" fill="${fur}" stroke="${ink}" stroke-width="6"/>
      ${catHead(w * 0.36, h * 0.43, 1.38, 'shock')}
    </g>`
  );

  // Panel 4: Smug loafing tabby tucked snugly in cardboard box under sunbeam
  const p3 = svgWrap(w, h, '',
    `<rect width="${w}" height="${h}" fill="#edf3ea"/>
    <polygon points="${w * 0.20},0 ${w * 0.58},0 ${w * 0.62},${h * 0.74} ${w * 0.14},${h * 0.74}" fill="#e5b24a" opacity="0.34"/>
    <rect y="${h * 0.70}" width="${w}" height="${h * 0.30}" fill="#c6a273" stroke="${ink}" stroke-width="7"/>
    <!-- Spilled puddle & fallen mug -->
    <ellipse cx="${w * 0.76}" cy="${h * 0.80}" rx="${w * 0.18}" ry="${h * 0.06}" fill="#6b4423" opacity="0.82"/>
    <g transform="translate(${w * 0.80}, ${h * 0.65}) rotate(96)">
      <rect x="-36" y="-56" width="72" height="112" rx="10" fill="#5e8c9e" stroke="${ink}" stroke-width="6"/>
      <path d="M36 -26 Q66 0 36 28" fill="none" stroke="${ink}" stroke-width="6"/>
    </g>
    <!-- Cat head + paws tucked snugly over box edge -->
    ${catHead(w * 0.38, h * 0.47, 1.5, 'sly')}
    <rect x="${w * 0.14}" y="${h * 0.56}" width="${w * 0.48}" height="${h * 0.24}" rx="4" fill="#d4aa72" stroke="${ink}" stroke-width="6"/>
    <polygon points="${w * 0.14},${h * 0.56} ${w * 0.06},${h * 0.48} ${w * 0.30},${h * 0.48} ${w * 0.38},${h * 0.56}" fill="#c2955d" stroke="${ink}" stroke-width="5"/>
    <ellipse cx="${w * 0.30}" cy="${h * 0.56}" rx="18" ry="11" fill="#fff8ec" stroke="${ink}" stroke-width="4.5"/>
    <ellipse cx="${w * 0.46}" cy="${h * 0.56}" rx="18" ry="11" fill="#fff8ec" stroke="${ink}" stroke-width="4.5"/>
    <text x="${w * 0.38}" y="${h * 0.72}" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="24" fill="#4f371e">SKETCH</text>`
  );

  const assets = await Promise.all([svgAsset(p0, w, h), svgAsset(p1, w, h), svgAsset(p2, w, h), svgAsset(p3, w, h)]);
  assets.forEach((a, i) => {
    const id = `st50_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'caption', c(0).x + c(0).w * 0.50, c(0).y + 30, 'Rule #1 of the art studio:', { fill: '#f9e39e', ink, size: 17 });
  addItem(pg, F, 'speech', c(1).x + c(1).w * 0.52, c(1).y + 42, 'Just *testing* gravity.', { fill: '#ffffff', ink, size: 17, tail: { x: c(1).x + c(1).w * 0.38, y: c(1).y + c(1).h * 0.30 } });
  addItem(pg, F, 'sfx', c(2).x + c(2).w * 0.56, c(2).y + c(2).h * 0.80, 'WOBBLE!', { rot: -8, fill: '#e5b24a', ink, size: 42 });
  addItem(pg, F, 'thought', c(3).x + c(3).w * 0.52, c(3).y + 42, 'Gravity still works.', { fill: '#ffffff', ink, size: 17, tail: { x: c(3).x + c(3).w * 0.40, y: c(3).y + c(3).h * 0.32 } });
  return p;
}

/* ---------- 4. 1960s Silver Age Pop Cosmic: "Nova & the Comet Gate" ---------- */

async function buildSilver1960s() {
  const F = C.FORMATS.us;
  const p = C.newProject('us', 'ltr');
  p.title = 'Nova & the Comet Gate';
  p.paper = '#fbf4e2';
  p.gutter = 16;
  p.border = 1.25;
  const pg = p.pages[0];
  pg.layout = 'impact';
  pg.panels = C.layoutPanels('impact', F, { gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'ltr');

  // Panel 1: Observatory dome blasting cyan beam into Ben-Day cosmos
  const { w: w0, h: h0 } = panelSize(order[0].pts, 900);
  const p0 = svgWrap(w0, h0,
    `<linearGradient id="sa0bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14237a"/><stop offset="65%" stop-color="#5a189a"/><stop offset="100%" stop-color="#e11d74"/></linearGradient>
    ${dotPattern('sa0d', '#ffd426', 14, 2.4, 'none', 45)}`,
    `<rect width="${w0}" height="${h0}" fill="url(#sa0bg)"/>
    <rect width="${w0}" height="${h0}" fill="url(#sa0d)" opacity="0.28"/>
    ${starField(w0, h0, 44, 'sa0stars', '#fff', 2.4, 5)}
    <g transform="translate(${w0 * 0.24}, ${h0 * 0.30}) rotate(-18)">
      <ellipse cx="0" cy="0" rx="88" ry="20" fill="none" stroke="#ffd426" stroke-width="10"/>
      <circle cx="0" cy="0" r="46" fill="#08c5e3" stroke="#0c0f1d" stroke-width="5"/>
      <path d="M-46 0 A46 46 0 0 0 46 0" fill="none" stroke="#ffd426" stroke-width="10"/>
    </g>
    <polygon points="${w0 * 0.54},${h0 * 0.62} ${w0 * 0.72},0 ${w0 * 0.90},0 ${w0 * 0.62},${h0 * 0.62}" fill="#08c5e3" opacity="0.88"/>
    <polygon points="${w0 * 0.57},${h0 * 0.62} ${w0 * 0.78},0 ${w0 * 0.84},0 ${w0 * 0.59},${h0 * 0.62}" fill="#fff"/>
    <path d="M${w0 * 0.38} ${h0 * 0.84} A${w0 * 0.20} ${h0 * 0.24} 0 0 1 ${w0 * 0.78} ${h0 * 0.84}Z" fill="#e8eefc" stroke="#0c0f1d" stroke-width="6"/>
    <path d="M${w0 * 0.50} ${h0 * 0.84} V${h0 * 0.60} M${w0 * 0.66} ${h0 * 0.84} V${h0 * 0.60}" stroke="#94a3b8" stroke-width="3.5"/>
    <rect x="${w0 * 0.36}" y="${h0 * 0.80}" width="${w0 * 0.44}" height="${h0 * 0.24}" fill="#1d4ed8" stroke="#0c0f1d" stroke-width="6"/>
    <path d="M0 ${h0 * 0.90} Q${w0 * 0.5} ${h0 * 0.78} ${w0} ${h0 * 0.94} V${h0} H0Z" fill="#0f172a"/>`
  );

  // Panel 2: Heroic Silver Age teen astronaut in gleaming bubble helmet
  const { w: w1, h: h1 } = panelSize(order[1].pts, 900);
  const p1 = svgWrap(w1, h1,
    dotPattern('sa1d', '#e11d74', 12, 2.5, '#ffd426', 45),
    `<rect width="${w1}" height="${h1}" fill="url(#sa1d)"/>
    ${starburst(w1 * 0.5, h1 * 0.52, w1 * 0.22, w1 * 0.72, 16, '#fff394', 0.1)}
    <path d="M${w1 * 0.10} ${h1} C${w1 * 0.18} ${h1 * 0.76}, ${w1 * 0.32} ${h1 * 0.71}, ${w1 * 0.50} ${h1 * 0.71} C${w1 * 0.68} ${h1 * 0.71}, ${w1 * 0.82} ${h1 * 0.76}, ${w1 * 0.90} ${h1}Z" fill="#1d4ed8" stroke="#0c0f1d" stroke-width="7"/>
    <rect x="${w1 * 0.31}" y="${h1 * 0.68}" width="${w1 * 0.38}" height="32" rx="15" fill="#e11d74" stroke="#0c0f1d" stroke-width="5"/>
    <circle cx="${w1 * 0.38}" cy="${h1 * 0.70}" r="4.5" fill="#ffd426"/>
    <circle cx="${w1 * 0.62}" cy="${h1 * 0.70}" r="4.5" fill="#ffd426"/>
    <!-- Bubble helmet shell -->
    <circle cx="${w1 * 0.50}" cy="${h1 * 0.48}" r="${w1 * 0.30}" fill="#f8fafc" stroke="#0c0f1d" stroke-width="7"/>
    <circle cx="${w1 * 0.50}" cy="${h1 * 0.48}" r="${w1 * 0.24}" fill="#172554" stroke="#0c0f1d" stroke-width="5"/>
    <!-- Expressive comic teen face -->
    <path d="M${w1 * 0.33} ${h1 * 0.48} C${w1 * 0.32} ${h1 * 0.61}, ${w1 * 0.40} ${h1 * 0.68}, ${w1 * 0.50} ${h1 * 0.69} C${w1 * 0.60} ${h1 * 0.68}, ${w1 * 0.68} ${h1 * 0.61}, ${w1 * 0.67} ${h1 * 0.48}Z" fill="#f7cfa8" stroke="#0c0f1d" stroke-width="4.5"/>
    <!-- Classic retro swept hair crest -->
    <path d="M${w1 * 0.32} ${h1 * 0.50} C${w1 * 0.32} ${h1 * 0.34}, ${w1 * 0.44} ${h1 * 0.29}, ${w1 * 0.58} ${h1 * 0.31} C${w1 * 0.68} ${h1 * 0.34}, ${w1 * 0.68} ${h1 * 0.46}, ${w1 * 0.67} ${h1 * 0.50} L${w1 * 0.58} ${h1 * 0.40} L${w1 * 0.50} ${h1 * 0.45} L${w1 * 0.42} ${h1 * 0.39}Z" fill="#1b2242" stroke="#0c0f1d" stroke-width="4"/>
    <!-- Expressive eyebrows + sparkling cyan eyes -->
    <path d="M${w1 * 0.37} ${h1 * 0.46} Q${w1 * 0.42} ${h1 * 0.43} ${w1 * 0.47} ${h1 * 0.46}" fill="none" stroke="#0c0f1d" stroke-width="5" stroke-linecap="round"/>
    <path d="M${w1 * 0.53} ${h1 * 0.46} Q${w1 * 0.58} ${h1 * 0.43} ${w1 * 0.63} ${h1 * 0.46}" fill="none" stroke="#0c0f1d" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="${w1 * 0.425}" cy="${h1 * 0.51}" rx="14" ry="12" fill="#fff" stroke="#0c0f1d" stroke-width="4"/>
    <ellipse cx="${w1 * 0.575}" cy="${h1 * 0.51}" rx="14" ry="12" fill="#fff" stroke="#0c0f1d" stroke-width="4"/>
    <circle cx="${w1 * 0.425}" cy="${h1 * 0.51}" r="7" fill="#08c5e3" stroke="#0c0f1d" stroke-width="2.5"/>
    <circle cx="${w1 * 0.575}" cy="${h1 * 0.51}" r="7" fill="#08c5e3" stroke="#0c0f1d" stroke-width="2.5"/>
    <circle cx="${w1 * 0.45}" cy="${h1 * 0.485}" r="3.2" fill="#fff"/>
    <circle cx="${w1 * 0.60}" cy="${h1 * 0.485}" r="3.2" fill="#fff"/>
    <path d="M${w1 * 0.44} ${h1 * 0.61} Q${w1 * 0.50} ${h1 * 0.66} ${w1 * 0.56} ${h1 * 0.61}Z" fill="#e11d74" stroke="#0c0f1d" stroke-width="4"/>
    <!-- Glossy visor reflection -->
    <path d="M${w1 * 0.30} ${h1 * 0.42} A${w1 * 0.22} ${h1 * 0.22} 0 0 1 ${w1 * 0.52} ${h1 * 0.27}" fill="none" stroke="#08c5e3" stroke-width="10" stroke-linecap="round" opacity="0.62"/>`
  );

  // Panel 3 (SHOWSTOPPER SPLASH CENTER): Comet Gate Portal + Kirby Krackle + Starship!
  const { w: w2, h: h2 } = panelSize(order[2].pts, 1280);
  const cx2 = w2 * 0.50, cy2 = h2 * 0.50;
  const p2 = svgWrap(w2, h2,
    `<radialGradient id="sa2void" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#fffce0"/><stop offset="22%" stop-color="#ffd426"/><stop offset="48%" stop-color="#08c5e3"/>
      <stop offset="74%" stop-color="#e11d74"/><stop offset="100%" stop-color="#0e1233"/>
    </radialGradient>
    ${dotPattern('sa2d', '#0e1233', 12, 2.2, 'none', 45)}`,
    `<rect width="${w2}" height="${h2}" fill="url(#sa2void)"/>
    <rect width="${w2}" height="${h2}" fill="url(#sa2d)" opacity="0.22"/>
    ${starburst(cx2, cy2, w2 * 0.14, w2 * 0.72, 26, '#fff8c4', 0.08, 0.48)}
    ${starField(w2, h2, 65, 'sa2stars', '#fff', 3.0, 9)}
    <ellipse cx="${cx2}" cy="${cy2}" rx="${w2 * 0.36}" ry="${h2 * 0.42}" fill="none" stroke="#0c0f1d" stroke-width="26" transform="rotate(-14 ${cx2} ${cy2})"/>
    <ellipse cx="${cx2}" cy="${cy2}" rx="${w2 * 0.36}" ry="${h2 * 0.42}" fill="none" stroke="#08c5e3" stroke-width="14" stroke-dasharray="28 14" transform="rotate(-14 ${cx2} ${cy2})"/>
    <ellipse cx="${cx2}" cy="${cy2}" rx="${w2 * 0.25}" ry="${h2 * 0.30}" fill="none" stroke="#e11d74" stroke-width="14" transform="rotate(12 ${cx2} ${cy2})"/>
    <ellipse cx="${cx2}" cy="${cy2}" rx="${w2 * 0.15}" ry="${h2 * 0.19}" fill="#fffce8" stroke="#0c0f1d" stroke-width="8"/>
    ${kirbyKrackle(cx2, cy2, h2 * 0.34, 42, 'kk1', '#0c0f1d', '#ffd426')}
    ${kirbyKrackle(cx2 - w2 * 0.26, cy2 + h2 * 0.08, h2 * 0.20, 18, 'kk2', '#0c0f1d', '#08c5e3')}
    ${kirbyKrackle(cx2 + w2 * 0.27, cy2 - h2 * 0.06, h2 * 0.20, 18, 'kk3', '#0c0f1d', '#ff64aa')}
    <g transform="translate(${cx2}, ${cy2 + h2 * 0.04}) rotate(-18)">
      <polygon points="-24,38 0,136 24,38" fill="#ffd426" stroke="#0c0f1d" stroke-width="5"/>
      <polygon points="-12,38 0,94 12,38" fill="#ffffff"/>
      <polygon points="0,-108 -144,68 -48,48 -28,62 28,62 48,48 144,68" fill="#e11d74" stroke="#0c0f1d" stroke-width="8" stroke-linejoin="round"/>
      <path d="M0 -132 Q36 -56 34 52 H-34 Q-36 -56 0 -132Z" fill="#e8eefc" stroke="#0c0f1d" stroke-width="8"/>
      <path d="M0 -132 Q22 -58 20 52 H34 Q36 -56 0 -132Z" fill="#94b3f5"/>
      <ellipse cx="0" cy="-42" rx="18" ry="34" fill="#08c5e3" stroke="#0c0f1d" stroke-width="6"/>
      <ellipse cx="-6" cy="-54" rx="5" ry="12" fill="#fff"/>
    </g>`
  );

  // Panel 4: Articulated gloved hand wrapping tightly around glowing retro lever!
  const { w: w3, h: h3 } = panelSize(order[3].pts, 900);
  const p3 = svgWrap(w3, h3,
    dotPattern('sa3d', '#08c5e3', 10, 2.2, '#1e3a8a', 45),
    `<rect width="${w3}" height="${h3}" fill="url(#sa3d)"/>
    ${starburst(w3 * 0.64, h3 * 0.36, w3 * 0.14, w3 * 0.62, 14, '#ffd426', 0.3)}
    <polygon points="0,${h3 * 0.66} ${w3},${h3 * 0.52} ${w3},${h3} 0,${h3}" fill="#172554" stroke="#0c0f1d" stroke-width="7"/>
    <!-- Console dials & oscilloscope -->
    <circle cx="${w3 * 0.22}" cy="${h3 * 0.80}" r="22" fill="#e11d74" stroke="#0c0f1d" stroke-width="5"/>
    <circle cx="${w3 * 0.38}" cy="${h3 * 0.77}" r="22" fill="#08c5e3" stroke="#0c0f1d" stroke-width="5"/>
    <rect x="${w3 * 0.66}" y="${h3 * 0.64}" width="110" height="58" rx="8" fill="#0c0f1d" stroke="#ffd426" stroke-width="4"/>
    <polyline points="${w3 * 0.68},${h3 * 0.74} ${w3 * 0.72},${h3 * 0.68} ${w3 * 0.75},${h3 * 0.78} ${w3 * 0.79},${h3 * 0.70} ${w3 * 0.83},${h3 * 0.74}" fill="none" stroke="#08c5e3" stroke-width="4"/>
    <!-- Lever shaft + knob -->
    <line x1="${w3 * 0.54}" y1="${h3 * 0.68}" x2="${w3 * 0.66}" y2="${h3 * 0.36}" stroke="#e2e8f0" stroke-width="18" stroke-linecap="round"/>
    <line x1="${w3 * 0.54}" y1="${h3 * 0.68}" x2="${w3 * 0.66}" y2="${h3 * 0.36}" stroke="#0c0f1d" stroke-width="5"/>
    <circle cx="${w3 * 0.66}" cy="${h3 * 0.36}" r="36" fill="#e11d74" stroke="#0c0f1d" stroke-width="7"/>
    <!-- Articulated forearm + cuff + 4 wrapped yellow gloved fingers -->
    <g stroke="#0c0f1d" stroke-width="6" stroke-linejoin="round">
      <polygon points="${w3 * -0.04},${h3 * 0.36} ${w3 * 0.24},${h3 * 0.28} ${w3 * 0.29},${h3 * 0.54} ${w3 * -0.04},${h3 * 0.62}" fill="#1d4ed8"/>
      <rect x="${w3 * 0.21}" y="${h3 * 0.26}" width="34" height="${h3 * 0.29}" rx="8" transform="rotate(-10 ${w3 * 0.21} ${h3 * 0.26})" fill="#e11d74"/>
      <path d="M${w3 * 0.29} ${h3 * 0.30} L${w3 * 0.58} ${h3 * 0.28} L${w3 * 0.58} ${h3 * 0.52} L${w3 * 0.31} ${h3 * 0.54}Z" fill="#ffd426"/>
      <rect x="${w3 * 0.54}" y="${h3 * 0.23}" width="92" height="24" rx="12" fill="#ffd426"/>
      <rect x="${w3 * 0.56}" y="${h3 * 0.30}" width="94" height="24" rx="12" fill="#ffd426"/>
      <rect x="${w3 * 0.55}" y="${h3 * 0.37}" width="90" height="23" rx="11" fill="#ffd426"/>
      <rect x="${w3 * 0.52}" y="${h3 * 0.44}" width="80" height="21" rx="10" fill="#ffd426"/>
    </g>`
  );

  // Panel 5: Soaring rocket-pack hero hurtling toward golden ring horizon
  const { w: w4, h: h4 } = panelSize(order[4].pts, 900);
  const p4 = svgWrap(w4, h4,
    `<linearGradient id="sa4bg" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="55%" stop-color="#e11d74"/><stop offset="100%" stop-color="#ffd426"/></linearGradient>`,
    `<rect width="${w4}" height="${h4}" fill="url(#sa4bg)"/>
    ${starburst(w4 * 0.78, h4 * 0.24, w4 * 0.12, w4 * 0.90, 18, '#fff7cc', 0.15, 0.52)}
    <path d="M${w4 * -0.05} ${h4 * 0.98} Q${w4 * 0.28} ${h4 * 0.66} ${w4 * 0.64} ${h4 * 0.36}" fill="none" stroke="#08c5e3" stroke-width="34" stroke-linecap="round"/>
    <path d="M${w4 * -0.05} ${h4 * 0.98} Q${w4 * 0.28} ${h4 * 0.66} ${w4 * 0.64} ${h4 * 0.36}" fill="none" stroke="#ffffff" stroke-width="13" stroke-linecap="round"/>
    <g transform="translate(${w4 * 0.66}, ${h4 * 0.36}) rotate(-44)" fill="#0c0f1d" stroke="#ffd426" stroke-width="3">
      <circle cx="54" cy="0" r="24"/>
      <path d="M36 -18 L-48 -24 L-48 24 L36 18Z"/>
      <path d="M22 -16 L76 -46 L68 -30 L18 -4Z"/>
      <path d="M22 16 L60 40 L48 38 L16 6Z"/>
      <path d="M-46 -12 L-96 -24 L-94 -6 L-46 -2Z"/>
      <path d="M-46 12 L-96 24 L-94 6 L-46 2Z"/>
    </g>
    ${starField(w4, h4, 24, 'sa4st', '#fff', 2.6, 4)}`
  );

  const assets = await Promise.all([
    svgAsset(p0, w0, h0), svgAsset(p1, w1, h1), svgAsset(p2, w2, h2), svgAsset(p3, w3, h3), svgAsset(p4, w4, h4),
  ]);
  assets.forEach((a, i) => {
    const id = `sa60_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'caption', c(0).x + 128, c(0).y + 32, 'Sector 9 — the gate just *woke up*!', { fill: '#ffd426', ink: '#0c0f1d', size: 11 });
  addItem(pg, F, 'speech', c(1).x + c(1).w * 0.48, c(1).y + 42, 'Telemetry is off the *charts*!', { fill: '#fffdf2', ink: '#0c0f1d', size: 10.5, tail: { x: c(1).x + c(1).w * 0.50, y: c(1).y + c(1).h * 0.40 } });
  addItem(pg, F, 'sfx', c(2).x + c(2).w * 0.50, c(2).y + c(2).h * 0.84, 'KRA-KOOM!', { rot: -5, fill: '#ffd426', ink: '#0c0f1d', size: 54 });
  addItem(pg, F, 'shout', c(3).x + c(3).w * 0.44, c(3).y + 44, 'ENGAGE SHIELDS!', { fill: '#fff6b0', ink: '#0c0f1d', size: 11, tail: { x: c(3).x + c(3).w * 0.48, y: c(3).y + c(3).h * 0.34 } });
  addItem(pg, F, 'speech', c(4).x + c(4).w * 0.46, c(4).y + 46, 'See you on the *other side*!', { fill: '#fffdf2', ink: '#0c0f1d', size: 10.5, tail: { x: c(4).x + c(4).w * 0.60, y: c(4).y + c(4).h * 0.36 } });
  return p;
}

/* ---------- 5. 1970s–80s Classic Manga (RTL): "Moonlit Rooftop" ---------- */

async function buildManga1970s() {
  const F = C.FORMATS.manga;
  const p = C.newProject('manga', 'rtl');
  p.title = 'Moonlit Rooftop';
  p.paper = '#f5efe2';
  p.gutter = 14;
  p.border = 1.1;
  const pg = p.pages[0];
  pg.layout = 'action';
  pg.panels = C.layoutPanels('action', F, { mirror: true, gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'rtl');
  const ink = '#121212';

  // Panel 1 (top-right): Rooftop chain-link diamond fence + crescent moon + town silhouettes
  const { w: w0, h: h0 } = panelSize(order[0].pts, 900);
  const p0 = svgWrap(w0, h0,
    `<linearGradient id="m70sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#222226"/><stop offset="65%" stop-color="#a8a6a0"/><stop offset="100%" stop-color="#f7f5f0"/></linearGradient>
    ${dotPattern('m70t1', ink, 9, 2.0, 'none', 45)}
    ${fencePattern('m70f', ink, 24, 1.8)}`,
    `<rect width="${w0}" height="${h0}" fill="url(#m70sky)"/>
    <rect width="${w0}" height="${h0 * 0.7}" fill="url(#m70t1)" opacity="0.26"/>
    <!-- True masked crescent moon (no gray overlap!) -->
    <mask id="m70cm"><rect width="${w0}" height="${h0}" fill="#fff"/><circle cx="${w0 * 0.33}" cy="${h0 * 0.25}" r="${h0 * 0.13}" fill="#000"/></mask>
    <circle cx="${w0 * 0.27}" cy="${h0 * 0.28}" r="${h0 * 0.145}" fill="#fff" mask="url(#m70cm)"/>
    ${starField(w0, h0 * 0.52, 24, 'm70st0', '#fff', 2.0, 5)}
    <!-- Town roofs & water tower -->
    <path d="M0 ${h0 * 0.86} V${h0 * 0.72} H${w0 * 0.15} V${h0 * 0.78} H${w0 * 0.26} V${h0 * 0.64} H${w0 * 0.42} V${h0 * 0.76} H${w0 * 0.62} V${h0 * 0.68} H${w0 * 0.80} V${h0 * 0.74} H${w0} V${h0 * 0.86}Z" fill="${ink}"/>
    <rect x="${w0 * 0.30}" y="${h0 * 0.70}" width="10" height="12" fill="#fff"/>
    <rect x="${w0 * 0.68}" y="${h0 * 0.73}" width="10" height="12" fill="#fff"/>
    <!-- Authentic diamond chain-link fence -->
    <rect y="${h0 * 0.48}" width="${w0}" height="${h0 * 0.38}" fill="url(#m70f)" opacity="0.6"/>
    <line x1="0" y1="${h0 * 0.48}" x2="${w0}" y2="${h0 * 0.48}" stroke="${ink}" stroke-width="6"/>
    <line x1="${w0 * 0.25}" y1="${h0 * 0.48}" x2="${w0 * 0.25}" y2="${h0 * 0.88}" stroke="${ink}" stroke-width="6"/>
    <line x1="${w0 * 0.75}" y1="${h0 * 0.48}" x2="${w0 * 0.75}" y2="${h0 * 0.88}" stroke="${ink}" stroke-width="6"/>
    <rect y="${h0 * 0.86}" width="${w0}" height="${h0 * 0.14}" fill="#d6d3cb" stroke="${ink}" stroke-width="5"/>`
  );

  // Panel 2 (top-left): Classic sculpted manga portrait with layered hair & soulful eyes
  const { w: w1, h: h1 } = panelSize(order[1].pts, 900);
  const p1 = svgWrap(w1, h1,
    dotPattern('m70t2', ink, 8, 1.8, '#e8e4da', 45),
    `<rect width="${w1}" height="${h1}" fill="url(#m70t2)"/>
    ${starField(w1, h1, 14, 'm70sp1', '#fff', 2.4, 6)}
    <!-- Sweeping back hair -->
    <path d="M${w1 * 0.21} ${h1 * 0.36} C${w1 * 0.04} ${h1 * 0.72}, ${w1 * 0.08} ${h1 * 0.96}, ${w1 * 0.22} ${h1 * 1.05} H${w1 * 0.84} C${w1 * 0.96} ${h1 * 0.90}, ${w1 * 0.94} ${h1 * 0.68}, ${w1 * 0.81} ${h1 * 0.36}Z" fill="${ink}"/>
    <!-- Sailor uniform shoulders -->
    <path d="M${w1 * 0.22} ${h1} L${w1 * 0.36} ${h1 * 0.78} H${w1 * 0.66} L${w1 * 0.80} ${h1}Z" fill="#fff" stroke="${ink}" stroke-width="5"/>
    <path d="M${w1 * 0.34} ${h1 * 0.78} L${w1 * 0.51} ${h1 * 0.92} L${w1 * 0.68} ${h1 * 0.78}" fill="none" stroke="${ink}" stroke-width="8"/>
    <path d="M${w1 * 0.47} ${h1 * 0.90} L${w1 * 0.51} ${h1 * 0.99} L${w1 * 0.55} ${h1 * 0.90}Z" fill="${ink}"/>
    <!-- Graceful tapered anime face -->
    <path d="M${w1 * 0.30} ${h1 * 0.42} C${w1 * 0.28} ${h1 * 0.62}, ${w1 * 0.40} ${h1 * 0.72}, ${w1 * 0.51} ${h1 * 0.76} C${w1 * 0.62} ${h1 * 0.72}, ${w1 * 0.74} ${h1 * 0.62}, ${w1 * 0.72} ${h1 * 0.42}Z" fill="#fff" stroke="${ink}" stroke-width="4.5"/>
    <!-- Delicate eyes with layered lashes & double starlight highlights -->
    <path d="M${w1 * 0.33} ${h1 * 0.50} Q${w1 * 0.40} ${h1 * 0.44} ${w1 * 0.47} ${h1 * 0.505}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="${w1 * 0.405}" cy="${h1 * 0.535}" rx="15" ry="20" fill="${ink}"/>
    <circle cx="${w1 * 0.37}" cy="${h1 * 0.49}" r="6.8" fill="#fff"/>
    <circle cx="${w1 * 0.44}" cy="${h1 * 0.57}" r="3.6" fill="#fff"/>
    <path d="M${w1 * 0.55} ${h1 * 0.505} Q${w1 * 0.62} ${h1 * 0.44} ${w1 * 0.69} ${h1 * 0.50}" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="${w1 * 0.615}" cy="${h1 * 0.535}" rx="15" ry="20" fill="${ink}"/>
    <circle cx="${w1 * 0.58}" cy="${h1 * 0.49}" r="6.8" fill="#fff"/>
    <circle cx="${w1 * 0.65}" cy="${h1 * 0.57}" r="3.6" fill="#fff"/>
    <!-- Gentle brows, nose, warm smile -->
    <path d="M${w1 * 0.34} ${h1 * 0.44} Q${w1 * 0.40} ${h1 * 0.42} ${w1 * 0.46} ${h1 * 0.44}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M${w1 * 0.56} ${h1 * 0.44} Q${w1 * 0.62} ${h1 * 0.42} ${w1 * 0.68} ${h1 * 0.44}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="${w1 * 0.51}" cy="${h1 * 0.615}" r="2.2" fill="${ink}"/>
    <path d="M${w1 * 0.46} ${h1 * 0.67} Q${w1 * 0.51} ${h1 * 0.70} ${w1 * 0.56} ${h1 * 0.67}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
    <!-- Layered wind-swept bangs drawn behind eyes? No, tucked cleanly above brow line! -->
    <path d="M${w1 * 0.24} ${h1 * 0.42} C${w1 * 0.28} ${h1 * 0.16}, ${w1 * 0.44} ${h1 * 0.14}, ${w1 * 0.52} ${h1 * 0.18} C${w1 * 0.62} ${h1 * 0.14}, ${w1 * 0.76} ${h1 * 0.18}, ${w1 * 0.80} ${h1 * 0.42} L${w1 * 0.72} ${h1 * 0.35} L${w1 * 0.66} ${h1 * 0.42} L${w1 * 0.57} ${h1 * 0.32} L${w1 * 0.49} ${h1 * 0.41} L${w1 * 0.40} ${h1 * 0.32} L${w1 * 0.32} ${h1 * 0.41}Z" fill="${ink}"/>
    <path d="M${w1 * 0.32} ${h1 * 0.29} Q${w1 * 0.51} ${h1 * 0.23} ${w1 * 0.70} ${h1 * 0.29}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="30 14"/>`
  );

  // Panel 3 (wide panoramic): Two REAL silhouetted friends leaning on rooftop rail before huge moon
  const { w: w2, h: h2 } = panelSize(order[2].pts, 1200);
  const p2 = svgWrap(w2, h2,
    `<linearGradient id="m70wide" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#141416"/><stop offset="68%" stop-color="#6e6d6a"/><stop offset="100%" stop-color="#e8e4dc"/></linearGradient>
    ${dotPattern('m70tw', '#fff', 10, 1.8, 'none', 45)}`,
    `<rect width="${w2}" height="${h2}" fill="url(#m70wide)"/>
    <rect width="${w2}" height="${h2 * 0.68}" fill="url(#m70tw)" opacity="0.16"/>
    ${starField(w2, h2 * 0.58, 46, 'm70sw', '#fff', 2.2, 8)}
    <circle cx="${w2 * 0.52}" cy="${h2 * 0.46}" r="${h2 * 0.36}" fill="#ffffff"/>
    <circle cx="${w2 * 0.52}" cy="${h2 * 0.46}" r="${h2 * 0.42}" fill="none" stroke="#fff" stroke-width="5" opacity="0.35"/>
    <path d="M0 ${h2 * 0.40} Q${w2 * 0.28} ${h2 * 0.26} ${w2 * 0.56} ${h2 * 0.44} T${w2} ${h2 * 0.34}" fill="none" stroke="#fff" stroke-width="6" opacity="0.65"/>
    <path d="M0 ${h2 * 0.54} Q${w2 * 0.35} ${h2 * 0.64} ${w2 * 0.72} ${h2 * 0.48} T${w2} ${h2 * 0.56}" fill="none" stroke="#fff" stroke-width="3.5" opacity="0.48"/>
    <path d="M0 ${h2 * 0.84} V${h2 * 0.74} H${w2 * 0.12} V${h2 * 0.79} H${w2 * 0.26} V${h2 * 0.70} H${w2 * 0.40} V${h2 * 0.76} H${w2 * 0.66} V${h2 * 0.68} H${w2 * 0.82} V${h2 * 0.76} H${w2} V${h2 * 0.84}Z" fill="#2c2c2e"/>
    <line x1="0" y1="${h2 * 0.74}" x2="${w2}" y2="${h2 * 0.74}" stroke="${ink}" stroke-width="5"/>
    <!-- Left friend (connected head, hair, shoulders, pleated skirt, legs, swaying scarf) -->
    <g fill="${ink}">
      <circle cx="${w2 * 0.40}" cy="${h2 * 0.55}" r="22"/>
      <path d="M${w2 * 0.38} ${h2 * 0.53} C${w2 * 0.30} ${h2 * 0.58}, ${w2 * 0.24} ${h2 * 0.68}, ${w2 * 0.18} ${h2 * 0.70} C${w2 * 0.26} ${h2 * 0.66}, ${w2 * 0.34} ${h2 * 0.62}, ${w2 * 0.39} ${h2 * 0.59}Z"/>
      <path d="M${w2 * 0.38} ${h2 * 0.59} Q${w2 * 0.40} ${h2 * 0.60} ${w2 * 0.43} ${h2 * 0.60} L${w2 * 0.47} ${h2 * 0.75} L${w2 * 0.49} ${h2 * 0.88} H${w2 * 0.33} L${w2 * 0.35} ${h2 * 0.75}Z"/>
      <!-- Right friend (school blazer & windblown hair) -->
      <circle cx="${w2 * 0.61}" cy="${h2 * 0.56}" r="21"/>
      <path d="M${w2 * 0.57} ${h2 * 0.61} Q${w2 * 0.61} ${h2 * 0.60} ${w2 * 0.65} ${h2 * 0.61} L${w2 * 0.68} ${h2 * 0.88} H${w2 * 0.54}Z"/>
    </g>
    <rect y="${h2 * 0.88}" width="${w2}" height="${h2 * 0.12}" fill="${ink}"/>`
  );

  // Panel 4 (bottom-right): Graceful cupped hands cradling dimensional folded origami crane
  const { w: w3, h: h3 } = panelSize(order[3].pts, 750);
  const p3 = svgWrap(w3, h3, '',
    `<rect width="${w3}" height="${h3}" fill="#141416"/>
    ${starField(w3, h3, 20, 'm70sp3', '#fff', 2.4, 7)}
    <circle cx="${w3 * 0.50}" cy="${h3 * 0.48}" r="${w3 * 0.30}" fill="#fff" opacity="0.22"/>
    <g stroke="${ink}" stroke-width="3.5" stroke-linejoin="round">
      <polygon points="${w3 * 0.50},${h3 * 0.38} ${w3 * 0.18},${h3 * 0.28} ${w3 * 0.38},${h3 * 0.54} ${w3 * 0.50},${h3 * 0.60}" fill="#ffffff"/>
      <polygon points="${w3 * 0.50},${h3 * 0.38} ${w3 * 0.82},${h3 * 0.28} ${w3 * 0.62},${h3 * 0.54} ${w3 * 0.50},${h3 * 0.60}" fill="#e6e2d8"/>
      <polygon points="${w3 * 0.47},${h3 * 0.48} ${w3 * 0.66},${h3 * 0.18} ${w3 * 0.75},${h3 * 0.23} ${w3 * 0.54},${h3 * 0.52}" fill="#f7f5f0"/>
    </g>
    <!-- Cupped hands -->
    <path d="M${w3 * -0.04} ${h3 * 0.78} C${w3 * 0.14} ${h3 * 0.66}, ${w3 * 0.34} ${h3 * 0.64}, ${w3 * 0.50} ${h3 * 0.75} C${w3 * 0.66} ${h3 * 0.64}, ${w3 * 0.86} ${h3 * 0.66}, ${w3 * 1.04} ${h3 * 0.78} V${h3} H${w3 * -0.04}Z" fill="#fff" stroke="${ink}" stroke-width="6"/>`
  );

  // Panel 5 (bottom-center): Breathtaking classic manga eye close-up
  const { w: w4, h: h4 } = panelSize(order[4].pts, 750);
  const p4 = svgWrap(w4, h4,
    dotPattern('m70t4', ink, 7, 1.5, '#f2eee4', 45),
    `<rect width="${w4}" height="${h4}" fill="url(#m70t4)"/>
    <path d="M${w4 * 0.08} ${h4 * 0.48} Q${w4 * 0.50} ${h4 * 0.20} ${w4 * 0.92} ${h4 * 0.48} Q${w4 * 0.50} ${h4 * 0.74} ${w4 * 0.08} ${h4 * 0.48}Z" fill="#fff" stroke="${ink}" stroke-width="8"/>
    <path d="M${w4 * 0.07} ${h4 * 0.46} Q${w4 * 0.50} ${h4 * 0.16} ${w4 * 0.93} ${h4 * 0.46}" fill="none" stroke="${ink}" stroke-width="20" stroke-linecap="round"/>
    <ellipse cx="${w4 * 0.50}" cy="${h4 * 0.47}" rx="${w4 * 0.21}" ry="${h4 * 0.21}" fill="${ink}"/>
    <circle cx="${w4 * 0.42}" cy="${h4 * 0.41}" r="${w4 * 0.075}" fill="#fff"/>
    <circle cx="${w4 * 0.59}" cy="${h4 * 0.56}" r="${w4 * 0.04}" fill="#fff"/>
    <path d="M${w4 * 0.54} ${h4 * 0.35} A26 26 0 0 1 ${w4 * 0.58} ${h4 * 0.48} A22 22 0 0 0 ${w4 * 0.54} ${h4 * 0.35}Z" fill="#fff" opacity="0.88"/>`
  );

  // Panel 6 (bottom-left): Cranes soaring up toward moon
  const { w: w5, h: h5 } = panelSize(order[5].pts, 750);
  const crane = (x, y, s, rot) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})"><polygon points="0,0 -34,-12 -8,14 0,20 10,12 36,-14" fill="#fff" stroke="${ink}" stroke-width="3"/></g>`;
  const p5 = svgWrap(w5, h5,
    `<linearGradient id="m70last" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b1b1e"/><stop offset="100%" stop-color="#b8b5ae"/></linearGradient>`,
    `<rect width="${w5}" height="${h5}" fill="url(#m70last)"/>
    <circle cx="${w5 * 0.50}" cy="${h5 * 0.24}" r="${h5 * 0.14}" fill="#fff"/>
    ${crane(w5 * 0.32, h5 * 0.54, 1.35, -18)}
    ${crane(w5 * 0.62, h5 * 0.44, 1.05, 14)}
    ${crane(w5 * 0.46, h5 * 0.72, 0.9, -10)}
    ${crane(w5 * 0.72, h5 * 0.66, 0.7, -24)}
    ${starField(w5, h5 * 0.6, 18, 'm70sl', '#fff', 2.0, 4)}`
  );

  const assets = await Promise.all([
    svgAsset(p0, w0, h0), svgAsset(p1, w1, h1), svgAsset(p2, w2, h2),
    svgAsset(p3, w3, h3), svgAsset(p4, w4, h4), svgAsset(p5, w5, h5),
  ]);
  assets.forEach((a, i) => {
    const id = `m70_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'caption', c(0).x + c(0).w * 0.52, c(0).y + 28, 'After bell · 6:05 p.m.', { fill: '#f9f7f2', ink, size: 10 });
  addItem(pg, F, 'speech', c(1).x + c(1).w * 0.54, c(1).y + 38, "I knew you'd come up here.", { fill: '#ffffff', ink, size: 10, tail: { x: c(1).x + c(1).w * 0.50, y: c(1).y + c(1).h * 0.40 } });
  addItem(pg, F, 'sfx', c(2).x + c(2).w * 0.18, c(2).y + c(2).h * 0.42, 'FUUU', { rot: -10, fill: '#ffffff', ink, size: 32 });
  addItem(pg, F, 'thought', c(3).x + c(3).w * 0.48, c(3).y + 36, 'Still warm…', { fill: '#ffffff', ink, size: 10, tail: { x: c(3).x + c(3).w * 0.52, y: c(3).y + c(3).h * 0.46 } });
  // Place whisper neatly below-left so tail points smoothly to edge without touching iris!
  addItem(pg, F, 'whisper', c(4).x + c(4).w * 0.50, c(4).y + c(4).h - 32, "Don't forget tomorrow.", { fill: '#f5f5f5', ink, size: 9.8, tail: { x: c(4).x + c(4).w * 0.28, y: c(4).y + c(4).h * 0.62 } });
  addItem(pg, F, 'caption', c(5).x + c(5).w * 0.50, c(5).y + c(5).h - 28, 'Chapter 1 · End', { fill: '#ffffff', ink, size: 10 });
  return p;
}

/* ---------- 6. 1990s–2000s Shōnen Action Manga (RTL): "Storm Blade" ---------- */

async function buildShonen1990s() {
  const F = C.FORMATS.manga;
  const p = C.newProject('manga', 'rtl');
  p.title = 'Storm Blade';
  p.paper = '#fcfcfc';
  p.gutter = 12;
  p.border = 1.25;
  const pg = p.pages[0];
  pg.layout = 'impact';
  pg.panels = C.layoutPanels('impact', F, { mirror: true, gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'rtl');
  const ink = '#0e0e10';
  const red = '#e11d48';

  // Panel 1 (top-right): Lightning slicing jagged mountain spires
  const { w: w0, h: h0 } = panelSize(order[0].pts, 900);
  const p0 = svgWrap(w0, h0,
    `<linearGradient id="sh0bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0e0e10"/><stop offset="72%" stop-color="#2c1720"/><stop offset="100%" stop-color="${red}"/></linearGradient>`,
    `<rect width="${w0}" height="${h0}" fill="url(#sh0bg)"/>
    <polygon points="${w0 * 0.58},0 ${w0 * 0.68},0 ${w0 * 0.50},${h0 * 0.42} ${w0 * 0.63},${h0 * 0.42} ${w0 * 0.34},${h0 * 0.90} ${w0 * 0.48},${h0 * 0.50} ${w0 * 0.34},${h0 * 0.50}" fill="#fff"/>
    <path d="M0 ${h0 * 0.92} L${w0 * 0.24} ${h0 * 0.72} L${w0 * 0.42} ${h0 * 0.84} L${w0 * 0.72} ${h0 * 0.64} L${w0} ${h0 * 0.88} V${h0} H0Z" fill="#09090b"/>`
  );

  // Panel 2 (top-left): Razor-sharp shōnen warrior with swept spikes & billowing headband
  const { w: w1, h: h1 } = panelSize(order[1].pts, 900);
  const p1 = svgWrap(w1, h1,
    hatchPattern('sh1h', '#fff', 9, 1.4, -30),
    `<rect width="${w1}" height="${h1}" fill="#141418"/>
    <rect width="${w1}" height="${h1}" fill="url(#sh1h)" opacity="0.16"/>
    <!-- Flowing crimson headband tails -->
    <path d="M${w1 * 0.22} ${h1 * 0.42} C${w1 * 0.08} ${h1 * 0.30}, ${w1 * 0.0} ${h1 * 0.44}, ${w1 * -0.05} ${h1 * 0.40} L${w1 * -0.05} ${h1 * 0.58} C${w1 * 0.04} ${h1 * 0.56}, ${w1 * 0.14} ${h1 * 0.44}, ${w1 * 0.26} ${h1 * 0.50}Z" fill="${red}"/>
    <!-- Sculpted spiky hair -->
    <path d="M${w1 * 0.16} ${h1 * 0.48} L${w1 * 0.05} ${h1 * 0.24} L${w1 * 0.25} ${h1 * 0.32} L${w1 * 0.36} ${h1 * 0.04} L${w1 * 0.52} ${h1 * 0.26} L${w1 * 0.72} ${h1 * 0.06} L${w1 * 0.77} ${h1 * 0.30} L${w1 * 0.94} ${h1 * 0.22} L${w1 * 0.84} ${h1 * 0.52}Z" fill="${ink}" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- Angular anime jawline -->
    <path d="M${w1 * 0.24} ${h1 * 0.46} H${w1 * 0.80} L${w1 * 0.74} ${h1 * 0.80} L${w1 * 0.52} ${h1 * 0.96} L${w1 * 0.30} ${h1 * 0.80}Z" fill="#fff" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
    <!-- Shadow under headband + dynamic front spikes -->
    <rect x="${w1 * 0.22}" y="${h1 * 0.40}" width="${w1 * 0.60}" height="${h1 * 0.11}" fill="${red}" stroke="${ink}" stroke-width="5"/>
    <polygon points="${w1 * 0.30},${h1 * 0.36} ${w1 * 0.36},${h1 * 0.50} ${w1 * 0.41},${h1 * 0.36}" fill="${ink}"/>
    <polygon points="${w1 * 0.56},${h1 * 0.36} ${w1 * 0.62},${h1 * 0.51} ${w1 * 0.68},${h1 * 0.36}" fill="${ink}"/>
    <path d="M${w1 * 0.24} ${h1 * 0.51} H${w1 * 0.80} L${w1 * 0.78} ${h1 * 0.58} H${w1 * 0.26}Z" fill="#18181c" opacity="0.22"/>
    <!-- Fierce slanted shōnen eyes -->
    <path d="M${w1 * 0.27} ${h1 * 0.60} L${w1 * 0.47} ${h1 * 0.64} L${w1 * 0.44} ${h1 * 0.72} L${w1 * 0.30} ${h1 * 0.69}Z" fill="#fff" stroke="${ink}" stroke-width="6.5"/>
    <path d="M${w1 * 0.77} ${h1 * 0.60} L${w1 * 0.57} ${h1 * 0.64} L${w1 * 0.60} ${h1 * 0.72} L${w1 * 0.74} ${h1 * 0.69}Z" fill="#fff" stroke="${ink}" stroke-width="6.5"/>
    <circle cx="${w1 * 0.40}" cy="${h1 * 0.67}" r="6" fill="${red}"/>
    <circle cx="${w1 * 0.64}" cy="${h1 * 0.67}" r="6" fill="${red}"/>
    <path d="M${w1 * 0.50} ${h1 * 0.74} L${w1 * 0.48} ${h1 * 0.80} M${w1 * 0.45} ${h1 * 0.86} H${w1 * 0.59}" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`
  );

  // Panel 3 (HUGE CENTER IMPACT): Colliding katana blades + crimson shockwave + rock shards!
  const { w: w2, h: h2 } = panelSize(order[2].pts, 1250);
  const cx2 = w2 * 0.50, cy2 = h2 * 0.50;
  const p2 = svgWrap(w2, h2,
    dotPattern('sh2d', '#ffffff', 9, 1.8, 'none', 45),
    `<rect width="${w2}" height="${h2}" fill="${ink}"/>
    <rect width="${w2}" height="${h2}" fill="url(#sh2d)" opacity="0.16"/>
    ${focusWedges(cx2, cy2, w2 * 0.16, w2 * 0.85, 72, 'sh2fw', '#ffffff', 0.032, 0.94)}
    <circle cx="${cx2}" cy="${cy2}" r="${h2 * 0.34}" fill="none" stroke="${red}" stroke-width="24"/>
    ${starburst(cx2, cy2, h2 * 0.14, w2 * 0.46, 18, '#ffffff', 0.18)}
    <!-- Sweeping colliding energy arcs -->
    <path d="M${w2 * 0.04} ${h2 * 0.14} Q${w2 * 0.42} ${h2 * 0.18} ${cx2 + 60} ${cy2 + 20} Q${w2 * 0.34} ${h2 * 0.34} ${w2 * 0.04} ${h2 * 0.34}Z" fill="#ffffff" stroke="${ink}" stroke-width="6"/>
    <path d="M${w2 * 0.96} ${h2 * 0.86} Q${w2 * 0.58} ${h2 * 0.82} ${cx2 - 60} ${cy2 - 20} Q${w2 * 0.66} ${h2 * 0.66} ${w2 * 0.96} ${h2 * 0.66}Z" fill="${red}" stroke="#ffffff" stroke-width="6"/>
    <!-- Flying debris -->
    <polygon points="${w2 * 0.18},${h2 * 0.66} ${w2 * 0.25},${h2 * 0.58} ${w2 * 0.30},${h2 * 0.72}" fill="${ink}" stroke="#fff" stroke-width="3"/>
    <polygon points="${w2 * 0.78},${h2 * 0.24} ${w2 * 0.86},${h2 * 0.18} ${w2 * 0.84},${h2 * 0.34}" fill="${ink}" stroke="#fff" stroke-width="3"/>
    <polygon points="${w2 * 0.28},${h2 * 0.84} ${w2 * 0.34},${h2 * 0.78} ${w2 * 0.38},${h2 * 0.88}" fill="${red}"/>
    <circle cx="${cx2}" cy="${cy2}" r="${h2 * 0.11}" fill="#ffffff"/>`
  );

  // Panel 4 (bottom-right): Determined warrior grin + jagged focus lines
  const { w: w3, h: h3 } = panelSize(order[3].pts, 900);
  const p3 = svgWrap(w3, h3, '',
    `<rect width="${w3}" height="${h3}" fill="#ffffff"/>
    ${focusWedges(w3 * 0.5, h3 * 0.58, w3 * 0.28, w3 * 0.84, 54, 'sh3fw', ink, 0.025, 0.85)}
    <path d="M${w3 * 0.14} ${h3 * 0.24} H${w3 * 0.86} L${w3 * 0.76} ${h3 * 0.88} L${w3 * 0.50} ${h3 * 1.0} L${w3 * 0.24} ${h3 * 0.88}Z" fill="#fff" stroke="${ink}" stroke-width="7"/>
    <!-- Shadowed hair bangs -->
    <path d="M${w3 * 0.12} ${h3 * 0.20} H${w3 * 0.88} L${w3 * 0.82} ${h3 * 0.38} L${w3 * 0.68} ${h3 * 0.28} L${w3 * 0.50} ${h3 * 0.44} L${w3 * 0.32} ${h3 * 0.28} L${w3 * 0.18} ${h3 * 0.38}Z" fill="${ink}"/>
    <polygon points="${w3 * 0.23},${h3 * 0.45} ${w3 * 0.46},${h3 * 0.50} ${w3 * 0.42},${h3 * 0.58} ${w3 * 0.25},${h3 * 0.54}" fill="${ink}"/>
    <polygon points="${w3 * 0.77},${h3 * 0.45} ${w3 * 0.54},${h3 * 0.50} ${w3 * 0.58},${h3 * 0.58} ${w3 * 0.75},${h3 * 0.54}" fill="${ink}"/>
    <circle cx="${w3 * 0.38}" cy="${h3 * 0.52}" r="6.5" fill="#fff"/>
    <circle cx="${w3 * 0.62}" cy="${h3 * 0.52}" r="6.5" fill="#fff"/>
    <path d="M${w3 * 0.33} ${h3 * 0.77} Q${w3 * 0.54} ${h3 * 0.85} ${w3 * 0.70} ${h3 * 0.70} Q${w3 * 0.57} ${h3 * 0.91} ${w3 * 0.33} ${h3 * 0.77}Z" fill="#fff" stroke="${ink}" stroke-width="6"/>`
  );

  // Panel 5 (bottom-left): Iconic heroic silhouette atop fractured cliff against crimson dawn
  const { w: w4, h: h4 } = panelSize(order[4].pts, 900);
  const p4 = svgWrap(w4, h4,
    `<linearGradient id="sh4sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#141418"/><stop offset="56%" stop-color="${red}"/><stop offset="100%" stop-color="#ffebd1"/></linearGradient>`,
    `<rect width="${w4}" height="${h4}" fill="url(#sh4sky)"/>
    <circle cx="${w4 * 0.50}" cy="${h4 * 0.54}" r="${w4 * 0.34}" fill="#fff" opacity="0.88"/>
    <path d="M${w4 * 0.12} ${h4} L${w4 * 0.28} ${h4 * 0.76} H${w4 * 0.74} L${w4 * 0.90} ${h4}Z" fill="${ink}"/>
    <!-- Warrior silhouette with spiky hair, billowing scarf & katana -->
    <g fill="${ink}">
      <path d="M${w4 * 0.44} ${h4 * 0.40} L${w4 * 0.42} ${h4 * 0.33} L${w4 * 0.47} ${h4 * 0.35} L${w4 * 0.50} ${h4 * 0.30} L${w4 * 0.53} ${h4 * 0.35} L${w4 * 0.59} ${h4 * 0.34} L${w4 * 0.56} ${h4 * 0.42}Z"/>
      <path d="M${w4 * 0.43} ${h4 * 0.44} H${w4 * 0.57} L${w4 * 0.62} ${h4 * 0.62} L${w4 * 0.58} ${h4 * 0.77} H${w4 * 0.52} L${w4 * 0.50} ${h4 * 0.63} L${w4 * 0.47} ${h4 * 0.77} H${w4 * 0.41} L${w4 * 0.38} ${h4 * 0.62}Z"/>
      <!-- Sweeping scarf -->
      <path d="M${w4 * 0.45} ${h4 * 0.44} C${w4 * 0.24} ${h4 * 0.36}, ${w4 * 0.12} ${h4 * 0.50}, ${w4 * 0.02} ${h4 * 0.46} L${w4 * 0.05} ${h4 * 0.58} C${w4 * 0.18} ${h4 * 0.58}, ${w4 * 0.30} ${h4 * 0.48}, ${w4 * 0.48} ${h4 * 0.50}Z"/>
      <!-- Katana over shoulder -->
      <polygon points="${w4 * 0.55},${h4 * 0.50} ${w4 * 0.92},${h4 * 0.24} ${w4 * 0.95},${h4 * 0.28} ${w4 * 0.58},${h4 * 0.54}"/>
    </g>`
  );

  const assets = await Promise.all([
    svgAsset(p0, w0, h0), svgAsset(p1, w1, h1), svgAsset(p2, w2, h2), svgAsset(p3, w3, h3), svgAsset(p4, w4, h4),
  ]);
  assets.forEach((a, i) => {
    const id = `sh90_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'sfx', c(0).x + c(0).w * 0.66, c(0).y + c(0).h * 0.34, 'ZAKK!', { rot: -14, fill: '#ffffff', ink, size: 32 });
  addItem(pg, F, 'speech', c(1).x + c(1).w * 0.50, c(1).y + 34, "You're *too slow*.", { fill: '#ffffff', ink, size: 10, tail: { x: c(1).x + c(1).w * 0.50, y: c(1).y + c(1).h * 0.44 } });
  addItem(pg, F, 'sfx', c(2).x + c(2).w * 0.50, c(2).y + c(2).h * 0.84, 'SHING!!', { rot: -8, fill: red, ink: '#ffffff', size: 48 });
  addItem(pg, F, 'shout', c(3).x + c(3).w * 0.50, c(3).y + 36, 'NOT EVEN CLOSE!', { fill: '#ffffff', ink, size: 10, tail: { x: c(3).x + c(3).w * 0.50, y: c(3).y + c(3).h * 0.42 } });
  addItem(pg, F, 'caption', c(4).x + c(4).w * 0.50, c(4).y + c(4).h - 26, 'Round two starts *now*.', { fill: '#ffffff', ink, size: 10 });
  return p;
}

/* ---------- 7. 2010s–Present Digital Webtoon: "Neon Lanterns" ---------- */

async function buildWebtoonModern() {
  const F = C.FORMATS.webtoon;
  const p = C.newProject('webtoon', 'ltr');
  p.title = 'Neon Lanterns';
  p.paper = '#070b16';
  p.gutter = 110;
  p.border = 0;
  const pg = p.pages[0];
  pg.layout = 'scroll';
  pg.panels = C.layoutPanels('scroll', F, { gutter: p.gutter });
  const order = C.panelOrder(pg.panels, 'ltr');

  // Frame 1: Luminous sky-bridge + floating amber lanterns + lit skyline towers
  const { w: w0, h: h0 } = panelSize(order[0].pts, 1100);
  const r0 = C.rng('wt-lanterns');
  let lanterns = '';
  for (let i = 0; i < 24; i++) {
    const lx = w0 * (0.06 + r0() * 0.88);
    const ly = h0 * (0.08 + r0() * 0.52);
    const ls = 10 + r0() * 22;
    lanterns += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${(ls * 2.1).toFixed(1)}" fill="#fbbf24" opacity="${(0.10 + r0() * 0.14).toFixed(2)}"/>`;
    lanterns += `<rect x="${(lx - ls * 0.55).toFixed(1)}" y="${(ly - ls * 0.72).toFixed(1)}" width="${(ls * 1.1).toFixed(1)}" height="${(ls * 1.44).toFixed(1)}" rx="${(ls * 0.35).toFixed(1)}" fill="#fde68a"/>`;
    lanterns += `<rect x="${(lx - ls * 0.42).toFixed(1)}" y="${(ly - ls * 0.2).toFixed(1)}" width="${(ls * 0.84).toFixed(1)}" height="${(ls * 0.85).toFixed(1)}" rx="${(ls * 0.2).toFixed(1)}" fill="#fb923c" opacity="0.65"/>`;
  }
  let wtWins = '';
  const towers = [[0.04, 0.44, 0.15], [0.23, 0.38, 0.13], [0.66, 0.36, 0.16], [0.85, 0.46, 0.13]];
  towers.forEach(([fx, fy, fw]) => {
    const tx = fx * w0, ty = fy * h0, tw = fw * w0;
    for (let y = ty + 22; y < h0 * 0.76; y += 26) {
      for (let x = tx + 14; x < tx + tw - 22; x += 22) {
        if (r0() < 0.45) continue;
        wtWins += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="10" height="14" fill="${r0() < 0.65 ? '#fde68a' : '#38bdf8'}" opacity="0.72"/>`;
      }
    }
  });
  const p0 = svgWrap(w0, h0,
    `<linearGradient id="wt0sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0b1026"/><stop offset="48%" stop-color="#1e1b4b"/><stop offset="78%" stop-color="#0e7490"/><stop offset="100%" stop-color="#082f49"/></linearGradient>
    <linearGradient id="wt0water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0c4a6e"/><stop offset="100%" stop-color="#040812"/></linearGradient>`,
    `<rect width="${w0}" height="${h0}" fill="url(#wt0sky)"/>
    ${starField(w0, h0 * 0.65, 65, 'wt0st', '#bae6fd', 2.4, 8)}
    <path d="M0 ${h0 * 0.24} Q${w0 * 0.32} ${h0 * 0.08} ${w0 * 0.68} ${h0 * 0.22} T${w0} ${h0 * 0.14} V${h0 * 0.34} Q${w0 * 0.68} ${h0 * 0.42} ${w0 * 0.32} ${h0 * 0.26} T0 ${h0 * 0.36}Z" fill="#22d3ee" opacity="0.22"/>
    ${lanterns}
    <g fill="#0c1428">${towers.map(([fx, fy, fw]) => `<rect x="${fx * w0}" y="${fy * h0}" width="${fw * w0}" height="${h0 * 0.78 - fy * h0}"/>`).join('')}</g>
    ${wtWins}
    <path d="M0 ${h0 * 0.72} H${w0}" stroke="#38bdf8" stroke-width="8"/>
    <path d="M0 ${h0 * 0.72} Q${w0 * 0.50} ${h0 * 0.54} ${w0} ${h0 * 0.72}" fill="none" stroke="#fbbf24" stroke-width="4" opacity="0.8"/>
    <line x1="0" y1="${h0 * 0.70}" x2="${w0}" y2="${h0 * 0.70}" stroke="#f43f5e" stroke-width="6" opacity="0.85"/>
    <rect y="${h0 * 0.78}" width="${w0}" height="${h0 * 0.22}" fill="url(#wt0water)"/>
    <g opacity="0.48">
      <rect x="${w0 * 0.18}" y="${h0 * 0.82}" width="${w0 * 0.22}" height="10" rx="5" fill="#fbbf24"/>
      <rect x="${w0 * 0.58}" y="${h0 * 0.85}" width="${w0 * 0.28}" height="10" rx="5" fill="#38bdf8"/>
      <rect x="${w0 * 0.32}" y="${h0 * 0.90}" width="${w0 * 0.36}" height="8" rx="4" fill="#f43f5e"/>
    </g>`
  );

  // Frame 2: Expressive modern anime bust portrait with warm golden / cool cyan dual rim lighting!
  const { w: w1, h: h1 } = panelSize(order[1].pts, 1100);
  const p1 = svgWrap(w1, h1,
    `<linearGradient id="wt1bg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#451a03"/><stop offset="48%" stop-color="#0f172a"/><stop offset="100%" stop-color="#083344"/></linearGradient>
    <radialGradient id="wt1orb" cx="50%" cy="80%" r="42%"><stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#f59e0b" stop-opacity="0.72"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0"/></radialGradient>`,
    `<rect width="${w1}" height="${h1}" fill="url(#wt1bg)"/>
    <rect width="${w1}" height="${h1}" fill="url(#wt1orb)"/>
    <circle cx="${w1 * 0.18}" cy="${h1 * 0.28}" r="42" fill="#fbbf24" opacity="0.22"/>
    <circle cx="${w1 * 0.84}" cy="${h1 * 0.26}" r="54" fill="#22d3ee" opacity="0.22"/>
    <!-- Tech jacket shoulders & collar -->
    <path d="M${w1 * 0.16} ${h1} C${w1 * 0.24} ${h1 * 0.72}, ${w1 * 0.36} ${h1 * 0.68}, ${w1 * 0.50} ${h1 * 0.68} C${w1 * 0.64} ${h1 * 0.68}, ${w1 * 0.76} ${h1 * 0.72}, ${w1 * 0.84} ${h1}Z" fill="#172038"/>
    <path d="M${w1 * 0.24} ${h1 * 0.84} Q${w1 * 0.30} ${h1 * 0.70} ${w1 * 0.48} ${h1 * 0.70}" fill="none" stroke="#fbbf24" stroke-width="6" opacity="0.82"/>
    <path d="M${w1 * 0.76} ${h1 * 0.84} Q${w1 * 0.70} ${h1 * 0.70} ${w1 * 0.52} ${h1 * 0.70}" fill="none" stroke="#22d3ee" stroke-width="6" opacity="0.82"/>
    <!-- Graceful neck -->
    <path d="M${w1 * 0.44} ${h1 * 0.60} V${h1 * 0.70} H${w1 * 0.56} V${h1 * 0.60}Z" fill="#dfb69b"/>
    <!-- Sculpted oval face -->
    <path d="M${w1 * 0.33} ${h1 * 0.36} C${w1 * 0.32} ${h1 * 0.56}, ${w1 * 0.40} ${h1 * 0.66}, ${w1 * 0.50} ${h1 * 0.68} C${w1 * 0.60} ${h1 * 0.66}, ${w1 * 0.68} ${h1 * 0.56}, ${w1 * 0.67} ${h1 * 0.36}Z" fill="#f3d2bc"/>
    <!-- Dual rim lights -->
    <path d="M${w1 * 0.33} ${h1 * 0.38} C${w1 * 0.33} ${h1 * 0.56}, ${w1 * 0.40} ${h1 * 0.65}, ${w1 * 0.48} ${h1 * 0.67}" fill="none" stroke="#fde68a" stroke-width="8" opacity="0.78"/>
    <path d="M${w1 * 0.67} ${h1 * 0.38} C${w1 * 0.67} ${h1 * 0.56}, ${w1 * 0.60} ${h1 * 0.65}, ${w1 * 0.52} ${h1 * 0.67}" fill="none" stroke="#38bdf8" stroke-width="8" opacity="0.78"/>
    <!-- Layered glossy anime hair framing eyes cleanly -->
    <path d="M${w1 * 0.25} ${h1 * 0.48} C${w1 * 0.24} ${h1 * 0.14}, ${w1 * 0.40} ${h1 * 0.12}, ${w1 * 0.50} ${h1 * 0.12} C${w1 * 0.62} ${h1 * 0.12}, ${w1 * 0.76} ${h1 * 0.16}, ${w1 * 0.75} ${h1 * 0.48} L${w1 * 0.67} ${h1 * 0.32} L${w1 * 0.59} ${h1 * 0.39} L${w1 * 0.50} ${h1 * 0.29} L${w1 * 0.41} ${h1 * 0.39} L${w1 * 0.33} ${h1 * 0.32}Z" fill="#13192e"/>
    <!-- Expressive luminous amber eyes with upper lashes & brows -->
    <path d="M${w1 * 0.36} ${h1 * 0.42} Q${w1 * 0.41} ${h1 * 0.39} ${w1 * 0.46} ${h1 * 0.42}" fill="none" stroke="#13192e" stroke-width="4" stroke-linecap="round"/>
    <path d="M${w1 * 0.54} ${h1 * 0.42} Q${w1 * 0.59} ${h1 * 0.39} ${w1 * 0.64} ${h1 * 0.42}" fill="none" stroke="#13192e" stroke-width="4" stroke-linecap="round"/>
    <path d="M${w1 * 0.36} ${h1 * 0.48} Q${w1 * 0.41} ${h1 * 0.43} ${w1 * 0.465} ${h1 * 0.48}" fill="none" stroke="#13192e" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="${w1 * 0.415}" cy="${h1 * 0.495}" rx="15" ry="17" fill="#f59e0b" stroke="#13192e" stroke-width="3"/>
    <circle cx="${w1 * 0.415}" cy="${h1 * 0.50}" r="7.5" fill="#111827"/>
    <circle cx="${w1 * 0.44}" cy="${h1 * 0.46}" r="5.5" fill="#fff"/>
    <path d="M${w1 * 0.535} ${h1 * 0.48} Q${w1 * 0.59} ${h1 * 0.43} ${w1 * 0.64} ${h1 * 0.48}" fill="none" stroke="#13192e" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="${w1 * 0.585}" cy="${h1 * 0.495}" rx="15" ry="17" fill="#f59e0b" stroke="#13192e" stroke-width="3"/>
    <circle cx="${w1 * 0.585}" cy="${h1 * 0.50}" r="7.5" fill="#111827"/>
    <circle cx="${w1 * 0.61}" cy="${h1 * 0.46}" r="5.5" fill="#fff"/>
    <!-- Subtle nose & soft smile -->
    <circle cx="${w1 * 0.50}" cy="${h1 * 0.555}" r="2.2" fill="#8f6349"/>
    <path d="M${w1 * 0.46} ${h1 * 0.605} Q${w1 * 0.50} ${h1 * 0.63} ${w1 * 0.54} ${h1 * 0.605}" fill="none" stroke="#7c4f39" stroke-width="3.5" stroke-linecap="round"/>
    <!-- Radiant floating compass orb -->
    <circle cx="${w1 * 0.50}" cy="${h1 * 0.80}" r="56" fill="#fde68a" opacity="0.32"/>
    <circle cx="${w1 * 0.50}" cy="${h1 * 0.80}" r="30" fill="#fef9c3" stroke="#f59e0b" stroke-width="5"/>
    <circle cx="${w1 * 0.50}" cy="${h1 * 0.80}" r="14" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="6 4"/>`
  );

  // Frame 3: Majestic curved luminous spirit sky-whale + flanking lit towers + balcony observer
  const { w: w2, h: h2 } = panelSize(order[2].pts, 1100);
  const p2 = svgWrap(w2, h2,
    `<linearGradient id="wt2sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#050814"/><stop offset="45%" stop-color="#0e7490"/><stop offset="78%" stop-color="#312e81"/><stop offset="100%" stop-color="#020617"/></linearGradient>
    <linearGradient id="wt2whale" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#fde68a"/></linearGradient>`,
    `<rect width="${w2}" height="${h2}" fill="url(#wt2sky)"/>
    ${starField(w2, h2 * 0.85, 80, 'wt2st', '#e0f2fe', 2.8, 12)}
    <path d="M0 ${h2 * 0.34} Q${w2 * 0.32} ${h2 * 0.14} ${w2 * 0.68} ${h2 * 0.30} T${w2} ${h2 * 0.22}" fill="none" stroke="#6ee7b7" stroke-width="52" opacity="0.16"/>
    <!-- Flanking glass towers -->
    <rect x="0" y="${h2 * 0.30}" width="${w2 * 0.16}" height="${h2 * 0.70}" fill="#070d1f"/>
    <rect x="${w2 * 0.84}" y="${h2 * 0.24}" width="${w2 * 0.16}" height="${h2 * 0.76}" fill="#070d1f"/>
    <!-- Majestic organic Spirit Humpback Whale -->
    <g transform="translate(${w2 * 0.50}, ${h2 * 0.38}) rotate(-18)">
      <!-- Ethereal stardust glow behind -->
      <ellipse cx="0" cy="0" rx="280" ry="85" fill="#38bdf8" opacity="0.16"/>
      <!-- Graceful curved body -->
      <path d="M-240 24 C-200 -68, -40 -105, 110 -44 C180 -16, 224 12, 260 20 C210 42, 120 62, -10 56 C-120 52, -198 54, -240 24Z" fill="url(#wt2whale)" opacity="0.96"/>
      <!-- Glowing pleated belly grooves -->
      <path d="M-196 34 C-110 52, -10 52, 90 36 M-176 42 C-96 58, 0 58, 78 44" fill="none" stroke="#fff" stroke-width="3" opacity="0.55"/>
      <!-- Pectoral fin -->
      <path d="M-60 32 C-30 112, -108 148, -148 164 C-102 104, -92 64, -92 36Z" fill="#fde68a" opacity="0.88"/>
      <!-- Tail fluke -->
      <path d="M248 18 C294 -40, 342 -58, 340 -18 C306 8, 314 26, 336 62 C298 68, 276 46, 248 26Z" fill="#a5f3fc"/>
      <!-- Spirit constellations -->
      <circle cx="-120" cy="-12" r="7" fill="#fff"/>
      <circle cx="-68" cy="-32" r="6" fill="#fff"/>
      <circle cx="-16" cy="-24" r="8" fill="#fff"/>
      <circle cx="48" cy="-10" r="6" fill="#fff"/>
      <circle cx="116" cy="4" r="5" fill="#fff"/>
    </g>
    <!-- Glowing rooftop balcony & real hooded observer silhouette -->
    <rect x="${w2 * 0.34}" y="${h2 * 0.88}" width="${w2 * 0.32}" height="${h2 * 0.12}" fill="#060913"/>
    <line x1="${w2 * 0.34}" y1="${h2 * 0.88}" x2="${w2 * 0.66}" y2="${h2 * 0.88}" stroke="#38bdf8" stroke-width="4.5"/>
    <g fill="#03050a" stroke="#38bdf8" stroke-width="1.6" stroke-opacity="0.45">
      <circle cx="${w2 * 0.50}" cy="${h2 * 0.785}" r="14"/>
      <path d="M${w2 * 0.46} ${h2 * 0.815} Q${w2 * 0.50} ${h2 * 0.80} ${w2 * 0.54} ${h2 * 0.815} L${w2 * 0.56} ${h2 * 0.89} H${w2 * 0.44}Z"/>
    </g>`
  );

  const assets = await Promise.all([svgAsset(p0, w0, h0), svgAsset(p1, w1, h1), svgAsset(p2, w2, h2)]);
  assets.forEach((a, i) => {
    const id = `wt_${i}`;
    p.assets[id] = { ...a, name: 'preset' };
    order[i].art = { ...C.coverFit(a.w, a.h, order[i].pts), asset: id };
  });

  const c = (i) => C.bbox(order[i].pts);
  addItem(pg, F, 'caption', c(0).x + c(0).w * 0.50, c(0).y + 74, 'Every autumn, the sky forgets gravity.', { fill: '#fef3c7', ink: '#0f172a', size: 24 });
  addItem(pg, F, 'speech', c(1).x + c(1).w * 0.50, c(1).y + 82, 'You see it too, *don’t you?*', { fill: '#f0f9ff', ink: '#0f172a', size: 24, tail: { x: c(1).x + c(1).w * 0.50, y: c(1).y + c(1).h * 0.34 } });
  // Place whisper cleanly near the balcony observer so the tail NEVER crosses the whale!
  addItem(pg, F, 'whisper', c(2).x + c(2).w * 0.50, c(2).y + c(2).h * 0.67, 'Then let’s follow it *up*.', { fill: '#ecfeff', ink: '#0f172a', size: 24, tail: { x: c(2).x + c(2).w * 0.50, y: c(2).y + c(2).h * 0.77 } });
  return p;
}

const BUILDERS = {
  'golden-1940s': buildGolden1940s,
  'noir-1950s': buildNoir1950s,
  'strip-1950s': buildStrip1950s,
  'silver-1960s': buildSilver1960s,
  'manga-1970s': buildManga1970s,
  'shonen-1990s': buildShonen1990s,
  'webtoon-modern': buildWebtoonModern,
};

export async function buildPreset(id = DEFAULT_PRESET_ID) {
  const fn = BUILDERS[id] || BUILDERS[DEFAULT_PRESET_ID];
  const project = await fn();
  return C.validateProject(JSON.parse(JSON.stringify(project)));
}
