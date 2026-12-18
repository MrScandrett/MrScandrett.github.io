import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestHand,planHands} from '../src/fake-book/left-hand.mjs';

const grip = (...frets) => frets.map((f,i)=>[i+1,f]).filter(([,f])=>f>=0);

test('full and partial F grips use index barres with independent higher fingers',()=>{
  const full = suggestHand(grip(1,1,2,3,3,1));
  assert.match(full.label,/Full barre/);
  assert.deepEqual(Object.values(full.fingers).map(n=>n.finger),[1,1,2,4,3,1]);
  assert.match(suggestHand(grip(1,1,2,3)).label,/Partial barre/);
});
test('open or lower sounding strings block a barre and impossible grips get no invented numbers',()=>{
  for(const middle of [0,1]){
    const h=suggestHand(grip(3,middle,3));
    assert.notEqual(h.fingers[1].finger,h.fingers[3].finger);
    assert.equal(h.barre,false);
  }
  assert.equal(suggestHand(grip(1,9)).label,'Check grip');
});
test('finger continuity follows shared strings and flags large shifts',()=>{
  const [a,b,c,d]=planHands([grip(7,9,10),grip(7,8,10),grip(16,17),grip(0)].map(f=>({f})),7);
  assert.deepEqual(a.fingers[1],b.fingers[1]);
  assert.match(b.tip,/Keep finger/);
  assert.equal(c.tricky,true);
  assert.match(c.tip,/Shift/);
  assert.deepEqual(d.fingers,{});
});
