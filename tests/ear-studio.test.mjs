import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {phrase,scale,pitchClass,rhythmError,performed} from '../assets/js/pages/ear-studio.mjs';

test('pitch matching, phrase lengths and missing note answers',()=>{
  for(let level=2;level<=6;level++) {
    const item=phrase('missing',level,()=>.99);
    assert.equal(item.notes[0],0);
    assert.deepEqual(item.answer,[item.notes[item.gap]]);
    assert.equal(item.notes.length,Math.min(level+1,6));
    assert.ok(item.notes.every(n=>scale.includes(n)));
    assert.equal(phrase('match',level).answer.length,1);
  }
});
test('relative timing ignores reaction time and rejects omitted taps',()=>{
  assert.ok(rhythmError([12,12.3,12.6],[0,.5,1],.6)<.001);
  assert.equal(rhythmError([1],[0,1],1),Infinity);
  assert.ok(rhythmError([1,2.4],[0,1],1)>.3);
});
test('single-note microphone analysis at common sample rates',()=>{
  for(const rate of [44100,48000]) {
    assert.equal(pitchClass(new Float32Array(4096),rate),null);
    for(let midi=40;midi<=83;midi++) {
      const hz=440*2**((midi-69)/12);
      const wave=Float32Array.from({length:4096},(_,i)=>.25*Math.sin(2*Math.PI*i*hz/rate));
      assert.equal(pitchClass(wave,rate),midi%12);
    }
  }
});
test('all activities play, score once, replay and reset with simulated audio',async()=>{
  const html=readFileSync('steam-lessons.html','utf8');
  const {window:w}=new JSDOM(html.slice(html.indexOf('<section class="section module-section reveal" data-compendium-volume="6" id="module-music"'),html.indexOf('<div class="module-tile-grid">',html.indexOf('id="music-room"'))),{url:'https://example.org/'});
  for(const key of ['window','document','localStorage','MutationObserver','navigator'])
    Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
  globalThis.PracticeSettings={read:()=>({tempo:60}),write(){}};
  globalThis.fetch=async path=>({ok:true,arrayBuffer:async()=>readFileSync(path)});
  const node=()=>({connect:n=>n,disconnect(){},start(){},stop(){},frequency:{},playbackRate:{},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}});
  let audio,stopped=0;
  w.navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++;}}]})};
  w.AudioContext=class {
    constructor(){audio=this;this.currentTime=0;}
    async resume(){}
    createOscillator=node;createGain=node;createBufferSource=node;createMediaStreamSource=node;createAnalyser=node;
    async decodeAudioData(){}
  };
  await import('../assets/js/pages/music-practice.js');
  const get=id=>document.getElementById('mr-'+id);
  assert.equal(get('mode').options.length,11);
  for(const {value} of get('mode').options) {
    get('mode').value=value;
    get('mode').dispatchEvent(new w.Event('change'));
    get('play').click();
    get('repeat').click();
    if(performed.includes(value)) {
      if(value==='tap') {
        for(let i=0;i<4;i++){audio.currentTime++;get('tap').click();}
      } else {
        if(value==='match') {
          get('mic').click();
          await new Promise(resolve=>setImmediate(resolve));
          get('repeat').click();
          assert.equal(stopped,1);
        }
        for(let i=0;i<3;i++) get('keys').firstChild.click();
      }
      get('check').click();
      get('check').click();
    } else {
      get('answers').firstChild.click();
      get('answers').firstChild.click();
    }
    await new Promise(resolve=>setImmediate(resolve));
    assert.match(get('score').textContent,/ \/ 1 correct/,value);
    assert.equal(get('play').disabled,false);
    assert.doesNotMatch(get('feedback').textContent,/unavailable/);
  }
  w.close();
});
