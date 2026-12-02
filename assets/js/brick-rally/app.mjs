// Brick Rally: build or scan a brick car, then race it solo or with anyone on your WiFi.
// UI + game loop. The maths lives in car-model / scan / track / physics (pure, tested),
// the networking in net.mjs, the drawing in render.mjs.

import * as Car from './car-model.mjs';
import { scanCar } from './scan.mjs';
import { mountScan3D } from '../scan3d/widget.mjs';
import { createCalibrator, CAR_LANDMARKS } from '../scan3d/calibrator.mjs';
import { encodeColoredGlb, encodeStl } from '../scan3d/core.mjs';
import { TRACKS, buildTrack, gridSlot, pointAt } from './track.mjs';
import { DT, newCar, stepCar, botInput, collideCars, applySlipstream } from './physics.mjs';
import { Bus, HostSession, GuestSession, findNeighborhood, watchLobbies, relayFromUrl, makeCode, cleanCode, cleanName, randomId } from './net.mjs';
import { Scene3D } from './render.mjs';
import { SoundEngine } from './audio.mjs';

const STORE = 'classroomos:brick-rally:v1';
const SCAN_DB = 'classroomos-brick-rally-scan';
const SCAN_STORE = 'mesh';
const MAX_PLAYERS = 8;
const BOT_NAMES = ['Brickbot', 'Stud Muffin', 'Axle', 'Gearbox', 'Sprocket', 'Turbo Tile', 'Hinge', 'Baseplate Bob'];
const SEND_HZ = 20;

function openScanDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('no idb')); return; }
    const req = indexedDB.open(SCAN_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(SCAN_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function persistScanMesh(mesh) {
  try {
    const db = await openScanDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(SCAN_STORE, 'readwrite');
      const st = tx.objectStore(SCAN_STORE);
      if (mesh) st.put(mesh, 'active'); else st.delete('active');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch { /* optional persistence */ }
}
async function restoreScanMesh() {
  try {
    const db = await openScanDb();
    const res = await new Promise((resolve) => {
      const tx = db.transaction(SCAN_STORE, 'readonly');
      const req = tx.objectStore(SCAN_STORE).get('active');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return res && res.positions && res.normals ? res : null;
  } catch { return null; }
}

const $ = (root, sel) => root.querySelector(sel);
const $$ = (root, sel) => [...root.querySelectorAll(sel)];
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const fmtTime = (ms) => { if (ms == null) return '—'; const s = ms / 1000; return `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`; };
/** A small side view of a car (nose to the right) for the preset buttons: the nearest brick in each column, plus wheels. */
function sideView(cells) {
  const CW = 5, CH = 6, R = Car.WHEEL_R / Car.CELL * CW;
  const b = Car.bounds(cells) || { y1: 0, z0: 0, z1: Car.L - 1 };
  let rects = '';
  for (let y = 0; y < Car.H; y++) for (let z = 0; z < Car.L; z++) {
    let c = 0;
    for (let x = 0; x < Car.W && !c; x++) c = cells[Car.idx(x, y, z)];
    if (c) rects += `<rect x="${z * CW}" y="${(Car.H - 1 - y) * CH}" width="${CW + .4}" height="${CH + .4}" fill="${Car.PALETTE[c].hex}"/>`;
  }
  const mid = (b.z0 + b.z1 + 1) / 2 * CW, half = (b.z1 - b.z0 + 1) * CW * 0.3;
  const wy = Car.H * CH - CH / 2;
  const wheels = [mid - half, mid + half].map(cx => `<circle cx="${cx}" cy="${wy}" r="${R}" fill="#111"/><circle cx="${cx}" cy="${wy}" r="${R * .45}" fill="#b9c2cf"/>`).join('');
  // frame the car itself (wheels can poke past its ends), so short cars aren't drawn tiny
  const top = (Car.H - 1 - b.y1) * CH;
  const x0 = Math.min(b.z0 * CW, mid - half - R), x1 = Math.max((b.z1 + 1) * CW, mid + half + R);
  return `<svg class="br-preset-art" viewBox="${x0 - 2} ${top - 2} ${x1 - x0 + 4} ${wy + R - top + 4}" aria-hidden="true" focusable="false">${rects}${wheels}</svg>`;
}

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
function save(data) { try { localStorage.setItem(STORE, JSON.stringify(data)); } catch { /* private mode */ } }

export function mount(root) {
  if (!root) return;
  const canvas = $(root, '.br-canvas');
  let scene;
  try { scene = new Scene3D(canvas); } catch (e) {
    root.classList.add('br-no-webgl');
    $(root, '[data-br-toast]').textContent = 'This browser could not start 3D graphics (WebGL).';
    return;
  }

  // ------------------------------------------------------------------ state
  const saved = load();
  const records = saved.records && typeof saved.records === 'object' ? saved.records : {};
  const sound = new SoundEngine();
  const me = {
    id: randomId(8),
    name: cleanName(saved.name || ''),
    cells: (saved.car && Car.decodeCar(saved.car)) || Car.preset('roadster'),
    scanMesh: null,
  };
  let tool = 'add', color = 1, mirror = true;
  const undo = [], redo = [];
  let prevBars = null;

  let net = null;          // { bus, neighborhoods, watcher }
  let session = null;      // HostSession | GuestSession | null
  let role = null;         // 'solo' | 'host' | 'guest'
  let lobby = { players: [], track: TRACKS[0].id, laps: 3, bots: 3, phase: 'lobby' };
  let race = null;

  root.addEventListener('pointerdown', () => sound.unlock(), { passive: true });

  const screens = Object.fromEntries($$(root, '[data-br-screen]').map(el => [el.dataset.brScreen, el]));
  function show(name) {
    if (root.dataset.brView === name) return;
    for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
    root.dataset.brView = name;
    scene.setBuilding(name === 'garage' && root.dataset.brTab === 'build');
    if (name === 'play') renderPB();
    screens[name]?.querySelector('h2')?.focus?.({ preventScroll: true });
  }

  const toastEl = $(root, '[data-br-toast]');
  let toastTimer;
  function toast(text, ms = 3500) {
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), ms);
  }

  function persist() { save({ name: me.name, car: Car.encodeCar(me.cells), records }); }

  // ------------------------------------------------------------------ garage
  const nameInput = $(root, '[data-br-name]');
  nameInput.value = saved.name || '';
  nameInput.addEventListener('input', () => { me.name = cleanName(nameInput.value); persist(); });

  const presetBox = $(root, '[data-br-presets]');
  const presetCodes = new Map(Car.PRESETS.map(p => [p.id, Car.encodeCar(p.build())]));
  presetBox.innerHTML = Car.PRESETS.map(p => `<button type="button" data-preset="${p.id}" aria-pressed="false">${sideView(p.build())}<span>${esc(p.name)}</span></button>`).join('');
  presetBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-preset]');
    if (!b) return;
    setCells(Car.preset(b.dataset.preset), true);
  });

  const codeBox = $(root, '[data-br-code-box]');
  const codeLoadBtn = $(root, '[data-br-load-car]');
  const carCodeInput = $(root, '[data-br-car-code]');
  $(root, '[data-br-copy-car]').addEventListener('click', async () => {
    const code = Car.encodeCar(me.cells);
    try { await navigator.clipboard.writeText(code); toast('Car code copied!'); }
    catch { codeBox.hidden = false; codeLoadBtn.setAttribute('aria-expanded', 'true'); carCodeInput.value = code; carCodeInput.select(); toast('Copy the car code below.'); }
  });
  codeLoadBtn.addEventListener('click', () => {
    codeBox.hidden = !codeBox.hidden;
    codeLoadBtn.setAttribute('aria-expanded', String(!codeBox.hidden));
    if (!codeBox.hidden) { carCodeInput.value = ''; carCodeInput.focus(); }
  });
  codeBox.addEventListener('submit', (e) => {
    e.preventDefault();
    const decoded = Car.decodeCar(carCodeInput.value.trim());
    if (!decoded || Car.countBricks(decoded) < 1) { toast('Invalid car code. Codes start with v1:'); return; }
    setCells(decoded, true);
    codeBox.hidden = true;
    codeLoadBtn.setAttribute('aria-expanded', 'false');
    toast('Car loaded!');
  });

  const swatches = $(root, '[data-br-swatches]');
  function selectColor(c) {
    color = c;
    $$(swatches, '[data-color]').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.color === c)));
  }
  swatches.innerHTML = Car.PALETTE.slice(1).map((p, i) => `<button type="button" class="br-swatch" style="--c:${p.hex}" data-color="${i + 1}" aria-label="${p.name}" title="${p.name}" aria-pressed="${i + 1 === color}"></button>`).join('');
  swatches.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    selectColor(+b.dataset.color);
    if (tool === 'remove') setTool('add');
  });

  function setTool(t) {
    tool = t;
    $$(root, '[data-br-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.brTool === t)));
  }
  $$(root, '[data-br-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.brTool)));
  const mirrorBox = $(root, '[data-br-mirror]');
  mirrorBox.checked = mirror;
  mirrorBox.addEventListener('change', () => { mirror = mirrorBox.checked; });
  $(root, '[data-br-undo]').addEventListener('click', () => { if (undo.length) { redo.push(Car.encodeCar(me.cells)); setCells(Car.decodeCar(undo.pop()), false); } });
  $(root, '[data-br-redo]').addEventListener('click', () => { if (redo.length) { undo.push(Car.encodeCar(me.cells)); setCells(Car.decodeCar(redo.pop()), false); } });
  $(root, '[data-br-clear]').addEventListener('click', () => {
    const c = Car.emptyCar();
    Car.fillBox(c, 1, 0, 1, 8, 0, 14, 5); // keep a chassis so there's something to build on
    setCells(c, true);
  });

  const statsEl = $(root, '[data-br-stats]');
  function renderStats() {
    const st = Car.carStats(me.cells);
    const prev = prevBars;
    prevBars = { ...st.bars };
    const bar = (key, label, v) => {
      const diff = prev ? v - prev[key] : 0;
      const cls = diff > 0 ? ' is-up' : diff < 0 ? ' is-down' : '';
      return `<div class="br-stat${cls}"><span>${label}</span><meter min="0" max="10" value="${v}" aria-label="${label} ${v} of 10"></meter><b aria-hidden="true">${v}</b></div>`;
    };
    const aeroPct = Math.round((st.aero ?? 0.5) * 100);
    const cgTag = (st.cg ?? 0.4) < 0.34 ? 'Low CG' : (st.cg ?? 0.4) < 0.55 ? 'Mid CG' : 'High CG';
    statsEl.innerHTML = `${bar('speed', 'Top speed', st.bars.speed)}${bar('accel', 'Acceleration', st.bars.accel)}${bar('grip', 'Grip', st.bars.grip)}${bar('weight', 'Weight', st.bars.weight)}<p class="br-muted">${st.bricks} bricks · Aero ${aeroPct}% · ${cgTag}</p>`;
    const code = Car.encodeCar(me.cells);
    $$(presetBox, '[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(presetCodes.get(b.dataset.preset) === code)));
  }

  const scanBadge = $(root, '[data-br-scan-badge]');
  function setScanMesh(mesh) {
    me.scanMesh = mesh || null;
    scanBadge.hidden = !me.scanMesh;
    if (scene.mode === 'garage') scene.setGarageCar(me.cells, me.scanMesh);
    persistScanMesh(me.scanMesh);
  }
  $(root, '[data-br-clear-scan]').addEventListener('click', () => {
    setScanMesh(null);
    toast('Switched back to brick build.');
  });

  function setCells(cells, record, { keepScan = false } = {}) {
    if (!keepScan && me.scanMesh) setScanMesh(null);
    if (record) { undo.push(Car.encodeCar(me.cells)); if (undo.length > 60) undo.shift(); redo.length = 0; }
    me.cells = cells;
    if (scene.mode === 'garage') scene.setGarageCar(cells, me.scanMesh);
    renderStats();
    persist();
    $(root, '[data-br-undo]').disabled = !undo.length;
    $(root, '[data-br-redo]').disabled = !redo.length;
  }

  // garage tabs
  const tabs = $$(root, '[data-br-tab]');
  function setTab(name) {
    tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.brTab === name)));
    $$(root, '[data-br-pane]').forEach(p => { p.hidden = p.dataset.brPane !== name; });
    root.dataset.brTab = name;
    scene.setBuilding(name === 'build' && root.dataset.brView === 'garage');
  }
  tabs.forEach(t => t.addEventListener('click', () => setTab(t.dataset.brTab)));

  // editing on the 3D view: click = apply tool, right-click = remove, alt+click = eyedropper, drag = orbit
  let down = null;
  canvas.addEventListener('contextmenu', (e) => {
    if (scene.mode === 'garage' && scene.building) e.preventDefault();
  });
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, btn: e.button }; });
  canvas.addEventListener('pointermove', (e) => {
    if (scene.mode !== 'garage' || !scene.building || e.pointerType === 'touch') return;
    const p = scene.pick(e.clientX, e.clientY);
    const cell = tool === 'add' ? p?.add : p?.hit;
    scene.showGhost(cell, tool === 'remove' ? '#ff4d4d' : Car.PALETTE[color].hex);
  });
  canvas.addEventListener('pointerleave', () => scene.showGhost(null));
  canvas.addEventListener('pointerup', (e) => {
    if (!down || scene.mode !== 'garage' || !scene.building) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const btn = down.btn;
    down = null;
    if (moved > 6) return;
    const p = scene.pick(e.clientX, e.clientY);
    if (!p) return;

    // Alt+click eyedropper
    if (e.altKey && p.hit) {
      const picked = Car.get(me.cells, p.hit.x, p.hit.y, p.hit.z);
      if (picked) {
        selectColor(picked);
        if (tool === 'remove') setTool('paint');
        sound.playClick('paint');
        toast(`Picked ${Car.PALETTE[picked].name}`);
      }
      return;
    }

    const activeTool = btn === 2 ? 'remove' : tool;
    const cell = activeTool === 'add' ? p.add : p.hit;
    if (!cell) return;
    const next = me.cells.slice();
    if (activeTool === 'fill') {
      let painted = Car.floodPaint(next, cell.x, cell.y, cell.z, color);
      if (mirror) painted += Car.floodPaint(next, Car.W - 1 - cell.x, cell.y, cell.z, color);
      if (painted) {
        sound.playClick('fill');
        setCells(next, true);
      }
    } else {
      const v = activeTool === 'remove' ? 0 : color;
      Car.set(next, cell.x, cell.y, cell.z, v);
      if (mirror) Car.set(next, Car.W - 1 - cell.x, cell.y, cell.z, v);
      sound.playClick(activeTool);
      setCells(next, true);
    }
    scene.showGhost(null);
  });

  // ------------------------------------------------------------------ scanner (shared scan3d engine)
  const scanMount = $(root, '[data-br-scan-mount]');
  const scanner = mountScan3D(scanMount, {
    subject: 'car',
    modes: ['views', 'turntable'],
    defaultMode: 'views',
    styleOptions: [
      { id: 'mesh', label: '3D Scan' },
      { id: 'bricks', label: 'Brick Car' },
    ],
    defaultStyle: 'mesh',
    defaultProfile: 'rounded',
    forwardAxis: '+z',
    maxDim: 32,
    buildLabel: 'Build my car from the photos',
    showExport: true,
    printPrepUrl: '../../../print-prep.html',
    introText: 'Put your creation on a plain table or sheet of paper. Capture 3 views or a 360° spin.',
    viewSlots: [
      { key: 'side', title: 'Side', hint: 'Nose pointing right', camHint: 'Side: nose pointing right', required: true },
      { key: 'front', title: 'Front', hint: 'Look at the nose', camHint: 'Front: look at the nose', required: false },
      { key: 'top', title: 'Top', hint: 'Nose pointing up', camHint: 'Top: nose pointing up', required: false },
    ],
    onScan({ input, mode, style, segOpts }) {
      const res = scanCar(input, { mode, style, segOpts });
      setScanMesh(res.mesh);
      setCells(res.cells, true, { keepScan: Boolean(res.mesh) });
      const msg = style === 'mesh'
        ? `Built 3D scan (${res.report.triangles} triangles from ${res.report.views.join(', ')}). Ready to race or export!`
        : `Built ${res.report.bricks} bricks from ${res.report.views.join(', ')}. Fix anything it got wrong in Build.`;
      scanner.setStatus(msg);
      toast(style === 'mesh' ? '3D scan ready! Race it or export to Print Prep.' : 'Scanned! Tidy it up in Build, then race.');
      return res;
    },
  });

  // STL / GLB import + Fish-Tank-style 3-dot orientation inside Scan tab
  const importBox = $(root, '[data-br-import-box]');
  const modelFileInput = $(root, '[data-br-model-file]');
  const calWrap = $(root, '[data-br-cal-wrap]');
  const calCanvas = $(root, '[data-br-cal-canvas]');
  const calGuide = $(root, '[data-br-cal-guide]');
  const dotButtons = $$(root, '[data-br-dot]');
  let calibrator = null;

  function ensureCalibrator() {
    if (calibrator) return calibrator;
    calibrator = createCalibrator(calCanvas, {
      background: 0x0a0f17,
      landmarks: CAR_LANDMARKS,
      onGuide(activeMode, guide) {
        calGuide.textContent = guide;
        dotButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.brDot === activeMode)));
      },
    });
    return calibrator;
  }

  dotButtons.forEach((b) => b.addEventListener('click', () => ensureCalibrator().setMode(b.dataset.brDot)));
  $(root, '[data-br-dot-reset]').addEventListener('click', () => ensureCalibrator().resetDots());

  modelFileInput.addEventListener('change', async () => {
    const file = modelFileInput.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      importBox.open = true;
      calWrap.hidden = false;
      const cal = ensureCalibrator();
      cal.resize();
      if (file.name.toLowerCase().endsWith('.glb')) await cal.loadGLB(buf);
      else await cal.loadSTL(buf, '#ffd400');
    } catch {
      toast('Could not read that 3D model file.');
    }
    modelFileInput.value = '';
  });

  $(root, '[data-br-use-model]').addEventListener('click', () => {
    if (!calibrator) return;
    const mesh = calibrator.extractOrientedMesh({ forwardAxis: '+z', centerY: false });
    if (!mesh) { toast('Load a 3D file first.'); return; }
    // Build a matching-proportion brick proxy for stats, minimap color, and multiplayer fallback.
    const [sx, sy, sz] = mesh.bounds.size;
    const maxS = Math.max(sx, sy, sz) || 1;
    const w = Math.max(4, Math.min(Car.W, Math.round((sx / maxS) * Car.L * 0.7)));
    const h = Math.max(2, Math.min(Car.H, Math.round((sy / maxS) * Car.L * 0.7 / 1.2)));
    const l = Math.max(6, Math.min(Car.L, Math.round((sz / maxS) * Car.L)));
    const proxy = Car.emptyCar();
    const x0 = Math.floor((Car.W - w) / 2);
    const z0 = Math.floor((Car.L - l) / 2);
    Car.fillBox(proxy, x0, 0, z0, x0 + w - 1, h - 1, z0 + l - 1, 3);
    setScanMesh(mesh);
    setCells(proxy, true, { keepScan: true });
    scanner.showExportResult({
      glbBytes: encodeColoredGlb(mesh, { name: 'BrickRallyImport' }),
      stlBytes: encodeStl(mesh, { sizeMm: 90, header: 'Brick Rally Import' }),
    });
    toast('3D model mounted on wheels! Ready to race.');
  });

  // ------------------------------------------------------------------ play menu
  const trackSelects = $$(root, '[data-br-track]');
  trackSelects.forEach(sel => { sel.innerHTML = TRACKS.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join(''); });
  const soloTrackSel = $(root, '[data-br-solo-track]');
  const pbEl = $(root, '[data-br-pb]');
  function renderPB() {
    const r = records[soloTrackSel.value];
    if (!r) { pbEl.textContent = ''; return; }
    const parts = [];
    if (typeof r.bestRaceMs === 'number') parts.push(`Best race ${fmtTime(r.bestRaceMs)}`);
    if (typeof r.bestLapMs === 'number') parts.push(`Best lap ${fmtTime(r.bestLapMs)}`);
    pbEl.textContent = parts.join(' · ');
  }
  soloTrackSel.addEventListener('change', renderPB);
  renderPB();

  $(root, '[data-br-go-play]').addEventListener('click', () => { show('play'); startNet(); });
  $$(root, '[data-br-back-garage]').forEach(b => b.addEventListener('click', () => { leaveSession(); showGarage(); }));

  const nearbyEl = $(root, '[data-br-nearby]');
  const netStatus = $(root, '[data-br-net-status]');
  let lobbies = [];
  function renderNearby() {
    if (!net?.bus) { nearbyEl.innerHTML = ''; return; }
    if (!lobbies.length) {
      nearbyEl.innerHTML = `<li class="br-muted">${net.neighborhoods.length ? 'No races on this WiFi yet. Host one, or wait a moment.' : 'Couldn\'t detect your WiFi. Join with a code instead.'}</li>`;
      return;
    }
    nearbyEl.innerHTML = lobbies.map(l => `<li><button type="button" data-join="${l.code}" ${l.players >= l.max ? 'disabled' : ''}>
      <strong>${esc(l.host)}'s race</strong><span>${esc(l.track)} · ${l.players}/${l.max} players${l.phase === 'race' ? ' · racing now' : ''}</span><b>${l.code}</b></button></li>`).join('');
  }
  nearbyEl.addEventListener('click', (e) => { const b = e.target.closest('[data-join]'); if (b) join(b.dataset.join); });

  async function startNet() {
    if (net) { net.watcher?.refresh(); return net; }
    net = { bus: null, neighborhoods: [], watcher: null, ready: null };
    netStatus.textContent = 'Connecting to the game relays…';
    renderNearby();
    net.ready = (async () => {
      const relay = relayFromUrl(location.href);
      const [nbs, bus] = await Promise.all([
        // a local relay *is* the WiFi, so everyone on it shares one neighbourhood
        relay ? Promise.resolve(['local']) : findNeighborhood().catch(() => []),
        new Bus(relay ? { brokers: [relay] } : {}).start(),
      ]);
      net.bus = bus; net.neighborhoods = nbs;
      const st = () => { const s = bus.status(); netStatus.textContent = `Online · ${s.connected}/${s.total} relays${nbs.length ? ' · looking on this WiFi' : ''}`; };
      bus.on('status', st); st();
      net.watcher = watchLobbies(bus, nbs, (l) => { lobbies = l; renderNearby(); });
      renderNearby();
      return net;
    })();
    try { await net.ready; } catch (e) {
      netStatus.textContent = e.message;
      net = null;
      nearbyEl.innerHTML = '';
    }
    return net;
  }

  $(root, '[data-br-solo]').addEventListener('click', () => {
    role = 'solo';
    lobby = { players: [playerEntry()], track: $(root, '[data-br-solo-track]').value, laps: +$(root, '[data-br-solo-laps]').value, bots: +$(root, '[data-br-solo-bots]').value, phase: 'lobby' };
    startRace(makeGo());
  });

  $(root, '[data-br-host]').addEventListener('click', async () => {
    const n = await startNet();
    if (!n) { toast('Hosting needs the game relays. Try a phone hotspot, or race solo.'); return; }
    role = 'host';
    lobby = { players: [playerEntry()], track: TRACKS[0].id, laps: 3, bots: 0, phase: 'lobby' };
    session = new HostSession(n.bus, {
      neighborhoods: n.neighborhoods,
      info: () => ({ host: me.name, players: lobby.players.length, max: MAX_PLAYERS, track: trackDef(lobby.track).name, phase: lobby.phase === 'lobby' ? 'lobby' : 'race' }),
    }).start();
    session.on('message', onHostMessage);
    session.on('leave', (id) => {
      const p = lobby.players.find(x => x.id === id);
      lobby.players = lobby.players.filter(x => x.id !== id);
      if (p) toast(`${p.name} left`);
      if (race) { race.cars.get(id) && scene.removeCar(id); race.cars.delete(id); }
      pushLobby();
    });
    session.on('links', renderLobby);
    showLobby();
    pushLobby();
  });

  const codeInput = $(root, '[data-br-code]');
  $(root, '[data-br-join-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = cleanCode(codeInput.value);
    if (!code) { toast('Codes are 4 letters, like BRKZ.'); return; }
    join(code);
  });

  async function join(code) {
    const n = await startNet();
    if (!n) { toast('Joining needs the game relays. Try a phone hotspot.'); return; }
    leaveSession();
    role = 'guest';
    lobby = { players: [], track: TRACKS[0].id, laps: 3, bots: 0, phase: 'lobby', code };
    const g = session = new GuestSession(n.bus, { code, id: me.id }).start();
    let accepted = false, tries = 0;
    const knock = () => g.send({ t: 'join', name: me.name, car: Car.encodeCar(me.cells) });
    knock();
    const knocker = setInterval(() => {
      if (accepted || session !== g) { clearInterval(knocker); return; }
      if (++tries > 8) { clearInterval(knocker); toast(`No answer from race ${code}. Check the code?`); leaveSession(); show('play'); return; }
      knock();
    }, 1500);
    g.on('message', (m) => {
      if (session !== g) return;
      if (m.t === 'lobby') {
        lobby = { ...lobby, ...sanitizeLobby(m) };
        if (!accepted && lobby.players.some(p => p.id === me.id)) { accepted = true; g.connectDirect(); toast('Joined!'); }
        if (accepted && !race) showLobby(); // after a race, guests stay on the results until they press Back
        renderLobby();
      } else if (m.t === 'full') { toast('That race is full.'); leaveSession(); show('play'); }
      else if (m.t === 'go') startRace(m);
      else if (m.t === 'snap') applySnap(m);
      else if (m.t === 'res') showResults(m.order);
    });
    g.on('link', renderLobby);
    g.on('closed', () => { toast('The host closed the race.'); leaveSession(); endRaceView(); show('play'); });
    g.on('kicked', () => { toast('The host removed you from the race.'); leaveSession(); endRaceView(); show('play'); });
    g.on('lost', () => { if (session === g) { toast('Lost contact with the host.'); leaveSession(); endRaceView(); show('play'); } });
    showLobby();
  }

  function leaveSession() {
    session?.close?.();
    session = null;
    if (role !== 'solo') role = null;
  }

  function playerEntry() { return { id: me.id, name: me.name, car: Car.encodeCar(me.cells) }; }
  const trackDef = (id) => TRACKS.find(t => t.id === id) || TRACKS[0];

  function sanitizeLobby(m) {
    const players = (Array.isArray(m.players) ? m.players : []).slice(0, MAX_PLAYERS)
      .filter(p => p && typeof p.id === 'string' && Car.decodeCar(p.car))
      .map(p => ({ id: p.id.slice(0, 20), name: cleanName(p.name), car: p.car, via: p.via === 'p2p' ? 'p2p' : p.via === 'host' ? 'host' : 'relay' }));
    return { players, track: trackDef(m.track).id, laps: Math.max(1, Math.min(9, +m.laps || 3)), bots: Math.max(0, Math.min(7, +m.bots || 0)), phase: ['lobby', 'race'].includes(m.phase) ? m.phase : 'lobby' };
  }

  // ------------------------------------------------------------------ host
  function onHostMessage(m, from) {
    if (m.t === 'join') {
      const car = Car.decodeCar(m.car);
      if (!car) return;
      const existing = lobby.players.find(p => p.id === from);
      if (!existing && lobby.players.length >= MAX_PLAYERS) { session.sendTo(from, { t: 'full' }); return; }
      if (existing) { existing.name = cleanName(m.name); existing.car = m.car; }
      else { lobby.players.push({ id: from, name: cleanName(m.name), car: m.car }); toast(`${cleanName(m.name)} joined`); }
      pushLobby();
    } else if (m.t === 'st' && race) {
      const e = race.cars.get(from);
      if (e && Array.isArray(m.s)) receiveState(e, m.s);
    } else if (m.t === 'fin' && race) {
      const e = race.cars.get(from);
      if (e && e.finishTime == null && typeof m.time === 'number') { e.finishTime = Math.max(1000, m.time); checkRaceOver(); }
    }
  }

  function pushLobby() {
    if (role !== 'host' || !session) return;
    const links = new Map([...session.peers.values()].map(p => [p.id, p.via]));
    const msg = { t: 'lobby', players: lobby.players.map(p => ({ ...p, via: p.id === me.id ? 'host' : links.get(p.id) || 'relay' })), track: lobby.track, laps: lobby.laps, bots: lobby.bots, phase: race && race.phase !== 'done' ? 'race' : 'lobby' };
    session.broadcast(msg);
    session.beacon();
    renderLobby();
  }
  setInterval(() => { if (role === 'host' && session && (!race || race.phase === 'done')) pushLobby(); }, 3000);

  // ------------------------------------------------------------------ lobby screen
  const lobbyList = $(root, '[data-br-players]');
  const hostControls = $(root, '[data-br-host-controls]');
  function showLobby() { show('lobby'); showGarageScene(); renderLobby(); }
  function renderLobby() {
    const code = role === 'host' ? session?.code : lobby.code;
    $(root, '[data-br-room-code]').textContent = code || '····';
    const link = new URL(location.href); link.hash = code ? `join=${code}` : '';
    $(root, '[data-br-room-link]').value = link.href;
    lobbyList.innerHTML = lobby.players.map(p => {
      const cells = Car.decodeCar(p.car);
      const via = role === 'host' ? (p.id === me.id ? 'host' : session?.peers?.get(p.id)?.via || 'relay') : p.via;
      const tag = via === 'host' ? 'host' : via === 'p2p' ? 'direct' : 'via relay';
      const kick = role === 'host' && p.id !== me.id ? `<button type="button" class="br-kick" data-kick="${p.id}" aria-label="Remove ${esc(p.name)}">✕</button>` : '';
      return `<li><span class="br-dot" style="--c:${cells ? Car.mainColor(cells) : '#888'}"></span><strong>${esc(p.name)}${p.id === me.id ? ' (you)' : ''}</strong><small>${tag} · ${cells ? Car.countBricks(cells) : 0} bricks</small>${kick}</li>`;
    }).join('') + (lobby.bots ? `<li class="br-muted"><span class="br-dot" style="--c:#888"></span>+ ${lobby.bots} bot${lobby.bots > 1 ? 's' : ''}</li>` : '');
    hostControls.hidden = role !== 'host';
    $(root, '[data-br-guest-wait]').hidden = role !== 'guest';
    $(root, '[data-br-lobby-track]').value = lobby.track;
    $(root, '[data-br-lobby-laps]').value = String(lobby.laps);
    $(root, '[data-br-lobby-bots]').value = String(lobby.bots);
    const waitText = $(root, '[data-br-guest-wait]');
    if (role === 'guest') {
      const joined = lobby.players.some(p => p.id === me.id);
      waitText.textContent = !joined ? 'Knocking…' : lobby.phase === 'race' ? 'A race is on. You\'re in the next one.' : `Waiting for the host to start · ${trackDef(lobby.track).name}, ${lobby.laps} laps`;
    }
    if (role === 'host') {
      const s = session?.linkSummary?.() || { p2p: 0, relay: 0 };
      $(root, '[data-br-link-note]').textContent = s.p2p + s.relay ? `${s.p2p} direct · ${s.relay} through the relay` : 'Share the code, or friends on this WiFi will see your race in their list.';
    }
  }
  lobbyList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kick]');
    if (b && role === 'host') { session.kick(b.dataset.kick); lobby.players = lobby.players.filter(p => p.id !== b.dataset.kick); pushLobby(); }
  });
  $(root, '[data-br-lobby-track]').addEventListener('change', (e) => { lobby.track = e.target.value; pushLobby(); });
  $(root, '[data-br-lobby-laps]').addEventListener('change', (e) => { lobby.laps = +e.target.value; pushLobby(); });
  $(root, '[data-br-lobby-bots]').addEventListener('change', (e) => { lobby.bots = Math.min(+e.target.value, MAX_PLAYERS - lobby.players.length); pushLobby(); });
  $(root, '[data-br-copy-link]').addEventListener('click', async () => {
    const v = $(root, '[data-br-room-link]').value;
    try { await navigator.clipboard.writeText(v); toast('Link copied'); } catch { $(root, '[data-br-room-link]').select(); }
  });
  $(root, '[data-br-start]').addEventListener('click', () => {
    if (role !== 'host') return;
    const go = makeGo();
    lobby.phase = 'race';
    session.broadcast(go);
    session.beacon();
    startRace(go);
  });
  $(root, '[data-br-leave]').addEventListener('click', () => { leaveSession(); endRaceView(); show('play'); startNet(); });

  // ------------------------------------------------------------------ race
  function makeGo() {
    const grid = lobby.players.map(p => ({ id: p.id, name: p.name, car: p.car }));
    const nBots = Math.max(0, Math.min(lobby.bots, MAX_PLAYERS - grid.length));
    for (let i = 0; i < nBots; i++) {
      const preset = Car.PRESETS[i % Car.PRESETS.length];
      grid.push({ id: 'bot' + i, name: BOT_NAMES[i], car: Car.encodeCar(preset.build()), bot: true, skill: 0.82 + (i % 4) * 0.05, lane: ((i % 3) - 1) * 2.2 });
    }
    // shuffle the grid so the host doesn't always start on pole
    for (let i = grid.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]]; }
    return { t: 'go', track: lobby.track, laps: lobby.laps, grid, in: 4000, id: randomId(6) };
  }

  const hud = $(root, '[data-br-hud]');
  const countEl = $(root, '[data-br-count]');
  const minimap = $(root, '.br-minimap');
  const turboEl = $(root, '[data-br-turbo]');
  const turboLabel = $(root, '[data-br-turbo-label]');
  const turboFill = $(root, '[data-br-turbo-fill]');
  const bannerEl = $(root, '[data-br-banner]');
  const wrongWayEl = $(root, '[data-br-wrongway]');
  const muteBtn = $(root, '[data-br-mute]');
  let bannerTimer = null;
  function showBanner(text, ms = 1800) {
    bannerEl.textContent = text;
    bannerEl.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { bannerEl.hidden = true; }, ms);
  }
  function syncMuteBtn() {
    muteBtn.textContent = sound.muted ? '🔇 Muted' : '🔊 Sound';
    muteBtn.setAttribute('aria-pressed', String(sound.muted));
  }
  syncMuteBtn();

  function startRace(go) {
    if (race?.goId === go.id && race.phase !== 'done') return;
    const def = trackDef(go.track);
    scene.loadTrack(def);
    scene.setStartLights(0);
    const T = scene.track;
    race = { goId: go.id, def, T, laps: Math.max(1, Math.min(9, +go.laps || 3)), cars: new Map(), phase: 'countdown', startAt: performance.now() + Math.min(6000, +go.in || 4000), sendAcc: 0, simAcc: 0, results: null, firstFinish: null, countdownGas: false, lastBeep: null };
    (go.grid || []).slice(0, MAX_PLAYERS).forEach((g, slot) => {
      const cells = Car.decodeCar(g.car);
      if (!cells) return;
      const stats = Car.carStats(cells);
      const local = g.id === me.id;
      const simulated = local || (g.bot && role !== 'guest');
      const entry = { id: g.id, name: cleanName(g.name), cells, color: Car.mainColor(cells), car: newCar(gridSlot(T, slot), stats), local, bot: !!g.bot, simulated, skill: +g.skill || 0.9, lane: +g.lane || 0, finishTime: null, net: null, prevLap: 0, lapStart: null, bestLap: null, prevBump: 0 };
      race.cars.set(g.id, entry);
      scene.addCar(g.id, cells, local ? null : entry.name, entry.color, local ? me.scanMesh : null);
      scene.poseCar(g.id, entry.car);
    });
    if (!race.cars.has(me.id)) { race.spectator = true; }
    root.classList.add('br-racing');
    overlay(true);
    hud.hidden = false;
    bannerEl.hidden = true;
    wrongWayEl.hidden = true;
    turboEl.hidden = true;
    $(root, '[data-br-results]').hidden = true;
    show('race');
    sound.startEngine();
    const mine = race.cars.get(me.id);
    if (mine) scene.follow(mine.car, 0, true);
    drawMinimapBase();
    canvas.focus({ preventScroll: true });
  }

  function receiveState(e, s) {
    const [x, z, h, vx, vz, steer, prog, lap, spin] = s.map(Number);
    if (![x, z, h].every(Number.isFinite)) return;
    e.net = { x, z, h, vx: vx || 0, vz: vz || 0, steer: steer || 0, prog: prog || 0, lap: lap || 0, spin: spin || 0, at: performance.now() };
  }

  function applySnap(m) {
    if (!race || !m.c) return;
    for (const [id, s] of Object.entries(m.c)) {
      const e = race.cars.get(id);
      if (!e || e.local) continue;
      if (Array.isArray(s)) receiveState(e, s);
    }
    if (m.f) for (const [id, t] of Object.entries(m.f)) { const e = race.cars.get(id); if (e && e.finishTime == null && typeof t === 'number') e.finishTime = t; }
  }

  function packState(c) { return [c.x, c.z, c.h, c.vx, c.vz, c.steer, c.prog, c.lap, c.wheelSpin].map(v => Math.round(v * 100) / 100); }

  // input
  const keys = new Set();
  const touch = { left: false, right: false, gas: false, brake: false };
  function toggleCamera() {
    const mode = scene.cycleCamera();
    const label = mode === 'close' ? 'Close' : mode === 'overhead' ? 'Overhead' : 'Chase';
    toast(`Camera: ${label}`, 1600);
  }
  function toggleMute() {
    sound.toggleMute();
    syncMuteBtn();
    toast(sound.muted ? 'Sound muted' : 'Sound on', 1500);
  }
  window.addEventListener('keydown', (e) => {
    sound.unlock();
    if (e.target.closest?.('input, select, textarea')) return;
    const k = e.key.toLowerCase();
    // Garage Build shortcuts
    if (!race && root.dataset.brView === 'garage' && root.dataset.brTab === 'build') {
      if ((e.metaKey || e.ctrlKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) $(root, '[data-br-redo]').click();
        else $(root, '[data-br-undo]').click();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && k === 'y') { e.preventDefault(); $(root, '[data-br-redo]').click(); return; }
      if (k === '1') setTool('add');
      else if (k === '2') setTool('paint');
      else if (k === '3') setTool('fill');
      else if (k === '4') setTool('remove');
      else if (k === 'm') { mirrorBox.checked = !mirrorBox.checked; mirror = mirrorBox.checked; toast(mirror ? 'Mirror on' : 'Mirror off', 1400); }
      return;
    }
    if (!race) return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd', 'shift'].includes(k)) e.preventDefault();
    keys.add(k);
    if (!e.repeat) {
      if (k === 'r') respawn();
      else if (k === 'c') toggleCamera();
      else if (k === 'm') toggleMute();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  $$(root, '[data-br-pad]').forEach(b => {
    const k = b.dataset.brPad;
    const on = (e) => { e.preventDefault(); sound.unlock(); touch[k] = true; b.classList.add('is-down'); try { b.setPointerCapture(e.pointerId); } catch {} };
    const off = () => { touch[k] = false; b.classList.remove('is-down'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  $(root, '[data-br-respawn]').addEventListener('click', respawn);
  $(root, '[data-br-cam]').addEventListener('click', toggleCamera);
  muteBtn.addEventListener('click', toggleMute);

  function readInput() {
    const gasOn = keys.has('arrowup') || keys.has('w') || touch.gas;
    const brakeHeld = keys.has('arrowdown') || keys.has('s') || keys.has(' ') || touch.brake;
    let steer = 0;
    if (keys.has('arrowleft') || keys.has('a') || touch.left) steer -= 1;
    if (keys.has('arrowright') || keys.has('d') || touch.right) steer += 1;

    // Holding Space (or touch Brake) WHILE pressing Gas & steering initiates a power-slide drift instead of braking
    const spaceDrift = (keys.has(' ') || touch.brake) && gasOn && Math.abs(steer) > 0.1;
    let drift = keys.has('shift') || spaceDrift;
    let throttle = 0;
    if (gasOn) throttle += 1;
    if (!spaceDrift && brakeHeld) throttle -= 1;

    const pad = navigator.getGamepads?.().find(Boolean);
    if (pad) {
      const ax = pad.axes[0] || 0;
      if (Math.abs(ax) > 0.15) steer = ax;
      const gas = Math.max(pad.buttons[7]?.value || 0, pad.buttons[0]?.pressed ? 1 : 0);
      const brk = Math.max(pad.buttons[6]?.value || 0, pad.buttons[1]?.pressed ? 1 : 0);
      if (gas || brk) throttle = gas - brk;
      if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed) drift = true;
      if (pad.buttons[3]?.pressed) respawn();
    }
    return { throttle: Math.max(-1, Math.min(1, throttle)), steer: Math.max(-1, Math.min(1, steer)), drift };
  }

  function respawn() {
    const e = race?.cars.get(me.id);
    if (!e || race.phase !== 'race' || e.finishTime != null) return;
    const p = pointAt(race.T, e.car.s);
    Object.assign(e.car, { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), vx: 0, vz: 0, steer: 0 });
    scene.follow(e.car, 0, true);
  }

  function now() { return performance.now(); }

  function tickRace(dt) {
    const R = race;
    const t = now();
    if (R.phase === 'countdown') {
      const left = Math.ceil((R.startAt - t) / 1000);
      countEl.textContent = left > 3 ? 'Get ready' : left > 0 ? String(left) : 'GO!';
      countEl.hidden = false;
      if (t >= R.startAt - 1000 && t < R.startAt && (keys.has('arrowup') || keys.has('w') || touch.gas)) {
        R.countdownGas = true;
      }
      if (left !== R.lastBeep && left <= 3) {
        R.lastBeep = left;
        scene.setStartLights(left >= 3 ? 1 : left === 2 ? 2 : left === 1 ? 3 : 4);
        sound.beep(left > 0 ? 440 : 880, left > 0 ? 0.12 : 0.3);
      }
      if (t >= R.startAt) {
        R.phase = 'race';
        scene.setStartLights(4);
        for (const e of R.cars.values()) e.lapStart = R.startAt;
        const mineStart = R.cars.get(me.id);
        if (R.countdownGas && mineStart) {
          mineStart.car.boost = 0.85;
          mineStart.car.boostPower = 0.85;
          sound.playBoost(1);
          showBanner('GREAT START!', 1400);
        }
        setTimeout(() => { if (race === R) countEl.hidden = true; }, 700);
      }
    }
    const racing = R.phase === 'race';
    const input = racing ? readInput() : { throttle: 0, steer: 0, drift: false };
    R.simAcc += Math.min(dt, 0.1);
    while (R.simAcc >= DT) {
      R.simAcc -= DT;
      const allCarStates = [...R.cars.values()].map(e => e.car);
      for (const e of R.cars.values()) {
        if (!e.simulated) continue;
        const done = e.finishTime != null;
        const inp = !racing ? { throttle: 0, steer: 0 }
          : e.bot ? (done ? { throttle: 0.2, steer: botInput(e.car, R.T, e.skill, e.lane).steer } : botInput(e.car, R.T, e.skill, e.lane, allCarStates))
          : done ? { throttle: 0, steer: 0 } : input;
        stepCar(e.car, inp, R.T, DT);

        if (e.local) {
          if (e.car.justBoosted) { sound.playBoost(1); showBanner('BOOST!', 900); }
          else if (e.car.justDrifted) sound.playBoost(e.car.justDrifted);
          if (e.car.bump > 0.25 && e.prevBump <= 0.1) sound.playBump(e.car.bump);
          e.prevBump = e.car.bump;
        }

        if (racing && !done && e.car.lap > e.prevLap) {
          const lapMs = Math.round(t - (e.lapStart || R.startAt));
          e.lapStart = t;
          const isBest = e.bestLap == null || lapMs < e.bestLap;
          if (isBest) e.bestLap = lapMs;
          e.prevLap = e.car.lap;
          if (e.car.lap < R.laps && e.local) {
            const isFinal = e.car.lap === R.laps - 1;
            sound.playLap(isFinal);
            showBanner(
              isFinal ? `FINAL LAP! · ${fmtTime(lapMs)}`
              : isBest && e.car.lap > 1 ? `NEW BEST LAP! · ${fmtTime(lapMs)}`
              : `LAP ${e.car.lap + 1} / ${R.laps} · ${fmtTime(lapMs)}`,
              1900
            );
          }
        }
        if (racing && !done && e.car.lap >= R.laps) finish(e);
      }
      applySlipstream(allCarStates, R.T, DT);
      // collisions: simulated cars push each other; remote cars push us but we can't move them
      const list = [...R.cars.values()];
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (!a.simulated && !b.simulated) continue;
        const A = a.simulated ? a.car : b.car, B = a.simulated ? b : a;
        if (collideCars(A, B.simulated ? B.car : remotePose(B), B.simulated)) {
          const mx = (A.x + (B.simulated ? B.car.x : B.net?.x || A.x)) / 2;
          const mz = (A.z + (B.simulated ? B.car.z : B.net?.z || A.z)) / 2;
          scene.emitBump(mx, mz);
          if (a.local || b.local) sound.playBump(0.75);
        }
      }
    }
    // remote cars: extrapolate from the last state, then ease toward it
    for (const e of R.cars.values()) {
      if (e.simulated || !e.net) continue;
      const p = remotePose(e);
      const c = e.car, k = 1 - Math.exp(-dt * 14);
      if (Math.hypot(p.x - c.x, p.z - c.z) > 12) Object.assign(c, { x: p.x, z: p.z, h: p.h });
      c.x += (p.x - c.x) * k; c.z += (p.z - c.z) * k;
      c.h += Math.atan2(Math.sin(p.h - c.h), Math.cos(p.h - c.h)) * k;
      c.vx = p.vx; c.vz = p.vz; c.steer = p.steer; c.prog = e.net.prog; c.lap = e.net.lap; c.wheelSpin = e.net.spin;
    }
    for (const e of R.cars.values()) {
      scene.poseCar(e.id, e.car);
      if (e.car.drifting) scene.emitDriftSparks(e.car);
      if (e.car.boost > 0) scene.emitBoostFlame(e.car);
      if (e.car.offroad && Math.hypot(e.car.vx, e.car.vz) > 10 && Math.random() < 0.45) scene.emitDust(e.car);
    }
    // network
    R.sendAcc += dt;
    if (R.sendAcc >= 1 / SEND_HZ) {
      R.sendAcc = 0;
      const mine = R.cars.get(me.id);
      if (role === 'guest' && mine && session) session.send({ t: 'st', s: packState(mine.car) }, true);
      if (role === 'host' && session) {
        const c = {}, f = {};
        for (const e of R.cars.values()) { if (e.simulated || e.net) c[e.id] = packState(e.car); if (e.finishTime != null) f[e.id] = e.finishTime; }
        session.broadcast({ t: 'snap', c, f }, true);
      }
    }
    // results timeout (host/solo): everyone gets 25 s after the first finisher
    if (role !== 'guest' && R.firstFinish && R.phase === 'race' && t - R.firstFinish > 25000) closeRace();
    // camera + HUD + engine audio
    const mine = R.cars.get(me.id) || R.cars.values().next().value;
    if (mine) {
      if (R.phase === 'done' && !mine.local) scene.orbit(t / 1000); else scene.follow(mine.car, dt);
      sound.updateEngine({
        speed: Math.hypot(mine.car.vx || 0, mine.car.vz || 0),
        throttle: R.phase === 'countdown' && R.countdownGas ? 1 : input.throttle,
        boost: mine.car.boost || 0,
        drifting: !!mine.car.drifting,
        slip: mine.car.slip || 0,
        offroad: !!mine.car.offroad,
      });
    }
    updateHud(mine, t);
  }

  function remotePose(e) {
    if (!e.net) return e.car;
    const age = Math.min(0.25, (now() - e.net.at) / 1000);
    return { x: e.net.x + e.net.vx * age, z: e.net.z + e.net.vz * age, h: e.net.h, vx: e.net.vx, vz: e.net.vz, steer: e.net.steer };
  }

  function finish(e) {
    e.finishTime = Math.round(now() - race.startAt);
    if (!race.firstFinish) race.firstFinish = now();
    if (e.local) {
      scene.emitConfetti(e.car.x, e.car.z);
      const place = order().indexOf(e) + 1;
      sound.playFinish(place === 1);
      const tid = race.def.id;
      const rec = records[tid] || (records[tid] = {});
      let pbNote = '';
      if (rec.bestRaceMs == null || e.finishTime < rec.bestRaceMs) { rec.bestRaceMs = e.finishTime; pbNote = ' · New Track Best!'; }
      if (e.bestLap != null && (rec.bestLapMs == null || e.bestLap < rec.bestLapMs)) rec.bestLapMs = e.bestLap;
      persist();
      renderPB();
      toast(`Finished ${ordinal(place)}! ${fmtTime(e.finishTime)}${pbNote}`);
      if (role === 'guest') { session?.send({ t: 'fin', time: e.finishTime }); setTimeout(() => session?.send({ t: 'fin', time: e.finishTime }), 600); }
    }
    checkRaceOver();
  }

  function checkRaceOver() {
    if (!race || role === 'guest') return;
    const humans = [...race.cars.values()].filter(e => !e.bot);
    if (humans.every(e => e.finishTime != null)) setTimeout(closeRace, 2500);
  }

  function order() {
    return [...race.cars.values()].sort((a, b) => {
      if (a.finishTime != null || b.finishTime != null) {
        if (a.finishTime == null) return 1;
        if (b.finishTime == null) return -1;
        return a.finishTime - b.finishTime;
      }
      return (b.car.prog || 0) - (a.car.prog || 0);
    });
  }

  function closeRace() {
    if (!race || race.phase === 'done') return;
    const list = order().map(e => ({ id: e.id, name: e.name, time: e.finishTime, bestLap: e.bestLap }));
    if (role === 'host') session?.broadcast({ t: 'res', order: list });
    showResults(list);
  }

  function showResults(list) {
    if (!race) return;
    race.phase = 'done';
    const rows = (Array.isArray(list) ? list : []).slice(0, MAX_PLAYERS).map((r, i) => `<tr${r.id === me.id ? ' class="is-me"' : ''}><td>${ordinal(i + 1)}</td><td>${esc(cleanName(r.name))}</td><td>${typeof r.time === 'number' ? fmtTime(r.time) : 'DNF'}</td><td>${typeof r.bestLap === 'number' ? fmtTime(r.bestLap) : '—'}</td></tr>`).join('');
    const box = $(root, '[data-br-results]');
    $(box, 'tbody').innerHTML = rows;
    $(box, '[data-br-again]').hidden = role === 'guest';
    $(box, '[data-br-next-track]').hidden = role !== 'solo';
    $(box, '[data-br-results-note]').textContent = role === 'guest' ? 'Waiting for the host to start the next race…' : '';
    box.hidden = false;
    if (role === 'host') { lobby.phase = 'lobby'; pushLobby(); }
  }

  $(root, '[data-br-again]').addEventListener('click', () => {
    if (role === 'solo') { startRace(makeGo()); return; }
    endRaceView(); showLobby(); pushLobby();
  });
  $(root, '[data-br-next-track]').addEventListener('click', () => {
    if (role !== 'solo') return;
    const idx = TRACKS.findIndex(t => t.id === lobby.track);
    const next = TRACKS[(idx + 1) % TRACKS.length];
    lobby.track = next.id;
    soloTrackSel.value = next.id;
    renderPB();
    startRace(makeGo());
  });
  $(root, '[data-br-quit]').addEventListener('click', () => {
    const wasSolo = role === 'solo';
    if (role === 'host') { endRaceView(); showLobby(); pushLobby(); return; }
    if (role === 'guest') { endRaceView(); showLobby(); return; }
    endRaceView(); role = null; if (wasSolo) showGarage();
  });
  $(root, '[data-br-exit-race]').addEventListener('click', () => {
    if (role === 'host') { lobby.phase = 'lobby'; closeRace(); endRaceView(); showLobby(); pushLobby(); return; }
    if (role === 'guest') { leaveSession(); endRaceView(); show('play'); return; }
    endRaceView(); role = null; showGarage();
  });

  // Small screens race edge to edge. The popover top layer escapes the lesson layout (and
  // the site header) without a fullscreen request, which a guest's browser would refuse
  // because the race starts from the host's tap, not theirs.
  const small = matchMedia('(max-width: 860px), (pointer: coarse)');
  function overlay(on) {
    if (on && small.matches && root.showPopover && !root.matches('.creation-app-expanded *, :fullscreen *')) {
      root.setAttribute('popover', 'manual');
      try { root.showPopover(); root.classList.add('br-overlay'); } catch { root.removeAttribute('popover'); }
    } else if (!on && root.classList.contains('br-overlay')) {
      try { root.hidePopover(); } catch {}
      root.removeAttribute('popover');
      root.classList.remove('br-overlay');
    }
    if (on && !root.classList.contains('br-overlay')) root.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function endRaceView() {
    race = null;
    sound.stopEngine();
    overlay(false);
    root.classList.remove('br-racing');
    hud.hidden = true;
    countEl.hidden = true;
    bannerEl.hidden = true;
    wrongWayEl.hidden = true;
    turboEl.hidden = true;
    $(root, '[data-br-results]').hidden = true;
    keys.clear();
  }

  // HUD
  function updateHud(mine, t) {
    if (!mine) return;
    const R = race;
    const pos = order().indexOf(mine) + 1;
    const lapNow = Math.min(R.laps, mine.car.lap + 1);
    $(root, '[data-br-hud-pos]').textContent = `${ordinal(pos)} / ${R.cars.size}`;
    $(root, '[data-br-hud-lap]').textContent = mine.finishTime != null ? 'Finished' : `Lap ${lapNow} / ${R.laps}`;
    const time = mine.finishTime ?? (R.phase === 'race' ? t - R.startAt : 0);
    $(root, '[data-br-hud-time]').textContent = fmtTime(Math.max(0, time));
    $(root, '[data-br-hud-speed]').textContent = Math.round(Math.hypot(mine.car.vx, mine.car.vz) * 3.6 * 1.4);

    // Drift / Boost bar
    const c = mine.car;
    if (c.boost > 0) {
      turboEl.hidden = false;
      turboEl.className = 'br-turbo is-boost';
      turboLabel.textContent = 'Boost!';
      turboFill.style.width = `${Math.min(100, Math.round((c.boost / 1.05) * 100))}%`;
    } else if (c.drifting) {
      turboEl.hidden = false;
      const tier = c.driftCharge >= 1.35 ? 'is-drift-2' : c.driftCharge >= 0.65 ? 'is-drift-1' : '';
      turboEl.className = `br-turbo${tier ? ' ' + tier : ''}`;
      turboLabel.textContent = c.driftCharge >= 1.35 ? 'Super!' : c.driftCharge >= 0.65 ? 'Turbo!' : 'Drift';
      turboFill.style.width = `${Math.min(100, Math.round((c.driftCharge / 1.4) * 100))}%`;
    } else {
      turboEl.hidden = true;
    }

    wrongWayEl.hidden = !c.wrongWay || R.phase !== 'race';
    drawMinimap(mine);
  }

  let mapBase = null, mapXf = null;
  function drawMinimapBase() {
    const T = race.T;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < T.N; i++) { x0 = Math.min(x0, T.xs[i]); x1 = Math.max(x1, T.xs[i]); z0 = Math.min(z0, T.zs[i]); z1 = Math.max(z1, T.zs[i]); }
    const size = 150, pad = 12, k = (size - pad * 2) / Math.max(x1 - x0, z1 - z0);
    // seen from above with the camera's default orientation: +x left, +z up
    mapXf = (x, z) => [size / 2 - (x - (x0 + x1) / 2) * k, size / 2 - (z - (z0 + z1) / 2) * k];
    mapBase = document.createElement('canvas');
    mapBase.width = mapBase.height = size;
    const g = mapBase.getContext('2d');
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 7;
    g.beginPath();
    for (let i = 0; i <= T.N; i += 2) { const [px, py] = mapXf(T.xs[i % T.N], T.zs[i % T.N]); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.stroke();
    g.strokeStyle = 'rgba(20,24,32,.9)'; g.lineWidth = 4; g.stroke();
    for (const pad of T.boosts || []) {
      const [bx, by] = mapXf(pad.x, pad.z);
      g.fillStyle = '#00e5ff';
      g.fillRect(bx - 2, by - 2, 4, 4);
    }
    const [sx, sy] = mapXf(T.xs[0], T.zs[0]);
    g.fillStyle = '#ffd400'; g.fillRect(sx - 3, sy - 3, 6, 6);
    minimap.width = minimap.height = size;
  }
  function drawMinimap(mine) {
    if (!mapBase) return;
    const g = minimap.getContext('2d');
    g.clearRect(0, 0, minimap.width, minimap.height);
    g.drawImage(mapBase, 0, 0);
    for (const e of race.cars.values()) {
      if (e === mine) continue;
      const [px, py] = mapXf(e.car.x, e.car.z);
      g.beginPath(); g.arc(px, py, 3.8, 0, Math.PI * 2);
      g.fillStyle = e.color; g.fill();
      g.lineWidth = 1.2; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke();
    }
    if (mine) {
      const [px, py] = mapXf(mine.car.x, mine.car.z);
      const [hx, hy] = mapXf(mine.car.x + Math.sin(mine.car.h), mine.car.z + Math.cos(mine.car.h));
      const ang = Math.atan2(hy - py, hx - px);
      g.save();
      g.translate(px, py);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(7.5, 0);
      g.lineTo(-5, -4.5);
      g.lineTo(-3, 0);
      g.lineTo(-5, 4.5);
      g.closePath();
      g.fillStyle = mine.color;
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#fff';
      g.stroke();
      g.restore();
    }
  }

  // ------------------------------------------------------------------ garage scene + loop
  function showGarageScene() {
    if (scene.mode === 'garage') return;
    scene.showGarage();
    scene.setGarageCar(me.cells, me.scanMesh);
    scene.setBuilding(root.dataset.brView === 'garage' && root.dataset.brTab === 'build');
  }
  function showGarage() { show('garage'); showGarageScene(); }

  let last = now();
  function loop() {
    const t = now();
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (race) tickRace(dt);
    scene.render(dt);
    schedule();
  }
  const schedule = () => (window.SimKit?.frame ? window.SimKit.frame(canvas, loop) : requestAnimationFrame(loop));

  // ------------------------------------------------------------------ boot
  setTab('presets');
  showGarage();
  setCells(me.cells, false, { keepScan: true });
  restoreScanMesh().then((mesh) => {
    if (mesh) {
      me.scanMesh = mesh;
      scanBadge.hidden = false;
      if (scene.mode === 'garage') scene.setGarageCar(me.cells, me.scanMesh);
    }
  });
  schedule();
  const joinCode = cleanCode((location.hash.match(/join=([A-Za-z]{4})/) || [])[1]);
  if (joinCode) { show('play'); join(joinCode); }
  window.addEventListener('pagehide', () => { sound.dispose(); session?.close?.(); net?.bus?.close(); });
  root.brickRally = { get race() { return race; }, get lobby() { return lobby; }, get role() { return role; }, me, scene, scanner, sound };
}

export { makeCode };
