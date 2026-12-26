// The rules for combining one library from two devices (assets/js/drive-sync/merge.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLibrary, deletedSince, mergeBook, mergeLibraries, needsUpload, sameLibrary, stampPlace } from '../assets/js/drive-sync/merge.mjs';

const ID = 'a'.repeat(24);
const mark = (at, i = 0) => ({ i, b: 1, f: 0, label: 'Chapter', at });
const note = (at) => ({ quote: 'words', prefix: '', suffix: '', scope: 'epub', chapter: 0, color: 'blue', note: '', at });
const book = (extra) => ({ kind: 'epub', name: 'a.epub', title: 'A', size: 9, added: 5, opened: 5, ...extra });

test('the place moved to most recently wins, whichever side it is on', () => {
  const old = book({ pos: { i: 1, b: 0, p: 0.1, at: 900, moved: 100 } }), recent = book({ pos: { i: 7, b: 2, p: 0.7, at: 500, moved: 500 } });
  assert.equal(mergeBook(old, recent).pos.i, 7);
  assert.equal(mergeBook(recent, old).pos.i, 7);
  assert.equal(mergeBook(book({ pos: null }), recent).pos.i, 7);
});

test('bookmarks and highlights from both devices are kept', () => {
  const both = mergeBook(book({ marks: [mark(1)], notes: [note(3)] }), book({ marks: [mark(2), mark(1)], notes: [note(4)] }));
  assert.deepEqual(both.marks.map((m) => m.at), [1, 2]);
  assert.deepEqual(both.notes.map((n) => n.at), [3, 4]);
});

test('a deleted bookmark stays deleted when another device still has it', () => {
  const last = mergeBook(book({ marks: [mark(1), mark(2)] }));
  const gone = deletedSince(last, [mark(2)], [], 50);
  const merged = mergeBook(book({ marks: [mark(2)], gone }), book({ marks: [mark(1), mark(2)] }));
  assert.deepEqual(merged.marks.map((m) => m.at), [2]);
  assert.deepEqual(mergeBook(merged, last).marks.map((m) => m.at), [2]);
});

test('missing storage is not mistaken for deleting everything', () => {
  assert.deepEqual(deletedSince(book({ marks: [mark(1)], notes: [note(2)] }), null, null, 9), {});
});

test('combining gives the same answer in any order, and twice', () => {
  const a = { books: { [ID]: book({ opened: 9, title: 'Real title', marks: [mark(3)], pos: { i: 1, b: 0, p: 0.1, at: 7 } }) } };
  const b = { books: { [ID]: book({ up: 4, notes: [note(8)], gone: { 'm:3': 6 }, pos: { i: 2, b: 0, p: 0.1, at: 7 } }) } };
  const c = { books: { ['b'.repeat(24)]: book({}) } };
  const one = mergeLibraries(a, b, c);
  assert.ok(sameLibrary(one, mergeLibraries(c, b, a)));
  assert.ok(sameLibrary(one, mergeLibraries(one, a, b)));
  assert.equal(one.books[ID].title, 'Real title');
});

test('a book is copied once, and again only if it is chosen again', () => {
  assert.equal(needsUpload(10, undefined, false), true);
  assert.equal(needsUpload(10, { up: 20 }, false), false); // trashed in Drive: leave it out
  assert.equal(needsUpload(30, { up: 20, removed: 25 }, false), true);
  assert.equal(needsUpload(30, undefined, true), false);
  assert.equal(needsUpload(0, undefined, false), false); // came from Drive
});

test('opening a book without moving does not count as newer reading', () => {
  const opened = { i: 3, b: 10, moved: 100 };
  assert.equal(stampPlace({ i: 3, b: 11, f: 0 }, opened, 999).moved, 100);
  assert.equal(stampPlace({ i: 3, b: 12, f: 0 }, opened, 999).moved, 999);
  assert.equal(stampPlace({ i: 0, b: 0, f: 0 }, null, 999).moved, 0);
  assert.equal(stampPlace({ page: 1 }, null, 999).moved, 0);
  assert.equal(stampPlace({ page: 5 }, { page: 4, at: 50 }, 999).moved, 999);
});

test('a damaged or hand-edited file cannot put bad records on a device', () => {
  assert.deepEqual(cleanLibrary('nonsense').books, {});
  const { books } = cleanLibrary({ books: {
    '../bad': book({}), [ID]: { kind: 'exe', pos: { i: -1 }, marks: [null, 'x', { at: 'soon' }, mark(1)], notes: [{ at: 1, quote: 5 }, { ...note(2), color: 'url(x)', extra: {} }], gone: { evil: 1, 'm:9': 2 } },
  } });
  assert.deepEqual(Object.keys(books), [ID]);
  assert.equal(books[ID].kind, 'epub');
  assert.equal(books[ID].pos, null);
  assert.equal(books[ID].marks.length, 1);
  assert.equal(books[ID].notes.length, 1);
  assert.equal(books[ID].notes[0].color, 'yellow');
  assert.deepEqual(books[ID].gone, { 'm:9': 2 });
});
