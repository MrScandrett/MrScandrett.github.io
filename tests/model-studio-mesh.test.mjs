import test from 'node:test';
import assert from 'node:assert/strict';
import Module from '../assets/vendor/manifold/manifold.js';
import { createEngine } from '../assets/js/forge/engine.mjs';
import { checkSolid, makeAsset, encodeAssets, decodeAssets } from '../assets/js/workbench/assets.mjs';
import { component, topology, edit } from '../assets/js/workbench/mesh-tools.mjs';
import { extrude } from '../assets/js/print-orient.mjs';

const engine = await createEngine(Module, {});
const cube = extrude([[0,0],[10,0],[10,10],[0,10]],10);
const mesh = topology(cube);
const face = mesh.faces[0];
const a = face[0], b = face.find(p => p.distanceTo(a)===10);
const edge = component(face,a.clone().lerp(b,.5),'Edge');
for (const [op,selection,value,count] of [
  ['Move',component(face,a,'Vertex'),.5,12], ['Move',edge,.5,12], ['Move',face,.5,12],
  ['Extrude',face,2,18], ['Subdivide',[],0,48], ['Loop cut',[],4,28], ['Bevel',edge,1,null],
]) test(op+' on '+selection.length+' corners survives save and reopen',()=>{
  const soup = edit(mesh,selection,op,value);
  if (count) assert.equal(soup.length/9,count);
  const asset = makeAsset(soup);
  assert.ok(engine.scoped(ctx=>checkSolid(ctx,asset)));
  const saved = encodeAssets(new Map([[asset.id,asset]]),new Set([asset.id]));
  assert.deepEqual(decodeAssets(JSON.parse(JSON.stringify(saved))).get(asset.id).triangles,asset.triangles);
  assert.deepEqual(topology(cube).points,mesh.points);
});
test('reject an excessive bevel or a missed cut',()=>{
  assert.throws(()=>edit(mesh,edge,'Bevel',20));
  assert.throws(()=>edit(mesh,[],'Loop cut',100));
});
