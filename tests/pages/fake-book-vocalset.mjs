import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareLibrary,libraryReady,vowelLayer} from '../../src/fake-book/vowel-samples.mjs';
globalThis.window={};
globalThis.document={baseURI:'https://example.org/lessons/music/theory/fake-book.html'};
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(readFileSync(new URL('../..'+url.pathname,import.meta.url)))});
await import('../../assets/js/lessons/daisy-bell.js');
await prepareLibrary();
assert.ok(libraryReady());
const engine=window.DaisyBell;
const power=x=>x.reduce((sum,v)=>sum+v*v,0)/x.length;
const clips=new Set();
let maxError=0;
for(const singerBank of ['warm','balanced','bright']){
  for(const midi of [60,66,72]){
    const options={singerBank,singerSample:100,singerDynamics:0};
    const params={phrasePosition:0,phraseFraction:1,articulation:1};
    const render=(phones,strength)=>engine.render(60,true,[{start:0,end:.48,midi,phones}],0,
      {...params,samples:vowelLayer(null,midi,{...options,singerStrength:strength})});
    const layer=vowelLayer(null,midi,options);
    for(const phone of 'Aeiou'){
      const key=layer.keys[phone];
      for(const row of [layer.low,layer.high]){
        const clip=row[key];
        clips.add(clip);
        const {data,step}=clip;
        const n=Math.round(step);
        let best=0,bestError=Infinity;
        for(let d=n-3;d<=n+3;d++){
          let error=0;
          for(let i=0;i<data.length;i++) error+=(data[i]-data[(i+d)%data.length])**2;
          if(error<bestError){best=d;bestError=error;}
        }
        maxError=Math.max(maxError,Math.abs(best-step));
        assert.ok(Math.abs(best-step)<1.2,clip.hz+' Hz');
      }
      const soft=render(['s',phone],0).tracks;
      const strong=render(['s',phone],100).tracks;
      assert.deepEqual(soft[2],strong[2]);
      assert.ok(soft[1].every(Number.isFinite) && strong[1].every(Number.isFinite));
      assert.ok(power(strong[1])>power(soft[1]));
    }
    const {tracks,cues,rate}=render(['A','i'],50);
    const seam=Math.round(cues[1].beat*rate);
    assert.ok(power(tracks[1].slice(seam-80,seam+80))>.000001);
    assert.ok(tracks[1].every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  }
}
assert.equal(clips.size,30);
console.log('30 loops tested. Maximum period error',maxError.toFixed(2),'samples. Dynamics, consonants and transitions passed.');
