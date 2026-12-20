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

import {vocalSpace} from '../src/fake-book/venue.mjs';

test('vocal send shares one room, keeps the lead centered and leaves dry practice at unity',()=>{
  const {ctx,bus,master,nodes}=rig();
  bus.singer=ctx.createGain();
  const update=createVenue(ctx,bus,master);
  update({venue:'dry',roomMix:80,singerRoom:35,stageWidth:100});
  const [stage,send]=[...bus.singer.targets];
  assert.ok(stage.targets.has(master));
  assert.equal(stage.gain.value,1);
  assert.equal(send.gain.value,.35);
  assert.equal(nodes.filter(n=>n.type==='verb').length,0);
  update({venue:'hall',roomMix:80,singerRoom:0});
  assert.equal(send.gain.value,0);
  assert.ok(stage.gain.value<1 && stage.gain.value>.9);
  update({venue:'hall',roomMix:80,singerRoom:70});
  assert.equal(send.gain.value,.7);
  assert.equal(nodes.filter(n=>n.type==='verb').length,1);
  const shared=[...send.targets][0];
  assert.ok([...bus.piano.targets].some(n=>n.targets.has(shared)));
  assert.deepEqual([...bus.click.targets],[master]);
});

test('eight-bar phrase mix holds through joined lyrics and resets in rests and on stop',()=>{
  const {ctx,bus}=rig();
  const lanes={}, filters=[];
  for(const key of Object.keys(bus)){
    lanes[key]=ctx.createGain();
    lanes[key].connect(bus[key]);
  }
  ctx.createBiquadFilter=()=>{
    const filter=ctx.createGain();
    filter.frequency={}; filter.Q={};
    filter.gain={
      events:[],
      cancelScheduledValues(t){this.events=this.events.filter(e=>e.t<t);},
      setTargetAtTime(value,t){this.events.push({value,t});}
    };
    filters.push(filter);
    return filter;
  };
  const space=vocalSpace(ctx,lanes,bus);
  assert.deepEqual(filters.map(f=>f.frequency.value),[1850,3200]);
  for(const name of ['bass','melody','click']) assert.deepEqual([...lanes[name].targets],[bus[name]]);
  // 120 BPM, pickup, two bars of words, two instrumental bars, four bars of chorus.
  for(const beat of [-1,...Array.from({length:8},(_,i)=>i),...Array.from({length:16},(_,i)=>i+16)]){
    const t=2+beat*.5;
    ctx.currentTime=t-.15;
    space.sing(t,t+.5,100);
  }
  for(const [i,filter] of filters.entries()){
    const {events}=filter.gain;
    assert.deepEqual(events.filter(e=>e.value===0).map(e=>e.t),[6.025,18.025]);
    assert.equal(events[0].value,i===0?-4.5:-3);
    assert.ok(events.every(e=>e.t>=1.475 && e.value<=0));
  }
  space.sing(19,20,0);
  assert.ok(filters.every(f=>f.gain.events.at(-2).value===0));
  space.dispose();
  assert.ok(filters.every(f=>!f.targets.size));
});
