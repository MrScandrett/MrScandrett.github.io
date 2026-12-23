import test from 'node:test';
import assert from 'node:assert/strict';
import {identify,sounding} from '../src/fake-book/diagram-voices.mjs';
const C={l:0,a:0}, F={l:3,a:0}, A={l:5,a:0};
test('diagram edits preserve string order and ignore omitted notes',()=>{
  assert.deepEqual(sounding([null,3,2,0,1,0],true),[48,52,55,60,64]);
  assert.deepEqual(sounding([67,null,60],false),[60,67]);
});
test('inversions, key function and altered thirds',()=>{
  const c={root:C,q:''};
  assert.equal(identify([64,67,72],c,F).name,'C/E');
  assert.equal(identify([60,63,67],c,C).name,'Cm');
  assert.equal(identify([60,64,67,70],c,F).roman,'V7');
  assert.equal(identify([60,64,70],{root:C,q:'7'},F).name,'C7 (no 5)');
});
test('ambiguous sixth and seventh respect the written harmony',()=>{
  const notes=[60,64,67,69];
  assert.equal(identify(notes,{root:C,q:'6'},C).name,'C6');
  assert.equal(identify(notes,{root:A,q:'m7'},C).name,'Am7/C');
});
