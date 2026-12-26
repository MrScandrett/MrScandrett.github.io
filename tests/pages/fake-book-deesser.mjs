import assert from 'node:assert/strict';
import {singGroup} from '../../src/fake-book/vocal-ensemble.mjs';
import {singers} from '../../src/fake-book/singer.mjs';
globalThis.window={};
await import('../../assets/js/lessons/daisy-bell.js');

const view={concert:[{p:{midi:64},src:0,start:0,dur:1}],
  concertChords:[{root:{l:0,a:0},q:'',start:0}]};
function samples(text,singerVoice,singerGroup,singerDeEss){
  const data=new Float32Array(11025);
  const ctx={
    createBuffer:(_,n)=>{const buffer=new Float32Array(n);return {getChannelData:()=>buffer};},
    createGain:()=>({gain:{},connect(){}}),
    createBufferSource:()=>({connect(g){this.level=g.gain;},start(){
      this.buffer.getChannelData().forEach((v,i)=>data[i]+=v*this.level.value);
    }})
  };
  const opts={singerGroup,singerVoice,singerDeEss,singerDiction:50,singerLevel:70,
    singerRoom:0,singerTone:50,singerVibrato:35,singerPartner:'tenor',singerBlend:60};
  assert.ok(singGroup(ctx,null,0,.5,view,0,[{text}],opts,()=>{}));
  assert.ok(data.every(Number.isFinite));
  return data;
}
const power=a=>a.reduce((sum,x)=>sum+x*x,0)/a.length;
for(const word of ['six','shine','two']){
  const changes=[];
  for(const voice of Object.keys(singers)) for(const group of ['solo','duet','satb','backing']){
    const energy=amount=>power(samples(word,voice,group,amount).slice(0,word==='two'?940:1600));
    const dry=energy(0),normal=energy(undefined),strong=energy(100);
    assert.ok(dry>normal && normal>strong && strong>0,voice+' '+group+' '+word);
    changes.push(10*Math.log10(normal/dry));
  }
  console.log(word,changes.length,'comparisons, mean change', (changes.reduce((a,b)=>a+b)/changes.length).toFixed(1),'dB');
}
assert.deepEqual(samples('a','classic','solo',0),samples('a','classic','solo',100));
