import test from 'node:test';
import assert from 'node:assert/strict';
import {perform,swingBeat,readyForAttack} from '../src/fake-book/performance.mjs';

test('a swung eighth pickup ends on beat one, with or without count-in',()=>{
  for (const origin of [.5,8,1.5]) {
    const sw=b=>swingBeat(b,origin,2/3);
    assert.ok(Math.abs(sw(origin)-sw(origin-.5)-1/3)<1e-8);
    for(let b=origin-1.5;b<origin+10;b+=.125) {
      assert.ok(Math.abs(swingBeat(sw(b),origin,2/3,true)-b)<1e-8);
    }
    assert.ok(Math.abs(sw(origin+.5)-origin-2/3)<1e-8);
  }
});

test('strict playback stays intact and live rhythm keeps downbeats and bounded dynamics',()=>{
  const events=[{kind:'drum',name:'kick',t:4,vel:.6},{kind:'pno',t:4.5,vel:.5,dur:.5},{kind:'bass',t:5,vel:.75,dur:.9}];
  assert.equal(perform(events,'swing',4,0,0,true),events);
  const live=perform(events,'swing',4,55,0,true);
  assert.equal(live[0].offset,0);
  assert.ok(live.some(x=>x.name==='snare' && x.t===6.5 && x.vel<.15));
  assert.ok(live.every(x=>Math.abs(x.offset||0)<.02 && x.vel>0 && x.vel<=1));
  assert.ok(live[2].dur<events[1].dur);
  assert.deepEqual(live,perform(events,'swing',4,55,0,true));
  assert.notDeepEqual(live,perform(events,'swing',4,55,1,true));
  assert.equal(perform(events,'swing',4,55,0,false).length,events.length);
});

test('missing and stalled samples release the transport',async()=>{
  await readyForAttack(Promise.reject(Error('offline')));
  await readyForAttack(new Promise(()=>{}),5);
});

import {articulate,chordAttacks} from '../src/fake-book/performance.mjs';

test('strums alternate direction and remain inside short chord slots',()=>{
  const ms=[67,60,64];
  const events=[0,.5].map(t=>({t,kind:'pno',ms,dur:.4,vel:.6}));
  const [down,up]=articulate(events,80,'rock','guitar');
  assert.deepEqual(chordAttacks(down,.05,'rock').map(n=>n.m),[60,64,67]);
  const strokes=chordAttacks(up,.05,'rock');
  assert.deepEqual(strokes.map(n=>n.m),[67,64,60]);
  assert.ok(up.muted && strokes[2].delay<.05);
  assert.deepEqual(ms,[67,60,64]);
  assert.equal(events[0].guitar,undefined);
});

test('generated parts preserve strict timing, lift repeated bass and pedal only same harmony',()=>{
  const events=[0,1,2].flatMap(t=>[
    {t,kind:'bass',dur:1,m:40},{t,kind:'pno',dur:.95,ci:t===2?1:0},
    {t,kind:'drum',name:'hat',vel:.5}
  ]);
  assert.deepEqual(articulate(events,0,'ballad','piano'),events);
  const live=articulate(events,100,'ballad','piano');
  assert.deepEqual(live.map(e=>e.t),events.map(e=>e.t));
  assert.ok(live[0].dur<1);
  assert.equal(live[1].dur,1);
  assert.ok(live[4].dur<.95);
  assert.ok(live[2].stroke*live[5].stroke<0);
});
