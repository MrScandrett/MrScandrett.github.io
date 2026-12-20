import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { freshState, validateCharacterStudio } from '../assets/js/design3d/workshops.mjs';
import { buildDesign, disposeDesign } from '../assets/js/design3d/geometry.mjs';
import { applyExpression } from '../assets/js/design3d/character-studio.mjs';
import { buildCharacterExport } from '../assets/js/design3d/character-export.mjs';

test('meshMode validates cleanly and defaults to sdf', () => {
  assert.equal(validateCharacterStudio(undefined).meshMode, 'sdf');
  assert.equal(validateCharacterStudio({ meshMode: 'quad' }).meshMode, 'quad');
  assert.equal(validateCharacterStudio({ meshMode: 'nurbs' }).meshMode, 'sdf');
});

test('quad UV humanoid builds clean low-poly UV meshes with live morph targets', () => {
  const s = freshState('character');
  s.studio.meshMode = 'quad';
  s.params.artStyle = 0;
  const tex = new THREE.Texture();
  const group = buildDesign(THREE, s, tex);
  let tris = 0;
  group.traverse(m => {
    if (!m.isMesh) return;
    const g = m.geometry;
    assert.ok(g.attributes.position, `${m.name} position`);
    assert.ok(g.attributes.normal, `${m.name} normal`);
    assert.ok(g.attributes.uv, `${m.name} has UVs`);
    assert.ok(m.userData.bind, `${m.name} has bind metadata`);
    for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v), `${m.name} finite pos`);
    // Three.js SphereGeometry centers pole triangle UVs at 1 + 0.5/segments (up to ~1.0625 on 8-seg spheres).
    for (const v of g.attributes.uv.array) assert.ok(v >= -0.07 && v <= 1.07, `${m.name} UV out of range: ${v}`);
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  assert.ok(tris > 1500 && tris < 16000, `expected game-ready tri count, got ${tris}`);

  const head = group.userData.quadHead;
  assert.ok(head, 'quadHead exposed');
  for (const name of ['jawWidth', 'noseSize', 'browRidge', 'smile', 'mouthOpen', 'surprised']) {
    assert.ok(Object.hasOwn(head.morphTargetDictionary, name), `missing morph target ${name}`);
  }
  applyExpression(group, 'happy', 0);
  assert.ok(head.morphTargetInfluences[head.morphTargetDictionary.smile] > 0.8);
  applyExpression(group, 'surprised', 0);
  assert.ok(head.morphTargetInfluences[head.morphTargetDictionary.surprised] > 0.8);
  assert.ok(head.morphTargetInfluences[head.morphTargetDictionary.mouthOpen] > 0.5);
  applyExpression(group, 'neutral', 0);
  assert.ok(head.morphTargetInfluences.every(v => v === 0), 'neutral resets all morphs to 0');

  tex.dispose();
  disposeDesign(group);
});

test('all hair styles and outfits build cleanly in quad UV mode and export rigged with Mixamo', () => {
  const tex = new THREE.Texture();
  for (let hairStyle = 0; hairStyle <= 4; hairStyle++) {
    for (let outfit = 0; outfit <= 4; outfit++) {
      const s = freshState('character');
      s.studio.meshMode = 'quad';
      Object.assign(s.params, { artStyle: outfit === 2 ? 4 : 0, hairStyle, outfit, hair: 0.9 });
      const g = buildDesign(THREE, s, tex);
      assert.ok(g.userData.meshMode === 'quad');
      disposeDesign(g);
    }
  }
  tex.dispose();

  const hero = freshState('character');
  hero.studio.meshMode = 'quad';
  hero.params.artStyle = 4;
  hero.gear.back = 'wings';
  hero.gear.prop = 'sword';
  const { root, clips } = buildCharacterExport(THREE, hero, 1.7, true, { rigProfile: 'mixamo' });
  assert.equal(clips.length, 4);
  root.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const w = m.geometry.attributes.skinWeight;
    for (let i = 0; i < w.count; i++) {
      assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-5);
    }
  });
  disposeDesign(root);
});
