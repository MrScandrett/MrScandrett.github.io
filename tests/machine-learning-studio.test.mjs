import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

function studio() {
  const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
  const {window} = new JSDOM(read('lessons/computer-science/artificial-intelligence/machine-learning-studio.html'), {runScripts:'outside-only'});
  window.eval(read('assets/js/machine-learning-studio.js'));
  return id => window.document.getElementById(id);
}

test('same split compares memorization and generalization', () => {
  const get=studio();
  const scores=()=>get('scores').textContent;
  assert.match(scores(),/56 \/ 56Test79%19 \/ 24/);
  get('k').value='5';
  get('k').onchange();
  assert.match(scores(),/50 \/ 56Test83%20 \/ 24/);
  const before=get('field').innerHTML;
  get('shuffle').click();
  assert.notEqual(get('field').innerHTML,before);
  get('undo').click();
  assert.equal(get('field').innerHTML,before);
  get('split').value='50%';
  get('split').onchange();
  assert.match(get('counts').textContent,/40 train · 40 test/);
});

test('custom points, holdout, probing, erase and undo', () => {
  const get=studio();
  get('preset').value='Blank';
  get('reset').click();
  const apply=(tool,x)=>{
    get('brush').children[tool].click();
    get('x').value=x;
    get('apply').click();
  };
  apply(0,5);
  apply(0,10);
  assert.match(get('hint').textContent,/both colors/);
  apply(1,90);
  apply(1,95);
  assert.match(get('counts').textContent,/2 train · 2 test/);
  assert.match(get('scores').textContent,/Test100%/);
  apply(3,15);
  assert.match(get('report').textContent,/Blue predicted/);
  get('method').selectedIndex=1;
  get('method').onchange();
  apply(3,85);
  assert.match(get('report').textContent,/Gold predicted/);
  apply(2,90);
  assert.match(get('counts').textContent,/1 test/);
  get('undo').click();
  assert.match(get('counts').textContent,/2 test/);
});
