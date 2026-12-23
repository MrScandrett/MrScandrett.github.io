// Wi-Fi & Bluetooth lesson: the four labs (coverage, neighbours, taking turns,
// Bluetooth hopping) and the check-yourself questions. The maths lives in
// wifi-radio-core.mjs; this file only draws and handles input.
import * as R from './wifi-radio-core.mjs';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const SK = window.SimKit;

const CH_COLORS = ['#38bdf8', '#f472b6', '#a3e635', '#fbbf24', '#c084fc', '#fb7185', '#2dd4bf', '#f97316', '#818cf8', '#facc15', '#4ade80', '#e879f9'];
const chColor = (band, ch) => {
  const list = R.BANDS[band].channels;
  if (band === '2.4') {
    if (ch === 1) return '#38bdf8';
    if (ch === 6) return '#4ade80';
    if (ch === 11) return '#fbbf24';
    return ['#f472b6', '#c084fc', '#2dd4bf', '#e879f9', '#fb7185', '#818cf8', '#f97316', '#a78bfa'][[2, 3, 4, 5, 7, 8, 9, 10].indexOf(ch)];
  }
  return CH_COLORS[list.indexOf(ch) % CH_COLORS.length];
};
const fmt = (v, d = 0) => Number(v).toFixed(d);

/** Pointer position in the canvas's own CSS pixels. Zoom-safe (⛶ present uses CSS zoom). */
function pointerXY(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (canvas.clientWidth / r.width), y: (e.clientY - r.top) * (canvas.clientHeight / r.height) };
}

/** Redraw on the next visible frame, at most once per frame. */
function scheduler(canvas, draw) {
  let pending = false;
  return function () {
    if (pending) return;
    pending = true;
    const run = () => { pending = false; draw(); };
    if (SK && SK.frame) SK.frame(canvas, run); else requestAnimationFrame(run);
  };
}

function sizer(canvas, onResize) {
  if (SK && SK.canvas2d) return SK.canvas2d(canvas, { onResize });
  const ctx = canvas.getContext('2d');
  const s = { ctx, width: 0, height: 0 };
  const fit = () => {
    const box = canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    s.width = box.clientWidth; s.height = box.clientHeight;
    canvas.width = s.width * dpr; canvas.height = s.height * dpr;
    canvas.style.width = s.width + 'px'; canvas.style.height = s.height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize && onResize();
  };
  new ResizeObserver(fit).observe(canvas.parentElement);
  fit();
  return s;
}

/* ── Lab 1: coverage map ──────────────────────────────────────────── */

const PLANS = {
  house: {
    label: 'House', w: 16, h: 10,
    routers: [{ x: 1.6, y: 8.6 }], phone: { x: 14, y: 2.4 },
    walls: [
      [6, 0, 6, 4, 'drywall'], [6, 6, 6, 10, 'drywall'], [6, 4, 7.4, 4, 'drywall'], [8.8, 4, 10, 4, 'drywall'],
      [10, 0, 10, 4.2, 'brick'], [10, 5.8, 10, 10, 'brick'], [10, 5, 16, 5, 'drywall'],
      [13, 7.4, 16, 7.4, 'drywall'], [13, 7.4, 13, 10, 'drywall'], [7, 0.4, 8.6, 0.4, 'metal']
    ]
  },
  school: {
    label: 'School corridor', w: 16, h: 10,
    routers: [{ x: 1.5, y: 5 }], phone: { x: 14, y: 1.8 },
    walls: [
      [0, 3.8, 16, 3.8, 'concrete'], [0, 6.2, 16, 6.2, 'concrete'],
      [4, 0, 4, 3.8, 'concrete'], [8, 0, 8, 3.8, 'concrete'], [12, 0, 12, 3.8, 'concrete'],
      [4, 6.2, 4, 10, 'concrete'], [8, 6.2, 8, 10, 'concrete'], [12, 6.2, 12, 10, 'concrete']
    ]
  },
  open: { label: 'Open-plan office', w: 16, h: 10, routers: [{ x: 8, y: 5 }], phone: { x: 15, y: 9 }, walls: [[11, 2, 11, 8, 'glass']] }
};

function heatColor(dbm) {
  // dBm → RGBA. Strong green … yellow … red … nothing.
  const stops = [[-45, [34, 197, 94]], [-60, [132, 204, 22]], [-67, [234, 179, 8]], [-75, [249, 115, 22]], [-85, [220, 38, 38]], [-92, [127, 29, 29]]];
  if (dbm <= -92) return [0, 0, 0, 0];
  if (dbm >= -45) return [...stops[0][1], 190];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    if (dbm <= a && dbm >= b) {
      const t = (a - dbm) / (a - b);
      const alpha = 190 - (i === stops.length - 2 ? t * 120 : 0);
      return [0, 1, 2].map((k) => Math.round(ca[k] + (cb[k] - ca[k]) * t)).concat(alpha);
    }
  }
  return [0, 0, 0, 0];
}

function initCoverage() {
  const canvas = $('#wb-cov');
  if (!canvas) return;
  const st = { band: '2.4', tool: 'move', material: 'drywall', walls: [], routers: [], phone: null, w: 16, h: 10, drag: null, draft: null, keyTarget: 'r0', grid: null };
  let redraw = () => {};
  const view = sizer(canvas, () => redraw());
  const off = document.createElement('canvas');

  function load(key) {
    const p = PLANS[key];
    st.w = p.w; st.h = p.h;
    st.walls = p.walls.map(([x1, y1, x2, y2, material]) => ({ x1, y1, x2, y2, material }));
    st.routers = p.routers.map((r) => ({ ...r }));
    st.phone = { ...p.phone };
    st.keyTarget = 'r0';
    syncKeySelect();
    recompute();
  }
  function recompute() {
    st.grid = R.coverageGrid({ w: st.w, h: st.h, walls: st.walls, routers: st.routers }, { band: st.band, cell: 0.2 });
    off.width = st.grid.cols; off.height = st.grid.rows;
    const octx = off.getContext('2d');
    const img = octx.createImageData(st.grid.cols, st.grid.rows);
    st.grid.data.forEach((v, i) => { const c = heatColor(v); img.data.set(c, i * 4); });
    octx.putImageData(img, 0, 0);
    readout();
    redraw();
  }
  const scale = () => Math.min(view.width / st.w, view.height / st.h);
  const toPx = (p) => ({ x: p.x * scale(), y: p.y * scale() });
  const toM = (p) => ({ x: Math.max(0.1, Math.min(st.w - 0.1, p.x / scale())), y: Math.max(0.1, Math.min(st.h - 0.1, p.y / scale())) });

  redraw = scheduler(canvas, () => {
    const ctx = view.ctx, s = scale();
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, view.width, view.height);
    if (st.grid) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, st.grid.cols * st.grid.cell * s, st.grid.rows * st.grid.cell * s);
    }
    // 1 m grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let x = 1; x < st.w; x++) { ctx.beginPath(); ctx.moveTo(x * s, 0); ctx.lineTo(x * s, st.h * s); ctx.stroke(); }
    for (let y = 1; y < st.h; y++) { ctx.beginPath(); ctx.moveTo(0, y * s); ctx.lineTo(st.w * s, y * s); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(226,232,240,0.7)'; ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, st.w * s - 2, st.h * s - 2);
    const drawWall = (w, dashed) => {
      ctx.strokeStyle = R.MATERIALS[w.material].color;
      ctx.lineWidth = w.material === 'concrete' || w.material === 'brick' ? 6 : w.material === 'metal' ? 7 : 4;
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(w.x1 * s, w.y1 * s); ctx.lineTo(w.x2 * s, w.y2 * s); ctx.stroke();
      ctx.setLineDash([]);
    };
    st.walls.forEach((w) => drawWall(w, false));
    if (st.draft) drawWall(st.draft, true);
    // line of sight from the nearest router to the phone
    const best = bestRouter();
    if (best) {
      const a = toPx(best.r), b = toPx(st.phone);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    }
    st.routers.forEach((r, i) => {
      const p = toPx(r);
      ctx.fillStyle = '#0ea5e9'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - 13, p.y - 9, 26, 18, 4) : ctx.rect(p.x - 13, p.y - 9, 26, 18); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x - 7, p.y - 9); ctx.lineTo(p.x - 10, p.y - 18); ctx.moveTo(p.x + 7, p.y - 9); ctx.lineTo(p.x + 10, p.y - 18); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), p.x, p.y + 1);
    });
    const ph = toPx(st.phone);
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(ph.x - 7, ph.y - 12, 14, 24, 3) : ctx.rect(ph.x - 7, ph.y - 12, 14, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ph.x - 4, ph.y - 8, 8, 13);
    // scale bar
    ctx.fillStyle = 'rgba(226,232,240,0.9)'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillRect(10, st.h * s - 14, 2 * s, 3); ctx.fillText('2 m', 10, st.h * s - 20);
  });

  function bestRouter() {
    let best = null;
    st.routers.forEach((r, i) => {
      const dbm = R.rssiAt(r, st.phone, { band: st.band, walls: st.walls });
      if (!best || dbm > best.dbm) best = { r, i, dbm };
    });
    return best;
  }

  function readout() {
    const b = bestRouter();
    const lab = R.signalLabel(b.dbm);
    const rate = R.rateForSnr(b.dbm - R.NOISE_FLOOR_DBM);
    const crossed = st.walls.filter((w) => R.segmentsCross(b.r, st.phone, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }));
    const dist = Math.hypot(b.r.x - st.phone.x, b.r.y - st.phone.y);
    $('#wb-cov-dbm').textContent = `${fmt(b.dbm)} dBm`;
    $('#wb-cov-bars').textContent = '▂▄▆█'.slice(0, lab.bars).padEnd(4, '·');
    $('#wb-cov-word').textContent = lab.word;
    $('#wb-cov-rate').textContent = rate.mcs < 0 ? 'no link' : `about ${fmt(rate.mbps)} Mbps (one stream, 20 MHz)`;
    $('#wb-cov-path').textContent = `${fmt(dist, 1)} m from router ${b.i + 1}, through ${crossed.length} wall${crossed.length === 1 ? '' : 's'}` +
      (crossed.length ? ` (${crossed.map((w) => R.MATERIALS[w.material].label.toLowerCase()).join(', ')})` : '');
    $('#wb-cov-share').textContent = `${fmt(R.coverageShare(st.grid, -67) * 100)}%`;
  }

  function hit(m) {
    const near = (p, r) => Math.hypot(p.x - m.x, p.y - m.y) < r;
    if (near(st.phone, 0.6)) return { kind: 'phone' };
    const i = st.routers.findIndex((r) => near(r, 0.7));
    if (i >= 0) return { kind: 'router', i };
    return null;
  }
  function wallNear(m) {
    let best = -1, bd = 0.45;
    st.walls.forEach((w, i) => {
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
      const t = Math.max(0, Math.min(1, ((m.x - w.x1) * dx + (m.y - w.y1) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(w.x1 + t * dx - m.x, w.y1 + t * dy - m.y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const m = toM(pointerXY(canvas, e));
    canvas.setPointerCapture(e.pointerId);
    if (st.tool === 'move') {
      const h = hit(m);
      if (h) { st.drag = h; st.keyTarget = h.kind === 'phone' ? 'phone' : 'r' + h.i; syncKeySelect(); }
    } else if (st.tool === 'wall') {
      const snap = (v) => Math.round(v * 5) / 5;
      st.draft = { x1: snap(m.x), y1: snap(m.y), x2: snap(m.x), y2: snap(m.y), material: st.material };
    } else if (st.tool === 'erase') {
      const i = wallNear(m);
      if (i >= 0) { st.walls.splice(i, 1); recompute(); }
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const m = toM(pointerXY(canvas, e));
    if (st.drag) {
      const target = st.drag.kind === 'phone' ? st.phone : st.routers[st.drag.i];
      target.x = m.x; target.y = m.y;
      if (st.drag.kind === 'phone') { readout(); redraw(); } else recompute();
    } else if (st.draft) {
      const snap = (v) => Math.round(v * 5) / 5;
      st.draft.x2 = snap(m.x); st.draft.y2 = snap(m.y);
      redraw();
    } else if (st.tool === 'move') {
      canvas.style.cursor = hit(m) ? 'grab' : 'default';
    } else canvas.style.cursor = 'crosshair';
  });
  const end = () => {
    if (st.draft) {
      const d = st.draft;
      if (Math.hypot(d.x2 - d.x1, d.y2 - d.y1) > 0.3 && st.walls.length < 40) { st.walls.push(d); }
      st.draft = null;
      recompute();
    }
    st.drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 1 : 0.25;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    const target = st.keyTarget === 'phone' ? st.phone : st.routers[Number(st.keyTarget.slice(1))] || st.routers[0];
    target.x = Math.max(0.1, Math.min(st.w - 0.1, target.x + d[0]));
    target.y = Math.max(0.1, Math.min(st.h - 0.1, target.y + d[1]));
    recompute();
  });

  function syncKeySelect() {
    const sel = $('#wb-cov-key');
    sel.innerHTML = st.routers.map((_, i) => `<option value="r${i}">Router ${i + 1}</option>`).join('') + '<option value="phone">Phone</option>';
    sel.value = st.keyTarget;
    $('#wb-cov-add').disabled = st.routers.length >= 3;
    $('#wb-cov-remove').disabled = st.routers.length <= 1;
  }
  $('#wb-cov-key').addEventListener('change', (e) => { st.keyTarget = e.target.value; });
  $('#wb-cov-plan').addEventListener('change', (e) => load(e.target.value));
  $('#wb-cov-band').addEventListener('change', (e) => { st.band = e.target.value; recompute(); });
  $('#wb-cov-material').addEventListener('change', (e) => { st.material = e.target.value; });
  $$('[data-cov-tool]').forEach((b) => b.addEventListener('click', () => {
    st.tool = b.dataset.covTool;
    $$('[data-cov-tool]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    canvas.style.cursor = st.tool === 'move' ? 'default' : 'crosshair';
  }));
  $('#wb-cov-add').addEventListener('click', () => {
    if (st.routers.length >= 3) return;
    st.routers.push({ x: st.w / 2, y: st.h / 2 });
    st.keyTarget = 'r' + (st.routers.length - 1);
    syncKeySelect(); recompute();
  });
  $('#wb-cov-remove').addEventListener('click', () => {
    if (st.routers.length <= 1) return;
    st.routers.pop();
    st.keyTarget = 'r0';
    syncKeySelect(); recompute();
  });
  $('#wb-cov-clear').addEventListener('click', () => { st.walls = []; recompute(); });

  load('house');
  window.__wbCoverage = st; // for the browser check
}

/* ── Lab 2: neighbours ────────────────────────────────────────────── */

const BLOCK = {
  w: 20, h: 16,
  walls: [{ x1: 10, y1: 0, x2: 10, y2: 16, material: 'brick' }, { x1: 0, y1: 8, x2: 20, y2: 8, material: 'brick' }],
  flats: [
    { name: 'A', x: 3, y: 3, client: { x: 8, y: 6 } }, { name: 'B', x: 17, y: 3, client: { x: 12, y: 6 } },
    { name: 'C', x: 3, y: 13, client: { x: 7, y: 10 } }, { name: 'D', x: 17, y: 13, client: { x: 12, y: 10 } }
  ]
};

function initNeighbours() {
  const canvas = $('#wb-nb');
  const spec = $('#wb-nb-spec');
  if (!canvas) return;
  const st = { band: '2.4', chs: [1, 1, 1, 1], report: [] };
  let redraw = () => {};
  const view = sizer(canvas, () => redraw());
  const sview = sizer(spec, () => redraw());
  const selects = $$('[data-nb-flat]');

  function fillSelects() {
    const list = R.BANDS[st.band].channels;
    selects.forEach((sel, i) => {
      sel.innerHTML = list.map((c) => `<option value="${c}">${c}</option>`).join('');
      if (!list.includes(st.chs[i])) st.chs[i] = list[0];
      sel.value = String(st.chs[i]);
    });
  }
  function routers() { return BLOCK.flats.map((f, i) => ({ x: f.x, y: f.y, client: f.client, ch: st.chs[i] })); }
  function update() {
    st.report = R.neighbourReport(routers(), { band: st.band, walls: BLOCK.walls });
    const rows = st.report.map((r, i) => {
      const f = BLOCK.flats[i];
      const turns = r.sharesWith.map((j) => BLOCK.flats[j].name).join(', ') || 'nobody';
      const over = r.interferers.map((j) => BLOCK.flats[j].name).join(', ') || 'nobody';
      const pct = Math.round(r.score * 100);
      return `<tr><th scope="row">${f.name}</th><td>${st.chs[i]}</td><td>${turns}</td><td>${over}</td><td>${fmt(r.sinr)} dB</td>` +
        `<td><span class="wb-bar" style="--v:${pct}%"></span> ${fmt(r.mbps)} Mbps</td></tr>`;
    }).join('');
    $('#wb-nb-table').innerHTML = rows;
    const total = st.report.reduce((s, r) => s + r.score, 0);
    $('#wb-nb-total').textContent = `${fmt(total, 2)} of 4`;
    redraw();
  }
  redraw = scheduler(canvas, () => {
    const ctx = view.ctx;
    const s = Math.min(view.width / BLOCK.w, view.height / BLOCK.h);
    const ox = (view.width - BLOCK.w * s) / 2;
    const P = (p) => ({ x: ox + p.x * s, y: p.y * s });
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, view.width, view.height);
    ctx.strokeStyle = 'rgba(226,232,240,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(ox + 1, 1, BLOCK.w * s - 2, BLOCK.h * s - 2);
    BLOCK.walls.forEach((w) => { ctx.strokeStyle = R.MATERIALS[w.material].color; ctx.lineWidth = 6; ctx.beginPath(); const a = P({ x: w.x1, y: w.y1 }), b = P({ x: w.x2, y: w.y2 }); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); });
    // links
    const drawn = new Set();
    st.report.forEach((r, i) => {
      r.sharesWith.forEach((j) => {
        const key = [i, j].sort().join('-'); if (drawn.has(key)) return; drawn.add(key);
        const a = P(BLOCK.flats[i]), b = P(BLOCK.flats[j]);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      });
      r.interferers.forEach((j) => {
        const a = P(BLOCK.flats[j]), b = P(BLOCK.flats[i].client);
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
        const n = 14; ctx.beginPath();
        for (let k = 0; k <= n; k++) {
          const t = k / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
          const nx = -(b.y - a.y), ny = b.x - a.x, L = Math.hypot(nx, ny) || 1, o = (k % 2 ? 4 : -4) * (k > 0 && k < n ? 1 : 0);
          k ? ctx.lineTo(x + nx / L * o, y + ny / L * o) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      });
    });
    BLOCK.flats.forEach((f, i) => {
      const p = P(f), c = P(f.client), col = chColor(st.band, st.chs[i]);
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b1220'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(st.chs[i]), p.x, p.y + 1);
      ctx.fillStyle = '#e2e8f0'; ctx.font = '700 14px system-ui, sans-serif';
      const lx = f.x < 10 ? ox + 18 : ox + BLOCK.w * s - 18, ly = f.y < 8 ? 18 : BLOCK.h * s - 16;
      ctx.fillText(`Flat ${f.name}`, lx + (f.x < 10 ? 24 : -24), ly);
    });
    // spectrum
    const sc = sview.ctx, W = sview.width, H = sview.height;
    sc.clearRect(0, 0, W, H); sc.fillStyle = '#0b1220'; sc.fillRect(0, 0, W, H);
    const list = R.BANDS[st.band].channels;
    let X;
    if (st.band === '2.4') {
      const f0 = 2398, f1 = 2476;
      X = (ch) => 20 + (R.channelCenterMHz('2.4', ch) - f0) / (f1 - f0) * (W - 40);
      var halfW = 10 / (f1 - f0) * (W - 40);
    } else {
      X = (ch) => 20 + (list.indexOf(ch) + 0.5) / list.length * (W - 40);
      var halfW = (W - 40) / list.length / 2;
    }
    sc.strokeStyle = 'rgba(226,232,240,0.5)'; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(10, H - 24); sc.lineTo(W - 10, H - 24); sc.stroke();
    sc.fillStyle = 'rgba(226,232,240,0.85)'; sc.font = '11px system-ui, sans-serif'; sc.textAlign = 'center'; sc.textBaseline = 'alphabetic';
    list.forEach((ch) => sc.fillText(String(ch), X(ch), H - 8));
    const stack = {};
    st.chs.forEach((ch, i) => {
      const k = stack[ch] = (stack[ch] || 0) + 1;
      const x = X(ch), base = H - 24, top = 18 + (k - 1) * 12;
      const col = chColor(st.band, ch);
      sc.fillStyle = col + '33'; sc.strokeStyle = col; sc.lineWidth = 2;
      sc.beginPath(); sc.moveTo(x - halfW, base); sc.bezierCurveTo(x - halfW + 6, top, x + halfW - 6, top, x + halfW, base); sc.closePath(); sc.fill(); sc.stroke();
      sc.fillStyle = '#f8fafc'; sc.font = '700 12px system-ui, sans-serif';
      sc.fillText(BLOCK.flats[i].name, x, top + 16);
    });
  });

  selects.forEach((sel, i) => sel.addEventListener('change', () => { st.chs[i] = Number(sel.value); update(); }));
  $('#wb-nb-band').addEventListener('change', (e) => {
    st.band = e.target.value;
    st.chs = st.band === '2.4' ? [1, 1, 1, 1] : [36, 36, 36, 36];
    fillSelects(); update();
  });
  $$('[data-nb-preset]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.nbPreset;
    if (st.band !== '2.4') { st.band = '2.4'; $('#wb-nb-band').value = '2.4'; }
    st.chs = v.split(',').map(Number);
    fillSelects(); update();
  }));
  $('#wb-nb-suggest').addEventListener('click', () => {
    st.chs = R.suggestChannels(routers(), { band: st.band, walls: BLOCK.walls });
    fillSelects(); update();
  });
  fillSelects(); update();
  window.__wbNeighbours = st;
}

/* ── Lab 3: taking turns (CSMA/CA) ────────────────────────────────── */

function initTurns() {
  const canvas = $('#wb-csma');
  if (!canvas) return;
  const st = { n: 4, rts: false, seed: 1, run: null, t: 0, speed: 40, playing: true };
  let view = null;
  view = sizer(canvas, () => draw());
  const WINDOW = 160; // slots on screen

  function rebuild() {
    st.run = R.csmaSimulate({ stations: st.n, slots: 6000, seed: st.seed, rts: st.rts });
    st.t = 0;
    $('#wb-csma-n-v').textContent = String(st.n);
  }
  function stats() {
    let ok = 0, bad = 0, air = 0;
    for (const e of st.run.events) {
      if (e.t > st.t) break;
      if (e.ok) { ok++; air += e.dur - (st.rts ? 2 : 0); } else bad++;
    }
    $('#wb-csma-ok').textContent = String(ok);
    $('#wb-csma-bad').textContent = String(bad);
    $('#wb-csma-air').textContent = st.t > 0 ? `${fmt(Math.min(100, air / st.t * 100))}%` : '–';
  }
  function draw() {
    if (!st.run || !view) return;
    const ctx = view.ctx, W = view.width, H = view.height;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const left = 74, right = W - 10, top = 30, airH = 22;
    const rowH = Math.max(6, Math.min(26, (H - top - airH - 24) / st.n));
    const t0 = Math.max(0, st.t - WINDOW * 0.85);
    const X = (t) => left + (t - t0) / WINDOW * (right - left);
    ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0'; ctx.fillText('The air', left - 8, top + airH / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(left, top, right - left, airH);
    for (let i = 0; i < st.n; i++) {
      const y = top + airH + 8 + i * rowH;
      if (rowH >= 11) { ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.fillText(i === 0 ? 'Laptop 1' : `${i + 1}`, left - 8, y + rowH / 2); }
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)'; ctx.fillRect(left, y, right - left, rowH - 1);
    }
    for (const e of st.run.events) {
      if (e.t > st.t) break;
      if (e.t + e.dur < t0) continue;
      const x0 = Math.max(left, X(e.t)), x1 = Math.min(X(Math.min(e.t + e.dur, st.t)), right);
      if (x1 <= x0) continue;
      ctx.fillStyle = e.ok ? '#22c55e' : '#ef4444';
      ctx.fillRect(x0, top + 2, x1 - x0, airH - 4);
      for (const w of e.who) ctx.fillRect(x0, top + airH + 8 + w * rowH + 1, x1 - x0, rowH - 3);
    }
    const nx = X(st.t);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(nx, top - 6); ctx.lineTo(nx, H - 10); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#e2e8f0';
    ctx.fillText('green = one sender, delivered   red = two picked the same slot: collision', left, 14);
  }
  const loop = SK && SK.loop ? SK.loop((dt) => {
    if (!st.playing) return;
    st.t += dt * st.speed;
    const last = st.run.events[st.run.events.length - 1];
    if (st.t > last.t + last.dur) { st.seed++; rebuild(); }
    stats(); draw();
  }, { el: SK.stage ? SK.stage(canvas) : canvas, maxDt: 0.1 }) : null;

  $('#wb-csma-n').addEventListener('input', (e) => { st.n = Number(e.target.value); rebuild(); stats(); draw(); });
  $('#wb-csma-rts').addEventListener('change', (e) => { st.rts = e.target.checked; rebuild(); stats(); draw(); });
  $('#wb-csma-speed').addEventListener('input', (e) => { st.speed = Number(e.target.value); });
  $('#wb-csma-play').addEventListener('click', (e) => {
    st.playing = !st.playing;
    e.currentTarget.textContent = st.playing ? '⏸ Pause' : '▶ Play';
    e.currentTarget.setAttribute('aria-pressed', String(!st.playing));
  });
  rebuild(); stats(); draw();
  window.__wbTurns = st;
  return loop;
}

/* ── Lab 4: Bluetooth hopping ─────────────────────────────────────── */

function initBluetooth() {
  const canvas = $('#wb-bt');
  if (!canvas) return;
  const st = { mode: 'classic', afh: false, busy: [6], hops: [], next: 0, rate: 6, acc: 0, lost: 0, total: 0, seq: [], interval: 100, playing: true };
  let view = null;
  view = sizer(canvas, () => draw());
  const ROWS = 40;

  function build() {
    const used = st.afh ? R.afhMap(st.mode, st.busy) : null;
    if (st.mode === 'classic') st.seq = R.classicHops(4000, { seed: 11, used }).map((k) => ({ mhz: R.btClassicMHz(k), w: 1, label: k }));
    else {
      const adv = R.BLE_ADVERTISING.map((c) => ({ mhz: R.bleMHz(c), w: 2, label: c, adv: true }));
      st.seq = adv.concat(R.bleHops(4000, { hopIncrement: 7, used }).map((c) => ({ mhz: R.bleMHz(c), w: 2, label: c })));
    }
    st.hops = []; st.next = 0; st.lost = 0; st.total = 0;
    const map = st.afh ? R.afhMap(st.mode, st.busy) : null;
    $('#wb-bt-map').textContent = st.mode === 'classic'
      ? `${map ? map.length : 79} of 79 channels in use`
      : `${map ? map.length : 37} of 37 data channels in use (+3 advertising)`;
    $('#wb-bt-le').hidden = st.mode !== 'le';
    battery();
    stats();
  }
  function battery() {
    const b = R.bleBatteryDays({ intervalMs: st.interval });
    $('#wb-bt-int-v').textContent = st.interval >= 1000 ? `${fmt(st.interval / 1000, 1)} s` : `${st.interval} ms`;
    $('#wb-bt-duty').textContent = `${fmt(b.dutyPercent, b.dutyPercent < 1 ? 2 : 1)}%`;
    $('#wb-bt-life').textContent = b.days > 60 ? `about ${fmt(b.days / 30.4)} months` : b.days > 2 ? `about ${fmt(b.days)} days` : `about ${fmt(b.days * 24)} hours`;
  }
  function stats() {
    $('#wb-bt-total').textContent = String(st.total);
    $('#wb-bt-lost').textContent = String(st.lost);
    $('#wb-bt-pct').textContent = st.total ? `${fmt(st.lost / st.total * 100)}%` : '–';
  }
  function step() {
    const h = st.seq[st.next % st.seq.length];
    st.next++;
    const hit = R.insideWifi(h.mhz, st.busy);
    st.hops.unshift({ ...h, hit });
    if (st.hops.length > ROWS) st.hops.pop();
    if (!h.adv) { st.total++; if (hit) st.lost++; }
  }
  function draw() {
    if (!view) return;
    const ctx = view.ctx, W = view.width, H = view.height;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
    const left = 12, right = W - 12, top = 44, bottom = H - 30;
    const f0 = 2400, f1 = 2484;
    const X = (f) => left + (f - f0) / (f1 - f0) * (right - left);
    // Wi-Fi channels
    st.busy.forEach((ch) => {
      const c = R.channelCenterMHz('2.4', ch);
      const x0 = X(c - 10), x1 = X(c + 10);
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, 'rgba(249,115,22,0.05)'); g.addColorStop(0.15, 'rgba(249,115,22,0.32)'); g.addColorStop(0.85, 'rgba(249,115,22,0.32)'); g.addColorStop(1, 'rgba(249,115,22,0.05)');
      ctx.fillStyle = g; ctx.fillRect(x0, top, x1 - x0, bottom - top);
      ctx.fillStyle = '#fdba74'; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(`Wi-Fi ch ${ch}`, (x0 + x1) / 2, top - 6);
    });
    // axis
    ctx.strokeStyle = 'rgba(226,232,240,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(left, bottom); ctx.lineTo(right, bottom); ctx.stroke();
    ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let f = 2400; f <= 2480; f += 10) ctx.fillText(String(f), X(f), bottom + 16);
    ctx.textAlign = 'right'; ctx.fillText('MHz', right, bottom + 28);
    // hops (newest at the bottom, scrolling up)
    const rowH = (bottom - top) / ROWS;
    st.hops.forEach((h, i) => {
      const y = bottom - (i + 1) * rowH;
      const x0 = X(h.mhz - h.w / 2), x1 = X(h.mhz + h.w / 2);
      ctx.globalAlpha = Math.max(0.2, 1 - i / ROWS);
      ctx.fillStyle = h.adv ? '#c084fc' : h.hit ? '#ef4444' : '#22d3ee';
      ctx.fillRect(x0, y + 1, Math.max(3, x1 - x0), rowH - 2);
      if (h.hit && rowH > 6) { ctx.strokeStyle = '#fecaca'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0 - 3, y); ctx.lineTo(x1 + 3, y + rowH); ctx.moveTo(x1 + 3, y); ctx.lineTo(x0 - 3, y + rowH); ctx.stroke(); }
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left'; ctx.fillStyle = '#e2e8f0'; ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(st.mode === 'classic' ? 'Each bar is one hop: 1 MHz wide, 625 µs long. Newest at the bottom.' : 'Purple = advertising (37, 38, 39). Blue = connection hops, 2 MHz wide.', left, 14);
  }
  const loop = SK && SK.loop ? SK.loop((dt) => {
    if (!st.playing) return;
    st.acc += dt * st.rate;
    let moved = false;
    while (st.acc >= 1) { st.acc -= 1; step(); moved = true; }
    if (moved) { stats(); }
    draw();
  }, { el: SK.stage ? SK.stage(canvas) : canvas, maxDt: 0.25 }) : null;

  $$('[name="wb-bt-mode"]').forEach((r) => r.addEventListener('change', (e) => { st.mode = e.target.value; build(); draw(); }));
  $('#wb-bt-afh').addEventListener('change', (e) => { st.afh = e.target.checked; build(); draw(); });
  $$('[data-bt-busy]').forEach((c) => c.addEventListener('change', () => {
    st.busy = $$('[data-bt-busy]').filter((x) => x.checked).map((x) => Number(x.dataset.btBusy));
    build(); draw();
  }));
  $('#wb-bt-rate').addEventListener('input', (e) => { st.rate = Number(e.target.value); $('#wb-bt-rate-v').textContent = `${st.rate} hops/s`; });
  const ints = [8, 15, 30, 50, 100, 250, 500, 1000, 2000, 4000];
  $('#wb-bt-int').addEventListener('input', (e) => { st.interval = ints[Number(e.target.value)]; battery(); });
  $('#wb-bt-play').addEventListener('click', (e) => {
    st.playing = !st.playing;
    e.currentTarget.textContent = st.playing ? '⏸ Pause' : '▶ Play';
    e.currentTarget.setAttribute('aria-pressed', String(!st.playing));
  });
  build(); draw();
  window.__wbBluetooth = st;
  return loop;
}

/* ── Check-yourself questions ─────────────────────────────────────── */

function initQuestions() {
  $$('.wb-q').forEach((q) => {
    const fb = $('.wb-fb', q);
    $$('button[data-v]', q).forEach((b) => b.addEventListener('click', () => {
      const right = b.dataset.v === q.dataset.answer;
      $$('button[data-v]', q).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      q.classList.toggle('is-right', right);
      q.classList.toggle('is-wrong', !right);
      fb.textContent = (right ? 'Yes. ' : 'Not quite. ') + q.dataset.explain;
    }));
  });
}

function boot() {
  initCoverage();
  initNeighbours();
  initTurns();
  initBluetooth();
  initQuestions();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
