import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {setTimeout as wait} from 'node:timers/promises';
import {planSql, schemaLinks, draftUpdate, queryBook} from '../assets/js/lessons/data-studio-queries.mjs';

test('plans reject multiple statements and allow quoted semicolons', () => {
  assert.throws(() => planSql('SELECT 1; DELETE FROM items;'));
  assert.throws(() => planSql('DROP TABLE items;'));
  assert.equal(planSql("SELECT ';'; -- q"),"EXPLAIN QUERY PLAN SELECT ';'; -- q");
  assert.equal(queryBook(null).tabs.length,1);
});

test('compound references and updates preserve key pairs and quoted names', () => {
  const child = {name:'a"b',type:'table',columns:[{pk:1,name:'id'},{pk:2,name:'loc'},{name:'label'}],
    foreignKeys:[{id:0,seq:0,from:'id',table:'p'},{id:0,seq:1,from:'loc',table:'p'}]};
  const parent = {name:'p',columns:[{pk:2,name:'city'},{pk:1,name:'key'}],foreignKeys:[]};
  const links = schemaLinks([child,parent]);
  assert.equal(links.length,1);
  assert.match(links[0].sql,/c\."id" = p\."key"\n AND c\."loc" = p\."city"/);
  const cols = ['id','loc','label'];
  const sql = draftUpdate(child,cols,[1,'FL',null],'label',"O'Brien");
  assert.ok(sql.includes('UPDATE "a""b"'));
  assert.ok(sql.includes("O''Brien"));
  assert.ok(sql.includes('"id" = 1 AND "loc" = \'FL\' AND "label" IS NULL'));
  assert.throws(() => draftUpdate(child,cols,[null,'FL',null],'label','x'));
});

test('SQL workspace preserves drafts, explains joins, previews updates and restores saved queries', async t => {
  const html = readFileSync(new URL('../lessons/computer-science/office/data-studio.html',import.meta.url),'utf8');
  const {window} = new JSDOM(html,{pretendToBeVisual:true});
  t.after(async () => { await wait(450); window.close(); });
  const {document} = window;
  const el = id => document.getElementById(id);
  Object.assign(globalThis,{window,document,location:window.location,Option:window.Option,confirm:()=>true,
    ResizeObserver:class {observe(){}},requestAnimationFrame:window.requestAnimationFrame.bind(window)});
  for (const d of document.querySelectorAll('dialog')) {
    d.showModal = () => d.open = true;
    d.close = () => d.open = false;
  }
  const init = createRequire(import.meta.url)('../assets/vendor/sqljs/sql-wasm.js');
  window.initSqlJs = () => init();
  await import('../assets/js/lessons/data-studio.js');
  for (let i=0;i<100 && !el('status').textContent.startsWith('Ready');i++) await wait(20);
  el('tabData').click();
  const area = el('sql');
  area.value = 'SELECT 42;\n-- Keep my draft';
  area.dispatchEvent(new window.Event('input'));
  el('saveQuery').click();
  el('queryName').value = 'First';
  el('queryForm').dispatchEvent(new window.Event('submit',{cancelable:true}));
  el('addQuery').click();
  await el('sample').onclick();
  assert.match(el('queryInfo').textContent,/6 rows/);
  el('queryTabs').firstChild.click();
  assert.match(area.value,/Keep my draft/);
  el('schemaSearch').value = 'qty';
  el('schemaSearch').oninput();
  const items = [...el('tables').children];
  assert.equal(items.filter(n=>!n.hidden).length,1);
  el('relationships').click();
  document.querySelector('.ds-relation button').click();
  assert.match(area.value,/JOIN "suppliers"/);
  await el('run').onclick();
  const before = el('results').textContent;
  await el('explainSql').onclick();
  assert.match(el('dbBody').textContent,/SCAN|SEARCH/);
  assert.equal(el('results').textContent,before);
  el('dbClose').click();
  await el('tables').querySelector('.ds-tbl-btn').onclick();
  const button = el('results').querySelector('td button');
  button.click();
  const input = el('dbBody').querySelector('input');
  input.value = "Teacher's motor";
  input.oninput();
  el('dbBody').querySelector('button').click();
  assert.match(area.value,/UPDATE "inventory"/);
  assert.doesNotMatch(el('results').textContent,/Teacher/);
  await el('run').onclick();
  assert.match(el('results').textContent,/Teacher's motor/);
  let saved;
  const old = URL.createObjectURL;
  URL.createObjectURL = blob => { saved = blob; return 'blob:test'; };
  window.HTMLAnchorElement.prototype.click = () => {};
  await el('save').onclick();
  URL.createObjectURL = old;
  await el('new').onclick();
  assert.equal(el('savedQueries').options.length,1);
  Object.defineProperty(el('open'),'files',{value:[{name:'test.datastudio.json',text:()=>saved.text()}]});
  await el('open').onchange();
  assert.match(area.value,/UPDATE "inventory"/);
  assert.ok(el('sqlHistory').options.length > 2);
  el('savedQueries').value = '0';
  el('savedQueries').onchange();
  assert.equal(area.value,'SELECT 42;\n-- Keep my draft');
});

test('worker plans preserve cached pages and do not execute the explained write', async () => {
  const {runInNewContext} = await import('node:vm');
  const init = createRequire(import.meta.url)('../assets/vendor/sqljs/sql-wasm.js');
  const script = readFileSync(new URL('../assets/js/lessons/data-studio-sql-worker.js',import.meta.url),'utf8');
  let reply;
  const self = {postMessage(message){ reply = message; }};
  runInNewContext(script,{self,URL,performance,importScripts(){},initSqlJs:()=>init()});
  async function send(cmd,payload) {
    await self.onmessage({data:{id:1,cmd,payload}});
    assert.ok(reply.ok,reply.error);
    return reply.data;
  }
  await send('init',{wasmBase:'https://example.invalid/'});
  await send('open',{});
  const output = await send('exec',{sql:`
    CREATE TABLE parent (id INTEGER PRIMARY KEY);
    CREATE TABLE child (id INTEGER PRIMARY KEY, ref INTEGER REFERENCES parent);
    INSERT INTO parent VALUES (1);
    INSERT INTO child VALUES (1,1),(2,1);
    SELECT * FROM child ORDER BY id;`,pageSize:1});
  const [link] = schemaLinks(output.schema.tables);
  assert.match(link.sql,/c\."ref" = p\."id"/);
  const steps = await send('plan',{sql:planSql('DELETE FROM child WHERE id=2')});
  assert.match(steps[0][3],/SEARCH/);
  const page = await send('page',{resultIndex:0,offset:1});
  assert.equal(page.rows[0][0],2);
  const result = await send('exec',{sql:link.sql});
  assert.equal(result.results[0].totalRows,2);
});
