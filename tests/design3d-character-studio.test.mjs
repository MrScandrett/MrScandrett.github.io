import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CHARACTER_STUDIO_DEFAULTS, WORKSHOPS, freshState, validateCharacterStudio, validateState } from '../assets/js/design3d/workshops.mjs';
import { EXPRESSION_PRESETS, LIGHTING_PRESETS, POSE_PRESETS, applyExpression, blendPresets, poseCharacterGroup, randomizeCharacter } from '../assets/js/design3d/character-studio.mjs';
import { buildDesign, disposeDesign } from '../assets/js/design3d/geometry.mjs';

test('studio settings validate safely and migrate on legacy character saves', () => {
  const legacy = freshState('character');
  legacy.version = 1;
  delete legacy.studio;
  const restored = validateState(legacy);
  assert.deepEqual(restored.studio, CHARACTER_STUDIO_DEFAULTS);

  const custom = validateCharacterStudio({
    pose: 'heroic',
    expression: 'wink',
    lighting: 'cyber',
    turntable: true,
    idle: false,
    keyAngle: 420,
    keyIntensity: 0.01,
    fillIntensity: -2,
    rimIntensity: 9
  });
  assert.equal(custom.pose, 'heroic');
  assert.equal(custom.expression, 'wink');
  assert.equal(custom.lighting, 'cyber');
  assert.equal(custom.turntable, true);
  assert.equal(custom.idle, false);
  assert.equal(custom.keyAngle, 360);
  assert.equal(custom.keyIntensity, 0.2);
  assert.equal(custom.fillIntensity, 0);
  assert.equal(custom.rimIntensity, 5);
});

test('preset blending interpolates proportions and colors cleanly', () => {
  const a = { params: { artStyle: 0, height: 4, shoulders: 1, torso: 1.4, waist: 0.8, leg: 1.8, arm: 1.5, head: 1, jaw: 0.7, eyes: 1.2, brows: 0, nose: 0.7, mouth: 0.9, hair: 0.8, hairStyle: 1, outfit: 1 }, color: '#000000', secondary: '#ff0000' };
  const b = { params: { artStyle: 4, height: 6, shoulders: 1.5, torso: 2, waist: 1, leg: 2.6, arm: 2.3, head: 0.8, jaw: 1, eyes: 0.8, brows: -10, nose: 1, mouth: 1.1, hair: 0.4, hairStyle: 3, outfit: 2 }, color: '#ffffff', secondary: '#0000ff' };
  const mid = blendPresets(a, b, 0.5, freshState('character').params);
  assert.equal(mid.params.height, 5);
  assert.equal(mid.params.shoulders, 1.25);
  assert.equal(mid.color, '#808080');
  assert.equal(mid.secondary, '#800080');
  assert.equal(mid.params.artStyle, 4);
});

test('smart randomizer strictly respects category locks', () => {
  const base = freshState('character');
  base.params.artStyle = 0;
  base.params.height = 5.4;
  base.params.jaw = 0.88;
  base.palette.iris = '#112233';
  let seed = 0.1234567;
  const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const locks = { style: true, body: true, face: true, hair: false, outfit: false, color: true };
  const rolled = randomizeCharacter(base, locks, WORKSHOPS.character.fields, rng);
  assert.equal(rolled.params.artStyle, base.params.artStyle);
  assert.equal(rolled.params.height, base.params.height);
  assert.equal(rolled.params.shoulders, base.params.shoulders);
  assert.equal(rolled.params.jaw, base.params.jaw);
  assert.equal(rolled.color, base.color);
  assert.equal(rolled.secondary, base.secondary);
  assert.equal(rolled.palette.iris, '#112233');
  assert.ok(rolled.params.hairStyle >= 0 && rolled.params.hairStyle <= 4);
  assert.ok(rolled.params.outfit >= 0 && rolled.params.outfit <= 4);
});

test('expressions transform eye and mouth meshes around their local centers and restore neutral', () => {
  const state = freshState('character');
  const tex = new THREE.Texture();
  const group = buildDesign(THREE, state, tex);
  const mouth = group.getObjectByName('Mouth');
  const eyes = [];
  group.traverse(m => { if (m.isMesh && m.name === 'Eye') eyes.push(m); });
  assert.equal(eyes.length, 2);
  const baseMouthY = mouth.position.y;
  mouth.geometry.computeBoundingBox();
  const bb = mouth.geometry.boundingBox;
  const localMidY = (bb.min.y + bb.max.y) / 2;
  const mouthMidBefore = mouth.position.y + localMidY * mouth.scale.y;
  applyExpression(group, 'wink', 0);
  const closedEye = eyes.find(e => e.scale.y < 0.5);
  assert.ok(closedEye, 'wink closes one eye');
  applyExpression(group, 'surprised', 0);
  assert.ok(eyes.every(e => e.scale.y > 1.2), 'surprised opens both eyes wide');
  // Geometry-baked mouth tube stays centered at its lip midpoint when scaled vertically.
  const mouthMidAfter = mouth.position.y + localMidY * mouth.scale.y;
  assert.ok(Math.abs(mouthMidAfter - mouthMidBefore) < 0.05, `mouth shifted ${mouthMidAfter - mouthMidBefore}`);
  applyExpression(group, 'neutral', 0);
  assert.ok(eyes.every(e => Math.abs(e.scale.y - 1) < 1e-6));
  assert.ok(Math.abs(mouth.position.y - baseMouthY) < 1e-6);
  tex.dispose();
  disposeDesign(group);
});

test('pose preview creates a valid 16-bone posed SkinnedMesh rig without modifying rest pose', () => {
  assert.ok(Object.keys(POSE_PRESETS).length >= 5);
  assert.ok(Object.keys(LIGHTING_PRESETS).length >= 5);
  assert.ok(Object.keys(EXPRESSION_PRESETS).length >= 6);
  const state = freshState('character');
  state.params.artStyle = 4;
  const tex = new THREE.Texture();
  const raw = buildDesign(THREE, state, tex);
  const same = poseCharacterGroup(THREE, raw, state, 'apose');
  assert.equal(same, raw);
  const posed = poseCharacterGroup(THREE, raw, state, 'wave');
  assert.notEqual(posed, raw);
  assert.equal(posed.userData.posedSkeleton.bones.length, 16);
  const leftArm = posed.userData.posedSkeleton.bones.find(b => b.name === 'LeftUpperArm');
  assert.ok(leftArm.rotation.z < -1.0, 'wave raises left arm');
  posed.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const w = m.geometry.attributes.skinWeight;
    for (let i = 0; i < w.count; i++) {
      assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-5);
    }
  });
  tex.dispose();
  disposeDesign(posed);
  disposeDesign(raw);
});
