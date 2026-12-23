/* SkyScope Flight Tracker & Radar Scope
 * Powers lessons/engineering/mechanical-and-civil-design/air-traffic-control.html.
 * Pure model in flight-radar-core.js (window.FlightRadar).
 *
 *   data-sample="…json"   recorded snapshot (assets/data/flights/ord-sample.json)
 *   data-relay="https://…" optional caching relay for live traffic; also auto-detects
 *                         /api/flights when served by `node serve-local.js` or uses a
 *                         user-saved relay URL from localStorage.
 */
(function () {
  'use strict';
  const F = window.FlightRadar;
  const root = document.querySelector('[data-atc-scope]');
  if (!F || !root || !window.SimKit) return;

  const $ = (sel) => root.querySelector(sel);
  const canvas = $('canvas');
  const info = $('[data-atc-info]');
  const alertsEl = $('[data-atc-alerts]');
  const boardEl = $('[data-atc-board]');
  const wxEl = $('[data-atc-wx]');
  const clockEl = $('[data-atc-clock]');
  const zuluEl = $('[data-atc-zulu]');
  const statsEl = $('[data-atc-stats]');
  const statusEl = $('[data-atc-status]');
  const attrEl = $('[data-atc-attribution]');
  const modeBadge = $('[data-atc-mode-badge]');
  const liveDot = $('[data-atc-live-dot]');
  const altLegend = $('[data-atc-alt-legend]');
  const countFlightsEl = $('[data-atc-count-flights]');
  const countAlertsEl = $('[data-atc-count-alerts]');

  const airportSel = $('[data-atc-airport]');
  const searchInput = $('[data-atc-search]');
  const filterSel = $('[data-atc-filter]');
  const rangeSel = $('[data-atc-range]');
  const speedSel = $('[data-atc-speed]');
  const scrubber = $('[data-atc-scrubber]');
  const playBtn = $('[data-atc-play]');
  const stepBackBtn = $('[data-atc-step-back]');
  const stepFwdBtn = $('[data-atc-step-fwd]');
  const resetBtn = $('[data-atc-reset]');
  const rblBtn = $('[data-atc-rbl-btn]');
  const zoomInBtn = $('[data-atc-zoom-in]');
  const zoomOutBtn = $('[data-atc-zoom-out]');
  const recenterBtn = $('[data-atc-recenter]');
  const followBtn = $('[data-atc-follow-toggle]');

  const tilesChk = $('[data-atc-tiles]');
  const weatherChk = $('[data-atc-weather]');
  const mapChk = $('[data-atc-map]');
  const vectorsChk = $('[data-atc-vectors]');
  const labelsChk = $('[data-atc-labels]');
  const trailsChk = $('[data-atc-trails]');

  const relayBtn = $('[data-atc-relay-btn]');
  const relayBar = $('[data-atc-relay-bar]');
  const relayInput = $('[data-atc-relay-input]');
  const relaySaveBtn = $('[data-atc-relay-save]');
  const relayClearBtn = $('[data-atc-relay-clear]');
  const relayCloseBtn = $('[data-atc-relay-close]');

  const RELAY_STORAGE_KEY = 'skyscope_relay_url_v1';
  const LOOP_S = 600;
  const TRAIL_EVERY = 6;
  const TRAIL_N = 10;
  const LOW_FT = 4000;
  const PREDICT_HORIZON = 120;
  const LIVE_POLL_MS = 15000;
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Esri World Dark Gray Canvas (keyless, CORS *, clean radar aesthetic)
  const BASE_TILE_URL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`;
  const REF_TILE_URL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${z}/${y}/${x}`;

  function loadSavedRelay() {
    try { return (localStorage.getItem(RELAY_STORAGE_KEY) || '').trim(); } catch { return ''; }
  }
  function saveRelay(url) {
    try {
      if (url) localStorage.setItem(RELAY_STORAGE_KEY, url);
      else localStorage.removeItem(RELAY_STORAGE_KEY);
    } catch { /* ignore storage errors */ }
  }

  let relayUrl = (root.dataset.relay || '').trim() || loadSavedRelay();
  let sample = null;

  const state = {
    mode: 'recorded',       // 'recorded' | 'live'
    viewMode: 'map',        // 'map' | 'radar'
    airport: F.PRESET_AIRPORTS[0],
    base: [],
    center: [F.KORD_MAP.center[0], F.KORD_MAP.center[1]],     // data center
    panCenter: [F.KORD_MAP.center[0], F.KORD_MAP.center[1]],  // camera center (map pan)
    name: "Chicago O'Hare (KORD)",
    t: 0,
    speed: speedSel ? +speedSel.value : 4,
    playing: true,
    range: rangeSel ? +rangeSel.value : 40,
    mapZoom: 9,
    tilesOn: tilesChk ? tilesChk.checked : true,
    weatherOn: weatherChk ? weatherChk.checked : false,
    mapOn: mapChk ? mapChk.checked : true,
    vectors: vectorsChk ? vectorsChk.checked : true,
    labelsOn: labelsChk ? labelsChk.checked : true,
    trailsOn: trailsChk ? trailsChk.checked : true,
    rblTool: false,
    follow: false,
    filter: filterSel ? filterSel.value : 'all',
    query: '',
    sortBy: 'alt',
    sortDir: 'desc',
    activeTab: 'flights',
    selected: -1,
    selectedKey: '',
    list: [],
    trails: [],
    conflicts: [],
    predicted: [],
    emergencies: [],
    lastTrail: -1e9,
    lastPredAt: -1e9,
    liveTimer: null,
    liveAt: 0,
    liveSource: '',
    liveLicense: '',
    capturedMs: 0,
    isKord: true,
    fieldElev: F.KORD_MAP.elevationFt,
    magVar: F.KORD_MAP.magVar,
    sweepDeg: 0,
    labelOctant: Object.create(null),
    labelBoxes: [],
    hoverPx: null,
    hoverIdx: -1,
    dragStart: null,
    dragOriginCenter: null,
    draggingMode: null,     // 'pan' | 'rbl' | null
    rbl: null,
    wxMeta: null,
    wxError: '',
    metar: null,
    metarStatus: '',
    tileFailures: 0,
    activeRouteKey: '',
    routeCache: new Map(),  // callsign -> { status: 'loading'|'ok'|'none'|'error', data }
  };

  // Populate airport hub selector
  if (airportSel) {
    airportSel.innerHTML = F.PRESET_AIRPORTS.map((ap) =>
      `<option value="${ap.icao}">${ap.icao} · ${ap.city.split(',')[0]}${ap.sample ? ' ★' : ''}</option>`
    ).join('');
    airportSel.value = state.airport.icao;
  }
  if (relayInput && relayUrl) relayInput.value = relayUrl;

  let ctx = null, W = 0, H = 0, ready = false;
  const view = SimKit.canvas2d(canvas, {
    box: canvas.parentElement,
    onResize(c, w, h) {
      ctx = c; W = w; H = h;
      if (state.viewMode === 'map' && !state.panTouched) {
        state.mapZoom = F.zoomForRangeNm(state.range, W, H, state.panCenter[0]);
      }
      if (ready) draw();
    },
  });
  ctx = view.ctx; W = view.width; H = view.height;

  // Tile caches (in-memory Image objects)
  const tileCache = new Map();
  const refTileCache = new Map();
  const wxTileCache = new Map();

  function getTile(cache, key, url) {
    let entry = cache.get(key);
    if (entry) return entry;
    if (cache.size > 260) {
      const oldest = cache.keys().next().value;
      cache.delete(oldest);
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    entry = { img, loaded: false, error: false };
    cache.set(key, entry);
    img.onload = () => {
      entry.loaded = true;
      if (cache === tileCache) state.tileFailures = 0;
      if (ready && !state.playing) draw();
    };
    img.onerror = () => {
      entry.error = true;
      if (cache === tileCache) state.tileFailures++;
    };
    img.src = url;
    return entry;
  }

  // Projection helpers unified across Map (Web Mercator) and Radar (local nm flat-earth)
  const pad3 = (n) => String(((Math.round(n) % 360) + 360) % 360).padStart(3, '0');
  const radarScale = () => (Math.min(W, H) / 2 - 14) / state.range;
  const activeZoom = () => Math.max(3, Math.min(13, state.mapZoom));

  function toScreen(pt) {
    if (state.viewMode === 'map') {
      const z = activeZoom();
      const c = F.latLonToWorld(state.panCenter[0], state.panCenter[1], z);
      const p = F.latLonToWorld(pt.lat, pt.lon, z);
      return { x: W / 2 + (p.x - c.x), y: H / 2 + (p.y - c.y) };
    }
    const p = F.toLocal(pt.lat, pt.lon, state.center);
    const k = radarScale();
    return { x: W / 2 + p.x * k, y: H / 2 - p.y * k };
  }

  function fromScreen(sx, sy) {
    if (state.viewMode === 'map') {
      const z = activeZoom();
      const c = F.latLonToWorld(state.panCenter[0], state.panCenter[1], z);
      return F.worldToLatLon(c.x + (sx - W / 2), c.y + (sy - H / 2), z);
    }
    const k = radarScale();
    return F.fromLocal((sx - W / 2) / k, (H / 2 - sy) / k, state.center);
  }

  function currentPxPerNm() {
    if (state.viewMode === 'radar') return radarScale();
    const p1 = toScreen({ lat: state.panCenter[0], lon: state.panCenter[1] });
    const p2 = toScreen({ lat: state.panCenter[0] + 1 / 60, lon: state.panCenter[1] });
    return Math.max(0.1, Math.hypot(p2.x - p1.x, p2.y - p1.y));
  }

  const advOpts = () => ({ fieldElev: state.fieldElev });
  const acKey = (a, i) => (a.cs ? a.cs : 'GA_' + i);

  function seedTrails() {
    state.trails = state.base.map((a) => {
      if (!a.alt) return [];
      const pts = [];
      for (let s = -Math.min(5, TRAIL_N) * TRAIL_EVERY; s < 0; s += TRAIL_EVERY) {
        const prev = F.advance(a, s, advOpts());
        pts.push({ lat: prev.lat, lon: prev.lon, alt: prev.alt });
      }
      return pts;
    });
    state.lastTrail = 0;
  }

  function setData(list, center, name, capturedAt, opts = {}) {
    state.base = list;
    state.center = [center[0], center[1]];
    if (!opts.keepPan) {
      state.panCenter = [center[0], center[1]];
      state.mapZoom = F.zoomForRangeNm(state.range, W, H, center[0]);
    }
    state.name = name;
    state.capturedMs = capturedAt ? Date.parse(capturedAt) || 0 : 0;
    const distKord = F.rangeBearing({ lat: center[0], lon: center[1] }, { lat: F.KORD_MAP.center[0], lon: F.KORD_MAP.center[1] }).nm;
    state.isKord = distKord <= 50;
    state.fieldElev = state.isKord ? F.KORD_MAP.elevationFt : (state.airport ? state.airport.elevFt : 0);
    state.magVar = state.isKord ? F.KORD_MAP.magVar : (state.airport ? state.airport.magVar : 0);
    state.t = 0;
    if (scrubber) scrubber.value = '0';
    if (!opts.keepSelection) {
      state.selected = -1;
      state.selectedKey = '';
      state.follow = false;
      state.rbl = null;
      syncFollowBtn();
    } else if (state.selectedKey) {
      const idx = list.findIndex((a, i) => acKey(a, i) === state.selectedKey);
      state.selected = idx;
      if (idx < 0) { state.selectedKey = ''; state.follow = false; syncFollowBtn(); }
    }
    state.hoverIdx = -1;
    state.labelOctant = Object.create(null);
    if (!opts.appendTrails) seedTrails();
    state.lastPredAt = -1e9;
    step(0);
    updateAttribution();
    renderBoard(true);
    showAlerts(true);
    showInfo();
  }

  function syncFollowBtn() {
    if (!followBtn) return;
    const hasSel = state.selected >= 0 && !!state.list[state.selected];
    followBtn.disabled = !hasSel;
    if (!hasSel) state.follow = false;
    followBtn.setAttribute('aria-pressed', String(state.follow));
  }

  function updateAttribution() {
    const parts = [];
    if (state.viewMode === 'map' && state.tilesOn && state.tileFailures < 8) {
      parts.push('Map © Esri');
    }
    if (state.weatherOn && state.wxMeta) {
      parts.push('Radar: RainViewer');
    }
    if (state.mode === 'live' && state.liveSource) {
      parts.push('Traffic: ' + state.liveSource);
    } else {
      parts.push('Traffic: adsb.lol (ODbL)');
    }
    parts.push('Routes: adsbdb.com');
    if (attrEl) attrEl.textContent = parts.join(' · ');
  }

  function updateModeBadge() {
    const live = state.mode === 'live';
    if (modeBadge) {
      modeBadge.textContent = live ? 'LIVE' : 'REPLAY';
      modeBadge.classList.toggle('is-live', live);
    }
    if (liveDot) liveDot.classList.toggle('is-live', live);
    if (altLegend) altLegend.hidden = state.viewMode !== 'map';
  }

  function getFilteredIndices() {
    return F.filterAircraft(state.list, { altitude: state.filter, query: state.query });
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
    const since = state.mode === 'live' ? Math.max(0, Math.min(30, (Date.now() - state.liveAt) / 1000)) : state.t;
    state.list = state.base.map((a) => F.advance(a, since, advOpts()));

    if (state.follow && state.viewMode === 'map' && state.selected >= 0 && state.list[state.selected]) {
      const target = state.list[state.selected];
      state.panCenter = [target.lat, target.lon];
    }

    if (since - state.lastTrail >= TRAIL_EVERY || since < state.lastTrail) {
      state.lastTrail = since;
      state.list.forEach((a, i) => {
        if (!a.alt || a.landed) return;
        const tr = state.trails[i] || (state.trails[i] = []);
        tr.push({ lat: a.lat, lon: a.lon, alt: a.alt });
        if (tr.length > TRAIL_N) tr.shift();
      });
    }

    state.conflicts = F.conflicts(state.list);
    state.emergencies = [];
    state.list.forEach((a, i) => {
      if (F.isEmergencySquawk(a.sq, a.emergency)) state.emergencies.push(i);
    });
    if (Math.abs(since - state.lastPredAt) >= 1) {
      state.lastPredAt = since;
      state.predicted = F.predictConflicts(state.list, PREDICT_HORIZON, F.SEPARATION, advOpts());
    }
  }

  // ── Route Lookup (adsbdb.com CORS *) ──
  async function fetchRoute(cs) {
    if (!cs) return;
    const key = cs.trim().toUpperCase();
    const existing = state.routeCache.get(key);
    if (existing && (existing.status === 'loading' || existing.status === 'ok' || existing.status === 'none')) return;
    state.routeCache.set(key, { status: 'loading', data: null });
    try {
      const res = await fetch(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(key)}`, { cache: 'force-cache' });
      if (res.status === 404) {
        state.routeCache.set(key, { status: 'none', data: null });
      } else if (!res.ok) {
        state.routeCache.set(key, { status: 'error', data: null });
      } else {
        const json = await res.json();
        const rt = json && json.response && json.response.flightroute;
        if (rt && rt.origin && rt.destination) {
          state.routeCache.set(key, {
            status: 'ok',
            data: {
              airline: rt.airline ? rt.airline.name : '',
              iataCs: rt.callsign_iata || '',
              origin: {
                icao: rt.origin.icao_code || '',
                iata: rt.origin.iata_code || '',
                city: rt.origin.municipality || rt.origin.name || '',
                name: rt.origin.name || '',
                lat: rt.origin.latitude,
                lon: rt.origin.longitude,
              },
              dest: {
                icao: rt.destination.icao_code || '',
                iata: rt.destination.iata_code || '',
                city: rt.destination.municipality || rt.destination.name || '',
                name: rt.destination.name || '',
                lat: rt.destination.latitude,
                lon: rt.destination.longitude,
              },
            },
          });
        } else {
          state.routeCache.set(key, { status: 'none', data: null });
        }
      }
    } catch {
      state.routeCache.set(key, { status: 'error', data: null });
    }
    if (state.selected >= 0 && state.list[state.selected] && state.list[state.selected].cs === key) {
      showInfo();
      draw();
    }
  }

  // ── Weather Radar (RainViewer CORS *) & METAR (/api/metar) ──
  async function loadRainViewer() {
    try {
      const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const past = json && json.radar && json.radar.past;
      if (Array.isArray(past) && past.length) {
        const latest = past[past.length - 1];
        state.wxMeta = { host: json.host || 'https://tilecache.rainviewer.com', path: latest.path, time: latest.time };
        state.wxError = '';
        updateAttribution();
        renderWeatherPane();
        draw();
      }
    } catch (err) {
      state.wxError = 'Live weather radar unavailable (' + err.message + ').';
      renderWeatherPane();
    }
  }

  async function loadMetar(icao, force = false) {
    if (!icao) return;
    if (!force && !relayUrl && state.mode !== 'live') {
      state.metarStatus = 'unavailable';
      renderWeatherPane();
      return;
    }
    state.metarStatus = 'loading';
    renderWeatherPane();
    const baseEndpoint = relayUrl && relayUrl.includes('/api/flights')
      ? relayUrl.replace('/api/flights', '/api/metar')
      : '/api/metar';
    try {
      const res = await fetch(`${baseEndpoint}?ids=${encodeURIComponent(icao)}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const parsed = F.parseMetar(json.data || json);
      state.metar = parsed;
      state.metarStatus = parsed ? 'ok' : 'none';
    } catch {
      state.metar = null;
      state.metarStatus = 'unavailable';
    }
    renderWeatherPane();
  }

  function renderWeatherPane() {
    if (!wxEl) return;
    const ap = state.airport;
    const parts = [];
    parts.push(`<div class="atc-flight-head"><div><h3 class="atc-flight-cs" style="color:#e0f2fe">${esc(ap.icao)} Weather</h3><p class="atc-flight-airline">${esc(ap.name)}</p></div></div>`);

    if (state.wxMeta) {
      const d = new Date(state.wxMeta.time * 1000);
      parts.push(`<div class="atc-route-card"><div class="atc-route-codes" style="font-size:0.78rem"><span>RainViewer Radar</span><span style="color:${state.weatherOn ? '#4ade80' : '#93b0bc'}">${state.weatherOn ? 'ON' : 'OFF'}</span></div><div class="atc-route-meta" style="text-align:left">Frame: ${d.toISOString().slice(11, 16)}Z · updated every ~10 min</div></div>`);
    } else if (state.wxError) {
      parts.push(`<p class="atc-route-loading">${esc(state.wxError)}</p>`);
    } else {
      parts.push(`<p class="atc-route-loading">Toggle <strong>Weather</strong> above to load live RainViewer precipitation radar tiles.</p>`);
    }

    if (state.metar && state.metarStatus === 'ok') {
      const m = state.metar;
      const windStr = m.windDir === 'VRB'
        ? `VRB @ ${m.windKt} kt`
        : m.windDir !== null
          ? `${pad3(m.windDir)}° @ ${m.windKt}${m.gustKt ? 'G' + m.gustKt : ''} kt`
          : 'Calm';
      const ceilStr = m.ceilingFt !== null ? `${m.ceilingFt.toLocaleString('en-US')} ft` : 'Unlimited';
      const rows = [
        ['Flight cat', m.fltCat],
        ['Wind', windStr],
        ['Visibility', m.visSm !== null ? `${m.visSm} SM` : '—'],
        ['Ceiling', ceilStr],
        ['Temp / Dew', m.tempC !== null ? `${m.tempC}°C / ${m.dewpC ?? '—'}°C` : '—'],
        ['Altimeter', m.altimInHg ? `${m.altimInHg} inHg (${m.altimHpa} hPa)` : '—'],
      ];
      parts.push(`<div style="margin:0.45rem 0 0.35rem;font-weight:700;font-size:0.74rem">METAR <span class="atc-wx-cat atc-wx-${esc(m.fltCat)}">${esc(m.fltCat)}</span></div>`);
      parts.push('<dl class="atc-dl">' + rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>');
      if (m.raw) parts.push(`<pre class="atc-wx-raw">${esc(m.raw)}</pre>`);
    } else if (state.metarStatus === 'loading') {
      parts.push(`<p class="atc-route-loading">Fetching ${esc(ap.icao)} METAR…</p>`);
    } else {
      parts.push(`<p class="atc-empty" style="padding:0.4rem 0">Live airport METAR loads automatically when served via <code>node serve-local.js</code>.</p>`);
    }
    wxEl.innerHTML = parts.join('');
  }

  // ── Rendering Palette & Drawing ──
  const COL = {
    bezel: '#040a09', bg: '#050d0c', mapBg: '#071117', ring: 'rgba(120,220,170,.16)', rim: 'rgba(120,220,170,.34)',
    label: '#8fe3b8', dimLabel: 'rgba(143,227,184,.5)', air: '#5ef2a0', ground: '#6f8b80',
    sel: '#ffd34d', bad: '#ff5d5d', warn: '#ffb84d', cyan: '#38bdf8', text: '#d7ffe9',
    water: 'rgba(20,74,88,.26)', shore: 'rgba(78,162,176,.38)', rwy: '#67b08e',
  };

  function drawMapTiles() {
    const z = activeZoom();
    const maxTile = 2 ** z;
    const c = F.latLonToWorld(state.panCenter[0], state.panCenter[1], z);
    const minX = c.x - W / 2;
    const minY = c.y - H / 2;
    const tx0 = Math.floor(minX / F.TILE_SIZE);
    const tx1 = Math.floor((minX + W) / F.TILE_SIZE);
    const ty0 = Math.floor(minY / F.TILE_SIZE);
    const ty1 = Math.floor((minY + H) / F.TILE_SIZE);

    if (state.tilesOn) {
      for (let ty = ty0; ty <= ty1; ty++) {
        if (ty < 0 || ty >= maxTile) continue;
        for (let tx = tx0; tx <= tx1; tx++) {
          const wx = ((tx % maxTile) + maxTile) % maxTile;
          const dx = tx * F.TILE_SIZE - minX;
          const dy = ty * F.TILE_SIZE - minY;
          const entry = getTile(tileCache, `${z}/${wx}/${ty}`, BASE_TILE_URL(z, wx, ty));
          if (entry.loaded && !entry.error) {
            ctx.drawImage(entry.img, dx, dy, F.TILE_SIZE, F.TILE_SIZE);
          }
        }
      }
      // Subtle city/place labels overlay
      ctx.save();
      ctx.filter = 'invert(0.85) brightness(0.65)';
      ctx.globalAlpha = 0.34;
      for (let ty = ty0; ty <= ty1; ty++) {
        if (ty < 0 || ty >= maxTile) continue;
        for (let tx = tx0; tx <= tx1; tx++) {
          const wx = ((tx % maxTile) + maxTile) % maxTile;
          const dx = tx * F.TILE_SIZE - minX;
          const dy = ty * F.TILE_SIZE - minY;
          const ref = getTile(refTileCache, `${z}/${wx}/${ty}`, REF_TILE_URL(z, wx, ty));
          if (ref.loaded && !ref.error) {
            ctx.drawImage(ref.img, dx, dy, F.TILE_SIZE, F.TILE_SIZE);
          }
        }
      }
      ctx.restore();
      // Slight deep-slate tint so bright cyan/yellow aircraft pop effortlessly
      ctx.save();
      ctx.fillStyle = 'rgba(4, 14, 22, 0.28)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Subtle lat/lon graticule fallback when tiles are off or unavailable
    if (!state.tilesOn || state.tileFailures >= 4) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 180, 200, 0.12)';
      ctx.lineWidth = 1;
      const stepDeg = z >= 10 ? 0.5 : z >= 8 ? 1 : z >= 6 ? 2 : 5;
      const tl = fromScreen(0, 0), br = fromScreen(W, H);
      for (let lat = Math.floor(br.lat / stepDeg) * stepDeg; lat <= tl.lat + stepDeg; lat += stepDeg) {
        const p = toScreen({ lat, lon: state.panCenter[1] });
        ctx.beginPath(); ctx.moveTo(0, p.y); ctx.lineTo(W, p.y); ctx.stroke();
      }
      for (let lon = Math.floor(tl.lon / stepDeg) * stepDeg; lon <= br.lon + stepDeg; lon += stepDeg) {
        const p = toScreen({ lat: state.panCenter[0], lon });
        ctx.beginPath(); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, H); ctx.stroke();
      }
      ctx.restore();
    }

    // Live RainViewer precipitation radar layer
    if (state.weatherOn && state.wxMeta) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      const wz = Math.min(z, 7);
      const scaleFactor = 2 ** (z - wz);
      const wTilePx = F.TILE_SIZE * scaleFactor;
      const wMax = 2 ** wz;
      const wc = F.latLonToWorld(state.panCenter[0], state.panCenter[1], wz);
      const wMinX = wc.x * scaleFactor - W / 2;
      const wMinY = wc.y * scaleFactor - H / 2;
      const wtx0 = Math.floor(wMinX / wTilePx);
      const wtx1 = Math.floor((wMinX + W) / wTilePx);
      const wty0 = Math.floor(wMinY / wTilePx);
      const wty1 = Math.floor((wMinY + H) / wTilePx);
      for (let ty = wty0; ty <= wty1; ty++) {
        if (ty < 0 || ty >= wMax) continue;
        for (let tx = wtx0; tx <= wtx1; tx++) {
          const wx = ((tx % wMax) + wMax) % wMax;
          const url = `${state.wxMeta.host}${state.wxMeta.path}/256/${wz}/${wx}/${ty}/2/1_1.png`;
          const entry = getTile(wxTileCache, `${state.wxMeta.time}/${wz}/${wx}/${ty}`, url);
          if (entry.loaded && !entry.error) {
            ctx.drawImage(entry.img, tx * wTilePx - wMinX, ty * wTilePx - wMinY, wTilePx, wTilePx);
          }
        }
      }
      ctx.restore();
    }
  }

  function drawVideoMap(cx, cy, k) {
    if (!state.isKord) {
      // Non-KORD preset: draw airport marker and labeled range rings
      const apPt = toScreen({ lat: state.center[0], lon: state.center[1] });
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.setLineDash([4, 4]);
      for (const nm of [10, 20, 30]) {
        ctx.beginPath(); ctx.arc(apPt.x, apPt.y, nm * k, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = COL.label;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(apPt.x - 6, apPt.y); ctx.lineTo(apPt.x + 6, apPt.y);
      ctx.moveTo(apPt.x, apPt.y - 6); ctx.lineTo(apPt.x, apPt.y + 6);
      ctx.stroke();
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = COL.cyan;
      ctx.fillText(state.airport.icao, apPt.x + 8, apPt.y + 3);
      ctx.restore();
      return;
    }

    const M = F.KORD_MAP;
    // Shoreline (only fill lake polygon in Radar mode or when map tiles are off)
    if (state.viewMode === 'radar' || !state.tilesOn || state.tileFailures >= 4) {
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
    }

    const apScreen = toScreen({ lat: M.center[0], lon: M.center[1] });
    // Class B shelves & 30 nm Mode C Veil
    ctx.save();
    ctx.font = '10px ui-monospace, monospace';
    M.classBShelves.forEach((shelf) => {
      if (state.viewMode === 'radar' && shelf.r > state.range + 2) return;
      const rr = shelf.r * k;
      const isVeil = shelf.r === 30;
      ctx.setLineDash(isVeil ? [5, 4] : [2, 5]);
      ctx.strokeStyle = isVeil ? 'rgba(105,180,215,.34)' : 'rgba(105,180,215,.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(apScreen.x, apScreen.y, rr, 0, Math.PI * 2);
      ctx.stroke();
      if (k >= 2.2 && (isVeil || shelf.r >= 10)) {
        const ang = 40 * Math.PI / 180;
        ctx.fillStyle = isVeil ? 'rgba(130,205,235,.65)' : 'rgba(130,205,235,.42)';
        ctx.fillText(shelf.label, apScreen.x + Math.sin(ang) * rr + 4, apScreen.y - Math.cos(ang) * rr);
      }
    });
    ctx.setLineDash([]);
    ctx.restore();

    // Satellite C90 airports
    ctx.save();
    ctx.font = '10px ui-monospace, monospace';
    M.airports.forEach((ap) => {
      const s = toScreen(ap);
      if (s.x < -20 || s.y < -20 || s.x > W + 20 || s.y > H + 20) return;
      ctx.strokeStyle = state.viewMode === 'map' ? 'rgba(125,211,252,.5)' : 'rgba(143,227,184,.36)';
      ctx.lineWidth = 1;
      ctx.strokeRect(s.x - 2.5, s.y - 2.5, 5, 5);
      ctx.fillStyle = state.viewMode === 'map' ? 'rgba(186,230,253,.72)' : 'rgba(143,227,184,.5)';
      ctx.fillText(ap.id, s.x + 5, s.y + 3);
    });
    ctx.restore();

    // KORD runways & extended approach centerlines
    ctx.save();
    const rwyWidth = Math.max(1.6, Math.min(4.5, k * 0.06));
    M.runways.forEach((rw) => {
      const a = toScreen({ lat: rw.ends[0][0], lon: rw.ends[0][1] });
      const b = toScreen({ lat: rw.ends[1][0], lon: rw.ends[1][1] });
      if (rw.approachWest) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = state.viewMode === 'map' ? 'rgba(56,189,248,.34)' : 'rgba(94,242,160,.24)';
        ctx.lineWidth = 1;
        const extEnd = a.x - 15 * k;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(extEnd, a.y);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const tickNm of [5, 10]) {
          const tx = a.x - tickNm * k;
          ctx.beginPath();
          ctx.moveTo(tx, a.y - 3);
          ctx.lineTo(tx, a.y + 3);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.strokeStyle = state.viewMode === 'map' ? '#94f2c9' : COL.rwy;
      ctx.lineWidth = rwyWidth;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if (k >= 10 && rw.approachWest) {
        ctx.fillStyle = 'rgba(200,245,225,.8)';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(rw.id.split('/')[0], b.x + 4, b.y + 3);
      }
    });
    ctx.restore();
  }

  function drawAircraftSilhouette(x, y, trkDeg, category, color, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((trkDeg || 0) * Math.PI / 180);
    const s = isSelected ? 1.28 : 1.0;
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(4, 10, 14, 0.9)';
    ctx.fillStyle = color;

    if (category === 'ground') {
      ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeRect(-3, -3, 6, 6);
      ctx.restore();
      return;
    }

    ctx.beginPath();
    if (category === 'heavy') {
      // Widebody swept jet silhouette
      ctx.moveTo(0, -10.5);
      ctx.lineTo(1.7, -7);
      ctx.lineTo(1.7, -2.5);
      ctx.lineTo(10.5, 2.2);
      ctx.lineTo(10.5, 4);
      ctx.lineTo(1.6, 1.4);
      ctx.lineTo(1.4, 6.8);
      ctx.lineTo(4.6, 9.2);
      ctx.lineTo(4.6, 10.5);
      ctx.lineTo(0, 9);
      ctx.lineTo(-4.6, 10.5);
      ctx.lineTo(-4.6, 9.2);
      ctx.lineTo(-1.4, 6.8);
      ctx.lineTo(-1.6, 1.4);
      ctx.lineTo(-10.5, 4);
      ctx.lineTo(-10.5, 2.2);
      ctx.lineTo(-1.7, -2.5);
      ctx.lineTo(-1.7, -7);
    } else if (category === 'regional') {
      // Slim regional / T-tail jet
      ctx.moveTo(0, -8.5);
      ctx.lineTo(1.2, -5.5);
      ctx.lineTo(1.2, -1.6);
      ctx.lineTo(7.4, 2.2);
      ctx.lineTo(7.4, 3.6);
      ctx.lineTo(1.1, 1.2);
      ctx.lineTo(1, 5.4);
      ctx.lineTo(3.4, 7.6);
      ctx.lineTo(3.4, 8.6);
      ctx.lineTo(0, 7.4);
      ctx.lineTo(-3.4, 8.6);
      ctx.lineTo(-3.4, 7.6);
      ctx.lineTo(-1, 5.4);
      ctx.lineTo(-1.1, 1.2);
      ctx.lineTo(-7.4, 3.6);
      ctx.lineTo(-7.4, 2.2);
      ctx.lineTo(-1.2, -1.6);
      ctx.lineTo(-1.2, -5.5);
    } else if (category === 'prop') {
      // Straight-wing GA propeller silhouette
      ctx.moveTo(0, -7.5);
      ctx.lineTo(1.2, -4.5);
      ctx.lineTo(1.2, -1.6);
      ctx.lineTo(8, -1.2);
      ctx.lineTo(8, 0.8);
      ctx.lineTo(1.1, 0.8);
      ctx.lineTo(0.8, 5.5);
      ctx.lineTo(3.2, 6.4);
      ctx.lineTo(3.2, 7.5);
      ctx.lineTo(-3.2, 7.5);
      ctx.lineTo(-3.2, 6.4);
      ctx.lineTo(-0.8, 5.5);
      ctx.lineTo(-1.1, 0.8);
      ctx.lineTo(-8, 0.8);
      ctx.lineTo(-8, -1.2);
      ctx.lineTo(-1.2, -1.6);
      ctx.lineTo(-1.2, -4.5);
    } else if (category === 'heli') {
      // Rotorcraft diamond + rotor blades
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-6, -6); ctx.lineTo(6, 6);
      ctx.moveTo(6, -6); ctx.lineTo(-6, 6);
      ctx.stroke();
      ctx.restore();
      return;
    } else {
      // Narrowbody commercial jet
      ctx.moveTo(0, -9.5);
      ctx.lineTo(1.4, -6.4);
      ctx.lineTo(1.4, -2);
      ctx.lineTo(8.8, 2);
      ctx.lineTo(8.8, 3.6);
      ctx.lineTo(1.4, 1.2);
      ctx.lineTo(1.2, 6.1);
      ctx.lineTo(3.8, 8.2);
      ctx.lineTo(3.8, 9.4);
      ctx.lineTo(0, 8.1);
      ctx.lineTo(-3.8, 9.4);
      ctx.lineTo(-3.8, 8.2);
      ctx.lineTo(-1.2, 6.1);
      ctx.lineTo(-1.4, 1.2);
      ctx.lineTo(-8.8, 3.6);
      ctx.lineTo(-8.8, 2);
      ctx.lineTo(-1.4, -2);
      ctx.lineTo(-1.4, -6.4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRouteOverlay() {
    const selAc = state.list[state.selected];
    if (!selAc || !selAc.cs) return;
    const entry = state.routeCache.get(selAc.cs);
    if (!entry || entry.status !== 'ok' || !entry.data) return;
    const rt = entry.data;
    if (typeof rt.origin.lat !== 'number' || typeof rt.dest.lat !== 'number') return;

    const flownPts = F.greatCirclePoints(rt.origin, selAc, 24);
    const remPts = F.greatCirclePoints(selAc, rt.dest, 24);

    ctx.save();
    // Flown leg (solid cyan)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    flownPts.forEach((pt, idx) => {
      const s = toScreen(pt);
      if (idx === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    ctx.stroke();

    // Remaining leg (dashed amber/sky)
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    remPts.forEach((pt, idx) => {
      const s = toScreen(pt);
      if (idx === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Origin & Destination pins
    for (const [tag, ap, color] of [['DEP', rt.origin, '#38bdf8'], ['ARR', rt.dest, '#facc15']]) {
      const s = toScreen(ap);
      if (s.x < -30 || s.y < -30 || s.x > W + 30 || s.y > H + 30) continue;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#040a09';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const lbl = (ap.iata || ap.icao || tag);
      drawBadge(lbl, s.x, s.y - 14, color, color);
    }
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
    ctx.fillStyle = 'rgba(4, 12, 16, 0.9)';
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
  function fmtClock(s) {
    s = Math.max(0, Math.floor(s));
    return 'T+' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function draw() {
    if (!ctx || !W || !H) return;
    const isMap = state.viewMode === 'map';
    const cx = W / 2, cy = H / 2;
    const k = currentPxPerNm();
    const R = isMap ? Math.hypot(W, H) : state.range * k;

    ctx.fillStyle = isMap ? COL.mapBg : COL.bezel;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (!isMap) {
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = COL.bg;
      ctx.fill();
      ctx.clip();
    } else {
      drawMapTiles();
    }

    if (state.mapOn) drawVideoMap(cx, cy, k);

    if (!isMap) {
      // Radar range rings & azimuth compass ticks
      ctx.strokeStyle = COL.ring; ctx.lineWidth = 1; ctx.fillStyle = COL.dimLabel; ctx.font = '10px ui-monospace, monospace';
      const ringStep = state.range <= 10 ? 2 : state.range <= 20 ? 5 : state.range <= 60 ? 10 : 25;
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
    }

    // Selected flight great-circle route arc (Origin -> Aircraft -> Destination)
    drawRouteOverlay();

    const matchedSet = new Set(getFilteredIndices());
    const bad = new Set(), warn = new Set(), emg = new Set(state.emergencies);
    state.conflicts.forEach((c) => { bad.add(c.a); bad.add(c.b); });
    state.predicted.forEach((c) => { if (!bad.has(c.a)) warn.add(c.a); if (!bad.has(c.b)) warn.add(c.b); });

    // Predicted conflict CPA convergence lines (amber dashed)
    state.predicted.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      if (!a || !b || !c.point) return;
      if (!matchedSet.has(c.a) && !matchedSet.has(c.b) && c.a !== state.selected && c.b !== state.selected) return;
      const pA = toScreen(a), pB = toScreen(b), pC = toScreen(c.point);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255,184,77,.56)';
      ctx.lineWidth = 1.1;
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
      ctx.strokeStyle = 'rgba(255,93,93,.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
      drawBadge(c.nm.toFixed(1) + ' nm · ' + Math.round(c.ft) + ' ft', (pA.x + pB.x) / 2, (pA.y + pB.y) / 2 - 12, COL.bad, COL.bad);
      ctx.restore();
    });

    const visibleLabels = [];
    const targetObstacles = [];
    const centerPt = { lat: state.center[0], lon: state.center[1] };

    state.list.forEach((a, i) => {
      const sel = i === state.selected;
      if (!sel && !matchedSet.has(i)) return;
      const p = toScreen(a);
      if (isMap) {
        if (p.x < -30 || p.y < -30 || p.x > W + 30 || p.y > H + 30) return;
      } else {
        if (Math.hypot(p.x - cx, p.y - cy) > R + 18) return;
      }

      const isBad = bad.has(i), isWarn = warn.has(i), isEmg = emg.has(i);
      const col = isMap
        ? F.altitudeColor(a.alt, { selected: sel, conflict: isBad, emergency: isEmg, warn: isWarn })
        : (sel ? COL.sel : isBad || isEmg ? COL.bad : isWarn ? COL.warn : a.alt ? COL.air : COL.ground);

      // History trail
      if (state.trailsOn) {
        const tr = state.trails[i] || [];
        if (isMap && tr.length > 1) {
          ctx.save();
          ctx.lineWidth = sel ? 2.2 : 1.3;
          for (let n = 1; n < tr.length; n++) {
            const p0 = toScreen(tr[n - 1]), p1 = toScreen(tr[n]);
            ctx.strokeStyle = F.altitudeColor(tr[n].alt || a.alt, { selected: sel });
            ctx.globalAlpha = 0.16 + 0.55 * (n / tr.length);
            ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          }
          const last = toScreen(tr[tr.length - 1]);
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.72;
          ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.restore();
        } else {
          tr.forEach((q, n) => {
            const s = toScreen(q);
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.14 + 0.5 * (n / Math.max(1, tr.length - 1));
            ctx.beginPath();
            ctx.arc(s.x, s.y, 1.1 + 1.0 * (n / Math.max(1, tr.length - 1)), 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
        }
      }

      // 1-minute Predicted Track Line (PTL)
      let f = null;
      if (state.vectors && a.alt) {
        f = toScreen(F.advance(a, 60, advOpts()));
        ctx.strokeStyle = col;
        ctx.globalAlpha = sel || isBad || isWarn || isEmg ? 0.92 : (isMap ? 0.45 : 0.62);
        ctx.lineWidth = sel ? 1.5 : 1.05;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(f.x, f.y); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Radar sweep phosphor ring glow
      if (!isMap && !REDUCED_MOTION && a.alt) {
        const rb = F.rangeBearing(centerPt, a);
        const age = (state.sweepDeg - rb.bearing + 360) % 360;
        if (age < 42) {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.globalAlpha = (1 - age / 42) * 0.35;
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }

      // Selected halo in map mode
      if (sel) {
        ctx.save();
        ctx.strokeStyle = '#ffd34d';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, isMap ? 14 : 9, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Aircraft target glyph
      if (isMap) {
        const cat = F.aircraftCategory(a.type, a.alt, a.category);
        drawAircraftSilhouette(p.x, p.y, a.trk, cat, col, sel);
      } else {
        if (a.alt) {
          ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = sel ? 1.8 : 1.3;
          if (sel) ctx.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
          else {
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
      }

      // Separation ring on conflicts / warnings
      if (isBad || isEmg) {
        ctx.strokeStyle = isEmg ? '#ff3860' : COL.bad;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(12, 1.5 * k), 0, Math.PI * 2); ctx.stroke();
      } else if (isWarn) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(255,184,77,.65)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(10, 1.5 * k), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      targetObstacles.push({ x: p.x - 8, y: p.y - 8, w: 16, h: 16, i });
      const low = a.alt < LOW_FT;
      const shouldLabel = sel || isBad || isWarn || isEmg || (state.labelsOn && a.alt && (!low || state.range <= 20 || (isMap && activeZoom() >= 10) || state.query));
      if (shouldLabel) {
        const distPx = Math.hypot(p.x - cx, p.y - cy);
        const prio = sel ? 500 : isEmg ? 450 : isBad ? 350 : isWarn ? 250 : 120 / (1 + distPx * 0.005);
        visibleLabels.push({ a, i, p, f, sel, isBad, isWarn, isEmg, col, prio, key: acKey(a, i) });
      }
    });

    // Smart 8-octant greedy data-block placement
    visibleLabels.sort((u, v) => v.prio - u.prio);
    const placedBoxes = [];
    state.labelBoxes = [];
    const octOffsets = [
      [14, -22], [14, 10], [22, -6], [-18, -28],
      [-18, 16], [-68, -22], [-68, 10], [-74, -6],
    ];
    ctx.font = '600 10.5px ui-monospace, monospace';
    visibleLabels.forEach((v) => {
      const [l1, l2] = F.dataBlock(v.a);
      const tag = v.isEmg ? 'SQ ' + v.a.sq : v.isBad ? 'CA' : v.isWarn ? 'WARN' : '';
      const bw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 6;
      const bh = tag ? 34 : (isMap && !v.sel ? 14 : 23);

      const prevOct = state.labelOctant[v.key];
      const order = prevOct != null
        ? [prevOct, ...octOffsets.map((_, idx) => idx).filter((idx) => idx !== prevOct)]
        : octOffsets.map((_, idx) => idx);

      let bestBox = null, bestOct = 0, bestScore = Infinity;
      for (const oct of order) {
        const [ox, oy] = octOffsets[oct];
        const bx = v.p.x + ox, by = v.p.y + oy;
        const box = { x: bx, y: by, w: bw, h: bh };
        let score = oct === prevOct ? -2 : 0;
        if (isMap) {
          if (bx < 4 || by < 4 || bx + bw > W - 4 || by + bh > H - 4) score += 200;
        } else {
          const maxCornerR = Math.max(
            Math.hypot(bx - cx, by - cy), Math.hypot(bx + bw - cx, by - cy),
            Math.hypot(bx - cx, by + bh - cy), Math.hypot(bx + bw - cx, by + bh - cy)
          );
          if (maxCornerR > R - 6) score += 200;
        }
        for (const pb of placedBoxes) { if (boxesOverlap(box, pb)) score += 120; }
        for (const ob of targetObstacles) { if (ob.i !== v.i && boxesOverlap(box, ob)) score += 80; }
        if (v.f && distToSegment(bx + bw / 2, by + bh / 2, v.p.x, v.p.y, v.f.x, v.f.y) < 16) score += 25;
        if (score < bestScore) { bestScore = score; bestBox = box; bestOct = oct; }
        if (score <= 0) break;
      }
      // In map mode skip heavily colliding non-priority labels so busy hubs stay readable
      if (isMap && !v.sel && !v.isBad && !v.isWarn && !v.isEmg && bestScore >= 120) return;
      state.labelOctant[v.key] = bestOct;
      placedBoxes.push(bestBox);
      state.labelBoxes.push({ ...bestBox, i: v.i });

      if (!isMap || v.sel || v.isBad || v.isWarn || v.isEmg) {
        const lx = Math.max(bestBox.x, Math.min(v.p.x, bestBox.x + bestBox.w));
        const ly = Math.max(bestBox.y, Math.min(v.p.y, bestBox.y + bestBox.h));
        ctx.strokeStyle = v.col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(v.p.x, v.p.y); ctx.lineTo(lx, ly); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = isMap ? 'rgba(6, 13, 19, 0.82)' : 'rgba(5, 13, 12, 0.8)';
      ctx.fillRect(bestBox.x - 1, bestBox.y - 1, bestBox.w + 2, bestBox.h + 2);
      if (v.sel) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bestBox.x - 1, bestBox.y - 1, bestBox.w + 2, bestBox.h + 2);
      }

      let textY = bestBox.y + 10;
      if (tag) {
        ctx.font = '700 8.5px ui-monospace, monospace';
        ctx.fillStyle = v.isEmg ? '#ff6b81' : v.isBad ? COL.bad : COL.warn;
        ctx.fillText(tag, bestBox.x + 2, textY - 1);
        textY += 10;
      }
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.fillStyle = v.sel ? COL.sel : v.isBad || v.isEmg ? COL.bad : v.isWarn ? COL.warn : (isMap ? '#e2f1f8' : COL.text);
      if (isMap && !v.sel && !tag) {
        ctx.fillText(l1, bestBox.x + 2, textY);
      } else {
        ctx.fillText(l1, bestBox.x + 2, textY);
        ctx.fillText(l2, bestBox.x + 2, textY + 11.5);
      }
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
      ctx.lineWidth = 1.5;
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

    ctx.restore();

    if (!isMap) {
      ctx.strokeStyle = COL.rim;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    }

    // Minimal corner HUD
    ctx.save();
    ctx.font = '600 10px ui-monospace, monospace';
    const facility = state.isKord ? F.KORD_MAP.facility : `${state.airport.icao} · ${state.airport.city.split(',')[0]}`;
    ctx.fillStyle = 'rgba(6, 13, 19, 0.72)';
    ctx.fillRect(6, 6, 188, 34);
    ctx.fillStyle = isMap ? '#bae6fd' : COL.label;
    ctx.fillText(facility, 11, 18);
    ctx.fillStyle = isMap ? '#94a3b8' : COL.dimLabel;
    const scaleStr = isMap ? `Z${activeZoom()} · ${Math.round(state.fieldElev)} FT` : `RNG ${state.range} NM · ELEV ${Math.round(state.fieldElev)} FT`;
    ctx.fillText(scaleStr + (state.weatherOn && state.wxMeta ? ' · WX' : ''), 11, 32);

    // Status pill top-right inside canvas
    if (state.conflicts.length || state.predicted.length || state.emergencies.length) {
      ctx.textAlign = 'right';
      const rightX = W - 10;
      const topY = 19;
      if (state.conflicts.length) {
        drawBadge(`CA: ${state.conflicts.length}`, rightX - 24, topY, COL.bad, COL.bad);
      } else if (state.emergencies.length) {
        drawBadge(`EMG: ${state.emergencies.length}`, rightX - 28, topY, '#ff3860', '#ff6b81');
      } else if (state.predicted.length) {
        drawBadge(`WARN: ${state.predicted.length}`, rightX - 30, topY, COL.warn, COL.warn);
      }
      ctx.textAlign = 'left';
    }

    // Cursor bearing/range bottom-right
    if (state.hoverPx && (isMap || Math.hypot(state.hoverPx.x - cx, state.hoverPx.y - cy) <= R)) {
      const hLatLon = fromScreen(state.hoverPx.x, state.hoverPx.y);
      const hRb = F.rangeBearing({ lat: state.center[0], lon: state.center[1] }, hLatLon);
      const txt = `${state.airport.iata} ${pad3(hRb.bearing)}° / ${hRb.nm.toFixed(1)} nm`;
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(200, 224, 232, 0.78)';
      ctx.fillText(txt, W - 10, H - 8);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(150, 180, 195, 0.52)';
      ctx.fillText(state.rblTool ? 'Drag to measure RBL' : (isMap ? 'Drag to pan · Shift+drag RBL' : 'Drag to measure RBL'), W - 10, H - 8);
    }
    ctx.restore();
  }

  // ── Inspector Tabs ──
  const tabBtns = root.querySelectorAll('[data-atc-tab]');
  const panes = root.querySelectorAll('[data-atc-pane]');
  function setTab(name) {
    state.activeTab = name;
    tabBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.atcTab === name)));
    panes.forEach((p) => { p.hidden = p.dataset.atcPane !== name; });
    if (name === 'flights') renderBoard(true);
    if (name === 'details') showInfo();
    if (name === 'alerts') showAlerts(true);
    if (name === 'weather') renderWeatherPane();
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.atcTab)));

  let lastBoardOrderKey = '';
  function renderBoard(force = false) {
    const filtered = getFilteredIndices();
    const sorted = F.sortAircraftIndices(state.list, filtered, state.sortBy, state.sortDir, state.center);
    if (countFlightsEl) countFlightsEl.textContent = String(sorted.length);
    if (!force && state.activeTab !== 'flights') return;

    const bad = new Set(), warn = new Set();
    state.conflicts.forEach((c) => { bad.add(c.a); bad.add(c.b); });
    state.predicted.forEach((c) => { if (!bad.has(c.a)) warn.add(c.a); if (!bad.has(c.b)) warn.add(c.b); });
    const here = { lat: state.center[0], lon: state.center[1] };

    if (!sorted.length) {
      lastBoardOrderKey = 'empty';
      boardEl.innerHTML = '<p class="atc-empty">No aircraft match the current filter.</p>';
      return;
    }

    const slice = sorted.slice(0, 150);
    const orderKey = slice.join(',') + '|' + state.sortBy + state.sortDir;
    const needsRebuild = force || orderKey !== lastBoardOrderKey || boardEl.children.length !== slice.length;

    if (needsRebuild) {
      lastBoardOrderKey = orderKey;
      const scrollTop = boardEl.scrollTop;
      boardEl.innerHTML = slice.map((i) => {
        const a = state.list[i];
        return `<button type="button" role="option" aria-selected="${i === state.selected}" class="atc-row" data-board-ac="${i}">`
          + `<span class="cs"><i class="alt-dot"></i><span class="cs-txt">${esc(a.cs || 'GA')}</span></span>`
          + `<span class="tp">${esc(a.type || '—')}</span>`
          + `<span class="num alt-txt"></span>`
          + `<span class="num gs-txt"></span>`
          + `<span class="num nm-txt"></span>`
          + `</button>`;
      }).join('');
      boardEl.scrollTop = scrollTop;
    }

    // Patch values & status classes in place so rows stay stable for clicking, focus & scrolling
    const buttons = boardEl.children;
    for (let k = 0; k < slice.length; k++) {
      const i = slice[k];
      const btn = buttons[k];
      if (!btn || !btn.classList) continue;
      const a = state.list[i];
      const d = F.rangeBearing(here, a).nm;
      const altTxt = a.alt ? (a.alt >= 18000 ? 'FL' + String(Math.round(a.alt / 100)).padStart(3, '0') : a.alt.toLocaleString('en-US')) : 'GND';
      const arrow = a.vs > 300 ? '<span class="up">↑</span>' : a.vs < -300 ? '<span class="dn">↓</span>' : '';
      const dotCol = F.altitudeColor(a.alt, { conflict: bad.has(i), warn: warn.has(i), emergency: F.isEmergencySquawk(a.sq, a.emergency) });
      btn.setAttribute('aria-selected', String(i === state.selected));
      btn.classList.toggle('is-selected', i === state.selected);
      btn.classList.toggle('is-los', bad.has(i));
      btn.classList.toggle('is-warn', !bad.has(i) && warn.has(i));
      const dot = btn.querySelector('.alt-dot');
      if (dot && dot.style.background !== dotCol) dot.style.background = dotCol;
      const altEl = btn.querySelector('.alt-txt');
      if (altEl) {
        const html = altTxt + arrow;
        if (altEl.innerHTML !== html) altEl.innerHTML = html;
      }
      const gsEl = btn.querySelector('.gs-txt');
      const gsStr = String(a.gs);
      if (gsEl && gsEl.textContent !== gsStr) gsEl.textContent = gsStr;
      const nmEl = btn.querySelector('.nm-txt');
      const nmStr = d.toFixed(0);
      if (nmEl && nmEl.textContent !== nmStr) nmEl.textContent = nmStr;
    }
  }

  boardEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-board-ac]');
    if (!btn) return;
    const idx = Number(btn.dataset.boardAc);
    if (!Number.isInteger(idx) || !state.list[idx]) return;
    selectAircraft(idx, { pan: true, openDetails: true });
  });

  root.querySelectorAll('[data-atc-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.atcSort;
      if (state.sortBy === col) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
      else { state.sortBy = col; state.sortDir = col === 'cs' || col === 'dist' || col === 'type' ? 'asc' : 'desc'; }
      root.querySelectorAll('[data-atc-sort]').forEach((b) => {
        if (b === btn) b.setAttribute('data-sort-dir', state.sortDir);
        else b.removeAttribute('data-sort-dir');
      });
      renderBoard(true);
    });
  });

  function selectAircraft(idx, opts = {}) {
    state.selected = idx;
    const a = state.list[idx];
    state.selectedKey = a ? acKey(a, idx) : '';
    syncFollowBtn();
    if (a) {
      if (opts.pan && state.viewMode === 'map') {
        state.panCenter = [a.lat, a.lon];
      }
      if (a.cs) fetchRoute(a.cs);
      if (opts.openDetails) setTab('details');
    }
    showInfo();
    renderBoard(true);
    draw();
  }

  function showInfo() {
    const a = state.list[state.selected];
    if (!a) {
      info.innerHTML = '<p class="atc-empty">Select an aircraft on the map, scope, or flight board to inspect telemetry and route.</p>';
      return;
    }
    const here = { lat: state.center[0], lon: state.center[1] }, rb = F.rangeBearing(here, a);
    const sq = F.squawkMeaning(a.sq);
    const vs = (a.vs > 0 ? '+' : '') + a.vs.toLocaleString('en-US') + ' ft/min';
    const typeInfo = F.aircraftInfo(a.type);
    const typeLabel = typeInfo ? `${typeInfo.name} (${typeInfo.wakeLabel})` : (a.type || 'Unknown type');
    const agl = state.fieldElev && a.alt && a.alt < 18000 ? Math.max(0, a.alt - state.fieldElev) : null;
    const altStr = a.alt
      ? F.flightLevel(a.alt) + (a.alt >= 18000 ? ` (${a.alt.toLocaleString('en-US')} ft)` : (agl !== null ? ` · ${agl.toLocaleString('en-US')} AGL` : ''))
      : (a.landed ? 'Landed (on runway)' : 'On ground');
    const magTrk = F.trueToMag(a.trk, state.magVar);
    const near = F.nearestTraffic(state.list, state.selected);
    const nearAc = near ? state.list[near.index] : null;
    const nearStr = nearAc
      ? `${nearAc.cs || 'GA'} · ${near.nm.toFixed(1)} nm / ${near.ft.toLocaleString('en-US')} ft`
      : '—';

    // Route card
    let routeHtml = '';
    if (a.cs) {
      const rt = state.routeCache.get(a.cs);
      if (rt && rt.status === 'loading') {
        routeHtml = '<p class="atc-route-loading">Looking up live route…</p>';
      } else if (rt && rt.status === 'ok' && rt.data) {
        const d = rt.data;
        const prog = F.routeProgress(a, d.origin, d.dest);
        const pct = prog ? Math.round(prog.fraction * 100) : 0;
        const meta = prog
          ? `${Math.round(prog.remNm)} nm left` + (prog.etaMinutes !== null ? ` · ETA ~${prog.etaMinutes >= 60 ? Math.floor(prog.etaMinutes / 60) + 'h ' + (prog.etaMinutes % 60) + 'm' : prog.etaMinutes + ' min'}` : '')
          : '';
        routeHtml = `<div class="atc-route-card">`
          + `<div class="atc-route-codes"><span>${esc(d.origin.iata || d.origin.icao)}</span><span class="atc-route-line"><i class="atc-route-fill" style="width:${pct}%"></i></span><span>${esc(d.dest.iata || d.dest.icao)}</span></div>`
          + `<div class="atc-route-cities"><span>${esc(d.origin.city)}</span><span>${esc(d.dest.city)}</span></div>`
          + (meta ? `<div class="atc-route-meta">${esc(meta)}</div>` : '')
          + `</div>`;
      }
    }

    const airlineName = (a.cs && state.routeCache.get(a.cs)?.data?.airline) || F.airline(a.cs) || (a.cs ? 'Commercial / Charter' : 'Private (tail hidden)');
    const emg = F.isEmergencySquawk(a.sq, a.emergency);
    const rows = [
      ['Altitude', altStr, ''],
      ['Vert. speed', a.alt ? (a.vs ? `${vs} (${F.phase(a)})` : 'Level') : '—', ''],
      ['Ground spd', `${a.gs} kt · ${Math.round(a.gs * 1.15078)} mph (${(a.gs / 60).toFixed(1)} nm/m)`, ''],
      ['Track', `${pad3(a.trk)}°T` + (state.magVar ? ` · ${pad3(magTrk)}°M` : ''), ''],
      ['From ' + state.airport.iata, `${rb.nm.toFixed(1)} nm · ${pad3(rb.bearing)}°`, ''],
      ['Squawk', (a.sq || '—') + (sq ? ` · ${sq}` : ''), emg ? 'is-emg' : ''],
      ['Nearest', nearStr, ''],
    ];
    if (a.navAlt != null) rows.splice(1, 0, ['MCP target', F.flightLevel(a.navAlt), '']);
    if (a.altGeom != null) rows.push(['Geom. alt', a.altGeom.toLocaleString('en-US') + ' ft', '']);
    if (a.navQnh != null) rows.push(['QNH', a.navQnh.toFixed(1) + ' hPa', '']);
    if (a.srcType) rows.push(['Source', a.srcType + (a.rssi != null ? ` (${a.rssi} dBFS)` : ''), '']);
    rows.push(['Position', `${a.lat.toFixed(4)}, ${a.lon.toFixed(4)}`, '']);

    info.innerHTML = `<div class="atc-flight-head">`
      + `<div><h3 class="atc-flight-cs">${esc(a.cs || 'GA')}</h3><p class="atc-flight-airline">${esc(airlineName)}</p></div>`
      + (a.type ? `<span class="atc-flight-type-badge">${esc(a.type)}</span>` : '')
      + `</div>`
      + `<p class="atc-flight-airline" style="margin:-0.25rem 0 0.5rem;color:#cbd5e1">${esc(typeLabel)}</p>`
      + routeHtml
      + `<div class="atc-detail-actions">`
      + `<button type="button" data-act-follow aria-pressed="${state.follow}">Follow</button>`
      + `<button type="button" data-act-center>Center</button>`
      + `<button type="button" data-act-clear>Clear</button>`
      + `</div>`
      + '<dl class="atc-dl">' + rows.map(([k, v, cls]) => `<dt>${k}</dt><dd class="${cls}">${esc(v)}</dd>`).join('') + '</dl>';
  }

  info.addEventListener('click', (e) => {
    if (e.target.closest('[data-act-follow]')) {
      state.follow = !state.follow;
      syncFollowBtn();
      if (state.follow && state.viewMode === 'map' && state.list[state.selected]) {
        const a = state.list[state.selected];
        state.panCenter = [a.lat, a.lon];
      }
      showInfo();
      draw();
    } else if (e.target.closest('[data-act-center]')) {
      const a = state.list[state.selected];
      if (a) {
        if (state.viewMode !== 'map') setViewMode('map');
        state.panCenter = [a.lat, a.lon];
        draw();
      }
    } else if (e.target.closest('[data-act-clear]')) {
      selectAircraft(-1);
      setTab('flights');
    }
  });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let lastAlertKey = null;
  function showAlerts(force = false) {
    const total = state.conflicts.length + state.predicted.length + state.emergencies.length;
    if (countAlertsEl) {
      countAlertsEl.textContent = String(total);
      countAlertsEl.classList.toggle('is-alert', state.conflicts.length > 0 || state.emergencies.length > 0);
      countAlertsEl.classList.toggle('is-warn', !state.conflicts.length && !state.emergencies.length && state.predicted.length > 0);
    }
    const key = state.emergencies.join() + '|' + state.conflicts.map((c) => c.a + '-' + c.b).join() + '|' + state.predicted.map((c) => c.a + '-' + c.b + '@' + c.inSeconds).join();
    if (!force && key === lastAlertKey) return;
    lastAlertKey = key;

    const items = [];
    state.emergencies.forEach((idx) => {
      const a = state.list[idx];
      if (!a) return;
      items.push(
        `<li><button type="button" class="atc-alert-btn" data-select-ac="${idx}">`
        + `<span class="atc-badge atc-badge-emg">SQ ${esc(a.sq || 'EMG')}</span> `
        + `<strong>${esc(a.cs || 'GA')}</strong> ${esc(F.squawkMeaning(a.sq) || a.emergency || 'Emergency')}</button></li>`
      );
    });
    state.conflicts.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      items.push(
        `<li><button type="button" class="atc-alert-btn" data-select-ac="${c.a}">`
        + `<span class="atc-badge atc-badge-los">CA</span> `
        + `<strong>${esc(a.cs || 'GA')} &amp; ${esc(b.cs || 'GA')}</strong> `
        + `${c.nm.toFixed(1)} nm, ${Math.round(c.ft).toLocaleString('en-US')} ft</button></li>`
      );
    });
    state.predicted.forEach((c) => {
      const a = state.list[c.a], b = state.list[c.b];
      const mins = Math.floor(c.inSeconds / 60), secs = String(c.inSeconds % 60).padStart(2, '0');
      items.push(
        `<li><button type="button" class="atc-alert-btn" data-select-ac="${c.a}">`
        + `<span class="atc-badge atc-badge-warn">IN ${mins}:${secs}</span> `
        + `<strong>${esc(a.cs || 'GA')} &amp; ${esc(b.cs || 'GA')}</strong> `
        + `est. ${c.nm.toFixed(1)} nm, ${Math.round(c.ft).toLocaleString('en-US')} ft</button></li>`
      );
    });
    alertsEl.innerHTML = items.length
      ? items.join('')
      : '<li class="atc-ok">All clear: no emergency squawks, losses of separation, or 2-minute predicted conflicts (above 4,000 ft).</li>';
  }

  alertsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-ac]');
    if (!btn) return;
    const idx = Number(btn.dataset.selectAc);
    if (!Number.isInteger(idx) || !state.list[idx]) return;
    if (filterSel && state.filter !== 'all') {
      state.filter = 'all';
      filterSel.value = 'all';
    }
    if (searchInput && state.query) {
      state.query = '';
      searchInput.value = '';
    }
    selectAircraft(idx, { pan: true, openDetails: false });
  });

  // ── Pointer & Keyboard Interactions ──
  function hitTestAircraft(x, y) {
    let best = -1, bd = 17;
    const matched = new Set(getFilteredIndices());
    state.list.forEach((a, i) => {
      if (i !== state.selected && !matched.has(i)) return;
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
    state.dragOriginCenter = [...state.panCenter];
    state.draggingMode = null;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = pointerXY(e);
    state.hoverPx = pt;
    state.hoverIdx = hitTestAircraft(pt.x, pt.y);
    if (state.dragStart) {
      const dx = pt.x - state.dragStart.x;
      const dy = pt.y - state.dragStart.y;
      if (!state.draggingMode && Math.hypot(dx, dy) > 8) {
        if (state.viewMode === 'radar' || state.rblTool || e.shiftKey) {
          state.draggingMode = 'rbl';
        } else {
          state.draggingMode = 'pan';
          state.follow = false;
          syncFollowBtn();
          canvas.classList.add('is-panning');
        }
      }
      if (state.draggingMode === 'rbl') {
        state.rbl = { start: fromScreen(state.dragStart.x, state.dragStart.y), end: fromScreen(pt.x, pt.y) };
      } else if (state.draggingMode === 'pan' && state.dragOriginCenter) {
        const z = activeZoom();
        const originWorld = F.latLonToWorld(state.dragOriginCenter[0], state.dragOriginCenter[1], z);
        const next = F.worldToLatLon(originWorld.x - dx, originWorld.y - dy, z);
        state.panCenter = [next.lat, next.lon];
        state.panTouched = true;
      }
    }
    draw();
  });

  function endPointer(e) {
    if (!state.dragStart) return;
    const pt = pointerXY(e);
    const wasDrag = Boolean(state.draggingMode);
    state.dragStart = null;
    state.dragOriginCenter = null;
    state.draggingMode = null;
    canvas.classList.remove('is-panning');
    if (wasDrag) {
      draw();
      return;
    }
    const hit = hitTestAircraft(pt.x, pt.y);
    if (hit >= 0) {
      selectAircraft(hit, { pan: false, openDetails: true });
    } else {
      state.selected = -1;
      state.selectedKey = '';
      state.rbl = null;
      syncFollowBtn();
      showInfo();
      renderBoard(true);
      draw();
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => {
    state.hoverPx = null;
    state.hoverIdx = -1;
    draw();
  });

  // Wheel zoom in Map mode (smoothly updates mapZoom around cursor)
  canvas.addEventListener('wheel', (e) => {
    if (state.viewMode !== 'map') return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1;
    const nextZ = Math.max(3, Math.min(13, state.mapZoom + delta));
    if (nextZ === state.mapZoom) return;
    const pt = pointerXY(e);
    const before = fromScreen(pt.x, pt.y);
    state.mapZoom = nextZ;
    const after = fromScreen(pt.x, pt.y);
    state.panCenter = [
      Math.max(-80, Math.min(80, state.panCenter[0] + (before.lat - after.lat))),
      ((state.panCenter[1] + (before.lon - after.lon) + 540) % 360) - 180,
    ];
    state.panTouched = true;
    draw();
  }, { passive: false });

  // Double-click to zoom in or follow aircraft
  canvas.addEventListener('dblclick', (e) => {
    const pt = pointerXY(e);
    const hit = hitTestAircraft(pt.x, pt.y);
    if (hit >= 0) {
      state.follow = true;
      selectAircraft(hit, { pan: true, openDetails: true });
    } else if (state.viewMode === 'map') {
      state.mapZoom = Math.min(13, state.mapZoom + 1);
      draw();
    }
  });

  // ── Controls Wiring ──
  function setViewMode(mode) {
    state.viewMode = mode;
    root.querySelectorAll('[data-atc-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.atcView === mode)));
    canvas.classList.toggle('is-rbl', mode === 'radar' || state.rblTool);
    if (mode === 'map') state.mapZoom = F.zoomForRangeNm(state.range, W, H, state.panCenter[0]);
    updateModeBadge();
    updateAttribution();
    draw();
  }
  root.querySelectorAll('[data-atc-view]').forEach((b) => b.addEventListener('click', () => setViewMode(b.dataset.atcView)));

  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(!state.playing));
  });

  function jumpToTime(sec) {
    if (state.mode !== 'recorded') return;
    state.t = Math.max(0, Math.min(LOOP_S, sec));
    if (scrubber) scrubber.value = String(Math.round(state.t));
    // Re-seed trails around scrubbed time so history points look authentic
    state.trails = state.base.map((a) => {
      if (!a.alt) return [];
      const pts = [];
      for (let s = state.t - 5 * TRAIL_EVERY; s < state.t; s += TRAIL_EVERY) {
        const prev = F.advance(a, s, advOpts());
        pts.push({ lat: prev.lat, lon: prev.lon, alt: prev.alt });
      }
      return pts;
    });
    state.lastTrail = state.t;
    state.lastPredAt = -1e9;
    step(0);
    clockEl.textContent = fmtClock(state.t);
    showAlerts(true);
    if (state.selected >= 0) showInfo();
    renderBoard(true);
    draw();
  }
  stepBackBtn.addEventListener('click', () => jumpToTime(state.t - 15));
  stepFwdBtn.addEventListener('click', () => jumpToTime(state.t + 15));
  scrubber.addEventListener('input', () => jumpToTime(Number(scrubber.value)));

  resetBtn.addEventListener('click', () => {
    if (state.mode === 'live') {
      pullLive();
    } else {
      jumpToTime(0);
      state.rbl = null;
      draw();
    }
  });

  speedSel.addEventListener('change', (e) => { state.speed = +e.target.value; });
  rangeSel.addEventListener('change', (e) => {
    state.range = +e.target.value;
    state.mapZoom = F.zoomForRangeNm(state.range, W, H, state.panCenter[0]);
    if (state.mode === 'live') pullLive();
    draw();
  });
  searchInput.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderBoard(true);
    draw();
  });
  filterSel.addEventListener('change', (e) => {
    state.filter = e.target.value;
    renderBoard(true);
    draw();
  });

  tilesChk.addEventListener('change', (e) => { state.tilesOn = e.target.checked; updateAttribution(); draw(); });
  weatherChk.addEventListener('change', (e) => {
    state.weatherOn = e.target.checked;
    if (state.weatherOn && !state.wxMeta) loadRainViewer();
    renderWeatherPane();
    updateAttribution();
    draw();
  });
  mapChk.addEventListener('change', (e) => { state.mapOn = e.target.checked; draw(); });
  vectorsChk.addEventListener('change', (e) => { state.vectors = e.target.checked; draw(); });
  labelsChk.addEventListener('change', (e) => { state.labelsOn = e.target.checked; draw(); });
  trailsChk.addEventListener('change', (e) => { state.trailsOn = e.target.checked; draw(); });

  rblBtn.addEventListener('click', () => {
    state.rblTool = !state.rblTool;
    rblBtn.setAttribute('aria-pressed', String(state.rblTool));
    canvas.classList.toggle('is-rbl', state.viewMode === 'radar' || state.rblTool);
  });

  zoomInBtn.addEventListener('click', () => {
    if (state.viewMode === 'map') state.mapZoom = Math.min(13, state.mapZoom + 1);
    else {
      const opts = [...rangeSel.options].map((o) => +o.value);
      const idx = opts.indexOf(state.range);
      if (idx > 0) { state.range = opts[idx - 1]; rangeSel.value = String(state.range); }
    }
    draw();
  });
  zoomOutBtn.addEventListener('click', () => {
    if (state.viewMode === 'map') state.mapZoom = Math.max(3, state.mapZoom - 1);
    else {
      const opts = [...rangeSel.options].map((o) => +o.value);
      const idx = opts.indexOf(state.range);
      if (idx < opts.length - 1) { state.range = opts[idx + 1]; rangeSel.value = String(state.range); }
    }
    draw();
  });
  recenterBtn.addEventListener('click', () => {
    state.follow = false;
    syncFollowBtn();
    state.panCenter = [state.center[0], state.center[1]];
    state.mapZoom = F.zoomForRangeNm(state.range, W, H, state.center[0]);
    state.panTouched = false;
    draw();
  });
  followBtn.addEventListener('click', () => {
    if (state.selected < 0) return;
    state.follow = !state.follow;
    syncFollowBtn();
    if (state.follow && state.viewMode === 'map' && state.list[state.selected]) {
      const a = state.list[state.selected];
      state.panCenter = [a.lat, a.lon];
    }
    showInfo();
    draw();
  });

  // Airport hub switching
  airportSel.addEventListener('change', () => {
    const chosen = F.PRESET_AIRPORTS.find((a) => a.icao === airportSel.value);
    if (!chosen) return;
    state.airport = chosen;
    state.center = [chosen.lat, chosen.lon];
    state.panCenter = [chosen.lat, chosen.lon];
    state.panTouched = false;
    state.mapZoom = chosen.zoom || 9;
    state.name = `${chosen.name} (${chosen.icao})`;
    loadMetar(chosen.icao);
    if (state.mode === 'live') {
      pullLive();
      loadMetar(chosen.icao, true);
    } else if (chosen.sample && sample) {
      useRecorded();
    } else {
      statusEl.textContent = `Showing ${chosen.icao} map — click Live (with relay) for traffic.`;
      setData([], [chosen.lat, chosen.lon], state.name, '');
      renderWeatherPane();
      if (relayBar && !relayUrl) openRelayBar(true);
    }
  });

  // Relay config panel
  function openRelayBar(open) {
    relayBar.hidden = !open;
    relayBtn.setAttribute('aria-expanded', String(open));
    if (open && relayInput) relayInput.focus();
  }
  relayBtn.addEventListener('click', () => openRelayBar(relayBar.hidden));
  relayCloseBtn.addEventListener('click', () => openRelayBar(false));
  relaySaveBtn.addEventListener('click', () => {
    const val = relayInput.value.trim();
    if (!val) return;
    relayUrl = val;
    saveRelay(val);
    openRelayBar(false);
    activateLive();
  });
  relayClearBtn.addEventListener('click', () => {
    relayUrl = '';
    if (relayInput) relayInput.value = '';
    saveRelay('');
    statusEl.textContent = 'Relay cleared. Using built-in /api/flights when available.';
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (e.key === ' ') {
      e.preventDefault();
      playBtn.click();
    } else if (e.key.toLowerCase() === 'm') {
      setViewMode(state.viewMode === 'map' ? 'radar' : 'map');
    } else if (e.key.toLowerCase() === 'r') {
      rblBtn.click();
    } else if (e.key.toLowerCase() === 'c') {
      recenterBtn.click();
    } else if (e.key === 'Escape') {
      state.rbl = null;
      state.rblTool = false;
      rblBtn.setAttribute('aria-pressed', 'false');
      canvas.classList.toggle('is-rbl', state.viewMode === 'radar');
      if (!e.defaultPrevented && state.selected >= 0) selectAircraft(-1);
      draw();
    }
  });

  // ── Data Sources ──
  const sourceBtns = root.querySelectorAll('[data-atc-source]');
  function setSourceBtnUI(mode) {
    sourceBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.atcSource === mode)));
  }

  function stopLive() {
    if (state.liveTimer) clearInterval(state.liveTimer);
    state.liveTimer = null;
  }

  function useRecorded() {
    stopLive();
    state.mode = 'recorded';
    setSourceBtnUI('recorded');
    updateModeBadge();
    if (scrubber) scrubber.disabled = false;
    state.airport = F.PRESET_AIRPORTS[0];
    if (airportSel) airportSel.value = state.airport.icao;
    state.liveSource = '';
    state.liveLicense = '';
    setData(F.normalize({ ac: sample.aircraft }), sample.center, sample.name, sample.capturedAt);
    statusEl.textContent = `${sample.aircraft.length} flights recorded ${sample.capturedAt.replace('T', ' ').replace('Z', ' UTC')}`;
    if (relayUrl) loadMetar(state.airport.icao);
    else renderWeatherPane();
  }

  async function pullLive() {
    const endpoint = relayUrl || '/api/flights';
    const nmFetch = Math.max(60, Math.min(250, state.range + 20));
    const url = endpoint + (endpoint.includes('?') ? '&' : '?')
      + 'lat=' + state.center[0].toFixed(4)
      + '&lon=' + state.center[1].toFixed(4)
      + '&nm=' + nmFetch;
    try {
      statusEl.textContent = `Fetching live ${state.airport.icao} traffic…`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const list = F.normalize(json);
      state.liveSource = json.source || 'Live ADS-B relay';
      state.liveLicense = json.license || '';
      state.liveAt = Date.now();
      setData(list, state.center, `${state.airport.name} (${state.airport.icao})`, json.capturedAt || new Date().toISOString(), {
        keepPan: state.panTouched,
        keepSelection: true,
      });
      statusEl.textContent = `${list.length} live via ${state.liveSource}${json.cached ? ' (cached)' : ''} · ${new Date().toLocaleTimeString()}`;
      return true;
    } catch (err) {
      stopLive();
      state.mode = 'recorded';
      setSourceBtnUI('recorded');
      updateModeBadge();
      if (scrubber) scrubber.disabled = false;
      openRelayBar(true);
      statusEl.textContent = `Live relay unavailable (${err.message}). Run node serve-local.js or enter a relay URL.`;
      return false;
    }
  }

  async function activateLive() {
    stopLive();
    state.mode = 'live';
    setSourceBtnUI('live');
    updateModeBadge();
    if (scrubber) scrubber.disabled = true;
    const ok = await pullLive();
    if (ok) {
      loadMetar(state.airport.icao, true);
      state.liveTimer = setInterval(pullLive, LIVE_POLL_MS);
    }
  }

  sourceBtns.forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.atcSource === 'live') activateLive();
      else if (sample) useRecorded();
    });
  });

  // ── Main Render Loop ──
  ready = true;
  let uiTick = 0;
  SimKit.loop((dt) => {
    step(Math.min(dt, 0.25));
    draw();
    if ((uiTick += dt) > 0.25) {
      uiTick = 0;
      const airCount = state.list.filter((a) => a.alt > 0).length;
      const gndCount = state.list.length - airCount;
      if (statsEl) statsEl.textContent = `${airCount} AIR · ${gndCount} GND`;
      const zulu = state.mode === 'live'
        ? formatZulu(Date.now())
        : (state.capturedMs ? formatZulu(state.capturedMs + state.t * 1000) : fmtClock(state.t));
      if (zuluEl) zuluEl.textContent = zulu;
      clockEl.textContent = state.mode === 'live' ? 'LIVE' : fmtClock(state.t);
      if (state.mode === 'recorded' && scrubber) scrubber.value = String(Math.round(state.t));
      showAlerts();
      renderBoard(false);
      if (state.selected >= 0 && state.activeTab === 'details') showInfo();
    }
  }, { el: SimKit.stage(canvas) });

  // Bootstrap recorded sample
  updateModeBadge();
  updateAttribution();
  fetch(root.dataset.sample)
    .then((r) => r.json())
    .then((d) => {
      sample = d;
      useRecorded();
      renderBoard(true);
      showInfo();
      draw();
    })
    .catch(() => {
      statusEl.textContent = 'The recorded traffic file did not load.';
    });
})();
