import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PiCosmosMath = require('../assets/js/lessons/pi-cosmos-math.js');

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('computePiDigitsChudnovsky matches pi-digits-100k.js prefix exactly', () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(new URL('../assets/js/lessons/pi-digits-100k.js', import.meta.url), 'utf8'), ctx);
  const expected = ctx.window.PI_DIGITS_100K.replace('.', '');
  const computed = PiCosmosMath.computePiDigitsChudnovsky(2000);
  assert.equal(computed.length, 2001);
  assert.equal(computed, expected.slice(0, 2001));
});

test('2D digit vectors are unit length and sum to zero drift', () => {
  let sx = 0;
  let sy = 0;
  for (let d = 0; d < 10; d++) {
    const v = PiCosmosMath.digitVector2D(d);
    near(Math.hypot(v.x, v.y), 1, 1e-12);
    sx += v.x;
    sy += v.y;
  }
  near(sx, 0, 1e-12);
  near(sy, 0, 1e-12);
});

test('3D antiprism digit vectors are unit length and sum to zero drift', () => {
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let d = 0; d < 10; d++) {
    const v = PiCosmosMath.digitVector3D(d);
    near(Math.hypot(v.x, v.y, v.z), 1, 1e-12);
    sx += v.x;
    sy += v.y;
    sz += v.z;
  }
  near(sx, 0, 1e-12);
  near(sy, 0, 1e-12);
  near(sz, 0, 1e-12);
});

test('4D rotation and 3D projection stay finite and well-formed', () => {
  const v4 = PiCosmosMath.digitVector4D(7, 3);
  const r4 = PiCosmosMath.rotate4D(v4.x, v4.y, v4.z, v4.w, 0.8, 0.4);
  assert.ok(Number.isFinite(r4.x) && Number.isFinite(r4.y) && Number.isFinite(r4.z));
  const p = PiCosmosMath.project3D(r4, { yaw: 0.3, pitch: 0.2, distance: 10, tx: 0, ty: 0, tz: 0 }, 320, 180, 100);
  assert.equal(p.visible, true);
  assert.ok(Number.isFinite(p.sx) && Number.isFinite(p.sy));
});

test('Shannon entropy and order balance match information theory bounds', () => {
  const uniform = new Array(10).fill(100);
  near(PiCosmosMath.shannonEntropy(uniform, 1000), Math.log2(10), 1e-9);
  near(PiCosmosMath.orderBalanceScore(uniform, 1000), 100, 1e-9);

  const constant = [100, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  near(PiCosmosMath.shannonEntropy(constant, 100), 0, 1e-9);
  near(PiCosmosMath.orderBalanceScore(constant, 100), 0, 1e-9);
});

test('All musical scales produce strictly ascending positive frequencies', () => {
  for (const scaleId of Object.keys(PiCosmosMath.SCALES)) {
    let prev = 0;
    for (let d = 0; d < 10; d++) {
      const note = PiCosmosMath.noteForDigit(scaleId, d);
      assert.ok(note.freq > prev, `${scaleId} digit ${d} freq ${note.freq} <= ${prev}`);
      assert.match(note.name, /^[A-G][#b]?\d$/);
      prev = note.freq;
    }
    const bass = PiCosmosMath.bassNoteForCentroid(4.5, scaleId);
    assert.ok(bass.freq > 20 && bass.freq < 220);
  }
});

test('All palettes and color modes produce valid rgb strings', () => {
  const modes = ['digit', 'depth', 'turn', 'time'];
  for (const paletteId of Object.keys(PiCosmosMath.PALETTES)) {
    for (const mode of modes) {
      const c = PiCosmosMath.colorForSegment(paletteId, mode, 5, 0.4, 0.7, 0.25);
      assert.match(c.css, /^rgb\(\d+,\d+,\d+\)$/);
      assert.equal(c.rgb.length, 3);
    }
  }
});
