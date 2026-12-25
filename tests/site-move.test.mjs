import test from 'node:test';
import assert from 'node:assert/strict';
import { samePage, safePath, planLocal, memoryBackup, sameValue, nameOf, MEMORY_KEY, MOVED_KEY, OLD_SITE } from '../assets/js/site-move/move-core.mjs';

test('old links lead to the same page on the new site, and nowhere else', () => {
  assert.equal(samePage({ pathname: '/lessons/a.html', search: '?x=1&move', hash: '#b' }), 'https://mrscandrett.fun/lessons/a.html?x=1#b');
  for (const pathname of ['//evil.example/a', '/\\evil.example', '/']) {
    assert.equal(new URL(samePage({ pathname })).host, 'mrscandrett.fun', pathname);
  }
});

test('the page to go to afterwards stays on this site', () => {
  const here = 'https://mrscandrett.fun';
  assert.equal(safePath('/library.html?a=1#b', here), '/library.html?a=1#b');
  for (const bad of ['//evil.example/', 'https://evil.example/', 'javascript:alert(1)', '/move-in.html?to=/', '', null]) assert.equal(safePath(bad, here), '/');
});

test('text entries: new ones are added, clashes are asked about, settings stay', () => {
  const here = { same: 'a', clash: 'mine', 'classroomos-theme': 'night', [MEMORY_KEY]: '{}' };
  const plan = planLocal({ same: 'a', clash: 'old', fresh: 'x', 'classroomos-theme': 'day', [MEMORY_KEY]: '{"v":1}', [MOVED_KEY]: 'x' }, (k) => here[k] ?? null);
  assert.deepEqual([plan.add, plan.ask, plan.merge], [['fresh'], ['clash'], [MEMORY_KEY]]);
});

test('My Stuff links are pointed at the new site', () => {
  const backup = JSON.parse(memoryBackup(JSON.stringify({ v: 1, likes: { a: { url: `${OLD_SITE}/apps/a/` } } })));
  assert.equal(backup.memory.likes.a.url, 'https://mrscandrett.fun/apps/a/');
  assert.equal(memoryBackup('not json'), null);
});

test('saved items are compared by what is in them', async () => {
  const make = (n) => ({ a: [1, { b: new Date(5) }], buf: new Uint8Array([1, 2, n]), blob: new Blob([`x${n}`], { type: 't' }), m: new Map([[1, n]]) });
  assert.equal(await sameValue(make(3), make(3)), true);
  assert.equal(await sameValue(make(3), make(4)), false);
  assert.equal(await sameValue({ a: undefined }, { b: undefined }), false);
  assert.equal(nameOf('classroomos-music-lab-daw'), 'Music Lab');
});
