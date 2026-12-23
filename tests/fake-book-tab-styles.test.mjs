import test from 'node:test';
import assert from 'node:assert/strict';
import { arrangeTab, styleTips } from '../src/fake-book/tab-styles.mjs';
import T from '../assets/js/lessons/fake-book-tab.js';

const chords = [{start:0, dur:4, rootPC:7, type:{intervals:[0,4,7,10]}}];
const melody = [74,76,79,77].map((mel,start)=>({start,mel}));
const arrange = style => arrangeTab(style,melody,chords,7,[4,4]);

test('six distinct styles keep the lead on top and honor the locked window or mark an exception',()=>{
  const results = new Set();
  for(const style of Object.keys(styleTips)){
    const onsets = arrange(style);
    const {events,dropped} = T.plan(onsets,{position:7,span:4,lock:true,avoidOpen:true,maxFret:22});
    assert.equal(dropped,0);
    results.add(JSON.stringify(events));
    for(const e of events){
      if(!e.exception) assert.ok(e.f.every(([,f])=>f>=7 && f<=10));
      if(Number.isInteger(e.start)) assert.equal(T.pitches(e.f).at(-1),melody[e.start].mel);
    }
  }
  assert.equal(results.size,6);
});
test('double stops, compact triads and dominant shells use different lower voices',()=>{
  assert.deepEqual(arrange('doubles')[0].extra,[71]);
  assert.deepEqual(arrange('triads')[0].extra,[71,67]);
  assert.deepEqual(arrange('jazz')[0].extra,[71,65]);
});
test('alternating thumb follows slash bass, meter, pickups and short chord changes',()=>{
  for(const [meter,dur,pulse] of [[[3,4],3,1],[[6,8],3,1.5],[[4,4],4,1]]){
    const pattern=arrangeTab('travis',[{start:-.5,mel:76}],[{...chords[0],bassPC:11,dur}],5,meter);
    assert.equal(pattern[0].start,-.5);
    assert.equal(pattern[1].ms[0]%12,11);
    assert.equal(pattern.find(o=>o.start===pulse).ms[0]%12,2);
    assert.ok(pattern.at(-1).start<dur);
  }
});
