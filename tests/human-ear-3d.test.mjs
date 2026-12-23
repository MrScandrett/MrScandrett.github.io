import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  COCHLEA_TURNS,
  EAR_MODULES,
  EAR_PRESETS,
  getCochlearTurnAngle,
  getModuleById,
} from '../assets/js/lessons/human-ear-data.mjs';

test('EAR_MODULES defines 8 unique anatomical structures with valid camera presets and copy', () => {
  assert.equal(EAR_MODULES.length, 8);
  const ids = new Set();

  EAR_MODULES.forEach((mod, idx) => {
    assert.equal(mod.order, idx + 1);
    assert.ok(!ids.has(mod.id), `duplicate module id: ${mod.id}`);
    ids.add(mod.id);
    assert.ok(CAMERA_PRESETS[mod.cameraPreset], `missing cameraPreset ${mod.cameraPreset}`);
    assert.ok(Array.isArray(mod.explode) && mod.explode.length === 3);
    assert.ok(Array.isArray(mod.specs) && mod.specs.length >= 3);
    assert.ok(mod.tagline && mod.structure && mod.physiology && mod.clinicalNote);
  });

  assert.ok(getModuleById('cochlea'));
  assert.ok(getModuleById('ossicles'));
  assert.equal(getModuleById('nonexistent'), null);
});

test('EAR_PRESETS reference valid camera presets and module ids', () => {
  const validIds = new Set(EAR_MODULES.map((m) => m.id));
  for (const [key, preset] of Object.entries(EAR_PRESETS)) {
    assert.ok(CAMERA_PRESETS[preset.camera], `invalid camera preset in ${key}`);
    assert.ok(Array.isArray(preset.visible) && preset.visible.length > 0);
    for (const id of preset.visible) {
      assert.ok(validIds.has(id), `unknown visible id ${id} in preset ${key}`);
    }
    if (preset.selected) {
      assert.ok(validIds.has(preset.selected), `unknown selected id ${preset.selected} in preset ${key}`);
    }
  }
});

test('getCochlearTurnAngle maps tonotopic place across 2.5 spiral turns monotonically', () => {
  assert.equal(COCHLEA_TURNS, 2.5);
  assert.equal(getCochlearTurnAngle(0), 0);
  assert.equal(getCochlearTurnAngle(1), 5 * Math.PI);
  assert.equal(getCochlearTurnAngle(-1), 0);
  assert.equal(getCochlearTurnAngle(2), 5 * Math.PI);

  const a1 = getCochlearTurnAngle(0.2);
  const a2 = getCochlearTurnAngle(0.5);
  const a3 = getCochlearTurnAngle(0.8);
  assert.ok(a1 < a2 && a2 < a3);
});
