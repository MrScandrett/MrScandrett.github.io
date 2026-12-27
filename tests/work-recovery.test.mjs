import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { newProject } from '../assets/js/web-studio/project.mjs';
import { previewButton, storageEstimate, saveLabel } from '../assets/js/drive-sync/recovery.mjs';

test('storage warns near quota and clears an obsolete estimate', async () => {
  const label = {}, meter = {};
  await storageEstimate(label, meter, {estimate: () => ({usage:90, quota:100})});
  assert.equal(meter.value, .9);
  assert.match(label.textContent, /low/);
  await storageEstimate(label, meter, {});
  assert.equal(meter.hidden, true);
  assert.match(label.textContent, /unavailable/);
});

test('a local scan or conflict cannot imply confirmed sync', () => {
  assert.equal(saveLabel('unchecked', true), 'Check Drive');
  assert.equal(saveLabel('synced', false), 'This browser');
  assert.equal(saveLabel('clash', true), 'Needs attention');
});

test('downloaded Web Studio recovery has a new identity and no submission', async t => {
  const win = new JSDOM('').window;
  globalThis.document = win.document;
  t.after(() => { delete globalThis.document; win.close(); });
  let downloaded;
  t.mock.method(URL, 'createObjectURL', blob => { downloaded = blob; return 'blob:test'; });
  t.mock.method(win.HTMLAnchorElement.prototype, 'click', () => {});
  const site = newProject('My site');
  const box = previewButton({previewCopy: async () => ({total:1, sites:[site],check(){}})}, {id:'web-studio'}, {id:'old'});
  await box.querySelector('button').onclick();
  t.mock.method(globalThis, 'setTimeout', () => {});
  box.querySelector('button').click();
  const restored = JSON.parse(await downloaded.text());
  assert.notEqual(restored.id, site.id);
  assert.deepEqual(restored.files, site.files);
  assert.equal(restored.submission, undefined);
});
