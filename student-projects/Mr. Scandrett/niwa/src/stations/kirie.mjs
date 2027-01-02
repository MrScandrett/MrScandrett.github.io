/* stations/kirie.mjs: kiri-e (cut paper) then hari-e (pasted paper). A flat picture wants a flat table, so this one is drawn in 2D over the view. */
import { DESIGNS, H, PAPERS, W, cutAlong, inside, startCut, template } from '../cutpaper.mjs';
import { TABLES } from '../level.mjs';
import { rng } from '../materials.mjs';
import { $, button, choice, el, saveFile } from '../ui.mjs';

const K = 2, trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
/* Washi: long pale fibres in dyed pulp. */
const washi = (color, seed) => { const c = el('canvas'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'), r = rng(seed); g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < (seed === 77 ? 420 : 1500); i++) { const x = r() * c.width, y = r() * c.height, a = r() * 7, l = 8 + r() * 34; g.strokeStyle = r() < 0.7 ? `rgba(255,250,235,${(seed === 77 ? 0.015 : 0.05) + r() * (seed === 77 ? 0.06 : 0.2)})` : `rgba(40,20,10,${r() * 0.09})`; g.lineWidth = 0.6 + r() * 1.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 5, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } return c; };
export function createKirie(app) {
  const [tx, ty, tz] = TABLES.kirie, board = el('div', 'board'), canvas = el('canvas'), g = canvas.getContext('2d'); canvas.width = W * K; canvas.height = H * K; canvas.setAttribute('role', 'img'); board.append(canvas); board.hidden = true; $('garden').insertBefore(board, $('marks'));
  const sheets = new Map(), sheet = (i) => { if (!sheets.has(i)) sheets.set(i, washi(i === 'dark' ? '#1d2024' : i === 'mat' ? '#3f5a4c' : PAPERS[i][0], i === 'dark' ? 77 : i === 'mat' ? 5 : 20 + i)); return sheets.get(i); };
  let id = 'fuji', at = 0, cut = null, colors = [], falls = [], knife = null, auto = 0, paint = 0, ui = {}, active = false, dirty = true, big = false;
  const windows = () => DESIGNS[id].windows, done = () => at >= windows().length, lined = () => done() && colors.every((c) => c >= 0);
  function begin(which) { id = which; at = 0; colors = windows().map(() => -1); cut = startCut(windows()[0]); falls = []; auto = 0; big = false; dirty = true; app.say('Trace the white outline with the knife. Any order, any number of strokes.'); ui.draw?.(); }
  /* The finished picture, or the one in progress, at any size. */
  function render(c, { lines = true } = {}) {
    c.save(); c.scale(c.canvas.width / W, c.canvas.height / H); c.drawImage(sheet(lines ? 'mat' : 5), 0, 0, W, H); const ws = windows(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = lines ? 9 : 5; c.shadowOffsetY = lines ? 5 : 2; 
    c.beginPath(); c.rect(5, 5, W - 10, H - 10); ws.forEach((w, i) => { if (i < at) { w.points.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } }); c.save(); c.clip('evenodd'); c.drawImage(sheet('dark'), 0, 0, W, H); c.restore(); c.shadowColor = 'transparent';
    ws.forEach((w, i) => { if (i >= at || colors[i] < 0) return; c.save(); trace(c, w.points); c.clip(); c.drawImage(sheet(colors[i]), 0, 0, W, H); c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 5; c.filter = 'none'; trace(c, w.points); c.stroke(); c.restore(); });
    if (lines && !done()) { const w = ws[at]; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1; ws.slice(at + 1).forEach((o) => { trace(c, o.points); c.stroke(); }); c.setLineDash([5, 4]); c.strokeStyle = '#fffdf4'; c.lineWidth = 2.2; trace(c, w.points); c.stroke(); c.setLineDash([]); c.strokeStyle = '#ff7a55'; c.lineWidth = 3.4; c.beginPath(); cut.dots.forEach(([x, y], i) => { if (!cut.cut[i]) return; const n = cut.dots[(i + 1) % cut.dots.length]; c.moveTo(x, y); if (cut.cut[(i + 1) % cut.dots.length]) c.lineTo(...n); else c.lineTo(x + 0.1, y); }); c.stroke(); }
    for (const f of falls) { c.save(); c.globalAlpha = Math.max(0, 1 - f.t); c.translate(f.c[0], f.c[1] + 260 * f.t * f.t); c.rotate(f.t * 0.9); c.scale(1 + f.t * 0.12, 1 + f.t * 0.12); c.translate(-f.c[0], -f.c[1]); trace(c, f.points); c.clip(); c.drawImage(sheet('dark'), 0, 0, W, H); c.restore(); }
    if (lines && knife && !done()) { c.save(); c.translate(...knife); c.rotate(0.62); c.fillStyle = '#d8dde0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(8, -14); c.lineTo(8, -32); c.lineTo(-3, -32); c.fill(); c.fillStyle = '#8c5a34'; c.beginPath(); c.roundRect(-6, -128, 17, 98, 6); c.fill(); c.fillStyle = '#c98f5e'; c.fillRect(-3, -124, 4, 90); c.restore(); } c.restore();
  }
  function opened() { const w = windows()[at], n = w.points.length; falls.push({ points: w.points, t: 0, c: [w.points.reduce((s, p) => s + p[0], 0) / n, w.points.reduce((s, p) => s + p[1], 0) / n] }); at++; auto = 0; app.audio.paper(0.2); if (done()) { cut = null; knife = null; app.learn('kirie'); app.say('Every window is out, and the sheet is still one piece. Choose a washi and tap a window to paste it behind.'); } else { cut = startCut(windows()[at]); app.say(`Next: ${windows()[at].name}.`); } dirty = true; ui.draw?.(); }
  function paste(i, c) { if (i < 0) return; colors[i] = c; dirty = true; app.audio.paper(0.1); app.learn('harie'); keep(); ui.draw?.(); }
  const keep = () => { if (lined()) { app.state.kirie = { design: id, colors: [...colors] }; app.changed(); hang(); if (!big) { big = true; app.audio.chime([5, 7, 8, 9]); app.say('Finished. It is hanging in the alcove now.'); } } };
  const picture = (scale = 2) => { const c = el('canvas'); c.width = W * scale; c.height = H * scale; render(c.getContext('2d'), { lines: false }); return c; }, hang = () => app.alcove.hang(picture(2));
  const place = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }; let last = null;
  canvas.addEventListener('pointerdown', (e) => { app.audio.wake(); const p = place(e); if (done()) { paste(windows().findIndex((w) => inside(w.points, ...p)), paint); return; } canvas.setPointerCapture(e.pointerId); last = knife = p; slice(p); });
  canvas.addEventListener('pointermove', (e) => { const p = place(e); if (!done()) { knife = p; dirty = true; if (last) slice(p); } }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { last = null; }); canvas.addEventListener('pointerleave', () => { if (!last) { knife = null; dirty = true; } });
  function slice(p) { const got = cutAlong(cut, last, p); last = p; dirty = true; if (got > 0.965) { last = null; opened(); } }
  begin('fuji'); if (app.state.kirie) { id = app.state.kirie.design; at = windows().length; colors = windows().map((_, i) => app.state.kirie.colors[i] ?? 5); cut = null; big = true; hang(); }
  return {
    id: 'kirie', title: 'Cut paper', jp: '切り絵', canvas, get at() { return at; }, get finished() { return lined(); },
    view: () => ({ eye: [tx, ty + 1.15, tz + 0.9], look: [tx, ty, tz], fit: [1.5, 1] }),
    open(body) {
      active = true; board.hidden = false; dirty = true;
      ui.draw = () => {
        if (!body.isConnected) return; const ws = windows(); canvas.setAttribute('aria-label', `${DESIGNS[id].name}. ${Math.min(at, ws.length)} of ${ws.length} windows cut.`); body.replaceChildren(choice('Picture', Object.entries(DESIGNS).map(([k, d]) => [k, d.name, d.jp]), id, begin), el('p', 'lede', done() ? (lined() ? 'Finished' : 'Paste washi behind it (hari-e)') : `Cut out ${ws[at].name}. ${at + 1} of ${ws.length}`)); const row = el('div', 'grid');
        if (!done()) row.append(button('Cut this one for me', () => { auto ||= 0.001; }), button('Print a template', () => { const w = window.open('', '_blank'); if (!w) return; w.document.write(`<title>Kiri-e template</title><style>@page{margin:15mm}body{font:12pt sans-serif;margin:0}svg{display:block;margin:6mm auto}</style><p>${DESIGNS[id].name}. Tape this over dark paper. Cut out the grey shapes with a craft knife on a cutting mat, smallest first. Cut away from your fingers, with an adult nearby. Glue washi or tissue behind.</p>${template(DESIGNS[id])}`); w.document.close(); w.focus(); w.print(); }));
        else { const dyes = el('div', 'dyes'); dyes.setAttribute('role', 'group'); dyes.setAttribute('aria-label', 'Washi'); PAPERS.forEach(([c, name], i) => { const b = button('', () => { paint = i; ui.draw(); ui.focus?.(i); }, { pressed: paint === i }); b.style.background = c; b.setAttribute('aria-label', name); b.title = name; dyes.append(b); }); ui.focus = (i) => dyes.children[i].focus(); body.append(dyes, el('p', 'fine', `${PAPERS[paint][1]} washi. Tap a window in the picture, or use the list.`)); const list = el('div', 'grid'); ws.forEach((w, i) => list.append(button(w.name, () => paste(i, paint), { cls: colors[i] >= 0 ? 'set' : '' }))); body.append(list);
          row.append(button('Save the picture', () => picture(3).toBlob((b) => saveFile(b, `kirie-${id}.png`)), { disabled: !lined() }), button('Cut another', () => begin(id))); }
        body.append(row, el('p', 'fine', 'Kiri-e is cutting: one sheet, every line joined. Hari-e is pasting: color from behind, or a whole picture of glued scraps.'));
      }; ui.draw(); app.say(done() ? '' : 'Trace the white outline with the knife. Any order, any number of strokes.');
    },
    close() { active = false; board.hidden = true; ui = {}; last = knife = null; },
    step(dt) {
      if (!active) return; if (auto && !done()) { const from = auto, d = cut.dots; auto = Math.min(1, auto + dt / 1.5); for (let i = Math.floor(from * d.length); i < auto * d.length; i++) if (!cut.cut[i]) { cut.cut[i] = 1; cut.done++; } knife = d[Math.min(d.length - 1, Math.floor(auto * d.length))]; dirty = true; if (auto >= 1) opened(); }
      if (falls.length) { for (const f of falls) f.t += dt * (app.calm.matches ? 9 : 1.1); falls = falls.filter((f) => f.t < 1); dirty = true; } if (dirty) { dirty = falls.length > 0; render(g); }
    },
  };
}
