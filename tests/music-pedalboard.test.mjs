import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Project = require('../assets/js/music-daw-project.js');
global.window = {};
require('../assets/js/audio-effects.js');
require('../assets/js/music-hardware-vst.js');
const {AudioEffects: fx, MusicHardwareVst: ui} = window;
const type = 'browser-pedalboard';

test('stomps and signal order survive a song round trip', () => {
  const song = Project.create(), track = song.tracks[0];
  track.effects.push({type,params:fx.parameters(type),wet:1,bypass:false});
  const click = (pedal,step) => ui.handleClick({
    dataset:{pedal:String(pedal),step:String(step)}, hasAttribute:()=>false,
    closest:()=>({dataset:{insert:'0'},hasAttribute:()=>true})
  },track,{querySelector:()=>null},()=>{});
  click(0,0); click(3,0); click(3,-1); click(3,-1);
  const effect = Project.parse(Project.stringify(song)).tracks[0].effects[0];
  assert.equal(effect.params.route,1423);
  assert.equal(effect.params.driveOn,0);
  assert.equal(effect.params.echoOn,1);
  const html = ui.faceplate(effect,effect.params,0,true,{});
  assert.equal(html.match(/pb-stomp/g).length,4);
  assert.ok(html.indexOf('Orbit Echo') < html.indexOf('Velvet Fuzz'));
});

test('board updates in place and releases its nodes', () => {
  const nodes=[];
  const param=()=>({setTargetAtTime(v){this.value=v;}});
  function make(){
    const node={gain:param(),frequency:param(),delayTime:param(),Q:param(),outputs:[],
      connect(n){this.outputs.push(n);},disconnect(){this.outputs=[];},start(){},stop(){this.stopped=true;}};
    nodes.push(node);
    return node;
  }
  const board = fx.registry[type].create({sampleRate:48000,currentTime:0,createGain:make,
    createDelay:make,createOscillator:make,createWaveShaper:make,createBiquadFilter:make},{});
  const first = board.input.outputs[0];
  board.update({route:4321,repeat:10,echoOn:1});
  assert.notEqual(board.input.outputs[0],first);
  assert.equal(board.input.outputs.length,1);
  board.update({route:1111});
  assert.equal(board.input.outputs[0],first);
  board.dispose();
  assert.ok(nodes.every(n=>!n.outputs.length));
  assert.equal(nodes.filter(n=>n.stopped).length,1);
});
