import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleRows, editProject } from '../assets/js/drive-sync/project-shelf.mjs';
import { toolForKey } from '../assets/js/drive-sync/tools.mjs';

test('pins come first, active favorites exclude archived and trashed projects', () => {
  const rows = [{name:'A',updated:'2026-01-01'}, {name:'B',pin:true}, {name:'C',updated:'2026-02-01',favorite:true},
    {name:'D',favorite:true,folder:'trash'}, {name:'E',folder:'archive'}];
  const names = folder => visibleRows(rows,folder).map(r => r.name);
  assert.deepEqual(names('active'), ['B','C','A']);
  assert.deepEqual(names('favorite'), ['C']);
  assert.deepEqual(names('trash'), ['D']);
  assert.deepEqual(names('archive'), ['E']);
  assert.equal(toolForKey('mw-shelf:v1:portfolio:abc'), null);
});

// Exercise the request callbacks without a browser. Only commit staged writes on completion.
function database(t, original, attachment) {
  const staged = { projects:[], entries:[], files:[] };
  const request = result => {
    const req = {result};
    queueMicrotask(() => req.onsuccess());
    return req;
  };
  const db = { close() {}, transaction() {
    const tx = {
      objectStore(name) {
        return {
          get: () => request(name === 'files' ? attachment : original),
          index: () => ({getAll: () => request([{project:original.id,id:'old-file',name:'picture.png'}])}),
          add: (value,id) => staged[name].push({value,id}),
          put: value => staged[name].push({value}),
        };
      },
      abort() { clearImmediate(done); tx.onabort(); },
    };
    const done = setImmediate(() => tx.oncomplete());
    return tx;
  }};
  const before = globalThis.indexedDB;
  globalThis.indexedDB = {open: () => request(db)};
  t.after(() => { if (before) globalThis.indexedDB = before; else delete globalThis.indexedDB; });
  return staged;
}

test('portfolio copies link independent entries and file keys to the new project', async t => {
  const original = {id:'original',name:'Drawing',chapter:'design2d'};
  const writes = database(t, original, new Blob(['picture']));
  await editProject({...original,tool:'portfolio'},'Copy',true);
  const copy = writes.projects[0].value;
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.name,'Copy');
  assert.equal(copy.chapter,original.chapter);
  assert.equal(writes.entries[0].value.project,copy.id);
  assert.notEqual(writes.entries[0].value.id,'old-file');
  assert.equal(writes.files[0].id,writes.entries[0].value.id);
  assert.equal(await writes.files[0].value.text(),'picture');
});

test('missing portfolio file aborts the copy', async t => {
  const original = {id:'a',name:'Folder'};
  database(t,original);
  await assert.rejects(editProject({...original,tool:'portfolio'},'Copy',true));
});

test('Web Studio rename preserves content and refuses stale edits', async t => {
  const original = {id:'site',title:'Site',files:{'index.html':'hello'},updated:'2026-01-01'};
  const writes = database(t,original);
  const row = {tool:'web-studio',id:'site',name:'Site',updated:original.updated};
  await assert.rejects(editProject({...row,updated:'2025-01-01'},'Old',false));
  await editProject(row,'New',false);
  assert.equal(writes.projects.length,1);
  assert.equal(writes.projects[0].value.title,'New');
  assert.equal(writes.projects[0].value.id,'site');
  assert.deepEqual(writes.projects[0].value.files,original.files);
});

test('explorer combines subjects, folders and search, and keeps undated work out of recent', () => {
  const rows = [
    {name:'Site 10',tool:'web-studio',collection:'Class',updated:'2026-12-01'},
    {name:'Site 2',tool:'portfolio',chapter:'design2d',pin:true},
    {name:'Site 1',tool:'portfolio',chapter:'web',folder:'trash',updated:'2026-12-02'}
  ];
  assert.deepEqual(visibleRows(rows,'active',{query:'CLASS site',subject:'Web Design',collection:'+Class'}),[rows[0]]);
  assert.deepEqual(visibleRows(rows,'active',{collection:'-'}),[rows[1]]);
  assert.deepEqual(visibleRows(rows,'recent'),[rows[0]]);
  assert.deepEqual(visibleRows(rows,'active',{order:'name'}),[rows[1],rows[0]]);
  assert.deepEqual(visibleRows(rows,'active',{order:'old'}),[rows[0],rows[1]]);
});
