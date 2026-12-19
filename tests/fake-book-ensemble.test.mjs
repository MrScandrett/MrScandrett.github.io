import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bandBars,STYLES} from '../src/fake-book/band.mjs';
import {arrange} from '../src/fake-book/ensemble.mjs';
import {perform} from '../src/fake-book/performance.mjs';

function chart(style='swing',meter=4,overrides={}) {
  const chords=[0,3,0,4,0].map((l,i)=>({root:{l,a:0},q:'',start:i*meter,dur:meter}));
  chords[4].bass={l:2,a:0};
  return {style,meter,chords,voicings:chords.map(()=>[60,64,67]),from:1,to:5,bars:5,loop:false,pass:0,melody:[],...overrides};
}
function play(o) {
  const events=bandBars(o.style,o.chords,o.voicings,o.meter,o.from,o.to);
  return arrange(perform(events,o.style,o.meter,55,o.pass,true),o);
}
test('all styles hold the final slash bass and voiced harmony, only outside loops',()=>{
  for(const [style,s] of Object.entries(STYLES)) for(const meter of s.meters){
    const o=chart(style,meter), last=meter*4;
    const events=play(o);
    assert.ok(events.every(e=>e.t>=0 && e.t<5*meter && (!e.dur || (e.dur>0 && e.t+e.dur<=5*meter+1e-6))));
    const final=events.filter(e=>e.t>=last);
    assert.equal(final.length,4);
    assert.equal(final.find(e=>e.kind==='bass').m%12,4);
    assert.equal(final.find(e=>e.kind==='pno').dur,meter);
    assert.ok(play({...o,loop:true}).some(e=>e.t>last));
  }
});
test('rock fills respect melody entrances and marked sections',()=>{
  const o=chart('rock',4,{sections:{3:'B'}});
  assert.deepEqual(play(o).filter(e=>e.name==='tomLo').map(e=>e.t),[7.75,15.75]);
  o.melody=[{p:true,start:15.5}];
  assert.deepEqual(play(o).filter(e=>e.name==='tomLo').map(e=>e.t),[7.75]);
  assert.ok(!play({...o,to:4,loop:true,pickup:1}).some(e=>e.t>=15 && e.name==='tomLo'));
});
test('piano leaves space under a busy line, answers gaps and keeps chord changes',()=>{
  const o=chart('swing',4,{melody:[0,.5,1.5,4].map(start=>({p:true,start}))});
  const piano=play(o).filter(e=>e.kind==='pno').map(e=>e.t);
  assert.ok(!piano.includes(1.5));
  assert.ok(piano.includes(0) && piano.includes(7));
  assert.ok(!play({...o,loop:true,to:2,pickup:1}).some(e=>e.kind==='pno' && e.t===7));
});
test('bass approaches a section change without overwriting the target or a late chord',()=>{
  const o=chart('rock');
  const bass=play(o).filter(e=>e.kind==='bass');
  assert.equal(Math.abs(bass.find(e=>e.t===15.5).m-bass.find(e=>e.t===16).m),2);
  o.chords.splice(4,0,{root:{l:1,a:0},q:'',start:15.5,dur:.5});
  o.voicings.splice(4,0,[62,66,69]);
  assert.equal(play(o).find(e=>e.kind==='bass' && e.t===15.5).m%12,2);
});
