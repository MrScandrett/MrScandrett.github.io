import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {pythonHints} from '../src/script-explainer/python.mjs';

function lesson(name) {
  const {window:w}=new JSDOM(readFileSync('lessons/computer-science/foundations/'+name+'.html','utf8'),
    {runScripts:'outside-only',url:'https://example.test/'});
  const $=s=>w.document.querySelector(s);
  const original=Array.from(w.document.querySelectorAll('pre'),p=>p.textContent);
  w.eval(readFileSync('assets/js/script-explainer.js','utf8'));
  if(name==='data-lab') w.eval(readFileSync('assets/js/lessons/data-lab.js','utf8'));
  return {w,$,original};
}

test('all workflows update totals, empty groups and row counts',()=>{
  const {w,$}=lesson('data-lab');
  const input=(s,v)=>{
    $(s).value=v;
    $(s).dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  // Seven worksheets, then the business workspaces, which are apps of their own (tests/visit-desk.test.mjs).
  assert.deepEqual(Array.from($('#workflow').options,o=>o.value),['0','1','2','3','4','5','6','power-paws','music-lessons']);
  for (let i=0;i<7;i++) {
    $('#workflow').value=i;
    $('#workflow').onchange();
    $('#sheet').click();
    const prior=$('#answer').textContent;
    input('td input',123);
    assert.notEqual($('#answer').textContent,prior);
    $('#feedback .syntax-token').click();
    assert.ok($('#syntax-tip').textContent.includes($('#answer').textContent));
    $('#sql').click();
    input('#filter','<');
    input('#limitQty',0);
    input('#fields','group');
    const click=word=>Array.from($('#query').querySelectorAll('.syntax-token')).find(t=>t.textContent===word).click();
    click('SUM');
    assert.match($('#syntax-tip').textContent,/no groups/);
    input('#filter','');
    click('SUM');
    assert.match($('#syntax-tip').textContent,/\$/);
    input('#fields','COUNT(*)');
    click('*');
    assert.match($('#syntax-tip').textContent,/6 of 6/);
    assert.equal($('#query').querySelectorAll('[tabindex="0"]').length,1);
  }
  w.close();
});

test('Python preserves spans, supports keyboard and ignores strings and comments',()=>{
  assert.equal(pythonHints('print("if ==") # return').size,1);
  const {w,$,original}=lesson('python-foundations');
  assert.deepEqual(Array.from(w.document.querySelectorAll('pre'),p=>p.textContent),original);
  const el=$('[data-explain] .k .syntax-token');
  el.focus();
  const key=k=>w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key:k,bubbles:true}));
  key('Enter');
  assert.ok($('.syntax-related'));
  key('ArrowRight');
  const current=w.document.activeElement;
  assert.notEqual(current,el);
  $('#syntax-tip button:last-child').click();
  assert.match($('#syntax-tip').textContent,/Original example/);
  key('Escape');
  assert.equal(w.document.activeElement,current);
  $('[data-code-hints]').click();
  assert.equal(w.localStorage.getItem('classroom.codeHints'),'off');
  assert.equal($('.syntax-token[tabindex="0"]'),null);
  w.close();
});

test('hover delay, teacher overrides, dismissal and replacement',async()=>{
  const {w,$}=lesson('python-foundations');
  const node=$('[data-explain]');
  const engine=w.ClassroomOSScriptExplainer;
  node.textContent='if x >= 2:\n    print(x)';
  engine.update(node,{notes:{0:{word:'if',note:['Teacher note','<strong>Example</strong>']}}});
  const el=node.querySelector('.syntax-token');
  el.dispatchEvent(new w.Event('pointerover',{bubbles:true}));
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.equal($('#syntax-tip'),null);
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.match($('#syntax-tip').textContent,/Teacher note<strong>/);
  engine.destroy(node);
  assert.ok($('#syntax-tip').hidden);
  assert.equal(node.textContent,'if x >= 2:\n    print(x)');
  w.close();
});

test('each star uses its own context and quoted stars stay plain',()=>{
  const {w,$}=lesson('data-lab');
  const node=$('#query');
  node.textContent="SELECT *, COUNT(*), qty * price, '*' FROM inventory; -- *";
  w.ClassroomOSScriptExplainer.update(node,{language:'sql',model:{fields:['item','qty','price','value'],group:'supplier',names:['Test'],table:'inventory'},data:[[1,'Motor',4,350,1400,1]]});
  const stars=Array.from(node.querySelectorAll('.syntax-token')).filter(el=>el.textContent==='*');
  assert.equal(stars.length,3);
  [/every column/,/every matching row/,/Multiplies/].forEach((pattern,i)=>{
    stars[i].click();
    assert.match($('#syntax-tip').textContent,pattern);
  });
  w.close();
});

test('Python prediction scoring and tracing stay independent of hints',()=>{
  const {w,$}=lesson('python-foundations');
  w.eval(readFileSync('assets/js/lessons/python-foundations.js','utf8'));
  const score=$('#scoreText').textContent;
  $('[data-explain] .syntax-token').click();
  assert.equal($('#scoreText').textContent,score);
  $('.pf-choice[data-correct]').click();
  assert.notEqual($('#scoreText').textContent,score);
  // A gated tracer stays locked after a hint and opens once its own prediction is made.
  const gated=$('[data-tracer-gate="s5-mc1"]');
  const exercise=$('[data-ex-id="s5-mc1"]');
  assert.ok(exercise,'the gate points at a real exercise');
  assert.equal(gated.dataset.locked,'true');
  exercise.querySelector('.pf-choice[data-correct]').click();
  assert.equal(gated.dataset.locked,'false');
  const status=gated.querySelector('[data-t-status]');
  const initial=status.textContent;
  gated.querySelector('[data-t-step]').click();
  assert.notEqual(status.textContent,initial);
  w.close();
});
