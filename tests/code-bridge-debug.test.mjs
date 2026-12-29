import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('debug lab checks every alternative and exports only measured results',async()=>{
  const dom=new JSDOM(readFileSync('lessons/computer-science/foundations/ai-coding-workflow.html','utf8'),{runScripts:'outside-only'});
  const w=dom.window;
  let report;
  w.URL.createObjectURL=blob=>{report=blob;return 'blob:report';};
  w.HTMLAnchorElement.prototype.click=()=>{};
  w.Blob=Blob;
  w.eval(readFileSync('assets/js/code-bridge/debug-lab.mjs','utf8'));
  const el=id=>w.document.getElementById('debug-'+id);
  const change=(key,value)=>{el(key).value=value;el(key).onchange();};
  const failures=()=>el('results').querySelectorAll('[data-pass=false]').length;
  el('run').click();
  assert.equal(el('patch').disabled,true);
  assert.equal(el('table').hidden,true);
  for(const [i,correct] of [2,1,2].entries()){
    el('cases').children[i].click();
    change('pick',2);
    el('run').click();
    assert.equal(failures(),1);
    assert.equal(el('results').rows[2].dataset.pass,'false');
    for(const patch of [3-correct,correct]){
      change('patch',patch);
      el('run').click();
      assert.equal(failures()===0,patch===correct);
    }
    el('note').value='Evidence '+i;
    el('note').oninput();
  }
  assert.match(el('progress').textContent,/3\/3 fixes passing/);
  el('cases').children[0].click();
  assert.equal(el('note').value,'Evidence 0');
  change('patch',0);
  assert.match(el('progress').textContent,/2\/3 fixes passing/);
  el('save').click();
  const text=await report.text();
  assert.match(text,/FAIL Falling at −3 · expected -3 · got 12/);
  assert.match(text,/Untested selection: player.velocity > 0/);
  assert.match(text,/Handoff: Evidence 2/);
  dom.window.close();
});
