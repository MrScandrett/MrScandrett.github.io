import test from 'node:test';
import assert from 'node:assert/strict';
import { Peak,samplePeak,stereoDisplay,displayPeak } from '../src/music-daw/meters.mjs';
import { JSDOM } from 'jsdom';
test('opposite polarity peaks are not summed',()=>{
  const data=new Float32Array(8);
  for (const sign of [-1,1]) assert.equal(samplePeak({getFloatTimeDomainData(a){a.fill(.75*sign);}},data),.75);
});
test('peak latch catches a one-sided overload',()=>{
  const l=new Peak(),r=new Peak();
  l.read(1,0);r.read(.25,0);
  l.read(0,600);r.read(0,600);
  assert.equal(l.high,0);assert.equal(l.marker,0);assert.equal(l.bar,-18);
  assert.ok(r.high<-12);
});
test('decay uses time past hold, independent of refresh rate',()=>{
  for (const frames of [30,60,120]) {
    const state=new Peak();
    state.read(1,0);
    for(let i=1;i<=frames;i++)state.read(0,1000*i/frames);
    assert.ok(Math.abs(state.marker+.9)<1e-5);
    assert.ok(Math.abs(state.bar+30)<1e-5);
  }
});
test('clear removes the latched clip and accessible warning',()=>{
  const button=new JSDOM(stereoDisplay('test')).window.document.querySelector('button');
  button.firstElementChild.getContext=()=>({fillRect(){},fillText(){}});
  displayPeak(button,[new Peak(),new Peak()],1.01,0,0);
  assert.ok(button.hasAttribute('data-clip'));
  displayPeak(button,[new Peak(),new Peak()],0,0,20);
  assert.ok(!button.hasAttribute('data-clip'));
  assert.ok(!button.getAttribute('aria-label').includes('Clipped'));
});
