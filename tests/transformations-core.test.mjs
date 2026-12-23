import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_SHAPES,
  applyPipeline,
  applyTransform,
  classifyRelation,
  describeStepRule,
  measureShape,
} from '../assets/js/lessons/transformations-core.mjs';

const flag = PRESET_SHAPES.flag.points;

test('translate preserves size, perimeter, area, and orientation', () => {
  const moved = applyTransform(flag, { type: 'translate', dx: -4, dy: 5 });
  assert.equal(moved[0].x, flag[0].x - 4);
  assert.equal(moved[0].y, flag[0].y + 5);
  const rel = classifyRelation(flag, moved);
  assert.equal(rel.kind, 'congruent');
  assert.equal(rel.orientationFlipped, false);
  assert.equal(rel.before.area, rel.after.area);
});

test('reflection flips orientation while rotation preserves it', () => {
  const flipped = applyTransform(flag, { type: 'reflect', axis: 'y' });
  assert.equal(flipped[0].x, -flag[0].x);
  assert.equal(flipped[0].y, flag[0].y);
  assert.equal(classifyRelation(flag, flipped).orientationFlipped, true);
  assert.equal(classifyRelation(flag, flipped).kind, 'congruent');

  const rotated = applyTransform(flag, { type: 'rotate', deg: 90 });
  assert.equal(rotated[0].x, -flag[0].y);
  assert.equal(rotated[0].y, flag[0].x);
  assert.equal(classifyRelation(flag, rotated).orientationFlipped, false);
  assert.equal(classifyRelation(flag, rotated).kind, 'congruent');
});

test('dilation scales perimeter by k and area by k^2', () => {
  const scaled = applyTransform(flag, { type: 'dilate', k: 2 });
  const m0 = measureShape(flag);
  const m1 = measureShape(scaled);
  assert.ok(Math.abs(m1.perimeter / m0.perimeter - 2) < 1e-3);
  assert.ok(Math.abs(m1.area / m0.area - 4) < 1e-3);
  const rel = classifyRelation(flag, scaled);
  assert.equal(rel.kind, 'similar');
  assert.equal(rel.scaleFactor, 2);
  assert.equal(rel.areaRatio, 4);
});

test('chaining transformations is order-sensitive', () => {
  const a = applyPipeline(flag, [{ type: 'reflect', axis: 'y' }, { type: 'translate', dx: 2, dy: 0 }]).result;
  const b = applyPipeline(flag, [{ type: 'translate', dx: 2, dy: 0 }, { type: 'reflect', axis: 'y' }]).result;
  assert.notEqual(a[0].x, b[0].x);
  assert.equal(describeStepRule({ type: 'rotate', deg: 270 }), '(x, y) → (y, −x)');
});
