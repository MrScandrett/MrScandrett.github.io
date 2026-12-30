import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import controls from '../assets/js/music-daw-controls.js';
function mount(knob=false,disabled=false) {
  const spec = knob ? {min:-1,max:1,def:0,value:0,bipolar:true} :
    {min:0,max:1.2,def:1,value:1,scale:'fader',disabled};
  const w = new JSDOM(controls[knob?'knob':'fader']({...spec,key:'test',label:'Test'})).window;
  const root = w.document.body, el = root.querySelector('[data-ctl]');
  el.getBoundingClientRect=()=>({height:228,top:0});
  const commits=[];
  controls.mount(root,{onCommit:(k,v)=>commits.push(v)});
  function send(type,y,shiftKey=false,id=1,target=el.querySelector('.mk-fcap')||el) {
    const e = new w.MouseEvent(type,{bubbles:true,clientY:y,shiftKey,cancelable:true});
    Object.defineProperty(e,'pointerId',{value:id});
    target.dispatchEvent(e);
  }
  return {send,el,commits,value:()=>controls.valueOf(el),pos:()=>controls.toPos(controls.valueOf(el),spec)};
}
test('cap pickup, unity catch, release and capture loss',()=>{
  const {send,value,el,commits}=mount();
  send('pointerdown',35); assert.equal(value(),1);
  send('pointermove',37); assert.equal(value(),1);
  send('pointermove',40); assert.ok(value()<1);
  send('lostpointercapture',40);
  assert.equal(commits.length,1); assert.ok(!el.hasAttribute('data-grabbed'));
});
test('precision engages without jumping and bypasses the centre stop',()=>{
  const {send,value}=mount(true);
  send('pointerdown',50); send('pointermove',52); assert.equal(value(),0);
  send('pointermove',52,true); assert.equal(value(),0);
  send('pointermove',57,true); assert.ok(Math.abs(value()+2/205)<.0001);
  send('pointermove',57); const v=value(); send('pointermove',67);
  assert.ok(Math.abs(value()-v+20/205)<.0001);
});
test('slot click positions level and second pointer cannot steal drag',()=>{
  const {send,pos,el}=mount();
  send('pointerdown',114,false,1,el); assert.ok(Math.abs(pos()-.5)<.001);
  send('pointerdown',20,false,2,el); send('pointermove',0,false,2);
  assert.ok(Math.abs(pos()-.5)<.001);
});
test('disabled fader ignores rail press',()=>{
  const {send,value,el}=mount(false,true);
  send('pointerdown',140,false,1,el); assert.equal(value(),1);
});
test('keyboard reset at unity stays at unity',()=>{
  const {value,el}=mount();
  el.dispatchEvent(new el.ownerDocument.defaultView.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  assert.equal(value(),1);
});
