import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE as T } from '../assets/vendor/three-bundle.min.js';
import { surfaceMap } from '../assets/js/rosetta3d/surface-map.mjs';

for (const kind of ['stone', 'oak', 'deck']) {
  test(kind + ' repeats with stable detail and mipmap filtering', () => {
    const map = surfaceMap(T, kind);
    const { data, width, height } = map.image;
    assert.equal(data.length, width * height * 4);
    assert.deepEqual(data, surfaceMap(T, kind).image.data);
    assert.ok(new Set(data.filter((_, i) => i % 4 === 0)).size > 1);
    assert.ok(data.every((v, i) => i % 4 !== 3 || v === 255));
    assert.equal(map.wrapS, T.RepeatWrapping);
    assert.equal(map.wrapT, T.RepeatWrapping);
    assert.equal(map.colorSpace, T.SRGBColorSpace);
    assert.equal(map.generateMipmaps, true);
    assert.equal(map.minFilter, T.LinearMipmapLinearFilter);
  });
}
