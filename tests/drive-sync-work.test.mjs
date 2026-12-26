// Packing saved work, choosing between copies, and which tool owns which key (assets/js/drive-sync/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { combine, decide, fromBase64, pack, unpack } from '../assets/js/drive-sync/work.mjs';
import { TOOLS, toolForDb, toolForKey, toolsForPage } from '../assets/js/drive-sync/tools.mjs';
import { KNOWN_DBS } from '../assets/js/site-move/move-core.mjs';

test('every kind of value the tools save comes back the same', async () => {
  const value = {
    text: 'é', none: undefined, nil: null, inf: -Infinity, nan: NaN, zero: -0, big: 12n, when: new Date(5), list: [1, [2]], map: new Map([['a', { b: 1 }]]), set: new Set([1]),
    $: 'tagged', wave: new Float32Array([0.5, 1]), raw: new Uint8Array([1, 2, 3]).buffer, part: new Int16Array([9, 8, 7]).subarray(1),
    file: new File(['hello'], 'a.txt', { type: 'text/plain', lastModified: 7 }), blob: new Blob(['pic'], { type: 'image/png' }),
  };
  const packed = JSON.parse(JSON.stringify(await pack(value)));
  const back = unpack(packed);
  assert.deepEqual({ ...back, file: 0, blob: 0 }, { ...value, file: 0, blob: 0 });
  assert.equal(back.file.name, 'a.txt'); assert.equal(back.file.lastModified, 7); assert.equal(await back.file.text(), 'hello');
  assert.equal(await back.blob.text(), 'pic'); assert.equal(back.blob.type, 'image/png');
  assert.equal((await pack(back)).h, packed.h);
  await assert.rejects(pack({ handle: new (class FileSystemFileHandle { get [Symbol.toStringTag]() { return 'FileSystemFileHandle'; } })() }));
});

test('large parts are kept out of the text, and damage is noticed', async () => {
  const sound = new Uint8Array(200000).fill(7);
  const record = await pack({ sound });
  assert.ok(record.p && record.bytes.length === 200000 && !record.b);
  assert.deepEqual(unpack(record, record.bytes).sound, sound);
  assert.throws(() => unpack(record, fromBase64('AAAA')));
});

test('which way each item goes', () => {
  const at = (n, h) => ({ n, h }), gone = (n) => ({ n, d: 1 });
  assert.equal(decide('a', undefined, undefined), 'send');
  assert.equal(decide(null, at(1, 'a'), undefined), 'bring');
  assert.equal(decide('a', at(1, 'a'), undefined), 'same');
  assert.equal(decide('b', at(1, 'a'), at(1, 'a')), 'send');
  assert.equal(decide('a', at(2, 'b'), at(1, 'a')), 'bring');
  assert.equal(decide('b', at(2, 'c'), at(1, 'a')), 'clash');
  assert.equal(decide('a', at(1, 'b'), undefined), 'clash');
  assert.equal(decide(null, at(1, 'a'), at(1, 'a')), 'send'); // deleted here
  assert.equal(decide('a', gone(2), at(1, 'a')), 'bring'); // deleted there
  assert.equal(decide('b', gone(2), at(1, 'a')), 'send'); // changed here beats deleted there
  assert.equal(decide(null, at(2, 'b'), at(1, 'a')), 'bring');
  assert.equal(decide('b', at(1, 'a'), at(2, 'b')), 'send'); // another device's save wiped ours out
  assert.equal(decide('b', at(2, 'c'), at(2, 'b')), 'clash'); // two saves at the same moment
});

test('shelves and reading places combine without asking', () => {
  assert.equal(combine('library:liked', '["a"]', '["b","a"]'), '["a","b"]');
  assert.equal(combine('reader:pos:x', '{"p":1,"at":5}', '{"p":2,"at":9}'), '{"p":2,"at":9}');
  assert.equal(combine('fakebook:v1', '{}', '[]'), null);
});

test('tools: work is owned, settings and private things are not copied, and links work', () => {
  const owner = (key) => toolForKey(key)?.id ?? null;
  assert.equal(owner('classroomos:memory:v1'), 'my-stuff');
  assert.equal(owner('fakebook:v1'), 'fake-book');
  assert.equal(owner('classroomos-web-blocks-v1:home'), 'web-studio');
  assert.equal(owner('classroomos:drum-beats:v1'), 'music-practice');
  assert.equal(owner('classroomos-pcb-maker-draft-v1'), 'circuits');
  assert.equal(owner('classroomos-periodic-ref-v2'), 'lessons');
  assert.equal(owner('reader:pos:https://www.gutenberg.org/ebooks/1'), 'library');
  for (const key of ['classroomos-theme', 'classroomos-skin', 'classroomos-canvas-bg', 'classroomos:drive', 'classroomos:drive:ping', 'classroomos.shared-ssh.v1', 'classroomos:student-meta', 'reader:pos:local:abc',
    'reader:size', 'skyscope_relay_url_v1', 'highscore', 'save', 'fakebook:dock:v1', 'classroomos:score-view', 'classroomos-reduced-motion', 'classroomos-lighting-mode']) assert.equal(owner(key), null, key);
  for (const name of KNOWN_DBS) if (!['classroomos-reader'].includes(name)) assert.ok(toolForDb(name), name);
  for (const name of ['classroomos-reader', 'classroomos-handoff', 'classroomos-drive', 'visit-desk']) assert.equal(toolForDb(name), null, name);
  assert.equal(new Set(TOOLS.map((t) => t.id)).size, TOOLS.length);
  for (const t of TOOLS) assert.ok(existsSync(new URL(`../${t.href.split('#')[0]}`, import.meta.url)), t.href);
  assert.ok(toolsForPage('music-lab.html').includes('music-lab'));
  assert.deepEqual(toolsForPage('my-work.html'), []);
});
