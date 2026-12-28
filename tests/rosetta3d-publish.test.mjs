import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { transform } from 'esbuild';
import { exportScene, playable } from '../assets/js/rosetta3d/publish.mjs';
import { packProject, unpackProject } from '../assets/js/rosetta3d/project.mjs';
import { TESTING_GROUNDS } from '../assets/js/rosetta3d/testing-grounds.mjs';

test('release difficulty and goals leave editor data intact', () => {
  const scene = { health: { hearts: 3, fall: 8 }, zones: [{}, { bonus: true }, { area: true }] };
  const hard = exportScene(scene, { difficulty: 'hard', win: 'all' });
  assert.deepEqual(hard.health, { hearts: 1, fall: 8 });
  assert.deepEqual(hard.zones, [{ bonus: false }, { bonus: false }, { area: true }]);
  const free = exportScene(scene, { difficulty: 'easy', win: 'free' });
  assert.equal(free.health.hearts, 5);
  assert.ok(free.zones.every(z => z.area || z.bonus));
  assert.equal(scene.health.hearts, 3);
  assert.deepEqual(scene.zones, [{}, { bonus: true }, { area: true }]);
});

test('standalone HTML packs minified modules, decoders and exact character without interpreting creator text', async t => {
  const { window } = new JSDOM();
  const old = globalThis.fetch;
  t.after(() => { globalThis.fetch = old; delete globalThis.DOMParser; window.close(); });
  globalThis.DOMParser = window.DOMParser;
  globalThis.fetch = async url => {
    const bytes = await readFile(url);
    if (url.pathname.endsWith('.mjs')) return new Response((await transform(bytes, { minify: true, target: 'es2022' })).code);
    return new Response(bytes);
  };
  const bytes = new Uint8Array(await readFile(new URL('../assets/models/animation-studio/quaternius-human.glb', import.meta.url)));
  const project = packProject(TESTING_GROUNDS, { filename: 'hero.glb', height: 1.7, bytes }, { camera: 'side' });
  const title = '🌍 </title><script>bad()</script>';
  const file = await playable(project, { title, author: '<img src=x>', story: title }, TESTING_GROUNDS);
  const doc = new DOMParser().parseFromString(await file.text(), 'text/html');
  assert.equal(doc.title, title);
  assert.equal(doc.querySelector('#cover h1').textContent, title);
  assert.equal(doc.querySelectorAll('script').length, 3);
  assert.equal(doc.querySelectorAll('img,link,script[src]:not([src^="data:"])').length, 0);
  const { imports } = JSON.parse(doc.querySelector('[type=importmap]').textContent);
  for (const path of ['assets/js/game-studio.mjs','assets/vendor/three-bundle.min.js','assets/js/sim-kit-three.mjs','assets/js/rosetta3d/character.mjs','assets/js/rosetta3d/physics.mjs'])
    assert.ok(imports[path]?.startsWith('data:text/javascript;base64,'), path);
  for (const [path, url] of Object.entries(imports)) {
    const module = Buffer.from(url.split(',')[1], 'base64').toString();
    for (const [, dep] of module.matchAll(/\bfrom\s*["']([^"']+\.m?js)["']/g)) assert.ok(imports[dep], path + ' missing ' + dep);
  }
  const bootstrap = doc.scripts[2].textContent;
  assert.match(bootstrap, /draco_decoder.wasm/);
  const packed = Buffer.from(bootstrap.match(/atob\('([^']+)'/)[1], 'base64');
  const restored = await unpackProject(new Blob([packed]));
  assert.equal(restored.settings.camera, 'side');
  assert.deepEqual(restored.character.bytes, bytes);
});
