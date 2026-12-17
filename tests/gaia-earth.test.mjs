import test from "node:test";
import assert from "node:assert/strict";
import {
  COLS,
  ROWS,
  N,
  createWorld,
  stepWorld,
  applyTool,
  probeTile,
  setSandboxParam,
} from "../student-projects/Mr. Scandrett/gaia-earth/sim.mjs";

test("all 3 scenarios initialize with expected climate-model.mjs baselines", () => {
  const classic = createWorld({ scenario: "classic" });
  assert.equal(classic.year, 1850);
  assert.equal(classic.climateState.co2, 280);
  assert.equal(classic.climateState.ch4, 722);
  assert.equal(classic.isLand.length, N);
  assert.ok(classic.climate && typeof classic.climate.tempAnomaly === "number");
  assert.ok(classic.energyBudget && classic.energyBudget.incomingSolar === 340);
  assert.equal(classic.tippingPoints.length, 6);

  const crisis = createWorld({ scenario: "crisis" });
  assert.equal(crisis.year, 2026);
  assert.equal(crisis.climateState.co2, 429);
  assert.equal(crisis.climateState.ch4, 1930);
  assert.ok(crisis.stats.populationB > classic.stats.populationB);

  const sandbox = createWorld({ scenario: "sandbox" });
  assert.equal(sandbox.year, 1900);
  assert.equal(sandbox.unlimitedOmega, true);
  assert.equal(sandbox.omega, 999);
});

test("unchecked industrialization increases tech, population, CO2, pollution, warming, and depletes resources", () => {
  const world = createWorld({ scenario: "classic" });
  const initCo2 = world.climateState.co2;
  const initTech = world.techLevel;
  const initPop = world.stats.populationB;
  const initRes = world.stats.resourcesPct;
  const initTemp = world.climate.tempAnomaly;

  // Step 160 years (640 quarter-year ticks)
  for (let i = 0; i < 640; i++) {
    stepWorld(world, 0.25);
  }

  assert.ok(world.year >= 2010);
  assert.ok(world.techLevel > initTech + 20, `tech rose from ${initTech} to ${world.techLevel}`);
  assert.ok(world.stats.populationB > initPop * 2, `pop rose from ${initPop} to ${world.stats.populationB}`);
  assert.ok(world.climateState.co2 > initCo2 + 60, `CO2 rose from ${initCo2} to ${world.climateState.co2}`);
  assert.ok(world.stats.pollutionPct > 10, `pollution rose to ${world.stats.pollutionPct}`);
  assert.ok(world.stats.resourcesPct < initRes - 10, `resources depleted from ${initRes} to ${world.stats.resourcesPct}`);
  assert.ok(world.climate.tempAnomaly > initTemp + 0.8, `warming rose from ${initTemp} to ${world.climate.tempAnomaly}`);
});

test("player god powers deduct Omega energy and measurably improve planetary metrics", () => {
  const world = createWorld({ scenario: "crisis" });
  // Find a land tile with population and an ocean tile
  let landIdx = -1;
  let oceanIdx = -1;
  for (let i = 0; i < N; i++) {
    if (world.isLand[i] === 1 && world.pop[i] > 0.1 && landIdx < 0) landIdx = i;
    if (world.isLand[i] === 0 && oceanIdx < 0) oceanIdx = i;
    if (landIdx >= 0 && oceanIdx >= 0) break;
  }
  const landTx = landIdx % COLS;
  const landTy = Math.floor(landIdx / COLS);
  const oceanTx = oceanIdx % COLS;
  const oceanTy = Math.floor(oceanIdx / COLS);

  const omegaBefore = world.omega;
  const co2Before = world.climateState.co2;
  const resScrub = applyTool(world, "scrubber", landTx, landTy);
  assert.equal(resScrub.ok, true);
  assert.equal(world.omega, omegaBefore - 25);
  assert.ok(world.climateState.co2 < co2Before);

  const iceBefore = world.climateState.ice;
  const resIce = applyTool(world, "ice", oceanTx, oceanTy);
  assert.equal(resIce.ok, true);
  assert.ok(world.climateState.ice > iceBefore);

  const aerBefore = world.climateState.aerosols;
  const resVolc = applyTool(world, "volcano", landTx, landTy);
  assert.equal(resVolc.ok, true);
  assert.ok(world.climateState.aerosols > aerBefore);

  const resForest = applyTool(world, "forest", landTx, landTy);
  assert.equal(resForest.ok, true);

  // Refill omega and verify sanctuary, cleantech, reef, uplift, soil, rain
  world.omega = 250;
  assert.equal(applyTool(world, "sanctuary", landTx, landTy).ok, true);
  assert.equal(applyTool(world, "cleantech", landTx, landTy).ok, true);
  assert.equal(applyTool(world, "reef", oceanTx, oceanTy).ok, true);
  assert.equal(applyTool(world, "uplift", landTx, landTy).ok, true);
  assert.equal(applyTool(world, "soil", landTx, landTy).ok, true);
  assert.equal(applyTool(world, "rain", landTx, landTy).ok, true);
});

test("probeTile and setSandboxParam return valid climate-model data", () => {
  const world = createWorld({ scenario: "sandbox" });
  const probe = probeTile(world, 30, 18);
  assert.equal(typeof probe.localAnomaly, "number");
  assert.equal(typeof probe.localAlbedo, "number");
  assert.ok(probe.biomeName.length > 0);

  setSandboxParam(world, "co2", 600);
  assert.equal(world.climateState.co2, 600);
  assert.ok(world.climate.tempAnomaly > 1.5);
});
