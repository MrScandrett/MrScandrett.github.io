import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ids = Array.from(read('steam-lessons.html').matchAll(/id="(module-[\w-]+)"/g), m => m[1]);

test('every catalog department has one unique, scalable emblem', () => {
  const sprite = read('assets/images/themes/department-emblems.svg');
  // Parsed as XML, so malformed markup throws.
  const { document } = new JSDOM(sprite, { contentType: 'image/svg+xml' }).window;
  const marks = [...document.querySelectorAll('svg > symbol')];
  assert.deepEqual(marks.map(m => m.id).sort(), ids.slice().sort());
  const art = m => JSON.stringify([...m.querySelectorAll('path')].map(p => p.getAttribute('d')));
  assert.equal(new Set(marks.map(art)).size, ids.length);
  for (const mark of marks) assert.equal(mark.getAttribute('viewBox'), '0 0 32 32');
});

test('each lesson shelf and math pathway has a catalog banner illustration', () => {
  const shelves = JSON.parse(read('data/subject-spines.json')).subjects.map(s => s.id);
  assert.deepEqual([...shelves, 'module-math'].sort(), ids.slice().sort());
  const art = read('assets/js/pages/steam-module-atmosphere.js');
  for (const id of ids) assert.match(art, new RegExp('^    "?' + id.slice(7) + '"?: \\{', 'm'));
});
