import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CHARACTER_GEAR_DEFAULTS, checkState, freshState, validateCharacterGear, validateState } from '../assets/js/design3d/workshops.mjs';
import { GEAR_OPTIONS, addModularGear } from '../assets/js/design3d/character-modular.mjs';
import { buildCharacterExport } from '../assets/js/design3d/character-export.mjs';
import { buildDesign, disposeDesign } from '../assets/js/design3d/geometry.mjs';
import { poseCharacterGroup } from '../assets/js/design3d/character-studio.mjs';

test('gear settings migrate cleanly on legacy saves, reject invalid entries and satisfy design checks', () => {
  const legacy = freshState('character');
  legacy.version = 1;
  delete legacy.gear;
  assert.deepEqual(validateState(legacy).gear, CHARACTER_GEAR_DEFAULTS);

  const bad = validateCharacterGear({ headwear: 'jet-hat', ears: 'elf', back: 'wings', prop: 'laser-banana' });
  assert.equal(bad.headwear, 'none');
  assert.equal(bad.ears, 'elf');
  assert.equal(bad.back, 'wings');
  assert.equal(bad.prop, 'none');

  const s = freshState('character');
  s.gear.ears = 'horns';
  s.gear.back = 'cape';
  s.edits = ['gear:ears', 'gear:back'];
  const checks = Object.fromEntries(checkState(validateState(s)));
  assert.equal(checks['Customized face or hair'], true);
  assert.equal(checks['Styled the outfit'], true);
});

test('every modular gear option produces finite geometry with explicit bone binding', () => {
  const base = freshState('character');
  for (const [slot, items] of Object.entries(GEAR_OPTIONS)) {
    for (const [val] of items) {
      if (val === 'none' || val === 'default') continue;
      const g = new THREE.Group();
      const s = { ...base, gear: { ...CHARACTER_GEAR_DEFAULTS, [slot]: val } };
      const count = addModularGear(THREE, g, s, { cloth: '#386479', leather: '#49362d', metal: '#8d98a3', gold: '#c9a24a', hair: '#2e231d', iris: '#2288aa', skin: '#b77e5d' });
      assert.ok(count > 0, `${slot}:${val} added geometry`);
      g.traverse(m => {
        if (!m.isMesh) return;
        assert.ok(m.userData.bind, `${slot}:${val} mesh ${m.name} has bind metadata`);
        for (const v of m.geometry.attributes.position.array) assert.ok(Number.isFinite(v), `${slot}:${val} finite positions`);
      });
      disposeDesign(g);
    }
  }
});

test('rigged export and live pose bind every modular gear slot to its anatomical bone', () => {
  const s = freshState('character');
  Object.assign(s.gear, { headwear: 'crown', ears: 'horns', back: 'wings', shoulders: 'pauldrons', neck: 'scarf', facial: 'freckles', prop: 'sword' });
  const { root } = buildCharacterExport(THREE, s, 1.7, true);
  const boundTo = name => {
    const bones = new Set();
    root.traverse(m => {
      if (m.isSkinnedMesh && m.name === name) {
        bones.add(m.skeleton.bones[m.geometry.attributes.skinIndex.getX(0)]?.name);
      }
    });
    return [...bones].sort();
  };
  assert.deepEqual(boundTo('Crown band'), ['Head']);
  assert.deepEqual(boundTo('Curved horn'), ['Head']);
  assert.deepEqual(boundTo('Freckle'), ['Head']);
  assert.deepEqual(boundTo('Dragon wing'), ['Chest']);
  assert.deepEqual(boundTo('Scarf wrap'), ['Chest']);
  assert.deepEqual(boundTo('Knight pauldron'), ['LeftUpperArm', 'RightUpperArm']);
  assert.deepEqual(boundTo('Sword blade'), ['LeftHand']);
  disposeDesign(root);

  const s2 = freshState('character');
  s2.gear.prop = 'shield';
  s2.gear.back = 'cape';
  const { root: root2 } = buildCharacterExport(THREE, s2, 1.7, true);
  const findBone = name => root2.getObjectByName(name)?.skeleton.bones[root2.getObjectByName(name).geometry.attributes.skinIndex.getX(0)]?.name;
  assert.equal(findBone('Shield face'), 'RightHand');
  assert.equal(findBone('Flowing cape'), 'Chest');
  disposeDesign(root2);

  // Confirm live posing attaches modular gear smoothly onto the posed skeleton
  const tex = new THREE.Texture();
  const raw = buildDesign(THREE, s, tex);
  const posed = poseCharacterGroup(THREE, raw, s, 'wave');
  assert.ok(posed.getObjectByName('Sword blade')?.isSkinnedMesh);
  assert.ok(posed.getObjectByName('Dragon wing')?.isSkinnedMesh);
  tex.dispose();
  disposeDesign(posed);
  disposeDesign(raw);
});
