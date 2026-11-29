/* Radar scope for lessons/engineering/mechanical-and-civil-design/air-traffic-control.html.
 * Model in flight-radar-core.js (window.FlightRadar). Mounts on [data-atc-scope]:
 *   data-sample="…json"   recorded snapshot (assets/data/flights/), replayed by dead reckoning
 *   data-relay="https://…" optional caching relay for live traffic; without one the Live button explains why it's off
 */
(function () {
  'use strict';
  const F = window.FlightRadar;
  const root = document.querySelector('[data-atc-scope]');
  if (!F || !root || !window.SimKit) return;

  const host = root.closest('section') || root;     // the controls sit above the scope in the same section
  const $ = (sel) => host.querySelector(sel);
  const canvas = $('canvas');
  const info = $('[data-atc-info]');
  const alerts = $('[data-atc-alerts]');
  const clock = $('[data-atc-clock]');
  const status = $('[data-atc-status]');
  const playBtn = $('[data-atc-play]');
  const relay = (root.dataset.relay || '').trim();

  const LOOP_S = 600;                 // the replay runs ten minutes, then starts over
  const TRAIL_EVERY = 12, TRAIL_N = 6;
  const LOW_FT = 4000;
  const state = {
    mode: 'recorded', base: [], center: [0, 0], name: '', t: 0, speed: 4, playing: true,
    range: 40, vectors: true, selected: -1, list: [], trails: [], conflicts: [], lastTrail: -1e9,
    liveTimer: null, liveAt: 0,
  };

  let ctx = null, W = 0, H = 0, ready = false;
  const view = SimKit.canvas2d(canvas, { box: canvas.parentElement, onResize(c, w, h) { ctx = c; W = w; H = h; if (ready) draw(); } });
  ctx = view.ctx; W = view.width; H = view.height;

  const scale = () => (Math.min(W, H) / 2 - 14) / state.range;           // px per nm
  const toScreen = (ac) => {
    const p = F.toLocal(ac.lat, ac.lon, state.center), k = scale();
    return { x: W / 2 + p.x * k, y: H / 2 - p.y * k };
  };

  function setData(list, center, name) {
    state.base = list; state.center = center; state.name = name;
    state.t = 0; state.trails = list.map(() => []); state.lastTrail = -1e9; state.selected = -1;
    step(0);
  }

  function step(dt) {
    if (state.playing) state.t += dt * state.speed;
    if (state.mode === 'recorded' && state.t > LOOP_S) { state.t = 0; state.trails = state.base.map(() => []); state.lastTrail = -1e9; }
    const since = state.mode === 'live' ? (Date.now() - state.liveAt) / 1000 : state.t;
    state.list = state.base.map((a) => F.advance(a, since));
    if (state.t - state.lastTrail >= TRAIL_EVERY || state.t < state.lastTrail) {
      state.lastTrail = state.t;
      state.list.forEach((a, i) => { const tr = state.trails[i] || (state.trails[i] = []); tr.push({ lat: a.lat, lon: a.lon }); if (tr.length > TRAIL_N) tr.shift(); });
    }
    state.conflicts = F.conflicts(state.list);
  }

  const COL = { bg: '#06140f', ring: 'rgba(120,220,170,.22)', label: '#8fe3b8', air: '#5ef2a0', ground: '#6d8a7c', sel: '#ffd34d', bad: '#ff5d5d', text: '#d7ffe9' };

  function draw() {
    if (!ctx || !W) return;
    const k = scale(), cx = W / 2, cy = H / 2;
    ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
    // range rings every 10 nm, compass ticks every 10°
    ctx.strokeStyle = COL.ring; ctx.lineWidth = 1; ctx.fillStyle = COL.label; ctx.font = '11px ui-monospace, monospace';
    const ringStep = state.range <= 20 ? 5 : 10;
    for (let r = ringStep; r <= state.range; r += ringStep) {
      ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, Math.PI * 2); ctx.stroke();
      ctx.fillText(r + ' nm', cx + 3, cy - r * k + 12);
    }
    const R = state.range * k;
    for (let d = 0; d < 360; d += 10) {
      const a = d * Math.PI / 180, l = d % 30 ? 6 : 12;
      ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); ctx.lineTo(cx + Math.sin(a) * (R - l), cy - Math.cos(a) * (R - l)); ctx.stroke();
      if (d % 90 === 0) { ctx.textAlign = 'center'; ctx.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d], cx + Math.sin(a) * (R - 22), cy - Math.cos(a) * (R - 22) + 4); }
    }
    ctx.textAlign = 'left';
    // the airport
    ctx.strokeStyle = COL.label; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); ctx.stroke();

    const bad = new Set(); state.conflicts.forEach((c) => { bad.add(c.a); bad.add(c.b); });
    ctx.font = '600 11px ui-monospace, monospace';
    state.list.forEach((a, i) => {
      const p = toScreen(a);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) return;
      const sel = i === state.selected, col = sel ? COL.sel : bad.has(i) ? COL.bad : a.alt ? COL.air : COL.ground;
      // history trail
      ctx.fillStyle = col;
      (state.trails[i] || []).forEach((q, n, arr) => { if (n === arr.length - 1) return; const s = toScreen(q); ctx.globalAlpha = .2 + .5 * n / arr.length; ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3); });
      ctx.globalAlpha = 1;
      // one-minute vector: where it will be in 60 s if nobody changes anything
      if (state.vectors && a.alt) {
        const f = toScreen(F.advance(a, 60));
        ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(f.x, f.y); ctx.stroke();
      }
      ctx.fillStyle = col; ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      if (bad.has(i)) { ctx.strokeStyle = COL.bad; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * k / 2, 0, Math.PI * 2); ctx.stroke(); }
      // Planes low over the field are the tower's (and pile up on the airport): full blocks only when zoomed in or picked.
      const low = a.alt < LOW_FT;
      if (sel || (a.alt && (!low || state.range <= 20))) {
        const [l1, l2] = F.dataBlock(a);
        ctx.fillStyle = sel ? COL.sel : col === COL.bad ? COL.bad : COL.text;
        ctx.fillText(l1, p.x + 8, p.y - 4); ctx.fillText(l2, p.x + 8, p.y + 9);
      }
    });
    ctx.fillStyle = COL.label; ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(state.name + (state.mode === 'live' ? ' · LIVE' : ' · recorded'), 10, H - 10);
  }

  function fmtClock(s) { s = Math.floor(s); return 'T+' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

  function showInfo() {
    const a = state.list[state.selected];
    if (!a) { info.innerHTML = '<p class="atc-hint">Click a plane on the scope to read its data block in full.</p>'; return; }
    const here = { lat: state.center[0], lon: state.center[1] }, rb = F.rangeBearing(here, a);
    const sq = F.squawkMeaning(a.sq);
    const vs = (a.vs > 0 ? '+' : '') + a.vs.toLocaleString('en-US') + ' ft/min';
    const rows = [
      ['Callsign', (a.cs || 'Private plane (tail number hidden)') + (F.airline(a.cs) ? ' · ' + F.airline(a.cs) : '')],
      ['Aircraft type', a.type || 'unknown'],
      ['Altitude', a.alt ? F.flightLevel(a.alt) : 'on the ground'],
      ['Climb / descent', a.alt ? (a.vs ? vs + ' (' + F.phase(a) + ')' : 'level') : '—'],
      ['Ground speed', a.gs + ' kt  (' + Math.round(a.gs * 1.15078) + ' mph)'],
      ['Track', String(a.trk).padStart(3, '0') + '° true'],
      ['From the airport', rb.nm.toFixed(1) + ' nm, bearing ' + String(Math.round(rb.bearing) % 360).padStart(3, '0') + '°'],
      ['Squawk', (a.sq || '—') + (sq ? ' · ' + sq : '')],
    ];
    info.innerHTML = '<dl class="atc-dl">' + rows.map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>';
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let lastAlertKey = null;
  function showAlerts() {
    const key = state.conflicts.map((c) => c.a + '-' + c.b).join();
    if (key === lastAlertKey) return;
    lastAlertKey = key;
    alerts.innerHTML = state.conflicts.length
      ? state.conflicts.map((c) => { const a = state.list[c.a], b = state.list[c.b];
        return '<li><strong>' + esc(a.cs || 'GA') + ' &amp; ' + esc(b.cs || 'GA') + '</strong> ' + c.nm.toFixed(1) + ' nm apart, ' + c.ft + ' ft vertically</li>'; }).join('')
      : '<li class="atc-ok">No pairs inside 3 nm and 1,000 ft (above 4,000 ft).</li>';
  }

  ready = true;
  let uiTick = 0;
  SimKit.loop((dt) => {
    step(Math.min(dt, 0.25));
    draw();
    if ((uiTick += dt) > 0.25) { uiTick = 0; clock.textContent = state.mode === 'live' ? 'LIVE' : fmtClock(state.t); showAlerts(); if (state.selected >= 0) showInfo(); }
  }, { el: SimKit.stage(canvas) });

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    let best = -1, bd = 16;
    state.list.forEach((a, i) => { const p = toScreen(a), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
    state.selected = best; showInfo(); draw();
  });

  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(!state.playing));
  });
  $('[data-atc-reset]').addEventListener('click', () => { state.t = 0; state.trails = state.base.map(() => []); state.lastTrail = -1e9; });
  $('[data-atc-speed]').addEventListener('change', (e) => { state.speed = +e.target.value; });
  $('[data-atc-range]').addEventListener('change', (e) => { state.range = +e.target.value; draw(); });
  $('[data-atc-vectors]').addEventListener('change', (e) => { state.vectors = e.target.checked; draw(); });

  // ── data sources ──
  let sample = null;
  function useRecorded() {
    stopLive(); state.mode = 'recorded';
    setData(F.normalize({ ac: sample.aircraft }), sample.center, sample.name);
    status.textContent = sample.aircraft.length + ' aircraft recorded ' + sample.capturedAt.replace('T', ' ').replace('Z', ' UTC') + ' · data ' + sample.license;
  }
  function stopLive() { if (state.liveTimer) clearInterval(state.liveTimer); state.liveTimer = null; }
  async function pullLive() {
    try {
      const url = relay + (relay.includes('?') ? '&' : '?') + 'lat=' + state.center[0] + '&lon=' + state.center[1] + '&nm=' + 60;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const list = F.normalize(await res.json());
      state.base = list; state.liveAt = Date.now(); state.trails = list.map(() => []); state.lastTrail = -1e9;
      status.textContent = list.length + ' aircraft live · updated ' + new Date().toLocaleTimeString();
    } catch (err) {
      status.textContent = 'Live traffic did not load (' + err.message + '). Showing the recording instead.';
      useRecorded();
    }
  }
  const sourceBtns = host.querySelectorAll('[data-atc-source]');
  sourceBtns.forEach((b) => {
    if (b.dataset.atcSource === 'live' && !relay) { b.disabled = true; b.title = 'Live traffic needs the class relay (see Teacher notes).'; }
    b.addEventListener('click', () => {
      sourceBtns.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      if (b.dataset.atcSource === 'live') { state.mode = 'live'; state.trails = []; pullLive(); state.liveTimer = setInterval(pullLive, 10000); }
      else useRecorded();
    });
  });

  fetch(root.dataset.sample).then((r) => r.json()).then((d) => { sample = d; useRecorded(); showInfo(); })
    .catch(() => { status.textContent = 'The recorded traffic file did not load.'; });
})();
