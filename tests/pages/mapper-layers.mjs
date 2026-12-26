// Exercise the production mapper DOM and history. Rendering is tested separately.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { sanitizeShow } from '../../assets/js/lessons/projection-mapper/warp.mjs';

const html = readFileSync(new URL('../../lessons/technical-elements/stagecraft/projection-mapping.html', import.meta.url), 'utf8');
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
globalThis.IntersectionObserver = class {
  constructor(callback) { this.callback = callback; }
  observe(target) {
    if (target.parentElement?.dataset.src === 'solid' && target.tagName === 'CANVAS') {
      this.callback([{ target,isIntersecting:true }]);
    }
  }
  disconnect() {}
};
globalThis.SimKit = { loop: fn => { globalThis.runFrame = fn; } };
window.showProduction = { draftKey: k => k };
const ctx = new Proxy({canvas:document.createElement("canvas"), createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})}, { get: (t,k) => t[k] || (() => ctx) });
window.HTMLCanvasElement.prototype.getContext = () => ctx;
registerHooks({ load(url, context, next) {
  return url.endsWith('/projection-mapper/renderer.mjs')
    ? { shortCircuit:true, format:'module', source:'export class MapRenderer { render(scene) { globalThis.frameItems = scene.items; } forget() {} }' }
    : next(url, context);
}});
await import('../../assets/js/lessons/projection-mapper/app.mjs');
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

// Browser controls and collection management never change the live composition.
get('#pm-tab-btn-sources').click();
const tile = id => get('.pm-libitem[data-src="' + id + '"]');
const shown = () => [...document.querySelectorAll('.pm-media-card:not([hidden]) .pm-libitem')].map(b => b.dataset.src);
const originalShow = await snapshot();
tile('solid').focus();
tile('solid').parentElement.querySelector(':scope > div button').click();
set('#pm-src-filters','favorites');
assert.deepEqual(shown(), ['solid']);
tile('solid').parentElement.querySelector(':scope > div button:last-child').click();
get('.pm-media-dialog[open] input[type=text]').value = 'Act II';
get('.pm-media-dialog[open] button[type=submit]').click();
set('#pm-src-filters','list:Act II');
assert.deepEqual(shown(), ['solid']);
set('#pm-src-filters','all');
set('#pm-src-search','act ii solid');
assert.deepEqual(shown(), ['solid']);
set('#pm-src-search','loop');
assert.ok(shown().length);
set('#pm-src-search','');
set('#pm-thumb-size','1');
assert.equal(get('#pm-library').style.getPropertyValue('--pm-columns'), '1');
assert.deepEqual(await snapshot(), originalShow);
get('[data-browser=settings]').click();
assert.equal(get('#pm-browse').hidden,true);
get('[data-browser=browse]').click();
click(4);
set('#pm-placement','behind');
tile('solid').click();
assert.equal((await snapshot()).surfaces[0].layers.length,originalShow.surfaces[0].layers.length+1);
get('[data-act=undo]').click();
set('#pm-src-filters','recent');
assert.ok(shown().includes('solid'));
set('#pm-src-filters','all');
function dragSource(id, target, x, y) {
  const start = new window.Event('dragstart',{bubbles:true});
  Object.defineProperty(start,'dataTransfer',{value:{setData() {}}});
  tile(id).dispatchEvent(start);
  target.dispatchEvent(new window.MouseEvent('drop',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
}
dragSource('pulse',rows()[3],0,0);
assert.deepEqual((await snapshot()).surfaces,originalShow.surfaces);
get('.pm-media-dialog[open] button[aria-label="Add above"]').click();
assert.equal((await snapshot()).surfaces[1].layers.at(-1).source,'pulse');
get('#pm-overlay').getBoundingClientRect = () => ({left:0,top:0,width:1920,height:1080});
dragSource('colorwash',get('#pm-overlay'),500,500);
get('.pm-media-dialog[open] button[aria-label="Replace"]').click();
const placed = (await snapshot()).surfaces[0];
assert.equal(placed.layers.at(-1).source,'colorwash');
assert.equal(placed.geometryLocked,true);
assert.deepEqual(placed.corners,left.corners);
assert.deepEqual(JSON.parse(localStorage.getItem('stage-mapper:media-browser:v1')).collections['Act II'],['solid']);
console.log('Media browsing, collections, search, click and drag placement passed');

globalThis.FileReader = window.FileReader;
const batch = get('#pm-file-image');
const pictures = ['cloud.png','hill.png'].map(name => new window.File(['test'],name,{type:'image/png'}));
Object.defineProperty(batch,'files',{value:pictures});
window.prompt = () => 'Act III';
const liveBefore = (await snapshot()).surfaces;
batch.dispatchEvent(new window.Event('change'));
for (let n = 0; n < 100 && get('#pm-src-filters').value !== 'list:Act III'; n++) {
  await new Promise(resolve => setTimeout(resolve,10));
}
assert.equal(get('#pm-src-filters').value,'list:Act III');
assert.equal(shown().length,2);
assert.deepEqual((await snapshot()).surfaces,liveBefore);
set('#pm-src-filters','all');
tile('solid').focus();
runFrame();
assert.equal(tile('solid').querySelector('canvas').width,384);
assert.deepEqual((await snapshot()).surfaces,liveBefore);
console.log('Batch import and preview preserve the live surface stack');

// Program a curtain before tracing any masks. A later mask must stay off for Q1.
const goCue = n => get('#pm-cuelist li:nth-child('+n+') .pm-cue-go').click();
const maskCount = () => { runFrame(); return frameItems.filter(i => i.mask).length; };
get('[data-act=mask]').click();
assert.equal(maskCount(),1);
goCue(1);
assert.equal(maskCount(),0);
assert.equal(get('#pm-mask-toggle').getAttribute('aria-pressed'),'false');
document.body.dispatchEvent(new window.KeyboardEvent('keydown',{key:'k',bubbles:true}));
assert.equal(maskCount(),1);
goCue(1);
assert.equal(maskCount(),0);
goCue(2);
assert.equal(maskCount(),1);
const editCue = n => get('#pm-cuelist li:nth-child('+n+') .pm-cue-map button').click();
const dialog = '.pm-mask-dialog[open] ';
const applyCue = () => get(dialog+'[type=submit]').click();
editCue(2);
set(dialog+'[aria-label="Mapping transition"]','morph');
set(dialog+'[data-canvas=w]','960');
set(dialog+'[data-canvas=h]','540');
set(dialog+'[aria-label="Mask timing"]','delay');
set(dialog+'input[max="300"]','2');
applyCue();
goCue(1);
const full = await snapshot();
goCue(2);
assert.equal(maskCount(),0);
const half = await snapshot();
assert.deepEqual(half.output,full.output);
assert.deepEqual(half.surfaces[0].corners, full.surfaces[0].corners); // Locked
assert.equal(half.surfaces[1].corners[0][0],480+full.surfaces[1].corners[0][0]/2);
assert.equal(half.surfaces[1].corners[0][1],270+full.surfaces[1].corners[0][1]/2);
goCue(1);
assert.equal(maskCount(),0);
assert.deepEqual((await snapshot()).surfaces[1].corners,full.surfaces[1].corners);
const roundTrip = sanitizeShow(half);
assert.deepEqual(roundTrip.cues[1].canvas,{w:960,h:540});
assert.equal(roundTrip.cues[1].maskDelay,2);
assert.equal(roundTrip.cues[1].mapping,'morph');
assert.deepEqual(roundTrip.cues[1].states.right.map.corners,half.surfaces[1].corners);
get('#pm-mask-manager').click();
const liveMask = get(dialog+'.pm-mask-rows label:last-child input');
liveMask.checked = false;
set(dialog+'[aria-label="Mask mode"]','on');
applyCue();
assert.equal(maskCount(),0);
console.log('Curtain bypass, masks added after recording, K, delayed recall, independent canvas and locks passed');

// Use a deterministic clock for curtain travel, without waiting for wall time.
const { installCueMapping, morphMap } = await import('../../assets/js/lessons/projection-mapper/cue-mapping.mjs');
const sim = sanitizeShow({format:'stage-mapper',masksOn:false,surfaces:[
  {shape:'mask',group:'Window'}, {shape:'mask',group:'Window'}
]});
const controller = installCueMapping({root:get('#mapper'),show:()=>sim,standby:()=>null,remember(){},changed(){},status(){}});
const mask = sim.surfaces[0];
controller.recall({masks:'on',maskTiming:'delay',maskDelay:2},0);
assert.equal(controller.opacity(mask,1.99),0);
controller.tick(2);
assert.equal(controller.opacity(mask,2),1);
controller.recall({masks:'off',maskTiming:'fade',fade:2},2);
assert.equal(controller.opacity(mask,3),.5);
controller.tick(4);
assert.equal(controller.opacity(mask,4),0);
controller.recall({masks:'on',maskTiming:'after',fade:1},4);
assert.equal(controller.opacity(mask,4.9),0);
controller.tick(5);
assert.equal(controller.opacity(mask,5),1);
get('#pm-mask-manager').click();
get(dialog+'input[type=checkbox]:not([disabled])').checked = true;
get(dialog+'label:nth-child(3) input').click();
applyCue();
assert.ok(sim.surfaces.every(m=>!m.visible));
const [start,end] = sanitizeShow({format:'stage-mapper',surfaces:[
  {meshOn:true,mesh:{cols:2,rows:4}}, {meshOn:true,mesh:{cols:4,rows:2}}
]}).surfaces;
end.corners[0][0] += 100;
end.mesh.off[0] = 20;
const middle = morphMap(start,end,.5);
assert.equal(middle.corners[0][0],start.corners[0][0]+50);
assert.equal(middle.mesh.off[0],10);
assert.equal(middle.mesh.rows,4);
assert.equal(middle.mesh.cols,4);
console.log('Group switching, mask timing and mesh interpolation passed');
