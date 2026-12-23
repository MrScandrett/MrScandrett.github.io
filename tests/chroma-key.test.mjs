// Green Screen Workshop engine (assets/js/lessons/chroma-key/chroma-core.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../assets/js/lessons/chroma-key/chroma-core.mjs';

const W = 320, H = 180;
const imgOf = p => ({ data: p.data, w: p.w, h: p.h });
const solid = (w, h, rgb) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < data.length; p += 4) { data[p] = rgb[0]; data[p + 1] = rgb[1]; data[p + 2] = rgb[2]; data[p + 3] = 255; }
  return { data, w, h };
};
const pullKey = (plate, keyOpts = {}, refine = {}, spill = 1) => {
  const img = imgOf(plate);
  const key = C.autoKeyColor(img);
  const alpha = C.refineMatte(C.keyMatte(img, { key, ...keyOpts }), plate.w, plate.h, refine);
  const channel = C.screenChannel(key);
  const fg = C.despill(img, { channel, amount: spill });
  return C.scoreKey(alpha, plate.truth, fg, { channel, clean: plate.clean });
};

test('YCbCr round-trips', () => {
  for (const c of [[0, 0, 0], [255, 255, 255], [38, 172, 72], [214, 160, 128], [28, 70, 196]]) {
    const back = C.fromYCbCr(...C.toYCbCr(...c));
    back.forEach((v, i) => assert.ok(Math.abs(v - c[i]) < 1e-6));
  }
});

test('keyMatte: the screen colour goes, skin and wardrobe stay', () => {
  for (const method of ['chroma', 'difference']) {
    const key = C.SCREENS.green;
    assert.equal(C.keyMatte(solid(4, 4, key), { key, method })[0], 0, method);
    assert.equal(C.keyMatte(solid(4, 4, [214, 160, 128]), { key, method })[0], 1, method);
    assert.equal(C.keyMatte(solid(4, 4, C.WARDROBE.red), { key, method })[0], 1, method);
  }
  // a light shadow on the screen is still screen to a chroma key
  const dark = C.SCREENS.green.map(v => v * 0.7);
  assert.equal(C.keyMatte(solid(2, 2, dark), { key: C.SCREENS.green })[0], 0);
  // blue screens key on the blue channel
  assert.equal(C.screenChannel(C.SCREENS.blue), 'b');
  assert.equal(C.keyMatte(solid(2, 2, C.SCREENS.blue), { key: C.SCREENS.blue, method: 'difference' })[0], 0);
});

test('despill pulls the screen channel down to the limit and leaves other colours alone', () => {
  const out = C.despill(solid(1, 1, [100, 200, 60]), { amount: 1, mode: 'average' });
  assert.deepEqual([...out.slice(0, 3)], [100, 80, 60]);
  const max = C.despill(solid(1, 1, [100, 200, 60]), { amount: 1, mode: 'max' });
  assert.equal(max[1], 100);
  const half = C.despill(solid(1, 1, [100, 200, 60]), { amount: 0.5 });
  assert.equal(half[1], 140);
  const red = C.despill(solid(1, 1, C.WARDROBE.red), { amount: 1 });
  assert.deepEqual([...red.slice(0, 3)], C.WARDROBE.red);
  const blue = C.despill(solid(1, 1, [60, 80, 220]), { channel: 'b', amount: 1 });
  assert.equal(blue[2], 70);
});

test('refineMatte: clip, choke, feather and garbage matte', () => {
  const w = 20, h = 20;
  const a = new Float32Array(w * h);
  for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) a[y * w + x] = 1;
  a[0] = 0.05; a[1] = 0.95;
  const clipped = C.refineMatte(a, w, h, { clipBlack: 0.1, clipWhite: 0.9 });
  assert.equal(clipped[0], 0);
  assert.equal(clipped[1], 1);
  const sum = m => m.reduce((s, v) => s + v, 0);
  assert.ok(sum(C.refineMatte(a, w, h, { choke: 1 })) < sum(a));
  assert.ok(sum(C.refineMatte(a, w, h, { choke: -1 })) > sum(a));
  const soft = C.refineMatte(a, w, h, { feather: 2 });
  assert.ok(soft[5 * w + 5] > 0 && soft[5 * w + 5] < 1, 'feathered corner is partial');
  const g = C.refineMatte(a, w, h, { garbage: { left: 0.5, right: 0, top: 0, bottom: 0 } });
  assert.equal(g[10 * w + 6], 0);
  assert.equal(g[10 * w + 12], 1);
});

test('blur keeps a flat field flat', () => {
  const f = new Float32Array(30 * 10).fill(0.4);
  for (const v of C.blurChannel(f, 30, 10, 4)) assert.ok(Math.abs(v - 0.4) < 1e-6);
});

test('composite: alpha 1 shows the layer, alpha 0 the background', () => {
  const layer = solid(2, 1, [200, 10, 10]);
  layer.data[3] = 255; layer.data[7] = 0;
  const bg = solid(2, 1, [0, 0, 250]);
  const out = C.composite(layer.data, bg.data, 2, 1);
  assert.deepEqual([...out.slice(0, 3)], [200, 10, 10]);
  assert.deepEqual([...out.slice(4, 7)], [0, 0, 250]);
  const wrapped = C.composite(layer.data, bg.data, 2, 1, { lightWrap: 1, wrapRadius: 1 });
  assert.ok(wrapped[2] > 10, 'light wrap brings background blue onto the edge');
});

test('studio rules: spill falls off with distance, the shadow leaves the screen by 6 ft', () => {
  let last = Infinity;
  for (const d of [1, 2, 4, 6, 8, 12]) {
    const { spill, shadow } = C.studioEffects(d);
    assert.ok(spill <= last);
    last = spill;
    if (d >= 6) assert.equal(shadow, 0);
  }
  assert.ok(C.studioEffects(1).shadow > 0.5);
});

test('makePlate is deterministic and its truth is a real alpha', () => {
  const a = C.makePlate(W, H, { seed: 4 });
  const b = C.makePlate(W, H, { seed: 4 });
  assert.deepEqual(a.data, b.data);
  let solidPx = 0, partial = 0;
  for (const t of a.truth) {
    assert.ok(t >= 0 && t <= 1);
    if (t > 0.98) solidPx++; else if (t > 0.02) partial++;
  }
  assert.ok(solidPx > W * H * 0.08, 'a presenter is in the frame');
  assert.ok(partial > 50, 'edges, hair and the glass are partial');
});

test('autoKeyColor finds the screen', () => {
  const g = C.autoKeyColor(imgOf(C.makePlate(W, H)));
  assert.equal(C.screenChannel(g), 'g');
  const b = C.autoKeyColor(imgOf(C.makePlate(W, H, { screen: 'blue' })));
  assert.equal(C.screenChannel(b), 'b');
  assert.equal(C.autoKeyColor(solid(40, 40, [128, 128, 128])), null);
});

test('a well-lit studio keys clean with the default settings', () => {
  const s = pullKey(C.makePlate(W, H));
  assert.ok(C.isClean(s), JSON.stringify(s));
  assert.ok(s.accuracy > 0.99);
});

test('a garage set fails the defaults but can be rescued in post', () => {
  const garage = C.makePlate(W, H, { distance: 2, evenness: 0.35, wrinkles: 0.8, wardrobe: 'red', subsample: true });
  assert.ok(!C.isClean(pullKey(garage)), 'defaults leave screen behind');
  assert.ok(pullKey(garage, {}, {}, 0).fringe > C.CLEAN.fringe, 'spill shows without despill');
  const fixed = pullKey(garage, { similarity: 0.55 }, { clipBlack: 0.1 }, 1);
  assert.ok(C.isClean(fixed), JSON.stringify(fixed));
});

test('a green shirt on a green screen cannot be saved', () => {
  for (const similarity of [0.2, 0.42, 0.6]) {
    assert.ok(pullKey(C.makePlate(W, H, { wardrobe: 'green' }), { similarity }).holes > 0.3);
  }
});

test('the keyer\'s eye counts every sampled pixel', () => {
  const p = C.makePlate(64, 36);
  const bins = C.chromaHistogram(imgOf(p), 32, 1);
  assert.equal(bins.reduce((s, v) => s + v, 0), 64 * 36);
});

test('4:2:0 keeps brightness and shares colour across 2×2 blocks', () => {
  const img = solid(2, 2, [0, 0, 0]);
  img.data.set([200, 40, 40, 255], 0);
  const before = C.toYCbCr(200, 40, 40)[0];
  C.subsample420(img.data, 2, 2);
  assert.ok(Math.abs(C.toYCbCr(img.data[0], img.data[1], img.data[2])[0] - before) < 1.5);
  const cb = p => C.toYCbCr(img.data[p], img.data[p + 1], img.data[p + 2])[1];
  assert.ok(Math.abs(cb(0) - cb(12)) < 2.5);
});

test('backlight rim cuts green spill fringe when standing close to the screen', () => {
  const noBacklight = C.makePlate(W, H, { distance: 2, evenness: 0.95, backlight: 0 });
  const withBacklight = C.makePlate(W, H, { distance: 2, evenness: 0.95, backlight: 1 });
  const sOff = pullKey(noBacklight, {}, {}, 0);
  const sOn = pullKey(withBacklight, {}, {}, 0);
  assert.ok(sOn.fringe < sOff.fringe, `expected backlight fringe ${sOn.fringe} < no-backlight ${sOff.fringe}`);
});

test('makePlate with photo cutout preserves alpha truth, recolours wardrobe, and casts shadow', () => {
  const sw = 80, sh = 200;
  const data = new Uint8ClampedArray(sw * sh * 4);
  for (let y = 10; y < 190; y++) {
    for (let x = 20; x < 60; x++) {
      const p = (y * sw + x) * 4;
      const isHead = y < 30;
      data[p] = isHead ? 214 : 24;
      data[p + 1] = isHead ? 160 : 95;
      data[p + 2] = isHead ? 128 : 196;
      data[p + 3] = 255;
    }
  }
  const subject = { data, w: sw, h: sh };
  const cleanPlate = C.makePlate(W, H, { subject, wardrobe: 'red', distance: 8, evenness: 0.95 });
  assert.ok(C.isClean(pullKey(cleanPlate)), 'red-suit photo cutout keys clean with defaults');

  const greenSuit = C.makePlate(W, H, { subject, wardrobe: 'green', distance: 8, evenness: 0.95 });
  assert.ok(pullKey(greenSuit).holes > 0.25, 'green-recoloured suit creates key holes on green screen');

  const closePlate = C.makePlate(W, H, { subject, wardrobe: 'navy', distance: 2, evenness: 1 });
  const farPlate = C.makePlate(W, H, { subject, wardrobe: 'navy', distance: 8, evenness: 1 });
  // Shadow falls to the right/below the subject (`x - shDx` samples the subject) at 2 ft
  const sx = Math.round(W * 0.68), sy = Math.round(H * 0.5);
  const sp = (sy * W + sx) * 4;
  assert.ok(closePlate.data[sp + 1] < farPlate.data[sp + 1] - 10, 'distance 2 ft casts shadow onto screen');
});

test('every background draws a full, varied frame', () => {
  for (const { id } of C.BACKGROUNDS) {
    const d = C.makeBackground(id, 96, 54);
    const seen = new Set();
    for (let p = 0; p < d.length; p += 4) {
      assert.equal(d[p + 3], 255, id);
      seen.add((d[p] >> 4) << 8 | (d[p + 1] >> 4) << 4 | d[p + 2] >> 4);
    }
    assert.ok(seen.size > 12, `${id} is not flat`);
  }
});
