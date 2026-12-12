import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../assets/js/lessons/data-studio-analysis.mjs';
import { sheetRows, rowsToCells } from '../assets/js/lessons/data-studio-core.mjs';

test('filter and sort formula results without reordering source cells', () => {
  const cells = rowsToCells([['Item','Qty','Total'],['A',2,'=B2*3'],['B',10,'=B3*2'],['C',1,'=B4*2']]);
  const rows = sheetRows(cells);
  const result = analyze(rows,{field:2,op:'gt',query:'3',sort:2,direction:-1});
  assert.deepEqual(result.body,[['B',10,20],['A',2,6]]);
  assert.deepEqual(rows,sheetRows(cells));
  assert.equal(cells.C2,'=B2*3');
});

test('group after filtering and distinguish zero, blank and nonnumeric grades', () => {
  const rows = [['Team','Grade'],['Red',0],['red',8],['RED',''],['Blue','pending'],['','']];
  for (const [method,value] of Object.entries({sum:8,avg:4,min:0,max:8,count:3})) {
    const result = analyze(rows,{group:0,metric:1,method,query:'re'});
    assert.deepEqual(result.body,[['Red',value]]);
    assert.equal(result.total,4);
  }
  assert.deepEqual(analyze(rows,{op:'blank',field:1}).body,[['RED','']]);
  assert.deepEqual(analyze(rows,{group:0,method:'avg',metric:1}).body,[['Red',4],['Blue','']]);
});
