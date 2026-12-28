// downloads/app-updates.json tells installed apps about new versions. A wrong list means apps that never update, so it is checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { apps, check, isSigned, newer, rawPublic, readFeed, seal } from '../software/release.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the list is signed and matches the downloads', () => assert.deepEqual(check(), []));

test('the downloads page offers the version the list promises', () => {
  const source = read('assets/js/pages/class-downloads.js');
  const items = vm.runInNewContext(source.slice(source.indexOf('['), source.indexOf('\n  ];') + 4).replace(/;$/, ''));
  for (const [id, entry] of Object.entries(JSON.parse(readFeed().payload).apps)) {
    const item = items.find((i) => i.id === id);
    if (item?.url.includes('/releases/download/')) assert.ok(item.url.includes(`/${id}-v${entry.version}/`), `${id}: the page and the list name different versions`);
  }
});

test('a signature covers the whole list and survives the site build', () => {
  const { privateKey } = generateKeyPairSync('ed25519'), key = rawPublic(privateKey);
  const feed = JSON.parse(seal({ x: { name: 'X “é”', version: '1.0.0' } }, privateKey));
  assert.ok(isSigned(JSON.parse(JSON.stringify(feed)), key));
  assert.ok(!isSigned({ ...feed, payload: feed.payload.replace('1.0.0', '1.0.1') }, key));
  assert.ok(!isSigned(feed, rawPublic(generateKeyPairSync('ed25519').privateKey)));
  assert.ok(!isSigned({ ...feed, signature: null }, key));
});

test('versions compare as numbers', () => {
  assert.ok(newer('0.10.0', '0.9.0') && newer('1.0.0', '0.9.9') && !newer('0.9.0', '0.10.0') && !newer('1.0.0', '1.0.0'));
});

test('every Mac app builds the updater in and offers it in its menu', () => {
  const places = { 'fake-book-studio': ['fake-book-studio/build.sh', 'fake-book-studio/mac/AppDelegate.swift'], 'pcb-maker-studio': ['pcb-maker-studio/build.sh', 'pcb-maker-studio/mac/AppDelegate.swift'],
    'game-studio-mac': ['game-studio/mac/build.sh', 'game-studio/mac/main.swift'],
    'model-studio-mac': ['model-studio/mac/build.sh', 'model-studio/mac/main.swift'], 'music-lab-studio': ['music-lab-studio/build.sh', 'music-lab-studio/src/MenuBar.cpp'] };
  assert.deepEqual(Object.keys(places).sort(), Object.keys(apps).filter((id) => apps[id].built).sort());
  for (const [id, [build, menu]] of Object.entries(places)) {
    assert.match(read(`software/${build}`), /shared\/AppUpdater\.swift/, id);
    assert.match(read(`software/${build}`), new RegExp(`stamp\\.sh" "\\$APP" ${id}|stamp\\.sh "\\$app" ${id}`), id);
    assert.match(read(`software/${menu}`), /Check for Updates/, id);
  }
});
