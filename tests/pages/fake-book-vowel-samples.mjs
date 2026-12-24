import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareRhythm} from '../../src/fake-book/rhythm-sounds.mjs';
import {analyzeVowel,useVowel,vowelLayer} from '../../src/fake-book/vowel-samples.mjs';
import {sing} from '../../src/fake-book/singer.mjs';

globalThis.window={};
await import('../../assets/js/lessons/daisy-bell.js');
globalThis.document={baseURI:'https://example.org/lessons/music/theory/fake-book.html'};
const sf=readFileSync(new URL('../../assets/vendor/alphatab/soundfont/sonivox.sf2',import.meta.url));
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>sf.buffer.slice(sf.byteOffset,sf.byteOffset+sf.byteLength)});
let rendered;
const ctx={
  createBuffer(_,n,sampleRate){
    const data=new Float32Array(n);
    return {sampleRate,duration:n/sampleRate,getChannelData:()=>data};
  },
  createGain:()=>({gain:{},connect(){}}),
  createBufferSource:()=>({connect(){},start(t){assert.equal(t,.25);rendered=this.buffer.getChannelData(0);}})
};
function render(text,midi,singerSample,singerVoice='classic'){
  const opts={singerSample,singerVoice,singerTone:50,singerLevel:70,singerRoom:0,singerVibrato:0};
  sing(ctx,null,.25,.8,midi,[{text}],0,opts,()=>{});
  assert.equal(rendered.length,17640);
  assert.ok(rendered.every(Number.isFinite));
  return rendered;
}
assert.deepEqual(render('six',64,100),render('six',64,0));
await prepareRhythm(ctx);
for(const pitch of [48,59,67,72,82]){
  for(const word of ['star','two']){
    const wet=render(word,pitch,100),dry=render(word,pitch,0);
    assert.deepEqual(wet.slice(0,940),dry.slice(0,940));
    if(pitch===82 && word==='two') assert.deepEqual(wet,dry);
    else assert.notDeepEqual(wet,dry,word+' '+pitch);
    for(const id of ['robot','vintage']) assert.deepEqual(render(word,pitch,100,id),render(word,pitch,0,id));
  }
}
assert.throws(()=>analyzeVowel(ctx.createBuffer(1,44100,44100)));
for(const hz of [110,220,329.63,440]){
  const input=ctx.createBuffer(1,48000,48000);
  const a=input.getChannelData(0);
  for(let i=0;i<a.length;i++) a[i]=.5*Math.sin(2*Math.PI*hz*i/48000);
  const sample=analyzeVowel(input);
  assert.ok(Math.abs(sample.hz-hz)<.5);
  useVowel(sample);
  assert.equal(vowelLayer(ctx,60,{}).ah,sample);
  const dry=render('a',64,0), wet=render('a',64,100);
  const signal=wet.map((v,i)=>v-(1-.55*.72)*dry[i]);
  let rises=0;
  for(let i=2206;i<15435;i++) if(signal[i-1]<0 && signal[i]>=0) rises++;
  assert.ok(Math.abs(rises/.6-329.63)<3);
  useVowel(null);
}
console.log('Vowel samples, fallback, untouched consonants, custom loop pitch and synthetic voices passed.');
