import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

test('portfolio report selects work, keeps image references and exports only selected projects', async t => {
  const w=new JSDOM(readFileSync('creative-portfolio.html','utf8'),{url:'https://example.org/creative-portfolio.html',runScripts:'outside-only'}).window;
  t.after(()=>w.close());
  w.setImmediate=setImmediate;
  w.eval(readFileSync('assets/vendor/jszip.min.js','utf8'));
  const project={name:'Prototype',chapter:'web',id:'a',notes:{featured:true,reflection:'I improved the layout.',before:'original',after:'final'}};
  const rows=[{id:'1',ref:'original',type:'image/png',name:'first.png'},{id:'2',ref:'final',type:'image/png',name:'last.png'}];
  const data={projects:[project,{id:'b',chapter:'web',name:'Hidden'}],entries:rows,files:new w.Blob(['test'],{type:'image/png'})};
  function request(result){
    const req={result};
    queueMicrotask(()=>req.onsuccess());
    return req;
  }
  w.indexedDB={open:()=>request({transaction:name=>({objectStore:()=>({
    getAll:()=>request(data[name]),get:()=>request(data[name]),index:()=>({getAll:()=>request(rows)})
  })})})};
  w.fetch=async path=>({ok:true,text:async()=>'',json:async()=>path.includes('compendium')?{lessons:[]}:[]});
  let downloaded;
  w.URL.createObjectURL=blob=>{downloaded=blob;return 'blob:test';};
  w.HTMLAnchorElement.prototype.click=()=>{};
  w.eval(readFileSync('assets/js/creative-portfolio.js','utf8'));
  const click=label=>[...w.document.querySelectorAll('button')].find(b=>b.textContent===label).onclick();
  await new Promise(resolve=>setImmediate(resolve));
  await click('Progress report');
  const page=w.document.querySelector('.pf-report');
  assert.match(page.textContent,/I improved/);
  assert.doesNotMatch(page.textContent,/Hidden/);
  assert.equal(page.querySelectorAll('figure').length,2);
  await click('Download portfolio ZIP');
  const zip=await w.JSZip.loadAsync(downloaded);
  assert.equal(zip.file('Project-2.zip'),null);
  const inner=await w.JSZip.loadAsync(await zip.file('Project-1.zip').async('uint8array'));
  const manifest=JSON.parse(await inner.file('portfolio.json').async('string'));
  assert.equal(manifest.notes.before,manifest.files[0].ref);
  assert.equal(manifest.notes.after,manifest.files[1].ref);
  assert.equal(manifest.notes.reflection,project.notes.reflection);
});
