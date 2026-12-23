import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../assets/vendor/three-bundle.min.js';
import { createPinballStudioEnvironment, createPinballSurfaceMaps } from '../assets/js/pinball/pinball-materials.mjs';
import { createPinballWorld } from '../assets/js/pinball/pinball-3d.mjs';
import { createGame, defaultTable, exportTable, makePart } from '../assets/js/pinball/pinball-core.mjs';

test('the studio map is deterministic, linear HDR, and contains distinct bright softboxes', () => {
  const a = createPinballStudioEnvironment(128,64), b = createPinballStudioEnvironment(128,64);
  try {
    assert.equal(a.mapping, THREE.EquirectangularReflectionMapping);
    assert.equal(a.colorSpace, THREE.LinearSRGBColorSpace);
    assert.equal(a.type, THREE.HalfFloatType);
    assert.deepEqual(a.image.data,b.image.data);
    let peak = 0, valley = Infinity;
    for (let i=0;i<a.image.data.length;i+=4) {
      const value = THREE.DataUtils.fromHalfFloat(a.image.data[i]);
      assert.ok(Number.isFinite(value) && value >= 0);
      peak = Math.max(peak, value); valley = Math.min(valley, value);
    }
    assert.ok(peak > 4 && valley < .1);
  } finally { a.dispose(); b.dispose(); }
});

test('surface maps have grain and soft transparent decal edges, and dispose once', () => {
  const maps = createPinballSurfaceMaps();
  for (const key of ['grain','brushed','lacquer']) {
    const {data} = maps[key].image;
    assert.ok(new Set(data).size > 10);
  }
  for (const key of ['contact','glow']) {
    const {data,width,height} = maps[key].image;
    assert.equal(data[3],0);
    assert.ok(data[((Math.floor(height/2)*width+Math.floor(width/2))*4)+3]>245);
  }
  let disposed = 0;
  for (const key of ['grain','brushed','lacquer','contact','glow']) maps[key].addEventListener('dispose',()=>disposed++);
  maps.dispose();
  assert.equal(disposed,5);
});

test('game-triggered insert lights follow flash/lit, do not affect selection geometry or saved data', () => {
  const table = defaultTable();
  table.parts = ['bumper','target','rollover','sling','flipper','post','wall'].map((type,i)=>makePart(type,100+60*i,300));
  const g = createGame(table), world = createPinballWorld(), before = exportTable(table);
  try {
    world.sync(table.parts,g,null,false);
    for (const p of table.parts) {
      const e = world.entries.get(p.id);
      if (!e.glow) continue;
      assert.equal(e.glow.visible,false);
      assert.ok(e.active.length > 0);
      assert.equal(e.effect.parent,world.effectsRoot);
      assert.equal(e.group.parent,world.partsRoot);
      assert.equal(e.glow.material.blending,THREE.AdditiveBlending);
      assert.ok(e.active.every(o=>o.material === e.restingMaterial));
      if (p.type==='target') g.lit[p.id]=true; else g.flash[p.id]=.15;
    }
    const snapshot = JSON.stringify(g);
    world.sync(table.parts,g,table.parts[0].id,true);
    for (const e of world.entries.values()) if (e.glow) {
      assert.equal(e.glow.visible,true);
      assert.ok(e.active.every(o=>o.material===e.litMaterial));
      assert.ok(e.litMaterial.emissiveIntensity>e.restingMaterial.emissiveIntensity);
    }
    assert.equal(JSON.stringify(g),snapshot);
    assert.equal(exportTable(table),before);
    assert.equal(world.ballShadow.position.x,world.ball.position.x);
    assert.equal(world.ballShadow.position.z,world.ball.position.z);
    g.flash={};g.lit={};g.ball=null;
    world.sync(table.parts,g,null,false);
    assert.ok([...world.entries.values()].every(e=>!e.glow?.visible));
    assert.equal(world.ballShadow.visible,false);
    world.sync([],null,null,true);
    assert.equal(world.effectsRoot.children.length,1,'only reusable ball shadow remains');
  } finally { world.dispose(); }
});
