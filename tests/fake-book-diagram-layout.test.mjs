import test from 'node:test';
import assert from 'node:assert/strict';
import { GAP, MIN_LABEL, captionMetrics, diagramScaleFor, fitRow, roomFor, placeRow } from '../src/fake-book/diagram-layout.mjs';

const piano = { w: 128, h: 72, label: 90 }, wide = { w: 240, h: 72, label: 90 };
const bar = n => Array.from({ length: n }, (_, i) => (i === 2 ? wide : piano));

test('captions never drop below a readable size and their room grows with them', () => {
  for (const unit of [3, 6, 8, 10, 20]) for (const size of [0.75, 1, 2]) {
    const { font, head } = captionMetrics(unit, size);
    assert.ok(font >= MIN_LABEL && font <= 18);
    assert.ok(head >= font * 1.32 + font * 0.9 * 1.3, 'both caption lines fit over the drawing');
  }
});

test('diagrams stay inside the bar and clear of each other at every size', () => {
  for (const width of [150, 260, 340, 600, 900]) for (const n of [1, 2, 3, 4, 7]) for (const scale of [0.5, 1, 1.9]) {
    const cells = bar(n), fit = fitRow(cells, width, scale, 32);
    const left = placeRow(cells.map((_, i) => i * width / n), fit.widths, fit.tiers, width);
    left.forEach((x, i) => {
      assert.ok(x >= 0 && x + fit.widths[i] <= width + 0.1, `inside: ${[width, n, scale]}`);
      if (i >= fit.tiers) assert.ok(x >= left[i - fit.tiers] + fit.widths[i - fit.tiers] + GAP - 0.1, `apart: ${[width, n, scale]}`);
    });
    assert.ok(fit.lineH >= 32 + 72 * fit.scale, 'the row is as tall as what is in it');
  }
});

test('a bar given the room it asks for keeps the shared scale', () => {
  for (const n of [1, 2, 4, 6]) for (const scale of [0.6, 1, 1.3]) {
    const cells = bar(n), room = roomFor(cells, 800, scale);
    assert.ok(room <= 800);
    assert.equal(fitRow(cells, room, scale, 32).scale, scale);
  }
});

test('size stops growing where a one-row bar would have to break', () => {
  const rows = [bar(1), [piano, piano, piano, piano]], s = diagramScaleFor(rows, 900, 1, 2);
  assert.ok(s > 1 && s < 2);
  assert.equal(fitRow(rows[1], 900, s, 32).tiers, 1);
  assert.equal(diagramScaleFor([[piano]], 900, 1, 2), 2);
  assert.ok(diagramScaleFor([[wide]], 200, 1, 1) * wide.w <= 200, 'never wider than the line');
});
