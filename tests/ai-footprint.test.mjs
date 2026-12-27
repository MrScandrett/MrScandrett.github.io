import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TASKS, GRIDS, COOLING, RULERS, PLANT_WATER, footprint, place, number, amount, compare, comparison } from '../assets/js/lessons/ai-footprint-core.mjs';

const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${a} is not close to ${b}`);

test('published joule figures convert to the watt-hours used', () => {
  near(114 / 3600, TASKS.text.low); near(6706 / 3600, TASKS.text.high);
  near(109000 / 3600, TASKS.video.low); near(3.4e6 / 3600, TASKS.video.high);
});

test('the text range brackets Google’s measured prompt, and its midpoint lands on it', () => {
  near(footprint().energy.middle, 0.24, 0.03);
});

test('Google’s own inputs reproduce its water figure', () => {
  // The paper leaves the 0.02 Wh of building overhead out of the water sum.
  near(footprint({ ownWh: 0.22, cooling: 'evaporative' }).water.middle, 0.26, 0.04);
});

test('footprints scale with uses, and only the right inputs move each result', () => {
  const a = footprint({ task: 'image', perDay: 2, people: 25, days: 180 });
  assert.equal(a.uses, 9000);
  near(a.energy.low, 9000 * TASKS.image.low, 1e-9);
  const poland = footprint({ grid: 'poland' }), france = footprint({ grid: 'france' });
  assert.deepEqual(poland.energy, france.energy);
  assert.deepEqual(poland.water, france.water);
  near(poland.carbon.middle / france.carbon.middle, GRIDS.poland.g / GRIDS.france.g, 1e-9);
});

test('dry cooling trades water for electricity and carbon', () => {
  const wet = footprint({ cooling: 'evaporative' }), dry = footprint({ cooling: 'dry' });
  assert.equal(dry.water.high, 0);
  near(dry.carbon.middle / wet.carbon.middle, COOLING.dry.energy, 1e-9);
  const plant = footprint({ cooling: 'dry', plantWater: true });
  near(plant.water.middle, plant.energy.middle * PLANT_WATER, 1e-9);
});

test('bad own numbers fall back to the published range', () => {
  for (const ownWh of [0, -3, NaN, null]) assert.deepEqual(footprint({ ownWh }), footprint());
});

test('rulers hold every result the controls can make, and marks are in order', () => {
  for (const task of Object.keys(TASKS)) {
    const big = footprint({ task, perDay: 200, people: 1e6, days: 180, grid: 'india', cooling: 'evaporative' });
    const small = footprint({ task, grid: 'norway' });
    for (const k of ['energy', 'carbon', 'water']) assert.ok(place(RULERS[k], big[k].high) < 100, `${task} ${k}`);
    assert.ok(place(RULERS.energy, small.energy.low) > 0);
  }
  for (const r of Object.values(RULERS)) {
    const at = r.marks.map(m => place(r, m.value));
    assert.deepEqual(at, [...at].sort((a, b) => a - b));
  }
  assert.equal(place(RULERS.water, 0), 0);
});

test('numbers read cleanly', () => {
  assert.equal(number(0.0321), '0.032'); assert.equal(number(1.86), '1.9'); assert.equal(number(864), '860');
  assert.equal(number(2.4e6), '2.4 million');
  assert.equal(amount('energy', 860), '860 Wh'); assert.equal(amount('energy', 6700), '6.7 kWh');
  assert.equal(amount('water', 0), '0 mL'); assert.equal(amount('carbon', 4.6e6), '4.6 tonnes');
  assert.equal(compare('water', footprint({ cooling: 'dry' }).water), null);
  assert.match(comparison('carbon', footprint({ perDay: 20, days: 180 }).carbon), /^About 1 mile of driving at the midpoint/);
  assert.equal(compare('energy', footprint({ perDay: 100 }).energy).mark.label, 'phone charge');
});

test('the worked answers printed in the lesson match the calculator', () => {
  const year = footprint({ perDay: 20, days: 180 });
  near(year.energy.low, 115); near(year.energy.high, 6700); near(year.carbon.middle, 400, 0.03);
  const video = footprint({ task: 'video', days: 180 });
  near(video.energy.low, 5450); near(video.energy.high, 170000);
  near(GRIDS.poland.g / GRIDS.france.g, 14, 0.04);
  const city = footprint({ perDay: 10, people: 1e6, days: 180 });
  near(city.energy.middle / 10791000, 41, 0.03);
  near(footprint({ perDay: 100 }).energy.high, 186);
});

test('the "this website" section matches its token counts', () => {
  // Millions of tokens from the project's Claude Code and Codex logs, February to December 2026.
  const tokens = { reread: 5768.55, fresh: 74.82, saved: 118.63, output: 31.83 };
  const total = Object.values(tokens).reduce((a, b) => a + b, 0);
  const kWh = rate => (tokens.reread * rate + tokens.fresh * 390 + tokens.saved * 490 + tokens.output * 1950) / 1000;
  const [low, middle, high] = [3.9, 39, 97.5].map(kWh);
  const rereadKwh = tokens.reread * 39 / 1000;
  const newInputKwh = (tokens.fresh * 390 + tokens.saved * 490) / 1000;
  const outputKwh = tokens.output * 1950 / 1000;
  const homeDays = { low: low / 29.6, middle: middle / 29.6, high: high / 29.6 };
  const carbonKg = middle * GRIDS.usa.g / 1000;
  const drivingMiles = middle * GRIDS.usa.g / 400;
  const waterL = middle * COOLING.mixed.litres;
  const laptopHours = middle / 0.05;
  const rereadShare = tokens.reread / total;

  near(low, 170); near(middle, 370); near(high, 710);
  near(homeDays.middle, 13, 0.04); near(homeDays.low, 6, 0.04); near(homeDays.high, 24);
  near(rereadKwh, 225); near(newInputKwh, 87); near(outputKwh, 62);
  near(carbonKg, 140, 0.03);
  near(drivingMiles, 360);
  near(waterL, 135);
  near(laptopHours, 7500);
  near(rereadShare, 0.96);

  const html = fs.readFileSync(new URL('../lessons/computer-science/artificial-intelligence/ai-environmental-impact.html', import.meta.url), 'utf8');
  const section = html.match(/<section[^>]*id="this-website"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, 'expected #this-website section in lesson HTML');
  const text = section.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const snippet of [
    `About ${number(middle)} kWh`,
    `${Math.round(homeDays.middle)} days`,
    `${number(low)} to ${number(high)} kWh`,
    `${Math.round(homeDays.low)} to ${Math.round(homeDays.high)} days`,
    `${(tokens.reread / 1000).toFixed(2)} billion`,
    `${Math.round(rereadKwh)} kWh`,
    `${Math.round(tokens.fresh + tokens.saved)} million`,
    `${Math.round(newInputKwh)} kWh`,
    `${Math.round(tokens.output)} million`,
    `${Math.round(outputKwh)} kWh`,
    `${Math.round(rereadShare * 100)}%`,
    `${number(carbonKg)} kg`,
    `${number(drivingMiles)} miles`,
    `${Math.round(waterL)} liters`,
    `${number(laptopHours)} hours`,
    `${Math.round(total / 1000)} billion in all`,
  ]) {
    assert.ok(text.includes(snippet), `expected "${snippet}" in #this-website section`);
  }
});
