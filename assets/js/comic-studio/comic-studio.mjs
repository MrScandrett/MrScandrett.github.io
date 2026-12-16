/*
 * comic-studio.mjs — the Comics & Manga Studio page tool (lessons/2d-design/comics-and-manga.html).
 * All the maths lives in comic-core.mjs; this file is canvas drawing, pointer handling,
 * the scan/camera dialogs, autosave (IndexedDB) and export (PNG, PDF, .comic.json).
 * Nothing leaves the browser: photos are processed locally and saved locally.
 */
import * as C from './comic-core.mjs';

const $ = (id) => document.getElementById(id);
const root = document.querySelector('[data-comic-studio]');
if (root) boot();

function boot() {
  const canvas = $('cs-canvas');
  const ctx = canvas.getContext('2d');
  const stage = $('cs-stage');
  const status = $('cs-status');

  /* ---------- state ---------- */
  let project = null;
  let pageIx = 0;
  let sel = null; // { type: 'panel'|'item', id }
  let tool = 'select';
  let showGuides = true;
  let showOrder = false;
  let view = 1; // CSS px per page unit
  const images = new Map(); // asset id → HTMLImageElement (decoded)
  const originals = new Map(); // asset id → { canvas, opts } so a scan can be re-adjusted this session
  const undo = [], redo = [];
  let fitCache = new Map();

  const fmt = () => C.FORMATS[project.format] || C.FORMATS.us;
  const page = () => project.pages[pageIx];
  const findPanel = (id) => page().panels.find((p) => p.id === id);
  const findItem = (id) => page().items.find((i) => i.id === id);
  const say = (msg) => { status.textContent = msg; };

  /* ---------- fonts & text measuring ---------- */
  const mctx = document.createElement('canvas').getContext('2d');
  const fontCss = (it, bold) => `${it.size}px "${(C.FONTS[it.font] || C.FONTS.letter).family}", "Comic Sans MS", system-ui, sans-serif`;
  const shown = (it) => (it.caps ? String(it.text || '').toUpperCase() : String(it.text || ''));
  const measurer = (it) => (s, bold) => {
    mctx.font = fontCss(it);
    return mctx.measureText(s).width + (bold ? it.size * 0.08 : 0);
  };
  function layoutText(it) {
    const key = `${it.text}|${it.size}|${it.font}|${it.caps}|${Math.round(it.w)}|${Math.round(it.h)}|${it.kind}`;
    if (fitCache.has(key)) return fitCache.get(key);
    let out;
    if (it.kind === 'sfx') {
      const m = measurer(it);
      const lines = shown(it).split(/\n/).map((t) => ({ words: [{ text: t, bold: false }], width: m(t) }));
      out = { lines, lh: it.size * 1.02, fits: true };
    } else {
      const area = C.textArea(it);
      const lines = C.wrapText(shown(it), area.w, measurer(it));
      const lh = it.size * 1.18;
      out = { lines, lh, fits: lines.length * lh <= area.h + it.size * 0.35 && Math.max(0, ...lines.map((l) => l.width)) <= area.w + 1 };
    }
    if (fitCache.size > 600) fitCache = new Map();
    fitCache.set(key, out);
    return out;
  }
  function autoSize(it) {
    if (it.kind === 'sfx') {
      const L = layoutText(it);
      it.w = Math.round(Math.max(...L.lines.map((l) => l.width), it.size) + it.size * 0.5);
      it.h = Math.round(L.lines.length * L.lh + it.size * 0.4);
      return;
    }
    if (!it.auto) return;
    const f = C.fitBalloon(shown(it), it.kind, it.size, measurer(it));
    it.w = f.w; it.h = f.h;
  }

  /* ---------- assets ---------- */
  function loadImage(id) {
    const a = project.assets[id];
    if (!a || images.has(id)) return images.get(id);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { draw(); thumbs(); };
    img.src = a.src;
    images.set(id, img);
    return img;
  }
  const imageSize = (id) => project.assets[id] && { w: project.assets[id].w, h: project.assets[id].h };
  function addAsset(src, w, h, name) {
    const id = C.uid('a');
    project.assets[id] = { src, w, h, name: name || '' };
    loadImage(id);
    return id;
  }

  /* ---------- history & autosave ---------- */
  const snapshot = () => JSON.stringify({ ...project, assets: undefined, pageIx });
  let last = null;
  function commit(msg) {
    const now = snapshot();
    if (last && now !== last) { undo.push(last); if (undo.length > 80) undo.shift(); redo.length = 0; }
    last = now;
    if (msg) say(msg);
    save();
    sync();
  }
  function restore(snap) {
    const s = JSON.parse(snap);
    const assets = project.assets;
    pageIx = Math.min(s.pageIx || 0, s.pages.length - 1);
    delete s.pageIx;
    project = { ...s, assets };
    last = snapshot();
    sel = null;
    save();
    sync();
  }
  $('cs-undo').addEventListener('click', doUndo);
  $('cs-redo').addEventListener('click', doRedo);
  function doUndo() { if (!undo.length) return; redo.push(last); restore(undo.pop()); say('Undone.'); }
  function doRedo() { if (!redo.length) return; undo.push(last); restore(redo.pop()); say('Redone.'); }

  const DB = 'classroomos-comic-studio';
  const idb = () => new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const db = await idb();
        const tx = db.transaction('kv', 'readwrite');
        // Keep only the assets the comic still uses.
        const used = new Set();
        project.pages.forEach((pg) => pg.panels.forEach((p) => p.art && used.add(p.art.asset)));
        const assets = Object.fromEntries(Object.entries(project.assets).filter(([k]) => used.has(k)));
        tx.objectStore('kv').put(JSON.stringify({ ...project, assets }), 'project');
        $('cs-saved').textContent = 'Saved in this browser';
      } catch { $('cs-saved').textContent = 'Not saved: this browser blocks storage. Use Save file.'; }
    }, 700);
  }
  async function loadSaved() {
    try {
      const db = await idb();
      return await new Promise((res) => {
        const r = db.transaction('kv').objectStore('kv').get('project');
        r.onsuccess = () => res(r.result ? C.validateProject(JSON.parse(r.result)) : null);
        r.onerror = () => res(null);
      });
    } catch { return null; }
  }

  /* ---------- drawing ---------- */
  function pathPoly(c, pts) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }

  function renderPage(c, pg, { guides = false, selection = null, order = false } = {}) {
    const F = fmt();
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, F.w, F.h);
    const line = F.line * (project.border ?? 1);
    for (const p of pg.panels) {
      c.save();
      pathPoly(c, p.pts);
      c.fillStyle = p.fill || '#ffffff';
      c.fill();
      c.clip();
      const img = p.art && loadImage(p.art.asset);
      if (img && img.complete && img.naturalWidth) {
        const a = p.art;
        c.save();
        c.translate(a.x, a.y);
        c.rotate(((a.rot || 0) * Math.PI) / 180);
        c.scale(a.scale, a.scale);
        c.imageSmoothingQuality = 'high';
        c.drawImage(img, -project.assets[a.asset].w / 2, -project.assets[a.asset].h / 2, project.assets[a.asset].w, project.assets[a.asset].h);
        c.restore();
      } else if (guides && !p.art) {
        const b = C.bbox(p.pts);
        const [cx, cy] = C.centroid(p.pts);
        c.fillStyle = 'rgba(40, 60, 90, 0.06)';
        c.fillRect(b.x, b.y, b.w, b.h);
        c.fillStyle = 'rgba(40, 60, 90, 0.55)';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const s = Math.max(9, Math.min(b.w, b.h) / 11, F.text * 0.9);
        c.font = `600 ${s}px system-ui, sans-serif`;
        c.fillText('＋ drawing', cx, cy - s * 0.6);
        c.font = `${s * 0.72}px system-ui, sans-serif`;
        c.fillText('double-click or drop', cx, cy + s * 0.6);
      }
      if (p.fx) {
        c.fillStyle = '#111';
        for (const l of C.effectLines(p, p.fx)) {
          // Tapered: full width at the outside, a point at the inside.
          const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * l.w, ny = (dx / len) * l.w;
          c.beginPath();
          c.moveTo(l.x1 + nx, l.y1 + ny);
          c.lineTo(l.x2, l.y2);
          c.lineTo(l.x1 - nx, l.y1 - ny);
          c.closePath();
          c.fill();
        }
      }
      c.restore();
      if (p.border !== false && line > 0) {
        pathPoly(c, p.pts);
        c.lineWidth = line;
        c.lineJoin = 'miter';
        c.strokeStyle = '#111';
        c.stroke();
      }
    }
    for (const it of pg.items) drawItem(c, it);
    if (guides) {
      const S = C.safeArea(F);
      c.save();
      c.setLineDash([6, 5]);
      c.lineWidth = 1 / view;
      c.strokeStyle = 'rgba(0, 120, 255, 0.55)';
      c.strokeRect(S.x, S.y, S.w, S.h);
      c.restore();
    }
    if (order) drawOrder(c, pg);
    if (selection) drawSelection(c, pg, selection);
  }

  function drawItem(c, it) {
    const F = fmt();
    const L = layoutText(it);
    c.save();
    if (it.kind === 'sfx') {
      c.translate(it.x, it.y);
      c.rotate(((it.rot || 0) * Math.PI) / 180);
      c.font = fontCss(it);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      const y0 = -((L.lines.length - 1) * L.lh) / 2;
      L.lines.forEach((l, i) => {
        const t = l.words[0].text;
        c.lineWidth = it.size * 0.2;
        c.strokeStyle = it.ink;
        c.strokeText(t, 0, y0 + i * L.lh);
        c.fillStyle = it.fill;
        c.fillText(t, 0, y0 + i * L.lh);
      });
      c.restore();
      return;
    }
    const sh = C.balloonShape(it);
    const lw = Math.max(0.8, F.line * 0.62);
    pathPoly(c, sh.pts);
    c.fillStyle = it.fill;
    c.fill();
    c.lineWidth = lw;
    c.strokeStyle = it.ink;
    c.lineJoin = 'round';
    if (sh.dashed) c.setLineDash([lw * 3.2, lw * 2.4]);
    c.stroke();
    c.setLineDash([]);
    for (const k of sh.circles) {
      c.beginPath();
      c.ellipse(k.x, k.y, k.r, k.r * 0.8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    // Words, centred line by line.
    c.fillStyle = it.ink;
    c.strokeStyle = it.ink;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = fontCss(it);
    const m = measurer(it);
    const space = m(' ', false);
    const y0 = it.y - ((L.lines.length - 1) * L.lh) / 2 + it.size * 0.04;
    L.lines.forEach((l, i) => {
      let x = it.x - l.width / 2;
      const y = y0 + i * L.lh;
      for (const w of l.words) {
        if (w.bold) { c.lineWidth = it.size * 0.08; c.strokeText(w.text, x, y); }
        c.fillText(w.text, x, y);
        x += m(w.text, w.bold) + space;
      }
    });
    c.restore();
  }

  function badge(c, x, y, n, colour) {
    const r = Math.max(9, fmt().text * 0.95);
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = colour;
    c.fill();
    c.fillStyle = '#fff';
    c.font = `700 ${r * 1.1}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(n), x, y + r * 0.05);
  }
  function drawOrder(c, pg) {
    const panels = C.panelOrder(pg.panels, project.dir);
    // A path through the panel centres: the route the reader's eye takes.
    c.save();
    c.strokeStyle = 'rgba(220, 38, 38, 0.6)';
    c.lineWidth = Math.max(2, fmt().line * 1.4);
    c.setLineDash([10, 8]);
    c.beginPath();
    panels.forEach((p, i) => { const [x, y] = C.centroid(p.pts); i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke();
    c.restore();
    panels.forEach((p, i) => { const [x, y] = C.centroid(p.pts); badge(c, x, y, i + 1, 'rgba(220, 38, 38, 0.92)'); });
    C.itemOrder(pg, project.dir).forEach((it, i) => {
      const b = C.itemBox(it);
      badge(c, b.x + 4, b.y + 4, String.fromCharCode(97 + (i % 26)), 'rgba(37, 99, 235, 0.92)');
    });
  }

  const HANDLE = () => 7 / view;
  function itemHandles(it) {
    const b = C.itemBox(it);
    const h = { resize: [b.x + b.w, b.y + b.h] };
    if (it.tail && it.kind !== 'sfx' && it.kind !== 'caption') h.tail = [it.tail.x, it.tail.y];
    return h;
  }
  function drawSelection(c, pg, s) {
    c.save();
    c.lineWidth = 2 / view;
    c.strokeStyle = '#ff2d8a';
    c.fillStyle = '#ffffff';
    if (s.type === 'panel') {
      const p = pg.panels.find((q) => q.id === s.id);
      if (p) {
        pathPoly(c, p.pts);
        c.stroke();
        for (const [x, y] of p.pts) { c.beginPath(); c.rect(x - HANDLE(), y - HANDLE(), HANDLE() * 2, HANDLE() * 2); c.fill(); c.stroke(); }
      }
    } else {
      const it = pg.items.find((q) => q.id === s.id);
      if (it) {
        const b = C.itemBox(it);
        c.setLineDash([5 / view, 4 / view]);
        c.save();
        if (it.kind === 'sfx') { c.translate(it.x, it.y); c.rotate((it.rot * Math.PI) / 180); c.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); } else c.strokeRect(b.x, b.y, b.w, b.h);
        c.restore();
        c.setLineDash([]);
        const H = itemHandles(it);
        if (it.kind !== 'sfx') { c.beginPath(); c.rect(H.resize[0] - HANDLE(), H.resize[1] - HANDLE(), HANDLE() * 2, HANDLE() * 2); c.fill(); c.stroke(); }
        if (H.tail) { c.beginPath(); c.arc(H.tail[0], H.tail[1], HANDLE() * 1.1, 0, Math.PI * 2); c.fillStyle = '#ff2d8a'; c.fill(); }
      }
    }
    c.restore();
  }

  let frame = 0;
  function draw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const F = fmt();
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const W = Math.round(F.w * view), H = Math.round(F.h * view);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr * view, 0, 0, dpr * view, 0, 0);
      renderPage(ctx, page(), { guides: showGuides, selection: showGuides ? sel : null, order: showOrder });
    });
  }

  function fitView() {
    const F = fmt();
    const r = stage.getBoundingClientRect();
    const availW = Math.max(200, r.width - 24);
    const availH = Math.max(240, (root.matches(':fullscreen, .creation-app-expanded') ? r.height : Math.min(r.height, window.innerHeight * 0.78)) - 24);
    // Phones fit the page to the width and scroll; the webtoon strip always scrolls.
    const narrow = window.innerWidth < 760 && !root.matches(':fullscreen, .creation-app-expanded');
    view = F.h / F.w > 2 ? Math.min(availW, 560) / F.w : narrow ? availW / F.w : Math.min(availW / F.w, availH / F.h);
    draw();
  }
  new ResizeObserver(fitView).observe(stage);
  document.addEventListener('creation-app-resize', fitView);

  /* ---------- page thumbnails ---------- */
  let thumbTimer = 0;
  function thumbs() {
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(() => {
      const list = $('cs-pages');
      const F = fmt();
      const k = 96 / Math.max(F.w, F.h);
      list.replaceChildren(...project.pages.map((pg, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-thumb';
        b.setAttribute('aria-label', `Page ${i + 1}`);
        b.setAttribute('aria-pressed', String(i === pageIx));
        const cv = document.createElement('canvas');
        cv.width = Math.round(F.w * k * 2); cv.height = Math.round(F.h * k * 2);
        const c = cv.getContext('2d');
        c.scale(k * 2, k * 2);
        renderPage(c, pg);
        const n = document.createElement('span');
        n.textContent = String(i + 1);
        b.append(cv, n);
        b.addEventListener('click', () => { pageIx = i; sel = null; sync(); });
        return b;
      }));
    }, 250);
  }

  /* ---------- inspector ---------- */
  function sync() {
    fitCache.size > 300 && (fitCache = new Map());
    const F = fmt();
    $('cs-title').value = project.title;
    $('cs-format').value = project.format;
    $('cs-format-note').textContent = F.note;
    $('cs-dir').value = project.dir;
    $('cs-gutter').value = String(project.gutter ?? F.gutter);
    $('cs-gutter').max = String(Math.round(F.gutter * 3));
    $('cs-border').value = String(project.border ?? 1);
    $('cs-page-label').textContent = `Page ${pageIx + 1} of ${project.pages.length}`;
    $('cs-webtoon').hidden = project.format !== 'webtoon';
    renderLayouts();
    const panel = sel?.type === 'panel' && findPanel(sel.id);
    const item = sel?.type === 'item' && findItem(sel.id);
    if (sel && !panel && !item) sel = null;
    $('cs-insp-none').hidden = !!sel;
    $('cs-insp-panel').hidden = !panel;
    $('cs-insp-item').hidden = !item;
    if (panel) {
      const order = C.panelOrder(page().panels, project.dir);
      $('cs-panel-name').textContent = `Panel ${order.indexOf(panel) + 1}`;
      const hasArt = !!panel.art;
      for (const id of ['cs-art-zoom', 'cs-art-rot', 'cs-art-fit', 'cs-art-remove', 'cs-art-adjust']) $(id).disabled = !hasArt;
      $('cs-art-adjust').hidden = !(hasArt && originals.has(panel.art.asset));
      if (hasArt) {
        const a = project.assets[panel.art.asset];
        const cover = C.coverFit(a.w, a.h, panel.pts).scale;
        $('cs-art-zoom').value = String(Math.round((panel.art.scale / cover) * 100));
        $('cs-art-rot').value = String(Math.round(panel.art.rot || 0));
      }
      $('cs-panel-fx').value = panel.fx || '';
      $('cs-panel-border').checked = panel.border !== false;
      $('cs-panel-fill').value = panel.fill || '#ffffff';
    }
    if (item) {
      $('cs-item-name').textContent = { speech: 'Speech balloon', thought: 'Thought balloon', whisper: 'Whisper', shout: 'Shout / burst', caption: 'Caption box', sfx: 'Sound effect' }[item.kind];
      if (document.activeElement !== $('cs-text')) $('cs-text').value = item.text;
      $('cs-kind').value = item.kind;
      $('cs-font').value = item.font;
      $('cs-size').value = String(item.size);
      $('cs-size').min = String(Math.round(F.text * 0.5));
      $('cs-size').max = String(Math.round(F.text * (item.kind === 'sfx' ? 9 : 2.5)));
      $('cs-size-out').textContent = F.print ? `${(item.size * 0.72).toFixed(1)} pt` : `${Math.round(item.size)} px`;
      $('cs-caps').checked = !!item.caps;
      $('cs-fill').value = item.fill;
      $('cs-ink').value = item.ink;
      $('cs-tail').checked = !!item.tail;
      $('cs-tail').disabled = item.kind === 'caption' || item.kind === 'sfx';
      $('cs-rot-row').hidden = item.kind !== 'sfx';
      $('cs-rot').value = String(item.rot || 0);
      $('cs-fill-label').textContent = item.kind === 'sfx' ? 'Letter colour' : 'Balloon colour';
      $('cs-ink-label').textContent = item.kind === 'sfx' ? 'Outline' : 'Ink';
    }
    for (const b of root.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === tool));
    $('cs-guides').setAttribute('aria-pressed', String(!showGuides));
    $('cs-order').setAttribute('aria-pressed', String(showOrder));
    $('cs-undo').disabled = !undo.length;
    $('cs-redo').disabled = !redo.length;
    checklist();
    draw();
    thumbs();
  }

  function renderLayouts() {
    const box = $('cs-layouts');
    const F = fmt();
    const ids = C.FORMAT_LAYOUTS[F.id];
    if (box.dataset.for === `${F.id}|${project.dir}|${page().layout}`) return;
    box.dataset.for = `${F.id}|${project.dir}|${page().layout}`;
    box.replaceChildren(...ids.map((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-layout';
      b.title = C.LAYOUTS[id].label;
      b.setAttribute('aria-label', `Layout: ${C.LAYOUTS[id].label}`);
      b.setAttribute('aria-pressed', String(page().layout === id));
      const k = 44 / Math.max(F.w, F.h);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${F.w} ${F.h}`);
      svg.setAttribute('width', String(Math.round(F.w * k)));
      svg.setAttribute('height', String(Math.round(F.h * k)));
      svg.setAttribute('aria-hidden', 'true');
      for (const p of C.layoutPanels(id, F, { mirror: project.dir === 'rtl' })) {
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', p.pts.map((q) => q.join(',')).join(' '));
        svg.append(poly);
      }
      const t = document.createElement('span');
      t.textContent = C.LAYOUTS[id].label;
      b.append(svg, t);
      b.addEventListener('click', () => applyLayout(id));
      return b;
    }));
  }

  function applyLayout(id) {
    const pg = page();
    const old = C.panelOrder(pg.panels, project.dir);
    const panels = C.layoutPanels(id, fmt(), { mirror: project.dir === 'rtl', gutter: project.gutter ?? fmt().gutter });
    // Carry the art over panel by panel, in reading order.
    C.panelOrder(panels, project.dir).forEach((p, i) => {
      const was = old[i];
      if (!was) return;
      if (was.art) { const a = project.assets[was.art.asset]; p.art = { ...C.coverFit(a.w, a.h, p.pts), asset: was.art.asset }; }
      for (const k of ['fx', 'border', 'fill']) if (was[k] != null) p[k] = was[k];
    });
    const lost = old.slice(panels.length).filter((p) => p.art).length;
    pg.panels = panels;
    pg.layout = id;
    sel = null;
    commit(`Layout: ${C.LAYOUTS[id].label}.${lost ? ` ${lost} drawing${lost > 1 ? 's' : ''} didn't fit; press Undo to get ${lost > 1 ? 'them' : 'it'} back.` : ''}`);
  }

  function checklist() {
    const notes = C.preflight(project, page(), { measureFits: (it) => layoutText(it).fits, imageSize });
    const ul = $('cs-notes');
    $('cs-notes-count').textContent = notes.filter((n) => n.level === 'warn').length
      ? `${notes.filter((n) => n.level === 'warn').length} to fix`
      : notes.length ? 'looking good' : 'ready to print';
    if (!notes.length) {
      const li = document.createElement('li');
      li.className = 'cs-note cs-note--ok';
      li.textContent = 'Nothing to fix on this page. Check the reading order (🔢) one last time, then export.';
      ul.replaceChildren(li);
      return;
    }
    ul.replaceChildren(...notes.slice(0, 12).map((n) => {
      const li = document.createElement('li');
      li.className = `cs-note cs-note--${n.level}`;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n.msg;
      b.addEventListener('click', () => { sel = n.target; sync(); canvas.focus({ preventScroll: true }); });
      li.append(b);
      return li;
    }));
  }

  /* ---------- pointer editing ---------- */
  const toPage = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * fmt().w, ((e.clientY - r.top) / r.height) * fmt().h];
  };
  const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r;
  function hitItem(p) {
    const items = page().items;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const a = (-(it.rot || 0) * Math.PI) / 180;
      const dx = p[0] - it.x, dy = p[1] - it.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) <= it.w / 2 + 2 && Math.abs(ly) <= it.h / 2 + 2) return it;
    }
    return null;
  }
  const hitPanel = (p) => [...page().panels].reverse().find((q) => C.pointInPolygon(p, q.pts));

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const p = toPage(e);
    const F = fmt();
    if (tool === 'select') canvas.focus({ preventScroll: true });
    if (tool !== 'select') {
      const it = C.newItem(tool, p[0], p[1], F);
      if (it.tail) {
        const pn = hitPanel(p);
        const b = pn ? C.bbox(pn.pts) : { x: 0, y: 0, w: F.w, h: F.h };
        it.tail = { x: Math.min(b.x + b.w - 6, Math.max(b.x + 6, p[0] + (p[0] < b.x + b.w / 2 ? 1 : -1) * F.text * 2)), y: Math.min(b.y + b.h - 6, p[1] + F.text * 6) };
      }
      autoSize(it);
      page().items.push(it);
      sel = { type: 'item', id: it.id };
      tool = 'select';
      commit('Added. Type the words in the box on the right; drag the pink dot to point the tail at the speaker.');
      // Stop the canvas taking focus on mousedown, so typing goes straight into the words box.
      e.preventDefault();
      $('cs-text').focus({ preventScroll: true });
      $('cs-text').select();
      return;
    }
    const R = HANDLE() * 1.6;
    const cur = sel?.type === 'item' ? findItem(sel.id) : null;
    if (cur) {
      const H = itemHandles(cur);
      if (H.tail && near(p, H.tail, R)) { drag = { mode: 'tail', it: cur }; }
      else if (cur.kind !== 'sfx' && near(p, H.resize, R)) { drag = { mode: 'resize', it: cur, start: p, w: cur.w, h: cur.h, x: cur.x, y: cur.y }; }
    }
    const curPanel = !drag && sel?.type === 'panel' ? findPanel(sel.id) : null;
    if (curPanel) {
      const v = curPanel.pts.findIndex((q) => near(p, q, R));
      if (v >= 0) drag = { mode: 'vertex', panel: curPanel, v };
    }
    if (!drag) {
      const it = hitItem(p);
      if (it) {
        sel = { type: 'item', id: it.id };
        drag = { mode: 'item', it, start: p, x: it.x, y: it.y, tail: it.tail && { ...it.tail } };
      } else {
        const pn = hitPanel(p);
        if (pn) {
          const already = sel?.type === 'panel' && sel.id === pn.id;
          sel = { type: 'panel', id: pn.id };
          if (pn.art && already) drag = { mode: 'art', panel: pn, start: p, x: pn.art.x, y: pn.art.y };
          else if (pn.art) say('Panel selected. Drag inside it again to slide the drawing around in its frame.');
        } else sel = null;
      }
    }
    if (drag) { drag.moved = false; canvas.setPointerCapture(e.pointerId); }
    sync();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      const p = toPage(e);
      const it = hitItem(p);
      canvas.style.cursor = tool !== 'select' ? 'crosshair' : it ? 'move' : 'default';
      return;
    }
    const p = toPage(e);
    drag.moved = true;
    const d = drag.start ? [p[0] - drag.start[0], p[1] - drag.start[1]] : [0, 0];
    if (drag.mode === 'item') {
      drag.it.x = drag.x + d[0]; drag.it.y = drag.y + d[1];
      if (drag.tail && !e.altKey) drag.it.tail = { x: drag.tail.x + d[0], y: drag.tail.y + d[1] };
    } else if (drag.mode === 'tail') drag.it.tail = { x: p[0], y: p[1] };
    else if (drag.mode === 'resize') {
      // Corner drag grows from the centre so the balloon stays where it was put.
      drag.it.w = Math.max(drag.it.size * 2.5, drag.w + d[0] * 2);
      drag.it.h = Math.max(drag.it.size * 1.6, drag.h + d[1] * 2);
      drag.it.auto = false;
    } else if (drag.mode === 'vertex') {
      drag.panel.pts[drag.v] = [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
      page().layout = 'custom';
    } else if (drag.mode === 'art') { drag.panel.art.x = drag.x + d[0]; drag.panel.art.y = drag.y + d[1]; }
    draw();
  });
  const endDrag = () => {
    if (!drag) return;
    const moved = drag.moved;
    const mode = drag.mode;
    drag = null;
    if (moved) commit({ item: 'Moved. (Hold Alt to leave the tail where it points.)', tail: 'Tail pointed.', resize: 'Resized. Press “Fit to words” to snap back.', vertex: 'Panel corner moved.', art: 'Drawing repositioned in its panel.' }[mode]);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('dblclick', (e) => {
    const p = toPage(e);
    const it = hitItem(p);
    if (it) { sel = { type: 'item', id: it.id }; sync(); $('cs-text').focus(); return; }
    const pn = hitPanel(p);
    if (pn) { sel = { type: 'panel', id: pn.id }; sync(); $('cs-file').click(); }
  });

  canvas.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
    if (mod && e.key.toLowerCase() === 'd' && sel?.type === 'item') { e.preventDefault(); duplicateItem(); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); deleteSelected(); return; }
    if (e.key === 'Escape') { sel = null; tool = 'select'; sync(); return; }
    const step = e.shiftKey ? 10 : 1;
    const dx = { ArrowLeft: -step, ArrowRight: step }[e.key] || 0;
    const dy = { ArrowUp: -step, ArrowDown: step }[e.key] || 0;
    if ((dx || dy) && sel) {
      e.preventDefault();
      if (sel.type === 'item') {
        const it = findItem(sel.id);
        it.x += dx; it.y += dy;
        if (it.tail) { it.tail.x += dx; it.tail.y += dy; }
      } else {
        const p = findPanel(sel.id);
        if (p?.art) { p.art.x += dx; p.art.y += dy; }
      }
      commit();
    }
  });

  /* ---------- toolbar ---------- */
  root.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
    tool = b.dataset.tool;
    if (tool !== 'select') say('Click on the page where the words should go.');
    sync();
  }));
  $('cs-guides').addEventListener('click', () => { showGuides = !showGuides; say(showGuides ? 'Guides on.' : 'Preview: exactly what will print.'); sync(); });
  $('cs-order').addEventListener('click', () => {
    showOrder = !showOrder;
    say(showOrder ? `Reading order: red numbers are panels, blue letters are balloons (${project.dir === 'rtl' ? 'right to left, manga style' : 'left to right'}).` : '');
    sync();
  });
  $('cs-title').addEventListener('change', (e) => { project.title = e.target.value.trim() || 'My Comic'; commit(); });

  /* page setup */
  $('cs-format').addEventListener('change', (e) => {
    const from = fmt(), to = C.FORMATS[e.target.value];
    const sx = to.w / from.w, sy = to.h / from.h, ss = to.text / from.text;
    for (const pg of project.pages) {
      for (const p of pg.panels) {
        p.pts = p.pts.map(([x, y]) => [x * sx, y * sy]);
        if (p.art) { p.art.x *= sx; p.art.y *= sy; const a = project.assets[p.art.asset]; p.art.scale = Math.max(p.art.scale * Math.min(sx, sy), C.coverFit(a.w, a.h, p.pts).scale); }
      }
      for (const it of pg.items) {
        it.x *= sx; it.y *= sy; it.size *= ss;
        if (it.tail) { it.tail.x *= sx; it.tail.y *= sy; }
        autoSize(it);
        if (!it.auto) { it.w *= ss; it.h *= ss; }
      }
    }
    project.format = to.id;
    project.gutter = to.gutter;
    fitCache = new Map();
    fitView();
    commit(`Format: ${to.label}. Panels were stretched to fit; pick a layout to start clean.`);
  });
  $('cs-dir').addEventListener('change', (e) => {
    project.dir = e.target.value;
    $('cs-layouts').dataset.for = '';
    commit(project.dir === 'rtl' ? 'Manga order: read right to left. “Mirror layout” flips this page’s panels to match.' : 'Western order: left to right.');
  });
  $('cs-mirror').addEventListener('click', () => {
    const W = fmt().w;
    const pg = page();
    for (const p of pg.panels) { p.pts = C.mirrorPts(p.pts, W); if (p.art) p.art.x = W - p.art.x; }
    for (const it of pg.items) { it.x = W - it.x; if (it.tail) it.tail.x = W - it.tail.x; }
    commit('Layout mirrored. (The drawings themselves are not flipped, so faces still look the way you drew them.)');
  });
  $('cs-gutter').addEventListener('input', (e) => { project.gutter = +e.target.value; });
  $('cs-gutter').addEventListener('change', () => {
    if (page().layout && C.LAYOUTS[page().layout]) applyLayout(page().layout);
    else commit('Gutter saved for the next layout you pick.');
  });
  $('cs-border').addEventListener('input', (e) => { project.border = +e.target.value; draw(); });
  $('cs-border').addEventListener('change', () => commit());

  /* pages */
  $('cs-page-add').addEventListener('click', () => {
    const lay = page().layout && C.LAYOUTS[page().layout] ? page().layout : C.FORMAT_LAYOUTS[project.format][0];
    project.pages.splice(pageIx + 1, 0, { id: C.uid('pg'), layout: lay, panels: C.layoutPanels(lay, fmt(), { mirror: project.dir === 'rtl', gutter: project.gutter }), items: [] });
    pageIx++;
    sel = null;
    commit(`Page ${pageIx + 1} added.`);
  });
  $('cs-page-dup').addEventListener('click', () => {
    const copy = JSON.parse(JSON.stringify(page()));
    copy.id = C.uid('pg');
    copy.panels.forEach((p) => { p.id = C.uid('p'); });
    copy.items.forEach((i) => { i.id = C.uid('i'); });
    project.pages.splice(pageIx + 1, 0, copy);
    pageIx++;
    commit('Page duplicated.');
  });
  $('cs-page-del').addEventListener('click', () => {
    if (project.pages.length === 1) { say('A comic needs at least one page.'); return; }
    project.pages.splice(pageIx, 1);
    pageIx = Math.max(0, pageIx - 1);
    sel = null;
    commit('Page deleted. (Undo brings it back.)');
  });
  const movePage = (d) => {
    const j = pageIx + d;
    if (j < 0 || j >= project.pages.length) return;
    [project.pages[pageIx], project.pages[j]] = [project.pages[j], project.pages[pageIx]];
    pageIx = j;
    commit(`Moved to page ${j + 1}.`);
  };
  $('cs-page-up').addEventListener('click', () => movePage(-1));
  $('cs-page-down').addEventListener('click', () => movePage(1));

  /* panel inspector */
  const selPanel = () => sel?.type === 'panel' && findPanel(sel.id);
  $('cs-add-art').addEventListener('click', () => $('cs-file').click());
  $('cs-take-photo').addEventListener('click', () => openCamera());
  $('cs-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) openScan(await fileToImage(f), selPanel()?.id, f.name, false);
  });
  $('cs-art-zoom').addEventListener('input', (e) => {
    const p = selPanel(); if (!p?.art) return;
    const a = project.assets[p.art.asset];
    p.art.scale = (C.coverFit(a.w, a.h, p.pts).scale * +e.target.value) / 100;
    draw();
  });
  $('cs-art-rot').addEventListener('input', (e) => { const p = selPanel(); if (p?.art) { p.art.rot = +e.target.value; draw(); } });
  for (const id of ['cs-art-zoom', 'cs-art-rot']) $(id).addEventListener('change', () => commit());
  $('cs-art-fit').addEventListener('click', () => {
    const p = selPanel(); if (!p?.art) return;
    const a = project.assets[p.art.asset];
    p.art = { ...C.coverFit(a.w, a.h, p.pts), asset: p.art.asset };
    commit('Drawing fitted to fill the panel.');
  });
  $('cs-art-remove').addEventListener('click', () => { const p = selPanel(); if (p) { delete p.art; commit('Drawing removed from the panel.'); } });
  $('cs-art-adjust').addEventListener('click', () => {
    const p = selPanel(); if (!p?.art) return;
    const o = originals.get(p.art.asset);
    if (o) openScan(o.canvas, p.id, o.name, false, o.opts, p.art);
  });
  $('cs-panel-fx').addEventListener('change', (e) => { const p = selPanel(); if (p) { if (e.target.value) p.fx = e.target.value; else delete p.fx; commit(); } });
  $('cs-panel-border').addEventListener('change', (e) => { const p = selPanel(); if (p) { if (e.target.checked) delete p.border; else p.border = false; commit(); } });
  $('cs-panel-fill').addEventListener('input', (e) => { const p = selPanel(); if (p) { p.fill = e.target.value; draw(); } });
  $('cs-panel-fill').addEventListener('change', () => commit());
  const split = (dir, tilt) => {
    const p = selPanel(); if (!p) return;
    const pg = page();
    const [a, b] = C.splitPanel(p.pts, dir, project.gutter ?? fmt().gutter, 0.5, tilt);
    const i = pg.panels.indexOf(p);
    const A = { ...p, id: C.uid('p'), pts: a }, B = { id: C.uid('p'), pts: b };
    if (A.art) { const as = project.assets[A.art.asset]; A.art = { ...C.coverFit(as.w, as.h, a), asset: A.art.asset }; }
    pg.panels.splice(i, 1, A, B);
    pg.layout = 'custom';
    sel = { type: 'panel', id: A.id };
    commit(dir === 'h' ? 'Split into top and bottom.' : 'Split into two side by side.');
  };
  $('cs-split-h').addEventListener('click', () => split('h', 0));
  $('cs-split-v').addEventListener('click', () => split('v', 0));
  $('cs-split-slant').addEventListener('click', () => split('h', 0.12));
  $('cs-panel-del').addEventListener('click', deleteSelected);

  /* item inspector */
  const selItem = () => sel?.type === 'item' && findItem(sel.id);
  const itemEdit = (fn, msg) => { const it = selItem(); if (!it) return; fn(it); autoSize(it); commit(msg); };
  $('cs-text').addEventListener('input', (e) => { const it = selItem(); if (!it) return; it.text = e.target.value; autoSize(it); draw(); });
  $('cs-text').addEventListener('change', () => commit());
  $('cs-kind').addEventListener('change', (e) => itemEdit((it) => {
    const was = it.kind;
    it.kind = e.target.value;
    const F = fmt();
    if (it.kind === 'sfx' && was !== 'sfx') { it.size = F.text * 3.2; it.font = 'block'; it.fill = '#ffd23f'; it.rot = -8; delete it.tail; }
    if (it.kind !== 'sfx' && was === 'sfx') { it.size = F.text; it.font = 'letter'; it.fill = '#ffffff'; it.rot = 0; it.auto = true; }
    if (it.kind === 'caption') { delete it.tail; it.font = 'narrow'; if (it.fill === '#ffffff') it.fill = '#fff3b0'; }
    if (['speech', 'whisper', 'shout', 'thought'].includes(it.kind) && !it.tail) it.tail = { x: it.x - it.w * 0.3, y: it.y + it.h * 1.2 };
    it.auto = true;
  }));
  $('cs-font').addEventListener('change', (e) => itemEdit((it) => { it.font = e.target.value; }));
  $('cs-size').addEventListener('input', (e) => { const it = selItem(); if (!it) return; it.size = +e.target.value; autoSize(it); sync(); });
  $('cs-size').addEventListener('change', () => commit());
  $('cs-caps').addEventListener('change', (e) => itemEdit((it) => { it.caps = e.target.checked; }));
  $('cs-fill').addEventListener('input', (e) => { const it = selItem(); if (it) { it.fill = e.target.value; draw(); } });
  $('cs-ink').addEventListener('input', (e) => { const it = selItem(); if (it) { it.ink = e.target.value; draw(); } });
  for (const id of ['cs-fill', 'cs-ink']) $(id).addEventListener('change', () => commit());
  $('cs-tail').addEventListener('change', (e) => itemEdit((it) => {
    if (e.target.checked) it.tail = { x: it.x - it.w * 0.3, y: it.y + it.h * 1.2 }; else delete it.tail;
  }));
  $('cs-rot').addEventListener('input', (e) => { const it = selItem(); if (it) { it.rot = +e.target.value; draw(); } });
  $('cs-rot').addEventListener('change', () => commit());
  $('cs-fit').addEventListener('click', () => itemEdit((it) => { it.auto = true; }, 'Balloon fitted to its words.'));
  $('cs-front').addEventListener('click', () => itemEdit((it) => { const a = page().items; a.splice(a.indexOf(it), 1); a.push(it); }, 'Brought to the front.'));
  $('cs-dup').addEventListener('click', duplicateItem);
  $('cs-item-del').addEventListener('click', deleteSelected);
  function duplicateItem() {
    const it = selItem(); if (!it) return;
    const c = JSON.parse(JSON.stringify(it));
    c.id = C.uid('i'); c.x += 20; c.y += 20;
    if (c.tail) { c.tail.x += 20; c.tail.y += 20; }
    page().items.push(c);
    sel = { type: 'item', id: c.id };
    commit('Duplicated.');
  }
  function deleteSelected() {
    if (!sel) return;
    const pg = page();
    if (sel.type === 'item') pg.items = pg.items.filter((i) => i.id !== sel.id);
    else { pg.panels = pg.panels.filter((p) => p.id !== sel.id); pg.layout = 'custom'; }
    sel = null;
    commit('Deleted. (Undo brings it back.)');
  }

  /* ---------- importing art ---------- */
  function fileToImage(file) {
    return new Promise((res, rej) => {
      if (!/^image\//.test(file.type)) { rej(new Error('not an image')); say('That file is not a picture. Try a PNG or JPG.'); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => { URL.revokeObjectURL(url); say('This browser could not open that picture (HEIC? Export it as JPG first).'); rej(new Error('decode')); };
      img.src = url;
    });
  }
  // Drop or paste a picture straight onto a panel.
  stage.addEventListener('dragover', (e) => { if ([...e.dataTransfer.items].some((i) => i.kind === 'file')) { e.preventDefault(); stage.classList.add('is-drop'); } });
  stage.addEventListener('dragleave', () => stage.classList.remove('is-drop'));
  stage.addEventListener('drop', async (e) => {
    stage.classList.remove('is-drop');
    const f = [...e.dataTransfer.files].find((x) => /^image\//.test(x.type));
    if (!f) return;
    e.preventDefault();
    const pn = hitPanel(toPage(e));
    if (pn) sel = { type: 'panel', id: pn.id };
    openScan(await fileToImage(f), pn?.id || selPanel()?.id, f.name, false);
  });
  root.addEventListener('paste', async (e) => {
    const f = [...(e.clipboardData?.files || [])].find((x) => /^image\//.test(x.type));
    if (!f || e.target.matches('textarea, input')) return;
    e.preventDefault();
    openScan(await fileToImage(f), selPanel()?.id, 'pasted', false);
  });

  /* ---------- scan & clean dialog ---------- */
  const scan = $('cs-scan');
  const sv = $('cs-scan-view');
  const svc = sv.getContext('2d');
  let S = null; // { src: canvas, quad, target, name, opts, preview }
  const MAX = 2400;
  function toCanvas(img, maxSide = MAX) {
    const w = img.naturalWidth || img.videoWidth || img.width, h = img.naturalHeight || img.videoHeight || img.height;
    const k = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function openScan(img, targetId, name, fromCamera, opts, art) {
    const src = img instanceof HTMLCanvasElement ? img : toCanvas(img);
    if (img.src?.startsWith('blob:')) URL.revokeObjectURL(img.src);
    const inset = fromCamera ? 0.06 : 0;
    S = {
      src, name, target: targetId, keepArt: art,
      quad: opts?.quad || [[src.width * inset, src.height * inset], [src.width * (1 - inset), src.height * inset], [src.width * (1 - inset), src.height * (1 - inset)], [src.width * inset, src.height * (1 - inset)]],
      opts: { mode: 'clean', flatten: fromCamera, threshold: 150, dot: 6, ...(opts || {}) },
    };
    $('cs-scan-mode').value = S.opts.mode;
    $('cs-scan-flatten').checked = !!S.opts.flatten;
    $('cs-scan-thr').value = String(S.opts.threshold);
    $('cs-scan-dot').value = String(S.opts.dot);
    $('cs-scan-straighten').checked = fromCamera || !!opts?.quad;
    S.levels = null;
    if (fromCamera && !opts?.quad) findPaper();
    $('cs-scan-target').textContent = targetId ? 'It will fill the selected panel.' : 'Select a panel first, or it goes into the first empty panel.';
    scan.showModal();
    scanPreview();
  }
  // Look for the sheet of paper in the photo and put the four dots on its corners.
  function findPaper() {
    const k = Math.min(1, 320 / Math.max(S.src.width, S.src.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(S.src.width * k)); c.height = Math.max(1, Math.round(S.src.height * k));
    const x = c.getContext('2d');
    x.drawImage(S.src, 0, 0, c.width, c.height);
    const q = C.detectPaper(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
    if (!q) { say('Couldn’t find the edges of the paper; drag the four dots onto its corners.'); return false; }
    S.quad = q.map(([px, py]) => [Math.min(S.src.width, px / k), Math.min(S.src.height, py / k)]);
    return true;
  }
  $('cs-scan-find').addEventListener('click', () => { $('cs-scan-straighten').checked = true; $('cs-scan-show').value = 'photo'; findPaper(); S.levels = null; scanPreview(); });
  const scanCtl = () => {
    const mode = $('cs-scan-mode').value;
    $('cs-scan-thr-row').hidden = mode !== 'ink';
    $('cs-scan-dot-row').hidden = mode !== 'tone';
    $('cs-scan-levels').hidden = mode === 'original';
  };
  // Live preview at a small size; the real thing runs once on “Place”.
  function processAt(maxSide) {
    const straight = $('cs-scan-straighten').checked;
    const k = Math.min(1, maxSide / Math.max(S.src.width, S.src.height));
    let w, h, data;
    const sctx = S.src.getContext('2d');
    if (straight) {
      const quad = S.quad.map(([x, y]) => [x * k, y * k]);
      const small = document.createElement('canvas');
      small.width = Math.round(S.src.width * k); small.height = Math.round(S.src.height * k);
      small.getContext('2d').drawImage(S.src, 0, 0, small.width, small.height);
      const src = small.getContext('2d').getImageData(0, 0, small.width, small.height).data;
      ({ w, h } = C.rectifiedSize(quad, maxSide));
      data = C.warpQuad(src, small.width, small.height, quad, w, h);
    } else if (k < 1) {
      const small = document.createElement('canvas');
      small.width = w = Math.round(S.src.width * k); small.height = h = Math.round(S.src.height * k);
      small.getContext('2d').drawImage(S.src, 0, 0, w, h);
      data = small.getContext('2d').getImageData(0, 0, w, h).data;
    } else { w = S.src.width; h = S.src.height; data = sctx.getImageData(0, 0, w, h).data; }
    const mode = $('cs-scan-mode').value;
    const opts = {
      mode, flatten: $('cs-scan-flatten').checked && mode !== 'original',
      threshold: +$('cs-scan-thr').value, dot: Math.max(3, (+$('cs-scan-dot').value * Math.max(w, h)) / 1000),
    };
    if (mode !== 'original') {
      if (opts.flatten) C.flattenLighting(data, w, h);
      const auto = C.autoLevels(data);
      if (!S.levels || S.levelsFor !== `${opts.flatten}|${straight}`) {
        S.levels = auto; S.levelsFor = `${opts.flatten}|${straight}`;
        $('cs-scan-white').value = String(auto.white);
        $('cs-scan-black').value = String(auto.black);
      }
      C.processArt(data, w, h, { ...opts, flatten: false, black: +$('cs-scan-black').value, white: +$('cs-scan-white').value });
    }
    return { w, h, data, opts };
  }
  let scanTimer = 0;
  function scanPreview() {
    scanCtl();
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      const show = $('cs-scan-show').value;
      const box = sv.parentElement.getBoundingClientRect();
      const maxW = Math.max(240, box.width - 4), maxH = Math.max(240, Math.min(window.innerHeight * 0.58, 640));
      if (show === 'photo') {
        const k = Math.min(maxW / S.src.width, maxH / S.src.height);
        sv.width = Math.round(S.src.width * k); sv.height = Math.round(S.src.height * k);
        S.view = k;
        svc.drawImage(S.src, 0, 0, sv.width, sv.height);
        if ($('cs-scan-straighten').checked) {
          const q = S.quad.map(([x, y]) => [x * k, y * k]);
          svc.save();
          svc.fillStyle = 'rgba(0,0,0,0.45)';
          svc.beginPath();
          svc.rect(0, 0, sv.width, sv.height);
          q.forEach(([x, y], i) => (i ? svc.lineTo(x, y) : svc.moveTo(x, y)));
          svc.closePath();
          svc.fill('evenodd');
          svc.strokeStyle = '#ff2d8a';
          svc.lineWidth = 2;
          svc.beginPath();
          q.forEach(([x, y], i) => (i ? svc.lineTo(x, y) : svc.moveTo(x, y)));
          svc.closePath();
          svc.stroke();
          q.forEach(([x, y]) => { svc.beginPath(); svc.arc(x, y, 9, 0, Math.PI * 2); svc.fillStyle = '#fff'; svc.fill(); svc.stroke(); });
          svc.restore();
        }
        $('cs-scan-hint').textContent = $('cs-scan-straighten').checked
          ? 'Drag the four dots onto the corners of your paper. The studio flattens it as if it were scanned.'
          : 'This is your photo. Switch to “Cleaned art” to see the result.';
      } else {
        const r = processAt(900);
        const img = new ImageData(new Uint8ClampedArray(r.data.buffer, r.data.byteOffset, r.w * r.h * 4), r.w, r.h);
        const tmp = document.createElement('canvas');
        tmp.width = r.w; tmp.height = r.h;
        tmp.getContext('2d').putImageData(img, 0, 0);
        const k = Math.min(maxW / r.w, maxH / r.h);
        sv.width = Math.round(r.w * k); sv.height = Math.round(r.h * k);
        S.view = 0;
        svc.drawImage(tmp, 0, 0, sv.width, sv.height);
        $('cs-scan-hint').textContent = {
          original: 'Untouched photo.',
          clean: 'Paper pushed to white, ink darkened, colours kept: best for coloured drawings.',
          gray: 'Pencil greys kept, paper whitened: best for shaded pencil art.',
          ink: 'Pure black and white, like inked comic art. Move “Ink cut-off” until lines are solid and smudges vanish.',
          tone: 'Greys become screentone dots, the way printed manga shows shading.',
        }[$('cs-scan-mode').value];
      }
    }, 60);
  }
  for (const id of ['cs-scan-mode', 'cs-scan-flatten', 'cs-scan-thr', 'cs-scan-dot', 'cs-scan-white', 'cs-scan-black', 'cs-scan-straighten', 'cs-scan-show']) {
    $(id).addEventListener('input', () => {
      if (id === 'cs-scan-straighten' && $(id).checked) {
        $('cs-scan-show').value = 'photo';
        const full = S.quad.every(([x, y]) => (x <= 1 || x >= S.src.width - 1) && (y <= 1 || y >= S.src.height - 1));
        if (full) findPaper();
      }
      if (id === 'cs-scan-mode' && $('cs-scan-show').value === 'photo' && !$('cs-scan-straighten').checked) $('cs-scan-show').value = 'art';
      scanPreview();
    });
  }
  $('cs-scan-rotate').addEventListener('click', () => {
    const c = document.createElement('canvas');
    c.width = S.src.height; c.height = S.src.width;
    const x = c.getContext('2d');
    x.translate(c.width, 0);
    x.rotate(Math.PI / 2);
    x.drawImage(S.src, 0, 0);
    S.quad = S.quad.map(([qx, qy]) => [S.src.height - qy, qx]);
    S.quad = [S.quad[3], S.quad[0], S.quad[1], S.quad[2]];
    S.src = c;
    S.levels = null;
    scanPreview();
  });
  let qDrag = -1;
  sv.addEventListener('pointerdown', (e) => {
    if (!S?.view || !$('cs-scan-straighten').checked) return;
    const r = sv.getBoundingClientRect();
    const p = [((e.clientX - r.left) / r.width) * sv.width, ((e.clientY - r.top) / r.height) * sv.height];
    qDrag = S.quad.findIndex(([x, y]) => Math.hypot(x * S.view - p[0], y * S.view - p[1]) < 22);
    if (qDrag >= 0) sv.setPointerCapture(e.pointerId);
  });
  sv.addEventListener('pointermove', (e) => {
    if (qDrag < 0) return;
    const r = sv.getBoundingClientRect();
    const x = Math.min(S.src.width, Math.max(0, (((e.clientX - r.left) / r.width) * sv.width) / S.view));
    const y = Math.min(S.src.height, Math.max(0, (((e.clientY - r.top) / r.height) * sv.height) / S.view));
    S.quad[qDrag] = [x, y];
    S.levels = null;
    scanPreview();
  });
  sv.addEventListener('pointerup', () => { qDrag = -1; });
  sv.addEventListener('keydown', (e) => {
    // Keyboard straightening: 1–4 picks a corner, arrows move it.
    if (/^[1-4]$/.test(e.key)) { S.kc = +e.key - 1; say(`Corner ${e.key} selected; use the arrow keys.`); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || !$('cs-scan-straighten').checked) return;
    e.preventDefault();
    const k = (e.shiftKey ? 40 : 8) / (S.view || 1);
    const q = S.quad[S.kc || 0];
    S.quad[S.kc || 0] = [q[0] + d[0] * k, q[1] + d[1] * k];
    scanPreview();
  });
  $('cs-scan-cancel').addEventListener('click', () => scan.close());
  $('cs-scan-place').addEventListener('click', () => {
    say('Cleaning up your drawing…');
    $('cs-scan-place').disabled = true;
    setTimeout(() => {
      try {
        const r = processAt(MAX);
        const c = document.createElement('canvas');
        c.width = r.w; c.height = r.h;
        c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data.buffer, r.data.byteOffset, r.w * r.h * 4), r.w, r.h), 0, 0);
        const lossless = r.opts.mode === 'ink' || r.opts.mode === 'tone';
        const src = lossless ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
        const id = addAsset(src, r.w, r.h, S.name);
        originals.set(id, { canvas: S.src, name: S.name, opts: { ...r.opts, dot: +$('cs-scan-dot').value, quad: $('cs-scan-straighten').checked ? S.quad.map((q) => [...q]) : undefined } });
        const pg = page();
        const target = (S.target && pg.panels.find((p) => p.id === S.target))
          || C.panelOrder(pg.panels, project.dir).find((p) => !p.art);
        if (target) {
          const keep = S.keepArt && S.keepArt.asset && target.art === S.keepArt;
          target.art = keep ? { ...target.art, asset: id, scale: target.art.scale * (project.assets[S.keepArt.asset].w / r.w) } : { ...C.coverFit(r.w, r.h, target.pts), asset: id };
          sel = { type: 'panel', id: target.id };
          commit('Drawing placed. Drag inside the panel to slide it; use Zoom to crop in.');
        } else {
          commit('Every panel already has a drawing. Select a panel and press “Add drawing” to replace one.');
        }
        scan.close();
      } finally { $('cs-scan-place').disabled = false; }
    }, 20);
  });

  /* ---------- camera ---------- */
  const cam = $('cs-camera');
  const video = $('cs-video');
  let stream = null, facing = 'environment';
  async function openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) { say('This browser has no camera access here. Take the photo with your camera app and use “Add drawing”.'); return; }
    cam.showModal();
    $('cs-cam-msg').textContent = 'Starting the camera… (it stays on this device; nothing is uploaded)';
    try {
      stream?.getTracks().forEach((t) => t.stop());
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
      video.srcObject = stream;
      await video.play();
      $('cs-cam-msg').textContent = 'Lay the page flat in even light, fill the frame, and hold still.';
    } catch {
      $('cs-cam-msg').textContent = 'The camera is blocked or missing. Allow it in the address bar, or take the photo another way and use “Add drawing”.';
    }
  }
  const stopCam = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; };
  cam.addEventListener('close', stopCam);
  $('cs-cam-cancel').addEventListener('click', () => cam.close());
  $('cs-cam-flip').addEventListener('click', () => { facing = facing === 'environment' ? 'user' : 'environment'; openCamera(); });
  $('cs-cam-snap').addEventListener('click', () => {
    if (!video.videoWidth) return;
    const c = toCanvas(video);
    cam.close();
    openScan(c, selPanel()?.id, 'camera photo', true);
  });

  /* ---------- export ---------- */
  const slug = () => (project.title || 'comic').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'comic';
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function assetsReady() {
    const waits = [];
    project.pages.forEach((pg) => pg.panels.forEach((p) => {
      const img = p.art && loadImage(p.art.asset);
      if (img && !img.complete) waits.push(img.decode().catch(() => {}));
    }));
    await Promise.all(waits);
    await fontsReady;
  }
  function renderExport(pg, scale = fmt().exportScale) {
    const F = fmt();
    const c = document.createElement('canvas');
    c.width = Math.round(F.w * scale); c.height = Math.round(F.h * scale);
    const x = c.getContext('2d');
    x.scale(scale, scale);
    const v = view; view = scale; // handle sizes are view-relative; none are drawn here
    renderPage(x, pg);
    view = v;
    return c;
  }
  const toBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
  $('cs-export-png').addEventListener('click', async () => {
    await assetsReady();
    download(await toBlob(renderExport(page()), 'image/png'), `${slug()}-page-${pageIx + 1}.png`);
    say(`Page ${pageIx + 1} exported as a PNG (${fmt().print ? '300 dpi, print size' : 'full size'}).`);
  });
  $('cs-export-pdf').addEventListener('click', async () => {
    say('Building the PDF…');
    await assetsReady();
    const F = fmt();
    const { ptW, ptH } = C.pagePoints(F);
    const pages = [];
    for (const pg of project.pages) {
      const c = renderExport(pg);
      const blob = await toBlob(c, 'image/jpeg', 0.92);
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), pxW: c.width, pxH: c.height, ptW, ptH });
    }
    download(new Blob([C.buildPdf(pages, project.title)], { type: 'application/pdf' }), `${slug()}.pdf`);
    say(`PDF ready: ${pages.length} page${pages.length > 1 ? 's' : ''}, ${F.print ? 'print size at 300 dpi' : 'screen size'}.`);
  });
  $('cs-export-strip').addEventListener('click', async () => {
    await assetsReady();
    const F = fmt();
    const total = F.h * project.pages.length;
    if (total > 16000) {
      for (let i = 0; i < project.pages.length; i++) download(await toBlob(renderExport(project.pages[i], 1), 'image/png'), `${slug()}-${String(i + 1).padStart(2, '0')}.png`);
      say('Exported one image per screen (too tall for a single picture): upload them in order.');
      return;
    }
    const c = document.createElement('canvas');
    c.width = F.w; c.height = total;
    const x = c.getContext('2d');
    project.pages.forEach((pg, i) => { x.drawImage(renderExport(pg, 1), 0, i * F.h); });
    download(await toBlob(c, 'image/png'), `${slug()}-episode.png`);
    say('Exported the whole episode as one long scroll.');
  });
  $('cs-save').addEventListener('click', () => {
    const used = new Set();
    project.pages.forEach((pg) => pg.panels.forEach((p) => p.art && used.add(p.art.asset)));
    const assets = Object.fromEntries(Object.entries(project.assets).filter(([k]) => used.has(k)));
    download(new Blob([JSON.stringify({ ...project, assets })], { type: 'application/json' }), `${slug()}.comic.json`);
    say('Saved a .comic.json file with your drawings inside. Open it here on any computer.');
  });
  $('cs-open').addEventListener('click', () => $('cs-open-file').click());
  $('cs-open-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const p = C.validateProject(JSON.parse(await f.text()));
      use(p);
      commit(`Opened “${p.title}”.`);
    } catch (err) { say(`Couldn't open that file: ${err.message}`); }
  });
  $('cs-new').addEventListener('click', () => {
    if (!confirm('Start a new comic? (Save a file first if you want to keep this one. Undo also brings it back.)')) return;
    use(C.newProject($('cs-format').value));
    project.pages[0].panels = C.layoutPanels(project.pages[0].layout, fmt(), { mirror: project.dir === 'rtl', gutter: project.gutter });
    commit('New comic. Pick a layout, then add your drawings.');
  });
  $('cs-sample').addEventListener('click', async () => { use(await sampleProject()); commit('Loaded the sample page.'); });

  function use(p) {
    project = p;
    pageIx = 0;
    sel = null;
    images.clear();
    fitCache = new Map();
    Object.keys(project.assets).forEach(loadImage);
    project.pages.forEach((pg) => pg.items.forEach(autoSize));
    $('cs-layouts').dataset.for = '';
    fitView();
  }

  /* ---------- sample page (art drawn here, so it ships with no image files) ---------- */
  async function svgAsset(svg, w, h) {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return { src: c.toDataURL('image/png'), w, h };
  }
  async function sampleProject() {
    const p = C.newProject('us', 'ltr');
    const F = C.FORMATS.us;
    const pg = p.pages[0];
    pg.layout = 'establish';
    pg.panels = C.layoutPanels('establish', F);
    const ink = 'stroke="#111" fill="none" stroke-linecap="round" stroke-linejoin="round"';
    const city = await svgAsset(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520"><rect width="900" height="520" fill="#fff"/>
      <g ${ink} stroke-width="5"><path d="M0 430 H900"/><path d="M40 430 V250 H130 V430 M130 430 V180 H230 V430 M250 430 V300 H330 V430 M350 430 V120 H440 V90 H470 V120 H520 V430 M540 430 V220 H640 V430 M660 430 V280 H760 V430 M780 430 V200 H880 V430"/>
      <path d="M455 90 V40"/></g><g stroke="#111" stroke-width="3">${Array.from({ length: 34 }, (_, i) => { const x = 60 + (i % 17) * 48, y = 210 + Math.floor(i / 17) * 70; return `<rect x="${x}" y="${y + (i % 3) * 30}" width="16" height="20" fill="${i % 4 ? '#fff' : '#111'}"/>`; }).join('')}</g>
      <circle cx="760" cy="90" r="40" ${ink} stroke-width="5"/><path d="M0 470 Q450 455 900 470 M0 500 Q450 490 900 500" ${ink} stroke-width="3"/></svg>`, 1800, 1040);
    const face = await svgAsset(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420"><rect width="400" height="420" fill="#fff"/>
      <g ${ink} stroke-width="6"><path d="M110 170 Q100 330 200 360 Q300 330 290 170"/><path d="M95 190 Q80 70 200 60 Q330 60 305 190 Q280 120 250 140 Q220 95 190 140 Q150 110 120 160 Z" fill="#111"/>
      <ellipse cx="160" cy="230" rx="24" ry="30"/><ellipse cx="245" cy="230" rx="24" ry="30"/><circle cx="165" cy="238" r="11" fill="#111"/><circle cx="250" cy="238" r="11" fill="#111"/>
      <path d="M135 190 L180 198 M270 190 L225 198"/><path d="M180 300 Q205 318 228 298"/><path d="M140 360 Q200 400 260 360 L300 420 M140 360 L100 420"/></g>
      <path d="M318 120 q14 26 0 40 q-14 -14 0 -40" fill="#9bd" stroke="#111" stroke-width="3"/></svg>`, 800, 840);
    const door = await svgAsset(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420"><rect width="400" height="420" fill="#fff"/>
      <g ${ink} stroke-width="6"><rect x="110" y="50" width="180" height="330"/><circle cx="260" cy="220" r="10" fill="#111"/><path d="M60 380 H340"/>
      <path d="M130 80 H270 V190 H130 Z M130 210 H270 V350 H130 Z" stroke-width="3"/></g><g stroke="#111" stroke-width="2">${Array.from({ length: 20 }, (_, i) => `<path d="M${20 + i * 18} 400 l12 -12"/>`).join('')}</g></svg>`, 800, 840);
    for (const [id, a] of [['acity', city], ['aface', face], ['adoor', door]]) p.assets[id] = { ...a, name: 'sample' };
    const order = C.panelOrder(pg.panels, 'ltr');
    order[0].art = { ...C.coverFit(city.w, city.h, order[0].pts), asset: 'acity' };
    order[1].art = { ...C.coverFit(face.w, face.h, order[1].pts), asset: 'aface' };
    order[2].art = { ...C.coverFit(door.w, door.h, order[2].pts), asset: 'adoor' };
    order[3].fx = 'focus';
    order[3].art = { ...C.coverFit(face.w, face.h, order[3].pts), asset: 'aface' };
    order[3].art.scale *= 1.6;
    order[4].fx = 'speed';
    const c = (k) => C.bbox(order[k].pts);
    const add = (kind, x, y, text, extra = {}) => { const it = { ...C.newItem(kind, x, y, F, text), ...extra }; pg.items.push(it); return it; };
    add('caption', c(0).x + 120, c(0).y + 32, 'Brickport City. *Tuesday.* 3:14 p.m.', { tail: undefined });
    const s1 = add('speech', c(1).x + 150, c(1).y + 55, 'Did you hear that? It came from the *art room*.');
    s1.tail = { x: c(1).x + 150, y: c(1).y + 140 };
    const t1 = add('thought', c(2).x + 100, c(2).y + 60, 'The door was locked…');
    t1.tail = { x: c(2).x + 150, y: c(2).y + 140 };
    add('sfx', c(2).x + c(2).w - 62, c(2).y + c(2).h - 70, 'KNOCK\nKNOCK', { rot: -6, size: F.text * 2.3 });
    const sh = add('shout', c(3).x + 165, c(3).y + 55, "IT'S OPEN!");
    sh.tail = { x: c(3).x + 200, y: c(3).y + 150 };
    add('sfx', c(4).x + c(4).w / 2, c(4).y + c(4).h * 0.62, 'WHOOSH!', { rot: -10, fill: '#7dd3fc', size: F.text * 2.6 });
    const w = add('whisper', c(4).x + c(4).w - 110, c(4).y + 50, 'follow me…');
    w.tail = { x: c(4).x + c(4).w - 60, y: c(4).y + 130 };
    p.title = 'The Art Room Mystery';
    return C.validateProject(JSON.parse(JSON.stringify(p)));
  }

  /* ---------- start ---------- */
  const fontsReady = document.fonts
    ? Promise.all(Object.values(C.FONTS).map((f) => document.fonts.load(`24px "${f.family}"`).catch(() => {}))).then(() => { fitCache = new Map(); })
    : Promise.resolve();
  (async () => {
    const saved = await loadSaved();
    use(saved || await sampleProject());
    last = snapshot();
    await fontsReady;
    project.pages.forEach((pg) => pg.items.forEach((it) => { if (it.auto || it.kind === 'sfx') autoSize(it); }));
    sync();
    say(saved ? 'Welcome back: your comic was saved in this browser.' : 'This is a sample page. Click anything to edit it, or press New to start your own.');
    root.dataset.ready = 'true';
  })();
  window.ComicStudio = { get project() { return project; }, select(s) { sel = s; sync(); }, renderExport, sampleProject };
}
