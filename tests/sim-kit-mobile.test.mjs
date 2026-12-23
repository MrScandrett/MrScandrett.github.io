import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createScene} from '../assets/js/sim-kit-three.mjs';

const THREE = {
  Scene:class {},
  PerspectiveCamera:class { updateProjectionMatrix(){ this.updates = (this.updates || 0)+1; } },
  WebGLRenderer:class {
    constructor({canvas}) { this.canvas=canvas; }
    getPixelRatio(){ return this.ratio; }
    setPixelRatio(ratio){ this.ratio=ratio; }
    setSize(w,h){ this.canvas.width=Math.floor(w*this.ratio); this.canvas.height=Math.floor(h*this.ratio); }
  }
};
function world(touch,cores) {
  globalThis.document={documentElement:{hasAttribute:()=>false},addEventListener(){}};
  globalThis.window={devicePixelRatio:3,matchMedia:()=>({matches:touch}),navigator:{hardwareConcurrency:cores},
    document,addEventListener(){},removeEventListener(){}};
  return {clientWidth:640,clientHeight:360};
}
test('touch preview restores sharpness without reframing the scene',()=>{
  const canvas=world(true,8);
  const scene=createScene(canvas,{THREE});
  scene.syncSize();
  assert.equal(canvas.width,1280);
  scene.syncSize(true);
  assert.equal(canvas.width,800);
  assert.equal(scene.syncSize(true),false);
  scene.syncSize(false);
  assert.equal(canvas.width,1280);
  assert.equal(scene.camera.updates,1);
  canvas.clientWidth=360;
  canvas.clientHeight=640;
  scene.syncSize();
  assert.equal(scene.camera.aspect,360/640);
  assert.equal(scene.camera.updates,2);
});
test('desktop and explicit full-resolution renders keep their resolution',()=>{
  for(const touch of [true,false]){
    const canvas=world(touch,8);
    const scene=createScene(canvas,{THREE,...(touch ? {maxPixels:0} : {})});
    scene.syncSize(true);
    assert.equal(canvas.width,1280);
  }
});
test('lower capacity touch devices limit buffers without changing simulation units',()=>{
  const box=world(true,4);
  box.clientWidth=1280; box.clientHeight=720;
  const scene=createScene(box,{THREE});
  scene.syncSize();
  assert.equal(box.width,1280);
  vm.runInNewContext(readFileSync('assets/js/sim-kit.js','utf8'),{window,document});
  const canvas={style:{},parentElement:box,getContext:()=>({setTransform(){}})};
  const sim=window.SimKit.canvas2d(canvas);
  assert.equal(canvas.width,1280);
  assert.equal(sim.width,1280);
  sim.destroy();
  window.SimKit.canvas2d(canvas,{maxPixels:0});
  assert.equal(canvas.width,2560);
});
