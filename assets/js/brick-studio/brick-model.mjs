/* brick-model.mjs — Pure placement, structural support, BOM, and kit bagging logic.
 *
 * Zero DOM or Three.js dependencies so all geometry grid checks, parts lists,
 * and bag-planning algorithms run identically in browser and `node --test`.
 */

import { COLOR_MAP, COLORS, PART_MAP, STARTER_KITS, SYSTEM_SPECS } from './brick-catalog.mjs';

const CATEGORY_ORDER = {
  plates: 0,
  bricks: 1,
  slopes: 2,
  special: 3,
  tiles: 4,
};

const CATEGORY_LABELS = {
  plates: 'Plates',
  bricks: 'Bricks',
  slopes: 'Slopes & Arches',
  special: 'Special & Technic',
  tiles: 'Tiles',
};

export function normalizeRotation(rot = 0) {
  const r = ((Math.round(Number(rot) || 0) % 360) + 360) % 360;
  if (r === 90 || r === 180 || r === 270) return r;
  return 0;
}

export function getPartFootprint(partId, rot = 0) {
  const part = PART_MAP[partId];
  if (!part) throw new Error(`Unknown brick part: ${partId}`);
  const r = normalizeRotation(rot);
  const W = part.studsX;
  const D = part.studsZ;
  const baseCells = part.cells
    ? part.cells
    : Array.from({ length: W * D }, (_, i) => [i % W, Math.floor(i / W)]);

  const cells = baseCells.map(([dx, dz]) => {
    if (r === 90) return [D - 1 - dz, dx];
    if (r === 180) return [W - 1 - dx, D - 1 - dz];
    if (r === 270) return [dz, W - 1 - dx];
    return [dx, dz];
  });

  const spanX = r === 90 || r === 270 ? D : W;
  const spanZ = r === 90 || r === 270 ? W : D;
  return { cells, spanX, spanZ, plates: part.plates };
}

export function occupiedCells(brick) {
  const part = PART_MAP[brick.partId];
  if (!part) return [];
  const { cells } = getPartFootprint(brick.partId, brick.rot);
  const out = [];
  for (let dy = 0; dy < part.plates; dy++) {
    const y = brick.y + dy;
    for (const [dx, dz] of cells) {
      out.push({ x: brick.x + dx, y, z: brick.z + dz });
    }
  }
  return out;
}

export function cellKey(x, y, z) {
  return `${x},${y},${z}`;
}

export function buildOccupancyMap(bricks, ignoreId = null) {
  const map = new Map();
  for (const brick of bricks) {
    if (ignoreId !== null && brick.id === ignoreId) continue;
    for (const cell of occupiedCells(brick)) {
      map.set(cellKey(cell.x, cell.y, cell.z), brick.id);
    }
  }
  return map;
}

export function canPlace(bricks, candidate, gridSize = SYSTEM_SPECS.gridSize, ignoreId = null) {
  const part = PART_MAP[candidate.partId];
  if (!part) return { ok: false, reason: 'Unknown part type.' };
  if (!COLOR_MAP[candidate.colorId]) return { ok: false, reason: 'Unknown color.' };
  if (candidate.y < 0 || !Number.isInteger(candidate.y)) {
    return { ok: false, reason: 'Height must be a non-negative integer plate level.' };
  }

  const cells = occupiedCells(candidate);
  const occupied = buildOccupancyMap(bricks, ignoreId);

  for (const c of cells) {
    if (c.x < 0 || c.z < 0 || c.x >= gridSize.x || c.z >= gridSize.z) {
      return { ok: false, reason: 'Part extends outside the 16×16 baseplate.' };
    }
    if (occupied.has(cellKey(c.x, c.y, c.z))) {
      return { ok: false, reason: 'Overlaps an existing brick.' };
    }
  }
  return { ok: true, reason: '' };
}

export function findLandingY(bricks, partId, x, z, rot = 0, minY = 0, gridSize = SYSTEM_SPECS.gridSize) {
  const part = PART_MAP[partId];
  if (!part) return null;
  const { cells } = getPartFootprint(partId, rot);
  for (const [dx, dz] of cells) {
    const gx = x + dx;
    const gz = z + dz;
    if (gx < 0 || gz < 0 || gx >= gridSize.x || gz >= gridSize.z) return null;
  }

  const occupied = buildOccupancyMap(bricks);
  let maxTopBelow = 0;
  const startY = Math.max(0, Math.floor(minY));

  for (const [dx, dz] of cells) {
    const gx = x + dx;
    const gz = z + dz;
    for (let y = 0; y <= 120; y++) {
      if (occupied.has(cellKey(gx, y, gz))) {
        maxTopBelow = Math.max(maxTopBelow, y + 1);
      }
    }
  }

  let candidateY = Math.max(startY, maxTopBelow);
  for (let guard = 0; guard < 120; guard++) {
    const test = { partId, colorId: 'red', x, y: candidateY, z, rot };
    if (canPlace(bricks, test, gridSize).ok) return candidateY;
    candidateY++;
  }
  return null;
}

export function supportReport(bricks) {
  if (!bricks.length) {
    return { supportedCount: 0, floatingIds: [], warnings: [] };
  }
  const byId = new Map(bricks.map((b) => [b.id, b]));
  const occupied = buildOccupancyMap(bricks);

  // Build undirected structural graph between vertically touching bricks (studs/clutch)
  const neighbors = new Map(bricks.map((b) => [b.id, new Set()]));
  for (const brick of bricks) {
    const part = PART_MAP[brick.partId];
    if (!part) continue;
    const { cells } = getPartFootprint(brick.partId, brick.rot);
    for (const [dx, dz] of cells) {
      const belowId = occupied.get(cellKey(brick.x + dx, brick.y - 1, brick.z + dz));
      if (belowId !== undefined && belowId !== brick.id) {
        neighbors.get(brick.id).add(belowId);
        neighbors.get(belowId).add(brick.id);
      }
    }
  }

  const grounded = new Set();
  const queue = [];
  for (const brick of bricks) {
    if (brick.y === 0) {
      grounded.add(brick.id);
      queue.push(brick.id);
    }
  }
  while (queue.length) {
    const id = queue.shift();
    for (const next of neighbors.get(id) || []) {
      if (!grounded.has(next)) {
        grounded.add(next);
        queue.push(next);
      }
    }
  }

  const floatingIds = [];
  const warnings = [];
  for (const brick of bricks) {
    if (!grounded.has(brick.id)) {
      floatingIds.push(brick.id);
      const part = PART_MAP[brick.partId];
      warnings.push(`${part ? part.name : brick.partId} at (${brick.x}, ${brick.z}, L${brick.y}) is floating without baseplate support.`);
    }
  }

  // Also flag bricks sitting directly on studless tiles if they have no other stud support
  for (const brick of bricks) {
    if (!grounded.has(brick.id) || brick.y === 0) continue;
    const { cells } = getPartFootprint(brick.partId, brick.rot);
    let hasStudBelow = false;
    let onlyTilesBelow = false;
    for (const [dx, dz] of cells) {
      const belowId = occupied.get(cellKey(brick.x + dx, brick.y - 1, brick.z + dz));
      if (belowId === undefined) continue;
      const belowPart = PART_MAP[byId.get(belowId)?.partId];
      if (belowPart?.hasStuds) hasStudBelow = true;
      else if (belowPart) onlyTilesBelow = true;
    }
    if (!hasStudBelow && onlyTilesBelow) {
      const part = PART_MAP[brick.partId];
      warnings.push(`${part ? part.name : brick.partId} at (${brick.x}, ${brick.z}, L${brick.y}) rests on a studless tile and will slide unless tied from the side.`);
    }
  }

  return {
    supportedCount: grounded.size,
    floatingIds,
    warnings,
  };
}

export function createProject(presetId = 'lighthouse') {
  const preset = STARTER_KITS[presetId] || STARTER_KITS.blank;
  let nextId = 1;
  const bricks = preset.bricks.map((b) => ({
    id: nextId++,
    partId: b.partId,
    colorId: b.colorId,
    x: b.x,
    y: b.y,
    z: b.z,
    rot: normalizeRotation(b.rot),
  }));
  return {
    schema: 'classroomos.brickkit.v1',
    name: preset.name,
    presetId: preset.id,
    gridSize: { ...SYSTEM_SPECS.gridSize },
    nextId,
    bricks,
  };
}

export function serializeProject(project) {
  return JSON.stringify(
    {
      schema: 'classroomos.brickkit.v1',
      name: String(project.name || 'My Brick Kit').slice(0, 80),
      gridSize: project.gridSize || { ...SYSTEM_SPECS.gridSize },
      bricks: project.bricks.map(({ id, partId, colorId, x, y, z, rot }) => ({
        id,
        partId,
        colorId,
        x,
        y,
        z,
        rot: normalizeRotation(rot),
      })),
    },
    null,
    2
  );
}

export function parseProject(jsonText) {
  const data = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  if (!data || !Array.isArray(data.bricks)) {
    throw new Error('Project file must contain a "bricks" array.');
  }
  const gridSize = {
    x: Number(data.gridSize?.x) || SYSTEM_SPECS.gridSize.x,
    z: Number(data.gridSize?.z) || SYSTEM_SPECS.gridSize.z,
  };
  let maxId = 0;
  const accepted = [];
  for (const raw of data.bricks) {
    if (!PART_MAP[raw.partId]) throw new Error(`Unsupported part "${raw.partId}" in project.`);
    const colorId = COLOR_MAP[raw.colorId] ? raw.colorId : COLORS[0].id;
    const id = Number.isInteger(raw.id) && raw.id > 0 ? raw.id : maxId + 1;
    maxId = Math.max(maxId, id);
    const candidate = {
      id,
      partId: raw.partId,
      colorId,
      x: Math.trunc(Number(raw.x) || 0),
      y: Math.trunc(Number(raw.y) || 0),
      z: Math.trunc(Number(raw.z) || 0),
      rot: normalizeRotation(raw.rot),
    };
    const check = canPlace(accepted, candidate, gridSize);
    if (!check.ok) throw new Error(`Invalid brick placement (${candidate.partId}): ${check.reason}`);
    accepted.push(candidate);
  }
  return {
    schema: 'classroomos.brickkit.v1',
    name: String(data.name || 'Imported Brick Kit').slice(0, 80),
    presetId: 'custom',
    gridSize,
    nextId: maxId + 1,
    bricks: accepted,
  };
}

export function buildPartsList(bricks, opts = {}) {
  const { sortBy = 'category', category = 'all', color = 'all', bagMap = null } = opts;
  const lots = new Map();
  const uniqueMolds = new Set();
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  let maxPlateY = 0;

  for (const brick of bricks) {
    const part = PART_MAP[brick.partId];
    const col = COLOR_MAP[brick.colorId];
    if (!part || !col) continue;
    uniqueMolds.add(part.id);

    const { spanX, spanZ } = getPartFootprint(part.id, brick.rot);
    minX = Math.min(minX, brick.x);
    minZ = Math.min(minZ, brick.z);
    maxX = Math.max(maxX, brick.x + spanX);
    maxZ = Math.max(maxZ, brick.z + spanZ);
    maxPlateY = Math.max(maxPlateY, brick.y + part.plates);

    if (category !== 'all' && part.category !== category) continue;
    if (color !== 'all' && col.id !== color) continue;

    const key = `${part.id}::${col.id}`;
    let entry = lots.get(key);
    if (!entry) {
      entry = {
        key,
        partId: part.id,
        code: part.code,
        name: part.name,
        category: part.category,
        categoryLabel: CATEGORY_LABELS[part.category] || part.category,
        colorId: col.id,
        colorName: col.name,
        colorHex: col.hex,
        studsX: part.studsX,
        studsZ: part.studsZ,
        plates: part.plates,
        count: 0,
        unitMassG: part.massG,
        totalMassG: 0,
        bagsSet: new Set(),
      };
      lots.set(key, entry);
    }
    entry.count += 1;
    entry.totalMassG = Number((entry.count * entry.unitMassG).toFixed(2));
    if (bagMap && bagMap.has(brick.id)) {
      entry.bagsSet.add(bagMap.get(brick.id));
    }
  }

  const items = [...lots.values()].map(({ bagsSet, ...rest }) => ({
    ...rest,
    bags: [...bagsSet].sort((a, b) => a - b),
  }));

  items.sort((a, b) => {
    if (sortBy === 'count') return b.count - a.count || a.name.localeCompare(b.name);
    if (sortBy === 'color') return a.colorName.localeCompare(b.colorName) || a.name.localeCompare(b.name);
    if (sortBy === 'code') return a.code.localeCompare(b.code) || a.colorName.localeCompare(b.colorName);
    return (
      (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9) ||
      a.studsX * a.studsZ - b.studsX * b.studsZ ||
      a.name.localeCompare(b.name) ||
      a.colorName.localeCompare(b.colorName)
    );
  });

  const totalPieces = items.reduce((s, x) => s + x.count, 0);
  const totalMassG = Number(items.reduce((s, x) => s + x.totalMassG, 0).toFixed(1));
  const footprintStuds = bricks.length
    ? { x: maxX - minX, z: maxZ - minZ }
    : { x: 0, z: 0 };
  const dimensionsMm = {
    x: Number((footprintStuds.x * SYSTEM_SPECS.studPitch).toFixed(1)),
    z: Number((footprintStuds.z * SYSTEM_SPECS.studPitch).toFixed(1)),
    y: Number((maxPlateY * SYSTEM_SPECS.plateHeight).toFixed(1)),
  };

  return {
    items,
    summary: {
      totalPieces,
      uniqueLots: items.length,
      uniqueMolds: uniqueMolds.size,
      totalMassG,
      footprintStuds,
      dimensionsMm,
    },
  };
}

function csvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function partsListToCsv(bom) {
  const header = ['Part Code', 'Part Name', 'Category', 'Color', 'Size (Studs)', 'Height (Plates)', 'Qty', 'Bags', 'Unit Mass (g)', 'Total Mass (g)'];
  const rows = [header.map(csvCell).join(',')];
  for (const item of bom.items) {
    rows.push(
      [
        item.code,
        item.name,
        item.categoryLabel,
        item.colorName,
        `${item.studsX}x${item.studsZ}`,
        item.plates,
        item.count,
        item.bags.length ? item.bags.map((n) => `Bag ${n}`).join(' ') : 'Unassigned',
        item.unitMassG.toFixed(2),
        item.totalMassG.toFixed(2),
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return rows.join('\n') + '\n';
}

function computeDirectDependencies(bricks) {
  const occupied = buildOccupancyMap(bricks);
  const deps = new Map(bricks.map((b) => [b.id, new Set()]));
  for (const brick of bricks) {
    const { cells } = getPartFootprint(brick.partId, brick.rot);
    for (const [dx, dz] of cells) {
      const belowId = occupied.get(cellKey(brick.x + dx, brick.y - 1, brick.z + dz));
      if (belowId !== undefined && belowId !== brick.id) {
        deps.get(brick.id).add(belowId);
      }
    }
  }
  return deps;
}

function phaseName(index, totalBags, minY, maxY) {
  if (totalBags === 1) return 'Complete Build';
  if (index === 0) return 'Base & Foundation';
  if (index === totalBags - 1) return maxY >= 9 ? 'Roof & Finishing Details' : 'Upper Details & Caps';
  if (minY <= 3) return 'Lower Structure';
  return `Mid Structure · Course ${index + 1}`;
}

function buildStepsForBricks(orderedBricks, startStepNum) {
  const steps = [];
  let stepNum = startStepNum;
  let i = 0;
  while (i < orderedBricks.length) {
    const first = orderedBricks[i];
    const group = [first];
    let j = i + 1;
    // Group up to 4 bricks on the same plate layer (or matching part+color on adjacent layer)
    while (j < orderedBricks.length && group.length < 4) {
      const next = orderedBricks[j];
      const sameLayer = next.y === first.y;
      const sameLot = next.partId === first.partId && next.colorId === first.colorId;
      if (sameLayer && (sameLot || group.length < 2)) {
        group.push(next);
        j++;
      } else {
        break;
      }
    }
    const summaryMap = new Map();
    for (const b of group) {
      const part = PART_MAP[b.partId];
      const col = COLOR_MAP[b.colorId];
      const k = `${b.partId}::${b.colorId}`;
      const existing = summaryMap.get(k);
      if (existing) existing.count++;
      else summaryMap.set(k, { partId: b.partId, code: part.code, name: part.name, colorId: b.colorId, colorName: col.name, colorHex: col.hex, count: 1 });
    }
    steps.push({
      stepNumber: stepNum++,
      layerY: first.y,
      bricks: group,
      brickIds: group.map((b) => b.id),
      parts: [...summaryMap.values()],
    });
    i = j;
  }
  return { steps, nextStepNum: stepNum };
}

export function planKitBags(bricks, opts = {}) {
  const strategy = ['phase', 'color', 'type'].includes(opts.strategy) ? opts.strategy : 'phase';
  const targetPerBag = Math.max(4, Math.min(40, Math.round(Number(opts.targetPerBag) || 12)));

  if (!bricks.length) {
    return {
      strategy,
      targetPerBag,
      bags: [],
      orderedBricks: [],
      bagByBrickId: new Map(),
      stepByBrickId: new Map(),
      metrics: {
        bagCount: 0,
        totalSteps: 0,
        avgPiecesPerBag: 0,
        avgUniqueLotsPerBag: 0,
        dependencyViolations: 0,
        filamentSwaps: 0,
        efficiencyScore: 100,
        notes: 'Place bricks on the baseplate to generate kit bags and assembly steps.',
      },
    };
  }

  const deps = computeDirectDependencies(bricks);
  const sortBottomUp = (list) =>
    [...list].sort((a, b) => {
      const pa = PART_MAP[a.partId];
      const pb = PART_MAP[b.partId];
      return (
        a.y - b.y ||
        (CATEGORY_ORDER[pa.category] ?? 9) - (CATEGORY_ORDER[pb.category] ?? 9) ||
        a.partId.localeCompare(b.partId) ||
        a.colorId.localeCompare(b.colorId) ||
        a.z - b.z ||
        a.x - b.x ||
        a.id - b.id
      );
    });

  const sortedAll = sortBottomUp(bricks);
  let rawBags = [];

  if (strategy === 'phase') {
    const desiredBags = Math.max(1, Math.min(8, Math.ceil(sortedAll.length / targetPerBag)));
    // Partition along y-layer transitions so bricks on the same course stay together whenever possible
    const layers = [];
    for (const b of sortedAll) {
      const last = layers[layers.length - 1];
      if (last && last.y === b.y) last.bricks.push(b);
      else layers.push({ y: b.y, bricks: [b] });
    }
    const idealSize = sortedAll.length / desiredBags;
    let current = [];
    for (let li = 0; li < layers.length; li++) {
      const layer = layers[li];
      // If a single layer is huge, split inside the layer only after filling target
      if (layer.bricks.length > targetPerBag * 1.4) {
        for (const b of layer.bricks) {
          current.push(b);
          if (current.length >= targetPerBag && rawBags.length < desiredBags - 1) {
            rawBags.push({ title: '', bricks: current });
            current = [];
          }
        }
        continue;
      }
      const wouldExceed = current.length > 0 && current.length + layer.bricks.length > idealSize * 1.25 && rawBags.length < desiredBags - 1;
      if (wouldExceed) {
        rawBags.push({ title: '', bricks: current });
        current = [];
      }
      current.push(...layer.bricks);
    }
    if (current.length) rawBags.push({ title: '', bricks: current });

    rawBags = rawBags.map((bag, idx) => {
      const minY = Math.min(...bag.bricks.map((b) => b.y));
      const maxY = Math.max(...bag.bricks.map((b) => b.y));
      return {
        title: phaseName(idx, rawBags.length, minY, maxY),
        bricks: sortBottomUp(bag.bricks),
      };
    });
  } else if (strategy === 'color') {
    const byColor = new Map();
    for (const b of sortedAll) {
      if (!byColor.has(b.colorId)) byColor.set(b.colorId, []);
      byColor.get(b.colorId).push(b);
    }
    const groups = [...byColor.entries()].sort((a, b) => b[1].length - a[1].length);
    for (const [colorId, list] of groups) {
      const col = COLOR_MAP[colorId];
      rawBags.push({
        title: `${col ? col.name : colorId} Filament Batch`,
        bricks: sortBottomUp(list),
      });
    }
  } else {
    const byCat = new Map();
    for (const b of sortedAll) {
      const cat = PART_MAP[b.partId].category;
      if (!byCat.has(cat)) byCat.set(cat, []);
      byCat.get(cat).push(b);
    }
    const groups = [...byCat.entries()].sort((a, b) => (CATEGORY_ORDER[a[0]] ?? 9) - (CATEGORY_ORDER[b[0]] ?? 9));
    for (const [cat, list] of groups) {
      rawBags.push({
        title: `${CATEGORY_LABELS[cat] || cat} Tray`,
        bricks: sortBottomUp(list),
      });
    }
  }

  const bagByBrickId = new Map();
  const stepByBrickId = new Map();
  let stepCounter = 1;
  const bags = rawBags.map((raw, idx) => {
    const bagNumber = idx + 1;
    const { steps, nextStepNum } = buildStepsForBricks(raw.bricks, stepCounter);
    stepCounter = nextStepNum;
    const lotKeys = new Set();
    const colorSet = new Set();
    let massG = 0;
    for (const b of raw.bricks) {
      bagByBrickId.set(b.id, bagNumber);
      lotKeys.add(`${b.partId}::${b.colorId}`);
      colorSet.add(b.colorId);
      massG += PART_MAP[b.partId].massG;
    }
    for (const step of steps) {
      for (const id of step.brickIds) stepByBrickId.set(id, step.stepNumber);
    }
    const bom = buildPartsList(raw.bricks, { sortBy: 'category' });
    return {
      bagNumber,
      title: raw.title,
      pieceCount: raw.bricks.length,
      uniqueLots: lotKeys.size,
      colors: [...colorSet],
      massG: Number(massG.toFixed(1)),
      bricks: raw.bricks,
      steps,
      parts: bom.items,
    };
  });

  // Dependency violation: brick sits directly on a brick assigned to a strictly later bag
  let dependencyViolations = 0;
  for (const b of bricks) {
    const bagOfB = bagByBrickId.get(b.id);
    for (const parentId of deps.get(b.id) || []) {
      const bagOfParent = bagByBrickId.get(parentId);
      if (bagOfParent > bagOfB) {
        dependencyViolations++;
        break;
      }
    }
  }

  // Filament swaps if printing bag-by-bag
  let filamentSwaps = 0;
  let lastColor = null;
  for (const bag of bags) {
    for (const colorId of bag.colors) {
      if (lastColor !== null && lastColor !== colorId) filamentSwaps++;
      lastColor = colorId;
    }
  }

  const orderedBricks = bags.flatMap((bag) => bag.bricks);
  const avgPiecesPerBag = Number((bricks.length / bags.length).toFixed(1));
  const avgUniqueLotsPerBag = Number(
    (bags.reduce((s, bag) => s + bag.uniqueLots, 0) / bags.length).toFixed(1)
  );
  const totalSteps = stepCounter - 1;

  // Efficiency score rewards low dependency violations, compact per-bag lot count, and low clutter
  const lotPenalty = Math.max(0, avgUniqueLotsPerBag - 5) * 3.5;
  const depPenalty = dependencyViolations * 10;
  const swapPenalty = strategy === 'color' ? 0 : Math.min(18, filamentSwaps * 0.9);
  const efficiencyScore = Math.max(25, Math.min(100, Math.round(100 - depPenalty - lotPenalty - swapPenalty)));

  let notes = '';
  if (strategy === 'phase') {
    notes = `Bottom-up kit bags keep ${dependencyViolations} order conflict(s) so builders finish Bag 1 before opening Bag 2, averaging ${avgUniqueLotsPerBag} unique part-color lots per bag.`;
  } else if (strategy === 'color') {
    notes = `Filament-batch bags group parts by spool color (${filamentSwaps} color transitions total), ideal for 3D printing—though ${dependencyViolations} brick(s) depend on earlier layers from other color bags.`;
  } else {
    notes = `Hardware-tray sorting groups identical molds for workshop bins, leaving ${dependencyViolations} cross-layer dependency(ies) to assemble out of bin order.`;
  }

  return {
    strategy,
    targetPerBag,
    bags,
    orderedBricks,
    bagByBrickId,
    stepByBrickId,
    metrics: {
      bagCount: bags.length,
      totalSteps,
      avgPiecesPerBag,
      avgUniqueLotsPerBag,
      dependencyViolations,
      filamentSwaps,
      efficiencyScore,
      notes,
    },
  };
}

export function bagPlanToMarkdown(project, bom, bagPlan) {
  const lines = [
    `# ${project.name || 'Brick Kit'} — Packing & Assembly Guide`,
    '',
    `- **Total Pieces:** ${bom.summary.totalPieces}`,
    `- **Unique Part-Color Lots:** ${bom.summary.uniqueLots} (${bom.summary.uniqueMolds} unique molds)`,
    `- **Estimated ABS/PLA Mass:** ${bom.summary.totalMassG} g`,
    `- **Model Dimensions:** ${bom.summary.dimensionsMm.x} × ${bom.summary.dimensionsMm.z} × ${bom.summary.dimensionsMm.y} mm`,
    `- **Bagging Strategy:** ${bagPlan.strategy.toUpperCase()} (${bagPlan.metrics.bagCount} bags, ${bagPlan.metrics.totalSteps} steps, ${bagPlan.metrics.dependencyViolations} order conflicts)`,
    '',
    bagPlan.metrics.notes,
    '',
  ];

  for (const bag of bagPlan.bags) {
    lines.push(`## Bag ${bag.bagNumber}: ${bag.title}`);
    lines.push(`_${bag.pieceCount} pieces · ${bag.uniqueLots} unique lots · ${bag.massG} g_`, '');
    lines.push('### Packing List');
    for (const item of bag.parts) {
      lines.push(`- **${item.count}×** ${item.colorName} ${item.name} (#${item.code})`);
    }
    lines.push('', '### Assembly Steps');
    for (const step of bag.steps) {
      const partSummary = step.parts.map((p) => `${p.count}× ${p.colorName} ${p.name}`).join(', ');
      lines.push(`${step.stepNumber}. **Layer ${step.layerY + 1}:** ${partSummary}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
