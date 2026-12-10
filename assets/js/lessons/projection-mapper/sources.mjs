/* Stage Mapper sources: everything a surface can show.
 * Generators and scene looks draw themselves into their own canvas each frame;
 * media sources wrap a student's image, video or camera. */

import { newsiesLooks } from './newsies.mjs';
import { holidayLooks } from './holiday.mjs';
import { letteringKind } from './lettering.mjs';

const TAU = Math.PI * 2;
const noise = () => globalThis.SimKit?.noise;

/* Lettering sources: each is its own source, so a show can hold several title cards at once. */
const LETTERING = 'Lettering · type your own';
export const letteringLooks = {
  lettering: letteringKind('Title lettering', { top: 'A', title: 'Christmas|Carol', sub: '', credit: 'stack' }, LETTERING),
  lettering2: letteringKind('Title lettering 2', { title: 'Act|One', ornament: 'flourish', style: 'goldleaf', font: 'roman', initial: 0, bg: 'velvet' }, LETTERING),
  twasTitle: letteringKind("'Twas the Night: title", {
    top: "'Twas the Night", title: 'Before|Christmas', sub: 'A Christmas Eve Story', bg: 'midnight', snow: 0.4, credit: 'stack',
  }, LETTERING),
  twasEnd: letteringKind("'Twas the Night: finale", {
    title: 'Merry Christmas|to All', sub: 'and to all a good night!', style: 'goldleaf', font: 'swash', ornament: 'star', bg: 'midnight', snow: 0.5, initial: 0,
  }, LETTERING),
  nativityVerse: letteringKind('Nativity: Glory to God', {
    title: 'Glory to God|in the Highest', sub: 'and on earth peace, good will toward men', font: 'roman', style: 'goldleaf', ornament: 'star', bg: 'midnight', initial: 0, size: 0.17, trim: '#f6d77a',
  }, LETTERING),
  nutTitle: letteringKind('Nutcracker: title', {
    top: 'The', title: 'Nutcracker', sub: 'A Christmas Ballet', font: 'swash', fill: '#b0127a', trim: '#f2c14e', bg: 'plum', ornament: 'flourish', snow: 0.25, credit: 'stack',
  }, LETTERING),
};

/* Each kind: label, group, params [{ key, label, type: range|color|text|select, min, max, step, options, def }],
 * draw(ctx, w, h, t, p, st) where st is per-source scratch state. */
export const KINDS = {
  ...letteringLooks,
  ...holidayLooks,
  ...newsiesLooks,
  black: {
    label: 'Black', group: 'Generators', icon: '■', still: true,
    draw(ctx, w, h) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); },
  },
  testcard: {
    label: 'Test card', group: 'Generators', icon: '◎',
    draw(ctx, w, h, t) {
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, w, h);
      const step = h / 8;
      ctx.strokeStyle = '#777'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = (w / 2) % step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 0; y <= h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      const bars = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f'];
      const bw = w * 0.5 / bars.length;
      bars.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(w * 0.25 + i * bw, h * 0.32, bw, h * 0.18); });
      const g = ctx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
      g.addColorStop(0, '#000'); g.addColorStop(1, '#fff');
      ctx.fillStyle = g; ctx.fillRect(w * 0.25, h * 0.5, w * 0.5, h * 0.1);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.42, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 2 - 30, h / 2); ctx.lineTo(w / 2 + 30, h / 2); ctx.moveTo(w / 2, h / 2 - 30); ctx.lineTo(w / 2, h / 2 + 30); ctx.stroke();
      ctx.strokeStyle = '#59c8d8'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
      for (const [x, y] of [[0, 0], [w, 0], [w, h], [0, h]]) {
        ctx.beginPath(); ctx.arc(x, y, h * 0.12, 0, TAU); ctx.strokeStyle = '#f0b448'; ctx.lineWidth = 6; ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ctx.font = `700 ${h * 0.06}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('TOP', w / 2, h * 0.1);
      ctx.fillText('L', w * 0.06, h / 2); ctx.fillText('R', w * 0.94, h / 2);
      ctx.font = `600 ${h * 0.045}px ui-monospace, monospace`;
      const s = Math.floor(t);
      ctx.fillText(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`, w / 2, h * 0.72);
      const sweep = (t * 0.25 % 1) * w;
      ctx.fillStyle = 'rgba(240,180,72,0.6)'; ctx.fillRect(sweep, h * 0.78, 8, h * 0.08);
    },
  },
  grid: {
    label: 'Grid', group: 'Generators', icon: '#', still: true,
    params: [{ key: 'cells', label: 'Cells across', type: 'range', min: 2, max: 32, step: 1, def: 12 }, { key: 'color', label: 'Line color', type: 'color', def: '#ffffff' }],
    draw(ctx, w, h, t, p) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const n = p.cells, sx = w / n, ny = Math.max(1, Math.round(h / sx)), sy = h / ny;
      ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i <= n; i++) { const x = Math.min(w - 1.5, Math.max(1.5, i * sx)); ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let j = 0; j <= ny; j++) { const y = Math.min(h - 1.5, Math.max(1.5, j * sy)); ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    },
  },
  solid: {
    label: 'Solid color', group: 'Generators', icon: '●', still: true,
    params: [{ key: 'color', label: 'Color', type: 'color', def: '#ffffff' }],
    draw(ctx, w, h, t, p) { ctx.fillStyle = p.color; ctx.fillRect(0, 0, w, h); },
  },
  colorwash: {
    label: 'Color wash', group: 'Generators', icon: '◐',
    params: [{ key: 'speed', label: 'Speed', type: 'range', min: 0, max: 2, step: 0.05, def: 0.3 }],
    draw(ctx, w, h, t, p) {
      const a = t * p.speed;
      const g = ctx.createLinearGradient(0, 0, w, h);
      for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `hsl(${(a * 60 + i * 90) % 360} 90% 55%)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const r = ctx.createRadialGradient(w * (0.5 + 0.25 * Math.cos(a)), h * (0.5 + 0.25 * Math.sin(a * 1.3)), 0, w / 2, h / 2, w * 0.6);
      r.addColorStop(0, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = r; ctx.fillRect(0, 0, w, h);
    },
  },
  lines: {
    label: 'Line sweep', group: 'Generators', icon: '≡',
    params: [{ key: 'count', label: 'Lines', type: 'range', min: 1, max: 24, step: 1, def: 6 }, { key: 'speed', label: 'Speed', type: 'range', min: -2, max: 2, step: 0.05, def: 0.4 }, { key: 'color', label: 'Color', type: 'color', def: '#59c8d8' }],
    draw(ctx, w, h, t, p) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const gap = w / p.count, off = ((t * p.speed * gap) % gap + gap) % gap;
      ctx.fillStyle = p.color;
      for (let x = off - gap; x < w; x += gap) ctx.fillRect(x, 0, gap * 0.18, h);
    },
  },
  text: {
    label: 'Text', group: 'Generators', icon: 'T', still: true,
    params: [{ key: 'text', label: 'Words', type: 'text', def: 'ACT ONE' }, { key: 'color', label: 'Color', type: 'color', def: '#f4efe4' }, { key: 'size', label: 'Size', type: 'range', min: 0.05, max: 0.6, step: 0.01, def: 0.25 }],
    draw(ctx, w, h, t, p) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = p.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let size = h * p.size;
      ctx.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
      const width = ctx.measureText(p.text).width;
      if (width > w * 0.92) { size *= (w * 0.92) / width; ctx.font = `800 ${size}px Georgia, 'Times New Roman', serif`; }
      ctx.fillText(p.text, w / 2, h / 2);
    },
  },
  pulse: {
    label: 'Slow pulse', group: 'Generators', icon: '◉',
    params: [{ key: 'rate', label: 'Pulses per second (max 3)', type: 'range', min: 0.1, max: 3, step: 0.1, def: 0.5 }, { key: 'color', label: 'Color', type: 'color', def: '#ffffff' }],
    draw(ctx, w, h, t, p) {
      const k = 0.5 - 0.5 * Math.cos(t * TAU * Math.min(3, p.rate));
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = k; ctx.fillStyle = p.color; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    },
  },

  /* ── Scene looks for theatre ── */
  nightsky: {
    label: 'Night sky', group: 'Scenes', icon: '☾',
    params: [{ key: 'moon', label: 'Moon in the sky (0 off, 1 on)', type: 'range', min: 0, max: 1, step: 1, def: 0 }],
    draw(ctx, w, h, t, p, st) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#02030c'); g.addColorStop(0.7, '#0b1838'); g.addColorStop(1, '#1d2c55');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      st.stars ||= Array.from({ length: 260 }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, 0.5 + ((i * 31) % 10) / 6, i]);
      for (const [x, y, r, i] of st.stars) {
        const a = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + (i % 7) * 0.15) + i));
        ctx.fillStyle = `rgba(255,255,240,${a * (1 - y * 0.6)})`;
        ctx.fillRect(x * w, y * h * 0.85, r, r);
      }
      if (!p.moon) return;
      const mx = w * 0.78, my = h * 0.24, mr = h * 0.09;
      const glow = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.5);
      glow.addColorStop(0, 'rgba(220,230,255,0.35)'); glow.addColorStop(1, 'rgba(220,230,255,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#eef0ff'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(160,170,200,0.35)';
      for (const [dx, dy, r] of [[-0.3, -0.2, 0.2], [0.25, 0.3, 0.14], [-0.1, 0.4, 0.1]]) { ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, TAU); ctx.fill(); }
    },
  },
  sunset: {
    label: 'Sunset clouds', group: 'Scenes', icon: '☀',
    draw(ctx, w, h, t, p, st) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2b1d4f'); g.addColorStop(0.45, '#c2486b'); g.addColorStop(0.75, '#f39a43'); g.addColorStop(1, '#ffd77a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.86, h * 0.14, 0, TAU); ctx.fill();
      cloudLayer(ctx, w, h, t * 0.02, st, 'rgba(255,190,170,', 0.0, 0.62);
    },
  },
  clouds: {
    label: 'Day sky', group: 'Scenes', icon: '☁',
    draw(ctx, w, h, t, p, st) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#3d7fd1'); g.addColorStop(1, '#b8dcf5');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      cloudLayer(ctx, w, h, t * 0.03, st, 'rgba(255,255,255,', 0.2, 0.9);
    },
  },
  rain: {
    label: 'Rain', group: 'Scenes', icon: '☔',
    draw(ctx, w, h, t, p, st) {
      ctx.fillStyle = '#0d141c'; ctx.fillRect(0, 0, w, h);
      st.drops ||= Array.from({ length: 220 }, (_, i) => [((i * 7919) % 997) / 997, ((i * 6271) % 991) / 991, 0.6 + ((i * 13) % 10) / 12]);
      ctx.strokeStyle = 'rgba(170,200,230,0.55)'; ctx.lineWidth = 2; ctx.beginPath();
      for (const [x0, y0, s] of st.drops) {
        const y = ((y0 + t * 0.9 * s) % 1) * (h + 80) - 40, x = (x0 * w + y * 0.15) % w;
        ctx.moveTo(x, y); ctx.lineTo(x + 6 * s, y + 36 * s);
      }
      ctx.stroke();
    },
  },
  snow: {
    label: 'Snow', group: 'Scenes', icon: '❄',
    draw(ctx, w, h, t, p, st) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#16233a'); g.addColorStop(1, '#3d4f6e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      st.flakes ||= Array.from({ length: 180 }, (_, i) => [((i * 7919) % 997) / 997, ((i * 104729) % 991) / 991, 1.5 + ((i * 17) % 10) / 3]);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [x0, y0, r] of st.flakes) {
        const y = ((y0 + t * 0.03 * r) % 1) * h, x = (x0 * w + Math.sin(t * 0.8 + y0 * 20) * 20 + w) % w;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    },
  },
  fire: {
    label: 'Fire', group: 'Scenes', icon: '🔥',
    draw(ctx, w, h, t, p, st) {
      const FW = 160, FH = 90;
      if (!st.buf) {
        st.buf = new Uint8Array(FW * FH);
        st.small = new OffscreenCanvasOr(FW, FH);
        st.img = st.small.getContext('2d').createImageData(FW, FH);
        st.last = 0; st.seed = 1;
      }
      const rand = () => ((st.seed = (st.seed * 16807) % 2147483647) / 2147483647);
      const steps = Math.min(4, Math.max(0, Math.floor((t - st.last) * 40)));
      if (steps) st.last = t;
      const b = st.buf;
      // Each step, heat rises one row, drifts sideways and cools a little at random.
      for (let s = 0; s < steps; s++) {
        for (let x = 0; x < FW; x++) b[(FH - 1) * FW + x] = 48;
        for (let y = 0; y < FH - 1; y++) {
          for (let x = 0; x < FW; x++) {
            const r = Math.floor(rand() * 6);
            const sx = Math.min(FW - 1, Math.max(0, x + (r % 3) - 1));
            b[y * FW + x] = Math.max(0, b[(y + 1) * FW + sx] - (r >> 1));
          }
        }
      }
      const d = st.img.data;
      for (let i = 0; i < b.length; i++) {
        const v = b[i] / 48;
        const cl = (x) => Math.max(0, Math.min(1, x)) * 255;
        d[i * 4] = cl(v * 2.6); d[i * 4 + 1] = cl(v * 2.6 - 0.9); d[i * 4 + 2] = cl(v * 3 - 2.3); d[i * 4 + 3] = 255;
      }
      st.small.getContext('2d').putImageData(st.img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = 'blur(4px)';
      ctx.drawImage(st.small, 0, 0, w, h);
      ctx.filter = 'none';
    },
  },
  water: {
    label: 'Water light', group: 'Scenes', icon: '≈',
    draw(ctx, w, h, t, p, st) {
      const FW = 128, FH = 72;
      st.small ||= new OffscreenCanvasOr(FW, FH);
      const sctx = st.small.getContext('2d');
      st.img ||= sctx.createImageData(FW, FH);
      const d = st.img.data;
      for (let y = 0; y < FH; y++) {
        for (let x = 0; x < FW; x++) {
          const u = x / 14, v = y / 14;
          let c = 0;
          c += Math.sin(u * 1.7 + t * 1.1 + Math.sin(v * 1.3 + t * 0.7) * 1.5);
          c += Math.sin(v * 2.1 - t * 0.9 + Math.sin(u * 1.1 - t * 0.5) * 1.5);
          c += Math.sin((u + v) * 1.3 + t * 0.6);
          const k = Math.pow(1 - Math.abs(Math.sin(c * 1.2)), 6);
          const i = (y * FW + x) * 4;
          d[i] = 20 + k * 180; d[i + 1] = 70 + k * 185; d[i + 2] = 110 + k * 145; d[i + 3] = 255;
        }
      }
      sctx.putImageData(st.img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(st.small, 0, 0, w, h);
    },
  },
  bricks: {
    label: 'Brick wall', group: 'Scenes', icon: '▦', still: true,
    params: [{ key: 'color', label: 'Brick color', type: 'color', def: '#8a3b26' }],
    draw(ctx, w, h, t, p) {
      ctx.fillStyle = '#3b3530'; ctx.fillRect(0, 0, w, h);
      const bh = h / 14, bw = bh * 2.6;
      for (let r = 0; r * bh < h; r++) {
        for (let c = -1; c * bw < w; c++) {
          const x = c * bw + (r % 2 ? bw / 2 : 0), n = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
          const k = 0.75 + (n - Math.floor(n)) * 0.4;
          ctx.fillStyle = shade(p.color, k);
          ctx.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
        }
      }
      const v = ctx.createRadialGradient(w / 2, h * 0.4, h * 0.1, w / 2, h / 2, w * 0.7);
      v.addColorStop(0, 'rgba(255,220,160,0.18)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  window: {
    label: 'Moonlit window', group: 'Scenes', icon: '⊞',
    draw(ctx, w, h, t) {
      ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, w, h);
      const sway = Math.sin(t * 0.3) * w * 0.02;
      ctx.save(); ctx.translate(w / 2 + sway, h / 2); ctx.transform(1, 0, -0.35, 1, 0, 0);
      const pw = w * 0.11, ph = h * 0.3, gap = w * 0.012;
      ctx.fillStyle = 'rgba(170,195,255,0.85)'; ctx.shadowColor = 'rgba(170,195,255,0.9)'; ctx.shadowBlur = 30;
      for (let i = -1; i <= 0; i++) for (let j = -1; j <= 0; j++) ctx.fillRect(i * (pw + gap) + gap / 2, j * (ph + gap) + gap / 2, pw, ph);
      ctx.restore();
    },
  },
  lightning: {
    label: 'Storm', group: 'Scenes', icon: '⚡',
    draw(ctx, w, h, t, p, st) {
      ctx.fillStyle = '#0b0e16'; ctx.fillRect(0, 0, w, h);
      cloudLayer(ctx, w, h, t * 0.015, st, 'rgba(70,80,105,', 0.05, 0.75);
      // A flash at most every ~4 s (well under the 3-per-second photosensitivity limit).
      const slot = Math.floor(t / 4), phase = t - slot * 4;
      const n = Math.sin(slot * 91.7) * 43758.5453, fires = n - Math.floor(n) > 0.35;
      if (fires && phase < 0.35) {
        const k = phase < 0.08 ? 1 : phase < 0.16 ? 0.25 : phase < 0.24 ? 0.8 : 0.2;
        ctx.fillStyle = `rgba(200,215,255,${0.55 * k})`; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 5; ctx.beginPath();
        let x = w * (0.2 + (n * 10 % 1) * 0.6), y = 0; ctx.moveTo(x, y);
        for (let i = 1; i < 9; i++) { x += Math.sin(slot * 13 + i * 7.1) * w * 0.04; y = (i / 8) * h * 0.75; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    },
  },
};

/* Fallback for browsers without OffscreenCanvas in this realm. */
function OffscreenCanvasOr(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.min(255, Math.round(((n >> s) & 255) * k));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

function cloudLayer(ctx, w, h, drift, st, rgbaPrefix, top, bottom) {
  const N = noise();
  const FW = 96, FH = 54;
  st.cl ||= new OffscreenCanvasOr(FW, FH);
  const c = st.cl.getContext('2d');
  st.cimg ||= c.createImageData(FW, FH);
  const d = st.cimg.data;
  const m = rgbaPrefix.match(/\d+/g).map(Number);
  for (let y = 0; y < FH; y++) {
    const fy = y / FH, band = fy < top || fy > bottom ? 0 : Math.sin(((fy - top) / (bottom - top)) * Math.PI);
    for (let x = 0; x < FW; x++) {
      const v = N ? N.fbm(x / 18 + drift * 20, y / 12, 4) : 0.5 + 0.25 * Math.sin(x / 9 + drift * 20) * Math.cos(y / 7);
      const a = Math.max(0, Math.min(1, (v - 0.45) * 3.2)) * band;
      const i = (y * FW + x) * 4;
      d[i] = m[0]; d[i + 1] = m[1]; d[i + 2] = m[2]; d[i + 3] = a * 255;
    }
  }
  c.putImageData(st.cimg, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(st.cl, 0, 0, w, h);
}

export const SOURCE_W = 1024, SOURCE_H = 576;

/* One live source: a canvas the renderer uploads, plus its params. */
export function createSource(id, kind, params = {}, doc = document) {
  const def = KINDS[kind];
  const canvas = doc.createElement('canvas');
  canvas.width = SOURCE_W; canvas.height = SOURCE_H;
  const p = {};
  for (const q of def?.params || []) p[q.key] = params[q.key] ?? q.def;
  return { id, kind, label: def?.label || kind, canvas, el: canvas, params: p, st: {}, last: -1, drawnOnce: false, rev: 0 };
}

/* Media sources wrap an element that already has pixels. */
export function createMediaSource(id, kind, el, label) {
  return { id, kind, label, el, media: true, params: {}, st: {}, last: -1, rev: 0 };
}

/* Bring a source up to date for time t (seconds); cheap to call twice per frame. */
export function updateSource(src, t) {
  if (src.media || src.last === t) return false;
  const def = KINDS[src.kind];
  if (!def) return false;
  if (def.still && src.drawnOnce && !src.dirty) return false;
  src.last = t;
  def.draw(src.canvas.getContext('2d'), src.canvas.width, src.canvas.height, t, src.params, src.st);
  src.drawnOnce = true; src.dirty = false; src.rev++;
  return true;
}

export function sourceSize(src) {
  const el = src.el;
  if (!el) return [SOURCE_W, SOURCE_H];
  if (el.videoWidth) return [el.videoWidth, el.videoHeight];
  if (el.naturalWidth) return [el.naturalWidth, el.naturalHeight];
  return [el.width || SOURCE_W, el.height || SOURCE_H];
}

export function sourceReady(src) {
  const el = src.el;
  if (!el) return false;
  if (el.tagName === 'VIDEO') return el.readyState >= 2;
  if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0;
  return true;
}
