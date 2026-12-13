import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  MAX_COLS, MAX_ROWS, colName, cellId, parseCellId,
  computeSheet, computeWorkbook, formatValue, parseCsv, toCsv, toTsv, jsonDatasetToRows,
  rowsToCells, sheetRows, sheetToTable, shiftFormula,
  insertRow, deleteRow, insertCol, deleteCol, sortSheetRows, selectionStats,
  highlightSqlTokens
} from '../assets/js/lessons/data-studio-core.mjs';
import {
  niceTicks, buildHistogram, linearRegression, extractChartDataset, renderChartSvg
} from '../assets/js/lessons/data-studio-charts.mjs';

const value = (cells, id) => formatValue(computeSheet(cells).get(id));

test('formulas: arithmetic, ranges and functions', () => {
  const cells = { A1: '4', A2: '12', A3: 'Motor', B1: '350' };
  const check = (formula, expected) => assert.equal(value({ ...cells, D1: formula }, 'D1'), expected, formula);
  check('=A1*B1', '1400');
  check('=SUM(A1:A3)', '16');
  check('=average(a1:a2)', '8');
  check('=MIN(A1,A2)+MAX(A1:A2)', '16');
  check('=COUNT(A1:A3)&" of "&COUNTA(A1:A3)', '2 of 3');
  check('=IF(A1<5,"Order","OK")', 'Order');
  check('=COUNTIF(A1:A2,">=5")', '1');
  check('=SUMIF(A3:A3,"motor",B1:B1)', '350');
  check('=ROUND(10/3,2)', '3.33');
  check('=-2^2+50%', '4.5');
  check('=$A$1+A$2', '16');
});

test('formulas report errors instead of throwing', () => {
  const check = (formula, expected) => assert.equal(value({ A1: 'x', D1: formula }, 'D1'), expected, formula);
  check('=1/0', '#DIV/0!');
  check('=A1+1', '#VALUE!');
  check('=NOPE(1)', '#NAME?');
  check('=D1+1', '#CYCLE!');
  check('=constructor(1)', '#NAME?');
  check('=(1+2', '#ERROR!');
  check(`=${'('.repeat(5000)}1`, '#ERROR!');
});

test('fill-down moves relative references only', () => {
  assert.equal(shiftFormula('=C2*D2+$A$1&"B2"', 0, 3), '=C5*D5+$A$1&"B2"');
  assert.equal(shiftFormula('=A1', 0, -1), '=#REF!');
  assert.equal(shiftFormula('plain A1', 0, 3), 'plain A1');
  assert.equal(shiftFormula("='My Sheet'!B2+$A$1", 1, 2), "='My Sheet'!C4+$A$1");
});

test('CSV round-trips quotes, commas and line breaks', () => {
  const rows = [['item', 'note'], ['Motor, small', 'says "hi"\nthen stops']];
  assert.deepEqual(parseCsv(toCsv(rows)), rows);
});

test('a sheet becomes a typed table that real SQLite can query', async () => {
  const cells = rowsToCells([['Item', 'Qty', 'Unit price'], ['Motor', 4, 3.5], ['Wheel', 12, 1.25], ['Total', '=SUM(B2:B3)', '']]);
  assert.equal(sheetRows(cells)[3][1], 16);
  delete cells.A4;
  delete cells.B4;
  const spec = sheetToTable('My Parts!', cells);
  assert.equal(spec.table, 'my_parts');
  assert.deepEqual(spec.columns.map((c) => c.type), ['TEXT', 'INTEGER', 'REAL']);

  const initSqlJs = createRequire(import.meta.url)('../assets/vendor/sqljs/sql-wasm.js');
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run(spec.create);
  for (const row of spec.rows) db.run(spec.insert, row);
  const [result] = db.exec('SELECT SUM(qty * unit_price) AS total FROM my_parts');
  assert.equal(result.values[0][0], 29);
  db.close();
});

test('multi-letter columns and bounds validation', () => {
  assert.equal(MAX_COLS, 52);
  assert.equal(MAX_ROWS, 10000);
  assert.equal(colName(0), 'A');
  assert.equal(colName(25), 'Z');
  assert.equal(colName(26), 'AA');
  assert.equal(colName(51), 'AZ');
  assert.equal(cellId(26, 9), 'AA10');
  assert.deepEqual(parseCellId('AA10'), { col: 26, row: 9 });
  assert.deepEqual(parseCellId('AZ1000'), { col: 51, row: 999 });
  assert.equal(parseCellId('BA1'), null);
  assert.equal(parseCellId('A10001'), null);
  assert.equal(value({ AA1: '10', AB1: '=AA1*3' }, 'AB1'), '30');
});

test('short-circuit IF, IFS, IFERROR, AND, OR, ISERROR', () => {
  const cells = { A1: '10', B1: '0', C1: '=1/0' };
  const check = (f, exp) => assert.equal(value({ ...cells, D1: f }, 'D1'), exp, f);
  check('=IF(B1=0, 0, A1/B1)', '0');
  check('=IF(B1<>0, A1/B1, 99)', '99');
  check('=IFS(B1>0, "pos", B1=0, "zero")', 'zero');
  check('=IFS(B1>10, "a")', '#N/A');
  check('=IFERROR(A1/B1, -1)', '-1');
  check('=IFERROR(A1/2, -1)', '5');
  check('=ISERROR(C1)', 'TRUE');
  check('=ISERROR(A1)', 'FALSE');
  check('=AND(B1=0, TRUE)', 'TRUE');
  check('=AND(B1>0, 1/0)', 'FALSE');
  check('=OR(B1=0, 1/0)', 'TRUE');
  check('=NOT(B1)', 'TRUE');
  check('=ISBLANK(Z9)', 'TRUE');
  check('=ISNUMBER(A1)', 'TRUE');
  check('=ISTEXT("hi")', 'TRUE');
});

test('cross-sheet references and cycle detection', () => {
  const sheets = [
    { name: 'Summary', cells: { A1: '=Parts!B2*2', A2: "=SUM('My Rates'!A1:A2)", A3: '=Missing!A1', A4: '=Parts!C1' } },
    { name: 'Parts', cells: { A1: 'item', B2: '15', C1: '=Summary!A4' } },
    { name: 'My Rates', cells: { A1: '4', A2: '6' } }
  ];
  const vals = computeWorkbook(sheets);
  assert.equal(formatValue(vals[0].get('A1')), '30');
  assert.equal(formatValue(vals[0].get('A2')), '10');
  assert.equal(formatValue(vals[0].get('A3')), '#REF!');
  assert.equal(formatValue(vals[0].get('A4')), '#CYCLE!');
});

test('lookups, wildcards, multi-criteria, math, text, and date functions', () => {
  const cells = rowsToCells([
    ['Item', 'Cat', 'Qty', 'Price', 'Date'],
    ['Motor Pro', 'Drive', 4, 10, '2025-01-15'],
    ['Wheel Kit', 'Drive', 12, 5, '2025-06-20'],
    ['Sensor X', 'Logic', 3, 20, '2026-01-15']
  ]);
  const check = (f, exp) => assert.equal(value({ ...cells, G1: f }, 'G1'), exp, f);
  check('=VLOOKUP("Wheel*", A2:D4, 4, FALSE)', '5');
  check('=XLOOKUP("Sensor X", A2:A4, C2:C4, 0)', '3');
  check('=XLOOKUP("Missing", A2:A4, C2:C4, "none")', 'none');
  check('=INDEX(A2:D4, 2, 3)', '12');
  check('=MATCH("Motor*", A2:A4, 0)', '1');
  check('=COUNTIF(A2:A4, "*Kit")', '1');
  check('=COUNTIFS(B2:B4, "Drive", C2:C4, ">=10")', '1');
  check('=SUMIFS(D2:D4, B2:B4, "Drive", C2:C4, ">2")', '15');
  check('=AVERAGEIF(B2:B4, "Drive", D2:D4)', '7.5');
  check('=MEDIAN(D2:D4)', '10');
  check('=ROUND(STDEV(C2:C4), 2)', '4.93');
  check('=SQRT(16)+MOD(10,3)+FLOOR(3.7,1)+CEILING(3.1,1)+INT(2.9)+POWER(2,3)', '22');
  check('=LEFT("Robot",2)&"-"&RIGHT("Robot",2)&"-"&MID("Robot",2,3)', 'Ro-ot-obo');
  check('=TRIM("  hi   there  ")&":"&LEN("abc")', 'hi there:3');
  check('=LOWER("AbC")&"/"&UPPER("AbC")', 'abc/ABC');
  check('=TEXTJOIN("|", TRUE, "a", "", "b")', 'a|b');
  check('=SUBSTITUTE("foo-bar-foo", "foo", "baz", 2)', 'foo-bar-baz');
  check('=FIND("Pro", A2)&","&SEARCH("pro", A2)', '7,7');
  check('=DATE(2026, 13, 5)', '2027-01-05');
  check('=YEAR(E2)&"-"&MONTH(E2)&"-"&DAY(E2)', '2025-1-15');
  check('=DATEDIF(E2, E4, "Y")', '1');
  check('=DATEDIF(E2, E3, "M")', '5');
});

test('structural edits, sorting, selection stats, JSON import, and SQL lexer', () => {
  const base = { A1: 'Name', B1: 'Val', A2: 'B', B2: '20', A3: 'A', B3: '10', C3: '=B3*2' };
  const sorted = sortSheetRows(base, 0, true, true);
  assert.equal(sorted.A2, 'A');
  assert.equal(sorted.B2, '10');
  assert.equal(sorted.C2, '=B2*2');
  assert.equal(sorted.A3, 'B');

  const insR = insertRow({ A1: '1', A2: '2', B2: '=A2*10', B3: '=$A$2+$A$1' }, 1);
  assert.equal(insR.A3, '2');
  assert.equal(insR.B3, '=A3*10');
  assert.equal(insR.B4, '=$A$3+$A$1');

  const delR = deleteRow({ A1: '1', A2: '2', A3: '=A2+A1', A4: '=A1' }, 1);
  assert.equal(delR.A2, '=#REF!+A1');
  assert.equal(delR.A3, '=A1');

  const insC = insertCol({ A1: '5', B1: '=A1+1' }, 0);
  assert.equal(insC.B1, '5');
  assert.equal(insC.C1, '=B1+1');

  const delC = deleteCol({ A1: '5', B1: '6', C1: '=B1+A1' }, 0);
  assert.equal(delC.B1, '=A1+#REF!');

  const vals = computeSheet({ A1: '2', A2: '4', B1: 'txt' });
  const stats = selectionStats(vals, { c1: 0, r1: 0, c2: 1, r2: 1 });
  assert.equal(stats.nonEmpty, 3);
  assert.equal(stats.numericCount, 2);
  assert.equal(stats.sum, 6);
  assert.equal(stats.avg, 3);

  assert.equal(toTsv([['a\tb', 'c']]), '"a\tb"\tc');
  assert.deepEqual(
    jsonDatasetToRows([{ id: 1, name: 'Motor' }, { id: 2, extra: true }]),
    [['id', 'name', 'extra'], [1, 'Motor', ''], [2, '', true]]
  );

  const toks = highlightSqlTokens("SELECT COUNT(*) FROM inv -- hi\nWHERE name = 'x' AND qty > 2");
  assert.equal(toks.some((t) => t.type === 'keyword' && t.text === 'SELECT'), true);
  assert.equal(toks.some((t) => t.type === 'function' && t.text === 'COUNT'), true);
  assert.equal(toks.some((t) => t.type === 'comment'), true);
  assert.equal(toks.some((t) => t.type === 'string' && t.text === "'x'"), true);
  assert.equal(toks.some((t) => t.type === 'number' && t.text === '2'), true);
});

test('chart utilities and SVG rendering for all 4 chart types', () => {
  const ticks = niceTicks(3, 97, 5);
  assert.equal(ticks[0] <= 3 && ticks[ticks.length - 1] >= 97, true);

  const bins = buildHistogram([1, 2, 2, 4, 8, 9, 10], 4);
  assert.equal(bins.reduce((s, b) => s + b.count, 0), 7);

  const reg = linearRegression([[1, 2], [2, 4], [3, 6]]);
  assert.equal(Math.round(reg.slope), 2);
  assert.equal(reg.r2, 1);

  const headers = ['item', 'qty', 'price'];
  const rows = [['Motor', 4, 3.5], ['Wheel', 12, 1.25], ['Sensor', 3, 4.75]];
  const ds = extractChartDataset(headers, rows);
  assert.equal(ds.columns[0].isNumeric, false);
  assert.equal(ds.columns[1].isNumeric, true);

  for (const type of ['bar', 'line', 'scatter', 'histogram']) {
    const out = renderChartSvg({ type, title: 'Parts', headers, rows, xCol: type === 'scatter' ? 1 : 0, yCol: 2 });
    assert.equal(out.error, '');
    assert.equal(out.svg.includes('<svg'), true, type);
    assert.equal(out.svg.includes('Parts'), true, type);
  }
});

test('large sheets retain the last record through calculation and CSV round trips', () => {
  const rows = [['ID','Amount'], ...Array.from({length: MAX_ROWS - 1}, (_,i) => [i+1, 1])];
  const cells = rowsToCells(parseCsv(toCsv(rows)));
  assert.deepEqual(sheetRows(cells), rows);
  cells.C1 = '=SUM(B2:B10000)';
  assert.equal(computeSheet(cells).get('C1'), MAX_ROWS - 1);
  assert.throws(() => rowsToCells([...rows, [1]]), RangeError);
  assert.throws(() => rowsToCells([Array(MAX_COLS + 1).fill('x')]), RangeError);
  assert.throws(() => parseCsv('a,"broken'), /Unclosed/);
});
