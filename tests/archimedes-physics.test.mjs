import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AP = require('../assets/js/lessons/archimedes-physics.js');

function approx(actual, expected, tol = 1e-2, msg = '') {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg ? msg + ': ' : ''}expected ${actual} to be within ${tol} of ${expected}`
  );
}

test('computeTankState handles floating ice, sinking steel, mercury buoyancy, egg brine, and neutral equilibrium', () => {
  // Ice (0.92 g/cm^3) in water (1.00 g/cm^3) -> 92% submerged at equilibrium
  const iceEq = AP.computeTankState({ massKg: 0.92, volumeL: 1.0, fluidDensity: 1.0, submergedFraction: 0.92 });
  assert.equal(iceEq.status, 'float');
  approx(iceEq.eqSubmergedFraction, 0.92, 1e-4, 'ice equilibrium submergence');
  approx(iceEq.buoyantForceN, iceEq.weightN, 1e-4, 'ice equilibrium F_b === W');
  approx(iceEq.apparentWeightN, 0, 1e-4);

  // Solid steel (7.85 kg, 1 L) sinks in water; F_b + F_N === W
  const steelWater = AP.computeTankState({ massKg: 7.85, volumeL: 1.0, fluidDensity: 1.0, submergedFraction: 1.0 });
  assert.equal(steelWater.status, 'sink');
  assert.ok(steelWater.normalForceN > 0, 'steel normal force > 0 on bottom');
  approx(steelWater.buoyantForceN + steelWater.normalForceN, steelWater.weightN, 1e-4, 'F_b + F_N === W');
  approx(steelWater.displacedVolumeL, 1.0, 1e-4);

  // Solid steel (7.85 g/cm^3) floats ~57.9% submerged in mercury (13.55 g/cm^3)
  const steelMercury = AP.computeTankState({ massKg: 7.85, volumeL: 1.0, fluidDensity: 13.55, submergedFraction: 7.85 / 13.55 });
  assert.equal(steelMercury.status, 'float');
  approx(steelMercury.eqSubmergedFraction, 7.85 / 13.55, 1e-4, 'steel equilibrium in mercury');
  approx(steelMercury.buoyantForceN, steelMercury.weightN, 1e-2);

  // Fresh egg (1.03 g/cm^3) sinks in fresh water, floats in Dead Sea brine (1.24 g/cm^3)
  const eggFresh = AP.computeTankState({ massKg: 1.03, volumeL: 1.0, fluidDensity: 1.0, submergedFraction: 1.0 });
  assert.equal(eggFresh.status, 'sink');
  const eggDeadSea = AP.computeTankState({ massKg: 1.03, volumeL: 1.0, fluidDensity: 1.24, submergedFraction: 1.03 / 1.24 });
  assert.equal(eggDeadSea.status, 'float');
  approx(eggDeadSea.eqSubmergedFraction, 1.03 / 1.24, 1e-3);

  // Neutral buoyancy at 1.00 g/cm^3 in 1.00 g/cm^3 water
  const neutral = AP.computeTankState({ massKg: 1.0, volumeL: 1.0, fluidDensity: 1.0, submergedFraction: 1.0 });
  assert.equal(neutral.status, 'neutral');
  approx(neutral.eqSubmergedFraction, 1.0, 1e-4);
  approx(neutral.buoyantForceN, neutral.weightN, 1e-4);
});

test('stepVerticalBody settles floating cork near equilibrium and sinks granite to tank floor', () => {
  const tankParams = {
    blockH: 56,
    waterTop: 120,
    tankBottom: 340,
    risePerLiter: 10,
    volumeL: 1.0,
    fluidDensity: 1.0,
    viscosity: 0.08,
    pxPerMeter: 55
  };

  // Cork dropped above water should settle near 25% submergence
  let corkState = { y: 70, vy: 0, inWater: false };
  for (let i = 0; i < 400; i += 1) {
    corkState = AP.stepVerticalBody(corkState, { ...tankParams, massKg: 0.25 }, 0.016);
  }
  approx(corkState.submergedFraction, 0.25, 0.02, 'cork settled submergence');
  approx(corkState.vy, 0, 0.5, 'cork velocity damped to rest');

  // Granite dropped into water should hit tank floor with onFloor = true
  let rockState = { y: 70, vy: 0, inWater: false };
  for (let i = 0; i < 200; i += 1) {
    rockState = AP.stepVerticalBody(rockState, { ...tankParams, massKg: 2.70 }, 0.016);
  }
  assert.equal(rockState.onFloor, true);
  assert.equal(rockState.submergedFraction, 1.0);
});

test('computeCrownAlloy & solveGoldFractionFromDensity match Archimedes & Galileo hydrostatic math', () => {
  // Pure gold 1000 g: 51.81 cm^3 displaced, 0 tilt
  const pure = AP.computeCrownAlloy({ massG: 1000, goldFraction: 1.0, fluidDensity: 1.0 });
  approx(pure.volumeCm3, 1000 / 19.30, 0.05, 'pure gold volume');
  approx(pure.refVolumeCm3, pure.volumeCm3, 1e-4);
  approx(pure.extraVolumeCm3, 0, 1e-4);
  approx(pure.torqueBalanceDeg, 0, 1e-4);
  assert.equal(pure.isPureGold, true);

  // 70% gold / 30% silver alloy: larger volume (~64.87 cm^3), lower apparent weight, inverse recovers 0.70
  const alloy = AP.computeCrownAlloy({ massG: 1000, goldFraction: 0.70, fluidDensity: 1.0 });
  const expectedVol = 1000 * (0.70 / 19.30 + 0.30 / 10.49);
  approx(alloy.volumeCm3, expectedVol, 0.05, '70/30 alloy volume');
  assert.ok(alloy.buoyantForceN > alloy.refBuoyantForceN, 'alloy receives greater buoyant force');
  assert.ok(alloy.apparentWeightN < alloy.refApparentWeightN, 'alloy has lighter apparent weight');
  assert.ok(alloy.torqueBalanceDeg > 0, 'pure gold reference tips down on balance');
  assert.equal(alloy.isPureGold, false);

  const solvedFraction = AP.solveGoldFractionFromDensity(alloy.density);
  approx(solvedFraction, 0.70, 0.001, 'inverse gold fraction solver');
});

test('computeShipHull handles solid steel sinking, hollow hull floating, and freshwater Plimsoll crossing', () => {
  // Solid steel (hollowness = 0) has avgDensity = 7.85 and sinks
  const solid = AP.computeShipHull({ hullMassTons: 500, hollowness: 0, cargoTons: 0, fluidDensity: 1.025 });
  approx(solid.avgDensity, 7.85, 1e-2, 'solid steel avg density');
  assert.equal(solid.status, 'sunk');

  // Hollow steel ship with 400 t cargo floats safely in ocean seawater
  const ship = AP.computeShipHull({ hullMassTons: 500, hollowness: 0.85, cargoTons: 400, fluidDensity: 1.025 });
  assert.ok(ship.avgDensity < 1.025, 'hollow ship avg density < seawater');
  assert.equal(ship.status, 'safe');

  // Near Plimsoll limit (avgDensity ~ 0.79): safe in seawater (1.025) vs overloaded in freshwater (1.00)
  // Solve cargo so avgDensity is ~0.79 at hollowness 0.75:
  const baseVol = AP.computeShipHull({ hullMassTons: 500, hollowness: 0.75, cargoTons: 0, fluidDensity: 1.025 }).outerVolumeM3;
  const targetCargo = 0.79 * baseVol - 500;
  const oceanCheck = AP.computeShipHull({ hullMassTons: 500, hollowness: 0.75, cargoTons: targetCargo, fluidDensity: 1.025 });
  const riverCheck = AP.computeShipHull({ hullMassTons: 500, hollowness: 0.75, cargoTons: targetCargo, fluidDensity: 1.00 });
  approx(oceanCheck.avgDensity, 0.79, 1e-3);
  assert.equal(oceanCheck.status, 'safe');
  assert.equal(riverCheck.status, 'overloaded');
});

test('computeSubmarine balances neutral buoyancy at ~48.8% ballast and scales pressure with depth', () => {
  const neutral = AP.computeSubmarine({ ballastPct: 48.8, depthM: 120, fluidDensity: 1.025 });
  assert.equal(neutral.state, 'neutral');
  approx(neutral.avgDensity, 1.025, 0.005);

  const surface = AP.computeSubmarine({ ballastPct: 10, depthM: 0, fluidDensity: 1.0 });
  assert.equal(surface.state, 'positive');
  approx(surface.pressureAtm, 1.0, 0.01);

  const deep10 = AP.computeSubmarine({ ballastPct: 80, depthM: 10, fluidDensity: 1.0 });
  assert.equal(deep10.state, 'negative');
  approx(deep10.pressureAtm, 1.968, 0.02, '+~1 atm per 10 m depth');
});

test('analyzeShipGrid models sealed air, hull breach leaks, capsize stability, and blueprint outcomes', () => {
  const byId = id => AP.SHIP_BLUEPRINTS.find(b => b.id === id);

  // Hollow wooden barge seals air cleanly and rides high & upright
  const barge = AP.analyzeShipGrid(byId('hollow-barge').grid, { fluidDensity: 1.03 });
  assert.equal(barge.sealedAirCount, 10);
  assert.equal(barge.floodedAirCount, 0);
  assert.equal(barge.status, 'safe');
  assert.equal(barge.capsized, false);
  approx(barge.tiltDeg, 0, 1e-2, 'symmetric hollow barge sits level');

  // Steel freighter floats safely with zero leaks and passes Perfect Ship challenge
  const freighterGrid = byId('steel-hull').grid;
  const freighter = AP.analyzeShipGrid(freighterGrid, { fluidDensity: 1.03 });
  assert.equal(freighter.sealedAirCount, 14);
  assert.equal(freighter.floodedAirCount, 0);
  assert.equal(freighter.status, 'safe');
  assert.equal(AP.evaluateShipChallenge('perfect-ship', freighter, 1.03).passed, true);

  // Poking a single hole in the bottom hull floods all trapped air and sinks the freighter
  const breached = freighterGrid.map(row => row.slice());
  breached[4][3] = null;
  const flooded = AP.analyzeShipGrid(breached, { fluidDensity: 1.03 });
  assert.equal(flooded.sealedAirCount, 0);
  assert.equal(flooded.floodedAirCount, 14);
  assert.equal(flooded.status, 'sunk');
  assert.equal(AP.evaluateShipChallenge('perfect-ship', flooded, 1.03).passed, false);

  // Tippy tower floats (< 1.00 g/cm^3) yet capsizes due to high CoM on narrow beam
  const tippy = AP.analyzeShipGrid(byId('tippy-tower').grid, { fluidDensity: 1.00 });
  assert.ok(tippy.avgDensity < 1.00, 'tippy tower is buoyant');
  assert.equal(tippy.capsized, true);
  assert.equal(tippy.status, 'capsized');

  // Solid steel brick sinks in seawater, floats in mercury, and passes Steel on Mercury
  const brickGrid = byId('steel-brick').grid;
  const brickWater = AP.analyzeShipGrid(brickGrid, { fluidDensity: 1.00 });
  const brickMercury = AP.analyzeShipGrid(brickGrid, { fluidDensity: 13.55 });
  assert.equal(brickWater.status, 'sunk');
  assert.equal(brickMercury.status, 'safe');
  assert.equal(AP.evaluateShipChallenge('mercury-raft', brickMercury, 13.55).passed, true);

  // Fool's Raft has disguised cork on top yet still sinks -> passes Designed to Sink!
  const fool = AP.analyzeShipGrid(byId('sinker-raft').grid, { fluidDensity: 1.03 });
  assert.equal(fool.status, 'sunk');
  assert.equal(AP.evaluateShipChallenge('designed-to-sink', fool, 1.03).passed, true);
});

test('evaluateShipChallenge validates ice/oil trap, neutral trim, gold vault, and lead keel challenges', () => {
  // Ice & Oil trap: 4 Ice (0.92) + 1 Cargo (1.03) -> 0.942 g/cm^3 (floats in water 1.00, sinks in oil 0.92)
  const iceGrid = AP.createEmptyShipGrid();
  for (let c = 1; c <= 4; c += 1) iceGrid[3][c] = 'ice';
  iceGrid[3][5] = 'cargo';
  const iceAnalysis = AP.analyzeShipGrid(iceGrid, { fluidDensity: 1.00 });
  approx(iceAnalysis.avgDensity, 0.942, 0.005);
  assert.equal(AP.evaluateShipChallenge('ice-oil-trap', iceAnalysis, 1.00).passed, true);

  // Neutral trim: 3 Ice + 3 Cargo -> 0.975 (just below), swap 1 Ice to Cargo -> 2 Ice + 4 Cargo = 0.993 (in 0.98..1.08)
  const neutralGrid = AP.createEmptyShipGrid();
  neutralGrid[3][1] = 'ice'; neutralGrid[3][2] = 'ice';
  neutralGrid[3][3] = 'cargo'; neutralGrid[3][4] = 'cargo'; neutralGrid[3][5] = 'cargo'; neutralGrid[3][6] = 'cargo';
  const neutralAnalysis = AP.analyzeShipGrid(neutralGrid, { fluidDensity: 1.03 });
  assert.equal(AP.evaluateShipChallenge('neutral-barge', neutralAnalysis, 1.03).passed, true);

  // Gold vault barge in Dead Sea brine (1.24): sealed wood/cork box around 1 Gold vault
  const goldGrid = AP.createEmptyShipGrid();
  goldGrid[0] = ['wood', 'wood', 'wood', 'wood', 'wood', 'wood', 'wood', 'wood'];
  goldGrid[1] = ['wood', 'air', 'air', 'air', 'air', 'air', 'air', 'wood'];
  goldGrid[2] = ['wood', 'air', 'air', 'air', 'air', 'air', 'air', 'wood'];
  goldGrid[3] = ['wood', 'air', 'air', 'air', 'air', 'air', 'air', 'wood'];
  goldGrid[4] = ['cork', 'cork', 'cork', 'gold', 'cork', 'cork', 'cork', 'cork'];
  const goldAnalysis = AP.analyzeShipGrid(goldGrid, { fluidDensity: 1.24 });
  assert.equal(goldAnalysis.floodedAirCount, 0);
  assert.equal(AP.evaluateShipChallenge('gold-vault', goldAnalysis, 1.24).passed, true);

  // Lead keel stability: 4 Cargo + 1 Lead Keel centered in row 4 of sealed wood/air hull
  const keelGrid = AP.createEmptyShipGrid();
  keelGrid[1] = ['wood', 'air', 'cargo', 'cargo', 'cargo', 'cargo', 'air', 'wood'];
  keelGrid[2] = ['wood', 'air', 'air', 'air', 'air', 'air', 'air', 'wood'];
  keelGrid[3] = ['wood', 'air', 'air', 'air', 'air', 'air', 'air', 'wood'];
  keelGrid[4] = ['cork', 'cork', 'cork', 'lead', 'cork', 'cork', 'cork', 'cork'];
  const keelAnalysis = AP.analyzeShipGrid(keelGrid, { fluidDensity: 1.00 });
  assert.equal(keelAnalysis.floodedAirCount, 0);
  assert.equal(AP.evaluateShipChallenge('heavy-ballast', keelAnalysis, 1.00).passed, true);
});
