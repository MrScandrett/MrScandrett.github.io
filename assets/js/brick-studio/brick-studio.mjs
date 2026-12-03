/* brick-studio.mjs — Interactive 3D Brick System Designer, BOM, Kit Bagging & Print Kit Studio. */

import { OrbitControls, THREE } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { DEFAULT_PRINTER, write3mf, writeBinaryStl, writeGlb } from '../fab-io.mjs';
import {
  CATEGORIES,
  COLOR_MAP,
  COLORS,
  PART_MAP,
  PARTS,
  STARTER_KITS,
  SYSTEM_SPECS,
} from './brick-catalog.mjs';
import {
  analyzeLotEfficiency,
  bagPlanToHtmlBooklet,
  bagPlanToMarkdown,
  buildPartsList,
  canPlace,
  createProject,
  findLandingY,
  findLandingYFromSurface,
  getPartFootprint,
  mirrorBrickPlacement,
  normalizeRotation,
  parseProject,
  partsListToCsv,
  planKitBags,
  serializeProject,
  supportReport,
} from './brick-model.mjs';
import {
  PRINT_PRINTERS,
  buildAssembledModelBodies,
  buildBrickPrintSoup,
  buildCalibrationTemplate,
  buildCompleteKitZip,
  buildPlateBodies,
  buildSprueKit,
  inspectMeshDiagnostics,
  mergeSoups,
  packPrintPlates,
} from './brick-print-templates.mjs';

const STORAGE_KEY = 'classroomos.brickSystemProject.v1';
const PLATE_U = 0.4; // 3.2 mm / 8.0 mm = 0.4 scene units per plate height
const STUD_R = 0.3; // 4.8 mm / 2 / 8.0 mm
const STUD_H = 0.2125; // 1.7 mm / 8.0 mm
const WALL_GAP = 0.0125; // 0.1 mm / 8.0 mm

function svgIconForPart(part) {
  const w = part.studsX;
  const d = part.studsZ;
  const maxDim = Math.max(w, d, 2);
  const cell = 14;
  const pad = 4;
  const vw = maxDim * cell + pad * 2;
  const vh = d * cell + pad * 2;
  const ox = (vw - w * cell) / 2;
  const oy = pad;
  let shapes = '';
  if (part.shape === 'corner') {
    shapes += `<path d="M${ox},${oy} h${2 * cell} v${cell} h${-cell} v${cell} h${-cell} Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>`;
  } else if (part.shape === 'round' || part.shape === 'roundTile') {
    shapes += `<circle cx="${ox + (w * cell) / 2}" cy="${oy + (d * cell) / 2}" r="${Math.min(w, d) * cell * 0.45}" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>`;
    if (part.shape === 'roundTile') {
      shapes += `<circle cx="${ox + (w * cell) / 2}" cy="${oy + (d * cell) / 2}" r="${cell * 0.2}" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 1.5"/>`;
    }
  } else {
    shapes += `<rect x="${ox}" y="${oy}" width="${w * cell}" height="${d * cell}" rx="2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>`;
  }
  if (part.hasStuds) {
    const cells = part.cells
      ? part.cells
      : part.shape === 'slope'
      ? Array.from({ length: w }, (_, dx) => [dx, 0])
      : Array.from({ length: w * d }, (_, i) => [i % w, Math.floor(i / w)]);
    for (const [dx, dz] of cells) {
      shapes += `<circle cx="${ox + (dx + 0.5) * cell}" cy="${oy + (dz + 0.5) * cell}" r="${cell * 0.22}" fill="currentColor" fill-opacity="0.7"/>`;
    }
  }
  if (part.shape === 'slope') {
    shapes += `<line x1="${ox}" y1="${oy + cell}" x2="${ox + w * cell}" y2="${oy + cell}" stroke="currentColor" stroke-width="1.1" stroke-dasharray="2 2"/>`;
  } else if (part.shape === 'cheese') {
    shapes += `<line x1="${ox}" y1="${oy + 3}" x2="${ox + cell}" y2="${oy + 3}" stroke="currentColor" stroke-width="1.2"/>`;
    shapes += `<path d="M${ox + 3},${oy + cell - 2} L${ox + cell / 2},${oy + 5} L${ox + cell - 3},${oy + cell - 2}" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
  } else if (part.shape === 'invSlope') {
    shapes += `<line x1="${ox}" y1="${oy + cell}" x2="${ox + w * cell}" y2="${oy + cell}" stroke="currentColor" stroke-width="1.1" stroke-dasharray="3 1.5"/>`;
  }
  return `<svg viewBox="0 0 ${vw} ${Math.max(vh, 22)}" aria-hidden="true">${shapes}</svg>`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(text) {
  return String(text || 'brick-kit')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'brick-kit';
}

let sharedStudGeo = null;
function getSharedStudGeo() {
  if (!sharedStudGeo) {
    const ch = 0.024;
    const pts = [
      new THREE.Vector2(0, -STUD_H / 2),
      new THREE.Vector2(STUD_R, -STUD_H / 2),
      new THREE.Vector2(STUD_R, STUD_H / 2 - ch),
      new THREE.Vector2(STUD_R - ch, STUD_H / 2),
      new THREE.Vector2(0, STUD_H / 2),
    ];
    sharedStudGeo = new THREE.LatheGeometry(pts, 18);
  }
  return sharedStudGeo;
}

/* Build reusable Three.js BufferGeometry parts anchored at local origin [0..spanX, 0..height, 0..spanZ] for rot=0. */
function createThreePartGeometry(part) {
  const W = part.studsX - WALL_GAP * 2;
  const D = part.studsZ - WALL_GAP * 2;
  const H = part.plates * PLATE_U;

  let bodyGeo;
  if (part.shape === 'round' || part.shape === 'roundTile') {
    bodyGeo = new THREE.CylinderGeometry(W / 2, W / 2, H, 24);
    bodyGeo.translate(part.studsX / 2, H / 2, part.studsZ / 2);
  } else if (part.shape === 'corner') {
    const s = new THREE.Shape();
    const x0 = WALL_GAP;
    const z0 = WALL_GAP;
    const x1 = x0 + W;
    const z1 = z0 + D;
    const xm = x0 + (1 - WALL_GAP * 2);
    const zm = z0 + (1 - WALL_GAP * 2);
    // In Three.js Shape (x, y) extruded along +Z, then rotated -90 deg X -> (x, z_extrude, -y)
    // Cells are [0,0], [1,0], [0,1] -> z in [0..1] full width, z in [1..2] left 1 stud
    s.moveTo(x0, -z0);
    s.lineTo(x1, -z0);
    s.lineTo(x1, -zm);
    s.lineTo(xm, -zm);
    s.lineTo(xm, -z1);
    s.lineTo(x0, -z1);
    s.closePath();
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false });
    bodyGeo.rotateX(-Math.PI / 2);
  } else if (part.shape === 'slope' || part.shape === 'cheese') {
    const s = new THREE.Shape();
    const zBack = WALL_GAP;
    const zFront = part.studsZ - WALL_GAP;
    const isCheese = part.shape === 'cheese';
    const zRidge = isCheese ? zBack + 0.175 : zBack + (1 - WALL_GAP * 2);
    const lip = isCheese ? 0.2 : 0.225;
    // Profile in (-z, y) extruded along +X
    s.moveTo(-zFront, 0);
    s.lineTo(-zBack, 0);
    s.lineTo(-zBack, H);
    s.lineTo(-zRidge, H);
    s.lineTo(-zFront, lip);
    s.closePath();
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false });
    bodyGeo.rotateY(Math.PI / 2);
    bodyGeo.translate(WALL_GAP, 0, 0);
  } else if (part.shape === 'invSlope') {
    const s = new THREE.Shape();
    const zBack = WALL_GAP;
    const zFront = part.studsZ - WALL_GAP;
    const zBackBot = zBack + (1 - WALL_GAP * 2);
    const lip = 0.225;
    s.moveTo(-zBackBot, 0);
    s.lineTo(-zBack, 0);
    s.lineTo(-zBack, H);
    s.lineTo(-zFront, H);
    s.lineTo(-zFront, H - lip);
    s.closePath();
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false });
    bodyGeo.rotateY(Math.PI / 2);
    bodyGeo.translate(WALL_GAP, 0, 0);
  } else if (part.shape === 'arch') {
    const s = new THREE.Shape();
    const x0 = WALL_GAP;
    const x1 = x0 + W;
    const pillar = 1 - WALL_GAP * 2;
    const archR = W / 2 - pillar;
    const zSpring = Math.max(0.15, H - 0.3 - archR);
    s.moveTo(x0, 0);
    s.lineTo(x0 + pillar, 0);
    s.lineTo(x0 + pillar, zSpring);
    s.absarc(part.studsX / 2, zSpring, archR, Math.PI, 0, true);
    s.lineTo(x1 - pillar, 0);
    s.lineTo(x1, 0);
    s.lineTo(x1, H);
    s.lineTo(x0, H);
    s.closePath();
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false });
    bodyGeo.translate(0, 0, WALL_GAP);
  } else if (part.shape === 'window') {
    const s = new THREE.Shape();
    const x0 = WALL_GAP;
    const x1 = x0 + W;
    const fw = 0.32;
    s.moveTo(x0, 0);
    s.lineTo(x1, 0);
    s.lineTo(x1, H);
    s.lineTo(x0, H);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(x0 + fw, fw);
    hole.lineTo(x0 + fw, H - fw);
    hole.lineTo(x1 - fw, H - fw);
    hole.lineTo(x1 - fw, fw);
    hole.closePath();
    s.holes.push(hole);
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false });
    bodyGeo.translate(0, 0, WALL_GAP);
  } else if (part.shape === 'technic') {
    const s = new THREE.Shape();
    const x0 = WALL_GAP;
    const x1 = x0 + W;
    s.moveTo(x0, 0);
    s.lineTo(x1, 0);
    s.lineTo(x1, H);
    s.lineTo(x0, H);
    s.closePath();
    const holeR = 0.305;
    const holeY = 0.725;
    for (let i = 1; i < part.studsX; i++) {
      const hole = new THREE.Path();
      hole.absarc(i, holeY, holeR, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false });
    bodyGeo.translate(0, 0, WALL_GAP);
  } else {
    bodyGeo = new THREE.BoxGeometry(W, H, D);
    bodyGeo.translate(part.studsX / 2, H / 2, part.studsZ / 2);
  }

  const studGeo = part.hasStuds ? getSharedStudGeo() : null;
  const studPositions = [];
  if (part.hasStuds) {
    const cells = part.cells
      ? part.cells
      : part.shape === 'slope'
      ? Array.from({ length: part.studsX }, (_, dx) => [dx, 0])
      : Array.from({ length: part.studsX * part.studsZ }, (_, i) => [i % part.studsX, Math.floor(i / part.studsX)]);
    for (const [dx, dz] of cells) {
      studPositions.push([dx + 0.5, H + STUD_H / 2 - 0.01, dz + 0.5]);
    }
  }

  return { bodyGeo, studGeo, studPositions, edgesGeo: new THREE.EdgesGeometry(bodyGeo, 28) };
}

class BrickSystemStudio {
  constructor(root) {
    this.root = root;
    this.project = this.loadInitialProject();
    this.history = [];
    this.redoStack = [];
    this.mode = 'build'; // 'build' | 'bom' | 'bagging' | 'print'
    this.tool = 'place'; // 'place' | 'paint' | 'pick' | 'erase'
    this.selectedCategory = 'all';
    this.partQuery = '';
    this.selectedPartId = 'brick-2x4';
    this.selectedColorId = 'red';
    this.rotation = 0;
    this.mirrorX = false;
    this.explodeView = false;
    this.layerSlice = 0; // 0 = show all
    this.cursor = { x: 7, z: 7 };
    this.hoverCell = null;
    this.hoveredBrickId = null;
    this.highlightFloating = false;
    this.highlightLotKey = null;

    this.bomSort = 'category';
    this.bomFilterCat = 'all';
    this.bomFilterCol = 'all';

    this.bagStrategy = 'phase';
    this.bagTargetSize = 12;
    this.activeStepIndex = 0;
    this.dimPrevSteps = false;
    this.playbackSpeed = 1;
    this.isPlayingSteps = false;
    this.playTimer = null;

    this.printTemplate = 'plates'; // 'calibration' | 'plates' | 'sprue' | 'assembled'
    this.printerKey = 'makerbot-sketch-large';
    this.printTarget = 'all'; // 'all' | 'bag:N'
    this.printClearance = 0.15;
    this.printScale = 1;
    this.printUnderside = 'hollow';
    this.activePlateIndex = 0;
    this.printViewMode = '2d'; // '2d' | '3d'
    this.printFlipped = false;
    this.printThree = null;
    this.printCanvasRects = [];

    this.partGeometries = new Map();
    this.materials = new Map();
    this.ghostMats = new Map();
    this.ghostInvalidMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.56,
      roughness: 0.35,
      depthWrite: false,
    });
    this.edgeMaterial = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24 });
    this.stepEdgeMaterial = new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 });
    this.floatEdgeMaterial = new THREE.LineBasicMaterial({ color: 0xf87171, linewidth: 2 });
    this.hoverEdgeMaterial = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 });
    this.ghostOkEdgeMaterial = new THREE.LineBasicMaterial({ color: 0x4ade80, linewidth: 2 });
    this.ghostBadEdgeMaterial = new THREE.LineBasicMaterial({ color: 0xf87171, linewidth: 2 });

    this.brickEdgeLinesById = new Map();
    this.brickBaseEdgeMatById = new Map();

    this.renderShell();
    this.initThree();
    this.bindEvents();
    this.refreshAll();
  }

  loadInitialProject() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return parseProject(saved);
    } catch {
      /* ignore corrupt/blocked storage */
    }
    return createProject('lighthouse');
  }

  persistProject() {
    try {
      localStorage.setItem(STORAGE_KEY, serializeProject(this.project));
    } catch {
      /* ignore storage errors */
    }
  }

  snapshotState() {
    return JSON.stringify({
      name: this.project.name,
      nextId: this.project.nextId,
      bricks: this.project.bricks,
    });
  }

  restoreSnapshot(raw) {
    const snap = JSON.parse(raw);
    if (Array.isArray(snap)) {
      this.project.bricks = snap;
    } else {
      this.project.name = snap.name ?? this.project.name;
      this.project.nextId = snap.nextId ?? this.project.nextId;
      this.project.bricks = snap.bricks || [];
      const nameInput = this.root.querySelector('[data-bs-name]');
      if (nameInput) nameInput.value = this.project.name;
    }
  }

  pushUndoSnapshot() {
    this.history.push(this.snapshotState());
    if (this.history.length > 50) this.history.shift();
    this.redoStack.length = 0;
  }

  undo() {
    if (!this.history.length) return;
    this.redoStack.push(this.snapshotState());
    this.restoreSnapshot(this.history.pop());
    this.persistProject();
    this.refreshAll();
    this.setStatus('Undid last edit.');
  }

  redo() {
    if (!this.redoStack.length) return;
    this.history.push(this.snapshotState());
    this.restoreSnapshot(this.redoStack.pop());
    this.persistProject();
    this.refreshAll();
    this.setStatus('Redid edit.');
  }

  renderShell() {
    this.root.innerHTML = `
      <div class="bs-topbar">
        <div class="bs-brand-group">
          <h1 class="bs-title">Brick System Studio</h1>
          <label class="bs-field">
            <span class="bs-sr">Starter kit</span>
            <select data-bs-preset aria-label="Load starter kit">
              ${Object.values(STARTER_KITS)
                .map((k) => `<option value="${k.id}"${k.id === this.project.presetId ? ' selected' : ''}>${k.name}</option>`)
                .join('')}
            </select>
          </label>
          <label class="bs-field">
            <span class="bs-sr">Project name</span>
            <input type="text" data-bs-name value="${this.escapeAttr(this.project.name)}" maxlength="48" aria-label="Project name" />
          </label>
          <div class="bs-btn-row">
            <button type="button" class="bs-btn" data-bs-undo title="Undo (Ctrl+Z)" disabled>Undo</button>
            <button type="button" class="bs-btn" data-bs-redo title="Redo" disabled>Redo</button>
            <button type="button" class="bs-btn" data-bs-save-json>Save</button>
            <label class="bs-btn bs-file-btn">Load<input type="file" accept=".json,.brickkit.json" data-bs-load-json hidden /></label>
          </div>
        </div>
        <div class="bs-tabs" role="tablist" aria-label="Designer stage">
          <button type="button" role="tab" id="bs-tab-build" aria-controls="bs-panel-build" aria-selected="true" data-bs-tab="build">1. Build 3D</button>
          <button type="button" role="tab" id="bs-tab-bom" aria-controls="bs-panel-bom" aria-selected="false" data-bs-tab="bom">2. Parts List</button>
          <button type="button" role="tab" id="bs-tab-bagging" aria-controls="bs-panel-bagging" aria-selected="false" data-bs-tab="bagging">3. Kit Bagging</button>
          <button type="button" role="tab" id="bs-tab-print" aria-controls="bs-panel-print" aria-selected="false" data-bs-tab="print">4. 3D Print Kits</button>
        </div>
      </div>

      <div class="bs-panels">
        <!-- TAB 1: BUILD 3D -->
        <section id="bs-panel-build" class="bs-panel bs-build-panel" role="tabpanel" aria-labelledby="bs-tab-build" data-bs-panel="build">
          <aside class="bs-palette" aria-label="Brick parts and colors">
            <div class="bs-cat-pills" role="group" aria-label="Part categories" data-bs-cats></div>
            <input type="search" class="bs-part-search" data-bs-part-search placeholder="Filter parts (e.g. slope, 2x4)…" aria-label="Filter brick shapes" />
            <div class="bs-part-list" role="listbox" aria-label="Brick shapes" data-bs-parts></div>
            <div class="bs-color-block">
              <div class="bs-color-head"><span>Color</span><strong data-bs-color-name>Bright Red</strong></div>
              <div class="bs-swatches" role="group" aria-label="Brick colors" data-bs-colors></div>
            </div>
          </aside>

          <div class="bs-viewport-slot" data-bs-build-slot>
            <div class="bs-canvas-wrap" data-bs-canvas-wrap>
              <canvas class="bs-canvas" data-bs-canvas tabindex="0" aria-label="3D Brick System builder. Drag to orbit, right-drag to pan, scroll to zoom. Click baseplate or bricks to place, R to rotate, M for mirror, X to explode, arrow keys to move cursor, Enter to place."></canvas>
              <div class="bs-cam-bar" role="group" aria-label="Camera views">
                <button type="button" data-bs-cam="iso">Iso</button>
                <button type="button" data-bs-cam="top">Top</button>
                <button type="button" data-bs-cam="front">Front</button>
                <button type="button" data-bs-cam="side">Side</button>
                <button type="button" data-bs-explode aria-pressed="false" title="Spread vertical layers (X)">Explode</button>
              </div>
              <div class="bs-step-banner" data-bs-step-banner hidden></div>
              <div class="bs-lot-banner" data-bs-lot-banner hidden></div>
              <p class="bs-status" role="status" data-bs-status>Click baseplate to place · Shift+Click erases · Alt+Click picks · R rotates · M mirrors</p>
            </div>
          </div>

          <aside class="bs-inspector" aria-label="Tools and kit summary">
            <div class="bs-sec">
              <h2>Tools</h2>
              <div class="bs-tool-grid" role="group" aria-label="Editing tools">
                <button type="button" class="bs-tool" data-bs-tool="place" aria-pressed="true">Place</button>
                <button type="button" class="bs-tool" data-bs-tool="paint" aria-pressed="false">Paint</button>
                <button type="button" class="bs-tool" data-bs-tool="pick" aria-pressed="false">Pick</button>
                <button type="button" class="bs-tool" data-bs-tool="erase" aria-pressed="false">Erase</button>
              </div>
              <div class="bs-row-tight">
                <button type="button" class="bs-btn bs-wide" data-bs-rotate title="Rotate 90° (R)">Rot (<span data-bs-rot-val>0°</span>)</button>
                <button type="button" class="bs-btn" data-bs-mirror aria-pressed="false" title="Mirror across center X=8 (M)">Mirror X</button>
                <button type="button" class="bs-btn" data-bs-clear title="Clear baseplate">Clear</button>
              </div>
            </div>
            <div class="bs-sec">
              <label class="bs-slider-label">
                <span>Layer slice: <strong data-bs-layer-label>All</strong></span>
                <input type="range" min="0" max="24" value="0" data-bs-layer />
              </label>
            </div>
            <div class="bs-sec">
              <h2>Kit Snapshot</h2>
              <dl class="bs-kpis" data-bs-snapshot></dl>
              <div class="bs-support-box" data-bs-support></div>
            </div>
            <div class="bs-sec bs-next-actions">
              <button type="button" class="bs-btn-primary" data-bs-jump="bom">Open Parts List →</button>
              <button type="button" class="bs-btn" data-bs-jump="bagging">Plan Kit Bags →</button>
              <button type="button" class="bs-btn" data-bs-jump="print">3D Print Templates →</button>
            </div>
          </aside>
        </section>

        <!-- TAB 2: PARTS LIST (BOM) -->
        <section id="bs-panel-bom" class="bs-panel bs-bom-panel" role="tabpanel" aria-labelledby="bs-tab-bom" data-bs-panel="bom" hidden>
          <div class="bs-subbar">
            <div class="bs-bom-kpis" data-bs-bom-kpis></div>
            <div class="bs-subbar-actions">
              <label class="bs-field"><span>Sort</span>
                <select data-bs-bom-sort>
                  <option value="category">Category</option>
                  <option value="count">Most Used</option>
                  <option value="color">Color</option>
                  <option value="code">Part Code</option>
                </select>
              </label>
              <label class="bs-field"><span>Category</span>
                <select data-bs-bom-cat>
                  ${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}
                </select>
              </label>
              <label class="bs-field"><span>Color</span>
                <select data-bs-bom-col>
                  <option value="all">All Colors</option>
                  ${COLORS.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
              </label>
              <button type="button" class="bs-btn-primary" data-bs-export-csv>Export CSV</button>
              <button type="button" class="bs-btn" data-bs-copy-bom>Copy List</button>
            </div>
          </div>
          <div class="bs-bom-insights" data-bs-bom-insights></div>
          <div class="bs-table-wrap">
            <table class="bs-bom-table">
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Code</th>
                  <th scope="col">Color</th>
                  <th scope="col">Size</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Bag(s)</th>
                  <th scope="col">Mass</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody data-bs-bom-body></tbody>
            </table>
          </div>
        </section>

        <!-- TAB 3: KIT BAGGING & BUILD STEPS -->
        <section id="bs-panel-bagging" class="bs-panel bs-bagging-panel" role="tabpanel" aria-labelledby="bs-tab-bagging" data-bs-panel="bagging" hidden>
          <div class="bs-bag-sidebar">
            <div class="bs-sec">
              <h2>Bagging Strategy</h2>
              <div class="bs-strategy-pills" role="group" aria-label="Bagging strategy">
                <button type="button" data-bs-strategy="phase" aria-pressed="true">Kit Bags · Bottom-Up</button>
                <button type="button" data-bs-strategy="color" aria-pressed="false">Filament · By Color</button>
                <button type="button" data-bs-strategy="type" aria-pressed="false">Tray · By Shape</button>
              </div>
              <label class="bs-slider-label">
                <span>Target pieces / bag: <strong data-bs-bag-target-val>12</strong></span>
                <input type="range" min="6" max="30" value="12" data-bs-bag-target />
              </label>
              <div class="bs-scorecard" data-bs-bag-scorecard></div>
              <p class="bs-note" data-bs-bag-note></p>
              <div class="bs-guide-exports">
                <button type="button" class="bs-btn-primary bs-wide" data-bs-export-booklet>Visual Booklet (.html)</button>
                <button type="button" class="bs-btn bs-wide" data-bs-export-guide>Packing Guide (.md)</button>
              </div>
            </div>
            <div class="bs-bag-cards" data-bs-bag-cards></div>
          </div>

          <div class="bs-bag-main">
            <div class="bs-step-controls">
              <div class="bs-btn-row">
                <button type="button" class="bs-btn" data-bs-step-prev>← Prev</button>
                <button type="button" class="bs-btn-primary" data-bs-step-play>Play Build</button>
                <button type="button" class="bs-btn" data-bs-step-next>Next →</button>
                <button type="button" class="bs-btn" data-bs-step-all>Show All</button>
                <button type="button" class="bs-btn" data-bs-dim-prev aria-pressed="false" title="Dim bricks from earlier steps">Dim prev</button>
                <select data-bs-play-speed aria-label="Playback speed" title="Playback speed">
                  <option value="0.5">0.5×</option>
                  <option value="1" selected>1×</option>
                  <option value="2">2×</option>
                </select>
              </div>
              <div class="bs-step-scrubber">
                <span data-bs-step-label>Step 1 / 1</span>
                <input type="range" min="0" max="0" value="0" data-bs-step-range aria-label="Build step scrubber" />
              </div>
              <div class="bs-bag-jumps" data-bs-bag-jumps></div>
            </div>
            <div class="bs-bag-viewport-slot" data-bs-bag-slot></div>
            <div class="bs-step-callout" data-bs-step-callout></div>
          </div>
        </section>

        <!-- TAB 4: 3D PRINT KIT TEMPLATES -->
        <section id="bs-panel-print" class="bs-panel bs-print-panel" role="tabpanel" aria-labelledby="bs-tab-print" data-bs-panel="print" hidden>
          <aside class="bs-print-controls">
            <div class="bs-sec">
              <h2>Template Type</h2>
              <div class="bs-template-pills" role="group" aria-label="Print template mode">
                <button type="button" data-bs-tpl="calibration" aria-pressed="false">1. Fit Calibration Strip</button>
                <button type="button" data-bs-tpl="plates" aria-pressed="true">2. Auto-Packed Build Plates</button>
                <button type="button" data-bs-tpl="sprue" aria-pressed="false">3. Model Kit Sprue Sheet</button>
                <button type="button" data-bs-tpl="assembled" aria-pressed="false">4. Assembled Display Model</button>
              </div>
            </div>
            <div class="bs-sec bs-print-opts">
              <label class="bs-field"><span>Printer Bed</span>
                <select data-bs-printer>
                  ${Object.entries(PRINT_PRINTERS)
                    .map(([k, p]) => `<option value="${k}">${p.name} (${p.build.x}×${p.build.y} mm)</option>`)
                    .join('')}
                </select>
              </label>
              <label class="bs-field"><span>Part Scope</span>
                <select data-bs-print-scope></select>
              </label>
              <label class="bs-slider-label">
                <span>Stud clearance: <strong data-bs-clearance-val>0.15 mm</strong></span>
                <input type="range" min="0.05" max="0.35" step="0.02" value="0.15" data-bs-clearance />
              </label>
              <label class="bs-field"><span>Scale</span>
                <select data-bs-scale>
                  <option value="1">1:1 Standard (8.0 mm pitch)</option>
                  <option value="1.5">1.5× Giant (12.0 mm pitch)</option>
                  <option value="2">2× Mega Duplo-scale (16.0 mm)</option>
                </select>
              </label>
              <label class="bs-field"><span>Underside Geometry</span>
                <select data-bs-underside>
                  <option value="hollow">Hollow + Coupling Tubes</option>
                  <option value="solid">Solid Draft (fast test print)</option>
                </select>
              </label>
            </div>
            <div class="bs-sec">
              <h2>Export Files</h2>
              <div class="bs-export-grid">
                <button type="button" class="bs-btn-primary" data-bs-dl="stl">Download .STL</button>
                <button type="button" class="bs-btn" data-bs-dl="3mf">Download .3MF</button>
                <button type="button" class="bs-btn" data-bs-dl="glb">Download .GLB</button>
                <button type="button" class="bs-btn bs-wide" data-bs-dl="zip">Complete Kit Bundle (.ZIP)</button>
              </div>
              <p class="bs-note" data-bs-print-note></p>
            </div>
          </aside>

          <div class="bs-print-preview">
            <div class="bs-plate-bar">
              <div class="bs-plate-tabs" data-bs-plate-tabs></div>
              <div class="bs-print-view-controls">
                <div class="bs-view-toggle" role="group" aria-label="Print preview mode">
                  <button type="button" class="bs-mini" data-bs-print-view="2d" aria-pressed="true">2D Bed</button>
                  <button type="button" class="bs-mini" data-bs-print-view="3d" aria-pressed="false">3D Mesh</button>
                </div>
                <button type="button" class="bs-mini" data-bs-print-flip aria-pressed="false" hidden>Flip Underside</button>
              </div>
              <div class="bs-mesh-diag" data-bs-mesh-diag></div>
            </div>
            <div class="bs-bed-wrap" data-bs-bed-wrap>
              <canvas class="bs-bed-canvas" data-bs-bed-canvas aria-label="2D printer bed layout preview"></canvas>
              <canvas class="bs-bed-3d-canvas" data-bs-bed-3d-canvas hidden aria-label="3D printable mesh inspector"></canvas>
              <div class="bs-bed-tooltip" data-bs-bed-tooltip hidden></div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  escapeAttr(v) {
    return String(v || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  initThree() {
    this.canvasWrap = this.root.querySelector('[data-bs-canvas-wrap]');
    this.canvas = this.root.querySelector('[data-bs-canvas]');
    this.sceneKit = createScene(this.canvas, {
      THREE,
      fov: 40,
      near: 0.1,
      far: 200,
      clearColor: 0x131922,
    });
    const { scene, camera, renderer } = this.sceneKit;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.controls = new OrbitControls(camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.setCameraPreset('iso');

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(16, 26, 18);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0008;
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 65;
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 14;
    key.shadow.camera.bottom = -14;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rim.position.set(-14, 12, -12);
    scene.add(rim);

    // 16x16 Stud Baseplate
    this.baseGroup = new THREE.Group();
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.55, metalness: 0.08 });
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 16), plateMat);
    baseBox.position.set(8, -0.2, 8);
    baseBox.receiveShadow = true;
    this.baseGroup.add(baseBox);

    const baseStudGeo = new THREE.CylinderGeometry(STUD_R, STUD_R, 0.16, 14);
    const baseStudInst = new THREE.InstancedMesh(baseStudGeo, plateMat, 16 * 16);
    baseStudInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let x = 0; x < 16; x++) {
      for (let z = 0; z < 16; z++) {
        dummy.position.set(x + 0.5, 0.08, z + 0.5);
        dummy.updateMatrix();
        baseStudInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    this.baseGroup.add(baseStudInst);

    const gridHelper = new THREE.GridHelper(16, 16, 0x475569, 0x334155);
    gridHelper.position.set(8, 0.005, 8);
    this.baseGroup.add(gridHelper);

    // Invisible raycast floor plane at y = 0
    this.floorCollider = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.floorCollider.rotation.x = -Math.PI / 2;
    this.floorCollider.position.set(8, 0, 8);
    this.baseGroup.add(this.floorCollider);
    scene.add(this.baseGroup);

    // Keyboard grid cursor & X-symmetry center line
    this.cursorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.cursorRing.rotation.x = -Math.PI / 2;
    this.cursorRing.position.set(this.cursor.x + 0.5, 0.04, this.cursor.z + 0.5);
    scene.add(this.cursorRing);

    this.mirrorLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.05, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
    );
    this.mirrorLine.position.set(8, 0.03, 8);
    this.mirrorLine.visible = false;
    scene.add(this.mirrorLine);

    // Bricks & Ghost containers
    this.bricksGroup = new THREE.Group();
    scene.add(this.bricksGroup);
    this.ghostGroup = new THREE.Group();
    scene.add(this.ghostGroup);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = null;

    this.resizeObserver = new ResizeObserver(() => this.resizeCanvases());
    this.resizeObserver.observe(this.canvasWrap);

    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (document.hidden || (this.mode !== 'build' && this.mode !== 'bagging')) return;
      this.sceneKit.syncSize();
      this.controls.update();
      this.sceneKit.renderer.render(this.sceneKit.scene, this.sceneKit.camera);
    };
    tick();
  }

  setCameraPreset(view) {
    const target = new THREE.Vector3(8, 2.2, 8);
    if (view === 'top') this.sceneKit.camera.position.set(8, 24, 8.01);
    else if (view === 'front') this.sceneKit.camera.position.set(8, 5.5, 25);
    else if (view === 'side') this.sceneKit.camera.position.set(25, 5.5, 8);
    else this.sceneKit.camera.position.set(19, 14.5, 19);
    this.controls.target.copy(target);
    this.controls.update();
  }

  getMaterial(colorId, { ghost = false, ghostOk = true, dimmed = false } = {}) {
    if (ghost) {
      if (!ghostOk) return this.ghostInvalidMat;
      if (!this.ghostMats.has(colorId)) {
        const col = COLOR_MAP[colorId] || COLORS[0];
        this.ghostMats.set(
          colorId,
          new THREE.MeshStandardMaterial({
            color: col.hex,
            transparent: true,
            opacity: 0.56,
            roughness: 0.3,
            depthWrite: false,
          })
        );
      }
      return this.ghostMats.get(colorId);
    }
    const key = `${colorId}:${dimmed ? 'dim' : 'full'}`;
    if (!this.materials.has(key)) {
      const col = COLOR_MAP[colorId] || COLORS[0];
      this.materials.set(
        key,
        new THREE.MeshStandardMaterial({
          color: col.hex,
          roughness: col.transparent ? 0.16 : 0.24,
          metalness: 0.05,
          transparent: Boolean(col.transparent || dimmed),
          opacity: dimmed ? 0.35 : col.opacity ?? 1,
        })
      );
    }
    return this.materials.get(key);
  }

  getPartGeo(partId) {
    if (!this.partGeometries.has(partId)) {
      this.partGeometries.set(partId, createThreePartGeometry(PART_MAP[partId]));
    }
    return this.partGeometries.get(partId);
  }

  getLayerStepY() {
    return this.explodeView ? PLATE_U + 0.16 : PLATE_U;
  }

  buildBrickMesh(brick, opts = {}) {
    const part = PART_MAP[brick.partId];
    const geo = this.getPartGeo(brick.partId);
    const mat = this.getMaterial(brick.colorId, opts);
    const root = new THREE.Group();
    const rot = normalizeRotation(brick.rot);
    const { spanX, spanZ } = getPartFootprint(brick.partId, rot);

    // Inner pivot rotates around local footprint center then shifts to [0..spanX, 0..spanZ]
    const inner = new THREE.Group();
    inner.rotation.y = (-rot * Math.PI) / 180;
    if (rot === 90) inner.position.set(part.studsZ, 0, 0);
    else if (rot === 180) inner.position.set(part.studsX, 0, part.studsZ);
    else if (rot === 270) inner.position.set(0, 0, part.studsX);

    const body = new THREE.Mesh(geo.bodyGeo, mat);
    body.castShadow = !opts.ghost;
    body.receiveShadow = !opts.ghost;
    body.userData.brickId = brick.id;
    inner.add(body);

    const baseEdgeMat = opts.ghost
      ? opts.ghostOk
        ? this.ghostOkEdgeMaterial
        : this.ghostBadEdgeMaterial
      : opts.isStepCurrent || opts.isLotHighlighted
      ? this.stepEdgeMaterial
      : opts.isFloating
      ? this.floatEdgeMaterial
      : this.edgeMaterial;
    const activeEdgeMat =
      !opts.ghost && brick.id === this.hoveredBrickId ? this.hoverEdgeMaterial : baseEdgeMat;
    const edgeLines = new THREE.LineSegments(geo.edgesGeo, activeEdgeMat);
    inner.add(edgeLines);

    if (!opts.ghost) {
      this.brickEdgeLinesById.set(brick.id, edgeLines);
      this.brickBaseEdgeMatById.set(brick.id, baseEdgeMat);
    }

    if (geo.studGeo) {
      for (const [sx, sy, sz] of geo.studPositions) {
        const stud = new THREE.Mesh(geo.studGeo, mat);
        stud.position.set(sx, sy, sz);
        stud.castShadow = !opts.ghost;
        stud.receiveShadow = !opts.ghost;
        stud.userData.brickId = brick.id;
        inner.add(stud);
      }
    }

    root.add(inner);
    root.position.set(brick.x, brick.y * this.getLayerStepY(), brick.z);
    root.userData.brickId = brick.id;
    root.userData.spanX = spanX;
    root.userData.spanZ = spanZ;
    return root;
  }

  setHoveredBrick(nextId) {
    if (this.hoveredBrickId === nextId) return;
    if (this.hoveredBrickId !== null) {
      const prevLine = this.brickEdgeLinesById.get(this.hoveredBrickId);
      const prevMat = this.brickBaseEdgeMatById.get(this.hoveredBrickId);
      if (prevLine && prevMat) prevLine.material = prevMat;
    }
    this.hoveredBrickId = nextId;
    if (nextId !== null) {
      const nextLine = this.brickEdgeLinesById.get(nextId);
      if (nextLine) nextLine.material = this.hoverEdgeMaterial;
    }
  }

  rebuildSceneBricks() {
    while (this.bricksGroup.children.length) {
      this.bricksGroup.remove(this.bricksGroup.children[0]);
    }
    this.brickEdgeLinesById.clear();
    this.brickBaseEdgeMatById.clear();

    const sup = supportReport(this.project.bricks);
    const floatingSet = new Set(this.highlightFloating ? sup.floatingIds : []);

    if (this.mode === 'bagging' && this.bagPlan && this.bagPlan.bags.length) {
      const allSteps = this.bagPlan.bags.flatMap((b) => b.steps);
      const clampedIdx = Math.max(0, Math.min(allSteps.length - 1, this.activeStepIndex));
      const activeStep = allSteps[clampedIdx];
      const currentIds = new Set(activeStep ? activeStep.brickIds : []);
      const visibleIds = new Set();
      for (let i = 0; i <= clampedIdx; i++) {
        for (const id of allSteps[i].brickIds) visibleIds.add(id);
      }
      for (const brick of this.project.bricks) {
        if (!visibleIds.has(brick.id)) continue;
        const isCurrent = currentIds.has(brick.id);
        this.bricksGroup.add(
          this.buildBrickMesh(brick, {
            isStepCurrent: isCurrent,
            dimmed: this.dimPrevSteps && !isCurrent,
          })
        );
      }
    } else {
      for (const brick of this.project.bricks) {
        if (this.layerSlice > 0 && brick.y >= this.layerSlice) continue;
        const lotKey = `${brick.partId}::${brick.colorId}`;
        const isLotHighlighted = Boolean(this.highlightLotKey && lotKey === this.highlightLotKey);
        this.bricksGroup.add(
          this.buildBrickMesh(brick, {
            isFloating: floatingSet.has(brick.id),
            isLotHighlighted,
            dimmed: Boolean(this.highlightLotKey && !isLotHighlighted),
          })
        );
      }
    }
    this.updateGhost();
  }

  updateGhost() {
    while (this.ghostGroup.children.length) {
      this.ghostGroup.remove(this.ghostGroup.children[0]);
    }
    const showGhost = this.mode === 'build' && this.tool === 'place' && this.hoverCell;
    if (!showGhost) return;

    const { x, y, z } = this.hoverCell;
    const candidate = {
      id: -1,
      partId: this.selectedPartId,
      colorId: this.selectedColorId,
      x,
      y,
      z,
      rot: this.rotation,
    };
    const check = canPlace(this.project.bricks, candidate, this.project.gridSize);
    this.ghostGroup.add(this.buildBrickMesh(candidate, { ghost: true, ghostOk: check.ok }));

    if (this.mirrorX) {
      const mirrored = mirrorBrickPlacement(candidate, this.project.gridSize);
      if (!mirrored.overlapsPrimary) {
        const mCheck = canPlace(this.project.bricks, mirrored.brick, this.project.gridSize);
        this.ghostGroup.add(
          this.buildBrickMesh({ ...mirrored.brick, id: -2 }, { ghost: true, ghostOk: mCheck.ok })
        );
      }
    }
  }

  bindEvents() {
    // Tabs
    this.root.querySelectorAll('[data-bs-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.switchMode(btn.dataset.bsTab));
    });
    this.root.querySelectorAll('[data-bs-jump]').forEach((btn) => {
      btn.addEventListener('click', () => this.switchMode(btn.dataset.bsJump));
    });

    // Topbar controls
    this.root.querySelector('[data-bs-preset]').addEventListener('change', (e) => {
      this.pushUndoSnapshot();
      const proj = createProject(e.target.value);
      this.project = proj;
      this.root.querySelector('[data-bs-name]').value = proj.name;
      this.persistProject();
      this.refreshAll();
      this.setStatus(`Loaded starter kit: ${proj.name}`);
    });

    this.root.querySelector('[data-bs-name]').addEventListener('input', (e) => {
      this.project.name = e.target.value;
      this.persistProject();
    });

    this.root.querySelector('[data-bs-undo]').addEventListener('click', () => this.undo());
    this.root.querySelector('[data-bs-redo]').addEventListener('click', () => this.redo());
    this.root.querySelector('[data-bs-save-json]').addEventListener('click', () => {
      const json = serializeProject(this.project);
      downloadBlob(new Blob([json], { type: 'application/json' }), `${slugify(this.project.name)}.brickkit.json`);
      this.setStatus('Saved project JSON.');
    });
    this.root.querySelector('[data-bs-load-json]').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const loaded = parseProject(text);
        this.pushUndoSnapshot();
        this.project = loaded;
        this.root.querySelector('[data-bs-name]').value = loaded.name;
        this.persistProject();
        this.refreshAll();
        this.setStatus(`Loaded ${loaded.name} (${loaded.bricks.length} bricks).`);
      } catch (err) {
        this.setStatus(`Could not load file: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });

    // Tools, search & camera
    this.root.querySelector('[data-bs-part-search]').addEventListener('input', (e) => {
      this.partQuery = e.target.value.trim().toLowerCase();
      this.renderPalette();
    });
    this.root.querySelectorAll('[data-bs-tool]').forEach((btn) => {
      btn.addEventListener('click', () => this.setTool(btn.dataset.bsTool));
    });
    this.root.querySelector('[data-bs-rotate]').addEventListener('click', () => this.rotatePart());
    this.root.querySelector('[data-bs-mirror]').addEventListener('click', () => this.toggleMirror());
    this.root.querySelector('[data-bs-explode]').addEventListener('click', () => this.toggleExplode());
    this.root.querySelector('[data-bs-clear]').addEventListener('click', () => {
      if (!this.project.bricks.length) return;
      this.pushUndoSnapshot();
      this.project.bricks = [];
      this.highlightLotKey = null;
      this.updateLotBanner();
      this.persistProject();
      this.refreshAll();
      this.setStatus('Cleared baseplate.');
    });
    this.root.querySelector('[data-bs-layer]').addEventListener('input', (e) => {
      this.layerSlice = Number(e.target.value);
      this.root.querySelector('[data-bs-layer-label]').textContent =
        this.layerSlice === 0 ? 'All' : `≤ L${this.layerSlice}`;
      this.rebuildSceneBricks();
    });
    this.root.querySelectorAll('[data-bs-cam]').forEach((btn) => {
      btn.addEventListener('click', () => this.setCameraPreset(btn.dataset.bsCam));
    });

    // Pointer interaction on 3D canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY, button: e.button };
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'build') return;
      this.updateHoverFromPointer(e);
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hoverCell = null;
      this.setHoveredBrick(null);
      this.updateGhost();
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (this.mode !== 'build' || !this.pointerDownPos) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      const btn = this.pointerDownPos.button;
      this.pointerDownPos = null;
      if (btn !== 0 || dist > 5) return;
      this.handleCanvasClick(e);
    });

    // Keyboard shortcuts across studio (ignored inside text inputs/selects)
    this.root.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && k === 'y') {
        e.preventDefault();
        this.redo();
        return;
      }
      if (this.mode === 'bagging') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.stepBy(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.stepBy(1);
        } else if (k === 'x') {
          e.preventDefault();
          this.toggleExplode();
        }
        return;
      }
      if (this.mode !== 'build') return;
      if (k === 'r') {
        e.preventDefault();
        this.rotatePart();
      } else if (k === 'm') {
        e.preventDefault();
        this.toggleMirror();
      } else if (k === 'x') {
        e.preventDefault();
        this.toggleExplode();
      } else if (k === '1') {
        this.setTool('place');
      } else if (k === '2') {
        this.setTool('paint');
      } else if (k === '3') {
        this.setTool('pick');
      } else if (k === '4') {
        this.setTool('erase');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.moveCursor(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.moveCursor(1, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.moveCursor(0, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.moveCursor(0, 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target === this.canvas) {
          e.preventDefault();
          this.placeAtCursor();
        }
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        this.eraseTopAtCursor();
      }
    });

    // BOM controls
    this.root.querySelector('[data-bs-bom-sort]').addEventListener('change', (e) => {
      this.bomSort = e.target.value;
      this.renderBom();
    });
    this.root.querySelector('[data-bs-bom-cat]').addEventListener('change', (e) => {
      this.bomFilterCat = e.target.value;
      this.renderBom();
    });
    this.root.querySelector('[data-bs-bom-col]').addEventListener('change', (e) => {
      this.bomFilterCol = e.target.value;
      this.renderBom();
    });
    this.root.querySelector('[data-bs-export-csv]').addEventListener('click', () => {
      const csv = partsListToCsv(this.bom);
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${slugify(this.project.name)}-parts-list.csv`);
    });
    this.root.querySelector('[data-bs-copy-bom]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(partsListToCsv(this.bom));
        this.setStatus('Copied parts list CSV to clipboard.');
      } catch {
        this.setStatus('Clipboard unavailable — use Export CSV.');
      }
    });

    // Bagging controls
    this.root.querySelectorAll('[data-bs-strategy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.bagStrategy = btn.dataset.bsStrategy;
        this.root.querySelectorAll('[data-bs-strategy]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
        this.activeStepIndex = 0;
        this.stopPlayback();
        this.refreshBagging();
      });
    });
    this.root.querySelector('[data-bs-bag-target]').addEventListener('input', (e) => {
      this.bagTargetSize = Number(e.target.value);
      this.root.querySelector('[data-bs-bag-target-val]').textContent = String(this.bagTargetSize);
      this.activeStepIndex = 0;
      this.stopPlayback();
      this.refreshBagging();
    });
    this.root.querySelector('[data-bs-step-prev]').addEventListener('click', () => this.stepBy(-1));
    this.root.querySelector('[data-bs-step-next]').addEventListener('click', () => this.stepBy(1));
    this.root.querySelector('[data-bs-step-all]').addEventListener('click', () => {
      this.stopPlayback();
      const total = this.getTotalSteps();
      this.activeStepIndex = Math.max(0, total - 1);
      this.updateBagStepUI();
    });
    this.root.querySelector('[data-bs-dim-prev]').addEventListener('click', (e) => {
      this.dimPrevSteps = !this.dimPrevSteps;
      e.currentTarget.setAttribute('aria-pressed', String(this.dimPrevSteps));
      this.rebuildSceneBricks();
    });
    this.root.querySelector('[data-bs-play-speed]').addEventListener('change', (e) => {
      this.playbackSpeed = Number(e.target.value) || 1;
      if (this.isPlayingSteps) {
        this.stopPlayback();
        this.togglePlayback();
      }
    });
    this.root.querySelector('[data-bs-step-play]').addEventListener('click', () => this.togglePlayback());
    this.root.querySelector('[data-bs-step-range]').addEventListener('input', (e) => {
      this.stopPlayback();
      this.activeStepIndex = Number(e.target.value);
      this.updateBagStepUI();
    });
    this.root.querySelector('[data-bs-export-booklet]').addEventListener('click', () => {
      const fullBom = buildPartsList(this.project.bricks, { bagMap: this.bagPlan.bagByBrickId });
      const html = bagPlanToHtmlBooklet(this.project, fullBom, this.bagPlan);
      downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${slugify(this.project.name)}-assembly-booklet.html`);
    });
    this.root.querySelector('[data-bs-export-guide]').addEventListener('click', () => {
      const fullBom = buildPartsList(this.project.bricks, { bagMap: this.bagPlan.bagByBrickId });
      const md = bagPlanToMarkdown(this.project, fullBom, this.bagPlan);
      downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), `${slugify(this.project.name)}-bagging-guide.md`);
    });

    // Print controls
    this.root.querySelectorAll('[data-bs-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.printTemplate = btn.dataset.bsTpl;
        this.root.querySelectorAll('[data-bs-tpl]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
        this.activePlateIndex = 0;
        this.refreshPrint();
      });
    });
    this.root.querySelector('[data-bs-printer]').addEventListener('change', (e) => {
      this.printerKey = e.target.value;
      this.activePlateIndex = 0;
      this.refreshPrint();
    });
    this.root.querySelector('[data-bs-print-scope]').addEventListener('change', (e) => {
      this.printTarget = e.target.value;
      this.activePlateIndex = 0;
      this.refreshPrint();
    });
    this.root.querySelector('[data-bs-clearance]').addEventListener('input', (e) => {
      this.printClearance = Number(e.target.value);
      this.root.querySelector('[data-bs-clearance-val]').textContent = `${this.printClearance.toFixed(2)} mm`;
      this.refreshPrint();
    });
    this.root.querySelector('[data-bs-scale]').addEventListener('change', (e) => {
      this.printScale = Number(e.target.value);
      this.activePlateIndex = 0;
      this.refreshPrint();
    });
    this.root.querySelector('[data-bs-underside]').addEventListener('change', (e) => {
      this.printUnderside = e.target.value;
      this.refreshPrint();
    });
    this.root.querySelectorAll('[data-bs-print-view]').forEach((btn) => {
      btn.addEventListener('click', () => this.setPrintViewMode(btn.dataset.bsPrintView));
    });
    this.root.querySelector('[data-bs-print-flip]').addEventListener('click', (e) => {
      this.printFlipped = !this.printFlipped;
      e.currentTarget.setAttribute('aria-pressed', String(this.printFlipped));
      this.syncPrintThreeScene();
    });
    this.root.querySelectorAll('[data-bs-dl]').forEach((btn) => {
      btn.addEventListener('click', () => this.downloadPrintArtifact(btn.dataset.bsDl));
    });

    const bedCanvas = this.root.querySelector('[data-bs-bed-canvas]');
    const bedTooltip = this.root.querySelector('[data-bs-bed-tooltip]');
    bedCanvas.addEventListener('pointermove', (e) => {
      if (this.printViewMode !== '2d' || !this.printCanvasRects.length) {
        bedTooltip.hidden = true;
        return;
      }
      const rect = bedCanvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hit = this.printCanvasRects.find(
        (r) => px >= r.x && px <= r.x + r.pw && py >= r.y && py <= r.y + r.pd
      );
      if (!hit) {
        bedTooltip.hidden = true;
        return;
      }
      const p = hit.p;
      bedTooltip.hidden = false;
      bedTooltip.textContent = `${p.name}${p.colorName ? ` · ${p.colorName}` : ''} · ${p.w.toFixed(1)}×${p.d.toFixed(1)} mm`;
      bedTooltip.style.left = `${Math.min(rect.width - 170, Math.max(8, px + 10))}px`;
      bedTooltip.style.top = `${Math.max(8, py - 26)}px`;
    });
    bedCanvas.addEventListener('pointerleave', () => {
      bedTooltip.hidden = true;
    });

    document.addEventListener('creation-app-resize', () => this.resizeCanvases());
    window.addEventListener('resize', () => this.resizeCanvases());
  }

  toggleMirror() {
    this.mirrorX = !this.mirrorX;
    this.mirrorLine.visible = this.mirrorX;
    const btn = this.root.querySelector('[data-bs-mirror]');
    if (btn) btn.setAttribute('aria-pressed', String(this.mirrorX));
    this.updateGhost();
    this.setStatus(this.mirrorX ? 'Mirror X enabled across center line.' : 'Mirror X disabled.');
  }

  toggleExplode() {
    this.explodeView = !this.explodeView;
    const btn = this.root.querySelector('[data-bs-explode]');
    if (btn) btn.setAttribute('aria-pressed', String(this.explodeView));
    this.rebuildSceneBricks();
    this.setStatus(this.explodeView ? 'Exploded layer view enabled.' : 'Standard stacked view.');
  }

  updateLotBanner() {
    const banner = this.root.querySelector('[data-bs-lot-banner]');
    if (!banner) return;
    if (!this.highlightLotKey || this.mode !== 'build') {
      banner.hidden = true;
      banner.innerHTML = '';
      return;
    }
    const [partId, colorId] = this.highlightLotKey.split('::');
    const part = PART_MAP[partId];
    const col = COLOR_MAP[colorId];
    banner.hidden = false;
    banner.innerHTML = `<span>Highlighting: <strong>${col?.name || colorId} ${part?.name || partId}</strong></span> <button type="button" class="bs-mini" data-bs-clear-lot>Clear</button>`;
    banner.querySelector('[data-bs-clear-lot]')?.addEventListener('click', () => {
      this.highlightLotKey = null;
      this.updateLotBanner();
      this.rebuildSceneBricks();
    });
  }

  switchMode(nextMode) {
    this.mode = nextMode;
    this.stopPlayback();
    this.setHoveredBrick(null);
    this.root.querySelectorAll('[data-bs-tab]').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.bsTab === nextMode));
    });
    this.root.querySelectorAll('[data-bs-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.bsPanel !== nextMode;
    });

    // Move shared WebGL viewport cleanly between Tab 1 and Tab 3
    const buildSlot = this.root.querySelector('[data-bs-build-slot]');
    const bagSlot = this.root.querySelector('[data-bs-bag-slot]');
    const stepBanner = this.root.querySelector('[data-bs-step-banner]');
    if (nextMode === 'build') {
      buildSlot.appendChild(this.canvasWrap);
      stepBanner.hidden = true;
      this.cursorRing.visible = true;
      this.mirrorLine.visible = this.mirrorX;
    } else if (nextMode === 'bagging') {
      bagSlot.appendChild(this.canvasWrap);
      stepBanner.hidden = false;
      this.cursorRing.visible = false;
      this.mirrorLine.visible = false;
    }
    this.updateLotBanner();

    if (nextMode === 'bom') this.renderBom();
    if (nextMode === 'bagging') this.refreshBagging();
    if (nextMode === 'print') this.refreshPrint();

    this.rebuildSceneBricks();
    requestAnimationFrame(() => this.resizeCanvases());
  }

  resizeCanvases() {
    if (this.sceneKit && (this.mode === 'build' || this.mode === 'bagging')) {
      this.sceneKit.syncSize();
    }
    if (this.mode === 'print') {
      if (this.printViewMode === '3d' && this.printThree) {
        this.printThree.sceneKit.syncSize();
      } else {
        this.drawPrintBedCanvas();
      }
    }
  }

  setTool(tool) {
    this.tool = tool;
    this.root.querySelectorAll('[data-bs-tool]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.bsTool === tool))
    );
    this.updateGhost();
  }

  rotatePart() {
    this.rotation = normalizeRotation(this.rotation + 90);
    this.root.querySelector('[data-bs-rot-val]').textContent = `${this.rotation}°`;
    this.updateGhost();
  }

  moveCursor(dx, dz) {
    this.cursor.x = Math.max(0, Math.min(15, this.cursor.x + dx));
    this.cursor.z = Math.max(0, Math.min(15, this.cursor.z + dz));
    this.cursorRing.position.set(this.cursor.x + 0.5, 0.04, this.cursor.z + 0.5);
    const y = findLandingY(this.project.bricks, this.selectedPartId, this.cursor.x, this.cursor.z, this.rotation);
    if (y !== null) {
      this.hoverCell = { x: this.cursor.x, y, z: this.cursor.z };
      this.updateGhost();
    }
    this.setStatus(`Cursor (${this.cursor.x}, ${this.cursor.z}) · Press Enter to place ${PART_MAP[this.selectedPartId].name}`);
  }

  placeAtCursor() {
    const y = findLandingY(this.project.bricks, this.selectedPartId, this.cursor.x, this.cursor.z, this.rotation);
    if (y === null) {
      this.setStatus('Cannot place here: part extends outside baseplate.');
      return;
    }
    this.commitPlace(this.cursor.x, y, this.cursor.z);
  }

  eraseTopAtCursor() {
    const matches = this.project.bricks.filter((b) => {
      const { cells } = getPartFootprint(b.partId, b.rot);
      return cells.some(([dx, dz]) => b.x + dx === this.cursor.x && b.z + dz === this.cursor.z);
    });
    if (!matches.length) return;
    matches.sort((a, b) => b.y - a.y);
    const target = matches[0];
    this.pushUndoSnapshot();
    this.project.bricks = this.project.bricks.filter((b) => b.id !== target.id);
    this.persistProject();
    this.refreshAll();
    this.setStatus(`Removed ${PART_MAP[target.partId].name}.`);
  }

  raycastFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.sceneKit.camera);
    const targets = [...this.bricksGroup.children, this.floorCollider];
    return this.raycaster.intersectObjects(targets, true);
  }

  updateHoverFromPointer(e) {
    const hits = this.raycastFromEvent(e);
    if (!hits.length) {
      this.hoverCell = null;
      this.setHoveredBrick(null);
      this.updateGhost();
      return;
    }
    const hit = hits[0];
    const hitBrickId = hit.object.userData?.brickId;

    if (this.tool !== 'place') {
      this.setHoveredBrick(hitBrickId ?? null);
      this.hoverCell = null;
      this.updateGhost();
      if (hitBrickId !== undefined) {
        const b = this.project.bricks.find((item) => item.id === hitBrickId);
        if (b) {
          this.setStatus(`${this.tool.toUpperCase()}: ${COLOR_MAP[b.colorId]?.name || b.colorId} ${PART_MAP[b.partId]?.name || b.partId} (L${b.y + 1})`);
        }
      }
      return;
    }

    this.setHoveredBrick(null);
    const p = hit.point;
    const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    const hitBrick = hitBrickId !== undefined ? this.project.bricks.find((b) => b.id === hitBrickId) : null;
    const hitPart = hitBrick ? PART_MAP[hitBrick.partId] : null;

    const part = PART_MAP[this.selectedPartId];
    const { spanX, spanZ } = getPartFootprint(this.selectedPartId, this.rotation);

    let gx = Math.floor(p.x + n.x * 0.08);
    let gz = Math.floor(p.z + n.z * 0.08);
    if (n.x < -0.5) gx -= spanX - 1;
    if (n.z < -0.5) gz -= spanZ - 1;
    gx = Math.max(0, Math.min(16 - spanX, gx));
    gz = Math.max(0, Math.min(16 - spanZ, gz));

    const stepY = this.getLayerStepY();
    let gy = Math.max(0, Math.round((p.y + n.y * 0.08) / stepY));
    if (hit.object === this.floorCollider) {
      const landed = findLandingY(this.project.bricks, this.selectedPartId, gx, gz, this.rotation, 0);
      if (landed !== null) gy = landed;
    } else if (n.y > 0.5 && hitBrick && hitPart) {
      const surfaceY = hitBrick.y + hitPart.plates;
      const landed = findLandingYFromSurface(this.project.bricks, this.selectedPartId, gx, gz, this.rotation, surfaceY);
      gy = landed !== null ? landed : surfaceY;
    } else if (n.y < -0.5 && hitBrick) {
      gy = Math.max(0, hitBrick.y - part.plates);
    } else if (hitBrick) {
      gy = hitBrick.y;
    }

    this.hoverCell = { x: gx, y: gy, z: gz };
    this.cursor = { x: gx, z: gz };
    this.cursorRing.position.set(gx + 0.5, 0.04, gz + 0.5);
    this.updateGhost();
  }

  findMirroredMatch(target) {
    const m = mirrorBrickPlacement(target, this.project.gridSize);
    if (m.overlapsPrimary) return null;
    return this.project.bricks.find(
      (b) =>
        b.id !== target.id &&
        b.partId === m.brick.partId &&
        b.x === m.brick.x &&
        b.y === m.brick.y &&
        b.z === m.brick.z &&
        normalizeRotation(b.rot) === m.brick.rot
    ) || null;
  }

  handleCanvasClick(e) {
    const hits = this.raycastFromEvent(e);
    if (!hits.length) return;
    const hit = hits[0];
    const brickId = hit.object.userData?.brickId;
    const effectiveTool = e.shiftKey ? 'erase' : e.altKey ? 'pick' : this.tool;

    if (effectiveTool === 'erase') {
      if (brickId !== undefined) {
        const target = this.project.bricks.find((b) => b.id === brickId);
        if (!target) return;
        const mirrorTarget = this.mirrorX ? this.findMirroredMatch(target) : null;
        this.pushUndoSnapshot();
        const dropIds = new Set([target.id]);
        if (mirrorTarget) dropIds.add(mirrorTarget.id);
        this.project.bricks = this.project.bricks.filter((b) => !dropIds.has(b.id));
        this.setHoveredBrick(null);
        this.persistProject();
        this.refreshAll();
        this.setStatus(mirrorTarget ? 'Removed brick + mirror pair.' : 'Removed brick.');
      }
      return;
    }

    if (effectiveTool === 'paint') {
      if (brickId !== undefined) {
        const target = this.project.bricks.find((b) => b.id === brickId);
        const mirrorTarget = target && this.mirrorX ? this.findMirroredMatch(target) : null;
        const needPrimary = target && target.colorId !== this.selectedColorId;
        const needMirror = mirrorTarget && mirrorTarget.colorId !== this.selectedColorId;
        if (needPrimary || needMirror) {
          this.pushUndoSnapshot();
          if (needPrimary) target.colorId = this.selectedColorId;
          if (needMirror) mirrorTarget.colorId = this.selectedColorId;
          this.persistProject();
          this.refreshAll();
          this.setStatus(
            `Painted ${PART_MAP[target.partId].name} ${COLOR_MAP[this.selectedColorId].name}${needMirror ? ' (+ mirror)' : ''}.`
          );
        }
      }
      return;
    }

    if (effectiveTool === 'pick') {
      if (brickId !== undefined) {
        const target = this.project.bricks.find((b) => b.id === brickId);
        if (target) {
          this.selectedPartId = target.partId;
          this.selectedColorId = target.colorId;
          this.rotation = target.rot;
          this.root.querySelector('[data-bs-rot-val]').textContent = `${this.rotation}°`;
          this.setTool('place');
          this.renderPalette();
          this.setStatus(`Picked ${COLOR_MAP[target.colorId].name} ${PART_MAP[target.partId].name}.`);
        }
      }
      return;
    }

    // Place mode
    this.updateHoverFromPointer(e);
    if (this.hoverCell) {
      this.commitPlace(this.hoverCell.x, this.hoverCell.y, this.hoverCell.z);
    }
  }

  commitPlace(x, y, z) {
    const candidate = {
      id: this.project.nextId,
      partId: this.selectedPartId,
      colorId: this.selectedColorId,
      x,
      y,
      z,
      rot: this.rotation,
    };
    const check = canPlace(this.project.bricks, candidate, this.project.gridSize);
    if (!check.ok) {
      this.setStatus(check.reason);
      return;
    }
    this.pushUndoSnapshot();
    this.project.nextId += 1;
    this.project.bricks.push(candidate);

    let placedMirror = false;
    if (this.mirrorX) {
      const m = mirrorBrickPlacement(candidate, this.project.gridSize);
      if (!m.overlapsPrimary) {
        const mirrorCandidate = { ...m.brick, id: this.project.nextId };
        if (canPlace(this.project.bricks, mirrorCandidate, this.project.gridSize).ok) {
          this.project.nextId += 1;
          this.project.bricks.push(mirrorCandidate);
          placedMirror = true;
        }
      }
    }

    this.persistProject();
    this.refreshAll();
    this.setStatus(
      `Placed ${COLOR_MAP[this.selectedColorId].name} ${PART_MAP[this.selectedPartId].name} at (${x}, ${z}, L${y + 1})${placedMirror ? ' + mirror' : ''}.`
    );
  }

  setStatus(msg) {
    const el = this.root.querySelector('[data-bs-status]');
    if (el) el.textContent = msg;
  }

  refreshAll() {
    this.bagPlan = planKitBags(this.project.bricks, {
      strategy: this.bagStrategy,
      targetPerBag: this.bagTargetSize,
    });
    this.bom = buildPartsList(this.project.bricks, {
      sortBy: this.bomSort,
      category: this.bomFilterCat,
      color: this.bomFilterCol,
      bagMap: this.bagPlan.bagByBrickId,
    });

    this.root.querySelector('[data-bs-undo]').disabled = this.history.length === 0;
    this.root.querySelector('[data-bs-redo]').disabled = this.redoStack.length === 0;

    this.renderPalette();
    this.renderSnapshot();
    this.rebuildSceneBricks();

    if (this.mode === 'bom') this.renderBom();
    if (this.mode === 'bagging') this.refreshBagging();
    if (this.mode === 'print') this.refreshPrint();
  }

  renderPalette() {
    const catBox = this.root.querySelector('[data-bs-cats]');
    catBox.innerHTML = CATEGORIES.map(
      (c) =>
        `<button type="button" data-bs-cat="${c.id}" aria-pressed="${c.id === this.selectedCategory}">${c.label}</button>`
    ).join('');
    catBox.querySelectorAll('[data-bs-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedCategory = btn.dataset.bsCat;
        this.renderPalette();
      });
    });

    const partsBox = this.root.querySelector('[data-bs-parts]');
    const prevScrollTop = partsBox.scrollTop;
    const q = this.partQuery;
    const filtered = PARTS.filter((p) => {
      const catOk = this.selectedCategory === 'all' || p.category === this.selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
    partsBox.innerHTML = filtered.length
      ? filtered
          .map(
            (p) => `
      <button type="button" class="bs-part-item" role="option" aria-selected="${p.id === this.selectedPartId}" data-bs-part="${p.id}" title="${this.escapeAttr(p.description)}">
        <span class="bs-part-svg">${svgIconForPart(p)}</span>
        <span class="bs-part-meta"><strong>${p.name}</strong><small>#${p.code} · ${p.plates}p</small></span>
      </button>`
          )
          .join('')
      : '<p class="bs-note">No matching parts.</p>';
    partsBox.scrollTop = prevScrollTop;
    partsBox.querySelectorAll('[data-bs-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPartId = btn.dataset.bsPart;
        this.setTool('place');
        this.renderPalette();
        this.updateGhost();
      });
    });

    const colorBox = this.root.querySelector('[data-bs-colors]');
    colorBox.innerHTML = COLORS.map(
      (c) => `
      <button type="button" class="bs-swatch${c.transparent ? ' is-trans' : ''}" data-bs-color="${c.id}"
        aria-label="${c.name}" aria-pressed="${c.id === this.selectedColorId}" title="${c.name}"
        style="background:${c.hex};"></button>`
    ).join('');
    colorBox.querySelectorAll('[data-bs-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedColorId = btn.dataset.bsColor;
        this.renderPalette();
        this.updateGhost();
      });
    });
    this.root.querySelector('[data-bs-color-name]').textContent = COLOR_MAP[this.selectedColorId]?.name || '';
  }

  renderSnapshot() {
    const s = this.bom.summary;
    const sup = supportReport(this.project.bricks);
    const snap = this.root.querySelector('[data-bs-snapshot]');
    snap.innerHTML = `
      <div><dt>Pieces</dt><dd>${s.totalPieces}</dd></div>
      <div><dt>Unique lots</dt><dd>${s.uniqueLots}</dd></div>
      <div><dt>Molds</dt><dd>${s.uniqueMolds}</dd></div>
      <div><dt>Size (mm)</dt><dd>${s.dimensionsMm.x}×${s.dimensionsMm.z}×${s.dimensionsMm.y}</dd></div>
    `;
    const supBox = this.root.querySelector('[data-bs-support]');
    if (!this.project.bricks.length) {
      supBox.innerHTML = '<span class="bs-pill">Empty baseplate</span>';
    } else if (sup.floatingIds.length === 0 && sup.warnings.length === 0) {
      supBox.innerHTML = '<span class="bs-pill is-good">All bricks grounded ✓</span>';
    } else {
      supBox.innerHTML = `
        <span class="bs-pill is-warn">${sup.floatingIds.length} floating / ${sup.warnings.length} alert(s)</span>
        <button type="button" class="bs-mini" data-bs-highlight-float aria-pressed="${this.highlightFloating}">
          ${this.highlightFloating ? 'Hide alerts' : 'Highlight'}
        </button>
      `;
      supBox.querySelector('[data-bs-highlight-float]')?.addEventListener('click', () => {
        this.highlightFloating = !this.highlightFloating;
        this.renderSnapshot();
        this.rebuildSceneBricks();
      });
    }
  }

  renderBom() {
    this.bom = buildPartsList(this.project.bricks, {
      sortBy: this.bomSort,
      category: this.bomFilterCat,
      color: this.bomFilterCol,
      bagMap: this.bagPlan.bagByBrickId,
    });
    const fullBom = buildPartsList(this.project.bricks, { bagMap: this.bagPlan.bagByBrickId });
    const s = fullBom.summary;
    this.root.querySelector('[data-bs-bom-kpis]').innerHTML = `
      <span><strong>${s.totalPieces}</strong> pieces</span>
      <span><strong>${s.uniqueLots}</strong> part-color lots</span>
      <span><strong>${s.uniqueMolds}</strong> unique molds</span>
      <span><strong>${s.totalMassG} g</strong> est. mass</span>
      <span><strong>${s.dimensionsMm.x}×${s.dimensionsMm.z}×${s.dimensionsMm.y} mm</strong></span>
    `;

    const eff = analyzeLotEfficiency(fullBom);
    const insightsBox = this.root.querySelector('[data-bs-bom-insights]');
    if (eff.colorBreakdown.length) {
      const barSegs = eff.colorBreakdown
        .map(
          (c) =>
            `<span class="bs-color-seg" style="width:${Math.max(1.5, c.percent)}%;background:${c.colorHex};" title="${this.escapeAttr(c.colorName)}: ${c.count} pcs (${c.percent}%)"></span>`
        )
        .join('');
      const tipText =
        eff.singleUseLots > 0
          ? `${eff.singleUseLots} single-piece lot(s) — merge colors below to cut unique lots.`
          : 'Great lot reuse — zero single-piece orphan lots!';
      insightsBox.hidden = false;
      insightsBox.innerHTML = `
        <div class="bs-color-bar" role="img" aria-label="Color distribution across ${s.totalPieces} pieces">${barSegs}</div>
        <span class="bs-pill ${eff.singleUseLots > 0 ? '' : 'is-good'}">${tipText}</span>
      `;
    } else {
      insightsBox.hidden = true;
      insightsBox.innerHTML = '';
    }

    const tbody = this.root.querySelector('[data-bs-bom-body]');
    if (!this.bom.items.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="bs-empty-cell">No parts match the current filter.</td></tr>`;
      return;
    }
    tbody.innerHTML = this.bom.items
      .map((item) => {
        const part = PART_MAP[item.partId];
        const lotKey = `${item.partId}::${item.colorId}`;
        const bagsHtml = item.bags.length
          ? item.bags.map((n) => `<span class="bs-bag-chip">Bag ${n}</span>`).join(' ')
          : '<span class="bs-muted">—</span>';
        const colorOpts = COLORS.map(
          (c) => `<option value="${c.id}"${c.id === item.colorId ? ' selected' : ''}>${c.name}</option>`
        ).join('');
        return `
        <tr>
          <td><div class="bs-bom-part">${svgIconForPart(part)}<span>${item.name}</span></div></td>
          <td>#${item.code}</td>
          <td><span class="bs-dot" style="background:${item.colorHex};"></span>${item.colorName}</td>
          <td>${item.studsX}×${item.studsZ} (${item.plates}p)</td>
          <td><strong>${item.count}</strong></td>
          <td>${bagsHtml}</td>
          <td>${item.totalMassG.toFixed(1)} g</td>
          <td>
            <div class="bs-bom-actions">
              <button type="button" class="bs-mini" data-bs-find-lot="${lotKey}" title="Highlight these bricks in 3D">Find</button>
              <select class="bs-recolor-sel" data-bs-recolor-lot="${lotKey}" aria-label="Recolor all ${this.escapeAttr(item.colorName)} ${this.escapeAttr(item.name)}">${colorOpts}</select>
            </div>
          </td>
        </tr>`;
      })
      .join('');

    tbody.querySelectorAll('[data-bs-find-lot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.highlightLotKey = btn.dataset.bsFindLot;
        this.switchMode('build');
      });
    });

    tbody.querySelectorAll('[data-bs-recolor-lot]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const [partId, fromColor] = sel.dataset.bsRecolorLot.split('::');
        const toColor = e.target.value;
        if (!toColor || toColor === fromColor) return;
        this.pushUndoSnapshot();
        let count = 0;
        for (const brick of this.project.bricks) {
          if (brick.partId === partId && brick.colorId === fromColor) {
            brick.colorId = toColor;
            count++;
          }
        }
        this.persistProject();
        this.refreshAll();
        this.setStatus(
          `Recolored ${count}× ${PART_MAP[partId]?.name || partId} to ${COLOR_MAP[toColor]?.name || toColor}.`
        );
      });
    });
  }

  getTotalSteps() {
    if (!this.bagPlan) return 0;
    return this.bagPlan.bags.reduce((sum, bag) => sum + bag.steps.length, 0);
  }

  refreshBagging() {
    this.bagPlan = planKitBags(this.project.bricks, {
      strategy: this.bagStrategy,
      targetPerBag: this.bagTargetSize,
    });
    const m = this.bagPlan.metrics;
    this.root.querySelector('[data-bs-bag-scorecard]').innerHTML = `
      <div><span>Bags</span><strong>${m.bagCount}</strong></div>
      <div><span>Avg lots/bag</span><strong>${m.avgUniqueLotsPerBag}</strong></div>
      <div><span>Order conflicts</span><strong class="${m.dependencyViolations === 0 ? 'is-good' : 'is-warn'}">${m.dependencyViolations}</strong></div>
      <div><span>Efficiency</span><strong>${m.efficiencyScore}/100</strong></div>
    `;
    this.root.querySelector('[data-bs-bag-note]').textContent = m.notes;

    const cardsBox = this.root.querySelector('[data-bs-bag-cards]');
    const jumpBox = this.root.querySelector('[data-bs-bag-jumps]');
    if (!this.bagPlan.bags.length) {
      cardsBox.innerHTML = '<p class="bs-note">Place bricks in Build 3D to generate kit bags.</p>';
      jumpBox.innerHTML = '';
    } else {
      let runningStep = 0;
      const jumpHtml = [];
      cardsBox.innerHTML = this.bagPlan.bags
        .map((bag) => {
          const startIdx = runningStep;
          runningStep += bag.steps.length;
          jumpHtml.push(`<button type="button" class="bs-mini" data-bs-jump-step="${startIdx}">Bag ${bag.bagNumber}</button>`);
          const dots = bag.colors
            .map((cid) => `<i class="bs-dot" style="background:${COLOR_MAP[cid]?.hex || '#888'};" title="${COLOR_MAP[cid]?.name || cid}"></i>`)
            .join('');
          const list = bag.parts
            .map((p) => `<li><strong>${p.count}×</strong> ${p.colorName} ${p.name}</li>`)
            .join('');
          return `
            <article class="bs-bag-card" data-bs-bag-card="${bag.bagNumber}">
              <button type="button" class="bs-bag-card-btn" data-bs-jump-step="${startIdx}">
                <h3>Bag ${bag.bagNumber} · ${bag.title}</h3>
                <span>${bag.pieceCount} pcs · ${bag.uniqueLots} lots · ${bag.massG} g</span>
              </button>
              <div class="bs-bag-colors">${dots}</div>
              <ul>${list}</ul>
            </article>`;
        })
        .join('');
      jumpBox.innerHTML = jumpHtml.join('');
      this.root.querySelectorAll('[data-bs-jump-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.stopPlayback();
          this.activeStepIndex = Number(btn.dataset.bsJumpStep);
          this.updateBagStepUI();
        });
      });
    }

    const total = this.getTotalSteps();
    const range = this.root.querySelector('[data-bs-step-range]');
    range.max = String(Math.max(0, total - 1));
    this.activeStepIndex = Math.max(0, Math.min(Math.max(0, total - 1), this.activeStepIndex));
    this.updateBagStepUI();
  }

  updateBagStepUI() {
    const allSteps = [];
    for (const bag of this.bagPlan.bags) {
      for (const step of bag.steps) allSteps.push({ bag, step });
    }
    const range = this.root.querySelector('[data-bs-step-range]');
    const label = this.root.querySelector('[data-bs-step-label]');
    const callout = this.root.querySelector('[data-bs-step-callout]');
    const banner = this.root.querySelector('[data-bs-step-banner]');

    if (!allSteps.length) {
      range.value = '0';
      label.textContent = 'Step 0 / 0';
      callout.innerHTML = '<span class="bs-muted">No assembly steps yet.</span>';
      banner.textContent = '';
      this.rebuildSceneBricks();
      return;
    }

    const idx = Math.max(0, Math.min(allSteps.length - 1, this.activeStepIndex));
    this.activeStepIndex = idx;
    const { bag, step } = allSteps[idx];
    range.value = String(idx);
    label.textContent = `Step ${step.stepNumber} / ${allSteps.length}`;
    banner.textContent = `Bag ${bag.bagNumber} (${bag.title}) · Step ${step.stepNumber} · Layer ${step.layerY + 1}`;
    this.root.querySelectorAll('[data-bs-bag-card]').forEach((card) => {
      card.classList.toggle('is-active', Number(card.dataset.bsBagCard) === bag.bagNumber);
    });
    callout.innerHTML = `
      <strong>Step ${step.stepNumber} parts (Layer ${step.layerY + 1}):</strong>
      <div class="bs-step-parts">
        ${step.parts
          .map(
            (p) =>
              `<span class="bs-step-chip"><i class="bs-dot" style="background:${p.colorHex};"></i>${p.count}× ${p.colorName} ${p.name}</span>`
          )
          .join('')}
      </div>
    `;
    this.rebuildSceneBricks();
  }

  stepBy(delta) {
    this.stopPlayback();
    const total = this.getTotalSteps();
    if (!total) return;
    this.activeStepIndex = Math.max(0, Math.min(total - 1, this.activeStepIndex + delta));
    this.updateBagStepUI();
  }

  togglePlayback() {
    if (this.isPlayingSteps) {
      this.stopPlayback();
      return;
    }
    const total = this.getTotalSteps();
    if (!total) return;
    if (this.activeStepIndex >= total - 1) this.activeStepIndex = 0;
    this.isPlayingSteps = true;
    this.root.querySelector('[data-bs-step-play]').textContent = 'Pause';
    this.updateBagStepUI();
    const intervalMs = Math.round(1100 / (this.playbackSpeed || 1));
    this.playTimer = setInterval(() => {
      if (this.activeStepIndex >= total - 1) {
        this.stopPlayback();
        return;
      }
      this.activeStepIndex += 1;
      this.updateBagStepUI();
    }, intervalMs);
  }

  stopPlayback() {
    this.isPlayingSteps = false;
    if (this.playTimer) {
      clearInterval(this.playTimer);
      this.playTimer = null;
    }
    const btn = this.root.querySelector('[data-bs-step-play]');
    if (btn) btn.textContent = 'Play Build';
  }

  getScopedBricks() {
    if (this.printTarget.startsWith('bag:')) {
      const n = Number(this.printTarget.split(':')[1]);
      const bag = this.bagPlan.bags.find((b) => b.bagNumber === n);
      return bag ? bag.bricks : [];
    }
    return this.project.bricks;
  }

  setPrintViewMode(nextView) {
    this.printViewMode = nextView === '3d' ? '3d' : '2d';
    this.root.querySelectorAll('[data-bs-print-view]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.bsPrintView === this.printViewMode));
    });
    const canvas2d = this.root.querySelector('[data-bs-bed-canvas]');
    const canvas3d = this.root.querySelector('[data-bs-bed-3d-canvas]');
    const flipBtn = this.root.querySelector('[data-bs-print-flip]');
    const tooltip = this.root.querySelector('[data-bs-bed-tooltip]');
    tooltip.hidden = true;

    if (this.printViewMode === '3d') {
      canvas2d.hidden = true;
      canvas3d.hidden = false;
      flipBtn.hidden = false;
      if (!this.printThree) this.initPrintThree();
      this.syncPrintThreeScene(true);
    } else {
      canvas2d.hidden = false;
      canvas3d.hidden = true;
      flipBtn.hidden = true;
      this.drawPrintBedCanvas();
    }
  }

  initPrintThree() {
    const canvas3d = this.root.querySelector('[data-bs-bed-3d-canvas]');
    if (!canvas3d) return;
    try {
      const sceneKit = createScene(canvas3d, {
        THREE,
        fov: 40,
        near: 0.5,
        far: 1500,
        clearColor: 0x0f141c,
      });
      const { scene, camera } = sceneKit;
      camera.position.set(140, 130, 160);

      const controls = new OrbitControls(camera, canvas3d);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 20;
      controls.maxDistance = 600;

      scene.add(new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.05));
      const key = new THREE.DirectionalLight(0xffffff, 1.25);
      key.position.set(120, 180, 140);
      scene.add(key);
      const under = new THREE.DirectionalLight(0x93c5fd, 0.65);
      under.position.set(-100, -140, -90);
      scene.add(under);

      const bedGroup = new THREE.Group();
      const meshGroup = new THREE.Group();
      scene.add(bedGroup);
      scene.add(meshGroup);

      this.printThree = { sceneKit, controls, bedGroup, meshGroup, lastKey: '' };

      const tick = () => {
        this.printRafId = requestAnimationFrame(tick);
        if (document.hidden || this.mode !== 'print' || this.printViewMode !== '3d' || !this.printThree) return;
        this.printThree.sceneKit.syncSize();
        this.printThree.controls.update();
        this.printThree.sceneKit.renderer.render(this.printThree.sceneKit.scene, this.printThree.sceneKit.camera);
      };
      tick();
    } catch {
      this.printThree = null;
      this.setPrintViewMode('2d');
      this.setStatus('3D mesh inspector unavailable — showing 2D bed layout.');
    }
  }

  disposeGroupChildren(group) {
    while (group.children.length) {
      const child = group.children[0];
      group.remove(child);
      child.traverse?.((node) => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose());
          else node.material.dispose();
        }
      });
    }
  }

  syncPrintThreeScene(resetCam = false) {
    if (!this.printThree || !this.activePrintData) return;
    const { sceneKit, controls, bedGroup, meshGroup } = this.printThree;
    sceneKit.syncSize();
    this.disposeGroupChildren(bedGroup);
    this.disposeGroupChildren(meshGroup);

    const printer = this.activePrintData.printer || DEFAULT_PRINTER;
    const bw = printer.build.x;
    const bd = printer.build.y;

    const bedPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, bd),
      new THREE.MeshBasicMaterial({ color: 0x16202e, side: THREE.DoubleSide })
    );
    bedPlane.rotation.x = -Math.PI / 2;
    bedPlane.position.y = -0.15;
    bedGroup.add(bedPlane);

    const gridSpan = Math.max(bw, bd);
    const grid = new THREE.GridHelper(gridSpan, Math.max(8, Math.round(gridSpan / 20)), 0x3b82f6, 0x293548);
    bedGroup.add(grid);

    const data = this.activePrintData;
    const bodies = data.mode === 'calibration' ? data.calib?.bodies : data.bodies;
    if (!bodies || !bodies.length) return;

    for (const body of bodies) {
      const src = body.positions;
      const converted = new Float32Array(src.length);
      for (let i = 0; i < src.length; i += 3) {
        converted[i] = src[i];
        converted[i + 1] = src[i + 2]; // Z-up -> Y-up
        converted[i + 2] = -src[i + 1];
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(converted, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: body.color || '#a0a5a9',
        roughness: 0.34,
        metalness: 0.06,
      });
      meshGroup.add(new THREE.Mesh(geo, mat));
    }

    meshGroup.rotation.set(this.printFlipped ? Math.PI : 0, 0, 0);
    meshGroup.position.set(0, 0, 0);
    meshGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(meshGroup);
    if (this.printFlipped && Number.isFinite(box.min.y)) {
      meshGroup.position.y = 4 - box.min.y;
      meshGroup.updateMatrixWorld(true);
    }

    const viewKey = `${data.mode}:${this.activePlateIndex}:${this.printTarget}`;
    if (resetCam || this.printThree.lastKey !== viewKey) {
      this.printThree.lastKey = viewKey;
      const b2 = new THREE.Box3().setFromObject(meshGroup);
      const size = b2.getSize(new THREE.Vector3());
      const center = b2.getCenter(new THREE.Vector3());
      const dist = Math.max(55, Math.max(size.x, size.y, size.z) * 1.45);
      sceneKit.camera.position.set(center.x + dist * 0.72, center.y + dist * 0.65, center.z + dist * 0.85);
      controls.target.copy(center);
      controls.update();
    }
  }

  refreshPrint() {
    const scopeSel = this.root.querySelector('[data-bs-print-scope]');
    const prevScope = this.printTarget;
    scopeSel.innerHTML = [
      `<option value="all">All Pieces (${this.project.bricks.length})</option>`,
      ...this.bagPlan.bags.map(
        (b) => `<option value="bag:${b.bagNumber}">Bag ${b.bagNumber}: ${b.title} (${b.pieceCount})</option>`
      ),
    ].join('');
    if ([...scopeSel.options].some((o) => o.value === prevScope)) {
      scopeSel.value = prevScope;
    } else {
      this.printTarget = 'all';
      scopeSel.value = 'all';
    }

    const opts = {
      printerKey: this.printerKey,
      clearance: this.printClearance,
      scale: this.printScale,
      underside: this.printUnderside,
    };
    const printer = PRINT_PRINTERS[this.printerKey] || DEFAULT_PRINTER;
    const bricks = this.getScopedBricks();

    this.activePrintData = { mode: this.printTemplate, opts, printer, plates: [] };
    const plateTabs = this.root.querySelector('[data-bs-plate-tabs]');
    const diagBox = this.root.querySelector('[data-bs-mesh-diag]');
    const noteBox = this.root.querySelector('[data-bs-print-note]');

    if (this.printTemplate === 'calibration') {
      const calib = buildCalibrationTemplate(opts);
      const diag = inspectMeshDiagnostics(calib.soup, printer);
      this.activePrintData.calib = calib;
      this.activePrintData.diag = diag;
      plateTabs.innerHTML = `<span class="bs-plate-pill is-active">${calib.label}</span>`;
      diagBox.innerHTML = this.formatDiagPills(diag);
      noteBox.textContent = 'Print this 4-piece strip first to find the snap clearance your classroom printer and PLA hold best.';
    } else if (!bricks.length) {
      plateTabs.innerHTML = '<span class="bs-plate-pill">No bricks in scope</span>';
      diagBox.innerHTML = '';
      noteBox.textContent = 'Add bricks in Build 3D to generate printable plates and sprue sheets.';
    } else if (this.printTemplate === 'assembled') {
      const bodies = buildAssembledModelBodies(bricks, opts);
      const soup = mergeSoups(bodies);
      const diag = inspectMeshDiagnostics(soup, printer);
      this.activePrintData.bodies = bodies;
      this.activePrintData.soup = soup;
      this.activePrintData.diag = diag;
      plateTabs.innerHTML = `<span class="bs-plate-pill is-active">Assembled Display (${bricks.length} bricks)</span>`;
      diagBox.innerHTML = this.formatDiagPills(diag);
      noteBox.textContent = 'Assembled .3MF/.GLB fuses the model as one decorative trophy print—use Build Plates or Sprue Sheet for snapping bricks.';
    } else {
      const packed = packPrintPlates(bricks, opts);
      this.activePrintData.plates = packed.plates;
      this.activePlateIndex = Math.max(0, Math.min(packed.plates.length - 1, this.activePlateIndex));
      const plate = packed.plates[this.activePlateIndex];

      plateTabs.innerHTML = packed.plates
        .map(
          (pl, idx) =>
            `<button type="button" class="bs-plate-pill${idx === this.activePlateIndex ? ' is-active' : ''}" data-bs-plate-idx="${idx}">
              Plate ${pl.index} (${pl.placements.length} pcs · ~${pl.estMinutes}m)
            </button>`
        )
        .join('');
      plateTabs.querySelectorAll('[data-bs-plate-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activePlateIndex = Number(btn.dataset.bsPlateIdx);
          this.refreshPrint();
        });
      });

      if (this.printTemplate === 'sprue') {
        const sprue = buildSprueKit(plate, opts);
        const diag = inspectMeshDiagnostics(sprue.soup, printer);
        this.activePrintData.sprue = sprue;
        this.activePrintData.bodies = sprue.bodies;
        this.activePrintData.soup = sprue.soup;
        this.activePrintData.diag = diag;
        diagBox.innerHTML = this.formatDiagPills(diag, `${sprue.gateCount} snap gates · ${plate.bedUtilizationPct}% bed`);
        noteBox.textContent = 'Break-away 1.6 mm gates hold every part in a flat model-kit runner frame so tiny 1×1 bricks never detach mid-print.';
      } else {
        const bodies = buildPlateBodies(plate, opts);
        const soup = mergeSoups(bodies);
        const diag = inspectMeshDiagnostics(soup, printer);
        this.activePrintData.bodies = bodies;
        this.activePrintData.soup = soup;
        this.activePrintData.diag = diag;
        diagBox.innerHTML = this.formatDiagPills(diag, `~${plate.estMassG} g (${plate.estFilamentM} m PLA) · ${plate.bedUtilizationPct}% bed`);
        noteBox.textContent = 'Auto-packed onto the printer bed with 4 mm part spacing. Export .3MF to preserve separate colored bodies in your slicer.';
      }
    }

    if (this.printViewMode === '3d') {
      this.syncPrintThreeScene();
    } else {
      this.drawPrintBedCanvas();
    }
  }

  formatDiagPills(diag, extra = '') {
    return `
      <span class="bs-pill ${diag.watertight ? 'is-good' : 'is-warn'}">${diag.watertight ? 'Watertight ✓' : 'Open edges!'}</span>
      <span class="bs-pill ${diag.fits ? 'is-good' : 'is-warn'}">${diag.fits ? 'Fits bed ✓' : 'Exceeds bed'}</span>
      <span class="bs-pill">${diag.sizeMm.join('×')} mm</span>
      <span class="bs-pill">${diag.triangles.toLocaleString()} tris</span>
      ${extra ? `<span class="bs-pill">${extra}</span>` : ''}
    `;
  }

  drawPrintBedCanvas() {
    const canvas = this.root.querySelector('[data-bs-bed-canvas]');
    if (!canvas || !this.activePrintData) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.printCanvasRects = [];
    const w = rect.width;
    const h = rect.height;
    ctx.fillStyle = '#0f141c';
    ctx.fillRect(0, 0, w, h);

    const printer = this.activePrintData.printer || DEFAULT_PRINTER;
    const bedW = printer.build.x;
    const bedH = printer.build.y;
    const pad = 28;
    const scale = Math.min((w - pad * 2) / bedW, (h - pad * 2) / bedH);
    const drawW = bedW * scale;
    const drawH = bedH * scale;
    const ox = (w - drawW) / 2;
    const oy = (h - drawH) / 2;

    const toPxX = (mmX) => ox + (mmX + bedW / 2) * scale;
    const toPxY = (mmY) => oy + (bedH / 2 - mmY) * scale;

    // Build plate grid & mm ticks
    ctx.fillStyle = '#182230';
    ctx.fillRect(ox, oy, drawW, drawH);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= bedW; x += 20) {
      const px = ox + x * scale;
      ctx.beginPath();
      ctx.moveTo(px, oy);
      ctx.lineTo(px, oy + drawH);
      ctx.stroke();
      if (x % 40 === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '500 9px system-ui, sans-serif';
        ctx.fillText(`${x}`, px + 2, oy + drawH + 11);
      }
    }
    for (let y = 0; y <= bedH; y += 20) {
      const py = oy + y * scale;
      ctx.beginPath();
      ctx.moveTo(ox, py);
      ctx.lineTo(ox + drawW, py);
      ctx.stroke();
    }
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox, oy, drawW, drawH);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${printer.name} · ${bedW} × ${bedH} mm`, ox, oy - 8);

    const data = this.activePrintData;
    if (data.mode === 'calibration' && data.calib) {
      this.drawPlacements2D(ctx, data.calib.placements, scale, toPxX, toPxY);
    } else if (data.mode === 'assembled' && data.diag) {
      const [sx, sy] = data.diag.sizeMm;
      const rx = toPxX(-sx / 2);
      const ry = toPxY(sy / 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.strokeStyle = '#38bdf8';
      ctx.fillRect(rx, ry, sx * scale, sy * scale);
      ctx.strokeRect(rx, ry, sx * scale, sy * scale);
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(`Assembled footprint ${sx} × ${sy} mm`, w / 2, h / 2);
      ctx.textAlign = 'left';
    } else if (data.plates.length) {
      const plate = data.plates[this.activePlateIndex];
      if (data.mode === 'sprue' && data.sprue) {
        ctx.fillStyle = '#94a3b8';
        for (const r of data.sprue.rails) {
          ctx.fillRect(toPxX(r.x0), toPxY(r.y1), (r.x1 - r.x0) * scale, (r.y1 - r.y0) * scale);
        }
        ctx.fillStyle = '#facc15';
        for (const g of data.sprue.gates) {
          ctx.fillRect(toPxX(g.x0), toPxY(g.y1), (g.x1 - g.x0) * scale, (g.y1 - g.y0) * scale);
        }
      }
      this.drawPlacements2D(ctx, plate.placements, scale, toPxX, toPxY);
    }
  }

  drawPlacements2D(ctx, placements, scale, toPxX, toPxY) {
    const pitch = SYSTEM_SPECS.studPitch * this.printScale;
    for (const p of placements) {
      const x = toPxX(p.cx - p.w / 2);
      const y = toPxY(p.cy + p.d / 2);
      const pw = p.w * scale;
      const pd = p.d * scale;
      this.printCanvasRects.push({ x, y, pw, pd, p });

      ctx.fillStyle = p.colorHex || '#a0a5a9';
      ctx.fillRect(x, y, pw, pd);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, pw, pd);

      const part = PART_MAP[p.partId];
      const darkText = p.colorId ? COLOR_MAP[p.colorId]?.darkText !== false : true;
      if (part?.hasStuds && pw >= 12 && pd >= 12) {
        ctx.strokeStyle = darkText ? 'rgba(15,23,42,0.32)' : 'rgba(248,250,252,0.45)';
        ctx.lineWidth = 1;
        const cols = part.studsX;
        const rows = part.shape === 'slope' ? 1 : part.studsZ;
        const r = Math.max(1.5, Math.min(4, pitch * scale * 0.24));
        for (let ix = 0; ix < cols; ix++) {
          for (let iz = 0; iz < rows; iz++) {
            const sx = x + ((ix + 0.5) / cols) * pw;
            const sy = y + ((iz + 0.5) / part.studsZ) * pd;
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      if (pw >= 22 && pd >= 14) {
        ctx.fillStyle = darkText ? '#0f172a' : '#f8fafc';
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.note || p.name.replace(/Brick |Plate /g, ''), x + pw / 2, y + pd / 2, pw - 4);
      }
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  downloadPrintArtifact(kind) {
    const slug = slugify(this.project.name);
    const data = this.activePrintData;
    if (!data) return;

    if (kind === 'zip') {
      if (!this.project.bricks.length) {
        this.setStatus('Place at least one brick before exporting a full kit bundle.');
        return;
      }
      const fullBom = buildPartsList(this.project.bricks, { bagMap: this.bagPlan.bagByBrickId });
      const { bytes, fileList } = buildCompleteKitZip(this.project, fullBom, this.bagPlan, data.opts);
      downloadBlob(new Blob([bytes], { type: 'application/zip' }), `${slug}-brick-kit.zip`);
      this.setStatus(`Exported complete kit ZIP (${fileList.length} files).`);
      return;
    }

    const bodies = data.mode === 'calibration' ? data.calib?.bodies : data.bodies;
    const soup = data.mode === 'calibration' ? data.calib?.soup : data.soup;
    if (!bodies || !bodies.length || !soup?.length) {
      this.setStatus('Nothing to export for this scope.');
      return;
    }
    const tag = data.mode === 'calibration' ? 'calibration' : `${data.mode}-p${this.activePlateIndex + 1}`;
    if (kind === 'stl') {
      downloadBlob(new Blob([writeBinaryStl(soup, `${this.project.name} ${tag}`)], { type: 'model/stl' }), `${slug}-${tag}.stl`);
    } else if (kind === '3mf') {
      downloadBlob(new Blob([write3mf(bodies, { title: `${this.project.name} ${tag}` })], { type: 'model/3mf' }), `${slug}-${tag}.3mf`);
    } else if (kind === 'glb') {
      downloadBlob(new Blob([writeGlb(bodies)], { type: 'model/gltf-binary' }), `${slug}-${tag}.glb`);
    }
  }
}

document.querySelectorAll('[data-brick-studio]').forEach((el) => {
  new BrickSystemStudio(el);
});
