// The Mac app (software/fake-book-studio) is made from the Fake Book page. This fails when a change to the page would break it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { appPage, buildApp, PAGE } from '../software/fake-book-studio/tools/build-app.mjs';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('the app has every file its page names, and nothing that belongs to the website', async () => {
  const out = await mkdtemp(path.join(tmpdir(), 'fake-book-app-'));
  try {
    const files = await buildApp(out);
    for (const file of files) await access(path.join(out, file));
    const html = await readFile(path.join(out, PAGE), 'utf8');
    assert.doesNotMatch(html, /data-web-only|site-header|theme-registry|visitor-memory|fake-book-drive|this browser/);
    assert.match(html, /Content-Security-Policy/);
    assert.ok(html.indexOf('host.js') < html.indexOf('music-notation.js'), 'host.js runs first');
    for (const file of ['assets/js/lessons/fake-book.js', 'assets/js/lessons/fake-book-pdf-coach.js']) assert.ok(files.includes(file), file);
    await access(path.join(out, 'assets/vendor/alphatab/soundfont/sonivox.sf2'));
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test('every button the app presses is on the page, and every menu item has a command', async () => {
  const html = appPage(await read(PAGE)), host = await read('software/fake-book-studio/app/host.js');
  for (const [, name] of host.matchAll(/(?:press|\$)\('\[([\w-]+)\]'\)/g)) assert.ok(new RegExp(`\\s${name}[\\s=>]`).test(html), name);
  for (const [, id] of (await read('software/fake-book-studio/mac/AppDelegate.swift')).matchAll(/page\(m, "[^"\\]*", "([\w-]+)"/g)) {
    assert.match(host, new RegExp(`^ {4}${id}(:|\\()`, 'm'), id);
  }
  for (const tab of ['start', 'part', 'sheet', 'practice', 'arrange', 'band', 'explore']) assert.ok(html.includes(`data-fb-dock-tab="${tab}"`), tab);
});

test('a link shared from the app opens on the website', async () => {
  assert.match(await read('src/fake-book/index.mjs'), /window\.FakeBookHost \? window\.FakeBookHost\.page/);
  assert.ok((await read('software/fake-book-studio/app/host.js')).includes(`https://mrscandrett.fun/${PAGE}`));
});
