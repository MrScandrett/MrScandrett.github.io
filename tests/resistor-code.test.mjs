import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../assets/js/lessons/resistor-code.js', import.meta.url), 'utf8'), { window });
const { colors, multipliers, readBands, formatResistance } = window.ResistorCode;

// Common parts, by their printed value.
test('real resistors read as their printed value', () => {
  for (const [bands, value, tolerance] of [
    ['red red brown gold', '220 Ω', 5],
    ['yellow violet red gold', '4.7 kΩ', 5],
    ['brown black orange silver', '10 kΩ', 10],
    ['orange orange brown gold', '330 Ω', 5],
    ['brown green gold gold', '1.5 Ω', 5],
    ['yellow violet silver gold', '0.47 Ω', 5],
    ['brown black black red brown', '10 kΩ', 1],
    ['yellow violet black brown brown', '4.7 kΩ', 1],
    ['brown black black yellow brown', '1 MΩ', 1],
    ['brown black black red brown blue', '10 kΩ', 1],
  ]) {
    const read = readBands(bands.split(' '));
    assert.equal(formatResistance(read.resistance), value, bands);
    assert.equal(read.tolerance, tolerance, bands);
  }
});

test('the tolerance range sits either side of the value', () => {
  const { low, high } = readBands(['brown', 'black', 'red', 'gold']);
  assert.equal(formatResistance(low), '950 Ω');
  assert.equal(formatResistance(high), '1.05 kΩ');
});

test('digits count 0 to 9, and each color multiplies by ten to its own digit', () => {
  colors.forEach((color, digit) => {
    assert.equal(color.value, digit);
    assert.equal(multipliers.find(m => m.key === color.key).value, 10 ** digit);
  });
});
