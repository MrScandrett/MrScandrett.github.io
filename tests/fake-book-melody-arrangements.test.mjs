import test from 'node:test';
import assert from 'node:assert/strict';
import {pianoFollow} from '../src/fake-book/voicing.mjs';
import {respell} from '../src/fake-book/pitches.mjs';
import {chordTones} from '../src/fake-book/chords.mjs';
import {violinGuide} from '../src/fake-book/violin-guide.mjs';
import {arrangeViolin} from '../src/fake-book/violin-styles.mjs';
import mv from '../assets/js/lessons/fake-book-melody.js';
const chords=[{root:{l:4,a:0},start:0,dur:4,q:''},{root:{l:0,a:0},start:4,dur:4,q:''}];
const events=[74,67,69,71,72,74,76,79].map((m,i)=>({start:i,dur:1,p:respell(m)}));
test('piano follows passing tones and keeps accompanying notes in the chord',()=>{
  const plan=pianoFollow(chords,events);
  assert.equal(plan.attacks.length,8);
  for(const a of plan.attacks){
    assert.equal(a.notes.at(-1),a.event.p.midi);
    assert.ok(a.notes.length>=3);
    assert.ok(a.notes.slice(0,-1).every((m,i)=>m<a.notes[i+1] && chordTones(chords[a.ci]).some(t=>t.pc===m%12)));
  }
  assert.deepEqual(plan.voicings[1],plan.byNote.get(events[4]));
});
test('held melody carries across chord changes and rests fall back to chord voicings',()=>{
  const held=pianoFollow(chords,[{start:3,dur:2,p:respell(71)}]);
  assert.deepEqual(held.attacks.map(a=>[a.start,a.end,a.notes.at(-1)]),[[3,4,71],[4,5,71]]);
  assert.equal(pianoFollow(chords,[]).voicings.length,2);
});
for(const style of ['drone','thirds','sixths','accents']) test('adjacent violin strings in '+style,()=>{
  const guide=violinGuide(events,mv,1,'auto');
  arrangeViolin(guide,events,chords,{l:4,a:0},style,mv);
  assert.ok(guide.pairs>0);
  for (const {index,spot,lower} of guide.steps) {
    if (!lower) continue;
    assert.equal(lower.s,spot.s-1);
    assert.equal(lower.pos,spot.pos);
    assert.equal(lower.p.midi,mv.V_OPEN[lower.s]+lower.off);
    assert.ok(lower.p.midi<events[index].p.midi);
    if (style==='drone') assert.equal(lower.finger,0);
    if (style==='thirds'||style==='sixths') assert.equal(events[index].p.dia-lower.p.dia,style==='thirds'?2:5);
  }
});
