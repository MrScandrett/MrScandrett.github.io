import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  GEAR_MODES,
  MODEL_T_MODULES,
  REAR_AXLE_RATIO,
  WHEEL_DIAMETER_IN,
  canInstallModule,
  computeDrivetrainTelemetry,
  getAssemblyProgress,
  getModuleById,
} from '../assets/js/lessons/henry-ford-model-t-data.mjs';

test('MODEL_T_MODULES defines 8 sequential stations with valid dependencies and camera presets', () => {
  assert.equal(MODEL_T_MODULES.length, 8);
  const ids = new Set();
  MODEL_T_MODULES.forEach((mod, idx) => {
    assert.equal(mod.station, idx + 1);
    assert.ok(!ids.has(mod.id), `duplicate module id: ${mod.id}`);
    ids.add(mod.id);
    assert.ok(CAMERA_PRESETS[mod.cameraPreset], `missing cameraPreset ${mod.cameraPreset}`);
    assert.ok(Array.isArray(mod.explode) && mod.explode.length === 3);
    assert.ok(Array.isArray(mod.specs) && mod.specs.length >= 3);
    for (const dep of mod.deps) {
      assert.ok(ids.has(dep), `dependency ${dep} for ${mod.id} must appear at an earlier station`);
    }
  });
  assert.ok(getModuleById('engine'));
  assert.equal(getModuleById('nonexistent'), null);
});

test('computeDrivetrainTelemetry matches Model T planetary and rear axle ratios', () => {
  assert.equal(REAR_AXLE_RATIO, 3.63);
  assert.equal(WHEEL_DIAMETER_IN, 30);
  assert.ok(GEAR_MODES.low && GEAR_MODES.high && GEAR_MODES.reverse && GEAR_MODES.neutral);

  const neutral = computeDrivetrainTelemetry(800, 'neutral');
  assert.equal(neutral.driveshaftRpm, 0);
  assert.equal(neutral.wheelRpm, 0);
  assert.equal(neutral.speedMph, 0);
  assert.equal(neutral.direction, 0);

  const highMax = computeDrivetrainTelemetry(1600, 'high');
  assert.equal(highMax.driveshaftRpm, 1600);
  assert.equal(highMax.direction, 1);
  assert.ok(highMax.wheelRpm > 440 && highMax.wheelRpm < 441.5);
  assert.ok(highMax.speedMph >= 39 && highMax.speedMph <= 40);

  const lowIdle = computeDrivetrainTelemetry(800, 'low');
  assert.equal(lowIdle.direction, 1);
  assert.ok(lowIdle.torqueMultiplier > 9.9 && lowIdle.torqueMultiplier < 10.05);
  assert.ok(lowIdle.speedMph > 6.5 && lowIdle.speedMph < 7.5);

  const reverse = computeDrivetrainTelemetry(1600, 'reverse');
  assert.equal(reverse.direction, -1);
  assert.equal(reverse.driveshaftRpm, 400);
  assert.ok(reverse.speedMph > 9.5 && reverse.speedMph < 10.2);

  // RPM clamping
  assert.equal(computeDrivetrainTelemetry(-200, 'high').engineRpm, 0);
  assert.equal(computeDrivetrainTelemetry(5000, 'high').engineRpm, 2000);
});

test('canInstallModule enforces dependency order and getAssemblyProgress tracks completion', () => {
  const installed = new Set();

  // Body cannot be installed before frame, cooling, fuel, controls
  const earlyBody = canInstallModule(installed, 'body');
  assert.equal(earlyBody.ok, false);
  assert.ok(earlyBody.missingDeps.includes('frame'));
  assert.match(earlyBody.reason, /Vanadium Steel Ladder Frame/);

  // Progress starts at 0/8 suggesting frame
  let prog = getAssemblyProgress(installed);
  assert.equal(prog.count, 0);
  assert.equal(prog.complete, false);
  assert.equal(prog.nextSuggestedId, 'frame');

  // Install all 8 stations in order
  for (const mod of MODEL_T_MODULES) {
    const check = canInstallModule(installed, mod.id);
    assert.equal(check.ok, true, `expected ${mod.id} to be installable: ${check.reason}`);
    installed.add(mod.id);
  }

  // Re-installing an already bolted module is rejected cleanly
  const dup = canInstallModule(installed, 'frame');
  assert.equal(dup.ok, false);
  assert.equal(dup.alreadyInstalled, true);

  prog = getAssemblyProgress(installed);
  assert.equal(prog.count, 8);
  assert.equal(prog.percent, 100);
  assert.equal(prog.complete, true);
  assert.equal(prog.nextSuggestedId, null);
  assert.equal(prog.lineMinutes, 93);
  assert.equal(prog.craftHours, 12.5);
});
