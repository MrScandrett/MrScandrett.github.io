import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { readerState, readerPlan, keyboardKey, keyboardRows } from '../assets/js/vr/sphere-reader.mjs';
import { lessonModel, loadModel } from '../assets/js/vr/sphere-model.mjs';
import { planTiles } from '../assets/js/vr/sphere-layout.mjs';

// Three's FileLoader reports progress with ProgressEvent, which Node lacks.
globalThis.ProgressEvent ??= class ProgressEvent extends Event {
  constructor(type, init = {}) { super(type); Object.assign(this, { lengthComputable: false, loaded: 0, total: 0 }, init); }
};

test('panorama stays unchanged and focus centres just the saved panel', () => {
  const state = readerState({ index: 9, zoom: 100 });
  assert.deepEqual(readerPlan(state, 12), planTiles(12));
  state.mode = 'Focus';
  const panels = readerPlan(state, 12).filter(Boolean);
  assert.equal(panels.length, 1);
  assert.equal(panels[0].index, 9);
  assert.equal(panels[0].yawCenter, 0);
  assert.equal(panels[0].yawSpan, 62);
  readerPlan(state, 2);
  assert.equal(state.index, 1);
});

test('workspace restores three positions, bounds bad data, keeps the current panel visible', () => {
  const state = readerState({ mode: 'Workspace', slots: [{ yaw: -13, pitch: 9, size: 43 }, { size: -10 }] });
  assert.equal(state.slots[1].size, 20);
  for (let count = 1; count <= 15; count++) {
    for (let index = 0; index < count; index++) {
      state.index = index;
      const plan = readerPlan(state, count);
      assert.ok(plan[index]);
      assert.equal(plan.filter(Boolean).length, Math.min(3, count));
      assert.equal(plan.find(p => p?.slot === 0).yawCenter, -13);
    }
  }
  assert.deepEqual(readerState(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(readerState(null), readerState());
});

test('keyboard uses bottom-up UVs and leaves the input preview inactive', () => {
  const rows = keyboardRows(true);
  assert.equal(keyboardKey(rows, 0.05, 1 - 2.5 / 7), 'Q');
  assert.equal(keyboardKey(rows, 0.95, 0.05), 'Done');
  assert.equal(keyboardKey(rows, 0.5, 0.96), undefined);
});

test('breadboard lesson exposes a same-site model and rejects outside sources', async () => {
  const base = new URL('https://example.test/');
  const path = 'lessons/engineering/arduino-and-electronics/breadboard-basics.html';
  const { document } = new JSDOM(readFileSync(path, 'utf8'), { url: new URL(path, base).href }).window;
  const url = lessonModel(document, base);
  assert.equal(url, 'https://example.test/assets/models/breadboard-cutaway.glb');
  document.querySelector('model-viewer').src = 'https://example.org/other.glb';
  document.querySelector('model-viewer').setAttribute('src', 'https://example.org/other.glb');
  assert.equal(lessonModel(document, base), null);
  const data = readFileSync('assets/models/breadboard-cutaway.glb').toString('base64');
  const model = await loadModel('data:model/gltf-binary;base64,' + data);
  assert.ok(model.userData.inspect().children.length);
});
