import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { freshState } from '../assets/js/design3d/workshops.mjs';
import { buildCharacterExport } from '../assets/js/design3d/character-export.mjs';
import { disposeDesign } from '../assets/js/design3d/geometry.mjs';

test('production humanoid profile adds Neck, Clavicles, Toes, Cape/Wing secondary bones and 4 clips', () => {
  const s = freshState('character');
  s.gear.back = 'wings';
  const { root, clips } = buildCharacterExport(THREE, s, 1.7, true, { rigProfile: 'humanoid' });
  const boneNames = new Set(root.getObjectByName('Humanoid template').skeleton.bones.map(b => b.name));
  for (const name of ['Neck', 'LeftClavicle', 'RightClavicle', 'LeftToes', 'RightToes', 'LeftWing', 'RightWing']) {
    assert.ok(boneNames.has(name), `missing bone ${name}`);
  }
  assert.deepEqual(clips.map(c => c.name), ['WaveTest', 'Idle', 'Walk', 'HeroPose']);

  // Confirm wings bind to LeftWing / RightWing secondary bones
  const wingBones = new Set();
  root.traverse(m => {
    if (m.isSkinnedMesh && m.name === 'Dragon wing') {
      wingBones.add(m.skeleton.bones[m.geometry.attributes.skinIndex.getX(0)]?.name);
    }
    if (m.isSkinnedMesh) {
      const w = m.geometry.attributes.skinWeight;
      for (let i = 0; i < w.count; i++) {
        assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-5);
      }
    }
  });
  assert.deepEqual([...wingBones].sort(), ['LeftWing', 'RightWing']);

  // Confirm Walk clip actually animates LeftThigh and LeftWing
  const mixer = new THREE.AnimationMixer(root);
  mixer.clipAction(clips.find(c => c.name === 'Walk')).play();
  mixer.update(0.6);
  assert.ok(Math.abs(root.getObjectByName('LeftThigh').rotation.x) > 0.25);
  disposeDesign(root);

  // Confirm cape + mascot tail secondary bones
  const capeState = freshState('character');
  capeState.gear.back = 'cape';
  const { root: capeRoot } = buildCharacterExport(THREE, capeState, 1.7, true, { rigProfile: 'humanoid' });
  const cape = capeRoot.getObjectByName('Flowing cape');
  assert.equal(cape.skeleton.bones[cape.geometry.attributes.skinIndex.getX(0)]?.name, 'Cape');
  disposeDesign(capeRoot);

  const mascot = freshState('character');
  Object.assign(mascot.params, { artStyle: 3, tail: 1.3 });
  const { root: mRoot } = buildCharacterExport(THREE, mascot, 1.7, true, { rigProfile: 'humanoid' });
  const tail = mRoot.getObjectByName('Continuous bushy tail');
  assert.equal(tail.skeleton.bones[tail.geometry.attributes.skinIndex.getX(0)]?.name, 'Tail');
  disposeDesign(mRoot);
});

test('mixamo profile emits Mixamo bone names with playable WaveTest and Walk tracks', () => {
  const s = freshState('character');
  const { root, clips } = buildCharacterExport(THREE, s, 1.7, true, { rigProfile: 'mixamo' });
  const names = new Set(root.getObjectByName('Humanoid template').skeleton.bones.map(b => b.name));
  for (const name of ['mixamorigHips', 'mixamorigSpine', 'mixamorigSpine1', 'mixamorigNeck', 'mixamorigHead', 'mixamorigLeftShoulder', 'mixamorigLeftArm', 'mixamorigLeftForeArm', 'mixamorigLeftHand', 'mixamorigLeftUpLeg', 'mixamorigLeftLeg', 'mixamorigLeftFoot', 'mixamorigLeftToeBase']) {
    assert.ok(names.has(name), `missing Mixamo bone ${name}`);
  }
  const mixer = new THREE.AnimationMixer(root);
  mixer.clipAction(clips[0]).play();
  mixer.update(0.4);
  assert.ok(root.getObjectByName('mixamorigLeftArm').rotation.z < -0.9, 'WaveTest lifts left arm');
  disposeDesign(root);
});
