import { templates } from './data-studio-templates.mjs';
import { analyze } from './data-studio-analysis.mjs';
import {
  MAX_COLS, MAX_ROWS, cellId, colName, parseCellId, computeWorkbook, formatValue, isError, shiftFormula,
  insertRow, deleteRow, insertCol, deleteCol, sortSheetRows, selectionStats,
  parseCsv, toCsv, toTsv, jsonDatasetToRows, rowsToCells, sheetRows, sheetToTable, quoteName,
  SQL_KEYWORDS, SQL_FUNCTIONS, highlightSqlTokens
} from './data-studio-core.mjs';
import { extractChartDataset, renderChartSvg } from './data-studio-charts.mjs';

const el = (id) => document.getElementById(id);
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
const say = (message) => { el('status').textContent = message; };
const PAGE_SIZE = 100;
const MAX_UNDO = 100;

const starter = () => ({
  current: 0,
  sheets: [{
    name: 'Sheet1',
    rows: 20,
    cols: 8,
    cells: rowsToCells([
      ['item', 'qty', 'price', 'value'],
      ['Motor', 4, 3.5, '=B2*C2'],
      ['Wheel', 12, 1.25, '=B3*C3'],
      ['Sensor', 3, 4.75, '=B4*C4']
    ])
  }]
});

let project = starter();
let workbookValues = [];
let selected = 'A1';
let anchor = 'A1';
let rangeEnd = 'A1';
let editing = false;
let editCellId = null;
let editStartValue = '';
let pendingUndo = null;
let dragging = false;
let internalClipboard = null;
let inputs = new Map();
let undoStack = [];
let redoStack = [];

let sqlClient = null;
let sqlReady = false;
let sqlRunning = false;
let dbDirty = false;
let lastBytes = null;
let schemaState = { tables: [], foreignKeysEnabled: true };
let activeResult = null;
let chartSqlCache = null;
let queryHistory = [];
let acItems = [];
let acIndex = 0;

const sheet = () => project.sheets[project.current];
const currentValues = () => workbookValues[project.current] ?? new Map();

/* ── Saving in this browser ── */
const store = {
  open: () => new Promise((resolve, reject) => {
    const request = indexedDB.open('classroomos-data-studio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('work');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }),
  async run(mode, action) {
    const connection = await store.open();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = connection.transaction('work', mode);
        const request = action(transaction.objectStore('work'));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(transaction.error);
      });
    } finally { connection.close(); }
  }
};

let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    if (sqlReady && dbDirty && !sqlRunning) {
      try {
        const exported = await sqlClient.exportDb();
        if (exported.bytes) {
          lastBytes = exported.bytes;
          dbDirty = false;
        }
      } catch { /* ignore while closing */ }
    }
    try { await store.run('readwrite', (s) => s.put({ project, database: lastBytes }, 'last')); }
    catch { say('This browser could not autosave. Use Save project to keep your work.'); }
  }, 400);
}

/* ── Undo / Redo ── */
function cloneProject(src) {
  return {
    current: src.current,
    sheets: src.sheets.map((s) => ({
      example: s.example,
      name: s.name,
      rows: s.rows,
      cols: s.cols,
      cells: { ...s.cells }
    }))
  };
}

function updateUndoButtons() {
  el('undo').disabled = undoStack.length === 0;
  el('redo').disabled = redoStack.length === 0;
}

function pushUndo(snapshot = cloneProject(project)) {
  undoStack.push(snapshot);
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  redoStack = [];
  updateUndoButtons();
}

function commitPendingUndo() {
  if (!pendingUndo) return;
  pushUndo(pendingUndo);
  pendingUndo = null;
}

function undo() {
  if (editing) finishEdit(true);
  if (!undoStack.length) return;
  const keepCell = selected;
  redoStack.push(cloneProject(project));
  project = undoStack.pop();
  updateUndoButtons();
  selected = anchor = rangeEnd = keepCell;
  renderSheetList();
  renderGrid();
  inputs.get(selected)?.focus();
  persist();
  say('Undid last change.');
}

function redo() {
  if (editing) finishEdit(true);
  if (!redoStack.length) return;
  const keepCell = selected;
  undoStack.push(cloneProject(project));
  project = redoStack.pop();
  updateUndoButtons();
  selected = anchor = rangeEnd = keepCell;
  renderSheetList();
  renderGrid();
  inputs.get(selected)?.focus();
  persist();
  say('Redid change.');
}

/* ── Spreadsheet ── */
function getBounds() {
  const a = parseCellId(anchor) ?? parseCellId(selected) ?? { col: 0, row: 0 };
  const b = parseCellId(rangeEnd) ?? a;
  return {
    c1: Math.min(a.col, b.col),
    r1: Math.min(a.row, b.row),
    c2: Math.max(a.col, b.col),
    r2: Math.max(a.row, b.row)
  };
}

function updateSelectionStats() {
  if (!el('sheetView').hidden) {
    const b = getBounds();
    const count = (b.c2 - b.c1 + 1) * (b.r2 - b.r1 + 1);
    if (count < 2) {
      el('selStats').textContent = '';
      return;
    }
    const st = selectionStats(currentValues(), b);
    if (st.numericCount > 0) {
      el('selStats').textContent =
        `Count ${st.nonEmpty} · Sum ${formatValue(st.sum)} · Avg ${formatValue(st.avg)} · Min ${formatValue(st.min)} · Max ${formatValue(st.max)}`;
    } else if (st.nonEmpty > 0) {
      el('selStats').textContent = `Count ${st.nonEmpty}`;
    } else {
      el('selStats').textContent = '';
    }
  } else {
    el('selStats').textContent = '';
  }
}

function renderSheetList() {
  el('sheetTabs').replaceChildren(...project.sheets.map((item,i) => {
    const button = make('button', item.name);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(i === project.current));
    button.onclick = () => {
      el('sheetPick').value = i;
      el('sheetPick').onchange();
      el('sheetTabs').children[i].focus();
    };
    return button;
  }));
  const active = el('sheetTabs').children[project.current];
  el('sheetTabs').scrollLeft = active.offsetLeft - el('sheetTabs').offsetLeft;
  configurePlot();
  el('sheetPick').replaceChildren(...project.sheets.map((s, i) => new Option(s.name, i)));
  el('sheetPick').value = project.current;
  el('sheetName').value = sheet().name;
  el('sheetDelete').disabled = project.sheets.length === 1;
}

function renderGrid() {
  const { rows, cols } = sheet();
  el("grid").style.setProperty("--columns", cols);
  inputs = new Map();
  const head = make('tr');
  const heading = (text, scope) => Object.assign(make('th', text), { scope });
  head.append(make('td'));
  for (let c = 0; c < cols; c++) head.append(heading(colName(c), 'col'));
  const body = [];
  for (let r = 0; r < rows; r++) {
    const tr = make('tr');
    tr.append(heading(r + 1, 'row'));
    for (let c = 0; c < cols; c++) {
      const id = cellId(c, r);
      const input = make('input');
      input.dataset.cell = id;
      input.setAttribute('aria-label', id);
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.inputMode = 'none';
      inputs.set(id, input);
      const td = make('td');
      td.append(input);
      tr.append(td);
    }
    body.push(tr);
  }
  el('grid').replaceChildren(head, ...body);
  if (!inputs.has(selected)) selected = anchor = rangeEnd = 'A1';
  refresh();
  markSelected();
  if (!el('chartView').hidden) renderChartTab();
  if (!el('analysisView').hidden) openAnalysis();
}

/** Show results everywhere except the cell currently being edited. */
function refresh() {
  workbookValues = computeWorkbook(project.sheets);
  const values = currentValues();
  const filledRows = new Set();
  for (const [id, input] of inputs) {
    const value = values.get(id) ?? '';
    if (!(editing && editCellId === id)) input.value = formatValue(value);
    input.classList.toggle('ds-number', typeof value === 'number');
    input.classList.toggle('ds-error', isError(value));
    if (value !== '') filledRows.add(parseCellId(id).row);
  }
  Array.from(el('grid').rows).slice(1).forEach((tr, i) => tr.classList.toggle('ds-blank', !filledRows.has(i)));
  updateSelectionStats();
  drawPreview();
}

function markSelected() {
  el('grid').querySelectorAll('.ds-selected').forEach((n) => n.classList.remove('ds-selected'));
  el('grid').querySelectorAll('.ds-in-range').forEach((n) => n.classList.remove('ds-in-range'));
  const b = getBounds();
  for (let r = b.r1; r <= b.r2; r++) {
    for (let c = b.c1; c <= b.c2; c++) {
      inputs.get(cellId(c, r))?.parentElement.classList.add('ds-in-range');
    }
  }
  inputs.get(selected)?.parentElement.classList.add('ds-selected');
  el('cellName').textContent = anchor === rangeEnd ? selected : `${cellId(b.c1, b.r1)}:${cellId(b.c2, b.r2)}`;
  if (document.activeElement !== el('fx')) el('fx').value = sheet().cells[selected] ?? '';
  updateSelectionStats();
}

function setCell(id, raw) {
  if (raw === '') delete sheet().cells[id];
  else sheet().cells[id] = raw;
  refresh();
  persist();
}

function selectCell(id, extend = false, focus = true) {
  if (!inputs.has(id)) return;
  if (editing && editCellId && editCellId !== id) finishEdit(true);
  selected = id;
  if (!extend) {
    anchor = id;
    rangeEnd = id;
  } else {
    rangeEnd = id;
  }
  markSelected();
  if (focus) inputs.get(id)?.focus();
}

function startEditing(id, replaceChar = null) {
  const input = inputs.get(id);
  if (!input) return;
  if (editing && editCellId && editCellId !== id) finishEdit(true);
  if (editing && editCellId === id) return;
  pendingUndo = cloneProject(project);
  editStartValue = sheet().cells[id] ?? '';
  editing = true;
  editCellId = id;
  input.inputMode = 'text';
  input.classList.add('ds-editing');
  input.value = replaceChar !== null ? replaceChar : editStartValue;
  input.focus();
  if (replaceChar !== null) {
    input.setSelectionRange(input.value.length, input.value.length);
    setCell(id, input.value);
    el('fx').value = input.value;
  } else {
    input.select();
  }
}

function finishEdit(commit) {
  if (!editing || !editCellId) return;
  const id = editCellId;
  const input = inputs.get(id);
  if (!commit) {
    if (editStartValue === '') delete sheet().cells[id];
    else sheet().cells[id] = editStartValue;
    pendingUndo = null;
  } else {
    const nowVal = sheet().cells[id] ?? '';
    if (nowVal !== editStartValue) commitPendingUndo();
    else pendingUndo = null;
  }
  editing = false;
  editCellId = null;
  if (input) {
    input.inputMode = 'none';
    input.classList.remove('ds-editing');
  }
  refresh();
  markSelected();
  persist();
}

function move(dCols, dRows, extend = false) {
  const base = parseCellId(extend ? rangeEnd : selected);
  if (!base) return;
  const nextCol = Math.max(0, Math.min(sheet().cols - 1, base.col + dCols));
  const nextRow = Math.max(0, Math.min(sheet().rows - 1, base.row + dRows));
  selectCell(cellId(nextCol, nextRow), extend, true);
}

function jumpEdge(dCols, dRows, extend = false) {
  const base = parseCellId(extend ? rangeEnd : selected);
  if (!base) return;
  const hasVal = (c, r) => {
    const v = sheet().cells[cellId(c, r)];
    return v !== undefined && v !== '';
  };
  let c = base.col, r = base.row;
  const maxC = sheet().cols - 1, maxR = sheet().rows - 1;
  const inBounds = (cc, rr) => cc >= 0 && cc <= maxC && rr >= 0 && rr <= maxR;
  const nc = c + dCols, nr = r + dRows;
  if (!inBounds(nc, nr)) return;
  if (hasVal(c, r) && hasVal(nc, nr)) {
    while (inBounds(c + dCols, r + dRows) && hasVal(c + dCols, r + dRows)) {
      c += dCols; r += dRows;
    }
  } else {
    c = nc; r = nr;
    while (inBounds(c + dCols, r + dRows) && !hasVal(c, r)) {
      c += dCols; r += dRows;
    }
  }
  selectCell(cellId(c, r), extend, true);
}

function selectDataBlock() {
  const pos = parseCellId(selected);
  if (!pos) return;
  let c1 = pos.col, c2 = pos.col, r1 = pos.row, r2 = pos.row;
  const has = (c, r) => {
    const v = sheet().cells[cellId(c, r)];
    return v !== undefined && v !== '';
  };
  if (has(pos.col, pos.row)) {
    while (c1 > 0 && has(c1 - 1, pos.row)) c1--;
    while (c2 < sheet().cols - 1 && has(c2 + 1, pos.row)) c2++;
    while (r1 > 0 && has(pos.col, r1 - 1)) r1--;
    while (r2 < sheet().rows - 1 && has(pos.col, r2 + 1)) r2++;
  } else {
    c1 = 0; r1 = 0; c2 = sheet().cols - 1; r2 = sheet().rows - 1;
  }
  anchor = cellId(c1, r1);
  rangeEnd = cellId(c2, r2);
  selected = anchor;
  markSelected();
}

function clearSelectedRange() {
  const b = getBounds();
  let changed = false;
  for (let r = b.r1; r <= b.r2; r++) {
    for (let c = b.c1; c <= b.c2; c++) {
      if (sheet().cells[cellId(c, r)] !== undefined) { changed = true; break; }
    }
    if (changed) break;
  }
  if (!changed) return;
  pushUndo();
  for (let r = b.r1; r <= b.r2; r++) {
    for (let c = b.c1; c <= b.c2; c++) delete sheet().cells[cellId(c, r)];
  }
  refresh();
  markSelected();
  persist();
}

function buildCopyPayload() {
  const b = getBounds();
  const values = currentValues();
  const displayRows = [];
  const rawRows = [];
  for (let r = b.r1; r <= b.r2; r++) {
    const dRow = [], rRow = [];
    for (let c = b.c1; c <= b.c2; c++) {
      const id = cellId(c, r);
      dRow.push(formatValue(values.get(id) ?? ''));
      rRow.push(sheet().cells[id] ?? '');
    }
    displayRows.push(dRow);
    rawRows.push(rRow);
  }
  const tsv = toTsv(displayRows);
  internalClipboard = { tsv, anchorCol: b.c1, anchorRow: b.r1, rawRows };
  return tsv;
}

function pasteTextIntoGrid(rawText) {
  const start = parseCellId(selected);
  if (!start) return;
  const text = rawText.replace(/\r?\n$/, '');
  pushUndo();
  if (internalClipboard && text === internalClipboard.tsv) {
    const dCol = start.col - internalClipboard.anchorCol;
    const dRow = start.row - internalClipboard.anchorRow;
    internalClipboard.rawRows.forEach((row, r) => row.forEach((raw, c) => {
      if (start.col + c >= MAX_COLS || start.row + r >= MAX_ROWS) return;
      const id = cellId(start.col + c, start.row + r);
      const shifted = raw.startsWith('=') ? shiftFormula(raw, dCol, dRow) : raw;
      if (shifted === '') delete sheet().cells[id];
      else sheet().cells[id] = shifted;
    }));
    sheet().rows = Math.max(sheet().rows, Math.min(MAX_ROWS, start.row + internalClipboard.rawRows.length));
    sheet().cols = Math.max(sheet().cols, Math.min(MAX_COLS, start.col + internalClipboard.rawRows[0].length));
  } else {
    const block = /[\t\n]/.test(text) ? parseCsv(text, '\t') : [[text]];
    block.forEach((row, r) => row.forEach((value, c) => {
      if (start.col + c >= MAX_COLS || start.row + r >= MAX_ROWS) return;
      const id = cellId(start.col + c, start.row + r);
      if (value === '') delete sheet().cells[id];
      else sheet().cells[id] = value;
    }));
    sheet().rows = Math.max(sheet().rows, Math.min(MAX_ROWS, start.row + block.length));
    sheet().cols = Math.max(sheet().cols, Math.min(MAX_COLS, start.col + Math.max(...block.map((r) => r.length))));
  }
  renderGrid();
  persist();
}

const gridEl = el('grid');
gridEl.addEventListener('pointerdown', (event) => {
  const id = event.target.dataset?.cell;
  if (!id) return;
  if (editing && editCellId === id) return;
  event.preventDefault();
  dragging = true;
  selectCell(id, event.shiftKey, true);
});
gridEl.addEventListener('pointerenter', (event) => {
  if (!dragging) return;
  const id = event.target.dataset?.cell;
  if (!id) return;
  rangeEnd = id;
  selected = id;
  markSelected();
}, true);
window.addEventListener('pointerup', () => { dragging = false; });

gridEl.addEventListener('dblclick', (event) => {
  const id = event.target.dataset?.cell;
  if (id) startEditing(id);
});
gridEl.addEventListener('focusin', (event) => {
  const id = event.target.dataset?.cell;
  if (!id || dragging) return;
  if (selected !== id && !editing) selectCell(id, false, false);
});
gridEl.addEventListener('focusout', (event) => {
  const id = event.target.dataset?.cell;
  if (!id) return;
  if (editing && editCellId === id) queueMicrotask(() => { if (editing && editCellId === id) finishEdit(true); });
});
gridEl.addEventListener('beforeinput', (event) => {
  const id = event.target.dataset?.cell;
  if (id && !(editing && editCellId === id)) event.preventDefault();
});
gridEl.addEventListener('input', (event) => {
  const id = event.target.dataset?.cell;
  if (!id || !editing) return;
  setCell(id, event.target.value);
  el('fx').value = event.target.value;
});
gridEl.addEventListener('keydown', (event) => {
  const id = event.target.dataset?.cell;
  if (!id) return;
  const mod = event.ctrlKey || event.metaKey;

  if (editing && editCellId === id) {
    if (event.key === 'Enter') {
      event.preventDefault();
      finishEdit(true);
      move(0, event.shiftKey ? -1 : 1, false);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      finishEdit(true);
      move(event.shiftKey ? -1 : 1, 0, false);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      finishEdit(false);
      inputs.get(id)?.focus();
    }
    return;
  }

  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
    return;
  }
  if (mod && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    redo();
    return;
  }
  if (mod && event.key.toLowerCase() === 'a') {
    event.preventDefault();
    selectDataBlock();
    return;
  }

  const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  if (dirs[event.key]) {
    event.preventDefault();
    const [dc, dr] = dirs[event.key];
    if (mod) jumpEdge(dc, dr, event.shiftKey);
    else move(dc, dr, event.shiftKey);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    move(0, event.shiftKey ? -1 : 1, false);
  } else if (event.key === 'Tab') {
    event.preventDefault();
    move(event.shiftKey ? -1 : 1, 0, false);
  } else if (event.key === 'F2') {
    event.preventDefault();
    startEditing(selected);
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    clearSelectedRange();
  } else if (event.key === 'Escape') {
    anchor = rangeEnd = selected;
    markSelected();
  } else if (!mod && !event.altKey && event.key.length === 1) {
    event.preventDefault();
    startEditing(selected, event.key);
  }
});

document.addEventListener('keydown', (event) => {
  if (el('gallery').open || el('sheetView').hidden || editing) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'TEXTAREA' || (tag === 'INPUT' && !document.activeElement.dataset?.cell)) return;
  const mod = event.ctrlKey || event.metaKey;
  if (!mod) return;
  if (event.key.toLowerCase() === 'z') {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  } else if (event.key.toLowerCase() === 'y') {
    event.preventDefault();
    redo();
  }
});

document.addEventListener('copy', (event) => {
  if (editing || !gridEl.contains(document.activeElement)) return;
  const tsv = buildCopyPayload();
  event.preventDefault();
  event.clipboardData?.setData('text/plain', tsv);
  say('Copied selection.');
});

document.addEventListener('cut', (event) => {
  if (editing || !gridEl.contains(document.activeElement)) return;
  const tsv = buildCopyPayload();
  event.preventDefault();
  event.clipboardData?.setData('text/plain', tsv);
  clearSelectedRange();
  say('Cut selection.');
});

document.addEventListener('paste', (event) => {
  if (editing || !gridEl.contains(document.activeElement)) return;
  const text = event.clipboardData?.getData('text/plain');
  if (text === undefined) return;
  event.preventDefault();
  pasteTextIntoGrid(text);
});

let fxStartVal = '';
let fxBeforeProject = null;
el('fx').addEventListener('focusin', () => {
  fxStartVal = sheet().cells[selected] ?? '';
  fxBeforeProject = cloneProject(project);
});
el('fx').addEventListener('input', () => {
  setCell(selected, el('fx').value);
});
el('fx').addEventListener('focusout', () => {
  const nowVal = sheet().cells[selected] ?? '';
  if (fxBeforeProject && nowVal !== fxStartVal) pushUndo(fxBeforeProject);
  fxBeforeProject = null;
});
el('fx').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    inputs.get(selected)?.focus();
    move(0, 1, false);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    setCell(selected, fxStartVal);
    el('fx').value = fxStartVal;
    fxBeforeProject = null;
    inputs.get(selected)?.focus();
  }
});

el('undo').onclick = undo;
el('redo').onclick = redo;

el('fill').onclick = () => {
  const b = getBounds();
  if (b.r2 > b.r1) {
    pushUndo();
    let count = 0;
    for (let c = b.c1; c <= b.c2; c++) {
      const formula = sheet().cells[cellId(c, b.r1)];
      if (formula === undefined) continue;
      for (let r = b.r1 + 1; r <= b.r2; r++) {
        sheet().cells[cellId(c, r)] = shiftFormula(formula, 0, r - b.r1);
        count++;
      }
    }
    if (!count) return say('Top row of selection is empty.');
    refresh();
    persist();
    return say(`Filled selection down to row ${b.r2 + 1}.`);
  }

  const start = parseCellId(selected);
  const formula = sheet().cells[selected];
  if (formula === undefined) return say(`${selected} is empty. Select the cell to copy downward.`);
  let last = start.row;
  for (const id of Object.keys(sheet().cells)) {
    const at = parseCellId(id);
    if (at && at.col !== start.col) last = Math.max(last, at.row);
  }
  if (last === start.row) return say('There are no rows below to fill.');
  pushUndo();
  for (let r = start.row + 1; r <= last; r++) sheet().cells[cellId(start.col, r)] = shiftFormula(formula, 0, r - start.row);
  refresh();
  persist();
  say(`Filled ${selected} down to row ${last + 1}.`);
};

function sortBySelected(ascending) {
  const pos = parseCellId(selected);
  if (!pos) return;
  pushUndo();
  sheet().cells = sortSheetRows(sheet().cells, pos.col, ascending, true, currentValues());
  renderGrid();
  persist();
  say(`Sorted by column ${colName(pos.col)} (${ascending ? 'A→Z' : 'Z→A'}).`);
}
el('sortAsc').onclick = () => sortBySelected(true);
el('sortDesc').onclick = () => sortBySelected(false);

el('rowColAction').onchange = () => {
  const action = el('rowColAction').value;
  el('rowColAction').value = '';
  if (!action) return;
  const pos = parseCellId(selected) ?? { col: 0, row: 0 };
  pushUndo();
  if (action === 'addRows') {
    sheet().rows = Math.min(MAX_ROWS, sheet().rows + 10);
  } else if (action === 'addCol') {
    sheet().cols = Math.min(MAX_COLS, sheet().cols + 1);
  } else if (action === 'insRow') {
    sheet().cells = insertRow(sheet().cells, pos.row);
    sheet().rows = Math.min(MAX_ROWS, sheet().rows + 1);
  } else if (action === 'delRow') {
    sheet().cells = deleteRow(sheet().cells, pos.row);
    sheet().rows = Math.max(1, sheet().rows - 1);
  } else if (action === 'insCol') {
    sheet().cells = insertCol(sheet().cells, pos.col);
    sheet().cols = Math.min(MAX_COLS, sheet().cols + 1);
  } else if (action === 'delCol') {
    sheet().cells = deleteCol(sheet().cells, pos.col);
    sheet().cols = Math.max(1, sheet().cols - 1);
  }
  renderGrid();
  persist();
};

function addSheet(name, cells, example) {
  if (project.sheets.length >= 20) {
    say('Workbook full (20 sheets). Save a copy before starting a new workbook.');
    return false;
  }
  pushUndo();
  const taken = new Set(project.sheets.map((s) => s.name));
  let unique = name, n = 2;
  while (taken.has(unique)) unique = `${name} ${n++}`;
  const ids = Object.keys(cells).map(parseCellId).filter(Boolean);
  project.sheets.push({
    name: unique,
    example,
    cells,
    rows: Math.min(MAX_ROWS, Math.max(20, ...ids.map((c) => c.row + 3))),
    cols: Math.min(MAX_COLS, Math.max(8, ...ids.map((c) => c.col + 1)))
  });
  project.current = project.sheets.length - 1;
  selected = anchor = rangeEnd = 'A1';
  renderSheetList();
  renderGrid();
  persist();
  return true;
}
el('sheetAdd').onclick = () => {
  if (addSheet(`Sheet${project.sheets.length + 1}`, {})) showTab('sheet');
};
el('sheetPick').onchange = () => {
  showTab('sheet');
  project.current = Number(el('sheetPick').value);
  selected = anchor = rangeEnd = 'A1';
  renderSheetList();
  renderGrid();
  persist();
};
el('sheetName').onchange = () => {
  const nextName = el('sheetName').value.trim();
  if (!nextName || nextName === sheet().name) {
    el('sheetName').value = sheet().name;
    return;
  }
  pushUndo();
  sheet().name = nextName;
  renderSheetList();
  refresh();
  persist();
};
el('sheetDelete').onclick = () => {
  if (!confirm(`Delete the sheet "${sheet().name}"? This cannot be undone.`)) return;
  pushUndo();
  project.sheets.splice(project.current, 1);
  project.current = 0;
  selected = anchor = rangeEnd = 'A1';
  renderSheetList();
  renderGrid();
  persist();
};

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = make('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const fileName = (name) => name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'data';
el('csv').onclick = () => {
  const rows = sheetRows(sheet().cells, currentValues()).map((row) => row.map(formatValue));
  download(`${fileName(sheet().name)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
};

/* ── SQL Client (Web Worker with main-thread fallback) ── */
function createMainThreadClient() {
  let SQL = null;
  let db = null;
  let cachedResults = [];
  const inTxn = () => {
    if (!db) return false;
    try { db.run('BEGIN'); db.run('ROLLBACK'); return false; } catch { return true; }
  };
  const readSchema = () => {
    const master = db.exec(
      "SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name"
    )[0];
    const tables = (master?.values ?? []).map(([name, type, sql]) => {
      let rowCount = null;
      try { rowCount = db.exec(`SELECT COUNT(*) FROM ${quoteName(name)}`)[0]?.values[0]?.[0] ?? 0; } catch { rowCount = null; }
      const cols = db.exec(`PRAGMA table_info(${quoteName(name)})`)[0]?.values ?? [];
      const fks = type === 'table' ? (db.exec(`PRAGMA foreign_key_list(${quoteName(name)})`)[0]?.values ?? []) : [];
      const idxs = type === 'table' ? (db.exec(`PRAGMA index_list(${quoteName(name)})`)[0]?.values ?? []) : [];
      return {
        name, type, sql: sql || '', rowCount,
        columns: cols.map((c) => ({ name: c[1], type: c[2] || '', notnull: Boolean(c[3]), dflt: c[4], pk: Number(c[5]) || 0 })),
        foreignKeys: fks.map((f) => ({ table: f[2], from: f[3], to: f[4] })),
        indexes: idxs.map((idx) => ({ name: idx[1], unique: Boolean(idx[2]) }))
      };
    });
    const foreignKeysEnabled = Boolean(db.exec('PRAGMA foreign_keys')[0]?.values[0]?.[0]);
    return { tables, foreignKeysEnabled };
  };
  const sortCopy = (rows, col, dir) => {
    if (col === null || col === undefined) return rows;
    const d = dir === 'desc' ? -1 : 1;
    return [...rows].sort((a, b) => {
      const av = a[col], bv = b[col];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * d;
      return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * d;
    });
  };
  return {
    isWorker: false,
    async init(wasmBase) {
      SQL = await window.initSqlJs({ locateFile: (name) => new URL(name, wasmBase).href });
    },
    async open({ bytes }) {
      const next = new SQL.Database(bytes ? new Uint8Array(bytes) : undefined);
      next.exec('SELECT count(*) FROM sqlite_master');
      next.run('PRAGMA foreign_keys = ON;');
      db?.close();
      db = next;
      cachedResults = [];
      return { schema: readSchema(), inTransaction: inTxn() };
    },
    async setForeignKeys({ enabled }) {
      db.run(`PRAGMA foreign_keys = ${enabled ? 'ON' : 'OFF'};`);
      return { foreignKeysEnabled: Boolean(db.exec('PRAGMA foreign_keys')[0]?.values[0]?.[0]) };
    },
    async exec({ sql, pageSize = PAGE_SIZE, maxRows = 50000 }) {
      const t0 = performance.now();
      cachedResults = [];
      let statements = 0, rowsModified = 0;
      for (const st of db.iterateStatements(sql)) {
        const columns = st.getColumnNames();
        const rows = [];
        let truncated = false;
        while (st.step()) {
          if (!columns.length) continue;
          if (rows.length >= maxRows) { truncated = true; break; }
          rows.push(st.get());
        }
        statements++;
        if (columns.length) cachedResults.push({ columns, rows, truncated });
        else rowsModified += db.getRowsModified();
      }
      return {
        results: cachedResults.map((r, index) => ({
          index, columns: r.columns, rows: r.rows.slice(0, pageSize), totalRows: r.rows.length, truncated: r.truncated
        })),
        statements, rowsModified, elapsedMs: Math.round((performance.now() - t0) * 10) / 10,
        inTransaction: inTxn(), schema: readSchema()
      };
    },
    async page({ resultIndex, offset = 0, limit = PAGE_SIZE, sortCol = null, sortDir = 'asc' }) {
      const res = cachedResults[resultIndex];
      const ordered = sortCopy(res.rows, sortCol, sortDir);
      return { index: resultIndex, columns: res.columns, rows: ordered.slice(offset, offset + limit), offset, totalRows: ordered.length, truncated: res.truncated };
    },
    async exportResult({ resultIndex, format }) {
      const res = cachedResults[resultIndex];
      if (format === 'json') {
        const objs = res.rows.map((r) => Object.fromEntries(res.columns.map((c, i) => [c, r[i] instanceof Uint8Array ? '(binary)' : r[i]])));
        return JSON.stringify(objs, null, 2);
      }
      return toCsv([res.columns, ...res.rows.map((r) => r.map((v) => (v == null ? '' : v instanceof Uint8Array ? '(binary)' : v)))]);
    },
    async importTable({ table, create, insert, rows }) {
      db.run('BEGIN');
      try {
        db.run(`DROP TABLE IF EXISTS ${quoteName(table)}`);
        db.run(create);
        for (const r of rows) db.run(insert, r);
        db.run('COMMIT');
      } catch (e) { db.run('ROLLBACK'); throw e; }
      return { rowCount: rows.length, inTransaction: inTxn(), schema: readSchema() };
    },
    async exportDb() {
      if (!db || inTxn()) return { bytes: null, inTransaction: inTxn() };
      return { bytes: db.export(), inTransaction: false };
    },
    cancel() {}
  };
}

function createWorkerClient(wasmBase) {
  let worker = null;
  let seq = 0;
  const inflight = new Map();

  function spawn() {
    worker = new Worker(new URL('./data-studio-sql-worker.js', import.meta.url));
    worker.onmessage = (event) => {
      const { id, ok, data, error } = event.data ?? {};
      const entry = inflight.get(id);
      if (!entry) return;
      inflight.delete(id);
      if (ok) entry.resolve(data);
      else entry.reject(new Error(error));
    };
    worker.onerror = (err) => {
      const msg = err?.message || 'Worker error';
      for (const [, entry] of inflight) entry.reject(new Error(msg));
      inflight.clear();
    };
  }

  function call(cmd, payload) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      inflight.set(id, { resolve, reject });
      worker.postMessage({ id, cmd, payload });
    });
  }

  spawn();
  return {
    isWorker: true,
    init: () => call('init', { wasmBase }),
    open: (p) => call('open', p),
    setForeignKeys: (p) => call('setForeignKeys', p),
    exec: (p) => call('exec', p),
    page: (p) => call('page', p),
    exportResult: (p) => call('exportResult', p),
    importTable: (p) => call('importTable', p),
    exportDb: () => call('exportDb', {}),
    async cancel(restoreBytes) {
      for (const [, entry] of inflight) entry.reject(new Error('Cancelled'));
      inflight.clear();
      worker.terminate();
      spawn();
      await call('init', { wasmBase });
      return call('open', { bytes: restoreBytes });
    }
  };
}

/* ── Database UI ── */
function applySchema(nextSchema, inTransaction = false) {
  schemaState = nextSchema;
  el('txnBadge').hidden = !inTransaction;
  el('fkToggle').textContent = `FK: ${schemaState.foreignKeysEnabled ? 'ON' : 'OFF'}`;
  el('fkToggle').setAttribute('aria-pressed', String(schemaState.foreignKeysEnabled));

  const items = schemaState.tables.map((t) => {
    const li = make('li');
    const btn = make('button');
    btn.type = 'button';
    btn.className = 'ds-tbl-btn';
    const label = make('span', t.type === 'view' ? `${t.name} (view)` : t.name);
    const count = make('span', t.rowCount === null ? '?' : `${t.rowCount}`);
    count.className = 'ds-count';
    btn.append(label, count);
    btn.onclick = () => {
      setSqlValue(`SELECT * FROM ${quoteName(t.name)};`);
      runSql();
    };
    li.append(btn);

    const fkCols = new Set(t.foreignKeys.map((f) => f.from));
    const colsWrap = make('div');
    colsWrap.className = 'ds-cols';
    for (const col of t.columns) {
      const line = make('div');
      line.className = 'ds-col-line';
      line.append(make('span', `${col.name}${col.type ? ` ${col.type}` : ''}`));
      if (col.pk) {
        const b = make('span', 'PK');
        b.className = 'ds-badge';
        line.append(b);
      }
      if (fkCols.has(col.name)) {
        const fk = t.foreignKeys.find((f) => f.from === col.name);
        const b = make('span', `FK→${fk.table}`);
        b.className = 'ds-badge';
        line.append(b);
      }
      if (col.notnull && !col.pk) {
        const b = make('span', 'NN');
        b.className = 'ds-badge';
        line.append(b);
      }
      colsWrap.append(line);
    }
    li.append(colsWrap);

    if (t.sql) {
      const det = make('details');
      det.className = 'ds-ddl';
      det.append(make('summary', 'DDL'), make('pre', t.sql));
      li.append(det);
    }
    return li;
  });
  el('tables').replaceChildren(...(items.length ? items : [make('li', 'No tables yet.')]));
}

function renderResultTable(res, interactive) {
  const table = make('table');
  const head = make('tr');
  res.columns.forEach((col, colIdx) => {
    const th = make('th');
    th.scope = 'col';
    if (interactive) {
      const btn = make('button', col);
      btn.type = 'button';
      btn.className = 'ds-sort-col';
      if (activeResult?.sortCol === colIdx) {
        btn.textContent = `${col} ${activeResult.sortDir === 'asc' ? '▲' : '▼'}`;
      }
      btn.onclick = () => sortActiveResult(colIdx);
      th.append(btn);
    } else {
      th.textContent = col;
    }
    head.append(th);
  });
  table.append(head);
  for (const row of res.rows) {
    const tr = make('tr');
    for (const v of row) {
      const td = make('td', v === null ? 'NULL' : v instanceof Uint8Array ? '(binary)' : String(v));
      if (v === null) td.className = 'ds-null';
      tr.append(td);
    }
    table.append(tr);
  }
  return table;
}

function updatePagerAndButtons() {
  const has = Boolean(activeResult);
  el('exportResCsv').disabled = !has;
  el('exportResJson').disabled = !has;
  el('toSheet').disabled = !activeResult?.rows.length;
  el('sqlToChart').disabled = !activeResult?.rows.length;
  if (!has) {
    el('resPager').hidden = true;
    return;
  }
  const start = activeResult.totalRows === 0 ? 0 : activeResult.offset + 1;
  const end = Math.min(activeResult.totalRows, activeResult.offset + activeResult.rows.length);
  el('resPager').hidden = activeResult.totalRows <= PAGE_SIZE;
  el('resPrev').disabled = activeResult.offset <= 0;
  el('resNext').disabled = activeResult.offset + PAGE_SIZE >= activeResult.totalRows;
  el('resPageInfo').textContent = `Rows ${start}–${end} of ${activeResult.totalRows}${activeResult.truncated ? '+' : ''}`;
}

function renderAllResults(allResults) {
  const nodes = allResults.map((r, i) => renderResultTable(r, i === allResults.length - 1));
  el('results').replaceChildren(...nodes);
  updatePagerAndButtons();
}

async function sortActiveResult(colIdx) {
  if (!activeResult || !sqlReady) return;
  const sameCol = activeResult.sortCol === colIdx;
  const nextDir = sameCol && activeResult.sortDir === 'asc' ? 'desc' : 'asc';
  try {
    const page = await sqlClient.page({
      resultIndex: activeResult.index,
      offset: 0,
      limit: PAGE_SIZE,
      sortCol: colIdx,
      sortDir: nextDir
    });
    activeResult = { ...page, sortCol: colIdx, sortDir: nextDir };
    renderAllResults([activeResult]);
  } catch (err) {
    say(`Could not sort result: ${err.message}`);
  }
}

async function turnResultPage(delta) {
  if (!activeResult || !sqlReady) return;
  const nextOffset = Math.max(0, activeResult.offset + delta * PAGE_SIZE);
  try {
    const page = await sqlClient.page({
      resultIndex: activeResult.index,
      offset: nextOffset,
      limit: PAGE_SIZE,
      sortCol: activeResult.sortCol,
      sortDir: activeResult.sortDir
    });
    activeResult = { ...page, sortCol: activeResult.sortCol, sortDir: activeResult.sortDir };
    renderAllResults([activeResult]);
  } catch (err) {
    say(`Could not load page: ${err.message}`);
  }
}
el('resPrev').onclick = () => turnResultPage(-1);
el('resNext').onclick = () => turnResultPage(1);

function pushHistory(sqlText) {
  const trimmed = sqlText.trim();
  if (!trimmed) return;
  queryHistory = [trimmed, ...queryHistory.filter((q) => q !== trimmed)].slice(0, 20);
  const sel = el('sqlHistory');
  sel.replaceChildren(new Option('Recent…', ''));
  queryHistory.forEach((q, i) => {
    const label = q.replace(/\s+/g, ' ').slice(0, 52);
    sel.add(new Option(label, i));
  });
}
el('sqlHistory').onchange = () => {
  const idx = el('sqlHistory').value;
  if (idx !== '') setSqlValue(queryHistory[Number(idx)]);
  el('sqlHistory').value = '';
};

async function runSql() {
  if (!sqlReady || sqlRunning) return;
  const area = el('sql');
  const hasSel = area.selectionStart !== area.selectionEnd;
  const source = (hasSel ? area.value.slice(area.selectionStart, area.selectionEnd) : area.value).trim();
  if (!source) return say('Type a SQL statement first.');

  closeAc();
  sqlRunning = true;
  el('run').disabled = true;
  el('cancelSql').hidden = !sqlClient.isWorker;
  say('Running SQL…');
  try {
    const res = await sqlClient.exec({ sql: source, pageSize: PAGE_SIZE });
    pushHistory(source);
    dbDirty = !res.inTransaction;
    applySchema(res.schema, res.inTransaction);
    const last = res.results.at(-1) ?? null;
    activeResult = last ? { ...last, offset: 0, sortCol: null, sortDir: 'asc' } : null;
    renderAllResults(res.results);

    if (activeResult) {
      try {
        const forChart = await sqlClient.page({ resultIndex: activeResult.index, offset: 0, limit: 1000 });
        chartSqlCache = { headers: forChart.columns, rows: forChart.rows };
      } catch {
        chartSqlCache = { headers: activeResult.columns, rows: activeResult.rows };
      }
      say(`${activeResult.totalRows} row(s) in ${res.elapsedMs} ms${hasSel ? ' (selection)' : ''}.`);
    } else {
      chartSqlCache = null;
      say(`Done in ${res.elapsedMs} ms. ${res.statements} statement(s) changed ${res.rowsModified} row(s).`);
    }
    if (!res.inTransaction) {
      const exp = await sqlClient.exportDb();
      if (exp.bytes) { lastBytes = exp.bytes; dbDirty = false; }
    }
  } catch (error) {
    if (error.message !== 'Cancelled') {
      activeResult = null;
      chartSqlCache = null;
      el('results').replaceChildren();
      updatePagerAndButtons();
      say(`SQL error: ${error.message}`);
    }
  } finally {
    sqlRunning = false;
    el('run').disabled = false;
    el('cancelSql').hidden = true;
    persist();
  }
}

el('run').onclick = runSql;
el('cancelSql').onclick = async () => {
  if (!sqlRunning || !sqlClient.isWorker) return;
  try {
    const res = await sqlClient.cancel(lastBytes);
    applySchema(res.schema, res.inTransaction);
    say('Query cancelled.');
  } catch (err) {
    say(`Could not cancel cleanly: ${err.message}`);
  } finally {
    sqlRunning = false;
    el('run').disabled = false;
    el('cancelSql').hidden = true;
  }
};

el('fkToggle').onclick = async () => {
  if (!sqlReady) return;
  const next = !schemaState.foreignKeysEnabled;
  const res = await sqlClient.setForeignKeys({ enabled: next });
  schemaState.foreignKeysEnabled = res.foreignKeysEnabled;
  applySchema(schemaState, !el('txnBadge').hidden);
  say(`Foreign keys ${res.foreignKeysEnabled ? 'enabled' : 'disabled'}.`);
};

el('exportResCsv').onclick = async () => {
  if (!activeResult) return;
  const text = await sqlClient.exportResult({ resultIndex: activeResult.index, format: 'csv' });
  download('query-result.csv', text, 'text/csv;charset=utf-8');
};
el('exportResJson').onclick = async () => {
  if (!activeResult) return;
  const text = await sqlClient.exportResult({ resultIndex: activeResult.index, format: 'json' });
  download('query-result.json', text, 'application/json;charset=utf-8');
};

/* ── SQL Syntax Highlight & Autocomplete ── */
function syncSqlHighlight() {
  const sql = el('sql').value;
  const tokens = highlightSqlTokens(sql);
  const frag = document.createDocumentFragment();
  for (const tok of tokens) {
    if (tok.type === 'space' || tok.type === 'punct' || tok.type === 'ident') {
      frag.append(document.createTextNode(tok.text));
    } else {
      const span = document.createElement('span');
      span.className = `ds-tok-${tok.type}`;
      span.textContent = tok.text;
      frag.append(span);
    }
  }
  if (sql.endsWith('\n')) frag.append(document.createTextNode('\n'));
  const pre = el('sqlHighlight');
  pre.replaceChildren(frag);
  pre.scrollTop = el('sql').scrollTop;
  pre.scrollLeft = el('sql').scrollLeft;
}

function setSqlValue(text) {
  el('sql').value = text;
  syncSqlHighlight();
}

function closeAc() {
  el('sqlAc').hidden = true;
  acItems = [];
}

function computeAcCandidates(force = false) {
  const area = el('sql');
  const pos = area.selectionStart;
  const before = area.value.slice(0, pos);
  const m = /(?:([A-Za-z_]\w*)\.)?([A-Za-z_]\w*)$/.exec(before);
  if (!m) {
    if (before.endsWith('.')) {
      const tblMatch = /([A-Za-z_]\w*)\.$/.exec(before);
      if (tblMatch) return collectCandidates(tblMatch[1], '', before.length - pos + tblMatch[0].length, 0);
    }
    return null;
  }
  const [, tablePrefix, word] = m;
  if (!force && !tablePrefix && word.length < 2) return null;
  return collectCandidates(tablePrefix ?? null, word, word.length);
}

function collectCandidates(tableName, prefix, replaceLen) {
  const low = prefix.toLowerCase();
  const seen = new Set();
  const list = [];
  const push = (label, kind) => {
    const key = `${kind}:${label.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    list.push({ label, kind });
  };

  if (tableName) {
    const t = schemaState.tables.find((tb) => tb.name.toLowerCase() === tableName.toLowerCase());
    if (t) t.columns.forEach((c) => push(c.name, `${t.name}.${c.type || 'col'}`));
  } else {
    schemaState.tables.forEach((t) => {
      push(t.name, t.type);
      t.columns.forEach((c) => push(c.name, t.name));
    });
    SQL_KEYWORDS.forEach((k) => push(k, 'keyword'));
    SQL_FUNCTIONS.forEach((f) => push(`${f}()`, 'fn'));
  }

  const matched = list
    .filter((item) => !low || item.label.toLowerCase().includes(low))
    .sort((a, b) => {
      const aStart = a.label.toLowerCase().startsWith(low) ? 0 : 1;
      const bStart = b.label.toLowerCase().startsWith(low) ? 0 : 1;
      if (aStart !== bStart) return aStart - bStart;
      return a.label.localeCompare(b.label);
    })
    .slice(0, 10);

  if (!matched.length) return null;
  return { items: matched, replaceLen };
}

function renderAc(found) {
  if (!found) return closeAc();
  acItems = found.items;
  acIndex = 0;
  const ul = el('sqlAc');
  ul.replaceChildren(...acItems.map((item, idx) => {
    const li = make('li');
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(idx === 0));
    li.append(make('span', item.label), make('small', item.kind));
    li.onmousedown = (e) => {
      e.preventDefault();
      acceptAc(idx, found.replaceLen);
    };
    return li;
  }));
  ul.dataset.replaceLen = String(found.replaceLen);
  ul.hidden = false;
}

function acceptAc(index = acIndex, replaceLen = Number(el('sqlAc').dataset.replaceLen || 0)) {
  const item = acItems[index];
  if (!item) return;
  const area = el('sql');
  const pos = area.selectionStart;
  const start = pos - replaceLen;
  const text = item.label;
  area.value = area.value.slice(0, start) + text + area.value.slice(pos);
  const nextCaret = item.kind === 'fn' ? start + text.length - 1 : start + text.length;
  area.setSelectionRange(nextCaret, nextCaret);
  syncSqlHighlight();
  closeAc();
}

el('sql').addEventListener('input', () => {
  syncSqlHighlight();
  renderAc(computeAcCandidates(false));
});
el('sql').addEventListener('scroll', () => {
  el('sqlHighlight').scrollTop = el('sql').scrollTop;
  el('sqlHighlight').scrollLeft = el('sql').scrollLeft;
});
el('sql').addEventListener('blur', () => setTimeout(closeAc, 120));
el('sql').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    runSql();
    return;
  }
  if (event.key === ' ' && event.ctrlKey) {
    event.preventDefault();
    renderAc(computeAcCandidates(true));
    return;
  }
  if (el('sqlAc').hidden) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    acIndex = (acIndex + 1) % acItems.length;
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    acIndex = (acIndex - 1 + acItems.length) % acItems.length;
  } else if (event.key === 'Tab' || event.key === 'Enter') {
    event.preventDefault();
    acceptAc(acIndex);
    return;
  } else if (event.key === 'Escape') {
    event.preventDefault();
    closeAc();
    return;
  } else {
    return;
  }
  Array.from(el('sqlAc').children).forEach((li, i) => li.setAttribute('aria-selected', String(i === acIndex)));
});

const EXAMPLES = [
  ['Every record', 'SELECT * FROM inventory;'],
  ['Filter and sort', 'SELECT item, qty FROM inventory\nWHERE qty < 5\nORDER BY qty;'],
  ['Join two tables', 'SELECT item, qty, name AS supplier\nFROM inventory\nINNER JOIN suppliers USING (supplier_id);'],
  ['Totals by group', 'SELECT name, SUM(qty * price) AS value\nFROM inventory INNER JOIN suppliers USING (supplier_id)\nGROUP BY name\nORDER BY value DESC;'],
  ['Add a record', "INSERT INTO inventory (item, qty, price, supplier_id)\nVALUES ('Gripper', 2, 8.25, 1);\nSELECT * FROM inventory;"],
  ['Change a record', "UPDATE inventory SET qty = qty + 1 WHERE item = 'Motor';\nSELECT * FROM inventory;"],
  ['Create a table', 'CREATE TABLE loans (\n  id INTEGER PRIMARY KEY,\n  borrower TEXT NOT NULL,\n  item_id INTEGER REFERENCES inventory(id)\n);'],
  ['Explain the plan', 'EXPLAIN QUERY PLAN\nSELECT * FROM inventory WHERE id = 3;']
];
EXAMPLES.forEach(([label], i) => el('examples').add(new Option(label, i)));
el('examples').onchange = () => {
  if (el('examples').value !== '') setSqlValue(EXAMPLES[el('examples').value][1]);
  el('examples').value = '';
};

const hasTable = (name) => schemaState.tables.some((t) => t.name.toLowerCase() === name.toLowerCase());

el('sample').onclick = async () => {
  if (!sqlReady) return;
  if (['inventory', 'suppliers'].some(hasTable) && !confirm('Replace your inventory and suppliers tables with the sample?')) return;
  setSqlValue(`DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS suppliers;
CREATE TABLE suppliers (supplier_id INTEGER PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO suppliers VALUES (1,'Gear Works'),(2,'Circuit Co.'),(3,'Wire Lab');
CREATE TABLE inventory (
  id INTEGER PRIMARY KEY,
  item TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price REAL NOT NULL,
  supplier_id INTEGER REFERENCES suppliers(supplier_id)
);
INSERT INTO inventory (item, qty, price, supplier_id) VALUES
  ('Motor',4,3.5,1),('Wheel',12,1.25,1),('Sensor',3,4.75,2),('Switch',5,0.8,2),('Cable',9,1.5,3),('Chassis',6,6,1);`);
  await runSql();
  setSqlValue(EXAMPLES[2][1]);
  await runSql();
};

el('toTable').onclick = async () => {
  if (!sqlReady) return say('The database is still loading.');
  let spec;
  try {
    spec = sheetToTable(sheet().name, sheet().cells, currentValues());
    if (hasTable(spec.table) && !confirm(`Replace the table "${spec.table}" with this sheet?`)) return;
    const res = await sqlClient.importTable(spec);
    dbDirty = !res.inTransaction;
    applySchema(res.schema, res.inTransaction);
  } catch (error) {
    return say(`Could not make the table: ${error.message}`);
  }
  showTab('data');
  setSqlValue(`SELECT * FROM ${quoteName(spec.table)};`);
  await runSql();
  say(`Table "${spec.table}" now holds ${spec.rows.length} record(s).`);
};

el('toSheet').onclick = () => {
  if (!activeResult) return;
  const rows = [activeResult.columns, ...activeResult.rows.map((r) => r.map((v) => (v instanceof Uint8Array ? '' : v)))];
  const cells = rowsToCells(rows);
  for (const [id, raw] of Object.entries(cells)) if (raw.startsWith('=')) cells[id] = `="${raw.replaceAll('"', '""')}"`;
  if (!addSheet('Result', cells)) return;
  showTab('sheet');
  const cut = rows.length > MAX_ROWS || activeResult.columns.length > MAX_COLS;
  say(cut ? `Copied the first ${MAX_ROWS - 1} rows and ${MAX_COLS} columns.` : 'Result copied into a new sheet.');
};

el('dbDownload').onclick = async () => {
  if (!sqlReady) return;
  const exp = await sqlClient.exportDb();
  if (!exp.bytes) return say('Finish your transaction with COMMIT or ROLLBACK first.');
  download('database.sqlite', exp.bytes, 'application/vnd.sqlite3');
};

async function openDatabase(bytes) {
  const res = await sqlClient.open({ bytes: bytes ?? null });
  lastBytes = bytes ?? null;
  dbDirty = false;
  activeResult = null;
  chartSqlCache = null;
  el('results').replaceChildren();
  updatePagerAndButtons();
  applySchema(res.schema, res.inTransaction);
}

/* ── Chart View ── */
function getChartSourceData(sourceId) {
  if (sourceId === 'sql' && chartSqlCache) return chartSqlCache;
  const allRows = sheetRows(sheet().cells, currentValues());
  if (!allRows.length) return { headers: [], rows: [] };
  if (sourceId === 'selection') {
    const b = getBounds();
    const headerRow = allRows[0] ?? [];
    const headers = [];
    for (let c = b.c1; c <= b.c2; c++) {
      headers.push(formatValue(headerRow[c] ?? colName(c)));
    }
    const rStart = Math.max(1, b.r1);
    const rows = [];
    for (let r = rStart; r <= b.r2; r++) {
      if (!allRows[r]) continue;
      const slice = [];
      for (let c = b.c1; c <= b.c2; c++) slice.push(allRows[r][c] ?? '');
      if (slice.some((v) => v !== '')) rows.push(slice);
    }
    return { headers, rows };
  }
  const [header, ...body] = allRows;
  return {
    headers: header.map((h, i) => formatValue(h) || colName(i)),
    rows: body.filter((r) => r.some((v) => v !== ''))
  };
}

function populateChartControls(preferredSource = null) {
  const srcSel = el('chartSource');
  const prevSrc = preferredSource || srcSel.value || 'sheet';
  const opts = [new Option(`Sheet: ${sheet().name}`, 'sheet')];
  const b = getBounds();
  if (b.c2 > b.c1 && b.r2 > b.r1) opts.push(new Option('Selected range', 'selection'));
  if (chartSqlCache?.rows.length) opts.push(new Option('Last SQL result', 'sql'));
  srcSel.replaceChildren(...opts);
  srcSel.value = opts.some((o) => o.value === prevSrc) ? prevSrc : 'sheet';

  const data = getChartSourceData(srcSel.value);
  const info = extractChartDataset(data.headers, data.rows);
  const prevX = el('chartX').value;
  const prevY = el('chartY').value;
  el('chartX').replaceChildren(...info.columns.map((c) => new Option(c.name, c.index)));
  el('chartY').replaceChildren(...info.columns.map((c) => new Option(c.name, c.index)));

  if (info.columns.length) {
    const textCol = info.columns.find((c) => !c.isNumeric) ?? info.columns[0];
    const numCol = info.columns.find((c) => c.isNumeric && c.index !== textCol.index) ?? info.columns.find((c) => c.isNumeric) ?? info.columns[Math.min(1, info.columns.length - 1)];
    el('chartX').value = info.columns.some((c) => String(c.index) === prevX) ? prevX : String(textCol.index);
    el('chartY').value = info.columns.some((c) => String(c.index) === prevY) ? prevY : String(numCol.index);
  }
}

function renderChartTab(preferredSource = null) {
  populateChartControls(preferredSource);
  const data = getChartSourceData(el('chartSource').value);
  const type = el('chartType').value;
  el('chartX').parentElement.hidden = type === 'histogram';
  const xCol = Number(el('chartX').value) || 0;
  const yCol = Number(el('chartY').value) || 0;
  const title = el('chartTitle').value.trim();

  const out = renderChartSvg({
    type,
    title,
    headers: data.headers,
    rows: data.rows,
    xCol,
    yCol,
    showTrendline: true
  });

  const canvas = el('chartCanvas');
  el('chartTip').hidden = true;
  if (out.error) {
    const p = make('p', out.error);
    p.className = 'ds-chart-empty';
    canvas.replaceChildren(p);
    el('chartSvg').disabled = el('chartPng').disabled = true;
    say(out.error);
  } else {
    canvas.innerHTML = out.svg;
    el('chartSvg').disabled = el('chartPng').disabled = false;
    say(out.summary);
  }
}

el('chartStage').addEventListener('pointermove', (event) => {
  const tipTarget = event.target.closest?.('[data-tip]');
  const tipEl = el('chartTip');
  if (!tipTarget) { tipEl.hidden = true; return; }
  const rect = el('chartStage').getBoundingClientRect();
  tipEl.textContent = tipTarget.getAttribute('data-tip');
  tipEl.hidden = false;
  const left = Math.min(rect.width - 140, Math.max(8, event.clientX - rect.left + 10));
  const top = Math.max(8, event.clientY - rect.top - 32);
  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top}px`;
});
el('chartStage').addEventListener('pointerleave', () => { el('chartTip').hidden = true; });

['chartSource', 'chartType', 'chartX', 'chartY', 'chartTitle'].forEach((id) => {
  el(id).addEventListener('change', () => renderChartTab(el('chartSource').value));
});
el('chartTitle').addEventListener('input', () => renderChartTab(el('chartSource').value));

function standaloneSvgMarkup() {
  const svgNode = el('chartCanvas').querySelector('svg');
  if (!svgNode) return null;
  const clone = svgNode.cloneNode(true);
  const style = getComputedStyle(el('studio'));
  const fg = style.color || '#111827';
  const bg = getComputedStyle(el('chartStage')).backgroundColor || style.backgroundColor || '#ffffff';
  clone.setAttribute('style', `color:${fg};background:${bg};font-family:system-ui,sans-serif;`);
  return { markup: new XMLSerializer().serializeToString(clone), bg };
}

el('chartSvg').onclick = () => {
  const pkg = standaloneSvgMarkup();
  if (!pkg) return;
  download(`${fileName(el('chartTitle').value || sheet().name)}-chart.svg`, pkg.markup, 'image/svg+xml;charset=utf-8');
};

el('chartPng').onclick = () => {
  const pkg = standaloneSvgMarkup();
  if (!pkg) return;
  const url = URL.createObjectURL(new Blob([pkg.markup], { type: 'image/svg+xml;charset=utf-8' }));
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1520;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = pkg.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) => {
      if (blob) download(`${fileName(el('chartTitle').value || sheet().name)}-chart.png`, blob, 'image/png');
    }, 'image/png');
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
};

el('sheetToChart').onclick = () => {
  const b = getBounds();
  showTab('chart', b.c2 > b.c1 && b.r2 > b.r1 ? 'selection' : 'sheet');
};
el('sqlToChart').onclick = () => showTab('chart', 'sql');

/* ── Project files ── */
function validProject(data) {
  if (!data || !Array.isArray(data.sheets) || !data.sheets.length) return null;
  const sheets = data.sheets.slice(0, 20).map((s, i) => {
    const cells = {};
    for (const [id, raw] of Object.entries(s?.cells ?? {})) if (parseCellId(id)) cells[id] = String(raw).slice(0, 2000);
    const size = (value, fallback, max) => Math.min(max, Math.max(1, Math.trunc(Number(value)) || fallback));
    return {
      example: templates.find(t => t.name === s?.example)?.name,
      name: String(s?.name ?? `Sheet${i + 1}`).slice(0, 30),
      cells,
      rows: size(s?.rows, 20, MAX_ROWS),
      cols: size(s?.cols, 8, MAX_COLS)
    };
  });
  return { sheets, current: Math.min(sheets.length - 1, Math.max(0, Math.trunc(Number(data.current)) || 0)) };
}

const toBase64 = (bytes) => {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
};
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

el('save').onclick = async () => {
  let bytes = lastBytes;
  if (sqlReady) {
    const exp = await sqlClient.exportDb();
    if (exp.inTransaction) return say('Finish your transaction with COMMIT or ROLLBACK first.');
    bytes = exp.bytes ?? lastBytes;
  }
  const file = { type: 'classroomos-data-studio', version: 1, ...project, database: bytes ? toBase64(bytes) : null };
  download('project.datastudio.json', JSON.stringify(file), 'application/json');
};

el('open').onchange = async () => {
  const file = el('open').files[0];
  el('open').value = '';
  if (!file) return;
  if (file.size > 10e6) return say('That file is over 10 MB, too large for this studio.');
  try {
    if (/\.(csv|tsv)$/i.test(file.name)) {
      const rows = parseCsv(await file.text(), /\.tsv$/i.test(file.name) ? '\t' : ',');
      if (!addSheet(file.name.replace(/\.[^.]+$/, '').slice(0, 30), rowsToCells(rows))) return;
      showTab('sheet');
      const cut = rows.length > MAX_ROWS || rows.some((r) => r.length > MAX_COLS);
      say(cut ? `Opened the first ${MAX_ROWS} rows and ${MAX_COLS} columns of ${file.name}.` : `Opened ${file.name}.`);
    } else if (/\.json$/i.test(file.name)) {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data)) {
        const rows = jsonDatasetToRows(data);
        if (!addSheet(file.name.replace(/\.[^.]+$/, '').slice(0, 30), rowsToCells(rows))) return;
        showTab('sheet');
        say(`Imported ${rows.length - 1} JSON record(s) from ${file.name}.`);
      } else {
        const next = data?.type === 'classroomos-data-studio' && validProject(data);
        if (!next) throw new Error('not a Data Studio project or JSON array');
        if (!confirm('Replace your current work with this project?')) return;
        if (sqlReady) await openDatabase(data.database ? fromBase64(data.database) : null);
        pushUndo();
        project = next;
        selected = anchor = rangeEnd = 'A1';
        renderSheetList();
        renderGrid();
        persist();
        say(`Opened ${file.name}.`);
      }
    } else {
      if (!sqlReady) throw new Error('the database is still loading');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!confirm('Replace your current database with this file?')) return;
      await openDatabase(bytes);
      showTab('data');
      persist();
      say(`Opened ${file.name}.`);
    }
  } catch (error) {
    say(`Could not open ${file.name}: ${error.message}`);
  }
};

el('new').onclick = async () => {
  if (!confirm('Start over? Your sheets and tables in this browser will be erased. Save project first to keep them.')) return;
  project = starter();
  undoStack = [];
  redoStack = [];
  updateUndoButtons();
  selected = anchor = rangeEnd = 'A1';
  if (sqlReady) await openDatabase(null);
  setSqlValue('');
  renderSheetList();
  renderGrid();
  persist();
  say('New project.');
};

let analysisSource, analysisData, analysisResult, sort = -1, direction = 1;
function openAnalysis(reset = false) {
  const rows = sheetRows(sheet().cells, currentValues());
  const names = (rows[0] || []).map((v,i) => formatValue(v) || colName(i));
  if (reset || analysisSource !== sheet() || JSON.stringify(names) !== JSON.stringify(analysisData?.[0])) {
    analysisSource = sheet();
    for (const id of ['field','groupField','metric']) {
      const options = names.map((name,i) => new Option(colName(i) + ' · ' + name, i));
      if (id === 'groupField') options.unshift(new Option('All records', -1));
      el(id).replaceChildren(...options);
    }
    el('metric').selectedIndex = Math.min(1,names.length-1);
    el('criterion').value = '';
    el('condition').value = 'contains';
    el('aggregate').value = 'count';
    sort = -1;
  }
  analysisData = [names,...rows.slice(1)];
  el('analysisName').textContent = sheet().name;
  drawAnalysis();
}
function drawAnalysis() {
  const group = Number(el('groupField').value || -1);
  const op = el('condition').value, method = el('aggregate').value;
  el('criterion').disabled = ['blank','filled'].includes(op);
  el('aggregate').disabled = group < 0;
  el('metric').disabled = group < 0 || method === 'count';
  const {headers,body,matched,total} = analyze(analysisData, {
    group, op, method, field:Number(el('field').value), metric:Number(el('metric').value),
    query:el('criterion').value, sort, direction
  });
  analysisResult = [headers,...body];
  el('analysisCount').textContent = total ? matched + ' of ' + total + ' records' +
    (group >= 0 ? ' · ' + body.length + ' groups' : '') : 'Add headings and data on the Spreadsheet tab.';
  el('analysisCsv').disabled = !matched;
  el('analysisCopy').disabled = !matched || project.sheets.length >= 20;
  const head = make('thead'), row = head.insertRow(), tbody = make('tbody');
  headers.forEach((name,i) => {
    const th = make('th'), button = make('button', name + (sort === i ? direction === 1 ? ' ▲' : ' ▼' : ' ↕'));
    th.scope = 'col';
    if (sort === i) th.setAttribute('aria-sort',direction === 1 ? 'ascending' : 'descending');
    button.type = 'button';
    button.onclick = () => {
      direction = sort === i ? -direction : 1;
      sort = i;
      drawAnalysis();
      el('analysisRows').querySelectorAll('button')[i].focus({preventScroll:true});
    };
    th.append(button);
    row.append(th);
  });
  for (const record of body) {
    const tr = tbody.insertRow();
    for (const value of record) {
      const td = tr.insertCell();
      td.textContent = formatValue(value);
      if (typeof value === 'number') td.className = 'ds-number';
    }
  }
  el('analysisRows').replaceChildren(head,tbody);
  el('analysisRows').parentElement.scrollTop = 0;
}
el('analysisView').oninput = event => {
  if (event.target.id === 'groupField') sort = -1;
  drawAnalysis();
};
el('resetAnalysis').onclick = () => openAnalysis(true);
el('analysisCsv').onclick = () => download(fileName(sheet().name)+'-results.csv',toCsv(analysisResult),'text/csv;charset=utf-8');
el('analysisCopy').onclick = () => {
  const cells = rowsToCells(analysisResult);
  // Keep a calculated string beginning with "=" literal in the new sheet.
  for (const [id,value] of Object.entries(cells)) {
    if (value.startsWith('=')) cells[id] = '="' + value.replaceAll('"','""') + '"';
  }
  if (!addSheet('Analysis', cells)) return;
  showTab('sheet');
  say('Copied results as a snapshot. Choose Chart to visualize this sheet.');
};
el('tabAnalyze').onclick = () => showTab('analysis');

function showTab(mode, chartSource = null) {
  const tab = mode === true ? 'sheet' : mode === false ? 'data' : mode;
  el('analysisView').hidden = tab !== 'analysis';
  el('tabAnalyze').setAttribute('aria-pressed', String(tab === 'analysis'));
  if (tab === 'analysis') openAnalysis();
  el('sheetView').hidden = tab !== 'sheet';
  el('dataView').hidden = tab !== 'data';
  el('chartView').hidden = tab !== 'chart';
  el('tabSheet').setAttribute('aria-pressed', String(tab === 'sheet'));
  el('tabData').setAttribute('aria-pressed', String(tab === 'data'));
  el('tabChart').setAttribute('aria-pressed', String(tab === 'chart'));
  if (tab === 'sheet') drawPreview();
  if (tab === 'chart') renderChartTab(chartSource);
  else if (tab === 'data') syncSqlHighlight();
  updateSelectionStats();
}
el('tabSheet').onclick = () => showTab('sheet');
el('tabData').onclick = () => showTab('data');
el('tabChart').onclick = () => showTab('chart');

async function start() {
  let saved = null;
  try { saved = await store.run('readonly', (s) => s.get('last')); } catch { /* private window */ }
  project = validProject(saved?.project) ?? project;
  renderSheetList();
  renderGrid();
  syncSqlHighlight();
  updateUndoButtons();

  const wasmBase = new URL('../../vendor/sqljs/', import.meta.url).href;
  try {
    sqlClient = location.protocol === 'file:' ? createMainThreadClient() : createWorkerClient(wasmBase);
    await sqlClient.init(wasmBase);
  } catch {
    try {
      sqlClient = createMainThreadClient();
      await sqlClient.init(wasmBase);
    } catch {
      sqlClient = null;
    }
  }

  if (!sqlClient) {
    el('run').disabled = el('sample').disabled = el('dbDownload').disabled = el('fkToggle').disabled = true;
    say('The database engine did not load. The spreadsheet still works; reload to try again.');
    return;
  }

  sqlReady = true;
  try { await openDatabase(saved?.database); }
  catch { await openDatabase(null); }
  say(`Ready (${sqlClient.isWorker ? 'background worker' : 'direct'}). Your work saves in this browser as you type.`);
}
const currentExample = () => templates.find(t => t.name === sheet().example);
let pendingPlot = false;
function configurePlot() {
  const example = currentExample();
  const source = el('datasetSource');
  source.hidden = !example?.url;
  if (example?.url) {
    source.href = example.url;
    source.textContent = 'Original data · ' + example.source + ' ↗';
  }
  pendingPlot = true;
  el('insight').hidden = !example || !!example.group;
  el('split').setAttribute('aria-pressed', String(!el('insight').hidden));
  el('promptText').textContent = example?.hint || 'Edit the sheet to update the chart. Choose Edit chart to change the axes.';
}

function drawPreview() {
  if (pendingPlot) {
    const example = currentExample();
    el('chartType').value = example?.type || 'bar';
    el('chartTitle').value = '';
    el('chartX').replaceChildren();
    el('chartY').replaceChildren();
    populateChartControls('sheet');
    if (example && el('chartY').options.length > example.yCol) {
      el('chartX').value = example.xCol;
      el('chartY').value = example.yCol;
    }
    pendingPlot = false;
  }
  if (el('sheetView').hidden || el('insight').hidden) return;
  const data = getChartSourceData('sheet');
  const yCol = Number(el('chartY').value);
  el('measure').textContent = el('chartTitle').value || data.headers[yCol] || 'Live chart';
  const plot = renderChartSvg({ ...data, type: el('chartType').value,
    xCol: Number(el('chartX').value), yCol, width: 460, height: 224, showTrendline: true });
  if (plot.error) el('miniPlot').textContent = plot.error;
  else el('miniPlot').innerHTML = plot.svg;
}
el('split').onclick = () => {
  el('insight').hidden = !el('insight').hidden;
  el('split').setAttribute('aria-pressed', String(!el('insight').hidden));
  drawPreview();
};
el('editPlot').onclick = () => showTab('chart', 'sheet');

function loadExample(t) {
  el('gallery').close();
  if (!addSheet(t.name, rowsToCells(t.rows), t.name)) return;
  showTab(t.group ? 'analysis' : 'sheet');
  if (t.group) {
    el('groupField').value = t.group[0];
    el('aggregate').value = t.group[1];
    el('metric').value = t.yCol;
    drawAnalysis();
  }
  say(t.group ? t.hint : 'Sample added. Edit a cell to update the chart.');
}
function filterGallery(kind) {
  el('realData').setAttribute('aria-pressed', String(kind === 'real'));
  el('practiceData').setAttribute('aria-pressed', String(kind === 'practice'));
  for (const card of el('dsExamples').children) card.hidden = card.dataset.kind !== kind;
  el('gallery').scrollTop = 0;
}
el('realData').onclick = () => filterGallery('real');
el('practiceData').onclick = () => filterGallery('practice');
el('templates').onclick = () => {
  if (!el('dsExamples').childElementCount) {
    for (const t of templates) {
      const card = make('button');
      card.type = 'button';
      card.dataset.kind = t.source ? 'real' : 'practice';
      const [headers,...rows] = sheetRows(rowsToCells(t.rows));
      const plot = make('div');
      plot.setAttribute('aria-hidden','true');
      plot.innerHTML = renderChartSvg({ ...t, headers, rows, width: 400, height: 180 }).svg;
      card.append(make('small', t.group ? 'Analyze · ' + t.group[1] : 'Live · ' + t.type),
        make('strong',t.name), plot, make('span',t.hint));
      if (t.source) card.append(make('span', t.source));
      card.onclick = () => loadExample(t);
      el('dsExamples').append(card);
    }
  }
  filterGallery('real');
  el('gallery').showModal();
};
start();
