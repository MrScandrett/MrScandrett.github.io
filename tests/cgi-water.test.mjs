import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BASE_DAMPING_FACTOR,
  PRACTICE_PROBLEMS,
  checkPracticeAnswer,
  chooseAdaptivePixelRatio,
  clampDt,
  computeAutoRotateAngle,
  computeBloomResolution,
  computeDampingFactor,
  pipelineNormalRgb,
  pipelineWave,
  pipelineWaveSlope,
  schlickFresnel,
  stepOceanTime,
  stepPipelinePhase,
  sunDirectionFromElevation,
} from '../assets/js/lessons/cgi-water-math.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('dt-based ocean wave clock advances equally at 60 Hz, 120 Hz, and 30 Hz', () => {
  let t60 = 0;
  for (let i = 0; i < 60; i += 1) {
    t60 = stepOceanTime(t60, 1 / 60, 1.5);
  }

  let t120 = 0;
  for (let i = 0; i < 120; i += 1) {
    t120 = stepOceanTime(t120, 1 / 120, 1.5);
  }

  let t30 = 0;
  for (let i = 0; i < 30; i += 1) {
    t30 = stepOceanTime(t30, 1 / 30, 1.5);
  }

  assert.ok(Math.abs(t60 - 1.5) < 1e-9);
  assert.ok(Math.abs(t120 - 1.5) < 1e-9);
  assert.ok(Math.abs(t30 - 1.5) < 1e-9);
  assert.equal(stepOceanTime(4.2, 1 / 60, 2, false), 4.2, 'paused waves stay frozen');
});

test('clampDt caps stall spikes and rejects negative/non-finite inputs', () => {
  assert.equal(clampDt(-0.1), 0);
  assert.equal(clampDt(NaN), 0);
  assert.equal(clampDt(Infinity), 0);
  assert.equal(clampDt(2.5), 0.05);
  assert.equal(clampDt(0.016), 0.016);
});

test('Phase 3 pipeline phase stepper is frame-rate independent and matches 60 Hz baseline', () => {
  let p60 = 0;
  for (let i = 0; i < 60; i += 1) {
    p60 = stepPipelinePhase(p60, 1 / 60, true);
  }
  let p120 = 0;
  for (let i = 0; i < 120; i += 1) {
    p120 = stepPipelinePhase(p120, 1 / 120, true);
  }
  assert.ok(Math.abs(p60 - 2.7) < 1e-9);
  assert.ok(Math.abs(p120 - p60) < 1e-9);
  assert.equal(stepPipelinePhase(1.25, 1 / 60, false), 1.25);
});

test('OrbitControls damping and auto-rotate are frame-rate independent', () => {
  // Exponential decay over 1 second (60 ticks at 60 Hz vs 120 ticks at 120 Hz)
  let rem60 = 1;
  const k60 = computeDampingFactor(BASE_DAMPING_FACTOR, 1 / 60);
  for (let i = 0; i < 60; i += 1) rem60 *= 1 - k60;

  let rem120 = 1;
  const k120 = computeDampingFactor(BASE_DAMPING_FACTOR, 1 / 120);
  for (let i = 0; i < 120; i += 1) rem120 *= 1 - k120;

  assert.ok(Math.abs(rem60 - rem120) < 1e-9);
  assert.ok(Math.abs(k60 - BASE_DAMPING_FACTOR) < 1e-12);

  const angle60 = 60 * computeAutoRotateAngle(0.5, 1 / 60);
  const angle120 = 120 * computeAutoRotateAngle(0.5, 1 / 120);
  assert.ok(Math.abs(angle60 - angle120) < 1e-9);
});

test('sunDirectionFromElevation produces unit vectors matching Three.js spherical coords', () => {
  const zenith = sunDirectionFromElevation(90);
  assert.ok(Math.abs(zenith.y - 1) < 1e-9);
  assert.ok(Math.abs(zenith.x) < 1e-9);

  const horizon = sunDirectionFromElevation(0);
  assert.ok(Math.abs(horizon.y) < 1e-9);
  assert.ok(Math.abs(horizon.z + 1) < 1e-9);

  const mid = sunDirectionFromElevation(45);
  const mag = Math.hypot(mid.x, mid.y, mid.z);
  assert.ok(Math.abs(mag - 1) < 1e-9);
  assert.ok(mid.y > 0.7 && mid.z < -0.7);
});

test('adaptive pixel ratio and half-res bloom sizing behave safely', () => {
  assert.equal(
    chooseAdaptivePixelRatio({ currentDpr: 1.5, baseDpr: 2, avgFrameMs: 35, presentMode: false }),
    1
  );
  assert.equal(
    chooseAdaptivePixelRatio({ currentDpr: 1, baseDpr: 2, avgFrameMs: 10, presentMode: false }),
    1.5
  );
  assert.ok(
    chooseAdaptivePixelRatio({
      currentDpr: 1,
      baseDpr: 2,
      avgFrameMs: 10,
      presentMode: true,
      presentZoom: 2,
    }) > 1.5
  );

  const bloom = computeBloomResolution(1000, 380, 1.5, 0.5);
  assert.deepEqual(bloom, { width: 750, height: 285 });
});

test('pipeline wave, slope, normal RGB, and Schlick Fresnel formulas behave as expected', () => {
  const h = 0.0001;
  const numSlope = (pipelineWave(50 + h, 0.5) - pipelineWave(50 - h, 0.5)) / (2 * h);
  assert.ok(Math.abs(numSlope - pipelineWaveSlope(50, 0.5)) < 1e-6);

  const [r, g, b] = pipelineNormalRgb(24, 48, 4, 0);
  assert.ok(r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255);

  assert.ok(Math.abs(schlickFresnel(1, 0.02) - 0.02) < 1e-9, 'normal incidence equals F0');
  assert.ok(Math.abs(schlickFresnel(0, 0.02) - 1) < 1e-9, 'grazing incidence approaches 1');
});

test('practice answer checks cover all three problems cleanly', () => {
  assert.equal(PRACTICE_PROBLEMS.length, 3);
  assert.deepEqual(checkPracticeAnswer('', 5, 0.1), {
    status: 'empty',
    message: 'Enter a number.',
    showHint: false,
  });
  for (const p of PRACTICE_PROBLEMS) {
    assert.equal(checkPracticeAnswer(String(p.correct), p.correct, p.tol).status, 'ok');
    assert.equal(checkPracticeAnswer(String(p.correct - p.tol - 1), p.correct, p.tol).status, 'low');
    assert.equal(checkPracticeAnswer(String(p.correct + p.tol + 1), p.correct, p.tol).status, 'high');
  }
});

test('cgi-water source files are maintainable, modular, and free of inline bloat or CDN Three.js', () => {
  const html = fs.readFileSync(
    path.join(ROOT, 'lessons/computer-science/graphics-and-games/cgi-water.html'),
    'utf8'
  );
  const pipeline = fs.readFileSync(
    path.join(ROOT, 'assets/js/lessons/cgi-water-pipeline.js'),
    'utf8'
  );
  const ocean = fs.readFileSync(
    path.join(ROOT, 'assets/js/lessons/cgi-water-ocean.mjs'),
    'utf8'
  );

  assert.ok(!/onclick\s*=\s*["']cgiCheck/i.test(html), 'no inline cgiCheck onclick attributes');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]{80,}<\/script>/i.test(html), 'no large inline script blocks');
  assert.ok(!/unpkg\.com|cdn\.jsdelivr\.net|esm\.sh/i.test(html + ocean), 'uses vendored Three.js only');
  assert.ok(pipeline.split('\n').length > 60, 'cgi-water-pipeline.js is readable source, not minified');
  assert.ok(pipeline.includes('/*') || pipeline.includes('//'), 'cgi-water-pipeline.js is commented');
});
