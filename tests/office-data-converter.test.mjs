import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {JSDOM} from 'jsdom';
import {parseTable,tableBlob,tableKeys} from '../assets/js/office/data-converter.mjs';
import {workbook} from '../assets/js/office/office-preview.mjs';
import {unzip} from '../assets/js/office/ui.mjs';

const {window} = new JSDOM();
Object.assign(globalThis,{JSZip,document:window.document,DOMParser:window.DOMParser});
const rows = [['ID','Name','Note'],['001','Piano, "A"','Café\nA & B < 5'],['002','Cello','Tab\there']];

for (const ext of ['csv','tsv','json','xml']) {
  test(ext+' round trip',async()=>{
    const blob = await tableBlob(rows,ext);
    assert.deepEqual(parseTable(await blob.text(),ext),rows);
  });
}
test('Excel data stays in one table across multiple print sections',async()=>{
  const data = rows.map(row=>[...row,...Array.from({length:25},(_,i)=>String(i))]);
  const file = await tableBlob(data,'xlsx');
  const parts = await unzip(await file.arrayBuffer());
  const tables = [];
  assert.equal((await workbook(parts,tables)).length,4);
  assert.deepEqual(tables,[{name:'Data',rows:data}]);
});
test('flat records preserve keys, booleans and numbers',async()=>{
  const data = parseTable('[{"__proto__":"x","value":0},{"active":false}]','json');
  assert.deepEqual(data,[['__proto__','value','active'],['x',0,''],['','',false]]);
  assert.equal(JSON.parse(await tableBlob(data,'json').text())[0].__proto__,'x');
  assert.deepEqual(parseTable('<rows><row id="1"><Name>A</Name></row></rows>','xml'),[['@id','Name'],['1','A']]);
});
test('headers are optional and unique',()=>{
  assert.deepEqual(tableKeys([['ID','ID','']],true),['ID','ID_2','Column 3']);
  assert.deepEqual(tableKeys(rows,false),['Column 1','Column 2','Column 3']);
});
test('spreadsheet text cannot become a formula on export',async()=>{
  const values = [['=1+2','-12',' +SUM(1)']];
  assert.equal(await tableBlob(values,'csv').text(),"'=1+2,-12,' +SUM(1)");
  const file = await tableBlob(values,'xlsx');
  const parts = await unzip(await file.arrayBuffer());
  assert.doesNotMatch(await parts['xl/worksheets/sheet1.xml'].text(),/<f>/);
});
test('malformed or nested inputs fail clearly',()=>{
  assert.throws(()=>parseTable('"open','csv'));
  assert.throws(()=>parseTable('[{"a":{"b":1}}]','json'));
  assert.throws(()=>parseTable('<rows><row></rows>','xml'));
});
