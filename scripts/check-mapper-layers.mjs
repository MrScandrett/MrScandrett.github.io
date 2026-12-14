// Exercise the production mapper DOM and history. Rendering is tested separately.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { sanitizeShow } from '../assets/js/lessons/projection-mapper/warp.mjs';

const html = readFileSync(new URL('../lessons/technical-elements/stagecraft/projection-mapping.html', import.meta.url), 'utf8');
const { window } = new JSDOM(html, { url: 'https://localhost/' });
for (const key of ['window','document','Option','Image','localStorage','getComputedStyle','location','CustomEvent','Event','HTMLElement','HTMLCanvasElement','MutationObserver']) {
  globalThis[key] = window[key];
}
Object.assign(globalThis, {
  ResizeObserver: class { observe() {} }, requestAnimationFrame: () => 1,
  devicePixelRatio: 1, Path2D: class {}, setInterval: () => 1
});
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
window.HTMLElement.prototype.scrollIntoView = () => {};
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
globalThis.SimKit = { loop: fn => { globalThis.runFrame = fn; } };
window.showProduction = { draftKey: k => k };
const ctx = new Proxy({canvas:document.createElement("canvas"), createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})}, { get: (t,k) => t[k] || (() => ctx) });
window.HTMLCanvasElement.prototype.getContext = () => ctx;
registerHooks({ load(url, context, next) {
  return url.endsWith('/projection-mapper/renderer.mjs')
    ? { shortCircuit:true, format:'module', source:'export class MapRenderer { render(scene) { globalThis.frameItems = scene.items; } forget() {} }' }
    : next(url, context);
}});
await import('../assets/js/lessons/projection-mapper/app.mjs');
const get = s => document.querySelector(s);
const rows = () => [...document.querySelectorAll('#pm-surfaces li[draggable]')];
const order = () => rows().map(r => r.dataset.row);
const click = (n, ctrlKey = false) => rows()[n].querySelector('button')
  .dispatchEvent(new window.MouseEvent('click', { bubbles:true, ctrlKey }));
const action = text => [...document.querySelectorAll('#pm-layer-tools button')].find(b => b.textContent === text).click();
const nudge = () => get('#pm-overlay').dispatchEvent(new window.KeyboardEvent('keydown', { bubbles:true, key:'ArrowRight' }));
const x = () => Number(get('[data-box="x"]').value);

const original = order();
click(0);
const lockedX = x();
click(1,true);
window.prompt = () => 'Test';
action('Group 2');
assert.ok(get('.pm-folder'));
action('↓');
assert.deepEqual(order(), [original[2], original[0], original[1], ...original.slice(3)]);
action('↑');
assert.deepEqual(order(), original);
action('Clear');
rows()[0].querySelector('.pm-layer-lock').click();
click(0);
assert.ok(!get('[data-box]'));
assert.ok(get('[data-do=del]').disabled);
get('#pm-go').click();
assert.ok(get('[data-do=del]').disabled);
get('[data-act=undo]').click();
assert.ok(get('[data-box]'));
get('[data-act=redo]').click();
assert.ok(!get('[data-box]'));
click(1);
const before = x();
nudge();
assert.equal(x(), before + 1);
click(0);
rows()[0].querySelector('.pm-layer-lock').click();
assert.equal(x(), lockedX);
get('.pm-folder button').click();
assert.equal(rows().length, original.length - 2);
get('.pm-folder button').click();
click(0);
click(1,true);
rows()[0].ondragstart({ dataTransfer:{ setData() {} } });
rows()[3].ondrop({ clientY:1, preventDefault() {} });
assert.deepEqual(order(), [original[2],original[3],original[0],original[1],original[4]]);
get('[data-act=undo]').click();
assert.deepEqual(order(), original);
const show = sanitizeShow({ format:'stage-mapper', surfaces:[{ geometryLocked:true, group:'Test' }, { geometryLocked:'false' }] });
assert.equal(show.surfaces[0].geometryLocked, true);
assert.equal(show.surfaces[0].group, 'Test');
assert.ok(!show.surfaces[1].geometryLocked);
console.log('Mapper layer checks passed');

// Real picker, inspector, cue playback and CPU mesh builder, with a stub WebGL sink.
const snapshot = async () => JSON.parse(await window.captureShowDocument().file.text());
const set = (selector, value) => {
  const input = get(selector);
  input.value = value;
  input.dispatchEvent(new window.Event('input', { bubbles:true }));
  input.dispatchEvent(new window.Event('change', { bubbles:true }));
};
click(4);
const left = (await snapshot()).surfaces[0];
get('[data-do=geometry]').click();
get('[data-layer=above]').click();
get('.pm-srcmenu-opt[data-src=solid]').click();
assert.equal(rows().length, original.length);
set('[data-k=opacity]', '0.42');
set('[data-p=color]', '#ff5500');
set('[data-in=w]', '75');
get('[data-comp=down]').click();
const composed = (await snapshot()).surfaces[0];
assert.equal(composed.layers.length, 2);
assert.equal(composed.layers[0].opacity, .42);
assert.equal(composed.layers[0].params.color, '#ff5500');
assert.equal(composed.layers[1].input.w, .5);
assert.equal(composed.geometryLocked, true);
assert.deepEqual(composed.corners, left.corners);
runFrame();
const [first, second] = frameItems;
assert.equal(first.opacity, .42);
assert.notEqual(first.key, second.key);
assert.deepEqual(first.build().pos, second.build().pos);
assert.notDeepEqual(first.build().uv, second.build().uv);
window.prompt = () => 'Sunset';
get('[data-comp=save]').click();
click(3);
const right = (await snapshot()).surfaces[1];
get('[data-comp=replace]').click();
const copy = (await snapshot()).surfaces[1];
assert.deepEqual(copy.layers, composed.layers);
assert.deepEqual(copy.corners, right.corners);
get('[data-content="0"]').click();
set('[data-p=color]', '#001122');
assert.equal((await snapshot()).surfaces[0].layers[0].params.color, '#ff5500');
get('[data-eye="1"]').click();
get('[data-act=record]').click();
const stored = sanitizeShow(await snapshot());
assert.equal(stored.cues.at(-1).states.right.layers[1].visible, false);
get('.pm-cue-go').click();
assert.ok(!(await snapshot()).surfaces[1].layers);
get('#pm-cuelist li:last-child .pm-cue-go').click();
assert.deepEqual((await snapshot()).surfaces[1].layers, stored.surfaces[1].layers);
get('[data-comp=remove]').click();
assert.equal((await snapshot()).surfaces[1].layers.length, 1);
get('[data-act=undo]').click();
assert.equal((await snapshot()).surfaces[1].layers.length, 2);
console.log('Composition checks passed');

// Drag a saved composition to a third mapping. No geometry travels with it.
const drag = new window.Event('dragstart', { bubbles:true });
Object.defineProperty(drag, 'dataTransfer', { value:{ setData() {} } });
get('[data-stack-drag]').dispatchEvent(drag);
rows()[2].dispatchEvent(new window.Event('drop', { bubbles:true, cancelable:true }));
const exported = await snapshot();
assert.deepEqual(exported.surfaces[2].layers, composed.layers);
assert.deepEqual(exported.surfaces[2].corners, stored.surfaces[2].corners);
get('[data-comp=append]').click();
assert.equal((await snapshot()).surfaces[1].layers.length, 4);
exported.media = [{ id:'img-demo', name:'Test', data:'data:image/png;base64,AA==' }];
const file = get('#pm-file-show');
Object.defineProperty(file, 'files', { value:[{ text:async () => JSON.stringify(exported) }] });
file.dispatchEvent(new window.Event('change'));
await new Promise(resolve => setImmediate(resolve));
assert.match(get('#pm-status').textContent, /Opened/);
const reopened = await snapshot();
assert.deepEqual(reopened.surfaces, sanitizeShow(exported).surfaces);
assert.deepEqual(reopened.cues, sanitizeShow(exported).cues);
console.log('Saved stack drag, append and show reopening passed');
