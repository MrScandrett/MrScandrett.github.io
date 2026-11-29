import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  CONSTRUCTION_PHASES,
  PAINT_FINISHES,
  PLATFORM_HEIGHTS_M,
  SCALE_MONUMENTS,
  TOTAL_DAYS,
  TOTAL_IRON_TONNES,
  TOTAL_PARTS,
  TOTAL_RIVETS,
  TOWER_HEIGHT_M,
  formatDateFromDay,
  getConstructionState,
  getInnerHalfWidth,
  getOuterHalfWidth,
  getPhaseAtProgress,
  getPhaseById,
} from '../assets/js/lessons/gustave-eiffel-timelapse-data.mjs';

test('CONSTRUCTION_PHASES form a contiguous 0..1 timeline with valid camera presets and metadata', () => {
  assert.equal(CONSTRUCTION_PHASES.length, 8);
  let cursor = 0;
  const ids = new Set();

  CONSTRUCTION_PHASES.forEach((phase, idx) => {
    assert.equal(phase.index, idx + 1);
    assert.ok(!ids.has(phase.id), `duplicate phase id: ${phase.id}`);
    ids.add(phase.id);
    assert.equal(phase.startPct, cursor, `gap or overlap before phase ${phase.id}`);
    assert.ok(phase.endPct > phase.startPct);
    cursor = phase.endPct;

    assert.ok(CAMERA_PRESETS[phase.cameraPreset], `missing cameraPreset ${phase.cameraPreset}`);
    assert.ok(Array.isArray(phase.specs) && phase.specs.length >= 3);
    assert.ok(phase.summary.length > 20);
    assert.ok(phase.engineeringTrick.length > 20);
    assert.ok(phase.safetyNote.length > 20);
  });

  assert.equal(cursor, 1);
  assert.ok(getPhaseById('scaffolds'));
  assert.equal(getPhaseById('nonexistent'), null);
  assert.equal(getPhaseAtProgress(0).id, 'foundations');
  assert.equal(getPhaseAtProgress(0.35).id, 'scaffolds');
  assert.equal(getPhaseAtProgress(1).id, 'opening');
});

test('formatDateFromDay uses UTC dates matching historical ground-breaking and opening day', () => {
  assert.equal(formatDateFromDay(0), 'Jan 28, 1887');
  assert.equal(formatDateFromDay(TOTAL_DAYS), 'Mar 31, 1889');
  assert.equal(formatDateFromDay(-10), 'Jan 28, 1887');
  assert.equal(formatDateFromDay(TOTAL_DAYS + 50), 'Mar 31, 1889');
});

test('getOuterHalfWidth and getInnerHalfWidth match real Eiffel Tower monument dimensions', () => {
  assert.equal(getOuterHalfWidth(0), 62.5);
  assert.equal(getInnerHalfWidth(0), 37.1);
  assert.equal(getOuterHalfWidth(PLATFORM_HEIGHTS_M.first), 35.35);
  assert.equal(getInnerHalfWidth(PLATFORM_HEIGHTS_M.first), 18.5);
  assert.equal(getOuterHalfWidth(PLATFORM_HEIGHTS_M.second), 20.45);
  assert.equal(getInnerHalfWidth(PLATFORM_HEIGHTS_M.second), 7.0);
  assert.equal(getInnerHalfWidth(136), 0);
  assert.equal(getInnerHalfWidth(200), 0);
  assert.equal(getOuterHalfWidth(TOWER_HEIGHT_M), 1.6);

  // Outer silhouette narrows monotonically from ground to crown
  let prev = Infinity;
  for (let h = 0; h <= TOWER_HEIGHT_M; h += 5) {
    const w = getOuterHalfWidth(h);
    assert.ok(w <= prev, `outer width increased at ${h}m: ${w} > ${prev}`);
    prev = w;
  }
});

test('getConstructionState is monotonic in totals, handles scaffolds and cranes, and clamps inputs', () => {
  const start = getConstructionState(-0.5);
  assert.equal(start.progress, 0);
  assert.equal(start.heightM, 0);
  assert.equal(start.ironTonnes, 0);
  assert.equal(start.partsCount, 0);
  assert.equal(start.rivetsCount, 0);
  assert.equal(start.craneMode, 'none');

  const end = getConstructionState(1.5);
  assert.equal(end.progress, 1);
  assert.equal(end.heightM, 300);
  assert.equal(end.ironTonnes, TOTAL_IRON_TONNES);
  assert.equal(end.partsCount, TOTAL_PARTS);
  assert.equal(end.rivetsCount, TOTAL_RIVETS);
  assert.equal(end.craneMode, 'none');
  assert.equal(end.dateLabel, 'Mar 31, 1889');

  // Monotonicity across 200 samples
  let prevH = -1;
  let prevIron = -1;
  let prevParts = -1;
  let prevRivets = -1;
  for (let i = 0; i <= 200; i++) {
    const s = getConstructionState(i / 200);
    assert.ok(s.heightM >= prevH);
    assert.ok(s.ironTonnes >= prevIron);
    assert.ok(s.partsCount >= prevParts);
    assert.ok(s.rivetsCount >= prevRivets);
    prevH = s.heightM;
    prevIron = s.ironTonnes;
    prevParts = s.partsCount;
    prevRivets = s.rivetsCount;
  }

  // Timber scaffolds rise for Phase 3 and are dismantled after Phase 4
  const phase3 = getConstructionState(0.38);
  assert.ok(phase3.scaffoldProgress > 0.9, `expected scaffolds up at 0.38, got ${phase3.scaffoldProgress}`);
  assert.equal(phase3.craneMode, 'leg');

  const postDeck1 = getConstructionState(0.6);
  assert.equal(postDeck1.scaffoldProgress, 0);
  assert.equal(postDeck1.craneMode, 'leg');

  const upperShaft = getConstructionState(0.78);
  assert.equal(upperShaft.craneMode, 'shaft');
  assert.ok(upperShaft.craneHeightM > 116 && upperShaft.craneHeightM < 278);

  assert.ok(PAINT_FINISHES.venetian1889);
  assert.equal(SCALE_MONUMENTS.length, 3);
});
