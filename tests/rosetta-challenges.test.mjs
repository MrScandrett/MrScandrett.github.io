import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('transfer challenges have one solution each and keep evidence with the right app',async t=>{
  const w=new JSDOM(readFileSync('lessons/computer-science/graphics-and-games/tool-rosetta.html','utf8'),{runScripts:'outside-only'}).window;
  t.after(()=>w.close());
  const data=JSON.parse(readFileSync('data/tool-rosetta.json','utf8'));
  w.ToolRosetta={load:async()=>data,getSelected:(d,f)=>d.families[f].defaults};
  let report;
  w.Blob=Blob;
  w.URL.createObjectURL=blob=>{report=blob;return 'blob:download';};
  w.HTMLAnchorElement.prototype.click=()=>{};
  w.eval(readFileSync('assets/js/lessons/rosetta-challenges.mjs','utf8'));
  await new Promise(resolve=>setImmediate(resolve));
  const el=id=>w.document.getElementById('tc-'+id);
  assert.equal(el('work').hidden,false);
  function change(input,value){input.value=value;input.onchange();}
  for(const [index,answer] of [[1,2],[1,1],[1,1]].entries()){
    el('tabs').children[index].click();
    const fields=el('controls').querySelectorAll('select');
    const solutions=[];
    for(let a=0;a<fields[0].length;a++)for(let b=0;b<fields[1].length;b++){
      change(fields[0],a);
      change(fields[1],b);
      el('test').click();
      if(el('feedback').textContent.startsWith('Passed')) solutions.push([a,b]);
    }
    assert.deepEqual(solutions,[answer]);
    fields.forEach((field,i)=>change(field,answer[i]));
    el('test').click();
  }
  assert.match(el('progress').textContent,/3\/3 browser/);
  el('note').value='Four marks survived';
  el('note').oninput();
  change(el('to'),el('from').value);
  assert.notEqual(el('from').value,el('to').value);
  assert.equal(el('note').value,'');
  el('export').click();
  const text=await report.text();
  assert.ok(text.includes(data.tools.gimp.name+' · Four marks survived'));
  assert.equal(text.match(/PASS/g).length,3);
  el('reset').click();
  assert.match(el('progress').textContent,/2\/3 browser/);
});
