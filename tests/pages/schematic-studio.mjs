import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseSchematic, exportSchematicSVG } from '../../assets/js/lessons/schematic-studio-engine.js';

const html = readFileSync(new URL('../../lessons/engineering/arduino-and-electronics/electronic-schematics.html', import.meta.url), 'utf8');
const draftKey = 'es-studio:draft-v1';
const q = selector => document.querySelector(selector);
const key = (key, shiftKey = false) => document.activeElement.dispatchEvent(
  new window.KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true })
);
const draft = () => JSON.parse(JSON.parse(window.localStorage.getItem(draftKey)).project);
async function mount(saved) {
  const dom = new JSDOM(html, { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = window.document;
  globalThis.Event = window.Event;
  globalThis.CustomEvent = window.CustomEvent;
  window.Element.prototype.scrollIntoView = () => {};
  window.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
  if (saved) window.localStorage.setItem(draftKey, saved);
  await import('../../assets/js/lessons/schematic-studio-ui.js?mount=' + Boolean(saved));
}
await mount();
function change(id, value) {
  const input = q('#eb-' + id);
  input.value = value;
  input.dispatchEvent(new window.Event('change'));
}
const reading = () => q('#eb-display').textContent;
q('#es-tab-bench').click();
assert.equal(document.querySelectorAll('.eb-tip').length, 2);
assert.equal(q('#eb-a').value, 'c1:+');
assert.equal(q('#eb-b').value, 'c1:-');
assert(parseFloat(reading()) > 2.9);
const forward = parseFloat(reading());
q('#eb-swap').click();
assert.equal(parseFloat(reading()), -forward);
q('#eb-reset').click();
change('mode', 'amps');
change('part','c3');
assert(parseFloat(reading()) > 8 && parseFloat(reading()) < 10);
change('mode','ohms');
change('a','c3:1');
change('b','c3:2');
assert.equal(reading(),'100.00 Ω');
change('mode','continuity');
assert.equal(reading(),'OPEN / HIGH');
change('a','c2:1');
change('b','c2:2');
assert.equal(reading(),'PASS');
change('mode','supply');
change('limit','5');
q('#eb-apply').click();
assert.match(q('#eb-note').textContent, /5.00 mA · Current limited/);
q('#eb-apply').click();
q('#eb-reset').click();
change('mode','scope');
change('shape','square');
q('#eb-run').click();
assert(parseFloat(reading()) > 2.9);
assert(q('#eb-plot path'));
change('mode','logic');
q('#eb-run').click();
assert.equal(reading(),'50% HIGH');
assert.match(q('#eb-sample').textContent, /HIGH/);
q('#eb-cursor').value = 36;
q('#eb-cursor').oninput();
assert.match(q('#eb-sample').textContent, /7.500 ms .* LOW/);
for (const shape of ['triangle','sine']) {
  change('mode','scope');
  change('shape',shape);
  q('#eb-run').click();
  assert(parseFloat(reading()) > 2.9);
  assert(!q('#eb-plot path').getAttribute('d').includes('NaN'));
}
change('mode','volts');
q('#es-tab-insp').click();
assert.equal(document.querySelectorAll('.eb-tip').length, 0);
q('#es-plus').click();
assert.equal(q('#es-scale').textContent, '125%');
q('#es-fit').click();
assert.equal(q('#es-scale').textContent, '100%');

for (const button of document.querySelectorAll('[data-studio-add]')) {
  assert(button.querySelector('svg'));
  button.focus();
  button.click();
  assert(q('.es-placement'));
  key('ArrowRight');
  key('r');
  key('Enter');
  assert.equal(draft().components.length, 5);
  assert.equal(draft().components.at(-1).rot, 90);
  q('#es-studio-undo').click();
  assert.equal(draft().components.length, 4);
}
const search = q('#es-search');
search.value = 'led';
search.oninput();
assert.equal(document.querySelectorAll('[data-studio-add]:not([hidden])').length, 1);
search.value = '';
search.oninput();
q('#es-real').click();
assert.equal(document.querySelectorAll('[data-studio-add] img').length, 7);

for (const id of ['c1','c3']) {
  q('[data-comp-id=' + id + ']').focus();
  key('Enter', true);
}
assert.equal(q('#es-count').textContent, '2 selected');
q('#es-row').click();
assert.equal(draft().components[0].y, 120);
q('#es-copy').click();
assert.equal(draft().components.length, 6);
q('#es-studio-undo').click();
assert.equal(draft().components.length, 4);
q('[data-comp-id=c3]').focus();
key('ArrowDown');
for (const { points } of draft().wires) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    assert(a.x === b.x || a.y === b.y);
  }
}
const project = draft();
project.components[0].x = -300;
project.components[1].x = 1200;
assert.equal(parseSchematic(project).components[0].x, -300);
assert(exportSchematicSVG(project).includes('viewBox="0 0 1660 '));
q('#es-parts-toggle').click();
assert(q('.es-studio-palette').hidden);
await mount(window.localStorage.getItem(draftKey));
assert.equal(q('#es-draft').textContent, 'Draft restored');
assert.equal(q('[data-comp-id=c3]').getAttribute('transform'), 'translate(460 140)');
console.log('Schematic studio checks passed.');
