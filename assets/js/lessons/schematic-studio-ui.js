/**
 * Electronic Schematics Studio UI Controller
 * Mounts on #es-studio and connects interactive SVG drafting, wiring,
 * junction-dot toggling, DC/transistor simulation, multimeter probing,
 * ERC/Netlist/BOM inspector tabs, and library preset loading.
 */
import {
  COMPONENT_DEFS,
  GRID,
  LED_COLORS,
  LIBRARY_TO_PRESET,
  PRESETS,
  PRESET_ORDER,
  SHEET_H,
  SHEET_W,
  clampCoord,
  clonePreset,
  exportSchematicSVG,
  extractNets,
  formatCurrent,
  formatResistance,
  formatVoltage,
  generateBOM,
  generateNetlist,
  getPinWorldCoords,
  normalizeResistance,
  parseSchematic,
  pointKey,
  serializeSchematic,
  snapToGrid,
  solveSchematic,
  runERC,
} from './schematic-studio-engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, textContent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (textContent !== null) node.textContent = textContent;
  return node;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = v;
    else if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (typeof child === 'string') node.appendChild(document.createTextNode(child));
    else if (child) node.appendChild(child);
  }
  return node;
}

function nextRefForType(components, type) {
  const def = COMPONENT_DEFS[type];
  const prefix = def ? def.refPrefix : 'X';
  const used = new Set(components.map((c) => String(c.ref || '').toUpperCase()));
  let n = 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

function nextIdForPrefix(items, prefix) {
  const used = new Set(items.map((item) => item.id));
  let n = items.length + 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

function buildOrthogonalPath(a, b, flip = false) {
  if (a.x === b.x || a.y === b.y) return [a, b];
  const mid = flip ? { x: a.x, y: b.y } : { x: b.x, y: a.y };
  return [a, mid, b];
}

function simplifyPoints(pts) {
  const out = [];
  for (const p of pts) {
    const prev = out[out.length - 1];
    if (!prev || prev.x !== p.x || prev.y !== p.y) {
      out.push({ x: p.x, y: p.y });
    }
  }
  if (out.length <= 2) return out;
  const cleaned = [out[0]];
  for (let i = 1; i < out.length - 1; i++) {
    const a = cleaned[cleaned.length - 1];
    const b = out[i];
    const c = out[i + 1];
    const collinearX = a.x === b.x && b.x === c.x;
    const collinearY = a.y === b.y && b.y === c.y;
    if (!collinearX && !collinearY) cleaned.push(b);
  }
  cleaned.push(out[out.length - 1]);
  return cleaned;
}

function mountStudio() {
  const root = document.getElementById('es-studio');
  if (!root) return;

  const svg = document.getElementById('es-studio-svg');
  const presetSelect = document.getElementById('es-studio-preset');
  const standardBtn = document.getElementById('es-studio-standard');
  const simBtn = document.getElementById('es-studio-sim');
  const netsBtn = document.getElementById('es-studio-nets');
  const undoBtn = document.getElementById('es-studio-undo');
  const redoBtn = document.getElementById('es-studio-redo');
  const clearBtn = document.getElementById('es-studio-clear');
  const statusEl = document.getElementById('es-studio-status');
  const hudTitle = document.getElementById('es-studio-hud-title');
  const hudMetrics = document.getElementById('es-studio-hud-metrics');
  const probeBadge = document.getElementById('es-studio-probe-badge');
  const inspectBody = document.getElementById('es-insp-inspect');
  const netsBody = document.getElementById('es-insp-nets');
  const bomBody = document.getElementById('es-insp-bom');
  const ercBadge = document.getElementById('es-studio-erc-badge');
  const fileInput = document.getElementById('es-studio-file');

  const toolButtons = Array.from(root.querySelectorAll('[data-studio-tool]'));
  const paletteButtons = Array.from(root.querySelectorAll('[data-studio-add]'));
  const inspTabs = Array.from(root.querySelectorAll('[data-insp-tab]'));
  const inspPanels = Array.from(root.querySelectorAll('[data-insp-panel]'));

  const state = {
    presetId: 'pocket-light',
    schematic: clonePreset('pocket-light'),
    standard: 'ANSI',
    tool: 'select',
    simulating: true,
    showNets: false,
    selected: null, // { kind: 'comp' | 'wire', id }
    highlightedNetId: null,
    probeTarget: null, // { label, netId, voltage }
    wireStart: null, // { x, y }
    wireCursor: null, // { x, y }
    wireFlip: false,
    drag: null,
    history: [],
    future: [],
    netInfo: null,
    sim: null,
    erc: [],
  };

  // Populate preset dropdown
  if (presetSelect) {
    presetSelect.innerHTML = '';
    for (const id of PRESET_ORDER) {
      const p = PRESETS[id];
      const opt = el('option', { value: id, textContent: p.title });
      presetSelect.appendChild(opt);
    }
    presetSelect.value = state.presetId;
  }

  function snapshot() {
    return JSON.stringify(state.schematic);
  }

  function pushHistory(prevSnap) {
    state.history.push(prevSnap || snapshot());
    if (state.history.length > 60) state.history.shift();
    state.future = [];
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function recompute() {
    state.netInfo = extractNets(state.schematic);
    state.sim = solveSchematic(state.schematic, state.netInfo);
    state.erc = runERC(state.schematic, state.netInfo, state.sim);
  }

  function setTool(tool) {
    state.tool = tool;
    state.wireStart = null;
    state.wireCursor = null;
    toolButtons.forEach((btn) => {
      const active = btn.dataset.studioTool === tool;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
    });
    svg.dataset.tool = tool;
    if (tool === 'wire') {
      setStatus('Wire tool: click a pin or grid point to start, Tab flips corner, Esc cancels.');
    } else if (tool === 'junction') {
      setStatus('Junction tool: click any highlighted 4-way wire crossing to toggle a dot.');
    } else if (tool === 'probe') {
      setStatus('Probe tool: click any wire, pin, or net label to read its DC voltage vs GND.');
    } else {
      setStatus('Select tool: drag parts, click a switch to flip it, or pick a part to edit.');
    }
    render();
  }

  function setInspectorTab(tabName) {
    inspTabs.forEach((tab) => {
      const on = tab.dataset.inspTab === tabName;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    inspPanels.forEach((panel) => {
      panel.hidden = panel.dataset.inspPanel !== tabName;
    });
  }

  function getSvgPoint(evt) {
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const x = ((evt.clientX - rect.left) / rect.width) * vb.width;
    const y = ((evt.clientY - rect.top) / rect.height) * vb.height;
    return {
      x: snapToGrid(clampCoord(x, 20, SHEET_W - 20)),
      y: snapToGrid(clampCoord(y, 20, SHEET_H - 20)),
    };
  }

  function findNearestPin(pt, maxDist = 22) {
    let best = null;
    let bestD = maxDist;
    for (const comp of state.schematic.components) {
      for (const pin of getPinWorldCoords(comp)) {
        const d = Math.hypot(pin.x - pt.x, pin.y - pt.y);
        if (d <= bestD) {
          bestD = d;
          best = pin;
        }
      }
    }
    return best;
  }

  function buildComponentGraphics(comp, compRes, isSelected) {
    const g = svgEl('g', {
      transform: `translate(${comp.x} ${comp.y})`,
      class: `es-st-comp${isSelected ? ' is-selected' : ''}`,
      'data-comp-id': comp.id,
      tabindex: '0',
      role: 'button',
      'aria-label': `${COMPONENT_DEFS[comp.type]?.label || comp.type} ${comp.ref}`,
    });

    const hit = svgEl('rect', {
      x: -26,
      y: -26,
      width: 52,
      height: 52,
      rx: 6,
      class: 'es-st-hit',
    });
    g.appendChild(hit);

    const rotG = svgEl('g', { transform: `rotate(${comp.rot || 0})` });

    switch (comp.type) {
      case 'battery': {
        rotG.append(
          svgEl('line', { x1: 0, y1: -40, x2: 0, y2: -10, class: 'es-st-wire' }),
          svgEl('line', { x1: -16, y1: -10, x2: 16, y2: -10, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: -8, y1: -2, x2: 8, y2: -2, class: 'es-st-wire' }),
          svgEl('line', { x1: -16, y1: 6, x2: 16, y2: 6, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: -8, y1: 14, x2: 8, y2: 14, class: 'es-st-wire' }),
          svgEl('line', { x1: 0, y1: 14, x2: 0, y2: 40, class: 'es-st-wire' }),
          svgEl('text', { x: -24, y: -12, class: 'es-st-pinlbl' }, '+'),
          svgEl('text', { x: -24, y: 18, class: 'es-st-pinlbl' }, '−')
        );
        break;
      }
      case 'vcc': {
        rotG.append(
          svgEl('line', { x1: 0, y1: 20, x2: 0, y2: -4, class: 'es-st-wire' }),
          svgEl('polygon', { points: '0,-16 -9,-2 9,-2', class: 'es-st-fill-ink' })
        );
        break;
      }
      case 'gnd': {
        rotG.append(
          svgEl('line', { x1: 0, y1: -20, x2: 0, y2: 0, class: 'es-st-wire' }),
          svgEl('line', { x1: -14, y1: 0, x2: 14, y2: 0, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: -9, y1: 6, x2: 9, y2: 6, class: 'es-st-wire' }),
          svgEl('line', { x1: -4, y1: 12, x2: 4, y2: 12, class: 'es-st-wire' })
        );
        break;
      }
      case 'resistor': {
        rotG.append(svgEl('line', { x1: -40, y1: 0, x2: -24, y2: 0, class: 'es-st-wire' }));
        if (state.standard === 'IEC') {
          rotG.append(
            svgEl('rect', { x: -24, y: -8, width: 48, height: 16, class: 'es-st-body' })
          );
        } else {
          rotG.append(
            svgEl('polyline', {
              points: '-24,0 -20,-9 -12,9 -4,-9 4,9 12,-9 20,9 24,0',
              class: 'es-st-wire',
            })
          );
        }
        rotG.append(svgEl('line', { x1: 24, y1: 0, x2: 40, y2: 0, class: 'es-st-wire' }));
        break;
      }
      case 'led': {
        const lc = LED_COLORS[comp.color] || LED_COLORS.red;
        const lit = state.simulating && compRes && (compRes.state === 'lit' || compRes.state === 'overcurrent');
        if (lit) {
          rotG.append(
            svgEl('circle', {
              cx: 0,
              cy: 0,
              r: 22,
              fill: compRes.state === 'overcurrent' ? '#ff2a1a' : lc.glow,
              opacity: compRes.state === 'overcurrent' ? '0.65' : '0.42',
              class: 'es-st-led-glow',
            })
          );
        }
        rotG.append(
          svgEl('line', { x1: -40, y1: 0, x2: -12, y2: 0, class: 'es-st-wire' }),
          svgEl('polygon', {
            points: '-12,-12 -12,12 12,0',
            class: 'es-st-body',
            style: lit ? `fill:${lc.hex}` : '',
          }),
          svgEl('line', { x1: 12, y1: -12, x2: 12, y2: 12, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: 12, y1: 0, x2: 40, y2: 0, class: 'es-st-wire' }),
          svgEl('path', {
            d: 'M-2 -18l9 -9 M4 -27h3v3 M6 -14l9 -9 M12 -23h3v3',
            stroke: lc.hex,
            'stroke-width': 2,
            fill: 'none',
            'stroke-linecap': 'round',
          })
        );
        break;
      }
      case 'diode': {
        rotG.append(
          svgEl('line', { x1: -40, y1: 0, x2: -12, y2: 0, class: 'es-st-wire' }),
          svgEl('polygon', { points: '-12,-12 -12,12 12,0', class: 'es-st-body' }),
          svgEl('line', { x1: 12, y1: -12, x2: 12, y2: 12, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: 12, y1: 0, x2: 40, y2: 0, class: 'es-st-wire' })
        );
        break;
      }
      case 'switch': {
        rotG.append(
          svgEl('line', { x1: -40, y1: 0, x2: -18, y2: 0, class: 'es-st-wire' }),
          svgEl('circle', { cx: -18, cy: 0, r: 3.5, class: 'es-st-fill-ink' }),
          svgEl('circle', { cx: 18, cy: 0, r: 3.5, class: 'es-st-fill-ink' }),
          svgEl('line', {
            x1: -18,
            y1: 0,
            x2: 17,
            y2: comp.closed ? 0 : -15,
            class: 'es-st-wire',
          }),
          svgEl('line', { x1: 18, y1: 0, x2: 40, y2: 0, class: 'es-st-wire' })
        );
        break;
      }
      case 'npn': {
        const active = state.simulating && compRes && compRes.state !== 'cutoff';
        if (active) {
          rotG.append(
            svgEl('circle', {
              cx: 4,
              cy: 0,
              r: 24,
              fill: 'none',
              stroke: 'var(--es-green)',
              'stroke-width': 2,
              'stroke-dasharray': '4 3',
            })
          );
        }
        rotG.append(
          svgEl('line', { x1: -40, y1: 0, x2: -10, y2: 0, class: 'es-st-wire' }),
          svgEl('line', { x1: -10, y1: -18, x2: -10, y2: 18, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: -10, y1: -9, x2: 20, y2: -24, class: 'es-st-wire' }),
          svgEl('line', { x1: 20, y1: -24, x2: 20, y2: -40, class: 'es-st-wire' }),
          svgEl('line', { x1: -10, y1: 9, x2: 20, y2: 24, class: 'es-st-wire' }),
          svgEl('line', { x1: 20, y1: 24, x2: 20, y2: 40, class: 'es-st-wire' }),
          svgEl('polygon', { points: '20,24 8,23 13,14', class: 'es-st-fill-ink' }),
          svgEl('text', { x: -24, y: -6, class: 'es-st-pinlbl' }, 'B'),
          svgEl('text', { x: 25, y: -24, class: 'es-st-pinlbl' }, 'C'),
          svgEl('text', { x: 25, y: 28, class: 'es-st-pinlbl' }, 'E')
        );
        break;
      }
      case 'capacitor': {
        rotG.append(
          svgEl('line', { x1: -40, y1: 0, x2: -6, y2: 0, class: 'es-st-wire' }),
          svgEl('line', { x1: -6, y1: -14, x2: -6, y2: 14, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: 6, y1: -14, x2: 6, y2: 14, class: 'es-st-wire es-st-thick' }),
          svgEl('line', { x1: 6, y1: 0, x2: 40, y2: 0, class: 'es-st-wire' })
        );
        break;
      }
      case 'netlabel': {
        const txt = String(comp.label || 'NET').toUpperCase();
        const w = Math.max(48, txt.length * 8 + 16);
        rotG.append(
          svgEl('polygon', {
            points: `0,0 10,-11 ${w},-11 ${w},11 10,11`,
            class: 'es-st-netflag',
          })
        );
        // Keep text upright when rotated 180°
        const flipTxt = comp.rot === 180;
        const t = svgEl(
          'text',
          {
            x: 10 + (w - 10) / 2,
            y: 4,
            'text-anchor': 'middle',
            class: 'es-st-nettext',
            transform: flipTxt ? `rotate(180 ${10 + (w - 10) / 2} 0)` : null,
          },
          txt
        );
        rotG.append(t);
        break;
      }
      case 'nc': {
        rotG.append(
          svgEl('line', { x1: -7, y1: -7, x2: 7, y2: 7, class: 'es-st-nc' }),
          svgEl('line', { x1: 7, y1: -7, x2: -7, y2: 7, class: 'es-st-nc' })
        );
        break;
      }
    }

    g.appendChild(rotG);

    // Upright component reference & value label
    let label = '';
    if (comp.type === 'resistor') label = `${comp.ref} ${formatResistance(comp.value)}`;
    else if (comp.type === 'battery') label = `${comp.ref} ${comp.value} V`;
    else if (comp.type === 'vcc') label = comp.label || `+${comp.value} V`;
    else if (comp.type === 'switch') label = `${comp.ref} (${comp.closed ? 'ON' : 'OFF'})`;
    else if (comp.type === 'npn') label = `${comp.ref}`;
    else if (comp.type === 'capacitor') label = `${comp.ref} ${comp.value}`;
    else if (!['gnd', 'netlabel', 'nc'].includes(comp.type)) label = comp.ref;

    if (label) {
      const labelY = comp.type === 'battery' ? 0 : comp.rot === 90 || comp.rot === 270 ? -24 : -22;
      const labelX = comp.type === 'battery' ? 28 : 0;
      const anchor = comp.type === 'battery' ? 'start' : 'middle';
      if (comp.type === 'vcc') {
        g.appendChild(svgEl('text', { x: 0, y: -22, 'text-anchor': 'middle', class: 'es-st-complbl' }, label));
      } else {
        g.appendChild(svgEl('text', { x: labelX, y: labelY, 'text-anchor': anchor, class: 'es-st-complbl' }, label));
      }
    }

    // Pin dots for wiring clarity
    for (const pin of getPinWorldCoords(comp)) {
      if (comp.type === 'netlabel' || comp.type === 'nc') continue;
      g.appendChild(
        svgEl('circle', {
          cx: pin.x - comp.x,
          cy: pin.y - comp.y,
          r: 3.6,
          class: 'es-st-pin',
          'data-pin-key': pin.key,
        })
      );
    }

    return g;
  }

  function renderCanvas() {
    if (!svg) return;
    svg.innerHTML = '';

    // Defs: grid pattern
    const defs = svgEl('defs');
    const pattern = svgEl('pattern', {
      id: 'es-st-grid-pat',
      width: GRID,
      height: GRID,
      patternUnits: 'userSpaceOnUse',
    });
    pattern.appendChild(
      svgEl('path', {
        d: `M ${GRID} 0 L 0 0 0 ${GRID}`,
        fill: 'none',
        class: 'es-st-gridline',
      })
    );
    defs.appendChild(pattern);
    svg.appendChild(defs);

    // Drafting background + border
    svg.appendChild(svgEl('rect', { width: SHEET_W, height: SHEET_H, class: 'es-st-bg' }));
    svg.appendChild(svgEl('rect', { width: SHEET_W, height: SHEET_H, fill: 'url(#es-st-grid-pat)', style: 'pointer-events:none' }));
    svg.appendChild(
      svgEl('rect', {
        x: 6,
        y: 6,
        width: SHEET_W - 12,
        height: SHEET_H - 12,
        fill: 'none',
        class: 'es-st-frame',
      })
    );

    // Zone ticks (1..4, A..C)
    ['1', '2', '3', '4'].forEach((num, idx) => {
      svg.appendChild(svgEl('text', { x: 100 + idx * 200, y: 18, class: 'es-st-zone' }, num));
    });
    ['A', 'B', 'C'].forEach((ltr, idx) => {
      svg.appendChild(svgEl('text', { x: 14, y: 84 + idx * 155, class: 'es-st-zone' }, ltr));
    });

    const netById = new Map(state.netInfo.nets.map((n) => [n.id, n]));
    const activeWires = new Set(state.simulating ? state.sim.activeWireIds : []);

    // Wires
    const wireLayer = svgEl('g', { class: 'es-st-wires' });
    for (const w of state.schematic.wires) {
      const d = (w.points || [])
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`)
        .join(' ');
      const netId = state.netInfo.wireToNet[w.id];
      const net = netById.get(netId);
      const isSelected = state.selected?.kind === 'wire' && state.selected.id === w.id;
      const isNetHl = state.highlightedNetId && state.highlightedNetId === netId;
      const strokeOverride = state.showNets && net ? net.color : isNetHl ? 'var(--es-current)' : null;

      const wg = svgEl('g', {
        class: `es-st-wire-grp${isSelected ? ' is-selected' : ''}${isNetHl ? ' is-net-hl' : ''}`,
        'data-wire-id': w.id,
      });
      wg.appendChild(svgEl('path', { d, class: 'es-st-wire-hit' }));
      wg.appendChild(
        svgEl('path', {
          d,
          class: 'es-st-wire',
          style: strokeOverride ? `stroke:${strokeOverride}` : null,
        })
      );
      if (activeWires.has(w.id) && !state.sim.shortCircuit) {
        wg.appendChild(svgEl('path', { d, class: 'es-st-flow' }));
      }
      wireLayer.appendChild(wg);
    }
    svg.appendChild(wireLayer);

    // Junction dots (auto T-junctions + manual crossing dots)
    const dotLayer = svgEl('g', { class: 'es-st-dots' });
    const allDots = [
      ...state.netInfo.autoJunctions.map((j) => ({ ...j, manual: false })),
      ...(state.schematic.junctions || []).map((j) => ({ ...j, manual: true })),
    ];
    for (const j of allDots) {
      dotLayer.appendChild(
        svgEl('circle', {
          cx: j.x,
          cy: j.y,
          r: 4.5,
          class: j.manual ? 'es-st-dot is-manual' : 'es-st-dot',
        })
      );
    }

    // Crossing targets (always clickable in Junction mode)
    if (state.tool === 'junction') {
      for (const cr of state.netInfo.crossingPoints) {
        const tg = svgEl('g', {
          class: `es-st-crossing${cr.connected ? ' is-connected' : ''}`,
          'data-cross-x': cr.x,
          'data-cross-y': cr.y,
          role: 'button',
          tabindex: '0',
          'aria-label': `${cr.connected ? 'Remove' : 'Add'} junction dot at ${cr.x}, ${cr.y}`,
        });
        tg.appendChild(svgEl('circle', { cx: cr.x, cy: cr.y, r: 12 }));
        dotLayer.appendChild(tg);
      }
    }
    svg.appendChild(dotLayer);

    // Components
    const compLayer = svgEl('g', { class: 'es-st-comps' });
    for (const comp of state.schematic.components) {
      const isSelected = state.selected?.kind === 'comp' && state.selected.id === comp.id;
      const res = state.sim.compResults[comp.id];
      compLayer.appendChild(buildComponentGraphics(comp, res, isSelected));
    }
    svg.appendChild(compLayer);

    // Highlighted net pin halos
    if (state.highlightedNetId && netById.has(state.highlightedNetId)) {
      const net = netById.get(state.highlightedNetId);
      const hlLayer = svgEl('g', { class: 'es-st-nethl' });
      for (const pin of net.pins) {
        hlLayer.appendChild(
          svgEl('circle', {
            cx: pin.x,
            cy: pin.y,
            r: 8,
            fill: 'none',
            stroke: 'var(--es-current)',
            'stroke-width': 2.5,
          })
        );
      }
      svg.appendChild(hlLayer);
    }

    // Wire drawing preview
    if (state.tool === 'wire' && state.wireStart && state.wireCursor) {
      const pts = buildOrthogonalPath(state.wireStart, state.wireCursor, state.wireFlip);
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
      svg.appendChild(svgEl('path', { d, class: 'es-st-wire-preview' }));
      svg.appendChild(svgEl('circle', { cx: state.wireStart.x, cy: state.wireStart.y, r: 5, class: 'es-st-snap' }));
      svg.appendChild(svgEl('circle', { cx: state.wireCursor.x, cy: state.wireCursor.y, r: 5, class: 'es-st-snap' }));
    }
  }

  function renderHudAndToolbar() {
    if (hudTitle) hudTitle.textContent = state.schematic.title || 'Untitled Schematic';
    if (standardBtn) {
      standardBtn.textContent = `Std: ${state.standard}`;
      standardBtn.setAttribute('aria-pressed', String(state.standard === 'IEC'));
    }
    if (simBtn) {
      simBtn.textContent = state.simulating ? 'Simulate: On' : 'Simulate: Off';
      simBtn.setAttribute('aria-pressed', String(state.simulating));
    }
    if (netsBtn) {
      netsBtn.setAttribute('aria-pressed', String(state.showNets));
    }
    if (undoBtn) undoBtn.disabled = state.history.length === 0;
    if (redoBtn) redoBtn.disabled = state.future.length === 0;

    if (hudMetrics) {
      if (!state.simulating) {
        hudMetrics.textContent = `Paused · ${state.netInfo.nets.length} nets`;
      } else if (!state.sim.valid) {
        hudMetrics.textContent = state.sim.error;
      } else if (state.sim.shortCircuit) {
        hudMetrics.textContent = 'FAULT: Short circuit detected!';
      } else {
        hudMetrics.textContent = `I_total = ${formatCurrent(state.sim.totalCurrent)} · ${state.netInfo.nets.length} nets`;
      }
    }

    if (probeBadge) {
      if (state.probeTarget && state.simulating && state.sim.valid) {
        const v = state.sim.netVoltages[state.probeTarget.netId];
        probeBadge.hidden = false;
        probeBadge.textContent = `Probe (${state.probeTarget.label}): ${formatVoltage(v)}`;
      } else {
        probeBadge.hidden = true;
      }
    }

    if (ercBadge) {
      const errs = state.erc.filter((e) => e.severity === 'error').length;
      const warns = state.erc.filter((e) => e.severity === 'warn').length;
      if (errs > 0) {
        ercBadge.textContent = `${errs} err`;
        ercBadge.className = 'es-st-erc-pill is-error';
      } else if (warns > 0) {
        ercBadge.textContent = `${warns} warn`;
        ercBadge.className = 'es-st-erc-pill is-warn';
      } else {
        ercBadge.textContent = 'OK';
        ercBadge.className = 'es-st-erc-pill is-pass';
      }
    }
  }

  function renderInspectTab() {
    if (!inspectBody) return;
    inspectBody.innerHTML = '';

    // Always show Probe meter box if probed or probe tool active
    if (state.probeTarget || state.tool === 'probe') {
      const vText =
        state.probeTarget && state.simulating && state.sim.valid
          ? formatVoltage(state.sim.netVoltages[state.probeTarget.netId])
          : '—';
      const box = el('div', { className: 'es-st-meter' }, [
        el('div', { className: 'es-st-meter-lbl', textContent: state.probeTarget ? `DC Probe · ${state.probeTarget.label}` : 'DC Probe · Click a wire or pin' }),
        el('div', { className: 'es-st-meter-val', textContent: vText }),
      ]);
      inspectBody.appendChild(box);
    }

    if (!state.selected) {
      const summary = el('div', { className: 'es-st-empty' }, [
        el('p', { textContent: state.schematic.description || 'Select a component or wire on the sheet to edit its designator, value, or rotation.' }),
        el('ul', { className: 'es-st-keys' }, [
          el('li', {}, [el('kbd', { textContent: 'V' }), ' Select / Drag']),
          el('li', {}, [el('kbd', { textContent: 'W' }), ' Draw orthogonal wire']),
          el('li', {}, [el('kbd', { textContent: 'J' }), ' Toggle crossing dot']),
          el('li', {}, [el('kbd', { textContent: 'P' }), ' Voltage probe']),
          el('li', {}, [el('kbd', { textContent: 'R' }), ' Rotate selected']),
          el('li', {}, [el('kbd', { textContent: 'Del' }), ' Delete selected']),
        ]),
      ]);
      inspectBody.appendChild(summary);
      return;
    }

    if (state.selected.kind === 'wire') {
      const wire = state.schematic.wires.find((w) => w.id === state.selected.id);
      if (!wire) {
        state.selected = null;
        renderInspectTab();
        return;
      }
      const netId = state.netInfo.wireToNet[wire.id];
      const net = state.netInfo.nets.find((n) => n.id === netId);
      const vText =
        state.simulating && state.sim.valid && netId
          ? formatVoltage(state.sim.netVoltages[netId])
          : '—';
      const delBtn = el('button', { type: 'button', className: 'es-st-btn is-danger', textContent: 'Delete wire' });
      delBtn.addEventListener('click', () => deleteSelected());

      inspectBody.append(
        el('div', { className: 'es-st-prop-head' }, [
          el('strong', { textContent: `Wire ${wire.id}` }),
          el('span', { className: 'es-st-pill', textContent: net ? net.name : 'Isolated' }),
        ]),
        el('dl', { className: 'es-st-dl' }, [
          el('dt', { textContent: 'Node voltage' }),
          el('dd', { textContent: vText }),
          el('dt', { textContent: 'Vertices' }),
          el('dd', { textContent: String(wire.points.length) }),
        ]),
        el('div', { className: 'es-st-actions' }, [delBtn])
      );
      return;
    }

    const comp = state.schematic.components.find((c) => c.id === state.selected.id);
    if (!comp) {
      state.selected = null;
      renderInspectTab();
      return;
    }

    const def = COMPONENT_DEFS[comp.type];
    const head = el('div', { className: 'es-st-prop-head' }, [
      el('strong', { textContent: def.label }),
      el('span', { className: 'es-st-pill', textContent: comp.ref }),
    ]);
    inspectBody.appendChild(head);

    // Editable Ref
    if (!['gnd', 'netlabel', 'nc'].includes(comp.type)) {
      const refInput = el('input', { type: 'text', value: comp.ref, maxlength: 10, 'aria-label': 'Designator' });
      refInput.addEventListener('change', () => {
        const val = refInput.value.trim();
        if (!val) { refInput.value = comp.ref; return; }
        pushHistory();
        comp.ref = val;
        refresh();
      });
      inspectBody.appendChild(
        el('label', { className: 'es-st-field' }, [el('span', { textContent: 'Designator' }), refInput])
      );
    }

    // Value / Label / Color controls
    if (comp.type === 'resistor') {
      const valInput = el('input', {
        type: 'text',
        value: formatResistance(comp.value).replace(/\s*Ω$/, ''),
        'aria-label': 'Resistance value (e.g. 100, 1k, 10k)',
      });
      valInput.addEventListener('change', () => {
        pushHistory();
        comp.value = normalizeResistance(valInput.value);
        refresh();
      });
      inspectBody.appendChild(
        el('label', { className: 'es-st-field' }, [el('span', { textContent: 'Resistance (e.g. 220, 10k)' }), valInput])
      );
    } else if (comp.type === 'battery' || comp.type === 'vcc') {
      const vInput = el('input', {
        type: 'number',
        min: 1,
        max: 24,
        step: 0.5,
        value: comp.value,
        'aria-label': 'Voltage in volts',
      });
      vInput.addEventListener('change', () => {
        const n = Math.max(1, Math.min(24, Number(vInput.value) || 3));
        pushHistory();
        comp.value = n;
        if (comp.type === 'vcc' && /^\+\d/.test(comp.label || '')) {
          comp.label = `+${n} V`;
        }
        refresh();
      });
      inspectBody.appendChild(
        el('label', { className: 'es-st-field' }, [el('span', { textContent: 'Voltage (V)' }), vInput])
      );
    }
    if (comp.type === 'vcc' || comp.type === 'netlabel') {
      const lblInput = el('input', {
        type: 'text',
        maxlength: 12,
        value: comp.label || (comp.type === 'vcc' ? '+5 V' : 'SENSE'),
        'aria-label': 'Net label name',
      });
      lblInput.addEventListener('change', () => {
        const txt = lblInput.value.trim();
        if (!txt) return;
        pushHistory();
        comp.label = comp.type === 'netlabel' ? txt.toUpperCase() : txt;
        refresh();
      });
      inspectBody.appendChild(
        el('label', { className: 'es-st-field' }, [el('span', { textContent: 'Net Name' }), lblInput])
      );
    }
    if (comp.type === 'led') {
      const sel = el('select', { 'aria-label': 'LED color' }, Object.entries(LED_COLORS).map(([k, info]) =>
        el('option', { value: k, textContent: `${info.label} (Vf ≈ ${info.vf} V)` })
      ));
      sel.value = comp.color || 'red';
      sel.addEventListener('change', () => {
        pushHistory();
        comp.color = sel.value;
        comp.value = LED_COLORS[sel.value].vf;
        refresh();
      });
      inspectBody.appendChild(
        el('label', { className: 'es-st-field' }, [el('span', { textContent: 'LED Color' }), sel])
      );
    }

    // Switch toggle
    if (comp.type === 'switch') {
      const swBtn = el('button', {
        type: 'button',
        className: 'es-st-btn is-primary',
        textContent: comp.closed ? 'Open switch' : 'Close switch',
      });
      swBtn.addEventListener('click', () => {
        pushHistory();
        comp.closed = !comp.closed;
        refresh();
      });
      inspectBody.appendChild(swBtn);
    }

    // Action buttons
    const rotBtn = el('button', { type: 'button', className: 'es-st-btn', textContent: 'Rotate 90°' });
    rotBtn.addEventListener('click', () => rotateSelected());
    const delBtn = el('button', { type: 'button', className: 'es-st-btn is-danger', textContent: 'Delete' });
    delBtn.addEventListener('click', () => deleteSelected());
    inspectBody.appendChild(el('div', { className: 'es-st-actions' }, [rotBtn, delBtn]));

    // Live simulation telemetry for selected component
    const res = state.sim.compResults[comp.id];
    if (state.simulating && state.sim.valid && res) {
      const dl = el('dl', { className: 'es-st-dl' });
      if (comp.type === 'npn') {
        dl.append(
          el('dt', { textContent: 'Region' }),
          el('dd', { textContent: res.state.toUpperCase() }),
          el('dt', { textContent: 'V_BE / V_CE' }),
          el('dd', { textContent: `${formatVoltage(res.vBE)} / ${formatVoltage(res.voltage)}` }),
          el('dt', { textContent: 'I_B / I_C' }),
          el('dd', { textContent: `${formatCurrent(res.ib)} / ${formatCurrent(res.current)}` })
        );
      } else {
        dl.append(
          el('dt', { textContent: 'Voltage drop' }),
          el('dd', { textContent: formatVoltage(res.voltage) }),
          el('dt', { textContent: 'Current' }),
          el('dd', { textContent: formatCurrent(res.current) }),
          el('dt', { textContent: 'State' }),
          el('dd', { textContent: String(res.state).toUpperCase() })
        );
      }
      inspectBody.appendChild(dl);
    }
  }

  function renderNetsAndErcTab() {
    if (!netsBody) return;
    netsBody.innerHTML = '';

    const ercTitle = el('h3', { className: 'es-st-subhead', textContent: 'Electrical Rules Check (ERC)' });
    const ercList = el('ul', { className: 'es-st-erc-list' });
    for (const item of state.erc) {
      ercList.appendChild(
        el('li', { className: `is-${item.severity}` }, [
          el('span', { className: 'es-st-erc-tag', textContent: item.severity.toUpperCase() }),
          el('span', { textContent: item.message }),
        ])
      );
    }
    netsBody.append(ercTitle, ercList);

    const netTitle = el('h3', { className: 'es-st-subhead', textContent: 'Netlist (click to highlight)' });
    const netList = el('ul', { className: 'es-st-netlist' });
    const entries = generateNetlist(state.schematic, state.netInfo);
    if (!entries.length) {
      netList.appendChild(el('li', { className: 'es-st-muted', textContent: 'No connected nets yet.' }));
    } else {
      for (const net of entries) {
        const vText =
          state.simulating && state.sim.valid
            ? formatVoltage(state.sim.netVoltages[net.id])
            : '';
        const btn = el('button', {
          type: 'button',
          className: `es-st-net-btn${state.highlightedNetId === net.id ? ' is-active' : ''}`,
        }, [
          el('span', { className: 'es-st-swatch', style: `background:${net.color}` }),
          el('strong', { textContent: net.name }),
          el('span', { className: 'es-st-net-v', textContent: vText }),
          el('small', { textContent: net.nodes.join(', ') }),
        ]);
        btn.addEventListener('click', () => {
          state.highlightedNetId = state.highlightedNetId === net.id ? null : net.id;
          render();
        });
        netList.appendChild(el('li', {}, [btn]));
      }
    }
    netsBody.append(netTitle, netList);
  }

  function renderBomTab() {
    if (!bomBody) return;
    bomBody.innerHTML = '';

    const bom = generateBOM(state.schematic);
    const title = el('h3', { className: 'es-st-subhead', textContent: 'Bill of Materials' });
    bomBody.appendChild(title);

    if (!bom.length) {
      bomBody.appendChild(el('p', { className: 'es-st-muted', textContent: 'No components on the sheet yet.' }));
    } else {
      const table = el('table', { className: 'es-st-bom-table' });
      const thead = el('thead', {}, [
        el('tr', {}, [
          el('th', { textContent: 'Qty' }),
          el('th', { textContent: 'Part' }),
          el('th', { textContent: 'Value' }),
          el('th', { textContent: 'Refs' }),
        ]),
      ]);
      const tbody = el('tbody');
      for (const row of bom) {
        tbody.appendChild(
          el('tr', {}, [
            el('td', { textContent: String(row.qty) }),
            el('td', { textContent: row.type }),
            el('td', { textContent: row.value }),
            el('td', { textContent: row.refs.join(', ') }),
          ])
        );
      }
      table.append(thead, tbody);
      bomBody.appendChild(table);
    }

    const svgBtn = el('button', { type: 'button', className: 'es-st-btn', textContent: 'Export SVG' });
    svgBtn.addEventListener('click', () => {
      const markup = exportSchematicSVG(state.schematic, { standard: state.standard });
      downloadBlob(markup, 'image/svg+xml', `${state.presetId || 'schematic'}.svg`);
      setStatus('Exported schematic SVG.');
    });

    const jsonBtn = el('button', { type: 'button', className: 'es-st-btn', textContent: 'Save JSON' });
    jsonBtn.addEventListener('click', () => {
      const text = serializeSchematic(state.schematic);
      downloadBlob(text, 'application/json', `${state.presetId || 'schematic'}.schematic.json`);
      setStatus('Saved schematic JSON file.');
    });

    const openBtn = el('button', { type: 'button', className: 'es-st-btn', textContent: 'Open JSON' });
    openBtn.addEventListener('click', () => fileInput?.click());

    bomBody.appendChild(el('div', { className: 'es-st-export-actions' }, [svgBtn, jsonBtn, openBtn]));
  }

  function downloadBlob(text, mime, filename) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function render() {
    renderCanvas();
    renderHudAndToolbar();
    renderInspectTab();
    renderNetsAndErcTab();
    renderBomTab();
  }

  function refresh() {
    recompute();
    render();
  }

  function loadPreset(presetId) {
    if (!PRESETS[presetId]) return;
    pushHistory();
    state.presetId = presetId;
    state.schematic = clonePreset(presetId);
    state.selected = null;
    state.highlightedNetId = null;
    state.probeTarget = null;
    state.wireStart = null;
    state.wireCursor = null;
    state.simulating = true;
    if (presetSelect) presetSelect.value = presetId;
    refresh();
    setStatus(`Loaded "${state.schematic.title}".`);
  }

  function addComponent(type) {
    const def = COMPONENT_DEFS[type];
    if (!def) return;
    pushHistory();
    const count = state.schematic.components.length;
    const x = snapToGrid(160 + (count % 5) * 120);
    const y = snapToGrid(140 + (Math.floor(count / 5) % 3) * 100);
    const comp = {
      id: nextIdForPrefix(state.schematic.components, 'c'),
      type,
      ref: nextRefForType(state.schematic.components, type),
      x,
      y,
      rot: 0,
      value: def.defaultValue,
    };
    if (def.defaultLabel) comp.label = def.defaultLabel;
    if (def.defaultColor) comp.color = def.defaultColor;
    if (type === 'switch') comp.closed = false;

    state.schematic.components.push(comp);
    state.selected = { kind: 'comp', id: comp.id };
    setInspectorTab('inspect');
    refresh();
    setStatus(`Added ${def.label} (${comp.ref}). Drag to position or wire its pins.`);
  }

  function rotateSelected() {
    if (state.selected?.kind !== 'comp') return;
    const comp = state.schematic.components.find((c) => c.id === state.selected.id);
    if (!comp) return;
    pushHistory();
    comp.rot = ((comp.rot || 0) + 90) % 360;
    refresh();
    setStatus(`Rotated ${comp.ref} to ${comp.rot}°.`);
  }

  function deleteSelected() {
    if (!state.selected) return;
    pushHistory();
    if (state.selected.kind === 'comp') {
      state.schematic.components = state.schematic.components.filter((c) => c.id !== state.selected.id);
    } else if (state.selected.kind === 'wire') {
      state.schematic.wires = state.schematic.wires.filter((w) => w.id !== state.selected.id);
    }
    state.selected = null;
    refresh();
    setStatus('Selection deleted.');
  }

  function undo() {
    if (!state.history.length) return;
    state.future.push(snapshot());
    state.schematic = JSON.parse(state.history.pop());
    state.selected = null;
    state.wireStart = null;
    refresh();
    setStatus('Undid last edit.');
  }

  function redo() {
    if (!state.future.length) return;
    state.history.push(snapshot());
    state.schematic = JSON.parse(state.future.pop());
    state.selected = null;
    state.wireStart = null;
    refresh();
    setStatus('Redid edit.');
  }

  // Bind toolbar & palette
  presetSelect?.addEventListener('change', () => loadPreset(presetSelect.value));
  standardBtn?.addEventListener('click', () => {
    state.standard = state.standard === 'ANSI' ? 'IEC' : 'ANSI';
    render();
    setStatus(`Switched resistor symbol standard to ${state.standard}.`);
  });
  simBtn?.addEventListener('click', () => {
    state.simulating = !state.simulating;
    render();
    setStatus(state.simulating ? 'DC simulation enabled.' : 'DC simulation paused.');
  });
  netsBtn?.addEventListener('click', () => {
    state.showNets = !state.showNets;
    render();
    setStatus(state.showNets ? 'Color-coding distinct electrical nets.' : 'Using standard monochrome drafting ink.');
  });
  undoBtn?.addEventListener('click', undo);
  redoBtn?.addEventListener('click', redo);
  clearBtn?.addEventListener('click', () => loadPreset('blank'));

  toolButtons.forEach((btn) => {
    btn.addEventListener('click', () => setTool(btn.dataset.studioTool));
  });
  paletteButtons.forEach((btn) => {
    btn.addEventListener('click', () => addComponent(btn.dataset.studioAdd));
  });

  // Inspector tabs
  inspTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setInspectorTab(tab.dataset.inspTab));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + inspTabs.length) % inspTabs.length;
      inspTabs[nextIdx].focus();
      setInspectorTab(inspTabs[nextIdx].dataset.inspTab);
    });
  });

  // File import
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSchematic(text);
      pushHistory();
      state.schematic = parsed;
      state.selected = null;
      refresh();
      setStatus(`Opened "${parsed.title}".`);
    } catch (err) {
      setStatus(`Could not open file: ${err.message}`);
    }
  });

  // Canvas interactions
  svg.addEventListener('pointerdown', (evt) => {
    if (evt.button !== 0) return;
    const pt = getSvgPoint(evt);

    if (state.tool === 'junction') {
      const crossNode = evt.target.closest('[data-cross-x]');
      if (!crossNode) return;
      const cx = Number(crossNode.dataset.crossX);
      const cy = Number(crossNode.dataset.crossY);
      pushHistory();
      const idx = (state.schematic.junctions || []).findIndex((j) => j.x === cx && j.y === cy);
      if (idx >= 0) {
        state.schematic.junctions.splice(idx, 1);
        setStatus(`Removed junction dot at (${cx}, ${cy}) — crossing wires are now isolated.`);
      } else {
        state.schematic.junctions.push({ x: cx, y: cy });
        setStatus(`Added junction dot at (${cx}, ${cy}) — crossing wires are now joined.`);
      }
      refresh();
      return;
    }

    if (state.tool === 'probe') {
      const wireNode = evt.target.closest('[data-wire-id]');
      const compNode = evt.target.closest('[data-comp-id]');
      let netId = null;
      let label = '';
      if (wireNode) {
        const wid = wireNode.dataset.wireId;
        netId = state.netInfo.wireToNet[wid];
        const net = state.netInfo.nets.find((n) => n.id === netId);
        label = net ? net.name : wid;
      } else if (compNode) {
        const comp = state.schematic.components.find((c) => c.id === compNode.dataset.compId);
        if (comp) {
          const pin = findNearestPin(pt, 50);
          const targetPin = pin && pin.compId === comp.id ? pin : getPinWorldCoords(comp)[0];
          if (targetPin) {
            netId = state.netInfo.pinToNet[targetPin.key];
            label = `${comp.ref}.${targetPin.pinId}`;
          }
        }
      }
      if (netId) {
        state.probeTarget = {
          label,
          netId,
          voltage: state.sim.netVoltages[netId],
        };
        state.highlightedNetId = netId;
        setInspectorTab('inspect');
        render();
        setStatus(`Probed ${label}: ${state.simulating && state.sim.valid ? formatVoltage(state.sim.netVoltages[netId]) : 'simulation paused'}`);
      } else {
        setStatus('Click a wire or component terminal to probe its voltage.');
      }
      return;
    }

    if (state.tool === 'wire') {
      const nearPin = findNearestPin(pt, 20);
      const snapPt = nearPin ? { x: nearPin.x, y: nearPin.y } : pt;
      if (!state.wireStart) {
        state.wireStart = snapPt;
        state.wireCursor = snapPt;
        renderCanvas();
        setStatus('Move to destination pin or wire and click to finish (Tab flips bend).');
      } else {
        const pts = simplifyPoints(buildOrthogonalPath(state.wireStart, snapPt, state.wireFlip));
        if (pts.length >= 2 && (pts[0].x !== pts[pts.length - 1].x || pts[0].y !== pts[pts.length - 1].y)) {
          pushHistory();
          state.schematic.wires.push({
            id: nextIdForPrefix(state.schematic.wires, 'w'),
            points: pts,
          });
          state.wireStart = null;
          state.wireCursor = null;
          refresh();
          setStatus('Wire placed.');
        } else {
          state.wireStart = null;
          state.wireCursor = null;
          renderCanvas();
        }
      }
      return;
    }

    // Select tool
    const compNode = evt.target.closest('[data-comp-id]');
    const wireNode = evt.target.closest('[data-wire-id]');
    if (compNode) {
      const comp = state.schematic.components.find((c) => c.id === compNode.dataset.compId);
      if (!comp) return;
      state.selected = { kind: 'comp', id: comp.id };
      state.highlightedNetId = null;
      const pinCoords = getPinWorldCoords(comp).map((p) => pointKey(p.x, p.y));
      state.drag = {
        comp,
        startMouse: pt,
        origX: comp.x,
        origY: comp.y,
        moved: false,
        snap: snapshot(),
        attachedPts: [],
      };
      // Track wire endpoints touching this component's pins so dragging moves them together
      for (const w of state.schematic.wires) {
        for (const wp of w.points) {
          if (pinCoords.includes(pointKey(wp.x, wp.y))) {
            state.drag.attachedPts.push({ wp, origX: wp.x, origY: wp.y });
          }
        }
      }
      svg.setPointerCapture(evt.pointerId);
      render();
    } else if (wireNode) {
      state.selected = { kind: 'wire', id: wireNode.dataset.wireId };
      state.highlightedNetId = null;
      render();
    } else {
      state.selected = null;
      state.highlightedNetId = null;
      render();
    }
  });

  svg.addEventListener('pointermove', (evt) => {
    const pt = getSvgPoint(evt);
    if (state.tool === 'wire' && state.wireStart) {
      const nearPin = findNearestPin(pt, 18);
      state.wireCursor = nearPin ? { x: nearPin.x, y: nearPin.y } : pt;
      renderCanvas();
      return;
    }
    if (!state.drag) return;
    const dx = pt.x - state.drag.startMouse.x;
    const dy = pt.y - state.drag.startMouse.y;
    if (dx === 0 && dy === 0 && !state.drag.moved) return;
    state.drag.moved = true;
    const nx = snapToGrid(clampCoord(state.drag.origX + dx, 40, SHEET_W - 40));
    const ny = snapToGrid(clampCoord(state.drag.origY + dy, 40, SHEET_H - 40));
    const appliedDx = nx - state.drag.origX;
    const appliedDy = ny - state.drag.origY;
    state.drag.comp.x = nx;
    state.drag.comp.y = ny;
    for (const item of state.drag.attachedPts) {
      item.wp.x = item.origX + appliedDx;
      item.wp.y = item.origY + appliedDy;
    }
    refresh();
  });

  svg.addEventListener('pointerup', () => {
    if (!state.drag) return;
    const drag = state.drag;
    state.drag = null;
    if (drag.moved) {
      pushHistory(drag.snap);
      refresh();
      setStatus(`Moved ${drag.comp.ref}.`);
    } else if (drag.comp.type === 'switch') {
      // Quick click on a switch flips it live!
      pushHistory(drag.snap);
      drag.comp.closed = !drag.comp.closed;
      refresh();
      setStatus(`${drag.comp.ref} is now ${drag.comp.closed ? 'CLOSED' : 'OPEN'}.`);
    }
  });

  svg.addEventListener('pointercancel', () => {
    state.drag = null;
  });

  svg.addEventListener('keydown', (evt) => {
    if (evt.key !== 'Enter' && evt.key !== ' ') return;
    const crossNode = evt.target.closest('[data-cross-x]');
    if (crossNode && state.tool === 'junction') {
      evt.preventDefault();
      const cx = Number(crossNode.dataset.crossX);
      const cy = Number(crossNode.dataset.crossY);
      pushHistory();
      const idx = (state.schematic.junctions || []).findIndex((j) => j.x === cx && j.y === cy);
      if (idx >= 0) state.schematic.junctions.splice(idx, 1);
      else state.schematic.junctions.push({ x: cx, y: cy });
      refresh();
      return;
    }
    const compNode = evt.target.closest('[data-comp-id]');
    if (compNode) {
      evt.preventDefault();
      const comp = state.schematic.components.find((c) => c.id === compNode.dataset.compId);
      if (!comp) return;
      state.selected = { kind: 'comp', id: comp.id };
      if (comp.type === 'switch') {
        pushHistory();
        comp.closed = !comp.closed;
        refresh();
        setStatus(`${comp.ref} is now ${comp.closed ? 'CLOSED' : 'OPEN'}.`);
      } else {
        render();
      }
    }
  });

  // Keyboard shortcuts scoped to studio
  root.addEventListener('keydown', (evt) => {
    if (evt.target.matches('input, select, textarea')) return;
    const k = evt.key.toLowerCase();
    if ((evt.ctrlKey || evt.metaKey) && k === 'z') {
      evt.preventDefault();
      if (evt.shiftKey) redo(); else undo();
      return;
    }
    if ((evt.ctrlKey || evt.metaKey) && k === 'y') {
      evt.preventDefault();
      redo();
      return;
    }
    if (evt.key === 'Escape') {
      if (state.wireStart) {
        evt.preventDefault();
        state.wireStart = null;
        state.wireCursor = null;
        renderCanvas();
        setStatus('Wire canceled.');
      }
      return;
    }
    if (evt.key === 'Tab' && state.tool === 'wire' && state.wireStart) {
      evt.preventDefault();
      state.wireFlip = !state.wireFlip;
      renderCanvas();
      return;
    }
    if (k === 'v') { evt.preventDefault(); setTool('select'); }
    else if (k === 'w') { evt.preventDefault(); setTool('wire'); }
    else if (k === 'j') { evt.preventDefault(); setTool('junction'); }
    else if (k === 'p') { evt.preventDefault(); setTool('probe'); }
    else if (k === 'r' && state.selected?.kind === 'comp') { evt.preventDefault(); rotateSelected(); }
    else if ((evt.key === 'Delete' || evt.key === 'Backspace') && state.selected) {
      evt.preventDefault();
      deleteSelected();
    }
  });

  // Open in Studio buttons from the 14-project library
  document.addEventListener('click', (evt) => {
    const btn = evt.target.closest('[data-open-preset]');
    if (!btn) return;
    const presetId = LIBRARY_TO_PRESET[btn.dataset.openPreset] || btn.dataset.openPreset;
    if (!PRESETS[presetId]) return;
    loadPreset(presetId);
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.addEventListener('creation-app-resize', () => renderCanvas());

  recompute();
  setTool('select');
  setInspectorTab('inspect');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountStudio);
} else {
  mountStudio();
}
