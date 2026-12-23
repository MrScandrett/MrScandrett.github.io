import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,setSandboxParam,stepWorld} from '../assets/js/lessons/gaia-engine.mjs';
import {stepWorld as classicStep} from '../student-projects/Mr. Scandrett/gaia-earth/sim.mjs';
import {createRegions} from '../assets/js/lessons/earth-regions.mjs';
import {advance} from '../assets/js/lessons/mother-earth.mjs';
import {PRESETS,computeClimate} from '../assets/js/lessons/climate-model.mjs';
import {initialSociety} from '../assets/js/lessons/earth-civilization.mjs';

function fixture() {
  const {isLand} = createWorld();
  const pixels = new Uint8Array(720*360*4);
  isLand.forEach((v,i)=>{
    const x = (i%120)*6+3, y = Math.floor(i/120)*6+3;
    pixels[(y*720+x)*4] = v*255;
  });
  return createRegions(pixels);
}

test('Mother Earth and Classic share the engine, and previews cannot change the live world',()=>{
  assert.equal(classicStep,stepWorld);
  const regions = fixture();
  const start = {...PRESETS.today,...initialSociety};
  regions.reset(start);
  const before = structuredClone(regions.current);
  assert.ok(Math.abs(before.stats.populationB-8.2)<1e-5);
  const dirty = advance(start,0,[],'factory',regions);
  const clean = advance(start,0,[0,1],'compact',regions);
  assert.deepEqual(regions.current,before);
  assert.ok(clean.co2 < dirty.co2);
  assert.ok(clean.deforest < dirty.deforest);
  const end = regions.select(12);
  assert.equal(end.year,2040);
  assert.equal(clean.people,end.stats.populationB);
  assert.equal(clean.clean,end.stats.cleanShare);
  assert.deepEqual(computeClimate(clean),end.climate);
  assert.notDeepEqual(end.veg,before.veg);
  regions.reset(start);
  assert.deepEqual(regions.current,before);
});

test('sandbox respects fixed climate settings and does not seed modern settlements',()=>{
  const regions = fixture();
  const state = {...PRESETS.preindustrial,sandbox:true};
  regions.reset(state);
  const startTemp = regions.probe(20,90).localTempC;
  state.co2 = 560;
  regions.sandbox(state,false);
  assert.equal(regions.current.year,0);
  assert.ok(regions.probe(20,90).localTempC>startTemp);
  regions.sandbox(state,true);
  assert.equal(regions.current.year,1);
  assert.equal(regions.current.stats.populationB,0);
  assert.equal(regions.current.climateState.co2,560);
});

test('regional work charges once, invalidates forecasts and survives the next decision',()=>{
  const r=fixture(), start={...PRESETS.today,...initialSociety};
  r.reset(start);
  const energy=r.current.omega;
  const land=r.current.isLand.findIndex((v,i)=>v && !r.current.flooded[i] && r.current.veg[i]<0.8);
  const coords=i=>[88.5-3*Math.floor(i/120),3*(i%120)-178.5];
  const site=coords(land);
  const sea=coords(r.current.isLand.indexOf(0));
  assert.ok(r.intervene('forest',...sea).error);
  assert.equal(r.current.omega,energy);
  const before=r.probe(...site);
  const restored=r.intervene('forest',...site);
  assert.equal(restored.cost,10);
  assert.ok(restored.after.vegPct>before.vegPct);
  assert.ok(r.intervene('forest',...site).error);
  assert.equal(r.current.omega,energy-10);
  assert.equal(r.intervene('sanctuary',...site).cost,16);
  advance(start,0,[],'compact',r);
  r.select(12);
  assert.ok(r.probe(...site).sanctuary);
  r.current.omega=0;
  assert.ok(r.intervene('soil',...site).error);
  assert.equal(r.current.omega,0);
  r.reset(start);
  assert.equal(r.probe(...site).sanctuary,false);
  assert.equal(r.current.omega,energy);
});

test('setSandboxParam updates land vegetation proportionally when deforest changes',()=>{
  const world = createWorld({ scenario: 'sandbox' });
  const i = world.isLand.findIndex((v, idx) => v && !world.flooded[idx] && world.baseVeg[idx] > 0.2);
  assert.ok(i >= 0);
  const vegBefore = world.veg[i];
  const defoBefore = world.climateState.deforest;
  setSandboxParam(world, 'deforest', 95);
  assert.equal(world.climateState.deforest, 95);
  assert.ok(world.veg[i] < vegBefore, `Expected veg to drop from ${vegBefore}, got ${world.veg[i]}`);
  const expected = Math.max(0, Math.min(1, vegBefore + world.baseVeg[i] * ((defoBefore - 95) / 100)));
  assert.ok(Math.abs(world.veg[i] - expected) < 1e-6);
});
