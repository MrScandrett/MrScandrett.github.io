import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const B = require('../assets/js/lessons/bit-depth-core.js');

test('n bits make 2^n values, listed in counting order', () => {
  assert.equal(B.levels(1), 2);
  assert.equal(B.levels(8), 256);
  assert.equal(B.levels(16), 65536);
  assert.deepEqual(B.patterns(2), ['00', '01', '10', '11']);
  assert.equal(B.patterns(8).length, 256);
  assert.equal(B.patterns(8)[65], '01000001');
});

test('quantize snaps to the nearest level and keeps black and white', () => {
  assert.equal(B.quantize(0, 1), 0);
  assert.equal(B.quantize(1, 1), 1);
  assert.equal(B.quantize(0.4, 1), 0);
  assert.equal(B.quantize(0.6, 1), 1);
  assert.ok(Math.abs(B.quantize(0.5, 2) - 2 / 3) < 1e-12);
  assert.equal(B.code(1, 8), 255);
  assert.equal(B.code(-3, 8), 0);
  for (const bits of [1, 2, 3, 4, 8]) {
    const seen = new Set();
    for (let i = 0; i <= 1000; i++) seen.add(B.quantize(i / 1000, bits));
    assert.equal(seen.size, B.levels(bits), `${bits}-bit uses every level`);
  }
  assert.equal(B.quantizeSigned(-1, 4), -1);
  assert.equal(B.quantizeSigned(1, 4), 1);
});

test('more bits means less quantisation error', () => {
  const err = (bits) => {
    let worst = 0;
    for (let i = 0; i <= 2000; i++) {
      const v = Math.sin(i / 50);
      worst = Math.max(worst, Math.abs(B.quantizeSigned(v, bits) - v));
    }
    return worst;
  };
  assert.ok(err(2) > err(4) && err(4) > err(8) && err(8) > err(16));
  assert.ok(Math.abs(B.snrDb(16) - 98.08) < 0.01);
});

test('bit rates match the familiar numbers', () => {
  assert.equal(B.audioBitRate(44100, 16, 2), 1411200, 'CD audio');
  assert.equal(B.audioBitRate(8000, 8, 1), 64000, 'telephone');
  assert.equal(B.videoBitRate(1920, 1080, 24, 30), 1492992000);
  assert.equal(B.formatBits(1411200), '1.41 Mbps');
  assert.equal(B.formatBits(64000), '64 kbps');
  assert.equal(B.formatBytes(10584000), '10.6 MB');
  assert.equal(B.formatBits(999), '999 bps');
});

test('dithering keeps the average brightness of a flat grey', () => {
  const w = 64, h = 64;
  const grey = new Float32Array(w * h).fill(0.3);
  const out = B.ditherGray(grey, w, h, 1);
  const values = new Set(out);
  assert.deepEqual([...values].sort(), [0, 1]);
  const mean = out.reduce((s, v) => s + v, 0) / out.length;
  assert.ok(Math.abs(mean - 0.3) < 0.02, `mean ${mean}`);
});

test('logic gates follow their truth tables', () => {
  const rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const table = (g) => rows.map(([a, b]) => B.logic(g, a, b)).join('');
  assert.equal(table('AND'), '0001');
  assert.equal(table('OR'), '0111');
  assert.equal(table('XOR'), '0110');
  assert.equal(table('NAND'), '1110');
  assert.equal(table('NOR'), '1000');
  assert.equal(B.logic('NOT', 0), 1);
  assert.equal(B.logic('NOT', 1), 0);
  assert.throws(() => B.logic('MAYBE', 1, 1));
});
