import test from 'node:test';
import assert from 'node:assert/strict';
import { backup, unpack } from '../assets/js/office/backup.mjs';

test('OfficeOS backup preserves folder relationships, SQL bytes and all three editors', () => {
  const files = [
    {kind:'folder', id:'p', title:'Flights'},
    {kind:'doc', title:'Report', folder:'p', starred:true, data:{html:'<b>Å</b>'}},
    {kind:'deck', title:'Talk', folder:'p', data:{slides:[{elements:[]}]}},
    {kind:'book', title:'Trials', folder:'p', data:{project:{sheets:[{cells:{A1:'Trial'}}]}, queries:{active:1}, database:Uint8Array.of(0,255,127)}},
    {kind:'doc', title:'Trash', deleted:1}
  ];
  const json = backup(files);
  const result = unpack(json);
  assert.equal(result.length,4);
  assert.equal(result[1].starred,true);
  assert.notEqual(result[0].id,'p');
  assert.notEqual(result[0].id,unpack(json)[0].id);
  for (let i=1;i<4;i++) {
    assert.equal(result[i].folder,result[0].id);
    assert.deepEqual(result[i].data,files[i].data);
  }
});
test('rejects unrelated files and broken workbooks before importing', () => {
  assert.throws(() => unpack('{}'));
  assert.throws(() => unpack(backup([{kind:'book',title:'Bad',data:{project:{sheets:[]}}}])));
});
