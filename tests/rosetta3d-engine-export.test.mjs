import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';
import { engineArchive } from '../assets/js/rosetta3d/engine-export.mjs';
import { addPiece,emptyScene,patch,addProp } from '../assets/js/rosetta3d/scene-edit.mjs';
import { DEFAULTS } from '../assets/js/rosetta3d/controller.mjs';
import { packProject,unpackProject } from '../assets/js/rosetta3d/project.mjs';
import { LEVELS } from '../assets/js/rosetta3d/starter-levels.mjs';

const made=addPiece(emptyScene('Start'),'goal',[0,0,0]);
const start=patch(made.scene,made.ids,{destination:'level-1'});
const scenes=[addProp(start,{name:'Tree',ratio:[1,1,1],data:'A'.repeat(36)},[1,0,1],2,true).scene,LEVELS.rover.scene];
const bytes=new Uint8Array(readFileSync(new URL('../assets/models/animation-studio/quaternius-human.glb',import.meta.url)));
const source=new Uint8Array(await packProject(scenes[0],{bytes,height:1.7,filename:'hero.glb'},{},scenes.slice(1)).arrayBuffer());
async function archive(engine,levels=scenes) {
  return JSZip.loadAsync(await engineArchive(engine,levels,DEFAULTS,source).arrayBuffer(),{checkCRC32:true});
}
test('Godot project contains a boot scene, valid references, prop mesh and linked level',async()=>{
  const zip=await archive('godot');
  assert.match(await zip.file('project.godot').async('text'),/run\/main_scene="res:\/\/Level0.tscn"/);
  for(const i of [0,1]) {
    const scene=await zip.file('Level'+i+'.tscn').async('text');
    assert.match(scene,/CharacterBody3D/);
    for(const [,path] of scene.matchAll(/"res:\/\/([^"]+)"/g)) assert.ok(zip.file(path),path);
    for(const [,id] of scene.matchAll(/SubResource\("([^"]+)"\)/g)) assert.ok(scene.includes('id="'+id+'"'));
    assert.doesNotMatch(scene,/undefined|NaN/);
  }
  assert.ok(zip.file('mesh_0_0.obj'));
  const restored=await unpackProject(new Blob([await zip.file('Source.game3d').async('uint8array')]));
  assert.equal(restored.levels[1].name,'Rover course');
});
test('Unity package keeps editor code separate and contains both levels and a working source copy',async()=>{
  const zip=await archive('unity');
  const data=JSON.parse(await zip.file('Assets/GameStudio/Editor/World.json').async('text'));
  assert.equal(data.levels[0].exits[0].target,1);
  assert.ok(data.levels[1].objects.some(o=>o.mass===260));
  assert.equal(data.levels[0].meshes[0].vertices.length,9);
  assert.ok(zip.file('Assets/GameStudio/StudioPlayer.cs'));
  assert.ok(zip.file('Assets/GameStudio/Editor/BuildLevels.cs'));
  assert.deepEqual(await zip.file('Source.game3d').async('uint8array'),source);
});
test('export refuses dangling exits and unsupported engine names',()=>{
  assert.throws(()=>engineArchive('unity',[start],DEFAULTS,source),/linked/);
  assert.throws(()=>engineArchive('other',scenes,DEFAULTS,source),/Unknown/);
});
