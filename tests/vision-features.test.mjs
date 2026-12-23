import test from 'node:test';
import assert from 'node:assert/strict';
import {features, distances} from '../assets/js/lessons/vision-features.mjs';

function image(pixel) {
  const rgba=new Uint8ClampedArray(576*4);
  for(let i=0;i<576;i++) rgba.set([...pixel(i%24,Math.floor(i/24)),255],4*i);
  return features(rgba);
}

test('Sobel localizes a vertical step and pooling preserves the strongest response',()=>{
  const frame=image(x=>x<12?[0,0,0]:[255,255,255]);
  assert.equal(frame.edges[10],0);
  assert.equal(frame.edges[11],1);
  assert.deepEqual([...frame.pooled.slice(0,6)],[0,0,1,1,0,0]);
  assert.deepEqual([...frame.color.slice(-3)],[1,1,1]);
});

test('color separates flat images that have identical edges',()=>{
  const red=image(()=>[255,0,0]), blue=image(()=>[0,0,255]);
  assert.deepEqual(distances(red,[[blue],[red]],'edges'),[0,0]);
  assert.ok(distances(red,[[blue],[red]],'color')[0]>0);
  assert.deepEqual(distances(red,[[blue,red],[]],'both'),[0,Infinity]);
});

import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
test('teaching mode handles live capture, clear, and returning to the CNN', async t=>{
  const {window}=new JSDOM(readFileSync(new URL('../lessons/computer-science/artificial-intelligence/how-machines-see.html',import.meta.url),'utf8'),{pretendToBeVisual:true});
  t.after(()=>window.close());
  const {document}=window;
  const byId=id=>document.getElementById(id);
  const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  window.HTMLCanvasElement.prototype.getContext=()=>new Proxy({
    getImageData:(x,y,w,h)=>pixels(w,h),createImageData:pixels
  },{get:(target,key)=>target[key]??(()=>{})});
  let stopped=false;
  window.navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[{stop(){stopped=true;}}]})};
  window.HTMLMediaElement.prototype.play=async()=>{};
  for(const key of ['window','document','navigator']) {
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value:window[key],configurable:true});
    t.after(()=>{if(old) Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
  }
  await import('../assets/js/lessons/how-machines-see.mjs');
  byId('object-view').click();
  const video=document.querySelector('video');
  Object.defineProperties(video,{videoWidth:{value:320},videoHeight:{value:240},readyState:{value:4}});
  await byId('camera').onclick();
  t.after(()=>window.dispatchEvent(new window.Event('pagehide')));
  assert.equal(byId('camera').textContent,'Stop camera');
  for(const button of document.querySelectorAll('#teaching button')) button.click();
  assert.equal(byId('match').textContent,'Equal distance');
  byId('forget').click();
  assert.equal(byId('match').textContent,'Add both classes');
  byId('cnn-view').click();
  assert.ok(stopped);
  assert.equal(byId('cnn-view').getAttribute('aria-pressed'),'true');
});
