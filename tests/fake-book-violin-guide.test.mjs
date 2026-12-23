import test from 'node:test';
import assert from 'node:assert/strict';
import MV from '../assets/js/lessons/fake-book-melody.js';
import POS from '../assets/js/lessons/fake-book-position.js';
import {violinGuide,fingerText,violinBoard} from '../src/fake-book/violin-guide.mjs';
const notes=ms=>ms.map((midi,start)=>({start,p:midi?{midi}:null}));
test('first-position open A and stopped A on D have the same pitch',()=>{
  const a=notes([69]);
  const open=violinGuide(a,MV,1,'open').steps[0];
  const stopped=violinGuide(a,MV,1,'stopped').steps[0];
  assert.equal(fingerText(open.spot),'A0');
  assert.equal(fingerText(stopped.spot),'D4');
  const pin=violinGuide(a,MV,1,'open',{[open.id]:stopped.spot.key}).steps[0];
  assert.equal(pin.pinned,true);
  assert.equal(fingerText(pin.spot),'D4');
});
test('low and high fingers, rests, local exceptions and out-of-range notes',()=>{
  const plan=violinGuide(notes([56,0,68,86,68,54]),MV,1,'auto');
  assert.equal(fingerText(plan.byIndex[0].spot),'G1↓');
  assert.equal(plan.byIndex[1],undefined);
  assert.equal(fingerText(plan.byIndex[2].spot),'D3↑');
  assert.ok(plan.byIndex[3].spot.outside);
  assert.equal(plan.byIndex[4].spot.pos,1);
  assert.equal(plan.byIndex[5].spot,null);
  assert.ok(!violinBoard(null,null).includes('NaN'));
});
test('every requested position preserves score pitches and agrees with bar diagrams',()=>{
  const ms=Array.from({length:39},(_,i)=>55+i);
  for(let p=1;p<=7;p++){
    const {steps}=violinGuide(notes(ms),MV,p,'stopped');
    const board=POS.plan('violin',ms.map(midi=>({bar:1,midi})),p,steps.map(s=>s.spot));
    assert.equal(board.shift,0);
    assert.equal(board.bars[1].spots.length,ms.length);
    board.bars[1].spots.forEach((spot,i)=>{
      assert.equal(MV.V_OPEN[spot.s]+spot.c,ms[i]);
      if (steps[i].choices.some(n=>n.pos===p)) assert.equal(spot.pos,p);
    });
  }
});
