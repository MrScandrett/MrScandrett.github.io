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
  bagPlanToMarkdown,
  buildPartsList,
  canPlace,
  createProject,
  findLandingY,
  getPartFootprint,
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
  } else if (part.shape === 'round') {
    shapes += `<circle cx="${ox + cell / 2}" cy="${oy + cell / 2}" r="${cell * 0.45}" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>`;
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

/* Build reusable Three.js BufferGeometry parts anchored at local origin [0..spanX, 0..height, 0..spanZ] for rot=0. */
function createThreePartGeometry(part) {
  const W = part.studsX - WALL_GAP * 2;
  const D = part.studsZ - WALL_GAP * 2;
  const H = part.plates * PLATE_U;
  const group = new THREE.Group();

  let bodyGeo;
  if (part.shape === 'round') {
    bodyGeo = new THREE.CylinderGeometry(W / 2, W / 2, H, 20);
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
  } else if (part.shape === 'slope') {
    const s = new THREE.Shape();
    const zBack = WALL_GAP;
    const zFront = part.studsZ - WALL_GAP;
    const zRidge = zBack + (1 - WALL_GAP * 2);
    const lip = 0.225;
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

  const studGeo = part.hasStuds ? new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 16) : null;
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
    this.selectedPartId = 'brick-2x4';
    this.selectedColorId = 'red';
    this.rotation = 0;
    this.layerSlice = 0; // 0 = show all
    this.cursor = { x: 7, z: 7 };
    this.hoverCell = null;
    this.highlightFloating = false;

    this.bomSort = 'category';
    this.bomFilterCat = 'all';
    this.bomFilterCol = 'all';

    this.bagStrategy = 'phase';
    this.bagTargetSize = 12;
    this.activeStepIndex = 0;
    this.isPlayingSteps = false;
    this.playTimer = null;

    this.printTemplate = 'plates'; // 'calibration' | 'plates' | 'sprue' | 'assembled'
    this.printerKey = 'makerbot-sketch-large';
    this.printTarget = 'all'; // 'all' | 'bag:N'
    this.printClearance = 0.15;
    this.printScale = 1;
    this.printUnderside = 'hollow';
    this.activePlateIndex = 0;

    this.partGeometries = new Map();
    this.materials = new Map();
    this.edgeMaterial = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.25 });
    this.stepEdgeMaterial = new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 });
    this.floatEdgeMaterial = new THREE.LineBasicMaterial({ color: 0xf87171, linewidth: 2 });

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

  pushUndoSnapshot() {
    this.history.push(JSON.stringify(this.project.bricks));
    if (this.history.length > 50) this.history.shift();
    this.redoStack.length = 0;
  }

  undo() {
    if (!this.history.length) return;
    this.redoStack.push(JSON.stringify(this.project.bricks));
    this.project.bricks = JSON.parse(this.history.pop());
    this.persistProject();
    this.refreshAll();
    this.setStatus('Undid last edit.');
  }

  redo() {
    if (!this.redoStack.length) return;
    this.history.push(JSON.stringify(this.project.bricks));
    this.project.bricks = JSON.parse(this.redoStack.pop());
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
            <div class="bs-part-list" role="listbox" aria-label="Brick shapes" data-bs-parts></div>
            <div class="bs-color-block">
              <div class="bs-color-head"><span>Color</span><strong data-bs-color-name>Bright Red</strong></div>
              <div class="bs-swatches" role="group" aria-label="Brick colors" data-bs-colors></div>
            </div>
          </aside>

          <div class="bs-viewport-slot" data-bs-build-slot>
            <div class="bs-canvas-wrap" data-bs-canvas-wrap>
              <canvas class="bs-canvas" data-bs-canvas tabindex="0" aria-label="3D Brick System builder. Drag to orbit, right-drag to pan, scroll to zoom. Click baseplate or bricks to place, R to rotate, arrow keys to move cursor, Enter to place."></canvas>
              <div class="bs-cam-bar" role="group" aria-label="Camera views">
                <button type="button" data-bs-cam="iso">Iso</button>
                <button type="button" data-bs-cam="top">Top</button>
                <button type="button" data-bs-cam="front">Front</button>
                <button type="button" data-bs-cam="side">Side</button>
              </div>
              <div class="bs-step-banner" data-bs-step-banner hidden></div>
              <p class="bs-status" role="status" data-bs-status>Click baseplate to place · Right-drag or two-finger to orbit/pan · R rotates</p>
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
                <button type="button" class="bs-btn bs-wide" data-bs-rotate>Rotate 90° (<span data-bs-rot-val>0°</span>)</button>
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
              <button type="button" class="bs-btn bs-wide" data-bs-export-guide>Download Packing &amp; Build Guide (.md)</button>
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
              <div class="bs-mesh-diag" data-bs-mesh-diag></div>
            </div>
            <div class="bs-bed-wrap">
              <canvas class="bs-bed-canvas" data-bs-bed-canvas aria-label="2D printer bed layout preview"></canvas>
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

    // Keyboard grid cursor
    this.cursorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.cursorRing.rotation.x = -Math.PI / 2;
    this.cursorRing.position.set(this.cursor.x + 0.5, 0.04, this.cursor.z + 0.5);
    scene.add(this.cursorRing);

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
      return new THREE.MeshStandardMaterial({
        color: ghostOk ? 0x22c55e : 0xef4444,
        transparent: true,
        opacity: 0.55,
        roughness: 0.4,
      });
    }
    const key = `${colorId}:${dimmed ? 'dim' : 'full'}`;
    if (!this.materials.has(key)) {
      const col = COLOR_MAP[colorId] || COLORS[0];
      this.materials.set(
        key,
        new THREE.MeshStandardMaterial({
          color: col.hex,
          roughness: col.transparent ? 0.18 : 0.36,
          metalness: 0.04,
          transparent: Boolean(col.transparent || dimmed),
          opacity: dimmed ? 0.25 : col.opacity ?? 1,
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

    const edgeMat = opts.isStepCurrent
      ? this.stepEdgeMaterial
      : opts.isFloating
      ? this.floatEdgeMaterial
      : this.edgeMaterial;
    if (!opts.ghost) {
      inner.add(new THREE.LineSegments(geo.edgesGeo, edgeMat));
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
    root.position.set(brick.x, brick.y * PLATE_U, brick.z);
    root.userData.brickId = brick.id;
    root.userData.spanX = spanX;
    root.userData.spanZ = spanZ;
    return root;
  }

  rebuildSceneBricks() {
    while (this.bricksGroup.children.length) {
      this.bricksGroup.remove(this.bricksGroup.children[0]);
    }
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
        this.bricksGroup.add(
          this.buildBrickMesh(brick, { isStepCurrent: currentIds.has(brick.id) })
        );
      }
    } else {
      for (const brick of this.project.bricks) {
        if (this.layerSlice > 0 && brick.y >= this.layerSlice) continue;
        this.bricksGroup.add(
          this.buildBrickMesh(brick, { isFloating: floatingSet.has(brick.id) })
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

    // Tools & camera
    this.root.querySelectorAll('[data-bs-tool]').forEach((btn) => {
      btn.addEventListener('click', () => this.setTool(btn.dataset.bsTool));
    });
    this.root.querySelector('[data-bs-rotate]').addEventListener('click', () => this.rotatePart());
    this.root.querySelector('[data-bs-clear]').addEventListener('click', () => {
      if (!this.project.bricks.length) return;
      this.pushUndoSnapshot();
      this.project.bricks = [];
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

    // Keyboard shortcuts inside 3D canvas
    this.canvas.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        this.undo();
        return;
      }
      if (this.mode !== 'build') return;
      const k = e.key;
      if (k.toLowerCase() === 'r') {
        e.preventDefault();
        this.rotatePart();
      } else if (k === 'ArrowLeft') {
        e.preventDefault();
        this.moveCursor(-1, 0);
      } else if (k === 'ArrowRight') {
        e.preventDefault();
        this.moveCursor(1, 0);
      } else if (k === 'ArrowUp') {
        e.preventDefault();
        this.moveCursor(0, -1);
      } else if (k === 'ArrowDown') {
        e.preventDefault();
        this.moveCursor(0, 1);
      } else if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        this.placeAtCursor();
      } else if (k === 'Backspace' || k === 'Delete') {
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
    this.root.querySelector('[data-bs-step-play]').addEventListener('click', () => this.togglePlayback());
    this.root.querySelector('[data-bs-step-range]').addEventListener('input', (e) => {
      this.stopPlayback();
      this.activeStepIndex = Number(e.target.value);
      this.updateBagStepUI();
    });
    this.root.querySelector('[data-bs-export-guide]').addEventListener('click', () => {
      const md = bagPlanToMarkdown(this.project, this.bom, this.bagPlan);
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
    this.root.querySelectorAll('[data-bs-dl]').forEach((btn) => {
      btn.addEventListener('click', () => this.downloadPrintArtifact(btn.dataset.bsDl));
    });

    document.addEventListener('creation-app-resize', () => this.resizeCanvases());
    window.addEventListener('resize', () => this.resizeCanvases());
  }

  switchMode(nextMode) {
    this.mode = nextMode;
    this.stopPlayback();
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
    } else if (nextMode === 'bagging') {
      bagSlot.appendChild(this.canvasWrap);
      stepBanner.hidden = false;
      this.cursorRing.visible = false;
    }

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
      this.drawPrintBedCanvas();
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
      this.updateGhost();
      return;
    }
    const hit = hits[0];
    const p = hit.point;
    const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);

    let gx = Math.floor(p.x + n.x * 0.08);
    let gz = Math.floor(p.z + n.z * 0.08);
    gx = Math.max(0, Math.min(15, gx));
    gz = Math.max(0, Math.min(15, gz));

    const part = PART_MAP[this.selectedPartId];
    const { spanX, spanZ } = getPartFootprint(this.selectedPartId, this.rotation);
    gx = Math.max(0, Math.min(16 - spanX, gx));
    gz = Math.max(0, Math.min(16 - spanZ, gz));

    let gy = Math.max(0, Math.round((p.y + n.y * 0.08) / PLATE_U));
    if (hit.object === this.floorCollider || Math.abs(n.y) > 0.5) {
      const landed = findLandingY(this.project.bricks, this.selectedPartId, gx, gz, this.rotation, 0);
      if (landed !== null) gy = landed;
    } else if (n.y < -0.5) {
      gy = Math.max(0, gy - part.plates);
    }

    this.hoverCell = { x: gx, y: gy, z: gz };
    this.cursor = { x: gx, z: gz };
    this.cursorRing.position.set(gx + 0.5, 0.04, gz + 0.5);
    this.updateGhost();
  }

  handleCanvasClick(e) {
    const hits = this.raycastFromEvent(e);
    if (!hits.length) return;
    const hit = hits[0];
    const brickId = hit.object.userData?.brickId;

    if (this.tool === 'erase') {
      if (brickId !== undefined) {
        this.pushUndoSnapshot();
        this.project.bricks = this.project.bricks.filter((b) => b.id !== brickId);
        this.persistProject();
        this.refreshAll();
        this.setStatus('Removed brick.');
      }
      return;
    }

    if (this.tool === 'paint') {
      if (brickId !== undefined) {
        const target = this.project.bricks.find((b) => b.id === brickId);
        if (target && target.colorId !== this.selectedColorId) {
          this.pushUndoSnapshot();
          target.colorId = this.selectedColorId;
          this.persistProject();
          this.refreshAll();
          this.setStatus(`Painted ${PART_MAP[target.partId].name} ${COLOR_MAP[this.selectedColorId].name}.`);
        }
      }
      return;
    }

    if (this.tool === 'pick') {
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
    this.persistProject();
    this.refreshAll();
    this.setStatus(`Placed ${COLOR_MAP[this.selectedColorId].name} ${PART_MAP[this.selectedPartId].name} at (${x}, ${z}, L${y + 1}).`);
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
    const filtered = PARTS.filter(
      (p) => this.selectedCategory === 'all' || p.category === this.selectedCategory
    );
    partsBox.innerHTML = filtered
      .map(
        (p) => `
      <button type="button" class="bs-part-item" role="option" aria-selected="${p.id === this.selectedPartId}" data-bs-part="${p.id}">
        <span class="bs-part-svg">${svgIconForPart(p)}</span>
        <span class="bs-part-meta"><strong>${p.name}</strong><small>#${p.code} · ${p.plates}p</small></span>
      </button>`
      )
      .join('');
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

    const tbody = this.root.querySelector('[data-bs-bom-body]');
    if (!this.bom.items.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="bs-empty-cell">No parts match the current filter.</td></tr>`;
      return;
    }
    tbody.innerHTML = this.bom.items
      .map((item) => {
        const part = PART_MAP[item.partId];
        const bagsHtml = item.bags.length
          ? item.bags.map((n) => `<span class="bs-bag-chip">Bag ${n}</span>`).join(' ')
          : '<span class="bs-muted">—</span>';
        return `
        <tr>
          <td><div class="bs-bom-part">${svgIconForPart(part)}<span>${item.name}</span></div></td>
          <td>#${item.code}</td>
          <td><span class="bs-dot" style="background:${item.colorHex};"></span>${item.colorName}</td>
          <td>${item.studsX}×${item.studsZ} (${item.plates}p)</td>
          <td><strong>${item.count}</strong></td>
          <td>${bagsHtml}</td>
          <td>${item.totalMassG.toFixed(1)} g</td>
        </tr>`;
      })
      .join('');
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
            <article class="bs-bag-card">
              <header>
                <h3>Bag ${bag.bagNumber} · ${bag.title}</h3>
                <span>${bag.pieceCount} pcs · ${bag.uniqueLots} lots · ${bag.massG} g</span>
              </header>
              <div class="bs-bag-colors">${dots}</div>
              <ul>${list}</ul>
            </article>`;
        })
        .join('');
      jumpBox.innerHTML = jumpHtml.join('');
      jumpBox.querySelectorAll('[data-bs-jump-step]').forEach((btn) => {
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
    this.playTimer = setInterval(() => {
      if (this.activeStepIndex >= total - 1) {
        this.stopPlayback();
        return;
      }
      this.activeStepIndex += 1;
      this.updateBagStepUI();
    }, 1100);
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
        diagBox.innerHTML = this.formatDiagPills(diag, `${sprue.gateCount} snap gates`);
        noteBox.textContent = 'Break-away 1.6 mm gates hold every part in a flat model-kit runner frame so tiny 1×1 bricks never detach mid-print.';
      } else {
        const bodies = buildPlateBodies(plate, opts);
        const soup = mergeSoups(bodies);
        const diag = inspectMeshDiagnostics(soup, printer);
        this.activePrintData.bodies = bodies;
        this.activePrintData.soup = soup;
        this.activePrintData.diag = diag;
        diagBox.innerHTML = this.formatDiagPills(diag, `~${plate.estMassG} g · ~${plate.estMinutes} min`);
        noteBox.textContent = 'Auto-packed onto the printer bed with 4 mm part spacing. Export .3MF to preserve separate colored bodies in your slicer.';
      }
    }

    this.drawPrintBedCanvas();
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

    // Build plate grid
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
    for (const p of placements) {
      const x = toPxX(p.cx - p.w / 2);
      const y = toPxY(p.cy + p.d / 2);
      const pw = p.w * scale;
      const pd = p.d * scale;
      ctx.fillStyle = p.colorHex || '#a0a5a9';
      ctx.fillRect(x, y, pw, pd);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, pw, pd);
      if (pw >= 22 && pd >= 14) {
        ctx.fillStyle = '#0f172a';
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
      const { bytes, fileList } = buildCompleteKitZip(this.project, this.bom, this.bagPlan, data.opts);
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
