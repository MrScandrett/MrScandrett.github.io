import assert from 'node:assert/strict';
import {sing,singers} from '../../src/fake-book/singer.mjs';
import {vocalStyles} from '../../src/fake-book/vocal-styles.mjs';

globalThis.window={};
await import('../../assets/js/lessons/daisy-bell.js');
const lyrics=[{text:'shine'}];
const node=()=>({gain:{},connect(){},start(t){assert.equal(t,.25);}});
let buffer;
const ctx={createGain:node,createBufferSource:node,
  createBuffer:(_,n)=>({getChannelData:()=>buffer=new Float32Array(n)})};
let renders=0;
function render(singerVoice,singerStyle,singerStyleAmount,duration){
  const opts={singerVoice,singerStyle,singerStyleAmount,singerLevel:70,singerTone:50,
    singerVibrato:35,singerRoom:0};
  assert.ok(sing(ctx,null,.25,duration,64,lyrics,0,opts,()=>{}));
  assert.equal(buffer.length,Math.ceil(duration*22050));
  assert.ok(buffer.every(Number.isFinite));
  assert.ok(buffer.some(x=>Math.abs(x)>.001));
  renders++;
  return buffer;
}
for(const voice of Object.keys(singers)){
  for(const duration of [.085,.8]){
    const original=render(voice,undefined,undefined,duration);
    const energies=new Set();
    for(const style of Object.keys(vocalStyles)){
      assert.deepEqual(render(voice,style,0,duration),original);
      const audio=render(voice,style,100,duration);
      if(style==='neutral') assert.deepEqual(audio,original);
      energies.add(audio.reduce((sum,v)=>sum+v*v,0));
    }
    assert.equal(energies.size,Object.keys(vocalStyles).length,voice);
  }
}
console.log(renders,'style renders passed, including neutral and zero-strength equivalence.');
