import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  DECONSTRUCTION_PRESETS,
  DRIVE_MODES,
  MAGLEV_MODULES,
  computeMaglevTelemetry,
  evaluateAnatomyGoals,
  getModuleById,
} from '../assets/js/lessons/maglev-train-data.mjs';

test('MAGLEV_MODULES defines 8 complete mechanical subsystems', () => {
  assert.equal(MAGLEV_MODULES.length, 8);
  const ids = new Set();
  for (const mod of MAGLEV_MODULES) {
    assert.ok(mod.id && !ids.has(mod.id));
    ids.add(mod.id);
    assert.ok(mod.name && mod.shortName && mod.category);
    assert.equal(mod.explode.length, 3);
    assert.equal(mod.specs.length, 4);
    assert.ok(CAMERA_PRESETS[mod.cameraPreset], `Missing camera preset ${mod.cameraPreset}`);
    assert.ok(mod.tagline && mod.howItWorks && mod.whyNeeded && mod.tradeoff);
  }
});

test('getModuleById returns matching subsystem or falls back to first', () => {
  assert.equal(getModuleById('sensors').index, 6);
  assert.equal(getModuleById('nonexistent').id, MAGLEV_MODULES[0].id);
});

test('DRIVE_MODES and DECONSTRUCTION_PRESETS have valid references', () => {
  assert.equal(DRIVE_MODES.parked.levitating, false);
  assert.equal(DRIVE_MODES.parked.speedKmh, 0);
  assert.equal(DRIVE_MODES.hover.levitating, true);
  assert.equal(DRIVE_MODES.cruise.speedKmh, 300);
  assert.equal(DRIVE_MODES.highspeed.speedKmh, 430);

  const validIds = new Set(MAGLEV_MODULES.map((m) => m.id));
  for (const preset of Object.values(DECONSTRUCTION_PRESETS)) {
    assert.ok(CAMERA_PRESETS[preset.camera]);
    for (const h of preset.hidden) {
      assert.ok(validIds.has(h), `Unknown hidden module ${h}`);
    }
  }
});

test('computeMaglevTelemetry models parked, hover, stator frequency, and quadratic aero drag', () => {
  const parked = computeMaglevTelemetry({ speedKmh: 0, levitating: false, targetGapCm: 10, currentPct: 0 });
  assert.equal(parked.actualGapCm, 0);
  assert.equal(parked.statorFreqHz, 0);
  assert.equal(parked.levPowerKw, 0);
  assert.equal(parked.aeroDragKn, 0);
  assert.equal(parked.statusLabel, 'Parked on Skids');

  const hover = computeMaglevTelemetry({ speedKmh: 0, levitating: true, targetGapCm: 10, currentPct: 68 });
  assert.equal(hover.actualGapCm, 10);
  assert.equal(hover.statorFreqHz, 0);
  assert.ok(hover.levPowerKw > 0);
  assert.equal(hover.statusLabel, 'Static EMS Hover');

  const slow = computeMaglevTelemetry({ speedKmh: 200, levitating: true, targetGapCm: 10, currentPct: 74 });
  const fast = computeMaglevTelemetry({ speedKmh: 400, levitating: true, targetGapCm: 10, currentPct: 84 });
  assert.ok(fast.statorFreqHz > slow.statorFreqHz * 1.95);
  // Doubling speed quadruples aerodynamic drag (within rounding)
  assert.ok(Math.abs(fast.aeroDragKn / slow.aeroDragKn - 4) < 0.15);
});

test('evaluateAnatomyGoals tracks all 4 mastery conditions accurately', () => {
  const empty = evaluateAnatomyGoals();
  assert.deepEqual(empty, {
    inspectedAll: false,
    deconstructed: false,
    inspectedFields: false,
    testedAction: false,
  });

  const partial = evaluateAnatomyGoals({
    inspectedIds: ['guideway', 'bogie'],
    maxExplode: 55,
    usedCutawayOrHide: false,
    viewedBogieFields: true,
    testedDriveModes: ['parked', 'cruise'],
  });
  assert.equal(partial.inspectedAll, false);
  assert.equal(partial.deconstructed, true);
  assert.equal(partial.inspectedFields, true);
  assert.equal(partial.testedAction, true);

  const complete = evaluateAnatomyGoals({
    inspectedIds: MAGLEV_MODULES.map((m) => m.id),
    maxExplode: 0,
    usedCutawayOrHide: true,
    viewedBogieFields: true,
    testedDriveModes: ['parked', 'highspeed'],
  });
  assert.deepEqual(complete, {
    inspectedAll: true,
    deconstructed: true,
    inspectedFields: true,
    testedAction: true,
  });
});
