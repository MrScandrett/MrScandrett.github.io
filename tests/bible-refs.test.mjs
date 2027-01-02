// What the Bible reader calls a place: psalms are psalms, and a one-chapter book goes by its name.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isSingle, openUnit, partName, placeName, readNumbers, verseName } from '../assets/js/bible-refs.mjs';

const { books } = JSON.parse(readFileSync(new URL('../assets/data/bible/books.json', import.meta.url), 'utf8'));
const book = (slug) => books.find((b) => b.slug === slug);

test('chapters, psalms and one-chapter books each have their own wording', () => {
  assert.deepEqual(['genesis', 'psalms', 'jude'].map((s) => placeName(book(s), 1)), ['Genesis 1', 'Psalm 1', 'Jude']);
  assert.deepEqual(['genesis', 'psalms', 'jude'].map((s) => partName(book(s), 1)), ['Chapter 1', 'Psalm 1', 'Jude']);
  assert.deepEqual(['genesis', 'psalms', 'jude'].map((s) => openUnit(book(s))), ['chapter', 'psalm', 'book']);
  assert.deepEqual([verseName(book('john'), 3, 16), verseName(book('psalms'), 23, '1–3,5'), verseName(book('2-john'), 1, 6)], ['John 3:16', 'Psalm 23:1–3,5', '2 John 6']);
  assert.equal(verseName(book('psalms'), 23, 1, 'Ps'), 'Ps 23:1');
  assert.deepEqual(books.filter(isSingle).map((b) => b.name), ['Obadiah', 'Philemon', '2 John', '3 John', 'Jude']);
});

test('a number after a one-chapter book is a verse', () => {
  assert.deepEqual(readNumbers(book('jude'), 3), { ch: 1, v1: 3, v2: 0 });
  assert.deepEqual(readNumbers(book('jude'), 24, 0, 0, 25), { ch: 1, v1: 24, v2: 25 });
  assert.deepEqual(readNumbers(book('jude'), 1), { ch: 1, v1: 0, v2: 0 });
  assert.deepEqual(readNumbers(book('jude'), 1, 3), { ch: 1, v1: 3, v2: 0 });
  assert.deepEqual(readNumbers(book('john'), 3, 16), { ch: 3, v1: 16, v2: 0 });
  assert.deepEqual(readNumbers(book('john'), 99), { ch: 21, v1: 0, v2: 0 });
});

test('no script builds a chapter name by hand', () => {
  const code = readFileSync(new URL('../assets/js/bible-reader.mjs', import.meta.url), 'utf8');
  assert.deepEqual(code.match(/\.name\} \$\{[^}]*\bch\b.*/g) || [], [], 'use bible-refs.mjs');
});
