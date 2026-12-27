import { classroomFiles, shareCopy } from './pcb-maker-share.mjs';
import { mountDC } from './pcb-maker-dc.mjs';
import { checkPath, routeChecker, suggestRoute } from './pcb-maker-router.mjs';
import { mountSheet } from './pcb-maker-schematic.mjs';
/**
 * PCB Maker Studio UI Controller
 * Interactive 2-layer SVG PCB CAD editor with organized tool clusters,
 * mini footprint SVG previews, accessible ARIA tabs & keyboard nudging,
 * live mode banner, DRC, ratsnest airwires, GND pour, IPC-2221 calculator,
 * startup cost estimator, RS-274X Gerber/Excellon/BOM/Centroid exports,
 * and lazy-loaded Three.js 3D board preview.
 */
import { bindSheetPinch } from './sheet-pinch.mjs';
import { openAssetStore } from '../workbench/asset-store.mjs';
import {
  BOARD_THICKNESS,
  PART_HEIGHTS,
  MAX_SHELL_PARTS,
  SHELL_UNITS,
  addShells,
  checkFit,
  importShell,
  openProjectFile,
  placeShell,
  projectFile,
  tallestPart,
} from './pcb-maker-shell.mjs';
import {
  FOOTPRINTS,
  FOOTPRINT_CATEGORIES,
  matchesFootprint,
  GRID_OPTIONS,
  PRESETS,
  PRESET_ORDER,
  SOLDER_MASK_COLORS,
  SURFACE_FINISHES,
  TRACE_WIDTH_OPTIONS,
  buildRoutedSegment,
  buildZipBytes,
  clonePreset,
  estimateBoardCost,
  exportBoardSVG,
  generateBOM,
  generateBOMCSV,
  generateCentroidCSV,
  generateManufacturingFiles,
  getAllPads,
  getPadWorldCoords,
  ipc2221MaxCurrent,
  ipc2221TraceCalc,
  parseProject,
  roundMm,
  runDRC,
  serializeProject,
  snapMm,
} from './pcb-maker-engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DRAFT_KEY = 'classroomos-pcb-maker-draft-v1';
const TAB_ORDER = ['board', 'inspect', 'drc', 'mfg', 'shell'];

function svgEl(tag, attrs = {}, text = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  }
  if (text !== null) n.textContent = text;
  return n;
}

function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') n.className = v;
    else if (k === 'textContent') n.textContent = v;
    else if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  }
  for (const ch of children) {
    if (typeof ch === 'string') n.appendChild(document.createTextNode(ch));
    else if (ch) n.appendChild(ch);
  }
  return n;
}

/** Build a crisp mini PCB footprint icon SVG for the component palette. */
function makeFootprintThumb(fp) {
  const span = Math.max(fp.bodyW, fp.bodyH, 4) * 1.38;
  const vb = `${-span / 2} ${-span / 2} ${span} ${span}`;
  const icon = svgEl('svg', { viewBox: vb, class: 'pcb-pal-thumb', 'aria-hidden': 'true' });

  if (fp.type !== 'mount_m3') {
    icon.appendChild(svgEl('rect', {
      x: -fp.bodyW / 2, y: -fp.bodyH / 2, width: fp.bodyW, height: fp.bodyH,
      rx: Math.min(0.8, span * 0.04),
      fill: 'rgba(15,23,32,0.55)', stroke: '#f1f5f9', 'stroke-width': span * 0.032,
    }));
  }
  for (const p of fp.pads) {
    if (p.shape === 'npth') {
      icon.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.drill / 2, fill: '#0b1016', stroke: '#d4af37', 'stroke-width': span * 0.06 }));
    } else if (p.shape === 'circle') {
      icon.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: Math.max(p.w / 2, span * 0.055), fill: '#e0bc4a' }));
    } else {
      const rw = Math.max(p.w, span * 0.07);
      const rh = Math.max(p.h, span * 0.07);
      icon.appendChild(svgEl('rect', { x: p.x - rw / 2, y: p.y - rh / 2, width: rw, height: rh, rx: span * 0.02, fill: '#e0bc4a' }));
    }
    if (p.drill > 0 && p.shape !== 'npth') {
      icon.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.drill / 2, fill: '#0b1016' }));
    }
  }
  return icon;
}

/**
 * The desktop app (software/pcb-maker-studio) runs this same file and sets window.PcbHost first. It keeps the project in a real
 * file, so there is no browser draft, and exports go through its Save window. On the website this is null.
 */
const host = window.PcbHost || null;

function downloadBlob(blob, filename) {
  if (host) { host.saveFile(blob, filename); return; }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadText(text, filename, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

function nextRef(components, type) {
  const prefix = FOOTPRINTS[type]?.refPrefix || 'X';
  const used = new Set(components.map((c) => String(c.ref || '').toUpperCase()));
  let i = 1;
  while (used.has(`${prefix}${i}`)) i++;
  return `${prefix}${i}`;
}

function nextId(items, prefix) {
  const used = new Set(items.map((x) => x.id));
  let i = items.length + 1;
  while (used.has(`${prefix}${i}`)) i++;
  return `${prefix}${i}`;
}

function mountPcbStudio() {
  const root = document.getElementById('pcb-studio');
  if (!root) return;

  const svg = document.getElementById('pcb-svg');
  const stage2d = document.getElementById('pcb-stage-2d');
  const stage3d = document.getElementById('pcb-stage-3d');
  const canvas3d = document.getElementById('pcb-3d-canvas');
  const statusEl = document.getElementById('pcb-status');
  const draftEl = document.getElementById('pcb-draft');
  const presetSelect = document.getElementById('pcb-preset');
  const paletteList = document.getElementById('pcb-palette-list');
  const mountFilter = document.getElementById('pcb-mount');
  const searchInput = document.getElementById('pcb-search');
  const catSelect = document.getElementById('pcb-cat');
  const scaleOut = document.getElementById('pcb-scale');
  const hudSize = document.getElementById('pcb-hud-size');
  const hudCoord = document.getElementById('pcb-hud-coord');
  const drcBadge = document.getElementById('pcb-drc-badge');
  const ratsBadge = document.getElementById('pcb-rats-badge');
  const modeBanner = document.getElementById('pcb-mode-banner');
  const modeText = document.getElementById('pcb-mode-text');
  const modeActions = document.getElementById('pcb-mode-actions');
  const fileInput = document.getElementById('pcb-file-input');

  const panels = {
    board: document.getElementById('pcb-panel-board'),
    inspect: document.getElementById('pcb-panel-inspect'),
    drc: document.getElementById('pcb-panel-drc'),
    mfg: document.getElementById('pcb-panel-mfg'),
    shell: document.getElementById('pcb-panel-shell'),
  };
  const shellInput = document.getElementById('pcb-shell-input');

  /** 3D models for the outer shell, by id. The project holds only the ids, so undo and the browser draft stay small. */
  const models = new Map();
  const modelStore = host ? null : openAssetStore('classroomos-pcb-maker');

  let project = (() => {
    if (host) return clonePreset('smart_plant');
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return parseProject(saved);
    } catch { /* fall back to default preset */ }
    return clonePreset('smart_plant');
  })();

  let undoStack = [];
  let redoStack = [];
  let tool = 'select'; // select | route | via | text | measure | place
  let pendingFootprint = null;
  let pendingRot = 0;
  let activeLayer = 'F.Cu'; // F.Cu | B.Cu
  let viewSide = 'F'; // F | B
  let traceWidth = 0.4;
  let bendMode = '45'; // 45 | 90 | free
  let flipBend = false;
  let gridMm = 1.0;
  let showRatsnest = true;
  let showSilk = true;
  let showPads = true;
  let showOtherLayer = true;
  let viewMode = '2d'; // 2d | 3d
  let selected = null; // { kind: 'comp'|'trace'|'via'|'text', id }
  let highlightNet = '';
  let suggestion = null;
  let routePoints = [];
  let routeNet = '';
  let cursorMm = { x: project.board.width / 2, y: project.board.height / 2 };
  let cursorInside = false;
  let measureStart = null;
  let measureEnd = null;
  let dragState = null;
  let panState = null;
  let view = { x: -6, y: -6, w: 84, h: 58 };
  let drcResult = runDRC(project);
  let viewer3d = null;
  let mfgPreviewKey = '';
  let calcAmps = 1.0;
  let calcRise = 10;

  const sheetStage = document.getElementById('pcb-sheet');
  const dc = mountDC(sheetStage, () => project, el);
  const sheet = mountSheet({
    afterRender: dc.render,
    stage: sheetStage, getBoard: () => project, beforeChange: pushUndo, refresh: refreshAll,
    el, svgEl, status: setStatus,
    select(part, net) {
      selected = { kind: 'comp', id: part.id };
      highlightNet = net;
      render2D();
      switchTab('inspect');
    },
  });

  function addSheetPart(fp) {
    if (!fp.pads.some(p => p.shape !== 'npth')) {
      setStatus('Place mounting holes in 2D.');
      return;
    }
    pushUndo();
    const index = project.components.length;
    const cols = Math.max(1, Math.floor(project.board.width / 10));
    const part = {
      id: nextId(project.components, 'c'), ref: nextRef(project.components, fp.type),
      type: fp.type, value: fp.defaultValue, rot: 0, side: 'F',
      x: 5 + (index % cols) * 10, y: 5 + (Math.floor(index / cols) * 10) % (project.board.height - 9),
      padNets: Object.fromEntries(fp.pads.map(p => [p.n, ''])),
    };
    project.components.push(part);
    selected = { kind: 'comp', id: part.id };
    refreshAll();
    sheet.reveal();
    switchTab('inspect');
    setStatus(part.ref + ' added with open pins. Adjust provisional placement in 2D before routing.');
  }

  const mapPanel = document.getElementById('pcb-map');
  const mapToggle = document.getElementById('pcb-map-toggle');
  const mapSearch = document.getElementById('pcb-map-search');
  const mapList = document.getElementById('pcb-map-list');
  const mapSummary = document.getElementById('pcb-map-summary');
  const selectedPart = () => selected?.kind === 'comp' ? selected.id : null;
  let mapSelection;
  let mapNet;

  // Keep the list intact during pointer moves and keyboard navigation.
  function syncMap() {
    if (mapPanel.hidden || (mapSelection === selectedPart() && mapNet === highlightNet)) return;
    const reveal = mapSelection !== selectedPart() && !mapPanel.contains(document.activeElement);
    mapSelection = selectedPart();
    mapNet = highlightNet;
    const net = drcResult.connectivity.nets.find(n => n.name === mapNet);
    mapSummary.textContent = net
      ? `${net.name} · ${net.padCount} pins · ${net.padCount < 2 ? 'Single pin' : net.routed ? 'Routed' : 'Needs routing'}`
      : 'Select a pin to trace its net. Edit in Inspect.';
    for (const button of mapList.querySelectorAll('button')) {
      const part = button.hasAttribute('data-part');
      const on = part ? button.dataset.part === mapSelection : Boolean(mapNet && button.dataset.net === mapNet);
      button.setAttribute('aria-pressed', String(on));
      if (reveal && part && on) mapList.scrollTop = button.offsetTop;
    }
  }

  function renderMap() {
    if (mapPanel.hidden) return;
    const query = mapSearch.value.trim().toLowerCase();
    const rows = document.createDocumentFragment();
    for (const c of project.components) {
      const pins = getPadWorldCoords(c).filter(p => p.shape !== 'npth');
      const title = [c.ref, c.value || FOOTPRINTS[c.type]?.label, c.side === 'B' ? 'Back' : 'Front'].join(' · ');
      const matches = [title, c.type, ...pins.map(p => `${p.padNum} ${p.name} ${p.net || 'unassigned'}`)];
      if (!matches.join(' ').toLowerCase().includes(query)) continue;
      const block = el('div', { className: 'pcb-map-part' });
      function addRow(label, pin) {
        const button = el('button', { type: 'button', ...(pin ? { 'data-net': pin.net } : { 'data-part': c.id }) }, label);
        button.addEventListener('click', () => {
          selected = { kind: 'comp', id: c.id };
          highlightNet = pin?.net || '';
          render2D();
          switchTab('inspect');
          if (viewMode === '3d') viewer3d?.markPart?.(c.id);
          setStatus(`${c.ref} · ${c.x}, ${c.y} mm${pin ? ' · Pin ' + pin.padNum + ' · ' + (pin.net || 'Unassigned') : ''}`);
        });
        block.append(button);
      }
      addRow([title]);
      for (const pin of pins) {
        addRow([el('span', { textContent: `${pin.padNum} ${pin.name}` }), el('strong', { textContent: pin.net || 'Unassigned' })], pin);
      }
      rows.append(block);
    }
    mapList.replaceChildren(rows.childElementCount ? rows : 'No matching parts');
    mapNet = null;
    syncMap();
  }

  mapSearch.addEventListener('input', renderMap);
  mapToggle.addEventListener('click', () => {
    mapPanel.hidden = !mapPanel.hidden;
    mapToggle.setAttribute('aria-expanded', String(!mapPanel.hidden));
    mapPanel.parentElement.classList.toggle('with-map', !mapPanel.hidden);
    renderMap();
    if (viewMode === '2d') fitView();
    else viewer3d?.resize();
  });

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(project));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
    syncUndoButtons();
  }

  function syncUndoButtons() {
    const u = document.getElementById('pcb-undo');
    const r = document.getElementById('pcb-redo');
    if (u) u.disabled = undoStack.length === 0;
    if (r) r.disabled = redoStack.length === 0;
  }

  function saveDraft() {
    if (host) { host.changed(projectFile(project, models)); return; }
    try {
      localStorage.setItem(DRAFT_KEY, serializeProject(project));
      if (draftEl) draftEl.textContent = 'Draft saved';
    } catch {
      if (draftEl) draftEl.textContent = 'Unsaved';
    }
  }

  function fitView() {
    if (viewMode === 'sheet') return sheet.fit();
    const pad = 6;
    const rect = svg.getBoundingClientRect();
    const aspect = rect.width > 10 && rect.height > 10 ? rect.width / rect.height : 1.55;
    const bw = project.board.width + pad * 2;
    const bh = project.board.height + pad * 2;
    if (bw / bh > aspect) {
      view.w = bw;
      view.h = bw / aspect;
    } else {
      view.h = bh;
      view.w = bh * aspect;
    }
    view.x = (project.board.width - view.w) / 2;
    view.y = (project.board.height - view.h) / 2;
    applyViewBox();
  }

  function applyViewBox() {
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
    const pct = Math.round(((project.board.width + 12) / Math.max(1, view.w)) * 100);
    if (scaleOut) scaleOut.textContent = `${pct}%`;
  }

  function clientToMm(clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    const x = viewSide === 'B' ? project.board.width - p.x : p.x;
    return { x, y: p.y };
  }

  /** Keep contextual banner visible when placing, routing, or measuring. */
  function previewWire(index, open = drcResult.connectivity.ratsnest) {
    if (!open.length) return setStatus('No open connections. Choose the routing challenge to practice.');
    const wire = open[index];
    const power = drcResult.connectivity.nets.find(n => n.name === wire.net)?.isPower;
    const width = power ? Math.max(traceWidth, project.rules.minPowerWidth) : traceWidth;
    const route = suggestRoute(project, wire, activeLayer, width);
    suggestion = { index, wire, route, open };
    updateModeBanner();
    render2D();
    setStatus(route.error || 'Preview only. Accept to add copper, or press Escape to cancel.');
  }

  function refreshPreview() {
    if (suggestion) previewWire(suggestion.index, suggestion.open);
    else updateModeBanner();
  }

  document.getElementById('pcb-suggest').addEventListener('click', () => {
    if (routePoints.length) return setStatus('Finish or cancel the current trace first.');
    if (viewMode !== '2d') setViewMode('2d');
    setTool('select');
    const open = drcResult.connectivity.ratsnest;
    previewWire(Math.max(0, open.findIndex(w => w.net === highlightNet)));
  });

  function updateModeBanner() {
    if (!modeBanner || !modeText || !modeActions) return;
    modeActions.innerHTML = '';
    if (viewMode !== '2d') { modeBanner.hidden = true; return; }

    if (suggestion) {
      const { wire, route, index, open } = suggestion;
      const count = open.length;
      modeText.textContent = `${index + 1}/${count} · ${wire.net} · ${wire.ref1} → ${wire.ref2} · ${route.error || activeLayer + ' · ' + route.width + ' mm' + (route.width > traceWidth ? ' (power)' : '')}`;
      function action(label, click, cls = '') {
        const button = el('button', { type: 'button', textContent: label, className: cls });
        button.onclick = click;
        modeActions.append(button);
      }
      if (!route.error) action('Accept', () => {
        if (route !== suggestion?.route) return;
        const issue = checkPath(routeChecker(project, route), route.points);
        if (issue) return setStatus(issue);
        pushUndo();
        project.traces.push({ ...route, id: nextId(project.traces, 't') });
        highlightNet = route.net;
        refreshAll();
        setStatus('Added ' + route.net + ' on ' + route.layer + '. Review DRC or undo.');
      }, 'is-finish');
      if (count > 1) action('Next', () => previewWire((index + 1) % count, open));
      action('Cancel', () => setTool('select'));
      modeBanner.hidden = false;
    } else if (tool === 'place' && pendingFootprint && FOOTPRINTS[pendingFootprint]) {
      modeText.textContent = `Placing ${FOOTPRINTS[pendingFootprint].label} (${pendingRot}°) — click board · R rotate`;
      const rotB = el('button', { type: 'button', textContent: 'Rotate' });
      rotB.addEventListener('click', () => { pendingRot = (pendingRot + 90) % 360; updateModeBanner(); render2D(); });
      const cancelB = el('button', { type: 'button', textContent: 'Cancel' });
      cancelB.addEventListener('click', () => setTool('select'));
      modeActions.append(rotB, cancelB);
      modeBanner.hidden = false;
    } else if (tool === 'route' && routePoints.length > 0) {
      modeText.textContent = `Routing ${routeNet || 'trace'} on ${activeLayer} (${traceWidth} mm) · Tab bend`;
      const finB = el('button', { type: 'button', className: 'is-finish', textContent: 'Finish' });
      finB.addEventListener('click', () => commitTrace(null));
      const cancelB = el('button', { type: 'button', textContent: 'Cancel' });
      cancelB.addEventListener('click', () => { routePoints = []; routeNet = ''; updateModeBanner(); render2D(); });
      modeActions.append(finB, cancelB);
      modeBanner.hidden = false;
    } else if (tool === 'via') {
      modeText.textContent = 'Via tool — click board to drop a top↔bottom plated hole';
      const cancelB = el('button', { type: 'button', textContent: 'Done' });
      cancelB.addEventListener('click', () => setTool('select'));
      modeActions.append(cancelB);
      modeBanner.hidden = false;
    } else if (tool === 'measure') {
      modeText.textContent = measureStart && !measureEnd
        ? 'Ruler — click second point to measure distance'
        : 'Ruler — click start point on board';
      const cancelB = el('button', { type: 'button', textContent: 'Done' });
      cancelB.addEventListener('click', () => setTool('select'));
      modeActions.append(cancelB);
      modeBanner.hidden = false;
    } else {
      modeBanner.hidden = true;
    }
  }

  function setTool(next, fpType = null) {
    suggestion = null;
    tool = next;
    pendingFootprint = fpType;
    if (next !== 'place') pendingRot = 0;
    routePoints = [];
    routeNet = '';
    if (next !== 'measure') { measureStart = null; measureEnd = null; }
    root.querySelectorAll('[data-pcb-tool]').forEach((btn) => {
      const on = btn.dataset.pcbTool === next && !fpType;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    paletteList?.querySelectorAll('[data-fp]').forEach((btn) => {
      const on = next === 'place' && btn.dataset.fp === fpType;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if (next === 'select') setStatus('Select: drag parts to move, click pads to highlight nets, arrow keys nudge, R rotates.');
    else if (next === 'route') setStatus(`Route (${activeLayer}, ${traceWidth} mm): click a pad to start, Tab flips bend, Esc finishes.`);
    else if (next === 'via') setStatus('Via: click the board to place a plated through-hole connecting F.Cu and B.Cu.');
    else if (next === 'text') setStatus('Silkscreen Text: click the board to place a label or startup logo.');
    else if (next === 'measure') setStatus('Ruler: click start and end points to measure exact mm distance.');
    else if (next === 'place' && fpType) setStatus(`Place ${FOOTPRINTS[fpType].label}: click on the board (R rotates 90°, Esc cancels).`);
    updateModeBanner();
    render2D();
  }

  function switchTab(name, focusTab = false) {
    root.querySelectorAll('[data-pcb-tab]').forEach((btn) => {
      const on = btn.dataset.pcbTab === name;
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && focusTab) btn.focus();
    });
    for (const [k, panel] of Object.entries(panels)) {
      if (panel) panel.hidden = k !== name;
    }
    renderInspector();
  }

  function refreshAll() {
    suggestion = null;
    drcResult = runDRC(project);
    if (catSelect.value === 'On board') renderPalette();
    sheet.render();
    renderMap();
    saveDraft();
    updateHUD();
    updateModeBanner();
    render2D();
    renderInspector();
    if (viewer3d && viewMode === '3d') {
      viewer3d.update(project);
      updateAssembly();
      viewer3d.markPart?.(selectedPart());
    }
  }

  function updateHUD() {
    document.getElementById('pcb-pour-btn')?.setAttribute('aria-pressed', String(Boolean(project.board.groundPour)));
    if (hudSize) hudSize.textContent = `${project.board.width}×${project.board.height} mm`;
    if (ratsBadge) {
      const u = drcResult.connectivity.unroutedCount;
      ratsBadge.textContent = u === 0 ? '✓ Routed' : `⚡ ${u} unrouted`;
      ratsBadge.classList.toggle('is-warn', u > 0);
      ratsBadge.classList.toggle('is-ok', u === 0);
      ratsBadge.setAttribute('aria-label', u === 0 ? 'All nets routed' : `${u} unrouted airwires. Activate to open DRC panel.`);
    }
    if (drcBadge) {
      const e = drcResult.errors;
      const w = drcResult.warnings;
      drcBadge.textContent = e > 0 ? `✕ ${e} err` : (w > 0 ? `⚠ ${w} warn` : '✓ Layout DRC');
      drcBadge.classList.toggle('is-err', e > 0);
      drcBadge.classList.toggle('is-warn', e === 0 && w > 0);
      drcBadge.classList.toggle('is-ok', e === 0 && w === 0);
      drcBadge.setAttribute('aria-label', e > 0 ? `DRC failed with ${e} errors. Activate to inspect.` : 'Layout checks passed. Open Export for manufacturing preflight.');
    }
  }

  /** Render the layered SVG PCB drafting canvas. */
  function render2D() {
    syncMap();
    if (!svg) return;
    svg.innerHTML = '';
    const b = project.board;
    const mask = SOLDER_MASK_COLORS.find((m) => m.id === b.solderMask) || SOLDER_MASK_COLORS[0];
    const finish = SURFACE_FINISHES.find((f) => f.id === b.finish) || SURFACE_FINISHES[0];

    const defs = svgEl('defs');
    const pat = svgEl('pattern', { id: 'pcb-grid-pat', width: gridMm, height: gridMm, patternUnits: 'userSpaceOnUse' });
    pat.appendChild(svgEl('circle', { cx: 0, cy: 0, r: Math.max(0.05, gridMm * 0.055), fill: b.solderMask === 'white' ? 'rgba(20,30,40,0.22)' : 'rgba(255,255,255,0.22)' }));
    defs.appendChild(pat);

    const clip = svgEl('clipPath', { id: 'pcb-board-clip' });
    clip.appendChild(svgEl('rect', { x: 0, y: 0, width: b.width, height: b.height, rx: b.cornerRadius || 2 }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    const world = svgEl('g', viewSide === 'B' ? { transform: `translate(${b.width},0) scale(-1,1)` } : {});
    svg.appendChild(world);

    // Shadow + FR-4 board outline
    world.appendChild(svgEl('rect', { x: 0.7, y: 0.9, width: b.width, height: b.height, rx: b.cornerRadius || 2, fill: 'rgba(0,0,0,0.28)' }));
    world.appendChild(svgEl('rect', { x: 0, y: 0, width: b.width, height: b.height, rx: b.cornerRadius || 2, fill: mask.hex, stroke: '#d4af37', 'stroke-width': 0.26 }));
    world.appendChild(svgEl('rect', { x: 0, y: 0, width: b.width, height: b.height, rx: b.cornerRadius || 2, fill: 'url(#pcb-grid-pat)', 'pointer-events': 'none' }));

    // Bottom GND copper pour zone
    if (b.groundPour) {
      const pourG = svgEl('g', { 'clip-path': 'url(#pcb-board-clip)', 'pointer-events': 'none' });
      pourG.appendChild(svgEl('rect', {
        x: 0.8, y: 0.8, width: b.width - 1.6, height: b.height - 1.6,
        rx: Math.max(0.5, (b.cornerRadius || 2) - 0.5),
        fill: activeLayer === 'B.Cu' ? 'rgba(56,142,220,0.26)' : 'rgba(56,142,220,0.10)',
        stroke: '#3c91e6', 'stroke-width': 0.2, 'stroke-dasharray': '1.2 0.7',
      }));
      world.appendChild(pourG);
    }

    // Ruler ticks
    const rulerG = svgEl('g', { 'pointer-events': 'none', opacity: 0.7 });
    for (let x = 0; x <= b.width; x += 10) {
      rulerG.appendChild(svgEl('line', { x1: x, y1: -0.6, x2: x, y2: -1.8, stroke: 'var(--pcb-ruler, #9eb3c7)', 'stroke-width': 0.16 }));
      rulerG.appendChild(svgEl('text', { x, y: -2.2, 'font-size': 1.8, 'text-anchor': 'middle', 'font-family': 'monospace', fill: 'var(--pcb-ruler, #9eb3c7)' }, `${x}`));
    }
    for (let y = 0; y <= b.height; y += 10) {
      rulerG.appendChild(svgEl('line', { x1: -0.6, y1: y, x2: -1.8, y2: y, stroke: 'var(--pcb-ruler, #9eb3c7)', 'stroke-width': 0.16 }));
      rulerG.appendChild(svgEl('text', { x: -2.3, y: y + 0.6, 'font-size': 1.8, 'text-anchor': 'end', 'font-family': 'monospace', fill: 'var(--pcb-ruler, #9eb3c7)' }, `${y}`));
    }
    world.appendChild(rulerG);

    // Copper trace layers
    const drawLayerTraces = (layer) => {
      const isBack = layer === 'B.Cu';
      const isActive = layer === activeLayer;
      if (!isActive && !showOtherLayer) return;
      const g = svgEl('g', { class: 'pcb-layer-traces', opacity: isActive ? 1 : 0.44 });
      for (const tr of project.traces || []) {
        if (tr.layer !== layer || !tr.points || tr.points.length < 2) continue;
        const pts = tr.points.map((p) => `${p.x},${p.y}`).join(' ');
        const isSel = selected?.kind === 'trace' && selected.id === tr.id;
        const isNet = highlightNet && tr.net === highlightNet;
        const baseColor = isBack ? '#3b9eff' : (b.solderMask === 'white' ? '#c93c37' : '#e05a47');
        const col = isSel || isNet ? '#ffd166' : baseColor;
        g.appendChild(svgEl('polyline', {
          points: pts, fill: 'none', stroke: 'transparent',
          'stroke-width': Math.max(1.2, (tr.width || 0.3) + 0.8),
          'stroke-linecap': 'round', 'stroke-linejoin': 'round',
          'data-trace-id': tr.id, class: 'pcb-hit-trace',
        }));
        g.appendChild(svgEl('polyline', {
          points: pts, fill: 'none', stroke: col,
          'stroke-width': Number(tr.width) || 0.3,
          'stroke-linecap': 'round', 'stroke-linejoin': 'round',
          'pointer-events': 'none',
        }));
      }
      world.appendChild(g);
    };
    drawLayerTraces(activeLayer === 'F.Cu' ? 'B.Cu' : 'F.Cu');
    drawLayerTraces(activeLayer);

    // Silkscreen outlines & text
    const silkColor = b.solderMask === 'white' ? '#1c242c' : '#f4f7f9';
    if (showSilk) {
      const silkG = svgEl('g', { class: 'pcb-silk' });
      for (const c of project.components || []) {
        const fp = FOOTPRINTS[c.type];
        if (!fp) continue;
        const isSel = selected?.kind === 'comp' && selected.id === c.id;
        const cg = svgEl('g', {
          transform: `translate(${c.x},${c.y}) rotate(${c.rot || 0})`,
          'data-comp-id': c.id,
          class: `pcb-comp${isSel ? ' is-selected' : ''}`,
        });
        if (c.type !== 'mount_m3') {
          cg.appendChild(svgEl('rect', {
            x: -fp.bodyW / 2, y: -fp.bodyH / 2, width: fp.bodyW, height: fp.bodyH, rx: 0.45,
            fill: isSel ? 'rgba(255,209,102,0.22)' : 'rgba(15,22,28,0.28)',
            stroke: isSel ? '#ffd166' : silkColor,
            'stroke-width': isSel ? 0.34 : 0.18,
          }));
          if (fp.antennaKeepoutH) {
            cg.appendChild(svgEl('rect', {
              x: -fp.bodyW / 2 + 0.5, y: -fp.bodyH / 2 + 0.5,
              width: fp.bodyW - 1, height: fp.antennaKeepoutH,
              fill: 'rgba(255,193,7,0.14)', stroke: '#f5b700',
              'stroke-width': 0.14, 'stroke-dasharray': '0.6 0.4', 'pointer-events': 'none',
            }));
            cg.appendChild(svgEl('text', {
              x: 0, y: -fp.bodyH / 2 + 3.8, 'text-anchor': 'middle',
              'font-size': 1.25, 'font-family': 'monospace', fill: '#ffd166', 'pointer-events': 'none',
            }, 'ANTENNA'));
          }
          const textT = viewSide === 'B' ? 'scale(-1,1)' : null;
          cg.appendChild(svgEl('text', {
            x: 0, y: -fp.bodyH / 2 - 0.65, 'text-anchor': 'middle',
            'font-size': 1.5, 'font-weight': 700, 'font-family': 'monospace',
            fill: isSel ? '#ffd166' : silkColor, 'pointer-events': 'none', transform: textT,
          }, c.ref));
          if (c.value && fp.bodyW >= 6) {
            cg.appendChild(svgEl('text', {
              x: 0, y: 0.6, 'text-anchor': 'middle',
              'font-size': 1.12, 'font-family': 'monospace',
              fill: silkColor, opacity: 0.88, 'pointer-events': 'none', transform: textT,
            }, c.value));
          }
        }
        silkG.appendChild(cg);
      }
      for (const t of project.silkTexts || []) {
        const isSel = selected?.kind === 'text' && selected.id === t.id;
        silkG.appendChild(svgEl('text', {
          x: t.x, y: t.y, 'font-size': t.size || 2.2, 'font-weight': 700,
          'font-family': 'monospace', fill: isSel ? '#ffd166' : silkColor,
          transform: t.rot ? `rotate(${t.rot} ${t.x} ${t.y})` : null,
          'data-text-id': t.id, class: 'pcb-silk-text',
        }, t.text));
      }
      world.appendChild(silkG);
    }

    // Pads & mounting holes
    if (showPads) {
      const padsG = svgEl('g', { class: 'pcb-pads' });
      for (const p of getAllPads(project)) {
        const isNet = highlightNet && p.net && p.net === highlightNet;
        const padFill = isNet ? '#ffd166' : finish.padHex;
        const pg = svgEl('g', {
          'data-comp-id': p.compId, 'data-pad-num': p.padNum, 'data-pad-net': p.net || '',
          'data-hole': String(p.shape === 'npth'), 'data-layer': p.smd ? (p.side === 'B' ? 'B.Cu' : 'F.Cu') : '',
          'data-pad-x': p.x, 'data-pad-y': p.y, class: 'pcb-pad',
        });
        pg.appendChild(svgEl('title', {}, `${p.ref}.${p.padNum} (${p.name}) · Net: ${p.net || 'unassigned'}`));
        if (p.shape === 'npth') {
          pg.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.w / 2, fill: 'none', stroke: '#9aa4af', 'stroke-width': 0.2, 'stroke-dasharray': '0.6 0.4' }));
          pg.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.drill / 2, fill: '#12161b', stroke: finish.padHex, 'stroke-width': 0.25 }));
        } else if (p.shape === 'circle') {
          pg.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.w / 2, fill: padFill, stroke: isNet ? '#fff' : finish.rimHex, 'stroke-width': isNet ? 0.22 : 0.08 }));
        } else {
          pg.appendChild(svgEl('rect', {
            x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h,
            rx: p.shape === 'oval' ? Math.min(p.w, p.h) / 2 : 0.14,
            fill: padFill, stroke: isNet ? '#fff' : finish.rimHex, 'stroke-width': isNet ? 0.22 : 0.08,
            transform: p.rot ? `rotate(${p.rot} ${p.x} ${p.y})` : null,
          }));
        }
        if (p.drill > 0 && p.shape !== 'npth') {
          pg.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.drill / 2, fill: '#12161b', 'pointer-events': 'none' }));
        }
        if ((isNet || view.w < 46) && p.net) {
          pg.appendChild(svgEl('text', {
            x: p.x, y: p.y + 0.32, 'text-anchor': 'middle',
            'font-size': 0.55, 'font-weight': 700, 'font-family': 'monospace',
            fill: '#11161c', 'pointer-events': 'none',
          }, p.net.slice(0, 4)));
        }
        padsG.appendChild(pg);
      }
      world.appendChild(padsG);
    }

    // Vias
    const viasG = svgEl('g', { class: 'pcb-vias' });
    for (const v of project.vias || []) {
      const isSel = selected?.kind === 'via' && selected.id === v.id;
      const isNet = highlightNet && v.net === highlightNet;
      viasG.appendChild(svgEl('circle', { cx: v.x, cy: v.y, r: (v.outer || 0.6) / 2 + 0.25, fill: 'transparent', 'data-via-id': v.id, class: 'pcb-hit-via' }));
      viasG.appendChild(svgEl('circle', { cx: v.x, cy: v.y, r: (v.outer || 0.6) / 2, fill: isSel || isNet ? '#ffd166' : finish.padHex, stroke: '#11161c', 'stroke-width': 0.08, 'pointer-events': 'none' }));
      viasG.appendChild(svgEl('circle', { cx: v.x, cy: v.y, r: (v.drill || 0.3) / 2, fill: '#12161b', 'pointer-events': 'none' }));
    }
    world.appendChild(viasG);

    // Ratsnest airwires
    if (showRatsnest && drcResult.connectivity.ratsnest.length) {
      const rg = svgEl('g', { 'pointer-events': 'none' });
      for (const r of drcResult.connectivity.ratsnest) {
        rg.appendChild(svgEl('line', {
          x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2,
          stroke: '#ffe066', 'stroke-width': 0.16, 'stroke-dasharray': '0.8 0.55', opacity: 0.92,
        }));
      }
      world.appendChild(rg);
    }

    // DRC issue markers
    const drcG = svgEl('g', { 'pointer-events': 'none' });
    for (const iss of drcResult.issues) {
      if (iss.severity === 'info' || iss.code === 'UNROUTED') continue;
      const col = iss.severity === 'error' ? '#ff4d4f' : '#faad14';
      drcG.appendChild(svgEl('circle', { cx: iss.x, cy: iss.y, r: 1.4, fill: 'rgba(255,77,79,0.18)', stroke: col, 'stroke-width': 0.24 }));
    }
    world.appendChild(drcG);

    if (suggestion?.route.points) {
      const { points, width } = suggestion.route;
      world.appendChild(svgEl('polyline', {
        class: 'pcb-route-preview', points: points.map(p => p.x + ',' + p.y).join(' '),
        fill: 'none', stroke: '#65ffef', 'stroke-width': width, 'stroke-linecap': 'round',
        'stroke-linejoin': 'round', 'stroke-dasharray': '1.2 .55', 'pointer-events': 'none',
      }));
    }

    // Active routing preview
    if (tool === 'route' && routePoints.length > 0) {
      const last = routePoints[routePoints.length - 1];
      const previewSeg = buildRoutedSegment(last, cursorMm, bendMode, flipBend);
      const col = activeLayer === 'B.Cu' ? '#4fa8ff' : '#ff7b66';
      if (routePoints.length > 1) {
        world.appendChild(svgEl('polyline', { points: routePoints.map((p) => `${p.x},${p.y}`).join(' '), fill: 'none', stroke: col, 'stroke-width': traceWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' }));
      }
      world.appendChild(svgEl('polyline', { points: previewSeg.map((p) => `${p.x},${p.y}`).join(' '), fill: 'none', stroke: '#ffd166', 'stroke-width': traceWidth, 'stroke-dasharray': '0.8 0.5', 'stroke-linecap': 'round', 'pointer-events': 'none' }));
    }

    // Realistic full footprint placement ghost (only while cursor is near/inside the canvas)
    if (tool === 'place' && pendingFootprint && FOOTPRINTS[pendingFootprint] && cursorInside) {
      const fp = FOOTPRINTS[pendingFootprint];
      const ghost = svgEl('g', {
        transform: `translate(${cursorMm.x},${cursorMm.y}) rotate(${pendingRot})`,
        opacity: 0.78, 'pointer-events': 'none',
      });
      ghost.appendChild(svgEl('rect', {
        x: -fp.bodyW / 2, y: -fp.bodyH / 2, width: fp.bodyW, height: fp.bodyH,
        rx: 0.4, fill: 'rgba(255,209,102,0.18)', stroke: '#ffd166',
        'stroke-width': 0.28, 'stroke-dasharray': '0.7 0.4',
      }));
      for (const p of fp.pads) {
        if (p.shape === 'circle' || p.shape === 'npth') {
          ghost.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: p.w / 2, fill: '#ffd166', opacity: 0.7 }));
        } else {
          ghost.appendChild(svgEl('rect', { x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h, rx: 0.12, fill: '#ffd166', opacity: 0.7 }));
        }
      }
      world.appendChild(ghost);
    }

    // Measure ruler overlay
    if (tool === 'measure' && measureStart) {
      const end = measureEnd || cursorMm;
      const dx = end.x - measureStart.x;
      const dy = end.y - measureStart.y;
      const dist = Math.hypot(dx, dy);
      world.appendChild(svgEl('line', { x1: measureStart.x, y1: measureStart.y, x2: end.x, y2: end.y, stroke: '#5ce1e6', 'stroke-width': 0.22, 'stroke-dasharray': '0.7 0.4', 'pointer-events': 'none' }));
      world.appendChild(svgEl('circle', { cx: measureStart.x, cy: measureStart.y, r: 0.45, fill: '#5ce1e6', 'pointer-events': 'none' }));
      world.appendChild(svgEl('circle', { cx: end.x, cy: end.y, r: 0.45, fill: '#5ce1e6', 'pointer-events': 'none' }));
      world.appendChild(svgEl('text', {
        x: (measureStart.x + end.x) / 2, y: (measureStart.y + end.y) / 2 - 0.8,
        'text-anchor': 'middle', 'font-size': 1.8, 'font-weight': 700, 'font-family': 'monospace',
        fill: '#5ce1e6', 'pointer-events': 'none',
      }, `${dist.toFixed(2)} mm (Δx ${dx.toFixed(1)}, Δy ${dy.toFixed(1)})`));
    }
  }

  /** Build organized, fieldset-grouped Inspector panels. */
  function renderInspector() {
    renderBoardTab();
    renderInspectTab();
    renderDrcTab();
    renderMfgTab();
    renderShellTab();
  }

  function renderBoardTab() {
    const host = panels.board;
    if (!host || host.hidden) return;
    host.innerHTML = '';
    const b = project.board;
    const field = (label, input) => el('label', { className: 'pcb-field' }, [el('span', { textContent: label }), input]);

    const titleIn = el('input', { type: 'text', value: b.title || '', 'aria-label': 'Board name' });
    titleIn.addEventListener('change', () => { pushUndo(); b.title = titleIn.value; refreshAll(); });
    const revIn = el('input', { type: 'text', value: b.rev || '1.0', 'aria-label': 'Board revision' });
    revIn.addEventListener('change', () => { pushUndo(); b.rev = revIn.value; refreshAll(); });

    const wIn = el('input', { type: 'number', min: 20, max: 200, step: 1, value: b.width, 'aria-label': 'Board width in mm' });
    const hIn = el('input', { type: 'number', min: 20, max: 160, step: 1, value: b.height, 'aria-label': 'Board height in mm' });
    const rIn = el('input', { type: 'number', min: 0, max: 12, step: 0.5, value: b.cornerRadius ?? 2, 'aria-label': 'Corner radius in mm' });
    const applyDim = () => {
      pushUndo();
      b.width = Math.max(20, Math.min(200, Number(wIn.value) || 60));
      b.height = Math.max(20, Math.min(160, Number(hIn.value) || 40));
      b.cornerRadius = Math.max(0, Math.min(12, Number(rIn.value) || 0));
      refreshAll(); fitView();
    };
    wIn.addEventListener('change', applyDim);
    hIn.addEventListener('change', applyDim);
    rIn.addEventListener('change', applyDim);

    const swatches = el('div', { className: 'pcb-swatches', role: 'group', 'aria-label': 'Solder mask color' });
    for (const m of SOLDER_MASK_COLORS) {
      const active = b.solderMask === m.id;
      const btn = el('button', {
        type: 'button',
        className: `pcb-swatch${active ? ' is-active' : ''}`,
        'data-mask': m.id,
        title: `Solder mask: ${m.name}`,
        'aria-label': `Solder mask: ${m.name}`,
        'aria-pressed': String(active),
        textContent: active ? '✓' : '',
      });
      btn.style.background = m.hex;
      btn.addEventListener('click', () => { pushUndo(); b.solderMask = m.id; refreshAll(); setStatus(`Solder mask changed to ${m.name}.`); });
      swatches.appendChild(btn);
    }

    const finSel = el('select', { 'aria-label': 'Pad surface finish' });
    for (const f of SURFACE_FINISHES) finSel.appendChild(el('option', { value: f.id, textContent: f.name }));
    finSel.value = b.finish;
    finSel.addEventListener('change', () => { pushUndo(); b.finish = finSel.value; refreshAll(); });

    const ozSel = el('select', { 'aria-label': 'Copper thickness' }, [
      el('option', { value: '1', textContent: '1 oz · 35 µm' }),
      el('option', { value: '2', textContent: '2 oz · 70 µm' }),
    ]);
    ozSel.value = String(b.copperOz || 1);
    ozSel.addEventListener('change', () => { pushUndo(); b.copperOz = Number(ozSel.value); project.rules.copperOz = b.copperOz; refreshAll(); });

    const gridSel = el('select', { 'aria-label': 'Snap grid pitch' });
    for (const g of GRID_OPTIONS) gridSel.appendChild(el('option', { value: String(g), textContent: `${g} mm` }));
    gridSel.value = String(gridMm);
    gridSel.addEventListener('change', () => { gridMm = Number(gridSel.value); render2D(); setStatus(`Snap grid set to ${gridMm} mm.`); });

    const pourChk = el('input', { type: 'checkbox' });
    pourChk.checked = Boolean(b.groundPour);
    pourChk.addEventListener('change', () => { pushUndo(); b.groundPour = pourChk.checked; refreshAll(); });
    const ratsChk = el('input', { type: 'checkbox' });
    ratsChk.checked = showRatsnest;
    ratsChk.addEventListener('change', () => { showRatsnest = ratsChk.checked; render2D(); });
    const silkChk = el('input', { type: 'checkbox' });
    silkChk.checked = showSilk;
    silkChk.addEventListener('change', () => { showSilk = silkChk.checked; render2D(); });

    host.append(
      el('fieldset', { className: 'pcb-fieldset' }, [
        el('legend', { textContent: 'Board Outline' }),
        el('div', { className: 'pcb-form-grid' }, [field('Name', titleIn), field('Rev', revIn)]),
        el('div', { className: 'pcb-form-grid is-3' }, [field('W (mm)', wIn), field('H (mm)', hIn), field('Corner', rIn)]),
      ]),
      el('fieldset', { className: 'pcb-fieldset' }, [
        el('legend', { textContent: 'Finish & Stackup' }),
        el('div', { className: 'pcb-field' }, [el('span', { textContent: 'Solder mask color' }), swatches]),
        el('div', { className: 'pcb-form-grid' }, [field('Pad finish', finSel), field('Copper', ozSel)]),
      ]),
      el('fieldset', { className: 'pcb-fieldset' }, [
        el('legend', { textContent: 'Grid & Overlays' }),
        field('Snap grid', gridSel),
        el('label', { className: 'pcb-check' }, [pourChk, el('span', { textContent: 'Bottom GND copper pour' })]),
        el('label', { className: 'pcb-check' }, [ratsChk, el('span', { textContent: 'Ratsnest airwires' })]),
        el('label', { className: 'pcb-check' }, [silkChk, el('span', { textContent: 'Silkscreen labels' })]),
      ]),
    );
  }

  function renderInspectTab() {
    const host = panels.inspect;
    if (!host || host.hidden) return;
    host.innerHTML = '';

    if (!selected && viewMode === 'sheet') {
      host.append(el('h4',{textContent:'Circuit parts'}),el('p',{className:'pcb-muted',textContent:'Select a part to edit its value or pin assignments.'}));
      for (const c of project.components.filter(c=>c.type !== 'mount_m3')) {
        const button = el('button',{type:'button',className:'pcb-part-row',textContent:c.ref + ' · ' + (c.value || c.type)});
        button.onclick = () => {
          selected = {kind:'comp',id:c.id};
          const box = [...sheetStage.querySelectorAll('.pcb-symbol')].find(b=>b.dataset.id===c.id);
          box?.firstChild.focus();
          render2D();
          renderInspectTab();
        };
        host.append(button);
      }
      return;
    }
    if (!selected) {
      host.append(
        el('fieldset', { className: 'pcb-fieldset' }, [
          el('legend', { textContent: 'Nothing Selected' }),
          el('p', { className: 'pcb-empty', textContent: 'Click any component, copper trace, via, or silkscreen label on the canvas to edit its value, position, layer, or pin nets.' }),
          el('p', { className: 'pcb-muted', textContent: 'Tip: Select a part from the left palette to drop it onto your board, or switch to Challenge: Route the Blink Board to practice routing.' }),
        ]),
      );
      return;
    }

    const delBtn = el('button', { type: 'button', className: 'pcb-btn is-danger', textContent: 'Delete' });
    const dupBtn = el('button', { type: 'button', className: 'pcb-btn', textContent: 'Duplicate' });

    if (selected.kind === 'comp') {
      const c = project.components.find((x) => x.id === selected.id);
      if (!c) { selected = null; renderInspectTab(); return; }
      const fp = FOOTPRINTS[c.type];
      const refIn = el('input', { type: 'text', value: c.ref, 'aria-label': 'Reference designator' });
      const valIn = el('input', { type: 'text', value: c.value || '', 'aria-label': 'Component value' });
      const xIn = el('input', { type: 'number', step: gridMm, value: c.x, 'aria-label': 'X position in mm' });
      const yIn = el('input', { type: 'number', step: gridMm, value: c.y, 'aria-label': 'Y position in mm' });
      const rotBtn = el('button', { type: 'button', className: 'pcb-btn', textContent: `Rotate 90° (${c.rot || 0}°)` });
      const sideBtn = el('button', { type: 'button', className: 'pcb-btn', textContent: `Side: ${c.side === 'B' ? 'Bottom' : 'Top'}` });

      refIn.addEventListener('change', () => { pushUndo(); c.ref = refIn.value; refreshAll(); });
      valIn.addEventListener('change', () => { pushUndo(); c.value = valIn.value; refreshAll(); });
      xIn.addEventListener('change', () => { pushUndo(); c.x = roundMm(Number(xIn.value) || 0); refreshAll(); });
      yIn.addEventListener('change', () => { pushUndo(); c.y = roundMm(Number(yIn.value) || 0); refreshAll(); });
      rotBtn.addEventListener('click', () => { pushUndo(); c.rot = ((c.rot || 0) + 90) % 360; refreshAll(); setStatus(`Rotated ${c.ref} to ${c.rot}°.`); });
      sideBtn.addEventListener('click', () => { pushUndo(); c.side = c.side === 'B' ? 'F' : 'B'; refreshAll(); });
      delBtn.addEventListener('click', () => {
        pushUndo();
        project.components = project.components.filter((x) => x.id !== c.id);
        setStatus(`Deleted ${c.ref}.`);
        selected = null; refreshAll();
      });
      dupBtn.addEventListener('click', () => {
        pushUndo();
        const copy = JSON.parse(JSON.stringify(c));
        delete copy.sheet;
        copy.id = nextId(project.components, 'c');
        copy.ref = nextRef(project.components, c.type);
        copy.x = roundMm(Math.min(project.board.width - 4, c.x + 5));
        copy.y = roundMm(Math.min(project.board.height - 4, c.y + 5));
        project.components.push(copy);
        selected = { kind: 'comp', id: copy.id };
        refreshAll();
        setStatus(`Duplicated ${copy.ref}.`);
      });

      host.append(
        el('div', { className: 'pcb-insp-head' }, [
          el('strong', { textContent: `${c.ref} · ${fp.label}` }),
          el('small', { textContent: `${fp.mount} · $${fp.unitCost.toFixed(2)} est. unit cost` }),
        ]),
        el('p', { className: 'pcb-muted', textContent: fp.desc }),
        el('fieldset', { className: 'pcb-fieldset' }, [
          el('legend', { textContent: 'Properties & Position' }),
          el('div', { className: 'pcb-form-grid' }, [
            el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Ref' }), refIn]),
            el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Value' }), valIn]),
          ]),
          el('div', { className: 'pcb-form-grid' }, [
            el('label', { className: 'pcb-field' }, [el('span', { textContent: 'X (mm)' }), xIn]),
            el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Y (mm)' }), yIn]),
          ]),
          el('div', { className: 'pcb-btn-row' }, [rotBtn, sideBtn]),
          el('div', { className: 'pcb-btn-row' }, [dupBtn, delBtn]),
        ]),
      );

      if (fp.pads.some((p) => p.shape !== 'npth')) {
        const netWrap = el('fieldset', { className: 'pcb-fieldset' }, [el('legend', { textContent: 'Pin Net Assignments' })]);
        for (const p of fp.pads) {
          if (p.shape === 'npth') continue;
          const cur = c.padNets && Object.prototype.hasOwnProperty.call(c.padNets, p.n) ? c.padNets[p.n] : (p.defaultNet || '');
          const nin = el('input', { type: 'text', value: cur, placeholder: 'unconnected', 'aria-label': `Pin ${p.n} (${p.name}) net` });
          nin.addEventListener('change', () => {
            pushUndo();
            c.padNets = c.padNets || {};
            c.padNets[p.n] = nin.value.trim();
            refreshAll();
          });
          netWrap.appendChild(el('div', { className: 'pcb-pin-row' }, [el('span', { textContent: `${p.n} (${p.name})` }), nin]));
        }
        host.append(netWrap);
      }
    } else if (selected.kind === 'trace') {
      const tr = project.traces.find((x) => x.id === selected.id);
      if (!tr) { selected = null; renderInspectTab(); return; }
      const netIn = el('input', { type: 'text', value: tr.net || '', 'aria-label': 'Trace net name' });
      const wSel = el('select', { 'aria-label': 'Trace width' });
      for (const w of TRACE_WIDTH_OPTIONS) wSel.appendChild(el('option', { value: String(w), textContent: `${w} mm` }));
      wSel.value = String(tr.width);
      const layerSel = el('select', { 'aria-label': 'Copper layer' }, [el('option', { value: 'F.Cu', textContent: 'Top (F.Cu)' }), el('option', { value: 'B.Cu', textContent: 'Bottom (B.Cu)' })]);
      layerSel.value = tr.layer;

      netIn.addEventListener('change', () => { pushUndo(); tr.net = netIn.value.trim(); refreshAll(); });
      wSel.addEventListener('change', () => { pushUndo(); tr.width = Number(wSel.value); refreshAll(); });
      layerSel.addEventListener('change', () => { pushUndo(); tr.layer = layerSel.value; refreshAll(); });
      delBtn.addEventListener('click', () => {
        pushUndo();
        project.traces = project.traces.filter((x) => x.id !== tr.id);
        selected = null; refreshAll(); setStatus('Deleted trace.');
      });

      const maxI = ipc2221MaxCurrent({ widthMm: tr.width, copperOz: project.board.copperOz || 1 });
      host.append(
        el('fieldset', { className: 'pcb-fieldset' }, [
          el('legend', { textContent: `Copper Trace · ${tr.id}` }),
          el('p', { className: 'pcb-muted', textContent: `Est. capacity ~${maxI.toFixed(2)} A @ Δ10°C (${project.board.copperOz || 1} oz Cu)` }),
          el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Net' }), netIn]),
          el('div', { className: 'pcb-form-grid' }, [
            el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Width' }), wSel]),
            el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Layer' }), layerSel]),
          ]),
          el('div', { className: 'pcb-btn-row' }, [delBtn]),
        ]),
      );
    } else if (selected.kind === 'via') {
      const v = project.vias.find((x) => x.id === selected.id);
      if (!v) { selected = null; renderInspectTab(); return; }
      const netIn = el('input', { type: 'text', value: v.net || '', 'aria-label': 'Via net name' });
      netIn.addEventListener('change', () => { pushUndo(); v.net = netIn.value.trim(); refreshAll(); });
      delBtn.addEventListener('click', () => {
        pushUndo();
        project.vias = project.vias.filter((x) => x.id !== v.id);
        selected = null; refreshAll(); setStatus('Deleted via.');
      });
      host.append(
        el('fieldset', { className: 'pcb-fieldset' }, [
          el('legend', { textContent: `Plated Via · ${v.id}` }),
          el('p', { className: 'pcb-muted', textContent: `${v.drill} mm drill / ${v.outer} mm outer pad` }),
          el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Net' }), netIn]),
          el('div', { className: 'pcb-btn-row' }, [delBtn]),
        ]),
      );
    } else if (selected.kind === 'text') {
      const t = project.silkTexts.find((x) => x.id === selected.id);
      if (!t) { selected = null; renderInspectTab(); return; }
      const txtIn = el('input', { type: 'text', value: t.text, 'aria-label': 'Silkscreen label text' });
      const szIn = el('input', { type: 'number', min: 1, max: 8, step: 0.2, value: t.size || 2.2, 'aria-label': 'Label height in mm' });
      txtIn.addEventListener('change', () => { pushUndo(); t.text = txtIn.value; refreshAll(); });
      szIn.addEventListener('change', () => { pushUndo(); t.size = Math.max(1, Number(szIn.value) || 2.2); refreshAll(); });
      delBtn.addEventListener('click', () => {
        pushUndo();
        project.silkTexts = project.silkTexts.filter((x) => x.id !== t.id);
        selected = null; refreshAll(); setStatus('Deleted silkscreen label.');
      });
      host.append(
        el('fieldset', { className: 'pcb-fieldset' }, [
          el('legend', { textContent: 'Silkscreen Label' }),
          el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Text' }), txtIn]),
          el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Size (mm)' }), szIn]),
          el('div', { className: 'pcb-btn-row' }, [delBtn]),
        ]),
      );
    }
  }

  function renderDrcTab() {
    const host = panels.drc;
    if (!host || host.hidden) return;
    host.innerHTML = '';

    host.append(el('div', { className: `pcb-drc-summary ${drcResult.errors ? 'is-err' : (drcResult.warnings ? 'is-warn' : 'is-ok')}` }, [
      el('strong', { textContent: drcResult.errors ? `✕ ${drcResult.errors} Error(s)` : '✓ DRC Passed!' }),
      el('span', { textContent: `${drcResult.warnings} warn · ${drcResult.infos} tips` }),
    ]));

    if (drcResult.issues.length) {
      const list = el('ul', { className: 'pcb-issue-list' });
      for (const iss of drcResult.issues) {
        const li = el('li', { className: `is-${iss.severity}` });
        const icon = iss.severity === 'error' ? '✕' : (iss.severity === 'warning' ? '⚠' : 'ℹ');
        const btn = el('button', { type: 'button', textContent: `${icon} [${iss.code}] ${iss.message}` });
        btn.addEventListener('click', () => {
          if (iss.net) highlightNet = iss.net;
          view.x = iss.x - view.w / 2;
          view.y = iss.y - view.h / 2;
          applyViewBox();
          render2D();
          setStatus(`Centered on ${iss.code}: ${iss.message}`);
        });
        li.appendChild(btn);
        list.appendChild(li);
      }
      host.appendChild(list);
    }

    const netHead = el('div', { className: 'pcb-section-row' }, [
      el('h4', { textContent: `Nets (${drcResult.connectivity.nets.length})` }),
    ]);
    if (highlightNet) {
      const clearHl = el('button', { type: 'button', className: 'pcb-link-btn', textContent: 'Clear' });
      clearHl.addEventListener('click', () => { highlightNet = ''; render2D(); renderDrcTab(); });
      netHead.appendChild(clearHl);
    }
    host.append(netHead);

    const netList = el('div', { className: 'pcb-net-list' });
    for (const n of drcResult.connectivity.nets) {
      const btn = el('button', {
        type: 'button',
        className: `pcb-net-chip${highlightNet === n.name ? ' is-active' : ''}${n.routed ? ' is-ok' : ' is-err'}`,
        'aria-pressed': String(highlightNet === n.name),
        textContent: `${n.name} (${n.padCount})${n.routed ? '' : ' !'}`,
      });
      btn.addEventListener('click', () => {
        highlightNet = highlightNet === n.name ? '' : n.name;
        render2D();
        renderDrcTab();
      });
      netList.appendChild(btn);
    }
    host.append(netList);

    const cRes = ipc2221TraceCalc({ currentAmps: calcAmps, copperOz: project.board.copperOz || 1, tempRiseC: calcRise });
    const ampsIn = el('input', { type: 'number', min: 0.1, max: 15, step: 0.1, value: calcAmps, 'aria-label': 'Trace current in Amps' });
    const riseIn = el('input', { type: 'number', min: 5, max: 40, step: 5, value: calcRise, 'aria-label': 'Allowed temperature rise in Celsius' });
    ampsIn.addEventListener('change', () => { calcAmps = Number(ampsIn.value) || 1; renderDrcTab(); });
    riseIn.addEventListener('change', () => { calcRise = Number(riseIn.value) || 10; renderDrcTab(); });
    const useBtn = el('button', { type: 'button', className: 'pcb-btn', textContent: `Apply ${cRes.recommendedMm} mm width` });
    useBtn.addEventListener('click', () => {
      traceWidth = cRes.recommendedMm;
      refreshPreview();
      const ws = document.getElementById('pcb-trace-width');
      if (ws && !TRACE_WIDTH_OPTIONS.includes(traceWidth)) ws.appendChild(el('option', { value: String(traceWidth), textContent: `${traceWidth} mm` }));
      if (ws) ws.value = String(traceWidth);
      setStatus(`Trace width set to ${traceWidth} mm for ${calcAmps} A (${project.board.copperOz || 1} oz Cu).`);
    });

    host.append(el('div', { className: 'pcb-calc-box' }, [
      el('h4', { textContent: `IPC-2221 Trace Calc (${project.board.copperOz || 1} oz)` }),
      el('div', { className: 'pcb-form-grid' }, [
        el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Current (A)' }), ampsIn]),
        el('label', { className: 'pcb-field' }, [el('span', { textContent: 'ΔT (°C)' }), riseIn]),
      ]),
      el('p', { className: 'pcb-muted', textContent: `Min: ${cRes.minWidthMm} mm (${cRes.minWidthMil} mil) · Drop/10cm: ${cRes.voltageDropAt10cm} V` }),
      useBtn,
    ]));
  }

  function renderMfgTab() {
    const host = panels.mfg;
    if (!host || host.hidden) return;
    host.innerHTML = '';

    const cost = estimateBoardCost(project);
    const bom = generateBOM(project);
    const pkg = generateManufacturingFiles(project);
    const fileKeys = Object.keys(pkg.files);
    if (!mfgPreviewKey || !pkg.files[mfgPreviewKey]) mfgPreviewKey = fileKeys[0];

    const review = pkg.review;
    const tone = review.errors ? 'is-err' : review.warnings ? 'is-warn' : 'is-ok';
    const summary = el('div', {className:'pcb-drc-summary '+tone, role:'status'}, [
      el('strong',{textContent:review.errors ? 'Fix before fabrication' : 'Review artwork'}),
      el('span',{textContent:review.errors+' errors · '+review.warnings+' warnings'}),
    ]);
    host.append(el('h4',{textContent:'Manufacturing preflight'}),summary,
      el('p',{className:'pcb-muted',textContent:review.plated.length+' plated holes · '+review.mechanical.length+' unplated. Check artwork and tolerances with your fabricator.'}));
    if (review.issues.length) {
      const list = el('ul',{className:'pcb-issue-list pcb-preflight'});
      for (const issue of review.issues) {
        const item = el('li',{className:'is-'+issue.severity});
        const label = issue.severity.toUpperCase()+' · '+issue.message;
        if (Number.isFinite(issue.x)) {
          const locate = el('button',{type:'button',textContent:label+(issue.wire?' Preview route →':' Locate →')});
          locate.onclick = () => {
            if (routePoints.length) return setStatus('Finish or cancel the current trace first.');
            if (viewMode !== '2d') setViewMode('2d');
            setTool('select');
            highlightNet = issue.net || '';
            if (issue.wire) {
              fitView();
              previewWire(review.open.indexOf(issue.wire),review.open);
            } else {
              view.x = (viewSide === 'B' ? project.board.width-issue.x : issue.x)-view.w/2;
              view.y = issue.y-view.h/2;
              applyViewBox();
              render2D();
              setStatus(issue.message);
            }
          };
          item.append(locate);
        } else item.append(el('p',{className:'pcb-muted',textContent:label}));
        list.append(item);
      }
      host.append(list);
    }
    const report = el('button',{type:'button',className:'pcb-btn',textContent:'Save preflight report'});
    report.onclick = () => downloadText(review.report,pkg.slug+'-Preflight.txt');
    host.append(report);
    const btnZip = el('button', { type: 'button', className: 'pcb-btn is-primary', textContent: review.errors ? 'Download draft ZIP · '+review.errors+' errors' : 'Download Gerber + Drill ZIP' });
    btnZip.addEventListener('click', () => {
      const zip = buildZipBytes(pkg.files);
      downloadBlob(new Blob([zip], { type: 'application/zip' }), `${pkg.slug}-gerbers.zip`);
      setStatus(`Exported ${fileKeys.length} files including preflight in ${pkg.slug}-gerbers.zip.`);
    });
    const btnBom = el('button', { type: 'button', className: 'pcb-btn', textContent: 'BOM CSV' });
    btnBom.addEventListener('click', () => downloadText(generateBOMCSV(project), `${pkg.slug}-BOM.csv`, 'text/csv'));
    const btnCpl = el('button', { type: 'button', className: 'pcb-btn', textContent: 'Pick & Place' });
    btnCpl.addEventListener('click', () => downloadText(generateCentroidCSV(project), `${pkg.slug}-PickAndPlace.csv`, 'text/csv'));
    const btnSvg = el('button', { type: 'button', className: 'pcb-btn', textContent: 'Export SVG' });
    btnSvg.addEventListener('click', () => downloadText(exportBoardSVG(project), `${pkg.slug}.svg`, 'image/svg+xml'));

    host.append(
      el('div', { className: 'pcb-btn-stack' }, [btnZip]),
      el('div', { className: 'pcb-btn-row' }, [btnBom, btnCpl, btnSvg]),
      el('h4', { textContent: `Startup Cost (${cost.areaCm2} cm² · ${cost.smdCount} SMD / ${cost.thtCount} THT)` }),
      el('table', { className: 'pcb-mini-tbl' }, [
        el('thead', {}, [el('tr', {}, [el('th', { textContent: 'Batch' }), el('th', { textContent: 'Unit' }), el('th', { textContent: 'Total' })])]),
        el('tbody', {}, cost.tiers.map((t) => el('tr', {}, [
          el('td', { textContent: `${t.qty} pcs` }),
          el('td', { textContent: `$${t.unitTotal.toFixed(2)}` }),
          el('td', { textContent: `$${t.batchTotal.toFixed(0)}` }),
        ]))),
      ]),
    );

    host.append(el('h4', { textContent: `Bill of Materials (${bom.reduce((s, x) => s + x.qty, 0)} parts)` }));
    if (bom.length) {
      host.append(el('table', { className: 'pcb-mini-tbl' }, [
        el('thead', {}, [el('tr', {}, [el('th', { textContent: 'Refs' }), el('th', { textContent: 'Value' }), el('th', { textContent: 'Qty' })])]),
        el('tbody', {}, bom.map((g) => el('tr', {}, [
          el('td', { textContent: g.refsText }),
          el('td', { textContent: g.value }),
          el('td', { textContent: String(g.qty) }),
        ]))),
      ]));
    }

    const previewSel = el('select', { 'aria-label': 'Preview manufacturing file' });
    for (const k of fileKeys) previewSel.appendChild(el('option', { value: k, textContent: k }));
    previewSel.value = mfgPreviewKey;
    const pre = el('pre', { className: 'pcb-gerber-pre', textContent: pkg.files[mfgPreviewKey].split('\n').slice(0, 26).join('\n') });
    previewSel.addEventListener('change', () => {
      mfgPreviewKey = previewSel.value;
      pre.textContent = pkg.files[mfgPreviewKey].split('\n').slice(0, 26).join('\n');
    });
    host.append(el('h4', { textContent: 'Inspect CAM File Output' }), previewSel, pre);
  }

  /** The outer shell: bring in 3D models, stand them around the board, and see what they hit. */
  function renderShellTab() {
    const host3d = panels.shell;
    if (!host3d || host3d.hidden) return;
    host3d.innerHTML = '';
    const shells = project.shells || [];
    const change = (fn, msg) => { pushUndo(); fn(); refreshAll(); if (msg) setStatus(msg); };

    const add = el('button', { type: 'button', className: 'pcb-btn is-primary', id: 'pcb-shell-add', textContent: shells.length ? 'Add another part' : 'Import a 3D model' });
    add.disabled = shells.length >= MAX_SHELL_PARTS;
    add.addEventListener('click', () => shellInput?.click());
    host3d.append(
      el('div', { className: 'pcb-btn-stack' }, [add]),
      el('p', { className: 'pcb-muted', textContent: 'STL, OBJ or 3MF. You can also drop the file on the board.' }),
    );

    if (shells.length) {
      const fit = checkFit(project, models);
      const say = [];
      for (const h of fit.hits) say.push(h.board ? `${h.shell} runs into the board.` : `${h.shell} runs into ${h.what}. Move it, or give ${h.what} an opening.`);
      if (fit.missing) say.push('A model is missing from this computer. Remove that part and import it again.');
      if (fit.outside) say.push('Part of the board is outside the shell.');
      const shown = fit.size !== null;
      const tone = fit.missing || fit.hits.length ? 'is-err' : (fit.outside || !shown ? 'is-warn' : 'is-ok');
      host3d.append(el('div', { className: `pcb-drc-summary ${tone}`, id: 'pcb-shell-fit' }, [
        el('strong', { textContent: say.length ? 'Check the fit' : (shown ? '✓ Nothing touches' : 'Shell hidden') }),
        el('span', { textContent: shown ? `${fit.size.join(' × ')} mm` : '' }),
      ]));
      if (say.length) host3d.append(el('ul', { className: 'pcb-shell-notes' }, say.map((t) => el('li', { textContent: t }))));
    }

    for (const part of shells) {
      const asset = models.get(part.asset);
      const size = asset ? placeShell(asset, part, project.board).size.map((n) => Math.round(n * 10) / 10) : null;
      const number = (key, label) => {
        const input = el('input', { type: 'number', step: 0.5, value: part[key], 'aria-label': `${part.name}: ${label} in mm` });
        input.addEventListener('change', () => change(() => { part[key] = roundMm(Number(input.value) || 0); }));
        return el('label', { className: 'pcb-field' }, [el('span', { textContent: label }), input]);
      };
      const button = (text, fn, cls = '') => {
        const b = el('button', { type: 'button', className: `pcb-btn ${cls}`.trim(), textContent: text });
        b.addEventListener('click', fn);
        return b;
      };
      const unit = el('select', { 'aria-label': `${part.name}: units the model was drawn in` });
      for (const u of SHELL_UNITS) unit.appendChild(el('option', { value: u, textContent: u }));
      unit.value = part.unit;
      unit.addEventListener('change', () => change(() => { part.unit = unit.value; }));
      const solid = el('input', { type: 'range', min: 10, max: 100, step: 5, value: part.solid, 'aria-label': `${part.name}: how solid it looks` });
      solid.addEventListener('change', () => change(() => { part.solid = Number(solid.value); }));
      const spin = (key, by) => () => change(() => { part[key] = (part[key] + by) % 360; });

      host3d.append(el('fieldset', { className: 'pcb-fieldset' }, [
        el('legend', { textContent: part.name }),
        el('div', { className: 'pcb-form-grid' }, [
          el('label', { className: 'pcb-field' }, [el('span', { textContent: 'Drawn in' }), unit]),
          el('div', { className: 'pcb-field' }, [el('span', { textContent: 'Size (mm)' }), el('output', { className: 'pcb-shell-size', textContent: size ? size.join(' × ') : 'missing' })]),
        ]),
        el('div', { className: 'pcb-form-grid is-3' }, [number('x', 'Right'), number('y', 'Forward'), number('z', 'Up')]),
        el('div', { className: 'pcb-btn-row' }, [
          button('Turn', spin('rz', 90)),
          button('Tip', spin('rx', 90)),
          button('Flip over', spin('rx', 180)),
        ]),
        el('label', { className: 'pcb-field' }, [el('span', { textContent: 'See-through to solid' }), solid]),
        el('div', { className: 'pcb-btn-row' }, [
          button(part.hidden ? 'Show' : 'Hide', () => change(() => { part.hidden = !part.hidden; })),
          button('Remove', () => change(() => { project.shells = shells.filter((s) => s !== part); }, `Removed ${part.name}.`), 'is-danger'),
        ]),
      ]));
    }

    // Forge already draws a printable box and lid from a board's size.
    const forge = new URL('forge.html', host?.site || new URL('../../../', import.meta.url));
    forge.search = new URLSearchParams({
      part: 'case', board: 'custom', label: String(project.board.title || '').slice(0, 18),
      customW: Math.min(160, project.board.width), customD: Math.min(120, project.board.height),
      headroom: Math.min(50, Math.max(6, Math.ceil(tallestPart(project) + 4))),
    });
    host3d.append(
      el('h4', { textContent: 'No model yet?' }),
      el('p', { className: 'pcb-muted' }, [
        'Forge draws a box and lid to print. ',
        el('a', { href: forge.href, target: '_blank', rel: 'noopener', textContent: `Open it at ${project.board.width} × ${project.board.height} mm` }),
        ', save the STL, then import it here.',
      ]),
    );
    if (shells.length) host3d.append(el('p', { className: 'pcb-muted', textContent: 'The check treats each part as a plain box, so measure the real ones before you print.' }));
  }

  async function addShellFiles(files) {
    for (const file of files) {
      setStatus(`Reading ${file.name}…`);
      try {
        const got = await importShell(new Uint8Array(await file.arrayBuffer()), file.name);
        const before = JSON.stringify(project);
        const added = addShells(project, got, models); // throws before it changes anything
        undoStack.push(before);
        if (undoStack.length > 40) undoStack.shift();
        redoStack = [];
        syncUndoButtons();
        for (const m of got.models) modelStore?.putAsset(m).catch(() => setStatus('This browser would not keep the model. Press Save to keep it in a file.'));
        await setViewMode('3d');
        refreshAll();
        switchTab('shell');
        viewer3d?.setCamera('iso');
        setStatus(`Added ${added.map((p) => p.name).join(' and ')}.${got.certain ? '' : ' If the size looks wrong, change “Drawn in”.'}`);
      } catch (err) {
        setStatus(`${file.name}: ${err.message}`);
      }
    }
  }

  /** Populate footprint palette with SVG thumbnails & mount tags. */
  function renderPalette() {
    if (!paletteList) return;
    const q = String(searchInput?.value || '').trim().toLowerCase();
    const cat = catSelect?.value || 'All';
    paletteList.innerHTML = '';
    const used = new Set(project.components.map(c=>c.type));
    const parts = Object.values(FOOTPRINTS).filter(fp=>matchesFootprint(fp,q,cat,mountFilter.value,used));
    document.getElementById('pcb-count').textContent = parts.length+' of '+Object.keys(FOOTPRINTS).length+' footprints';
    if (!parts.length) {
      const reset = el('button',{type:'button',className:'pcb-btn',textContent:'No matches · Reset filters'});
      reset.onclick = () => {
        searchInput.value = '';
        catSelect.value = mountFilter.value = 'All';
        renderPalette();
        searchInput.focus();
      };
      paletteList.append(reset);
    }
    for (const fp of parts) {
      const on = tool === 'place' && pendingFootprint === fp.type;
      const tagClass = fp.mount === 'SMD' ? 'is-smd' : (fp.mount === 'THT' ? 'is-tht' : 'is-mech');
      const btn = el('button', {
        type: 'button',
        className: `pcb-pal-btn${on ? ' is-active' : ''}`,
        'data-fp': fp.type,
        'aria-pressed': String(on),
        title: `${fp.label} (${fp.mount}, ${fp.bodyW}×${fp.bodyH} mm) — ${fp.desc}`,
      }, [
        makeFootprintThumb(fp),
        el('span', { className: 'pcb-pal-meta' }, [
          el('span', { className: 'pcb-pal-name', textContent: fp.label }),
          el('span', { className: 'pcb-pal-sub' }, [
            el('span', { className: `pcb-mount-tag ${tagClass}`, textContent: fp.mount }),
            `${fp.bodyW}×${fp.bodyH}mm`,
          ]),
        ]),
      ]);
      btn.addEventListener('click', () => {
        if (viewMode === 'sheet') return addSheetPart(fp);
        if (tool === 'place' && pendingFootprint === fp.type) setTool('select');
        else setTool('place', fp.type);
      });
      paletteList.appendChild(btn);
    }
  }

  async function setViewMode(mode) {
    if (mode === 'sheet' && routePoints.length) {
      setStatus('Finish or cancel the active trace before opening the schematic.');
      return;
    }
    suggestion = null;
    viewMode = mode;
    root.classList.toggle('is-sheet', mode === 'sheet');
    sheetStage.hidden = mode !== 'sheet';
    root.querySelectorAll('[data-pcb-view]').forEach((b) => {
      const on = b.dataset.pcbView === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (stage2d) stage2d.hidden = mode !== '2d';
    if (stage3d) stage3d.hidden = mode !== '3d';
    updateModeBanner();
    if (mode === 'sheet') {
      setTool('select');
      sheet.render();
      sheet.fit();
      switchTab('inspect');
      setStatus('Matching labels share a net. Wire crossings alone do not connect. Use Inspect to rename a pin net.');
      return;
    }
    if (mode === '3d') {
      setStatus('Loading 3D hardware render… Drag to orbit, scroll to zoom.');
      if (!viewer3d) {
        const mod = await import('./pcb-maker-3d.mjs');
        viewer3d = mod.mountPCB3D(canvas3d, project, models);
        if (!viewer3d.supported) {
          setStatus('WebGL 3D preview is unavailable in this browser — continue in 2D Layout.');
          return;
        }
      } else {
        viewer3d.update(project);
        viewer3d.resize();
      }
      updateAssembly();
      viewer3d.markPart?.(selectedPart());
      setStatus('3D Board Preview: drag to orbit, scroll to zoom, or use Iso / Top / Bottom / Side.');
    } else {
      fitView();
      setStatus('2D Layout Editor ready.');
    }
  }

  function commitTrace(endPt = null) {
    if (routePoints.length === 0) return;
    let pts = [...routePoints];
    if (endPt) {
      const seg = buildRoutedSegment(pts[pts.length - 1], endPt, bendMode, flipBend);
      pts.push(...seg.slice(1));
    }
    pts = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.05);
    if (pts.length >= 2) {
      const issue = checkPath(routeChecker(project, { layer: activeLayer, width: traceWidth, net: routeNet }), pts);
      if (issue) return setStatus(issue + '. Adjust width or cancel and reroute.');
      pushUndo();
      project.traces.push({
        id: nextId(project.traces, 't'),
        layer: activeLayer,
        width: traceWidth,
        net: routeNet || '',
        points: pts,
      });
      refreshAll();
      setStatus(`Routed ${routeNet || 'trace'} on ${activeLayer} (${traceWidth} mm).`);
    }
    routePoints = [];
    routeNet = '';
    updateModeBanner();
    render2D();
  }

  // ── Pointer & Wheel Interaction ──
  svg.addEventListener('pointerenter', () => { cursorInside = true; });
  svg.addEventListener('pointerleave', () => {
    cursorInside = false;
    if (tool === 'place') render2D();
  });

  svg.addEventListener('pointerdown', (e) => {
    svg.focus({ preventScroll: true });
    if (e.button === 1) {
      panState = { startX: e.clientX, startY: e.clientY, vx: view.x, vy: view.y };
      svg.setPointerCapture(e.pointerId);
      return;
    }
    if (suggestion) return;
    const raw = clientToMm(e.clientX, e.clientY);
    const pt = { x: roundMm(snapMm(raw.x, gridMm)), y: roundMm(snapMm(raw.y, gridMm)) };
    const padEl = e.target.closest('[data-pad-num]');
    const compEl = e.target.closest('[data-comp-id]');
    const traceEl = e.target.closest('[data-trace-id]');
    const viaEl = e.target.closest('[data-via-id]');
    const textEl = e.target.closest('[data-text-id]');

    if (tool === 'place' && pendingFootprint) {
      pushUndo();
      const fp = FOOTPRINTS[pendingFootprint];
      const padNets = {};
      for (const p of fp.pads) if (p.defaultNet) padNets[p.n] = p.defaultNet;
      const comp = {
        id: nextId(project.components, 'c'),
        ref: nextRef(project.components, pendingFootprint),
        type: pendingFootprint,
        value: fp.defaultValue,
        x: pt.x, y: pt.y, rot: pendingRot, side: 'F', padNets,
      };
      project.components.push(comp);
      selected = { kind: 'comp', id: comp.id };
      refreshAll();
      switchTab('inspect');
      setStatus(`Placed ${comp.ref} (${pendingRot}°) at (${pt.x}, ${pt.y}) mm.`);
      return;
    }

    if (tool === 'via') {
      pushUndo();
      const net = padEl?.dataset.padNet || routeNet || highlightNet || '';
      const v = { id: nextId(project.vias, 'v'), x: pt.x, y: pt.y, drill: 0.3, outer: 0.6, net };
      project.vias.push(v);
      selected = { kind: 'via', id: v.id };
      refreshAll();
      setStatus(`Placed via at (${pt.x}, ${pt.y}) mm${net ? ` on net ${net}` : ''}.`);
      return;
    }

    if (tool === 'text') {
      const label = window.prompt('Silkscreen label text:', `${project.board.title || 'PCB'} v${project.board.rev || '1.0'}`);
      if (label && label.trim()) {
        pushUndo();
        const t = { id: nextId(project.silkTexts, 's'), x: pt.x, y: pt.y, text: label.trim(), size: 2.2, rot: 0, layer: 'F.SilkS' };
        project.silkTexts.push(t);
        selected = { kind: 'text', id: t.id };
        refreshAll();
        setTool('select');
      }
      return;
    }

    if (tool === 'measure') {
      if (!measureStart || measureEnd) {
        measureStart = pt; measureEnd = null;
      } else {
        measureEnd = pt;
        const d = Math.hypot(pt.x - measureStart.x, pt.y - measureStart.y);
        setStatus(`Measured ${d.toFixed(2)} mm (Δx ${(pt.x - measureStart.x).toFixed(2)}, Δy ${(pt.y - measureStart.y).toFixed(2)}).`);
      }
      updateModeBanner();
      render2D();
      return;
    }

    if (tool === 'route') {
      if (padEl?.dataset.hole === 'true') return setStatus('Mounting holes cannot carry copper.');
      if (padEl?.dataset.layer && padEl.dataset.layer !== activeLayer) return setStatus('Switch to ' + padEl.dataset.layer + ' for this pad.');
      if (padEl && !padEl.dataset.padNet) return setStatus('Assign this pin a net in Schematic or Inspect first.');
      if (padEl && routePoints.length && padEl.dataset.padNet !== routeNet) return setStatus('Choose a pad on the same net.');
      const targetPt = padEl
        ? { x: Number(padEl.dataset.padX), y: Number(padEl.dataset.padY) }
        : pt;
      if (routePoints.length === 0) {
        routePoints = [targetPt];
        routeNet = padEl?.dataset.padNet || highlightNet || '';
        if (routeNet) highlightNet = routeNet;
        setStatus(`Routing ${routeNet || 'unnamed'} on ${activeLayer} — click next point or target pad.`);
      } else {
        const last = routePoints[routePoints.length - 1];
        const seg = buildRoutedSegment(last, targetPt, bendMode, flipBend);
        const issue = checkPath(routeChecker(project, { layer: activeLayer, width: traceWidth, net: routeNet }), seg);
        if (issue) return setStatus(issue + '. Try a waypoint or Tab to flip the bend.');
        routePoints.push(...seg.slice(1));
        if (padEl && padEl.dataset.padNet === routeNet && routeNet) commitTrace(null);
      }
      updateModeBanner();
      render2D();
      return;
    }

    // Select tool
    if (viaEl) {
      selected = { kind: 'via', id: viaEl.dataset.viaId };
      const v = project.vias.find((x) => x.id === selected.id);
      if (v?.net) highlightNet = v.net;
      dragState = { kind: 'via', id: selected.id, offX: raw.x - v.x, offY: raw.y - v.y, pushed: false };
      render2D(); switchTab('inspect');
    } else if (padEl && e.shiftKey) {
      highlightNet = padEl.dataset.padNet || '';
      render2D();
      setStatus(highlightNet ? `Highlighted net ${highlightNet}.` : 'Cleared net highlight.');
    } else if (compEl) {
      const cid = compEl.dataset.compId;
      const comp = project.components.find((x) => x.id === cid);
      selected = { kind: 'comp', id: cid };
      if (padEl?.dataset.padNet) highlightNet = padEl.dataset.padNet;
      if (comp) {
        dragState = { kind: 'comp', id: cid, offX: raw.x - comp.x, offY: raw.y - comp.y, pushed: false };
        svg.setPointerCapture(e.pointerId);
      }
      render2D(); switchTab('inspect');
      setStatus(`Selected ${comp?.ref || cid}. Drag or use arrow keys to move, R to rotate.`);
    } else if (textEl) {
      const t = project.silkTexts.find((x) => x.id === textEl.dataset.textId);
      selected = { kind: 'text', id: textEl.dataset.textId };
      if (t) {
        dragState = { kind: 'text', id: t.id, offX: raw.x - t.x, offY: raw.y - t.y, pushed: false };
        svg.setPointerCapture(e.pointerId);
      }
      render2D(); switchTab('inspect');
    } else if (traceEl) {
      const tr = project.traces.find((x) => x.id === traceEl.dataset.traceId);
      selected = { kind: 'trace', id: traceEl.dataset.traceId };
      if (tr?.net) highlightNet = tr.net;
      render2D(); switchTab('inspect');
    } else {
      selected = null;
      panState = { startX: e.clientX, startY: e.clientY, vx: view.x, vy: view.y };
      svg.setPointerCapture(e.pointerId);
      render2D(); renderInspector();
    }
  });

  svg.addEventListener('pointermove', (e) => {
    cursorInside = true;
    const raw = clientToMm(e.clientX, e.clientY);
    cursorMm = { x: roundMm(snapMm(raw.x, gridMm)), y: roundMm(snapMm(raw.y, gridMm)) };
    if (hudCoord) hudCoord.textContent = `${cursorMm.x.toFixed(1)}, ${cursorMm.y.toFixed(1)} mm`;

    if (panState) {
      const rect = svg.getBoundingClientRect();
      view.x = panState.vx - ((e.clientX - panState.startX) / Math.max(1, rect.width)) * view.w;
      view.y = panState.vy - ((e.clientY - panState.startY) / Math.max(1, rect.height)) * view.h;
      applyViewBox();
      return;
    }

    if (dragState) {
      if (!dragState.pushed) { pushUndo(); dragState.pushed = true; }
      const nx = roundMm(snapMm(raw.x - dragState.offX, gridMm));
      const ny = roundMm(snapMm(raw.y - dragState.offY, gridMm));
      if (dragState.kind === 'comp') {
        const c = project.components.find((x) => x.id === dragState.id);
        if (c) { c.x = nx; c.y = ny; }
      } else if (dragState.kind === 'via') {
        const v = project.vias.find((x) => x.id === dragState.id);
        if (v) { v.x = nx; v.y = ny; }
      } else if (dragState.kind === 'text') {
        const t = project.silkTexts.find((x) => x.id === dragState.id);
        if (t) { t.x = nx; t.y = ny; }
      }
      drcResult = runDRC(project);
      updateHUD();
      render2D();
      return;
    }

    if (tool === 'route' || tool === 'place' || (tool === 'measure' && measureStart && !measureEnd)) {
      render2D();
    }
  });

  svg.addEventListener('pointerup', () => {
    if (dragState?.pushed) refreshAll();
    dragState = null;
    panState = null;
  });

  svg.addEventListener('dblclick', () => {
    if (tool === 'route' && routePoints.length > 0) commitTrace(null);
  });

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    const rect = svg.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const fy = (e.clientY - rect.top) / Math.max(1, rect.height);
    const nw = Math.max(12, Math.min(280, view.w * factor));
    const nh = Math.max(10, Math.min(220, view.h * factor));
    view.x += (view.w - nw) * fx;
    view.y += (view.h - nh) * fy;
    view.w = nw; view.h = nh;
    applyViewBox();
  }, { passive: false });

  bindSheetPinch(svg, () => true, (prev, next, scale) => {
    const nw = Math.max(12, Math.min(280, view.w / scale));
    const nh = Math.max(10, Math.min(220, view.h / scale));
    view.x += (view.w - nw) * 0.5;
    view.y += (view.h - nh) * 0.5;
    view.w = nw; view.h = nh;
    applyViewBox();
  }, () => { panState = null; });

  // ── Toolbar & Controls ──
  if (presetSelect) {
    for (const key of PRESET_ORDER) {
      presetSelect.appendChild(el('option', { value: key, textContent: PRESETS[key].label }));
    }
    presetSelect.value = 'smart_plant';
    presetSelect.addEventListener('change', () => {
      pushUndo();
      project = clonePreset(presetSelect.value);
      selected = null;
      highlightNet = '';
      routePoints = [];
      refreshAll();
      fitView();
      setStatus(`Loaded ${PRESETS[presetSelect.value].label}: ${PRESETS[presetSelect.value].summary}`);
    });
  }

  // Clickable HUD status pills jump directly to DRC tab
  drcBadge?.addEventListener('click', () => switchTab('drc', true));
  ratsBadge?.addEventListener('click', () => switchTab('drc', true));

  mountFilter.addEventListener('change',renderPalette);
  for (const cat of [...FOOTPRINT_CATEGORIES,'On board','DC models']) {
    catSelect?.appendChild(el('option', { value: cat, textContent: cat }));
  }
  searchInput?.addEventListener('input', renderPalette);
  catSelect?.addEventListener('change', renderPalette);

  root.querySelectorAll('[data-pcb-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (viewMode === 'sheet') setViewMode('2d');
      setTool(btn.dataset.pcbTool);
    });
  });

  root.querySelectorAll('[data-pcb-layer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (routePoints.length) return setStatus('Finish the trace before changing layers.');
      activeLayer = btn.dataset.pcbLayer;
      root.querySelectorAll('[data-pcb-layer]').forEach((b) => {
        const on = b.dataset.pcbLayer === activeLayer;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      refreshPreview();
      render2D();
      setStatus(`Active copper layer: ${activeLayer === 'F.Cu' ? 'Top (F.Cu)' : 'Bottom (B.Cu)'}.`);
    });
  });

  root.querySelectorAll('[data-pcb-view]').forEach((btn) => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.pcbView));
  });

  const widthSel = document.getElementById('pcb-trace-width');
  if (widthSel) {
    for (const w of TRACE_WIDTH_OPTIONS) widthSel.appendChild(el('option', { value: String(w), textContent: `${w} mm` }));
    widthSel.value = String(traceWidth);
    widthSel.addEventListener('change', () => { traceWidth = Number(widthSel.value); refreshPreview(); });
  }

  const bendBtn = document.getElementById('pcb-bend-mode');
  bendBtn?.addEventListener('click', () => {
    bendMode = bendMode === '45' ? '90' : (bendMode === '90' ? 'free' : '45');
    bendBtn.textContent = bendMode === 'free' ? 'Free' : `${bendMode}°`;
    render2D();
    setStatus(`Trace corner mode: ${bendMode === 'free' ? 'Free straight' : `${bendMode}°`}.`);
  });

  const flipBtn = document.getElementById('pcb-flip');
  flipBtn?.addEventListener('click', () => {
    viewSide = viewSide === 'F' ? 'B' : 'F';
    flipBtn.setAttribute('aria-pressed', String(viewSide === 'B'));
    flipBtn.textContent = viewSide === 'B' ? 'Bot view' : 'Top view';
    render2D();
    setStatus(`Viewing ${viewSide === 'B' ? 'bottom' : 'top'} of board.`);
  });

  const pourBtn = document.getElementById('pcb-pour-btn');
  pourBtn?.addEventListener('click', () => {
    pushUndo();
    project.board.groundPour = !project.board.groundPour;
    pourBtn.setAttribute('aria-pressed', String(project.board.groundPour));
    refreshAll();
    setStatus(`Bottom GND copper pour ${project.board.groundPour ? 'enabled' : 'disabled'}.`);
  });

  document.getElementById('pcb-undo')?.addEventListener('click', () => {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(project));
    project = JSON.parse(undoStack.pop());
    selected = null;
    syncUndoButtons();
    refreshAll();
    setStatus('Undid last action.');
  });
  document.getElementById('pcb-redo')?.addEventListener('click', () => {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(project));
    project = JSON.parse(redoStack.pop());
    selected = null;
    syncUndoButtons();
    refreshAll();
    setStatus('Redid action.');
  });

  document.getElementById('pcb-clear-traces')?.addEventListener('click', () => {
    if (!project.traces.length && !project.vias.length) return;
    pushUndo();
    project.traces = [];
    project.vias = [];
    refreshAll();
    setStatus('Cleared copper traces & vias — follow the yellow ratsnest to re-route!');
  });

  document.getElementById('pcb-zoom-in')?.addEventListener('click', () => {
    if (viewMode === 'sheet') return sheet.zoomBy(1.25);
    const nw = view.w * 0.8; const nh = view.h * 0.8;
    view.x += (view.w - nw) / 2; view.y += (view.h - nh) / 2; view.w = nw; view.h = nh; applyViewBox();
  });
  document.getElementById('pcb-zoom-out')?.addEventListener('click', () => {
    if (viewMode === 'sheet') return sheet.zoomBy(0.8);
    const nw = Math.min(280, view.w * 1.25); const nh = Math.min(220, view.h * 1.25);
    view.x += (view.w - nw) / 2; view.y += (view.h - nh) / 2; view.w = nw; view.h = nh; applyViewBox();
  });
  document.getElementById('pcb-fit')?.addEventListener('click', fitView);

  function openProject(json) {
    project = openProjectFile(json, models);
    for (const s of project.shells) if (models.has(s.asset)) modelStore?.putAsset(models.get(s.asset)).catch(() => {});
    selected = null;
    highlightNet = '';
    routePoints = [];
    routeNet = '';
    refreshAll();
    fitView();
  }

  const shareDialog = document.getElementById('pcb-share-dialog');
  const shareNote = document.getElementById('pcb-share-note');
  const shareStatus = document.getElementById('pcb-share-status');
  const shareNative = document.getElementById('pcb-share-native');
  document.getElementById('pcb-share').onclick = () => {
    shareStatus.textContent = project.board.title+' · '+project.components.length+' parts · '+(project.shells?.length || 0)+' shell pieces';
    shareNative.hidden = Boolean(host || !navigator.share || !navigator.canShare);
    shareDialog.showModal();
  };
  shareDialog.addEventListener('close', () => { shareNote.value = ''; });
  for (const button of shareDialog.querySelectorAll('[data-share-format]')) {
    button.onclick = async () => {
      try {
        const kind = button.dataset.shareFormat;
        const copy = shareCopy(project,models);
        const {slug,name,json} = copy;
        if (kind === 'zip') {
          const files = classroomFiles(project,models,shareNote.value,copy);
          downloadBlob(new Blob([buildZipBytes(files)], {type:'application/zip'}),slug+'-classroom.zip');
        } else if (kind === 'native') {
          const files = [new File([json],name,{type:'application/json'})];
          if (!navigator.canShare({files})) throw new Error('Your device cannot share this file directly. Save an editable copy instead.');
          await navigator.share({files});
        } else downloadText(json,name,'application/json');
        shareDialog.close();
      } catch (err) {
        if (err.name !== 'AbortError') shareStatus.textContent = err.message;
      }
    };
  }

  document.getElementById('pcb-save-json')?.addEventListener('click', () => {
    if (host) { host.saveProject(); return; }
    const slug = String(project.board.title || 'custom-pcb').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadText(projectFile(project, models), `${slug}.pcb.json`, 'application/json');
  });
  document.getElementById('pcb-open-json')?.addEventListener('click', () => (host ? host.openProject() : fileInput?.click()));
  fileInput?.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    try {
      const json = await f.text();
      openProjectFile(json, new Map()); // a bad file throws here, before it can add an undo step
      pushUndo();
      openProject(json);
      setStatus(`Opened ${f.name}.`);
    } catch (err) {
      setStatus(`Could not open file: ${err.message}`);
    } finally {
      fileInput.value = '';
    }
  });

  root.querySelectorAll('[data-pcb-cam]').forEach((btn) => {
    btn.addEventListener('click', () => viewer3d?.setCamera(btn.dataset.pcbCam));
  });
  const gapInput = document.getElementById('pcb-explode');
  const hardwareInput = document.getElementById('pcb-hardware');
  function updateAssembly() {
    const gap = Number(gapInput.value);
    const mounts = project.components.filter(c => c.type === 'mount_m3').length;
    const below = Math.max(0, ...project.components.filter(c => c.side === 'B').map(c => PART_HEIGHTS[c.type] || 0));
    const above = tallestPart(project);
    const { width, height } = project.board;
    hardwareInput.disabled = !mounts;
    document.getElementById('pcb-stack-size').textContent =
      `${width} × ${height} × ${BOARD_THICKNESS} mm PCB · ${mounts} mounts. Estimated part heights: ${above} mm above, ${below} mm below.`;
    document.getElementById('pcb-gap').textContent = gap + ' mm';
    viewer3d?.setAssembly?.(gap, Boolean(mounts && hardwareInput.checked));
  }
  gapInput.addEventListener('input', updateAssembly);
  hardwareInput.addEventListener('change', updateAssembly);
  document.getElementById('pcb-reassemble').addEventListener('click', () => {
    gapInput.value = '0';
    updateAssembly();
    viewer3d?.setCamera('iso');
  });
  canvas3d.addEventListener('pcb-pick', e => {
    const c = project.components.find(part => part.id === e.detail);
    if (!c) return;
    selected = { kind: 'comp', id: c.id };
    highlightNet = '';
    document.getElementById('pcb-3d-spin').checked = false;
    viewer3d?.setAutoRotate(false);
    viewer3d?.markPart?.(c.id);
    render2D();
    switchTab('inspect');
    setStatus(`${c.ref} · ${c.value || c.type} · ${c.side === 'B' ? 'Bottom' : 'Top'} · X ${c.x}, Y ${c.y} mm · Estimated height ${PART_HEIGHTS[c.type]} mm`);
  });

  document.getElementById('pcb-3d-spin')?.addEventListener('change', (e) => viewer3d?.setAutoRotate(e.target.checked));
  document.getElementById('pcb-3d-cut')?.addEventListener('change', (e) => viewer3d?.setCutaway(e.target.checked));
  document.getElementById('pcb-3d-shell')?.addEventListener('click', () => shellInput?.click());
  shellInput?.addEventListener('change', async () => {
    const files = [...shellInput.files];
    shellInput.value = '';
    await addShellFiles(files);
  });
  const dropZone = root.querySelector('.pcb-canvas-wrap');
  const holdsFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  dropZone?.addEventListener('dragover', (e) => {
    if (!holdsFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    dropZone.classList.add('is-drop');
  });
  dropZone?.addEventListener('dragleave', (e) => { if (!dropZone.contains(e.relatedTarget)) dropZone.classList.remove('is-drop'); });
  dropZone?.addEventListener('drop', (e) => {
    if (!holdsFiles(e)) return;
    e.preventDefault();
    dropZone.classList.remove('is-drop');
    addShellFiles([...e.dataTransfer.files]);
  });
  document.getElementById('pcb-3d-power')?.addEventListener('change', (e) => viewer3d?.setPowered(e.target.checked));

  // Accessible ARIA tabs with arrow-key roving focus
  root.querySelectorAll('[data-pcb-tab]').forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.pcbTab));
    tab.addEventListener('keydown', (e) => {
      const idx = TAB_ORDER.indexOf(tab.dataset.pcbTab);
      if (e.key === 'ArrowRight') { e.preventDefault(); switchTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length], true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); switchTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length], true); }
      else if (e.key === 'Home') { e.preventDefault(); switchTab(TAB_ORDER[0], true); }
      else if (e.key === 'End') { e.preventDefault(); switchTab(TAB_ORDER[TAB_ORDER.length - 1], true); }
    });
  });

  const helpDlg = document.getElementById('pcb-keys-dialog');
  document.getElementById('pcb-help')?.addEventListener('click', () => helpDlg?.showModal());

  // Keyboard shortcuts (safe: ignores form fields, handles nudging & preview rotation)
  document.addEventListener('keydown', (e) => {
    if (shareDialog.open || e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      document.getElementById(e.shiftKey ? 'pcb-redo' : 'pcb-undo')?.click();
      return;
    }
    if (viewMode === 'sheet') {
      if (e.key === 'Escape') sheet.reset();
      return;
    }
    if (e.key === 'Escape') {
      if (suggestion) { setTool('select'); return; }
      if (routePoints.length > 0) commitTrace(null);
      else if (tool !== 'select') setTool('select');
      else if (highlightNet) { highlightNet = ''; render2D(); renderDrcTab(); }
      return;
    }
    if (e.key === 'Tab' && tool === 'route' && routePoints.length > 0) {
      e.preventDefault();
      flipBend = !flipBend;
      render2D();
      return;
    }
    if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;

    // Arrow-key nudging for selected placed item
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && selected && !e.target.closest('[role="tab"]')) {
      const step = (e.shiftKey ? 5 : 1) * gridMm;
      const dx = e.key === 'ArrowRight' ? step : (e.key === 'ArrowLeft' ? -step : 0);
      const dy = e.key === 'ArrowDown' ? step : (e.key === 'ArrowUp' ? -step : 0);
      if (dx || dy) {
        let item = null;
        if (selected.kind === 'comp') item = project.components.find((x) => x.id === selected.id);
        else if (selected.kind === 'via') item = project.vias.find((x) => x.id === selected.id);
        else if (selected.kind === 'text') item = project.silkTexts.find((x) => x.id === selected.id);
        if (item) {
          e.preventDefault();
          pushUndo();
          item.x = roundMm(item.x + dx);
          item.y = roundMm(item.y + dy);
          refreshAll();
          setStatus(`Moved ${item.ref || item.id} to (${item.x}, ${item.y}) mm.`);
          return;
        }
      }
    }

    const k = e.key.toLowerCase();
    if (k === 'v') setTool('select');
    else if (k === 'x') setTool('route');
    else if (k === 'u') setTool('via');
    else if (k === 'm') setTool('measure');
    else if (k === '1') switchTab('board', true);
    else if (k === '2') switchTab('inspect', true);
    else if (k === '3') switchTab('drc', true);
    else if (k === '4') switchTab('mfg', true);
    else if (k === '5') switchTab('shell', true);
    else if (k === 'r') {
      if (tool === 'place' && pendingFootprint) {
        pendingRot = (pendingRot + 90) % 360;
        updateModeBanner();
        render2D();
        setStatus(`Placement rotation: ${pendingRot}°.`);
      } else if (selected?.kind === 'comp') {
        const c = project.components.find((x) => x.id === selected.id);
        if (c) { pushUndo(); c.rot = ((c.rot || 0) + 90) % 360; refreshAll(); setStatus(`Rotated ${c.ref} to ${c.rot}°.`); }
      }
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !e.target.closest('button')) {
      e.preventDefault();
      pushUndo();
      if (selected.kind === 'comp') project.components = project.components.filter((x) => x.id !== selected.id);
      else if (selected.kind === 'trace') project.traces = project.traces.filter((x) => x.id !== selected.id);
      else if (selected.kind === 'via') project.vias = project.vias.filter((x) => x.id !== selected.id);
      else if (selected.kind === 'text') project.silkTexts = project.silkTexts.filter((x) => x.id !== selected.id);
      selected = null;
      refreshAll();
      setStatus('Deleted selected item.');
    }
  });

  window.addEventListener('resize', () => {
    if (viewMode === '2d') applyViewBox();
    else viewer3d?.resize();
  });

  // Boot
  renderPalette();
  syncUndoButtons();
  refreshAll();
  requestAnimationFrame(fitView);
  mountLessonInteractives();
  const kept = new Set((project.shells || []).map((s) => s.asset));
  if (modelStore && kept.size) {
    modelStore.getAssets(kept).then((found) => { for (const [id, m] of found) models.set(id, m); refreshAll(); }).catch(() => {});
  }
  modelStore?.pruneAssets(kept).catch(() => {});
  host?.ready({
    json: () => projectFile(project, models),
    /** Opens a project file as a fresh start: nothing to undo back into. */
    load(json) {
      openProject(json);
      undoStack = [];
      redoStack = [];
      syncUndoButtons();
    },
  });
}

function mountLessonInteractives() {
  const stackInfo = document.getElementById('pcb-stack-info');
  const stackBtns = document.querySelectorAll('[data-stack-layer]');
  const STACK_DATA = {
    silk: { title: 'Silkscreen (F.SilkS / B.SilkS)', thick: '0.015 mm', body: 'White (or black) epoxy ink printing component designators (R1, U1), pin-1 dots, polarity stripes, board name, and revision number so assemblers and debuggers know what goes where.' },
    mask: { title: 'Solder Mask (F.Mask / B.Mask)', thick: '0.025 mm', body: 'Protective polymer coating that gives a PCB its iconic green, black, blue, purple, red, or white color. It prevents accidental solder bridges between copper traces and stops copper from oxidizing.' },
    fcu: { title: 'Top Copper (F.Cu)', thick: '0.035 mm (1 oz) or 0.070 mm (2 oz)', body: 'Etched copper foil carrying power and signals between pads. Every SMD pad on the top side sits directly on this layer.' },
    core: { title: 'FR-4 Fiberglass Core', thick: '1.50 mm (standard 1.6 mm board)', body: 'Woven glass-fiber cloth infused with flame-retardant epoxy resin (FR-4). It gives the board mechanical strength and electrically insulates top copper from bottom copper.' },
    bcu: { title: 'Bottom Copper (B.Cu)', thick: '0.035 mm (1 oz)', body: 'Second copper layer—often used as a continuous Ground (GND) plane to provide short return paths, lower electrical noise, and route signals underneath top-layer crossings via vias.' },
  };
  stackBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stackBtns.forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      const d = STACK_DATA[btn.dataset.stackLayer];
      if (d && stackInfo) {
        stackInfo.innerHTML = '';
        stackInfo.append(el('h3', { textContent: `${d.title} · ${d.thick}` }), el('p', { textContent: d.body }));
      }
    });
  });

  // The Mac app: a plain link to the file, which first shows how to open it, because macOS stops apps from outside the App Store.
  const macLink = document.getElementById('pcb-mac-open');
  const macDialog = document.getElementById('pcb-mac-dialog');
  macLink?.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !macDialog?.showModal) return;
    e.preventDefault();
    // An iPad calls itself a Mac, but a Mac has no touch screen.
    document.getElementById('pcb-mac-warn').hidden = /Mac/.test(navigator.platform) && navigator.maxTouchPoints < 2;
    macDialog.showModal();
  });
  macDialog?.addEventListener('click', (e) => { if (e.target === macDialog) macDialog.close(); });

  const lAmps = document.getElementById('lc-amps');
  const lOz = document.getElementById('lc-oz');
  const lRise = document.getElementById('lc-rise');
  const lOut = document.getElementById('lc-out');
  function updateLessonCalc() {
    if (!lAmps || !lOz || !lRise || !lOut) return;
    const I = Number(lAmps.value) || 1;
    const oz = Number(lOz.value) || 1;
    const dt = Number(lRise.value) || 10;
    const r = ipc2221TraceCalc({ currentAmps: I, copperOz: oz, tempRiseC: dt });
    lOut.textContent = `Recommended: ≥ ${r.recommendedMm} mm (${r.minWidthMil} mil) · Resistance: ${r.ohmPer10cm} Ω per 10 cm · Voltage drop: ${r.voltageDropAt10cm} V`;
  }
  lAmps?.addEventListener('input', updateLessonCalc);
  lOz?.addEventListener('change', updateLessonCalc);
  lRise?.addEventListener('input', updateLessonCalc);
  updateLessonCalc();

  const qs = document.querySelectorAll('.pcb-question');
  const scoreEl = document.getElementById('pcb-quiz-score');
  const resetBtn = document.getElementById('pcb-quiz-reset');
  const answered = new Map();
  function updateScore() {
    let correct = 0;
    answered.forEach((v) => { if (v) correct++; });
    if (scoreEl) scoreEl.textContent = `${answered.size} of ${qs.length} answered · ${correct} correct`;
  }
  qs.forEach((q, idx) => {
    const ans = q.dataset.answer;
    const exp = q.dataset.explanation;
    const fb = q.querySelector('.pcb-q-feedback');
    q.querySelectorAll('.pcb-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.choice === ans;
        answered.set(idx, ok);
        q.querySelectorAll('.pcb-option').forEach((b) => {
          b.classList.remove('is-correct', 'is-wrong');
          if (b.dataset.choice === ans) b.classList.add('is-correct');
          else if (b === btn && !ok) b.classList.add('is-wrong');
        });
        if (fb) fb.textContent = (ok ? 'Correct — ' : 'Not quite — ') + exp;
        updateScore();
      });
    });
  });
  resetBtn?.addEventListener('click', () => {
    answered.clear();
    qs.forEach((q) => {
      q.querySelectorAll('.pcb-option').forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
      const fb = q.querySelector('.pcb-q-feedback');
      if (fb) fb.textContent = '';
    });
    updateScore();
  });
}

mountPcbStudio();
