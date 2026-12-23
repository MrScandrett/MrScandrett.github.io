/**
 * Pure Electronic Schematics Studio engine: component model, orthogonal wire
 * net extractor (dot rule, T-junction rule, net labels, power/ground rails),
 * piecewise-linear DC + NPN transistor solver, ERC, netlist/BOM, SVG export,
 * JSON serialization, and 8 presets. Zero DOM dependencies.
 */

export const SHEET_W = 800;
export const SHEET_H = 480;
export const GRID = 20;

export const LED_COLORS = {
  red: { label: 'Red', vf: 2.0, hex: '#ef4444', glow: '#ff4d3d' },
  amber: { label: 'Amber', vf: 2.1, hex: '#f59e0b', glow: '#fbbf24' },
  green: { label: 'Green', vf: 2.2, hex: '#22c55e', glow: '#4ade80' },
  blue: { label: 'Blue', vf: 3.0, hex: '#3b82f6', glow: '#60a5fa' },
};

export const NET_PALETTE = [
  '#1d5c94',
  '#b3361f',
  '#237347',
  '#8c5300',
  '#6d48a8',
  '#0d7a7e',
  '#b53b6e',
  '#455a64',
];

export const COMPONENT_DEFS = {
  battery: {
    type: 'battery',
    label: 'Battery',
    shortLabel: 'B1',
    refPrefix: 'B',
    defaultValue: 3,
    unit: 'V',
    pins: [
      { id: '+', dx: 0, dy: -40 },
      { id: '-', dx: 0, dy: 40 },
    ],
  },
  vcc: {
    type: 'vcc',
    label: '+V Rail',
    shortLabel: '+V',
    refPrefix: 'V',
    defaultValue: 5,
    defaultLabel: '+5 V',
    unit: 'V',
    pins: [{ id: '1', dx: 0, dy: 20 }],
  },
  gnd: {
    type: 'gnd',
    label: 'Ground',
    shortLabel: 'GND',
    refPrefix: 'GND',
    defaultValue: 0,
    unit: 'V',
    pins: [{ id: '1', dx: 0, dy: -20 }],
  },
  resistor: {
    type: 'resistor',
    label: 'Resistor',
    shortLabel: 'R',
    refPrefix: 'R',
    defaultValue: 100,
    unit: 'Ω',
    pins: [
      { id: '1', dx: -40, dy: 0 },
      { id: '2', dx: 40, dy: 0 },
    ],
  },
  led: {
    type: 'led',
    label: 'LED',
    shortLabel: 'LED',
    refPrefix: 'D',
    defaultValue: 2.0,
    defaultColor: 'red',
    unit: 'V',
    pins: [
      { id: 'A', dx: -40, dy: 0 },
      { id: 'K', dx: 40, dy: 0 },
    ],
  },
  diode: {
    type: 'diode',
    label: 'Diode',
    shortLabel: 'D',
    refPrefix: 'D',
    defaultValue: 0.7,
    unit: 'V',
    pins: [
      { id: 'A', dx: -40, dy: 0 },
      { id: 'K', dx: 40, dy: 0 },
    ],
  },
  switch: {
    type: 'switch',
    label: 'Switch',
    shortLabel: 'SW',
    refPrefix: 'SW',
    defaultValue: 0,
    unit: '',
    pins: [
      { id: '1', dx: -40, dy: 0 },
      { id: '2', dx: 40, dy: 0 },
    ],
  },
  npn: {
    type: 'npn',
    label: 'NPN Transistor',
    shortLabel: 'NPN',
    refPrefix: 'Q',
    defaultValue: '2N3904',
    unit: '',
    pins: [
      { id: 'B', dx: -40, dy: 0 },
      { id: 'C', dx: 20, dy: -40 },
      { id: 'E', dx: 20, dy: 40 },
    ],
  },
  capacitor: {
    type: 'capacitor',
    label: 'Capacitor',
    shortLabel: 'C',
    refPrefix: 'C',
    defaultValue: '100 nF',
    unit: '',
    pins: [
      { id: '1', dx: -40, dy: 0 },
      { id: '2', dx: 40, dy: 0 },
    ],
  },
  netlabel: {
    type: 'netlabel',
    label: 'Net Label',
    shortLabel: 'NET',
    refPrefix: 'NET',
    defaultValue: 0,
    defaultLabel: 'SENSE',
    unit: '',
    pins: [{ id: '1', dx: 0, dy: 0 }],
  },
  nc: {
    type: 'nc',
    label: 'No-Connect',
    shortLabel: 'NC',
    refPrefix: 'NC',
    defaultValue: 0,
    unit: '',
    pins: [{ id: '1', dx: 0, dy: 0 }],
  },
};

export function snapToGrid(val, step = GRID) {
  return Math.round(val / step) * step;
}

export function clampCoord(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function rotateOffset(dx, dy, rot = 0) {
  const steps = (((Math.round(rot / 90) % 4) + 4) % 4);
  let x = dx;
  let y = dy;
  for (let i = 0; i < steps; i++) {
    const nx = -y;
    const ny = x;
    x = nx;
    y = ny;
  }
  return { x, y };
}

export function getPinWorldCoords(comp) {
  const def = COMPONENT_DEFS[comp.type];
  if (!def) return [];
  return def.pins.map((pin) => {
    const off = rotateOffset(pin.dx, pin.dy, comp.rot || 0);
    return {
      compId: comp.id,
      ref: comp.ref || comp.id,
      pinId: pin.id,
      key: `${comp.id}:${pin.id}`,
      x: comp.x + off.x,
      y: comp.y + off.y,
    };
  });
}

export function pointKey(x, y) {
  return `${Math.round(x)},${Math.round(y)}`;
}

function parsePointKey(key) {
  const [x, y] = key.split(',').map(Number);
  return { x, y };
}

function getWireSegments(wire) {
  const segs = [];
  const pts = wire.points || [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (a.x === b.x && a.y === b.y) continue;
    segs.push({ wireId: wire.id, ax: a.x, ay: a.y, bx: b.x, by: b.y });
  }
  return segs;
}

function isPointStrictlyOnSegment(px, py, seg) {
  if (seg.ax === seg.bx && px === seg.ax) {
    const lo = Math.min(seg.ay, seg.by);
    const hi = Math.max(seg.ay, seg.by);
    return py > lo && py < hi;
  }
  if (seg.ay === seg.by && py === seg.ay) {
    const lo = Math.min(seg.ax, seg.bx);
    const hi = Math.max(seg.ax, seg.bx);
    return px > lo && px < hi;
  }
  return false;
}

function isPointOnSegmentInclusive(px, py, seg) {
  if (seg.ax === seg.bx && px === seg.ax) {
    const lo = Math.min(seg.ay, seg.by);
    const hi = Math.max(seg.ay, seg.by);
    return py >= lo && py <= hi;
  }
  if (seg.ay === seg.by && py === seg.ay) {
    const lo = Math.min(seg.ax, seg.bx);
    const hi = Math.max(seg.ax, seg.bx);
    return px >= lo && px <= hi;
  }
  return false;
}

function segmentIntersection(s1, s2) {
  const s1H = s1.ay === s1.by;
  const s2H = s2.ay === s2.by;
  if (s1H === s2H) return null;
  const h = s1H ? s1 : s2;
  const v = s1H ? s2 : s1;
  const hxLo = Math.min(h.ax, h.bx);
  const hxHi = Math.max(h.ax, h.bx);
  const vyLo = Math.min(v.ay, v.by);
  const vyHi = Math.max(v.ay, v.by);
  const ix = v.ax;
  const iy = h.ay;
  if (ix > hxLo && ix < hxHi && iy > vyLo && iy < vyHi) {
    return { x: ix, y: iy };
  }
  return null;
}

export function normalizeResistance(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(1, value);
  const str = String(value || '').trim().toLowerCase();
  const match = str.match(/^([\d.]+)\s*(k|m|ω|ohm|ohms)?/);
  if (!match) return 100;
  let num = parseFloat(match[1]);
  if (!Number.isFinite(num)) return 100;
  if (match[2] === 'k') num *= 1000;
  if (match[2] === 'm') num *= 1000000;
  return Math.max(1, num);
}

export function formatResistance(ohms) {
  const r = normalizeResistance(ohms);
  if (r >= 1e6) return `${Number((r / 1e6).toPrecision(3))} MΩ`;
  if (r >= 1000) return `${Number((r / 1000).toPrecision(3))} kΩ`;
  return `${Number(r.toPrecision(4))} Ω`;
}

export function formatCurrent(amps) {
  const abs = Math.abs(amps);
  if (abs < 1e-6) return '0.0 mA';
  if (abs < 0.001) return `${(amps * 1e6).toFixed(0)} µA`;
  if (abs < 1) return `${(amps * 1000).toFixed(2).replace(/\.00$/, '.0')} mA`;
  return `${amps.toFixed(2)} A`;
}

export function formatVoltage(volts) {
  if (!Number.isFinite(volts)) return '—';
  const clean = Math.abs(volts) < 0.005 ? 0 : volts;
  return `${clean.toFixed(2)} V`;
}

/**
 * Extracts electrical nets using schematic rules:
 *  - Shared pin/wire endpoints join
 *  - Wire endpoint touching interior of another wire (T-junction) joins + auto-dot
 *  - 4-way interior crossing only joins if listed in schematic.junctions (dot rule)
 *  - Matching GND, VCC rail, and Net Label symbols join invisibly
 */
export function extractNets(schematic) {
  const components = schematic.components || [];
  const wires = schematic.wires || [];
  const manualSet = new Set((schematic.junctions || []).map((j) => pointKey(j.x, j.y)));

  const parent = new Map();
  function find(k) {
    if (!parent.has(k)) parent.set(k, k);
    let curr = k;
    while (parent.get(curr) !== curr) curr = parent.get(curr);
    let step = k;
    while (step !== curr) {
      const nxt = parent.get(step);
      parent.set(step, curr);
      step = nxt;
    }
    return curr;
  }
  function union(a, b) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  }

  const pinList = [];
  for (const comp of components) {
    for (const p of getPinWorldCoords(comp)) {
      pinList.push(p);
      find(`pin:${p.key}`);
    }
  }

  const allSegs = [];
  const endpointDegree = new Map();
  const wireNodes = new Map();

  for (const wire of wires) {
    const pts = wire.points || [];
    const segs = getWireSegments(wire);
    if (!pts.length) continue;
    const wKey = `wire:${wire.id}`;
    find(wKey);
    wireNodes.set(wire.id, wKey);
    for (const seg of segs) {
      allSegs.push(seg);
      const ka = pointKey(seg.ax, seg.ay);
      const kb = pointKey(seg.bx, seg.by);
      endpointDegree.set(ka, (endpointDegree.get(ka) || 0) + 1);
      endpointDegree.set(kb, (endpointDegree.get(kb) || 0) + 1);
      union(wKey, `pt:${ka}`);
      union(wKey, `pt:${kb}`);
    }
    if (pts.length === 1) {
      union(wKey, `pt:${pointKey(pts[0].x, pts[0].y)}`);
    }
  }

  const autoJunctionKeys = new Set();
  for (const [k, deg] of endpointDegree.entries()) {
    if (deg >= 3) autoJunctionKeys.add(k);
  }

  // Component pins join any wire endpoint or interior segment passing through them
  const pinPointMap = new Map();
  for (const pin of pinList) {
    const pk = pointKey(pin.x, pin.y);
    if (!pinPointMap.has(pk)) pinPointMap.set(pk, []);
    pinPointMap.get(pk).push(pin);

    // Join co-located non-NC pins (e.g., component pin placed directly on another pin)
    if (pin.compId) {
      union(`pin:${pin.key}`, `pinpt:${pk}`);
    }
    if (parent.has(`pt:${pk}`)) {
      union(`pin:${pin.key}`, `pt:${pk}`);
    }
    for (const seg of allSegs) {
      if (isPointOnSegmentInclusive(pin.x, pin.y, seg)) {
        union(`pin:${pin.key}`, `wire:${seg.wireId}`);
      }
    }
  }

  // Wire endpoints touching the interior of another wire segment -> T-junction
  for (const wire of wires) {
    const pts = wire.points || [];
    if (pts.length < 2) continue;
    const endpoints = [pts[0], pts[pts.length - 1]];
    for (const ep of endpoints) {
      const ek = pointKey(ep.x, ep.y);
      for (const seg of allSegs) {
        if (seg.wireId === wire.id) continue;
        if (isPointStrictlyOnSegment(ep.x, ep.y, seg)) {
          union(`wire:${wire.id}`, `wire:${seg.wireId}`);
          autoJunctionKeys.add(ek);
        }
      }
    }
  }

  // 4-way interior crossings: only connect when a manual junction dot sits there
  const crossingMap = new Map();
  for (let i = 0; i < allSegs.length; i++) {
    for (let j = i + 1; j < allSegs.length; j++) {
      const s1 = allSegs[i];
      const s2 = allSegs[j];
      if (s1.wireId === s2.wireId) continue;
      const hit = segmentIntersection(s1, s2);
      if (!hit) continue;
      const hk = pointKey(hit.x, hit.y);
      if (!crossingMap.has(hk)) {
        crossingMap.set(hk, {
          x: hit.x,
          y: hit.y,
          connected: manualSet.has(hk),
        });
      }
      if (manualSet.has(hk)) {
        union(`wire:${s1.wireId}`, `wire:${s2.wireId}`);
      }
    }
  }

  // Invisible net merges: Ground symbols, Net Labels, and +V Rails
  const gndComps = components.filter((c) => c.type === 'gnd');
  for (let i = 1; i < gndComps.length; i++) {
    union(`pin:${gndComps[0].id}:1`, `pin:${gndComps[i].id}:1`);
  }

  const labelGroups = new Map();
  for (const comp of components) {
    if (comp.type !== 'netlabel') continue;
    const name = String(comp.label || '').trim().toUpperCase();
    if (!name) continue;
    if (!labelGroups.has(name)) labelGroups.set(name, []);
    labelGroups.get(name).push(comp);
  }
  for (const group of labelGroups.values()) {
    for (let i = 1; i < group.length; i++) {
      union(`pin:${group[0].id}:1`, `pin:${group[i].id}:1`);
    }
  }

  const vccGroups = new Map();
  for (const comp of components) {
    if (comp.type !== 'vcc') continue;
    const key = String(comp.label || `+${comp.value || 5}V`).trim().toUpperCase();
    if (!vccGroups.has(key)) vccGroups.set(key, []);
    vccGroups.get(key).push(comp);
  }
  for (const group of vccGroups.values()) {
    for (let i = 1; i < group.length; i++) {
      union(`pin:${group[0].id}:1`, `pin:${group[i].id}:1`);
    }
  }

  // Collect nets
  const rootToPins = new Map();
  for (const pin of pinList) {
    const r = find(`pin:${pin.key}`);
    if (!rootToPins.has(r)) rootToPins.set(r, []);
    rootToPins.get(r).push(pin);
  }
  const rootToWires = new Map();
  for (const wire of wires) {
    const r = find(`wire:${wire.id}`);
    if (!rootToWires.has(r)) rootToWires.set(r, []);
    rootToWires.get(r).push(wire.id);
  }

  const allRoots = new Set([...rootToPins.keys(), ...rootToWires.keys()]);
  const nets = [];
  const pinToNet = {};
  const wireToNet = {};
  const compById = new Map(components.map((c) => [c.id, c]));

  let netCounter = 1;
  for (const r of allRoots) {
    const pins = rootToPins.get(r) || [];
    const wireIds = rootToWires.get(r) || [];
    if (!pins.length && !wireIds.length) continue;

    let isGround = false;
    let isPower = false;
    let explicitName = null;

    for (const p of pins) {
      const c = compById.get(p.compId);
      if (!c) continue;
      if (c.type === 'gnd') isGround = true;
      if (c.type === 'vcc') {
        isPower = true;
        explicitName = String(c.label || `+${c.value || 5} V`).trim();
      }
      if (c.type === 'netlabel' && !explicitName && !isGround) {
        explicitName = String(c.label || '').trim().toUpperCase() || null;
      }
    }

    const name = isGround
      ? 'GND'
      : explicitName || `NET_${netCounter}`;

    const netId = `N${netCounter}`;
    const color = isGround
      ? '#374151'
      : isPower
        ? '#b3361f'
        : NET_PALETTE[(netCounter - 1) % NET_PALETTE.length];
    netCounter++;

    const netObj = {
      id: netId,
      name,
      isGround,
      isPower,
      color,
      pins,
      wireIds,
    };
    nets.push(netObj);

    for (const p of pins) pinToNet[p.key] = netId;
    for (const wid of wireIds) wireToNet[wid] = netId;
  }

  // Deduplicate auto junctions against manual junctions
  const autoJunctions = [];
  for (const k of autoJunctionKeys) {
    if (!manualSet.has(k)) {
      autoJunctions.push(parsePointKey(k));
    }
  }

  return {
    nets,
    pinToNet,
    wireToNet,
    autoJunctions,
    crossingPoints: Array.from(crossingMap.values()),
  };
}

function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);
  for (let k = 0; k < n; k++) {
    let pivot = k;
    for (let i = k + 1; i < n; i++) {
      if (Math.abs(M[i][k]) > Math.abs(M[pivot][k])) pivot = i;
    }
    if (pivot !== k) {
      const tmp = M[k];
      M[k] = M[pivot];
      M[pivot] = tmp;
    }
    if (Math.abs(M[k][k]) < 1e-13) return null;
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / M[k][k];
      for (let j = k; j <= n; j++) {
        M[i][j] -= f * M[k][j];
      }
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }
  return x;
}

function getDiodeVf(comp) {
  if (comp.type === 'diode') return 0.7;
  const colorKey = String(comp.color || 'red').toLowerCase();
  return (LED_COLORS[colorKey] || LED_COLORS.red).vf;
}

/**
 * Solves DC operating point using Modified Nodal Analysis / conductance stamping
 * with piecewise-linear diode/LED and 3-region NPN BJT models.
 */
export function solveSchematic(schematic, netInfo = extractNets(schematic)) {
  const components = schematic.components || [];
  const nets = netInfo.nets;
  const pinToNet = netInfo.pinToNet;

  const batteries = components.filter((c) => c.type === 'battery');
  const vccs = components.filter((c) => c.type === 'vcc');
  const gndNet = nets.find((n) => n.isGround);

  if (!batteries.length && !vccs.length) {
    return {
      valid: false,
      error: 'Add a Battery or +V rail to power the circuit.',
      refNetId: null,
      netVoltages: {},
      compResults: {},
      totalCurrent: 0,
      shortCircuit: false,
      activeWireIds: [],
    };
  }

  if (vccs.length && !gndNet && !batteries.length) {
    return {
      valid: false,
      error: 'Add a Ground (GND) symbol so the +V rail has a 0 V return path.',
      refNetId: null,
      netVoltages: {},
      compResults: {},
      totalCurrent: 0,
      shortCircuit: false,
      activeWireIds: [],
    };
  }

  const refNetId = gndNet
    ? gndNet.id
    : pinToNet[`${batteries[0].id}:-`];

  const nonRefNets = nets.filter((n) => n.id !== refNetId);
  const netIndex = new Map(nonRefNets.map((n, i) => [n.id, i]));

  const diodes = components.filter((c) => c.type === 'led' || c.type === 'diode');
  const bjts = components.filter((c) => c.type === 'npn');

  function solveForStates(diodeOn, bjtStates) {
    const dim = nonRefNets.length;
    const A = Array.from({ length: dim }, (_, i) =>
      Array.from({ length: dim }, (_, j) => (i === j ? 1e-11 : 0))
    );
    const b = new Array(dim).fill(0);

    function stampTwoTerminal(n1, n2, g, offsetV = 0) {
      if (!n1 || !n2) return;
      const u = netIndex.get(n1);
      const v = netIndex.get(n2);
      if (u !== undefined) {
        A[u][u] += g;
        b[u] += g * offsetV;
      }
      if (v !== undefined) {
        A[v][v] += g;
        b[v] -= g * offsetV;
      }
      if (u !== undefined && v !== undefined) {
        A[u][v] -= g;
        A[v][u] -= g;
      }
    }

    // Stamp components
    for (const comp of components) {
      if (comp.type === 'battery') {
        const np = pinToNet[`${comp.id}:+`];
        const nn = pinToNet[`${comp.id}:-`];
        const vSrc = Number(comp.value ?? 3);
        stampTwoTerminal(np, nn, 2.0, vSrc);
      } else if (comp.type === 'vcc') {
        const np = pinToNet[`${comp.id}:1`];
        const vSrc = Number(comp.value ?? 5);
        stampTwoTerminal(np, refNetId, 2.0, vSrc);
      } else if (comp.type === 'resistor') {
        const n1 = pinToNet[`${comp.id}:1`];
        const n2 = pinToNet[`${comp.id}:2`];
        const r = normalizeResistance(comp.value);
        stampTwoTerminal(n1, n2, 1 / r, 0);
      } else if (comp.type === 'switch') {
        const n1 = pinToNet[`${comp.id}:1`];
        const n2 = pinToNet[`${comp.id}:2`];
        stampTwoTerminal(n1, n2, comp.closed ? 20.0 : 1e-10, 0);
      } else if (comp.type === 'capacitor') {
        const n1 = pinToNet[`${comp.id}:1`];
        const n2 = pinToNet[`${comp.id}:2`];
        stampTwoTerminal(n1, n2, 1e-10, 0);
      } else if (comp.type === 'led' || comp.type === 'diode') {
        const dIdx = diodes.indexOf(comp);
        const nA = pinToNet[`${comp.id}:A`];
        const nK = pinToNet[`${comp.id}:K`];
        if (diodeOn[dIdx]) {
          stampTwoTerminal(nA, nK, 0.1, getDiodeVf(comp));
        } else {
          stampTwoTerminal(nA, nK, 1e-10, 0);
        }
      } else if (comp.type === 'npn') {
        const qIdx = bjts.indexOf(comp);
        const st = bjtStates[qIdx];
        const nB = pinToNet[`${comp.id}:B`];
        const nC = pinToNet[`${comp.id}:C`];
        const nE = pinToNet[`${comp.id}:E`];
        if (st === 'cutoff') {
          stampTwoTerminal(nB, nE, 1e-10, 0);
          stampTwoTerminal(nC, nE, 1e-10, 0);
        } else if (st === 'saturated') {
          // Base-emitter forward diode: Vbe ~ 0.7 V, Rbe = 50 ohm
          stampTwoTerminal(nB, nE, 0.02, 0.7);
          // Collector-emitter saturated: Vce(sat) ~ 0.2 V, Rce = 20 ohm
          stampTwoTerminal(nC, nE, 0.05, 0.2);
        } else {
          // Active region: Ic = beta * Ib (VCCS from B-E to C-E)
          const gBe = 0.02; // 1 / 50 ohm
          const vBeOn = 0.7;
          const beta = 100;
          stampTwoTerminal(nB, nE, gBe, vBeOn);
          // Ic = beta * gBe * (Vb - Ve - vBeOn) flows from C to E
          const gm = beta * gBe;
          const uB = netIndex.get(nB);
          const uC = netIndex.get(nC);
          const uE = netIndex.get(nE);
          if (uC !== undefined) {
            if (uB !== undefined) A[uC][uB] += gm;
            if (uE !== undefined) A[uC][uE] -= gm;
            b[uC] += gm * vBeOn;
          }
          if (uE !== undefined) {
            if (uB !== undefined) A[uE][uB] -= gm;
            if (uE !== undefined) A[uE][uE] += gm;
            b[uE] -= gm * vBeOn;
          }
          stampTwoTerminal(nC, nE, 1e-6, 0);
        }
      }
    }

    const sol = solveLinearSystem(A, b);
    if (!sol) return null;

    const netVoltages = { [refNetId]: 0 };
    nonRefNets.forEach((n, idx) => {
      netVoltages[n.id] = sol[idx];
    });

    // Verify consistency
    const nextDiodeOn = diodes.map((comp) => {
      const vA = netVoltages[pinToNet[`${comp.id}:A`]] ?? 0;
      const vK = netVoltages[pinToNet[`${comp.id}:K`]] ?? 0;
      return vA - vK >= getDiodeVf(comp) - 1e-4;
    });

    const nextBjtStates = bjts.map((comp, idx) => {
      const vB = netVoltages[pinToNet[`${comp.id}:B`]] ?? 0;
      const vC = netVoltages[pinToNet[`${comp.id}:C`]] ?? 0;
      const vE = netVoltages[pinToNet[`${comp.id}:E`]] ?? 0;
      const vBE = vB - vE;
      const vCE = vC - vE;
      if (vBE < 0.7 - 1e-3) return 'cutoff';
      const ib = (vBE - 0.7) * 0.02;
      if (ib <= 1e-7) return 'cutoff';
      if (bjtStates[idx] === 'saturated') {
        const icSat = (vCE - 0.2) * 0.05;
        return icSat <= 100 * ib + 1e-4 ? 'saturated' : 'active';
      }
      if (bjtStates[idx] === 'active') {
        return vCE < 0.25 ? 'saturated' : 'active';
      }
      return vCE < 0.25 ? 'saturated' : 'active';
    });

    const consistent =
      nextDiodeOn.every((v, idx) => v === diodeOn[idx]) &&
      nextBjtStates.every((v, idx) => v === bjtStates[idx]);

    return { netVoltages, consistent, nextDiodeOn, nextBjtStates };
  }

  let diodeOn = diodes.map(() => false);
  let bjtStates = bjts.map(() => 'cutoff');
  let finalResult = null;

  // Iterative fixed-point search with damping cycle guard
  const visited = new Set();
  for (let iter = 0; iter < 32; iter++) {
    const key = `${diodeOn.map(Number).join('')}|${bjtStates.join(',')}`;
    if (visited.has(key)) break;
    visited.add(key);

    const res = solveForStates(diodeOn, bjtStates);
    if (!res) break;
    finalResult = res;
    if (res.consistent) break;
    diodeOn = res.nextDiodeOn;
    bjtStates = res.nextBjtStates;
  }

  // Fallback exhaustive search for small nonlinear counts (guaranteed exact operating point)
  if ((!finalResult || !finalResult.consistent) && diodes.length <= 4 && bjts.length <= 2) {
    const bjtModes = ['cutoff', 'saturated', 'active'];
    const totalD = 1 << diodes.length;
    const totalQ = Math.pow(3, bjts.length);
    outer: for (let dm = 0; dm < totalD; dm++) {
      const dTry = diodes.map((_, i) => Boolean(dm & (1 << i)));
      for (let qm = 0; qm < totalQ; qm++) {
        const qTry = [];
        let rem = qm;
        for (let q = 0; q < bjts.length; q++) {
          qTry.push(bjtModes[rem % 3]);
          rem = Math.floor(rem / 3);
        }
        const res = solveForStates(dTry, qTry);
        if (res && res.consistent) {
          diodeOn = dTry;
          bjtStates = qTry;
          finalResult = res;
          break outer;
        }
      }
    }
  }

  if (!finalResult) {
    return {
      valid: false,
      error: 'Could not solve circuit operating point.',
      refNetId,
      netVoltages: {},
      compResults: {},
      totalCurrent: 0,
      shortCircuit: false,
      activeWireIds: [],
    };
  }

  const netVoltages = finalResult.netVoltages;
  const compResults = {};
  let totalCurrent = 0;
  let shortCircuit = false;

  for (const comp of components) {
    if (comp.type === 'battery') {
      const vp = netVoltages[pinToNet[`${comp.id}:+`]] ?? 0;
      const vn = netVoltages[pinToNet[`${comp.id}:-`]] ?? 0;
      const vTerm = vp - vn;
      const vIdeal = Number(comp.value ?? 3);
      const current = (vIdeal - vTerm) * 2.0;
      totalCurrent += Math.max(0, current);
      if (pinToNet[`${comp.id}:+`] === pinToNet[`${comp.id}:-`] || current > 1.5) {
        shortCircuit = true;
      }
      compResults[comp.id] = {
        voltage: vTerm,
        current,
        power: vTerm * current,
        state: shortCircuit ? 'short' : 'source',
      };
    } else if (comp.type === 'vcc') {
      const vp = netVoltages[pinToNet[`${comp.id}:1`]] ?? 0;
      const vIdeal = Number(comp.value ?? 5);
      const current = (vIdeal - vp) * 2.0;
      totalCurrent += Math.max(0, current);
      if (pinToNet[`${comp.id}:1`] === refNetId || current > 1.5) {
        shortCircuit = true;
      }
      compResults[comp.id] = {
        voltage: vp,
        current,
        power: vp * current,
        state: shortCircuit ? 'short' : 'rail',
      };
    } else if (comp.type === 'resistor') {
      const v1 = netVoltages[pinToNet[`${comp.id}:1`]] ?? 0;
      const v2 = netVoltages[pinToNet[`${comp.id}:2`]] ?? 0;
      const v = v1 - v2;
      const r = normalizeResistance(comp.value);
      const current = v / r;
      compResults[comp.id] = {
        voltage: v,
        current,
        power: v * current,
        state: 'ok',
      };
    } else if (comp.type === 'switch') {
      const v1 = netVoltages[pinToNet[`${comp.id}:1`]] ?? 0;
      const v2 = netVoltages[pinToNet[`${comp.id}:2`]] ?? 0;
      const v = v1 - v2;
      const current = comp.closed ? v * 20.0 : 0;
      compResults[comp.id] = {
        voltage: v,
        current,
        power: Math.abs(v * current),
        state: comp.closed ? 'closed' : 'open',
      };
    } else if (comp.type === 'led' || comp.type === 'diode') {
      const idx = diodes.indexOf(comp);
      const vA = netVoltages[pinToNet[`${comp.id}:A`]] ?? 0;
      const vK = netVoltages[pinToNet[`${comp.id}:K`]] ?? 0;
      const v = vA - vK;
      const on = diodeOn[idx];
      const current = on ? Math.max(0, (v - getDiodeVf(comp)) * 0.1) : 0;
      let state = 'off';
      if (on && current > 0.0005) {
        state = comp.type === 'led' && current > 0.025 ? 'overcurrent' : 'lit';
      }
      compResults[comp.id] = {
        voltage: v,
        current,
        power: v * current,
        state,
      };
    } else if (comp.type === 'npn') {
      const idx = bjts.indexOf(comp);
      const st = bjtStates[idx];
      const vB = netVoltages[pinToNet[`${comp.id}:B`]] ?? 0;
      const vC = netVoltages[pinToNet[`${comp.id}:C`]] ?? 0;
      const vE = netVoltages[pinToNet[`${comp.id}:E`]] ?? 0;
      const vBE = vB - vE;
      const vCE = vC - vE;
      const ib = st === 'cutoff' ? 0 : Math.max(0, (vBE - 0.7) * 0.02);
      const ic = st === 'cutoff' ? 0 : st === 'saturated' ? Math.max(0, (vCE - 0.2) * 0.05) : 100 * ib;
      compResults[comp.id] = {
        voltage: vCE,
        vBE,
        current: ic,
        ib,
        power: vCE * ic + vBE * ib,
        state: st,
      };
    } else if (comp.type === 'capacitor') {
      const v1 = netVoltages[pinToNet[`${comp.id}:1`]] ?? 0;
      const v2 = netVoltages[pinToNet[`${comp.id}:2`]] ?? 0;
      compResults[comp.id] = {
        voltage: v1 - v2,
        current: 0,
        power: 0,
        state: 'dc-open',
      };
    } else if (comp.type === 'gnd' || comp.type === 'netlabel' || comp.type === 'nc') {
      const v = netVoltages[pinToNet[`${comp.id}:1`]] ?? 0;
      compResults[comp.id] = { voltage: v, current: 0, power: 0, state: 'ref' };
    }
  }

  // Mark wires attached to nets that touch at least 2 active-current pins
  const activeNetIds = new Set();
  for (const comp of components) {
    const res = compResults[comp.id];
    if (!res || Math.abs(res.current) < 0.0002) continue;
    for (const p of getPinWorldCoords(comp)) {
      const nid = pinToNet[p.key];
      if (nid) activeNetIds.add(nid);
    }
  }
  const activeWireIds = (schematic.wires || [])
    .filter((w) => activeNetIds.has(netInfo.wireToNet[w.id]))
    .map((w) => w.id);

  return {
    valid: true,
    error: null,
    refNetId,
    netVoltages,
    compResults,
    totalCurrent,
    shortCircuit,
    activeWireIds,
  };
}

/**
 * Electrical Rules Check (ERC): catches common drafting and electrical errors.
 */
export function runERC(schematic, netInfo = extractNets(schematic), sim = solveSchematic(schematic, netInfo)) {
  const issues = [];
  const components = schematic.components || [];
  const hasPower = components.some((c) => c.type === 'battery' || c.type === 'vcc');
  const hasVcc = components.some((c) => c.type === 'vcc');
  const hasGnd = components.some((c) => c.type === 'gnd');
  const hasBattery = components.some((c) => c.type === 'battery');

  if (!hasPower) {
    issues.push({
      severity: 'error',
      code: 'NO_POWER',
      message: 'No power source on the sheet. Add a Battery (B) or +V rail.',
      refs: [],
    });
  }
  if (hasVcc && !hasGnd && !hasBattery) {
    issues.push({
      severity: 'error',
      code: 'NO_GROUND',
      message: '+V rail has no Ground (GND) return symbol on the sheet.',
      refs: components.filter((c) => c.type === 'vcc').map((c) => c.ref),
    });
  }
  if (sim.shortCircuit) {
    issues.push({
      severity: 'error',
      code: 'SHORT_CIRCUIT',
      message: 'Short circuit detected: power source is connected directly to its return path.',
      refs: components.filter((c) => c.type === 'battery' || c.type === 'vcc').map((c) => c.ref),
    });
  }

  // LED overcurrent
  for (const comp of components) {
    if (comp.type === 'led') {
      const r = sim.compResults[comp.id];
      if (r && r.current > 0.025) {
        issues.push({
          severity: 'warn',
          code: 'LED_OVERCURRENT',
          message: `${comp.ref} is carrying ${formatCurrent(r.current)} (> 25 mA). Increase series resistance.`,
          refs: [comp.ref],
        });
      }
    }
  }

  // Duplicate reference designators
  const refSeen = new Map();
  for (const comp of components) {
    if (['gnd', 'netlabel', 'nc'].includes(comp.type)) continue;
    const ref = String(comp.ref || '').trim().toUpperCase();
    if (!ref) continue;
    if (!refSeen.has(ref)) refSeen.set(ref, []);
    refSeen.get(ref).push(comp.id);
  }
  for (const [ref, ids] of refSeen.entries()) {
    if (ids.length > 1) {
      issues.push({
        severity: 'warn',
        code: 'DUPLICATE_REF',
        message: `Duplicate designator "${ref}" appears on ${ids.length} components.`,
        refs: [ref],
      });
    }
  }

  // NC locations so floating pins deliberately marked NC do not warn
  const ncCoords = new Set(
    components.filter((c) => c.type === 'nc').map((c) => pointKey(c.x, c.y))
  );

  const netById = new Map(netInfo.nets.map((n) => [n.id, n]));
  for (const comp of components) {
    if (['gnd', 'vcc', 'netlabel', 'nc'].includes(comp.type)) continue;
    for (const pin of getPinWorldCoords(comp)) {
      const net = netById.get(netInfo.pinToNet[pin.key]);
      if (!net) continue;
      if (net.pins.length <= 1 && !ncCoords.has(pointKey(pin.x, pin.y))) {
        issues.push({
          severity: 'warn',
          code: 'FLOATING_PIN',
          message: `Unconnected pin ${comp.ref}.${pin.pinId}. Wire it or place a No-Connect (NC) mark.`,
          refs: [comp.ref],
        });
      }
    }
  }

  // Unmatched net labels
  const labelCounts = new Map();
  for (const comp of components) {
    if (comp.type !== 'netlabel') continue;
    const lbl = String(comp.label || '').trim().toUpperCase();
    if (!lbl) continue;
    labelCounts.set(lbl, (labelCounts.get(lbl) || 0) + 1);
  }
  for (const [lbl, count] of labelCounts.entries()) {
    if (count === 1) {
      issues.push({
        severity: 'warn',
        code: 'UNMATCHED_NETLABEL',
        message: `Net label "${lbl}" appears only once. Add another "${lbl}" flag to complete the invisible wire.`,
        refs: [lbl],
      });
    }
  }

  if (!issues.length) {
    issues.push({
      severity: 'pass',
      code: 'ERC_PASS',
      message: 'All electrical rules checks passed: no shorts, floating pins, or overcurrents.',
      refs: [],
    });
  }

  return issues;
}

export function generateNetlist(schematic, netInfo = extractNets(schematic)) {
  return netInfo.nets
    .filter((n) => n.pins.length > 0)
    .map((net) => ({
      id: net.id,
      name: net.name,
      isGround: net.isGround,
      isPower: net.isPower,
      color: net.color,
      nodes: net.pins
        .filter((p) => !p.compId.startsWith('nc_'))
        .map((p) => `${p.ref}.${p.pinId}`),
    }));
}

export function generateBOM(schematic) {
  const skipTypes = new Set(['gnd', 'vcc', 'netlabel', 'nc']);
  const groups = new Map();
  for (const comp of schematic.components || []) {
    if (skipTypes.has(comp.type)) continue;
    const valStr =
      comp.type === 'resistor'
        ? formatResistance(comp.value)
        : comp.type === 'battery'
          ? `${comp.value} V`
          : comp.type === 'led'
            ? `${(LED_COLORS[comp.color] || LED_COLORS.red).label} LED`
            : comp.type === 'switch'
              ? 'SPST Switch'
              : comp.type === 'diode'
                ? '1N4148 / Diode'
                : String(comp.value || COMPONENT_DEFS[comp.type]?.label || comp.type);
    const key = `${comp.type}|${valStr}`;
    if (!groups.has(key)) {
      groups.set(key, {
        type: COMPONENT_DEFS[comp.type]?.label || comp.type,
        value: valStr,
        refs: [],
        qty: 0,
      });
    }
    const g = groups.get(key);
    g.refs.push(comp.ref || comp.id);
    g.qty += 1;
  }
  return Array.from(groups.values());
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderComponentSvgBody(comp, standard = 'ANSI') {
  const stroke = '#15263a';
  const accent = '#1d5c94';
  const fillSheet = '#fbfaf6';
  switch (comp.type) {
    case 'battery':
      return (
        `<line x1="0" y1="-40" x2="0" y2="-10" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="-16" y1="-10" x2="16" y2="-10" stroke="${stroke}" stroke-width="2.8"/>` +
        `<line x1="-8" y1="-2" x2="8" y2="-2" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="-16" y1="6" x2="16" y2="6" stroke="${stroke}" stroke-width="2.8"/>` +
        `<line x1="-8" y1="14" x2="8" y2="14" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="0" y1="14" x2="0" y2="40" stroke="${stroke}" stroke-width="2.4"/>` +
        `<text x="-22" y="-14" font-size="11" font-family="monospace" font-weight="700" fill="${stroke}">+</text>`
      );
    case 'vcc':
      return (
        `<line x1="0" y1="20" x2="0" y2="-4" stroke="${stroke}" stroke-width="2.4"/>` +
        `<polygon points="0,-16 -9,-2 9,-2" fill="${stroke}"/>`
      );
    case 'gnd':
      return (
        `<line x1="0" y1="-20" x2="0" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="-14" y1="0" x2="14" y2="0" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="-9" y1="6" x2="9" y2="6" stroke="${stroke}" stroke-width="2.2"/>` +
        `<line x1="-4" y1="12" x2="4" y2="12" stroke="${stroke}" stroke-width="1.8"/>`
      );
    case 'resistor':
      if (standard === 'IEC') {
        return (
          `<line x1="-40" y1="0" x2="-22" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
          `<rect x="-22" y="-8" width="44" height="16" fill="${fillSheet}" stroke="${stroke}" stroke-width="2.4"/>` +
          `<line x1="22" y1="0" x2="40" y2="0" stroke="${stroke}" stroke-width="2.4"/>`
        );
      }
      return (
        `<line x1="-40" y1="0" x2="-24" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<polyline points="-24,0 -20,-9 -12,9 -4,-9 4,9 12,-9 20,9 24,0" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<line x1="24" y1="0" x2="40" y2="0" stroke="${stroke}" stroke-width="2.4"/>`
      );
    case 'led': {
      const lc = LED_COLORS[comp.color] || LED_COLORS.red;
      return (
        `<line x1="-40" y1="0" x2="-12" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<polygon points="-12,-12 -12,12 12,0" fill="${fillSheet}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<line x1="12" y1="-12" x2="12" y2="12" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="12" y1="0" x2="40" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<path d="M-2 -18l10 -10 M5 -28h3v3 M6 -14l10 -10 M13 -24h3v3" stroke="${lc.hex}" stroke-width="1.8" fill="none"/>`
      );
    }
    case 'diode':
      return (
        `<line x1="-40" y1="0" x2="-12" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<polygon points="-12,-12 -12,12 12,0" fill="${fillSheet}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<line x1="12" y1="-12" x2="12" y2="12" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="12" y1="0" x2="40" y2="0" stroke="${stroke}" stroke-width="2.4"/>`
      );
    case 'switch':
      return (
        `<line x1="-40" y1="0" x2="-18" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<circle cx="-18" cy="0" r="3.5" fill="${stroke}"/>` +
        `<circle cx="18" cy="0" r="3.5" fill="${stroke}"/>` +
        `<line x1="-18" y1="0" x2="16" y2="${comp.closed ? 0 : -15}" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="18" y1="0" x2="40" y2="0" stroke="${stroke}" stroke-width="2.4"/>`
      );
    case 'npn':
      return (
        `<line x1="-40" y1="0" x2="-10" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="-10" y1="-18" x2="-10" y2="18" stroke="${stroke}" stroke-width="3.2"/>` +
        `<line x1="-10" y1="-9" x2="20" y2="-24" stroke="${stroke}" stroke-width="2.2"/>` +
        `<line x1="20" y1="-24" x2="20" y2="-40" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="-10" y1="9" x2="20" y2="24" stroke="${stroke}" stroke-width="2.2"/>` +
        `<line x1="20" y1="24" x2="20" y2="40" stroke="${stroke}" stroke-width="2.4"/>` +
        `<polygon points="20,24 8,23 13,14" fill="${stroke}"/>`
      );
    case 'capacitor':
      return (
        `<line x1="-40" y1="0" x2="-6" y2="0" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="-6" y1="-14" x2="-6" y2="14" stroke="${stroke}" stroke-width="2.8"/>` +
        `<line x1="6" y1="-14" x2="6" y2="14" stroke="${stroke}" stroke-width="2.8"/>` +
        `<line x1="6" y1="0" x2="40" y2="0" stroke="${stroke}" stroke-width="2.4"/>`
      );
    case 'netlabel': {
      const txt = escapeXml(String(comp.label || 'NET').toUpperCase());
      const w = Math.max(46, txt.length * 8 + 16);
      return (
        `<polygon points="0,0 10,-11 ${w},-11 ${w},11 10,11" fill="#e7f1fa" stroke="${accent}" stroke-width="2"/>` +
        `<text x="${10 + (w - 10) / 2}" y="4" text-anchor="middle" font-size="10.5" font-family="monospace" font-weight="700" fill="${accent}">${txt}</text>`
      );
    }
    case 'nc':
      return (
        `<line x1="-7" y1="-7" x2="7" y2="7" stroke="#b3361f" stroke-width="2.4"/>` +
        `<line x1="7" y1="-7" x2="-7" y2="7" stroke="#b3361f" stroke-width="2.4"/>`
      );
    default:
      return '';
  }
}

// Include outlying drawings in both Fit and exported sheets.
export function sheetBounds(schematic) {
  let left = 0, top = 0, right = SHEET_W, bottom = SHEET_H;
  function include({ x, y }, pad) {
    left = Math.min(left, x - pad);
    right = Math.max(right, x + pad);
    top = Math.min(top, y - pad);
    bottom = Math.max(bottom, y + pad);
  }
  for (const part of schematic.components || []) include(part, 80);
  for (const wire of schematic.wires || []) for (const point of wire.points) include(point, 20);
  return { left, top, width: right - left, height: bottom - top };
}

export function exportSchematicSVG(schematic, opts = {}) {
  const standard = opts.standard || 'ANSI';
  const netInfo = extractNets(schematic);
  const title = escapeXml(schematic.title || 'Untitled Schematic');
  const wireMarkup = (schematic.wires || [])
    .map((w) => {
      const d = (w.points || [])
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x} ${p.y}`)
        .join(' ');
      return `<path d="${d}" fill="none" stroke="#15263a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('');

  const allDots = [...(schematic.junctions || []), ...netInfo.autoJunctions];
  const dotMarkup = allDots
    .map((j) => `<circle cx="${j.x}" cy="${j.y}" r="4.2" fill="#15263a"/>`)
    .join('');

  const compMarkup = (schematic.components || [])
    .map((comp) => {
      const body = renderComponentSvgBody(comp, standard);
      let labelText = '';
      if (comp.type === 'resistor') labelText = `${comp.ref} ${formatResistance(comp.value)}`;
      else if (comp.type === 'battery') labelText = `${comp.ref} ${comp.value} V`;
      else if (comp.type === 'vcc') labelText = comp.label || `+${comp.value} V`;
      else if (comp.type === 'npn') labelText = `${comp.ref} ${comp.value || '2N3904'}`;
      else if (comp.type === 'capacitor') labelText = `${comp.ref} ${comp.value || '100 nF'}`;
      else if (!['gnd', 'netlabel', 'nc'].includes(comp.type)) labelText = comp.ref;

      const labelSvg = labelText
        ? `<text x="0" y="-26" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#15263a">${escapeXml(labelText)}</text>`
        : '';
      return `<g transform="translate(${comp.x} ${comp.y})"><g transform="rotate(${comp.rot || 0})">${body}</g>${labelSvg}</g>`;
    })
    .join('');

  const { left, top, width, height } = sheetBounds(schematic);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height + 38}" role="img" aria-label="${title}">` +
    `<rect width="${width}" height="${height + 38}" fill="#fbfaf6"/>` +
    `<rect x="1" y="1" width="${width - 2}" height="${height + 36}" fill="none" stroke="#15263a" stroke-width="2"/>` +
    `<g transform="translate(${-left} ${-top})">${wireMarkup}${dotMarkup}${compMarkup}</g>` +
    `<rect x="1" y="${height}" width="${width - 2}" height="37" fill="#f1eee4" stroke="#15263a" stroke-width="1.5"/>` +
    `<text x="16" y="${height + 23}" font-size="13" font-family="monospace" font-weight="700" fill="#15263a">${title}</text>` +
    `<text x="${width - 16}" y="${height + 23}" text-anchor="end" font-size="11" font-family="monospace" fill="#4c5a68">Std: ${escapeXml(standard)} · ClassroomOS Schematics Studio</text>` +
    `</svg>`
  );
}

export function serializeSchematic(schematic) {
  return JSON.stringify(
    {
      format: 'classroomos-schematic',
      version: 1,
      title: String(schematic.title || 'Untitled Schematic').slice(0, 64),
      components: (schematic.components || []).map((c) => ({ ...c })),
      wires: (schematic.wires || []).map((w) => ({
        id: w.id,
        points: (w.points || []).map((p) => ({ x: p.x, y: p.y })),
      })),
      junctions: (schematic.junctions || []).map((j) => ({ x: j.x, y: j.y })),
    },
    null,
    2
  );
}

export function parseSchematic(raw) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!data || data.format !== 'classroomos-schematic' || data.version !== 1) {
    throw new Error('Expected a ClassroomOS schematic JSON file (version 1).');
  }
  if (!Array.isArray(data.components) || !Array.isArray(data.wires)) {
    throw new Error('Schematic is missing components or wires arrays.');
  }
  if (data.components.length > 80 || data.wires.length > 200) {
    throw new Error('Schematic exceeds size limit (80 parts / 200 wires).');
  }
  const components = data.components.map((c) => {
    if (!c || !COMPONENT_DEFS[c.type] || typeof c.id !== 'string') {
      throw new Error('Invalid component entry.');
    }
    if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) {
      throw new Error('Invalid component coordinates.');
    }
    return {
      id: c.id,
      type: c.type,
      ref: String(c.ref || c.id).slice(0, 16),
      x: c.x,
      y: c.y,
      rot: [0, 90, 180, 270].includes(c.rot) ? c.rot : 0,
      value: c.value ?? COMPONENT_DEFS[c.type].defaultValue,
      label: c.label !== undefined ? String(c.label).slice(0, 16) : undefined,
      color: c.color,
      closed: typeof c.closed === 'boolean' ? c.closed : undefined,
    };
  });
  const wires = data.wires.map((w) => {
    if (!w || typeof w.id !== 'string' || !Array.isArray(w.points) || w.points.length < 2) {
      throw new Error('Invalid wire entry.');
    }
    return {
      id: w.id,
      points: w.points.map((p) => {
        if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) {
          throw new Error('Invalid wire coordinate.');
        }
        return {
          x: p.x,
          y: p.y,
        };
      }),
    };
  });
  const junctions = Array.isArray(data.junctions)
    ? data.junctions
        .filter((j) => Number.isFinite(j?.x) && Number.isFinite(j?.y))
        .map((j) => ({
          x: j.x,
          y: j.y,
        }))
    : [];
  return {
    title: String(data.title || 'Imported Schematic').slice(0, 64),
    components,
    wires,
    junctions,
  };
}

export const PRESET_ORDER = [
  'pocket-light',
  'two-switch-and',
  'two-switch-or',
  'parallel-lights',
  'voltage-divider-nets',
  'transistor-button',
  'transistor-inverter',
  'blank',
];

export const PRESETS = {
  'pocket-light': {
    title: 'Pocket Light (Series Loop)',
    description: 'Two AA cells (3 V), switch SW1, 100 Ω resistor R1, and red LED D1 in one loop.',
    components: [
      { id: 'c1', type: 'battery', ref: 'B1', x: 140, y: 240, rot: 0, value: 3 },
      { id: 'c2', type: 'switch', ref: 'SW1', x: 280, y: 120, rot: 0, closed: true },
      { id: 'c3', type: 'resistor', ref: 'R1', x: 460, y: 120, rot: 0, value: 100 },
      { id: 'c4', type: 'led', ref: 'D1', x: 600, y: 240, rot: 90, color: 'red', value: 2.0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 140, y: 200 }, { x: 140, y: 120 }, { x: 240, y: 120 }] },
      { id: 'w2', points: [{ x: 320, y: 120 }, { x: 420, y: 120 }] },
      { id: 'w3', points: [{ x: 500, y: 120 }, { x: 600, y: 120 }, { x: 600, y: 200 }] },
      { id: 'w4', points: [{ x: 600, y: 280 }, { x: 600, y: 360 }, { x: 140, y: 360 }, { x: 140, y: 280 }] },
    ],
    junctions: [],
  },
  'two-switch-and': {
    title: 'Two-Switch Permission Light (AND)',
    description: 'SW1 and SW2 are in series: both switches must close before D1 lights.',
    components: [
      { id: 'c1', type: 'battery', ref: 'B1', x: 120, y: 240, rot: 0, value: 3 },
      { id: 'c2', type: 'switch', ref: 'SW1', x: 240, y: 120, rot: 0, closed: true },
      { id: 'c3', type: 'switch', ref: 'SW2', x: 400, y: 120, rot: 0, closed: false },
      { id: 'c4', type: 'resistor', ref: 'R1', x: 560, y: 120, rot: 0, value: 100 },
      { id: 'c5', type: 'led', ref: 'D1', x: 660, y: 240, rot: 90, color: 'red', value: 2.0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 120, y: 200 }, { x: 120, y: 120 }, { x: 200, y: 120 }] },
      { id: 'w2', points: [{ x: 280, y: 120 }, { x: 360, y: 120 }] },
      { id: 'w3', points: [{ x: 440, y: 120 }, { x: 520, y: 120 }] },
      { id: 'w4', points: [{ x: 600, y: 120 }, { x: 660, y: 120 }, { x: 660, y: 200 }] },
      { id: 'w5', points: [{ x: 660, y: 280 }, { x: 660, y: 360 }, { x: 120, y: 360 }, { x: 120, y: 280 }] },
    ],
    junctions: [],
  },
  'two-switch-or': {
    title: 'Either-Switch Call Light (OR)',
    description: 'SW1 and SW2 sit in parallel branches: closing either switch lights D1.',
    components: [
      { id: 'c1', type: 'battery', ref: 'B1', x: 120, y: 240, rot: 0, value: 3 },
      { id: 'c2', type: 'switch', ref: 'SW1', x: 300, y: 100, rot: 0, closed: true },
      { id: 'c3', type: 'switch', ref: 'SW2', x: 300, y: 200, rot: 0, closed: false },
      { id: 'c4', type: 'resistor', ref: 'R1', x: 480, y: 140, rot: 0, value: 100 },
      { id: 'c5', type: 'led', ref: 'D1', x: 640, y: 240, rot: 90, color: 'red', value: 2.0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 120, y: 200 }, { x: 120, y: 100 }, { x: 260, y: 100 }] },
      { id: 'w2', points: [{ x: 120, y: 200 }, { x: 260, y: 200 }] },
      { id: 'w3', points: [{ x: 340, y: 100 }, { x: 400, y: 100 }, { x: 400, y: 140 }, { x: 440, y: 140 }] },
      { id: 'w4', points: [{ x: 340, y: 200 }, { x: 400, y: 200 }, { x: 400, y: 140 }] },
      { id: 'w5', points: [{ x: 520, y: 140 }, { x: 640, y: 140 }, { x: 640, y: 200 }] },
      { id: 'w6', points: [{ x: 640, y: 280 }, { x: 640, y: 360 }, { x: 120, y: 360 }, { x: 120, y: 280 }] },
    ],
    junctions: [],
  },
  'parallel-lights': {
    title: 'Two-Room Parallel Lighting',
    description: 'Two independent LED branches across 3 V, each with its own 220 Ω resistor.',
    components: [
      { id: 'c1', type: 'battery', ref: 'B1', x: 140, y: 240, rot: 0, value: 3 },
      { id: 'c2', type: 'resistor', ref: 'R1', x: 360, y: 140, rot: 90, value: 220 },
      { id: 'c3', type: 'led', ref: 'D1', x: 360, y: 300, rot: 90, color: 'red', value: 2.0 },
      { id: 'c4', type: 'resistor', ref: 'R2', x: 560, y: 140, rot: 90, value: 220 },
      { id: 'c5', type: 'led', ref: 'D2', x: 560, y: 300, rot: 90, color: 'green', value: 2.2 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 140, y: 200 }, { x: 140, y: 80 }, { x: 560, y: 80 }, { x: 560, y: 100 }] },
      { id: 'w2', points: [{ x: 360, y: 80 }, { x: 360, y: 100 }] },
      { id: 'w3', points: [{ x: 360, y: 180 }, { x: 360, y: 260 }] },
      { id: 'w4', points: [{ x: 560, y: 180 }, { x: 560, y: 260 }] },
      { id: 'w5', points: [{ x: 140, y: 280 }, { x: 140, y: 380 }, { x: 560, y: 380 }, { x: 560, y: 340 }] },
      { id: 'w6', points: [{ x: 360, y: 340 }, { x: 360, y: 380 }] },
    ],
    junctions: [],
  },
  'voltage-divider-nets': {
    title: 'Divider + Net Labels & Dot Rule',
    description: 'Two matching SENSE net labels join invisibly; use Junction (J) on the crossing to test the dot rule.',
    components: [
      { id: 'c1', type: 'vcc', ref: 'V1', x: 200, y: 80, rot: 0, value: 5, label: '+5 V' },
      { id: 'c2', type: 'resistor', ref: 'R1', x: 200, y: 180, rot: 90, value: 10000 },
      { id: 'c3', type: 'resistor', ref: 'R2', x: 200, y: 320, rot: 90, value: 10000 },
      { id: 'c4', type: 'gnd', ref: 'GND1', x: 200, y: 400, rot: 0, value: 0 },
      { id: 'c5', type: 'netlabel', ref: 'NET1', x: 280, y: 240, rot: 0, label: 'SENSE' },
      { id: 'c6', type: 'netlabel', ref: 'NET2', x: 460, y: 240, rot: 180, label: 'SENSE' },
      { id: 'c7', type: 'resistor', ref: 'R3', x: 580, y: 240, rot: 0, value: 10000 },
      { id: 'c8', type: 'gnd', ref: 'GND2', x: 640, y: 380, rot: 0, value: 0 },
      { id: 'c9', type: 'vcc', ref: 'V2', x: 520, y: 80, rot: 0, value: 5, label: '+5 V' },
      { id: 'c10', type: 'resistor', ref: 'R4', x: 520, y: 160, rot: 90, value: 1000 },
      { id: 'c11', type: 'led', ref: 'D1', x: 520, y: 320, rot: 90, color: 'amber', value: 2.1 },
      { id: 'c12', type: 'gnd', ref: 'GND3', x: 520, y: 400, rot: 0, value: 0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 200, y: 100 }, { x: 200, y: 140 }] },
      { id: 'w2', points: [{ x: 200, y: 220 }, { x: 200, y: 280 }] },
      { id: 'w3', points: [{ x: 200, y: 240 }, { x: 280, y: 240 }] },
      { id: 'w4', points: [{ x: 200, y: 360 }, { x: 200, y: 380 }] },
      { id: 'w5', points: [{ x: 460, y: 240 }, { x: 540, y: 240 }] },
      { id: 'w6', points: [{ x: 620, y: 240 }, { x: 640, y: 240 }, { x: 640, y: 360 }] },
      { id: 'w7', points: [{ x: 520, y: 100 }, { x: 520, y: 120 }] },
      { id: 'w8', points: [{ x: 520, y: 200 }, { x: 520, y: 280 }] },
      { id: 'w9', points: [{ x: 520, y: 360 }, { x: 520, y: 380 }] },
    ],
    junctions: [],
  },
  'transistor-button': {
    title: 'Pushbutton Transistor Driver',
    description: 'SW1 feeds base current through R2 into Q1 (2N3904) to switch the 6 V LED load path.',
    components: [
      { id: 'c1', type: 'vcc', ref: 'V1', x: 140, y: 80, rot: 0, value: 6, label: '+6 V' },
      { id: 'c2', type: 'switch', ref: 'SW1', x: 140, y: 180, rot: 90, closed: false },
      { id: 'c3', type: 'resistor', ref: 'R2', x: 260, y: 260, rot: 0, value: 10000 },
      { id: 'c4', type: 'resistor', ref: 'R3', x: 360, y: 340, rot: 90, value: 100000 },
      { id: 'c5', type: 'gnd', ref: 'GND1', x: 360, y: 420, rot: 0, value: 0 },
      { id: 'c6', type: 'vcc', ref: 'V2', x: 560, y: 80, rot: 0, value: 6, label: '+6 V' },
      { id: 'c7', type: 'resistor', ref: 'R1', x: 560, y: 140, rot: 90, value: 1000 },
      { id: 'c8', type: 'led', ref: 'D1', x: 560, y: 220, rot: 90, color: 'red', value: 2.0 },
      { id: 'c9', type: 'npn', ref: 'Q1', x: 540, y: 320, rot: 0, value: '2N3904' },
      { id: 'c10', type: 'gnd', ref: 'GND2', x: 560, y: 420, rot: 0, value: 0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 140, y: 100 }, { x: 140, y: 140 }] },
      { id: 'w2', points: [{ x: 140, y: 220 }, { x: 140, y: 260 }, { x: 220, y: 260 }] },
      { id: 'w3', points: [{ x: 300, y: 260 }, { x: 460, y: 260 }, { x: 460, y: 320 }, { x: 500, y: 320 }] },
      { id: 'w4', points: [{ x: 360, y: 260 }, { x: 360, y: 300 }] },
      { id: 'w5', points: [{ x: 360, y: 380 }, { x: 360, y: 400 }] },
      { id: 'w6', points: [{ x: 560, y: 260 }, { x: 560, y: 280 }] },
      { id: 'w7', points: [{ x: 560, y: 360 }, { x: 560, y: 400 }] },
    ],
    junctions: [],
  },
  'transistor-inverter': {
    title: 'Transistor NOT Gate / Inverter',
    description: 'SW1 open → Q1 off → D1 lit. Close SW1 → Q1 pulls OUT low → D1 turns dark.',
    components: [
      { id: 'c1', type: 'vcc', ref: 'V1', x: 120, y: 80, rot: 0, value: 6, label: '+6 V' },
      { id: 'c2', type: 'switch', ref: 'SW1', x: 120, y: 180, rot: 90, closed: false },
      { id: 'c3', type: 'resistor', ref: 'R2', x: 220, y: 280, rot: 0, value: 10000 },
      { id: 'c4', type: 'resistor', ref: 'R3', x: 320, y: 360, rot: 90, value: 100000 },
      { id: 'c5', type: 'gnd', ref: 'GND1', x: 320, y: 440, rot: 0, value: 0 },
      { id: 'c6', type: 'vcc', ref: 'V2', x: 480, y: 80, rot: 0, value: 6, label: '+6 V' },
      { id: 'c7', type: 'resistor', ref: 'R1', x: 480, y: 160, rot: 90, value: 1000 },
      { id: 'c8', type: 'npn', ref: 'Q1', x: 460, y: 320, rot: 0, value: '2N3904' },
      { id: 'c9', type: 'gnd', ref: 'GND2', x: 480, y: 440, rot: 0, value: 0 },
      { id: 'c10', type: 'resistor', ref: 'R4', x: 600, y: 240, rot: 0, value: 1000 },
      { id: 'c11', type: 'led', ref: 'D1', x: 680, y: 320, rot: 90, color: 'red', value: 2.0 },
      { id: 'c12', type: 'gnd', ref: 'GND3', x: 680, y: 440, rot: 0, value: 0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 120, y: 100 }, { x: 120, y: 140 }] },
      { id: 'w2', points: [{ x: 120, y: 220 }, { x: 120, y: 280 }, { x: 180, y: 280 }] },
      { id: 'w3', points: [{ x: 260, y: 280 }, { x: 380, y: 280 }, { x: 380, y: 320 }, { x: 420, y: 320 }] },
      { id: 'w4', points: [{ x: 320, y: 280 }, { x: 320, y: 320 }] },
      { id: 'w5', points: [{ x: 320, y: 400 }, { x: 320, y: 420 }] },
      { id: 'w6', points: [{ x: 480, y: 100 }, { x: 480, y: 120 }] },
      { id: 'w7', points: [{ x: 480, y: 200 }, { x: 480, y: 280 }] },
      { id: 'w8', points: [{ x: 480, y: 240 }, { x: 560, y: 240 }] },
      { id: 'w9', points: [{ x: 640, y: 240 }, { x: 680, y: 240 }, { x: 680, y: 280 }] },
      { id: 'w10', points: [{ x: 680, y: 360 }, { x: 680, y: 420 }] },
      { id: 'w11', points: [{ x: 480, y: 360 }, { x: 480, y: 420 }] },
    ],
    junctions: [],
  },
  blank: {
    title: 'Blank Drafting Sheet',
    description: 'Start from a clean sheet: add power, loads, switches, or transistors and wire them orthogonally.',
    components: [],
    wires: [],
    junctions: [],
  },
};

export const LIBRARY_TO_PRESET = {
  light: 'pocket-light',
  'two-switch-and': 'two-switch-and',
  'two-switch-or': 'two-switch-or',
  'parallel-lights': 'parallel-lights',
  'transistor-button': 'transistor-button',
  'transistor-inverter': 'transistor-inverter',
};

export function clonePreset(id) {
  const src = PRESETS[id] || PRESETS['pocket-light'];
  return {
    title: src.title,
    description: src.description || '',
    components: src.components.map((c) => ({ ...c })),
    wires: src.wires.map((w) => ({
      id: w.id,
      points: w.points.map((p) => ({ x: p.x, y: p.y })),
    })),
    junctions: (src.junctions || []).map((j) => ({ x: j.x, y: j.y })),
  };
}

// Inject 1 A into the connected passive network. The resulting voltage equals R.
export function passiveResistance(schematic, nets, a, b) {
  if (a === b) return 0;
  const edges = [];
  for (const part of schematic.components) {
    if (part.type !== 'resistor' && !(part.type === 'switch' && part.closed)) continue;
    const [u,v] = getPinWorldCoords(part).map(pin => nets.pinToNet[pin.key]);
    edges.push([u,v,part.type === 'switch' ? 20 : 1 / normalizeResistance(part.value)]);
  }
  const connected = new Set([a]);
  for (const node of connected) {
    for (const [u,v] of edges) {
      if (u === node) connected.add(v);
      if (v === node) connected.add(u);
    }
  }
  if (!connected.delete(b)) return Infinity;
  const ids = [...connected];
  const matrix = ids.map(() => ids.map(() => 0));
  for (const [u,v,g] of edges) {
    const i = ids.indexOf(u), j = ids.indexOf(v);
    if (i >= 0) matrix[i][i] += g;
    if (j >= 0) matrix[j][j] += g;
    if (i >= 0 && j >= 0) {
      matrix[i][j] -= g;
      matrix[j][i] -= g;
    }
  }
  return solveLinearSystem(matrix, ids.map(id => Number(id === a)))?.[0] ?? Infinity;
}
