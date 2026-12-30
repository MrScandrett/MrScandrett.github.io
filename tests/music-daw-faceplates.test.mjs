import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url);
global.window={};
require('../assets/js/audio-effects.js');
require('../assets/js/music-hardware-vst.js');
for(const bypass of [false,true])test('tube hardware '+(bypass?'bypassed':'powered'),()=>{
  const type='browser-tube-pre',params=window.AudioEffects.parameters(type,{drive:8});
  const fx={type,params,bypass,wet:.75},before=JSON.stringify(fx);
  const html=window.MusicHardwareVst.faceplate(fx,params,0,true,{});
  const panel=new JSDOM(html).window.document.querySelector('.hw-tube');
  assert.equal(panel.dataset.power,bypass?'off':'on');
  assert.equal(panel.querySelectorAll('.hw-valves i').length,2);
  assert.equal(panel.querySelectorAll('[data-fx-param]').length,4);
  assert.ok(panel.querySelector('[data-fx-wet]'));
  assert.equal(JSON.stringify(fx),before);
});
