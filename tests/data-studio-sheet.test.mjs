import test from 'node:test';
import assert from 'node:assert/strict';
import {displayValue, sheetView, rowOrder} from '../assets/js/lessons/data-studio-sheet.mjs';
import {computeSheet, rowsToCells, selectionStats, sheetToTable} from '../assets/js/lessons/data-studio-core.mjs';

test('number formats keep general values, dates and text distinct', () => {
  assert.equal(displayValue(0.235,'percent'),'23.5%');
  assert.equal(displayValue(-1234.56,'money'),'-$1,234.56');
  assert.equal(displayValue(12,'decimal'),'12.00');
  assert.equal(displayValue('00123','decimal'),'00123');
  assert.equal(displayValue('2024-02-29','date'),'Feb 29, 2024');
  assert.equal(displayValue('2023-02-29','date'),'2023-02-29');
});

test('combined filters retain source addresses and exclude unused worksheet rows', () => {
  const cells = rowsToCells([['Team','Points'], ['Red',7], ['Blue',9], ['RED','=B2+4'], ['Red','']]);
  const view = sheetView({columns:[{op:'equals',query:'red'},{op:'gt',query:'8'}]},2);
  const sheet = {view,rows:10000};
  const values = computeSheet(cells);
  assert.deepEqual(rowOrder(sheet,values),[0,3]);
  const visible = new Set([0,3]);
  assert.equal(selectionStats(values,{r1:0,r2:4,c1:0,c2:1},visible).sum,11);
  assert.deepEqual(sheetToTable('teams',cells,values,visible).rows,[['RED',11]]);
  view.columns[1].op = 'blank';
  assert.deepEqual(rowOrder(sheet,values),[0,4]);
  view.columns[0].query = 'green';
  assert.deepEqual(rowOrder(sheet,values),[0]);
});

test('view settings tolerate older projects and keep undo copies independent', () => {
  const view = sheetView(undefined,3);
  assert.equal(view.columns[2].format,'general');
  view.columns[1].width = 9999;
  const copy = sheetView(view,3);
  assert.equal(copy.columns[1].width,600);
  copy.columns[0].format = 'percent';
  assert.equal(view.columns[0].format,'general');
});
