import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import test from 'node:test';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../assets/js/music-patch-bay.js',import.meta.url),'utf8');
function setup(){
  const {window:w}=new JSDOM('<main id="musicPatchBay"></main>',{runScripts:'outside-only'});
  const doc=w.document, calls=[];
  const track={id:'keys',kind:'instrument',name:'Keys',main:true,ready:true,armed:true,sends:[.7,0],native:[],tools:[],inserts:[]};
  w.MusicDaw={patchState:()=>({tracks:[track],native:[],devices:[],connections:[],returns:['Hall','Echo']}),patch:(...args)=>{calls.push(args);return 'ok';}};
  w.ResizeObserver=class {observe(){}};
  w.requestAnimationFrame=fn=>{if(fn.name==='draw')fn();};
  w.Element.prototype.getBoundingClientRect=()=>({left:0,top:0,width:600,height:500});
  w.eval(source);
  const port=(id,dir)=>doc.querySelector('[data-id="'+id+'"][data-direction="'+dir+'"]');
  doc.elementsFromPoint=()=>[port('keys','out')];
  doc.elementFromPoint=()=>port('aux1','in');
  const pointer=(node,type,y)=>node.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientY:y,button:0}));
  return {w,doc,calls,port,pointer};
}
test('audio fanout traces both destinations without lighting MIDI or changing sound',()=>{
  const {doc,calls,port}=setup();
  port('keys','out').focus();
  assert.equal(doc.querySelectorAll('g.pb-lit').length,2);
  assert.ok(port('aux0','in').classList.contains('pb-lit'));
  assert.ok(!port('keys','in').classList.contains('pb-lit'));
  assert.equal(calls.length,0);
});
test('cable list isolates just one branch and exposes its endpoints',()=>{
  const {doc}=setup();
  doc.querySelector('.pb-cables [data-unplug="2"]').focus();
  assert.equal(doc.querySelectorAll('g.pb-lit').length,1);
  assert.equal(doc.querySelectorAll('.pb-jack.pb-lit').length,2);
});
test('drag highlights an input and commits once',()=>{
  const {w,doc,calls,port,pointer}=setup();
  pointer(port('keys','out'),'pointerdown',150);
  pointer(w,'pointermove',240);
  assert.ok(doc.querySelector('.pb-drop'));
  pointer(w,'pointerup',240);
  assert.deepEqual(calls,[['keys','aux1',true]]);
  assert.equal(doc.querySelector('.pb-drop'),null);
});
test('Escape during drag cancels even outside the rack',()=>{
  const {w,doc,calls,port,pointer}=setup();
  pointer(port('keys','out'),'pointerdown',150);
  pointer(w,'pointermove',240);
  w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
  pointer(w,'pointerup',240);
  assert.equal(calls.length,0);
  assert.equal(doc.querySelector('.pb-draft'),null);
});
