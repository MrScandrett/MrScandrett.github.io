import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MISSION_PHASES,
  TLI_PRESETS,
  G_MOON,
  MAX_DESCENT_ACCEL,
  simulateTranslunarShot,
  createDescentState,
  stepDescent,
  getAgcSchedulerState,
  computeRocketEquation,
  computeSaturnVComparison,
  AGC_SPECS,
  decodeCoreRopeBits
} from '../assets/js/lessons/apollo-moon-landing-model.mjs';

test('MISSION_PHASES covers all 8 Apollo 11 LOR stages in order', () => {
  assert.equal(MISSION_PHASES.length, 8);
  assert.equal(MISSION_PHASES[0].id, 'launch');
  assert.equal(MISSION_PHASES[4].id, 'descent');
  assert.equal(MISSION_PHASES[7].id, 'reentry');
});

test('simulateTranslunarShot distinguishes direct aim miss, Apollo capture, under-burn, and over-burn', () => {
  const apollo = simulateTranslunarShot(TLI_PRESETS.apollo);
  assert.equal(apollo.outcome, 'capture', `Expected capture, got ${apollo.outcome} (${apollo.summary})`);
  assert.ok(apollo.flightHours >= 60 && apollo.flightHours <= 90, `Unexpected transit hours: ${apollo.flightHours}`);

  const direct = simulateTranslunarShot(TLI_PRESETS.directAim);
  assert.equal(direct.outcome, 'behind', `Expected behind, got ${direct.outcome} (${direct.summary})`);
  assert.ok(direct.minMoonDist > apollo.minMoonDist * 3);

  const under = simulateTranslunarShot(TLI_PRESETS.underBurn);
  assert.equal(under.outcome, 'short');
  assert.ok(under.maxRadius < 0.9);

  const over = simulateTranslunarShot(TLI_PRESETS.overBurn);
  assert.equal(over.outcome, 'escape');
});

test('stepDescent obeys lunar gravity, hover thrust, autopilot landing, and crash checks', () => {
  const freefall = createDescentState({ x: 230, y: 120, vx: 0, vy: 0, throttle: 0 });
  const after1s = stepDescent(freefall, { throttle: 0 }, 0.1);
  assert.ok(Math.abs(after1s.vy + G_MOON * 0.1) < 1e-6);

  const hoverThrottle = G_MOON / MAX_DESCENT_ACCEL;
  const hovering = stepDescent(freefall, { throttle: hoverThrottle }, 0.1);
  assert.ok(Math.abs(hovering.vy) < 1e-6);

  let auto = createDescentState({ autopilot: true, radarSlew: true });
  for (let i = 0; i < 1500 && auto.status === 'flying'; i++) {
    auto = stepDescent(auto, {}, 0.05);
  }
  assert.equal(auto.status, 'landed', `Autopilot failed: ${auto.reason}`);
  assert.equal(auto.onPad, true);
  assert.ok(auto.fuelSec > 10);

  let fastCrash = createDescentState({ x: 235, y: 21, vx: 0, vy: -8.0, throttle: 0 });
  for (let i = 0; i < 40 && fastCrash.status === 'flying'; i++) {
    fastCrash = stepDescent(fastCrash, { throttle: 0 }, 0.05);
  }
  assert.equal(fastCrash.status, 'crashed');
});

test('getAgcSchedulerState sheds low-priority radar work during 1202 alarm while keeping guidance', () => {
  const normal = getAgcSchedulerState(false, false);
  assert.equal(normal.overloaded, false);
  assert.equal(normal.alarmCode, null);

  const overload = getAgcSchedulerState(true, false);
  assert.equal(overload.overloaded, true);
  assert.equal(overload.alarmCode, '1202');
  const guidance = overload.jobs.find((j) => j.name.includes('Guidance'));
  const radar = overload.jobs.find((j) => j.name.includes('Radar'));
  assert.equal(guidance.status, 'KEPT');
  assert.equal(radar.status, 'SHED');

  const ack = getAgcSchedulerState(true, true);
  assert.equal(ack.alarmCode, null);
});

test('Tsiolkovsky rocket equation shows why Saturn V needed 3 stages', () => {
  const simple = computeRocketEquation({ exhaustVelocityMs: 3000, wetMassKg: 100000, dryMassKg: 10000 });
  assert.ok(Math.abs(simple.deltaVMs - 3000 * Math.LN10) < 1e-6);

  const single = computeSaturnVComparison({ mode: 'single' });
  assert.equal(single.reachesMoon, false);

  const three = computeSaturnVComparison({ mode: 'three-stage' });
  assert.equal(three.reachesMoon, true);
  assert.ok(three.totalDeltaVMs >= 12400);
  assert.ok(three.payloadFractionPct < 4);
});

test('AGC_SPECS and decodeCoreRopeBits are mathematically accurate', () => {
  assert.equal(AGC_SPECS.erasableWords * 2, AGC_SPECS.ramBytes);
  assert.equal(AGC_SPECS.ramBytes, 4096);
  assert.equal(AGC_SPECS.phoneRamRatio, 1500000);

  const decoded = decodeCoreRopeBits([0, 1, 1, 0, 0, 1, 0, 1]);
  assert.equal(decoded.binary, '01100101');
  assert.equal(decoded.decimal, 101);
  assert.equal(decoded.hex, '0x65');
});
