// The print pass repaints dark boxes, so it must read every way a browser reports a color.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../assets/js/lesson-print-button.js', import.meta.url), 'utf8');
const from = source.indexOf('  var CSS_COLORS');
const { parseColor, darkFill } = new Function(`${source.slice(from, source.indexOf('  function printColor('))}
  return { parseColor, darkFill };`)();
const fill = (backgroundColor, backgroundImage = 'none') => ({ backgroundColor, backgroundImage });

test('rgb() and color(srgb) describe the same color', () => {
  assert.deepEqual(parseColor('rgba(255, 0, 51, 0.5)'), { r: 255, g: 0, b: 51, a: 0.5 });
  assert.deepEqual(parseColor('color(srgb 1 0 0.2 / 0.5)'), { r: 255, g: 0, b: 51, a: 0.5 });
  assert.equal(parseColor('color(srgb 0 0 0)').a, 1);
  assert.equal(parseColor('color(display-p3 1 0 0)'), null);
  assert.equal(parseColor('none'), null);
});

test('a dark color-mix() panel counts as dark, a light or see-through one does not', () => {
  assert.equal(darkFill(fill('color(srgb 0.03 0.1 0.2)')), true);
  assert.equal(darkFill(fill('color(srgb 0.9 0.95 1)')), false);
  assert.equal(darkFill(fill('color(srgb 0 0 0 / 0.2)')), false);
  assert.equal(darkFill(fill('rgba(0, 0, 0, 0)', 'linear-gradient(color(srgb 0 0.1 0.2), rgb(10, 20, 30))')), true);
});
