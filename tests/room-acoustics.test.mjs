import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/room-acoustics-model.js');

test('presets include all 6 rooms and preserve original 4 classroom/theatre/gym/studio values', () => {
  assert.deepEqual(M.PRESETS.classroom, [10, 8, 3, 25, 15, 20, 60]);
  assert.deepEqual(M.PRESETS.theatre, [22, 16, 9, 45, 65, 50, 75]);
  assert.deepEqual(M.PRESETS.gym, [34, 24, 11, 5, 0, 0, 0]);
  assert.deepEqual(M.PRESETS.studio, [7, 5, 3, 75, 35, 55, 15]);
  assert.ok(Array.isArray(M.PRESETS.bedroom) && M.PRESETS.bedroom.length === 7);
  assert.ok(Array.isArray(M.PRESETS.hall) && M.PRESETS.hall.length === 7);
});

test('Sabine & Eyring RT60, critical distance, and Schroeder frequency behave physically', () => {
  const gym = M.computeRoomMetrics({
    l: 34, w: 24, h: 11, panels: 5, curtains: 0, baffles: 0, aud: 0,
    sx: 0.22, sy: 0.34, lx: 0.72, ly: 0.68
  });
  assert.equal(gym.V, 34 * 24 * 11);
  assert.ok(gym.rt > 4.0, 'Empty hard gym should have long RT60 > 4 s');
  assert.ok(gym.rtEyring < gym.rt, 'Eyring RT60 is strictly shorter than Sabine RT60');
  assert.ok(gym.criticalDistance > 0.5 && gym.criticalDistance < 5);
  assert.ok(gym.schroederHz > 20 && gym.schroederHz < 120);

  const studio = M.computeRoomMetrics({
    l: 7, w: 5, h: 3, panels: 75, curtains: 35, baffles: 55, aud: 15,
    sx: 0.22, sy: 0.34, lx: 0.72, ly: 0.68
  });
  assert.ok(studio.rt >= 0.18 && studio.rt <= 0.45, 'Studio preset should sit in tight control-room range');
  assert.ok(studio.c50Db > gym.c50Db, 'Damped studio must have much higher C50 clarity than empty gym');
});

test('6-band octave RT60 models thin drapery bass boominess vs deep baffles', () => {
  const curtainOnly = M.computeRoomMetrics({
    l: 10, w: 8, h: 3, panels: 0, curtains: 90, baffles: 0, aud: 0
  });
  const rt125c = curtainOnly.octaveRt60.find((b) => b.hz === 125).rt;
  const rt4kc = curtainOnly.octaveRt60.find((b) => b.hz === 4000).rt;
  assert.ok(rt125c > rt4kc * 1.8, 'Curtains damp 4 kHz much more than 125 Hz');
  assert.ok(curtainOnly.bassRatio > 1.4, 'Curtain-only treatment leaves elevated bass ratio');

  const baffleRoom = M.computeRoomMetrics({
    l: 10, w: 8, h: 3, panels: 0, curtains: 0, baffles: 90, aud: 0
  });
  assert.ok(baffleRoom.bassRatio < curtainOnly.bassRatio, 'Deep baffles/traps balance bass ratio better than thin curtains');
});

test('3D room mode enumeration includes vertical nz modes, corner antinodes, and nodal nulls', () => {
  const studio = M.computeRoomMetrics({ l: 7, w: 5, h: 3, panels: 50, curtains: 20, baffles: 30, aud: 0 });
  const allModes = M.listModes(studio, 20, 300, 'all');
  const axialOnly = M.listModes(studio, 20, 300, 'axial');

  assert.ok(allModes.some((md) => md.nz > 0), '3D mode list must include vertical nz > 0 modes');
  assert.ok(allModes.some((md) => md.kind === 'oblique'), '3D mode list must include oblique modes');
  assert.ok(axialOnly.every((md) => md.kind === 'axial'), 'Axial filter must return only axial modes');

  // Vertical (0, 0, 1) mode for H = 3 m => 343 / 6 = 57.17 Hz
  const vert = M.nearestMode(studio, 57.2, { filter: 'axial' });
  assert.equal(vert.nx, 0);
  assert.equal(vert.ny, 0);
  assert.equal(vert.nz, 1);
  assert.ok(Math.abs(vert.frequency - 57.17) < 0.2);

  // Corner (0, 0, 0) has maximum pressure magnitude 1 for all modes
  const firstAxial = M.nearestMode(studio, 24.5, { filter: 'axial' }); // (1, 0, 0) = 24.5 Hz
  assert.equal(Math.abs(M.pressure3D(firstAxial, 0, 0, 0)), 1);
  assert.ok(Math.abs(M.pressure3D(firstAxial, 0.5, 0.5, 0.4)) < 1e-9, 'Mid-room is a pressure null for (1,0,0)');

  const nodePt = M.findNodePoint(firstAxial, { lx: 0.2, ly: 0.3 });
  assert.ok(Math.abs(M.pressure3D(firstAxial, nodePt.lx, nodePt.ly, 0.4)) < 1e-6);
});

test('first-order reflections, ITDG, slap-echo detection, and room ratios work accurately', () => {
  const m = M.computeRoomMetrics({
    l: 34, w: 24, h: 11, panels: 0, curtains: 0, baffles: 0, aud: 0,
    sx: 0.22, sy: 0.34, lx: 0.72, ly: 0.68
  });
  assert.equal(m.reflections.length, 6);
  assert.ok(m.itdgMs >= 0);
  assert.ok(m.slapEchoRisk, 'Bare 34m gym reflection arriving > 50 ms with strong gain should flag slap-echo risk');

  const cubeRatio = M.evaluateRoomRatio(4.2, 4.0, 2.6);
  assert.equal(cubeRatio.status, 'clustered');

  const goldenRatio = M.evaluateRoomRatio(7, 5, 3);
  assert.equal(goldenRatio.status, 'balanced');
});

test('Gym challenge evaluation checks size constraint, RT60 <= 1.20 s, and $8,000 budget', () => {
  const tooSmall = M.computeRoomMetrics({ l: 10, w: 8, h: 3, panels: 50, curtains: 50, baffles: 0, aud: 100 });
  assert.equal(M.evaluateGymChallenge(tooSmall).pass, false);
  assert.equal(M.evaluateGymChallenge(tooSmall).gymSize, false);

  const overBudget = M.computeRoomMetrics({ l: 34, w: 24, h: 11, panels: 100, curtains: 100, baffles: 100, aud: 100 });
  assert.equal(M.evaluateGymChallenge(overBudget).pass, false);
  assert.equal(M.evaluateGymChallenge(overBudget).costOk, false);

  const valid = M.computeRoomMetrics({ l: 34, w: 24, h: 11, panels: 90, curtains: 80, baffles: 0, aud: 100 });
  const evalValid = M.evaluateGymChallenge(valid);
  assert.equal(evalValid.gymSize, true);
  assert.ok(valid.cost <= 8000, `Expected cost <= 8000, got ${valid.cost}`);
  assert.ok(valid.rt <= 1.2, `Expected rt <= 1.2, got ${valid.rt}`);
  assert.equal(evalValid.pass, true);
});
