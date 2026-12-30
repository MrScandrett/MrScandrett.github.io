import {test} from 'node:test';
import assert from 'node:assert/strict';
import {controlRoom} from '../src/music-daw/room.mjs';
test('independent trims, dim, mute and restore',()=>{
  const r=controlRoom();
  assert.equal(r.settings().gain,1);
  r.change('bank',2);assert.equal(r.settings().db,-24);
  r.change('db',-6);r.change('bank',0);r.change('dim');assert.equal(r.settings().gain,.1);
  r.change('mute');assert.equal(r.settings().gain,0);
  r.change('bank',2);r.change('mute');r.change('dim');assert.equal(r.settings().db,-6);
  r.change('db',10);assert.equal(r.settings().gain,1);
});
test('mono crossfade, preselected mute and output wiring',()=>{
  const nodes=[];
  const ctx={currentTime:0,createGain(){
    const node={gain:{setTargetAtTime(v){this.value=v;}},ends:[],connect(n){this.ends.push(n);}};
    nodes.push(node);return node;
  }};
  const r=controlRoom(),out={};
  r.change('mute');
  const input=r.connect(ctx,out);
  assert.deepEqual(input.ends,[nodes[1],nodes[2]]);
  assert.equal(nodes[3].gain.value,0);
  assert.equal(nodes[3].ends[0],out);
  r.change('mono');
  assert.equal(nodes[1].gain.value,0);assert.equal(nodes[2].gain.value,1);
  assert.equal(nodes[2].channelCount,1);
});
import {JSDOM} from 'jsdom';
test('physical dial, fine drag, pointer release and Phones recall',()=>{
  const doc=new JSDOM('<div></div>').window.document;
  globalThis.document=doc;
  try {
    const room=controlRoom();
    room.mount(doc.body);
    const dial=doc.querySelector('input');
    dial.setPointerCapture=()=>{};
    const event={pointerId:1,button:0,clientY:0,preventDefault(){}};
    dial.onpointerdown(event);
    dial.onpointermove({...event,clientY:30});
    assert.equal(room.settings().db,-12);
    dial.onpointermove({...event,clientY:40,shiftKey:true});
    assert.equal(room.settings().db,-12.5);
    dial.onpointerup(event);
    dial.onpointermove({...event,clientY:60});
    assert.equal(room.settings().db,-12.5);
    doc.querySelectorAll('button')[2].click();
    assert.equal(room.settings().db,-24);
    assert.equal(dial.value,'-24');
  } finally {delete globalThis.document;}
});
