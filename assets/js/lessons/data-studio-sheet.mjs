import { FUNCTIONS, formatValue, cellId, parseCellId } from './data-studio-core.mjs';

const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const percent = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:2});
const decimal = new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const date = new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'});

export function displayValue(value, format) {
  if (typeof value === 'number') {
    if (format === 'money') return money.format(value);
    if (format === 'percent') return percent.format(value);
    if (format === 'decimal') return decimal.format(value);
  }
  if (format === 'date' && /^\d{4}-\d\d-\d\d$/.test(value)) {
    const d = new Date(value);
    if (Number.isFinite(+d) && d.toISOString().startsWith(value)) return date.format(d);
  }
  return formatValue(value);
}

export function sheetView(view, count) {
  const columns = Array.from({length:count}, (_,i) => {
    const col = view?.columns?.[i];
    return {
      width: Math.min(600,Math.max(76,Number(col?.width) || 112)),
      format: ['money','percent','decimal','date'].includes(col?.format) ? col.format : 'general',
      op: ['contains','equals','gt','lt','blank','filled'].includes(col?.op) ? col.op : '',
      query: String(col?.query ?? ''),
      highlight: Number.isFinite(col?.highlight) ? col.highlight : null
    };
  });
  return {columns, top:!!view?.top, left:!!view?.left};
}

export function rowOrder(sheet, values) {
  const rules = sheet.view.columns.map((col,i) => ({...col,i,query:col.query.trim().toLowerCase()})).filter(c => c.op);
  const rows = Array.from({length:sheet.rows}, (_,i) => i);
  if (!rules.length) return rows;
  const used = new Set();
  for (const [id,value] of values) if (value !== '') used.add(parseCellId(id).row);
  return rows.filter(r => !r || (used.has(r) && rules.every(({op,query,i}) => {
    const value = values.get(cellId(i,r)) ?? '';
    const text = String(value).trim().toLowerCase();
    if (op === 'blank') return !text;
    if (op === 'filled') return !!text;
    if (op === 'contains') return text.includes(query);
    if (op === 'equals') return text === query;
    return text !== '' && (op === 'gt' ? Number(value) > Number(query) : Number(value) < Number(query));
  })));
}

const signatures = {
  SUM:'range, …', AVERAGE:'range, …', COUNT:'range, …', COUNTA:'range, …',
  IF:'test, if true, if false', IFS:'test, result, …', IFERROR:'value, fallback',
  COUNTIF:'range, criterion', SUMIF:'range, criterion, [sum range]', AVERAGEIF:'range, criterion, [average range]',
  COUNTIFS:'range, criterion, …', SUMIFS:'sum range, range, criterion, …', AVERAGEIFS:'average range, range, criterion, …',
  ROUND:'number, digits', DATE:'year, month, day', TODAY:'', DATEDIF:'start, end, unit',
  VLOOKUP:'key, table, column, [approximate]', XLOOKUP:'key, lookup range, return range, [fallback], [match mode]',
  INDEX:'range, row, [column]', MATCH:'key, range, [type]', LEFT:'text, [count]', RIGHT:'text, [count]',
  MID:'text, start, count', TEXTJOIN:'delimiter, ignore blanks, text, …', SUBSTITUTE:'text, old, new, [instance]',
  SEARCH:'find, text, [start]', FIND:'find, text, [start]', MOD:'number, divisor', POWER:'base, exponent',
  AND:'test, …', OR:'test, …', NOT:'test', CONCAT:'text, …', MIN:'range, …', MAX:'range, …',
  MEDIAN:'range, …', STDEV:'range, …', FLOOR:'number, [significance]', CEILING:'number, [significance]'
};
const names = [...new Set([...Object.keys(FUNCTIONS),'IF','IFS','IFERROR','AND','OR','ISERROR'])].sort();
export function formulaHelp(field, panel) {
  let choices = [], index = 0, prefix = '';
  function close() { panel.hidden = true; choices = []; }
  function insert(name) {
    const pos = field.selectionStart;
    const suffix = field.value[pos] === '(' ? '' : '(';
    field.setRangeText(name + suffix, pos - prefix.length, pos, 'end');
    field.dispatchEvent(new window.Event('input',{bubbles:true}));
  }
  function update() {
    close();
    const before = field.value.slice(0,field.selectionStart).toUpperCase();
    if ((field.dataset.cell && !field.classList.contains('ds-editing')) || !before.startsWith('=') || before.split('"').length % 2 === 0) return;
    prefix = before.match(/(?:^|[^A-Z0-9_$])([A-Z]+)$/)?.[1] || '';
    choices = prefix ? names.filter(name => name.startsWith(prefix)).sort((a,b) => a.length-b.length).slice(0,6) : [];
    index = 0;
    panel.replaceChildren();
    const signature = name => name + '(' + (signatures[name] ?? 'value') + ')';
    for (const name of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = signature(name);
      button.onpointerdown = e => e.preventDefault();
      button.onclick = () => insert(name);
      panel.append(button);
    }
    if (choices.length) panel.firstChild.classList.add('current');
    else {
      const stack = [];
      for (const m of before.replace(/"[^"]*"/g,'').matchAll(/([A-Z]*)\(|\)/g)) {
        if (m[0] === ')') stack.pop();
        else stack.push(m[1]);
      }
      if (!names.includes(stack.at(-1))) return;
      panel.textContent = signature(stack.at(-1));
    }
    panel.hidden = false;
  }
  field.addEventListener('input',update);
  field.addEventListener('focus',update);
  field.addEventListener('click',update);
  field.addEventListener('blur',close);
  field.addEventListener('keydown', e => {
    if (panel.hidden || document.activeElement !== field) return;
    if (e.key === 'Escape') close();
    else if (choices.length && ['Tab','Enter','ArrowDown','ArrowUp'].includes(e.key)) {
      if (e.key === 'Tab' || e.key === 'Enter') insert(choices[index]);
      else {
        index = (index + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
        Array.from(panel.children).forEach((b,i) => b.classList.toggle('current', i === index));
      }
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);
}
