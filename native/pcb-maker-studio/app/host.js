/**
 * The link between the lesson's studio and a desktop shell. Shared by every desktop version: only `post()` knows which one it is in.
 *
 * Studio → shell, as messages:
 *   { type: 'ready', starters: [{ id, label }] }
 *   { type: 'changed', json, canUndo, canRedo }      the whole project, after every edit
 *   { type: 'save' } { type: 'open' } { type: 'new', starter }
 *   { type: 'export', name, base64 }                 a finished file for a Save window
 * Shell → studio, as functions on window.PcbApp (below). load() answers with the project as the studio understood it.
 */
import { PRESETS, PRESET_ORDER, buildZipBytes, exportBoardSVG, generateBOMCSV, generateCentroidCSV, generateManufacturingFiles, parseProject, serializeProject, clonePreset } from '../../../assets/js/lessons/pcb-maker-engine.js';

const mac = window.webkit?.messageHandlers?.pcb;
const windows = window.chrome?.webview;
const post = (message) => (mac || windows)?.postMessage(message);
const press = (id) => document.getElementById(id)?.click();
const state = () => ({ canUndo: !document.getElementById('pcb-undo').disabled, canRedo: !document.getElementById('pcb-redo').disabled });

let studio = null;
let quiet = true; // nothing the studio does while a file is opening counts as an edit

async function sendFile(blob, name) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  post({ type: 'export', name, base64: btoa(text) });
}

window.PcbHost = {
  site: 'https://mrscandrett.github.io/',
  saveFile: sendFile,
  saveProject: () => post({ type: 'save' }),
  openProject: () => post({ type: 'open' }),
  changed(json) { if (!quiet) post({ type: 'changed', json, ...state() }); },
  ready(api) {
    studio = api;
    quiet = false;
    post({ type: 'ready', starters: PRESET_ORDER.map((id) => ({ id, label: PRESETS[id].label })) });
  },
};

const typing = () => document.activeElement?.matches?.('input:not([type=checkbox]):not([type=range]), textarea') ?? false;

const COMMANDS = {
  undo: () => (typing() ? document.execCommand('undo') : press('pcb-undo')),
  redo: () => (typing() ? document.execCommand('redo') : press('pcb-redo')),
  view2d: () => document.querySelector('[data-pcb-view="2d"]').click(),
  view3d: () => document.querySelector('[data-pcb-view="3d"]').click(),
  zoomIn: () => press('pcb-zoom-in'),
  zoomOut: () => press('pcb-zoom-out'),
  fit: () => press('pcb-fit'),
  flip: () => press('pcb-flip'),
  pour: () => press('pcb-pour-btn'),
  unroute: () => press('pcb-clear-traces'),
  importShell: () => press('pcb-shell-input'),
  shortcuts: () => { if (!document.getElementById('pcb-keys-dialog').open) press('pcb-help'); },
};
for (const tab of ['board', 'inspect', 'drc', 'mfg', 'shell']) COMMANDS[`tab-${tab}`] = () => press(`pcb-tab-${tab}`);
for (const tool of ['select', 'route', 'via', 'text', 'measure']) COMMANDS[`tool-${tool}`] = () => document.querySelector(`[data-pcb-tool="${tool}"]`).click();

const EXPORTS = {
  gerbers(project) { const p = generateManufacturingFiles(project); return [buildZipBytes(p.files), `${p.slug}-gerbers.zip`]; },
  bom: (project) => [generateBOMCSV(project), `${generateManufacturingFiles(project).slug}-BOM.csv`],
  placement: (project) => [generateCentroidCSV(project), `${generateManufacturingFiles(project).slug}-PickAndPlace.csv`],
  svg: (project) => [exportBoardSVG(project), `${generateManufacturingFiles(project).slug}.svg`],
};

window.PcbApp = {
  /** Opens a project file. Throws the studio's own sentence if it can't. */
  load(json) {
    quiet = true;
    try { studio.load(json); } finally { quiet = false; }
    return studio.json();
  },
  starter(id) { return this.load(serializeProject(clonePreset(PRESETS[id] ? id : 'blank'))); },
  /** A field someone is still typing in has not changed the board yet; leaving it does. */
  commit() { if (typing()) document.activeElement.blur(); return studio.json(); },
  command(id) { COMMANDS[id]?.(); },
  async exportFile(kind) {
    const [data, name] = EXPORTS[kind](parseProject(this.commit()));
    await sendFile(new Blob([data]), name);
  },
};

// Starter boards open in a window of their own here, so a file is never swapped for a different board under its name.
const starters = document.getElementById('pcb-preset');
starters.addEventListener('change', (event) => {
  event.stopImmediatePropagation();
  if (starters.value) post({ type: 'new', starter: starters.value });
  starters.value = '';
}, true);
document.addEventListener('DOMContentLoaded', () => {
  starters.prepend(new Option('New from a starter board…', ''));
  starters.value = '';
});

// Follow the computer's light or dark appearance, using the lesson's own night colors.
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const follow = () => { document.documentElement.dataset.lighting = dark.matches ? 'night' : 'day'; };
dark.addEventListener('change', follow);
follow();

// A file dropped outside the board must not replace the page.
for (const type of ['dragover', 'drop']) window.addEventListener(type, (event) => event.preventDefault());
