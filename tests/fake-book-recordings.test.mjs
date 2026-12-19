import test from 'node:test';
import assert from 'node:assert/strict';
import {requestsFor} from '../src/fake-book/recordings.mjs';

const events = [{kind:'mel',m:64},{kind:'harmony',m:67},{kind:'pno',ms:[60,64]},
  {kind:'score',m:58},{kind:'bass',m:36},{kind:'drum',name:'ride'}];
test('requests only sounding roots and transposes score pitches once', () => {
  assert.deepEqual(requestsFor(events,{lead:'reed',mode:'all'},2), [
    {instrument:'sax',pitches:[64,67]}, {instrument:'piano',pitches:[60,64]},
    {instrument:'bass',pitches:[36]}]);
  assert.equal(requestsFor(events,{lead:'flute',mode:'band'},2).length,2);
  assert.equal(requestsFor(events,{lead:'flute',mode:'all'},2)[0].instrument,'flute');
});

import {readFileSync} from 'node:fs';
import {readBank, percussion, upright} from '../src/fake-book/rhythm-sounds.mjs';
test('style defaults and manual rhythm section overrides',()=>{
  assert.ok(upright({style:'swing'}));
  assert.ok(!upright({style:'rock'}));
  assert.ok(upright({style:'rock',bassTone:'upright'}));
  assert.equal(percussion('ride',{style:'ballad'}),'sweep');
  assert.equal(percussion('ride',{style:'ballad',kitTone:'sticks'}),'ride');
  assert.equal(percussion('snare',{style:'rock',kitTone:'brushes'}),'tap');
  assert.ok(!requestsFor(events,{style:'swing',lead:'reed'},0).some(r=>r.instrument==='bass'));
});
test('bundled rhythm samples contain audio and valid sustain loops',()=>{
  const file=readFileSync(new URL('../assets/vendor/alphatab/soundfont/sonivox.sf2',import.meta.url));
  const bank=readBank({createBuffer(_,n,rate){const data=new Float32Array(n);return {getChannelData:()=>data,duration:n/rate}}},file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
  assert.equal(bank.size,8);
  for(const [id,s] of bank){
    assert.ok(s.buffer.getChannelData().some(x=>Math.abs(x)>.1));
    if([30,33,6].includes(id)) assert.ok(s.lo>0 && s.lo<s.hi && s.hi<=s.buffer.duration);
  }
});
