import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {analyze} from '../assets/js/lessons/robot-calibration.mjs';
import {classroom} from '../assets/js/lessons/robot-classroom.mjs';
import {missions} from '../assets/js/robot-missions.mjs';

const base={kit:'car',key:'forward',cell:30,cal:{drive:1,spin:.5,slow:2,turn:193}};
test('calibration uses the correct setting and units',()=>{
  assert.equal(analyze(base,[24,25,26]).value,1.2);
  assert.equal(analyze({...base,key:'slow'},[24,25,26]).value,2.4);
  assert.equal(analyze({...base,key:'right'},[99,100,101]).value,.45);
  assert.equal(analyze({...base,key:'right',kit:'nxt'},[79,80,81]).value,217);
});
test('reject invalid samples and withhold unreliable or unsupported adjustments',()=>{
  for(const samples of [[0,0,0],[NaN,20,20],[20,20]]) assert.throws(()=>analyze(base,samples));
  for(const samples of [[20,25,30],[30,30,30],[5,5,5]]) assert.equal(analyze(base,samples).field,undefined);
  for(const kit of ['dash','nxt']) assert.equal(analyze({...base,kit},[25,25,25]).field,undefined);
});
test('download, measure, apply, retest and invalidate on grid change',t=>{
  const dom=new JSDOM(readFileSync('lessons/computer-science/robotics/robot-mission-academy.html','utf8'));
  globalThis.document=dom.window.document;
  t.after(()=>{delete globalThis.document;dom.window.close();});
  t.mock.method(globalThis,'setTimeout',fn=>fn());
  dom.window.HTMLAnchorElement.prototype.click=()=>{};
  const $=id=>document.getElementById(id);
  $('kit').value='car';
  $('drive').value='1';
  classroom()(missions[0],[],{passed:false});
  const download=()=>document.querySelector('[data-test="forward"]').click();
  download();
  assert.equal($('floor-test').hidden,false);
  for(const input of document.querySelectorAll('#floor-test input')){input.value='25';input.oninput();}
  assert.equal($('drive').value,'1');
  assert.equal($('floor-apply').hidden,false);
  $('floor-apply').click();
  assert.equal($('drive').value,'1.2');
  download();
  assert.equal(document.querySelector('#floor-test input').value,'');
  $('cell').value='50';
  $('cell').onchange();
  assert.equal($('floor-test').hidden,true);
  assert.equal($('drive').value,'');
});
