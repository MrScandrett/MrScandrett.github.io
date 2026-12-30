import {test} from 'node:test';
import assert from 'node:assert/strict';
import {measureVU} from '../src/music-daw/bridge.mjs';
test('reference sine settles within 0.1 VU after 300 ms',()=>{
  const sine=Array.from({length:480},(_,i)=>Math.sin(i*Math.PI/240)*10**(-18/20));
  assert.ok(Math.abs(measureVU({mean:0,peak:0},sine,300))<.1);
});
test('negative transient latches through silence while needle falls',()=>{
  const state={mean:0,peak:0};
  measureVU(state,[-1.1],100);
  assert.ok(measureVU(state,[0],1000)<-60);
  assert.equal(state.peak,1.1);
});
