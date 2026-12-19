import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createVenue, rooms, impulse} from '../src/fake-book/venue.mjs';

function rig() {
  const nodes=[];
  function node(type) {
    const param=()=>({value:1,setTargetAtTime(value){this.value=value;}});
    const n={type,gain:param(),pan:param(),delayTime:param(),targets:new Set(),
      connect(target){this.targets.add(target);},
      disconnect(target){if(target)this.targets.delete(target);else this.targets.clear();}};
    nodes.push(n);return n;
  }
  const ctx={sampleRate:44100,currentTime:1,
    createBuffer(channels,length){const data=Array.from({length:channels},()=>new Float32Array(length));return {getChannelData:i=>data[i]};},
    createGain:()=>node('gain'),createDelay:()=>node('delay'),createStereoPanner:()=>node('pan'),createConvolver:()=>node('verb')};
  const bus=Object.fromEntries(['piano','bass','drums','melody','click'].map(k=>[k,node(k)]));
  return {ctx,bus,master:node('master'),nodes};
}
test('rooms have distinct stereo reflections, bounded energy and progressively longer tails',()=>{
  const {ctx}=rig();
  let length=0;
  for (const room of [rooms.studio,rooms.club,rooms.hall,rooms.cathedral]) {
    const ir=impulse(ctx,room), left=ir.getChannelData(0),right=ir.getChannelData(1);
    assert.ok(left.length>length); length=left.length;
    assert.ok(left.findIndex(x=>x!==0)<right.findIndex(x=>x!==0));
    for (const data of [left,right]) {
      const energy=a=>a.reduce((sum,x)=>sum+x*x,0);
      assert.ok(energy(data)<1.1 && energy(data)>.8);
      assert.ok(energy(data.subarray(Math.floor(.8*length)))<.0001);
    }
  }
});
test('click never feeds a room, panning is adjustable, old room disconnects',async()=>{
  const {ctx,bus,master,nodes}=rig();
  const set=createVenue(ctx,bus,master);
  const opts={venue:'club',roomMix:30,stageWidth:55};
  set(opts);
  assert.deepEqual([...bus.click.targets],[master]);
  const pans=nodes.filter(n=>n.type==='pan');
  assert.ok(pans[0].pan.value<0 && pans[1].pan.value<.1 && pans[2].pan.value>0);
  set({...opts,roomMix:70,stageWidth:0});
  assert.ok(pans.every(n=>n.pan.value===0));
  assert.equal(nodes.filter(n=>n.type==='verb').length,1);
  set({...opts,venue:'hall'});
  set({...opts,venue:'dry'});
  await new Promise(r=>setTimeout(r,200));
  assert.ok(nodes.filter(n=>n.type==='verb').every(n=>!n.targets.size));
});
test('tablet mix uses short taps and skips convolution',()=>{
  const {ctx,bus,master,nodes}=rig();
  createVenue(ctx,bus,master,true)({venue:'cathedral',roomMix:35,stageWidth:50});
  assert.deepEqual(nodes.filter(n=>n.type==='delay').map(n=>n.delayTime.value),[.032,.057,.081]);
  assert.ok(!nodes.some(n=>n.type==='verb'));
});
