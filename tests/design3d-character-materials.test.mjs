import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CHARACTER_MATERIAL_DEFAULTS, freshState, validateCharacterMaterials, validateState } from '../assets/js/design3d/workshops.mjs';
import { EYE_STYLES, OUTFIT_FABRICS, SKIN_FINISHES, applyCharacterMaterials } from '../assets/js/design3d/character-materials.mjs';
import { buildDesign, disposeDesign } from '../assets/js/design3d/geometry.mjs';

test('material settings migrate cleanly on legacy saves and clamp invalid values', () => {
  const legacy = freshState('character');
  legacy.version = 1;
  delete legacy.materials;
  assert.deepEqual(validateState(legacy).materials, CHARACTER_MATERIAL_DEFAULTS);

  const custom = validateCharacterMaterials({
    skinFinish: 'metallic',
    outfitFabric: 'scales',
    eyeStyle: 'star',
    metalWear: 2.5,
    emissiveAccent: -0.4
  });
  assert.equal(custom.skinFinish, 'metallic');
  assert.equal(custom.outfitFabric, 'scales');
  assert.equal(custom.eyeStyle, 'star');
  assert.equal(custom.metalWear, 1);
  assert.equal(custom.emissiveAccent, 0);

  const bad = validateCharacterMaterials({ skinFinish: 'lava', outfitFabric: 'bubblewrap', eyeStyle: 'laser' });
  assert.deepEqual(bad, CHARACTER_MATERIAL_DEFAULTS);
});

test('applyCharacterMaterials updates skin, fabric, worn metal, glow accents and glowing eyes', () => {
  assert.ok(Object.keys(SKIN_FINISHES).length >= 5);
  assert.ok(Object.keys(OUTFIT_FABRICS).length >= 6);
  assert.ok(Object.keys(EYE_STYLES).length >= 6);

  const state = freshState('character');
  state.params.artStyle = 4;
  state.gear.back = 'cape';
  state.gear.headwear = 'halo';
  state.palette.iris = '#22ddee';
  state.materials = {
    skinFinish: 'metallic',
    outfitFabric: 'silk',
    eyeStyle: 'glow',
    metalWear: 0.9,
    emissiveAccent: 1
  };
  const tex = new THREE.Texture();
  const group = buildDesign(THREE, state, tex);
  const body = group.getObjectByName('Humanoid template');
  const cape = group.getObjectByName('Flowing cape');
  const plate = group.getObjectByName('Contoured breastplate');
  const iris = group.getObjectByName('Iris');
  const halo = group.getObjectByName('Halo');

  assert.equal(body.material.metalness, SKIN_FINISHES.metallic.metalness);
  assert.equal(cape.material.roughness, OUTFIT_FABRICS.silk.roughness);
  assert.ok(plate.material.roughness > 0.6, 'high metalWear roughens armor');
  assert.ok(iris.material.emissiveIntensity > 1.2, 'glow eyes emit light');
  assert.ok(halo.material.emissiveIntensity > 1.2, 'halo emits with emissiveAccent');

  // Switch finish cleanly on existing group without remeshing
  state.materials.skinFinish = 'matte';
  state.materials.eyeStyle = 'natural';
  applyCharacterMaterials(THREE, group, state, { iris: '#22ddee' });
  assert.equal(body.material.roughness, SKIN_FINISHES.matte.roughness);
  assert.equal(iris.material.emissiveIntensity, 0);

  tex.dispose();
  disposeDesign(group);
});
