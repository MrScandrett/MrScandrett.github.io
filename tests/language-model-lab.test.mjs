import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {tokenize,train,predict,sample} from '../assets/js/lessons/language-model-core.mjs';

test('tokenization and context affect the actual distribution',()=>{
  assert.deepEqual(tokenize("It’s BLUE!"),['it’s','blue','!']);
  const model=train('a bird sings softly.\na whale sings loudly.');
  const run=(subject,n=8,t=1)=>predict(model,tokenize('a '+subject+' sings'),n,t);
  assert.equal(run('bird').choices[0].word,'softly');
  assert.equal(run('whale').choices[0].word,'loudly');
  assert.deepEqual(run('bird',1),run('whale',1));
  for(const rows of [run('bird').choices,run('bird').attention])
    assert.ok(Math.abs(rows.reduce((sum,row)=>sum+row.weight,0)-1)<1e-10);
  assert.ok(run('bird',8,.2).choices[0].weight>run('bird',8,2).choices[0].weight);
  assert.equal(sample(run('bird').choices,0),'softly');
  assert.equal(sample(run('bird').choices,.999),'loudly');
  assert.equal(predict(model,['unknown'],8,1).choices.length,0);
});

test('presets, sampling, manual choice, undo and live training edits',async t=>{
  const dom=new JSDOM(readFileSync(new URL('../lessons/computer-science/artificial-intelligence/language-model-lab.html',import.meta.url),'utf8'));
  globalThis.document=dom.window.document;
  t.after(()=>{delete globalThis.document;dom.window.close();});
  const get=id=>document.getElementById(id);
  await import('../assets/js/lessons/language-model-lab.mjs');
  for (let i=0;i<3;i++) {
    get('preset').selectedIndex=i;
    get('reset').click();
    const first=get('choices').querySelector('span').textContent;
    get('contrast').click();
    const second=get('choices').querySelector('span').textContent;
    assert.notEqual(first,second);
    get('context').value='1';
    get('context').onchange();
    const noContext=get('choices').textContent;
    get('contrast').click();
    assert.equal(get('choices').textContent,noContext);
    get('generate').click();
    assert.match(get('sequence').textContent,/\.$/);
    get('undo').click();
    assert.equal(get('step').disabled,false);
  }
  get('corpus').value='Hello world!';
  get('corpus').oninput();
  assert.ok(get('step').disabled);
  get('prompt').value='Hello';
  get('prompt').oninput();
  get('choices').firstChild.click();
  get('step').click();
  assert.equal(get('sequence').textContent,'Hello world!');
});
