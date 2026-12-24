import assert from 'node:assert/strict';
import {sing} from '../../src/fake-book/singer.mjs';
import {planPhrases} from '../../src/fake-book/vocal-phrases.mjs';
globalThis.window={};
await import('../../assets/js/lessons/daisy-bell.js');

const lyrics=[{text:'me',extendsTo:[1]},{extend:true,from:0}];
const notes=[{start:0,src:0},{start:1,src:1}];
const phrases=planPhrases([{idx:0,dur:1},{idx:1,dur:1}],notes,lyrics,.5);
const node=()=>({gain:{},connect(){},start(){}});
let samples;
const ctx={createGain:node,createBufferSource:node,
  createBuffer:(_,n)=>({getChannelData:()=>samples=new Float32Array(n)})};
function render(lane,index,midi,amount,part=0,gap=0,voice='classic'){
  const opts={singerVoice:voice,singerLevel:70,singerTone:50,singerVibrato:35,singerRoom:0,
    singerNatural:amount,singerPart:part};
  sing(ctx,lane,index*.5+gap,.5,midi+index*2,lyrics,index,opts,()=>{},0,midi,null,phrases.get(index));
  assert.equal(samples.length,11025);
  assert.ok(samples.every(Number.isFinite));
  return samples;
}
const lane={};
render(lane,0,60,75);
assert.notDeepEqual(render(lane,1,60,75),render({},1,60,75));
render(lane,0,60,75);
assert.deepEqual(render(lane,1,60,75,1),render({},1,60,75,1));
assert.deepEqual(render(lane,1,60,75,0,.2),render({},1,60,75));
for(const id of ['robot','vintage']){
  assert.deepEqual(render({},0,62,0,0,0,id),render({},0,62,100,0,0,id));
}
function power(a){return a.reduce((sum,x)=>sum+x*x,0)/a.length;}
function dip(amount){
  let near=0,body=0;
  for(let m=53;m<=76;m++){
    const a=render(lane,0,m,amount), b=render(lane,1,m,amount);
    near+=power(a.slice(-110))+power(b.slice(0,110));
    body+=power(a.slice(-1100,-110))+power(b.slice(110,1100));
  }
  return 10*Math.log10(near/body);
}
const before=dip(0),after=dip(75);
console.log('Mean power near connected vowel boundaries relative to surrounding tone:',before.toFixed(2),after.toFixed(2),'dB');
assert.ok(Math.abs(after)<Math.abs(before));
