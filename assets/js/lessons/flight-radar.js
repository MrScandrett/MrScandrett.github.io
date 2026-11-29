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
  const mapChk = $('[data-atc-map]');
  const filterSel = $('[data-atc-filter]');
  const relay = (root.dataset.relay || '').trim();

  const LOOP_S = 600;                 // the replay runs ten minutes, then starts over
  const TRAIL_EVERY = 6, TRAIL_N = 5;
  const LOW_FT = 4000;
  const PREDICT_HORIZON = 120;
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    mode: 'recorded', base: [], center: [0, 0], name: '', t: 0, speed: 4, playing: true,
    range: 40, vectors: true, mapOn: mapChk ? mapChk.checked : true, filter: filterSel ? filterSel.value : 'all',
    selected: -1, list: [], trails: [], conflicts: [], predicted: [], lastTrail: -1e9, lastPredAt: -1e9,
    liveTimer: null, liveAt: 0, capturedMs: 0, isKord: false, fieldElev: 0, magVar: 0,
    sweepDeg: 0, labelOctant: Object.create(null), labelBoxes: [],
    hoverPx: null, hoverIdx: -1, dragStart: null, dragging: false, rbl: null,
  };

  let ctx = null, W = 0, H = 0, ready = false;
  const view = SimKit.canvas2d(canvas, { box: canvas.parentElement, onResize(c, w, h) { ctx = c; W = w; H = h; if (ready) draw(); } });
  ctx = view.ctx; W = view.width; H = view.height;

  const pad3 = (n) => String(((Math.round(n) % 360) + 360) % 360).padStart(3, '0');
  const scale = () => (Math.min(W, H) / 2 - 14) / state.range;           // px per nm
  const toScreen = (pt) => {
    const p = F.toLocal(pt.lat, pt.lon, state.center), k = scale();
    return { x: W / 2 + p.x * k, y: H / 2 - p.y * k };
  };
  const fromScreen = (sx, sy) => {
    const k = scale();
    return F.fromLocal((sx - W / 2) / k, (H / 2 - sy) / k, state.center);
  };
  const advOpts = () => ({ fieldElev: state.fieldElev });

  function acKey(a, i) { return (a.cs || 'GA') + ':' + i; }

  function seedTrails() {
    state.trails = state.base.map((a) => {
      if (!a.alt) return [];
      const pts = [];
      for (let s = -TRAIL_N * TRAIL_EVERY; s < 0; s += TRAIL_EVERY) {
        const prev = F.advance(a, s, advOpts());
        pts.push({ lat: prev.lat, lon: prev.lon });
      }
      return pts;
    });
    state.lastTrail = 0;
  }

  function setData(list, center, name, capturedAt) {
    state.base = list; state.center = center; state.name = name;
    state.capturedMs = capturedAt ? Date.parse(capturedAt) || 0 : 0;
    const distKord = F.rangeBearing({ lat: center[0], lon: center[1] }, { lat: F.KORD_MAP.center[0], lon: F.KORD_MAP.center[1] }).nm;
    state.isKord = distKord <= 50;
    state.fieldElev = state.isKord ? F.KORD_MAP.elevationFt : 0;
    state.magVar = state.isKord ? F.KORD_MAP.magVar : 0;
    state.t = 0; state.selected = -1; state.hoverIdx = -1; state.rbl = null;
    state.labelOctant = Object.create(null);
    seedTrails();
    state.lastPredAt = -1e9;
    step(0);
  }

  function filterMatch(a) {
    if (state.filter === 'tracon') return a.alt <= 18000;
    if (state.filter === 'low') return a.alt > 0 && a.alt < 10000;
    if (state.filter === 'high') return a.alt > 18000;
    return true;
  }

  function step(dt) {
    if (state.playing) {
      state.t += dt * state.speed;
      if (!REDUCED_MOTION) {
        const revSec = state.speed >= 16 ? 1.6 : state.speed >= 4 ? 2.4 : 4.8;
        state.sweepDeg = (state.sweepDeg + (360 / revSec) * dt) % 360;
      }
    }
    if (state.mode === 'recorded' && state.t > LOOP_S) {
      state.t = 0;
      seedTrails();
      state.lastPredAt = -1e9;
    }
    const since = state.mode === 'live' ? (Date.now() - state.liveAt) / 1000 : state.t;
    state.list = state.base.map((a) => F.advance(a, since, advOpts()));
    if (since - state.lastTrail >= TRAIL_EVERY || since < state.lastTrail) {
      state.lastTrail = since;
      state.list.forEach((a, i) => {
        if (!a.alt || a.landed) return;
        const tr = state.trails[i] || (state.trails[i] = []);
        tr.push({ lat: a.lat, lon: a.lon });
        if (tr.length > TRAIL_N) tr.shift();
      });
    }
    state.conflicts = F.conflicts(state.list);
    if (Math.abs(since - state.lastPredAt) >= 1) {
      state.lastPredAt = since;
      state.predicted = F.predictConflicts(state.list, PREDICT_HORIZON, F.SEPARATION, advOpts());
    }
  }

  const COL = {
    bezel: '#040a09', bg: '#050d0c', ring: 'rgba(120,220,170,.16)', rim: 'rgba(120,220,170,.34)',
    label: '#8fe3b8', dimLabel: 'rgba(143,227,184,.5)', air: '#5ef2a0', ground: '#5f7e70',
    sel: '#ffd34d', bad: '#ff5d5d', warn: '#ffb84d', cyan: '#53d8fb', text: '#d7ffe9',
    water: 'rgba(20,74,88,.26)', shore: 'rgba(78,162,176,.38)', rwy: '#67b08e',
  };

  function drawVideoMap(cx, cy, k) {
    const M = F.KORD_MAP;
    // Lake Michigan shoreline & water fill
    ctx.save();
    ctx.beginPath();
    M.shoreline.forEach((pt, idx) => {
      const s = toScreen({ lat: pt[0], lon: pt[1] });
      if (idx === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    const eastFar = toScreen({ lat: 42.4, lon: -85.5 });
    const northEastFar = toScreen({ lat: 43.2, lon: -85.5 });
    ctx.lineTo(eastFar.x, eastFar.y);
    ctx.lineTo(northEastFar.x, northEastFar.y);
    ctx.closePath();
    ctx.fillStyle = COL.water;
    ctx.fill();

    ctx.beginPath();
    M.shoreline.forEach((pt, idx) => {
      const s = toScreen({ lat: pt[0], lon: pt[1] });
      if (idx === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    ctx.strokeStyle = COL.shore;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // Class B shelves & 30 nm Mode C Veil
    ctx.save();
    ctx.font = '10px ui-monospace, monospace';
    M.classBShelves.forEach((shelf) => {
      if (shelf.r > state.range + 2) return;
      const rr = shelf.r * k;
      const isVeil = shelf.r === 30;
      ctx.setLineDash(isVeil ? [5, 4] : [2, 5]);
      ctx.strokeStyle = isVeil ? 'rgba(105,180,215,.30)' : 'rgba(105,180,215,.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
      if (state.range >= 20 && (isVeil || shelf.r >= 10)) {
        const ang = 40 * Math.PI / 180;
        ctx.fillStyle = isVeil ? 'rgba(130,205,235,.55)' : 'rgba(130,205,235,.38)';
        ctx.fillText(shelf.label, cx + Math.sin(ang) * rr + 4, cy - Math.cos(ang) * rr);
      }
    });
    ctx.setLineDash([]);
    ctx.restore();

    // Satellite C90 airports
    ctx.save();
    ctx.font = '10px ui-monospace, monospace';
    M.airports.forEach((ap) => {
      const s = toScreen(ap);
      if (s.x < 0 || s.y < 0 || s.x > W || s.y > H) return;
      ctx.strokeStyle = 'rgba(143,227,184,.36)';
      ctx.lineWidth = 1;
      ctx.strokeRect(s.x - 2.5, s.y - 2.5, 5, 5);
      ctx.fillStyle = 'rgba(143,227,184,.48)';
      ctx.fillText(ap.id, s.x + 5, s.y + 3);
    });
    ctx.restore();

    // KORD Runways + 15 nm extended final approach centerlines (9L, 10C, 10R)
    ctx.save();
    const rwyWidth = Math.max(1.6, Math.min(4, k * 0.055));
    M.runways.forEach((rw) => {
      const a = toScreen({ lat: rw.ends[0][0], lon: rw.ends[0][1] });
      const b = toScreen({ lat: rw.ends[1][0], lon: rw.ends[1][1] });
      if (rw.approachWest) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(94,242,160,.24)';
        ctx.lineWidth = 1;
        const extEnd = a.x - 15 * k;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(extEnd, a.y);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const tickNm of [5, 10]) {
          if (tickNm <= state.range) {
            const tx = a.x - tickNm * k;
            ctx.beginPath();
            ctx.moveTo(tx, a.y - 3);
            ctx.lineTo(tx, a.y + 3);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      ctx.strokeStyle = COL.rwy;
      ctx.lineWidth = rwyWidth;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (state.range <= 20 && rw.approachWest) {
        ctx.fillStyle = 'rgba(143,227,184,.72)';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(rw.id.split('/')[0], b.x + 4, b.y + 3);
      }
    });
    ctx.restore();
  }

  function drawSweep(cx, cy, R) {
    if (REDUCED_MOTION) return;
    ctx.save();
    const leadRad = (state.sweepDeg - 90) * Math.PI / 180;
    const trailDeg = 28, steps = 10;
    for (let s = 0; s < steps; s++) {
      const a0 = leadRad - ((s + 1) / steps) * (trailDeg * Math.PI / 180);
      const a1 = leadRad - (s / steps) * (trailDeg * Math.PI / 180);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = 'rgba(94,242,160,' + ((1 - s / steps) * 0.065).toFixed(4) + ')';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(leadRad) * R, cy + Math.sin(leadRad) * R);
    ctx.strokeStyle = 'rgba(94,242,160,.26)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function boxesOverlap(a, b) {
    return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    if (!len2) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function drawBadge(text, x, y, strokeCol, textCol) {
    ctx.save();
    ctx.font = '600 10px ui-monospace, monospace';
    const w = ctx.measureText(text).width + 10, h = 16;
    ctx.fillStyle = 'rgba(4, 12, 11, 0.88)';
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 3.5);
    ctx.restore();
  }

  function formatZulu(ms) {
    const d = new Date(ms);
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ':' + String(d.getUTCSeconds()).padStart(2, '0') + 'Z';
  }

  function draw() {
    if (!ctx || !W) return;
    const k = scale(), cx = W / 2, cy = H / 2, R = state.range * k;
    ctx.fillStyle = COL.bezel;
    ctx.fillRect(0, 0, W, H);

    // Scope circular interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = COL.bg;
    ctx.fill();
    ctx.clip();

    if (state.mapOn && state.isKord) drawVideoMap(cx, cy, k);

    // Range rings & 5°/10°/30° azimuth ticks
    ctx.strokeStyle = COL.ring; ctx.lineWidth = 1; ctx.fillStyle = COL.dimLabel; ctx.font = '10px ui-monospace, monospace';
    const ringStep = state.range <= 10 ? 2 : state.range <= 20 ? 5 : 10;
    for (let r = ringStep; r <= state.range; r += ringStep) {
      ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, Math.PI * 2); ctx.stroke();
      if (r < state.range) ctx.fillText(r + ' nm', cx + 4, cy - r * k + 11);
    }
    for (let d = 0; d < 360; d += 5) {
      const a = d * Math.PI / 180;
      const len = d % 30 === 0 ? 11 : d % 10 === 0 ? 6 : 3;
      ctx.strokeStyle = d % 30 === 0 ? COL.rim : COL.ring;
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R);
      ctx.lineTo(cx + Math.sin(a) * (R - len), cy - Math.cos(a) * (R - len));
      ctx.stroke();
      if (d % 30 === 0) {
        const lbl = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] || String(d).padStart(3, '0');
        ctx.fillStyle = d % 90 === 0 ? COL.label : COL.dimLabel;
        ctx.textAlign = 'center';
        ctx.fillText(lbl, cx + Math.sin(a) * (R - 20), cy - Math.cos(a) * (R - 20) + 3.5);
      }
    }
    ctx.textAlign = 'left';

    drawSweep(cx, cy, R);

    // Airport crosshairs when video map is off or non-KORD
    if (!state.mapOn || !state.isKord) {
      ctx.strokeStyle = COL.label; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); ctx.stroke();
    }

    const bad = new Set(), warn = new Set();
    state.conflicts.forEach((c) => { bad.add(c.a); bad.add(c.b); });
    state.predicted.forEach((c) => { if (!bad.has(c.a)) warn.add(c.a); if (!bad.has(c.b)) warn.add(c.b); });

    // Predicted conflict CPA convergence lines (amber dashed)
    state.predicted.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      if (!a || !b || !c.point) return;
      if (!filterMatch(a) && !filterMatch(b) && c.a !== state.selected && c.b !== state.selected) return;
      const pA = toScreen(a), pB = toScreen(b), pC = toScreen(c.point);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255,184,77,.52)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pC.x, pC.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = COL.warn;
      ctx.beginPath();
      ctx.moveTo(pC.x - 4, pC.y - 4); ctx.lineTo(pC.x + 4, pC.y + 4);
      ctx.moveTo(pC.x + 4, pC.y - 4); ctx.lineTo(pC.x - 4, pC.y + 4);
      ctx.stroke();
      ctx.restore();
    });

    // Active loss-of-separation connector & separation readout
    state.conflicts.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      if (!a || !b) return;
      const pA = toScreen(a), pB = toScreen(b);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,93,93,.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
      drawBadge(c.nm.toFixed(1) + ' nm · ' + Math.round(c.ft) + ' ft', (pA.x + pB.x) / 2, (pA.y + pB.y) / 2 - 10, COL.bad, COL.bad);
      ctx.restore();
    });

    const visible = [];
    const targetObstacles = [];
    const centerPt = { lat: state.center[0], lon: state.center[1] };

    state.list.forEach((a, i) => {
      const sel = i === state.selected;
      if (!sel && !filterMatch(a)) return;
      const p = toScreen(a);
      if (Math.hypot(p.x - cx, p.y - cy) > R + 18) return;
      const isBad = bad.has(i), isWarn = warn.has(i);
      const col = sel ? COL.sel : isBad ? COL.bad : isWarn ? COL.warn : a.alt ? COL.air : COL.ground;

      // History trail (5 fading dots)
      const tr = state.trails[i] || [];
      tr.forEach((q, n) => {
        const s = toScreen(q);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.14 + 0.48 * (n / Math.max(1, tr.length - 1));
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.1 + 1.0 * (n / Math.max(1, tr.length - 1)), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // 1-minute Predicted Track Line (PTL)
      let f = null;
      if (state.vectors && a.alt) {
        f = toScreen(F.advance(a, 60, advOpts()));
        ctx.strokeStyle = col;
        ctx.globalAlpha = sel || isBad || isWarn ? 0.9 : 0.62;
        ctx.lineWidth = sel ? 1.4 : 1.05;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(f.x, f.y); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Radar sweep phosphor glow right after the beam passes
      if (!REDUCED_MOTION && a.alt) {
        const rb = F.rangeBearing(centerPt, a);
        const age = (state.sweepDeg - rb.bearing + 360) % 360;
        if (age < 42) {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.globalAlpha = (1 - age / 42) * 0.35;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Target symbol (STARS hollow square + center dot airborne; small diamond on ground)
      if (a.alt) {
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = sel ? 1.8 : 1.3;
        if (sel) {
          ctx.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
        } else {
          ctx.strokeRect(p.x - 3.5, p.y - 3.5, 7, 7);
          ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        }
        const infoA = F.aircraftInfo(a.type);
        if (infoA && (infoA.wake === 'H' || infoA.wake === 'J') && (sel || state.range <= 40)) {
          ctx.font = '700 9px ui-monospace, monospace';
          ctx.fillStyle = col;
          ctx.fillText(infoA.wake, p.x - 10, p.y + 3);
        }
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = col;
        ctx.fillRect(-2.2, -2.2, 4.4, 4.4);
        ctx.restore();
      }

      if (isBad) {
        ctx.strokeStyle = COL.bad; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * k, 0, Math.PI * 2); ctx.stroke();
      } else if (isWarn) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(255,184,77,.65)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      targetObstacles.push({ x: p.x - 6, y: p.y - 6, w: 12, h: 12, i });
      const low = a.alt < LOW_FT;
      if (sel || isBad || isWarn || (a.alt && (!low || state.range <= 20))) {
        const distNm = Math.hypot(p.x - cx, p.y - cy) / Math.max(1, k);
        const prio = sel ? 400 : isBad ? 300 : isWarn ? 200 : 100 / (1 + distNm * 0.1);
        visible.push({ a, i, p, f, sel, isBad, isWarn, col, prio, key: acKey(a, i) });
      }
    });

    // Smart 8-octant greedy data-block placement with hysteresis
    visible.sort((u, v) => v.prio - u.prio);
    const placedBoxes = [];
    state.labelBoxes = [];
    const octOffsets = [
      [14, -22], [14, 10], [22, -6], [-18, -28],
      [-18, 16], [-68, -22], [-68, 10], [-74, -6],
    ];
    ctx.font = '600 11px ui-monospace, monospace';
    visible.forEach((v) => {
      const [l1, l2] = F.dataBlock(v.a);
      const tag = v.isBad ? 'CA' : v.isWarn ? 'WARN' : '';
      const bw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 6;
      const bh = tag ? 35 : 24;

      const prevOct = state.labelOctant[v.key];
      const order = prevOct != null
        ? [prevOct, ...octOffsets.map((_, idx) => idx).filter((idx) => idx !== prevOct)]
        : octOffsets.map((_, idx) => idx);

      let bestBox = null, bestOct = 0, bestScore = Infinity;
      for (const oct of order) {
        const [ox, oy] = octOffsets[oct];
        const bx = v.p.x + ox, by = v.p.y + oy;
        const box = { x: bx, y: by, w: bw, h: bh };
        const boxCx = bx + bw / 2, boxCy = by + bh / 2;
        let score = oct === prevOct ? -2 : 0;
        const maxCornerR = Math.max(
          Math.hypot(bx - cx, by - cy),
          Math.hypot(bx + bw - cx, by - cy),
          Math.hypot(bx - cx, by + bh - cy),
          Math.hypot(bx + bw - cx, by + bh - cy)
        );
        if (maxCornerR > R - 6) score += 200;
        for (const pb of placedBoxes) { if (boxesOverlap(box, pb)) score += 120; }
        for (const ob of targetObstacles) { if (ob.i !== v.i && boxesOverlap(box, ob)) score += 80; }
        if (v.f && distToSegment(boxCx, boxCy, v.p.x, v.p.y, v.f.x, v.f.y) < 16) score += 25;
        if (score < bestScore) { bestScore = score; bestBox = box; bestOct = oct; }
        if (score <= 0) break;
      }
      state.labelOctant[v.key] = bestOct;
      placedBoxes.push(bestBox);
      state.labelBoxes.push({ ...bestBox, i: v.i });

      // Leader line from target center to closest point on data block
      const lx = Math.max(bestBox.x, Math.min(v.p.x, bestBox.x + bestBox.w));
      const ly = Math.max(bestBox.y, Math.min(v.p.y, bestBox.y + bestBox.h));
      ctx.strokeStyle = v.col;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(v.p.x, v.p.y); ctx.lineTo(lx, ly); ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = 'rgba(5, 13, 12, 0.78)';
      ctx.fillRect(bestBox.x - 1, bestBox.y - 1, bestBox.w + 2, bestBox.h + 2);

      let textY = bestBox.y + 10;
      if (tag) {
        ctx.font = '700 9px ui-monospace, monospace';
        ctx.fillStyle = v.isBad ? COL.bad : COL.warn;
        ctx.fillText(tag, bestBox.x + 2, textY - 1);
        textY += 11;
      }
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillStyle = v.sel ? COL.sel : v.isBad ? COL.bad : v.isWarn ? COL.warn : COL.text;
      ctx.fillText(l1, bestBox.x + 2, textY);
      ctx.fillText(l2, bestBox.x + 2, textY + 12);
    });

    // Selected-to-hover separation caliper
    if (state.selected >= 0 && state.hoverIdx >= 0 && state.hoverIdx !== state.selected) {
      const a = state.list[state.selected], b = state.list[state.hoverIdx];
      if (a && b && a.alt && b.alt) {
        const pA = toScreen(a), pB = toScreen(b);
        const rb = F.rangeBearing(a, b);
        const ft = Math.abs(a.alt - b.alt);
        const isLos = a.alt >= F.SEPARATION.minAlt && b.alt >= F.SEPARATION.minAlt && rb.nm < F.SEPARATION.nm && ft < F.SEPARATION.ft;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isLos ? COL.bad : COL.sel;
        ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        ctx.setLineDash([]);
        drawBadge(rb.nm.toFixed(1) + ' nm · ' + ft.toLocaleString('en-US') + ' ft · ' + (isLos ? 'LOS' : 'SEP OK'), (pA.x + pB.x) / 2, (pA.y + pB.y) / 2, isLos ? COL.bad : COL.sel, isLos ? COL.bad : COL.sel);
        ctx.restore();
      }
    }

    // Range/Bearing Line (RBL) measurement tool
    if (state.rbl) {
      const p1 = toScreen(state.rbl.start), p2 = toScreen(state.rbl.end);
      const rb = F.rangeBearing(state.rbl.start, state.rbl.end);
      const magBrg = F.trueToMag(rb.bearing, state.magVar);
      const selAc = state.list[state.selected];
      const refGs = selAc && selAc.gs > 40 ? selAc.gs : 300;
      const etaSec = Math.round((rb.nm / refGs) * 3600);
      const etaStr = Math.floor(etaSec / 60) + 'm ' + String(etaSec % 60).padStart(2, '0') + 's';
      ctx.save();
      ctx.strokeStyle = COL.cyan;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      for (const endPt of [p1, p2]) {
        ctx.beginPath();
        ctx.moveTo(endPt.x - 5, endPt.y); ctx.lineTo(endPt.x + 5, endPt.y);
        ctx.moveTo(endPt.x, endPt.y - 5); ctx.lineTo(endPt.x, endPt.y + 5);
        ctx.stroke();
      }
      const rblLabel = rb.nm.toFixed(1) + ' nm · ' + pad3(rb.bearing) + '°T/' + pad3(magBrg) + '°M · ' + etaStr + ' @ ' + refGs + 'kt';
      drawBadge(rblLabel, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 14, COL.cyan, COL.cyan);
      ctx.restore();
    }

    ctx.restore(); // end circular clip

    // Crisp outer scope rim
    ctx.strokeStyle = COL.rim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Corner STARS HUD
    ctx.save();
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillStyle = COL.label;
    const facility = state.isKord ? F.KORD_MAP.facility : (state.name || 'RADAR SCOPE');
    const airCount = state.list.filter((a) => a.alt > 0 && filterMatch(a)).length;
    const gndCount = state.list.filter((a) => a.alt === 0 && filterMatch(a)).length;
    ctx.fillText(facility, 10, 18);
    if (state.isKord) ctx.fillText('ELEV ' + state.fieldElev + ' FT · VAR 4°W', 10, 32);
    ctx.fillText('RNG ' + state.range + ' NM · PTL 1 MIN', 10, state.isKord ? 46 : 32);
    const fltLbl = state.filter !== 'all' ? ' · ' + state.filter.toUpperCase() : '';
    ctx.fillText(airCount + ' AIR · ' + gndCount + ' GND' + fltLbl, 10, state.isKord ? 60 : 46);

    ctx.textAlign = 'right';
    const hudRight = canvas.parentElement && canvas.parentElement.querySelector('.sim-present-btn, [data-present-btn]') ? W - 48 : W - 46;
    const zulu = state.mode === 'live'
      ? formatZulu(Date.now())
      : (state.capturedMs ? formatZulu(state.capturedMs + state.t * 1000) : fmtClock(state.t));
    ctx.fillStyle = COL.text;
    ctx.fillText(zulu, hudRight, 18);
    ctx.fillStyle = state.conflicts.length ? COL.bad : COL.air;
    ctx.fillText(state.conflicts.length ? 'CA: ' + state.conflicts.length : 'SEP OK', hudRight, 32);
    if (state.predicted.length) {
      ctx.fillStyle = COL.warn;
      ctx.fillText('WARN: ' + state.predicted.length, hudRight, 46);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = COL.label;
    ctx.fillText(state.name + (state.mode === 'live' ? ' · LIVE' : ' · recorded'), 10, H - 10);

    ctx.textAlign = 'right';
    if (state.hoverPx && Math.hypot(state.hoverPx.x - cx, state.hoverPx.y - cy) <= R) {
      const hLatLon = fromScreen(state.hoverPx.x, state.hoverPx.y);
      const hRb = F.rangeBearing({ lat: state.center[0], lon: state.center[1] }, hLatLon);
      ctx.fillStyle = COL.label;
      ctx.fillText('ORD ' + pad3(hRb.bearing) + '° / ' + hRb.nm.toFixed(1) + ' nm', W - 10, H - 10);
    } else {
      ctx.fillStyle = COL.dimLabel;
      ctx.fillText('Drag to measure RBL', W - 10, H - 10);
    }
    ctx.restore();
  }

  function fmtClock(s) { s = Math.floor(s); return 'T+' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

  function showInfo() {
    const a = state.list[state.selected];
    if (!a) { info.innerHTML = '<p class="atc-hint">Click a plane or data block on the scope to inspect it, or drag across the radar to measure distance and bearing.</p>'; return; }
    const here = { lat: state.center[0], lon: state.center[1] }, rb = F.rangeBearing(here, a);
    const sq = F.squawkMeaning(a.sq);
    const vs = (a.vs > 0 ? '+' : '') + a.vs.toLocaleString('en-US') + ' ft/min';
    const typeInfo = F.aircraftInfo(a.type);
    const typeStr = typeInfo ? typeInfo.code + ' · ' + typeInfo.name + ' (' + typeInfo.wakeLabel + ')' : (a.type || 'unknown');
    const agl = state.fieldElev && a.alt && a.alt < 18000 ? Math.max(0, a.alt - state.fieldElev) : null;
    const altStr = a.alt
      ? F.flightLevel(a.alt) + (a.alt >= 18000 ? ' (' + a.alt.toLocaleString('en-US') + ' ft)' : (agl !== null ? ' · ' + agl.toLocaleString('en-US') + ' ft AGL' : ''))
      : (a.landed ? 'landed (on runway)' : 'on the ground');
    const nmPerMin = (a.gs / 60).toFixed(1);
    const magTrk = F.trueToMag(a.trk, state.magVar);
    const near = F.nearestTraffic(state.list, state.selected);
    const nearAc = near ? state.list[near.index] : null;
    const nearStr = nearAc
      ? (nearAc.cs || 'GA') + ' · ' + near.nm.toFixed(1) + ' nm, ' + near.ft.toLocaleString('en-US') + ' ft apart'
      : '—';

    const rows = [
      ['Callsign', (a.cs || 'Private plane (tail number hidden)') + (F.airline(a.cs) ? ' · ' + F.airline(a.cs) : '')],
      ['Aircraft type', typeStr],
      ['Altitude', altStr],
      ['Climb / descent', a.alt ? (a.vs ? vs + ' (' + F.phase(a) + ')' : 'level') : '—'],
      ['Ground speed', a.gs + ' kt (' + Math.round(a.gs * 1.15078) + ' mph · ' + nmPerMin + ' nm/min)'],
      ['Track', pad3(a.trk) + '° true' + (state.magVar ? ' · ' + pad3(magTrk) + '° mag' : '')],
      ['From airport', rb.nm.toFixed(1) + ' nm, bearing ' + pad3(rb.bearing) + '°'],
      ['Nearest traffic', nearStr],
      ['Squawk', (a.sq || '—') + (sq ? ' · ' + sq : '')],
    ];
    info.innerHTML = '<dl class="atc-dl">' + rows.map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>';
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let lastAlertKey = null;
  function showAlerts() {
    const key = state.conflicts.map((c) => c.a + '-' + c.b).join() + '|' + state.predicted.map((c) => c.a + '-' + c.b + '@' + c.inSeconds).join();
    if (key === lastAlertKey) return;
    lastAlertKey = key;
    const items = [];
    state.conflicts.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      items.push(
        '<li><button type="button" class="atc-alert-btn" data-select-ac="' + c.a + '">'
        + '<span class="atc-badge atc-badge-los">CA</span> '
        + '<strong>' + esc(a.cs || 'GA') + ' &amp; ' + esc(b.cs || 'GA') + '</strong> '
        + c.nm.toFixed(1) + ' nm, ' + Math.round(c.ft).toLocaleString('en-US') + ' ft</button></li>'
      );
    });
    state.predicted.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      const mins = Math.floor(c.inSeconds / 60), secs = String(c.inSeconds % 60).padStart(2, '0');
      items.push(
        '<li><button type="button" class="atc-alert-btn" data-select-ac="' + c.a + '">'
        + '<span class="atc-badge atc-badge-warn">IN ' + mins + ':' + secs + '</span> '
        + '<strong>' + esc(a.cs || 'GA') + ' &amp; ' + esc(b.cs || 'GA') + '</strong> '
        + 'est. ' + c.nm.toFixed(1) + ' nm, ' + Math.round(c.ft).toLocaleString('en-US') + ' ft</button></li>'
      );
    });
    alerts.innerHTML = items.length
      ? items.join('')
      : '<li class="atc-ok">No pairs inside or converging within 3 nm and 1,000 ft (above 4,000 ft).</li>';
  }

  alerts.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-ac]');
    if (!btn) return;
    const idx = Number(btn.dataset.selectAc);
    if (!Number.isInteger(idx) || !state.list[idx]) return;
    if (filterSel && !filterMatch(state.list[idx])) {
      state.filter = 'all';
      filterSel.value = 'all';
    }
    state.selected = idx;
    showInfo();
    draw();
  });

  function hitTestAircraft(x, y) {
    let best = -1, bd = 16;
    state.list.forEach((a, i) => {
      if (i !== state.selected && !filterMatch(a)) return;
      const p = toScreen(a), d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) return best;
    for (let i = state.labelBoxes.length - 1; i >= 0; i--) {
      const b = state.labelBoxes[i];
      if (x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2) return b.i;
    }
    return -1;
  }

  function pointerXY(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = pointerXY(e);
    state.dragStart = pt;
    state.dragging = false;
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = pointerXY(e);
    state.hoverPx = pt;
    state.hoverIdx = hitTestAircraft(pt.x, pt.y);
    if (state.dragStart) {
      const dist = Math.hypot(pt.x - state.dragStart.x, pt.y - state.dragStart.y);
      if (dist > 10) {
        state.dragging = true;
        state.rbl = { start: fromScreen(state.dragStart.x, state.dragStart.y), end: fromScreen(pt.x, pt.y) };
      }
    }
    draw();
  });

  canvas.addEventListener('pointerup', (e) => {
    const pt = pointerXY(e);
    if (state.dragging) {
      state.dragStart = null;
      state.dragging = false;
      draw();
      return;
    }
    state.dragStart = null;
    const hit = hitTestAircraft(pt.x, pt.y);
    if (hit >= 0) {
      state.selected = hit;
    } else {
      state.selected = -1;
      state.rbl = null;
    }
    showInfo();
    draw();
  });

  canvas.addEventListener('pointerleave', () => {
    state.hoverPx = null;
    state.hoverIdx = -1;
    state.dragStart = null;
    state.dragging = false;
    draw();
  });

  ready = true;
  let uiTick = 0;
  SimKit.loop((dt) => {
    step(Math.min(dt, 0.25));
    draw();
    if ((uiTick += dt) > 0.25) {
      uiTick = 0;
      clock.textContent = state.mode === 'live' ? 'LIVE' : fmtClock(state.t);
      showAlerts();
      if (state.selected >= 0) showInfo();
    }
  }, { el: SimKit.stage(canvas) });

  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(!state.playing));
  });
  $('[data-atc-reset]').addEventListener('click', () => {
    state.t = 0;
    state.rbl = null;
    seedTrails();
    state.lastPredAt = -1e9;
    step(0);
    draw();
  });
  $('[data-atc-speed]').addEventListener('change', (e) => { state.speed = +e.target.value; });
  $('[data-atc-range]').addEventListener('change', (e) => { state.range = +e.target.value; draw(); });
  $('[data-atc-vectors]').addEventListener('change', (e) => { state.vectors = e.target.checked; draw(); });
  if (mapChk) mapChk.addEventListener('change', (e) => { state.mapOn = e.target.checked; draw(); });
  if (filterSel) {
    filterSel.addEventListener('change', (e) => {
      state.filter = e.target.value;
      draw();
    });
  }

  // ── data sources ──
  let sample = null;
  function useRecorded() {
    stopLive(); state.mode = 'recorded';
    setData(F.normalize({ ac: sample.aircraft }), sample.center, sample.name, sample.capturedAt);
    status.textContent = sample.aircraft.length + ' aircraft recorded ' + sample.capturedAt.replace('T', ' ').replace('Z', ' UTC') + ' · data ' + sample.license;
  }
  function stopLive() { if (state.liveTimer) clearInterval(state.liveTimer); state.liveTimer = null; }
  async function pullLive() {
    try {
      const url = relay + (relay.includes('?') ? '&' : '?') + 'lat=' + state.center[0] + '&lon=' + state.center[1] + '&nm=' + 60;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const list = F.normalize(await res.json());
      state.base = list; state.liveAt = Date.now();
      seedTrails();
      state.lastPredAt = -1e9;
      step(0);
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
