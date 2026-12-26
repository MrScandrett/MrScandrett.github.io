import assert from 'node:assert/strict';
import {planPhrases} from '../../src/fake-book/vocal-phrases.mjs';
import {sing,singers} from '../../src/fake-book/singer.mjs';
globalThis.window={};
await import('../../assets/js/lessons/daisy-bell.js');

const notes=[-.5,0,1,2,4,5].map((start,src)=>({start,src}));
const events=notes.map(({src})=>({idx:src,dur:src?1:.5}));
const lyrics=[{text:'the'},{text:'light,',extendsTo:[2]},{extend:true,from:1},
  {text:'of'},{text:'the'},{text:'sun'}];
const plan=planPhrases(events,notes,lyrics,.5);
assert.deepEqual([...plan.values()].map(p=>[p.joinIn,p.joinOut,p.inhale]),[
  [false,true,false],[true,true,false],[true,false,true],
  [false,false,true],[false,true,false],[true,false,false]
]);
const loop=planPhrases(events.slice(1,5),notes,lyrics,.5);
assert.equal(loop.get(1).joinIn,false);
assert.equal(loop.get(4).joinOut,false);
assert.equal(loop.get(4).inhale,false);
const node=()=>({gain:{},connect(){},start(t){assert.equal(t,1.125);}});
let samples;
const ctx={createGain:node,createBufferSource:node,
  createBuffer:(_,n)=>({getChannelData:()=>samples=new Float32Array(n)})};
function render(index,settings={}){
  const opts={singerTone:50,singerRoom:0,singerLevel:70,singerVibrato:35,...settings};
  assert.ok(sing(ctx,null,1.125,.5,64,lyrics,index,opts,()=>{},0,62,null,plan.get(index)));
  if(index===3 && opts.singerBreathing!==0) {
    // Only this note has a written rest. Keep 15 ms clear before the next onset.
    assert.ok(samples.length>11025 && samples.length<=Math.ceil(.985*22050));
  } else assert.equal(samples.length,11025);
  assert.ok(samples.every(Number.isFinite));
  return samples;
}
for(const singerVoice of Object.keys(singers)){
  for(const {idx} of events) render(idx,{singerVoice});
}
const energy=arr=>arr.reduce((s,v)=>s+v*v,0);
assert.ok(energy(render(2).slice(-1000))<energy(render(2,{singerBreathing:0}).slice(-1000)));
assert.ok(energy(render(2).slice(-1000))>0);
assert.notEqual(energy(render(1)),energy(render(1,{singerDynamics:0})));
assert.notEqual(energy(render(1)),energy(render(1,{singerLegato:0})));
assert.deepEqual(render(3),render(3,{singerLegato:0}));
const resting=render(3);
assert.deepEqual(resting.slice(0,11025),render(3,{singerBreathing:0}));
assert.ok(energy(resting.slice(11025))>0);
assert.equal(plan.get(2).syllableAge,.5);
console.log('Phrase boundaries, note timing and expression checks passed for 13 voices.');
