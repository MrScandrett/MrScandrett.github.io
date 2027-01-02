// The Bible reader's printings: numerals, openings, and the shared page maths for two columns.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PRINTINGS, chapterHeading, opening, roman } from '../assets/js/bible-editions.mjs';
import { pageGeometry } from '../assets/js/reader-pages.mjs';

test('chapters are numbered in Roman numerals', () => {
  assert.deepEqual([1, 4, 9, 14, 40, 49, 90, 119, 150].map(roman), ['I', 'IV', 'IX', 'XIV', 'XL', 'XLIX', 'XC', 'CXIX', 'CL']);
  assert.equal(chapterHeading('king1611', 23), 'Chap. XXIII.');
  assert.equal(chapterHeading('india', 8), 'Chapter 8');
  for (const key of Object.keys(PRINTINGS)) assert.match(chapterHeading(key, 23, true), /^Psalm (?:XXIII\.?|23)$/, key);
});

test('splitting the opening never loses a letter', () => {
  for (const text of ['In the beginning', '“Comfort, comfort My people,”', 'A Psalm of David.', 'O LORD', '’Tis', '', '(Selah)']) assert.equal(opening(text).join(''), text);
  assert.deepEqual(opening('“Comfort, comfort'), ['“C', 'omfort', ', comfort']);
});

test('every printing has its look, its translation and something to say', () => {
  const css = fs.readFileSync(new URL('../assets/css/pages/bible-editions.css', import.meta.url), 'utf8');
  const { translations } = JSON.parse(fs.readFileSync(new URL('../assets/data/bible/books.json', import.meta.url), 'utf8'));
  for (const [key, p] of Object.entries(PRINTINGS)) {
    assert.ok(css.includes(`:root[data-view][data-reader-edition="${key}"]`), key);
    assert.ok(p.about.length > 60 && p.date && p.fonts.length, key);
    if (p.words) assert.ok(translations.some((t) => t.code === p.words), key);
  }
});

test('two columns fit their page exactly, and narrow screens fall back to one', () => {
  for (let width = 320; width <= 2400; width += 37) {
    for (const font of [16, 20, 28, 40]) {
      const g = pageGeometry({ width, height: 800, font, line: 1.3, cols: 2 });
      assert.ok(g.leaf * g.spread <= width, `${width} ${font}`);
      assert.ok(g.column > 0 && g.lines * g.lead === g.text);
      if (g.cols === 2) {
        assert.ok(g.column >= font * 13.5);
        assert.equal(g.column * 2 + g.gap + g.outer + g.inner, g.leaf);
        if (g.spread === 2) assert.equal(g.gap, g.inner * 2);
      }
    }
  }
  assert.equal(pageGeometry({ width: 360, height: 700, font: 20, line: 1.3, cols: 2 }).cols, 1);
  assert.equal(pageGeometry({ width: 1400, height: 800, font: 20, line: 1.3, cols: 2, facing: false }).spread, 1);
});
