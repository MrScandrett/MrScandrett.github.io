import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {scaleModel,chartEntry} from '../src/fake-book/charts.mjs';
import {parseKey,noteName} from '../src/fake-book/pitches.mjs';
import {chordName} from '../src/fake-book/chords.mjs';
const window={};
runInNewContext(readFileSync('assets/js/lessons/scale-library.js','utf8'),{window,document:{querySelector:()=>null}});
const scales=window.FakeBookScales;
const C=parseKey('C');
test('each library scale produces only in-scale tones in every key',()=>{
  assert.equal(scales.length,34);
  for(const key of 'C Db D Eb E F F# Gb G Ab A Bb B C#'.split(' '))for(const scale of scales){
    const model=scaleModel(parseKey(key),scale.formula);
    for(const n of [3,4]){
      const chords=model.harmonize(n);
      if(model.seven)assert.equal(chords.length,7);
      for(const c of chords){
        assert.equal(c.tones.length,n);
        assert.ok(c.tones.every(p=>model.notes.includes(p)&&!noteName(p).includes('undefined')));
      }
    }
  }
});
test('major and harmonic minor preserve quality and raised leading tone',()=>{
  assert.deepEqual(scaleModel(C,scales[0].formula).harmonize(4).map(chordName),['Cmaj7','Dm7','Em7','Fmaj7','G7','Am7','Bø7']);
  const a=scaleModel(parseKey('A'),scales[7].formula);
  assert.deepEqual(a.harmonize(3).map(chordName),['Am','B°','C+','Dm','E','F','G♯°']);
});
test('song cards group repeated chords, filter symbols and retain bar order',()=>{
  const doc=new JSDOM('').window.document;
  const ctx={title:'<Test>',key:C,scales,edit:()=>null,chords:['C','G','C'].map((k,i)=>({root:parseKey(k),q:'',bar:i+1}))};
  const s={song:true,instrument:'none',barsUsed:true};
  const render=()=>chartEntry(doc,s,ctx).html;
  assert.match(render(),/Bars 1, 3/);
  assert.match(render(),/&lt;Test&gt;/);
  s.selected=['C'];s.order='changes';
  assert.equal(render().match(/fb-chart-card/g).length,2);
  assert.doesNotMatch(render(),/Bar 2/);
  s.selected=[];assert.throws(render,/at least one/);
});
