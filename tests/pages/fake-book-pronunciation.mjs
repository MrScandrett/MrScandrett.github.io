import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {planVerse} from '../../src/fake-book/pronunciation.mjs';

const require=createRequire(import.meta.url);
const {forTune}=require('../../assets/js/lessons/fake-book-lyrics.js');
globalThis.window={};
await import('../../assets/js/lessons/daisy-bell.js');
const engine=window.DaisyBell;
const {tunes}=JSON.parse(readFileSync(new URL('../../data/fake-book.json',import.meta.url)));
let songs=0, verses=0, notes=0;
const unique=new Set();
for(const tune of tunes){
  const lyrics=forTune(tune);
  if(!lyrics) continue;
  songs++;
  for(const {bySrc} of lyrics.verses){
    verses++;
    const plan=planVerse(bySrc);
    for(const index of Object.keys(bySrc)){
      const phones=plan[index];
      assert.ok(phones && [...phones].some(engine.isVowel),tune.id+' '+index+' '+phones);
      for(const p of phones) assert.ok(engine.formants(p)||engine.hissFreq(p),tune.id+' '+p);
      unique.add(phones);
      notes++;
    }
  }
}
assert.deepEqual(planVerse({0:{text:'spi',hyphen:true},2:{text:'der'}}),{0:'spAI',2:'dR'});
assert.deepEqual(planVerse({0:{text:'light',extendsTo:[1,2]},1:{extend:true,from:0},2:{extend:true,from:0}}),{0:'lA',1:'A',2:'AIt'});
for(const pronunciation of unique){
  const {tracks,rate}=engine.render(60,true,[{start:0,end:.09,midi:64,phones:[...pronunciation]}],1,{articulation:1.45});
  assert.equal(tracks[1].length,Math.ceil(.09*rate));
  assert.ok(tracks[1].every(Number.isFinite)&&tracks[2].every(Number.isFinite));
  assert.ok(tracks[1].some(x=>Math.abs(x)>.00001),pronunciation);
}
console.log({songs,verses,notes,unique:unique.size});
