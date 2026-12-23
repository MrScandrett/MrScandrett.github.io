import {parseCsv,toCsv,toTsv,colName} from '../lessons/data-studio-core.mjs';
import {xml} from './docx.mjs';
import {zipBlob} from './ui.mjs';

function checkSize(height,width) {
  if (height*width > 100000 || width > 16384) throw RangeError('Limit the table to 100,000 cells and 16,384 columns.');
}

function rectangular(rows) {
  const width = rows.reduce((n,row)=>Math.max(n,row.length),0);
  checkSize(rows.length,width);
  if (!width) throw Error('No table found.');
  return rows.map(row=>Array.from({length:width},(_,i)=>row[i] ?? ''));
}

function recordsToRows(records) {
  const keys = [...new Set(records.flatMap(record=>Object.keys(record)))];
  checkSize(records.length+1,keys.length);
  if (!keys.length) throw Error('No fields found.');
  return [keys,...records.map(record=>keys.map(key=>Object.hasOwn(record,key) ? record[key] ?? '' : ''))];
}

function xmlRows(source) {
  if (/<!DOCTYPE/i.test(source)) throw Error('Use XML without a document type declaration.');
  const doc = new DOMParser().parseFromString(source,'application/xml');
  if (doc.querySelector('parsererror')) throw Error('Invalid XML.');
  const records = Array.from(doc.documentElement.children,row=>{
    const record = Object.create(null);
    for (const attr of row.attributes) record['@'+attr.name]=attr.value;
    for (const field of row.children) {
      const key = field.tagName==='field' && field.hasAttribute('name') ? field.getAttribute('name') : field.tagName;
      if (field.children.length || Object.hasOwn(record,key)) throw Error('Use flat XML records with one value per field.');
      record[key]=field.textContent;
    }
    if (!row.children.length) record.value=row.textContent;
    return record;
  });
  return recordsToRows(records);
}

export function parseTable(source,ext) {
  if (ext==='xml') return xmlRows(source);
  if (ext==='json') {
    const records = JSON.parse(source);
    if (!Array.isArray(records) || !records.length) throw Error('Choose a JSON array of records or rows.');
    const scalar = value => value===null || typeof value!=='object';
    if (records.every(row=>Array.isArray(row) && row.every(scalar))) return rectangular(records);
    if (records.every(row=>row && typeof row==='object' && !Array.isArray(row) && Object.values(row).every(scalar))) return recordsToRows(records);
    throw Error('Use flat JSON objects or an array of rows.');
  }
  return rectangular(parseCsv(source,ext==='tsv'?'\t':','));
}

export function tableKeys(rows,header) {
  const used = new Set();
  return rows[0].map((cell,i)=>{
    const base = header && String(cell).trim() ? String(cell) : 'Column '+(i+1);
    let key = base, n = 2;
    while (used.has(key)) key = base+'_'+n++;
    used.add(key);
    return key;
  });
}

const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006';
function xlsx(rows) {
  const relationship = (kind,target) => '<Relationships xmlns="'+pkg+'/relationships"><Relationship Id="rId1" Type="'+rel+'/'+kind+'" Target="'+target+'"/></Relationships>';
  const data = rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((value,j)=>{
    const ref = colName(j)+(i+1);
    if (typeof value==='number') return '<c r="'+ref+'"><v>'+value+'</v></c>';
    if (typeof value==='boolean') return '<c r="'+ref+'" t="b"><v>'+Number(value)+'</v></c>';
    if (value.length>32767) throw Error('Excel cells can contain up to 32,767 characters.');
    return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(value).replaceAll('\r','&#13;')+'</t></is></c>';
  }).join('')+'</row>').join('');
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zipBlob({
    '[Content_Types].xml':'<Types xmlns="'+pkg+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+mime+'.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+mime+'.worksheet+xml"/></Types>',
    '_rels/.rels':relationship('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':relationship('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+main+'"><sheetData>'+data+'</sheetData></worksheet>'
  },mime+'.sheet');
}

export function tableBlob(rows,ext,header=true) {
  if (ext==='xlsx') return xlsx(rows);
  if (ext==='csv' || ext==='tsv') {
    // Keep formula-like text inert when the file opens in a spreadsheet.
    const safe = rows.map(row=>row.map(value=>typeof value==='string' && /^\s*[=+@-]/.test(value) && !/^[+-]?\d+(\.\d+)?([Ee][+-]?\d+)?$/.test(value) ? "'"+value : value));
    return new Blob([ext==='csv'?toCsv(safe):toTsv(safe)],{type:ext==='csv'?'text/csv;charset=utf-8':'text/tab-separated-values;charset=utf-8'});
  }
  const keys = tableKeys(rows,header), body = rows.slice(header?1:0);
  if (!body.length) throw Error('No data rows. Turn off the header option to include row one.');
  if (ext==='json') {
    const records = body.map(row=>Object.fromEntries(keys.map((key,i)=>[key,row[i]])));
    return new Blob([JSON.stringify(records,null,2)],{type:'application/json'});
  }
  const records = body.map(row=>'  <row>'+keys.map((key,i)=>'<field name="'+xml(key)+'">'+xml(row[i]).replaceAll('\r','&#13;')+'</field>').join('')+'</row>');
  return new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n<records>\n',records.join('\n'),'\n</records>'],{type:'application/xml'});
}
