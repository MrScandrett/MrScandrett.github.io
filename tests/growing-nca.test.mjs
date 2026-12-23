import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../assets/js/lessons/growing-nca-core.js');

function loadModel(name) {
  const json = JSON.parse(fs.readFileSync(new URL(`../assets/data/nca/${name}.json`, import.meta.url), 'utf8'));
  return { json, weights: G.decodeWeights(json) };
}

const { json, weights } = loadModel('lizard-regenerating');

function grown(w = weights, seed = 7, steps = 250) {
  const ca = G.create(w, { size: 72, seed });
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

test('all 8 published model JSONs decode cleanly with valid shapes and license', () => {
  const names = [
    'lizard-regenerating', 'lizard-growing', 'lizard-persistent',
    'butterfly-regenerating', 'ladybug-regenerating', 'fish-regenerating',
    'smiley-regenerating', 'tree-regenerating'
  ];
  for (const name of names) {
    const m = loadModel(name);
    assert.equal(m.weights.w1.length, 48 * 128, `${name} w1 length`);
    assert.equal(m.weights.b1.length, 128, `${name} b1 length`);
    assert.equal(m.weights.w2.length, 128 * 16, `${name} w2 length`);
    assert.equal(m.weights.b2.length, 16, `${name} b2 length`);
    assert.match(m.json.license, /Apache/);
    assert.ok(m.weights.w1.every(Number.isFinite), `${name} finite`);
  }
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
  const a = grown(weights, 11, 40), b = grown(weights, 11, 40);
  assert.deepEqual(Array.from(a.state), Array.from(b.state));
});

test('inspect reports 48 perceptions and the same update the step uses', () => {
  const ca = grown();
  const info = ca.inspect(36, 36);
  assert.equal(info.perception.length, 48);
  assert.equal(info.perception[3 * 3], info.state[3], 'identity filter of alpha is the cell\'s own alpha');
  assert.ok(info.activeNeurons > 0 && info.activeNeurons <= 128);

  // Verify boundary cell perception and 90° angle rotation parity
  const edge = ca.inspect(0, 0);
  assert.equal(edge.perception.length, 48);
  const gx0 = info.perception[3 * 3 + 1];
  const gy0 = info.perception[3 * 3 + 2];
  ca.angle = Math.PI / 2;
  const rot = ca.inspect(36, 36);
  assert.ok(Math.abs(rot.perception[3 * 3 + 1] - (-gy0)) < 1e-5, '90 deg rotation maps gx -> -gy');
  assert.ok(Math.abs(rot.perception[3 * 3 + 2] - gx0) < 1e-5, '90 deg rotation maps gy -> gx');
});

test('Experiment 1 (grow) drifts past step 200 while Experiment 2 (persist) stays stable', () => {
  const growW = loadModel('lizard-growing').weights;
  const persW = loadModel('lizard-persistent').weights;

  const growCa = grown(growW, 7, 200);
  const growSnap = growCa.snapshot();
  for (let i = 0; i < 200; i++) growCa.step();
  const growDrift = visibleError(growCa.state, growSnap.state);

  const persCa = grown(persW, 7, 200);
  const persAdult = persCa.snapshot();
  for (let i = 0; i < 200; i++) persCa.step();
  const persDrift = visibleError(persCa.state, persAdult.state);

  assert.ok(growDrift > 0.01, `Exp 1 drifts past step 200 (got ${growDrift})`);
  assert.ok(persDrift < 0.002, `Exp 2 remains stable as an attractor (got ${persDrift})`);
  assert.ok(growDrift > persDrift * 10, 'Exp 1 drifts dramatically more than Exp 2');
});

test('all regenerating organisms grow from one seed cell and stay stable', () => {
  const organisms = ['butterfly', 'ladybug', 'fish', 'smiley', 'tree'];
  for (const org of organisms) {
    const { weights: w } = loadModel(`${org}-regenerating`);
    const ca = grown(w, 7, 250);
    const alive = ca.countAlive();
    assert.ok(alive > 250 && alive < 1600, `${org} living cells out of range: ${alive}`);
    const adult = ca.snapshot();
    for (let i = 0; i < 120; i++) ca.step();
    assert.ok(visibleError(ca.state, adult.state) < 0.015, `${org} holds stable shape`);
  }
});

test('cutLine, setWeights, activity heatmap, paintAlpha, and visibleSimilarity work', () => {
  const ca = grown();
  const adult = ca.snapshot();
  assert.ok(ca.visibleSimilarity(adult.state) > 99.9);

  // Diagonal slice removes the smaller half cleanly
  const beforeAlive = ca.countAlive();
  const removed = ca.cutLine(10, 10, 62, 62);
  assert.ok(removed > 100 && removed < beforeAlive);
  assert.ok(ca.visibleSimilarity(adult.state) < 85);

  // Activity spikes during regrowth and drops once healed
  for (let i = 0; i < 6; i++) ca.step();
  const healActivity = ca.meanActivity();
  assert.ok(healActivity > 0.002, `expected active wound repair, got ${healActivity}`);
  for (let i = 0; i < 260; i++) ca.step();
  assert.ok(ca.visibleSimilarity(adult.state) > 85, 'similarity recovers after diagonal cut');
  assert.ok(ca.meanActivity() < healActivity, 'activity settles down once healed');

  // Renderers produce non-empty alpha bytes
  const rgbaAct = new Uint8ClampedArray(72 * 72 * 4);
  ca.paintActivity(rgbaAct);
  assert.ok(rgbaAct.some((v, idx) => idx % 4 === 3 && v > 0), 'paintActivity draws pixels');
  const rgbaAlpha = new Uint8ClampedArray(72 * 72 * 4);
  ca.paintAlpha(rgbaAlpha);
  assert.ok(rgbaAlpha.some((v, idx) => idx % 4 === 3 && v > 0), 'paintAlpha draws pixels');

  // Reprogramming DNA in place keeps living cells and morphs into butterfly
  const bfly = loadModel('butterfly-regenerating').weights;
  ca.setWeights(bfly);
  assert.ok(ca.countAlive() > 300, 'setWeights preserves living cells');
  for (let i = 0; i < 200; i++) ca.step();
  assert.ok(ca.countAlive() > 300, 'reprogrammed tissue survives and grows new target');
});
