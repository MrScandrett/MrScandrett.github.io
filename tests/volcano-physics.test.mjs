import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { THREE } from '../assets/vendor/three-volcano.min.mjs';
import { noiseHash, valueNoise, fbm, createSeededRandom } from '../assets/js/lessons/volcano-noise.mjs';
import { computeGridNormals, generateDetailMapBuffers } from '../assets/js/lessons/volcano-terrain.mjs';
import {
  viscosityLabel,
  vtypeName,
  matchesPresetFilter,
  formatTimelineTimestamp,
  evaluatePhase,
  computeTelemetry,
  computePdcMetrics,
  computeConduitDiagnostics,
  computeEnvironmentPlacements,
} from '../assets/js/lessons/volcano-physics.mjs';

const simKitCtx = {};
simKitCtx.window = simKitCtx;
vm.createContext(simKitCtx);
vm.runInContext(fs.readFileSync('assets/js/sim-kit.js', 'utf8'), simKitCtx);

const historyCtx = { window: {} };
vm.createContext(historyCtx);
vm.runInContext(fs.readFileSync('assets/js/volcano-history.js', 'utf8'), historyCtx);
const history = historyCtx.window.VolcanoHistory;

test('volcano-noise matches SimKit.noise bit-for-bit', () => {
  const { hash, value, fbm: simFbm } = simKitCtx.SimKit.noise;
  for (let i = 0; i < 500; i++) {
    const x = (i * 0.37) - 90;
    const y = (i * 0.71) - 140;
    assert.equal(noiseHash(Math.floor(x), Math.floor(y)), hash(Math.floor(x), Math.floor(y)));
    assert.equal(valueNoise(x, y), value(x, y));
    assert.equal(fbm(x, y, 4), simFbm(x, y, 4));
  }
});

test('createSeededRandom is deterministic and bounded to [0, 1)', () => {
  const r1 = createSeededRandom(19790824);
  const r2 = createSeededRandom(19790824);
  for (let i = 0; i < 200; i++) {
    const a = r1();
    const b = r2();
    assert.equal(a, b);
    assert.ok(a >= 0 && a < 1);
  }
});

test('computeGridNormals matches Three.js PlaneGeometry normals', () => {
  const segs = 24;
  const size = 40;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    heights[i] = 9 * Math.exp(-(x * x + z * z) / 36) + Math.sin(x * 0.5) * 0.4;
    pos.setY(i, heights[i]);
  }
  geo.computeVertexNormals();
  const want = geo.attributes.normal.array;
  const got = computeGridNormals(heights, segs, size);
  for (let i = 0; i < want.length; i++) {
    assert.ok(Math.abs(got[i] - want[i]) < 1e-6, `normal mismatch at ${i}`);
  }
});

test('generateDetailMapBuffers produces expected RGBA dimensions and valid channels', () => {
  const { detailRgba, normalRgba, roughRgba, size, roughSize } = generateDetailMapBuffers(32, fbm);
  assert.equal(size, 32);
  assert.equal(roughSize, 16);
  assert.equal(detailRgba.length, 32 * 32 * 4);
  assert.equal(normalRgba.length, 32 * 32 * 4);
  assert.equal(roughRgba.length, 16 * 16 * 4);
  assert.equal(detailRgba[3], 255);
  assert.equal(normalRgba[3], 255);
  assert.equal(roughRgba[3], 255);
});

test('labels, filters, and timestamps match expected formatting', () => {
  assert.match(viscosityLabel(10), /Basaltic/);
  assert.match(viscosityLabel(35), /Andesitic/);
  assert.match(viscosityLabel(60), /Dacitic/);
  assert.match(viscosityLabel(90), /Rhyolitic/);
  assert.equal(vtypeName('strato'), 'Stratovolcano');
  assert.equal(matchesPresetFilter(history.vesuvius79.preset, 'plinian'), true);
  assert.equal(matchesPresetFilter(history.maunaloa2022.preset, 'effusive'), true);
  assert.equal(matchesPresetFilter(history.yellowstone.preset, 'super'), true);
  assert.equal(formatTimelineTimestamp(0.5, { duration: 18 }), 'T+09h 00m');
});

test('evaluatePhase, telemetry, and PDC metrics handle quiescent and active phases', () => {
  const ves = history.vesuvius79;
  const p0 = evaluatePhase(ves, ves.preset, 0, 'historical', 'strato');
  assert.equal(p0.activeIdx, 0);
  assert.equal(p0.intensity, 0);
  assert.equal(p0.phasePill, 'PHASE 1 / 6');

  const p4 = evaluatePhase(ves, ves.preset, 0.58, 'historical', 'strato');
  assert.equal(p4.activeIdx, 3);
  assert.ok(p4.intensity > 50);

  const state = { mode: 'historical', intensity: p4.intensity, column: ves.preset.column, viscosity: ves.preset.viscosity, pyro: p4.pyro, vtype: 'strato', timeline: 0.58 };
  const telem = computeTelemetry({ state, ev: ves.preset, record: ves, activeEruption: 'vesuvius79' });
  assert.match(telem.hazardText, /Pyroclastic Density Current/);
  assert.match(telem.compText, /Dacitic/);

  const pdc = computePdcMetrics({ state, activeEruption: 'vesuvius79' });
  assert.match(pdc.speedText, /m\/s/);
  assert.match(pdc.dynText, /kPa/);
});

test('computeConduitDiagnostics matches conduit physics invariants', () => {
  const ves = history.vesuvius79;
  const d0 = computeConduitDiagnostics({ profile: ves.conduit, eruptionId: 'vesuvius79', timeline: 0, intensity: 0, mode: 'historical' });
  assert.equal(d0.rockPressureMPa, 198.7);
  assert.equal(d0.buoyancyMPa, 23.5);
  assert.equal(d0.totalVolumeKm3, 26.6);
  assert.equal(d0.meltVolumeKm3, 9.3);
  assert.equal(d0.massFluxTps, 0);

  const d4 = computeConduitDiagnostics({ profile: ves.conduit, eruptionId: 'vesuvius79', timeline: 0.58, intensity: 82, mode: 'historical' });
  assert.ok(d4.massFluxTps > 0);
  assert.ok(d4.exitVel > 0);
  assert.ok(d4.meltVolumeKm3 < 9.3);
});

test('computeEnvironmentPlacements is deterministic and respects crater exclusion', () => {
  const opts = {
    size: 40,
    vtype: 'strato',
    stage: 0,
    hmap: null,
    eruption: 'vesuvius79',
    maxH: 10,
    craterX: 0,
    craterZ: 0,
    heightAt: (x, z) => Math.max(0, 10 - Math.hypot(x, z) * 0.5),
    slopeAt: () => 0.15,
  };
  const a = computeEnvironmentPlacements({ ...opts, random: createSeededRandom(19790824) });
  const b = computeEnvironmentPlacements({ ...opts, random: createSeededRandom(19790824) });
  assert.equal(a.treeCount, b.treeCount);
  assert.equal(a.houseCount, b.houseCount);
  assert.deepEqual(a.trees, b.trees);
  assert.ok(a.treeCount > 0);
  for (let i = 0; i < a.treeCount; i++) {
    const x = a.trees[i * 5];
    const z = a.trees[i * 5 + 2];
    assert.ok(Math.hypot(x, z) >= 3.2);
  }
});
