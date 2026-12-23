/**
 * Electronic Schematics Studio UI Controller
 * Mounts on #es-studio and connects interactive SVG drafting, wiring,
 * junction-dot toggling, DC/transistor simulation, multimeter probing,
 * ERC/Netlist/BOM inspector tabs, and library preset loading.
 */
import { bindSheetPinch } from './sheet-pinch.mjs';
import { mountBench } from './schematic-bench.js';
import {
  COMPONENT_DEFS,
  GRID,
  LED_COLORS,
  LIBRARY_TO_PRESET,
  PRESETS,
  PRESET_ORDER,
  SHEET_H,
  SHEET_W,
  sheetBounds,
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

  const bench = mountBench(state, svg, () => {
    recompute();
    render();
  });
  function recompute() {
    state.netInfo = extractNets(state.schematic);
    state.sim = bench.solve();
    state.erc = runERC(state.schematic, state.netInfo, state.sim);
  }

  function setTool(tool) {
    cancelPlacement();
    state.tool = tool;
    state.wireStart = null;
    state.wireFlip = false;
    state.wireCursor = null;
    toolButtons.forEach((btn) => {
      const active = btn.dataset.studioTool === tool;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
    });
    svg.dataset.tool = tool;
    if (tool !== 'probe' && !root.querySelector('#es-insp-bench').hidden) setInspectorTab('inspect');
    if (tool === 'wire') {
      setStatus('Wire tool: click a pin or grid point to start, B flips corner, Esc cancels.');
    } else if (tool === 'junction') {
      setStatus('Junction tool: click any highlighted 4-way wire crossing to toggle a dot.');
    } else if (tool === 'probe') {
      if (root.querySelector('.es-studio-inspector').hidden) root.querySelector('#es-inspector-toggle').click();
      setInspectorTab('bench');
      root.querySelector('.es-studio-inspector').dispatchEvent(new CustomEvent('workspace:reveal', { bubbles:true }));
      state.selected = null;
      setStatus('Bench · Drag + and − to pins, click a wire or choose terminals in the panel.');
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
    // Account for both SVG letterboxing and the scrollable zoom viewport.
    const { x, y } = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return {
      x: snapToGrid(x),
      y: snapToGrid(y),
    };
  }

  // Rank elbow and dogleg routes by component clearance, then by length.
  function routeWire(a, b) {

    const choices = [buildOrthogonalPath(a,b), buildOrthogonalPath(a,b,true)];
    for (const offset of [0, -60, 60]) {
      const x = snapToGrid((a.x + b.x) / 2) + offset;
      const y = snapToGrid((a.y + b.y) / 2) + offset;
      choices.push([a, { x, y:a.y }, { x, y:b.y }, b], [a, { x:a.x, y }, { x:b.x, y }, b]);
    }
    function score(path) {
      let cost = path.length * GRID;
      for (let i = 1; i < path.length; i++) {
        const start = path[i-1], end = path[i];
        cost += Math.abs(end.x - start.x) + Math.abs(end.y - start.y);
        for (const part of state.schematic.components) {
          if (['netlabel','nc','vcc','gnd'].includes(part.type)) continue;
          if (part.x > Math.min(start.x,end.x) - 19 && part.x < Math.max(start.x,end.x) + 19 &&
              part.y > Math.min(start.y,end.y) - 19 && part.y < Math.max(start.y,end.y) + 19) cost += 10000;
        }
      }
      return cost;
    }
    const best = choices.map(simplifyPoints).map(path => ({ path, cost: score(path) }))
      .sort((a,b) => a.cost - b.cost)[0].path;
    if (!state.wireFlip || best.length < 3) return best;
    return buildOrthogonalPath(a, b, best[1].y === a.y);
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
    const focused = document.activeElement;
    const key = svg.contains(focused) && focused !== svg ? focused.dataset : null;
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

    // Original page outline within the larger drafting plane.
    svg.appendChild(svgEl('rect', { ...gridArea(), class: 'es-st-bg' }));
    svg.appendChild(svgEl('rect', { ...gridArea(), fill: 'url(#es-st-grid-pat)', style: 'pointer-events:none' }));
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
        tabindex: 0, role: 'button', 'aria-label': 'Wire ' + w.id + ', ' + (net?.name || 'unassigned'),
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
      const isSelected = selectedIds.has(comp.id);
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
      const pts = routeWire(state.wireStart, state.wireCursor);
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
      svg.appendChild(svgEl('path', { d, class: 'es-st-wire-preview' }));
      svg.appendChild(svgEl('circle', { cx: state.wireStart.x, cy: state.wireStart.y, r: 5, class: 'es-st-snap' }));
      svg.appendChild(svgEl('circle', { cx: state.wireCursor.x, cy: state.wireCursor.y, r: 5, class: 'es-st-snap' }));
    }
    if (placement) previewAt(placement);
    bench.mark();
    if (key) {
      const target = Array.from(svg.querySelectorAll('[tabindex]')).find(({ dataset: item }) =>
        (key.compId && item.compId === key.compId) || (key.wireId && item.wireId === key.wireId) ||
        (key.crossX && item.crossX === key.crossX && item.crossY === key.crossY));
      (target || toolButtons.find(btn => btn.dataset.studioTool === state.tool)).focus({ preventScroll: true });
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

    if (bench.powered() && hudMetrics) hudMetrics.textContent += state.sim.limited ? ' · PSU limit' : ' · PSU on';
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

  }

  const saveButton = root.querySelector('#es-save');
  saveButton.onclick = () => {
    downloadBlob(serializeSchematic(state.schematic), 'application/json', 'project.schematic.json');
    setStatus('Schematic JSON download requested.');
  };
  root.querySelector('#es-open').onclick = () => fileInput.click();
  root.querySelector('#es-export').onclick = () => {
    downloadBlob(exportSchematicSVG(state.schematic, { standard: state.standard }), 'image/svg+xml', 'project.svg');
    setStatus('SVG download requested.');
  };
  root.querySelector('#es-help').onclick = () => root.querySelector('#es-keys').showModal();
  // Reuse the drafting symbols so pin locations and standards match the sheet.
  function symbolPreview(part) {
    const group = buildComponentGraphics(part, null, false);
    for (const attr of ['role', 'tabindex', 'data-comp-id', 'aria-label']) group.removeAttribute(attr);
    group.setAttribute('aria-hidden', 'true');
    group.style.pointerEvents = 'none';
    return group;
  }

  const catalog = {
    battery: ['Power', '3 V · Supplies DC voltage.', 'battery'],
    vcc: ['Power', '+5 V · Marks a supply rail.'],
    gnd: ['Power', '0 V · Reference for voltage readings.'],
    resistor: ['Passive', '100 Ω · Limits current.', 'resistor'],
    capacitor: ['Passive', '100 nF · Open at steady DC.', 'capacitor'],
    diode: ['Semiconductors', '0.7 V · Conducts forward.', 'diode'],
    led: ['Semiconductors', 'Red · 2 V forward drop. Emits light.', 'led'],
    npn: ['Semiconductors', '2N3904 · Base controls collector current.', 'transistor'],
    switch: ['Switches', 'Normally open · Click to close.', 'switch'],
    netlabel: ['Connections', 'SENSE · Matching labels connect.'],
    nc: ['Connections', 'Marks an intentionally unused pin.'],
  };
  const search = root.querySelector('#es-search');
  const family = root.querySelector('#es-family');
  const real = root.querySelector('#es-real');
  const spec = root.querySelector('#es-spec');
  function filterParts() {
    let count = 0;
    for (const button of paletteButtons) {
      const type = button.dataset.studioAdd;
      const [category, info] = catalog[type];
      button.hidden = (family.selectedIndex > 0 && category !== family.value) ||
        ![type, COMPONENT_DEFS[type].label, category, info].join(' ').toLowerCase().includes(search.value.trim().toLowerCase());
      if (!button.hidden) count++;
    }
    spec.textContent = count ? 'Select a part, then tap the grid.' : 'No matches. Try All components.';
    cancelPlacement();
  }
  search.oninput = family.onchange = filterParts;
  real.onclick = () => {
    real.setAttribute('aria-pressed', String(real.getAttribute('aria-pressed') !== 'true'));
    renderPalette();
  };
  function renderPalette() {
    for (const button of paletteButtons) {
      const type = button.dataset.studioAdd;
      const label = COMPONENT_DEFS[type].label;
      const bounds = { netlabel: '-5 -25 80 50', nc: '-20 -20 40 40', gnd: '-30 -30 60 60', vcc: '-30 -30 60 60', battery: '-48 -48 96 96', npn: '-50 -50 100 100' };
      const icon = svgEl('svg', { viewBox: bounds[type] || '-50 -34 100 68', 'aria-hidden': 'true' });
      const group = symbolPreview(makeComponent(type, 0, 0));
      group.querySelector('.es-st-complbl')?.remove();
      icon.append(group);
      const [, info, image] = catalog[type];
      const physical = real.getAttribute('aria-pressed') === 'true' && image;
      const picture = physical ? el('img', { alt: '', src: '../../../assets/images/lessons/electronic-schematics/physical-' + image + '.svg' }) : icon;
      button.replaceChildren(picture, label);
      button.onfocus = button.onmouseenter = () => { spec.textContent = info; };
      button.setAttribute('aria-description', info);
      button.draggable = true;
      button.title = label + ' · ' + info;
      button.setAttribute('aria-label', 'Place ' + label);
      button.setAttribute('aria-pressed', String(placement?.type === type));
    }
  }

  let placement = null;
  function cancelPlacement() {
    if (!placement) return;
    placement = null;
    svg.querySelector('.es-placement')?.remove();
    svg.classList.remove('is-placing');
    paletteButtons.forEach(btn => btn.setAttribute('aria-pressed', 'false'));
  }

  function previewAt({ x, y }) {
    placement.x = x;
    placement.y = y;
    let ghost = svg.querySelector('.es-placement');
    if (!ghost) {
      ghost = symbolPreview(placement);
      ghost.classList.add('es-placement');
      svg.append(ghost);
    }
    ghost.setAttribute('transform', 'translate(' + placement.x + ' ' + placement.y + ')');
  }

  function choosePart(btn) {
    setTool('select');
    const type = btn.dataset.studioAdd;
    placement = makeComponent(type, SHEET_W / 2, SHEET_H / 2);
    btn.setAttribute('aria-pressed', 'true');
    svg.classList.add('is-placing');
    const rect = svg.parentElement.getBoundingClientRect();
    previewAt(rect.width ? getSvgPoint({ clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }) : placement);
    setStatus(COMPONENT_DEFS[type].label + ' · Click to place or use arrows and Enter. R rotates. Esc cancels.');
  }
  renderPalette();

  // Measure above the grid so wrapping and fullscreen changes leave room for the status bar.
  if (window.ResizeObserver) {
    const grid = root.querySelector('.es-studio-grid');
    const fitSheet = () => {
      const top = grid.getBoundingClientRect().top;
      const expanded = root.matches(':fullscreen, .creation-app-expanded');
      // The lesson may scroll in its own panel; without that the sheet grew by however far down you were.
      const panel = root.closest('.ll-sim');
      const offset = expanded ? top : top + window.scrollY + (panel ? panel.scrollTop : 0);
      grid.style.height = window.innerWidth > 860
        ? Math.max(320, window.innerHeight - offset - 12) + 'px' : '';
    };
    const observer = new ResizeObserver(fitSheet);
    root.querySelectorAll('.es-studio-head, .es-studio-toolbar')
      .forEach(row => observer.observe(row));
    window.addEventListener('resize', fitSheet);
    document.addEventListener('creation-app-resize', fitSheet);
    window.addEventListener('load', fitSheet);
    fitSheet();
  }

  let zoom = 1, cx = 400, cy = 240, pan = null;
  function gridArea() {
    return { x: cx - 5000 / zoom, y: cy - 5000 / zoom, width: 10000 / zoom, height: 10000 / zoom };
  }
  function setZoom(next, anchor, destination = anchor) {
    const previous = zoom;
    zoom = Math.max(.001, Math.min(6, next));
    if (anchor) {
      cx = anchor.x - (destination.x - cx) * previous / zoom;
      cy = anchor.y - (destination.y - cy) * previous / zoom;
    }
    svg.setAttribute('viewBox', [cx - 400 / zoom, cy - 240 / zoom, 800 / zoom, 480 / zoom].join(' '));
    svg.querySelectorAll(':scope > rect').forEach(rect => {
      if (!rect.classList.contains('es-st-frame')) {
        for (const [k,v] of Object.entries(gridArea())) rect.setAttribute(k, v);
      }
    });
    root.querySelector('#es-scale').textContent = Math.round(zoom * 1000) / 10 + '%';
    root.querySelector('#es-minus').disabled = zoom <= .001;
    root.querySelector('#es-plus').disabled = zoom >= 6;
  }
  function fitDrawing() {
    const b = sheetBounds(state.schematic);
    cx = b.left + b.width / 2;
    cy = b.top + b.height / 2;
    setZoom(Math.min(800 / b.width, 480 / b.height));
  }
  root.querySelector('#es-minus').onclick = () => setZoom(zoom / 1.25);
  root.querySelector('#es-plus').onclick = () => setZoom(zoom * 1.25);
  root.querySelector('#es-fit').onclick = fitDrawing;
  svg.addEventListener('wheel', evt => {
    if (evt.ctrlKey || evt.metaKey || state.drag) return;
    evt.preventDefault();
    const anchor = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(svg.getScreenCTM().inverse());
    setZoom(zoom * (evt.deltaY < 0 ? 1.12 : 1 / 1.12), anchor);
  }, { passive: false });
  function endPan() {
    pan = null;
    svg.classList.remove('es-panning');
  }
  svg.addEventListener('lostpointercapture', () => {
    endPan();
    if (movingLead) {
      movingLead = null;
      bench.mark();
    }
  });

  const grid = root.querySelector('.es-studio-grid');
  for (const [name, side] of [['parts', 1], ['inspector', -1]]) {
    const button = root.querySelector('#es-' + name + '-toggle');
    const panel = root.querySelector(name === 'parts' ? '.es-studio-palette' : '.es-studio-inspector');
    panel.id = 'es-' + name + '-panel';
    button.setAttribute('aria-controls', panel.id);
    button.onclick = () => {
      panel.hidden = !panel.hidden;
      grid.classList.toggle('hide-' + name, panel.hidden);
      button.setAttribute('aria-expanded', String(!panel.hidden));
    };
    const handle = el('div', { className: 'es-split es-split-' + name });
    handle.tabIndex = 0;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', 'Resize ' + name);
    handle.setAttribute('aria-orientation', 'vertical');
    grid.append(handle);
    const min = side === 1 ? 168 : 228;
    const max = min + 116;
    handle.setAttribute('aria-valuemin', min);
    handle.setAttribute('aria-valuemax', max);
    function resize(px) {
      const size = Math.max(min, Math.min(max, Math.round(px)));
      grid.style.setProperty('--' + name, size + 'px');
      handle.setAttribute('aria-valuenow', size);
    }
    resize(side === 1 ? 196 : 252);
    handle.onpointerdown = evt => handle.setPointerCapture(evt.pointerId);
    handle.onpointermove = evt => {
      if (!handle.hasPointerCapture(evt.pointerId)) return;
      const box = grid.getBoundingClientRect();
      resize(side === 1 ? evt.clientX - box.left : box.right - evt.clientX);
    };
    handle.onkeydown = evt => {
      if (!['ArrowLeft','ArrowRight'].includes(evt.key)) return;
      evt.preventDefault();
      resize(panel.offsetWidth + side * (evt.key === 'ArrowLeft' ? -12 : 12));
    };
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

  const draftKey = 'es-studio:draft-v1';
  const draft = root.querySelector('#es-draft');
  function saveDraft() {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ project: serializeSchematic(state.schematic), standard: state.standard, preset: state.presetId }));
      draft.textContent = 'Saved locally';
    } catch { draft.textContent = 'Use Save JSON'; }
  }

  function render() {
    updateGroup();
    renderCanvas();
    renderHudAndToolbar();
    bench.update();
    renderInspectTab();
    renderNetsAndErcTab();
    renderBomTab();
  }

  function refresh() {
    if (!state.drag) saveDraft();
    cancelPlacement();
    recompute();
    render();
  }

  function loadPreset(presetId) {
    if (!PRESETS[presetId]) return;
    pushHistory();
    state.presetId = presetId;
    state.schematic = clonePreset(presetId);
    fitDrawing();
    state.selected = null;
    state.highlightedNetId = null;
    bench.reset();
    state.wireStart = null;
    state.wireCursor = null;
    state.simulating = true;
    if (presetSelect) presetSelect.value = presetId;
    refresh();
    setStatus(`Loaded "${state.schematic.title}".`);
  }

  function makeComponent(type, x, y) {
    const def = COMPONENT_DEFS[type];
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

    return comp;
  }

  function placeComponent() {
    if (state.schematic.components.length >= 80) {
      cancelPlacement();
      return setStatus('Project limit is 80 parts.');
    }
    const comp = placement;
    const def = COMPONENT_DEFS[comp.type];
    pushHistory();
    state.schematic.components.push(comp);
    state.selected = { kind: 'comp', id: comp.id };
    setInspectorTab('inspect');
    refresh();
    setStatus(`Added ${def.label} (${comp.ref}). Drag to position or wire its pins.`);
  }

  const selectedIds = new Set();
  function updateGroup() {
    if (state.selected?.kind !== 'comp') selectedIds.clear();
    else if (!selectedIds.has(state.selected.id)) {
      selectedIds.clear();
      selectedIds.add(state.selected.id);
    }
    root.querySelector('#es-group').hidden = !selectedIds.size;
    root.querySelector('#es-count').textContent = selectedIds.size + ' selected';
    root.querySelector('#es-row').disabled = root.querySelector('#es-column').disabled = selectedIds.size < 2;
  }

  function togglePart(comp) {
    if (selectedIds.has(comp.id)) selectedIds.delete(comp.id);
    else selectedIds.add(comp.id);
    state.selected = selectedIds.size ? { kind: 'comp', id: [...selectedIds].at(-1) } : null;
    setInspectorTab('inspect');
    render();
    setStatus(selectedIds.size + ' parts selected.');
  }

  function selectedParts() {
    return state.schematic.components.filter(c => selectedIds.has(c.id));
  }

  function duplicate() {
    const parts = selectedParts();
    if (!parts.length) return;
    if (parts.length + state.schematic.components.length > 80) return setStatus('Project limit is 80 parts.');
    pushHistory();
    selectedIds.clear();
    for (const part of parts) {
      const copy = makeComponent(part.type, part.x + 60, part.y + 60);
      state.schematic.components.push({ ...part, ...copy, value: part.value, label: part.label, color: part.color, closed: part.closed, rot: part.rot });
      selectedIds.add(copy.id);
      state.selected = { kind: 'comp', id: copy.id };
    }
    refresh();
    setStatus('Duplicated parts without wiring. Drag to position.');
  }

  // Use original anchors for every drag frame, so bends never accumulate.
  function trackWires(parts) {
    const anchors = new Map();
    for (const c of parts) {
      getPinWorldCoords(c).forEach((pin, i) => anchors.set(pointKey(pin.x, pin.y), () => getPinWorldCoords(c)[i]));
    }
    const routes = [];
    for (const wire of state.schematic.wires) {
      const points = wire.points.map(p => ({ ...p }));
      const pins = points.map(p => anchors.get(pointKey(p.x,p.y)));
      if (pins.some(Boolean)) routes.push({ wire, points, pins });
    }
    return () => {
      for (const { wire, points, pins } of routes) {
        const moved = points.map((p,i) => pins[i]?.() || p);
        const path = [moved[0]];
        for (let i = 1; i < moved.length; i++) {
          const vertical = points[i-1].x === points[i].x;
          const flip = pins[i-1] ? vertical : !vertical;
          path.push(...buildOrthogonalPath(moved[i-1], moved[i], flip).slice(1));
        }
        const clean = simplifyPoints(path);
        wire.points = clean.length > 1 ? clean : [clean[0], { ...clean[0] }];
      }
    };
  }

  function align(axis) {
    const parts = selectedParts();
    if (parts.length < 2) return;
    const target = parts.find(c => c.id === state.selected.id)[axis];
    const other = axis === 'x' ? 'y' : 'x';
    if (new Set(parts.map(c => c[other])).size < parts.length) return setStatus('Spread the parts apart first to avoid stacking them.');
    pushHistory();
    const route = trackWires(parts);
    for (const c of parts) c[axis] = target;
    route();
    refresh();
    setStatus('Aligned ' + parts.length + ' parts.');
  }
  root.querySelector('#es-copy').onclick = duplicate;
  root.querySelector('#es-row').onclick = () => align('y');
  root.querySelector('#es-column').onclick = () => align('x');

  function rotateSelected() {
    const parts = selectedParts();
    if (!parts.length) return;
    pushHistory();
    const route = trackWires(parts);
    parts.forEach(c => { c.rot = ((c.rot || 0) + 90) % 360; });
    route();
    refresh();
    setStatus('Rotated ' + parts.length + ' part(s) clockwise.');
  }

  function deleteSelected() {
    if (!state.selected) return;
    pushHistory();
    if (state.selected.kind === 'comp') {
      state.schematic.components = state.schematic.components.filter((c) => !selectedIds.has(c.id));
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
    const preset = PRESET_ORDER.find(id => PRESETS[id].title === state.schematic.title) || '';
    if (preset !== state.presetId) {
      bench.reset();
      fitDrawing();
    }
    state.presetId = presetSelect.value = preset;
    state.selected = null;
    state.wireStart = null;
    refresh();
    setStatus('Undid last edit.');
  }

  function redo() {
    if (!state.future.length) return;
    state.history.push(snapshot());
    state.schematic = JSON.parse(state.future.pop());
    const preset = PRESET_ORDER.find(id => PRESETS[id].title === state.schematic.title) || '';
    if (preset !== state.presetId) {
      bench.reset();
      fitDrawing();
    }
    state.presetId = presetSelect.value = preset;
    state.selected = null;
    state.wireStart = null;
    refresh();
    setStatus('Redid edit.');
  }

  // Bind toolbar & palette
  presetSelect?.addEventListener('change', () => loadPreset(presetSelect.value));
  standardBtn?.addEventListener('click', () => {
    state.standard = state.standard === 'ANSI' ? 'IEC' : 'ANSI';
    renderPalette();
    saveDraft();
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
    btn.addEventListener('click', () => {
      if (placement?.type === btn.dataset.studioAdd) {
        cancelPlacement();
        setStatus('Placement canceled.');
      } else choosePart(btn);
    });
    btn.addEventListener('dragstart', evt => {
      evt.dataTransfer.setData('text/plain', btn.dataset.studioAdd);
      evt.dataTransfer.effectAllowed = 'copy';
      choosePart(btn);
    });
    btn.addEventListener('dragend', () => {
      if (placement) {
        cancelPlacement();
        setStatus('Placement canceled.');
      }
    });
  });
  svg.addEventListener('dragover', evt => {
    if (!placement) return;
    evt.preventDefault();
    evt.dataTransfer.dropEffect = 'copy';
    previewAt(getSvgPoint(evt));
  });
  svg.addEventListener('drop', evt => {
    if (!placement) return;
    evt.preventDefault();
    previewAt(getSvgPoint(evt));
    placeComponent();
  });

  // Inspector tabs
  function activateTab(name) {
    if (name === 'bench') return setTool('probe');
    if (state.tool === 'probe') setTool('select');
    setInspectorTab(name);
  }
  inspTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab.dataset.inspTab));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + inspTabs.length) % inspTabs.length;
      inspTabs[nextIdx].focus();
      activateTab(inspTabs[nextIdx].dataset.inspTab);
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
      state.presetId = presetSelect.value = '';
      bench.reset();
      state.wireStart = state.highlightedNetId = null;
      fitDrawing();
      state.selected = null;
      refresh();
      setStatus(`Opened "${parsed.title}".`);
    } catch (err) {
      setStatus(`Could not open file: ${err.message}`);
    }
  });

  let movingLead = null;
  // Canvas interactions
  if (window.matchMedia('(pointer: coarse)').matches) {
    svg.setAttribute('aria-description', 'In Select mode, start on empty grid space and pinch to zoom or move two fingers to pan.');
    root.querySelector('#es-fit').title = 'Fit drawing. In Select mode, pinch on the empty grid to zoom.';
  }
  bindSheetPinch(svg, () => !!pan, (from, to, ratio) => {
    const matrix = svg.getScreenCTM().inverse();
    const anchor = new DOMPoint(from.x, from.y).matrixTransform(matrix);
    const next = new DOMPoint(to.x, to.y).matrixTransform(matrix);
    setZoom(zoom * ratio, anchor, next);
  }, endPan);

  svg.addEventListener('pointerdown', (evt) => {
    if (evt.button === 1 || (evt.button === 0 && !placement && state.tool === 'select' &&
        !evt.target.closest('[data-comp-id],[data-wire-id]'))) {
      evt.preventDefault();
      pan = { x: evt.clientX, y: evt.clientY, cx, cy, scale: svg.getScreenCTM().a };
      svg.setPointerCapture(evt.pointerId);
      svg.classList.add('es-panning');
      return;
    }
    if (evt.button !== 0) return;
    if (placement) {
      previewAt(getSvgPoint(evt));
      placeComponent();
      return;
    }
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
      if (root.querySelector('#es-insp-bench').hidden) setInspectorTab('bench');
      const tip = evt.target.closest('.eb-tip');
      if (tip) {
        bench.setActive(Number(tip.dataset.lead));
        movingLead = tip;
        svg.setPointerCapture(evt.pointerId);
      } else if (!bench.pick(evt.target,pt)) setStatus('Choose a terminal or wire.');
      return;
    }

    if (state.tool === 'wire') {
      const nearPin = findNearestPin(pt, 20);
      const snapPt = nearPin ? { x: nearPin.x, y: nearPin.y } : pt;
      if (!state.wireStart) {
        state.wireFlip = false;
        state.wireStart = snapPt;
        state.wireCursor = snapPt;
        renderCanvas();
        setStatus('Move to destination pin or wire and click to finish (B flips bend).');
      } else {
        const pts = routeWire(state.wireStart, snapPt);
        if (pts.length >= 2 && (pts[0].x !== pts[pts.length - 1].x || pts[0].y !== pts[pts.length - 1].y)) {
          pushHistory();
          if (state.schematic.wires.length >= 200) return setStatus('Project limit is 200 wires.');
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
      if (evt.shiftKey) return togglePart(comp);
      state.selected = { kind: 'comp', id: comp.id };
      state.highlightedNetId = null;
      beginMove(comp, pt);
      setInspectorTab('inspect');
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
    if (movingLead) {
      const point = getSvgPoint(evt);
      movingLead.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
      return;
    }
    if (pan) {
      cx = pan.cx - (evt.clientX - pan.x) / pan.scale;
      cy = pan.cy - (evt.clientY - pan.y) / pan.scale;
      setZoom(zoom);
      return;
    }
    if (placement) return previewAt(getSvgPoint(evt));
    const pt = getSvgPoint(evt);
    if (state.tool === 'wire' && state.wireStart) {
      const nearPin = findNearestPin(pt, 18);
      state.wireCursor = nearPin ? { x: nearPin.x, y: nearPin.y } : pt;
      renderCanvas();
      return;
    }
    if (!state.drag) return;
    moveTo(pt);
  });

  function beginMove(comp, pt) {
    updateGroup();
    const parts = selectedParts();
    state.drag = {
      comp, startMouse: pt, moved: false, snap: snapshot(),
      origins: parts.map(c => ({ c, x: c.x, y: c.y })),
      route: trackWires(parts),
    };
  }

  function moveTo(pt) {
    const drag = state.drag;
    const dx = pt.x - drag.startMouse.x;
    const dy = pt.y - drag.startMouse.y;
    if (!dx && !dy && !drag.moved) return;
    drag.moved = true;
    for (const { c, x, y } of drag.origins) {
      c.x = x + dx;
      c.y = y + dy;
    }
    drag.route();
    refresh();
  }

  function finishMove() {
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
  }
  svg.addEventListener('pointerup', evt => {
    if (movingLead) {
      movingLead.remove();
      movingLead = null;
      const target = document.elementFromPoint(evt.clientX,evt.clientY);
      if (!bench.pick(target,getSvgPoint(evt))) bench.mark();
      return;
    }
    if (pan && pan.x === evt.clientX && pan.y === evt.clientY) {
      state.selected = null;
      render();
    }
    endPan();
    finishMove();
  });

  svg.addEventListener('pointercancel', () => {
    movingLead = null;
    bench.mark();
    endPan();
    if (!state.drag) return;
    state.schematic = JSON.parse(state.drag.snap);
    state.drag = null;
    refresh();
  });

  svg.addEventListener('keydown', (evt) => {
    if (evt.ctrlKey || evt.metaKey || evt.altKey || state.drag) return;
    if (state.tool === 'probe') {
      if (evt.key === 'Enter' || evt.key === ' ') {
        evt.preventDefault();
        const comp = state.schematic.components.find(c => c.id === evt.target.dataset.compId);
        bench.pick(evt.target, comp ? getPinWorldCoords(comp)[0] : { x: Infinity, y: Infinity });
      }
      return;
    }
    const step = { ArrowLeft: [-GRID, 0], ArrowRight: [GRID, 0], ArrowUp: [0, -GRID], ArrowDown: [0, GRID] }[evt.key];
    if (step && evt.target.dataset.compId && state.tool === 'select') {
      evt.preventDefault();
      const comp = state.schematic.components.find(c => c.id === evt.target.dataset.compId);
      state.selected = { kind: 'comp', id: comp.id };
      setInspectorTab('inspect');
      beginMove(comp, { x: 0, y: 0 });
      moveTo({ x: step[0], y: step[1] });
      finishMove();
      document.activeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      setStatus(comp.ref + ' at ' + comp.x + ', ' + comp.y);
      return;
    }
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
    setInspectorTab('inspect');
    if (evt.target.dataset.wireId) {
      evt.preventDefault();
      state.selected = { kind: 'wire', id: evt.target.dataset.wireId };
      render();
      setStatus('Selected wire ' + state.selected.id);
      return;
    }
    const compNode = evt.target.closest('[data-comp-id]');
    if (compNode) {
      evt.preventDefault();
      const comp = state.schematic.components.find((c) => c.id === compNode.dataset.compId);
      if (!comp) return;
      if (evt.shiftKey) return togglePart(comp);
      selectedIds.clear();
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
    if (state.drag || evt.target.matches('input, select, textarea') || root.querySelector('#es-keys').open) return;
    const k = evt.key.toLowerCase();
    if ((evt.ctrlKey || evt.metaKey) && k === 'd' && selectedIds.size) {
      evt.preventDefault();
      duplicate();
      return;
    }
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
    if ((evt.ctrlKey || evt.metaKey) && k === 's') {
      evt.preventDefault();
      saveButton.click();
      return;
    }
    if (evt.ctrlKey || evt.metaKey || evt.altKey) return;
    if (placement && evt.key === 'Escape') {
      evt.preventDefault();
      cancelPlacement();
      setStatus('Placement canceled.');
      return;
    }
    if (placement && evt.target.matches('[data-studio-add][aria-pressed="true"]')) {
      const move = { ArrowLeft: [-GRID, 0], ArrowRight: [GRID, 0], ArrowUp: [0, -GRID], ArrowDown: [0, GRID] }[evt.key];
      if (move) {
        evt.preventDefault();
        previewAt({ x: placement.x + move[0], y: placement.y + move[1] });
        svg.querySelector('.es-placement').scrollIntoView({ block: 'nearest', inline: 'nearest' });
        setStatus(placement.ref + ' at ' + placement.x + ', ' + placement.y);
        return;
      }
      if (k === 'r') {
        evt.preventDefault();
        placement.rot = (placement.rot + 90) % 360;
        renderCanvas();
        setStatus(placement.ref + ' rotated to ' + placement.rot + '°');
        return;
      }
      if (k === 'enter') {
        evt.preventDefault();
        placeComponent();
        return;
      }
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
    if (k === 'b' && state.tool === 'wire' && state.wireStart) {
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

  try {
    const saved = JSON.parse(window.localStorage.getItem(draftKey));
    if (saved) {
      state.schematic = parseSchematic(saved.project);
      state.standard = saved.standard === 'IEC' ? 'IEC' : 'ANSI';
      state.presetId = saved.preset;
      presetSelect.value = saved.preset || '';
      draft.textContent = 'Draft restored';
      renderPalette();
    }
  } catch { draft.textContent = 'No draft restored'; }
  fitDrawing();
  recompute();
  setTool('select');
  setInspectorTab('inspect');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountStudio);
} else {
  mountStudio();
}
