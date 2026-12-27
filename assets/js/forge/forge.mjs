/* forge.mjs — the Forge page (forge.html): part picker, parameter controls,
 * live 3D preview on the MakerBot bed, print checks, and downloads.
 *
 * Geometry and checks live in engine.mjs / parts.mjs (tested under node);
 * this file only wires them to the page. Work is saved in this browser under
 * one localStorage key, and as a .forge.json project file students can keep.
 */

import ManifoldModule from '../../vendor/manifold/manifold.js';
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { DEFAULT_PRINTER, bounds, placeOnBed, prepareForPrint, write3mf, writeBinaryStl, writeGlb, writeObj } from '../fab-io.mjs';
import { arrivedByHandoff, sendAndOpen, takeFile } from '../handoff.mjs';
import { ACCEPT, readMesh, toMillimetres } from '../mesh-import.mjs';
import { decodeAssets, encodeAssets, makeAsset } from '../workbench/assets.mjs';
import { openAssetStore } from '../workbench/asset-store.mjs';
import { DEFAULT_SETTINGS, concat, createEngine, resolveParams } from './engine.mjs';
import { PARTS, PART_GROUPS, partById } from './parts.mjs';
import { createDemoPlayer } from './demo-player.mjs';
import { CURA_TARGETS, writeCuraProfile } from './cura-profile.mjs';

const STORE_KEY = 'classroomos:forge:v1';
const FORMAT = 'classroomos-forge';
const COLORS = [
  { value: '#e8792a', label: 'Orange' }, { value: '#2f6fd6', label: 'Blue' }, { value: '#2f9e5a', label: 'Green' },
  { value: '#d6403a', label: 'Red' }, { value: '#f2f0ea', label: 'White' }, { value: '#2b2b2e', label: 'Black' },
  { value: '#8a5cd0', label: 'Purple' }, { value: '#f2c230', label: 'Yellow' },
];
const BRIDGE = new THREE.Color('#f0a530');
const OVERHANG = new THREE.Color('#e0362c');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (id) => document.getElementById(id);
const el = {
  parts: $('forge-parts'), title: $('forge-part-title'), blurb: $('forge-blurb'), params: $('forge-params'),
  stats: $('forge-stats'), verdicts: $('forge-verdicts'), status: $('forge-status'), canvas: $('forge-canvas'),
  nogl: $('forge-nogl'), name: $('forge-project-name'), clearance: $('forge-clearance'), clearanceOut: $('forge-clearance-out'),
  layer: $('forge-layer'), colors: $('forge-colors'), showOverhangs: $('forge-show-overhangs'), resetView: $('forge-reset-view'),
  stl: $('forge-dl-stl'), partStls: $('forge-dl-parts'), sendPrint: $('forge-send-print'), glb: $('forge-dl-glb'), obj: $('forge-dl-obj'), save: $('forge-save'), open: $('forge-open'),
  openFile: $('forge-open-file'), note: $('forge-export-note'),
  search: $('forge-search'), undo: $('forge-undo'), redo: $('forge-redo'), saved: $('forge-save-status'),
  summary: $('forge-check-summary'), checkLabel: $('forge-check-label'), checkCount: $('forge-check-count'),
  readiness: $('forge-export-readiness'), quickStats: $('forge-quick-stats'),
  demo: $('forge-demo'), demoReport: $('forge-demo-report'),
  showSize: $('forge-show-size'), dims: $('forge-dims'), png: $('forge-dl-png'), share: $('forge-share'),
  cura: $('forge-dl-cura'), curaPrinter: $('forge-cura-printer'),
};
const EXPORTS = () => [el.stl, el.glb, el.obj, el.partStls, el.sendPrint, $('forge-send-workbench'), el.png, el.cura];

/* ── state ────────────────────────────────────────────────────────────── */

let linkedFromLesson = false;
const state = loadState();
let result = null;
let engine = null;

/* Imported models ('model' params, e.g. the bobble head's sculpted head) live here by asset id, and in
   IndexedDB, so the localStorage autosave only holds the id. A saved .forge.json carries copies. */
const assets = new Map();
const assetStore = openAssetStore('classroomos-forge');
function modelIds(onlyCurrent = false) {
  const ids = new Set();
  for (const part of onlyCurrent ? [currentPart()] : PARTS) {
    const given = state.params[part.id] || {};
    for (const spec of part.params) if (spec.type === 'model' && typeof given[spec.id] === 'string' && given[spec.id]) ids.add(given[spec.id]);
  }
  return ids;
}
async function importModel(specId, bytes, filename, from = '') {
  const mesh = await readMesh(bytes, filename);
  const asset = makeAsset(toMillimetres(mesh.positions, mesh.units.unit), { name: filename.replace(/\.(stl|obj|3mf)$/i, ''), source: from });
  assets.set(asset.id, asset);
  assetStore.putAsset(asset).catch(() => notify('This browser could not store the model. Save a copy of the project so you keep it.'));
  return asset;
}

function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch { saved = {}; }
  const query = new URLSearchParams(location.search);
  const fromUrl = query.get('part');
  const params = typeof saved.params === 'object' && saved.params ? saved.params : {};
  // A lesson can link straight to its example: forge.html?part=gears&teethA=12&teethB=28.
  // Those settings are applied once and dropped from the address, so a reload keeps the student's edits.
  const linked = partById(fromUrl);
  if (linked) {
    const given = {};
    for (const spec of linked.params) {
      if (!query.has(spec.id)) continue;
      const raw = query.get(spec.id);
      given[spec.id] = spec.type === 'toggle' ? !['0', 'false', 'off', ''].includes(raw) : spec.type === 'range' ? Number(raw) : raw;
      query.delete(spec.id);
    }
    if (Object.keys(given).length) {
      params[fromUrl] = { ...resolveParams(linked, params[fromUrl] || {}), ...given };
      linkedFromLesson = true;
      const url = new URL(location.href);
      url.search = query.toString();
      history.replaceState(null, '', url);
    }
  }
  return {
    part: linked ? fromUrl : (partById(saved.part) ? saved.part : PARTS[0].id),
    params,
    settings: { ...DEFAULT_SETTINGS, ...pickSettings(saved.settings || {}) },
    color: COLORS.some((c) => c.value === saved.color) ? saved.color : COLORS[0].value,
    name: typeof saved.name === 'string' ? saved.name : '',
  };
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    el.saved.textContent = 'Saved in this browser';
  } catch {
    el.saved.textContent = 'Browser save unavailable — save a copy';
  }
}

const past = [], future = [];
let historyKey = '', historyTime = 0;
function checkpoint(key = '') {
  const now = performance.now();
  if (!key || key !== historyKey || now - historyTime > 700) {
    past.push(JSON.stringify(state));
    if (past.length > 60) past.shift();
  }
  historyKey = key;
  historyTime = now;
  future.length = 0;
  syncHistory();
}
function syncHistory() { el.undo.disabled = !past.length; el.redo.disabled = !future.length; }
function syncSettings() {
  el.name.value = state.name;
  el.clearance.value = state.settings.clearance;
  el.clearanceOut.textContent = `${Number(state.settings.clearance).toFixed(2)} mm`;
  el.layer.value = String(state.settings.layer);
  el.colors.querySelectorAll('input').forEach((i) => { i.checked = i.value === state.color; });
}
function navigatePart() {
  const url = new URL(location.href);
  url.searchParams.set('part', state.part);
  history.replaceState(null, '', url);
  el.parts.querySelectorAll('[data-part]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === state.part)));
}
function travelHistory(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(state));
  Object.assign(state, JSON.parse(from.pop()));
  historyKey = '';
  persist(); syncHistory(); syncSettings(); navigatePart(); renderControls();
  framed = false;
  schedule();
}

let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  el.note.textContent = message;
  el.note.hidden = false;
  toastTimer = setTimeout(() => { el.note.hidden = true; }, 10000);
}
function activateTab(name, focus = false) {
  for (const tab of document.querySelectorAll('.forge-tabs [role="tab"]')) {
    const selected = tab.id === `forge-tab-${name}`;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !selected;
    if (selected && focus) tab.focus();
  }
}


const currentPart = () => partById(state.part);
const currentParams = () => resolveParams(currentPart(), state.params[state.part] || {});

/* ── part library ─────────────────────────────────────────────────────── */

// Small line drawings make templates recognizable without loading 14 previews.
const PART_ICONS = {
  'technic-beam': '<rect x="3" y="12" width="28" height="9" rx="4.5"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="13.5" cy="16.5" r="2"/><circle cx="19.5" cy="16.5" r="2"/><circle cx="25.5" cy="16.5" r="2"/>',
  'rolling-tool': '<path d="M5 20V12Q16 2 27 12V20Z"/><circle cx="10" cy="23" r="4"/><circle cx="23" cy="23" r="4"/>',
  'wheel-axle': '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="4"/><path d="M16 5V12M16 20V27M5 16H12M20 16H27"/>',
  case: '<rect x="4" y="10" width="24" height="17" rx="3"/><path d="M8 6H24M10 14V18M16 14V18M22 14V18M9 23H23"/>',
  captured: '<ellipse cx="16" cy="18" rx="12" ry="9"/><ellipse cx="16" cy="16" rx="8" ry="5"/><circle cx="16" cy="16" r="2"/>',
  spinner: '<path d="M12 13L9 6Q16 0 20 7L19 12L26 14Q30 22 22 25L17 21L11 26Q2 25 5 17Z"/><circle cx="16" cy="16" r="3"/>',
  hinge: '<path d="M4 7H14V26H4ZM18 7H28V26H18ZM14 9H18M14 15H18M14 22H18"/>',
  rings: '<path d="M16 3L20 11L29 12L23 19L24 28L16 24L8 28L9 19L3 12L12 11ZM16 10L18 15L23 16L19 20L16 18L12 20L13 16L9 15L14 14Z"/>',
  'gear-train': '<circle cx="7" cy="17" r="5"/><circle cx="17" cy="17" r="5"/><circle cx="27" cy="17" r="5"/><circle cx="7" cy="17" r="1.5"/><circle cx="17" cy="17" r="1.5"/><circle cx="27" cy="17" r="1.5"/>',
  gears: '<circle cx="11" cy="12" r="7"/><circle cx="23" cy="23" r="6"/><circle cx="11" cy="12" r="2"/><circle cx="23" cy="23" r="2"/><path d="M11 2V5M1 12H4M11 19V22M18 12H21M23 14V17M29 23H32"/>',
  tag: '<path d="M3 12L11 5H28V26H11L3 19Z"/><circle cx="9" cy="16" r="2"/><path d="M15 12H24M15 16H22M15 20H24"/>',
  box: '<path d="M4 12L16 6L28 12V25L16 30L4 25ZM4 12L16 18L28 12M16 18V30M7 5L16 1L25 5"/>',
  stand: '<path d="M9 26L21 5L26 8L16 26H29V29H4V23H9Z"/>',
  clip: '<path d="M3 25H29M6 25V14Q6 4 14 6M18 6Q26 4 26 14V25M11 25V14Q11 11 14 11M18 11Q21 11 21 14V25"/>',
  comb: '<path d="M3 27V5H7V19H11V5H15V19H19V5H23V19H27V5H30V27Z"/>',
};
function renderLibrary() {
  el.parts.replaceChildren();
  for (const group of PART_GROUPS) {
    const parts = PARTS.filter((p) => p.group === group);
    if (!parts.length) continue;
    const h = document.createElement('h3');
    h.className = 'forge-group'; h.textContent = group;
    const list = document.createElement('ul');
    for (const part of parts) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'forge-part'; b.dataset.part = part.id;
      b.setAttribute('aria-pressed', String(part.id === state.part));
      b.title = part.blurb;
      b.innerHTML = `<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">${PART_ICONS[part.id] || '<path d="M7 26L16 4L27 26ZM5 21H29M9 15H24M12 9H21"/>'}</svg><strong></strong>`;
      b.querySelector('strong').textContent = part.name;
      b.addEventListener('click', () => selectPart(part.id));
      li.append(b); list.append(li);
    }
    const section = document.createElement('div');
    section.className = 'forge-group-wrap'; section.append(h, list); el.parts.append(section);
  }
  filterLibrary();
}
function filterLibrary() {
  const query = el.search.value.trim().toLowerCase();
  let count = 0;
  el.parts.querySelectorAll('.forge-group-wrap').forEach((group) => {
    let visible = 0;
    group.querySelectorAll('[data-part]').forEach((button) => {
      const part = partById(button.dataset.part);
      const match = `${part.name} ${part.blurb} ${part.group}`.toLowerCase().includes(query);
      button.parentElement.hidden = !match;
      if (match) visible++;
    });
    group.hidden = !visible; count += visible;
  });
  $('forge-part-count').textContent = `${count} part${count === 1 ? '' : 's'}`;
  $('forge-no-parts').hidden = count > 0;
  $('forge-search-clear').hidden = !query;
}
function selectPart(id) {
  if (!partById(id)) return;
  if (id !== state.part) { checkpoint(); state.part = id; persist(); if (demoState) stopDemo(); }
  navigatePart(); renderControls(); activateTab('design');
  if (window.matchMedia('(max-width: 900px)').matches) $('forge-library-disclosure').open = false;
  framed = false; schedule();
}

/* ── parameter controls ───────────────────────────────────────────────── */

const fmt = (v, spec) => `${spec.step < 1 ? Number(v).toFixed(String(spec.step).split('.')[1]?.length || 1) : v}${spec.unit ? (spec.unit.startsWith('%') || spec.unit === '°' ? '' : ' ') + spec.unit : ''}`;

function renderControls() {
  const part = currentPart();
  const params = currentParams();
  el.title.textContent = part.name;
  el.blurb.replaceChildren(document.createTextNode(part.blurb + ' '));
  if (part.lesson) {
    const a = document.createElement('a');
    a.href = part.lesson.href;
    a.textContent = `Lesson: ${part.lesson.label}`;
    el.blurb.append(a);
  }
  el.params.replaceChildren();
  for (const spec of part.params) {
    const field = document.createElement('div');
    field.className = 'forge-field';
    field.dataset.param = spec.id;
    const id = `fp-${part.id}-${spec.id}`;
    const top = document.createElement('div');
    top.className = 'forge-field-top';
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = spec.label;
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'forge-param-reset';
    reset.textContent = '↺';
    const start = spec.type === 'toggle' ? (spec.default ? 'on' : 'off') : spec.type === 'select' ? (spec.options.find((o) => o.value === spec.default)?.label ?? spec.default) : spec.type === 'text' ? `“${spec.default}”` : spec.type === 'model' ? 'no model' : fmt(spec.default, spec);
    reset.title = `Back to ${start}`;
    reset.setAttribute('aria-label', `Reset ${spec.label} to ${start}`);
    reset.addEventListener('click', () => resetParam(spec.id));
    top.append(label, reset);
    let input;
    let extra = [];
    if (spec.type === 'range') {
      const measure = document.createElement('span');
      measure.className = 'forge-measure';
      const exact = document.createElement('input');
      Object.assign(exact, { type: 'number', min: spec.min, max: spec.max, step: spec.step, value: params[spec.id] });
      exact.setAttribute('aria-label', `${spec.label}${spec.unit ? ` (${spec.unit})` : ''}, exact value`);
      if (spec.help) exact.setAttribute('aria-describedby', `${id}-help`);
      const unit = document.createElement('span'); unit.textContent = spec.unit || '';
      measure.append(exact, unit); top.append(measure);
      input = document.createElement('input');
      Object.assign(input, { type: 'range', min: spec.min, max: spec.max, step: spec.step, value: params[spec.id] });
      input.setAttribute('aria-valuetext', fmt(params[spec.id], spec));
      input.addEventListener('input', () => {
        exact.value = input.value;
        input.setAttribute('aria-valuetext', fmt(input.value, spec));
        update(spec.id, Number(input.value));
      });
      const commitExact = (normalize = true) => {
        if (!exact.value || !Number.isFinite(exact.valueAsNumber)) { exact.value = currentParams()[spec.id]; return; }
        const clamped = Math.min(spec.max, Math.max(spec.min, exact.valueAsNumber));
        const value = Number((spec.min + Math.round((clamped - spec.min) / spec.step) * spec.step).toFixed(6));
        if (normalize) exact.value = value;
        input.value = value;
        input.setAttribute('aria-valuetext', fmt(value, spec));
        update(spec.id, value);
      };
      exact.addEventListener('input', () => { if (exact.validity.valid && exact.value !== '') commitExact(false); });
      exact.addEventListener('change', () => commitExact());
      exact.addEventListener('keydown', (event) => { if (event.key === 'Enter') exact.blur(); });
      input.addEventListener('change', () => { historyKey = ''; });
    } else if (spec.type === 'select') {
      input = document.createElement('select');
      for (const o of spec.options) input.add(new Option(o.label, o.value, false, o.value === params[spec.id]));
      input.addEventListener('change', () => update(spec.id, input.value, true));
    } else if (spec.type === 'toggle') {
      field.classList.add('forge-field-toggle');
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = params[spec.id];
      input.addEventListener('change', () => update(spec.id, input.checked, true));
      top.prepend(input);
    } else if (spec.type === 'text') {
      input = document.createElement('input');
      Object.assign(input, { type: 'text', value: params[spec.id], maxLength: spec.maxLength || 24, spellcheck: false });
      input.addEventListener('input', () => update(spec.id, input.value));
    } else if (spec.type === 'model') {
      const file = document.createElement('input');
      Object.assign(file, { type: 'file', accept: ACCEPT, hidden: true });
      input = document.createElement('button');
      input.type = 'button';
      input.className = 'forge-model-pick';
      const asset = assets.get(params[spec.id]);
      input.textContent = asset ? 'Choose a different model…' : 'Choose a model file…';
      const shown = document.createElement('p');
      shown.className = 'forge-help forge-model-name';
      shown.textContent = asset ? `${asset.name} · ${(asset.triangles.length / 3).toLocaleString()} triangles` : params[spec.id] ? 'Not in this browser: choose the file again.' : 'No model yet (STL, OBJ or 3MF).';
      input.addEventListener('click', () => file.click());
      file.addEventListener('change', async () => {
        const [f] = file.files;
        file.value = '';
        if (!f) return;
        try {
          const a = await importModel(spec.id, new Uint8Array(await f.arrayBuffer()), f.name, 'file');
          historyKey = '';
          update(spec.id, a.id, true);
          renderControls();
          notify(`Loaded ${f.name}. Check the plate: it is scaled to the width you set.`);
        } catch (error) {
          notify(`${f.name} could not be used: ${error.message}`);
        }
      });
      extra = [file, shown];
    }
    input.id = id;
    field.append(top);
    if (spec.type !== 'toggle') field.append(input, ...extra);
    if (spec.help) {
      const help = document.createElement('p');
      help.className = 'forge-help';
      help.id = `${id}-help`;
      help.textContent = spec.help;
      input.setAttribute('aria-describedby', help.id);
      field.append(help);
    }
    el.params.append(field);
  }
  applyVisibility();
  syncModified();
}

/* A dot on every measurement that differs from the part's start, and a ↺ that puts just that one back. */
function syncModified() {
  const params = currentParams();
  for (const spec of currentPart().params) {
    const field = el.params.querySelector(`[data-param="${spec.id}"]`);
    if (!field) continue;
    const changed = params[spec.id] !== spec.default;
    field.toggleAttribute('data-modified', changed);
    field.querySelector('.forge-param-reset').hidden = !changed;
  }
}

function resetParam(id) {
  const spec = currentPart().params.find((s) => s.id === id);
  if (!spec) return;
  historyKey = '';
  update(id, spec.default, true);
  renderControls();
  const field = el.params.querySelector(`[data-param="${id}"]`);
  field?.querySelector('input:not([type="number"]), select')?.focus();
}

function applyVisibility() {
  const part = currentPart();
  const params = currentParams();
  for (const spec of part.params) {
    const field = el.params.querySelector(`[data-param="${spec.id}"]`);
    if (field) field.hidden = spec.showIf ? !spec.showIf(params) : false;
  }
}

function update(id, value, structural = false) {
  if (currentParams()[id] === value) return;
  checkpoint(`param:${state.part}:${id}`);
  state.params[state.part] = { ...currentParams(), [id]: value };
  persist();
  if (structural) applyVisibility();
  syncModified();
  schedule();
}

/* ── printer settings ─────────────────────────────────────────────────── */

function renderSettings() {
  el.clearance.value = state.settings.clearance;
  el.clearanceOut.textContent = `${Number(state.settings.clearance).toFixed(2)} mm`;
  el.layer.value = String(state.settings.layer);
  el.clearance.addEventListener('input', () => {
    checkpoint('clearance');
    state.settings.clearance = Number(el.clearance.value);
    el.clearanceOut.textContent = `${state.settings.clearance.toFixed(2)} mm`;
    persist();
    schedule();
  });
  el.layer.addEventListener('change', () => { checkpoint(); state.settings.layer = Number(el.layer.value); persist(); schedule(); });
  el.colors.replaceChildren();
  for (const c of COLORS) {
    const label = document.createElement('label');
    label.className = 'forge-swatch';
    label.title = c.label;
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'forge-color', value: c.value, checked: c.value === state.color });
    input.setAttribute('aria-label', c.label);
    input.addEventListener('change', () => { checkpoint(); state.color = c.value; persist(); paint(); });
    const dot = document.createElement('span');
    dot.style.background = c.value;
    label.append(input, dot);
    el.colors.append(label);
  }
  document.querySelectorAll('[data-goto-part]').forEach((b) => b.addEventListener('click', () => selectPart(b.dataset.gotoPart)));
}

/* ── 3D view ──────────────────────────────────────────────────────────── */

let view = null;
let framed = false;
let requestRender = () => {};

function setupView() {
  try {
    const { scene, camera, renderer, syncSize } = createScene(el.canvas, { THREE, fov: 35, near: 1, far: 5000, clearColor: 0x1d2228 });
    const controls = new OrbitControls(camera, el.canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    scene.add(new THREE.HemisphereLight(0xf4f1ea, 0x30363d, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(-120, 260, 180);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.6);
    fill.position.set(200, 80, -160);
    scene.add(fill);

    // The bed, in the printer's own Z-up millimetres; the root group turns Z-up into Three's Y-up.
    const root = new THREE.Group();
    root.rotation.x = -Math.PI / 2;
    scene.add(root);
    const { x: bx, y: by } = DEFAULT_PRINTER.build;
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(bx, by), new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.95 }));
    bed.position.z = -0.3;
    root.add(bed);
    const grid = new THREE.GridHelper(Math.max(bx, by), Math.max(bx, by) / 10, 0x58626e, 0x3a424c);
    grid.rotation.x = Math.PI / 2;
    grid.scale.set(bx / Math.max(bx, by), 1, by / Math.max(bx, by));
    grid.position.z = -0.25;
    root.add(grid);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(bx, by)), new THREE.LineBasicMaterial({ color: 0x8fb4d8 }));
    edge.position.z = -0.2;
    root.add(edge);
    const parts = new THREE.Group();
    root.add(parts);
    const sizeBox = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xf3e9a8, dashSize: 2, gapSize: 1.5, transparent: true, opacity: 0.9 }));
    sizeBox.visible = false;
    root.add(sizeBox);

    let onScreen = true;
    let needsRender = true;
    let isDragging = false;
    let rafId = null;
    let lastTime = null;
    const prevPos = new THREE.Vector3();
    const prevQuat = new THREE.Quaternion();
    const prevTarget = new THREE.Vector3();

    function scheduleRender() {
      if (rafId !== null || !onScreen || document.hidden) return;
      rafId = requestAnimationFrame(renderFrame);
    }
    requestRender = () => {
      needsRender = true;
      scheduleRender();
    };
    function renderFrame(now) {
      rafId = null;
      if (!onScreen || document.hidden) return;
      const dt = lastTime === null ? 0 : Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      if (demoState) demoState.player.tick(dt);
      prevPos.copy(camera.position);
      prevQuat.copy(camera.quaternion);
      prevTarget.copy(controls.target);
      controls.update();
      const cameraMoved = prevPos.distanceToSquared(camera.position) > 1e-9
        || Math.abs(prevQuat.dot(camera.quaternion)) < 0.9999999
        || prevTarget.distanceToSquared(controls.target) > 1e-9;
      needsRender = false;
      syncSize();
      placeDims();
      renderer.render(scene, camera);
      if (demoState || cameraMoved || isDragging || needsRender) {
        scheduleRender();
      } else {
        lastTime = null;
      }
    }

    view = { scene, camera, renderer, syncSize, controls, parts, root, sizeBox, box: null, requestRender };
    controls.addEventListener('start', () => { isDragging = true; setCameraButtons(null); requestRender(); });
    controls.addEventListener('end', () => { isDragging = false; requestRender(); });
    controls.addEventListener('change', requestRender);
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(requestRender).observe(el.canvas.parentElement || el.canvas);
    }
    window.addEventListener('resize', requestRender);
    syncSize();
    if (window.SimKit?.onScreen) {
      window.SimKit.onScreen(el.canvas, (visible) => {
        onScreen = visible;
        if (visible) {
          if (needsRender || demoState || isDragging) scheduleRender();
        } else {
          if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
          lastTime = null;
        }
      });
    } else {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (needsRender || demoState || isDragging)) scheduleRender();
      });
      scheduleRender();
    }
  } catch (error) {
    view = null;
    el.canvas.hidden = true;
    el.nogl.hidden = false;
  }
}

/* Show size: a dashed box around everything on the bed, with its width, depth and height
   pinned to the middle of three edges. Labels are HTML so they stay sharp and readable. */
function measureBodies() {
  if (!view || !result?.bodies.length) { if (view) view.box = null; return; }
  const { min, max } = bounds(concat(result.bodies.map((b) => b.positions)));
  view.box = { min, max };
}

const dimLabels = () => [...el.dims.querySelectorAll('[data-dim]')];
function syncSizeBox() {
  if (!view) return;
  const on = el.showSize.checked && Boolean(view.box) && !demoState;
  view.sizeBox.visible = on;
  el.dims.hidden = !on;
  if (!on) { requestRender(); return; }
  const { min, max } = view.box;
  const size = [0, 1, 2].map((k) => max[k] - min[k]);
  // a fresh box each time (not a scaled unit box) so the dashes stay the same length on any part
  view.sizeBox.geometry.dispose();
  view.sizeBox.geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(...size.map((v) => Math.max(v, 0.01))));
  view.sizeBox.position.set(...[0, 1, 2].map((k) => (min[k] + max[k]) / 2));
  view.sizeBox.computeLineDistances();
  const mm = (v) => `${v < 100 ? Math.round(v * 10) / 10 : Math.round(v)} mm`;
  const [w, d, h] = dimLabels();
  w.textContent = `W ${mm(size[0])}`; d.textContent = `D ${mm(size[1])}`; h.textContent = `H ${mm(size[2])}`;
  requestRender();
}

const dimPoint = new THREE.Vector3();
function placeDims() {
  if (!view || el.dims.hidden || !view.box) return;
  const { min, max } = view.box;
  // width on the bottom edge nearest the camera, depth on the near side edge, and height on the
  // vertical edge at the far end of the width, so the three labels never pile into one corner
  view.root.updateMatrixWorld();
  const local = view.root.worldToLocal(view.camera.position.clone());
  const fx = local.x < (min[0] + max[0]) / 2 ? min[0] : max[0];
  const fy = local.y < (min[1] + max[1]) / 2 ? min[1] : max[1];
  const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2, cz = (min[2] + max[2]) / 2;
  const hx = fx === min[0] ? max[0] : min[0];
  const spots = [[cx, fy, min[2]], [fx, cy, min[2]], [hx, fy, cz]];
  const rect = el.canvas.getBoundingClientRect();
  dimLabels().forEach((label, i) => {
    dimPoint.set(...spots[i]);
    view.root.localToWorld(dimPoint).project(view.camera);
    const behind = dimPoint.z > 1;
    label.hidden = behind;
    if (!behind) label.style.transform = `translate(${((dimPoint.x + 1) / 2) * rect.width}px, ${((1 - dimPoint.y) / 2) * rect.height}px) translate(-50%, -50%)`;
  });
}

function showBodies() {
  if (!view) return;
  for (const child of [...view.parts.children]) { child.geometry.dispose(); child.material.dispose(); view.parts.remove(child); }
  for (const body of result.bodies) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(body.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(body.positions.length), 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, flatShading: true }));
    mesh.userData.mask = body.overhang.mask;
    view.parts.add(mesh);
  }
  paint();
  measureBodies();
  syncSizeBox();
  if (!framed) { frame(cameraView); framed = true; }
  if (demoState) startDemo(true);
  requestRender();
}

/* ── Demonstrate: assemble the printed pieces and run them ─────────────── */

let demoState = null;
let demoCheckTimer = 0;
const DEMO_SHADES = [0, -0.16, 0.12, -0.3, 0.22, -0.08, 0.06];

function syncDemoButton() {
  const has = Boolean(result?.demo) && Boolean(view);
  el.demo.hidden = !has;
  el.demo.setAttribute('aria-pressed', String(Boolean(demoState)));
  el.demo.textContent = demoState ? '■ Stop demo' : '▶ Demonstrate';
  if (!has && demoState) stopDemo();
}

function startDemo(restart = false) {
  if (!view || !result?.demo) { stopDemo(); return; }
  if (demoState) demoState.player.stop();
  const meshes = [...view.parts.children];
  const player = createDemoPlayer(THREE, { group: view.parts, meshes, bodies: result.bodies, demo: result.demo });
  meshes.forEach((mesh, i) => { const g = Boolean(result.demo.ghost?.includes(i)); mesh.material.transparent = g; mesh.material.opacity = g ? 0.35 : 1; mesh.material.depthWrite = !g; mesh.material.needsUpdate = true; });
  demoState = { player, hits: new Set() };
  syncSizeBox();
  paint();
  syncDemoButton();
  if (!restart) frame(cameraView);
  requestRender();
  el.demoReport.hidden = false;
  el.demoReport.dataset.tone = '';
  el.demoReport.innerHTML = `<strong>${result.demo.input}.</strong> Checking that nothing binds…`;
  clearTimeout(demoCheckTimer);
  // the check rebuilds the part and intersects every pair of pieces at 12 positions, so let the frame paint first
  demoCheckTimer = setTimeout(() => {
    if (!demoState || !engine) return;
    const demo = result.demo;
    const check = engine.demoCheck(currentPart(), state.params[state.part], state.settings, 12, { assets });
    if (!demoState) return;
    if (!check || check.error) {
      el.demoReport.dataset.tone = 'bad';
      el.demoReport.textContent = `Could not check the motion: ${check?.error || 'no demo'}`;
      return;
    }
    const names = result.bodies.map((b) => b.name);
    demoState.hits = new Set(check.pairs.flatMap((h) => [names.indexOf(h.a), names.indexOf(h.b)]));
    paint();
    if (!check.worst) {
      el.demoReport.dataset.tone = 'ok';
      el.demoReport.innerHTML = `<strong>✓ ${demo.input}: it moves freely.</strong> No two pieces touch at any of ${check.samples} positions through the motion. ${demo.note}`;
    } else {
      const w = check.worst;
      const where = demo.mode === 'swing' ? (Math.abs(w.u) > 0.8 ? 'near the end of the swing' : 'part way through the swing') : `${Math.round(((w.u % 1) + 1) % 1 * 360)}° into the turn`;
      el.demoReport.dataset.tone = 'bad';
      el.demoReport.innerHTML = `<strong>⚠ ${w.a} runs into ${w.b}</strong> ${where} (${w.volume < 10 ? w.volume.toFixed(1) : Math.round(w.volume)} mm³ of overlap, shown in red). As printed it will bind there: raise the clearance or change the design. ${check.pairs.length > 1 ? `${check.pairs.length} touching positions in all.` : ''}`;
    }
  }, 60);
}

function stopDemo() {
  clearTimeout(demoCheckTimer);
  if (demoState) demoState.player.stop();
  demoState = null;
  if (view) for (const mesh of view.parts.children) { mesh.material.transparent = false; mesh.material.opacity = 1; mesh.material.depthWrite = true; mesh.material.needsUpdate = true; }
  el.demoReport.hidden = true;
  syncSizeBox();
  paint();
  syncDemoButton();
  if (view && result?.layout) frame(cameraView);
  requestRender();
}

function paint() {
  if (!view) return;
  const show = el.showOverhangs.checked;
  view.parts.children.forEach((mesh, i) => {
    // nested pieces sit inside each other, so shade every other one darker to
    // tell neighbours apart (a dozen locked rings would otherwise fade to black)
    const base = new THREE.Color(state.color);
    if (demoState) {
      // while demonstrating, shade each piece differently so neighbours read apart; red if it collides
      if (demoState.hits.has(i)) base.copy(OVERHANG); else base.offsetHSL(0, 0, DEMO_SHADES[i % DEMO_SHADES.length]);
    } else if (result?.layout?.nested && i % 2) base.offsetHSL(0, 0, -0.2);
    const colors = mesh.geometry.getAttribute('color');
    const mask = mesh.userData.mask;
    const overhangs = show && !demoState;
    for (let t = 0; t < mask.length; t++) {
      const c = overhangs && mask[t] === 1 ? OVERHANG : overhangs && mask[t] === 2 ? BRIDGE : base;
      for (let k = 0; k < 3; k++) colors.setXYZ(t * 3 + k, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
  });
  requestRender();
}

let cameraView = 'iso';
function setCameraButtons(name) {
  document.querySelectorAll('[data-camera]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.camera === name)));
}
function frame(name = 'iso') {
  if (typeof name !== 'string') name = 'iso';
  cameraView = name;
  setCameraButtons(name);
  if (!view || !result?.layout) return;
  view.syncSize();
  const [w, d, h] = demoState ? demoState.player.size : result.layout.size;
  // distance that fits the bounding sphere in the narrower of the two view angles
  const radius = Math.max(Math.hypot(w, d, h) / 2, 25);
  const vFov = (view.camera.fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * view.camera.aspect);
  const distance = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 1.05;
  const target = new THREE.Vector3(0, h / 2, 0);
  view.controls.target.copy(target);
  view.camera.position.copy(target).add(new THREE.Vector3(...({ iso: [-0.55, 0.62, 0.95], top: [0, 1, 0.0001], front: [0, 0, 1], side: [1, 0, 0] }[name] || [-0.55, 0.62, 0.95])).normalize().multiplyScalar(distance));
  view.controls.update();
  requestRender();
}

/* ── build + report ───────────────────────────────────────────────────── */

let pending = 0;
function schedule() {
  clearTimeout(pending);
  EXPORTS().forEach((b) => { b.disabled = true; });
  el.readiness.textContent = 'Updating your model…';
  el.checkLabel.textContent = 'Updating print checks…';
  el.status.textContent = 'Updating model…';
  el.status.hidden = false;
  pending = setTimeout(rebuild, 90);
}

function rebuild() {
  if (!engine) return;
  const started = performance.now();
  const part = currentPart();
  result = engine.run(part, state.params[state.part], state.settings, { assets });
  result.bodies.forEach((b) => { b.color = state.color; });
  renderReport();
  showBodies();
  const ms = Math.round(performance.now() - started);
  el.status.textContent = result.error ? 'This design could not be built.' : `Built in ${ms} ms`;
  el.status.hidden = !result.error;
  const disabled = Boolean(result.error) || !result.bodies.length;
  EXPORTS().forEach((b) => { b.disabled = disabled; });
  el.png.disabled = disabled || !view;
  el.partStls.hidden = result.bodies.length < 2;
  syncDemoButton();
  const summary = result.verdicts.map((v) => `${v.tag}: ${v.text}`).join(' ');
  el.canvas.setAttribute('aria-label', `${part.name} on the print bed. ${summary}`);
}

function renderReport() {
  const bad = result.verdicts.filter((v) => v.tone === 'bad').length;
  const warn = result.verdicts.filter((v) => v.tone === 'warn').length;
  const failed = result.error || !result.bodies.length;
  el.summary.dataset.tone = failed || bad ? 'bad' : warn ? 'warn' : 'ok';
  const summary = failed ? 'Model unavailable — review the checks' : bad ? `${bad} issue${bad === 1 ? '' : 's'} to fix before printing` : warn ? `${warn} note${warn === 1 ? '' : 's'} to review before printing` : 'Print checks passed';
  el.checkLabel.textContent = summary;
  el.checkCount.textContent = bad + warn || '';
  el.readiness.textContent = failed ? 'Adjust your design before exporting.' : bad || warn ? `${summary}. You can export, but review the Checks tab first.` : 'Print checks passed. Export your model, then review it in your slicer.';
  el.quickStats.textContent = result.stats.filter((s) => ['Print size', 'PLA', 'Print time'].includes(s.label)).map((s) => `${s.label}: ${s.value}`).join(' · ');
  el.stats.replaceChildren(...result.stats.map((s) => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><strong></strong>';
    li.querySelector('span').textContent = s.label;
    li.querySelector('strong').textContent = s.value;
    return li;
  }));
  const order = { bad: 0, warn: 1, ok: 2 };
  const sorted = [...result.verdicts].sort((a, b) => order[a.tone] - order[b.tone]);
  el.verdicts.replaceChildren(...sorted.map((v) => {
    const li = document.createElement('li');
    li.className = `is-${v.tone}`;
    li.innerHTML = '<b></b><span></span>';
    li.querySelector('b').textContent = v.tag;
    li.querySelector('span').textContent = v.text;
    return li;
  }));
}

/* ── files ────────────────────────────────────────────────────────────── */

function slug() {
  const base = (state.name || '').trim() || currentPart().id;
  return base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'forge-part';
}

function download(data, filename, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

function exportStl() {
  if (!result?.bodies.length) return;
  const plate = prepareForPrint(concat(result.bodies.map((b) => b.positions)), { yUp: false });
  const header = `${slug()} | ${currentPart().name} | ClassroomOS Forge`;
  download(writeBinaryStl(plate, header), `${slug()}.stl`, 'model/stl');
  const red = result.verdicts.filter((v) => v.tone === 'bad').length;
  notify(`Saved ${slug()}.stl — ${result.bodies.length} part${result.bodies.length > 1 ? 's' : ''} on one plate.` + (red ? ` ${red} red check${red > 1 ? 's' : ''} still showing: review the Checks tab before printing.` : ' Slice at ' + state.settings.layer + ' mm layers.'));
}

/* A .curaprofile matched to this part (cura-profile.mjs says what each setting is for). */
const CURA_KEY = 'classroomos:forge:cura-printer';
function exportCuraProfile() {
  if (!result?.bodies.length) return;
  const target = el.curaPrinter.value;
  try { localStorage.setItem(CURA_KEY, target); } catch { /* private mode */ }
  const { bytes, values } = writeCuraProfile({ name: state.name || currentPart().name, result, settings: state.settings, group: currentPart().group, target });
  download(bytes, `${slug()}-forge.curaprofile`, 'application/zip');
  const red = result.verdicts.filter((v) => v.tone === 'bad').length;
  notify(`Saved ${slug()}-forge.curaprofile: ${values.layer_height} mm layers, supports ${values.support_enable ? 'on' : 'off'}, ${values.adhesion_type}. Import it in Cura's Profiles, then slice ${slug()}.stl.`
    + (red ? ` ${red} red check${red > 1 ? 's' : ''} still showing: fix those first.` : ''));
}

/* Each body as its own STL, e.g. for two filament colours. Every body keeps
   its place on the plate, so nested pieces load back inside each other. */
function exportPartStls() {
  if (!result?.bodies.length) return;
  const { min, max } = bounds(concat(result.bodies.map((b) => b.positions)));
  const shift = [-(min[0] + max[0]) / 2, -(min[1] + max[1]) / 2, -min[2]];
  const names = [];
  for (const body of result.bodies) {
    const p = prepareForPrint(body.positions, { yUp: false });
    const own = bounds(body.positions);
    // prepareForPrint centres each body on its own; put it back where it sat on the plate
    const back = [0, 1].map((k) => (own.min[k] + own.max[k]) / 2 + shift[k]).concat(own.min[2] + shift[2]);
    for (let i = 0; i < p.length; i += 3) { p[i] += back[0]; p[i + 1] += back[1]; p[i + 2] += back[2]; }
    const file = `${slug()}-${body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.stl`;
    download(writeBinaryStl(p, `${slug()} ${body.name} | ClassroomOS Forge`), file, 'model/stl');
    names.push(file);
  }
  notify(`Saved ${names.join(' and ')}. Load them together and they land exactly where they sat on the plate.`);
}

function gameBodies() {
  return result.bodies.map((b) => ({ name: b.name, color: state.color, positions: placeOnBed(b.positions) }));
}

function exportGlb() {
  if (!result?.bodies.length) return;
  download(writeGlb(gameBodies()), `${slug()}.glb`, 'model/gltf-binary');
  notify(`Saved ${slug()}.glb — each part is its own object, base at the origin, real size in metres.`);
}

function exportObj() {
  if (!result?.bodies.length) return;
  download(writeObj(gameBodies(), { comment: `${slug()} — ClassroomOS Forge` }), `${slug()}.obj`, 'text/plain');
  notify(`Saved ${slug()}.obj (metres, Y-up).`);
}

/* The part (every body of it) into Print Prep, as a 3MF so the parts stay separate. */
async function sendModel(destination) {
  if (!result?.bodies.length) return;
  try {
    await sendAndOpen(destination, { bytes: write3mf(result.bodies.map((b) => ({ name: b.name, positions: b.positions })), { title: state.name || currentPart().name, application: 'ClassroomOS Forge' }), filename: `${slug()}.3mf`, from: 'Forge' });
    notify(destination === 'workbench.html' ? 'Sent a mesh copy to Workbench.' : 'Opened in Print Prep.');
  } catch (error) { notify(error.message); }
}

/* The 3D view as a PNG. The canvas keeps no copy of its last frame, so draw one and read it in the same task. */
function exportPng() {
  if (!view || !result?.bodies.length) return;
  view.syncSize();
  view.renderer.render(view.scene, view.camera);
  el.canvas.toBlob((blob) => {
    if (!blob) { notify('This browser could not save the picture.'); return; }
    download(blob, `${slug()}.png`, 'image/png');
    notify(`Saved ${slug()}.png.`);
  }, 'image/png');
}

/* A link that rebuilds this exact part: every measurement goes in the address, which loadState() already reads. */
function shareUrl() {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('part', state.part);
  const params = currentParams();
  for (const spec of currentPart().params) {
    const v = params[spec.id];
    if (spec.type === 'model') continue;      // a model is megabytes; it travels in the .forge.json instead
    url.searchParams.set(spec.id, spec.type === 'toggle' ? (v ? '1' : '0') : String(v));
  }
  return url.toString();
}

async function copyShareLink() {
  const link = shareUrl();
  try {
    await navigator.clipboard.writeText(link);
    notify(modelIds(true).size
      ? 'Link copied, with your measurements but not your imported model (a link cannot carry one). To share the whole thing, Save a copy and send the .forge.json.'
      : 'Link copied. Anyone who opens it gets this part with your measurements.');
  } catch {
    window.prompt('Copy this link:', link);
  }
}

function saveProject() {
  const project = {
    format: FORMAT, version: 1, name: state.name, part: state.part,
    params: currentParams(), settings: state.settings, color: state.color, savedAt: new Date().toISOString(),
  };
  const used = modelIds(true);
  if (used.size) project.assets = encodeAssets(assets, used);
  download(JSON.stringify(project, null, 2), `${slug()}.forge.json`, 'application/json');
  notify(`Saved ${slug()}.forge.json — open it here any time to keep working.`);
}

async function openProject(file) {
  try {
    const project = JSON.parse(await file.text());
    if (project?.format !== FORMAT || !partById(project.part)) throw new Error('not a Forge project');
    const carried = decodeAssets(project.assets);
    for (const [id, a] of carried) { assets.set(id, a); assetStore.putAsset(a).catch(() => {}); }
    const params = resolveParams(partById(project.part), project.params && typeof project.params === 'object' ? project.params : {});
    const settings = { ...DEFAULT_SETTINGS, ...pickSettings(project.settings) };
    checkpoint();
    state.part = project.part;
    state.params[project.part] = params;
    state.settings = settings;
    if (COLORS.some((c) => c.value === project.color)) state.color = project.color;
    state.name = typeof project.name === 'string' ? project.name.slice(0, 40) : '';
    persist(); syncSettings(); selectPart(state.part);
    notify(`Opened ${file.name}.`);
  } catch (error) {
    notify(`${file.name} is not a Forge project file (.forge.json).`);
  }
}

function pickSettings(s = {}) {
  if (!s || typeof s !== 'object') s = {};
  const out = {};
  const c = Number(s.clearance);
  if (Number.isFinite(c) && c >= 0.1 && c <= 0.8) out.clearance = c;
  if ([0.1, 0.2, 0.3].includes(Number(s.layer))) out.layer = Number(s.layer);
  return out;
}

/* ── start ────────────────────────────────────────────────────────────── */

async function start() {
  renderLibrary();
  renderControls();
  renderSettings();
  el.name.value = state.name;
  el.name.addEventListener('input', () => { checkpoint('name'); state.name = el.name.value; persist(); });
  el.search.addEventListener('input', filterLibrary);
  $('forge-search-clear').addEventListener('click', () => { el.search.value = ''; filterLibrary(); el.search.focus(); });
  el.undo.addEventListener('click', () => travelHistory(past, future));
  el.redo.addEventListener('click', () => travelHistory(future, past));
  $('forge-reset-design').addEventListener('click', () => {
    checkpoint(); delete state.params[state.part]; persist(); renderControls(); schedule();
    notify('Starting dimensions restored. Use Undo to bring back your edits.');
  });
  const tabs = [...document.querySelectorAll('.forge-tabs [role="tab"]')];
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab.id.replace('forge-tab-', '')));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault(); activateTab(tabs[next].id.replace('forge-tab-', ''), true);
    });
  });
  const showPanel = (name) => {
    activateTab(name, true);
    if (window.matchMedia('(max-width: 620px)').matches) $(`forge-tab-${name}`).scrollIntoView({ block: 'start', behavior: reduceMotion ? 'instant' : 'smooth' });
  };
  $('forge-export-open').addEventListener('click', () => showPanel('export'));
  el.summary.addEventListener('click', () => showPanel('checks'));
  $('forge-save-export').addEventListener('click', saveProject);
  const dialog = $('forge-help-dialog');
  $('forge-help').addEventListener('click', () => dialog.showModal());
  $('forge-help-close').addEventListener('click', () => dialog.close());
  document.querySelectorAll('[data-camera]').forEach((b) => b.addEventListener('click', () => frame(b.dataset.camera)));
  el.canvas.addEventListener('keydown', (event) => {
    if (!view || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-', '='].includes(event.key)) return;
    event.preventDefault();
    const offset = view.camera.position.clone().sub(view.controls.target);
    if (['+', '-', '='].includes(event.key)) offset.multiplyScalar(event.key === '-' ? 1.15 : 1 / 1.15);
    else {
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta += event.key === 'ArrowLeft' ? -.15 : event.key === 'ArrowRight' ? .15 : 0;
      spherical.phi += event.key === 'ArrowUp' ? -.15 : event.key === 'ArrowDown' ? .15 : 0;
      spherical.makeSafe(); offset.setFromSpherical(spherical);
    }
    view.camera.position.copy(view.controls.target).add(offset); view.controls.update(); setCameraButtons(null); requestRender();
  });
  document.addEventListener('keydown', (event) => {
    if (dialog.open) return;
    const typing = event.target.closest('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), select, textarea, [contenteditable="true"]');
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); saveProject(); }
    if (typing) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? travelHistory(future, past) : travelHistory(past, future); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); travelHistory(future, past); }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'f') { event.preventDefault(); frame(); }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 's') { event.preventDefault(); el.showSize.checked = !el.showSize.checked; el.showSize.dispatchEvent(new Event('change')); }
  });
  $('forge-library-disclosure').open = !window.matchMedia('(max-width: 900px)').matches;
  persist();
  if (linkedFromLesson) notify('Opened with the measurements from the link. Check the plate, then export STL or send it to Print Prep to line it up on the bed.');
  el.showOverhangs.addEventListener('change', paint);
  el.showSize.checked = localStorage.getItem('classroomos:forge:show-size') === '1';
  el.showSize.addEventListener('change', () => {
    try { localStorage.setItem('classroomos:forge:show-size', el.showSize.checked ? '1' : '0'); } catch { /* private mode */ }
    syncSizeBox();
  });
  el.png.addEventListener('click', exportPng);
  el.share.addEventListener('click', copyShareLink);
  el.resetView.addEventListener('click', frame);
  el.demo.addEventListener('click', () => (demoState ? stopDemo() : startDemo()));
  el.stl.addEventListener('click', exportStl);
  el.partStls.addEventListener('click', exportPartStls);
  el.glb.addEventListener('click', exportGlb);
  el.obj.addEventListener('click', exportObj);
  el.sendPrint.addEventListener('click', () => sendModel('print-prep.html'));
  $('forge-send-workbench').addEventListener('click', () => sendModel('workbench.html'));
  el.cura.addEventListener('click', exportCuraProfile);
  try { const t = localStorage.getItem(CURA_KEY); if (CURA_TARGETS.some((c) => c.id === t)) el.curaPrinter.value = t; } catch { /* private mode */ }
  el.save.addEventListener('click', saveProject);
  el.open.addEventListener('click', () => el.openFile.click());
  el.openFile.addEventListener('change', () => { const f = el.openFile.files[0]; if (f) openProject(f); el.openFile.value = ''; });
  EXPORTS().forEach((b) => { b.disabled = true; });
  setupView();
  try {
    const font = await fetch(new URL('../../vendor/fonts/droid-sans-bold.typeface.json', import.meta.url)).then((r) => r.json());
    engine = await createEngine(ManifoldModule, { font });
  } catch (error) {
    el.status.hidden = false;
    el.status.textContent = 'The geometry engine could not start. Reload to try again.';
    el.checkLabel.textContent = 'Forge could not start. Reload to try again.';
    el.readiness.textContent = 'The geometry engine is unavailable. Reload to try again.';
    console.error(error);
    return;
  }
  try {
    const stored = await assetStore.getAssets(modelIds());
    for (const [id, a] of stored) assets.set(id, a);
    if (stored.size) { renderControls(); assetStore.pruneAssets(modelIds()).catch(() => {}); }
  } catch { /* no IndexedDB: imported models last until the tab closes */ }
  rebuild();
  if (reduceMotion && view) view.controls.enableDamping = false;
  if (arrivedByHandoff()) receiveHandoff();
}

/* A head sent from Clay Studio or Marble Studio ("Make a bobble head") becomes the bobble head's sculpted head. */
async function receiveHandoff() {
  try {
    const file = await takeFile();
    if (!file) { notify('The model that was sent here has expired. Send it again from the studio.'); return; }
    const part = partById('bobble-head');
    const asset = await importModel('sculpt', file.bytes, file.filename, file.from);
    checkpoint();
    state.part = part.id;
    state.params[part.id] = { ...resolveParams(part, state.params[part.id] || {}), shape: 'custom', sculpt: asset.id };
    persist(); navigatePart(); renderControls(); framed = false; schedule();
    notify(`Your sculpture from ${file.from || 'another tool'} is now the head. Use “Turn to face the front” and “Cut off below” until it looks right, then check BALANCE.`);
  } catch (error) {
    notify(`The model that was sent here could not be used: ${error.message}`);
  }
}

start();
