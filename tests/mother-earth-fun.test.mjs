import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../assets/js/lessons/climate-model.mjs';
import { emergency } from '../assets/js/lessons/earth-emergencies.mjs';
import { DECK, drawRun, scoreOf, advise, ADVISORS } from '../assets/js/lessons/mother-earth-fun.mjs';

test('drawRun is deterministic per seed and varies across seeds', () => {
  assert.deepEqual(drawRun(1234), drawRun(1234));
  const base = drawRun(1234).cards.map(c => c.title);
  const differs = [4321, 99, 2026].some(s =>
    drawRun(s).cards.map(c => c.title).some((t, i) => t !== base[i])
  );
  assert.equal(differs, true, 'expected different seeds to produce different card runs');
});

test('drawRun satisfies invariants for seeds 1..200', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const run = drawRun(seed);
    assert.equal(run.cards.length, 6, `seed ${seed}: cards length`);
    assert.equal(run.cards[0], DECK[0], `seed ${seed}: turn 0 card`);
    const boons = run.cards.filter(c => c.kind === 'boon').length;
    assert.ok(boons >= 1 && boons <= 2, `seed ${seed}: expected 1-2 boons, got ${boons}`);
    const titles = new Set(run.cards.map(c => c.title));
    assert.equal(titles.size, 6, `seed ${seed}: duplicate cards`);
    assert.equal(run.hazards.length, 6, `seed ${seed}: hazards length`);
    for (const h of run.hazards) {
      assert.ok(Number.isInteger(h) && h >= 0 && h <= 2, `seed ${seed}: hazard index ${h} out of range`);
    }
    for (let r = 0; r < 3; r++) {
      assert.notEqual(run.hazards[r], run.hazards[r + 3], `seed ${seed}: region ${r} repeated hazard`);
    }
  }
});

test('scoreOf rewards clean thriving worlds and penalizes extreme warming/shortages', () => {
  const great = scoreOf({ ...PRESETS.preindustrial, food: 110, water: 110 });
  assert.equal(great.stars, 3);
  assert.ok(great.total >= 1000, `expected >= 1000, got ${great.total}`);

  const bad = scoreOf({ ...PRESETS.bau, deforest: 60, food: 60, water: 60 });
  assert.equal(bad.stars, 0);
});

test('advise chooses the lowest-ratio goal and right tier', () => {
  const tightWater = scoreOf({ ...PRESETS.preindustrial, food: 110, water: 75 });
  const a1 = advise(tightWater, 0);
  assert.equal(a1.name, ADVISORS.water.name);
  assert.equal(a1.line, ADVISORS.water.lines.danger[0]);

  const warnWater = scoreOf({ ...PRESETS.preindustrial, food: 110, water: 90 });
  const a2 = advise(warnWater, 1);
  assert.equal(a2.name, ADVISORS.water.name);
  assert.equal(a2.line, ADVISORS.water.lines.warn[1]);

  const allOk = scoreOf({ ...PRESETS.preindustrial, food: 110, water: 110 });
  const a3 = advise(allOk, 2);
  assert.equal(a3.name, ADVISORS.food.name);
  assert.equal(a3.line, ADVISORS.food.lines.ok[0]);
});

test('emergency keeps default region-hazard pairings', () => {
  const e0 = emergency(0);
  assert.equal(e0.title, 'Cyclone');
  assert.equal(e0.name, 'Bengal delta');

  const e3 = emergency(3);
  assert.equal(e3.title, 'River flood');
  assert.equal(e3.name, 'Bengal delta');
});
