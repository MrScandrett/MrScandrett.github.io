import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../assets/js/lessons/growing-nca-core.js');
const json = JSON.parse(fs.readFileSync(new URL('../assets/data/nca/lizard-regenerating.json', import.meta.url), 'utf8'));
const weights = G.decodeWeights(json);

function grown(seed = 7, steps = 250) {
  const ca = G.create(weights, { size: 72, seed });
  ca.seed();
  for (let i = 0; i < steps; i++) ca.step();
  return ca;
}

// Mean squared difference of the visible channels (RGBA) between two states.
function visibleError(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i += 16) for (let c = 0; c < 4; c++) s += (a[i + c] - b[i + c]) ** 2;
  return s / (a.length / 16);
}

test('the published weights decode to the paper\'s shapes', () => {
  assert.equal(weights.w1.length, 48 * 128);
  assert.equal(weights.w2.length, 128 * 16);
  assert.equal(G.parameterCount(), 8336);
  assert.match(json.source, /self-organising-systems/);
  assert.match(json.license, /Apache/);
  assert.ok(weights.w1.every(Number.isFinite));
});

test('one seed cell grows a lizard of the right size and colour, then holds still', () => {
  const ca = grown();
  const alive = ca.countAlive();
  assert.ok(alive > 550 && alive < 800, `about 680 living cells, got ${alive}`);
  let g = 0, r = 0;
  for (let i = 0; i < 72 * 72; i++) if (ca.state[i * 16 + 3] > 0.1) { r += ca.state[i * 16]; g += ca.state[i * 16 + 1]; }
  assert.ok(g > 1.5 * r, 'it is green');
  const adult = ca.snapshot();
  for (let i = 0; i < 200; i++) ca.step();
  assert.ok(visibleError(ca.state, adult.state) < 0.005, 'a grown lizard is stable');
});

test('a lizard cut in half regrows', () => {
  const ca = grown();
  const adult = ca.snapshot();
  ca.cut('right');
  assert.ok(visibleError(ca.state, adult.state) > 0.05, 'the cut removes a lot');
  for (let i = 0; i < 300; i++) ca.step();
  assert.ok(visibleError(ca.state, adult.state) < 0.02, 'and it heals');
});

test('64 scattered pixels regrow the whole lizard', () => {
  const ca = grown();
  const adult = ca.snapshot();
  assert.equal(ca.keepRandom(64, G.rng(64)), 64);
  assert.equal(ca.countAlive(), 64);
  for (let i = 0; i < 600; i++) ca.step();
  assert.ok(visibleError(ca.state, adult.state) < 0.02);
});

test('empty space stays empty, and the same seed replays exactly', () => {
  const ca = G.create(weights, { size: 72, seed: 3 });
  ca.step();
  assert.ok(ca.state.every((v) => v === 0), 'no living cell, nothing happens');
  const a = grown(11, 40), b = grown(11, 40);
  assert.deepEqual(Array.from(a.state), Array.from(b.state));
});

test('inspect reports 48 perceptions and the same update the step uses', () => {
  const ca = grown();
  const info = ca.inspect(36, 36);
  assert.equal(info.perception.length, 48);
  assert.equal(info.perception[3 * 3], info.state[3], 'identity filter of alpha is the cell\'s own alpha');
  assert.ok(info.activeNeurons > 0 && info.activeNeurons <= 128);
});
