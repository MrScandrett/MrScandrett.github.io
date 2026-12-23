/* Stage Mapper sources: everything a surface can show.
 * Generators and scene looks draw themselves into their own canvas each frame;
 * media sources wrap a student's image, video or camera. */

import { circularLooks } from './circles.mjs';
import { scenicLooks } from './scenes.mjs';
import { newsiesLooks } from './newsies.mjs';
import { holidayLooks } from './holiday.mjs';
import { letteringKind } from './lettering.mjs';
import { patternLooks } from './patterns.mjs';

const TAU = Math.PI * 2;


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

  ...scenicLooks,
  ...patternLooks,
  ...circularLooks,
};

export const SOURCE_W = 1024, SOURCE_H = 576;

/* One live source: a canvas the renderer uploads, plus its params. */
export function createSource(id, kind, params = {}, doc = document) {
  const def = KINDS[kind];
  const canvas = doc.createElement('canvas');
  canvas.width = def?.square ? SOURCE_H : SOURCE_W; canvas.height = SOURCE_H;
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
  if (src.media) return false;
  const def = KINDS[src.kind];
  if (!def) return false;
  if (def.fps) t = Math.floor(t * def.fps) / def.fps;
  if (src.last === t && !src.dirty) return false;
  if (def.still && src.drawnOnce && !src.dirty) return false;
  src.last = t;
  const ready = def.draw(src.canvas.getContext('2d'), src.canvas.width, src.canvas.height, t, src.params, src.st);
  src.drawnOnce = ready !== false; src.dirty = false; src.rev++;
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
