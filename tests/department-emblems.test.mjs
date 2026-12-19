import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { XMLValidator, XMLParser } from 'fast-xml-parser';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ids = Array.from(read('steam-lessons.html').matchAll(/id="(module-[\w-]+)"/g), m => m[1]);

test('every catalog department has one unique, scalable emblem', () => {
  const sprite = read('assets/images/themes/department-emblems.svg');
  assert.equal(XMLValidator.validate(sprite), true);
  const marks = new XMLParser({ignoreAttributes:false}).parse(sprite).svg.symbol;
  assert.deepEqual(marks.map(m => m['@_id']).sort(), ids.slice().sort());
  assert.equal(new Set(marks.map(m => JSON.stringify(m.path))).size, ids.length);
  for (const mark of marks) assert.equal(mark['@_viewBox'], '0 0 32 32');
});

test('each lesson shelf and math pathway has a catalog banner illustration', () => {
  const shelves = JSON.parse(read('data/subject-spines.json')).subjects.map(s => s.id);
  assert.deepEqual([...shelves, 'module-math'].sort(), ids.slice().sort());
  const art = read('assets/js/pages/steam-module-atmosphere.js');
  for (const id of ids) assert.match(art, new RegExp('^    "?' + id.slice(7) + '"?: \\{', 'm'));
});
