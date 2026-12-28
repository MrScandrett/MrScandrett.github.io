import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectWorld, restoreWorld, packProject, unpackProject } from '../assets/js/rosetta3d/project.mjs';
import { emptyScene, addPiece, patch, fromFile, toFile } from '../assets/js/rosetta3d/scene-edit.mjs';
import { saveWorld, loadLevel, listLevels, incomingLinks } from '../assets/js/rosetta3d/level-store.mjs';

function room(name, ...targets) {
  let scene = emptyScene(name);
  for (const destination of targets) {
    const added = addPiece(scene, 'goal', [0, 0, 0]);
    scene = patch(added.scene, added.ids, { destination });
  }
  return scene;
}
const home = room('Home', 'wood', 'lake', 'wood');
const rooms = new Map([['wood', room('Wood', 'home')], ['lake', room('Lake', 'wood')]]);
const collect = () => collectWorld('home', home, id => rooms.get(id));

test('cyclic routes, branches and shared destinations round-trip without local IDs', async () => {
  assert.equal(fromFile(toFile(home)).zones[0].destination, 'wood');
  const scenes = collect();
  assert.deepEqual(scenes.map(s => s.name), ['Home', 'Wood', 'Lake']);
  const bytes = new Uint8Array(readFileSync(new URL('../assets/models/animation-studio/quaternius-human.glb', import.meta.url)));
  const blob = packProject(scenes[0], { bytes, filename: 'hero.glb', height: 1.7 }, {}, scenes.slice(1));
  const { levels } = await unpackProject(blob);
  const copies = restoreWorld(levels, i => 'copy-' + i);
  assert.deepEqual(copies.get('copy-0').zones.map(z => z.destination), ['copy-1', 'copy-2', 'copy-1']);
  assert.equal(copies.get('copy-1').zones[0].destination, 'copy-0');
  assert.equal(copies.get('copy-2').zones[0].destination, 'copy-1');
  assert.equal(home.zones[0].destination, 'wood');
});

test('broken routes name the goal and untrusted references cannot open local levels', () => {
  assert.throws(() => collectWorld('home', home, () => null), /Reach this spot.*Home/);
  assert.throws(() => restoreWorld([home], () => 'copy'), /missing/);
  assert.throws(() => collectWorld('0', room('0', '1'), id => room(id, String(+id + 1))), /30/);
});

test('import writes every linked level together and fails without overwriting the library', t => {
  const store = new Map();
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => store.get(key), setItem: (key, value) => store.set(key, value)
  } });
  t.after(() => { if (old) Object.defineProperty(globalThis, 'localStorage', old); else delete globalThis.localStorage; });
  const copies = restoreWorld(collect(), i => 'copy-' + i);
  assert.ok(saveWorld(copies));
  assert.deepEqual(incomingLinks('copy-1'), ['Home', 'Lake']);
  assert.equal(loadLevel('copy-1').zones[0].destination, 'copy-0');
  assert.equal(saveWorld(copies), false);
  globalThis.localStorage.setItem = () => { throw new Error('full'); };
  assert.equal(saveWorld(restoreWorld(collect(), i => 'new-' + i)), false);
  assert.equal(listLevels().length, 3);
});
