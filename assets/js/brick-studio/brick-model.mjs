/* brick-model.mjs — Pure placement, structural support, BOM, and kit bagging logic.
 *
 * Zero DOM or Three.js dependencies so all geometry grid checks, parts lists,
 * and bag-planning algorithms run identically in browser and `node --test`.
 */

import { COLOR_MAP, COLORS, PART_MAP, STARTER_KITS, SYSTEM_SPECS, getPartStudCells } from './brick-catalog.mjs';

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
      return { ok: false, reason: `Part extends outside the ${gridSize.x}×${gridSize.z} baseplate.` };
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

export function findLandingYFromSurface(bricks, partId, x, z, rot = 0, surfaceY = 0, gridSize = SYSTEM_SPECS.gridSize) {
  const part = PART_MAP[partId];
  if (!part) return null;
  const { cells } = getPartFootprint(partId, rot);
  for (const [dx, dz] of cells) {
    const gx = x + dx;
    const gz = z + dz;
    if (gx < 0 || gz < 0 || gx >= gridSize.x || gz >= gridSize.z) return null;
  }

  let candidateY = Math.max(0, Math.floor(surfaceY));
  for (let guard = 0; guard < 120; guard++) {
    const test = { partId, colorId: 'red', x, y: candidateY, z, rot };
    if (canPlace(bricks, test, gridSize).ok) return candidateY;
    candidateY++;
  }
  return null;
}

export function mirrorBrickPlacement(candidate, gridSize = SYSTEM_SPECS.gridSize) {
  const part = PART_MAP[candidate.partId];
  if (!part) throw new Error(`Unknown brick part: ${candidate.partId}`);
  const rot = normalizeRotation(candidate.rot);
  const { spanX } = getPartFootprint(candidate.partId, rot);
  const mx = gridSize.x - candidate.x - spanX;

  let mRot = rot;
  if (part.shape === 'slope' || part.shape === 'invSlope' || part.shape === 'cheese' || part.shape === 'wedge') {
    if (rot === 90) mRot = 270;
    else if (rot === 270) mRot = 90;
  } else if (part.shape === 'corner' || part.shape === 'slopeCorner') {
    if (rot === 0) mRot = 90;
    else if (rot === 90) mRot = 0;
    else if (rot === 180) mRot = 270;
    else if (rot === 270) mRot = 180;
  }

  const mirrored = {
    ...candidate,
    // Handed parts (left/right wedges) swap to their mirror-image mold
    partId: part.mirrorPartId && PART_MAP[part.mirrorPartId] ? part.mirrorPartId : candidate.partId,
    x: mx,
    rot: mRot,
  };

  const primaryCells = new Set(occupiedCells(candidate).map((c) => cellKey(c.x, c.y, c.z)));
  const overlapsPrimary = occupiedCells(mirrored).some((c) => primaryCells.has(cellKey(c.x, c.y, c.z)));
  return { brick: mirrored, overlapsPrimary };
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
      presetId: project.presetId && STARTER_KITS[project.presetId] ? project.presetId : 'custom',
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
  const presetId = data.presetId && STARTER_KITS[data.presetId] ? data.presetId : 'custom';
  return {
    schema: 'classroomos.brickkit.v1',
    name: String(data.name || 'Imported Brick Kit').slice(0, 80),
    presetId,
    gridSize,
    nextId: maxId + 1,
    bricks: accepted,
  };
}

function validateSelectionSet(bricks, selectedSet, moved, gridSize) {
  const stationary = bricks.filter((b) => !selectedSet.has(b.id));
  const placed = [...stationary];
  for (const cand of moved) {
    const check = canPlace(placed, cand, gridSize);
    if (!check.ok) return check;
    placed.push(cand);
  }
  return { ok: true, reason: '' };
}

export function moveSelectedBricks(bricks, selectedIds, { dx = 0, dy = 0, dz = 0 } = {}, gridSize = SYSTEM_SPECS.gridSize) {
  const selectedSet = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  if (!selectedSet.size) return { ok: false, bricks, reason: 'No bricks selected.' };
  const moved = [];
  for (const b of bricks) {
    if (!selectedSet.has(b.id)) continue;
    moved.push({
      ...b,
      x: b.x + Math.trunc(dx),
      y: b.y + Math.trunc(dy),
      z: b.z + Math.trunc(dz),
    });
  }
  const check = validateSelectionSet(bricks, selectedSet, moved, gridSize);
  if (!check.ok) return { ok: false, bricks, reason: check.reason };
  const byId = new Map(moved.map((b) => [b.id, b]));
  return {
    ok: true,
    bricks: bricks.map((b) => byId.get(b.id) || b),
    reason: '',
  };
}

export function rotateSelectedBricks(bricks, selectedIds, deltaDeg = 90, gridSize = SYSTEM_SPECS.gridSize) {
  const selectedSet = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  const selected = bricks.filter((b) => selectedSet.has(b.id));
  if (!selected.length) return { ok: false, bricks, reason: 'No bricks selected.' };

  const delta = normalizeRotation(deltaDeg);
  if (delta === 0) return { ok: true, bricks, reason: '' };

  let moved;
  if (selected.length === 1) {
    const b = selected[0];
    const oldF = getPartFootprint(b.partId, b.rot);
    const newRot = normalizeRotation(b.rot + delta);
    const newF = getPartFootprint(b.partId, newRot);
    const cx = b.x + oldF.spanX / 2;
    const cz = b.z + oldF.spanZ / 2;
    const nx = Math.max(0, Math.min(gridSize.x - newF.spanX, Math.round(cx - newF.spanX / 2)));
    const nz = Math.max(0, Math.min(gridSize.z - newF.spanZ, Math.round(cz - newF.spanZ / 2)));
    moved = [{ ...b, x: nx, z: nz, rot: newRot }];
  } else {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const b of selected) {
      const { spanX, spanZ } = getPartFootprint(b.partId, b.rot);
      minX = Math.min(minX, b.x);
      maxX = Math.max(maxX, b.x + spanX);
      minZ = Math.min(minZ, b.z);
      maxZ = Math.max(maxZ, b.z + spanZ);
    }
    const gcx = (minX + maxX) / 2;
    const gcz = (minZ + maxZ) / 2;
    moved = selected.map((b) => {
      const oldF = getPartFootprint(b.partId, b.rot);
      const newRot = normalizeRotation(b.rot + delta);
      const newF = getPartFootprint(b.partId, newRot);
      const rx = b.x + oldF.spanX / 2 - gcx;
      const rz = b.z + oldF.spanZ / 2 - gcz;
      let ncx = gcx + rx;
      let ncz = gcz + rz;
      if (delta === 90) {
        ncx = gcx - rz;
        ncz = gcz + rx;
      } else if (delta === 180) {
        ncx = gcx - rx;
        ncz = gcz - rz;
      } else if (delta === 270) {
        ncx = gcx + rz;
        ncz = gcz - rx;
      }
      return {
        ...b,
        x: Math.round(ncx - newF.spanX / 2),
        z: Math.round(ncz - newF.spanZ / 2),
        rot: newRot,
      };
    });
  }

  const check = validateSelectionSet(bricks, selectedSet, moved, gridSize);
  if (!check.ok) return { ok: false, bricks, reason: check.reason };
  const byId = new Map(moved.map((b) => [b.id, b]));
  return {
    ok: true,
    bricks: bricks.map((b) => byId.get(b.id) || b),
    reason: '',
  };
}

export function duplicateSelectedBricks(bricks, selectedIds, nextId, gridSize = SYSTEM_SPECS.gridSize) {
  const selectedSet = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  const selected = bricks.filter((b) => selectedSet.has(b.id));
  if (!selected.length) return { ok: false, bricks, newIds: [], nextId, reason: 'No bricks selected.' };

  let maxSpanX = 1;
  let maxSpanZ = 1;
  let maxPlates = 1;
  for (const b of selected) {
    const f = getPartFootprint(b.partId, b.rot);
    maxSpanX = Math.max(maxSpanX, f.spanX);
    maxSpanZ = Math.max(maxSpanZ, f.spanZ);
    maxPlates = Math.max(maxPlates, f.plates);
  }

  const offsets = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [maxSpanX, 0, 0],
    [0, 0, maxSpanZ],
    [0, maxPlates, 0],
  ];

  for (const [dx, dy, dz] of offsets) {
    let cursorId = nextId;
    const clones = selected.map((b) => ({
      ...b,
      id: cursorId++,
      x: b.x + dx,
      y: b.y + dy,
      z: b.z + dz,
    }));
    const placed = [...bricks];
    let allOk = true;
    for (const c of clones) {
      if (!canPlace(placed, c, gridSize).ok) {
        allOk = false;
        break;
      }
      placed.push(c);
    }
    if (allOk) {
      return {
        ok: true,
        bricks: placed,
        newIds: clones.map((c) => c.id),
        nextId: cursorId,
        reason: '',
      };
    }
  }
  return { ok: false, bricks, newIds: [], nextId, reason: 'No open space nearby to duplicate selection.' };
}

export function resizeProjectGrid(project, nextDim) {
  const dim = Math.max(8, Math.min(32, Math.trunc(Number(nextDim) || 16)));
  const gridSize = { x: dim, z: dim };
  const bricks = project.bricks || [];
  if (!bricks.length) return { ok: true, gridSize, bricks: [], reason: '' };

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const b of bricks) {
    const { spanX, spanZ } = getPartFootprint(b.partId, b.rot);
    minX = Math.min(minX, b.x);
    maxX = Math.max(maxX, b.x + spanX);
    minZ = Math.min(minZ, b.z);
    maxZ = Math.max(maxZ, b.z + spanZ);
  }
  const spanW = maxX - minX;
  const spanD = maxZ - minZ;
  if (spanW > dim || spanD > dim) {
    return {
      ok: false,
      gridSize: project.gridSize,
      bricks,
      reason: `Current model spans ${spanW}×${spanD} studs — too large for a ${dim}×${dim} baseplate.`,
    };
  }

  let shiftX = 0;
  let shiftZ = 0;
  if (minX < 0 || maxX > dim) shiftX = Math.floor((dim - spanW) / 2) - minX;
  if (minZ < 0 || maxZ > dim) shiftZ = Math.floor((dim - spanD) / 2) - minZ;
  const shifted = bricks.map((b) => ({ ...b, x: b.x + shiftX, z: b.z + shiftZ }));
  return { ok: true, gridSize, bricks: shifted, reason: '' };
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

export function analyzeLotEfficiency(bom) {
  const items = bom?.items || [];
  let singleUseLots = 0;
  const uniqueMolds = new Set();
  const colorTotals = new Map();
  let totalPieces = 0;

  for (const item of items) {
    if (item.count === 1) singleUseLots++;
    uniqueMolds.add(item.partId);
    totalPieces += item.count;
    const prev = colorTotals.get(item.colorId) || {
      colorId: item.colorId,
      colorName: item.colorName,
      colorHex: item.colorHex,
      count: 0,
    };
    prev.count += item.count;
    colorTotals.set(item.colorId, prev);
  }

  const colorBreakdown = [...colorTotals.values()]
    .map((entry) => ({
      ...entry,
      percent: totalPieces ? Number(((entry.count / totalPieces) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.colorName.localeCompare(b.colorName));

  return {
    singleUseLots,
    totalLots: items.length,
    totalMolds: uniqueMolds.size,
    colorBreakdown,
  };
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStepSvgDiagram(allBricks, placedSoFar, stepBricks, gridSize = SYSTEM_SPECS.gridSize) {
  const cell = 14;
  const pad = 10;
  const gw = gridSize.x || 16;
  const gz = gridSize.z || 16;
  const vw = gw * cell + pad * 2;
  const vh = gz * cell + pad * 2;
  const currentSet = new Set(stepBricks.map((b) => b.id));

  let gridLines = '';
  for (let i = 0; i <= gw; i++) {
    const x = pad + i * cell;
    gridLines += `<line x1="${x}" y1="${pad}" x2="${x}" y2="${pad + gz * cell}" stroke="#cbd5e1" stroke-width="0.6"/>`;
  }
  for (let j = 0; j <= gz; j++) {
    const y = pad + j * cell;
    gridLines += `<line x1="${pad}" y1="${y}" x2="${pad + gw * cell}" y2="${y}" stroke="#cbd5e1" stroke-width="0.6"/>`;
  }

  const drawBrick = (b, isCurrent) => {
    const part = PART_MAP[b.partId];
    const col = COLOR_MAP[b.colorId] || { hex: '#a0a5a9' };
    if (!part) return '';
    const { cells, spanX, spanZ } = getPartFootprint(part.id, b.rot);
    const opacity = isCurrent ? '0.96' : '0.26';
    const stroke = isCurrent ? '#0f172a' : '#64748b';
    const strokeW = isCurrent ? '1.8' : '0.8';

    let shapeSvg = '';
    if (part.shape === 'round' || part.shape === 'roundTile') {
      const cx = pad + (b.x + spanX / 2) * cell;
      const cy = pad + (b.z + spanZ / 2) * cell;
      const r = (Math.min(spanX, spanZ) * cell) / 2 - 1;
      shapeSvg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col.hex}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${strokeW}"/>`;
    } else if (part.shape === 'wedge') {
      const r = normalizeRotation(b.rot);
      const W = part.studsX;
      const D = part.studsZ;
      const pts = part.outline.map(([lx, lz]) => {
        let gx = lx;
        let gz = lz;
        if (r === 90) [gx, gz] = [D - lz, lx];
        else if (r === 180) [gx, gz] = [W - lx, D - lz];
        else if (r === 270) [gx, gz] = [lz, W - lx];
        return `${(pad + (b.x + gx) * cell).toFixed(1)},${(pad + (b.z + gz) * cell).toFixed(1)}`;
      });
      shapeSvg += `<polygon points="${pts.join(' ')}" fill="${col.hex}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${strokeW}"/>`;
    } else if (part.shape === 'corner') {
      for (const [dx, dz] of cells) {
        const px = pad + (b.x + dx) * cell + 0.6;
        const py = pad + (b.z + dz) * cell + 0.6;
        shapeSvg += `<rect x="${px}" y="${py}" width="${cell - 1.2}" height="${cell - 1.2}" fill="${col.hex}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${strokeW}"/>`;
      }
    } else {
      const px = pad + b.x * cell + 0.8;
      const py = pad + b.z * cell + 0.8;
      shapeSvg += `<rect x="${px}" y="${py}" width="${spanX * cell - 1.6}" height="${spanZ * cell - 1.6}" rx="2" fill="${col.hex}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${strokeW}"/>`;
    }

    if (isCurrent && part.hasStuds) {
      const r = normalizeRotation(b.rot);
      const rotLocal = ([dx, dz]) => {
        const W = part.studsX;
        const D = part.studsZ;
        if (r === 90) return [D - 1 - dz, dx];
        if (r === 180) return [W - 1 - dx, D - 1 - dz];
        if (r === 270) return [dz, W - 1 - dx];
        return [dx, dz];
      };
      const studCells = part.studCells
        ? part.studCells.map(rotLocal)
        : part.shape === 'slope'
        ? (() => {
            if (r === 90) return cells.filter(([dx]) => dx === spanX - 1);
            if (r === 180) return cells.filter(([, dz]) => dz === spanZ - 1);
            if (r === 270) return cells.filter(([dx]) => dx === 0);
            return cells.filter(([, dz]) => dz === 0);
          })()
        : part.shape === 'slopeCorner'
        ? (() => {
            if (r === 90) return [[spanX - 1, 0]];
            if (r === 180) return [[spanX - 1, spanZ - 1]];
            if (r === 270) return [[0, spanZ - 1]];
            return [[0, 0]];
          })()
        : part.shape === 'cone' && part.studsX === 2
        ? [[0.5, 0.5]]
        : cells;
      for (const [dx, dz] of studCells) {
        const sx = pad + (b.x + dx + 0.5) * cell;
        const sy = pad + (b.z + dz + 0.5) * cell;
        shapeSvg += `<circle cx="${sx}" cy="${sy}" r="2.6" fill="none" stroke="#0f172a" stroke-width="1"/>`;
      }
    }

    if (isCurrent) {
      const hx = pad + b.x * cell - 1;
      const hy = pad + b.z * cell - 1;
      shapeSvg += `<rect x="${hx}" y="${hy}" width="${spanX * cell + 2}" height="${spanZ * cell + 2}" rx="3" fill="none" stroke="#eab308" stroke-width="1.8"/>`;
    }
    return shapeSvg;
  };

  const orderedPrev = [...placedSoFar]
    .filter((b) => !currentSet.has(b.id))
    .sort((a, b) => a.y - b.y);

  const prevSvg = orderedPrev.map((b) => drawBrick(b, false)).join('');
  const currSvg = stepBricks.map((b) => drawBrick(b, true)).join('');

  return `<svg viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}" role="img" aria-label="Top-down step placement diagram">${
    `<rect x="${pad}" y="${pad}" width="${gw * cell}" height="${gz * cell}" fill="#f8fafc" stroke="#94a3b8" stroke-width="1"/>` +
    gridLines +
    prevSvg +
    currSvg
  }</svg>`;
}

export function bagPlanToHtmlBooklet(project, bom, bagPlan) {
  const title = escapeHtml(project?.name || 'Brick Kit');
  const gridSize = project?.gridSize || SYSTEM_SPECS.gridSize;
  const allBricks = project?.bricks || [];
  const placedSoFar = [];

  const bagsHtml = (bagPlan?.bags || [])
    .map((bag) => {
      const checklistHtml = bag.parts
        .map(
          (item) =>
            `<li><span class="chk" aria-hidden="true">&#9744;</span> <span class="dot" style="background:${escapeHtml(
              item.colorHex
            )}"></span> <strong>${item.count}&times;</strong> ${escapeHtml(item.colorName)} ${escapeHtml(
              item.name
            )} <code>#${escapeHtml(item.code)}</code></li>`
        )
        .join('');

      const stepsHtml = bag.steps
        .map((step) => {
          for (const b of step.bricks) placedSoFar.push(b);
          const svg = renderStepSvgDiagram(allBricks, placedSoFar, step.bricks, gridSize);
          const chips = step.parts
            .map(
              (p) =>
                `<span class="chip"><span class="dot" style="background:${escapeHtml(
                  p.colorHex
                )}"></span><strong>${p.count}&times;</strong> ${escapeHtml(p.colorName)} ${escapeHtml(p.name)}</span>`
            )
            .join(' ');
          return `
            <article class="step">
              <div class="step-head">
                <h4>Step ${step.stepNumber} &middot; Layer ${step.layerY + 1}</h4>
                <div class="chips">${chips}</div>
              </div>
              <div class="step-diagram">${svg}</div>
            </article>`;
        })
        .join('');

      return `
        <section class="bag-section">
          <header class="bag-head">
            <h2>Bag ${bag.bagNumber}: ${escapeHtml(bag.title)}</h2>
            <p>${bag.pieceCount} pieces &middot; ${bag.uniqueLots} unique lots &middot; ${bag.massG} g</p>
          </header>
          <div class="checklist-box">
            <h3>Packing Checklist</h3>
            <ul class="checklist">${checklistHtml}</ul>
          </div>
          <div class="steps-grid">${stepsHtml}</div>
        </section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — Visual Assembly Booklet</title>
  <style>
    :root { --ink: #0f172a; --dim: #475569; --line: #cbd5e1; --bg: #f8fafc; --card: #ffffff; --accent: #0e7490; }
    * { box-sizing: border-box; }
    body { margin: 0; font: 400 15px/1.5 system-ui, -apple-system, sans-serif; color: var(--ink); background: var(--bg); padding: 1.5rem; }
    .wrap { max-width: 960px; margin: 0 auto; }
    .cover { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 1.4rem 1.6rem; margin-bottom: 1.5rem; }
    .cover-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }
    h1 { margin: 0; font-size: 1.75rem; }
    .print-btn { border: 1px solid var(--accent); background: var(--accent); color: #fff; font: 700 14px/1 system-ui, sans-serif; padding: 0.65rem 1rem; border-radius: 8px; cursor: pointer; }
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.65rem; margin-top: 1rem; }
    .kpi { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 0.6rem 0.8rem; }
    .kpi span { display: block; font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--dim); }
    .kpi strong { font-size: 1.1rem; }
    .note { color: var(--dim); margin: 0.8rem 0 0; }
    .bag-section { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 1.25rem; margin-bottom: 1.5rem; break-inside: avoid-page; }
    .bag-head { border-bottom: 1px solid var(--line); padding-bottom: 0.5rem; margin-bottom: 0.8rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0.5rem; }
    .bag-head h2 { margin: 0; font-size: 1.25rem; color: var(--accent); }
    .bag-head p { margin: 0; color: var(--dim); font-size: 0.9rem; }
    .checklist-box { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 0.75rem 1rem; margin-bottom: 1rem; }
    .checklist-box h3 { margin: 0 0 0.45rem; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--dim); }
    .checklist { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); gap: 0.35rem 1rem; font-size: 0.92rem; }
    .chk { font-size: 1rem; color: var(--dim); margin-right: 0.2rem; }
    .dot { display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 50%; border: 1px solid rgba(15,23,42,0.35); vertical-align: -0.1rem; }
    .steps-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 0.9rem; }
    .step { border: 1px solid var(--line); border-radius: 10px; padding: 0.75rem; break-inside: avoid; }
    .step h4 { margin: 0 0 0.4rem; font-size: 0.98rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-bottom: 0.55rem; }
    .chip { display: inline-flex; align-items: center; gap: 0.25rem; background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 0.15rem 0.45rem; font-size: 0.8rem; }
    .step-diagram svg { display: block; width: 100%; height: auto; max-width: 244px; margin: 0 auto; }
    @media print {
      body { background: #fff; padding: 0; }
      .print-btn { display: none; }
      .bag-section { border-color: #94a3b8; page-break-after: always; }
      .bag-section:last-child { page-break-after: auto; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="cover">
      <div class="cover-top">
        <h1>${title} &mdash; Assembly Booklet</h1>
        <button type="button" class="print-btn" onclick="window.print()">Print Booklet</button>
      </div>
      <div class="kpis">
        <div class="kpi"><span>Total Pieces</span><strong>${bom.summary.totalPieces}</strong></div>
        <div class="kpi"><span>Unique Lots</span><strong>${bom.summary.uniqueLots} (${bom.summary.uniqueMolds} molds)</strong></div>
        <div class="kpi"><span>Est. Mass</span><strong>${bom.summary.totalMassG} g</strong></div>
        <div class="kpi"><span>Model Size</span><strong>${bom.summary.dimensionsMm.x} &times; ${bom.summary.dimensionsMm.z} &times; ${bom.summary.dimensionsMm.y} mm</strong></div>
        <div class="kpi"><span>Bagging Plan</span><strong>${escapeHtml(bagPlan.strategy.toUpperCase())} &middot; ${bagPlan.metrics.bagCount} bags</strong></div>
      </div>
      <p class="note">${escapeHtml(bagPlan.metrics.notes)}</p>
    </header>
    ${bagsHtml || '<p>No bricks placed in this model yet.</p>'}
  </div>
</body>
</html>`;
}
