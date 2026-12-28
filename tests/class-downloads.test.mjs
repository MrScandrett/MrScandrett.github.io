// The downloads page lists the software made here. Its links must match each app's own page and point at files that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const source = read('assets/js/pages/class-downloads.js');
const items = vm.runInNewContext(source.slice(source.indexOf('['), source.indexOf('\n  ];') + 4).replace(/;$/, ''));
const releases = text => [...new Set(text.match(/https:\/\/github\.com\/MrScandrett\/[^"]+\/releases\/download\/[^"]+-studio-v[^"]+/g))];

test('every download has its own id, and files and lessons on this site exist', () => {
  assert.equal(new Set(items.map(i => i.id)).size, items.length);
  for (const item of items) for (const url of [item.url, item.image, item.lesson?.url]) {
    if (url && !/^https?:/.test(url)) assert.ok(existsSync(new URL(`../${url.split('#')[0]}`, import.meta.url)), `${item.id}: ${url}`);
  }
});

test('the Mac apps link to the same release as their own pages', () => {
  for (const [id, page] of [['music-lab-studio', 'music-lab.html'], ['fake-book-studio', 'lessons/music/theory/fake-book.html'], ['pcb-maker-studio', 'lessons/engineering/arduino-and-electronics/pcb-maker.html']]) {
    const item = items.find(i => i.id === id);
    assert.deepEqual(releases(read(page)), [item.url], `${id}: update the link here and on ${page} together`);
    assert.ok(item.url.includes(`-v${item.info.match(/version ([\d.]+)/)[1]}.`), `${id}: the version in its size line`);
  }
});

test('software made here says how to open it the first time', () => {
  const made = items.filter(i => i.type === 'made');
  assert.equal(made.length, 7);
  assert.ok(read('game-studio.html').includes(made.find(i => i.id === 'game-studio-mac').url));
  for (const id of ['model-studio', 'model-studio-mac']) {
    const item = made.find(i => i.id === id);
    assert.ok(read('model-studio.html').includes(item.url));
  }
  for (const item of made) assert.ok(item.steps.length >= 3 && item.lesson, item.id);
});
