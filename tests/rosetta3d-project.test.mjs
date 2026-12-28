import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packProject, unpackProject } from '../assets/js/rosetta3d/project.mjs';
import { emptyScene, toFile } from '../assets/js/rosetta3d/scene-edit.mjs';

const bytes = new Uint8Array(readFileSync(new URL('../assets/models/animation-studio/quaternius-human.glb', import.meta.url)));
const character = { bytes, filename: 'Hero.glb', height: 1.6, turn: 90, slots: { walk: 'Walk' } };
const scene = emptyScene('Café 🌎');
const settings = { camera: 'side', movement: { gravity: 5 }, anim: { fade: 0.2 }, distance: 4, fov: 60 };
const file = packProject(scene, character, settings);

test('portable game retains scene, model bytes, clip assignments and play settings', async () => {
  const copy = await unpackProject(file);
  assert.equal(toFile(copy.scene), toFile(scene));
  assert.deepEqual(copy.character, character);
  assert.deepEqual(copy.settings, settings);
});

test('rejects truncated model, legacy JSON and unsupported versions', async () => {
  await assert.rejects(unpackProject(file.slice(0, -1)), /damaged/);
  await assert.rejects(unpackProject(new Blob([toFile(scene)])));
  const header = await file.slice(4, file.size - bytes.length).text();
  await assert.rejects(unpackProject(new Blob([file.slice(0, 4), header.replace('"version":1', '"version":3'), bytes])), /version/);
});
