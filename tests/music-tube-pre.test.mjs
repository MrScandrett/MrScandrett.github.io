import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Project = require('../assets/js/music-daw-project.js');
global.window = {};
require('../assets/js/audio-effects.js');
require('../assets/js/music-hardware-vst.js');
const type = 'browser-tube-pre';
test('6SN7 rack preserves settings and wet mix', () => {
  const song = Project.create();
  const params = window.AudioEffects.parameters(type,{drive:14,bass:3,treble:-1,output:-2});
  const effect = {type,params,wet:.65,bypass:false};
  song.tracks[0].effects.push(effect);
  const saved = Project.parse(Project.stringify(song)).tracks[0].effects[0];
  assert.deepEqual(saved.params,params);
  assert.equal(saved.wet,.65);
  const html = window.MusicHardwareVst.faceplate(saved,saved.params,0,true,{});
  assert.equal(html.match(/data-fx-param/g).length,4);
  assert.match(html,/data-fx-wet/);
});

test('treble precedes V1, bass feeds V2, and drive trims output', () => {
  const nodes = [];
  const param = () => ({setTargetAtTime(v){this.value=v;}});
  function make() {
    const n = {gain:param(),frequency:param(),Q:param(),connect(next){this.next=next;},disconnect(){this.next=null;}};
    nodes.push(n);
    return n;
  }
  const fx = window.AudioEffects.registry[type].create({
    createGain:make,createWaveShaper:make,createBiquadFilter:make,currentTime:0
  }, {});
  const path = [];
  for (let n=fx.input;n;n=n.next) path.push(n);
  assert.deepEqual(path.map(n=>n.type || (n.curve?'tube':'gain')),
    ['highpass','highshelf','gain','tube','highpass','lowshelf','gain','tube','highpass','gain']);
  const curve = path[3].curve;
  assert.equal(curve[4096],0);
  assert.ok(Math.abs(curve[3072]+curve[5120])>.01);
  fx.update({drive:20,bass:4,treble:-3,output:0});
  assert.equal(path[2].gain.value,2.5);
  assert.equal(path[5].gain.value,4);
  assert.equal(path[1].gain.value,-3);
  assert.equal(fx.output.gain.value,.1);
  fx.dispose();
  assert.ok(nodes.every(n=>!n.next));
});

test('REDD.47 recalls after a song round trip with a custom blend', () => {
  const {params} = window.MusicHardwareVst.presets[type].redd47;
  const song = Project.create();
  song.tracks[0].effects.push({type,params,wet:.42,bypass:false});
  const fx = Project.parse(Project.stringify(song)).tracks[0].effects[0];
  assert.deepEqual(fx.params,{drive:12,treble:.5,bass:1.5,output:1});
  assert.equal(fx.wet,.42);
  assert.match(window.MusicHardwareVst.faceplate(fx,fx.params,0,true,{}),
    /data-hw-preset="redd47" aria-pressed="true"/);
});
