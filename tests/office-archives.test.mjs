import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {archiveEntries,packEntries} from '../assets/js/office/archives.mjs';

globalThis.JSZip = JSZip;
const file = (name,text) => new File([text],name);
const pack = (items,level=6) => packEntries(items,level,new AbortController().signal,()=>{});
test('mixed files survive all three compression settings with unique names',async()=>{
  const entries = await archiveEntries([file('notes.txt','piano '.repeat(100)),file('notes.txt','second'),file('図.png',new Uint8Array([0,3,254]))],false);
  for (const level of [0,6,9]) {
    const archive = await pack(entries,level);
    const items = await archiveEntries([archive],true);
    assert.deepEqual(items.map(item=>item.name),['notes.txt','notes (2).txt','図.png']);
    assert.equal(await (await items[0].read()).text(),'piano '.repeat(100));
    assert.deepEqual(new Uint8Array(await (await items[2].read()).arrayBuffer()),new Uint8Array([0,3,254]));
    const subset = await archiveEntries([await pack(items.slice(1,2))],true);
    assert.equal(await (await subset[0].read()).text(),'second');
  }
});
test('nested paths and empty files survive extraction',async()=>{
  const input = new JSZip().file('Folder/empty.txt','').file('Folder/test.csv','a,b');
  const entries = await archiveEntries([await input.generateAsync({type:'blob'})],true);
  assert.equal(entries[0].name,'Folder/empty.txt');
  assert.equal((await entries[0].read()).size,0);
  assert.equal(await (await entries[1].read()).text(),'a,b');
});
test('reject invalid archives and excessive or unsafe input',async()=>{
  const bad = new JSZip().file('../outside.txt','a');
  await assert.rejects(archiveEntries([await bad.generateAsync({type:'blob'})],true));
  await assert.rejects(archiveEntries([file('broken.zip','not a zip')],true));
  await assert.rejects(archiveEntries(Array(251).fill(file('file','x')),false));
  await assert.rejects(archiveEntries([{size:101*1024**2}],false));
});
