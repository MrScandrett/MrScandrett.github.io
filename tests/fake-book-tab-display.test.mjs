import test from 'node:test';
import assert from 'node:assert/strict';
import { voiceMap, positionCues, tabMetrics } from '../src/fake-book/tab-display.mjs';

const tuning = [76,71,67,62,57,52];
const chord = {arranged:true,mel:74,ms:[74,67],extra:[71]};
test('routed notes preserve their voices when a lower string is omitted',()=>{
  const f = [[3,7],[4,9],[5,10]];
  assert.deepEqual(voiceMap({f},chord,tuning),{3:'melody',4:'harmony',5:'bass'});
  assert.deepEqual(voiceMap({f:f.slice(0,2)},chord,tuning),{3:'melody',4:'harmony'});
  assert.deepEqual(voiceMap({f},null,tuning),{});
});
test('offbeat plucks can be harmony even when played alone',()=>{
  const e = {f:[[4,9]]};
  for (const pickingVoice of ['harmony','bass']) {
    assert.equal(voiceMap(e,{arranged:true,free:true,mel:null,pickingVoice,ms:[71]},tuning)[4],pickingVoice);
  }
});
test('neck cue skips repeated positions',()=>{
  const cues=positionCues([5,5,7,7,3].map(home=>({home})));
  assert.deepEqual(cues.map(c=>c.next),[7,7,3,3,null]);
});
test('paper settings preserve on-screen choices and make space for note names',()=>{
  const settings={tabColors:true,tabNames:true,tabPick:true,tabSize:1.4,tabSpace:1.5};
  const paper=tabPaper=>tabMetrics({...settings,paperBars:0,tabPaper});
  assert.equal(paper('student').colors,false);
  assert.ok(paper('student').digits && paper('student').names);
  assert.ok(!paper('plain').names && !paper('plain').digits && !paper('plain').colors);
  assert.ok(paper('color').colors);
  assert.ok(paper('color').gap>paper('plain').gap);
  assert.ok(tabMetrics(settings).colors);
});
