import test from 'node:test';
import assert from 'node:assert/strict';
import Module from '../assets/vendor/manifold/manifold.js';
import { createEngine } from '../assets/js/forge/engine.mjs';
import * as W from '../assets/js/workbench/model.mjs';
import { newModifier } from '../assets/js/workbench/modifiers.mjs';
import { worldBodies } from '../assets/js/workbench/export.mjs';
import { bounds } from '../assets/js/fab-io.mjs';

const engine = await createEngine(Module,{});
const cache = W.createShapeCache();
const box = {min:[-20,-20,-10],max:[20,20,10]};
const array = {...newModifier('Array',box),step:[50,0,0]};
const mirror = {...newModifier('Mirror',box),plane:25};
const tool = {...newModifier('Boolean',box), tool:'Box',size:[20,40,20],offset:[20,0,0]};
function scene(modifiers) {
  const project = W.freshProject('print');
  project.objects.push({...W.newShapeNode(project,'box'),modifiers});
  return W.validateProject(JSON.parse(JSON.stringify(project)));
}
function measure(project) {
  return engine.scoped(ctx=>{
    const result = W.evaluate(ctx,project,{cache});
    assert.deepEqual(result.errors,[]);
    const exported = bounds(worldBodies(project,result)[0].positions);
    const printed = W.printBodies(ctx,project,{cache}).bodies[0].manifold;
    for (const key of ['min','max']) {
      assert.deepEqual(exported[key],result.solidAll[key]);
      assert.deepEqual(exported[key],printed.boundingBox()[key]);
    }
    return { volume:Math.round(printed.volume()), exported };
  });
}
test('mirror, flip and array share preview, export and print bounds',()=>{
  assert.equal(measure(scene([mirror])).volume,64000);
  assert.equal(measure(scene([{...mirror,keep:false}])).exported.min[0],30);
  assert.equal(measure(scene([array])).exported.max[0],120);
});
test('boolean operations and disabled steps',()=>{
  for (const [operation,volume] of [['Subtract',24000],['Union',40000],['Intersect',8000]]) {
    assert.equal(measure(scene([{...tool,operation}])).volume,volume);
  }
  assert.equal(measure(scene([{...tool,enabled:false}])).volume,32000);
  for (const kind of ['Cylinder','Sphere']) assert.ok(measure(scene([{...newModifier('Boolean',box),tool:kind}])).volume<32000);
});
test('order matters, and changing the base invalidates cached geometry',()=>{
  const project = scene([tool,array]);
  assert.equal(measure(project).volume,72000);
  project.objects[0].modifiers.reverse();
  assert.equal(measure(project).volume,88000);
  project.objects[0].params.h=30;
  assert.equal(measure(project).volume,136000);
  assert.deepEqual(W.cloneNode(project,project.objects[0]).modifiers,[array,tool]);
});
test('invalid files and excessive copies are rejected',()=>{
  assert.throws(()=>scene([{...array,count:1e6}]));
  assert.throws(()=>scene([{...tool,size:[1,0,1]}]));
  assert.throws(()=>scene(Array(9).fill(mirror)));
  const project=scene([array,array,array,array,array]);
  assert.match(engine.scoped(ctx=>W.evaluate(ctx,project)).errors[0].message,/Reduce/);
});
