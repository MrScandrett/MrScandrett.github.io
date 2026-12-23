import test from 'node:test';
import assert from 'node:assert/strict';
import { crossfade, envelope } from '../src/music-daw/crossfade.mjs';

const buffers = new Map([['take', {buffer:{duration:4}}]]);
const clip = (start,offset) => ({type:'audio',bufferId:'take',start,offset,duration:2});
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b);

test('split recording keeps its timing and sums to unity through the edit', () => {
  const a = clip(0,0), b = clip(4,2);
  const {length} = crossfade([b,a],a,.5,buffers);
  near(length,.05);
  near(b.start*.5,b.offset);
  near(b.start*.5+b.duration,4);
  for (const t of [0,.01,.025,.04,.05])
    near(envelope(a,1-(length-t)/a.duration)+envelope(b,t/b.duration),1);
  const before = JSON.stringify([a,b]);
  crossfade([a,b],a,.5,buffers);
  near(a.duration,JSON.parse(before)[0].duration);
  near(b.start,JSON.parse(before)[1].start);
});
test('existing overlap keeps outer fades and silent clips stay silent', () => {
  const a = clip(0,0), b = clip(3,0);
  a.fadeIn=.2; b.fadeOut=.1; b.gain=0;
  near(crossfade([a,b],a,.5,buffers).length,.5);
  assert.equal(a.fadeIn,.2);
  assert.equal(b.fadeOut,.1);
  assert.equal(envelope(b,.5),0);
  assert.equal(b.start,3);
});
test('reject gaps, excessive overlaps, unavailable handles and three-way blends without editing', () => {
  for (const clips of [[clip(0,0),clip(6,0)], [clip(0,0),clip(1,0)],
    [clip(0,2),clip(4,0)], [clip(0,0),clip(3,0),clip(3.5,0)]]) {
    const before = structuredClone(clips);
    assert.ok(crossfade(clips,clips[0],.5,buffers).error);
    assert.deepEqual(clips,before);
  }
});
