import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { unpackProject } from '../assets/js/rosetta3d/project.mjs';

test('lesson launches and closes the rover, links Build and packs a portable project', async t => {
  const { window } = new JSDOM('<studio-game level="rover"></studio-game>');
  t.after(() => window.close());
  for (const key of ['HTMLElement', 'document', 'customElements', 'Event']) globalThis[key] = window[key];
  t.mock.method(globalThis, 'fetch', async url => new Response(await readFile(url)));
  const { starterProject } = await import('../assets/js/studio-game.mjs');
  const root = window.document.querySelector('studio-game').shadowRoot;
  assert.equal(root.querySelector('iframe'), null);
  const play = root.querySelector('button');
  play.click();
  assert.match(root.querySelector('iframe').src, /game-studio.html\?level=rover&embed$/);
  assert.match(root.querySelector('a').href, /game-studio.html\?level=rover&build$/);
  play.click();
  assert.equal(root.querySelector('iframe'), null);
  const project = await unpackProject(await starterProject('rover'));
  assert.equal(project.levels[0].name, 'Rover course');
  assert.equal(project.levels[0].zones.length, 3);
  await assert.rejects(starterProject('constructor'), /Unknown level/);
});

test('showcase switches to the ferry and returns with the original board intact', async t => {
  const path = 'apps/river-crossing/';
  const { window } = new JSDOM(await readFile(path+'index.html','utf8'), {runScripts:'outside-only',url:'https://localhost/'+path});
  t.after(() => window.close());
  for (const key of ['HTMLElement','document','customElements','Event']) globalThis[key] = window[key];
  const { starterProject } = await import('../assets/js/studio-game.mjs?river');
  window.eval(await readFile(path+'app.min.js','utf8'));
  await Promise.resolve();
  const get = id => window.document.getElementById(id);
  get('bank0').querySelector('[aria-label="goat"]').click();
  get('rowBtn').click();
  get('expedition').click();
  const root = window.document.querySelector('studio-game').shadowRoot;
  assert.match(root.querySelector('iframe').src,/level=river&embed$/);
  get('group').click();
  assert.equal(root.querySelector('iframe'), null);
  assert.equal(get('board').hidden,false);
  assert.equal(get('vote').hidden,false);
  assert.equal(get('crossings').textContent,'1');
  t.mock.method(globalThis,'fetch',async url => new Response(await readFile(url)));
  const project = await unpackProject(await starterProject('river'));
  assert.equal(project.levels[0].rules.length,32);
});
