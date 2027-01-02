import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, LIGHTS, isEvening, lightAt, lightColor, readComfort } from '../assets/js/reader-comfort.mjs';
import { firstFolio, pageGeometry } from '../assets/js/reader-pages.mjs';

test('damaged or unknown saved settings fall back to the defaults', () => {
  for (const text of [null, '', 'nope', '[]', '7', '{"warm":"hot","ink":"neon","heavy":1}']) assert.deepEqual(readComfort(text), DEFAULTS);
  assert.deepEqual(readComfort('{"warm":400,"dim":-3,"ink":"soft","breaks":true,"extra":1}'), { ...DEFAULTS, warm: 100, dim: 0, ink: 'soft', breaks: true });
});

test('the light takes out blue first, dims evenly, and is never black', () => {
  assert.deepEqual(lightColor({ warm: 0, dim: 0 }), [255, 255, 255]);
  const [r, g, b] = lightColor({ warm: 60, dim: 0 });
  assert.ok(r === 255 && r > g && g > b);
  assert.deepEqual(lightColor({ warm: 0, dim: 20 }), [204, 204, 204]);
  assert.ok(Math.max(...lightColor({ warm: 999, dim: 999 })) >= 100);
});

test('the night schedule only ever adds warmth, and only when it is on', () => {
  assert.ok(isEvening(19) && isEvening(23) && isEvening(0) && isEvening(5));
  assert.ok(!isEvening(6) && !isEvening(18));
  assert.deepEqual(lightAt({ warm: 0, dim: 0, evening: false }, 23), { warm: 0, dim: 0 });
  assert.deepEqual(lightAt({ warm: 0, dim: 0, evening: true }, 12), { warm: 0, dim: 0 });
  assert.deepEqual(lightAt({ warm: 80, dim: 0, evening: true }, 23), { warm: 80, dim: 15 });
});

test('every one-tap light sets the same things', () => {
  const keys = Object.keys(LIGHTS.day).sort();
  for (const light of Object.values(LIGHTS)) assert.deepEqual(Object.keys(light).sort(), keys);
});

test('pages are whole pixels, fit the space, and face each other only when lines stay long enough', () => {
  for (const width of [300, 358, 740, 1000, 1400, 3000]) {
    for (const height of [260, 640, 740, 1400]) {
      for (const font of [16, 20, 31]) {
        const g = pageGeometry({ width, height, font, line: 1.34 });
        for (const [k, v] of Object.entries(g)) assert.ok(Number.isInteger(v), `${k} ${v}`);
        assert.ok(g.leaf * g.spread <= width, `${width}x${height} at ${font}`);
        assert.equal(g.column + g.outer + g.inner, g.leaf);
        if (g.spread === 2) assert.ok(g.column >= font * 18);
        if (height >= 300) assert.ok(g.top + g.text <= g.height);
      }
    }
  }
  assert.equal(pageGeometry({ width: 1400, height: 740, font: 20, line: 1.34 }).spread, 2);
  assert.equal(pageGeometry({ width: 358, height: 640, font: 20, line: 1.34 }).spread, 1);
});

test('page numbers count known chapters exactly and keep left-hand pages even', () => {
  const weights = [1000, 2000, 500];
  const counted = new Map([[0, 5]]);
  assert.equal(firstFolio(0, weights, counted, 1), 1);
  assert.equal(firstFolio(1, weights, counted, 1), 6);
  assert.equal(firstFolio(2, weights, counted, 1), 16); // chapter 2 estimated at ten pages
  for (const i of [0, 1, 2]) assert.equal(firstFolio(i, weights, counted, 2) % 2, 0);
});
