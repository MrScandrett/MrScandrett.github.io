import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT_CHARACTER_PALETTE, checkState, freshState, validateState} from '../assets/js/design3d/workshops.mjs';
import {buildCharacterExport} from '../assets/js/design3d/character-export.mjs';
import {buildDesign, characterCacheKeys, disposeDesign, resolveCharacterColors} from '../assets/js/design3d/geometry.mjs';
test('character export preserves colors, requested height and normalized skin weights with playable motion',()=>{
 const {root,clips}=buildCharacterExport(THREE,freshState('character'),1.7,true);
 const box=new THREE.Box3().setFromObject(root);assert.ok(Math.abs(box.getSize(new THREE.Vector3()).y-1.7)<1e-5);
 let mesh;root.traverse(o=>{if(!o.isSkinnedMesh)return;mesh=o;assert.equal(o.skeleton.bones.length,16);const w=o.geometry.attributes.skinWeight;for(let i=0;i<w.count;i++)assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);});
 assert.ok(mesh);assert.ok(root.getObjectByName('Humanoid template').geometry.attributes.color);
 const mixer=new THREE.AnimationMixer(root);mixer.clipAction(clips[0]).play();mixer.update(.5);assert.ok(root.getObjectByName('LeftForearm').rotation.z<-.4);mixer.update(1.5);assert.ok(Math.abs(root.getObjectByName('LeftForearm').rotation.z)<1e-6);
 disposeDesign(root);
});
test('static character export contains no skeleton and scales for a 100 mm figure',()=>{
 const {root,clips}=buildCharacterExport(THREE,freshState('character'),.1);assert.equal(clips.length,0);root.traverse(o=>assert.ok(!o.isSkinnedMesh));assert.ok(Math.abs(new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).y-.1)<1e-6);disposeDesign(root);
});
test('sculpted mascot exports continuous body and tail surfaces with finite colors and usable rig weights',()=>{
 const state=freshState('character');Object.assign(state.params,{artStyle:3,ears:.65,muzzle:.4,tail:1.3});
 const {root}=buildCharacterExport(THREE,state,1.7,true);
 const bones=root.getObjectByName('Continuous mascot body').skeleton.bones;
 const boneName=idx=>bones[idx]?.name;
 for(const name of ['Continuous mascot body','Continuous bushy tail','Sculpted mascot head']){
  const mesh=root.getObjectByName(name);assert.ok(mesh,name);assert.ok(mesh.geometry.attributes.color);
  for(const value of mesh.geometry.attributes.position.array)assert.ok(Number.isFinite(value));
 }
 // Body must deform across multiple bones instead of locking rigidly to Head.
 const bodyIdx=root.getObjectByName('Continuous mascot body').geometry.attributes.skinIndex;
 const bodyBones=new Set();for(let i=0;i<bodyIdx.count;i++)bodyBones.add(boneName(bodyIdx.getX(i)));
 assert.ok(bodyBones.size>=4,'mascot body skins across multiple bones: '+[...bodyBones].join(','));
 // Tail binds to Hips, not Head.
 const tailIdx=root.getObjectByName('Continuous bushy tail').geometry.attributes.skinIndex;
 assert.equal(boneName(tailIdx.getX(0)),'Hips');
 assert.ok(!root.getObjectByName('Sleeve cap'),'shoulders belong to the sculpted body');
 assert.ok(!root.getObjectByName('Knee'),'knees belong to the sculpted body');
 root.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const w=mesh.geometry.attributes.skinWeight;for(let i=0;i<w.count;i++)assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);});
 assert.ok(Math.abs(new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).y-1.7)<1e-5);
 disposeDesign(root);
});
test('hero armor plates bind to their anatomical bones instead of Head',()=>{
 const state=freshState('character');Object.assign(state.params,{artStyle:4,outfit:1});
 const {root}=buildCharacterExport(THREE,state,1.7,true);
 const check=(name,expected)=>{
  const mesh=root.getObjectByName(name);assert.ok(mesh,name);
  const idx=mesh.geometry.attributes.skinIndex;
  const bound=mesh.skeleton.bones[idx.getX(0)]?.name;
  assert.equal(bound,expected,`${name} bound to ${bound}, expected ${expected}`);
 };
 check('Contoured breastplate','Chest');
 check('Raised back collar','Chest');
 check('Belt buckle','Hips');
 check('Overlapping abdominal armor','Spine');
 const armBones=new Set(),kneeBones=new Set(),pouchBones=new Set();
 root.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const b=m.skeleton.bones[m.geometry.attributes.skinIndex.getX(0)]?.name;
  if(m.name==='Layered shoulder guard')armBones.add(b);
  if(m.name==='Articulated knee guard')kneeBones.add(b);
  if(m.name==='Belt pouch')pouchBones.add(b);
 });
 assert.deepEqual([...armBones].sort(),['LeftUpperArm','RightUpperArm']);
 assert.deepEqual([...kneeBones].sort(),['LeftShin','RightShin']);
 assert.deepEqual([...pouchBones],['Hips']);
 disposeDesign(root);
});
test('character palette supports v1 legacy saves, v2 custom palettes, checks and targeted cache invalidation',()=>{
 const legacy=freshState('character');legacy.version=1;delete legacy.palette;
 const migrated=validateState(legacy);
 assert.deepEqual(migrated.palette,DEFAULT_CHARACTER_PALETTE);
 const custom=freshState('character');
 assert.equal(custom.version,2);
 custom.palette.iris='#22aa88';
 custom.palette.metal='not-a-color';
 custom.palette.trousers='#112233';
 custom.edits=['palette:iris','palette:trousers'];
 const checked=validateState(custom);
 assert.equal(checked.palette.iris,'#22aa88');
 assert.equal(checked.palette.metal,DEFAULT_CHARACTER_PALETTE.metal);
 const criteria=Object.fromEntries(checkState(checked));
 assert.equal(criteria['Customized face or hair'],true);
 assert.equal(criteria['Styled the outfit'],true);
 const baseColors=resolveCharacterColors(freshState('character'));
 const trouserColors=resolveCharacterColors(checked);
 const a=characterCacheKeys(checked.params,baseColors);
 const b=characterCacheKeys(checked.params,trouserColors);
 assert.equal(a.headKey,b.headKey,'changing trousers or iris reuses head mesh');
 assert.notEqual(a.bodyKey,b.bodyKey,'changing trousers rebuilds body mesh');
 const tex=new THREE.Texture();
 const g=buildDesign(THREE,checked,tex);
 const iris=g.getObjectByName('Iris');
 assert.equal('#'+iris.material.color.getHexString(),'#22aa88');
 tex.dispose();disposeDesign(g);
});
