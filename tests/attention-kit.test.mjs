import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const K = require('../assets/js/lessons/attention-kit.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: expected ${b}, got ${a}`);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

test('softmax sums to one, keeps order, and masks -Infinity', () => {
  const w = K.softmax([1, 2, 3]);
  near(sum(w), 1, 1e-12, 'sum');
  near(w[2], 0.6652409557748219, 1e-12, 'largest weight');
  assert.ok(w[0] < w[1] && w[1] < w[2]);
  const big = K.softmax([1000, 1001]);
  assert.ok(big.every(Number.isFinite), 'no overflow on large scores');
  const masked = K.softmax([2, -Infinity, 2]);
  assert.deepEqual(masked, [0.5, 0, 0.5]);
});

test('scaled dot-product attention matches a hand calculation', () => {
  const Q = [[1, 0], [0, 1]];
  const Kx = [[1, 0], [0, 1]];
  const V = [[10, 0], [0, 10]];
  const r = K.attention(Q, Kx, V);
  assert.deepEqual(r.scores, [[1, 0], [0, 1]]);
  near(r.scaled[0][0], 1 / Math.SQRT2, 1e-12, 'divided by √d');
  const w = 1 / (1 + Math.exp(-1 / Math.SQRT2));
  near(r.weights[0][0], w, 1e-12, 'softmax row');
  near(r.output[0][0], 10 * w, 1e-12, 'weighted sum of values');
  r.weights.forEach((row) => near(sum(row), 1, 1e-12, 'each row sums to 1'));
});

test('a causal mask never lets a word look ahead', () => {
  const X = [[1, 2], [3, 1], [0, 2], [2, 2]];
  const r = K.attention(X, X, X, { causal: true });
  r.weights.forEach((row, i) => row.forEach((w, j) => { if (j > i) assert.equal(w, 0); }));
  assert.deepEqual(r.weights[0], [1, 0, 0, 0], 'the first word can only see itself');
});

test('without √d scaling softmax saturates as d grows; with it, it does not', () => {
  const small = K.saturation(4), large = K.saturation(256);
  assert.ok(large.unscaled > 0.9, `unscaled d=256 should collapse onto one key (${large.unscaled})`);
  assert.ok(large.unscaled > small.unscaled);
  assert.ok(Math.abs(large.scaled - small.scaled) < 0.1, 'scaled attention stays about the same');
  assert.ok(large.scaled < 0.5);
});

test('positional encoding follows the paper', () => {
  const pe = K.positionalEncoding(3, 8);
  near(pe[0], Math.sin(3), 1e-12, 'PE(pos, 0) = sin(pos)');
  near(pe[1], Math.cos(3), 1e-12, 'PE(pos, 1) = cos(pos)');
  near(pe[2], Math.sin(3 / Math.pow(10000, 2 / 8)), 1e-12, 'PE(pos, 2)');
  assert.deepEqual(K.positionalEncoding(0, 4), [0, 1, 0, 1]);
});

test('self-attention is order-blind until positions are added', () => {
  const a = ['dog', 'bites', 'man'], b = ['man', 'bites', 'dog'];
  assert.ok(K.orderTest(a, b, false).every((r) => r.same), 'bag of words without positions');
  assert.ok(K.orderTest(a, b, true).every((r) => !r.same), 'positions make order matter');
});

test('the RNN encoder forgets: early words move the final memory less than late ones', () => {
  const words = K.tokenize('the quick brown fox jumps over the lazy dog and then runs far away into the woods');
  const inf = K.tokenInfluence(words);
  assert.equal(inf.length, words.length);
  near(Math.max(...inf), 1, 1e-12, 'normalised');
  const firstThree = sum(inf.slice(0, 3)) / 3, lastThree = sum(inf.slice(-3)) / 3;
  assert.ok(firstThree < lastThree / 2, `early ${firstThree} vs late ${lastThree}`);
  assert.equal(K.rnnEncode(words).length, words.length);
  assert.ok(K.rnnEncode(words).every((h) => h.length === K.RNN_DIM && h.every((v) => Math.abs(v) < 1)));
});

test('every translation pair is well formed and its alignment peaks on the dictionary word', () => {
  K.PAIRS.forEach((pair) => {
    assert.equal(pair.align.length, pair.target.length, `${pair.id}: one alignment per target word`);
    pair.align.forEach((src) => src.forEach((j) => assert.ok(j >= 0 && j < pair.source.length, `${pair.id}: index ${j}`)));
    const { weights } = K.alignment(pair, 6);
    weights.forEach((row, i) => {
      near(sum(row), 1, 1e-9, `${pair.id} row ${i}`);
      const best = row.indexOf(Math.max(...row));
      assert.ok(pair.align[i].includes(best), `${pair.id}: "${pair.target[i]}" should look at ${pair.align[i]} not ${best}`);
    });
    const soft = K.alignment(pair, 1).weights, sharp = K.alignment(pair, 10).weights;
    assert.ok(Math.max(...sharp[0]) > Math.max(...soft[0]), 'sharpness focuses attention');
  });
});

test('two attention layers decide who "it" is from the last word', () => {
  for (const subject of K.CHOICES.subject) {
    for (const place of K.CHOICES.place) {
      for (const adjective of K.CHOICES.adjective) {
        const words = K.sentenceFor({ subject, place, adjective });
        const it = words.indexOf('it');
        const { layers } = K.coreference(words);
        assert.equal(words[K.strongest(layers[0].weights, it)], adjective, 'layer 1 finds the description');
        const living = K.featureVector(adjective)[3] === 1;
        const want = living ? subject : place;
        const got = words[K.strongest(layers[1].weights, it)];
        assert.equal(got, want, `"${words.join(' ')}": it → ${got}`);
        assert.ok(layers[1].weights[it][words.indexOf(want)] > 0.9);
      }
    }
  }
});

test('the page code and the kit agree on the global name', async () => {
  const fs = await import('node:fs');
  for (const file of ['seq2seq-lab.js', 'transformer-lab.js']) {
    const src = fs.readFileSync(new URL(`../assets/js/lessons/${file}`, import.meta.url), 'utf8');
    assert.match(src, /AttentionKit/, `${file} uses AttentionKit`);
  }
});
