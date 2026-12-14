import { tutor } from '../office/tutor.mjs';
import { getFile, listFiles, migrateStudio, newId, putFile } from '../office/store.mjs';
import {createQueryTabs, planSql, schemaLinks, draftUpdate} from './data-studio-queries.mjs';
import {sheetView, displayValue, rowOrder, formulaHelp} from './data-studio-sheet.mjs';
import { templates } from './data-studio-templates.mjs';
import { analyze, profileColumn } from './data-studio-analysis.mjs';
import {
  MAX_COLS, MAX_ROWS, cellId, colName, parseCellId, computeSheet, computeWorkbook, formatValue, isError, shiftFormula,
  insertRow, deleteRow, insertCol, deleteCol, sortSheetRows, selectionStats,
  parseCsv, toCsv, toTsv, jsonDatasetToRows, checkSheetSize, rowsToCells, sheetRows, sheetToTable, quoteName,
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

let acItems = [];
let acIndex = 0;

const sheet = () => project.sheets[project.current];
const currentValues = () => workbookValues[project.current] ?? new Map();

/* ── Saving in this browser ── */
let studioFile, saveTimer, saving = Promise.resolve();
const titleInput = el('bookTitle');
const lastBook = 'classroomos:office:last-book';
function persist() {
  if (!studioFile) return;
  el('bookState').textContent = 'Saving…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushStudio, 400);
}
function flushStudio() {
  if (!saveTimer) return saving;
  clearTimeout(saveTimer);
  saveTimer = null;
  saving = saving.then(async () => {
    if (sqlReady && dbDirty && !sqlRunning) {
      try {
        const exported = await sqlClient.exportDb();
        if (exported.bytes) {
          lastBytes = exported.bytes;
          dbDirty = false;
        }
      } catch { throw new Error('Database export failed'); }
    }
    studioFile.title = titleInput.value.trim() || 'Untitled workbook';
    studioFile.updated = Date.now();
    studioFile.data = { project, queries:queries.snapshot(), database:lastBytes };
    await putFile(studioFile);
    localStorage.setItem(lastBook, studioFile.id);
    if (!saveTimer) el('bookState').textContent = dbDirty || !el('txnBadge').hidden ? 'SQL pending' : 'Saved';
    return true;
  }).catch(() => {
    el('bookState').textContent = 'Not saved';
    say('Autosave failed. Use Save project before leaving.');
    return false;
  });
  return saving;
}
titleInput.addEventListener('input', persist);
window.addEventListener('pagehide', flushStudio);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushStudio(); });
async function canLeaveStudio() {
  if (sqlRunning || !el('txnBadge').hidden) {
    say('Finish the SQL operation with COMMIT or ROLLBACK before switching files.');
    return false;
  }
  if (await flushStudio() === false || dbDirty) {
    say('Could not autosave. Download with Save project before leaving.');
    return false;
  }
  return true;
}
document.addEventListener('office:leave', event => event.detail.wait(canLeaveStudio()));

/* ── Undo / Redo ── */
function cloneProject(src) {
  return {
    current: src.current,
    sheets: src.sheets.map((s) => ({
      view: sheetView(s.view,s.cols),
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

// Single-cell edits retain one old value. Structural changes retain a workbook.
function cellChange(id) {
  return { current: project.current, id, raw: sheet().cells[id] };
}

function restoreChange(from, to, message) {
  if (editing) finishEdit(true);
  if (!from.length) return;
  const change = from.pop();
  if (change.view) {
    project.current = change.current;
    to.push(viewChange());
    sheet().view = change.view;
  } else if (change.id) {
    project.current = change.current;
    to.push(cellChange(change.id));
    if (change.raw === undefined) delete sheet().cells[change.id];
    else sheet().cells[change.id] = change.raw;
    selected = change.id;
  } else {
    to.push(project);
    project = change;
  }
  updateUndoButtons();
  anchor = rangeEnd = selected;
  renderSheetList();
  renderGrid();
  inputs.get(selected)?.focus();
  persist();
  say(message);
}

function undo() { restoreChange(undoStack, redoStack, 'Undid last change.'); }
function redo() { restoreChange(redoStack, undoStack, 'Redid change.'); }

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
    const st = selectionStats(currentValues(), b, positions);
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

const gridEl = el('grid');
const viewport = gridEl.parentElement;
const mountedRows = new Map();
let rowHeight = 29;
let printing = false;

let order = [], positions = new Map(), menuColumn = 0;
const filtered = () => sheet().view.columns.some(c => c.op);
function rebuildOrder() {
  order = rowOrder(sheet(),currentValues());
  positions = new Map(order.map((r,i) => [r,i]));
  const clear = el('clearFilters');
  clear.hidden = !filtered();
  el('csv').textContent = filtered() ? 'Filtered CSV' : 'Export CSV';
  clear.textContent = order.length - 1 + ' shown · Clear filters';
  if ([selected,anchor,rangeEnd].some(id => !positions.has(parseCellId(id)?.row) || parseCellId(id).col >= sheet().cols)) selected = anchor = rangeEnd = 'A1';
}
function viewChange() {
  return {current: project.current, view:sheetView(sheet().view,sheet().cols)};
}
function changeView(update) {
  pushUndo(viewChange());
  update(sheet().view);
  renderGrid();
  persist();
}
function sizeColumns() {
  const columns = sheet().view.columns;
  const widths = columns.map(c => c.width);
  gridEl.style.width = (54 + widths.reduce((sum,w) => sum+w,0)) + 'px';
  gridEl.style.minWidth = '0';
  gridEl.style.setProperty('--first-w',widths[0]+'px');
  const head = gridEl.firstChild;
  widths.forEach((w,i) => head.cells[i+1].style.width = w+'px');
  gridEl.style.setProperty('--head-h',(head.getBoundingClientRect().height || 32)+'px');
}
function columnHeading(i) {
  const th = make('th');
  th.scope = 'col';
  const col = sheet().view.columns[i];
  const button = make('button',colName(i) + (col.op ? ' • ▾' : ' ▾'));
  button.type = 'button';
  button.classList.toggle('active',!!col.op);
  button.setAttribute('aria-label','Column '+colName(i)+' options');
  button.onclick = () => openColumn(i);
  const grip = make('span');
  grip.className = 'ds-resize';
  grip.title = 'Drag to resize · Double-click to fit';
  grip.onpointerdown = e => {
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    const original = col.width;
    grip.onpointermove = move => {
      col.width = Math.round(Math.max(76,Math.min(600,original + move.clientX - e.clientX)));
      sizeColumns();
    };
    grip.onlostpointercapture = () => {
      grip.onpointermove = null;
      const width = col.width;
      col.width = original;
      if (width !== original) { pushUndo(viewChange()); col.width = width; persist(); }
    };
  };
  grip.ondblclick = () => {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '15px monospace';
    let width = 76;
    for (const r of order) {
      const value = currentValues().get(cellId(i,r)) ?? '';
      width = Math.max(width, Math.ceil(ctx.measureText(displayValue(value,col.format)).width)+28);
      if (width >= 600) break;
    }
    changeView(v => v.columns[i].width = Math.min(600,width));
  };
  th.append(button,grip);
  return th;
}
function openColumn(i) {
  menuColumn = i;
  const col = sheet().view.columns[i];
  el('columnTitle').textContent = 'Column '+colName(i)+' · '+formatValue(currentValues().get(cellId(i,0)) ?? '');
  el('filterOp').value = col.op;
  el('filterOp').onchange();
  el('filterQuery').value = col.query;
  el('columnWidth').value = col.width;
  el('highlightAbove').value = col.highlight ?? '';
  el('columnDialog').showModal();
}
el('filterOp').onchange = () => {
  const op = el('filterOp').value, query = el('filterQuery');
  query.disabled = !op || op === 'blank' || op === 'filled';
  query.required = !query.disabled;
  query.type = ['gt','lt'].includes(op) ? 'number' : 'text';
  query.step = 'any';
};
el('columnForm').onsubmit = e => {
  e.preventDefault();
  el('columnDialog').close();
  changeView(v => Object.assign(v.columns[menuColumn],{
    width:Number(el('columnWidth').value), op:el('filterOp').value,
    query:el('filterQuery').value, highlight:el('highlightAbove').valueAsNumber
  }));
};
el('resetColumn').onclick = () => {
  el('columnDialog').close();
  changeView(v => v.columns[menuColumn] = sheetView(null,1).columns[0]);
};
el('cancelColumn').onclick = () => el('columnDialog').close();
el('clearFilters').onclick = () => changeView(v => v.columns.forEach(c => { c.op = ''; c.query = ''; }));
el('columnOptions').onclick = () => openColumn(parseCellId(selected).col);
el('columnFormat').onchange = () => changeView(v => {
  const b = getBounds();
  for (let i=b.c1; i<=b.c2; i++) v.columns[i].format = el('columnFormat').value;
});
el('freeze').onchange = () => changeView(v => {
  v.top = ['top','both'].includes(el('freeze').value);
  v.left = ['left','both'].includes(el('freeze').value);
});
formulaHelp(el('fx'),el('formulaHints'));

function renderGrid() {
  const view = sheet().view = sheetView(sheet().view,sheet().cols);
  gridEl.classList.toggle('freeze-top',view.top);
  gridEl.classList.toggle('freeze-left',view.left);
  el('freeze').value = view.top ? (view.left ? 'both' : 'top') : (view.left ? 'left' : '');
  const { rows, cols } = sheet();
  const at = parseCellId(selected);
  if (!at || at.row >= rows || at.col >= cols) selected = anchor = rangeEnd = 'A1';
  gridEl.style.setProperty('--columns', cols);
  gridEl.setAttribute('aria-rowcount', rows + 1);
  inputs.clear();
  mountedRows.clear();
  const head = make('tr');
  head.append(make('td'));
  for (let c = 0; c < cols; c++) head.append(columnHeading(c));
  const top = viewport.scrollTop;
  const left = viewport.scrollLeft;
  gridEl.replaceChildren(head);
  sizeColumns();
  recalculate();
  rebuildOrder();
  const target = positions.get(parseCellId(selected).row);
  const visible = viewport.clientHeight || 340;
  mountRows(target * rowHeight < top || target * rowHeight >= top + visible ? target * rowHeight : top);
  viewport.scrollLeft = left;
  markSelected();
  drawPreview();
  if (!el('chartView').hidden) renderChartTab();
  if (!el('analysisView').hidden) openAnalysis();
}

function paintRow(tr) {
  const values = currentValues();
  let blank = true;
  for (const input of tr.querySelectorAll('input')) {
    const id = input.dataset.cell;
    const value = values.get(id) ?? '';
    if (id !== editCellId) input.value = displayValue(value,sheet().view.columns[parseCellId(id).col].format);
    const limit = sheet().view.columns[parseCellId(id).col].highlight;
    input.parentElement.classList.toggle('ds-hot',limit !== null && typeof value === 'number' && value > limit);
    input.classList.toggle('ds-number', typeof value === 'number');
    input.classList.toggle('ds-error', isError(value));
    if (value !== '') blank = false;
  }
  tr.classList.toggle('ds-blank', blank);
}

function createGridRow(r) {
  const tr = make('tr');
  if (!r) tr.dataset.first = '';
  tr.setAttribute('aria-rowindex', r + 2);
  tr.append(Object.assign(make('th', r + 1), {scope:'row'}));
  for (let c = 0; c < sheet().cols; c++) {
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
  paintRow(tr);
  return tr;
}

// Keep the focused row attached so scrolling cannot discard an edit or keyboard focus.
function mountRows(top = viewport.scrollTop) {
  if (!gridEl.firstChild) return;
  const count = order.length;
  const start = printing ? 0 : Math.max(0, Math.min(count-1,Math.floor(top / rowHeight)) - 5);
  const end = printing ? count : Math.min(count, Math.ceil((top + (viewport.clientHeight || 340)) / rowHeight) + 5);
  const wanted = new Set();
  if (sheet().view.top) wanted.add(0);
  for (let r = start; r < end; r++) wanted.add(order[r]);
  const focused = parseCellId(document.activeElement?.dataset?.cell);
  if (focused && positions.has(focused.row) && gridEl.contains(document.activeElement)) wanted.add(focused.row);
  for (const [r,tr] of mountedRows) {
    if (wanted.has(r)) continue;
    tr.remove();
    mountedRows.delete(r);
    for (let c = 0; c < sheet().cols; c++) inputs.delete(cellId(c,r));
  }
  gridEl.querySelectorAll('.ds-gap').forEach(node => node.remove());
  let prev = gridEl.firstChild;
  let next = 0;
  function gap(until) {
    if (until <= next) return;
    const spacer = make('tr');
    spacer.className = 'ds-gap';
    spacer.setAttribute('aria-hidden','true');
    spacer.style.height = (until - next) * rowHeight + 'px';
    spacer.insertCell().colSpan = sheet().cols + 1;
    prev.after(spacer);
    prev = spacer;
  }
  for (const r of [...wanted].sort((a,b) => a-b)) {
    gap(positions.get(r));
    if (!mountedRows.has(r)) {
      const tr = createGridRow(r);
      mountedRows.set(r,tr);
      prev.after(tr);
    }
    prev = mountedRows.get(r);
    next = positions.get(r) + 1;
  }
  gap(count);
  const height = mountedRows.get(order[start])?.getBoundingClientRect().height;
  if (height && height !== rowHeight && !printing) {
    const adjusted = top / rowHeight * height;
    rowHeight = height;
    return mountRows(adjusted);
  }
  if (!printing && viewport.scrollTop !== top) viewport.scrollTop = top;
  paintSelection();
}

let scrollFrame;
function scheduleGrid() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null;
    if (!el('sheetView').hidden) mountRows();
  });
}
viewport.addEventListener('scroll', scheduleGrid, {passive:true});
new ResizeObserver(scheduleGrid).observe(viewport);
window.addEventListener('beforeprint', () => {
  if (!el('sheetView').hidden) { printing = true; mountRows(); }
});
window.addEventListener('afterprint', () => { printing = false; scheduleGrid(); });

let refreshTimer;
// A literal-only workbook has no dependent cells. Formula workbooks still
// use the shared evaluator so cross-sheet references and cycles stay correct.
let hasFormulas = true;
function recalculate(changedId) {
  clearTimeout(refreshTimer);
  refreshTimer = null;
  const raw = changedId && sheet().cells[changedId];
  if (changedId && !hasFormulas && !raw?.startsWith('=')) {
    if (raw === undefined) currentValues().delete(changedId);
    else currentValues().set(changedId, computeSheet({[changedId]:raw}).get(changedId));
    return;
  }
  workbookValues = computeWorkbook(project.sheets);
  hasFormulas = project.sheets.some(({cells}) => {
    for (const id in cells) if (cells[id].startsWith('=')) return true;
    return false;
  });
}

function refresh(changedId) {
  recalculate(changedId);
  if (filtered() && !editing && document.activeElement !== el('fx')) {
    rebuildOrder();
    mountRows(Math.min(viewport.scrollTop,Math.max(0,order.length*rowHeight - viewport.clientHeight)));
    markSelected();
  }
  for (const tr of mountedRows.values()) paintRow(tr);
  updateSelectionStats();
  drawPreview();
}

function paintSelection() {
  const b = getBounds();
  for (const [id,input] of inputs) {
    const {row,col} = parseCellId(id);
    input.parentElement.classList.toggle('ds-selected', id === selected);
    input.parentElement.classList.toggle('ds-in-range', row >= b.r1 && row <= b.r2 && col >= b.c1 && col <= b.c2);
  }
}

function markSelected() {
  paintSelection();
  const b = getBounds();
  el('formatColumn').textContent = colName(b.c1) + (b.c2 === b.c1 ? '' : '–'+colName(b.c2));
  el('columnFormat').value = sheet().view.columns[b.c1]?.format ?? 'general';
  el('cellName').textContent = anchor === rangeEnd ? selected : `${cellId(b.c1, b.r1)}:${cellId(b.c2, b.r2)}`;
  if (document.activeElement !== el('fx')) el('fx').value = sheet().cells[selected] ?? '';
  updateSelectionStats();
}

function setCell(id, raw) {
  if (raw === '') delete sheet().cells[id];
  else sheet().cells[id] = raw;
  clearTimeout(refreshTimer);
  if (editing || document.activeElement === el('fx')) refreshTimer = setTimeout(() => refresh(id), 100);
  else refresh(id);
  persist();
}

function selectCell(id, extend = false, focus = true) {
  const at = parseCellId(id);
  if (!at || at.row >= sheet().rows || at.col >= sheet().cols) return;
  if (editing && editCellId && editCellId !== id) finishEdit(true);
  if (!positions.has(at.row)) return;
  if (!inputs.has(id)) mountRows(positions.get(at.row) * rowHeight);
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
  pendingUndo = cellChange(id);
  editStartValue = sheet().cells[id] ?? '';
  editing = true;
  editCellId = id;
  if (!input.dataset.formulas) {
    formulaHelp(input,el('formulaHints'));
    input.dataset.formulas = 'true';
  }
  input.inputMode = 'text';
  input.classList.add('ds-editing');
  el('formulaHints').classList.add('above');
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
  el('formulaHints').hidden = true;
  el('formulaHints').classList.remove('above');
  if (input) {
    input.inputMode = 'none';
    input.classList.remove('ds-editing');
  }
  refresh(id);
  markSelected();
  persist();
}

function move(dCols, dRows, extend = false) {
  const base = parseCellId(extend ? rangeEnd : selected);
  if (!base) return;
  const nextCol = Math.max(0, Math.min(sheet().cols - 1, base.col + dCols));
  const nextRow = order[Math.max(0, Math.min(order.length - 1, positions.get(base.row) + dRows))];
  selectCell(cellId(nextCol, nextRow), extend, true);
}

function jumpEdge(dCols, dRows, extend = false) {
  const base = parseCellId(extend ? rangeEnd : selected);
  if (!base) return;
  const hasVal = (c, r) => {
    const v = sheet().cells[cellId(c, order[r])];
    return v !== undefined && v !== '';
  };
  let c = base.col, r = positions.get(base.row);
  const maxC = sheet().cols - 1, maxR = order.length - 1;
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
  selectCell(cellId(c, order[r]), extend, true);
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
  while (r1 < pos.row && !positions.has(r1)) r1++;
  while (r2 > pos.row && !positions.has(r2)) r2--;
  anchor = cellId(c1, r1);
  rangeEnd = cellId(c2, r2);
  selected = anchor;
  markSelected();
}

function clearSelectedRange() {
  const b = getBounds();
  let changed = false;
  for (let r = b.r1; r <= b.r2; r++) {
    if (!positions.has(r)) continue;
    for (let c = b.c1; c <= b.c2; c++) {
      if (sheet().cells[cellId(c, r)] !== undefined) { changed = true; break; }
    }
    if (changed) break;
  }
  if (!changed) return;
  pushUndo();
  for (let r = b.r1; r <= b.r2; r++) {
    if (!positions.has(r)) continue;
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
    if (!positions.has(r)) continue;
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
  const internal = internalClipboard && text === internalClipboard.tsv;
  let block;
  try {
    block = internal ? internalClipboard.rawRows : parseCsv(text, '\t');
    checkSheetSize(block, start);
  } catch (error) { return say(error.message); }
  if (!block.length) return;
  if (filtered() && block.length > 1) return say('Clear filters before pasting multiple rows to protect hidden records.');
  pushUndo();
  if (internal) {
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

// Wait for a tap to finish so panning a sheet doesn't move the selection.
let cellTap = null;
gridEl.addEventListener('pointerdown', (event) => {
  const id = event.target.dataset?.cell;
  if (!id) return;
  if (editing && editCellId === id) return;
  event.preventDefault();
  if (event.pointerType === 'touch') {
    cellTap = event.isPrimary ? { id, pointer:event.pointerId, x:event.clientX, y:event.clientY } : null;
    return;
  }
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
window.addEventListener('pointercancel', () => {
  dragging = false;
  cellTap = null;
});
window.addEventListener('pointerup', event => {
  dragging = false;
  if (!cellTap || event.pointerId !== cellTap.pointer) return;
  const { id, x, y } = cellTap;
  cellTap = null;
  if (Math.hypot(event.clientX - x, event.clientY - y) > 10) return;
  const alreadyFocused = document.activeElement === inputs.get(id);
  selectCell(id);
  if (alreadyFocused) startEditing(id);
});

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
  if (event.defaultPrevented || el('gallery').open || el('columnDialog').open || el('sheetView').hidden || editing) return;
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
  fxBeforeProject = cellChange(selected);
});
el('fx').addEventListener('input', () => {
  setCell(selected, el('fx').value);
});
el('fx').addEventListener('focusout', () => {
  if (refreshTimer || filtered()) refresh(selected);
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
  if (filtered()) return say('Clear filters before filling down to protect hidden records.');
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
  if ((action === 'insRow' || action === 'addRows') && sheet().rows === MAX_ROWS) return say('Sheet row limit reached.');
  if ((action === 'insCol' || action === 'addCol') && sheet().cols === MAX_COLS) return say('Sheet column limit reached.');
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
    sheet().view.columns.splice(pos.col,0,null);
    sheet().cells = insertCol(sheet().cells, pos.col);
    sheet().cols = Math.min(MAX_COLS, sheet().cols + 1);
  } else if (action === 'delCol') {
    sheet().view.columns.splice(pos.col,1);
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
  let rows = 20, cols = 8;
  for (const id of Object.keys(cells)) {
    const at = parseCellId(id);
    rows = Math.max(rows, at.row + 3);
    cols = Math.max(cols, at.col + 1);
  }
  project.sheets.push({
    name: unique,
    example,
    cells,
    rows: Math.min(MAX_ROWS, rows),
    cols: Math.min(MAX_COLS, cols)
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
  // Display rounding must never shorten numeric exports.
  const rows = sheetRows(sheet().cells, currentValues()).filter((_,i) => positions.has(i)).map(row =>
    row.map(value => typeof value === 'number' ? value : formatValue(value)));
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
        foreignKeys: fks.map((f) => ({ id:f[0], seq:f[1], table: f[2], from: f[3], to: f[4] })),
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
    async plan({ sql }) {
      // Prepare a single EXPLAIN statement without changing the cached result.
      const stmt = db.prepare(sql);
      try {
        const rows = [];
        while (stmt.step()) rows.push(stmt.get());
        return rows;
      } finally { stmt.free(); }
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
    plan: (p) => call('plan', p),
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
const queries = createQueryTabs({el,make,persist,show:setSqlValue,say});
const expanded = new Set();
function filterSchema() {
  const needle = el('schemaSearch').value.trim().toLowerCase();
  for (const li of el('tables').children) {
    if (!li.dataset.search) continue;
    li.hidden = !li.dataset.search.includes(needle);
    li.querySelector('details').open = needle ? !li.hidden : expanded.has(li.dataset.table);
  }
}
el('schemaSearch').oninput = filterSchema;
function detailsPanel(title) {
  el('dbHeading').textContent = title;
  const body = el('dbBody');
  body.replaceChildren();
  el('dbDetails').showModal();
  return body;
}
el('dbClose').onclick = () => el('dbDetails').close();
el('relationships').onclick = () => {
  const body = detailsPanel('Table relationships');
  const links = schemaLinks(schemaState.tables);
  if (!links.length) {
    body.append(make('p','No foreign keys declared. Load the robotics sample to explore how inventory connects to suppliers.'));
    return;
  }
  body.append(make('p','Follow each foreign key to the column it references. Open a JOIN to explore matching records.'));
  for (const {child,target,pairs,sql} of links) {
    const card = make('div');
    card.className = 'ds-relation';
    const source = make('div'), dest = make('div');
    source.append(make('strong',child));
    dest.append(make('strong',target));
    for (const [from,to] of pairs) {
      source.append(make('code',from));
      dest.append(make('code',to || 'Unknown key'));
    }
    const arrow = make('span','FK ⟶');
    const join = make('button',sql ? 'Open JOIN' : 'Missing key');
    join.disabled = !sql;
    join.onclick = () => {
      el('dbDetails').close();
      queries.open(sql,child+' + '+target);
      el('sql').focus();
    };
    card.append(source,arrow,dest,join);
    body.append(card);
  }
};
function sqlSelection() {
  const area = el('sql');
  return (area.value.slice(area.selectionStart,area.selectionEnd) || area.value).trim();
}
el('explainSql').onclick = async () => {
  if (!sqlReady || sqlRunning) return say('Wait for the database to be ready.');
  try {
    const source = sqlSelection();
    const steps = await sqlClient.plan({sql:planSql(source)});
    const body = detailsPanel('SQLite query plan');
    body.append(make('pre',source));
    const depths = new Map();
    for (const [id,parent,,detail] of steps) {
      const depth = (depths.get(parent) ?? -1)+1;
      depths.set(id,depth);
      const step = make('div');
      step.className = 'ds-plan-step';
      step.style.marginInlineStart = Math.min(6,depth)*16+'px';
      step.append(make('code',detail));
      const hint = /^SCAN /.test(detail) ? 'Walk through a table or index.' :
        /^SEARCH /.test(detail) ? 'Look up matching rows using a key or index.' :
        /TEMP B-TREE/.test(detail) ? 'Build temporary storage for sorting or grouping.' : '';
      if (hint) step.append(make('span',hint));
      body.append(step);
    }
    if (!steps.length) body.append(make('p','SQLite reported no table access steps.'));
    body.append(make('p','This plan describes the strategy SQLite chose. Run the query to measure elapsed time.'));
  } catch (error) { say('Cannot explain: '+error.message); }
};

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
      if (sqlRunning) return;
      queries.open(`SELECT * FROM ${quoteName(t.name)};`,t.name);
      return runSql();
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
    const fields = make('details');
    const summary = make('summary',t.columns.length+' columns · '+t.indexes.length+' indexes');
    fields.append(summary,colsWrap);
    for (const index of t.indexes) fields.append(make('div',(index.unique ? 'Unique index · ' : 'Index · ')+index.name));
    fields.open = expanded.has(t.name);
    fields.ontoggle = () => {
      if (!fields.isConnected || el('schemaSearch').value) return;
      if (fields.open) expanded.add(t.name);
      else expanded.delete(t.name);
    };
    li.dataset.table = t.name;
    li.dataset.search = [t.name,...t.columns.map(c=>c.name),...t.indexes.map(i=>i.name)].join(' ').toLowerCase();
    li.append(fields);

    if (t.sql) {
      const det = make('details');
      det.className = 'ds-ddl';
      det.append(make('summary', 'DDL'), make('pre', t.sql));
      fields.append(det);
    }
    return li;
  });
  el('tables').replaceChildren(...(items.length ? items : [make('li', 'No tables yet.')]));
  filterSchema();
}

let editableTable = null;
function editResult(table, columns, row) {
  const body = detailsPanel('Edit a record · '+table.name);
  const field = make('select'), value = make('input'), submit = make('button','Draft UPDATE');
  field.setAttribute('aria-label','Column to edit');
  value.setAttribute('aria-label','New value');
  for (const c of table.columns) {
    if (!c.pk && columns.includes(c.name) && !(row[columns.indexOf(c.name)] instanceof Uint8Array))
      field.add(new Option(c.name,c.name));
  }
  if (!field.options.length) return body.append(make('p','This record has no editable fields.'));
  const sql = make('pre');
  function preview() {
    try {
      sql.textContent = draftUpdate(table,columns,row,field.value,value.value);
      submit.disabled = false;
    } catch (error) {
      sql.textContent = error.message;
      submit.disabled = true;
    }
  }
  field.onchange = () => {
    value.value = row[columns.indexOf(field.value)] ?? '';
    preview();
  };
  field.onchange();
  value.oninput = preview;
  submit.onclick = () => {
    el('dbDetails').close();
    queries.open(sql.textContent,'Edit '+table.name);
    el('sql').focus();
  };
  const controls = make('div');
  controls.className = 'ds-row';
  controls.append(field,value);
  body.append(make('p','Review the SQL below. Only Run changes the database. The WHERE clause checks the key and original value.'),controls,sql,submit);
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
  const source = interactive && editableTable;
  if (source) head.append(make('th','Record'));
  table.append(head);
  for (const row of res.rows) {
    const tr = make('tr');
    for (const v of row) {
      const td = make('td', v === null ? 'NULL' : v instanceof Uint8Array ? '(binary)' : String(v));
      if (v === null) td.className = 'ds-null';
      tr.append(td);
    }
    if (source) {
      const edit = make('button','Edit');
      edit.onclick = () => editResult(source,res.columns,row);
      tr.insertCell().append(edit);
    }
    table.append(tr);
  }
  return table;
}

function updatePagerAndButtons() {
  const has = Boolean(activeResult);
  const incomplete = !has || activeResult.truncated || sqlRunning;
  el('exportResCsv').disabled = incomplete;
  el('exportResJson').disabled = incomplete;
  el('toSheet').disabled = incomplete || !activeResult.rows.length;
  el('sqlToChart').disabled = incomplete || !activeResult.rows.length;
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

async function runSql() {
  if (!sqlReady || sqlRunning) return;
  const area = el('sql');
  const hasSel = area.selectionStart !== area.selectionEnd;
  const source = sqlSelection();
  const origin = queries.active().name;
  queries.capture();
  if (!source) return say('Type a SQL statement first.');

  closeAc();
  sqlRunning = true;
  updatePagerAndButtons();
  el('run').disabled = true;
  el('cancelSql').hidden = !sqlClient.isWorker;
  say('Running SQL…');
  try {
    const res = await sqlClient.exec({ sql: source, pageSize: PAGE_SIZE });
    queries.remember(source);
    const metrics = [origin+(hasSel ? ' · selection' : ''), res.elapsedMs+' ms', res.statements+' statement(s)'];
    const output = res.results.at(-1);
    if (output) metrics.push(output.totalRows+(output.truncated ? '+' : '')+' rows');
    el('queryInfo').textContent = 'Last run · '+metrics.join(' · ');
    el('queryInfo').title = source;
    dbDirty = !res.inTransaction;
    applySchema(res.schema, res.inTransaction);
    const last = res.results.at(-1) ?? null;
    activeResult = last ? { ...last, offset: 0, sortCol: null, sortDir: 'asc' } : null;
    editableTable = schemaState.tables.find(t => t.type === 'table' && t.columns.some(c => c.pk)
      && source === `SELECT * FROM ${quoteName(t.name)};`);
    renderAllResults(res.results);

    chartSqlCache = null;
    if (activeResult) {
      say(activeResult.truncated
        ? `Preview only. More than ${activeResult.totalRows} rows. Filter or aggregate in SQL before copying, charting or exporting.`
        : `${activeResult.totalRows} row(s) in ${res.elapsedMs} ms${hasSel ? ' (selection)' : ''}.`);
    } else {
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
      el('queryInfo').textContent = origin+' · '+error.message;
      say(`SQL error: ${error.message}`);
    }
  } finally {
    sqlRunning = false;
    updatePagerAndButtons();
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
    activeResult = chartSqlCache = null;
    renderAllResults([]);
    el('queryInfo').textContent = 'Query cancelled.';
    say('Query cancelled.');
  } catch (err) {
    say(`Could not cancel cleanly: ${err.message}`);
  } finally {
    sqlRunning = false;
    updatePagerAndButtons();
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
  const lines = sql.split('\n').length;
  el('sqlLines').textContent = Array.from({length:lines},(_,i) => i+1).join('\n');
  el('sqlLines').scrollTop = el('sql').scrollTop;
  sqlPosition();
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
  closeAc();
  el('sql').value = text;
  el('sql').setSelectionRange(0,0);
  el('sql').scrollTop = el('sql').scrollLeft = 0;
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
  queries.capture();
  persist();
  closeAc();
}

el('sql').addEventListener('input', () => {
  syncSqlHighlight();
  renderAc(computeAcCandidates(false));
});
function sqlPosition() {
  const area = el('sql');
  const text = area.value.slice(0,area.selectionStart);
  el('sqlPosition').textContent = 'Ln '+text.split('\n').length+' · Col '+(text.length-text.lastIndexOf('\n'));
}
for (const event of ['keyup','click','select']) el('sql').addEventListener(event,sqlPosition);
el('sql').addEventListener('scroll', () => {
  el('sqlLines').scrollTop = el('sql').scrollTop;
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
  if (el('examples').value !== '') queries.open(EXAMPLES[el('examples').value][1],EXAMPLES[el('examples').value][0]);
  el('examples').value = '';
};

const hasTable = (name) => schemaState.tables.some((t) => t.name.toLowerCase() === name.toLowerCase());

el('sample').onclick = async () => {
  if (!sqlReady || sqlRunning) return;
  if (['inventory', 'suppliers'].some(hasTable) && !confirm('Replace your inventory and suppliers tables with the sample?')) return;
  queries.open(`DROP TABLE IF EXISTS inventory;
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
  ('Motor',4,3.5,1),('Wheel',12,1.25,1),('Sensor',3,4.75,2),('Switch',5,0.8,2),('Cable',9,1.5,3),('Chassis',6,6,1);`,'Robotics setup');
  await runSql();
  queries.open(EXAMPLES[2][1],EXAMPLES[2][0]);
  await runSql();
};

el('toTable').onclick = async () => {
  if (!sqlReady || sqlRunning) return say('Wait for the database to be ready.');
  let spec;
  try {
    spec = sheetToTable(sheet().name, sheet().cells, currentValues(), positions);
    if (hasTable(spec.table) && !confirm(`Replace the table "${spec.table}" with this sheet?`)) return;
    const res = await sqlClient.importTable(spec);
    dbDirty = !res.inTransaction;
    applySchema(res.schema, res.inTransaction);
  } catch (error) {
    return say(`Could not make the table: ${error.message}`);
  }
  showTab('data');
  queries.open(`SELECT * FROM ${quoteName(spec.table)};`,spec.table);
  await runSql();
  say(`Table "${spec.table}" now holds ${spec.rows.length} record(s).`);
};

async function completeResult() {
  const result = activeResult;
  if (!result || result.truncated || sqlRunning) return;
  try {
    const page = await sqlClient.page({
      resultIndex: result.index, offset: 0, limit: result.totalRows,
      sortCol: result.sortCol, sortDir: result.sortDir
    });
    if (sqlRunning || result !== activeResult || page.truncated || page.rows.length !== result.totalRows) {
      return say('Results changed. Run the query again.');
    }
    return page;
  } catch (error) { say(error.message); }
}

el('toSheet').onclick = async () => {
  if (activeResult && (activeResult.totalRows >= MAX_ROWS || activeResult.columns.length > MAX_COLS)) {
    return say(`A sheet fits ${MAX_ROWS - 1} records and ${MAX_COLS} columns. Narrow the query or export CSV.`);
  }
  const result = await completeResult();
  if (!result) return;
  if (result.rows.some(row => row.some(v => v instanceof Uint8Array))) {
    return say('Exclude binary columns or convert them with hex() before copying.');
  }
  const rows = [result.columns, ...result.rows];
  const cells = rowsToCells(rows);
  for (const [id, raw] of Object.entries(cells)) if (raw.startsWith('=')) cells[id] = `="${raw.replaceAll('"', '""')}"`;
  if (!addSheet('Result', cells)) return;
  showTab('sheet');
  say(`Copied all ${result.rows.length} records into a new sheet.`);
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
  expanded.clear();
  el('schemaSearch').value = '';
  el('queryInfo').textContent = 'Run a query to see results.';
  dbDirty = false;
  activeResult = null;
  chartSqlCache = null;
  el('results').replaceChildren();
  updatePagerAndButtons();
  applySchema(res.schema, res.inTransaction);
}

/* ── Chart View ── */
let analysisSnapshot;
function getChartSourceData(sourceId) {
  if (sourceId === 'analysis' && analysisSnapshot?.sheet === sheet()) return analysisSnapshot;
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
      if (!allRows[r] || !positions.has(r)) continue;
      const slice = [];
      for (let c = b.c1; c <= b.c2; c++) slice.push(allRows[r][c] ?? '');
      if (slice.some((v) => v !== '')) rows.push(slice);
    }
    return { headers, rows };
  }
  const [header, ...body] = allRows;
  return {
    headers: header.map((h, i) => formatValue(h) || colName(i)),
    rows: body.filter((r,i) => positions.has(i+1) && r.some((v) => v !== ''))
  };
}

function populateChartControls(preferredSource = null) {
  const srcSel = el('chartSource');
  const prevSrc = preferredSource || (srcSel.value === 'sql' && !chartSqlCache ? 'sheet' : srcSel.value) || 'sheet';
  const opts = [new Option(`Sheet: ${sheet().name}`, 'sheet')];
  const b = getBounds();
  if (b.c2 > b.c1 && b.r2 > b.r1) opts.push(new Option('Selected range', 'selection'));
  if (analysisSnapshot?.sheet === sheet()) opts.push(new Option('Analysis snapshot', 'analysis'));
  if (activeResult?.totalRows && !activeResult.truncated && !sqlRunning) opts.push(new Option('Last SQL result', 'sql'));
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
  return {...data,columns:info.columns};
}

const extraColumns = ['chartZ','chartOpen','chartHigh','chartLow'];
let previousChart = '';
let mapReady = false, loadingMap = false;
const projections = new Map();
function mapGeometry(width,height) {
  if (!mapReady || !window.EarthEngine) return null;
  const key = width+'x'+height;
  if (!projections.has(key)) {
    const earth = window.EarthEngine;
    const project = earth.projection('natural-earth',{extent:[[6,32],[width-6,height-23]]});
    projections.set(key,{project, ocean:earth.path(project,{type:'Sphere'}),land:earth.path(project,earth.data().land)});
  }
  return projections.get(key);
}
function chartOptions(width=760,height=340) {
  const type = el('chartType').value;
  return {
    type,width,height,xCol:Number(el('chartX').value),yCol:Number(el('chartY').value),
    zCol:Number(el('chartZ').value),openCol:Number(el('chartOpen').value),
    highCol:Number(el('chartHigh').value),lowCol:Number(el('chartLow').value),
    binCount:Number(el('chartBins').value)||null,groupBoxes:el('chartGroups').checked,
    showTrendline:el('chartFit').checked,showBand:el('chartBand').checked,
    map:type==='map' ? mapGeometry(width,height) : null
  };
}
function configureChartFields(data) {
  const type = el('chartType').value;
  const xy = ['scatter','bubble','heatmap'].includes(type);
  const fit = type==='scatter' || type==='bubble';
  const columns = data.columns;
  const numeric = columns.filter(c=>c.isNumeric).map(c=>c.index);
  const signature = JSON.stringify([el('chartSource').value,type,data.headers]);
  const reset = previousChart !== signature;
  previousChart = signature;
  if (reset) {
    const lookup = (re,fallback) => columns.find(c=>re.test(c.name))?.index ?? fallback;
    const x = Number(el('chartX').value), y = Number(el('chartY').value);
    if (xy) {
      const yIndex = numeric.includes(y) ? y : numeric.at(-1);
      const xIndex = numeric.includes(x) && x!==yIndex ? x : numeric.find(i=>i!==yIndex);
      el('chartX').value = xIndex ?? x;
      el('chartY').value = yIndex ?? y;
    }
    if (type==='map') {
      el('chartX').value = lookup(/^(lon|lng|longitude)\b/i,numeric[0]??x);
      el('chartY').value = lookup(/^(lat|latitude)\b/i,numeric[1]??y);
    }
    if (type==='candle') el('chartY').value = lookup(/^close\b/i,columns[4]?.index??y);
    const other = columns.filter(c=>![el('chartX').value,el('chartY').value].includes(String(c.index)));
    const z = type==='map' ? other[0] : other.find(c=>c.isNumeric);
    const indices = [z?.index ?? y,lookup(/^open\b/i,1),lookup(/^high\b/i,2),lookup(/^low\b/i,3)];
    extraColumns.forEach((id,i)=>{
      el(id).replaceChildren(...columns.map(c=>new Option(c.name,c.index)));
      el(id).value = indices[i];
    });
  }
  el('chartXLabel').textContent = type==='map'?'Longitude':type==='candle'?'Interval':'X';
  el('chartYLabel').textContent = type==='map'?'Latitude':type==='candle'?'Close':'Y';
  el('chartZLabel').textContent = type==='map'?'Label':'Size';
  const show = (id,visible) => el(id).parentElement.hidden = !visible;
  show('chartX',!['histogram','kpi'].includes(type) && (type!=='box'||el('chartGroups').checked));
  show('chartZ',type==='bubble'||type==='map');
  for (const id of extraColumns.slice(1)) show(id,type==='candle');
  show('chartBins',type==='histogram'||type==='heatmap');
  show('chartGroups',type==='box');
  show('chartFit',fit);
  show('chartBand',fit && el('chartFit').checked);
  el('chartHint').textContent = ({
    bar:'Compare amounts across categories.',line:'Connect observations in row order.',
    area:'Track values against a zero baseline.',heatmap:'Color intensity shows the count in each numeric interval.',
    box:'The center line marks the median. The box spans the middle 50%.',
    bubble:'Circle area represents a positive third measure.',histogram:'Count values within equal intervals.',
    treemap:'Tile area shows each category’s share of the total.',waterfall:'Add gains and losses in row order.',
    map:'Decimal degrees · West and south are negative.', kpi:'Summary of numeric values only.',
    scatter:'Compare two numerical variables.',candle:'One interval per row.'
  })[type] || '';
}

let markIndex = -1, marks = [];
function resetMarks() {
  markIndex = -1;
  marks = el('chartCanvas').querySelectorAll('[data-tip]');
  el('chartInspect').hidden = !marks.length;
  el('markReadout').textContent = 'Select a mark or use the arrow keys to inspect values.';
}
function inspectMark(index) {
  if (!marks.length) return;
  marks[markIndex]?.classList.remove('ds-pinned');
  markIndex = (index+marks.length)%marks.length;
  marks[markIndex].classList.add('ds-pinned');
  el('markReadout').textContent = (markIndex+1)+' / '+marks.length+' · '+marks[markIndex].dataset.tip;
}
el('markPrev').onclick = () => inspectMark(markIndex<0?marks.length-1:markIndex-1);
el('markNext').onclick = () => inspectMark(markIndex+1);
el('chartCanvas').onclick = e => {
  const target = e.target.closest('[data-tip]');
  if (target) inspectMark(Array.prototype.indexOf.call(marks,target));
};
el('chartCanvas').onkeydown = e => {
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault();
    el(e.key==='ArrowLeft'?'markPrev':'markNext').click();
  }
};

function renderChartTab(preferredSource = null) {
  const data = populateChartControls(preferredSource);
  configureChartFields(data);
  const options = chartOptions();
  if (options.type==='map' && !mapReady && !loadingMap && window.EarthEngine) {
    loadingMap = true;
    window.EarthEngine.load().then(() => {
      mapReady = true;
      if (el('chartType').value==='map') {
        renderChartTab(el('chartSource').value);
        drawPreview();
      }
    }).catch(() => {
      say('Natural Earth data could not load. Reopen the map to retry.');
    }).finally(() => { loadingMap=false; });
  }
  const out = renderChartSvg({...options,...data,title:el('chartTitle').value.trim()});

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
  resetMarks();
}

el('chartStage').addEventListener('pointermove', (event) => {
  const tipTarget = event.target.closest?.('[data-tip]');
  const tipEl = el('chartTip');
  if (!tipTarget) { tipEl.hidden = true; return; }
  const stage = el('chartStage');
  const rect = stage.getBoundingClientRect();
  tipEl.textContent = tipTarget.getAttribute('data-tip');
  tipEl.hidden = false;
  const left = Math.max(4,Math.min(rect.width-tipEl.offsetWidth-6,event.clientX-rect.left+10));
  const top = Math.max(8, event.clientY - rect.top - 32);
  tipEl.style.left = `${left+stage.scrollLeft}px`;
  tipEl.style.top = `${top}px`;
});
el('chartStage').addEventListener('pointerleave', () => { el('chartTip').hidden = true; });

['chartSource','chartType','chartX','chartY','chartBins','chartFit','chartBand','chartGroups',...extraColumns].forEach((id) => {
  el(id).addEventListener('change', () => {
    if (id === 'chartSource' && el(id).value === 'sql') return chartSqlResult();
    renderChartTab(el('chartSource').value);
  });
});
let titleTimer;
el('chartTitle').addEventListener('input', () => {
  clearTimeout(titleTimer);
  titleTimer = setTimeout(() => {
    if (!el('chartView').hidden) renderChartTab(el('chartSource').value);
  },140);
});

function standaloneSvgMarkup() {
  clearTimeout(titleTimer);
  renderChartTab(el('chartSource').value);
  const svgNode = el('chartCanvas').querySelector('svg');
  if (!svgNode) return null;
  const clone = svgNode.cloneNode(true);
  clone.querySelector('.ds-pinned')?.classList.remove('ds-pinned');
  clone.setAttribute('width','760');
  clone.setAttribute('height','340');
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
async function chartSqlResult() {
  const result = await completeResult();
  if (!result) return;
  chartSqlCache = { headers: result.columns, rows: result.rows };
  if (result.rows.length > 2000) el('chartType').value = 'histogram';
  showTab('chart', 'sql');
}
el('sqlToChart').onclick = chartSqlResult;

/* ── Project files ── */
function validProject(data) {
  if (!data || !Array.isArray(data.sheets) || !data.sheets.length) return null;
  if (data.sheets.length > 20 || data.sheets.some(s => s?.rows > MAX_ROWS || s?.cols > MAX_COLS ||
      Object.keys(s?.cells ?? {}).some(id => !parseCellId(id)))) return null;
  const sheets = data.sheets.map((s, i) => {
    const cells = {};
    for (const [id, raw] of Object.entries(s?.cells ?? {})) if (parseCellId(id)) cells[id] = String(raw);
    const size = (value, fallback, max) => Math.min(max, Math.max(1, Math.trunc(Number(value)) || fallback));
    return {
      view: sheetView(s.view,size(s?.cols,8,MAX_COLS)),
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
  const file = { type: 'classroomos-data-studio', version: 1, ...project, queries:queries.snapshot(), database: bytes ? toBase64(bytes) : null };
  download('project.datastudio.json', JSON.stringify(file), 'application/json');
};

el('open').onchange = async () => {
  const file = el('open').files[0];
  el('open').value = '';
  if (!file) return;
  if (file.size > 10e6 && !/\.datastudio\.json$/i.test(file.name)) return say('That file is over 10 MB, too large for this studio.');
  try {
    if (/\.(csv|tsv)$/i.test(file.name)) {
      const rows = parseCsv(await file.text(), /\.tsv$/i.test(file.name) ? '\t' : ',');
      if (!addSheet(file.name.replace(/\.[^.]+$/, '').slice(0, 30), rowsToCells(rows))) return;
      showTab('sheet');
      say(`Opened all ${rows.length} rows of ${file.name}.`);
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
        if (!sqlReady && data.database) throw new Error('Database unavailable. Try again once SQL is ready.');
        if (sqlReady) await openDatabase(data.database ? fromBase64(data.database) : null);
        pushUndo();
        project = next;
        queries.restore(data.queries);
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
  if (!globalThis.indexedDB) {
    if (!confirm('Browser storage is unavailable. Start over without saving?')) return;
  } else if (!await canLeaveStudio()) return;
  if (sqlReady) await openDatabase(null);
  lastBytes = null;
  studioFile = { id:newId(), kind:'book', title:'Untitled workbook' };
  titleInput.value = studioFile.title;
  if (globalThis.indexedDB) window.history.replaceState(null,'','?file=' + studioFile.id);
  project = starter();
  undoStack = [];
  redoStack = [];
  updateUndoButtons();
  selected = anchor = rangeEnd = 'A1';
  queries.restore();
  renderSheetList();
  renderGrid();
  showTab('sheet');
  persist();
  say('New workbook. Give it a name in the title field.');
};

let analysisSource, analysisData, analysisResult, sort = -1, direction = 1;
function openAnalysis(reset = false) {
  const rows = sheetRows(sheet().cells, currentValues()).filter((_,i) => positions.has(i));
  const names = (rows[0] || []).map((v,i) => formatValue(v) || colName(i));
  if (reset || analysisSource !== sheet() || JSON.stringify(names) !== JSON.stringify(analysisData?.[0])) {
    analysisSource = sheet();
    el('inspectField').replaceChildren();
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
  el('analysisName').textContent = sheet().name + (filtered() ? ' · filtered rows' : '');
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
  const inspect = el('inspectField');
  const previous = inspect.selectedOptions[0];
  inspect.replaceChildren(...headers.map((name,i) => new Option(name,i)));
  const numeric = extractChartDataset(headers,body).columns.find(c => c.isNumeric);
  inspect.selectedIndex = previous && headers[previous.value] === previous.text
    ? Number(previous.value) : group >= 0 ? 1 : numeric?.index ?? 0;
  el('analysisChart').disabled = !matched || !numeric;
  drawProfile();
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
  const pager = el('analysisPager');
  pager.hidden = body.length <= PAGE_SIZE;
  function page(offset) {
    tbody.replaceChildren();
    el('analysisRange').textContent = `${offset + 1}–${Math.min(body.length, offset + PAGE_SIZE)} of ${body.length}`;
    el('analysisPrev').disabled = !offset;
    el('analysisNext').disabled = offset + PAGE_SIZE >= body.length;
    el('analysisPrev').onclick = () => page(offset - PAGE_SIZE);
    el('analysisNext').onclick = () => page(offset + PAGE_SIZE);
    el('analysisRows').parentElement.scrollTop = 0;
    for (const record of body.slice(offset, offset + PAGE_SIZE)) {
      const tr = tbody.insertRow();
      for (const value of record) {
        const td = tr.insertCell();
        td.textContent = formatValue(value);
        if (typeof value === 'number') td.className = 'ds-number';
      }
    }
  }
  page(0);
  el('analysisRows').replaceChildren(head,tbody);
  el('analysisRows').parentElement.scrollTop = 0;
}
function drawProfile() {
  const [, ...rows] = analysisResult;
  const stats = profileColumn(rows, el('inspectField').selectedIndex);
  el('profile').replaceChildren(...Object.entries(stats).map(([label,value]) => {
    const item = make('div');
    item.append(make('span',label), make('strong',typeof value === 'number'
      ? value.toLocaleString(undefined,{maximumSignificantDigits:7}) : value));
    return item;
  }));
  el('profile').hidden = !rows.length;
}

el('analysisChart').onclick = () => {
  const [headers,...rows] = analysisResult;
  analysisSnapshot = {headers,rows,sheet:sheet()};
  const columns = extractChartDataset(headers,rows).columns;
  const selected = columns[el('inspectField').selectedIndex];
  const y = selected?.isNumeric ? selected : columns.find(c => c.isNumeric);
  const x = columns.find(c => !c.isNumeric) || columns.find(c => c !== y);
  el('chartTitle').value = '';
  el('chartType').value = x ? 'bar' : 'histogram';
  populateChartControls('analysis');
  el('chartX').value = x?.index ?? 0;
  el('chartY').value = y.index;
  showTab('chart','analysis');
};
el('analysisView').oninput = event => {
  if (event.target === el('inspectField')) return drawProfile();
  if (event.target.id === 'groupField') {
    sort = -1;
    el('inspectField').replaceChildren();
  }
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
  if (tab === 'sheet') { scheduleGrid(); drawPreview(); }
  if (tab === 'chart') renderChartTab(chartSource);
  else if (tab === 'data') syncSqlHighlight();
  updateSelectionStats();
}
el('tabSheet').onclick = () => showTab('sheet');
el('tabData').onclick = () => showTab('data');
el('tabChart').onclick = () => showTab('chart');

async function start() {
  const params = new URLSearchParams(location.search);
  const practice = params.has('practice');
  try {
    await migrateStudio();
    if (!params.has('new') && !practice) {
      const id = params.get('file') || localStorage.getItem(lastBook);
      const found = id && await getFile(id);
      studioFile = found?.kind === 'book' ? found : (await listFiles('book'))[0];
    }
  } catch { el('bookState').textContent = 'Storage unavailable'; }
  const saved = studioFile?.data;
  studioFile ??= { id:newId(), kind:'book', title:'Untitled workbook' };
  if (practice) studioFile.title = 'Practice · Motor costs';
  titleInput.value = studioFile.title;
  lastBytes = saved?.database ?? null;
  if (globalThis.indexedDB) {
    if (!saved) persist();
    else localStorage.setItem(lastBook, studioFile.id);
    if (practice || params.has('new')) window.history.replaceState(null,'','?file=' + studioFile.id);
  }
  project = validProject(saved?.project) ?? project;
  queries.restore(saved?.queries);
  if (new URLSearchParams(location.search).has('templates')) el('templates').click();
  renderSheetList();
  renderGrid();
  syncSqlHighlight();
  updateUndoButtons();

  tutor(el('studio'), () => ({ cells:sheet().cells, total:currentValues().get('E2') }), practice);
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
    previousChart = '';
    const plotData = populateChartControls('sheet');
    if (example && el('chartY').options.length > example.yCol) {
      el('chartX').value = example.xCol;
      el('chartY').value = example.yCol;
    }
    el('chartGroups').checked = false;
    el('chartBand').checked = false;
    el('chartFit').checked = true;
    el('chartBins').value = '';
    configureChartFields(plotData);
    pendingPlot = false;
  }
  if (el('sheetView').hidden || el('insight').hidden) return;
  const data = getChartSourceData('sheet');
  const yCol = Number(el('chartY').value);
  el('measure').textContent = el('chartTitle').value || data.headers[yCol] || 'Live chart';
  const plot = renderChartSvg({...data,...chartOptions(460,224)});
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
